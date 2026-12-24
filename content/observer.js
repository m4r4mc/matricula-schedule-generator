(() => {
  "use strict";

  let debounceTimer;

  const notifyContentScript = () => {
    window.dispatchEvent(new Event("tec-schedule-dom-change"));
  };

  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(notifyContentScript, 150);
  });

  const start = () => {
    if (!document.documentElement) return;
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    notifyContentScript();
    console.info("[TEC Schedule Generator] Observador del DOM activo.");
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();