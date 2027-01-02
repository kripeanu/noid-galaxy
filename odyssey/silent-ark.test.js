import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {arkLength,arkEpoch,arkSeparationKm,arkOrigin,sitesArk,arkClearance,resolveArkContact,arkScan} from "./silent-ark.js";
import {body,angularDiameter} from "./aether-system.js";
import {orbitalFrame} from "./haven-orbit.js";
import {atlasFacts,scopeFor} from "./aether-atlas.js";
test("Ark is a canonical 2.4 km high-orbit freighter, not a planet or arbitrary scaled prop",()=>{
 assert.equal(arkLength,2400);assert.equal(body("silent-ark").length,2400);
 assert.equal(scopeFor("silent-ark"),"haven");assert.equal(atlasFacts("silent-ark",0).legacyRoute,11);
 assert.ok(arkSeparationKm()>30000&&arkSeparationKm()<60000);
 const frame=orbitalFrame(0,"silent-ark",arkEpoch);
 assert.ok(frame.distance>47e6&&frame.distance<49e6);
 assert.ok(angularDiameter(body("haven").radius,frame.distance)<.3);
 assert.equal(frame.eclipse,false);
});
test("safe service corridor and physical hull contacts",()=>{
 for(const b of sitesArk)assert.ok(arkClearance(b.p)>150);
 for(let i=0;i<sitesArk.length-1;i++)for(let t=0;t<=1;t+=.05)assert.ok(arkClearance(sitesArk[i].p.clone().lerp(sitesArk[i+1].p,t))>150);
 const p=arkOrigin.clone(),v=new T.Vector3(50,0,0);assert.ok(arkClearance(p)<0);
 assert.equal(resolveArkContact(p,v),true);assert.ok(arkClearance(p)>=0);
 const q=sitesArk[1].p.clone();assert.equal(resolveArkContact(q,v),false);assert.deepEqual(q.toArray(),sitesArk[1].p.toArray());
});
test("three separate slow aligned scans gate archive recovery",()=>{
 const s={lock:0,fragments:0,ore:0,v:{length:()=>47}};
 assert.equal(arkScan(s,3,89,1,true),false);
 s.v.length=()=>10;
 for(const args of [[151,1,true],[20,1,true],[89,.4,true],[89,1,false]])assert.equal(arkScan(s,3,...args),false);
 assert.equal(arkScan(s,2.5,89,1,true),false);assert.equal(arkScan(s,.11,89,1,true),true);
 assert.equal(s.ore,1/3);assert.equal(arkScan(s,2.6,89,1,true),true);
 assert.equal(s.ore,2/3);assert.equal(arkScan(s,2.6,89,1,true),true);assert.equal(s.ore,1);
});
