// Model adapters index - exports all adapters and utilities

export { type ModelAdapter, type CallOptions, formatSSE, calculateCost } from './base';
export { GPT54Adapter, gpt54Adapter } from './openai';
export { Claude46Adapter, claude46Adapter } from './anthropic';
export { DeepSeekAdapter, deepSeekAdapter } from './deepseek';
export { GLMAdapter, glmAdapter } from './glm';

import { type ModelAdapter } from './base';
import { gpt54Adapter } from './openai';
import { claude46Adapter } from './anthropic';
import { deepSeekAdapter } from './deepseek';
import { glmAdapter } from './glm';

// Registry of all available adapters
const adapters = new Map<string, ModelAdapter>([
  ['gpt-5.4', gpt54Adapter as ModelAdapter],
  ['claude-4.6', claude46Adapter as ModelAdapter],
  ['deepseek', deepSeekAdapter as ModelAdapter],
  ['glm', glmAdapter as ModelAdapter],
]);

/**
 * Get adapter by model ID
 */
export function getAdapter(modelId: string): ModelAdapter | undefined {
  return adapters.get(modelId);
}

/**
 * Get all available model IDs
 */
export function getAvailableModelIds(): string[] {
  return Array.from(adapters.keys());
}

/**
 * Check if a model is available (has API key configured)
 */
export function isModelAvailable(modelId: string): boolean {
  const adapter = adapters.get(modelId);
  if (!adapter) return false;

  // Check for required API keys
  const keyMap: Record<string, string | undefined> = {
    'gpt-5.4': process.env.OPENAI_API_KEY,
    'claude-4.6': process.env.ANTHROPIC_API_KEY,
    'deepseek': process.env.DEEPSEEK_API_KEY,
    'glm': process.env.GLM_API_KEY,
  };

  return !!keyMap[modelId];
}

/**
 * Get list of available models (with API keys configured)
 */
export function getAvailableModels(): string[] {
  return getAvailableModelIds().filter(isModelAvailable);
}
