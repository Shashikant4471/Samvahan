const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || './db/commute.json';

function initDB() {
    const dbDir = path.dirname(DB_PATH);

    // Make sure directory exists
    if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
    }

    // Create empty array if file doesn't exist
    if (!fs.existsSync(DB_PATH)) {
        fs.writeFileSync(DB_PATH, JSON.stringify([]));
    }

    console.log(`✅ JSON Database initialized at ${DB_PATH}`);
}

function getDB() {
    if (!fs.existsSync(DB_PATH)) return [];
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function saveDB(data) {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

module.exports = { initDB, getDB, saveDB };
