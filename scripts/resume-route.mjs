// The résumé's pages (src/resume/ResumePage.astro), only when BUILD_RESUME=true - set by scripts/resume-pdf.mjs,
// and the game print's deck (src/game/DeckGamePage.astro), only when BUILD_GAME_PDF=true (resume-pdf.mjs --game),
// or by hand to write it under `astro dev`. Otherwise the route does not exist at all, so nothing of it can reach
// the public site (scripts/check-public-build.mjs checks that after every build).

/** @returns {import("astro").AstroIntegration} */
export function resumeRoutes() {
    return {
        name: "resume-routes",
        hooks: {
            "astro:config:setup": ({ injectRoute }) => {
                if (process.env.BUILD_RESUME === "true") {
                    injectRoute({ pattern: "/resume/[lang]/[track]", entrypoint: "./src/resume/ResumePage.astro" });
                }
                // The game print's deck (`npm run pdf:game`): the same slides with its cards' own lines.
                if (process.env.BUILD_GAME_PDF === "true") {
                    injectRoute({ pattern: "/deck/game", entrypoint: "./src/game/DeckGamePage.astro" });
                }
            },
        },
    };
}
