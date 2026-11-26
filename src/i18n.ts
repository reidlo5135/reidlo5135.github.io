export type Lang = "ko" | "en";

export const LANGS: readonly Lang[] = ["ko", "en"];

interface Strings {
    readonly title: string;
    readonly greeting: string;
    readonly about: string;
    readonly strengths: string;
    readonly career: string;
    readonly education: string;
    readonly projects: string;
    readonly skills: string;
    readonly personal: string;
    readonly work: string;
    readonly role: string;
    readonly period: string;
    readonly stack: string;
    readonly back: string;
    readonly otherLang: string;
    readonly menu: string;
    readonly statProjects: string;
    readonly statRos: string;
    readonly statApps: string;
    readonly statSince: string;
    readonly home: string;
    readonly decisions: string;
    /** Small English tag after a Korean section heading; empty on the English page. */
    readonly strengthsTag: string;
    readonly projectsTag: string;
    readonly skillsTag: string;
}

export const STRINGS: Record<Lang, Strings> = {
    ko: {
        title: "강준모 — 로보틱스 프로덕트 엔지니어",
        greeting: "로봇 소프트웨어를 기획부터 화면까지 만듭니다",
        about: "소개",
        strengths: "하는 일",
        career: "경력",
        education: "학력",
        projects: "프로젝트",
        skills: "기술",
        personal: "개인",
        work: "업무",
        role: "역할",
        period: "기간",
        stack: "기술",
        back: "← 프로젝트",
        otherLang: "English",
        menu: "메뉴",
        statProjects: "프로젝트",
        statRos: "ROS 2 패키지",
        statApps: "데스크톱 · 웹 앱",
        statSince: "ROS 2 를 다룬 해부터",
        home: "홈",
        decisions: "결정 기록",
        strengthsTag: "Work",
        projectsTag: "Projects",
        skillsTag: "Skills",
    },
    en: {
        title: "Junmo Kang — Robotics Product Engineer",
        greeting: "I plan robot software and build it through to the screen",
        about: "About",
        strengths: "What I do",
        career: "Experience",
        education: "Education",
        projects: "Projects",
        skills: "Skills",
        personal: "Personal",
        work: "Work",
        role: "Role",
        period: "Period",
        stack: "Stack",
        back: "← Projects",
        otherLang: "한국어",
        menu: "Menu",
        statProjects: "Projects",
        statRos: "ROS 2 packages",
        statApps: "Desktop · web apps",
        statSince: "Working with ROS 2 since",
        home: "Home",
        decisions: "Decision record",
        strengthsTag: "",
        projectsTag: "",
        skillsTag: "",
    },
};

/** The home page of a language. */
export function homePath(lang: Lang): string {
    return lang === "ko" ? "/" : "/en/";
}

/** A project's page in a language. */
export function projectPath(lang: Lang, slug: string): string {
    return `${homePath(lang)}projects/${slug}/`;
}
