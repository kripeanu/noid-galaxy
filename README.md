![NOID Galaxy cover with a ship banking around a black hole](docs/cover.jpg)

# NOID Galaxy

[**Visit NOID Galaxy**](https://noidgalaxy.app/) · [Play Odyssey](https://noidgalaxy.app/play/) · [Hackathon entry](https://hackathon.parano1d.org/projects/noid-gravity-a44bbc7b) · [X](https://x.com/NoidGalaxy) · [Project logo](docs/logo.png)

**Emerald Wake · 1 January 2027**

A beacon in the tail of a passing comet is broadcasting your own ship ID. Open [the flight deck](https://noidgalaxy.app/play/) and select **New mission / Emerald Wake**. Leave Haven through a working launch bay, intercept three drifting signals and make it home to unlock emerald engine trails. The materials, transmissions and rewards in this preview are simulated.

**Universe Expansion** — Launch from Haven Prime. Press **C** to cycle chase, cockpit and side cameras. Choose Frostline, Amethyst or Ember. Track individual crystals from the chase camera, manage laser heat and bring four samples home. Virtual materials persist locally after docking.

**Parano1d Global Hackathon · Gaming & NFTs**

**Pre-hackathon work as of 25 December 2026** · The flight games simulate extraction. Only the separate Galaxy Lab has connected to a mining pool.

[Download Odyssey for offline play](odyssey/NOID-Galaxy-Odyssey.html?raw=true) · [Watch the 59-second trailer](docs/odyssey-trailer.mp4?raw=true) · [Source and controls](odyssey/)

**January 1, 2027:** ECHO is a contextual onboard voice and caption system in Odyssey (online 3D and standalone). Buddy uses bundled locally synthesized character audio; a hosted optional device-local voice can speak new text. ECHO tracks recent mission events and offers contextual briefings. A single controlled OpenAI text call was successfully tested on the live 3D game (244 tokens, dashboard displayed $0.00); the server was disabled immediately afterward. Optional AI reactions are prepared with explicit opt-in and hard application caps, not active by default. The older 2D Classic fallback is separate. [Development log](docs/DEVELOPMENT.md).

## What existed before the hackathon

On 25 December I renamed the project to **NOID Galaxy** and refreshed the logo, cover, game builds, screenshots and trailer titles. The [development log](docs/DEVELOPMENT.md) tracks the earlier work in this same repository.

I built the following prototypes and prepared the media before the 1–14 January 2027 build period. I used AI assistance from Echo (OpenAI ChatGPT) for implementation, testing, research, writing, artwork and trailer production.

| Pre-existing work | What already works |
| --- | --- |
| [Early flight prototypes and Afterglow](game/) | Crystal Drift and the second flight prototype led to a Canvas flight game with three sectors, Expert mode, a hangar, a map, saved times, music and introductory Galaxy Academy tips. |
| [Rift](game/README.md#rift-preview) | Event Horizon gained a follow camera, a wide view, an animated accretion disk and two orbiting hazards. |
| [Odyssey](odyssey/) | A separate Three.js and WebGL 2 expedition with a 3D ship, moving debris, collisions, gravity, optional stops, guided and manual flight, simulated extraction and docking. |
| [Galaxy Lab 0.2](lab/) | CPU and WebGPU reference checks, a local benchmark, a Node.js bridge and an opt-in Stratum test. Suprnova accepted one share in a separate test session. |
| [Public homepage](site/) | The December site includes an animated space scene, trailer, hackathon countdown, guide and FAQ. Browsers without WebGL 2 can play Afterglow in 2D. |
| [Project media](docs/) | Cover, logo, gameplay images, earlier previews and the Odyssey trailer. Two edits of the Odyssey trailer were made. Only the edit with an original score and sound effects is included here. |

**January progress:** Galaxy Academy offers an opt-in historical Poseidon2b check triggered by virtual extraction. This is not live pool mining. An experimental [local flight edition](lab/README.md#optional-flight-linked-proof-of-work-local-desktop-edition) implements explicit, bounded WebGPU work via the existing loopback bridge; the integration has offline lifecycle and mocked-protocol tests, not a verified live flight share. All current missions work offline without a wallet.

Odyssey reuses the earlier ship design, sky, soundtrack and Space Grotesk font. It uses Three.js for rendering and Rolldown for bundling. Galaxy Lab uses Suprnova’s published protocol and test vectors, plus field conversion constants from Parano1d. See the [source credits](lab/NOTICE) and [development log](docs/DEVELOPMENT.md).

## Odyssey · Nadir Passage

![Vesper flying through the asteroid belt toward Amethyst in Odyssey](docs/odyssey.jpg)

Download the HTML above (use **Download raw file** if GitHub opens a preview) and open it locally in a desktop browser with WebGL 2 and hardware acceleration. The file includes the engine and assets. No installation is needed to play.

1. Choose **Launch flight** for the direct route, or press **M** to detour through Caldera for repairs or Echo for 35 extra seconds.
2. Guidance points you toward your destination. Use **Q / E** to dodge sideways, **Shift** to boost and **Space** to brake. Press **F** for manual flight.
3. Hold the pointer on a marked crystal, or select with **R** and hold **X**. Release to cool. Gold seams give triple yield. After four samples, slow below 51 m/s within 75 m of Haven.

The [trailer](docs/odyssey-trailer.mp4) mixes gameplay with scripted camera shots rendered using the game engine. Some shots use a simplified flight display. The [Odyssey guide](odyssey/README.md) covers controls, dependencies and tests.

## Afterglow · Three short missions

From the root of this repository, run the following with Python 3.9 or newer. On Windows you can use `py` and on macOS or Linux you can use `python3`.

```sh
python game/build.py
```

Open **`game/NOID-Galaxy-Afterglow.html`** in a browser. The build embeds the artwork, font and soundtrack into one file. No package installation is needed to play.

1. Start with **Crystal Drift**. Steer with WASD, arrow keys or a drag. Hold Space to brake.
2. Stay inside the mint arc as it moves. Watch for its direction change at half cargo.
3. Return to the station and slow down to dock. Press P to pause or R to retry.

![Event Horizon in the playable prototype, with Haven on the left and the extraction arc on the right](docs/flight.jpg)

| Sector | Mission | What changes |
| --- | --- | --- |
| Cygnus Belt | Crystal Drift | Track an orbit that reverses mid-flight. |
| Helios Reach | Solar Tempest | Correct your course during solar gusts. |
| Nadir Rift | Event Horizon | Navigate around the black hole and bring the crystals home. |

All three sectors have an Expert mode. The hangar, sector map, best times and short Galaxy Academy tips are in the [game source](game/).

## Rift preview · Event Horizon

Try a separate December visual experiment with a follow camera, a luminous accretion disk and two additional fragments orbiting the black hole. Press **C** during a landscape flight to switch to the wide view. The rocks marked in amber can damage your ship. The crystals drifting past the camera are scenery.

```sh
python game/build.py --rift
```

Open **`game/NOID-Galaxy-Rift.html`** and launch Event Horizon. Its scores and settings are separate from Afterglow. The preview works offline and performs no mining. [Preview notes and checks](game/README.md#rift-preview).

## What the mining experiment showed

The [Galaxy Lab](lab/) prototype runs Poseidon2b in a WebGPU compute shader. A JavaScript CPU reference checks the results. A local Node.js bridge handles the pool connection.

| December test | Observation |
| --- | --- |
| Reference cases | CPU 6/6 and GPU 6/6 on a laptop with an NVIDIA RTX 4060 |
| Offline benchmark | About 1.72 MH/s during one eight-second run |
| Separate live session | Suprnova acknowledged one share after 27.9 seconds, with zero rejections |

These figures describe one setup. The benchmark ran outside gameplay. The live test used Cloudflare WARP after direct connections timed out. One accepted share confirms pool acknowledgement. It does not establish a typical share interval, a block discovery or a payment.

To reproduce the offline checks, run `python lab/build.py` and `node lab/ref.cjs`. See the [lab guide](lab/README.md) for the optional, time-limited live test. It requires explicit consent and a public receiving address. Mining uses electricity and can heat the device. Never provide wallet secrets.

## What I plan to build during the hackathon

During 1–14 January 2027, the first milestone is one mission that connects flight to voluntary proof of work. The pilot should be able to finish with mining switched off. With consent, entering the extraction arc will start small batches of GPU work. Leaving the arc, pausing, switching tabs, disconnecting or ending the mission will stop new work.

- [x] Local edition checks a historical GPU vector before arming and displays a stop control; live pool availability is checked only after extraction begins.
- [ ] Measure actual flight responsiveness on a physical GPU; work is isolated in a dedicated worker and bounded.
- [ ] Send a pulse back to Haven only when the pool confirms a share.
- [x] Explain the offline historical replay and zero live shares in Galaxy Academy and the flight report.
- [ ] Verify a consenting live flight-to-pool session on physical hardware (local integration implemented; tests use offline fixtures).

Flight time and cargo will determine the score. A player should be able to set a personal best on a run with no accepted shares.

## Project notes

- [Development log](docs/DEVELOPMENT.md) records the starting point and verification steps.
- [Afterglow](game/README.md) includes controls, build notes and browser tests.
- [Galaxy Lab](lab/README.md) covers the offline test, the optional pool session and limitations.

Independent community project by [@kripeanu](https://github.com/kripeanu).

Third-party notices are included for [Three.js](odyssey/THREE-LICENSE.txt), [Space Grotesk](game/SpaceGrotesk.txt) and [Galaxy Lab dependencies and reference material](lab/NOTICE).
