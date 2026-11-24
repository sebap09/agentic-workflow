import { type AgentClient } from "../interfaces.js";
import { AnthropicClient } from "./anthropic-client.js";
import { loadPromptFromYamlSync } from "../utils.js";
import { z } from "zod";
import { type AgentParams } from "../interfaces.js";
import { logger } from "../logger.js";

export const ExtractedComplaintResponseSchema = z.object({
    title: z.string(),
    orderNumber: z.number(),
    isUrgent: z.string(),
    customerDetails: z.object({
        firstName: z.string(),
        surname: z.string(),
        email: z.string(),
        prefix: z.string(),
        phone: z.string()
    }),
    issueSummary: z.string()
});

export type ExtractedComplaintResponseDto = z.infer<typeof ExtractedComplaintResponseSchema>;

export class DataExtractionAgent {
    readonly agentClient: AgentClient;
    readonly systemPrompt: string;
    readonly maxTokens: number = 2000;
    readonly model: string = "claude-haiku-5-5";
    readonly messages: any;
    readonly outputConfigZodSchema: any;
    
    constructor(){
        this.systemPrompt = loadPromptFromYamlSync("complaint-data-extraction-agent", { language: "Polish" });
    
        this.agentClient = new AnthropicClient();
        this.outputConfigZodSchema = ExtractedComplaintResponseSchema;
    }

    public extractData = async (email: string): Promise<ExtractedComplaintResponseDto> => {
        const params: AgentParams = {
              systemPrompt: this.systemPrompt,
              maxTokens: this.maxTokens,
              model: this.model,
              messages: [{"role": "user", "content": email}],
              outputConfigZodSchema: this.outputConfigZodSchema,
        };

    const result = await this.agentClient.parseMessage(params);
    
      if (!result || !result.parsed_output) {
        throw new Error("Failed to parse complaint: LLM returned an empty or invalid response.");
      }

      return result.parsed_output;
    }
}