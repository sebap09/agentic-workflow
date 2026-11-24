import express, { type Express, type Request, type Response } from 'express';
import { customers } from './data/customers.js';
import { orders } from './data/orders.js';

export function createMockingService(): Express {
  const app = express();

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.get('/customers', (_req: Request, res: Response) => {
    res.json(customers);
  });

  // Looked up by email, the same key DataExtractionAgent.extractData(email) uses.
  app.get('/customers/by-email/:email', (req: Request<{ email: string }>, res: Response) => {
    const customer = customers.find((c) => c.email === req.params.email);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    return res.json(customer);
  });

  app.get('/customers/:id/orders', (req: Request<{ id: string }>, res: Response) => {
    const customerId = Number(req.params.id);
    if (!customers.some((c) => c.id === customerId)) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    return res.json(orders.filter((o) => o.customerId === customerId));
  });

  app.get('/orders/:orderNumber', (req: Request<{ orderNumber: string }>, res: Response) => {
    const order = orders.find((o) => o.orderNumber === Number(req.params.orderNumber));
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    return res.json(order);
  });

  app.get('/orders/:orderNumber/customer', (req: Request<{ orderNumber: string }>, res: Response) => {
    const order = orders.find((o) => o.orderNumber === Number(req.params.orderNumber));
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const customer = customers.find((c) => c.id === order.customerId);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    return res.json(customer);
  });

  return app;
}
