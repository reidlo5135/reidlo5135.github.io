// Runs after `astro build` (npm run build, so on every deploy too): the public site must carry nothing of the
// résumé. It is built only with BUILD_RESUME=true, into output/ (scripts/resume-pdf.mjs); here it fails the
// build if any of it, or of its private file, reached dist/ or git:
//
//   - a file under dist/ whose path says "resume";
//   - a page, script or style in dist/ with the résumé's mark (data-resume) in it;
//   - dist/.prerender, Astro's server-side leftover of a build that failed half way;
//   - .env.resume (the contact details) or output/ tracked by git.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
/** The attribute every résumé page carries on its root (src/resume/ResumePage.astro). */
const MARK = "data-resume";
const TEXT = /\.(html|js|mjs|css|json|xml|txt|webmanifest)$/;

const problems = [];

async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name);
        const name = relative(DIST, path);
        if (/resume/i.test(name)) problems.push(`dist/${name}: a résumé file in the public site`);
        if (entry.isDirectory()) {
            await walk(path);
        } else if (TEXT.test(entry.name) && (await readFile(path, "utf8")).includes(MARK)) {
            problems.push(`dist/${name}: carries the résumé's mark (${MARK})`);
        }
    }
}

if (!existsSync(DIST)) {
    console.error("[public-build] dist/ not found - run astro build first.");
    process.exit(1);
}
await walk(DIST);
if (existsSync(join(DIST, ".prerender"))) problems.push("dist/.prerender: a half-finished build's server files");

try {
    const tracked = execFileSync("git", ["ls-files", "--", ".env.resume", "output"], { cwd: ROOT, encoding: "utf8" }).trim();
    for (const file of tracked.split("\n").filter(Boolean)) problems.push(`${file}: tracked by git - it must stay local`);
} catch {
    console.warn("[public-build] git not available: tracked files not checked.");
}

if (problems.length > 0) {
    console.error(`[public-build] the public site would carry the résumé:\n  ${problems.join("\n  ")}`);
    process.exit(1);
}
console.log("[public-build] no résumé in dist/ or git");
