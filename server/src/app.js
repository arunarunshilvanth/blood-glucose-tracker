const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const authRoutes = require("./routes/auth.routes");

// NEW: Import readings routes
const readingsRoutes = require("./routes/readings.routes");

const app = express();

// CORS configuration
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

// Global middleware
app.use(express.json());
app.use(cookieParser());

// Authentication routes
app.use("/api/auth", authRoutes);

// NEW: Register readings routes
app.use("/api/readings", readingsRoutes);

module.exports = app;