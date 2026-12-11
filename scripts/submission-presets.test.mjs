import test from "node:test";
import assert from "node:assert/strict";
import { PDF_VERSION, SUBMISSION_PRESETS, pdfLanguages, submissionFileName, submissionPreset } from "../src/submission-presets.mjs";

test("Korean is the default; explicit language selections are validated", () => {
    assert.deepEqual(pdfLanguages(), ["ko"]);
    assert.deepEqual(pdfLanguages("all"), ["ko", "en"]);
    assert.deepEqual(pdfLanguages("ko,en"), ["ko", "en"]);
    for (const raw of ["", "fr", "ko,ko"]) assert.throws(() => pdfLanguages(raw));
});
test("tracks keep distinct versioned paths and English cannot overwrite Korean", () => {
    assert.equal(PDF_VERSION, "3.2");
    assert.equal(submissionFileName(SUBMISSION_PRESETS.software, "portfolio"), "junmokang-general-portfolio-v3.2.pdf");
    assert.equal(submissionFileName(SUBMISSION_PRESETS.robotics, "resume", "en"), "junmokang-general-resume-v3.2-en.pdf");
    assert.equal(submissionPreset({ track: "software", title: "Custom title", featuredCases: ["res", "robot-runtime"] }).title, "Custom title");
});
test("presets reject unsafe output names, contradictory tracks and ambiguous role suffixes", () => {
    for (const input of [
        { track: "software", company: "../private" },
        { track: "software", mode: "robotics" },
        { track: "software", roleSuffix: "backend" },
        { track: "software", featuredCases: ["made-up"] },
        { track: "software", featuredCases: ["res", "res"] },
    ]) assert.throws(() => submissionPreset(input));
    const p = submissionPreset({ track: "software", company: "example", roleCollision: true, roleSuffix: "backend" });
    assert.equal(submissionFileName(p, "resume"), "junmokang-example-backend-resume-v3.2.pdf");
});
