export function Tabs({ value, onChange, items }) {
  return (
    <div role="tablist" className="cp-tabs">
      {items.map(item => (
        <button
          key={item.value}
          role="tab"
          aria-selected={value === item.value}
          className="cp-tabs__btn"
          onClick={() => onChange(item.value)}
          type="button"
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}
