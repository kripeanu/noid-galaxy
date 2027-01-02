# Galaxy Lab 0.2

A separate diagnostic for Parano1d proof of work. The interface is in Romanian. See [CITESTE.txt](CITESTE.txt) for the Romanian walkthrough.

## Offline checks

Run from the repository root with Python 3.9+ and Node.js 22+.

```sh
python lab/build.py
node lab/ref.cjs
```

The first command embeds the WGSL kernel, JavaScript, reference data, notices, the shared icon from `docs/` and two assets from `game/` into `lab/Galaxy-PoW.html`. The second checks six CPU digests against fixed vectors, including blocks 48700–48702. The historical tests search a small window that deliberately includes the known nonce.

Open the HTML file directly in a WebGPU-capable browser. **Rulează testul local** starts an offline GPU check and short benchmark. It can draw significant power. The page hides all pool controls when opened this way.

## Optional pool test

Only run on hardware you control. The connection check and the live GPU test are separate actions.

1. Run `node lab/bridge.mjs` and open the exact loopback URL printed in the terminal. Leave the terminal open.
2. **Verifică legătura** checks connectivity through TLS and Stratum subscription. The pool sees your IP address and the client identifier. This step does not send a wallet address.
3. Run the local test. Live mode requires the checks to pass on a hardware adapter.
4. If you want to test live work, enter a **public NOID receiving address**. Check it carefully. Never enter a seed phrase, private key or wallet file. Suprnova sees the address, IP and worker name `galaxyLab`. The test uses electricity and can heat your GPU. Read the consent prompt, check it and choose **Testează la Suprnova**.
5. Keep the tab visible. **Oprește testul** stops the test. It also ends on the first accepted share, after three rejections, when the tab is hidden or after three minutes. Close the bridge with Ctrl+C.

A TCP timeout occurs before authorization. A successful subscription only confirms the connection. **Acceptate 1** means the pool acknowledged one share. Any payout depends on the pool's rules.

## Implementation

- [CPU](cpu.js) uses BigInt as a scalar reference. [WebGPU](gpu.js) sends batches to a [WGSL kernel](kernel.wgsl).
- [The client](app.js) verifies candidates on the CPU before submission. [The bridge](bridge.mjs) listens on 127.0.0.1 and connects to two fixed Suprnova hosts over TLS. Keep the bridge local.
- [Source notes and licenses](NOTICE) include the Parano1d field conversion data, Space Grotesk and Suprnova's [protocol](https://noid.suprnova.cc/StratumProtocol) and [vectors](https://noid.suprnova.cc/stratum/noid-poseidon2b-vectors.json).

For browser checks, install Python Playwright and its Chromium browser. Run `python lab/verify.py`. Optionally set `CHECK_WEBGPU=1` for six additional reference checks if the test browser supports WebGPU. Neither path calls a mining pool.

## Optional flight-linked Proof of Work (local desktop edition)

The public NOID Galaxy site remains Explorer / historical replay only. For the
experimental local edition, use a computer you control with Node.js 22+, Python
3.9+, and a WebGPU-capable desktop browser. From the repository root:

```sh
python lab/build.py
cd odyssey
npm ci
node build-local-flight.mjs
cd ..
node lab/bridge.mjs
```

Open the exact **Flight edition** loopback URL printed in the terminal (the
`/flight/` path). The helper binds to 127.0.0.1 on an ephemeral port, not the
public internet. The `/` path still opens the separate Romanian diagnostics.

1. Open Galaxy Academy. **Check WebGPU offline** checks a single historical
   vector; software fallback or failure leaves Explorer available.
2. Enter only your **public NOID receiving address** and review the disclosure.
   Explicitly consent and choose **Arm LIVE proof of work**. The address stays
   in memory until flight starts, is cleared on blur, and is sent to Suprnova
   only when cutting ore begins and the fresh GPU reference check passes.
3. Launch an ore mission. Work begins automatically only while within the
   extraction arc, after the first actual cutter input. Bounded worker batches
   run at most 512 hashes per dispatch, at least 75 ms between batches, maximum
   524,288 completed live hashes or 120 seconds. The pool helper additionally
   enforces a 180-second session cap, a six-second heartbeat timeout, one
   accepted share or three rejections. Actual hash rate and share likelihood
   vary; a zero-share flight is normal and cargo is virtual.
4. Use the visible Stop control, or leave the extraction arc, pause, hide or
   close the tab, finish the mission or lose connection to stop new work. An
   already submitted share or dispatched GPU batch may finish before teardown;
   unreceived confirmations are not counted. Rearming requires fresh consent.
   Close the helper with Ctrl+C when finished.

The local edition has no public endpoint, no CORS, no wallet secret, no payout
handling and no automatic mining on load. The pool sees your IP, public address
and worker identifier. Mining uses electricity and can heat hardware. Keep
other tabs untrusted and do not share the helper URL/token.

This integration has local protocol/lifecycle tests, not a verified live mining
session from flight. Actual WebGPU performance and pool acknowledgments require
an owner-controlled device test. The older separate Galaxy Lab acknowledgment
does not prove live flight mining. No pool connection is made by offline tests.
