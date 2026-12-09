import type { Lang } from "./i18n";

/** Text in both languages. */
export type Localized = Readonly<Record<Lang, string>>;

export interface Link {
    readonly label: string;
    readonly href: string;
    readonly icon: "github" | "linkedin" | "blog" | "mail";
}

/** A screenshot on an experience card; with `video`, the screenshot is that clip's poster and the clip plays. */
export interface Shot {
    /** One picture, or one per language (a picture with words in it). */
    readonly src: string | Localized;
    readonly alt: Localized;
    /** A short silent screen recording (WebM), looping on the card while it is in view. */
    readonly video?: string;
    /** What the clip's first frame shows, where it differs from the clip (the PDF prints only the frame). */
    readonly still?: Localized;
    /** The card that says the material is withheld: its words are the picture's, so it gets no caption. */
    readonly withheld?: boolean;
}

/** A shot's picture in a language. */
export const shotSrc = (shot: Shot, lang: Lang): string => (typeof shot.src === "string" ? shot.src : shot.src[lang]);

/**
 * Work whose material the client keeps confidential: vehicle footage and control screens (the WaveM field
 * work), or operations data and analysis screens (client K's fleet).
 */
export type Nda = "footage" | "data";

/** The line icon on a withheld work's deck cover (WithheldCover.astro). */
export type CoverIcon = "transport" | "analytics" | "signal" | "map" | "ugv";
/** One fact on a withheld work's cover: a number or a name in large type, what it counts in small. */
export interface CoverFact {
    readonly value: string;
    readonly label: Localized;
}
/**
 * A withheld work's picture in the deck (jmkang 12-09: in the PDF the warning sign looked bad): the domain, a
 * line icon and two or three of the card's own public facts - never a screen, nothing the card does not say.
 */
export interface WithheldCover {
    readonly icon: CoverIcon;
    readonly domain: Localized;
    readonly facts: readonly CoverFact[];
    /** The company slide's small card: one fact. */
    readonly mini: CoverFact;
}

/** What is withheld, in full: read out with the badge on the project's data flow, and the deck's caption. */
export const NDA_NOTE: Readonly<Record<Nda, Localized>> = {
    footage: {
        ko: "고객사 보안 정책에 따라 실차 주행 영상과 관제 화면은 비공개",
        en: "On-site vehicle footage and control screens withheld under the client's security policy",
    },
    data: {
        ko: "고객사 보안 정책에 따라 운영 데이터와 분석 화면은 비공개",
        en: "The client's operations data and analysis screens withheld under its security policy",
    },
};

/**
 * A withheld work's picture: the warning sign and what is withheld, in either language (jmkang 12-08: the
 * sign on the card, as it was, instead of the flow on a blueprint with a badge).
 */
export const withheldShot = (nda: Nda): Shot => ({
    src: { ko: `/projects/confidential/${nda}-ko.webp`, en: `/projects/confidential/${nda}-en.webp` },
    alt: NDA_NOTE[nda],
    withheld: true,
});

/** A work card's pictures: its own, else the warning sign where the client withholds them. */
export const shotsOf = (project: CareerProject): readonly Shot[] => project.shots ?? (project.nda === undefined ? [] : [withheldShot(project.nda)]);

/** One stage of a project's main data flow, drawn as a box on its card. */
export interface FlowStep {
    readonly label: Localized;
    /** A topic, protocol or device under the label. */
    readonly sub?: string;
    /** The arrow to the next step goes both ways. */
    readonly both?: boolean;
    /** The part this project built, lit in the card's hue. */
    readonly key?: boolean;
}

/** A tool (drawn with its logo where there is one) or, localized, a plain word on a card's stack panel. */
export type StackItem = string | Localized;

/** One row of a work card's stack panel: a general area (로봇, Backend, Frontend, Database, Data, Infra, AI) and the technologies the project used in it. */
export interface StackLayer {
    readonly name: Localized;
    readonly items: readonly StackItem[];
}

/** One project done at a company. `slug` links it to a project page where that page exists in the language. */
export interface CareerProject {
    readonly title: Localized;
    /** The drawn tile when there are no shots: the ROS mark or an app window. */
    readonly mark: "ros" | "app";
    /** Screens from the project; the first is the card's picture, the rest can be flipped to. */
    readonly shots?: readonly Shot[];
    /** The main data flow, drawn in place of a picture when there are no shots. */
    readonly flow?: readonly FlowStep[];
    /** The stack by general area under the card's points (StackPanel), in place of the row of logos where it fits. */
    readonly layers?: readonly StackLayer[];
    /** Two or three short facts under the panel: the role, the scale, where it was proven - each from the project's page. */
    readonly meta?: readonly Localized[];
    /** The client keeps this work's material confidential: its card shows the warning sign (withheldShot), never a screen. */
    readonly nda?: Nda;
    /** Withheld work's cover in the deck, in place of the warning sign (the site keeps the sign). */
    readonly cover?: WithheldCover;
    /** "YYYY.MM – YYYY.MM"; left out where it isn't known. */
    readonly period?: string;
    readonly summary: Localized;
    readonly points: readonly Localized[];
    readonly stack: readonly string[];
    readonly slug?: string;
}

export interface Career {
    readonly company: Localized;
    readonly role: Localized;
    /** "YYYY-MM"; the length of service is counted from these, both months included. */
    readonly start: string;
    /** Left out while still there. */
    readonly end?: string;
    readonly summary: Localized;
    readonly projects: readonly CareerProject[];
}

export interface Education {
    readonly school: Localized;
    readonly degree: Localized;
    readonly period: string;
}

/**
 * How a skill is drawn: a whole tile from an icon set (the GitHub profile README's two sets), a
 * brand logo set on a drawn tile of the same look, or a word on that tile where there is no logo.
 */
export type SkillIcon =
    | { readonly tile: string }
    | { readonly logo: string }
    | { readonly word: string };

export interface Skill {
    readonly label: string;
    readonly icon: SkillIcon;
}

/** One line of proof under a skill area, linked to the work it comes from. */
export interface SkillEvidence {
    readonly text: Localized;
    /** The work project's page, where there is one. */
    readonly slug?: string;
}

/** An area under Skills: where I stand in one line, the work that shows it, and the tools. */
export interface SkillGroup {
    /** The anchor (#skills-<id>) and the menu entry under Skills. */
    readonly id: string;
    /** In English on both pages: technical terms stay as they are (jmkang 11-30). */
    readonly title: string;
    readonly level: Localized;
    readonly evidence: readonly SkillEvidence[];
    readonly items: readonly Skill[];
}

export const PROFILE = {
    name: { ko: "강준모", en: "Junmo Kang" } satisfies Localized,
    handle: "reidlo5135",
    /** jmkang's portfolio photo (12-09), cropped to head and shoulders - the site and the deck, never the résumé. */
    avatar: "/profile/avatar.webp",
    role: { ko: "Product Engineer", en: "Robotics Product Engineer" } satisfies Localized,
    /** The line above the home page's heading and the PDF's name. */
    eyebrow: "PRODUCTS, END TO END",
    /** Shown with the career year instead of the current employer (jmkang 12-09: for an applicant, the company now says nothing). */
    born: 1999,
    location: { ko: "경기 안양", en: "Anyang, Korea" } satisfies Localized,
    /** The home page's meta description. */
    description: {
        ko: "맡은 제품이 무엇이든 기획·설계부터 구현까지 End-to-End로 만듭니다. 지금은 로봇·모빌리티 제품을 ROS 2부터 서버·화면까지 개발하고, AI 에이전트를 역할별 팀으로 구성해 함께 일합니다.",
        en: "Robot software end to end: from planning and design to the code, from ROS through the back end to the front end, with AI agents working as a team.",
    } satisfies Localized,
};

/**
 * How long the career is, in months ("4년 차" · "year 4" is made from it): every month worked at least once, so a month two jobs
 * share counts once, from CAREER. The site, the PDF and the résumé all say the same.
 */
export function careerMonths(thisMonth: string): number {
    const nextMonth = (month: string): string => {
        const [year, number] = month.split("-").map(Number) as [number, number];
        return number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, "0")}`;
    };
    const worked: Set<string> = new Set();
    for (const career of CAREER) {
        const end: string = career.end ?? thisMonth;
        for (let month: string = career.start; month <= end; month = nextMonth(month)) worked.add(month);
    }
    return worked.size;
}

/** The career year from careerMonths. */
export function careerYear(lang: Lang, thisMonth: string): string {
    const year: number = Math.floor(careerMonths(thisMonth) / 12) + 1;
    return lang === "ko" ? `${year}년 차` : `year ${year}`;
}

/** "1999년생 · 4년 차" · "Born 1999 · year 4": the line under the name on the site and the PDF's cover. */
export function bornAndYear(lang: Lang, thisMonth: string): string {
    return lang === "ko" ? `${PROFILE.born}년생 · ${careerYear(lang, thisMonth)}` : `Born ${PROFILE.born} · ${careerYear(lang, thisMonth)}`;
}

export const LINKS: readonly Link[] = [
    { label: "GitHub", href: "https://github.com/reidlo5135", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/junmo-kang-b04812376", icon: "linkedin" },
    { label: "Blog", href: "https://reidlo-sw-develop.tistory.com/", icon: "blog" },
];

export const INTRO: Readonly<Record<Lang, readonly string[]>> = {
    // Two paragraphs (jmkang 12-08, from the Gemini review): the ID-scheme sentence now opens 명세에서
    // 코드까지 (SPEC_CHAIN.intro) and the AI-team one opens AI 협업 (AI_TEAM_INTRO).
    ko: [
        "지금까지 맡은 제품은 로봇·모빌리티였습니다. ROS 2(rclcpp·rclpy) 로봇 소프트웨어부터 로봇 데이터를 관리하는 백엔드 서버, 엔지니어링 도구·관제·원격 제어 화면까지 직접 설계하고 구현했고, 무엇을 만들지 정하는 기획부터 맡았습니다.",
        "화면은 정확한 사실만 보여주고, 조작은 직관적으로 반응해야 한다고 생각합니다. 주요 설계 판단은 다이어그램과 문서로 정리해, 함께 일하는 사람들이 같은 그림을 보며 협업할 수 있게 합니다.",
    ],
    en: [
        "I build robot software in ROS 2 (rclcpp and rclpy), along with the back-end servers that manage robot data and the screens people use for engineering, fleet control and teleoperation. I start at the question of what to build and carry it through design to working code.",
        "A screen should show only what is true, and a control should respond the way your hand expects. I put key design decisions into diagrams and documents so everyone on the team works from the same picture.",
    ],
};

/**
 * the data below is kept as it was - putting this back to true restores everything at once.
 *
 */
export const IEA_VISIBLE: boolean = false;

/** Which side of the work a showcase slide shows: its corner badge (the same words in both languages). */
export type ShowcaseArea = "REAL VEHICLE" | "OPERATOR UI" | "FIELD TEST" | "ROS 2 CORE" | "AI COMMAND";

/** One slide in the home page's showcase; `slug` links it to its project page. */
export interface Showcase {
    /** The picture, or the clip's poster where there is a clip. */
    readonly src: string;
    /** A silent clip that plays while its slide is in front (never by itself for reduced motion). */
    readonly video?: string;
    /** Where the showcase stops the clip, in seconds, when only its start makes the point. */
    readonly until?: number;
    readonly area: ShowcaseArea;
    readonly caption: Localized;
    /** One line of the work's key technology under the caption. */
    readonly keywords: Localized;
    readonly slug?: string;
}

/**
 * The slides that turn beside the intro, in this order: the vehicles on the ground and the screens people
 * run them from, in turn (jmkang 12-08). Slot 1 is the newest real machine - a new robot's footage goes
 * in at the top of this list. All pictures are 16:10.
 */
const SHOWCASE_ALL: readonly Showcase[] = [
    {
        src: "/projects/wavem/mgc.webp",
        video: "/projects/wavem/mgc.webm",
        area: "REAL VEHICLE",
        caption: { ko: "M사 자율·추종 주행 골프 카트 · 골프장 필드 실차 주행", en: "Client M golf cart · on-course driving trial" },
        keywords: { ko: "ROS 2 Humble · SocketCAN · PID · Ackermann · GPS · IMU", en: "ROS 2 Humble · SocketCAN · PID · Ackermann · GPS · IMU" },
        slug: "ros-vehicle-control",
    },
    {
        src: "/projects/res/dashboard-dark.webp",
        area: "OPERATOR UI",
        caption: { ko: "Robot Engineering Studio · 관제 대시보드", en: "Robot Engineering Studio · dashboard" },
        keywords: { ko: "React 19 · Three.js · 2D SLAM 지도 + 3D 월드 · NestJS", en: "React 19 · Three.js · 2D SLAM map + 3D world · NestJS" },
        slug: "res",
    },
    {
        src: "/projects/wavem/kec.webp",
        video: "/projects/wavem/kec.webm",
        area: "FIELD TEST",
        caption: { ko: "K사 반도체 특화 자율주행 배송 차량 · 사업장 실차 실증", en: "Client K delivery vehicle · on-site trial at a semiconductor plant" },
        keywords: { ko: "ROS 2 Humble · TCP/IP · MQTT · React · Docker", en: "ROS 2 Humble · TCP/IP · MQTT · React · Docker" },
        slug: "wavem-delivery-trial",
    },
    {
        src: "/projects/amr/rviz.webp",
        area: "ROS 2 CORE",
        caption: { ko: "자체 AMR 내비게이션 스택 · RViz2", en: "My own AMR navigation stack · RViz2" },
        keywords: { ko: "C++17 · 코스트맵 · A* · BehaviorTree.CPP · slam_toolbox", en: "C++17 · costmap · A* · BehaviorTree.CPP · slam_toolbox" },
        slug: "ros-amr-navigation",
    },
    {
        src: "/projects/rcs/ai.webp",
        video: "/projects/rcs/ai.webm",
        // The chat line, the tool call's answer and the robot setting off (jmkang 12-08); the full 73 s loop is on the page.
        until: 24,
        area: "AI COMMAND",
        caption: { ko: "Robot Control System · AI 탭 — 채팅 한 줄로 경유점 순회 주행", en: "Robot Control System · AI tab — a waypoint loop ordered in one chat line" },
        keywords: { ko: "Ollama · qwen3 8B · MCP 도구 호출 · MQTT.js · Three.js", en: "Ollama · qwen3 8B · MCP tool call · MQTT.js · Three.js" },
        slug: "ros-rcs",
    },
    {
        area: "OPERATOR UI",
        keywords: { ko: "React · NestJS · PostgreSQL", en: "React · NestJS · PostgreSQL" },
    },
    {
        area: "OPERATOR UI",
        keywords: { ko: "React · NestJS · PostgreSQL", en: "React · NestJS · PostgreSQL" },
    },
    {
        area: "OPERATOR UI",
        keywords: { ko: "React · Three.js · NestJS", en: "React · Three.js · NestJS" },
    },
    {
        area: "OPERATOR UI",
        keywords: { ko: "React · NestJS · PostgreSQL", en: "React · NestJS · PostgreSQL" },
    },
    {
        area: "OPERATOR UI",
        keywords: { ko: "React · Three.js · Gazebo", en: "React · Three.js · Gazebo" },
    },
];


/**
 * One way of working with AI agents, shown under the work projects as "AI 활용 / Working with AI": how
 * sessions are given roles and teams, how they debate and review each other, what the owner keeps.
 * To be written from the sessions themselves; an empty list hides the section, its menu entry and its
 * part of the PDF.
 */
export interface AiPractice {
    readonly title: Localized;
    readonly body: Localized;
    readonly points?: readonly Localized[];
}

export const AI_PRACTICE: readonly AiPractice[] = [
    {
        title: { ko: "역할별 멀티 세션 협업", en: "A team of sessions, one role each" },
        body: {
            ko: "Claude Code 세션마다 프론트엔드·백엔드·비전 등 역할을 나누어 맡기고, 세션 간 메시지로 요청과 응답을 주고받으며 하나의 목표를 분담합니다. 이 포트폴리오의 RES 시연 녹화도 프론트엔드 세션이 백엔드 세션에 시뮬레이션 로봇 배치를 요청해 함께 진행했습니다.",
            en: "Each Claude Code session gets a role (front end, back end, vision and so on), and the sessions split one goal between them, asking and answering each other in messages. The RES recordings in this portfolio were made that way: the screen session asked the back-end session to place the simulation robots.",
        },
    },
    {
        title: { ko: "화면은 Claude Design 시안부터", en: "Screens start as Claude Design mockups" },
        body: {
            ko: "새 화면은 목적·실데이터·판정 규칙·앱 토큰을 담은 브리프로 Claude Design 시안부터 받습니다. 고른 시안은 핸드오프(원본·명세·구현 프롬프트)로 저장소에 들이고, Claude Code가 그 기준으로 구현합니다. RES 홈은 핸드오프 반입 11분 뒤 구현됐습니다.",
            en: "A new screen starts as Claude Design mockups, from a brief carrying its purpose, real data, verdict rules and the app's tokens. The chosen mockup enters the repo as a handoff (source, spec, implementation prompt) and Claude Code builds to it. The RES home screen was built 11 minutes after its handoff landed.",
        },
    },
    {
        title: { ko: "문서 기반 의사결정", en: "Decisions live in documents" },
        body: {
            ko: "의사결정 기록과 설계 문서를 사내 위키에 관리하고, 각 세션은 해당 문서를 근거로 작업합니다. 작업이 끝나면 바뀐 결정과 그 근거를 문서와 커밋에 남깁니다.",
            en: "Decision records and design documents sit in the team wiki, and the sessions work from them. When a piece of work ends, what changed and why goes back into the documents and the commits.",
        },
    },
    {
        title: { ko: "외부 영향 작업의 단계별 승인", en: "Anything that leaves the machine is approved each time" },
        body: {
            ko: "실물 로봇 명령 전송, 위키 반영, 공개 저장소 push처럼 외부에 영향을 미치는 작업은 매번 직접 승인합니다. 작업 중 정립한 규칙(공유 체크아웃의 커밋 범위 등)은 세션 메모리에 기록해 다음 세션에서도 일관되게 이어갑니다.",
            en: "Sending to a real robot, writing to the wiki and pushing to a public repo each wait for my approval. Rules learned on the job (such as what a commit may touch in a shared checkout) go into session memory.",
        },
    },
    {
        title: { ko: "근거 기반 검증", en: "Proof, not reports" },
        body: {
            ko: "텍스트 보고가 아닌 스크린샷·실측 데이터·오버레이 비교로 직접 확인한 결과만 완료로 인정합니다. RCS 지도의 책상 이중 표시 문제(문제 해결 참고)도 화면을 실제 벽면과 겹쳐 보며 원인을 찾았습니다.",
            en: "Only what a screenshot, a measurement or an overlay shows counts as done. The doubled desks on the RCS map (see Troubleshooting) were found that way, by laying the screen over the real walls.",
        },
    },
    {
        title: { ko: "대규모 점검의 병렬 교차 검증", en: "Large checks run as many agents" },
        body: {
            ko: "저장소 전체 감사처럼 범위가 큰 점검은 여러 에이전트에 나눠 맡기고, 결과를 서로 교차 검증하게 합니다. 포트폴리오 PDF도 한·영 두 벌을 에이전트 6개가 나눠 검토했고, 지적 사항 중 다른 에이전트가 원본 해상도로 다시 확인한 것만 고쳤습니다.",
            en: "Large checks such as a repository audit are split across many agents that check each other's findings. Six agents reviewed this portfolio's two PDFs, and only findings another agent confirmed at full resolution were fixed.",
        },
    },
];

/**
 */
export const IEA_PROJECT: CareerProject = {
    mark: "app",
    shots: [
        {
        },
    ],
    summary: {
        ko: "로봇을 현장에 투입하기까지 필요한 모든 산출물(로봇 모델·파라미터·맵·월드·작업·시뮬레이션·하드웨어)을 단일 프로젝트 안에서 단계별로 제작하고, 버전을 관리해 릴리스로 패키징하는 엔지니어링 앱.",
        en: "An engineering app where everything a robot needs before it goes to site — robot model, parameters, map and world, tasks, simulation, hardware — is built stage by stage in one project, versioned, and bundled into releases.",
    },
    points: [
        {
            ko: "단계별 아티팩트 보드: 각 단계마다 작업본과 확정 버전을 분리 관리하고, 확정된 버전들을 모아 릴리스로 패키징",
            en: "A stage board of artifacts: each stage keeps a working copy and confirmed versions, and confirmed versions are bundled into a release",
        },
        {
            ko: "ROS 2 파라미터를 구동·센서·위치 추정·navigation2 계층으로 구조화해 노드와 토픽 흐름을 다이어그램으로 시각화하고 릴리스 간 변경점 비교",
            en: "ROS 2 parameters split into drive, sensor, localization and navigation2 layers, drawn as a diagram of nodes and topic flow, and compared between releases",
        },
        {
            ko: "2D 맵·3D 월드 편집, 경로 노드에 작업을 할당하는 작업 편집기, 텔레메트리 차트를 지원하는 시뮬레이션 환경 구축",
            en: "2D map and 3D world, a task editor that attaches tasks to path nodes, and simulation with telemetry charts",
        },
    ],
    stack: ["React 19", "Node.js", "C++17", "Three.js", "NestJS", "TypeORM", "PostgreSQL", "ROS 2 Jazzy", "navigation2", "Gazebo", "URDF", "WebSocket", "Node-API"],
    layers: [
        { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Jazzy", "navigation2", "Gazebo", "URDF"] },
        { name: { ko: "Backend", en: "Backend" }, items: ["Node.js", "NestJS", "C++17", "Node-API"] },
        { name: { ko: "Frontend", en: "Frontend" }, items: ["React 19", "TypeScript", "Three.js"] },
        { name: { ko: "Database", en: "Database" }, items: ["PostgreSQL", "TypeORM"] },
        { name: { ko: "Infra", en: "Infra" }, items: ["Docker"] },
    ],
};

/** The robot runtime package: one runtime per robot beside ROS 2; VRR is its simulation side, PRR its real-robot side (jmkang 12-09). */
const RUNTIME_PROJECT: CareerProject = {
    title: { ko: "Robot Runtime API", en: "Robot Runtime API" },
    slug: "robot-runtime",
    mark: "app",
    shots: [
        {
            src: "/projects/robot-runtime/runtime-deploy.webp",
            alt: {
                ko: "로봇 런타임 배치 — 엔지니어링 PC의 RES, 런타임 서버 PC의 Robot Runtime API와 ROS 2(navigation2 · slam_toolbox), 그 아래 시뮬레이션 몸체 또는 실물 로봇 H/W",
                en: "Runtime layout — RES on the engineering PC, the Robot Runtime API and ROS 2 (navigation2, slam_toolbox) on the runtime server PC, and below them a simulated body or real robot hardware",
            },
        },
        {
            src: "/projects/robot-runtime/k3s-pods.webp",
            alt: { ko: "Multi-Robot Pods on k3s — 로봇마다 Pod 하나, 런타임 서버 한 대에 시뮬레이션 로봇 6대", en: "Multi-robot pods on k3s — one pod per robot, six simulated robots on one runtime server" },
        },
    ],
    period: "2026.08 –",
    summary: {
        ko: "로봇마다 하나씩 붙어 ROS 2 로봇을 REST·WebSocket·MQTT API로 제공하는 로봇 런타임. 런타임 서버 PC에서 ROS 2(navigation2 · slam_toolbox)와 함께 동작하며, 시뮬레이션 로봇은 C++17 VRR, 실물 로봇은 C# · ASP.NET Core PRR로 구현.",
        en: "A robot runtime, one per robot, that opens a ROS 2 robot over REST, WebSocket and MQTT. It runs beside ROS 2 (navigation2, slam_toolbox) on a runtime server PC; simulated robots are served by VRR in C++17, real robots by PRR in C# and ASP.NET Core.",
    },
    points: [
        {
            ko: "C++17 런타임 VRR: 제어·주행 기록(core)과 스트리밍(stream)을 두 프로세스로 나누고 REST 엔드포인트 93개와 스트림 23종 설계·구현",
            en: "VRR, a C++17 runtime: control and run logging (core) apart from streaming (stream), with 93 REST endpoints and 23 streams",
        },
        {
            ko: "로봇 1대 = 컨테이너 1개 = Gazebo 월드 1개로 격리해 시뮬레이션 로봇 6대를 한 호스트에서 동시 최적화 주행(2026-10)",
            en: "One robot, one container, one Gazebo world: six simulated robots ran optimization drives side by side on one host (2026-10)",
        },
        {
            ko: "실물 로봇 런타임 PRR(C# · ASP.NET Core · MSSQL): 로봇 제어기 PC의 H/W Abstraction C++ SDK(CAN 드라이브·BMS·원격 I/O)를 브리지 노드로 ROS 2에 잇는 구성과, 구동 활성화·고장 해제 같은 실물 명령 API 구현",
            en: "PRR, the real-robot runtime (C#, ASP.NET Core, MSSQL): the robot controller PC's H/W Abstraction C++ SDK (CAN drives, BMS, remote I/O) joined to ROS 2 by a bridge node, and API commands for real hardware such as drive enable and fault reset",
        },
    ],
    stack: ["C++17", "C#", "ROS 2 Jazzy", "navigation2", "slam_toolbox", "Gazebo", ".NET 9", "ASP.NET Core", "MSSQL", "Docker", "Kubernetes", "MQTT"],
    layers: [
        { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Jazzy", "navigation2", "slam_toolbox", "Gazebo"] },
        { name: { ko: "Backend", en: "Backend" }, items: ["C++17", "Boost.Beast", "C#", ".NET 9", "ASP.NET Core", "MQTT", "Redis", "Kafka"] },
        { name: { ko: "Database", en: "Database" }, items: ["PostgreSQL", "MSSQL"] },
        { name: { ko: "Infra", en: "Infra" }, items: ["Docker", "Kubernetes"] },
    ],
    meta: [
        { ko: "VRR 커밋 581", en: "581 VRR commits" },
        { ko: "시뮬레이션 로봇 6대 동시 운용", en: "Six simulated robots at once" },
        { ko: "REST 93 · 스트림 23종", en: "93 REST endpoints · 23 streams" },
    ],
};

/** Newest company first; an empty list hides the section. */
export const CAREER: readonly Career[] = [
    {
        company: { ko: "(주)엠엑스온", en: "MX On Co., Ltd." },
        role: { ko: "Robotics Product Engineer", en: "Robotics Product Engineer" },
        // 확인 필요: 입사 월. 모빌리티네트웍스가 2026-01 에 끝나고 첫 프로젝트가 2026-03 에 시작해서 2026-02 로 두었다.
        start: "2026-02",
        summary: {
            ko: "로봇 엔지니어링 도구와 관제·원격 운전 화면부터 로봇 쪽 런타임 서버, AMR 내비게이션 스택까지 기획·설계·구현 전 과정을 맡고 있습니다.",
            en: "I own robot engineering tools, fleet control and teleoperation screens, the robot-side runtime servers and the AMR navigation stack beneath them, from planning to implementation.",
        },
        projects: [
            ...(IEA_VISIBLE ? [IEA_PROJECT] : []),
            RUNTIME_PROJECT,
            {
                title: { ko: "Robot Engineering Studio (RES)", en: "Robot Engineering Studio (RES)" },
                mark: "app",
                shots: [
                    {
                        src: "/projects/res/tour.webp",
                        video: "/projects/res/tour.webm",
                        alt: { ko: "RES — 경로 주행 대시보드 및 키보드 원격 운전 시연(영상)", en: "RES — a robot on its route, then driven by keyboard (video)" },
                        still: { ko: "RES — 2D 지도·3D 월드와 주행 지표를 함께 보는 경로 주행 대시보드", en: "RES — the route dashboard: 2D map, 3D world and drive metrics on one screen" },
                    },
                    { src: "/projects/res/route.webp", alt: { ko: "RES 경로 — ROUTE#144 (Curvature Ladder, 67노드)", en: "RES routes — ROUTE#144 (curvature ladder, 67 nodes)" } },
                    { src: "/projects/res/statistics.webp", alt: { ko: "RES 통계 — 1,519회 주행 지표 카드", en: "RES statistics — metric cards over 1,519 runs" } },
                    { src: "/projects/res/dashboard-dark.webp", alt: { ko: "RES 관제 대시보드", en: "RES dashboard" } },
                    { src: "/projects/res/launcher-dark.webp", alt: { ko: "RES 로봇 런처", en: "RES fleet launcher" } },
                    { src: "/projects/res/teleop.webp", alt: { ko: "RES 원격 운전", en: "RES teleoperation" } },
                    { src: "/projects/res/world-editor.webp", alt: { ko: "RES 월드 편집기", en: "RES world editor" } },
                ],
                period: "2026.08 – 2026.10",
                summary: {
                    ko: "여러 대의 ROS 2·navigation2 로봇을 한 곳에서 관제·시운전·원격 운전하는 엔지니어링·운영 도구. 단일 GUI 코드베이스로 웹·데스크톱·모바일을 모두 지원.",
                    en: "An engineering and operations tool to monitor, commission and teleoperate many ROS 2 and navigation2 robots from one place, with one GUI source shipped to web, desktop and mobile.",
                },
                points: [
                    {
                        ko: "화면·기능·인터페이스·상태·예외를 한 ID 체계로 잇는 명세·설계 문서 단독 기획·작성",
                        en: "Sole author of the specifications and design documents, which tie screens, features, interfaces, states and exceptions into one ID scheme",
                    },
                    {
                        ko: "로봇 런처, 2D 지도·3D 월드 대시보드, 기어가 안전 잠금을 겸하는 원격 운전 콕핏, 주행 이력·통계·파라미터 자동 튜닝 구현",
                        en: "Fleet launcher, 2D map and 3D world dashboard, a teleoperation cockpit where the gear is the safety gate, run history, statistics and automatic parameter tuning",
                    },
                    {
                        ko: "NestJS·PostgreSQL 관리 서버와 SLAM 지도를 3D 월드로 바꾸는 빌더 개발",
                        en: "A NestJS and PostgreSQL management server, and a package that turns a SLAM map into a 3D world",
                    },
                ],
                stack: ["React 19", "Node.js", "Three.js", "NestJS", "PostgreSQL", "Electron", "Capacitor"],
                layers: [
                    { name: { ko: "Backend", en: "Backend" }, items: ["Node.js", "NestJS"] },
                    { name: { ko: "Frontend", en: "Frontend" }, items: ["React 19", "TypeScript", "Three.js", "Electron", "Capacitor"] },
                    { name: { ko: "Database", en: "Database" }, items: ["PostgreSQL"] },
                ],
                meta: [
                    { ko: "단독 프로젝트", en: "Solo project" },
                    { ko: "커밋 676 · 문서 73편", en: "676 commits · 73 docs" },
                    { ko: "GUI 테스트 코드 27,353줄", en: "27,353 lines of GUI tests" },
                ],
                slug: "res",
            },
            {
                title: { ko: "Robot Control System (RCS)", en: "Robot Control System (RCS)" },
                mark: "app",
                shots: [
                    {
                        src: "/projects/rcs/ai.webp",
                        video: "/projects/rcs/ai.webm",
                        alt: { ko: "RCS AI 탭 — 채팅 한 줄로 경유점 4곳 순회 지시, 로컬 LLM이 MCP 도구 호출로 변환해 주행(영상, 3배속)", en: "RCS AI tab — one chat line orders a four-waypoint loop; a local LLM turns it into an MCP tool call and the robot drives it (video, 3x)" },
                    },
                    { src: "/projects/rcs/ai-chat.webp", alt: { ko: "RCS AI 탭 — 채팅으로 지시한 순회 주행의 3번째 구간, 지시 원문과 진행 상황이 단일 타임라인에 표시", en: "RCS AI tab — the third leg of a chat-ordered loop, the order and its progress on one timeline" } },
                    {
                        src: "/projects/rcs/drive.webp",
                        video: "/projects/rcs/drive.webm",
                        alt: { ko: "RCS Manual 탭 — 실시간 지도 생성과 함께 복도 일주 주행(영상, 6배속)", en: "RCS Manual tab — a corridor loop while the map is drawn from scratch (video, 6x)" },
                    },
                    { src: "/projects/rcs/manual.webp", alt: { ko: "RCS Manual 탭 — 지도 위에 드래그로 지정한 경유점 3개를 순차 주행, 1번 완료·2번 진행 중", en: "RCS Manual tab — three waypoints dragged onto the map, driven in turn: the first done, the second under way" } },
                ],
                period: "2026.04",
                summary: {
                    ko: "MQTT 브로커에 WebSocket으로 직접 연결해 AMR의 지도·코스트맵·경로·LiDAR·TF를 3D로 시각화하고 주행 명령을 내리는 운영 콘솔.",
                    en: "An operations console that connects straight to the MQTT broker over WebSocket, draws the AMR's map, costmap, path, LiDAR and TF in a 3D scene, and sends driving commands.",
                },
                points: [
                    {
                        ko: "운영 화면이 ROS에 종속되지 않도록 브라우저의 MQTT.js로 브로커와 직접 통신하는 구조 설계",
                        en: "Kept the operator screen free of ROS: MQTT.js in the browser talks to the broker directly",
                    },
                    {
                        ko: "경유점 주행·취소·초기 위치 설정·가상 조이스틱 제어 및 자연어 기반 AI 채팅 탭 구현",
                        en: "Waypoint driving, cancel, initial pose and joystick, plus an AI chat tab",
                    },
                    {
                        ko: "단일 React UI 코드베이스를 웹 앱과 Electron 데스크톱 앱에서 공용으로 활용",
                        en: "One React screen shared by the web app and the Electron desktop app",
                    },
                ],
                stack: ["React 18", "Node.js", "Three.js", "Electron", "MQTT.js", "WebSocket", "MCP", "Ollama"],
                layers: [
                    { name: { ko: "Frontend", en: "Frontend" }, items: ["React 18", "TypeScript", "Three.js", "MQTT.js", "Electron"] },
                    { name: { ko: "AI", en: "AI" }, items: ["MCP", "Ollama"] },
                ],
                meta: [
                    { ko: "단독 프로젝트", en: "Solo project" },
                    { ko: "MQTT 토픽 29개", en: "29 MQTT topics" },
                    { ko: "3D 장면 레이어 10개", en: "10 3D scene layers" },
                ],
                slug: "ros-rcs",
            },
            {
                title: { ko: "자체 AMR 내비게이션 스택", en: "In-house AMR navigation stack" },
                mark: "ros",
                period: "2026.03 – 2026.07",
                summary: {
                    ko: "navigation2를 설정해 쓰는 대신 코스트맵, 전역·지역 경로 계획, 행동 트리(BT) 내비게이터, 복구, 모션 제어를 C++17로 직접 구현한 ROS 2 Humble 내비게이션 스택.",
                    en: "A ROS 2 Humble navigation stack where the costmap, global and local planning, behavior-tree navigator, recovery and motion control are written in C++17 instead of configuring navigation2.",
                },
                points: [
                    {
                        ko: "navigation2 의존성 없이 액션·서비스·메시지 16종을 자체 정의하되, 액션 이름과 결과·피드백 규격은 navigation2와 호환되도록 설계",
                        en: "No navigation2 dependency: 16 actions, services and messages of its own, with action names and results kept compatible with navigation2",
                    },
                    {
                        ko: "Lifecycle 노드와 자체 매니저를 구현하고, 지도가 지연 수신되거나 갱신되어도 안정적으로 대응하는 기동 시퀀스 구축",
                        en: "Lifecycle nodes with their own manager, and a startup that copes with a map arriving late or changing",
                    },
                    {
                        ko: "Qt 6 운영 앱, MQTT 로봇 API, 채팅 명령을 규칙 기반으로 해석해 주행으로 연결하는 명령 처리기 개발(로컬 LLM은 안내 응답만 하고 명령은 실행하지 않음)",
                        en: "A Qt 6 operations app, an MQTT robot API, and a command processor that reads chat commands by rules and turns them into drives (the local LLM only answers in text; its replies are never run)",
                    },
                ],
                stack: ["Qt 6", "C++17", "ROS 2 Humble", "slam_toolbox", "BehaviorTree.CPP", "MQTT", "Ollama"],
                layers: [
                    { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Humble", "slam_toolbox", "BehaviorTree.CPP", "C++17", "MQTT"] },
                    { name: { ko: "Frontend", en: "Frontend" }, items: ["Qt 6"] },
                    { name: { ko: "AI", en: "AI" }, items: ["Ollama"] },
                ],
                meta: [
                    { ko: "단독 프로젝트", en: "Solo project" },
                    { ko: "C++ 32,639줄", en: "32,639 lines of C++" },
                    { ko: "패키지 17개", en: "17 packages" },
                ],
                shots: [
                    {
                        src: "/projects/amr/drive.webp",
                        video: "/projects/amr/drive.webm",
                        alt: { ko: "RViz2 — 실시간 SLAM 지도 위 7개 경유점 순환 주행(영상, 8배속)", en: "RViz2 — a seven-waypoint loop on a live SLAM map (video, 8x)" },
                    },
                    { src: "/projects/amr/rviz.webp", alt: { ko: "RViz2 — 코스트맵, 전역 경로 및 레이저 스캔 시각화", en: "RViz2 — costmaps, global path and laser scan" } },
                ],
                flow: [
                    { label: { ko: "지도·TF", en: "Map · TF" }, sub: "slam_toolbox" },
                    { label: { ko: "코스트맵", en: "Costmap" }, sub: "inflation", key: true },
                    { label: { ko: "전역 계획", en: "Global plan" }, sub: "A*", key: true },
                    { label: { ko: "BT 내비게이터", en: "BT navigator" }, sub: "BT · recovery", key: true },
                    { label: { ko: "지역 계획·제어", en: "Local plan · control" }, sub: "/cmd_vel", key: true },
                ],
                slug: "ros-amr-navigation",
            },
        ],
    },
    {
        company: { ko: "(주)모빌리티네트웍스", en: "Mobility Networks Co., Ltd." },
        role: { ko: "부설연구소 · 연구원", en: "R&D center · Researcher" },
        start: "2025-07",
        end: "2026-01",
        // jmkang 12-07: K사 runs cash and medicine transport and wanted its ageing fleet replaced and fewer
        // guards; Mobility Networks (EV distribution) and C사 (FMS, route-optimization AI) took it on together.
        // K사 data reached C사 through Mobility Networks; jmkang built that integration layer (shown as a three-company link).
        summary: {
            ko: "전기차 유통사로서 K사 현금·의약품 수송 차량의 노후 교체와 운영 효율화 사업에 참여하면서, K사 운행 데이터로 차량 효율성 분석 시스템을 개발하고, 이를 기반으로 C사 AI 배차·경로 최적화 엔진과의 데이터 연동(엑셀 → JSON ETL, API 연동 설계)을 C사와 함께 진행했습니다.",
            en: "The company, an EV distributor, joined client K's project to renew its ageing cash and medicine transport fleet and run it more efficiently. I built the fleet efficiency analysis on K's trip data, and on top of it, together with partner C, the link to C's AI dispatch and route-optimization FMS.",
        },
        projects: [
            {
                title: { ko: "K사 현금·의약품 수송 차량 AI 배차·경로 최적화 FMS 연동 개발", en: "Client K: AI dispatch and route optimization, FMS integration for a cash and medicine transport fleet" },
                slug: "mn-fms-dispatch",
                mark: "app",
                period: "2025.11 – 2026.01",
                summary: {
                    ko: "K사 수송 차량 운행 데이터를 엑셀 → JSON ETL로 C사 AI 배차·경로 최적화 엔진에 연동하고, API 연동을 설계한 K사 ↔ 모빌리티네트웍스 ↔ C사 3사 협업 개발.",
                    en: "Linking client K, Mobility Networks and partner C: K's fleet trip data feeding C's AI dispatch and route-optimization engine and its FMS, built together with C.",
                },
                points: [
                    {
                        ko: "K사 운행 DB(MSSQL) ↔ 모빌리티네트웍스 연동 계층 ↔ C사 FMS로 이어지는 3사 데이터 연동 구조 설계",
                        en: "Designed the three-company data link: client K's trip database (MSSQL), our integration layer, and partner C's FMS",
                    },
                    {
                        ko: "1차 연동: K사 운행 DB에서 추출한 차량 GPS 좌표·임무 시작/종료 시각 등 운행 기록 엑셀을 C사 AI 배차·경로 최적화 엔진 입력 규격의 JSON으로 변환하는 Python ETL 개발",
                        en: "An integration adapter that turns K's trip records, such as vehicle GPS positions and mission start and end times, into the input of C's AI dispatch and route-optimization engine",
                    },
                    {
                        ko: "2차 연동: 엑셀 파일 전달을 API 연동으로 전환하는 설계",
                        en: "Phase 2: designed an API link to replace the file hand-off",
                    },
                    {
                        ko: "OEE·CTE·FEE 효율성 분석 리포트를 C사 배차·경로 최적화 엔진의 기초 자료로 제공",
                        en: "Handed the OEE, CTE and FEE efficiency report to C as the groundwork for its dispatch and route-optimization engine",
                    },
                ],
                stack: ["MSSQL", "Python"],
                layers: [
                    { name: { ko: "Database", en: "Database" }, items: ["MSSQL"] },
                    { name: { ko: "Data", en: "Data" }, items: ["Python", "Excel", "JSON"] },
                ],
                meta: [
                    { ko: "3사 협업", en: "Three-company project" },
                    { ko: "1차 ETL · 2차 API 설계", en: "Phase 1 ETL · phase 2 API design" },
                ],
                nda: "data",
                cover: {
                    icon: "transport",
                    domain: { ko: "수송 차량 · 배차 데이터 연동", en: "Fleet dispatch data link" },
                    facts: [
                        { value: "3사", label: { ko: "K사 ↔ 모빌리티네트웍스 ↔ C사 협업", en: "Three companies linked" } },
                        { value: "1차", label: { ko: "엑셀 → JSON ETL 연동", en: "Excel → JSON ETL link" } },
                        { value: "2차", label: { ko: "API 연동 설계", en: "API link design" } },
                    ],
                    mini: { value: "3사", label: { ko: "데이터 연동", en: "Data link" } },
                },
                flow: [
                    { label: { ko: "K사 운행 DB", en: "Client K trip DB" }, sub: "MSSQL", both: true },
                    { label: { ko: "연동 계층", en: "Integration layer" }, sub: "ETL Excel → JSON · API design", key: true },
                    { label: { ko: "C사 AI 배차·경로 최적화", en: "Partner C AI dispatch" }, sub: "route optimization", key: true },
                    { label: { ko: "C사 FMS", en: "Partner C FMS" }, sub: "dispatch" },
                ],
            },
            {
                title: { ko: "K사 현금·의약품 수송 차량 효율성 분석 시스템 개발", en: "Client K: efficiency analysis for a cash and medicine transport fleet" },
                slug: "mn-transport-analysis",
                mark: "app",
                period: "2025.08 – 2025.11",
                summary: {
                    ko: "K사 수송 차량 운행 DB(MSSQL)의 GPS 좌표·임무 시작/종료 시각 등을 Python ETL로 정제해, OEE·CTE·FEE 세 가지 효율 지표와 리포트를 자동 산출하는 분석 시스템.",
                    en: "An analysis system that cleans client K's fleet trip database (MSSQL), such as GPS positions and mission start and end times, with a Python ETL, and computes three efficiency KPIs, OEE, CTE and FEE, with reports.",
                },
                points: [
                    {
                        ko: "K사 MSSQL 운행 DB에서 차량 GPS 좌표·임무 시작/종료 시각 등을 추출·정제하는 Python ETL과 단계별 데이터 검증 규칙 구현",
                        en: "A Python ETL that extracts and cleans vehicle GPS positions, mission start and end times and more from K's MSSQL trip database, with checks at each stage",
                    },
                    {
                        ko: "OEE(종합 가동 효율)·CTE(운행 주기 효율)·FEE(재무 효율) 산출 로직과 자동 리포트로 반복 분석의 재현성 확보",
                        en: "OEE (overall equipment effectiveness), CTE (cycle time efficiency) and FEE (financial efficiency), computed with automatic reports so a rerun gives the same answer",
                    },
                ],
                stack: ["Python 3.12", "Pandas", "MSSQL", "JSON/JSONL"],
                layers: [
                    { name: { ko: "Database", en: "Database" }, items: ["MSSQL"] },
                    { name: { ko: "Data", en: "Data" }, items: ["Python 3.12", "Pandas", "JSON/JSONL"] },
                ],
                meta: [
                    { ko: "효율 지표 3종 자동 산출", en: "Three efficiency KPIs, automated" },
                    { ko: "단계별 데이터 검증", en: "Checks at each stage" },
                ],
                nda: "data",
                cover: {
                    icon: "analytics",
                    domain: { ko: "수송 차량 · 운행 데이터 분석", en: "Fleet operations analysis" },
                    facts: [
                        { value: "3종", label: { ko: "OEE · CTE · FEE 효율 지표 자동 산출", en: "OEE · CTE · FEE computed" } },
                        { value: "Python ETL", label: { ko: "운행 DB 추출·정제 · 단계별 데이터 검증", en: "Extract, clean, validate" } },
                    ],
                    mini: { value: "3종", label: { ko: "효율 지표", en: "Efficiency metrics" } },
                },
                flow: [
                    { label: { ko: "K사 운행 DB", en: "Client K trip DB" }, sub: "MSSQL" },
                    { label: { ko: "정제·검증", en: "Cleaning" }, sub: "Pandas", key: true },
                    { label: { ko: "표준화", en: "Standardize" }, sub: "JSON/JSONL", key: true },
                    { label: { ko: "KPI 산출", en: "KPIs" }, sub: "OEE · CTE · FEE", key: true },
                    { label: { ko: "리포트", en: "Report" } },
                ],
            },
        ],
    },
    {
        company: { ko: "(주)웨이브엠", en: "WaveM Co., Ltd." },
        role: { ko: "개발팀 · 대리", en: "Development team · Assistant manager" },
        start: "2023-02",
        end: "2025-07",
        summary: {
            ko: "실외 자율주행 차량과 무인 이동체의 ROS 2 소프트웨어를 개발하고 실차 실증까지 완료했습니다. 관제 연동(MQTT·TCP/IP), GPS ↔ SLAM 좌표 정합, navigation2 주행 제어, CAN·UART 차량·센서 인터페이스를 맡았습니다.",
            en: "Built ROS 2 software for outdoor autonomous vehicles and unmanned ground vehicles, through to on-vehicle trials: control-center links (MQTT, TCP/IP), GPS ↔ SLAM alignment, navigation2 driving control, and CAN and UART vehicle and sensor interfaces.",
        },
        projects: [
            {
                title: { ko: "M사 자율·추종 주행 골프 카트", en: "Client M: autonomous and follow-me golf cart" },
                mark: "ros",
                period: "2024.10 – 2025.07",
                summary: {
                    ko: "차량 제어·센서 드라이버·행동 판단 로직을 아우르는 골프 카트 자율·추종 주행 시스템 전반 개발.",
                    en: "The golf cart's whole driving system: vehicle control, sensor drivers and behavior decisions.",
                },
                points: [
                    {
                        ko: "SocketCAN 양방향 CAN 매니저: 가속·조향·제동 명령을 50ms 주기로 재전송하고 가속·제동 명령이 1.0초 넘게 끊기면 워치독이 해당 명령 송신을 중지하며, MCU·BMS·주행계 프레임을 단일 차량 상태 토픽으로 통합",
                        en: "A two-way SocketCAN manager: throttle, steering and brake commands re-sent every 50 ms, a watchdog stopping the throttle or brake frames once their command is over 1.0 s old, and MCU, BMS and odometer frames gathered into one vehicle-status topic",
                    },
                    {
                        ko: "/cmd_vel 명령을 증분 PID 속도 제어와 Ackermann 조향각으로 변환하는 모션 컨트롤러 리팩터링",
                        en: "Refactored the motion controller that turns cmd_vel into an incremental PID speed command and an Ackermann steering angle",
                    },
                    {
                        ko: "GPS·IMU·물리 버튼의 UART 입력을 epoll 기반 비동기 I/O로 수신해 ROS 2 토픽으로 발행하는 드라이버 개발",
                        en: "Drivers that read GPS, IMU and button UART input asynchronously with epoll and publish it as ROS 2 topics",
                    },
                    {
                        ko: "자율·추종 모드 전환, 경로 추종 컨트롤러, 지오펜스 진입 시 제어권을 인수해 감속·정지하는 안전 판단 로직 구현",
                        en: "Autonomous / follow-me mode switching with a path-following controller, and geofence logic that takes control to slow and stop the cart",
                    },
                    {
                        ko: "주행 구간별 GPS 거리·CAN 주행계·RPM 적분 거리를 비교하고 2-State 칼만 필터로 추정하는 주행 검증 노드 개발",
                        en: "A driving-validation node that compares GPS distance, the CAN odometer and RPM-integrated distance per segment, filtered with a two-state Kalman filter",
                    },
                ],
                stack: ["ROS 2 Humble", "C++17", "CAN", "UART", "Docker"],
                layers: [
                    { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Humble", "C++17", "SocketCAN", "CAN", "UART"] },
                    { name: { ko: "Infra", en: "Infra" }, items: ["Docker"] },
                ],
                meta: [
                    { ko: "팀 개발 · CAN 매니저 작성", en: "Team project · wrote the CAN manager" },
                    { ko: "골프장 실차 주행 시험", en: "On-course vehicle trials" },
                ],
                shots: [
                    {
                        src: "/projects/wavem/mgc.webp",
                        video: "/projects/wavem/mgc.webm",
                        alt: {
                            ko: "자율·추종 주행 골프 카트 — 골프장 필드 실차 주행 시험(영상)",
                            en: "Autonomous and follow-me golf cart — on-course driving trial (video)",
                        },
                    },
                ],
                flow: [
                    { label: { ko: "주행 명령", en: "Drive command" }, sub: "/cmd_vel" },
                    { label: { ko: "모션 컨트롤러", en: "Motion controller" }, sub: "PID · Ackermann", key: true },
                    { label: { ko: "CAN 매니저", en: "CAN manager" }, sub: "50 ms · watchdog 1 s", both: true, key: true },
                    { label: { ko: "SocketCAN", en: "SocketCAN" }, sub: "0x502 – 0x504", both: true },
                    { label: { ko: "차량 ECU", en: "Vehicle ECUs" }, sub: "MCU · DBS" },
                ],
                slug: "ros-vehicle-control",
            },
            {
                title: { ko: "H사 5G 기반 무인 차량 제어·영상 수집 시스템", en: "Client H: 5G unmanned vehicle control and video collection" },
                slug: "wavem-5g-vehicle",
                mark: "ros",
                period: "2024.07 – 2024.08",
                summary: {
                    ko: "외부 관제 서버의 명령에 따라 차량을 제어하고 수행 상태를 회신하는 ROS 2 시스템. 이 중 관제 연동·주행 제어·실행 관리를 담당.",
                    en: "A ROS 2 system that drives the vehicle on commands from an external control server and reports back; my part was the control-center link, driving control and process management.",
                },
                points: [
                    {
                        ko: "ROS 2 ↔ MQTT 브리징 노드로 출발·정지·일시정지·재개 명령을 차량 제어 노드에 전달하고 수행 상태를 회신",
                        en: "A ROS 2 ↔ MQTT bridge that passes start, stop, pause and resume to the vehicle controller and reports state back",
                    },
                    {
                        ko: "다수의 ROS 2 노드와 시스템 프로세스를 감시·재시작·종료하는 통합 관리 노드 구현",
                        en: "A management node that watches, restarts and stops the nodes and system processes",
                    },
                    {
                        ko: "모든 실행 노드를 단일 launch container로 통합해 실차 배포 및 운영 절차 단순화",
                        en: "All nodes bundled into one launch container to simplify on-vehicle deployment",
                    },
                ],
                stack: ["ROS 2 Humble", "C++17", "Python", "MQTT"],
                layers: [
                    { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Humble", "C++17", "Python", "MQTT"] },
                ],
                meta: [
                    { ko: "관제 연동·주행 제어·실행 관리 담당", en: "Control link, driving, process management" },
                    { ko: "단일 launch container 배포", en: "One launch container" },
                ],
                nda: "footage",
                cover: {
                    icon: "signal",
                    domain: { ko: "5G 무인 차량 · 관제 연동", en: "5G unmanned vehicle · control link" },
                    facts: [
                        { value: "5G", label: { ko: "무인 차량 제어 · 영상 수집", en: "Vehicle control · video capture" } },
                        { value: "MQTT ↔ ROS 2", label: { ko: "출발·정지·일시정지·재개 명령 브리지", en: "Start, stop, pause, resume bridge" } },
                    ],
                    mini: { value: "5G", label: { ko: "관제 연동", en: "Control link" } },
                },
                flow: [
                    { label: { ko: "관제 서버", en: "Control server" }, sub: "MQTT", both: true },
                    { label: { ko: "ROS 2–MQTT 브리지", en: "ROS 2–MQTT bridge" }, sub: "start · stop · pause", key: true },
                    { label: { ko: "자율주행 제어", en: "Driving control" }, sub: "speed · steering", key: true },
                    { label: { ko: "차량", en: "Vehicle" }, sub: "5G" },
                ],
            },
            {
                title: { ko: "K사 반도체 특화 자율주행 배송 차량 실증", en: "Client K: autonomous delivery vehicle trial at semiconductor sites" },
                slug: "wavem-delivery-trial",
                mark: "ros",
                period: "2024.01 – 2024.12",
                summary: {
                    ko: "GPS 기반 실외 자율주행 차량에서 작업 지시 수신부터 수행·완료 보고까지 이어지는 관제 파이프라인.",
                    en: "A control pipeline for an outdoor GPS autonomous vehicle, from work order to execution and completion report.",
                },
                points: [
                    {
                        ko: "외부 TCP/IP 관제 서버 명령을 ROS 2 작업으로 변환하고 실행 순서와 상태 전이를 관리하는 통합 컨트롤러 개발",
                        en: "An integrated controller that turns commands from an external TCP/IP server into ROS 2 tasks and manages their order and state transitions",
                    },
                    {
                        ko: "실내 시험용 MQTT 관제 인터페이스·메시지 규격 정의 및 차량 위치·작업 진행 상황을 실시간 시각화하는 React 관제 웹 구현",
                        en: "An MQTT control interface and message format for indoor tests, and a React web console showing vehicle position and task progress live",
                    },
                    {
                        ko: "Docker 기반 통합 실행 환경 구축 및 명령 처리·전송·보고 단계별 예외 처리와 로깅 체계화",
                        en: "One Docker environment to run the whole system, with error handling and logging at each step: receiving a command, sending it on, reporting back",
                    },
                ],
                stack: ["ROS 2 Humble", "C++17", "Python", "TCP/IP", "MQTT", "React", "Docker"],
                layers: [
                    { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Humble", "C++17", "Python", "MQTT", "TCP/IP"] },
                    { name: { ko: "Frontend", en: "Frontend" }, items: ["React"] },
                    { name: { ko: "Infra", en: "Infra" }, items: ["Docker"] },
                ],
                meta: [
                    { ko: "관제 서버·스케줄러 담당", en: "Control server and scheduler" },
                    { ko: "사업장 실차 실증", en: "On-site vehicle trial" },
                ],
                shots: [
                    {
                        src: "/projects/wavem/kec.webp",
                        video: "/projects/wavem/kec.webm",
                        alt: {
                            ko: "반도체 특화 자율주행 배송 차량 — 사업장 내 실차 주행 실증(영상)",
                            en: "Autonomous delivery vehicle — on-site driving trial at a semiconductor facility (video)",
                        },
                    },
                ],
                flow: [
                    { label: { ko: "외부 관제 서버", en: "External control server" }, sub: "TCP/IP", both: true },
                    { label: { ko: "통합 컨트롤러", en: "Integrated controller" }, sub: "task · state", key: true },
                    { label: { ko: "GPS 자율주행", en: "GPS driving" }, sub: "ROS 2 Humble" },
                    { label: { ko: "관제 웹", en: "Control web" }, sub: "React · MQTT", key: true },
                ],
            },
            {
                title: { ko: "H사 생산성 향상 과제 검증용 무인 이동체", en: "Client H: unmanned vehicle for a productivity project" },
                mark: "ros",
                period: "2023.07 – 2024.12",
                summary: {
                    ko: "ROS 2 자율주행 차량의 관제 연동·주행 제어 시스템 개발, 실내 시험부터 실차 적용 검증까지 완료.",
                    en: "Control-center links and driving control for a ROS 2 autonomous vehicle, from indoor tests through to validation on the real vehicle.",
                },
                points: [
                    {
                        ko: "센서 데이터와 제어 명령을 양방향 중계하는 MQTT ↔ ROS 2 브리징 노드 개발",
                        en: "A two-way MQTT ↔ ROS 2 bridge relaying sensor data and control commands",
                    },
                    {
                        ko: "GPS ↔ SLAM 좌표 변환 노드: 지도 하단 양 끝점의 경위도로 방위각을, 기준점 2개로 축별 m/px를 산출해 현장별 YAML로 보정 (C++로 초기 개발 후 Python으로 재작성)",
                        en: "A GPS ↔ SLAM alignment node: the map's heading from the GPS positions at both ends of its bottom edge, per-axis m/px from two reference points, calibrated per site in YAML (started in C++, rewritten in Python)",
                    },
                    {
                        ko: "navigation2에 주행 목표(goal)를 전송하고 도달·중단 상황에 따른 후속 동작과 관제 회신 로직을 구현한 제어 노드",
                        en: "A control node that sends goals to navigation2 and defines what follows a reached or aborted goal, reporting back to the control center",
                    },
                    {
                        ko: "수동 CLI 시험을 대체하는 React 기반 웹 시각화 도구 개발",
                        en: "A React web visualizer that replaced manual CLI testing",
                    },
                ],
                stack: ["ROS 2 Foxy", "C++14", "Python", "MQTT", "navigation2", "React"],
                layers: [
                    { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Foxy", "navigation2", "C++14", "Python", "MQTT"] },
                    { name: { ko: "Frontend", en: "Frontend" }, items: ["React"] },
                ],
                meta: [
                    { ko: "기여 커밋 41 / 46", en: "41 of 46 commits mine" },
                    { ko: "실내 시험 → 실차 검증", en: "Indoor tests → vehicle validation" },
                ],
                nda: "footage",
                cover: {
                    icon: "map",
                    domain: { ko: "실외 자율주행 · GPS ↔ SLAM 정합", en: "Outdoor driving · GPS ↔ SLAM" },
                    facts: [
                        { value: "41 / 46", label: { ko: "기여 커밋", en: "Commits contributed" } },
                        { value: "기준점 2개", label: { ko: "축별 m/px 산출 · 현장별 YAML 보정", en: "m/px per axis · per-site YAML" } },
                        { value: "실내 → 실차", label: { ko: "시험부터 적용 검증까지", en: "From indoor tests to the vehicle" } },
                    ],
                    mini: { value: "41 / 46", label: { ko: "기여 커밋", en: "Commits" } },
                },
                flow: [
                    { label: { ko: "관제 서버", en: "Control server" }, sub: "MQTT", both: true },
                    { label: { ko: "MQTT ↔ ROS 2 브리지", en: "MQTT ↔ ROS 2 bridge" }, sub: "rclcpp", key: true },
                    { label: { ko: "GPS ↔ SLAM 정합", en: "GPS ↔ SLAM" }, sub: "/gps_slam_converter", key: true },
                    { label: { ko: "goal 제어", en: "Goal control" }, sub: "navigation2", key: true },
                    { label: { ko: "결과 회신", en: "Result report" }, sub: "reached · aborted" },
                ],
                slug: "ros-gps-slam-conversion",
            },
            {
                title: { ko: "H사 무인 지상 차량", en: "Client H: unmanned ground vehicle" },
                slug: "wavem-ugv",
                mark: "ros",
                period: "2023.05 – 2024.12",
                summary: {
                    ko: "Android 태블릿 관제와 연동되는 무인 지상 차량(UGV)의 관제 인터페이스 및 자율주행 제어 시스템.",
                    en: "The control interface and autonomous driving control for a UGV operated from an Android tablet.",
                },
                points: [
                    {
                        ko: "센서·위치 데이터를 태블릿 관제로 전송하고 작업 명령과 수동 조작을 ROS 2 명령으로 변환하는 MQTT 브리징 구현",
                        en: "MQTT bridging that sends sensor and position data to the tablet and turns work orders and manual control into ROS 2 commands",
                    },
                    {
                        ko: "기준점 설정·상대 오차 보정·시계열 동기화를 적용한 GPS → SLAM 좌표 정합 노드 개발",
                        en: "A GPS → SLAM alignment node with reference points, relative error correction and time synchronization",
                    },
                    {
                        ko: "launch 자동화와 파라미터 체계화로 개발·시험·실차 실행 환경을 일원화",
                        en: "Launch automation and parameter management keeping development, test and vehicle environments the same",
                    },
                ],
                stack: ["ROS 2 Foxy", "C++14", "Python", "MQTT"],
                layers: [
                    { name: { ko: "로봇", en: "Robot" }, items: ["ROS 2 Foxy", "C++14", "Python", "MQTT"] },
                ],
                meta: [
                    { ko: "Android 태블릿 관제 연동", en: "Android tablet console link" },
                    { ko: "개발·시험·실차 환경 일원화", en: "One setup: dev, test, vehicle" },
                ],
                nda: "footage",
                cover: {
                    icon: "ugv",
                    domain: { ko: "무인 지상 차량 · 태블릿 관제", en: "Ground vehicle · tablet control" },
                    facts: [
                        { value: "MQTT ↔ ROS 2", label: { ko: "Android 태블릿 관제 브리지", en: "Android tablet bridge" } },
                        { value: "GPS → SLAM", label: { ko: "기준점 보정 · 시계열 동기화 정합", en: "Reference points · time sync" } },
                    ],
                    mini: { value: "UGV", label: { ko: "태블릿 관제", en: "Tablet control" } },
                },
                flow: [
                    { label: { ko: "태블릿 관제", en: "Tablet console" }, sub: "Android · MQTT", both: true },
                    { label: { ko: "MQTT 브리지", en: "MQTT bridge" }, sub: "MQTT ↔ ROS 2", key: true },
                    { label: { ko: "GPS → SLAM 정합", en: "GPS → SLAM" }, sub: "u-blox · 2 refs", key: true },
                    { label: { ko: "자율주행 제어", en: "Driving control" }, sub: "goal · feedback", key: true },
                    { label: { ko: "차량", en: "Vehicle" }, sub: "UGV" },
                ],
            },
        ],
    },
];

/** Filled in from jmkang; an empty list hides the section. */
export const EDUCATION: readonly Education[] = [];

/**
 * The address the sidebar's mail button copies (and opens). Left out until jmkang gives the one to
 * publish - undefined hides the button.
 */
export const EMAIL: string | undefined = undefined;

/**
 * Troubleshooting (Gemini's plan, jmkang 12-07): hard problems on real vehicles and in integration, and
 * how each was tracked down - from the project pages, nothing beyond them. A field the pages don't
 * state (a result) is left out rather than guessed.
 */
export interface Case {
    readonly title: Localized;
    readonly symptom: Localized;
    readonly trace: Localized;
    readonly cause: Localized;
    readonly fix: Localized;
    readonly result?: Localized;
    /** The project page it belongs to. */
    readonly slug: string;
    readonly period?: string;
    readonly stack: readonly string[];
}

/** How I work: principles I design by, each where it shows in the work. */
export interface Principle {
    readonly title: Localized;
    readonly why: Localized;
    readonly where: Localized;
    readonly slug: string;
}

/** One link of the spec-to-code chain: a layer of the ID scheme and one real ID of it. */
export interface SpecLink {
    readonly layer: Localized;
    readonly id: string;
    readonly text: Localized;
}

export interface SpecChain {
    readonly intro: Localized;
    readonly links: readonly SpecLink[];
    readonly slug: string;
}

const SKILL: string = "https://skillicons.dev/icons?i=";
const TECH_ICON: string = "https://raw.githubusercontent.com/marwin1991/profile-technology-icons/refs/heads/main/icons/";
const BRAND: string = "https://cdn.simpleicons.org/";
const DEVICON: string = "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/";

const skill = (label: string, id: string): Skill => ({ label, icon: { tile: `${SKILL}${id}` } });

/**
 * A work card's stack as small tool icons, from the same sets as the skills panel; an item with no icon
 * of its own gets a short word on a drawn tile. The full item ("React 19") is its label.
 *
 * The table is also the order every card shows its stack in - the RES card's order, widened (jmkang
 * 11-30): screen framework, language, graphics, server, ORM, database, app shell, robotics, links to the
 * robot, AI, then tooling and data. An item the table doesn't know goes last, as a word.
 */
const STACK_ICONS: ReadonlyArray<readonly [RegExp, SkillIcon]> = [
    // screen framework
    [/^React/, { tile: `${SKILL}react` }],
    [/^Qt/, { tile: `${SKILL}qt` }],
    // language
    [/^TypeScript$/, { tile: `${SKILL}ts` }],
    [/^Node\.js$/, { tile: `${SKILL}nodejs` }],
    [/^C\+\+/, { tile: `${TECH_ICON}c++.png` }],
    [/^C$/, { tile: `${TECH_ICON}c.png` }],
    [/^C#$/, { tile: `${SKILL}cs` }],
    [/^Java\b/, { tile: `${SKILL}java` }],
    [/^Python/, { tile: `${SKILL}py` }],
    // graphics
    [/^Three\.js$/, { tile: `${SKILL}threejs` }],
    // server
    [/^NestJS$/, { tile: `${SKILL}nest` }],
    [/^Spring Boot/, { tile: `${SKILL}spring` }],
    [/^ASP\.NET/, { tile: `${TECH_ICON}_net_core.png` }],
    [/^\.NET/, { tile: `${SKILL}dotnet` }],
    // ORM
    [/^TypeORM$/, { logo: `${BRAND}typeorm` }],
    [/^Prisma$/, { tile: `${SKILL}prisma` }],
    // database
    [/^PostgreSQL$/, { tile: `${SKILL}postgres` }],
    [/^MySQL$/, { tile: `${SKILL}mysql` }],
    [/^MariaDB$/, { logo: `${BRAND}mariadb/ffffff` }],
    [/^(MSSQL|SQL Server)/, { logo: `${DEVICON}microsoftsqlserver/microsoftsqlserver-plain.svg` }],
    // app shell
    [/^Electron$/, { tile: `${SKILL}electron` }],
    [/^Capacitor$/, { logo: `${BRAND}capacitor` }],
    // robotics
    [/^ROS 2/, { tile: `${SKILL}ros` }],
    [/^(navigation2|Nav2)$/, { word: "NAV" }],
    [/^(slam_toolbox|SLAM)$/, { word: "SLAM" }],
    [/^BehaviorTree/, { word: "BT" }],
    [/^Gazebo$/, { word: "GZ" }],
    [/^URDF/, { word: "URDF" }],
    // links to the robot
    [/^MQTT/, { logo: `${BRAND}mqtt/c45bc4` }],
    [/^WebSocket$/, { word: "WS" }],
    [/^Node-API$/, { word: "NAPI" }],
    [/^TCP\/IP$/, { word: "TCP" }],
    [/^CAN$/, { word: "CAN" }],
    [/^UART$/, { word: "UART" }],
    // AI
    [/^MCP$/, { logo: `${BRAND}modelcontextprotocol/ffffff` }],
    [/^Ollama$/, { logo: `${BRAND}ollama/ffffff` }],
    [/^OpenAI/, { word: "AI" }],
    // tooling and data
    [/^Docker$/, { tile: `${SKILL}docker` }],
    [/^Kubernetes$/, { tile: `${SKILL}kubernetes` }],
    [/^AWS EC2$/, { tile: `${SKILL}aws` }],
    [/^Pandas$/, { logo: `${BRAND}pandas/ffffff` }],
    [/^JSON/, { word: "JSON" }],
];

const stackRank = (item: string): number => {
    const at: number = STACK_ICONS.findIndex(([pattern]: readonly [RegExp, SkillIcon]): boolean => pattern.test(item));
    return at === -1 ? STACK_ICONS.length : at;
};

export function stackIcon(item: string): SkillIcon {
    const found: readonly [RegExp, SkillIcon] | undefined = STACK_ICONS.find(([pattern]: readonly [RegExp, SkillIcon]): boolean => pattern.test(item));
    return found !== undefined ? found[1] : { word: item };
}

/** A stack in the one order every card keeps (see STACK_ICONS). */
export function orderedStack(stack: readonly string[]): string[] {
    return [...stack].sort((a: string, b: string): number => stackRank(a) - stackRank(b));
}

/** What a card draws: the ordered stack, without the items that have no real logo (navigation2, GZ, WS, ...). */
export function iconStack(stack: readonly string[]): string[] {
    return orderedStack(stack).filter((item: string): boolean => !("word" in stackIcon(item)));
}

const SKILL_GROUPS_ALL: readonly SkillGroup[] = [
    {
        id: "robotics",
        title: "Robotics",
        level: {
            ko: "3년 이상 실차와 시뮬레이션 환경에서 ROS 2 로봇 소프트웨어를 개발했습니다. 내비게이션 스택을 처음부터 직접 구현하고, 차량·센서 인터페이스와 관제 연동을 담당했습니다.",
            en: "Over three years of ROS 2 robot software on real vehicles and in simulation: a navigation stack written from scratch, vehicle and sensor interfaces, and links to fleet control.",
        },
        evidence: [
            {
                text: {
                    ko: "navigation2에 의존하지 않고 코스트맵·전역/지역 경로 계획·BT 내비게이터·복구·모션 제어를 C++17로 직접 구현한 내비게이션 스택",
                    en: "A navigation stack with its own costmap, global and local planning, BT navigator, recovery and motion control in C++17, instead of configuring navigation2",
                },
                slug: "ros-amr-navigation",
            },
            {
                text: {
                    ko: "ROS 2 로봇을 REST·WebSocket·MQTT로 여는 로봇별 C++17 런타임 VRR — 컨테이너로 격리한 시뮬레이션 로봇 6대 동시 운용",
                    en: "VRR, a per-robot C++17 runtime that opens a ROS 2 robot over REST, WebSocket and MQTT — six simulated robots side by side, each in its own container",
                },
                slug: "robot-runtime",
            },
            {
                text: {
                    ko: "SocketCAN 차량 제어(50ms 주기 재전송·1초 워치독), GPS·IMU UART 드라이버, Ackermann 모션 컨트롤러",
                    en: "SocketCAN vehicle control (resent every 50 ms, 1 s watchdog), GPS and IMU UART drivers, an Ackermann motion controller",
                },
                slug: "ros-vehicle-control",
            },
            {
                text: { ko: "현장별 YAML 보정을 지원하는 GPS ↔ SLAM 좌표 정합 노드", en: "A GPS ↔ SLAM conversion node, calibrated per site in YAML" },
                slug: "ros-gps-slam-conversion",
            },
            {
                text: { ko: "외부 TCP/IP·MQTT 관제 명령을 ROS 2 작업으로 변환하는 통합 컨트롤러", en: "An integrated controller turning TCP/IP and MQTT fleet commands into ROS 2 tasks" },
                slug: "wavem-delivery-trial",
            },
            {
                text: {
                    ko: "ROS 2 파라미터를 구동·센서·위치 추정·navigation2 계층으로 구조화해 노드·토픽 흐름을 시각화하는 엔지니어링 도구",
                    en: "An engineering tool that splits ROS 2 parameters into drive, sensor, localization and navigation2 layers and draws their nodes and topics",
                },
            },
        ],
        items: [
            skill("ROS 2 (rclcpp · rclpy)", "ros"),
            { label: "navigation2", icon: { word: "NAV" } },
            { label: "SLAM", icon: { word: "SLAM" } },
            { label: "C++", icon: { tile: `${TECH_ICON}c++.png` } },
            { label: "C", icon: { tile: `${TECH_ICON}c.png` } },
            skill("Python", "py"),
            { label: "MQTT", icon: { logo: `${BRAND}mqtt/c45bc4` } },
            skill("Docker", "docker"),
        ],
    },
    {
        id: "backend",
        title: "Backend",
        level: {
            ko: "로봇 데이터를 관리하는 백엔드 서버를 도메인 모델과 API 설계부터 직접 구현하며, 데이터 적재·검증 파이프라인까지 구축했습니다.",
            en: "Servers that manage robot data, designed from the domain model and the API down, and the pipelines that load and check data.",
        },
        evidence: [
            {
                text: {
                },
            },
            {
                text: { ko: "RES 관리 서버(NestJS·PostgreSQL) 및 SLAM 지도를 3D 월드로 변환하는 패키지", en: "The RES management server (NestJS, PostgreSQL) and a package that turns a SLAM map into a 3D world" },
                slug: "res",
            },
            {
                text: {
                    ko: "로봇 런타임의 실물 로봇 서버 PRR(C# · ASP.NET Core · MSSQL): 구동 활성화·고장 해제 등 명령 API와 계약 타입·시험 103건",
                    en: "PRR, the robot runtime's real-robot server (C#, ASP.NET Core, MSSQL): a command API with drive enable and fault reset, plus contract types and 103 tests",
                },
                slug: "robot-runtime",
            },
            {
                text: {
                    ko: "수송 차량 운행 DB(MSSQL)를 표준 JSON/JSONL로 정제하는 Python ETL — 단계별 검증 규칙과 KPI 자동 리포트",
                    en: "A Python ETL that cleans a fleet's trip database (MSSQL) into JSON/JSONL, with checks at each stage and automatic KPI reports",
                },
                slug: "mn-transport-analysis",
            },
            {
                text: {
                    ko: "고객사 운행 데이터를 협력사 AI 배차 엔진·FMS로 잇는 3사 연동 — 엑셀 → JSON ETL, API 연동 설계",
                    en: "A three-company data link between a client's trip database (MSSQL) and a partner's AI dispatch engine and FMS",
                },
                slug: "mn-fms-dispatch",
            },
            {
                text: {
                    ko: "학생 팀 프로젝트 픽토메이커: Spring Boot·JWT·OAuth2 백엔드 단독 개발, AWS(EC2·RDS·S3) 배포",
                    en: "picTOMaker, a student team project: the Spring Boot back end (JWT, OAuth2) on my own, deployed on AWS (EC2, RDS, S3)",
                },
                slug: "pictomaker",
            },
        ],
        items: [
            skill("Node.js", "nodejs"),
            skill("NestJS", "nest"),
            { label: "TypeORM", icon: { logo: `${BRAND}typeorm` } },
            skill("PostgreSQL", "postgres"),
            { label: "MSSQL", icon: { logo: `${DEVICON}microsoftsqlserver/microsoftsqlserver-plain.svg` } },
            skill("C#", "cs"),
            skill(".NET", "dotnet"),
            { label: "ASP.NET Core", icon: { tile: `${TECH_ICON}_net_core.png` } },
            skill("Spring Boot", "spring"),
            skill("Java", "java"),
            skill("Kotlin", "kotlin"),
            skill("MySQL", "mysql"),
            skill("AWS", "aws"),
        ],
    },
    {
        id: "frontend",
        title: "Frontend",
        level: {
            ko: "운영자가 매일 사용하는 관제 대시보드·원격 운전·엔지니어링 도구를 React·Three.js로 개발합니다.",
            en: "The screens operators use every day - fleet dashboards, teleoperation, engineering tools - in React and Three.js.",
        },
        evidence: [
            {
                text: { ko: "2D 지도·3D 월드 대시보드 및 기어 상태를 안전 잠금으로 연동한 원격 운전 콕핏", en: "A 2D map and 3D world dashboard, and a teleoperation cockpit where the gear is the safety gate" },
                slug: "res",
            },
            {
                text: { ko: "단일 GUI 코드베이스로 웹·Electron 데스크톱·Capacitor 모바일 멀티 플랫폼 배포", en: "One GUI source on the web, on the desktop with Electron and on mobile with Capacitor" },
                slug: "res",
            },
            {
                text: { ko: "브라우저의 MQTT.js로 브로커에 직접 연결되는 3D 운영 콘솔", en: "A 3D operations console that talks to the broker straight from the browser with MQTT.js" },
                slug: "ros-rcs",
            },
            {
                text: {
                    ko: "단계별 아티팩트 보드, 파라미터 계층 다이어그램, 경로 노드 기반 작업 편집기",
                    en: "A per-stage artifact board, parameter layer diagrams, and a task editor that hangs tasks on route nodes",
                },
            },
            {
                text: {
                    ko: "Qt 6 데스크톱 운영 앱: 지도·코스트맵·경로·스캔·TF 시각화, 지도 드래그로 경유지 주행 지시, 화면 조이스틱",
                    en: "A Qt 6 desktop operations app: map, costmaps, path, scan and TF on screen, waypoint drives set by dragging on the map, an on-screen joystick",
                },
                slug: "ros-amr-navigation",
            },
        ],
        items: [
            skill("TypeScript", "ts"),
            skill("React", "react"),
            skill("Three.js", "threejs"),
            skill("Electron", "electron"),
            { label: "Capacitor", icon: { logo: `${BRAND}capacitor` } },
            skill("Qt 6", "qt"),
        ],
    },
    {
        id: "ai",
        title: "AI",
        level: {
            ko: "AI를 로봇 제품 기능으로 통합하는 일과, AI 에이전트를 팀으로 구성해 개발 생산성을 높이는 일을 함께 합니다.",
            en: "AI built into products, and AI agents run as a team to build them.",
        },
        evidence: [
            {
                text: {
                    ko: "RCS AI 탭: 채팅 서버가 로컬 LLM(Ollama)으로 명령의 의도를 해석해 로봇에 주행 목표를 전달",
                    en: "The RCS AI tab: a chat server reads the intent of a command with a local LLM (Ollama) and sends the robot a drive goal",
                },
                slug: "ros-rcs",
            },
            {
                text: {
                    ko: "AMR 스택의 채팅 명령 처리기: 명령은 규칙으로 해석해 실행하고, 로컬 LLM(Ollama) 응답은 안내로만 표시하며 실행하지 않음",
                    en: "The AMR stack's chat command processor: commands are read by rules and run, while the local LLM's (Ollama) answers are shown as text and never run",
                },
                slug: "ros-amr-navigation",
            },
            {
                text: {
                    ko: "RES: 단독 기획·설계한 제품을 Claude Code와 협업해 구현 — 명세 ID(SCR~EXC)·결정 기록·테스트·시각 검증으로 작업 통제",
                    en: "RES: a product planned and designed alone, built with Claude Code - the work held to spec IDs (SCR to EXC), decision records, tests and visual checks",
                },
                slug: "res",
            },
        ],
        items: [
            { label: "Claude Code", icon: { logo: `${BRAND}claude/ffffff` } },
            { label: "MCP", icon: { logo: `${BRAND}modelcontextprotocol/ffffff` } },
            { label: "Ollama", icon: { logo: `${BRAND}ollama/ffffff` } },
        ],
    },
];

export const SKILL_GROUPS: readonly SkillGroup[] = SKILL_GROUPS_ALL.map(
    (group: SkillGroup): SkillGroup =>
);

/**
 * The project pages a work project links to. Each belongs to the work projects alone: it stays off the
 * research & side projects grid, and its page leads back to the work projects.
 */
export const WORK_SLUGS: ReadonlySet<string> = new Set(
    CAREER.flatMap((career: Career) =>
        career.projects.flatMap((project: CareerProject) => (project.slug === undefined ? [] : [project.slug])),
    ),
);

/**
 * A research & side project's main data flow, by its page's slug: drawn where its card has no picture,
 * as on the work projects' cards (jmkang 12-08: the side projects in long rows like the work ones). Each
 * is the "한눈에 보는 구조" diagram of its page, cut to the main path; the lit steps are the package's own.
 */
export const SIDE_FLOWS: Readonly<Record<string, readonly FlowStep[]>> = {
    "ros-follow-navigation": [
        { label: { ko: "LiDAR", en: "LiDAR" }, sub: "/scan" },
        { label: { ko: "물체 검출·추적", en: "Object detection, tracking" }, sub: "follow_object_server", key: true },
        { label: { ko: "대상 고정·재획득", en: "Target lock, reacquire" }, sub: "follow_navigator", key: true },
        { label: { ko: "P 제어·안전 장치", en: "P control, safety" }, sub: "follow_controller_server", key: true },
        { label: { ko: "TurtleBot3", en: "TurtleBot3" }, sub: "/cmd_vel" },
    ],
    "ros-slam-mapper": [
        { label: { ko: "LiDAR·휠 오도메트리", en: "LiDAR, wheel odometry" }, sub: "/scan · /odom" },
        { label: { ko: "스캔 필터", en: "Scan filter" }, sub: "slam_laser_filter", key: true },
        { label: { ko: "스캔 매칭·서브맵", en: "Scan matching, submaps" }, sub: "slam_pgraph_server", key: true },
        { label: { ko: "포즈 그래프·루프 클로저", en: "Pose graph, loop closure" }, sub: "PoseGraphServer", key: true },
        { label: { ko: "점유 격자 지도", en: "Occupancy grid" }, sub: "/slam/map/temp · TF" },
    ],
    "ros-teleop-twist": [
        { label: { ko: "키보드", en: "Keyboard" }, sub: "termios raw" },
        { label: { ko: "키 입력 스레드", en: "Key listener thread" }, sub: "POSIX threads", key: true },
        { label: { ko: "속도 상태", en: "Velocity state" }, sub: "mutex", key: true },
        { label: { ko: "rclc 타이머·퍼블리셔", en: "rclc timer, publisher" }, sub: "rclc executor", key: true },
        { label: { ko: "/cmd_vel", en: "/cmd_vel" }, sub: "Twist" },
    ],
    pictomaker: [
        { label: { ko: "브라우저", en: "Browser" }, sub: "React · MediaPipe" },
        { label: { ko: "JWT·OAuth2 인증", en: "JWT, OAuth2 auth" }, sub: "Spring Security", key: true },
        { label: { ko: "REST API", en: "REST API" }, sub: "Spring Boot · Swagger", key: true },
        { label: { ko: "RDS·S3", en: "RDS, S3" }, sub: "JPA · MySQL", key: true },
    ],
    "ros-mqtt-bridge": [
        { label: { ko: "ROS 2 그래프", en: "ROS 2 graph" }, sub: "topics · services", both: true },
        { label: { ko: "동적 브리지", en: "Dynamic bridge" }, sub: "rclpy · CDR · JSON", both: true, key: true },
        { label: { ko: "MQTT 브로커", en: "MQTT broker" }, sub: "MQTT 3.1.1", both: true },
        { label: { ko: "원격 클라이언트", en: "Remote clients" } },
    ],
};

// Facts from the project pages, each checked against its lines (12-07); the RCS case's cause and fix are
// from jmkang's own investigation (11-30). Each case is also its project page's section 04 (CaseSection).
export const TROUBLESHOOTING: readonly Case[] = [
    {
        title: { ko: "RCS 지도에서 책상이 이중으로 보인 문제", en: "Doubled desks on the RCS map" },
        symptom: {
            ko: "주행을 녹화하는 동안 RCS 3D 화면의 지도에서 책상이 두 겹으로 보였다.",
            en: "While a drive was recorded, the desks on the RCS 3D map showed up twice.",
        },
        trace: {
            ko: "SLAM 지도(/map)만 봐서는 설명되지 않아, 렌더링된 화면을 월드의 실제 벽면과 겹쳐 비교했다. 지도 자체는 맞았다.",
            en: "The SLAM map (/map) alone did not explain it, so I laid the rendered screen over the world's real walls. The map itself was right.",
        },
        cause: {
            ko: "SLAM이 아니라 화면 코드였다. 같은 크기의 격자가 들어오면 픽셀만 교체해, 크기가 고정된 채 따라 움직이는 지역 코스트맵 창이 처음 받은 자리에 계속 그려졌다.",
            en: "The screen code, not SLAM: a grid of the same size only had its pixels swapped, so the fixed-size rolling local costmap stayed drawn where it first arrived.",
        },
        fix: {
            ko: "격자의 원점이나 해상도가 바뀌면 메시를 다시 만들도록 고친 뒤 주행을 다시 녹화했다.",
            en: "The mesh is rebuilt when the grid's origin or resolution changes; the drive was then recorded again.",
        },
        result: {
            ko: "다시 녹화한 주행에서는 지역 코스트맵이 로봇을 따라 그려지고 책상도 한 겹으로 보였다.",
            en: "In the drive recorded again, the local costmap followed the robot and each desk showed once.",
        },
        slug: "ros-rcs",
        period: "2026.04",
        stack: ["React 18", "Three.js", "MQTT.js"],
    },
    {
        title: { ko: "골프 카트 CAN 제어 — 끊긴 명령과 지오펜스", en: "Golf cart CAN control - lost commands and the geofence" },
        symptom: {
            ko: "차량은 정해진 CAN 프레임만 해석하는데, 속도 제어 노드는 /cmd_vel이 올 때만 명령을 낸다. 사람이 운전하던 카트가 지오펜스에 다가가는 경우도 다뤄야 한다.",
            en: "The vehicle reads only fixed CAN frames, yet the speed controller sends a command only when a /cmd_vel arrives. The cart may also be driven by a person straight towards a geofence.",
        },
        trace: {
            ko: "송신을 50ms 주기로 정리하고, 주기마다 첫 명령이 왔는지, 가속·제동 메시지가 1.0초 안에 왔는지 확인한다. 지오펜스는 위치 메시지마다 영역 종류와 거리로 판정한다.",
            en: "Sending moved to a fixed 50 ms tick, which checks on every tick that a first command has come and that throttle and brake messages arrived within the last 1.0 s. The geofence is checked on every position message.",
        },
        cause: {
            ko: "송신을 메시지 도착에 맡기면, 메시지가 끊길 때 차량으로 나가는 프레임도 끊기고 이를 알아챌 곳이 없다. 송신 주기와 끊김 판정은 CAN 소켓을 여는 노드 한 곳에 있어야 한다.",
            en: "If sending waits for messages, the frames to the vehicle stop when the messages stop, and nothing notices. The send rate and the lost-command check have to live in the one node that opens the CAN socket.",
        },
        fix: {
            ko: "CAN 매니저가 최신 명령을 50ms마다 다시 보내고, 1.0초 넘게 새 명령이 없으면 그 명령의 송신을 멈춘다. 지오펜스에 다가가면 제어권을 넘겨받아 속도 0·제동으로 세우고, 안에서 D 기어로 바퀴가 돌면 다시 제동한다.",
            en: "The CAN manager resends the latest command every 50 ms and stops after 1.0 s without a new one. Near a geofence it takes control and stops the cart at zero speed with the brake, and brakes again if the wheels turn in D inside the fence.",
        },
        result: {
            ko: "이 제어 파이프라인으로 골프장 필드에서 실차 주행 시험을 진행했다. 포트폴리오의 골프 카트 영상이 그 시험이다.",
            en: "The cart ran its field driving trial on a golf course on this control chain; the golf cart video in this portfolio is that trial.",
        },
        slug: "ros-vehicle-control",
        period: "2025.01 – 2025.04",
        stack: ["ROS 2 Humble", "C++17", "SocketCAN", "epoll"],
    },
    {
        title: { ko: "온라인 SLAM 중 늦게 오거나 바뀌는 지도", en: "A map that arrives late or changes during online SLAM" },
        symptom: {
            ko: "온라인 SLAM에서는 내비게이션 노드가 /map보다 먼저 켜질 수 있고, 주행 중에도 지도의 크기·원점·해상도가 바뀐다.",
            en: "With online SLAM the navigation nodes can be up before /map arrives, and the map's size, origin and resolution change while the robot drives.",
        },
        trace: {
            ko: "지도·TF가 없거나 바뀌는 경우의 동작을 먼저 정했다. 크기 0·해상도 0 이하·데이터 길이가 맞지 않는 지도는 거부하고, TF 조회가 일시적으로 실패하면 해당 요청만 실패 처리한다.",
            en: "I first decided what happens when the map or TF is missing or changes: a map of zero size, zero or negative resolution or the wrong length is refused, and a brief TF lookup failure fails only that one request.",
        },
        cause: {
            ko: "노드가 지도·TF가 늘 있다고 가정하면, 지도가 오기 전이나 크기·원점이 바뀌는 순간 코스트맵과 경로 계획이 맞지 않는 격자를 쓰게 된다.",
            en: "Nodes that assume the map and TF are always there use a grid that no longer fits, before the map arrives or the moment its size or origin changes.",
        },
        fix: {
            ko: "자체 Lifecycle 매니저가 코스트맵부터 목표를 받는 노드까지 순서대로 기동하고 200ms마다 상태를 확인한다. 지도가 없으면 코스트맵이 기다리고, 크기·원점·해상도가 바뀌면 최신 지도로 다시 만든다.",
            en: "A lifecycle manager of its own brings the nodes up in order, from the costmap to the nodes that take goals, checking every 200 ms. The costmap waits for /map, and is rebuilt from the latest map when its size, origin or resolution changes.",
        },
        result: {
            ko: "Humble 기준으로 만든 스택을 Jazzy 환경에서 코드 수정 없이 빌드해, Gazebo 시뮬레이션에서 slam_toolbox가 지도를 실시간으로 만드는 동안 7개 경유점으로 복도를 순환 주행했다.",
            en: "Built for Humble, the stack also built on Jazzy without a code change, and in a Gazebo simulation it looped a corridor through 7 waypoints while slam_toolbox mapped live.",
        },
        slug: "ros-amr-navigation",
        period: "2026.03 – 2026.07",
        stack: ["ROS 2 Humble", "C++17", "rclcpp_lifecycle", "slam_toolbox"],
    },
    {
        title: { ko: "현장마다 다른 GPS ↔ SLAM 좌표 정합", en: "GPS and SLAM coordinates aligned per site" },
        symptom: {
            ko: "실외 로봇은 SLAM 지도 위 미터 좌표로, GPS 수신기는 경위도로 위치를 낸다. 둘을 오가려면 지도가 지구 위 어디에, 얼마나 기울어, 어떤 축척으로 놓였는지 알아야 한다.",
            en: "An outdoor robot locates itself in meters on the SLAM map, the GPS receiver in longitude and latitude. Converting between them needs where the map sits on the earth, how it is rotated and its scale.",
        },
        trace: {
            ko: "C++ 버전은 2023년 11월부터 기준점 하나와 고정 축척(0.05m/px)으로 변환했다. 이를 토픽·서비스는 그대로 둔 채 Python(rclpy)으로 재작성하며 변환식을 새로 세웠다.",
            en: "From November 2023 the C++ version converted from one reference point and a fixed scale (0.05 m/px). I rewrote it in Python (rclpy), keeping its topics and service, and rebuilt the conversion.",
        },
        cause: {
            ko: "지도의 위치·회전·축척은 현장 지도마다 다르고, 현장에서 잰 점으로 구해야 한다.",
            en: "A map's position, rotation and scale differ for every site map and must come from points surveyed on site.",
        },
        fix: {
            ko: "기준점 두 개의 SLAM 픽셀과 측량 경위도로 x·y축별 m/px를 산출하고, 회전각은 지도 하단 양 끝점의 경위도로 구한다. 파라미터 16개는 현장별 YAML 하나에 두고 노드가 시작할 때 한 번 보정한다.",
            en: "Per-axis m/px comes from the SLAM pixels and surveyed coordinates of two reference points, the rotation from the GPS positions at both ends of the map's bottom edge. The 16 parameters live in one YAML per site, and the node calibrates once at start.",
        },
        result: {
            ko: "새 현장은 YAML과 launch 파일 한 쌍을 더하고 노드를 다시 띄워 맞춘다.",
            en: "A new site is one more YAML and launch pair and a node restart.",
        },
        slug: "ros-gps-slam-conversion",
        period: "2023.10 – 2024.05",
        stack: ["ROS 2 Foxy", "Python", "rclpy", "C++"],
    },
];

/** A project page's cases, in their order: its section 04 (CaseSection), the one source of their words. */
export const casesFor = (slug: string): readonly Case[] => TROUBLESHOOTING.filter((item: Case): boolean => item.slug === slug);

// Checked when the site builds: a page shows one case open and at most one folded (plan C).
for (const slug of new Set(TROUBLESHOOTING.map((item: Case): string => item.slug))) {
    if (casesFor(slug).length > 2) throw new Error(`${slug}: a project page shows two cases at most (one open, one folded)`);
}

/** The work project a project page belongs to, by the page's slug. */
export function careerProjectOf(slug: string): CareerProject | undefined {
    return CAREER.flatMap((career: Career): readonly CareerProject[] => career.projects).find((project: CareerProject): boolean => project.slug === slug);
}

/** A project's main data flow by its page's slug: its work card's, else its research & side card's. */
export function flowOf(slug: string): readonly FlowStep[] | undefined {
    return careerProjectOf(slug)?.flow ?? SIDE_FLOWS[slug];
}

// Withheld work: its card shows the warning sign (shotsOf), its page's header the flow (hero: diagram) - a slip
// stops the build instead of a real screen on the card or a page header without its flow.
for (const project of CAREER.flatMap((career: Career): readonly CareerProject[] => career.projects)) {
    if (project.nda !== undefined && (project.flow === undefined || project.shots !== undefined)) {
        throw new Error(`${project.title.en}: withheld work shows the warning sign on its card and its flow on its page - give it a flow and no shots`);
    }
    if ((project.nda !== undefined) !== (project.cover !== undefined)) {
        throw new Error(`${project.title.en}: withheld work, and only withheld work, has a deck cover`);
    }
    if (project.cover !== undefined && (project.cover.facts.length < 2 || project.cover.facts.length > 3)) {
        throw new Error(`${project.title.en}: a deck cover shows two or three facts`);
    }
}

/** The general areas a stack panel's rows may name, in the one order the rows keep (jmkang 12-09). */
/** The stack panel's areas, in their order (the PDF's contents matrix has a column each). */
export const STACK_AREAS: readonly string[] = ["Robot", "Backend", "Frontend", "Database", "Data", "Infra", "AI"];

// Every work card shows its stack by area and two or three facts under it.
for (const project of CAREER.flatMap((career: Career): readonly CareerProject[] => career.projects)) {
    const layers: readonly StackLayer[] = project.layers ?? [];
    const facts: number = project.meta?.length ?? 0;
    if (layers.length < 1 || layers.length > 5) throw new Error(`${project.title.en}: a stack panel has one to five rows`);
    if (facts < 2 || facts > 3) throw new Error(`${project.title.en}: a card has two or three facts under its stack panel`);
    let last: number = -1;
    for (const layer of layers) {
        const at: number = STACK_AREAS.indexOf(layer.name.en);
        if (at === -1) throw new Error(`${project.title.en}: "${layer.name.en}" is not a stack area (${STACK_AREAS.join(", ")})`);
        if (at <= last) throw new Error(`${project.title.en}: stack rows follow the order ${STACK_AREAS.join(", ")}, once each`);
        last = at;
    }
}

// Principles the RES documents state, each where it shows (res-planning, res-server, res-client).
export const PRINCIPLES: readonly Principle[] = [
    {
        title: { ko: "관리 서버는 로봇을 직접 제어하지 않는다", en: "The management server never drives the robot" },
        why: {
            ko: "서버가 주행 명령을 중계하면 실패 지점이 늘어 로봇 고장과 구별하기 어렵고, 실행 상태를 가진 로봇 런타임과 어긋나며, 명령이 엉뚱한 로봇으로 갈 여지도 생긴다.",
            en: "A server relaying drive commands adds a failure that looks like the robot's own, drifts from the robot runtime that holds the execution state, and adds one more place where a command can reach the wrong robot.",
        },
        where: {
            ko: "RES — 관리 서버는 로봇에 명령을 보내지 않고 스트림도 중계하지 않는다. 주행 명령과 원격 운전 cmd_vel은 화면이 각 로봇의 런타임(VRR)에 직접 보낸다.",
            en: "RES - the server never writes to a robot or relays a stream; drive commands and teleop cmd_vel go from the screen straight to each robot's VRR.",
        },
        slug: "res-server",
    },
    {
        title: { ko: "확인되지 않은 것은 통과로 치지 않는다", en: "What is unverified never counts as a pass" },
        why: {
            ko: "운영자는 \"하드웨어가 고장을 보고함\"과 \"하드웨어 상태를 확인할 수 없음\"을 구분해야 한다.",
            en: "The operator has to tell \"the hardware reports a fault\" from \"the hardware cannot be seen\".",
        },
        where: {
            ko: "RES 대시보드 — 출발 전 점검은 ok·fail·unknown 세 값이고, 위치 추정이 unknown이면 Start가 막힌다. 서버도 확인되지 않은 설정 권한을 '비어 있음'으로 치지 않는다.",
            en: "RES dashboard - each preflight check is ok, fail or unknown, and an unknown localization keeps Start disabled. Nor does the server treat an unconfirmed config lock as free.",
        },
        slug: "res-client",
    },
    {
        title: { ko: "기어가 곧 안전 잠금이다", en: "The gear is the safety gate" },
        why: {
            ko: "P는 잠긴 상태다 — 어떤 주행 명령도 나가지 않고, 움직이던 로봇도 세워 그 자리에 붙잡아 둔다. 별도의 시동(ARM) 스위치 대신 기어 상태가 명령 발행 허용 여부를 정한다.",
            en: "P is a closed gate: nothing drives, and a rolling robot is brought to rest and held. Instead of a separate arming switch, the gear opens and closes command publishing.",
        },
        where: {
            ko: "RES 원격 운전 — P에서는 속도 명령이 나가지 않고, 후진 중 D·전진 중 R은 거절된다. 미션이 끝나도 P에 남아 운전자가 직접 기어를 넣는다. 인터록은 CSS가 아닌 상태 모델에 있다.",
            en: "RES teleop - nothing is commanded in P, D is refused while rolling back and R while rolling forward; after a mission it stays in P until the driver shifts. The interlock lives in a state model, not in CSS.",
        },
        slug: "res-client",
    },
    {
        title: { ko: "틀린 정보를 확실한 것처럼 그리지 않는다", en: "Never draw something wrong with confidence" },
        why: {
            ko: "틀린 위치를 확신 있게 보여주면 아무것도 안 보여주는 것보다 운영자에게 더 나쁘다. 추측한 데이터를 실제처럼 보이게 두지 않는다.",
            en: "A wrong pose shown with confidence is worse for the operator than none at all, so nothing made up is allowed to pass for real data.",
        },
        where: {
            ko: "RES 화면 — TF가 끊기면 추측 위치로 로봇을 그리던 처리를 되돌렸고, 위치를 모르면 로봇을 그리지 않는다. 로봇 카드는 신원 충돌 경고를 정상(초록) 헬스 상태보다 우선 표시한다.",
            en: "RES screens - the fallback that drew a robot at a guessed pose when TF was lost was reverted, a robot with no pose is not drawn, and a robot card shows an identity conflict before its green health.",
        },
        slug: "res-client",
    },
];

// One chain of the RES ID scheme, as the planning and design pages write it (res-planning.md:60, 86-98, 195).
export const SPEC_CHAIN: SpecChain | undefined = {
    intro: {
        ko: "화면·기능·인터페이스·상태·예외를 하나의 ID 체계로 연결한 명세서를 작성하고, 모든 결정과 근거를 문서와 커밋에 남깁니다. 여덟 종의 ID(SCR·UI·CTL·FNC·API·ROS·STA·EXC)로 화면에서 기능, 인터페이스, 상태와 예외까지 추적합니다. 아래는 대시보드의 주행 명령(Start·Pause·Cancel)을 명세에서 코드까지 따라간 예입니다.",
        en: "I write specifications that tie screens, features, interfaces, states and exceptions into one ID scheme, with every decision and its reason kept in documents and commits. Eight kinds of ID (SCR, UI, CTL, FNC, API, ROS, STA, EXC) trace a screen to its features, interfaces, states and exceptions. Below, the dashboard's drive commands (Start, Pause, Cancel) are followed from the spec to the code.",
    },
    links: [
        {
            layer: { ko: "화면", en: "Screen" },
            id: "02 Dashboard",
            text: { ko: "화면 정의서의 대시보드 — 기존 코드를 기준으로 AS-IS를 작성했다.", en: "The dashboard's screen definition, written AS-IS from the existing code." },
        },
        {
            layer: { ko: "기능", en: "Feature" },
            id: "FNC-DASH-024",
            text: {
                ko: "기능 명세서 — 대시보드의 Start·Pause·Cancel 주행 명령을 기능 항목으로 적었다.",
                en: "The feature spec lists the dashboard's Start, Pause and Cancel drive commands as a feature.",
            },
        },
        {
            layer: { ko: "인터페이스", en: "Interface" },
            id: "POST …/command",
            text: {
                ko: "화면이 로봇의 VRR core에 직접 보내는 goal·pause·cancel — 관리 서버는 이 흐름에 없다.",
                en: "Goal, pause and cancel go from the screen straight to the robot's runtime (VRR) - the management server is not in this path.",
            },
        },
        {
            layer: { ko: "상태", en: "State" },
            id: "STA ESTOP",
            text: {
                ko: "명세에서 비상정지는 ok·fail·unknown 세 상태이고 unknown은 통과가 아니다. 주행 상태는 클릭이 아니라 로봇이 보낸 상태로 확정한다.",
                en: "In the spec the e-stop has three states, ok, fail and unknown, and unknown is not a pass. The drive state is confirmed by the robot's report, not by the click.",
            },
        },
        {
            layer: { ko: "예외", en: "Exception" },
            id: "EXC-COMM-003",
            text: { ko: "상태·예외 명세 — Cancel을 확인할 수단이 없을 때의 처리.", en: "The exception spec: what happens when nothing can confirm a Cancel." },
        },
        {
            layer: { ko: "코드", en: "Code" },
            id: "docs/06 → code",
            text: {
                ko: "코드가 명세보다 앞선 곳은 코드를 따른다 — Cancel은 한 번 클릭하고 스트림으로 확정한다. 비상정지는 로봇 런타임이 그 상태를 내보내지 않으면 점검 대상에서 빼고 N/A(해당 없음)로 표시한다. 상태를 보낼 수 있는데 모르는 unknown과는 구분한다.",
                en: "Where the code moved ahead of the spec, the code wins: Cancel is one click, confirmed from the stream. The e-stop is left out of the checks and shown as N/A when the robot runtime does not publish it - kept apart from unknown, where the state exists but is not known.",
            },
        },
    ],
    slug: "res-planning",
};

/** What opens 일하는 방식's AI-team part (it was the intro's fourth paragraph until 12-08). */
export const AI_TEAM_INTRO: Localized = {
    ko: "AI 에이전트를 하나의 팀처럼 구성해 협업합니다. 세션마다 역할을 나누어 맡기고 서로 논의·검토하며 공동의 목표를 완수하도록 이끌되, 방향 설정과 최종 판단은 제가 직접 내립니다.",
    en: "I work with AI agents as a team: each session takes one role, the sessions review each other's work toward one shared goal, and I keep the direction and the final call.",
};

/**
 * The AI team's working loop, drawn over the practices above: decisions in documents, a session per
 * role, approval before anything leaves the machine, then proof by measurement.
 */
export const AI_FLOW: readonly FlowStep[] = [
    { label: { ko: "문서로 결정", en: "Decide in docs" }, sub: "wiki · design" },
    { label: { ko: "역할별 세션", en: "A session per role" }, sub: "FE · BE · vision", key: true },
    { label: { ko: "단계별 승인", en: "Approve each step" }, sub: "robot · wiki · push" },
    { label: { ko: "근거로 검증", en: "Prove it" }, sub: "screenshot · overlay" },
];

/** Where in the work a failure happened. */
export type FailureStage = "plan" | "design" | "build";

export const STAGE_LABEL: Readonly<Record<FailureStage, Localized>> = {
    plan: { ko: "기획", en: "Planning" },
    design: { ko: "설계", en: "Design" },
    build: { ko: "구현", en: "Build" },
};

/** How I work's failures (Gemini's plan, 12-09): what failed, what it taught, and what changed after. */
export interface Failure {
    readonly stage: FailureStage;
    readonly title: Localized;
    readonly whatFailed: Localized;
    readonly lesson: Localized;
    readonly improvement: Localized;
    readonly period?: string;
    /** The project page it belongs to. */
    readonly slug?: string;
}

// Each case checked against its commits, design documents and project pages (12-09); nothing beyond them.
export const FAILURES: readonly Failure[] = [
    {
        stage: "design",
        title: {
            ko: "공유 Gazebo 월드를 반나절 만에 버리고 로봇마다 자기 월드를 갖게 했다",
            en: "A shared Gazebo world, dropped within half a day for one world per robot",
        },
        whatFailed: {
            ko: "2026-09-16 아침, 시뮬레이션 로봇들이 월드 컨테이너 하나를 함께 쓰게 배치하자 그날 하루에 다섯 가지 문제가 났다. 참값 브리지가 로봇마다 월드 전체를 복제했고, 재기동한 로봇의 유령 몸체가 남았으며, 한 로봇의 플러그인 실패가 공유 Gazebo 서버를 반쯤 죽여 다른 로봇의 navigation2까지 쓰러뜨렸다. 여기에 기동 순서 경합과 모델 캐시 소유권 문제도 있었다.",
            en: "On 2026-09-16 the simulated robots shared one world container, and five problems came up that day: every robot's ground-truth bridge copied the whole world, a restarted robot left a ghost body, and one robot's plugin failure half-killed the shared Gazebo server and took another robot's navigation2 down with it. There was also a start-up race and a model cache nobody owned.",
        },
        lesson: {
            ko: "월드 하나에 걸린 사실을 로봇별 사실처럼 나눠 쓰면 안 되고, 고장 단위와 수명이 같은 것은 한 상자에 함께 넣는다.",
            en: "Facts that belong to one world are not shared out as if they were each robot's; what fails and lives together goes in one box.",
        },
        improvement: {
            ko: "같은 날 오후 월드 이미지를 지우고 \"로봇 1대 = 컨테이너 1개 = 월드 1개\"로 바꿨다. 월드가 로봇과 함께 뜨고 함께 죽으니 다섯 문제가 모두 사라졌고, 기동 대기 코드도 지웠다. 이 구조 그대로 2026-10-23에는 시뮬레이션 로봇 6대를 한 서버에서 동시에 주행시켰다. 대가로 로봇끼리 시뮬레이션 안에서 서로를 보지 못하는데, 이것은 알고 내린 선택이다.",
            en: "That afternoon the world image was removed: one robot, one container, one world. The world starts and stops with its robot, so all five problems went away, and the start-up wait code went too. On the same layout, six simulated robots drove at once on one server on 2026-10-23. The cost, chosen knowingly: robots cannot see each other in the simulation.",
        },
        period: "2026.09.16",
        slug: "robot-runtime",
    },
    {
        stage: "design",
        title: { ko: "rosbridge를 걷어내려다 rosbridge가 대신 하던 일을 찾았다", en: "Replacing rosbridge showed what rosbridge had been doing" },
        whatFailed: {
            ko: "2026-08-18 GUI에 rosbridge를 기본값으로 둔 채 런타임 stream WebSocket 경로를 나란히 붙이자, 새 스트림은 rosbridge가 대신 해 주던 일을 하지 못했다. 한 번만 발행되는 지도와 고정 좌표 변환은 늦게 붙은 화면에 오지 않았고, 좌표 변환은 스트림 단위로 통째로 스로틀됐다. 그 결과 odom이 389프레임 오는 동안 map→odom은 0프레임이라 레이저 스캔을 지도에 놓을 수 없었다. 격자 칸도 10진 JSON 텍스트로 보내 1006×1674 격자 한 장이 3.63 MB였다.",
            en: "On 2026-08-18 the runtime's stream WebSocket was added to the GUI beside rosbridge, which stayed the default, and it did not yet do what rosbridge had done for it. A map and static transforms published once never reached a screen that joined late, and transforms were throttled per stream, so odom got 389 frames while map→odom got none and laser scans could not be placed on the map. Grid cells went as decimal JSON text: 3.63 MB for one 1006×1674 grid.",
        },
        lesson: {
            ko: "전송 경로를 바꿀 때는 옛 경로가 말없이 해 주던 일을 먼저 목록으로 만들고, 새 경로가 그 일을 다 덮을 때까지 옛 경로를 기본값으로 둔다.",
            en: "Before changing a transport, list what the old path did quietly, and keep it the default until the new one covers all of it.",
        },
        improvement: {
            ko: "같은 날 런타임이 latched 스트림 보관·재전송, 좌표 변환 간선별 스로틀·보관을 맡았다. 지도·스캔·코스트맵이 화면에 그려지는 것을 확인한 뒤 rosbridge와 전송 선택 설정을 지웠다(GUI 0.3.0). 이어서 격자를 deflate로 보내게 바꿔 한 장의 크기와 런타임 쪽 인코딩 시간이 3.63 MB·54.1 ms에서 0.16 MB·4.4 ms로 줄었다.",
            en: "The same day the runtime took over keeping and resending latched streams, and throttling and keeping transforms per edge. Once maps, scans and costmaps drew on screen, rosbridge and the transport switch were removed (GUI 0.3.0). Grids then went out deflated: 3.63 MB and 54.1 ms of encoding became 0.16 MB and 4.4 ms.",
        },
        period: "2026.08.18",
        slug: "res",
    },
    {
        stage: "build",
        title: { ko: "원격 운전 탭 두 개가 0 명령으로 서로 부딪힌 일", en: "Two teleop tabs fighting over zero commands" },
        whatFailed: {
            ko: "2026-09-15에 처음 만든 원격 운전 화면은 ARM 토글과 비상정지 버튼을 따로 두었고, ARM 상태인 동안 20 Hz로 계속 발행했다. 그래서 ARM만 해 둔 탭이 보낸 0 twist가 운전 중인 탭의 명령과 섞였고, 로봇이 울컥거리다 멈췄다.",
            en: "The first teleop screen (2026-09-15) had its own ARM toggle and e-stop button, and published at 20 Hz the whole time it was armed. An armed but idle tab's zero twist mixed with the driving tab's commands, and the robot lurched and stopped.",
        },
        lesson: {
            ko: "명령은 운전자가 실제로 조작하는 동안만 보내고, 멈춤은 짧게 알린 뒤 조용해져야 한다. 화면이 켜져 있다는 것만으로 발행하면 안 된다.",
            en: "Send commands only while the driver is actually driving, say stop briefly, then go quiet; a screen being on is not a reason to publish.",
        },
        improvement: {
            ko: "2026-09-15 14:20, 명령이 0이 아닐 때만 발행하고 멈춘 뒤에는 600 ms 동안만 0 twist를 보낸 다음 조용해지도록 고쳤다. 이후 켜 두기만 한 탭은 명령을 보내지 않는다. 조용해진 뒤의 멈춤은 명령이 500 ms 동안 오지 않으면 0 twist를 한 번 보내는 로봇 쪽 런타임이 맡는다. 다음 날에는 ARM 토글·비상정지 버튼·명령 수치 칸을 걷어내고, 자동 변속기의 P·R·N·D 셀렉터 하나가 방향과 발행 여부를 함께 정하게 했다. P에서는 아무것도 발행하지 않는다.",
            en: "At 14:20 on 2026-09-15 it was changed to publish only while the command is nonzero, send a zero twist for 600 ms after a stop, then go quiet: a tab only left on sends nothing. The quiet after that belongs to the robot-side runtime, which sends one zero twist once no command has arrived for 500 ms. The next day the ARM toggle, e-stop button and command readout gave way to a single P·R·N·D selector, as in an automatic car, that sets both the direction and whether anything is sent. P sends nothing.",
        },
        period: "2026.09.15",
        slug: "res-client",
    },
];
