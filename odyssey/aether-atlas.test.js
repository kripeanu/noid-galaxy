import test from "node:test";
import assert from "node:assert/strict";
import {system,units} from "./aether-system.js";
import {atlasScope,atlasPosition,atlasFacts,chartPoint,orbitPolyline,scopeFor,legacyRoutes} from "./aether-atlas.js";
test("atlas uses actual ephemeris and explicitly distinct map scales",()=>{
  assert.notDeepEqual(atlasPosition("haven","system",0),atlasPosition("haven","system",45));
  assert.deepEqual(chartPoint([0,0,0],"system",780,440),[390,228.8]);
  const curve=orbitPolyline("emerald-wake","system");assert.equal(curve.length,121);
  assert.ok(Math.hypot(...curve[0])<Math.hypot(...curve[60]));
  assert.equal(scopeFor("nacre"),"aureon");assert.equal(atlasScope("nacre").origin,"aether");
  assert.equal(atlasScope("aureon").origin,"aureon");
});
test("real physical stats remain independent of schematic marker sizes; only implemented playable targets route",()=>{
  const f=atlasFacts("haven",0);assert.equal(f.diameterKm,2*system.planets[1].radius/1000);
  assert.ok(f.periodDays>191&&f.periodDays<194);assert.equal(f.legacyRoute,null);
  assert.equal(atlasFacts("amethyst",0).legacyRoute,legacyRoutes.amethyst);
  assert.equal(atlasFacts("nadir",0).gravity,null);
  assert.equal(atlasFacts("nacre",0).parent,"Aureon");
  assert.equal(atlasFacts("nacre",0).legacyRoute,8);
  assert.ok(atlasFacts("haven-prime",0).localDistanceKm>7000);
});
