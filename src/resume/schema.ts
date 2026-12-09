// The résumé's own data, apart from the portfolio's. Companies, dates, project titles and their pages come from
// src/profile.ts (CAREER) by slug, so the résumé and the site can never disagree on them. Contact details, the
// photo, education and the other personal sections are not here at all: they are private, and
// scripts/resume-pdf.mjs puts them into the page just before printing (.env.resume, or CI secrets).
import type { Localized } from "../profile";

export type SkillArea = "robotics" | "backend" | "frontend" | "ai";

/** One group of skill chips. */
export interface SkillRow {
    readonly area: SkillArea;
    readonly label: Localized;
    readonly items: readonly string[];
}

/** A job's lines on the résumé; its company, dates, title and page are its CAREER entry's (by slug). */
export interface ResumeProject {
    readonly slug: string;
    /** Results and problems solved, two or three lines. */
    readonly bullets: readonly Localized[];
}

/** A research or side project in one or two lines; its title, period, tools and links are its page's. */
export interface SideEntry {
    readonly slug: string;
    readonly lines: readonly Localized[];
}

/**
 * In the headline and the summary "{name}" is the name and "{years}" the year of the career counted from CAREER
 * ("4년 차"), so neither goes stale.
 */
export interface ResumeData {
    readonly title: Localized;
    /** One sentence in bold, at most two printed lines. */
    readonly headline: Localized;
    /** Three or four printed lines of prose, every sentence ending in a full stop. */
    readonly summary: Localized;
    readonly skillOrder: readonly [SkillArea, SkillArea, SkillArea, SkillArea];
    /** Words set in bold in the job and side-project bullets (the summary and the skill chips stay plain). */
    readonly emphasis: readonly string[];
    readonly skills: readonly SkillRow[];
    /** Every work project of CAREER (the build checks), grouped and ordered as CAREER is. */
    readonly projects: readonly ResumeProject[];
    readonly side: readonly SideEntry[];
}
