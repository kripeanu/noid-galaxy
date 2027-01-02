"""Offline seeded route + actual software WebGL rendered Nacre views; no GPU claim."""
import os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as temp:
    path=Path(temp)/"nacre.html"
    subprocess.run(["node","build.js"],cwd=here,env={**os.environ,"NOID_MISSION_TEST_HTML":str(path)},check=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for w,h in [(1280,720),(390,844),(320,665)]:
            page=b.new_page(offline=True,viewport={"width":w,"height":h},is_mobile=w<600,has_touch=w<600)
            errors=[];network=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
            page.on("request",lambda r:network.append(r.url) if r.url.startswith(("http:","https:")) else None)
            page.add_init_script("window.requestAnimationFrame=f=>{window.tick=f;return 1};")
            page.goto(path.as_uri())
            page.wait_for_function("typeof runNacreMission==='function'")
            page.evaluate("tick(0)");page.wait_for_timeout(650)
            page.click("#atlasLink");page.select_option("#atlasTarget","nacre")
            assert page.is_visible("#atlasRoute")
            page.click("#atlasRoute");page.click("#skip")
            page.evaluate("tick(10)")
            page.screenshot(path=f"/tmp/nacre-transfer-{w}.png",animations="disabled")
            # Advance the actual fixed-step simulation to the arrival for screenshots.
            for i in range(1,59):
                page.evaluate(f"tick({10+i*80})")
            assert "NACRE" in page.locator("#stage").inner_text()
            page.screenshot(path=f"/tmp/nacre-chase-{w}.png",animations="disabled")
            page.click("#pov");page.evaluate("tick(4800)")
            assert page.locator("body").evaluate("e=>e.classList.contains('cockpit-view')")
            page.screenshot(path=f"/tmp/nacre-cockpit-{w}.png",animations="disabled")
            assert not errors,errors
            assert not network,network
            if w==1280:
                result=page.evaluate("runNacreMission()")
                assert result["category"]=="Research delivered" and result["fragments"]==2,result
                assert result["persisted"]["stores"]["Nacre"]==1
                assert result["persisted"]["research"][0]["observations"]==["water-vapour","ice-grains"]
                page.get_by_role("button",name="Flight deck",exact=True).click();page.click("#atlasLink");page.get_by_role("button",name="Research archive").click();assert "Water-vapour signature" in page.locator("#content").inner_text()
                assert "water-vapour" in result["content"] and "ice grains" in result["content"]
                assert "true/10/2/return" in result["route"] and "false/0/2/" in result["route"]
                print("Nacre full route: ",result,flush=True)
            page.close()
            print(f"{w}×{h}: atlas launch, transfer, actual chase/cockpit and offline render passed",flush=True)
        b.close()
