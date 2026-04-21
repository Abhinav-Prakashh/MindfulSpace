// routes/patterns.js
const express = require('express');
const router  = express.Router();
const db      = require('../config/db');
const auth    = require('../middleware/auth');

// GET /api/patterns — fetch all detected mood patterns
router.get('/', auth, async (req, res) => {
  try {
    const [patterns] = await db.execute(
      `SELECT pattern_id, description, confidence_score
       FROM pattern
       ORDER BY confidence_score DESC`
    );
    res.json(patterns);
  } catch (err) {
    console.error('Patterns error:', err);
    res.status(500).json({ error: 'Server error fetching patterns.' });
  }
});

module.exports = router;
