// Anthropic Claude 4.6 Adapter

import Anthropic from '@anthropic-ai/sdk';
import type { StreamChunk } from '@/types';
import { type CallOptions, type ModelAdapter, calculateCost } from './base';

export class Claude46Adapter implements ModelAdapter {
  readonly id = 'claude-4.6';
  readonly name = 'Claude Opus 4.6';
  readonly provider = 'Anthropic';

  private getClient(): Anthropic {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not set');
    }
    return new Anthropic({
      apiKey,
      timeout: 60000, // 60 seconds timeout
    });
  }

  async *stream(prompt: string, options?: CallOptions): AsyncGenerator<StreamChunk> {
    const client = this.getClient();
    const startTime = Date.now();

    try {
      // Use streaming with messages API
      const stream = client.messages.stream({
        model: 'claude-opus-4-20250514', // Claude Opus 4.6
        max_tokens: options?.maxTokens ?? 4096,
        messages: [{ role: 'user', content: prompt }],
        ...(options?.enableThinking !== false && {
          thinking: {
            type: 'enabled',
            budget_tokens: 1024,
          },
        }),
      });

      let inputTokens = 0;
      let outputTokens = 0;

      // Process stream events
      for await (const event of stream) {
        // Handle thinking/reasoning blocks
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'thinking_delta'
        ) {
          yield {
            type: 'thinking',
            content: event.delta.thinking,
          };
        }

        // Handle text content
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          yield {
            type: 'content',
            content: event.delta.text,
          };
        }

        // Handle tool use blocks
        if (
          event.type === 'content_block_start' &&
          event.content_block.type === 'tool_use'
        ) {
          const toolBlock = event.content_block as Anthropic.ContentBlock & {
            type: 'tool_use';
            id: string;
            name: string;
            input: unknown;
          };
          
          yield {
            type: 'tool_call',
            toolCall: {
              id: toolBlock.id,
              name: toolBlock.name,
              args: toolBlock.input as Record<string, unknown>,
            },
          };
        }

        // Handle signature for thinking blocks
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'signature_delta'
        ) {
          // Signature indicates end of thinking block, can be ignored for streaming
        }
      }

      // Get final message for usage stats
      const finalMessage = await stream.finalMessage();
      
      inputTokens = finalMessage.usage.input_tokens;
      outputTokens = finalMessage.usage.output_tokens;
      
      // Extended thinking usage available (not currently exposed in stats)
      const extendedUsage = finalMessage.usage as { cache_read_input_tokens?: number };
      void extendedUsage; // Suppress unused variable warning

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
        error: `Anthropic API error: ${errorMessage}`,
      };
    }
  }
}

// Export singleton instance
export const claude46Adapter = new Claude46Adapter();
