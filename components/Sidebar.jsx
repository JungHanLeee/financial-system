'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  {
    section: '개요',
    items: [{ href: '/', label: '대시보드', icon: '🏠' }],
  },
  {
    section: '세무파트',
    items: [
      { href: '/tax', label: '세무 현황', icon: '📊' },
      { href: '/tax/holdings', label: '보유 종목', icon: '📈' },
      { href: '/tax/transactions', label: '매수/매도 거래', icon: '💱' },
      { href: '/tax/valuation', label: '평가 (월말)', icon: '🧮' },
      { href: '/tax/adjustments', label: '세무조정/유보', icon: '📑' },
      { href: '/tax/verification', label: '검증 보고서', icon: '✅' },
    ],
  },
  {
    section: 'SPC 회계 및 재무제표',
    items: [
      { href: '/spc', label: 'SPC 현황', icon: '🏢' },
      { href: '/spc/coa', label: '계정과목 (COA)', icon: '🗂️' },
      { href: '/spc/journal', label: '분개 입력', icon: '✏️' },
      { href: '/spc/ledger', label: '총계정원장', icon: '📚' },
      { href: '/spc/trial-balance', label: '시산표', icon: '⚖️' },
      { href: '/spc/statements', label: '재무제표 (BS/IS)', icon: '📄' },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 bg-white flex flex-col">
      <div className="px-5 py-5 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-600 to-brand-700 text-white flex items-center justify-center font-bold">
            F
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 leading-tight">금융시스템</div>
            <div className="text-[11px] text-slate-500">Tax & SPC Platform</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {NAV.map((group) => (
          <div key={group.section}>
            <div className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {group.section}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                        active
                          ? 'bg-brand-50 text-brand-600 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-base">{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="px-4 py-3 text-[10px] text-slate-400 border-t border-slate-200">
        v0.1.0 · prototype
      </div>
    </aside>
  );
}
