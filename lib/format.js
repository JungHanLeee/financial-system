// 공통 포맷 유틸
export const fmtKrw = (n, opts = {}) => {
  if (n === null || n === undefined || isNaN(n)) return '-';
  const v = Number(n);
  const sign = opts.sign && v > 0 ? '+' : '';
  return sign + v.toLocaleString('ko-KR', { maximumFractionDigits: 0 });
};

export const fmtPct = (n, digits = 2) => {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return Number(n).toFixed(digits) + '%';
};

export const fmtDate = (d) => {
  if (!d) return '-';
  const dt = typeof d === 'string' ? new Date(d) : d;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

export const colorByPnL = (n) => {
  if (n > 0) return 'text-rose-600';
  if (n < 0) return 'text-blue-600';
  return 'text-slate-700';
};
