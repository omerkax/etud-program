import { NextResponse } from 'next/server';
import { withLogging } from '@/lib/withLogging';

export const runtime = 'nodejs';

async function handler() {
  return NextResponse.json({ status: 'ok', timestamp: new Date().toISOString() });
}

export const GET = withLogging(handler);
