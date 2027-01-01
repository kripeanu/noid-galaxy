import { Vector3 as V } from "three";
import { rng } from "./random.js";
export const origin = new V(0, 0, 145),
  dest = new V(0, 85, -6000),
  rift = new V(242, 42, -3050);
export const sites = [
  { name: "Haven", p: origin, col: "#7fffdd", desc: "Return with a full hold" },
  {
    name: "Amethyst",
    p: dest,
    col: "#dbadff",
    desc: "Amethyst · moderate spin and heat",
  },
  {
    name: "Caldera",
    p: new V(-1160, -88, -2610),
    col: "#ffc66d",
    desc: "Repair two hull points • once",
  },
  {
    name: "Echo",
    p: new V(1310, 260, -3630),
    col: "#84cdff",
    desc: "Recover a flight log • bonus time",
  },
  { name: "Nadir Rift", p: rift, col: "#ff8e70", desc: "Gravitational hazard" },
];
sites.push(
  {name:"Frostline",p:new V(-2980,390,-4330),col:"#70eaff",desc:"Titanium · slow spin, low heat"},
  {name:"Ember",p:new V(2840,-380,-7220),col:"#ffb551",desc:"Iridium · fast spin, pulse the beam"},
);
export const sectors = [
  [0, 0, -1050, 620, 340, 450, 75],
  [-150, 85, -1920, 560, 320, 480, 62],
  [-175, 50, -3040, 625, 430, 620, 65],
  [0, 75, -4430, 890, 410, 640, 85],
  [60, 80, -5330, 700, 360, 335, 52],
  [860, 210, -3360, 675, 510, 630, 53],
  [-1260, -80, -2750, 640, 420, 750, 52],
];
const vec = new V(),
  gravity = new V();
export function field(seed) {
  const rand = rng(seed),
    list = [];
  for (let [x, y, z, w, h, d, n] of sectors) {
    for (let i = 0; i < n; i++) {
      const p = new V(
        x + (rand() - 0.5) * 2 * w,
        y + (rand() - 0.5) * h * 2,
        z + (rand() - 0.5) * d * 2,
      );
      const r = 6 + rand() ** 2 * 42;
      if (sites.some((s) => s.p.distanceTo(p) < r + 156)) continue;
      const drift = new V(
        rand() - 0.5,
        rand() - 0.5,
        rand() - 0.5,
      ).multiplyScalar(13);
      const velocity = new V(3 * Math.sin(z), 1, 3).add(drift);
      if (p.distanceTo(rift) < 900) {
        const offset = p.clone().sub(rift);
        velocity.addScaledVector(
          new V().crossVectors(new V(0.26, 1, 0.1), offset).normalize(),
          Math.sqrt(235000 / offset.length()),
        );
      }
      list.push({
        id: list.length,
        p,
        r,
        v: velocity,
        spin: (rand() - 0.5) * 0.46,
      });
    }
  }
  return list;
}
export function pull(p, v, dt, ratio = 1) {
  const d = gravity.subVectors(rift, p).length();
  v.addScaledVector(
    gravity,
    (dt * ratio * 235000) / (Math.max(135, d) ** 2 * Math.max(d, 1)),
  );
}
const sweep = [];
export function drift(rocks, dt) {
  sweep.length = 0;
  for (const a of rocks) {
    pull(a.p, a.v, dt);
    a.p.addScaledVector(a.v, dt);
    // Keep the ports and the mining approaches clear with a soft exclusion zone.
    for (let s of sites) {
      let radius = ([dest,sites[5].p,sites[6].p].includes(s.p) ? 410 : s.p === rift ? 145 : 132) + a.r;
      if (a.p.distanceToSquared(s.p) > radius * radius) continue;
      vec.subVectors(a.p, s.p).normalize();
      a.p.copy(s.p).addScaledVector(vec, radius);
      if (a.v.dot(vec) < 0) a.v.addScaledVector(vec, -1.75 * a.v.dot(vec));
    }
    sweep.push(a);
  }
  // Sweep along the longest axis and resolve overlapping spheres by mass.
  sweep.sort((a, b) => a.p.z - b.p.z);
  for (let i = 0; i < sweep.length; i++) {
    const a = sweep[i];
    for (let j = i + 1; j < sweep.length; j++) {
      const b = sweep[j];
      if (b.p.z - a.p.z > a.r + 49) break;
      if (
        Math.abs(a.p.x - b.p.x) > a.r + b.r ||
        Math.abs(a.p.y - b.p.y) > a.r + b.r
      )
        continue;
      const dist = vec.subVectors(a.p, b.p).lengthSq(),
        r = a.r + b.r;
      if (dist > r * r || !dist) continue;
      const m = Math.sqrt(dist),
        f = b.r ** 3 / (a.r ** 3 + b.r ** 3);
      vec.divideScalar(m);
      const speed = a.v.dot(vec) - b.v.dot(vec);
      a.p.addScaledVector(vec, (r - m) * f);
      b.p.addScaledVector(vec, (m - r) * (1 - f));
      if (speed < 0) {
        a.v.addScaledVector(vec, -1.72 * f * speed);
        b.v.addScaledVector(vec, 1.72 * (1 - f) * speed);
      }
    }
  }
}
