export interface AgentClient {
    sendMessage: (params: AgentParams) => any;
    parseMessage: (params: AgentParams) => any;
    streamMessage: (params: AgentParams) => any;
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
}