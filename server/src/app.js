const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const authRoutes = require("./routes/auth.routes");
const readingsRoutes = require("./routes/readings.routes");

const app = express();

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/readings", readingsRoutes);

// Unknown API routes
app.use((req, res) => {
  return res.status(404).json({
    message: "Route not found"
  });
});

// Central error handler
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON request."
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large."
    });
  }

  console.error("Unhandled server error:", error.code || error.name);

  return res.status(500).json({
    message: "Internal server error"
  });
});

module.exports = app;
