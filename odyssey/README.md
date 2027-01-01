# NOID Galaxy · Odyssey

**Universe Expansion preview** extends the existing Nadir Passage sector. Plan a route from Haven to Frostline (titanium), Amethyst or Ember (iridium). Combine samples from different rocks by changing your course before the fourth cut. Only safe docking adds virtual minerals to local hangar stores.

## Haven Prime departure

The 11-second launch takes you from the cradle through the bay doors. Two releases, lift and main engine ignition drive the camera vibration and the synthesized motor sound. Space or Skip launch hands over control early. Reduced-motion preference skips the launch. The mission clock starts at handover. Press C or use the C button to cycle chase, cockpit and side views. Switch back from side view for laser targeting.

## Emerald Wake

Select **New mission / Emerald Wake** on the flight deck or choose it on the sector map before takeoff. This standalone contract follows a moving comet. Guidance tracks the next beacon. Dodge oncoming rocks with Q and E, release boost on approach, face the beacon in chase or cockpit view, and hold X (Scan on touch) for 2.4 seconds at 25–174 m and below 52 m/s. Breaking alignment drains partial progress. Press M for the current objective.

Decode all three and dock at Haven to read the rest of the story in the flight report. The reward is cosmetic. Once saved in this browser, emerald engine trails appear above 44 m/s on subsequent flights. The comet and its two tails use a compressed, fictional trajectory.

## Play

Open the built `NOID-Galaxy-Odyssey.html` in a desktop browser with WebGL 2 and hardware acceleration. Chrome or Edge is recommended. Assets and engine code are embedded. There is no server, wallet, pool connection or cryptocurrency mining. The game tries to store paint, difficulty and best times in browser local storage. The speaker button toggles music and effects, which start on launch by default.

- Start with **Launch flight**, or open **Sector map** and choose a waypoint first. **Hangar** lets you inspect the Vesper MK II and select its finish.
- Guidance turns the ship toward the selected destination and slows down on approach. It leaves collision avoidance to the pilot. The orange warning marks a predicted near encounter. Slide sideways early.
- **Caldera** repairs up to two hull points and replenishes boost. **Echo** grants 35 seconds and unlocks a flight log. Each stop works once per flight.
- With the selected deposit in front of you, markers appear within 385 m. Release boost and let guidance brake near 258 m. Hold a marked tip with the mouse or touch, or use R to cycle and hold X to cut. Gold targets yield three units per sample. Release to cool before a thermal trip erases the current cut. Return guidance starts after four samples.
- To dock, get within 75 m of Haven at less than 51 m/s. Release boost on approach. Standard gives you 330 seconds and five hull points. Expert gives you 230 seconds, three hull points, a stronger gravitational pull and faster laser heating.

| Input | Action |
| --- | --- |
| A / D and up / down arrows, or drag | Turn and pitch |
| Q / E | Slide left or right |
| W / S | Raise or lower cruise speed |
| Shift / Space | Boost / brake |
| F | Toggle heading guidance |
| M | Pause and set a course |
| R / X | Select crystal / hold laser |
| Hold pointer on crystal | Aim and fire, release to cool |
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

For a repeatable full-route acceptance test, run `python verify_mission.py`. It builds a temporary test-only HTML with a fixed-step pilot using the same controls and physics, checks cutting and cooling at each deposit, all three beacon scans on the comet route, return, docking and persistence. It is not a real-time rendering or human playtest. The normal build has no test hook.

Run `python verify_launch.py` for an offline launch check. It steps the shipped UI in Chromium, measures engine output with the music muted, pauses, resumes and cycles all three cameras. It skips WebGL draw calls, so check the visuals separately.

## ECHO flight computer (January 2027)

ECHO is the ship's flight computer, separate from the Echo relay. Contextual spoken calls and captions respond to launch, changes of course, hazards, hull damage, time remaining, return and mission results. The waveform button toggles voice independently of music and effects; the choice is saved locally. Voice activates on launch or enabling it, stops when paused or the page is hidden, and critical calls preempt lower-priority speech with no stale queue. Repeated hazard calls are rate-limited.

Bundled Buddy voice clips are preferred on every device. Mission dialogue and common briefing responses use local neural synthesis with a gentle pitch lift and metallic shimmer. The base game has no API, model download or account requirement; captions remain if audio is unavailable. New lines use the optional local neural worker when prepared, or installed local English speech. No live mining is involved.

Pause → ECHO briefing provides local mission instructions, Academy explanations and current ship status. The optional server-side OpenAI adapter is in [echo-api](../echo-api/README.md). The server is deployed but disabled after the single controlled test. The ordinary public game does not send telemetry or generate API requests. On activation, players explicitly opt into fictional telemetry-only requests; quota and billing must be checked first.

`python build-voice-bank.py /path/to/en_US-ljspeech-medium.onnx` regenerates Buddy with Piper and FFmpeg. `python verify_voice.py` checks embedded playback, mute persistence, pause cancellation, offline Academy briefing, captions and mobile header fit in Chromium. Subjective voice quality and game sound balance on real hardware are not certified.

## Implementation

- `main.js` controls the flight, camera, extraction, navigation, HUD and audio.
- `physics.js` and `random.js` populate seven spatial regions from a fresh seed per launch. Gravitational forces change trajectories. A broad-phase sweep finds potential rock collisions before the impulse solver exchanges momentum. The game uses simplified forces and spherical collision volumes.
- `art.js` and `ship.js` generate the hull, stations, crystal deposit, rocks, dust and planets. The black hole uses a custom shader. Distant planets are scenery. The playable area is a bounded sector.
- `physics.test.js` tests field generation, attraction and a two-body collision.

The ship design, Space Grotesk, music and sky artwork carry forward from NOID Galaxy. This pre-hackathon prototype was built with AI assistance. Three.js and Space Grotesk notices are in `THREE-LICENSE.txt` and `assets/SpaceGrotesk.txt` and included in the built HTML.

### ECHO Buddy (Jan 1, 2027)
The embedded mission and briefing lines use the user's preferred Buddy treatment, generated locally
from the MIT-licensed [Piper LJSpeech medium voice](https://huggingface.co/rhasspy/piper-voices/tree/8d2c956a41f53fda9e69322732b123196795ab29/en/en_US/ljspeech/medium)
([public-domain LJSpeech dataset](https://keithito.com/LJ-Speech-Dataset/)).
Regenerate with `build-voice-bank.py`, a local Piper installation and FFmpeg.
The flight deck offers a single optional live-companion choice, remembered on this device and revocable there or in ECHO briefing; it prepares the full local voice during launch (an initial ~95 MB asset download, cached where supported). Local Buddy is active without setup. A dedicated
CPU worker synthesizes new briefing text on-device using Piper phonemization
([source and build](https://github.com/diffusionstudio/piper-wasm), MIT wrapper,
eSpeak NG upstream GPL) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime)
(MIT). Public binary/model files are fetched at fixed versions; no words,
telemetry or personal data are sent to a speech service. The model and config
are SHA-256 checked and cached where supported. The game launches without them.
Bundled clips and captions remain usable offline, with installed local speech
as a fallback for unrecorded messages. This is not a paid OpenAI speech API.

ECHO keeps the four most recent allowed mission events and understands mission
phase, samples/signals, hull, heat, boost, speed and time; local reactions are
deterministic. The optional AI channel uses only those allowlisted fictional
fields. Public live commentary is off by default; a deliberate, locally remembered opt-in permits
at most two automatic discovery reactions per page session, at least sixty
seconds apart, subject to the server's source/day/global caps and expiry.
Hazard commands remain offline and immediate; stale replies are discarded.
