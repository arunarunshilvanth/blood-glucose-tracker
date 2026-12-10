import { History, Pencil, Trash2, ClipboardList } from "lucide-react";

// NEW: Format calendar dates without timezone shifts
function formatReadingDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function ReadingsTable({ readings, onEdit, onDelete }) {
  return (
    <div>
      {/* Table heading */}
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-primary-light text-primary-dark p-3 rounded-xl">
          <History size={22} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-app-text">
            Blood Sugar History
          </h2>

          <p className="text-sm text-app-muted">
            View and manage your recorded measurements
          </p>
        </div>
      </div>

      {readings.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-12 text-app-muted gap-3">
          <ClipboardList size={42} />

          <p className="font-medium">No readings found</p>

          <p className="text-sm text-center">
            Add a reading or select another date.
          </p>
        </div>
      ) : (
        /* Responsive table */
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-slate-50 text-app-muted">
              <tr>
                <th className="px-4 py-4 font-medium">S.No</th>

                {/* NEW: Fixed measurement unit */}
                <th className="px-4 py-4 font-medium">Glucose (mg/dL)</th>

                {/* NEW: Reading date */}
                <th className="px-4 py-4 font-medium">Date</th>

                {/* NEW: Measurement slot */}
                <th className="px-4 py-4 font-medium">Measurement Slot</th>

                <th className="px-4 py-4 font-medium">Actions</th>
              </tr>
            </thead>

            <tbody>
              {readings.map((reading, index) => (
                <tr
                  key={reading.id}
                  className="border-b border-app-border hover:bg-slate-50 transition"
                >
                  <td className="px-4 py-4 text-app-muted">{index + 1}</td>

                  <td className="px-4 py-4 font-semibold text-app-text">
                    {reading.glucose_value}
                  </td>

                  {/* NEW: Display reading date */}
                  <td className="px-4 py-4 text-app-muted">
                    {formatReadingDate(reading.reading_date)}
                  </td>

                  {/* NEW: Display measurement slot */}
                  <td className="px-4 py-4">
                    <span className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-xs font-medium">
                      {reading.slot}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      {/* Edit button */}
                      <button
                        type="button"
                        onClick={() => onEdit?.(reading)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition"
                        aria-label={`Edit reading ${reading.id}`}
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={() => onDelete?.(reading.id)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition"
                        aria-label={`Delete reading ${reading.id}`}
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Total records */}
      <div className="mt-4 text-xs text-app-muted">
        Showing {readings.length} readings
      </div>
    </div>
  );
}

export default ReadingsTable;
