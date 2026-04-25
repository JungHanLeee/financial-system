import { NextResponse } from 'next/server';
import { listSpcs } from '@/lib/spc';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ spcs: listSpcs() });
}
