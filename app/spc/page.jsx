import Link from 'next/link';
import { listSpcs, spcSummary } from '@/lib/spc';
import { fmtKrw, fmtPct } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default function SpcOverview() {
  const spcs = listSpcs().map((s) => ({ ...s, ...spcSummary(s.id) }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="stat-label">관리 SPC 수</div>
          <div className="stat-value num">{spcs.length}<span className="text-sm font-medium text-slate-500 ml-1">개</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-label">총자산 합계</div>
          <div className="stat-value num">₩{fmtKrw(spcs.reduce((s, x) => s + x.totalAssets, 0))}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">당기순이익 합계</div>
          <div className="stat-value num text-emerald-600">
            ₩{fmtKrw(spcs.reduce((s, x) => s + x.netIncome, 0), { sign: true })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {spcs.map((s) => {
          const debt = s.totalAssets ? (s.totalLiabilities / s.totalAssets) * 100 : 0;
          return (
            <div key={s.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-900">{s.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{s.code} · {s.type}</div>
                  <div className="text-xs text-slate-500">개시일 {s.startDate} · {s.currency}</div>
                </div>
                <span className="badge-blue">{s.journalCount}개 분개</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-slate-500">총자산</div>
                  <div className="font-bold num">₩{fmtKrw(s.totalAssets)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">총부채</div>
                  <div className="font-bold num">₩{fmtKrw(s.totalLiabilities)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">자본 (당기순이익 포함)</div>
                  <div className="font-bold num">₩{fmtKrw(s.totalEquity)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">당기순이익</div>
                  <div className={`font-bold num ${s.netIncome >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    ₩{fmtKrw(s.netIncome, { sign: true })}
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500">부채비율</span>
                  <span className="font-medium">{fmtPct(debt)}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded overflow-hidden">
                  <div className={`h-full ${debt > 80 ? 'bg-rose-500' : debt > 60 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(debt, 100)}%` }} />
                </div>
              </div>
              <div className="mt-4 flex gap-2 text-xs">
                <Link href={`/spc/journal?spc=${s.id}`} className="btn-ghost">분개</Link>
                <Link href={`/spc/ledger?spc=${s.id}`} className="btn-ghost">원장</Link>
                <Link href={`/spc/trial-balance?spc=${s.id}`} className="btn-ghost">시산표</Link>
                <Link href={`/spc/statements?spc=${s.id}`} className="btn-primary ml-auto">재무제표 →</Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
