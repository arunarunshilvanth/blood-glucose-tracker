const express = require("express");

const {
  createReading,
  getReadings,
  updateReading,
  deleteReading, // NEW
} = require("../controllers/readings.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

// Create reading
router.post("/", authenticate, createReading);

// Get all readings
router.get("/", authenticate, getReadings);

// Update reading
router.put("/:id", authenticate, updateReading);

// NEW: Delete reading
router.delete("/:id", authenticate, deleteReading);

module.exports = router;