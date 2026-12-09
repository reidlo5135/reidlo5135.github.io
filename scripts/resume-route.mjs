// The résumé's page (src/resume/ResumePage.astro), only when BUILD_RESUME=true - set by scripts/resume-pdf.mjs,
// or by hand to write it under `astro dev`. Otherwise the route does not exist at all, so nothing of it can reach
// the public site (scripts/check-public-build.mjs checks that after every build).

/** @returns {import("astro").AstroIntegration} */
export function resumeRoutes() {
    return {
        name: "resume-routes",
        hooks: {
            "astro:config:setup": ({ injectRoute }) => {
                if (process.env.BUILD_RESUME === "true") {
                    injectRoute({ pattern: "/resume/[lang]", entrypoint: "./src/resume/ResumePage.astro" });
                }
            },
        },
    };
}
