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
