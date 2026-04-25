// 세무 계산 비즈니스 로직
import { db } from './store';

/**
 * 신규 매수 거래를 처리하여 보유종목의 평균단가를 갱신한다.
 *  - 회계상: 시가평가 → 평가손익 OCI/PL 인식 (별도 처리)
 *  - 세무상: 취득원가 유지 (avgCost = 가중평균)
 */
export function applyBuy(tx) {
  const idx = db.holdings.findIndex(
    (h) => h.companyId === tx.companyId && h.fundId === tx.fundId &&
           h.brokerId === tx.brokerId && h.ticker === tx.ticker,
  );
  if (idx >= 0) {
    const h = db.holdings[idx];
    const newQty = h.qty + tx.qty;
    const newCost = (h.qty * h.avgCost + tx.qty * tx.price) / newQty;
    h.qty = newQty;
    h.avgCost = Math.round(newCost);
    h.taxBookValue = h.avgCost * newQty;
  } else {
    db.holdings.push({
      id: 'H' + String(db.holdings.length + 1).padStart(4, '0'),
      companyId: tx.companyId,
      fundId: tx.fundId,
      brokerId: tx.brokerId,
      ticker: tx.ticker,
      name: tx.name,
      qty: tx.qty,
      avgCost: tx.price,
      taxBookValue: tx.price * tx.qty,
      marketPrice: tx.price,
      lastValuationDate: tx.date,
    });
  }
}

/**
 * 매도 거래 처리 → 처분손익 자동 계산 + 유보 추인
 *  - 회계 처분손익 = (매도가 - 회계장부가) × 수량 (회계장부가 = 시가평가 후 잔액)
 *  - 세무 처분손익 = (매도가 - 세무장부가) × 수량 (세무장부가 = 취득원가)
 *  - 유보 추인 = 회계 - 세무 차이의 환입
 */
export function applySell(tx) {
  const idx = db.holdings.findIndex(
    (h) => h.companyId === tx.companyId && h.fundId === tx.fundId &&
           h.brokerId === tx.brokerId && h.ticker === tx.ticker,
  );
  if (idx < 0) return { error: '보유 잔량 없음' };
  const h = db.holdings[idx];
  if (h.qty < tx.qty) return { error: '매도 수량이 보유 수량 초과' };

  // 회계: 직전 평가 시 marketPrice 기준
  const accBookPerUnit = h.marketPrice;
  const taxBookPerUnit = h.avgCost;

  const accountingPnL = (tx.price - accBookPerUnit) * tx.qty - tx.fee - tx.tax;
  const taxPnL = (tx.price - taxBookPerUnit) * tx.qty - tx.fee - tx.tax;
  const reservation = accountingPnL - taxPnL; // 추인할 유보

  // 보유 차감 (세무장부가는 평균원가 유지)
  h.qty -= tx.qty;
  h.taxBookValue = h.avgCost * h.qty;

  if (reservation !== 0) {
    db.reservations.push({
      id: 'R-' + tx.date.replaceAll('-', '') + '-' + tx.ticker + '-SELL',
      date: tx.date,
      companyId: tx.companyId,
      ticker: tx.ticker,
      name: tx.name,
      type: reservation > 0 ? 'REVERSE' : 'ADD',
      amount: Math.abs(reservation),
      memo: `${tx.name} 매도 처분에 따른 유보 ${reservation > 0 ? '추인(환입)' : '추가'}`,
    });
  }

  return { accountingPnL, taxPnL, reservation };
}

/**
 * 회사별 유보 잔액 집계
 */
export function reservationByCompany() {
  const map = {};
  db.reservations.forEach((r) => {
    const k = r.companyId;
    if (!map[k]) map[k] = { add: 0, reverse: 0, net: 0 };
    if (r.type === 'ADD') map[k].add += r.amount;
    else map[k].reverse += r.amount;
  });
  Object.keys(map).forEach((k) => {
    map[k].net = map[k].add - map[k].reverse;
  });
  return map;
}

/**
 * 검증: 회계 vs 세무 잔액 정합성
 *  - 보유종목별: (시가평가 잔액 - 취득원가 잔액) === 누적 유보(ADD-REVERSE)
 */
export function verifyConsistency() {
  const ledger = {};
  db.reservations.forEach((r) => {
    const k = `${r.companyId}#${r.ticker}`;
    if (!ledger[k]) ledger[k] = 0;
    ledger[k] += r.type === 'ADD' ? r.amount : -r.amount;
  });

  const rows = db.holdings.map((h) => {
    const accBook = h.marketPrice * h.qty; // 회계 잔액 (시가평가 후)
    const taxBook = h.avgCost * h.qty;     // 세무 잔액 (원가)
    const expectedReservation = accBook - taxBook;
    const actualReservation = ledger[`${h.companyId}#${h.ticker}`] || 0;
    const diff = expectedReservation - actualReservation;
    return {
      companyId: h.companyId,
      fundId: h.fundId,
      ticker: h.ticker,
      name: h.name,
      qty: h.qty,
      accBook,
      taxBook,
      expectedReservation,
      actualReservation,
      diff,
      status: Math.abs(diff) < 1 ? 'OK' : 'MISMATCH',
    };
  });
  const total = {
    accBook: rows.reduce((s, r) => s + r.accBook, 0),
    taxBook: rows.reduce((s, r) => s + r.taxBook, 0),
    expected: rows.reduce((s, r) => s + r.expectedReservation, 0),
    actual: rows.reduce((s, r) => s + r.actualReservation, 0),
  };
  return { rows, total };
}

export function lookupCompany(id) {
  return db.companies.find((c) => c.id === id);
}
export function lookupFund(id) {
  return db.funds.find((f) => f.id === id);
}
export function lookupBroker(id) {
  return db.brokers.find((b) => b.id === id);
}
