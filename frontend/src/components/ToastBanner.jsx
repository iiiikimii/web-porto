import { X } from 'lucide-react';

export function ToastBanner({ notice, onDismiss }) {
  if (!notice) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="live-dot" />
      <span>{notice.message}</span>
      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={onDismiss} aria-label="Dismiss notification">
        <X size={13} />
      </button>
    </div>
  );
}
