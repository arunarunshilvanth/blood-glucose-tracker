import { CalendarDays } from "lucide-react";

import { getToday, getReportDateRange } from "../utils/glucoseAnalytics";

function formatDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function DateRangeFilter({
  selectedRange,
  onRangeChange,
  selectedDate,
  onDateChange,
}) {
  const reportRange = getReportDateRange(selectedRange, selectedDate);

  const inputClass =
    "w-full border border-app-border rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary-light";

  return (
    <div className="bg-white border border-app-border rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2 text-app-text font-medium">
        <CalendarDays size={18} />
        Report Settings
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* NEW: Selected report date */}
        <div>
          <label
            htmlFor="report_date"
            className="block text-sm font-medium mb-2"
          >
            Select Date
          </label>

          <input
            id="report_date"
            type="date"
            value={selectedDate}
            max={getToday()}
            onChange={(e) => {
              const date = e.target.value;

              if (date && date <= getToday()) {
                onDateChange(date);
              }
            }}
            className={inputClass}
          />
        </div>

        {/* NEW: Assignment-specific report types */}
        <div>
          <label
            htmlFor="report_type"
            className="block text-sm font-medium mb-2"
          >
            Report Type
          </label>

          <select
            id="report_type"
            value={selectedRange}
            onChange={(e) => onRangeChange(e.target.value)}
            className={inputClass}
          >
            <option value="daily">Daily</option>
            <option value="mtd">Month-to-date</option>
            <option value="monthly">Monthly (Previous Month)</option>
          </select>
        </div>
      </div>

      {/* NEW: Display the actual report period */}
      {reportRange && (
        <p className="text-xs text-app-muted">
          Report period: {formatDate(reportRange.startDate)}
          {reportRange.startDate !== reportRange.endDate &&
            ` – ${formatDate(reportRange.endDate)}`}
        </p>
      )}
    </div>
  );
}

export default DateRangeFilter;
