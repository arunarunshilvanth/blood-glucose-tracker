import { useState } from "react";
import {
  PlusCircle,
  Pencil,
  Save,
  X,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

import { createReading, updateReading } from "../services/readingsApi";

// NEW: Four allowed measurement slots
const VALID_SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

// NEW: Get today's date in IST
function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// NEW: Default form values
function getInitialFormData(editingReading) {
  return {
    glucose_value: editingReading?.glucose_value ?? "",
    reading_date: editingReading?.reading_date ?? getToday(),
    slot: editingReading?.slot ?? "",
  };
}

function ReadingForm({ onReadingAdded, editingReading, onCancelEdit }) {
  const [formData, setFormData] = useState(() =>
    getInitialFormData(editingReading),
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // NEW: Frontend validation
  const validateForm = () => {
    if (String(formData.glucose_value).trim() === "") {
      return "Please enter a glucose value.";
    }

    const value = Number(formData.glucose_value);

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      return "Value must be a whole number between 40 and 600 mg/dL.";
    }

    if (!formData.reading_date) {
      return "Please select a date.";
    }

    if (formData.reading_date > getToday()) {
      return "Date cannot be in the future.";
    }

    if (!VALID_SLOTS.includes(formData.slot)) {
      return "Please select a measurement slot.";
    }

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // NEW: Validate before calling the API
    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      // NEW: Match the updated backend fields
      const readingData = {
        glucose_value: Number(formData.glucose_value),
        reading_date: formData.reading_date,
        slot: formData.slot,
      };

      if (editingReading) {
        await updateReading(editingReading.id, readingData);
        setSuccess("Reading updated successfully");
      } else {
        await createReading(readingData);
        setSuccess("Reading added successfully");
      }

      setFormData(getInitialFormData(null));

      onReadingAdded?.();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full min-w-0 border border-app-border rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary-light transition";

  return (
    <div>
      {/* Form heading */}
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-primary-light text-primary-dark p-3 rounded-xl">
          {editingReading ? <Pencil size={22} /> : <PlusCircle size={22} />}
        </div>

        <div>
          <h2 className="text-lg font-semibold text-app-text">
            {editingReading ? "Edit Reading" : "Add Reading"}
          </h2>

          <p className="text-sm text-app-muted">
            Record your blood sugar level
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 bg-red-50 text-red-700 rounded-xl p-3 mb-4 text-sm"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Success message */}
      {success && (
        <div
          role="status"
          className="flex items-center gap-2 bg-green-50 text-green-700 rounded-xl p-3 mb-4 text-sm"
        >
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Glucose value */}
        <div>
          <label
            htmlFor="glucose_value"
            className="block text-sm font-medium mb-2"
          >
            Glucose Value (mg/dL)
          </label>

          <input
            id="glucose_value"
            type="number"
            name="glucose_value"
            value={formData.glucose_value}
            onChange={handleChange}
            min="40"
            max="600"
            step="1"
            placeholder="Enter glucose value"
            className={inputClass}
            disabled={loading}
            required
          />

          <p className="text-xs text-app-muted mt-2">
            Enter a whole number between 40 and 600 mg/dL.
          </p>
        </div>

        {/* NEW: Measurement date */}
        <div>
          <label
            htmlFor="reading_date"
            className="block text-sm font-medium mb-2"
          >
            Measurement Date
          </label>

          <input
            id="reading_date"
            type="date"
            name="reading_date"
            value={formData.reading_date}
            onChange={handleChange}
            max={getToday()}
            className={inputClass}
            disabled={loading}
            required
          />
        </div>

        {/* NEW: Measurement slot */}
        <div>
          <label htmlFor="slot" className="block text-sm font-medium mb-2">
            Measurement Slot
          </label>

          <select
            id="slot"
            name="slot"
            value={formData.slot}
            onChange={handleChange}
            className={inputClass}
            disabled={loading}
            required
          >
            <option value="">Select a measurement slot</option>

            {VALID_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>

          <p className="text-xs text-app-muted mt-2">
            Only one reading per slot per day is allowed.
          </p>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-primary-dark hover:bg-teal-800 text-white font-medium rounded-xl px-4 py-3 transition disabled:opacity-50"
        >
          {editingReading ? <Save size={18} /> : <PlusCircle size={18} />}

          {loading
            ? "Saving..."
            : editingReading
              ? "Update Reading"
              : "Add Reading"}
        </button>

        {/* Cancel edit button */}
        {editingReading && (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 border border-app-border rounded-xl px-4 py-3 text-sm hover:bg-slate-100 transition"
          >
            <X size={18} />
            Cancel
          </button>
        )}
      </form>
    </div>
  );
}

export default ReadingForm;
