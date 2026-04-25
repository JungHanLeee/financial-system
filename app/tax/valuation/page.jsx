import { db } from '@/lib/store';
import { fmtKrw } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default function ValuationPage() {
  const valuations = db.valuations;
  const totals = valuations.reduce(
    (s, v) => ({
      mv: s.mv + v.marketValue,
      acc: s.acc + v.accBookValue,
      tax: s.tax + v.taxBookValue,
      acePnL: s.acePnL + v.evalPnLAcc,
      taxPnL: s.taxPnL + v.evalPnLTax,
      delta: s.delta + v.reservationDelta,
    }),
    { mv: 0, acc: 0, tax: 0, acePnL: 0, taxPnL: 0, delta: 0 },
  );

  const valuationDate = valuations[0]?.date || '-';

  return (
    <div className="space-y-4">
      <div className="card p-4 bg-amber-50 border-amber-200">
        <div className="text-sm font-semibold text-amber-900">📅 평가 기준일: {valuationDate}</div>
        <div className="text-xs text-amber-800 mt-1">
          K-IFRS: FVPL 분류 기준 시가평가 → 평가손익 인식 (당기손익) ·
          법인세법: 미실현평가손익 비인정 → 회계와의 차이는 <b>유보(Reservation)</b>로 자동 계상
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="stat-label">시가평가액 (회계)</div>
          <div className="stat-value num">₩{fmtKrw(totals.mv)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">취득원가 (세무)</div>
          <div className="stat-value num">₩{fmtKrw(totals.tax)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">회계 평가손익</div>
          <div className={`stat-value num ${totals.acePnL >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
            ₩{fmtKrw(totals.acePnL, { sign: true })}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">자동 유보 계상액</div>
          <div className="stat-value num text-amber-600">₩{fmtKrw(totals.delta, { sign: true })}</div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div className="card-title">종목별 평가 결과</div>
          <button className="btn-ghost">📤 엑셀 다운로드</button>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>회사</th>
                <th>종목</th>
                <th className="num-right">수량</th>
                <th className="num-right">시가</th>
                <th className="num-right">시가평가액 (회계)</th>
                <th className="num-right">취득원가 (세무)</th>
                <th className="num-right">평가손익(회계)</th>
                <th className="num-right">평가손익(세무)</th>
                <th className="num-right">유보 변동</th>
                <th>회계처리</th>
              </tr>
            </thead>
            <tbody>
              {valuations.map((v) => {
                const company = db.companies.find((c) => c.id === v.companyId);
                return (
                  <tr key={v.id}>
                    <td className="text-xs">{company?.name}</td>
                    <td>
                      <div className="font-medium">{v.name}</div>
                      <div className="text-xs text-slate-500">{v.ticker}</div>
                    </td>
                    <td className="num-right">{v.qty.toLocaleString()}</td>
                    <td className="num-right">₩{fmtKrw(v.marketPrice)}</td>
                    <td className="num-right font-medium">{fmtKrw(v.marketValue)}</td>
                    <td className="num-right">{fmtKrw(v.taxBookValue)}</td>
                    <td className={`num-right ${v.evalPnLAcc >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                      {fmtKrw(v.evalPnLAcc, { sign: true })}
                    </td>
                    <td className="num-right text-slate-400">0</td>
                    <td className={`num-right font-semibold ${v.reservationDelta >= 0 ? 'text-amber-600' : 'text-violet-600'}`}>
                      {fmtKrw(v.reservationDelta, { sign: true })}
                    </td>
                    <td>
                      <span className="badge-green text-[10px]">자동분개 완료</span>
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-slate-50 font-bold">
                <td colSpan={4}>합계</td>
                <td className="num-right">{fmtKrw(totals.mv)}</td>
                <td className="num-right">{fmtKrw(totals.tax)}</td>
                <td className={`num-right ${totals.acePnL >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>{fmtKrw(totals.acePnL, { sign: true })}</td>
                <td className="num-right">0</td>
                <td className="num-right text-amber-600">{fmtKrw(totals.delta, { sign: true })}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="card-header"><div className="card-title">📘 자동 생성된 세무조정 분개 예시 (대표 종목)</div></div>
        <div className="p-5 grid md:grid-cols-2 gap-4 text-sm">
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <div className="font-semibold text-slate-800 mb-2">회계 (K-IFRS)</div>
            <div className="font-mono text-xs">
              (차) FVPL금융자산 평가손익 ··· XXX<br />
              　　(대) FVPL금융자산 ········· XXX
            </div>
            <div className="mt-2 text-xs text-slate-500">시가 ↔ 직전 평가가 차액 인식</div>
          </div>
          <div className="border border-amber-200 rounded-lg p-4 bg-amber-50">
            <div className="font-semibold text-amber-900 mb-2">세무 (법인세법)</div>
            <div className="font-mono text-xs">
              [익금산입] 평가이익 ··· XXX (유보)<br />
              　or<br />
              [손금불산입] 평가손실 ··· XXX (△유보)
            </div>
            <div className="mt-2 text-xs text-amber-700">미실현평가손익 비인정 → 유보 처리</div>
          </div>
        </div>
      </section>
    </div>
  );
}
