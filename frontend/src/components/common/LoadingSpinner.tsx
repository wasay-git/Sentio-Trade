// ============================================================================
// SENTIO TRADE — REUSABLE LOADING SPINNER COMPONENT
// Consistent animated loading preview for data fetching and operations
// ============================================================================

"use client";

interface LoadingSpinnerProps {
  size?: "xs" | "sm" | "md" | "lg";
  label?: string;
  className?: string;
}

export function LoadingSpinner({
  size = "md",
  label,
  className = "",
}: LoadingSpinnerProps) {
  const sizeMap = {
    xs: "h-3.5 w-3.5 border-2",
    sm: "h-4 w-4 border-2",
    md: "h-6 w-6 border-2",
    lg: "h-10 w-10 border-3",
  };

  return (
    <div className={`flex flex-col items-center justify-center gap-2.5 ${className}`}>
      <div
        className={`${sizeMap[size]} animate-spin rounded-full border-indigo-500/25 border-t-indigo-500`}
        role="status"
        aria-label="loading"
      />
      {label && (
        <span className="text-xs font-mono text-slate-400 animate-pulse">
          {label}
        </span>
      )}
    </div>
  );
}
