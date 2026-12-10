// Prints the portfolio deck (src/components/Deck.astro - wide 1920 × 1080 slides in the site's look) to a
// PDF, one slide a page. Shared by the command line (scripts/portfolio-pdf-cli.mjs, `npx portfolio-pdf`),
// the build (scripts/pdf.mjs writes the files into dist/) and the dev server (astro.config.mjs makes the
// PDF when it is asked for), so the sidebar's download works in all three. The command line and a local
// build (off CI) put their print in output/portfolio/ (OUTPUT below).
//
// It drives an installed Chrome or Edge through playwright-core (no browser download): the GitHub runner
// has Chrome, a Windows PC has Edge. Set PDF_BROWSER to a browser's executable to use another one.
//
// A slide whose content does not fit is not printed cut: the print stops and names the slides that
// spill, so the deck is fixed rather than shipped with a sentence missing.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

/** The languages and the deck page each is made from. */
export const PAGES = [
    { lang: "ko", path: "/deck/" },
    { lang: "en", path: "/en/deck/" },
];

/**
 * The PDF's file name, kept in dist/ and output/portfolio/ (the site no longer links to it, jmkang 12-09): the
 * default mode's junmo-kang-portfolio-<lang>.pdf, another mode's junmo-kang-portfolio-<mode>-<lang>.pdf
 * (src/modes.ts; npm run pdf:submit).
 */
export const pdfName = (lang, mode = "default") => `junmo-kang-portfolio-${mode === "default" ? "" : `${mode}-`}${lang}.pdf`;

/**
 * Where a print made on this machine is kept: output/portfolio/ in the checkout (git-ignored, beside the
 * résumé's output/resume/). The command line writes here by default and a local build leaves a copy, so
 * the latest PDF is always in one known place. The dev server's download is not kept: it prints from
 * unoptimized dev assets, several times the size of a built print.
 */
export const OUTPUT = fileURLToPath(new URL("../output/portfolio/", import.meta.url));

/**
 * Where a print of the public deck (nothing private) is kept: output/portfolio/public/ - `npm run build` and `npx
 * portfolio-pdf`. Apart from OUTPUT, where the submission PDFs (npm run pdf:submit, with the private pages) live under the
 * same names, so a later build never writes over them (12-10).
 */
export const PUBLIC_OUTPUT = join(OUTPUT, "public");

/** The checkout's folder, with its closing separator (astro.config.mjs hands it to the deck's picture loader). */
export const CHECKOUT = fileURLToPath(new URL("../", import.meta.url));

/** Writes printed PDFs ({ lang, pdf }) of a mode into a folder, made if missing; returns the files written. */
export async function writePdfs(printed, folder = PUBLIC_OUTPUT, mode = "default") {
    await mkdir(folder, { recursive: true });
    const files = [];
    for (const { lang, pdf } of printed) {
        const file = join(folder, pdfName(lang, mode));
        await writeFile(file, pdf);
        files.push(file);
    }
    return files;
}

/** A slide, in CSS pixels (Deck.astro's @page). */
export const SLIDE = { width: 1920, height: 1080 };

/**
 * Screenshots go in at most this wide: a slide shows one at about 1000px, so the full 2160px only made
 * the file large. A picture asked for as `?w=<px>` (a strip's thumbnail, a card) goes in at that width.
 */
const SHOT_WIDTH = 1600;

/** sharp comes with Astro; without it the screenshots simply go in at full size. */
async function loadSharp() {
    try {
        return (await import("sharp")).default;
    } catch {
        console.warn("[pdf] sharp not found: screenshots go in at full size.");
        return undefined;
    }
}

/** The first browser that starts: PDF_BROWSER, then installed Chrome, then Edge. */
export async function launchBrowser() {
    const tries = process.env.PDF_BROWSER
        ? [{ executablePath: process.env.PDF_BROWSER }]
        : [{ channel: "chrome" }, { channel: "msedge" }];
    const errors = [];
    for (const options of tries) {
        try {
            return await chromium.launch({ ...options, headless: true });
        } catch (error) {
            errors.push(`${JSON.stringify(options)}: ${String(error).split("\n")[0]}`);
        }
    }
    throw new Error(`no browser to print with:\n  ${errors.join("\n  ")}`);
}

/** Slides that do not fit, per language: their numbers, and by how many pixels they spill. */
export class SpillError extends Error {
    constructor(entries) {
        super(
            entries
                .map(
                    ({ lang, spills }) =>
                        `${lang}: ${spills.length} slide(s) do not fit - ` +
                        spills.map((spill) => `slide ${spill.slide} (${spill.what}, +${spill.down}px down, +${spill.across}px across)`).join("; "),
                )
                .join("\n"),
        );
        this.entries = entries;
    }
}

/**
 * The slides whose content does not fit: the body's own scroll size; any element that reaches outside
 * the body on any side; and any element that clips its own content (overflow other than visible, with
 * more inside than it shows) - text cut by a box. A screenshot is cropped by its frame on purpose, so
 * what is inside a .thumb is left out.
 */
export function findSpills() {
    const spills = [];
    const nameOf = (element) =>
        `${element.tagName.toLowerCase()}${typeof element.className === "string" && element.className !== "" ? `.${element.className.split(" ")[0]}` : ""}`;
    for (const slide of document.querySelectorAll("[data-slide]")) {
        const body = slide.querySelector("[data-fit]");
        if (body === null) continue;
        const box = body.getBoundingClientRect();
        let down = Math.max(0, body.scrollHeight - body.clientHeight);
        let across = Math.max(0, body.scrollWidth - body.clientWidth);
        let what = down > 0 || across > 0 ? "body" : "";
        const note = (element, d, a) => {
            if (d > down || a > across) what = nameOf(element);
            down = Math.max(down, d);
            across = Math.max(across, a);
        };
        for (const element of body.querySelectorAll("*")) {
            const inThumb = element.closest(".thumb") !== null;
            if (inThumb && !element.classList.contains("thumb")) continue;
            const rect = element.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) continue;
            const outside = Math.round(Math.max(rect.bottom - box.bottom, box.top - rect.top));
            const sideways = Math.round(Math.max(rect.right - box.right, box.left - rect.left));
            if (outside > 1 || sideways > 1) note(element, Math.max(0, outside), Math.max(0, sideways));
            if (inThumb) continue;
            const style = getComputedStyle(element);
            if (style.overflowX !== "visible" || style.overflowY !== "visible") {
                const cutDown = element.scrollHeight - element.clientHeight;
                const cutAcross = element.scrollWidth - element.clientWidth;
                if (cutDown > 1 || cutAcross > 1) note(element, Math.max(0, cutDown), Math.max(0, cutAcross));
            }
        }
        // A curated slide's columns (CuratedSlide.astro .cs-col) shrink to the room their row leaves: what runs
        // past a column's bottom is drawn over the blocks under the columns, still inside the panel (12-09: a
        // private slide's last bullet under its table, not caught above) - and the print lays such a row out taller
        // than the screen does, pushing the blocks under it into the panel's edge (12-10, the MN page's table
        // under its web line). So nothing drawn may pass a column's bottom.
        for (const column of slide.querySelectorAll(".cs-col")) {
            const edge = column.getBoundingClientRect().bottom;
            for (const element of column.querySelectorAll("*")) {
                if (element.closest("svg") !== null && !element.matches("svg")) continue;
                const rect = element.getBoundingClientRect();
                if (rect.width === 0 && rect.height === 0) continue;
                const past = Math.round(rect.bottom - edge);
                if (past > 1) note(element, past, 0);
            }
        }
        if (down > 1 || across > 1) spills.push({ slide: Number(slide.dataset.slide), what, down, across });
    }
    return spills;
}

/**
 * Prints one language's deck, served at `origin`, to a PDF. Returns the PDF's bytes, and also writes them
 * to `file` when one is given. Throws a SpillError, printing nothing, when a slide does not fit.
 */
export async function printPortfolio(browser, origin, lang, file) {
    const entry = PAGES.find((page) => page.lang === lang);
    if (entry === undefined) throw new Error(`no deck page for "${lang}"`);
    const page = await browser.newPage({ viewport: SLIDE });
    try {
        const sharp = await loadSharp();
        if (sharp !== undefined) {
            // Only the site's own screenshots (under /projects/ and /home/): the tool icons are small and
            // transparent, and a JPEG would put them on black. A picture that fails goes in as it is.
            const shots = (url) => url.origin === new URL(origin).origin && /^\/(projects|home)\/.+\.(webp|png|jpe?g)$/.test(url.pathname);
            await page.route(shots, async (route) => {
                try {
                    const response = await route.fetch();
                    if (!response.ok()) return await route.fulfill({ response });
                    const asked = Number(new URL(route.request().url()).searchParams.get("w"));
                    const width = Number.isFinite(asked) && asked > 0 ? Math.min(asked, SHOT_WIDTH) : SHOT_WIDTH;
                    const body = await sharp(await response.body())
                        .resize({ width, withoutEnlargement: true })
                        .jpeg({ quality: 86, mozjpeg: true })
                        .toBuffer();
                    await route.fulfill({ response, body, headers: { ...response.headers(), "content-type": "image/jpeg" } });
                } catch {
                    await route.continue().catch(() => {});
                }
            });
        }
        await page.emulateMedia({ media: "print", reducedMotion: "reduce" });
        const address = `${origin}${entry.path}`;
        let response;
        try {
            response = await page.goto(address, { waitUntil: "networkidle" });
        } catch (error) {
            // Playwright's own text, its first line only (the rest is its call log).
            const reason = String(error instanceof Error ? error.message : error).split("\n")[0].replace(/^page\.goto:\s*/, "");
            throw new Error(`${lang}: cannot open ${address} (${reason}) - is the site served there?`);
        }
        if (response === null || !response.ok()) {
            throw new Error(`${lang}: ${address} answered ${response?.status() ?? "nothing"} - is the site built and served?`);
        }
        const count = await page.locator("[data-slide]").count();
        if (count === 0) throw new Error(`${lang}: ${origin}${entry.path} has no slides - is it the deck page?`);
        // The project pages laid out onto their slides (public/deck-details.js) and the slides numbered again.
        // A deck whose layout failed is not printed: it would lack every project page.
        await page.waitForFunction(() => ["ready", "failed"].includes(document.documentElement.dataset.deck ?? ""), undefined, { timeout: 120_000 });
        const failed = await page.evaluate(() => (document.documentElement.dataset.deck === "failed" ? document.documentElement.dataset.deckError ?? "unknown error" : null));
        if (failed !== null) throw new Error(`${lang}: the project pages could not be laid out onto slides (${failed})`);
        // Every web font and picture in place before measuring and printing.
        await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all(
                Array.from(document.images, (image) =>
                    image.complete ? null : new Promise((done) => image.addEventListener("load", done, { once: true })),
                ),
            );
        });
        const spills = await page.evaluate(findSpills);
        if (spills.length > 0) throw new SpillError([{ lang, spills }]);
        return await page.pdf({
            path: file,
            width: `${SLIDE.width}px`,
            height: `${SLIDE.height}px`,
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: "0", right: "0", bottom: "0", left: "0" },
            tagged: true,
            outline: true,
        });
    } finally {
        await page.close();
    }
}

/**
 * Every language's PDF, or none: all are printed (into memory) and checked first, so a language that
 * spills never leaves the others written beside an older copy of itself. Throws one SpillError naming
 * every language and slide that does not fit.
 */
export async function printPortfolios(browser, origin, langs) {
    const printed = [];
    const spilled = [];
    for (const lang of langs) {
        try {
            printed.push({ lang, pdf: await printPortfolio(browser, origin, lang) });
        } catch (error) {
            if (error instanceof SpillError) spilled.push(...error.entries);
            else throw error;
        }
    }
    if (spilled.length > 0) throw new SpillError(spilled);
    return printed;
}
