"""Exercise the offline page and local bridge without connecting to a pool."""
import os
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto((ROOT / "Gravity-PoW.html").as_uri())
    assert page.is_hidden("#pool") and page.is_hidden("#network")
    assert page.evaluate("bridge === null && current === null")
    print("Offline page opened with no active session.")
    if os.getenv("CHECK_WEBGPU") == "1":
        passed = page.evaluate("""async () => {
          const gpu = await openGPU();
          try {
            const results = [];
            for (const [i, v] of K.tests.entries()) {
              const job = prepare(v);
              const offset = 7 * i + 3;
              const bytes = await gpu.batch(job, nonce(job, -offset), 64);
              results.push(check(job, digest(bytes, offset)));
            }
            return results;
          } finally {
            gpu.destroy();
          }
        }""")
        assert passed == [True] * 6, passed
        print("Matched all six GPU reference cases.")
    proc = subprocess.Popen(["node", "bridge.mjs"], cwd=ROOT, stdout=subprocess.PIPE,
                            text=True, encoding="utf-8")
    try:
        url = proc.stdout.readline().strip().split()[-1]
        assert url.startswith("http://127.0.0.1:")
        page.goto(url)
        assert page.is_visible("#network") and page.is_visible("#pool")
        assert page.is_disabled("#connect") and not page.is_checked("#consent")
        assert page.evaluate("current === null")
        status = page.evaluate("async () => (await fetch('/session', {method:'POST'})).status")
        assert status == 403
        assert not errors, errors
        print("Bridge idle, consent unchecked, malformed request rejected.")
    finally:
        proc.terminate()
        proc.wait(timeout=5)
        browser.close()
