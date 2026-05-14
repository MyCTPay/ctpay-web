import { AdminIcon } from '@/common/icon';

export function Alert({ variant = 'info', children }) {
  const icon =
    variant === 'danger' ? <AdminIcon.AlertCircle /> :
    variant === 'success' ? <AdminIcon.Check /> :
    <AdminIcon.AlertCircle />;

  return (
    <div
      className={`cp-alert cp-alert--${variant}`}
      role={variant === 'danger' ? 'alert' : 'status'}
    >
      <span className="cp-alert__icon">{icon}</span>
      <span className="cp-alert__body">{children}</span>
    </div>
  );
}
