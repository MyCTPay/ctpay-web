import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// ── Backend target configuration ──────────────────────────────────────────
//
// Two modes, controlled entirely through .env files (never edit this file):
//
//  PROXY mode (default)
//    Leave all VITE_API_*_BASE_URL empty.
//    The app makes relative /api/v1/… requests; Vite forwards them to the
//    targets defined by PROXY_*_TARGET below.
//    → Switch target: change PROXY_*_TARGET in .env  (local backend)
//                  or override in .env.local          (remote device)
//
//  DIRECT mode
//    Set VITE_API_*_BASE_URL=http://<host>:<port> in .env.local.
//    The app calls the backend directly; the proxy is bypassed.
//    → Useful when running the frontend from a browser on a different machine.
//
// ─────────────────────────────────────────────────────────────────────────

export default defineConfig(({ mode }) => {
  // Load all env vars (including non-VITE_ ones used only here for proxy targets).
  const env = loadEnv(mode, process.cwd(), '');

  const AUTH_TARGET       = env.PROXY_AUTH_TARGET       || 'http://127.0.0.1:8081';
  const RESTAURANT_TARGET = env.PROXY_RESTAURANT_TARGET || 'http://127.0.0.1:8082';
  const MENU_TARGET       = env.PROXY_MENU_TARGET       || 'http://127.0.0.1:8083';
  const ORDER_TARGET      = env.PROXY_ORDER_TARGET      || 'http://127.0.0.1:8085';
  const PAYMENT_TARGET    = env.PROXY_PAYMENT_TARGET    || 'http://127.0.0.1:8086';
  const COMPLAINT_TARGET  = env.PROXY_COMPLAINT_TARGET  || 'http://127.0.0.1:8089';
  const INTEGRATION_TARGET = env.PROXY_INTEGRATION_TARGET || 'http://127.0.0.1:8090';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        // Auth service (8081)
        '/api/v1/auth': {
          target: AUTH_TARGET,
          changeOrigin: true,
        },

        // Menu service (8083) — regex must come before the generic /restaurants rule.
        '^/api/v1/restaurants/[^/]+/(menus|items|modifier-groups)': {
          target: MENU_TARGET,
          changeOrigin: true,
        },
        '/api/v1/menus': {
          target: MENU_TARGET,
          changeOrigin: true,
        },
        '/api/v1/items': {
          target: MENU_TARGET,
          changeOrigin: true,
        },
        '/api/v1/modifier-groups': {
          target: MENU_TARGET,
          changeOrigin: true,
        },

        // Restaurant service (8082)
        '/api/v1/restaurants': {
          target: RESTAURANT_TARGET,
          changeOrigin: true,
        },
        '/api/v1/branches': {
          target: RESTAURANT_TARGET,
          changeOrigin: true,
        },
        '/api/v1/tables': {
          target: RESTAURANT_TARGET,
          changeOrigin: true,
        },

        // Order service (8085) — specific sub-paths must come before the generic rule.
        '^/api/v1/orders/[^/]+/payments': {
          target: PAYMENT_TARGET,
          changeOrigin: true,
        },
        '/api/v1/orders': {
          target: ORDER_TARGET,
          changeOrigin: true,
        },

        // Complaint service (8089)
        '/api/v1/complaints': {
          target: COMPLAINT_TARGET,
          changeOrigin: true,
        },

        // Integration service (8090) — diner payments for partner POS bills (BIMPOS…)
        '/api/v1/partner-pay': {
          target: INTEGRATION_TARGET,
          changeOrigin: true,
        },
        // Auth service admin: partner portal logins (/admin/partner-users).
        '/api/v1/admin/partner-users': {
          target: AUTH_TARGET,
          changeOrigin: true,
        },
        // Restaurant service admin (Lite modules switches, PUT /admin/restaurants/{id}/modules/{module}).
        '/api/v1/admin/restaurants': {
          target: RESTAURANT_TARGET,
          changeOrigin: true,
        },
        // Integration service admin (partners, restaurant links, logins, tables, partner payments).
        // Listed one by one because /api/v1/admin/restaurants above belongs to restaurant-service.
        '/api/v1/admin/integration-clients': {
          target: INTEGRATION_TARGET,
          changeOrigin: true,
        },
        '/api/v1/admin/integration-connectors': {
          target: INTEGRATION_TARGET,
          changeOrigin: true,
        },
        '/api/v1/admin/partner-payments': {
          target: INTEGRATION_TARGET,
          changeOrigin: true,
        },

        // Payment service (8086) — BOB checkout sessions + payment capture
        '/api/v1/sessions': {
          target: PAYMENT_TARGET,
          changeOrigin: true,
        },
        '/api/v1/payments': {
          target: PAYMENT_TARGET,
          changeOrigin: true,
        },
      },
    },
  };
});
