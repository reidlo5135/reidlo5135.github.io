#!/usr/bin/env node
// Submission portfolios, Korean by default; --lang all / PORTFOLIO_LANGS=ko,en opt into English.
// Output: output/portfolio/<software|robotics>/junmokang-<company>-portfolio-v<version>.pdf.
// Builds INCLUDE_PRIVATE=true into a temporary local site; private images are inlined and never copied
// to public/ or dist/. Legacy unversioned PDFs remain untouched. pdf:submit runs both default tracks.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { OUTPUT, PAGES, SpillError, launchBrowser, printPortfolios } from "./portfolio-pdf.mjs";
import { requirePrivateFiles } from "./private-files.mjs";
import { SUBMISSION_PRESETS, pdfLanguages, submissionFileName, submissionPreset } from "../src/submission-presets.mjs";

process.env.PORTFOLIO_AS_OF ||= process.env.RESUME_AS_OF || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** The modes of src/modes.ts (MODES). */
const MODES = ["default", "robotics"];

const HELP = `portfolio-pdf-private - the submission portfolio PDF (with the private pages), one mode, into output/portfolio/

  --mode <default|robotics>   (default: PORTFOLIO_MODE, else default)
  --lang <ko|en|all|ko,en>    (default PORTFOLIO_LANGS, else ko)
  --help`;

let values;
try {
    ({ values } = parseArgs({
        options: {
            mode: { type: "string", default: process.env.PORTFOLIO_MODE || "default" },
            lang: { type: "string" },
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
const langs = pdfLanguages(values.lang ?? process.env.PORTFOLIO_LANGS ?? "ko");
if (!langs.every((lang) => PAGES.some((page) => page.lang === lang))) {
    console.error(`[pdf:private] unknown language "${values.lang}" (ko, en or all)\n\n${HELP}`);
    process.exit(1);
}
const SITE = join(OUTPUT, `.site-${mode}`);
const preset = submissionPreset(process.env.SUBMISSION_PRESET ? JSON.parse(process.env.SUBMISSION_PRESET) : SUBMISSION_PRESETS[mode === "default" ? "software" : "robotics"]);
if (preset.mode !== mode) throw new Error("Submission preset and print mode must match");
if (preset.company !== SUBMISSION_PRESETS[preset.track].company && preset.postingVerified !== true) throw new Error("Company preset requires a verified job posting");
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
    process.env.SUBMISSION_TITLE = preset.title;
    process.env.SUBMISSION_CASES = JSON.stringify(preset.featuredCases);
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
    const out = join(OUTPUT, preset.track);
    await mkdir(out, { recursive: true });
    for (const { lang, pdf } of printed) {
        const file = join(out, submissionFileName(preset, "portfolio", lang));
        await writeFile(file, pdf);
        console.log(`[pdf:private] ${file} (${inspect(pdf).pages} pages)`);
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
