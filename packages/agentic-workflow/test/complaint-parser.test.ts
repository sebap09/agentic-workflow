import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractTitleAndBody } from '../src/services/complaint-parser.js';

describe('extractTitleAndBody', () => {
  it('splits "Subject:" header and body separated by a blank line', () => {
    const raw = 'Subject: Broken item\n\nMy order arrived damaged.';

    assert.deepEqual(extractTitleAndBody(raw), {
      title: 'Broken item',
      body: 'My order arrived damaged.',
    });
  });

  it('strips markdown bold around the Subject prefix and title', () => {
    const raw = '**Subject: Late delivery**\n\nIt is two weeks late.';

    assert.deepEqual(extractTitleAndBody(raw), {
      title: 'Late delivery',
      body: 'It is two weeks late.',
    });
  });

  it('normalizes Windows line endings', () => {
    const raw = 'Subject: Refund\r\n\r\nPlease refund me.\r\n';

    assert.deepEqual(extractTitleAndBody(raw), {
      title: 'Refund',
      body: 'Please refund me.',
    });
  });

  it('falls back to header-only parsing when there is no blank line after Subject', () => {
    const raw = 'Subject: Missing parcel\nThe parcel never came.';

    assert.deepEqual(extractTitleAndBody(raw), {
      title: 'Missing parcel',
      body: 'The parcel never came.',
    });
  });

  it('returns an empty title and the whole text when there is no Subject line', () => {
    const raw = '  Hello, I have a problem.  ';

    assert.deepEqual(extractTitleAndBody(raw), {
      title: '',
      body: 'Hello, I have a problem.',
    });
  });
});
