# NOID Galaxy · Odyssey

**Nadir Passage** is a standalone 3D flight expedition based on NOID Galaxy Rift. The ship leaves Haven, crosses approximately 6 km of space, extracts crystals from Amethyst and returns with a full hold. This edition contains one sector and two difficulty modes. It leaves Rift and the separate Galaxy Lab untouched.

## Play

Open the built `NOID-Galaxy-Odyssey.html` in a desktop browser with WebGL 2 and hardware acceleration. Chrome or Edge is recommended. Assets and engine code are embedded. There is no server, wallet, pool connection or cryptocurrency mining. The game tries to store paint, difficulty and best times in browser local storage. Turn on audio with the speaker button.

- Start with **Launch flight**, or open **Sector map** and choose a waypoint first. **Hangar** lets you inspect the Vesper MK II and select its finish.
- Guidance turns the ship toward the selected destination and slows down on approach. It leaves collision avoidance to the pilot. The orange warning marks a predicted near encounter. Slide sideways early.
- **Caldera** repairs up to two hull points and replenishes boost. **Echo** grants 35 seconds and unlocks a flight log. Each stop works once per flight.
- Within 226 m of Amethyst, orbit capture begins. Follow the green arc using short taps. At half cargo the target reverses. Full cargo sets course for Haven.
- To dock, get within 75 m of Haven at less than 51 m/s. Release boost on approach. Standard gives you 290 seconds and five hull points. Expert gives you 195 seconds, three hull points, a stronger gravitational pull and a narrower, faster extraction arc.

| Input | Action |
| --- | --- |
| A / D and up / down arrows, or drag | Turn and pitch |
| Q / E | Slide left or right |
| W / S | Raise or lower cruise speed |
| Shift / Space | Boost / brake |
| F | Toggle heading guidance |
| M | Pause and set a course |
| A / D during extraction | Move along the orbit |
| X during extraction | Leave the orbit early |
| H / P / Esc | Help / pause / back |

## Build from source

Use Node.js 24 and npm. From the `odyssey` directory run the following commands.

```sh
npm ci
npm test
npm run build
```

Open the resulting `NOID-Galaxy-Odyssey.html`. The file `index.html` is the input template. The build embeds the script bundle, music, font, shared icon from `../docs/icon.png` and sky texture.

## Optional browser check

Install Python Playwright and Chromium, then run `python verify.py` here. Set `CHROME` to an existing Chromium executable if needed. The check opens the packaged game offline and exercises the hangar, Expert mode, navigation, boost, manual flight and pause. It also checks the ECHO launch caption and confirms the normal build contains no mission-test hook. It reports browser errors or attempted HTTP requests.

For a repeatable full-route acceptance test, run `python verify_mission.py`. It builds a temporary test-only HTML with a fixed-step pilot using the same controls and physics, checks the reversal at half cargo, return and docking, and verifies the saved best time. It is not a real-time rendering or human playtest. The normal build has no test hook.

## ECHO flight computer (January 2027)

ECHO is the ship's flight computer, separate from the Echo relay. Contextual spoken calls and captions respond to launch, changes of course, extraction, polarity reversal, hazards, hull damage, time remaining, return and mission results. The waveform button toggles voice independently of music and effects; the choice is saved locally. Voice activates on launch or enabling it, stops when paused or the page is hidden, and critical calls preempt lower-priority speech with no stale queue. Repeated hazard calls are rate-limited.

Speech uses an installed local English browser voice when available. If unavailable or synthesis fails, 34 bundled synthetic radio clips cover the current event variants, including destinations and hull levels. The fallback has no API, network load, or account requirement; captions remain if audio is unavailable. Device voices vary. This is event-driven game logic, not generative AI conversation. No live mining is involved.

`node build-voice-bank.mjs` regenerates the original fallback clips with FFmpeg/libflite. `python verify_voice.py` checks embedded audio playback with native synthesis disabled, mute persistence, pause cancellation, captions, and mobile header fit in Chromium. It does not judge subjective voice quality or certify native speech on every device. Keyboard and touch arc commands remain visible in the HUD and canvas.

## Implementation

- `main.js` controls the flight, camera, extraction, navigation, HUD and audio.
- `physics.js` and `random.js` populate seven spatial regions from a fresh seed per launch. Gravitational forces change trajectories. A broad-phase sweep finds potential rock collisions before the impulse solver exchanges momentum. The game uses simplified forces and spherical collision volumes.
- `art.js` and `ship.js` generate the hull, stations, crystal deposit, rocks, dust and planets. The black hole uses a custom shader. Distant planets are scenery. The playable area is a bounded sector.
- `physics.test.js` tests field generation, attraction and a two-body collision.

The ship design, Space Grotesk, music and sky artwork carry forward from NOID Galaxy. This pre-hackathon prototype was built with AI assistance. Three.js and Space Grotesk notices are in `THREE-LICENSE.txt` and `assets/SpaceGrotesk.txt` and included in the built HTML.
