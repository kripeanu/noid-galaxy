# Aether: one exceptional stellar system

**Design decision — 1 January 2027.** One fictional, coherent planetary system rather than several shallow ones. Keep the player in a single astronomical neighbourhood; every major destination should support exploration, science, resources or navigation. NASA/ESA references guide the physics and the visual language. All names and parameters below are selected fictional design values, **not** measured exoplanets. This is a first hierarchical two-body model, not a validated long-term N-body simulation.

## Physical atlas

The canonical SI values and tested Kepler equations live in `odyssey/aether-system.js`.
Aether is a K-type main-sequence star: 0.78 solar masses, 0.75 solar radii, 0.34 solar luminosities and approximately 5,089 K (chosen to be mutually consistent through the Stefan–Boltzmann relation). Its light has a warm tint, not a neon orange disk. A world at about 0.58 AU receives roughly Earth's irradiance; surface habitability additionally depends on atmosphere, albedo, geology, and other unknowns.

| Body | Semi-major axis | Radius | Orbital period | Relative stellar irradiance | Experience |
|---|---:|---:|---:|---:|---:|
| Cinder | 0.18 AU | 5,288 km | 31.6 d | 10.49 | mineral spectroscopy, hot illuminated terrain and thermal limits |
| Haven | 0.60 AU | 6,753 km | 192.2 d | 0.94 | home world, curved blue atmospheric limb, orbital station and eclipses |
| Tarn | 1.12 AU | 4,269 km | 490.2 d | 0.27 | cold dusty terrain and atmospheric observation |
| Aureon | 3.40 AU | 67,500 km | 2,592.8 d | 0.029 | ringed giant, ring gaps, cloud bands, shadows and moon encounters |
| Borealis | 8.70 AU | 24,500 km | 10,612.6 d | 0.004 | ice giant, faint sunlight, cold-region scientific surveys |

Periods are calculated from the fictional parameters, using Kepler/Newton. The five planetary orbital radial ranges do not intersect in the model. Planet climates are creative hypotheses, not guaranteed by irradiance.

**Haven Prime:** a station 450 km above Haven; orbital period ~95 minutes in the model. A small spacecraft approaching it sees the curved planet fill an enormous fraction of the sky, since its radius is thousands of kilometres. Its Selene moon orbits at 340,000 km (~21.4 days). Lighting comes from Aether, not arbitrary ambient fill: the terminator moves and the station can enter eclipse.

**Aureon:** rings from 1.24 to 2.27 planetary radii; this is a selected icy-ring design, not a claim about current observations. Three moons orbit at 240,000, ~381,000 and ~605,000 km, with approximate 1:2:4 Kepler-period ratios (0.874, 1.748, 3.497 days) selected to suggest a resonant architecture. Resonant tidal heating requires coupled dynamics; the two-body demonstration cannot establish a real resonance or predict heat flow. Sear is inspired by Io (tidal volcanism), Nacre by Enceladus (candidate ocean under ice, plumes), and Umbra is a larger distant icy-rocky satellite. Nacre's plume can be a physical sampling mission that links the scanner to Galaxy Academy.

**Mineral belt:** 1.55–2.25 AU, preserving Amethyst, Frostline and Ember as *asteroids*, not miniature planets. In reality most of an asteroid belt is empty space: denser mission-local clusters may be selected, but the entire belt must not become an obstacle-course wall. Existing mining remains simulated resource gathering; real Parano1d proof of work is separate and explicit.

**Outer icy belt:** 13–18 AU. Emerald Wake's inclined elliptical orbit has perihelion 0.42 AU, aphelion 14 AU and period ~21.9 Earth years. It moves faster near its star; ion tail is directed away from Aether and the dust tail curves. Close passage and signal mystery are a fictional mission. The orbital path can cross other orbital radii without routinely colliding: inclination, phase, and actual 3D distances matter.

**Nadir** is an unusual but physically motivated *candidate* feature: a distant dormant 8-solar-mass black-hole companion in the same system, on an approximately 300 AU relative semi-major axis at eccentricity 0.25. The star and remnant orbit their common barycentre in about 1,754 years. The black hole is not a luminous star and does not ordinarily have a glowing disc in the dormant configuration. Its Schwarzschild radius is only about 23.6 km. The minimum separation is 225 AU; the simple differential-gravity/stellar-gravity ratio at 18 AU is ~1.1%, but that is only a hierarchy sanity check, not a proof of stability or of formation history. Keep Nadir as a remote scientific observation (or prior training scenario) until proper stability and visual work is done. Do not place a black hole just metres from Haven Prime or claim a visible disk without a matter supply. A telescope/probe or explicitly compressed high-speed research route can study its lensing; no casual slow approach to its horizon. ESA has measured dormant stellar-mass black holes with ordinary companion stars, motivating this fictional possibility; this particular system has not been observed.

## Visual and gameplay implementation order

1. **Orbital atlas and launch:** physical sizes/distances/Kepler periods, true ephemeris time slider, labels with a separate schematic scale. Distinguish planet radii from map marker sizes. Preserve the current playable Odyssey routes as expedition/training scenarios until replacements pass regression tests. First visible slice: Haven Prime, the planet filling the canopy, dawn/eclipses, and a camera transfer to chart.
2. **Scale and travel:** one SI-coordinate orbital ephemeris, local camera-relative frames subtract double-precision origins before sending positions to GPU. Render planets with proper apparent angular diameter, real orbital directions, star lighting, phase, softened atmospheric scattering, and dynamic level-of-detail. The player selects a destination then sees a short explicitly fictional time-compressed transfer; interplanetary distance is not falsely traversed at 50 m/s. Local flight controls, boost and braking remain fun; physical orbit model does not imply a perfect orbital mechanics or spacecraft simulator.
3. **Flagship playable Aureon/Nacre route:** ringed giant looms in sky, backlit icy grains and ring gaps, eclipses from planet and moons. Approach Nacre from outside, align sampling inlet, cross a south-polar plume at safely abstracted speed, collect two scientific observations, return to station and persist research. Explain Cassini's real plume measurements separately from fictional sample contents. ECHO reacts to current scene/phase/scan, not a menu. Use mine/scan controls and existing offline voice with optional consented AI.
4. **Other destinations:** Cinder thermal navigation, Tarn dust spectroscopy, sparse local mining clusters (Amethyst/Frostline/Ember), Emerald Wake comet encounter. Borealis and Nadir are later high-value exploration targets, not another system. Actual mining/proof of work requires voluntary explicit opt-in, transparent pool data and separate non-fictitious receipts; the Academy provides plain-language Parano1d/blockchain explanation.
5. **Cinematic polish and performance:** draw only the active local sector and distant impostors; use instanced particles, LOD, culling, camera-relative positions. A low-resolution atmospheric/ring shader and restrained bloom, optional cinematic depth of field in hangar or arrival, never blur essential flight cues. Adaptive quality reduces expensive effects on lower hardware. In vacuum do not portray an external explosion sound as real acoustics; use cabin/radio feedback and artistic score. Distant nebulae/supernova remnants can be astronomical backdrop or telescope targets; do not trigger a supernova inside a stable K-dwarf planetary system. No scientifically established traversable wormholes; if retained, label this explicitly as science fiction.
6. **Acceptance:** show one coherent interactive system, distinct planets and moon motion from ephemeris, verifiable local navigation and return/docking, meaningful scan results; inspect PC/mobile layout, both input types and real-device performance when available. Preserve existing mission verification. Compare real GPU frame performance separately from software-rendered browser testing. Do not claim scientifically exact dynamics, real mining, or human test evidence without measurements.

## Reference reading (NASA / ESA)

- [NASA: Stars in an Exoplanet World](https://science.nasa.gov/exoplanets/stars/) and [Habitable Zone](https://science.nasa.gov/exoplanets/habitable-zone/) — stellar types, irradiance and habitability caveats.
- [NASA: Solar System Facts](https://science.nasa.gov/solar-system/solar-system-facts/) and [Basics of Space Flight: Solar System](https://science.nasa.gov/learn/basics-of-space-flight/chapter1-3/) — architecture, planets, minor bodies, AU, scale.
- [NASA: Orbits and Kepler's Laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/) and [Gravity and Mechanics](https://science.nasa.gov/learn/basics-of-space-flight/chapter3-3/) — elliptical paths, varying orbital speed, periods and barycentres.
- [NASA: Cassini Rings](https://science.nasa.gov/mission/cassini/science/rings/), [Wavy Shadows](https://science.nasa.gov/resource/wavy-shadows/) and [Saturn's Rings](https://science.nasa.gov/resource/saturns-rings-2/) — ring particles, gaps, resonances and low-angle illumination.
- [NASA: Enceladus](https://science.nasa.gov/saturn/moons/enceladus/) and [Cassini Science: Enceladus](https://science.nasa.gov/mission/cassini/science/enceladus/) — real flyby sampling of plumes and ocean evidence.
- [NASA: Io](https://science.nasa.gov/jupiter/jupiter-moons/io/facts/) — tidal heating/volcanism.
- [NASA: Comet Facts](https://science.nasa.gov/solar-system/comets/facts/) and [Kuiper Belt Facts](https://science.nasa.gov/solar-system/kuiper-belt/facts/) — icy reservoirs, comet trajectories and tails.
- [ESA: Gaia discovers a new family of black holes](https://www.esa.int/ga/articles/about-us/directorates/science/gaia/gaia-discovers-a-new-family-of-black-holes) — dark companions identified from star motion.
- [NASA: Black Hole Anatomy](https://science.nasa.gov/universe/black-holes/anatomy/) and [Black Hole with Accretion Disk Visualization](https://science.nasa.gov/svs/black-hole-with-accretion-disk-visualization/) — shadow, lensing and matter-fed disks. Do not use the luminous disk for dormant Nadir without a physical scenario.

These references support scientific principles and visual inspiration, not the invented bodies' discovery or precise habitability. No protected recordings or third-party game assets are incorporated.

### Atlas milestone — 1 January 2027
The Aether atlas has been connected to the flight deck and local sector map. It uses
the canonical ephemeris, five chart scopes, a time slider and playback, focus on any
body, computed diameter/irradiance/period/distance, and a clearly labeled
linear/logarithmic schematic chart. Marker size is symbolic. Only Amethyst,
Frostline, Ember and Emerald Wake can currently launch their existing local
expeditions from the atlas. Other worlds are explicitly survey-only until
their flight routes are implemented. This interface is not yet the full-scale
rendered space system or time-compressed interplanetary transfer simulation.

### January 1 implementation: Haven orbital vista

The flight and launch now render Haven with a camera-relative ray/sphere intersection, the station site's 450 km altitude, a Kepler-derived direction to Aether, a finite apparent stellar disk, planet phase and eclipse geometry. The fictional globe has deterministic generated terrain, weather and elevation maps. The near-planet apparent diameter is about 139°. The local expedition is still an abstracted training sector; atlas ephemerides do not yet drive interplanetary flight or docking motion.

### January 2 implementation: first remote science expedition

Select Nacre in the orbital atlas. A labelled schematic transfer condenses the roughly 2–4 AU separation, then moves the ship into a local metre-scale corridor at a nominal 4.8 km altitude over Nacre's active southern terrain. Its 640 km diameter and Aureon's 135,000 km diameter, separation, apparent angular size, stellar direction, tilted ring plane and ring radii derive from the fictional canonical system. The sky uses separate ray/sphere and ring-plane intersections; rings can shadow the giant and the closer moon occludes the distant sky. Planet bands, ice terrain, crater patterns and jet particles are original procedural art, not measured imagery. The mission frame uses an authored epoch 5.6 days after the system epoch; the transfer is not a solved orbital trajectory. Local flight is bounded gameplay, not gravitational orbital dynamics. Surface proximity and collision are represented.

Two distinct observations require pointing the ship, staying in range, slowing and operating the instrument: an outer spectrometer waypoint and an ice-grain sampling waypoint. Return to the transfer beacon, then manually/assisted dock at Haven. A completed record is persisted locally and browsable in the Atlas → Research archive; incomplete missions do not save observations. The real-world inspiration is NASA's [The Moon with the Plume](https://science.nasa.gov/missions/cassini/the-moon-with-the-plume/) and [Free Samples](https://science.nasa.gov/missions/cassini/free-samples/): Cassini's gas mass spectrometer and dust analyzer studied material ejected from Enceladus. Nacre's results are explicitly fictional and its flight speeds and observation window are game abstractions.

### January 2 implementation: Silent Ark

ARK-07 is a fictional 2.4 km retired Aether Logistics freighter on a high, slightly eccentric Haven orbit (48,000 km semi-major axis), not a celestial body or a structure placed at the home station. Its atlas marker uses the canonical orbital model and the route shows the modeled separation from Haven Prime in kilometres. The transfer is an explicitly compressed schematic. The encounter uses the high-orbit Haven sky, directional Aether lighting, a port-side approach and metre-scale local ship geometry. No local orbit integration or relativistic propulsion is claimed.

ARK-07 once transported mining settlement infrastructure. Micrometeoroid damage to a radiator loop forced a shutdown; its crew evacuated safely before the carrier was quarantined. Three readable logs (registry, thermal telemetry, recorder) are recovered only by low-speed, aligned scans of marked service beacons. The player must return via the transfer beacon and dock at Haven to secure the archive. A conservative collision envelope for the spine, cargo/crew/engine modules and radiator fins represents solid hull contact. The pilot view remains needed to scan; an external survey camera shows the Vesper against the hull for scale. The story and records are fictional; thermal control is a scientific teaching theme.
