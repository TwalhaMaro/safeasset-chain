import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import { getAsset } from "@/api/assets";
import { getInspection, getInspectionVerification, retryInspectionBlockchainProof } from "@/api/inspections";
import { ProofPanel } from "@/components/blockchain/ProofPanel";
import { TransactionProgressModal } from "@/components/blockchain/TransactionProgressModal";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getErrorMessage } from "@/lib/api";
import { blockchainEnabled } from "@/lib/constants";
import { anchorInspectionProof } from "@/lib/proofActions";
import { formatDate, formatDateTime } from "@/lib/formatters";
import { useToast } from "@/providers/ToastProvider";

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
  const toast = useToast();
  const [state, setState] = useState({
    loading: true,
    error: "",
    inspection: null,
    verification: null
  });
  const [progress, setProgress] = useState({
    open: false,
    stepLabel: "",
    transactionHash: "",
    error: ""
  });

  useEffect(() => {
    document.title = "Inspection details | SafeAsset";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [inspection, verification] = await Promise.all([
          getInspection(id),
          getInspectionVerification(id).catch(() => null)
        ]);
        if (!cancelled) {
          setState({ loading: false, error: "", inspection, verification });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load this inspection.",
            inspection: null,
            verification: null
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
  const effectiveVerificationStatus = state.verification?.status || inspection.blockchain.verificationStatus;
  const effectiveOnChainHash = state.verification?.onChainHash || inspection.blockchain.hash;
  const tamperingDetected = effectiveVerificationStatus === "TAMPERED";

  async function refreshInspection() {
    const [inspectionPayload, verification] = await Promise.all([
      getInspection(id),
      getInspectionVerification(id).catch(() => null)
    ]);
    setState({
      loading: false,
      error: "",
      inspection: inspectionPayload,
      verification
    });
  }

  async function handleRetryAnchoring() {
    try {
      if (blockchainEnabled) {
        const asset = await getAsset(inspection.assetId);
        if (asset.blockchain?.status !== "CONFIRMED") {
          throw new Error("This asset must be anchored on Sepolia before its inspections can be recorded on-chain.");
        }
      }

      setProgress({
        open: true,
        stepLabel: "Preparing the stored inspection proof for retry.",
        transactionHash: "",
        error: ""
      });

      const retryPayload = await retryInspectionBlockchainProof(id);
      const result = await anchorInspectionProof(id, retryPayload.proof, (stepLabel) => {
        setProgress((current) => ({
          ...current,
          stepLabel
        }));
      });

      setProgress((current) => ({
        ...current,
        transactionHash: result.transactionHash,
        stepLabel: "Sepolia proof confirmed successfully."
      }));
      await refreshInspection();
      toast.success("Inspection proof anchored on Sepolia.");
    } catch (error) {
      const message = getErrorMessage(error, "Inspection proof could not be anchored on Sepolia.");
      setProgress((current) => ({
        ...current,
        error: message
      }));
      toast.error(message);
    }
  }

  async function handleVerify() {
    try {
      await refreshInspection();
      toast.success("Inspection proof verification refreshed.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Inspection verification could not be refreshed."));
    }
  }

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

      <ProofPanel
        title="Blockchain proof"
        description="This proof compares the canonical inspection hash stored in SQLite with the proof recorded on the deployed SafeAssetRegistry contract."
        proof={{
          ...inspection.blockchain,
          hash: effectiveOnChainHash || inspection.blockchain.hash,
          verificationStatus: effectiveVerificationStatus
        }}
        currentHash={state.verification?.currentHash}
        storedHashLabel="On-chain hash"
        currentHashLabel="Current database hash"
        warningTitle={tamperingDetected ? "TAMPERING DETECTED" : ""}
        warningDescription={
          tamperingDetected
            ? "The current database inspection record does not match the immutable proof stored on Sepolia."
            : ""
        }
        actions={
          <>
            <Button variant="secondary" onClick={handleVerify}>
              Refresh verification
            </Button>
            {blockchainEnabled && inspection.blockchain.status !== "CONFIRMED" ? (
              <Button onClick={handleRetryAnchoring}>Retry Sepolia anchoring</Button>
            ) : null}
          </>
        }
      />

      <TransactionProgressModal
        open={progress.open}
        title="Sepolia inspection proof"
        description="This resubmits the stored local proof to MetaMask and waits for independent backend verification of the mined transaction."
        stepLabel={progress.stepLabel || "Waiting to begin."}
        transactionHash={progress.transactionHash}
        error={progress.error}
        onClose={() =>
          setProgress({
            open: false,
            stepLabel: "",
            transactionHash: "",
            error: ""
          })
        }
      />
    </div>
  );
}
