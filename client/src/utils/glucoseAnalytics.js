export function normalizeGlucose(value, unit) {
  const glucose = Number(value);

  return unit === "mmol/L"
    ? glucose * 18.0182
    : glucose;
}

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

  const sortedReadings = [...readings].sort(
    (a, b) =>
      new Date(b.measured_at) - new Date(a.measured_at)
  );

  const values = sortedReadings.map((reading) =>
    normalizeGlucose(
      reading.glucose_value,
      reading.unit
    )
  );

  const total = values.length;

  const sum = values.reduce(
    (acc, value) => acc + value,
    0
  );

  return {
    total,
    latest: Number(values[0].toFixed(2)),
    average: Number((sum / total).toFixed(2)),
    highest: Number(Math.max(...values).toFixed(2)),
    lowest: Number(Math.min(...values).toFixed(2)),
  };
}

// NEW: Filter readings by date range
export function filterReadingsByDate(readings, range) {
  if (range === "all") {
    return readings;
  }

  const now = new Date();
  const startDate = new Date(now);

  startDate.setDate(
    startDate.getDate() - Number(range)
  );

  return readings.filter((reading) => {
    const measuredAt = new Date(reading.measured_at);

    return measuredAt >= startDate && measuredAt <= now;
  });
}