import express, { type Request, type Response } from 'express';
import { type ComplaintResponseDto } from './compliant-service.js';
import { getComplaint } from './compliant-service.js';
import { logger } from './logger.js';

const complaintApp = express();
const COMPLAINT_APP_PORT = 3000;

//request trwa obecnie z 7s
complaintApp.listen(COMPLAINT_APP_PORT, () => {
  logger.info(`Server running on port http://localhost:${COMPLAINT_APP_PORT}`);
});

complaintApp.get('/complaint', async (req: Request, res: Response) => {
  try{
    const responseData: ComplaintResponseDto = await getComplaint();

    return res.status(200).json(responseData);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});