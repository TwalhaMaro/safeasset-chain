import { Button } from "./Button";
import { Modal } from "./Modal";
export { Modal } from "./Modal";

export function ConfirmDialog({
  open,
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "primary",
  danger = false,
  onConfirm,
  onClose,
  isLoading = false
}) {
  return (
    <Modal
      open={open ?? isOpen}
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger" : confirmVariant} onClick={onConfirm} isLoading={isLoading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-6 text-app-muted">{description}</p>
    </Modal>
  );
}
