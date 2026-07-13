const express = require("express");

const {
  getDailySummary,
} = require("../controllers/dashboardController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Get daily nutrition dashboard summary
router.get("/summary", protect, getDailySummary);

module.exports = router;
