// routes/user.js
const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const db      = require('../config/db');
const auth    = require('../middleware/auth');

// GET /api/user/profile  — get current user profile
router.get('/profile', auth, async (req, res) => {
  const user_id = req.user.user_id;

  try {
    const [rows] = await db.execute(
      'SELECT user_id, name, email, age FROM user WHERE user_id = ?',
      [user_id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });

    // Stats: entry count and avg mood
    const [stats] = await db.execute(
      `SELECT COUNT(*) AS entry_count, ROUND(AVG(mood_level), 1) AS avg_mood
       FROM moodlog WHERE user_id = ?`,
      [user_id]
    );

    res.json({ ...rows[0], ...stats[0] });

  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// PUT /api/user/profile  — update profile (name, email, age)
router.put('/profile', auth, async (req, res) => {
  const user_id = req.user.user_id;
  const { name, email, age } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }

  try {
    await db.execute(
      'UPDATE user SET name = ?, email = ?, age = ? WHERE user_id = ?',
      [name, email, age || null, user_id]
    );
    res.json({ message: 'Profile updated successfully.' });

  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// PUT /api/user/password  — change password
router.put('/password', auth, async (req, res) => {
  const user_id = req.user.user_id;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current and new password are required.' });
  }

  try {
    const [rows] = await db.execute(
      'SELECT password FROM user WHERE user_id = ?', [user_id]
    );

    const match = await bcrypt.compare(currentPassword, rows[0].password);
    if (!match) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.execute(
      'UPDATE user SET password = ? WHERE user_id = ?', [hashed, user_id]
    );

    res.json({ message: 'Password updated successfully.' });

  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
