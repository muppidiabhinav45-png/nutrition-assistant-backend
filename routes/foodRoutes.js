const express = require("express");

const {
  addFoodEntry,
  getTodayFoodEntries,
  deleteFoodEntry,
  analyzeFoodEntry,
  analyzeSelectedFood,
} = require("../controllers/foodController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();


// Analyze food by search name
router.post(
  "/analyze",
  protect,
  analyzeFoodEntry
);


// Analyze exact user-selected USDA candidate
router.post(
  "/analyze-selected",
  protect,
  analyzeSelectedFood
);


// Add food entry
router.post(
  "/",
  protect,
  addFoodEntry
);


// Get today's food entries
router.get(
  "/today",
  protect,
  getTodayFoodEntries
);


// Delete food entry
router.delete(
  "/:id",
  protect,
  deleteFoodEntry
);


module.exports = router;