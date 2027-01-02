// Node 22+. Only localhost, no dependencies. One explicit, short TLS session.
// Open the printed loopback URL. No wallet, RPC, native miner or secret key.
import http from "node:http";
import tls from "node:tls";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

const offlineTest=process.argv.includes("--offline-test");
const endpoints = ["noid.suprnova.cc", "stratum-eu2.suprnova.cc"];
const port = 3341;
const key = randomBytes(24).toString("hex");
const html = readFileSync(
  new URL("Galaxy-PoW.html", import.meta.url),
  "utf8",
).replace("/*LOCAL*/null", JSON.stringify(key));
let flight=null;
try{
 const file=readFileSync(new URL("Galaxy-Flight.html",import.meta.url),"utf8");
 if(!file.includes("LOCAL_FLIGHT_KEY_PLACEHOLDER"))throw Error("Missing local flight marker");
 flight=file.replace("LOCAL_FLIGHT_KEY_PLACEHOLDER",key);
}catch(e){if(e.code!=="ENOENT")throw e;}
const stoppedIds=new Set();
const isHex = (x, size) =>
  typeof x === "string" && x.length === size && /^[a-f0-9]+$/i.test(x);
const addr = (x) =>
  typeof x === "string" &&
  /^o1[023456789acdefghjklmnpqrstuvwxyz]{25,500}$/.test(x);
let origin, active;
const label = {
  dns: "rezoluția DNS",
  tcp: "conectarea TCP",
  tls: "verificarea TLS",
  subscribe: "răspunsul la mining.subscribe",
  authorize: "răspunsul la mining.authorize",
  job: "primirea unui job",
  submit: "confirmarea share-ului",
  ready: "sesiunea activă",
};
function note(s, txt) {
  const line = ((Date.now() - s.start) / 1000).toFixed(1) + " s · " + txt;
  if (s.trace.length < 150) s.trace.push(line);
  console.log(line);
}
function phase(s, name, msg, ms = 15000) {
  s.stage = name;
  s.expires = Date.now() + ms;
  note(s, msg);
}
function close(s, error = "") {
  if (!s || s.done) return;
  s.done = true;
  s.error = error;
  s.job = null;
  s.address = "";
  s.sock?.destroy();
  if (error) note(s, error);
  else
    note(
      s,
      s.probe
        ? "OK · TLS și Stratum confirmate. Fără adresă sau mining."
        : "Suprnova a confirmat un share.",
    );
}
function send(s, id, method, ...params) {
  s.sock.write(JSON.stringify({ id, method, params }) + "\n");
}
function failCode(m) {
  return Number.isInteger(m?.error?.code) ? " (" + m.error.code + ")" : "";
}
function receive(s, m) {
  if (s.done) return;
  if (!m || typeof m !== "object") throw Error("Mesaj Stratum invalid.");
  const id =
    typeof m.id === "string" && /^\d{1,9}$/.test(m.id) ? Number(m.id) : m.id;
  if (m.method === "mining.notify") {
    if (s.probe) return;
    const j = m.params?.[0];
    if (
      !j ||
      !isHex(j.pow_fields_hex, 512) ||
      !/^0{32}$/.test(j.pow_fields_hex.slice(320, 352)) ||
      j.nonce_field_index !== 10 ||
      j.nonce_bits !== 64 ||
      !isHex(j.nonce_prefix_hex, 16) ||
      !isHex(j.share_target_hex, 64) ||
      !isHex(j.work_domain_id, 64) ||
      !Number.isSafeInteger(j.height) ||
      typeof j.job_id !== "string" ||
      !/^[a-fA-F0-9]{1,128}$/.test(j.job_id) ||
      !Number.isFinite(j.expires_in_seconds) ||
      j.expires_in_seconds <= 0
    )
      throw Error("Format de job necunoscut.");
    const prefix = j.nonce_prefix_hex.toLowerCase();
    if (s.prefix && prefix !== s.prefix) throw Error("Prefix nevalid.");
    const target = BigInt(
      "0x" + Buffer.from(j.share_target_hex, "hex").reverse().toString("hex"),
    );
    if (target === 0n || ((1n << 256n) - 1n) / target < 3125000n)
      throw Error("Dificultate în afara intervalului publicat.");
    s.job = {
      id: j.job_id,
      domain: j.work_domain_id,
      height: j.height,
      raw: j.pow_fields_hex,
      prefix,
      target: j.share_target_hex,
      expires: Date.now() + j.expires_in_seconds * 1000,
    };
    if (s.auth && !s.waiting)
      phase(s, "ready", "Job valid · bloc " + j.height, 190000);
    else note(s, "Job recepționat · bloc " + j.height);
    return;
  }
  if (id === 1 && s.stage === "subscribe") {
    const r = m.result;
    if (
      m.error ||
      r?.protocol !== "parano1d-stratum-v1" ||
      r.nonce_bits !== 64 ||
      !isHex(r.session_namespace, 16)
    )
      throw Error("Abonare Stratum refuzată sau incompatibilă" + failCode(m));
    s.prefix = r.session_namespace.toLowerCase();
    if (s.job && s.job.prefix !== s.prefix) throw Error("Prefix invalid.");
    note(s, "SUBSCRIBE OK · parano1d-stratum-v1");
    if (s.probe) return close(s);
    phase(s, "authorize", "AUTHORIZE · solicitare trimisă", 30000);
    send(s, 2, "mining.authorize", s.address + ".galaxyLab", "x");
    s.address = "";
    return;
  }
  if (id === 2 && s.stage === "authorize") {
    if (m.result !== true || m.error) {
      if (/invalid address format/i.test(m.error?.message || ""))
        throw Error("Pool-ul a respins formatul adresei" + failCode(m));
      throw Error("Pool-ul a refuzat explicit autorizarea" + failCode(m));
    }
    s.auth = true;
    note(s, "AUTHORIZE OK");
    if (s.job?.expires > Date.now())
      phase(s, "ready", "Job disponibil", 190000);
    else phase(s, "job", "Aștept primul job", 45000);
    return;
  }
  if (s.waiting != null && id === s.waiting) {
    s.waiting = null;
    if (m.result === true && !m.error) {
      s.accepted++;
      close(s);
    } else {
      s.rejected++;
      const message = String(m.error?.message || "");
      const reason = [
        "stale share",
        "duplicate share",
        "below share target",
        "unauthorized worker",
        "work_domain_id mismatch",
      ].find((x) => message.includes(x));
      s.reason = (reason || "Share respins") + failCode(m);
      phase(s, "ready", s.reason, 190000);
      if (s.rejected >= 3) close(s, "Trei respingeri. Test întrerupt.");
    }
    return;
  }
  if (m.error) throw Error("Eroare Stratum la " + label[s.stage] + failCode(m));
  if (!s.unexpected) {
    note(s, "Mesaj suplimentar de la pool · " + label[s.stage]);
    s.unexpected = true;
  }
}
function dial(s) {
  const host = endpoints[s.region];
  let incoming = "";
  s.prefix = null;
  s.job = null;
  s.unexpected = false;
  phase(s, "dns", "DNS · " + host + ":" + port, 9000);
  const sock = (s.sock = tls.connect({
    host,
    port,
    servername: host,
    rejectUnauthorized: true,
    minVersion: "TLSv1.2",
    autoSelectFamily: true,
    autoSelectFamilyAttemptTimeout: 600,
  }));
  const valid = () => s.sock === sock && !s.done;
  sock.on("lookup", (err) => {
    if (valid() && !err && s.stage === "dns")
      phase(s, "tcp", "DNS OK · conectare TCP", 12000);
  });
  sock.once("connect", () => {
    if (valid()) phase(s, "tls", "TCP OK · verific certificatul TLS", 12000);
  });
  sock.once("secureConnect", () => {
    if (!valid()) return;
    if (!sock.authorized) return close(s, "Certificat TLS neverificat. Oprit.");
    note(s, "TLS OK · " + sock.getProtocol());
    phase(s, "subscribe", "SUBSCRIBE · solicitare trimisă", 18000);
    send(s, 1, "mining.subscribe", "GalaxyLab/0.2.0");
  });
  sock.setEncoding("utf8");
  sock.on("data", (chunk) => {
    if (!valid()) return;
    incoming += chunk;
    if (incoming.length > 65536) return close(s, "Răspuns prea mare.");
    let i;
    while (valid() && (i = incoming.indexOf("\n")) >= 0) {
      const line = incoming.slice(0, i).trim();
      incoming = incoming.slice(i + 1);
      if (!line) continue;
      let m;
      try {
        m = JSON.parse(line);
      } catch {
        return close(s, "Răspuns JSON nevalid la " + label[s.stage]);
      }
      try {
        receive(s, m);
      } catch (e) {
        return close(s, e.message.slice(0, 105));
      }
    }
  });
  sock.on("error", (e) => {
    if (valid()) {
      const code = /^[A-Z0-9_]{1,70}$/.test(e.code) ? e.code : "EROARE";
      failure(
        s,
        code + " · " + label[s.stage],
        [
          "ETIMEDOUT",
          "ECONNREFUSED",
          "ENOTFOUND",
          "EAI_AGAIN",
          "ENETUNREACH",
          "ECONNRESET",
          "EHOSTUNREACH",
        ].includes(code),
      );
    }
  });
  sock.on("close", () => {
    if (valid()) failure(s, "Conexiune închisă la " + label[s.stage], true);
  });
}
function failure(s, error, retry) {
  if (s.done) return;
  if (
    retry &&
    s.auto &&
    s.region === 0 &&
    !s.prefix &&
    ["dns", "tcp", "tls", "subscribe"].includes(s.stage)
  ) {
    note(s, error + " · încerc serverul secundar EU-2");
    const old = s.sock;
    s.sock = null;
    old?.destroy();
    s.region = 1;
    dial(s);
  } else close(s, error);
}
function start(address, id, probe, route) {
  if (!isHex(id, 32) || !["auto", "eu", "eu2"].includes(route))
    throw Error("Sesiune locală incorectă.");
  if (!probe && !addr(address))
    throw Error("Introdu o adresă publică NOID de tip o1…");
  if (active && !active.done) throw Error("Un test este deja activ.");
  const now = Date.now();
  const s = (active = {
    id,
    address: probe ? "" : address,
    probe,
    trace: [],
    region: route === "eu2" ? 1 : 0,
    auto: route === "auto",
    accepted: 0,
    rejected: 0,
    submitted: 0,
    seq: 2,
    heartbeat: now,
    start: now,
    deadline: now + (probe ? 100000 : 180000),
  });
  dial(s);
}
function tick() {
  const s = active;
  if (!s || s.done) return;
  const now = Date.now();
  if (now > s.deadline) return close(s, "Timpul total a expirat.");
  if (now - s.heartbeat > 6000)
    return close(s, "Pagina locală nu mai răspunde. Sesiune închisă.");
  if (now > s.expires)
    return failure(
      s,
      "Timp expirat · " +
        label[s.stage] +
        (s.stage === "authorize" ? " · fără refuz explicit" : ""),
      true,
    );
  if (s.stage === "ready" && s.job?.expires <= now) {
    s.job = null;
    phase(s, "job", "Job expirat · aștept altul", 45000);
  }
}
function command(body) {
  const { op, id } = body;
  if(!isHex(id,32)||!["start","probe","stop","poll","submit"].includes(op))throw Error("Invalid command");
  if(op==="stop"&&(!active||active.id!==id)){
    // A cancellation can reach the bridge before an in-flight start request.
    // Bound memory and fail closed if the tombstone budget is exhausted.
    if(stoppedIds.size>=256)throw Error("Restart helper before another session.");
    stoppedIds.add(id);return {done:true,accepted:0,rejected:0,submitted:0,pending:false};
  }
  if (op === "start" || op === "probe"){
    if(offlineTest||stoppedIds.has(id)||stoppedIds.size>=256)throw Error("Live session disabled or cancelled.");
    start(body.address, id, op === "probe", body.route);
  }
  const s = active;
  if (!s || s.id !== id) throw Error("Sesiune locală inactivă.");
  if (op === "stop"){stoppedIds.add(id);close(s, "Test oprit.");}
  tick();
  s.heartbeat = Date.now();
  const job = s.auth && s.job?.expires > Date.now() ? s.job : null;
  if (op === "submit" && !s.probe && !s.done) {
    if (
      job &&
      job.id === body.job &&
      job.domain === body.domain &&
      s.waiting == null &&
      isHex(body.nonce, 32) &&
      body.nonce.slice(16) === s.prefix
    ) {
      s.waiting = ++s.seq;
      s.submitted++;
      phase(s, "submit", "SUBMIT · aștept confirmarea", 18000);
      send(s, s.waiting, "mining.submit", job.id, body.nonce, job.domain);
    } else s.reason = "Job schimbat sau expirat înainte de trimitere.";
  }
  return {
    region: s.region,
    stage: label[s.stage],
    trace: s.trace,
    auth: !!s.auth,
    job,
    accepted: s.accepted,
    rejected: s.rejected,
    submitted: s.submitted,
    pending: !!s.waiting,
    error: s.error,
    reason: s.reason,
    done: !!s.done,
    deadline: s.deadline,
  };
}
const server = http.createServer(async (req, res) => {
  const reply = (status, msg, type = "application/json") => {
    res.writeHead(status, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; worker-src blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    });
    res.end(msg);
  };
  if ("http://" + req.headers.host !== origin) return reply(403, "{}");
  if (req.method==="GET" && req.url==="/flight/" && flight)
    return reply(200,flight,"text/html");
  if (req.method === "GET" && req.url === "/")
    return reply(200, html, "text/html");
  if (
    req.method !== "POST" ||
    req.url !== "/session" ||
    req.headers.origin !== origin ||
    req.headers["x-galaxy"] !== key ||
    req.headers["content-type"] !== "application/json"
  )
    return reply(403, "{}");
  try {
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 2048) throw Error("Date prea mari.");
    }
    reply(200, JSON.stringify(command(JSON.parse(body))));
  } catch (e) {
    reply(400, JSON.stringify({ error: e.message.slice(0, 160) }));
  }
});

server.listen(0, "127.0.0.1", () => {
  origin = "http://127.0.0.1:" + server.address().port;
  console.log(
    "Galaxy Lab 0.2 · " +
      origin +
      (flight?"\nFlight edition: "+origin+"/flight/":"")+"\nOprire: Ctrl+C. Alege verificarea conexiunii în browser.",
  );
});
setInterval(tick, 250).unref();
