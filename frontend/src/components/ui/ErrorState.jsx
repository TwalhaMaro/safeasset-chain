import { TriangleAlert } from "lucide-react";
import { Button } from "./Button";

export function ErrorState({ title, description, actionLabel = "Try again", onAction }) {
  return (
    <div className="panel flex flex-col gap-4 p-8">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-app-redSoft p-3 text-app-red">
          <TriangleAlert className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-app-ink">{title}</h3>
          <p className="text-sm text-app-muted">{description}</p>
        </div>
      </div>
      {onAction ? (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
