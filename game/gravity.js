const $ = (id) => document.getElementById(id),
  sky = $("sky"),
  c = sky.getContext("2d"),
  { sin, cos, PI, abs, pow, round, max, min, hypot, floor } = Math,
  T = PI * 2;
let seedValue = 8401881;
function random() {
  seedValue = (Math.imul(seedValue, 1664525) + 1013904223) >>> 0;
  return seedValue / 4294967296;
}
const table = Float32Array.from({ length: 65536 }, random);
function noise(x, y) {
  let i = floor(x),
    j = floor(y),
    a = x - i,
    b = y - j;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  const f = (x, y) => table[(x & 255) | ((y & 255) << 8)];
  return (
    (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) +
    (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b
  );
}
function fract(x, y) {
  let v = 0,
    s = 0.54;
  for (let i = 0; i < 7; i++) {
    v += s * noise(x, y);
    let t = 1.82 * x + 0.92 * y;
    y = 1.82 * y - 0.92 * x;
    x = t;
    s *= 0.51;
  }
  return v;
}
const clamp = (x, a = 0, b = 1) => max(a, min(x, b));
function surface(type) {
  const el = document.createElement("canvas"),
    n = 360;
  el.width = el.height = n;
  let g = el.getContext("2d"),
    im = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    let x = (((i % n) + 0.5) * 2) / n - 1,
      y = ((floor(i / n) + 0.5) * 2) / n - 1,
      r = x * x + y * y;
    if (r > 1) continue;
    let z = Math.sqrt(1 - r),
      u = Math.atan2(x, z),
      v = Math.asin(y),
      a = fract(4 * u, 4 * v),
      b = fract(u * 9 + a * 2, v * 8 + 1.7 * a),
      w = fract(u * 22, v * 24),
      rim = pow(r, 6),
      grain = random() - 0.5;
    let light = clamp(
        (type === 2 ? 0.5 : 0.83) * x -
          (type === 1 ? -0.68 : 0.66) * y +
          z * 0.16,
      ),
      l = 0.048 + 0.96 * pow(light, 0.68),
      col,
      haze;
    if (!type) {
      let lat =
        v +
        0.19 * x +
        0.042 * sin(u * 3 + v * 8) +
        0.12 * a +
        0.045 * b +
        0.014 * w;
      let cloud = fract(u * 2, lat * 32),
        stripe = clamp(
          0.41 +
            0.23 * sin(26 * lat) +
            0.1 * sin(lat * 65) +
            1.2 * (cloud - 0.5) +
            0.68 * (b - 0.5) +
            0.18 * grain,
        );
      col = [182 + stripe * 115, 63 + 159 * stripe, 28 + 160 * stripe * stripe];
      haze = [255, 149, 73];
    } else if (type === 1) {
      let h = clamp(1.8 * b + 0.7 * w + 0.55 * a - 1.01 + 0.12 * grain);
      col = [80 + 153 * h, 31 + 146 * h * h, 135 + 148 * h];
      haze = [192, 120, 255];
    } else {
      let h = clamp(2.6 * a + 1.9 * b + 1.1 * w - 2.6 + 0.1 * grain),
        cloud = clamp((fract(u * 4 + b, v * 9 + 2 * a) - 0.56) * 6);
      col = [
        10 + 33 * h + 180 * cloud,
        48 + 152 * h + 80 * cloud,
        132 + 108 * h + 48 * cloud,
      ];
      haze = [64, 196, 255];
    }
    for (let j = 0; j < 3; j++)
      im.data[4 * i + j] =
        l * col[j] +
        (rim * 0.52 + pow(r, 31) * 0.69) * haze[j] * (0.32 + light) +
        [3, 6, 15][j] +
        grain * 6;
    im.data[4 * i + 3] = clamp((1 - r) * 130) * 255;
  }
  g.putImageData(im, 0, 0);
  return el;
}
const worlds = [0, 1, 2].map(surface);
const sprite = (src) => {
    let img = new Image();
    img.src = src;
    return img;
  },
  sun = sprite("star.webp"),
  flare = sprite("corona.webp"),
  disc = sprite("vortex.webp");
let dust = Array.from({ length: 1150 }, () => [
    random(),
    random(),
    random(),
    random(),
  ]),
  W,
  H,
  S,
  ox,
  oy,
  vert,
  dpr;
function dot(x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, T);
  c.fill();
}
function glow(x, y, r, color, opacity) {
  c.save();
  c.globalAlpha *= opacity;
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.45, color + "59");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function arc(x, y, rx, ry, rot, a, b, color, width = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, a, b);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function poly(points, color) {
  c.fillStyle = color;
  c.beginPath();
  for (let [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
function ring(r, front, t) {
  c.save();
  c.rotate(-0.32);
  c.scale(1, 0.235);
  for (let j = 0; j < 116; j++) {
    let a = 1.17 + j * 0.0068;
    if ((j >= 70 && j < 76) || (j > 94 && j < 98)) continue;
    c.globalAlpha =
      (0.18 +
        0.18 * sin(j * 45) +
        0.26 * sin(j * 8.4) ** 2 +
        0.1 * sin(j * 0.26)) *
      (j < 17 ? j / 17 : j > 98 ? (116 - j) / 18 : 1);
    arc(
      0,
      0,
      a * r,
      a * r,
      0,
      front ? 0 : PI,
      front ? PI : T,
      j % 4 ? "#ffbf85" : "#fff1ce",
      1.12,
    );
  }
  c.restore();
  c.fillStyle = "#fff2d4";
  for (let [a, b, k, z] of dust) {
    let f = a * T + t * (0.08 + 0.03 * z);
    if (sin(f) > 0 != front) continue;
    let rad = r * (1.17 + b * 0.99),
      x = cos(f) * rad,
      y = sin(f) * rad * 0.235;
    c.globalAlpha = k * 0.72;
    c.fillRect(
      x * 0.949 + y * 0.315,
      y * 0.949 - x * 0.315,
      0.5 + z * 1.6,
      0.5 + z * 1.6,
    );
  }
  c.globalAlpha = 1;
}
function world([x, y, r], i, t) {
  c.save();
  c.translate(x, y);
  const hue = ["#ff963c", "#b077ff", "#439fff"][i];
  glow(0, 0, r * 1.85, hue, 0.2);
  glow(0, 0, r * 1.2, hue, 0.48);
  for (let [a, b, k, z] of dust.slice(0, 580)) {
    let f = T * a + t * (0.045 + i * 0.01),
      R = r * (1.32 + 0.14 * i + 0.15 * (b - 0.5) * z);
    c.globalAlpha = k * 0.65;
    dot(R * cos(f), R * sin(f), 0.9 * z + 0.16, hue);
  }
  c.globalAlpha = 1;
  if (i === 0) ring(r, false, t);
  c.drawImage(worlds[i], -r, -r, 2 * r, 2 * r);
  c.shadowColor = hue;
  c.shadowBlur = 10;
  arc(
    0,
    0,
    r,
    r,
    0,
    i === 1 ? 0.21 : -1.49,
    i === 1 ? 1.32 : 0.06,
    "#fffdebbe",
    1.5,
  );
  c.shadowBlur = 0;
  if (!i) ring(r, true, t);
  c.restore();
}
function core(t) {
  c.save();
  c.translate(...M.goal);
  c.globalCompositeOperation = "lighter";
  let r = 54 + sin(2 * t) * 1.3;
  glow(0, 0, 244, "#10ffac", 0.26);
  c.save();
  c.rotate(-0.14);
  c.scale(1, 0.29);
  glow(0, 0, 268, "#10f9ae", 0.35);
  c.rotate(t * 0.25);
  c.drawImage(disc, -252, -252, 504, 504);
  c.rotate(-t * 0.7);
  c.drawImage(disc, -170, -170, 340, 340);
  c.restore();
  c.save();
  c.rotate(t * 0.22);
  c.drawImage(flare, -3.15 * r, -3.15 * r, 6.3 * r, 6.3 * r);
  c.restore();
  for (let [a, b, k, z] of dust.slice(0, 420)) {
    let f = T * a + t * (0.3 + z),
      R = 58 + 116 * b * b;
    c.globalAlpha = k * 0.85;
    dot(R * cos(f), R * (sin(f) * 0.31 - 0.14 * cos(f)), z * 1.4, "#acffe9");
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  c.save();
  c.rotate(-t * 0.14);
  c.drawImage(sun, -r, -r, 2 * r, 2 * r);
  c.restore();
  arc(0, 0, 31, 31, 0, 0, T, "#023d36", 5);
  c.strokeStyle = "#003e33";
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(-11, -9);
  c.lineTo(2, -17);
  c.lineTo(2, 18);
  c.stroke();
  c.restore();
}
const bg = sprite("deep-space.webp"),
  mint = "#72ffdd",
  gold = "#ffb663",
  M = { goal: [185, 405] };
function rock(id) {
  const el = document.createElement("canvas"),
    n = id ? 146 : 550;
  el.width = el.height = n;
  let g = el.getContext("2d"),
    im = g.createImageData(n, n),
    zmap = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    let x = (2 * (i % n)) / n - 1,
      y = (2 * floor(i / n)) / n - 1,
      r = hypot(x, y);
    let a = fract(4 * x + id * 2, 4 * y + 12),
      b = fract(13 * x + 1.4 * a, 13 * y + id),
      h =
        0.76 -
        r +
        0.34 * (a - 0.48) +
        0.11 * (b - 0.5) +
        0.028 * sin(Math.atan2(y, x) * 7 + id);
    if (h > 0)
      zmap[i] =
        Math.sqrt(h * (0.77 + r)) +
        0.3 * a +
        0.145 * b +
        0.035 * noise(69 * x, 69 * y);
  }
  for (let i = n; i < n * n; i++) {
    let z = zmap[i];
    if (!z) continue;
    let x = (i % n) / n - 0.5,
      y = floor(i / n) / n - 0.5,
      dx = (z - zmap[i - 1]) * n * 0.34,
      dy = (z - zmap[i - n]) * n * 0.34,
      l = clamp((dx * 0.41 + dy * 0.83 + 0.32) / hypot(1, dx, dy)),
      shade = clamp(0.32 - 0.9 * x - 1.3 * y + 0.16 * z),
      light = (0.085 + shade * (0.28 + l * 1.14)) * (0.8 + random() * 0.24),
      edge = clamp(1 - z * 1.75),
      rift = id
        ? 0
        : clamp(1 - abs(fract(x * 7, y * 7) - 0.51) * 57) *
          clamp((z - 0.45) * 2.3);
    let color = [
      light * 115 + edge * 28 + rift * 32,
      light * 145 + edge * 110 + rift * 244,
      light * 171 + edge * 134 + rift * 192,
    ];
    im.data.set([...color, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  return el;
}
const rocks = Array.from({ length: 8 }, (_, i) => rock(i));
function line(x, y, u, v, col, w = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
}
function textAt(s, x, y, col = mint, n = 14) {
  c.fillStyle = col;
  c.textAlign = "center";
  c.font = "bold " + n + "px monospace";
  c.shadowColor = "#000";
  c.shadowBlur = 6;
  c.fillText(s, x, y);
  c.shadowBlur = 0;
}
function burst(x, y, col, count = 35) {
  for (let j = 0; j < count; j++) {
    let a = random() * T,
      v = random() * 240;
    parts.push({
      x,
      y,
      vx: v * cos(a),
      vy: v * sin(a),
      life: 0.3 + 0.65 * random(),
      col,
    });
  }
}
function tone(freq, d = 0.16, vol = 0.035, end = freq) {
  if (!ac || !audio) return;
  let o = ac.createOscillator(),
    g = ac.createGain(),
    now = ac.currentTime;
  o.connect(g);
  g.connect(ac.destination);
  o.frequency.setValueAtTime(freq, now);
  o.frequency.exponentialRampToValueAtTime(end, now + d);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.start();
  o.stop(now + d);
}
