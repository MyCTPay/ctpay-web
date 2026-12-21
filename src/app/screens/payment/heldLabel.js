/** "15:29" in the diner's own time zone. */
export function clockTime(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * The tag for an item someone else has: an item in another diner's checkout is "Being paid", with the time it comes
 * back if that payment doesn't go through. It is never shown as paid.
 */
export function lockedLabel(item, labels) {
  const base = labels[item.status];
  if (!base) return base;
  if ((item.status === 'IN_CHECKOUT' || item.status === 'BEING_PAID') && item.heldUntil) {
    const time = clockTime(item.heldUntil);
    if (time) return `${base} · until ${time}`;
  }
  return base;
}
