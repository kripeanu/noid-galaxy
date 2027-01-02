// Aether Logistics' retired ARK-07, an original 2.4 km freighter.
// All encounter geometry, craft and collision envelopes use local metres.
import * as T from "three";
import {body,units,relativeState} from "./aether-system.js";
const V=T.Vector3;
export const arkId=11,arkThermalId=12,arkRecorderId=13,arkRelayId=14;
export const arkLength=2400;
export const arkEpoch=units.day*8.0;
export const arkOrigin=new V(155,0,-2050);
export const sitesArk=[
 {name:"ARK-07 · registry transponder",p:new V(-178,10,-1000),col:"#c1e8ff"},
 {name:"Thermal array · fault telemetry",p:new V(-178,8,-2060),col:"#ffc98c"},
 {name:"Recorder capsule · evacuation log",p:new V(-178,0,-3060),col:"#b5f8db"},
 {name:"Ark transfer beacon",p:new V(-220,15,0),col:"#81ffcb"}
];
export const arkRecords=Object.freeze(["registry","radiator-fault","evacuation-log"]);
export function arkSeparationKm(seconds=0){return Math.hypot(...relativeState("silent-ark","haven-prime",arkEpoch+seconds).position)/1000;}
// Conservative broad-phase volumes for major solid hull sections and radiator fins.
// Their dimensions are tied to geometry below, not a single invisible sphere.
const boxes=[
 {p:[0,0,0],s:[120,130,2400]}, // axial spine
 {p:[0,0,880],s:[220,220,500]}, // bow command/crew
 {p:[0,0,120],s:[250,254,1040]}, // cargo cradle
 {p:[0,0,-825],s:[266,228,705]}, // engineering and main drives
 {p:[0,237,-100],s:[168,350,550]}, // dorsal radiator
 {p:[0,-237,-100],s:[168,350,550]}  // ventral radiator
].map(({p,s})=>({min:new V(...p).add(arkOrigin).addScaledVector(new V(...s),-.5),max:new V(...p).add(arkOrigin).addScaledVector(new V(...s),.5)}));
export function arkClearance(position){
 let nearest=Infinity;
 for(const b of boxes){
  const dx=Math.max(b.min.x-position.x,0,position.x-b.max.x),dy=Math.max(b.min.y-position.y,0,position.y-b.max.y),dz=Math.max(b.min.z-position.z,0,position.z-b.max.z);
  if(dx||dy||dz)nearest=Math.min(nearest,Math.hypot(dx,dy,dz));
  else nearest=Math.min(nearest,-Math.min(position.x-b.min.x,b.max.x-position.x,position.y-b.min.y,b.max.y-position.y,position.z-b.min.z,b.max.z-position.z));
 }return nearest;
}
export function resolveArkContact(p,v,radius=9){
 // Expand boxes by player radius; resolve along the least penetration face.
 let hit=false;
 for(const b of boxes){
  const min=b.min.clone().addScalar(-radius),max=b.max.clone().addScalar(radius);
  if(p.x<min.x||p.x>max.x||p.y<min.y||p.y>max.y||p.z<min.z||p.z>max.z)continue;
  const ds=[p.x-min.x,max.x-p.x,p.y-min.y,max.y-p.y,p.z-min.z,max.z-p.z];
  const i=ds.indexOf(Math.min(...ds)),a=Math.floor(i/2),sign=i%2?1:-1;
  p.setComponent(a,(sign<0?min:max).getComponent(a)+sign*.5);
  v.setComponent(a,sign*Math.max(10,sign*v.getComponent(a)));
  hit=true;
 }return hit;
}
export function arkScan(s,dt,distance,facing,held){
 const valid=distance>=38&&distance<=150&&facing>.86&&s.v.length()<46;
 s.scanning=!!(valid&&held);
 s.lock=s.scanning?s.lock+dt:Math.max(0,s.lock-dt*.75);
 if(s.lock<2.6)return false;
 s.lock=0;s.scanning=false;s.fragments++;s.ore=s.fragments/3;return true;
}
function seeded(seed=7307){return()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
function paintedPanel(){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d"),r=seeded();
 g.fillStyle="#d0d6d8";g.fillRect(0,0,256,256);
 for(let i=0;i<9000;i++){const v=120+Math.round(r()*115);g.fillStyle="rgba("+v+","+v+","+v+","+(r()*.22)+")";g.fillRect(r()*256,r()*256,1+r()*6,1+r()*3);}
 g.strokeStyle="#343c46";g.lineWidth=2;g.strokeRect(2,2,252,252);
 for(const x of [9,247])for(const y of [9,247]){g.fillStyle="#27303a";g.beginPath();g.arc(x,y,3,0,Math.PI*2);g.fill();g.fillStyle="#dfe8e7";g.fillRect(x-1,y-1,2,1);}
 for(let i=0;i<32;i++){g.strokeStyle="rgba(75,84,88,.21)";const x=r()*256,y=r()*256;g.beginPath();g.moveTo(x,y);g.lineTo(x+10+r()*36,y+r()*3);g.stroke();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function identification(){
 const c=document.createElement("canvas");c.width=1024;c.height=256;const g=c.getContext("2d");
 g.clearRect(0,0,1024,256);g.fillStyle="#d4dad4";g.font="bold 113px sans-serif";g.fillText("ARK  /  07",36,124);
 g.font="30px sans-serif";g.fillText("A E T H E R   L O G I S T I C S",40,177);
 g.fillStyle="#b68d4f";g.fillRect(40,199,680,8);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function buildArk(world){
 const root=new T.Group();root.name="Silent Ark / ARK-07";root.position.copy(arkOrigin);root.visible=false;world.add(root);
 const tex=paintedPanel(),r=seeded(),dummy=new T.Object3D(),up=new V(0,0,1);
 const materials={
 metal:new T.MeshStandardMaterial({color:0xffffff,map:tex,metalness:.21,roughness:.59}),
 dark:new T.MeshStandardMaterial({color:0x64717b,metalness:.28,roughness:.74}),
 rail:new T.MeshStandardMaterial({color:0x929993,metalness:.42,roughness:.56}),
 amber:new T.MeshStandardMaterial({color:0xb88b49,map:tex,metalness:.25,roughness:.72}),
 black:new T.MeshStandardMaterial({color:0x101820,metalness:.1,roughness:.91}),
 window:new T.MeshBasicMaterial({color:0x1b3645}),
 lamp:new T.MeshBasicMaterial({color:0xb1dfdf}),
 faulty:new T.MeshBasicMaterial({color:0xc37531})
 };
 const batches=new Map();
 function add(type,geometry,p,s,q=null,tint=1){
  const key=type+":"+geometry;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push({p,s,q,tint});
 }
 function box(p,s,type="metal",tint=.8+r()*.18){add(type,"box",p,s,null,tint);}
 function beam(a,b,w=7,type="rail"){
  const A=new V(...a),B=new V(...b),d=B.clone().sub(A),l=d.length();
  add(type,"box",A.add(B).multiplyScalar(.5).toArray(),[w,w,l],new T.Quaternion().setFromUnitVectors(up,d.normalize()),.85+r()*.15);
 }
 const cylinderQ=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI*.5);
 function cylinder(p,r,length,type="dark",end=1){
  add(type,"cyl",p,[r,length,r],cylinderQ,end);
 }
 // Bow: recessed habitation block, shielding collar, narrow forward docking neck.
 for(let i=0;i<4;i++){const z=900-i*90;box([0,0,z],[190-i*7,156-i*6,77],"metal");box([0,74-i*3,z],[156,13,65],"dark");}
 cylinder([0,0,1110],82,165,"metal",.92);cylinder([0,0,1170],48,55,"dark",.82);
 cylinder([0,0,1140],52,94,"rail",.78);cylinder([0,0,1190],24,12,"black");
 add("rail","ring",[0,0,1192],[49,49,14],null,.94);
 add("amber","ring",[0,0,1172],[63,63,11],null,.85);
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6;box([Math.cos(a)*64,Math.sin(a)*64,1178],[12,10,12],"dark");
 }
 // Angled command shield panels and the recessed docking approach lights.
 for(const side of [-1,1]){
   beam([side*54,55,1120],[side*103,84,920],14,"rail");
   beam([side*54,-55,1120],[side*103,-84,920],14,"rail");
   box([side*86,44,1058],[10,14,48],"dark");box([side*92,46,1063],[1.5,3,24],"lamp");
 }
 for(const x of [-83,83])for(let n=0;n<14;n++){const z=770+n*16;box([x,35,z],[1.3,5.1,9.2],"window");if(n===3||n===10)box([x*1.013,35,z],[1.5,2,3],"lamp");}
 for(const x of [-1,1]){box([x*99,0,920],[12,52,226],"dark");for(let n=0;n<5;n++)box([x*107,15,836+n*38],[5,28,24],"metal");}
 // Axial structural spine and trussed cargo bays.
 box([0,0,0],[65,78,2180],"dark");box([0,26,0],[78,8,2140],"rail");
 for(const x of [-49,49])for(const y of [-43,43])beam([x,y,-1080],[x,y,1060],11,"rail");
 for(let z=-1080;z<=1020;z+=100){
  for(const x of [-49,49]){beam([x,-43,z],[x,43,z],7);if(z<1020)beam([x,-43,z],[x,43,z+100],6);}
  for(const y of [-43,43]){beam([-49,y,z],[49,y,z],7);if(z<1020)beam([-49,y,z],[49,y,z+100],6);}
 }
 // Independent cargo cradle rings; modules secured to left/right attachment rails.
 for(let k=0;k<7;k++){
  const z=560-k*152,occupied=k!==3&&k!==5;
  for(const y of [-115,115])beam([-114,y,z],[114,y,z],14,"rail");
  for(const x of [-114,114])beam([x,-115,z],[x,115,z],14,"rail");
  for(const x of [-1,1]){
   for(const y of [-1,1]){box([x*104,y*108,z],[24,24,30],"amber");beam([x*95,y*95,z],[x*53,y*43,z-42],7);}
   if(occupied){
    add(k%3===0?"amber":"metal","pod",[x*67,0,z-53],[48,111,86],cylinderQ,.72+r()*.15);
    for(let j=0;j<5;j++)box([x*111,0,z-99+j*23],[6,176,6],"dark");
    box([x*112,0,z-53],[3,23,43],"black");
    box([x*114,0,z-53],[2,4,27],"rail");
   }else{
    beam([x*110,-105,z],[x*110,105,z-133],10);beam([x*110,105,z],[x*110,-105,z-133],10);
   }
  }
 }
 // High-area radiator panels: dark graphite surfaces in mechanical wings.
 for(const sign of [-1,1]){
  box([0,sign*150,-110],[95,125,520],"rail");
  for(let i=0;i<5;i++){
   const z=110-i*110;
   box([0,sign*287,z],[147,210,98],"black");
   for(const x of [-74,74])beam([x,sign*182,z-50],[x,sign*391,z-50],6,"rail");
   for(const y of [sign*185,sign*390])beam([-76,y,z-50],[76,y,z-50],6,"rail");
   for(let j=0;j<16;j++){
    box([sign*74,sign*(190+j*12),z],[3,3,94],"dark");
    box([-sign*74,sign*(190+j*12),z],[3,2,94],"rail",.61);
   }
   for(const x of [-68,68])for(const z5 of [-43,43])box([x,sign*378,z+z5],[9,13,9],"amber");
   if(i===2&&sign===1){for(let j=0;j<5;j++)box([-74,sign*(200+j*12),z+37-j*8],[5,8,12],"faulty");}
  }
 }
 // Aft power section: massive unlit drive bells and shielded plumbing.
 for(let i=0;i<4;i++)box([0,0,-585-i*115],[185+i*12,170+i*8,104],"metal",.75+i*.03);
 for(const x of [-1,1]){for(const y of [-1,1])beam([x*104,y*95,-510],[x*120,y*104,-1090],12,"dark");}
 for(const x of [-77,0,77]){cylinder([x,-22,-1105],36,155,"rail");cylinder([x,-22,-1176],30,35,"black");cylinder([x,-22,-1195],19,8,"black");}
 for(const x of [-110,110]){cylinder([x,45,-855],20,305,"dark",.8);for(let z=-980;z<=-690;z+=58)cylinder([x,45,z],23,9,"rail");}
 // Right-sized access hatches, service rails, inspection windows, and dead running lights.
 for(let i=0;i<22;i++){
  const z=970-i*91,side=i%2?1:-1;box([side*116,55,z],[5,16,29],"dark");
  if(i%4===0)box([side*119,60,z],[2,2.7,5],"lamp");
 }
 // Cubes, cylinders and struts batched by material and geometry.
 const geom={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,12),ring:new T.TorusGeometry(1,.12,8,40),pod:new T.CylinderGeometry(1,1,1,8)};
 for(const [key,list] of batches){
  const [type,geometry]=key.split(":");
  const batch=new T.InstancedMesh(geom[geometry],materials[type],list.length);
  for(let i=0;i<list.length;i++){const {p,s,q,tint}=list[i];dummy.position.set(...p);dummy.scale.set(...s);dummy.quaternion.copy(q||new T.Quaternion());dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new T.Color(tint,tint,tint));}
  batch.computeBoundingSphere();root.add(batch);
 }
 const label=new T.Mesh(new T.PlaneGeometry(135,34),new T.MeshBasicMaterial({map:identification(),transparent:true,depthWrite:false,side:T.DoubleSide}));
 label.rotation.y=-Math.PI/2;label.position.set(-100,32,920);root.add(label);
 const markers=new T.Group();world.add(markers);markers.visible=false;
 const nodes=sitesArk.map((site,i)=>{
   const g=new T.Group();g.position.copy(site.p);markers.add(g);
   const m=new T.MeshBasicMaterial({color:site.col});
   g.add(new T.Mesh(new T.TorusGeometry(i===3?9:6,.24,6,24),m));
   g.add(new T.Mesh(new T.OctahedronGeometry(i===3?3:1.8),m));
   return g;
 });
 return (time,active,stage)=>{root.visible=markers.visible=active;if(!active)return;nodes.forEach((g,i)=>{g.visible=i===stage;g.rotation.y=time*.45;});};
}
