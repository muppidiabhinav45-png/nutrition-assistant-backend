const express = require("express");

const {
  addFoodEntry,
  getTodayFoodEntries,
} = require("../controllers/foodController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Add a new food entry
router.post("/", protect, addFoodEntry);

// Get today's food entries and nutrition totals
router.get("/today", protect, getTodayFoodEntries);

module.exports = router;
