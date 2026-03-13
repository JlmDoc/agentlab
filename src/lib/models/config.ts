// Model configuration for AgentLab

import type { Model } from '@/types';

export const MODELS: Model[] = [
  {
    id: 'gpt-5.4',
    name: 'GPT-5.4',
    provider: 'OpenAI',
    capabilities: {
      thinking: true,
      toolCall: true,
      vision: true,
    },
    pricing: {
      input: 2.5,   // $/MTok
      output: 15,   // $/MTok
    },
    contextWindow: 1050000,
    maxOutput: 128000,
  },
  {
    id: 'claude-4.6',
    name: 'Claude Opus 4.6',
    provider: 'Anthropic',
    capabilities: {
      thinking: true,
      toolCall: true,
      vision: true,
    },
    pricing: {
      input: 5,     // $/MTok
      output: 25,   // $/MTok
    },
    contextWindow: 200000,
    maxOutput: 128000,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek V4',
    provider: 'DeepSeek',
    capabilities: {
      thinking: true,  // V4 支持思考模式
      toolCall: true,
      vision: false,
    },
    pricing: {
      input: 0.27,  // $/MTok (约 2元/MTok)
      output: 1.1,  // $/MTok (约 3元/MTok)
    },
    contextWindow: 128000,
    maxOutput: 8192,
  },
  {
    id: 'glm',
    name: 'GLM-5',
    provider: '智谱AI',
    capabilities: {
      thinking: true,  // GLM-5 支持思考模式
      toolCall: true,
      vision: true,
    },
    pricing: {
      input: 0.1,   // $/MTok
      output: 0.1,  // $/MTok
    },
    contextWindow: 128000,
    maxOutput: 4096,
  },
];

export const DEFAULT_MODELS = MODELS.map((m) => m.id);

export function getModelById(id: string): Model | undefined {
  return MODELS.find((m) => m.id === id);
}

export function estimateCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const model = getModelById(modelId);
  if (!model) return 0;

  const inputCost = (inputTokens / 1_000_000) * model.pricing.input;
  const outputCost = (outputTokens / 1_000_000) * model.pricing.output;
  return inputCost + outputCost;
}

export function estimateTokens(text: string): number {
  // Rough estimation: English ~4 chars/token, Chinese ~2 chars/token
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 2 + otherChars / 4);
}
