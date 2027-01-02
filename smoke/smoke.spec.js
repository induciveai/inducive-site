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
  '/lead-response/',
  '/blog/',
  '/404.html',
  '/design-system/',
  '/work/',
  '/work/hvac/',
  '/work/plumbing/',
  '/work/roofing/',
  '/work/dental/',
  '/work/med-spa/',
  '/work/law-firm/',
  '/templates/',
  '/working-files-kit/',
  '/working-files-kit/sample/',
  '/everything/',
  '/email-check/',
  '/cross-stitch-pattern-from-photo.html',
  '/free-dog-cross-stitch-pattern.html',
  '/free-cat-cross-stitch-pattern.html',
  '/privacy.html',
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

test('mobile menu opens, closes on Escape and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const button = page.locator('.site-header .menu-button');
  const panel = page.locator('#site-nav');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
});

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`home: price and the /sprint/ button are in the first screen at ${width}`, async ({ page }) => {
    await page.route(/googletagmanager\.com/, (route) => route.abort());
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const sel of ['#hero-title', '.offer-hero .hero-price', '.offer-hero a.btn[href="/sprint/"]']) {
      const box = await page.locator(sel).boundingBox();
      expect(box.y + box.height, sel).toBeLessThan(height);
    }
    await expect(page.locator('.offer-hero .hero-price')).toContainText('$299');
  });
}

test('home: the share image is the $299 card', async ({ page, request }) => {
  await page.route(/googletagmanager\.com/, (route) => route.abort());
  await page.goto('/');
  for (const [image, alt] of [['meta[property="og:image"]', 'meta[property="og:image:alt"]'], ['meta[name="twitter:image"]', 'meta[name="twitter:image:alt"]']]) {
    await expect(page.locator(image)).toHaveAttribute('content', 'https://inducive.ai/assets/brand/og-sprint.png');
    await expect(page.locator(alt)).toHaveAttribute('content', /\$299 once.*48 hours of your complete brief.*full refund/);
  }
  expect((await request.get('/assets/brand/og-sprint.png')).status()).toBe(200);
});

test('home: a click through to /sprint/ is counted', async ({ page }) => {
  await page.route(/googletagmanager\.com/, (route) => route.abort());
  await page.goto('/');
  await page.evaluate(() => {
    window.__events = [];
    window.gtag = (...args) => window.__events.push(args);
    document.addEventListener('click', (e) => e.preventDefault());
  });
  await page.locator('.offer-hero a.btn[href="/sprint/"]').click();
  expect((await page.evaluate(() => window.__events)).map((e) => e[1])).toEqual(['sprint_click']);
});

test('desktop nav sits on one row inside the header', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('.site-header .menu-button')).toBeHidden();
  const ok = await page.evaluate(() => {
    const header = document.querySelector('.site-header').getBoundingClientRect();
    const links = [...document.querySelectorAll('.site-nav__list a, .site-nav__cta')].map((a) => a.getBoundingClientRect());
    const tops = new Set(links.map((r) => Math.round(r.top + r.height / 2)));
    return links.every((r) => r.bottom <= header.bottom && r.right <= header.right) && tops.size <= 2;
  });
  expect(ok).toBe(true);
});

// The header was cut from eight links to four; nothing it used to reach may
// fall out of the chrome.
test('every destination the old header linked to is in the header or footer', async ({ page }) => {
  const old = ['https://pipfeed.com/', '/webreader/', '/feedline/', '/sprint/', '/work/', '/templates/', '/blog/', '/how-it-works'];
  for (const path of ['/', '/webreader/', '/blog/']) {
    await page.goto(path);
    const chrome = await page.$$eval('.site-header a, .site-footer a', (links) => links.map((a) => a.getAttribute('href').split('?')[0]));
    expect(old.filter((h) => !chrome.includes(h)), path).toEqual([]);
  }
});

test('lead response is a demo: no checkout link, no offer data', async ({ request }) => {
  const html = await (await request.get('/lead-response/')).text();
  expect(html).not.toMatch(/buy\.stripe\.com|InStock|retainer|refund|Set it up for/i);
  expect(html).toContain('not on sale');
});

// The buying clicks are the only way we see a buyer, so a silent break matters.
test('outbound clicks are tagged and sent to GA4; internal links are not', async ({ page, context }) => {
  await context.route(/^https:\/\//, (route) => route.abort());
  await page.goto('/everything/');
  // Read events through a stub: the real tag is blocked above.
  await page.evaluate(() => {
    window.__events = [];
    window.gtag = (...args) => window.__events.push(args);
    document.addEventListener('click', (e) => e.preventDefault());
  });
  const hosts = [];
  for (const host of ['api.market', 'buy.stripe.com', 'forsale.godaddy.com', 'leanpub.com', 'thegeeklabs.com']) {
    if (await page.locator(`main a[href^="https://${host}/"]`).count()) hosts.push(host);
  }
  expect(hosts).toContain('api.market');
  for (const host of hosts) {
    await page.locator(`main a[href^="https://${host}/"]`).first().click();
  }
  await page.locator('main a[href="/work/"]').click();
  const events = await page.evaluate(() => window.__events);
  expect(events.map((e) => e[2].destination)).toEqual(hosts);
  for (const [, name, params] of events) {
    expect(name).toBe('outbound_click');
    expect(params.link_url).toContain('utm_source=inducive.ai');
  }
  const internal = await page.$$eval('a[href^="/"]', (links) => links.map((a) => a.getAttribute('href')));
  expect(internal.filter((h) => h.includes('utm_'))).toEqual([]);
});


const TYPES = { 16: 'TXT', 15: 'MX', TXT: 'TXT', MX: 'MX' };

async function stubDns(page, zone) {
  const answer = (route) => {
    const u = new URL(route.request().url());
    const name = u.searchParams.get('name');
    const type = TYPES[u.searchParams.get('type')];
    const v = zone[name]?.[type];
    let body;
    if (v === 'FAIL') body = { Status: 2 };
    else if (v === 'NX') body = { Status: 3 };
    else body = { Status: 0, Answer: (v || []).map((data) => ({ name: `${name}.`, type: type === 'TXT' ? 16 : 15, data })) };
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  };
  await page.route(/^https:\/\/dns\.google\/resolve/, answer);
  await page.route(/^https:\/\/cloudflare-dns\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"Status":2}' })
  );
  await page.route(/googletagmanager\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
}

async function check(page, zone, input) {
  await stubDns(page, zone);
  await page.goto('/email-check/');
  await page.fill('#ec-domain', input);
  await page.click('#ec-form button[type="submit"]');
  await expect(page.locator('#ec-results')).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#ec-results .ec-summary')).toBeVisible();
  return page.locator('#ec-results');
}

const events = (page) =>
  page.evaluate(() => window.dataLayer.map((a) => Array.from(a)).filter((a) => a[0] === 'event'));

const GOOGLE_MX = { MX: ['1 smtp.google.com.'] };

test('dropped email fix is not on sale: no checkout link, price or offer data', async ({ request }) => {
  for (const path of ['/email-check/', '/everything/', '/llms.txt', '/assets/js/email-check.js']) {
    const body = await (await request.get(path)).text();
    expect(body, path).not.toContain('aFacN57u23lp3xo5jxeZ206');
    expect(body, path).not.toMatch(/records written for you|Fix my domain|begin_checkout/);
  }
  expect(await (await request.get('/email-check/')).text()).not.toMatch(/\$49|"Offer"|[Rr]efund/);
});

test('email check: no SPF and no DMARC show both faults, free fixes', async ({ page }) => {
  const results = await check(page, { 'example.com': { TXT: ['google-site-verification=x'], ...GOOGLE_MX }, '_dmarc.example.com': { TXT: 'NX' } }, 'https://www.Example.com/contact');
  await expect(results).toContainText('Checked: example.com');
  await expect(results).toContainText('No SPF record found at example.com.');
  await expect(results).toContainText('List every service that sends mail as your domain. A record that leaves one out can stop real mail.');
  await expect(results).toContainText('v=spf1 include:_spf.google.com ~all');
  await expect(results).toContainText('No DMARC record found at _dmarc.example.com.');
  await expect(results).toContainText('v=DMARC1; p=none');
  await expect(results).toContainText('it changes nothing about how your mail is delivered');
  await expect(results).toContainText('5,000 or more messages a day');
  await expect(results.locator('a[href="https://support.google.com/a/answer/81126"]')).toBeVisible();
  await expect(results).toContainText('DKIM cannot be fully checked from outside: each service picks its own selector name, which is not public.');
  await expect(results).not.toContainText(/spam|rejected|broken/i);
});

test('email check: two SPF records show one merged record', async ({ page }) => {
  const results = await check(page, {
    'example.com': { TXT: ['v=spf1 include:_spf.google.com ~all', 'v=spf1 include:servers.mcsv.net -all'], ...GOOGLE_MX },
    '_dmarc.example.com': { TXT: ['v=DMARC1; p=none'] },
  }, 'example.com');
  await expect(results).toContainText('2 SPF records found at example.com');
  await expect(results.locator('.ec-fix')).toContainText('v=spf1 include:_spf.google.com include:servers.mcsv.net ~all');
  await expect(results).toContainText('delete both old records');
});

test('email check: more than 10 lookups lists each include with its cost', async ({ page }) => {
  const zone = { 'example.com': { TXT: ['v=spf1 a mx include:s.example.net include:s.example.net include:b.example.net ~all'] }, '_dmarc.example.com': { TXT: ['v=DMARC1; p=none'] } };
  zone['s.example.net'] = { TXT: ['v=spf1 include:l.example.net -all'] };
  zone['l.example.net'] = { TXT: ['v=spf1 ip4:1.1.1.1 -all'] };
  zone['b.example.net'] = { TXT: ['v=spf1 a ptr mx exists:x.example.net -all'] };
  const results = await check(page, zone, 'example.com');
  await expect(results).toContainText('This record needs 11 DNS lookups. The limit is 10');
  await expect(results.locator('.ec-lookups tbody tr')).toHaveCount(5);
  await expect(results.locator('.ec-lookups')).toContainText('include:b.example.net');
  await expect(results).toContainText('move one sender');
});

test('email check: an include loop is named as a loop, not as too many lookups', async ({ page }) => {
  const results = await check(page, {
    'example.com': { TXT: ['v=spf1 include:a.example.net ~all'] },
    'a.example.net': { TXT: ['v=spf1 include:example.com ~all'] },
    '_dmarc.example.com': { TXT: ['v=DMARC1; p=none'] },
  }, 'example.com');
  await expect(results.locator('.ec-summary')).toContainText('includes itself in a loop');
  await expect(results.locator('.ec-summary')).not.toContainText('more than 10');
});

test('email check: two DMARC records are a fault', async ({ page }) => {
  const results = await check(page, { 'example.com': { TXT: ['v=spf1 -all'] }, '_dmarc.example.com': { TXT: ['v=DMARC1; p=none', 'v=DMARC1; p=reject'] } }, 'example.com');
  await expect(results).toContainText('2 DMARC records found at _dmarc.example.com. Receivers ignore DMARC when there is more than one.');
});

test('email check: failed lookups say "could not check", never "no record"', async ({ page }) => {
  const results = await check(page, { 'example.com': { TXT: 'FAIL', MX: 'FAIL' }, '_dmarc.example.com': { TXT: 'FAIL' } }, 'example.com');
  await expect(results.locator('.ec-block').first()).toContainText('We could not check this.');
  await expect(results).not.toContainText('No SPF record');
  await expect(results).not.toContainText('No DMARC record');
  expect((await events(page)).find((e) => e[1] === 'email_check_run')[2]).toEqual({ result_category: 'error' });
});

test('email check: a domain that does not exist', async ({ page }) => {
  const results = await check(page, { 'nope-example.com': { TXT: 'NX', MX: 'NX' } }, 'nope-example.com');
  await expect(results).toContainText('This domain does not exist.');
});

test('email check: a clean domain says no fault of the four kinds', async ({ page }) => {
  const results = await check(page, { 'example.com': { TXT: ['v=spf1 include:_spf.google.com ~all'], ...GOOGLE_MX }, '_spf.google.com': { TXT: ['v=spf1 ip4:1.2.3.0/24 ~all'] }, '_dmarc.example.com': { TXT: ['v=DMARC1; p=none'] } }, 'jane@example.com');
  await expect(results).toContainText('We found no fault of the four kinds this page checks');
  await expect(results).not.toContainText('pay us');
  await expect(results).toContainText('p=none: monitoring only');
});

test('email check: record text is shown as text, never run as HTML', async ({ page }) => {
  let dialog = false;
  page.on('dialog', (d) => { dialog = true; d.dismiss(); });
  const evil = 'v=spf1 include:<img src=x onerror=alert(1)>.example.net ~all';
  const results = await check(page, { 'example.com': { TXT: [evil, 'v=spf1 -all'] }, '_dmarc.example.com': { TXT: ['v=DMARC1; p=<b>bold</b><script>alert(2)</script>'] } }, 'example.com');
  await expect(results).toContainText(evil);
  await expect(results).toContainText('<script>alert(2)</script>');
  expect(await results.locator('img, script, b').count()).toBe(0);
  expect(dialog).toBe(false);
});

test('email check: bad input gets a clear message and no lookup', async ({ page }) => {
  let lookups = 0;
  await page.route(/dns\.google|cloudflare-dns\.com/, (route) => { lookups++; return route.abort(); });
  await page.goto('/email-check/');
  await page.fill('#ec-domain', 'not a domain');
  await page.click('#ec-form button[type="submit"]');
  await expect(page.locator('#ec-results .ec-error')).toContainText('does not look like a domain');
  expect(lookups).toBe(0);
});

test('email check: analytics get only a category, the domain stays out of the URL and storage', async ({ page }) => {
  const results = await check(page, { 'secret-example.com': { TXT: ['v=spf1 -all'] }, '_dmarc.secret-example.com': { TXT: 'NX' } }, 'secret-example.com');
  await expect(results).toContainText('No DMARC record');
  const run = (await events(page)).filter((e) => e[1] === 'email_check_run');
  expect(run).toEqual([['event', 'email_check_run', { result_category: 'dmarc_missing' }]]);
  expect(JSON.stringify(await page.evaluate(() => window.dataLayer.map((a) => Array.from(a))))).not.toContain('secret-example');
  expect(page.url()).not.toContain('secret');
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, '']);

});

test('email check: form and result area are in the first screen at 390px, menu works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await stubDns(page, {});
  await page.goto('/email-check/');
  for (const sel of ['h1', '#ec-domain', '#ec-form button', '#ec-results']) {
    const box = await page.locator(sel).boundingBox();
    expect(box.y, sel).toBeLessThan(844);
  }
  const button = page.locator('.site-header .menu-button');
  await button.click();
  await expect(page.locator('#site-nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-nav')).toBeHidden();
});

const CS = '/cross-stitch-pattern-from-photo.html';

async function openCrossStitch(page, status, sent = []) {
  await page.route(/googletagmanager\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.route('**/api/cross-stitch/signup', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ status, contentType: 'application/json', body: '{}' });
  });
  await page.goto(CS);
}

test('cross-stitch: sign-up shows success, flags an automated visit and records one event', async ({ page }) => {
  const sent = [];
  await openCrossStitch(page, 200, sent);
  await page.fill('#email-top', 'jane@example.com');
  await page.click('#email-top + button');
  await expect(page.locator('#status-top')).toContainText('Saved');
  expect(sent).toEqual([{ email: 'jane@example.com', company_url: '', internal: true }]);
  expect(await page.evaluate(() => window['ga-disable-G-Z2FFBD9T5H'])).toBe(true);
  expect((await events(page)).map((e) => e[1])).toEqual(['sign_up']);
});

test('cross-stitch: bad address is refused without a request, server failure is shown', async ({ page }) => {
  const sent = [];
  await openCrossStitch(page, 500, sent);
  for (const bad of ['', 'jane@', 'jane example.com']) {
    await page.fill('#email-end', bad);
    await page.click('#email-end + button');
    await expect(page.locator('#status-end')).toContainText('Enter a full email address');
  }
  expect(sent).toEqual([]);
  await page.fill('#email-end', 'jane@example.com');
  await page.click('#email-end + button');
  await expect(page.locator('#status-end')).toContainText('That did not save');
  expect(await events(page)).toEqual([]);
});

test('cross-stitch: sample download is recorded and the file is served', async ({ page, request }) => {
  await openCrossStitch(page, 200);
  await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()));
  await page.click('[data-sample]');
  expect((await events(page)).map((e) => e[1])).toEqual(['sample_download']);
  const file = await request.get('/assets/cross-stitch/dog-cross-stitch-pattern.pdf');
  expect(file.headers()['content-type']).toBe('application/pdf');
});

for (const animal of ['dog', 'cat']) {
  test(`cross-stitch: free ${animal} page records its download and serves the PDF`, async ({ page, request }) => {
    await page.addInitScript(() => { window.sent = []; });
    await page.goto(`${BASE}/free-${animal}-cross-stitch-pattern.html`);
    await page.evaluate(() => {
      window.gtag = (...args) => window.sent.push(args);
      document.addEventListener('click', (e) => e.preventDefault());
    });
    await page.click('#download');
    expect(await page.evaluate(() => window.sent)).toEqual([['event', 'sample_download', { file_name: `${animal}-cross-stitch-pattern.pdf` }]]);
    const file = await request.get(`/assets/cross-stitch/${animal}-cross-stitch-pattern.pdf`);
    expect(file.status()).toBe(200);
    expect(file.headers()['content-type']).toBe('application/pdf');
  });
}

for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]]) {
  test(`cross-stitch: "Not on sale yet" and the price are in the first screen at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openCrossStitch(page, 200);
    const box = await page.locator('.cs-price').boundingBox();
    expect(box.y + box.height).toBeLessThan(height);
    await expect(page.locator('.cs-price')).toHaveText('Not on sale yet. Planned price $4.99, once.');
  });
}

for (const slug of ['hvac', 'plumbing', 'roofing', 'dental', 'med-spa', 'law-firm']) {
  test(`/work/${slug}/ fits 320px and its open menu takes focus`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(`/work/${slug}/`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const button = page.locator('[data-menu-button]');
    await expect(button).toBeInViewport({ ratio: 1 });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#site-nav a').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#site-nav a').nth(1)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await page.setViewportSize({ width: 1080, height: 720 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1080);
  });
}

for (const slug of ['hvac', 'plumbing', 'roofing', 'dental', 'med-spa', 'law-firm']) {
  test(`/work/${slug}/ open menu reaches every link on a sideways phone`, async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await page.goto(`/work/${slug}/`);
    await page.locator('[data-menu-button]').click();
    const menu = page.locator('#site-nav');
    const links = menu.locator('a');
    const box = await menu.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(320);
    for (let index = 0; index < await links.count(); index += 1) {
      await expect(links.nth(index)).toBeFocused();
      await expect(links.nth(index)).toBeInViewport({ ratio: 0.99 });
      await page.keyboard.press('Tab');
    }
    await menu.evaluate((element) => element.scrollTo({ top: 0, behavior: 'instant' }));
    await menu.hover();
    await page.mouse.wheel(0, 1000);
    await expect(links.last()).toBeInViewport({ ratio: 0.99 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}
