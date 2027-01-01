import test from "node:test";
import assert from "node:assert/strict";
import {defaultPilot,resolveInput,approachAxis,inertialVelocity,standardPad,padNeutral,sanitizePilot} from "./flight-control.js";
const basis={forward:[0,0,-1],right:[1,0,0],up:[0,1,0]};
test("digital and analog controls saturate, brake wins, keyboard pitch remains literal",()=>{
 const q=resolveInput({ArrowUp:true,KeyD:true,ShiftLeft:true,Space:true},{x:1,y:-1},{yaw:1,pitch:1},{mode:"assisted",sensitivity:1.6,invertPitch:true});
 assert.equal(q.yaw,1);assert.ok(q.pitch>=-1&&q.pitch<=1);assert.equal(q.brake,true);assert.equal(q.boost,false);
 assert.equal(resolveInput({ArrowUp:true},{},{},{invertPitch:true}).pitch,1);
});
test("steering target is time step independent across input rates",()=>{
 const run=hz=>{let x=0;for(let i=0;i<hz;i++)x=approachAxis(x,1,1/hz);return x;};
 assert.ok(Math.abs(run(30)-run(120))<1e-12);
});
test("inertial mode preserves momentum without thrust or brake, brake response independent of step rate",()=>{
 const n=resolveInput();assert.deepEqual(inertialVelocity([8,0,-50],basis,n,0,1),[8,0,-50]);
 const brake=resolveInput({Space:true,ShiftLeft:true});
 const run=hz=>{let v=[0,0,-100];for(let i=0;i<hz;i++)v=inertialVelocity(v,basis,brake,0,1/hz,true);return v[2];};
 assert.ok(Math.abs(run(30)-run(120))<1e-10);assert.ok(Math.abs(run(60))<1);
});
test("manual vertical and side thrust are independent of heading and a game speed cap is explicit",()=>{
 const n=resolveInput({KeyT:true,KeyE:true});
 const v=inertialVelocity([0,0,0],basis,n,0,1);assert.deepEqual(v,[19,19,0]);
 assert.equal(Math.round(Math.hypot(...inertialVelocity([0,0,-240],basis,n,119,1,true))),240);
});
test("standard gamepad dead zone and safe config defaults",()=>{
 assert.equal(padNeutral(standardPad({mapping:"standard",connected:true,axes:[.04,-.07,0,0],buttons:[]})),true);
 const p=standardPad({mapping:"standard",connected:true,axes:[.9,-.6,0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===0||i===7,value:i===7?1:0}))});
 assert.ok(p.yaw>.7&&p.pitch>.3&&p.cut&&p.boost);
 assert.equal(padNeutral(standardPad({mapping:"unknown"})),true);
 assert.deepEqual(sanitizePilot({}),defaultPilot);
});
