'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import SpcSelector from '@/components/SpcSelector';
import { fmtKrw } from '@/lib/format';

export default function LedgerPage() {
  const [spcId, setSpcId] = useState('');
  const [coa, setCoa] = useState([]);
  const [accountCode, setAccountCode] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!spcId) return;
    fetch(`/api/spc/coa?spc=${spcId}`).then((r) => r.json()).then((d) => {
      setCoa(d.coa);
      if (d.coa[0]) setAccountCode(d.coa[0].code);
    });
  }, [spcId]);

  useEffect(() => {
    if (!spcId || !accountCode) return;
    fetch(`/api/spc/ledger?spc=${spcId}&account=${accountCode}`).then((r) => r.json()).then(setData);
  }, [spcId, accountCode]);

  return (
    <div className="space-y-4">
      <SpcSelector onChange={setSpcId} />

      <section className="card p-4">
        <label className="label">계정과목</label>
        <select className="input max-w-md" value={accountCode} onChange={(e) => setAccountCode(e.target.value)}>
          {coa.map((c) => <option key={c.code} value={c.code}>{c.code} {c.name}</option>)}
        </select>
      </section>

      {data && data.account && (
        <section className="card">
          <div className="card-header">
            <div>
              <div className="card-title">{data.account.code} - {data.account.name}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {data.account.subcategory} · 정상잔액 {data.account.normal === 'D' ? '차변' : '대변'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">현재 잔액</div>
              <div className={`text-xl font-bold ${data.balance >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>
                ₩{fmtKrw(Math.abs(data.balance))}
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>일자</th>
                  <th>전표번호</th>
                  <th>적요</th>
                  <th className="num-right">차변</th>
                  <th className="num-right">대변</th>
                  <th className="num-right">잔액</th>
                </tr>
              </thead>
              <tbody>
                {data.rows?.map((r, i) => (
                  <tr key={i}>
                    <td className="num text-sm">{r.date}</td>
                    <td className="font-mono text-xs">{r.voucherNo}</td>
                    <td className="text-sm">{r.description}</td>
                    <td className="num-right text-blue-700">{r.debit > 0 ? fmtKrw(r.debit) : ''}</td>
                    <td className="num-right text-rose-700">{r.credit > 0 ? fmtKrw(r.credit) : ''}</td>
                    <td className="num-right font-medium">{fmtKrw(r.balance)}</td>
                  </tr>
                ))}
                {(!data.rows || data.rows.length === 0) && (
                  <tr><td colSpan={6} className="text-center py-6 text-slate-400">거래 내역 없음</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
