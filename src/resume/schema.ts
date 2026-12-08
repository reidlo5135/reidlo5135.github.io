// The résumé's own data, apart from the portfolio's: what it says per job track. Companies, dates, project
// titles and their pages come from src/profile.ts (CAREER) by slug, so the résumé and the site can never
// disagree on them. Contact details and education are not here at all: they are private, and
// scripts/resume-pdf.mjs puts them into the page just before printing (.env.resume, or CI secrets).
import type { Localized } from "../profile";

export const TRACKS = ["product", "embedded"] as const;
/** The kind of job a résumé is sent for: the same career, told for that reader. */
export type Track = (typeof TRACKS)[number];

/** One value for both tracks, or one per track. */
export type PerTrack<T> = T | { readonly product: T; readonly embedded: T };

export type SkillArea = "robotics" | "backend" | "frontend" | "ai";

/** One row of the core-skills table. */
export interface SkillRow {
    readonly area: SkillArea;
    readonly label: Localized;
    readonly items: readonly string[];
}

/** What a track changes - and only this: the title, the summary, its three chips, the skills' order and stress. */
export interface TrackConfig {
    readonly title: Localized;
    /** Three or four printed lines. */
    readonly summary: Localized;
    readonly badges: readonly [Localized, Localized, Localized];
    readonly skillOrder: readonly [SkillArea, SkillArea, SkillArea, SkillArea];
    /** Words set in bold in the skills table and the bullets. */
    readonly emphasis: readonly string[];
}

/** A job's lines on the résumé; its company, dates, title and page are its CAREER entry's (by slug). */
export interface ResumeProject {
    readonly slug: string;
    /** Results and problems solved, two or three lines (two for a short withheld job). */
    readonly bullets: PerTrack<readonly Localized[]>;
}

/** A research or side project in one line; its title and GitHub link are its page's. */
export interface SideEntry {
    readonly slug: string;
    readonly line: Localized;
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
        return value[track];
    }
    return value as T;
}
