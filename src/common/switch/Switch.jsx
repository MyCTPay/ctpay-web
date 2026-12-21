export function Switch({ checked, onChange, label, id, size = 'md', disabled = false }) {
  return (
    <label htmlFor={id} className={`cp-switch cp-switch--${size}`}>
      <input
        id={id}
        type="checkbox"
        checked={!!checked}
        disabled={disabled}
        onChange={e => onChange(e.target.checked)}
      />
      <span className="cp-switch__track" aria-hidden="true">
        <span className="cp-switch__thumb" />
      </span>
      {label && <span className="cp-switch__label">{label}</span>}
    </label>
  );
}
