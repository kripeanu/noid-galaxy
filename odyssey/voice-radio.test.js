import test from "node:test";
import assert from "node:assert/strict";
import { VoiceRadio, localEnglishVoice, spokenText } from "./voice-radio.js";
import { flightRadio } from "./flight-radio.js";
import fs from "node:fs";
const bank = JSON.parse(fs.readFileSync(new URL("voice-bank.json", import.meta.url),"utf8"));
const local = {lang:"en-GB",localService:true};
const remote = {lang:"en-US",localService:false,default:true};
function rig(voices=[local,remote]) {
  let t=0;
  const played=[], clips=[];
  const synth={getVoices:()=>voices,speak:u=>played.push(u),cancel(){}};
  const player={pause(){},play(){clips.push(this.src);return Promise.resolve();}};
  const radio=new VoiceRadio({synth,Utterance: class {constructor(text){this.text=text;}},player,now:()=>t,bank});
  return {radio,played,clips,player,tick:n=>t+=n};
}
test("voice chooses device English rather than a remote default",()=>{
  assert.equal(localEnglishVoice([remote,local]),local);
  assert.equal(localEnglishVoice([remote,{lang:"ro-RO",localService:true}]),undefined);
  assert.equal(spokenText(flightRadio("dock")),"Dock within 75 metres and below 51 metres per second. Easy does it.");
});
test("user activation, priority, cooldown and mute stop stale transmissions",()=>{
  const {radio,played,tick}=rig();
  assert.equal(radio.say("launch",flightRadio("launch",{destination:"Amethyst"})),false);
  radio.arm();
  assert.equal(radio.say("launch",flightRadio("launch",{destination:"Amethyst"})),true);
  assert.equal(radio.say("orbit",flightRadio("orbit")),false);
  assert.equal(radio.say("collision",flightRadio("collision")),true);
  const hazard=played.at(-1);
  assert.equal(radio.say("reversal",flightRadio("reversal")),true);
  hazard.onend(); // callback from cancelled speech must not clear current transmission
  assert.equal(radio.say("orbit",flightRadio("orbit")),false);
  played.at(-1).onend();
  assert.equal(radio.say("collision",flightRadio("collision")),false);
  tick(15);
  assert.equal(radio.say("collision",flightRadio("collision")),true);
  radio.setEnabled(false);
  assert.equal(radio.active,null);
  assert.equal(radio.say("reversal",flightRadio("reversal")),false);
  radio.setEnabled(true);
  radio.reset();
  assert.equal(radio.say("launch",flightRadio("launch",{destination:"Echo"})),true);
  assert.match(played.at(-1).text,/Echo/);
});
test("missing device voice uses embedded audio, and failed speech falls back",()=>{
  const a=rig([remote]);
  a.radio.arm();
  a.radio.say("launch",flightRadio("launch",{destination:"Caldera"}));
  assert.equal(a.played.length,0);
  assert.match(a.clips[0],/^data:audio\/mpeg;base64,/);
  a.player.onended();
  assert.equal(a.radio.active,null);
  const b=rig();
  b.radio.arm();
  b.radio.say("reversal",flightRadio("reversal"));
  b.played[0].onerror();
  assert.equal(b.clips.length,1);
  b.radio.stop();
  b.played[0].onerror();
  assert.equal(b.clips.length,1);
});
test("all reachable caption variants have offline fallback clips",()=>{
  const cases=["orbit","reversal","returning","resume","collision","dock","repaired","relay","success","lowTime","test"].map(e=>[e,{}]);
  for(const destination of ["Haven","Amethyst","Caldera","Echo"]) cases.push(["launch",{destination}],["reroute",{destination}]);
  for (const touch of [false,true]) cases.push(["pull",{touch}]);
  for (const reason of ["Rock strike","Core impact"])
    for(let hull=0;hull<=4;hull++) cases.push(["hit",{reason,hull}]);
  for (const reason of ["Hull breached","Flight time expired","Lost beyond the horizon"]) cases.push(["failure",{reason}]);
  assert.equal(cases.length,Object.keys(bank).length);
  for (const [event,context] of cases) assert.ok(bank[spokenText(flightRadio(event,context))]?.length>1000,event);
});
