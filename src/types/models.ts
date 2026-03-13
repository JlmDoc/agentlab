// Model types for AgentLab

export type ModelId = 'gpt-5.4' | 'claude-4.6' | 'deepseek' | 'glm';

export interface Model {
  id: ModelId;
  name: string;
  provider: string;
  capabilities: {
    thinking: boolean;
    toolCall: boolean;
    vision: boolean;
  };
  pricing: {
    input: number;   // $/MTok
    output: number;  // $/MTok
  };
  contextWindow: number;
  maxOutput: number;
}

export interface StreamChunk {
  type: 'thinking' | 'content' | 'tool_call' | 'error' | 'done';
  content?: string;
  toolCall?: ToolCall;
  error?: string;
  stats?: {
    inputTokens: number;
    outputTokens: number;
    cost: number;
    latency: number;
  };
}

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result?: unknown;
}

export interface ModelResult {
  modelId: ModelId;
  status: 'pending' | 'streaming' | 'completed' | 'error';
  content: string;
  thinking: string;
  toolCalls: ToolCall[];
  stats?: {
    inputTokens: number;
    outputTokens: number;
    cost: number;
    latency: number;
  };
  error?: string;
}
