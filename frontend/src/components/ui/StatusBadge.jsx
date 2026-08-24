import { AlertTriangle, CheckCircle2, Clock3, MinusCircle, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatLabel } from "@/lib/formatters";

const statusStyles = {
  SAFE: { icon: CheckCircle2, className: "bg-app-emeraldSoft text-emerald-900 ring-emerald-200" },
  WARNING: { icon: AlertTriangle, className: "bg-app-amberSoft text-amber-900 ring-amber-200" },
  UNSAFE: { icon: ShieldAlert, className: "bg-app-redSoft text-red-900 ring-red-200" },
  OVERDUE: { icon: Clock3, className: "bg-orange-100 text-orange-900 ring-orange-200" },
  DECOMMISSIONED: { icon: MinusCircle, className: "bg-slate-200 text-slate-700 ring-slate-300" },
  NOT_ANCHORED: { icon: MinusCircle, className: "bg-slate-100 text-slate-700 ring-slate-200" },
  PENDING: { icon: Clock3, className: "bg-amber-100 text-amber-900 ring-amber-200" },
  SUBMITTED: { icon: Clock3, className: "bg-sky-100 text-sky-900 ring-sky-200" },
  CONFIRMED: { icon: CheckCircle2, className: "bg-app-emeraldSoft text-emerald-900 ring-emerald-200" },
  FAILED: { icon: ShieldAlert, className: "bg-app-redSoft text-red-900 ring-red-200" },
  NOT_CHECKED: { icon: MinusCircle, className: "bg-slate-100 text-slate-700 ring-slate-200" },
  VERIFIED: { icon: CheckCircle2, className: "bg-app-emeraldSoft text-emerald-900 ring-emerald-200" },
  TAMPERED: { icon: ShieldAlert, className: "bg-app-redSoft text-red-900 ring-red-200" },
  UNAVAILABLE: { icon: AlertTriangle, className: "bg-app-amberSoft text-amber-900 ring-amber-200" },
  ADMIN: { icon: null, className: "bg-sky-100 text-sky-900 ring-sky-200" },
  TECHNICIAN: { icon: null, className: "bg-slate-100 text-slate-700 ring-slate-200" }
};

const statusLabels = {
  NOT_ANCHORED: "Not yet anchored",
  TAMPERED: "Tampering detected",
  UNAVAILABLE: "Verification unavailable"
};

export function StatusBadge({ status, className }) {
  const config = statusStyles[status] || statusStyles.DECOMMISSIONED;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide ring-1 ring-inset",
        config.className,
        className
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      {statusLabels[status] || formatLabel(status)}
    </span>
  );
}
