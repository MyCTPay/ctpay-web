import { useState, useMemo } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';

const Icon = AdminIcon;

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

/* ---- Merchant info ---- */
const MERCHANT = {
  name: 'Trattoria Roma',
  address: '412 Smith Street',
  city: 'Brooklyn, NY 11231',
  phone: '+1 (718) 555-0142',
  email: 'hello@trattoriaroma.com',
  taxId: 'EIN 84-2918044',
};
const TAX_RATE = 0.0875;

/* ---- Seed transactions ---- */
const SEED_TX = [
  {
    id: 'TX-9281', closedAt: '2026-05-03T19:54:00', openedAt: '2026-05-03T18:42:00',
    orderNum: '1018', tableLabel: '4 · Window', server: 'Marco B.',
    description: 'Anniversary dinner — comp tiramisù on the house',
    items: [
      { qty: 2, name: 'Burrata, peach & basil', price: 16.0 },
      { qty: 1, name: 'Tuna crudo',             price: 18.0 },
      { qty: 1, name: 'Bistecca fiorentina',    price: 96.0 },
      { qty: 1, name: 'Branzino al sale',       price: 42.0 },
      { qty: 1, name: 'House red — Chianti',    price: 13.0 },
      { qty: 4, name: 'Aperol Spritz',          price: 14.0 },
    ],
    payments: [
      { id: 'py_a1', method: 'Apple Pay',  brand: null,      payer: 'Guest 1', amount: 65.40, tip: 12.00, status: 'settled',  time: '19:48' },
      { id: 'py_a2', method: 'Visa',       brand: '•• 4821', payer: 'Guest 2', amount: 65.40, tip: 11.00, status: 'settled',  time: '19:51' },
      { id: 'py_a3', method: 'Mastercard', brand: '•• 0612', payer: 'Guest 3', amount: 65.40, tip: 13.50, status: 'settled',  time: '19:53' },
      { id: 'py_a4', method: 'Amex',       brand: '•• 1009', payer: 'Guest 4', amount: 65.41, tip: 14.00, status: 'settled',  time: '19:54' },
    ],
    status: 'settled',
  },
  {
    id: 'TX-9280', closedAt: '2026-05-03T19:42:00', openedAt: '2026-05-03T19:12:00',
    orderNum: '1017', tableLabel: '12', server: 'Marco B.', description: '',
    items: [
      { qty: 2, name: 'Lobster ravioli', price: 32.0 },
      { qty: 1, name: 'Tiramisù',        price: 12.0 },
      { qty: 2, name: 'Negroni',         price: 15.0 },
    ],
    payments: [{ id: 'py_b1', method: 'Visa', brand: '•• 4821', payer: 'Card holder', amount: 113.18, tip: 18.00, status: 'settled', time: '19:42' }],
    status: 'settled',
  },
  {
    id: 'TX-9279', closedAt: null, openedAt: '2026-05-03T19:36:00',
    orderNum: '1019', tableLabel: 'P3 · Corner', server: 'Elena R.',
    description: 'Group of 6 — splitting evenly',
    items: [
      { qty: 1, name: 'Bistecca fiorentina',    price: 96.0 },
      { qty: 2, name: 'Cacio e pepe',           price: 22.0 },
      { qty: 1, name: 'Burrata, peach & basil', price: 16.0 },
      { qty: 6, name: 'Aperol Spritz',          price: 14.0 },
    ],
    payments: [
      { id: 'py_c1', method: 'Apple Pay',  brand: null,      payer: 'Guest 1', amount: 39.79, tip: 7.00, status: 'settled', time: '19:36' },
      { id: 'py_c2', method: 'Apple Pay',  brand: null,      payer: 'Guest 2', amount: 39.79, tip: 7.00, status: 'settled', time: '19:38' },
      { id: 'py_c3', method: 'Visa',       brand: '•• 0099', payer: 'Guest 3', amount: 39.79, tip: 8.00, status: 'settled', time: '19:39' },
      { id: 'py_c4', method: 'Mastercard', brand: '•• 7711', payer: 'Guest 4', amount: 39.79, tip: 7.50, status: 'settled', time: '19:41' },
      { id: 'py_c5', method: 'Cash',       brand: null,      payer: 'Guest 5', amount: 39.80, tip: 5.00, status: 'settled', time: '19:42' },
      { id: 'py_c6', method: 'Pending',    brand: null,      payer: 'Guest 6', amount: 39.80, tip: 0,    status: 'pending', time: '—'     },
    ],
    status: 'partial',
  },
  {
    id: 'TX-9278', closedAt: '2026-05-03T19:18:00', openedAt: '2026-05-03T18:58:00',
    orderNum: '1016', tableLabel: '09', server: 'Elena R.',
    description: 'Sent back — branzino was overcooked',
    items: [
      { qty: 1, name: 'Branzino al sale',    price: 42.0 },
      { qty: 1, name: 'House red — Chianti', price: 13.0 },
    ],
    payments: [{ id: 'py_d1', method: 'Visa', brand: '•• 0099', payer: 'Card holder', amount: 59.81, tip: 10.00, status: 'refunded', time: '19:18' }],
    status: 'refunded',
  },
  {
    id: 'TX-9277', closedAt: '2026-05-03T19:14:00', openedAt: '2026-05-03T18:48:00',
    orderNum: '1015', tableLabel: 'B3 · Stool 3', server: 'Marco B.', description: '',
    items: [
      { qty: 1, name: 'Negroni',           price: 15.0 },
      { qty: 1, name: 'Focaccia & olives', price: 9.0  },
    ],
    payments: [{ id: 'py_e1', method: 'Cash', brand: null, payer: 'Walk-in', amount: 26.10, tip: 4.00, status: 'settled', time: '19:14' }],
    status: 'settled',
  },
  {
    id: 'TX-9276', closedAt: '2026-05-03T19:02:00', openedAt: '2026-05-03T18:21:00',
    orderNum: '1014', tableLabel: '06 · Booth', server: 'Sara T.', description: '',
    items: [
      { qty: 2, name: 'Tagliatelle al ragù', price: 24.0 },
      { qty: 1, name: 'Tuna crudo',          price: 18.0 },
      { qty: 2, name: 'Olive oil cake',      price: 11.0 },
      { qty: 2, name: 'Aperol Spritz',       price: 14.0 },
    ],
    payments: [
      { id: 'py_f1', method: 'Amex',      brand: '•• 1009', payer: 'Guest 1', amount: 60.93, tip: 11.00, status: 'settled', time: '18:59' },
      { id: 'py_f2', method: 'Apple Pay', brand: null,      payer: 'Guest 2', amount: 60.93, tip: 10.00, status: 'settled', time: '19:02' },
    ],
    status: 'settled',
  },
  {
    id: 'TX-9275', closedAt: null, openedAt: '2026-05-03T19:51:00',
    orderNum: '1020', tableLabel: '11', server: 'Sara T.', description: '',
    items: [
      { qty: 1, name: 'Pollo al mattone', price: 28.0 },
      { qty: 1, name: 'Cacio e pepe',     price: 22.0 },
      { qty: 1, name: 'Tiramisù',         price: 12.0 },
    ],
    payments: [{ id: 'py_g1', method: 'Mastercard', brand: '•• 0612', payer: 'Card holder', amount: 67.41, tip: 12.00, status: 'pending', time: '19:51' }],
    status: 'pending',
  },
  {
    id: 'TX-9268', closedAt: '2026-05-02T22:14:00', openedAt: '2026-05-02T21:32:00',
    orderNum: '1009', tableLabel: '07', server: 'Elena R.', description: '',
    items: [
      { qty: 1, name: 'Bistecca fiorentina', price: 96.0 },
      { qty: 2, name: 'House red — Chianti', price: 13.0 },
      { qty: 1, name: 'Tiramisù',            price: 12.0 },
    ],
    payments: [{ id: 'py_h1', method: 'Visa', brand: '•• 4821', payer: 'Card holder', amount: 145.79, tip: 25.00, status: 'settled', time: '22:14' }],
    status: 'settled',
  },
  {
    id: 'TX-9265', closedAt: '2026-05-02T21:08:00', openedAt: '2026-05-02T20:18:00',
    orderNum: '1006', tableLabel: 'P1', server: 'Marco B.', description: '',
    items: [
      { qty: 3, name: 'Cacio e pepe',           price: 22.0 },
      { qty: 1, name: 'Burrata, peach & basil', price: 16.0 },
      { qty: 3, name: 'Negroni',                price: 15.0 },
      { qty: 1, name: 'Olive oil cake',         price: 11.0 },
    ],
    payments: [
      { id: 'py_i1', method: 'Apple Pay', brand: null,      payer: 'Guest 1', amount: 50.20, tip: 9.00, status: 'settled', time: '21:04' },
      { id: 'py_i2', method: 'Visa',      brand: '•• 4821', payer: 'Guest 2', amount: 50.20, tip: 8.50, status: 'settled', time: '21:06' },
      { id: 'py_i3', method: 'Cash',      brand: null,      payer: 'Guest 3', amount: 50.21, tip: 7.00, status: 'settled', time: '21:08' },
    ],
    status: 'settled',
  },
  {
    id: 'TX-9263', closedAt: null, openedAt: '2026-05-02T19:48:00',
    orderNum: '1004', tableLabel: 'B1 · Stool 1', server: 'Marco B.',
    description: 'Card declined — guest paid with second card',
    items: [
      { qty: 2, name: 'Aperol Spritz',     price: 14.0 },
      { qty: 1, name: 'Focaccia & olives', price: 9.0  },
    ],
    payments: [
      { id: 'py_j1', method: 'Visa',      brand: '•• 1188', payer: 'Card holder', amount: 40.26, tip: 5.00, status: 'failed',  time: '19:46' },
      { id: 'py_j2', method: 'Apple Pay', brand: null,      payer: 'Card holder', amount: 40.26, tip: 5.00, status: 'settled', time: '19:48' },
    ],
    status: 'settled',
  },
];

/* ---- Helpers ---- */
const usd = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const fmtDate = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const computeTotals = tx => {
  const subtotal = tx.items.reduce((s, i) => s + i.price * i.qty, 0);
  const tax = subtotal * TAX_RATE;
  const tip = tx.payments.reduce((s, p) => s + (p.tip || 0), 0);
  const total = subtotal + tax + tip;
  const paid = tx.payments.filter(p => p.status === 'settled').reduce((s, p) => s + p.amount + (p.tip || 0), 0);
  const refunded = tx.payments.filter(p => p.status === 'refunded').reduce((s, p) => s + p.amount + (p.tip || 0), 0);
  return { subtotal, tax, tip, total, paid, refunded };
};

const TX_STATUS_META = {
  settled:  { label: 'Settled',  pill: 'ok'      },
  pending:  { label: 'Pending',  pill: 'pending' },
  partial:  { label: 'Partial',  pill: 'info'    },
  refunded: { label: 'Refunded', pill: 'refund'  },
  failed:   { label: 'Failed',   pill: 'refund'  },
};
const PAY_STATUS_META = {
  settled:  { label: 'Settled',  pill: 'ok'      },
  pending:  { label: 'Pending',  pill: 'pending' },
  refunded: { label: 'Refunded', pill: 'refund'  },
  failed:   { label: 'Failed',   pill: 'refund'  },
};

/* ---- Invoice download ---- */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function buildInvoiceHTML({ kind, tx, payment }) {
  const totals = computeTotals(tx);
  const isPay = kind === 'payment';
  const idStr = isPay ? `${tx.id} / ${payment.id}` : tx.id;
  const titleStr = isPay ? `Receipt ${tx.id} · Payment ${payment.id}` : `Invoice ${tx.id}`;
  const itemsHTML = isPay ? '' : tx.items.map(i => `<tr><td style="text-align:left;padding:6px 0;">${i.qty}× ${escapeHtml(i.name)}</td><td style="text-align:right;padding:6px 0;white-space:nowrap;">${usd(i.price * i.qty)}</td></tr>`).join('');
  const summaryRows = isPay
    ? `<tr><td>Share of bill</td><td style="text-align:right;">${usd(payment.amount)}</td></tr><tr><td>Tip</td><td style="text-align:right;">${usd(payment.tip || 0)}</td></tr><tr><td style="font-weight:700;border-top:1px solid #000;padding-top:8px;">Charged to ${escapeHtml(payment.method)}${payment.brand ? ' ' + escapeHtml(payment.brand) : ''}</td><td style="text-align:right;font-weight:700;border-top:1px solid #000;padding-top:8px;">${usd(payment.amount + (payment.tip || 0))}</td></tr>`
    : `<tr><td>Subtotal</td><td style="text-align:right;">${usd(totals.subtotal)}</td></tr><tr><td>Tax (${(TAX_RATE * 100).toFixed(2)}%)</td><td style="text-align:right;">${usd(totals.tax)}</td></tr><tr><td>Tip</td><td style="text-align:right;">${usd(totals.tip)}</td></tr><tr><td style="font-weight:700;border-top:1px solid #000;padding-top:8px;">Total</td><td style="text-align:right;font-weight:700;border-top:1px solid #000;padding-top:8px;">${usd(totals.total)}</td></tr>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>${escapeHtml(titleStr)}</title><style>@page{size:letter;margin:.6in}body{font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;color:#111;max-width:640px;margin:40px auto;padding:0 24px;line-height:1.5}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;font-size:13px}.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:16px}.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:12px 0;border-bottom:1px dashed #999;margin-bottom:16px;font-size:12px}.meta b{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.16em;color:#666;font-weight:600;margin-bottom:2px}.foot{margin-top:28px;padding-top:12px;border-top:1px dashed #999;font-size:11px;color:#666;text-align:center}</style></head><body><div class="head"><div><h1>${escapeHtml(MERCHANT.name)}</h1><div style="color:#555;font-size:12px;line-height:1.6;margin-top:6px;">${escapeHtml(MERCHANT.address)}<br/>${escapeHtml(MERCHANT.city)}<br/>${escapeHtml(MERCHANT.phone)} · ${escapeHtml(MERCHANT.email)}<br/>${escapeHtml(MERCHANT.taxId)}</div></div><div style="text-align:right;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.18em;color:#666;">${isPay ? 'Payment receipt' : 'Tax invoice'}</div><div style="font-family:ui-monospace,monospace;font-size:14px;margin-top:4px;">${escapeHtml(idStr)}</div></div></div><div class="meta"><div><b>Date</b>${escapeHtml(fmtDate(tx.closedAt || tx.openedAt))}</div><div><b>Order</b>#${escapeHtml(tx.orderNum)} · Table ${escapeHtml(tx.tableLabel)}</div><div><b>Server</b>${escapeHtml(tx.server)}</div></div>${itemsHTML ? `<table>${itemsHTML}</table>` : ''}<table style="margin-top:${itemsHTML ? '16px' : '0'};">${summaryRows}</table><div class="foot">Thank you. Paid via CTPay.<br/>Questions? hello@trattoriaroma.com — quote ${escapeHtml(idStr)}.</div></body></html>`;
}

function downloadInvoice({ kind, tx, payment }) {
  const html = buildInvoiceHTML({ kind, tx, payment });
  const fname = kind === 'payment' ? `invoice-${tx.id}-${payment.id}.html` : `invoice-${tx.id}.html`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fname;
  document.body.appendChild(a); a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
}

/* ---- Invoice receipt (in modal) ---- */
function InvoiceReceipt({ tx }) {
  const t = computeTotals(tx);
  return (
    <div className="cp-inv__receipt">
      <div className="cp-inv__head">
        <div>
          <div className="cp-inv__merchant-name">{MERCHANT.name}</div>
          <div className="cp-inv__merchant-sub">{MERCHANT.address}<br/>{MERCHANT.city}<br/>{MERCHANT.phone}<br/>{MERCHANT.taxId}</div>
        </div>
        <div className="cp-inv__id">
          <div className="cp-inv__id-label">{tx.status === 'refunded' ? 'Refund invoice' : 'Tax invoice'}</div>
          <div className="cp-inv__id-value">{tx.id}</div>
        </div>
      </div>
      <div className="cp-inv__meta">
        <div>
          <div className="cp-inv__meta-item-label">Date</div>
          <div className="cp-inv__meta-item-value">{fmtDate(tx.closedAt || tx.openedAt)}<br/><span style={{ color: 'var(--color-text-muted)' }}>{fmtTime(tx.closedAt || tx.openedAt)}</span></div>
        </div>
        <div>
          <div className="cp-inv__meta-item-label">Order</div>
          <div className="cp-inv__meta-item-value">#{tx.orderNum}<br/><span style={{ color: 'var(--color-text-muted)' }}>Table {tx.tableLabel}</span></div>
        </div>
        <div>
          <div className="cp-inv__meta-item-label">Server</div>
          <div className="cp-inv__meta-item-value">{tx.server}</div>
        </div>
      </div>
      <ul className="cp-inv__lines">
        {tx.items.map((i, idx) => (
          <li key={idx} className="cp-inv__line">
            <span className="cp-inv__line-qty">{i.qty}×</span>
            <span className="cp-inv__line-name">{i.name}</span>
            <span className="cp-inv__line-amt">{usd(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <div className="cp-inv__sum">
        <div className="cp-inv__sum-row"><span>Subtotal</span><span>{usd(t.subtotal)}</span></div>
        <div className="cp-inv__sum-row"><span>Tax ({(TAX_RATE * 100).toFixed(2)}%)</span><span>{usd(t.tax)}</span></div>
        <div className="cp-inv__sum-row"><span>Tip</span><span>{usd(t.tip)}</span></div>
        <div className={`cp-inv__sum-row cp-inv__sum-row--total ${tx.status === 'refunded' ? 'cp-inv__sum-row--refund' : ''}`}>
          <span>{tx.status === 'refunded' ? 'Refunded' : 'Total'}</span>
          <span>{tx.status === 'refunded' ? `−${usd(t.total)}` : usd(t.total)}</span>
        </div>
      </div>
      <div className="cp-inv__foot">Thank you. Paid via CTPay.<br/>Questions? hello@trattoriaroma.com — quote {tx.id}.</div>
    </div>
  );
}

/* ---- Split payment row ---- */
function SplitPaymentRow({ tx, payment, idx }) {
  const meta = PAY_STATUS_META[payment.status] || PAY_STATUS_META.pending;
  const total = payment.amount + (payment.tip || 0);
  const isRefund = payment.status === 'refunded';
  const canDownload = payment.status !== 'pending' && payment.status !== 'failed';
  return (
    <div className="cp-split">
      <span className="cp-split__num">{idx + 1}</span>
      <div className="cp-split__main">
        <div className="cp-split__top">
          <span className="cp-split__payer">{payment.payer}</span>
          <span className="cp-split__method">{payment.method}{payment.brand ? ` ${payment.brand}` : ''}</span>
          <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span>
        </div>
        <div className="cp-split__meta">
          <span>{payment.id}</span>
          <span className="cp-split__meta-sep">·</span>
          <span>{payment.time !== '—' ? payment.time : 'not charged yet'}</span>
        </div>
      </div>
      <div>
        <div className={`cp-split__amt ${isRefund ? 'cp-split__amt--refund' : ''}`}>
          {isRefund ? `−${usd(total)}` : usd(total)}
        </div>
        {payment.tip > 0 && <div className="cp-split__amt-tip">incl. {usd(payment.tip)} tip</div>}
      </div>
      <button
        type="button"
        className="cp-split__download"
        onClick={() => downloadInvoice({ kind: 'payment', tx, payment })}
        disabled={!canDownload}
        title={canDownload ? 'Download receipt for this payment' : 'Receipt available once this payment settles'}
      >
        <Icon.Download /> Receipt
      </button>
    </div>
  );
}

/* ---- Transaction modal ---- */
function TransactionModal({ tx, open, onClose }) {
  if (!tx) return null;
  const t = computeTotals(tx);
  const meta = TX_STATUS_META[tx.status] || TX_STATUS_META.pending;
  const split = tx.payments.length > 1;
  const allSettled = tx.payments.every(p => p.status === 'settled');

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="invoice"
      title={`Transaction ${tx.id}`}
      subtitle={
        <span>
          {fmtDate(tx.closedAt || tx.openedAt)} · {fmtTime(tx.closedAt || tx.openedAt)}
          {' · '}
          <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`} style={{ marginLeft: 4 }}>{meta.label}</span>
          {split && (
            <span className="cp-mono" style={{ marginLeft: 8, fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.16em' }}>
              · Split into {tx.payments.length}
            </span>
          )}
        </span>
      }
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Close</Btn>
          <Btn variant="primary" onClick={() => downloadInvoice({ kind: 'total', tx })}>
            <Icon.Download /> Download full invoice
          </Btn>
        </>
      }
    >
      <div className="cp-inv">
        {tx.description && (
          <div className="cp-banner" role="note" style={{ marginBottom: 0 }}>
            <span className="cp-banner__icon"><Icon.Info /></span>
            <div>
              <div className="cp-banner__title">Note</div>
              <p className="cp-banner__body">{tx.description}</p>
            </div>
          </div>
        )}

        <InvoiceReceipt tx={tx} />

        <div className="cp-inv__download-row">
          <span className="cp-inv__download-note">
            <Icon.Check /> Itemized {tx.status === 'refunded' ? 'refund record' : 'invoice'} for the full transaction
          </span>
          <button type="button" className="cp-split__download" onClick={() => downloadInvoice({ kind: 'total', tx })}>
            <Icon.Download /> Download HTML invoice
          </button>
        </div>

        {split && (
          <div className="cp-splits">
            <div className="cp-splits__head">
              <h3 className="cp-splits__title">
                Split payments
                <span className="cp-splits__title-count">· {tx.payments.length} contributors</span>
              </h3>
              <span className="cp-splits__sub">
                {allSettled ? 'All settled' : `${tx.payments.filter(p => p.status === 'settled').length} of ${tx.payments.length} settled`}
                {' · '}Paid {usd(t.paid)} of {usd(t.total)}
              </span>
            </div>
            {tx.payments.map((p, idx) => <SplitPaymentRow key={p.id} tx={tx} payment={p} idx={idx} />)}
          </div>
        )}

        {!split && (
          <div className="cp-splits">
            <div className="cp-splits__head">
              <h3 className="cp-splits__title">Payment</h3>
              <span className="cp-splits__sub">Single payment — no split</span>
            </div>
            <SplitPaymentRow tx={tx} payment={tx.payments[0]} idx={0} />
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ---- Page ---- */
export function Transactions() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SEED_TX.filter(tx => {
      if (filter !== 'all' && tx.status !== filter) return false;
      if (q) {
        const hay = [tx.id, tx.orderNum, tx.tableLabel, tx.server, tx.description].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, search]);

  const stats = useMemo(() => {
    let revenue = 0, settledCount = 0, pendingCount = 0, refundedVal = 0, splitCount = 0;
    for (const tx of SEED_TX) {
      const t = computeTotals(tx);
      if (tx.status === 'refunded') refundedVal += t.total;
      else revenue += t.paid;
      if (tx.status === 'settled') settledCount++;
      if (tx.status === 'pending' || tx.status === 'partial') pendingCount++;
      if (tx.payments.length > 1) splitCount++;
    }
    return { revenue, settledCount, pendingCount, refundedVal, splitCount };
  }, []);

  const activeTx = active ? SEED_TX.find(t => t.id === active) : null;

  const FILTERS = [
    { v: 'all',      label: 'All'      },
    { v: 'settled',  label: 'Settled'  },
    { v: 'pending',  label: 'Pending'  },
    { v: 'partial',  label: 'Partial'  },
    { v: 'refunded', label: 'Refunded' },
  ];

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Transactions</h1>
          <div className="cp-dash__sub">{SEED_TX.length} transactions · {usd(stats.revenue)} settled today</div>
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
          <div className="cp-orders-quick__sub">transactions</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Pending / Partial</div>
          <div className="cp-orders-quick__value">{stats.pendingCount}</div>
          <div className="cp-orders-quick__sub">awaiting full capture</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Refunded</div>
          <div className="cp-orders-quick__value" style={{ color: '#ff8585' }}>{usd(stats.refundedVal)}</div>
          <div className="cp-orders-quick__sub">deducted from revenue</div>
        </div>
      </section>

      <div className="cp-banner" role="note">
        <span className="cp-banner__icon"><Icon.Info /></span>
        <div>
          <div className="cp-banner__title">Split payments</div>
          <p className="cp-banner__body">
            One transaction can have many payments — a 4-way split at a single table is one tax invoice plus four payment receipts.
            {' '}{stats.splitCount} of {SEED_TX.length} transactions today were split. Click any row for the full invoice and each sub-payment's own receipt.
          </p>
        </div>
      </div>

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
            <input type="search" placeholder="Search id, order, table, server…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search transactions" />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3>No transactions match this filter.</h3></div>
      ) : (
        <table className="cp-txn-table">
          <thead>
            <tr>
              <th style={{ width: 160 }}>Date</th>
              <th style={{ width: 170 }}>ID</th>
              <th>Description</th>
              <th style={{ textAlign: 'right', width: 130 }}>Amount</th>
              <th style={{ width: 130 }}>Status</th>
              <th style={{ width: 32 }} aria-label="Open" />
            </tr>
          </thead>
          <tbody>
            {filtered.map(tx => {
              const totals = computeTotals(tx);
              const meta = TX_STATUS_META[tx.status] || TX_STATUS_META.pending;
              const isRefund = tx.status === 'refunded';
              const split = tx.payments.length > 1;
              const settledOf = tx.payments.filter(p => p.status === 'settled').length;
              return (
                <tr key={tx.id} tabIndex={0}
                  onClick={() => setActive(tx.id)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(tx.id); } }}>
                  <td>
                    <div className="cp-txn-table__date">{fmtDate(tx.closedAt || tx.openedAt)}</div>
                    <div className="cp-txn-table__date-sub">{fmtTime(tx.closedAt || tx.openedAt)}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__id">{tx.id}</div>
                    <div className="cp-txn-table__id-sub">
                      Order #{tx.orderNum}
                      {split && <span className="cp-txn-table__split">Split · {settledOf}/{tx.payments.length}</span>}
                    </div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">
                      {tx.description || <span style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>—</span>}
                    </div>
                    <div className="cp-txn-table__desc-sub">Table {tx.tableLabel} · {tx.server}</div>
                  </td>
                  <td className={`cp-txn-table__amount ${isRefund ? 'cp-txn-table__amount--refund' : ''}`}>
                    {isRefund ? `−${usd(totals.total)}` : usd(totals.total)}
                  </td>
                  <td><span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span></td>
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

      <TransactionModal tx={activeTx} open={!!activeTx} onClose={() => setActive(null)} />
    </>
  );
}
