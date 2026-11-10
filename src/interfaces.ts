import Anthropic from "@anthropic-ai/sdk";
export interface AgentClient {
    sendMessage: (message: string, outputFormat: Anthropic.Messages.JSONOutputFormat) => any;
    parseMessage: (message: string, outputFormat: Anthropic.Messages.JSONOutputFormat) => any;
}

export interface PromptVariables {
  language: string;
}

