/* Mobile menu + demo forms. No dependencies, no network calls. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");

  var btn = document.querySelector("[data-menu-button]");
  var panel = btn && document.getElementById(btn.getAttribute("aria-controls"));
  if (btn && panel) {
    var setOpen = function (open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      panel.classList.toggle("is-open", open);
      doc.classList.toggle("menu-open", open);
      if (open) panel.querySelector("a").focus();
    };
    btn.addEventListener("click", function () {
      setOpen(btn.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        btn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (btn.getAttribute("aria-expanded") !== "true") return;
      if (panel.contains(e.target) || btn.contains(e.target)) {
        if (e.target.closest && e.target.closest("a")) setOpen(false);
        return;
      }
      setOpen(false);
    });
    window.matchMedia("(min-width: 1080px)").addEventListener("change", function (m) {
      if (m.matches) setOpen(false);
    });
  }

  // Demo forms: validate, never send. Show an honest confirmation instead.
  Array.prototype.forEach.call(document.querySelectorAll("form[data-demo-form]"), function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var out = form.querySelector("[data-form-status]");
      if (out) {
        out.hidden = false;
        out.textContent = form.getAttribute("data-demo-message") ||
          "Demo only: nothing was sent. On a real site this would reach the office.";
        out.focus();
      }
      if (window.gtag) window.gtag("event", "demo_form_submit", { form_id: form.id || "form" });
    });
  });

  // Track the primary call clicks in GA4 (gallery engagement only).
  Array.prototype.forEach.call(document.querySelectorAll('a[href^="tel:"]'), function (a) {
    a.addEventListener("click", function () {
      if (window.gtag) window.gtag("event", "demo_call_click", { link_url: a.getAttribute("href") });
    });
  });
})();

/* Treatment finder: concern -> treatment usually discussed + from-price. */
(function () {
  var form = document.getElementById("matcher");
  if (!form) return;
  var out = document.getElementById("match-out");
  var data = {
    lines: ["Neurotoxin, such as Botox or Dysport", "Usually $400–$600 a visit, from $13 a unit", "Takes 10 to 14 days to settle, lasts about three to four months."],
    lips: ["Hyaluronic acid lip filler", "From $695 a syringe, and most first treatments use one", "Swelling settles in about a week. Lasts roughly six to twelve months."],
    spots: ["IPL photofacial", "From $395 a session, often a series of three", "Spots darken, then flake off over a week or two. Daily sunscreen keeps them away."],
    texture: ["Microneedling", "From $375, or $975 for a series of three", "Expect a day or two of redness. Results build over three months."],
    dull: ["Hydrating facial or a light peel", "From $165, or included monthly on membership", "No downtime. A good first visit if you've never had a treatment."]
  };
  var render = function () {
    var v = (form.querySelector("input[name=concern]:checked") || {}).value || "lines";
    var d = data[v];
    out.innerHTML = "";
    ["m-name", "m-price", "m-note"].forEach(function (cls, i) {
      var s = document.createElement("span");
      s.className = cls;
      s.textContent = d[i];
      out.appendChild(s);
    });
  };
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
})();
