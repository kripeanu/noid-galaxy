"""Exercise controls in the actual shipped UI logic with a temporary hook.
No provider calls. Fixed frame stepping, software Chromium; gamepad is a
standards-compatible mocked device, not a claim of hardware testing.
"""
from pathlib import Path
import os,tempfile,subprocess
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as tmp:
    pagefile=Path(tmp)/"pilot-test.html"
    subprocess.run(["node","build.js"],cwd=root,env={**os.environ,"NOID_MISSION_TEST_HTML":str(pagefile)},check=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        page=b.new_page(viewport={"width":1280,"height":720},offline=True)
        faults=[];page.on("pageerror",lambda e:faults.append(str(e)))
        page.add_init_script("""window.requestAnimationFrame=f=>{window.tick=f;return 1};
        for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])WebGL2RenderingContext.prototype[k]=()=>{};
        window.stamp=0;window.advance=n=>{for(let i=0;i<n;i++){stamp+=50;tick(stamp);}};
        window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
        Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
        """)
        page.goto(pagefile.as_uri())
        page.wait_for_function("typeof readPilotTestState==='function'")
        page.evaluate("advance(1)")
        page.click("#launch");page.click("#skip")
        page.evaluate("advance(2)")
        before=page.evaluate("readPilotTestState()")
        assert before["guide"] and before["mode"]=="assisted"
        page.keyboard.down("d");page.evaluate("advance(10)");page.keyboard.up("d");page.evaluate("advance(4)")
        manual=page.evaluate("readPilotTestState()")
        assert not manual["guide"] and manual["yaw"]-before["yaw"]>.25,manual
        page.keyboard.press("f");page.evaluate("advance(2)")
        assert page.evaluate("readPilotTestState().guide")
        page.keyboard.press("p");page.get_by_role("button",name="Flight settings",exact=True).click()
        page.select_option("#pilotMode","inertial");page.locator("#pilotSensitivity").fill("1.3");page.check("#pilotInvert")
        page.get_by_role("button",name="Done",exact=True).click()
        s=page.evaluate("readPilotTestState()")
        assert s["mode"]=="inertial" and s["throttle"]==0 and not s["guide"] and s["invert"]
        page.keyboard.down("t");page.evaluate("advance(6)");page.keyboard.up("t")
        lifted=page.evaluate("readPilotTestState()")
        assert lifted["v"][1]>s["v"][1]+3
        page.keyboard.down("Space");page.keyboard.down("Shift");page.evaluate("advance(25)");page.keyboard.up("Shift");page.keyboard.up("Space")
        stopped=page.evaluate("readPilotTestState()")
        assert stopped["speed"]<1.5 and not stopped["boost"],stopped
        assert stopped["fuel"]>=lifted["fuel"]-.001
        # A gamepad begins neutral, then yaw input and explicit guidance button.
        page.keyboard.press("p");page.get_by_role("button",name="Flight settings",exact=True).click()
        page.select_option("#pilotMode","assisted");page.get_by_role("button",name="Done",exact=True).click()
        page.evaluate("pad.axes=[0,0,0,0];advance(2)")
        assert page.evaluate("readPilotTestState().padArmed")
        page.evaluate("pad.buttons[2]={pressed:true,value:1};advance(1);pad.buttons[2]={pressed:false,value:0};advance(1)")
        assert page.evaluate("readPilotTestState().guide")
        page.evaluate("pad.axes[0]=.9;advance(9);pad.axes[0]=0;advance(2)")
        assert not page.evaluate("readPilotTestState().guide")
        page.keyboard.press("p")
        assert page.evaluate("readPilotTestState().modal")== "pause"
        assert not faults,faults
        print("Pilot UI: explicit guide override, F recovery, inertial profile, settings, vertical thrust, brake beats boost, standard mocked gamepad and pause passed.")
        b.close()
