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
    readonly src: string;
    readonly alt: Localized;
    /** A short silent screen recording (WebM), looping on the card while it is in view. */
    readonly video?: string;
}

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

/** One project done at a company. `slug` links it to a project page where that page exists in the language. */
export interface CareerProject {
    readonly title: Localized;
    /** The drawn tile when there are no shots: the ROS mark or an app window. */
    readonly mark: "ros" | "app";
    /** Screens from the project; the first is the card's picture, the rest can be flipped to. */
    readonly shots?: readonly Shot[];
    /** The main data flow, drawn in place of a picture when there are no shots. */
    readonly flow?: readonly FlowStep[];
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
    avatar: "https://avatars.githubusercontent.com/u/87562370?v=4",
    role: { ko: "Robotics Product Engineer", en: "Robotics Product Engineer" } satisfies Localized,
    /** The line above the home page's heading and the PDF's name. */
    eyebrow: "END-TO-END ROBOTICS PRODUCT ENGINEER · ROS 2 · FULL STACK · AI AGENTS",
    company: { ko: "MX On Co., Ltd.", en: "MX On Co., Ltd." } satisfies Localized,
    location: { ko: "경기 안양", en: "Anyang, Korea" } satisfies Localized,
    /** The home page's meta description. */
    description: {
        ko: "기획·설계부터 구현까지, ROS부터 백엔드·프론트엔드까지 로봇 소프트웨어를 End-to-End로 개발합니다. AI 에이전트를 역할별 팀으로 구성해 함께 일합니다.",
        en: "Robot software end to end: from planning through design to build, from ROS through the back end to the front end, with AI agents working as a team.",
    } satisfies Localized,
};

export const LINKS: readonly Link[] = [
    { label: "GitHub", href: "https://github.com/reidlo5135", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/reidlo5135cr", icon: "linkedin" },
    { label: "Blog", href: "https://reidlo-sw-develop.tistory.com/", icon: "blog" },
];

export const INTRO: Readonly<Record<Lang, readonly string[]>> = {
    ko: [
        "무엇을 만들지 정의하는 단계부터 시작합니다. 화면·기능·인터페이스·상태·예외를 하나의 ID 체계로 연결한 명세서를 작성하고, 모든 결정과 근거를 문서와 커밋에 남깁니다.",
        "ROS 2(rclcpp·rclpy) 기반의 로봇 소프트웨어를 개발하며, 로봇 데이터를 관리하는 백엔드 서버부터 엔지니어링 도구·관제·원격 제어 화면까지 직접 설계하고 구현합니다.",
        "화면은 정확한 사실만 보여주고, 조작은 직관적으로 반응해야 한다고 생각합니다. 주요 설계 판단은 다이어그램과 문서로 정리해 함께 일하는 구성원들이 같은 그림을 보며 협업할 수 있게 합니다.",
        "AI 에이전트를 하나의 팀처럼 구성해 협업합니다. 세션마다 역할을 나누어 맡기고 서로 논의·검토하며 공동의 목표를 완수하도록 이끌되, 방향 설정과 최종 판단은 제가 직접 내립니다.",
    ],
    en: [
        "I start by deciding what to build: specifications that tie screens, features, interfaces, states and exceptions into one ID scheme, with every decision and its reason kept in documents and commits.",
        "I work on the robot side in ROS 2 (rclcpp · rclpy), and design and build the servers that manage robot data and the screens people use: engineering tools, fleet control and teleoperation.",
        "A screen should show facts, and a control should move the way the hand expects. I keep design decisions in diagrams and documents so the people I work with see the same picture.",
        "I work with AI agents as a team: each session gets a role and a team, the roles debate their way to one shared goal, and I keep the direction and the final call.",
    ],
};

/**
 * the data below is kept as it was - putting this back to true restores everything at once.
 */
export const IEA_VISIBLE: boolean = false;

/** One screen in the home page's showcase; `slug` links it to its project page. */
export interface Showcase {
    readonly src: string;
    readonly caption: Localized;
    readonly slug?: string;
}

/** The screens that turn beside the intro, the tools in turn; `slug` links one to its project page. */
const SHOWCASE_ALL: readonly Showcase[] = [
    {
        src: "/projects/res/dashboard-dark.webp",
        caption: { ko: "Robot Engineering Studio · 관제 대시보드", en: "Robot Engineering Studio · dashboard" },
        slug: "res",
    },
    {
    },
    {
        src: "/projects/rcs/drive.webp",
        caption: { ko: "Robot Control System · Manual 탭 — 실시간 지도 생성 및 주행", en: "Robot Control System · Manual tab — driving while the map is drawn" },
        slug: "ros-rcs",
    },
    {
        src: "/projects/res/teleop.webp",
        caption: { ko: "Robot Engineering Studio · 원격 운전", en: "Robot Engineering Studio · teleoperation" },
        slug: "res",
    },
    {
    },
    {
        src: "/projects/rcs/ai.webp",
        caption: { ko: "Robot Control System · AI 탭 — 채팅 명령 기반 자율주행", en: "Robot Control System · AI tab — a drive ordered in chat" },
        slug: "ros-rcs",
    },
    {
        src: "/projects/res/world-editor.webp",
        caption: { ko: "Robot Engineering Studio · 월드 편집기", en: "Robot Engineering Studio · world editor" },
        slug: "res",
    },
    {
    },
    {
    },
    {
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
            en: "Each Claude Code session gets a role (front end, back end, vision and so on), and the sessions split one goal between them, asking and answering each other in messages. The RES recordings on this site were made that way: the screen session asked the back-end session to place the simulation robots.",
        },
    },
    {
        title: { ko: "문서 기반 의사결정", en: "Decisions live in documents" },
        body: {
            ko: "의사결정 기록과 설계 문서를 사내 위키에 관리하고, 각 세션은 해당 문서를 근거로 작업합니다. 위키 반영은 반드시 제 검토와 승인 이후에만 진행합니다.",
            en: "Decision records and design documents sit in the team wiki, and the sessions work from them. Nothing is written back to the wiki without my say-so.",
        },
    },
    {
        title: { ko: "외부 영향 작업의 단계별 승인", en: "Anything that leaves the machine is approved each time" },
        body: {
            ko: "실물 로봇 명령 전송, 위키 반영, 공개 저장소 push처럼 외부에 영향을 미치는 작업은 매번 직접 승인합니다. 작업 중 정립한 규칙(공유 체크아웃의 커밋 범위 등)은 세션 메모리에 기록해 다음 세션에서도 일관되게 이어갑니다.",
            en: "Sending to a real robot, writing to the wiki and pushing to a public repo each wait for my approval. Rules a session learns on the job (such as what a commit may touch in a shared checkout) go into session memory for the next session.",
        },
    },
    {
        title: { ko: "근거 기반 검증", en: "Proof, not reports" },
        body: {
            ko: "텍스트 보고가 아닌 스크린샷·실측 데이터·오버레이 비교로 직접 확인한 결과만 완료로 인정합니다. RCS 지도에서 책상이 이중으로 겹쳐 보였던 문제도 렌더링 화면을 실제 벽면 구조와 겹쳐 비교한 끝에 원인이 SLAM이 아니라 화면 렌더링 코드에 있음을 규명했습니다.",
            en: "Only what a screenshot, a measurement or an overlay shows counts as done. Doubled desks on the RCS map were traced that way: laying the screen over the real walls showed the cause was the drawing code, not SLAM.",
        },
    },
    {
        title: { ko: "대규모 점검의 병렬 교차 검증", en: "Large checks run as many agents" },
        body: {
            ko: "저장소 전체 감사처럼 범위가 큰 점검 작업은 여러 에이전트에 분할 배정하고, 도출된 결과를 서로 교차 검증하도록 구성합니다.",
            en: "Large checks such as a repository audit are split across many agents, and their findings are checked against each other.",
        },
    },
];

const IEA_PROJECT: CareerProject = {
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
            ko: "ROS 2 파라미터를 구동·센서·위치 추정·Nav2 계층으로 구조화해 노드와 토픽 흐름을 다이어그램으로 시각화하고 릴리스 간 변경점 비교",
            en: "ROS 2 parameters split into drive, sensor, localization and Nav2 layers, drawn as a diagram of nodes and topic flow, and compared between releases",
        },
        {
            ko: "2D 맵·3D 월드 편집, 경로 노드에 작업을 할당하는 작업 편집기, 텔레메트리 차트를 지원하는 시뮬레이션 환경 구축",
            en: "2D map and 3D world, a task editor that attaches tasks to path nodes, and simulation with telemetry charts",
        },
    ],
    stack: ["React 19", "Node.js", "C++17", "Three.js", "NestJS", "TypeORM", "PostgreSQL", "ROS 2 Jazzy", "Nav2", "Gazebo", "URDF", "WebSocket", "Node-API"],
};

/** Newest company first; an empty list hides the section. */
export const CAREER: readonly Career[] = [
    {
        company: { ko: "(주)엠엑스온", en: "MX On Co., Ltd." },
        role: { ko: "Robotics Product Engineer", en: "Robotics Product Engineer" },
        // 확인 필요: 입사 월. 모빌리티네트웍스가 2026-01 에 끝나고 첫 프로젝트가 2026-03 에 시작해서 2026-02 로 두었다.
        start: "2026-02",
        summary: {
            ko: "로봇 엔지니어링 도구와 관제·원격 운전 화면부터 하단의 AMR 내비게이션 스택까지 기획·설계·구현 전 과정을 맡고 있습니다.",
            en: "I own robot engineering tools, fleet control and teleoperation screens, and the AMR navigation stack beneath them, from planning to implementation.",
        },
        projects: [
            ...(IEA_VISIBLE ? [IEA_PROJECT] : []),
            {
                title: { ko: "Robot Engineering Studio (RES)", en: "Robot Engineering Studio (RES)" },
                mark: "app",
                shots: [
                    {
                        src: "/projects/res/tour.webp",
                        video: "/projects/res/tour.webm",
                        alt: { ko: "RES — 경로 주행 대시보드 및 키보드 원격 운전 시연(영상)", en: "RES — a robot on its route, then driven by keyboard (video)" },
                    },
                    { src: "/projects/res/route.webp", alt: { ko: "RES 경로 — ROUTE#144 (Curvature Ladder, 67노드)", en: "RES routes — ROUTE#144 (curvature ladder, 67 nodes)" } },
                    { src: "/projects/res/statistics.webp", alt: { ko: "RES 통계 — 1,519회 주행 지표 카드", en: "RES statistics — metric cards over 1,519 runs" } },
                    { src: "/projects/res/dashboard-dark.webp", alt: { ko: "RES 관제 대시보드", en: "RES dashboard" } },
                    { src: "/projects/res/launcher-dark.webp", alt: { ko: "RES 플리트 런처", en: "RES fleet launcher" } },
                    { src: "/projects/res/teleop.webp", alt: { ko: "RES 원격 운전", en: "RES teleoperation" } },
                    { src: "/projects/res/world-editor.webp", alt: { ko: "RES 월드 편집기", en: "RES world editor" } },
                ],
                period: "2026.08 – 2026.10",
                summary: {
                    ko: "여러 대의 ROS 2·Nav2 로봇을 한 곳에서 관제·시운전·원격 운전하는 엔지니어링·운영 도구. 단일 GUI 코드베이스로 웹·데스크톱·모바일을 모두 지원한다.",
                    en: "An engineering and operations tool to monitor, commission and teleoperate many ROS 2 · Nav2 robots from one place, with one GUI source shipped to web, desktop and mobile.",
                },
                points: [
                    {
                        ko: "화면·기능·인터페이스·상태·예외를 단일 ID 체계로 연결하는 정의서와 설계 문서를 단독 기획·작성",
                        en: "Planned and wrote the specifications and design documents alone, tying screens, features, interfaces, states and exceptions into one ID scheme",
                    },
                    {
                        ko: "플리트 런처, 2D 지도·3D 월드 대시보드, 기어 상태를 안전 잠금으로 연동한 원격 운전 콕핏, 주행 이력·통계·파라미터 자동 튜닝 구현",
                        en: "Fleet launcher, 2D map and 3D world dashboard, a teleoperation cockpit whose gears are the safety lock, run history, statistics and automatic parameter tuning",
                    },
                    {
                        ko: "NestJS·PostgreSQL 기반 관리 서버 및 SLAM 지도를 3D 월드로 변환하는 빌더 패키지 개발",
                        en: "A NestJS · PostgreSQL management server, and a package that turns a SLAM map into a 3D world",
                    },
                    {
                        ko: "로봇 측 NRR(Native Robot Runtime)까지 직접 개발: ROS 2 로봇을 REST·WebSocket·MQTT로 연동하는 C++17 런타임으로, rcl 전담 SDK 위에 core(REST·주행 기록 DB·Nav2 제어)와 stream(WebSocket·MQTT) 두 프로세스를 구성해 시뮬레이션 로봇 구동에 활용",
                        en: "The robot side too - the NRR (Native Robot Runtime): a C++17 runtime that opens a ROS 2 robot over REST, WebSocket and MQTT, with an rcl-only SDK and two processes, core (REST, run DB, Nav2 command) and stream (WebSocket, MQTT). Simulation robots run on it",
                    },
                ],
                stack: ["React 19", "Node.js", "C++17", "Three.js", "NestJS", "PostgreSQL", "Electron", "Capacitor", "ROS 2"],
                slug: "res",
            },
            {
                title: { ko: "Robot Control System (RCS)", en: "Robot Control System (RCS)" },
                mark: "app",
                shots: [
                    {
                        src: "/projects/rcs/drive.webp",
                        video: "/projects/rcs/drive.webm",
                        alt: { ko: "RCS Manual 탭 — 실시간 지도 생성과 함께 복도 일주 주행(영상, 8배속)", en: "RCS Manual tab — a corridor loop while the map is drawn from scratch (video, 8x)" },
                    },
                    { src: "/projects/rcs/manual.webp", alt: { ko: "RCS Manual 탭 — 사무실 지도 위 4개 경유점으로 복도 순환 주행", en: "RCS Manual tab — driving a four-waypoint loop around the office corridor" } },
                    { src: "/projects/rcs/ai.webp", alt: { ko: "RCS AI 탭 — 채팅 명령 기반 자율주행 및 주행 이벤트 타임라인", en: "RCS AI tab — a drive ordered in chat and its navigation events" } },
                    { src: "/projects/rcs/ai-done.webp", alt: { ko: "RCS AI 탭 — 채팅으로 지시한 주행의 완료 보고", en: "RCS AI tab — the chat-ordered drive reported complete" } },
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
                slug: "ros-rcs",
            },
            {
                title: { ko: "자체 AMR 내비게이션 스택", en: "In-house AMR navigation stack" },
                mark: "ros",
                period: "2026.03 – 2026.07",
                summary: {
                    ko: "Nav2를 설정해 쓰는 대신 코스트맵, 전역·지역 경로 계획, 행동 트리(BT) 내비게이터, 복구, 모션 제어를 C++17로 직접 구현한 ROS 2 Humble 내비게이션 스택.",
                    en: "A ROS 2 Humble navigation stack where the costmap, global and local planning, behavior-tree navigator, recovery and motion control are written in C++17 instead of configuring Nav2.",
                },
                points: [
                    {
                        ko: "Nav2 의존성 없이 액션·서비스·메시지 16종을 자체 정의하되, 액션 이름과 결과·피드백 규격은 Nav2와 호환되도록 설계",
                        en: "No Nav2 dependency: 16 actions, services and messages of its own, with action names and results kept compatible with Nav2",
                    },
                    {
                        ko: "Lifecycle 노드와 자체 매니저를 구현하고, 지도가 지연 수신되거나 갱신되어도 안정적으로 대응하는 기동 시퀀스 구축",
                        en: "Lifecycle nodes with their own manager, and a startup that copes with a map arriving late or changing",
                    },
                    {
                        ko: "Qt 6 운영 앱, MQTT 로봇 API, 로컬 LLM과 연동한 AI 명령 처리기(MCP) 개발",
                        en: "A Qt 6 operations app, an MQTT robot API, and an AI command handler (MCP) beside a local LLM",
                    },
                ],
                stack: ["Qt 6", "C++17", "ROS 2 Humble", "slam_toolbox", "BehaviorTree.CPP", "MQTT", "Ollama"],
                shots: [
                    {
                        src: "/projects/amr/drive.webp",
                        video: "/projects/amr/drive.webm",
                        alt: { ko: "RViz2 — 사무실 지도 위 복도 일주 주행(영상, 8배속)", en: "RViz2 — driving a loop around the office corridor (video, 8x)" },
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
        summary: {
            ko: "현금 수송 운영 데이터를 ETL 파이프라인과 KPI 리포트로 표준화하고, Jira 기반 사내 업무 시스템과 DES 분석 자동화 AI Agent를 개발했습니다. 물류 관제 솔루션의 DES 시뮬레이션·분석 아키텍처도 함께 설계했습니다.",
            en: "Standardized cash-logistics operations data into an ETL pipeline and KPI reports, built a Jira-based internal business system and an AI agent that automates DES analysis, and designed the DES simulation and analysis architecture for a logistics control solution.",
        },
        projects: [
            {
                title: { ko: "사내 업무 시스템 웹 서비스", en: "Internal business system web service" },
                slug: "mn-business-system",
                mark: "app",
                period: "2025.12 – 2026.01",
                summary: {
                    ko: "Jira와 사내 데이터를 통합해 일정·업무·조직 운영 지표를 한 화면에서 조회하는 React 대시보드와 백엔드 서버, 그리고 DES 분석을 자동화하는 AI Agent.",
                    en: "A React dashboard and its back end that bring Jira and internal data together to show schedules, work and organization metrics on one screen, with an AI agent that offers DES analysis as a feature.",
                },
                points: [
                    {
                        ko: "Jira API 연동 및 캘린더·HR·ERP 성격의 업무 도메인 요구사항 정의, 정책·권한 체계 설계",
                        en: "Jira API integration, and requirements, policies and permissions for calendar, HR and ERP-like domains",
                    },
                    {
                        ko: "데이터 적재·가공, 비즈니스 로직, RDBMS 연동 및 API 설계와 현황·지표·업무 흐름을 시각화한 React SPA 구현",
                        en: "Data loading and processing, business logic, RDBMS integration and API design, and a React SPA for status, metrics and workflow",
                    },
                    {
                        ko: "OpenAI API로 DES 기반 KPI·재무·현금흐름 분석을 자동화해 리포트 작성 및 의사결정 리드타임 단축",
                        en: "Automated DES-based KPI, finance and cash-flow analysis with the OpenAI API, shortening report and decision lead time",
                    },
                ],
                stack: ["NestJS", "Node.js", "MariaDB", "Prisma", "React", "OpenAI API"],
                flow: [
                    { label: { ko: "Jira·사내 데이터", en: "Jira · internal data" }, sub: "Jira API · RDBMS" },
                    { label: { ko: "백엔드", en: "Back end" }, sub: "NestJS · Prisma", key: true },
                    { label: { ko: "AI Agent", en: "AI agent" }, sub: "OpenAI · DES", key: true },
                    { label: { ko: "대시보드", en: "Dashboard" }, sub: "React SPA", key: true },
                ],
            },
            {
                title: { ko: "K사 현금·의약품 수송 사업 효율성 분석", en: "Cash and medicine transport efficiency analysis (client K)" },
                slug: "mn-transport-analysis",
                mark: "app",
                period: "2025.10 – 2025.12",
                summary: {
                    ko: "현장 운영 엑셀 원본을 Python ETL로 표준 JSON/JSONL 형식으로 변환하고, OEE·CTE·FEE KPI 산출부터 리포트 생성까지 자동화한 분석 파이프라인.",
                    en: "An analysis pipeline that turns field operations' raw Excel into standard JSON/JSONL with Python ETL, computes OEE, CTE and FEE KPIs, and produces reports automatically.",
                },
                points: [
                    {
                        ko: "엑셀 원본 데이터 수집·정제 및 ETL 파이프라인 설계·구현, ETL 단계 내 데이터 검증 규칙 도입으로 KPI 신뢰도 확보",
                        en: "Collected and cleaned the raw Excel and built the ETL pipeline, with validation rules in the ETL stage for trustworthy KPIs",
                    },
                    {
                        ko: "OEE·CTE·FEE 산출 로직과 자동 리포트 생성 체계를 구축해 반복 분석의 재현성과 일관성 확보",
                        en: "OEE, CTE and FEE calculation with automatic reports, making repeated analysis reproducible and consistent",
                    },
                ],
                stack: ["Python 3.12", "Pandas", "JSON/JSONL"],
                flow: [
                    { label: { ko: "엑셀 원본", en: "Raw Excel" }, sub: ".xlsx" },
                    { label: { ko: "정제·검증", en: "Clean · validate" }, sub: "Pandas", key: true },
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
            ko: "실외 자율주행 차량과 무인 이동체의 ROS 2 소프트웨어 — 관제 연동(MQTT·TCP/IP), GPS ↔ SLAM 좌표 정합, Nav2 주행 제어, CAN·UART 차량·센서 인터페이스 — 를 개발하고 실차 실증까지 완료했습니다.",
            en: "Built ROS 2 software for outdoor autonomous vehicles and unmanned ground vehicles — control-center links (MQTT, TCP/IP), GPS ↔ SLAM alignment, Nav2 driving control, CAN and UART vehicle and sensor interfaces — through to on-vehicle trials.",
        },
        projects: [
            {
                title: { ko: "M사 자율·추종 주행 골프 카트", en: "Autonomous and follow-me golf cart (client M)" },
                mark: "ros",
                period: "2024.10 – 2025.07",
                summary: {
                    ko: "차량 제어·센서 드라이버·행동 판단 로직을 아우르는 골프 카트 자율·추종 주행 시스템 전반 개발.",
                    en: "The golf cart's whole driving system: vehicle control, sensor drivers and behavior decisions.",
                },
                points: [
                    {
                        ko: "SocketCAN 양방향 CAN 매니저: 가속·조향·제동 명령을 50ms 주기로 재전송하고 1초 이상 수신이 끊기면 워치독으로 정지하며, MCU·BMS·주행계 프레임을 단일 차량 상태 토픽으로 통합",
                        en: "A two-way SocketCAN manager: accelerate, steering and brake commands re-sent every 50 ms and stopped by a watchdog after 1 s of silence, and MCU, BMS and odometer frames gathered into one vehicle-status topic",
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
                stack: ["ROS 2 Humble", "C++17", "Python", "CAN", "UART", "MQTT"],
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
                title: { ko: "H사 5G 기반 무인 차량 제어·영상 수집 시스템", en: "5G unmanned vehicle control and video collection (client H)" },
                slug: "wavem-5g-vehicle",
                mark: "ros",
                period: "2024.07 – 2024.08",
                summary: {
                    ko: "외부 관제 서버의 명령에 따라 차량을 제어하고 수행 상태를 회신하는 ROS 2 시스템.",
                    en: "A ROS 2 system that drives the vehicle on commands from an external control server and reports back.",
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
                shots: [
                    {
                        src: "/projects/wavem/confidential.webp",
                        alt: {
                            ko: "고객사 보안 정책에 따라 실차 주행 영상 및 관제 화면 비공개",
                            en: "On-site vehicle footage and control screens withheld under client security policy",
                        },
                    },
                ],
                flow: [
                    { label: { ko: "관제 서버", en: "Control server" }, sub: "MQTT", both: true },
                    { label: { ko: "ROS 2–MQTT 브리지", en: "ROS 2–MQTT bridge" }, sub: "start · stop · pause", key: true },
                    { label: { ko: "자율주행 제어", en: "Driving control" }, sub: "speed · steering", key: true },
                    { label: { ko: "차량", en: "Vehicle" }, sub: "5G" },
                ],
            },
            {
                title: { ko: "K사 반도체 특화 자율주행 배송 차량 실증", en: "Autonomous delivery vehicle trial for semiconductor sites (client K)" },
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
                        en: "Docker-based integrated runs, with exception handling and logging at each step of command, transmission and report",
                    },
                ],
                stack: ["ROS 2 Humble", "C++17", "Python", "TCP/IP", "MQTT", "React", "Docker"],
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
                title: { ko: "H사 생산성 향상 과제 검증용 무인 이동체", en: "Unmanned vehicle for a productivity project (client H)" },
                mark: "ros",
                period: "2023.07 – 2024.12",
                summary: {
                    ko: "ROS 2 자율주행 차량의 실내·실차 관제 연동 및 주행 제어 시스템 개발과 실차 적용 검증 완료.",
                    en: "Control-center links and driving control for a ROS 2 autonomous vehicle, indoors and on the vehicle, through to on-vehicle validation.",
                },
                points: [
                    {
                        ko: "센서 데이터와 제어 명령을 양방향 중계하는 MQTT ↔ ROS 2 브리징 노드 개발",
                        en: "A two-way MQTT ↔ ROS 2 bridge relaying sensor data and control commands",
                    },
                    {
                        ko: "GPS ↔ SLAM 좌표 변환 노드: 지도 하단 양 끝점의 경위도로 방위각을, 기준점 2개로 축별 m/px를 산출해 현장별 YAML로 보정 (C++로 초기 개발 후 Python으로 재작성)",
                        en: "A GPS ↔ SLAM conversion node: map heading from the GPS ends of the map's bottom edge and per-axis m/px from two reference points, calibrated per site in YAML (started in C++, rewritten in Python)",
                    },
                    {
                        ko: "Nav2에 주행 목표(goal)를 전송하고 도달·중단 상황에 따른 후속 동작과 관제 회신 로직을 구현한 제어 노드",
                        en: "A control node that sends goals to Nav2 and defines what follows a reached or aborted goal, reporting back to the control center",
                    },
                    {
                        ko: "수동 CLI 시험을 대체하는 React 기반 웹 시각화 도구 개발",
                        en: "A React web visualizer that replaced manual CLI testing",
                    },
                ],
                stack: ["ROS 2 Foxy", "C++14", "Python", "MQTT", "Nav2", "React"],
                shots: [
                    {
                        src: "/projects/wavem/confidential.webp",
                        alt: {
                            ko: "고객사 보안 정책에 따라 실차 주행 영상 및 관제 화면 비공개",
                            en: "On-site vehicle footage and control screens withheld under client security policy",
                        },
                    },
                ],
                flow: [
                    { label: { ko: "관제 서버", en: "Control server" }, sub: "MQTT", both: true },
                    { label: { ko: "MQTT ↔ ROS 2 브리지", en: "MQTT ↔ ROS 2 bridge" }, sub: "rclcpp", key: true },
                    { label: { ko: "GPS → SLAM 변환", en: "GPS → SLAM" }, sub: "/gps_slam_converter", key: true },
                    { label: { ko: "goal 제어", en: "Goal control" }, sub: "Nav2", key: true },
                    { label: { ko: "결과 회신", en: "Result report" }, sub: "reached · aborted" },
                ],
                slug: "ros-gps-slam-conversion",
            },
            {
                title: { ko: "H사 무인 지상 차량", en: "Unmanned ground vehicle (client H)" },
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
                shots: [
                    {
                        src: "/projects/wavem/confidential.webp",
                        alt: {
                            ko: "고객사 보안 정책에 따라 실차 주행 영상 및 관제 화면 비공개",
                            en: "On-site vehicle footage and control screens withheld under client security policy",
                        },
                    },
                ],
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
    [/^Python/, { tile: `${SKILL}py` }],
    // graphics
    [/^Three\.js$/, { tile: `${SKILL}threejs` }],
    // server
    [/^NestJS$/, { tile: `${SKILL}nest` }],
    // ORM
    [/^TypeORM$/, { logo: `${BRAND}typeorm` }],
    [/^Prisma$/, { tile: `${SKILL}prisma` }],
    // database
    [/^PostgreSQL$/, { tile: `${SKILL}postgres` }],
    [/^MariaDB$/, { logo: `${BRAND}mariadb/ffffff` }],
    // app shell
    [/^Electron$/, { tile: `${SKILL}electron` }],
    [/^Capacitor$/, { logo: `${BRAND}capacitor` }],
    // robotics
    [/^ROS 2/, { tile: `${SKILL}ros` }],
    [/^Nav2$/, { word: "Nav2" }],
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

/** What a card draws: the ordered stack, without the items that have no real logo (Nav2, GZ, WS, ...). */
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
                    ko: "Nav2에 의존하지 않고 코스트맵·전역/지역 경로 계획·BT 내비게이터·복구·모션 제어를 C++17로 직접 구현한 내비게이션 스택",
                    en: "A navigation stack with its own costmap, global and local planning, BT navigator, recovery and motion control in C++17, instead of configuring Nav2",
                },
                slug: "ros-amr-navigation",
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
                    ko: "ROS 2 파라미터를 구동·센서·위치 추정·Nav2 계층으로 구조화해 노드·토픽 흐름을 시각화하는 엔지니어링 도구",
                    en: "An engineering tool that splits ROS 2 parameters into drive, sensor, localization and Nav2 layers and draws their nodes and topics",
                },
            },
        ],
        items: [
            skill("ROS 2 (rclcpp · rclpy)", "ros"),
            { label: "Nav2", icon: { word: "Nav2" } },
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
                    ko: "Jira 연동 사내 업무 시스템: 정책·권한 설계, RDBMS 연동 및 API 설계(NestJS·Prisma·MariaDB)",
                    en: "An internal business system on Jira: policy and permission design, RDBMS and API design (NestJS, Prisma, MariaDB)",
                },
                slug: "mn-business-system",
            },
            {
                text: {
                    ko: "엑셀 원본을 표준 JSON/JSONL로 변환하는 Python ETL — 단계별 검증 규칙 및 KPI 자동 리포트",
                    en: "A Python ETL from raw spreadsheets to JSON/JSONL, with checks at each stage and automatic KPI reports",
                },
                slug: "mn-transport-analysis",
            },
        ],
        items: [
            skill("Node.js", "nodejs"),
            skill("NestJS", "nest"),
            { label: "TypeORM", icon: { logo: `${BRAND}typeorm` } },
            skill("PostgreSQL", "postgres"),
            skill("Spring Boot", "spring"),
            skill("Java", "java"),
            skill("Kotlin", "kotlin"),
        ],
    },
    {
        id: "frontend",
        title: "Frontend",
        level: {
            ko: "운영자가 매일 사용하는 관제 대시보드·원격 운전·엔지니어링 도구를 React·Three.js로 개발하고, 단일 코드베이스로 웹·데스크톱·모바일에 배포합니다.",
            en: "The screens operators use every day - fleet dashboards, teleoperation, engineering tools - in React and Three.js, one source shipped to web, desktop and mobile.",
        },
        evidence: [
            {
                text: { ko: "2D 지도·3D 월드 대시보드 및 기어 상태를 안전 잠금으로 연동한 원격 운전 콕핏", en: "A 2D map and 3D world dashboard, and a teleoperation cockpit where the gear is the safety lock" },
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
                text: { ko: "Qt 6 기반 데스크톱 운영 앱", en: "A Qt 6 operations app" },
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
            ko: "AI를 로봇·업무 제품 기능으로 통합하는 일과, AI 에이전트를 팀으로 구성해 개발 생산성을 높이는 일을 함께 합니다.",
            en: "AI built into products, and AI agents run as a team to build them.",
        },
        evidence: [
            {
                text: {
                    ko: "채팅 명령을 로봇 자율주행으로 연결하는 MCP 서버와 로컬 LLM(Ollama) — RCS AI 탭",
                    en: "An MCP server and a local LLM (Ollama) that turn a chat command into a drive - the RCS AI tab",
                },
                slug: "ros-rcs",
            },
            {
                text: { ko: "AMR 내비게이션 스택과 연동되는 AI 명령 처리기(MCP)", en: "An AI command handler (MCP) beside the AMR navigation stack" },
                slug: "ros-amr-navigation",
            },
            {
                text: { ko: "OpenAI API를 활용한 DES 기반 KPI·재무·현금흐름 분석 자동화", en: "DES-based KPI, finance and cash-flow analysis automated with the OpenAI API" },
                slug: "mn-business-system",
            },
        ],
        items: [
            { label: "MCP", icon: { logo: `${BRAND}modelcontextprotocol/ffffff` } },
            { label: "Ollama", icon: { logo: `${BRAND}ollama/ffffff` } },
            { label: "OpenAI API", icon: { word: "OpenAI" } },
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

// Facts from the project pages, each checked against its lines (12-07); the RCS case's cause and fix are
// from jmkang's own investigation (11-30), not yet written on the ros-rcs page.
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
            ko: "SLAM이 아니라 화면 코드였다. 같은 크기의 격자가 오면 픽셀만 갈아 끼워, 크기가 고정된 채 따라 움직이는 지역 코스트맵 창이 처음 받은 자리에 계속 그려졌다.",
            en: "The screen code, not SLAM: a grid of the same size only had its pixels swapped, so the fixed-size rolling local costmap stayed drawn where it first arrived.",
        },
        fix: {
            ko: "격자의 원점이나 해상도가 바뀌면 메시를 다시 만들도록 고친 뒤 주행을 다시 녹화했다.",
            en: "The mesh is rebuilt when the grid's origin or resolution changes; the drive was then recorded again.",
        },
        result: {
            ko: "화면 문제는 화면 자체를 겹쳐 보며 확인한다 — 스크린샷·실측·오버레이로 확인한 것만 완료로 본다.",
            en: "A screen problem is checked on the screen itself - only what a screenshot, a measurement or an overlay shows counts as done.",
        },
        slug: "ros-rcs",
        period: "2026.04",
        stack: ["React 18", "Three.js", "MQTT.js"],
    },
    {
        title: { ko: "골프 카트 CAN 제어 — 끊긴 명령과 지오펜스", en: "Golf cart CAN control - lost commands and the geofence" },
        symptom: {
            ko: "차량은 정해진 CAN 프레임만 해석하는데, 속도 제어 노드는 /cmd_vel이 올 때만 명령을 낸다. 사람이 몰던 카트가 지오펜스에 다가가는 경우도 다뤄야 한다.",
            en: "The vehicle reads only fixed CAN frames, yet the speed controller sends a command only when a /cmd_vel arrives - and a cart driven by a person can head for a geofence.",
        },
        trace: {
            ko: "송신을 50ms 주기로 정리하고, 주기마다 첫 명령이 왔는지, 가속·제동 메시지가 1.0초 안에 왔는지 확인한다. 지오펜스는 위치 메시지마다 영역 종류와 거리로 판정한다.",
            en: "Sending runs on a 50 ms tick that checks whether a first command has come and whether accelerate and brake messages arrived within 1.0 s; the geofence is judged on every position message.",
        },
        cause: {
            ko: "속도 제어 노드는 메시지가 올 때만 동작한다. 차량으로 나가는 송신 주기와 명령 끊김 판정은 CAN 소켓을 여는 유일한 노드가 맡는다.",
            en: "The speed controller runs only on messages; the send rate and the lost-command check belong to the one node that opens the CAN socket.",
        },
        fix: {
            ko: "CAN 매니저가 최신 명령을 50ms마다 다시 보내고, 1.0초 넘게 새 명령이 없으면 그 명령의 송신을 멈춘다. 지오펜스에 다가가면 제어권을 넘겨받아 속도 0·제동으로 세우고, 안에서 D 기어로 바퀴가 돌면 다시 제동한다.",
            en: "The CAN manager resends the latest command every 50 ms and stops sending it after 1.0 s without a new one; near a geofence control is taken over to stop the cart at zero speed with the brake, which is applied again if the wheels turn in D inside.",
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
            ko: "지도·TF가 없거나 바뀌는 경우의 동작을 먼저 정했다. 크기 0·해상도 0 이하·길이가 맞지 않는 지도는 받지 않고, TF 조회가 잠시 실패하면 그 요청만 실패시킨다.",
            en: "I first set what happens when the map or TF is missing or changes: maps of zero size, non-positive resolution or wrong length are refused, and a passing TF failure fails only that request.",
        },
        cause: {
            ko: "정적 지도 없이, slam_toolbox가 지도를 넓혀 가는 동안 최신 /map을 기준으로 주행하도록 설계했다.",
            en: "The stack needs no static map: it drives on the latest /map while slam_toolbox keeps extending it.",
        },
        fix: {
            ko: "자체 Lifecycle 매니저가 코스트맵부터 목표를 받는 노드까지 순서대로 켜고 200ms마다 상태를 확인한다. 지도가 없으면 코스트맵이 기다리고, 크기·원점·해상도가 바뀌면 최신 지도로 다시 만든다.",
            en: "An own lifecycle manager brings nodes up from the costmap to the goal-taking ones, checking every 200 ms; the costmap waits for /map and is rebuilt from the latest one when size, origin or resolution change.",
        },
        result: {
            ko: "ROS 2 Jazzy Gazebo 시뮬레이션에서 slam_toolbox가 지도를 실시간으로 만드는 동안 7개 경유점으로 복도를 순환 주행했다.",
            en: "In a ROS 2 Jazzy Gazebo simulation it looped a corridor through 7 waypoints while slam_toolbox mapped live.",
        },
        slug: "ros-amr-navigation",
        period: "2026.03 – 2026.07",
        stack: ["ROS 2 Humble", "C++17", "rclcpp_lifecycle", "slam_toolbox"],
    },
    {
        title: { ko: "현장마다 다른 GPS ↔ SLAM 좌표 정합", en: "GPS and SLAM coordinates aligned per site" },
        symptom: {
            ko: "실외 로봇은 SLAM 지도 위 미터 좌표로, GNSS 수신기는 경위도로 위치를 낸다. 둘을 오가려면 지도가 지구 위 어디에, 얼마나 기울어, 어떤 축척으로 놓였는지 알아야 한다.",
            en: "An outdoor robot locates itself in SLAM map metres, the GNSS receiver in longitude and latitude; converting needs where the map sits on the earth, its rotation and its scale.",
        },
        trace: {
            ko: "C++ 버전은 2023-11부터 기준점 하나와 미리 정한 축척(0.05 m/px)으로 변환했다. 토픽·서비스는 그대로 두고 Python(rclpy)으로 다시 썼다.",
            en: "From 2023-11 the C++ version converted from one reference point and a preset scale (0.05 m/px); it was rewritten in Python (rclpy) with its topics and service unchanged.",
        },
        cause: {
            ko: "지도의 위치·회전·축척은 현장 지도마다 다르고, 현장에서 잰 점으로 구해야 한다.",
            en: "A map's position, rotation and scale differ for every site map and must come from points surveyed on site.",
        },
        fix: {
            ko: "기준점 두 개의 SLAM 픽셀과 측량 경위도로 x·y 축마다 m/px를 구하고, 회전은 지도 아래 변 양 끝의 경위도로 구한다. 파라미터 16개는 현장별 YAML 하나에 두고 노드가 시작할 때 한 번 보정한다.",
            en: "Per-axis m/px comes from two reference points' SLAM pixels and surveyed coordinates, the rotation from the GPS ends of the map's bottom edge; 16 parameters live in one YAML per site, calibrated once at start.",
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

// Principles the RES documents state, each where it shows (res-planning, res-server, res-client).
export const PRINCIPLES: readonly Principle[] = [
    {
        title: { ko: "관리 서버는 로봇을 직접 몰지 않는다", en: "The management server never drives the robot" },
        why: {
            ko: "주행 명령을 서버가 중계하면 로봇 탓처럼 보이는 실패 지점이 하나 늘고, 실행 상태를 쥔 로봇 런타임과 어긋나며, 로봇을 잘못 가리킬 곳이 하나 더 생긴다.",
            en: "A server relaying drive commands adds a failure point that looks like the robot's, drifts from the runtime that holds the execution state, and adds one more place to address the wrong robot.",
        },
        where: {
            ko: "RES — 관리 서버는 로봇에 쓰지 않고 스트림도 중계하지 않는다. 주행 명령과 원격 운전 cmd_vel은 화면이 각 로봇의 NRR에 직접 보낸다.",
            en: "RES - the server never writes to a robot or relays a stream; drive commands and teleop cmd_vel go from the screen straight to each robot's NRR.",
        },
        slug: "res-server",
    },
    {
        title: { ko: "확인되지 않은 것은 통과로 치지 않는다", en: "What is unverified never counts as a pass" },
        why: {
            ko: "운영자는 \"하드웨어가 고장을 보고함\"과 \"하드웨어를 볼 수 없음\"을 구별해야 한다.",
            en: "The operator has to tell \"the hardware reports a fault\" from \"the hardware cannot be seen\".",
        },
        where: {
            ko: "RES 대시보드 — 출발 전 점검은 ok·fail·unknown 세 값이고, 위치 추정이 unknown이면 Start가 막힌다. 서버도 확인되지 않은 설정 권한을 '비어 있음'으로 치지 않는다.",
            en: "RES dashboard - preflight is ok, fail or unknown, and an unknown localization keeps Start disabled; the server too never takes an unknown config authority as free.",
        },
        slug: "res-client",
    },
    {
        title: { ko: "기어가 곧 안전 잠금이다", en: "The gear is the safety gate" },
        why: {
            ko: "P는 닫힌 문이다 — 아무것도 움직이지 않고, 굴러가던 로봇도 세워 붙잡는다. 별도 ARM 토글 대신 기어 상태가 명령 발행을 열고 닫는다.",
            en: "P is a closed gate: nothing drives, and a rolling robot is brought to rest and held. Instead of a separate ARM toggle, the gear opens and closes publishing.",
        },
        where: {
            ko: "RES 원격 운전 — P에서는 속도 명령이 나가지 않고, 후진 중 D·전진 중 R은 거절된다. 미션이 끝나도 P에 남아 운전자가 직접 기어를 넣는다. 인터록은 CSS가 아닌 상태 모델에 있다.",
            en: "RES teleop - nothing is commanded in P, D is refused while rolling back and R while rolling forward; after a mission it stays in P until the driver shifts. The interlock lives in a state model, not in CSS.",
        },
        slug: "res-client",
    },
    {
        title: { ko: "틀린 것을 자신 있게 그리지 않는다", en: "Never draw something wrong with confidence" },
        why: {
            ko: "틀린 위치를 확신 있게 보여주는 것이 운영자에게 더 나쁘다. 지어낸 데이터가 진짜 행세를 하지 않게 한다.",
            en: "A wrong pose shown with confidence is worse for the operator; nothing made up passes for real data.",
        },
        where: {
            ko: "RES 화면 — TF가 끊기면 추측 위치로 로봇을 그리던 처리를 되돌렸고, 위치를 모르면 로봇을 그리지 않는다. 로봇 카드는 신원 충돌을 초록 헬스 색보다 먼저 보인다.",
            en: "RES screens - the fallback that drew a robot at a guessed pose when TF was lost was reverted, a robot with no pose is not drawn, and a card shows an identity conflict ahead of its green health.",
        },
        slug: "res-client",
    },
];

// One chain of the RES ID scheme, as the planning and design pages write it (res-planning.md:60, 86-98, 195).
export const SPEC_CHAIN: SpecChain | undefined = {
    intro: {
        ko: "화면·기능·인터페이스·상태·예외를 여덟 종의 ID로 이어 추적합니다. 아래는 대시보드의 주행 명령(Start·Pause·Cancel)을 명세에서 코드까지 따라간 예입니다.",
        en: "Eight kinds of ID trace a screen to its features, interfaces, states and exceptions. Below, the dashboard's drive commands (Start · Pause · Cancel) are followed from the spec to the code.",
    },
    links: [
        {
            layer: { ko: "화면", en: "Screen" },
            id: "02 Dashboard",
            text: { ko: "화면 정의서의 대시보드 — 기존 코드를 AS-IS로 역기술했다.", en: "The dashboard in the screen definitions, described back from the existing code as AS-IS." },
        },
        {
            layer: { ko: "기능", en: "Feature" },
            id: "FNC-DASH-024",
            text: {
                ko: "기능 명세서 — Start·Pause·Cancel 명령 전송, 비상정지 입력 topic, 로봇 heartbeat는 TBD로 두었다.",
                en: "The feature spec: sending Start · Pause · Cancel, the e-stop input topic and the robot heartbeat were left TBD.",
            },
        },
        {
            layer: { ko: "인터페이스", en: "Interface" },
            id: "POST …/command",
            text: {
                ko: "화면이 로봇의 NRR core에 직접 보내는 goal·pause·cancel — 관리 서버는 이 흐름에 없다.",
                en: "goal · pause · cancel sent by the screen straight to the robot's NRR core - the management server is not in this path.",
            },
        },
        {
            layer: { ko: "상태", en: "State" },
            id: "STA ESTOP",
            text: {
                ko: "명세에서 비상정지는 ok·fail·unknown 세 상태이고 unknown은 통과가 아니다. 주행 상태는 클릭이 아니라 로봇이 보낸 상태로 확정한다.",
                en: "In the spec the e-stop has three states, ok · fail · unknown, and unknown is not a pass; the drive state is confirmed by the robot's report, not the click.",
            },
        },
        {
            layer: { ko: "예외", en: "Exception" },
            id: "EXC-COMM-003",
            text: { ko: "상태·예외 명세 — Cancel을 확인할 소스가 없을 때의 처리.", en: "The state and exception spec: what happens when nothing can confirm a Cancel." },
        },
        {
            layer: { ko: "코드", en: "Code" },
            id: "docs/06 → code",
            text: {
                ko: "코드가 명세보다 앞선 곳은 코드를 따른다 — Cancel은 한 번 클릭하고 스트림으로 확정한다. 비상정지 unknown은 NRR이 상태를 내보내지 않아 막지 않고 N/A로 둔다.",
                en: "Where the code moved ahead of the spec, the code wins: Cancel is one click, confirmed from the stream. An unknown e-stop does not block, because NRR publishes no e-stop state; it shows N/A.",
            },
        },
    ],
    slug: "res-planning",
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
