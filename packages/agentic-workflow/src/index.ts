import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { type AgentExtractedComplaint } from './agents/data-extraction-agent.js';
import { logger, type ComposedComplaint } from '@agentic-workflow/shared';
import { WorkflowService } from './services/workflow-service.js';
import { type Readable } from 'node:stream';
import { type ComplaintResponseApiDto } from './services/workflow-service.js';
import { type ExtractedComplaintDto, type NewComplaintEvent, NewComplaintEventSchema } from './services/dto-mapper.js';
import { type AgentSuggestedNextStepsDto } from './agents/customer-complaint-assistant.js';
import cors from 'cors';

const workflowApp = express();
const WORKFLOW_APP_PORT = 3000;

workflowApp.use(cors({
  origin: 'http://localhost:5000', // Allow your frontend origin
}));
workflowApp.use(express.json());

const workflowService = new WorkflowService();
workflowService.startComplaintListeningLoop(20000);

workflowApp.post('/webhooks/v1/complaint', async (req: Request, res: Response) => {
  try{
    const parsed = NewComplaintEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid request body', errors: parsed.error.issues });
    }
    const event: NewComplaintEvent = parsed.data;
    await workflowService.enqueueComplaint(event.data.complaint);

    return res.status(200);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

// workflowApp.get('/extract', async (req: Request, res: Response) => {
//   try{
//     const orderNumber = Number(req.query.order);
//     if (Number.isNaN(orderNumber)) {
//       return res.status(400).json({ success: false, message: 'Query param "order" must be a number' });
//     }
//     const responseData: AgentExtractedComplaint = await workflowService.getExtractedComplaint(orderNumber);

//     return res.status(200).json(responseData);
//   } catch (error) {
//     logger.error(error);
//     res.status(500).json({
//       success: false,
//       message: 'Something went wrong'
//     });
//   }
// });

// workflowApp.get('/callAssistant', async (req: Request, res: Response) => {
//   try{
//     const orderNumber = Number(req.query.order);
//     if (Number.isNaN(orderNumber)) {
//       return res.status(400).json({ success: false, message: 'Query param "order" must be a number' });
//     }
//     const compliant: ComplaintResponseApiDto = await workflowService.getComplaint(orderNumber);
//     const extractedComplaint: ExtractedComplaintDto= await workflowService.extractComplaint(compliant);
    
//     const responseData: AgentSuggestedNextStepsDto = await workflowService.getComplaintAssistantOutput(compliant, extractedComplaint);

//     return res.status(200).json(responseData);
//   } catch (error) {
//     logger.error(error);
//     res.status(500).json({
//       success: false,
//       message: 'Something went wrong'
//     });
//   }
// });

// used by the frontend package
workflowApp.get('/backoffice/api/composed-complaints', async (req: Request, res: Response) => {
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

// workflowApp.get('/workflow-streamed-complaint', async (req: Request, res: Response) => {
//   try{
//     const orderNumber = Number(req.query.order);
//     if (Number.isNaN(orderNumber)) {
//       return res.status(400).json({ success: false, message: 'Query param "order" must be a number' });
//     }
//     const upstream: Readable = await workflowService.getStreamedComplaint(orderNumber);

//     res.setHeader('Content-Type', 'text/plain; charset=utf-8');
//     res.setHeader('Cache-Control', 'no-cache');

//     upstream.on('error', (err) => {
//       logger.error(err);
//       res.destroy(err);
//     });

//     upstream.pipe(res);
//   } catch (error) {
//     logger.error(error);
//     res.status(500).json({
//       success: false,
//       message: 'Something went wrong'
//     });
//   }
// });

//request trwa obecnie z 11s
workflowApp.listen(WORKFLOW_APP_PORT, () => {
  logger.info(`Workflow app server running on port http://localhost:${WORKFLOW_APP_PORT}`);
});