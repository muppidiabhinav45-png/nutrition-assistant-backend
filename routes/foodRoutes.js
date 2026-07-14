const express = require("express");

const {
  addFoodEntry,
  getTodayFoodEntries,
  deleteFoodEntry,
  analyzeFoodEntry,
} = require("../controllers/foodController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, addFoodEntry);

router.post("/analyze", protect, analyzeFoodEntry);

router.get("/today", protect, getTodayFoodEntries);

router.delete("/:id", protect, deleteFoodEntry);

module.exports = router;