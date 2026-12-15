from pathlib import Path
from base64 import b64encode
import argparse

parser = argparse.ArgumentParser(description="Build the self-contained NOID Gravity game")
parser.add_argument("--rift", action="store_true", help="Build the Event Horizon visual preview")
preview = parser.parse_args().rift
root = Path(__file__).resolve().parent


def read(filename):
    return (root / filename).read_text(encoding="utf-8")


src = "\n".join([
    read("gravity.js"), read("model.js"), read("cosmos.js"),
    read("rift.js") if preview else "const rift = null;",
    read("engine.js"), read("ui.js"),
])
s = read("template.html").replace("/*code*/", src).replace("LICENSE", read("SpaceGrotesk.txt"))
for f in root.iterdir():
    mime = {".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg"}.get(f.suffix)
    if mime:
        s = s.replace(f.name, "data:" + mime + ";base64," + b64encode(f.read_bytes()).decode())
name = "Rift" if preview else "Afterglow"
(root / f"NOID-Gravity-{name}.html").write_text(s, encoding="utf-8")
