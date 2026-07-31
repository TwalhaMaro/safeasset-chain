import { cn } from "@/lib/cn";
import { Input, Select, Textarea } from "./Field";

export { Input, Select, Textarea };

export function Field({ label, error, hint, required, children, htmlFor, className }) {
  return (
    <div className={cn(className)}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-1 text-app-red">*</span>}
      </label>
      {children}
      {error ? <p className="mt-1.5 text-sm font-medium text-app-red" role="alert">{error}</p> : hint ? <p className="mt-1.5 text-xs text-app-muted">{hint}</p> : null}
    </div>
  );
}
