import { createMockingService } from './mocking-service/mocking-service.js';
import express, { type Express, type Request, type Response } from 'express';
import { ComplaintService } from './complaint-service/compliant-service.js';
import { logger } from '@agentic-workflow/shared';
import { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream.js';
import { type ComplaintResponseDto } from '../../mock-ecommerce/src/complaint-service/compliant-service.js';

const app = createMockingService();
const PORT = Number(process.env.PORT ?? 4000);

const complaintService = new ComplaintService();
app.get('/complaint', async (req: Request, res: Response) => {
  try{
    const responseData: ComplaintResponseDto = await complaintService.getComplaint();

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
    const stream: MessageStream = await complaintService.getStreamedComplaint();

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

app.listen(PORT, () => {
  console.log(`Mock e-commerce API running on http://localhost:${PORT}`);
});
