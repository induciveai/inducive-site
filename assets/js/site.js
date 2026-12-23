// Inducive site chrome.
//
// 1. Scrollable code blocks and tables get tabindex="0" so keyboard users can scroll them.
(() => {
  const mark = () => {
    for (const el of document.querySelectorAll("pre, .table-wrap")) {
      if (el.scrollWidth > el.clientWidth) el.setAttribute("tabindex", "0");
      else if (el.getAttribute("tabindex") === "0") el.removeAttribute("tabindex");
    }
  };
  mark();
  window.addEventListener("resize", mark, { passive: true });
})();

// 2. Mobile menu (<= 900px).
// The button is aria-expanded/aria-controls; the panel is the main nav.
// Escape, an outside click, choosing a link, or leaving the header closes it.
(() => {
  const button = document.querySelector(".site-header .menu-button");
  const panel = button && document.getElementById(button.getAttribute("aria-controls"));
  if (!panel) return;
  const header = button.closest(".site-header");
  const desktop = window.matchMedia("(min-width: 901px)");

  const isOpen = () => button.getAttribute("aria-expanded") === "true";
  function setOpen(open, { focusButton = false } = {}) {
    button.setAttribute("aria-expanded", String(open));
    button.querySelector(".menu-button__label").textContent = open ? "Close" : "Menu";
    panel.toggleAttribute("data-open", open);
    if (!open && focusButton) button.focus();
  }

  button.addEventListener("click", () => setOpen(!isOpen()));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      e.preventDefault();
      setOpen(false, { focusButton: true });
    }
  });

  document.addEventListener("click", (e) => {
    if (isOpen() && !header.contains(e.target)) setOpen(false);
  });

  panel.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });

  header.addEventListener("focusout", (e) => {
    if (isOpen() && e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false);
  });

  desktop.addEventListener("change", (e) => {
    if (e.matches && isOpen()) setOpen(false);
  });
})();

// 3. Outbound clicks to the places we sell or publish.
// Links get utm_source so the other side can see us; a click sends GA4
// `outbound_click` with the destination. Internal links and cited sources are
// left alone on purpose: tagging our own pages would overwrite the visitor's
// real source in GA4.
(() => {
  const DESTINATIONS = [
    "api.market", "buy.stripe.com", "sedo.com", "leanpub.com",
    "thegeeklabs.com", "pipfeed.com", "hackiteasy.com", "induciveai.substack.com",
  ];
  const destinationOf = (link) => {
    const host = link.hostname.replace(/^www\./, "");
    return DESTINATIONS.includes(host) ? host : null;
  };

  for (const link of document.querySelectorAll("a[href^='https://']")) {
    if (!destinationOf(link)) continue;
    const url = new URL(link.href);
    if (!url.searchParams.has("utm_source")) url.searchParams.set("utm_source", "inducive.ai");
    link.href = url.href;
  }

  const track = (event) => {
    // auxclick also fires for the right button, which opens a menu, not the link.
    if (event.type === "auxclick" && event.button !== 1) return;
    const link = event.target.closest("a[href]");
    const destination = link && destinationOf(link);
    if (!destination || typeof window.gtag !== "function") return;
    window.gtag("event", "outbound_click", {
      destination,
      link_url: link.href,
      page_path: window.location.pathname,
    });
  };
  document.addEventListener("click", track);
  document.addEventListener("auxclick", track);
})();

(() => {
  const isFreeRows = (link) => /^mailto:bosun@inducive\.ai\?subject=10%20free%20rows(&|$)/i.test(link.getAttribute("href") || "");
  const track = (event) => {
    if (event.type === "auxclick" && event.button !== 1) return;
    const link = event.target.closest("a[href^='mailto:']");
    if (!link || !isFreeRows(link) || typeof window.gtag !== "function") return;
    window.gtag("event", "free_rows_click", {
      link_url: link.href,
      page_path: window.location.pathname,
    });
  };
  document.addEventListener("click", track);
  document.addEventListener("auxclick", track);
})();
