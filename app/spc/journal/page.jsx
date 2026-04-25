'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import SpcSelector from '@/components/SpcSelector';
import { fmtKrw } from '@/lib/format';

export default function JournalPage() {
  const [spcId, setSpcId] = useState('');
  const [journals, setJournals] = useState([]);
  const [coa, setCoa] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    description: '',
    lines: [
      { accountCode: '', debit: '', credit: '', memo: '' },
      { accountCode: '', debit: '', credit: '', memo: '' },
    ],
  });
  const [error, setError] = useState('');

  const load = () => {
    if (!spcId) return;
    fetch(`/api/spc/journals?spc=${spcId}`).then((r) => r.json()).then((d) => setJournals(d.journals));
    fetch(`/api/spc/coa?spc=${spcId}`).then((r) => r.json()).then((d) => setCoa(d.coa));
  };
  useEffect(load, [spcId]);

  const addLine = () => setForm({ ...form, lines: [...form.lines, { accountCode: '', debit: '', credit: '', memo: '' }] });
  const removeLine = (i) => setForm({ ...form, lines: form.lines.filter((_, idx) => idx !== i) });
  const updateLine = (i, key, val) => {
    const lines = form.lines.slice();
    lines[i] = { ...lines[i], [key]: val };
    setForm({ ...form, lines });
  };

  const totalD = form.lines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalC = form.lines.reduce((s, l) => s + Number(l.credit || 0), 0);
  const balanced = totalD === totalC && totalD !== 0;

  const submit = async () => {
    setError('');
    if (!balanced) { setError('차변/대변 합계가 일치하지 않습니다.'); return; }
    const r = await fetch('/api/spc/journals', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spcId, ...form }),
    });
    const d = await r.json();
    if (d.error) { setError(d.error); return; }
    setOpen(false);
    setForm({
      date: new Date().toISOString().slice(0, 10),
      description: '',
      lines: [{ accountCode: '', debit: '', credit: '', memo: '' }, { accountCode: '', debit: '', credit: '', memo: '' }],
    });
    load();
  };

  return (
    <div className="space-y-4">
      <SpcSelector onChange={setSpcId} />

      <section className="card">
        <div className="card-header">
          <div>
            <div className="card-title">분개장 ({journals.length}건)</div>
            <div className="text-xs text-slate-500 mt-0.5">전표번호 자동 채번 · 차/대변 검증 통과 시 POSTED</div>
          </div>
          <button className="btn-primary" onClick={() => setOpen(true)}>+ 분개 입력</button>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>전표일자</th>
                <th>전표번호</th>
                <th>적요</th>
                <th>차변계정</th>
                <th className="num-right">차변금액</th>
                <th>대변계정</th>
                <th className="num-right">대변금액</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {journals.slice().reverse().map((j) => {
                const debits = j.lines.filter((l) => l.debit > 0);
                const credits = j.lines.filter((l) => l.credit > 0);
                const accName = (code) => coa.find((c) => c.code === code)?.name || code;
                return (
                  <tr key={j.id}>
                    <td className="num text-sm">{j.date}</td>
                    <td className="font-mono text-xs">{j.voucherNo}</td>
                    <td className="text-sm">{j.description}</td>
                    <td className="text-xs">
                      {debits.map((l, i) => (
                        <div key={i}>{accName(l.accountCode)}</div>
                      ))}
                    </td>
                    <td className="num-right text-blue-700 text-sm">
                      {debits.map((l, i) => (
                        <div key={i}>{fmtKrw(l.debit)}</div>
                      ))}
                    </td>
                    <td className="text-xs">
                      {credits.map((l, i) => (
                        <div key={i}>{accName(l.accountCode)}</div>
                      ))}
                    </td>
                    <td className="num-right text-rose-700 text-sm">
                      {credits.map((l, i) => (
                        <div key={i}>{fmtKrw(l.credit)}</div>
                      ))}
                    </td>
                    <td><span className="badge-green">POSTED</span></td>
                  </tr>
                );
              })}
              {journals.length === 0 && (
                <tr><td colSpan={8} className="text-center py-8 text-slate-400">SPC를 선택하세요</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {open && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">분개 입력</h2>
              <button className="text-slate-400 text-2xl leading-none" onClick={() => setOpen(false)}>×</button>
            </div>
            {error && <div className="mb-3 p-2.5 text-sm bg-rose-50 text-rose-700 rounded-lg border border-rose-200">{error}</div>}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="label">전표일자</label>
                <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="label">적요</label>
                <input className="input" placeholder="예: 사채이자 지급" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="table">
                <thead>
                  <tr>
                    <th>계정</th>
                    <th>차변</th>
                    <th>대변</th>
                    <th>적요</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {form.lines.map((l, i) => (
                    <tr key={i}>
                      <td>
                        <select className="input text-xs" value={l.accountCode} onChange={(e) => updateLine(i, 'accountCode', e.target.value)}>
                          <option value="">선택</option>
                          {coa.map((c) => <option key={c.code} value={c.code}>{c.code} {c.name}</option>)}
                        </select>
                      </td>
                      <td>
                        <input type="number" className="input text-xs" value={l.debit} onChange={(e) => updateLine(i, 'debit', e.target.value)} placeholder="0" />
                      </td>
                      <td>
                        <input type="number" className="input text-xs" value={l.credit} onChange={(e) => updateLine(i, 'credit', e.target.value)} placeholder="0" />
                      </td>
                      <td>
                        <input className="input text-xs" value={l.memo} onChange={(e) => updateLine(i, 'memo', e.target.value)} />
                      </td>
                      <td>
                        {form.lines.length > 2 && (
                          <button onClick={() => removeLine(i)} className="text-rose-600 text-xs">삭제</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td>합계</td>
                    <td className="num-right text-blue-700">{fmtKrw(totalD)}</td>
                    <td className="num-right text-rose-700">{fmtKrw(totalC)}</td>
                    <td colSpan={2}>
                      {totalD === totalC && totalD !== 0 ? (
                        <span className="badge-green">✓ 균형</span>
                      ) : (
                        <span className="badge-red">✗ 불균형 (차이 {fmtKrw(totalD - totalC, { sign: true })})</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <button className="mt-2 text-sm text-brand-600 hover:underline" onClick={addLine}>+ 행 추가</button>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setOpen(false)}>취소</button>
              <button className="btn-primary" disabled={!balanced} onClick={submit}>등록</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
