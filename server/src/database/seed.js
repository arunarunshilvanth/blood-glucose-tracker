
const bcrypt = require("bcrypt");
const pool = require("../config/db");

// Public demo credentials for local evaluation only.
const DEMO_USER = {
  name: "Sweety Demo User",
  email: "demo@example.com",
  password: "SweetyDemo123!",
};

function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

async function seedDatabase() {
  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    const passwordHash = await bcrypt.hash(
      DEMO_USER.password,
      12
    );

    // Create the demo user if it does not already exist.
    await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING`,
      [
        DEMO_USER.name,
        DEMO_USER.email,
        passwordHash,
      ]
    );

    const userResult = await client.query(
      "SELECT id, password_hash FROM users WHERE email = $1",
      [DEMO_USER.email]
    );

    const demoUser = userResult.rows[0];

    // Protect an existing account with the same email.
    const passwordMatches = await bcrypt.compare(
      DEMO_USER.password,
      demoUser.password_hash
    );

    if (!passwordMatches) {
      throw new Error(
        "Demo email already exists with a different password."
      );
    }

    const userId = demoUser.id;

    // Generate dates relative to the current day.
    const today = getToday();

    const currentMonthStart = `${today.slice(0, 7)}-01`;

    const previousMonthEnd = new Date(
      `${currentMonthStart}T00:00:00Z`
    );

    previousMonthEnd.setUTCDate(0);

    const previousMonthStart = new Date(previousMonthEnd);
    previousMonthStart.setUTCDate(1);

    const previousMonthMiddle = new Date(previousMonthStart);
    previousMonthMiddle.setUTCDate(15);

    // Sample data for Daily, MTD and Monthly reports.
    const readings = [
      [100, today, "Morning (fasting)"],
      [150, today, "After breakfast"],
      [140, today, "After lunch"],
      [124, today, "After dinner"],

      [95, currentMonthStart, "Morning (fasting)"],
      [145, currentMonthStart, "After lunch"],

      [
        90,
        formatDate(previousMonthStart),
        "Morning (fasting)",
      ],
      [
        130,
        formatDate(previousMonthMiddle),
        "After lunch",
      ],
      [
        170,
        formatDate(previousMonthEnd),
        "After dinner",
      ],
    ];

    let insertedCount = 0;

    for (const [value, date, slot] of readings) {
      const result = await client.query(
        `INSERT INTO readings
          (user_id, glucose_value, reading_date, slot)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot)
         DO NOTHING`,
        [userId, value, date, slot]
      );

      insertedCount += result.rowCount;
    }

    await client.query("COMMIT");

    console.log("\nDatabase seeded successfully!");
    console.log(`New readings inserted: ${insertedCount}`);

    console.log("\nDemo login credentials:");
    console.log(`Email: ${DEMO_USER.email}`);
    console.log(`Password: ${DEMO_USER.password}`);

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error("Seed failed:", error.message);
    process.exitCode = 1;

  } finally {
    if (client) {
      client.release();
    }

    await pool.end();
  }
}

seedDatabase();
