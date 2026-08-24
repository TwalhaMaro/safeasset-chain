import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

export function Modal({ open, isOpen, title, description, children, onClose, footer, size = "md" }) {
  const visible = open ?? isOpen ?? false;
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    const previouslyFocused = document.activeElement;
    const dialog = dialogRef.current;
    const focusableSelector =
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const firstFocusable = dialog?.querySelector(focusableSelector);
    firstFocusable?.focus();

    function handleKey(event) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key === "Tab" && dialog) {
        const focusable = [...dialog.querySelectorAll(focusableSelector)];
        const first = focusable[0];
        const last = focusable.at(-1);

        if (!first || !last) {
          event.preventDefault();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      previouslyFocused?.focus?.();
    };
  }, [visible, onClose]);

  if (!visible) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/55 p-4"
      role="presentation"
    >
      <section
        ref={dialogRef}
        className={`my-auto w-full ${
          size === "lg" ? "max-w-2xl" : "max-w-lg"
        } rounded-3xl bg-app-surface shadow-panel`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="flex items-start justify-between gap-4 border-b border-app-line px-6 py-5">
          <div>
            <h2 id={titleId} className="text-xl font-extrabold text-app-ink">
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm text-app-muted">{description}</p> : null}
          </div>
          <Button
            variant="ghost"
            className="min-h-9 px-2.5"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </Button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto p-6">{children}</div>
        {footer ? (
          <footer className="flex flex-wrap justify-end gap-3 border-t border-app-line px-6 py-4">
            {footer}
          </footer>
        ) : null}
      </section>
    </div>
  );
}
