// Prints the deck (src/components/Deck.astro) of each language to a PDF in dist/, after `astro build`:
// dist/junmo-kang-portfolio-ko.pdf and -en.pdf, the files the sidebar's download button points at.
// It serves dist/ with `astro preview` and prints through scripts/portfolio-pdf.mjs.
//
// Without a browser it stops the build on CI and only warns elsewhere, so a local build still works.
import { fileURLToPath } from "node:url";
import { preview } from "astro";
import { PAGES, launchBrowser, pdfName, printPortfolio } from "./portfolio-pdf.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PORT = 4329;

let browser;
let server;
try {
    browser = await launchBrowser();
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
    // The port it got: Vite moves on to the next one when PORT is taken.
    const origin = `http://127.0.0.1:${server.port}`;
    for (const { lang } of PAGES) {
        const file = `${ROOT}dist/${pdfName(lang)}`;
        await printPortfolio(browser, origin, lang, file);
        console.log(`[pdf] ${file}`);
    }
} finally {
    await browser?.close();
    await server?.stop();
}
