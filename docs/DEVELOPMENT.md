# Development log

## 1 January 2027 · ECHO API safety setup

Confirmed the owner's Cloudflare Workers Free plan and OpenAI complimentary-token enrollment, created a dedicated API project restricted to the eligible pinned text model, and provisioned the separate disabled Worker and SQLite budget on the narrow /api/echo route. Maximum 25 attempts/day across the game and 3/day per day-scoped pseudonymous source, an explicit activation expiry and fail-closed behavior. No API key or paid resource created in code; the public game still makes no API calls. Unit tests include actual Node SQLite transactions; live OpenAI usage is unverified and disabled pending secure key entry and cost-risk approval.

## 1 January 2027 · ECHO personality and optional AI briefing preparation

Built on the published Emerald Wake commit, preserving cinematic departure, three deposits and the comet mission. Replaced the generic system voice preference with a single, original, filtered robotic radio voice (56 spoken variants); added playful commentary for ignition, recovered samples, thermal lockout and the comet signals. Pause opens a local mission, Academy and status briefing. The optional OpenAI adapter validates fictional telemetry, uses a secret server-side and reserves a global daily request budget; it is disabled and not deployed pending verified quota and owner setup. No real API requests or costs were incurred.

## 1 January 2027 · Emerald Wake

Developed with ChatGPT assistance on the Universe Expansion branch, following `5fc3c93`.

- Rebuilt departure as a continuous sequence. Two clamps release, the platform drops, the ship lifts and the bay opens. Main thrust accelerates the ship over 165 m to the same velocity used at flight handoff. Web Audio effects and camera impulses follow the launch clock. Skip and reduced-motion support remain available.
- Added a moving comet with a dust plume, ion tail and three drifting beacons. The new recovery mission uses alignment, range, speed and time on target. Docking reveals the recording, a Galaxy Academy note and a locally saved cosmetic reward.
- Added state tests for departure and beacon recovery. Extended the offline fixed-step pilot to fly all three mining routes and the new contract. Added a separate Chromium launch, sound and camera check. Rendering was also inspected in software WebGL. Hardware performance and human difficulty still need playtesting.

This is a separate preview. Extraction remains simulated. Galaxy Lab, pool access, wallets and ECHO voice technology are unchanged.

## 1 January 2027 · Haven Prime flight preview

Added a real-time 3D station, a hand-drawn interpretation of the Parano1d mark, a skippable launch and three camera positions with ChatGPT assistance. The cockpit frame is a first pass. The side view is for sightseeing. Extraction still uses virtual resources.

## 1 January 2027 · Universe Expansion branch preview

Built with ChatGPT assistance on top of 7122828. Added two chart destinations, rotating mineral targets, thermal lockouts, mixed cargo and local stores at Haven. Replaced the top-down extraction arc with direct laser cuts in the existing 3D flight camera. The seeded test uses keyboard control and checks the three routes separately. The deposits are simulated. No changes to Galaxy Lab, voice technology, live pool connections or wallet access. This preview is separate from production.

## 1 January 2027 · Hackathon day 1: repeatable flight and ECHO

Baseline: `ea9b9fca260c1bfee99723dd2624e335190277a8` (25 December 2026). The following additions were made during the official build period with Echo (OpenAI ChatGPT) assistance.

- Added offline ECHO contextual flight captions and keyboard/touch extraction cues in the HUD. ECHO is separate from the Echo relay.
- Added a fixed-step mission acceptance test using the actual game controls and physics in a temporary test bundle; the production HTML does not expose the test hook. Seed 17: two evasive maneuvers, half-cargo reversal, 100% simulated cargo, safe Haven return, 5/5 hull, 158.2 simulated seconds and saved best time.
- Verified with Node 24 (5 unit tests), reproducible local bundle and offline Chromium 158 smoke test (software rendering) plus the full fixed-step test. No hardware GPU benchmark or human playtest. No pool connection, share or payout in flight; the December Galaxy Lab share remains a separate result.

### Day 1 evening · ECHO speaks

- Added event-driven spoken flight calls with local English synthesis, 34 embedded synthetic fallback clips, a separate persistent ECHO voice toggle, rate-limited hazards and priority interruption. Captions are always available; no API account, external speech service or real mining is required. This is a scripted contextual companion, not a live conversational model.
- All 9 Node tests passed, and every fallback MP3 decoded with audible-frequency signal. Software-rendered offline Chromium verified the actual fallback playback clock, mute persistence, pause cancellation, captions and 320/390 px header layout. The original browser smoke and seeded full mission passed again (158.2 simulated seconds, all cargo delivered, 5/5 hull). Adrian confirmed seeing the earlier ECHO captions in the published game; audible output quality on his hardware still needs his feedback.
- Live build: [Odyssey 3D](https://noidgalaxy.app/play/); the separate Classic fallback does not include these changes.

## 15 December 2026 · Initial public source snapshot

This snapshot records work done before the January 2027 build period. The commits import existing prototypes and document the starting point. Earlier local iterations included the second flight prototype and Crystal Drift.

### Flight

Afterglow uses a custom ship projection drawn with Canvas 2D and planar flight physics. Its moving extraction zone currently fills simulated cargo. The three routes, hangar, flight controls, music, saved times and introductory Academy tips work offline.

### Proof of work

Galaxy Lab 0.2 runs separately. The local bridge logs DNS, TCP, TLS, Stratum subscription and authorization independently. Two direct TCP timeouts motivated a separate connection check. A later session reached Suprnova through WARP and the pool confirmed one candidate. No payout was verified. InnovLab has only passed a TCP reachability check.

### Reproducing the checks

Run from the repository root. These checks use local files and a loopback server. They do not submit pool work.

```sh
python game/build.py
python lab/build.py
node lab/ref.cjs
node --check lab/bridge.mjs
```

For the optional browser checks, install Playwright and Chromium in your Python environment.

```sh
python -m pip install playwright
python -m playwright install chromium
python lab/verify.py
cd game
python verify.py
python controls.py
```

The flight checks drive all three routes at both difficulty settings. Control checks cover four viewport sizes. The lab checks verify that the offline page hides network controls, the bridge starts idle and the live button requires consent and a successful device check. Set the CHROME environment variable to use a local Chromium executable.

## 15 December 2026 · Rift

The [Rift preview](../game/README.md#rift-preview) adds a follow camera, a second view and moving hazards to Event Horizon. It retains the original planar physics. Afterglow remains available as a separate build.

## 18 December 2026 · Odyssey and trailer

All work in this entry predates the January build period. [Odyssey](../odyssey/) adds a separate WebGL 2 game to the existing prototypes. Nadir Passage has a six-kilometre outbound route, a return leg and two optional stops. Each flight starts with a new debris field. The simulation uses simplified gravity and spherical collisions. The ship design, music, font and sky texture carry over from the earlier prototypes.

The 59-second trailer was also produced before the hackathon. The video combines game footage with scripted flights, extra camera angles, an adapted instrument display, titles and sound design. The public edit uses music based on the game's original score. Extraction in the trailer is simulated. The pool acknowledgement above came from Galaxy Lab alone.

### Reproduce the Odyssey checks

With Node.js 24, run these commands from the repository root.

```sh
cd odyssey
npm ci
npm test
npm run build
```

The tests cover reproducible fields, gravitational attraction and a two-rock collision. The [browser check](../odyssey/verify.py) exercises the packaged HTML offline. With Python Playwright and Chromium installed, run `python verify.py` from the same folder. You can set `CHROME` to a local Chromium executable.

## 25 December 2026 · NOID Galaxy

The project adopted the name NOID Galaxy to match its planned domain, `noidgalaxy.app`. The preceding snapshot is commit `d4a622c`. This pre-hackathon update covers the [logo](logo.png), [cover](cover.jpg), trailer titles, screenshots, game and lab interfaces, filenames and documentation. The public trailer retains the original score.

The games keep their existing save keys. Browser storage depends on the site and browser profile. For local HTML files, renaming or moving the file can also change which saves the browser can see. To keep the same path, back up the earlier file and use its filename for the new build.

Rebuild Galaxy Lab and restart its local bridge together. The client and bridge now use the same `x-galaxy` header and the pool worker name is `galaxyLab`. Flight and live pool testing remain separate.

## 25 December 2026 · Public flight preview

Before the build period I published [the homepage](https://noid-galaxy.pages.dev/) on Cloudflare Pages. It uses new AI-assisted key art, moving star and ship effects, the original game score, the public trailer and a UTC countdown. It links to the existing hackathon entry, X and GitHub. The [site build](../site/) packages Odyssey and a Canvas fallback for devices without WebGL 2. Both simulate extraction. The deployment excludes the separate lab, bridge, private media and any wallet functionality.

### Next experiment

Measure frame times with mining off and during short, opt-in extraction windows. Verify that no new batches are scheduled outside the arc. Preserve the same win condition for every player, regardless of GPU speed.

## 1 January 2027 · Haven orbit and pilot controls

Built the Aether atlas, then a physically motivated Haven orbital backdrop and a diegetic Vesper cockpit. Added original generated surface/weather textures, phase and eclipse geometry, actual instrument state, assisted/inertial profiles, explicit guidance override, and adjustable keyboard/touch/gamepad controls. Retained the existing expedition routes and simulated extraction. The next step is a physically situated authored destination with scientific interaction and return.

Verification: 40 Node logic tests passed; four seeded acceptance routes passed (154.588 s, 135.255 s, 203.122 s and 87.288 s simulated time, 5/5, 5/5, 5/5 and 4/5 respectively). Local Chromium verified pilot switching, braking, guidance, mocked gamepad, launch, offline voice, and actual software WebGL rendering at 1280, 390 and 320 px. Real-device GPU performance and physical controllers remain untested. No live API traffic or real mining was performed for this increment.

## 2 January 2027 · Aureon/Nacre field science

The first full remote science expedition is now playable from the Aether atlas: Haven departure, explicitly compressed transfer, a physically scaled ringed giant and close icy moon, two range/heading/speed-gated observations, transfer beacon and Haven docking. Original ray-based procedural giant/rings/icy terrain, flowing plume particles and surface clearance; seven new locally rendered Buddy voice cues (85 total) and an offline mission/Academy briefing. Completed observations are stored on-device in the Research archive. No live model requests are issued for Nacre, no real-world measurements or pool/mining claims.

Acceptance: 42 logic tests; fixed-step Nacre route completed both observations and returned to Haven in 70.622 local flight seconds plus 9.0 seconds of compressed transfers, hull 5/5, saved record available after returning to deck. All four original fixed-seed routes passed unchanged. Local software-rendered WebGL verified desktop 1280x720 and 390/320 px portrait launch, transfer and cockpit. Real GPU performance, human play and physical gamepads are not established by these tests.

## 2 January 2027 · Silent Ark / logistics recovery

Added an authored 2.4 km derelict in the canonical high Haven orbit. Fly a long port-side approach, recover three records from the abandoned cargo carrier (registry, radiator fault, crew evacuation), then transfer and dock at Haven. Original industrial geometry uses instanced draw batches and separate collision envelopes. The external survey view enables close scale comparison with Vesper. Seven new local Buddy cues (92 total), context-specific offline briefing, and saved archive record. No remote API, paid service, pool share or actual mining claim.

Acceptance: 45 logic tests; assisted Ark route recovered all three logs and docked with 5/5 hull in 104.167 local simulated seconds plus approximately 9 seconds of labelled compressed travel. Minimum sampled hull clearance ~200 m on the scripted safe route; collision logic tested separately. Local WebGL frames at desktop 1280×720, 390×844 and 320×665, including the Ark survey camera on desktop. Prior five routes were retained. GPU/hardware performance is not inferred from software Chromium.

### 2 January — Galaxy Academy / bounded historical PoW replay

Explorer launches without mining. On the deck, Galaxy Academy introduces nonce,
Poseidon2b, target, pool acknowledgment and payout distinctions, with a knowledge
check. Explicitly arm a single historical replay (not persisted). In a local ore
mission, the first completed virtual extraction triggers one known-nonce CPU
reference verification of published block 48700 inside a dedicated worker.
No GPU mining, nonce search, wallet, network or pool; no real rewards. Leaving
the extraction arc, opening a modal, ending the mission, hiding/blur/pagehide,
or the Stop button cancels it. A 15-second timeout terminates a stalled worker.
The result panel reports historical verification and zero live hashes,
submissions and acknowledgments, independent of cargo and score.
The separate user-run Galaxy Lab remains documented; no live network traffic
is initiated by flight. The live bridge integration remains outstanding.
Reference implementation and vectors: lab/cpu.js, lab/constants.json,
lab/NOTICE. No external data transfer.

### 2 January — Optional local flight-to-pool implementation

A separately built loopback flight edition (see `lab/README.md`) uses the
existing strictly local TLS bridge and the Galaxy Lab CPU/GPU implementation.
The hosted and standalone Explorer do not include the live compute worker or a
bridge token; no public loopback requests are attempted. The local player must
choose a one-vector hardware preflight, enter a public receiving address and
explicitly arm one session. The actual cutter input within an ore arc triggers
a fresh GPU check and then a pool session. Batches of at most 512 hashes,
75 ms minimum inter-batch delay, 524,288 completed hashes or 120 seconds cap.
A single pool-acknowledged share ends work, as do three rejections, link loss,
departure, pause, visibility/blur, end or Stop. In-flight messages after
cancellation cannot update counters or restart the session. Confirmed completed
hashes, CPU-verified candidates, acknowledged submissions, pool accepts and
rejects are separate from virtual cargo; pending acknowledgments are labeled.
No payouts are promised. Local helper rejects foreign origins, unexpected
hosts, missing per-run token and CORS requests. Cancellation IDs prevent an
in-flight start arriving after a stop from opening a connection.
Tested in Node and browser with a mocked GPU response and a hard offline helper
that rejects every start/probe. No live connection, mining, API usage, cost,
wallet, payout or physical GPU performance test was performed. The December
separate-lab pool acknowledgment is not a flight mining result.
