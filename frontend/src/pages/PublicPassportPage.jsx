import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  FileSearch,
  Printer,
  ShieldAlert,
  ShieldCheck,
  WifiOff
} from "lucide-react";
import { getPublicPassport } from "@/api/public";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Timeline } from "@/components/ui/Timeline";
import { formatDate, formatDateTime, formatHash } from "@/lib/formatters";
import { publicSystemNotice } from "@/lib/constants";

const verificationStates = {
  VERIFIED: {
    title: "VERIFIED",
    description: "The local inspection record matches the immutable proof stored on Sepolia.",
    icon: CheckCircle2,
    className: "border-emerald-300 bg-emerald-50 text-emerald-950",
    iconClassName: "bg-app-emerald text-white"
  },
  TAMPERED: {
    title: "TAMPERING DETECTED",
    description:
      "The current database record no longer matches the immutable inspection proof recorded on Sepolia.",
    icon: ShieldAlert,
    className: "border-red-300 bg-red-50 text-red-950",
    iconClassName: "bg-app-red text-white"
  },
  UNAVAILABLE: {
    title: "VERIFICATION TEMPORARILY UNAVAILABLE",
    description: "The record could not be checked against Sepolia at this time.",
    icon: WifiOff,
    className: "border-amber-300 bg-amber-50 text-amber-950",
    iconClassName: "bg-amber-600 text-white"
  },
  NOT_ANCHORED: {
    title: "NOT YET ANCHORED",
    description: "No immutable Sepolia proof is available for this inspection yet.",
    icon: Clock3,
    className: "border-slate-300 bg-slate-50 text-slate-900",
    iconClassName: "bg-slate-600 text-white"
  }
};

function PublicField({ label, value }) {
  return (
    <div className="rounded-2xl border border-app-line bg-white px-4 py-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">{label}</p>
      <p className="mt-2 text-sm font-medium text-app-ink">{value || "Not available"}</p>
    </div>
  );
}

function HashCard({ label, value }) {
  const [copied, setCopied] = useState(false);

  async function copyHash() {
    if (!value || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(value);
    setCopied(true);
  }

  return (
    <div className="rounded-2xl border border-current/15 bg-white/75 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-black uppercase tracking-[0.14em] opacity-70">{label}</p>
        <button
          type="button"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-current/20 px-2.5 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-current"
          onClick={copyHash}
          disabled={!value}
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-3 break-all font-mono text-xs leading-6">{value || "Not available"}</p>
    </div>
  );
}

function VerificationReport({ inspection, verification, assetCode }) {
  const status = verification?.status || "NOT_ANCHORED";
  const presentation = verificationStates[status] || verificationStates.NOT_ANCHORED;
  const Icon = presentation.icon;
  const passportUrl =
    typeof window === "undefined"
      ? `/passport/${encodeURIComponent(assetCode)}`
      : `${window.location.origin}/passport/${encodeURIComponent(assetCode)}`;

  return (
    <section
      className={`verification-report rounded-[2rem] border-2 p-6 shadow-panel sm:p-8 ${presentation.className}`}
      aria-labelledby="verification-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="flex max-w-3xl items-start gap-4">
          <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${presentation.iconClassName}`}>
            <Icon className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] opacity-70">
              Latest inspection integrity
            </p>
            <h2 id="verification-heading" className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              {presentation.title}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 sm:text-base">
              {presentation.description}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="print-hidden inline-flex min-h-11 items-center gap-2 rounded-xl border border-current/25 bg-white/75 px-4 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-current"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" /> Print report
        </button>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <HashCard label="Current database hash" value={verification?.currentHash} />
        <HashCard label="Sepolia blockchain hash" value={verification?.onChainHash} />
      </div>

      <ol className="mt-6 grid gap-3 md:grid-cols-3" aria-label="Verification timeline">
        <li className="rounded-2xl bg-white/65 p-4">
          <FileSearch className="h-5 w-5" aria-hidden="true" />
          <p className="mt-3 text-sm font-black">1. Local record recalculated</p>
          <p className="mt-1 text-xs leading-5 opacity-75">Canonical inspection data was hashed again.</p>
        </li>
        <li className="rounded-2xl bg-white/65 p-4">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <p className="mt-3 text-sm font-black">2. Sepolia proof read</p>
          <p className="mt-1 text-xs leading-5 opacity-75">
            {status === "UNAVAILABLE" ? "The network read could not be completed." : "The immutable proof was requested from the registry."}
          </p>
        </li>
        <li className="rounded-2xl bg-white/65 p-4">
          <Icon className="h-5 w-5" aria-hidden="true" />
          <p className="mt-3 text-sm font-black">3. Integrity result</p>
          <p className="mt-1 text-xs leading-5 opacity-75">Checked {formatDateTime(verification?.checkedAt)}.</p>
        </li>
      </ol>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]">
        <details className="rounded-2xl border border-current/15 bg-white/70 p-4">
          <summary className="cursor-pointer text-sm font-black focus:outline-none focus-visible:ring-2 focus-visible:ring-current">
            Technical verification details
          </summary>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="font-bold opacity-70">Inspection</dt><dd className="mt-1 break-all">{inspection?.inspectionCode || "Not available"}</dd></div>
            <div><dt className="font-bold opacity-70">Network</dt><dd className="mt-1">{verification?.network || "Sepolia"}</dd></div>
            <div><dt className="font-bold opacity-70">Transaction status</dt><dd className="mt-1">{verification?.blockchainStatus || "NOT_ANCHORED"}</dd></div>
            <div><dt className="font-bold opacity-70">Block number</dt><dd className="mt-1">{verification?.blockNumber ?? "Not recorded"}</dd></div>
            <div>
              <dt className="font-bold opacity-70">Transaction reference</dt>
              <dd className="mt-1">
                {verification?.transactionUrl ? <a className="inline-flex items-center gap-1 font-bold underline" href={verification.transactionUrl} target="_blank" rel="noreferrer">{formatHash(verification.transactionHash)} <ExternalLink className="h-3.5 w-3.5" /></a> : "Not recorded"}
              </dd>
            </div>
            <div>
              <dt className="font-bold opacity-70">Contract reference</dt>
              <dd className="mt-1">
                {verification?.contractUrl ? <a className="inline-flex items-center gap-1 font-bold underline" href={verification.contractUrl} target="_blank" rel="noreferrer">{formatHash(verification.contractAddress)} <ExternalLink className="h-3.5 w-3.5" /></a> : "Not configured"}
              </dd>
            </div>
          </dl>
        </details>

        <div className="flex items-center gap-4 rounded-2xl bg-app-navy p-4 text-white">
          <div className="rounded-xl bg-white p-2">
            <QRCodeSVG value={passportUrl} size={82} level="M" aria-label="Public passport QR code" />
          </div>
          <div className="max-w-40">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-300">Verification QR</p>
            <p className="mt-2 text-xs leading-5 text-slate-300">Scan to reopen this live public report.</p>
          </div>
        </div>
      </div>
    </section>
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
        if (!cancelled) setState({ loading: false, error: "", asset });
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
    return () => { cancelled = true; };
  }, [assetCode]);

  if (state.loading) {
    return <div className="mx-auto max-w-5xl space-y-4 px-4 py-10" aria-label="Loading public passport"><LoadingSkeleton className="h-16 w-full" /><LoadingSkeleton className="h-80 w-full" /></div>;
  }
  if (state.error || !state.asset) {
    return <div className="mx-auto max-w-3xl px-4 py-12"><ErrorState title="Public passport unavailable" description={state.error || "This asset could not be found."} /></div>;
  }

  const { asset } = state;
  const inspectionHistory = asset.recentInspections?.length ? asset.recentInspections : asset.latestInspection ? [asset.latestInspection] : [];
  const assetIntegrity = asset.integrity?.asset || asset.integrity;
  const inspectionIntegrity = asset.integrity?.latestInspection || null;
  const assetIntegrityStatus = assetIntegrity?.status || "NOT_ANCHORED";
  const inspectionIntegrityStatus = inspectionIntegrity?.status || "NOT_ANCHORED";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <section className="rounded-[2rem] bg-app-navy px-6 py-8 text-white shadow-panel sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-3xl bg-app-emerald"><ShieldCheck className="h-6 w-6" /></span>
              <div><p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">Institutional asset passport</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{asset.name}</h1></div>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">{publicSystemNotice}</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <div><p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">Operational</p><StatusBadge status={asset.status} className="bg-white text-app-navy" /></div>
            <div><p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">Asset proof</p><StatusBadge status={assetIntegrityStatus} className="bg-white text-app-navy" /></div>
            {asset.latestInspection ? <div><p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">Latest inspection</p><StatusBadge status={inspectionIntegrityStatus} className="bg-white text-app-navy" /></div> : null}
          </div>
        </div>
      </section>

      <VerificationReport inspection={asset.latestInspection} verification={inspectionIntegrity} assetCode={asset.assetCode} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <PublicField label="Asset code" value={asset.assetCode} />
        <PublicField label="Operational status" value={asset.status} />
        <PublicField label="Category" value={asset.category} />
        <PublicField label="Location" value={asset.location} />
        <PublicField label="Department" value={asset.department} />
        <PublicField label="Manufacturer" value={asset.manufacturer} />
        <PublicField label="Serial number" value={asset.serialNumber} />
        <PublicField label="Last inspection date" value={formatDate(asset.latestInspection?.inspectionDate)} />
        <PublicField label="Next inspection date" value={formatDate(asset.latestInspection?.nextInspectionDate)} />
      </div>

      <section className="panel p-6"><h2 className="text-xl font-semibold text-app-ink">What verification means</h2><p className="mt-3 text-sm leading-7 text-app-muted">SafeAsset recalculates the current SQLite inspection record using its original canonical format, reads the immutable proof from the deployed SafeAssetRegistry on Sepolia, and compares the two hashes. A match proves that the database record has not changed since that proof was recorded; it does not prove that the original real-world inspection was truthful.</p></section>

      <section className="panel p-6"><h2 className="text-xl font-semibold text-app-ink">Approved public description</h2><p className="mt-3 text-sm leading-7 text-app-muted">{asset.description || "No public description has been provided for this asset."}</p></section>

      <section className="panel p-6"><h2 className="text-xl font-semibold text-app-ink">Inspection timeline</h2><div className="mt-5">{inspectionHistory.length ? <Timeline items={inspectionHistory.map((item, index) => ({ id: `${item.inspectionCode}-${index}`, ...item, integrityStatus: index === 0 ? inspectionIntegrityStatus : null }))} /> : <EmptyState title="No public inspection history available" description="This asset currently has no public inspection history entries." />}</div></section>
    </main>
  );
}
