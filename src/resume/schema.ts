// The résumé's own data, apart from the portfolio's. Companies, dates, project titles and their pages come from
// src/profile.ts (CAREER) by slug, so the résumé and the site can never disagree on them. Contact details, the
// photo, education and the other personal sections are not here at all: they are private, and
// scripts/resume-pdf.mjs puts them into the page just before printing (.env.resume, or CI secrets).
//
// Four things are not here but the mode's (src/modes.ts, PORTFOLIO_MODE): the title, the summary, the skill
// areas' order and names (and the chips set first and in bold), and the order of the companies, the jobs and the
// side projects.
import type { CareerProject, Localized } from "../profile";
import type { SkillArea } from "../modes";

export type { SkillArea } from "../modes";

/** One group of skill chips; its name and place are the mode's (src/modes.ts skills.titles, skills.order). */
export interface SkillRow {
    readonly area: SkillArea;
    readonly items: readonly string[];
}

/** A job's lines on the résumé; its company, dates, title and page are its CAREER entry's (by slug). */
export interface ResumeProject {
    readonly slug: string;
    /** Results and problems solved, two or three lines. */
    readonly bullets: readonly Localized[];
    /**
     * Other jobs of the same company told as one with this one (their pages stay apart on the site): the entry
     * prints once, where the first of them stands, under this title, period and tools, linked to this slug's page.
     */
    readonly merged?: {
        readonly slugs: readonly string[];
        readonly title: Localized;
        /** "2025.08 – 2026.01": from the first one's start to the last one's end. */
        readonly period: string;
        readonly stack: readonly string[];
    };
}

/** A research or side project in one or two lines; its title, period, tools and links are its page's. */
export interface SideEntry {
    readonly slug: string;
    readonly lines: readonly Localized[];
}

/**
 * In the headline "{name}" is the name and "{years}" the year of the career counted from CAREER ("4년 차"), so
 * neither goes stale. (The summary under it is the mode's: src/modes.ts summary.)
 */
export interface ResumeData {
    /** One sentence in bold, at most two printed lines. */
    readonly headline: Localized;
    /** Words set in bold in the job and side-project bullets (the summary and the skill chips stay plain). */
    readonly emphasis: readonly string[];
    readonly skills: readonly SkillRow[];
    /** Every work project of CAREER, by its slug or in a merged entry (the build checks); grouped by company and ordered by the mode. */
    readonly projects: readonly ResumeProject[];
    readonly side: readonly SideEntry[];
}

/**
 * 12-09), read only by a private build (INCLUDE_PRIVATE=true) - `npm run pdf:submit`. It is told under its
 * company like any job, where the mode puts it (first).
 */
export interface PrivateJob {
    /** Its title, period and tools (src/profile.ts IEA_PROJECT, with the period its page gives). */
    readonly project: CareerProject;
    /** Two or three lines, as every job. */
    readonly bullets: readonly Localized[];
}
