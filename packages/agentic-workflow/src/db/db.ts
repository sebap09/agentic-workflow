import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DB_PATH = process.env.DB_PATH ?? fileURLToPath(new URL('../../data/app.db', import.meta.url));

mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Mirrors ExtractedComplaintResponseSchema (src/agents/data-extraction-agent.ts)
db.exec(`
  CREATE TABLE IF NOT EXISTS extracted_complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    order_number INTEGER NOT NULL,
    is_urgent TEXT NOT NULL,
    customer_first_name TEXT NOT NULL,
    customer_surname TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_prefix TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    issue_summary TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prefix TEXT NOT NULL,
    first_name TEXT NOT NULL,
    surname TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number INTEGER NOT NULL UNIQUE,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

export const insertExtractedComplaintStmt = db.prepare(`
  INSERT INTO extracted_complaints (
    title, order_number, is_urgent,
    customer_first_name, customer_surname, customer_email, customer_prefix, customer_phone,
    issue_summary
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

export function closeDb(): void {
  db.close();
}
