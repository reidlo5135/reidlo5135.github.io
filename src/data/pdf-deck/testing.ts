// Testing, the executive summary's third page (src/data/pdf-deck.ts PAGE_MAP, right after exec-method and
// exec-proof): the four layers as a diagram on a light card, and each layer's projects with their tools and
// numbers. All of it is src/testing.ts, the site's Engineering part's source, so the two never drift.
//
import type { Block, GroupSlides } from "../pdf-deck";
import type { TestingItem, TestingLayer } from "../../testing";
import { TESTING_DIAGRAM, TESTING_INTRO, TESTING_LAYERS } from "../../testing";

const ieaBlock: Block | undefined = Object.values(privateFiles)[0]?.block;

/** A layer as a list under its name: "project — what and how much" per line. */
const layerBlock = (layer: TestingLayer): Block => ({
    kind: "bullets",
    title: { ko: `${layer.title.ko} · ${layer.stack.ko}`, en: `${layer.title.en} · ${layer.stack.en}` },
    items: layer.items.map((item: TestingItem) => ({
        ko: `${item.project.ko} — ${item.text.ko}`,
        en: `${item.project.en} — ${item.text.en}`,
    })),
});

export const slides: GroupSlides = {
    "exec-testing": {
        layout: "two",
        ratio: "3:2",
        title: { ko: "4개 층 테스트 — 로우레벨 C++부터 멀티플랫폼 UI까지", en: "Testing in four layers — from low-level C++ to multi-platform UI" },
        top: [
            { kind: "lead", text: TESTING_INTRO },
            { kind: "mermaid", source: TESTING_DIAGRAM },
        ],
        right: TESTING_LAYERS.slice(2).map(layerBlock),
    },
};
