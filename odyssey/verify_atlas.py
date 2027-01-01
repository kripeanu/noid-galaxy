"""Offline real-browser acceptance for the astronomical atlas and legacy flight link.
CPU-rendered Chromium; no OpenAI, no mining, no real-device FPS inference.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

game=Path(__file__).with_name("NOID-Galaxy-Odyssey.html").resolve().as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    for width,height in [(1280,720),(390,844),(320,665)]:
        page=b.new_page(viewport={"width":width,"height":height},offline=True,is_mobile=width<600,has_touch=width<600)
        errors=[];network=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("request",lambda req:network.append(req.url) if req.url.startswith(("http:","https:")) else None)
        page.goto(game)
        page.wait_for_function("document.querySelector('#paint').children.length===5")
        page.wait_for_function("getComputedStyle(document.querySelector('#curtain')).opacity==='0'")
        page.click("#atlasLink")
        page.wait_for_function("document.querySelector('#atlasFacts')?.children.length>3")
        assert "Haven" in page.locator("#atlasTarget").locator("option:checked").inner_text()
        assert "13,507 km" in page.locator("#atlasFacts").inner_text()
        before=page.locator("#atlasClock").text_content()
        before_chart=page.locator("#atlasChart").evaluate("c=>c.toDataURL()")
        page.click("#atlasNextDay")
        assert page.locator("#atlasClock").text_content()!=before
        assert page.locator("#atlasChart").evaluate("c=>c.toDataURL()")!=before_chart
        page.select_option("#atlasTarget","nacre")
        assert "aureon" in page.locator("#atlasFacts").inner_text().lower()
        assert not page.is_visible("#atlasRoute")
        page.wait_for_function("document.querySelector('[data-scope=aureon]').getAttribute('aria-pressed')==='true'")
        page.screenshot(path=f"/tmp/atlas-{width}.png",animations="disabled")
        page.select_option("#atlasTarget","amethyst")
        assert "EXPEDITION AVAILABLE" in page.locator("#atlasStatus").inner_text()
        if width==1280:
            page.click("#atlasRoute")
            page.click("#skip")
            page.wait_for_function("document.querySelector('#goal').textContent.includes('Amethyst')")
            page.click("#pause")
            page.get_by_role("button",name="Flight deck",exact=True).click()
            page.click("#map")
            page.get_by_role("button",name="Aether atlas",exact=True).click()
            assert page.is_visible("#atlasChart")
        else:
            rect=page.locator("#card").bounding_box()
            assert rect["x"]>=-1 and rect["x"]+rect["width"]<=width+1,rect
            assert page.locator("#atlasChart").bounding_box()["width"]<=width
        assert not errors,errors
        assert not network,network
        page.close()
    b.close()
print("Atlas: real ephemeris change, Nacre moon scope and stats, Amethyst legacy launch, local map link, 390/320px layouts and offline network checks passed.")
