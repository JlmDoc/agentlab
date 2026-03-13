// DeepSeek Adapter

import OpenAI from 'openai';
import type { StreamChunk } from '@/types';
import { type CallOptions, type ModelAdapter, calculateCost } from './base';

export class DeepSeekAdapter implements ModelAdapter {
  readonly id = 'deepseek';
  readonly name = 'DeepSeek V4';
  readonly provider = 'DeepSeek';

  private getClient(): OpenAI {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      throw new Error('DEEPSEEK_API_KEY environment variable is not set');
    }
    return new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
      timeout: 60000,
    });
  }

  async *stream(prompt: string, options?: CallOptions): AsyncGenerator<StreamChunk> {
    const client = this.getClient();
    const startTime = Date.now();

    try {
      const stream = await client.chat.completions.create({
        model: 'deepseek-chat', // DeepSeek V4
        messages: [{ role: 'user', content: prompt }],
        stream: true,
        max_tokens: options?.maxTokens ?? 4096,
        temperature: options?.temperature ?? 0.7,
      });

      let inputTokens = 0;
      let outputTokens = 0;

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        // Handle content
        if (delta?.content) {
          yield {
            type: 'content',
            content: delta.content,
          };
        }

        // Handle reasoning (DeepSeek has reasoning_content)
        // @ts-expect-error - reasoning_content may not exist in SDK types
        if (delta?.reasoning_content) {
          yield {
            type: 'thinking',
            // @ts-expect-error - reasoning_content may not exist in SDK types
            content: delta.reasoning_content,
          };
        }

        // Handle tool calls
        if (delta?.tool_calls) {
          for (const toolCall of delta.tool_calls) {
            yield {
              type: 'tool_call',
              toolCall: {
                id: toolCall.id || '',
                name: toolCall.function?.name || '',
                args: toolCall.function?.arguments 
                  ? JSON.parse(toolCall.function.arguments) 
                  : {},
              },
            };
          }
        }

        // Track usage if available
        if (chunk.usage) {
          inputTokens = chunk.usage.prompt_tokens ?? 0;
          outputTokens = chunk.usage.completion_tokens ?? 0;
        }
      }

      // Estimate tokens if not provided
      if (inputTokens === 0) {
        inputTokens = Math.ceil(prompt.length / 4);
      }

      const latency = Date.now() - startTime;
      const cost = calculateCost(this.id, inputTokens, outputTokens);

      yield {
        type: 'done',
        stats: {
          inputTokens,
          outputTokens,
          cost,
          latency,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      yield {
        type: 'error',
        error: `DeepSeek API error: ${errorMessage}`,
      };
    }
  }
}

// Export singleton instance
export const deepSeekAdapter = new DeepSeekAdapter();
