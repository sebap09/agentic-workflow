import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NewComplaintEventSchema } from '../src/services/dto-mapper.js';

describe('NewComplaintEventSchema', () => {
  it('accepts a valid webhook payload', () => {
    const result = NewComplaintEventSchema.safeParse({
      event: 'new_complaint',
      data: { complaint: 'Subject: Hi\n\nBody' },
    });

    assert.equal(result.success, true);
  });

  it('rejects a payload without the data.complaint field', () => {
    const result = NewComplaintEventSchema.safeParse({
      event: 'new_complaint',
      data: {},
    });

    assert.equal(result.success, false);
  });

  it('rejects a complaint that is empty or whitespace only', () => {
    const result = NewComplaintEventSchema.safeParse({
      event: 'new_complaint',
      data: { complaint: '   ' },
    });

    assert.equal(result.success, false);
  });

  it('trims the complaint text', () => {
    const result = NewComplaintEventSchema.parse({
      event: 'new_complaint',
      data: { complaint: '  hello  ' },
    });

    assert.equal(result.data.complaint, 'hello');
  });
});
