// Contact sheets supplement the full-resolution PDF page renders; they do not replace them.
import { readdir, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
const root = 'output/review/after';
const out = 'output/review/contact';
await mkdir(out,{recursive:true});
for (const kind of ['submission','public','resume']) {
 for (const folder of (await readdir(join(root,kind))).sort()) {
  const dir=join(root,kind,folder);
  const pages=(await readdir(dir)).filter(f=>/^page-.*\.png$/.test(f)).sort();
  const portrait=kind==='resume';
  const width=portrait?450:640, height=portrait?637:360;
  const columns=portrait?3:3, rows=portrait?1:4;
  for(let offset=0;offset<pages.length;offset+=columns*rows) {
   const selection=pages.slice(offset,offset+columns*rows);
   const items=[];
   for(let i=0;i<selection.length;i++) {
    items.push({input:await sharp(join(dir,selection[i])).resize(width,height,{fit:'contain',background:'#eeeeee'}).png().toBuffer(),left:(i%columns)*width,top:Math.floor(i/columns)*(height+24)});
    const label=`${folder} / ${selection[i].replace('.png','')}`;
    const svg=`<svg width="${width}" height="24"><rect width="100%" height="100%" fill="#eee"/><text x="8" y="17" fill="#111" font-family="DejaVu Sans" font-size="13">${label}</text></svg>`;
    items.push({input:Buffer.from(svg),left:(i%columns)*width,top:Math.floor(i/columns)*(height+24)+height});
   }
   const file=join(out,`${kind}-${folder}-${String(offset+1).padStart(2,'0')}.png`);
   await sharp({create:{width:columns*width,height:Math.ceil(selection.length/columns)*(height+24),channels:3,background:'#eee'}}).composite(items).png().toFile(file);
   console.log(file);
  }
 }
}
// Side-by-side first-page comparison in a shareable local image.
await sharp({create:{width:1700,height:1200,channels:3,background:'#eee'}}).composite([
 {input:await sharp('output/review/before/junmo-kang-resume-ko-1.png').resize(849,1200).toBuffer(),left:0,top:0},
 {input:await sharp('output/review/after/resume/junmo-kang-resume-ko/page-1.png').resize(849,1200).toBuffer(),left:851,top:0},
]).png().toFile('output/review/resume-before-after.png');
