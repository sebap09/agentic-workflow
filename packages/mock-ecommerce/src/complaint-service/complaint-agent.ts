import { AnthropicClient, loadPromptFromYamlSync, logger, type AgentClient, type AgentParams } from "@agentic-workflow/shared";
import { fileURLToPath } from "url";
import { z } from 'zod';
import { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream.js';

export const ComplaintEmailSchema = z.object({
    title: z.string(),
    emailContent: z.string()
});

export type ComplaintEmail = z.infer<typeof ComplaintEmailSchema>;

export class ComplaintAgent {
    readonly agentClient: AgentClient;
    readonly systemPrompt: string;
    readonly maxTokens: number = 1000;
    readonly model: string = "claude-haiku-5-5";
    readonly messages: any;
    readonly outputConfigZodSchema: any;

    constructor(){
        this.systemPrompt = loadPromptFromYamlSync("customer-complaint-agent", { language: "Polish" }, fileURLToPath(new URL(".", import.meta.url)));

        this.agentClient = new AnthropicClient();
        this.messages = [{"role": "user", "content": "Begin"}];
        this.outputConfigZodSchema = ComplaintEmailSchema;
    }

    generateComplaint = async (): Promise<ComplaintEmail> => {
      const params: AgentParams = {
          systemPrompt: this.systemPrompt,
          maxTokens: this.maxTokens,
          model: this.model,
          messages: this.messages,
          outputConfigZodSchema: this.outputConfigZodSchema,
        };

      const result = await this.agentClient.parseMessage(params);

      if (!result || !result.parsed_output) {
        throw new Error("Failed to parse complaint: LLM returned an empty or invalid response.");
      }

      return result.parsed_output;
    }

    generateStreamedComplaint = async (): Promise<MessageStream> => {
      const params: AgentParams = {
          systemPrompt: this.systemPrompt,
          maxTokens: this.maxTokens,
          model: this.model,
          messages: this.messages,
        };

      return this.agentClient.streamMessage(params);
    }
}