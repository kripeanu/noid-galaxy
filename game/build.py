from pathlib import Path
from base64 import b64encode
import os
os.chdir(Path(__file__).resolve().parent)
src='\n'.join(Path(f+'.js').read_text(encoding='utf-8') for f in ['gravity','model','cosmos','engine','ui'])
s=Path('template.html').read_text(encoding='utf-8').replace('/*code*/',src).replace('LICENSE',Path('SpaceGrotesk.txt').read_text(encoding='utf-8'))
for f in Path('.').iterdir():
 mime={'.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg'}.get(f.suffix)
 if mime: s=s.replace(f.name,'data:'+mime+';base64,'+b64encode(f.read_bytes()).decode())
Path('NOID-Gravity-Afterglow.html').write_text(s, encoding='utf-8')
