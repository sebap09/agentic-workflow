import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { type ComplaintResponseDto } from './services/compliant-service.js';
import { type ExtractedComplaintResponseDto } from './agents/data-extraction-agent.js';
import { logger } from './logger.js';
import { ComplaintService } from './services/compliant-service.js';
import { WorkflowService } from './services/workflow-service.js';

const complaintApp = express();
const COMPLAINT_APP_PORT = 3000;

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