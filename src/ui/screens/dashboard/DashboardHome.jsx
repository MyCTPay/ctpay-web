import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';

const REVENUE_7D = [
  { label: 'Sat', value: 3920 }, { label: 'Sun', value: 4510 }, { label: 'Mon', value: 2780 },
  { label: 'Tue', value: 3140 }, { label: 'Wed', value: 3680 }, { label: 'Thu', value: 4220 },
  { label: 'Fri', value: 4820 },
];

const REVENUE_30D = (() => {
  const today = new Date(2026, 4, 3);
  const seed = [3200,2980,3500,4100,4600,4280,3650,2900,3050,3380,3720,4150,4480,4310,3500,
                2780,3120,3450,3820,4190,4520,4780,3990,3210,3380,3140,3680,4220,4510,4820];
  return seed.map((value, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (29 - i));
    return { label: `${d.getMonth() + 1}/${d.getDate()}`, value };
  });
})();

function RevenueChart({ data }) {
  const W = 880, H = 240, padL = 56, padR = 16, padT = 16, padB = 32;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const max = Math.max(...data.map(d => d.value));
  const min = Math.min(...data.map(d => d.value));
  const yMax = Math.ceil(max / 1000) * 1000;
  const yMin = Math.floor(min / 1000) * 1000 - 1000;
  const range = yMax - yMin || 1;

  const x = i => padL + (data.length === 1 ? innerW / 2 : (innerW * i) / (data.length - 1));
  const y = v => padT + innerH - ((v - yMin) / range) * innerH;

  const linePts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  const areaPts = `${padL},${padT + innerH} ${linePts} ${padL + innerW},${padT + innerH}`;
  const gridSteps = 4;
  const grid = Array.from({ length: gridSteps + 1 }, (_, i) => {
    const v = yMin + (range * i) / gridSteps;
    return { v, y: y(v) };
  });
  const xLabelEvery = data.length > 14 ? Math.ceil(data.length / 7) : 1;
  const total = data.reduce((s, d) => s + d.value, 0);
  const avg = Math.round(total / data.length);
  const peak = data.reduce((a, b) => (a.value > b.value ? a : b));
  const fmt = n => `$${n.toLocaleString()}`;

  return (
    <div className="cp-chart">
      <div className="cp-chart__summary">
        <div className="cp-chart__summary-item">
          <div className="cp-chart__summary-label">Total</div>
          <div className="cp-chart__summary-value">{fmt(total)}</div>
        </div>
        <div className="cp-chart__summary-item">
          <div className="cp-chart__summary-label">Daily avg</div>
          <div className="cp-chart__summary-value">{fmt(avg)}</div>
        </div>
        <div className="cp-chart__summary-item">
          <div className="cp-chart__summary-label">Peak day</div>
          <div className="cp-chart__summary-value">
            {fmt(peak.value)} <span className="cp-chart__summary-sub">· {peak.label}</span>
          </div>
        </div>
      </div>
      <svg className="cp-chart__svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Revenue chart">
        <defs>
          <linearGradient id="cp-rev-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="cp-rev-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        {grid.map((g, i) => (
          <g key={i}>
            <line x1={padL} x2={padL + innerW} y1={g.y} y2={g.y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
            <text x={padL - 10} y={g.y + 4} textAnchor="end" fontFamily="var(--font-mono)" fontSize="10" fill="rgba(255,255,255,0.45)">
              ${(g.v / 1000).toFixed(0)}k
            </text>
          </g>
        ))}
        <polygon points={areaPts} fill="url(#cp-rev-area)" />
        <polyline points={linePts} fill="none" stroke="url(#cp-rev-line)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(d.value)} r="3" fill="#0a1020" stroke="#38bdf8" strokeWidth="1.6" />
            {i % xLabelEvery === 0 && (
              <text x={x(i)} y={H - 10} textAnchor="middle" fontFamily="var(--font-mono)" fontSize="10" fill="rgba(255,255,255,0.45)">
                {d.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

function RevenueCard() {
  const [range, setRange] = useState('7d');
  const data = range === '7d' ? REVENUE_7D : REVENUE_30D;

  return (
    <section className="cp-panel" style={{ marginTop: 'var(--space-6)' }}>
      <div className="cp-panel__header">
        <div>
          <h2 className="cp-panel__title">Revenue</h2>
          <div className="cp-panel__sub">{range === '7d' ? 'Last 7 days · daily' : 'Last 30 days · daily'}</div>
        </div>
        <div className="cp-segmented" role="tablist" aria-label="Range">
          {[{ v: '7d', label: '7 days' }, { v: '30d', label: '30 days' }].map(opt => (
            <button
              key={opt.v}
              type="button"
              role="tab"
              aria-selected={range === opt.v}
              className={`cp-segmented__btn${range === opt.v ? ' cp-segmented__btn--active' : ''}`}
              onClick={() => setRange(opt.v)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <RevenueChart data={data} />
    </section>
  );
}

const STATS = [
  { label: "Today's revenue", value: '$4,820', delta: '+12.4% vs yesterday', up: true },
  { label: 'Transactions',    value: '184',    delta: '+8 vs yesterday',     up: true },
  { label: 'Open tables',     value: '12 / 24', delta: '8 seated · 4 holding', up: true },
  { label: 'Tips collected',  value: '$612',   delta: '+18% vs yesterday',   up: true },
];

const TXS = [
  { id: 'tx_8221', time: '7:42 PM', server: 'Marco B.',  table: '12',    method: 'Visa •• 4821',    amount: '$84.20',   tip: '$15.00', status: 'ok' },
  { id: 'tx_8220', time: '7:31 PM', server: 'Elena R.',  table: '07',    method: 'Apple Pay',       amount: '$112.40',  tip: '$22.00', status: 'ok' },
  { id: 'tx_8219', time: '7:18 PM', server: 'Marco B.',  table: 'Bar 3', method: 'Cash',            amount: '$28.00',   tip: '$5.00',  status: 'ok' },
  { id: 'tx_8218', time: '7:04 PM', server: 'Sara T.',   table: '04',    method: 'Mastercard ••',   amount: '$56.75',   tip: '$10.00', status: 'pending' },
  { id: 'tx_8217', time: '6:48 PM', server: 'Elena R.',  table: '09',    method: 'Visa •• 0099',    amount: '−$22.00',  tip: '—',      status: 'refund' },
  { id: 'tx_8216', time: '6:32 PM', server: 'Marco B.',  table: '11',    method: 'Amex ••',         amount: '$208.00',  tip: '$42.00', status: 'ok' },
];

const pillCls   = s => `cp-tx__pill cp-tx__pill--${s}`;
const pillLabel = s => s === 'ok' ? 'Settled' : s === 'pending' ? 'Pending' : 'Refunded';

export function DashboardHome() {
  const { user } = useAuth();
  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">
            Good evening{user.role === 'staff' ? `, ${user.displayName?.split(' ')[0]}` : ''}.
          </h1>
          <div className="cp-dash__sub">
            {user.role === 'restaurant'
              ? `${user.displayName} · Friday, May 3 · Live`
              : `${user.displayName} · ${user.restaurant} · On shift`}
          </div>
        </div>
      </header>

      <section className="cp-stat-grid">
        {STATS.map(s => (
          <div key={s.label} className="cp-stat">
            <div className="cp-stat__label">{s.label}</div>
            <div className="cp-stat__value">{s.value}</div>
            <div className={`cp-stat__delta${!s.up ? ' cp-stat__delta--down' : ''}`}>{s.delta}</div>
          </div>
        ))}
      </section>

      <RevenueCard />

      <section style={{ marginTop: 'var(--space-6)' }}>
        <div className="cp-row-between" style={{ marginBottom: 'var(--space-4)' }}>
          <h2 className="cp-display" style={{ fontSize: 'var(--fs-xl)', margin: 0, fontWeight: 700, color: 'var(--color-text-primary)' }}>
            Recent transactions
          </h2>
          <span className="cp-mono" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.16em', color: 'var(--color-text-muted)' }}>
            Live · auto-refreshing
          </span>
        </div>
        <table className="cp-tx">
          <thead>
            <tr>
              <th>Time</th><th>Server</th><th>Table</th><th>Method</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
              <th style={{ textAlign: 'right' }}>Tip</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {TXS.map(t => (
              <tr key={t.id}>
                <td className="cp-mono" style={{ color: 'var(--color-text-muted)' }}>{t.time}</td>
                <td>{t.server}</td>
                <td className="cp-mono">{t.table}</td>
                <td className="cp-mono" style={{ color: 'var(--color-text-muted)' }}>{t.method}</td>
                <td className="num">{t.amount}</td>
                <td className="num" style={{ color: 'var(--color-text-muted)' }}>{t.tip}</td>
                <td><span className={pillCls(t.status)}>{pillLabel(t.status)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
