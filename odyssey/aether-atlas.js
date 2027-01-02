// An astronomical chart: orbital states from the canonical SI model, symbolic
// map marker sizes, adjustable display scope. No network and no simulated travel claims.
import {units,system,body,period,orbitalState,relativeState,fluxEarth,surfaceGravity} from "./aether-system.js";
const {AU,day}=units;
const tau=2*Math.PI;
const planetIds=system.planets.map(x=>x.id),depositIds=system.deposits.map(x=>x.id);
const views={
  inner:{origin:"aether",radius:2.4*AU,ids:[...planetIds.slice(0,3),...depositIds,"emerald-wake"],title:"Inner system"},
  system:{origin:"aether",radius:19.5*AU,ids:[...planetIds,...depositIds,"emerald-wake"],title:"Planetary system"},
  haven:{origin:"haven",radius:390e6,ids:["haven-moon","haven-prime","silent-ark"],title:"Haven orbit"},
  aureon:{origin:"aureon",radius:720e6,ids:["sear","nacre","umbra"],title:"Aureon moons"},
  nadir:{origin:"aether",radius:390*AU,ids:["nadir"],title:"Remote companion"}
};
const palette={aether:"#ffc17a",cinder:"#cc826d",haven:"#6bdbc6",tarn:"#d8a078",aureon:"#e0c69a",borealis:"#8bb6ed","haven-moon":"#c0c5d1","haven-prime":"#85fce1","silent-ark":"#e6c79c",sear:"#ffaf6a",nacre:"#d6f0ff",umbra:"#b2a5a0",amethyst:"#d6a1ff",frostline:"#a8eaff",ember:"#f2ac70","emerald-wake":"#87ffde",nadir:"#8ca8dd"};
export const atlasViews=Object.freeze(Object.keys(views));
export const legacyRoutes=Object.freeze({amethyst:1,frostline:5,ember:6,"emerald-wake":7,nacre:8,"silent-ark":11});
export function atlasScope(id){return views[id]??views.system;}
export function scopeFor(id){
  if(id==="aether")return "system";
  if(id==="nadir")return "nadir";
  if(id==="haven-moon"||id==="haven-prime"||id==="silent-ark")return "haven";
  if(["sear","nacre","umbra"].includes(id))return "aureon";
  return "system";
}
export function atlasPosition(id,scope,days){
  const view=atlasScope(scope);
  return relativeState(id,view.origin,days*day).position;
}
export function orbitPolyline(id,scope,segments=120){
  const b=body(id),v=atlasScope(scope),o=b?.orbit??b?.relativeOrbit;
  if(!o||o.parent!==v.origin)return [];
  const primary=body(o.parent);
  return Array.from({length:segments+1},(_,i)=>orbitalState({...o,M0:i/segments*tau},primary.mass,0,b.mass).position);
}
export function chartPoint(v,scope,w,h){
  const view=atlasScope(scope),max=Math.min(w,h)*.46;
  const d=Math.hypot(...v);
  // Log distance only for large star-centred overview. Local moon charts linear.
  const log=view.origin==="aether"&&scope!=="inner",soft=.8*AU;
  const r=log?Math.log1p(d/soft)/Math.log1p(view.radius/soft)*max:d/view.radius*max;
  if(d===0)return [w*.5,h*.52];
  return [w*.5+v[0]/d*r,h*.52+(v[1]*.74-v[2]*.55)/d*r];
}
export function atlasFacts(id,days){
  const b=body(id);if(!b)return null;
  const o=b.orbit??b.relativeOrbit,primary=o?body(o.parent):null;
  const km=b.radius/1000,p=o?period(o.a,primary.mass,b.mass)/day:null;
  const d=id==="aether"?0:Math.hypot(...relativeState(id,"aether",days*day).position)/AU;
  const local=o?Math.hypot(...relativeState(id,o.parent,days*day).position):null;
  return {name:b.name,type:b.type,diameterKm:km*2,periodDays:p,distanceAU:d,localDistanceKm:local?local/1000:null,parent:primary?.name??null,flux:d>0?fluxEarth(d*AU):null,gravity:id==="nadir"?null:surfaceGravity(b),legacyRoute:legacyRoutes[id]??null};
}
const fmt=(n,digits=1)=>Number(n).toLocaleString("en-GB",{maximumFractionDigits:digits});
export function mountAetherAtlas(container,{initial="haven",onRoute,canLaunch=true}={}){
  let selected=body(initial)?initial:"haven",scope=scopeFor(selected),days=0,playing=false,raf=0,last=0,marks=[];
  container.innerHTML=`<div class="atlas-eyes"><div><span class="eyebrow">AETHER / ORBITAL EPHEMERIS</span><strong id="atlasClock">EPOCH · 01 JAN 2027</strong></div><div class="atlas-live">● LOCAL EPHEMERIS</div></div>
  <div class="atlas-controls" role="group" aria-label="Chart scale"></div>
  <div class="atlas-main"><section class="atlas-map-panel"><div class="atlas-chart-wrap"><canvas id="atlasChart" width="780" height="440" aria-label="Schematic orbital chart; select a body with the selector below"></canvas><span id="atlasScale"></span></div>
  <div class="atlas-times"><button id="atlasPlay" class="ghost">▶ Play</button><button id="atlasBackDay" class="ghost" aria-label="Go back one day">−1d</button><input id="atlasTime" type="range" min="0" max="10950" step=".25" value="0" aria-label="Simulation days after epoch"><button id="atlasNextDay" class="ghost" aria-label="Go forward one day">+1d</button><button id="atlasReset" class="ghost">Reset</button></div></section>
  <aside class="atlas-info-panel"><div class="atlas-bottom"><label>FOCUS BODY <select id="atlasTarget" aria-label="Focus celestial body"></select></label><div id="atlasStatus" role="status"></div></div>
  <div id="atlasFacts"></div><button id="atlasRoute" class="primary" hidden></button></aside></div><p class="atlas-note">Astronomy model: fictional Aether system, Kepler orbits. Display radii are schematic; physical radii and distances are shown numerically. Legacy expeditions are local training sectors. Nacre and Silent Ark use explicitly compressed transfers and physical-angle skies.</p>`;
  const q=id=>container.querySelector("#"+id),canvas=q("atlasChart"),g=canvas.getContext("2d");
  const trajectories=new Map();
  const controls=container.querySelector(".atlas-controls");
  for(const s of atlasViews){const b=document.createElement("button");b.className="ghost";b.dataset.scope=s;b.textContent=views[s].title;b.onclick=()=>{scope=s;const a=views[s];if(!a.ids.includes(selected)&&selected!==a.origin)selected=a.origin;render();};controls.append(b);}
  const target=q("atlasTarget");
  for(const b of [system.star,...system.planets,...system.moons,system.station,system.ark,...system.deposits,system.comet,system.companion]){const o=document.createElement("option");o.value=b.id;o.textContent=b.name;target.append(o);}
  target.onchange=()=>{selected=target.value;scope=scopeFor(selected);render();};
  const seek=d=>{days=Math.max(0,Math.min(10950,d));q("atlasTime").value=String(days);render();};
  q("atlasTime").oninput=()=>seek(Number(q("atlasTime").value)); q("atlasBackDay").onclick=()=>seek(days-1);q("atlasNextDay").onclick=()=>seek(days+1);q("atlasReset").onclick=()=>seek(0);
  function step(now){if(!playing||!canvas.isConnected){playing=false;return;}if(!last)last=now;if(now-last>60){const rate=scope==="aureon"||scope==="haven"?1:scope==="nadir"?120:18;seek(days+(now-last)/1000*rate);last=now;}if(days>=10950){playing=false;q("atlasPlay").textContent="▶ Play";return;}raf=requestAnimationFrame(step);}
  q("atlasPlay").onclick=()=>{playing=!playing;q("atlasPlay").textContent=playing?"Ⅱ Pause":"▶ Play";last=0;if(playing)raf=requestAnimationFrame(step);else cancelAnimationFrame(raf);};
  canvas.onclick=e=>{const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*canvas.width/b.width,y=(e.clientY-b.top)*canvas.height/b.height;const nearest=marks.map(m=>({...m,d:Math.hypot(x-m.x,y-m.y)})).sort((a,b)=>a.d-b.d)[0];if(nearest&&nearest.d<28){selected=nearest.id;render();}};
  const circ=(x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=fill;g.fill();};
  function draw(){
    const rect=canvas.getBoundingClientRect();
    const W=Math.max(240,Math.round(rect.width)),H=Math.max(200,Math.round(rect.height));
    if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
    const w=canvas.width,h=canvas.height,v=atlasScope(scope);
    g.fillStyle="#030b19";g.fillRect(0,0,w,h);
    // Restrained star-map grid and sparse deterministic points; not a science photograph.
    g.strokeStyle="#87b3d210";g.lineWidth=1;
    for(let x=20;x<w;x+=40){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    for(let y=20;y<h;y+=40){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    for(let i=0;i<90;i++)circ((i*149.31+53)%w,(i*i*29.71+17)%h,i%7===0?1.5:.7,"#9fb4d150");
    const pt=p=>chartPoint(p,scope,w,h);
    // Show belts as bands of schematic rings in star-centred scopes.
    if(v.origin==="aether"&&scope!=="nadir"){
      for(const belt of system.belts)if(belt.inner<v.radius){
        for(let r=0;r<7;r++){const rr=belt.inner+(belt.outer-belt.inner)*r/6;
          g.beginPath();for(let j=0;j<=96;j++){let t=j/96*tau;g.lineTo(...pt([rr*Math.cos(t),rr*Math.sin(t),0]));}g.strokeStyle="#849db125";g.stroke();}
      }
    }
    if(scope==="aureon"){
      const br=body("aureon");for(let k=0;k<8;k++){let rr=br.rings.inner+(br.rings.outer-br.rings.inner)*k/7;g.beginPath();for(let j=0;j<=90;j++){let t=j/90*tau;g.lineTo(...pt([rr*Math.cos(t),rr*Math.sin(t),0]));}g.strokeStyle="#ddc09670";g.stroke();}
    }
    for(const id of v.ids){
      const key=scope+":"+id;if(!trajectories.has(key))trajectories.set(key,orbitPolyline(id,scope));
      const samples=trajectories.get(key);if(!samples.length)continue;
      g.beginPath();samples.forEach((p,i)=>{const a=pt(p);i?g.lineTo(...a):g.moveTo(...a);});
      g.strokeStyle=selected===id?palette[id]+"c0":"#7394b847";g.lineWidth=selected===id?1.8:1;
      if(id==="emerald-wake")g.setLineDash([5,5]);g.stroke();g.setLineDash([]);
    }
    marks=[];
    function mark(id,p){
      const [x,y]=pt(p);if(x<4||x>w-4||y<4||y>h-4)return;
      const b=body(id),col=palette[id]??"#a6d7ff",r=id===v.origin?9:id==="nadir"?7:legacyRoutes[id]!==undefined?4:6;
      if(id===v.origin&&b.id==="aether"){const halo=g.createRadialGradient(x,y,2,x,y,40);halo.addColorStop(0,"#ffd7a66e");halo.addColorStop(1,"#ffd7a600");g.fillStyle=halo;g.fillRect(x-40,y-40,80,80);}
      circ(x,y,r,col);if(id==="nadir"){circ(x,y,r-2,"#030b19");}
      if(selected===id){g.beginPath();g.arc(x,y,r+6,0,tau);g.strokeStyle="#87ffdb";g.lineWidth=1.8;g.stroke();}
      g.fillStyle=selected===id?"#eafff9":col;g.font=(selected===id?"bold ":"")+"13px Arial";g.textAlign=x>w*.77?"right":"left";
      // Detail labels for the primary bodies; asteroid names live in the selector.
      if(selected===id||legacyRoutes[id]===undefined)g.fillText(b.name,x+(x>w*.77?-r-6:r+6),y-r-4);
      marks.push({id,x,y});
    }
    mark(v.origin,[0,0,0]);for(const id of v.ids)mark(id,atlasPosition(id,scope,days));
  }
  function render(){
    const v=atlasScope(scope),f=atlasFacts(selected,days);draw();
    for(const b of controls.children)b.setAttribute("aria-pressed",String(b.dataset.scope===scope));
    const d=new Date(Date.parse(system.epoch)+days*day*1000);
    q("atlasClock").textContent="EPOCH · "+d.toISOString().slice(0,10)+" · "+fmt(days,2)+" days";
    q("atlasScale").textContent=(v.origin==="aether"&&scope!=="inner"?"LOG DISTANCE · ":"LINEAR DISTANCE · ")+(v.radius>=AU?fmt(v.radius/AU)+" AU":fmt(v.radius/1000,0)+" km")+" radius";
    target.value=selected;
    const route=q("atlasRoute");
    q("atlasStatus").textContent=f.legacyRoute===11?"EXPLORATION ROUTE · DERELICT SURVEY":f.legacyRoute===8?"SCIENCE ROUTE · PLUME SURVEY":f.legacyRoute!==null?"EXISTING EXPEDITION AVAILABLE":"SURVEY ATLAS · NO FLIGHT ROUTE YET";
    route.hidden=!canLaunch||f.legacyRoute===null;route.textContent="Launch "+f.name+" expedition";route.onclick=()=>onRoute?.(f.legacyRoute);
    const vals=[["Classification",f.type],[selected==="silent-ark"?"Length":"Diameter",fmt(f.diameterKm,selected==="silent-ark"?1:0)+" km"],["From Aether",fmt(f.distanceAU,4)+" AU"]];
    if(f.periodDays!==null)vals.push(["Orbital period",f.periodDays>365?fmt(f.periodDays/365.25,2)+" yr":fmt(f.periodDays,2)+" d"]);
    if(f.parent)vals.push(["Current distance to "+f.parent,fmt(f.localDistanceKm,0)+" km"]);
    if(f.flux!==null)vals.push(["Starlight · Earth = 1",fmt(f.flux,4)+" ×"]);
    q("atlasFacts").replaceChildren(...vals.map(([key,val])=>{const div=document.createElement("div"),dt=document.createElement("small"),dd=document.createElement("strong");dt.textContent=key;dd.textContent=val;div.append(dt,dd);return div;}));
  }
  render();
  const observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{if(canvas.isConnected)draw();}):null;observer?.observe(canvas);
  return {dispose(){playing=false;cancelAnimationFrame(raf);observer?.disconnect();}};
}
