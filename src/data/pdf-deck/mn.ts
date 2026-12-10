// (주)모빌리티네트웍스, pages p27-p28: its two projects - the trip data analysis (2025.08 - 11), then the FMS
// link to partner C (2025.11 - 2026.01) - told as one case on two light pages, without a divider or project
// cards. p27's eyebrow is the company heading (Deck.astro); the contents points both projects at p27.
//
// Sources (fact check): src/content/projects/{ko,en}/mn-transport-analysis.md, mn-fms-dispatch.md and the
// (주)모빌리티네트웍스 entry of CAREER in src/profile.ts. No screens: the client withholds its data (NDA "data").
import type { GroupSlides } from "../pdf-deck";

export const slides: GroupSlides = {
    // p27 - the case at a glance: who was in it, the data's way end to end, and what each project solved.
    // Companies: mn-fms-dispatch.md "무엇을 위한 시스템인가" table; profile.ts MN summary.
    // Flow: mn-fms-dispatch.md "구성" diagram + mn-transport-analysis.md "구성" diagram.
    // Left column: mn-transport-analysis.md "01 기획 의도", "결과"; right: mn-fms-dispatch.md "01 기획 의도",
    // "맡은 일" (the tools: each page's role line, jmkang 12-10); periods from each page's front matter (profile.ts periods).
    "mn-case": {
        layout: "two",
        title: { ko: "K사 수송 차량 운행 데이터 — 효율성 분석에서 AI 배차 연동까지", en: "Client K's fleet trip data — from efficiency analysis to AI dispatch" },
        top: [
            {
                kind: "lead",
                text: {
                    ko: "K사 현금·의약품 수송 차량의 노후 교체·운영 효율화 사업, 운행 데이터 분석부터 C사 AI 배차·경로 최적화 엔진 연동까지",
                    en: "Client K's project to renew and run its cash and medicine transport fleet better: from trip data analysis to partner C's AI dispatch engine",
                },
            },
            {
                kind: "kpis",
                items: [
                    { value: { ko: "3사", en: "3" }, label: { ko: "K사 ↔ 모빌리티네트웍스 ↔ C사 협업", en: "Companies linked: K, Mobility Networks, C" } },
                    { value: { ko: "3종", en: "3" }, label: { ko: "OEE · CTE · FEE 효율 지표 자동 산출", en: "Efficiency KPIs computed: OEE · CTE · FEE" } },
                    { value: { ko: "1차 · 2차", en: "Phase 1 · 2" }, label: { ko: "엑셀 → JSON ETL 연동 · API 직접 연동 구조", en: "Excel → JSON ETL link · direct API link" } },
                    { value: "Python ETL", label: { ko: "운행 DB 추출·정제 · ETL 단계 안의 데이터 검증", en: "Extract and clean, checks inside the ETL" } },
                ],
            },
            {
                kind: "cards",
                columns: 3,
                items: [
                    {
                        tag: { ko: "고객사", en: "Client" },
                        title: { ko: "K사", en: "Client K" },
                        body: { ko: "현금·의약품 호송 사업, 노후 차량 교체와 운영 효율화 목표", en: "Cash and medicine escort; an ageing fleet to replace and run better" },
                    },
                    {
                        tag: { ko: "소속 · 부설연구소 연구원", en: "My company · R&D researcher" },
                        title: { ko: "(주)모빌리티네트웍스", en: "Mobility Networks Co., Ltd." },
                        body: { ko: "전기차 유통·도소매, K사 운행 데이터 분석과 3사 데이터 연동 담당", en: "EV distribution; analysis of K's trip data and the three-company data link" },
                        tone: "note",
                    },
                    {
                        tag: { ko: "협력사", en: "Partner" },
                        title: { ko: "C사", en: "Partner C" },
                        body: { ko: "FMS와 AI 기반 경로 최적화 엔진 솔루션", en: "An FMS and an AI route-optimization engine" },
                    },
                ],
            },
            // profile.ts mn-fms-dispatch flow: the data's own way (the analysis report goes to C beside it, left column).
            {
                kind: "flow",
                steps: [
                    { label: { ko: "K사 운행 DB", en: "Client K trip DB" }, sub: "MSSQL" },
                    { label: { ko: "연동 계층", en: "Integration layer" }, sub: { ko: "1차 ETL · 2차 API", en: "phase 1 ETL · phase 2 API" }, key: true },
                    { label: { ko: "C사 AI 엔진", en: "Partner C AI engine" }, sub: { ko: "배차·경로 최적화", en: "dispatch · routing" } },
                    { label: { ko: "C사 FMS", en: "Partner C FMS" }, sub: { ko: "차량 배차", en: "dispatch" } },
                ],
            },
        ],
        left: [
            {
                kind: "bullets",
                title: { ko: "① 효율성 분석 시스템 · 2025.08 – 2025.11", en: "① Efficiency analysis · 2025.08 – 2025.11" },
                items: [
                    {
                        ko: "문제: 운행 기록 원본으로는 차량 효율 분석의 반복이 어려운 상태",
                        en: "Problem: the raw trip records did not lend themselves to running the same analysis again",
                    },
                    {
                        ko: "목표: 운행 기록의 표준 분석 형식 정제, 같은 입력에서 언제나 같은 OEE·CTE·FEE",
                        en: "Goal: a standard format, so the same input always gives the same OEE, CTE and FEE",
                    },
                    {
                        ko: "결과: JSON/JSONL 표준화로 반복 분석 기반 확보, 지표 산출·리포트 자동화로 재현성·일관성 확보",
                        en: "Result: JSON/JSONL as the base for repeat analysis; KPIs and reports automated",
                    },
                    {
                        ko: "분석 리포트의 C사 전달 — AI 배차·경로 최적화 엔진 연동의 기초 자료",
                        en: "The report handed to C as groundwork for its dispatch engine",
                    },
                    {
                        ko: "맡은 일: 운행 DB 추출·정제 ETL 파이프라인 설계·구현, 지표 산출 로직, 리포트 자동 생성 — GitHub Copilot·ChatGPT Codex 협업 구현",
                        en: "My part: the extract-and-clean ETL pipeline, the KPI logic and the automatic reports, built with GitHub Copilot and ChatGPT Codex",
                    },
                ],
            },
        ],
        right: [
            {
                kind: "bullets",
                title: { ko: "② AI 배차·경로 최적화 FMS 연동 · 2025.11 – 2026.01", en: "② AI dispatch FMS link · 2025.11 – 2026.01" },
                items: [
                    {
                        ko: "문제: K사 운행 데이터와 효율성 분석 결과의 C사 AI 엔진 전달 필요",
                        en: "Problem: K's trip data and the efficiency results had to reach C's AI engine",
                    },
                    {
                        ko: "제약: C사 엔진 입력 규격에 맞춘 JSON",
                        en: "Constraint: the data in the JSON input format of C's engine",
                    },
                    {
                        ko: "K사 운행 DB(MSSQL) ↔ 모빌리티네트웍스 연동 계층 ↔ C사 FMS의 3사 데이터 연동 구조 설계",
                        en: "The three-company data link designed: K's trip DB (MSSQL), our layer, C's FMS",
                    },
                    {
                        ko: "1차 Python ETL 연동(GitHub Copilot·ChatGPT Codex 협업 구현), 2차 API 직접 연동 설계 — C사와 협업",
                        en: "A phase 1 Python ETL link (built with GitHub Copilot and ChatGPT Codex) and a phase 2 direct API link design, together with C",
                    },
                    {
                        ko: "연동 구조: K사 데이터 → C사 AI 엔진의 경로 최적화 → FMS 배차",
                        en: "The link: K's data feeding C's AI engine, which optimizes the routes for its FMS to dispatch",
                    },
                ],
            },
        ],
        bottom: [{ kind: "webRef", slug: "mn-transport-analysis" }],
    },
    // p28 - how the data travels: the integration diagram, the three KPIs, and the two decisions.
    // Diagram: mn-fms-dispatch.md "02 설계 의도 · 구성" (its mermaid, node for node).
    // KPI table: mn-transport-analysis.md "무엇을 위한 시스템인가" table; ETL facts: its "구성" bullets.
    // ADRs: mn-transport-analysis.md "결정 기록 · ETL 단계 안의 데이터 검증";
    //       mn-fms-dispatch.md "결정 기록 · 엑셀 파일 전달에서 API 직접 연동으로의 전환".
    "mn-pipeline": {
        layout: "two",
        ratio: "3:2",
        title: { ko: "운행 DB → 표준 데이터 → 지표 · 엔진 연동", en: "Trip DB → standard data → KPIs and the engine link" },
        left: [
            {
                kind: "mermaid",
                title: { ko: "3사 데이터 연동 구성", en: "The three-company data link" },
                source: {
                    ko: `flowchart LR
    DB[("K사 운행 DB<br/>MSSQL")]
    AN["효율성 분석<br/>OEE · CTE · FEE"]
    XL["K사 운행 기록<br/>엑셀"]
    subgraph BR["모빌리티네트웍스 연동 계층"]
        ETL["1차 연동<br/>Python ETL<br/>엑셀 → JSON"]
        API["2차 연동<br/>API 직접 연동"]
    end
    OPT["C사<br/>AI 배차 · 경로 최적화"]
    FMS["C사<br/>FMS 배차"]
    DB --> XL
    XL --> ETL
    ETL --> OPT
    DB --> API
    API --> OPT
    AN -->|리포트| OPT
    OPT --> FMS`,
                    en: `flowchart LR
    DB[("K trip DB<br/>MSSQL")]
    AN["Efficiency analysis<br/>OEE · CTE · FEE"]
    XL["K trip records<br/>Excel"]
    subgraph BR["Integration layer"]
        ETL["Phase 1<br/>Python ETL<br/>Excel → JSON"]
        API["Phase 2<br/>direct API link"]
    end
    OPT["Partner C AI<br/>dispatch · routing"]
    FMS["Partner C<br/>FMS dispatch"]
    DB --> XL
    XL --> ETL
    ETL --> OPT
    DB --> API
    API --> OPT
    AN -->|report| OPT
    OPT --> FMS`,
                },
            },
            {
                kind: "table",
                title: { ko: "효율 지표 3종 — 표준 JSON/JSONL 기준 자동 산출", en: "Three efficiency KPIs, computed from the standard JSON/JSONL" },
                header: [
                    { ko: "지표", en: "KPI" },
                    { ko: "뜻", en: "Meaning" },
                ],
                rows: [
                    [{ ko: "OEE", en: "OEE" }, { ko: "Overall Equipment Effectiveness — 차량의 종합 가동 효율", en: "Overall equipment effectiveness: how well a vehicle is used overall" }],
                    [{ ko: "CTE", en: "CTE" }, { ko: "Cycle Time Efficiency — 임무 시작부터 종료까지의 운행 주기 효율", en: "Cycle time efficiency: a run from mission start to end" }],
                    [{ ko: "FEE", en: "FEE" }, { ko: "재무 효율 — 운행에 드는 비용 대비 효율", en: "Financial efficiency: what the runs return for what they cost" }],
                ],
            },
        ],
        right: [
            {
                kind: "adr",
                title: { ko: "ETL 단계 안의 데이터 검증", en: "Data checks inside the ETL" },
                question: { ko: "운행 데이터의 품질을 어느 단계에서 지킬 것인가", en: "Where should the trip data's quality be kept?" },
                why: {
                    ko: "ETL과 따로 두는 사후 검증 대신 추출·정제·변환 과정에 검증 규칙 — 표준 데이터로 나가기 전의 품질 확보",
                    en: "Not a separate check afterwards: rules inside extraction, cleaning and conversion, before the data becomes the standard set",
                },
            },
            {
                kind: "adr",
                title: { ko: "엑셀 파일 전달 → API 직접 연동", en: "From an Excel hand-off to a direct API link" },
                question: { ko: "엑셀 추출 뒤 JSON으로 변환해 넘기는 1차 연동의 유지 여부", en: "Keep the phase 1 link that exports Excel and converts it to JSON?" },
                why: {
                    ko: "운행 DB → 엑셀 추출 → 변환 → 파일 전달 단계 제거, K사 운행 DB와 C사 엔진을 API로 직접 잇는 구조",
                    en: "Drop the export, convert and file hand-off steps: K's trip DB and C's engine joined by an API",
                },
            },
            {
                kind: "callout",
                tone: "note",
                title: { ko: "1차 연동이 옮기는 것", en: "What the phase 1 link carries" },
                body: {
                    ko: "K사 운행 DB에서 추출한 차량 GPS 좌표·임무 시작/종료 시각 등 운행 기록 → C사 엔진 입력 규격의 JSON",
                    en: "Trip records from K's database, such as vehicle GPS positions and mission start and end times, as the JSON input of C's engine",
                },
            },
        ],
        bottom: [{ kind: "webRef", slug: "mn-fms-dispatch" }],
    },
};
