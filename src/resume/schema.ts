// The résumé's own data, apart from the portfolio's: what it says per job track. Companies, dates, project
// titles and their pages come from src/profile.ts (CAREER) by slug, so the résumé and the site can never
// disagree on them. Contact details, the photo, education and the other personal sections are not here at all:
// they are private, and scripts/resume-pdf.mjs puts them into the page just before printing (.env.resume, or
// CI secrets).
import type { Localized } from "../profile";

/**
 * "game" is a résumé for one kind of application only (a web platform for games): it is printed by
 * `npm run pdf:game` into output/game/ and never built otherwise (scripts/resume-route.mjs).
 */
export const TRACKS = ["product", "embedded", "game"] as const;
/** The kind of job a résumé is sent for: the same career, told for that reader. */
export type Track = (typeof TRACKS)[number];

/** One value for every track, or one per track - "game" takes product's when it has none of its own. */
export type PerTrack<T> = T | { readonly product: T; readonly embedded: T; readonly game?: T };

export type SkillArea = "robotics" | "backend" | "frontend" | "ai";

/** One group of skill chips. */
export interface SkillRow {
    readonly area: SkillArea;
    readonly label: Localized;
    readonly items: readonly string[];
}

/**
 * What a track changes - and only this: the title, the introduction, the skills' order, the stress and the
 * order of the current company's jobs. In the headline and the summary "{name}" is the name and "{years}" the
 * year of the career counted from CAREER ("4년 차"), so neither goes stale.
 */
export interface TrackConfig {
    readonly title: Localized;
    /** One sentence in bold, at most two printed lines. */
    readonly headline: Localized;
    /** Three or four printed lines of prose, every sentence ending in a full stop. */
    readonly summary: Localized;
    readonly skillOrder: readonly [SkillArea, SkillArea, SkillArea, SkillArea];
    /** Words set in bold in the job and side-project bullets (the summary and the skill chips stay plain). */
    readonly emphasis: readonly string[];
    /** The slugs of the current company's jobs in the order this track tells them; left out, CAREER's order. */
    readonly currentOrder?: readonly string[];
    /** The side projects this track shows, in this order; left out, every one meant for it (SideEntry.tracks). */
    readonly sideSlugs?: readonly string[];
}

/** A job's lines on the résumé; its company, dates, title and page are its CAREER entry's (by slug). */
export interface ResumeProject {
    readonly slug: string;
    /** Results and problems solved, two or three lines (two for a short withheld job). */
    readonly bullets: PerTrack<readonly Localized[]>;
}

/** A research or side project in one or two lines; its title, period, tools and links are its page's. */
export interface SideEntry {
    readonly slug: string;
    readonly lines: readonly Localized[];
    /** The only tracks it is on; left out, product and embedded (game picks its own with sideSlugs). */
    readonly tracks?: readonly Track[];
}

export interface ResumeData {
    readonly tracks: Readonly<Record<Track, TrackConfig>>;
    readonly skills: readonly SkillRow[];
    /** Every work project of CAREER (the build checks), grouped and ordered as CAREER is. */
    readonly projects: readonly ResumeProject[];
    readonly side: readonly SideEntry[];
}

/** The value of a PerTrack for one track. */
export function forTrack<T>(value: PerTrack<T>, track: Track): T {
    if (typeof value === "object" && value !== null && "product" in value && "embedded" in value) {
        const per = value as { readonly product: T; readonly embedded: T; readonly game?: T };
        return per[track] ?? per.product;
    }
    return value as T;
}
