export function RestaurantBtn({ variant = 'primary', children, style, disabled, ...rest }) {
  return (
    <button
      type="button"
      className={`cp-btn cp-btn--${variant}`}
      style={style}
      disabled={disabled}
      {...rest}
    >
      {children}
    </button>
  );
}
