// /email-check/ page: form, results and analytics. The logic is in
// email-check-core.mjs. Every string that came from DNS is untrusted and goes
// into the page through textContent only (el() below never parses HTML).
// Nothing is stored and the domain never goes to analytics or into the URL.
import { parseDomainInput, checkDomain, makeDohQuery, policyWords, LOOKUP_LIMIT } from "./email-check-core.mjs";

const GOOGLE_DMARC_URL = "https://support.google.com/a/answer/81126";

// Build an element. Children are nodes or strings (strings become text nodes).
function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function link(href, text) {
  const a = el("a", null, text);
  a.href = href;
  return a;
}

const record = (text) => el("code", "ec-record", text);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function copyButton(value) {
  const button = el("button", "btn btn-secondary btn-small ec-copy", "Copy");
  button.type = "button";
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = "Copied";
    } catch {
      const code = button.parentElement.querySelector(".ec-record");
      const range = document.createRange();
      range.selectNodeContents(code);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      button.textContent = "Selected: press Ctrl+C";
    }
    setTimeout(() => (button.textContent = "Copy"), 2500);
  });
  return button;
}

// The copyable host / type / value of one DNS record.
function dnsRecord({ host, type, value }) {
  const value_ = el("dd", "ec-value", record(value), copyButton(value));
  const host_ = el("dd", "ec-value", record(host), copyButton(host));
  return el(
    "dl",
    "ec-dns",
    el("div", null, el("dt", null, "Host"), host_),
    el("div", null, el("dt", null, "Type"), el("dd", null, type)),
    el("div", null, el("dt", null, "Value"), value_)
  );
}

const hostNote = () =>
  el("p", "ec-fine", "Some DNS hosts want only the part before your domain in the host field, or @ for the domain itself.");

const SERVICE_LIST =
  "List every service that sends mail as your domain. A record that leaves one out can stop real mail.";

const block = (title, status, ...body) =>
  el("section", "ec-block", el("h3", null, title), el("p", "ec-status", status), ...body);

const fix = (...body) => el("div", "ec-fix", el("h4", null, "Free fix"), ...body);

const couldNotCheck = (what) =>
  `We could not check this. The DNS service did not give a clear answer for ${what}, so we cannot say whether a record exists. Try again in a minute.`;

// ------------------------------------------------------------- SPF

function lookupsTable(items) {
  const rows = items.map((it) =>
    el(
      "tr",
      null,
      el("td", null, record(it.term)),
      el("td", "ec-num", it.macro ? "1 (macro, not followed)" : String(it.cost))
    )
  );
  const table = el(
    "table",
    "pricing ec-lookups",
    el("thead", null, el("tr", null, el("th", null, "Part of the record"), el("th", "ec-num", "Lookups"))),
    el("tbody", null, rows)
  );
  return el("div", "table-wrap", table);
}

function spfBlock(domain, spf) {
  if (spf.status === "error") return block("SPF", couldNotCheck(domain));

  const records = spf.records.map(record);
  const notes = [];
  if (spf.notes?.includes("plus_all")) {
    notes.push(
      el("p", "ec-note", "The record ends in +all (or a bare all), which lets any server pass SPF as your domain. Most records end in ~all or -all.")
    );
  }

  if (spf.status === "none") {
    const f = spf.fix;
    return block(
      "SPF",
      `No SPF record found at ${domain}.`,
      fix(
        el("p", "ec-first", SERVICE_LIST),
        f.placeholder
          ? el(
              "p",
              null,
              "We could not tell your mail provider from your MX records. Replace the part in angle brackets with the include your mail provider gives you, and add one include for each other service. As written, this value does not work."
            )
          : el("p", null, `Your MX records point to ${f.provider}. If it is the only service that sends mail as your domain, this is the record:`),
        dnsRecord(f),
        hostNote()
      )
    );
  }

  if (spf.status === "multiple") {
    const f = spf.fix;
    const body = [el("p", "ec-first", SERVICE_LIST)];
    if (f.ok) {
      body.push(
        el("p", null, "This single record holds everything from your records, with duplicates removed and one ~all at the end:"),
        dnsRecord(f),
        el("p", null, "Keep a copy of both old values, then delete both old records and add this one.")
      );
      if (f.lookups && f.lookups.count > LOOKUP_LIMIT) {
        body.push(
          el("p", "ec-note", `This merged record needs ${f.lookups.count} DNS lookups, over the limit of ${LOOKUP_LIMIT}. Remove services you no longer use before you add it.`)
        );
      }
      body.push(hostNote());
    } else {
      body.push(
        el(
          "p",
          null,
          "One of these records uses redirect=, which hands the whole SPF check to another domain. We do not merge those automatically: the right record depends on which services still send mail as you. Keep a copy of both values, then build one record that lists every sender, with a single ~all at the end."
        )
      );
    }
    return block(
      "SPF",
      `${spf.records.length} SPF records found at ${domain}. A domain may have only one: with two or more, checkers stop with a permanent error (RFC 7208) and SPF does not pass.`,
      el("div", "ec-records", records),
      ...notes,
      fix(...body)
    );
  }

  // One record.
  const lk = spf.lookups;
  const parts = [el("div", "ec-records", records)];
  let status;
  if (lk.loop.length) {
    status = `The record includes itself in a loop (${lk.loop[0].join(" → ")}), so a checker never reaches the end and stops with an error.`;
  } else if (lk.count > LOOKUP_LIMIT) {
    status = `This record needs ${lk.atLeast ? "at least " : ""}${lk.count} DNS lookups. The limit is ${LOOKUP_LIMIT}: past it, checkers stop with a permanent error and SPF does not pass.`;
  } else if (lk.atLeast) {
    status = `One SPF record found. It needs at least ${lk.count} DNS lookups; we could not finish counting, so we cannot say whether it is within the limit of ${LOOKUP_LIMIT}.`;
  } else {
    status = `One SPF record found. It needs ${plural(lk.count, "DNS lookup", "DNS lookups")}, within the limit of ${LOOKUP_LIMIT}.`;
  }
  if (lk.failed.length) {
    parts.push(el("p", "ec-note", `We could not check ${lk.failed.join(", ")}, so the count above leaves those out.`));
  }
  if (lk.truncated) {
    parts.push(el("p", "ec-note", "We stopped following includes after 30 records, so the real count may be higher."));
  }
  parts.push(...notes);

  if (spf.fixBroken) {
    const lines = spf.fixBroken.names.map((b) => {
      const why =
        b.reason === "nxdomain" ? "does not exist" : b.reason === "multiple" ? "has more than one SPF record" : "has no SPF record";
      return el("li", null, record(b.name), ` ${why}.`);
    });
    parts.push(
      el("p", "ec-status", "Part of this record points at a name that checkers cannot use, so they stop there with a permanent error:"),
      el("ul", "ec-list", lines),
      fix(
        el("p", null, "If you no longer use that service, remove its include from your record. If you do, ask the service for the current value and replace the old one."),
        el("p", null, "Keep a copy of your current record before you change it.")
      )
    );
  }

  if (spf.fix && spf.fix.kind === "trim") {
    parts.push(
      el("p", null, "Where the lookups come from:"),
      lookupsTable(spf.fix.items),
      fix(
        el("p", "ec-first", SERVICE_LIST),
        el(
          "p",
          null,
          "Then remove the includes for services you no longer use. If you still need them all, move one sender (often a newsletter or marketing tool) to a subdomain such as news.",
          domain,
          ", which gets its own SPF record and its own 10 lookups."
        ),
        el("p", null, "Keep a copy of your current record before you change it.")
      )
    );
  }
  return block("SPF", status, ...parts);
}

// ------------------------------------------------------------- DMARC

function googleNote() {
  return el(
    "p",
    "ec-note",
    "Google asks for DMARC only from senders of 5,000 or more messages a day to Gmail addresses (",
    link(GOOGLE_DMARC_URL, "Google's sender guidelines"),
    ")."
  );
}

function dmarcBlock(domain, dmarc) {
  if (dmarc.status === "error") {
    return block("DMARC", couldNotCheck(dmarc.parent ? dmarc.parent.name : dmarc.name));
  }
  if (dmarc.status === "one") {
    return block("DMARC", `One DMARC record found at ${dmarc.name}.`, el("div", "ec-records", record(dmarc.records[0])), el("p", null, policyWords(dmarc.policy)));
  }
  if (dmarc.status === "parent") {
    const words = policyWords(dmarc.policy);
    return block(
      "DMARC",
      `No record at ${dmarc.name}. ${domain} is covered by the DMARC record of its parent domain, ${dmarc.parent.domain}.`,
      el("div", "ec-records", record(dmarc.parent.records[0])),
      el("p", null, dmarc.policyTag === "sp" ? `For subdomains (sp=): ${words.replace(/^p=/, "")}` : words)
    );
  }
  if (dmarc.status === "multiple" || dmarc.status === "parent_multiple") {
    const where = dmarc.fix.host;
    const recs = dmarc.status === "multiple" ? dmarc.records : dmarc.parent.records;
    return block(
      "DMARC",
      `${recs.length} DMARC records found at ${where}. Receivers ignore DMARC when there is more than one.`,
      el("div", "ec-records", recs.map(record)),
      fix(
        el("p", null, "Keep a copy of every value, then delete all but one. If you are not sure which to keep, replace them all with this one record. It is monitoring only and changes nothing about how your mail is delivered:"),
        dnsRecord(dmarc.fix),
        hostNote()
      )
    );
  }
  // none
  return block(
    "DMARC",
    `No DMARC record found at ${dmarc.name}${dmarc.parent ? ` or at ${dmarc.parent.name}` : ""}.`,
    googleNote(),
    fix(
      el("p", null, "Add this record. p=none is monitoring only: it changes nothing about how your mail is delivered. It lets receivers send you reports once you add a report address (rua=)."),
      dnsRecord(dmarc.fix),
      hostNote()
    )
  );
}

function dkimBlock() {
  return block(
    "DKIM",
    "DKIM cannot be fully checked from outside: each service picks its own selector name, which is not public.",
    el("p", null, "To check it, open the admin settings of each service that sends mail as your domain and look for DKIM or domain authentication.")
  );
}

function mxNote(domain, mx) {
  if (mx.status === "none") return el("p", "ec-note", `Note: ${domain} has no MX record, so it does not list a server that receives its mail. SPF and DMARC still matter if anything sends mail as this domain.`);
  if (mx.status === "null") return el("p", "ec-note", `Note: ${domain} has a "null MX" record, which says it receives no mail.`);
  if (mx.status === "error") return el("p", "ec-note", "Note: we could not check the MX records, so the SPF suggestion below does not use them.");
  return null;
}

// ------------------------------------------------------------- summary

const FAULT_WORDS = {
  spf_none: "no SPF record",
  spf_multiple: "two or more SPF records",
  spf_too_many_lookups: "more than 10 SPF lookups",
  spf_broken_include: "an SPF include that has no SPF record",
  dmarc_none: "no DMARC record",
  dmarc_multiple: "two or more DMARC records",
};

function summary(result) {
  const lk = result.spf?.lookups;
  const loopOnly = lk && lk.loop.length && lk.count <= LOOKUP_LIMIT;
  const faults = result.faults.map((f) =>
    f === "spf_too_many_lookups" && loopOnly ? "an SPF record that includes itself in a loop" : FAULT_WORDS[f]
  );
  if (faults.length) {
    return el("p", "ec-summary", `${faults.length === 1 ? "One fault" : `${faults.length} faults`} found: ${faults.join("; ")}. Each has a free fix below.`);
  }
  if (result.category === "error") {
    return el("p", "ec-summary", "No fault found in what we could check, but some lookups did not get a clear answer, so this result is incomplete.");
  }
  return el(
    "p",
    "ec-summary",
    "We found no fault of the four kinds this page checks: no SPF record, two or more SPF records, more than 10 SPF lookups, or no DMARC record. You do not need to pay us for these."
  );
}

function render(result) {
  const out = [el("p", "ec-checked", "Checked: ", el("strong", null, result.domain))];
  if (result.status === "nxdomain") {
    out.push(el("p", "ec-summary", "This domain does not exist. Check the spelling."));
    return out;
  }
  out.push(summary(result));
  const note = mxNote(result.domain, result.mx);
  if (note) out.push(note);
  out.push(spfBlock(result.domain, result.spf), dmarcBlock(result.domain, result.dmarc), dkimBlock());
  return out;
}

// ------------------------------------------------------------- wiring

function track(name, params) {
  if (typeof window.gtag === "function") window.gtag("event", name, params);
}

const form = document.getElementById("ec-form");
const input = document.getElementById("ec-domain");
const results = document.getElementById("ec-results");
const button = form.querySelector("button[type='submit']");
let run = 0;

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const parsed = parseDomainInput(input.value);
  if (!parsed.ok) {
    results.replaceChildren(el("p", "ec-error", parsed.error));
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return;
  }
  input.removeAttribute("aria-invalid");
  const mine = ++run;
  button.disabled = true;
  results.setAttribute("aria-busy", "true");
  results.replaceChildren(el("p", "ec-checked", "Checking ", el("strong", null, parsed.domain), "…"));
  let result;
  try {
    result = await checkDomain(parsed.domain, makeDohQuery(window.fetch.bind(window)));
  } catch {
    result = null;
  }
  if (mine !== run) return;
  button.disabled = false;
  results.removeAttribute("aria-busy");
  if (!result) {
    results.replaceChildren(el("p", "ec-error", "We could not check this. Try again in a minute."));
    track("email_check_run", { result_category: "error" });
    return;
  }
  results.replaceChildren(...render(result));
  track("email_check_run", { result_category: result.category });
});

for (const buy of document.querySelectorAll("[data-checkout]")) {
  buy.addEventListener("click", () => {
    track("begin_checkout", { currency: "USD", value: 49, items: [{ item_name: "Email record fix, one domain", price: 49, quantity: 1 }] });
  });
}
