// Prints the portfolio's A4 print page to a PDF. Shared by the build (scripts/pdf.mjs writes the files
// into dist/) and the dev server (astro.config.mjs makes the PDF when it is asked for), so the sidebar's
// download works in both.
//
// It drives an installed Chrome or Edge through playwright-core (no browser download): the GitHub runner
// has Chrome, a Windows PC has Edge. Set PDF_BROWSER to a browser's executable to use another one.
//
// The PDFs are tagged (headings, lists, links and the page language reach screen readers) with an
// outline, and the 2160px screenshots go in as 1200px JPEGs: on paper they fill a 62mm frame, so the
// full-size images only made the file several megabytes.
import { chromium } from "playwright-core";

/** The languages and the print page each is made from. */
export const PAGES = [
    { lang: "ko", path: "/print/" },
    { lang: "en", path: "/en/print/" },
];

/** The PDF's file name, the same one the sidebar links to (pdfPath in src/i18n.ts). */
export const pdfName = (lang) => `junmo-kang-portfolio-${lang}.pdf`;

// The footer is drawn by the browser outside the page, without the page's web fonts, and the CI runner
// has no Hangul font: so it is in Latin letters in both languages.
const FOOTER = `
<div style="width: 100%; padding: 0 14mm; display: flex; justify-content: space-between;
            font-family: monospace; font-size: 7pt; color: #8a96a3;">
    <span>Junmo Kang · Portfolio</span>
    <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
</div>`;
const SHOT_WIDTH = 1200;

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

/**
 * Prints one language's print page, served at `origin`, to a PDF. Returns the PDF's bytes, and also writes
 * them to `file` when one is given.
 */
export async function printPortfolio(browser, origin, lang, file) {
    const entry = PAGES.find((page) => page.lang === lang);
    if (entry === undefined) throw new Error(`no print page for "${lang}"`);
    const page = await browser.newPage();
    try {
        const sharp = await loadSharp();
        if (sharp !== undefined) {
            await page.route(/\.(webp|png|jpe?g)$/, async (route) => {
                const response = await route.fetch();
                const body = await sharp(await response.body())
                    .resize({ width: SHOT_WIDTH, withoutEnlargement: true })
                    .jpeg({ quality: 82, mozjpeg: true })
                    .toBuffer();
                await route.fulfill({ response, body, headers: { ...response.headers(), "content-type": "image/jpeg" } });
            });
        }
        await page.goto(`${origin}${entry.path}`, { waitUntil: "networkidle" });
        // Every web font and picture in place before printing.
        await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all(
                Array.from(document.images, (image) =>
                    image.complete ? null : new Promise((done) => image.addEventListener("load", done, { once: true })),
                ),
            );
        });
        await page.emulateMedia({ media: "print" });
        return await page.pdf({
            path: file,
            format: "A4",
            printBackground: true,
            preferCSSPageSize: true,
            displayHeaderFooter: true,
            headerTemplate: "<span></span>",
            footerTemplate: FOOTER,
            tagged: true,
            outline: true,
        });
    } finally {
        await page.close();
    }
}
