#!/usr/bin/env node
// The résumé as A4 PDFs, one per job track - never part of the public site:
//
//   npm run pdf:resume                          both tracks, Korean, into output/resume/
//   npm run pdf:resume -- --track embedded      one track
//   npm run pdf:resume -- --lang ko,en          languages (default RESUME_LANGS, else ko)
//   npm run pdf:resume -- --placeholders        ignore .env.resume (what CI checks the layout with)
//
// It builds the site with BUILD_RESUME=true into output/resume/.site (the only build that has the résumé's
// route), serves it, and for each track: puts the private fields into the page - contact details and
// education, from .env.resume or the environment (CI secrets), placeholders where empty - checks that each
// of the two sheets fits its A4 page, prints, and checks the PDF: exactly two pages, no Type 3 font (text a
// recruiting system cannot read). Nothing is written when a check fails (exit code 2). The temporary build
// is removed at the end; the private fields only ever reach the PDFs.
import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { launchBrowser } from "./portfolio-pdf.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "output", "resume");
const SITE = join(OUT, ".site");
const PORT = 4331;
const TRACKS = ["product", "embedded"];
const PAGES = 2;
/** A4 less the margins of src/resume/resume.css (@page 12mm 14mm), in CSS pixels. */
const SHEET = { width: (182 * 96) / 25.4, height: (273 * 96) / 25.4 };

const HELP = `resume-pdf - the résumé, one A4 PDF per track, into output/resume/

  --track <product|embedded|all>   (default all)
  --lang <ko|en|ko,en>             (default RESUME_LANGS, else ko)
  --placeholders                   leave .env.resume out: placeholders instead of the private fields
  --help`;

let values;
try {
    ({ values } = parseArgs({
        options: {
            track: { type: "string", default: "all" },
            lang: { type: "string" },
            placeholders: { type: "boolean", default: false },
            help: { type: "boolean", short: "h", default: false },
        },
    }));
} catch (error) {
    console.error(`[resume] ${error instanceof Error ? error.message : String(error)}\n\n${HELP}`);
    process.exit(1);
}
if (values.help) {
    console.log(HELP);
    process.exit(0);
}

const tracks = values.track === "all" ? TRACKS : [values.track];
if (tracks.some((track) => !TRACKS.includes(track))) {
    console.error(`[resume] unknown track "${values.track}"\n\n${HELP}`);
    process.exit(1);
}

// The private fields: .env.resume (never committed), else the environment as it is (CI secrets).
const envFile = join(ROOT, ".env.resume");
if (!values.placeholders && existsSync(envFile)) process.loadEnvFile(envFile);
const env = (name) => (values.placeholders ? "" : (process.env[name] ?? "").trim());
const langs = (values.lang ?? process.env.RESUME_LANGS ?? "ko").split(",").map((lang) => lang.trim()).filter(Boolean);

/** What goes into the [data-private] places; placeholders keep the layout check honest when a value is missing. */
function privateFields() {
    let education = [];
    const raw = env("RESUME_EDUCATION");
    if (raw !== "") {
        try {
            education = JSON.parse(raw);
        } catch {
            throw new Error("RESUME_EDUCATION is not JSON - a list of { school, degree, period }");
        }
        const valid = Array.isArray(education) && education.every((item) => ["school", "degree", "period"].every((key) => typeof item?.[key] === "string"));
        if (!valid) throw new Error("RESUME_EDUCATION must be a list of { school, degree, period }");
    }
    return {
        email: env("RESUME_EMAIL") || "email@example.com",
        phone: env("RESUME_PHONE") || "010-0000-0000",
        linkedin: env("RESUME_LINKEDIN"),
        education:
            education.length > 0
                ? education
                : [
                      { school: "학교", degree: "학위", period: "YYYY.MM" },
                      { school: "학교", degree: "학위", period: "YYYY.MM" },
                  ],
    };
}

/** Puts the private fields into the page (runs in the browser). */
function fill(fields) {
    for (const element of document.querySelectorAll("[data-private]")) {
        const key = element.dataset.private;
        if (key === "email") {
            element.textContent = fields.email;
            element.setAttribute("href", `mailto:${fields.email}`);
        } else if (key === "phone") {
            element.textContent = fields.phone;
            element.setAttribute("href", `tel:${fields.phone.replace(/[^+\d]/g, "")}`);
        } else if (key === "linkedin") {
            if (fields.linkedin === "") {
                element.closest("[data-private-item]")?.remove();
            } else {
                element.textContent = fields.linkedin.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
                element.setAttribute("href", fields.linkedin);
            }
        } else if (key === "education") {
            element.replaceChildren(
                ...fields.education.map(({ school, degree, period }) => {
                    const line = document.createElement("li");
                    for (const [name, text] of [
                        ["school", school],
                        ["degree", degree],
                        ["when", period],
                    ]) {
                        const part = document.createElement("span");
                        part.className = name;
                        part.textContent = text;
                        line.append(part);
                    }
                    return line;
                }),
            );
        }
    }
}

/** Each sheet's overflow past its A4 content box, in pixels (runs in the browser). */
function measure(sheet) {
    return Array.from(document.querySelectorAll("[data-sheet]"), (element) => {
        const box = element.getBoundingClientRect();
        let across = Math.max(0, element.scrollWidth - sheet.width);
        for (const child of element.querySelectorAll("*")) {
            const rect = child.getBoundingClientRect();
            if (rect.width > 0) across = Math.max(across, rect.right - box.left - sheet.width);
        }
        return { sheet: element.dataset.sheet, down: Math.round(box.height - sheet.height), across: Math.round(across) };
    });
}

/** Pages and Type 3 fonts in a PDF from Chromium (it writes no object streams, so its dictionaries are plain text). */
function inspect(pdf) {
    const text = pdf.toString("latin1");
    return {
        pages: (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length,
        type3: (text.match(/\/Subtype\s*\/Type3/g) ?? []).length,
    };
}

class CheckError extends Error {}

let server;
let browser;
try {
    const fields = privateFields();
    browser = await launchBrowser();
    // The résumé's own build: BUILD_RESUME injects its route (astro.config.mjs); RESUME_LANGS its languages.
    process.env.BUILD_RESUME = "true";
    process.env.RESUME_LANGS = langs.join(",");
    const { build, preview } = await import("astro");
    await rm(SITE, { recursive: true, force: true });
    await build({ root: ROOT, outDir: SITE, logLevel: "warn" });
    server = await preview({ root: ROOT, outDir: SITE, server: { host: "127.0.0.1", port: PORT }, logLevel: "warn" });
    const origin = `http://127.0.0.1:${server.port}`;

    const printed = [];
    const failures = [];
    for (const lang of langs) {
        for (const track of tracks) {
            const name = `resume-${track}${lang === "ko" ? "" : `-${lang}`}.pdf`;
            const page = await browser.newPage({ viewport: { width: 1000, height: 1400 } });
            try {
                const address = `${origin}/resume/${lang}/${track}/`;
                const response = await page.goto(address, { waitUntil: "networkidle" });
                if (response === null || !response.ok()) throw new Error(`${address} answered ${response?.status() ?? "nothing"}`);
                await page.emulateMedia({ media: "print" });
                await page.evaluate(fill, fields);
                await page.evaluate(() => document.fonts.ready);
                const spills = (await page.evaluate(measure, SHEET)).filter((spill) => spill.down > 0 || spill.across > 1);
                if (spills.length > 0) {
                    failures.push(`${name}: ${spills.map((spill) => `page ${spill.sheet} +${Math.max(0, spill.down)}px down, +${spill.across}px across`).join("; ")}`);
                    continue;
                }
                const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
                const { pages, type3 } = inspect(pdf);
                if (pages !== PAGES) failures.push(`${name}: ${pages} pages - it must be exactly ${PAGES}`);
                if (type3 > 0) failures.push(`${name}: ${type3} Type 3 font(s) - a glyph fell back to a font that prints as pictures`);
                if (pages === PAGES && type3 === 0) printed.push({ name, pdf });
            } finally {
                await page.close();
            }
        }
    }
    if (failures.length > 0) throw new CheckError(failures.join("\n"));
    await mkdir(OUT, { recursive: true });
    for (const { name, pdf } of printed) {
        await writeFile(join(OUT, name), pdf);
        console.log(`[resume] ${join(OUT, name)}`);
    }
} catch (error) {
    if (error instanceof CheckError) {
        console.error(`[resume] not printed - shorten the lines or move a block:\n${error.message}`);
        console.error("[resume] BUILD_RESUME=true npm run dev, then /resume/ko/<track>/, shows the pages.");
        process.exitCode = 2;
    } else {
        console.error(`[resume] ${error instanceof Error ? error.message : String(error)}`);
        process.exitCode = 1;
    }
} finally {
    await browser?.close();
    await server?.stop();
    await rm(SITE, { recursive: true, force: true });
}
