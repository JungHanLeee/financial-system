import { NextResponse } from 'next/server';
import { ledger } from '@/lib/spc';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const url = new URL(req.url);
  const spcId = url.searchParams.get('spc');
  const accountCode = url.searchParams.get('account');
  if (!spcId || !accountCode) return NextResponse.json({ error: 'spc, account 파라미터 필요' }, { status: 400 });
  return NextResponse.json(ledger(spcId, accountCode));
}
