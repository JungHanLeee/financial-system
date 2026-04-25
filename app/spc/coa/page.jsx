'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import SpcSelector from '@/components/SpcSelector';

const CATEGORY_LABEL = {
  ASSET: { ko: '자산', cls: 'badge-blue' },
  LIABILITY: { ko: '부채', cls: 'badge-red' },
  EQUITY: { ko: '자본', cls: 'badge-amber' },
  REVENUE: { ko: '수익', cls: 'badge-green' },
  EXPENSE: { ko: '비용', cls: 'badge-gray' },
};

export default function CoaPage() {
  const [spcId, setSpcId] = useState('');
  const [coa, setCoa] = useState([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (!spcId) return;
    fetch(`/api/spc/coa?spc=${spcId}`).then((r) => r.json()).then((d) => setCoa(d.coa));
  }, [spcId]);

  const filtered = filter ? coa.filter((c) => c.category === filter) : coa;
  const counts = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'].map((cat) => ({
    cat, count: coa.filter((c) => c.category === cat).length,
  }));

  return (
    <div className="space-y-4">
      <SpcSelector onChange={setSpcId} />

      <div className="grid grid-cols-5 gap-3">
        {counts.map((c) => (
          <button
            key={c.cat}
            onClick={() => setFilter(filter === c.cat ? '' : c.cat)}
            className={`stat-card text-left transition-all ${filter === c.cat ? 'ring-2 ring-brand-500' : 'hover:bg-slate-50'}`}
          >
            <div className="stat-label">{CATEGORY_LABEL[c.cat].ko}</div>
            <div className="stat-value num">{c.count}</div>
          </button>
        ))}
      </div>

      <section className="card">
        <div className="card-header">
          <div className="card-title">계정과목 ({filtered.length}건)</div>
          {filter && <button className="btn-ghost text-xs" onClick={() => setFilter('')}>필터 해제</button>}
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>계정코드</th>
              <th>계정명</th>
              <th>대분류</th>
              <th>중분류</th>
              <th>정상잔액</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="font-mono text-sm">{c.code}</td>
                <td className="font-medium">{c.name}</td>
                <td><span className={CATEGORY_LABEL[c.category].cls}>{CATEGORY_LABEL[c.category].ko}</span></td>
                <td className="text-xs text-slate-600">{c.subcategory}</td>
                <td>
                  <span className={`text-xs font-mono ${c.normal === 'D' ? 'text-blue-600' : 'text-rose-600'}`}>
                    {c.normal === 'D' ? '차변(Debit)' : '대변(Credit)'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
