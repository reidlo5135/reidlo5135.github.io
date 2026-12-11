#!/usr/bin/env node
// Submission presets only; the public site and its fixed PDF URLs are separate.
// Default: Korean general software/robotics sets. --lang all opts into English.
// --preset software|robotics|all|<local.json>; company-specific files are produced only on explicit request.
// Canonical files: output/portfolio/<track>/junmokang-<company>-<kind>-v<version>.pdf.
// Previous unversioned PDFs are snapshots and are never overwritten by this command.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { requirePrivateFiles } from "./private-files.mjs";
import { PDF_VERSION, SUBMISSION_PRESETS, pdfLanguages, submissionPreset } from "../src/submission-presets.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const { values } = parseArgs({ options: {
    preset: { type: "string", default: "all" },
    lang: { type: "string" },
    help: { type: "boolean", default: false },
} });
if (values.help) {
    console.log("pdf:submit [--preset all|software|robotics|<local.json>] [--lang ko|en|all|ko,en]\nDefaults: both general tracks, Korean only. PORTFOLIO_LANGS is an explicit language opt-in.");
    process.exit(0);
}
process.env.PORTFOLIO_AS_OF ||= process.env.RESUME_AS_OF || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const langs = pdfLanguages(values.lang ?? process.env.PORTFOLIO_LANGS ?? "ko");
const selected = values.preset === "all" ? Object.values(SUBMISSION_PRESETS)
    : SUBMISSION_PRESETS[values.preset] ? [SUBMISSION_PRESETS[values.preset]]
    : [submissionPreset(JSON.parse(readFileSync(resolve(ROOT, values.preset), "utf8")))];
requirePrivateFiles(ROOT, "pdf:submit");
for (const raw of selected) {
    const preset = submissionPreset(raw);
    if (preset.company !== SUBMISSION_PRESETS[preset.track].company && preset.postingVerified !== true) throw new Error("Company presets remain drafts until the actual job posting is verified (postingVerified=true).");
    const env = { ...process.env, INCLUDE_PRIVATE: "true", SUBMISSION_TITLE: preset.title,
        SUBMISSION_PRESET: JSON.stringify(preset), SUBMISSION_CASES: JSON.stringify(preset.featuredCases) };
    delete env.PORTFOLIO_MODE;
    for (const kind of ["portfolio", "resume"]) {
        const script = kind === "portfolio" ? "portfolio-pdf-private.mjs" : "resume-pdf.mjs";
        const args = ["--mode", preset.mode, "--lang", langs.join(","), ...(kind === "resume" ? ["--private"] : [])];
        console.log(`[pdf:submit] ${preset.track}/${preset.company}: ${kind}, ${langs.join(",")} (v${PDF_VERSION}) ...`);
        const run = spawnSync(process.execPath, [join(ROOT, "scripts", script), ...args], { cwd: ROOT, env, stdio: "inherit" });
        if (run.status !== 0) process.exit(run.status ?? 1);
    }
}
console.log("[pdf:submit] done (versioned submission files; public dist untouched)");
