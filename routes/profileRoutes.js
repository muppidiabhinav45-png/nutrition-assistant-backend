const express = require("express");

const {
  createOrUpdateProfile,
  getProfile,
} = require("../controllers/profileController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Create or update nutrition profile
router.post("/", protect, createOrUpdateProfile);

// Get nutrition profile
router.get("/", protect, getProfile);

module.exports = router;