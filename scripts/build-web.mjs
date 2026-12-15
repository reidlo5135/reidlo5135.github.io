#!/usr/bin/env node
// The public site's build (npm run build:web, V34-WEB1): `astro build`, then the public-build guard
// (scripts/check-public-build.mjs), and nothing else - no PDF is printed. The deploy workflow runs it on every push to
// main, and the Pages artifact is uploaded only when it passes.
//
// The private, résumé, robotics and submission switches are taken out of the environment first, so a shell left with
// a PDF run's variables (INCLUDE_PRIVATE=true and the like) still builds the public site; the guard then checks dist/
// for anything private all the same. `npm run build` (with the public deck PDF) stays as it was.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** What turns a build into a private, résumé, robotics or submission one (src/modes.ts, src/profile.ts, astro.config.mjs). */
const PRIVATE_SWITCHES = [
    "INCLUDE_PRIVATE",
    "BUILD_RESUME",
    "RESUME_LANGS",
    "RESUME_ROLE_OVERRIDE",
    "PORTFOLIO_MODE",
    "PORTFOLIO_LANGS",
    "SUBMISSION_PRESET",
    "SUBMISSION_TITLE",
    "SUBMISSION_CASES",
    "SUBMISSION_VARIANT",
];
const env = { ...process.env };
for (const name of PRIVATE_SWITCHES) {
    if (env[name] !== undefined) console.log(`[build:web] ${name} ignored: the public site is built without it`);
    delete env[name];
}

/** Runs one step from the checkout and stops the build when it fails. */
function step(command, args) {
    const result = spawnSync(command, args, { cwd: ROOT, env, stdio: "inherit", shell: process.platform === "win32" });
    if (result.status !== 0) {
        console.error(`[build:web] ${[command, ...args].join(" ")} failed (${result.status ?? result.signal})`);
        process.exit(result.status ?? 1);
    }
}

step("npx", ["astro", "build"]);
step(process.execPath, ["scripts/check-public-build.mjs"]);
