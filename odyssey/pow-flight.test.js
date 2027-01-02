import test from "node:test";
import assert from "node:assert/strict";
import {createLiveFlight,localToken,validAddress,MAX_HASHES,BATCH} from "./pow-flight.js";
const addr="o1"+"a".repeat(38),id="a".repeat(32),job={id:"01",domain:"b".repeat(64),prefix:"a".repeat(16),expires:Date.now()+600000};
const receipt=(x={})=>({submitted:0,accepted:0,rejected:0,pending:false,done:false,job,...x});
const flush=()=>new Promise(r=>setImmediate(r));
function mock({reply=async()=>receipt(),qualify=async()=>({}),batch=async()=>({count:BATCH,candidate:null}),sleep=async()=>{},time=()=>0}={}){
  let allowed=true,closed=0;const calls=[],work=[];
  const r=createLiveFlight({rpc:async(op,id,fields)=>{calls.push({op,id,fields});return reply(op,fields);},
    worker:()=>({call:async(op,fields)=>{work.push({op,fields});return op==="qualify"?qualify():batch(fields);},close:()=>closed++}),
    canRun:()=>allowed,id:()=>id,now:time,sleep});
  return {r,calls,work,block:()=>allowed=false,closed:()=>closed};
}
test("live token only on exact loopback; wallet format excludes secrets",()=>{
  assert.equal(localToken({protocol:"https:",hostname:"noidgalaxy.app",port:""}, "a".repeat(48)),null);
  assert.equal(localToken({protocol:"http:",hostname:"127.0.0.1.evil",port:"123"}, "a".repeat(48)),null);
  assert.equal(localToken({protocol:"http:",hostname:"127.0.0.1",port:"123"}, "a".repeat(48)),"a".repeat(48));
  assert.equal(validAddress("seed phrase"),false);assert.equal(validAddress(addr),true);
});
test("no worker or network without explicit arm and active extraction; qualification precedes start",async()=>{
  let resolve;const m=mock({qualify:()=>new Promise(r=>resolve=r)});
  assert.equal(m.r.extraction(),false);assert.equal(m.r.arm("secret"),false);assert.equal(m.work.length,0);
  m.r.arm(addr);assert.equal(m.calls.length,0);m.block();assert.equal(m.r.extraction(),false);
  m.r.stop();assert.equal(m.calls.length,0);
  const n=mock({qualify:()=>new Promise(r=>resolve=r)});
  n.r.arm(addr);n.r.extraction();assert.equal(n.work[0].op,"qualify");assert.equal(n.calls.length,0);
  n.r.leaveArc();resolve({});await flush();assert.equal(n.calls.length,0);assert.equal(n.r.snapshot().state,"stopped");
});
test("only a returned pool acknowledgment counts, no auto restart",async()=>{
  const m=mock({reply:async op=>op==="submit"?receipt({submitted:1,accepted:1,done:true}):receipt(),
    batch:async()=>({count:BATCH,candidate:"0".repeat(16)+job.prefix})});
  m.r.arm(addr);m.r.extraction();await flush();
  const s=m.r.snapshot();assert.equal(s.state,"accepted");assert.equal(s.hashes,BATCH);assert.equal(s.candidates,1);
  assert.equal(s.accepted,1);assert.equal(s.submitted,1);
  assert.deepEqual(m.calls.map(x=>x.op),["start","poll","submit","stop"]);
  assert.equal(m.r.extraction(),false);assert.equal(m.closed(),1);
});
test("stop during start discards late responses, sends cancellation, no batches",async()=>{
  let resolve;const m=mock({reply:op=>op==="start"?new Promise(r=>resolve=r):Promise.resolve(receipt())});
  m.r.arm(addr);m.r.extraction();await flush();assert.equal(m.calls[0].op,"start");
  m.r.stop();resolve(receipt());await flush();
  assert.deepEqual(m.calls.map(x=>x.op),["start","stop"]);assert.equal(m.r.snapshot().accepted,0);assert.equal(m.work.length,1);
});
test("hash limit is hard, zero-share session remains valid",async()=>{
  const m=mock();m.r.arm(addr);m.r.extraction();await flush();
  assert.equal(m.r.snapshot().state,"closed");assert.equal(m.r.snapshot().hashes,MAX_HASHES);
  assert.equal(m.r.snapshot().accepted,0);assert.equal(m.work.filter(x=>x.op==="batch").length,MAX_HASHES/BATCH);
  assert.equal(m.calls.at(-1).op,"stop");
});
test("qualification failure never connects; stale unacknowledged submit never counts",async()=>{
  const fail=mock({qualify:async()=>{throw Error("software");}});fail.r.arm(addr);fail.r.extraction();await flush();
  assert.equal(fail.r.snapshot().state,"unavailable");assert.equal(fail.calls.length,0);
  let resolve;const m=mock({reply:op=>op==="submit"?new Promise(r=>resolve=r):Promise.resolve(receipt()),
    batch:async()=>({count:BATCH,candidate:"0".repeat(16)+job.prefix})});
  m.r.arm(addr);m.r.extraction();await flush();m.r.stop();resolve(receipt({submitted:1,accepted:1,done:true}));await flush();
  assert.equal(m.r.snapshot().accepted,0);assert.equal(m.r.snapshot().pending,true);
});
