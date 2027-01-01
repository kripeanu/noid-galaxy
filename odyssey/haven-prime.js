import * as T from "three";
import {group, mesh, hoop, basic, metal, halo, tau, rng} from "./art.js";

// Repeat the machinery in a handful of draw calls.
function fabric(root){
  const batches=new Map(), unit=new T.BoxGeometry();
  function panel(m,x,y,z,w,h,d,angle=0){
    const transform=new T.Object3D();
    transform.position.set(x,y,z);
    transform.rotation.z=angle;
    transform.scale.set(w,h,d);
    transform.updateMatrix();
    if(!batches.has(m)) batches.set(m,[]);
    batches.get(m).push(transform.matrix);
  }
  function assemble(){
    for(const [m,matrices] of batches){
      const parts=new T.InstancedMesh(unit,m,matrices.length);
      matrices.forEach((a,i)=>parts.setMatrixAt(i,a));
      root.add(parts);
    }
  }
  return {panel,assemble};
}
function crest(root){
  const sheet=document.createElement("canvas");
  sheet.width=1536;sheet.height=384;
  const c=sheet.getContext("2d");
  c.fillStyle="#06141c";c.fillRect(0,0,1536,384);
  c.lineWidth=18;c.strokeStyle="#61ffc2";
  c.beginPath();c.arc(200,192,137,0,tau);c.stroke();
  c.beginPath();c.moveTo(148,154);c.lineTo(205,104);c.lineTo(205,269);
  c.moveTo(146,269);c.lineTo(263,269);c.stroke();
  c.fillStyle="#eeffff";c.font="bold 200px Arial,sans-serif";c.fillText("Parano1d",420,221);
  c.fillStyle="#7bfada";c.font="52px monospace";c.fillText("H A V E N   /   P R I M E",429,315);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  const sign=mesh(root,new T.PlaneGeometry(84,21),new T.MeshBasicMaterial({map}),0,34,-38);
  sign.rotation.y=Math.PI;
}
export function havenPrime(parent){
  const base=group(parent), wheel=group(base);
  const dark=metal(0x243046),alloy=metal(0x9eaabd),white=metal(0xd8e3eb),
    black=metal(0x101523),green=basic(0x6affd0),lamp=basic(0xccefff),gold=basic(0xffb45e);
  const random=rng(329),fixed=fabric(base),rot=fabric(wheel);
  const p=fixed.panel;
  for(const [r,w,m] of [[127,9,dark],[116,1.3,alloy],[137,1,green],[147,2,alloy],[83,4,dark],[87,.6,gold],[56,6,alloy],[48,.8,green]])
    hoop(wheel,r,w,m);
  for(let i=0;i<96;i++){
    const a=tau*i/96,co=Math.cos(a),si=Math.sin(a);
    function plate(m,r,z,w,h,d,offset=0){
      rot.panel(m,r*co-offset*si,r*si+offset*co,z,w,h,d,a);
    }
    if(i%12===0){
      plate(dark,100,0,119,11,14);
      plate(alloy,101,-8,100,6,4);
      plate(green,101,-10.2,94,.8,1);
      plate(white,153,1,22,19,28);
      plate(black,155,-14,13,13,3);
      plate(gold,155,-16,2,11,1);
      halo(wheel,155*co,155*si,-17,26,0xff983a,.85);
    }else{
      const d=15+random()*10;
      plate(i%4?alloy:white,127,0,18,7.6,d);
      plate(black,127,-d/2,14,5,2);
      for(let j=-2;j<=2;j++)plate(random()<.18?gold:lamp,127+j*2,-d/2-1.2,.74,3,.45);
    }
    plate(i%3?alloy:dark,84,0,7,4.8,10);
    plate(lamp,84,-5.2,1,3,.5);
  }
  for(const side of [-1,1]){
    p(alloy,side*45,0,0,10,92,65);
    p(dark,side*45,0,-34,8,89,4);
    p(green,side*45,0,-36.5,1,76,1);
    p(dark,side*28,0,27,8,42,112);
    for(let j=0;j<17;j++){
      const z=78-7*j;
      p(j%3?dark:alloy,side*24,0,z,3,40,6.4);
      p(black,side*22,0,z,1,26,5);
      p(j%4?lamp:gold,side*21,10,z,1,1,4);
      p(alloy,side*20,-7,z,7,2,6);
      p(green,side*15,-6,z,2,.3,4);
      p(lamp,side*7,-5.8,z,.42,.24,4);
      p(dark,side*10,18,z,23,3,6.8);
      p(lamp,side*10,16,z,9,.33,.8);
    }
    for(let j=0;j<10;j++){
      const z=-41-j*6;
      p(dark,side*14,-8,z,28,3,5.85);
      p(green,side*7,-6.3,z,.6,.3,4);
      p(gold,side*26,-6,z,1,.5,1);
    }
    for(let i=0;i<4;i++)halo(base,side*20,10,-35+i*28,12,0x72fff9,.7);
    p(alloy,0,side*35,9,84,27,84);
  }
  p(dark,0,-8,22,46,4,127);
  p(black,0,34,-35,85,22,5);
  p(green,0,21,-36,80,1,2);
  for(const z of [-35,26,65]){
    const light=new T.PointLight(0x80eaff,390,51);
    light.position.set(0,11,z);base.add(light);
  }
  crest(base);rot.assemble();fixed.assemble();
  return {base,tick(t){wheel.rotation.z=t*.034;}};
}
export function canopy(camera){
  const g=group(camera),steel=metal(0x35445a),glass=basic(0x09131f),led=basic(0x78ffe3);
  const {panel:p,assemble}=fabric(g);
  for(const k of [-1,1]){
    p(glass,k*.64,0,-1,.06,1.6,.08,k*.39);
    p(steel,k*.60,0,-1,.018,1.6,.07,k*.39);
    p(led,k*.58,.07,-1,.004,.36,.055,k*.39);
    p(glass,k*.47,-.44,-1,.86,.16,.09,k*.18);
    p(steel,k*.47,-.36,-1,.86,.02,.09,k*.18);
    for(let j=0;j<11;j++)p(j<8?led:steel,k*(.35+.019*j),-.396+.0035*j,-.945,.012,.022,.01);
  }
  p(glass,0,-.49,-1,.65,.14,.1);
  p(led,0,-.42,-.94,.23,.004,.01);
  assemble();g.visible=false;return g;
}
