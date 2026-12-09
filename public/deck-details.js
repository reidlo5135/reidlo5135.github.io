// The deck's project pages (src/components/Deck.astro): each work project's page body comes as a
// <template data-detail> after the project's slide, and this lays it out onto as many slides as it takes
// (jmkang 12-08: a project should not end after one slide). The words run down two columns, then on to
// the next slide; a diagram, a table or a picture takes the whole width. Then every slide is numbered
// again - the footers and the table of contents - since the count is only known now.
//
// When it is done the page says so on <html data-deck="ready">: scripts/portfolio-pdf.mjs waits for that
// before measuring and printing.

const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs";
const root = document.documentElement;
const site = root.dataset.site ?? location.origin;
const korean = root.lang !== "en";
const two = (number) => String(number).padStart(2, "0");

/** Headings, as the page's sections become in the deck (## → h4, ### → h5, #### → h6). */
const HEADING = "h4, h5, h6";

/**
 * A body's page parts that take the slide's whole width rather than a column: figures, parts that ask for
 * it ([data-deck-wide]: the header's figures, kept whole on one row; 01's problem · goal · constraint cards), and tables but a short two-column one
 * (a page's closing 기술 table), which reads well in a column and fills one.
 */
const isWide = (block) =>
    block.matches("figure, [data-deck-wide], ul.brief") ||
    (block.matches("table") &&
        !(block.rows.length <= 9 && Math.max(...[...block.rows].map((row) => row.cells.length)) <= 2 && heightInColumn(block) <= TALL_IN_COLUMN));

/** A column's width on a slide (Deck.astro: the body less the gap between the two, halved). */
const COLUMN_WIDTH = 815;
/**
 * A two-column table taller than this in a column (its cells long sentences: "뷰 / 하는 일") takes the whole
 * width instead: in a column it runs down most of the slide beside a near-empty other one.
 */
const TALL_IN_COLUMN = 380;

/** How tall a block is set at a column's width. */
function heightInColumn(block) {
    const probe = document.createElement("div");
    probe.style.width = `${COLUMN_WIDTH}px`;
    block.before(probe);
    probe.append(block);
    const height = block.getBoundingClientRect().height;
    probe.before(block);
    probe.remove();
    return height;
}

/**
 * How tightly a page body may be set (jmkang 12-08: no slide left half empty). Each project is laid out at
 * each density - the type a step smaller and closer each time, then the pictures lower (Deck.astro,
 * .slide.detail[data-density]) - and the layout that scores best is kept: fewest slides, each slide under half full counting extra, the
 * plainest density on a tie.
 */
const DENSITIES = [0, 1, 2, 3];
/** A slide filled less than this far down counts as half empty. */
const HALF = 0.5;
/** What one half-empty slide costs, in slides. */
const HALF_COST = 0.75;
/** How far over the two's average the slide before a half-empty last one may be held, tried in turn. */
const SHARES = [0.06, 0.02, 0.1, -0.02, 0.14];

/** A paragraph under a heading shorter than this is its lead line ("…는 다음과 같다"): it stays with what follows. */
const LEAD_LINE = 90;

/**
 * What introduces `node` in its column and must not part from it: the headings just above it, and - before
 * a list, a table or code - a short lead line between them and it.
 */
function leadOf(node) {
    const lead = [];
    let at = node.previousElementSibling;
    if (!node.matches("p") && at?.matches("p") && at.getBoundingClientRect().height < LEAD_LINE && at.previousElementSibling?.matches(HEADING)) {
        lead.unshift(at);
        at = at.previousElementSibling;
    }
    while (at?.matches(HEADING)) {
        lead.unshift(at);
        at = at.previousElementSibling;
    }
    return lead;
}

/** A table of this many rows or fewer is kept whole: cut, it reads as two small tables. */
const SHORT_TABLE = 5;

/** No page needs this many slides: past it the layout is going round in circles, so it stops loudly. */
const MOST_SLIDES = 60;

/** The page body taken out of its template, made ready to measure: off screen at a column's width. */
async function stageOf(template) {
    const stage = document.createElement("div");
    stage.className = "detail-prose detail-stage";
    stage.append(template.content.cloneNode(true));
    document.body.append(stage);

    // A part folded on the site (<details>: a page's whole timeline) prints open: paper cannot unfold it, and
    // Chrome lays a closed one out all the same (a spill), or it drops out unseen. Done first, so what was
    // inside is a part of the page like any other: its figures go wide, its tables split, its headings become
    // the deck's. The summary stays as the part's heading where it is one, otherwise it becomes one (an h4 here,
    // an h6 after the step below): a heading travels with the table or figure it names onto the next slide.
    for (const details of [...stage.querySelectorAll("details")].reverse()) {
        const summary = details.querySelector(":scope > summary");
        const parts = [...details.childNodes].filter((node) => node !== summary);
        if (summary !== null) {
            const heading = summary.querySelector(":scope > h2, :scope > h3, :scope > h4");
            if (heading !== null && summary.children.length === 1) {
                parts.unshift(heading);
            } else if (summary.textContent.trim() !== "") {
                const heading = document.createElement("h4");
                heading.append(...summary.childNodes);
                parts.unshift(heading);
            }
        }
        details.replaceWith(...parts);
    }

    // The page's sections sit under the project in the PDF's bookmarks: ## → h4, ### → h5, #### → h6.
    for (const heading of stage.querySelectorAll("h2, h3, h4")) {
        const level = Number(heading.tagName[1]);
        const moved = document.createElement(`h${level + 2}`);
        moved.className = `dh${level}`;
        moved.append(...heading.childNodes);
        heading.replaceWith(moved);
    }
    // A clip cannot play on paper: its poster stands in for it, as on the project's own slide.
    for (const video of stage.querySelectorAll("video")) {
        if (video.getAttribute("poster") === null) {
            video.remove();
            continue;
        }
        const image = document.createElement("img");
        image.src = video.getAttribute("poster");
        image.alt = "";
        video.replaceWith(image);
    }
    // The deck is dark: a screenshot's light version (for a light-themed browser) is left out.
    for (const source of stage.querySelectorAll('picture source[media*="light"]')) source.remove();
    // A picture alone in a paragraph is a figure of its own; every picture takes the slide's width.
    for (const image of stage.querySelectorAll(":scope > p > img:only-child")) {
        if (image.parentElement.textContent.trim() !== "") continue;
        const figure = document.createElement("figure");
        image.parentElement.replaceWith(figure);
        figure.append(image);
    }
    for (const figure of stage.querySelectorAll(":scope > figure")) figure.classList.add("detail-picture");
    for (const code of stage.querySelectorAll("pre > code.language-mermaid")) {
        const figure = document.createElement("figure");
        figure.className = "mermaid";
        figure.textContent = code.textContent ?? "";
        code.parentElement.replaceWith(figure);
    }
    for (const rule of stage.querySelectorAll(":scope > hr")) rule.remove();
    // A section the page has not written yet (only its heading) is left out of the deck.
    for (const heading of [...stage.querySelectorAll(":scope > h4, :scope > h5")]) {
        const after = heading.nextElementSibling;
        const level = Number(heading.tagName[1]);
        if (after === null || (after.matches("h4, h5, h6") && Number(after.tagName[1]) <= level)) heading.remove();
    }
    // Off screen a lazy picture never loads; every picture is needed now, to measure it.
    for (const image of stage.querySelectorAll("img")) image.loading = "eager";
    // Links in a PDF must be whole URLs.
    for (const link of stage.querySelectorAll("a[href]")) link.href = new URL(link.getAttribute("href"), site).href;
    // Nothing may stay hidden or clickable in a body: a hidden block measures 0 × 0, past the spill check, and
    // would drop out of the PDF without a word; a button prints as dead UI.
    const hidden = stage.querySelector('details, dialog, button, [role="tabpanel"], [hidden]:not(.thumb *)');
    if (hidden !== null) throw new Error(`${template.dataset.detail}: a hidden or interactive part is left in the page body (${hidden.tagName.toLowerCase()})`);
    window.deckJoin?.(stage);
    return stage;
}

/** Draws the diagrams of every stage at once, in the deck's dark colors. */
async function drawDiagrams() {
    if (document.querySelector(".detail-stage figure.mermaid") === null) return;
    const { default: mermaid } = await import(MERMAID_URL);
    mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        fontFamily: "Pretendard, \"DejaVu Sans\", system-ui, sans-serif",
        flowchart: { htmlLabels: true },
        themeCSS: ".edgeLabel, .edgeLabel p, .edgeLabel span { color: #e6ecf0; } .cluster-label span, .cluster-label p { color: #c9d3da; } .nodeLabel, .node .label, .node foreignObject div { color: #f3f6f8; } .flowchart-link { stroke-width: 1.6px; } .node rect, .node polygon, .node circle, .node path { stroke-width: 1.4px; } .labelBkg:has(p) { background-color: #2a3640 !important; padding: 1px 8px; border-radius: 4px; }",
        themeVariables: {
            fontSize: "15px",
            background: "#0b0e10",
            primaryColor: "#1e2933",
            primaryBorderColor: "#3cc8ea",
            primaryTextColor: "#f3f6f8",
            textColor: "#e6ecf0",
            lineColor: "#b4c0c8",
            secondaryColor: "#26323c",
            tertiaryColor: "#1a232b",
            clusterBkg: "#111820",
            clusterBorder: "#44535e",
            edgeLabelBackground: "#2a3640",
            attributeBackgroundColorOdd: "#1e2933",
            attributeBackgroundColorEven: "#25313b",
            noteBkgColor: "#26323c",
            noteBorderColor: "#f0b429",
            noteTextColor: "#f3f6f8",
        },
    });
    await mermaid.run({ querySelector: ".detail-stage figure.mermaid", suppressErrors: true });
    // A diagram is drawn at most at its own size and scaled down to the slide's width.
    for (const svg of document.querySelectorAll(".detail-stage figure.mermaid svg")) {
        const natural = parseFloat(svg.style.maxWidth) || svg.getBoundingClientRect().width;
        svg.dataset.natural = String(natural);
        svg.style.maxWidth = "100%";
        svg.style.width = `${natural}px`;
        svg.style.height = "auto";
    }
}

/** A new slide after `after`, in the project slide's frame: its sky, its bars, a body that must fit. */
function slideAfter(project, after, id, density) {
    const slide = project.cloneNode(false);
    slide.className = "slide detail";
    slide.id = id;
    if (density > 0) slide.dataset.density = String(density);
    slide.append(project.querySelector(".sky").cloneNode(true));
    const head = project.querySelector("header.bar").cloneNode(true);
    for (const h1 of head.querySelectorAll("h1")) {
        const span = document.createElement("span");
        span.append(...h1.childNodes);
        h1.replaceWith(span);
    }
    slide.append(head);
    const body = project.querySelector(".body").cloneNode(false);
    const page = document.createElement("div");
    page.className = "detail-page";
    const eyebrow = document.createElement("p");
    eyebrow.className = "label detail-eyebrow";
    // Its words now, so the room under it is measured right; the numbers are filled in once all are laid out.
    eyebrow.textContent = "\u00a0";
    const flow = document.createElement("div");
    flow.className = "detail-flow detail-prose";
    page.append(eyebrow, flow);
    body.append(page);
    slide.append(body, project.querySelector("footer.bar").cloneNode(true));
    after.after(slide);
    return { slide, flow, eyebrow };
}

/**
 * Lays one page body out onto slides after its project's slide; returns the slides. `cap` holds one slide
 * (by its index) to part of its height, so what is left over is shared with the last slide (layOutBest).
 */
function layOut(project, stage, density, cap) {
    const pages = [];
    let page;
    let columns; // the two columns the words are going into on this slide, and which one is being filled
    const capped = () => cap !== undefined && pages.length - 1 === cap.page;
    const fits = () => page.flow.scrollHeight <= page.flow.clientHeight + 1 && (!capped() || fillOf(page) <= cap.fill);
    const turn = () => {
        if (pages.length >= MOST_SLIDES) throw new Error(`${project.id}: more than ${MOST_SLIDES} slides - the layout does not converge`);
        page = slideAfter(project, pages.at(-1)?.slide ?? project, `${project.id}-${pages.length + 1}`, density);
        pages.push(page);
        columns = undefined;
    };
    const column = () => {
        if (columns === undefined) {
            const row = document.createElement("div");
            row.className = "detail-cols";
            const left = document.createElement("div");
            const right = document.createElement("div");
            left.className = right.className = "detail-col";
            row.append(left, right);
            page.flow.append(row);
            columns = { row, list: [left, right], at: 0 };
        }
        return columns.list[columns.at];
    };
    /** The headings that end a column, with nothing under them yet (a ## and the ### just under it, say). */
    const trailingHeadings = (from) => {
        const run = [];
        for (let last = from.lastElementChild; last !== null && last.matches(HEADING); last = last.previousElementSibling) run.unshift(last);
        return run;
    };
    /** On to the next column: the right one, or the left one of a new slide. Headings left last go along. */
    const next = (led = false) => {
        const from = column();
        // Headings left last go along; so does a short lead line under them where `led` says what moves on
        // is a list, table or code it introduces ("규모" · "…기준으로 집계한 수치다." · the figures).
        const tail = from.lastElementChild;
        const lead = led && tail?.matches("p") && tail.getBoundingClientRect().height < LEAD_LINE ? leadOf(tail) : [];
        const stranded = lead.length > 0 ? [...lead, tail] : trailingHeadings(from);
        // Only headings in the left column: the right one is no taller, so on to a new slide.
        if (columns.at === 0 && !(stranded.length > 0 && stranded.length === from.childElementCount)) columns.at = 1;
        else turn();
        column().append(...stranded);
    };
    /**
     * Whether what was just added is alone in a column of the slide's whole height - but for the headings
     * that came along with it: moving on cannot help.
     */
    const alone = () => {
        const kids = [...column().children];
        return columns.row === page.flow.firstElementChild && kids.slice(0, -1).every((kid) => kid.matches(HEADING));
    };

    /**
     * Puts a node at the end of the column, moving on a column at a time until it fits. Where it does not
     * fit even alone in a column of the whole height it stays there (and the print names the slide).
     */
    const put = (node) => {
        for (;;) {
            column().append(node);
            if (fits() || alone()) return;
            node.remove();
            next(node.matches("ul, ol, table, pre"));
        }
    };

    /**
     * Where a cut would leave fewer than `parts.keep` units of a split block on one side (a table's last row
     * alone atop a slide, say), the units just before the cut go on with it: none at all where the block
     * has only just started, else as many as the other side needs while this side keeps as many. `placed`
     * units are in the part so far, `index` is the one that did not fit. Returns the units taken out.
     */
    const carried = (parts, part, index, placed, first) => {
        const keep = parts.keep ?? 1;
        if (keep <= 1) return [];
        const rest = parts.units.length - index;
        let back = 0;
        if (first && placed < keep) back = placed;
        else if (rest < keep && placed - (keep - rest) >= keep) back = keep - rest;
        const moving = parts.units.slice(index - back, index);
        for (const unit of [...moving].reverse()) parts.remove(part, unit);
        return moving;
    };

    /** A block in the columns; a list, a table or code longer than the room goes on piece by piece. */
    const placeInColumn = (block) => {
        column().append(block);
        if (fits()) return;
        block.remove();
        const parts = splitter(block);
        if (parts === undefined) {
            put(block);
            return;
        }
        let part = parts.make();
        column().append(part);
        let placed = 0;
        for (const [index, unit] of parts.units.entries()) {
            parts.add(part, unit);
            if (fits()) {
                placed += 1;
                continue;
            }
            parts.remove(part, unit);
            const moving = [...carried(parts, part, index, placed, part.isConnected && placed === index), unit];
            const started = !parts.empty(part);
            if (!started) part.remove();
            for (;;) {
                next(!started);
                part = parts.make();
                column().append(part);
                for (const one of moving) parts.add(part, one);
                if (fits() || alone()) break;
                for (const one of [...moving].reverse()) parts.remove(part, one);
                part.remove();
            }
            placed = moving.length;
        }
    };

    /**
     * A whole-width row on to a new slide, with what introduces it rather than leave that ending this one:
     * the headings just above it, or headings and the short lead line under them ("…총 7개의 뷰로 구성된다.").
     */
    const carryOn = (row) => {
        row.remove();
        const before = page.flow.lastElementChild;
        const last = before?.matches(".detail-cols") ? [...before.querySelectorAll(".detail-col")].reverse().find((col) => col.childElementCount > 0) : undefined;
        let lead = last === undefined ? [] : trailingHeadings(last);
        const tail = last?.lastElementChild;
        if (lead.length === 0 && tail?.matches("p") && tail.getBoundingClientRect().height < LEAD_LINE) {
            const above = leadOf(tail);
            if (above.length > 0) lead = [...above, tail];
        }
        turn();
        if (lead.length > 0) {
            column().append(...lead);
            if (before.querySelector(".detail-col > *") === null) before.remove();
            columns = undefined;
        }
        page.flow.append(row);
    };

    /** A whole-width block under what is on the slide, or atop a new one; a picture shrinks to the room. */
    const placeWide = (block) => {
        // The headings that end the words above it are its own (a "구성" over its diagram): they come out of
        // the column and stand over it, across the same width (a lead line under them stays in the column:
        // moved too, it makes the part taller and sends more of them on to a slide of their own). The words
        // above are then done: shared out over both columns now, as they will print, so the room under them
        // is measured right.
        const above = page.flow.lastElementChild;
        let titles = [];
        if (above?.matches(".detail-cols")) {
            const last = [...above.querySelectorAll(":scope > .detail-col")].reverse().find((col) => col.childElementCount > 0);
            titles = last === undefined ? [] : trailingHeadings(last);
            for (const title of titles) title.remove();
            if (above.querySelector(".detail-col > *") === null) above.remove();
            else balance(above);
        }
        columns = undefined;
        const row = document.createElement("div");
        row.className = "detail-wide";
        row.append(...titles);
        // How full the slide is without it: moving it on would leave this one half empty.
        const before = page.flow.childElementCount > 0 ? fillOf(page) : 1;
        row.append(block);
        page.flow.append(row);
        if (fits()) return;
        // Only a figure's picture or diagram may shrink: an icon in a table is not what overflows.
        const graphic = block.matches("table") ? null : block.matches("img, svg") ? block : block.querySelector("svg, img");
        const drawn = graphic?.style.cssText ?? "";
        const natural = Number(graphic?.dataset.natural ?? 0);
        /** Draws the picture or diagram smaller by what spills; false where it would lose over `most` of its height. */
        const shrink = (most) => {
            if (graphic === null) return false;
            const over = page.flow.scrollHeight - page.flow.clientHeight;
            const height = graphic.getBoundingClientRect().height;
            if (over > height * most) return false;
            graphic.style.height = `${Math.floor(height - over - 2)}px`;
            graphic.style.width = "auto";
            // Never past its own size (a diagram's svg is otherwise as wide as the slide).
            graphic.style.maxWidth = natural > 0 ? `min(100%, ${natural}px)` : "100%";
            return fits();
        };
        // Room for most of it under the words: a little smaller rather than a new slide. Where moving it on
        // would leave this slide half empty, a diagram (drawn in lines, it reads smaller) may lose up to half
        // its height and a picture two fifths.
        if (shrink(0.25)) return;
        if (graphic !== null) graphic.style.cssText = drawn;
        if (graphic !== null && before < HALF && shrink(graphic.matches("svg") ? 0.5 : 0.4)) return;
        if (graphic !== null) graphic.style.cssText = drawn;
        // A long table starts here when a good part of the slide is left, and goes on over the next.
        const room = page.flow.getBoundingClientRect().bottom - row.getBoundingClientRect().top;
        const splitHere = block.matches("table") && room > page.flow.clientHeight * 0.3;
        if (row !== page.flow.firstElementChild && !splitHere) {
            carryOn(row);
            if (fits()) return;
        }
        if (graphic !== null) {
            shrink(1);
            return;
        }
        const parts = splitter(block);
        if (parts === undefined) return;
        block.remove();
        let part = parts.make();
        row.append(part);
        let placed = 0;
        for (const [index, unit] of parts.units.entries()) {
            parts.add(part, unit);
            if (fits()) {
                placed += 1;
                continue;
            }
            parts.remove(part, unit);
            const moving = [...carried(parts, part, index, placed, placed === index), unit];
            if (parts.empty(part)) {
                // Not even its first rows went in: no header-only table left behind; it starts on the next
                // slide with what introduces it.
                carryOn(part.parentElement);
            } else {
                turn();
                const again = document.createElement("div");
                again.className = "detail-wide";
                page.flow.append(again);
                part = parts.make();
                again.append(part);
            }
            for (const one of moving) parts.add(part, one);
            placed = moving.length;
        }
    };

    turn();
    for (const block of [...stage.children]) {
        if (isWide(block)) placeWide(block);
        else placeInColumn(block);
    }
    for (const { flow } of pages) {
        for (const row of [...flow.querySelectorAll(".detail-cols")]) {
            if (row.querySelector(".detail-col > *") === null) row.remove();
            else balance(row);
        }
    }
    // A slide left with nothing on it (its last heading went along to the next) goes.
    for (const empty of pages.filter((one) => one.flow.childElementCount === 0)) empty.slide.remove();
    return pages.filter((one) => one.flow.childElementCount > 0);
}

/** How far down its slide a page's words and figures reach, from 0 to 1. */
function fillOf({ flow }) {
    const top = flow.getBoundingClientRect().top;
    let bottom = top;
    for (const part of flow.querySelectorAll(".detail-col > *, .detail-wide > *")) bottom = Math.max(bottom, part.getBoundingClientRect().bottom);
    return (bottom - top) / flow.clientHeight;
}

/** A layout's cost: its slides, and each one under half full again in part. */
const scoreOf = (pages) => pages.length + HALF_COST * pages.filter((page) => fillOf(page) < HALF).length;

/** How much larger than drawn a diagram may grow to fill its slide (its words would otherwise loom). */
const DIAGRAM_GROWTH = 1.45;
/** Room under a slide's content smaller than this is left alone. */
const ROOM_LEFT = 24;

/**
 * Pictures and diagrams grown into the room left at the foot of their slide (jmkang 12-09: a screen shot
 * alone on a slide sat small over a wide empty band). Once the layout is chosen - so the count of slides
 * never changes - each figure on a slide, top to bottom, takes as much of what is left as its width
 * allows: a picture up to the slide's width, a diagram up to DIAGRAM_GROWTH of its size. Never so that
 * the slide spills.
 */
function grow(pages) {
    for (const page of pages) {
        const { flow } = page;
        const spills = () => flow.scrollHeight > flow.clientHeight + 1;
        const graphics = [...flow.querySelectorAll(".detail-wide figure img, .detail-wide figure svg, .detail-wide > img, .detail-wide > svg")].filter(
            (graphic) => graphic.closest("table") === null && graphic.parentElement.closest("svg") === null,
        );
        for (const graphic of graphics) {
            const room = (1 - fillOf(page)) * flow.clientHeight;
            if (room < ROOM_LEFT || spills()) break;
            const box = graphic.getBoundingClientRect();
            if (box.height < 1 || box.width < 1) continue;
            const aspect = graphic.matches("img") && graphic.naturalHeight > 0 ? graphic.naturalWidth / graphic.naturalHeight : box.width / box.height;
            const across = graphic.closest(".detail-wide").getBoundingClientRect().width;
            let most = across / aspect;
            if (graphic.matches("svg")) most = Math.min(most, box.height * DIAGRAM_GROWTH);
            let height = Math.floor(Math.min(most, box.height + room));
            if (height <= box.height + 2) continue;
            const drawn = graphic.style.cssText;
            const draw = (tall) => {
                graphic.style.height = `${tall}px`;
                graphic.style.width = `${Math.floor(tall * aspect)}px`;
                graphic.style.maxHeight = "none";
                graphic.style.maxWidth = "100%";
            };
            draw(height);
            // A caption that now wraps differently, or a row that grew past the room: back off by what spills.
            for (let tries = 0; spills() && tries < 6; tries += 1) {
                height = Math.floor(height - (flow.scrollHeight - flow.clientHeight) - 2);
                if (height <= box.height) break;
                draw(height);
            }
            if (spills() || height <= box.height) graphic.style.cssText = drawn;
        }
    }
}

/** Each picture loaded (or given up on after 20 s - it is then measured at the size it has). */
const settled = (image) =>
    image.complete ? null : Promise.race([image.decode().catch(() => null), new Promise((done) => setTimeout(done, 20_000))]);

/** One layout of a copy of the prepared page body. */
async function layOutCopy(project, prepared, density, cap) {
    const stage = prepared.cloneNode(true);
    document.body.append(stage);
    await Promise.all([...stage.querySelectorAll("img")].map(settled));
    const pages = layOut(project, stage, density, cap);
    stage.remove();
    return pages;
}

/**
 * A page body laid out at each density, the best kept (DENSITIES). The prepared stage is copied for each
 * try, since a layout takes the parts it places away from it.
 */
async function layOutBest(project, prepared) {
    let best;
    for (const density of DENSITIES) {
        let pages = await layOutCopy(project, prepared, density);
        // A last slide under half full: the slide before it is held to part of its height, so what spills over
        // shares the last one - two slides more than half full rather than one full and one nearly empty.
        // Several holds are tried, from about the two's average up (SHARES); the one that leaves the fuller of
        // the two emptier slides is kept, and only where it keeps the count of slides.
        if (pages.length >= 2 && fillOf(pages.at(-1)) < HALF) {
            const average = (fillOf(pages.at(-2)) + fillOf(pages.at(-1))) / 2;
            const lowOf = (laid) => Math.min(fillOf(laid.at(-2)), fillOf(laid.at(-1)));
            for (const step of SHARES) {
                const fill = Math.min(0.95, Math.max(HALF + 0.02, average + step));
                const shared = await layOutCopy(project, prepared, density, { page: pages.length - 2, fill });
                if (shared.length === pages.length && lowOf(shared) > lowOf(pages)) {
                    for (const page of pages) page.slide.remove();
                    pages = shared;
                } else {
                    for (const page of shared) page.slide.remove();
                }
                if (lowOf(pages) >= HALF) break;
            }
        }
        const score = scoreOf(pages);
        if (best === undefined || score < best.score) {
            for (const page of best?.pages ?? []) page.slide.remove();
            best = { pages, score };
        } else {
            for (const page of pages) page.slide.remove();
        }
    }
    return best.pages;
}

/**
 * Shares a row's words out over its two columns, in reading order, so both end at about the same height:
 * a row left with its right column short or empty (what came next took the whole width, or went on to the
 * next slide) would otherwise leave a hole beside the left one. Parts move from the end of the left column
 * to the top of the right one while that lowers the row - a part with the headings and lead line over it,
 * a long list item by item - and never so that the slide spills.
 */
function balance(row) {
    const [left, right] = row.querySelectorAll(":scope > .detail-col");
    const flow = row.closest(".detail-flow");
    const spills = () => flow !== null && flow.scrollHeight > flow.clientHeight + 1;
    // Headings alone on the right (they head what comes next) count as an empty column: they go back to the
    // end of the left one, and over again with the words below.
    if (right.childElementCount > 0 && [...right.children].every((kid) => kid.matches(HEADING))) left.append(...right.children);
    // How far down a column's words reach (the columns themselves stretch to the row's height).
    const height = (col) => (col.lastElementChild === null ? 0 : col.lastElementChild.getBoundingClientRect().bottom - col.getBoundingClientRect().top);
    const tall = () => Math.max(height(left), height(right));
    for (;;) {
        const last = left.lastElementChild;
        if (last === null) break;
        const group = last.matches(HEADING) ? [last] : [...leadOf(last), last];
        // The left column keeps something more than headings.
        const stays = [...left.children].slice(0, left.childElementCount - group.length);
        if (stays.some((kid) => !kid.matches(HEADING))) {
            const was = tall();
            right.prepend(...group);
            if (tall() < was - 1 && !spills()) continue;
            left.append(...group);
        }
        if (last.matches("ul, ol")) splitList(last, left, right, tall, spills);
        break;
    }
    // A heading does not end the left column: it goes over with what it heads, room allowing.
    while (left.childElementCount > 1 && left.lastElementChild.matches(HEADING)) {
        const heading = left.lastElementChild;
        right.prepend(heading);
        if (spills()) {
            left.append(heading);
            break;
        }
    }
}

/**
 * A list ending the left column, shared with the right one item by item: the last items go to the top of
 * the right column, as many as lower the row most, at least two on each side.
 */
function splitList(list, left, right, tall, spills) {
    const items = [...list.children];
    if (items.length < 4) return;
    const ordered = list.matches("ol");
    const start = Number(list.getAttribute("start") ?? 1);
    const rest = list.cloneNode(false);
    right.prepend(rest);
    let best = { moved: 0, height: tall() };
    for (let moved = 1; moved <= items.length - 2; moved += 1) {
        rest.prepend(items[items.length - moved]);
        if (spills()) break;
        if (moved >= 2 && tall() < best.height - 1) best = { moved, height: tall() };
    }
    // Back to the best share.
    for (const item of [...rest.children].slice(0, rest.childElementCount - best.moved)) list.append(item);
    if (best.moved === 0) {
        rest.remove();
        return;
    }
    if (ordered) rest.setAttribute("start", String(start + list.childElementCount));
}

/** How a block longer than its room is cut: a list by its items, a table by its rows, code by its lines. */
function splitter(block) {
    if (block.matches("ul, ol")) {
        const start = Number(block.getAttribute("start") ?? 1);
        let count = 0;
        return {
            // No item left alone at the foot of a column, nor carried alone to the next; a decision card
            // (ul.adr: question, alternatives, reason, trade-off) is never cut at all.
            keep: block.matches("ul.adr") ? block.childElementCount : 2,
            units: [...block.children],
            make: () => {
                const list = block.cloneNode(false);
                if (block.matches("ol")) list.setAttribute("start", String(start + count));
                return list;
            },
            add: (list, item) => {
                list.append(item);
                count += 1;
            },
            remove: (list, item) => {
                item.remove();
                count -= 1;
            },
            empty: (list) => list.childElementCount === 0,
        };
    }
    if (block.matches("table") && block.tBodies.length === 1) {
        return {
            // A table is never cut leaving one row alone on either side, and a short one is never cut at all.
            keep: block.tBodies[0].rows.length <= SHORT_TABLE ? block.tBodies[0].rows.length : 2,
            units: [...block.tBodies[0].rows],
            make: () => {
                const table = block.cloneNode(false);
                if (block.tHead !== null) table.append(block.tHead.cloneNode(true));
                table.append(document.createElement("tbody"));
                return table;
            },
            add: (table, row) => table.tBodies[0].append(row),
            remove: (table, row) => row.remove(),
            empty: (table) => table.tBodies[0].rows.length === 0,
        };
    }
    // Highlighted code (Shiki: a span.line per line) is cut by its line elements, so it keeps its colors.
    const highlighted = block.matches("pre") ? block.querySelector(":scope > code") : null;
    if (highlighted !== null && highlighted.querySelector(":scope > .line") !== null) {
        return {
            units: [...highlighted.querySelectorAll(":scope > .line")],
            make: () => {
                const pre = block.cloneNode(false);
                pre.append(highlighted.cloneNode(false));
                return pre;
            },
            add: (pre, line) => {
                const code = pre.firstElementChild;
                if (code.childNodes.length > 0) code.append("\n");
                code.append(line);
            },
            remove: (pre, line) => {
                const before = line.previousSibling;
                line.remove();
                if (before?.nodeType === Node.TEXT_NODE) before.remove();
            },
            empty: (pre) => pre.firstElementChild.childElementCount === 0,
        };
    }
    if (block.matches("pre")) {
        const code = block.querySelector("code");
        const lines = (code ?? block).textContent.replace(/\n$/, "").split("\n");
        return {
            units: lines,
            make: () => {
                const pre = block.cloneNode(false);
                const inner = code === null ? pre : pre.appendChild(code.cloneNode(false));
                inner.textContent = "";
                return pre;
            },
            add: (pre, line) => {
                const inner = pre.querySelector("code") ?? pre;
                inner.textContent = inner.textContent === "" ? line : `${inner.textContent}\n${line}`;
            },
            remove: (pre, line) => {
                const inner = pre.querySelector("code") ?? pre;
                inner.textContent = inner.textContent.slice(0, Math.max(0, inner.textContent.length - line.length - 1));
            },
            empty: (pre) => (pre.querySelector("code") ?? pre).textContent === "",
        };
    }
    return undefined;
}

/** Numbers every slide again: its footer, and each number in the table of contents and on the cards. */
function renumber() {
    const slides = [...document.querySelectorAll("section.slide")];
    const numberOf = new Map(slides.map((slide, index) => [slide.id, index + 1]));
    slides.forEach((slide, index) => {
        slide.dataset.slide = String(index + 1);
        const page = slide.querySelector("[data-page]");
        if (page !== null) page.textContent = `${two(index + 1)} / ${two(slides.length)}`;
    });
    for (const mark of document.querySelectorAll("[data-to]")) {
        const number = numberOf.get(mark.dataset.to);
        if (number !== undefined) mark.textContent = two(number);
    }
}

try {
    const templates = [...document.querySelectorAll("template[data-detail]")];
    if (templates.length > 0) {
        await document.fonts.ready;
        const stages = await Promise.all(templates.map((template) => stageOf(template)));
        await drawDiagrams();
        await Promise.all([...document.querySelectorAll(".detail-stage img")].map(settled));
        for (const [index, template] of templates.entries()) {
            const project = document.getElementById(template.dataset.detail);
            if (project === null) continue;
            const pages = await layOutBest(project, stages[index]);
            grow(pages);
            pages.forEach((page, at) => {
                page.eyebrow.textContent = `${template.dataset.title} · ${korean ? "프로젝트 상세" : "Project page"} ${at + 1} / ${pages.length}`;
            });
            stages[index].remove();
        }
        renumber();
        // Only the slides stay: what the diagram library leaves in the page would print as a blank last page.
        for (const stray of [...document.body.children]) if (!stray.matches("section, script, template, style, link")) stray.remove();
    }
    root.dataset.deck = "ready";
} catch (error) {
    // Said on the page, so the print stops rather than ship a deck without its project pages.
    console.error("[deck] project pages not laid out:", error);
    root.dataset.deckError = String(error instanceof Error ? error.message : error);
    root.dataset.deck = "failed";
}
