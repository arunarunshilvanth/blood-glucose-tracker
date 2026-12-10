import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { Activity } from "lucide-react";

// NEW: Correct measurement slot order
const SLOT_ORDER = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

function formatDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function GlucoseChart({ readings }) {
  // NEW: Sort readings by date and measurement slot
  const chartData = [...readings]
    .sort((a, b) => {
      const dateComparison = a.reading_date.localeCompare(b.reading_date);

      if (dateComparison !== 0) {
        return dateComparison;
      }

      return SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot);
    })
    .map((reading) => ({
      date: formatDate(reading.reading_date),
      slot: reading.slot,
      glucose: Number(reading.glucose_value),
      label: `${formatDate(reading.reading_date)} - ${reading.slot}`,
    }));

  return (
    <div className="w-full min-w-0">
      {/* Chart heading */}
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-primary-light text-primary-dark p-3 rounded-xl">
          <Activity size={22} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-app-text">
            Blood Sugar Trend
          </h2>

          <p className="text-sm text-app-muted">
            Glucose measurements for the selected report
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-72 flex flex-col items-center justify-center text-app-muted gap-3">
          <Activity size={40} />

          <p>No readings available</p>

          <p className="text-sm text-center">
            Add a reading or select another report date.
          </p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart
            data={chartData}
            margin={{
              top: 10,
              right: 15,
              left: 0,
              bottom: 10,
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e2e8f0"
              vertical={false}
            />

            {/* NEW: Display calendar dates */}
            <XAxis
              dataKey="label"
              tickFormatter={(value) => value.split(" - ")[0]}
              tick={{ fontSize: 12, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              minTickGap={25}
            />

            <YAxis
              tick={{ fontSize: 12, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              width={45}
              domain={[0, "auto"]}
            />

            {/* NEW: Show date and slot in tooltip */}
            <Tooltip
              formatter={(value) => [`${value} mg/dL`, "Glucose"]}
              contentStyle={{
                backgroundColor: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "12px",
              }}
            />

            <Line
              type="linear"
              dataKey="glucose"
              stroke="#0d9488"
              strokeWidth={3}
              dot={{
                r: 4,
                fill: "#0d9488",
                stroke: "#ffffff",
                strokeWidth: 2,
              }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}

      <p className="text-xs text-app-muted text-center mt-3">
        Glucose values displayed in mg/dL
      </p>
    </div>
  );
}

export default GlucoseChart;
