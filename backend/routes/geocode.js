const express = require('express');
const router = express.Router();
const { geocode, reverseGeocode } = require('../services/mapsService');

router.get('/geocode', async (req, res, next) => {
    try {
        const { q } = req.query;
        if (!q) return res.status(400).json({ error: 'Missing query parameter: q' });

        const results = await geocode(q);
        res.json(results);
    } catch (err) {
        next(err);
    }
});

router.get('/reverse-geocode', async (req, res, next) => {
    try {
        const { lat, lng } = req.query;
        if (!lat || !lng) return res.status(400).json({ error: 'Missing parameters: lat, lng' });

        const result = await reverseGeocode(parseFloat(lat), parseFloat(lng));
        res.json(result);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
