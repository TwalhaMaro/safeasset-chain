import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { getTransactionUrl } from "@/lib/blockchain";
import { formatHash } from "@/lib/formatters";

export function TransactionProgressModal({
  open,
  title,
  description,
  stepLabel,
  transactionHash,
  error,
  onClose
}) {
  const transactionUrl = getTransactionUrl(transactionHash);

  return (
    <Modal
      open={open}
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-app-line bg-app-surfaceMuted px-4 py-4">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">
            Current step
          </p>
          <p className="mt-2 text-sm font-semibold text-app-ink">{stepLabel}</p>
        </div>

        {transactionHash ? (
          <div className="rounded-2xl border border-app-line bg-white px-4 py-4">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-app-muted">
              Transaction hash
            </p>
            <a
              className="mt-2 inline-flex text-sm font-semibold text-app-emerald hover:underline"
              href={transactionUrl}
              target="_blank"
              rel="noreferrer"
            >
              {formatHash(transactionHash)}
            </a>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-2xl border border-app-red/20 bg-app-redSoft px-4 py-3 text-sm text-app-red">
            {error}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
