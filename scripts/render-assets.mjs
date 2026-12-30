// Renders the brand-rendered assets (OG image + api.market listing covers) to PNG.
// Usage: node scripts/render-assets.mjs <out-dir>
// Outputs @2x PNGs into <out-dir>; downscale with sips to the delivery size.
// Source templates live in design-system/templates/ (see brand-assets §6).
import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repo = join(__dirname, "..");
const outDir = process.argv[2] || join(repo, ".asset-out");
mkdirSync(outDir, { recursive: true });

const coverTpl = readFileSync(join(repo, "design-system/templates/cover.html"), "utf8");
const coverUrl = (name) => pathToFileURL(join(repo, "design-system/templates/cover.html")).href;

const covers = [
  { file: "webreader-cover", slug: "webreader", category: "Web reader API",
    name: "Docs to Markdown API",
    tagline: "Turn docs, blogs and help-center pages into clean, RAG-ready Markdown — title, author, date and image in one POST." },
  { file: "feedline-cover", slug: "feedline", category: "Batch article & feed API",
    name: "Feedline",
    tagline: "Batch article extraction and RSS/Atom/JSON feed ingestion — full text, byline and date for newsletters and RAG in one call." },
  { file: "social-downloader-cover", slug: "social-downloader", category: "Media downloader API",
    name: "Social Downloader",
    tagline: "Resolve a social post link to direct media URLs and metadata for YouTube, Instagram, X and Facebook in one call." },
];

// Temp HTML files with placeholders filled (committed template stays reusable).
for (const c of covers) {
  const html = coverTpl
    .replaceAll("__CATEGORY__", c.category)
    .replaceAll("__NAME__", c.name)
    .replaceAll("__TAGLINE__", c.tagline)
    .replaceAll("__SLUG__", c.slug);
  writeFileSync(join(repo, "design-system/templates", `.${c.file}.html`), html);
}

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
const browser = await chromium.launch();

async function shoot(srcAbs, outFile, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(srcAbs).href);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: join(outDir, outFile) });
  await page.close();
  console.log("rendered", outFile);
}

await shoot(join(repo, "design-system/templates/og-image.html"), "og-image@2x.png", 1200, 630);
await shoot(join(repo, "design-system/templates/og-pipfeed.html"), "og-pipfeed@2x.png", 1200, 630);
await shoot(join(repo, "design-system/templates/og-sprint.html"), "og-sprint@2x.png", 1200, 630);
for (const c of covers) {
  await shoot(join(repo, "design-system/templates", `.${c.file}.html`), `${c.file}@2x.png`, 1600, 900);
  unlinkSync(join(repo, "design-system/templates", `.${c.file}.html`)); // temp, not committed
}
await browser.close();
console.log("done ->", outDir);
