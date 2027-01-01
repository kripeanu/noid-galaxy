from pathlib import Path
import tempfile, threading, http.server, functools, time, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
model_dir=Path(os.environ["ECHO_MODEL_DIR"])
with tempfile.TemporaryDirectory() as td:
    dst=Path(td); (dst/'voice').mkdir()
    worker=(root/'odyssey/echo-local-worker.js').read_text()
    worker=worker.replace("https://huggingface.co/rhasspy/piper-voices/resolve/8d2c956a41f53fda9e69322732b123196795ab29/en/en_US/ljspeech/medium/","/voice/").replace("https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize","/voice/piper_phonemize").replace("https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/","/voice/").replace('error:"Local voice unavailable"','error:String(error)')
    (dst/'voice/worker.js').write_text(worker)
    for name,src in [
      ('piper.js','odyssey/node_modules/@diffusionstudio/piper-wasm/build/piper_phonemize.js'),
      ('ort.js','odyssey/node_modules/onnxruntime-web/dist/ort.wasm.min.js'),
      ('piper_phonemize.wasm','odyssey/node_modules/@diffusionstudio/piper-wasm/build/piper_phonemize.wasm'),
      ('piper_phonemize.data','odyssey/node_modules/@diffusionstudio/piper-wasm/build/piper_phonemize.data'),
      ('ort-wasm-simd.wasm','odyssey/node_modules/onnxruntime-web/dist/ort-wasm-simd.wasm'),
      ('ort-wasm.wasm','odyssey/node_modules/onnxruntime-web/dist/ort-wasm.wasm')]:
        (dst/'voice'/name).symlink_to(root/src)
    for path in model_dir.glob('en_US-ljspeech-medium*'):(dst/'voice'/path.name).symlink_to(path)
    (dst/'index.html').write_text('<html><body>Buddy voice test</body></html>')
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=td))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
      b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--no-sandbox'])
      page=b.new_page(); page.on('console',lambda msg:print('console',msg.text[:200],flush=True));page.on('pageerror',lambda e:print('pageerror',e,flush=True))
      page.goto(f'http://127.0.0.1:{server.server_port}/')
      start=time.monotonic()
      result=page.evaluate("""async()=>{const w=new Worker('/voice/worker.js'); const ask=(msg)=>new Promise((r,j)=>{let t=setTimeout(()=>j(Error('timeout')),90000);w.onmessage=({data})=>{clearTimeout(t);if(data.ok)r(data);else j(Error(data.error))};w.onerror=e=>j(Error(e.message));w.postMessage(msg);});await ask({id:1,type:'prepare'});const r=await ask({id:2,type:'speak',text:'Oh, Commander! We just recovered two signals. I wonder what the comet is trying to tell us?'});const audio=new Audio(URL.createObjectURL(new Blob([r.wav],{type:'audio/wav'})));await new Promise((r,j)=>{audio.onloadedmetadata=r;audio.onerror=j});const a=await ask({id:3,type:'speak',text:'Nice work. Time to return to Haven.'});return {duration:audio.duration,bytes:r.wav.byteLength,secondBytes:a.wav.byteLength};}""")
      print("Dynamic synthesis:",result,"elapsed",time.monotonic()-start);assert result["duration"]>2 and result["secondBytes"]>10000
      b.close()
    server.shutdown()
