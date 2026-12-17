// js/notifications.js — Native Android Notifications (Capacitor) + In-App Fallback
window.UrbaNotify = (() => {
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
      // Create dedicated Android channels for Nav & Locality alerts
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
          name: "Locality Air & Heat Analysis",
          description: "Real-time AQI and heat advisory for your area",
          importance: 3,
          visibility: 1
        });
      }
    } catch (e) {
      console.warn("Notification init:", e);
    }
  }

  // 1. Live Better Maps Navigation Notification (updates in-place with ID 101)
  async function showNav(stepText, metaText, isSafe = true) {
    await init();
    const LN = getPlugin();
    const title = isSafe ? "🟢 Safe Route • Better Maps" : "🔴 Harmful Route • Better Maps";
    const body  = `${stepText}\n${metaText}`;
    if (!LN) return;
    try {
      await LN.schedule({
        notifications: [{
          id: 101,
          title,
          body,
          channelId: "urbapulse-nav",
          ongoing: true,
          autoCancel: false,
          smallIcon: "ic_stat_icon_config_sample"
        }]
      });
    } catch (e) { console.warn("Nav notif err:", e); }
  }

  async function clearNav() {
    const LN = getPlugin();
    if (!LN) return;
    try {
      await LN.cancel({ notifications: [{ id: 101 }] });
      await LN.removeDeliveredNotifications({ notifications: [{ id: 101 }] });
    } catch {}
  }

  // 2. Locality Data Analysis Notification (runs only when GPS / Location is ON)
  async function pushLocalityAnalysis() {
    await init();
    if (!navigator.geolocation) return;

    // Avoid spamming — max once per 15 minutes per session
    const last = Number(sessionStorage.getItem("up_loc_notif") || 0);
    if (Date.now() - last < 15 * 60 * 1000) return;

    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);

        const [geoRes, aqRes, wxRes] = await Promise.all([
          fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`),
          fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5`),
          fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m`)
        ]);

        const geo = await geoRes.json();
        const aq  = await aqRes.json();
        const wx  = await wxRes.json();

        const p = (geo.features && geo.features[0] && geo.features[0].properties) || {};
        const place = [p.district || p.name, p.city || p.state].filter(Boolean).join(", ") || "Your Locality";
        const aqi  = aq.current && aq.current.us_aqi !== undefined ? Math.round(aq.current.us_aqi) : "--";
        const pm25 = aq.current && aq.current.pm2_5 !== undefined ? aq.current.pm2_5.toFixed(1) : "--";
        const temp = wx.current && wx.current.temperature_2m !== undefined ? wx.current.temperature_2m.toFixed(1) : "--";

        const status = aqi > 200 ? "Very Unhealthy — use shaded/low-traffic lanes."
                     : aqi > 150 ? "Unhealthy — prefer Green Safe Routes."
                     : aqi > 100 ? "Moderate-High — sensitive groups take care."
                     : "Air quality acceptable in your area.";

        sessionStorage.setItem("up_loc_notif", String(Date.now()));

        const LN = getPlugin();
        if (!LN) return;
        await LN.schedule({
          notifications: [{
            id: 202,
            title: `📍 ${place} • AQI ${aqi}`,
            body: `${temp}°C | PM2.5: ${pm25} µg/m³ — ${status}`,
            channelId: "urbapulse-locality",
            autoCancel: true
          }]
        });
      } catch (e) { console.warn("Locality notif err:", e); }
    }, () => {}, { enableHighAccuracy: false, timeout: 8000 });
  }

  return { init, showNav, clearNav, pushLocalityAnalysis };
})();
