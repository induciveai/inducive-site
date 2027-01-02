import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const SITE = "https://inducive.ai";
const BRAND = `${SITE}/assets/brand/og-image.png`;
const root = new URL("../../", import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), "utf8");
const field = (src, key) => src.match(new RegExp(`^${key}:\\s*["']?([^"'\\n]*)`, "m"))?.[1].trim();
const values = (html, name) =>
  [...html.matchAll(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`, "g"))].map((m) => m[1]);

const posts = fs
  .readdirSync(new URL("posts/", root))
  .filter((f) => /^\d{4}-\d{2}-\d{2}-.*\.md$/.test(f))
  .map((f) => {
    const front = read(`posts/${f}`).split(/^---$/m)[1];
    const image = field(front, "image");
    return {
      slug: field(front, "slug") || f.slice(11, -3),
      image: image ? new URL(image, SITE).href : "",
    };
  });

test("the posts include ones with their own share image and ones without", () => {
  assert.ok(posts.some((p) => p.image));
  assert.ok(posts.some((p) => !p.image));
});

for (const { slug, image } of posts) {
  test(`/blog/${slug}/ prints one share image`, () => {
    const html = read(`blog/${slug}/index.html`);
    assert.deepEqual(values(html, "og:image"), [image || BRAND]);
    assert.deepEqual(values(html, "twitter:image"), [image || BRAND]);
    for (const name of ["og:image:width", "og:image:height", "og:image:alt", "twitter:image:alt"]) {
      assert.equal(values(html, name).length, image ? 0 : 1, name);
    }
  });
}
