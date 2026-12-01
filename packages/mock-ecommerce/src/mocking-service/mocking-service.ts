import { customers } from './data/customers.js';
import { orders } from './data/orders.js';
import type { Customer, Order } from '@agentic-workflow/shared';

export class MockingService {
  findAllCustomers(): Customer[] {
    return customers;
  }

  findCustomerByEmail(email: string): Customer | undefined {
    return customers.find((c) => c.email === email);
  }

  findCustomerById(customerId: number): Customer | undefined {
    return customers.find((c) => c.id === customerId);
  }

  findOrderByOrderNumber(orderNumber: number): Order | undefined {
    return orders.find((o) => o.orderNumber === orderNumber);
  }

  findCustomerRelatedToOrder(orderNumber: number): Customer | undefined {
    const order = this.findOrderByOrderNumber(orderNumber);
    if (!order) {
      return undefined;
    }
    return this.findCustomerById(order.customerId);
  }
}
