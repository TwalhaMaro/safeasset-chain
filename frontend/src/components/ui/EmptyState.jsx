import { Button } from "./Button";

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="panel flex flex-col items-start gap-4 p-8">
      <div>
        <h3 className="text-lg font-semibold text-app-ink">{title}</h3>
        <p className="mt-2 max-w-2xl text-sm text-app-muted">{description}</p>
      </div>
      {actionLabel && onAction ? (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
