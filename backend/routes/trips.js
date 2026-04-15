const express = require('express');
const router = express.Router();
const { getDB, saveDB } = require('../db/database');

// Helper to generate IDs
const generateId = (trips) => {
    if (trips.length === 0) return 1;
    return Math.max(...trips.map(t => t.id)) + 1;
};

// Get all trips (paginated)
router.get('/trips', (req, res, next) => {
    try {
        const trips = getDB();
        const limit = parseInt(req.query.limit) || 20;
        const offset = parseInt(req.query.offset) || 0;

        // Sort descending by date (assuming id correlates with creation order)
        const sortedTrips = [...trips].reverse();
        
        const paginated = sortedTrips.slice(offset, offset + limit);

        res.json({
            data: paginated,
            meta: { total: trips.length, limit, offset }
        });
    } catch (err) {
        next(err);
    }
});

// Get single trip
router.get('/trips/:id', (req, res, next) => {
    try {
        const trips = getDB();
        const trip = trips.find(t => t.id === parseInt(req.params.id));
        
        if (!trip) {
            return res.status(404).json({ error: 'Trip not found' });
        }

        res.json(trip);
    } catch (err) {
        next(err);
    }
});

// Create new trip
router.post('/trips', (req, res, next) => {
    try {
        const trips = getDB();
        
        const newTrip = {
            id: generateId(trips),
            ...req.body,
            created_at: new Date().toISOString()
        };

        trips.push(newTrip);
        saveDB(trips);

        res.status(201).json({ id: newTrip.id, message: 'Trip saved successfully' });
    } catch (err) {
        next(err);
    }
});

// Delete trip
router.delete('/trips/:id', (req, res, next) => {
    try {
        const trips = getDB();
        const idToRemove = parseInt(req.params.id);
        
        const index = trips.findIndex(t => t.id === idToRemove);
        
        if (index === -1) {
            return res.status(404).json({ error: 'Trip not found' });
        }
        
        trips.splice(index, 1);
        saveDB(trips);
        
        res.json({ message: 'Trip deleted successfully' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
