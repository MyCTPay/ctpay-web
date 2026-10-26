import { useState, useMemo, useEffect, useRef } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { useAuth } from '@/app/context/AuthContext';
import { PAYMENT_ROOT } from '@/config/api';

const Icon = AdminIcon;

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

/* ---- Helpers ---- */
const usd = (n, currency = 'USD') =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency });
const fmtDate = iso =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = iso =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/* ---- Status meta ---- */
const STATUS_META = {
  SUCCEEDED: { label: 'Settled',  pill: 'ok'      },
  PENDING:   { label: 'Pending',  pill: 'pending' },
  FAILED:    { label: 'Failed',   pill: 'refund'  },
  REFUNDED:  { label: 'Refunded', pill: 'refund'  },
};

/* ---- Payment detail modal ---- */
function PaymentModal({ payment, open, onClose }) {
  if (!payment) return null;
  const meta = STATUS_META[payment.status] ?? { label: payment.status, pill: 'pending' };
  const hasRefunds = payment.refunds?.length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="invoice"
      title={`Payment #${payment.id}`}
      subtitle={
        <span>
          {fmtDate(payment.createdAt)} · {fmtTime(payment.createdAt)}
          {' · '}
          <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`} style={{ marginLeft: 4 }}>
            {meta.label}
          </span>
        </span>
      }
      footer={<Btn variant="ghost" onClick={onClose}>Close</Btn>}
    >
      <div className="cp-inv">
        <div className="cp-inv__meta" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
          <div>
            <div className="cp-inv__meta-item-label">Reference</div>
            <div className="cp-inv__meta-item-value cp-mono" style={{ fontSize: 13 }}>
              {payment.paymentReference}
            </div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Order</div>
            <div className="cp-inv__meta-item-value">#{payment.orderId}</div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Method</div>
            <div className="cp-inv__meta-item-value">
              {payment.method}
              <span style={{ color: 'var(--color-text-muted)', marginLeft: 6 }}>
                {payment.paymentType}
              </span>
            </div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Provider</div>
            <div className="cp-inv__meta-item-value">{payment.provider}</div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Amount</div>
            <div className="cp-inv__meta-item-value" style={{ fontWeight: 600 }}>
              {usd(payment.amount, payment.currency)}
            </div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Status</div>
            <div className="cp-inv__meta-item-value">
              <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span>
            </div>
          </div>
        </div>

        {payment.failureReason && (
          <div className="cp-banner" role="note" style={{ marginTop: 16 }}>
            <span className="cp-banner__icon"><Icon.Info /></span>
            <div>
              <div className="cp-banner__title">Failure reason</div>
              <p className="cp-banner__body">{payment.failureReason}</p>
            </div>
          </div>
        )}

        {hasRefunds && (
          <div className="cp-splits" style={{ marginTop: 16 }}>
            <div className="cp-splits__head">
              <h3 className="cp-splits__title">Refunds</h3>
            </div>
            {payment.refunds.map(r => (
              <div key={r.id} className="cp-split">
                <div className="cp-split__main">
                  <div className="cp-split__top">
                    <span className="cp-split__payer">{r.reason ?? 'Refund'}</span>
                    <span className={`cp-tx__pill cp-tx__pill--refund`}>{r.status ?? 'Refunded'}</span>
                  </div>
                  <div className="cp-split__meta">
                    <span className="cp-mono">{r.refundReference ?? r.id}</span>
                    {r.createdAt && (
                      <>
                        <span className="cp-split__meta-sep">·</span>
                        <span>{fmtTime(r.createdAt)}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="cp-split__amt cp-split__amt--refund">
                  −{usd(r.amount, payment.currency)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ---- Page ---- */
export function Transactions() {
  const { user } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;

  const { execute, loading, error } = useAPI({ showErrorToast: true });
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);

  useEffect(() => {
    const branchId = userRef.current?.branchId;
    if (!branchId) return;
    execute(`${PAYMENT_ROOT}/payments/branch/${branchId}`).then(({ data }) => {
      if (data) {
        const list = Array.isArray(data) ? data : (data.payments ?? data.data ?? []);
        setTransactions(list);
      }
    });
  }, [execute]);

  const FILTERS = [
    { v: 'all',       label: 'All'      },
    { v: 'SUCCEEDED', label: 'Settled'  },
    { v: 'PENDING',   label: 'Pending'  },
    { v: 'FAILED',    label: 'Failed'   },
    { v: 'REFUNDED',  label: 'Refunded' },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter(p => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (q) {
        const hay = [p.paymentReference, p.orderId, p.method, p.status, p.paymentType]
          .join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, search, transactions]);

  const stats = useMemo(() => {
    let revenue = 0, settledCount = 0, pendingCount = 0, refundedVal = 0;
    for (const p of transactions) {
      if (p.status === 'SUCCEEDED') { revenue += Number(p.amount); settledCount++; }
      if (p.status === 'PENDING') pendingCount++;
      if (p.status === 'REFUNDED') refundedVal += Number(p.amount);
    }
    return { revenue, settledCount, pendingCount, refundedVal };
  }, [transactions]);

  const activePayment = active != null ? transactions.find(p => p.id === active) : null;

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Transactions</h1>
          <div className="cp-dash__sub">
            {transactions.length} payments · {usd(stats.revenue)} settled
          </div>
        </div>
      </header>

      <section className="cp-orders-quick">
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Revenue</div>
          <div className="cp-orders-quick__value">{usd(stats.revenue)}</div>
          <div className="cp-orders-quick__sub">net of refunds</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Settled</div>
          <div className="cp-orders-quick__value">{stats.settledCount}</div>
          <div className="cp-orders-quick__sub">payments</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Pending</div>
          <div className="cp-orders-quick__value">{stats.pendingCount}</div>
          <div className="cp-orders-quick__sub">awaiting capture</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Refunded</div>
          <div className="cp-orders-quick__value" style={{ color: '#ff8585' }}>
            {usd(stats.refundedVal)}
          </div>
          <div className="cp-orders-quick__sub">deducted from revenue</div>
        </div>
      </section>

      <div className="cp-txn-toolbar">
        <div className="cp-txn-toolbar__left">
          <div className="cp-segmented" role="tablist" aria-label="Status filter">
            {FILTERS.map(f => (
              <button key={f.v} type="button" role="tab" aria-selected={filter === f.v}
                className={`cp-segmented__btn ${filter === f.v ? 'cp-segmented__btn--active' : ''}`}
                onClick={() => setFilter(f.v)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="cp-txn-toolbar__right">
          <div className="cp-menu__search">
            <Icon.Search />
            <input
              type="search"
              placeholder="Search reference, order, method…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search payments"
            />
          </div>
        </div>
      </div>

      {loading && (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3>Loading transactions…</h3></div>
      )}

      {!loading && error && (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3>Failed to load transactions.</h3></div>
      )}

      {!loading && !error && filtered.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3>No transactions match this filter.</h3></div>
      ) : !loading && !error && (
        <table className="cp-txn-table">
          <thead>
            <tr>
              <th style={{ width: 160 }}>Date</th>
              <th style={{ width: 200 }}>Reference</th>
              <th style={{ width: 120 }}>Method</th>
              <th style={{ textAlign: 'right', width: 130 }}>Amount</th>
              <th style={{ width: 130 }}>Status</th>
              <th style={{ width: 32 }} aria-label="Open" />
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const meta = STATUS_META[p.status] ?? { label: p.status, pill: 'pending' };
              const isRefund = p.status === 'REFUNDED';
              return (
                <tr key={p.id} tabIndex={0}
                  onClick={() => setActive(p.id)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(p.id); } }}>
                  <td>
                    <div className="cp-txn-table__date">{fmtDate(p.createdAt)}</div>
                    <div className="cp-txn-table__date-sub">{fmtTime(p.createdAt)}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__id cp-mono" style={{ fontSize: 12 }}>
                      {p.paymentReference}
                    </div>
                    <div className="cp-txn-table__id-sub">Order #{p.orderId}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{p.method}</div>
                    <div className="cp-txn-table__desc-sub">{p.paymentType}</div>
                  </td>
                  <td className={`cp-txn-table__amount ${isRefund ? 'cp-txn-table__amount--refund' : ''}`}>
                    {isRefund ? `−${usd(p.amount, p.currency)}` : usd(p.amount, p.currency)}
                  </td>
                  <td>
                    <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span>
                  </td>
                  <td className="cp-txn-table__chev">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 18 6-6-6-6"/>
                    </svg>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <PaymentModal payment={activePayment} open={activePayment != null} onClose={() => setActive(null)} />
    </>
  );
}
