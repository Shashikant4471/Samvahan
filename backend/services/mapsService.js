const fetch = require('node-fetch');

// Fallback to OSM / OSRM if Google Maps API key is not provided
const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

/**
 * Geocode: convert address to lat/lng
 */
async function geocode(query) {
    if (GOOGLE_API_KEY) {
        // Use Google Geocoding API
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${GOOGLE_API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'OK' && data.results.length > 0) {
            return data.results.map(r => ({
                name: r.formatted_address,
                lat: r.geometry.location.lat,
                lng: r.geometry.location.lng,
                source: 'google'
            }));
        }
        return [];
    } else {
        // Fallback: Nominatim (OpenStreetMap)
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`;
        const response = await fetch(url, { headers: { 'User-Agent': 'MicroCommuteApp/1.0' } });
        const data = await response.json();
        
        return data.map(r => ({
            name: r.display_name,
            lat: parseFloat(r.lat),
            lng: parseFloat(r.lon),
            source: 'osm'
        }));
    }
}

/**
 * Reverse Geocode: convert lat/lng to address
 */
async function reverseGeocode(lat, lng) {
    if (GOOGLE_API_KEY) {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'OK' && data.results.length > 0) {
            return {
                name: data.results[0].formatted_address,
                source: 'google'
            };
        }
        return { name: `${lat}, ${lng}`, source: 'google' };
    } else {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`;
        const response = await fetch(url, { headers: { 'User-Agent': 'MicroCommuteApp/1.0' } });
        const data = await response.json();
        
        if (data && data.display_name) {
            return { name: data.display_name, source: 'osm' };
        }
        return { name: `${lat}, ${lng}`, source: 'osm' };
    }
}

/**
 * Get Directions / Routing
 */
async function getDirections(originLat, originLng, destLat, destLng, mode = 'driving') {
    if (GOOGLE_API_KEY) {
        const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${originLat},${originLng}&destination=${destLat},${destLng}&mode=${mode}&key=${GOOGLE_API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'OK' && data.routes.length > 0) {
            const leg = data.routes[0].legs[0];
            return {
                distance_km: leg.distance.value / 1000,
                duration_min: Math.round(leg.duration.value / 60),
                polyline: data.routes[0].overview_polyline.points,
                source: 'google'
            };
        }
        throw new Error('No route found');
    } else {
        // Fallback: OSRM
        // mode mapping for OSRM: driving, walking, cycling
        let osrmProfile = 'car';
        if (mode === 'walking') osrmProfile = 'foot';
        if (mode === 'bicycling') osrmProfile = 'bike';
        
        const url = `http://router.project-osrm.org/route/v1/${osrmProfile}/${originLng},${originLat};${destLng},${destLat}?overview=simplified`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.code === 'Ok' && data.routes.length > 0) {
            const route = data.routes[0];
            return {
                distance_km: route.distance / 1000,
                duration_min: Math.round(route.duration / 60),
                polyline: route.geometry, // Note: OSRM geometry needs decoding like Google polyline
                source: 'osrm'
            };
        }
        throw new Error('No route found');
    }
}

module.exports = {
    geocode,
    reverseGeocode,
    getDirections
};
