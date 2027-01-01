import {test} from 'node:test';
import assert from 'node:assert/strict';
import {launchState,duration} from './expedition.js';
test("bay release, clearance, uninterrupted handover",()=>{
  for(let i=0;i<=duration*100;i++){
    const t=i/100,s=launchState(t);
    if(t<5) assert.equal(s.z,165);
    if(s.y>-3.55)assert.equal(s.release,1);
    if(s.z<130)assert.equal(s.open,1);
    if(t>5&&t<duration) assert.ok(Math.abs((launchState(t-.001).z-launchState(t+.001).z)/.002-s.v)<.001);
  }
  const end=launchState(duration);
  assert.equal(end.z,0);assert.equal(end.v,82.5);assert.equal(end.shake,0);
});
