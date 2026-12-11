
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  calculateGlucoseStats,
  getReportDateRange,
  filterReadingsByDate,
} from "../src/utils/glucoseAnalytics.js";

// Fixed dummy data for predictable test results.
const readings = [
  {
    glucose_value: 100,
    reading_date: "2026-12-11",
    slot: "Morning (fasting)",
  },
  {
    glucose_value: 150,
    reading_date: "2026-12-11",
    slot: "After breakfast",
  },
  {
    glucose_value: 140,
    reading_date: "2026-12-11",
    slot: "After lunch",
  },
  {
    glucose_value: 124,
    reading_date: "2026-12-11",
    slot: "After dinner",
  },
  {
    glucose_value: 120,
    reading_date: "2026-12-01",
    slot: "Morning (fasting)",
  },
  {
    glucose_value: 160,
    reading_date: "2026-12-05",
    slot: "After lunch",
  },
  {
    glucose_value: 180,
    reading_date: "2026-12-12",
    slot: "After breakfast",
  },
  {
    glucose_value: 90,
    reading_date: "2026-11-01",
    slot: "Morning (fasting)",
  },
  {
    glucose_value: 130,
    reading_date: "2026-11-15",
    slot: "After lunch",
  },
  {
    glucose_value: 170,
    reading_date: "2026-11-30",
    slot: "After dinner",
  },
  {
    glucose_value: 200,
    reading_date: "2026-10-31",
    slot: "After dinner",
  },
];

// DAILY REPORT

test("Daily report returns the correct date range", () => {
  assert.deepEqual(
    getReportDateRange("daily", "2026-12-11"),
    {
      startDate: "2026-12-11",
      endDate: "2026-12-11",
    }
  );
});

test("Daily report includes only the selected date", () => {
  const result = filterReadingsByDate(
    readings,
    "daily",
    "2026-12-11"
  );

  assert.equal(result.length, 4);

  assert.ok(
    result.every(
      (reading) => reading.reading_date === "2026-12-11"
    )
  );
});

test("Daily report calculates correct statistics", () => {
  const result = filterReadingsByDate(
    readings,
    "daily",
    "2026-12-11"
  );

  const stats = calculateGlucoseStats(result);

  assert.equal(stats.total, 4);
  assert.equal(stats.average, 128.5);
  assert.equal(stats.highest, 150);
  assert.equal(stats.lowest, 100);
});

test("Daily report preserves measurement slots", () => {
  const result = filterReadingsByDate(
    readings,
    "daily",
    "2026-12-11"
  );

  assert.deepEqual(
    result.map((reading) => reading.slot),
    [
      "Morning (fasting)",
      "After breakfast",
      "After lunch",
      "After dinner",
    ]
  );
});

// MONTH-TO-DATE REPORT

test("MTD starts on the first day of the selected month", () => {
  assert.deepEqual(
    getReportDateRange("mtd", "2026-12-11"),
    {
      startDate: "2026-12-01",
      endDate: "2026-12-11",
    }
  );
});

test("MTD excludes previous months and later dates", () => {
  const result = filterReadingsByDate(
    readings,
    "mtd",
    "2026-12-11"
  );

  assert.equal(result.length, 6);

  assert.ok(
    result.every(
      (reading) =>
        reading.reading_date >= "2026-12-01" &&
        reading.reading_date <= "2026-12-11"
    )
  );
});

test("MTD calculates correct statistics", () => {
  const result = filterReadingsByDate(
    readings,
    "mtd",
    "2026-12-11"
  );

  const stats = calculateGlucoseStats(result);

  assert.equal(stats.total, 6);
  assert.equal(stats.average, 132.3);
  assert.equal(stats.highest, 160);
  assert.equal(stats.lowest, 100);
});

// PREVIOUS MONTH REPORT

test("Monthly report selects the previous calendar month", () => {
  assert.deepEqual(
    getReportDateRange("monthly", "2026-12-11"),
    {
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    }
  );
});

test("Monthly report includes only previous month readings", () => {
  const result = filterReadingsByDate(
    readings,
    "monthly",
    "2026-12-11"
  );

  assert.equal(result.length, 3);

  assert.ok(
    result.every(
      (reading) => reading.reading_date.startsWith("2026-11")
    )
  );
});

test("Monthly report calculates correct statistics", () => {
  const result = filterReadingsByDate(
    readings,
    "monthly",
    "2026-12-11"
  );

  const stats = calculateGlucoseStats(result);

  assert.equal(stats.total, 3);
  assert.equal(stats.average, 130);
  assert.equal(stats.highest, 170);
  assert.equal(stats.lowest, 90);
});

// DATE EDGE CASES

test("January report correctly selects previous December", () => {
  assert.deepEqual(
    getReportDateRange("monthly", "2027-01-15"),
    {
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    }
  );
});

test("Monthly report handles leap-year February", () => {
  assert.deepEqual(
    getReportDateRange("monthly", "2024-03-15"),
    {
      startDate: "2024-02-01",
      endDate: "2024-02-29",
    }
  );
});

test("Monthly report handles normal February", () => {
  assert.deepEqual(
    getReportDateRange("monthly", "2026-03-15"),
    {
      startDate: "2026-02-01",
      endDate: "2026-02-28",
    }
  );
});

// EMPTY REPORT AND ROUNDING

test("Empty report returns no readings", () => {
  const result = filterReadingsByDate(
    readings,
    "daily",
    "2026-12-02"
  );

  assert.deepEqual(result, []);
});

test("Empty report returns safe statistics", () => {
  const stats = calculateGlucoseStats([]);

  assert.equal(stats.total, 0);
  assert.equal(stats.average, null);
  assert.equal(stats.highest, null);
  assert.equal(stats.lowest, null);
});

test("Average is rounded to one decimal place", () => {
  const sample = [100, 110, 120, 131, 142, 150].map(
    (value) => ({
      glucose_value: value,
      reading_date: "2026-12-11",
      slot: "Morning (fasting)",
    })
  );

  const stats = calculateGlucoseStats(sample);

  assert.equal(stats.average, 125.5);
});

test("Single reading produces correct statistics", () => {
  const stats = calculateGlucoseStats([readings[0]]);

  assert.equal(stats.total, 1);
  assert.equal(stats.average, 100);
  assert.equal(stats.highest, 100);
  assert.equal(stats.lowest, 100);
});

test("October 15 daily report", () => {
  assert.deepEqual(
    getReportDateRange("daily", "2026-10-15"),
    { startDate: "2026-10-15", endDate: "2026-10-15" }
  );
});

test("October 15 month-to-date report", () => {
  assert.deepEqual(
    getReportDateRange("mtd", "2026-10-15"),
    { startDate: "2026-10-01", endDate: "2026-10-15" }
  );
});

test("October report selects September", () => {
  assert.deepEqual(
    getReportDateRange("monthly", "2026-10-15"),
    { startDate: "2026-09-01", endDate: "2026-09-30" }
  );
});

test("MTD on first day includes only that day", () => {
  assert.deepEqual(
    getReportDateRange("mtd", "2026-12-01"),
    { startDate: "2026-12-01", endDate: "2026-12-01" }
  );
});

test("March 31 selects complete February", () => {
  assert.deepEqual(
    getReportDateRange("monthly", "2026-03-31"),
    { startDate: "2026-02-01", endDate: "2026-02-28" }
  );
});

test("January 2026 selects December 2025", () => {
  assert.deepEqual(
    getReportDateRange("monthly", "2026-01-15"),
    { startDate: "2025-12-01", endDate: "2025-12-31" }
  );
});

test("Empty MTD report", () => {
  assert.deepEqual(
    filterReadingsByDate(readings, "mtd", "2025-01-15"),
    []
  );
});

test("Empty monthly report", () => {
  assert.deepEqual(
    filterReadingsByDate(readings, "monthly", "2025-01-15"),
    []
  );
});
