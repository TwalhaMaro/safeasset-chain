import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import { getInspection } from "@/api/inspections";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate, formatDateTime } from "@/lib/formatters";

function DetailBlock({ label, value }) {
  return (
    <div className="rounded-2xl border border-app-line bg-white px-4 py-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">{label}</p>
      <p className="mt-2 text-sm leading-7 text-app-ink">{value || "Not recorded"}</p>
    </div>
  );
}

export function InspectionDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: "", inspection: null });

  useEffect(() => {
    document.title = "Inspection details | SafeAsset";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const inspection = await getInspection(id);
        if (!cancelled) {
          setState({ loading: false, error: "", inspection });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load this inspection.",
            inspection: null
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.loading) {
    return (
      <div className="space-y-3" aria-label="Loading inspection details">
        <LoadingSkeleton className="h-16 w-full" />
        <LoadingSkeleton className="h-72 w-full" />
      </div>
    );
  }

  if (state.error || !state.inspection) {
    return (
      <ErrorState
        title="Inspection unavailable"
        description={state.error || "This inspection record could not be found."}
        onAction={() => navigate("/inspections")}
        actionLabel="Back to inspections"
      />
    );
  }

  const { inspection } = state;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inspection record"
        title={inspection.inspectionCode}
        description={`Recorded ${formatDateTime(inspection.inspectionDate)}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button variant="secondary" onClick={() => navigate("/inspections")}>
              Back to list
            </Button>
          </>
        }
      />

      <section className="panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-app-ink">{inspection.asset.name}</p>
            <Link
              className="text-sm text-app-emerald hover:underline"
              to={`/assets/${inspection.asset.id}`}
            >
              {inspection.asset.assetCode}
            </Link>
          </div>
          <StatusBadge status={inspection.condition} />
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DetailBlock label="Technician" value={inspection.technician?.fullName} />
        <DetailBlock label="Inspection date" value={formatDate(inspection.inspectionDate)} />
        <DetailBlock label="Next inspection date" value={formatDate(inspection.nextInspectionDate)} />
        <DetailBlock label="Action taken" value={inspection.actionTaken} />
        <DetailBlock label="Recommendations" value={inspection.recommendations} />
        <DetailBlock label="Notes" value={inspection.notes} />
      </div>
    </div>
  );
}
