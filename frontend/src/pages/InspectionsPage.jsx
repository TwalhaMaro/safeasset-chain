import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { listInspections } from "@/api/inspections";
import { listUsers } from "@/api/users";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input, Select } from "@/components/ui/Field";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { inspectionConditions, roles } from "@/lib/constants";
import { formatDateTime } from "@/lib/formatters";
import { getErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";

export function InspectionsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filters, setFilters] = useState({
    page: 1,
    pageSize: 10,
    search: "",
    condition: "",
    technicianId: "",
    fromDate: "",
    toDate: ""
  });
  const deferredSearch = useDeferredValue(filters.search);
  const requestParams = useMemo(
    () => ({
      page: filters.page,
      pageSize: filters.pageSize,
      search: deferredSearch || undefined,
      technicianId: user.role === roles.ADMIN ? filters.technicianId || undefined : undefined,
      condition: filters.condition || undefined,
      fromDate: filters.fromDate || undefined,
      toDate: filters.toDate || undefined
    }),
    [
      deferredSearch,
      filters.condition,
      filters.fromDate,
      filters.page,
      filters.pageSize,
      filters.technicianId,
      filters.toDate,
      user.role
    ]
  );
  const [state, setState] = useState({
    isLoading: true,
    error: "",
    data: { items: [], pagination: null },
    technicians: []
  });

  useEffect(() => {
    document.title = "Inspections | SafeAsset";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const requests = [listInspections(requestParams)];
        if (user.role === roles.ADMIN) {
          requests.push(listUsers({ page: 1, pageSize: 50 }));
        }

        const [inspectionResponse, usersResponse] = await Promise.all(requests);

        if (!cancelled) {
          setState({
            isLoading: false,
            error: "",
            data: inspectionResponse,
            technicians:
              usersResponse?.items?.filter(
                (candidate) => candidate.role === roles.TECHNICIAN
              ) || []
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState((current) => ({
            ...current,
            isLoading: false,
            error: getErrorMessage(error, "Inspection history could not be loaded.")
          }));
        }
      }
    }

    setState((current) => ({ ...current, isLoading: true, error: "" }));
    load();

    return () => {
      cancelled = true;
    };
  }, [requestParams, user.role]);

  const columns = useMemo(
    () => [
      {
        key: "inspectionCode",
        header: "Inspection",
        render: (row) => (
          <div>
            <p className="font-semibold text-app-ink">{row.inspectionCode}</p>
            <p className="mt-1 text-sm text-app-muted">
              {formatDateTime(row.inspectionDate)}
            </p>
          </div>
        )
      },
      {
        key: "asset",
        header: "Asset",
        render: (row) => (
          <Link
            className="font-medium text-app-navy underline-offset-4 hover:underline"
            to={`/assets/${row.assetId}`}
          >
            {row.asset?.name || "Asset"} | {row.asset?.assetCode || "No code"}
          </Link>
        )
      },
      {
        key: "condition",
        header: "Condition",
        render: (row) => <StatusBadge status={row.condition} />
      },
      {
        key: "technician",
        header: "Technician",
        render: (row) => row.technician?.fullName || "Not assigned"
      },
      {
        key: "actions",
        header: "Actions",
        render: (row) => (
          <Button
            as={Link}
            to={`/inspections/${row.id}`}
            variant="secondary"
            className="min-h-9 px-3"
          >
            Details
          </Button>
        )
      }
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inspection history"
        title="Inspection records and follow-up"
        description="Filter the centralized inspection ledger by condition, date range, and assigned technician."
      />

      <div className="panel grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-5">
        <div>
          <label className="field-label" htmlFor="inspection-search">
            Search
          </label>
          <Input
            id="inspection-search"
            value={filters.search}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                page: 1,
                search: event.target.value
              }))
            }
            placeholder="Inspection code or asset name"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="inspection-condition">
            Condition
          </label>
          <Select
            id="inspection-condition"
            value={filters.condition}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                page: 1,
                condition: event.target.value
              }))
            }
          >
            <option value="">All conditions</option>
            {inspectionConditions.map((condition) => (
              <option key={condition} value={condition}>
                {condition}
              </option>
            ))}
          </Select>
        </div>

        {user.role === roles.ADMIN ? (
          <div>
            <label className="field-label" htmlFor="inspection-technician">
              Technician
            </label>
            <Select
              id="inspection-technician"
              value={filters.technicianId}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  page: 1,
                  technicianId: event.target.value
                }))
              }
            >
              <option value="">All technicians</option>
              {state.technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.fullName}
                </option>
              ))}
            </Select>
          </div>
        ) : null}

        <div>
          <label className="field-label" htmlFor="inspection-from-date">
            From date
          </label>
          <Input
            id="inspection-from-date"
            type="date"
            value={filters.fromDate}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                page: 1,
                fromDate: event.target.value
              }))
            }
          />
        </div>

        <div>
          <label className="field-label" htmlFor="inspection-to-date">
            To date
          </label>
          <Input
            id="inspection-to-date"
            type="date"
            value={filters.toDate}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                page: 1,
                toDate: event.target.value
              }))
            }
          />
        </div>
      </div>

      {state.isLoading ? (
        <div className="space-y-3">
          <LoadingSkeleton className="h-20 w-full" />
          <LoadingSkeleton className="h-20 w-full" />
        </div>
      ) : state.error ? (
        <ErrorState
          title="Inspections unavailable"
          description={state.error}
          onAction={() => navigate(0)}
        />
      ) : state.data.items.length === 0 ? (
        <EmptyState
          title="No inspection records found"
          description="Adjust the filters or record a new inspection from the asset register."
        />
      ) : (
        <>
          <div className="hidden lg:block">
            <DataTable columns={columns} rows={state.data.items} />
          </div>

          <div className="grid gap-4 lg:hidden">
            {state.data.items.map((inspection) => (
              <div key={inspection.id} className="panel p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-app-ink">
                      {inspection.inspectionCode}
                    </p>
                    <p className="mt-1 text-sm text-app-muted">
                      {formatDateTime(inspection.inspectionDate)}
                    </p>
                  </div>
                  <StatusBadge status={inspection.condition} />
                </div>
                <p className="mt-4 text-sm text-app-muted">
                  {inspection.asset?.name} | {inspection.asset?.assetCode}
                </p>
                <div className="mt-4">
                  <Button
                    as={Link}
                    to={`/inspections/${inspection.id}`}
                    variant="secondary"
                    className="min-h-9 px-3"
                  >
                    View details
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            pagination={state.data.pagination}
            onPageChange={(page) =>
              setFilters((current) => ({
                ...current,
                page
              }))
            }
          />
        </>
      )}
    </div>
  );
}
