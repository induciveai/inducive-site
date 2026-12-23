// SPF / DMARC checker: the pure logic behind /email-check/.
//
// Nothing here touches the page. Every DNS lookup goes through an injected
// `query(name, type)` function, so the tests can run offline with a fake
// resolver. In the browser, makeDohQuery(fetch) builds one that asks
// dns.google and falls back to Cloudflare.
//
// query(name, "TXT" | "MX") resolves to one of:
//   { status: "ok", records: [string] }   (records may be empty: the name exists, no data)
//   { status: "nxdomain" }                 (the name does not exist)
//   { status: "error" }                    (failed, timed out, SERVFAIL, bad answer)
// It must never throw; checkDomain() also guards against that.
//
// All record text is untrusted. This module returns it unchanged; the page
// must render it with textContent only.

export const LOOKUP_LIMIT = 10;
export const MAX_EVALUATIONS = 30;

// ------------------------------------------------------------- input

// Second-level labels under a two-letter country code that act as a public
// suffix (example.co.uk, example.com.au). Not the full public suffix list, but
// it covers the common cases.
const CC_SECOND_LEVEL = new Set(["co", "com", "net", "org", "gov", "edu", "ac", "ltd", "plc", "me", "sch", "ne", "or", "go", "gob", "nic", "mil"]);
const EXTRA_SUFFIXES = new Set(["us.com", "uk.com", "eu.com", "co.com"]);

// The organisational domain: the registrable part of a name
// (mail.shop.example.co.uk -> example.co.uk).
export function organisationalDomain(domain) {
  const labels = domain.split(".");
  if (labels.length <= 2) return domain;
  const lastTwo = labels.slice(-2).join(".");
  const tld = labels[labels.length - 1];
  const second = labels[labels.length - 2];
  const suffixIsTwo = EXTRA_SUFFIXES.has(lastTwo) || (tld.length === 2 && CC_SECOND_LEVEL.has(second));
  return labels.slice(suffixIsTwo ? -3 : -2).join(".");
}

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

// Accept a domain, a URL or an email address and reduce it to the domain.
// Returns { ok: true, domain } or { ok: false, error }.
export function parseDomainInput(raw) {
  const fail = (error) => ({ ok: false, error });
  let s = String(raw ?? "").trim();
  if (!s) return fail("Type a domain, for example yourbusiness.com.");
  if (s.length > 2048) return fail("That is too long to be a domain.");

  s = s.replace(/^mailto:/i, "");
  if (s.includes("@")) {
    s = s.slice(s.lastIndexOf("@") + 1);
  } else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) {
    s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  }
  // Drop any path, query, fragment, user info or port.
  s = s.split(/[/?#]/)[0];
  if (s.includes("@")) s = s.slice(s.lastIndexOf("@") + 1);
  s = s.replace(/:\d*$/, "");
  s = s.trim().replace(/\.$/, "");

  if (!s) return fail("We could not find a domain in that. Try something like yourbusiness.com.");
  if (/[\s<>"'`\\,;()[\]{}|^*!$&=+%~]/.test(s)) {
    return fail("That does not look like a domain. Type just the domain, for example yourbusiness.com.");
  }

  // IDN: let the URL parser turn it into its ASCII (punycode) form.
  let host;
  try {
    host = new URL(`http://${s}/`).hostname;
  } catch {
    return fail("That does not look like a domain. Type just the domain, for example yourbusiness.com.");
  }
  host = host.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[") || /^[\d.]+$/.test(host)) {
    return fail("That is an IP address. Type the domain name instead, for example yourbusiness.com.");
  }

  const labels = host.split(".");
  if (labels.length < 2) return fail("Add the ending too, for example yourbusiness.com rather than yourbusiness.");
  if (host.length > 253 || !labels.every((l) => LABEL.test(l))) {
    return fail("That does not look like a domain. Type just the domain, for example yourbusiness.com.");
  }
  if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(labels[labels.length - 1])) {
    return fail("That domain ending does not exist. Check the spelling.");
  }
  if (labels[0] === "www" && labels.length > 2) labels.shift();
  return { ok: true, domain: labels.join(".") };
}

// ------------------------------------------------------------- DNS over HTTPS

// Join the quoted strings of one TXT record (Cloudflare style: "a" "b") with no
// separator. Google's JSON already joins them and drops the quotes.
export function joinTxtData(data) {
  const s = String(data ?? "");
  if (!s.startsWith('"')) return s;
  let out = "";
  let i = 0;
  while (i < s.length) {
    while (i < s.length && s[i] === " ") i++;
    if (i >= s.length) break;
    if (s[i] !== '"') {
      // Unquoted leftovers: keep them as they are.
      out += s.slice(i);
      break;
    }
    i++;
    while (i < s.length && s[i] !== '"') {
      if (s[i] === "\\" && i + 1 < s.length) {
        const dec = s.slice(i + 1, i + 4);
        if (/^\d{3}$/.test(dec)) {
          out += String.fromCharCode(Number(dec));
          i += 4;
        } else {
          out += s[i + 1];
          i += 2;
        }
      } else {
        out += s[i++];
      }
    }
    i++; // closing quote
  }
  return out;
}

const TYPE_CODES = { TXT: 16, MX: 15 };

// Turn one DoH JSON answer into the query() result shape.
export function parseDohJson(json, type) {
  if (!json || typeof json !== "object" || typeof json.Status !== "number") return { status: "error" };
  if (json.Status === 3) return { status: "nxdomain" };
  if (json.Status !== 0) return { status: "error" }; // SERVFAIL, REFUSED, ...
  if (json.TC) return { status: "error" };
  const code = TYPE_CODES[type];
  const answers = Array.isArray(json.Answer) ? json.Answer.filter((a) => a && a.type === code) : [];
  const records = answers.map((a) => (type === "TXT" ? joinTxtData(a.data) : String(a.data ?? "")));
  return { status: "ok", records };
}

export const DOH_SERVICES = [
  { name: "Google", url: (n, t) => `https://dns.google/resolve?name=${encodeURIComponent(n)}&type=${t}`, headers: {} },
  {
    name: "Cloudflare",
    url: (n, t) => `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(n)}&type=${t}`,
    headers: { accept: "application/dns-json" },
  },
];

// A query() that asks Google, then Cloudflare if Google fails. Answers are
// cached for the life of the returned function (one check), so a record that
// is included twice is fetched once but still counted twice.
export function makeDohQuery(fetchFn, { timeoutMs = 8000 } = {}) {
  const cache = new Map();
  async function ask(service, name, type) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const resp = await fetchFn(service.url(name, type), { headers: service.headers, signal: ctrl?.signal });
      if (!resp.ok) return { status: "error" };
      return parseDohJson(await resp.json(), type);
    } catch {
      return { status: "error" };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return function query(name, type) {
    const key = `${type} ${name.toLowerCase()}`;
    if (!cache.has(key)) {
      cache.set(
        key,
        (async () => {
          for (const service of DOH_SERVICES) {
            const r = await ask(service, name, type);
            if (r.status !== "error") return r;
          }
          return { status: "error" };
        })()
      );
    }
    return cache.get(key);
  };
}

async function safeQuery(query, name, type) {
  try {
    const r = await query(name, type);
    if (r && (r.status === "ok" || r.status === "nxdomain")) {
      return r.status === "ok" ? { status: "ok", records: Array.isArray(r.records) ? r.records.map(String) : [] } : r;
    }
  } catch {
    /* fall through */
  }
  return { status: "error" };
}

// ------------------------------------------------------------- SPF

export const isSpf = (txt) => /^v=spf1(\s|$)/i.test(String(txt).trim());
export const isDmarc = (txt) => /^v=dmarc1(\s|;|$)/i.test(String(txt).trim());

const LOOKUP_MECHANISMS = new Set(["include", "a", "mx", "ptr", "exists"]);
const ALL = /^[+\-~?]?all$/i;

function spfTerms(record) {
  return String(record).trim().split(/\s+/).slice(1).filter(Boolean);
}

function parseTerm(term) {
  const bare = term.replace(/^[+\-~?]/, "");
  const eq = bare.indexOf("=");
  const colon = bare.search(/[:/]/);
  if (eq > 0 && (colon < 0 || eq < colon)) {
    return { kind: "modifier", name: bare.slice(0, eq).toLowerCase(), value: bare.slice(eq + 1) };
  }
  const name = (colon < 0 ? bare : bare.slice(0, colon)).toLowerCase();
  const value = bare[colon] === ":" ? bare.slice(colon + 1) : "";
  return { kind: "mechanism", name, value };
}

// Count the DNS lookups an SPF record costs, following include: and redirect=.
// Every evaluation counts, so including the same record twice counts it twice.
async function countLookups(domain, record, query) {
  const ctx = { evaluations: 0, failed: [], broken: [], loop: [], truncated: false };

  async function follow(target, stack) {
    const name = target.toLowerCase().replace(/\.$/, "");
    if (stack.includes(name)) {
      ctx.loop.push([...stack, name]);
      return { cost: 0 };
    }
    if (ctx.evaluations >= MAX_EVALUATIONS) {
      ctx.truncated = true;
      return { cost: 0 };
    }
    ctx.evaluations++;
    const r = await safeQuery(query, name, "TXT");
    if (r.status === "error") {
      if (!ctx.failed.includes(name)) ctx.failed.push(name);
      return { cost: 0 };
    }
    if (r.status === "nxdomain") {
      ctx.broken.push({ name, reason: "nxdomain" });
      return { cost: 0 };
    }
    const spf = r.records.filter(isSpf);
    if (spf.length !== 1) {
      ctx.broken.push({ name, reason: spf.length ? "multiple" : "none" });
      return { cost: 0 };
    }
    const sub = await walk(spf[0], [...stack, name]);
    return { cost: sub.total };
  }

  async function walk(rec, stack) {
    const terms = spfTerms(rec);
    const hasAll = terms.some((t) => ALL.test(t));
    const items = [];
    let total = 0;
    for (const term of terms) {
      const t = parseTerm(term);
      const isLookup = t.kind === "mechanism" ? LOOKUP_MECHANISMS.has(t.name) : t.name === "redirect" && !hasAll;
      if (!isLookup) continue;
      let cost = 1;
      let macro = false;
      if ((t.kind === "mechanism" && t.name === "include") || t.kind === "modifier") {
        if (t.value.includes("%")) macro = true;
        else if (t.value) cost += (await follow(t.value, stack)).cost;
      }
      total += cost;
      items.push({ term, cost, macro });
    }
    return { total, items };
  }

  const top = await walk(record, [domain.toLowerCase()]);
  return {
    count: top.total,
    items: top.items,
    failed: ctx.failed,
    broken: ctx.broken,
    loop: ctx.loop,
    truncated: ctx.truncated,
    // True when the real number may be higher than `count`.
    atLeast: ctx.failed.length > 0 || ctx.truncated,
  };
}

export function hasRedirect(record) {
  return spfTerms(record).some((t) => parseTerm(t).kind === "modifier" && parseTerm(t).name === "redirect");
}

// One SPF record built from several: mechanisms deduplicated, in order, one ~all.
// Returns { ok: true, value } or { ok: false, reason: "redirect" }.
export function mergeSpf(records) {
  if (records.some(hasRedirect)) return { ok: false, reason: "redirect" };
  const seen = new Set();
  const terms = [];
  for (const rec of records) {
    for (const term of spfTerms(rec)) {
      if (ALL.test(term)) continue;
      const key = term.replace(/^\+/, "").toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      terms.push(term.replace(/^\+/, ""));
    }
  }
  return { ok: true, value: ["v=spf1", ...terms, "~all"].join(" ") };
}

export const SPF_PLACEHOLDER = "v=spf1 include:<YOUR-MAIL-PROVIDER-SPF-DOMAIN> ~all";

// The SPF record to suggest when there is none, based on the MX hosts.
export function suggestSpf(mxHosts) {
  const hosts = (mxHosts || []).map((h) => h.toLowerCase().replace(/\.$/, ""));
  const ends = (suffix) => hosts.some((h) => h === suffix || h.endsWith(`.${suffix}`));
  if (ends("google.com") || ends("googlemail.com")) {
    return { provider: "Google Workspace", value: "v=spf1 include:_spf.google.com ~all", placeholder: false };
  }
  if (ends("protection.outlook.com")) {
    return { provider: "Microsoft 365", value: "v=spf1 include:spf.protection.outlook.com ~all", placeholder: false };
  }
  return { provider: null, value: SPF_PLACEHOLDER, placeholder: true };
}

async function checkSpf(domain, txt, mx, query) {
  if (txt.status === "error") return { status: "error", records: [], faults: [] };
  const records = txt.status === "ok" ? txt.records.filter(isSpf) : [];
  const out = { status: "", records, faults: [], notes: [] };

  if (records.length === 0) {
    out.status = "none";
    out.faults.push("spf_none");
    out.fix = { kind: "add", host: domain, type: "TXT", ...suggestSpf(mx.status === "ok" ? mx.hosts : []) };
    return out;
  }

  if (records.length > 1) {
    out.status = "multiple";
    out.faults.push("spf_multiple");
    const merged = mergeSpf(records);
    out.fix = { kind: "merge", host: domain, type: "TXT", ...merged };
    if (merged.ok) {
      const lookups = await countLookups(domain, merged.value, query);
      out.fix.lookups = lookups;
    }
    for (const r of records) if (/(^|\s)\+?all(\s|$)/i.test(r)) out.notes.push("plus_all");
    out.notes = [...new Set(out.notes)];
    return out;
  }

  out.status = "one";
  const lookups = await countLookups(domain, records[0], query);
  out.lookups = lookups;
  if (lookups.count > LOOKUP_LIMIT || lookups.loop.length) {
    out.faults.push("spf_too_many_lookups");
    out.fix = { kind: "trim", items: lookups.items };
  }
  if (lookups.broken.length) {
    out.faults.push("spf_broken_include");
    out.fixBroken = { kind: "broken", names: lookups.broken };
  }
  if (spfTerms(records[0]).some((t) => /^\+?all$/i.test(t))) out.notes.push("plus_all");
  return out;
}

// ------------------------------------------------------------- DMARC

export function parseDmarcTags(record) {
  const tags = {};
  for (const part of String(record).split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const k = part.slice(0, eq).trim().toLowerCase();
    if (k && !(k in tags)) tags[k] = part.slice(eq + 1).trim();
  }
  return tags;
}

export function policyWords(p) {
  switch (String(p || "").toLowerCase()) {
    case "none":
      return "p=none: monitoring only. Receivers are asked to report on mail that fails the check and to do nothing else with it.";
    case "quarantine":
      return "p=quarantine: receivers are asked to treat mail that fails the check as suspicious.";
    case "reject":
      return "p=reject: receivers are asked to refuse mail that fails the check.";
    default:
      return "The record has no valid p= tag, so receivers may ignore it.";
  }
}

async function readDmarc(name, query) {
  const r = await safeQuery(query, `_dmarc.${name}`, "TXT");
  if (r.status === "error") return { status: "error", records: [] };
  const records = r.status === "ok" ? r.records.filter(isDmarc) : [];
  return { status: records.length === 0 ? "none" : records.length === 1 ? "one" : "multiple", records };
}

async function checkDmarc(domain, query) {
  const own = await readDmarc(domain, query);
  const fix = { host: `_dmarc.${domain}`, type: "TXT", value: "v=DMARC1; p=none" };
  const out = { name: `_dmarc.${domain}`, status: own.status, records: own.records, faults: [] };
  if (own.status === "error") return out;
  if (own.status === "one") {
    const tags = parseDmarcTags(own.records[0]);
    out.policy = (tags.p || "").toLowerCase();
    return out;
  }
  if (own.status === "multiple") {
    out.faults.push("dmarc_multiple");
    out.fix = { ...fix, kind: "multiple" };
    return out;
  }

  // None here. A subdomain is covered by its organisational domain's record.
  const org = organisationalDomain(domain);
  if (org !== domain) {
    const parent = await readDmarc(org, query);
    out.parent = { domain: org, name: `_dmarc.${org}`, status: parent.status, records: parent.records };
    if (parent.status === "error") {
      out.status = "error";
      return out;
    }
    if (parent.status === "one") {
      const tags = parseDmarcTags(parent.records[0]);
      out.status = "parent";
      out.policy = (tags.sp || tags.p || "").toLowerCase();
      out.policyTag = tags.sp ? "sp" : "p";
      return out;
    }
    if (parent.status === "multiple") {
      out.status = "parent_multiple";
      out.faults.push("dmarc_multiple");
      out.fix = { ...fix, host: `_dmarc.${org}`, kind: "multiple" };
      return out;
    }
  }
  out.faults.push("dmarc_none");
  out.fix = { ...fix, kind: "add" };
  return out;
}

// ------------------------------------------------------------- MX

function parseMx(records) {
  const hosts = [];
  let nullMx = false;
  for (const r of records) {
    const [pref, host = ""] = String(r).trim().split(/\s+/);
    if (host === "." || host === "") {
      if (pref === "0" || host === ".") nullMx = true;
      continue;
    }
    hosts.push(host.toLowerCase().replace(/\.$/, ""));
  }
  return { hosts, nullMx };
}

// ------------------------------------------------------------- the check

export async function checkDomain(domain, query) {
  const [txt, mxr] = await Promise.all([safeQuery(query, domain, "TXT"), safeQuery(query, domain, "MX")]);

  if (txt.status === "nxdomain" || mxr.status === "nxdomain") {
    const result = { domain, status: "nxdomain" };
    result.category = categorize(result);
    return result;
  }

  let mx;
  if (mxr.status === "error") mx = { status: "error", hosts: [] };
  else {
    const { hosts, nullMx } = parseMx(mxr.records);
    mx = { status: nullMx && !hosts.length ? "null" : hosts.length ? "ok" : "none", hosts };
  }

  const [spf, dmarc] = await Promise.all([checkSpf(domain, txt, mx, query), checkDmarc(domain, query)]);
  const result = { domain, status: "ok", mx, spf, dmarc };
  result.faults = [...spf.faults, ...dmarc.faults];
  result.category = categorize(result);
  return result;
}

// The one analytics label for a run: clean / spf_fault / dmarc_missing / error.
export function categorize(result) {
  if (!result || result.status !== "ok") return "error";
  if (result.spf.faults.length) return "spf_fault";
  if (result.dmarc.faults.length) return "dmarc_missing";
  if (result.spf.status === "error" || result.dmarc.status === "error" || result.spf.lookups?.atLeast) return "error";
  return "clean";
}
