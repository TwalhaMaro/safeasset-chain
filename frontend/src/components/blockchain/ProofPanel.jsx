import { ExternalLink } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatAddress, formatDateTime, formatHash } from "@/lib/formatters";

function Row({ label, value, href }) {
  return (
    <div className="rounded-2xl border border-app-line bg-white px-4 py-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">{label}</p>
      {href && value ? (
        <a
          className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-app-emerald hover:underline"
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          {value} <ExternalLink className="h-4 w-4" />
        </a>
      ) : (
        <p className="mt-2 text-sm font-medium text-app-ink">{value || "Not recorded"}</p>
      )}
    </div>
  );
}

export function ProofPanel({
  title,
  description,
  proof,
  currentHash,
  actions
}) {
  return (
    <section className="panel p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-app-ink">{title}</h2>
          {description ? <p className="mt-2 text-sm text-app-muted">{description}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={proof?.status || "NOT_ANCHORED"} />
          <StatusBadge status={proof?.verificationStatus || "NOT_CHECKED"} />
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Row label="Canonical version" value={proof?.canonicalVersion} />
        <Row label="Stored hash" value={formatHash(proof?.hash)} />
        {currentHash ? <Row label="Current hash" value={formatHash(currentHash)} /> : null}
        <Row label="Wallet" value={formatAddress(proof?.walletAddress)} />
        <Row
          label="Transaction"
          value={proof?.transactionHash ? formatHash(proof.transactionHash) : "Not recorded"}
          href={proof?.transactionUrl}
        />
        <Row label="Recorded on chain" value={formatDateTime(proof?.blockchainRecordedAt)} />
      </div>

      {proof?.blockchainError ? (
        <div className="mt-5 rounded-2xl border border-app-red/20 bg-app-redSoft px-4 py-3 text-sm text-app-red">
          {proof.blockchainError}
        </div>
      ) : null}

      {actions ? <div className="mt-5 flex flex-wrap gap-3">{actions}</div> : null}
    </section>
  );
}
