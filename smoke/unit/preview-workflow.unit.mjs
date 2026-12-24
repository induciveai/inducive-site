// Guards ENG-112: branch code must not run beside the Cloudflare deploy token.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const yml = readFileSync(new URL('../../.github/workflows/preview.yml', import.meta.url), 'utf8');
const [build, preview] = yml.split('\n  preview:\n');

test('the preview job that runs branch code has no secrets', () => {
  assert.match(build, /node scripts\/stage\.mjs/);
  assert.doesNotMatch(build, /secrets\./);
});

test('the preview job with the deploy token runs from main and runs no repo script', () => {
  assert.match(preview, /ref: main\n/);
  assert.doesNotMatch(preview, /node scripts|npm (ci|install|run)/);
});
