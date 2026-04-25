import { db } from '@/lib/store';
import { reservationByCompany } from '@/lib/tax';
import { fmtKrw } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default function AdjustmentsPage({ searchParams }) {
  const filterCompany = searchParams?.company || '';
  const reservations = filterCompany
    ? db.reservations.filter((r) => r.companyId === filterCompany)
    : db.reservations;

  const summary = reservationByCompany();
  const totals = reservations.reduce(
    (s, r) => {
      if (r.type === 'ADD') s.add += r.amount;
      else s.reverse += r.amount;
      return s;
    },
    { add: 0, reverse: 0 },
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="stat-label">유보 가산 합계</div>
          <div className="stat-value text-rose-600 num">₩{fmtKrw(totals.add)}</div>
          <div className="text-xs text-slate-500 mt-1">시가평가이익 인정 차이</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">유보 추인 합계</div>
          <div className="stat-value text-blue-600 num">₩{fmtKrw(totals.reverse)}</div>
          <div className="text-xs text-slate-500 mt-1">매도 또는 평가이익 환원</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">순 유보 잔액</div>
          <div className="stat-value num">₩{fmtKrw(totals.add - totals.reverse, { sign: true })}</div>
          <div className="text-xs text-slate-500 mt-1">법인세 신고 시 반영</div>
        </div>
      </div>

      {/* 회사별 합계 */}
      <section className="card">
        <div className="card-header">
          <div className="card-title">회사별 유보 잔액</div>
          <div className="text-xs text-slate-500">법인세 신고서식 별표 대응</div>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>회사</th>
              <th className="num-right">유보 가산 누계</th>
              <th className="num-right">유보 추인 누계</th>
              <th className="num-right">순 유보</th>
              <th className="num-right">예상 법인세 효과</th>
            </tr>
          </thead>
          <tbody>
            {db.companies.map((co) => {
              const r = summary[co.id] || { add: 0, reverse: 0, net: 0 };
              const taxEffect = r.net * (co.taxRate / 100);
              return (
                <tr key={co.id}>
                  <td>
                    <div className="font-medium">{co.name}</div>
                    <div className="text-xs text-slate-500">법인세율 {co.taxRate}%</div>
                  </td>
                  <td className="num-right text-rose-600">{fmtKrw(r.add)}</td>
                  <td className="num-right text-blue-600">{fmtKrw(r.reverse)}</td>
                  <td className="num-right font-bold">{fmtKrw(r.net, { sign: true })}</td>
                  <td className={`num-right ${taxEffect >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                    {fmtKrw(taxEffect, { sign: true })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* 유보 원장 */}
      <section className="card">
        <div className="card-header">
          <div className="card-title">유보 원장 ({reservations.length}건)</div>
          <div className="text-xs text-slate-500">평가/매도 이벤트 발생 시 자동 기록</div>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>발생일</th>
                <th>회사</th>
                <th>종목</th>
                <th>구분</th>
                <th className="num-right">금액</th>
                <th>적요</th>
              </tr>
            </thead>
            <tbody>
              {reservations.slice().reverse().map((r) => {
                const co = db.companies.find((c) => c.id === r.companyId);
                return (
                  <tr key={r.id}>
                    <td className="num">{r.date}</td>
                    <td>{co?.name}</td>
                    <td>
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.ticker}</div>
                    </td>
                    <td>
                      <span className={r.type === 'ADD' ? 'badge-red' : 'badge-blue'}>
                        {r.type === 'ADD' ? '유보 가산' : '유보 추인'}
                      </span>
                    </td>
                    <td className={`num-right font-semibold ${r.type === 'ADD' ? 'text-rose-600' : 'text-blue-600'}`}>
                      {r.type === 'ADD' ? '+' : '-'}{fmtKrw(r.amount)}
                    </td>
                    <td className="text-xs text-slate-600">{r.memo}</td>
                  </tr>
                );
              })}
              {reservations.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8 text-slate-400">유보 내역 없음</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
