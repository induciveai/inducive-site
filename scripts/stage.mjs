#!/usr/bin/env node
// Stage the public site into .deploy/ for a Cloudflare Workers static-assets deploy.
//
// 1. Regenerate the blog (blog/ + sitemap.xml) from posts/.
// 2. Stage only the public files into .deploy/ (source and tooling stay out).
//
// The deploy and preview workflows call this, then run wrangler against .deploy/.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const STAGE = join(ROOT, '.deploy');

// 1. Build the blog.
execSync('node scripts/build.mjs', { cwd: ROOT, stdio: 'inherit' });

// 2. Stage public files only.
rmSync(STAGE, { recursive: true, force: true });
mkdirSync(STAGE, { recursive: true });

const EXCLUDE = new Set([
  '.git',
  '.github',
  '.deploy',
  '.wrangler',
  '.preview',
  'posts',
  'scripts',
  'smoke',
  'worker',
  'partials',
  'qa',
  'node_modules',
  'README.md',
  '.gitignore',
  'wrangler.toml',
]);

for (const entry of readdirSync(ROOT)) {
  if (EXCLUDE.has(entry)) continue;
  cpSync(join(ROOT, entry), join(STAGE, entry), { recursive: true });
}
