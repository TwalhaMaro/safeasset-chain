import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createAsset, getAsset, updateAsset } from "@/api/assets";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { assetStatuses } from "@/lib/constants";
import { formatDateInputValue } from "@/lib/formatters";
import { useToast } from "@/providers/ToastProvider";

const assetSchema = z.object({
  assetCode: z.string().trim().min(3, "Asset code is required."),
  name: z.string().trim().min(2, "Asset name is required."),
  category: z.string().trim().min(2, "Category is required."),
  serialNumber: z.string().trim().optional(),
  manufacturer: z.string().trim().optional(),
  department: z.string().trim().optional(),
  location: z.string().trim().optional(),
  installationDate: z.string().optional(),
  status: z.enum(assetStatuses),
  description: z.string().trim().optional()
});

function toPayload(values) {
  return {
    ...values,
    assetCode: values.assetCode.toUpperCase(),
    serialNumber: values.serialNumber || null,
    manufacturer: values.manufacturer || null,
    department: values.department || null,
    location: values.location || null,
    installationDate: values.installationDate || null,
    description: values.description || null
  };
}

export function AssetFormPage({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [state, setState] = useState({ loading: mode === "edit", error: "" });
  const title = useMemo(
    () => (mode === "edit" ? "Edit asset" : "Register a new asset"),
    [mode]
  );
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      assetCode: "",
      name: "",
      category: "",
      serialNumber: "",
      manufacturer: "",
      department: "",
      location: "",
      installationDate: "",
      status: "SAFE",
      description: ""
    }
  });

  useEffect(() => {
    document.title = `${title} | SafeAsset`;
  }, [title]);

  useEffect(() => {
    if (mode !== "edit") {
      return undefined;
    }

    let cancelled = false;

    async function load() {
      try {
        const asset = await getAsset(id);
        if (!cancelled) {
          reset({
            assetCode: asset.assetCode,
            name: asset.name,
            category: asset.category,
            serialNumber: asset.serialNumber || "",
            manufacturer: asset.manufacturer || "",
            department: asset.department || "",
            location: asset.location || "",
            installationDate: formatDateInputValue(asset.installationDate),
            status: asset.status,
            description: asset.description || ""
          });
          setState({ loading: false, error: "" });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load asset details."
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, mode, reset]);

  async function onSubmit(values) {
    try {
      const payload = toPayload(values);
      const asset =
        mode === "edit" ? await updateAsset(id, payload) : await createAsset(payload);
      toast.success(
        mode === "edit" ? "Asset record updated." : "Asset registered successfully."
      );
      navigate(`/assets/${asset.id}`);
    } catch (error) {
      setError("root", {
        message: error.response?.data?.error?.message || "Unable to save the asset."
      });
    }
  }

  if (state.loading) {
    return (
      <div className="space-y-3" aria-label="Loading asset form">
        <LoadingSkeleton className="h-16 w-full" />
        <LoadingSkeleton className="h-96 w-full" />
      </div>
    );
  }

  if (state.error) {
    return (
      <ErrorState
        title="Asset form unavailable"
        description={state.error}
        onAction={() => navigate("/assets")}
        actionLabel="Back to assets"
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={mode === "edit" ? "Asset maintenance" : "New record"}
        title={title}
        description="Capture the operational and location data required for centralized safety management."
        actions={
          <Button variant="secondary" onClick={() => navigate("/assets")}>
            Back to assets
          </Button>
        }
      />

      <form className="panel space-y-6 p-6" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="assetCode">
              Asset code
            </label>
            <Input id="assetCode" {...register("assetCode")} />
            {errors.assetCode ? (
              <p className="mt-2 text-sm text-app-red">{errors.assetCode.message}</p>
            ) : null}
          </div>
          <div>
            <label className="field-label" htmlFor="name">
              Asset name
            </label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="mt-2 text-sm text-app-red">{errors.name.message}</p> : null}
          </div>
          <div>
            <label className="field-label" htmlFor="category">
              Category
            </label>
            <Input id="category" {...register("category")} />
            {errors.category ? (
              <p className="mt-2 text-sm text-app-red">{errors.category.message}</p>
            ) : null}
          </div>
          <div>
            <label className="field-label" htmlFor="status">
              Status
            </label>
            <Select id="status" {...register("status")}>
              {assetStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="field-label" htmlFor="serialNumber">
              Serial number
            </label>
            <Input id="serialNumber" {...register("serialNumber")} />
          </div>
          <div>
            <label className="field-label" htmlFor="manufacturer">
              Manufacturer
            </label>
            <Input id="manufacturer" {...register("manufacturer")} />
          </div>
          <div>
            <label className="field-label" htmlFor="department">
              Department
            </label>
            <Input id="department" {...register("department")} />
          </div>
          <div>
            <label className="field-label" htmlFor="location">
              Location
            </label>
            <Input id="location" {...register("location")} />
          </div>
          <div>
            <label className="field-label" htmlFor="installationDate">
              Installation date
            </label>
            <Input id="installationDate" type="date" {...register("installationDate")} />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="description">
            Description
          </label>
          <Textarea id="description" {...register("description")} />
        </div>

        {errors.root ? (
          <div className="rounded-2xl border border-app-red/20 bg-app-redSoft px-4 py-3 text-sm text-app-red">
            {errors.root.message}
          </div>
        ) : null}

        <div className="flex flex-wrap justify-between gap-3">
          <Link className="text-sm font-semibold text-app-muted hover:text-app-ink" to="/assets">
            Cancel
          </Link>
          <Button type="submit" isLoading={isSubmitting}>
            {mode === "edit" ? "Save changes" : "Create asset"}
          </Button>
        </div>
      </form>
    </div>
  );
}
