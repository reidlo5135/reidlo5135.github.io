// Prints the Korean deck to dist/ after `astro build`; PORTFOLIO_LANGS=ko,en opts into both languages:
// Fixed download URLs stay intact: the approved English PDF is frozen in public/. Off CI
// it also keeps a copy in output/portfolio/public/ (the public deck: nothing private, default mode - the submission
// PDFs in output/portfolio/ are npm run pdf:submit's, never written over by a build).
// It serves dist/ with `astro preview` and prints through scripts/portfolio-pdf.mjs.
//
// Without a browser it stops the build on CI and only warns elsewhere, so a local build still works.
import { fileURLToPath } from "node:url";
import { preview } from "astro";
import { PUBLIC_OUTPUT, SpillError, launchBrowser, printPortfolios, writePdfs } from "./portfolio-pdf.mjs";
import { pdfLanguages } from "../src/submission-presets.mjs";

process.env.PORTFOLIO_AS_OF ||= process.env.RESUME_AS_OF || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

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
    // Korean by default. The last approved English PDF is frozen in public/ at its original URL.
    // PORTFOLIO_LANGS=ko,en is the explicit regeneration opt-in.
    const langs = pdfLanguages(process.env.PORTFOLIO_LANGS ?? "ko");
    const printed = await printPortfolios(browser, origin, langs);
    for (const file of await writePdfs(printed, `${ROOT}dist`)) console.log(`[pdf] ${file}`);
    if (!process.env.CI) for (const file of await writePdfs(printed, PUBLIC_OUTPUT)) console.log(`[pdf] ${file}`);
} catch (error) {
    if (error instanceof SpillError) {
        console.error(`[pdf] not printed - the build stops:\n${error.message}`);
        console.error("[pdf] open the deck page (/deck/, /en/deck/) to see the slides, and shorten or split them.");
        process.exitCode = 2;
    } else {
        console.error(`[pdf] ${error instanceof Error ? error.message : String(error)}`);
        process.exitCode = 1;
    }
} finally {
    await browser?.close();
    await server?.stop();
}
