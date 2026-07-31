export function LoadingSkeleton({ className = "h-6 w-full" }) {
  return <div className={`animate-pulse rounded-2xl bg-app-surfaceMuted ${className}`} />;
}
