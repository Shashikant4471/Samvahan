<div align="center">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=for-the-badge&logo=OpenStreetMap&logoColor=white" />
  <img src="https://img.shields.io/badge/Google_Stitch-4285F4?style=for-the-badge&logo=google&logoColor=white" />
</div>

<h1 align="center">🚇 Micro-Commute Decision System</h1>

<p align="center">
  <b>A smart, real-time backend engine for comparing urban commute modes.</b><br/>
  Designed to seamlessly integrate with AI-generated frontend UI from Google Stitch.
</p>

---

## 🚀 Overview

The **Micro-Commute Decision System** calculates the time, friction, and crowd levels for various urban transport modes (Walk, Bike, Auto/Taxi, Bus). It evaluates real-world coordinates and environmental factors to determine the absolute fastest way to get from Point A to Point B.

This repository contains:
1. **The Core Logic Engine:** Computes travel delays, traffic multipliers, and waiting times.
2. **The API Backend:** A robust Express.js REST API providing geocoding, directions, and trip history.
3. **The Web Frontend:** A beautiful, responsive glassmorphism web client with an interactive Leaflet map.
4. **Google Stitch Prompts:** Pre-written AI prompts (in `STITCH_PROMPTS.md`) to perfectly generate a mobile-native React UI for this backend.

## ✨ Features

- **📍 Map Integrations**: Built-in support for OpenStreetMap/Nominatim (Free, Zero-Setup) and OSRM for accurate directions. 
- **📈 Dynamic Algorithms**: Adjusts travel time based on peak hours and bus crowd levels.
- **⚡ AI-UI Ready**: Fully pre-configured JSON structural responses ready to be consumed by UIs created via Google Stitch or v0.
- **💾 Trip History**: A portable, zero-setup local JSON database saves all calculated routes.
- **🛡️ Secure Backend**: Built-in CORS, Rate Limiting, and Helmet headers.

## 📦 Directory Structure

```text
├── backend/
│   ├── db/                 # Local JSON database engine
│   ├── routes/             # REST endpoints (trips, evaluate, geocode)
│   ├── services/           # Commute logic & external Map APIs
│   └── server.js           # Express App Entrypoint
├── index.html              # Vanilla Web App UI (Fallback)
├── style.css               # Advanced CSS styling & animations
├── script.js               # Web App interaction logic (Leaflet.js)
├── STITCH_PROMPTS.md       # AI Prompts to build a Mobile App
└── API_DOCS.md             # Standardized REST endpoint definitions
```

## 🛠️ Quick Start

### 1. Run the Backend
You just need Node.js installed.
```bash
cd backend
npm install
npm run start
```
*The server will boot on `http://localhost:3001`.*

### 2. View the Web App
Simply open `index.html` in your browser, or if the server is running, go to:
- 👉 **[http://localhost:3001](http://localhost:3001)**

### 3. Build the Mobile App (Google Stitch)
Want this as a native mobile app? 
Open `STITCH_PROMPTS.md`, copy the prompts into **Google Stitch**, generate the React UI, and hook it up to your running API!

## 🔗 Core APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/evaluate` | Calculate commute options with distances & coordinates |
| `GET` | `/api/geocode` | Search for a location (Forward geocoding) |
| `GET` | `/api/directions` | Real-world map directions |
| `GET` | `/api/trips` | Fetch saved trips from the database |

*See `API_DOCS.md` for full request/response schemas.*

## 💡 Insights & Logic

The commute engine evaluates routes based on robust urban transport calculations:
- **Walking:** Baseline of `12 min/km`. Zero friction.
- **Biking:** Baseline of `6 min/km`. Amplified slightly during peak hours.
- **Auto (Cab/Taxi):** Baseline `5 min/km`. Severely impacted (`1.25x` modifier) during peak traffic. Variable waiting times (3-6 mins).
- **Bus:** Baseline `4 min/km`. Heavily impacted by Crowd Levels ('Usability Metric') and fixed bus-stop waiting times.

---
<p align="center"><i>Built for the Future of Urban Mobility 🏙️</i></p>
