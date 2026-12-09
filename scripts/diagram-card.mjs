// A mermaid diagram as a 16:10 card picture (2160x1350) in the site's diagram colors, for a work card's shots.
// node scripts/diagram-card.mjs scripts/diagrams/<name>.mmd public/projects/<slug>/<name>.webp side|top "<title html>" "<sub html>"
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import sharp from "sharp";
const [src, out, layout, title, sub = ""] = process.argv.slice(2);
const source = readFileSync(src, "utf8");
const code = source.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// A "%% card-legend: <text>" line in the source puts a small key for the dashed links at the card's bottom-right.
const legend = (source.match(/^\s*%%\s*card-legend:\s*(.+)$/m)?.[1] ?? "").trim();
const side = layout === "side";
const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css">
<style>
html,body{margin:0;width:1440px;height:900px;overflow:hidden;background:#0b0e10;color:#e9eef1;font-family:"Pretendard Variable",Pretendard,sans-serif}
#frame{box-sizing:border-box;width:1440px;height:900px;padding:56px 64px;display:flex;flex-direction:${side ? "row" : "column"};gap:${side ? 56 : 24}px;
 background:radial-gradient(ellipse at ${side ? "left" : "top"},#111a20,#0b0e10 70%)}
#head{${side ? "flex:0 0 420px;display:flex;flex-direction:column;justify-content:center" : "flex:0 0 auto"}}
h1{margin:0;font-size:${side ? 52 : 40}px;line-height:1.15;font-weight:800;letter-spacing:-0.02em}
h1 em{font-style:normal;color:#04b8e1} h1 .plan{color:#f0b429}
p{margin:${side ? 22 : 10}px 0 0;font-size:${side ? 22 : 20}px;line-height:1.55;color:#a3b0b9}
#art{flex:1 1 auto;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center}
#art svg{width:100%!important;height:100%!important;max-width:none!important}
#frame.keyed{padding-bottom:96px} #legend{position:absolute;right:64px;bottom:44px;display:flex;align-items:center;gap:12px;font-size:17px;color:#a3b0b9}
</style></head><body><div id="frame"${legend ? ' class="keyed"' : ""}><div id="head"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div id="art"><pre class="diagram">${code}</pre></div></div>
${legend ? `<div id="legend"><svg width="54" height="4" viewBox="0 0 54 4"><line x1="0" y1="2" x2="54" y2="2" stroke="#d6e0e6" stroke-width="2.4" stroke-dasharray="8 6"/></svg>${legend}</div>` : ""}
<script type="module">
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs";
await document.fonts.ready;
mermaid.initialize({ startOnLoad: false, securityLevel: "loose", theme: "base", fontFamily: '"Pretendard Variable", Pretendard, system-ui, sans-serif',
  themeCSS: ".edgeLabel, .edgeLabel p, .edgeLabel span { color: #e6ecf0; } .cluster-label span, .cluster-label p { color: #c9d3da; } .nodeLabel, .node .label, .node foreignObject div { color: #f3f6f8; } .flowchart-link { stroke-width: 1.6px; } .node rect, .node polygon, .node circle, .node path { stroke-width: 1.4px; }"
    // Edge labels get room on both sides, a tier's own name sits bold at its box's top-left, and a dashed
    // (not built yet) link is brighter and thicker than a solid one so it still reads on the dark card.
    + " .labelBkg:has(p) { background-color: #2a3640 !important; padding: 2px 12px; border-radius: 4px; } .cluster-label span, .cluster-label p { font-weight: 600; } .flowchart-link.edge-pattern-dotted { stroke: #d6e0e6 !important; stroke-width: 2.4px !important; stroke-dasharray: 8 6 !important; }",
  themeVariables: { background: "#0b0e10", primaryColor: "#1e2933", primaryBorderColor: "#3cc8ea", primaryTextColor: "#f3f6f8", textColor: "#e6ecf0", lineColor: "#b4c0c8", secondaryColor: "#26323c", tertiaryColor: "#1a232b", clusterBkg: "#111820", clusterBorder: "#44535e", edgeLabelBackground: "#2a3640", attributeBackgroundColorOdd: "#1e2933", attributeBackgroundColorEven: "#25313b", noteBkgColor: "#26323c", noteBorderColor: "#f0b429", noteTextColor: "#f3f6f8", fontSize: "20px" },
  flowchart: { useMaxWidth: false, wrappingWidth: 520, padding: 18, nodeSpacing: 46, rankSpacing: 64, subGraphTitleMargin: { top: 6, bottom: 10 } } });
await mermaid.run({ querySelector: ".diagram" });
const svg = document.querySelector("#art svg"); svg.removeAttribute("width"); svg.removeAttribute("height");
// A subgraph with a real name shows it at its box's top-left, clear of the links that enter at the top's middle.
for (const cluster of svg.querySelectorAll("g.cluster")) {
  const label = cluster.querySelector(":scope > g.cluster-label"), rect = cluster.querySelector(":scope > rect");
  if (!label || !rect || label.textContent.trim() === "") continue;
  const shift = label.transform.baseVal.consolidate();
  label.setAttribute("transform", "translate(" + (parseFloat(rect.getAttribute("x")) + 20) + ", " + (shift ? shift.matrix.f : 0) + ")");
}
const pre = document.querySelector("#art pre"); pre.replaceWith(svg);
document.body.dataset.done = "1";
</script></body></html>`;
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
await page.setContent(html, { waitUntil: "networkidle" });
await page.waitForSelector("body[data-done]", { timeout: 60000 });
const png = await page.screenshot();
await browser.close();
await sharp(png).webp({ quality: 88 }).toFile(out);
const m = await sharp(out).metadata();
console.log(out, m.width + "x" + m.height);
