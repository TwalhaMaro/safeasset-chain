import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-app-emerald text-white hover:bg-emerald-800 focus-visible:ring-app-emerald",
  secondary: "border border-app-line bg-app-surface text-app-ink hover:bg-app-surfaceMuted focus-visible:ring-app-navy",
  outline: "border border-app-line bg-app-surface text-app-ink hover:bg-app-surfaceMuted focus-visible:ring-app-navy",
  danger: "bg-app-red text-white hover:bg-red-800 focus-visible:ring-app-red",
  ghost: "text-app-muted hover:bg-app-surfaceMuted hover:text-app-ink focus-visible:ring-app-navy"
};

export function Button({
  as: Component = "button",
  children,
  className,
  variant = "primary",
  isLoading = false,
  disabled,
  type = "button",
  ...props
}) {
  const buttonProps = Component === "button" ? { type, disabled: disabled || isLoading } : {};
  return (
    <Component
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55",
        variants[variant],
        className
      )}
      {...buttonProps}
      {...props}
    >
      {isLoading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </Component>
  );
}
