// Prints the A4 print page of each language to a PDF in dist/, after `astro build`:
// dist/junmo-kang-portfolio-ko.pdf and -en.pdf, the files the sidebar's download button points at.
//
// It serves dist/ with `astro preview` and drives an installed Chrome or Edge through playwright-core
// (no browser download): the GitHub runner has Chrome, a Windows PC has Edge. Set PDF_BROWSER to a
// browser's executable to use another one. Without a browser it stops the build on CI and only warns
// elsewhere, so a local build still works.
//
// The PDFs are tagged (headings, lists, links and the page language reach screen readers) with an
// outline, and the 2160px screenshots go in as 1200px JPEGs: on paper they fill a 62mm frame, so the
// full-size images only made the file several megabytes.
import { fileURLToPath } from "node:url";
import { preview } from "astro";
import { chromium } from "playwright-core";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PORT = 4329;
// The footer is drawn by the browser outside the page, without the page's web fonts, and the CI runner
// has no Hangul font: so it is in Latin letters in both languages.
const FOOTER = "Junmo Kang · Portfolio";
const PAGES = [
    { lang: "ko", path: "/print/" },
    { lang: "en", path: "/en/print/" },
];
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
async function launch() {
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

const footer = (text) => `
<div style="width: 100%; padding: 0 14mm; display: flex; justify-content: space-between;
            font-family: monospace; font-size: 7pt; color: #8a96a3;">
    <span>${text}</span>
    <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
</div>`;

let browser;
let server;
try {
    browser = await launch();
} catch (error) {
    const message = `[pdf] ${error.message}`;
    if (process.env.CI) {
        console.error(message);
        process.exit(1);
    }
    console.warn(`${message}\n[pdf] skipped: the site is built, without the PDFs.`);
    process.exit(0);
}

try {
    server = await preview({ root: ROOT, server: { host: "127.0.0.1", port: PORT }, logLevel: "warn" });
    const page = await browser.newPage();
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
    for (const { lang, path } of PAGES) {
        await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: "networkidle" });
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
        const file = `${ROOT}dist/junmo-kang-portfolio-${lang}.pdf`;
        await page.pdf({
            path: file,
            format: "A4",
            printBackground: true,
            preferCSSPageSize: true,
            displayHeaderFooter: true,
            headerTemplate: "<span></span>",
            footerTemplate: footer(FOOTER),
            tagged: true,
            outline: true,
        });
        console.log(`[pdf] ${file}`);
    }
} finally {
    await browser?.close();
    await server?.stop();
}
