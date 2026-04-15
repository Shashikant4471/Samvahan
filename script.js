/* ============================================
   MICRO-COMMUTE DECISION SYSTEM — ENGINE v2
   Uber/Ola/Rapido style location picker
   ============================================ */

// ---- State ----
const state = {
    distance: 3,
    timeOfDay: 'peak',
    crowdLevel: 'medium'
};

// ---- DOM Refs ----
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const distanceSlider = $('#distance');
const distanceValue = $('#distance-value');
const inputPanel = $('#input-panel');
const modesPanel = $('#modes-panel');
const modesGrid = $('#modes-grid');
const resultsPanel = $('#results-panel');
const resultsGrid = $('#results-grid');
const resultsSummary = $('#results-summary');
const recommendationBox = $('#recommendation-box');
const btnGenerate = $('#btn-generate');
const btnEvaluate = $('#btn-evaluate');
const btnReset = $('#btn-reset');
const stepTracker = $('#step-tracker');

// ---- Background Canvas Particles ----
(function initCanvas() {
    const canvas = $('#bg-canvas');
    const ctx = canvas.getContext('2d');
    let particles = [];
    const PARTICLE_COUNT = 50;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function createParticle() {
        return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3,
            r: Math.random() * 2 + 0.5,
            alpha: Math.random() * 0.3 + 0.05,
            color: ['#6366f1', '#a855f7', '#22d3ee', '#34d399'][Math.floor(Math.random() * 4)]
        };
    }

    function init() {
        resize();
        particles = Array.from({ length: PARTICLE_COUNT }, createParticle);
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 150) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(99, 102, 241, ${0.06 * (1 - dist / 150)})`;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }

        particles.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.alpha;
            ctx.fill();
            ctx.globalAlpha = 1;

            p.x += p.vx;
            p.y += p.vy;

            if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
            if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        });

        requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    init();
    draw();
})();


// ==================================================
//  UBER-STYLE LOCATION PICKER
// ==================================================

const inputOrigin = $('#input-origin');
const inputDest = $('#input-dest');
const clearOrigin = $('#clear-origin');
const clearDest = $('#clear-dest');
const btnSwap = $('#btn-swap');
const btnMapReset = $('#btn-map-reset');
const searchDistance = $('#search-distance');
const distText = $('#dist-text');
const suggestionsDropdown = $('#suggestions-dropdown');
const suggestionsList = $('#suggestions-list');
const quickActions = $('#quick-actions');
const qaMyLocation = $('#qa-my-location');
const qaMapPick = $('#qa-map-pick');
const centerPin = $('#center-pin');
const btnConfirmPickup = $('#btn-confirm-pickup');
const btnConfirmDest = $('#btn-confirm-dest');
const fabMyLocation = $('#fab-my-location');

let map, originMarker, destMarker, routeLine;
let originLatLng = null, destLatLng = null;
let originName = '', destName = '';
let activeInput = null; // 'origin' or 'dest'
let mapPickMode = false; // true when user is picking on map
let mapPickTarget = null; // 'origin' or 'dest'
let searchTimeout = null;
let userLocation = null;

// ---- Initialize Map ----
function initMap() {
    map = L.map('map', {
        center: [12.9716, 77.5946],
        zoom: 14,
        zoomControl: true,
        attributionControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19
    }).addTo(map);

    // Try to get user's location
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                map.setView([userLocation.lat, userLocation.lng], 15);
            },
            () => {},
            { timeout: 5000 }
        );
    }

    // Map click handler (for map pick mode)
    map.on('click', onMapClick);

    // Map move handler (for center pin bounce)
    map.on('movestart', () => {
        if (mapPickMode) centerPin.classList.add('bounce');
    });
    map.on('moveend', () => {
        if (mapPickMode) {
            centerPin.classList.remove('bounce');
            // update reverse geocode for center
            const center = map.getCenter();
            reverseGeocode(center, (name) => {
                if (mapPickTarget === 'origin') {
                    inputOrigin.value = name;
                } else {
                    inputDest.value = name;
                }
            });
        }
    });
}

function createPulseIcon(type) {
    return L.divIcon({
        className: '',
        html: `<div class="pulse-marker ${type}"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
    });
}

// ---- Map Click (direct click to set point) ----
function onMapClick(e) {
    if (!mapPickMode) {
        // If no input is focused, default behavior: set origin first, then dest
        if (!originLatLng) {
            setOriginFromLatLng(e.latlng);
        } else if (!destLatLng) {
            setDestFromLatLng(e.latlng);
        }
    }
}

function setOriginFromLatLng(latlng) {
    originLatLng = latlng;
    if (originMarker) map.removeLayer(originMarker);
    originMarker = L.marker(latlng, { icon: createPulseIcon('origin') }).addTo(map);
    reverseGeocode(latlng, (name) => {
        originName = name;
        inputOrigin.value = name;
        updateFieldState(inputOrigin);
    });
    checkRouteComplete();
}

function setDestFromLatLng(latlng) {
    destLatLng = latlng;
    if (destMarker) map.removeLayer(destMarker);
    destMarker = L.marker(latlng, { icon: createPulseIcon('dest') }).addTo(map);
    reverseGeocode(latlng, (name) => {
        destName = name;
        inputDest.value = name;
        updateFieldState(inputDest);
    });
    checkRouteComplete();
}

function checkRouteComplete() {
    if (originLatLng && destLatLng) {
        drawRoute();
        const distKm = haversineDistance(originLatLng, destLatLng);
        showDistance(distKm);
        hideSuggestions();
        quickActions.style.display = 'none';
    }
}

function drawRoute() {
    if (routeLine) map.removeLayer(routeLine);
    routeLine = L.polyline([originLatLng, destLatLng], {
        color: '#6366f1',
        weight: 3,
        opacity: 0.8,
        dashArray: '10, 8'
    }).addTo(map);
    const bounds = L.latLngBounds([originLatLng, destLatLng]);
    map.fitBounds(bounds, { padding: [60, 60] });
}

function showDistance(distKm) {
    const clamped = Math.max(0.5, Math.min(10, Math.round(distKm * 2) / 2));
    state.distance = clamped;
    distanceSlider.value = clamped;
    distanceValue.textContent = clamped.toFixed(1);

    distText.textContent = distKm.toFixed(2) + ' km';
    searchDistance.style.display = 'flex';

    // Exit map pick mode
    exitMapPickMode();
}

function haversineDistance(p1, p2) {
    const R = 6371;
    const dLat = (p2.lat - p1.lat) * Math.PI / 180;
    const dLon = (p2.lng - p1.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
              Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// ---- Reverse Geocode ----
function reverseGeocode(latlng, callback) {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}&zoom=17&addressdetails=1`;
    fetch(url)
        .then(r => r.json())
        .then(data => {
            if (data && data.display_name) {
                const parts = data.display_name.split(',');
                const short = parts.slice(0, 2).join(',').trim();
                callback(short);
            } else {
                callback(`${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`);
            }
        })
        .catch(() => callback(`${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`));
}

// ---- Forward Geocode (Search) ----
function searchPlaces(query, callback) {
    if (query.length < 2) { callback([]); return; }
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`;
    fetch(url)
        .then(r => r.json())
        .then(data => callback(data || []))
        .catch(() => callback([]));
}

// ---- Search Input Handlers ----
function handleSearchInput(input, target) {
    const query = input.value.trim();
    updateFieldState(input);

    if (searchTimeout) clearTimeout(searchTimeout);

    if (query.length < 2) {
        hideSuggestions();
        quickActions.style.display = 'flex';
        return;
    }

    quickActions.style.display = 'none';
    activeInput = target;

    searchTimeout = setTimeout(() => {
        searchPlaces(query, (results) => {
            if (results.length === 0) {
                hideSuggestions();
                return;
            }
            showSuggestions(results, target);
        });
    }, 350);
}

function showSuggestions(results, target) {
    suggestionsList.innerHTML = results.map((r, i) => {
        const parts = r.display_name.split(',');
        const name = parts[0].trim();
        const address = parts.slice(1, 3).join(',').trim();
        return `
            <div class="suggestion-item" data-index="${i}" data-lat="${r.lat}" data-lon="${r.lon}" data-name="${name}" data-address="${r.display_name}" data-target="${target}">
                <div class="suggestion-icon">📍</div>
                <div class="suggestion-info">
                    <div class="suggestion-name">${name}</div>
                    <div class="suggestion-address">${address}</div>
                </div>
            </div>
        `;
    }).join('');

    suggestionsDropdown.style.display = 'block';

    // Bind click handlers
    suggestionsList.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', () => {
            const lat = parseFloat(item.dataset.lat);
            const lon = parseFloat(item.dataset.lon);
            const name = item.dataset.name;
            const latlng = L.latLng(lat, lon);

            if (item.dataset.target === 'origin') {
                inputOrigin.value = name;
                setOriginFromLatLng(latlng);
                inputOrigin.value = name; // keep clean name
                originName = name;
            } else {
                inputDest.value = name;
                setDestFromLatLng(latlng);
                inputDest.value = name;
                destName = name;
            }

            hideSuggestions();
            map.setView(latlng, 15);
        });
    });
}

function hideSuggestions() {
    suggestionsDropdown.style.display = 'none';
}

function updateFieldState(input) {
    const parent = input.closest('.search-field');
    if (input.value.trim().length > 0) {
        parent.classList.add('has-value');
    } else {
        parent.classList.remove('has-value');
    }
}

// ---- Input Event Listeners ----
inputOrigin.addEventListener('input', () => handleSearchInput(inputOrigin, 'origin'));
inputDest.addEventListener('input', () => handleSearchInput(inputDest, 'dest'));

inputOrigin.addEventListener('focus', () => {
    activeInput = 'origin';
    if (inputOrigin.value.trim().length < 2) {
        quickActions.style.display = 'flex';
        hideSuggestions();
    }
});

inputDest.addEventListener('focus', () => {
    activeInput = 'dest';
    if (inputDest.value.trim().length < 2) {
        quickActions.style.display = 'flex';
        hideSuggestions();
    }
});

// Clear buttons
clearOrigin.addEventListener('click', () => {
    inputOrigin.value = '';
    originName = '';
    if (originMarker) { map.removeLayer(originMarker); originMarker = null; }
    originLatLng = null;
    updateFieldState(inputOrigin);
    clearRoute();
    inputOrigin.focus();
});

clearDest.addEventListener('click', () => {
    inputDest.value = '';
    destName = '';
    if (destMarker) { map.removeLayer(destMarker); destMarker = null; }
    destLatLng = null;
    updateFieldState(inputDest);
    clearRoute();
    inputDest.focus();
});

// Swap button
btnSwap.addEventListener('click', () => {
    // Swap names
    [originName, destName] = [destName, originName];
    [inputOrigin.value, inputDest.value] = [inputDest.value, inputOrigin.value];

    // Swap coordinates
    [originLatLng, destLatLng] = [destLatLng, originLatLng];

    // Swap markers
    if (originMarker) map.removeLayer(originMarker);
    if (destMarker) map.removeLayer(destMarker);
    originMarker = null;
    destMarker = null;

    if (originLatLng) {
        originMarker = L.marker(originLatLng, { icon: createPulseIcon('origin') }).addTo(map);
    }
    if (destLatLng) {
        destMarker = L.marker(destLatLng, { icon: createPulseIcon('dest') }).addTo(map);
    }

    updateFieldState(inputOrigin);
    updateFieldState(inputDest);

    if (originLatLng && destLatLng) {
        drawRoute();
    }
});

// Reset
btnMapReset.addEventListener('click', resetAll);

function clearRoute() {
    if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
    searchDistance.style.display = 'none';
    quickActions.style.display = 'flex';
}

function resetAll() {
    if (originMarker) { map.removeLayer(originMarker); originMarker = null; }
    if (destMarker) { map.removeLayer(destMarker); destMarker = null; }
    if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
    originLatLng = null;
    destLatLng = null;
    originName = '';
    destName = '';
    inputOrigin.value = '';
    inputDest.value = '';
    updateFieldState(inputOrigin);
    updateFieldState(inputDest);
    searchDistance.style.display = 'none';
    quickActions.style.display = 'flex';
    hideSuggestions();
    exitMapPickMode();
}

// ---- Quick Actions ----
qaMyLocation.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const latlng = L.latLng(pos.coords.latitude, pos.coords.longitude);
                userLocation = { lat: latlng.lat, lng: latlng.lng };
                map.setView(latlng, 15);

                if (activeInput === 'dest') {
                    inputDest.value = 'Current Location';
                    setDestFromLatLng(latlng);
                    destName = 'Current Location';
                } else {
                    inputOrigin.value = 'Current Location';
                    setOriginFromLatLng(latlng);
                    originName = 'Current Location';
                }
            },
            () => alert('Unable to get your location. Please allow location access.'),
            { timeout: 8000 }
        );
    }
});

qaMapPick.addEventListener('click', () => {
    enterMapPickMode(activeInput || 'origin');
});

// ---- Map Pick Mode ----
function enterMapPickMode(target) {
    mapPickMode = true;
    mapPickTarget = target;
    centerPin.style.display = 'flex';
    hideSuggestions();
    quickActions.style.display = 'none';

    if (target === 'origin') {
        btnConfirmPickup.style.display = 'block';
        btnConfirmDest.style.display = 'none';
    } else {
        btnConfirmPickup.style.display = 'none';
        btnConfirmDest.style.display = 'block';
    }

    // Trigger initial reverse geocode
    const center = map.getCenter();
    reverseGeocode(center, (name) => {
        if (target === 'origin') {
            inputOrigin.value = name;
        } else {
            inputDest.value = name;
        }
    });
}

function exitMapPickMode() {
    mapPickMode = false;
    mapPickTarget = null;
    centerPin.style.display = 'none';
    btnConfirmPickup.style.display = 'none';
    btnConfirmDest.style.display = 'none';
}

btnConfirmPickup.addEventListener('click', () => {
    const center = map.getCenter();
    setOriginFromLatLng(center);
    originName = inputOrigin.value;
    exitMapPickMode();

    // If dest is empty, prompt for it
    if (!destLatLng) {
        inputDest.focus();
    }
});

btnConfirmDest.addEventListener('click', () => {
    const center = map.getCenter();
    setDestFromLatLng(center);
    destName = inputDest.value;
    exitMapPickMode();
});

// FAB My Location
fabMyLocation.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const latlng = L.latLng(pos.coords.latitude, pos.coords.longitude);
                map.setView(latlng, 15);
            },
            () => {},
            { timeout: 5000 }
        );
    }
});

// Initialize map
initMap();

// Hide center pin initially
centerPin.style.display = 'none';


// ==================================================
//  ORIGINAL COMMUTE ENGINE
// ==================================================

// Distance slider (manual override)
distanceSlider.addEventListener('input', (e) => {
    state.distance = parseFloat(e.target.value);
    distanceValue.textContent = state.distance.toFixed(1);
});

// Time of Day toggle
$$('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        $$('.toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.timeOfDay = btn.dataset.value;
    });
});

// Crowd Level selector
$$('.crowd-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        $$('.crowd-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.crowdLevel = btn.dataset.value;
    });
});

// Step 1 → Step 2: Generate Transport Modes
btnGenerate.addEventListener('click', () => {
    updateStepTracker(2);
    modesPanel.style.display = 'block';
    modesPanel.style.animation = 'none';
    modesPanel.offsetHeight;
    modesPanel.style.animation = 'panelEnter 0.6s var(--ease-out) both';
    renderModeCards();
    modesPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// Step 2 → Step 3: Evaluate & Output
btnEvaluate.addEventListener('click', () => {
    updateStepTracker(3);
    resultsPanel.style.display = 'block';
    resultsPanel.style.animation = 'none';
    resultsPanel.offsetHeight;
    resultsPanel.style.animation = 'panelEnter 0.6s var(--ease-out) both';
    renderResults();
    resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// Reset
btnReset.addEventListener('click', () => {
    modesPanel.style.display = 'none';
    resultsPanel.style.display = 'none';
    resetAll();
    updateStepTracker(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ---- Step Tracker ----
function updateStepTracker(activeStep) {
    const steps = $$('.step-tracker .step');
    const lines = $$('.step-tracker .step-line');

    steps.forEach((step, i) => {
        const num = i + 1;
        step.classList.remove('active', 'completed');
        if (num === activeStep) step.classList.add('active');
        if (num < activeStep) step.classList.add('completed');
    });

    lines.forEach((line, i) => {
        line.classList.toggle('active', i < activeStep - 1);
    });
}

// ---- Render Mode Cards (Step 2) ----
function renderModeCards() {
    const modes = [
        { key: 'walk', emoji: '🚶', name: 'Walk',  sub: 'Zero emissions' },
        { key: 'bike', emoji: '🚲', name: 'Bike',  sub: 'Active transport' },
        { key: 'auto', emoji: '🚗', name: 'Auto',  sub: 'Ride-hail / taxi' },
        { key: 'bus',  emoji: '🚌', name: 'Bus',   sub: 'Public transit' }
    ];

    modesGrid.innerHTML = modes.map(m => `
        <div class="mode-card ${m.key}" id="mode-card-${m.key}">
            <div class="mode-header">
                <span class="mode-emoji">${m.emoji}</span>
                <div>
                    <div class="mode-name">${m.name}</div>
                    <div class="mode-subtitle">${m.sub}</div>
                </div>
            </div>
            <span class="mode-emoji-bg">${m.emoji}</span>
        </div>
    `).join('');
}

// ---- Compute Values (Step 3) ----
function computeTransportData() {
    const d = state.distance;
    const crowd = state.crowdLevel;
    const peak = state.timeOfDay === 'peak';
    const peakMul = peak ? 1.25 : 1;

    const walkTime = d * 12;
    const walkTotal = walkTime;

    const bikeTime = d * 6 * (peak ? 1.1 : 1);
    const bikeTotal = bikeTime;

    const autoTime = d * 5 * peakMul;
    const autoWaitMin = 3, autoWaitMax = 6;
    const autoWait = peak ? autoWaitMax : Math.round((autoWaitMin + autoWaitMax) / 2);
    const autoTotal = autoTime + autoWait;

    const busTime = d * 4 * peakMul;
    const busWait = 4;
    const busUsability = crowd === 'high' ? 'Low' : crowd === 'medium' ? 'Medium' : 'High';
    const busTotal = busTime + busWait;

    return [
        {
            key: 'walk', emoji: '🚶', name: 'Walk',
            totalTime: walkTotal.toFixed(1),
            metrics: [
                { label: 'Travel Time', value: `${walkTime.toFixed(1)} min` },
                { label: 'Waiting Time', value: '0 min' },
                { label: 'Reliability', value: 'High', tag: 'high' },
                { label: 'Formula', value: `${d} × 12 min/km` }
            ]
        },
        {
            key: 'bike', emoji: '🚲', name: 'Bike',
            totalTime: bikeTotal.toFixed(1),
            metrics: [
                { label: 'Travel Time', value: `${bikeTime.toFixed(1)} min` },
                { label: 'Waiting Time', value: '0 min' },
                { label: 'Friction', value: 'Medium', tag: 'medium' },
                { label: 'Formula', value: `${d} × 6 min/km${peak ? ' × 1.1' : ''}` }
            ]
        },
        {
            key: 'auto', emoji: '🚗', name: 'Auto',
            totalTime: autoTotal.toFixed(1),
            metrics: [
                { label: 'Travel Time', value: `${autoTime.toFixed(1)} min` },
                { label: 'Waiting Time', value: `${autoWait} min (${autoWaitMin}–${autoWaitMax})` },
                { label: 'Uncertainty', value: 'High', tag: 'low' },
                { label: 'Formula', value: `${d} × 5 min/km${peak ? ' × 1.25' : ''}` }
            ]
        },
        {
            key: 'bus', emoji: '🚌', name: 'Bus',
            totalTime: busTotal.toFixed(1),
            metrics: [
                { label: 'Travel Time', value: `${busTime.toFixed(1)} min` },
                { label: 'Waiting Time', value: `${busWait} min` },
                { label: 'Usability', value: busUsability, tag: busUsability.toLowerCase() },
                { label: 'Formula', value: `${d} × 4 min/km${peak ? ' × 1.25' : ''}` }
            ]
        }
    ];
}

// ---- Render Results (Step 3) ----
function renderResults() {
    const data = computeTransportData();

    // Route info for summary
    const routeInfo = (originName && destName)
        ? `<div class="summary-badge"><span class="badge-dot" style="background:var(--accent-cyan)"></span> ${originName} → ${destName}</div>`
        : '';

    resultsSummary.innerHTML = `
        ${routeInfo}
        <div class="summary-badge"><span class="badge-dot"></span> Distance: ${state.distance} km</div>
        <div class="summary-badge"><span class="badge-dot" style="background:var(--accent-amber)"></span> Time: ${state.timeOfDay === 'peak' ? 'Peak Hours' : 'Off-Peak'}</div>
        <div class="summary-badge"><span class="badge-dot" style="background:var(--accent-rose)"></span> Crowd: ${capitalize(state.crowdLevel)}</div>
        <div class="summary-badge"><span class="badge-dot" style="background:var(--accent-emerald)"></span> Modes: 4</div>
    `;

    resultsGrid.innerHTML = data.map(mode => `
        <div class="result-card ${mode.key}" id="result-${mode.key}">
            <div class="result-card-header">
                <div class="mode-info">
                    <span class="emoji">${mode.emoji}</span>
                    <span class="name">${mode.name}</span>
                </div>
                <span class="total-time-badge">${mode.totalTime} min total</span>
            </div>
            <div class="result-card-body">
                ${mode.metrics.map(m => `
                    <div class="metric">
                        <span class="metric-label">${m.label}</span>
                        ${m.tag
                            ? `<span class="metric-tag tag-${m.tag}">${m.value}</span>`
                            : `<span class="metric-value">${m.value}</span>`
                        }
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');

    const fastest = data.reduce((a, b) => parseFloat(a.totalTime) <= parseFloat(b.totalTime) ? a : b);
    recommendationBox.innerHTML = `
        <div class="rec-label">⚡ Fastest Option</div>
        <div class="rec-mode">${fastest.emoji} ${fastest.name}</div>
        <div class="rec-reason">Estimated total time: ${fastest.totalTime} minutes for ${state.distance} km</div>
    `;
}

// ---- Helpers ----
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
