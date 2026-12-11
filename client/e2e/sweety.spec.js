
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";

const BASE_URL = "http://localhost:5173";

const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "SweetyDemo123!";

const REPORT_DATE = "2026-12-11";

const SCREENSHOT_DIR = "test-results/screenshots";

mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.setTimeout(90000);

test.use({
  viewport: { width: 1440, height: 1000 },
});

async function login(page, email, password) {
  await page.goto(`${BASE_URL}/login`);

  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);

  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/\/dashboard$/);

  await expect(
    page.getByRole("heading", {
      name: "Glucose Report Summary",
    })
  ).toBeVisible();
}

async function verifyStat(page, title, value) {
  const card = page
    .getByText(title, { exact: true })
    .locator("..");

  await expect(
    card.getByText(String(value), { exact: true })
  ).toBeVisible();
}

async function verifyStats(page, count, average, highest, lowest) {
  await verifyStat(page, "Total Readings", count);
  await verifyStat(page, "Average Glucose", average);
  await verifyStat(page, "Highest Glucose", highest);
  await verifyStat(page, "Lowest Glucose", lowest);
}

async function selectReport(page, type, date) {
  await page.locator("#report_date").fill(date);
  await page.locator("#report_type").selectOption(type);
}

async function screenshot(page, name) {
  await page.screenshot({
    path: `${SCREENSHOT_DIR}/${name}.png`,
    fullPage: true,
    animations: "disabled",
  });
}

async function fillReading(page, value, date, slot) {
  await page.locator("#glucose_value").fill(String(value));
  await page.locator("#reading_date").fill(date);
  await page.locator("#slot").selectOption(slot);
}

// TEST 1: Demo reports and screenshots

test("Verify demo login, all reports and reading history", async ({
  page,
}) => {
  await login(page, DEMO_EMAIL, DEMO_PASSWORD);

  await expect(
    page.getByText("Sweety Demo User", { exact: true })
  ).toBeVisible();

  // Verify demo login, then use an independent report test account.
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login$/);

  const email = `report-test-${randomUUID()}@example.com`;
  const password = "BrowserTest123!";
  const apiUrl = "http://localhost:5000/api";

  const registration = await page.request.post(
    `${apiUrl}/auth/register`,
    {
      data: {
        name: "Report Test User",
        email,
        password,
      },
    }
  );

  expect(registration.status()).toBe(201);

  await login(page, email, password);

  const fixtures = [
    [REPORT_DATE, "Morning (fasting)", 100],
    [REPORT_DATE, "After breakfast", 150],
    [REPORT_DATE, "After lunch", 140],
    [REPORT_DATE, "After dinner", 124],
    ["2026-12-01", "Morning (fasting)", 95],
    ["2026-12-01", "After lunch", 145],
    ["2026-11-01", "Morning (fasting)", 90],
    ["2026-11-15", "After lunch", 130],
    ["2026-11-30", "After dinner", 170],
  ];

  for (const [date, slot, value] of fixtures) {
    const response = await page.request.post(
      `${apiUrl}/readings`,
      {
        data: {
          glucose_value: value,
          reading_date: date,
          slot,
        },
      }
    );

    expect(response.status()).toBe(201);
  }

  await page.reload();

  await expect(
    page.getByRole("heading", {
      name: "Glucose Report Summary",
    })
  ).toBeVisible();

  // Daily report
  await selectReport(page, "daily", REPORT_DATE);

  await verifyStats(page, 4, "128.5", 150, 100);

  await expect(
    page.getByText("Report period: 11 Dec 2026", {
      exact: true,
    })
  ).toBeVisible();

  const dailyDetails = page.locator("section").filter({
    has: page.getByRole("heading", {
      name: "Daily Report Details",
    }),
  });

  const expectedReadings = [
    ["Morning (fasting)", 100],
    ["After breakfast", 150],
    ["After lunch", 140],
    ["After dinner", 124],
  ];

  for (const [slot, value] of expectedReadings) {
    const row = dailyDetails
      .getByText(slot, { exact: true })
      .locator("..");

    await expect(
      row.getByText(`${value} mg/dL`, { exact: true })
    ).toBeVisible();
  }

  await expect(
    page.locator("table tbody tr")
  ).toHaveCount(9);

  await screenshot(page, "01-daily-report");

  // Month-to-date report
  await selectReport(page, "mtd", REPORT_DATE);

  await verifyStats(page, 6, "125.7", 150, 95);

  await expect(
    page.getByText(
      "Report period: 1 Dec 2026 – 11 Dec 2026",
      { exact: true }
    )
  ).toBeVisible();

  await screenshot(page, "02-month-to-date-report");

  // Previous month report
  await selectReport(page, "monthly", REPORT_DATE);

  await verifyStats(page, 3, "130.0", 170, 90);

  await expect(
    page.getByText(
      "Report period: 1 Nov 2026 – 30 Nov 2026",
      { exact: true }
    )
  ).toBeVisible();

  await screenshot(page, "03-previous-month-report");

  // Empty report
  await selectReport(page, "daily", "2026-12-02");

  await verifyStats(page, 0, "—", "—", "—");

  await expect(
    page.getByText(
      "No readings found for this report period.",
      { exact: false }
    )
  ).toBeVisible();

  await expect(
    page.getByText(
      "No measurements recorded for this date.",
      { exact: true }
    )
  ).toBeVisible();

  await screenshot(page, "04-empty-report");

  // History must remain available independently.
  await expect(
    page.locator("table tbody tr")
  ).toHaveCount(9);

  // Logout and protected route
  await page.getByRole("button", {
    name: "Logout",
  }).click();

  await expect(page).toHaveURL(/\/login$/);

  await page.goto(`${BASE_URL}/dashboard`);

  await expect(page).toHaveURL(/\/login$/);
});

// TEST 2: Registration, validation and CRUD

test("Verify registration, validation, CRUD and persistence", async ({
  page,
}) => {
  const email = `browser-test-${randomUUID()}@example.com`;
  const password = "BrowserTest123!";

  // Register a separate test account.
  await page.goto(`${BASE_URL}/register`);

  await page.locator('input[name="name"]').fill(
    "Browser Test User"
  );

  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);

  await page.getByRole("button", {
    name: "Create Account",
    exact: true,
  }).click();

  await expect(page).toHaveURL(/\/login$/);

  await login(page, email, password);

  await selectReport(page, "daily", REPORT_DATE);

  await verifyStats(page, 0, "—", "—", "—");

  await expect(
    page.getByText("No readings found", {
      exact: true,
    })
  ).toBeVisible();

  const addButton = page.getByRole("button", {
    name: "Add Reading",
    exact: true,
  });

  // Missing glucose value
  await addButton.click();

  await expect(page.getByRole("alert")).toContainText(
    "Please enter a glucose value."
  );

  // Invalid values
  for (const value of [39, 601, 120.5, -100, "abc", "1e2", "100abc"]) {
    await fillReading(
      page,
      value,
      REPORT_DATE,
      "Morning (fasting)"
    );

    await addButton.click();

    await expect(page.getByRole("alert")).toContainText(
      "Value must be between 40 and 600 mg/dl."
    );
  }

  await screenshot(page, "05-validation-error");

  // Future date
  await fillReading(
    page,
    100,
    "2099-12-31",
    "Morning (fasting)"
  );

  await addButton.click();

  await expect(page.getByRole("alert")).toContainText(
    "Date cannot be in the future."
  );

  // Missing measurement slot
  await fillReading(page, 100, REPORT_DATE, "");

  await addButton.click();

  await expect(page.getByRole("alert")).toContainText(
    "Please select a measurement slot."
  );

  // Create a valid reading
  await fillReading(
    page,
    100,
    REPORT_DATE,
    "Morning (fasting)"
  );

  await addButton.click();

  await verifyStats(page, 1, "100.0", 100, 100);

  await expect(
    page.locator("table tbody tr")
  ).toHaveCount(1);

  // Reject duplicate reading
  await fillReading(
    page,
    120,
    REPORT_DATE,
    "Morning (fasting)"
  );

  await addButton.click();

  await expect(page.getByRole("alert")).toContainText(
    "Morning (fasting) reading for this date"
  );

  // Edit existing reading
  await page.getByRole("button", {
    name: /^Edit reading /,
  }).click();

  await expect(
    page.getByRole("heading", { name: "Edit Reading" })
  ).toBeVisible();

  await expect(
    page.locator("#glucose_value")
  ).toHaveValue("100");

  await page.locator("#glucose_value").fill("110");

  await screenshot(page, "06-edit-reading");

  await page.getByRole("button", {
    name: "Update Reading",
    exact: true,
  }).click();

  await verifyStats(page, 1, "110.0", 110, 110);

  // Verify persistence after refreshing.
  await page.reload();

  await selectReport(page, "daily", REPORT_DATE);

  await verifyStats(page, 1, "110.0", 110, 110);

  await expect(
    page.locator("table tbody tr")
  ).toHaveCount(1);

  // Delete reading and accept confirmation.
  page.once("dialog", (dialog) => dialog.accept());

  await page.getByRole("button", {
    name: /^Delete reading /,
  }).click();

  await verifyStats(page, 0, "—", "—", "—");

  await expect(
    page.getByText("No readings found", {
      exact: true,
    })
  ).toBeVisible();

  // Confirm deletion persists after refresh.
  await page.reload();

  await selectReport(page, "daily", REPORT_DATE);

  await verifyStats(page, 0, "—", "—", "—");

  // Logout
  await page.getByRole("button", {
    name: "Logout",
  }).click();

  await expect(page).toHaveURL(/\/login$/);

  await page.goto(`${BASE_URL}/dashboard`);

  await expect(page).toHaveURL(/\/login$/);
});

test("Redirect to login when authentication becomes invalid", async ({
  page,
  context,
}) => {
  await login(page, DEMO_EMAIL, DEMO_PASSWORD);

  await context.clearCookies();

  const unauthorizedResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/readings") &&
      response.status() === 401
  );

  await page.evaluate(async () => {
    const { getReadings } = await import(
      "/src/services/readingsApi.js"
    );

    try {
      await getReadings();
    } catch {
      // Expected unauthorized response.
    }
  });

  await unauthorizedResponse;

  await expect(page).toHaveURL(/\/login$/);
});

