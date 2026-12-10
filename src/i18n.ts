export type Lang = "ko" | "en";

export const LANGS: readonly Lang[] = ["ko", "en"];

interface Strings {
    readonly title: string;
    readonly greeting: string;
    readonly about: string;
    readonly career: string;
    /** The menu heading over the work and the research & side projects. */
    readonly projectsMenu: string;
    readonly ai: string;
    readonly present: string;
    readonly details: string;
    readonly detailsKorean: string;
    readonly screens: string;
    readonly flow: string;
    /** The heading of a work card's stack panel, whose rows are general areas (로봇, Backend, Frontend, ...). */
    readonly layers: string;
    readonly education: string;
    readonly projects: string;
    readonly skills: string;
    readonly personal: string;
    readonly work: string;
    readonly role: string;
    readonly period: string;
    readonly stack: string;
    readonly back: string;
    readonly backWork: string;
    readonly otherLang: string;
    readonly menu: string;
    /** The sections on how problems were solved and how I work (Gemini's plan, jmkang 12-07). */
    readonly troubleshooting: string;
    readonly howIWork: string;
    /** On a project page, the page's own headings in the sidebar. */
    readonly onThisPage: string;
    readonly symptom: string;
    readonly trace: string;
    readonly cause: string;
    readonly fix: string;
    readonly result: string;
    readonly specChain: string;
    readonly principles: string;
    /** How I work's four parts (Gemini's plan, 12-09): spec & principles, AI, troubleshooting, failures. */
    readonly specPrinciples: string;
    readonly aiCollab: string;
    readonly failures: string;
    /** How I work's testing part (jmkang 12-10): the four layers, src/testing.ts. */
    readonly testing: string;
    /** A failure card's three steps. */
    readonly whatFailed: string;
    readonly lesson: string;
    readonly improvement: string;
    readonly copyEmail: string;
    readonly copied: string;
    /** A project page's header (00, plan step 2). */
    /** The corner badge on a withheld project's data flow (ArchDiagram). */
    readonly ndaBadge: string;
    readonly keyFigures: string;
    readonly contribution: string;
    readonly theme: string;
    readonly themeDark: string;
    readonly themeLight: string;
    /** A project page's section 05 and its header badge: how AI took part (plan step 2). */
    readonly aiSection: string;
    readonly aiLevel: string;
    readonly aiRoles: string;
    readonly aiHuman: string;
    readonly aiAgent: string;
    readonly aiOverruled: string;
    readonly aiScope: string;
    readonly aiVerify: string;
    readonly aiReason: string;
    readonly aiClientSecurity: string;
    readonly aiOfflineVehicle: string;
    readonly aiWorkflow: string;
}

export const STRINGS: Record<Lang, Strings> = {
    ko: {
        title: "강준모 — 프로덕트 엔지니어",
        greeting: "기획부터 구현까지, 맡은 제품을 끝까지 만듭니다",
        about: "About",
        career: "실무 경험",
        projectsMenu: "Projects",
        ai: "AI 활용",
        present: "현재",
        details: "프로젝트 상세",
        detailsKorean: "프로젝트 상세",
        screens: "화면 선택",
        flow: "데이터 흐름",
        layers: "Stack",
        education: "학력",
        projects: "연구 / 사이드",
        skills: "Skills",
        personal: "개인",
        work: "실무",
        role: "역할",
        period: "기간",
        stack: "기술 스택",
        back: "← 연구 / 사이드",
        backWork: "← 실무 경험",
        otherLang: "English",
        menu: "메뉴",
        troubleshooting: "문제 해결",
        howIWork: "Engineering",
        onThisPage: "이 문서의 목차",
        symptom: "문제",
        trace: "접근",
        cause: "원인",
        fix: "해결",
        result: "결과",
        specChain: "명세에서 코드까지",
        principles: "설계 원칙",
        specPrinciples: "명세·원칙",
        aiCollab: "AI 협업",
        failures: "실패와 개선",
        testing: "테스트",
        whatFailed: "실패",
        lesson: "교훈",
        improvement: "개선",
        copyEmail: "이메일 주소 복사",
        copied: "복사했습니다",
        ndaBadge: "NDA · 실화면 비공개",
        keyFigures: "핵심 수치",
        contribution: "기여도",
        theme: "화면 테마",
        themeDark: "다크",
        themeLight: "라이트",
        aiSection: "AI 협업",
        aiLevel: "AI 협업 Lv.",
        aiRoles: "역할 분담",
        aiHuman: "사람이 맡은 일",
        aiAgent: "AI가 맡은 일",
        aiOverruled: "AI 제안을 수정·기각한 사례",
        aiScope: "AI에 맡긴 범위",
        aiVerify: "검증",
        aiReason: "LLM을 쓰지 않은 이유",
        aiClientSecurity: "고객사 보안 정책",
        aiOfflineVehicle: "오프라인 실차 환경",
        aiWorkflow: "대신 택한 작업 방식",
    },
    en: {
        title: "Junmo Kang — Product Engineer",
        greeting: "From robot control to operator UI, I design it all as one system",
        about: "About",
        career: "Work experience",
        projectsMenu: "Projects",
        ai: "Working with AI",
        present: "Present",
        details: "Project page",
        detailsKorean: "Project page (Korean)",
        screens: "choose a screen",
        flow: "data flow",
        layers: "Stack",
        education: "Education",
        projects: "Research / side",
        skills: "Skills",
        personal: "Personal",
        work: "Work",
        role: "Role",
        period: "Period",
        stack: "Stack",
        back: "← Research / side",
        backWork: "← Work experience",
        otherLang: "한국어",
        menu: "Menu",
        troubleshooting: "Troubleshooting",
        howIWork: "Engineering",
        onThisPage: "On this page",
        symptom: "Problem",
        trace: "Approach",
        cause: "Cause",
        fix: "Fix",
        result: "Result",
        specChain: "From spec to code",
        principles: "Design principles",
        specPrinciples: "Spec & principles",
        aiCollab: "Working with AI",
        failures: "Failures and fixes",
        testing: "Testing",
        whatFailed: "Failed",
        lesson: "Lesson",
        improvement: "Changed",
        copyEmail: "Copy the e-mail address",
        copied: "Copied",
        ndaBadge: "NDA · screens withheld",
        keyFigures: "Key figures",
        contribution: "Contribution",
        theme: "Screen theme",
        themeDark: "Dark",
        themeLight: "Light",
        aiSection: "AI collaboration",
        aiLevel: "AI collaboration Lv.",
        aiRoles: "Who did what",
        aiHuman: "What I did",
        aiAgent: "What the AI did",
        aiOverruled: "An AI suggestion I changed or turned down",
        aiScope: "What the AI was given",
        aiVerify: "How it was checked",
        aiReason: "Why no LLM was used",
        aiClientSecurity: "The client's security policy",
        aiOfflineVehicle: "An offline vehicle on site",
        aiWorkflow: "How the work was done instead",
    },
};

/** This month in Korea as "YYYY-MM", whatever the clock's own time zone (the CI runner is on UTC). */
export function monthInSeoul(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).format(date);
}

/** Today in Korea as "YYYY-MM-DD". */
export function dayInSeoul(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Whole months from one "YYYY-MM-DD" to another: 2026-02-23 → 2026-12-10 is 9. */
export function fullMonthsSince(startDay: string, today: string): number {
    const [sy, sm, sd] = startDay.split("-").map(Number) as [number, number, number];
    const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
    return Math.max(0, (ty - sy) * 12 + (tm - sm) - (td < sd ? 1 : 0));
}

/**
 * How long a stay lasted, in months. An ended stay counts its months, both ends included (2023.03 – 2025.12 is 34);
 * a stay that has not ended and knows its first day counts whole months from that day to today.
 */
export function stayMonths(start: string, end: string | undefined, startDay: string | undefined, now: Date): number {
    if (end === undefined && startDay !== undefined) return fullMonthsSince(startDay, dayInSeoul(now));
    return monthsBetween(start, end ?? monthInSeoul(now));
}

/** Months from one "YYYY-MM" to another, both included. */
export function monthsBetween(start: string, end: string): number {
    const [sy, sm] = start.split("-").map(Number) as [number, number];
    const [ey, em] = end.split("-").map(Number) as [number, number];
    return (ey - sy) * 12 + (em - sm) + 1;
}

/** How long a stay lasted: "2년 6개월" · "2 yrs 6 mos". */
export function tenure(lang: Lang, months: number): string {
    const years: number = Math.floor(months / 12);
    const rest: number = months % 12;
    if (lang === "ko") {
        return [years > 0 ? `${years}년` : "", rest > 0 ? `${rest}개월` : ""].filter(Boolean).join(" ");
    }
    const unit = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
    return [years > 0 ? unit(years, "yr", "yrs") : "", rest > 0 ? unit(rest, "mo", "mos") : ""].filter(Boolean).join(" ");
}

/** The home page of a language. */
export function homePath(lang: Lang): string {
    return lang === "ko" ? "/" : "/en/";
}

/** A project's page in a language. */
export function projectPath(lang: Lang, slug: string): string {
    return `${homePath(lang)}projects/${slug}/`;
}

