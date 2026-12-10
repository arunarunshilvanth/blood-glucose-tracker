const pool = require("../config/db");

// CREATE READING
const createReading = async (req, res) => {
  try {
    const { glucose_value, unit, measured_at } = req.body;

    const userId = req.user.userId;

    // Validate glucose value
    if (
      typeof glucose_value !== "number" ||
      !Number.isFinite(glucose_value) ||
      glucose_value < 0.01 ||
      glucose_value > 9999.99
    ) {
      return res.status(400).json({
        message: "Invalid glucose value",
      });
    }

    // Validate measurement unit
    if (!["mg/dL", "mmol/L"].includes(unit)) {
      return res.status(400).json({
        message: "Invalid measurement unit",
      });
    }

    // Validate measurement date
    if (
      typeof measured_at !== "string" ||
      !measured_at ||
      Number.isNaN(Date.parse(measured_at))
    ) {
      return res.status(400).json({
        message: "Invalid measurement date",
      });
    }

    // Insert reading into PostgreSQL
    const result = await pool.query(
      `INSERT INTO readings
       (user_id, glucose_value, unit, measured_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, glucose_value, unit, measured_at]
    );

    return res.status(201).json({
      message: "Reading added successfully",
      reading: result.rows[0],
    });

  } catch (error) {
    console.error("Create reading error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


// GET READINGS
const getReadings = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Retrieve only the logged-in user's readings
    const result = await pool.query(
      `SELECT * FROM readings
       WHERE user_id = $1
       ORDER BY measured_at DESC`,
      [userId]
    );

    return res.status(200).json({
      readings: result.rows,
    });

  } catch (error) {
    console.error("Get readings error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


// UPDATE READING
const updateReading = async (req, res) => {
  try {
    const { id } = req.params;
    const { glucose_value, unit, measured_at } = req.body;

    const userId = req.user.userId;

    // Validate reading ID
    if (
      !/^\d+$/.test(id) ||
      Number(id) < 1 ||
      Number(id) > 2147483647
    ) {
      return res.status(400).json({
        message: "Invalid reading ID",
      });
    }

    // Validate glucose value
    if (
      typeof glucose_value !== "number" ||
      !Number.isFinite(glucose_value) ||
      glucose_value < 0.01 ||
      glucose_value > 9999.99
    ) {
      return res.status(400).json({
        message: "Invalid glucose value",
      });
    }

    // Validate measurement unit
    if (!["mg/dL", "mmol/L"].includes(unit)) {
      return res.status(400).json({
        message: "Invalid measurement unit",
      });
    }

    // Validate measurement date
    if (
      typeof measured_at !== "string" ||
      !measured_at ||
      Number.isNaN(Date.parse(measured_at))
    ) {
      return res.status(400).json({
        message: "Invalid measurement date",
      });
    }

    // Update only the logged-in user's reading
    const result = await pool.query(
      `UPDATE readings
       SET glucose_value = $1,
           unit = $2,
           measured_at = $3
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [glucose_value, unit, measured_at, id, userId]
    );

    // Check whether the reading exists
    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Reading not found",
      });
    }

    return res.status(200).json({
      message: "Reading updated successfully",
      reading: result.rows[0],
    });

  } catch (error) {
    console.error("Update reading error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


// NEW CHANGE 1: DELETE READING
const deleteReading = async (req, res) => {
  try {
    const { id } = req.params;

    const userId = req.user.userId;

    // Validate reading ID
    if (
      !/^\d+$/.test(id) ||
      Number(id) < 1 ||
      Number(id) > 2147483647
    ) {
      return res.status(400).json({
        message: "Invalid reading ID",
      });
    }

    // Delete only the logged-in user's reading
    const result = await pool.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    // Check whether the reading exists
    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Reading not found",
      });
    }

    return res.status(200).json({
      message: "Reading deleted successfully",
    });

  } catch (error) {
    console.error("Delete reading error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};


// NEW CHANGE 2: Export all four functions
module.exports = {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
};