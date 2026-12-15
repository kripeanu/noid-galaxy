const MAX = 32768;
function write128(data, k, x) {
  for (let i = 0; i < 4; i++) {
    data[k * 4 + i] = Number(x & 0xffffffffn);
    x >>= 32n;
  }
}
function genTables() {
  const out = new Uint32Array(4 * (9 * 4096 + 264));
  const multipliers = [
    matrices[0][1][0],
    matrices[0][0][3] ^ 1n,
    ...matrices[1].map((r, i) => r[i] ^ 1n),
  ];
  const maps = [
    ...bases,
    Array.from({ length: 128 }, (_, i) => gf(1n << BigInt(i), 1n << BigInt(i))),
    ...multipliers.map((x) => {
      let arr = [];
      for (let i = 0; i < 128; i++) {
        arr.push(x);
        x = xtime(x);
      }
      return arr;
    }),
  ];
  maps.forEach((row, n) => {
    for (let p = 0; p < 16; p++) {
      let vals = [0n];
      for (let j = 1; j < 256; j++) {
        let v = vals[j & (j - 1)] ^ row[8 * p + 31 - Math.clz32(j & -j)];
        vals.push(v);
        write128(out, n * 4096 + p * 256 + j, v);
      }
    }
  });
  for (let j = 0; j < 66; j++)
    for (let i = 0; i < 4; i++) write128(out, 36864 + j * 4 + i, rc[i][j]);
  return out;
}
async function openGPU() {
  const adapter = await navigator.gpu?.requestAdapter({
    powerPreference: "high-performance",
  });
  if (!adapter)
    throw Error(
      "WebGPU indisponibil. Încearcă în Chrome sau Edge pe desktop, cu accelerarea grafică activă.",
    );
  const d = await adapter.requestDevice(),
    info = adapter.info || {};
  try {
    const mod = d.createShaderModule({ code: shader });
    const errors = (await mod.getCompilationInfo()).messages.filter(
      (m) => m.type === "error",
    );
    if (errors.length)
      throw Error(errors.map((m) => m.lineNum + " " + m.message).join(" / "));
    const pipe = await d.createComputePipelineAsync({
      layout: "auto",
      compute: { module: mod, entryPoint: "main" },
    });
    let u = GPUBufferUsage,
      all = genTables(),
      mk = (size, usage) => d.createBuffer({ size, usage });
    let lut = mk(all.byteLength, u.STORAGE | u.COPY_DST),
      params = mk(176, u.STORAGE | u.COPY_DST);
    const size = MAX * 32,
      output = mk(size, u.STORAGE | u.COPY_SRC),
      read = mk(size, u.COPY_DST | u.MAP_READ);
    d.queue.writeBuffer(lut, 0, all);
    const group = d.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: [lut, params, output].map((buffer, binding) => ({
        binding,
        resource: { buffer },
      })),
    });
    let lost = "";
    d.lost.then((e) => (lost = e.message || "GPU deconectat"));
    d.addEventListener("uncapturederror", (e) => (lost = e.error.message));
    return {
      info:
        [info.vendor, info.architecture, info.description]
          .filter(Boolean)
          .join(" · ") || "WebGPU",
      soft:
        info.isFallbackAdapter === true ||
        /swiftshader|llvmpipe|software/i.test(
          [info.vendor, info.architecture, info.description].join(" "),
        ),
      destroy: () => d.destroy(),
      async batch(job, start, count) {
        if (lost) throw Error(lost);
        if (!Number.isInteger(count) || count < 1 || count > MAX)
          throw Error("Lot nevalid");
        const ptr = new Uint32Array(44);
        [...job.pre, ...job.last, start, BigInt(count)].forEach((x, i) =>
          write128(ptr, i, x),
        );
        d.queue.writeBuffer(params, 0, ptr);
        const en = d.createCommandEncoder(),
          pass = en.beginComputePass();
        pass.setPipeline(pipe);
        pass.setBindGroup(0, group);
        pass.dispatchWorkgroups(Math.ceil(count / 64));
        pass.end();
        en.copyBufferToBuffer(output, 0, read, 0, count * 32);
        d.queue.submit([en.finish()]);
        await read.mapAsync(GPUMapMode.READ, 0, count * 32);
        const bytes = new Uint8Array(
          read.getMappedRange(0, count * 32).slice(0),
        );
        read.unmap();
        if (lost) throw Error(lost);
        return bytes;
      },
    };
  } catch (e) {
    d.destroy();
    throw e;
  }
}
function digest(bytes, i) {
  return [...bytes.subarray(i * 32, i * 32 + 32)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
function below(bytes, i, target) {
  for (let k = 31; k >= 0; k--) {
    let b = bytes[32 * i + k];
    if (b !== target[k]) return b < target[k];
  }
  return false;
}
