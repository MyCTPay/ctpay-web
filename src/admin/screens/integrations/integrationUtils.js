import { AUTH_ROOT, INTEGRATION_ROOT } from '@/config/api';

// Admin endpoints of integration-service (all need a PLATFORM_ADMIN token).
const ADMIN = `${INTEGRATION_ROOT}/admin`;

export const api = {
  connectors:   ()                 => `${ADMIN}/integration-connectors`,
  clients:      ()                 => `${ADMIN}/integration-clients`,
  client:       clientId           => `${ADMIN}/integration-clients/${clientId}`,
  links:        clientId           => `${ADMIN}/integration-clients/${clientId}/restaurants`,
  link:         (clientId, rid)    => `${ADMIN}/integration-clients/${clientId}/restaurants/${rid}`,
  credentials:  (clientId, rid, verify = true) =>
    `${ADMIN}/integration-clients/${clientId}/restaurants/${rid}/credentials${verify ? '' : '?verify=false'}`,
  tables:       (clientId, rid)    => `${ADMIN}/integration-clients/${clientId}/restaurants/${rid}/tables`,
  syncTables:   (clientId, rid)    => `${ADMIN}/integration-clients/${clientId}/restaurants/${rid}/tables/sync`,
  bill:         (clientId, rid, table) =>
    `${ADMIN}/integration-clients/${clientId}/restaurants/${rid}/bill?table=${encodeURIComponent(table)}`,
  payments:     (clientId, status) =>
    `${ADMIN}/integration-clients/${clientId}/partner-payments?limit=100${status ? `&status=${status}` : ''}`,
  retry:        paymentId          => `${ADMIN}/partner-payments/${paymentId}/retry`,
  portalRestaurants: clientId      => `${ADMIN}/integration-clients/${clientId}/partner-restaurants`,
  onlinePayments: (clientId, id)   => `${ADMIN}/integration-clients/${clientId}/partner-restaurants/${id}/online-payments`,
  resolve:      paymentId          => `${ADMIN}/partner-payments/${paymentId}/resolve`,
};

// Partner portal logins live in auth-service (users tied to the partner's clientId).
const PARTNER_USERS = `${AUTH_ROOT}/admin/partner-users`;

export const authApi = {
  logins:        clientId => `${PARTNER_USERS}?partnerClientId=${encodeURIComponent(clientId)}`,
  createLogin:   ()       => PARTNER_USERS,
  loginPassword: userId   => `${PARTNER_USERS}/${userId}/password`,
  loginStatus:   userId   => `${PARTNER_USERS}/${userId}/status`,
  login:         userId   => `${PARTNER_USERS}/${userId}`,
};

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;

/** A random 16-character password from the browser's secure random source (no look-alike characters). */
export function generatePassword(length = 16) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#%*-_';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => chars[b % chars.length]).join('');
}

export const FLOWS = [
  {
    value: 'GATEWAY_ONLY',
    label: 'Gateway only (flow 1)',
    short: 'Flow 1',
    blurb: "The partner's own QR menu sends diners to CTPay to pay.",
  },
  {
    value: 'TABLE_MIGRATION',
    label: 'Table migration (flow 2)',
    short: 'Flow 2',
    blurb: "CTPay syncs the partner's tables and prints a payment QR code per table.",
  },
];

export const flowShort = f => FLOWS.find(x => x.value === f)?.short ?? f;

export const CLIENT_STATUS_META = {
  ACTIVE:    { label: 'Active',    cls: 'active'    },
  SUSPENDED: { label: 'Suspended', cls: 'suspended' },
};

// Partner payment statuses (integration-service PartnerPaymentStatus) mapped onto the existing pill colours.
export const PAYMENT_STATUS_META = {
  HELD:             { label: 'Items held',      cls: 'pending'   },
  CHECKOUT_PENDING: { label: 'In checkout',     cls: 'pending'   },
  CAPTURING:        { label: 'Asking bank',     cls: 'pending'   },
  CONFIRMING:       { label: 'Reporting',       cls: 'pending'   },
  CONFIRM_RETRY:    { label: 'Retrying',        cls: 'pending'   },
  CONFIRMED:        { label: 'Confirmed',       cls: 'active'    },
  NEEDS_ATTENTION:  { label: 'Needs attention', cls: 'suspended' },
  RESOLVED:         { label: 'Resolved',        cls: 'active'    },
  FAILED:           { label: 'Failed',          cls: 'suspended' },
  CANCELLED:        { label: 'Cancelled',       cls: 'inactive'  },
  EXPIRED:          { label: 'Expired',         cls: 'inactive'  },
};

export const PAYMENT_STATUSES = Object.keys(PAYMENT_STATUS_META);

export const asList = data => (Array.isArray(data) ? data : (data?.content ?? data?.data ?? []));

export const fmtDate = iso => (iso
  ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  : '—');

export const fmtDateTime = iso => (iso
  ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  : '—');

export const fmtMoney = (amount, currency) => (amount == null
  ? '—'
  : `${Number(amount).toFixed(2)} ${currency ?? ''}`.trim());

export const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

/** The flow 1 link the partner builds for a table (see integration-service docs/partner-integrations.md). */
export const flowOneLinkExample = (clientId, externalRef = '{partnerRestaurantId}') =>
  `${window.location.origin}/pay/partner?clientId=${clientId}&restaurantId=${externalRef}&tableId={tableId}`;

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
