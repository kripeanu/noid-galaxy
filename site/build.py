"""Create a static, public-only site. Run after building Odyssey."""
from pathlib import Path
import os
import subprocess
from shutil import copyfile

site = Path(__file__).resolve().parent
root = site.parent
out = site / "dist"
(out / "play").mkdir(parents=True, exist_ok=True)
for name in ("index.html", "main.css", "site.js", "nadir.webp", "404.html", "_headers"):
    copyfile(site / name, out / name)
for src, dest in {
    "docs/cover.jpg": "cover.jpg",
    "docs/icon.png": "icon.png",
    "odyssey/assets/type.woff2": "space.woff2",
    "odyssey/assets/SpaceGrotesk.txt": "SpaceGrotesk.txt",
    "odyssey/assets/score.mp3": "flight.mp3",
}.items():
    copyfile(root / src, out / dest)
# Small pieces fit the direct upload transport. The browser rejoins the original MP4.
movie = (root / "docs/odyssey-trailer.mp4").read_bytes()
for part in range(4):
    (out / f"odyssey-{part}.bin").write_bytes(movie[len(movie)*part//4:len(movie)*(part+1)//4])

# Build the hosted version with a sibling voice bank, keeping the standalone game self-contained.
subprocess.run(["node","build.js"],cwd=root/"odyssey",env={**os.environ,"NOID_HOSTED_HTML":str(out/"play/index.html")},check=True)
# Optional device-local neural voice. No large model is bundled or downloaded at launch.
voice_out=out/"echo-voice"
voice_out.mkdir(exist_ok=True)
(voice_out/"bank.js").write_text("globalThis.__ECHO_VOICE_BANK__="+(root/"odyssey/voice-bank.json").read_text().strip()+";\n")
for src,dest in {
    "odyssey/echo-local-worker.js":"worker.js",
    "odyssey/node_modules/@diffusionstudio/piper-wasm/build/piper_phonemize.js":"piper.js",
    "odyssey/node_modules/onnxruntime-web/dist/ort.wasm.min.js":"ort.js",
}.items():
    copyfile(root/src,voice_out/dest)

# Only the hosted edition has a sibling Canvas game to fall back to.
(out / "classic").mkdir(exist_ok=True)
copyfile(root / "game/NOID-Galaxy-Afterglow.html", out / "classic/index.html")
play = out / "play/index.html"
html = play.read_text(encoding="utf-8")
marker = "<script>window.addEventListener('error',function(){"
assert marker in html
fallback = """<script>
window.addEventListener('error',function(event){
  if (/webgl|creating gl context/i.test(event.message)) {
    location.replace('/classic/');
  }
});
</script>"""
if os.environ.get("ECHO_API_ENABLED") == "1":
    from datetime import datetime, timezone
    expiry=os.environ.get("ECHO_API_UNTIL","")
    moment=datetime.fromisoformat(expiry.replace("Z","+00:00"))
    if moment.tzinfo is None or moment<=datetime.now(timezone.utc):
        raise ValueError("ECHO_API_UNTIL must identify a future UTC pilot expiry")
    expiry=moment.astimezone(timezone.utc).isoformat().replace("+00:00","Z")
    html = html.replace('<meta name="echo-api" content="disabled">','<meta name="echo-api" content="enabled">',1)
    html = html.replace('<meta name="echo-until" content="">',f'<meta name="echo-until" content="{expiry}">',1)
play.write_text(html.replace(marker, fallback + marker, 1), encoding="utf-8")
