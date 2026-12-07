import { AnthropicClient, type AgentClient, type AgentParams } from "@agentic-workflow/shared";
import { z } from 'zod';
import { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream.js';
import { loadPrompt } from "./prompt-loader.js";

export const ComplaintEmailSchema = z.object({
    title: z.string(),
    emailContent: z.string()
});

export type ComplaintEmail = z.infer<typeof ComplaintEmailSchema>;

export class ComplaintAgent {
    readonly agentClient: AgentClient;
    readonly systemPrompt: string;
    readonly maxTokens: number = 2000;
    readonly model: string = "claude-haiku-5-5";
    readonly messages: any;
    readonly outputConfigZodSchema: any;

    constructor(){
        this.systemPrompt = loadPrompt("customer-complaint-agent");

        this.agentClient = new AnthropicClient();
        this.messages = [{"role": "user", "content": "Begin"}];
        this.outputConfigZodSchema = ComplaintEmailSchema;
    }

    public generateComplaint = async (orderData?: string): Promise<ComplaintEmail> => {
      const params: AgentParams = {
          systemPrompt: !orderData ? this.systemPrompt : this.injectOrderData(orderData),
          maxTokens: this.maxTokens,
          model: this.model,
          messages: this.messages,
          outputConfigZodSchema: this.outputConfigZodSchema,
        };

      const result = await this.agentClient.parseMessage(params);

      if (!result || !result.parsed_output) {
        console.log(result)
        throw new Error("Failed to parse complaint: LLM returned an empty or invalid response.");
      }

      return result.parsed_output;
    }

    public generateStreamedComplaint = async (orderData?: string): Promise<MessageStream> => {
      const params: AgentParams = {
          systemPrompt: !orderData ? this.systemPrompt : this.injectOrderData(orderData),
          maxTokens: this.maxTokens,
          model: this.model,
          messages: this.messages,
        };

      return this.agentClient.streamMessage(params);
    }

    private injectOrderData = (orderData: string): string => {
      const prompt = loadPrompt("customer-complaint-agent-based-on-mocked-order", { supplied_order_data: orderData });
      console.log(prompt);
      return prompt;
    }
}