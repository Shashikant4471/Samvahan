# Micro-Commute API Documentation

The backend runs on `http://localhost:3001` (by default) and provides the following REST endpoints.

## 1. Evaluate Commute Options
Calculate travel time, waiting time, and total time for Walk, Bike, Auto, and Bus.

- **Endpoint:** `POST /api/evaluate`
- **Body:**
```json
{
  "distance": 3.5,
  "timeOfDay": "peak",
  "crowdLevel": "high",
  "origin": { "lat": 12.9716, "lng": 77.5946 }, 
  "destination": { "lat": 12.9515, "lng": 77.6101 }
}
```
*Note: `origin` and `destination` are optional. If provided, the backend will fetch real-world traffic data for driving via OpenStreetMap OSRM.*

- **Response:**
```json
{
  "distance_km": 3.5,
  "modes": [
    {
      "mode": "walk",
      "emoji": "🚶",
      "travel_time_min": 42,
      "waiting_min": 0,
      "total_time_min": 42,
      "reliability": "High",
      "formula": "3.5 × 12 min/km"
    },
    {
      "mode": "auto",
      "emoji": "🚗",
      "travel_time_min": 21.9,
      "waiting_min": 6,
      "total_time_min": 27.9,
      "uncertainty": "High",
      "formula": "3.5 × 5 min/km × 1.25",
      "real_time_estimate": {
        "duration_min": 14,
        "distance_km": 3.8
      }
    }
  ],
  "recommended": {
    "mode": "bus",
    "reason": "Fastest total time"
  }
}
```

## 2. Geocoding (Address Search)
Search for places as the user types.

- **Endpoint:** `GET /api/geocode?q={query}`
- **Response:**
```json
[
  {
    "name": "MG Road, Bengaluru, Karnataka",
    "lat": 12.973,
    "lng": 77.607,
    "source": "osm"
  }
]
```

## 3. Reverse Geocoding
Get a readable address from map coordinates.

- **Endpoint:** `GET /api/reverse-geocode?lat={lat}&lng={lng}`
- **Response:**
```json
{
  "name": "Cubbon Park, Bengaluru",
  "source": "osm"
}
```

## 4. Trip History (Save Trip)
Save a generated commute plan to the database.

- **Endpoint:** `POST /api/trips`
- **Body:**
```json
{
  "origin_name": "Home",
  "origin_lat": 12.97,
  "origin_lng": 77.59,
  "dest_name": "Work",
  "dest_lat": 12.95,
  "dest_lng": 77.61,
  "distance_km": 3.5,
  "time_of_day": "peak",
  "crowd_level": "high",
  "recommended_mode": "auto",
  "results_json": { "status": "success" }
}
```

## 5. Trip History (Get Trips)
Fetch previously saved trips.

- **Endpoint:** `GET /api/trips?limit=10&offset=0`
- **Response:**
```json
{
  "data": [
    {
      "id": 1,
      "origin_name": "Home",
      "distance_km": 3.5,
      "recommended_mode": "auto",
      "created_at": "2026-04-15 10:30:00"
    }
  ],
  "meta": {
    "total": 1,
    "limit": 10,
    "offset": 0
  }
}
```
