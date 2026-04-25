// SPC 회계 비즈니스 로직
import { db } from './store';

export function listSpcs() {
  return db.spcs;
}

export function getSpc(id) {
  return db.spcs.find((s) => s.id === id);
}

export function getCoa(spcId) {
  return db.coa.filter((c) => c.spcId === spcId).sort((a, b) => a.code.localeCompare(b.code));
}

export function getJournals(spcId, opts = {}) {
  let rows = db.journals.filter((j) => j.spcId === spcId);
  if (opts.dateFrom) rows = rows.filter((j) => j.date >= opts.dateFrom);
  if (opts.dateTo) rows = rows.filter((j) => j.date <= opts.dateTo);
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.voucherNo.localeCompare(b.voucherNo));
}

/**
 * 분개 등록: 차변/대변 합계 검증 후 저장
 */
export function postJournal({ spcId, date, description, lines }) {
  const debitSum = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const creditSum = lines.reduce((s, l) => s + Number(l.credit || 0), 0);
  if (debitSum !== creditSum) {
    return { error: `차변/대변 불일치: D ${debitSum.toLocaleString()} ≠ C ${creditSum.toLocaleString()}` };
  }
  if (debitSum === 0) return { error: '금액이 0입니다.' };

  // 계정 검증
  for (const l of lines) {
    const acc = db.coa.find((c) => c.spcId === spcId && c.code === l.accountCode);
    if (!acc) return { error: `계정코드 ${l.accountCode} 없음` };
  }

  db.voucherSeq[spcId] = (db.voucherSeq[spcId] || 0) + 1;
  const voucherNo = `${spcId}-${String(db.voucherSeq[spcId]).padStart(5, '0')}`;
  const journal = {
    id: 'J' + db.journals.length,
    spcId,
    date,
    voucherNo,
    description,
    status: 'POSTED',
    lines: lines.map((l) => ({
      accountCode: l.accountCode,
      debit: Number(l.debit || 0),
      credit: Number(l.credit || 0),
      memo: l.memo || '',
    })),
  };
  db.journals.push(journal);
  return { journal };
}

/**
 * 총계정원장: 계정코드별 차/대변 시계열
 */
export function ledger(spcId, accountCode, opts = {}) {
  const acc = db.coa.find((c) => c.spcId === spcId && c.code === accountCode);
  if (!acc) return { error: '계정 없음' };
  const journals = getJournals(spcId, opts);
  const rows = [];
  let balance = 0;
  journals.forEach((j) => {
    j.lines.forEach((l) => {
      if (l.accountCode !== accountCode) return;
      // 잔액 = 정상잔액 방향에 따라
      const delta = acc.normal === 'D' ? l.debit - l.credit : l.credit - l.debit;
      balance += delta;
      rows.push({
        date: j.date,
        voucherNo: j.voucherNo,
        description: j.description,
        debit: l.debit,
        credit: l.credit,
        balance,
      });
    });
  });
  return { account: acc, rows, balance };
}

/**
 * 시산표: 모든 계정의 차변/대변 합계와 잔액
 */
export function trialBalance(spcId, opts = {}) {
  const journals = getJournals(spcId, opts);
  const accs = getCoa(spcId);
  const sums = {};
  accs.forEach((a) => (sums[a.code] = { debit: 0, credit: 0 }));
  journals.forEach((j) => {
    j.lines.forEach((l) => {
      if (!sums[l.accountCode]) sums[l.accountCode] = { debit: 0, credit: 0 };
      sums[l.accountCode].debit += l.debit;
      sums[l.accountCode].credit += l.credit;
    });
  });
  const rows = accs.map((a) => {
    const s = sums[a.code];
    const bal = a.normal === 'D' ? s.debit - s.credit : s.credit - s.debit;
    const debitBal = a.normal === 'D' ? Math.max(bal, 0) : Math.max(-bal, 0);
    const creditBal = a.normal === 'C' ? Math.max(bal, 0) : Math.max(-bal, 0);
    return {
      code: a.code, name: a.name, category: a.category, subcategory: a.subcategory,
      normal: a.normal,
      debitSum: s.debit, creditSum: s.credit,
      debitBal, creditBal, balance: bal,
    };
  });
  const totals = {
    debitSum: rows.reduce((s, r) => s + r.debitSum, 0),
    creditSum: rows.reduce((s, r) => s + r.creditSum, 0),
    debitBal: rows.reduce((s, r) => s + r.debitBal, 0),
    creditBal: rows.reduce((s, r) => s + r.creditBal, 0),
  };
  return { rows: rows.filter((r) => r.debitSum !== 0 || r.creditSum !== 0), totals };
}

/**
 * 재무상태표 + 손익계산서 자동 생성
 */
export function statements(spcId, opts = {}) {
  const tb = trialBalance(spcId, opts);
  const groupBy = (cat) => tb.rows.filter((r) => r.category === cat);

  const assets = groupBy('ASSET').map((r) => ({ ...r, amount: r.balance }));
  const liabilities = groupBy('LIABILITY').map((r) => ({ ...r, amount: r.balance }));
  const equity = groupBy('EQUITY').map((r) => ({ ...r, amount: r.balance }));
  const revenues = groupBy('REVENUE').map((r) => ({ ...r, amount: r.balance }));
  const expenses = groupBy('EXPENSE').map((r) => ({ ...r, amount: r.balance }));

  const totalAssets = assets.reduce((s, r) => s + r.amount, 0);
  const totalLiabilities = liabilities.reduce((s, r) => s + r.amount, 0);
  const totalEquity = equity.reduce((s, r) => s + r.amount, 0);
  const totalRevenue = revenues.reduce((s, r) => s + r.amount, 0);
  const totalExpense = expenses.reduce((s, r) => s + r.amount, 0);
  const netIncome = totalRevenue - totalExpense;

  // 검증: 자산 = 부채 + 자본 + 당기순이익
  const balanceCheck = totalAssets - (totalLiabilities + totalEquity + netIncome);

  return {
    bs: {
      assets, liabilities, equity,
      totals: { assets: totalAssets, liabilities: totalLiabilities, equity: totalEquity, equityWithNI: totalEquity + netIncome },
    },
    is: {
      revenues, expenses,
      totals: { revenue: totalRevenue, expense: totalExpense, netIncome },
    },
    balanceCheck,
  };
}

export function spcSummary(spcId) {
  const st = statements(spcId);
  const tb = trialBalance(spcId);
  return {
    totalAssets: st.bs.totals.assets,
    totalLiabilities: st.bs.totals.liabilities,
    totalEquity: st.bs.totals.equity + st.is.totals.netIncome,
    netIncome: st.is.totals.netIncome,
    journalCount: db.journals.filter((j) => j.spcId === spcId).length,
    accountCount: tb.rows.length,
    balanceCheck: st.balanceCheck,
  };
}
