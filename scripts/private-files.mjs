// The private files a submission print needs (all git-ignored): without them a "private" print would quietly come
// out as the public deck under a submission file name. The list is src/private/manifest.json's `needed` (the public
// repo never names them); the manifest itself first. Used by scripts/pdf-submit.mjs, portfolio-pdf-private.mjs and
// resume-pdf.mjs --private.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MANIFEST = "src/private/manifest.json";

/** The needed private files that are not in `root` (empty when all are there). */
export function missingPrivateFiles(root) {
    const manifest = join(root, MANIFEST);
    const needed = existsSync(manifest) ? [MANIFEST, ...JSON.parse(readFileSync(manifest, "utf8")).needed] : [MANIFEST];
    return needed.filter((path) => !existsSync(join(root, path)));
}

/** Stops the process (exit 1) when a needed private file is missing; `tag` is the script's log prefix. */
export function requirePrivateFiles(root, tag) {
    const missing = missingPrivateFiles(root);
    if (missing.length === 0) return;
    console.error(`[${tag}] the private files are not here (git-ignored - is this the machine that has them?):\n  ${missing.join("\n  ")}`);
    process.exit(1);
}
