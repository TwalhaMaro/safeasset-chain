import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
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
    title: "Record integrity verified",
    description: "The current inspection record matches its immutable blockchain proof.",
    icon: CheckCircle2,
    className: "border-emerald-300 bg-emerald-50 text-emerald-950",
    iconClassName: "bg-app-emerald text-white"
  },
  TAMPERED: {
    title: "Integrity alert",
    description:
      "The current inspection record does not match its previously recorded blockchain proof.",
    icon: ShieldAlert,
    className: "border-red-300 bg-red-50 text-red-950",
    iconClassName: "bg-app-red text-white"
  },
  UNAVAILABLE: {
    title: "Verification temporarily unavailable",
    description:
      "The blockchain verification service could not be reached. Operational information remains available.",
    icon: WifiOff,
    className: "border-amber-300 bg-amber-50 text-amber-950",
    iconClassName: "bg-amber-600 text-white"
  },
  NOT_ANCHORED: {
    title: "No blockchain proof available",
    description: "This record has not yet been anchored for independent integrity verification.",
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

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]">
        <details className="rounded-2xl border border-current/15 bg-white/70 p-4">
          <summary className="cursor-pointer text-sm font-black focus:outline-none focus-visible:ring-2 focus-visible:ring-current">
            Verification details
          </summary>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <HashCard label="Current record fingerprint" value={verification?.currentHash} />
            <HashCard label="On-chain proof" value={verification?.onChainHash} />
          </div>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="font-bold opacity-70">Inspection</dt><dd className="mt-1 break-all">{inspection?.inspectionCode || "Not available"}</dd></div>
            <div><dt className="font-bold opacity-70">Network</dt><dd className="mt-1">{verification?.network || "Sepolia"}</dd></div>
            <div><dt className="font-bold opacity-70">Transaction status</dt><dd className="mt-1">{verification?.blockchainStatus || "NOT_ANCHORED"}</dd></div>
            <div><dt className="font-bold opacity-70">Block number</dt><dd className="mt-1">{verification?.blockNumber ?? "Not recorded"}</dd></div>
            <div><dt className="font-bold opacity-70">Verified</dt><dd className="mt-1">{formatDateTime(verification?.checkedAt)}</dd></div>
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
    document.title = `Passport ${assetCode} | SafeAsset Chain`;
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
  const inspectionIntegrity = asset.integrity?.latestInspection || null;
  const overallIntegrityStatus = asset.integrity?.status || "NOT_ANCHORED";
  const inspectionIntegrityStatus = inspectionIntegrity?.status || "NOT_ANCHORED";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <section className="rounded-[2rem] bg-app-navy px-6 py-8 text-white shadow-panel sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-3xl bg-app-emerald"><ShieldCheck className="h-6 w-6" /></span>
              <div><p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">SafeAsset Chain / Asset Passport</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{asset.name}</h1></div>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">{publicSystemNotice}</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <div><p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">Equipment status</p><StatusBadge status={asset.status} className="bg-white text-app-navy" /></div>
            <div><p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-slate-300">Record integrity</p><StatusBadge status={overallIntegrityStatus} className="bg-white text-app-navy" /></div>
          </div>
        </div>
      </section>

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

      <VerificationReport inspection={asset.latestInspection} verification={inspectionIntegrity} assetCode={asset.assetCode} />

      <section className="panel p-6"><h2 className="text-xl font-semibold text-app-ink">About integrity verification</h2><p className="mt-3 text-sm leading-7 text-app-muted">SafeAsset Chain compares the current inspection with its independently recorded proof. A verified result confirms that the record has not changed since anchoring; it does not certify the accuracy of the original physical inspection.</p></section>

      <section className="panel p-6"><h2 className="text-xl font-semibold text-app-ink">Approved public description</h2><p className="mt-3 text-sm leading-7 text-app-muted">{asset.description || "No public description has been provided for this asset."}</p></section>

      <section className="panel p-6"><h2 className="text-xl font-semibold text-app-ink">Recent inspection history</h2><div className="mt-5">{inspectionHistory.length ? <Timeline items={inspectionHistory.map((item, index) => ({ id: `${item.inspectionCode}-${index}`, ...item, integrityStatus: index === 0 ? inspectionIntegrityStatus : null }))} /> : <EmptyState title="No inspection history available" description="No public inspection records are available for this asset." />}</div></section>
    </main>
  );
}
