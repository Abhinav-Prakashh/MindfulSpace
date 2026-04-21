// routes/moodlog.js
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const auth = require("../middleware/auth");

// POST /api/moodlog  — save a journal entry
router.post("/", auth, async (req, res) => {
  const { mood_level, note, triggers } = req.body;
  // Store local time (not UTC) so display matches user's timezone
  const now = new Date();
  const date = now.getFullYear() + '-' +
    String(now.getMonth() + 1).padStart(2, '0') + '-' +
    String(now.getDate()).padStart(2, '0') + ' ' +
    String(now.getHours()).padStart(2, '0') + ':' +
    String(now.getMinutes()).padStart(2, '0') + ':' +
    String(now.getSeconds()).padStart(2, '0');
  const user_id = req.user.user_id;

  if (!date || mood_level === undefined) {
    return res.status(400).json({ error: "date and mood_level are required." });
  }

  try {
    // Insert moodlog row
    const [maxRow] = await db.execute(
      "SELECT IFNULL(MAX(log_id), 0) + 1 AS nextId FROM moodlog",
    );
    const log_id = maxRow[0].nextId;

    // Insert with manual ID
    await db.execute(
      "INSERT INTO moodlog (log_id, user_id, date, mood_level, note) VALUES (?, ?, ?, ?, ?)",
      [log_id, user_id, date, mood_level, note || ""],
    );

    // Handle triggers array if provided
    if (triggers && triggers.length > 0) {
      for (const triggerName of triggers) {
        // Find or insert trigger
        let [tRows] = await db.execute(
          "SELECT trigger_id FROM triggers WHERE trigger_name = ?",
          [triggerName],
        );

        let trigger_id;
        if (tRows.length > 0) {
          trigger_id = tRows[0].trigger_id;
        } else {
          const [maxT] = await db.execute(
            "SELECT IFNULL(MAX(trigger_id), 0) + 1 AS nextId FROM triggers",
          );
          trigger_id = maxT[0].nextId;

          await db.execute(
            "INSERT INTO triggers (trigger_id, trigger_name, category) VALUES (?, ?, ?)",
            [trigger_id, triggerName, "General"],
          );
        }

        // Link moodlog <-> trigger
        await db.execute(
          "INSERT IGNORE INTO moodlog_trigger (log_id, trigger_id) VALUES (?, ?)",
          [log_id, trigger_id],
        );
      }
    }

    // Auto stress alert: if mood_level <= 3 generate High alert
    if (mood_level <= 3) {
      try {
        await db.execute(
          "INSERT INTO stressalert (user_id, alert_date, severity) VALUES (?, ?, ?)",
          [user_id, date, "High"],
        );
      } catch (alertErr) {
        console.warn("Stress alert insert skipped:", alertErr.message);
      }
    } else if (mood_level <= 5) {
      try {
        await db.execute(
          "INSERT INTO stressalert (user_id, alert_date, severity) VALUES (?, ?, ?)",
          [user_id, date, "Medium"],
        );
      } catch (alertErr) {
        console.warn("Stress alert insert skipped:", alertErr.message);
      }
    }

    res.status(201).json({ message: "Journal entry saved!", log_id });
  } catch (err) {
    console.error("Save moodlog error:", err);
    res.status(500).json({ error: "Server error saving journal entry." });
  }
});

// GET /api/moodlog  — get all entries for logged-in user
router.get("/", auth, async (req, res) => {
  const user_id = req.user.user_id;

  try {
    const [logs] = await db.execute(
      `SELECT m.log_id, m.date, m.mood_level, m.note,
              GROUP_CONCAT(t.trigger_name SEPARATOR ',') AS triggers
       FROM moodlog m
       LEFT JOIN moodlog_trigger mt ON m.log_id = mt.log_id
       LEFT JOIN triggers t ON mt.trigger_id = t.trigger_id
       WHERE m.user_id = ?
       GROUP BY m.log_id
       ORDER BY m.date DESC`,
      [user_id],
    );

    // Parse triggers CSV into array
    const entries = logs.map((row) => ({
      ...row,
      triggers: row.triggers ? row.triggers.split(",") : [],
    }));

    res.json(entries);
  } catch (err) {
    console.error("Get moodlog error:", err);
    res.status(500).json({ error: "Server error fetching entries." });
  }
});

// GET /api/moodlog/:log_id  — get single entry
router.get("/:log_id", auth, async (req, res) => {
  const user_id = req.user.user_id;
  const { log_id } = req.params;

  try {
    const [logs] = await db.execute(
      `SELECT m.log_id, m.date, m.mood_level, m.note,
              GROUP_CONCAT(t.trigger_name SEPARATOR ',') AS triggers
       FROM moodlog m
       LEFT JOIN moodlog_trigger mt ON m.log_id = mt.log_id
       LEFT JOIN triggers t ON mt.trigger_id = t.trigger_id
       WHERE m.log_id = ? AND m.user_id = ?
       GROUP BY m.log_id`,
      [log_id, user_id],
    );

    if (logs.length === 0) {
      return res.status(404).json({ error: "Entry not found." });
    }

    const entry = {
      ...logs[0],
      triggers: logs[0].triggers ? logs[0].triggers.split(",") : [],
    };
    res.json(entry);
  } catch (err) {
    console.error("Get single moodlog error:", err);
    res.status(500).json({ error: "Server error." });
  }
});

// DELETE /api/moodlog/:log_id  — delete an entry
router.delete("/:log_id", auth, async (req, res) => {
  const user_id = req.user.user_id;
  const { log_id } = req.params;

  try {
    // Verify ownership
    const [rows] = await db.execute(
      "SELECT log_id FROM moodlog WHERE log_id = ? AND user_id = ?",
      [log_id, user_id],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Entry not found." });
    }

    await db.execute("DELETE FROM moodlog_trigger WHERE log_id = ?", [log_id]);
    await db.execute("DELETE FROM moodlog WHERE log_id = ?", [log_id]);

    res.json({ message: "Entry deleted successfully." });
  } catch (err) {
    console.error("Delete moodlog error:", err);
    res.status(500).json({ error: "Server error." });
  }
});

module.exports = router;
