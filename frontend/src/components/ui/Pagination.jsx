import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t border-app-line px-4 py-4"
      aria-label="Pagination"
    >
      <p className="text-sm text-app-muted">
        Page <strong className="text-app-ink">{pagination.page}</strong> of{" "}
        <strong className="text-app-ink">{pagination.totalPages}</strong>
        <span className="hidden sm:inline"> | {pagination.totalItems} records</span>
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="min-h-9 px-3"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        <Button
          variant="secondary"
          className="min-h-9 px-3"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
