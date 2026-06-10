export const STATUSES = [
  { value: 'active',    label: 'Active'    },
  { value: 'inactive',  label: 'Inactive'  },
  { value: 'suspended', label: 'Suspended' },
];

export const STATUS_META = {
  active:    { label: 'Active',    cls: 'active'    },
  inactive:  { label: 'Inactive',  cls: 'inactive'  },
  suspended: { label: 'Suspended', cls: 'suspended' },
};

export const EMPTY_RESTAURANT_FORM = { name: '', slug: '', status: 'active' };
export const EMPTY_BRANCH_FORM     = { name: '', ownerName: '', phone: '', address: '', ownerEmail: '', status: 'active', cuisine: '' };

// Normalise a restaurant from the API: status arrives as uppercase ("ACTIVE"),
// branches may be absent on the list endpoint; branchCount is returned on list.
export const normalizeRestaurant = r => ({
  ...r,
  status:   (r.status ?? 'inactive').toLowerCase(),
  branches: r.branches ?? [],
  branchCount: Number(r.branchCount ?? r.branches?.length ?? 0),
});

export const newId       = () => `r_${Math.random().toString(36).slice(2, 8)}`;
export const newBranchId = () => `b_${Math.random().toString(36).slice(2, 8)}`;
export const slugify     = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const fmtDate     = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
