// Model executor - handles parallel model calls with SSE streaming

import type { ModelId, StreamChunk, ModelResult } from '@/types';
import { getAdapter, formatSSE } from './adapters';

export interface ExecutorOptions {
  maxTokens?: number;
  temperature?: number;
  enableThinking?: boolean;
}

/**
 * Execute multiple models in parallel and stream results
 */
export async function executeModelsParallel(
  modelIds: ModelId[],
  prompt: string,
  options?: ExecutorOptions,
  onChunk?: (modelId: string, chunk: StreamChunk) => void
): Promise<Map<string, ModelResult>> {
  const results = new Map<string, ModelResult>();

  // Initialize results for all models
  for (const modelId of modelIds) {
    results.set(modelId, {
      modelId,
      status: 'pending',
      content: '',
      thinking: '',
      toolCalls: [],
    });
  }

  // Create promises for each model
  const promises = modelIds.map(async (modelId) => {
    const result = results.get(modelId)!;
    result.status = 'streaming';

    const adapter = getAdapter(modelId);
    if (!adapter) {
      result.status = 'error';
      result.error = `Unknown model: ${modelId}`;
      onChunk?.(modelId, { type: 'error', error: result.error });
      return;
    }

    try {
      for await (const chunk of adapter.stream(prompt, options)) {
        // Update result based on chunk type
        switch (chunk.type) {
          case 'content':
            if (chunk.content) {
              result.content += chunk.content;
            }
            break;
          case 'thinking':
            if (chunk.content) {
              result.thinking += chunk.content;
            }
            break;
          case 'tool_call':
            if (chunk.toolCall) {
              result.toolCalls.push(chunk.toolCall);
            }
            break;
          case 'done':
            result.stats = chunk.stats;
            result.status = 'completed';
            break;
          case 'error':
            result.status = 'error';
            result.error = chunk.error;
            break;
        }

        // Notify callback
        onChunk?.(modelId, chunk);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      result.status = 'error';
      result.error = errorMessage;
      onChunk?.(modelId, { type: 'error', error: errorMessage });
    }
  });

  // Execute all in parallel
  await Promise.allSettled(promises);

  return results;
}

/**
 * Create a ReadableStream for SSE output
 */
export function createSSEStream(
  modelIds: ModelId[],
  prompt: string,
  options?: ExecutorOptions
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        await executeModelsParallel(modelIds, prompt, options, (modelId, chunk) => {
          const sseMessage = formatSSE(modelId, chunk);
          controller.enqueue(encoder.encode(sseMessage));
        });

        // Send final done signal
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`)
        );
        controller.close();
      }
    },
  });
}
