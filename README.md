# FinTrack

Personal finance web application built with React, TypeScript, Vite, Express, and MySQL.

## Run locally

**Prerequisites:** Node.js and MySQL

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your MySQL credentials.
3. Initialize the database:
   ```bash
   mysql -u root -p < server/schema.sql
   ```
4. Start the API:
   ```bash
   npm run server
   ```
5. Start the frontend (separate terminal):
   ```bash
   npm run dev
   ```

The frontend runs on `http://localhost:3000`. The API runs on `http://localhost:5000` by default. Vite proxies `/api` to the backend during development.

## Quality checks

```bash
npm run lint
npm run build
```

## Architecture

```
React UI
  ↓ fetch(/api/...)
Express API (server/server.js)
  ↓ mysql2
MySQL (fintrack)
```

Session persistence stores only `fintrack_user_id` in `localStorage`. User profile, settings, transactions, and wallet cards are loaded from MySQL.
