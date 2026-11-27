import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// One Markdown file per project and language: src/content/projects/<lang>/<slug>.md
const projects = defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
    schema: z.object({
        title: z.string(),
        summary: z.string(),
        period: z.string(),
        role: z.string(),
        kind: z.enum(["personal", "work"]),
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
    }),
});

export const collections = { projects };
