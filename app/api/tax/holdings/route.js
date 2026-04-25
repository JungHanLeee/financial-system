import { NextResponse } from 'next/server';
import { db } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    holdings: db.holdings,
    meta: {
      companies: db.companies,
      funds: db.funds,
      brokers: db.brokers,
    },
  });
}
