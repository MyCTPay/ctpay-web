import { useState, useMemo, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AdminIcon } from '@/common/icon';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { useAuth } from '@/app/context/AuthContext';
import { RESTAURANT_ROOT } from '@/config/api';


const byOrder  = (a, b) => a.order - b.order || (a.name || '').localeCompare(b.name || '');
const byNumber = (a, b) => {
  const an = parseInt(a.number, 10), bn = parseInt(b.number, 10);
  if (!isNaN(an) && !isNaN(bn) && an !== bn) return an - bn;
  return String(a.number).localeCompare(String(b.number), undefined, { numeric: true });
};

function Btn({ variant = 'primary', size, disabled, onClick, children, type = 'button', style }) {
  const cls = ['cp-btn', `cp-btn--${variant}`, size === 'lg' && 'cp-btn--lg'].filter(Boolean).join(' ');
  return <button type={type} className={cls} disabled={disabled} onClick={onClick} style={style}>{children}</button>;
}

function SectionDialog({ open, mode, initial, nextOrder, onClose, onSubmit, loading }) {
  const [name, setName] = useState('');
  const [order, setOrder] = useState(1);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setOrder(initial?.order ?? nextOrder ?? 1);
    setTouched(false);
  }, [open, initial, nextOrder]);

  const nameError = touched && !name.trim() ? 'Name is required' : '';

  const submit = e => {
    e.preventDefault();
    setTouched(true);
    if (!name.trim()) return;
    onSubmit({ ...(initial || {}), name: name.trim(), order: Number(order) || 1 });
  };

  return (
    <Modal
      open={open} onClose={onClose}
      title={mode === 'edit' ? 'Edit section' : 'New section'}
      subtitle={mode === 'edit' ? 'Update how this section appears.' : 'Group tables by area — patio, bar, main dining, etc.'}
      footer={<><Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn><Btn variant="primary" onClick={submit} disabled={loading}>{mode === 'edit' ? (loading ? 'Saving…' : 'Save changes') : (loading ? 'Creating…' : 'Create section')}</Btn></>}
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Section name" htmlFor="sec-name" error={nameError}>
          <Input id="sec-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Patio" autoFocus error={nameError} />
        </Field>
        <Field label="Display order" htmlFor="sec-order" hint="Lower numbers appear first.">
          <Input id="sec-order" type="number" min={1} value={order} onChange={e => setOrder(e.target.value)} style={{ maxWidth: 120 }} />
        </Field>
      </form>
    </Modal>
  );
}

function TableDialog({ open, mode, initial, sections, defaultSectionId, onClose, onSubmit, loading }) {
  const [number, setNumber] = useState('');
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState(2);
  const [sectionId, setSectionId] = useState('');
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    setNumber(initial?.number || '');
    setName(initial?.name || '');
    setCapacity(initial?.capacity ?? 2);
    setSectionId(initial ? (initial.sectionId || '__none') : (defaultSectionId || '__none'));
    setTouched({});
  }, [open, initial, defaultSectionId]);

  const numberError = touched.number && !String(number).trim() ? 'Table number is required' : '';
  const capError    = touched.cap && (capacity === '' || isNaN(Number(capacity)) || Number(capacity) < 0) ? 'Enter a valid number' : '';

  const submit = e => {
    e.preventDefault();
    setTouched({ number: true, cap: true });
    if (!String(number).trim() || isNaN(Number(capacity))) return;
    onSubmit({ ...(initial || {}), number: String(number).trim(), name: name.trim(), capacity: Number(capacity), sectionId: sectionId === '__none' ? null : sectionId });
  };

  return (
    <Modal
      open={open} onClose={onClose}
      title={mode === 'edit' ? 'Edit table' : 'New table'}
      subtitle={mode === 'edit' ? "Update this table's details." : 'Add a table to your floor plan.'}
      footer={<><Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn><Btn variant="primary" onClick={submit} disabled={loading}>{mode === 'edit' ? (loading ? 'Saving…' : 'Save changes') : (loading ? 'Creating…' : 'Create table')}</Btn></>}
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <div className="cp-grid-2">
          <Field label="Table number" htmlFor="tbl-num" error={numberError} hint="Shown to staff and on the QR.">
            <Input id="tbl-num" value={number} onChange={e => setNumber(e.target.value)} onBlur={() => setTouched(t => ({ ...t, number: true }))} placeholder="e.g. 12 or B3" autoFocus error={numberError} />
          </Field>
          <Field label="Seating capacity" htmlFor="tbl-cap" error={capError}>
            <Input id="tbl-cap" type="number" min={0} value={capacity} onChange={e => setCapacity(e.target.value)} onBlur={() => setTouched(t => ({ ...t, cap: true }))} error={capError} />
          </Field>
        </div>
        <Field label="Display name (optional)" htmlFor="tbl-name" hint='A friendlier label, e.g. "Window booth".'>
          <Input id="tbl-name" value={name} onChange={e => setName(e.target.value)} placeholder="Window, Patio corner, Booth 4…" />
        </Field>
        <Field label="Section" htmlFor="tbl-section" hint="Tables can be unsectioned — they'll show at the bottom.">
          <select id="tbl-section" className="cp-input cp-select" value={sectionId} onChange={e => setSectionId(e.target.value)}>
            <option value="__none">— No section —</option>
            {[...sections].sort(byOrder).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  );
}

function ConfirmDialog({ open, title, message, danger, confirmLabel = 'Delete', onClose, onConfirm, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={onConfirm} disabled={loading}
            style={danger ? { background: 'linear-gradient(135deg,#ef4444,#dc2626)', boxShadow: '0 10px 30px rgba(239,68,68,0.3)' } : undefined}>
            {loading ? 'Deleting…' : confirmLabel}
          </Btn>
        </>
      }
    >
      <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: 0 }}>{message}</p>
    </Modal>
  );
}

/* ---- Table QR modal ---- */
function TableQrModal({ table, open, onClose }) {
  const [copied, setCopied] = useState(false);
  const url = table ? `${window.location.origin}/pay/table/${table.id}` : '';

  const copyUrl = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!table) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Table QR — Table ${table.number}${table.name ? ` · ${table.name}` : ''}`}
      subtitle="Customers scan this to view their order and pay"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Close</Btn>
          <Btn variant="secondary" onClick={copyUrl}>
            {copied ? <><AdminIcon.Check /> Copied!</> : <><AdminIcon.QrCode /> Copy link</>}
          </Btn>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-5)', padding: 'var(--space-3) 0' }}>
        <div style={{ background: '#fff', padding: 16, borderRadius: 'var(--radius-md)' }}>
          <QRCodeSVG value={url} size={220} />
        </div>
        <div style={{ textAlign: 'center' }}>
          <code style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-text-secondary)', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
            {url}
          </code>
        </div>
      </div>
    </Modal>
  );
}

function TableGrid({ tables, onEdit, onDelete, onQr, onAdd, emptyLabel }) {
  if (!tables.length) {
    return (
      <div className="cp-menu__empty cp-menu__empty--lg">
        <h3>{emptyLabel}</h3>
        {onAdd && <Btn variant="primary" onClick={onAdd}><AdminIcon.Plus /> Add a table</Btn>}
      </div>
    );
  }
  return (
    <div className="cp-tables-grid">
      {tables.map(t => (
        <div key={t.id} className="cp-tablecard">
          <div className="cp-tablecard__top">
            <div>
              <div className="cp-tablecard__num">{t.number}</div>
              {t.name && <div className="cp-tablecard__name">{t.name}</div>}
            </div>
            <button type="button" className="cp-tablecard__qr" title="Show QR code" onClick={() => onQr(t)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex' }}><AdminIcon.QrCode /></button>
          </div>
          <div className="cp-tablecard__meta">
            <AdminIcon.Users />
            <span>{t.capacity} {t.capacity === 1 ? 'seat' : 'seats'}</span>
          </div>
          <div className="cp-tablecard__actions">
            <button type="button" className="cp-iconbtn" onClick={() => onEdit(t)} aria-label={`Edit table ${t.number}`}><AdminIcon.Edit /></button>
            <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => onDelete(t)} aria-label={`Delete table ${t.number}`}><AdminIcon.Trash /></button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableManagement() {
  const { user } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;

  const { execute: fetchSections, loading: loadingSections } = useAPI({
    errorMessage: 'Failed to load sections.',
  });
  const { execute: createSection, loading: creatingSection } = useAPI({
    successMessage: 'Section created.',
    errorMessage:   'Failed to create section.',
  });
  const { execute: updateSection, loading: updatingSection } = useAPI({
    successMessage: 'Section updated.',
    errorMessage:   'Failed to update section.',
  });
  const { execute: deleteSection, loading: deletingSection } = useAPI({
    successMessage: 'Section deleted.',
    errorMessage:   'Failed to delete section.',
  });
  const { execute: createTable, loading: creatingTable } = useAPI({
    successMessage: 'Table created.',
    errorMessage:   'Failed to create table.',
  });
  const { execute: updateTable, loading: updatingTable } = useAPI({
    successMessage: 'Table updated.',
    errorMessage:   'Failed to update table.',
  });
  const { execute: deleteTable, loading: deletingTable } = useAPI({
    successMessage: 'Table deleted.',
    errorMessage:   'Failed to delete table.',
  });

  const [sections, setSections] = useState([]);
  const [tables, setTables] = useState([]);
  const [collapsed, setCollapsed] = useState({});
  const [qrTable, setQrTable] = useState(null);
  const [secDialog, setSecDialog] = useState({ open: false, mode: 'create', initial: null });
  const [tblDialog, setTblDialog] = useState({ open: false, mode: 'create', initial: null, defaultSectionId: null });
  const [confirm, setConfirm] = useState({ open: false, type: null });

  useEffect(() => {
    const branchId = userRef.current?.branchId;
    if (!branchId) return;

    fetchSections(
      `${RESTAURANT_ROOT}/branches/${branchId}/sections`,
    ).then(({ data }) => {
      if (!data) return;
      const rawSections = Array.isArray(data) ? data : (data.sections ?? data.content ?? []);
      const mappedSections = [];
      const mappedTables   = [];

      for (const s of rawSections) {
        mappedSections.push({ id: s.id, name: s.name, order: s.displayOrder ?? s.order ?? 0 });
        for (const t of s.tables ?? []) {
          mappedTables.push({
            id:        t.id,
            sectionId: s.id,
            number:    String(t.number ?? t.tableNumber ?? ''),
            name:      t.name ?? '',
            capacity:  Number(t.capacity ?? t.seatingCapacity ?? 0),
          });
        }
      }

      setSections(mappedSections);
      setTables(mappedTables);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sortedSections = useMemo(() => [...sections].sort(byOrder), [sections]);

  const tablesBySection = useMemo(() => {
    const m = { __none: [] };
    for (const s of sections) m[s.id] = [];
    for (const t of tables) {
      const k = t.sectionId || '__none';
      (m[k] = m[k] || []).push(t);
    }
    for (const k of Object.keys(m)) m[k].sort(byNumber);
    return m;
  }, [tables, sections]);

  const tableCountBySection = useMemo(() => {
    const m = {};
    for (const t of tables) { const k = t.sectionId || '__none'; m[k] = (m[k] || 0) + 1; }
    return m;
  }, [tables]);

  const totalSeatsBySection = useMemo(() => {
    const m = {};
    for (const t of tables) { const k = t.sectionId || '__none'; m[k] = (m[k] || 0) + (Number(t.capacity) || 0); }
    return m;
  }, [tables]);

  const toggleCollapsed = id => setCollapsed(c => ({ ...c, [id]: !c[id] }));

  const openNewSection  = () => setSecDialog({ open: true, mode: 'create', initial: null });
  const openEditSection = s => setSecDialog({ open: true, mode: 'edit', initial: s });
  const closeSection    = () => setSecDialog(d => ({ ...d, open: false }));

  const saveSection = async data => {
    const branchId = userRef.current?.branchId;
    const sectionUrl = `${RESTAURANT_ROOT}/branches/${branchId}/sections`;

    if (secDialog.mode === 'edit') {
      const { error } = await updateSection(
        `${sectionUrl}/${data.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ name: data.name, displayOrder: data.order }),
        },
      );
      if (!error) {
        setSections(ss => ss.map(s => s.id === data.id ? { ...s, name: data.name, order: data.order } : s));
        closeSection();
      }
      return;
    }

    const { data: created } = await createSection(
      sectionUrl,
      {
        method: 'POST',
        body: JSON.stringify({ name: data.name, displayOrder: data.order }),
      },
    );

    if (created) {
      setSections(ss => [...ss, { id: created.id, name: created.name, order: created.displayOrder }]);
      closeSection();
    }
  };

  const requestDeleteSection = s => {
    const count = tableCountBySection[s.id] || 0;
    setConfirm({
      open: true,
      type: 'deleteSection',
      title: `Delete "${s.name}"?`,
      message: count > 0
        ? `This section contains ${count} table${count === 1 ? '' : 's'}. They will become unsectioned. This cannot be undone.`
        : 'This section will be removed. This cannot be undone.',
      danger: true,
      confirmLabel: 'Delete section',
      onConfirm: async () => {
        const branchId = userRef.current?.branchId;
        const { error } = await deleteSection(
          `${RESTAURANT_ROOT}/branches/${branchId}/sections/${s.id}`,
          { method: 'DELETE' },
        );
        if (!error) {
          setTables(ts => ts.map(t => t.sectionId === s.id ? { ...t, sectionId: null } : t));
          setSections(ss => ss.filter(x => x.id !== s.id));
          setConfirm({ open: false, type: null });
        }
      },
    });
  };

  const openNewTable  = sectionId => setTblDialog({ open: true, mode: 'create', initial: null, defaultSectionId: sectionId });
  const openEditTable = t => setTblDialog({ open: true, mode: 'edit', initial: t });
  const closeTable    = () => setTblDialog(d => ({ ...d, open: false }));

  const saveTable = async data => {
    const branchId  = userRef.current?.branchId;
    const tableUrl  = `${RESTAURANT_ROOT}/branches/${branchId}/tables`;
    const body = JSON.stringify({
      sectionId:   data.sectionId ?? null,
      tableNumber: data.number,
      displayName: data.name,
      capacity:    data.capacity,
    });

    if (tblDialog.mode === 'edit') {
      const { error } = await updateTable(`${tableUrl}/${data.id}`, { method: 'PATCH', body });
      if (!error) {
        setTables(ts => ts.map(t => t.id === data.id
          ? { ...t, sectionId: data.sectionId, number: data.number, name: data.name, capacity: data.capacity }
          : t,
        ));
        closeTable();
      }
      return;
    }

    const { data: created } = await createTable(tableUrl, { method: 'POST', body });
    if (created) {
      setTables(ts => [...ts, {
        id:        created.id,
        sectionId: created.sectionId ?? data.sectionId ?? null,
        number:    created.tableNumber ?? data.number,
        name:      created.displayName ?? data.name,
        capacity:  Number(created.capacity ?? data.capacity),
      }]);
      closeTable();
    }
  };

  const requestDeleteTable = t => {
    setConfirm({
      open: true,
      type: 'deleteTable',
      title: `Delete table ${t.number}?`,
      message: 'This table will be removed. Its permanent QR code will no longer route here. This cannot be undone.',
      danger: true,
      confirmLabel: 'Delete table',
      onConfirm: async () => {
        const branchId = userRef.current?.branchId;
        const { error } = await deleteTable(
          `${RESTAURANT_ROOT}/branches/${branchId}/tables/${t.id}`,
          { method: 'DELETE' },
        );
        if (!error) {
          setTables(ts => ts.filter(x => x.id !== t.id));
          setConfirm({ open: false, type: null });
        }
      },
    });
  };

  const nextSecOrder = (sortedSections[sortedSections.length - 1]?.order || 0) + 1;
  const unsectionedTables = tablesBySection.__none || [];
  const totalSeats = tables.reduce((s, t) => s + (Number(t.capacity) || 0), 0);

  const ChevronBtn = ({ id, isCollapsed }) => (
    <button type="button" className="cp-catcard__toggle" onClick={() => toggleCollapsed(id)} aria-expanded={!isCollapsed} aria-label={isCollapsed ? 'Expand' : 'Collapse'}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isCollapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 160ms' }}>
        <path d="m6 9 6 6 6-6"/>
      </svg>
    </button>
  );

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Table Management</h1>
          <div className="cp-dash__sub">{sections.length} section{sections.length === 1 ? '' : 's'} · {tables.length} tables · {totalSeats} seats</div>
        </div>
        <div className="cp-menu__items-actions">
          <Btn variant="secondary" onClick={() => openNewTable(null)}><AdminIcon.Plus /> New table</Btn>
          <Btn variant="primary" onClick={openNewSection}><AdminIcon.Plus /> New section</Btn>
        </div>
      </header>

      <div className="cp-banner" role="note">
        <span className="cp-banner__icon"><AdminIcon.Info /></span>
        <div>
          <div className="cp-banner__title">Permanent QR system</div>
          <p className="cp-banner__body">
            Each table gets one permanent QR code. Customers scan the same QR code to see their current order
            and pay. Use <code>Table QR Management</code> to add or remove items for each table.
          </p>
        </div>
      </div>

      {loadingSections ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>Loading sections…</h3>
        </div>
      ) : sortedSections.length === 0 && unsectionedTables.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No tables or sections yet.</h3>
          <Btn variant="primary" onClick={openNewSection}><AdminIcon.Plus /> Create your first section</Btn>
        </div>
      ) : (
        <div className="cp-menu-stack">
          {sortedSections.map(s => {
            const list = tablesBySection[s.id] || [];
            const isCollapsed = !!collapsed[s.id];
            return (
              <section key={s.id} className="cp-catcard">
                <header className="cp-catcard__header">
                  <ChevronBtn id={s.id} isCollapsed={isCollapsed} />
                  <div className="cp-catcard__heading">
                    <div className="cp-catcard__eyebrow">Order {s.order} · {tableCountBySection[s.id] || 0} table{(tableCountBySection[s.id] || 0) === 1 ? '' : 's'} · {totalSeatsBySection[s.id] || 0} seats</div>
                    <h2 className="cp-catcard__title">{s.name}</h2>
                  </div>
                  <div className="cp-catcard__actions">
                    <Btn variant="secondary" onClick={() => openNewTable(s.id)}><AdminIcon.Plus /> New table</Btn>
                    <button type="button" className="cp-iconbtn" onClick={() => openEditSection(s)} aria-label={`Edit ${s.name}`}><AdminIcon.Edit /></button>
                    <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => requestDeleteSection(s)} aria-label={`Delete ${s.name}`}><AdminIcon.Trash /></button>
                  </div>
                </header>
                {!isCollapsed && (
                  <div className="cp-catcard__body">
                    <TableGrid tables={list} onEdit={openEditTable} onDelete={requestDeleteTable} onQr={setQrTable} onAdd={() => openNewTable(s.id)} emptyLabel={`No tables in ${s.name} yet.`} />
                  </div>
                )}
              </section>
            );
          })}

          {unsectionedTables.length > 0 && (
            <section className="cp-catcard">
              <header className="cp-catcard__header">
                <ChevronBtn id="__none" isCollapsed={!!collapsed.__none} />
                <div className="cp-catcard__heading">
                  <div className="cp-catcard__eyebrow">No section · {unsectionedTables.length} table{unsectionedTables.length === 1 ? '' : 's'} · {totalSeatsBySection.__none || 0} seats</div>
                  <h2 className="cp-catcard__title">Unsectioned</h2>
                  <p className="cp-catcard__desc">Tables that don't belong to any section. Edit a table to assign it to one.</p>
                </div>
                <div className="cp-catcard__actions">
                  <Btn variant="secondary" onClick={() => openNewTable(null)}><AdminIcon.Plus /> New table</Btn>
                </div>
              </header>
              {!collapsed.__none && (
                <div className="cp-catcard__body">
                  <TableGrid tables={unsectionedTables} onEdit={openEditTable} onDelete={requestDeleteTable} onQr={setQrTable} onAdd={() => openNewTable(null)} emptyLabel="No unsectioned tables." />
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <TableQrModal table={qrTable} open={!!qrTable} onClose={() => setQrTable(null)} />
      <SectionDialog open={secDialog.open} mode={secDialog.mode} initial={secDialog.initial} nextOrder={nextSecOrder} onClose={closeSection} onSubmit={saveSection} loading={creatingSection || updatingSection} />
      <TableDialog open={tblDialog.open} mode={tblDialog.mode} initial={tblDialog.initial} sections={sections} defaultSectionId={tblDialog.defaultSectionId} onClose={closeTable} onSubmit={saveTable} loading={creatingTable || updatingTable} />
      <ConfirmDialog open={confirm.open} title={confirm.title} message={confirm.message} danger={confirm.danger} confirmLabel={confirm.confirmLabel} onClose={() => setConfirm({ open: false, type: null })} onConfirm={confirm.onConfirm} loading={(confirm.type === 'deleteSection' && deletingSection) || (confirm.type === 'deleteTable' && deletingTable)} />
    </>
  );
}
