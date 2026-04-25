import './globals.css';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

export const metadata = {
  title: '금융시스템 통합플랫폼 | 세무파트 + SPC 회계',
  description: '상장주식 세무조정 + SPC 회계 및 재무제표 통합관리 시스템',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <div className="min-h-screen flex">
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <Topbar />
            <main className="flex-1 p-6 max-w-[1600px] w-full mx-auto">
              {children}
            </main>
            <footer className="px-6 py-4 text-xs text-slate-500 border-t border-slate-200 bg-white">
              © 2026 Financial System Prototype · 세무파트 & SPC 회계 모듈 · 바이브코딩 데모
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
