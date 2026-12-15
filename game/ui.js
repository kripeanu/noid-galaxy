function size() {
  W = innerWidth;
  H = innerHeight;
  vert = W <= H;
  dpr = min(1.8, devicePixelRatio);
  sky.width = W * dpr;
  sky.height = H * dpr;
  let flight = mode === "flight";
  S = min(W / 1440, H / 810);
  ox = (W - 1440 * S) / 2;
  oy = (H - 810 * S) / 2;
  if (!flight) {
    if (vert) {
      S = min(W / (mode === "map" ? 760 : 910), H / 1610);
      ox = W / 2 - (mode === "map" ? 958 : mode === "bay" ? 960 : 1000) * S;
      oy = H * 0.335 - 390 * S;
    } else {
      S = min(W / 1440, H / 767);
      ox = W * 0.691 - 995 * S;
      oy = H * 0.505 - 405 * S;
    }
  } else if (vert) {
    S = min(W / 810, (H * 0.75) / 1440);
    ox = W / 2 + 405 * S;
    oy = H * 0.51 - 720 * S;
  }
  for (let i = 0; i < 3; i++) {
    let u = $("waypoints").children[i];
    if (!u) continue;
    u.style.left = ox + nodes[i][0] * S + "px";
    u.style.top = oy + nodes[i][1] * S + "px";
    u.style.width = u.style.height = 158 * S + "px";
  }
}
function screenToGame(x, y) {
  const point = vert
    ? { x: (y - oy) / S, y: (ox - x) / S }
    : { x: (x - ox) / S, y: (y - oy) / S };
  return rift && level === 2 && !vert ? rift.unproject(point) : point;
}
function nav(m) {
  if (engine) engine.gain.value = 0;
  mode = m;
  paused = false;
  target = null;
  turnStart = null;
  keys = {};
  transit = 0;
  size();
  show();
}
function selectSector(i) {
  level = (i + 3) % 3;
  if (mode !== "map") nav("home");
  else show();
  tone(270 + level * 80, 0.22, 0.03, 540);
}
const arrow =
  '<svg viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
for (let i = 0; i < 3; i++) {
  for (let id of ["waypoints", "dots"]) {
    let b = document.createElement("button");
    b.setAttribute("aria-label", missions[i][2]);
    if (id === "waypoints")
      b.innerHTML = "<label>" + missions[i][2] + "</label>";
    b.onclick = () => selectSector(i);
    $(id).append(b);
  }
}
liveries.forEach(([name, col], i) => {
  let b = document.createElement("button");
  b.title = name;
  b.setAttribute("aria-label", name);
  b.style.setProperty("--h", col);
  b.onclick = () => {
    paint = i;
    save();
    show();
    tone(370 + i * 90);
  };
  $("pick").append(b);
});
function show() {
  soundtrack();
  if (rift) rift.sync();
  let f = mode === "flight",
    map = mode === "map",
    bay = mode === "bay",
    end = mode === "end",
    m = missions[level],
    best = stats[level + (hard ? "x" : "s")];
  document.body.classList.toggle("flight", f);
  for (let id of ["mist", "tabs", "deck", "foot"]) $(id).hidden = f;
  $("pause").hidden = $("hud").hidden = !f;
  $("pausePanel").hidden = !paused;
  $("pausedTitle").textContent = m[0] + " " + m[1];
  $("waypoints").hidden = !map;
  $("pick").hidden = !bay;
  if (f) {
    $("hint").textContent = "Entering " + m[2];
    $("pct").textContent = "0% cargo";
    $("bar").style.width = "0";
    $("timer").textContent = limit + " s";
    $("hp").innerHTML = "<i></i>".repeat(hull);
    return;
  }
  for (let b of $("tabs").children)
    b.setAttribute("aria-current", b.id === (end ? "home" : mode));
  for (let id of ["pick", "dots", "waypoints"])
    Array.from($(id).children).forEach((b, i) => {
      let on = id === "pick" ? i === paint : i === level;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
    });
  $("eyebrow").textContent = bay
    ? "Shipyard   /   Interceptor"
    : end
      ? result.ok
        ? "Cargo delivered  /  " + result.time.toFixed(1) + " s"
        : result.reason
      : map
        ? "Sector 0" + (level + 1) + "   /   " + m[2]
        : "Expedition 0" + (level + 1) + "   /   " + m[2];
  $("title").innerHTML = bay
    ? "Vesper<br><span>MK II</span>"
    : end
      ? result.ok
        ? "Safe<br><span>return</span>"
        : "Signal<br><span>lost</span>"
      : m[0] + "<br><span>" + m[1] + "</span>";
  $("copy").textContent = bay
    ? "Drag the ship to rotate it. Choose a finish for your hull, engine glow and flight trail."
    : end
      ? result.ok
        ? "Gravity Academy · " + m[5]
        : floor(ore * 100) +
          "% cargo recovered. " +
          m[4] +
          " Try leading the arc by a ship length."
      : m[3];
  $("launch").innerHTML =
    (bay
      ? "Flight deck"
      : end
        ? result.ok
          ? level === 2
            ? "Star map"
            : "Next sector"
          : "Retry flight"
        : "Launch mission") + arrow;
  $("extra").innerHTML = end
    ? result.ok
      ? "Fly again"
      : "Flight deck"
    : bay
      ? "Reset view"
      : hard
        ? "Expert on"
        : "Expert mode";
  $("extra").setAttribute("aria-pressed", !end && !bay && hard);
  $("tip").innerHTML = bay
    ? "Hull finish &nbsp; / &nbsp; <b>" + liveries[paint][0] + "</b>"
    : map
      ? m[4]
      : end
        ? best
          ? "Personal best &nbsp; <b>" + best.toFixed(1) + " s</b>"
          : "Retrace your route and brake inside the ring."
        : (vert
            ? "Hold and drag to fly"
            : "<b>WASD</b> or drag to fly &nbsp; · &nbsp; <b>Space</b> to brake") +
          (best ? " &nbsp; · &nbsp; Best " + best.toFixed(1) + "s" : "");
  $("sectorID").textContent = "Sector 0" + (level + 1) + " / 03";
  $("sectorName").textContent = m[2] + (best ? "  ·  Clear" : "");
  if (rift && level === 2 && mode === "home") {
    $("eyebrow").textContent = "Rift preview   /   Sector 03";
    $("copy").textContent = "Slip between the orbiting fragments. Hold the mint arc to extract crystals, then bring your cargo home.";
  }
  $("browse").hidden = $("dots").hidden = bay;
}
for (let name of ["home", "bay", "map"]) $(name).onclick = () => nav(name);
$("brand").onclick = () => (mode === "flight" ? pause() : nav("home"));
$("launch").onclick = () => {
  if (mode === "bay") return nav("home");
  if (mode === "end" && result.ok) {
    if (level === 2) return nav("map");
    level++;
  }
  launch();
};
$("extra").onclick = () => {
  if (mode === "bay") {
    turn = -t * 0.21 + 0.45;
    return;
  }
  if (mode === "end") return result.ok ? launch() : nav("home");
  hard = !hard;
  save();
  show();
};
$("prev").onclick = () => selectSector(level - 1);
$("next").onclick = () => selectSector(level + 1);
$("pause").onclick = $("resume").onclick = pause;
$("retry").onclick = () => launch(false);
$("leave").onclick = () => nav("home");
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("full").hidden = true;
  }
};
if (!document.fullscreenEnabled) $("full").hidden = true;
const music = new Audio("score.mp3");
music.loop = true;
function soundtrack() {
  if (audio && !document.hidden && !paused) music.play().catch(() => {});
  else music.pause();
}
document.addEventListener("visibilitychange", soundtrack);
function speaker() {
  $("sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3Z"/><path d="' +
    (audio ? "M16 8q4 4 0 8m3-11q7 7 0 14" : "M16 9l6 6m0-6-6 6") +
    '"/></svg>';
  $("sound").setAttribute("aria-label", audio ? "Mute audio" : "Enable audio");
}
$("sound").onclick = () => {
  if (!ac) {
    ac = new AudioContext();
    let o = ac.createOscillator();
    o.type = "triangle";
    o.frequency.value = 71;
    engine = ac.createGain();
    engine.gain.value = 0;
    o.connect(engine);
    engine.connect(ac.destination);
    o.start();
  }
  ac.resume();
  audio = !audio;
  speaker();
  soundtrack();
  tone(442, 0.3, 0.045, 883);
  if (!audio) engine.gain.value = 0;
};
sky.onpointerdown = (e) => {
  if (paused) return;
  if (mode === "bay") turnStart = e.clientX;
  else if (mode === "flight") target = screenToGame(e.clientX, e.clientY);
  else return;
  sky.setPointerCapture(e.pointerId);
};
sky.onpointermove = (e) => {
  px = (e.clientX / W - 0.5) * 2;
  py = (e.clientY / H - 0.5) * 2;
  if (!sky.hasPointerCapture(e.pointerId)) return;
  if (mode === "bay" && turnStart != null) {
    turn += (e.clientX - turnStart) * 0.009;
    turnStart = e.clientX;
  } else if (mode === "flight" && !paused)
    target = screenToGame(e.clientX, e.clientY);
};
sky.onlostpointercapture =
  sky.onpointercancel =
  sky.onpointerup =
    () => {
      target = null;
      turnStart = null;
    };
onkeydown = (e) => {
  let k = e.code;
  if (e.repeat) return;
  if (mode === "flight") {
    if (k === "KeyP" || k === "Escape") pause();
    else if (rift && level === 2 && k === "KeyC") rift.toggle();
    else if (k === "KeyR") launch(false);
    else if (k === "Space") {
      keys.Space = 1;
      e.preventDefault();
    } else keys[k] = 1;
  } else if (k === "Escape") nav("home");
  else if (k === "Enter" && document.activeElement.tagName !== "BUTTON")
    $("launch").click();
  else if (k === "ArrowLeft" || k === "ArrowRight") {
    let d = k === "ArrowLeft" ? -1 : 1;
    if (mode === "bay") turn += d * 0.3;
    else selectSector(level + d);
  }
};
onkeyup = (e) => delete keys[e.code];
onblur = () => {
  if (mode === "flight" && !paused) pause();
};
onresize = () => {
  size();
  if (mode !== "flight") show();
};
function draw(now) {
  let dt = prevTime == null ? 0 : min(0.075, max(0, (now - prevTime) / 1000));
  prevTime = now;
  if (paused) dt = 0;
  t += dt;
  let n = Math.ceil(dt * 100);
  if (transit > 0) transit = max(0, transit - dt);
  else for (let i = 0; i < n && mode === "flight"; i++) step(dt / n);
  const inRift = rift && level === 2;
  if (inRift && (mode === "home" || mode === "end")) {
    rift.deck();
    requestAnimationFrame(draw);
    return;
  }
  if (inRift && mode === "flight" && !vert) rift.scene(dt);
  else backdrop();
  if (mode === "flight") {
    if (vert) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = "#010816";
      c.fillRect(0, 0, W, H);
      let f = max(H / bg.width, W / bg.height) * 1.09;
      c.save();
      c.translate(W / 2, H / 2);
      c.rotate(PI / 2);
      if (bg.naturalWidth)
        c.drawImage(
          bg,
          (-bg.width * f) / 2 + sin(t * 0.04) * 14,
          (-bg.height * f) / 2,
          bg.width * f,
          bg.height * f,
        );
      c.restore();
      c.setTransform(0, dpr * S, -dpr * S, 0, ox * dpr, oy * dpr);

      world([448, 654, 111], level, t);
    }
    c.save();
    if (transit > 0) {
      let q = transit / 1.04;
      c.translate(720, 405);
      c.scale(1 + q * q, 1 + q * q);
      c.translate(-720, -405);
    }
    if (inv > 1.39) c.translate(4 * sin(clock * 99), 5 * cos(clock * 91));
    if (inRift && !vert) rift.camera();
    renderFlight(dt);
    c.restore();
    if (inRift && !vert) rift.foreground();
    if (transit > 0) warp(1 - transit / 1.04);
  } else if (mode === "map") chart();
  else city();
  requestAnimationFrame(draw);
}
size();
speaker();
show();
requestAnimationFrame(draw);
