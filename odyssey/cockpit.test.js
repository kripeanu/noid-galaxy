import test from "node:test";
import assert from "node:assert/strict";
import {instrumentState} from "./cockpit.js";
test("cockpit data is actual game state and distinguishes cargo and comet signals",()=>{
 const s={v:{length:()=>82.4},yaw:-Math.PI/2,pitch:.1,bank:-.2,throttle:59.5,fuel:.34,tool:{heat:.79,firing:true},hp:2,hullMax:3,ore:.5,fragments:1,pursuit:true,guide:false,boost:false,age:10,limit:330};
 const v=instrumentState(s,"Emerald Wake",185.9);
 assert.deepEqual([v.speed,v.heading,v.throttle,v.boost,v.heat,v.hull,v.maxHull,v.cargo,v.signals,v.distance,v.seconds],[82,270,50,34,79,2,3,50,1,186,320]);
 assert.equal(v.assist,false);assert.equal(v.cutting,true);assert.equal(v.target,"Emerald Wake");
});
test("invalid or missing input doesn't display NaN or out-of-range meters",()=>{
 const v=instrumentState({tool:{heat:9},fuel:-1,throttle:NaN});
 assert.equal(v.heat,100);assert.equal(v.boost,0);assert.equal(v.throttle,0);assert.equal(v.speed,0);assert.equal(v.distance,0);
});
