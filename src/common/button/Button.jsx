import './Button.css';

/**
 * Reusable Button.
 * @param {'primary'|'secondary'|'ghost'} variant
 * @param {'md'|'lg'} size
 * @param {string} href - if set, renders an <a>
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  href,
  icon,
  className = '',
  ...rest
}) {
  const Tag = href ? 'a' : 'button';
  const classes = `btn btn--${variant} btn--${size} ${className}`.trim();

  return (
    <Tag className={classes} href={href} {...rest}>
      <span className="btn__label">{children}</span>
      {icon && <span className="btn__icon">{icon}</span>}
    </Tag>
  );
}
