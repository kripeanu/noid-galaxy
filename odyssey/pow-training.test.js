import test from "node:test";
import assert from "node:assert/strict";
import {createReplay} from "./pow-training.js";
function setup(){
  const workers=[];let timeout;
  const replay=createReplay({makeWorker:()=>{
    const w={closed:false,postMessage(message){assert.equal(message,"verify");},terminate(){this.closed=true;}};
    workers.push(w);return w;
  },setTimer:fn=>{timeout=fn;return 1;},clearTimer:()=>{}});
  return {replay,workers,timeout:()=>timeout()};
}
const valid={verified:true,block:"48700",digest:"a".repeat(64)};
test("default no work; explicit arm then one sample starts one bounded verification",()=>{
  const {replay:r,workers:w}=setup();
  assert.equal(r.sample(),false);r.arm();assert.equal(w.length,0);
  assert.equal(r.sample(),true);assert.equal(r.sample(),false);
  w[0].onmessage({data:valid});assert.equal(r.snapshot().state,"verified");assert.ok(w[0].closed);
  assert.equal(r.sample(),false);r.reset();assert.equal(r.snapshot().state,"off");
});
test("stop invalidates late messages and does not auto-restart",()=>{
  const {replay:r,workers:w}=setup();r.arm();r.sample();r.stop();w[0].onmessage({data:valid});
  assert.equal(r.snapshot().state,"stopped");assert.equal(r.snapshot().result,null);assert.ok(w[0].closed);assert.equal(r.sample(),false);
});
test("timeout, malformed result and worker failure never count as verified",()=>{
  const {replay:r,workers:w,timeout}=setup();r.arm();r.sample();timeout();assert.equal(r.snapshot().state,"unavailable");
  r.arm();r.sample();w[1].onmessage({data:{...valid,block:"bad"}});assert.equal(r.snapshot().state,"unavailable");
  r.arm();r.sample();w[2].onerror();assert.equal(r.snapshot().state,"unavailable");
});
