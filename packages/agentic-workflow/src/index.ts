import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { logger, type ComposedComplaint } from '@agentic-workflow/shared';
import { WorkflowService } from './services/workflow-service.js';
import { type NewComplaintEvent, NewComplaintEventSchema } from './services/dto-mapper.js';
import cors from 'cors';

const workflowApp = express();
const WORKFLOW_APP_PORT = Number(process.env.PORT ?? 3000);

workflowApp.use(cors({
  origin: process.env.CORS_ORIGIN ?? 'http://localhost:5000',
}));
workflowApp.use(express.json());

const workflowService = new WorkflowService();
workflowService.startComplaintListeningLoop(20000).catch((error) => {
  logger.error(`Complaint listening loop stopped unexpectedly: ${error instanceof Error ? error.message : String(error)}`);
});

workflowApp.post('/webhooks/v1/complaint', async (req: Request, res: Response) => {
  try{
    const parsed = NewComplaintEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid request body', errors: parsed.error.issues });
    }
    const event: NewComplaintEvent = parsed.data;
    await workflowService.enqueueComplaint(event.data.complaint);

    return res.status(200).end();
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

workflowApp.get('/backoffice/api/v1/composed-complaints', async (req: Request, res: Response) => {
  try {
    const complaints: ComposedComplaint[] = await workflowService.getComposedComplaints();
    return res.status(200).json(complaints);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

workflowApp.listen(WORKFLOW_APP_PORT, () => {
  logger.info(`Workflow app server running on port http://localhost:${WORKFLOW_APP_PORT}`);
});