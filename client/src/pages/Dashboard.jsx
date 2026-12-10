import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HeartPulse, LogOut } from "lucide-react";

import { useAuth } from "../context/useAuth.js";

import ReadingForm from "../components/ReadingForm";
import ReadingsTable from "../components/ReadingsTable";
import GlucoseStats from "../components/GlucoseStats";
import GlucoseChart from "../components/GlucoseChart";
import DateRangeFilter from "../components/DateRangeFilter";

import LoadingSpinner from "../components/LoadingSpinner";
import ErrorMessage from "../components/ErrorMessage";

import { filterReadingsByDate, getToday } from "../utils/glucoseAnalytics";

import { getReadings, deleteReading } from "../services/readingsApi";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingReading, setEditingReading] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // NEW: Default report type and selected date
  const [selectedRange, setSelectedRange] = useState("daily");
  const [selectedDate, setSelectedDate] = useState(getToday);

  // NEW: Filter readings according to report type and date
  const filteredReadings = filterReadingsByDate(
    readings,
    selectedRange,
    selectedDate,
  );

  const fetchReadings = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getReadings();

      setReadings(data.readings);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    getReadings()
      .then((data) => {
        if (active) {
          setReadings(data.readings);
        }
      })
      .catch((error) => {
        if (active) {
          setError(error.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleEdit = (reading) => {
    setEditingReading(reading);
  };

  const handleCancelEdit = () => {
    setEditingReading(null);
  };

  const handleReadingSaved = () => {
    setEditingReading(null);
    fetchReadings();
  };

  const handleDelete = async (id) => {
    if (deleting) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this reading?",
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setDeleteError("");

      await deleteReading(id);

      setEditingReading((current) => (current?.id === id ? null : current));

      await fetchReadings();
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-app-background">
      {/* Navigation bar */}
      <header className="bg-white border-b border-app-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HeartPulse className="text-primary" size={30} />

            <h1 className="text-2xl font-bold text-primary">Sweety</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold">{user?.name}</p>

              <p className="text-xs text-app-muted">My Account</p>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 border border-app-border rounded-lg px-3 py-2 text-sm hover:bg-slate-100 transition"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Welcome section */}
        <section>
          <h2 className="text-2xl sm:text-3xl font-bold text-app-text">
            Glucose Dashboard
          </h2>

          <p className="text-app-muted mt-1">
            Welcome, {user?.name}. Track and manage your blood sugar readings.
          </p>
        </section>

        {/* NEW: Report selection */}
        <DateRangeFilter
          selectedRange={selectedRange}
          onRangeChange={setSelectedRange}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
        />

        {/* Loading and error states */}
        {loading && (
          <LoadingSpinner message="Loading your glucose readings..." />
        )}

        {!loading && error && (
          <ErrorMessage message={error} onRetry={fetchReadings} />
        )}

        {/* Report statistics */}
        {!loading && !error && <GlucoseStats readings={filteredReadings} />}

        {/* Chart and reading form */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 min-w-0 bg-white rounded-2xl border border-app-border p-4 sm:p-6 shadow-sm">
            {!loading && !error && <GlucoseChart readings={filteredReadings} />}

            {loading && (
              <p className="text-app-muted">Waiting for readings...</p>
            )}

            {!loading && error && (
              <p className="text-app-muted">Chart temporarily unavailable.</p>
            )}
          </div>

          <div className="min-w-0 bg-white rounded-2xl border border-app-border p-4 sm:p-6 shadow-sm">
            <ReadingForm
              key={editingReading?.id ?? "new"}
              editingReading={editingReading}
              onCancelEdit={handleCancelEdit}
              onReadingAdded={handleReadingSaved}
            />
          </div>
        </section>

        {/* NEW: Daily report measurement details */}
        {!loading && !error && selectedRange === "daily" && (
          <section className="bg-white rounded-2xl border border-app-border p-4 sm:p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-app-text mb-4">
              Daily Report Details
            </h2>

            {filteredReadings.length === 0 ? (
              <p className="text-sm text-app-muted">
                No measurements recorded for this date.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredReadings.map((reading) => (
                  <div
                    key={reading.id}
                    className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl p-4"
                  >
                    <span className="text-sm font-medium">{reading.slot}</span>

                    <span className="font-semibold text-primary-dark">
                      {reading.glucose_value} mg/dL
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Complete reading history */}
        <section className="bg-white rounded-2xl border border-app-border p-4 sm:p-6 shadow-sm overflow-x-auto">
          {deleting && <LoadingSpinner message="Deleting reading..." />}

          {deleteError && <ErrorMessage message={deleteError} />}

          {/* NEW: Show all readings independently of report */}
          {!loading && !error && (
            <ReadingsTable
              readings={readings}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}

          {loading && <p className="text-app-muted">Loading history...</p>}

          {!loading && error && (
            <p className="text-app-muted">
              Reading history temporarily unavailable.
            </p>
          )}
        </section>

        <footer className="text-center text-sm text-app-muted py-4">
          Sweety — Blood Sugar Tracker
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
