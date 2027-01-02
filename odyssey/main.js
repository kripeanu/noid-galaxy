import {createLiveFlight,createCompute,localToken,localRpc,validAddress,liveLabels} from "./pow-flight.js";
import flightWorkerSource from "virtual:pow-flight-worker";
import {createReplay,labels as replayLabels} from "./pow-training.js";
import replayWorkerSource from "virtual:pow-replay-worker";
import {arkId,arkThermalId,arkRecorderId,arkRelayId,sitesArk,arkEpoch,arkSeparationKm,arkScan,arkClearance,resolveArkContact,buildArk,arkRecords} from "./silent-ark.js";
import {nacreId,sampleId,relayId,sitesNacre,nacreSky,nacrePlume,sampleStep,transferAU,surfaceClearance,moonCenter} from "./nacre.js";
import {mountAetherAtlas} from "./aether-atlas.js";
import {readPilot,savePilot,sanitizePilot,resolveInput,approachAxis,inertialVelocity,standardPad,padNeutral,neutralPad} from "./flight-control.js";
import {havenSky} from "./haven-orbit.js";
import {launchState,fade,duration,cometId,track,signal,recover} from "./expedition.js";
import {bayGear,driveSound} from "./ignition.js";
import {createComet,aurora} from "./wake.js";
import {havenPrime} from "./haven-prime.js";
import {createCockpit} from "./cockpit.js";
import * as T from "three";
import {
  V,
  mesh,
  group,
  basic,
  metal,
  rng,
  clamp,
  tau,
  pi,
  halo,
  hoop,
  vesper,
  space,
  singularity,
  deposit,
  haven,
  rocks,
  plumes,
  dustCloud,
} from "./art.js";
import { colors } from "./ship.js";
import { cutter, fields, cut } from "./prospect.js";
import { flightRadio } from "./flight-radio.js";
import { snapshot, requestBriefing, recordEvent } from "./echo-briefing.js";
import { VoiceRadio } from "./voice-radio.js";
import voiceBank from "./voice-bank.json";
import {LocalCompanionVoice} from "./echo-local-voice.js";
import {liveAvailable,readCompanionConsent,writeCompanionConsent} from "./echo-consent.js";
import {
  origin,
  rift,
  sites,
  field,
  pull,
  drift,
  sectors,
} from "./physics.js";
const $ = (id) => document.getElementById(id);
const icons = {
  ship: "M12 2 3 21 12 17 21 21Z M12 9v5",
  map: "M3 5 9 2l6 3 6-3v17l-6 3-6-3-6 3Z M9 2v17m6-14v17",
  bay: "m2 10 10-7 10 7v11h-4V11H6v10H2Z M9 21v-5h6v5",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9c0-4 6-4 6 0 0 3-3 2-3 5m0 3v.1",
  mute: "M3 9h4l5-5v16l-5-5H3Z M16 10l5 5m0-5-5 5",
  sound: "M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8M19 5q6 7 0 14",
  voice: "M3 12h2m2-5v10m3-13v16m4-12v8m3-6v4m3-2h1",
  full: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  pause: "M8 5v14M16 5v14",
  arrow: "M3 12h17m-6-6 6 6-6 6",
  shield: "M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z M8 12l3 3 5-6",
  close: "M5 5l14 14M19 5 5 19",
  diamond: "M3 8 7 3h10l4 5-9 13ZM3 8h18m-13 0 4 13 4-13-4-5Z",
};
const svg = (name) =>
  '<svg viewBox="0 0 24 24"><path d="' + icons[name] + '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((a) => a.insertAdjacentHTML("afterbegin", svg(a.dataset.icon)));
const renderer = new T.WebGLRenderer({
  canvas: $("view"),
  antialias: true,
  powerPreference: "high-performance",
  alpha: false,
});
renderer.setClearColor(0x04081c);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(48, 1, 0.25, 25000),
  canvas = $("overlay"),
  c = canvas.getContext("2d");
const sky = space(scene),
  deck = group(scene),
  world = group(scene),
  pod = group(scene);
const arkSectorOrigin=new V(0,0,0);
const orbitView=havenSky(scene),nacreView=nacreSky(scene),plumeView=nacrePlume(world),arkView=buildArk(world);
const hole = singularity(deck, 42),
  flow = dustCloud(deck, 3000, 155);
flow.rotation.set(0.15, 0, 0.24, "ZXY");
flow.position.copy(hole.position);
const giant = singularity(world, 133);
giant.position.copy(rift);
const streams = dustCloud(world, 5700, 745);
streams.position.copy(rift);
streams.rotation.set(0.14, 0, 0.26, "ZXY");
scene.add(camera);
const cockpit=createCockpit(camera);
const dock = havenPrime(world),
  relay = haven(world, 38, 0xffaa58),
  echo = haven(world, 36, 0x54aaff);
dock.base.position.copy(origin);
const gear=bayGear(dock.base), comet=createComet(world), ribbons=aurora(world);
track(0,0,signal.p);
const chartSites=[...sites,signal,...sitesNacre,...sitesArk];
relay.base.position.copy(sites[2].p);
echo.base.position.copy(sites[3].p);
const deposits = {};
for(const id of [1,5,6]){
  const f=fields[id], rock=deposit(world,82);
  rock.position.copy(sites[id].p);
  const tips=rock.children.filter(x=>x.isGroup);
  tips.forEach((tip,i)=>{
    for(const part of tip.children){
      part.material=part.material.clone();
      part.material.color.set(f.color);
      if(part.material.emissive) part.material.emissive.set(f.color).multiplyScalar(part===tip.children[1]?.72:.23);
    }
  });
  for(const child of rock.children) if(child.isLight || child.isSprite) child.color?.set(f.color) || child.material.color.set(f.color);
  deposits[id]={rock,tips};
  if(id!==1){
    const rand=rng(155+id), xyz=[];
    for(let j=0;j<3900;j++){
      const a=rand()*tau, d=470+rand()**2*540;
      xyz.push(d*Math.cos(a), (rand()-.5)*75,d*Math.sin(a));
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
    const ring=new T.Points(geometry,new T.PointsMaterial({color:f.color,size:2.2,opacity:.66,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    world.add(ring);
    ring.position.copy(rock.position);
    ring.rotation.set(.4,0,id===5?.48:-.55,"ZXY");
    deposits[id].ring=ring;
  }
}
const ice = plumes(world),
  belt = rocks(world, 490),
  debris = rocks(deck, 160),
  decor = [],
  rand = rng(108);
for (let i = 0; i < 135; i++) {
  let x = rand() * 490 - 244,
    y = -86 + x * 0.21 + rand() * 65,
    z = -(42 + rand() * 210);
  if (i % 3 === 0) y += 152;
  decor.push({
    id: i,
    p: new V(x, y, z),
    r: 1 + rand() ** 3 * 6.2,
    spin: rand() * 0.21,
  });
}
const shards = deposit(deck, 15);
shards.position.set(85, -43, -95);
const ships = colors.map((_, i) => vesper(pod, i));
const glint = new T.PointLight(0x47ffeb, 44, 19, 2);
glint.position.set(0, 1.7, 5);
pod.add(glint);
const keys = {},
  joystick = { x: 0, y: 0, down: false };
let pilotPrefs;
try{pilotPrefs=readPilot(localStorage);}catch{pilotPrefs=sanitizePilot();}
let padInput=neutralPad(),padArmed=false,previousPad=neutralPad();
function samplePad(){
  let g;try{g=Array.from(navigator.getGamepads?.()||[]).find(x=>x?.connected&&x.mapping==="standard");}catch{}
  const p=standardPad(g);
  if(!g||!S||modal||launchTime){padArmed=false;padInput=previousPad=neutralPad();return;}
  if(!padArmed){if(!padNeutral(p)){padInput=neutralPad();return;}padArmed=true;}
  padInput=p;
  if(p.pause&&!previousPad.pause){pause();padInput=neutralPad();}
  else if(p.align&&!previousPad.align)aim();
  else if(p.camera&&!previousPad.camera)changeCamera();
  previousPad=p;
}
let width,
  height,
  portrait,
  scale,
  mode = "deck",
  modal = "",
  paint = 0,
  hard = false,
  turn = 0,
  pointerX = 0,
  pointerY = 0,
  time = 0,
  audio = true,
  drive,
  ac,
  engine,
  S,
  navId = 1,
  best = {}, stores = {}, research = [];
const localCompanion=new LocalCompanionVoice();
const echoVoice = new VoiceRadio({
  dynamic:localCompanion,
  synth: globalThis.speechSynthesis,
  Utterance: globalThis.SpeechSynthesisUtterance,
  player: $("echoAudio"),
  bank: voiceBank,
});
function voiceUI() {
  const b = $("voice");
  b.setAttribute("aria-pressed", String(echoVoice.enabled));
  b.title = echoVoice.enabled ? "ECHO voice on · click to mute" : "ECHO voice off · click to enable";
}
try {
  const state = JSON.parse(localStorage.getItem("noid-odyssey-1"));
  if (state) {
    paint = colors[state.paint] ? state.paint : 0;
    best = state.best || {}; stores = state.stores || {}; research=Array.isArray(state.research)?state.research.slice(-20):[];
    hard = state.hard === true;
    echoVoice.setEnabled(state.echoVoice !== false);
  }
} catch {}
function save() {
  try {
    localStorage.setItem(
      "noid-odyssey-1",
      JSON.stringify({ paint, best, stores, research, hard, echoVoice: echoVoice.enabled }),
    );
  } catch {}
}
function resize() {
  width = innerWidth;
  height = innerHeight;
  portrait = width <= height;
  scale = Math.min(
    1.6,
    devicePixelRatio,
    Math.sqrt(2800000 / (width * height)),
  );
  renderer.setPixelRatio(scale);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  canvas.width = width * scale;
  canvas.height = height * scale;
  c.setTransform(scale, 0, 0, scale, 0, 0);
}
window.addEventListener("resize", resize);
resize();
const paints = ["Aurora", "Helios", "Ion", "Orchid", "Nova"];
function repaint() {
  ships.forEach((s, i) => {
    s.visible = paint === i;
    $("paint").children[i].classList.toggle("active", i === paint);
  });
  $("finish").textContent = paints[paint];
  glint.color.set(colors[paint]);
  save();
}
paints.forEach((name, i) => {
  const b = document.createElement("button");
  b.style.setProperty("--col", colors[i]);
  b.title = name;
  b.setAttribute("aria-label", name);
  b.onclick = () => {
    paint = i;
    repaint();
    chime(460 + i * 80);
  };
  $("paint").append(b);
});
repaint();
const lateral = new V(),
  up = new V(),
  dir = new V(),
  tmp = new V(),
  vec = new V(),
  euler = new T.Euler(0, 0, 0, "YXZ");
function menuView(dt) {
  const bay = mode === "bay",
    a = camera.aspect,
    small = portrait;
  const f = small ? 53 : 46;
  camera.fov = f;
  camera.updateProjectionMatrix();
  camera.position.set(0, 6.4, 17);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const along = (x, y, d) =>
    new V(
      x * Math.tan((f * pi) / 360) * a * d,
      y * Math.tan((f * pi) / 360) * d,
      -d,
    ).applyMatrix4(camera.matrixWorld);
  const zoom = small ? clamp(a * 1.24, 0.42, 0.8) : clamp(a * 0.53, 0.58, 1.08);
  pod.position.copy(
    along(
      small ? 0 : 0.391,
      (small ? 0.17 : bay ? 0.01 : -0.105) + 0.016 * Math.sin(time * 0.91),
      18,
    ),
  );
  pod.scale.setScalar(zoom * (bay ? 1.13 : 1));
  pod.rotation.set(
    0.16 + 0.08 * Math.sin(time * 0.7),
    bay
      ? -1 + time * 0.27 + turn
      : -0.91 + 0.1 * Math.sin(time * 0.5) + pointerX * 0.09,
    -0.11 + 0.085 * Math.sin(time * 0.54),
    "YXZ",
  );
  hole.position.copy(along(small ? 0.21 : 0.497, small ? 0.4 : 0.315, 314));
  flow.position.copy(hole.position);
  hole.scale.setScalar(small ? zoom * 0.79 : clamp(a * 0.62, 0.68, 1.15));
  flow.scale.copy(hole.scale);
  hole.userData.tick(camera, time);
  flow.rotation.y = time * 0.046;
  flow.visible = hole.visible = !bay;
  shards.position.copy(along(0.98, -0.6, 130));
  shards.rotation.y = time * 0.13;
  shards.visible = !small && !bay;
  for (let d of decor) {
    d.p.x += dt * ((d.id % 4) + 0.64) * 0.79;
    if (d.p.x > 250) d.p.x = -250;
  }
  debris(decor, camera, time);
  ships[paint].userData.fire(time, bay ? 0.06 : 0.62);
}
let pov=0, launchTime=0, stationTime=0;
const views=["Chase","Cockpit","Side"];
function changeCamera(){
  if(!S || modal||S.transfer)return;
  if(launchTime)clearBay();
  pov=(pov+1)%views.length;
  note("Camera · "+(S.ark&&S.remote&&pov===2?"Ark survey":views[pov])+"   /   C",1.5);
}
function clearBay(){
  if(!S||!launchTime)return;
  S.v.z=-launchState(duration).v;
  launchTime=0;
  S.p.set(0,0,0);
  clearInput();
  $("skip").hidden=true;
  $("hud").hidden=false;
  $("launchEcho").hidden=true;
  if(S.science){beginTransfer("outbound");return;}
  if(S.pursuit)radio("chase",{},4);
  else radio("launch",{destination:sites[S.target].name},4);
}
$("skip").onclick=clearBay;
$("pov").onclick=changeCamera;
function scienceCaption(event,seconds=5){
  const caption=flightRadio(event);note(caption,seconds);
  if(!document.hidden)echoVoice.say(event,caption);
}
function remoteEvent(nacre,ark){return S.ark?ark:nacre;}
function remoteTarget(s){return (s.ark?arkId:nacreId)+s.fragments;}
function remoteCount(s){return s.ark?3:2;}
function beginTransfer(direction){
  S.transfer={direction,remaining:4.5};
  S.v.set(0,0,0);clearInput();$("hud").hidden=true;
  $("launchEcho").textContent=flightRadio(direction==="outbound"?remoteEvent("nacreDeparture","arkDeparture"):remoteEvent("nacreReturn","arkReturn"));$("launchEcho").hidden=false;
  scienceCaption(direction==="outbound"?remoteEvent("nacreDeparture","arkDeparture"):remoteEvent("nacreReturn","arkReturn"));
}
function transferStep(dt){
  const t=S.transfer;t.remaining-=dt;
  if(t.remaining>0)return;
  S.transfer=null;S.remote=t.direction==="outbound";S.p.set(0,0,S.remote?0:-720);
  S.v.set(0,0,S.remote?-24:0);S.yaw=S.remote?0:Math.PI;S.pitch=0;S.roll=S.bank=0;
  if(S.remote&&S.ark){
    S.p.set(-1250,160,360);
    const to=sitesArk[0].p.clone().sub(S.p);S.yaw=Math.atan2(to.x,-to.z);S.pitch=Math.atan2(to.y,Math.hypot(to.x,to.z));
    S.v.copy(to.normalize()).multiplyScalar(24);
  }
  S.target=S.remote?(S.ark?arkId:nacreId):0;S.throttle=pilotPrefs.mode==="inertial"?0:84;S.guide=pilotPrefs.mode!=="inertial";
  clearInput();$("hud").hidden=false;$("launchEcho").hidden=true;
  scienceCaption(S.remote?remoteEvent("nacreArrival","arkArrival"):"nacreDock");
}
function establish(){
  const a=stationTime*.12;
  const distance=portrait?335:344+Math.cos(a)*46;
  camera.position.set(Math.sin(a)*135,128+28*Math.cos(a),145-distance);
  camera.fov=portrait?65:49;
  camera.lookAt(portrait?0:distance*camera.aspect*.163,portrait?-73:8,145);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  pod.position.set(0,0,165);
  pod.rotation.set(0,0,0);
  pod.scale.setScalar(1);
  dust.visible=streaks.visible=false;
}
function takeOff(){
  const t=launchTime, state=launchState(t), {y,z,power,shake}=state;
  pod.position.set(0,y,z);
  pod.rotation.set(-.026*state.lift*(1-fade(4,6,t)),0,.009*Math.sin(4*t)*state.lift*(1-state.power));
  pod.scale.setScalar(1);
  ships[paint].userData.fire(time,power);
  const chase=fade(.45,5.65,t), angle=(1-chase)*2.16;
  const radius=(portrait?29:22)+5*fade(5,8.7,t)*(1-fade(9,11,t));
  const lift=fade(0,4,t), forward=fade(4.2,10.9,t);
  camera.position.set(16*Math.sin(angle),
    y+3.2+lift*(radius*.31-3.2),
    z+Math.cos(angle)*radius);
  camera.lookAt(0,y+2*forward,z-forward*56);
  camera.fov=(portrait?68:57)-8*(1-chase)+7*fade(5.6,9,t)*(1-fade(9,11,t));
  const impulse=pilotPrefs.reducedMotion?0:shake;
  camera.rotateX(.0038*impulse*(Math.sin(53*t)+.48*Math.sin(87*t)));
  camera.rotateY(.0026*impulse*Math.sin(71*t+.7));
  camera.rotateZ(.004*impulse*Math.sin(37*t));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  dust.visible=streaks.visible=false;
  belt(S.rocks,camera,0);
  ice(S.rocks,camera,0);
  giant.userData.tick(camera,0);
  const bars=height*.07*(1-fade(8.9,10.9,t));
  c.fillStyle="#02040a";
  c.fillRect(0,0,width,bars);c.fillRect(0,height-bars,width,bars);
  const phase=t<1.12?"Reactor online":t<2.05?"Releasing clamps":t<4.65?"Vertical lift":t<4.9?"Hover stable":t<6?"Launch clearance":t<9.1?"Main drive":"Leaving Haven";
  c.save();
  c.globalAlpha=1-fade(9.9,10.9,t);
  const x=width*.5,Y=height*(portrait?.8:.855);
  label("H A V E N   /   B A Y   0 1",x,Y-25,mint,11);
  label(phase+"   ·   "+Math.round(state.v)+" m/s",x,Y,"white",17);
  for(let i=0;i<30;i++)line(x-89+i*6,Y+17,x-85+i*6,Y+17,i<30*power?mint:"#53617c",3);
  c.restore();
}
function render(dt) {
  c.clearRect(0, 0, width, height);
  const menu = mode === "deck" || mode === "bay";
  stationTime+=dt;
  dock.tick(stationTime);
  gear(launchTime);
  comet(S?.science?null:S);
  if(S && audio && drive && !document.hidden) drive.mix(launchTime,S.boost?1:.23+S.v.length()*.002,S.scanning);

  deck.visible = mode==="bay";
  world.visible = !deck.visible;
  // Keep the astronomical home view free of the legacy training hazard.
  const remote=S?.science&&S.remote&&!S.transfer;
  const legacy=mode==="flight"&&!S?.science;
  dock.base.visible=!remote&&!S?.transfer;
  giant.visible=streams.visible=legacy;
  for(const {rock,ring} of Object.values(deposits)){rock.visible=legacy;if(ring)ring.visible=legacy;}
  relay.base.visible=echo.base.visible=legacy;
  plumeView(S?.age||0,!!remote&&!S?.ark,S?.fragments||0);
  arkView(S?.age||0,!!remote&&!!S?.ark,S?.fragments||0);
  cockpit.visible=false;
  document.body.classList.toggle("cockpit-view",mode==="flight"&&!launchTime&&pov===1);
  pod.visible=true;
  if (mode==="deck") establish();
  else if (menu) menuView(dt);
  else if(launchTime) takeOff();
  else renderFlight(dt);
  ribbons(S && !launchTime && stores.Emerald && S.v.length()>44 ? S : null,pod);
  const orbit=remote&&S.ark?orbitView.tick(camera,S.age,arkSectorOrigin,true,"silent-ark",arkEpoch):orbitView.tick(camera,stationTime,origin,!remote);
  const distant=nacreView.tick(camera,S?.age||0,!!remote&&!S?.ark);
  sky(camera,time,distant||orbit);
  if(S?.transfer){
    c.fillStyle="#040b18ef";c.fillRect(0,0,width,height);
    const x=width/2,y=height*.44;
    label("AETHER  /  TRANSFER",x,y-50,mint,14);
    const destination=S.ark?"SILENT ARK":"NACRE";
    label(S.transfer.direction==="outbound"?"HAVEN  →  "+destination:destination+"  →  HAVEN",x,y,"white",portrait?19:28);
    label((S.ark?Math.round(arkSeparationKm()).toLocaleString("en-GB")+" km":transferAU().toFixed(2)+" AU")+" separation · compressed journey",x,y+32,"#b6c9de",portrait?11:15);
    const progress=clamp(1-S.transfer.remaining/4.5),span=Math.min(width*.29,220),ey=y+120;
    c.save();c.strokeStyle="#52718d";c.lineWidth=1.5;
    c.beginPath();c.moveTo(x-span,ey);c.quadraticCurveTo(x,ey-96,x+span,ey);c.stroke();
    circle(x-span,ey,9,"#70b3e8");circle(x+span,ey,11,"#c7ad8f");
    const a=S.transfer.direction==="outbound"?progress:1-progress;
    const sx=x-span+2*span*a,sy=ey-192*a*(1-a);
    circle(sx,sy,13,"#81ffce28");circle(sx,sy,4,mint);
    label("HAVEN",x-span,ey+28,"#a8c6e0",11);label(destination,x+span,ey+28,"#d4c5b1",11);
    label(Math.round(progress*100)+"% · schematic route",x,ey+55,"#91a9c3",11);c.restore();
  }
  renderer.render(scene, camera);
}
function frame(ts) {
  const dt = Math.min(0.08, (ts - (frame.last ?? ts)) / 1000);
  frame.last = ts;
  samplePad();
  if (!modal) {
    time += dt;
    if(S && mode==="flight"){
      if(launchTime){
        launchTime+=dt;
        if(launchTime>=duration)clearBay();
      }else if(S.transfer)transferStep(dt);else update(dt);
    }
    render(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setTimeout(() => {
  $("curtain").style.opacity = "0";
}, 480);

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

let cue = "",
  until = 0,
  lastPilot = 0;
function note(msg, d = 2.6) {
  cue = msg;
  until = time + d;
}
function aiChannelAvailable() {
  return liveAvailable({protocol:location.protocol,hostname:location.hostname,meta:document.querySelector('meta[name="echo-api"]')?.content,until:document.querySelector('meta[name="echo-until"]')?.content});
}
let autoCompanion=false;
try{autoCompanion=readCompanionConsent(localStorage);}catch{}
let autoCount=0,lastAuto=-Infinity,reactionBusy=false,buddyAttempted=false;
function updateCompanionDeck(){
  $("companionSetup").hidden=mode!=="deck"||!aiChannelAvailable();
  $("companionOptIn").checked=autoCompanion;
  $("companionState").textContent=autoCompanion?"Live mode selected · automatic on launch":"Local companion already on · no setup needed";
}
function setAutoCompanion(enabled){
  autoCompanion=enabled;
  try{writeCompanionConsent(localStorage,enabled);}catch{}
  if(!enabled){localCompanion.close();buddyAttempted=false;}
  updateCompanionDeck();
}
function prepareCompanionVoice(){
  if(!autoCompanion||!aiChannelAvailable()||buddyAttempted||localCompanion.ready)return;
  buddyAttempted=true;
  localCompanion.prepare().catch(()=>{}); // never delays launch; bundled Buddy remains active
}
$("companionOptIn").onchange=()=>{setAutoCompanion($("companionOptIn").checked);};

const reactionEvents=new Set(["sample","signal","repaired","relay"]);
function radio(event, context, duration = 3.5) {
  const caption = flightRadio(event, context);
  recordEvent(S,event);
  note(caption, duration);
  if (document.hidden || modal) return;
  // Only quiet, noncritical discoveries qualify. Never replace a hazard warning.
  if(autoCompanion && aiChannelAvailable() && S && reactionEvents.has(event) &&
     !reactionBusy && autoCount<2 && time-lastAuto>=60) {
    const ship=S, marker=ship.echoHistory.at(-1);
    reactionBusy=true;autoCount++;lastAuto=time;
    requestBriefing(snapshot(ship,chartSites[ship.target].name,"reaction"),{enabled:true}).then(result=>{
      if(!autoCompanion||S!==ship||modal||document.hidden||ship.echoHistory.at(-1)!==marker||ship.warning)return;
      if(result.source==="AI"){note(result.text,6);echoVoice.say("ai",result.text);}
      else{note(caption,duration);echoVoice.say(event,caption);}
    }).finally(()=>{reactionBusy=false;});
  }else echoVoice.say(event, caption);
}
function hazardRadio(event, context) {
  const caption = flightRadio(event, context);
  if (!document.hidden && !modal) echoVoice.say(event, caption);
  return caption;
}
function chime(f, d = 0.19, g = 0.056, end = f * 1.3) {
  if (!audio || !ac) return;
  const o = ac.createOscillator(),
    amp = ac.createGain(),
    n = ac.currentTime;
  o.type = "sine";
  o.frequency.setValueAtTime(f, n);
  o.frequency.exponentialRampToValueAtTime(end, n + d);
  amp.gain.setValueAtTime(g, n);
  amp.gain.exponentialRampToValueAtTime(0.0001, n + d);
  o.connect(amp);
  amp.connect(ac.destination);
  o.start();
  o.stop(n + d + 0.015);
}
function sound() {
  if (modal || document.hidden) echoVoice.stop();
  if (audio && ac && !modal && !document.hidden) {
    $("score").volume = 0.18;
    $("score")
      .play()
      .catch(() => {});
  } else $("score").pause();
  drive?.mute();
  if (engine) engine.gain.value = 0;
}
function clearInput() {
  if(S){S.aimPoint=null; S.laserPointer=null;}
  for (const k in keys) delete keys[k];
  joystick.down = false;
  joystick.x = joystick.y = 0;
  padInput=previousPad=neutralPad();padArmed=false;
  document
    .querySelectorAll("#touch button")
    .forEach((b) => b.classList.remove("down"));
}
function setUI() {
  const flying = mode === "flight",
    bay = mode === "bay";
  document.body.classList.toggle("flying", flying);
  for (const id of ["nav", "brief", "signature", "legend"])
    $(id).hidden = flying;
  document.querySelector("footer").hidden = flying;
  $("skip").hidden=!launchTime;
  $("pov").hidden=!flying;
  $("pause").hidden = $("hud").hidden = !flying;
  $("deck").classList.toggle("active", !bay);
  $("bay").classList.toggle("active", bay);
  $("sim").textContent=flightToken?"Local flight · live PoW opt-in only":"Flight simulation · No real mining";
  $("expert").setAttribute("aria-pressed", String(hard));
  $("expert").textContent = hard ? "Expert on" : "Expert mode";
  $("distance").hidden = bay;
  $("contract").hidden=bay;
  $("atlasLink").hidden=bay;
  $("academyLink").hidden=bay;
  $("contract").textContent=stores.Emerald?"✓  Emerald Wake   /   Fly again  ↗":"New mission   /   Emerald Wake  ↗";
  $("sound").innerHTML=svg(audio?"sound":"mute");
  $("paint").hidden = !bay;
  $("expert").hidden = bay;
  $("title").innerHTML = bay
    ? "Vesper <br><em>MK II</em>"
    : "Haven <br><em>Prime</em>";
  $("story").textContent = bay
    ? "Haven stores · "+inventory()
    : "Haven Prime · 450 km above Haven. Choose a local expedition or visit Nacre and Silent Ark in the atlas, then return to the station.";
  $("launch").innerHTML =
    (bay ? "Flight deck" : "Launch flight") + " " + svg("arrow");
  $("eyebrow").textContent = bay
    ? "Hangar   /   Interceptor"
    : "Aether   /   Orbital station";
  $("sig").textContent = bay ? "Hull finish" : "Vesper  /  MK II";
  $("align").textContent = "Align";
  const coarse = matchMedia("(pointer:coarse)").matches;
  $("turbo").textContent = "Boost";
  $("brake").textContent = "Brake";
  $("mapKey").hidden = false;
  $("scan").hidden=true;
  updateCompanionDeck();
  if (coarse) $("legend").hidden = true;
}
let replayNext=false,liveNext="",flightArc=false,preflight=null,qualified=false;
const flightToken=flightWorkerSource&&localToken(location,document.querySelector('meta[name="flight-pow-key"]')?.content);
const liveFlight=createLiveFlight({rpc:flightToken?localRpc(flightToken):async()=>{throw Error("Disabled");},worker:()=>createCompute(flightWorkerSource),
  canRun:()=>!!flightToken&&flightArc&&!!S&&!launchTime&&!modal&&!document.hidden&&mode==="flight",
  onChange:syncLive});
function syncLive(value=liveFlight.snapshot()){
  const b=$("livePowStatus");
  b.hidden=!S||value.state==="off";b.disabled=!["armed","checking","connecting","working"].includes(value.state);
  b.textContent=liveLabels[value.state]+" · "+value.hashes.toLocaleString()+" hashes · "+value.accepted+" accepted"+(b.disabled?"":" · Stop");
  if(value.state==="accepted"&&S&&!modal)note("Suprnova acknowledged one share · no payout claim",4);
}
function cancelPreflight(){
  if(preflight){preflight.close();preflight=null;qualified=false;
    if($("gpuCheck")){$("gpuCheck").disabled=false;$("gpuCheckState").textContent="Check cancelled. Retry when ready.";$("liveArm").disabled=true;}
  }
}
function disarmLive(){
  liveNext="";qualified=false;cancelPreflight();
  if($("liveArm")){$("liveArm").disabled=true;$("liveAddress").value="";$("liveConsent").checked=false;$("liveArmState").textContent="LIVE disarmed.";if($("gpuCheckState"))$("gpuCheckState").textContent="Compatibility check required.";}
}

const training=createReplay({makeWorker:()=>{
  const url=URL.createObjectURL(new Blob([replayWorkerSource],{type:"text/javascript"}));
  try{return new Worker(url);}finally{URL.revokeObjectURL(url);}
},onChange:syncReplay});
function syncReplay({state,result}=training.snapshot()){
  const b=$("powStatus");
  b.hidden=!S||state==="off";b.textContent=replayLabels[state]+(state==="armed"||state==="running"?" · Stop":"");
  b.disabled=state!=="armed"&&state!=="running";
  if(state==="verified"&&S&&!modal)note("Historical block 48700 verified · 0 live shares",3);
}
function menu(m = "deck") {
  training.stop();liveFlight.stop();disarmLive();flightArc=false;replayNext=false;
  echoVoice.reset();
  launchTime=0;
  $("launchEcho").hidden=true;
  S = null;
  track(0,0,signal.p);
  navId = 1;
  mode = m;
  modal = "";
  $("modal").hidden = true;
  turn = 0;
  pod.rotation.order = "XYZ";
  clearInput();
  setUI();
  sound();
}
function choose(i) {
  navId = i;
  if (S) {
    S.target = i;
    S.guide = true;
  }
}
function launch() {
  training.reset();liveFlight.reset();flightArc=false;
  if(audio)armAudio();
  prepareCompanionVoice();
  if(navId===cometId)track(0,0,signal.p);
  echoVoice.reset();
  echoVoice.arm();
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  S = {
    seed,
    rocks: navId===nacreId||navId===arkId?[]:field(seed),
    science:navId===nacreId||navId===arkId,ark:navId===arkId,remote:false,transfer:null,
    pursuit:navId===cometId,fragments:0,lock:0,scanning:false,
    p: new V(0, 0, 0),
    v: new V(0, 0, -24),
    yaw: 0,
    pitch: 0,
    bank: 0,
    throttle: pilotPrefs.mode==="inertial"?0:84,
    yawInput:0,pitchInput:0,
    fuel: 1,
    hp: hard ? 3 : 5,
    hullMax:hard?3:5,echoHistory:[],
    inv: 0,
    age: 0,
    limit: hard ? 230 : 330,
    ore: 0,
    tool:cutter(), focus:null, samples:[], options:[],
    guide: pilotPrefs.mode!=="inertial",
    target: navId,
    visited: [false, false, false, false],
    near: null,
    hit: 0,
    trail: [],
    burst: [],
    trace: [],
    warning: null,
    alert: 0,
    lowTimeSpoken: false,
    boost: false,
    warp: 0,
    rockTime: 0,

    roll: 0,
  };
  lastPilot = -10;
  mode = "flight";
  closeModal();
  clearInput();
  if(replayNext&&!S.science&&!S.pursuit)training.arm();
  else training.stop();
  if(liveNext&&flightToken&&!S.science&&!S.pursuit)liveFlight.arm(liveNext);
  disarmLive();replayNext=false;
  syncLive();syncReplay();
  setUI();
  chime(120, 0.74, 0.08, 810);
  cue = "";
  until = 0;
  launchTime=.001;
  pov=0;
  $("skip").hidden=false;
  $("hud").hidden=true;
  $("launchEcho").textContent=flightRadio("ignition");
  $("launchEcho").hidden=false;
  radio("ignition",{},5);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)clearBay();
}
function targetSite() {
  return chartSites[S.target];
}
function aim() {
  if (S) {
    if(pilotPrefs.mode==="inertial"){note("Inertial flight · enable assisted profile in Flight settings",2);return;}
    S.guide = !S.guide;
    note(
      S.guide
        ? "Guidance on   ·   " + targetSite().name
        : "Manual heading   ·   Free flight",
      1.6,
    );
  }
}
function burst(p, col, count = 14) {
  for (let i = 0; i < count; i++)
    S.burst.push({
      p: p.clone(),
      v: new V().randomDirection().multiplyScalar(6 + Math.random() * 33),
      ttl: 0.55 + Math.random() * 0.41,
      col,
    });
}
function damage(point, msg) {
  if (S.inv > 0) return;
  S.hp--;
  S.inv = 1.6;
  S.hit = 1;
  burst(point, 0xff9c43);
  chime(135, 0.5, 0.15, 24);
  radio("hit", { reason: msg, hull: S.hp }, 2.6);
  if (S.hp <= 0) finish(false, "Hull breached");
}
function inventory(){
  return Object.values(fields).map(({mineral})=>mineral+" "+(Number(stores[mineral])||0)).join(" · ");
}
function miningStep(s,dt){
  const f=fields[s.target], site=targetSite(), tool=s.tool;
  const distance=s.p.distanceTo(site.p);
  const near=f && distance<=385 && s.ore<1 && dir.dot(tmp.subVectors(site.p,s.p).normalize())>.81;
  flightArc=!!near;
  if(!near){liveFlight.leaveArc();if(training.snapshot().state==="running")training.stop();}
  s.samples=s.samples.filter(a=>s.age-a.at<.68);
  s.focus=null;
  s.options.length=0;
  if(near){
    const {rock,tips}=deposits[s.target];
    rock.rotation.set(0,s.age*f.spin,s.age*.046);
    rock.updateMatrixWorld(true);
    const eye=s.p.clone().sub(site.p).normalize();
    for(let i=0;i<tips.length;i++){
      const id=s.target+"-"+i, tip=tips[i];
      const node=tool.veins[id]??={rich:i%3===1,progress:0};
      if(node.spent)continue;
      const point=new V(0,.94,0).applyMatrix4(tip.matrixWorld);
      const facing=point.clone().sub(site.p).normalize().dot(eye);
      if(facing<.51)continue;
      const q=project(point);
      const delta=s.aimPoint ? Math.hypot(q.x-s.aimPoint.x,q.y-s.aimPoint.y) : 0;
      s.options.push({id,node,point,q,delta,facing});
    }
    const list=s.options;
    if(list.length){
      if(s.aimPoint) {
        list.sort((a,b)=>a.delta-b.delta);
        s.focus=list[0];
      } else {
        const ix=list.findIndex(a=>a.id===s.selected);
        s.focus=ix<0?list.reduce((a,b)=>a.facing>b.facing?a:b):list[(ix+Number(!!s.nextTip))%list.length];
      }
      s.nextTip=false;
      s.selected=s.focus.id;
    }
  }
  const aim=s.focus;
  const held=pov===2 ? false : s.aimPoint ? aim && aim.delta<Math.max(32,height*.05) && !aim.q.behind : (keys.KeyX||padInput.cut);
  if(near&&held&&aim?.node)liveFlight.extraction();
  const result=cut(tool,held && aim?.node,f,dt,hard);
  if(result==="trip"){
    radio("heat",{},3);
    chime(300,.4,.06,60);
  }
  if(result==="break"){
    if(!document.hidden&&!modal)training.sample();
    const item=tool.cargo.at(-1);
    s.samples.push({p:aim.point,at:s.age,color:site.col});
    burst(aim.point,f.color,28);
    chime(460,.33,.05,1180);
    note("+"+item.units+" "+item.name+" · "+tool.cargo.length+"/4 loaded",1.35);
    s.ore=tool.cargo.length/4;
    if(s.ore<1) radio("sample",{count:tool.cargo.length});
    s.focus=null;
    if(s.ore===1){
      flightArc=false;liveFlight.leaveArc();
      s.target=0;
      s.guide=true;
      lastPilot=-10;
      clearInput();
      radio("returning");
    }
  }
}
function step(dt) {
  let s = S;
  s.age += dt;
  s.inv = Math.max(0, s.inv - dt);
  s.hit = Math.max(0, s.hit - dt * 2.7);

  if (s.age > s.limit) return finish(false, "Flight time expired");
  if (!s.lowTimeSpoken && s.limit - s.age <= 30) {
    s.lowTimeSpoken = true;
    radio("lowTime");
  }

  if(s.transfer)return;
  if(s.pursuit && s.fragments<3)track(s.age,s.fragments,signal.p);
  const to = tmp.subVectors(targetSite().p, s.p),
    dist = to.length();
  const yawTarget = Math.atan2(to.x, -to.z),
    pitchTarget = Math.atan2(to.y, Math.hypot(to.x, to.z));
  const input=resolveInput(keys,joystick,padInput,pilotPrefs);
  const inertial=pilotPrefs.mode==="inertial";
  if(inertial)s.guide=false;
  let steer=input.yaw,tilt=input.pitch;
  if(input.steering){
    lastPilot=s.age;
    if(s.guide){s.guide=false;note("Manual heading · press F / Align for guidance",1.6);}
  }
  if(s.guide&&!inertial){
    // Guide damping remains deterministic for the existing training routes.
    steer=clamp(1.47*wrap(yawTarget-s.yaw),-.91,.91);
    tilt=clamp((pitchTarget-s.pitch)*1.92,-.91,.91);
    s.yawInput=steer;s.pitchInput=tilt;
  }else{
    s.yawInput=approachAxis(s.yawInput??0,steer,dt);
    s.pitchInput=approachAxis(s.pitchInput??0,tilt,dt);
    steer=s.yawInput;tilt=s.pitchInput;
  }
  s.yaw+=clamp(steer,-1,1)*dt*1.2;
  s.pitch=clamp(s.pitch+clamp(tilt,-1,1)*dt*.91,-1.24,1.24);
  if(input.roll)s.roll=wrap(s.roll+input.roll*dt*1.15);
  else if(!inertial)s.roll=approachAxis(s.roll,0,dt,3);
  s.bank=wrap(s.bank+wrap(s.roll-steer*.55-s.bank)*(1-Math.exp(-dt*4)));
  dir.set(Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),-Math.cos(s.yaw)*Math.cos(s.pitch));
  lateral.set(Math.cos(s.yaw),0,Math.sin(s.yaw));
  up.crossVectors(lateral,dir);
  if(s.roll){lateral.applyAxisAngle(dir,s.roll);up.applyAxisAngle(dir,s.roll);}
  s.throttle=clamp(s.throttle+dt*64*input.throttle,0,119);
  const brake=input.brake;
  s.boost=input.boost&&s.fuel>.005;
  s.fuel=clamp(s.fuel+dt*(s.boost?-.16:input.boost?0:.064));
  if(inertial){
    const v=inertialVelocity(s.v.toArray(),{forward:dir.toArray(),right:lateral.toArray(),up:up.toArray()},input,s.throttle,dt,s.boost);
    s.v.set(...v);
  }else{
    const safe=s.guide&&dist<460;
    let speed=brake?0:s.boost?191:s.throttle*(s.ore>=1?.94:1);
    if(safe&&!s.boost)
      speed=Math.min(speed,(s.target===cometId||(s.science&&s.remote&&s.fragments<remoteCount(s)))?clamp((dist-89)*.69,0,110):fields[s.target]?clamp((dist-258)*.62,0,116):clamp((dist-40)*.58,22,116));
    vec.copy(dir).multiplyScalar(speed).addScaledVector(lateral,brake?0:55*input.strafe).addScaledVector(up,brake?0:35*input.lift);
    s.v.lerp(vec,1-Math.exp(-dt*(brake?5.5:s.ore===1?1.42:1.92)));
  }
  if(!s.science)pull(s.p, s.v, dt, hard ? 4.35 : 3.55);
  s.p.addScaledVector(s.v, dt);
  if(s.science){
    if(s.remote){
      if(s.ark){
        if(resolveArkContact(s.p,s.v)){damage(s.p,"Ark hull contact");if(modal)return;}
      }else{
        const clearance=surfaceClearance(s.p);
        if(clearance<22){
          vec.subVectors(s.p,moonCenter).normalize();
          s.p.addScaledVector(vec,22-clearance);
          s.v.addScaledVector(vec,Math.max(0,18-s.v.dot(vec)));
          damage(s.p,"Ice surface impact");if(modal)return;
        }
      }
      if(s.fragments<remoteCount(s)){
        const facing=dir.dot(tmp.subVectors(targetSite().p,s.p).normalize());
        const scan=s.ark?arkScan:sampleStep;
        if(scan(s,dt,dist,facing,pov!==2&&(keys.KeyX||padInput.cut))){
          burst(targetSite().p,0xb4efff,35);chime(460,.33,.05,1180);
          s.target=remoteTarget(s);s.guide=pilotPrefs.mode!=="inertial";
          clearInput();scienceCaption(s.ark?["arkRegistry","arkThermal","arkRecorder"][s.fragments-1]:s.fragments===1?"nacreSpectrum":"nacreSample");
        }
      }else if(s.p.distanceTo(s.ark?sitesArk[3].p:sitesNacre[2].p)<75&&s.v.length()<51)beginTransfer("return");
      if(s.p.length()>6500){s.target=remoteTarget(s);s.guide=pilotPrefs.mode!=="inertial";note("Local corridor limit · return to the beacon",2);}
    }else if(s.ore===1&&s.p.distanceTo(origin)<75&&s.v.length()<51)return finish(true,s.ark?"Archive delivered":"Science delivered");
    return;
  }
  if (s.p.distanceTo(rift) < 153)
    return finish(false, "Lost beyond the horizon");
  for(const id of [1,5,6]){
    const center=sites[id].p;
    if(s.p.distanceTo(center)<137){
      vec.subVectors(s.p,center).normalize();
      s.p.copy(center).addScaledVector(vec,138);
      s.v.addScaledVector(vec,Math.max(0,35-s.v.dot(vec)));
      damage(s.p,"Core impact");
      if(modal)return;
    }
  }
  const nucleus = track(s.age,3,tmp);
  if (s.p.distanceTo(nucleus) < 60) {
    vec.subVectors(s.p,nucleus).normalize();
    s.p.copy(nucleus).addScaledVector(vec,61);
    s.v.addScaledVector(vec,Math.max(0,38-s.v.dot(vec)));
    damage(s.p,"Comet impact");
    if(modal)return;
  }
  if(s.pursuit && s.fragments<3){
    const facing=dir.dot(tmp.subVectors(signal.p,s.p).normalize());
    if(recover(s,dt,dist,facing,pov!==2 && (keys.KeyX||padInput.cut))){
      burst(signal.p,0x8affef,48);
      chime(240,.62,.1,1400);
      if(s.fragments===3){
        s.target=0;
        s.guide=true;
        lastPilot=-10;
        radio("signal",{count:s.fragments},5);
      }else{
        radio("signal",{count:s.fragments},4);
      }
    }
  } else if(!s.pursuit) miningStep(s,dt);
  if (s.ore >= 1 && s.p.distanceTo(origin) < 75) {
    if (s.v.length() < 51) return finish(true, "Safe return");
    note("Too fast   ·   Brake to dock", 1);
  }
  for (let i = 2; i <= 3; i++) {
    const site = sites[i];
    if (!s.visited[i] && s.p.distanceTo(site.p) < 98) {
      s.visited[i] = true;
      chime(365, 0.48, 0.08, 1270);
      burst(s.p, 0x5fffb8, 30);
      if (i === 2) {
        s.hp = Math.min(hard ? 3 : 5, s.hp + 2);
        s.fuel = 1;
        radio("repaired");
      } else {
        s.limit += 35;
        radio("relay");
      }
      if (s.target === i) s.target = s.ore === 1 ? 0 : s.pursuit?cometId:1;
    }
  }
  if (s.p.distanceTo(vec.set(0, 0, -3000)) > 6500) {
    s.guide = true;
    s.target = s.ore === 1 ? 0 : s.pursuit?cometId:1;
    note("Sector limit   ·   Turn back", 1);
  }
  let soon = 2.51;
  s.warning = null;
  for (const rock of s.rocks) {
    let radius = rock.r + 4.4;
    const d = vec.subVectors(s.p, rock.p).lengthSq();
    if (d > 450 * 450) continue;
    if (d < radius * radius) {
      vec.normalize();
      s.p.copy(rock.p).addScaledVector(vec, radius + 0.25);
      const speed = tmp.subVectors(s.v, rock.v).dot(vec);
      if (speed < 0) {
        s.v.addScaledVector(vec, -1.38 * speed);
        rock.v.addScaledVector(vec, 0.21 * speed);
      }
      damage(s.p, "Rock strike");
      if (modal) return;
    } else {
      tmp.subVectors(s.v, rock.v);
      const t = -vec.dot(tmp) / Math.max(1, tmp.lengthSq());
      if (
        t > 0 &&
        t < soon &&
        vec.addScaledVector(tmp, t).length() < radius + 8
      ) {
        s.warning = rock;
        soon = t;
      }
    }
  }
  if (s.warning && time > s.alert) {
    s.alert = time + 0.58;
    chime(288, 0.12, 0.037, 230);
  }
}
function update(dt) {
  if (dt <= 0) return;
  for (let n = Math.ceil(dt * 90), i = 0; i < n && !modal && !S.transfer; i++) step(dt / n);
  if (!S || modal) return;
  S.rockTime += dt;
  while (S.rockTime >= 1 / 30) {
    drift(S.rocks, 1 / 30);
    S.rockTime -= 1 / 30;
  }
  for (let v of S.burst) {
    v.p.addScaledVector(v.v, dt);
    v.ttl -= dt;
  }
  S.burst = S.burst.filter((a) => a.ttl > 0);
  if (!S.trace.length || S.p.distanceTo(S.trace.at(-1)) > 65)
    S.trace.push(S.p.clone());
  if (engine && audio) {
    engine.gain.value = S.tool.firing ? 0.034 : 0.01 + (0.025 * S.v.length()) / 148;
    engine.node.frequency.value = S.tool.firing ? 158+S.tool.heat*110 : 47 + S.v.length() * 0.37;
  }
}
const mint = "#84ffde",
  amber = "#ffb663",
  purple = "#d7afff";
const xy = new V();
function project(p) {
  xy.copy(p).project(camera);
  return {
    x: ((xy.x + 1) * width) / 2,
    y: ((1 - xy.y) * height) / 2,
    behind: xy.z > 1 || xy.z < -1,
  };
}
function line(x, y, u, v, col, w = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function circle(x, y, r, col, w = 0, a = 0, b = tau) {
  c.beginPath();
  c.arc(x, y, r, a, b);
  if (w) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  } else {
    c.fillStyle = col;
    c.fill();
  }
}
function label(text, x, y, color = "#fff", size = 13) {
  c.save();
  c.textAlign = "center";
  c.font = "600 " + size + "px Space,sans-serif";
  c.fillStyle = color;
  c.shadowColor = "#000";
  c.shadowBlur = 5;
  c.fillText(text, x, y);
  c.restore();
}
function badge(text, x, y, col) {
  c.font = "600 13px Space,sans-serif";
  let w = c.measureText(text).width + 21,
    h = 25;
  x = clamp(x, w / 2 + 8, width - w / 2 - 8);
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, 6);
  c.fillStyle = "#020b1ddb";
  c.fill();
  c.strokeStyle = col + "80";
  c.lineWidth = 1;
  c.stroke();
  label(text, x, y + 4, col);
}
const fmt = (n) =>
  n >= 1000 ? (n / 1000).toFixed(2) + " km" : Math.round(n) + " m";
const clock = (t) =>
  Math.floor(Math.max(t, 0) / 60) +
  ":" +
  String(Math.floor(Math.max(t, 0) % 60)).padStart(2, "0");
const guideVector = new V();
function marker(site, main) {
  const q = project(site.p),
    d = S.p.distanceTo(site.p),
    col = site.col;
  const v = guideVector.subVectors(site.p, S.p);
  const angle = wrap(Math.atan2(v.x, -v.z) - S.yaw);
  const y0 = 0.21 * height,
    y1 = 0.76 * height;
  if (q.behind || q.x < 55 || q.x > width - 55 || q.y < y0 || q.y > y1) {
    if (!main) return;
    let x = q.behind
      ? angle < 0
        ? 52
        : width - 52
      : clamp(q.x, 52, width - 52);
    let y = q.behind ? 0.44 * height : clamp(q.y, y0, y1);
    c.save();
    c.translate(x, y);
    c.rotate(q.behind ? (angle > 0 ? 0 : pi) : Math.atan2(q.y - y, q.x - x));
    line(-5, -7, 5, 0, col, 2);
    line(-5, 7, 5, 0, col, 2);
    c.restore();
    badge(site.name, x, y + 28, col);
    return;
  }
  const r = main ? 12 : 7;
  c.save();
  c.translate(q.x, q.y);
  c.rotate(pi / 4);
  c.shadowColor = "#000";
  c.shadowBlur = 6;
  c.strokeStyle = col;
  c.lineWidth = main ? 2 : 1.4;
  c.strokeRect(-r / 2, -r / 2, r, r);
  c.restore();
  badge(site.name + "   " + fmt(d), q.x, q.y - (main ? 36 : 25), col);
}
const radarXY = new V();
function radar() {
  const r = clamp(width * 0.051, 44, 90),
    x = width - r - 24,
    y = pov===1?height*.20+r:height-r-58;
  c.save();
  c.translate(x, y);
  circle(0, 0, r, "#030c1fc4");
  circle(0, 0, r, "#99ddff59", 1.2);
  circle(0, 0, r * 0.53, "#bbddff40", 1);
  line(-r, 0, r, 0, "#bfeaff30");
  line(0, -r, 0, r, "#bfeaff30");
  for (let k of [-1, 1]) line(0, 0, r * 0.52 * k, -r * 0.85, "#77ffd95c");
  const point = (p, range) => {
    radarXY.subVectors(p, S.p);
    const side = radarXY.dot(lateral),
      ahead = radarXY.dot(dir);
    let scale = r / Math.max(range, Math.hypot(side, ahead) * 1.12);
    return [side * scale, -ahead * scale];
  };
  for (const a of S.rocks)
    if (a.p.distanceToSquared(S.p) < 440 ** 2)
      circle(
        ...point(a.p, 440),
        1.2 + a.r * 0.025,
        a === S.warning ? "#ff714d" : "#c6cde8a0",
      );
  for (let a of (S.science?[targetSite()]:[sites[4], targetSite()]))
    circle(...point(a.p, 440), 3.1, a.col);
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(0, -6);
  c.lineTo(4, 5);
  c.lineTo(0, 3);
  c.lineTo(-4, 5);
  c.fill();
  c.restore();
}
const ringPoint = new V();
function drawCut(s,touch){
  for(const a of s.options) a.q=project(a.point);
  for(const a of s.samples){
    const k=clamp((s.age-a.at)/.68);
    const q=project(a.p.clone().lerp(s.p,k*k));
    if(!q.behind){
      circle(q.x,q.y,8,a.color);
      circle(q.x,q.y,4,"white");
    }
  }
  const focus=s.focus;
  if(focus && pov===2){$("hint").textContent="C · Switch to chase for laser targeting";return;}
  if(!focus) {
    if(s.ore>0 && s.ore<1) label(s.tool.cargo.length+"/4 samples",width/2,height*.154,mint,14);
    return;
  }
  c.save();
  const tool=s.tool;
  for(const a of s.options){
    if(a.q.behind)continue;
    const {x,y}=a.q, col=a.node.rich?"#ffcb6c":mint;
    const r=a===focus ? 14 : 8;
    c.globalAlpha=a===focus?1:.8;
    for(const i of [-1,1])for(const j of [-1,1]){
      line(x+i*r,y+j*r,x+i*r*.46,y+j*r,col,2);
      line(x+i*r,y+j*r,x+i*r,y+j*r*.46,col,2);
    }
    if(a.node.progress)line(x-r,y+r+5,x-r+2*r*a.node.progress,y+r+5,col,3);
  }
  c.globalAlpha=1;
  if(tool.firing&&!focus.q.behind){
    const {x,y}=focus.q;
    c.globalCompositeOperation="lighter";
    c.shadowBlur=13;
    c.shadowColor=tool.heat>.7?amber:mint;
    for(const i of [-1,1]){
      const start=pov===1?{x:width*(.5+i*.32),y:height*.91}:project(s.p.clone().addScaledVector(lateral,3.3*i).addScaledVector(dir,2));
      line(start.x,start.y,x,y,c.shadowColor,3);
      line(start.x,start.y,x,y,"white",1);
    }
    circle(x,y,5+3*Math.sin(s.age*63),"white");
    for(let i=0;i<12;i++){
      const r=(s.age*92+i*7)%36;
      circle(x+r*Math.cos(i*41),y+r*Math.sin(i*41),1.45,amber);
    }
  }
  c.restore();
  const command=$("cutCommand");
  command.hidden=false;
  const state=tool.trip?"COOLING":tool.heat>.74?"RELEASE TO COOL":focus.node.rich?"RICH ×3":"STANDARD ×1";
  command.textContent=tool.cargo.length+"/4  ·  "+state+"  ·  "+Math.floor(focus.node.progress*100)+"%";
  $("hint").textContent=touch?"Hold a crystal to cut · Release to cool":"Hold crystal to cut   /   R select · X laser   /   Release to cool";
}
function hud() {
  const s = S,
    t = targetSite(),
    d = s.p.distanceTo(t.p),
    elapsed = s.limit - s.age;
  c.save();
  $("stage").textContent = s.focus ? "02  /  LASER EXTRACTION" : s.ore===1 ? "03  /  RETURN TO HAVEN" : "01  /  NADIR PASSAGE";
  $("goal").textContent = (s.focus ? fields[s.target].mineral : t.name) + "   ·   " + fmt(d) + "   /   " + clock(elapsed);
  $("goal").style.color = elapsed < 30 ? "#ff9874" : "white";
  $("speed").textContent = Math.round(s.v.length());
  $("unit").textContent = "m/s";
  $("status").textContent =
    (hard ? "Expert  ·  " : "") + "Hull " + s.hp + "/" + (hard ? 3 : 5);
  if ($("life").childElementCount !== s.hp)
    $("life").innerHTML = "<i></i>".repeat(Math.max(0, s.hp));
  $("fuel").firstElementChild.style.width =
    (s.focus ? s.tool.heat : s.fuel) * 100 + "%";
  $("fuel").firstElementChild.style.background=s.focus && s.tool.heat>.72 ? amber : mint;
  $("energy").textContent = s.focus ? Math.floor(s.tool.heat*100)+"% heat" : Math.floor(s.fuel*100)+"% boost";
  const touch = matchMedia("(pointer:coarse)").matches;
  let msg = until > time ? cue : "";
  {
    $("cutCommand").hidden=true;
    if (!s.science&&s.p.distanceTo(rift) < 680) marker(sites[4], false);
    if(!s.focus || pov===2) marker(t, true);
    if (s.warning) {
      const h = project(s.warning.p);
      if (!h.behind) {
        const r = clamp(
          (height * s.warning.r) / s.p.distanceTo(s.warning.p),
          18,
          155,
        );
        for (let i = 0; i < 4; i++)
          circle(
            h.x,
            h.y,
            r,
            "#ff8858",
            2,
            (i * pi) / 2 + 0.3,
            (i * pi) / 2 + 1.21,
          );
      }
      msg = hazardRadio("collision");
    } else if (!s.science&&s.p.distanceTo(rift) < 665)
      msg = hazardRadio("pull", { touch });
    if (!s.warning && s.ore === 1 && s.p.distanceTo(origin) < 215 && (!s.science||!s.remote))
      msg = hazardRadio("dock");
    if (!touch) radar();
    let hint = touch
      ? "Drag to steer   ·   Release for guidance"
      : "A / D turn   ·   ↑ ↓ pitch   ·   Q / E strafe   ·   F guidance";
    if (!s.guide)
      hint = pilotPrefs.mode==="inertial"?(touch?"Inertial flight · Brake to stop":"Inertial · W/S thrust · B reverse · Space brake") : touch
        ? "Manual heading   ·   Tap Align to guide"
        : "Manual heading   ·   F to realign";
    else if (s.age > 10)
      hint = touch
        ? "Drag to steer   ·   Tap Sector map"
        : "Guidance on   ·   F manual   /   M chart   /   Shift boost";
    if (s.throttle < 5) hint = "W to accelerate   ·   Shift to boost";
    $("hint").textContent = hint;
  }
  if(s.science){
    if(s.ark&&s.remote&&arkClearance(s.p)<35)msg="Hull proximity · strafe away from the Ark";
    else if(!s.ark&&s.remote&&surfaceClearance(s.p)<800)msg="Surface proximity · climb to safe altitude";
    $("stage").textContent=s.remote?(s.ark?"SILENT ARK  /  "+s.fragments+" OF 3 LOGS":"NACRE  /  "+s.fragments+" OF 2 OBSERVATIONS"):"HAVEN  /  SCIENCE RETURN";
    $("goal").textContent=t.name+" · "+fmt(d)+" / "+clock(elapsed);
    $("scan").hidden=!s.remote||s.fragments===remoteCount(s);
    if(s.remote&&s.fragments<remoteCount(s)){
      const q=project(t.p);
      if(!q.behind&&d<650){const r=clamp(height*13/d,24,105);circle(q.x,q.y,r,"#a7edff88",1.4);circle(q.x,q.y,r,mint,3,-pi/2,-pi/2+tau*s.lock/2.6);}
      $("hint").textContent=pov===2?"C · Switch camera to scan":d>(s.ark?150:145)?(s.ark?"Approach the marked service beacon":"Approach the plume observation point"):d<(s.ark?38:36)?"Too close · back away":s.v.length()>=46?"Brake below 46 m/s":s.scanning?(s.ark?"Recovering log · ":"Sampling  ·  ")+Math.round(s.lock/2.6*100)+"%":"Face marker · hold X / Scan";
    }else $("hint").textContent=s.remote?"Return to transfer beacon · below 51 m/s":"Dock at Haven · below 51 m/s";
  }else if(s.pursuit && s.fragments<3){
    $("stage").textContent="EMERALD WAKE   /   "+s.fragments+" OF 3";
    $("goal").textContent="Signal 0"+(s.fragments+1)+"   ·   "+fmt(d)+"   /   "+clock(elapsed);
    const q=project(signal.p);
    if(!q.behind && d<650){
      const r=clamp(height*13/d,24,105);
      circle(q.x,q.y,r,"#97ffe388",1.4);
      circle(q.x,q.y,r,mint,4,-pi/2,-pi/2+tau*s.lock/2.4);
      if(s.scanning){
        const pos=project(s.p);
        c.save(); c.shadowBlur=16;c.shadowColor=mint;
        for(const sign of [-1,1])line(pov===1?width*(.5+sign*.37):pos.x+sign*44,pov===1?height*.9:pos.y,q.x,q.y,"#7affdfbd",1.8);
        c.restore();
      }
    }
    $("hint").textContent=pov===2?"C · Switch camera to scan":d>174?"Intercept the signal   ·   Release boost on approach":d<=25?"Too close · Fly past and turn":s.v.length()>=52?"Brake below 52 m/s":s.scanning?"Decoding   ·   "+Math.round(s.lock/2.4*100)+"%":touch?"Hold Scan to decode":"Face the beacon   ·   Hold X to scan";
    $("scan").hidden=false;
  }else{
    $("scan").hidden=true;
    drawCut(s,touch);
  }
  if (joystick.down) {
    circle(joystick.u, joystick.v, 52, "#b1f4ff88", 1.5);
    circle(
      joystick.u + joystick.x * 45,
      joystick.v + joystick.y * 45,
      14,
      "#99ffe58a",
    );
  }
  $("notice").hidden = !msg;
  if ($("notice").textContent !== msg) $("notice").textContent = msg;
  for (let a of s.burst) {
    let q = project(a.p);
    if (!q.behind) {
      c.globalAlpha = clamp(a.ttl * 2);
      circle(q.x, q.y, 2, "#" + a.col.toString(16));
    }
  }
  c.globalAlpha = 1;
  if (s.hit > 0) {
    let g = c.createRadialGradient(
      width / 2,
      height / 2,
      height * 0.28,
      width / 2,
      height / 2,
      width * 0.73,
    );
    g.addColorStop(0, "#ff511800");
    g.addColorStop(1, "#ff5723cc");
    c.globalAlpha = s.hit;
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
  }
  c.restore();
}
const particles = new T.BufferGeometry(),
  particlePos = new Float32Array(650 * 3);
particles.setAttribute("position", new T.BufferAttribute(particlePos, 3));
const dust = new T.Points(
  particles,
  new T.PointsMaterial({
    color: 0xabefff,
    size: 0.116,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
);
world.add(dust);
dust.frustumCulled = false;
for (let j = 0; j < particlePos.length; j++)
  particlePos[j] = (rand() - 0.5) * 120;
// Short trails follow the velocity vector, including lateral motion.
const speedGeo = new T.BufferGeometry(),
  speedPos = new Float32Array(particlePos.length * 2);
speedGeo.setAttribute(
  "position",
  new T.BufferAttribute(speedPos, 3).setUsage(T.DynamicDrawUsage),
);
const streaks = new T.LineSegments(
  speedGeo,
  new T.LineBasicMaterial({
    color: 0x8adbff,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
);
streaks.frustumCulled = false;
world.add(streaks);
function renderFlight(dt) {
  const s = S;
  if (!s) return;
  const t = s.age;
  s.warp += (Number(s.boost) - s.warp) * (1 - Math.exp(-dt * 6));
  for(const [id,{rock,ring,tips}] of Object.entries(deposits)){
    rock.rotation.set(0,t*fields[id].spin,t*.046);
    if(ring) ring.rotation.y=t*.028;
    for(let i=0;i<tips.length;i++){
      const tip=tips[i], vein=s.tool.veins[id+"-"+i];
      tip.visible=!vein?.spent;
      const hot=vein?.progress || 0;
      tip.children[1].material.emissiveIntensity=1+hot*3;
      tip.children[0].material.emissiveIntensity=1+hot;
    }
  }
  for (const base of [relay, echo]) base.tick(t);
  pod.position.copy(s.p);
  pod.scale.setScalar(1);
  ships[paint].userData.fire(
    time,
    s.boost ? 1 : clamp(s.v.length() / 180, 0.08, 0.72),
  );
  streaks.visible = s.warp > 0.03;
  {
    camera.fov = (portrait ? 68 : 57) + 9 * s.warp;
    dir.set(
      Math.sin(s.yaw) * Math.cos(s.pitch),
      Math.sin(s.pitch),
      -Math.cos(s.yaw) * Math.cos(s.pitch),
    );
    lateral.set(Math.cos(s.yaw), 0, Math.sin(s.yaw));
    up.crossVectors(lateral, dir);
    const ramp = 0;
    const length = (portrait ? 29 : 22) + ramp * 20;
    camera.position
      .copy(s.p)
      .addScaledVector(dir, -length)
      .addScaledVector(up, length * 0.31);
    camera.lookAt(
      tmp.copy(s.p).addScaledVector(dir, 56).addScaledVector(up, 2),
    );
    if(pov===1){
      pod.visible=false;
      cockpit.visible=true;
      cockpit.scale.x=camera.aspect/1.78;
      cockpit.scale.y=Math.tan(camera.fov*pi/360)/.545;
      cockpit.scale.x*=cockpit.scale.y;
      camera.position.copy(s.p).addScaledVector(up,1.2);
      camera.lookAt(tmp.copy(camera.position).add(dir));
      camera.rotateZ(s.roll+wrap(s.bank-s.roll)*(pilotPrefs.reducedMotion?.15:.65));
      cockpit.userData.tick(s,chartSites[s.target].name,s.p.distanceTo(chartSites[s.target].p));
    }else if(pov===2&&s.ark&&s.remote){
      // An optional side-on inspection camera reveals the ship's actual scale
      // and tracks the nearby hull; scanning still requires the pilot view.
      const side=s.p.x<155?-1:1;
      camera.position.copy(s.p).addScaledVector(lateral,0);
      camera.position.x+=side*(portrait?46:38);camera.position.y+=13;camera.position.z+=14;
      camera.fov=portrait?76:66;
      camera.lookAt(tmp.set(s.p.x-side*85,s.p.y+8,s.p.z-28));
    }else if(pov===2){
      camera.position.copy(s.p).addScaledVector(lateral,portrait?29:19).addScaledVector(up,4).addScaledVector(dir,-7);
      camera.lookAt(tmp.copy(s.p).addScaledVector(dir,portrait?2:5));
    }else camera.rotateZ(s.bank*(pilotPrefs.reducedMotion?0:.12));
    dust.visible=true;
    pod.rotation.set(s.pitch, -s.yaw, s.bank, "YXZ");
    dust.position.copy(s.p);
    for (let i = 0; i < particlePos.length; i++)
      particlePos[i] =
        ((particlePos[i] - s.v.getComponent(i % 3) * dt + 180) % 120) - 60;
    particles.attributes.position.needsUpdate = true;
    if (streaks.visible) {
      streaks.position.copy(s.p);
      streaks.material.opacity = 0.31 * s.warp;
      for (let i = 0; i < particlePos.length; i++) {
        const idx = Math.floor(i / 3) * 6 + (i % 3);
        speedPos[idx] = particlePos[i];
        speedPos[idx + 3] =
          particlePos[i] - s.v.getComponent(i % 3) * 0.024 * s.warp;
      }
      speedGeo.attributes.position.needsUpdate = true;
    }
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  giant.userData.tick(camera, t);
  streams.rotation.y = t * 0.051;
  belt(s.rocks, camera, t);
  ice(s.rocks, camera, t);
  hud();
}

let activeAtlas=null;
function closeModal() {
  cancelPreflight();
  activeAtlas?.dispose();activeAtlas=null;
  if (modal === "end") {
    navId = 1;
    menu();
    return;
  }
  modal = "";
  $("modal").hidden = true;
  clearInput();
  sound();
}
function dialog(id, section, title, html, actions) {
  training.stop();liveFlight.stop();cancelPreflight();
  activeAtlas?.dispose();activeAtlas=null;
  modal = id;
  clearInput();
  sound();
  $("modal").hidden = false;
  $("category").textContent = section;
  $("heading").textContent = title;
  $("content").innerHTML = html;
  $("options").replaceChildren();
  actions.forEach(([label, fn], i) => {
    const b = document.createElement("button");
    b.className = i ? "ghost" : "primary";
    b.textContent = label;
    b.onclick = fn;
    $("options").appendChild(b);
  });
}
function echoBriefing() {
  if(!S) return;
  const online = aiChannelAvailable()&&!S.science;
  const ship=S;
  dialog("echo","ECHO · Flight computer","Flight briefing",
    '<p>Select the current mission, Academy or ship status. Local briefings never leave this device.</p><div class="row" id="echoTopics"></div><p id="echoBrief" role="status">Select a briefing.</p><p id="echoPrivacy"></p>',
    [["Back to flight",closeModal]]);
  const topics=$("echoTopics");
  const text=$("echoBrief");
  if(location.protocol==="https:" && location.hostname==="noidgalaxy.app"){
    const voiceButton=document.createElement("button");voiceButton.className="ghost";
    voiceButton.textContent=localCompanion.ready?"Buddy voice ready":"Load full Buddy voice (~95 MB once)";
    voiceButton.disabled=localCompanion.ready;
    voiceButton.onclick=async()=>{
      voiceButton.disabled=true;voiceButton.textContent="Preparing voice on your device…";
      try{await localCompanion.prepare();if(modal!=="echo"||ship!==S||!voiceButton.isConnected)return;voiceButton.textContent="Buddy voice ready";if(!document.hidden)echoVoice.say("test","ECHO · Oh, hello! That is better. Now I can talk to you about whatever we discover.");}
      catch{voiceButton.textContent="Voice unavailable · retry";voiceButton.disabled=false;}
    };
    topics.append(voiceButton);
  }
  $("echoPrivacy").textContent=online ? "Optional AI uses OpenAI and shares fictional flight telemetry for model improvement. No personal text, account or wallet data is sent. Choose AI briefing only to opt in." : "Live AI channel is not connected. Local briefing is available.";
  if(location.protocol==="https:" && location.hostname==="noidgalaxy.app")
    $("echoPrivacy").textContent+=" Full Buddy voice optionally downloads public speech-model files to this device (about 95 MB); it never sends spoken text to a voice service.";
  let topic="mission",briefingRun=0;
  const run=async enabled=>{
    const serial=++briefingRun;
    const data=snapshot(ship,chartSites[ship.target].name,topic);
    text.textContent=enabled?"ECHO · Establishing link…":"ECHO · Reading flight data…";
    const result=ship.ark?{source:"offline",text:topic==="academy"?"ECHO · Large spacecraft radiate waste heat into vacuum. Damaged radiators can force a ship to shut down even if its structure remains intact. The Ark's history is fictional.":topic==="status"?"ECHO · Hull "+ship.hp+". Recovered "+ship.fragments+" of three logs.":ship.fragments===3?"ECHO · All records secured. Follow the transfer beacon home.":"ECHO · Approach the marked service beacon, face it, slow below forty-six metres per second and hold Scan."}:ship.science?{source:"offline",text:topic==="academy"?"ECHO · Cassini studied ice grains and water vapour in Enceladus's plumes. Our Nacre measurements are fictional, but the approach is inspired by that science.":topic==="status"?"ECHO · We have "+ship.hp+" hull points and "+ship.fragments+" of two observations.":"ECHO · "+(ship.fragments===2?"Both observations are secure. Return to Haven.":"Approach the "+(ship.fragments===0?"spectrometer":"ice-grain")+" waypoint, below forty-six metres per second, then hold Scan.")}:await requestBriefing(data,{enabled});
    if(modal!=="echo"||S!==ship||!text.isConnected||serial!==briefingRun)return;
    text.textContent=result.text+" ["+result.source+"]";
    if(!document.hidden)echoVoice.say(result.source==="AI"?"ai":"briefing",result.text);
  };
  for(const [id,label] of [["mission","Mission"],["academy","Academy"],["status","Ship status"]]){
    const b=document.createElement("button");b.textContent=label;b.className="ghost";
    b.onclick=()=>{topic=id;run(false);};topics.append(b);
  }
  if(online){
    const b=document.createElement("button");b.className="ghost";b.textContent="AI briefing (opt in)";
    b.onclick=async()=>{b.disabled=true;try{await run(true);}finally{b.disabled=false;}};topics.append(b);
    const toggle=document.createElement("button");toggle.className="ghost";
    const sync=()=>{toggle.textContent=autoCompanion?"Live reactions: ON (turn off)":"Live reactions: OFF (opt in)";toggle.setAttribute("aria-pressed",String(autoCompanion));};
    toggle.onclick=()=>{setAutoCompanion(!autoCompanion);prepareCompanionVoice();sync();};
    sync();topics.append(toggle);
    $("echoPrivacy").textContent+=" Optional live reactions send selected fictional mission events, up to two per page session, at least 60 seconds apart. The setting is remembered on this device and prepares the local Buddy voice (~95 MB cached where supported). Safety warnings stay offline. Turn it off anytime.";
  }
}
function pause() {
  if (modal === "end") return;
  if (modal) return closeModal();
  if (!S) return;
  dialog(
    "pause",
    "Expedition paused",
    S.ark?"Silent Ark / recovery":S.science?"Nacre plume survey":"Nadir Passage",
    "<p>Hull " +
      S.hp +
      " &nbsp; · &nbsp; Cargo " +
      Math.floor(S.ore * 100) +
      "% &nbsp; · &nbsp; " +
      clock(S.limit - S.age) +
      " left</p>",
    [
      ["Resume", closeModal],
      ["ECHO briefing", echoBriefing],
      ["Flight settings",flightSettings],
      ["New flight", launch],
      ["Flight deck", () => menu()],
    ],
  );
}
function help() {
  const content =
    '<div id="helpList"><b>Camera</b><span>C cycles chase, cockpit and side. Use chase or cockpit to cut. Space skips departure.</span><b>Steer</b><span>Use A / D to turn, ↑ / ↓ to pitch, Q / E to slide sideways, or hold and drag anywhere. Manual steering takes over; press F or Align to resume guidance. T / G lift, Z / V roll.</span><b>Speed</b><span>Cruise starts automatically. W / S adjust speed. Hold Shift to boost or Space to brake. Release boost to recharge.</span><b>Explore</b><span>M opens the chart. Choose Caldera to repair, Echo for extra time, or fly straight to Amethyst. Guidance never dodges obstacles.</span><b>Extract</b><span>Pick a deposit on M. Guidance brakes at 258 m. Hold a highlighted crystal or use R to select and X to cut. Release to cool. Gold veins yield 3 units. Dock with four samples to save them.</span><b>Emerald Wake</b><span>Face each beacon in chase or cockpit view. Hold X or Scan for 2.4 s at 25–174 m and under 52 m/s. Bring all three recordings home.</span><b>Return</b><span>Dock at Haven within 75 m and below 51 m/s. P or Esc pauses the flight.</span><b>ECHO</b><span>Your onboard computer speaks when flight events happen. Tap the waveform button to mute voice independently of music and effects. Captions stay on.</span></div>';
  dialog("help", "Pilot handbook", "Flight controls", content, [
    ["Got it", closeModal],["Flight settings",flightSettings],
  ]);
}
function flightSettings(){
  dialog("pilot","VESPER / FLIGHT CONFIGURATION","Flight settings",
    '<div class="pilot-settings"><label>Flight profile<select id="pilotMode"><option value="assisted">Assisted · speed stabilization</option><option value="inertial">Inertial · independent heading and drift</option></select></label><p id="pilotHelp"></p><label>Steering sensitivity <output id="pilotSensValue"></output><input id="pilotSensitivity" type="range" min="0.6" max="1.6" step="0.1"></label><label class="pilot-check"><input type="checkbox" id="pilotInvert"> Invert mouse / touch / gamepad pitch</label><label class="pilot-check"><input type="checkbox" id="pilotMotion"> Reduce camera roll and launch shake</label><p>Gamepad: left stick steer, right stick slide/lift, shoulders throttle, right trigger boost, left trigger brake, A scan/cut, X align, Y camera, D-pad roll. Keyboard: T/G lift, Z/V roll, B reverse thrust (inertial).</p></div>',
    [["Done",closeModal]]);
  function sync(){
    $("pilotMode").value=pilotPrefs.mode;$("pilotSensitivity").value=String(pilotPrefs.sensitivity);
    $("pilotSensValue").textContent=pilotPrefs.sensitivity.toFixed(1)+"×";
    $("pilotInvert").checked=pilotPrefs.invertPitch;$("pilotMotion").checked=pilotPrefs.reducedMotion;
    $("pilotHelp").textContent=pilotPrefs.mode==="assisted"?"Guidance and counter-thrust stabilize speed. Manual steering overrides guidance; F or Align restores it.":"Your nose can face another direction while drifting. W/S adjust thrust; B reverses, Space stops. Game speed is bounded for local expeditions.";
  }
  function change(){
    const old=pilotPrefs.mode;
    pilotPrefs=sanitizePilot({mode:$("pilotMode").value,sensitivity:Number($("pilotSensitivity").value),invertPitch:$("pilotInvert").checked,reducedMotion:$("pilotMotion").checked});
    if(S&&old!==pilotPrefs.mode){S.guide=false;S.throttle=pilotPrefs.mode==="inertial"?0:clamp(S.v.length(),0,119);S.yawInput=S.pitchInput=0;}
    try{savePilot(localStorage,pilotPrefs);}catch{}
    sync();
  }
  for(const id of ["pilotMode","pilotSensitivity","pilotInvert","pilotMotion"])$(id).onchange=change;
  $("pilotSensitivity").oninput=change;sync();
}
function finish(ok, reason) {
  training.stop();liveFlight.stop();
  const live=liveFlight.snapshot();
  const replay=training.snapshot();
  const id = (hard ? "expert" : "standard")+(S.ark?"-silent-ark":S.science?"-nacre":S.pursuit?"-emerald":"-veins-")+S.tool.cargo.map(a=>a.name).sort().join("-");
  if(ok){
    if(S.science){
      const key=S.ark?"Ark":"Nacre";stores[key]=(Number(stores[key])||0)+1;
      research.push({route:S.ark?"silent-ark":"nacre",seconds:Math.round(S.age*10)/10,hull:S.hp,observations:S.ark?[...arkRecords]:["water-vapour","ice-grains"]});
      research=research.slice(-20);
    }
    if(S.pursuit)stores.Emerald=(Number(stores.Emerald)||0)+1;
    for(const {name,units} of S.tool.cargo) stores[name]=(Number(stores[name])||0)+units;
    save();
  }
  if (ok && (!best[id] || best[id] > S.age)) {
    best[id] = S.age;
    save();
  }
  chime(ok ? 380 : 193, 0.7, 0.08, ok ? 980 : 45);
  let text =
    "<p>" +
    S.age.toFixed(1) +
    " s in flight &nbsp; · &nbsp; " +
    Math.floor(S.ore * 100) +
    "% cargo &nbsp; · &nbsp; " +
    S.visited.filter(Boolean).length +
    "/2 stops</p>";
  if (ok)
    text +=
      "<p>Best " +
      (hard ? "expert" : "standard") +
      " time &nbsp; " +
      best[id].toFixed(1) +
      " s</p><p><em>Galaxy Academy</em><br>In a real mining pool, a share confirms work that meets the pool target. This flight simulated extraction."+ (live.state==="off"?" It used no mining pool.":" Live proof of work, if any, is recorded separately.")+"</p>";
  else
    text +=
      "<p>Try a wide approach through Caldera. Use Q / E to dodge debris and return to the marked course. A short boost helps you pass the rift.</p>";
  if(ok&&S.ark)text="<p><em>ARK-07 · archive recovered</em><br>01 / Registry: Aether Logistics, 2.4 km bulk carrier.<br>02 / Thermal telemetry: micrometeoroid damage disabled a radiator loop.<br>03 / Recorder: crew evacuated to Haven; Ark parked under quarantine. No distress signal remains.</p><p>Galaxy Academy · Radiators carry waste heat into space. Even an intact spacecraft may become unusable if its thermal control fails. This is fictional worldbuilding.</p><p>Archive recoveries completed: "+stores.Ark+"</p>";
  else if(!ok&&S.ark)text="<p>Keep clear of the Ark hull, approach each marked beacon, and scan with the ship facing the marker at less than 46 m/s. Return via the transfer beacon.</p>";
  else if(ok&&S.science)text="<p><em>Nacre research record secured</em><br>01 · Spectrometer: water-vapour signature. 02 · Dust analyser: ice grains collected. Both are fictional mission observations, not real astronomical measurements.</p><p>Galaxy Academy · Cassini flew through Enceladus’s plumes to study water vapour and ice particles. Nacre’s composition and transfer are game abstractions. Research expeditions saved: "+stores.Nacre+"</p>";
  else if(!ok&&S.science)text="<p>Return with both observations before flight time expires. Release boost and brake below 46 m/s at each sampling point.</p>";
  else if(ok && S.pursuit) text="<p><em>Recovered transmission   /   04:17 UTC</em><br>“Haven, this is Vesper. If you receive this, we haven’t launched yet. Keep bay one closed.”</p><p>Emerald engine trails unlocked. Fly above 44 m/s to see them.</p><p>Galaxy Academy · A comet’s dust tail curves along its path, while the ion tail points away from the Sun. This chase compresses the scale and uses a fictional signal.</p>";
  else if(ok) text+="<p>Haven stores · "+inventory()+"</p>";
  if (S.visited[3])
    text +=
      "<p><em>Echo log 07</em><br>“We lost the signal on the near side. Follow the pale ring to find Haven again.”</p>";
  if(!S.science&&!S.pursuit&&replay.state!=="off"){
    text+='<p><em>Proof of Work / Historical replay</em><br>'+replayLabels[replay.state]+
      (replay.result?" · Public block 48700 digest matched and is below the historical target.":" · No verified historical check.")+
      '<br>Live hashes: 0 · Submitted: 0 · Pool accepted: 0 · Payout: none. Virtual cargo is independent.</p>';
  }
  if(!S.science&&!S.pursuit&&live.state!=="off")text+='<p><em>Proof of Work / Live local session</em><br>'+liveLabels[live.state]+
    '<br>Completed GPU hashes: '+live.hashes+' · CPU-verified candidates: '+live.candidates+' · Confirmed submissions: '+live.submitted+
    ' · Pool accepted: '+live.accepted+' · Rejected: '+live.rejected+
    (live.pending?' · Last submission acknowledgment pending.':'')+'<br>Only received pool acknowledgments count. No payout verified. Virtual cargo and scores are independent.</p>';
  const endEvent = ok ? (S.ark?"arkSuccess":S.science?"nacreSuccess":S.pursuit ? "cometSuccess" : "success") : "failure";
  const endCaption = flightRadio(endEvent, {reason});
  text += '<p class="echo-end"></p>';
  dialog("end", ok ? (S.science?"Research delivered":"Cargo delivered") : "Mission failed", reason, text, [
    [
      "Launch again",
      () => {
        modal = "";
        navId = S.ark?arkId:S.science?nacreId:S.pursuit ? cometId : 1;
        launch();
      },
    ],
    [
      "Flight deck",
      () => {
        navId = 1;
        menu();
      },
    ],
  ]);
  document.querySelector(".echo-end").textContent = endCaption;
  if (!document.hidden) echoVoice.say(endEvent, endCaption);
}
function researchArchive(){
  const records=research.filter(r=>["nacre","silent-ark"].includes(r?.route)&&Number.isFinite(r.seconds)&&Number.isFinite(r.hull)).slice().reverse();
  const cards=records.map((r,i)=>"<p><em>"+(r.route==="silent-ark"?"Silent Ark / recovery record ":"Nacre / observation record ")+(records.length-i)+"</em><br>"+(r.route==="silent-ark"?"Registry · radiator fault · evacuation log":"Water-vapour signature · ice grains")+"<br>"+r.seconds.toFixed(1)+" s local flight · Hull "+Math.max(0,Math.min(5,r.hull))+"</p>").join("");
  dialog("archive","AETHER / RESEARCH ARCHIVE","Flight research",'<p>Records are saved on this device only after a successful Haven return. These are fictional mission observations, not measured astrophysical data.</p>'+(cards||"<p>No completed research expeditions yet. Select Nacre or Silent Ark in the atlas to begin.</p>"),[["Orbital atlas",openAetherAtlas],["Close",closeModal]]);
}
function openAetherAtlas(){
  dialog("atlas","AETHER / SYSTEM NAVIGATION","Orbital atlas",'<div id="atlasRoot"></div>',
    [[S?"Return to flight":"Back to deck",closeModal],["Local sector map",map],...(!S?[["Research archive",researchArchive]]:[])]);
  activeAtlas=mountAetherAtlas($("atlasRoot"),{canLaunch:!S,onRoute:index=>{
    if(S)return;
    navId=index;closeModal();launch();
  }});
}
function map() {
  if(S?.ark){
    dialog("map","HAVEN / RETIRED LOGISTICS","Silent Ark / recovery","<p>ARK-07, a 2.4 km carrier parked in high orbit. Follow the port-side service corridor and recover registry, radiator telemetry and crew recorder. Face each beacon at 38–150 m, below 46 m/s; hold X / Scan for 2.6 seconds. Do not enter the hull.</p><p>Logs recovered: "+S.fragments+" / 3. Return via the transfer beacon and dock at Haven.</p>",[["Resume",closeModal],["Aether atlas",openAetherAtlas]]);return;
  }
  if(S?.science){
    dialog("map","AUREON / FIELD SCIENCE","Nacre plume survey","<p>Two observations: water-vapour spectroscopy and ice-grain sampling. Approach each waypoint within 36–145 m, face it, brake below 46 m/s and hold X / Scan for 2.6 seconds. Then return via the local transfer beacon and dock at Haven.</p><p>Observations: "+S.fragments+" / 2. Interplanetary travel is explicitly compressed; local observations are fictional.</p>",[["Resume",closeModal],["Aether atlas",openAetherAtlas]]);return;
  }
  if(S?.pursuit){
    dialog("map","Flight recorder   /   01","Emerald Wake",
      "<p>Trace the three beacons drifting in the comet’s wake. Hold X or Scan for 2.4 seconds while facing each beacon, between 25 and 174 m away and below 52 m/s. Release boost for assisted braking.</p><p>Signals recovered: "+S.fragments+" / 3. Return the recording safely to Haven to unlock emerald trails.</p>",[["Resume",closeModal],["Aether atlas",openAetherAtlas]]);
    return;
  }

  let chosen = S ? S.target : navId;
  const reroute = (i) => {
    if (
      (S && i===cometId) || i === 4 ||
      (i === 0 && S?.ore !== 1) ||
      (fields[i] && S?.ore === 1) ||
      S?.visited[i]
    )
      return;
    chosen = i;
    paintMap();
  };
  function paintMap() {
    const g = $("chart").getContext("2d");
    const at = (p) => [75 + (145 - p.z) * 0.118, 227 + p.x * 0.056];
    g.clearRect(0, 0, 1040, 440);
    g.fillStyle = "#54608565";
    for (let x = 25; x < 1040; x += 45)
      for (let y = 15; y < 440; y += 45) g.fillRect(x, y, 2, 2);
    const random = rng(121);
    g.fillStyle = "#ada4ee60";
    if (S)
      for (let a of S.rocks) {
        const [x, y] = at(a.p);
        g.fillRect(x, y, 2 + a.r / 14, 2 + a.r / 14);
      }
    else
      for (let [x, y, z, w, h, d, n] of sectors)
        for (let i = 0; i < n; i++) {
          const [u, v] = at(
            new V(
              x + (random() - 0.5) * 2 * w,
              0,
              z + (random() - 0.5) * 2 * d,
            ),
          );
          g.fillRect(u, v, 4, 4);
        }
    const [x, y] = at(rift);
    const flare = g.createRadialGradient(x, y, 6, x, y, 83);
    flare.addColorStop(0, "#ed8fff");
    flare.addColorStop(1, "#6724ff00");
    g.fillStyle = flare;
    g.fillRect(x - 84, y - 84, 168, 168);
    g.fillStyle = "#000";
    g.beginPath();
    g.arc(x, y, 21, 0, tau);
    g.fill();
    const start = at(S ? S.p : origin);
    g.beginPath();
    g.moveTo(...start);
    g.lineTo(...at(chartSites[chosen].p));
    g.setLineDash([9, 8]);
    g.strokeStyle = mint;
    g.lineWidth = 2;
    g.stroke();
    g.setLineDash([]);
    if (S) {
      g.beginPath();
      for (let p of S.trace) g.lineTo(...at(p));
      g.strokeStyle = "#9ea6ca";
      g.stroke();
    }
    (S?sites:chartSites).forEach((a, i) => {
      const [x, y] = at(a.p);
      g.font = "bold 22px Space,Arial";
      g.textAlign = "center";
      g.fillStyle = a.col;
      g.fillText(a.name, x, i === 4 ? y + 54 : y - 28);
      if (i === 4) return;
      g.beginPath();
      g.arc(x, y, 9, 0, tau);
      g.fill();
      if (chosen === i) {
        g.strokeStyle = a.col;
        g.beginPath();
        g.arc(x, y, 17, 0, tau);
        g.stroke();
      }
    });
    if (S) {
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(...start, 6, 0, tau);
      g.fill();
    }
    $("route").textContent =
      chartSites[chosen].desc +
      "  ·  " +
      fmt((S ? S.p : origin).distanceTo(chartSites[chosen].p));
    for (const b of $("waypoints").children)
      b.classList.toggle("active", +b.value === chosen);
    $("chart").onclick = (e) => {
      const bounds = e.target.getBoundingClientRect(),
        u = ((e.clientX - bounds.left) * 1040) / bounds.width,
        v = ((e.clientY - bounds.top) * 440) / bounds.height;
      (S?sites:chartSites).forEach((s, i) => {
        let [x, y] = at(s.p);
        if (Math.hypot(u - x, v - y) < 59) reroute(i);
      });
    };
  }
  dialog(
    "map",
    "Nadir Passage   /   Navigation",
    "Set a course",
    '<canvas id="chart" width="1040" height="440"></canvas><div id="waypoints"></div><p id="route"></p>',
    [
      [
        S ? "Set course" : "Launch flight",
        () => {
          choose(chosen);
          closeModal();
          if (!S) launch();
          else radio("reroute", {destination: chartSites[chosen].name});
        },
      ],
      ["Aether atlas",openAetherAtlas],
      ["Back", closeModal],
    ],
  );
  for (let i of S?.ore === 1 ? [0,2,3] : S?[1,5,6,2,3]:[1,5,6,2,3,7]) {
    const b = document.createElement("button");
    b.value = i;
    b.textContent = chartSites[i].name + (S?.visited[i] ? " ✓" : "");
    b.onclick = () => reroute(i);
    $("waypoints").append(b);
  }
  paintMap();
}
$("atlasLink").onclick=openAetherAtlas;
$("contract").onclick = ()=>{
  dialog("briefing","Special contract   /   01","Emerald Wake",
  "<p>Three lost beacons are drifting behind a comet. One is transmitting your own ship ID.</p><p>Follow guidance. Dodge rocks, release boost, and hold <em>X</em> or <em>Scan</em> below 52 m/s within 25–174 m of each beacon. Bring the recording home.</p><p>Reward   /   Emerald engine trails</p>",
  [["Launch pursuit",()=>{navId=cometId;launch();}],["Back",closeModal]]);
};
$("scan").onpointerdown=e=>{$("scan").setPointerCapture(e.pointerId);keys.KeyX=true;};
$("scan").onpointerup=$("scan").onpointercancel=$("scan").onlostpointercapture=()=>delete keys.KeyX;
$("launch").onclick = () => {
  if (mode === "bay") menu();
  else {
    navId = 1;
    launch();
  }
};
$("expert").onclick = () => {
  hard = !hard;
  save();
  setUI();
  chime(hard ? 460 : 260);
};
$("academyLink").onclick=academy;
$("powStatus").onclick=()=>training.stop();
$("livePowStatus").onclick=()=>liveFlight.stop();
window.addEventListener("pagehide",()=>{training.stop();liveFlight.stop();disarmLive();});
function academy(){
  dialog("academy","HAVEN PRIME / GALAXY ACADEMY","From ore to proof",
    '<div class="academy"><p>Mining crystals is a flight skill. Parano1d proof of work is a separate cryptographic process.</p>'+
    '<div class="academy-flow" aria-hidden="true"><div><small>01</small><b>NONCE</b></div><div><small>02</small><b>DIGEST</b></div><div><small>03</small><b>TARGET</b></div></div><ol><li><b>Work</b> · A miner changes a nonce and computes a Poseidon2b digest.</li><li><b>Target</b> · A digest below a target qualifies; guessing repeatedly costs computing power.</li><li><b>Share</b> · A pool may acknowledge a valid submitted share. That is not a mined block or a guaranteed payout.</li></ol>'+
    '<div class="academy-box"><small>Training / Offline</small><p>One historical public block (48700), one known nonce, one CPU reference check after your first virtual extraction. No GPU mining, network, account, wallet or reward. Stop anytime; automatically stops on leaving the arc, pausing, hiding the tab or ending the flight.</p><button id="replayArm" class="ghost" aria-pressed="'+replayNext+'">'+(replayNext?"Replay armed for next extraction flight":"Arm one historical replay")+'</button><p id="academyState" role="status">'+(replayNext?"Ready for a local mining flight.":"Explorer mode is default.")+'</p></div>'+
    '<div class="academy-box"><small>Knowledge check</small><p>What does an accepted pool share prove?</p><div class="row"><button id="answerA" class="ghost">A guaranteed payout</button><button id="answerB" class="ghost">Work met the pool target</button></div><p id="answer" role="status"></p></div>'+
    (flightToken?'<div class="academy-box" id="liveSetup"><small>Local edition / Optional live mining</small><p>Only hardware you control. One flight session: up to 120 seconds / 524,288 completed hashes, batches of 512, at least 75 ms apart. May heat your GPU and use electricity. Suprnova receives your public NOID address, IP and worker identifier. No payout promised. Never enter a private key.</p><button id="gpuCheck" class="ghost">Check WebGPU offline</button><p id="gpuCheckState" role="status">Compatibility check required.</p><label for="liveAddress">Public NOID receiving address</label><input id="liveAddress" autocomplete="off" spellcheck="false" placeholder="o1…"><label><input id="liveConsent" type="checkbox"> I own/control this hardware and explicitly consent to the workload and pool connection for one extraction flight.</label><button id="liveArm" class="ghost" disabled>Arm LIVE proof of work</button><button id="liveDisarm" class="ghost">Disarm</button><p id="liveArmState" role="status"></p></div>':'')+
    '<p>Want actual mining? The <a href="https://github.com/kripeanu/noid-galaxy/tree/main/lab" target="_blank" rel="noopener noreferrer">Galaxy Lab local guide ↗</a> explains how to launch the local flight edition for optional live proof of work. The public website never connects to a pool. Never enter wallet secrets.</p></div>',
    [["Back to flight deck",closeModal]]);
  $("replayArm").onclick=()=>{disarmLive();replayNext=!replayNext;$("replayArm").textContent=replayNext?"Replay armed for next extraction flight":"Arm one historical replay";$("replayArm").setAttribute("aria-pressed",String(replayNext));$("academyState").textContent=replayNext?"Ready for a local mining flight.":"Explorer mode is default.";};
  if(flightToken){
    const refresh=()=>{$("liveArm").disabled=!qualified||!validAddress($("liveAddress").value.trim())||!$("liveConsent").checked||!!preflight;};
    $("gpuCheck").onclick=async()=>{
      disarmLive();qualified=false;$("gpuCheck").disabled=true;$("gpuCheckState").textContent="Checking one historical vector locally…";refresh();
      let own;
      try{own=preflight=createCompute(flightWorkerSource);await own.call("qualify");
        if(preflight!==own||modal!=="academy"||document.hidden)return;
        qualified=true;$("gpuCheckState").textContent="WebGPU historical vector matched; hardware check passed.";
      }catch{if(modal==="academy"&&preflight===own)$("gpuCheckState").textContent="WebGPU unavailable, software adapter, or reference check failed. Explorer still works.";}
      finally{own?.close();if(preflight===own){preflight=null;if(modal==="academy"){$("gpuCheck").disabled=false;refresh();}}}
    };
    $("liveDisarm").onclick=()=>{disarmLive();refresh();};
    $("liveAddress").oninput=$("liveConsent").onchange=refresh;
    if(liveNext)$("liveArmState").textContent="LIVE armed for the next ore flight only.";
    $("liveArm").onclick=()=>{
      if($("liveArm").disabled)return;
      liveNext=$("liveAddress").value.trim();$("liveAddress").value="";$("liveConsent").checked=false;qualified=false;replayNext=false;
      $("replayArm").setAttribute("aria-pressed","false");$("replayArm").textContent="Arm one historical replay";
      $("academyState").textContent="Historical replay off.";
      $("liveArmState").textContent="LIVE armed for the next ore flight only. Begins when you cut an ore vein. Closing the tab or leaving focus disarms it.";
      refresh();
    };
  }
  $("answerA").onclick=()=>{$("answer").textContent="Not quite. A valid share is evidence of work, not a payout.";};
  $("answerB").onclick=()=>{$("answer").textContent="Correct. The pool acknowledged work meeting its target; payouts follow separate rules.";};
}
$("deck").onclick = () => menu();
$("bay").onclick = () => menu("bay");
$("brand").onclick = () => (S ? pause() : menu());
$("pause").onclick = pause;
$("help").onclick = help;
$("close").onclick = closeModal;
$("mapKey").onclick = $("map").onclick = map;
voiceUI();
$("voice").onclick = () => {
  echoVoice.setEnabled(!echoVoice.enabled);
  voiceUI();
  save();
  if (echoVoice.enabled) {
    echoVoice.arm();
    echoVoice.say("test", flightRadio("test"));
  }
};
function armAudio(){
  if(!window.AudioContext)return;
  if (!ac) {
    ac = new AudioContext();
    drive=driveSound(ac);
    engine = ac.createGain();
    engine.node = ac.createOscillator();
    engine.node.type = "triangle";
    engine.node.connect(engine);
    engine.gain.value = 0;
    engine.connect(ac.destination);
    engine.node.start();
  }
  ac.resume().catch(()=>{});
}
$("sound").onclick = () => {
  armAudio();
  audio = !audio;
  $("sound").innerHTML = svg(audio ? "sound" : "mute");
  sound();
  chime(570);
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("full").hidden = true;
  }
};
if (!document.fullscreenEnabled) $("full").hidden = true;
window.addEventListener("keydown", (e) => {
  const k = e.code;
  if (k === "Space" && S && !modal) e.preventDefault();
  if (e.repeat) return;
  if (modal) {
    if(e.target?.matches?.("input,textarea,select")&&k!=="Escape")return;
    if (k === "Escape" || k === "KeyP" || (k === "KeyM" && modal === "map"))
      closeModal();
    return;
  }
  if(S && k==="KeyC")return changeCamera();
  if(launchTime && ["Space","Enter","KeyM"].includes(k)){
    clearBay();
    if(k!=="KeyM")return;
  }
  if (k === "KeyM") return map();
  if (k === "KeyH") return help();
  if (!S) {
    if (k === "Escape") menu();
    if (k === "Enter" && document.activeElement.tagName !== "BUTTON")
      $("launch").click();
    return;
  }
  if (k === "KeyP" || k === "Escape") return pause();
  if (k === "KeyF") return aim();
  if(k==="KeyR" && S.focus) S.nextTip=true;
  keys[k] = true;
});
window.addEventListener("keyup", (e) => delete keys[e.code]);
function unfocus() {
  training.stop();liveFlight.stop();disarmLive();
  if (S && !modal) pause();
  clearInput();
}
window.addEventListener("blur", unfocus);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) unfocus();
  sound();
});
const surface = $("view");
surface.onpointerdown = (e) => {
  if (modal || !e.isPrimary) return;
  if(S?.focus) {
    S.laserPointer=e.pointerId;
    S.aimPoint={x:e.clientX,y:e.clientY};
    surface.setPointerCapture(e.pointerId);
    return;
  }
  joystick.u = e.clientX;
  joystick.v = e.clientY;
  joystick.down = true;
  surface.setPointerCapture(e.pointerId);
};
surface.onpointermove = (e) => {
  if (!e.isPrimary) return;
  if(S?.laserPointer===e.pointerId) S.aimPoint={x:e.clientX,y:e.clientY};
  pointerX = e.clientX / width - 0.5;
  pointerY = e.clientY / height - 0.5;
  if (joystick.down) {
    if (mode === "bay") {
      turn += (e.clientX - joystick.u) * 0.012;
      joystick.u = e.clientX;
    }
    joystick.x = clamp((e.clientX - joystick.u) / 70, -1, 1);
    joystick.y = clamp((e.clientY - joystick.v) / 70, -1, 1);
  }
};
surface.onpointercancel =
  surface.onlostpointercapture =
  surface.onpointerup =
    () => {
      if(S){S.aimPoint=null; S.laserPointer=null;}
      joystick.down = false;
      joystick.x = joystick.y = 0;
    };
for (let [id, flight] of [
  ["turbo", "ShiftLeft"],
  ["brake", "Space"],["touchMore","KeyW"],["touchLess","KeyS"],["touchLeft","KeyQ"],["touchRight","KeyE"],
]) {
  let btn = $(id);
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId);
    keys[flight] = true;
    btn.classList.add("down");
  };
  btn.onpointercancel =
    btn.onlostpointercapture =
    btn.onpointerup =
      () => {
        delete keys[flight];

        btn.classList.remove("down");
      };
}
$("align").onclick = () => aim();
setUI();
