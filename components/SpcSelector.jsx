'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function SpcSelector({ onChange }) {
  const router = useRouter();
  const pathname = usePathname();
  const [spcs, setSpcs] = useState([]);
  const [current, setCurrent] = useState('');

  // Read query param via URLSearchParams to avoid Suspense boundary
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    setCurrent(params.get('spc') || '');
  }, []);

  useEffect(() => {
    fetch('/api/spc/spcs').then((r) => r.json()).then((d) => {
      setSpcs(d.spcs);
      if (!current && d.spcs[0]) {
        const next = d.spcs[0].id;
        setCurrent(next);
        router.replace(`${pathname}?spc=${next}`);
        onChange?.(next);
      } else if (current) {
        onChange?.(current);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current ? 'has' : 'none']);

  const handle = (e) => {
    const next = e.target.value;
    setCurrent(next);
    router.replace(`${pathname}?spc=${next}`);
    onChange?.(next);
  };

  return (
    <div className="card p-4 flex items-center gap-3">
      <label className="text-sm font-medium text-slate-600">SPC 선택:</label>
      <select className="input max-w-xs" value={current} onChange={handle}>
        {spcs.map((s) => (
          <option key={s.id} value={s.id}>
            [{s.code}] {s.name}
          </option>
        ))}
      </select>
      {spcs.find((s) => s.id === current) && (
        <span className="text-xs text-slate-500">
          {spcs.find((s) => s.id === current).type} · 통화 {spcs.find((s) => s.id === current).currency}
        </span>
      )}
    </div>
  );
}
