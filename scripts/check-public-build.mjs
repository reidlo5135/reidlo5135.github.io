// Runs after `astro build` (npm run build, so on every deploy too): the public site must carry nothing private.
//
// The résumé is built only with BUILD_RESUME set, into output/resume/; the build fails if any of it, or of its
// private files, reached dist/ or git:
//
//   - a file under dist/ whose path says "resume";
//   - a page, script or style in dist/ with the résumé's mark (data-resume) in it;
//   - dist/.prerender, Astro's server-side leftover of a build that failed half way;
//   - .env.resume (the contact details), the photo (entry_photo.jpg) or output/ tracked by git.
//
// The private material is in the submission PDFs only, built with INCLUDE_PRIVATE set (npm run pdf:submit,
// jmkang 12-09); the build fails if any of it reached dist/ or git:
//
//   - a text file in dist/ carrying a private page's or a private build's mark (data-private);
//   - private/ (its screens) or src/private/ (its data, pages and résumé job) tracked by git;
//   - and, where this checkout has src/private/manifest.json (git-ignored: the public repo never names the private
//     work), a file under dist/ whose path matches one of its `paths`, a text file or PDF string matching one of
//     its `words`, and any of its `localOnly` files tracked by git.
//
// The public site is the default mode (src/modes.ts, jmkang 12-10); the robotics mode is for submission PDFs
// only. The build fails if dist/ has any of it: a page marked data-mode="robotics" (the deck's and the
// résumé's root), or the robotics title ("Robotics Software Engineer") in any text file or PDF.
//
//   node scripts/check-public-build.mjs [folder]   checks another folder instead of dist/ (to test the check)
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = process.argv[2] === undefined ? join(ROOT, "dist") : resolve(process.cwd(), process.argv[2]);
/**
 * The attributes the private pages carry: the résumé's root and its private fields (src/resume/ResumePage.astro),
 * the private slides and a private build's root (Deck.astro, ResumePage.astro).
 */
const MARKS = ["data-resume", "data-private"];
/** The robotics mode's title - src/modes.ts MODE_OVERRIDES.robotics.title (which checks that the two agree). */
const ROBOTICS_TITLE = "Robotics Software Engineer";
/** The robotics mode, by its mark or its title. */
const ROBOTICS = [/data-mode\s*=\s*["']?robotics\b/i, new RegExp(ROBOTICS_TITLE, "i")];
/**
 * The private work's names and paths, and its local-only files: src/private/manifest.json, git-ignored, where this
 * checkout has it ({ words, paths: [{ source, flags }], localOnly: [path] }). Without it (CI) there is no private
 * material to find but the marks.
 */
const MANIFEST = join(ROOT, "src/private/manifest.json");
const manifest = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, "utf8")) : { words: [], paths: [], localOnly: [] };
const pattern = ({ source, flags }) => new RegExp(source, flags);
/** Paths of the private pages and files: the résumé's, and the private work's. */
const PRIVATE_PATHS = [/resume/i, /(?:^|\/)PDF_HISTORY\.md$/i, ...(manifest.paths ?? []).map(pattern)];
/** The private work by name, in any text. */
const PRIVATE_WORDS = (manifest.words ?? []).map(pattern);
const TEXT = /\.(html|js|mjs|css|json|xml|txt|webmanifest|svg|md|map|rss|csv|tsv|yaml|yml)$/;

const problems = [];

/**
 * What a PDF says in plain strings: its bookmarks (the slides' headings, as UTF-16 "<FEFF…>" or a literal
 * "(…)", in plain or deflated streams), its links' targets and its pictures' alt text. The words on its pages are glyph numbers, not text - but
 * they are the deck page's words, and that page (dist/deck/index.html) is checked as text above.
 */
function pdfStrings(bytes) {
    const raw = bytes.toString("latin1");
    const sources = [raw];
    for (const match of raw.matchAll(/stream\r?\n/g)) {
        const start = match.index + match[0].length;
        const end = raw.indexOf("endstream", start);
        if (end === -1) continue;
        try {
            sources.push(inflateSync(bytes.subarray(start, end)).toString("latin1"));
        } catch {
            // Not deflated (a picture): nothing to read.
        }
    }
    const strings = [];
    for (const source of sources) {
        for (const hex of source.matchAll(/<FEFF((?:[0-9A-Fa-f]{4})+)>/g)) {
            let text = "";
            for (let at = 0; at < hex[1].length; at += 4) text += String.fromCharCode(parseInt(hex[1].slice(at, at + 4), 16));
            strings.push(text);
        }
        // Literal strings: a bookmark in plain ASCII ("(Robot Runtime API)"), a link's target, a picture's alt text.
        for (const literal of source.matchAll(/\/(?:Title|URI|Alt|ActualText)\s*\(((?:[^()\\]|\\.)*)\)/g)) strings.push(literal[1].replace(/\\(.)/g, "$1"));
    }
    return strings.join("\n");
}

async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name);
        const name = relative(DIST, path);
        for (const pattern of PRIVATE_PATHS) if (pattern.test(name)) problems.push(`${name}: a private file in the public site (${pattern})`);
        if (entry.isDirectory()) {
            await walk(path);
            continue;
        }
        let text;
        if (TEXT.test(entry.name)) text = await readFile(path, "utf8");
        else if (entry.name.endsWith(".pdf")) text = pdfStrings(await readFile(path));
        if (text === undefined) continue;
        for (const mark of MARKS) if (text.includes(mark)) problems.push(`${name}: carries a private page's mark (${mark})`);
        for (const word of PRIVATE_WORDS) if (word.test(text)) problems.push(`${name}: names the private work (${word})`);
        for (const sign of ROBOTICS) if (sign.test(text)) problems.push(`${name}: the robotics mode in the public site (${sign})`);
    }
}

if (!existsSync(DIST)) {
    console.error(`[public-build] ${DIST} not found - run astro build first.`);
    process.exit(1);
}
await walk(DIST);
if (existsSync(join(DIST, ".prerender"))) problems.push(".prerender: a half-finished build's server files");

// The private files git must never hold (.gitignore lists them; a file tracked before that line keeps being
// tracked, so it is checked here too).
const LOCAL_ONLY = [".env.resume", "entry_photo.jpg", "output", "private", "src/private", "PDF_HISTORY.md", ...(manifest.localOnly ?? [])];
try {
    const tracked = execFileSync("git", ["ls-files", "--", ...LOCAL_ONLY], { cwd: ROOT, encoding: "utf8" }).trim();
    for (const file of tracked.split("\n").filter(Boolean)) problems.push(`${file}: tracked by git - it must stay local`);
} catch {
    problems.push("git tracked-file inspection failed; public safety cannot be verified");
}

if (problems.length > 0) {
    console.error(`[public-build] the public site would carry private material:\n  ${problems.join("\n  ")}`);
    process.exit(1);
}
console.log(`[public-build] no résumé, no private material and no robotics mode in ${DIST.startsWith(ROOT) ? relative(ROOT, DIST) : DIST} or git`);
