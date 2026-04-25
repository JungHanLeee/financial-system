'use client';

import { usePathname } from 'next/navigation';

const TITLES = {
  '/': { title: '대시보드', sub: '세무파트 + SPC 회계 통합 현황' },
  '/tax': { title: '세무 현황', sub: '상장주식 세무조정 현황' },
  '/tax/holdings': { title: '보유 종목', sub: '증권사·펀드·회사별 보유종목 관리' },
  '/tax/transactions': { title: '매수/매도 거래', sub: '거래 입력 및 자동 세무 유보 처리' },
  '/tax/valuation': { title: '월말 평가', sub: '시가평가 → 평가손익 → 세무조정' },
  '/tax/adjustments': { title: '세무조정 내역', sub: '회사별 유보 잔액 및 추인' },
  '/tax/verification': { title: '검증 보고서', sub: '회계 vs 세무 잔액 자동 검증' },
  '/spc': { title: 'SPC 현황', sub: 'SPC별 자산·부채·손익 현황' },
  '/spc/coa': { title: '계정과목 (COA)', sub: 'Chart of Accounts 관리' },
  '/spc/journal': { title: '분개 입력', sub: '거래 분개 등록 및 검증' },
  '/spc/ledger': { title: '총계정원장', sub: '계정별 거래 내역' },
  '/spc/trial-balance': { title: '시산표', sub: '차변/대변 합계 검증' },
  '/spc/statements': { title: '재무제표', sub: '재무상태표 / 손익계산서 자동 생성' },
};

export default function Topbar() {
  const pathname = usePathname();
  const meta = TITLES[pathname] || { title: '', sub: '' };
  const today = new Date();
  const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-10">
      <div>
        <h1 className="text-lg font-bold text-slate-900">{meta.title}</h1>
        <p className="text-xs text-slate-500 mt-0.5">{meta.sub}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-500">{dateStr}</span>
        <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
          이정한
        </div>
      </div>
    </header>
  );
}
