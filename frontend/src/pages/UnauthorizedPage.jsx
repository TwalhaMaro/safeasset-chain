import { Link } from "react-router-dom";
import { ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function UnauthorizedPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center">
      <div className="panel w-full p-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-app-redSoft text-app-red">
          <ShieldOff className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-3xl font-semibold text-app-ink">Access restricted</h1>
        <p className="mt-3 text-sm leading-7 text-app-muted">
          Your current role does not have permission to open this workspace area.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="secondary" onClick={() => window.history.back()}>
            Go back
          </Button>
          <Link to="/dashboard">
            <Button>Return to dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
