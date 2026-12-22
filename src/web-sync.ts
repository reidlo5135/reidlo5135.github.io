// The public site's own words where they differ from the shared data (V34-WEB1, 2026-12-15): the AI workflow in two
// flows, the deployment and development environment, and a few corrected lines. The decks and the résumé read
// src/profile.ts, src/modes.ts and src/testing.ts too, so their lines stay as they are there and the site swaps them
// here (webText) - nothing printed changes with the site. The cards, their order and the skills are in both languages
// (English 2026-12-23); the About sentences, the AI flows and the deployment section are Korean only.
//
// The flows follow the submitted portfolio's AI page (roles, groups, badges, the four build sessions) in the site's
// own HTML and CSS. The logos are local files under public/icons/ai/ (no CDN): OpenAI, Gemini, Claude and Codex are
// Lobe Icons static SVGs (@lobehub/icons-static-svg 1.107.0, MIT; the size and style attributes dropped, the Codex one
// without its white backdrop), Antigravity a transparent PNG drawn from the same set's SVG (its mask and filters do not
// render everywhere), Orca the app's own icon (EXIF and XMP stripped), and the browser glyph drawn for the portfolio.
import type { CareerProject, Localized, SkillArea, SkillEvidence, SkillIcon } from "./profile";
import { AI_PRACTICE, CAREER, SKILL_GROUPS, stackIcon } from "./profile";
import type { ModeSkillGroup } from "./modes";
import { MODE_OVERRIDES } from "./modes";
import { TESTING_LAYERS } from "./testing";

/** A logo under public/icons/ai/. */
export type AiLogo = "openai" | "gemini" | "claude" | "codex" | "antigravity" | "orca" | "browser";
export const AI_LOGO: Readonly<Record<AiLogo, string>> = {
    openai: "/icons/ai/openai.svg",
    gemini: "/icons/ai/gemini.svg",
    claude: "/icons/ai/claude.svg",
    codex: "/icons/ai/codex.svg",
    antigravity: "/icons/ai/antigravity.png",
    orca: "/icons/ai/orca.png",
    browser: "/icons/ai/browser.svg",
};

/** One tile of a flow: who, what, and the role badge on it. */
export interface AiTile {
    readonly name: string;
    readonly sub: string;
    readonly logo?: AiLogo;
    readonly role?: string;
    /** The person, drawn without a service logo. */
    readonly person?: boolean;
    /** The words on the arrow into this tile, inside its group. */
    readonly into?: string;
}

/** A dashed group of tiles under one name (the browser, the local workspace, the four sessions). */
export interface AiGroup {
    readonly name: string;
    readonly logo?: AiLogo;
    readonly tiles: readonly AiTile[];
    /** Side by side without arrows: a split, not a sequence. */
    readonly parallel?: boolean;
}

/** A stage of a flow: a tile or a group, and the words on the arrow into it. */
export interface AiStage {
    readonly into?: string;
    readonly tile?: AiTile;
    readonly group?: AiGroup;
}

export interface AiFlow {
    readonly title: string;
    readonly stages: readonly AiStage[];
    /** The way back under the row (flow 1) or the way on (flow 2). */
    readonly after: string;
}

/** The section's signature line, shown bold on a line of its own above the introduction (V34-WEB5 §3). */
export const AI_SIGNATURE: string = "“같은 AI, 같은 환경, 다른 결과물”";

/**
 * The Korean About (V34-WEB6, reworded with the Robotics Product Engineer headline): three sentences in place of the
 * shared summary, opening on the signature line (bold on the page, the rest plain), then the belief that robotics
 * should be easy to test, then the rest of the former lines. English keeps the shared summary; WEB_LINES still swaps its lines.
 */
export const ABOUT_KO: readonly [string, string, string] = [
    `${AI_SIGNATURE} — 문제 정의와 설계·검증 기준으로 제품을 완성하는 개발자입니다.`,
    "로보틱스는 테스트가 쉽고 편리해야 한다는 생각으로, 로봇·차량의 제어와 통신부터 구성·시험·튜닝·관제 도구까지 연결해 왔습니다.",
    "실시간 서버와 화면, 운행 데이터 분석까지 기획·개발하고, 실제 동작과 시험 결과를 확인하며 개선합니다.",
];
if (!ABOUT_KO[0].startsWith(AI_SIGNATURE) || ABOUT_KO.slice(1).some((line: string): boolean => line.includes(AI_SIGNATURE))) {
    throw new Error("web-sync: ABOUT_KO must open on AI_SIGNATURE, in its first sentence only");
}

/** Why the roles are split (V34-WEB5 §3 wording): the person sets the goals and decides, the services check each other. */
export const AI_INTRO: string =
    "AI를 어떻게 조직하고 어떤 기준으로 판단하느냐가 결과물의 품질을 바꾼다고 생각합니다. 기획·설계·구현·검증을 서로 다른 서비스와 세션이 교차 확인하도록 역할을 나누고, 목표와 우선순위·완료 기준을 직접 정합니다. 코드·실제 화면·자동 테스트 결과를 대조하고 각 결과를 종합해 최종 판단합니다.";

const person = (sub: string): AiTile => ({ name: "사람 / 본인", sub, role: "PO", person: true });
const antigravity = (sub: string): AiTile => ({ name: "Antigravity", sub, logo: "antigravity", role: "PL" });

/**
 * 1. The whole job. The browser services hand work on as documents and work orders - Orca is the local workspace the
 * sessions run in, not where the web services run. Codex checks and fixes the build; the independent final check is
 * Antigravity's, the same tile as the first (no ring on either).
 */
export const AI_WHOLE: AiFlow = {
    title: "1. 전체 업무",
    stages: [
        { tile: person("목표와 완료 기준") },
        {
            group: {
                name: "Web 브라우저",
                logo: "browser",
                tiles: [
                    { name: "ChatGPT", sub: "요구사항·방향 정리", logo: "openai", role: "PM" },
                    { name: "Gemini", sub: "기획 교차 검토", logo: "gemini", role: "기획 검증" },
                ],
            },
        },
        {
            into: "작업 지시",
            group: {
                name: "Orca · 로컬 작업 공간",
                logo: "orca",
                tiles: [
                    antigravity("근거 확인·범위 확정"),
                    { name: "Claude Code", sub: "구현·소스 테스트", logo: "claude", role: "Developer" },
                    { name: "Codex", sub: "구현 검토·보완 수정·회귀 검증", logo: "codex", role: "구현 검증" },
                    { ...antigravity("근거 대조·최종 소스 검증"), into: "소스·결과 검증" },
                ],
            },
        },
        { into: "결과 확인", tile: person("결과 확인·최종 판단") },
    ],
    after: "다음 개선 / 근거가 부족하면 수정 지시 — 처음 단계(사람 / 본인)로 돌아가 반복",
};

/**
 * 2. The build: the Claude Code step above, split over four sessions. Side by side and the same size, no arrows between
 * them - a split, with no claim that all four always ran at once or that the work was shared out by itself.
 */
export const AI_BUILD: AiFlow = {
    title: "2. 구현 업무 — 위 Claude Code 단계를 담당 세션 4개로 분담",
    stages: [
        { tile: { name: "Claude Code", sub: "담당 파일·인터페이스 확정", logo: "claude" } },
        {
            into: "분담",
            group: {
                name: "담당 세션 4개",
                logo: "claude",
                parallel: true,
                tiles: [
                    { name: "BE", sub: "서버·API·서비스 로직", logo: "claude" },
                    { name: "FE", sub: "화면·상태 관리·UI 구현", logo: "claude" },
                    { name: "DevOps", sub: "Docker·CI/CD·Database", logo: "claude" },
                    { name: "Algorithm", sub: "알고리즘·제어·연산 로직", logo: "claude" },
                ],
            },
        },
        { into: "결과", tile: { name: "Claude Code", sub: "결과 통합·테스트", logo: "claude" } },
    ],
    after: "1. 전체 업무의 Codex → Antigravity 검증으로",
};

/** The practices that still hold, as short cards under the flows (the former role and many-agents cards dropped). */
export interface AiCard {
    readonly title: string;
    readonly body: string;
    readonly point?: string;
}
const practice = (index: number): string => {
    const found: string | undefined = AI_PRACTICE[index]?.body.ko;
    if (found === undefined) throw new Error(`web-sync: AI_PRACTICE[${index}] is gone`);
    return found;
};
export const AI_CARDS: readonly AiCard[] = [
    { title: "문서와 시안으로 기준 공유", body: practice(1), point: practice(2) },
    { title: AI_PRACTICE[3]?.title.ko ?? "", body: practice(3) },
    { title: AI_PRACTICE[4]?.title.ko ?? "", body: practice(4) },
];
/** Which service built what before this setup, from the former introduction. */
export const AI_HISTORY: string =
    "세션 구성은 작업마다 다릅니다. RES·Robot Runtime API는 Claude Code, 앞선 RCS·AMR 내비게이션 스택은 ChatGPT Codex, (주)모빌리티네트웍스 실무는 GitHub Copilot·ChatGPT Codex와 협업해 구현했습니다.";

/** A row of the deployment and development environment: the tool, where it was used, my part, and where to read more. */
export interface DeployRow {
    readonly item: string;
    readonly context: string;
    readonly part: string;
    readonly links: readonly { readonly label: string; readonly href: string }[];
}

/**
 * The deployment and development environment (the submitted portfolio's p.05, with public links in place of its page
 * numbers). Each from the public pages: pictomaker.md:95-119 (EC2 · RDS · S3 · Route 53; the deploy scripts are not kept,
 * so never "운영"), robot-runtime.md:154-156, :245 (the image's contents and build mine; compose, network and deployment
 * DevOps's) and :195 (six robots measured under Compose, k3s a later layout), wavem-delivery-trial.md:61, :111, PRR's
 * MSSQL Compose file written - a file, never a start-up or a deployment (robot-runtime.md:129), and this repository's
 * workflows. No EKS or Azure work; the
 * test suites are told as suites, never as CI they were not shown to run in.
 */
export const DEPLOY_INTRO: string =
    "제품 구현에서 실행 환경과 배포까지 이어진 경험입니다. 항목마다 사용한 맥락과 본인이 한 일을 나누고, 직접 구성한 것과 팀(DevOps)이 맡은 것을 구분했습니다.";
export const DEPLOY_ROWS: readonly DeployRow[] = [
    {
        item: "AWS",
        context: "picTOMaker · 학생 3인 팀 웹 서비스(2022) · EC2 · RDS(MySQL) · S3 · Route 53",
        part: "Spring Boot 백엔드 단독 · RDS JPA 연결 · S3 업로드(EC2 인스턴스 프로파일 자격 증명) · EC2 배포 · Route 53 도메인 연결",
        links: [{ label: "picTOMaker", href: "/projects/pictomaker/" }],
    },
    {
        item: "Docker · VRR",
        context: "가상 로봇 제어 서버(VRR) · 로봇 1대 = 컨테이너 1개 = Gazebo 월드 1개 · Docker Compose 배치로 서버 한 대에서 6대 동시 주행(실측)",
        part: "이미지 내용·빌드 직접 · 컨테이너 compose·네트워크(macvlan)·배포는 DevOps 담당 · k3s 배치는 실측과 별도인 이후 구성",
        links: [{ label: "Robot Runtime API", href: "/projects/robot-runtime/" }],
    },
    {
        item: "Docker · 웨이브엠",
        context: "K사 반도체 특화 자율주행 배송 차량 실증 · 통합 컨트롤러",
        part: "Docker 기반 통합 실행 환경 구성 · 예외 처리 · 로깅 정리",
        links: [{ label: "배송 차량 실증", href: "/projects/wavem-delivery-trial/" }],
    },
    {
        item: "Docker · PRR (DB 구성)",
        context: "실물 로봇 제어 서버(PRR) PC의 MSSQL",
        part: "MSSQL(SQL Server 2022) 공식 Linux 컨테이너용 Docker Compose 구성 파일 작성",
        links: [{ label: "Robot Runtime API", href: "/projects/robot-runtime/" }],
    },
    {
        item: "CI/CD · GitHub Actions",
        context: "이 포트폴리오 저장소의 공개 웹 배포",
        part: "구성·운영 · main push → 웹 빌드 → 공개 빌드 검사(비공개 자료가 섞이면 실패, 배포 중단) → GitHub Pages 배포",
        links: [{ label: "GitHub 저장소", href: "https://github.com/reidlo5135/reidlo5135.github.io" }],
    },
    {
        item: "자동 테스트",
        context: "RES 화면 · VRR 서버 · PRR API",
        part: "Vitest·Testing Library 1,600여 건(RES GUI) · GoogleTest 127건(VRR 서버) · PRR API 시험 103건(JSON 계약 93·구조/연동 경계 10) · MSSQL Stored Procedure 시험 21건 작성·실행",
        links: [{ label: "테스트", href: "#how-testing" }],
    },
];
export const DEPLOY_NOTE: string = "EKS·Azure 실무 없음 · 자동 테스트는 테스트 스위트로만 표기(CI 연결 주장 없음)";

/** PRR's API tests, said the same way everywhere on the site (the 21 Stored Procedure tests are told apart, never added in). */
const PRR_TESTS: Localized = {
    ko: "시험 103건(JSON 계약 93건·구조/연동 경계 10건)",
    en: "103 tests (93 on the JSON contract, 10 on structure and integration boundaries)",
};

/** PRR's database work (V34-WEB5 §4.1): written and tested as procedures; the app's batch path into it is a design. */
const PRR_STORE: string = "MSSQL 8테이블 DDL·TVP 1종·Stored Procedure 4종 작성 및 Stored Procedure 시험 21건 수행";

/**
 * Lines the site says in its own words, by the shared line's Korean text: PRR's API tests as above and its database as
 * PRR_STORE, the C# · MSSQL part of the hero told as PRR's API contract, schema, TVP and procedures written and tested (not
 * a server run in production), and the runtimes under their Korean names first. English says the same scope. A line that is no longer in the shared data stops the
 * build (below), so a fix never silently falls away.
 */
const WEB_LINES: ReadonlyMap<string, Localized> = new Map<string, Localized>([
    [
        "GoogleTest 598건, 드라이브 · I/O · IMU 시뮬레이터와 가짜 장치, 프로세스 강제 종료 시험, 경고를 오류로 다루는 엄격 컴파일",
        {
            ko: "GoogleTest 598건(드라이브 · I/O · IMU 시뮬레이터 기반), 프로세스 강제 종료 시험, 경고를 오류로 다루는 엄격 컴파일",
            en: "598 GoogleTest tests on simulated drives, I/O and IMU, process-kill tests, warnings compiled as errors",
        },
    ],
    [
        "React·TypeScript·Three.js 실시간 2D/3D 화면, NestJS·PostgreSQL과 C# .NET 9·ASP.NET Core·MSSQL API 서버, C++17·ROS 2 로봇 런타임, 차량 운행 데이터 ETL을 설계·개발합니다.",
        {
            ko: "React·TypeScript·Three.js 기반 실시간 2D/3D 화면과 NestJS·PostgreSQL API 서버, C++17·ROS 2 로봇 런타임과 운행 데이터 ETL을 개발합니다. C#·ASP.NET Core에서는 API 계약·공통 타입과 MSSQL 스키마·TVP·Stored Procedure를 작성하고 시험으로 검증했습니다.",
            en: "I design and build real-time 2D and 3D screens in React, TypeScript and Three.js, API servers in NestJS and PostgreSQL, a C++17 and ROS 2 robot runtime and an ETL for vehicle trip data; in C# and ASP.NET Core I wrote the API contract, common types, an MSSQL schema, a TVP and stored procedures, and verified them with tests.",
        },
    ],
    [
        "로봇마다 하나씩 붙어 ROS 2 로봇을 REST·WebSocket·MQTT API로 제공하는 로봇 런타임. 런타임 서버 PC에서 ROS 2(navigation2 · slam_toolbox)와 함께 동작하며, 시뮬레이션용 런타임은 C++17 VRR, 실물용 런타임은 C#·ASP.NET Core 기반 PRR이다.",
        {
            ko: "로봇마다 하나씩 붙어 ROS 2 로봇을 REST·WebSocket·MQTT API로 제공하는 로봇 제어 API. 런타임 서버 PC에서 ROS 2(navigation2 · slam_toolbox)와 함께 동작하며, 가상 로봇 제어 서버(VRR, Virtual Robot Runtime)는 C++17, 실물 로봇 제어 서버(PRR, Physical Robot Runtime)는 C#·ASP.NET Core 기반이다.",
            en: "A robot runtime, one per robot, that opens a ROS 2 robot over REST, WebSocket and MQTT. It runs beside ROS 2 (navigation2, slam_toolbox) on a runtime server PC; simulated robots are served by VRR in C++17, real robots by PRR in C# and ASP.NET Core.",
        },
    ],
    [
        "실물 로봇 런타임 PRR(C# · ASP.NET Core · MSSQL): 로봇 제어기 PC의 H/W Abstraction C++ SDK(CAN 드라이브·BMS·원격 I/O)를 브리지 노드로 ROS 2에 잇는 구성과, 명세·공통 타입·계약 시험(103건) 및 MSSQL 기록 경로 설계",
        {
            ko: `실물 로봇 제어 서버 PRR(C# · ASP.NET Core · MSSQL): 로봇 제어기 PC의 H/W Abstraction C++ SDK(CAN 드라이브·BMS·원격 I/O)를 브리지 노드로 ROS 2에 잇는 구성, API 명세·공통 타입 기준 수립과 시험 103건 작성·실행, ${PRR_STORE}`,
            en: "PRR, the real-robot runtime (C#, ASP.NET Core, MSSQL): the robot controller PC's H/W Abstraction C++ SDK (CAN drives, BMS, remote I/O) joined to ROS 2 by a bridge node, and API commands for real hardware such as drive enable and fault reset",
        },
    ],
    [
        "로봇 런타임의 실물 로봇 서버 PRR(C# · ASP.NET Core · MSSQL): 명세·공통 타입·계약 시험 103건 및 MSSQL 기록 경로 설계",
        {
            ko: `실물 로봇 제어 서버 PRR(C# · ASP.NET Core · MSSQL): API 명세·공통 타입 기준 수립과 시험 103건 작성·실행, ${PRR_STORE}`,
            en: `PRR, the real-robot control server (C#, ASP.NET Core, MSSQL): the API spec and common types set, 103 tests written and run; 8 MSSQL tables (DDL), one TVP and four stored procedures written, and 21 stored-procedure tests run`,
        },
    ],
    [
        "응답 구조·오류 응답·스트림 이름을 공통 타입으로 정의, 시험 103건 중 93건이 JSON 계약 검증",
        {
            ko: `응답 구조·오류 응답·스트림 이름을 공통 타입으로 정의, API ${PRR_TESTS.ko} · MSSQL Stored Procedure 시험 21건 작성·실행`,
            en: `Response shapes, error replies and stream names defined as common types; ${PRR_TESTS.en} for the API and 21 tests for the MSSQL stored procedures, written and run`,
        },
    ],
    [
        "전기차 유통사로서 K사 현금·의약품 수송 차량의 노후 교체와 운영 효율화 사업에 참여하면서, K사 운행 데이터로 차량 효율성 분석 시스템을 개발하고, 이를 기반으로 C사 AI 배차·경로 최적화 엔진과의 데이터 연동(엑셀 → JSON ETL, API 연동 설계)을 C사와 함께 수행.",
        {
            ko: "전기차 유통사로서 K사 현금·의약품 수송 차량의 노후 교체와 운영 효율화 사업에 참여하면서, K사 운행 데이터로 차량 효율성 분석 시스템을 개발하고, 이를 기반으로 C사 AI 배차·경로 최적화 엔진과의 데이터 연동(엑셀 → JSON ETL, API 연동 설계)을 C사와 함께 수행.",
            en: "The company, an EV distributor, joined client K's project to replace its ageing cash and medicine transport fleet and run it more efficiently. I built the fleet efficiency analysis system on K's trip data and, on top of it, worked with partner C on the data link to C's AI dispatch and route-optimization engine (Excel → JSON ETL, API link design).",
        },
    ],
    [
        "K사 수송 차량 운행 데이터를 엑셀 → JSON ETL로 C사 AI 배차·경로 최적화 엔진에 연동하고, API 연동을 설계한 K사 ↔ 모빌리티네트웍스 ↔ C사 3사 협업 개발.",
        {
            ko: "K사 수송 차량 운행 데이터를 엑셀 → JSON ETL로 C사 AI 배차·경로 최적화 엔진에 연동하고, API 연동을 설계한 K사 ↔ 모빌리티네트웍스 ↔ C사 3사 협업 개발.",
            en: "Three-company development by client K, Mobility Networks and partner C: an Excel → JSON ETL links K's fleet trip data to C's AI dispatch and route-optimization engine, and an API link was designed.",
        },
    ],
    [
        "1차 연동: K사 운행 DB에서 추출한 차량 GPS 좌표·임무 시작/종료 시각 등 운행 기록 엑셀을 C사 AI 배차·경로 최적화 엔진 입력 규격의 JSON으로 변환하는 Python ETL 개발",
        {
            ko: "1차 연동: K사 운행 DB에서 추출한 차량 GPS 좌표·임무 시작/종료 시각 등 운행 기록 엑셀을 C사 AI 배차·경로 최적화 엔진 입력 규격의 JSON으로 변환하는 Python ETL 개발",
            en: "Phase 1: a Python ETL that turns Excel trip records extracted from K's trip database, such as vehicle GPS positions and mission start and end times, into JSON in the input format of C's AI dispatch and route-optimization engine",
        },
    ],
    [
        "고객사 운행 데이터를 협력사 AI 배차 엔진·FMS로 잇는 3사 연동 — 엑셀 → JSON ETL, API 연동 설계",
        {
            ko: "고객사 운행 데이터를 협력사 AI 배차 엔진·FMS로 잇는 3사 연동 — 엑셀 → JSON ETL, API 연동 설계",
            en: "A three-company link from a client's trip data to a partner's AI dispatch engine and FMS: an Excel → JSON ETL, and an API link designed",
        },
    ],
]);

/** The line the site shows for a shared one. */
export const webText = (line: Localized): Localized => WEB_LINES.get(line.ko) ?? line;

/** The Korean feature names the home cards lead with (the abbreviation and English name in the title under it). */
export const WEB_KOREAN_NAMES: Readonly<Record<string, string>> = {
    res: "로봇 엔지니어링 스튜디오",
    "robot-runtime": "로봇 제어 서버(VRR · PRR)",
    "ros-rcs": "3D 로봇 관제 콘솔",
};

// Every swapped line must still be in the shared data: the hero summary, a career card, a skill line or a test line.
const shared: readonly Localized[] = [
    ...MODE_OVERRIDES.default.summary,
    ...CAREER.map((career) => career.summary),
    ...CAREER.flatMap((career) => career.projects.flatMap((project) => [project.summary, ...project.points])),
    ...SKILL_GROUPS.flatMap((group) => group.evidence.map((line) => line.text)),
    ...TESTING_LAYERS.flatMap((layer) => layer.items.map((item) => item.text)),
];
for (const key of WEB_LINES.keys()) {
    if (!shared.some((line: Localized): boolean => line.ko === key)) throw new Error(`web-sync: "${key.slice(0, 40)}…" is no longer a shared line - update src/web-sync.ts`);
}

/** A shared line already in one language (the hero's summary arrives as text): the site's line in that language. */
const byText: ReadonlyMap<string, string> = new Map<string, string>(
    shared.flatMap((line: Localized): [string, string][] => {
        const swapped: Localized | undefined = WEB_LINES.get(line.ko);
        return swapped === undefined ? [] : [[`ko\u0000${line.ko}`, swapped.ko], [`en\u0000${line.en}`, swapped.en]];
    }),
);
export const webLine = (text: string, lang: "ko" | "en"): string => byText.get(`${lang}\u0000${text}`) ?? text;

/**
 * The Korean home page's career cards in the site's own words (WEB-SYNC-V352, 12-22), by the project's slug: the submitted
 * résumé's and portfolio's confirmed lines (v3.5.2), public projects only. A card with none here keeps the shared lines
 * (src/profile.ts), and so do the decks; WEB_CARDS_EN below holds the English page's cards. The figures are the project pages' own: RES's map switch
 * (2026-08-19) and DOM nodes (res-client.md), one 1006×1674 grid's frame (robot-runtime.md), six robots at a median RTF of
 * 1.009, PRR's reply codes, its 103 API tests and the 21 procedure tests, each told apart.
 */
export interface WebCard {
    readonly summary?: string;
    readonly points?: readonly string[];
}
const WEB_CARDS: Readonly<Record<string, WebCard>> = {
    res: {
        summary:
            "로봇 상태 확인 → 주행 기록 조회 → 구간 재생을 한 흐름으로 잇는 로봇 엔지니어링·운영 도구. 단독으로 기획·설계한 뒤 구현했으며, React 코드베이스 하나로 웹·Electron·Android를 지원.",
        points: [
            "화면·기능·인터페이스·상태·예외를 한 ID 체계로 잇는 명세 체계 단독 기획·설계",
            "로봇 런처, 2D 지도·3D 월드 대시보드, P·R·N·D 기어가 안전 잠금을 겸하는 원격 운전, 주행 이력·통계 화면과 NestJS·PostgreSQL 관리 서버 구현",
            "스트림 반영을 50 ms 단위로 묶어 지도 화면 전환 5.2초 → 약 0.25초, 3D 캔버스 정리 경로 수정으로 잔존 DOM 노드 1,408 → 0",
            "GUI 자동 테스트 1,600여 건(Vitest·Testing Library) 작성",
        ],
    },
    "robot-runtime": {
        summary:
            "로봇마다 하나씩 붙어 ROS 2 로봇을 REST·WebSocket·MQTT API로 제공하는 로봇 제어 서버. 가상 로봇 제어 서버 VRR은 C++17, 실물 로봇 제어 서버 PRR은 C#·ASP.NET Core 기반.",
        points: [
            "VRR: 주행 명령·기록(core)과 스트리밍(stream)을 두 프로세스로 나누고 REST 엔드포인트 93개와 스트림 23종 설계·구현, GoogleTest 127건 작성",
            "VRR: 지도 격자 한 장(1006×1674)을 deflate로 압축해 3.63 → 0.16 MB, 서버 인코딩 54.1 → 4.4 ms",
            "VRR: 로봇 1대 = 컨테이너 1개 = Gazebo 월드 1개로 격리, 서버 한 대에서 시뮬레이션 로봇 6대 동시 주행(RTF 중앙값 1.009) · 배치·네트워크·배포는 팀 DevOps 담당",
            "PRR: VRR과 같은 API의 실물 로봇 측. 구동 활성화·비활성화·고장 해제 명령의 응답 규약(수락 200·거절 409·시간 초과 504·장치 없음 503) 작성, 시험 103건(JSON 계약 93건·구조/연동 경계 10건) 작성·실행",
            "PRR: 주행 기록용 MSSQL 테이블 8개·TVP 1종·Stored Procedure 4종 작성과 임시 DB 시험 21건 수행, C++ HAL에서 CAN·RS485·원격 I/O를 장치별 경계로 분리",
        ],
    },
    "ros-rcs": {
        summary:
            "지도·센서·경로·로봇 상태와 원격 지시를 한 화면에 둔 3D 로봇 관제 콘솔. MQTT 브로커에 WebSocket으로 직접 연결하고, AI 탭에서 자연어로 주행을 지시.",
        points: [
            "AI 탭: 자연어 지시 → 외부 채팅 서버(로컬 LLM) → navigate_to_poses MCP 도구 호출로 경유점 4곳 주행, 콘솔은 지시·결과·주행 진행을 한 타임라인으로 표시",
            "3D 지도에서 책상이 두 겹으로 보이던 문제의 원인 규명·수정: 렌더링 화면과 실제 벽면 좌표를 겹쳐 비교하고 격자 변경 시 메시 재생성",
            "운영 화면이 ROS에 종속되지 않도록 브라우저의 MQTT.js로 브로커와 직접 통신하는 구조 설계",
            "경유점 주행·취소·초기 위치 설정·가상 조이스틱 제어, 단일 React 코드베이스를 웹과 Electron에서 공용으로 사용",
        ],
    },
    "ros-amr-navigation": {
        summary:
            "navigation2를 설정해 쓰는 대신 코스트맵, 전역·지역 경로 생성, 행동 트리(BT) 내비게이터, 복구, 모션 제어를 C++17로 자체 구성한 ROS 2 Humble 내비게이션 스택.",
        points: [
            "경로 생성·행동·복구·모션 제어 책임을 ROS 2 인터페이스로 나눈 패키지 17개를 단독 설계 후 구현, SLAM·위치 추정은 slam_toolbox에 위임",
            "액션·서비스·메시지 16종을 자체 정의하되, 액션 이름과 결과·피드백 규격은 navigation2와 호환되도록 설계",
            "대기·후진·회전 순으로 복구 동작을 수행하고 복구 4회 시 목표 중단, GoogleTest 28건(미지 목표 주행 9건·공간 분할 19건)",
            "Qt 6 운영 앱, MQTT 로봇 API, 채팅 명령을 규칙으로 해석해 주행으로 연결하는 명령 처리기 개발(로컬 LLM은 안내 응답만 하고 명령은 실행하지 않음)",
        ],
    },
    "mn-transport-analysis": {
        summary: "K사 수송 차량 운행 DB(MSSQL)를 Python·Pandas ETL로 정제해 OEE·CTE·FEE 세 가지 효율 지표와 리포트를 자동 산출하는 분석 시스템.",
        points: [
            "차량 GPS 좌표·임무 시작/종료 시각 등 운행 기록을 반복 분석용 표준 데이터(JSON/JSONL)로 정제하는 ETL과 단계별 데이터 검증 규칙 구현",
            "OEE(종합 가동 효율)·CTE(운행 주기 효율)·FEE(재무 효율) 산출 로직과 리포트 자동화로 반복 분석의 재현성 확보",
        ],
    },
    "ros-vehicle-control": {
        summary: "Raspberry Pi의 ROS 2에서 SocketCAN 차량 제어, UART 센서 입력, 자율·추종 주행을 잇는 골프 카트 시스템 개발. 골프장 실차 주행 시험까지 수행.",
    },
    "wavem-delivery-trial": {
        points: [
            "외부 TCP/IP 관제 서버 명령을 ROS 2 작업으로 변환하고 실행 순서와 상태 전이를 관리하는 통합 컨트롤러 개발",
            "React·네이버 지도 SDK 관제 웹으로 차량 GPS 위치와 작업 현황을 실시간 표시, Ubuntu 스크립트 중심이던 시험 과정을 웹 화면으로 간소화",
            "실내 시험용 MQTT 관제 인터페이스·메시지 규격 정의, Docker 기반 통합 실행 환경 구축과 단계별 예외 처리·로깅 정리",
        ],
    },
    "wavem-ugv": {
        points: [
            "센서·위치 데이터를 태블릿 관제로 전송하고 작업 명령과 수동 조작을 ROS 2 명령으로 변환하는 MQTT 브리징 구현",
            "지도 하단 양 끝점의 경위도로 회전각을, 기준점 2개로 축별 m/px를 구하는 GPS → SLAM 좌표 정합 노드 개발",
            "launch 자동화와 파라미터 체계화로 개발·시험·실차 실행 환경을 일원화",
        ],
    },
};
/** The same cards on the English home page, line by line with WEB_CARDS: the same slugs, and as many points on each. */
const WEB_CARDS_EN: Readonly<Record<string, WebCard>> = {
    res: {
        summary:
            "A robot engineering and operations tool that joins checking a robot's state, looking up its run history and replaying a stretch of a run in one flow. Planned and designed alone, then built; one React codebase serves the web, Electron and Android.",
        points: [
            "Planned and designed alone: a specification system that ties screens, features, interfaces, states and exceptions into one ID scheme",
            "Built the robot launcher, a 2D map and 3D world dashboard, teleoperation whose P·R·N·D gear doubles as the safety lock, run history and statistics screens, and the NestJS and PostgreSQL management server",
            "Stream updates batched every 50 ms: switching between map screens went from 5.2 s to about 0.25 s; fixing the 3D canvas clean-up path took leftover DOM nodes from 1,408 to 0",
            "Some 1,600 automated GUI tests written (Vitest, Testing Library)",
        ],
    },
    "robot-runtime": {
        summary:
            "A robot control server, one per robot, that opens a ROS 2 robot over REST, WebSocket and MQTT. VRR, the virtual-robot control server, is built on C++17; PRR, the real-robot control server, on C# and ASP.NET Core.",
        points: [
            "VRR: drive commands and run logging (core) and streaming (stream) split into two processes; 93 REST endpoints and 23 streams designed and built, 127 GoogleTest tests written",
            "VRR: one map grid (1006×1674) compressed with deflate, 3.63 → 0.16 MB, server encoding 54.1 → 4.4 ms",
            "VRR: isolated as one robot = one container = one Gazebo world, with six simulated robots driving at once on one server (median RTF 1.009) · layout, networking and deployment by the team's DevOps",
            "PRR: the real-robot side of the same API as VRR. Reply contract written for the drive enable, disable and fault-reset commands (accepted 200, refused 409, timed out 504, no device 503); 103 tests written and run (93 on the JSON contract, 10 on structure and integration boundaries)",
            "PRR: 8 MSSQL tables, one TVP and four stored procedures written for run records, with 21 tests run on a temporary database; CAN, RS485 and remote I/O kept behind separate device boundaries in the C++ HAL",
        ],
    },
    "ros-rcs": {
        summary:
            "A 3D robot operations console with the map, sensors, path, robot status and remote commands on one screen. It connects straight to the MQTT broker over WebSocket, and its AI tab takes driving orders in natural language.",
        points: [
            "AI tab: a natural-language order → an external chat server (local LLM) → a navigate_to_poses MCP tool call drives four waypoints; the console shows the order, the result and the drive's progress on one timeline",
            "Found and fixed why desks appeared doubled on the 3D map: compared the rendered screen with the real wall coordinates laid over it, and rebuilt the mesh when the grid changes",
            "Designed the operator screen not to depend on ROS: MQTT.js in the browser talks to the broker directly",
            "Waypoint driving, cancel, initial pose and a virtual joystick; one React codebase shared by the web and Electron",
        ],
    },
    "ros-amr-navigation": {
        summary:
            "A ROS 2 Humble navigation stack that, instead of configuring navigation2, has its own costmap, global and local planning, behavior-tree (BT) navigator, recovery and motion control in C++17.",
        points: [
            "17 packages, designed alone and then built, that divide planning, behavior, recovery and motion control along ROS 2 interfaces; SLAM and localization are left to slam_toolbox",
            "16 actions, services and messages of its own, with action names and the result and feedback formats designed to stay compatible with navigation2",
            "Recovery waits, backs up, then spins, and the goal is stopped at four recoveries; 28 GoogleTest tests (9 on unknown-goal driving, 19 on space segmentation)",
            "A Qt 6 operations app, an MQTT robot API, and a command processor that reads chat commands by rules and turns them into drives (the local LLM only answers with guidance and never runs a command)",
        ],
    },
    "mn-transport-analysis": {
        summary:
            "An analysis system that cleans client K's transport fleet trip database (MSSQL) with a Python and Pandas ETL and automatically produces three efficiency metrics, OEE, CTE and FEE, and their reports.",
        points: [
            "An ETL that cleans trip records, such as vehicle GPS positions and mission start and end times, into standard data (JSON/JSONL) for repeated analysis, with data validation rules at each stage",
            "OEE (overall equipment effectiveness), CTE (cycle time efficiency) and FEE (financial efficiency) calculations and automated reports, so repeated analysis is reproducible",
        ],
    },
    "ros-vehicle-control": {
        summary:
            "A golf cart system in ROS 2 on a Raspberry Pi that joins SocketCAN vehicle control, UART sensor input, and autonomous and follow-me driving. Carried through to driving trials with the real cart on a golf course.",
    },
    "wavem-delivery-trial": {
        points: [
            "An integrated controller that turns commands from an external TCP/IP control server into ROS 2 tasks and manages their order and state transitions",
            "A control web app on React and the Naver Maps SDK that shows the vehicle's GPS position and job status live, replacing a test routine built around Ubuntu scripts with a simpler web screen",
            "An MQTT control interface and message format defined for indoor tests, a Docker-based run environment for the whole system, and error handling and logging put in order at each stage",
        ],
    },
    "wavem-ugv": {
        points: [
            "MQTT bridging that sends sensor and position data to the tablet and turns work orders and manual control into ROS 2 commands",
            "A GPS → SLAM alignment node that takes the rotation angle from the two ends of the map's bottom edge and metres per pixel for each axis from two reference points",
            "Launch automation and parameter management keeping development, test and vehicle environments the same",
        ],
    },
};
const careerSlugs: ReadonlySet<string | undefined> = new Set(CAREER.flatMap((career) => career.projects.map((project) => project.slug)));
for (const slug of [...Object.keys(WEB_CARDS), ...Object.keys(WEB_CARDS_EN), ...Object.keys(WEB_KOREAN_NAMES)]) {
    if (!careerSlugs.has(slug)) throw new Error(`web-sync: no career project "${slug}" for its card - update src/web-sync.ts`);
}

// The English cards tell what the Korean ones tell: the same slugs, and as many points on each.
for (const slug of new Set([...Object.keys(WEB_CARDS), ...Object.keys(WEB_CARDS_EN)])) {
    const [korean, english] = [WEB_CARDS[slug], WEB_CARDS_EN[slug]];
    if (korean?.points?.length !== english?.points?.length || (korean?.summary === undefined) !== (english?.summary === undefined)) {
        throw new Error(`web-sync: the Korean and English cards of "${slug}" do not match - update src/web-sync.ts`);
    }
}

/** A career card's summary and points as the site shows them in a language. */
export function webCard(job: CareerProject, lang: "ko" | "en"): { readonly summary: string; readonly points: readonly string[] } {
    const own: WebCard | undefined = job.slug !== undefined ? (lang === "ko" ? WEB_CARDS : WEB_CARDS_EN)[job.slug] : undefined;
    return { summary: own?.summary ?? webText(job.summary)[lang], points: own?.points ?? job.points.map((point: Localized): string => webText(point)[lang]) };
}

/** The cards' order where it differs from the shared one: the trip data cleaned and measured, then linked to the dispatch engine. */
const WEB_JOB_ORDER: readonly string[] = ["mn-transport-analysis", "mn-fms-dispatch"];
export function webJobs(jobs: readonly CareerProject[]): readonly CareerProject[] {
    const at = (job: CareerProject): number => WEB_JOB_ORDER.indexOf(job.slug ?? "");
    if (!jobs.every((job: CareerProject): boolean => at(job) !== -1)) return jobs;
    return [...jobs].sort((a: CareerProject, b: CareerProject): number => at(a) - at(b));
}

/** The research & side projects' order on the site: the ROS 2 packages, newest question first, then the rest in their own order. */
const WEB_SIDE_ORDER: readonly string[] = ["ros-with-ai", "ros-slam-mapper", "ros-follow-navigation", "ros-teleop-twist", "ros-mqtt-bridge"];
export function webSide<T>(items: readonly T[], slugOf: (item: T) => string): T[] {
    const at = (item: T): number => {
        const found: number = WEB_SIDE_ORDER.indexOf(slugOf(item));
        return found === -1 ? WEB_SIDE_ORDER.length : found;
    };
    return [...items].sort((a: T, b: T): number => at(a) - at(b));
}

/**
 * The site's skills (WEB-SYNC-V352, English 12-23): the submitted portfolio's areas, robotics first. The coding assistants are told
 * in the AI section alone, and the JVM work stays on its own project's page. The lines that show an area are the shared
 * ones, less those that name either; k3s is told with whose part is whose.
 */
const word = (text: string): SkillIcon => ({ word: text });
const tile = (id: string): SkillIcon => ({ tile: `https://skillicons.dev/icons?i=${id}` });
const logo = (id: string): SkillIcon => ({ logo: `https://cdn.simpleicons.org/${id}` });
/** A shared area's lines whose page is not among `without`, as they stand in src/profile.ts. */
const evidenceOf = (area: SkillArea, without: readonly string[] = []): readonly SkillEvidence[] => {
    const lines: readonly SkillEvidence[] | undefined = SKILL_GROUPS.find((group) => group.id === area)?.evidence;
    if (lines === undefined) throw new Error(`web-sync: no skill area "${area}" in src/profile.ts SKILL_GROUPS`);
    return lines.filter((line: SkillEvidence): boolean => line.slug === undefined || !without.includes(line.slug));
};
/** The shared stacks' "Kubernetes" as the site tells it (PO 12-23): k3s, laid out and deployed by the team's DevOps. */
const WEB_STACK: ReadonlyMap<string, { readonly label: Localized; readonly icon: SkillIcon }> = new Map([
    ["Kubernetes", { label: { ko: "k3s (배포는 팀 DevOps)", en: "k3s (deployed by the DevOps team)" }, icon: logo("k3s") }],
]);
const shownStacks: ReadonlySet<unknown> = new Set(CAREER.flatMap((career) => career.projects.flatMap((project) => [...project.stack, ...(project.layers ?? []).flatMap((layer) => layer.items)])));
for (const item of WEB_STACK.keys()) {
    if (!shownStacks.has(item)) throw new Error(`web-sync: no career card has "${item}" in its stack - update src/web-sync.ts`);
}
/** A stack item's name and logo on the site's cards. */
export const webStack = (item: string, lang: "ko" | "en"): { readonly label: string; readonly icon: SkillIcon } => {
    const own = WEB_STACK.get(item);
    return own === undefined ? { label: item, icon: stackIcon(item) } : { label: own.label[lang], icon: own.icon };
};
const ko = (text: string): Localized => ({ ko: text, en: "" });
const area = (id: SkillArea, title: string, level: string, evidence: readonly SkillEvidence[], items: readonly (readonly [string, SkillIcon])[], strong: readonly string[]): ModeSkillGroup => ({
    id,
    title,
    level: ko(level),
    evidence,
    items: items.map(([label, icon]) => ({ label, icon, emphasized: strong.includes(label) })),
});
const WEB_SKILLS_KO: readonly ModeSkillGroup[] = [
    area(
        "robotics",
        "Systems & Robotics",
        "실차와 시뮬레이션 환경에서 3년 이상 ROS 2 로봇 소프트웨어 개발. 내비게이션 스택을 처음부터 단독 설계해 구현하고, 차량·센서 인터페이스와 관제 연동 담당.",
        evidenceOf("robotics"),
        [
            ["ROS 2", stackIcon("ROS 2")],
            ["Nav2", word("NAV")],
            ["Gazebo", word("GZ")],
            ["SLAM", word("SLAM")],
            ["C++17", stackIcon("C++17")],
            ["Python", stackIcon("Python")],
            ["Linux", tile("linux")],
            ["Raspberry Pi", tile("raspberrypi")],
            ["CAN", word("CAN")],
            ["UART", word("UART")],
        ],
        ["ROS 2", "C++17"],
    ),
    area(
        "backend",
        "Backend & Data",
        "로봇 데이터를 관리하는 서버를 도메인 모델과 API 설계부터 구현까지 담당, 운행 데이터 적재·검증 파이프라인 구축.",
        evidenceOf("backend", ["pictomaker"]),
        [
            ["REST API", word("REST")],
            ["MQTT", stackIcon("MQTT")],
            ["WebSocket", word("WS")],
            ["NestJS", stackIcon("NestJS")],
            ["PostgreSQL", stackIcon("PostgreSQL")],
            ["MSSQL", stackIcon("MSSQL")],
            ["Pandas", stackIcon("Pandas")],
        ],
        ["NestJS", "PostgreSQL", "MSSQL"],
    ),
    area(
        "frontend",
        "Frontend & 3D",
        "운영자와 엔지니어를 위한 관제 대시보드·원격 운전·엔지니어링 도구를 React·Three.js로 개발.",
        evidenceOf("frontend"),
        [
            ["TypeScript", stackIcon("TypeScript")],
            ["React", stackIcon("React")],
            ["Three.js", stackIcon("Three.js")],
            ["Electron", stackIcon("Electron")],
        ],
        ["TypeScript", "React", "Three.js"],
    ),
    area(
        "ai",
        "Infra & LLM",
        "제품의 실행 환경을 컨테이너로 구성하고, 로컬 LLM과 MCP 도구 호출을 로봇 기능으로 연결.",
        [
            { text: ko("가상 로봇 제어 서버 VRR의 서버·실행 이미지·빌드 담당 · k3s 배치·네트워크·클러스터 배포는 팀 DevOps 담당"), slug: "robot-runtime" },
            { text: ko("배송 차량 실증의 Docker 기반 통합 실행 환경 구축"), slug: "wavem-delivery-trial" },
            { text: ko("RCS AI 탭: 자연어 지시를 외부 채팅 서버의 로컬 LLM(Ollama)이 해석해 MCP 도구 호출로 로봇에 주행 목표 전달"), slug: "ros-rcs" },
            ...evidenceOf("ai", ["ros-rcs", "res"]),
        ],
        [
            ["Docker", stackIcon("Docker")],
            ["k3s (배포는 팀 DevOps)", logo("k3s")],
            ["Git", tile("git")],
            ["MCP", stackIcon("MCP")],
            ["Ollama", stackIcon("Ollama")],
        ],
        [],
    ),
];
const en = (text: string): Localized => ({ ko: "", en: text });
/** The same areas on the English page, in the order of WEB_SKILLS_KO: `area` takes a Korean level, so the English one is set over it. */
const WEB_SKILLS_EN: readonly ModeSkillGroup[] = [
    {
        ...area(
            "robotics",
            "Systems & Robotics",
            "",
            evidenceOf("robotics"),
            [
                ["ROS 2", stackIcon("ROS 2")],
                ["Nav2", word("NAV")],
                ["Gazebo", word("GZ")],
                ["SLAM", word("SLAM")],
                ["C++17", stackIcon("C++17")],
                ["Python", stackIcon("Python")],
                ["Linux", tile("linux")],
                ["Raspberry Pi", tile("raspberrypi")],
                ["CAN", word("CAN")],
                ["UART", word("UART")],
            ],
            ["ROS 2", "C++17"],
        ),
        level: en(
            "Over three years of ROS 2 robot software on real vehicles and in simulation. Designed a navigation stack alone from scratch and built it; responsible for vehicle and sensor interfaces and for links to fleet control.",
        ),
    },
    {
        ...area(
            "backend",
            "Backend & Data",
            "",
            evidenceOf("backend", ["pictomaker"]),
            [
                ["REST API", word("REST")],
                ["MQTT", stackIcon("MQTT")],
                ["WebSocket", word("WS")],
                ["NestJS", stackIcon("NestJS")],
                ["PostgreSQL", stackIcon("PostgreSQL")],
                ["MSSQL", stackIcon("MSSQL")],
                ["Pandas", stackIcon("Pandas")],
            ],
            ["NestJS", "PostgreSQL", "MSSQL"],
        ),
        level: en("Servers that manage robot data, from the domain model and API design through implementation, and pipelines that load and validate trip data."),
    },
    {
        ...area(
            "frontend",
            "Frontend & 3D",
            "",
            evidenceOf("frontend"),
            [
                ["TypeScript", stackIcon("TypeScript")],
                ["React", stackIcon("React")],
                ["Three.js", stackIcon("Three.js")],
                ["Electron", stackIcon("Electron")],
            ],
            ["TypeScript", "React", "Three.js"],
        ),
        level: en("Fleet dashboards, teleoperation and engineering tools for operators and engineers, built in React and Three.js."),
    },
    {
        ...area(
            "ai",
            "Infra & LLM",
            "",
            [
                { text: en("VRR, the virtual-robot control server: its server, runtime image and builds · k3s layout, networking and cluster deployment by the team's DevOps"), slug: "robot-runtime" },
                { text: en("A Docker-based run environment for the whole system in the delivery vehicle trial"), slug: "wavem-delivery-trial" },
                { text: en("RCS AI tab: a local LLM (Ollama) on an external chat server reads a natural-language order and sends the robot a drive goal through an MCP tool call"), slug: "ros-rcs" },
                ...evidenceOf("ai", ["ros-rcs", "res"]),
            ],
            [
                ["Docker", stackIcon("Docker")],
                ["k3s (deployed by the DevOps team)", logo("k3s")],
                ["Git", tile("git")],
                ["MCP", stackIcon("MCP")],
                ["Ollama", stackIcon("Ollama")],
            ],
            [],
        ),
        level: en("Sets up products' run environments in containers, and connects local LLMs and MCP tool calls to robot features."),
    },
];
/** The skills in a language: the same areas in the same order. */
export const webSkills = (lang: "ko" | "en"): readonly ModeSkillGroup[] => (lang === "ko" ? WEB_SKILLS_KO : WEB_SKILLS_EN);
if (WEB_SKILLS_KO.map((group) => group.id).join() !== WEB_SKILLS_EN.map((group) => group.id).join()) {
    throw new Error("web-sync: the Korean and English skills do not show the same areas");
}
for (const lang of ["ko", "en"] as const) {
    for (const group of webSkills(lang)) {
        const told: string = [group.level[lang], ...group.evidence.map((line: SkillEvidence): string => webText(line.text)[lang]), ...group.items.map((item) => item.label)].join(" ");
        if (/Claude|Codex|Copilot|Spring|Kotlin|JNI/.test(told)) throw new Error(`web-sync: the ${lang} skills area "${group.title}" names a coding assistant or the JVM work`);
    }
}
