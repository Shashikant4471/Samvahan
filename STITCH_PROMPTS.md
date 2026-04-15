# Google Stitch Prompts

Copy and paste these exact prompts into **[Google Stitch](https://stitch.withgoogle.com)** to generate the React or HTML screens for your mobile app. 

*You can tell Stitch: "Build a React Native / React Web mobile app using Tailwind CSS."*

---

## Screen 1: Home / Location Picker (Uber Style)
**Copy this to Stitch:**
> Create a mobile app home screen for a "Micro-Commute" app, styled exactly like the Uber or Rapido location picker. Use a dark mode theme with glassmorphism effects.
> 
> The background should be a full-screen map (you can use a placeholder image).
> Overlay a floating card at the top. Inside the card:
> 1. A vertical dotted line connecting a green dot (origin) to a red dot (destination).
> 2. Two text input fields next to the dots. First says "Pickup location", second says "Where to?". They should look clean with no heavy borders.
> 3. A "Swap" icon button on the right side.
> 
> Below the inputs, add two pill-shaped dropdowns: "Time of Day" (Peak/Off-Peak) and "Bus Crowd Level" (Low/Medium/High).
> 
> At the very bottom of the screen, place a large, bold, sticky button that says "Evaluate Commute". It should be an emerald green color.
> 
> When the user types in the input fields, I will connect this to my backend API at `GET /api/geocode?q=query` to get location suggestions.

---

## Screen 2: Evaluation Results
**Copy this to Stitch:**
> Create a mobile app results screen that compares transport modes. Dark mode theme.
> 
> At the top, show a small summary badge: "3.5 km • Peak Time • High Crowd".
> Below this, show a large "Recommended" card highlighted in gold/yellow for the fastest option. 
> 
> Then, create a grid of 4 cards for: Walk (🚶), Bike (🚲), Auto (🚗), and Bus (🚌).
> Each card should display the total travel time prominently (e.g., "42 min").
> Inside each card, show a breakdown with tiny labels:
> - Travel Time: X min
> - Waiting: Y min
> 
> Color code the cards based on speed: the fastest mode should have a slight green glow, medium is neutral, slowest is reddish. 
> 
> At the bottom, add two buttons: "Save Trip" (outline) and "New Route" (solid).
> I will populate this screen using JSON data from my backend API at `POST /api/evaluate`.

---

## Screen 3: Trip History List
**Copy this to Stitch:**
> Create a mobile app "Trip History" screen. Dark mode.
> 
> Add a screen title "Saved Commutes". 
> Create a scrollable list of route cards. Each card represents a past trip.
> 
> A Trip Card should have:
> 1. The Route: "Home → MG Road" in bold text.
> 2. Distance: "3.5 km" in a small grey pill.
> 3. Date: "Oct 24, 2026" aligned to the right.
> 4. To the left of the route, show a circular icon showing the transport mode they took (like a car 🚗 or bus 🚌 icon).
> 
> I will feed this UI using my backend `GET /api/trips` endpoint which returns an array of trips.

---

### How to use the exported code from Stitch:
1. Export the code from Stitch.
2. Put the code in your frontend project folder.
3. Update the `fetch()` calls in the Stitch code to point to `http://localhost:3001/api/...`
4. Use `API_DOCS.md` to see the exact JSON format your code will receive.
