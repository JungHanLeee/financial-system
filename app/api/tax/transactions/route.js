import { NextResponse } from 'next/server';
import { db } from '@/lib/store';
import { applyBuy, applySell } from '@/lib/tax';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    transactions: db.transactions,
    meta: {
      companies: db.companies,
      funds: db.funds,
      brokers: db.brokers,
    },
  });
}

export async function POST(req) {
  const body = await req.json();
  const { date, companyId, fundId, brokerId, ticker, name, type, qty, price } = body;

  if (!date || !companyId || !fundId || !brokerId || !ticker || !name || !type || !qty || !price) {
    return NextResponse.json({ error: '필수 입력값 누락' }, { status: 400 });
  }
  if (qty <= 0 || price <= 0) {
    return NextResponse.json({ error: '수량/단가는 양수여야 합니다.' }, { status: 400 });
  }

  const fee = Math.round(qty * price * 0.00015);
  const tax = type === 'SELL' ? Math.round(qty * price * 0.0023) : 0;

  const tx = {
    id: 'T' + String(db.transactions.length + 1).padStart(4, '0'),
    date, companyId, fundId, brokerId, ticker, name, type, qty, price, fee, tax,
    accountingPnL: 0, taxPnL: 0, reservation: 0,
  };

  if (type === 'BUY') {
    applyBuy(tx);
  } else {
    const result = applySell(tx);
    if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
    tx.accountingPnL = result.accountingPnL;
    tx.taxPnL = result.taxPnL;
    tx.reservation = result.reservation;
  }

  db.transactions.push(tx);
  return NextResponse.json({
    transaction: tx,
    accountingPnL: tx.accountingPnL,
    taxPnL: tx.taxPnL,
    reservation: tx.reservation,
  });
}
