from pathlib import Path
import tempfile, threading, http.server, functools, os, re
from playwright.sync_api import sync_playwright
r=Path(__file__).resolve().parent.parent/'site/dist'
with tempfile.TemporaryDirectory() as td:
 d=Path(td); (d/'play').mkdir(); (d/'echo-voice').symlink_to(r/'echo-voice',target_is_directory=True)
 html=(r/'play/index.html').read_text()
 html=re.sub(r'<meta name="echo-api" content="[^"]*">','<meta name="echo-api" content="enabled">',html)
 html=re.sub(r'<meta name="echo-until" content="[^"]*">','<meta name="echo-until" content="2099-01-01T08:00:00Z">',html)
 # Exercise our own hosted UI in an isolated localhost fixture; no live provider
 # or network request is permitted. Change only the canonical-origin predicate.
 html=html.replace('noidgalaxy.app','127.0.0.1').replace(chr(96)+'https:'+chr(96),chr(96)+'http:'+chr(96))
 (d/'play/index.html').write_text(html)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=td))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for width,height in [(1280,720),(320,665),(390,844),(667,375)]:
   page=b.new_page(viewport={'width':width,'height':height})
   errors=[]; requests=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('request',lambda q:requests.append(q.url))
   page.route('**/api/echo',lambda route: route.fulfill(status=503,content_type='application/json',body='{}'))
   page.add_init_script("""window.Worker=class {constructor(url){window.__voiceWorkers=(window.__voiceWorkers||0)+1;} postMessage(m){queueMicrotask(()=>this.onmessage?.({data:{id:m.id,ok:true}}));} terminate(){}};Object.defineProperty(window,'speechSynthesis',{value:undefined})""")
   page.goto(f'http://127.0.0.1:{server.server_port}/play/')
   page.wait_for_function("document.querySelector('#paint').children.length===5")
   assert page.is_visible('#companionSetup'),width
   assert not page.is_checked('#companionOptIn')
   bounds=page.evaluate("""()=>{const r=document.querySelector('#brief').getBoundingClientRect(),h=document.querySelector('header').getBoundingClientRect(),c=document.querySelector('#companionSetup').getBoundingClientRect(),n=document.querySelector('#nav').getBoundingClientRect();return {top:r.top,navBottom:n.bottom,headerBottom:h.bottom,bottom:c.bottom,w:innerWidth,h:innerHeight,right:c.right}}""")
   print('layout',bounds,flush=True)
   assert bounds['right']<=width+1 and bounds['bottom']<=height+1
   assert bounds['top']>=bounds['headerBottom']-2
   if width==1280:
    page.check('#companionOptIn')
    assert not page.evaluate('window.__voiceWorkers||0')
    page.reload(); page.wait_for_function("document.querySelector('#paint').children.length===5")
    assert page.is_checked('#companionOptIn')
    page.click('#launch'); page.wait_for_function('window.__voiceWorkers===1')
    assert page.is_visible('#skip')
    assert not [u for u in requests if '/api/echo' in u]
    page.click('#skip')
    page.click('#pause')
    page.get_by_role('button',name='ECHO briefing',exact=True).click()
    page.get_by_role('button',name='Live reactions: ON (turn off)',exact=True).click()
    assert page.get_by_role('button',name='Live reactions: OFF (opt in)',exact=True).is_visible()
    assert page.evaluate("localStorage.getItem('noid-echo-companion-v1')") is None
   assert not errors,errors
   page.close()
  b.close()
 server.shutdown()
 print('Default local, one-time consent, automatic launch preparation, opt-out and 4 viewport checks passed.')
