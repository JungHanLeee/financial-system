'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import SpcSelector from '@/components/SpcSelector';
import { fmtKrw } from '@/lib/format';

const CATEGORY_LABEL = { ASSET: '자산', LIABILITY: '부채', EQUITY: '자본', REVENUE: '수익', EXPENSE: '비용' };

export default function TrialBalancePage() {
  const [spcId, setSpcId] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!spcId) return;
    fetch(`/api/spc/trial-balance?spc=${spcId}`).then((r) => r.json()).then(setData);
  }, [spcId]);

  if (!data) return (
    <div className="space-y-4">
      <SpcSelector onChange={setSpcId} />
      <div className="card p-8 text-center text-slate-400">SPC를 선택하세요</div>
    </div>
  );

  const isBalanced = data.totals.debitBal === data.totals.creditBal;

  return (
    <div className="space-y-4">
      <SpcSelector onChange={setSpcId} />

      <div className={`card p-4 ${isBalanced ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl ${isBalanced ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
            {isBalanced ? '⚖' : '!'}
          </div>
          <div>
            <div className={`font-bold ${isBalanced ? 'text-emerald-900' : 'text-rose-900'}`}>
              {isBalanced ? '시산표 균형 ✓' : '시산표 불균형 ✗'}
            </div>
            <div className="text-xs text-slate-700 mt-0.5">
              차변잔액 ₩{fmtKrw(data.totals.debitBal)} / 대변잔액 ₩{fmtKrw(data.totals.creditBal)}
            </div>
          </div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div className="card-title">합계잔액 시산표</div>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th rowSpan={2} className="align-bottom">계정코드</th>
                <th rowSpan={2} className="align-bottom">계정명</th>
                <th rowSpan={2} className="align-bottom">분류</th>
                <th colSpan={2} className="text-center border-l">합계</th>
                <th colSpan={2} className="text-center border-l">잔액</th>
              </tr>
              <tr>
                <th className="num-right border-l">차변</th>
                <th className="num-right">대변</th>
                <th className="num-right border-l">차변</th>
                <th className="num-right">대변</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.code}>
                  <td className="font-mono text-xs">{r.code}</td>
                  <td className="font-medium text-sm">{r.name}</td>
                  <td className="text-xs text-slate-500">{CATEGORY_LABEL[r.category]}</td>
                  <td className="num-right text-blue-700">{r.debitSum > 0 ? fmtKrw(r.debitSum) : ''}</td>
                  <td className="num-right text-rose-700">{r.creditSum > 0 ? fmtKrw(r.creditSum) : ''}</td>
                  <td className="num-right font-semibold text-blue-700">{r.debitBal > 0 ? fmtKrw(r.debitBal) : ''}</td>
                  <td className="num-right font-semibold text-rose-700">{r.creditBal > 0 ? fmtKrw(r.creditBal) : ''}</td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-bold">
                <td colSpan={3}>합계</td>
                <td className="num-right text-blue-700">{fmtKrw(data.totals.debitSum)}</td>
                <td className="num-right text-rose-700">{fmtKrw(data.totals.creditSum)}</td>
                <td className="num-right text-blue-700">{fmtKrw(data.totals.debitBal)}</td>
                <td className="num-right text-rose-700">{fmtKrw(data.totals.creditBal)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
