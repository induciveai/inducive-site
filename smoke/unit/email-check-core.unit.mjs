// Unit tests for assets/js/email-check-core.mjs. Offline: every lookup goes to
// a fake resolver. Run: node --test smoke/unit/email-check-core.unit.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseDomainInput,
  checkDomain,
  mergeSpf,
  suggestSpf,
  joinTxtData,
  parseDohJson,
  makeDohQuery,
  organisationalDomain,
  categorize,
  SPF_PLACEHOLDER,
} from "../../assets/js/email-check-core.mjs";

// zone: { "name": { TXT: [...] | "NX" | "FAIL", MX: [...] | "NX" | "FAIL" } }
// A name or type not listed exists with no records.
function fake(zone) {
  const calls = [];
  const query = async (name, type) => {
    calls.push(`${type} ${name}`);
    const v = zone[name]?.[type];
    if (v === "NX") return { status: "nxdomain" };
    if (v === "FAIL") return { status: "error" };
    return { status: "ok", records: v ?? [] };
  };
  query.calls = calls;
  return query;
}

const MX_GOOGLE = ["1 smtp.google.com."];
const DMARC_OK = { TXT: ["v=DMARC1; p=none; rua=mailto:d@example.com"] };

// ------------------------------------------------------------- input

test("input: domains, URLs and email addresses reduce to the domain", () => {
  const cases = {
    "example.com": "example.com",
    "  EXAMPLE.COM  ": "example.com",
    "example.com.": "example.com",
    "www.example.com": "example.com",
    "https://www.Example.com/contact?x=1#top": "example.com",
    "http://shop.example.co.uk:8080/": "shop.example.co.uk",
    "jane@Example.com": "example.com",
    "mailto:jane@example.com": "example.com",
    "Jane <jane@example.com>": null, // junk around it is rejected, not guessed
    "bücher.de": "xn--bcher-kva.de",
    "mail.example.com": "mail.example.com",
    "www.com": "www.com",
  };
  for (const [input, want] of Object.entries(cases)) {
    const got = parseDomainInput(input);
    if (want === null) assert.equal(got.ok, false, input);
    else assert.deepEqual(got, { ok: true, domain: want }, input);
  }
});

test("input: junk is rejected with a clear message", () => {
  for (const junk of ["", "   ", "hello", "not a domain", "192.168.1.1", "http://[::1]/", "-bad-.com", "a..com", "example.123", "<script>alert(1)</script>", "exa_mple.com"]) {
    const got = parseDomainInput(junk);
    assert.equal(got.ok, false, junk);
    assert.ok(got.error.length > 10, junk);
  }
});

test("organisational domain handles co.uk-style suffixes", () => {
  assert.equal(organisationalDomain("mail.example.com"), "example.com");
  assert.equal(organisationalDomain("a.b.example.co.uk"), "example.co.uk");
  assert.equal(organisationalDomain("shop.example.com.au"), "example.com.au");
  assert.equal(organisationalDomain("example.com"), "example.com");
  assert.equal(organisationalDomain("example.co.uk"), "example.co.uk");
});

// ------------------------------------------------------------- DoH parsing

test("split TXT strings are joined with no separator", () => {
  assert.equal(joinTxtData('"v=spf1 include:a.example " "include:b.example ~all"'), "v=spf1 include:a.example include:b.example ~all");
  assert.equal(joinTxtData('"v=spf1 ip4:1.2.3.4" "ip4:5.6.7.8 -all"'), "v=spf1 ip4:1.2.3.4ip4:5.6.7.8 -all");
  assert.equal(joinTxtData('"say \\"hi\\" \\059"'), 'say "hi" ;');
  assert.equal(joinTxtData("v=spf1 -all"), "v=spf1 -all"); // Google style: already joined
});

test("DoH JSON: NXDOMAIN, SERVFAIL and answers", () => {
  assert.deepEqual(parseDohJson({ Status: 3 }, "TXT"), { status: "nxdomain" });
  assert.deepEqual(parseDohJson({ Status: 2 }, "TXT"), { status: "error" });
  assert.deepEqual(parseDohJson(null, "TXT"), { status: "error" });
  assert.deepEqual(parseDohJson({ Status: 0 }, "TXT"), { status: "ok", records: [] });
  const j = { Status: 0, Answer: [{ type: 5, data: "x." }, { type: 16, data: '"v=spf1 " "-all"' }] };
  assert.deepEqual(parseDohJson(j, "TXT"), { status: "ok", records: ["v=spf1 -all"] });
});

test("makeDohQuery falls back to Cloudflare when Google fails, and SERVFAIL on both is an error", async () => {
  const seen = [];
  const fetchFn = async (url, opts) => {
    seen.push(url);
    if (url.startsWith("https://dns.google/")) return { ok: true, json: async () => ({ Status: 2 }) };
    assert.equal(opts.headers.accept, "application/dns-json");
    return { ok: true, json: async () => ({ Status: 0, Answer: [{ type: 16, data: '"v=spf1 -all"' }] }) };
  };
  const q = makeDohQuery(fetchFn);
  assert.deepEqual(await q("example.com", "TXT"), { status: "ok", records: ["v=spf1 -all"] });
  assert.equal(seen.length, 2);
  await q("example.com", "TXT");
  assert.equal(seen.length, 2, "cached");

  const down = makeDohQuery(async () => ({ ok: true, json: async () => ({ Status: 2 }) }));
  assert.deepEqual(await down("example.com", "TXT"), { status: "error" });
  const offline = makeDohQuery(async () => {
    throw new TypeError("network");
  });
  assert.deepEqual(await offline("example.com", "TXT"), { status: "error" });
});

// ------------------------------------------------------------- SPF

test("no SPF: fault, suggestion from MX, service-list fix", async () => {
  const q = fake({ "example.com": { TXT: ["google-site-verification=abc"], MX: MX_GOOGLE }, "_dmarc.example.com": DMARC_OK });
  const r = await checkDomain("example.com", q);
  assert.equal(r.spf.status, "none");
  assert.deepEqual(r.spf.faults, ["spf_none"]);
  assert.equal(r.spf.fix.value, "v=spf1 include:_spf.google.com ~all");
  assert.equal(r.category, "spf_fault");
});

test("no SPF suggestion: Google, Microsoft, otherwise an obvious placeholder", () => {
  assert.equal(suggestSpf(["aspmx.l.google.com"]).value, "v=spf1 include:_spf.google.com ~all");
  assert.equal(suggestSpf(["alt1.aspmx.l.googlemail.com."]).value, "v=spf1 include:_spf.google.com ~all");
  assert.equal(suggestSpf(["example-com.mail.protection.outlook.com"]).value, "v=spf1 include:spf.protection.outlook.com ~all");
  const other = suggestSpf(["mx.example.net"]);
  assert.equal(other.placeholder, true);
  assert.equal(other.value, SPF_PLACEHOLDER);
  assert.match(other.value, /<[A-Z-]+>/);
  assert.equal(suggestSpf([]).placeholder, true);
});

test("two SPF records: fault and one merged record", async () => {
  const q = fake({
    "example.com": { TXT: ["v=spf1 include:_spf.google.com ~all", "v=spf1 include:servers.mcsv.net include:_spf.google.com -all"], MX: MX_GOOGLE },
    "_dmarc.example.com": DMARC_OK,
    "_spf.google.com": { TXT: ["v=spf1 include:_netblocks.google.com ~all"] },
    "_netblocks.google.com": { TXT: ["v=spf1 ip4:1.2.3.0/24 ~all"] },
    "servers.mcsv.net": { TXT: ["v=spf1 ip4:5.6.7.0/24 -all"] },
  });
  const r = await checkDomain("example.com", q);
  assert.equal(r.spf.status, "multiple");
  assert.deepEqual(r.spf.faults, ["spf_multiple"]);
  assert.equal(r.spf.fix.ok, true);
  assert.equal(r.spf.fix.value, "v=spf1 include:_spf.google.com include:servers.mcsv.net ~all");
  assert.equal(r.spf.fix.lookups.count, 3);
  assert.equal(r.category, "spf_fault");
});

test("merged record: dedupes mechanisms, one ~all, refuses redirect", () => {
  assert.deepEqual(mergeSpf(["v=spf1 +a mx ip4:1.2.3.4 -all", "v=spf1 a MX include:x.example ?all"]), {
    ok: true,
    value: "v=spf1 a mx ip4:1.2.3.4 include:x.example ~all",
  });
  assert.deepEqual(mergeSpf(["v=spf1 redirect=_spf.example.net", "v=spf1 include:x.example ~all"]), { ok: false, reason: "redirect" });
});

test("the worked example on the page matches what mergeSpf builds", () => {
  const html = readFileSync(new URL("../../email-check/index.html", import.meta.url), "utf8");
  const shown = html.match(/id="ec-example-merged">([^<]+)</)[1];
  assert.equal(mergeSpf(["v=spf1 include:_spf.google.com ~all", "v=spf1 include:servers.mcsv.net -all"]).value, shown);
});

// 11 lookups: nested, with the same record included twice (counted twice).
function elevenZone() {
  return {
    "example.com": { TXT: ["v=spf1 a mx include:shared.example.net include:shared.example.net include:big.example.org ~all"], MX: MX_GOOGLE },
    "_dmarc.example.com": DMARC_OK,
    "shared.example.net": { TXT: ["v=spf1 include:leaf.example.net ip4:1.1.1.1 -all"] }, // 1 + 1 = 2 each time
    "leaf.example.net": { TXT: ["v=spf1 ip4:2.2.2.2 -all"] },
    "big.example.org": { TXT: ["v=spf1 exists:%{i}.x.example.org ptr ?a:mail.example.org -mx:example.org ~all"] }, // 1 + 4 = 5
  };
}

test("11 lookups (nested, duplicate include counted twice) is a fault", async () => {
  const q = fake(elevenZone());
  const r = await checkDomain("example.com", q);
  // a(1) + mx(1) + shared(2) + shared(2) + big(5) = 11
  assert.equal(r.spf.lookups.count, 11);
  assert.equal(r.spf.lookups.atLeast, false);
  assert.deepEqual(r.spf.faults, ["spf_too_many_lookups"]);
  assert.deepEqual(
    r.spf.fix.items.map((i) => [i.term, i.cost]),
    [["a", 1], ["mx", 1], ["include:shared.example.net", 2], ["include:shared.example.net", 2], ["include:big.example.org", 5]]
  );
  assert.equal(r.category, "spf_fault");
});

test("exactly 10 lookups is not a fault", async () => {
  const zone = elevenZone();
  zone["example.com"].TXT = ["v=spf1 mx include:shared.example.net include:shared.example.net include:big.example.org ~all"];
  const r = await checkDomain("example.com", fake(zone));
  assert.equal(r.spf.lookups.count, 10);
  assert.deepEqual(r.spf.faults, []);
  assert.equal(r.category, "clean");
});

test("macros count 1 and are not followed", async () => {
  const q = fake({ "example.com": { TXT: ["v=spf1 include:%{d}._spf.example.net -all"] }, "_dmarc.example.com": DMARC_OK });
  const r = await checkDomain("example.com", q);
  assert.equal(r.spf.lookups.count, 1);
  assert.equal(r.spf.lookups.items[0].macro, true);
  assert.ok(!q.calls.some((c) => c.includes("%")));
});

test("redirect is followed and counted; ignored when an all is present", async () => {
  const zone = {
    "example.com": { TXT: ["v=spf1 redirect=_spf.example.net"] },
    "_dmarc.example.com": DMARC_OK,
    "_spf.example.net": { TXT: ["v=spf1 include:a.example.net include:b.example.net -all"] },
    "a.example.net": { TXT: ["v=spf1 ip4:1.1.1.1 -all"] },
    "b.example.net": { TXT: ["v=spf1 ip4:2.2.2.2 -all"] },
  };
  let r = await checkDomain("example.com", fake(zone));
  assert.equal(r.spf.lookups.count, 3);
  assert.deepEqual(r.spf.faults, []);

  zone["example.com"].TXT = ["v=spf1 mx redirect=_spf.example.net ~all"];
  r = await checkDomain("example.com", fake(zone));
  assert.equal(r.spf.lookups.count, 1);
});

test("an include loop is caught and reported, not followed forever", async () => {
  const q = fake({
    "example.com": { TXT: ["v=spf1 include:a.example.net ~all"] },
    "_dmarc.example.com": DMARC_OK,
    "a.example.net": { TXT: ["v=spf1 include:b.example.net ~all"] },
    "b.example.net": { TXT: ["v=spf1 include:a.example.net ~all"] },
  });
  const r = await checkDomain("example.com", q);
  assert.deepEqual(r.spf.lookups.loop[0], ["example.com", "a.example.net", "b.example.net", "a.example.net"]);
  assert.ok(r.spf.faults.includes("spf_too_many_lookups"));
  assert.ok(q.calls.length < 20);
});

test("recursion stops after 30 evaluations", async () => {
  const zone = { "_dmarc.example.com": DMARC_OK };
  // A binary tree of includes: each level includes the next one twice.
  zone["example.com"] = { TXT: ["v=spf1 include:l1.example.net ~all"] };
  for (let i = 1; i < 12; i++) zone[`l${i}.example.net`] = { TXT: [`v=spf1 include:l${i + 1}.example.net include:l${i + 1}.example.net ~all`] };
  zone["l12.example.net"] = { TXT: ["v=spf1 -all"] };
  const r = await checkDomain("example.com", fake(zone));
  assert.equal(r.spf.lookups.truncated, true);
  assert.equal(r.spf.lookups.atLeast, true);
  assert.ok(r.spf.lookups.count > 10);
  assert.ok(r.spf.faults.includes("spf_too_many_lookups"));
});

test("a failed nested lookup is 'at least N', never 'within limit' and never 'missing'", async () => {
  const q = fake({
    "example.com": { TXT: ["v=spf1 include:ok.example.net include:down.example.net ~all"], MX: MX_GOOGLE },
    "_dmarc.example.com": DMARC_OK,
    "ok.example.net": { TXT: ["v=spf1 ip4:1.1.1.1 -all"] },
    "down.example.net": { TXT: "FAIL" },
  });
  const r = await checkDomain("example.com", q);
  assert.equal(r.spf.lookups.count, 2);
  assert.equal(r.spf.lookups.atLeast, true);
  assert.deepEqual(r.spf.lookups.failed, ["down.example.net"]);
  assert.deepEqual(r.spf.lookups.broken, []);
  assert.deepEqual(r.spf.faults, []);
  assert.equal(r.category, "error");
});

test("a failed top-level lookup is 'could not check', not 'no record'", async () => {
  const q = fake({ "example.com": { TXT: "FAIL", MX: MX_GOOGLE }, "_dmarc.example.com": { TXT: "FAIL" } });
  const r = await checkDomain("example.com", q);
  assert.equal(r.spf.status, "error");
  assert.deepEqual(r.spf.faults, []);
  assert.equal(r.dmarc.status, "error");
  assert.deepEqual(r.dmarc.faults, []);
  assert.deepEqual(r.faults, []);
  assert.equal(r.category, "error");
});

test("an include with no SPF record is a permanent error and is reported", async () => {
  const q = fake({
    "example.com": { TXT: ["v=spf1 include:gone.example.net include:nx.example.net ~all"] },
    "_dmarc.example.com": DMARC_OK,
    "gone.example.net": { TXT: ["some other text"] },
    "nx.example.net": { TXT: "NX" },
  });
  const r = await checkDomain("example.com", q);
  assert.deepEqual(r.spf.faults, ["spf_broken_include"]);
  assert.deepEqual(r.spf.lookups.broken, [
    { name: "gone.example.net", reason: "none" },
    { name: "nx.example.net", reason: "nxdomain" },
  ]);
});

test("+all is noted", async () => {
  const r = await checkDomain("example.com", fake({ "example.com": { TXT: ["v=spf1 mx +all"] }, "_dmarc.example.com": DMARC_OK }));
  assert.deepEqual(r.spf.notes, ["plus_all"]);
});

test("SPF prefix: case-insensitive, needs a space or the end", async () => {
  const r = await checkDomain(
    "example.com",
    fake({ "example.com": { TXT: ["V=SPF1 -all", "v=spf10 nope", "v=spf1"] }, "_dmarc.example.com": DMARC_OK })
  );
  assert.equal(r.spf.status, "multiple");
  assert.equal(r.spf.records.length, 2);
});

// ------------------------------------------------------------- DMARC

test("no DMARC: fault with a p=none fix", async () => {
  const r = await checkDomain("example.com", fake({ "example.com": { TXT: ["v=spf1 -all"] }, "_dmarc.example.com": { TXT: "NX" } }));
  assert.equal(r.dmarc.status, "none");
  assert.deepEqual(r.dmarc.faults, ["dmarc_none"]);
  assert.deepEqual(r.dmarc.fix, { host: "_dmarc.example.com", type: "TXT", value: "v=DMARC1; p=none", kind: "add" });
  assert.equal(r.category, "dmarc_missing");
});

test("two DMARC records: fault", async () => {
  const r = await checkDomain(
    "example.com",
    fake({ "example.com": { TXT: ["v=spf1 -all"] }, "_dmarc.example.com": { TXT: ["v=DMARC1; p=none", "v=DMARC1; p=reject"] } })
  );
  assert.equal(r.dmarc.status, "multiple");
  assert.deepEqual(r.dmarc.faults, ["dmarc_multiple"]);
});

test("subdomain with no DMARC is covered by the parent", async () => {
  const q = fake({
    "mail.example.co.uk": { TXT: ["v=spf1 -all"] },
    "_dmarc.mail.example.co.uk": { TXT: "NX" },
    "_dmarc.example.co.uk": { TXT: ["v=DMARC1; p=reject; sp=quarantine"] },
  });
  const r = await checkDomain("mail.example.co.uk", q);
  assert.equal(r.dmarc.status, "parent");
  assert.equal(r.dmarc.parent.domain, "example.co.uk");
  assert.equal(r.dmarc.policy, "quarantine");
  assert.equal(r.dmarc.policyTag, "sp");
  assert.deepEqual(r.dmarc.faults, []);
  assert.ok(!q.calls.includes("TXT _dmarc.co.uk"));
});

test("subdomain with no DMARC anywhere is a fault", async () => {
  const r = await checkDomain("mail.example.com", fake({ "mail.example.com": { TXT: ["v=spf1 -all"] } }));
  assert.deepEqual(r.dmarc.faults, ["dmarc_none"]);
  assert.equal(r.dmarc.parent.domain, "example.com");
});

// ------------------------------------------------------------- whole domain

test("clean domain", async () => {
  const q = fake({
    "example.com": { TXT: ["v=spf1 include:_spf.google.com ~all", "google-site-verification=x"], MX: MX_GOOGLE },
    "_spf.google.com": { TXT: ["v=spf1 include:_netblocks.google.com ~all"] },
    "_netblocks.google.com": { TXT: ["v=spf1 ip4:1.2.3.0/24 ~all"] },
    "_dmarc.example.com": { TXT: ["v=DMARC1; p=quarantine"] },
  });
  const r = await checkDomain("example.com", q);
  assert.deepEqual(r.faults, []);
  assert.equal(r.spf.lookups.count, 2);
  assert.equal(r.dmarc.policy, "quarantine");
  assert.equal(r.mx.status, "ok");
  assert.equal(r.category, "clean");
});

test("NXDOMAIN: the domain does not exist", async () => {
  const r = await checkDomain("nope.example", fake({ "nope.example": { TXT: "NX", MX: "NX" } }));
  assert.equal(r.status, "nxdomain");
  assert.equal(r.category, "error");
});

test("no MX is a note, not a fault", async () => {
  const r = await checkDomain("example.com", fake({ "example.com": { TXT: ["v=spf1 -all"] }, "_dmarc.example.com": DMARC_OK }));
  assert.equal(r.mx.status, "none");
  assert.deepEqual(r.faults, []);
});

test("a resolver that throws is treated as a failed lookup", async () => {
  const r = await checkDomain("example.com", async () => {
    throw new Error("boom");
  });
  assert.equal(r.spf.status, "error");
  assert.equal(r.dmarc.status, "error");
  assert.equal(categorize(r), "error");
});

test("XSS string in a record comes back as plain, unchanged text", async () => {
  const evil = 'v=spf1 include:<img src=x onerror=alert(1)>.example ~all';
  const r = await checkDomain(
    "example.com",
    fake({ "example.com": { TXT: [evil, "v=spf1 -all"] }, "_dmarc.example.com": { TXT: ['v=DMARC1; p=<script>alert(1)</script>'] } })
  );
  assert.equal(r.spf.records[0], evil);
  assert.ok(r.spf.fix.value.includes("<img src=x onerror=alert(1)>"));
  assert.equal(r.dmarc.records[0], "v=DMARC1; p=<script>alert(1)</script>");
  // The page script must never use innerHTML/insertAdjacentHTML/document.write.
  const ui = readFileSync(new URL("../../assets/js/email-check.js", import.meta.url), "utf8");
  assert.doesNotMatch(ui, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
});
