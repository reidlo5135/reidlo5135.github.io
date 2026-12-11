// Submission-only settings. Public titles and fixed download URLs do not use these presets.
export const PDF_VERSION = "3.3";
export const SUBMISSION_PRESETS = {
    software: { mode: "default", track: "software", company: "general", title: "Software Engineer", featuredCases: [] },
    robotics: { mode: "robotics", track: "robotics", company: "robotics", title: "Robotics Software Engineer", featuredCases: [] },
};
export const FEATURED_CASES = ["ros-amr-navigation", "ros-rcs", "res", "robot-runtime"];

/** Explicit language opt-in; omission always means Korean only. */
export function pdfLanguages(raw = "ko") {
    const langs = raw === "all" ? ["ko", "en"] : raw.split(",").map((part) => part.trim());
    if (!langs.length || langs.some((lang) => !["ko", "en"].includes(lang)) || new Set(langs).size !== langs.length) {
        throw new Error(`PDF languages must be ko, en, ko,en or all: ${raw}`);
    }
    return langs;
}

/** Build/dev configuration bridge (keeps Node globals out of the checked Astro config). */
export const configuredPdfLanguages = () => pdfLanguages(process.env.PORTFOLIO_LANGS ?? "ko");

/** Validate a local job preset before building or choosing an output path. */
export function submissionPreset(input) {
    if (!input || !["software", "robotics"].includes(input.track)) throw new Error("preset: track must be software or robotics");
    const base = SUBMISSION_PRESETS[input.track];
    const preset = { ...base, ...input };
    if (preset.mode !== base.mode) throw new Error("preset: mode must match track");
    if (typeof preset.company !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(preset.company)) throw new Error("preset: invalid company filename key");
    if (typeof preset.title !== "string" || !preset.title.trim() || /[\r\n]/.test(preset.title)) throw new Error("preset: title must be one nonempty line");
    if (!Array.isArray(preset.featuredCases) || preset.featuredCases.some((slug) => !FEATURED_CASES.includes(slug)) || new Set(preset.featuredCases).size !== preset.featuredCases.length) {
        throw new Error("preset: featuredCases must select unique known case IDs");
    }
    if (preset.roleSuffix !== undefined && (preset.roleCollision !== true || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(preset.roleSuffix))) {
        throw new Error("preset: roleSuffix requires a confirmed same-company role collision");
    }
    return preset;
}

export function submissionFileName(preset, kind, lang = "ko") {
    const checked = submissionPreset(preset);
    if (!["resume", "portfolio"].includes(kind) || !["ko", "en"].includes(lang)) throw new Error("invalid PDF kind or language");
    const role = checked.roleSuffix ? `-${checked.roleSuffix}` : "";
    return `junmokang-${checked.company}${role}-${kind}-v${PDF_VERSION}${lang === "ko" ? "" : `-${lang}`}.pdf`;
}
