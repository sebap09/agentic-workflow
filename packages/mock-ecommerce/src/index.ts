import { MockingService } from './mocking-service/mocking-service.js';
import express, { type Express, type Request, type Response } from 'express';
import { ComplaintService } from './complaint-service/compliant-service.js';
import { logger } from '@agentic-workflow/shared';
import { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream.js';
import { type ComplaintResponseDto } from '../../mock-ecommerce/src/complaint-service/compliant-service.js';
import cors from "cors";

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(cors({
  origin: 'http://localhost:5000', // Allow your frontend origin
}));

const complaintService = new ComplaintService();
const mockingService = new MockingService();

app.get('/complaint', async (req: Request, res: Response) => {
  try{
    const orderNumber = Number(req.query.order);
    if (orderNumber && Number.isNaN(orderNumber)) {
      return res.status(400).json({ success: false, message: 'Query param "order" must be a number' });
    }

    let orderData;

    if (orderNumber) {
      const order = mockingService.findOrderByOrderNumber(orderNumber);
      const customer = mockingService.findCustomerRelatedToOrder(orderNumber);

      orderData = JSON.stringify({...order, ...customer}, null, 2);
    }

    const responseData: ComplaintResponseDto = await complaintService.getComplaint(orderData);

    return res.status(200).json(responseData);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

app.get('/streamed-complaint', async (req: Request, res: Response) => {
  try{
    const orderNumber = Number(req.query.order);
    if (orderNumber && Number.isNaN(orderNumber)) {
      return res.status(400).json({ success: false, message: 'Query param "order" must be a number' });
    }

    let orderData;

    if (orderNumber) {
      const order = mockingService.findOrderByOrderNumber(orderNumber);
      const customer = mockingService.findCustomerRelatedToOrder(orderNumber);

      orderData = JSON.stringify({...order, ...customer}, null, 2);
    }

    const stream: MessageStream = await complaintService.getStreamedComplaint(orderData);

    for await (const event of stream){
      if (event.type === "message_start"){
        logger.info(`Message start Input tokens: ${event.message.usage.input_tokens}`);
        logger.info(`Message start Output tokens: ${event.message.usage.output_tokens}`);
      }

      if (event.type === "content_block_delta" && event.delta.type === "text_delta"){
        res.write(event.delta.text + "");
        await new Promise((r) => setTimeout(r, 80)); // Simulate delay
      }
      
      if (event.type === "message_delta"){
        logger.info(`Output tokens: ${event.usage.output_tokens}`);

        if(event.delta.stop_reason !== "end_turn"){
          logger.error(event.delta.stop_details);
          throw new Error("Stream ended unexpectedly!");
        }
      }
    }
    return res.end();
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});


app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.get('/customers', (_req: Request, res: Response) => {
  res.json(mockingService.findAllCustomers());
});

  // Looked up by email, the same key DataExtractionAgent.extractData(email) uses.
app.get('/customers/by-email/:email', (req: Request<{ email: string }>, res: Response) => {
  const customer = mockingService.findCustomerByEmail(req.params.email);
  if (!customer) {
    return res.status(404).json({ error: 'Customer not found' });
  }
  return res.json(customer);
});

app.get('/customers/:id/orders', (req: Request<{ id: string }>, res: Response) => {
  const customerId = Number(req.params.id);
  const customer = mockingService.findCustomerById(customerId);

  if (!customer) {
    return res.status(404).json({ error: 'Customer not found' });
  }
  return res.json(customer);
});

app.get('/orders/:orderNumber', (req: Request<{ orderNumber: string }>, res: Response) => {
  const orderNumber = Number(req.params.orderNumber);
  const order = mockingService.findOrderByOrderNumber(orderNumber);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  return res.json(order);
});

app.get('/orders/:orderNumber/customer', (req: Request<{ orderNumber: string }>, res: Response) => {
  const orderNumber = Number(req.params.orderNumber);
  const customer = mockingService.findCustomerRelatedToOrder(orderNumber);

  if (!customer) {
    return res.status(404).json({ error: 'Customer not found' });
  }
  return res.json(customer);
});

app.listen(PORT, () => {
  console.log(`Mock e-commerce API running on http://localhost:${PORT}`);
});
