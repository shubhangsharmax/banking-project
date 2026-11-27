import { AlertTriangle, ShieldCheck } from 'lucide-react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import { cn } from '../../lib/cn.js';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  children,
}) {
  const danger = variant === 'danger';
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center text-center">
        <div
          className={cn(
            'mb-4 flex h-14 w-14 items-center justify-center rounded-2xl',
            danger ? 'bg-danger/10 text-danger' : 'bg-primary/10 text-primary',
          )}
        >
          {danger ? <AlertTriangle size={26} /> : <ShieldCheck size={26} />}
        </div>
        <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
        {message && <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{message}</p>}
        {children && <div className="mt-4 w-full">{children}</div>}
      </div>
    </Modal>
  );
}
