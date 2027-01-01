"""Check packaged ECHO voice UI and embedded audio in offline Chromium.
No actual human listening or OS speech engine claims; forced no-voice path.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None,
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    try:
        page = browser.new_page(offline=True, viewport={"width": 1280, "height": 720})
        page.add_init_script("Object.defineProperty(window, 'speechSynthesis', {value: undefined});")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: errors.append(req.url) if req.url.startswith(("http:", "https:")) else None)
        path = Path(__file__).with_name("NOID-Galaxy-Odyssey.html").resolve().as_uri()
        page.goto(path)
        page.wait_for_function("document.querySelector('#paint').children.length === 5")
        assert page.get_attribute("#voice", "aria-pressed") == "true"
        page.click("#launch")
        page.click("#skip")
        page.wait_for_function("document.querySelector('#notice').textContent.includes('Haven cleared')")
        page.wait_for_function("document.querySelector('#echoAudio').currentTime > 0.12", timeout=12000)
        assert page.evaluate("document.querySelector('#echoAudio').duration") > 1
        print("Embedded ECHO launch audio decoded and playback clock advanced offline.")
        page.click("#voice")
        assert page.get_attribute("#voice", "aria-pressed") == "false"
        assert page.evaluate("document.querySelector('#echoAudio').paused")
        page.reload()
        page.wait_for_function("document.querySelector('#paint').children.length === 5")
        assert page.get_attribute("#voice", "aria-pressed") == "false"
        page.click("#launch")
        page.click("#skip")
        page.wait_for_function("document.querySelector('#notice').textContent.includes('Haven cleared')")
        assert page.evaluate("document.querySelector('#echoAudio').paused")
        page.click("#voice")
        page.wait_for_function("document.querySelector('#echoAudio').currentTime > 0.12", timeout=12000)
        page.click("#pause")
        assert page.evaluate("document.querySelector('#echoAudio').paused")
        page.get_by_role("button",name="ECHO briefing",exact=True).click()
        page.get_by_role("button",name="Academy",exact=True).click()
        page.wait_for_function("document.querySelector('#echoBrief').textContent.includes('Proof of work')")
        assert "not connected" in page.text_content("#echoPrivacy")
        assert not page.get_by_role("button",name="AI briefing (opt in)").count()
        assert not errors, errors
        page.close()
        for width in (320, 390):
            mobile = browser.new_page(offline=True, viewport={"width":width,"height":844},is_mobile=True,has_touch=True)
            mobile.goto(path)
            mobile.wait_for_function("document.querySelector('#paint').children.length === 5")
            rects = mobile.evaluate("""() => [...document.querySelectorAll('header button')].filter(b=>b.getClientRects().length).map(b=>({id:b.id,x:b.getBoundingClientRect().x,y:b.getBoundingClientRect().y,right:b.getBoundingClientRect().right}))""")
            assert all(r["x"] >= -1 and r["right"] <= width+1 for r in rects), rects
            head = {r["id"]:r for r in rects}
            assert head["brand"]["right"] <= head["help"]["x"], rects
            mobile.close()
        print("Mute persistence, caption fallback, cancellation on pause, and 320/390px header checks passed.")
    finally:
        browser.close()
