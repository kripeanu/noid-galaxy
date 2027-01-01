"""Fixed-step, seeded mission integration test. Uses a temporary test bundle.
No real mining, server or GPU performance claims. Normal builds expose no hook.
"""
import os
from pathlib import Path
import subprocess
import tempfile
import json
from playwright.sync_api import sync_playwright


def check(browser, path, route):
    page = browser.new_page(offline=True, viewport={"width": 1280, "height": 720})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: errors.append(req.url)
            if req.url.startswith(("http:", "https:")) else None)
    # The fixed-step pilot advances simulation itself. Avoid racing the animation loop.
    page.add_init_script("window.requestAnimationFrame = () => 0")
    page.goto(path.as_uri())
    page.wait_for_function("typeof window.runSeededMission === 'function'", polling=100)
    result = page.evaluate(f"window.runSeededMission(17,false,{route})")
    print(json.dumps(result, indent=2))
    assert result["seed"] == 17 and result["full"]
    if route == 7:
        assert result["persisted"]["stores"]["Emerald"] == 1
        assert "Emerald engine trails unlocked" in result["content"]
        assert not result["laser"]
    else:
        assert result["laser"] and result["cooled"]
    assert result["heading"] == "Safe return" and result["category"] == "Cargo delivered"
    assert result["cargo"] == 1 and result["hp"] > 0
    assert abs(result["persisted"]["best"][next(iter(result["persisted"]["best"]))] - result["age"]) < 0.001
    if route != 7:
        assert "This flight simulated extraction" in result["content"]
        assert result["persisted"]["stores"][{1:"Amethyst",5:"Titanium",6:"Iridium"}[route]] >= 4
        assert any("ECHO · Hold full" in line for line in result["events"])
    assert not errors, errors
    print("Seeded mission, docking and persistence passed.")
    page.close()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp) / "test-mission.html"
        subprocess.run(["node", "build.js"], cwd=Path(__file__).parent,
                       env={**os.environ, "NOID_MISSION_TEST_HTML": str(path)}, check=True)
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None,
                                        args=["--use-gl=angle", "--use-angle=swiftshader",
                                              "--enable-unsafe-swiftshader"])
            try:
                for route in (1,5,6,7):
                    check(browser, path, route)
            finally:
                browser.close()
