import * as T from "three";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
const radians=180/Math.PI;
const percent=v=>Math.round(clamp(finite(v),0,1)*100);
export function instrumentState(s,target,distance){
  const speed=Math.max(0,Math.round(finite(s?.v?.length?.())));
  const heading=(Math.round(finite(s?.yaw)*radians)%360+360)%360;
  return {speed,heading,pitch:Math.round(finite(s?.pitch)*radians),bank:Math.round(finite(s?.bank)*radians),
    throttle:percent(finite(s?.throttle)/119),boost:percent(s?.fuel),heat:percent(s?.tool?.heat),hull:Math.max(0,finite(s?.hp)),
    maxHull:s?.hullMax===3?3:5,cargo:percent(s?.ore),signals:Math.max(0,Math.min(3,finite(s?.fragments))),
    pursuit:!!s?.pursuit,assist:!!s?.guide,boosting:!!s?.boost,cutting:!!s?.tool?.firing||!!s?.scanning,
    target:String(target||"HAVEN").slice(0,24),distance:Math.max(0,Math.round(finite(distance))),seconds:Math.max(0,Math.ceil(finite(s?.limit)-finite(s?.age)))};
}
function box(g,mat,p,size,angle=0){
  const m=new T.Mesh(new T.BoxGeometry(...size),mat);
  m.position.set(...p);m.rotation.z=angle;g.add(m);return m;
}
function beam(g,mat,a,b,x,y){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
  const m=new T.Mesh(new T.BoxGeometry(x,y,delta.length()),mat);
  m.position.copy(start).add(end).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),delta.normalize());g.add(m);return m;
}
const steel=new T.MeshStandardMaterial({color:0x728594,metalness:.52,roughness:.42});
const dark=new T.MeshStandardMaterial({color:0x1c2a35,metalness:.38,roughness:.74});
const rubber=new T.MeshStandardMaterial({color:0x0a1119,roughness:.91,metalness:.1});
const bezel=new T.MeshBasicMaterial({color:0x061017});
const green=new T.MeshBasicMaterial({color:0x8fffcf}),amber=new T.MeshBasicMaterial({color:0xffb05c});
function display(parent,w,h,pos,ry=0,rx=0){
  const g=new T.Group();g.position.set(...pos);g.rotation.set(rx,ry,0);parent.add(g);
  box(g,dark,[0,0,-.017],[w+.042,h+.038,.035]);
  box(g,bezel,[0,0,.004],[w+.013,h+.012,.015]);
  const canvas=document.createElement("canvas");canvas.width=640;canvas.height=360;
  const ctx=canvas.getContext("2d"),tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;
  const screen=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,depthWrite:true}));
  screen.position.z=.014;g.add(screen);
  for(const i of [-1,1])for(const j of [-1,1]){
    const bolt=new T.Mesh(new T.CylinderGeometry(.008,.008,.005,6),steel);
    bolt.rotation.x=Math.PI/2;bolt.position.set(i*(w*.5+.01),j*(h*.5+.01),.014);g.add(bolt);
  }
  return {ctx,tex};
}
const mint="#8fffd8",muted="#88aab4",light="#edf7f4",warn="#ffc168";
function base(ctx,title,index){
  const g=ctx.createLinearGradient(0,0,0,360);g.addColorStop(0,"#071923");g.addColorStop(1,"#020a10");ctx.fillStyle=g;ctx.fillRect(0,0,640,360);
  ctx.strokeStyle="#224656";ctx.lineWidth=2;ctx.strokeRect(6,6,628,348);
  ctx.fillStyle=mint;ctx.font="600 22px monospace";ctx.fillText(title,25,40);
  ctx.fillStyle=muted;ctx.font="18px monospace";ctx.textAlign="right";ctx.fillText("VSPR / "+index,615,40);ctx.textAlign="left";
  ctx.strokeStyle="#255064";ctx.beginPath();ctx.moveTo(25,56);ctx.lineTo(615,56);ctx.stroke();
}
function meter(ctx,x,y,w,label,val,col=mint){
  ctx.font="600 19px monospace";ctx.fillStyle=muted;ctx.fillText(label,x,y);
  ctx.textAlign="right";ctx.fillStyle=val>85&&label==="HEAT"?warn:light;ctx.fillText(val+"%",x+w,y);ctx.textAlign="left";
  ctx.fillStyle="#173442";ctx.fillRect(x,y+10,w,10);ctx.fillStyle=col;ctx.fillRect(x,y+10,w*val/100,10);
}
function propulsion(ctx,v){
  base(ctx,"PROPULSION","01");ctx.fillStyle=light;ctx.font="700 83px monospace";ctx.fillText(String(v.speed).padStart(3,"0"),24,154);
  ctx.fillStyle=muted;ctx.font="600 25px monospace";ctx.fillText("m/s",202,151);
  ctx.fillStyle=v.boosting?warn:mint;ctx.font="600 22px monospace";ctx.fillText(v.boosting?"BOOST":"THRUST",350,105);
  meter(ctx,350,147,265,"THROTTLE",v.throttle);
  meter(ctx,25,211,590,"BOOST RESERVE",v.boost);
  meter(ctx,25,267,590,"HEAT",v.heat,v.heat>80?warn:mint);
  ctx.fillStyle=muted;ctx.font="18px monospace";ctx.fillText(v.assist?"GUIDANCE ON":"PILOT STEERING",25,330);
}
function nav(ctx,v){
  base(ctx,"FLIGHT VECTOR","02");
  ctx.fillStyle="#0d2933";ctx.beginPath();ctx.arc(138,164,89,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(138,164,87,0,Math.PI*2);ctx.clip();ctx.translate(138,164);ctx.rotate(-v.bank*Math.PI/180);
  const p=clamp(v.pitch,-50,50)*1.65;ctx.fillStyle="#174459";ctx.fillRect(-110,-150,220,150+p);
  ctx.fillStyle="#564534";ctx.fillRect(-110,p,220,160);ctx.strokeStyle="#a6ffdc";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-95,p);ctx.lineTo(95,p);ctx.stroke();ctx.restore();
  ctx.strokeStyle=mint;ctx.lineWidth=3;ctx.beginPath();ctx.arc(138,164,89,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(104,164);ctx.lineTo(129,164);ctx.lineTo(138,174);ctx.lineTo(147,164);ctx.lineTo(172,164);ctx.stroke();
  ctx.fillStyle=muted;ctx.font="600 20px monospace";ctx.fillText("HEADING",267,92);
  ctx.fillStyle=light;ctx.font="700 55px monospace";ctx.fillText(String(v.heading).padStart(3,"0")+"°",267,150);
  ctx.font="600 22px monospace";ctx.fillStyle=mint;ctx.fillText(v.target.toUpperCase(),267,194);
  ctx.font="600 25px monospace";ctx.fillStyle=light;ctx.fillText(v.distance>=1000?(v.distance/1000).toFixed(2)+" km":v.distance+" m",267,229);
  ctx.fillStyle=muted;ctx.font="18px monospace";ctx.fillText("ATTITUDE "+(v.pitch>=0?"+":"")+v.pitch+"°",40,296);ctx.fillText("TIME "+v.seconds+" s",331,296);
}
function systems(ctx,v){
  base(ctx,"SHIP SYSTEMS","03");
  ctx.font="600 22px monospace";ctx.fillStyle=muted;ctx.fillText("HULL",25,94);
  for(let i=0;i<v.maxHull;i++){ctx.fillStyle=i<v.hull?(v.hull<=1?warn:mint):"#183341";ctx.fillRect(24+i*52,110,43,26);}
  ctx.fillStyle=light;ctx.font="600 33px monospace";ctx.fillText(v.hull+" / "+v.maxHull,343,135);
  meter(ctx,25,200,590,v.pursuit?"SIGNALS":"CARGO",v.pursuit?Math.round(v.signals/3*100):v.cargo);
  ctx.fillStyle=v.cutting?warn:mint;ctx.font="600 23px monospace";ctx.fillText(v.cutting?"SAMPLER ACTIVE":"SAMPLER STANDBY",25,271);
  ctx.fillStyle=muted;ctx.font="18px monospace";ctx.fillText(v.hull<=1?"ECHO / HULL CRITICAL":"ECHO / FLIGHT NETWORK",25,324);
}
export function createCockpit(camera){
  const root=new T.Group();camera.add(root);
  // Black canopy lining, metal braces and bolted panel housings. All geometry
  // is original and sits in the camera-local frame, leaving the targeting view clear.
  for(const side of [-1,1]){
    beam(root,rubber,[side*.96,-.60,-1.23],[side*.67,.70,-1.13],.09,.09);
    beam(root,steel,[side*.94,-.58,-1.20],[side*.65,.70,-1.10],.026,.032);
    beam(root,green,[side*.85,-.16,-1.19],[side*.80,.08,-1.17],.008,.009);
    beam(root,dark,[side*.87,.59,-1.14],[side*.43,.65,-1.04],.075,.075);
    beam(root,steel,[side*.85,.607,-1.13],[side*.43,.66,-1.03],.018,.024);
    // Ceiling frame and external canopy edge, not a full opaque top panel.
    beam(root,rubber,[side*.43,.65,-1.04],[side*.12,.68,-.96],.064,.064);
    box(root,dark,[side*.66,-.535,-1.18],[.69,.25,.22],side*.04);
    box(root,steel,[side*.66,-.418,-1.18],[.68,.024,.2],side*.04);
    for(let j=0;j<8;j++)box(root,rubber,[side*(.43+j*.058),-.57,-.93],[.028,.025,.025]);
    // Physical switches and indicator strip around the outer edge.
    for(let j=0;j<5;j++){box(root,steel,[side*.97,-.43-j*.035,-1.02],[.028,.018,.035]);box(root,j%3===0?amber:green,[side*.97,-.43-j*.035,-.99],[.017,.008,.01]);}
  }
  box(root,rubber,[0,-.57,-1.17],[.76,.22,.25]);
  beam(root,steel,[-.38,-.46,-1.08],[.38,-.46,-1.08],.023,.024);
  const left=display(root,.44,.25,[-.55,-.345,-.94],.14,-.08),
    centre=display(root,.39,.22,[0,-.368,-.89],0,-.08),
    right=display(root,.44,.25,[.55,-.345,-.94],-.14,-.08);
  const alert=box(root,green,[0,-.24,-.895],[.15,.009,.013]);
  const cockLight=new T.PointLight(0x8fffd8,.55,2.4);cockLight.position.set(0,-.36,-.86);root.add(cockLight);
  root.visible=false;
  let last=-Infinity;
  root.userData.tick=(s,target,distance,force=false)=>{
    if(!s||!root.visible)return;
    if(!force&&s.age>=last&&s.age-last<.12)return;
    last=s.age;const v=instrumentState(s,target,distance);
    propulsion(left.ctx,v);nav(centre.ctx,v);systems(right.ctx,v);
    left.tex.needsUpdate=centre.tex.needsUpdate=right.tex.needsUpdate=true;
    alert.material=v.hull<=1||v.heat>86?amber:green;
    cockLight.color.set(v.hull<=1?0xffa45e:0x8fffd8);
  };
  return root;
}
