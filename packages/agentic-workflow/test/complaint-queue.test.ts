import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

// DB_PATH must be set before db.ts is loaded, so the database lives in a temp dir.
const tempDir = mkdtempSync(path.join(tmpdir(), 'queue-test-'));
process.env.DB_PATH = path.join(tempDir, 'test.db');

const dbService = await import('../src/db/db-service.js');
const db = await import('../src/db/db.js');
const { ComplaintStatus } = await import('../src/db/types.js');

const extracted = {
  orderNumber: 1001,
  isUrgent: 'HIGH',
  customerDetails: {
    firstName: 'Anna',
    surname: 'Kowalska',
    email: 'anna@example.com',
    prefix: '+48',
    phone: '123 456 789',
  },
  issueSummary: 'Item arrived broken',
};

describe('complaint queue (SQLite)', () => {
  after(() => {
    db.closeDb();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns no item when the queue is empty', () => {
    const item = dbService.selectFirstItemFromQueue();

    assert.equal(item, undefined);
  });

  it('saves an email and complaint and enqueues it as CREATED', () => {
    const email = dbService.saveEmail('Broken item', 'It arrived broken.');
    const complaint = dbService.saveComplaint(email.id, extracted);
    dbService.addComplaintToQueue(complaint.id, ComplaintStatus.CREATED);

    const item = dbService.selectFirstItemFromQueue();

    assert.equal(item?.complaint_id, complaint.id);
    assert.equal(item?.status, ComplaintStatus.CREATED);
  });

  it('moves the item out of CREATED when its status is updated', () => {
    const item = dbService.selectFirstItemFromQueue();
    assert.ok(item);

    dbService.updateItemStatus(item.complaint_id, ComplaintStatus.AWAITING_HUMAN_INPUT);

    assert.equal(dbService.selectFirstItemFromQueue(), undefined);
  });

  it('stores and returns the latest assistant output for a complaint', () => {
    const email = dbService.saveEmail('Refund', 'Please refund.');
    const complaint = dbService.saveComplaint(email.id, extracted);

    dbService.saveComplaintAssistantOutput(
      {
        reasoning: { loyaltyLevel: 'gold', orderTotal: 250, currency: 'PLN' },
        steps: { firstStep: 'a', secondStep: 'b', thirdStep: 'c' },
      } as any,
      complaint.id,
    );

    const output = dbService.getComplaintAssistantOutputByComplaintId(complaint.id);

    assert.equal(output?.loyalty_level, 'gold');
    assert.equal(output?.order_total, 250);
    assert.equal(output?.first_step, 'a');
  });
});
