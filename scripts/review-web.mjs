// Local review only: screenshots and findings stay in git-ignored output/review/.
import { mkdir, writeFile } from 'node:fs/promises';
import { launchBrowser } from './portfolio-pdf.mjs';
import { STUDIES } from '../src/engineering.ts';
const origin = process.env.REVIEW_ORIGIN || 'http://127.0.0.1:4321';
const out = new URL('../output/review/web/', import.meta.url);
await mkdir(out,{recursive:true});
const browser = await launchBrowser();
const findings = [];
const slugs = STUDIES.map(study => study.slug);
try {
 for (const [device, viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]) {
  const page = await browser.newPage({viewport, reducedMotion:'reduce'});
  for (const lang of ['ko','en']) {
   const prefix = lang === 'ko' ? '/' : '/en/';
   for (const path of ['', 'engineering/', ...slugs.map(s => `engineering/${s}/`), 'projects/res/','projects/res-client/']) {
    const url = `${origin}${prefix}${path}`;
    const response = await page.goto(url,{waitUntil:'networkidle'});
    await page.evaluate(() => document.fonts.ready);
    const metrics = await page.evaluate(() => ({
     horizontalOverflow: document.documentElement.scrollWidth > innerWidth+1,
     brokenImages: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.getAttribute('src')),
     missingAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
     pdfLinks: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(href => /\.pdf(?:[?#]|$)/i.test(href ?? '')),
     languageTarget: document.querySelector('.lang')?.getAttribute('href'),
     retiredCopy: ['한 소스, 네 셸','One source, four shells','정본 명세서','규율을 어긴 시안','버전 사슬을 지키는','ROS와 DB를 가진 쪽','클라이언트를 마주하는 쪽','다른 로봇 앞 요청','옛 경로가 말없이','기어가 곧 게이트','데드맨 몫'].filter(text => document.body.innerText.includes(text)),
    }));
    const problems = [];
    if (!response?.ok()) problems.push(`HTTP ${response?.status()}`);
    if (metrics.horizontalOverflow) problems.push('horizontal overflow');
    if (metrics.brokenImages.length) problems.push(`broken images: ${metrics.brokenImages.join(',')}`);
    if (metrics.missingAlt) problems.push(`missing alt: ${metrics.missingAlt}`);
    if (metrics.pdfLinks.length) problems.push(`public PDF links: ${metrics.pdfLinks.join(',')}`);
    if (metrics.retiredCopy.length) problems.push(`retired copy: ${metrics.retiredCopy.join(', ')}`);
    if (!path) {
     await page.locator('[data-next]').click();
     if(await page.locator('[data-dot="1"]').getAttribute('aria-current')!=='true') problems.push('carousel next failed');
     await page.locator('[data-prev]').click();
     const video = await page.locator('[data-showcase] video').first().evaluate(async clip => {
      if (!(clip instanceof HTMLVideoElement)) return {ready:0,error:'not a video'};
      try { await clip.play(); await new Promise(resolve => setTimeout(resolve,250)); const result={ready:clip.readyState,error:clip.error?.message}; clip.pause(); return result; }
      catch(error) { return {ready:0,error:String(error)}; }
     });
     if(video.ready < 2 || video.error) problems.push(`video playback: ${JSON.stringify(video)}`);
    }
    if (path==='engineering/') {
     await page.locator('[data-field="frontend"]').click();
     const fields=await page.locator('[data-study-field]:visible').evaluateAll(rows=>rows.map(row=>row.dataset.studyField));
     if(fields.length!==STUDIES.filter(study=>study.field==='frontend').length || fields.some(f=>f!=='frontend')) problems.push('frontend filter mismatch');
     await page.locator('[data-field="all"]').click();
     if(await page.locator('[data-study-field]:visible').count()!==STUDIES.length) problems.push('all filter mismatch');
    }
    if (!path || path.startsWith('engineering/')) {
     const name = `${device}-${lang}-${path.replaceAll('/','-') || 'home'}.png`;
     await page.screenshot({path:new URL(name,out).pathname,fullPage:!!path});
    }
    if (path === 'projects/res-client/' && lang === 'ko') {
     await page.getByRole('heading', {name:'하나의 React 코드베이스, 세 가지 실행 환경',exact:true}).scrollIntoViewIfNeeded();
     await page.screenshot({path:new URL(`${device}-ko-platform-scope.png`,out).pathname});
    }
    findings.push({device,lang,path:`${prefix}${path}`,status:response?.status(),...metrics,problems});
   }
  }
  await page.close();
 }
 await writeFile(new URL('findings.json',out),JSON.stringify(findings,null,2));
 const bad=findings.filter(f=>f.problems.length);
 console.log(`${findings.length} desktop/mobile pages checked, ${bad.length} with problems`);
 for (const row of bad) console.log(JSON.stringify(row));
 process.exitCode=bad.length?1:0;
} finally {await browser.close();}
