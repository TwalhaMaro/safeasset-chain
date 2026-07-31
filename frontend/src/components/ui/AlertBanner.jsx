import { Info } from "lucide-react";

export function AlertBanner({ title, description }) {
  return (
    <div className="rounded-3xl border border-app-line bg-[#f3f6f8] px-5 py-4">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-white p-2 text-app-navy">
          <Info className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-app-ink">{title}</p>
          <p className="mt-1 text-sm text-app-muted">{description}</p>
        </div>
      </div>
    </div>
  );
}
