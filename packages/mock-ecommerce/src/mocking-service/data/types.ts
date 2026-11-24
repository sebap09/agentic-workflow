export type LoyaltyLevel = 'bronze' | 'silver' | 'gold';

export interface Customer {
  id: number;
  prefix: string;
  firstName: string;
  surname: string;
  email: string;
  phone: string;
  loyaltyLevel: LoyaltyLevel;
}

export interface OrderItem {
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export type OrderStatus = 'pending' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  orderNumber: number;
  customerId: number;
  status: OrderStatus;
  placedAt: string;
  items: OrderItem[];
  total: number;
  currency: 'PLN';
}
