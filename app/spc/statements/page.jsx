'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import SpcSelector from '@/components/SpcSelector';
import { fmtKrw } from '@/lib/format';

export default function StatementsPage() {
  const [spcId, setSpcId] = useState('');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('bs');

  useEffect(() => {
    if (!spcId) return;
    fetch(`/api/spc/statements?spc=${spcId}`).then((r) => r.json()).then(setData);
  }, [spcId]);

  return (
    <div className="space-y-4">
      <SpcSelector onChange={setSpcId} />

      <div className="flex gap-1 border-b border-slate-200">
        {[
          { id: 'bs', label: '재무상태표 (BS)' },
          { id: 'is', label: '손익계산서 (IS)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-5 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t.id ? 'text-brand-600 border-brand-600' : 'text-slate-500 border-transparent hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!data && <div className="card p-8 text-center text-slate-400">SPC를 선택하세요</div>}

      {data && tab === 'bs' && <BalanceSheet bs={data.bs} netIncome={data.is.totals.netIncome} balanceCheck={data.balanceCheck} />}
      {data && tab === 'is' && <IncomeStatement is={data.is} />}
    </div>
  );
}

function BalanceSheet({ bs, netIncome, balanceCheck }) {
  const checkOk = Math.abs(balanceCheck) < 1;
  return (
    <div className="space-y-4">
      <div className={`card p-4 ${checkOk ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
        <div className="text-sm">
          <b>대차균형 검증:</b> 자산 = 부채 + 자본 (당기순이익 포함){' '}
          {checkOk ? <span className="badge-green ml-2">✓ 균형</span> : <span className="badge-amber ml-2">차이 ₩{fmtKrw(balanceCheck)}</span>}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <section className="card">
          <div className="card-header"><div className="card-title">자산 (ASSETS)</div></div>
          <table className="table">
            <tbody>
              {bs.assets.map((a) => (
                <tr key={a.code}>
                  <td className="font-mono text-xs w-16">{a.code}</td>
                  <td>{a.name}</td>
                  <td className="num-right font-medium">{fmtKrw(a.amount)}</td>
                </tr>
              ))}
              <tr className="bg-blue-50 font-bold">
                <td colSpan={2}>자산 합계</td>
                <td className="num-right text-blue-700">{fmtKrw(bs.totals.assets)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="card">
          <div className="card-header"><div className="card-title">부채 + 자본 (LIABILITIES + EQUITY)</div></div>
          <table className="table">
            <tbody>
              <tr className="bg-rose-50 text-xs font-semibold text-rose-900">
                <td colSpan={3}>부채</td>
              </tr>
              {bs.liabilities.map((l) => (
                <tr key={l.code}>
                  <td className="font-mono text-xs w-16">{l.code}</td>
                  <td>{l.name}</td>
                  <td className="num-right font-medium">{fmtKrw(l.amount)}</td>
                </tr>
              ))}
              <tr className="bg-rose-50 font-semibold">
                <td colSpan={2}>부채 합계</td>
                <td className="num-right text-rose-700">{fmtKrw(bs.totals.liabilities)}</td>
              </tr>
              <tr className="bg-amber-50 text-xs font-semibold text-amber-900">
                <td colSpan={3}>자본</td>
              </tr>
              {bs.equity.map((e) => (
                <tr key={e.code}>
                  <td className="font-mono text-xs w-16">{e.code}</td>
                  <td>{e.name}</td>
                  <td className="num-right font-medium">{fmtKrw(e.amount)}</td>
                </tr>
              ))}
              <tr>
                <td className="font-mono text-xs">—</td>
                <td className="text-emerald-700">당기순이익</td>
                <td className="num-right font-medium text-emerald-700">{fmtKrw(netIncome)}</td>
              </tr>
              <tr className="bg-amber-50 font-semibold">
                <td colSpan={2}>자본 합계 (당기순이익 포함)</td>
                <td className="num-right text-amber-700">{fmtKrw(bs.totals.equityWithNI)}</td>
              </tr>
              <tr className="bg-slate-100 font-bold">
                <td colSpan={2}>부채 + 자본 합계</td>
                <td className="num-right">{fmtKrw(bs.totals.liabilities + bs.totals.equityWithNI)}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

function IncomeStatement({ is }) {
  const margin = is.totals.revenue ? (is.totals.netIncome / is.totals.revenue) * 100 : 0;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="stat-label">총수익</div>
          <div className="stat-value num text-emerald-600">₩{fmtKrw(is.totals.revenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">총비용</div>
          <div className="stat-value num text-rose-600">₩{fmtKrw(is.totals.expense)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">당기순이익 (이익률)</div>
          <div className={`stat-value num ${is.totals.netIncome >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            ₩{fmtKrw(is.totals.netIncome, { sign: true })}
            <span className="text-sm font-medium ml-2 text-slate-500">({margin.toFixed(1)}%)</span>
          </div>
        </div>
      </div>

      <section className="card">
        <div className="card-header"><div className="card-title">손익계산서</div></div>
        <table className="table">
          <tbody>
            <tr className="bg-emerald-50 font-semibold text-emerald-900 text-xs">
              <td colSpan={3}>수익 (REVENUE)</td>
            </tr>
            {is.revenues.map((r) => (
              <tr key={r.code}>
                <td className="font-mono text-xs w-16">{r.code}</td>
                <td>{r.name}</td>
                <td className="num-right font-medium text-emerald-700">{fmtKrw(r.amount)}</td>
              </tr>
            ))}
            <tr className="bg-emerald-50 font-bold">
              <td colSpan={2}>수익 합계</td>
              <td className="num-right text-emerald-700">{fmtKrw(is.totals.revenue)}</td>
            </tr>
            <tr className="bg-rose-50 font-semibold text-rose-900 text-xs">
              <td colSpan={3}>비용 (EXPENSE)</td>
            </tr>
            {is.expenses.map((e) => (
              <tr key={e.code}>
                <td className="font-mono text-xs w-16">{e.code}</td>
                <td>{e.name}</td>
                <td className="num-right font-medium text-rose-700">{fmtKrw(e.amount)}</td>
              </tr>
            ))}
            <tr className="bg-rose-50 font-bold">
              <td colSpan={2}>비용 합계</td>
              <td className="num-right text-rose-700">{fmtKrw(is.totals.expense)}</td>
            </tr>
            <tr className="bg-slate-900 text-white font-bold">
              <td colSpan={2}>당기순이익 (NET INCOME)</td>
              <td className="num-right">{fmtKrw(is.totals.netIncome, { sign: true })}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
