#!/usr/bin/env node
// Checks the PDF deck's slides in a running site, as the print would - for whoever writes a part of it
// (src/data/pdf-deck/<group>.ts) and wants to see only that part:
//
//   node scripts/deck-check.mjs                              every slide, ko and en, from http://localhost:4321
//   node scripts/deck-check.mjs --only res                   a group's slides (and its project cards)
//   node scripts/deck-check.mjs --only res-structure,card-res  slides by id
//   node scripts/deck-check.mjs --lang ko --shots /tmp/shots  also a PNG of each slide checked
//   node scripts/deck-check.mjs --url http://127.0.0.1:4341  another server (the private pages: one started with
//                                                            INCLUDE_PRIVATE=true; a mode: PORTFOLIO_MODE=robotics)
//
// For each slide: its number, id and group; what spills (scripts/portfolio-pdf.mjs findSpills - the print
// refuses those); the size a diagram's words print at (under 13px is unreadable); and how much room is left
// under a slide's blocks. Exit code 2 when a checked slide spills or a diagram is unreadable.
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { PAGES, SLIDE, findSpills, launchBrowser } from "./portfolio-pdf.mjs";

/** A diagram's words smaller than this (px, as printed) cannot be read on paper. */
const SMALLEST_FONT = 13;

const HELP = `deck-check - the PDF deck's slides, checked as the print checks them

  --url <origin>     the running site (default http://localhost:4321)
  --lang <ko|en|all> (default all)
  --only <list>      groups (exec, testing, private, runtime, res, rcs, amr, mn, wavem, side, deck) or slide ids, comma-separated
  --shots <folder>   write a PNG of each slide checked (<lang>-<number>-<id>.png)
  --help`;

const { values } = parseArgs({
    options: {
        url: { type: "string", default: "http://localhost:4321" },
        lang: { type: "string", default: "all" },
        only: { type: "string" },
        shots: { type: "string" },
        help: { type: "boolean", short: "h", default: false },
    },
});
if (values.help) {
    console.log(HELP);
    process.exit(0);
}
const origin = values.url.replace(/\/$/, "");
const langs = values.lang === "all" ? PAGES.map((page) => page.lang) : [values.lang];
const only = values.only?.split(",").map((one) => one.trim()).filter(Boolean);
const shots = values.shots === undefined ? undefined : resolve(process.cwd(), values.shots);
if (shots !== undefined) await mkdir(shots, { recursive: true });

/** Each slide's id, group, kind, its diagrams' printed font sizes and the room left under its blocks (in the browser). */
function describe() {
    return [...document.querySelectorAll("[data-slide]")].map((slide) => {
        const main = slide.querySelector(".cs-main");
        let room;
        if (main !== null) {
            const bottom = main.getBoundingClientRect().bottom;
            let reach = main.getBoundingClientRect().top;
            for (const element of main.querySelectorAll("*")) {
                // A block that grows fills its column by design: what counts is the picture or diagram in it.
                if (element.matches(".cs-cols, .cs-col") || (element.closest(".grow") !== null && !element.matches("img, svg"))) continue;
                if (element.closest("svg") !== null && !element.matches("svg")) continue;
                const rect = element.getBoundingClientRect();
                if (rect.height > 0) reach = Math.max(reach, rect.bottom);
            }
            room = Math.round(bottom - reach);
        }
        return {
            number: Number(slide.dataset.slide),
            id: slide.dataset.slideId ?? "",
            group: slide.dataset.group ?? "",
            classes: slide.className,
            fonts: [...slide.querySelectorAll("figure.mermaid[data-curated]")].map((figure) => Number(figure.dataset.font ?? 0)),
            room,
        };
    });
}

const browser = await launchBrowser();
let failed = false;
try {
    for (const lang of langs) {
        const entry = PAGES.find((page) => page.lang === lang);
        if (entry === undefined) throw new Error(`unknown language "${lang}"`);
        const page = await browser.newPage({ viewport: SLIDE });
        try {
            await page.emulateMedia({ media: "print", reducedMotion: "reduce" });
            const response = await page.goto(`${origin}${entry.path}`, { waitUntil: "networkidle", timeout: 120_000 });
            if (response === null || !response.ok()) throw new Error(`${origin}${entry.path} answered ${response?.status() ?? "nothing"}`);
            await page.waitForFunction(() => ["ready", "failed"].includes(document.documentElement.dataset.deck ?? ""), undefined, { timeout: 120_000 });
            const error = await page.evaluate(() => (document.documentElement.dataset.deck === "failed" ? (document.documentElement.dataset.deckError ?? "unknown") : null));
            if (error !== null) {
                console.log(`${lang}: the deck failed to finish - ${error}`);
                failed = true;
                continue;
            }
            await page.evaluate(async () => {
                await document.fonts.ready;
                await Promise.all(Array.from(document.images, (image) => (image.complete ? null : new Promise((done) => image.addEventListener("load", done, { once: true })))));
            });
            const slides = await page.evaluate(describe);
            const spills = new Map((await page.evaluate(findSpills)).map((spill) => [spill.slide, spill]));
            const chosen = slides.filter((slide) => only === undefined || only.includes(slide.group) || only.includes(slide.id));
            const privateBuild = slides.some((slide) => slide.group === "private");
            console.log(`${lang}: ${slides.length} slides${privateBuild ? " (private build)" : ""}, checking ${chosen.length}`);
            for (const slide of chosen) {
                const spill = spills.get(slide.number);
                const small = slide.fonts.filter((font) => font < SMALLEST_FONT);
                const problems = [
                    ...(spill === undefined ? [] : [`SPILLS ${spill.what} +${spill.down}px down +${spill.across}px across`]),
                    ...(small.length > 0 ? [`DIAGRAM TOO SMALL ${small.map((font) => `${font}px`).join(", ")} (< ${SMALLEST_FONT}px)`] : []),
                ];
                if (problems.length > 0) failed = true;
                const notes = [
                    ...(slide.fonts.length > 0 ? [`diagram words ${slide.fonts.map((font) => `${font}px`).join(", ")}`] : []),
                    ...(slide.room !== undefined ? [`room left ${slide.room}px`] : []),
                ];
                console.log(`  ${String(slide.number).padStart(2, "0")} ${slide.id.padEnd(22)} ${slide.group.padEnd(8)} ${problems.length > 0 ? problems.join("; ") : "ok"}${notes.length > 0 ? ` (${notes.join(", ")})` : ""}`);
                if (shots !== undefined) {
                    const file = join(shots, `${lang}-${String(slide.number).padStart(2, "0")}-${slide.id}.png`);
                    await page.locator(`[data-slide="${slide.number}"]`).screenshot({ path: file });
                }
            }
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
if (shots !== undefined) console.log(`PNGs in ${shots}`);
process.exit(failed ? 2 : 0);
