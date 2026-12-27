(() => {
  "use strict";
  let debounceTimer;
  const notify = () => window.dispatchEvent(new Event("tec-schedule-dom-change"));
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(notify, 180);
  });
  function start() {
    if (!document.documentElement) return;
    observer.observe(document.documentElement, { childList: true, subtree: true });
    notify();
    console.info("[TEC Schedule Generator] Observador del DOM activo.");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else start();
})();