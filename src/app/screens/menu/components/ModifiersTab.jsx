import { useState, useEffect } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { MENU_ROOT } from '@/config/api';
import { Btn, formatDelta } from './shared';
import { ModifierGroupDialog } from './ModifierGroupDialog';
import { ModifierDialog } from './ModifierDialog';

function asList(data) {
  if (Array.isArray(data)) return data;
  return data?.content ?? data?.modifierGroups ?? data?.modifiers ?? [];
}

const mapGroup = g => ({
  id:            g.id,
  name:          g.name,
  minSelections: Number(g.minSelections ?? 0),
  maxSelections: Number(g.maxSelections ?? 1),
  modifiers:     [],
});
const mapModifier = m => ({ id: m.id, name: m.name, priceDelta: Number(m.priceDelta ?? 0) });

function selectionSummary(group) {
  const req = group.minSelections >= 1 ? `Required · min ${group.minSelections}` : 'Optional';
  const sel = group.maxSelections > 1  ? `Multi-select · max ${group.maxSelections}` : 'Single-select';
  return `${req} · ${sel}`;
}

function ConfirmDialog({ open, title, message, onClose, onConfirm, loading }) {
  return (
    <Modal
      open={open} onClose={onClose} title={title}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn
            variant="primary" onClick={onConfirm} disabled={loading}
            style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)', boxShadow: '0 10px 30px rgba(239,68,68,0.3)' }}
          >
            {loading ? 'Deleting…' : 'Delete'}
          </Btn>
        </>
      }
    >
      <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: 0 }}>{message}</p>
    </Modal>
  );
}

export function ModifiersTab({ restaurantId }) {
  const { execute: fetchGroups }                                       = useAPI({ errorMessage: 'Failed to load modifier groups.' });
  const { execute: createGroup,   loading: creatingGroup }             = useAPI({ successMessage: 'Modifier group created.', errorMessage: 'Failed to create group.' });
  const { execute: updateGroup,   loading: updatingGroup }             = useAPI({ successMessage: 'Group updated.',          errorMessage: 'Failed to update group.' });
  const { execute: deleteGroup,   loading: deletingGroup }             = useAPI({ successMessage: 'Group deleted.',          errorMessage: 'Failed to delete group.' });
  const { execute: createModifier, loading: creatingModifier }         = useAPI({ successMessage: 'Modifier added.',         errorMessage: 'Failed to add modifier.' });
  const { execute: updateModifier, loading: updatingModifier }         = useAPI({ successMessage: 'Modifier updated.',       errorMessage: 'Failed to update modifier.' });
  const { execute: deleteModifier, loading: deletingModifier }         = useAPI({ successMessage: 'Modifier deleted.',       errorMessage: 'Failed to delete modifier.' });

  const [groups,      setGroups]      = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [groupDialog, setGroupDialog] = useState({ open: false, mode: 'create', initial: null });
  const [modDialog,   setModDialog]   = useState({ open: false, mode: 'create', initial: null, group: null });
  const [confirm,     setConfirm]     = useState({ open: false, type: null });

  useEffect(() => {
    if (!restaurantId) return;
    setLoading(true);
    fetchGroups(`${MENU_ROOT}/restaurants/${restaurantId}/modifier-groups`).then(({ data }) => {
      if (!data) { setLoading(false); return; }
      const rawGroups = asList(data);
      setGroups(rawGroups.map(g => ({
        ...mapGroup(g),
        modifiers: (g.modifiers ?? []).map(mapModifier),
      })));
      setLoading(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  // ── Group handlers ─────────────────────────────────────────────────────────

  const saveGroup = async data => {
    if (groupDialog.mode === 'edit') {
      const { error } = await updateGroup(`${MENU_ROOT}/modifier-groups/${data.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: data.name, minSelections: data.minSelections, maxSelections: data.maxSelections }),
      });
      if (!error) {
        setGroups(gs => gs.map(g => g.id === data.id
          ? { ...g, name: data.name, minSelections: data.minSelections, maxSelections: data.maxSelections }
          : g));
        setGroupDialog(d => ({ ...d, open: false }));
      }
      return;
    }

    const { data: created } = await createGroup(`${MENU_ROOT}/modifier-groups`, {
      method: 'POST',
      body: JSON.stringify({ restaurantId, name: data.name, minSelections: data.minSelections, maxSelections: data.maxSelections }),
    });
    if (created) {
      setGroups(gs => [...gs, mapGroup(created)]);
      setGroupDialog(d => ({ ...d, open: false }));
    }
  };

  const requestDeleteGroup = g => setConfirm({
    open: true, type: 'group', title: `Delete "${g.name}"?`,
    message: `This will permanently delete the group and all ${g.modifiers.length} modifier${g.modifiers.length === 1 ? '' : 's'} inside it. This cannot be undone.`,
    onConfirm: async () => {
      const { error } = await deleteGroup(`${MENU_ROOT}/modifier-groups/${g.id}`, { method: 'DELETE' });
      if (!error) {
        setGroups(gs => gs.filter(x => x.id !== g.id));
        setConfirm({ open: false, type: null });
      }
    },
  });

  // ── Modifier handlers ──────────────────────────────────────────────────────

  const saveModifier = async data => {
    const group = modDialog.group;
    if (!group) return;

    if (modDialog.mode === 'edit') {
      const { error } = await updateModifier(`${MENU_ROOT}/modifier-groups/${group.id}/modifiers/${data.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: data.name, priceDelta: data.priceDelta }),
      });
      if (!error) {
        setGroups(gs => gs.map(g => g.id === group.id
          ? { ...g, modifiers: g.modifiers.map(m => m.id === data.id ? { ...m, name: data.name, priceDelta: data.priceDelta } : m) }
          : g));
        setModDialog(d => ({ ...d, open: false }));
      }
      return;
    }

    const { data: created } = await createModifier(`${MENU_ROOT}/modifier-groups/${group.id}/modifiers`, {
      method: 'POST',
      body: JSON.stringify({ name: data.name, priceDelta: data.priceDelta }),
    });
    if (created) {
      setGroups(gs => gs.map(g => g.id === group.id
        ? { ...g, modifiers: [...g.modifiers, mapModifier(created)] }
        : g));
      setModDialog(d => ({ ...d, open: false }));
    }
  };

  const requestDeleteModifier = (g, m) => setConfirm({
    open: true, type: 'modifier', title: `Delete "${m.name}"?`,
    message: 'This modifier will be permanently removed from the group. This cannot be undone.',
    onConfirm: async () => {
      const { error } = await deleteModifier(`${MENU_ROOT}/modifier-groups/${g.id}/modifiers/${m.id}`, { method: 'DELETE' });
      if (!error) {
        setGroups(gs => gs.map(x => x.id === g.id
          ? { ...x, modifiers: x.modifiers.filter(mod => mod.id !== m.id) }
          : x));
        setConfirm({ open: false, type: null });
      }
    },
  });

  // ── Render ─────────────────────────────────────────────────────────────────

  const isDeleting = (confirm.type === 'group' && deletingGroup) || (confirm.type === 'modifier' && deletingModifier);

  return (
    <>
      <div className="cp-row-between" style={{ flexWrap: 'wrap', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
        <div className="cp-dash__sub">{groups.length} modifier group{groups.length === 1 ? '' : 's'}</div>
        <div className="cp-menu__items-actions">
          <Btn variant="primary" onClick={() => setGroupDialog({ open: true, mode: 'create', initial: null })}>
            <AdminIcon.Plus /> New group
          </Btn>
        </div>
      </div>

      {loading ? (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3>Loading modifiers…</h3></div>
      ) : groups.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No modifier groups yet.</h3>
          <Btn variant="primary" onClick={() => setGroupDialog({ open: true, mode: 'create', initial: null })}>
            <AdminIcon.Plus /> Create your first group
          </Btn>
        </div>
      ) : (
        <div className="cp-menu-stack">
          {groups.map(g => (
            <section key={g.id} className="cp-catcard">
              <header className="cp-catcard__header">
                <div className="cp-catcard__heading">
                  <div className="cp-catcard__eyebrow">{selectionSummary(g)}</div>
                  <h2 className="cp-catcard__title">{g.name}</h2>
                </div>
                <div className="cp-catcard__actions">
                  <Btn variant="secondary" onClick={() => setModDialog({ open: true, mode: 'create', initial: null, group: g })}>
                    <AdminIcon.Plus /> Add modifier
                  </Btn>
                  <button type="button" className="cp-iconbtn" onClick={() => setGroupDialog({ open: true, mode: 'edit', initial: g })} aria-label={`Edit ${g.name}`}>
                    <AdminIcon.Edit />
                  </button>
                  <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => requestDeleteGroup(g)} aria-label={`Delete ${g.name}`}>
                    <AdminIcon.Trash />
                  </button>
                </div>
              </header>

              <div className="cp-catcard__body">
                {g.modifiers.length === 0 ? (
                  <div className="cp-menu__empty cp-menu__empty--lg"><h3>No modifiers in this group yet.</h3></div>
                ) : (
                  <table className="cp-menu__table">
                    <thead>
                      <tr>
                        <th>Modifier</th>
                        <th style={{ width: 160, textAlign: 'right' }}>Price delta</th>
                        <th style={{ width: 80, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.modifiers.map(m => (
                        <tr key={m.id}>
                          <td><div className="cp-menu__item-name">{m.name}</div></td>
                          <td className="num cp-menu__price">{formatDelta(m.priceDelta)}</td>
                          <td>
                            <div className="cp-menu__row-actions">
                              <button type="button" className="cp-iconbtn" onClick={() => setModDialog({ open: true, mode: 'edit', initial: m, group: g })} aria-label={`Edit ${m.name}`}>
                                <AdminIcon.Edit />
                              </button>
                              <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => requestDeleteModifier(g, m)} aria-label={`Delete ${m.name}`}>
                                <AdminIcon.Trash />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      <ModifierGroupDialog
        open={groupDialog.open}
        mode={groupDialog.mode}
        initial={groupDialog.initial}
        onClose={() => setGroupDialog(d => ({ ...d, open: false }))}
        onSubmit={saveGroup}
        loading={creatingGroup || updatingGroup}
      />

      <ModifierDialog
        open={modDialog.open}
        mode={modDialog.mode}
        initial={modDialog.initial}
        groupName={modDialog.group?.name}
        onClose={() => setModDialog(d => ({ ...d, open: false }))}
        onSubmit={saveModifier}
        loading={creatingModifier || updatingModifier}
      />

      <ConfirmDialog
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        onClose={() => setConfirm({ open: false, type: null })}
        onConfirm={confirm.onConfirm}
        loading={isDeleting}
      />
    </>
  );
}
