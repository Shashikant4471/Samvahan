const express = require('express');
const router = express.Router();
const { getDirections } = require('../services/mapsService');

router.get('/directions', async (req, res, next) => {
    try {
        const { origin, destination, mode } = req.query;
        if (!origin || !destination) {
            return res.status(400).json({ error: 'Missing parameters: origin, destination' });
        }

        const [originLat, originLng] = origin.split(',');
        const [destLat, destLng] = destination.split(',');

        const result = await getDirections(
            parseFloat(originLat), 
            parseFloat(originLng), 
            parseFloat(destLat), 
            parseFloat(destLng),
            mode || 'driving'
        );

        res.json(result);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
