// A mermaid diagram as a 16:10 card picture (2160x1350) in the site's diagram colors, for a work card's shots.
// node scripts/diagram-card.mjs scripts/diagrams/<name>.mmd public/projects/<slug>/<name>.webp side|top "<title html>" "<sub html>"
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import sharp from "sharp";
const [src, out, layout, title, sub = ""] = process.argv.slice(2);
const code = readFileSync(src, "utf8").replace(/&/g, "&amp;").replace(/</g, "&lt;");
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
p{margin:${side ? 22 : 10}px 0 0;font-size:${side ? 22 : 20}px;line-height:1.55;color:#93a0a9}
#art{flex:1 1 auto;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center}
#art svg{width:100%!important;height:100%!important;max-width:none!important}
</style></head><body><div id="frame"><div id="head"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div id="art"><pre class="diagram">${code}</pre></div></div>
<script type="module">
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs";
await document.fonts.ready;
mermaid.initialize({ startOnLoad: false, securityLevel: "loose", theme: "base", fontFamily: '"Pretendard Variable", Pretendard, system-ui, sans-serif',
  themeVariables: { background: "#0b0e10", primaryColor: "#12161a", primaryBorderColor: "#04b8e1", primaryTextColor: "#e9eef1",
  lineColor: "#93a0a9", secondaryColor: "#1a2026", tertiaryColor: "#12161a", clusterBkg: "#0f1418", clusterBorder: "#2a343c", edgeLabelBackground: "#1a2026", fontSize: "20px" },
  flowchart: { useMaxWidth: false, wrappingWidth: 520, padding: 18, nodeSpacing: 46, rankSpacing: 64 } });
await mermaid.run({ querySelector: ".diagram" });
const svg = document.querySelector("#art svg"); svg.removeAttribute("width"); svg.removeAttribute("height");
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
