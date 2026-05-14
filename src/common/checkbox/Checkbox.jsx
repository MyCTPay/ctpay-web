export function Checkbox({ checked, onChange, children, id }) {
  return (
    <label htmlFor={id} className="cp-checkbox">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
      />
      {children}
    </label>
  );
}
