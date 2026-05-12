import './Logo.css';

export function Logo({ size = 'md', showWordmark = true, href = '#', variant = 'default' }) {
  if (variant === 'admin') {
    return (
      <span className="cp-logo">
        <span className="cp-logo__mark" aria-hidden="true">CT</span>
        <span className="cp-logo__name">CTPay</span>
      </span>
    );
  }

  return (
    <a className={`logo logo--${size}`} href={href} aria-label="CTPay home">
      <span className="logo__mark" aria-hidden="true">
        <span className="logo__mark-text">CT</span>
      </span>
      {showWordmark && <span className="logo__wordmark">CTPay</span>}
    </a>
  );
}
