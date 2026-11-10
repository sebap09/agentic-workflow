import type { LogLevel } from "@anthropic-ai/sdk/client";
import { type AgentClient } from "./interfaces.js";
import Anthropic from "@anthropic-ai/sdk";
import { loadPromptFromYaml } from "./utils.js";
import { logger } from "./logger.js";

export class AnthropicClient implements AgentClient {
  readonly anthropicClient: Anthropic;

  constructor(apiKey: string, logLevel: string){
    this.anthropicClient = new Anthropic({
      apiKey: apiKey,
      logLevel: logLevel as LogLevel
    });
  }

  sendMessage = async (content: string, outputFormat: Anthropic.Messages.JSONOutputFormat): Promise<Anthropic.Message> => {
    const systemPrompt: string = await loadPromptFromYaml("customer-complaint-agent", { language: "Polish"});

    const params: Anthropic.MessageCreateParams = {
      max_tokens: 1,
      system: systemPrompt,
      messages: [{ role: "user", content: content }],
      model: "claude-haiku-5-5",
      output_config: { format: outputFormat }
    };

    const responseMessage: Anthropic.Message = await this.anthropicClient.messages.create(params);
    logger.info(`Input tokens: ${responseMessage.usage.input_tokens}`);
    logger.info(`Output tokens: ${responseMessage.usage.output_tokens}`);
  
    return responseMessage;
  }

  parseMessage = async (content: string, outputFormat: Anthropic.Messages.JSONOutputFormat): Promise<Anthropic.Message> => {
    const systemPrompt: string = await loadPromptFromYaml("customer-complaint-agent", { language: "Polish"});

    const params: Anthropic.MessageCreateParams = {
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: "user", content: content }],
      model: "claude-haiku-5-5",
      output_config: { format: outputFormat }
    };

    const responseMessage = await this.anthropicClient.messages.parse(params);
    logger.info(`Input tokens: ${responseMessage.usage.input_tokens}`);
    logger.info(`Output tokens: ${responseMessage.usage.output_tokens}`);
  
    return responseMessage;
  }
}