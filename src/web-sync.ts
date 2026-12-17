// The public site's own words where they differ from the shared data (V34-WEB1, 2026-12-15): the AI workflow in two
// flows, the deployment and development environment, and a few corrected lines. The decks and the résumé read
// src/profile.ts, src/modes.ts and src/testing.ts too, so their lines stay as they are there and the site swaps them
// here (webText) - nothing printed changes with the site. Korean only for the new parts: the English pages keep their
// former sections (no new English copy in this round).
//
// The flows follow the submitted portfolio's AI page (roles, groups, badges, the four build sessions) in the site's
// own HTML and CSS. The logos are local files under public/icons/ai/ (no CDN): OpenAI, Gemini, Claude and Codex are
// Lobe Icons static SVGs (@lobehub/icons-static-svg 1.107.0, MIT; the size and style attributes dropped, the Codex one
// without its white backdrop), Antigravity a transparent PNG drawn from the same set's SVG (its mask and filters do not
// render everywhere), Orca the app's own icon (EXIF and XMP stripped), and the browser glyph drawn for the portfolio.
import type { Localized } from "./profile";
import { AI_PRACTICE, CAREER, SKILL_GROUPS } from "./profile";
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
 * The Korean About (V34-WEB6): the résumé's three sentences in place of the shared summary, opening on the signature
 * line (bold on the page, the rest plain). English keeps the shared summary; WEB_LINES still swaps its lines.
 */
export const ABOUT_KO: readonly [string, string, string] = [
    `${AI_SIGNATURE} — 문제 정의와 설계·검증 기준으로 제품을 완성하는 개발자입니다.`,
    "차량·로봇 제어와 관제, 운행 데이터 분석을 거쳐 실시간 서버와 운영·엔지니어링 도구를 기획·개발해 왔습니다.",
    "통신과 프로세스부터 화면·서버·데이터까지 연결하고, 실제 동작과 시험 결과를 확인하며 개선합니다.",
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
 * a server run in production), and the runtimes under their Korean names first. English stays as it was (no new
 * English this round). A line that is no longer in the shared data stops the
 * build (below), so a fix never silently falls away.
 */
const WEB_LINES: ReadonlyMap<string, Localized> = new Map<string, Localized>([
    [
        "React·TypeScript·Three.js 실시간 2D/3D 화면, NestJS·PostgreSQL과 C# .NET 9·ASP.NET Core·MSSQL API 서버, C++17·ROS 2 로봇 런타임, 차량 운행 데이터 ETL을 설계·개발합니다.",
        {
            ko: "React·TypeScript·Three.js 기반 실시간 2D/3D 화면과 NestJS·PostgreSQL API 서버, C++17·ROS 2 로봇 런타임과 운행 데이터 ETL을 개발합니다. C#·ASP.NET Core에서는 API 계약·공통 타입과 MSSQL 스키마·TVP·Stored Procedure를 작성하고 시험으로 검증했습니다.",
            en: "I design and build real-time 2D and 3D screens in React, TypeScript and Three.js, API servers in NestJS and PostgreSQL, a C++17 and ROS 2 robot runtime and an ETL for vehicle trip data; for the C# and ASP.NET Core real-robot control server I wrote the API contract, common types and tests and designed the MSSQL record path.",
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
            en: `PRR, the real-robot control server (C#, ASP.NET Core): the API spec, common types and ${PRR_TESTS.en} written; the MSSQL record path designed`,
        },
    ],
    [
        "응답 구조·오류 응답·스트림 이름을 공통 타입으로 정의, 시험 103건 중 93건이 JSON 계약 검증",
        {
            ko: `응답 구조·오류 응답·스트림 이름을 공통 타입으로 정의, API ${PRR_TESTS.ko} · MSSQL Stored Procedure 시험 21건 작성·실행`,
            en: `Response shapes, the error catalog and the stream names fixed as contract types; ${PRR_TESTS.en}`,
        },
    ],
]);

/** The line the site shows for a shared one. */
export const webText = (line: Localized): Localized => WEB_LINES.get(line.ko) ?? line;

/** The Korean feature names the home cards lead with (the abbreviation and English name in the title under it). */
export const WEB_KOREAN_NAMES: Readonly<Record<string, string>> = {
    res: "로봇 운영 도구",
    "robot-runtime": "로봇 제어 API",
    "ros-rcs": "3D 로봇 관제 콘솔",
};

// Every swapped line must still be in the shared data: the hero summary, a career card, a skill line or a test line.
const shared: readonly Localized[] = [
    ...MODE_OVERRIDES.default.summary,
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
