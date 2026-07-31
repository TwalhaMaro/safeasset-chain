import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ExternalLink, FilePenLine, Printer, ShieldCheck } from "lucide-react";
import { getAsset, getAssetInspections } from "@/api/assets";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { QRCodeCard } from "@/components/ui/QRCodeCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Timeline } from "@/components/ui/Timeline";
import { formatDate } from "@/lib/formatters";
import { isUpcomingInspection } from "@/lib/insights";
import { roles } from "@/lib/constants";
import { useAuth } from "@/providers/AuthProvider";

function DetailItem({ label, value }) {
  return (
    <div className="rounded-2xl border border-app-line bg-white px-4 py-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">{label}</p>
      <p className="mt-2 text-sm font-medium text-app-ink">{value || "Not recorded"}</p>
    </div>
  );
}

export function AssetDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [state, setState] = useState({
    loading: true,
    error: "",
    asset: null,
    inspections: []
  });

  useEffect(() => {
    document.title = "Asset passport | SafeAsset";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [asset, inspectionPayload] = await Promise.all([
          getAsset(id),
          getAssetInspections(id, { page: 1, pageSize: 20 })
        ]);

        if (!cancelled) {
          setState({
            loading: false,
            error: "",
            asset,
            inspections: inspectionPayload.items
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load this asset.",
            asset: null,
            inspections: []
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const upcomingInspection = useMemo(() => {
    const candidate = state.inspections.find((inspection) =>
      isUpcomingInspection(inspection.nextInspectionDate)
    );
    return candidate || null;
  }, [state.inspections]);

  if (state.loading) {
    return (
      <div className="space-y-3" aria-label="Loading asset details">
        <LoadingSkeleton className="h-16 w-full" />
        <LoadingSkeleton className="h-96 w-full" />
      </div>
    );
  }

  if (state.error || !state.asset) {
    return (
      <ErrorState
        title="Asset details unavailable"
        description={state.error || "This asset could not be found."}
        onAction={() => navigate("/assets")}
        actionLabel="Back to assets"
      />
    );
  }

  const { asset } = state;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Digital equipment passport"
        title={asset.name}
        description={`${asset.assetCode} | ${asset.category}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Printable view
            </Button>
            <Button onClick={() => navigate(`/assets/${asset.id}/inspect`)}>
              <ShieldCheck className="h-4 w-4" /> Record inspection
            </Button>
            {user.role === roles.ADMIN ? (
              <Button
                variant="secondary"
                onClick={() => navigate(`/assets/${asset.id}/edit`)}
              >
                <FilePenLine className="h-4 w-4" /> Edit
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-6">
          <div className="panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">
                  Current safety state
                </p>
                <div className="mt-3">
                  <StatusBadge status={asset.status} />
                </div>
              </div>
              <Link
                className="inline-flex items-center gap-2 text-sm font-semibold text-app-emerald hover:underline"
                to={`/passport/${asset.assetCode}`}
              >
                Public passport <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <DetailItem label="Asset code" value={asset.assetCode} />
            <DetailItem label="Department" value={asset.department} />
            <DetailItem label="Location" value={asset.location} />
            <DetailItem label="Manufacturer" value={asset.manufacturer} />
            <DetailItem label="Serial number" value={asset.serialNumber} />
            <DetailItem label="Installation date" value={formatDate(asset.installationDate)} />
          </div>

          <div className="panel p-6">
            <h2 className="text-xl font-semibold text-app-ink">Description</h2>
            <p className="mt-3 text-sm leading-7 text-app-muted">
              {asset.description || "No additional description has been recorded for this asset."}
            </p>
          </div>

          <div className="panel p-6">
            <h2 className="text-xl font-semibold text-app-ink">Maintenance and inspection timeline</h2>
            <div className="mt-5">
              {state.inspections.length ? (
                <Timeline items={state.inspections} />
              ) : (
                <EmptyState
                  title="No inspections recorded"
                  description="This asset does not yet have a recorded inspection history."
                />
              )}
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <QRCodeCard assetCode={asset.assetCode} />
          {upcomingInspection ? (
            <AlertBanner
              title="Upcoming inspection scheduled"
              description={`Next inspection is due on ${formatDate(
                upcomingInspection.nextInspectionDate
              )}.`}
            />
          ) : (
            <AlertBanner
              title="No upcoming inspection scheduled"
              description="Review the current inspection history and schedule the next maintenance event if needed."
            />
          )}
          <div className="panel p-6">
            <h2 className="text-xl font-semibold text-app-ink">Latest inspection</h2>
            {asset.latestInspection ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm font-semibold text-app-ink">
                  {asset.latestInspection.inspectionCode}
                </p>
                <p className="text-sm text-app-muted">
                  Recorded on {formatDate(asset.latestInspection.inspectionDate)}
                </p>
                <StatusBadge status={asset.latestInspection.condition} />
              </div>
            ) : (
              <p className="mt-4 text-sm text-app-muted">
                No inspection has been logged for this asset yet.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
