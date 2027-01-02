"""Offline browser acceptance: real CPU historical check, no pool/network."""
import os, tempfile, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
cwd=Path(__file__).parent
with tempfile.TemporaryDirectory() as temp:
    path=Path(temp)/"replay.html"
    subprocess.run(["node","build.js"],cwd=cwd,env={**os.environ,"NOID_MISSION_TEST_HTML":str(path)},check=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for width,height in [(1280,720),(390,844),(320,665)]:
            page=browser.new_page(offline=True,viewport={"width":width,"height":height},is_mobile=width<600,has_touch=width<600)
            errors=[];network=[]
            page.on("pageerror",lambda err:errors.append(str(err)))
            page.on("request",lambda req:network.append(req.url) if req.url.startswith(("http:","https:")) else None)
            page.add_init_script("window.requestAnimationFrame=()=>0")
            page.goto(path.as_uri())
            page.wait_for_function("typeof window.runReplayToExtraction==='function'")
            page.click("#academyLink")
            page.click("#answerA")
            assert "Not quite" in page.locator("#answer").inner_text()
            page.click("#answerB")
            assert "Correct." in page.locator("#answer").inner_text()
            page.click("#replayArm")
            assert page.locator("#replayArm").get_attribute("aria-pressed")=="true"
            page.evaluate("document.querySelector('#curtain').style.display='none'")
            page.screenshot(path=f"/tmp/noid-academy-{width}.png")
            page.get_by_role("button",name="Back to flight deck").click()
            result=page.evaluate("window.runReplayToExtraction()")
            assert result["cargo"]==1 and result["replay"]["state"]=="running",result
            if width==1280:
                page.wait_for_function("window.replaySnapshot().state==='verified'",timeout=18000,polling=100)
                result=page.evaluate("window.replaySnapshot()")
                assert result["result"]["block"]=="48700"
                print("Actual worker verified historical block 48700:",result["result"]["digest"])
                page.evaluate("window.replayFinish()")
                assert "Pool accepted: 0" in page.locator("#content").inner_text()
                assert "Historical replay" in page.locator("#content").inner_text()
            else:
                page.evaluate("document.querySelector('#pause').click()")
                assert page.evaluate("window.replaySnapshot().state") in ("stopped","verified")
            assert not errors,errors
            assert not network,network
            page.close()
        browser.close()
print("Academy, quiz, explicit opt-in, seeded extraction, real offline historical worker, cancellation and mobile layouts passed.")
