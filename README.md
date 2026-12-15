![NOID Gravity cover with a ship banking around a black hole](docs/cover.jpg)

# NOID Gravity

Pilot a ship through a moving extraction arc, fill the hold and get back to Haven before time runs out. Halfway through the run the arc reverses. Brake too late and you can lose a clean approach to a single piece of debris.

**December 2026 · Pre-hackathon prototypes** · Parano1d Global Hackathon · Gaming & NFTs

Two experiments live here. **Afterglow** is a playable offline flight game. **Gravity Lab** is a separate browser experiment that has submitted a real share to a Parano1d mining pool. The game currently performs **no mining**. You can play every mission without a wallet, an account or a network connection.

## Fly a mission

From the root of this repository, run the following with Python 3.9 or newer. On Windows you can use `py` and on macOS or Linux you can use `python3`.

```sh
python game/build.py
```

Open **`game/NOID-Gravity-Afterglow.html`** in a browser. The build embeds the artwork, font and soundtrack into one file. No package installation is needed to play.

1. Start with **Crystal Drift**. Steer with WASD, arrow keys or a drag. Hold Space to brake.
2. Stay inside the mint arc as it moves. Watch for its direction change at half cargo.
3. Return to the station and slow down to dock. Press P to pause or R to retry.

![Event Horizon in the playable prototype, with Haven on the left and the extraction arc on the right](docs/flight.jpg)

| Sector | Mission | What changes |
| --- | --- | --- |
| Cygnus Belt | Crystal Drift | Track an orbit that reverses mid-flight. |
| Helios Reach | Solar Tempest | Correct your course during solar gusts. |
| Nadir Rift | Event Horizon | Navigate around the black hole and bring the crystals home. |

All three sectors have an Expert mode. The hangar, sector map, best times and short Gravity Academy tips are in the [game source](game/).

## Rift preview · Event Horizon

Try a separate December visual experiment with a follow camera, a luminous accretion disk and two additional fragments orbiting the black hole. Press **C** during a landscape flight to switch to the wide view. The rocks marked in amber can damage your ship. The crystals drifting past the camera are scenery.

```sh
python game/build.py --rift
```

Open **`game/NOID-Gravity-Rift.html`** and launch Event Horizon. Its scores and settings are separate from Afterglow. The preview works offline and performs no mining. [Preview notes and checks](game/README.md#rift-preview).

## What the mining experiment showed

The [Gravity Lab](lab/) prototype runs Poseidon2b in a WebGPU compute shader. A JavaScript CPU reference checks the results. A local Node.js bridge handles the pool connection.

| December test | Observation |
| --- | --- |
| Reference cases | CPU 6/6 and GPU 6/6 on a laptop with an NVIDIA RTX 4060 |
| Offline benchmark | About 1.72 MH/s during one eight-second run |
| Separate live session | Suprnova acknowledged one share after 27.9 seconds, with zero rejections |

These figures describe one setup. The benchmark ran outside gameplay. The live test used Cloudflare WARP after direct connections timed out. One accepted share confirms pool acknowledgement. It does not establish a typical share interval, a block discovery or a payment.

To reproduce the offline checks, run `python lab/build.py` and `node lab/ref.cjs`. See the [lab guide](lab/README.md) for the optional, time-limited live test. It requires explicit consent and a public receiving address. Mining uses electricity and can heat the device. Never provide wallet secrets.

## What I plan to build during the hackathon

The first milestone is one mission that connects flight to voluntary proof of work. The pilot should be able to finish with mining switched off. With consent, entering the extraction arc will start small batches of GPU work. Leaving the arc, pausing, switching tabs, disconnecting or ending the mission will stop new work.

- [ ] Check device and pool compatibility before launch and show a visible stop control.
- [ ] Keep the flight responsive while the GPU is busy.
- [ ] Send a pulse back to Haven only when the pool confirms a share.
- [ ] Explain the result in Gravity Academy, including a flight that produced zero shares.

Flight time and cargo will determine the score. A player should be able to set a personal best on a run with no accepted shares.

## Project notes

- [Development log](docs/DEVELOPMENT.md) records the starting point and verification steps.
- [Afterglow](game/README.md) includes controls, build notes and browser tests.
- [Gravity Lab](lab/README.md) covers the offline test, the optional pool session and limitations.

Built by [@kripeanu](https://github.com/kripeanu) with AI assistance from Echo (OpenAI ChatGPT) for implementation, research, debugging, writing and artwork. Independent community project.

Third-party notices are included for [Space Grotesk](game/SpaceGrotesk.txt) and [Gravity Lab dependencies and reference material](lab/NOTICE).
