import type { LogLevel } from "@anthropic-ai/sdk/client";
import { type AgentClient, type AgentParams } from "./interfaces.js";
import Anthropic from "@anthropic-ai/sdk";
import { logger } from './logger.js';
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { MessageStream } from "@anthropic-ai/sdk/lib/MessageStream.mjs";
import type { Message } from "@anthropic-ai/sdk/resources/messages.mjs";
import { type ToolHandlers } from "./interfaces.js";

const MAX_TOOL_ITERATIONS = 10;

export class AnthropicClient implements AgentClient {
  readonly anthropicClient: Anthropic;

  constructor(){
    this.anthropicClient = new Anthropic({
      apiKey: process.env["ANTHROPIC_API_KEY"] as string, 
      logLevel: process.env["ANTHROPIC_LOG_LEVEL"] as LogLevel, 
    });
  }

  public sendMessage = async (params: AgentParams): Promise<Anthropic.Message> => {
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

  public parseMessage = async (params: AgentParams): Promise<Anthropic.Message> => {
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

  public streamMessage = async (params: AgentParams): Promise<MessageStream> => {
    const messageParams: Anthropic.MessageCreateParams = {
      max_tokens: params.maxTokens,
      system: params.systemPrompt,
      messages: params.messages,
      model: params.model
    };

    return this.anthropicClient.messages.stream(messageParams);
  }

  public runWithTools = async (params: AgentParams, toolHandlers: ToolHandlers) => {
    const messages: Anthropic.MessageParam[] = params.messages;
    let numberOfIterations: number = 0;

    //tool loop
    while (true) {
      if (++numberOfIterations > MAX_TOOL_ITERATIONS) {
        throw new Error(
          `Tool loop exceeded ${MAX_TOOL_ITERATIONS} iterations (model: ${params.model})`
        );
      }

      logger.info(`Agent call nr ${numberOfIterations} (model: ${params.model})`);
      params.messages = messages;
      const response = await this.sendMessageWithTools(params);

      messages.push({ role: "assistant", content: response.content });

      const toolUseBlocks = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      //agent decided to not use any tools or response is completed
      if (toolUseBlocks.length === 0) {
        return response;
      }

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of toolUseBlocks) {
        const handler = toolHandlers[block.name];
        if (!handler) {
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            is_error: true,
            content: `Unknown tool: ${block.name}`,
          });
          continue;
        }

        try {
          const result = await handler(block.input);
          logger.debug(`Tool ${block.name} completed`);

          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify(result),
          });
        } catch (err) {
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            is_error: true,
            content: err instanceof Error ? err.message : String(err),
          });
        }
      }

      messages.push({ role: "user", content: toolResults });
    }
  }

  private sendMessageWithTools = async (params: AgentParams): Promise<Message> => {
    const messageParams: Anthropic.MessageCreateParams = {
      max_tokens: params.maxTokens,
      system: params.systemPrompt,
      messages: params.messages,
      model: params.model,
      tools: params.tools,
      output_config: { format: zodOutputFormat(params.outputConfigZodSchema) }
    };

    return await this.anthropicClient.messages.parse(messageParams);
  }
}