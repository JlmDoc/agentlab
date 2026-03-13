// Chat API Route - Multi-model parallel streaming with SSE

import { NextResponse } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

import type { ChatRequest } from '@/types';
import { createSSEStream } from '@/lib/models/executor';
import { getAvailableModels, isModelAvailable } from '@/lib/models/adapters';
import { MODELS } from '@/lib/models/config';

export const runtime = 'edge';

// Security constants
const MAX_PROMPT_LENGTH = 10000; // 10K characters
const VALID_MODEL_IDS = MODELS.map((m) => m.id);

// Rate limiter (only initialized if Upstash credentials are available)
let ratelimit: Ratelimit | null = null;

function getRatelimit(): Ratelimit | null {
  if (ratelimit) return ratelimit;

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    console.warn('Upstash Redis not configured, rate limiting disabled');
    return null;
  }

  ratelimit = new Ratelimit({
    redis: new Redis({
      url: redisUrl,
      token: redisToken,
    }),
    limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 requests per minute
    analytics: true,
    prefix: 'agentlab',
  });

  return ratelimit;
}

export async function POST(request: Request) {
  try {
    // Rate limiting
    const limiter = getRatelimit();
    if (limiter) {
      const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
                 request.headers.get('x-real-ip') ||
                 'unknown';

      const { success, limit, reset, remaining } = await limiter.limit(ip);

      if (!success) {
        return NextResponse.json(
          { error: 'Rate limit exceeded. Please try again later.', resetTime: new Date(reset).toISOString() },
          {
            status: 429,
            headers: {
              'X-RateLimit-Limit': limit.toString(),
              'X-RateLimit-Remaining': remaining.toString(),
              'X-RateLimit-Reset': reset.toString(),
            },
          }
        );
      }
    }

    const body = (await request.json()) as ChatRequest;
    const { prompt, modelIds, options } = body;

    // Validate prompt
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid prompt' },
        { status: 400 }
      );
    }

    // Prompt length limit
    if (prompt.length > MAX_PROMPT_LENGTH) {
      return NextResponse.json(
        { error: `Prompt too long. Maximum ${MAX_PROMPT_LENGTH.toLocaleString()} characters allowed. Current: ${prompt.length.toLocaleString()}` },
        { status: 400 }
      );
    }

    // Validate modelIds
    if (!modelIds || !Array.isArray(modelIds) || modelIds.length === 0) {
      return NextResponse.json(
        { error: 'Missing or invalid modelIds' },
        { status: 400 }
      );
    }

    // Check for invalid model IDs
    const invalidModels = modelIds.filter((id) => !VALID_MODEL_IDS.includes(id as typeof VALID_MODEL_IDS[number]));
    if (invalidModels.length > 0) {
      return NextResponse.json(
        { error: `Invalid model IDs: ${invalidModels.join(', ')}. Valid models: ${VALID_MODEL_IDS.join(', ')}` },
        { status: 400 }
      );
    }

    // Check which models are available (have API keys configured)
    const unavailableModels = modelIds.filter((id) => !isModelAvailable(id));
    if (unavailableModels.length > 0) {
      console.warn(`Models without API keys: ${unavailableModels.join(', ')}`);
    }

    // Filter to only available models
    const availableModelIds = modelIds.filter((id) => isModelAvailable(id));

    if (availableModelIds.length === 0) {
      return NextResponse.json(
        { error: 'No models available. Please configure API keys in environment variables.' },
        { status: 503 }
      );
    }

    // Create SSE stream
    const stream = createSSEStream(availableModelIds, prompt, {
      maxTokens: options?.maxTokens,
      temperature: options?.temperature,
      enableThinking: options?.enableThinking,
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no', // Disable nginx buffering
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);

    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

// GET endpoint to check available models
export async function GET() {
  const availableModels = getAvailableModels();

  return NextResponse.json({
    available: availableModels,
    total: MODELS.length,
    all: MODELS.map((m) => ({ id: m.id, name: m.name, provider: m.provider })),
    message: availableModels.length < MODELS.length
      ? 'Some models are not available. Configure API keys in environment variables.'
      : 'All models available',
  });
}
