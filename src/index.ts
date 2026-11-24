import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { type ComplaintResponseDto } from './services/compliant-service.js';
import { type ExtractedComplaintResponseDto } from './agents/data-extraction-agent.js';
import { logger } from './logger.js';
import { ComplaintService } from './services/compliant-service.js';
import { WorkflowService } from './services/workflow-service.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream.js';

const complaintApp = express();
const COMPLAINT_APP_PORT = 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
complaintApp.use(express.static(path.join(__dirname, 'public')));

const workflowApp = express();
const WORKFLOW_APP_PORT = 3001;

const complaintService = new ComplaintService();
const workflowService = new WorkflowService();

complaintApp.get('/complaint', async (req: Request, res: Response) => {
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

// http://localhost:3000/index.html
complaintApp.get('/streamed-complaint', async (req: Request, res: Response) => {
  try{
    // const responseData: ComplaintResponseDto = await complaintService.getStreamedComplaint();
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

workflowApp.get('/', async (req: Request, res: Response) => {
  try{
    const responseData: ExtractedComplaintResponseDto = await workflowService.getExtractedComplaint();

    return res.status(200).json(responseData);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

//request trwa obecnie z 7s
complaintApp.listen(COMPLAINT_APP_PORT, () => {
  logger.info(`Complaint app server running on port http://localhost:${COMPLAINT_APP_PORT}`);
});

//request trwa obecnie z 11s
workflowApp.listen(WORKFLOW_APP_PORT, () => {
  logger.info(`Workflow app server running on port http://localhost:${WORKFLOW_APP_PORT}`);
});