"""Inspect PDF page counts, Unicode extraction, public text and résumé/deck page references.
Uses Poppler; never copies private output to dist. Render images separately for visual inspection.
"""
from pathlib import Path
import subprocess, re, json, unicodedata

def command(*args): return subprocess.check_output(args,text=True)
def compact(s): return re.sub(r'\s+','',unicodedata.normalize('NFKC',s))
plan=json.loads(command('node','--input-type=module','-e',"import { PDF_VERSION, SUBMISSION_PRESETS, submissionFileName } from './src/submission-presets.mjs'; console.log(JSON.stringify({version:PDF_VERSION,files:Object.values(SUBMISSION_PRESETS).flatMap(p=>['portfolio','resume'].map(kind=>`output/portfolio/${p.track}/${submissionFileName(p,kind)}`))}));"))
version=plan['version']
versioned=[Path(path) for path in plan['files']]
# A missing current-version file must not silently validate an older unversioned PDF instead.
missing=[str(p) for p in versioned if not p.exists()]
if missing:raise SystemExit('Missing current submission PDFs:\n'+'\n'.join(missing))
files=versioned+list(Path('output/portfolio/public').glob('*.pdf'))
manifest=json.loads(Path('src/private/manifest.json').read_text()) if Path('src/private/manifest.json').exists() else {'words':[]}
results=[];failures=[]
for f in files:
 info=command('pdfinfo',str(f))
 count=int(re.search(r'Pages:\s+(\d+)',info)[1])
 is_resume=f.parent.name=='resume' or '-resume-' in f.name
 expected=3 if is_resume else (34 if f.parent.name=='public' else 40)
 text=command('pdftotext','-layout',str(f),'-')
 bad=[]
 if count!=expected:bad.append(f'{count} pages, expected {expected}')
 if '\ufffd' in text:bad.append('Unicode replacement character')
 normalized=compact(text).lower()
 if any(term in normalized for term in ['한소스,네셸', 'onesource,fourshells', '4platforms', '4개플랫폼']):bad.append('unverified four-platform claim')
 if not re.search('[A-Za-z]' if f.stem.endswith('en') else '[가-힣]',text):bad.append('no language text')
 if f in versioned:
  if text.count(f'v{version}') < count:bad.append('missing version footer')
  title='Robotics Software Engineer' if f.parent.name=='robotics' else 'Software Engineer'
  if title not in text:bad.append('missing submission title')
 fonts=command('pdffonts',str(f))
 if 'Type 3' in fonts:bad.append('Type 3 font')
 if f.parent.name=='public':
  for word in manifest['words']:
   if re.search(word['source'],text,re.I if 'i' in word.get('flags','') else 0):bad.append('private term in PDF text')
  if 'Robotics Software Engineer' in text:bad.append('robotics title in public PDF')
 refs=[]
 if is_resume:
  if '실근무' in text or 'days of service' in text:bad.append('service days should not be displayed')
  if ('robotics' in f.stem or f.parent.name=='robotics') and '44%→7%' in normalized:bad.append('unverified cohort metric in resume')
  size=re.search(r'Page size:\s+([\d.]+) x ([\d.]+) pts',info)
  if not size or abs(float(size[1])-595.28)>1 or abs(float(size[2])-841.89)>1:bad.append('not A4')
  mode='robotics-' if 'robotics' in f.stem else ''
  portfolio=f.with_name(f.name.replace('-resume-','-portfolio-')) if f in versioned else Path(f'output/portfolio/junmo-kang-portfolio-{mode}ko.pdf')
  deck=command('pdftotext','-layout',str(portfolio),'-').split('\f')
  for line in text.splitlines():
   if '포트폴리오 p.' not in line:continue
   number=int(re.search(r'포트폴리오 p\.(\d+)',line)[1])
   title=re.split(r'포트폴리오 p\.|상세|GitHub',line)[0].strip()
   # Exact title where available; the research page labels ROS packages by slug,
   # and the merged transport entry points to its company overview.
   aliases={
    '픽토메이커 (picTOMaker)':'picTOMaker',
    'K사 현금·의약품 수송 차량 효율성 분석·AI 배차 FMS 연동':'모빌리티네트웍스',
    'K사 반도체 특화 자율주행 배송 차량 실증':'반도체',
    'H사 생산성 향상 과제 검증용 무인 이동체':'GPS',
    'H사 무인 지상 차량':'UGV',
    'H사 5G 기반 무인 차량 제어·영상 수집 시스템':'5G',
   }
   term=aliases.get(title,title)
   ok=0<number<=len(deck) and compact(term).lower() in compact(deck[number-1]).lower()
   if not ok:bad.append(f'reference mismatch: {title} p.{number}')
   refs.append({'title':title,'page':number,'verified':ok})
 results.append({'file':str(f),'pages':count,'expected':expected,'references':refs,'problems':bad})
 failures.extend(f'{f}: {p}' for p in bad)
Path('output/review/pdf-findings.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
for row in results:print(f"{row['file']}: {row['pages']} pages, {len(row['references'])} refs, {len(row['problems'])} problems")
for failure in failures:print(failure)
raise SystemExit(bool(failures))
