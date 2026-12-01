import { Radio, X } from 'lucide-react';

export function ToastBanner({ notice, onDismiss }) {
  if (!notice) return null;
  return (
    <div className="toast-banner" role="status" aria-live="polite">
      <Radio size={16} color="#22c55e" />
      <span>{notice.message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}
