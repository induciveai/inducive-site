// Shared site chrome: one source (partials/*.html) for the head assets, the
// header and the footer of every page.
//
//   - Static pages carry marker comments around each region:
//       <!-- chrome:head -->   … <!-- /chrome:head -->
//       <!-- chrome:header --> … <!-- /chrome:header -->
//       <!-- chrome:footer --> … <!-- /chrome:footer -->
//     stampPages() rewrites everything between the markers from the partials.
//     Edit partials/, then run `node scripts/build.mjs`; never edit a region by hand.
//   - Generated blog pages call chrome() directly.
//   - Page-specific content inside a region survives restamping when it is wrapped in
//     <!-- keep:NAME --> … <!-- /keep:NAME --> and the partial has a {{keep:NAME}} slot.
//   - aria-current="page" is set on the header nav link whose section holds the page.

import fs from "node:fs";
import path from "node:path";

const REGIONS = ["head", "header", "footer"];

export function loadPartials(root) {
  const out = {};
  for (const r of REGIONS) out[r] = fs.readFileSync(path.join(root, "partials", `${r}.html`), "utf8").replace(/\n+$/, "");
  return out;
}

// The header has four links, so the product pages it no longer lists by name
// count as part of "/everything/" and still show where the visitor is.
const NAV_SECTIONS = {
  "/everything/": ["/webreader/", "/feedline/", "/social-downloader/", "/sprint/", "/lead-response/", "/email-check/", "/templates/", "/work/", "/working-files-kit/", "/cross-stitch-pattern-from-photo", "/free-dog-cross-stitch-pattern", "/free-cat-cross-stitch-pattern"],
};

// "/webreader/docs/" is in the "/webreader/" section; "/how-it-works" matches itself.
function matches(urlPath, href) {
  if (href === "/") return urlPath === "/";
  if (href.endsWith("/")) return urlPath.startsWith(href);
  return urlPath === href || urlPath === `${href}.html` || urlPath === `${href}/`;
}
const inSection = (urlPath, href) => matches(urlPath, href) || (NAV_SECTIONS[href] || []).some((h) => matches(urlPath, h));

function markCurrent(html, urlPath) {
  if (!urlPath) return html;
  return html.replace(/(<ul class="site-nav__list">)([\s\S]*?)(<\/ul>)/, (_, open, list, close) => {
    let done = false;
    const marked = list.replace(/<a href="([^"]+)">/g, (m, href) => {
      if (done || !inSection(urlPath, href)) return m;
      done = true;
      return `<a href="${href}" aria-current="page">`;
    });
    return open + marked + close;
  });
}

function fillKeeps(html, keeps) {
  return html.replace(/^[ \t]*\{\{keep:([\w-]+)\}\}\n?/gm, (_, name) => (keeps[name] ? `${keeps[name]}\n` : ""));
}

const PAGE_CTA = {
  "/lead-response/": '<a class="btn btn-small site-nav__cta" href="/lead-response/">See how it works</a>',
  "/cross-stitch-pattern-from-photo.html": '<a class="btn btn-small site-nav__cta" href="#notify">Tell me when it opens</a>',
  "/free-dog-cross-stitch-pattern.html": '<a class="btn btn-small site-nav__cta" href="#download">Get the free PDF</a>',
  "/free-cat-cross-stitch-pattern.html": '<a class="btn btn-small site-nav__cta" href="#download">Get the free PDF</a>',
};

const PAGE_SHARE = {
  "/": {
    file: "og-sprint.png",
    alt: "Inducive: a new web page for your business. $299 once. Written, built and live within 48 hours of your complete brief, or a full refund.",
  },
};

const useShare = (html, share) =>
  share
    ? html
        .replaceAll("/assets/brand/og-image.png", () => `/assets/brand/${share.file}`)
        .replace(/((?:og|twitter):image:alt" content=")[^"]*/g, (_, start) => start + share.alt)
    : html;

const dropShareImage = (html) => html.replace(/^.*(?:property="og:image|name="twitter:image).*\n/gm, "");

const useCta = (html, cta) => (cta ? html.replace(/<a class="btn btn-small site-nav__cta"[^>]*>[^<]*<\/a>/, () => cta) : html);

// Render one region. `urlPath` is the page's public path ("/blog/"), `keeps` maps
// slot names to the preserved markup (including its keep markers).
export function chrome(partials, region, { urlPath = "", keeps = {}, ownShareImage = false } = {}) {
  let html = fillKeeps(partials[region], keeps);
  if (region === "header") html = useCta(markCurrent(html, urlPath), PAGE_CTA[urlPath]);
  if (region === "head") html = useShare(html, PAGE_SHARE[urlPath]);
  if (region === "head" && ownShareImage) html = dropShareImage(html);
  return html;
}

const marker = (region) => ({
  re: new RegExp(`([ \\t]*)<!-- chrome:${region} -->\\n[\\s\\S]*?<!-- /chrome:${region} -->`),
  open: `<!-- chrome:${region} -->`,
  close: `<!-- /chrome:${region} -->`,
});

function collectKeeps(block) {
  const keeps = {};
  const re = /[ \t]*<!-- keep:([\w-]+) -->[\s\S]*?<!-- \/keep:\1 -->/g;
  let m;
  while ((m = re.exec(block))) keeps[m[1]] = m[0];
  return keeps;
}

// Public URL path for a page file relative to the site root.
export function urlPathFor(rel) {
  const p = "/" + rel.split(path.sep).join("/");
  return p.endsWith("/index.html") ? p.slice(0, -"index.html".length) : p;
}

// Replace every chrome region in one HTML string. Returns { html, regions }.
export function stampHtml(partials, src, urlPath) {
  let html = src;
  const regions = [];
  for (const region of REGIONS) {
    const { re, open, close } = marker(region);
    html = html.replace(re, (block, indent) => {
      regions.push(region);
      const body = chrome(partials, region, { urlPath, keeps: collectKeeps(block) });
      return `${indent}${open}\n${body}\n${indent}${close}`;
    });
  }
  return { html, regions };
}

function htmlFiles(dir, root, skip) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = path.relative(root, full);
    if (ent.isDirectory()) {
      if (ent.name.startsWith(".") || skip.has(rel)) continue;
      out.push(...htmlFiles(full, root, skip));
    } else if (ent.name.endsWith(".html")) out.push(rel);
  }
  return out;
}

// Stamp every static page under `root` that has chrome markers.
// Returns [{ rel, changed, regions }].
export function stampPages(root, partials, { skip = [] } = {}) {
  const skipSet = new Set(["node_modules", "partials", "posts", "scripts", "smoke", "worker", "qa", ...skip]);
  const results = [];
  for (const rel of htmlFiles(root, root, skipSet)) {
    const file = path.join(root, rel);
    const src = fs.readFileSync(file, "utf8");
    if (!src.includes("<!-- chrome:")) continue;
    const { html, regions } = stampHtml(partials, src, urlPathFor(rel));
    if (html !== src) fs.writeFileSync(file, html);
    results.push({ rel, changed: html !== src, regions });
  }
  return results;
}
