import type { LogLevel } from "@anthropic-ai/sdk/client";
import { type AgentClient, type AgentParams } from "../interfaces.js";
import Anthropic from "@anthropic-ai/sdk";
import { logger } from "../logger.js";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { MessageStream } from "@anthropic-ai/sdk/lib/MessageStream.mjs";

export class AnthropicClient implements AgentClient {
  readonly anthropicClient: Anthropic;

  constructor(){
    this.anthropicClient = new Anthropic({
      apiKey: process.env["ANTHROPIC_API_KEY"] as string, 
      logLevel: process.env["ANTHROPIC_LOG_LEVEL"] as LogLevel, 
    });
  }

  sendMessage = async (params: AgentParams): Promise<Anthropic.Message> => {
    const messageParams: Anthropic.MessageCreateParams = {
      max_tokens: params.maxTokens,
      system: params.systemPrompt,
      messages: params.messages,
      model: params.model,
      output_config: { format: zodOutputFormat(params.outputConfigZodSchema) }
    };

    const responseMessage: Anthropic.Message = await this.anthropicClient.messages.create(messageParams);
    logger.info(`Input tokens: ${responseMessage.usage.input_tokens}`);
    logger.info(`Output tokens: ${responseMessage.usage.output_tokens}`);
  
    return responseMessage;
  }

  parseMessage = async (params: AgentParams): Promise<Anthropic.Message> => {
    const messageParams: Anthropic.MessageCreateParams = {
      max_tokens: params.maxTokens,
      system: params.systemPrompt,
      messages: params.messages,
      model: params.model,
      output_config: { format: zodOutputFormat(params.outputConfigZodSchema) }
    };

    const responseMessage: Anthropic.Message = await this.anthropicClient.messages.parse(messageParams);
    logger.info(`Input tokens: ${responseMessage.usage.input_tokens}`);
    logger.info(`Output tokens: ${responseMessage.usage.output_tokens}`);
  
    return responseMessage;
  }

  streamMessage = async (params: AgentParams): Promise<MessageStream> => {
    const messageParams: Anthropic.MessageCreateParams = {
      max_tokens: params.maxTokens,
      system: params.systemPrompt,
      messages: params.messages,
      model: params.model
    };

    return this.anthropicClient.messages.stream(messageParams);
  }
}