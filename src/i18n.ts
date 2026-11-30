export type Lang = "ko" | "en";

export const LANGS: readonly Lang[] = ["ko", "en"];

interface Strings {
    readonly title: string;
    readonly greeting: string;
    readonly about: string;
    readonly career: string;
    /** The menu heading over the work and the research & side projects. */
    readonly projectsMenu: string;
    /** Under Skills > AI: what AI does inside the products, and how AI works in my engineering. */
    readonly aiInProducts: string;
    readonly aiInEngineering: string;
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
}

export const STRINGS: Record<Lang, Strings> = {
    ko: {
        title: "강준모 — 로보틱스 프로덕트 엔지니어",
        greeting: "기획부터 설계를 거쳐 구현까지, ROS 에서 백엔드를 거쳐 프론트엔드까지",
        about: "소개",
        career: "실무 경험",
        projectsMenu: "프로젝트",
        aiInProducts: "In products",
        aiInEngineering: "In engineering",
        ai: "AI 활용",
        present: "현재",
        details: "프로젝트 페이지",
        detailsKorean: "프로젝트 페이지",
        screens: "화면 고르기",
        flow: "데이터 흐름",
        pdf: "포트폴리오 PDF 다운로드",
        education: "학력",
        projects: "연구 / 사이드",
        skills: "기술",
        personal: "개인",
        work: "업무",
        role: "역할",
        period: "기간",
        stack: "기술",
        back: "← 연구 / 사이드",
        backWork: "← 실무 경험",
        otherLang: "English",
        menu: "메뉴",
    },
    en: {
        title: "Junmo Kang — Robotics Product Engineer",
        greeting: "From planning through design to build, from ROS through the back end to the front end",
        about: "About",
        career: "Work experience",
        projectsMenu: "Projects",
        aiInProducts: "In products",
        aiInEngineering: "In engineering",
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

/** The portfolio as a PDF, made at build time from the print page (scripts/pdf.mjs). */
export function pdfPath(lang: Lang): string {
    return `/junmo-kang-portfolio-${lang}.pdf`;
}

/** The A4 page the PDF is printed from. */
export function printPath(lang: Lang): string {
    return `${homePath(lang)}print/`;
}
