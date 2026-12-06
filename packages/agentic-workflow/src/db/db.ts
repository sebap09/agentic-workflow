import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DB_PATH = process.env.DB_PATH ?? fileURLToPath(new URL('../../data/app.db', import.meta.url));

mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// emails
db.exec(`
  CREATE TABLE IF NOT EXISTS emails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT NOT NULL
  );
`);

export const insertEmailStmt = db.prepare(`
  INSERT INTO emails (
    title, body
  ) VALUES (?, ?)
  RETURNING *
`);

export const selectEmailByIdStmt = db.prepare(`
  SELECT
    title,
    body
  FROM emails
  WHERE id = ?
`);

// complaints
db.exec(`
  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email_id INTEGER NOT NULL REFERENCES emails(id),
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

export const selectComplaintsStmt = db.prepare(`
  SELECT
    id,
    email_id,
    order_number,
    is_urgent,
    customer_first_name,
    customer_surname,
    customer_email,
    customer_prefix,
    customer_phone,
    issue_summary,
    created_at
  FROM complaints
  ORDER BY created_at DESC, id DESC
`);

export const insertComplaintStmt = db.prepare(`
  INSERT INTO complaints (
    email_id, order_number, is_urgent,
    customer_first_name, customer_surname, customer_email, customer_prefix, customer_phone,
    issue_summary
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  RETURNING *
`);

export const selectOrderNumberByComplaintId = db.prepare(`
  SELECT
    order_number
  FROM complaints
  WHERE id = ?
`);

//complaint_queue
db.exec(`
  CREATE TABLE IF NOT EXISTS complaint_queue (
    complaint_id INTEGER PRIMARY KEY REFERENCES complaints(id),
    status TEXT NOT NULL
  );
`);

export const insertComplaintToQueueStmt = db.prepare(`
  INSERT INTO complaint_queue (
    complaint_id, status
  ) VALUES (?, ?)
  RETURNING *
`);

export const selectFirstFromQueueStmt = db.prepare(`
  SELECT
    complaint_id,
    status,
    complaints.created_at
  FROM complaint_queue
  LEFT JOIN complaints
  ON complaint_queue.complaint_id = complaints.id
  WHERE status = 'CREATED'
  ORDER BY complaints.created_at ASC
  LIMIT 1
`);

export const updateItemStatusByComplaintIdStmt = db.prepare(`
  UPDATE complaint_queue
  SET status = ?
  WHERE complaint_id = ?
  RETURNING *
`);

//complaint_assistant_outputs
db.exec(`
  CREATE TABLE IF NOT EXISTS complaint_assistant_outputs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER NOT NULL REFERENCES complaints(id),
    loyalty_level TEXT NOT NULL,
    order_total REAL NOT NULL,
    currency TEXT NOT NULL,
    first_step TEXT NOT NULL,
    second_step TEXT NOT NULL,
    third_step TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

export const insertComplaintAssistantOutputStmt = db.prepare(`
  INSERT INTO complaint_assistant_outputs (
    complaint_id, loyalty_level, order_total, currency,
    first_step, second_step, third_step
  ) VALUES (?, ?, ?, ?, ?, ?, ?)
  RETURNING *
`);

export const selectComplaintAssistantOutputByComplaintIdStmt = db.prepare(`
  SELECT
    id,
    complaint_id,
    loyalty_level,
    order_total,
    currency,
    first_step,
    second_step,
    third_step,
    created_at
  FROM complaint_assistant_outputs
  WHERE complaint_id = ?
  ORDER BY created_at DESC, id DESC
  LIMIT 1
`);

export function closeDb(): void {
  db.close();
}
