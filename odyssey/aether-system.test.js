import test from "node:test";
import assert from "node:assert/strict";
import {units,system,body,period,eccentricAnomaly,orbitalState,binaryState,relativeState,angularDiameter,surfaceGravity,fluxEarth,tidalRatioAtPlanetOrbit,localRenderFrame} from "./aether-system.js";
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps*Math.max(1,Math.abs(a),Math.abs(b)),`${a} != ${b}`);
const norm=x=>Math.hypot(...x);
test("canonical one-system facts and Kepler period numbers",()=>{
 assert.equal(system.fictional,true);assert.equal(system.planets.length,5);
 near(period(units.AU,units.solarMass)/units.year,1,.001);
 const h=body("haven");near(period(h.orbit.a,system.star.mass)/units.day,192.2,.002);near(fluxEarth(h.orbit.a),.34/.36);
 assert.ok(surfaceGravity(h)>9.5&&surfaceGravity(h)<10.5);
});
test("elliptical comet reaches the defined perihelion and aphelion, faster near star",()=>{
 const o=system.comet.orbit,m=system.star.mass;
 const p=orbitalState({...o,M0:0},m),a=orbitalState({...o,M0:Math.PI},m);
 near(p.distance/units.AU,.42);near(a.distance/units.AU,14);
 assert.ok(norm(p.velocity)>norm(a.velocity)*10);
 for(const M of [0,.0001,1,3,6.28]){const E=eccentricAnomaly(M,o.e);near(E-o.e*Math.sin(E),M);}
});
test("Kepler positions close after one orbit and conserve specific energy",()=>{
 const o=body("tarn").orbit,m=system.star.mass,p=orbitalState(o,m),q=orbitalState(o,m,p.period),r=orbitalState(o,m,p.period/3);
 for(let i=0;i<3;i++)near(p.position[i],q.position[i]);
 const E=x=>norm(x.velocity)**2/2-units.G*m/x.distance;
 near(E(p),E(r));near(E(p),-units.G*m/(2*o.a));
});
test("five planet orbits don't geometrically cross",()=>{
 for(let i=1;i<system.planets.length;i++){
  const a=system.planets[i-1].orbit,b=system.planets[i].orbit;
  assert.ok(a.a*(1+a.e)<b.a*(1-b.e));
 }
});
test("ring moon hierarchy and proposed near 1:2:4 resonance",()=>{
 const a=body("aureon"),s=body("sear"),n=body("nacre"),u=body("umbra");
 assert.ok(a.rings.outer<s.orbit.a*(1-s.orbit.e));
 near(period(n.orbit.a,a.mass)/period(s.orbit.a,a.mass),2);near(period(u.orbit.a,a.mass)/period(s.orbit.a,a.mass),4);
 assert.ok(tidalRatioAtPlanetOrbit(system.belts[1].outer)<.02);
});
test("binary barycenter and black hole size are physical, not uniformly enlarged",()=>{
 const v=binaryState(),ms=system.star.mass,mb=system.companion.mass;
 for(let i=0;i<3;i++)near((v.aether.position[i]*ms+v.nadir.position[i]*mb)/(ms+mb),0,.1);
 assert.ok(system.companion.radius>23000&&system.companion.radius<25000);
 assert.ok(v.period/units.year>1700);
});
test("nested station orbit uses parent frame and actual radius separation",()=>{
 const s=relativeState("haven-prime","haven");
 near(norm(s.position),system.station.orbit.a,1e-7);
 const T=period(system.station.orbit.a,body("haven").mass)/60;assert.ok(T>90&&T<110);
 const apparent=angularDiameter(body("haven").radius,norm(s.position));assert.ok(apparent>2);
 assert.deepEqual(localRenderFrame([1005,2004,3003],[1000,2000,3000],1),[5,3,-4]);
});
