import type { CollectionEntry } from "astro:content";
import { getCollection } from "astro:content";

import type { Lang } from "./i18n";
import { projectPath } from "./i18n";
import { WORK_SLUGS } from "./profile";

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
