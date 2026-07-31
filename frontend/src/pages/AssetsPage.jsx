import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, FilePlus2, Pencil, ShieldCheck } from "lucide-react";
import { listAssets } from "@/api/assets";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input, Select } from "@/components/ui/Field";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { assetStatuses, defaultPageSize, roles } from "@/lib/constants";
import { formatDate } from "@/lib/formatters";
import { useAuth } from "@/providers/AuthProvider";

function AssetCard({ asset, canEdit }) {
  return (
    <div className="panel space-y-4 p-5 md:hidden">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-app-ink">{asset.name}</p>
          <p className="text-sm text-app-muted">{asset.assetCode}</p>
        </div>
        <StatusBadge status={asset.status} />
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-app-muted">Department</dt>
          <dd className="font-medium text-app-ink">{asset.department || "Not set"}</dd>
        </div>
        <div>
          <dt className="text-app-muted">Location</dt>
          <dd className="font-medium text-app-ink">{asset.location || "Not set"}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button as={Link} to={`/assets/${asset.id}`} variant="secondary">
          <Eye className="h-4 w-4" /> View
        </Button>
        {canEdit ? (
          <Button as={Link} to={`/assets/${asset.id}/edit`} variant="secondary">
            <Pencil className="h-4 w-4" /> Edit
          </Button>
        ) : null}
        <Button as={Link} to={`/assets/${asset.id}/inspect`}>
          <ShieldCheck className="h-4 w-4" /> Inspect
        </Button>
      </div>
    </div>
  );
}

export function AssetsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [state, setState] = useState({
    loading: true,
    error: "",
    assets: [],
    pagination: null
  });

  const filters = useMemo(
    () => ({
      page: Number(searchParams.get("page") || 1),
      pageSize: Number(searchParams.get("pageSize") || defaultPageSize),
      search: searchParams.get("search") || "",
      status: searchParams.get("status") || "",
      category: searchParams.get("category") || "",
      department: searchParams.get("department") || ""
    }),
    [searchParams]
  );

  useEffect(() => {
    document.title = "Assets | SafeAsset";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState((current) => ({ ...current, loading: true, error: "" }));

      try {
        const payload = await listAssets({
          page: filters.page,
          pageSize: filters.pageSize,
          ...(filters.search ? { search: filters.search } : {}),
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.category ? { category: filters.category } : {}),
          ...(filters.department ? { department: filters.department } : {})
        });

        if (!cancelled) {
          setState({
            loading: false,
            error: "",
            assets: payload.items,
            pagination: payload.pagination
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load assets.",
            assets: [],
            pagination: null
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [filters]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.set("page", "1");
    setSearchParams(next);
  }

  const columns = [
    {
      key: "identity",
      header: "Asset",
      render: (asset) => (
        <div>
          <p className="font-semibold text-app-ink">{asset.name}</p>
          <p className="text-xs uppercase tracking-[0.14em] text-app-muted">{asset.assetCode}</p>
        </div>
      )
    },
    {
      key: "status",
      header: "Status",
      render: (asset) => <StatusBadge status={asset.status} />
    },
    {
      key: "category",
      header: "Category",
      render: (asset) => (
        <div>
          <p>{asset.category}</p>
          <p className="text-xs text-app-muted">{asset.department || "Department pending"}</p>
        </div>
      )
    },
    {
      key: "location",
      header: "Location",
      render: (asset) => (
        <div>
          <p>{asset.location || "Not recorded"}</p>
          <p className="text-xs text-app-muted">
            Installed {formatDate(asset.installationDate)}
          </p>
        </div>
      )
    },
    {
      key: "actions",
      header: "Actions",
      render: (asset) => (
        <div className="flex flex-wrap gap-2">
          <Link className="text-sm font-semibold text-app-emerald hover:underline" to={`/assets/${asset.id}`}>
            View
          </Link>
          {user.role === roles.ADMIN ? (
            <Link className="text-sm font-semibold text-app-navy hover:underline" to={`/assets/${asset.id}/edit`}>
              Edit
            </Link>
          ) : null}
          <Link className="text-sm font-semibold text-app-red hover:underline" to={`/assets/${asset.id}/inspect`}>
            Inspect
          </Link>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Asset registry"
        title="Institution asset register"
        description="Search, review, and manage the current safety state of institutional equipment."
        actions={
          user.role === roles.ADMIN ? (
            <Button as={Link} to="/assets/new">
              <FilePlus2 className="h-4 w-4" /> Add asset
            </Button>
          ) : null
        }
      />

      <section className="panel p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="field-label" htmlFor="asset-search">
              Search
            </label>
            <Input
              id="asset-search"
              value={filters.search}
              placeholder="Asset code, name, department"
              onChange={(event) => updateFilter("search", event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="asset-status">
              Status
            </label>
            <Select
              id="asset-status"
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              <option value="">All statuses</option>
              {assetStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="field-label" htmlFor="asset-category">
              Category
            </label>
            <Input
              id="asset-category"
              value={filters.category}
              placeholder="Filter by category"
              onChange={(event) => updateFilter("category", event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="asset-department">
              Department
            </label>
            <Input
              id="asset-department"
              value={filters.department}
              placeholder="Filter by department"
              onChange={(event) => updateFilter("department", event.target.value)}
            />
          </div>
        </div>
      </section>

      {state.loading ? (
        <div aria-label="Loading assets" className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <LoadingSkeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      ) : state.error ? (
        <ErrorState
          title="Assets unavailable"
          description={state.error}
          onAction={() => window.location.reload()}
        />
      ) : state.assets.length ? (
        <>
          <div className="hidden md:block">
            <DataTable columns={columns} rows={state.assets} />
          </div>
          <div className="space-y-4 md:hidden">
            {state.assets.map((asset) => (
              <AssetCard key={asset.id} asset={asset} canEdit={user.role === roles.ADMIN} />
            ))}
          </div>
          <div className="panel">
            <Pagination
              pagination={state.pagination}
              onPageChange={(page) => {
                const next = new URLSearchParams(searchParams);
                next.set("page", String(page));
                setSearchParams(next);
              }}
            />
          </div>
        </>
      ) : (
        <EmptyState
          title="No assets matched these filters"
          description="Try broadening the search criteria or clearing one of the filters."
          actionLabel="Clear filters"
          onAction={() => setSearchParams({ page: "1", pageSize: String(defaultPageSize) })}
        />
      )}
    </div>
  );
}
