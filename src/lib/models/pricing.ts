// Pricing calculation utilities for AgentLab

import type { ModelId } from '@/types';

// Pricing in USD per million tokens
export const PRICING: Record<string, { input: number; output: number }> = {
  'gpt-5.4': { input: 2.5, output: 15 },
  'claude-4.6': { input: 5, output: 25 },
  'deepseek': { input: 0.27, output: 1.1 },
  'glm': { input: 0.1, output: 0.1 },
};

/**
 * Calculate cost based on token usage
 */
export function calculateCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = PRICING[modelId];
  if (!pricing) return 0;

  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  return Number((inputCost + outputCost).toFixed(6));
}

/**
 * Estimate tokens from text
 * Rough estimation: English ~4 chars/token, Chinese ~2 chars/token
 */
export function estimateTokens(text: string): number {
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 2 + otherChars / 4);
}

/**
 * Estimate cost before API call
 */
export function estimateRequestCost(
  modelIds: ModelId[],
  prompt: string,
  estimatedOutputTokens: number = 500
): { modelId: string; estimatedCost: number }[] {
  const inputTokens = estimateTokens(prompt);

  return modelIds.map((modelId) => ({
    modelId,
    estimatedCost: calculateCost(modelId, inputTokens, estimatedOutputTokens),
  }));
}

/**
 * Format cost for display
 */
export function formatCost(cost: number): string {
  if (cost < 0.01) {
    return `$${(cost * 1000).toFixed(3)}m`;
  }
  return `$${cost.toFixed(4)}`;
}

/**
 * Format tokens for display
 */
export function formatTokens(tokens: number): string {
  if (tokens >= 1000000) {
    return `${(tokens / 1000000).toFixed(2)}M`;
  }
  if (tokens >= 1000) {
    return `${(tokens / 1000).toFixed(1)}K`;
  }
  return tokens.toString();
}
