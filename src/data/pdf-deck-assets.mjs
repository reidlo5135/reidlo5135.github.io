// The curated deck's pictures, measured at build time (src/data/pdf-deck.ts imagesOf, Deck.astro): a slide
// lays a screenshot out at its own proportions, so each needs its size, and the content files need not give
// it. A picture from public/ keeps its address (the printer resizes it, scripts/portfolio-pdf.mjs). A picture
// from private/ - the private work's screens, git-ignored, read only by the private PDF build - is read here, made smaller
// (PRIVATE_WIDTH, WebP) and inlined as a data: URL: it is never copied into public/ or dist/.
//
// Plain JavaScript (the project has no Node types for TypeScript); sharp comes with Astro.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

/** The checkout (astro.config.mjs defines it: in a build this runs from a bundled chunk elsewhere). */
const ROOT = import.meta.env.DECK_ROOT ?? fileURLToPath(new URL("../../", import.meta.url));
const PUBLIC = `${ROOT}public/`;
const PRIVATE = `${ROOT}private/`;
/** A private screenshot goes in at most this wide (a slide shows one at about 1150px). */
const PRIVATE_WIDTH = 1600;

/** @type {Map<string, Promise<{ src: string, width: number, height: number }>>} */
const cache = new Map();

/**
 * One picture: { src, width, height } - src is the public path, or a data: URL for a private file.
 * @param {string | { private: string }} source
 * @param {boolean} privateAllowed only the private build may read private/
 * @returns {Promise<{ src: string, width: number, height: number }>}
 */
async function load(source, privateAllowed) {
    const { default: sharp } = await import("sharp");
    if (typeof source === "string") {
        if (!source.startsWith("/")) throw new Error(`pdf-deck: a picture's path starts at public/ with "/" - "${source}"`);
        const file = `${PUBLIC}${source.slice(1).split("?")[0]}`;
        const { width = 0, height = 0 } = await sharp(file).metadata().catch(() => {
            throw new Error(`pdf-deck: no picture public${source}`);
        });
        return { src: source, width, height };
    }
    if (!privateAllowed) throw new Error(`pdf-deck: private/${source.private} is for a private build only (INCLUDE_PRIVATE=true)`);
    if (source.private.includes("..")) throw new Error(`pdf-deck: private/${source.private} - stay inside private/`);
    const bytes = await readFile(`${PRIVATE}${source.private}`).catch(() => {
        throw new Error(`pdf-deck: no picture private/${source.private} (it is git-ignored: is this the machine that has it?)`);
    });
    const { data, info } = await sharp(bytes).resize({ width: PRIVATE_WIDTH, withoutEnlargement: true }).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
    return { src: `data:image/webp;base64,${data.toString("base64")}`, width: info.width, height: info.height };
}

/**
 * Every picture given, measured (and inlined where private), by its key (src/data/pdf-deck.ts imageKey).
 * @param {readonly (string | { private: string })[]} sources
 * @param {boolean} privateAllowed
 * @returns {Promise<Map<string, { src: string, width: number, height: number }>>}
 */
export async function loadImages(sources, privateAllowed) {
    const found = new Map();
    for (const source of sources) {
        const key = typeof source === "string" ? source : `private:${source.private}`;
        if (found.has(key)) continue;
        if (!cache.has(key)) cache.set(key, load(source, privateAllowed));
        try {
            found.set(key, await cache.get(key));
        } catch (error) {
            cache.delete(key);
            throw error;
        }
    }
    return found;
}
