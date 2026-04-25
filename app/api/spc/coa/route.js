import { NextResponse } from 'next/server';
import { getCoa } from '@/lib/spc';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const url = new URL(req.url);
  const spcId = url.searchParams.get('spc');
  if (!spcId) return NextResponse.json({ error: 'spc 파라미터 필요' }, { status: 400 });
  return NextResponse.json({ coa: getCoa(spcId) });
}
