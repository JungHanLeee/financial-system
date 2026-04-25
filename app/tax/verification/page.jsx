import { verifyConsistency } from '@/lib/tax';
import { db } from '@/lib/store';
import { fmtKrw } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default function VerificationPage() {
  const v = verifyConsistency();
  const okCount = v.rows.filter((r) => r.status === 'OK').length;
  const ngCount = v.rows.filter((r) => r.status === 'MISMATCH').length;

  return (
    <div className="space-y-4">
      <div className={`card p-5 ${ngCount === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl ${
            ngCount === 0 ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
          }`}>
            {ngCount === 0 ? '✓' : '!'}
          </div>
          <div>
            <div className={`text-lg font-bold ${ngCount === 0 ? 'text-emerald-900' : 'text-rose-900'}`}>
              {ngCount === 0 ? '전 종목 회계 ↔ 세무 잔액 일치' : `${ngCount}건 불일치 발견`}
            </div>
            <div className="text-sm text-slate-700 mt-0.5">
              검증 종목 {v.rows.length}건 · 정상 {okCount}건 · 불일치 {ngCount}건 · 시각 {new Date().toLocaleString('ko-KR')}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="stat-label">회계 잔액 합계</div>
          <div className="stat-value num">₩{fmtKrw(v.total.accBook)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">세무 잔액 합계</div>
          <div className="stat-value num">₩{fmtKrw(v.total.taxBook)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">기대 유보 (회계-세무)</div>
          <div className="stat-value num">₩{fmtKrw(v.total.expected, { sign: true })}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">실제 유보 잔액</div>
          <div className="stat-value num">₩{fmtKrw(v.total.actual, { sign: true })}</div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div className="card-title">검증 상세 결과</div>
          <div className="text-xs text-slate-500">계산식: (현재가 × 수량) - (취득원가 × 수량) = 누적 유보</div>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>회사</th>
                <th>종목</th>
                <th className="num-right">수량</th>
                <th className="num-right">회계 잔액</th>
                <th className="num-right">세무 잔액</th>
                <th className="num-right">기대 유보</th>
                <th className="num-right">실제 유보</th>
                <th className="num-right">차이</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {v.rows.map((r, i) => {
                const co = db.companies.find((c) => c.id === r.companyId);
                return (
                  <tr key={i} className={r.status === 'MISMATCH' ? 'bg-rose-50' : ''}>
                    <td className="text-xs">{co?.name}</td>
                    <td>
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.ticker}</div>
                    </td>
                    <td className="num-right">{r.qty.toLocaleString()}</td>
                    <td className="num-right">{fmtKrw(r.accBook)}</td>
                    <td className="num-right">{fmtKrw(r.taxBook)}</td>
                    <td className="num-right">{fmtKrw(r.expectedReservation, { sign: true })}</td>
                    <td className="num-right">{fmtKrw(r.actualReservation, { sign: true })}</td>
                    <td className={`num-right font-semibold ${Math.abs(r.diff) < 1 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {fmtKrw(r.diff, { sign: true })}
                    </td>
                    <td>
                      {r.status === 'OK' ? (
                        <span className="badge-green">✓ OK</span>
                      ) : (
                        <span className="badge-red">✗ 불일치</span>
                      )}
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
