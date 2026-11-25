import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { type ExtractedComplaintResponseDto } from './agents/data-extraction-agent.js';
import { logger } from '@agentic-workflow/shared';
import { WorkflowService } from './services/workflow-service.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Readable } from 'node:stream';
import { type ComplaintResponseApiDto, type SuggestedNextStepsDto } from './services/workflow-service.js';

const workflowApp = express();
const WORKFLOW_APP_PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
workflowApp.use(express.static(path.join(__dirname, 'public')));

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
    const responseData: ExtractedComplaintResponseDto = await workflowService.getExtractedComplaint(orderNumber);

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
    await workflowService.extractComplaint(compliant);
    const responseData: SuggestedNextStepsDto = await workflowService.getSuggestedNextSteps(compliant);

    return res.status(200).json(responseData);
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