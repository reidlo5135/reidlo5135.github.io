// Two modes on one source of truth (jmkang 12-10): the same portfolio, résumé and PDF deck, told for two kinds
// of reader. Exactly four things differ between them, and all four live here as data:
//
//   (a) the title                      MODE_OVERRIDES[mode].title
//   (b) the top summary (four lines)   MODE_OVERRIDES[mode].summary
//   (c) the skill areas' order, names  MODE_OVERRIDES[mode].skills
//       and emphasized tools
//   (d) the order of companies,        MODE_OVERRIDES[mode].order
//       work projects and side projects
//
// Nothing else differs. Every fact, card, page and line is the same in both.
//
//   default   "Robotics Product Engineer" - the public site (dist/) is always this mode, and the general submission PDFs.
//   robotics  "Robotics Software Engineer" - submission PDFs only (robotics, autonomous driving, defense).
//
// Which one a build draws: PORTFOLIO_MODE=default|robotics (unset = default; not MODE, which Astro keeps for
// itself as import.meta.env.MODE). The site's own pages ignore it (WEB_MODE). The deck and the résumé honour it
// only where they can never become the public site: under `astro dev`, in the résumé's own build
// (BUILD_RESUME) and in a private build (INCLUDE_PRIVATE). A public `astro build` with PORTFOLIO_MODE=robotics
// still draws the default (PRINT_MODE), and scripts/check-public-build.mjs refuses a dist/ with robotics in it.
//
// INCLUDE_PRIVATE=true puts the private material in (the git-ignored src/private/): the private work, on the deck's
// pages and the résumé. Only the submission scripts set it (npm run pdf:submit). The private work's place in
// each mode's project order is its own (src/profile.ts PRIVATE_WORK.place), so the lists below never name it.
import type { Lang } from "./i18n";
import type { Career, CareerProject, Localized, Skill, SkillArea, SkillGroup } from "./profile";
import { CAREER, PRIVATE_WORK, PROFILE, SKILL_GROUPS, careerYear } from "./profile";
import { FEATURED_CASES, PDF_VERSION } from "./submission-presets.mjs";

export type { SkillArea } from "./profile";

export type Mode = "default" | "robotics";
export const MODES: readonly Mode[] = ["default", "robotics"];

/** The companies, by the English name in src/profile.ts CAREER. */
export type CompanyKey = "mxon" | "mn" | "wavem";
export const COMPANY_NAMES: Readonly<Record<CompanyKey, string>> = {
    mxon: "MX On Co., Ltd.",
    mn: "Mobility Networks Co., Ltd.",
    wavem: "WaveM Co., Ltd.",
};

export interface ModeOverrides {
    /** (a) The title beside the name: the sidebar, the deck's cover and every slide's top bar, the résumé's head and foot. */
    readonly title: Localized;
    /**
     * (b) The top summary, a sentence a line (four): the site's opening paragraphs (one <p> a line), the deck's
     * cover (one <p> a line) and the résumé's summary (the lines as one paragraph). "{name}" is the name and
     * "{years}" the year of the career ("4년 차"), filled in when drawn (summaryOf).
     */
    readonly summary: readonly Localized[];
    /** (c) The skill areas: their order, their names, and the tools set first and in bold in each. */
    readonly skills: {
        readonly order: readonly [SkillArea, SkillArea, SkillArea, SkillArea];
        readonly titles: Readonly<Record<SkillArea, string>>;
        /** Matched against a tool's name by its start ("C++17" finds "C++", ".NET 9" finds ".NET"): skillMatches. */
        readonly emphasis: Readonly<Record<SkillArea, readonly string[]>>;
    };
    /** (d) The order things are told in. */
    readonly order: {
        /** Every company, once each. */
        readonly companies: readonly [CompanyKey, CompanyKey, CompanyKey];
        /** Work projects by slug: within each company these come first, in this order; any other keeps its place after them. */
        readonly projects: readonly string[];
        /** Research & side projects by slug: these first, in this order; the rest keep their order after them. */
        readonly side: readonly string[];
    };
}

export const MODE_OVERRIDES: Readonly<Record<Mode, ModeOverrides>> = {
    default: {
        title: { ko: "Robotics Product Engineer", en: "Robotics Product Engineer" },
        // The Product Engineer frame (Gemini's plan from the ChatGPT evaluation, 12-10): the product end to end first,
        // then the stack - the C++17 runtime and the C# .NET 9 · MSSQL back end still at the same weight (jmkang
        // 12-10) - then what was built in the robot domain, then how the work with AI is held. Every line from
        // src/profile.ts and the project pages: RES (summary, points; web · Electron · Android - iOS never run),
        // Robot Runtime API (core/stream, one robot one container, the map stream 3.63 → 0.16 MB), Mobility Networks
        // (the trip-data ETL), the test audit (2,600+) and the AI area's RES evidence line (Claude Code by name: the
        // spec-ID practice is RES's, jmkang 12-10). The public web's hero draws these, so no private name here.
        summary: [
            {
                ko: "복잡한 소프트웨어 제품을 기획·설계부터 구현·검증까지 End-to-End로 개발합니다.",
                en: "I build complex software products end to end, from planning and design through implementation and verification.",
            },
            {
                ko: "React·TypeScript·Three.js 실시간 2D/3D 화면, NestJS·PostgreSQL과 C#\u00a0.NET\u00a09·ASP.NET\u00a0Core·MSSQL API 서버, C++17·ROS 2 로봇 런타임, 차량 운행 데이터 ETL을 설계·개발합니다.",
                en: "I design and build real-time 2D and 3D screens in React, TypeScript and Three.js, API servers in NestJS and PostgreSQL and in C#\u00a0.NET\u00a09, ASP.NET\u00a0Core and MSSQL, a C++17 and ROS 2 robot runtime, and an ETL for vehicle trip data.",
            },
            {
                ko: "로봇 도메인에서 실시간 지도 스트림 경량화, 웹·데스크톱·Android 단일 GUI 코드베이스, 로봇 단위 장애 격리, 자동 테스트 2,600건 이상의 검증 체계를 구축했습니다.",
                en: "In the robot domain I built a lighter real-time map stream, one GUI codebase for the web, the desktop and Android, fault isolation per robot, and a verification system of over 2,600 automated tests.",
            },
            {
                ko: "요구사항·아키텍처·상태 모델과 검증 기준은 직접 설계합니다. AI와 협업한 구현은 명세 ID·결정 기록·자동 테스트·화면 대조로 품질을 검증합니다.",
                en: "I define requirements, architecture, state models and acceptance criteria, and verify AI-assisted implementation against spec IDs, decision records, automated tests and visual checks.",
            },
        ],
        skills: {
            order: ["frontend", "backend", "robotics", "ai"],
            titles: { frontend: "Frontend & 3D", backend: "Backend & Data", robotics: "Systems & Robotics", ai: "Infrastructure / AI tools" },
            emphasis: {
                frontend: ["TypeScript", "React", "Three.js"],
                backend: ["C#", ".NET 9", "ASP.NET Core", "MSSQL", "NestJS", "PostgreSQL"],
                robotics: ["C++17", "ROS 2"],
                ai: [],
            },
        },
        order: {
            companies: ["mxon", "mn", "wavem"],
            projects: ["res", "robot-runtime", "ros-rcs", "ros-amr-navigation"],
            side: ["pictomaker", "ros-mqtt-bridge"],
        },
    },
    robotics: {
        title: { ko: "Robotics Software Engineer", en: "Robotics Software Engineer" },
        // The robot runtime (VRR · PRR), the C++17 AMR navigation stack, SocketCAN vehicle control on real vehicles,
        // then the engineering tools (jmkang 12-10), in the order the projects are told. Every line from
        // src/profile.ts and the project pages: robot-runtime.md, ros-amr-navigation.md (32,639 lines, tests
        // excluded, designed alone, built with ChatGPT Codex), ros-vehicle-control.md (the CAN manager: team codebase, so "작성", never "단독").
        summary: [
            { ko: "로봇 런타임·내비게이션·차량 제어를 개발하는 {years} 소프트웨어 엔지니어입니다.", en: "I am a software engineer in {years}, focused on robot runtimes, navigation and vehicle control." },
            { ko: "C++·ROS 2 기반 시뮬레이션 런타임과 C# .NET 기반 실물용 런타임을 설계하고, REST·WebSocket·MQTT로 로봇 제어와 데이터를 연결합니다.", en: "I design simulation runtimes in C++ and ROS 2 and physical-robot runtimes in C# and .NET, exposing control and data through REST, WebSocket and MQTT." },
            { ko: "Nav2에 의존하지 않는 AMR 내비게이션 스택을 단독 설계하고 ChatGPT Codex와 협업해 구현했습니다. 골프 카트에서는 SocketCAN 통신과 UART 입력 처리를 맡아 골프장 실차 주행 시험까지 수행했습니다.", en: "I designed an AMR navigation stack independent of Nav2 and implemented it with ChatGPT Codex. On a golf cart, I built SocketCAN communication and UART input handling and carried out driving trials on the course." },
            { ko: "React·Three.js로 엔지니어링·관제·원격 운전 도구를 만들고, 명세와 자동 테스트, 시뮬레이터 참값 비교로 결과를 검증합니다.", en: "I also build engineering, monitoring and teleoperation tools in React and Three.js, verifying the work with specifications, automated tests and comparisons against simulator ground truth." },
        ],
        skills: {
            order: ["robotics", "backend", "frontend", "ai"],
            titles: { robotics: "Robotics & Embedded", backend: "Backend", frontend: "Frontend & 3D", ai: "Infrastructure / AI tools" },
            emphasis: {
                robotics: ["ROS 2", "C++17", "navigation2", "SocketCAN", "BehaviorTree.CPP"],
                backend: [".NET 9", "MSSQL", "NestJS"],
                frontend: ["React", "Three.js"],
                ai: [],
            },
        },
        order: {
            // Newest first, as in every mode (jmkang 12-10, round 2: back from 웨이브엠 before 모빌리티네트웍스 -
            // a résumé reads in reverse chronological order); the robot emphasis is the projects', KPIs' and skills' order.
            companies: ["mxon", "mn", "wavem"],
            // RCS is not named in the decision: it keeps its place after the named ones (after RES).
            projects: ["robot-runtime", "ros-amr-navigation", "res", "ros-rcs", "ros-vehicle-control"],
            side: ["ros-slam-mapper", "ros-follow-navigation", "ros-teleop-twist", "ros-mqtt-bridge", "pictomaker"],
        },
    },
};

/** The build's environment (Node, at build time and under `astro dev`); read through globalThis, the project has no Node types. */
const ENV: Readonly<Record<string, string | undefined>> =
    (globalThis as { readonly process?: { readonly env?: Readonly<Record<string, string | undefined>> } }).process?.env ?? {};

/** Whether the private material (src/private/) is in this build: INCLUDE_PRIVATE=true. */
export const INCLUDE_PRIVATE: boolean = ENV.INCLUDE_PRIVATE === "true";

/** The mode asked for (PORTFOLIO_MODE); anything else stops the build. */
const REQUESTED: Mode = ((): Mode => {
    const raw: string = (ENV.PORTFOLIO_MODE ?? "").trim();
    if (raw === "") return "default";
    if ((MODES as readonly string[]).includes(raw)) return raw as Mode;
    throw new Error(`PORTFOLIO_MODE="${raw}" - it is ${MODES.join(" or ")} (unset = default)`);
})();

/** The site's pages: always the default, whatever PORTFOLIO_MODE says (dist/ is the public site). */
export const WEB_MODE: Mode = "default";

/**
 * The deck's and the résumé's mode: PORTFOLIO_MODE where the build can never be the public site (the dev server,
 * the résumé's build, a private build), the default everywhere else.
 */
export const PRINT_MODE: Mode = ((): Mode => {
    if (REQUESTED === "default") return "default";
    const notPublic: boolean = import.meta.env.DEV === true || INCLUDE_PRIVATE || ENV.BUILD_RESUME === "true";
    if (notPublic) return REQUESTED;
    console.warn(`[modes] PORTFOLIO_MODE=${REQUESTED} ignored: a public build is always the default mode (npm run pdf:submit prints the others)`);
    return "default";
})();

export const overridesOf = (mode: Mode): ModeOverrides => MODE_OVERRIDES[mode];

/** (a) The title. */
export const titleOf = (mode: Mode, lang: Lang): string => MODE_OVERRIDES[mode].title[lang];

/** Submission titles never change the public site's Robotics Product Engineer positioning. */
const PRINT_SUBMISSION: boolean = INCLUDE_PRIVATE || ENV.BUILD_RESUME === "true";
export const PRINT_VERSION: string | undefined = PRINT_SUBMISSION ? `v${PDF_VERSION}` : undefined;
export const printTitleOf = (mode: Mode, lang: Lang): string =>
    PRINT_SUBMISSION ? ENV.SUBMISSION_TITLE?.trim() || (mode === "default" ? "Software Engineer" : titleOf(mode, lang)) : titleOf(mode, lang);

/** Presets may select/order p.06's existing representative cases; the complete deck stays intact. */
export function submissionCases<T extends { readonly slug?: string }>(items: readonly T[]): readonly T[] {
    if (!PRINT_SUBMISSION || !ENV.SUBMISSION_CASES) return items;
    const selected: unknown = JSON.parse(ENV.SUBMISSION_CASES);
    if (!Array.isArray(selected) || selected.some((slug) => !FEATURED_CASES.includes(slug)) || new Set(selected).size !== selected.length) throw new Error("Invalid SUBMISSION_CASES");
    if (selected.length === 0) return items;
    return selected.map((slug: string): T => {
        const item: T | undefined = items.find((one: T): boolean => one.slug === slug);
        if (item === undefined) throw new Error(`Missing submission case: ${slug}`);
        return item;
    });
}

/** (b) The summary's lines, "{name}" and "{years}" filled in ("{years}" counted to thisMonth, "YYYY-MM-DD"). */
export function summaryOf(mode: Mode, lang: Lang, thisMonth: string): string[] {
    return MODE_OVERRIDES[mode].summary.map((line: Localized): string =>
        line[lang].replaceAll("{name}", PROFILE.name[lang]).replaceAll("{years}", careerYear(lang, thisMonth)),
    );
}

export const printSummaryOf = (mode: Mode, lang: Lang, thisMonth: string): string[] =>
    summaryOf(mode, lang, thisMonth).map((line: string): string =>
        // The whole default title is swapped, never its "Product Engineer" tail (that would print "Robotics <title>").
        PRINT_SUBMISSION && lang === "ko" && mode === "default" ? line.replace(titleOf(mode, lang), printTitleOf(mode, lang)) : line,
    );

/**
 * Whether a tool's name is one asked for: the same, or the one with only a version or a note in brackets added
 * ("C++" · "C++17", ".NET" · ".NET 9", "ROS 2" · "ROS 2 (Foxy · Humble · Jazzy)") - never "C" for "C#" or "C++",
 * "MQTT" for "MQTT.js", or "React" for "React Three Fiber".
 */
export function skillMatches(name: string, wanted: string): boolean {
    const [short, long] = name.length <= wanted.length ? [name, wanted] : [wanted, name];
    if (!long.startsWith(short)) return false;
    return /^(\s?[(0-9].*)?$/.test(long.slice(short.length));
}

/** Whether a tool is emphasized in an area in this mode. */
export const isEmphasized = (mode: Mode, area: SkillArea, name: string): boolean =>
    MODE_OVERRIDES[mode].skills.emphasis[area].some((wanted: string): boolean => skillMatches(name, wanted));

/** An area's tools with the emphasized ones first, in the emphasis list's order; the rest keep theirs. */
export function emphasizedFirst<T>(mode: Mode, area: SkillArea, items: readonly T[], nameOf: (item: T) => string): T[] {
    const wanted: readonly string[] = MODE_OVERRIDES[mode].skills.emphasis[area];
    const rank = (item: T): number => {
        const at: number = wanted.findIndex((one: string): boolean => skillMatches(nameOf(item), one));
        return at === -1 ? wanted.length : at;
    };
    return inOrder(items, rank);
}

/** A skill area as a mode draws it: its name, and its tools in order, each marked when emphasized. */
export interface ModeSkillGroup extends SkillGroup {
    readonly title: string;
    readonly items: readonly (Skill & { readonly emphasized: boolean })[];
}

/** (c) The site's and the deck's skill areas (src/profile.ts SKILL_GROUPS), in this mode's order and words. */
export function skillGroupsFor(mode: Mode): readonly ModeSkillGroup[] {
    return MODE_OVERRIDES[mode].skills.order.map((area: SkillArea): ModeSkillGroup => {
        const group: SkillGroup | undefined = SKILL_GROUPS.find((one: SkillGroup): boolean => one.id === area);
        if (group === undefined) throw new Error(`modes: no skill area "${area}" in src/profile.ts SKILL_GROUPS`);
        return {
            ...group,
            title: MODE_OVERRIDES[mode].skills.titles[area],
            items: emphasizedFirst(mode, area, group.items, (item: Skill): string => item.label).map((item: Skill) => ({
                ...item,
                emphasized: isEmphasized(mode, area, item.label),
            })),
        };
    });
}

/** Items sorted by a rank, stably (equal ranks keep their order). */
function inOrder<T>(items: readonly T[], rank: (item: T) => number): T[] {
    return items
        .map((item: T, index: number) => ({ item, index, at: rank(item) }))
        .sort((a, b) => a.at - b.at || a.index - b.index)
        .map(({ item }) => item);
}

/** A key's place in a list, or after all of them. */
const placeIn = (list: readonly string[], key: string | undefined): number => {
    const at: number = key === undefined ? -1 : list.indexOf(key);
    return at === -1 ? list.length : at;
};

/** The company a CAREER entry is. */
export function companyKeyOf(career: Career): CompanyKey {
    const key = (Object.keys(COMPANY_NAMES) as CompanyKey[]).find((one: CompanyKey): boolean => COMPANY_NAMES[one] === career.company.en);
    if (key === undefined) throw new Error(`modes: "${career.company.en}" is not a company of COMPANY_NAMES (src/modes.ts)`);
    return key;
}

/** Companies in this mode's order. */
export const companiesInOrder = (mode: Mode, career: readonly Career[]): Career[] =>
    inOrder(career, (one: Career): number => placeIn(MODE_OVERRIDES[mode].order.companies, companyKeyOf(one)));

/**
 * A mode's work projects by slug (order.projects), with the private work at its own place where this checkout has
 * it (src/profile.ts PRIVATE_WORK.place; drawn only by a private build).
 */
function projectOrder(mode: Mode): readonly string[] {
    const base: readonly string[] = MODE_OVERRIDES[mode].order.projects;
    const slug: string | undefined = PRIVATE_WORK?.card.slug;
    if (PRIVATE_WORK === undefined || slug === undefined) return base;
    const at: number = PRIVATE_WORK.place[mode];
    return [...base.slice(0, at), slug, ...base.slice(at)];
}

/** A company's projects in this mode's order. */
export const projectsInOrder = <T extends { readonly slug?: string | undefined }>(mode: Mode, projects: readonly T[]): T[] =>
    inOrder(projects, (one: T): number => placeIn(projectOrder(mode), one.slug));

/**
 * (d) The companies and their projects in this mode's order - new objects: call it once and keep the answer
 * where pages are matched to companies by identity (src/data/pdf-deck.ts deckCareer).
 */
export function careerInOrder(mode: Mode, career: readonly Career[] = CAREER): Career[] {
    return companiesInOrder(mode, career).map((one: Career): Career => ({ ...one, projects: projectsInOrder(mode, one.projects) }));
}

/** Work projects' slugs, in this mode's order, for a project list that is not grouped by company. */
export const projectRank = (mode: Mode, slug: string | undefined): number => placeIn(projectOrder(mode), slug);

/** (d) Research & side projects in this mode's order, by their slug. */
export const sideInOrder = <T>(mode: Mode, items: readonly T[], slugOf: (item: T) => string | undefined): T[] =>
    inOrder(items, (item: T): number => placeIn(MODE_OVERRIDES[mode].order.side, slugOf(item)));

/** A side project's place in this mode's order (for blocks that hold several, src/data/pdf-deck.ts). */
export const sideRank = (mode: Mode, slug: string | undefined): number => placeIn(MODE_OVERRIDES[mode].order.side, slug);

// The data checked once: every company once, every area once, one to four summary lines, no unknown project.
const KNOWN_PROJECTS: ReadonlySet<string> = new Set([
    // The private work's card is off the site (src/profile.ts PRIVATE_WORK.visible) but drawn by the private builds.
    ...(PRIVATE_WORK?.card.slug === undefined ? [] : [PRIVATE_WORK.card.slug]),
    ...CAREER.flatMap((one: Career): readonly CareerProject[] => one.projects).flatMap((job: CareerProject): string[] => (job.slug === undefined ? [] : [job.slug])),
]);
for (const career of CAREER) companyKeyOf(career);
for (const mode of MODES) {
    const { order, skills, summary }: ModeOverrides = MODE_OVERRIDES[mode];
    if (new Set(order.companies).size !== order.companies.length) throw new Error(`modes: ${mode} names a company twice`);
    if (new Set(skills.order).size !== skills.order.length) throw new Error(`modes: ${mode} names a skill area twice`);
    if (summary.length < 1 || summary.length > 4) throw new Error(`modes: ${mode} has ${summary.length} summary lines - one to four`);
    const unknown: string[] = order.projects.filter((slug: string): boolean => !KNOWN_PROJECTS.has(slug));
    if (unknown.length > 0) throw new Error(`modes: ${mode} orders projects no company has: ${unknown.join(", ")}`);
}
// scripts/check-public-build.mjs looks for this title in dist/ (ROBOTICS_TITLE there): keep the two in step.
if (MODE_OVERRIDES.robotics.title.en !== "Robotics Software Engineer" || MODE_OVERRIDES.robotics.title.ko !== "Robotics Software Engineer") {
    throw new Error("modes: the robotics title changed - change ROBOTICS_TITLE in scripts/check-public-build.mjs too");
}
