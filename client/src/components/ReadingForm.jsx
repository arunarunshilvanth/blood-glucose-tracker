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

function formatLocalDate(date) {
  const localDate = new Date(date);

  localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset());

  return localDate.toISOString().slice(0, 16);
}

function ReadingForm({ onReadingAdded, editingReading, onCancelEdit }) {
  const [formData, setFormData] = useState({
    glucose_value: editingReading?.glucose_value ?? "",
    unit: editingReading?.unit ?? "mg/dL",
    measured_at: editingReading
      ? formatLocalDate(editingReading.measured_at)
      : "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const readingData = {
        glucose_value: Number(formData.glucose_value),
        unit: formData.unit,
        measured_at: new Date(formData.measured_at).toISOString(),
      };

      if (editingReading) {
        await updateReading(editingReading.id, readingData);
        setSuccess("Reading updated successfully");
      } else {
        await createReading(readingData);
        setSuccess("Reading added successfully");
      }

      setFormData({
        glucose_value: "",
        unit: "mg/dL",
        measured_at: "",
      });

      onReadingAdded?.();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // NEW: Reusable input styling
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

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Glucose value */}
        <div>
          <label
            htmlFor="glucose_value"
            className="block text-sm font-medium mb-2"
          >
            Glucose Value
          </label>

          <input
            id="glucose_value"
            type="number"
            name="glucose_value"
            value={formData.glucose_value}
            onChange={handleChange}
            min="0.01"
            max="9999.99"
            step="0.01"
            placeholder="Enter glucose value"
            className={inputClass}
            required
          />
        </div>

        {/* Measurement unit */}
        <div>
          <label htmlFor="unit" className="block text-sm font-medium mb-2">
            Measurement Unit
          </label>

          <select
            id="unit"
            name="unit"
            value={formData.unit}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="mg/dL">mg/dL</option>
            <option value="mmol/L">mmol/L</option>
          </select>
        </div>

        {/* Measurement date */}
        <div>
          <label
            htmlFor="measured_at"
            className="block text-sm font-medium mb-2"
          >
            Measurement Date and Time
          </label>

          <input
            id="measured_at"
            type="datetime-local"
            name="measured_at"
            value={formData.measured_at}
            onChange={handleChange}
            className={inputClass}
            required
          />
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-primary-dark hover:bg-teal-800 text-white font-medium rounded-xl px-4 py-3 transition"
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
