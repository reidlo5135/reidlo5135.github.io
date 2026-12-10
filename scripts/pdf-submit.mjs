#!/usr/bin/env node
//
//   npm run pdf:submit
//
//   output/portfolio/junmo-kang-portfolio-ko.pdf, -en.pdf                    default mode ("Product Engineer")
//   output/portfolio/junmo-kang-portfolio-robotics-ko.pdf, -robotics-en.pdf  robotics mode ("Robotics Software Engineer")
//   output/resume/junmo-kang-resume-ko.pdf                                   default mode
//   output/resume/junmo-kang-resume-robotics-ko.pdf                          robotics mode
//
// (The résumé's languages are RESUME_LANGS', else Korean only, as `npm run pdf:resume`.) Each is its own build
// INCLUDE_PRIVATE=true and PORTFOLIO_MODE=<mode> - removed when it is done; dist/ is never touched. The first
// that fails stops the rest (exit code 2: a slide or a line does not fit).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MODES = ["default", "robotics"];

const missing = NEEDED.filter((path) => !existsSync(join(ROOT, path)));
if (missing.length > 0) {
    console.error(`[pdf:submit] the private files are not here (git-ignored - is this the machine that has them?):\n  ${missing.join("\n  ")}`);
    process.exit(1);
}

const steps = MODES.flatMap((mode) => [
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
