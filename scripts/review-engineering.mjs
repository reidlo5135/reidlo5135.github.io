// Public web regression review. All images and findings stay in ignored output/.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {FIELDS, KINDS, STUDIES, engineeringPath} from '../src/engineering.ts';
import {launchBrowser} from './portfolio-pdf.mjs';

const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4339';
const out = new URL('../output/engineering-ia-review/web/', import.meta.url);
await mkdir(out, {recursive:true});
const browser = await launchBrowser();
const findings = [];
let combinations = 0;
try {
    for (const [device, viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]) {
        for (const lang of ['ko','en']) {
            for (const surface of ['home','index']) {
                const page = await browser.newPage({viewport,reducedMotion:'reduce'});
                const errors = [];
                page.on('pageerror', error => errors.push(error.message));
                const prefix = lang === 'ko' ? '/' : '/en/';
                const response = await page.goto(`${origin}${surface === 'home' ? prefix : engineeringPath(lang)}`,{waitUntil:'networkidle'});
                assert(response?.ok(), `${device}/${lang}/${surface}: HTTP`);
                await page.evaluate(() => document.fonts.ready);
                const collection = page.locator('[data-study-collection]');
                assert.equal(await collection.count(),1);
                const cards = collection.locator('[data-study-field]');
                assert.equal(await cards.count(),18);
                const hrefs = await cards.locator('a.study-card').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
                assert.deepEqual(hrefs,STUDIES.map(study=>engineeringPath(lang,study.slug)));
                assert.equal(new Set(hrefs).size,18);
                for (const kind of ['all',...Object.keys(KINDS)]) {
                    for (const field of ['all',...Object.keys(FIELDS)]) {
                        await collection.locator(`[data-kind-filter="${kind}"]`).click();
                        await collection.locator(`[data-field="${field}"]`).click();
                        const expected = STUDIES.filter(study=>(kind==='all'||study.kind===kind)&&(field==='all'||study.field===field));
                        const shown = collection.locator('[data-study-field]:visible');
                        assert.equal(await shown.count(),expected.length,`${device}/${lang}/${surface}/${kind}/${field}`);
                        assert.deepEqual(await shown.locator('a').evaluateAll(links=>links.map(link=>link.getAttribute('href'))),expected.map(study=>engineeringPath(lang,study.slug)));
                        assert.equal(await collection.locator('[data-kind-filter][aria-pressed="true"]').count(),1);
                        assert.equal(await collection.locator('[data-field][aria-pressed="true"]').count(),1);
                        assert.equal(await collection.locator('[data-empty]').isVisible(),expected.length===0);
                        assert.equal(await collection.locator('[data-case-count]').textContent(),lang==='ko'?`전체 18개 중 ${expected.length}개 사례`:`${expected.length} of 18 case studies`);
                        combinations++;
                    }
                }
                await collection.locator('[data-kind-filter="all"]').click();
                await collection.locator('[data-field="all"]').click();
                const keyboard = collection.locator('[data-kind-filter="failure"]');
                await keyboard.focus();
                await keyboard.press('Enter');
                assert.equal(await keyboard.getAttribute('aria-pressed'),'true');
                const backend = collection.locator('[data-field="backend"]');
                await backend.focus();
                await backend.press('Space');
                assert.equal(await cards.locator('a:visible').count(),1);
                await page.screenshot({animations:'disabled',path:new URL(`${device}-${lang}-${surface}-combined-filter.png`,out).pathname});
                await collection.locator('[data-field="quality"]').click();
                assert(await collection.locator('[data-empty]').isVisible());
                await page.screenshot({animations:'disabled',path:new URL(`${device}-${lang}-${surface}-empty.png`,out).pathname});
                await collection.locator('[data-kind-filter="all"]').click();
                await collection.locator('[data-field="all"]').click();
                const layout = await collection.evaluate(element=>{
                    const grid=element.querySelector('.studies');
                    const visible=[...grid.children].filter(card=>!card.hidden);
                    return {
                        columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
                        overflow:document.documentElement.scrollWidth>innerWidth+1,
                        labels:visible.every(card=>{
                            const meta=card.querySelector('.meta').getBoundingClientRect();
                            const label=card.querySelector('[data-kind]').getBoundingClientRect();
                            const field=card.querySelector('.field').getBoundingClientRect();
                            return label.right<=meta.right+1&&label.left>=field.right-1&&label.bottom<=meta.bottom+1;
                        }),
                        titles:visible.every(card=>{const r=card.querySelector('h2,h4').getBoundingClientRect();return r.width>0&&r.height>0;}),
                    };
                });
                assert.equal(layout.columns,device==='desktop'?2:1);
                assert.equal(layout.overflow,false);
                assert(layout.labels&&layout.titles,'metadata or title layout');
                await collection.locator('.studies').screenshot({animations:'disabled',path:new URL(`${device}-${lang}-${surface}-cards.png`,out).pathname});
                let headings;
                if (surface==='home') {
                    const panel=page.locator('#how-i-work');
                    const expected=lang==='ko'?['설계 원칙','AI 협업','테스트','문제 해결과 극복 경험']:['Design Principles','Working with AI','Testing','Problems Solved & Overcome'];
                    headings=await panel.locator('h3.way-title').evaluateAll(items=>items.map(item=>({text:item.textContent,color:getComputedStyle(item).color,size:getComputedStyle(item).fontSize,weight:getComputedStyle(item).fontWeight})));
                    assert.deepEqual(headings.map(h=>h.text),expected);
                    assert(headings.every(h=>h.color===headings[0].color&&h.size==='25px'&&h.weight==='700'));
                    const nav=page.locator(`.sidebar a[href="${prefix}#how-i-work"] + ul a`);
                    assert.deepEqual((await nav.allTextContents()).map(text=>text.trim()),expected);
                    assert.equal(await panel.locator('.chain-notes > li').count(),6);
                    assert.equal(await panel.locator('#how-spec .principle').count(),4);
                    assert.equal(await panel.locator('#how-ai .principle').count(),4);
                    assert.equal(await panel.locator('#how-testing .principle').count(),4);
                    assert.equal(await panel.locator('.ai-cards').evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length),device==='desktop'?2:1);
                    for (const id of ['how-spec','how-ai','how-testing','troubleshooting']) {
                        // The existing mobile sidebar hides submenus; direct anchors remain available.
                        if (device==='desktop') {
                            const menu=page.locator(`.sidebar a[href="${prefix}#${id}"]`);
                            await menu.click();
                            await page.waitForFunction(href=>document.querySelector(`.sidebar a[href="${href}"]`)?.getAttribute('aria-current')==='location',`${prefix}#${id}`);
                        } else {
                            await page.goto(`${origin}${prefix}#${id}`,{waitUntil:'networkidle'});
                            await page.evaluate(() => document.fonts.ready);
                        }
                        await page.waitForFunction(id=>Math.abs(document.getElementById(id).getBoundingClientRect().top-24)<2,id);
                        await page.screenshot({animations:'disabled',path:new URL(`${device}-${lang}-${id}.png`,out).pathname});
                    }
                    for (const id of ['how-spec','how-ai','how-testing','troubleshooting','failures']) {
                        await page.goto(`${origin}${prefix}#${id}`,{waitUntil:'networkidle'});
                        const target=page.locator(`#${id}`);
                        assert.equal(await target.count(),1);
                        assert(Math.abs((await target.boundingBox()).y)<100,`anchor ${id}`);
                    }
                }
                // The entire card, including its blank padding, navigates to its study.
                await page.goto(`${origin}${surface==='home'?prefix:engineeringPath(lang)}`,{waitUntil:'networkidle'});
                const first=page.locator('a.study-card').first();
                await first.click({position:{x:8,y:8}});
                await page.waitForURL(`**${engineeringPath(lang,STUDIES[0].slug)}`);
                assert.equal(errors.length,0,errors.join('\n'));
                findings.push({device,lang,surface,combinations:28,cards:18,headings,layout,errors});
                await page.close();
            }
        }
    }
    // Cards remain readable and links usable without JavaScript.
    const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await plain.goto(`${origin}/`,{waitUntil:'networkidle'});
    assert.equal(await plain.locator('[data-study-field]:visible').count(),18);
    await plain.close();
    await writeFile(new URL('findings.json',out),JSON.stringify({combinations,findings,noJavaScriptCards:18},null,2));
    console.log(`${findings.length} home/index desktop/mobile language combinations; ${combinations} AND filters; no JavaScript errors or layout problems`);
} finally { await browser.close(); }
