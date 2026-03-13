// Streaming utilities for AgentLab

import type { SSEMessage } from '@/types';

export interface SSEParserOptions {
  onMessage: (message: SSEMessage) => void;
  onError?: (error: Error) => void;
  onDone?: () => void;
}

export function parseSSEMessage(data: string): SSEMessage | null {
  try {
    return JSON.parse(data) as SSEMessage;
  } catch {
    console.error('Failed to parse SSE message:', data);
    return null;
  }
}

export function createStreamingParser(options: SSEParserOptions) {
  let buffer = '';

  return {
    feed(chunk: string): void {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            options.onDone?.();
          } else {
            const message = parseSSEMessage(data);
            if (message) {
              options.onMessage(message);
            }
          }
        }
      }
    },
    getBuffer(): string {
      return buffer;
    },
  };
}

export async function* streamReader(
  response: Response
): AsyncGenerator<string> {
  const reader = response.body?.getReader();
  if (!reader) return;

  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    yield decoder.decode(value, { stream: true });
  }
}
