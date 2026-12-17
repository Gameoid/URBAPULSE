window.UrbaNotify = (() => {
  const BLYNK_URL = "https://blr1.blynk.cloud/external/api/get?token=CKoY_lFmYduxAk27b24SPN-6FG5K-Peq&v0&v1&v2";
  const getPlugin = () =>
    window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications
      ? window.Capacitor.Plugins.LocalNotifications
      : null;

  let initialized = false;

  async function init() {
    if (initialized) return;
    initialized = true;
    const LN = getPlugin();
    if (!LN) return;
    try {
      const perm = await LN.checkPermissions();
      if (perm.display !== "granted") {
        await LN.requestPermissions();
      }
      if (LN.createChannel) {
        await LN.createChannel({
          id: "urbapulse-nav",
          name: "Better Maps Navigation",
          description: "Live turn-by-turn safe route guidance",
          importance: 4,
          visibility: 1
        });
        await LN.createChannel({
          id: "urbapulse-locality",
          name: "Locality & Node Analytics",
          description: "Real-time AQI and heat advisory",
          importance: 4,
          visibility: 1
        });
      }
    } catch (e) {
      console.warn("Notification init:", e);
    }
  }

  async function fireNative(id, title, body, channelId, ongoing = false) {
    await init();
    const LN = getPlugin();
    if (!LN) return;
    try {
      await LN.schedule({
        notifications: [{
          id,
          title,
          body,
          channelId,
          ongoing,
          autoCancel: !ongoing,
          schedule: { at: new Date(Date.now() + 200) }
        }]
      });
    } catch (e) {
      console.warn("LocalNotifications schedule err:", e);
    }
  }

  async function showNav(stepText, metaText, isSafe = true) {
    const title = isSafe ? "🟢 Safe Route • Better Maps" : "🔴 Harmful Route • Better Maps";
    await fireNative(101, title, `${stepText}\n${metaText}`, "urbapulse-nav", true);
  }

  async function clearNav() {
    const LN = getPlugin();
    if (!LN) return;
    try {
      await LN.cancel({ notifications: [{ id: 101 }] });
      await LN.removeDeliveredNotifications({ notifications: [{ id: 101 }] });
    } catch {}
  }

  async function sendBlynkFallback() {
    try {
      const res = await fetch(`${BLYNK_URL}&_=${Date.now()}`, { cache: "no-store" });
      const d = await res.json();
      const temp = d.v0 !== undefined ? Number(d.v0).toFixed(1) : "--";
      const hum  = d.v1 !== undefined ? Math.round(d.v1) : "--";
      const aqi  = d.v2 !== undefined ? Math.round(d.v2) : "--";
      const msg  = aqi > 200 ? "Poor air quality — prefer Green Safe Routes."
                 : aqi > 150 ? "Unhealthy AQI — avoid heavy traffic lanes."
                 : "Conditions stable in Sector 17.";
      await fireNative(
        202,
        `📍 Sector 17, Faridabad • AQI ${aqi}`,
        `${temp}°C • ${hum}% Hum — ${msg}`,
        "urbapulse-locality",
        false
      );
    } catch {}
  }

  async function pushLocalityAnalysis(force = false) {
    await init();
    const last = Number(sessionStorage.getItem("up_loc_notif") || 0);
    if (!force && Date.now() - last < 10 * 60 * 1000) return;
    sessionStorage.setItem("up_loc_notif", String(Date.now()));

    if (!navigator.geolocation) {
      await sendBlynkFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          const lat = pos.coords.latitude.toFixed(4);
          const lon = pos.coords.longitude.toFixed(4);
          const [geoRes, aqRes, wxRes] = await Promise.all([
            fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`),
            fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5`),
            fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m`)
          ]);
          const geo = await geoRes.json();
          const aq  = await aqRes.json();
          const wx  = await wxRes.json();

          const p = (geo.features && geo.features[0] && geo.features[0].properties) || {};
          const place = [p.district || p.name, p.city || p.state].filter(Boolean).join(", ") || "Your Locality";
          const aqi  = aq.current && aq.current.us_aqi !== undefined ? Math.round(aq.current.us_aqi) : "--";
          const pm25 = aq.current && aq.current.pm2_5 !== undefined ? aq.current.pm2_5.toFixed(1) : "--";
          const temp = wx.current && wx.current.temperature_2m !== undefined ? wx.current.temperature_2m.toFixed(1) : "--";
          const tip  = aqi > 150 ? "High pollution — use Better Maps Safe Route." : "Air quality moderate in your locality.";

          await fireNative(
            202,
            `📍 ${place} • AQI ${aqi}`,
            `${temp}°C • PM2.5: ${pm25} µg/m³ — ${tip}`,
            "urbapulse-locality",
            false
          );
        } catch {
          await sendBlynkFallback();
        }
      },
      async () => {
        // GPS unavailable or timed out indoors -> send live Sector-17 Node notification
        await sendBlynkFallback();
      },
      { enableHighAccuracy: false, timeout: 5000 }
    );
  }

  return { init, showNav, clearNav, pushLocalityAnalysis };
})();
