// Testing, the executive summary's third page (src/data/pdf-deck.ts PAGE_MAP, right after exec-method and
// exec-proof): the four layers as a diagram on a light card, and each layer's projects with their tools and
// numbers. All of it is src/testing.ts, the site's Engineering part's source, so the two never drift.
//
// The private build adds the private work's own tests under the layers: that block lives in the git-ignored
// src/private/deck-testing.ts, so the public repo never holds it; without the file (CI) the page is the public one.
import type { Localized } from "../../profile";
import type { Block, GroupSlides } from "../pdf-deck";
import type { TestingItem, TestingLayer } from "../../testing";
import { TESTING_DIAGRAM, TESTING_LAYERS } from "../../testing";

const privateFiles: Readonly<Record<string, { readonly block: Block }>> = import.meta.glob<{ readonly block: Block }>("../../private/deck-testing.ts", { eager: true });
const privateBlock: Block | undefined = Object.values(privateFiles)[0]?.block;

/** A layer as a list under its name: "project — what and how much" per line. */
const layerBlock = (layer: TestingLayer): Block => ({
    kind: "bullets",
    title: { ko: `${layer.title.ko} · ${layer.stack.ko}`, en: `${layer.title.en} · ${layer.stack.en}` },
    items: layer.items.map((item: TestingItem) => {
        const text: Localized = item.brief ?? item.text;
        return { ko: `${item.project.ko} — ${text.ko}`, en: `${item.project.en} — ${text.en}` };
    }),
});

export const slides: GroupSlides = {
    "exec-testing": {
        layout: "two",
        ratio: "3:2",
        // The site's opening line (TESTING_INTRO) is the title's here, the total with it, so the diagram keeps its room.
        title: { ko: "자동 테스트 2,600+ · 검증 4영역", en: "2,600+ automated tests · 4 verification areas; manual / visual QA and API requests excluded" },
        top: [
            { kind: "lead", text: { ko: "수동 플랫폼 점검·시각 QA·API 요청 수는 자동 테스트 합계에서 제외", en: "manual / visual QA and API requests excluded" } },
            { kind: "mermaid", source: TESTING_DIAGRAM },
        ],
        // The base two layers on the left (the wider column: more lines), the upper two on the right; in the private
        // build its own tests close the right column, the shorter one since the precision lines joined layer ①
        // (12-10), so the diagram keeps a readable size.
        left: TESTING_LAYERS.slice(0, 2).map(layerBlock),
        right: [...TESTING_LAYERS.slice(2).map(layerBlock), ...(privateBlock === undefined ? [] : [{ ...privateBlock, only: "private" } as const])],
    },
};
