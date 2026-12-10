"""Check every local HTML/asset link and fragment in the public build."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json

root=Path('dist').resolve()
class Page(HTMLParser):
 def __init__(self, file):
  super().__init__(); self.file=file; self.links=[]; self.ids=set()
  self.feed(file.read_text())
 def handle_starttag(self, tag, attrs):
  attrs=dict(attrs)
  if 'id' in attrs:self.ids.add(attrs['id'])
  if tag in ['a','link','img','script','source','video']:
   for key in ['href','src','poster']:
    if attrs.get(key): self.links.append(attrs[key])
pages={f:Page(f) for f in root.rglob('*.html')}
problems=[];count=0
for f,p in pages.items():
 for link in p.links:
  uri=urlsplit(link)
  if uri.scheme or uri.netloc:continue
  count+=1
  target=(root/unquote(uri.path.lstrip('/'))) if uri.path.startswith('/') else f.parent/unquote(uri.path)
  if not uri.path:target=f
  if target.is_dir():target=target/'index.html'
  target=target.resolve()
  if not target.exists(): problems.append({'page':str(f.relative_to(root)),'link':link,'reason':'missing target'})
  elif uri.fragment and target in pages and unquote(uri.fragment) not in pages[target].ids: problems.append({'page':str(f.relative_to(root)),'link':link,'reason':'missing fragment'})
Path('output/review').mkdir(parents=True,exist_ok=True)
Path('output/review/links.json').write_text(json.dumps({'htmlPages':len(pages),'links':count,'problems':problems},ensure_ascii=False,indent=2))
print(f'{len(pages)} HTML pages, {count} local links, {len(problems)} problems')
for p in problems: print(p)
raise SystemExit(bool(problems))
