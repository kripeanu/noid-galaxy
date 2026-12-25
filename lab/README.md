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
