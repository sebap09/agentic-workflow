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

export type LoyaltyLevel = 'bronze' | 'silver' | 'gold';

export interface Customer {
  id: number;
  prefix: string;
  firstName: string;
  surname: string;
  email: string;
  phone: string;
  loyaltyLevel: LoyaltyLevel;
}

export interface OrderItem {
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export type OrderStatus = 'pending' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  orderNumber: number;
  customerId: number;
  status: OrderStatus;
  placedAt: string;
  items: OrderItem[];
  total: number;
  currency: 'PLN';
}

interface Reasoning {
  loyalty: LoyaltyLevel;
  orderTotal: number;
  currency: string;
}

interface Steps {
  firstStep: string;
  secondStep: string;
  thirdStep: string;
}

interface AgentOutput {
  created: string;
  reasoning: Reasoning;
  steps: Steps;
}

export interface ComposedComplaint {
  id: number;
  orderDetails: Order | undefined;
  customerDetails: Customer | undefined;
  agentOutput: AgentOutput | undefined;
};