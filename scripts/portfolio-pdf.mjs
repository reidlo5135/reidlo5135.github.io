// Prints the portfolio deck (src/components/Deck.astro - wide 1920 × 1080 slides in the site's look) to a
// PDF, one slide a page. Shared by the command line (scripts/portfolio-pdf-cli.mjs, `npx portfolio-pdf`),
// the build (scripts/pdf.mjs writes the files into dist/) and the dev server (astro.config.mjs makes the
// PDF when it is asked for), so the sidebar's download works in all three.
//
// It drives an installed Chrome or Edge through playwright-core (no browser download): the GitHub runner
// has Chrome, a Windows PC has Edge. Set PDF_BROWSER to a browser's executable to use another one.
//
// A slide whose content does not fit is not printed cut: the print stops and names the slides that
// spill, so the deck is fixed rather than shipped with a sentence missing.
import { chromium } from "playwright-core";

/** The languages and the deck page each is made from. */
export const PAGES = [
    { lang: "ko", path: "/deck/" },
    { lang: "en", path: "/en/deck/" },
];

/** The PDF's file name, the same one the sidebar links to (pdfPath in src/i18n.ts). */
export const pdfName = (lang) => `junmo-kang-portfolio-${lang}.pdf`;

/** A slide, in CSS pixels (Deck.astro's @page). */
export const SLIDE = { width: 1920, height: 1080 };

/** Screenshots go in at this width: a slide shows one at about 1000px, so the full 2160px only made the file large. */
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

/** A slide that does not fit: its number, and by how many pixels down and across it spills. */
export class SpillError extends Error {
    constructor(lang, spills) {
        super(
            `${lang}: ${spills.length} slide(s) do not fit - ` +
                spills.map((spill) => `slide ${spill.slide} (${spill.what}, +${spill.down}px down, +${spill.across}px across)`).join("; "),
        );
        this.spills = spills;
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
                    const body = await sharp(await response.body())
                        .resize({ width: SHOT_WIDTH, withoutEnlargement: true })
                        .jpeg({ quality: 86, mozjpeg: true })
                        .toBuffer();
                    await route.fulfill({ response, body, headers: { ...response.headers(), "content-type": "image/jpeg" } });
                } catch {
                    await route.continue().catch(() => {});
                }
            });
        }
        await page.emulateMedia({ media: "print", reducedMotion: "reduce" });
        const response = await page.goto(`${origin}${entry.path}`, { waitUntil: "networkidle" });
        if (response === null || !response.ok()) {
            throw new Error(`${lang}: ${origin}${entry.path} answered ${response?.status() ?? "nothing"} - is the site built and served?`);
        }
        const count = await page.locator("[data-slide]").count();
        if (count === 0) throw new Error(`${lang}: ${origin}${entry.path} has no slides - is it the deck page?`);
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
        if (spills.length > 0) throw new SpillError(lang, spills);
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
