# Development log

## 15 December 2026 · Initial public source snapshot

This snapshot records work done before the January 2027 build period. The commits import existing prototypes and document the starting point. Earlier local iterations included NOID Gravity 2 and Crystal Drift.

### Flight

Afterglow uses a custom ship projection drawn with Canvas 2D and planar flight physics. Its moving extraction zone currently fills simulated cargo. The three routes, hangar, flight controls, music, saved times and introductory Academy tips work offline.

### Proof of work

Gravity Lab 0.2 runs separately. The local bridge logs DNS, TCP, TLS, Stratum subscription and authorization independently. Two direct TCP timeouts motivated a separate connection check. A later session reached Suprnova through WARP and the pool confirmed one candidate. No payout was verified. InnovLab has only passed a TCP reachability check.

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

### Next experiment

Measure frame times with mining off and during short, opt-in extraction windows. Verify that no new batches are scheduled outside the arc. Preserve the same win condition for every player, regardless of GPU speed.
