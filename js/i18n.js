(function () {
  const LS_KEY = "up_lang_v1";
  const DICT = {
    "3D City Model": "3D सिटी मॉडल",
    "Spin & inspect the prototype": "प्रोटोटाइप घुमाएँ और देखें",
    "Spin & inspect live": "लाइव देखें और घुमाएँ",
    "Better Maps": "बेटर मैप्स",
    "Health-first route finder": "सेहत-प्रथम रास्ता खोजक",
    "Live Telemetry": "लाइव सेंसर डेटा",
    "Node Analytics": "नोड एनालिटिक्स",
    "Live microclimate telemetry from Sector-17, Faridabad — synced to Firebase Cloud.": "सेक्टर-17, फरीदाबाद से लाइव मौसम और वायु डेटा — Firebase Cloud से सिंक।",
    "Ambient Temperature": "तापमान",
    "Air Quality Index (MQ-6 / MQ-135)": "वायु गुणवत्ता सूचकांक (AQI)",
    "Relative Humidity": "आर्द्रता (नमी)",
    "Carbon Concentration": "कार्बन स्तर",
    "Sensor Database & Trend Log": "सेंसर डेटाबेस और ट्रेंड लॉग",
    "Cloud Trend Log": "क्लाउड ट्रेंड लॉग",
    "Shielding Logic: Stevenson Screen": "सुरक्षा डिज़ाइन: स्टीवेंसन स्क्रीन",
    "Safe": "सुरक्षित",
    "Good": "अच्छा",
    "Poor": "खराब",
    "Stable": "स्थिर",
    "Critical": "गंभीर",
    "Ambient Thermal State: Normal": "तापमान स्थिति: सामान्य",
    "Peak Heat Alert — Triggering Misting Sprinklers": "भीषण गर्मी चेतावनी — मिस्ट कूलिंग चालू",
    "Triggering Misting Sprinklers...": "मिस्ट कूलिंग चालू हो रही है...",
    "Primary Pollutants: CO₂, NH₃ & Smoke": "मुख्य प्रदूषक: CO₂, NH₃ और धुआँ",
    "Report Issue": "शिकायत दर्ज करें",
    "Civic Complaint": "नागरिक शिकायत",
    "Citizen Portal": "नागरिक पोर्टल",
    "Admin Vault": "एडमिन वॉल्ट",
    "Active Tickets": "सक्रिय शिकायतें",
    "Resolved History": "हल की गई शिकायतें",
    "Resolved": "हल हो गई",
    "Active": "सक्रिय",
    "Stats": "आँकड़े",
    "Resolve Ticket": "शिकायत हल करें",
    "City Operations Normal": "शहर की सेवाएँ सामान्य हैं",
    "No active complaints in queue.": "कोई सक्रिय शिकायत नहीं है।",
    "Registered Users": "पंजीकृत उपयोगकर्ता",
    "Open Tickets": "खुली शिकायतें",
    "Resolution Rate": "समाधान दर",
    "Sensor Readings": "सेंसर रीडिंग",
    "Custom Profiles": "कस्टम प्रोफ़ाइल",
    "Live Node Snapshot": "लाइव नोड स्थिति",
    "Resolution Breakdown": "समाधान विवरण",
    "Engineers / Officers": "इंजीनियर / अधिकारी",
    "User Preferences": "उपयोगकर्ता पसंद",
    "About": "जानकारी",
    "Documentation": "दस्तावेज़",
    "Home": "होम",
    "Cancel": "रद्द करें",
    "Archive": "आर्काइव करें",
    "Select All": "सभी चुनें",
    "Clear All": "सभी हटाएँ",
    "Timestamp": "समय",
    "Temp (°C)": "तापमान (°C)",
    "Humidity (%)": "नमी (%)",
    "CO₂ (PPM)": "CO₂ (PPM)",
    "Temp": "तापमान",
    "Humidity": "नमी",
    "Lock": "लॉक",`n    "Temperature Unit": "तापमान इकाई",`n    "Default Map Layer": "डिफ़ॉल्ट मैप लेयर",`n    "AQI & Heat Alerts": "AQI और गर्मी अलर्ट",`n    "Reduce Animations (Low-End Phones)": "एनिमेशन कम करें",`n    "Save Settings": "सेटिंग सहेजें",`n    "Save Profile": "प्रोफ़ाइल सहेजें",`n    "Display Name": "नाम",`n    "Sign Out": "साइन आउट",`n    "Exit Guest Mode": "गेस्ट मोड बंद करें",`n    "Profile": "प्रोफ़ाइल",`n    "Settings": "सेटिंग्स"
  };

  const origText = new WeakMap();
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);

  function getLang() {
    try { const s = JSON.parse(localStorage.getItem("up_user_settings_v1") || "{}"); if (s.language === "hi" || s.language === "en") return s.language; return localStorage.getItem(LS_KEY) === "hi" ? "hi" : "en"; } catch { return "en"; }
  }

  function applyLang(lang) {
    document.documentElement.lang = lang;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.parentElement || SKIP.has(node.parentElement.tagName)) return NodeFilter.FILTER_REJECT;
        if (node.parentElement.closest(".up-i18n-toggle")) return NodeFilter.FILTER_REJECT;
        return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    let n;
    while ((n = walker.nextNode())) {
      if (!origText.has(n)) origText.set(n, n.nodeValue);
      const raw = origText.get(n);
      const trimmed = raw.trim();
      if (lang === "hi" && DICT[trimmed]) {
        n.nodeValue = raw.replace(trimmed, DICT[trimmed]);
      } else if (lang === "en") {
        n.nodeValue = raw;
      }
    }
    const btn = document.getElementById("upLangBtn");
    if (btn) {
      btn.innerHTML = lang === "hi"
        ? '<span style="opacity:.6">EN</span> | <strong style="color:#38bdf8">हिं</strong>'
        : '<strong style="color:#38bdf8">EN</strong> | <span style="opacity:.6">हिं</span>';
      btn.title = lang === "hi" ? "Switch to English" : "हिन्दी में देखें";
    }
  }

  function mountToggle() {
    if (document.getElementById("upLangBtn")) return;
    const btn = document.createElement("button");
    btn.id = "upLangBtn";
    btn.type = "button";
    btn.className = "up-i18n-toggle";
    btn.setAttribute("aria-label", "Toggle language English or Hindi");
    btn.style.cssText = [
      "position:fixed",
      "right:14px",
      "bottom:calc(env(safe-area-inset-bottom, 0px) + 14px)",
      "z-index:9900",
      "padding:7px 12px",
      "border-radius:999px",
      "border:1px solid rgba(56,189,248,0.4)",
      "background:rgba(11,15,25,0.92)",
      "color:#f8fafc",
      "font-family:Inter,system-ui,sans-serif",
      "font-size:12px",
      "font-weight:700",
      "letter-spacing:0.03em",
      "cursor:pointer",
      "backdrop-filter:blur(10px)",
      "box-shadow:0 6px 20px rgba(0,0,0,0.45)"
    ].join(";");
    btn.addEventListener("click", () => {
      const next = getLang() === "hi" ? "en" : "hi";
      try { localStorage.setItem(LS_KEY, next); const s = JSON.parse(localStorage.getItem("up_user_settings_v1") || "{}"); s.language = next; localStorage.setItem("up_user_settings_v1", JSON.stringify(s)); } catch {}
      applyLang(next);
    });
    document.body.appendChild(btn);
    applyLang(getLang());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountToggle);
  } else {
    mountToggle();
  }
  window.addEventListener("urba:auth-change", () => setTimeout(() => applyLang(getLang()), 120));
})();
window.UrbaI18n = { getLang, setLang: applyLang };
