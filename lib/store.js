// 인메모리 데이터 스토어 (프로토타입용)
// 실제 환경에서는 PostgreSQL/Oracle 등으로 대체

let _seeded = false;

const db = {
  // ====== 세무파트 ======
  companies: [
    { id: 'C001', name: '한화생명보험', taxRate: 22.0 },
    { id: 'C002', name: '한화손해보험', taxRate: 22.0 },
  ],
  brokers: [
    { id: 'B001', name: '한국투자증권' },
    { id: 'B002', name: '미래에셋증권' },
    { id: 'B003', name: 'NH투자증권' },
  ],
  funds: [
    { id: 'F001', name: '일반계정', companyId: 'C001' },
    { id: 'F002', name: '특별계정-A', companyId: 'C001' },
    { id: 'F003', name: '일반계정', companyId: 'C002' },
  ],
  // 보유종목: 회사 × 펀드 × 증권사 × 종목 단위
  holdings: [], // { id, companyId, fundId, brokerId, ticker, name, qty, avgCost, taxBookValue, marketPrice, lastValuationDate }
  // 거래내역
  transactions: [], // { id, date, companyId, fundId, brokerId, ticker, type: 'BUY'|'SELL', qty, price, fee, tax, accountingPnL, taxPnL, reservation }
  // 평가이력
  valuations: [], // { id, date, companyId, fundId, brokerId, ticker, qty, marketPrice, marketValue, accBookValue, taxBookValue, evalPnLAcc, evalPnLTax, reservationDelta }
  // 세무 유보 원장 (회계 - 세무 차이의 누적)
  reservations: [], // { id, date, companyId, ticker, type: 'ADD'|'REVERSE', amount, memo }

  // ====== SPC 회계 ======
  spcs: [
    { id: 'S001', code: 'SPC-OCEAN-01', name: '오션퀸 선박유동화', type: '선박유동화펀드', currency: 'KRW', startDate: '2025-03-15' },
    { id: 'S002', code: 'SPC-CARGO-02', name: '글로벌카고 SPC', type: '선박유동화펀드', currency: 'USD', startDate: '2025-09-01' },
    { id: 'S003', code: 'SPC-SOLAR-03', name: '태양광 PF SPC', type: '인프라 PF', currency: 'KRW', startDate: '2024-11-01' },
  ],
  coa: [], // { id, spcId, code, name, category: 'ASSET'|'LIABILITY'|'EQUITY'|'REVENUE'|'EXPENSE', subcategory, normal: 'D'|'C' }
  journals: [], // { id, spcId, date, voucherNo, description, status, lines: [{accountCode, debit, credit, memo}] }
  voucherSeq: { S001: 0, S002: 0, S003: 0 },
};

// ============= SEED =============
function seed() {
  if (_seeded) return;
  _seeded = true;

  // ---- 세무: 보유종목 시드
  const holds = [
    { companyId: 'C001', fundId: 'F001', brokerId: 'B001', ticker: '005930', name: '삼성전자', qty: 50000, avgCost: 71000, marketPrice: 78500 },
    { companyId: 'C001', fundId: 'F001', brokerId: 'B002', ticker: '000660', name: 'SK하이닉스', qty: 12000, avgCost: 142000, marketPrice: 168000 },
    { companyId: 'C001', fundId: 'F002', brokerId: 'B001', ticker: '005380', name: '현대차', qty: 8000, avgCost: 195000, marketPrice: 210000 },
    { companyId: 'C001', fundId: 'F002', brokerId: 'B003', ticker: '035420', name: 'NAVER', qty: 4500, avgCost: 215000, marketPrice: 198000 },
    { companyId: 'C002', fundId: 'F003', brokerId: 'B002', ticker: '051910', name: 'LG화학', qty: 3200, avgCost: 412000, marketPrice: 388000 },
    { companyId: 'C002', fundId: 'F003', brokerId: 'B003', ticker: '105560', name: 'KB금융', qty: 25000, avgCost: 58200, marketPrice: 72400 },
  ];
  holds.forEach((h, i) => {
    db.holdings.push({
      id: 'H' + String(i + 1).padStart(4, '0'),
      ...h,
      taxBookValue: h.avgCost * h.qty, // 세무상 장부가 (취득원가 기준)
      lastValuationDate: '2026-03-31',
    });
  });

  // ---- 세무: 거래 시드
  const txns = [
    { date: '2026-01-12', companyId: 'C001', fundId: 'F001', brokerId: 'B001', ticker: '005930', name: '삼성전자', type: 'BUY', qty: 20000, price: 68500 },
    { date: '2026-01-22', companyId: 'C001', fundId: 'F001', brokerId: 'B002', ticker: '000660', name: 'SK하이닉스', type: 'BUY', qty: 5000, price: 138000 },
    { date: '2026-02-08', companyId: 'C001', fundId: 'F002', brokerId: 'B001', ticker: '005380', name: '현대차', type: 'BUY', qty: 3000, price: 188000 },
    { date: '2026-02-19', companyId: 'C002', fundId: 'F003', brokerId: 'B003', ticker: '105560', name: 'KB금융', type: 'BUY', qty: 10000, price: 56500 },
    { date: '2026-03-04', companyId: 'C001', fundId: 'F001', brokerId: 'B001', ticker: '005930', name: '삼성전자', type: 'SELL', qty: 5000, price: 75200 },
    { date: '2026-03-18', companyId: 'C002', fundId: 'F003', brokerId: 'B002', ticker: '051910', name: 'LG화학', type: 'BUY', qty: 800, price: 405000 },
  ];
  txns.forEach((t, i) => {
    const fee = Math.round(t.qty * t.price * 0.00015);
    const tax = t.type === 'SELL' ? Math.round(t.qty * t.price * 0.0023) : 0;
    db.transactions.push({
      id: 'T' + String(i + 1).padStart(4, '0'),
      ...t,
      fee,
      tax,
      accountingPnL: 0,
      taxPnL: 0,
      reservation: 0,
    });
  });

  // ---- 세무: 월말 평가 시드 (2026-03-31)
  db.holdings.forEach((h) => {
    const accBook = h.avgCost * h.qty; // 회계 (= 세무) 취득가
    const mv = h.marketPrice * h.qty;
    const evalPnLAcc = mv - accBook; // K-IFRS: FVPL/FVOCI 시가평가
    const evalPnLTax = 0; // 세법: 미실현평가손익 인정X (저가법 등 예외 제외)
    const reservationDelta = evalPnLAcc - evalPnLTax;
    db.valuations.push({
      id: 'V-2026-03-' + h.id,
      date: '2026-03-31',
      companyId: h.companyId,
      fundId: h.fundId,
      brokerId: h.brokerId,
      ticker: h.ticker,
      name: h.name,
      qty: h.qty,
      marketPrice: h.marketPrice,
      marketValue: mv,
      accBookValue: accBook,
      taxBookValue: h.taxBookValue,
      evalPnLAcc,
      evalPnLTax,
      reservationDelta,
    });
    if (reservationDelta !== 0) {
      db.reservations.push({
        id: 'R-2026-03-' + h.id,
        date: '2026-03-31',
        companyId: h.companyId,
        ticker: h.ticker,
        name: h.name,
        type: reservationDelta > 0 ? 'ADD' : 'REVERSE',
        amount: Math.abs(reservationDelta),
        memo: `${h.name} 시가평가 차이 자동 계상`,
      });
    }
  });

  // ---- SPC: COA 표준 계정 시드
  const coaTemplate = [
    // 자산
    { code: '1010', name: '현금및현금성자산', category: 'ASSET', sub: '유동자산', normal: 'D' },
    { code: '1020', name: '단기금융상품', category: 'ASSET', sub: '유동자산', normal: 'D' },
    { code: '1110', name: '미수수익', category: 'ASSET', sub: '유동자산', normal: 'D' },
    { code: '1210', name: '대출채권', category: 'ASSET', sub: '비유동자산', normal: 'D' },
    { code: '1220', name: '선박자산', category: 'ASSET', sub: '비유동자산', normal: 'D' },
    { code: '1230', name: '감가상각누계액', category: 'ASSET', sub: '비유동자산', normal: 'C' },
    // 부채
    { code: '2010', name: '미지급비용', category: 'LIABILITY', sub: '유동부채', normal: 'C' },
    { code: '2110', name: '단기차입금', category: 'LIABILITY', sub: '유동부채', normal: 'C' },
    { code: '2210', name: '사채', category: 'LIABILITY', sub: '비유동부채', normal: 'C' },
    { code: '2220', name: '장기차입금', category: 'LIABILITY', sub: '비유동부채', normal: 'C' },
    // 자본
    { code: '3010', name: '자본금', category: 'EQUITY', sub: '자본', normal: 'C' },
    { code: '3110', name: '이익잉여금', category: 'EQUITY', sub: '자본', normal: 'C' },
    // 수익
    { code: '4010', name: '용선수익', category: 'REVENUE', sub: '영업수익', normal: 'C' },
    { code: '4020', name: '이자수익', category: 'REVENUE', sub: '영업외수익', normal: 'C' },
    // 비용
    { code: '5010', name: '감가상각비', category: 'EXPENSE', sub: '영업비용', normal: 'D' },
    { code: '5020', name: '지급수수료', category: 'EXPENSE', sub: '영업비용', normal: 'D' },
    { code: '5110', name: '이자비용', category: 'EXPENSE', sub: '영업외비용', normal: 'D' },
  ];
  let coaIdx = 0;
  db.spcs.forEach((spc) => {
    coaTemplate.forEach((c) => {
      coaIdx++;
      db.coa.push({
        id: 'COA' + String(coaIdx).padStart(4, '0'),
        spcId: spc.id,
        code: c.code,
        name: c.name,
        category: c.category,
        subcategory: c.sub,
        normal: c.normal,
      });
    });
  });

  // ---- SPC: 분개 시드 (S001 오션퀸 선박유동화)
  const seedJournals = [
    {
      spcId: 'S001', date: '2025-03-15', desc: '자본금 출자',
      lines: [
        { code: '1010', d: 30_000_000_000, c: 0 },
        { code: '3010', d: 0, c: 30_000_000_000 },
      ],
    },
    {
      spcId: 'S001', date: '2025-03-20', desc: '사채 발행 (3년 만기)',
      lines: [
        { code: '1010', d: 120_000_000_000, c: 0 },
        { code: '2210', d: 0, c: 120_000_000_000 },
      ],
    },
    {
      spcId: 'S001', date: '2025-03-25', desc: '선박 취득',
      lines: [
        { code: '1220', d: 145_000_000_000, c: 0 },
        { code: '1010', d: 0, c: 145_000_000_000 },
      ],
    },
    {
      spcId: 'S001', date: '2025-12-31', desc: '용선수익 인식 (1차)',
      lines: [
        { code: '1010', d: 8_500_000_000, c: 0 },
        { code: '4010', d: 0, c: 8_500_000_000 },
      ],
    },
    {
      spcId: 'S001', date: '2025-12-31', desc: '감가상각비 계상 (정액 20년)',
      lines: [
        { code: '5010', d: 5_400_000_000, c: 0 },
        { code: '1230', d: 0, c: 5_400_000_000 },
      ],
    },
    {
      spcId: 'S001', date: '2025-12-31', desc: '사채이자 지급',
      lines: [
        { code: '5110', d: 4_800_000_000, c: 0 },
        { code: '1010', d: 0, c: 4_800_000_000 },
      ],
    },
    {
      spcId: 'S001', date: '2026-03-31', desc: 'Q1 용선수익 인식',
      lines: [
        { code: '1010', d: 2_200_000_000, c: 0 },
        { code: '4010', d: 0, c: 2_200_000_000 },
      ],
    },
    {
      spcId: 'S001', date: '2026-03-31', desc: 'Q1 감가상각',
      lines: [
        { code: '5010', d: 1_350_000_000, c: 0 },
        { code: '1230', d: 0, c: 1_350_000_000 },
      ],
    },
    // S002
    {
      spcId: 'S002', date: '2025-09-01', desc: '자본금 출자',
      lines: [
        { code: '1010', d: 25_000_000_000, c: 0 },
        { code: '3010', d: 0, c: 25_000_000_000 },
      ],
    },
    {
      spcId: 'S002', date: '2025-09-15', desc: '장기차입금 차입',
      lines: [
        { code: '1010', d: 80_000_000_000, c: 0 },
        { code: '2220', d: 0, c: 80_000_000_000 },
      ],
    },
    {
      spcId: 'S002', date: '2025-09-30', desc: '선박 취득',
      lines: [
        { code: '1220', d: 100_000_000_000, c: 0 },
        { code: '1010', d: 0, c: 100_000_000_000 },
      ],
    },
    {
      spcId: 'S002', date: '2026-03-31', desc: 'Q1 용선수익 인식',
      lines: [
        { code: '1010', d: 3_800_000_000, c: 0 },
        { code: '4010', d: 0, c: 3_800_000_000 },
      ],
    },
    // S003
    {
      spcId: 'S003', date: '2024-11-01', desc: '자본금 출자',
      lines: [
        { code: '1010', d: 12_000_000_000, c: 0 },
        { code: '3010', d: 0, c: 12_000_000_000 },
      ],
    },
    {
      spcId: 'S003', date: '2024-11-10', desc: '대출채권 매입 (PF Loan)',
      lines: [
        { code: '1210', d: 60_000_000_000, c: 0 },
        { code: '1010', d: 0, c: 60_000_000_000 },
      ],
    },
    {
      spcId: 'S003', date: '2025-12-31', desc: '이자수익 인식',
      lines: [
        { code: '1110', d: 4_500_000_000, c: 0 },
        { code: '4020', d: 0, c: 4_500_000_000 },
      ],
    },
  ];

  seedJournals.forEach((j) => {
    db.voucherSeq[j.spcId]++;
    const vno = `${j.spcId}-${String(db.voucherSeq[j.spcId]).padStart(5, '0')}`;
    db.journals.push({
      id: 'J' + db.journals.length,
      spcId: j.spcId,
      date: j.date,
      voucherNo: vno,
      description: j.desc,
      status: 'POSTED',
      lines: j.lines.map((l) => ({ accountCode: l.code, debit: l.d, credit: l.c, memo: '' })),
    });
  });
}

seed();

export { db };
