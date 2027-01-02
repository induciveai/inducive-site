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

/* Fix-or-replace calculator: furnace age x repair quote vs. the $5,000 rule of thumb. */
(function () {
  var form = document.getElementById("calc");
  if (!form) return;
  var age = form.querySelector("#calc-age");
  var quote = form.querySelector("#calc-quote");
  var out = form.querySelector("#calc-out");
  var fmt = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
  var update = function () {
    var a = Math.max(0, parseInt(age.value, 10) || 0);
    var q = Math.max(0, parseInt(quote.value, 10) || 0);
    if (!a || !q) { out.textContent = "Enter the furnace's age and the repair price."; return; }
    var total = a * q;
    var head = a + " × " + fmt(q) + " = " + fmt(total) + ". ";
    out.textContent = total < 5000
      ? head + "Under $5,000: repairing it is usually the better money."
      : head + "Over $5,000: get a replacement price before you approve this repair.";
  };
  form.addEventListener("input", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  update();
})();
