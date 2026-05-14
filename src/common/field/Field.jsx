export function Field({ label, htmlFor, hint, error, action, children }) {
  return (
    <div className="cp-field">
      {(label || action) && (
        <div className="cp-label__row">
          {label && <label htmlFor={htmlFor} className="cp-label">{label}</label>}
          {action && <span style={{ fontSize: 'var(--fs-sm)' }}>{action}</span>}
        </div>
      )}
      {children}
      {error
        ? <div className="cp-help cp-help--error" role="alert">{error}</div>
        : hint
          ? <div className="cp-help">{hint}</div>
          : null}
    </div>
  );
}
