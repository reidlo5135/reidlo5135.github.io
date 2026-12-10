#!/usr/bin/env node
// The portfolio PDF for submission: with the private material (src/private/), in one mode - never part of the
// public site (jmkang 12-09: the private work is in the PDF only; 12-10: two modes, src/modes.ts):
//
//   npm run pdf:private                                 default mode, ko and en (npm run pdf:submit runs both modes)
//   node scripts/portfolio-pdf-private.mjs --mode robotics --lang ko
//
// It builds the site with INCLUDE_PRIVATE=true and PORTFOLIO_MODE=<mode> into output/portfolio/.site-<mode> (the
// only kind of build whose deck has the private pages, their screens read from private/ and inlined -
// src/data/pdf-deck-assets.mjs), serves it, prints each language through scripts/portfolio-pdf.mjs (a slide
// that spills stops it, nothing is written) and checks each PDF: no Type 3 font. It writes
// output/portfolio/junmo-kang-portfolio-<lang>.pdf (default) or junmo-kang-portfolio-<mode>-<lang>.pdf and
// reports the page count. The temporary build is removed at the end, so the private pages only ever reach these
// PDFs. The plain `npm run build` stays the public site: dist/ and its PDFs, default mode, nothing private.
import { mkdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { OUTPUT, PAGES, SpillError, launchBrowser, printPortfolios, writePdfs } from "./portfolio-pdf.mjs";
import { requirePrivateFiles } from "./private-files.mjs";

process.env.PORTFOLIO_AS_OF ||= process.env.RESUME_AS_OF || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** The modes of src/modes.ts (MODES). */
const MODES = ["default", "robotics"];

const HELP = `portfolio-pdf-private - the submission portfolio PDF (with the private pages), one mode, into output/portfolio/

  --mode <default|robotics>   (default: PORTFOLIO_MODE, else default)
  --lang <ko|en|all>          (default all)
  --help`;

let values;
try {
    ({ values } = parseArgs({
        options: {
            mode: { type: "string", default: process.env.PORTFOLIO_MODE || "default" },
            lang: { type: "string", default: "all" },
            help: { type: "boolean", short: "h", default: false },
        },
    }));
} catch (error) {
    console.error(`[pdf:private] ${error instanceof Error ? error.message : String(error)}\n\n${HELP}`);
    process.exit(1);
}
if (values.help) {
    console.log(HELP);
    process.exit(0);
}
const mode = values.mode;
if (!MODES.includes(mode)) {
    console.error(`[pdf:private] unknown mode "${mode}" (${MODES.join(" or ")})\n\n${HELP}`);
    process.exit(1);
}
const langs = values.lang === "all" ? PAGES.map((page) => page.lang) : [values.lang];
if (!langs.every((lang) => PAGES.some((page) => page.lang === lang))) {
    console.error(`[pdf:private] unknown language "${values.lang}" (ko, en or all)\n\n${HELP}`);
    process.exit(1);
}
const SITE = join(OUTPUT, `.site-${mode}`);
// Without the private files the build would be the public deck under a submission file name: stop instead.
requirePrivateFiles(ROOT, "pdf:private");

/** Pages and Type 3 fonts in a PDF from Chromium (it writes no object streams, so its dictionaries are plain text). */
function inspect(pdf) {
    const text = pdf.toString("latin1");
    return {
        pages: (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length,
        type3: (text.match(/\/Subtype\s*\/Type3/g) ?? []).length,
    };
}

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

let server;
let browser;
try {
    browser = await launchBrowser();
    // The private build in this mode: src/modes.ts reads both (INCLUDE_PRIVATE, PORTFOLIO_MODE).
    process.env.INCLUDE_PRIVATE = "true";
    process.env.PORTFOLIO_MODE = mode;
    const { build, preview } = await import("astro");
    await rm(SITE, { recursive: true, force: true });
    await mkdir(OUTPUT, { recursive: true });
    console.log(`[pdf:private] building the site with the private pages, ${mode} mode ...`);
    await build({ root: ROOT, outDir: SITE, logLevel: "warn" });
    server = await preview({ root: ROOT, outDir: SITE, server: { host: "127.0.0.1", port: await freePort() }, logLevel: "warn" });
    const origin = `http://127.0.0.1:${server.port}`;
    const printed = await printPortfolios(browser, origin, langs);
    const failures = [];
    for (const { lang, pdf } of printed) {
        const { type3 } = inspect(pdf);
        if (type3 > 0) failures.push(`${lang}: ${type3} Type 3 font(s) - a glyph fell back to a font that prints as pictures`);
    }
    if (failures.length > 0) throw new Error(`not written:\n${failures.join("\n")}`);
    const files = await writePdfs(printed, OUTPUT, mode);
    for (const [index, file] of files.entries()) {
        console.log(`[pdf:private] ${file} (${inspect(printed[index].pdf).pages} pages)`);
    }
} catch (error) {
    if (error instanceof SpillError) {
        console.error(`[pdf:private] not printed (${mode}): ${error.message}`);
        console.error(
            `[pdf:private] INCLUDE_PRIVATE=true PORTFOLIO_MODE=${mode} npx astro dev --port 4340 --ignore-lock, then /deck/ (node scripts/deck-check.mjs --url http://localhost:4340).`,
        );
        process.exitCode = 2;
    } else {
        console.error(`[pdf:private] ${error instanceof Error ? error.message : String(error)}`);
        process.exitCode = 1;
    }
} finally {
    await browser?.close();
    await server?.stop();
    await rm(SITE, { recursive: true, force: true });
}
