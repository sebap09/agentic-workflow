import express, { type Request, type Response } from 'express';
import { AnthropicClient } from './anthropic-client.js';
import type { AgentClient } from './interfaces.js';
import { z } from 'zod';
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { logger } from './logger.js';

const app = express();
const PORT = 3000;

const agentClient: AgentClient = new AnthropicClient(
      process.env["ANTHROPIC_API_KEY"] as string, 
      "debug"
);

const ComplaintEmailSchema = z.object({
  title: z.string(),
  emailContent: z.string()
});

const ComplaintResponseSchema = ComplaintEmailSchema
  .transform((data) => {
    return {
      success: true,
      data: {
        title: data.title,
        content: data.emailContent,
      },
      meta: {
        timestamp: new Date().toISOString(),
      }
    };
  });

type ComplaintResponseDto = z.infer<typeof ComplaintResponseSchema>;

//request trwa obecnie z 7s
app.listen(PORT, () => {
  logger.info(`Server running on port http://localhost:${PORT}`);
});

app.get('/complaint', async (req: Request, res: Response) => {
  try{
    const response = await agentClient.parseMessage("Begin", zodOutputFormat(ComplaintEmailSchema));

    const complaint = response.parsed_output;
    logger.info(complaint);
      
    const responseData: ComplaintResponseDto = ComplaintResponseSchema.parse(complaint);

    return res.status(200).json(responseData);
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong'
    });
  }
});