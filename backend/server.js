/* ============================================
   MICRO-COMMUTE BACKEND — Express Server
   ============================================ */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { initDB } = require('./db/database');
const evaluateRouter = require('./routes/evaluate');
const geocodeRouter = require('./routes/geocode');
const directionsRouter = require('./routes/directions');
const tripsRouter = require('./routes/trips');

const app = express();
const PORT = process.env.PORT || 3001;

// ---- Initialize Database ----
initDB();

// ---- Middleware ----

// Security headers
app.use(helmet({ contentSecurityPolicy: false }));

// CORS
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').filter(Boolean);
app.use(cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request logging
app.use(morgan('dev'));

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: { error: 'Too many requests. Please try again later.' }
});
app.use('/api/', limiter);

// ---- API Routes ----
app.use('/api', evaluateRouter);
app.use('/api', geocodeRouter);
app.use('/api', directionsRouter);
app.use('/api', tripsRouter);

// ---- Health Check ----
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'micro-commute-backend',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        maps_provider: process.env.GOOGLE_MAPS_API_KEY ? 'google' : 'openstreetmap'
    });
});

// ---- Serve Static Frontend (fallback) ----
app.use(express.static(path.join(__dirname, '..'), {
    index: 'index.html'
}));

app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, '..', 'index.html'));
    } else {
        res.status(404).json({ error: 'API endpoint not found' });
    }
});

// ---- Error Handler ----
app.use((err, req, res, next) => {
    console.error('❌ Server Error:', err.message);
    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// ---- Start Server ----
app.listen(PORT, () => {
    console.log(`\n🚀 Micro-Commute Backend running on http://localhost:${PORT}`);
    console.log(`📡 API Base: http://localhost:${PORT}/api`);
    console.log(`🗺️  Maps Provider: ${process.env.GOOGLE_MAPS_API_KEY ? 'Google Maps' : 'OpenStreetMap/OSRM (free)'}`);
    console.log(`💾 Database: ${process.env.DB_PATH || './db/commute.db'}\n`);
});

module.exports = app;
