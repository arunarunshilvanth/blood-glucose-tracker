import { LoaderCircle } from "lucide-react";

function LoadingSpinner({ message = "Loading..." }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center min-h-40 gap-3 py-8"
    >
      <LoaderCircle
        size={36}
        className="animate-spin text-primary"
        aria-hidden="true"
      />

      <p className="text-sm text-app-muted font-medium">{message}</p>
    </div>
  );
}

export default LoadingSpinner;
