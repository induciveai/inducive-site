import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SKIP = new Set([".git", ".deploy", ".preview", ".wrangler", "node_modules", "smoke", "qa"]);
const VISITOR = '<script src="/assets/js/visitor.js"></script>';

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : htmlFiles(full);
    return entry.name.endsWith(".html") ? [full] : [];
  });
}

test("every page with the Google tag runs visitor.js before the tag is configured", () => {
  const tagged = htmlFiles(ROOT).filter((file) => fs.readFileSync(file, "utf8").includes("G-Z2FFBD9T5H"));
  assert.ok(tagged.length > 30, `found only ${tagged.length} tagged pages`);
  const unguarded = tagged.filter((file) => {
    const html = fs.readFileSync(file, "utf8");
    const guard = html.indexOf(VISITOR);
    return guard < 0 || guard > html.indexOf("gtag('config'");
  });
  assert.deepEqual(unguarded.map((file) => path.relative(ROOT, file)), []);
});

test("visitor.js turns the Google tag off everywhere except inducive.ai", () => {
  const code = fs.readFileSync(path.join(ROOT, "assets/js/visitor.js"), "utf8");
  const disabledOn = (hostname) => {
    const window = {};
    vm.runInNewContext(code, {
      window,
      location: { hostname, search: "" },
      navigator: { webdriver: false },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      URLSearchParams,
    });
    return window["ga-disable-G-Z2FFBD9T5H"];
  };
  assert.equal(disabledOn("inducive.ai"), false);
  assert.equal(disabledOn("www.inducive.ai"), false);
  for (const host of ["127.0.0.1", "localhost", "inducive-site.pages.dev", "cc-eng88-inducive-site.induciveai.workers.dev"]) {
    assert.equal(disabledOn(host), true, host);
  }
});
