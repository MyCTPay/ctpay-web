import { AdminIcon } from '@/common/icon';
import { Btn } from './shared';

export function MenuBar({ menus, selectedId, onSelect, onNew, onEdit, loading }) {
  const selected = menus.find(m => m.id === selectedId);

  return (
    <div className="cp-row-between" style={{ flexWrap: 'wrap', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <label htmlFor="menu-picker" style={{ color: 'var(--color-text-secondary)', fontWeight: 600, fontSize: 14 }}>Menu</label>
        <select
          id="menu-picker"
          className="cp-input cp-select"
          value={selectedId || ''}
          onChange={e => onSelect(e.target.value)}
          disabled={loading || menus.length === 0}
          style={{ minWidth: 220 }}
        >
          {menus.length === 0 && <option value="">No menus yet</option>}
          {menus.map(m => (
            <option key={m.id} value={m.id}>{m.name}{m.active ? '' : ' \u00b7 inactive'}</option>
          ))}
        </select>
      </div>

      <div className="cp-menu__items-actions">
        {selected && <Btn variant="secondary" onClick={() => onEdit(selected)}><AdminIcon.Edit /> Edit menu</Btn>}
        <Btn variant="primary" onClick={onNew}><AdminIcon.Plus /> New menu</Btn>
      </div>
    </div>
  );
}
