import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { getPublicPassport } from "@/api/public";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Timeline } from "@/components/ui/Timeline";
import { formatDate } from "@/lib/formatters";
import { publicSystemNotice } from "@/lib/constants";

function PublicField({ label, value }) {
  return (
    <div className="rounded-2xl border border-app-line bg-white px-4 py-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">{label}</p>
      <p className="mt-2 text-sm font-medium text-app-ink">{value || "Not available"}</p>
    </div>
  );
}

export function PublicPassportPage() {
  const { assetCode } = useParams();
  const [state, setState] = useState({ loading: true, error: "", asset: null });

  useEffect(() => {
    document.title = `Passport ${assetCode} | SafeAsset`;
  }, [assetCode]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const asset = await getPublicPassport(assetCode);
        if (!cancelled) {
          setState({ loading: false, error: "", asset });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load the public passport.",
            asset: null
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [assetCode]);

  if (state.loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10" aria-label="Loading public passport">
        <LoadingSkeleton className="h-16 w-full" />
        <LoadingSkeleton className="h-80 w-full" />
      </div>
    );
  }

  if (state.error || !state.asset) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Public passport unavailable"
          description={state.error || "This asset could not be found."}
        />
      </div>
    );
  }

  const { asset } = state;
  const inspectionHistory = asset.recentInspections?.length
    ? asset.recentInspections
    : asset.latestInspection
      ? [asset.latestInspection]
      : [];
  const assetIntegrity = asset.integrity?.asset || asset.integrity;
  const inspectionIntegrity = asset.integrity?.latestInspection || null;
  const assetIntegrityStatus = assetIntegrity?.status || "NOT_ANCHORED";
  const inspectionIntegrityStatus = inspectionIntegrity?.status || "NOT_ANCHORED";
  const assetIntegrityTampered = assetIntegrityStatus === "TAMPERED";
  const inspectionIntegrityTampered = inspectionIntegrityStatus === "TAMPERED";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <section className="rounded-[2rem] bg-app-navy px-6 py-8 text-white shadow-panel sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-3xl bg-app-emerald text-white">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">
                  Institutional asset passport
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight">{asset.name}</h1>
              </div>
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              {publicSystemNotice}
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <div>
              <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">
                Operational
              </p>
              <StatusBadge status={asset.status} className="bg-white text-app-navy" />
            </div>
            <div>
              <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">
                Asset proof
              </p>
              <StatusBadge status={assetIntegrityStatus} className="bg-white text-app-navy" />
            </div>
            {asset.latestInspection ? (
              <div>
                <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">
                  Latest inspection
                </p>
                <StatusBadge
                  status={inspectionIntegrityStatus}
                  className="bg-white text-app-navy"
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <AlertBanner
        title="Centralized record notice"
        description={publicSystemNotice}
      />

      {assetIntegrityTampered ? (
        <div className="rounded-3xl border border-app-red/25 bg-app-redSoft px-5 py-4">
          <p className="text-sm font-black uppercase tracking-[0.14em] text-app-red">
            TAMPERING DETECTED
          </p>
          <p className="mt-2 text-sm text-app-red">
            The current database asset metadata does not match the immutable proof stored on Sepolia.
          </p>
        </div>
      ) : null}

      {inspectionIntegrityTampered ? (
        <div className="rounded-3xl border border-app-red/25 bg-app-redSoft px-5 py-4">
          <p className="text-sm font-black uppercase tracking-[0.14em] text-app-red">
            INSPECTION TAMPERING DETECTED
          </p>
          <p className="mt-2 text-sm text-app-red">
            The current database inspection record does not match the immutable proof stored on Sepolia.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <PublicField label="Asset code" value={asset.assetCode} />
        <PublicField label="Operational status" value={asset.status} />
        <PublicField
          label="Asset integrity status"
          value={assetIntegrityTampered ? "TAMPERING DETECTED" : assetIntegrityStatus}
        />
        <PublicField
          label="Latest inspection integrity"
          value={
            asset.latestInspection
              ? inspectionIntegrityTampered
                ? "TAMPERING DETECTED"
                : inspectionIntegrityStatus
              : "No inspection recorded"
          }
        />
        <PublicField label="Category" value={asset.category} />
        <PublicField label="Location" value={asset.location} />
        <PublicField label="Department" value={asset.department} />
        <PublicField label="Manufacturer" value={asset.manufacturer} />
        <PublicField label="Serial number" value={asset.serialNumber} />
        <PublicField
          label="Last inspection date"
          value={formatDate(asset.latestInspection?.inspectionDate)}
        />
        <PublicField
          label="Next inspection date"
          value={formatDate(asset.latestInspection?.nextInspectionDate)}
        />
      </div>

      <section className="panel p-6">
        <h2 className="text-xl font-semibold text-app-ink">Approved public description</h2>
        <p className="mt-3 text-sm leading-7 text-app-muted">
          {asset.description || "No public description has been provided for this asset."}
        </p>
      </section>

      <section className="panel p-6">
        <h2 className="text-xl font-semibold text-app-ink">Recent inspection history</h2>
        <div className="mt-5">
          {inspectionHistory.length ? (
            <Timeline items={inspectionHistory.map((item, index) => ({ id: `${item.inspectionCode}-${index}`, ...item }))} />
          ) : (
            <EmptyState
              title="No public inspection history available"
              description="This asset currently has no public inspection history entries."
            />
          )}
        </div>
      </section>
    </div>
  );
}
