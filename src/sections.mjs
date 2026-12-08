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

/** The labels that make a list one of a page's cards - Korean and English - in the order they are written. */
export const CARD_LABELS = /** @type {const} */ ({
    // 01: the problem, the goal and the constraint, side by side.
    brief: [
        ["문제", "목표", "제약"],
        ["Problem", "Goal", "Constraint"],
    ],
    // 02: one design decision - the question, what else was on the table, why this, what it cost.
    adr: [
        ["결정 질문", "검토 대안", "선택 근거", "감수한 트레이드오프"],
        ["Question", "Alternatives", "Why this", "Trade-off"],
    ],
});

/**
 * The bold label a list item opens on ("**문제:** …" → "문제"), or undefined.
 * @param {any} item
 * @param {import("satteri").HastVisitorContext} ctx
 * @returns {string | undefined}
 */
function itemLabel(item, ctx) {
    /** @type {any} */
    let node = item;
    // A loose list wraps the item's words in a paragraph.
    for (;;) {
        const first = (node.children ?? []).find((/** @type {any} */ child) => child.type === "element" || (child.type === "text" && child.value.trim() !== ""));
        if (first?.type !== "element") return undefined;
        if (first.tagName === "strong") return ctx.textContent(first).trim().replace(/[:：]$/, "").trim();
        if (first.tagName !== "p") return undefined;
        node = first;
    }
}

/**
 * Which card a list is, from its items' labels: every item labelled, the labels in the card's order, the
 * card's first label present ("검토 대안" may be left out when nothing else was on the table).
 * @param {readonly (string | undefined)[]} labels
 * @returns {keyof typeof CARD_LABELS | undefined}
 */
export function cardOf(labels) {
    if (labels.length === 0 || labels.some((label) => label === undefined)) return undefined;
    for (const [card, sets] of /** @type {[keyof typeof CARD_LABELS, readonly (readonly string[])[]][]} */ (Object.entries(CARD_LABELS))) {
        for (const set of sets) {
            const positions = labels.map((label) => set.indexOf(/** @type {string} */ (label)));
            const ordered = positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1]));
            if (ordered && positions[0] === 0 && labels.length >= set.length - 1) return card;
        }
    }
    return undefined;
}

/**
 * Sätteri hast plugin: a list written as a card - "- **문제:** …" (01) or "- **결정 질문:** …" (02) - gets the
 * card's class, so the page and the deck draw it as one; the words stay plain Markdown.
 * @type {import("satteri").HastPluginDefinition}
 */
export const cardLists = {
    name: "card-lists",
    element: {
        filter: ["ul"],
        visit(node, ctx) {
            const items = node.children.filter((/** @type {any} */ child) => child.type === "element" && child.tagName === "li");
            const card = cardOf(items.map((item) => itemLabel(item, ctx)));
            if (card !== undefined) ctx.setProperty(node, "className", [card]);
        },
    },
};
