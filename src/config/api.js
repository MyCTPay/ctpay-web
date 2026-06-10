const AUTH_BASE       = import.meta.env.VITE_AUTH_BASE_URL            ?? '';
const RESTAURANT_BASE = import.meta.env.VITE_API_RESTAURANT_BASE_URL  ?? '';
const MENU_BASE       = import.meta.env.VITE_API_MENU_BASE_URL        ?? '';
const ORDER_BASE      = import.meta.env.VITE_API_ORDER_BASE_URL       ?? '';
const VERSION         = import.meta.env.VITE_API_VERSION;

export const RESTAURANT_ROOT  = `${RESTAURANT_BASE}/api/${VERSION}`;
export const MENU_ROOT        = `${MENU_BASE}/api/${VERSION}`;
export const ORDER_ROOT       = `${ORDER_BASE}/api/${VERSION}`;
export const AUTH_LOGIN_URL   = `${AUTH_BASE}/api/${VERSION}/${import.meta.env.VITE_API_AUTH_LOGIN_PATH}`;
export const AUTH_REFRESH_URL = `${AUTH_BASE}/api/${VERSION}/${import.meta.env.VITE_API_AUTH_REFRESH_PATH}`;
