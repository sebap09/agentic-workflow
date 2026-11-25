import { AnthropicClient, loadPromptFromYamlSync, logger, type AgentClient, type AgentParams } from "@agentic-workflow/shared";
import { fileURLToPath } from "url";
import { z } from "zod";
import { fetchOrderDetailsTool } from "../tools/search-order.js";
import { type ToolHandler } from "@agentic-workflow/shared";
import { OrderDetailsInputSchema, getOrderDetailsByOrderNumber } from "../tools/search-order.js";
import { CustomerDetailsInputSchema, getCustomerDetailsByOrderNumber } from "../tools/search-customer-by-order.js";
import { fetchCustomerDetailsTool } from "../tools/search-customer-by-order.js";
export class CustomerComplaintAssistant {
    readonly agentClient: AgentClient;
    readonly systemPrompt: string;
    readonly maxTokens: number = 5000;
    readonly model: string = "claude-haiku-5-5";
    readonly messages: any;
    readonly outputConfigZodSchema: any;
    
    constructor(){
        this.systemPrompt = loadPromptFromYamlSync("customer-complaint-assistant", { language: "English" }, fileURLToPath(new URL("../prompts", import.meta.url)));
    
        this.agentClient = new AnthropicClient();
    }

    public suggestNextSteps = async (complaint: string) => {
        const toolHandlers: Record<string, ToolHandler> = {
            fetchOrderDetailsTool: async (rawInput) => {
                const parsed = OrderDetailsInputSchema.parse(rawInput);
                return await getOrderDetailsByOrderNumber(parsed.orderNumber);
            },
            fetchCustomerDetailsTool: async (rawInput) => {
                const parsed = CustomerDetailsInputSchema.parse(rawInput);
                return await getCustomerDetailsByOrderNumber(parsed.orderNumber);
            },
        };

        //TODO: Add output bound
        const params: AgentParams = {
              systemPrompt: this.systemPrompt,
              maxTokens: this.maxTokens,
              model: this.model,
              messages: [{"role": "user", "content": complaint}],
              tools: [fetchOrderDetailsTool, fetchCustomerDetailsTool]
        };

        const result = await this.agentClient.runWithTools(params, toolHandlers);
    
        if (!result) {
            throw new Error("Failed to parse complaint: LLM returned an empty or invalid response.");
        }

        return result;
    }
}