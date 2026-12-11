const request = require("supertest");
const { randomUUID } = require("crypto");
const bcrypt = require("bcrypt");
const app = require("../src/app");
const pool = require("../src/config/db");

jest.setTimeout(30000);

const runId = randomUUID();

const testUser = {
  name: "Automated Test User",
  email: `test-${runId}@example.com`,
  password: "TestPassword123!",
};

const secondUser = {
  name: "Second Test User",
  email: `second-${runId}@example.com`,
  password: "TestPassword123!",
};

const validationUser = {
  name: "Validation Test User",
  email: `validation-${runId}@example.com`,
  password: "TestPassword123!",
};

const agent = request.agent(app);
const secondAgent = request.agent(app);

const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const tomorrowDate = new Date(`${today}T00:00:00Z`);
tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);

const tomorrow = tomorrowDate.toISOString().slice(0, 10);

const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

const validReading = {
  glucose_value: 100,
  reading_date: today,
  slot: slots[0],
};

let readingId;

beforeAll(async () => {
  await request(app)
    .post("/api/auth/register")
    .send(testUser)
    .expect(201);

  await request(app)
    .post("/api/auth/register")
    .send(secondUser)
    .expect(201);

  await agent
    .post("/api/auth/login")
    .send({
      email: testUser.email,
      password: testUser.password,
    })
    .expect(200);

  await secondAgent
    .post("/api/auth/login")
    .send({
      email: secondUser.email,
      password: secondUser.password,
    })
    .expect(200);
});

// Clean up only accounts created by this test suite.
afterAll(async () => {
  try {
    const emails = [
      testUser.email,
      secondUser.email,
      validationUser.email,
    ];

    await pool.query(
      `DELETE FROM readings
       WHERE user_id IN (
         SELECT id FROM users WHERE email = ANY($1::text[])
       )`,
      [emails]
    );

    await pool.query(
      "DELETE FROM users WHERE email = ANY($1::text[])",
      [emails]
    );
  } finally {
    await pool.end();
  }
});

describe("Authentication", () => {
  test("Authenticated user can access profile", async () => {
    await agent.get("/api/auth/me").expect(200);
  });

  test("Reject invalid password", async () => {
    await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "WrongPassword",
      })
      .expect(401);
  });

  test("Reject unauthenticated access", async () => {
    await request(app)
      .get("/api/readings")
      .expect(401);
  });

  test("Reject unauthenticated creation", async () => {
    await request(app)
      .post("/api/readings")
      .send(validReading)
      .expect(401);
  });
});

describe("Registration and authentication validation", () => {
  test.each([
    ["missing name", { name: undefined }],
    ["whitespace-only name", { name: "   " }],
    ["missing email", { email: undefined }],
    ["invalid email format", { email: "invalid-email" }],
    ["name exceeding 100 characters", {
      name: "A".repeat(101),
    }],
    ["email exceeding 255 characters", {
      email: `${"a".repeat(250)}@example.com`,
    }],
    ["missing password", { password: undefined }],
    ["whitespace-only password", {
      password: "        ",
    }],
    ["password shorter than eight characters", {
      password: "Short1",
    }],
    ["password exceeding 72 bytes", {
      password: "A".repeat(73),
    }],
  ])("Reject %s", async (_, invalidFields) => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validationUser,
        ...invalidFields,
      })
      .expect(400);

    expect(typeof response.body.message).toBe("string");
    expect(response.body.message.length).toBeGreaterThan(0);
  });

  test("Reject duplicate email registration", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        ...testUser,
        email: testUser.email.toUpperCase(),
      })
      .expect(409);
  });

  test("Normalise name and email during registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validationUser,
        name: `  ${validationUser.name}  `,
        email: `  ${validationUser.email.toUpperCase()}  `,
      })
      .expect(201);

    expect(response.body.user.name).toBe(
      validationUser.name
    );

    expect(response.body.user.email).toBe(
      validationUser.email
    );

    expect(response.body.user).not.toHaveProperty(
      "password_hash"
    );
  });

  test("Store a bcrypt hash instead of plaintext password", async () => {
    const result = await pool.query(
      "SELECT password_hash FROM users WHERE email = $1",
      [testUser.email]
    );

    expect(result.rows).toHaveLength(1);

    const passwordHash = result.rows[0].password_hash;

    expect(passwordHash).not.toBe(testUser.password);

    const matches = await bcrypt.compare(
      testUser.password,
      passwordHash
    );

    expect(matches).toBe(true);
  });

  test("Reject invalid email format during login", async () => {
    await request(app)
      .post("/api/auth/login")
      .send({
        email: "invalid-email",
        password: testUser.password,
      })
      .expect(400);
  });
});

describe("Create readings and validation", () => {
  test.each([
    ["missing glucose value", undefined],
    ["empty glucose value", ""],
    ["below minimum", 39],
    ["above maximum", 601],
    ["decimal glucose value", 120.5],
    ["non-numeric value", "abc"],
    ["null glucose value", null],
    ["negative glucose value", -100],
    ["zero glucose value", 0],
    ["boolean glucose value", true],
    ["array glucose value", [100]],
    ["object glucose value", { value: 100 }],
    ["numeric string glucose value", "100"],
    ["whitespace glucose value", "   "],
  ])("Reject %s", async (_, value) => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        glucose_value: value,
      })
      .expect(400);
  });

  test("Reject future date", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        reading_date: tomorrow,
      })
      .expect(400);
  });

  test("Reject invalid calendar date", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        reading_date: "2026-02-30",
      })
      .expect(400);
  });

  test("Reject missing date", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        reading_date: "",
      })
      .expect(400);
  });

  test("Reject invalid measurement slot", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        slot: "Midnight",
      })
      .expect(400);
  });

  test("Create a valid glucose reading", async () => {
    const response = await agent
      .post("/api/readings")
      .send(validReading)
      .expect(201);

    readingId = response.body.reading.id;

    expect(response.body.reading.glucose_value).toBe(100);
    expect(response.body.reading.slot).toBe(slots[0]);
    expect(response.body.reading.reading_date).toBe(today);
  });

  test("Accept minimum glucose value of 40", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        glucose_value: 40,
        slot: slots[1],
      })
      .expect(201);
  });

  test("Accept maximum glucose value of 600", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        glucose_value: 600,
        slot: slots[2],
      })
      .expect(201);
  });

  test("Allow fourth reading for the same date", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        glucose_value: 124,
        slot: slots[3],
      })
      .expect(201);
  });

  test("Reject duplicate measurement slot", async () => {
    await agent
      .post("/api/readings")
      .send(validReading)
      .expect(409);
  });

  test("Reject additional reading after four slots are filled", async () => {
    await agent
      .post("/api/readings")
      .send({
        ...validReading,
        glucose_value: 150,
        slot: slots[3],
      })
      .expect(409)
      .expect({
        message: "You can add only 4 readings per day.",
      });
  });

  test("Retrieve exactly four saved readings", async () => {
    const response = await agent
      .get("/api/readings")
      .expect(200);

    expect(response.body.readings).toHaveLength(4);
  });
});

describe("Update readings", () => {
  test("Update an existing reading", async () => {
    const response = await agent
      .put(`/api/readings/${readingId}`)
      .send({
        ...validReading,
        glucose_value: 110,
      })
      .expect(200);

    expect(response.body.reading.glucose_value).toBe(110);
  });

  test("Reject invalid glucose value during update", async () => {
    await agent
      .put(`/api/readings/${readingId}`)
      .send({
        ...validReading,
        glucose_value: 700,
      })
      .expect(400);
  });

  test("Reject duplicate slot during update", async () => {
    await agent
      .put(`/api/readings/${readingId}`)
      .send({
        ...validReading,
        slot: slots[1],
      })
      .expect(409);
  });

  test("Confirm updated reading is saved", async () => {
    const response = await agent
      .get("/api/readings")
      .expect(200);

    const reading = response.body.readings.find(
      (item) => item.id === readingId
    );

    expect(reading.glucose_value).toBe(110);
  });
});

describe("Additional validation and concurrency", () => {
  test.each([
    [{ glucose_value: null }, "Please enter a glucose value."],
    [{ glucose_value: "   " }, "Please enter a glucose value."],
    [{ glucose_value: 39 }, "Value must be between 40 and 600 mg/dl."],
    [{ glucose_value: 601 }, "Value must be between 40 and 600 mg/dl."],
    [{ glucose_value: 100.5 }, "Value must be between 40 and 600 mg/dl."],
    [{ glucose_value: "1e2" }, "Value must be between 40 and 600 mg/dl."],
    [{ reading_date: tomorrow }, "Date cannot be in the future."],
    [{ reading_date: "2026-02-30" }, "Please select a valid date."],
    [{ slot: "Midnight" }, "Please select a valid measurement slot."],
  ])("Reject invalid update %j", async (fields, message) => {
    await agent
      .put(`/api/readings/${readingId}`)
      .send({ ...validReading, ...fields })
      .expect(400)
      .expect({ message });
  });

  test("Reject duplicate slot before daily limit", async () => {
    const payload = {
      ...validReading,
      reading_date: "2026-01-01",
      slot: "After lunch"
    };

    const created = await agent
      .post("/api/readings")
      .send(payload)
      .expect(201);

    try {
      await agent
        .post("/api/readings")
        .send(payload)
        .expect(409)
        .expect({
          message: "You already have an After lunch reading for this date."
        });
    } finally {
      await agent
        .delete(`/api/readings/${created.body.reading.id}`)
        .expect(200);
    }
  });

  test("Reject moving a reading to a full date", async () => {
    const created = await agent
      .post("/api/readings")
      .send({
        ...validReading,
        reading_date: "2026-01-02"
      })
      .expect(201);

    try {
      await agent
        .put(`/api/readings/${created.body.reading.id}`)
        .send(validReading)
        .expect(409)
        .expect({
          message: "You can add only 4 readings per day."
        });
    } finally {
      await agent
        .delete(`/api/readings/${created.body.reading.id}`)
        .expect(200);
    }
  });

  test("Concurrent duplicate requests save only one reading", async () => {
    const payload = {
      ...validReading,
      reading_date: "2026-01-03"
    };

    const responses = await Promise.all([
      agent.post("/api/readings").send(payload),
      agent.post("/api/readings").send(payload)
    ]);

    const saved = await agent.get("/api/readings").expect(200);
    const matching = saved.body.readings.filter(
      (item) => item.reading_date === payload.reading_date
    );

    try {
      expect(responses.map(r => r.status).sort())
        .toEqual([201, 409]);

      expect(matching).toHaveLength(1);
    } finally {
      for (const reading of matching) {
        await agent
          .delete(`/api/readings/${reading.id}`)
          .expect(200);
      }
    }
  });
});

describe("User data isolation", () => {
  test("Second user cannot view first user's readings", async () => {
    const response = await secondAgent
      .get("/api/readings")
      .expect(200);

    expect(response.body.readings).toHaveLength(0);
  });

  test("Second user cannot edit first user's reading", async () => {
    await secondAgent
      .put(`/api/readings/${readingId}`)
      .send({
        ...validReading,
        glucose_value: 200,
      })
      .expect(404);
  });

  test("Second user cannot delete first user's reading", async () => {
    await secondAgent
      .delete(`/api/readings/${readingId}`)
      .expect(404);
  });

  test("Different users can use the same date and slot", async () => {
    await secondAgent
      .post("/api/readings")
      .send(validReading)
      .expect(201);
  });

  test("First user still has only their own four readings", async () => {
    const response = await agent
      .get("/api/readings")
      .expect(200);

    expect(response.body.readings).toHaveLength(4);
  });
});

describe("Delete readings", () => {
  test("Delete an existing reading", async () => {
    await agent
      .delete(`/api/readings/${readingId}`)
      .expect(200);
  });

  test("Confirm deleted reading is removed", async () => {
    const response = await agent
      .get("/api/readings")
      .expect(200);

    expect(response.body.readings).toHaveLength(3);

    expect(
      response.body.readings.some(
        (item) => item.id === readingId
      )
    ).toBe(false);
  });

  test("Reject deleting an already deleted reading", async () => {
    await agent
      .delete(`/api/readings/${readingId}`)
      .expect(404);
  });
});

describe("Logout", () => {
  test("Logout successfully", async () => {
    await agent
      .post("/api/auth/logout")
      .expect(200);
  });

  test("Reject protected access after logout", async () => {
    await agent
      .get("/api/readings")
      .expect(401);
  });
});
