"""Build the self-contained lab page. No server, network or GPU is used."""
from base64 import b64encode
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT.parent / "game"


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def build():
    parts = [
        "const K=" + read("constants.json") + ";",
        "const shader=" + chr(96) + read("kernel.wgsl") + chr(96) + ";",
        read("cpu.js"), read("gpu.js"), read("app.js"),
    ]
    page = read("frame.html").replace("/*CODE*/", "\n".join(parts))
    icon = b64encode((ROOT.parent / "docs/icon.png").read_bytes()).decode()
    page = page.replace("../docs/icon.png", "data:image/png;base64," + icon)
    page = page.replace("NOTICE_TEXT", escape(read("NOTICE")))
    for name, mime in [("type.woff2", "font/woff2"), ("deep-space.webp", "image/webp")]:
        encoded = b64encode((ASSETS / name).read_bytes()).decode("ascii")
        page = page.replace(name, f"data:{mime};base64,{encoded}")
    page = page.replace("/*LOCAL*/ null", "/*LOCAL*/null")
    if page.count("/*LOCAL*/null") != 1:
        raise ValueError("Missing bridge token placeholder")
    (ROOT / "Galaxy-PoW.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()
