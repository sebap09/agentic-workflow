import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { type AgentExtractedComplaint } from './agents/data-extraction-agent.js';
import { logger, type Complaint } from '@agentic-workflow/shared';
import { WorkflowService } from './services/workflow-service.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Readable } from 'node:stream';
import { type ComplaintResponseApiDto } from './services/workflow-service.js';
import type { ExtractedComplaintDto } from './services/dto-mapper.js';
import { type AgentSuggestedNextStepsDto } from './agents/customer-complaint-assistant.js';
import cors from 'cors';

const workflowApp = express();
const WORKFLOW_APP_PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
workflowApp.use(express.static(path.join(__dirname, 'public')));

workflowApp.use(cors({
  origin: 'http://localhost:5000', // Allow your frontend origin
}));

const workflowService = new WorkflowService();

// used by http://localhost:3000/index.html
workflowApp.get('/workflow-streamed-complaint', async (req: Request, res: Response) => {
  try{
    const upstream: Readable = await workflowService.getStreamedComplaint();

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');

    upstream.on('error', (err) => {
      logger.error(err);
      res.destroy(err);
    });

    upstream.pipe(res);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

workflowApp.get('/extract', async (req: Request, res: Response) => {
  try{
    const orderNumber = Number(req.query.order);
    if (Number.isNaN(orderNumber)) {
      return res.status(400).json({ success: false, message: 'Query param "order" must be a number' });
    }
    const responseData: AgentExtractedComplaint = await workflowService.getExtractedComplaint(orderNumber);

    return res.status(200).json(responseData);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

workflowApp.get('/callAssistant', async (req: Request, res: Response) => {
  try{
    const orderNumber = Number(req.query.order);
    if (Number.isNaN(orderNumber)) {
      return res.status(400).json({ success: false, message: 'Query param "order" must be a number' });
    }
    const compliant: ComplaintResponseApiDto = await workflowService.getComplaint(orderNumber);
    const extractedComplaint: ExtractedComplaintDto= await workflowService.extractComplaint(compliant);
    
    const responseData: AgentSuggestedNextStepsDto = await workflowService.getComplaintAssistantOutput(compliant, extractedComplaint);

    return res.status(200).json(responseData);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

// used by the backoffice page (src/public/backoffice.html)
workflowApp.get('/backoffice/api/composed-complaints', async (req: Request, res: Response) => {
  try {
    const complaints: Complaint[] = await workflowService.getComposedComplaints();
    return res.status(200).json(complaints);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});

//request trwa obecnie z 11s
workflowApp.listen(WORKFLOW_APP_PORT, () => {
  logger.info(`Workflow app server running on port http://localhost:${WORKFLOW_APP_PORT}`);
});