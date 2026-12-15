const missions = [
  [
    "Crystal",
    "Drift",
    "Cygnus Belt",
    "Match the moving arc around a crystal asteroid. Fill your hold and return to the orbital station.",
    "The arc reverses at half cargo.",
    "A mining share shows a pool that a miner performed work. A single share rarely qualifies as a new block.",
  ],
  [
    "Solar",
    "Tempest",
    "Helios Reach",
    "Harvest the amber core between solar surges. Watch for the orange warning and steer into the wind.",
    "Solar flares push your ship off course.",
    "A pool can adjust its share target for slower miners. The network still sets the target for a valid block.",
  ],
  [
    "Event",
    "Horizon",
    "Nadir Rift",
    "Slip past the black hole, gather violet crystals and bring them home before the rift collapses.",
    "Stay clear of the black hole’s inner rim.",
    "When a new block changes the chain tip, miners need fresh work. A late result can become stale.",
  ],
];
let t = 0,
  clock = 0,
  mode = "home",
  hard = false,
  paused = false,
  audio = false,
  ac,
  engine,
  keys = {},
  target,
  ship,
  ore = 0,
  hull = 3,
  inv = 0,
  beam = false,
  parts = [],
  prevTime,
  pulse = -10,
  msg = "",
  until = 0,
  limit = 80,
  flip = -100,
  level = rift ? 2 : 0,
  paint = 0,
  turn = 0.3,
  px = 0,
  py = 0,
  fracture = -20,
  wave = 0,
  transit = 0,
  updated = 0,
  result,
  trail = [],
  arms = 0,
  stats = {},
  lastStamp = 0,
  turnStart = null;
const storageKey = rift ? "ng-rift-preview-1" : "ng-afterglow-1";
const nodes = [
  [737, 309],
  [1113, 202],
  [1183, 491],
];
try {
  let a = JSON.parse(localStorage.getItem(storageKey));
  if (a) {
    stats = a.stats || {};
    paint = liveries[a.paint] ? a.paint : 0;
    hard = a.hard === true;
  }
} catch {}
function save() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ stats, paint, hard }),
    );
  } catch {}
}
function orbit(q) {
  let x = 935 + sin(q * 0.34) * 94,
    y = 405 + sin(q * 0.55) * 53,
    a = 3.56 + q * (hard ? 0.85 : 0.53) + 0.23 * sin(q * 1.4),
    radius = 177 + sin(q * 1.55) * 13;
  if (ore >= 0.5) {
    let f = max(0, q - flip);
    a +=
      1.9 * clamp(f / 1.65) ** 2 * (3 - 2 * clamp(f / 1.65)) -
      max(0, f - 1.65) * (hard ? 1.77 : 1.16);
  }
  if (level === 1) {
    radius += 12 * sin(q * 1.93);
    a += 0.32 * cos(q * 1.6);
  }
  if (level === 2) {
    x += 40 * cos(q * 0.68);
    a += 0.38 * sin(q * 1.2);
    radius += 15 * cos(q * 1.4);
  }
  return { x, y, a, radius, gx: x + radius * cos(a), gy: y + radius * sin(a) };
}
function hazards(q) {
  let list = [
    [505 + 70 * sin(0.74 * q), 380 + 187 * cos(q * 1.25), 30],
    [640 + 60 * cos(q * 0.78), 388 + 205 * sin(q * 1.25), 24],
  ];
  if (level === 2)
    list = [
      [485 + 103 * cos(0.57 * q), 388 + 205 * sin(q * 1.25), 24],
      [513, 407, 50],
    ];
  if (hard) list.push([397 + 65 * sin(q), 395 + 200 * sin(1.83 * q), 25]);
  if (rift && level === 2) list.push(...rift.fragments(q));
  return list;
}
function notify(s) {
  msg = s;
  until = clock + 1.5;
}
function launch(jump = true) {
  if (rift) rift.reset();
  ship = { x: 306, y: 405, vx: 0, vy: 0, a: 0, thrust: 0 };
  ore = 0;
  hull = hard ? 2 : 3;
  limit = (hard ? 46 : 75) + level * 5;
  inv = until = clock = wave = arms = 0;
  pulse = flip = fracture = -20;
  parts = [];
  beam = false;
  trail = [];
  mode = "flight";
  paused = false;
  target = null;
  keys = {};
  transit = jump ? 1.04 : 0;
  size();
  show();
  tone(65, 0.7, 0.054, 502);
}
function finish(ok, reason) {
  result = { ok, reason, time: clock };
  mode = "end";
  beam = false;
  target = null;
  if (engine) engine.gain.value = 0;
  let id = level + (hard ? "x" : "s");
  if (ok) {
    stats[id] = min(stats[id] || 999, clock);
    save();
  }
  size();
  show();
  tone(ok ? 392 : 189, 0.8, 0.08, ok ? 784 : 42);
}
function pause() {
  if (mode !== "flight") return;
  paused = !paused;
  keys = {};
  target = null;
  if (engine) engine.gain.value = 0;
  show();
}
function step(dt) {
  clock += dt;
  inv = max(0, inv - dt);
  let s = ship,
    o = orbit(clock),
    d = hypot(s.x - o.x, s.y - o.y) || 1;
  let ix = +!!(keys.KeyD || keys.ArrowRight) - +!!(keys.KeyA || keys.ArrowLeft),
    iy = +!!(keys.KeyS || keys.ArrowDown) - +!!(keys.KeyW || keys.ArrowUp);
  if (vert) [ix, iy] = [iy, -ix];
  let ax = ix * 780,
    ay = iy * 780,
    drag = 1.67;
  if (target) {
    let tx = target.x - s.x,
      ty = target.y - s.y,
      k = min(26, 1870 / (hypot(tx, ty) || 1));
    ax = tx * k;
    ay = ty * k;
    drag = 6;
  }
  if (keys.Space) {
    drag = 10;
    ax = ay = 0;
  }
  s.thrust = clamp(hypot(ax, ay) / 800);
  wave = level === 1 ? max(0, sin(PI * clamp(((clock % 7) - 4.8) / 2.2))) : 0;
  if (wave > 0.01) {
    ax += wave * 570;
    ay -= wave * 275;
  }
  if (level === 2) {
    let e = max(1, hypot(513 - s.x, 407 - s.y)),
      g = min(1750, 13500000 / e ** 2);
    ax += (g * (513 - s.x)) / e;
    ay += (g * (407 - s.y)) / e;
  }
  let force = ore === 1 ? 0 : min(300, 3100000 / d ** 2);
  s.vx += (ax - s.vx * drag + (force * (o.x - s.x)) / d) * dt;
  s.vy += (ay - s.vy * drag + (force * (o.y - s.y)) / d) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.x < 30 || s.x > 1410) s.vx *= -0.55;
  if (s.y < 95 || s.y > 716) s.vy *= -0.55;
  s.x = clamp(s.x, 30, 1410);
  s.y = clamp(s.y, 95, 716);
  let obstacles = hazards(clock);
  if (ore < 1) obstacles.push([o.x, o.y, 83]);
  for (let [x, y, r] of obstacles) {
    let gap = hypot(s.x - x, s.y - y) || 0.1;
    if (gap > r + 13) continue;
    let nx = (s.x - x) / gap,
      ny = (s.y - y) / gap;
    s.x = x + nx * (r + 14);
    s.y = y + ny * (r + 14);
    s.vx = nx * 330;
    s.vy = ny * 330;
    if (!inv) {
      hull--;
      inv = 1.65;
      burst(s.x, s.y, gold);
      tone(146, 0.4, 0.11, 29);
      notify("Impact!   ·   Hull " + hull);
      if (!hull) return finish(false, "Hull breached");
    }
  }
  let a = Math.atan2(s.y - o.y, s.x - o.x) - o.a;
  beam =
    ore < 1 &&
    abs(d - o.radius) < (hard ? 26 : 42) &&
    cos(a) > cos(hard ? 0.34 : 0.57);
  arms += (+beam - arms) * dt * 6;
  if (beam) {
    let before = floor(ore * 4);
    ore = min(1, ore + dt / ((hard ? 10 : 7) + level * 2));
    if (before === 1 && ore >= 0.5) {
      flip = clock;
      notify("Polarity shift · Follow the arc!");
    }
    if (floor(ore * 4) > before) {
      pulse = clock;
      burst(o.x, o.y, hues[level], 70);
      tone(367 + before * 120, 0.5, 0.07, 913 + before * 100);
    }
    if (ore === 1) {
      fracture = clock;
      burst(o.x, o.y, "#ebffff", 125);
      tone(174, 0.75, 0.11, 35);
    }
  }
  let angle = beam
    ? Math.atan2(o.y - s.y, o.x - s.x)
    : hypot(s.vx, s.vy) > 9
      ? Math.atan2(s.vy, s.vx)
      : s.a;
  s.a += Math.atan2(sin(angle - s.a), cos(angle - s.a)) * min(1, dt * 12);
  if (ore === 1 && hypot(s.x - 185, s.y - 405) < 73 && hypot(s.vx, s.vy) < 135)
    return finish(true);
  if (clock > limit) return finish(false, "Time expired");
  if (engine)
    engine.gain.setTargetAtTime(
      audio ? (beam ? 0.065 : 0.022 * s.thrust) : 0,
      ac.currentTime,
      0.04,
    );
}
function renderFlight(dt) {
  let q = clock,
    o = orbit(q),
    s = ship,
    accent = hues[level],
    r = o.radius,
    span = hard ? 0.34 : 0.57,
    b = hard ? 26 : 42;
  port(185, 405, q, ore === 1);
  if (!vert) textAt(ore === 1 ? "DOCK HERE" : "HAVEN  ·  01", 185, 295);
  if (level === 1) {
    if (!vert && clock % 7 > 3.25 && clock % 7 < 4.8)
      textAt(
        "SOLAR SURGE IN " + (4.8 - (clock % 7)).toFixed(1) + " s",
        517,
        138,
        gold,
        17,
      );
    if (wave > 0) {
      c.save();
      c.globalAlpha = wave * 0.9;
      glow(0, 390, 1130, "#ff5a19", 0.63);
      for (let [a, b, k, z] of belt) {
        let x = (a * 1550 + q * 850) % 1550,
          y = (b * 1250 - 0.482 * x + 1050) % 1080;
        line(x, y, x - 136 * k, y + 65 * k, "#ffc4647b", z * 2);
      }
      c.restore();
    }
  }
  for (let [x, y, r] of hazards(q)) {
    if (r === 50) {
      if (rift) rift.lens(x, y, 50, q);
      else well(x, y, 49, q);
      continue;
    }
    if (rift && level === 2) {
      rift.debris(x, y, r, q);
      continue;
    }
    glow(x, y, r * 2.35, "#ff5e19", 0.77);
    c.save();
    c.translate(x, y);
    c.rotate(q * 0.42 + x / 400);
    c.drawImage(rocks[3], -r * 1.25, -r * 1.25, r * 2.5, r * 2.5);
    c.restore();
    for (let k = 0; k < 3; k++)
      arc(
        x,
        y,
        r + 6,
        r + 6,
        0,
        q + (k * T) / 3,
        q + (k * T) / 3 + 1.59,
        gold,
        2.8,
      );
  }
  c.save();
  c.translate(o.x, o.y);
  if (ore < 1) {
    for (let j = 0; j < 120; j++) {
      let h = (j / 120) * T + q * 0.03;
      dot(r * cos(h), r * sin(h), j % 5 ? 1 : 2, "#a4ffdb61");
    }
    let a = o.a;
    for (let f of [-1, 1]) {
      arc(0, 0, r + f * b, r + f * b, 0, a - span, a + span, mint, 2);
      let h = a + span * f;
      line(
        (r - b) * cos(h),
        (r - b) * sin(h),
        (r + b) * cos(h),
        (r + b) * sin(h),
        mint,
        1,
      );
    }
    arc(
      0,
      0,
      r,
      r,
      0,
      a - span,
      a + span,
      beam ? "#58ffca58" : "#58ffca38",
      b * 2,
    );
    let rev = ore >= 0.5 && clock - flip > 1.65 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      let h = a + 0.05 * sin(q * 4) + i * 0.095;
      c.save();
      c.rotate(h);
      line(r - 8, -rev * 5, r, rev * 3, "#defff8", 2);
      line(r + 8, -rev * 5, r, rev * 3, "#defff8", 2);
      c.restore();
    }
  }
  c.globalAlpha = ore === 1 ? 1 - 0.76 * clamp((q - fracture) * 0.8) : 1;
  cluster(100, q, ore, level);
  c.restore();
  if (beam) {
    let u = s.x - o.x,
      v = s.y - o.y;
    c.save();
    c.translate(o.x, o.y);
    c.globalCompositeOperation = "lighter";
    for (let m of [-1, 1]) {
      let a = u - 0.12 * u + v * m * 0.115,
        h = v - 0.12 * v - u * m * 0.115;
      for (let [w, col] of [
        [15, accent + "1e"],
        [6, accent + "50"],
        [1.8, "#dfffff"],
      ])
        line(a, h, u * 0.31, v * 0.31, col, w);
    }
    glow(u * 0.31, v * 0.31, 60, accent, 0.86);
    for (let i = 0; i < 38; i++) {
      let f = ((q * 1.05 + i * 0.1423) % 1) * 0.57 + 0.33;
      dot(
        u * f + sin(q * 3 + i * 42) * 7,
        v * f + cos(q * 3 + i * 23) * 7,
        1 + (i % 3) * 0.45,
        accent,
      );
    }
    c.restore();
  }
  if (target) {
    arc(target.x, target.y, 9, 9, 0, 0, T, "#f5ffffab", 1.5);
    line(target.x - 5, target.y, target.x + 5, target.y, mint);
    line(target.x, target.y - 5, target.x, target.y + 5, mint);
  }
  if (inv && sin(inv * 19) > 0) arc(s.x, s.y, 37, 37, 0, 0, T, gold, 2);
  if (clock - pulse < 0.95) {
    c.globalAlpha = 1 - (clock - pulse);
    arc(
      o.x,
      o.y,
      90 + (clock - pulse) * 390,
      90 + (clock - pulse) * 390,
      0,
      0,
      T,
      accent,
      3,
    );
    c.globalAlpha = 1;
  }
  if (ore < 1 && !vert)
    textAt(
      beam
        ? "EXTRACTING   " + floor(ore * 100) + "%"
        : "DEPOSIT   0" + (level + 1),
      o.x,
      o.y - 247,
    );
  if (dt > 0) {
    trail.push({ x: s.x, y: s.y, q });
    trail = trail.filter((k) => q - k.q < 0.4);
  }
  for (let i = 1; i < trail.length; i++) {
    let a = trail[i - 1],
      b = trail[i];
    c.globalAlpha = (i / trail.length) * 0.47;
    line(a.x, a.y, b.x, b.y, liveries[paint][1], (i / trail.length) * 4);
  }
  c.globalAlpha = 1;
  if (rift && level === 2) rift.wake(s);
  model(
    s.x,
    s.y,
    0.332,
    0,
    1.3 + 0.18 * sin(q * 2),
    s.a,
    s.thrust,
    arms,
    false,
  );
  if (beam) arc(s.x, s.y, 39, 39, 0, -PI / 2, -PI / 2 + T * ore, mint, 3);
  for (let p of parts) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    c.globalAlpha = max(0, p.life);
    dot(p.x, p.y, 2.3, p.col);
  }
  c.globalAlpha = 1;
  parts = parts.filter((p) => p.life > 0);
  $("hint").textContent =
    clock < until
      ? msg
      : level === 1 && clock % 7 > 3.25 && clock % 7 < 4.8
        ? "Solar surge in " + (4.8 - (clock % 7)).toFixed(1) + " s"
        : ore === 1
          ? hypot(s.x - 185, s.y - 405) < 125
            ? "Brake · Hold the station’s center"
            : "Hold full · Return to Haven station"
          : beam
            ? "Extracting · Stay inside the arc"
            : clock < 6
              ? "Hold & drag into the mint arc · Avoid orange debris"
              : wave > 0.1
                ? "Solar wind · Steer against the current"
                : "Follow the mint arc · Keep clear of the core";
  $("hp").innerHTML = "<i></i>".repeat(hull);
  $("timer").textContent = Math.ceil(limit - clock) + " s";
  $("pct").textContent = floor(ore * 100) + "% cargo";
  $("bar").style.width = ore * 100 + "%";
}
