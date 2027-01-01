import { Vector3 as V } from "three";
const clamp=x=>Math.max(0,Math.min(1,x));
export const duration=11;
export function fade(a,b,x){
  const q=clamp((x-a)/(b-a));
  return q*q*(3-2*q);
}
// The ship is at rest on its cradle until the second latch opens. A cubic
// departure covers 165 m in 6 s. Its terminal velocity also seeds flight.
export function launchState(t){
  const u=clamp((t-5)/6);
  const lift=fade(2.05,4.65,t);
  const burn=fade(4.9,8.8,t);
  const power=.04+.24*fade(.2,3.6,t)+.72*burn-.56*fade(9.8,11,t);
  const shock=(at)=>t<at?0:Math.exp(-(t-at)*8);
  return {z:165*(1-u*u*u),v:82.5*u*u,
    y:-3.55*(1-lift)+.13*Math.sin(4*t)*lift*(1-burn),
    open:fade(1.6,5.35,t),release:fade(1.12,2.04,t),lift,power,
    shake:t>=duration?0:.8*shock(1.12)+.7*shock(1.72)+.3*lift*(1-burn)+1.3*shock(5.3)
      +burn*(1-fade(9,11,t))+.45*shock(9.15)*(1-fade(10,11,t))};
}

export const cometId=7;
export const signal={name:"Emerald Wake",p:new V(),col:"#61ffcb",desc:"Comet pursuit · recover three drifting signals"};
export function track(t, index, p){
  // Three detached beacons trace the dust plume. The first is farthest aft.
  const d=[1280,760,315,0][index];
  return p.set( -530+11*t-d, 185+64*Math.sin(.06*t)+.095*d+Math.sin(t*.19+index)*d*.06,
     -2310-6*t+.00037*d*d+.06*d*Math.cos(t*.16+index));
}
export function recover(s,dt,dist,facing,held){
  const inRange=dist<174 && dist>25 && facing>.87 && s.v.length()<52;
  s.scanning=!!(inRange && held);
  if(s.scanning) s.lock+=dt;
  else if(!inRange)s.lock=Math.max(0,s.lock-dt*.36);
  if(s.lock<2.4) return false;
  s.lock=0;
  s.scanning=false;
  s.fragments++;
  s.ore=s.fragments/3;
  return true;
}
