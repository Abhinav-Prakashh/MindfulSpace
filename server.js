// server.js
require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const authRoutes      = require('./routes/auth');
const moodlogRoutes   = require('./routes/moodlog');
const userRoutes      = require('./routes/user');
const analyticsRoutes = require('./routes/analytics');
const patternRoutes   = require('./routes/patterns');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve frontend static files ─────────────────────────────
// Serve the MentalHealthJournal folder as static files
app.use(express.static(path.join(__dirname, 'MentalHealthJournal')));

// ── API Routes ───────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/moodlog',   moodlogRoutes);
app.use('/api/user',      userRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/patterns',  patternRoutes);

// ── Health check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'MindfulSpace backend is running.' });
});

// ── Catch-all: serve index.html for all non-API routes ───────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'MentalHealthJournal', 'index.html'));
});

// ── Start server ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
