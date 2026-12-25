# NOID Galaxy · Afterglow

Run `python build.py` from this folder, then open `NOID-Galaxy-Afterglow.html` locally in a modern browser. All art, font and audio assets are embedded. No network, account or wallet is needed. This is a flight and resource collection simulation. It performs no proof of work and pays no cryptocurrency.

## Play

Choose a sector on the star map or with the arrows. All three are available immediately. Toggle Expert before launching for a smaller capture window, a faster orbit, less time, two hull points and extra debris. Drag on the canvas to steer or use WASD or the arrow keys. Hold Space to brake, P to pause and R to restart. Touch the center of the station and hold to slow down when returning with a full cargo hold. The ship extracts automatically while in the mint arc. The arc reverses halfway through the run. Only the amber-marked debris, the intact asteroid and the black hole damage the ship. Solar gusts affect its movement. The game field rotates on portrait screens. The audio button controls music and effects. Best times for each sector and difficulty, hull color and difficulty are stored locally where browser storage is available.

## Build

The build reads the shared logo from `../docs/icon.png`. Run `python3 build.py` with Python 3.9+ to rebuild the single file. No packages required. The optional music.py needs numpy and scipy and produces score.wav. The included score.mp3 is already encoded. Use the supplied Space Grotesk license for redistribution.

## Rift preview

Run `python build.py --rift` in this folder. Open `NOID-Galaxy-Rift.html` locally. The optional build starts on Event Horizon. The standard build still starts on Crystal Drift.

- Fly above or below the black hole. Two new amber fragments move in opposite positions on the dotted orbit. The bright disk is visual, while the dark center poses a collision risk.
- On landscape screens, **C** switches between follow and wide views. The follow camera looks ahead and moves closer during extraction. Portrait uses the fixed, rotated playfield. Reduced motion starts with a wide view.
- Only the flight plane affects collisions. The ship and foreground shards use custom 3D projection on Canvas. The disk is a stylized light effect. When the hold fills, a pulse marks the return trip.
- This pre-hackathon experiment uses separate local scores and settings. It runs without a wallet or network connection.

To check both builds with Python Playwright and Chromium, run the commands below from this folder. Set `CHROME` to an existing Chromium executable if needed.

```sh
python build.py
python verify.py
python controls.py
python build.py --rift
python verify.py --rift
python controls.py --rift
```

## Project history

This December 2026 concept is pre-existing work for any future 2027 competition entry. It extends Crystal Drift and the second flight prototype, reusing their space art, rendering utilities and flight mechanics. Afterglow adds the projected polygonal ship, hangar, interactive sector map, three routes, station, crystal fracture, storms, vortex, local best times and soundtrack. The ship uses a custom 3D projection onto Canvas 2D, with planar flight physics. Scores remain on the device.

## Optional tests

Run python3 verify.py and python3 controls.py from this folder with Python Playwright and Chromium installed. Set CHROME to an absolute executable path if needed. The first script drives the physics simulation with synthetic inputs. The second exercises actual browser controls at four viewport sizes.
