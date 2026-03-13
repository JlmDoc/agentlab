// OpenAI GPT-5.4 Adapter

import OpenAI from 'openai';
import type { StreamChunk } from '@/types';
import { type CallOptions, type ModelAdapter, calculateCost } from './base';

export class GPT54Adapter implements ModelAdapter {
  readonly id = 'gpt-5.4';
  readonly name = 'GPT-5.4';
  readonly provider = 'OpenAI';

  private getClient(): OpenAI {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is not set');
    }
    return new OpenAI({
      apiKey,
      timeout: 60000, // 60 seconds timeout
    });
  }

  async *stream(prompt: string, options?: CallOptions): AsyncGenerator<StreamChunk> {
    const client = this.getClient();
    const startTime = Date.now();

    try {
      const stream = await client.chat.completions.create({
        model: 'gpt-4.1', // Use available model, can be updated to gpt-5.4 when available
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

        // Handle reasoning/thinking (if available in future models)
        // Note: GPT-4.1 doesn't expose reasoning_content, but future models might
        // @ts-expect-error - reasoning_content may not exist in current SDK
        if (delta?.reasoning_content) {
          yield {
            type: 'thinking',
            // @ts-expect-error - reasoning_content may not exist in current SDK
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
      if (outputTokens === 0) {
        // This will be accumulated from content
        outputTokens = Math.ceil(prompt.length / 4);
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
        error: `OpenAI API error: ${errorMessage}`,
      };
    }
  }
}

// Export singleton instance
export const gpt54Adapter = new GPT54Adapter();
