import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  PieChart as PieChartIcon,
  ShieldCheck,
  Siren,
  Wrench
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { getDashboardSummary, getRecentActivity } from "@/api/dashboard";
import { listAssets } from "@/api/assets";
import { listInspections } from "@/api/inspections";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  dashboardAssetSampleSize,
  roles
} from "@/lib/constants";
import { formatCount, formatDateTime } from "@/lib/formatters";
import {
  buildInspectionTrend,
  buildStatusDistribution,
  isUpcomingInspection,
  sortAttentionAssets
} from "@/lib/insights";
import { useAuth } from "@/providers/AuthProvider";

const chartColors = {
  SAFE: "#0f7a62",
  WARNING: "#b26b00",
  UNSAFE: "#b33a2f",
  OVERDUE: "#d97706",
  DECOMMISSIONED: "#64748b"
};

export function DashboardPage() {
  const { user } = useAuth();
  const [state, setState] = useState({
    loading: true,
    error: "",
    summary: null,
    recentActivity: [],
    assets: [],
    inspections: []
  });

  useEffect(() => {
    document.title = "Dashboard | SafeAsset";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState((current) => ({ ...current, loading: true, error: "" }));

      try {
        const [summary, recentActivity, assetPage, inspectionPage] = await Promise.all([
          getDashboardSummary(),
          getRecentActivity(),
          listAssets({ page: 1, pageSize: dashboardAssetSampleSize }),
          listInspections({ page: 1, pageSize: dashboardAssetSampleSize })
        ]);

        if (!cancelled) {
          setState({
            loading: false,
            error: "",
            summary,
            recentActivity,
            assets: assetPage.items,
            inspections: inspectionPage.items
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState((current) => ({
            ...current,
            loading: false,
            error: error.response?.data?.error?.message || "Unable to load dashboard data."
          }));
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const statusDistribution = useMemo(
    () => buildStatusDistribution(state.assets),
    [state.assets]
  );
  const inspectionTrend = useMemo(
    () => buildInspectionTrend(state.inspections),
    [state.inspections]
  );
  const attentionAssets = useMemo(
    () =>
      sortAttentionAssets(
        state.assets.filter((asset) => ["UNSAFE", "OVERDUE", "WARNING"].includes(asset.status))
      ).slice(0, 5),
    [state.assets]
  );
  const dueSoonAssets = useMemo(
    () =>
      state.assets.filter((asset) =>
        isUpcomingInspection(asset.latestInspection?.nextInspectionDate)
      ),
    [state.assets]
  );

  if (state.loading) {
    return (
      <div className="space-y-6" aria-label="Loading dashboard">
        <LoadingSkeleton className="h-28 w-full" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <LoadingSkeleton key={index} className="h-40 w-full" />
          ))}
        </div>
        <LoadingSkeleton className="h-96 w-full" />
      </div>
    );
  }

  if (state.error) {
    return (
      <ErrorState
        title="Dashboard unavailable"
        description={state.error}
        onAction={() => window.location.reload()}
      />
    );
  }

  const quickActions = [
    { label: "Review assets", to: "/assets" },
    { label: "Log inspection", to: "/inspections" },
    ...(user.role === roles.ADMIN ? [{ label: "Register asset", to: "/assets/new" }] : [])
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Equipment management"
        title="Operational safety dashboard"
        description="Monitor asset readiness, inspection throughput, and attention hotspots across the institution."
        actions={quickActions.map((action) => (
          <Button key={action.to} as={Link} to={action.to}>
            {action.label}
          </Button>
        ))}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total assets"
          value={formatCount(state.summary.totalAssets)}
          detail="Assets tracked in the institution database"
          icon={ShieldCheck}
          accent="navy"
        />
        <MetricCard
          label="Safe assets"
          value={formatCount(state.summary.safeAssets)}
          detail={`${formatCount(dueSoonAssets.length)} due soon`}
          icon={PieChartIcon}
          accent="emerald"
        />
        <MetricCard
          label="Overdue or unsafe"
          value={formatCount(state.summary.overdueAssets + state.summary.unsafeAssets)}
          detail="Immediate follow-up recommended"
          icon={Siren}
          accent="red"
        />
        <MetricCard
          label="Upcoming inspections"
          value={formatCount(state.summary.upcomingInspections)}
          detail={`${formatCount(state.summary.totalInspections)} total inspections logged`}
          icon={CalendarClock}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="panel p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-app-ink">Status distribution</h2>
              <p className="mt-2 text-sm text-app-muted">
                Snapshot of current operational states derived from the live backend.
              </p>
            </div>
          </div>
          <div className="mt-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={112}
                  paddingAngle={3}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={chartColors[entry.name] || "#12283a"} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="text-xl font-semibold text-app-ink">Inspection trend</h2>
          <p className="mt-2 text-sm text-app-muted">
            Monthly inspection activity aggregated client-side from the backend list endpoint.
          </p>
          <div className="mt-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inspectionTrend}>
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="inspections" fill="#12283a" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="panel p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-app-ink">Assets requiring attention</h2>
              <p className="mt-2 text-sm text-app-muted">
                Unsafe, overdue, and warning assets prioritized for action.
              </p>
            </div>
            <Button as={Link} to="/assets" variant="secondary">
              Review all assets
            </Button>
          </div>
          <div className="mt-5 space-y-3">
            {attentionAssets.length ? (
              attentionAssets.map((asset) => (
                <Link
                  key={asset.id}
                  to={`/assets/${asset.id}`}
                  className="flex flex-col gap-3 rounded-2xl border border-app-line bg-white px-4 py-4 transition hover:border-app-emerald hover:shadow-soft md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="text-lg font-semibold text-app-ink">{asset.name}</p>
                    <p className="text-sm text-app-muted">
                      {asset.assetCode} | {asset.department || "Department pending"} |{" "}
                      {asset.location || "Location pending"}
                    </p>
                  </div>
                  <StatusBadge status={asset.status} />
                </Link>
              ))
            ) : (
              <EmptyState
                title="No priority assets"
                description="The current dataset does not contain any warning, unsafe, or overdue assets."
              />
            )}
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="text-xl font-semibold text-app-ink">Recent activity</h2>
          <p className="mt-2 text-sm text-app-muted">
            Latest backend mutation records available to your current role.
          </p>
          <div className="mt-5 space-y-3">
            {state.recentActivity.length ? (
              state.recentActivity.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-app-line bg-white px-4 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-semibold text-app-ink">{entry.action}</p>
                    <p className="text-sm text-app-muted">{formatDateTime(entry.createdAt)}</p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-app-muted">{entry.description}</p>
                  {entry.user ? (
                    <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-app-emerald">
                      {entry.user.fullName}
                    </p>
                  ) : null}
                </div>
              ))
            ) : (
              <EmptyState
                title="No recent activity available"
                description="Activity will appear here after assets, inspections, or users are updated."
              />
            )}
          </div>
        </section>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="Due soon"
          value={formatCount(dueSoonAssets.length)}
          detail="Assets with upcoming inspection deadlines within 30 days"
          accent="amber"
          icon={AlertTriangle}
        />
        <MetricCard
          label="Inspections completed"
          value={formatCount(state.summary.totalInspections)}
          detail="Historical inspection records currently available"
          accent="navy"
          icon={ClipboardList}
        />
        <MetricCard
          label="Quick actions"
          value={quickActions.length}
          detail={quickActions.map((item) => item.label).join(" | ")}
          accent="emerald"
          icon={Wrench}
        />
      </section>
    </div>
  );
}
