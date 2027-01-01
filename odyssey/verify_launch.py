"""Step the shipped UI through launch without depending on render speed.

Skip GPU draw calls here. Use a normal WebGL browser for visual testing.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None,
        args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":1280, "height":720}, offline=True)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("""window.requestAnimationFrame=f=>window.tick=f;
    let gl=WebGL2RenderingContext.prototype;
    for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])gl[k]=()=>{};
    const Original=window.AudioContext;
    window.AudioContext=class extends Original{
      constructor(){super(); window.an=this.createAnalyser();window.an.connect(super.destination)}
      get destination(){return window.an || super.destination}
    };
    window.level=()=>{let x=new Float32Array(an.fftSize);an.getFloatTimeDomainData(x);
      return Math.max(...x.map(Math.abs))};
    """)
    page.goto(Path('NOID-Galaxy-Odyssey.html').resolve().as_uri())
    page.evaluate("""()=>{tick(0);document.querySelector('#contract').click();
      document.querySelector('#options button').click();
      document.querySelector('#score').muted=true;
      for(let i=1;i<=50;i++)tick(i*80)}""")
    assert not errors,errors
    assert page.is_visible("#skip")
    page.wait_for_timeout(300)
    print("Launch signal peak",page.evaluate("level()"))
    assert page.evaluate("level()")>0
    page.keyboard.press("p")
    page.wait_for_timeout(200)
    assert page.evaluate("level()")<.001
    page.keyboard.press("Escape")
    page.evaluate("()=>{for(let i=51;i<=142;i++)tick(i*80)}")
    assert page.is_visible("#hud") and not page.is_visible("#skip")
    assert 'EMERALD' in page.inner_text("#stage")
    for i,name in enumerate(["Cockpit","Side","Chase"]):
        page.keyboard.press("c")
        page.evaluate(f"tick({11500+i*80})")
        assert name in page.inner_text("#notice")
    assert not errors,errors
    print("Launch, pause silence, handoff and cameras passed")
    browser.close()
