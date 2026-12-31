# URBAPULSE — Smart City Heat, Air-Quality & Hazard Safety System

**"Don't just take the fastest route, take the healthiest one!"**

**URBAPULSE** is a solar-powered street upgrade kit connected to **Better Maps**, a health-first navigation website. Built at **Modern Vidya Niketan Sr. Sec. School (MVN-17), Sector-17, Faridabad**, it helps everyday pedestrians—whether they have a smartphone or not—avoid dangerously hot, polluted, flooded, or unsafe streets.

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
- **Live Weather, Air & Hazard Station (ESP32):** Measures real-time temperature, humidity (**DHT11**), smoke/gas (**MQ-135**), **waterlogging / flood level** (Water Level Sensor), and **earthquake tremors** (**MPU-6050**) tucked under the solar roof (Stevenson Screen style). Shows live air/heat status on 16×2 LCDs plus quake/flood alerts on **1.3" Blue SH1106 OLEDs**, drives **2× ultrasonic mist makers** via relay, and streams live data over Wi-Fi to Blynk Cloud (`V0`, `V2`, `V4`, `V5`, `V6`).
- **Smart Road Lights & Cooling (Arduino Nano):**
  - **Blue & Red Road LEDs:** Three corridors (**Main Road, School Road, Hut Road**) glow **Blue** when safe and turn **Red** during heatwaves, guiding walkers onto the cool Blue lane.
  - **Public Guide Screen (Screen-2) & Buzzer:** Displays simple directions and sounds an alert buzzer during peak heat or hazards.
  - **Water-Smart Misters:** Automatically sprays a fine cooling mist along the bus-stand corridor during peak midday heat (and turns off afterward so no water is wasted).

### 3. Better Maps, Accounts & Cloud Web Portal
Our website (with separate **Desktop** and **APK Mobile** pages) turns live street sensor data into tools anyone can use from anywhere:
- **Accounts, Profile & Working Settings (`js/auth.js`):** Mandatory Sign-In Gate (**Google**, **Email/Password**, and **Guest** mode) across active desktop & mobile pages (`showcase.html` remains public). **Profile → Settings** includes live **°C ↔ °F** temperature conversion across the whole site, **English / हिन्दी** full-page Google Translate, default map layer, alerts toggle, and **Reduce Animations** mode.
- **`maps.html` / `mobile-maps.html` (Better Maps):** Dark-mode-default navigation scoring routes by **Distance + Temperature + AQI** instead of distance alone—cutting heat exposure by **6°C** and air pollution by **43.6%**. Includes Send to Phone (Firebase `sendToPhone`, QR code, WhatsApp, Email).
- **`status.html` / `mobile-status.html` (Cross-Network Live Telemetry):** Syncs live **Blynk** sensor readings into **Firebase Realtime Database** (`/telemetry/latest` & `/telemetry/history`) with live charts, a **`LIVE` / `STALE` / `OFFLINE` sensor heartbeat failsafe badge**, and global `°C`/`°F` display.
- **`model.html` / `mobile-model.html` (3D Blueprint & Tinkercad Twin):** Interactive Three.js 3D model of our redesigned Sector-17 prototype featuring Main-Road bus stands, Central Park solar array, dual 16×2 LCD + 1.3" SH1106 OLED bays, 2× ultrasonic mist makers, NTAG213 NFC tag, exploded view, and **Quake (`V6`) / Flood (`V5`)** live Blynk simulation.
- **`complain.html` / `mobile-complain.html` (Citizen Portal):** Lets citizens report broken water misters or garbage burning directly to the Municipal Corporation with **live camera capture or photo upload** (`<= 150 KB`).
- **`admin.html` / `mobile-admin.html` (Admin Vault & Stats):** PIN-protected dashboard on **both Desktop & Mobile** with **Active Tickets**, **Resolved History** (photos stripped on archive for privacy, selectable rows, **PDF + Excel `.xlsx`** export), and a full **Stats** tab (Users, Tickets, Resolution Rate, Sensor Readings, Live Node Snapshot, Breakdown charts & Registered Users table).
- **`showcase.html`, `about.html` / `mobile-about.html` & `index.html` / `mobile-index.html`:** Public exhibition showcase, hardware documentation, and 6-card dark blueprint UI with spotlight tour (auto-starts cleanly after sign-in).

---

## Who Uses It?
- **Customer:** Government / Municipal Corporations (can bolt this kit onto existing city bus stands for just a few hundred rupees per stop).
- **Real Users:** Everyday citizens—schoolchildren, senior citizens, street vendors, and daily commuters.

---

## Hardware Quick Reference
- **Board #1 (ESP32 — Wi-Fi Telemetry & Safety):** `sketch_may5a.ino` — DHT11 (`GPIO 27`), MQ-135 Urban (`GPIO 32`), optional MQ-135 Green (`GPIO 33`), Water Level / Flood Sensor (`GPIO 34`, alert `≥ 36%`), MPU-6050 Quake Sensor (dedicated Software I2C `GPIO 13/14`, `0x68/0x69`, threshold `0.22g`), LCD #1 (`0x27/0x3F`) + OLED #1 (`0x3C`) on `Wire` (`GPIO 21/22`), OLED #2 (`0x3C`) on `Wire1` (`GPIO 16/17`), Buzzer (`GPIO 25`), 5V Relay for 2× Ultrasonic Mist Makers / Carbon Fan (`GPIO 26`). Live Blynk pins: `v0` (Temp), `v1` (Humidity), `v2` (Urban AQI), `v4` (Green AQI), `v5` (Flood %), `v6` (Quake `0`/`1`).
- **Board #2 (Arduino Nano — Street Signals & LCD #2):** `sketch_may7a.ino` — 3-road PWM LEDs (`D3/D5`, `D6/D9`, `D10/D11`), Green Corridor 16×2 LCD #2 (`A4/A5`).

---

## Firebase Realtime Database Paths
`users` • `reports` • `resolved_reports` • `telemetry` (`latest`, `history`) • `sendToPhone`

---

## Team
- **Aditya Prakash & Vaibhav** — Modern Vidya Niketan Sr. Sec. School (MVN-17), Sector-17, Faridabad, Haryana