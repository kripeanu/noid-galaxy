import * as T from "three";
import {group, mesh, halo, basic, metal, rng, clamp, V} from "./art.js";
import {launchState,fade} from './expedition.js';
export function bayGear(base){
  const gear=group(base),rnd=rng(33),steel=metal(0x536779),dark=metal(0x101a29),
    edge=metal(0xc3d4db),amber=basic(0xff9746),ice=basic(0x99efff),gold=metal(0xee982e),
    box=new T.BoxGeometry(),doors=[],arms=[],jets=[],beacons=[];
  function panel(o,m,x,y,z,w,h,d){
    const b=mesh(o,box,m,x,y,z);b.scale.set(w,h,d);return b;
  }
  for(const side of [-1,1]){
    const door=group(gear,0,4,-32);doors.push({door,side});
    panel(door,dark,side*11,0,0,22,26,1);
    for(let j=-2;j<=2;j++){
      panel(door,steel,side*11,j*5,1,20,4.8,.8);
      panel(door,dark,side*11,j*5,1.5,16,2,.4);
      panel(door,j===0?ice:amber,side*11,j*5,1.75,12,.14,.12);
    }
    panel(door,gold,side*.5,0,1.3,.9,25,1);
    const arm=group(gear,side*5,-4.5,22);arms.push({arm,side});
    panel(arm,steel,side*1.1,-.85,0,5,1.7,10);
    for(const z of [-3.6,3.6]){
      panel(arm,gold,side*.4,.25,z,1.6,1.75,1.4);
      panel(arm,amber,side*.4,1.15,z,1.4,.08,1.25);
    }
    for(let j=0;j<14;j++){
      const z=40-j*9;
      panel(gear,dark,side*9,-5.95,z,3,.22,8.8);
      panel(gear,steel,side*12,-5.84,z,.24,.1,8.8);
      const flash=panel(gear,ice,side*9,-5.8,z,2,.08,.39);
      beacons.push({flash,j});
      if(j<9){
        panel(gear,steel,side*20,4,z,2,24,1.13);
        panel(gear,dark,side*18,10,z,1.25,12,1.8).rotation.z=-side*.39;
        panel(gear,gold,side*18,10,z+.98,.65,4,.1).rotation.z=-side*.39;
        panel(gear,ice,side*19,2,z,1.3,.26,1.4);
        panel(gear,dark,side*11,15,z,20,1.2,1.4);
      }
    }
    for(let j=0;j<18;j++){
      const puff=halo(gear,0,0,0,3,0xa7ecff,.1);
      jets.push({side,puff,seed:rnd(),z:17+rnd()*10});
    }
  }
  const deck=panel(gear,dark,0,-5.44,20,9,.9,17);
  const amberLight=new T.PointLight(0xff651d,0,29);
  amberLight.position.set(0,6,18);gear.add(amberLight);
  const wash=new T.PointLight(0x5eefff,0,40);
  gear.add(wash);
  return (t)=>{
    gear.visible=t>0;
    if(!gear.visible)return;
    const state=launchState(t);
    for(const {door,side} of doors) door.position.x=side*state.open*24;
    for(const {arm,side} of arms) arm.position.x=side*(5+6*state.release);
    deck.position.y=-5.44-state.release*1.4;
    amberLight.intensity=400*(.5+.5*Math.sin(t*5))*(1-state.open);
    wash.position.set(0,state.y,state.z-137);
    wash.intensity=state.power*1250*(1+.09*Math.sin(t*44));
    for(const {flash,j} of beacons)flash.material=(j+14-Math.floor(t*8)%14)%14<3?ice:dark;
    for(const {side,puff,seed,z} of jets){
      const q=(t*.56+seed)%1;
      puff.position.set(side*(4+q*6),-5+q*5,z+q*4);
      puff.scale.setScalar(3+q*11);
      puff.material.opacity=.41*Math.sin(Math.PI*q)*fade(1,2,t)*(1-fade(4.3,6.5,t));
    }
  };
}

// Mechanical effects, tied to simulation time. One reusable noise buffer and
// continuous motor voices, silenced together on pause, skip and blur.
export function driveSound(ac){
  const master=ac.createGain();
  master.gain.value=0;
  master.connect(ac.destination);
  const noise=ac.createBuffer(1,2*ac.sampleRate,ac.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
  function layer(type,q){
    const gain=ac.createGain();
    gain.gain.value=0;gain.connect(master);
    let source,filter;
    if(type==="noise"){
      source=ac.createBufferSource();source.buffer=noise;source.loop=true;
      filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=q;
      source.connect(filter);filter.connect(gain);
    }else{
      source=ac.createOscillator();source.type=type;source.connect(gain);filter=source;
    }
    source.start();
    return (hz,v)=>{
      filter.frequency.setTargetAtTime(hz,ac.currentTime,.034);
      gain.gain.setTargetAtTime(v,ac.currentTime,.024);
    };
  }
  const rumble=layer('noise',.52),jet=layer('noise',.7),bass=layer('sine'),
    turbine=layer('triangle'),servo=layer('noise',5),hiss=layer('noise',.45);
  return {
    mute(){master.gain.cancelScheduledValues(ac.currentTime);master.gain.value=0;},
    mix(t,boost,scan){
      const s=launchState(t),p=t?s.power:boost;
      master.gain.setTargetAtTime(.6,ac.currentTime,.035);
      const lift=t?Math.sin(s.open*Math.PI):0;
      const impact=[1.12,1.72,5.3,9.15].reduce((n,k)=>n+(t>=k?Math.exp(-10*(t-k)):0),0);
      bass(33+28*p+impact*35,.17*p+.3*impact);
      rumble(60+95*p,.94*p+.82*impact);
      jet(320+470*p,.31*p);
      servo(240+lift*630,.31*lift);
      turbine(scan?760:88+260*p,.047*p+(scan?.036:0));
      hiss(2800,.2*impact+.14*lift+.07*p);
    }
  };
}
