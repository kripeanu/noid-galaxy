import test from "node:test";
import assert from "node:assert/strict";
import {orbitalFrame} from "./haven-orbit.js";
import {system,body,units,period} from "./aether-system.js";
test("Haven departure uses genuine physical angular size and orthonormal orbital frame",()=>{
 const f=orbitalFrame(0);
 assert.ok(f.radiusAngle>1.15&&f.radiusAngle<1.3);
 assert.ok(f.starAngularRadius>.004&&f.starAngularRadius<.009);
 for(const v of [f.sun,f.right,f.up,f.forward])assert.ok(Math.abs(v.length()-1)<1e-8);
 assert.ok(Math.abs(f.right.dot(f.up))<1e-8);
 assert.ok(Math.abs(f.right.dot(f.forward))<1e-8);
 assert.ok(Math.abs(f.up.dot(f.forward))<1e-8);
 assert.ok(Math.abs(f.distance-body("haven").radius-450000)<20);
});
test("station orbit changes sun direction and includes day/night eclipse conditions",()=>{
 const T=period(system.station.orbit.a,body("haven").mass);
 const frames=Array.from({length:16},(_,i)=>orbitalFrame(i*T/16));
 assert.ok(frames.some(f=>f.eclipse));assert.ok(frames.some(f=>!f.eclipse));
 assert.ok(frames[0].sun.distanceTo(frames[4].sun)>.5);
});
