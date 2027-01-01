import {test} from "node:test";
import assert from "node:assert/strict";
import {fields,cut,cutter} from "./prospect.js";
test("Iridium requires pulsing on rich seams, tripping preserves cargo",()=>{
  let t=cutter(), n={progress:0,rich:true};
  t.cargo.push({name:"Titanium",units:1});
  for(let i=0;i<210;i++)cut(t,n,fields[6],.01,false);
  assert.ok(t.trip); assert.equal(n.progress,0); assert.equal(t.cargo.length,1);
  for(let i=0;i<4;i++){
    for(let j=0;j<330;j++)cut(t,null,null,.01,true);
    for(let j=0;j<90&&!n.spent;j++)cut(t,n,fields[6],.01,true);
  }
  assert.deepEqual(t.cargo[1],{name:"Iridium",units:3});
});
