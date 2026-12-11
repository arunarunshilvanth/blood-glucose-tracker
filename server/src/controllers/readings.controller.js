
const pool = require("../config/db");

// Allowed measurement slots
const VALID_SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

// Get today's date in Indian Standard Time
const getToday = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

// Validate reading data
const validateReading = (body) => {
  const { glucose_value, reading_date, slot } = body || {};

  // Value is required
  if (
    glucose_value === undefined ||
    glucose_value === null ||
    (typeof glucose_value === "string" && glucose_value.trim() === "")
  ) {
    return "Please enter a glucose value.";
  }

  // Whole number between 40 and 600
  if (
    !Number.isInteger(glucose_value) ||
    glucose_value < 40 ||
    glucose_value > 600
  ) {
    return "Value must be between 40 and 600 mg/dl.";
  }

  // Validate date format
  if (
    typeof reading_date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)
  ) {
    return "Please select a valid date.";
  }

  // Reject invalid calendar dates
  const parsedDate = new Date(`${reading_date}T00:00:00Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== reading_date ||
    reading_date.startsWith("0000")
  ) {
    return "Please select a valid date.";
  }

  // Reject future dates
  if (reading_date > getToday()) {
    return "Date cannot be in the future.";
  }

  // Validate measurement slot
  if (!VALID_SLOTS.includes(slot)) {
    return "Please select a valid measurement slot.";
  }

  return null;
};

// Validate reading ID
const isValidId = (id) => {
  return (
    /^\d+$/.test(id) &&
    Number(id) >= 1 &&
    Number(id) <= 2147483647
  );
};

// Handle database errors
const handleReadingError = async (error, res, slot, userId, readingDate, readingId = null) => {
  // PostgreSQL unique constraint violation
  if (
    error.code === "23505" &&
    error.constraint === "unique_daily_slot"
  ) {
    try {
      const result = await pool.query(
        `SELECT COUNT(*)::int AS count
         FROM readings
         WHERE user_id = $1
           AND reading_date = $2
           AND ($3::integer IS NULL OR id <> $3::integer)`,
        [userId, readingDate, readingId]
      );

      if (result.rows[0].count >= 4) {
        return res.status(409).json({
          message: "You can add only 4 readings per day.",
        });
      }
    } catch (countError) {
      console.error("Reading count error:", countError.code);
    }

    return res.status(409).json({
      message: `You already have ${slot.startsWith("After") ? "an" : "a"} ${slot} reading for this date.`,
    });
  }

  console.error("Reading error:", error);

  return res.status(500).json({
    message: "Internal server error",
  });
};


// CREATE READING
const createReading = async (req, res) => {
  try {
    const validationError = validateReading(req.body);

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    const { glucose_value, reading_date, slot } = req.body;
    const userId = req.user.userId;

    // Insert reading for the logged-in user
    const result = await pool.query(
      `INSERT INTO readings
       (user_id, glucose_value, reading_date, slot)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, glucose_value,
                 reading_date::text AS reading_date,
                 slot, created_at`,
      [userId, glucose_value, reading_date, slot]
    );

    return res.status(201).json({
      message: "Reading added successfully",
      reading: result.rows[0],
    });

  } catch (error) {
    return handleReadingError(error, res, req.body?.slot, req.user.userId, req.body?.reading_date, req.params.id ?? null);
  }
};


// GET READINGS
const getReadings = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Retrieve only the logged-in user's readings
    const result = await pool.query(
      `SELECT id, user_id, glucose_value,
              reading_date::text AS reading_date,
              slot, created_at
       FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC,
         CASE slot
           WHEN 'Morning (fasting)' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
         END`,
      [userId]
    );

    return res.status(200).json({
      readings: result.rows,
    });

  } catch (error) {
    return handleReadingError(error, res);
  }
};


// UPDATE READING
const updateReading = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid reading ID",
      });
    }

    const validationError = validateReading(req.body);

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    const { glucose_value, reading_date, slot } = req.body;
    const userId = req.user.userId;

    // Update only the logged-in user's reading
    const result = await pool.query(
      `UPDATE readings
       SET glucose_value = $1,
           reading_date = $2,
           slot = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, glucose_value,
                 reading_date::text AS reading_date,
                 slot, created_at`,
      [glucose_value, reading_date, slot, id, userId]
    );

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
    return handleReadingError(error, res, req.body?.slot, req.user.userId, req.body?.reading_date, req.params.id ?? null);
  }
};


// DELETE READING
const deleteReading = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    if (!isValidId(id)) {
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

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Reading not found",
      });
    }

    return res.status(200).json({
      message: "Reading deleted successfully",
    });

  } catch (error) {
    return handleReadingError(error, res);
  }
};


module.exports = {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
};
