import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { loadPromptFromYamlSync } from '@agentic-workflow/shared';
import { loadPrompt } from '../src/prompt-loader.js';

describe('loadPromptFromYamlSync', () => {
  let dir: string;

  before(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'prompt-test-'));
  });

  after(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns the content field and replaces every {placeholder}', () => {
    const file = path.join(dir, 'p.yaml');
    writeFileSync(file, 'name: "x"\nversion: "1"\ndescription: "y"\ncontent: |\n  Hello {name}, bye {name}.\n');

    const prompt = loadPromptFromYamlSync(file, { name: 'Anna' });

    assert.equal(prompt, 'Hello Anna, bye Anna.\n');
  });

  it('leaves unknown placeholders untouched', () => {
    const file = path.join(dir, 'q.yaml');
    writeFileSync(file, 'name: "x"\nversion: "1"\ndescription: "y"\ncontent: "{a} {b}"\n');

    assert.equal(loadPromptFromYamlSync(file, { a: 1 }), '1 {b}');
  });
});

describe('loadPrompt (agentic-workflow prompts)', () => {
  it('loads the data extraction prompt regardless of cwd', () => {
    const prompt = loadPrompt('complaint-data-extraction-agent');

    assert.match(prompt, /orderNumber/);
    assert.match(prompt, /issueSummary/);
  });
});
