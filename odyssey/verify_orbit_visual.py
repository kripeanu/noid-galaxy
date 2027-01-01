"""Inspect rendered WebGL frames from the standalone build offline.
Chromium software rendering only. No FPS or human-play claims.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

game=Path(__file__).with_name("NOID-Galaxy-Odyssey.html").resolve()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    for w,h in [(1280,720),(390,844),(320,665)]:
        page=b.new_page(viewport={"width":w,"height":h},offline=True,is_mobile=w<600,has_touch=w<600)
        faults=[];network=[]
        page.on("pageerror",lambda e:faults.append(str(e)))
        page.on("console",lambda m:faults.append(m.text) if m.type=="error" else None)
        page.on("request",lambda r:network.append(r.url) if r.url.startswith(("http:","https:")) else None)
        page.add_init_script("window.requestAnimationFrame=f=>{window.tick=f;return 1};")
        page.goto(game.as_uri())
        page.wait_for_function("typeof tick==='function' && document.querySelector('#paint').children.length===5")
        page.evaluate("tick(0)")
        page.wait_for_timeout(700)
        page.evaluate("tick(80)")
        page.screenshot(path=f"/tmp/haven-orbit-{w}.png",animations="disabled")
        page.click("#launch");page.evaluate("tick(160)")
        page.click("#skip");page.click("#pov");page.evaluate("tick(240)")
        assert page.locator("body").evaluate("e=>e.classList.contains('cockpit-view')")
        page.screenshot(path=f"/tmp/vesper-cockpit-{w}.png",animations="disabled")
        if w<600:
            buttons=page.locator("#touch button").evaluate_all("bs=>bs.map(x=>{let r=x.getBoundingClientRect();return {id:x.id,x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}})")
            assert all(x["x"]>=0 and x["r"]<=w+1 and x["y"]>=0 and x["b"]<=h+1 and x["w"]>=35 for x in buttons),buttons
        assert not faults,faults
        assert not network,network
        page.close();print(f"{w}x{h}: deck and cockpit rendered, no console errors/network",flush=True)
    b.close()
