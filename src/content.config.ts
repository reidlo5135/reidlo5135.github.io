import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** A path under public/: the site and the deck both load it from the site's root. */
const asset = z.string().startsWith("/");

/** A figure that sizes the project in its page's header (00): "676" over "커밋". */
const kpi = z.strictObject({ value: z.string().min(1), label: z.string().min(1), note: z.string().optional() });

/**
 * The one picture at the top of a project's own page: a clip, or a product screen (its dark version, the
 * site being dark, its light one a click away). `caption` keeps the words of the body's figure it replaces.
 */
const hero = z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("video"), src: asset, poster: asset, alt: z.string().min(1), caption: z.string().optional() }),
    z.strictObject({ kind: z.literal("image"), src: asset, light: asset.optional(), alt: z.string().min(1), caption: z.string().optional() }),
    /** The project's data flow (src/profile.ts) on a blueprint (ArchDiagram). */
    z.strictObject({ kind: z.literal("diagram") }),
]);

/** How AI took part, Lv.0-3 (plan): its badge and section 05 show only once jmkang has confirmed it. */
const ai = z.discriminatedUnion("level", [
    z.strictObject({
        level: z.literal(3),
        confirmed: z.boolean(),
        roles: z.array(z.strictObject({ who: z.string(), does: z.string() })).min(1),
        boundary: z.strictObject({ human: z.array(z.string()).min(1), ai: z.array(z.string()).min(1) }),
        overruled: z.string(),
    }),
    z.strictObject({ level: z.literal([1, 2]), confirmed: z.boolean(), scope: z.string(), verify: z.string() }),
    z.strictObject({ level: z.literal(0), confirmed: z.boolean(), reason: z.enum(["client-security", "offline-vehicle"]), workflow: z.array(z.string()).length(3) }),
]);

/** Fields about the whole project: set on its own page, read by its tabs too. */
const ROOT_ONLY = ["tagline", "contribution", "kpis", "hero", "ai", "core", "repo"] as const;

// One Markdown file per project and language: src/content/projects/<lang>/<slug>.md
const projects = defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
    schema: z.object({
        title: z.string(),
        summary: z.string(),
        period: z.string(),
        role: z.string(),
        kind: z.enum(["personal", "team", "work"]),
        stack: z.array(z.string()),
        order: z.number(),
        links: z.array(z.object({ label: z.string(), href: z.url() })).default([]),
        draft: z.boolean().default(false),
        /** A sub-page of another project (its slug): left off the home grid, shown as a tab on the parent. */
        parent: z.string().optional(),
        /** The tab label when the project has sub-pages. */
        tab: z.string().optional(),
        /** What a root project is, for the counts on the home page. Sub-pages leave it out. */
        category: z.enum(["application", "ros-package"]).optional(),
        /** The card's thumbnail on the home page (a path under public/); without it the card draws one. */
        cover: z.string().optional(),
        // The header (00, plan step 2). All optional: the English pages and the pages not yet moved build as they are.
        /** What the project is, in a line, over its summary. */
        tagline: z.string().min(1).max(80).optional(),
        /** My share of the work, beside role and period. */
        contribution: z.string().min(1).optional(),
        kpis: z.array(kpi).min(1).max(4).optional(),
        hero: hero.optional(),
        ai: ai.optional(),
        /** The research & side card's tools, picked from `stack` (at most five); without it the card takes `stack`. */
        core: z.array(z.string()).min(1).max(5).optional(),
        /** The public repository, apart from the other links: on every tab of the project. */
        repo: z.strictObject({ href: z.url(), label: z.string().min(1) }).optional(),
    }).superRefine((data, ctx): void => {
        if (data.parent !== undefined) {
            for (const key of ROOT_ONLY) {
                if (data[key] !== undefined) ctx.addIssue({ code: "custom", path: [key], message: `${key} is about the whole project: set it on "${data.parent}", not on a tab` });
            }
        }
        for (const item of data.core ?? []) {
            if (!data.stack.includes(item)) ctx.addIssue({ code: "custom", path: ["core"], message: `"${item}" is not in stack - core picks from it` });
        }
    }),
});

export const collections = { projects };
