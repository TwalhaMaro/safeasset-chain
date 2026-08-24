import { useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useMatches } from "react-router-dom";
import {
  Boxes,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  ShieldCheck,
  Users,
  X
} from "lucide-react";
import { navItems, publicSystemNotice } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { formatAddress, initials } from "@/lib/formatters";
import { useAuth } from "@/providers/AuthProvider";
import { useBlockchain } from "@/providers/BlockchainProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/providers/ToastProvider";
import { getErrorMessage } from "@/lib/api";

const icons = {
  dashboard: LayoutDashboard,
  assets: Boxes,
  inspections: ClipboardCheck,
  users: Users
};

function Navigation({ onNavigate }) {
  const { user } = useAuth();

  return (
    <nav className="mt-8 space-y-2" aria-label="Primary navigation">
      {navItems.filter((item) => item.roles.includes(user.role)).map((item) => {
        const Icon = icons[item.icon];

        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition",
                isActive
                  ? "bg-white text-app-navy shadow-soft"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              )
            }
          >
            <Icon className="h-5 w-5" />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-app-emerald text-white shadow-soft">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <div>
          <p className="font-black tracking-tight text-white">SafeAsset Chain</p>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">
            Equipment integrity
          </p>
        </div>
      </div>

      <Navigation onNavigate={onNavigate} />

      <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-app-emerald text-sm font-black text-white">
            {initials(user.fullName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
            <p className="truncate text-xs text-slate-400">{user.email}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="mt-3 w-full justify-start text-slate-300 hover:bg-white/10 hover:text-white"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, logout } = useAuth();
  const wallet = useBlockchain();
  const toast = useToast();
  const location = useLocation();
  const matches = useMatches();
  const pageName =
    [...matches].reverse().find((match) => match.handle?.title)?.handle?.title ||
    navItems.find((item) => location.pathname.startsWith(item.to))?.label ||
    "Safety management";
  const breadcrumbs = useMemo(
    () =>
      matches
        .filter((match) => match.handle?.crumb)
        .map((match) => ({
          label:
            typeof match.handle.crumb === "function"
              ? match.handle.crumb(match.params)
              : match.handle.crumb,
          to: match.pathname
        })),
    [matches]
  );

  async function handleConnectWallet() {
    try {
      await wallet.connectWallet();
    } catch (error) {
      toast.error(getErrorMessage(error, "Wallet connection could not be completed."));
    }
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[272px_1fr]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] bg-app-navy p-5 lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 bg-slate-950/55 lg:hidden">
          <aside className="h-full w-[min(86vw,320px)] bg-app-navy p-5 shadow-panel">
            <div className="mb-3 flex justify-end">
              <Button
                variant="ghost"
                className="text-white hover:bg-white/10"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:col-start-2">
        <header className="sticky top-0 z-20 flex h-18 items-center justify-between border-b border-app-line bg-app-canvas/95 px-4 py-3 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              className="px-3 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-app-muted">
                Operations
              </p>
              <p className="font-extrabold text-app-ink">{pageName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                className="flex items-center gap-3 rounded-2xl border border-app-line bg-app-surface px-3 py-2 text-left shadow-sm transition hover:border-app-emerald"
                onClick={() => setProfileOpen((current) => !current)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-app-navy text-sm font-black text-white">
                  {initials(user.fullName)}
                </span>
                <span className="hidden min-w-0 sm:block">
                  <span className="block truncate text-sm font-extrabold text-app-ink">
                    {user.fullName}
                  </span>
                  <span className="mt-1 block">
                    <StatusBadge status={user.role} />
                  </span>
                </span>
                <ChevronDown className="hidden h-4 w-4 text-app-muted sm:block" />
              </button>

              {profileOpen ? (
                <div
                  className="absolute right-0 top-[calc(100%+0.75rem)] z-30 w-72 rounded-3xl border border-app-line bg-app-surface p-3 shadow-panel"
                  role="menu"
                >
                  <div className="rounded-2xl bg-app-surfaceMuted px-4 py-3">
                    <p className="text-sm font-extrabold text-app-ink">{user.fullName}</p>
                    <p className="mt-1 text-sm text-app-muted">{user.email}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-2xl border border-app-line px-4 py-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">
                        Current role
                      </p>
                      <p className="mt-1 text-sm font-semibold text-app-ink">{user.role}</p>
                    </div>
                    <Shield className="h-5 w-5 text-app-emerald" />
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <Button
                      as={Link}
                      to="/dashboard"
                      variant="secondary"
                      onClick={() => setProfileOpen(false)}
                    >
                      Dashboard
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9">
          <div className="mb-6 rounded-3xl border border-app-line bg-app-surface px-4 py-3 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-app-emerald">
                  Integrity verification
                </p>
                <p className="mt-1 text-sm text-app-muted">{publicSystemNotice}</p>
              </div>

              {wallet.enabled ? (
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    status={wallet.isCorrectNetwork ? "CONFIRMED" : "PENDING"}
                    className="bg-white"
                  />
                  <Button
                    variant="secondary"
                    isLoading={wallet.isConnecting}
                    onClick={handleConnectWallet}
                  >
                    {wallet.account ? formatAddress(wallet.account) : "Connect Wallet"}
                  </Button>
                </div>
              ) : null}

              {breadcrumbs.length ? (
                <nav
                  className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-app-muted"
                  aria-label="Breadcrumb"
                >
                  {breadcrumbs.map((item, index) => (
                    <span key={`${item.to}-${item.label}`} className="flex items-center gap-2">
                      {index > 0 ? <span>/</span> : null}
                      <Link className="hover:text-app-emerald" to={item.to}>
                        {item.label}
                      </Link>
                    </span>
                  ))}
                </nav>
              ) : null}
            </div>
          </div>

          <Outlet />
        </main>
      </div>
    </div>
  );
}
