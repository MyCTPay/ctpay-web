import { useState, useEffect } from 'react';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { MENU_ROOT } from '@/config/api';
import { Btn } from './shared';

function asList(data) {
  if (Array.isArray(data)) return data;
  return data?.content ?? data?.modifierGroups ?? [];
}

function selectionSummary(g) {
  const req = g.minSelections >= 1 ? `Required · min ${g.minSelections}` : 'Optional';
  const sel = g.maxSelections > 1  ? `Multi-select · max ${g.maxSelections}` : 'Single-select';
  return `${req} · ${sel}`;
}

export function ItemModifiersDialog({ open, item, restaurantId, onClose }) {
  const { execute: fetchLinked }  = useAPI({ errorMessage: 'Failed to load linked groups.' });
  const { execute: fetchAll }     = useAPI({ errorMessage: 'Failed to load modifier groups.' });
  const { execute: linkGroup }    = useAPI({ successMessage: 'Group linked.',   errorMessage: 'Failed to link group.' });
  const { execute: unlinkGroup }  = useAPI({ successMessage: 'Group unlinked.', errorMessage: 'Failed to unlink group.' });

  const [allGroups,  setAllGroups]  = useState([]);
  const [linkedIds,  setLinkedIds]  = useState(new Set());
  const [loading,    setLoading]    = useState(false);
  const [busyId,     setBusyId]     = useState(null);

  useEffect(() => {
    console.log("open", open);
    if (!open) {
      // Reset state when dialog closes so it's clean on next open.
      setAllGroups([]);
      setLinkedIds(new Set());
      setLoading(false);
      return;
    }
    const itemId = item?.id;
    if (!itemId || !restaurantId) return;
    setAllGroups([]);
    setLinkedIds(new Set());
    setLoading(true);
    Promise.all([
      fetchLinked(`${MENU_ROOT}/items/${itemId}/modifier-groups`),
      fetchAll(`${MENU_ROOT}/restaurants/${restaurantId}/modifier-groups`),
    ]).then(([{ data: linked }, { data: all }]) => {
      setLinkedIds(new Set(linked ? asList(linked).map(g => g.id) : []));
      setAllGroups(all ? asList(all).map(g => ({ id: g.id, name: g.name, minSelections: Number(g.minSelections ?? 0), maxSelections: Number(g.maxSelections ?? 1) })) : []);
      setLoading(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, restaurantId]);

  const handleLink = async groupId => {
    setBusyId(groupId);
    const { error } = await linkGroup(`${MENU_ROOT}/items/${item.id}/modifier-groups/${groupId}`, { method: 'POST' });
    if (!error) setLinkedIds(s => new Set([...s, groupId]));
    setBusyId(null);
  };

  const handleUnlink = async groupId => {
    setBusyId(groupId);
    const { error } = await unlinkGroup(`${MENU_ROOT}/items/${item.id}/modifier-groups/${groupId}`, { method: 'DELETE' });
    if (!error) setLinkedIds(s => { const n = new Set(s); n.delete(groupId); return n; });
    setBusyId(null);
  };

  const linked    = allGroups.filter(g =>  linkedIds.has(g.id));
  const available = allGroups.filter(g => !linkedIds.has(g.id));

  return (
    <Modal
      open={open} onClose={onClose} size="lg"
      title={`Modifier groups — ${item?.name ?? ''}`}
      subtitle="Link modifier groups to let guests customise this item."
      footer={<Btn variant="primary" onClick={onClose}>Done</Btn>}
    >
      {loading ? (
        <div className="cp-menu__empty" style={{ padding: 'var(--space-6) 0' }}>
          <h3>Loading…</h3>
        </div>
      ) : allGroups.length === 0 ? (
        <div className="cp-menu__empty" style={{ padding: 'var(--space-6) 0' }}>
          <h3>No modifier groups found.</h3>
          <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-2)' }}>
            Create modifier groups in the Modifiers tab first.
          </p>
        </div>
      ) : (
        <div className="cp-stack cp-stack-5">

          {/* Linked groups */}
          <div>
            <div className="cp-dash__sub" style={{ marginBottom: 'var(--space-3)' }}>
              Linked ({linked.length})
            </div>
            {linked.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                No modifier groups linked yet.
              </p>
            ) : (
              <div className="cp-menu-stack" style={{ gap: 'var(--space-2)' }}>
                {linked.map(g => (
                  <div key={g.id} className="cp-modifier-row cp-modifier-row--linked">
                    <div className="cp-modifier-row__info">
                      <div className="cp-modifier-row__name">{g.name}</div>
                      <div className="cp-modifier-row__meta">{selectionSummary(g)}</div>
                    </div>
                    <Btn
                      variant="ghost"
                      onClick={() => handleUnlink(g.id)}
                      disabled={busyId === g.id}
                      style={{ flexShrink: 0 }}
                    >
                      {busyId === g.id ? 'Removing…' : 'Remove'}
                    </Btn>
                  </div>
                ))}
              </div>
            )}
          </div>

          {available.length > 0 && (
            <>
              <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: 0 }} />

              {/* Available groups */}
              <div>
                <div className="cp-dash__sub" style={{ marginBottom: 'var(--space-3)' }}>
                  Available to link ({available.length})
                </div>
                <div className="cp-menu-stack" style={{ gap: 'var(--space-2)' }}>
                  {available.map(g => (
                    <div key={g.id} className="cp-modifier-row">
                      <div className="cp-modifier-row__info">
                        <div className="cp-modifier-row__name">{g.name}</div>
                        <div className="cp-modifier-row__meta">{selectionSummary(g)}</div>
                      </div>
                      <Btn
                        variant="secondary"
                        onClick={() => handleLink(g.id)}
                        disabled={busyId === g.id}
                        style={{ flexShrink: 0 }}
                      >
                        {busyId === g.id ? 'Linking…' : 'Link'}
                      </Btn>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

        </div>
      )}
    </Modal>
  );
}
