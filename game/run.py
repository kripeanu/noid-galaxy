from pathlib import Path
from playwright.sync_api import sync_playwright
import os, subprocess, sys
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--no-sandbox'])
p=b.new_page(viewport={'width':1280,'height':720})
p.on('pageerror',lambda e:print('ERROR',e,flush=True))
p.add_init_script("window.requestAnimationFrame=f=>window.advance=f")
variant = 'Rift' if '--rift' in sys.argv else 'Afterglow'
p.goto(Path(f'NOID-Gravity-{variant}.html').resolve().as_uri())
ev=p.evaluate
ev("async()=>{await document.fonts.ready;await Promise.all([sun,flare,disc,bg].map(x=>x.decode()));size();advance(0)}")
def snap(name):
 p.screenshot(path=name+'.jpg',quality=92)
if __name__=='__main__':
 snap('deck')
 for i in ['bay','map','flight']:
  ev(('nav("'+i+'")' if i!='flight' else 'level=2;launch(false)')+';advance(prevTime+44)');snap(i)
 ev('level=0;nav("home")')
 p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(120);ev('size();advance(prevTime+44)');snap('mob')
 print(ev('''()=>[0,1,2].flatMap(l=>[false,true].map(h=>{level=l;hard=h;launch(false);for(let i=0;i<12100&&mode==='flight';i++){let o=orbit(clock+.23);target=ore<1?{x:o.gx,y:o.gy}:{x:185,y:405};step(.008)}return [l,h,result,ore,hull]}))'''))
 b.close()
