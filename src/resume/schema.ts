// The résumé's own data, apart from the portfolio's. Companies, dates, project titles and their pages come from
// src/profile.ts (CAREER) by slug, so the résumé and the site can never disagree on them. Contact details, the
// photo, education and the other personal sections are not here at all: they are private, and
// scripts/resume-pdf.mjs puts them into the page just before printing (.env.resume, or CI secrets).
//
// Four things are not here but the mode's (src/modes.ts, PORTFOLIO_MODE): the title, the summary (its first line
// is the résumé's headline), the skill areas' order and names (and the chips set first and in bold), and the order
// of the companies, the jobs and the side projects. One more thing is per mode here, as the résumé's own data
// (src/modes.ts keeps to its four fields): the page-1 figures (kpis).
import type { CareerProject, Localized } from "../profile";
import type { CompanyKey, Mode, SkillArea } from "../modes";

export type { SkillArea } from "../modes";

/** One group of skill chips; its name and place are the mode's (src/modes.ts skills.titles, skills.order). */
export interface SkillRow {
    readonly area: SkillArea;
    readonly items: readonly string[];
}

/**
 * A job's line: what came of it, in bold, then how ("<lead>: <how>" in the text a recruiting system reads).
 * Both noun-ended (개조식 명사형), neither with a colon of its own.
 */
export interface Bullet {
    readonly lead: Localized;
    readonly how: Localized;
}

/** One figure of the page-1 strip: the number, big, and one short line saying what it counts. */
export interface Kpi {
    readonly value: Localized;
    readonly scope: Localized;
}

/** A job's lines on the résumé; its company, dates, title and page are its CAREER entry's (by slug). */
export interface ResumeProject {
    readonly slug: string;
    /** Results and problems solved, two or three lines, the result first. */
    readonly bullets: readonly Bullet[];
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
 * The headline is the mode's summary's first line (src/modes.ts summary; jmkang 12-10: no headline of the
 * résumé's own), so it is not here.
 */
export interface ResumeData {
    /** The page-1 strip, four figures per mode, each traced to the evaluation audit or the site's own pages. */
    readonly kpis: Readonly<Record<Mode, readonly [Kpi, Kpi, Kpi, Kpi]>>;
    readonly skills: readonly SkillRow[];
    /** Every work project of CAREER, by its slug or in a merged entry (the build checks); grouped by company and ordered by the mode. */
    readonly projects: readonly ResumeProject[];
    readonly side: readonly SideEntry[];
}

/**
 * The résumé's private job: in src/private/resume.ts, git-ignored (it stays out of the public repo, jmkang
 * 12-09), read only by a private build (INCLUDE_PRIVATE=true) - `npm run pdf:submit`. It is told under its
 * company like any job, where the mode puts it (first).
 */
export interface PrivateJob {
    /** The company it is told under. */
    readonly company: CompanyKey;
    /** Its title, period and tools (the private card, src/private/work.ts, with the period its page gives). */
    readonly project: CareerProject;
    /** Two or three lines, as every job, the result first. */
    readonly bullets: readonly Bullet[];
}
