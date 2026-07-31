import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-4">
      <div className="panel w-full p-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-app-navy text-white">
          <Compass className="h-8 w-8" />
        </div>
        <p className="mt-6 text-xs font-black uppercase tracking-[0.18em] text-app-emerald">404</p>
        <h1 className="mt-3 text-3xl font-semibold text-app-ink">Page not found</h1>
        <p className="mt-3 text-sm leading-7 text-app-muted">
          The requested page does not exist in this Phase 1 centralized application.
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button>Go to dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
