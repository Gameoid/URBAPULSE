import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getDatabase, ref, set, get } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAmUH2z_Dy8Opclydl3lAKtlyT8dLCSkmc",
  authDomain: "urbapulse-dbms.firebaseapp.com",
  databaseURL: "https://urbapulse-dbms-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "urbapulse-dbms",
  storageBucket: "urbapulse-dbms.firebasestorage.app",
  messagingSenderId: "1007127344295",
  appId: "1:1007127344295:web:b6cb9727a905e8dc205782",
  measurementId: "G-0SZBJ3XBVY"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const LS_GUEST_KEY = "up_guest_profile_v1";
const LS_SETTINGS_KEY = "up_user_settings_v1";

const DEFAULT_SETTINGS = {
  tempUnit: "C",          // "C" | "F"
  mapLayer: "dark",       // "dark" | "street" | "satellite"
  language: "en",         // "en" | "hi"
  alertsEnabled: true,
  reduceMotion: false
};

const AVATAR_PRESETS = [
  "linear-gradient(135deg,#0ea5e9,#22c55e)",
  "linear-gradient(135deg,#6366f1,#38bdf8)",
  "linear-gradient(135deg,#f97316,#facc15)",
  "linear-gradient(135deg,#ec4899,#8b5cf6)"
];

let currentProfile = null;
let currentSettings = loadLocalSettings();
let pendingAvatarData = null;
let authResolved = false;

function loadLocalSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(LS_SETTINGS_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveLocalSettings(s) {
  currentSettings = { ...DEFAULT_SETTINGS, ...s };
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(currentSettings));
    localStorage.setItem("up_lang_v1", currentSettings.language === "hi" ? "hi" : "en");
  } catch {}
}

// Global Celsius <-> Fahrenheit converter across every page
const origTempText = new WeakMap();
const TEMP_SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);
let tempObsTimer = null;
let tempApplying = false;

function formatTemp(c, decimals = 1) {
  const n = Number(c);
  if (isNaN(n)) return String(c);
  return currentSettings.tempUnit === "F"
    ? (n * 9 / 5 + 32).toFixed(decimals) + "°F"
    : n.toFixed(decimals) + "°C";
}

function applyGlobalTempUnit(unit) {
  if (!document.body || tempApplying) return;
  tempApplying = true;
  try {
    document.body.classList.toggle("up-reduce-motion", !!currentSettings.reduceMotion);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || TEMP_SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (p.id === "temp-val" || p.id === "temp-unit") return NodeFilter.FILTER_REJECT;
        const v = node.nodeValue || "";
        return (origTempText.has(node) || /°\s*C|\u00b0C/i.test(v)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      const cur = node.nodeValue;
      // If page JS overwrote the node with fresh Celsius data, update our cached original
      if (origTempText.has(node)) {
        const prev = origTempText.get(node);
        if (unit === "F" && /(-?\d+(?:\.\d+)?)\s*°C/.test(cur)) {
          origTempText.set(node, cur);
        } else if (unit === "C" && cur !== prev && /(-?\d+(?:\.\d+)?)\s*°C/.test(cur)) {
          origTempText.set(node, cur);
        }
      } else {
        origTempText.set(node, cur);
      }
      const base = origTempText.get(node);
      const target = unit === "F"
        ? base.replace(/(-?\d+(?:\.\d+)?)\s*°C/g, (_, numStr) => {
            const c = parseFloat(numStr);
            const dec = numStr.includes(".") ? numStr.split(".")[1].length : 0;
            return (c * 9 / 5 + 32).toFixed(dec) + "°F";
          }).replace(/Temp\s*\(°C\)/g, "Temp (°F)")
        : base;
      if (node.nodeValue !== target) node.nodeValue = target;
    }
    const unitEl = document.getElementById("temp-unit");
    if (unitEl) unitEl.textContent = unit === "F" ? "°F" : "°C";
  } finally {
    tempApplying = false;
  }
}

function startTempObserver() {
  if (typeof MutationObserver === "undefined" || !document.body) return;
  const obs = new MutationObserver(() => {
    if (tempApplying || currentSettings.tempUnit !== "F") return;
    clearTimeout(tempObsTimer);
    tempObsTimer = setTimeout(() => applyGlobalTempUnit(currentSettings.tempUnit), 120);
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
}

function loadGuest() {
  try { return JSON.parse(localStorage.getItem(LS_GUEST_KEY) || "null"); } catch { return null; }
}

function saveGuest(g) {
  try {
    if (g) localStorage.setItem(LS_GUEST_KEY, JSON.stringify(g));
    else localStorage.removeItem(LS_GUEST_KEY);
  } catch {}
}

function getInitials(name) {
  const parts = (name || "U").trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "U";
}

function emitChange() {
  applyGlobalTempUnit(currentSettings.tempUnit);
  if (window.UrbaI18n && typeof window.UrbaI18n.setLang === "function") {
    window.UrbaI18n.setLang(currentSettings.language === "hi" ? "hi" : "en");
  }
  window.dispatchEvent(new CustomEvent("urba:auth-change", {
    detail: { user: currentProfile, settings: currentSettings, resolved: authResolved }
  }));
}

// ---------- SCOPED STYLES ----------
function injectStyles() {
  if (document.getElementById("up-auth-styles")) return;
  const style = document.createElement("style");
  style.id = "up-auth-styles";
  style.textContent = `
    body.up-auth-locked { overflow: hidden !important; }
    .goog-te-banner-frame, .goog-te-banner-frame.skiptranslate, #goog-gt-tt, .goog-te-balloon-frame, .goog-tooltip, iframe.skiptranslate { display: none !important; visibility: hidden !important; }
    .skiptranslate > span, .goog-logo-link, .goog-te-gadget { display: none !important; }
    body { top: 0px !important; }
    body.up-reduce-motion *, body.up-reduce-motion *::before, body.up-reduce-motion *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }

    .up-auth-trigger {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 5px 11px 5px 6px; border-radius: 999px;
      background: rgba(15,23,42,0.92); border: 1px solid rgba(56,189,248,0.38);
      color: #f8fafc; font: 700 0.78rem/1 'Inter', system-ui, sans-serif;
      cursor: pointer; transition: border-color .18s, transform .15s;
      white-space: nowrap; flex-shrink: 1; min-width: 0; max-width: 44vw; overflow: hidden; margin-left: auto; z-index: 20;
    }
    .up-auth-trigger > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    @media (max-width: 480px) { .up-auth-trigger { padding: 4px 9px 4px 4px; gap: 6px; font-size: 0.72rem; max-width: 128px; } .up-avatar-sm { width: 24px; height: 24px; } }
    @keyframes upShimmer { 0% { background-position: -120px 0; } 100% { background-position: 120px 0; } }
    .up-auth-trigger.loading .up-sk { width: 58px; height: 12px; border-radius: 6px; background: linear-gradient(90deg, rgba(148,163,184,0.18) 25%, rgba(148,163,184,0.38) 50%, rgba(148,163,184,0.18) 75%); background-size: 240px 100%; animation: upShimmer 1.1s infinite linear; display: inline-block; }
    .up-auth-trigger:hover { border-color: #38bdf8; }
    .up-auth-trigger:active { transform: scale(0.96); }
    .up-auth-trigger.floating {
      position: fixed; top: 12px; right: 12px; z-index: 9000;
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
    }
    .up-avatar-sm {
      width: 26px; height: 26px; border-radius: 50%;
      display: grid; place-items: center; overflow: hidden;
      font-size: 0.7rem; font-weight: 800; color: #fff;
      background: linear-gradient(135deg,#0ea5e9,#22c55e);
      flex-shrink: 0;
    }
    .up-avatar-sm img, .up-avatar-lg img { width: 100%; height: 100%; object-fit: cover; display: block; }

    .up-auth-backdrop {
      position: fixed; inset: 0; z-index: 10000;
      background: rgba(4,8,16,0.78); backdrop-filter: blur(10px);
      display: none; align-items: center; justify-content: center; padding: 16px;
    }
    .up-auth-backdrop.open { display: flex; }
    .up-auth-backdrop.gated {
      background: rgba(4,8,16,0.93); backdrop-filter: blur(18px);
    }

    .up-auth-card {
      width: 100%; max-width: 400px; max-height: 92vh; overflow-y: auto;
      background: #0b1220; border: 1px solid rgba(56,189,248,0.38);
      border-radius: 20px; padding: 22px; color: #f8fafc;
      font-family: 'Inter', system-ui, sans-serif;
      box-shadow: 0 24px 64px rgba(0,0,0,0.78);
    }
    .up-gate-brand {
      display: flex; align-items: center; gap: 10px; margin-bottom: 8px;
    }
    .up-gate-brand img {
      width: 34px; height: 34px; border-radius: 9px; object-fit: cover;
    }
    .up-gate-brand span {
      font-size: 0.78rem; font-weight: 800; letter-spacing: 0.12em;
      text-transform: uppercase; color: #38bdf8;
    }
    .up-gate-sub {
      margin: 0 0 14px; font-size: 0.82rem; color: #94a3b8; line-height: 1.45;
    }
    .up-auth-head {
      display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;
    }
    .up-auth-head h2 { margin: 0; font-size: 1.15rem; font-weight: 800; color: #fff; }
    .up-auth-close {
      background: rgba(255,255,255,0.08); border: none; color: #cbd5e1;
      width: 32px; height: 32px; border-radius: 10px; font-size: 1.15rem; cursor: pointer;
    }
    .up-auth-close:hover { background: rgba(255,255,255,0.16); color: #fff; }

    .up-tabs {
      display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
      background: #070c17; padding: 4px; border-radius: 12px; margin-bottom: 14px;
    }
    .up-tab {
      border: none; background: transparent; color: #94a3b8;
      padding: 8px; border-radius: 9px; font-size: 0.8rem; font-weight: 700; cursor: pointer;
    }
    .up-tab.active { background: #162238; color: #38bdf8; }

    .up-field { margin-bottom: 12px; }
    .up-field label {
      display: block; font-size: 0.72rem; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; margin-bottom: 5px;
    }
    .up-field input, .up-field select {
      width: 100%; padding: 10px 12px; border-radius: 10px;
      background: #070c17; border: 1px solid rgba(255,255,255,0.14);
      color: #f8fafc; font-size: 0.9rem; outline: none;
    }
    .up-field input:focus, .up-field select:focus { border-color: #38bdf8; }

    .up-btn {
      width: 100%; padding: 11px 14px; border-radius: 11px;
      font-size: 0.88rem; font-weight: 800; cursor: pointer;
      border: 1px solid transparent; transition: transform .12s, opacity .15s;
    }
    .up-btn:active { transform: scale(0.98); }
    .up-btn-primary { background: #0ea5e9; color: #031525; }
    .up-btn-primary:hover { background: #38bdf8; }
    .up-btn-google {
      background: #fff; color: #0f172a; margin-bottom: 10px;
      display: flex; align-items: center; justify-content: center; gap: 10px;
    }
    .up-btn-ghost {
      background: #131e33; color: #e2e8f0; border-color: rgba(255,255,255,0.14);
      margin-top: 8px;
    }
    .up-btn-danger {
      background: rgba(239,68,68,0.14); color: #fca5a5;
      border-color: rgba(239,68,68,0.4); margin-top: 10px;
    }
    .up-divider {
      display: flex; align-items: center; gap: 10px; margin: 12px 0;
      color: #64748b; font-size: 0.72rem; font-weight: 700; text-transform: uppercase;
    }
    .up-divider::before, .up-divider::after { content: ""; flex: 1; height: 1px; background: rgba(255,255,255,0.1); }

    .up-msg {
      min-height: 18px; margin: 8px 0 0; font-size: 0.78rem;
      color: #fca5a5; text-align: center;
    }
    .up-msg.ok { color: #4ade80; }
    .up-link {
      background: none; border: none; color: #38bdf8; font-size: 0.76rem;
      font-weight: 700; cursor: pointer; padding: 0; margin-top: 6px;
    }

    .up-profile-top {
      display: flex; align-items: center; gap: 14px; margin-bottom: 14px;
    }
    .up-avatar-lg {
      width: 64px; height: 64px; border-radius: 50%; overflow: hidden;
      display: grid; place-items: center; font-size: 1.4rem; font-weight: 800; color: #fff;
      background: linear-gradient(135deg,#0ea5e9,#22c55e);
      border: 2px solid rgba(56,189,248,0.5); flex-shrink: 0;
    }
    .up-swatches { display: flex; gap: 8px; margin-top: 8px; align-items: center; flex-wrap: wrap; }
    .up-swatch {
      width: 24px; height: 24px; border-radius: 50%; border: 2px solid transparent; cursor: pointer;
    }
    .up-swatch.active { border-color: #fff; }
    .up-toggle-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 12px; border-radius: 10px; background: #070c17;
      border: 1px solid rgba(255,255,255,0.08); margin-bottom: 8px;
      font-size: 0.84rem; color: #e2e8f0;
    }
    .up-toggle-row input { width: 18px; height: 18px; accent-color: #38bdf8; cursor: pointer; }
  `;
  document.head.appendChild(style);
}

// ---------- UI CREATION ----------
let triggerBtn, backdropEl, cardEl;

function buildUI() {
  injectStyles();

  triggerBtn = document.createElement("button");
  triggerBtn.type = "button";
  triggerBtn.className = "up-auth-trigger";
  triggerBtn.addEventListener("click", () => {
    if (currentProfile) openProfileModal();
    else openAuthModal("login", true);
  });

  const nav = document.querySelector("nav");
  if (nav) nav.appendChild(triggerBtn);
  else {
    triggerBtn.classList.add("floating");
    document.body.appendChild(triggerBtn);
  }

  backdropEl = document.createElement("div");
  backdropEl.className = "up-auth-backdrop";
  backdropEl.innerHTML = `<div class="up-auth-card" role="dialog" aria-modal="true"></div>`;
  backdropEl.addEventListener("click", (e) => {
    if (e.target === backdropEl && currentProfile) closeModal();
  });
  document.body.appendChild(backdropEl);
  cardEl = backdropEl.querySelector(".up-auth-card");

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdropEl?.classList.contains("open") && currentProfile) {
      closeModal();
    }
  });

  renderTrigger();
  enforceGate();
}

function avatarHTML(profile, cls) {
  const bg = profile?.avatarBg || AVATAR_PRESETS[0];
  if (profile?.photoURL) {
    return `<span class="${cls}" style="background:${bg}"><img src="${profile.photoURL}" alt="Avatar" /></span>`;
  }
  return `<span class="${cls}" style="background:${bg}">${getInitials(profile?.displayName)}</span>`;
}

function renderTrigger() {
  if (!triggerBtn) return;
  if (!authResolved && !currentProfile) {
    triggerBtn.classList.add("loading");
    triggerBtn.innerHTML = `<span class="up-avatar-sm" style="background:#1e293b;opacity:.6"></span><span class="up-sk"></span>`;
    return;
  }
  triggerBtn.classList.remove("loading");
  if (!currentProfile) {
    triggerBtn.innerHTML = `<span class="up-avatar-sm" style="background:#1e293b">👤</span><span>Sign In</span>`;
    return;
  }
  const label = currentProfile.isGuest ? "Guest" : (currentProfile.displayName || "Profile").split(" ")[0];
  triggerBtn.innerHTML = `${avatarHTML(currentProfile, "up-avatar-sm")}<span>${label}</span>`;
}

function enforceGate() {
  if (!authResolved || !backdropEl) return;
  if (!currentProfile) {
    document.body.classList.add("up-auth-locked");
    backdropEl.classList.add("gated");
    openAuthModal("login", true);
  } else {
    document.body.classList.remove("up-auth-locked");
    backdropEl.classList.remove("gated");
  }
}

function closeModal() {
  if (!currentProfile) return; // Gate stays open until signed in
  backdropEl.classList.remove("open", "gated");
  document.body.classList.remove("up-auth-locked");
  pendingAvatarData = null;
}

// ---------- LOGIN / SIGNUP MODAL ----------
function openAuthModal(mode = "login", gated = !currentProfile) {
  cardEl.innerHTML = `
    <div class="up-gate-brand">
      <img src="media/photos/logo.png" alt="UrbaPulse" onerror="this.style.display='none'" />
      <span>UrbaPulse</span>
    </div>
    <div class="up-auth-head">
      <h2>${mode === "signup" ? "Create UrbaPulse Account" : "Sign In to Continue"}</h2>
      ${gated ? "" : `<button type="button" class="up-auth-close" aria-label="Close">×</button>`}
    </div>
    <p class="up-gate-sub">Sign in with Google, Email, or Guest mode to explore live air quality, cleaner routes, and the 3D city model.</p>

    <button type="button" class="up-btn up-btn-google" id="upGoogleBtn">
      <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.72 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
      Continue with Google
    </button>

    <div class="up-divider">or email</div>

    <div class="up-tabs">
      <button type="button" class="up-tab ${mode === "login" ? "active" : ""}" id="upTabLogin">Log In</button>
      <button type="button" class="up-tab ${mode === "signup" ? "active" : ""}" id="upTabSignup">Sign Up</button>
    </div>

    <form id="upEmailForm">
      ${mode === "signup" ? `<div class="up-field"><label>Name</label><input type="text" id="upNameInput" placeholder="Your display name" required /></div>` : ""}
      <div class="up-field"><label>Email</label><input type="email" id="upEmailInput" placeholder="you@example.com" required /></div>
      <div class="up-field"><label>Password</label><input type="password" id="upPassInput" placeholder="Minimum 6 characters" minlength="6" required /></div>
      <button type="submit" class="up-btn up-btn-primary">${mode === "signup" ? "Create Account" : "Log In"}</button>
      ${mode === "login" ? `<button type="button" class="up-link" id="upResetBtn">Forgot password?</button>` : ""}
    </form>

    <button type="button" class="up-btn up-btn-ghost" id="upGuestBtn">Continue as Guest</button>
    <p class="up-msg" id="upAuthMsg"></p>
  `;

  backdropEl.classList.add("open");
  backdropEl.classList.toggle("gated", gated);
  const msgEl = cardEl.querySelector("#upAuthMsg");
  const showMsg = (txt, ok = false) => { msgEl.textContent = txt; msgEl.className = "up-msg" + (ok ? " ok" : ""); };

  const closeBtn = cardEl.querySelector(".up-auth-close");
  if (closeBtn) closeBtn.onclick = closeModal;
  cardEl.querySelector("#upTabLogin").onclick = () => openAuthModal("login", gated);
  cardEl.querySelector("#upTabSignup").onclick = () => openAuthModal("signup", gated);

  cardEl.querySelector("#upGoogleBtn").onclick = async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      saveGuest(null);
    } catch (err) {
      showMsg(err.message.replace("Firebase:", "").trim());
    }
  };

  cardEl.querySelector("#upEmailForm").onsubmit = async (e) => {
    e.preventDefault();
    const email = cardEl.querySelector("#upEmailInput").value.trim();
    const pass = cardEl.querySelector("#upPassInput").value;
    try {
      if (mode === "signup") {
        const name = cardEl.querySelector("#upNameInput").value.trim();
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(cred.user, { displayName: name });
        await syncProfileToDB(cred.user.uid, { displayName: name, email, avatarBg: AVATAR_PRESETS[0] });
      } else {
        await signInWithEmailAndPassword(auth, email, pass);
      }
      saveGuest(null);
    } catch (err) {
      showMsg(err.message.replace("Firebase:", "").trim());
    }
  };

  const resetBtn = cardEl.querySelector("#upResetBtn");
  if (resetBtn) {
    resetBtn.onclick = async () => {
      const email = cardEl.querySelector("#upEmailInput").value.trim();
      if (!email) return showMsg("Enter your email above first.");
      try {
        await sendPasswordResetEmail(auth, email);
        showMsg("Password reset email sent!", true);
      } catch (err) {
        showMsg(err.message.replace("Firebase:", "").trim());
      }
    };
  }

  cardEl.querySelector("#upGuestBtn").onclick = async () => {
    const gb = cardEl.querySelector("#upGuestBtn"); if (gb) { gb.disabled = true; gb.textContent = "Entering as Guest..."; }
    try {
      await signInAnonymously(auth);
      saveGuest(null);
    } catch {
      const guest = { uid: "guest-local", displayName: "Guest", email: "Local Guest Session", photoURL: null, avatarBg: AVATAR_PRESETS[1], isGuest: true };
      saveGuest(guest);
      currentProfile = guest;
      renderTrigger();
      closeModal();
      const prevLang = currentSettings.language;
      emitChange();
    }
  };
}

// ---------- PROFILE & SETTINGS MODAL ----------
function compressAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const size = 180;
        const cv = document.createElement("canvas");
        cv.width = size; cv.height = size;
        const ctx = cv.getContext("2d");
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        resolve(cv.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function openProfileModal(tab = "profile") {
  const p = currentProfile;
  const s = currentSettings;
  cardEl.innerHTML = `
    <div class="up-auth-head">
      <h2>Account & Settings</h2>
      <button type="button" class="up-auth-close" aria-label="Close">×</button>
    </div>

    <div class="up-tabs">
      <button type="button" class="up-tab ${tab === "profile" ? "active" : ""}" id="upPTab">Profile</button>
      <button type="button" class="up-tab ${tab === "settings" ? "active" : ""}" id="upSTab">Settings</button>
    </div>

    <div id="upTabBody">
      ${tab === "profile" ? `
        <div class="up-profile-top">
          <div class="up-avatar-lg" id="upAvatarPreview">${avatarHTML({ ...p, photoURL: pendingAvatarData ?? p.photoURL }, "up-avatar-lg").replace(/<span[^>]*>|<\/span>/g, "")}</div>
          <div style="min-width:0;flex:1;">
            <strong style="display:block;font-size:1rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.displayName || "Explorer"}</strong>
            <span style="display:block;font-size:0.78rem;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.isGuest ? "Guest Mode (local)" : (p.email || "")}</span>
            <div class="up-swatches">
              <input type="file" id="upAvatarInput" accept="image/*" hidden />
              <button type="button" class="up-link" id="upUploadPhotoBtn" style="margin:0;">Upload Photo</button>
              <button type="button" class="up-link" id="upRemovePhotoBtn" style="margin:0;color:#94a3b8;">Remove</button>
            </div>
          </div>
        </div>

        <div class="up-field">
          <label>Avatar Color (when no photo)</label>
          <div class="up-swatches">
            ${AVATAR_PRESETS.map(bg => `<button type="button" class="up-swatch ${p.avatarBg === bg ? "active" : ""}" data-bg="${bg}" style="background:${bg}"></button>`).join("")}
          </div>
        </div>

        <div class="up-field">
          <label>Display Name</label>
          <input type="text" id="upEditName" />
        </div>

        <button type="button" class="up-btn up-btn-primary" id="upSaveProfileBtn">Save Profile</button>
      ` : `
        <div class="up-field">
          <label>Temperature Unit</label>
          <select id="upSetTemp">
            <option value="C" ${s.tempUnit === "C" ? "selected" : ""}>Celsius (°C)</option>
            <option value="F" ${s.tempUnit === "F" ? "selected" : ""}>Fahrenheit (°F)</option>
          </select>
        </div>
        <div class="up-field">
          <label>Language / भाषा</label>
          <select id="upSetLang">
            <option value="en" ${s.language !== "hi" ? "selected" : ""}>English</option>
            <option value="hi" ${s.language === "hi" ? "selected" : ""}>हिन्दी (Hindi)</option>
          </select>
        </div>
        <div class="up-field">
          <label>Default Map Layer</label>
          <select id="upSetMap">
            <option value="dark" ${s.mapLayer === "dark" ? "selected" : ""}>Dark</option>
            <option value="street" ${s.mapLayer === "street" ? "selected" : ""}>Street</option>
            <option value="satellite" ${s.mapLayer === "satellite" ? "selected" : ""}>Satellite</option>
          </select>
        </div>
        <label class="up-toggle-row">
          <span>AQI & Heat Alerts</span>
          <input type="checkbox" id="upSetAlerts" ${s.alertsEnabled ? "checked" : ""} />
        </label>
        <label class="up-toggle-row">
          <span>Reduce Animations (Low-End Phones)</span>
          <input type="checkbox" id="upSetMotion" ${s.reduceMotion ? "checked" : ""} />
        </label>
        <button type="button" class="up-btn up-btn-primary" id="upSaveSettingsBtn" style="margin-top:8px;">Save Settings</button>
      `}
    </div>

    <button type="button" class="up-btn up-btn-danger" id="upSignOutBtn">${p.isGuest ? "Exit Guest Mode" : "Sign Out"}</button>
    <p class="up-msg" id="upProfMsg"></p>
  `;

  const prevEl = cardEl.querySelector("#upAvatarPreview");
  if (prevEl) prevEl.style.background = p.avatarBg || AVATAR_PRESETS[0];
  const editNameEl = cardEl.querySelector("#upEditName");
  if (editNameEl) editNameEl.value = p.displayName || "";

  backdropEl.classList.add("open");
  backdropEl.classList.remove("gated");
  const msgEl = cardEl.querySelector("#upProfMsg");
  const showMsg = (txt, ok = false) => { msgEl.textContent = txt; msgEl.className = "up-msg" + (ok ? " ok" : ""); };

  cardEl.querySelector(".up-auth-close").onclick = closeModal;
  cardEl.querySelector("#upPTab").onclick = () => openProfileModal("profile");
  cardEl.querySelector("#upSTab").onclick = () => openProfileModal("settings");

  if (tab === "profile") {
    let selectedBg = p.avatarBg || AVATAR_PRESETS[0];
    cardEl.querySelectorAll(".up-swatch").forEach(btn => {
      btn.onclick = () => {
        selectedBg = btn.dataset.bg;
        cardEl.querySelectorAll(".up-swatch").forEach(b => b.classList.toggle("active", b === btn));
        if (!pendingAvatarData && !p.photoURL && prevEl) prevEl.style.background = selectedBg;
      };
    });

    const fileInput = cardEl.querySelector("#upAvatarInput");
    cardEl.querySelector("#upUploadPhotoBtn").onclick = () => fileInput.click();
    cardEl.querySelector("#upRemovePhotoBtn").onclick = () => {
      pendingAvatarData = "";
      prevEl.innerHTML = getInitials(cardEl.querySelector("#upEditName").value);
      prevEl.style.background = selectedBg;
    };
    fileInput.onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      pendingAvatarData = await compressAvatar(f);
      prevEl.innerHTML = `<img src="${pendingAvatarData}" alt="Avatar" />`;
    };

    cardEl.querySelector("#upSaveProfileBtn").onclick = async () => {
      const displayName = cardEl.querySelector("#upEditName").value.trim() || "Explorer";
      const photoURL = pendingAvatarData === null ? p.photoURL : (pendingAvatarData || null);
      const updated = { ...p, displayName, photoURL, avatarBg: selectedBg };

      try {
        if (auth.currentUser && !p.uid.startsWith("guest-local")) {
          await updateProfile(auth.currentUser, { displayName });
          await syncProfileToDB(auth.currentUser.uid, { displayName, photoURL, avatarBg: selectedBg, email: p.email || "" });
        } else {
          saveGuest(updated);
        }
        currentProfile = updated;
        pendingAvatarData = null;
        renderTrigger();
        const prevLang = currentSettings.language;
      emitChange();
        showMsg("Profile saved!", true);
      } catch (err) {
        showMsg(err.message);
      }
    };
  } else {
    cardEl.querySelector("#upSaveSettingsBtn").onclick = async () => {
      const next = {
        tempUnit: cardEl.querySelector("#upSetTemp").value,
        language: cardEl.querySelector("#upSetLang").value,
        mapLayer: cardEl.querySelector("#upSetMap").value,
        alertsEnabled: cardEl.querySelector("#upSetAlerts").checked,
        reduceMotion: cardEl.querySelector("#upSetMotion").checked
      };
      const prevLang = currentSettings.language;
      saveLocalSettings(next);
      if (auth.currentUser && !p.uid.startsWith("guest-local")) {
        try { await set(ref(db, `users/${auth.currentUser.uid}/settings`), next); } catch {}
      }
      emitChange();
      if (prevLang !== next.language) applyLanguage(next.language, true);
      showMsg("Settings saved!", true);
    };
  }

  cardEl.querySelector("#upSignOutBtn").onclick = async () => {
    saveGuest(null);
    if (auth.currentUser) await signOut(auth);
    currentProfile = null;
    renderTrigger();
    emitChange();
    enforceGate(); // Re-locks the site immediately on sign-out
  };
}

async function syncProfileToDB(uid, data) {
  await set(ref(db, `users/${uid}/profile`), { ...data, updatedAt: Date.now() });
}

// ---------- AUTH LISTENER ----------
onAuthStateChanged(auth, async (user) => {
  if (user) {
    let extra = {};
    try {
      const snap = await get(ref(db, `users/${user.uid}`));
      if (snap.exists()) {
        const val = snap.val();
        extra = val.profile || {};
        if (val.settings) saveLocalSettings(val.settings);
      }
    } catch {}

    currentProfile = {
      uid: user.uid,
      isGuest: user.isAnonymous,
      email: user.email || (user.isAnonymous ? "Guest Session" : ""),
      displayName: extra.displayName || user.displayName || (user.isAnonymous ? "Guest" : "Explorer"),
      photoURL: extra.photoURL !== undefined ? extra.photoURL : (user.photoURL || null),
      avatarBg: extra.avatarBg || AVATAR_PRESETS[0]
    };
    authResolved = true;
    renderTrigger();
    closeModal();
  } else {
    currentProfile = loadGuest();
    authResolved = true;
    renderTrigger();
    if (currentProfile) closeModal();
    else enforceGate();
  }
  emitChange();
});

// ---------- PUBLIC API ----------
window.UrbaAuth = {
  getUser: () => currentProfile,
  getSettings: () => currentSettings,
  formatTemp,
  openLogin: () => openAuthModal("login", !currentProfile),
  openProfile: () => currentProfile ? openProfileModal("profile") : openAuthModal("login", true)
};

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", buildUI);
else buildUI();

startTempObserver();
applyGlobalTempUnit(currentSettings.tempUnit);


// ---------- GOOGLE TRANSLATE (English <-> Hindi via Profile -> Settings) ----------
let gtLoaded = false;
let gtDesiredLang = null;

function setGoogTransCookie(lang) {
  const val = lang === "hi" ? "/en/hi" : "/en/en";
  const host = location.hostname;
  document.cookie = `googtrans=${val}; path=/`;
  if (host && host !== "localhost") {
    document.cookie = `googtrans=${val}; path=/; domain=${host}`;
    document.cookie = `googtrans=${val}; path=/; domain=.${host}`;
  }
}

function triggerGoogleTranslateCombo(lang, tries = 0) {
  const sel = document.querySelector(".goog-te-combo");
  if (sel) {
    if (sel.value !== lang) {
      sel.value = lang;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return true;
  }
  if (tries < 25) {
    setTimeout(() => triggerGoogleTranslateCombo(lang, tries + 1), 250);
  }
  return false;
}

function loadGoogleTranslate() {
  if (gtLoaded) return;
  gtLoaded = true;
  let holder = document.getElementById("google_translate_element");
  if (!holder && document.body) {
    holder = document.createElement("div");
    holder.id = "google_translate_element";
    holder.style.display = "none";
    document.body.appendChild(holder);
  }
  window.upGoogleTranslateInit = function () {
    if (window.google && window.google.translate) {
      new window.google.translate.TranslateElement({
        pageLanguage: "en",
        includedLanguages: "en,hi",
        autoDisplay: false
      }, "google_translate_element");
      if (gtDesiredLang === "hi") {
        setTimeout(() => triggerGoogleTranslateCombo("hi"), 300);
      }
    }
  };
  const s = document.createElement("script");
  s.src = "https://translate.google.com/translate_a/element.js?cb=upGoogleTranslateInit";
  s.async = true;
  document.head.appendChild(s);
}

function applyLanguage(lang, userInitiated = false) {
  const target = lang === "hi" ? "hi" : "en";
  gtDesiredLang = target;
  document.documentElement.lang = target;
  document.querySelectorAll(".logo, .up-brand-name").forEach(el => {
    el.setAttribute("translate", "no");
    el.classList.add("notranslate");
  });
  setGoogTransCookie(target);
  if (target === "hi") {
    if (userInitiated) { setTimeout(() => location.reload(), 120); return; }
    loadGoogleTranslate();
    triggerGoogleTranslateCombo("hi");
  } else {
    const sel = document.querySelector(".goog-te-combo");
    if (sel && sel.value === "hi") {
      sel.value = "en";
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (userInitiated && (target === "hi" || document.documentElement.classList.contains("translated-ltr"))) {
      setTimeout(() => location.reload(), 150);
    }
  }
}

window.UrbaI18n = {
  getLang: () => (currentSettings.language === "hi" ? "hi" : "en"),
  setLang: (l) => applyLanguage(l, false)
};
if (currentSettings.language === "hi") applyLanguage("hi", false);


// ---------- GLOBAL SKELETON LOADING BAR (every page except showcase.html) ----------
(function initGlobalSkeletonBar() {
  if (!document.body || document.getElementById("upSkBar")) return;
  const bar = document.createElement("div");
  bar.id = "upSkBar";
  bar.style.cssText = "position:fixed;top:0;left:0;right:0;height:3px;z-index:11000;background:linear-gradient(90deg,transparent,#0ea5e9,#38bdf8,#7dd3fc,transparent);background-size:200% 100%;animation:upSkSlide 1.1s linear infinite;pointer-events:none;transition:opacity 0.35s ease;";
  const st = document.createElement("style");
  st.textContent = "@keyframes upSkSlide{0%{background-position:200% 0}100%{background-position:-200% 0}}";
  document.head.appendChild(st);
  document.body.appendChild(bar);
  const hide = () => { bar.style.opacity = "0"; setTimeout(() => bar.remove(), 400); };
  window.addEventListener("urba:auth-change", () => setTimeout(hide, 120), { once: true });
  setTimeout(hide, 4500);
})();

// ---------- GLOBAL EARTHQUAKE & WATERLOGGING ALERT + PUSH NOTIFICATION ----------
(function initGlobalHazardAlerts() {
  if (document.getElementById("upHazardBanner") || document.getElementById("upGlobalHazardBanner")) return;
  const HAZ_URL = "https://blr1.blynk.cloud/external/api/get?token=CKoY_lFmYduxAk27b24SPN-6FG5K-Peq&v5&v6";
  let lastQuake = false, lastFlood = false;
  const b = document.createElement("div");
  b.id = "upGlobalHazardBanner";
  b.setAttribute("role", "alert");
  b.style.cssText = "display:none;position:fixed;top:calc(env(safe-area-inset-top,0px) + 64px);left:50%;transform:translateX(-50%);z-index:9950;max-width:min(92vw,460px);padding:10px 16px;border-radius:14px;font:700 13px/1.35 Inter,system-ui,sans-serif;text-align:center;backdrop-filter:blur(12px);box-shadow:0 12px 32px rgba(0,0,0,0.55);";
  document.body.appendChild(b);

  function pushNotify(title, body) {
    try {
      if (currentSettings && currentSettings.alertsEnabled === false) return;
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification(title, { body, icon: "media/photos/logo.png" });
      }
    } catch {}
  }

  async function pollHazards() {
    try {
      const res = await fetch(HAZ_URL + "&_=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json();
      const fp = Number(d.v5 !== undefined ? d.v5 : d.V5) || 0;
      const q = Number(d.v6 !== undefined ? d.v6 : d.V6) === 1;
      const f = fp >= 36;
      if (q) {
        b.style.display = "block";
        b.style.background = "rgba(127,29,29,0.96)";
        b.style.border = "1.5px solid #ef4444";
        b.style.color = "#fee2e2";
        b.textContent = "Earthquake / Seismic Activity Detected — Move to an open area away from buildings!";
        if (!lastQuake) pushNotify("URBAPULSE Earthquake Alert", "Seismic tremor detected near Sector-17. Move away from buildings to an open area.");
      } else if (f) {
        b.style.display = "block";
        b.style.background = "rgba(12,74,110,0.96)";
        b.style.border = "1.5px solid #38bdf8";
        b.style.color = "#e0f2fe";
        b.textContent = `Waterlogging Alert (${Math.round(fp)}%) — Avoid low-lying roads!`;
        if (!lastFlood) pushNotify("URBAPULSE Waterlogging Alert", `${Math.round(fp)}% standing water detected. Use alternate dry routes in Better Maps.`);
      } else {
        b.style.display = "none";
      }
      lastQuake = q;
      lastFlood = f;
    } catch {}
  }
  pollHazards();
  setInterval(pollHazards, 10000);
})();