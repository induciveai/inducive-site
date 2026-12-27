import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const NOT_SERVED = new Set(['.git', '.github', '.deploy', '.wrangler', '.preview', 'posts', 'scripts', 'smoke', 'worker', 'partials', 'qa', 'node_modules', 'test-results', 'README.md']);

const served = (dir) =>
  readdirSync(dir)
    .filter((name) => !(dir === ROOT && NOT_SERVED.has(name)))
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? served(path) : [path];
    })
    .filter((path) => /\.(html|txt|xml|js)$/.test(path));

test('the $19 template is not on sale', () => {
  const sold = [/8x2dR96pYcVZ6JA13heZ201/, /Copy (&amp;|&|and) Structure Template/i, /#template\b|id="template"/, /Get the template\b/i];
  const hits = served(ROOT).flatMap((path) => sold.filter((p) => p.test(readFileSync(path, 'utf8'))).map((p) => `${path.slice(ROOT.length)}: ${p}`));
  assert.deepEqual(hits, []);
});
