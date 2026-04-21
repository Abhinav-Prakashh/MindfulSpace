// routes/analytics.js
const express = require('express');
const router  = express.Router();
const db      = require('../config/db');
const auth    = require('../middleware/auth');

// GET /api/analytics  — mood trend data for charts
router.get('/', auth, async (req, res) => {
  const user_id = req.user.user_id;

  try {
    // Last 10 mood entries for chart
    const [trend] = await db.execute(
      `SELECT date, mood_level FROM moodlog
       WHERE user_id = ?
       ORDER BY date DESC LIMIT 10`,
      [user_id]
    );

    // Average mood
    const [avg] = await db.execute(
      `SELECT ROUND(AVG(mood_level), 1) AS avg_mood,
              COUNT(*) AS total_entries,
              MAX(mood_level) AS best_mood,
              MIN(mood_level) AS lowest_mood
       FROM moodlog WHERE user_id = ?`,
      [user_id]
    );

    // Most common triggers
    const [topTriggers] = await db.execute(
      `SELECT t.trigger_name, COUNT(*) AS count
       FROM moodlog_trigger mt
       JOIN triggers t ON mt.trigger_id = t.trigger_id
       JOIN moodlog m ON mt.log_id = m.log_id
       WHERE m.user_id = ?
       GROUP BY t.trigger_name
       ORDER BY count DESC LIMIT 5`,
      [user_id]
    );

    // Recent stress alerts
    const [alerts] = await db.execute(
      `SELECT alert_id, alert_date, severity
       FROM stressalert WHERE user_id = ?
       ORDER BY alert_date DESC LIMIT 5`,
      [user_id]
    );

    res.json({
      trend: trend.reverse(), // chronological order for chart
      summary: avg[0],
      topTriggers,
      alerts
    });

  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Server error fetching analytics.' });
  }
});

module.exports = router;
