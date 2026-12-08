import type { MarkdownHeading } from "astro";
import type { CollectionEntry } from "astro:content";
import { getCollection } from "astro:content";

import type { Lang } from "./i18n";
import { projectPath } from "./i18n";
import { WORK_SLUGS } from "./profile";
import { DRAWN_IDS, SECTION_IDS, sectionNumber } from "./sections.mjs";

type Project = CollectionEntry<"projects">;

/** The entry's file name: "ko/res" → "res". */
export function slugOf(project: Project): string {
    return project.id.split("/").slice(1).join("/");
}

/** Every published page of one language, sub-pages included, in their order. */
export async function pagesIn(lang: Lang): Promise<Project[]> {
    const all: Project[] = await getCollection(
        "projects",
        (project: Project) => project.id.startsWith(`${lang}/`) && !project.data.draft,
    );
    return all.sort((a: Project, b: Project) => a.data.order - b.data.order);
}

/** One language's projects for the home grid: sub-pages stay under their parent. */
export async function projectsIn(lang: Lang): Promise<Project[]> {
    return (await pagesIn(lang)).filter((project: Project) => project.data.parent === undefined);
}

/** A project and its sub-pages, the project first: the tabs on each of their pages. */
export async function familyOf(project: Project, lang: Lang): Promise<Project[]> {
    const root: string = project.data.parent ?? slugOf(project);
    const pages: Project[] = await pagesIn(lang);
    return [
        ...pages.filter((page: Project) => slugOf(page) === root),
        ...pages.filter((page: Project) => page.data.parent === root),
    ];
}

/** One language's research & side projects: the home grid less the projects a work project owns. */
export async function sideProjectsIn(lang: Lang): Promise<Project[]> {
    return (await projectsIn(lang)).filter((project: Project) => !WORK_SLUGS.has(slugOf(project)));
}

/** Where a work project's page is: in this language when it has one, otherwise the Korean page. */
export interface WorkPage {
    readonly href: string;
    /** The page is in Korean although the site is not. */
    readonly korean: boolean;
}

/** Finds the page of each slug for one language, falling back to Korean. */
export async function workPagesIn(lang: Lang): Promise<(slug: string | undefined) => WorkPage | undefined> {
    const here: Set<string> = new Set((await pagesIn(lang)).map(slugOf));
    const korean: Set<string> = new Set((await pagesIn("ko")).map(slugOf));
    return (slug: string | undefined): WorkPage | undefined => {
        if (slug === undefined) return undefined;
        if (here.has(slug)) return { href: projectPath(lang, slug), korean: false };
        if (korean.has(slug)) return { href: projectPath("ko", slug), korean: lang !== "ko" };
        return undefined;
    };
}

/**
 * Stops the build on what would break a link or a page's order: two headings with one id, a heading taking
 * a drawn section's id, a written "## 04"/"## 05" (they are drawn from data), numbered sections out of
 * order, or a numbered section without its fixed id (a stale content cache).
 */
export function checkSections(id: string, headings: readonly MarkdownHeading[]): void {
    const taken: Set<string> = new Set(DRAWN_IDS);
    let last: number = 0;
    for (const heading of headings) {
        if (taken.has(heading.slug)) throw new Error(`${id}: the heading "${heading.text}" takes #${heading.slug}, which is taken - rename it`);
        taken.add(heading.slug);
        if (heading.depth !== 2) continue;
        if (/^0[45]\s/.test(heading.text)) {
            throw new Error(`${id}: "${heading.text}" - sections 04 and 05 are drawn from data (src/profile.ts, the page's ai), not written`);
        }
        const number = sectionNumber(heading.text);
        if (number === undefined) continue;
        if (heading.slug !== SECTION_IDS[number]) {
            throw new Error(`${id}: "${heading.text}" has the id "${heading.slug}", not "${SECTION_IDS[number]}" - run \`astro sync --force\``);
        }
        if (Number(number) <= last) throw new Error(`${id}: the numbered sections are out of order at "${heading.text}"`);
        last = Number(number);
    }
}

/** A page laid out in 01-05 ("## 01 기획 의도" …): its drawn sections 04 and 05 carry their numbers too. */
export function isNumbered(headings: readonly MarkdownHeading[]): boolean {
    return headings.some((heading: MarkdownHeading): boolean => heading.depth === 2 && sectionNumber(heading.text) !== undefined);
}

/** A drawn section's title: "04 문제 해결" on a numbered page, "문제 해결" on one not yet laid out in 01-05. */
export function sectionTitle(number: "04" | "05", title: string, numbered: boolean): string {
    return numbered ? `${number} ${title}` : title;
}
