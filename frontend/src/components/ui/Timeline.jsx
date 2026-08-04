import { formatDate } from "@/lib/formatters";
import { StatusBadge } from "./StatusBadge";

export function Timeline({ items }) {
  return (
    <ol className="space-y-0">
      {items.map((item, index) => (
        <li key={item.id || item.inspectionCode || index} className="relative grid grid-cols-[24px_1fr] gap-4 pb-7 last:pb-0">
          {index < items.length - 1 && <span className="absolute left-[11px] top-5 h-full w-px bg-app-line" />}
          <span className="relative mt-1 h-6 w-6 rounded-full border-4 border-app-surface bg-app-emerald ring-1 ring-app-line" />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold text-app-ink">{item.inspectionCode || "Inspection"}</p>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={item.condition} />
                {item.integrityStatus ? <StatusBadge status={item.integrityStatus} /> : null}
              </div>
            </div>
            <p className="mt-1 text-sm text-app-muted">{formatDate(item.inspectionDate)}</p>
            {item.actionTaken && <p className="mt-2 text-sm leading-6 text-app-ink">{item.actionTaken}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
