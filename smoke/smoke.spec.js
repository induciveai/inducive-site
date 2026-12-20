import { test, expect } from '@playwright/test';

const BASE = 'http://127.0.0.1:4173';

// Entry pages that must render cleanly. Cloudflare Pages serves extensionless
// URLs (foo.html at /foo) and directories via index.html; local http.server
// only does the latter, so direct files are listed explicitly here.
const pages = [
  '/',
  '/how-it-works.html',
  '/terms.html',
  '/webreader/',
  '/feedline/',
  '/sprint/',
  '/blog/',
  '/404.html',
];

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('pages render cleanly', () => {
  for (const vp of viewports) {
    for (const path of pages) {
      test(`${vp.name} ${path}`, async ({ page }) => {
        const errors = [];
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text());
        });
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const resp = await page.goto(path);
        expect([200, 301, 302, 304]).toContain(resp.status());
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);
        expect(errors).toEqual([]);
      });
    }
  }
});

test('no broken same-origin links', async ({ request }) => {
  const links = new Set();
  for (const path of pages) {
    const resp = await request.get(path);
    const html = await resp.text();
    const re = /href=["']([^"']+)["']/g;
    let m;
    while ((m = re.exec(html))) {
      const h = m[1];
      if (!h) continue;
      const clean = h.split('#')[0];
      if (!clean) continue;
      if (/^(https?:|mailto:|tel:|javascript:|data:|\/\/)/i.test(clean)) continue;
      let abs;
      try {
        abs = new URL(clean, BASE + path).href;
      } catch {
        continue;
      }
      if (new URL(abs).origin !== BASE) continue;
      links.add(abs);
    }
  }

  const failures = [];
  for (const url of links) {
    const u = new URL(url);
    if (u.hostname !== '127.0.0.1' || u.port !== '4173') continue;
    // http.server has no clean-URL extension dropping, so an extensionless
    // path like /how-it-works maps to how-it-works.html under Pages.
    const candidates = [u.pathname];
    const last = u.pathname.split('/').pop() || '';
    if (last && !last.includes('.')) candidates.push(u.pathname.replace(/\/$/, '') + '.html');
    let ok = false;
    for (const c of candidates) {
      const r = await request.get(BASE + c);
      if (r.status() < 400) { ok = true; break; }
    }
    if (!ok) failures.push(url);
  }
  expect(failures).toEqual([]);
});
