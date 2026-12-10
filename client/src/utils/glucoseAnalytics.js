
// NEW: Measurement slot order
const SLOT_ORDER = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

// Get today's date in IST
export function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// Fixed mg/dL measurement unit
export function normalizeGlucose(value) {
  return Number(value);
}

// Calculate report statistics
export function calculateGlucoseStats(readings) {
  if (readings.length === 0) {
    return {
      total: 0,
      latest: null,
      average: null,
      highest: null,
      lowest: null,
    };
  }

  const sortedReadings = [...readings].sort((a, b) => {
    const dateComparison =
      b.reading_date.localeCompare(a.reading_date);

    if (dateComparison !== 0) {
      return dateComparison;
    }

    return (
      SLOT_ORDER.indexOf(b.slot) -
      SLOT_ORDER.indexOf(a.slot)
    );
  });

  const values = sortedReadings.map((reading) =>
    normalizeGlucose(reading.glucose_value)
  );

  const total = values.length;

  const sum = values.reduce(
    (acc, value) => acc + value,
    0
  );

  return {
    total,
    latest: values[0],
    average: Number((sum / total).toFixed(1)),
    highest: Math.max(...values),
    lowest: Math.min(...values),
  };
}

// NEW: Calculate the date range for each report
export function getReportDateRange(reportType, selectedDate) {
  // Daily report
  if (reportType === "daily") {
    return {
      startDate: selectedDate,
      endDate: selectedDate,
    };
  }

  // Month-to-date report
  if (reportType === "mtd") {
    return {
      startDate: `${selectedDate.slice(0, 7)}-01`,
      endDate: selectedDate,
    };
  }

  // Monthly report: previous calendar month
  if (reportType === "monthly") {
    const firstDay = new Date(
      `${selectedDate.slice(0, 7)}-01T00:00:00Z`
    );

    const previousMonthEnd = new Date(firstDay);

    previousMonthEnd.setUTCDate(0);

    const previousMonthStart = new Date(
      previousMonthEnd
    );

    previousMonthStart.setUTCDate(1);

    return {
      startDate: previousMonthStart
        .toISOString()
        .slice(0, 10),

      endDate: previousMonthEnd
        .toISOString()
        .slice(0, 10),
    };
  }

  return null;
}

// NEW: Filter readings for the selected report
export function filterReadingsByDate(
  readings,
  reportType,
  selectedDate = getToday()
) {
  const range = getReportDateRange(
    reportType,
    selectedDate
  );

  if (!range) {
    return readings;
  }

  return readings.filter((reading) => {
    return (
      reading.reading_date >= range.startDate &&
      reading.reading_date <= range.endDate
    );
  });
}
