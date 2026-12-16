# URBAPULSE — Smart City Heat & Air-Quality Safety System

**"Don't just take the fastest route, take the healthiest one!"**

**URBAPULSE** is a solar-powered street upgrade kit connected to **Better Maps**, a health-first navigation website. Built at **Modern Vidya Niketan Sr. Sec. School (MVN-17), Sector-17, Faridabad**, it helps everyday pedestrians—whether they have a smartphone or not—avoid dangerously hot and polluted streets.

**Live Website:** [kartikmanchan21.github.io/URBAPULSE](https://kartikmanchan21.github.io/URBAPULSE/)

---

## Why We Built This (The Problem)

1. **Streets Turn Into Ovens:** Dark asphalt roads absorb 80–95% of sunlight, pushing street heat past **44°C** while trapping vehicle smoke (**195 AQI**) right at breathing height.
2. **Normal Maps Ignore Your Health:** Apps like Google Maps only look for the shortest or fastest path. They will happily walk a schoolchild or senior citizen straight down a 44°C, smoke-filled main road—even when a shaded, cooler lane (**38°C / 110 AQI**) is just 2 minutes away.
3. **Not Everyone Has a Smartphone:** Young students, elderly citizens, and daily-wage workers don't always carry a phone with mobile data. Safety signals need to exist right on the street itself.

---

## How URBAPULSE Works (3 Simple Layers)

### 1. Cooler, Solar-Powered Streets
- Light-colored buildings and white road borders reflect sunlight instead of trapping heat.
- A **6V solar panel** on the bus-stand roof powers the system off-grid and charges a **3.7V 18650 battery** (via TP4056 + 5V boost) for cloudy days and nights.

### 2. Smart Street Hardware (Works Even Without a Phone)
We use two small microcontrollers so live Wi-Fi updates never slow down the street lights:
- **Live Weather & Air Station (ESP32):** Measures real-time temperature, humidity (**DHT11**), and smoke/gas (**MQ-6 / MQ-135**) tucked 1 inch under the solar roof (Stevenson Screen style, so direct sun doesn't fake the temperature). It shows `SAFE AIR` or `ALERT!!` on Screen-2 and streams live data over Wi-Fi to Blynk Cloud.
- **Smart Road Lights & Cooling (Arduino Nano):**
  - **Blue & Red Road LEDs:** Three corridors (**Main Road, School Road, Hut Road**) glow **Blue** when safe and turn **Red** during heatwaves, guiding walkers onto the cool Blue lane.
  - **Public Guide Screen (Screen-1) & Buzzer:** Displays simple English directions like `TAKE: HUT ROAD` and sounds an alert buzzer during peak heat.
  - **Water-Smart Misters:** Automatically sprays a fine cooling mist along the yellow road-divider pipes only during peak midday heat (and turns off afterward so no water is wasted).

### 3. Better Maps & Cloud Web Portal
Our website (with separate **Desktop** and **APK Mobile** pages) turns live street sensor data into tools anyone can use from anywhere:
- **`maps.html` / `mobile-maps.html` (Better Maps):** Scores routes by **Distance + Temperature + AQI** instead of distance alone—cutting heat exposure by **6°C** and air pollution by **43.6%**.
- **`status.html` / `mobile-status.html` (Cross-Network Live Telemetry):** Syncs live **Blynk** sensor readings into **Firebase Realtime Database** (`/telemetry/latest` & `/telemetry/history`) with live charts and historical logs—no longer requiring you to be on the same Wi-Fi.
- **`model.html` / `mobile-model.html` (3D Anatomy & Tinkercad Twin):** Interactive Three.js 3D model of our exact Sector-17 prototype starting at **0% (Fully Built)**, with a **5-layer exploded view**, inside-viewport layer inspector, **11:00 AM Heatwave** simulation (red/blue LEDs, buzzer pulse, and mist particles), plus an embedded **Tinkercad Twin** tab.
- **`complain.html` / `mobile-complain.html` (Citizen Portal):** Lets citizens report broken water misters or garbage burning directly to the Municipal Corporation with **live camera capture or photo upload** (`<= 150 KB`).
- **`admin.html` / `mobile-admin.html` (Admin Resolution Portal):** PIN-protected dashboard with a **Resolve Notes** popup (automatically stripping photos from resolved history for privacy), individual/bulk ticket clearing, selectable rows, and **PDF + Excel (`.xlsx`)** export.
- **`about.html` / `mobile-about.html` & `index.html` / `mobile-index.html`:** Project overview, hardware documentation, and pure CSS/SVG dark blueprint UI.

---

## Who Uses It?
- **Customer:** Government / Municipal Corporations (can bolt this kit onto existing city bus stands for just a few hundred rupees per stop).
- **Real Users:** Everyday citizens—schoolchildren, senior citizens, street vendors, and daily commuters.

---

## Hardware Quick Reference
- **Board #1 (ESP32 — Wi-Fi Telemetry):** `sketch_may5a.ino` — DHT11 (`GPIO 4`), MQ-6/MQ-135 (`GPIO 34`), Screen-2 (LCD #2).
- **Board #2 (Arduino Nano — Street Signals & Cooling):** `sketch_may7a.ino` — Main/School/Hut Road PWM LEDs (`D3/D5`, `D6/D9`, `D10/D11`), Screen-1 (`A4/A5`), Buzzer (`D4`), 5V Relay + Water Mister (`D7`).

---

## Team
- **Aditya Prakash & Vaibhav** — Modern Vidya Niketan Sr. Sec. School (MVN-17), Sector-17, Faridabad, Haryana
