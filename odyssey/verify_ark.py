"""Silent Ark offline route, render and archive checks. Software WebGL, not GPU benchmarks."""
import os,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as temp:
    path=Path(temp)/"ark.html"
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
            page.goto(path.as_uri());page.wait_for_function("typeof runArkMission==='function'")
            page.evaluate("tick(0)");page.wait_for_timeout(650)
            page.click("#atlasLink");page.select_option("#atlasTarget","silent-ark")
            assert "2.4 km" in page.locator("#atlasFacts").inner_text()
            assert page.is_visible("#atlasRoute")
            page.click("#atlasRoute");page.click("#skip")
            page.evaluate("tick(10)")
            page.screenshot(path=f"/tmp/ark-transfer-{w}.png",animations="disabled")
            for i in range(1,59):page.evaluate(f"tick({10+i*80})")
            assert "SILENT ARK" in page.locator("#stage").inner_text()
            page.screenshot(path=f"/tmp/ark-arrival-{w}.png",animations="disabled")
            page.click("#pov");page.evaluate("tick(4800)")
            assert page.locator("body").evaluate("e=>e.classList.contains('cockpit-view')")
            page.screenshot(path=f"/tmp/ark-cockpit-{w}.png",animations="disabled")
            if w==1280:
                near=page.evaluate("runArkMission(1)")
                assert near["fragments"]==1 and near["clearance"]>150
                page.screenshot(path="/tmp/ark-flyalong-1280.png",animations="disabled")
                page.click("#pov");page.click("#pov");page.evaluate("tick(4880)")
                page.screenshot(path="/tmp/ark-survey-1280.png",animations="disabled")
                result=page.evaluate("runArkMission()")
                assert result["category"]=="Research delivered" and result["fragments"]==3 and result["hp"]==5,result
                assert result["persisted"]["stores"]["Ark"]==1
                assert result["persisted"]["research"][0]["observations"]==["registry","radiator-fault","evacuation-log"]
                assert "true/14/3/return" in result["route"] and "false/0/3/" in result["route"]
                page.get_by_role("button",name="Flight deck",exact=True).click();page.click("#atlasLink");page.get_by_role("button",name="Research archive").click()
                assert "Registry · radiator fault · evacuation log" in page.locator("#content").inner_text()
                print("Ark full route:",result,flush=True)
            assert not errors,errors
            assert not network,network
            page.close();print(f"{w}×{h}: atlas, transfer, chase/cockpit render passed offline",flush=True)
        b.close()
