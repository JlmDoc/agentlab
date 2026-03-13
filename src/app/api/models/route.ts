import { NextResponse } from 'next/server';

import { MODELS } from '@/lib/models/config';

export async function GET() {
  return NextResponse.json({ models: MODELS });
}
