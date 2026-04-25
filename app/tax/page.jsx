import Link from 'next/link';
import { db } from '@/lib/store';
import { reservationByCompany } from '@/lib/tax';
import { fmtKrw, fmtPct } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default function TaxOverview() {
  const summaryByCompany = db.companies.map((co) => {
    const holdings = db.holdings.filter((h) => h.companyId === co.id);
    const market = holdings.reduce((s, h) => s + h.marketPrice * h.qty, 0);
    const taxBook = holdings.reduce((s, h) => s + h.avgCost * h.qty, 0);
    const accBook = market; // K-IFRS FVPL 기준 = 시가
    const r = reservationByCompany()[co.id] || { add: 0, reverse: 0, net: 0 };
    return { ...co, holdings: holdings.length, market, taxBook, accBook, unrealized: market - taxBook, reserve: r };
  });

  const txByMonth = {};
  db.transactions.forEach((t) => {
    const m = t.date.slice(0, 7);
    if (!txByMonth[m]) txByMonth[m] = { buy: 0, sell: 0, count: 0 };
    if (t.type === 'BUY') txByMonth[m].buy += t.qty * t.price;
    else txByMonth[m].sell += t.qty * t.price;
    txByMonth[m].count += 1;
  });
  const months = Object.keys(txByMonth).sort();

  return (
    <div className="space-y-6">
      {/* 회사별 요약 카드 */}
      <div className="grid md:grid-cols-2 gap-4">
        {summaryByCompany.map((co) => {
          const ratio = co.taxBook ? (co.unrealized / co.taxBook) * 100 : 0;
          return (
            <div key={co.id} className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-900">{co.name}</div>
                  <div className="text-xs text-slate-500">{co.id} · 법인세율 {co.taxRate}%</div>
                </div>
                <span className="badge-blue">{co.holdings}종목</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-slate-500">시가 평가액</div>
                  <div className="font-bold num">₩{fmtKrw(co.market)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">세무 장부가</div>
                  <div className="font-bold num">₩{fmtKrw(co.taxBook)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">미실현 손익</div>
                  <div className={`font-bold num ${co.unrealized >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                    ₩{fmtKrw(co.unrealized, { sign: true })} ({fmtPct(ratio)})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">순 유보</div>
                  <div className="font-bold num">₩{fmtKrw(co.reserve.net, { sign: true })}</div>
                </div>
              </div>
              <div className="mt-3 flex gap-2 text-xs">
                <Link href={`/tax/holdings?company=${co.id}`} className="btn-ghost">보유종목</Link>
                <Link href={`/tax/adjustments?company=${co.id}`} className="btn-ghost">유보 내역</Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* 월별 거래 추이 */}
      <section className="card">
        <div className="card-header">
          <div>
            <div className="card-title">월별 거래 추이</div>
            <div className="text-xs text-slate-500">매수/매도 거래 금액</div>
          </div>
          <Link href="/tax/transactions" className="btn-ghost">전체 거래 →</Link>
        </div>
        <div className="p-5">
          <table className="table">
            <thead>
              <tr>
                <th>월</th>
                <th className="num-right">매수금액</th>
                <th className="num-right">매도금액</th>
                <th className="num-right">거래건수</th>
                <th>매수/매도 비중</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => {
                const v = txByMonth[m];
                const total = v.buy + v.sell;
                const buyPct = total ? (v.buy / total) * 100 : 0;
                return (
                  <tr key={m}>
                    <td className="font-medium">{m}</td>
                    <td className="num-right">₩{fmtKrw(v.buy)}</td>
                    <td className="num-right">₩{fmtKrw(v.sell)}</td>
                    <td className="num-right">{v.count}건</td>
                    <td>
                      <div className="flex h-2 w-48 rounded overflow-hidden">
                        <div className="bg-blue-500" style={{ width: `${buyPct}%` }} />
                        <div className="bg-rose-500" style={{ width: `${100 - buyPct}%` }} />
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">매수 {buyPct.toFixed(0)}% · 매도 {(100 - buyPct).toFixed(0)}%</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
