from pathlib import Path
import subprocess, sys
files=[Path(arg) for arg in sys.argv[1:]] or list(Path('output/portfolio').glob('*.pdf'))+list(Path('output/portfolio/public').glob('*.pdf'))+list(Path('output/resume').glob('*.pdf'))
for f in files:
 kind='resume' if f.parent.name=='resume' else ('public' if f.parent.name=='public' else 'submission')
 folder=Path('output/review/after')/kind/f.stem
 folder.mkdir(parents=True,exist_ok=True)
 subprocess.run(['pdftoppm','-scale-to','1600','-png',str(f),str(folder/'page')],check=True)
 print(f,flush=True)
