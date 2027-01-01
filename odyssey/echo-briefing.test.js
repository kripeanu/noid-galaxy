import test from "node:test";
import assert from "node:assert/strict";
import {snapshot,validSnapshot,requestBriefing} from "./echo-briefing.js";
import {handle} from "../echo-api/handler.js";
const data=snapshot({hp:3,ore:.25,limit:330,age:17},"Amethyst","status");
const origin="https://noidgalaxy.app";
const req=(value=data,where=origin)=>new Request(origin+"/api/echo",{method:"POST",headers:{Origin:where,"Content-Type":"application/json"},body:JSON.stringify(value)});
test("no personal input and no network unless opt-in and enabled",async()=>{
  assert.ok(validSnapshot(data));assert.equal(validSnapshot({...data,wallet:"secret"}),false);
  const r=await requestBriefing(data,{fetcher:()=>{throw Error("unexpected call");}});
  assert.equal(r.source,"offline");assert.match(r.text,/Hull: 3/);
});
test("optional AI client handles response and failure safely",async()=>{
  const good=await requestBriefing(data,{enabled:true,fetcher:async (url,opts)=>{
    assert.equal(url,"/api/echo");assert.deepEqual(JSON.parse(opts.body),data);
    return Response.json({text:"Three hull points. Let us keep them."});}});
  assert.equal(good.source,"AI");
  assert.equal((await requestBriefing(data,{enabled:true,fetcher:async()=>new Response("",{status:429})})).source,"offline");
});
test("server refuses disabled, malformed, origin and over-budget before provider",async()=>{
  const deps={source:"test-client",reserve:async()=>{throw Error("unexpected budget");},fetcher:async()=>{throw Error("unexpected provider");}};
  assert.equal((await handle(req(),{},deps)).status,503);
  const env={ECHO_ENABLED:"1",ECHO_MAX_REQUESTS:"10",ECHO_ENABLE_UNTIL:"2099-01-01T00:00:00Z",OPENAI_API_KEY:"test-only"};
  assert.equal((await handle(req({...data,user:"name"}),env,deps)).status,400);
  assert.equal((await handle(req(data,"https://example.com"),env,deps)).status,403);
  assert.equal((await handle(req(),env,{...deps,reserve:async()=>false})).status,429);
  assert.equal((await handle(req(),{...env,ECHO_MAX_REQUESTS:"26"},deps)).status,503);
  assert.equal((await handle(req(),{...env,ECHO_ENABLE_UNTIL:"2000-01-01T00:00:00Z"},deps)).status,503);
  assert.equal((await handle(req(),env,{...deps,source:null})).status,503);
  assert.equal((await handle(req({...data,extra:"x".repeat(1600)}),env,deps)).status,413);
});
test("server reserves once, sends only allowlisted data, no tools, no key leak",async()=>{
  const env={ECHO_ENABLED:"1",ECHO_MAX_REQUESTS:"10",ECHO_ENABLE_UNTIL:"2099-01-01T00:00:00Z",OPENAI_API_KEY:"test-only"};let reserved=0;
  const response=await handle(req(),env,{source:"test-client",reserve:async n=>{reserved++;assert.equal(n,10);return true;},fetcher:async(url,opts)=>{
    assert.equal(reserved,1);assert.equal(url,"https://api.openai.com/v1/responses");
    const body=JSON.parse(opts.body);assert.equal(body.store,false);assert.equal(body.max_output_tokens,96);assert.ok(!body.tools);
    assert.deepEqual(JSON.parse(body.input),data);assert.equal(opts.headers.Authorization,"Bearer test-only");
    return Response.json({output:[{content:[{type:"output_text",text:"Stay clear of debris."}]}]});
  }});
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{text:"Stay clear of debris."});
});
