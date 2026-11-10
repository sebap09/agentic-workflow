import { type AgentClient } from "../interfaces.js";
import { AnthropicClient } from "./anthropic-client.js";
import { loadPromptFromYamlSync } from "../utils.js";
import { z } from "zod";
import { type AgentParams } from "../interfaces.js";

export const ComplaintResponseSchema = z.object({
    success: z.boolean(),
    data: z.object({
        title: z.string(),
        content: z.string()
    }),
    meta: z.object({
        timestamp: z.string()
    })
});

export type ComplaintResponse = z.infer<typeof ComplaintResponseSchema>;

export class DataExtractionAgent {
    readonly agentClient: AgentClient;
    readonly systemPrompt: string;
    readonly maxTokens: number = 1000;
    readonly model: string = "claude-haiku-5-5";
    readonly messages: any;
    readonly outputConfigZodSchema: any;
    
    constructor(){
        this.systemPrompt = loadPromptFromYamlSync("complaint-data-extraction-agent", { language: "Polish" });
    
        this.agentClient = new AnthropicClient();
        this.outputConfigZodSchema = ComplaintResponseSchema;
    }

    extractData = async (email: string): Promise<ComplaintResponse> => {
        const params: AgentParams = {
              systemPrompt: this.systemPrompt,
              maxTokens: this.maxTokens,
              model: this.model,
              messages: [{"role": "user", "content": email}],
              outputConfigZodSchema: this.outputConfigZodSchema,
        };

        return this.agentClient.parseMessage(params).parsed_output;
    }
}