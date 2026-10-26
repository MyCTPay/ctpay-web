import { useEffect, useState } from 'react';
import { RESTAURANT_ROOT } from '@/config/api';

/**
 * CTPay Lite modules a restaurant has: POS (menu, tables, QR, orders) and
 * PAYMENTS (online payment through the BOB gateway).
 *
 * If the lookup fails we assume both, matching the backend's fail-open default;
 * payment-service still refuses online payments for POS-only restaurants.
 */
const ALL_MODULES = ['POS', 'PAYMENTS'];
const cache = new Map(); // restaurantId -> Promise<string[]>

export function fetchRestaurantModules(restaurantId) {
  if (restaurantId == null) return Promise.resolve(ALL_MODULES);
  if (!cache.has(restaurantId)) {
    const p = fetch(`${RESTAURANT_ROOT}/restaurants/${restaurantId}/modules`)
      .then(res => (res.ok ? res.json() : null))
      .then(body => (Array.isArray(body?.modules) ? body.modules : ALL_MODULES))
      .catch(() => ALL_MODULES);
    cache.set(restaurantId, p);
    // Let a module change reach open tabs within a minute.
    setTimeout(() => cache.delete(restaurantId), 60_000);
  }
  return cache.get(restaurantId);
}

/** Drop cached values, e.g. after an admin toggles a module. */
export function invalidateRestaurantModules(restaurantId) {
  if (restaurantId == null) cache.clear();
  else cache.delete(restaurantId);
}

export function useRestaurantModules(restaurantId) {
  const [modules, setModules] = useState(null);

  useEffect(() => {
    let active = true;
    fetchRestaurantModules(restaurantId).then(m => { if (active) setModules(m); });
    return () => { active = false; };
  }, [restaurantId]);

  return {
    modules:     modules ?? ALL_MODULES,
    loading:     modules === null,
    hasPos:      (modules ?? ALL_MODULES).includes('POS'),
    hasPayments: (modules ?? ALL_MODULES).includes('PAYMENTS'),
  };
}
