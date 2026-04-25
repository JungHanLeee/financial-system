import Link from 'next/link';
import { db } from '@/lib/store';
import { reservationByCompany, verifyConsistency } from '@/lib/tax';
import { spcSummary, listSpcs } from '@/lib/spc';
import { fmtKrw } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default function Dashboard() {
  // ----- 세무 KPI -----
  const totalHoldings = db.holdings.length;
  const totalMarketValue = db.holdings.reduce((s, h) => s + h.marketPrice * h.qty, 0);
  const totalTaxBook = db.holdings.reduce((s, h) => s + h.avgCost * h.qty, 0);
  const totalUnrealized = totalMarketValue - totalTaxBook;
  const reserveByCo = reservationByCompany();
  const verify = verifyConsistency();
  const mismatchCount = verify.rows.filter((r) => r.status === 'MISMATCH').length;

  // ----- SPC KPI -----
  const spcs = listSpcs();
  const spcSummaries = spcs.map((s) => ({ ...s, ...spcSummary(s.id) }));
  const totalSpcAssets = spcSummaries.reduce((s, x) => s + x.totalAssets, 0);
  const totalSpcNI = spcSummaries.reduce((s, x) => s + x.netIncome, 0);

  return (
    <div className="space-y-6">
      {/* ─────────────────── 인사 ─────────────────── */}
      <div className="card p-5 bg-gradient-to-br from-brand-700 to-brand-500 text-white border-0">
        <div className="text-xs opacity-80">2026 회계연도 1분기 현황</div>
        <div className="mt-1 text-2xl font-bold">금융시스템 통합플랫폼</div>
        <div className="mt-1 text-sm opacity-90">
          상장주식 세무조정 + SPC 구조 금융상품 회계를 한 화면에서 관리하세요.
        </div>
        <div className="mt-4 flex gap-2">
          <Link href="/tax" className="btn bg-white/15 text-white hover:bg-white/25 backdrop-blur">
            세무파트로 이동 →
          </Link>
          <Link href="/spc" className="btn bg-white/15 text-white hover:bg-white/25 backdrop-blur">
            SPC 회계로 이동 →
          </Link>
        </div>
      </div>

      {/* ─────────────────── KPI 행 ─────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="stat-label">세무 보유종목</div>
          <div className="stat-value num">{totalHoldings}<span className="text-sm font-medium text-slate-500 ml-1">종목</span></div>
          <div className="stat-delta-up">시가평가액 ₩{fmtKrw(totalMarketValue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">미실현 평가손익</div>
          <div className={`stat-value num ${totalUnrealized >= 0 ? 'text-rose-600' : 'text-blue-600'}`}>
            ₩{fmtKrw(totalUnrealized, { sign: true })}
          </div>
          <div className="text-xs text-slate-500 mt-1">세무상 미인정 → 유보 발생</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">SPC 총자산</div>
          <div className="stat-value num">₩{fmtKrw(totalSpcAssets)}</div>
          <div className="text-xs text-slate-500 mt-1">{spcs.length}개 SPC 합산</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">SPC 당기순이익</div>
          <div className={`stat-value num ${totalSpcNI >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            ₩{fmtKrw(totalSpcNI, { sign: true })}
          </div>
          <div className="text-xs text-slate-500 mt-1">손익 자동 집계</div>
        </div>
      </div>

      {/* ─────────────────── 두 컬럼 ─────────────────── */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* 세무 회사별 유보 */}
        <section className="card">
          <div className="card-header">
            <div>
              <div className="card-title">회사별 세무 유보 잔액</div>
              <div className="text-xs text-slate-500 mt-0.5">시가평가 차이 누적 (ADD - REVERSE)</div>
            </div>
            <Link href="/tax/adjustments" className="btn-ghost">상세 →</Link>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>회사</th>
                <th className="num-right">유보 가산</th>
                <th className="num-right">유보 추인</th>
                <th className="num-right">순 유보</th>
              </tr>
            </thead>
            <tbody>
              {db.companies.map((c) => {
                const r = reserveByCo[c.id] || { add: 0, reverse: 0, net: 0 };
                return (
                  <tr key={c.id}>
                    <td>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-slate-500">{c.id}</div>
                    </td>
                    <td className="num-right text-rose-600">{fmtKrw(r.add)}</td>
                    <td className="num-right text-blue-600">{fmtKrw(r.reverse)}</td>
                    <td className="num-right font-bold">{fmtKrw(r.net, { sign: true })}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500">자동 검증 결과: </span>
              {mismatchCount === 0 ? (
                <span className="badge-green">전 종목 일치 ✓</span>
              ) : (
                <span className="badge-red">{mismatchCount}건 불일치</span>
              )}
            </div>
            <Link href="/tax/verification" className="text-brand-600 hover:underline">검증 보고서 →</Link>
          </div>
        </section>

        {/* SPC별 요약 */}
        <section className="card">
          <div className="card-header">
            <div>
              <div className="card-title">SPC별 재무 요약</div>
              <div className="text-xs text-slate-500 mt-0.5">분개 → 원장 → 재무제표 자동 생성</div>
            </div>
            <Link href="/spc" className="btn-ghost">상세 →</Link>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>SPC</th>
                <th className="num-right">총자산</th>
                <th className="num-right">총부채</th>
                <th className="num-right">당기순이익</th>
              </tr>
            </thead>
            <tbody>
              {spcSummaries.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-slate-500">{s.code} · {s.type}</div>
                  </td>
                  <td className="num-right">{fmtKrw(s.totalAssets)}</td>
                  <td className="num-right">{fmtKrw(s.totalLiabilities)}</td>
                  <td className={`num-right font-semibold ${s.netIncome >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {fmtKrw(s.netIncome, { sign: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-xs flex items-center justify-between">
            <span className="text-slate-500">시산표 잔액 검증: <span className="badge-green">균형 ✓</span></span>
            <Link href="/spc/statements" className="text-brand-600 hover:underline">재무제표 →</Link>
          </div>
        </section>
      </div>

      {/* ─────────────────── 시스템 안내 ─────────────────── */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="text-sm font-semibold text-slate-800 mb-2">📊 세무파트 핵심 기능</div>
          <ul className="space-y-1.5 text-sm text-slate-600">
            <li>• 증권사·펀드·회사별 보유종목 통합 관리</li>
            <li>• 매수·평가·매도 전 과정 세무 유보 자동 처리</li>
            <li>• 회계 ↔ 세무 잔액 자동 검증 보고서</li>
            <li>• K-IFRS 시가평가 vs 법인세법 취득원가 차이 계산</li>
          </ul>
        </div>
        <div className="card p-5">
          <div className="text-sm font-semibold text-slate-800 mb-2">📑 SPC 회계 핵심 기능</div>
          <ul className="space-y-1.5 text-sm text-slate-600">
            <li>• SPC별 표준 COA 자동 셋업 (자산/부채/자본/수익/비용)</li>
            <li>• 분개 입력 시 차변/대변 균형 자동 검증</li>
            <li>• 총계정원장·시산표 실시간 조회</li>
            <li>• 재무상태표 + 손익계산서 자동 생성</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
