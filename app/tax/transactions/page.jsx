'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { fmtKrw } from '@/lib/format';

export default function TransactionsPage() {
  const [data, setData] = useState({ transactions: [], meta: { companies: [], funds: [], brokers: [] } });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    companyId: 'C001', fundId: 'F001', brokerId: 'B001',
    ticker: '', name: '', type: 'BUY', qty: '', price: '',
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    fetch('/api/tax/transactions').then((r) => r.json()).then(setData);
  };
  useEffect(load, []);

  const submit = async () => {
    setError(''); setResult(null);
    try {
      const r = await fetch('/api/tax/transactions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, qty: Number(form.qty), price: Number(form.price) }),
      });
      const d = await r.json();
      if (d.error) { setError(d.error); return; }
      setResult(d);
      setOpen(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="card-header">
          <div>
            <div className="card-title">거래 내역 ({data.transactions.length}건)</div>
            <div className="text-xs text-slate-500 mt-0.5">매수 시 평균단가 갱신, 매도 시 처분손익 + 유보 자동 계산</div>
          </div>
          <button className="btn-primary" onClick={() => setOpen(true)}>+ 거래 입력</button>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>거래일</th>
                <th>회사 / 펀드</th>
                <th>증권사</th>
                <th>종목</th>
                <th>구분</th>
                <th className="num-right">수량</th>
                <th className="num-right">단가</th>
                <th className="num-right">금액</th>
                <th className="num-right">수수료</th>
                <th className="num-right">증권거래세</th>
                <th className="num-right">회계 손익</th>
                <th className="num-right">세무 손익</th>
                <th className="num-right">유보</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.slice().reverse().map((t) => {
                const company = data.meta.companies?.find((c) => c.id === t.companyId);
                const fund = data.meta.funds?.find((f) => f.id === t.fundId);
                const broker = data.meta.brokers?.find((b) => b.id === t.brokerId);
                return (
                  <tr key={t.id}>
                    <td className="num">{t.date}</td>
                    <td>
                      <div className="text-xs">{company?.name}</div>
                      <div className="text-[10px] text-slate-500">{fund?.name}</div>
                    </td>
                    <td className="text-xs">{broker?.name}</td>
                    <td>
                      <div className="text-sm font-medium">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.ticker}</div>
                    </td>
                    <td>
                      <span className={t.type === 'BUY' ? 'badge-blue' : 'badge-red'}>
                        {t.type === 'BUY' ? '매수' : '매도'}
                      </span>
                    </td>
                    <td className="num-right">{t.qty.toLocaleString()}</td>
                    <td className="num-right">₩{fmtKrw(t.price)}</td>
                    <td className="num-right">₩{fmtKrw(t.qty * t.price)}</td>
                    <td className="num-right text-xs">{fmtKrw(t.fee)}</td>
                    <td className="num-right text-xs">{fmtKrw(t.tax)}</td>
                    <td className={`num-right ${t.accountingPnL > 0 ? 'text-rose-600' : t.accountingPnL < 0 ? 'text-blue-600' : 'text-slate-400'}`}>
                      {t.type === 'SELL' ? fmtKrw(t.accountingPnL, { sign: true }) : '-'}
                    </td>
                    <td className={`num-right ${t.taxPnL > 0 ? 'text-rose-600' : t.taxPnL < 0 ? 'text-blue-600' : 'text-slate-400'}`}>
                      {t.type === 'SELL' ? fmtKrw(t.taxPnL, { sign: true }) : '-'}
                    </td>
                    <td className="num-right text-amber-600">
                      {t.type === 'SELL' && t.reservation ? fmtKrw(t.reservation, { sign: true }) : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {result && (
        <div className="card p-4 bg-emerald-50 border-emerald-200">
          <div className="text-sm font-semibold text-emerald-800">✓ 거래 등록 완료 (자동 계산 결과)</div>
          <div className="mt-2 text-xs grid grid-cols-3 gap-2">
            <div>회계 손익: <b>{fmtKrw(result.accountingPnL || 0, { sign: true })}</b></div>
            <div>세무 손익: <b>{fmtKrw(result.taxPnL || 0, { sign: true })}</b></div>
            <div>유보 변동: <b>{fmtKrw(result.reservation || 0, { sign: true })}</b></div>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">거래 입력</h2>
              <button className="text-slate-400 hover:text-slate-600 text-2xl leading-none" onClick={() => setOpen(false)}>×</button>
            </div>
            {error && <div className="mb-3 p-2.5 text-sm bg-rose-50 text-rose-700 rounded-lg border border-rose-200">{error}</div>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">거래일</label>
                <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="label">구분</label>
                <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="BUY">매수</option>
                  <option value="SELL">매도</option>
                </select>
              </div>
              <div>
                <label className="label">회사</label>
                <select className="input" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })}>
                  {data.meta.companies?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">펀드/계정</label>
                <select className="input" value={form.fundId} onChange={(e) => setForm({ ...form, fundId: e.target.value })}>
                  {data.meta.funds?.filter((f) => f.companyId === form.companyId).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">증권사</label>
                <select className="input" value={form.brokerId} onChange={(e) => setForm({ ...form, brokerId: e.target.value })}>
                  {data.meta.brokers?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">종목 코드</label>
                <input className="input" value={form.ticker} onChange={(e) => setForm({ ...form, ticker: e.target.value })} placeholder="005930" />
              </div>
              <div className="col-span-2">
                <label className="label">종목명</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="삼성전자" />
              </div>
              <div>
                <label className="label">수량</label>
                <input type="number" className="input" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} placeholder="0" />
              </div>
              <div>
                <label className="label">단가 (₩)</label>
                <input type="number" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0" />
              </div>
              <div className="col-span-2 mt-1 p-3 bg-slate-50 rounded-lg text-xs text-slate-600">
                💡 <b>자동 계산</b>: 수수료(0.015%) + 증권거래세(매도시 0.23%) 자동 부과<br />
                매도 시 회계/세무 처분손익 + 유보 추인이 자동 계산됩니다.
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setOpen(false)}>취소</button>
              <button className="btn-primary" onClick={submit}>등록</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
