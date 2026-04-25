# 금융시스템 통합플랫폼 (세무파트 + SPC 회계)

> 보험사 금융IT 6대 주제 중 **세무파트**와 **SPC 회계 및 재무제표** 모듈을 통합한 웹앱 프로토타입.
> Next.js 14 (App Router) + Tailwind CSS + 인메모리 데이터 스토어.

---

## ✨ 주요 기능

### 📊 세무파트 (Tax)
- **보유종목 관리**: 회사 × 펀드 × 증권사 × 종목 단위 통합 관리
- **거래 입력**: 매수 시 가중평균단가 자동 갱신, 매도 시 처분손익 + 유보 자동 계산
- **월말 평가**: K-IFRS 시가평가 vs 법인세법 취득원가 차이를 유보로 자동 계상
- **세무조정**: 회사별 유보 잔액 + 예상 법인세 효과 자동 산출
- **검증 보고서**: `(시가평가액 − 취득원가) === 누적 유보` 정합성 자동 검증

### 📑 SPC 회계 및 재무제표 (SPC Accounting)
- **SPC 마스터 관리**: 선박유동화펀드, 인프라 PF 등 다양한 SPC 동시 운영
- **표준 COA 자동 셋업**: SPC 신규 등록 시 17개 표준 계정과목 자동 생성
- **분개 입력**: 차변/대변 균형 자동 검증, 전표번호 자동 채번 (POSTED)
- **총계정원장**: 계정별 거래 시계열 + 잔액 자동 산출
- **시산표**: 합계잔액 시산표 + 균형 검증
- **재무제표 자동 생성**: 재무상태표(BS) + 손익계산서(IS) + 대차균형 검증

---

## 🚀 실행 방법

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 실행 (http://localhost:3000)
npm run dev

# 3. 프로덕션 빌드
npm run build && npm start
```

> Node.js 18+ 환경 필요

---

## 📁 프로젝트 구조

```
financial-system/
├── app/
│   ├── layout.jsx           # 사이드바 + 토픽바 레이아웃
│   ├── page.jsx             # 통합 대시보드
│   ├── globals.css          # Tailwind + 디자인 토큰
│   ├── tax/
│   │   ├── page.jsx               # 세무 현황
│   │   ├── holdings/page.jsx      # 보유종목 (필터 + 검색)
│   │   ├── transactions/page.jsx  # 거래 입력 (모달)
│   │   ├── valuation/page.jsx     # 월말 평가
│   │   ├── adjustments/page.jsx   # 세무조정 / 유보
│   │   └── verification/page.jsx  # 검증 보고서
│   ├── spc/
│   │   ├── page.jsx               # SPC 대시보드
│   │   ├── coa/page.jsx           # 계정과목 관리
│   │   ├── journal/page.jsx       # 분개 입력 (모달)
│   │   ├── ledger/page.jsx        # 총계정원장
│   │   ├── trial-balance/page.jsx # 시산표
│   │   └── statements/page.jsx    # 재무제표 (BS/IS)
│   └── api/
│       ├── tax/{holdings,transactions}/route.js
│       └── spc/{spcs,coa,journals,ledger,trial-balance,statements}/route.js
├── components/
│   ├── Sidebar.jsx          # 좌측 네비게이션
│   ├── Topbar.jsx           # 상단 페이지 헤더
│   └── SpcSelector.jsx      # SPC 선택 드롭다운
└── lib/
    ├── store.js             # 인메모리 DB + 시드 데이터
    ├── tax.js               # 세무 계산 (매수/매도/유보/검증)
    ├── spc.js               # SPC 회계 (분개/원장/시산표/재무제표)
    └── format.js            # 숫자/날짜 포맷 유틸
```

---

## 🔬 핵심 비즈니스 로직

### 매도 처분손익 + 유보 추인
```
회계 처분손익 = (매도가 − 회계장부가) × 수량 − 수수료 − 거래세
세무 처분손익 = (매도가 − 취득원가) × 수량 − 수수료 − 거래세
유보 추인     = 회계손익 − 세무손익  (시가평가로 계상된 유보 환원)
```

### 시가평가 → 유보 자동 계상
```
회계: (차) 평가손익  XXX  /  (대) FVPL금융자산  XXX
세무: [익금산입] 평가이익 XXX (유보)  또는  [손금불산입] 평가손실 XXX (△유보)
유보 변동 = 회계평가손익 − 0(세무 미인정)
```

### 분개 검증
```
∑ Debit === ∑ Credit  (불균형 시 등록 거부)
계정코드 존재 검증 → 자동 채번 → POSTED 상태로 저장
```

### 재무제표 자동 생성
```
시산표 → 카테고리별 분리 → BS / IS 빌드
대차 검증: TotalAssets === TotalLiabilities + TotalEquity + NetIncome
```

---

## 📦 데이터 시드 (현실감 있는 샘플)

- **세무**: 한화생명/한화손해 2개 회사, 6개 보유종목, 6건의 매매 거래, 월말 평가 자동 계산
- **SPC**: 오션퀸 선박유동화 / 글로벌카고 / 태양광 PF 등 3개 SPC, 15건의 분개 시드

> 실행 즉시 모든 화면이 의미 있는 숫자로 채워집니다.

---

## 🔐 환경 변수

없음 (인메모리 DB 사용). 운영 환경에서는 PostgreSQL/Oracle + Prisma/TypeORM 으로 교체 권장.

---

## 📝 라이센스

내부 데모/평가 목적의 프로토타입.
