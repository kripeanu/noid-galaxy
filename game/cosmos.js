const belt = Array.from({ length: 172 }, () => [
  random(),
  random(),
  random(),
  random(),
]);
const hues = ["#67ffdb", "#ffab54", "#cb98ff"];
function backdrop() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#050c19";
  c.fillRect(0, 0, W, H);
  const f = max(W / bg.width, H / bg.height) * 1.13;
  if (bg.naturalWidth)
    c.drawImage(
      bg,
      (W - bg.width * f) * 0.5 + W * 0.017 * sin(t * 0.09) - px * 9,
      (H - bg.height * f) * 0.5 + H * 0.02 * cos(t * 0.1) - py * 8,
      bg.width * f,
      bg.height * f,
    );
  c.fillStyle = ["#04102b40", "#30081650", "#11033658"][level];
  c.fillRect(0, 0, W, H);
  for (let [a, b, k, z] of dust.slice(0, 550)) {
    let x = ((a + t * 0.0008 * (z + 1)) % 1) * W - px * z * 14,
      y = b * H - py * z * 12;
    c.globalAlpha = 0.48 + 0.21 * sin(t * 2 + a * 90) + 0.25 * k;
    dot(x, y, z * 1.16, "#c5edff");
    if (k > 0.979) {
      line(x - 3, y, x + 3, y, "#daffff77");
      line(x, y - 4, x, y + 4, "#c2fff788");
    }
  }
  c.globalAlpha = 1;
  c.translate(ox, oy);
  c.scale(S, S);
  glow(1000, 380, 600, hues[level], 0.13);
  glow(650, 500, 410, "#7326d5", 0.16);
  let flying = mode === "flight";
  if (mode !== "map") {
    c.save();
    c.globalAlpha = 0.85;
    if (flying)
      world(
        [485 - px * 9, 667 - py * 6, 135],
        level === 1 ? 2 : level === 2 ? 1 : 0,
        t,
      );
    else if (mode !== "bay")
      world(
        [824 - px * 9, 204 - py * 6, 108],
        level === 0 ? 0 : level === 1 ? 2 : 1,
        t,
      );
    c.restore();
    for (let [a, b, k, z] of belt) {
      let x = ((a * 2240 + 14 * t * (z + 0.2)) % 2240) - 335 - px * 25 * z,
        y =
          sin(x * 0.0033 + 1.3) * 155 +
          x * 0.21 +
          (b - 0.5) * 142 -
          py * 18 * z +
          92;
      if (flying && x > 560 && x < 1270 && y > 158) continue;
      let r = 2 + pow(z, 5) * 32;
      c.save();
      c.translate(x, y);
      c.rotate(t * 0.12 + k * 42);
      c.globalAlpha = (flying ? 0.53 : 0.88) * (0.25 + 0.7 * k);
      c.drawImage(rocks[1 + floor(k * 7)], -r, -r, 2 * r, 2 * r);
      c.restore();
    }
  }
  for (let j = 0; j < 3; j++) {
    let p = ((t * 310 + j * 701) % 2500) - 240,
      y = j * 123 + 70 + p * 0.12;
    line(1510 - p, y, 1570 - p, y - 7, "#a7eeff30", 1.1);
    dot(1510 - p, y, 1.35, "#e4ffff");
  }
}
function well(x, y, r, q) {
  c.save();
  c.translate(x, y);
  c.scale(r / 55, r / 55);
  c.rotate(-0.26);
  glow(0, 0, 174, "#ab4fff", 0.75);
  c.save();
  c.scale(1, 0.31);
  c.rotate(q * 0.29);
  c.drawImage(disc, -187, -187, 374, 374);
  c.restore();
  for (let i = 0; i < 15; i++)
    arc(0, 0, 56 + i, 56 + i, 0, 0, T, "#d097ff26", 2);
  for (let [a, b, k, z] of belt) {
    let f = a * T + q * (0.6 + z),
      r = 57 + 47 * b * b;
    dot(r * cos(f), r * sin(f), k * 1.8, "#e3acffba");
  }
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let [a, b, k, z] of dust.slice(0, 360)) {
    let h = a * T + q * (0.19 + b * 0.32),
      d = 56 + 52 * z * z,
      w = d + 16 * (1 - z);
    c.globalAlpha = k * 0.68;
    line(cos(h) * d, sin(h) * d, cos(h) * w, sin(h) * w, "#9054e3", 0.7);
    arc(0, 0, d, d, 0, h, h + 0.11, "#9765f98a", 1);
  }
  c.restore();
  dot(0, 0, 53, "#02010a");
  arc(0, 0, 54, 54, 0, 0, T, "#ffeaff", 2.4);
  for (let i = 0; i < 24; i++)
    arc(
      0,
      4 + i * 0.4,
      129 + i * 1.2,
      11 + i * 0.4,
      0,
      0,
      PI,
      i < 4 ? "#ffe6ffb9" : "#c285ff57",
      1.3,
    );
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let j = 0; j < 165; j++) {
    let h = q * (0.4 + 0.23 * sin(j * 74)) + 2.4 * j;
    c.globalAlpha = 0.55 + 0.4 * sin(t * 2 + j);
    arc(
      0,
      6,
      124 + (j % 32),
      14 + (j % 10),
      0,
      h,
      h + 0.14,
      j % 4 ? "#c688ff66" : "#fff4ffad",
      0.75,
    );
  }
  glow(-62, 19, 26, "#d8aaff", 0.83);
  glow(63, 19, 28, "#e8adff", 0.8);
  c.restore();
  c.restore();
}
function port(x, y, q, ready) {
  c.save();
  c.translate(x, y);
  c.scale(0.84, 0.84);
  c.save();
  if (vert && mode === "flight") c.rotate(-PI / 2);
  c.scale(0.76, 0.76);
  c.translate(-185, -405);
  core(q);
  c.restore();
  for (let j = 0; j < 2; j++) {
    c.save();
    c.rotate(q * (j ? 0.18 : -0.29));
    for (let k = 0; k < 12; k++) {
      c.rotate(T / 12);
      let r = j ? 83 : 64;
      arc(0, 0, r, r, 0, 0.04, 0.48, "#081b2c", 15);
      arc(0, 0, r, r, 0, 0.06, 0.46, j ? "#506477" : "#6787a2", 10);
      arc(0, 0, r + 3, r + 3, 0, 0.07, 0.45, "#a2c1c8", 1.5);
      arc(0, 0, r - 2, r - 2, 0, 0.11, 0.39, "#14283d", 5);
      arc(0, 0, r - 2, r - 2, 0, 0.11, 0.25, ready ? mint : "#74ceef", 2);
      if (j && k % 3 === 0) {
        c.fillStyle = "#304663";
        c.fillRect(60, -6, 44, 12);
        c.fillStyle = "#acc9d2";
        c.fillRect(72, -4, 28, 5);
        dot(103, 0, 3, ready ? mint : gold);
      }
    }
    c.restore();
  }
  if (ready) {
    glow(0, 0, 130, mint, 0.3 + 0.1 * sin(q * 6));
    arc(0, 0, 110, 110, 0, 0, T, mint, 2);
  }
  c.restore();
}
function cluster(r, q, amount, idx) {
  c.save();
  c.scale(r / 100, r / 100);
  let hue = hues[idx],
    set = [
      ["#0e6b76", "#08bc9b", "#aaffea"],
      ["#9f300f", "#ff9229", "#ffe8a6"],
      ["#4b35b7", "#ab6ffd", "#ebdbff"],
    ][idx];
  glow(0, 0, 157, hue, 0.35);
  let solids = [];
  for (let j = 0; j < 23; j++) {
    let h = j * 2.4,
      lat = Math.asin((2 * (j + 0.5)) / 23 - 1),
      u = cos(lat) * cos(h + q * 0.23),
      v = sin(lat),
      w = cos(lat) * sin(h + q * 0.23);
    let dx = u * 0.93 - v * 0.37,
      dy = u * 0.37 + v * 0.93;
    let length = j % 5 === 0 ? 55 : 18 + sin(j * 145) * 10;
    solids.push({ dx, dy, w, length, j });
  }
  const shards = ({ dx, dy, w, length, j }) => {
    if (j % 4 < floor(amount * 4) && amount > 0) return;
    let u = dx * 68,
      v = dy * 68,
      dir = Math.atan2(dy, dx) + PI / 2,
      foreshorten = hypot(dx, dy);
    c.save();
    c.translate(u, v);
    c.rotate(dir);
    c.scale(length * (1 + 0.15 * w), length * (0.36 + 0.7 * foreshorten));
    glow(0, -0.55, 0.98, hue, 0.44);
    poly(
      [
        [-0.3, -0.64],
        [0, -1],
        [0.23, -0.63],
        [0.17, 0],
        [-0.18, 0.06],
      ],
      set[1],
    );
    poly(
      [
        [-0.3, -0.64],
        [0, -1],
        [-0.03, -0.53],
        [-0.11, 0.03],
      ],
      set[2],
    );
    poly(
      [
        [0.23, -0.63],
        [-0.03, -0.53],
        [-0.11, 0.03],
        [0.17, 0],
      ],
      set[0],
    );
    poly(
      [
        [0.23, -0.63],
        [0, -1],
        [-0.03, -0.53],
      ],
      hue,
    );
    poly(
      [
        [-0.03, -0.53],
        [0.13, -0.17],
        [-0.11, 0.03],
      ],
      set[1],
    );
    line(-0.03, -0.53, 0, -1, "#fff", 0.018);
    c.restore();
  };
  for (let a of solids) if (a.w < 0) shards(a);
  c.save();
  c.rotate(q * 0.081);
  if (idx) c.filter = idx === 1 ? "hue-rotate(235deg)" : "hue-rotate(95deg)";
  if (amount === 1) {
    let shift = clamp((clock - fracture) / 1.4);
    for (let j = 0; j < 9; j++) {
      let a = (j * T) / 9,
        b = ((j + 1) * T) / 9;
      c.save();
      c.translate(cos(a + 0.34) * shift * 28, sin(a + 0.34) * shift * 28);
      c.rotate(shift * 0.11 * sin(j * 28));
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(cos(a) * 170, sin(a) * 170);
      c.lineTo(cos(b) * 170, sin(b) * 170);
      c.clip();
      c.drawImage(rocks[0], -107, -107, 214, 214);
      c.restore();
    }
  } else c.drawImage(rocks[0], -107, -107, 214, 214);
  c.restore();
  for (let a of solids) if (a.w >= 0) shards(a);
  if (amount === 1) glow(0, 0, 85, hue, 0.4 + 0.15 * sin(q * 3));
  c.restore();
}
function city() {
  let hangar = mode === "bay",
    x = hangar ? 963 : 944,
    y = hangar ? 403 : 454;
  if (hangar) {
    c.save();
    c.translate(x, y);
    c.scale(1, 0.48);
    for (let i = 0; i < 4; i++) {
      let a = 190 + i * 44;
      arc(0, 0, a, a, 0, 0, T, "#9bfaff40", 1);
      for (let k = 0; k < 6; k++) {
        let angle = (k * T) / 6 + 0.1 * t * (i % 2 ? -1 : 1);
        arc(0, 0, a, a, 0, angle, angle + 0.48, "#aafaea89", i + 1);
      }
    }
    c.restore();
    glow(x, y, 366, liveries[paint][1], 0.2);
    model(
      x,
      y + sin(t) * 9,
      vert ? 1.99 : 2.43,
      turn + t * 0.21,
      0.67 + 0.24 * sin(t * 0.6),
      -0.13,
      0.13,
      0.5 + 0.5 * sin(t * 2),
      true,
    );
  } else {
    let dx = px * 14,
      dy = py * 11;
    c.save();
    c.translate(1240 - dx, 285 - dy);
    cluster(142, t, 0, level);
    c.restore();
    let fx = x + dx + sin(t * 0.7) * 14,
      fy = y + dy + cos(t * 0.81) * 14;
    c.save();
    c.globalCompositeOperation = "lighter";
    let col = liveries[paint][1];
    for (let i of [-1, 1]) {
      let a = fx - 116 + i * 41,
        b = fy + 94 + i * 39;
      for (let j = 0; j < 68; j++) {
        let h = j / 68;
        line(
          a - 450 * h,
          b + 145 * h + 30 * h * h,
          a - 450 * (h + 0.016),
          b + 145 * (h + 0.016) + 30 * (h + 0.016) ** 2,
          col +
            Math.floor(136 * (1 - h) ** 2)
              .toString(16)
              .padStart(2, "0"),
          3 + 7 * h,
        );
      }
    }
    c.restore();
    model(
      fx,
      fy,
      1.83,
      0.55 + 0.08 * sin(t * 0.67),
      0.64 + 0.16 * sin(t * 0.84),
      -0.17,
      0.71,
      0.5 + 0.5 * sin(t * 1.4),
      true,
    );
  }
}
function chart() {
  let x = 951,
    y = 380;
  glow(x, y, 352, "#499dfa", 0.45);
  for (let i = 0; i < 3; i++) {
    let R = 128 + i * 92;
    arc(x, y, R, R * 0.68, -0.33, 0, T, "#92dbe957", 1.4);
    for (let j = 0; j < 215; j++) {
      let a = j * 1.73 + t * (0.05 + i * 0.017),
        r = R + 4 * cos(j * 99);
      dot(
        x + cos(a) * r * 0.948 + sin(a) * r * 0.221,
        y + sin(a) * r * 0.644 - cos(a) * r * 0.324,
        0.8 + (j % 5) * 0.23,
        "#aeefff89",
      );
    }
  }
  port(x, y, t, false);
  for (let i = 0; i < 3; i++) {
    let [x, y] = nodes[i];
    if (i === 0) {
      c.save();
      c.translate(x, y);
      cluster(59, t, 0, i);
      c.restore();
    }
    if (i === 1) world([x, y, 53], 0, t);
    if (i === 2) well(x, y, 41, t);
    if (level === i) {
      for (let j = 0; j < 3; j++)
        arc(
          x,
          y,
          77,
          77,
          0,
          t * 0.38 + (j * T) / 3,
          t * 0.38 + (j * T) / 3 + 1.65,
          mint,
          2,
        );
    }
  }
}
function warp(f) {
  c.save();
  c.translate(762, 390);
  c.globalCompositeOperation = "lighter";
  for (let [a, b, k, z] of dust.slice(0, 350)) {
    let v = sin(f * PI),
      r = 1600 * ((b + f * 0.89) % 1) ** 2,
      tail = r * (1 + v * k * 1.4);
    c.globalAlpha = v * 0.8;
    line(
      r * cos(a * T),
      r * sin(a * T),
      tail * cos(a * T),
      tail * sin(a * T),
      k > 0.4 ? mint : "#c9eaff",
      0.5 + 2 * z,
    );
  }
  c.globalAlpha = sin(f * PI) ** 5;
  glow(0, 0, 1500, "#aafffe", 1);
  c.restore();
}
