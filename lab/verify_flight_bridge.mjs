// No outbound connection: the helper's offline-test switch rejects all start/probe commands.
import {spawn} from "node:child_process";
import {once} from "node:events";
import assert from "node:assert/strict";
const child=spawn(process.execPath,["bridge.mjs","--offline-test"],{cwd:new URL(".",import.meta.url),stdio:["ignore","pipe","pipe"]});
try{
 let stdout="";const origin=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("Helper startup timeout")),5000);
   child.stdout.on("data",b=>{stdout+=b;const m=stdout.match(/Flight edition: (http:\/\/127\.0\.0\.1:\d+)\/flight\//);if(m){clearTimeout(timer);resolve(m[1]);}});
   child.once("exit",()=>reject(Error("Early helper exit")));
 });
 const flight=await fetch(origin+"/flight/");assert.equal(flight.status,200);
 const html=await flight.text(),token=html.match(/name="flight-pow-key" content="([a-f0-9]{48})"/)?.[1];
 assert.ok(token);assert.match(flight.headers.get("content-security-policy"),/worker-src blob:/);
 const send=(body,h={})=>fetch(origin+"/session",{method:"POST",headers:{"content-type":"application/json","origin":origin,"x-galaxy":token,...h},body:JSON.stringify(body)});
 const id="1".repeat(32);
 assert.equal((await send({op:"poll",id},{"origin":"https://example.com"})).status,403);
 assert.equal((await send({op:"poll",id},{"x-galaxy":"bad"})).status,403);
 assert.equal((await send({op:"bogus",id})).status,400);
 assert.equal((await send({op:"stop",id})).status,200);
 assert.equal((await send({op:"start",id,route:"auto",address:"o1"+"a".repeat(38)})).status,400);
 assert.equal((await send({op:"start",id:"2".repeat(32),route:"auto",address:"o1"+"a".repeat(38)})).status,400);
 assert.equal((await send({op:"probe",id:"3".repeat(32),route:"auto"})).status,400);
 assert.equal((await fetch(origin+"/session",{method:"OPTIONS",headers:{origin:"https://example.com"}})).status,403);
 console.log("Loopback flight helper: CSP/token/origin checks, cancellation and offline start/probe denial passed.");
}finally{child.kill();await once(child,"exit").catch(()=>{});}
