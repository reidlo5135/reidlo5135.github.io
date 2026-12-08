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
    readonly pdf: string;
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
    readonly aiTeam: string;
    readonly copyEmail: string;
    readonly copied: string;
    /** A project page's header (00, plan step 2). */
    readonly keyFigures: string;
    readonly contribution: string;
    readonly theme: string;
    readonly themeDark: string;
    readonly themeLight: string;
}

export const STRINGS: Record<Lang, Strings> = {
    ko: {
        title: "강준모 — 로보틱스 프로덕트 엔지니어",
        greeting: "로봇 제어부터 관제 화면까지, 하나의 시스템으로 설계합니다",
        about: "소개",
        career: "실무 경험",
        projectsMenu: "Projects",
        ai: "AI 활용",
        present: "현재",
        details: "프로젝트 상세",
        detailsKorean: "프로젝트 상세",
        screens: "화면 선택",
        flow: "데이터 흐름",
        pdf: "포트폴리오 PDF 다운로드",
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
        howIWork: "일하는 방식",
        onThisPage: "이 문서의 목차",
        symptom: "문제",
        trace: "접근",
        cause: "원인",
        fix: "해결",
        result: "결과",
        specChain: "명세에서 코드까지",
        principles: "설계 원칙",
        aiTeam: "AI 에이전트 팀",
        copyEmail: "이메일 주소 복사",
        copied: "복사했습니다",
        keyFigures: "핵심 수치",
        contribution: "기여도",
        theme: "화면 테마",
        themeDark: "다크",
        themeLight: "라이트",
    },
    en: {
        title: "Junmo Kang — Robotics Product Engineer",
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
        pdf: "Download the portfolio (PDF)",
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
        howIWork: "How I work",
        onThisPage: "On this page",
        symptom: "Problem",
        trace: "Approach",
        cause: "Cause",
        fix: "Fix",
        result: "Result",
        specChain: "From spec to code",
        principles: "Design principles",
        aiTeam: "AI agents as a team",
        copyEmail: "Copy the e-mail address",
        copied: "Copied",
        keyFigures: "Key figures",
        contribution: "Contribution",
        theme: "Screen theme",
        themeDark: "Dark",
        themeLight: "Light",
    },
};

/** This month in Korea as "YYYY-MM", whatever the clock's own time zone (the CI runner is on UTC). */
export function monthInSeoul(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).format(date);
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

/** The portfolio deck as a PDF, made at build time from the deck page (scripts/pdf.mjs, Deck.astro). */
export function pdfPath(lang: Lang): string {
    return `/junmo-kang-portfolio-${lang}.pdf`;
}
