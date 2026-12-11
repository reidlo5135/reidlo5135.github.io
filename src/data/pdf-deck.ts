// The PDF deck's curated layer (Phase 1-B, jmkang 12-09): the deck is no longer the site's project pages
// poured onto slides, but a fixed list of pages (PAGE_MAP below), each one slide and one PDF page. The
// cover, the contents and the company and project slides are drawn from src/profile.ts as before; every
// other page is a curated slide written for the PDF, in one of the group files under ./pdf-deck/ (one file a
// part of the deck, so each can be written on its own). src/components/Deck.astro draws the pages.
//
// The private work is in the PDF only, and only in a private build: INCLUDE_PRIVATE=true (src/modes.ts) -
// `npm run pdf:submit`. Without it, every page and block marked `only: "private"` is left out before anything
// is drawn, so neither its words nor its pictures reach the deck's HTML (scripts/check-public-build.mjs checks
// dist/). Its pages and their slots are in the git-ignored src/private/deck.ts (PrivateDeck below).
//
// The mode (src/modes.ts, PORTFOLIO_MODE) orders the deck: PAGE_MAP below is written once, in the default
// order, and pageMapFor(mode) moves whole companies and whole projects (a card with its pages) into the mode's
// order; the research & side page's cards follow the mode's side order (their `slug`); a key figure may be one
// mode's only (KpisBlock items' `mode`, round 2 12-10: the default deck's own figure). Nothing else changes.
import type { Career, CareerProject, Localized, Shot } from "../profile";
import { CAREER } from "../profile";
import type { CompanyKey, Mode } from "../modes";
import { COMPANY_NAMES, careerInOrder, overridesOf, projectRank, sideInOrder, sideRank } from "../modes";
import * as amr from "./pdf-deck/amr";
import * as exec from "./pdf-deck/exec";
import * as mn from "./pdf-deck/mn";
import * as rcs from "./pdf-deck/rcs";
import * as res from "./pdf-deck/res";
import * as runtime from "./pdf-deck/runtime";
import * as side from "./pdf-deck/side";
import * as testing from "./pdf-deck/testing";
import * as wavem from "./pdf-deck/wavem";

/**
 * The private group is git-ignored (src/private/deck.ts: nothing of it in the public repo), so a checkout
 * without it - CI - still builds: the file is picked up when it is there, and the public build never draws its
 * pages anyway.
 */
type PrivateDeck = {
    /** The company whose projects its card joins; its pages go right after that company's own slide. */
    readonly company: CompanyKey;
    /** Its pages, in PAGE_MAP's form (group "private", only "private"). */
    readonly pages: readonly Slot[];
    readonly card: CareerProject;
    readonly slides: GroupSlides;
    /**
     * The products page in the private build: its flow swapped for this one, the callout before the diagram, and
     * the diagram itself where it is given (the engineering PC with the private project in it).
     */
    readonly evolution?: { readonly flow: FlowBlock; readonly callout: CalloutBlock; readonly mermaid?: MermaidBlock };
};
const privateFiles: Readonly<Record<string, PrivateDeck>> = import.meta.glob<PrivateDeck>("../private/deck.ts", { eager: true });
const privateDeck: PrivateDeck | undefined = Object.values(privateFiles)[0];

/** A page or block for one build only: the private PDF ("private") or the public deck ("public"). Left out, both. */
export type Only = "private" | "public";

/**
 * A picture: a path under public/ ("/projects/res/route.webp"), or a file under private/ that only the private
 * build may read ({ private: "<folder>/<file>.png" }) - it is inlined into the page as a data: URL and never
 * copied into public/ or dist/.
 */
export type ImageSrc = string | { readonly private: string };

/** A callout's colour: what failed (red), a result (blue), or a plain note (the brand's cyan). */
export type Tone = "fail" | "result" | "note";

interface BlockBase {
    readonly only?: Only;
}

/** One line under the slide's title (or anywhere): what the slide shows, in a noun ending. */
export interface LeadBlock extends BlockBase {
    readonly kind: "lead";
    readonly text: Localized;
}

/** A list, under a small title if it has one. */
export interface BulletsBlock extends BlockBase {
    readonly kind: "bullets";
    readonly title?: Localized;
    readonly items: readonly Localized[];
}

/**
 * Three or four figures in large type, each with what it counts; `sub`, a short line of its scope (how and where it
 * was counted); `mode`, a figure shown in that mode only (the others are in every mode).
 */
export interface KpisBlock extends BlockBase {
    readonly kind: "kpis";
    readonly items: readonly {
        readonly value: string | Localized;
        readonly label: Localized;
        readonly sub?: Localized;
        readonly mode?: Mode;
    }[];
}

/** A small table, never cut: a header and at most seven rows. */
export interface TableBlock extends BlockBase {
    readonly kind: "table";
    readonly title?: Localized;
    readonly header: readonly Localized[];
    readonly rows: readonly (readonly Localized[])[];
}

/**
 * A mermaid diagram, drawn in the light theme by public/deck-details.js and scaled to the room it has (never
 * past 1.6 times its size). Its words are 15px at its own size: `npm run deck:check` reports the size they
 * print at, and calls one under 13px unreadable.
 */
export interface MermaidBlock extends BlockBase {
    readonly kind: "mermaid";
    readonly title?: Localized;
    readonly source: string | Localized;
    readonly caption?: Localized;
}

/** A decision record: the question, why this answer, and the trade-off accepted (the deck's .adr-card). */
export interface AdrBlock extends BlockBase {
    readonly kind: "adr";
    readonly title?: Localized;
    readonly question: Localized;
    readonly why: Localized;
    readonly tradeoff?: Localized;
}

/** A coloured box: what failed (fail), what came of it (result), or a note. */
export interface CalloutBlock extends BlockBase {
    readonly kind: "callout";
    readonly tone: Tone;
    readonly title: Localized;
    readonly body: Localized;
}

/** One callout of a showcase: what to look at; `at` pins its number on the screenshot (percent from top left). */
export interface ShowcaseCallout {
    readonly title: Localized;
    readonly body?: Localized;
    readonly tone?: Tone;
    readonly at?: { readonly x: number; readonly y: number };
}

/** A screen of the product, large (src/components/deck/UiShowcase.astro), with up to three callouts. */
export interface ShowcaseBlock extends BlockBase {
    readonly kind: "showcase";
    readonly src: ImageSrc;
    readonly alt: Localized;
    readonly callouts?: readonly ShowcaseCallout[];
    /** The callouts beside the screenshot (default) or under it. */
    readonly calloutsAt?: "right" | "bottom";
    /**
     * The "Confidential · 채용 심사 전용" badge over the picture, at its top right or bottom right; `{ top }`, at the
     * right that far down the picture (percent), for a screen whose top right holds what a callout points at.
     */
    readonly confidential?: "top" | "bottom" | { readonly top: number };
    readonly caption?: Localized;
}

/** One still of a clip. */
export interface Keyframe {
    readonly src: ImageSrc;
    readonly alt: Localized;
    readonly caption: Localized;
}

/** Three stills of a clip in a row - before, process, result (src/components/deck/KeyframeStrip.astro). */
export interface KeyframesBlock extends BlockBase {
    readonly kind: "keyframes";
    readonly frames: readonly [Keyframe, Keyframe, Keyframe];
    readonly labels?: readonly [Localized, Localized, Localized];
    /** The clip online: a badge under the row links to it. */
    readonly video?: { readonly href: string; readonly label?: Localized };
}

/** A screenshot from public/ with a caption, as large as its room allows. */
export interface ImageBlock extends BlockBase {
    readonly kind: "image";
    readonly src: ImageSrc;
    readonly alt: Localized;
    readonly caption?: Localized;
}

/** The one "웹 상세: reidlo5135.github.io/projects/<slug>" line, linked. */
export interface WebRefBlock extends BlockBase {
    readonly kind: "webRef";
    readonly slug: string;
    readonly label?: Localized;
}

/** A chain of steps left to right, arrows between them; `key` lights a step. */
export interface FlowBlock extends BlockBase {
    readonly kind: "flow";
    readonly steps: readonly { readonly label: Localized; readonly sub?: string | Localized; readonly key?: boolean }[];
}

/** Small cards side by side (two to four a row): a tag, a title, a body. */
export interface CardsBlock extends BlockBase {
    readonly kind: "cards";
    readonly columns?: 2 | 3 | 4;
    readonly items: readonly {
        readonly tag?: Localized;
        readonly title: Localized;
        readonly body?: Localized;
        readonly tone?: Tone;
        /** The research & side project a card tells: on the side page, the cards follow the mode's side order. */
        readonly slug?: string;
    }[];
}

/** The skills matrix: each area of src/profile.ts SKILL_GROUPS on a row, its tools as tiles. */
export interface SkillsBlock extends BlockBase {
    readonly kind: "skills";
}

export type Block =
    | LeadBlock
    | BulletsBlock
    | KpisBlock
    | TableBlock
    | MermaidBlock
    | AdrBlock
    | CalloutBlock
    | ShowcaseBlock
    | KeyframesBlock
    | ImageBlock
    | WebRefBlock
    | FlowBlock
    | CardsBlock
    | SkillsBlock;

interface SlideBase {
    /** The slide's heading (its PDF bookmark too). */
    readonly title: Localized;
    /** The small line over the title; by default the project and "상세 n / m". */
    readonly eyebrow?: Localized;
}

/** Blocks top to bottom, the whole width. */
export interface OneColumnSlide extends SlideBase {
    readonly layout: "one";
    readonly blocks: readonly Block[];
}

/** Optional blocks across the top, two columns, optional blocks across the bottom. */
export interface TwoColumnSlide extends SlideBase {
    readonly layout: "two";
    readonly top?: readonly Block[];
    readonly left: readonly Block[];
    readonly right: readonly Block[];
    readonly bottom?: readonly Block[];
    /** The columns' widths (default 1:1). */
    readonly ratio?: "1:1" | "3:2" | "2:3";
}

/** One screenshot taking the slide (UiShowcase), with an optional lead over it and a line under it. */
export interface ShowcaseSlide extends SlideBase {
    readonly layout: "showcase";
    readonly top?: readonly Block[];
    readonly showcase: ShowcaseBlock;
    readonly bottom?: readonly Block[];
}

export type CuratedSlide = OneColumnSlide | TwoColumnSlide | ShowcaseSlide;

/** A group file's slides, by the slot id of the page they fill (PAGE_MAP). */
export type GroupSlides = Readonly<Record<string, CuratedSlide>>;

/** The parts of the deck, one file each under ./pdf-deck/. */
export type GroupId = "exec" | "testing" | "private" | "runtime" | "res" | "rcs" | "amr" | "mn" | "wavem" | "side";

const GROUPS: Readonly<Record<GroupId, GroupSlides>> = {
    exec: exec.slides,
    testing: testing.slides,
    private: privateDeck?.slides ?? {},
    runtime: runtime.slides,
    res: res.slides,
    rcs: rcs.slides,
    amr: amr.slides,
    mn: mn.slides,
    wavem: wavem.slides,
    side: side.slides,
};

/** The companies (src/modes.ts COMPANY_NAMES: by the English name in src/profile.ts CAREER). */
export type { CompanyKey } from "../modes";

/** Where a curated page sits in the deck: the executive summary, a company's work, or research & side. */
export type Section = "summary" | "side" | CompanyKey;

/** One page of the deck, before it is resolved. */
export type Slot =
    | { readonly kind: "cover" }
    | { readonly kind: "contents" }
    | { readonly kind: "company"; readonly company: CompanyKey }
    /**
     * The project's own card (the dark slide of src/profile.ts's card), as the cover of its pages; `group` owns its
     * pages. `shot`: which of the card's screens leads it in the deck, where its first is the screen a page after
     * it shows (a cover and its page with the same picture).
     */
    | {
          readonly kind: "project";
          readonly company: CompanyKey;
          readonly slug: string;
          readonly group: GroupId;
          readonly only?: Only;
          readonly shot?: string;
          /**
           * Show the card's first fact (src/profile.ts meta[0], "팀 개발 · CAN 매니저 작성") beside its company and
           * period, on the card and on the company's slide: for team work whose points would read as one person's.
           */
          readonly role?: true;
      }
    | {
          readonly kind: "curated";
          /** The key of the slide in its group's file. */
          readonly id: string;
          readonly group: GroupId;
          readonly section: Section;
          /** The project the page belongs to (its card comes before it). */
          readonly project?: string;
          /** Projects that have no card of their own and are told on this page (the contents points here). */
          readonly covers?: readonly string[];
          /**
           * The contents' one row for the projects this page covers (`covers`, two jobs on one page): its title and
           * period, in place of a row each pointing to the same page.
           */
          readonly row?: { readonly title: Localized; readonly period: string };
          readonly only?: Only;
      };

/**
 * The deck, page by page (Gemini's 38-page map, 12-09, with the testing page after the two executive summaries,
 * 12-10: 39, and the private work's sixth page, 12-10: 40), in one order: pageMapFor(mode) gives each mode's.
 * The private build has every page (40, the most a submission deck may have): its six pages (p08-p13, marked
 * only "private") are in the git-ignored src/private/deck.ts and go in right after their company's slide
 * (PrivateDeck.pages); the public build has the rest (34 pages, of at most 35). A page's number is its place
 * among the pages that are kept, in its mode's order - the p-numbers below are the private build's.
 */
const PUBLIC_MAP: readonly Slot[] = [
    /* p01 */ { kind: "cover" },
    /* p02 */ { kind: "contents" },
    /* p03 */ { kind: "curated", id: "exec-method", group: "exec", section: "summary" },
    /* p04 */ { kind: "curated", id: "exec-proof", group: "exec", section: "summary" },
    // How the work is tested, in four layers (jmkang 12-10): src/testing.ts, the site's Engineering part too.
    /* p05 */ { kind: "curated", id: "exec-testing", group: "testing", section: "summary" },
    /* p06 */ { kind: "curated", id: "exec-evolution", group: "exec", section: "summary" },
    /* p07 */ { kind: "company", company: "mxon" },
    // p08-p13: the private pages (src/private/deck.ts), in the private build only.
    /* p14 */ { kind: "project", company: "mxon", slug: "robot-runtime", group: "runtime" },
    /* p15 */ { kind: "curated", id: "runtime-vrr", group: "runtime", section: "mxon", project: "robot-runtime" },
    /* p16 */ { kind: "curated", id: "runtime-prr", group: "runtime", section: "mxon", project: "robot-runtime" },
    /* p17 */ { kind: "curated", id: "runtime-k3s", group: "runtime", section: "mxon", project: "robot-runtime" },
    // RES opens on its main screen, the 2D/3D dashboard (jmkang 12-10): the card keeps the site's first screen, the
    // tour's still; the dashboard page three slides on shows another capture of it (dashboard-dark.webp).
    /* p18 */ { kind: "project", company: "mxon", slug: "res", group: "res" },
    /* p19 */ { kind: "curated", id: "res-structure", group: "res", section: "mxon", project: "res" },
    /* p20 */ { kind: "curated", id: "res-fleet", group: "res", section: "mxon", project: "res" },
    /* p21 */ { kind: "curated", id: "res-dashboard", group: "res", section: "mxon", project: "res" },
    /* p22 */ { kind: "curated", id: "res-teleop", group: "res", section: "mxon", project: "res" },
    /* p23 */ { kind: "curated", id: "res-rendering", group: "res", section: "mxon", project: "res" },
    /* p24 */ { kind: "project", company: "mxon", slug: "ros-rcs", group: "rcs" },
    /* p25 */ { kind: "curated", id: "rcs-structure", group: "rcs", section: "mxon", project: "ros-rcs" },
    /* p26 */ { kind: "project", company: "mxon", slug: "ros-amr-navigation", group: "amr" },
    /* p27 */ { kind: "curated", id: "amr-layers", group: "amr", section: "mxon", project: "ros-amr-navigation" },
    /* p28 */ { kind: "curated", id: "amr-lifecycle", group: "amr", section: "mxon", project: "ros-amr-navigation" },
    // The two jobs on one page: one row in the contents (round 2, 12-10), the résumé's merged title and period
    // (src/resume/data.ts).
    /* p29 */ {
        kind: "curated",
        id: "mn-case",
        group: "mn",
        section: "mn",
        covers: ["mn-transport-analysis", "mn-fms-dispatch"],
        row: {
            title: { ko: "K사 현금·의약품 수송 차량 효율성 분석·AI 배차 FMS 연동", en: "Client K: fleet efficiency analysis and the AI dispatch FMS link" },
            period: "2025.08 – 2026.01",
        },
    },
    /* p30 */ { kind: "curated", id: "mn-pipeline", group: "mn", section: "mn" },
    /* p31 */ { kind: "company", company: "wavem" },
    // Team work (ros-vehicle-control.md: 팀 개발, can_manager 작성): its card says so beside the period.
    /* p32 */ { kind: "project", company: "wavem", slug: "ros-vehicle-control", group: "wavem", role: true },
    /* p33 */ { kind: "curated", id: "golfcart-can", group: "wavem", section: "wavem", project: "ros-vehicle-control" },
    /* p34 */ { kind: "curated", id: "golfcart-control", group: "wavem", section: "wavem", project: "ros-vehicle-control" },
    /* p35 */ { kind: "project", company: "wavem", slug: "wavem-delivery-trial", group: "wavem" },
    /* p36 */ { kind: "curated", id: "delivery-detail", group: "wavem", section: "wavem", project: "wavem-delivery-trial" },
    /* p37 */ { kind: "project", company: "wavem", slug: "ros-gps-slam-conversion", group: "wavem" },
    /* p38 */ { kind: "curated", id: "unmanned-detail", group: "wavem", section: "wavem", project: "ros-gps-slam-conversion", covers: ["wavem-ugv"] },
    /* p39 */ { kind: "project", company: "wavem", slug: "wavem-5g-vehicle", group: "wavem" },
    /* p40 */ { kind: "curated", id: "side-summary", group: "side", section: "side" },
];

/** The deck, page by page: PUBLIC_MAP with the private pages, where this checkout has them, after their company's slide. */
export const PAGE_MAP: readonly Slot[] =
    privateDeck === undefined
        ? PUBLIC_MAP
        : PUBLIC_MAP.flatMap((slot: Slot): readonly Slot[] =>
              slot.kind === "company" && slot.company === privateDeck.company ? [slot, ...privateDeck.pages] : [slot],
          );

/** The company a page is under, if any. */
const companyOfSlot = (slot: Slot): CompanyKey | undefined =>
    slot.kind === "company" || slot.kind === "project"
        ? slot.company
        : slot.kind === "curated" && slot.section !== "summary" && slot.section !== "side"
          ? slot.section
          : undefined;

/**
 * PAGE_MAP in a mode's order (src/modes.ts order): the pages before the first company stay first and the pages
 * after the last stay last; the companies come in the mode's order, each with its own slide first, then its
 * projects in the mode's order - a project is its card and the pages after it, moved whole. A company's page
 * that belongs to no project rides with the project before it (or, first, stands as its own).
 */
export function pageMapFor(mode: Mode): readonly Slot[] {
    interface Unit {
        readonly key: string | undefined;
        readonly slots: Slot[];
    }
    const head: Slot[] = [];
    const tail: Slot[] = [];
    const blocks: Map<CompanyKey, { readonly own: Slot[]; readonly units: Unit[] }> = new Map();
    for (const slot of PAGE_MAP) {
        const company: CompanyKey | undefined = companyOfSlot(slot);
        if (company === undefined) {
            (blocks.size === 0 ? head : tail).push(slot);
            continue;
        }
        if (tail.length > 0) throw new Error(`pdf-deck: a company page after the research & side pages - ${JSON.stringify(slot)}`);
        const block = blocks.get(company) ?? { own: [], units: [] };
        blocks.set(company, block);
        if (slot.kind === "company") {
            block.own.push(slot);
            continue;
        }
        const project: string | undefined = slot.kind === "project" ? slot.slug : slot.kind === "curated" ? slot.project : undefined;
        const last: Unit | undefined = block.units.at(-1);
        if (last !== undefined && (project === undefined || project === last.key)) last.slots.push(slot);
        else block.units.push({ key: project, slots: [slot] });
    }
    const middle: Slot[] = overridesOf(mode).order.companies.flatMap((key: CompanyKey): Slot[] => {
        const block = blocks.get(key);
        if (block === undefined) return [];
        const units: Unit[] = [...block.units].sort((a: Unit, b: Unit): number => projectRank(mode, a.key) - projectRank(mode, b.key));
        return [...block.own, ...units.flatMap((unit: Unit): Slot[] => unit.slots)];
    });
    if (middle.length + head.length + tail.length !== PAGE_MAP.length) throw new Error("pdf-deck: a page was lost putting PAGE_MAP in its mode's order");
    return [...head, ...middle, ...tail];
}

/** A curated page as Deck.astro draws it. */
export interface CuratedPage {
    readonly kind: "curated";
    readonly id: string;
    readonly group: GroupId;
    readonly section: Section;
    readonly career?: Career;
    readonly job?: CareerProject;
    readonly covers: readonly string[];
    /** The contents' one row for the projects it covers (Slot.row). */
    readonly row?: { readonly title: Localized; readonly period: string };
    readonly slide: CuratedSlide;
    /** Its place among the curated pages of its project (or of its company, where it has no project), from 1. */
    readonly part: number;
    readonly parts: number;
    /** A private page (only in the private build): marked data-private, which the public build's check refuses. */
    readonly private: boolean;
}

/** A page of the deck, resolved: with its company, project and slide. */
export type DeckPage =
    | { readonly kind: "cover" }
    | { readonly kind: "contents" }
    | { readonly kind: "company"; readonly key: CompanyKey; readonly career: Career }
    | {
          readonly kind: "project";
          readonly group: GroupId;
          readonly career: Career;
          readonly job: CareerProject;
          readonly private: boolean;
          /** The card's role line (Slot.role), shown beside its company and period. */
          readonly role?: Localized;
      }
    | CuratedPage;

const kept = (only: Only | undefined, privateBuild: boolean): boolean => only === undefined || only === (privateBuild ? "private" : "public");
/** A build's blocks, with the key figures of other modes taken out. */
const keptBlocks = (blocks: readonly Block[] | undefined, privateBuild: boolean, mode: Mode): readonly Block[] =>
    (blocks ?? [])
        .filter((block: Block): boolean => kept(block.only, privateBuild))
        .map((block: Block): Block =>
            block.kind === "kpis" ? { ...block, items: block.items.filter((item): boolean => item.mode === undefined || item.mode === mode) } : block,
        );

/** A slide with the blocks of the other build, and the figures of the other modes, taken out. */
function forBuild(slide: CuratedSlide, privateBuild: boolean, mode: Mode): CuratedSlide {
    switch (slide.layout) {
        case "one":
            return { ...slide, blocks: keptBlocks(slide.blocks, privateBuild, mode) };
        case "two":
            return {
                ...slide,
                top: keptBlocks(slide.top, privateBuild, mode),
                left: keptBlocks(slide.left, privateBuild, mode),
                right: keptBlocks(slide.right, privateBuild, mode),
                bottom: keptBlocks(slide.bottom, privateBuild, mode),
            };
        case "showcase":
            return { ...slide, top: keptBlocks(slide.top, privateBuild, mode), bottom: keptBlocks(slide.bottom, privateBuild, mode) };
    }
}

/**
 * The executive summary's products page in the private build: its flow swapped for the private group's, its
 * callout before the diagram, and the diagram swapped too where the private group gives one. The copy lives in the
 * git-ignored src/private/deck.ts, so the public repo never holds it.
 */
function withPrivate(id: string, slide: CuratedSlide, privateBuild: boolean): CuratedSlide {
    const extra: PrivateDeck["evolution"] = privateDeck?.evolution;
    if (!privateBuild || id !== "exec-evolution" || extra === undefined || slide.layout !== "one") return slide;
    return {
        ...slide,
        blocks: slide.blocks.flatMap((block: Block): readonly Block[] =>
            block.kind === "flow" ? [extra.flow] : block.kind === "mermaid" ? [extra.callout, extra.mermaid ?? block] : [block],
        ),
    };
}

/** deckCareer's answer per build and mode, made once: the deck finds a company's pages by the object itself. */
const careerFor: Map<string, readonly Career[]> = new Map();

/**
 * The companies as the deck has them, in the mode's order: in the private build the private card is among its
 * company's projects (where the mode puts it: first). The same objects on every call (12-10: a second copy of
 * the company left the private build's contents numbering it "00"), as Deck.astro matches a page's company against
 * these by identity.
 */
export function deckCareer(privateBuild: boolean, mode: Mode): readonly Career[] {
    const key: string = `${String(privateBuild)}/${mode}`;
    const made: readonly Career[] | undefined = careerFor.get(key);
    if (made !== undefined) return made;
    const withPrivate: readonly Career[] = CAREER.map((one: Career): Career =>
        privateBuild && privateDeck !== undefined && one.company.en === COMPANY_NAMES[privateDeck.company]
            ? { ...one, projects: [privateDeck.card, ...one.projects] }
            : one,
    );
    const career: readonly Career[] = careerInOrder(mode, withPrivate);
    careerFor.set(key, career);
    return career;
}

/**
 * The research & side page with its cards in the mode's side order: within a row of cards by their `slug`, and
 * the rows by their first card's place; a table's rows by their first cell when it is a project's slug
 * ("ros-slam-mapper"). Rows without slugs, and every other block, stay where they are.
 */
function inSideOrder(slide: CuratedSlide, mode: Mode): CuratedSlide {
    if (slide.layout !== "one") return slide;
    const isSide = (block: Block): block is CardsBlock => block.kind === "cards" && block.items.some((item) => item.slug !== undefined);
    const rows: CardsBlock[] = slide.blocks
        .filter(isSide)
        .map((block: CardsBlock): CardsBlock => ({ ...block, items: sideInOrder(mode, block.items, (item) => item.slug) }));
    const first = (block: CardsBlock): number => Math.min(...block.items.map((item) => sideRank(mode, item.slug)));
    const ordered: CardsBlock[] = [...rows].sort((a: CardsBlock, b: CardsBlock): number => first(a) - first(b));
    let next: number = 0;
    return {
        ...slide,
        blocks: slide.blocks.map((block: Block): Block =>
            isSide(block)
                ? (ordered[next++] as CardsBlock)
                : block.kind === "table"
                  ? { ...block, rows: sideInOrder(mode, block.rows, (row: readonly Localized[]): string | undefined => row[0]?.en) }
                  : block,
        ),
    };
}

/**
 * The deck's pages for one build, checked: every curated page has its slide in its group's file and every
 * slide of a group file has its page; every company and project named exists. A mistake stops the build.
 */
export function deckPages(privateBuild: boolean, mode: Mode): readonly DeckPage[] {
    const career: readonly Career[] = deckCareer(privateBuild, mode);
    const companyOf = (key: CompanyKey): Career => {
        const found: Career | undefined = career.find((one: Career): boolean => one.company.en === COMPANY_NAMES[key]);
        if (found === undefined) throw new Error(`pdf-deck: no company "${COMPANY_NAMES[key]}" in src/profile.ts CAREER`);
        return found;
    };
    const projectOf = (key: CompanyKey, slug: string): CareerProject => {
        const found: CareerProject | undefined = companyOf(key).projects.find((job: CareerProject): boolean => job.slug === slug);
        if (found === undefined) throw new Error(`pdf-deck: no project "${slug}" under ${COMPANY_NAMES[key]}`);
        return found;
    };

    /** The project with the deck's chosen screen first (Slot.shot); a screen it does not have stops the build. */
    const leading = (job: CareerProject, shot: string | undefined): CareerProject => {
        if (shot === undefined) return job;
        const chosen: Shot | undefined = job.shots?.find((one: Shot): boolean => one.src === shot);
        if (chosen === undefined || job.shots === undefined) throw new Error(`pdf-deck: the project "${job.slug ?? ""}" has no screen ${shot}`);
        return { ...job, shots: [chosen, ...job.shots.filter((one: Shot): boolean => one !== chosen)] };
    };

    // Every slide written has a page, every page its slide.
    const slots = PAGE_MAP.filter((slot: Slot): slot is Extract<Slot, { kind: "curated" }> => slot.kind === "curated");
    for (const [group, slides] of Object.entries(GROUPS) as [GroupId, GroupSlides][]) {
        for (const id of Object.keys(slides)) {
            const slot = slots.find((one) => one.id === id);
            if (slot === undefined) throw new Error(`pdf-deck/${group}.ts: the slide "${id}" has no page in PAGE_MAP (src/data/pdf-deck.ts)`);
            if (slot.group !== group) throw new Error(`pdf-deck/${group}.ts: the slide "${id}" belongs to the ${slot.group} group's file`);
        }
    }
    for (const slot of slots) {
        // A page of the other build is never drawn (and without src/private/deck.ts - CI - there is none).
        if (!kept(slot.only, privateBuild)) continue;
        if (GROUPS[slot.group][slot.id] === undefined) throw new Error(`pdf-deck/${slot.group}.ts: no slide "${slot.id}" for its page in PAGE_MAP`);
    }

    const pages: DeckPage[] = [];
    for (const slot of pageMapFor(mode)) {
        switch (slot.kind) {
            case "cover":
            case "contents":
                pages.push({ kind: slot.kind });
                break;
            case "company":
                pages.push({ kind: "company", key: slot.company, career: companyOf(slot.company) });
                break;
            case "project":
                if (kept(slot.only, privateBuild)) {
                    const job: CareerProject = leading(projectOf(slot.company, slot.slug), slot.shot);
                    const role: Localized | undefined = slot.role === true ? job.meta?.[0] : undefined;
                    if (slot.role === true && role === undefined) throw new Error(`pdf-deck: the project "${slot.slug}" has no meta line for its role`);
                    pages.push({ kind: "project", group: slot.group, career: companyOf(slot.company), job, private: slot.only === "private", role });
                }
                break;
            case "curated": {
                if (!kept(slot.only, privateBuild)) break;
                const company: CompanyKey | undefined = slot.section === "summary" || slot.section === "side" ? undefined : slot.section;
                const written: CuratedSlide = GROUPS[slot.group][slot.id] as CuratedSlide;
                const slide: CuratedSlide = slot.section === "side" ? inSideOrder(written, mode) : written;
                pages.push({
                    kind: "curated",
                    id: slot.id,
                    group: slot.group,
                    section: slot.section,
                    career: company === undefined ? undefined : companyOf(company),
                    job: company === undefined || slot.project === undefined ? undefined : projectOf(company, slot.project),
                    covers: [...(slot.project === undefined ? [] : [slot.project]), ...(slot.covers ?? [])],
                    row: slot.row,
                    slide: withPrivate(slot.id, forBuild(slide, privateBuild, mode), privateBuild),
                    part: 0,
                    parts: 0,
                    private: slot.only === "private",
                });
                break;
            }
        }
    }

    // Each curated page's place among its project's pages (or its section's, where it has no project).
    const runOf = (page: CuratedPage): string => page.job?.slug ?? page.section;
    const curated: CuratedPage[] = pages.filter((page: DeckPage): page is CuratedPage => page.kind === "curated");
    return pages.map((page: DeckPage): DeckPage => {
        if (page.kind !== "curated") return page;
        const run: CuratedPage[] = curated.filter((one: CuratedPage): boolean => runOf(one) === runOf(page));
        return { ...page, part: run.indexOf(page) + 1, parts: run.length };
    });
}

/** Every picture a slide shows, to be measured (and, for a private one, inlined) before it is drawn. */
export function imagesOf(slide: CuratedSlide): readonly ImageSrc[] {
    const blocks: readonly Block[] =
        slide.layout === "one"
            ? slide.blocks
            : slide.layout === "two"
              ? [...(slide.top ?? []), ...slide.left, ...slide.right, ...(slide.bottom ?? [])]
              : [...(slide.top ?? []), slide.showcase, ...(slide.bottom ?? [])];
    return blocks.flatMap((block: Block): readonly ImageSrc[] => {
        switch (block.kind) {
            case "showcase":
            case "image":
                return [block.src];
            case "keyframes":
                return block.frames.map((frame: Keyframe): ImageSrc => frame.src);
            default:
                return [];
        }
    });
}

/** A picture's key in the measured pictures (Deck.astro's assets): its path, or "private:<path>". */
export const imageKey = (src: ImageSrc): string => (typeof src === "string" ? src : `private:${src.private}`);
