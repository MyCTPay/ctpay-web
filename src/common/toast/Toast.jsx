import { AdminIcon } from '@/common/icon';

const CloseIcon = (p) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...p}
  >
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const ICONS = {
  success: <AdminIcon.Check />,
  error: <AdminIcon.AlertCircle />,
  info: <AdminIcon.Info />,
};

function ToastItem({ toast, onDismiss }) {
  return (
    <div className={`cp-toast cp-toast--${toast.variant}`} role="alert" aria-live="assertive">
      <span className="cp-toast__icon">{ICONS[toast.variant] ?? ICONS.info}</span>
      <span className="cp-toast__message">{toast.message}</span>
      <button
        className="cp-toast__close"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="cp-toast-stack" aria-label="Notifications">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
