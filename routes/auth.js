// routes/auth.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
require("dotenv").config();

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
  const { username, email, password, age } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: "Please fill in all fields." });
  }

  try {
    // Check if email exists
    const [existing] = await db.execute(
      "SELECT user_id FROM user WHERE email = ?",
      [email],
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email already registered." });
    }

    // Generate ID
    const [maxUser] = await db.execute(
      "SELECT IFNULL(MAX(user_id), 0) + 1 AS nextId FROM user",
    );
    const user_id = maxUser[0].nextId;

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // Insert
    await db.execute(
      "INSERT INTO user (user_id, name, email, age, password) VALUES (?, ?, ?, ?, ?)",
      [user_id, username, email, age || 0, hashed],
    );

    // Generate token
    const token = jwt.sign(
      { user_id, name: username, email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.status(201).json({
      message: "Account created successfully!",
      token,
      user: { user_id, name: username, email },
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Server error during signup." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Please enter email and password." });
  }

  try {
    const [rows] = await db.execute("SELECT * FROM user WHERE email = ?", [
      email,
    ]);

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = jwt.sign(
      { user_id: user.user_id, name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({
      message: "Login successful!",
      token,
      user: { user_id: user.user_id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Server error during login." });
  }
});

module.exports = router;
