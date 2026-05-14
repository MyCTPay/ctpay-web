/**
 * App-specific content: mock payment session, order items, tip options.
 * In production this data arrives via URL params / API response.
 */

export const session = {
  restaurant: 'The Olive Bistro',
  table: 12,
  currency: '$',
};

export const order = {
  items: [
    { id: 1, name: 'Grilled Sea Bass', qty: 1, price: 18.5 },
    { id: 2, name: 'Mezze Platter', qty: 1, price: 12.0 },
    { id: 3, name: 'Sparkling Water (500ml)', qty: 2, price: 3.0 },
    { id: 4, name: 'Tiramisu', qty: 1, price: 6.8 },
  ],
};

export const tipOptions = [
  { label: 'No tip', value: 0 },
  { label: '10%', value: 10 },
  { label: '15%', value: 15 },
  { label: '18%', value: 18 },
  { label: '20%', value: 20 },
];
