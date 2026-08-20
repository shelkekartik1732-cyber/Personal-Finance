import mysql from "mysql2/promise";
import "dotenv/config";

const required = ["DB_HOST", "DB_USER", "DB_NAME"];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  console.warn(`Database is not configured. Missing: ${missing.join(", ")}`);
}

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "fintrack",
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0,
});

export async function checkDatabaseConnection() {
  await db.query("SELECT 1");
}

export default db;
