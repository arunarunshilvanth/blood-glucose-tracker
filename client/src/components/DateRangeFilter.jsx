import { CalendarDays } from "lucide-react";

function DateRangeFilter({ selectedRange, onRangeChange }) {
  return (
    <div className="flex items-center gap-3 bg-white border border-app-border rounded-xl px-4 py-3 shadow-sm">
      <CalendarDays size={20} className="text-primary shrink-0" />

      <select
        aria-label="Filter readings by date"
        value={selectedRange}
        onChange={(e) => onRangeChange(e.target.value)}
        className="bg-transparent text-sm font-medium text-app-text outline-none cursor-pointer w-full focus-visible:ring-2 focus-visible:ring-primary"
      >
        <option value="all">All Time</option>
        <option value="7">Last 7 Days</option>
        <option value="30">Last 30 Days</option>
        <option value="90">Last 90 Days</option>
      </select>
    </div>
  );
}

export default DateRangeFilter;
