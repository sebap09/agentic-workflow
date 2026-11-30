import { AnthropicClient, loadPromptFromYamlSync, logger, type AgentClient, type AgentParams } from "@agentic-workflow/shared";
import { fileURLToPath } from "url";
import { z } from "zod";

const AgentExtractedComplaintSchema = z.object({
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

export type AgentExtractedComplaint = z.infer<typeof AgentExtractedComplaintSchema>;

export class DataExtractionAgent {
    readonly agentClient: AgentClient;
    readonly systemPrompt: string;
    readonly maxTokens: number = 2000;
    readonly model: string = "claude-haiku-5-5";
    readonly messages: any;
    readonly outputConfigZodSchema: any;
    
    constructor(){
        this.systemPrompt = loadPromptFromYamlSync("complaint-data-extraction-agent", { language: "Polish" }, fileURLToPath(new URL("../prompts", import.meta.url)));
    
        this.agentClient = new AnthropicClient();
        this.outputConfigZodSchema = AgentExtractedComplaintSchema;
    }

    public extractData = async (email: string): Promise<AgentExtractedComplaint> => {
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

      return AgentExtractedComplaintSchema.parse(result.parsed_output);
    }
}