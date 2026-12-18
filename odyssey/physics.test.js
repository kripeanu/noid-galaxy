import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { field, rift, pull, drift, sites } from "./physics.js";
test("Seeds create varied, reproducible belts away from landmarks", () => {
  const belt = field(17);
  assert.deepEqual(belt, field(17));
  assert.notDeepEqual(belt, field(18));
  assert.ok(belt.length > 350 && belt.length < 490);
  for (const a of belt)
    for (const s of sites) assert.ok(a.p.distanceTo(s.p) >= a.r + 156);
});
test("The rift pulls from either side without a singularity at the center", () => {
  for (const x of [-200, 0, 200]) {
    const v = new Vector3();
    pull(rift.clone().add(new Vector3(x, 0, 0)), v, 1);
    assert.ok(Number.isFinite(v.x) && v.x * x <= 0);
    if (x) assert.ok(v.x !== 0);
  }
});
test("Two approaching rocks bounce and conserve momentum", () => {
  const rocks = [-1, 1].map((sign) => ({
    p: new Vector3(0, 0, -800 + sign * 5),
    r: 6,
    v: new Vector3(0, 0, -sign * 7),
  }));
  drift(rocks, 0);
  assert.ok(rocks[0].v.z < 0 && rocks[1].v.z > 0);
  assert.ok(Math.abs(rocks[0].v.z + rocks[1].v.z) < 1e-6);
  assert.ok(rocks[0].p.distanceTo(rocks[1].p) >= 12);
});
