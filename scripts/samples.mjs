#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = path.join(ROOT, "company-lists", "index.html");
const HEADERS = ["name", "website", "proof_link", "date_checked", "contact_page"];
const URL_FIELDS = ["website", "proof_link", "contact_page"];
const ROWS = 5;
const LISTS = 3;
const START = "<!-- samples -->";
const END = "<!-- /samples -->";

function fail(message) {
  console.error(`samples: ${message}`);
  process.exit(1);
}

function parseCsv(text, file) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let i = 0;
  if (text.charCodeAt(0) === 0xfeff) i = 1;
  for (; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      if (field !== "") fail(`${file}: stray quote inside an unquoted field on line ${rows.length + 1}`);
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (quoted) fail(`${file}: unterminated quoted field`);
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function checkUrl(value, where) {
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(`${where}: not a URL: ${JSON.stringify(value)}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") fail(`${where}: not an http(s) URL: ${JSON.stringify(value)}`);
  return url.href;
}

function readList(dir, file) {
  const rows = parseCsv(fs.readFileSync(path.join(dir, file), "utf8"), file);
  if (!rows.length) fail(`${file}: empty file`);
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const index = {};
  for (const h of HEADERS) {
    const at = header.indexOf(h);
    if (at === -1) fail(`${file}: missing header "${h}" (found: ${header.join(",")})`);
    index[h] = at;
  }
  const data = rows.slice(1);
  if (data.length < ROWS) fail(`${file}: needs at least ${ROWS} rows, found ${data.length}`);
  return data.slice(0, ROWS).map((cells, n) => {
    const line = `${file} row ${n + 1}`;
    const out = {};
    for (const h of HEADERS) {
      const value = (cells[index[h]] ?? "").trim();
      if (!value) fail(`${line}: empty "${h}"`);
      out[h] = URL_FIELDS.includes(h) ? checkUrl(value, `${line} ${h}`) : value;
    }
    return out;
  });
}

function render(lists, indent) {
  const p = (n) => indent + "  ".repeat(n);
  const out = [`${p(0)}<div class="cl-samples">`];
  for (const { title, rows } of lists) {
    out.push(`${p(1)}<div class="cl-sample">`);
    out.push(`${p(2)}<h3>${escapeHtml(title)}</h3>`);
    out.push(`${p(2)}<ul class="cl-sample__rows">`);
    for (const r of rows) {
      out.push(`${p(3)}<li class="cl-sample__row">`);
      out.push(`${p(4)}<a class="cl-sample__name" href="${escapeHtml(r.website)}" rel="nofollow noopener">${escapeHtml(r.name)}</a>`);
      out.push(`${p(4)}<p class="cl-sample__meta"><a href="${escapeHtml(r.proof_link)}" rel="nofollow noopener">Proof</a><span>Checked ${escapeHtml(r.date_checked)}</span><a href="${escapeHtml(r.contact_page)}" rel="nofollow noopener">Contact page</a></p>`);
      out.push(`${p(3)}</li>`);
    }
    out.push(`${p(2)}</ul>`);
    out.push(`${p(1)}</div>`);
  }
  out.push(`${p(0)}</div>`);
  return out.join("\n");
}

const dir = process.argv[2];
if (!dir) fail("usage: node scripts/samples.mjs <dir>");
if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) fail(`not a directory: ${dir}`);

const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".csv")).sort();
if (files.length !== LISTS) fail(`need exactly ${LISTS} .csv files in ${dir}, found ${files.length}`);

const titlesPath = path.join(dir, "titles.json");
if (!fs.existsSync(titlesPath)) fail(`missing ${titlesPath}`);
let titles;
try {
  titles = JSON.parse(fs.readFileSync(titlesPath, "utf8"));
} catch (e) {
  fail(`titles.json is not valid JSON: ${e.message}`);
}
if (!titles || typeof titles !== "object" || Array.isArray(titles)) fail("titles.json must map file name to title");

const lists = files.map((file) => {
  const title = typeof titles[file] === "string" ? titles[file].trim() : "";
  if (!title) fail(`titles.json has no title for ${file}`);
  return { title, rows: readList(dir, file) };
});

const html = fs.readFileSync(PAGE, "utf8");
const starts = html.split(START).length - 1;
const ends = html.split(END).length - 1;
if (starts !== 1 || ends !== 1) fail(`${path.relative(ROOT, PAGE)} needs exactly one ${START} and one ${END}`);
const at = html.indexOf(START);
const stop = html.indexOf(END);
if (stop < at) fail(`${END} comes before ${START}`);
const lineStart = html.lastIndexOf("\n", at) + 1;
const indent = html.slice(lineStart, at).match(/^\s*/)[0];
const next = html.slice(0, at + START.length) + "\n" + render(lists, indent) + "\n" + indent + html.slice(stop);
fs.writeFileSync(PAGE, next);
console.log(`samples: wrote ${lists.length} lists of ${ROWS} rows to ${path.relative(ROOT, PAGE)}`);
