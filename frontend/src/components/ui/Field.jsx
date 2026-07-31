import { forwardRef } from "react";
import { cn } from "@/lib/cn";

export const Input = forwardRef(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        "w-full rounded-2xl border border-app-line bg-white px-4 py-3 text-sm text-app-ink shadow-sm outline-none transition placeholder:text-app-muted/70 focus:border-app-emerald focus:ring-2 focus:ring-app-emerald/20",
        className
      )}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        "w-full rounded-2xl border border-app-line bg-white px-4 py-3 text-sm text-app-ink shadow-sm outline-none transition focus:border-app-emerald focus:ring-2 focus:ring-app-emerald/20",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "min-h-28 w-full rounded-2xl border border-app-line bg-white px-4 py-3 text-sm text-app-ink shadow-sm outline-none transition placeholder:text-app-muted/70 focus:border-app-emerald focus:ring-2 focus:ring-app-emerald/20",
        className
      )}
      {...props}
    />
  );
});
