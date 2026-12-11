#!/usr/bin/env node
// The portfolio deck as PDFs, from the command line - whenever the content changes, without the site:
//
//   npx portfolio-pdf                  builds the site, prints ko into output/portfolio/public/
//                                      (the public deck; the submission PDFs are npm run pdf:submit's)
//   npx portfolio-pdf --lang ko        one language
//   npx portfolio-pdf --out ~/Desktop  another folder (relative to where it is run)
//   npx portfolio-pdf --no-build       prints the dist/ already built
//   npx portfolio-pdf --url http://localhost:4321
//                                      prints from a server already running (astro dev or preview)
//
// The slides are src/components/Deck.astro; scripts/portfolio-pdf.mjs prints them. A slide that does not
// fit stops the print with its number (exit code 2) - nothing is written, for any language.
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { PAGES, PUBLIC_OUTPUT, SpillError, launchBrowser, printPortfolios, writePdfs } from "./portfolio-pdf.mjs";
import { pdfLanguages } from "../src/submission-presets.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const HELP = `portfolio-pdf - the portfolio deck (wide slides in the site's look) as PDFs

  --lang <ko|en|all|ko,en>   the languages to print (default PORTFOLIO_LANGS, else ko)
  --out <folder>       where the PDFs go (default output/portfolio/public/ in this checkout)
  --no-build           print the dist/ already built instead of building first
  --url <origin>       print from a server already running, such as http://localhost:4321
  --help               this text

PDF_BROWSER=<executable> uses that browser instead of the installed Chrome or Edge.`;

let values;
try {
    ({ values } = parseArgs({
        options: {
            lang: { type: "string" },
            out: { type: "string" },
            "no-build": { type: "boolean", default: false },
            url: { type: "string" },
            help: { type: "boolean", short: "h", default: false },
        },
    }));
} catch (error) {
    console.error(`[pdf] ${error instanceof Error ? error.message : String(error)}\n\n${HELP}`);
    process.exit(1);
}

if (values.help) {
    console.log(HELP);
    process.exit(0);
}

const langs = pdfLanguages(values.lang ?? process.env.PORTFOLIO_LANGS ?? "ko");
for (const lang of langs) {
    if (!PAGES.some((page) => page.lang === lang)) {
        console.error(`[pdf] unknown language "${lang}" (ko, en or all)\n\n${HELP}`);
        process.exit(1);
    }
}
// A folder given is taken from where the command runs; the default is the checkout's, wherever it runs.
const out = values.out === undefined ? PUBLIC_OUTPUT : resolve(process.cwd(), values.out);

/** A port nobody is listening on, for the preview server. */
const freePort = () =>
    new Promise((done, fail) => {
        const probe = createServer();
        probe.once("error", fail);
        probe.listen(0, "127.0.0.1", () => {
            const { port } = probe.address();
            probe.close(() => done(port));
        });
    });

// This prints the public deck into dist/: a private build belongs to npm run pdf:submit, which keeps
// it out of dist/. A shell left with the flag set would otherwise leave an unchecked private dist/ behind.
if (process.env.INCLUDE_PRIVATE === "true") {
    console.error("[pdf] INCLUDE_PRIVATE is set: this prints the public deck - unset it, or run npm run pdf:submit");
    process.exit(1);
}

let server;
let browser;
try {
    let origin = values.url?.replace(/\/$/, "");
    if (origin === undefined) {
        // The site from this checkout: built (unless told not to), then served from dist/ on a free port.
        const { build, preview } = await import("astro");
        if (!values["no-build"]) {
            console.log("[pdf] building the site ...");
            await build({ root: ROOT, logLevel: "warn" });
        } else if (!existsSync(resolve(ROOT, "dist", "deck", "index.html"))) {
            throw new Error("--no-build, but there is no built site (dist/deck/) yet - run without --no-build, it builds first");
        }
        server = await preview({ root: ROOT, server: { host: "127.0.0.1", port: await freePort() }, logLevel: "warn" });
        // The port it got: Vite moves on to the next one when the asked one was taken meanwhile.
        origin = `http://127.0.0.1:${server.port}`;
    }
    browser = await launchBrowser();
    // All languages are printed and checked before any file is written (and before the folder is made).
    const printed = await printPortfolios(browser, origin, langs);
    for (const file of await writePdfs(printed, out)) console.log(`[pdf] ${file}`);
} catch (error) {
    if (error instanceof SpillError) {
        console.error(`[pdf] not printed: ${error.message}`);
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
