const express = require('express');
const router = express.Router();
const { computeTransportData } = require('../services/commuteEngine');
const { getDirections } = require('../services/mapsService');

router.post('/evaluate', async (req, res, next) => {
    try {
        const { distance, timeOfDay, crowdLevel, origin, destination } = req.body;

        if (!distance || !timeOfDay || !crowdLevel) {
            return res.status(400).json({ error: 'Missing required parameters: distance, timeOfDay, crowdLevel' });
        }

        // Base evaluation logic
        const evaluation = computeTransportData(distance, timeOfDay, crowdLevel);

        // If origin and destination are provided, fetch real-world estimates
        if (origin && destination && origin.lat && origin.lng && destination.lat && destination.lng) {
            try {
                // Try to get driving directions (this handles Auto)
                const drivingData = await getDirections(origin.lat, origin.lng, destination.lat, destination.lng, 'driving');
                
                // Enhance Auto mode with real data
                const autoMode = evaluation.modes.find(m => m.mode === 'auto');
                if (autoMode) {
                    autoMode.real_time_estimate = {
                        duration_min: drivingData.duration_min,
                        distance_km: drivingData.distance_km,
                        polyline: drivingData.polyline
                    };
                }
            } catch (err) {
                console.warn('Real-world directions enhancement failed:', err.message);
            }
        }

        res.json(evaluation);

    } catch (err) {
        next(err);
    }
});

module.exports = router;
