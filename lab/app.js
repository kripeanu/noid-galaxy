const el = (id) => document.getElementById(id),
  bridge = /*LOCAL*/null,
  now = () => performance.now(),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let current = null,
  qualified = false,
  report = [],
  line = "",
  lastBatch = 64;
const fmt = (n) => n.toLocaleString("ro-RO", { maximumFractionDigits: 2 });
function rate(h) {
  return h >= 1e6
    ? fmt(h / 1e6) + " MH/s"
    : h >= 1000
      ? fmt(h / 1000) + " kH/s"
      : fmt(h) + " H/s";
}
function log(message) {
  report.push(message);
  el("log").textContent = report.join("\n");
  el("log").scrollTop = el("log").scrollHeight;
}
function stage(label, detail, progress) {
  el("stage").textContent = label;
  el("detail").textContent = detail;
  el("progress").style.width = Math.min(100, progress) + "%";
}
function refresh() {
  const live = !!current?.live;
  el("probe").disabled = el("route").disabled = !!current;
  el("cancelProbe").hidden = !current?.probe;
  el("copyProbe").hidden = !!current || !el("wire").textContent;
  el("stop").hidden = !current;
  el("halt").hidden = !live;
  el("run").disabled = !!current;
  el("copy").hidden = !!current || !report.length;
  el("addr").disabled = el("consent").disabled = !!current;
  el("connect").disabled =
    !!current ||
    !qualified ||
    !el("consent").checked ||
    !/^o1[023456789acdefghjklmnpqrstuvwxyz]{25,500}$/.test(
      el("addr").value.trim(),
    );
}
async function rpc(s, op, fields = {}) {
  const resp = await fetch("/session", {
    method: "POST",
    headers: { "content-type": "application/json", "x-gravity": bridge },
    body: JSON.stringify({ op, id: s.id, ...fields }),
    keepalive: op === "stop",
    signal: AbortSignal.timeout(4000),
  });
  const data = await resp.json();
  if (current === s && data.trace) {
    const offset = s.lines || 0;
    if (data.trace.length > offset) {
      data.trace.slice(offset).forEach((x) => log(x));
      el("wire").textContent = data.trace.join("\n");
      s.lines = data.trace.length;
    }
  }
  if (!resp.ok) throw Error(data.error || "Conexiune locală întreruptă.");
  return data;
}
function guard(s) {
  if (current !== s || s.stop || document.hidden) throw Error("Test oprit.");
}
function stop() {
  if (!current) return;
  let s = current;
  s.stop = true;
  s.g?.destroy();
  if (s.probe) {
    rpc(s, "stop").catch(() => {});
    return;
  }
  if (s.live || s.probe) rpc(s, "stop").catch(() => {});
  stage("Oprire", "Închid sesiunea și opresc calculele.", 0);
}
function calibrate(n, ms) {
  if (ms > 55 && n > 64) return Math.max(64, 64 * Math.floor(n / 128));
  if (ms < 13 && n < MAX) return n * 2;
  return n;
}
const unhex = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
async function local(s) {
  qualified = false;
  el("cpu").textContent = el("gpu").textContent = "0 / 6";
  el("speed").textContent = "— H/s";
  el("device").textContent = "Referință independentă · BigInt";
  const jobs = [];
  for (let i = 0; i < K.tests.length; i++) {
    stage(
      "Verificare CPU",
      "Recalculez digestul pentru exemplul " + (i + 1) + " din 6.",
      i * 4,
    );
    await sleep(22);
    guard(s);
    const j = prepare(K.tests[i]),
      h = hash(j, j.start);
    if (!check(j, h)) throw Error("CPU · rezultat incorect pentru " + j.name);
    jobs.push(j);
    el("cpu").textContent = i + 1 + " / 6";
    log("CPU OK · " + j.name + " · " + h);
  }
  guard(s);
  stage("Inițializare WebGPU", "Pregătesc algoritmul Poseidon2b.", 25);
  s.g = await openGPU();
  guard(s);
  const g = s.g;
  el("device").textContent = g.info;
  log("WebGPU · " + g.info);
  for (let i = 0; i < jobs.length; i++) {
    const j = jobs[i],
      slot = 11 + i * 7,
      base = nonce(j, -slot);
    stage(
      "Verificare WebGPU",
      "Caut rezultatul cunoscut între 64 de candidați · " + (i + 1) + " / 6",
      26 + i * 4,
    );
    const buf = await g.batch(j, base, 64);
    guard(s);
    const h = digest(buf, slot);
    if (
      !check(j, h) ||
      digest(buf, 0) !== hash(j, base) ||
      below(buf, slot, unhex(j.expected))
    )
      throw Error("Rezultat GPU incorect la " + j.name);
    if (j.threshold) {
      let hits = [];
      for (let k = 0; k < 64; k++)
        if (below(buf, k, unhex(j.threshold))) hits.push(k);
      if (hits.length !== 1 || hits[0] !== slot)
        throw Error("Prag nevalid la " + j.name);
      log(
        "Bloc " +
          j.name +
          " · nonce regăsit la poziția " +
          (slot + 1) +
          "/64 · digest sub prag",
      );
    }
    el("gpu").textContent = i + 1 + " / 6";
    log("GPU OK · " + j.name + " · " + h);
    await sleep(16);
    guard(s);
  }
  const j = jobs[4];
  let n = 64,
    offset = 130,
    count = 0,
    t0 = now(),
    last = t0,
    ms = 0,
    proof;
  const period = g.soft ? 1600 : 8000;
  do {
    guard(s);
    let t = now();
    const base = nonce(j, offset),
      buf = await g.batch(j, base, n);
    guard(s);
    const end = now();
    ms = end - t0;
    count += n;
    offset += n;
    proof = { nonce: nonce(j, offset - 1), hash: digest(buf, n - 1) };
    if (!g.soft) n = calibrate(n, end - t);
    if (end - last > 180) {
      last = end;
      stage(
        "Măsurare locală",
        fmt(count) + " calcule pe date istorice. Păstrează fila activă.",
        50 + (49 * ms) / period,
      );
      el("speed").textContent = rate((count * 1000) / ms);
    }
  } while (ms < period);
  if (hash(j, proof.nonce) !== proof.hash)
    throw Error("Ultimul rezultat diferă de calculul CPU.");
  guard(s);
  const h = (count * 1000) / ms;
  lastBatch = n;
  el("speed").textContent = rate(h);
  log("Verificare finală CPU = GPU · OK");
  log(
    "Viteză locală · " +
      Math.round(h) +
      " H/s · " +
      count +
      " calcule în " +
      ms.toFixed(0) +
      " ms · lot " +
      n,
  );
  log("Test offline · fără trimitere la pool.");
  qualified = !g.soft;
  if (g.soft) {
    stage(
      "Corect · adaptor software",
      "Rezultatele corespund. Acest adaptor rulează pe CPU, deci viteza nu descrie placa ta video. Reîncearcă într-un browser cu accelerare hardware.",
      100,
    );
    log("Adaptor software. Fără test live.");
  } else {
    const secs = 3125000 / h;
    stage(
      "Verificare reușită",
      "Toate cele 6 rezultate corespund. La dificultatea minimă publicată de 3,125 milioane, timpul mediu teoretic este " +
        fmt(secs) +
        " s pe share la această viteză. Pool-ul nu a confirmat încă niciun share.",
      100,
    );
    if (bridge)
      el("poolResult").textContent =
        "Pregătit pentru o probă opțională. Nicio conexiune activă.";
  }
}
async function probe() {
  if (current || !bridge || document.hidden) return;
  const id = [...crypto.getRandomValues(new Uint8Array(16))]
    .map((a) => a.toString(16).padStart(2, "0"))
    .join("");
  const s = (current = { id, probe: true });
  report = [];
  el("log").textContent = "";
  el("wire").textContent = "";
  el("copyProbe").textContent = "Copiază diagnosticul";
  el("copy").textContent = "Copiază raportul";
  el("output").hidden = true;
  el("summary").textContent = "Verific DNS…";
  refresh();
  try {
    let a = await rpc(s, "probe", { route: el("route").value });
    while (!a.done) {
      guard(s);
      el("summary").textContent = "Verific " + a.stage + "…";
      await sleep(300);
      guard(s);
      a = await rpc(s, "poll");
    }
    guard(s);
    if (!a.error) {
      el("route").value = a.region === 1 ? "eu2" : "eu";
      el("summary").textContent =
        "Conexiune reușită. Server selectat pentru proba opțională. Autorizarea adresei nu a fost testată.";
    } else el("summary").textContent = a.error;
  } catch (e) {
    const info = s.stop ? "Verificare oprită." : e.message;
    el("summary").textContent = info;
    el("wire").textContent += "\n" + info;
    log(info);
  } finally {
    await rpc(s, "stop").catch(() => {});
    current = null;
    refresh();
  }
}
async function live(s) {
  const status = el("poolResult");
  el("wire").textContent = "";
  el("summary").textContent = "Jurnalul sesiunii la pool";
  el("copyProbe").textContent = "Copiază diagnosticul";
  let addr = el("addr").value.trim();
  el("addr").value = "";
  el("consent").checked = false;
  stage(
    "Test real · Suprnova",
    "Inițializare pentru o singură sesiune cu durată limitată.",
    0,
  );
  status.textContent = "Verific adaptorul și conexiunea TLS…";
  s.g = await openGPU();
  guard(s);
  if (s.g.soft) throw Error("Adaptor software. Oprit.");
  let n = lastBatch;
  const sample = prepare(K.tests[3]),
    bytes = await s.g.batch(sample, sample.start, 1);
  if (!check(sample, digest(bytes, 0)))
    throw Error("Reverificarea GPU a eșuat.");
  guard(s);
  let a = await rpc(s, "start", { address: addr, route: el("route").value });
  addr = "";
  const started = now(),
    limit = started + 180000;
  let count = 0,
    job = null,
    offset = 0,
    poll = 0,
    threshold,
    detail = "",
    jobid;
  while (now() < limit) {
    guard(s);
    if (now() >= poll) {
      a = await rpc(s, "poll");
      poll = now() + 460;
      guard(s);
    }
    const elapsed = now() - started;
    if (a.done) break;
    status.textContent =
      a.stage +
      " · Trimise " +
      a.submitted +
      " · Acceptate " +
      a.accepted +
      " · Respinse " +
      a.rejected +
      (a.reason ? " · " + a.reason : "");
    if (!a.job || a.pending || Date.now() >= a.job.expires) {
      stage(
        a.pending
          ? "Aștept confirmarea pool-ului"
          : a.auth
            ? "Aștept un job"
            : "Verific " + a.stage,
        "Test real · " + Math.ceil((limit - now()) / 1000) + " s rămase.",
        elapsed / 1800,
      );
      await sleep(110);
      continue;
    }
    const j = a.job;
    const key = j.id + "-" + j.domain;
    if (jobid !== key) {
      jobid = key;
      job = prepare(["Suprnova", j.raw, "0000000000000000" + j.prefix, ""]);
      offset = 0;
      threshold = unhex(j.target);
      const diff = Number(((1n << 256n) - 1n) / le(j.target));
      detail = "Bloc " + j.height + " · dificultate " + fmt(diff);
      log(detail);
      guard(s);
    }
    if (now() >= limit) break;
    const start = nonce(job, offset),
      t = now(),
      buf = await s.g.batch(job, start, n);
    guard(s);
    let dt = now() - t;
    count += n;
    for (let i = 0; i < n; i++)
      if (below(buf, i, threshold)) {
        const candidate = nonce(job, offset + i);
        if (hash(job, candidate) !== digest(buf, i))
          throw Error("Rezultatul nu a trecut verificarea CPU.");
        guard(s);
        if (now() >= limit) break;
        a = await rpc(s, "submit", {
          job: j.id,
          domain: j.domain,
          nonce: hex(candidate),
        });
        log("Candidat verificat local · cereri trimise " + a.submitted);
        poll = now() + 100;
        break;
      }
    offset += n;
    n = calibrate(n, dt);
    if (a.done) break;
    if (now() - lastDraw > 180) {
      lastDraw = now();
      el("speed").textContent = rate((count * 1000) / (now() - started));
      stage(
        "Mining real · " +
          Math.max(0, Math.ceil((limit - now()) / 1000)) +
          " s",
        detail + " · " + fmt(count) + " calcule",
        elapsed / 1800,
      );
    }
  }
  const result = a.accepted
    ? "Share acceptat de Suprnova"
    : a.error || "Timp expirat fără confirmare.";
  status.textContent =
    result +
    " · Trimise " +
    a.submitted +
    " · Acceptate " +
    a.accepted +
    " · Respinse " +
    a.rejected;
  log(status.textContent);
  stage(
    result,
    a.accepted
      ? "Pool-ul a acceptat rezultatul. Test încheiat. Acesta nu este un ordin de plată."
      : "Fără share confirmat. Vezi jurnalul pentru detalii.",
    100,
  );
}
let lastDraw = 0;
async function run(isLive) {
  if (
    current ||
    document.hidden ||
    (isLive && (!bridge || el("connect").disabled))
  )
    return;
  const s = (current = {
    id: [...crypto.getRandomValues(new Uint8Array(16))]
      .map((a) => a.toString(16).padStart(2, "0"))
      .join(""),
    live: isLive,
  });
  if (!isLive) {
    report = [];
    el("log").textContent = "";
    el("consent").checked = false;
    el("poolResult").textContent = "Verificare locală în curs.";
  }
  log(
    isLive ? "Sesiune Suprnova · test real" : "Gravity Lab · diagnostic WebGPU",
  );
  refresh();
  el("copy").textContent = "Copiază raportul";
  el("output").hidden = true;
  try {
    if (isLive) await live(s);
    else await local(s);
  } catch (e) {
    const info = s.stop
      ? "Test oprit de utilizator sau la ascunderea filei."
      : e.message || String(e);
    log(info);
    stage(s.stop ? "Oprit" : "Verificare incompletă", info, 0);
    if (s.live) el("poolResult").textContent = info;
  } finally {
    s.g?.destroy();
    if (s.live) await rpc(s, "stop").catch(() => {});
    current = null;
    refresh();
  }
}
el("run").onclick = () => run(false);
el("connect").onclick = () => run(true);
el("halt").onclick = el("stop").onclick = stop;
el("consent").onchange = el("addr").oninput = refresh;
el("copy").onclick = async () => {
  const val = report.join("\n");
  try {
    await navigator.clipboard.writeText(val);
    el("copy").textContent = "Raport copiat";
  } catch {
    el("output").hidden = false;
    el("output").value = val;
    el("output").select();
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
addEventListener("pagehide", stop);
el("probe").onclick = probe;
el("cancelProbe").onclick = stop;
el("copyProbe").onclick = async () => {
  const text = el("wire").textContent;
  try {
    await navigator.clipboard.writeText(text);
    el("copyProbe").textContent = "Copiat";
  } catch {
    el("output").hidden = false;
    el("output").value = text;
    el("output").select();
  }
};
if (bridge) {
  el("pool").hidden = el("network").hidden = false;
  el("tag").textContent = "0.2 · Suprnova";
}
refresh();
