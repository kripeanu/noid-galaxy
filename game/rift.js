// Optional Event Horizon art study. The game still simulates motion on one plane.
const rift = (() => {
  const violet = "#b18bff",
    ice = "#7cffe5";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let follow = !reduced.matches,
    cx,
    cy,
    magnification,
    discMap;
  const switchView = document.createElement("button");
  switchView.id = "riftView";
  switchView.onclick = toggle;
  document.body.insertBefore(switchView, $("pausePanel"));
  document.title = "NOID Gravity · Rift preview";
  const css = document.createElement("style");
  css.textContent = `
    #riftView{position:absolute;bottom:3%;right:3%;font-size:13px;gap:9px;
      border-radius:24px;padding:10px 15px;color:#defcfb;background:#061325de;
      border:1px solid #a99fed55}
    #riftView:hover{border-color:var(--a)}
    #riftView kbd{font-size:12px;color:var(--a)}
    @media(max-width:920px), (orientation:portrait){#riftView{display:none}}
    @media(orientation:landscape){body.riftDeck #mist{background:linear-gradient(90deg,#020615e8,transparent 65%),linear-gradient(0deg,#010617bd,transparent 28%,transparent 83%,#010617b0)}}
  `;
  document.head.append(css);
  function sync() {
    document.body.classList.toggle(
      "riftDeck",
      level === 2 && (mode === "home" || mode === "end"),
    );
    switchView.hidden = mode !== "flight" || level !== 2 || paused;
    switchView.innerHTML =
      "<kbd>C</kbd>" + (follow ? "Camera · Follow" : "Camera · Wide");
    switchView.setAttribute("aria-pressed", String(follow));
  }
  function toggle() {
    follow = !follow;
    sync();
  }
  function reset() {
    cx = 720;
    cy = 405;
    magnification = 1;
  }
  reset();

  // Luminous filaments in the disk and its two arched images. Bake the
  // turbulence once per page, then animate the orbiting material separately.
  function bakeDisk() {
    const img = document.createElement("canvas");
    img.width = 1536;
    img.height = 640;
    const g = img.getContext("2d"),
      data = g.createImageData(img.width, img.height);
    for (let j = 0, i = 0; j < img.height; j++) {
      const y = (j - 320) / 208;
      for (let h = 0; h < img.width; h++, i += 4) {
        const x = (h - 768) / 208,
          d = Math.sqrt(x * x + y * y),
          ax = abs(x);
        const perturb =
          noise(x * 6 + 40, y * 49) * 0.009 + noise(x * 29, y * 82) * 0.003;
        const stripe = abs(y - 0.06 * (1 - clamp(ax / 2)) + perturb);
        const width = 0.045 + 0.045 * ax;
        const r = d + perturb,
          offset = r - 1;
        const knots =
          noise(x * 8 + 20, stripe * 85) * 0.45 +
          noise(x * 24, stripe * 195) * 0.26 +
          0.48;
        const eddy = (u, v) =>
          0.26 +
          noise(u * 3, v * 92) * 0.35 +
          noise(u * 13, v * 215) * 0.6 +
          0.23 * sin(v * 502 + u * 3);
        const fade = clamp((3.58 - ax) / 2.15);
        const disk =
          (0.27 + 1.12 * eddy(x, stripe)) *
          fade *
          knots *
          (2.6 * Math.exp(-stripe * 87) +
            1.14 * Math.exp((-stripe / width) * 1.8) +
            0.31 * Math.exp((-stripe / width) * 0.54));
        const rim =
          offset < -0.015
            ? 0
            : Math.exp(-abs(offset) * 116) * 2.1 +
              Math.exp(-abs(offset) * 11) *
                (0.76 + eddy(x, offset)) *
                (y < 0 ? 1 : 0.4);
        const glowFalloff = offset >= 0 ? 0.22 * Math.exp(-offset * 3.5) : 0;
        const intensity =
          (disk + rim + glowFalloff) * (0.76 + 0.53 * clamp(0.6 - x * 0.53));
        const hot = clamp(0.5 + x * 0.57 + 0.18 * sin(8 * x + stripe * 17));
        const alpha = clamp(intensity * 2.15);
        if (alpha < 0.005) continue;
        const a = intensity / alpha;
        data.data[i] = 255 * (a * (0.63 + 0.48 * hot) + 0.12 * a * a);
        data.data[i + 1] = 255 * (a * (0.29 + 0.2 * hot) + 0.22 * a * a);
        data.data[i + 2] = 255 * a * (1.37 - 0.93 * hot + 0.12 * a);
        data.data[i + 3] = 255 * alpha;
      }
    }
    g.putImageData(data, 0, 0);
    return img;
  }
  function lens(x, y, r, q) {
    if (!discMap) discMap = bakeDisk();
    c.save();
    c.translate(x, y);
    c.rotate(-0.27 + 0.018 * sin(q * 0.65));
    c.scale(r / 100, r / 100);
    glow(-60, 0, 365, "#8e52ff", 0.6);
    glow(108, 5, 221, "#ff784e", 0.41);
    c.save();
    c.scale(1, 0.27);
    glow(0, 0, 430, "#ba7cff", 0.57);
    c.restore();
    // Brief tidal pulse on the return leg. Its light cannot damage the hull.
    if (mode === "flight" && ore === 1 && !reduced.matches) {
      const f = clamp((q - fracture) / 3.8);
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = sin(f * PI);
      glow(0, 0, 462, "#a358ff", 0.65);
      for (let i = 0; i < 72; i++) {
        const [a, b, k] = dust[i],
          d = 104 + (1 - ((f * 1.7 + k) % 1)) ** 2 * 370;
        const h = T * a + 3.4 * f;
        const r = d * (1 + 0.11 * b);
        line(
          d * cos(h),
          d * sin(h),
          r * cos(h + 0.04),
          r * sin(h + 0.04),
          i % 3 ? "#fcbe7399" : "#c7a4ffd9",
          1.6,
        );
      }
      c.restore();
    }
    // Project the inclined particle disk in back-to-front order.
    for (let layer of [-1, 1]) {
      if (layer === 1) {
        dot(0, 0, 101, "#02010a");
        c.drawImage(discMap, -369.23, -153.85, 738.46, 307.7);
      }
      c.save();
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 440; i++) {
        const [a, b, k, z] = dust[i],
          R = 101 + 235 * b * b;
        const phase = a * T + q * 1.51 * (110 / R) ** 1.5,
          u = cos(phase),
          v = sin(phase);
        if (v * layer < 0) continue;
        const X = u * R,
          Y = v * (12 + b * 19) + (k - 0.5) * (10 + 40 * b);
        const shade = X < 0 ? "#b697fc" : "#ffb790";
        c.globalAlpha = (0.15 + 0.59 * z) * (1 - 0.6 * b);
        line(
          X,
          Y,
          X - v * (1 + z * 12),
          Y + u * z * 1.5,
          shade,
          0.55 + 1.15 * z,
        );
      }
      c.restore();
    }
    c.save();
    c.globalCompositeOperation = "lighter";
    // Ionized wisps fall in, accelerate and vanish at the photon ring.
    for (let i = 0; i < 96; i++) {
      const [a, b, k, z] = dust[i],
        f = (b + q * (0.115 + 0.1 * z)) % 1;
      const r = 104 + 153 * (1 - f) ** 2,
        h = a * T + 3.74 * f * f;
      c.globalAlpha = 0.68 * sin(f * PI);
      arc(
        0,
        0,
        r,
        r,
        0,
        h,
        h + 0.02 + 0.13 * f,
        k > 0.55 ? "#bc8fff" : "#ffa966",
        0.36 + 0.52 * z,
      );
      dot(r * cos(h), r * sin(h), 0.43 + 0.76 * z, "#fbdeff");
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 45; i++) {
      const a = i * 17 + q * (0.28 + 0.06 * (i % 7));
      arc(
        0,
        0,
        101 + i * 0.67,
        101 + i * 0.67,
        0,
        a,
        a + 0.23,
        i % 3 ? "#aa96ff48" : "#fed9ff6b",
        0.7,
      );
    }
    for (let dir of [-1, 1]) {
      const X = dir * (104 + 6 * sin(q * 2 + dir));
      glow(X, 0, 43, dir < 0 ? "#9bbeff" : "#ffad53", 0.85);
      glow(X, 0, 16, "#ffebdb", 0.94);
    }
    c.restore();
    c.restore();
  }

  // The same orbital coordinates feed the physics and the visible hazard markers.
  function fragments(q) {
    return [0, PI].map((phase, i) => {
      const a = q * 0.78 + phase + 1.95;
      return [
        513 + 149 * cos(a) + 34 * sin(a),
        407 - 43 * cos(a) + 106 * sin(a),
        i ? 16 : 19,
      ];
    });
  }
  function debris(x, y, r, q) {
    const id = (r % 7) + 1;
    glow(x, y, r * 2.9, "#ff772d", 0.77);
    c.save();
    c.translate(x, y);
    c.rotate(q * 0.67 + id);
    c.drawImage(rocks[id], -r * 1.28, -r * 1.28, r * 2.56, r * 2.56);
    for (let j = 0; j < 3; j++) {
      let a = (j * T) / 3;
      arc(0, 0, r + 5, r + 5, 0, a, a + 1.49, "#ffad58", 2.6);
      dot((r + 5) * cos(a), (r + 5) * sin(a), 1.6, "#fff6ce");
    }
    c.restore();
  }

  function space() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "#05081c";
    c.fillRect(0, 0, W, H);
    const f = max(W / bg.width, H / bg.height) * 1.18,
      mx = (cx - 720) * 0.086,
      my = (cy - 405) * 0.096;
    if (bg.naturalWidth)
      c.drawImage(
        bg,
        (W - bg.width * f) / 2 + sin(t * 0.08) * W * 0.01 - mx * S,
        (H - bg.height * f) / 2 - my * S,
        bg.width * f,
        bg.height * f,
      );
    c.fillStyle = "#0e063b58";
    c.fillRect(0, 0, W, H);
    for (const [a, b, k, z] of dust) {
      const x = ((a + 2 + t * 0.0013 * (z + 1) - (mx * z) / W) % 1) * W,
        y = ((b + 2 - (my * z) / H) % 1) * H;
      c.globalAlpha = clamp(0.48 + 0.24 * sin(t * 2 + a * 90) + 0.29 * k);
      dot(x, y, 1.1 * z, "#def2ff");
      if (k > 0.99) {
        line(x - 4, y, x + 4, y, "#deeeff9c");
        line(x, y - 5, x, y + 5, "#deeeffc2");
      }
    }
    c.globalAlpha = 1;
    c.translate(ox, oy);
    c.scale(S, S);
  }

  // Broken crystal spires. Rotate the mesh in two axes before projecting
  // its faces, so that the bright facets change as each shard tumbles.
  function shard(time, radius) {
    const a = time * 0.72,
      b = time * 0.47;
    const project = (x, y, z) => {
      const u = x * cos(a) - z * sin(a),
        v = z * cos(a) + x * sin(a);
      const depth = v * cos(b) - y * sin(b);
      return [u * radius, (y * cos(b) + v * sin(b)) * radius, depth];
    };
    const tip = project(0.08, -1.18, 0.03),
      base = project(-0.16, 0.85, 0.07);
    const ring = Array.from({ length: 5 }, (_, i) =>
      project(
        0.38 * cos((i * T) / 5),
        0.13 + 0.16 * sin(4 * i),
        0.42 * sin((i * T) / 5),
      ),
    );
    const faces = [];
    for (let i = 0; i < 5; i++) {
      let left = ring[i],
        right = ring[(i + 1) % 5];
      faces.push([left, right, tip], [right, left, base]);
    }
    const depth = (f) => f[0][2] + f[1][2] + f[2][2];
    faces.sort((p, q) => depth(p) - depth(q));
    const ramp = ["#110c27", "#2b165e", "#54359d", "#a462ff", "#ecd0ff"];
    for (const face of faces) {
      const [p, q] = face;
      const brightness = clamp(
        0.17 + depth(face) * 0.4 + ((p[0] - q[0]) * 0.7) / radius,
      );
      poly(face, ramp[round(brightness * 4)]);
    }
  }
  // The debris outside the flight plane moves in parallax and cannot collide.
  function field(front = false) {
    const deckMode = mode !== "flight";
    c.save();
    for (let i = 0; i < belt.length; i++) {
      const [a, b, k, z] = belt[i];
      const depth = front ? 1.6 + z : 0.24 + 0.6 * z;
      if (front && i % 6 !== 0) continue;
      let u =
        ((a * 2700 + 3000 + t * (7 + depth * 16) - (cx - 720) * depth) % 2700) -
        605;
      let v = front
        ? (i % 4 === 0 ? 36 : 776) + (b - 0.5) * 125 - (cy - 405) * 0.42
        : (deckMode ? 315 : 334) +
          0.00048 * (u - 995) ** 2 -
          u * 0.21 +
          (b - 0.5) * (145 + 132 * k) -
          (cy - 405) * depth;
      const radius = front ? 8 + 84 * k ** 4 : 2 + 28 * k ** 4 * depth;
      let opacity = front ? 0.78 : 0.22 + 0.46 * z;
      if (front && !deckMode) {
        v = clamp(v, -60, 880);
        const sx = (ship.x - cx) * magnification + 720,
          sy = (ship.y - cy) * magnification + 405;
        opacity *= clamp((hypot(sx - u, sy - v) - radius - 65) / 80);
      }
      c.save();
      c.globalAlpha = opacity;
      c.translate(u, v);
      c.rotate(t * 0.09 + 14 * k);
      if (front && i % 18 === 0) {
        glow(0, 0, radius * 1.6, violet, 0.22);
        shard(0.88 * t + i, radius * 1.3);
      } else
        c.drawImage(
          rocks[1 + (i % 7)],
          -radius,
          -radius,
          radius * 2,
          radius * 2,
        );
      c.restore();
    }
    c.restore();
  }
  function deck() {
    cx = 720 + px * 21;
    cy = 405 + py * 11;
    space();
    const y = vert ? 339 : 309,
      x = vert ? 1040 : 1080;
    world([vert ? 686 : 729, vert ? 305 : 208, vert ? 78 : 77], 1, t);
    field();
    lens(x - px * 14, y - py * 14, vert ? 129 : 166, t);
    const sx = vert ? 944 : 979,
      sy = (vert ? 490 : 526) + sin(t * 1.3) * 12;
    const shade = liveries[paint][1];
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 100; i++) {
      const [a, b, k] = dust[i],
        d = (a + t * 0.39) % 1,
        u = sx - 122 - d * 655,
        v = sy + 73 + d * 300 + (b - 0.5) * (146 + 80 * d);
      c.globalAlpha = 0.67 * (1 - d);
      line(u, v, u + 44 * k, v - 20 * k, shade, 1.25);
    }
    c.restore();
    model(
      sx,
      sy,
      vert ? 1.82 : 2.05,
      0.42 + 0.12 * sin(t * 0.58) + 0.1 * px,
      0.55 + 0.12 * sin(t * 0.72),
      -0.15,
      0.89,
      0.42 + 0.31 * sin(t),
      true,
    );
    field(true);
  }
  function scene(dt) {
    const moving = follow;
    const k = 1 - Math.exp(-dt * 4.7);
    const z = moving
      ? 1.38 + 0.23 * arms + 0.1 * clamp(1 - hypot(ship.vx, ship.vy) / 290)
      : 1;
    magnification += (z - magnification) * k;
    const halfX = 720 / magnification,
      halfY = 405 / magnification;
    const aimX = ship.x * 0.78 + 720 * 0.22 + ship.vx * 0.16;
    const aimY = ship.y * 0.79 + 405 * 0.21 + ship.vy * 0.12;
    cx += (clamp(aimX, halfX, 1440 - halfX) - cx) * k;
    cy += (clamp(aimY, halfY, 810 - halfY) - cy) * k;
    space();
    const dx = cx - 720,
      dy = cy - 405;
    c.save();
    c.globalAlpha = 0.89;
    const x = 384 - dx * 0.33,
      y = 1004 - dy * 0.32;
    glow(x, y, 588, "#5253ae", 0.69);
    world([x, y, 407], 1, t);
    c.globalCompositeOperation = "lighter";
    for (let k = 0; k < 13; k++) {
      c.globalAlpha = 0.9 * (1 - k / 13) ** 3;
      arc(x, y, 407 + k, 407 + k, 0, PI, T, "#9387ff85", 2);
    }
    c.globalAlpha = 0.89;
    glow(x + 210, y - 349, 135, "#cc89ff", 0.61);
    glow(x + 210, y - 349, 27, "#ffceee", 0.92);
    c.restore();
    field();
  }
  function camera() {
    c.translate(720, 405);
    c.scale(magnification, magnification);
    c.translate(-cx, -cy);
    for (let i = 0; i < 135; i++) {
      let a = (i * T) / 135 + clock * 0.24;
      dot(
        513 + 149 * cos(a) + 34 * sin(a),
        407 - 43 * cos(a) + 106 * sin(a),
        i % 6 ? 0.92 : 1.4,
        "#ffbe8a75",
      );
    }
  }
  function unproject(point) {
    return {
      x: cx + (point.x - 720) / magnification,
      y: cy + (point.y - 405) / magnification,
    };
  }
  function foreground() {
    field(true);
    let o = orbit(clock);
    const x = ((ore === 1 ? 185 : o.gx) - cx) * magnification + 720;
    const y = ((ore === 1 ? 405 : o.gy) - cy) * magnification + 405;
    if (x < 20 || x > 1420) {
      const left = x < 20,
        X = left ? 44 : 1396,
        Y = clamp(y, 146, 637);
      c.save();
      c.translate(X, Y);
      c.scale(left ? 1 : -1, 1);
      glow(0, 0, 49, ice, 0.53);
      poly(
        [
          [-12, 0],
          [8, -10],
          [3, 0],
          [8, 10],
        ],
        ice,
      );
      c.restore();
      textAt(ore === 1 ? "HAVEN" : "ARC", X, Y + 28, ice, 13);
    }
  }
  function wake(s) {
    if (!s.thrust) return;
    const color = liveries[paint][1];
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 1; i < trail.length; i++) {
      let a = trail[i - 1],
        b = trail[i];
      c.globalAlpha = (i / trail.length) * 0.19 * s.thrust;
      line(a.x, a.y, b.x, b.y, color, (12 * i) / trail.length);
    }
    c.globalAlpha = 1;
    glow(s.x, s.y, 52, color, 0.26 * s.thrust);
    c.restore();
  }
  return {
    scene,
    deck,
    fragments,
    camera,
    unproject,
    foreground,
    reset,
    sync,
    toggle,
    lens,
    debris,
    wake,
  };
})();
