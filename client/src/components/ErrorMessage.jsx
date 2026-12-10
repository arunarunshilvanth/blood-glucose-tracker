import { AlertCircle, RefreshCw } from "lucide-react";

function ErrorMessage({ message, onRetry }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 rounded-xl p-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          size={22}
          className="text-red-600 shrink-0"
          aria-hidden="true"
        />

        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-red-800">
            Something went wrong
          </h3>

          <p className="text-sm text-red-700 mt-1 break-words">{message}</p>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center gap-2 mt-3 px-3 py-2 bg-white border border-red-200 rounded-lg text-sm text-red-700 hover:bg-red-100 transition"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ErrorMessage;
