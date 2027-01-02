// One fictional astronomical system, not a claim of a detected exoplanet system.
// Canonical physical values are SI; render/map scales must never change physics.
export const units=Object.freeze({AU:149_597_870_700,G:6.67430e-11,c:299792458,day:86400,year:365.25*86400,solarMass:1.98847e30,solarRadius:695700000,earthMass:5.9722e24,earthRadius:6371000});
const {AU,G,c,day,solarMass,solarRadius,earthMass,earthRadius}=units;
const tau=2*Math.PI,deg=Math.PI/180;
const orbit=(parent,a,e=0,inc=0,node=0,peri=0,mean=0)=>({parent,a,e,i:inc*deg,node:node*deg,peri:peri*deg,M0:mean*deg});
const star={id:"aether",name:"Aether",type:"K dwarf",mass:.78*solarMass,radius:.75*solarRadius,luminosity:.34,temperatureK:5089,rotation:26*day};
const bhMass=8*solarMass;
const ringPlanet={id:"aureon",name:"Aureon",type:"ringed gas giant",mass:240*earthMass,radius:67500000,rotation:10.6*3600,orbit:orbit("aether",3.4*AU,.04,1.1,35,83,20),rings:{inner:1.24*67500000,outer:2.27*67500000,dust:true}};
const innerMoonA=240_000_000;
export const system=Object.freeze({
  id:"aether",name:"Aether System",epoch:"2027-01-01T00:00:00Z",fictional:true,star,
  // Very wide, dormant stellar-mass black hole; no luminous accretion disc assumed.
  // Orbits are hierarchical two-body approximations, not a validated N-body stability proof.
  companion:{id:"nadir",name:"Nadir",type:"dormant black hole",mass:bhMass,radius:2*G*bhMass/(c*c),relativeOrbit:orbit("aether",300*AU,.25,8,11,74,157)},
  planets:[
    {id:"cinder",name:"Cinder",type:"rocky hot world",mass:.62*earthMass,radius:.83*earthRadius,rotation:27*3600,orbit:orbit("aether",.18*AU,.03,.8,19,57,282)},
    {id:"haven",name:"Haven",type:"temperate rocky world",mass:1.14*earthMass,radius:1.06*earthRadius,rotation:25.2*3600,tilt:22*deg,orbit:orbit("aether",.60*AU,.021,0,0,31,65)},
    {id:"tarn",name:"Tarn",type:"cold desert world",mass:.27*earthMass,radius:.67*earthRadius,rotation:31*3600,orbit:orbit("aether",1.12*AU,.065,1.9,48,8,218)},
    ringPlanet,
    {id:"borealis",name:"Borealis",type:"ice giant",mass:15*earthMass,radius:24500000,rotation:16.3*3600,orbit:orbit("aether",8.7*AU,.055,1.7,90,110,312)}
  ],
  moons:[
    {id:"haven-moon",name:"Selene",type:"airless rocky moon",mass:.011*earthMass,radius:1650000,orbit:orbit("haven",340_000_000,.03,3.5,13,27,90)},
    {id:"sear",name:"Sear",type:"tidally heated volcanic moon",mass:7.8e22,radius:1760000,orbit:orbit("aureon",innerMoonA,.012,.2,0,26,15)},
    {id:"nacre",name:"Nacre",type:"icy ocean moon candidate",mass:1.5e20,radius:320000,orbit:orbit("aureon",innerMoonA*2**(2/3),.005,.1,12,33,141),plume:true},
    {id:"umbra",name:"Umbra",type:"outer rocky-ice moon",mass:1.1e22,radius:1120000,orbit:orbit("aureon",innerMoonA*4**(2/3),.009,.4,26,49,270)}
  ],
  ark:{id:"silent-ark",name:"Silent Ark",type:"retired logistics freighter",mass:2.4e9,radius:1200,length:2400,orbit:orbit("haven",48_000_000,.012,22,31,65,150)},
  station:{id:"haven-prime",name:"Haven Prime",type:"orbital station",mass:2e7,radius:165,orbit:orbit("haven",1.06*earthRadius+450_000,0,28,0,0,110)},
  belts:[
    {id:"mineral-belt",name:"Aether mineral belt",inner:1.55*AU,outer:2.25*AU,seed:27841},
    {id:"ice-belt",name:"Outer icy belt",inner:13*AU,outer:18*AU,seed:697331}
  ],
  deposits:[
    {id:"amethyst",name:"Amethyst",type:"rocky asteroid",mass:8e14,radius:4200,orbit:orbit("aether",1.72*AU,.035,2.2,30,107,45)},
    {id:"frostline",name:"Frostline",type:"metal-rich asteroid",mass:2.2e15,radius:5300,orbit:orbit("aether",1.94*AU,.045,1.2,67,13,152)},
    {id:"ember",name:"Ember",type:"rocky asteroid",mass:1.1e15,radius:4550,orbit:orbit("aether",2.12*AU,.025,4.1,19,140,302)}
  ],
  comet:{id:"emerald-wake",name:"Emerald Wake",type:"periodic comet",mass:4e13,radius:2400,orbit:orbit("aether",(14+.42)/2*AU,(14-.42)/(14+.42),32,71,145,4)}
});
const bodies=new Map([star,...system.planets,...system.moons,system.station,system.ark,...system.deposits,system.comet,system.companion].map(x=>[x.id,x]));
export function body(id){return bodies.get(id);}
export function period(a,parentMass,secondaryMass=0){
  if(!(a>0)||!(parentMass>0)||secondaryMass<0)throw RangeError("positive orbit and mass required");
  return tau*Math.sqrt(a**3/(G*(parentMass+secondaryMass)));
}
export function eccentricAnomaly(mean,e){
  if(!Number.isFinite(mean)||!Number.isFinite(e)||e<0||e>=1)throw RangeError("bound elliptical orbit required");
  const m=((mean%tau)+tau)%tau;
  let lo=0,hi=tau;
  // Monotonic Kepler equation, robust even for a highly eccentric comet.
  for(let n=0;n<54;n++){const x=(lo+hi)/2;if(x-e*Math.sin(x)<m)lo=x;else hi=x;}
  return (lo+hi)/2;
}
function rotate([x,y,z],o){
  // Conventional orbital frame, then rotate periapsis, inclination and node.
  const cw=Math.cos(o.peri),sw=Math.sin(o.peri),ci=Math.cos(o.i),si=Math.sin(o.i),cn=Math.cos(o.node),sn=Math.sin(o.node);
  const u=cw*x-sw*y,v=sw*x+cw*y,w=ci*v-si*z,k=si*v+ci*z;
  return [cn*u-sn*w,sn*u+cn*w,k];
}
export function orbitalState(o,parentMass,seconds=0,secondaryMass=0){
  if(!Number.isFinite(seconds))throw RangeError("finite epoch offset required");
  const T=period(o.a,parentMass,secondaryMass),n=tau/T;
  const E=eccentricAnomaly(o.M0+n*seconds,o.e),root=Math.sqrt(1-o.e**2),den=1-o.e*Math.cos(E);
  const position=rotate([o.a*(Math.cos(E)-o.e),o.a*root*Math.sin(E),0],o);
  const velocity=rotate([-o.a*n*Math.sin(E)/den,o.a*n*root*Math.cos(E)/den,0],o);
  return {position,velocity,period:T,distance:o.a*den};
}
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function binaryState(seconds=0){
  const x=orbitalState(system.companion.relativeOrbit,star.mass,seconds,bhMass),sum=star.mass+bhMass;
  return {aether:{position:mul(x.position,-bhMass/sum),velocity:mul(x.velocity,-bhMass/sum)},nadir:{position:mul(x.position,star.mass/sum),velocity:mul(x.velocity,star.mass/sum)},period:x.period};
}
export function absoluteState(id,seconds=0){
  if(id==="aether"||id==="nadir")return binaryState(seconds)[id];
  const b=body(id);if(!b?.orbit)throw RangeError("unknown orbiting body");
  const parent=body(b.orbit.parent),s=orbitalState(b.orbit,parent.mass,seconds,b.mass),p=absoluteState(parent.id,seconds);
  return {position:add(p.position,s.position),velocity:add(p.velocity,s.velocity)};
}
export function relativeState(id,originId,seconds=0){
  const a=absoluteState(id,seconds),b=absoluteState(originId,seconds);
  return {position:sub(a.position,b.position),velocity:sub(a.velocity,b.velocity)};
}
export function angularDiameter(radius,distance){
  if(!(radius>0)||!(distance>=radius))throw RangeError("observer must be outside the body");
  return 2*Math.asin(radius/distance);
}
export function surfaceGravity(b){return G*b.mass/b.radius**2;}
export function fluxEarth(distanceM){if(!(distanceM>0))throw RangeError("positive stellar distance required");return star.luminosity/(distanceM/AU)**2;}
export function tidalRatioAtPlanetOrbit(distanceM){
  const closest=system.companion.relativeOrbit.a*(1-system.companion.relativeOrbit.e);
  return 2*bhMass/star.mass*(distanceM/closest)**3; // small-distance approximation, not stability proof
}
export function localRenderFrame(positionM,originM,metresPerUnit){
  if(!(metresPerUnit>0))throw RangeError("positive unit scale required");
  const [x,y,z]=sub(positionM,originM);
  return [x/metresPerUnit,z/metresPerUnit,-y/metresPerUnit]; // Three.js Y-up
}
