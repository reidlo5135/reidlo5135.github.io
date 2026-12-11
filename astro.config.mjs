// @ts-check
import { defineConfig } from "astro/config";
import { satteri } from "@astrojs/markdown-satteri";
import { CHECKOUT, PAGES, launchBrowser, pdfName, printPortfolio } from "./scripts/portfolio-pdf.mjs";
import { configuredPdfLanguages } from "./src/submission-presets.mjs";
import { resumeRoutes } from "./scripts/resume-route.mjs";
import { cardLists, sectionIds } from "./src/sections.mjs";

/**
 * The portfolio PDFs under `astro dev`. A build writes them into dist/ (scripts/pdf.mjs); the dev server
 * has no such files, so here they are printed from the dev server's own deck page when asked for, and
 * the sidebar's download works while writing too.
 * @returns {import("astro").AstroIntegration}
 */
function portfolioPdfInDev() {
    return {
        name: "portfolio-pdf-in-dev",
        hooks: {
            "astro:server:setup": ({ server, logger }) => {
                const files = new Map(PAGES.map(({ lang }) => [`/${pdfName(lang)}`, lang]));
                /** @type {Promise<import("playwright-core").Browser> | undefined} */
                let browser;
                server.httpServer?.on("close", () => {
                    browser?.then((opened) => opened.close()).catch(() => {});
                });
                server.middlewares.use(async (request, response, next) => {
                    // The two request fields used here (the project has no @types/node to describe them).
                    const { url = "", headers = {} } = /** @type {{ url?: string, headers?: { host?: string } }} */ (request);
                    const lang = files.get(url.split("?")[0] ?? "");
                    if (lang === undefined) return next();
                    // English stays the approved static public/ PDF unless regeneration is explicitly requested.
                    if (!configuredPdfLanguages().includes(lang)) return next();
                    try {
                        browser ??= launchBrowser();
                        const origin = `http://${headers.host ?? "localhost:4321"}`;
                        const pdf = await printPortfolio(await browser, origin, lang);
                        response.setHeader("Content-Type", "application/pdf");
                        response.setHeader("Content-Disposition", `attachment; filename="${pdfName(lang)}"`);
                        response.end(pdf);
                    } catch (error) {
                        // A failed print may leave the browser broken: close it, the next asks for a new one.
                        const broken = browser;
                        browser = undefined;
                        broken?.then((opened) => opened.close()).catch(() => {});
                        logger.error(`could not print ${pdfName(lang)}: ${String(error)}`);
                        response.statusCode = 500;
                        response.setHeader("Content-Type", "text/plain; charset=utf-8");
                        response.end(`PDF를 생성하지 못했습니다: ${String(error)}`);
                    }
                });
            },
        },
    };
}

// https://astro.build/config
export default defineConfig({
    vite: {
        // The checkout's folder, for the deck's pictures (src/data/pdf-deck-assets.mjs reads public/ and private/):
        // in a build that module runs from a bundled chunk, so its own address says nothing of where the files are.
        define: { "import.meta.env.DECK_ROOT": JSON.stringify(CHECKOUT) },
    },
    site: "https://reidlo5135.github.io",
    i18n: {
        locales: ["ko", "en"],
        defaultLocale: "ko",
        // Korean lives at /, English at /en/.
        routing: { prefixDefaultLocale: false },
    },
    markdown: {
        // Diagrams are drawn in the browser (src/components/Mermaid.astro), so their source stays plain.
        syntaxHighlight: { type: "shiki", excludeLangs: ["mermaid", "math"] },
        // Astro's own default processor, named so it takes the plugin: "## 01 …" → #intent, "## 02 …" →
        // #design, "## 03 …" → #build (src/sections.mjs). The settings above still apply to it.
        processor: satteri({ hastPlugins: [sectionIds, cardLists] }),
    },
    integrations: [portfolioPdfInDev(), resumeRoutes()],
});
