import type { Lang } from "./i18n";

/** Text in both languages. */
export type Localized = Readonly<Record<Lang, string>>;

export interface Link {
    readonly label: string;
    readonly href: string;
    readonly icon: "github" | "linkedin" | "blog" | "mail";
}

export interface Career {
    readonly company: Localized;
    readonly role: Localized;
    readonly period: string;
    readonly points: readonly Localized[];
}

export interface Education {
    readonly school: Localized;
    readonly degree: Localized;
    readonly period: string;
}

export interface Strength {
    readonly icon: "compass" | "cpu" | "layout" | "server";
    readonly title: Localized;
    readonly body: Localized;
}

export interface SkillGroup {
    readonly title: Localized;
    readonly items: readonly string[];
}

export const PROFILE = {
    name: { ko: "강준모", en: "Junmo Kang" } satisfies Localized,
    handle: "reidlo5135",
    avatar: "https://avatars.githubusercontent.com/u/87562370?v=4",
    role: { ko: "로보틱스 프로덕트 엔지니어", en: "Robotics Product Engineer" } satisfies Localized,
    company: { ko: "MX On Co., Ltd.", en: "MX On Co., Ltd." } satisfies Localized,
    location: { ko: "경기 안양", en: "Anyang, Korea" } satisfies Localized,
    bio: { ko: "Robotics Product Engineer", en: "Robotics Product Engineer" } satisfies Localized,
    /** The home page's meta description. */
    description: {
        ko: "로봇 소프트웨어를 기획하고, ROS 2 로봇부터 서버와 화면까지 설계하고 구현합니다.",
        en: "I plan robot software and design and build it from the ROS 2 robot to the server and the screen.",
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
    ],
    en: [
        "I start by deciding what to build: specifications that tie screens, features, interfaces, states and exceptions into one ID scheme, with every decision and its reason kept in documents and commits.",
        "I work on the robot side in ROS 2 (rclcpp · rclpy), and design and build the servers that manage robot data and the screens people use: engineering tools, fleet control and teleoperation.",
        "A screen should show facts, and a control should move the way the hand expects. I keep design decisions in diagrams and documents so the people I work with see the same picture.",
    ],
};

/** One screen in the home page's showcase; `slug` links it to its project page. */
export interface Showcase {
    readonly src: string;
    readonly caption: Localized;
    readonly slug?: string;
}

/** The screens that turn beside the intro, the two tools in turn; `slug` links one to its project page. */
export const SHOWCASE: readonly Showcase[] = [
    {
        src: "/projects/res/dashboard-dark.webp",
        caption: { ko: "Robot Engineering Studio · 관제 대시보드", en: "Robot Engineering Studio · dashboard" },
        slug: "res",
    },
    {
        src: "/home/iea-board.webp",
        caption: { ko: "Integrated Engineering Application · 프로젝트 보드", en: "Integrated Engineering Application · project board" },
    },
    {
        src: "/projects/res/teleop.webp",
        caption: { ko: "Robot Engineering Studio · 원격 운전", en: "Robot Engineering Studio · teleoperation" },
        slug: "res",
    },
    {
        src: "/home/iea-parameters.webp",
        caption: { ko: "Integrated Engineering Application · 파라미터 계층 구성", en: "Integrated Engineering Application · parameter layers" },
    },
    {
        src: "/projects/res/world-editor.webp",
        caption: { ko: "Robot Engineering Studio · 월드 편집기", en: "Robot Engineering Studio · world editor" },
        slug: "res",
    },
    {
        src: "/home/iea-world.webp",
        caption: { ko: "Integrated Engineering Application · 맵 · 월드", en: "Integrated Engineering Application · map and world" },
    },
    {
        src: "/home/iea-tasks.webp",
        caption: { ko: "Integrated Engineering Application · 작업", en: "Integrated Engineering Application · tasks" },
    },
    {
        src: "/home/iea-simulation.webp",
        caption: { ko: "Integrated Engineering Application · 시뮬레이션", en: "Integrated Engineering Application · simulation" },
    },
];

/** The tools I use, with the same icons as the GitHub profile README (two icon sets, as there). */
export interface Tech {
    readonly src: string;
    readonly label: string;
}

const SKILL: string = "https://skillicons.dev/icons?i=";
const TECH_ICON: string = "https://raw.githubusercontent.com/marwin1991/profile-technology-icons/refs/heads/main/icons/";

export const TECH: readonly Tech[] = [
    { src: `${TECH_ICON}c.png`, label: "C" },
    { src: `${TECH_ICON}c++.png`, label: "C++" },
    { src: `${SKILL}ros`, label: "ROS" },
    { src: `${TECH_ICON}qt.png`, label: "Qt" },
    { src: `${SKILL}nodejs`, label: "Node.js" },
    { src: `${SKILL}typescript`, label: "TypeScript" },
    { src: `${SKILL}react`, label: "React" },
    { src: `${SKILL}nest`, label: "NestJS" },
];

export const STRENGTHS: readonly Strength[] = [
    {
        icon: "compass",
        title: { ko: "기획", en: "Planning" },
        body: {
            ko: "문제 · 사용자 · 범위 정하기, 화면 → 기능 → API · ROS → 상태 · 예외를 ID 로 잇는 정의서, 결정 기록과 원칙",
            en: "Problem, users and scope; specifications that trace screen → feature → API · ROS → state · exception by ID; decision records and principles",
        },
    },
    {
        icon: "cpu",
        title: { ko: "로봇 쪽", en: "Robot side" },
        body: {
            ko: "ROS 2 노드 · 브리지 · 하드웨어 기동, Nav2 · SLAM 연동, MQTT · WebSocket 으로 로봇을 바깥에 여는 일",
            en: "ROS 2 nodes, bridges and hardware bringup, Nav2 and SLAM integration, opening robots to the outside over MQTT and WebSocket",
        },
    },
    {
        icon: "server",
        title: { ko: "서버", en: "Servers" },
        body: {
            ko: "NestJS · Spring Boot 도메인 설계, 오류 카탈로그 · 트랜잭션 · 계약(OpenAPI), 로봇 데이터 영속화",
            en: "Domain design in NestJS and Spring Boot, error catalogs, transactions and OpenAPI contracts, persisting robot data",
        },
    },
    {
        icon: "layout",
        title: { ko: "화면", en: "Screens" },
        body: {
            ko: "IDE 형 엔지니어링 도구, 관제 · 원격 조종 화면, 2D 지도 · 3D 월드 렌더링, 웹 · 데스크톱 · 모바일 한 소스",
            en: "IDE-style engineering tools, fleet and teleoperation screens, 2D maps and 3D worlds, one codebase for web, desktop and mobile",
        },
    },
];

/** Filled in from jmkang; an empty list hides the section. */
export const CAREER: readonly Career[] = [];

/** Filled in from jmkang; an empty list hides the section. */
export const EDUCATION: readonly Education[] = [];

export const SKILL_GROUPS: readonly SkillGroup[] = [
    { title: { ko: "로봇", en: "Robotics" }, items: ["ROS 2 (rclcpp · rclpy)", "Nav2", "SLAM", "MQTT", "Docker"] },
    { title: { ko: "화면", en: "Front end" }, items: ["TypeScript", "React", "Three.js", "Electron", "Capacitor", "Qt 6"] },
    { title: { ko: "서버", en: "Back end" }, items: ["NestJS", "Spring Boot", "TypeORM", "PostgreSQL"] },
    { title: { ko: "언어", en: "Languages" }, items: ["C++", "C", "Python", "TypeScript", "Java", "Kotlin"] },
];
