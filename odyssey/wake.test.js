import {test} from 'node:test';
import assert from 'node:assert/strict';
import {track,recover} from './expedition.js';
import {Vector3} from 'three';
test('three moving signals require a slow, aligned scan',()=>{
 const s={v:new Vector3(0,0,58),lock:0,fragments:0};
 for(const [speed,dist,angle,hold] of [[80,80,1,true],[12,12,1,true],[22,80,.5,true],[22,90,1,false]]){
   s.v.z=speed;
   assert.equal(recover(s,3,dist,angle,hold),false);
 }
 for(let i=0;i<3;i++){
   assert.ok(track(0,i,new Vector3()).distanceTo(track(10,i,new Vector3()))>100);
   assert.equal(recover(s,2.5,100,1,true),true);
 }
 assert.equal(s.ore,1);
});
