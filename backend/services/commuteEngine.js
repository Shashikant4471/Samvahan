function computeTransportData(distance, timeOfDay, crowdLevel) {
    const d = parseFloat(distance);
    const peak = timeOfDay === 'peak';
    const peakMul = peak ? 1.25 : 1;

    // Walk
    const walkTime = d * 12;
    const walkTotal = walkTime;

    // Bike
    const bikeTime = d * 6 * (peak ? 1.1 : 1);
    const bikeTotal = bikeTime;

    // Auto
    const autoTime = d * 5 * peakMul;
    const autoWaitMin = 3;
    const autoWaitMax = 6;
    const autoWait = peak ? autoWaitMax : Math.round((autoWaitMin + autoWaitMax) / 2);
    const autoTotal = autoTime + autoWait;

    // Bus
    const busTime = d * 4 * peakMul;
    const busWait = 4;
    const busUsability = crowdLevel === 'high' ? 'Low' : crowdLevel === 'medium' ? 'Medium' : 'High';
    const busTotal = busTime + busWait;

    const modes = [
        {
            mode: 'walk',
            emoji: '🚶',
            travel_time_min: Number(walkTime.toFixed(1)),
            waiting_min: 0,
            total_time_min: Number(walkTotal.toFixed(1)),
            reliability: 'High',
            formula: `${d} × 12 min/km`
        },
        {
            mode: 'bike',
            emoji: '🚲',
            travel_time_min: Number(bikeTime.toFixed(1)),
            waiting_min: 0,
            total_time_min: Number(bikeTotal.toFixed(1)),
            friction: 'Medium',
            formula: `${d} × 6 min/km${peak ? ' × 1.1' : ''}`
        },
        {
            mode: 'auto',
            emoji: '🚗',
            travel_time_min: Number(autoTime.toFixed(1)),
            waiting_min: autoWait,
            total_time_min: Number(autoTotal.toFixed(1)),
            uncertainty: 'High',
            formula: `${d} × 5 min/km${peak ? ' × 1.25' : ''}`
        },
        {
            mode: 'bus',
            emoji: '🚌',
            travel_time_min: Number(busTime.toFixed(1)),
            waiting_min: busWait,
            total_time_min: Number(busTotal.toFixed(1)),
            usability: busUsability,
            formula: `${d} × 4 min/km${peak ? ' × 1.25' : ''}`
        }
    ];

    // Find fastest mode
    const fastest = modes.reduce((a, b) => a.total_time_min <= b.total_time_min ? a : b);
    
    return {
        distance_km: d,
        modes,
        recommended: {
            mode: fastest.mode,
            reason: "Fastest total time"
        }
    };
}

module.exports = { computeTransportData };
