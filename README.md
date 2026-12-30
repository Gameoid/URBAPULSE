# URBAPULSE — Smart City Heat & Air-Quality Safety System

**"Don't just take the fastest route, take the healthiest one!"**

**URBAPULSE** is a solar-powered street upgrade kit connected to **Better Maps**, a health-first navigation website. Built at **Modern Vidya Niketan Sr. Sec. School (MVN-17), Sector-17, Faridabad**, it helps everyday pedestrians—whether they have a smartphone or not—avoid dangerously hot and polluted streets.

**Live Website:** https://gameoid.github.io/URBAPULSE/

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
- **Live Weather, Air & Hazard Station (ESP32):** Measures real-time temperature, humidity (**DHT11**), smoke/gas (**MQ-135**), **waterlogging / flood level** (Water Level Sensor), and **earthquake tremors** (**MPU-6050**) tucked under the solar roof (Stevenson Screen style). Shows live air/heat status on 16×2 LCDs plus quake/flood alerts on **1.3" Blue SH1106 OLEDs**, drives 2× ultrasonic mist makers via relay, and streams live data over Wi-Fi to Blynk Cloud (`V0`, `V2`, `V4`, `V5`, `V6`).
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
- **Board #1 (ESP32 — Wi-Fi Telemetry & Safety):** `sketch_may5a.ino` — DHT11 (`GPIO 27`), MQ-135 (`GPIO 32`), Water Level / Flood Sensor (`GPIO 34`), MPU-6050 Quake Sensor (`I2C 0x68`), 2× 1.3" SH1106 OLEDs (`0x3C`, `Wire` 21/22 & `Wire1` 18/19), Screen-1 LCD (`0x27`), Buzzer (`GPIO 25`), 2× Ultrasonic Mist Makers Relay (`GPIO 26`). Live Blynk pins: `V0` (Temp), `V2` (Urban AQI), `V4` (Green AQI), `V5` (Flood %), `V6` (Quake `0`/`1`).
- **Board #2 (Arduino Nano — Street Signals & LCD #2):** `sketch_may7a.ino` — 3-road PWM LEDs (`D3/D5`, `D6/D9`, `D10/D11`), Green Corridor 16×2 LCD #2 (`A4/A5`).

---

## Team
- **Aditya Prakash & Vaibhav** — Modern Vidya Niketan Sr. Sec. School (MVN-17), Sector-17, Faridabad, Haryana
