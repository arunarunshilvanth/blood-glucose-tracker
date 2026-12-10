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
import { normalizeGlucose } from "../utils/glucoseAnalytics";

function GlucoseChart({ readings }) {
  const chartData = [...readings]
    .sort((a, b) => new Date(a.measured_at) - new Date(b.measured_at))
    .map((reading) => ({
      timestamp: new Date(reading.measured_at).getTime(),
      glucose: Number(
        normalizeGlucose(reading.glucose_value, reading.unit).toFixed(2),
      ),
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
            Glucose measurements over time
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-72 flex flex-col items-center justify-center text-app-muted gap-3">
          <Activity size={40} />

          <p>No readings available</p>

          <p className="text-sm text-center">
            Add a blood sugar reading to view your chart.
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

            <XAxis
              dataKey="timestamp"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(value) =>
                new Date(value).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })
              }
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

            <Tooltip
              labelFormatter={(value) =>
                new Date(value).toLocaleString("en-IN")
              }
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
