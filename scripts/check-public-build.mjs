// Runs after `astro build` (npm run build, so on every deploy too): the public site must carry nothing of the
// résumé or of the PDFs made for one application (the game track, output/game/). They are built only with
// BUILD_RESUME / BUILD_GAME_PDF set, into output/; here the build fails if any of them, or of their private
// files, reached dist/ or git:
//
//   - a file under dist/ whose path says "resume", "deck/game" or "portfolio-game";
//   - a page, script or style in dist/ with one of their marks (data-resume, data-game-pdf) in it;
//   - dist/.prerender, Astro's server-side leftover of a build that failed half way;
//   - .env.resume (the contact details), the photo (entry_photo.jpg) or output/ tracked by git.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
/** The attributes the private pages carry on their root: the résumé (src/resume/ResumePage.astro) and the game deck. */
const MARKS = ["data-resume", "data-game-pdf"];
/** Paths of the private pages and files. */
const PRIVATE_PATH = /resume|deck[\\/]game|portfolio-game/i;
const TEXT = /\.(html|js|mjs|css|json|xml|txt|webmanifest)$/;

const problems = [];

async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name);
        const name = relative(DIST, path);
        if (PRIVATE_PATH.test(name)) problems.push(`dist/${name}: a private file in the public site`);
        if (entry.isDirectory()) {
            await walk(path);
        } else if (TEXT.test(entry.name)) {
            const text = await readFile(path, "utf8");
            for (const mark of MARKS) if (text.includes(mark)) problems.push(`dist/${name}: carries a private page's mark (${mark})`);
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
    const tracked = execFileSync("git", ["ls-files", "--", ".env.resume", "entry_photo.jpg", "output"], { cwd: ROOT, encoding: "utf8" }).trim();
    for (const file of tracked.split("\n").filter(Boolean)) problems.push(`${file}: tracked by git - it must stay local`);
} catch {
    console.warn("[public-build] git not available: tracked files not checked.");
}

if (problems.length > 0) {
    console.error(`[public-build] the public site would carry private material:\n  ${problems.join("\n  ")}`);
    process.exit(1);
}
console.log("[public-build] no résumé or game PDF in dist/ or git");
