"""Local flight UI and browser-to-helper contract, with injected fake GPU result.
The helper is in --offline-test mode and rejects ALL pool starts. No real mining.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import subprocess,os,re,tempfile
root=Path(__file__).resolve().parent.parent
flight=root/"lab/Galaxy-Flight.html"
saved=flight.read_bytes()
try:
    subprocess.run(["node","build.js"],cwd=root/"odyssey",env={**os.environ,"NOID_LOCAL_FLIGHT_HTML":str(flight),"NOID_MISSION_TEST_HTML":str(flight)},check=True)
    proc=subprocess.Popen(["node","bridge.mjs","--offline-test"],cwd=root/"lab",stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    try:
        for line in proc.stdout:
            m=re.search(r"Flight edition: (http://127\.0\.0\.1:\d+/flight/)",line)
            if m: break
        assert m
        url=m.group(1)
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            page=browser.new_page(viewport={"width":1280,"height":720})
            errors=[];requests=[]
            page.on("pageerror",lambda x:errors.append(str(x)))
            page.on("request",lambda r:requests.append(r.url))
            page.add_init_script("""
              window.requestAnimationFrame=()=>0;
              window.Worker=class {
                postMessage(m){setTimeout(()=>this.onmessage?.({data:{id:m.id,ok:true}}),5)}
                terminate(){}
              };
            """)
            page.goto(url)
            page.wait_for_function("typeof window.runReplayToExtraction==='function'",polling=100)
            page.click("#academyLink")
            assert page.is_visible("#liveSetup")
            assert page.is_disabled("#liveArm")
            page.click("#gpuCheck")
            expect(page.locator("#gpuCheckState")).to_contain_text("matched",timeout=15000)
            page.fill("#liveAddress","o1"+"a"*38)
            assert page.is_disabled("#liveArm")
            page.check("#liveConsent")
            page.click("#liveArm")
            assert "LIVE armed" in page.locator("#liveArmState").inner_text()
            assert page.input_value("#liveAddress")==""
            assert not any("/session" in x for x in requests)
            page.get_by_role("button",name="Back to flight deck").click()
            result=page.evaluate("window.runReplayToExtraction()")
            assert result["cargo"]==1,result
            expect(page.locator("#livePowStatus")).to_contain_text("unavailable",timeout=15000)
            assert page.evaluate("window.flightPowSnapshot().hashes")==0
            assert any("/session" in x for x in requests)
            page.evaluate("window.replayFinish()")
            assert "Pool accepted: 0" in page.locator("#content").inner_text()
            assert "No payout verified" in page.locator("#content").inner_text()
            assert not [r for r in requests if r.startswith(("http:","https:")) and not r.startswith(url.split("/flight/")[0])],requests
            assert not errors,errors
            page.close()
            page=browser.new_page(offline=True)
            page.goto((root/"odyssey/NOID-Galaxy-Odyssey.html").as_uri())
            page.click("#academyLink")
            assert page.locator("#liveSetup").count()==0
            page.close();browser.close()
            print("Local UI: mocked qualification, explicit arm, real extraction trigger, offline helper denies pool start, zero-share report and public no-live-form passed.")
    finally:
        proc.terminate();proc.wait(timeout=5)
finally:
    flight.write_bytes(saved)
