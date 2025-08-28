import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Farmer from "../models/Farmer.js";

const router = express.Router();

// Register farmer
router.post("/register", async (req, res) => {
  try {
    const { name, phone, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);
    const farmer = await Farmer.create({ name, phone, password: hashedPassword });

    res.json({ message: "✅ Farmer registered", farmer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Login farmer
router.post("/login", async (req, res) => {
  try {
    const { phone, password } = req.body;

    const farmer = await Farmer.findOne({ where: { phone } });
    if (!farmer) return res.status(404).json({ error: "Farmer not found" });

    const valid = await bcrypt.compare(password, farmer.password);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: farmer.id }, process.env.JWT_SECRET, { expiresIn: "1d" });

    res.json({ message: "✅ Login successful", token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
