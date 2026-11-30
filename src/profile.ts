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
        ko: "기획부터 설계를 거쳐 구현까지, ROS 에서 백엔드를 거쳐 프론트엔드까지 로봇 소프트웨어를 끝까지 만듭니다. AI 에이전트를 팀으로 꾸려 함께 일합니다.",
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
        "무엇을 만들지부터 정합니다. 화면과 기능, 인터페이스, 상태와 예외를 하나의 ID 체계로 잇는 명세를 쓰고, 결정과 근거는 문서와 커밋에 남깁니다.",
        "ROS 2(rclcpp · rclpy)로 로봇 소프트웨어를 다루고, 로봇 데이터를 관리하는 서버와 엔지니어링 도구 · 관제 · 원격 조종 화면을 설계하고 구현합니다.",
        "화면은 사실만 보여 주고, 조작은 손에 익은 대로 움직여야 한다고 봅니다. 설계 판단은 다이어그램과 문서로 남겨 함께 일하는 사람이 같은 그림을 보게 합니다.",
        "AI 에이전트를 팀처럼 꾸려 일합니다. 세션마다 담당과 팀을 맡기고, 담당끼리 토론하며 같은 목표를 완수하게 하되, 방향과 최종 판단은 제가 쥡니다.",
    ],
    en: [
        "I start by deciding what to build: specifications that tie screens, features, interfaces, states and exceptions into one ID scheme, with every decision and its reason kept in documents and commits.",
        "I work on the robot side in ROS 2 (rclcpp · rclpy), and design and build the servers that manage robot data and the screens people use: engineering tools, fleet control and teleoperation.",
        "A screen should show facts, and a control should move the way the hand expects. I keep design decisions in diagrams and documents so the people I work with see the same picture.",
        "I work with AI agents as a team: each session gets a role and a team, the roles debate their way to one shared goal, and I keep the direction and the final call.",
    ],
};

/**
 * IEA is still in development (jmkang 11-30): while this is false its showcase slides, its work card,
 * its evidence lines and its project page (draft in iea.md, ko and en) stay off the built site. All
 * the data below is kept as it was - putting this back to true restores everything at once.
 */
export const IEA_VISIBLE: boolean = false;

/** One screen in the home page's showcase; `slug` links it to its project page. */
export interface Showcase {
    readonly src: string;
    readonly caption: Localized;
    readonly slug?: string;
    /** Part of IEA: shown only while IEA_VISIBLE. */
    readonly iea?: boolean;
}

/** The screens that turn beside the intro, the tools in turn; `slug` links one to its project page. */
const SHOWCASE_ALL: readonly Showcase[] = [
    {
        src: "/projects/res/dashboard-dark.webp",
        caption: { ko: "Robot Engineering Studio · 관제 대시보드", en: "Robot Engineering Studio · dashboard" },
        slug: "res",
    },
    {
        src: "/home/iea-board.webp",
        caption: { ko: "Integrated Engineering Application · 프로젝트 보드", en: "Integrated Engineering Application · project board" },
        iea: true,
    },
    {
        src: "/projects/rcs/drive.webp",
        caption: { ko: "Robot Control System · Manual 탭 — 지도를 그리며 주행", en: "Robot Control System · Manual tab — driving while the map is drawn" },
        slug: "ros-rcs",
    },
    {
        src: "/projects/res/teleop.webp",
        caption: { ko: "Robot Engineering Studio · 원격 운전", en: "Robot Engineering Studio · teleoperation" },
        slug: "res",
    },
    {
        src: "/home/iea-parameters.webp",
        caption: { ko: "Integrated Engineering Application · 파라미터 계층 구성", en: "Integrated Engineering Application · parameter layers" },
        iea: true,
    },
    {
        src: "/projects/rcs/ai.webp",
        caption: { ko: "Robot Control System · AI 탭 — 채팅으로 내린 주행", en: "Robot Control System · AI tab — a drive ordered in chat" },
        slug: "ros-rcs",
    },
    {
        src: "/projects/res/world-editor.webp",
        caption: { ko: "Robot Engineering Studio · 월드 편집기", en: "Robot Engineering Studio · world editor" },
        slug: "res",
    },
    {
        src: "/home/iea-world.webp",
        caption: { ko: "Integrated Engineering Application · 맵 · 월드", en: "Integrated Engineering Application · map and world" },
        iea: true,
    },
    {
        src: "/home/iea-tasks.webp",
        caption: { ko: "Integrated Engineering Application · 작업", en: "Integrated Engineering Application · tasks" },
        iea: true,
    },
    {
        src: "/home/iea-simulation.webp",
        caption: { ko: "Integrated Engineering Application · 시뮬레이션", en: "Integrated Engineering Application · simulation" },
        iea: true,
    },
];

export const SHOWCASE: readonly Showcase[] = SHOWCASE_ALL.filter((shot: Showcase): boolean => IEA_VISIBLE || shot.iea !== true);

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
        title: { ko: "역할별 세션 팀", en: "A team of sessions, one role each" },
        body: {
            ko: "Claude Code 세션마다 담당(프론트엔드 · 백엔드 · 비전 등)을 맡기고, 세션끼리 메시지로 요청 · 회신하며 한 목표를 나눠 맡게 합니다. 이 포트폴리오의 RES 녹화도 화면 세션이 백엔드 세션에 시뮬레이션 로봇 배치를 부탁해 진행했습니다.",
            en: "Each Claude Code session gets a role (front end, back end, vision and so on), and the sessions split one goal between them, asking and answering each other in messages. The RES recordings on this site were made that way: the screen session asked the back-end session to place the simulation robots.",
        },
    },
    {
        title: { ko: "결정은 문서로", en: "Decisions live in documents" },
        body: {
            ko: "결정 기록과 설계 문서를 사내 위키에 두고, 세션은 그 문서를 근거로 일합니다. 위키에 반영하는 일은 제 허락 뒤에만 합니다.",
            en: "Decision records and design documents sit in the team wiki, and the sessions work from them. Nothing is written back to the wiki without my say-so.",
        },
    },
    {
        title: { ko: "바깥으로 나가는 일은 매번 승인", en: "Anything that leaves the machine is approved each time" },
        body: {
            ko: "실물 로봇 송신, 위키 반영, 공개 저장소 push 는 매번 제가 승인합니다. 세션이 일하며 배운 규칙(공유 체크아웃의 커밋 범위 등)은 세션 메모리에 쌓아 다음 세션이 이어받습니다.",
            en: "Sending to a real robot, writing to the wiki and pushing to a public repo each wait for my approval. Rules a session learns on the job (such as what a commit may touch in a shared checkout) go into session memory for the next session.",
        },
    },
    {
        title: { ko: "증거로 검증", en: "Proof, not reports" },
        body: {
            ko: "스크린샷 · 측정 · 겹쳐 보기로 확인한 것만 완료로 봅니다. RCS 지도에서 책상이 겹쳐 보인 것도, 화면을 실제 벽과 겹쳐 보고서야 원인이 SLAM 이 아니라 화면 코드라는 것을 찾았습니다.",
            en: "Only what a screenshot, a measurement or an overlay shows counts as done. Doubled desks on the RCS map were traced that way: laying the screen over the real walls showed the cause was the drawing code, not SLAM.",
        },
    },
    {
        title: { ko: "큰 점검은 여러 에이전트로", en: "Large checks run as many agents" },
        body: {
            ko: "저장소 감사 같은 큰 점검은 여러 에이전트에 나눠 맡기고, 결과를 서로 교차 검증하게 합니다.",
            en: "Large checks such as a repository audit are split across many agents, and their findings are checked against each other.",
        },
    },
];

/** The IEA card, kept whole while IEA stays off the site (IEA_VISIBLE). */
const IEA_PROJECT: CareerProject = {
    title: { ko: "Integrated Engineering Application (IEA)", en: "Integrated Engineering Application (IEA)" },
    slug: "iea",
    mark: "app",
    shots: [
        {
            src: "/home/iea-board.webp",
            video: "/projects/iea/tour.webm",
            alt: { ko: "IEA 단계별 화면 둘러보기(영상)", en: "IEA, step by step (video)" },
        },
        { src: "/home/iea-board.webp", alt: { ko: "IEA 프로젝트 보드", en: "IEA project board" } },
        { src: "/home/iea-parameters.webp", alt: { ko: "IEA 파라미터 계층 구성", en: "IEA parameter layers" } },
        { src: "/home/iea-tasks.webp", alt: { ko: "IEA 작업 편집", en: "IEA task editor" } },
        { src: "/home/iea-simulation.webp", alt: { ko: "IEA 시뮬레이션", en: "IEA simulation" } },
    ],
    summary: {
        ko: "로봇 한 대를 현장에 내보내기까지의 산출물 — 로봇 모델, 파라미터, 맵 · 월드, 작업, 시뮬레이션, 하드웨어 — 을 프로젝트 하나에서 단계별로 만들고, 버전을 매겨 릴리스로 묶는 엔지니어링 앱.",
        en: "An engineering app where everything a robot needs before it goes to site — robot model, parameters, map and world, tasks, simulation, hardware — is built stage by stage in one project, versioned, and bundled into releases.",
    },
    points: [
        {
            ko: "단계별 아티팩트 보드: 단계마다 작업본과 확정 버전을 두고, 확정된 버전을 모아 릴리스로 묶는다",
            en: "A stage board of artifacts: each stage keeps a working copy and confirmed versions, and confirmed versions are bundled into a release",
        },
        {
            ko: "ROS 2 파라미터를 구동 · 센서 · 위치 추정 · Nav2 계층으로 나눠 노드와 토픽 흐름을 다이어그램으로 보여 주고, 릴리스끼리 비교한다",
            en: "ROS 2 parameters split into drive, sensor, localization and Nav2 layers, drawn as a diagram of nodes and topic flow, and compared between releases",
        },
        {
            ko: "2D 맵과 3D 월드, 경로 노드마다 작업을 붙이는 작업 편집기, 텔레메트리 차트가 있는 시뮬레이션",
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
            ko: "로봇 엔지니어링 도구와 관제 · 원격 운전 화면, 그리고 그 밑의 AMR 내비게이션 스택을 기획부터 구현까지 맡고 있습니다.",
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
                        alt: { ko: "RES — 경로를 도는 로봇의 대시보드와 키보드 원격 운전(영상)", en: "RES — a robot on its route, then driven by keyboard (video)" },
                    },
                    { src: "/projects/res/route.webp", alt: { ko: "RES 경로 — ROUTE#144(곡률 사다리, 67노드)", en: "RES routes — ROUTE#144 (curvature ladder, 67 nodes)" } },
                    { src: "/projects/res/statistics.webp", alt: { ko: "RES 통계 — 1,519회 주행의 지표 카드", en: "RES statistics — metric cards over 1,519 runs" } },
                    { src: "/projects/res/dashboard-dark.webp", alt: { ko: "RES 관제 대시보드", en: "RES dashboard" } },
                    { src: "/projects/res/launcher-dark.webp", alt: { ko: "RES 함대 런처", en: "RES fleet launcher" } },
                    { src: "/projects/res/teleop.webp", alt: { ko: "RES 원격 운전", en: "RES teleoperation" } },
                    { src: "/projects/res/world-editor.webp", alt: { ko: "RES 월드 편집기", en: "RES world editor" } },
                ],
                period: "2026.08 – 2026.10",
                summary: {
                    ko: "여러 대의 ROS 2 · Nav2 로봇을 한 곳에서 관제하고, 시운전하고, 원격으로 운전하는 엔지니어링 · 운영 도구. GUI 한 소스를 웹 · 데스크톱 · 모바일에 싣는다.",
                    en: "An engineering and operations tool to monitor, commission and teleoperate many ROS 2 · Nav2 robots from one place, with one GUI source shipped to web, desktop and mobile.",
                },
                points: [
                    {
                        ko: "화면 · 기능 · 인터페이스 · 상태 · 예외를 하나의 ID 체계로 잇는 정의서와 설계 문서를 혼자 기획 · 작성",
                        en: "Planned and wrote the specifications and design documents alone, tying screens, features, interfaces, states and exceptions into one ID scheme",
                    },
                    {
                        ko: "함대 런처, 2D 지도 · 3D 월드 대시보드, 기어가 곧 안전 잠금인 원격 운전 콕핏, 주행 이력 · 통계 · 파라미터 자동 튜닝",
                        en: "Fleet launcher, 2D map and 3D world dashboard, a teleoperation cockpit whose gears are the safety lock, run history, statistics and automatic parameter tuning",
                    },
                    {
                        ko: "NestJS · PostgreSQL 관리 서버와, SLAM 지도를 3D 월드로 바꾸는 패키지",
                        en: "A NestJS · PostgreSQL management server, and a package that turns a SLAM map into a 3D world",
                    },
                    {
                        ko: "로봇 쪽 NRR(Native Robot Runtime)까지 직접: ROS 2 로봇을 REST · WebSocket · MQTT 로 여는 C++17 런타임 — rcl 전담 SDK 와 core(REST · 주행 기록 DB · Nav2 지휘) · stream(WebSocket · MQTT) 두 프로세스. 시뮬레이션 로봇은 이것으로 돌린다",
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
                        alt: { ko: "RCS Manual 탭 — 지도가 처음부터 그려지는 동안 복도 한 바퀴 주행(영상, 8배속)", en: "RCS Manual tab — a corridor loop while the map is drawn from scratch (video, 8x)" },
                    },
                    { src: "/projects/rcs/manual.webp", alt: { ko: "RCS Manual 탭 — 사무실 지도 위에서 경유점 4개로 복도를 도는 중", en: "RCS Manual tab — driving a four-waypoint loop around the office corridor" } },
                    { src: "/projects/rcs/ai.webp", alt: { ko: "RCS AI 탭 — 채팅으로 내린 주행 명령과 주행 이벤트", en: "RCS AI tab — a drive ordered in chat and its navigation events" } },
                    { src: "/projects/rcs/ai-done.webp", alt: { ko: "RCS AI 탭 — 채팅으로 보낸 주행의 완료 보고", en: "RCS AI tab — the chat-ordered drive reported complete" } },
                ],
                period: "2026.04",
                summary: {
                    ko: "MQTT 브로커에 WebSocket 으로 바로 붙어 AMR 의 지도 · 코스트맵 · 경로 · LiDAR · TF 를 3D 장면에 그리고, 주행 명령을 보내는 운영 콘솔.",
                    en: "An operations console that connects straight to the MQTT broker over WebSocket, draws the AMR's map, costmap, path, LiDAR and TF in a 3D scene, and sends driving commands.",
                },
                points: [
                    {
                        ko: "운영 화면이 ROS 에 묶이지 않게: 브라우저 안의 MQTT.js 가 브로커와 직접 통신",
                        en: "Kept the operator screen free of ROS: MQTT.js in the browser talks to the broker directly",
                    },
                    {
                        ko: "경유점 주행 · 취소 · 초기 위치 · 조이스틱, 그리고 AI 채팅 탭",
                        en: "Waypoint driving, cancel, initial pose and joystick, plus an AI chat tab",
                    },
                    {
                        ko: "React 화면 하나를 웹 앱과 Electron 데스크톱 앱이 함께 쓴다",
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
                    ko: "Nav2 를 설정해 쓰는 대신 코스트맵, 전역 · 지역 경로 계획, 행동 트리 내비게이터, 복구, 모션 제어를 C++17 로 직접 짠 ROS 2 Humble 내비게이션 스택.",
                    en: "A ROS 2 Humble navigation stack where the costmap, global and local planning, behavior-tree navigator, recovery and motion control are written in C++17 instead of configuring Nav2.",
                },
                points: [
                    {
                        ko: "Nav2 의존 없이 액션 · 서비스 · 메시지 16개를 자체 정의하되, 액션 이름과 결과 · 피드백은 Nav2 에 맞춤",
                        en: "No Nav2 dependency: 16 actions, services and messages of its own, with action names and results kept compatible with Nav2",
                    },
                    {
                        ko: "lifecycle 노드와 자체 매니저, 지도가 늦게 오거나 바뀌어도 버티는 기동 순서",
                        en: "Lifecycle nodes with their own manager, and a startup that copes with a map arriving late or changing",
                    },
                    {
                        ko: "Qt 6 운영 앱, MQTT 로봇 API, 로컬 LLM 을 곁에 둔 AI 명령 처리기(MCP)",
                        en: "A Qt 6 operations app, an MQTT robot API, and an AI command handler (MCP) beside a local LLM",
                    },
                ],
                stack: ["Qt 6", "C++17", "ROS 2 Humble", "slam_toolbox", "BehaviorTree.CPP", "MQTT", "Ollama"],
                shots: [
                    {
                        src: "/projects/amr/drive.webp",
                        video: "/projects/amr/drive.webm",
                        alt: { ko: "RViz2 — 사무실 지도 위에서 복도 한 바퀴를 주행(영상, 8배속)", en: "RViz2 — driving a loop around the office corridor (video, 8x)" },
                    },
                    { src: "/projects/amr/rviz.webp", alt: { ko: "RViz2 — 코스트맵, 전역 경로, 레이저 스캔", en: "RViz2 — costmaps, global path and laser scan" } },
                ],
                flow: [
                    { label: { ko: "지도 · TF", en: "Map · TF" }, sub: "slam_toolbox" },
                    { label: { ko: "코스트맵", en: "Costmap" }, sub: "inflation", key: true },
                    { label: { ko: "전역 계획", en: "Global plan" }, sub: "A*", key: true },
                    { label: { ko: "BT 내비게이터", en: "BT navigator" }, sub: "BT · recovery", key: true },
                    { label: { ko: "지역 계획 · 제어", en: "Local plan · control" }, sub: "/cmd_vel", key: true },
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
            ko: "현금 수송 운영 데이터를 ETL 파이프라인과 KPI 리포트로 표준화하고, Jira 기반 사내 업무 시스템과 DES 분석을 자동화하는 AI Agent 를 만들었습니다. 물류 관제 솔루션의 DES 시뮬레이션 · 분석 아키텍처도 설계했습니다.",
            en: "Standardized cash-logistics operations data into an ETL pipeline and KPI reports, built a Jira-based internal business system and an AI agent that automates DES analysis, and designed the DES simulation and analysis architecture for a logistics control solution.",
        },
        projects: [
            {
                title: { ko: "사내 업무 시스템 웹 서비스", en: "Internal business system web service" },
                slug: "mn-business-system",
                mark: "app",
                period: "2025.12 – 2026.01",
                summary: {
                    ko: "Jira 와 사내 데이터를 묶어 일정 · 업무 · 조직 운영 지표를 한 화면에서 보는 React 대시보드와 그 백엔드, DES 분석을 기능으로 제공하는 AI Agent.",
                    en: "A React dashboard and its back end that bring Jira and internal data together to show schedules, work and organization metrics on one screen, with an AI agent that offers DES analysis as a feature.",
                },
                points: [
                    {
                        ko: "Jira API 연동과 캘린더 · HR · ERP 성 업무 도메인의 요구사항 정의, 정책 · 권한 설계",
                        en: "Jira API integration, and requirements, policies and permissions for calendar, HR and ERP-like domains",
                    },
                    {
                        ko: "데이터 적재 · 가공과 비즈니스 로직, RDBMS 연동과 API 설계, 현황 · 지표 · 업무 흐름을 보여 주는 React SPA",
                        en: "Data loading and processing, business logic, RDBMS integration and API design, and a React SPA for status, metrics and workflow",
                    },
                    {
                        ko: "OpenAI API 로 DES 기반 KPI · 재무 · 현금흐름 분석을 자동화해 리포트와 의사결정 리드타임 단축",
                        en: "Automated DES-based KPI, finance and cash-flow analysis with the OpenAI API, shortening report and decision lead time",
                    },
                ],
                stack: ["NestJS", "Node.js", "MariaDB", "Prisma", "React", "OpenAI API"],
                flow: [
                    { label: { ko: "Jira · 사내 데이터", en: "Jira · internal data" }, sub: "Jira API · RDBMS" },
                    { label: { ko: "백엔드", en: "Back end" }, sub: "NestJS · Prisma", key: true },
                    { label: { ko: "AI Agent", en: "AI agent" }, sub: "OpenAI · DES", key: true },
                    { label: { ko: "대시보드", en: "Dashboard" }, sub: "React SPA", key: true },
                ],
            },
            {
                title: { ko: "K사 현금 · 의약품 수송 사업 효율성 분석", en: "Cash and medicine transport efficiency analysis (client K)" },
                slug: "mn-transport-analysis",
                mark: "app",
                period: "2025.10 – 2025.12",
                summary: {
                    ko: "현장 운영의 엑셀 원본을 Python ETL 로 JSON/JSONL 표준 형식으로 바꾸고, OEE · CTE · FEE KPI 를 계산해 리포트까지 자동으로 내는 분석 파이프라인.",
                    en: "An analysis pipeline that turns field operations' raw Excel into standard JSON/JSONL with Python ETL, computes OEE, CTE and FEE KPIs, and produces reports automatically.",
                },
                points: [
                    {
                        ko: "엑셀 원본 수집 · 정제와 ETL 파이프라인 설계 · 구현, ETL 단계에 데이터 검증 규칙을 넣어 KPI 신뢰도 확보",
                        en: "Collected and cleaned the raw Excel and built the ETL pipeline, with validation rules in the ETL stage for trustworthy KPIs",
                    },
                    {
                        ko: "OEE · CTE · FEE 산출 로직과 자동 리포트로 반복 분석의 재현성과 일관성 확보",
                        en: "OEE, CTE and FEE calculation with automatic reports, making repeated analysis reproducible and consistent",
                    },
                ],
                stack: ["Python 3.12", "Pandas", "JSON/JSONL"],
                flow: [
                    { label: { ko: "엑셀 원본", en: "Raw Excel" }, sub: ".xlsx" },
                    { label: { ko: "정제 · 검증", en: "Clean · validate" }, sub: "Pandas", key: true },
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
            ko: "실외 자율주행 차량과 무인 이동체의 ROS 2 소프트웨어 — 관제 연동(MQTT · TCP/IP), GPS ↔ SLAM 좌표 정합, Nav2 주행 제어, CAN · UART 차량 · 센서 인터페이스 — 를 개발하고 실차 실증까지 했습니다.",
            en: "Built ROS 2 software for outdoor autonomous vehicles and unmanned ground vehicles — control-center links (MQTT, TCP/IP), GPS ↔ SLAM alignment, Nav2 driving control, CAN and UART vehicle and sensor interfaces — through to on-vehicle trials.",
        },
        projects: [
            {
                title: { ko: "M사 자율 · 추종 주행 골프 카트", en: "Autonomous and follow-me golf cart (client M)" },
                mark: "ros",
                period: "2024.10 – 2025.07",
                summary: {
                    ko: "차량 제어 · 센서 드라이버 · 행동 판단을 포함한 골프 카트 주행 시스템 전반.",
                    en: "The golf cart's whole driving system: vehicle control, sensor drivers and behavior decisions.",
                },
                points: [
                    {
                        ko: "SocketCAN 양방향 CAN 매니저: 가속 · 조향 · 제동 명령을 50 ms 마다 다시 보내고 1 s 끊기면 워치독이 멈추며, MCU · BMS · 주행계 프레임을 차량 상태 토픽 하나로 모은다",
                        en: "A two-way SocketCAN manager: accelerate, steering and brake commands re-sent every 50 ms and stopped by a watchdog after 1 s of silence, and MCU, BMS and odometer frames gathered into one vehicle-status topic",
                    },
                    {
                        ko: "cmd_vel 을 증분 PID 속도 명령과 Ackermann 조향각으로 바꾸는 모션 컨트롤러 리팩터링",
                        en: "Refactored the motion controller that turns cmd_vel into an incremental PID speed command and an Ackermann steering angle",
                    },
                    {
                        ko: "GPS · IMU · 물리 버튼 UART 입력을 epoll 로 비동기 수신해 ROS 2 토픽으로 내는 드라이버",
                        en: "Drivers that read GPS, IMU and button UART input asynchronously with epoll and publish it as ROS 2 topics",
                    },
                    {
                        ko: "자율 · 추종 모드 전환과 경로 추종 컨트롤러, 지오펜스 진입 시 제어권을 넘겨받아 감속 · 정지하는 판단 로직",
                        en: "Autonomous / follow-me mode switching with a path-following controller, and geofence logic that takes control to slow and stop the cart",
                    },
                    {
                        ko: "주행 구간마다 GPS 거리 · CAN 주행계 · RPM 적분 거리를 맞대고 2상태 칼만 필터로 걸러 보는 주행 검증 노드",
                        en: "A driving-validation node that compares GPS distance, the CAN odometer and RPM-integrated distance per segment, filtered with a two-state Kalman filter",
                    },
                ],
                stack: ["ROS 2 Humble", "C++17", "Python", "CAN", "UART", "MQTT"],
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
                title: { ko: "H사 5G 기반 무인 차량 제어 · 영상 수집 시스템", en: "5G unmanned vehicle control and video collection (client H)" },
                slug: "wavem-5g-vehicle",
                mark: "ros",
                period: "2024.07 – 2024.08",
                summary: {
                    ko: "외부 관제 서버의 명령으로 차량을 몰고 수행 상태를 회신하는 ROS 2 시스템.",
                    en: "A ROS 2 system that drives the vehicle on commands from an external control server and reports back.",
                },
                points: [
                    {
                        ko: "ROS 2 ↔ MQTT 브리징 노드로 출발 · 정지 · 일시정지 · 재개 명령을 받아 차량 제어 노드로 넘기고 상태를 회신",
                        en: "A ROS 2 ↔ MQTT bridge that passes start, stop, pause and resume to the vehicle controller and reports state back",
                    },
                    {
                        ko: "여러 노드와 시스템 프로세스를 감시하고 재시작 · 종료하는 관리 노드",
                        en: "A management node that watches, restarts and stops the nodes and system processes",
                    },
                    {
                        ko: "모든 실행 노드를 단일 launch container 로 묶어 실차 배포 · 운영을 단순화",
                        en: "All nodes bundled into one launch container to simplify on-vehicle deployment",
                    },
                ],
                stack: ["ROS 2 Humble", "C++17", "Python", "MQTT"],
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
                    ko: "GPS 실외 자율주행 차량에서 작업 지시부터 수행 · 완료 보고까지 이어지는 관제 파이프라인.",
                    en: "A control pipeline for an outdoor GPS autonomous vehicle, from work order to execution and completion report.",
                },
                points: [
                    {
                        ko: "외부 TCP/IP 관제 서버의 명령을 ROS 2 작업으로 바꾸고 실행 순서 · 상태 전이를 관리하는 통합 컨트롤러",
                        en: "An integrated controller that turns commands from an external TCP/IP server into ROS 2 tasks and manages their order and state transitions",
                    },
                    {
                        ko: "실내 시험용 MQTT 관제 인터페이스와 메시지 형식, 차량 위치와 작업 진행을 실시간으로 보여 주는 React 관제 웹",
                        en: "An MQTT control interface and message format for indoor tests, and a React web console showing vehicle position and task progress live",
                    },
                    {
                        ko: "Docker 통합 실행, 명령 처리 · 전송 · 보고 단계별 예외 처리와 로깅",
                        en: "Docker-based integrated runs, with exception handling and logging at each step of command, transmission and report",
                    },
                ],
                stack: ["ROS 2 Humble", "C++17", "Python", "TCP/IP", "MQTT", "React", "Docker"],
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
                    ko: "ROS 2 자율주행 차량의 실내 · 실차 관제 연동과 주행 제어. 실차 적용 검증까지 마쳤다.",
                    en: "Control-center links and driving control for a ROS 2 autonomous vehicle, indoors and on the vehicle, through to on-vehicle validation.",
                },
                points: [
                    {
                        ko: "센서 데이터와 제어 명령을 중계하는 MQTT ↔ ROS 2 양방향 브리징 노드",
                        en: "A two-way MQTT ↔ ROS 2 bridge relaying sensor data and control commands",
                    },
                    {
                        ko: "GPS ↔ SLAM 좌표 변환 노드: 지도 아래 변 양 끝의 경위도로 방위각을, 기준점 두 개로 축별 m/px 를 구해 현장마다 YAML 로 보정 (C++ 로 시작해 Python 으로 재작성)",
                        en: "A GPS ↔ SLAM conversion node: map heading from the GPS ends of the map's bottom edge and per-axis m/px from two reference points, calibrated per site in YAML (started in C++, rewritten in Python)",
                    },
                    {
                        ko: "Nav2 에 goal 을 보내고 도달 · 중단에 따른 후속 동작과 관제 회신을 정의한 제어 노드",
                        en: "A control node that sends goals to Nav2 and defines what follows a reached or aborted goal, reporting back to the control center",
                    },
                    {
                        ko: "CLI 수동 시험을 대신하는 React 웹 시각화 도구",
                        en: "A React web visualizer that replaced manual CLI testing",
                    },
                ],
                stack: ["ROS 2 Foxy", "C++14", "Python", "MQTT", "Nav2", "React"],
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
                    ko: "Android 태블릿 관제와 이어지는 무인 지상 차량의 관제 인터페이스와 자율주행 제어.",
                    en: "The control interface and autonomous driving control for a UGV operated from an Android tablet.",
                },
                points: [
                    {
                        ko: "센서 · 위치 데이터를 태블릿 관제로 보내고, 작업 명령과 수동 조작을 ROS 2 명령으로 바꾸는 MQTT 브리징",
                        en: "MQTT bridging that sends sensor and position data to the tablet and turns work orders and manual control into ROS 2 commands",
                    },
                    {
                        ko: "기준점 설정 · 상대 오차 보정 · 시계열 동기화를 넣은 GPS → SLAM 좌표 정합 노드",
                        en: "A GPS → SLAM alignment node with reference points, relative error correction and time synchronization",
                    },
                    {
                        ko: "launch 자동화와 파라미터 관리로 개발 · 시험 · 실차 환경을 하나로",
                        en: "Launch automation and parameter management keeping development, test and vehicle environments the same",
                    },
                ],
                stack: ["ROS 2 Foxy", "C++14", "Python", "MQTT"],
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
    [/^MariaDB$/, { logo: `${BRAND}mariadb` }],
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
    [/^Pandas$/, { logo: `${BRAND}pandas` }],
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
            ko: "ROS 2 로봇 소프트웨어를 3년 넘게 실차와 시뮬레이션에서 다뤘습니다. 내비게이션 스택을 직접 짜고, 차량 · 센서 인터페이스와 관제 연동을 맡았습니다.",
            en: "Over three years of ROS 2 robot software on real vehicles and in simulation: a navigation stack written from scratch, vehicle and sensor interfaces, and links to fleet control.",
        },
        evidence: [
            {
                text: {
                    ko: "Nav2 를 설정해 쓰는 대신 코스트맵 · 전역/지역 계획 · BT 내비게이터 · 복구 · 모션 제어를 C++17 로 직접 짠 내비게이션 스택",
                    en: "A navigation stack with its own costmap, global and local planning, BT navigator, recovery and motion control in C++17, instead of configuring Nav2",
                },
                slug: "ros-amr-navigation",
            },
            {
                text: {
                    ko: "SocketCAN 차량 제어(50 ms 재전송 · 1 s 워치독), GPS · IMU UART 드라이버, Ackermann 모션 컨트롤러",
                    en: "SocketCAN vehicle control (resent every 50 ms, 1 s watchdog), GPS and IMU UART drivers, an Ackermann motion controller",
                },
                slug: "ros-vehicle-control",
            },
            {
                text: { ko: "GPS ↔ SLAM 좌표 정합 노드 — 현장마다 YAML 로 보정", en: "A GPS ↔ SLAM conversion node, calibrated per site in YAML" },
                slug: "ros-gps-slam-conversion",
            },
            {
                text: { ko: "외부 TCP/IP · MQTT 관제 명령을 ROS 2 작업으로 바꾸는 통합 컨트롤러", en: "An integrated controller turning TCP/IP and MQTT fleet commands into ROS 2 tasks" },
                slug: "wavem-delivery-trial",
            },
            {
                text: {
                    ko: "ROS 2 파라미터를 구동 · 센서 · 위치 추정 · Nav2 계층으로 나눠 노드와 토픽 흐름으로 보여 주는 엔지니어링 도구",
                    en: "An engineering tool that splits ROS 2 parameters into drive, sensor, localization and Nav2 layers and draws their nodes and topics",
                },
                slug: "iea",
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
            ko: "로봇 데이터를 관리하는 서버를 도메인 모델과 API 부터 설계해 구현합니다. 데이터 적재 · 검증 파이프라인까지 맡았습니다.",
            en: "Servers that manage robot data, designed from the domain model and the API down, and the pipelines that load and check data.",
        },
        evidence: [
            {
                text: {
                    ko: "IEA 서버: 단계별 작업본 · 확정 버전 · 릴리스를 다루는 NestJS · TypeORM · PostgreSQL",
                    en: "The IEA server: per-stage drafts, confirmed versions and releases on NestJS, TypeORM and PostgreSQL",
                },
                slug: "iea",
            },
            {
                text: { ko: "RES 관리 서버(NestJS · PostgreSQL)와, SLAM 지도를 3D 월드로 바꾸는 패키지", en: "The RES management server (NestJS, PostgreSQL) and a package that turns a SLAM map into a 3D world" },
                slug: "res",
            },
            {
                text: {
                    ko: "Jira 를 묶은 사내 업무 시스템: 정책 · 권한 설계, RDBMS 연동과 API 설계(NestJS · Prisma · MariaDB)",
                    en: "An internal business system on Jira: policy and permission design, RDBMS and API design (NestJS, Prisma, MariaDB)",
                },
                slug: "mn-business-system",
            },
            {
                text: {
                    ko: "엑셀 원본을 JSON/JSONL 로 바꾸는 Python ETL — 단계마다 검증 규칙, KPI 자동 리포트",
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
            ko: "운영자가 매일 쓰는 화면 — 관제 대시보드, 원격 운전, 엔지니어링 도구 — 을 React · Three.js 로 만들고, 한 소스를 웹 · 데스크톱 · 모바일에 싣습니다.",
            en: "The screens operators use every day - fleet dashboards, teleoperation, engineering tools - in React and Three.js, one source shipped to web, desktop and mobile.",
        },
        evidence: [
            {
                text: { ko: "2D 지도 · 3D 월드 대시보드와, 기어가 곧 안전 잠금인 원격 운전 콕핏", en: "A 2D map and 3D world dashboard, and a teleoperation cockpit where the gear is the safety lock" },
                slug: "res",
            },
            {
                text: { ko: "GUI 한 소스를 웹 · Electron 데스크톱 · Capacitor 모바일에", en: "One GUI source on the web, on the desktop with Electron and on mobile with Capacitor" },
                slug: "res",
            },
            {
                text: { ko: "브라우저 안의 MQTT.js 로 브로커에 바로 붙는 3D 운영 콘솔", en: "A 3D operations console that talks to the broker straight from the browser with MQTT.js" },
                slug: "ros-rcs",
            },
            {
                text: {
                    ko: "단계별 아티팩트 보드, 파라미터 계층 다이어그램, 경로 노드마다 작업을 붙이는 작업 편집기",
                    en: "A per-stage artifact board, parameter layer diagrams, and a task editor that hangs tasks on route nodes",
                },
                slug: "iea",
            },
            {
                text: { ko: "Qt 6 운영 앱", en: "A Qt 6 operations app" },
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
            ko: "AI 를 제품 기능으로 넣는 일과, AI 에이전트를 팀으로 꾸려 개발하는 일을 함께 합니다.",
            en: "AI built into products, and AI agents run as a team to build them.",
        },
        evidence: [
            {
                text: {
                    ko: "채팅으로 내린 명령을 로봇 주행으로 잇는 MCP 서버와 로컬 LLM(Ollama) — RCS 의 AI 탭",
                    en: "An MCP server and a local LLM (Ollama) that turn a chat command into a drive - the RCS AI tab",
                },
                slug: "ros-rcs",
            },
            {
                text: { ko: "AMR 내비게이션 스택 곁의 AI 명령 처리기(MCP)", en: "An AI command handler (MCP) beside the AMR navigation stack" },
                slug: "ros-amr-navigation",
            },
            {
                text: { ko: "OpenAI API 로 DES 기반 KPI · 재무 · 현금흐름 분석 자동화", en: "DES-based KPI, finance and cash-flow analysis automated with the OpenAI API" },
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

/** The areas as shown: while IEA is in development, its evidence lines stay out with its card. */
export const SKILL_GROUPS: readonly SkillGroup[] = SKILL_GROUPS_ALL.map(
    (group: SkillGroup): SkillGroup =>
        IEA_VISIBLE ? group : { ...group, evidence: group.evidence.filter((line: SkillEvidence): boolean => line.slug !== "iea") },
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
