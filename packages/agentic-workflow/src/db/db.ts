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

export const selectExtractedComplaintsStmt = db.prepare(`
  SELECT
    id,
    title,
    order_number,
    is_urgent,
    customer_first_name,
    customer_surname,
    customer_email,
    customer_prefix,
    customer_phone,
    issue_summary,
    created_at
  FROM extracted_complaints
  ORDER BY created_at DESC, id DESC
`);

export const insertExtractedComplaintStmt = db.prepare(`
  INSERT INTO extracted_complaints (
    title, order_number, is_urgent,
    customer_first_name, customer_surname, customer_email, customer_prefix, customer_phone,
    issue_summary
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  RETURNING *
`);

// Mirrors SuggestedNextStepsSchema (src/agents/customer-complaint-assistant.ts)
db.exec(`
  CREATE TABLE IF NOT EXISTS suggested_next_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    related_complaint_id INTEGER NOT NULL REFERENCES extracted_complaints(id),
    loyalty_level TEXT NOT NULL,
    order_total REAL NOT NULL,
    currency TEXT NOT NULL,
    first_step TEXT NOT NULL,
    second_step TEXT NOT NULL,
    third_step TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

export const insertSuggestedNextStepsStmt = db.prepare(`
  INSERT INTO suggested_next_steps (
    related_complaint_id, loyalty_level, order_total, currency,
    first_step, second_step, third_step
  ) VALUES (?, ?, ?, ?, ?, ?, ?)
  RETURNING *
`);

export const selectSuggestedNextStepsStmt = db.prepare(`
  SELECT
    id,
    related_complaint_id AS relatedComplaintId,
    loyalty_level AS loyaltyLevel,
    order_total AS orderTotal,
    currency,
    first_step AS firstStep,
    second_step AS secondStep,
    third_step AS thirdStep,
    created_at AS createdAt
  FROM suggested_next_steps
  ORDER BY created_at DESC, id DESC
`);

export const selectSuggestedNextStepsByComplaintIdStmt = db.prepare(`
  SELECT
    id,
    related_complaint_id AS relatedComplaintId,
    loyalty_level AS loyaltyLevel,
    order_total AS orderTotal,
    currency,
    first_step AS firstStep,
    second_step AS secondStep,
    third_step AS thirdStep,
    created_at AS createdAt
  FROM suggested_next_steps
  WHERE related_complaint_id = ?
  ORDER BY created_at DESC, id DESC
  LIMIT 1
`);

export const selectOrderNumberByComplaintId = db.prepare(`
  SELECT
    order_number AS orderNumber
  FROM extracted_complaints
  WHERE id = ?
`);

export function closeDb(): void {
  db.close();
}
