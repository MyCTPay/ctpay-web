import { useState } from 'react';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { api, fmtMoney } from './integrationUtils';

const LINE_STATUS = {
  UNPAID:      { label: 'Unpaid',     cls: 'inactive'  },
  PAID:        { label: 'Paid',       cls: 'active'    },
  PROCESSING:  { label: 'Processing', cls: 'pending'   },
  IN_CHECKOUT: { label: 'Being paid', cls: 'pending'   },
};

/** Reads a table's bill from the partner exactly as a diner would see it: the way to check a restaurant's setup. */
export function BillPreviewDialog({ open, link, ...rest }) {
  return open && link ? <BillPreview link={link} {...rest} /> : null;
}

function BillPreview({ client, link, restaurantName, onClose }) {
  const [table, setTable] = useState('');
  const [bill, setBill]   = useState(null);

  // The server's own message says what is missing (no login, connector not configured, no open bill…).
  const { execute: fetchBill, loading, error } = useAPI({ showErrorToast: false });

  const load = async e => {
    e?.preventDefault();
    if (!table.trim()) return;
    setBill(null);
    const { data } = await fetchBill(api.bill(client.clientId, link.restaurantId, table.trim()));
    if (data) setBill(data);
  };

  const cur = bill?.currency;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Test a table’s bill"
      subtitle={`${restaurantName} · reads the bill from ${client.name} with this restaurant’s login. Nothing is paid.`}
      footer={<Btn variant="ghost" onClick={onClose}>Close</Btn>}
    >
      <div className="cp-stack cp-stack-5">
        <form onSubmit={load} style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }} noValidate>
          <div style={{ flex: 1 }}>
            <Field label={`${client.name} table id`} htmlFor="bill-table">
              <Input id="bill-table" value={table} onChange={e => setTable(e.target.value)} placeholder="e.g. 5" autoFocus />
            </Field>
          </div>
          <Btn variant="primary" type="submit" onClick={load} disabled={!table.trim() || loading}>
            {loading ? 'Reading…' : 'Read bill'}
          </Btn>
        </form>

        {error && !loading && (
          <div className="cp-int-box cp-int-box--error">{error.message}</div>
        )}

        {bill && (
          <>
            <table className="cp-txn-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th style={{ width: 80 }}>Order</th>
                  <th style={{ width: 60 }}>Qty</th>
                  <th style={{ width: 110 }}>Amount</th>
                  <th style={{ width: 120 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {bill.lines.map(l => {
                  const st = LINE_STATUS[l.status] ?? LINE_STATUS.UNPAID;
                  return (
                    <tr key={l.key}>
                      <td>
                        <div className="cp-txn-table__id">{l.name}</div>
                        {l.modifiers?.length > 0 && (
                          <div className="cp-txn-table__id-sub">
                            {l.modifiers.map(m => `${m.name}${Number(m.unitPrice) ? ` +${Number(m.unitPrice).toFixed(2)}` : ''}`).join(', ')}
                          </div>
                        )}
                      </td>
                      <td>{l.orderRef}</td>
                      <td>{Number(l.quantity)}</td>
                      <td className="cp-int-nowrap">{fmtMoney(l.amount, cur)}</td>
                      <td><span className={`cp-rest-pill cp-rest-pill--${st.cls}`}>{st.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="cp-int-totals">
              <span>Total <strong>{fmtMoney(bill.totals.total, cur)}</strong></span>
              <span>Paid <strong>{fmtMoney(bill.totals.paid, cur)}</strong></span>
              <span>Pending <strong>{fmtMoney(bill.totals.pending, cur)}</strong></span>
              <span>Due <strong>{fmtMoney(bill.totals.due, cur)}</strong></span>
            </div>

            <div className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)' }}>
              Full bill: {bill.payOptions.full.available ? 'available' : bill.payOptions.full.message}
              {' · '}Pay by item: {bill.payOptions.byItem.available ? 'available' : (bill.payOptions.byItem.message || bill.payOptions.byItem.code)}
              {' · '}Tips {bill.tipsAllowed ? 'on' : 'off'}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
