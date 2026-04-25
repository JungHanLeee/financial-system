import { NextResponse } from 'next/server';
import { getJournals, postJournal } from '@/lib/spc';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const url = new URL(req.url);
  const spcId = url.searchParams.get('spc');
  if (!spcId) return NextResponse.json({ error: 'spc 파라미터 필요' }, { status: 400 });
  return NextResponse.json({ journals: getJournals(spcId) });
}

export async function POST(req) {
  const body = await req.json();
  const { spcId, date, description, lines } = body;
  if (!spcId || !date || !lines || !lines.length) {
    return NextResponse.json({ error: '필수 입력값 누락' }, { status: 400 });
  }
  const r = postJournal({ spcId, date, description, lines });
  if (r.error) return NextResponse.json({ error: r.error }, { status: 400 });
  return NextResponse.json({ journal: r.journal });
}
