(() => {
  const isStandalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  const currentFile  = location.pathname.split("/").pop() || "mobile-index.html";

  // 1. Fix iPhone notch navbar alignment, kill bottom black bar, and disable bounce
  const style = document.createElement("style");
  style.textContent = `
    html {
      min-height: 100dvh;
      background-color: #070c17;
      overscroll-behavior: none;
    }
    body {
      min-height: 100dvh !important;
      background-size: cover !important;
      background-position: center bottom !important;
      background-attachment: fixed !important;
      background-repeat: no-repeat !important;
      overscroll-behavior: none;
      -webkit-overflow-scrolling: touch;
    }
    nav {
      height: auto !important;
      min-height: calc(54px + env(safe-area-inset-top)) !important;
      padding-top: calc(10px + env(safe-area-inset-top)) !important;
      padding-bottom: 12px !important;
      align-items: center !important;
    }
    .top-overlay, .top-float {
      top: max(12px, env(safe-area-inset-top)) !important;
    }
    .bottom-sheet, .bottom-dock {
      padding-bottom: max(16px, env(safe-area-inset-bottom)) !important;
    }
  `;
  document.head.appendChild(style);

  // 2. Remember current page so iOS resume/rotate doesn't reset to mobile-index.html
  if (currentFile !== "mobile-index.html") {
    localStorage.setItem("up_last_page", JSON.stringify({ file: currentFile, ts: Date.now() }));
  } else {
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

  // 3. Keep internal links inside standalone app (never opens Safari bar)
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("http") || href.startsWith("#")) return;
    if (href.includes("mobile-index.html")) sessionStorage.setItem("up_manual_home", "1");
    if (isStandalone) {
      e.preventDefault();
      location.href = href;
    }
  });

  // 4. Native iOS left-edge swipe-right to go back
  if (currentFile !== "mobile-index.html") {
    let startX = 0, startY = 0, edgeSwipe = false;
    document.addEventListener("touchstart", e => {
      const t = e.touches[0];
      edgeSwipe = t.clientX <= 28;
      startX = t.clientX; startY = t.clientY;
    }, { passive: true });
    document.addEventListener("touchend", e => {
      if (!edgeSwipe) return;
      const t = e.changedTouches[0];
      if (t.clientX - startX > 70 && Math.abs(t.clientY - startY) < 60) {
        sessionStorage.setItem("up_manual_home", "1");
        location.href = "mobile-index.html";
      }
      edgeSwipe = false;
    }, { passive: true });
  }
})();
