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

test('the $299 Sprint is not on sale', () => {
  const sold = [/5kQaEX4hQcVZ9VMaDReZ200/, /Buy the Sprint|See the (\$299 )?(Landing Page )?Sprint|Get your [a-z ]+ page\b|\$299 Sprint/i, /\$299 (once|flat)|Sprint[^.<]{0,20}\$299/i, /<a [^>]*href="(https:\/\/inducive\.ai)?\/sprint\/(\?[^"#]*)?(#(?!template)[^"]*)?"/];
  const promisesDelivery = /live in 48(\s|&nbsp;)hours|48-hour clock/i;
  const afterPayment = join(ROOT, 'thanks.html');
  const hits = served(ROOT).flatMap((path) => (path === afterPayment ? sold : [...sold, promisesDelivery]).filter((p) => p.test(readFileSync(path, 'utf8'))).map((p) => `${path.slice(ROOT.length)}: ${p}`));
  assert.deepEqual(hits, []);
});

test('/sprint/ stays up, says it is not sold and is kept out of search', () => {
  const page = readFileSync(join(ROOT, 'sprint/index.html'), 'utf8');
  assert.match(page, /We no longer sell the Landing Page Sprint/);
  assert.match(page, /name="robots" content="noindex"/);
  assert.doesNotMatch(page, /InStock|"@type": "Offer"/);
  assert.doesNotMatch(readFileSync(join(ROOT, 'sitemap.xml'), 'utf8'), /\/sprint\//);
});
