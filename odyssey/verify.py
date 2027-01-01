"""Smoke-test the standalone Odyssey build without a web server."""

import os
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: errors.append(req.url)
            if req.url.startswith(("http:", "https:")) else None)
    page.goto(Path(__file__).with_name("NOID-Galaxy-Odyssey.html").resolve().as_uri())
    page.wait_for_function("document.querySelector('#paint').children.length === 5")
    assert page.evaluate("typeof window.runSeededMission") == "undefined"
    page.click("#bay")
    page.click("#paint button:nth-child(3)")
    assert page.text_content("#finish") == "Ion"
    page.click("#deck")
    page.click("#expert")
    page.click("#map")
    page.click('button[value="2"]')
    page.click("#options button:first-child")
    page.click("#skip")
    page.wait_for_function("document.querySelector('#goal').textContent.includes('Caldera')")
    assert "Expert" in page.text_content("#status")
    assert "ECHO · Haven cleared" in page.text_content("#notice")
    assert page.get_attribute("#notice", "role") == "status"
    page.keyboard.press("f")
    page.keyboard.down("Shift")
    page.wait_for_function("document.querySelector('#hint').textContent.includes('Manual')")
    page.wait_for_function("!document.querySelector('#energy').textContent.startsWith('100%')")
    page.keyboard.up("Shift")
    page.keyboard.press("m")
    page.click('button[value="1"]')
    page.click("#options button:first-child")
    page.wait_for_function("document.querySelector('#goal').textContent.includes('Amethyst')")
    for key in ("h", "p"):
        page.keyboard.press(key)
        assert page.is_visible("#modal")
        page.keyboard.press("Escape")
        assert not page.is_visible("#modal")
    assert not errors, errors
    print("Odyssey controls and offline checks passed.")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROME") or None,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        try:
            check(browser.new_page(offline=True, viewport={"width": 1280, "height": 720}))
        finally:
            browser.close()
