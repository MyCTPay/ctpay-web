export function Btn({ variant = 'primary', size, block, disabled, onClick, children, type = 'button', style }) {
  const cls = ['cp-btn', `cp-btn--${variant}`, size === 'lg' && 'cp-btn--lg', block && 'cp-btn--block']
    .filter(Boolean).join(' ');
  return <button type={type} className={cls} disabled={disabled} onClick={onClick} style={style}>{children}</button>;
}

export const byOrder = (a, b) => (a.order - b.order) || (a.name || '').localeCompare(b.name || '');

export function formatMoney(value, currency = 'USD') {
  const n = Number(value) || 0;
  try {
    return n.toLocaleString('en-US', { style: 'currency', currency });
  } catch {
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  }
}

export function formatDelta(value, currency = 'USD') {
  const n = Number(value) || 0;
  if (n === 0) return 'Free';
  const sign = n > 0 ? '+' : '−';
  return `${sign}${formatMoney(Math.abs(n), currency)}`;
}
