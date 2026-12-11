#!/usr/bin/env node
// The résumé as an A4 PDF, one per language - never part of the public site:
//
//   npm run pdf:resume                          Korean, into output/resume/junmo-kang-resume-ko.pdf
//   npm run pdf:resume -- --lang ko,en          languages (default RESUME_LANGS, else ko)
//   npm run pdf:resume -- --placeholders        ignore .env.resume (what CI checks the layout with)
//   npm run pdf:resume -- --mode robotics       a mode of src/modes.ts (default: PORTFOLIO_MODE, else default),
//                                               into junmo-kang-resume-robotics-<lang>.pdf
//   npm run pdf:resume -- --private             with the private job (INCLUDE_PRIVATE=true,
//                                               src/private/resume.ts) - versioned output/portfolio/<track>/; pdf:submit does both modes
//
//   PORTFOLIO_AS_OF=2027-01-01                         count the tenure to that month (default: today in Seoul)
//   RESUME_ROLE_OVERRIDE="..."                   the current company's role line (default: src/profile.ts CAREER)
//   RESUME_PORT=4332                             the local server's port (default 4331), for two prints at once
//
// It builds the site with BUILD_RESUME=true into output/resume/.site-<pid> (the only build that has the résumé's
// route), serves it, and for each language: puts the private fields into the page - contact details, the photo
// and the personal sections, from .env.resume or the environment (CI secrets); placeholders for the contact
// details and education where empty, and an empty optional section is removed - checks that nothing reaches
// past the page's width and no row is taller than a page (it could not be kept whole), prints, and checks
// the PDF: no Type 3 font (text a recruiting system cannot read); the page count is reported, not capped
// (jmkang 12-09: no page limit - only it must not read long-winded). Nothing is written
// when a check fails (exit code 2). The temporary build is removed at the end; the private fields only ever
// reach the PDFs.
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { extname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { launchBrowser } from "./portfolio-pdf.mjs";
import { requirePrivateFiles } from "./private-files.mjs";
import { SUBMISSION_PRESETS, pdfLanguages, submissionFileName, submissionPreset } from "../src/submission-presets.mjs";

process.env.PORTFOLIO_AS_OF ||= process.env.RESUME_AS_OF || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "output", "resume");
// Its own build folder per run, so two prints at once never share one.
const SITE = join(OUT, `.site-${process.pid}`);
const PORT = Number(process.env.RESUME_PORT || 4331);
/** The modes of src/modes.ts (MODES). */
const MODES = ["default", "robotics"];
/** The PDF's file name, beside the portfolio's: junmo-kang-resume-<lang>.pdf, another mode's junmo-kang-resume-<mode>-<lang>.pdf. */
const pdfName = (lang, mode) => `junmo-kang-resume-${mode === "default" ? "" : `${mode}-`}${lang}.pdf`;
/** A4 less the margins of src/resume/resume.css (@page 12.5mm 15mm 13.5mm), in CSS pixels. */
const SHEET = { width: (180 * 96) / 25.4, height: (271 * 96) / 25.4 };

const HELP = `resume-pdf - the résumé, one A4 PDF per language, into output/resume/junmo-kang-resume-<lang>.pdf

  --lang <ko|en|ko,en>   (default RESUME_LANGS, else ko)
  --placeholders         leave .env.resume out: placeholders instead of the private fields
  --mode <default|robotics>  (default PORTFOLIO_MODE, else default)
  --private              with the private job (INCLUDE_PRIVATE=true; src/private/resume.ts must be there)
  --help

  PORTFOLIO_AS_OF=YYYY-MM-DD   the day the tenure is counted to (default: today in Seoul)
  RESUME_ROLE_OVERRIDE   the current company's role line (default: the one in src/profile.ts)
  RESUME_PORT            the local server's port (default 4331)`;

let values;
try {
    ({ values } = parseArgs({
        options: {
            lang: { type: "string" },
            placeholders: { type: "boolean", default: false },
            mode: { type: "string", default: process.env.PORTFOLIO_MODE || "default" },
            private: { type: "boolean", default: false },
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
const mode = values.mode;
if (!MODES.includes(mode)) {
    console.error(`[resume] unknown mode "${mode}" (${MODES.join(" or ")})\n\n${HELP}`);
    process.exit(1);
}
const preset = submissionPreset(process.env.SUBMISSION_PRESET ? JSON.parse(process.env.SUBMISSION_PRESET) : SUBMISSION_PRESETS[mode === "default" ? "software" : "robotics"]);
if (preset.mode !== mode) throw new Error("Submission preset and print mode must match");
if (preset.company !== SUBMISSION_PRESETS[preset.track].company && preset.postingVerified !== true) throw new Error("Company preset requires a verified job posting");
const destination = values.private ? join(ROOT, "output", "portfolio", preset.track) : OUT;

// The private fields: .env.resume (never committed), else the environment as it is (CI secrets).
const envFile = join(ROOT, ".env.resume");
if (!values.placeholders && existsSync(envFile)) process.loadEnvFile(envFile);
const env = (name) => (values.placeholders ? "" : (process.env[name] ?? "").trim());
const langs = pdfLanguages(values.lang ?? process.env.PORTFOLIO_LANGS ?? process.env.RESUME_LANGS ?? "ko");

/**
 * The personal sections, each a JSON list in its variable: the keys an entry must have, the ones it may have,
 * and how it prints - its name in bold, what it was, when.
 */
const SECTIONS = {
    education: { variable: "RESUME_EDUCATION", needs: ["school", "degree", "period"], may: ["gpa"], line: (item) => [item.school, [item.degree, item.gpa].filter(Boolean).join(" · "), item.period] },
    awards: { variable: "RESUME_AWARDS", needs: ["title", "period"], may: ["org"], line: (item) => [item.title, item.org ?? "", item.period] },
    languages: { variable: "RESUME_LANGUAGES", needs: ["name", "date"], may: ["org"], line: (item) => [item.name, item.org ?? "", item.date] },
    certificates: { variable: "RESUME_CERTIFICATES", needs: ["name", "date"], may: ["org"], line: (item) => [item.name, item.org ?? "", item.date] },
};

/** A section's entries from its variable, as printed lines [name, what, when]. */
function sectionLines({ variable, needs, may, line }) {
    const raw = env(variable);
    if (raw === "") return [];
    const shape = `a list of { ${[...needs, ...may.map((key) => `${key}?`)].join(", ")} }`;
    let items;
    try {
        items = JSON.parse(raw);
    } catch {
        throw new Error(`${variable} is not JSON - ${shape}`);
    }
    const valid =
        Array.isArray(items) &&
        items.every((item) => needs.every((key) => typeof item?.[key] === "string") && may.every((key) => item?.[key] === undefined || typeof item[key] === "string"));
    if (!valid) throw new Error(`${variable} must be ${shape}`);
    return items.map(line);
}

const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/** The photo as a data: URL, from the file RESUME_PHOTO names (relative to the checkout); "" without one. */
async function photo() {
    const path = env("RESUME_PHOTO");
    if (path === "") return "";
    const file = isAbsolute(path) ? path : join(ROOT, path);
    const type = MIME[extname(file).toLowerCase()];
    if (type === undefined) throw new Error(`RESUME_PHOTO must be a .jpg, .png or .webp file - ${path}`);
    if (!existsSync(file)) throw new Error(`RESUME_PHOTO: no file ${file}`);
    return `data:${type};base64,${(await readFile(file)).toString("base64")}`;
}

/** A Korean number given as bare digits, hyphenated: 01012345678 → 010-1234-5678, 0212345678 → 02-1234-5678. */
function phoneOf(raw) {
    const digits = raw.replace(/\D/g, "");
    if (raw !== digits) return raw;
    const match = digits.match(/^(02|0\d{2})(\d{3,4})(\d{4})$/);
    return match === null ? raw : match.slice(1).join("-");
}

/** What goes into the [data-private] places; placeholders keep the layout check honest when a value is missing. */
async function privateFields() {
    const sections = Object.fromEntries(Object.entries(SECTIONS).map(([key, section]) => [key, sectionLines(section)]));
    if (sections.education.length === 0) {
        sections.education = [
            ["학교", "학위", "YYYY.MM"],
            ["학교", "학위", "YYYY.MM"],
        ];
    }
    return {
        email: env("RESUME_EMAIL") || "email@example.com",
        phone: phoneOf(env("RESUME_PHONE")) || "010-0000-0000",
        // A full address: given as "linkedin.com/in/…", the link would point into the local server.
        linkedin: env("RESUME_LINKEDIN").replace(/^(?!https?:\/\/)(?=.)/, "https://"),
        birth: env("RESUME_BIRTH"),
        location: env("RESUME_LOCATION"),
        photo: await photo(),
        sections,
    };
}

/** Puts the private fields into the page (runs in the browser). */
function fill(fields) {
    for (const element of document.querySelectorAll("[data-private]")) {
        const key = element.dataset.private;
        if (key === "birth" || key === "location") {
            if (fields[key] === "") element.remove();
            else element.textContent = fields[key];
        } else if (key === "photo") {
            if (fields.photo === "") element.remove();
            else {
                element.setAttribute("src", fields.photo);
                element.hidden = false;
            }
        } else if (key === "email") {
            element.textContent = fields.email;
            element.setAttribute("href", `mailto:${fields.email}`);
        } else if (key === "phone") {
            element.textContent = fields.phone;
            element.setAttribute("href", `tel:${fields.phone.replace(/[^+\d]/g, "")}`);
        } else if (key === "linkedin") {
            if (fields.linkedin === "") {
                element.closest("[data-private-item]")?.remove();
            } else {
                const text = element.querySelector("[data-private-text]") ?? element;
                text.textContent = fields.linkedin.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
                element.setAttribute("href", fields.linkedin);
            }
        }
    }
    // A line of the profile left with nothing in it goes.
    for (const line of document.querySelectorAll("[data-private-line]")) {
        if (line.children.length === 0) line.remove();
    }
    // The personal sections: a row per entry, the section's name on the first; a section without entries goes.
    for (const section of document.querySelectorAll("[data-private-section]")) {
        const lines = fields.sections[section.dataset.privateSection] ?? [];
        if (lines.length === 0) {
            section.remove();
            continue;
        }
        section.replaceChildren(
            ...lines.map((parts, index) => {
                const row = document.createElement("div");
                row.className = "row";
                const label = document.createElement(index === 0 ? "h2" : "span");
                if (index === 0) label.textContent = section.dataset.title ?? "";
                const entry = document.createElement("div");
                entry.className = "entry plain";
                for (const [name, text] of [
                    ["main", parts[0]],
                    ["detail", parts[1]],
                    ["when", parts[2]],
                ]) {
                    const part = document.createElement("span");
                    part.className = name;
                    part.textContent = text;
                    entry.append(part);
                }
                row.append(label, entry);
                return row;
            }),
        );
    }
}

/**
 * What cannot print whole, in pixels (runs in the browser): anything reaching past the page's width, and a row
 * taller than a page - it is kept off a page break, which a row longer than the page cannot be.
 */
function measure(sheet) {
    const resume = document.querySelector(".resume");
    const left = resume.getBoundingClientRect().left;
    const spills = [];
    const wide = Math.round(resume.scrollWidth - sheet.width);
    if (wide > 1) spills.push(`the page +${wide}px across`);
    for (const element of resume.querySelectorAll("*")) {
        const rect = element.getBoundingClientRect();
        // The box past the page's edge, or text running out of its own box.
        const across = Math.max(Math.round(rect.right - left - sheet.width), element.scrollWidth - element.clientWidth > 1 && element.clientWidth > 0 ? element.scrollWidth - element.clientWidth : 0);
        if (rect.width > 0 && across > 1) spills.push(`"${element.textContent.trim().slice(0, 30)}" +${across}px across`);
    }
    for (const row of resume.querySelectorAll(".row, .head, .intro")) {
        const down = Math.round(row.getBoundingClientRect().height - sheet.height);
        if (down > 0) spills.push(`"${row.textContent.trim().slice(0, 30)}" +${down}px taller than a page`);
    }
    return spills;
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

// --private without the private files would print the public résumé under the submission file name: stop instead.
if (values.private) requirePrivateFiles(ROOT, "pdf:resume");

let server;
let browser;
try {
    const fields = await privateFields();
    browser = await launchBrowser();
    // The résumé's own build: BUILD_RESUME injects its route (astro.config.mjs); RESUME_LANGS its languages.
    process.env.BUILD_RESUME = "true";
    process.env.RESUME_LANGS = langs.join(",");
    // The mode (src/modes.ts PORTFOLIO_MODE) and, with --private, the private job (INCLUDE_PRIVATE).
    process.env.PORTFOLIO_MODE = mode;
    process.env.SUBMISSION_TITLE = preset.title;
    process.env.SUBMISSION_CASES = JSON.stringify(preset.featuredCases);
    if (values.private) process.env.INCLUDE_PRIVATE = "true";
    const { build, preview } = await import("astro");
    await rm(SITE, { recursive: true, force: true });
    await build({ root: ROOT, outDir: SITE, logLevel: "warn" });
    server = await preview({ root: ROOT, outDir: SITE, server: { host: "127.0.0.1", port: PORT }, logLevel: "warn" });
    const origin = `http://127.0.0.1:${server.port}`;

    const printed = [];
    const failures = [];
    for (const lang of langs) {
        const name = values.private ? submissionFileName(preset, "resume", lang) : pdfName(lang, mode);
        const page = await browser.newPage({ viewport: { width: 1000, height: 1400 } });
        try {
            const address = `${origin}/resume/${lang}/`;
            const response = await page.goto(address, { waitUntil: "networkidle" });
            if (response === null || !response.ok()) throw new Error(`${address} answered ${response?.status() ?? "nothing"}`);
            await page.emulateMedia({ media: "print" });
            await page.evaluate(fill, fields);
            await page.evaluate(() => document.fonts.ready);
            const spills = await page.evaluate(measure, SHEET);
            if (spills.length > 0) {
                failures.push(`${name}: ${spills.join("; ")}`);
                continue;
            }
            const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
            const { pages, type3 } = inspect(pdf);
            if (type3 > 0) failures.push(`${name}: ${type3} Type 3 font(s) - a glyph fell back to a font that prints as pictures`);
            if (values.private && lang === "ko" && pages !== 3) failures.push(`${name}: ${pages} pages - submission résumé must remain 3 A4 pages`);
            if (type3 === 0) printed.push({ name, pdf, pages });
        } finally {
            await page.close();
        }
    }
    if (failures.length > 0) throw new CheckError(failures.join("\n"));
    await mkdir(destination, { recursive: true });
    for (const { name, pdf, pages } of printed) {
        await writeFile(join(destination, name), pdf);
        console.log(`[resume] ${join(destination, name)} (${pages} pages)`);
    }
} catch (error) {
    if (error instanceof CheckError) {
        console.error(`[resume] not printed - shorten the lines or move a block:\n${error.message}`);
        console.error("[resume] BUILD_RESUME=true npm run dev, then /resume/ko/, shows the pages.");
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
