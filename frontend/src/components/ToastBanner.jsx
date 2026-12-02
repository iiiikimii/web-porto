import { X } from 'lucide-react';

export function ToastBanner({ notice, onDismiss }) {
  if (!notice) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="pulse-dot" />
      <span>{notice.message}</span>
      <button type="button" className="icon-btn" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={14} />
      </button>
    </div>
  );
}
