import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createInspection } from "@/api/inspections";
import { getAsset } from "@/api/assets";
import { TransactionProgressModal } from "@/components/blockchain/TransactionProgressModal";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getErrorMessage } from "@/lib/api";
import { blockchainEnabled } from "@/lib/constants";
import { formatDateInputValue } from "@/lib/formatters";
import { inspectionConditions } from "@/lib/constants";
import { anchorInspectionProof } from "@/lib/proofActions";
import { useToast } from "@/providers/ToastProvider";

const inspectionSchema = z
  .object({
    inspectionDate: z.string().min(1, "Inspection date is required."),
    condition: z.enum(inspectionConditions),
    actionTaken: z.string().trim().optional(),
    recommendations: z.string().trim().optional(),
    notes: z.string().trim().optional(),
    nextInspectionDate: z.string().optional()
  })
  .superRefine((value, context) => {
    if (value.nextInspectionDate && value.nextInspectionDate <= value.inspectionDate) {
      context.addIssue({
        code: "custom",
        path: ["nextInspectionDate"],
        message: "Next inspection date must be later than inspection date."
      });
    }
  });

export function InspectionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [assetState, setAssetState] = useState({ loading: true, error: "", asset: null });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [isSubmittingInspection, setIsSubmittingInspection] = useState(false);
  const [progress, setProgress] = useState({
    open: false,
    stepLabel: "",
    transactionHash: "",
    error: ""
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(inspectionSchema),
    defaultValues: {
      inspectionDate: formatDateInputValue(new Date()),
      condition: "SAFE",
      actionTaken: "",
      recommendations: "",
      notes: "",
      nextInspectionDate: ""
    }
  });

  useEffect(() => {
    document.title = "Record inspection | SafeAsset";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const asset = await getAsset(id);
        if (!cancelled) {
          setAssetState({ loading: false, error: "", asset });
        }
      } catch (error) {
        if (!cancelled) {
          setAssetState({
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load asset summary.",
            asset: null
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function submitInspection() {
    if (!pendingValues || isSubmittingInspection) {
      return;
    }

    try {
      setIsSubmittingInspection(true);
      const inspection = await createInspection({
        assetId: Number(id),
        inspectionDate: pendingValues.inspectionDate,
        condition: pendingValues.condition,
        actionTaken: pendingValues.actionTaken || null,
        recommendations: pendingValues.recommendations || null,
        notes: pendingValues.notes || null,
        nextInspectionDate: pendingValues.nextInspectionDate || null
      });

      if (!blockchainEnabled || assetState.asset.blockchain?.status !== "CONFIRMED") {
        toast.success("Inspection recorded locally.");
        navigate(`/inspections/${inspection.id}`);
        return;
      }

      setProgress({
        open: true,
        stepLabel: "Preparing Sepolia inspection proof.",
        transactionHash: "",
        error: ""
      });

      const result = await anchorInspectionProof(
        inspection.id,
        {
          inspectionCode: inspection.inspectionCode,
          assetCode: assetState.asset.assetCode,
          recordHash: inspection.blockchain.hash,
          condition: inspection.condition
        },
        (stepLabel) => {
          setProgress((current) => ({
            ...current,
            stepLabel
          }));
        }
      );

      setProgress((current) => ({
        ...current,
        transactionHash: result.transactionHash,
        stepLabel: "Sepolia proof confirmed successfully."
      }));
      toast.success("Inspection recorded and anchored on Sepolia.");
      navigate(`/inspections/${inspection.id}`);
    } catch (error) {
      const message = getErrorMessage(error, "Unable to save the inspection record.");
      setSubmitError(message);
      setProgress((current) => ({
        ...current,
        error: message
      }));
    } finally {
      setIsSubmittingInspection(false);
      setConfirmOpen(false);
    }
  }

  if (assetState.loading) {
    return (
      <div className="space-y-3" aria-label="Loading inspection form">
        <LoadingSkeleton className="h-16 w-full" />
        <LoadingSkeleton className="h-80 w-full" />
      </div>
    );
  }

  if (assetState.error || !assetState.asset) {
    return (
      <ErrorState
        title="Inspection form unavailable"
        description={assetState.error || "Unable to load the selected asset."}
        onAction={() => navigate("/assets")}
        actionLabel="Back to assets"
      />
    );
  }

  const { asset } = assetState;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inspection workflow"
        title={`Record inspection for ${asset.name}`}
        description="Create a new inspection record against the centralized asset register."
      />

      <section className="panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-app-ink">{asset.assetCode}</p>
            <p className="text-sm text-app-muted">
              {asset.department || "Department pending"} | {asset.location || "Location pending"}
            </p>
          </div>
          <StatusBadge status={asset.status} />
        </div>
      </section>

      {submitError ? (
        <div className="rounded-2xl border border-app-red/20 bg-app-redSoft px-4 py-3 text-sm text-app-red">
          {submitError}
        </div>
      ) : null}

      <form
        className="panel space-y-6 p-6"
        onSubmit={handleSubmit((values) => {
          setPendingValues(values);
          setConfirmOpen(true);
        })}
        noValidate
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="inspectionDate">
              Inspection date
            </label>
            <Input id="inspectionDate" type="date" {...register("inspectionDate")} />
            {errors.inspectionDate ? (
              <p className="mt-2 text-sm text-app-red">{errors.inspectionDate.message}</p>
            ) : null}
          </div>
          <div>
            <label className="field-label" htmlFor="condition">
              Condition
            </label>
            <Select id="condition" {...register("condition")}>
              {inspectionConditions.map((condition) => (
                <option key={condition} value={condition}>
                  {condition}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="actionTaken">
            Action taken
          </label>
          <Textarea id="actionTaken" {...register("actionTaken")} />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="recommendations">
              Recommendations
            </label>
            <Textarea id="recommendations" {...register("recommendations")} />
          </div>
          <div>
            <label className="field-label" htmlFor="notes">
              Notes
            </label>
            <Textarea id="notes" {...register("notes")} />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="nextInspectionDate">
            Next inspection date
          </label>
          <Input id="nextInspectionDate" type="date" {...register("nextInspectionDate")} />
          {errors.nextInspectionDate ? (
            <p className="mt-2 text-sm text-app-red">{errors.nextInspectionDate.message}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => navigate(`/assets/${asset.id}`)}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting || isSubmittingInspection}>
            Continue
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit inspection"
        description="This will create a new inspection record and may update the asset's current status."
        confirmLabel="Submit inspection"
        confirmVariant="primary"
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitInspection}
        isLoading={isSubmittingInspection}
      />

      <TransactionProgressModal
        open={progress.open}
        title="Sepolia inspection proof"
        description="The local inspection has been created. This step anchors the canonical SHA-256 proof to the deployed SafeAssetRegistry contract."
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
