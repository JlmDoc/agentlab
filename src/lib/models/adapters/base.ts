// Base adapter interface for model providers

import type { StreamChunk } from '@/types';

export interface CallOptions {
  maxTokens?: number;
  temperature?: number;
  enableThinking?: boolean;
}

export interface ModelAdapter {
  readonly id: string;
  readonly name: string;
  readonly provider: string;
  
  /**
   * Stream response from the model
   */
  stream(prompt: string, options?: CallOptions): AsyncGenerator<StreamChunk>;
}

/**
 * Format SSE message for client
 */
export function formatSSE(modelId: string, chunk: StreamChunk): string {
  const message = {
    modelId,
    ...chunk,
  };
  return `data: ${JSON.stringify(message)}\n\n`;
}

/**
 * Calculate cost based on token usage
 */
export function calculateCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing: Record<string, { input: number; output: number }> = {
    'gpt-5.4': { input: 2.5, output: 15 },
    'claude-4.6': { input: 5, output: 25 },
    'deepseek': { input: 0.27, output: 1.1 },
    'glm': { input: 0.1, output: 0.1 },
  };

  const model = pricing[modelId];
  if (!model) return 0;

  const inputCost = (inputTokens / 1_000_000) * model.input;
  const outputCost = (outputTokens / 1_000_000) * model.output;
  return Number((inputCost + outputCost).toFixed(6));
}
