import { type AgentClient } from "./interfaces.js";
import { AnthropicClient } from "./anthropic-client.js";
import { z } from 'zod';
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { logger } from "./logger.js";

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

export type ComplaintResponseDto = z.infer<typeof ComplaintResponseSchema>;

export const getComplaint = async () => {
    const response = await agentClient.parseMessage("Begin", zodOutputFormat(ComplaintEmailSchema));

    const complaint = response.parsed_output;
    logger.info(complaint);
      
    return ComplaintResponseSchema.parse(complaint);
}