import { Button, Container } from '@/common';
import './CheckoutResult.css';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

const CONFIG = {
  success: {
    glow: 'checkout-result--success',
    icon: 'check',
    title: 'Payment successful!',
    sub: 'Thank you for dining with us.',
  },
  cancelled: {
    glow: 'checkout-result--muted',
    icon: 'cancel',
    title: 'Payment cancelled',
    sub: 'No charge was made. You can start again whenever you\'re ready.',
  },
  timeout: {
    glow: 'checkout-result--warn',
    icon: 'clock',
    title: 'Session timed out',
    sub: 'The secure checkout expired. Please start again to complete your payment.',
  },
  error: {
    glow: 'checkout-result--error',
    icon: 'alert',
    title: 'Payment failed',
    sub: null,
  },
  pending: {
    glow: 'checkout-result--warn',
    icon: 'clock',
    title: 'Confirming your payment',
    sub: 'We\'re waiting for your bank to confirm the payment. Please don\'t pay again.',
  },
};

function ResultIcon({ type }) {
  if (type === 'check') {
    return (
      <svg className="checkout-result__glyph checkout-result__glyph--check" viewBox="0 0 24 24" fill="none" width="40" height="40">
        <path d="M5 12.5l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === 'cancel') {
    return (
      <svg className="checkout-result__glyph checkout-result__glyph--muted" viewBox="0 0 24 24" fill="none" width="40" height="40">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
        <path d="M15 9l-6 6M9 9l6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'clock') {
    return (
      <svg className="checkout-result__glyph checkout-result__glyph--warn" viewBox="0 0 24 24" fill="none" width="40" height="40">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg className="checkout-result__glyph checkout-result__glyph--error" viewBox="0 0 24 24" fill="none" width="40" height="40">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * @param {'success'|'cancelled'|'timeout'|'error'|'pending'} variant
 * @param {object}   [order]
 * @param {number}   [total]
 * @param {object}   [reference]  Payment API response / reference object
 * @param {string}   [message]    Error detail (error variant); replaces the default line otherwise
 * @param {Function} [onRestart]  Back to landing (cancel / timeout / error)
 * @param {Function} [onRetry]    Retry checkout (error variant) / check again (pending variant)
 * @param {Function} [onBackToBill]  Partner bills: back to the table's bill (success while something is still due, and
 *                                   failed payments). Shown as the main button.
 * @param {number}   [remainingDue]  Success variant with onBackToBill: what is still to pay on the table (0 = settled)
 * @param {Function} [onReturnToMenu]  Partner links with a redirect URL: once the table is fully paid, a
 *                                     "Return to menu" button (the page also takes the diner there by itself).
 */
export function CheckoutResult({
  variant,
  order,
  total,
  reference,
  message,
  onRestart,
  onRetry,
  onBackToBill,
  remainingDue,
  onReturnToMenu,
}) {
  const cfg = CONFIG[variant] ?? CONFIG.error;
  const ref =
    reference?.paymentReference ??
    reference?.reference ??
    reference?.transactionId ??
    (reference?.id != null ? String(reference.id) : null);
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const sub = variant === 'error' ? (message ?? 'Something went wrong. Please try again.') : (message ?? cfg.sub);

  return (
    <section className={`checkout-result ${cfg.glow}`}>
      <div className="checkout-result__bg-glow" aria-hidden="true" />

      <Container className="checkout-result__inner">
        <div className="checkout-result__card">
          <div className="checkout-result__icon-wrap" aria-hidden="true">
            {variant === 'success' && (
              <>
                <div className="checkout-result__icon-ring" />
                <div className="checkout-result__icon-ring checkout-result__icon-ring--outer" />
              </>
            )}
            <ResultIcon type={cfg.icon} />
          </div>

          <h1 className="checkout-result__title">{cfg.title}</h1>
          {sub && <p className="checkout-result__sub">{sub}</p>}

          {variant === 'success' && (
            <div className="checkout-result__receipt">
              {order?.tableId != null && (
                <div className="checkout-result__receipt-row">
                  <span>Table</span>
                  <span>{order.tableId}</span>
                </div>
              )}
              {order?.number && (
                <div className="checkout-result__receipt-row">
                  <span>Order</span>
                  <span>#{order.number}</span>
                </div>
              )}
              <div className="checkout-result__receipt-row">
                <span>Time</span>
                <span>{now}</span>
              </div>
              {ref && (
                <div className="checkout-result__receipt-row">
                  <span>Reference</span>
                  <span className="checkout-result__ref">{ref}</span>
                </div>
              )}
              <div className="checkout-result__receipt-row checkout-result__receipt-row--total">
                <span>Paid</span>
                <span>{fmt(order?.currency, total)}</span>
              </div>
            </div>
          )}

          {variant === 'success' && onBackToBill && remainingDue != null && (
            Number(remainingDue) > 0 ? (
              <div className="checkout-result__actions">
                <p className="checkout-result__remaining" role="status">
                  {fmt(order?.currency, remainingDue)} is still left to pay on this table.
                </p>
                <Button variant="primary" size="lg" onClick={onBackToBill}>
                  Back to the bill
                </Button>
              </div>
            ) : onReturnToMenu ? (
              <div className="checkout-result__actions">
                <p className="checkout-result__remaining" role="status">
                  The bill for this table is fully paid. Taking you back to the menu…
                </p>
                <Button variant="primary" size="lg" onClick={onReturnToMenu}>
                  Return to menu
                </Button>
              </div>
            ) : (
              <p className="checkout-result__remaining" role="status">The bill for this table is fully paid.</p>
            )
          )}

          {variant === 'cancelled' && onRestart && (
            <Button variant="primary" size="lg" onClick={onRestart}>
              Back to order
            </Button>
          )}

          {variant === 'timeout' && onRestart && (
            <Button variant="primary" size="lg" onClick={onRestart}>
              Start again
            </Button>
          )}

          {variant === 'pending' && onRetry && (
            <Button variant="primary" size="lg" onClick={onRetry}>
              Check again
            </Button>
          )}

          {variant === 'error' && (
            <div className="checkout-result__actions">
              {onBackToBill && (
                <Button variant="primary" size="lg" onClick={onBackToBill}>
                  Back to the bill
                </Button>
              )}
              {onRetry && (
                <Button variant="primary" size="lg" onClick={onRetry}>
                  Try again
                </Button>
              )}
              {onRestart && (
                <Button variant="secondary" size="lg" onClick={onRestart}>
                  Back to order
                </Button>
              )}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
