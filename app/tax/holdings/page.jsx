'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState, useMemo } from 'react';
import { fmtKrw, fmtPct } from '@/lib/format';

export default function HoldingsPage() {
  const [holdings, setHoldings] = useState([]);
  const [meta, setMeta] = useState({ companies: [], funds: [], brokers: [] });
  const [filterCompany, setFilterCompany] = useState('');
  const [filterFund, setFilterFund] = useState('');
  const [filterBroker, setFilterBroker] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/tax/holdings').then((r) => r.json()).then((d) => {
      setHoldings(d.holdings);
      setMeta(d.meta);
    });
  }, []);

  const filtered = useMemo(() => {
    return holdings.filter((h) => {
      if (filterCompany && h.companyId !== filterCompany) return false;
      if (filterFund && h.fundId !== filterFund) return false;
      if (filterBroker && h.brokerId !== filterBroker) return false;
      if (search && !(h.name.includes(search) || h.ticker.includes(search))) return false;
      return true;
    });
  }, [holdings, filterCompany, filterFund, filterBroker, search]);

  const totals = useMemo(() => {
    const market = filtered.reduce((s, h) => s + h.marketPrice * h.qty, 0);
    const taxBook = filtered.reduce((s, h) => s + h.avgCost * h.qty, 0);
    return { market, taxBook, unrealized: market - taxBook };
  }, [filtered]);

  return (
    <div className="space-y-4">
      <section className="card p-4">
        <div className="grid md:grid-cols-4 gap-3">
          <div>
            <label className="label">회사</label>
            <select className="input" value={filterCompany} onChange={(e) => setFilterCompany(e.target.value)}>
              <option value="">전체</option>
              {meta.companies?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">펀드/계정</label>
            <select className="input" value={filterFund} onChange={(e) => setFilterFund(e.target.value)}>
              <option value="">전체</option>
              {meta.funds?.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">증권사</label>
            <select className="input" value={filterBroker} onChange={(e) => setFilterBroker(e.target.value)}>
              <option value="">전체</option>
              {meta.brokers?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">종목 검색</label>
            <input className="input" placeholder="종목코드 또는 종목명" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="stat-label">시가 평가액 합계</div>
          <div className="stat-value num">₩{fmtKrw(totals.market)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">세무 장부가 합계</div>
          <div className="stat-value num">₩{fmtKrw(totals.taxBook)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">미실현 평가손익</div>
          <div className={`stat-value num ${totals.unrealized >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
            ₩{fmtKrw(totals.unrealized, { sign: true })}
          </div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div className="card-title">보유종목 목록 ({filtered.length}건)</div>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>회사 / 펀드</th>
                <th>증권사</th>
                <th>종목</th>
                <th className="num-right">수량</th>
                <th className="num-right">평균단가</th>
                <th className="num-right">현재가</th>
                <th className="num-right">시가평가액</th>
                <th className="num-right">세무장부가</th>
                <th className="num-right">평가손익</th>
                <th className="num-right">수익률</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((h) => {
                const company = meta.companies?.find((c) => c.id === h.companyId);
                const fund = meta.funds?.find((f) => f.id === h.fundId);
                const broker = meta.brokers?.find((b) => b.id === h.brokerId);
                const market = h.marketPrice * h.qty;
                const taxBook = h.avgCost * h.qty;
                const pnl = market - taxBook;
                const ratio = taxBook ? (pnl / taxBook) * 100 : 0;
                return (
                  <tr key={h.id}>
                    <td>
                      <div className="font-medium text-slate-800">{company?.name}</div>
                      <div className="text-xs text-slate-500">{fund?.name}</div>
                    </td>
                    <td>{broker?.name}</td>
                    <td>
                      <div className="font-medium">{h.name}</div>
                      <div className="text-xs text-slate-500">{h.ticker}</div>
                    </td>
                    <td className="num-right">{h.qty.toLocaleString()}</td>
                    <td className="num-right">₩{fmtKrw(h.avgCost)}</td>
                    <td className="num-right font-medium">₩{fmtKrw(h.marketPrice)}</td>
                    <td className="num-right">{fmtKrw(market)}</td>
                    <td className="num-right">{fmtKrw(taxBook)}</td>
                    <td className={`num-right font-semibold ${pnl >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                      {fmtKrw(pnl, { sign: true })}
                    </td>
                    <td className={`num-right ${ratio >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                      {ratio >= 0 ? '+' : ''}{fmtPct(ratio)}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={10} className="text-center py-8 text-slate-400">조회 결과 없음</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
