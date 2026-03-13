// API types for AgentLab

import type { ModelId, Model } from './models';
import type { Template } from './session';

// Request types
export interface ChatRequest {
  prompt: string;
  modelIds: ModelId[];
  options?: {
    maxTokens?: number;
    temperature?: number;
    enableThinking?: boolean;
  };
}

export interface CreateTemplateRequest {
  name: string;
  content: string;
  category?: string;
  tags?: string[];
}

// Response types
export interface ModelsResponse {
  models: Model[];
}

export interface TemplatesResponse {
  templates: Template[];
}

export interface SSEMessage {
  modelId: ModelId;
  type: 'thinking' | 'content' | 'tool_call' | 'error' | 'done';
  content?: string;
  toolCall?: {
    id: string;
    name: string;
    args: Record<string, unknown>;
    result?: unknown;
  };
  error?: string;
  stats?: {
    inputTokens: number;
    outputTokens: number;
    cost: number;
    latency: number;
  };
}

// API error response
export interface APIError {
  error: string;
  message?: string;
  status?: number;
}
