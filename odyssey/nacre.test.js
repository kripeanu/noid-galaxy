import test from "node:test";
import assert from "node:assert/strict";
import {body,angularDiameter} from "./aether-system.js";
import {nacreFrame,transferAU,sampleStep,sitesNacre,altitude,surfaceClearance,moonCenter} from "./nacre.js";
test("Nacre globe and ringed giant use canonical distances, physically distinct from local metres",()=>{
 const f=nacreFrame(),d=f.center.length(),g=body("aureon");
 assert.ok(d>370e6&&d<400e6);assert.ok(angularDiameter(g.radius,d)>.34&&angularDiameter(g.radius,d)<.37);
 assert.ok(Math.abs(f.ringNormal.length()-1)<1e-9);assert.ok(Math.abs(f.sun.length()-1)<1e-9);
 assert.ok(transferAU()>2&&transferAU()<4);assert.ok(altitude>0);assert.equal(surfaceClearance(sitesNacre[2].p),altitude);assert.ok(surfaceClearance(moonCenter)<0);assert.ok(sitesNacre[1].p.length()<3000);
});
test("sampling requires proximity, facing, low speed and held input; two distinct observations",()=>{
 const s={lock:0,fragments:0,ore:0,v:{length:()=>50}};
 assert.equal(sampleStep(s,3,89,1,true),false);s.v.length=()=>10;
 for(const args of [[150,1,true],[20,1,true],[89,.4,true],[89,1,false]])assert.equal(sampleStep(s,3,...args),false);
 assert.equal(sampleStep(s,2.5,89,1,true),false);assert.equal(sampleStep(s,.11,89,1,true),true);
 assert.equal(s.ore,.5);assert.equal(sampleStep(s,2.6,89,1,true),true);assert.equal(s.ore,1);
});
