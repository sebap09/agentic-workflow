import type { Order } from './types.js';

export const orders: Order[] = [
  {
    orderNumber: 158873,
    customerId: 1,
    status: 'delivered',
    placedAt: '2024-12-02T10:14:00+01:00',
    items: [
      { sku: 'XM-BAUBLE-6', name: 'Glass bauble set (6 pcs)', quantity: 3, unitPrice: 89.0 },
      { sku: 'LED-GARLAND-10M', name: 'LED garland 10 m', quantity: 1, unitPrice: 149.0 },
      { sku: 'WD-REINDEER-L', name: 'Wooden reindeer, large', quantity: 1, unitPrice: 60.0 },
    ],
    total: 487.0,
    currency: 'PLN',
  },
  {
    orderNumber: 158902,
    customerId: 2,
    status: 'shipped',
    placedAt: '2024-12-05T16:40:00+01:00',
    items: [{ sku: 'LED-GARLAND-10M', name: 'LED garland 10 m', quantity: 2, unitPrice: 149.0 }],
    total: 298.0,
    currency: 'PLN',
  },
  {
    orderNumber: 158915,
    customerId: 3,
    status: 'pending',
    placedAt: '2024-12-09T09:02:00+01:00',
    items: [
      { sku: 'XM-BAUBLE-6', name: 'Glass bauble set (6 pcs)', quantity: 2, unitPrice: 89.0 },
      { sku: 'WD-REINDEER-L', name: 'Wooden reindeer, large', quantity: 2, unitPrice: 60.0 },
    ],
    total: 298.0,
    currency: 'PLN',
  },
  {
    orderNumber: 158931,
    customerId: 1,
    status: 'cancelled',
    placedAt: '2024-12-11T12:30:00+01:00',
    items: [{ sku: 'XM-STAR-TOPPER', name: 'Tree topper star', quantity: 1, unitPrice: 39.0 }],
    total: 39.0,
    currency: 'PLN',
  },
  {
    orderNumber: 158944,
    customerId: 4,
    status: 'delivered',
    placedAt: '2024-12-12T18:21:00+01:00',
    items: [{ sku: 'LED-GARLAND-10M', name: 'LED garland 10 m', quantity: 1, unitPrice: 149.0 }],
    total: 149.0,
    currency: 'PLN',
  },
];
