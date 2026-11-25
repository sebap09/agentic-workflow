export interface AgentClient {
    sendMessage: (params: AgentParams) => any;
    parseMessage: (params: AgentParams) => any;
    streamMessage: (params: AgentParams) => any;
    runWithTools: (params: AgentParams, toolHandlers: ToolHandlers) => any;
}

export interface PromptVariables {
  language: string;
}

export interface AgentParams {
    systemPrompt: string;
    maxTokens: number;
    model: string;
    messages: any;
    outputConfigZodSchema?: any;
    tools?: any;
}

export type ToolHandler = (input: unknown) => Promise<unknown> | unknown;

export type ToolHandlers = Record<string, ToolHandler>;