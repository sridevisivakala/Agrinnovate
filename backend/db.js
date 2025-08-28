// db.js
import Database from "better-sqlite3";
import { join } from "node:path";
import { existsSync, mkdirSync } from "node:fs";
import { nanoid } from "nanoid";
import bcrypt from "bcrypt";

const dbPath = join(process.cwd(), "agrinnovate.db");
const db = new Database(dbPath);

// enable WAL for better concurrency
db.pragma("journal_mode = WAL");

export function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('farmer','expert','admin')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS soil_tests(
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      crop TEXT NOT NULL,
      area REAL NOT NULL,
      location TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      result_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS expert_tickets(
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      crop TEXT NOT NULL,
      question TEXT NOT NULL,
      contact TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS uploads(
      id TEXT PRIMARY KEY,
      user_id TEXT,
      path TEXT NOT NULL,
      mime TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  // Seed an admin if none exists
  const count = db.prepare("SELECT COUNT(*) as c FROM users").get().c;
  if (count === 0) {
    const id = nanoid();
    const hash = bcrypt.hashSync("admin123", 10);

    db.prepare(`
      INSERT INTO users (id,name,contact,password_hash,role,created_at)
      VALUES (@id,@name,@contact,@hash,'admin',@ts)
    `).run({
      id,
      name: "Admin",
      contact: "admin@agrinnovate.local",
      hash,
      ts: new Date().toISOString(),
    });

    console.log("✅ Seeded admin user: admin@agrinnovate.local / admin123");
  }
}

export default db;
