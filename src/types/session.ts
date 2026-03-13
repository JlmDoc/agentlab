// Session types for AgentLab

import type { ModelId, ModelResult } from './models';

export interface Session {
  id: string;
  createdAt: Date;
  prompts: Prompt[];
  settings: Settings;
}

export interface Prompt {
  id: string;
  content: string;
  modelIds: ModelId[];
  responses: ModelResult[];
  createdAt: Date;
}

export interface Settings {
  selectedModels: ModelId[];
  showThinking: boolean;
  showToolCalls: boolean;
  streamOutput: boolean;
}

export interface Template {
  id: string;
  name: string;
  content: string;
  category?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}
