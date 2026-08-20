import "dotenv/config";
import crypto from "crypto";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import cors from "cors";
import express from "express";
import db, { checkDatabaseConnection } from "./db.js";

const scrypt = promisify(crypto.scrypt);
const app = express();
const port = Number(process.env.PORT || 5000);
let walletCardsReady = false;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json({ limit: "100kb" }));
const uploadsDir = path.join(__dirname, "uploads");
const profileUploadDir = path.join(uploadsDir, "profile");
try { fs.mkdirSync(profileUploadDir, { recursive: true }); console.log(`Profile uploads directory: ${profileUploadDir}`); } catch (error) { console.error("Unable to create profile uploads directory:", error); }
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, done) => done(null, profileUploadDir),
    filename: (_req, file, done) => done(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, done) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) return done(new Error("Only JPG, JPEG, PNG, and WEBP images are allowed"));
    done(null, true);
  },
});
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const route = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const defaultSettings = () => ({ currency: "INR", notifications: true, darkMode: false });

const user = (row) => ({
  id: Number(row.id),
  name: row.name,
  email: row.email,
  avatar_url: row.avatar_url || "",
  settings: row.settings
    ? typeof row.settings === "string"
      ? JSON.parse(row.settings)
      : row.settings
    : defaultSettings(),
});

const walletCard = (row) => ({
  id: Number(row.id),
  user_id: Number(row.user_id),
  name: row.name,
  card_type: row.card_type,
  last_four: row.last_four || "",
  color: row.color || "indigo",
  is_primary: Boolean(row.is_primary),
});

const hash = async (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;
};

const verify = async (password, stored) => {
  const [salt, value] = (stored || "").split(":");
  if (!salt || !value) return false;
  return crypto.timingSafeEqual(Buffer.from(value, "hex"), Buffer.from(await scrypt(password, salt, 64)));
};

async function migrate() {
  const [rows] = await db.query(
    "SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users'"
  );
  const names = new Set(rows.map((r) => r.COLUMN_NAME));
  for (const [name, sql] of [
    ["password_hash", "VARCHAR(255) NULL"],
    ["avatar_url", "VARCHAR(500) NULL"],
    ["settings", "JSON NULL"],
  ]) {
    if (!names.has(name)) await db.query(`ALTER TABLE users ADD COLUMN ${name} ${sql}`);
  }

  const [userIdColumn] = await db.query("SHOW COLUMNS FROM users LIKE 'id'");
  if (!userIdColumn.length) throw new Error("users.id is missing; wallet_cards cannot be created");
  // Foreign-key columns must have the exact same integer type and signedness.
  // Existing projects commonly have a signed INT users.id, so do not assume UNSIGNED.
  const userIdType = userIdColumn[0].Type;
  await db.query(`
    CREATE TABLE IF NOT EXISTS wallet_cards (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id ${userIdType} NOT NULL,
      name VARCHAR(80) NOT NULL,
      card_type ENUM('debit', 'credit', 'cash') NOT NULL DEFAULT 'debit',
      last_four CHAR(4) NULL,
      color VARCHAR(20) NOT NULL DEFAULT 'indigo',
      is_primary TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_wallet_cards_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_wallet_cards_user (user_id)
    )
  `);
  walletCardsReady = true;
  await db.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id ${userIdType} NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      used TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_password_reset_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_password_reset_lookup (user_id, used, expires_at)
    )
  `);
}

async function createPrimaryWalletCard(userId) {
  if (!walletCardsReady) return;
  await db.execute(
    "INSERT INTO wallet_cards (user_id, name, card_type, is_primary, color) VALUES (?, ?, ?, ?, ?)",
    [userId, "Primary Wallet", "debit", 1, "indigo"]
  );
}

async function ensurePrimaryWalletCard(userId) {
  if (!walletCardsReady) return;
  const [rows] = await db.execute("SELECT id FROM wallet_cards WHERE user_id=? LIMIT 1", [userId]);
  if (!rows.length) await createPrimaryWalletCard(userId);
}

function parseTransaction(body, requireUserId = true) {
  const amount = Number(body.amount);
  const date = body.transaction_date || body.date;
  const userId = Number(body.user_id);
  if (
    (requireUserId && (!Number.isInteger(userId) || userId < 1)) ||
    !body.title?.trim() ||
    !body.category?.trim() ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !["income", "expense"].includes(body.type) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date || "")
  ) {
    return null;
  }
  return {
    userId,
    amount,
    date,
    title: body.title.trim(),
    category: body.category.trim(),
    type: body.type,
  };
}

async function resolveCategoryId(categoryName) {
  let [cat] = await db.execute("SELECT id FROM categories WHERE LOWER(name)=LOWER(?)", [categoryName]);
  if (!cat.length) {
    const [inserted] = await db.execute("INSERT INTO categories(name) VALUES(?)", [categoryName]);
    cat = [{ id: inserted.insertId }];
  }
  return cat[0].id;
}

async function fetchTransactionById(id) {
  const [rows] = await db.execute(
    "SELECT t.id,t.user_id,t.title,c.name category,t.amount,LOWER(t.type) type,DATE_FORMAT(t.transaction_date,'%Y-%m-%d') date FROM transactions t JOIN categories c ON c.id=t.category_id WHERE t.id=?",
    [id]
  );
  return rows[0] || null;
}

app.get("/health", route(async (_req, res) => {
  await checkDatabaseConnection();
  res.json({ status: "ok", database: "connected" });
}));

app.post("/auth/signup", route(async (req, res) => {
  const { name, email, password } = req.body;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.includes("@") ||
    typeof password !== "string" ||
    password.length < 8
  ) {
    return res.status(400).json({ message: "Name, valid email, and an 8-character password are required" });
  }
  const normalized = email.trim().toLowerCase();
  const [found] = await db.execute("SELECT id FROM users WHERE email=?", [normalized]);
  if (found.length) return res.status(409).json({ message: "An account already exists for this email" });

  const [result] = await db.execute(
    "INSERT INTO users (name,email,password_hash,settings) VALUES (?,?,?,?)",
    [name.trim(), normalized, await hash(password), JSON.stringify(defaultSettings())]
  );
  await createPrimaryWalletCard(result.insertId);
  const [rows] = await db.execute("SELECT * FROM users WHERE id=?", [result.insertId]);
  res.status(201).json(user(rows[0]));
}));

app.post("/auth/login", route(async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await db.execute("SELECT * FROM users WHERE email=?", [String(email || "").trim().toLowerCase()]);
  if (!rows.length || !(await verify(String(password || ""), rows[0].password_hash))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  await ensurePrimaryWalletCard(rows[0].id);
  res.json(user(rows[0]));
}));

app.post("/auth/forgot-password", route(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!email.includes("@")) return res.status(400).json({ message: "A valid email is required" });
  const [users] = await db.execute("SELECT id FROM users WHERE email=?", [email]);
  if (!users.length) return res.status(404).json({ message: "No account was found for this email" });
  const otp = crypto.randomInt(100000, 1000000).toString();
  await db.execute("UPDATE password_reset_tokens SET used=1 WHERE user_id=? AND used=0", [users[0].id]);
  await db.execute("INSERT INTO password_reset_tokens (user_id,otp_hash,expires_at,used) VALUES (?,?,DATE_ADD(NOW(), INTERVAL 5 MINUTE),0)", [users[0].id, await hash(otp)]);
  res.json({ success: true, message: "OTP generated successfully", otp });
}));

async function validResetToken(email, otp) {
  const [rows] = await db.execute(
    "SELECT t.id,t.user_id,t.otp_hash FROM password_reset_tokens t JOIN users u ON u.id=t.user_id WHERE u.email=? AND t.used=0 AND t.expires_at>NOW() ORDER BY t.id DESC LIMIT 1",
    [String(email || "").trim().toLowerCase()]
  );
  if (!rows.length || !(await verify(String(otp || ""), rows[0].otp_hash))) return null;
  return rows[0];
}

app.post("/auth/verify-otp", route(async (req, res) => {
  const token = await validResetToken(req.body.email, req.body.otp);
  if (!token) return res.status(400).json({ message: "OTP is invalid or expired" });
  res.json({ success: true, message: "OTP verified" });
}));

app.post("/auth/reset-password", route(async (req, res) => {
  const { email, otp, password } = req.body;
  if (typeof password !== "string" || password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });
  const token = await validResetToken(email, otp);
  if (!token) return res.status(400).json({ message: "OTP is invalid or expired" });
  await db.execute("UPDATE users SET password_hash=? WHERE id=?", [await hash(password), token.user_id]);
  await db.execute("UPDATE password_reset_tokens SET used=1 WHERE id=?", [token.id]);
  res.json({ success: true, message: "Password reset successfully" });
}));

app.get("/users/:id", route(async (req, res) => {
  const [rows] = await db.execute("SELECT * FROM users WHERE id=?", [Number(req.params.id)]);
  if (!rows.length) return res.status(404).json({ message: "User not found" });
  res.json(user(rows[0]));
}));

app.put("/users/:id", route(async (req, res) => {
  const id = Number(req.params.id);
  const { name, email, avatar_url, settings } = req.body;
  if (!name?.trim() || !email?.includes("@")) {
    return res.status(400).json({ message: "Name and valid email are required" });
  }
  const [same] = await db.execute("SELECT id FROM users WHERE email=? AND id<>?", [email.trim().toLowerCase(), id]);
  if (same.length) return res.status(409).json({ message: "Email is already in use" });

  const [existingRows] = await db.execute("SELECT settings FROM users WHERE id=?", [id]);
  if (!existingRows.length) return res.status(404).json({ message: "User not found" });
  const existingSettings =
    existingRows[0].settings && typeof existingRows[0].settings === "string"
      ? JSON.parse(existingRows[0].settings)
      : existingRows[0].settings || defaultSettings();
  const mergedSettings = { ...defaultSettings(), ...existingSettings, ...(settings || {}) };

  await db.execute("UPDATE users SET name=?,email=?,avatar_url=?,settings=? WHERE id=?", [
    name.trim(),
    email.trim().toLowerCase(),
    avatar_url?.trim() || null,
    JSON.stringify(mergedSettings),
    id,
  ]);
  const [rows] = await db.execute("SELECT * FROM users WHERE id=?", [id]);
  res.json(user(rows[0]));
}));

app.post("/users/:id/avatar", (req, res, next) => {
  upload.single("avatar")(req, res, async (uploadError) => {
    if (uploadError) {
      console.error("Avatar upload failed:", uploadError);
      const message = uploadError.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller" : uploadError.message || "Only JPG, JPEG, PNG, and WEBP images are allowed";
      return res.status(400).json({ message });
    }
    if (!req.file) { console.error("Avatar upload failed: no file received"); return res.status(400).json({ message: "Choose a JPG, JPEG, PNG, or WEBP image" }); }
    try {
      const id = Number(req.params.id);
      const avatarPath = `/uploads/profile/${req.file.filename}`;
      const [result] = await db.execute("UPDATE users SET avatar_url=? WHERE id=?", [avatarPath, id]);
      if (!result.affectedRows) return res.status(404).json({ message: "User not found" });
      const [rows] = await db.execute("SELECT * FROM users WHERE id=?", [id]);
      console.log(`Avatar uploaded for user ${id}: ${avatarPath}`);
      res.status(201).json({ success: true, user: user(rows[0]) });
    } catch (error) { console.error("Avatar database update failed:", error); next(error); }
  });
});

app.get("/categories", route(async (_req, res) => {
  const [rows] = await db.execute("SELECT name FROM categories ORDER BY name ASC");
  res.json(rows.map((row) => row.name));
}));

app.get("/transactions", route(async (req, res) => {
  const id = Number(req.query.user_id);
  if (!Number.isInteger(id)) return res.status(400).json({ message: "user_id is required" });
  const [rows] = await db.execute(
    "SELECT t.id,t.title,c.name category,t.amount,LOWER(t.type) type,DATE_FORMAT(t.transaction_date,'%Y-%m-%d') date FROM transactions t JOIN categories c ON c.id=t.category_id WHERE t.user_id=? ORDER BY t.transaction_date DESC,t.id DESC",
    [id]
  );
  res.json(rows);
}));

app.post("/transactions", route(async (req, res) => {
  const input = parseTransaction(req.body);
  if (!input) return res.status(400).json({ message: "Invalid transaction" });
  const categoryId = await resolveCategoryId(input.category);
  const [inserted] = await db.execute(
    "INSERT INTO transactions(user_id,category_id,title,amount,type,transaction_date) VALUES(?,?,?,?,?,?)",
    [input.userId, categoryId, input.title, input.amount, input.type, input.date]
  );
  const row = await fetchTransactionById(inserted.insertId);
  res.status(201).json(row);
}));

app.put("/transactions/:id", route(async (req, res) => {
  const transactionId = Number(req.params.id);
  const input = parseTransaction(req.body);
  if (!input) return res.status(400).json({ message: "Invalid transaction" });

  const [existing] = await db.execute("SELECT id FROM transactions WHERE id=? AND user_id=?", [
    transactionId,
    input.userId,
  ]);
  if (!existing.length) return res.status(404).json({ message: "Transaction not found" });

  const categoryId = await resolveCategoryId(input.category);
  await db.execute(
    "UPDATE transactions SET category_id=?, title=?, amount=?, type=?, transaction_date=? WHERE id=? AND user_id=?",
    [categoryId, input.title, input.amount, input.type, input.date, transactionId, input.userId]
  );
  res.json(await fetchTransactionById(transactionId));
}));

app.delete("/transactions/:id", route(async (req, res) => {
  const transactionId = Number(req.params.id);
  const userId = Number(req.query.user_id);
  if (!Number.isInteger(userId)) return res.status(400).json({ message: "user_id is required" });

  const [existing] = await db.execute("SELECT id FROM transactions WHERE id=? AND user_id=?", [transactionId, userId]);
  if (!existing.length) return res.status(404).json({ message: "Transaction not found" });

  await db.execute("DELETE FROM transactions WHERE id=? AND user_id=?", [transactionId, userId]);
  res.status(204).send();
}));

app.get("/wallet-cards", route(async (req, res) => {
  const userId = Number(req.query.user_id);
  if (!Number.isInteger(userId)) return res.status(400).json({ message: "user_id is required" });
  await ensurePrimaryWalletCard(userId);
  const [rows] = await db.execute(
    "SELECT id,user_id,name,card_type,last_four,color,is_primary FROM wallet_cards WHERE user_id=? ORDER BY is_primary DESC, id ASC",
    [userId]
  );
  res.json(rows.map(walletCard));
}));

app.post("/wallet-cards", route(async (req, res) => {
  const userId = Number(req.body.user_id);
  const name = String(req.body.name || "").trim();
  const cardType = req.body.card_type;
  const lastFour = String(req.body.last_four || "").replace(/\D/g, "").slice(-4);
  const color = String(req.body.color || "indigo").trim() || "indigo";
  if (!Number.isInteger(userId) || !name || !["debit", "credit", "cash"].includes(cardType)) {
    return res.status(400).json({ message: "Valid user_id, name, and card_type are required" });
  }
  const [result] = await db.execute(
    "INSERT INTO wallet_cards (user_id,name,card_type,last_four,color,is_primary) VALUES (?,?,?,?,?,0)",
    [userId, name, cardType, lastFour || null, color]
  );
  const [rows] = await db.execute(
    "SELECT id,user_id,name,card_type,last_four,color,is_primary FROM wallet_cards WHERE id=?",
    [result.insertId]
  );
  res.status(201).json(walletCard(rows[0]));
}));

app.put("/wallet-cards/:id", route(async (req, res) => {
  const cardId = Number(req.params.id);
  const userId = Number(req.body.user_id);
  const name = String(req.body.name || "").trim();
  const cardType = req.body.card_type;
  const lastFour = String(req.body.last_four || "").replace(/\D/g, "").slice(-4);
  const color = String(req.body.color || "indigo").trim() || "indigo";
  if (!Number.isInteger(userId) || !name || !["debit", "credit", "cash"].includes(cardType)) {
    return res.status(400).json({ message: "Valid user_id, name, and card_type are required" });
  }
  const [existing] = await db.execute("SELECT id FROM wallet_cards WHERE id=? AND user_id=?", [cardId, userId]);
  if (!existing.length) return res.status(404).json({ message: "Wallet card not found" });
  await db.execute(
    "UPDATE wallet_cards SET name=?, card_type=?, last_four=?, color=? WHERE id=? AND user_id=?",
    [name, cardType, lastFour || null, color, cardId, userId]
  );
  const [rows] = await db.execute(
    "SELECT id,user_id,name,card_type,last_four,color,is_primary FROM wallet_cards WHERE id=?",
    [cardId]
  );
  res.json(walletCard(rows[0]));
}));

app.delete("/wallet-cards/:id", route(async (req, res) => {
  const cardId = Number(req.params.id);
  const userId = Number(req.query.user_id);
  if (!Number.isInteger(userId)) return res.status(400).json({ message: "user_id is required" });
  const [existing] = await db.execute(
    "SELECT id,is_primary FROM wallet_cards WHERE id=? AND user_id=?",
    [cardId, userId]
  );
  if (!existing.length) return res.status(404).json({ message: "Wallet card not found" });
  if (existing[0].is_primary) return res.status(400).json({ message: "Primary wallet card cannot be deleted" });
  await db.execute("DELETE FROM wallet_cards WHERE id=? AND user_id=?", [cardId, userId]);
  res.status(204).send();
}));

app.use((error, _req, res, _next) => {
  console.error(error);
  const status = ["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR"].includes(error.code) ? 503 : 500;
  res.status(status).json({
    message: process.env.NODE_ENV === "production" ? (status === 503 ? "Database unavailable" : "Server error") : error.message,
    code: error.code,
  });
});

migrate()
  .catch((error) => console.error("Database migration skipped:", error.message))
  .finally(() => app.listen(port, () => console.log(`FinTrack API listening on ${port}`)));
