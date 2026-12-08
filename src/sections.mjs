// @ts-check
/**
 * A project page's numbered sections written in its Markdown - "## 01 …" to "## 03 …", Korean or English -
 * and the anchor each keeps whatever its words. 04 (#troubleshooting) and 05 (#ai) are drawn from data
 * (CaseSection, AiSection), never written. Shared by the Markdown processor (astro.config.mjs) and the
 * pages' checks (src/projects.ts), so the two cannot drift.
 */
export const SECTION_IDS = /** @type {const} */ ({ "01": "intent", "02": "design", "03": "build" });

/** The anchors of the drawn sections 04 and 05: no heading may take them. */
export const DRAWN_IDS = /** @type {const} */ (["troubleshooting", "ai"]);

/**
 * "01 기획 의도" → "01"; undefined for any other heading.
 * @param {string} text
 * @returns {keyof typeof SECTION_IDS | undefined}
 */
export function sectionNumber(text) {
    const number = /^(0[1-3])\s/.exec(text.trim())?.[1];
    return /** @type {keyof typeof SECTION_IDS | undefined} */ (number);
}

/**
 * Sätteri hast plugin: a numbered `##` gets its fixed id. It runs before Astro's own heading ids, which keep
 * an id already there and still list the heading, so the sidebar's "이 문서의 목차" links to it.
 * @type {import("satteri").HastPluginDefinition}
 */
export const sectionIds = {
    name: "section-ids",
    element: {
        filter: ["h2"],
        visit(node, ctx) {
            const number = sectionNumber(ctx.textContent(node));
            if (number !== undefined && typeof node.properties?.id !== "string") ctx.setProperty(node, "id", SECTION_IDS[number]);
        },
    },
};
