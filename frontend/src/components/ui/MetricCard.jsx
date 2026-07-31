import { cn } from "@/lib/cn";

export function MetricCard({ label, value, accent = "emerald", detail, icon: Icon }) {
  const accentClasses = {
    emerald: "bg-app-emeraldSoft text-app-emerald",
    amber: "bg-app-amberSoft text-app-amber",
    red: "bg-app-redSoft text-app-red",
    navy: "bg-[#dbe7f2] text-app-navy"
  };

  return (
    <div className="panel p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-app-muted">{label}</p>
          <p className="mt-3 text-3xl font-semibold text-app-ink">{value}</p>
          {detail ? <p className="mt-2 text-sm text-app-muted">{detail}</p> : null}
        </div>
        {Icon ? (
          <div className={cn("rounded-2xl p-3", accentClasses[accent])}>
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
