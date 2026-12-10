#!/usr/bin/env node
// Every submission PDF, with the private material (src/private/, private/), in both modes (src/modes.ts, jmkang 12-10):
//
//   npm run pdf:submit
//
//   output/portfolio/junmo-kang-portfolio-ko.pdf, -en.pdf                    default mode ("Product Engineer")
//   output/portfolio/junmo-kang-portfolio-robotics-ko.pdf, -robotics-en.pdf  robotics mode ("Robotics Software Engineer")
//   output/resume/junmo-kang-resume-ko.pdf                                   default mode
//   output/resume/junmo-kang-resume-robotics-ko.pdf                          robotics mode
//
// (The résumé's languages are RESUME_LANGS', else Korean only, as `npm run pdf:resume`.) Each is its own build
// in a temporary folder - scripts/portfolio-pdf-private.mjs and scripts/resume-pdf.mjs, run one after the other with
// INCLUDE_PRIVATE=true and PORTFOLIO_MODE=<mode> - removed when it is done; dist/ is never touched. The first
// that fails stops the rest (exit code 2: a slide or a line does not fit).
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { requirePrivateFiles } from "./private-files.mjs";

process.env.PORTFOLIO_AS_OF ||= process.env.RESUME_AS_OF || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MODES = ["default", "robotics"];

// The private files it needs (src/private/manifest.json `needed`); without them it stops before printing.
requirePrivateFiles(ROOT, "pdf:submit");

const steps = MODES.flatMap((mode) => [
    { name: `portfolio, ${mode}`, script: "scripts/portfolio-pdf-private.mjs", args: ["--mode", mode] },
    { name: `résumé, ${mode}`, script: "scripts/resume-pdf.mjs", args: ["--mode", mode, "--private"] },
]);

for (const step of steps) {
    console.log(`[pdf:submit] ${step.name} ...`);
    const env = { ...process.env, INCLUDE_PRIVATE: "true" };
    delete env.PORTFOLIO_MODE;
    const run = spawnSync(process.execPath, [join(ROOT, step.script), ...step.args], { cwd: ROOT, env, stdio: "inherit" });
    if (run.status !== 0) {
        console.error(`[pdf:submit] ${step.name}: failed (exit ${run.status ?? run.signal}) - the rest not printed`);
        process.exit(run.status ?? 1);
    }
}
console.log("[pdf:submit] done: output/portfolio/ and output/resume/");
