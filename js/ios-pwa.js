// js/ios-pwa.js — Fixes iOS PWA link pop-outs, rotation/resume reset, notch padding & swipe-back
(() => {
  const isStandalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  const currentFile  = location.pathname.split("/").pop() || "mobile-index.html";

  // 1. Prevent rubber-band bounce & add iPhone notch / home-bar safe areas
  const style = document.createElement("style");
  style.textContent = `
    html, body { overscroll-behavior: none; -webkit-overflow-scrolling: touch; }
    nav, .top-overlay, .top-float { padding-top: max(12px, env(safe-area-inset-top)); }
    .bottom-sheet, .bottom-dock { padding-bottom: max(14px, env(safe-area-inset-bottom)); }
  `;
  document.head.appendChild(style);

  // 2. Remember current page so iOS resume/reload doesn't kick you back to mobile-index.html
  if (currentFile !== "mobile-index.html") {
    sessionStorage.setItem("up_active_page", currentFile);
    localStorage.setItem("up_last_page", JSON.stringify({ file: currentFile, ts: Date.now() }));
  } else {
    // Only restore if iOS cold-restarted the PWA within the last 10 minutes (not if user tapped Home/Back)
    const manualBack = sessionStorage.getItem("up_manual_home") === "1";
    sessionStorage.removeItem("up_manual_home");
    if (isStandalone && !manualBack) {
      try {
        const saved = JSON.parse(localStorage.getItem("up_last_page") || "null");
        if (saved && saved.file && saved.file !== "mobile-index.html" && Date.now() - saved.ts < 10 * 60 * 1000) {
          location.replace(saved.file);
          return;
        }
      } catch {}
    }
  }

  // 3. Keep every internal link inside standalone mode (never opens Safari browser bar)
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("http") || href.startsWith("#")) return;
    if (href.includes("mobile-index.html")) {
      sessionStorage.setItem("up_manual_home", "1");
    }
    if (isStandalone) {
      e.preventDefault();
      location.href = href;
    }
  });

  // 4. Native iOS left-edge swipe-right gesture to go back smoothly
  if (currentFile !== "mobile-index.html") {
    let startX = 0, startY = 0, edgeSwipe = false;
    document.addEventListener("touchstart", e => {
      const t = e.touches[0];
      if (t.clientX <= 28) {
        edgeSwipe = true;
        startX = t.clientX;
        startY = t.clientY;
      } else {
        edgeSwipe = false;
      }
    }, { passive: true });

    document.addEventListener("touchend", e => {
      if (!edgeSwipe) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = Math.abs(t.clientY - startY);
      if (dx > 70 && dy < 60) {
        sessionStorage.setItem("up_manual_home", "1");
        location.href = "mobile-index.html";
      }
      edgeSwipe = false;
    }, { passive: true });
  }
})();
