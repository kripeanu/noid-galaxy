// Reversible pilot profiles. Default assisted guidance preserves the existing
// training routes. The inertial profile is a bounded local game model, not an
// orbital mechanics simulator. Inputs are combined and normalized before use.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const val=x=>Number.isFinite(x)?x:0;
const axis=x=>clamp(val(x),-1,1);
const key=(keys,k)=>Number(!!keys[k]);
export const defaultPilot=Object.freeze({mode:"assisted",sensitivity:1,invertPitch:false,reducedMotion:false});
export function sanitizePilot(p={}){
  return {mode:p.mode==="inertial"?"inertial":"assisted",
    sensitivity:clamp(Number.isFinite(p.sensitivity)?p.sensitivity:1,.6,1.6),
    invertPitch:p.invertPitch===true,reducedMotion:p.reducedMotion===true};
}
export function readPilot(storage){try{return sanitizePilot(JSON.parse(storage.getItem("noid-pilot-v1")||"{}"));}catch{return {...defaultPilot};}}
export function savePilot(storage,p){try{storage.setItem("noid-pilot-v1",JSON.stringify(sanitizePilot(p)));}catch{}}
export function deadzone(x,zone=.16){x=axis(x);const a=Math.abs(x);if(a<=zone)return 0;return Math.sign(x)*((a-zone)/(1-zone))**1.35;}
export function neutralPad(){return {yaw:0,pitch:0,strafe:0,lift:0,roll:0,throttle:0,boost:false,brake:false,cut:false,align:false,camera:false,pause:false};}
export function standardPad(g){
  if(!g||g.connected===false||g.mapping!=="standard")return neutralPad();
  const a=i=>deadzone(g.axes?.[i]),b=i=>!!g.buttons?.[i]?.pressed,t=i=>val(g.buttons?.[i]?.value)>.45||b(i);
  return {yaw:a(0),pitch:-a(1),strafe:a(2),lift:-a(3),roll:Number(b(15))-Number(b(14)),
    throttle:Number(b(5))-Number(b(4)),boost:t(7),brake:t(6)||b(1),cut:b(0),align:b(2),camera:b(3),pause:b(9)};
}
export function padNeutral(p){
  return !["yaw","pitch","strafe","lift","roll","throttle"].some(k=>Math.abs(val(p[k]))>.025)&&
    !["boost","brake","cut","align","camera","pause"].some(k=>p[k]);
}
export function resolveInput(keys={},joy={},pad=neutralPad(),prefs=defaultPilot){
  const cfg=sanitizePilot(prefs),digitalYaw=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));
  const digitalPitch=key(keys,"ArrowUp")-key(keys,"ArrowDown");
  const yaw=axis((digitalYaw+val(joy.x)+val(pad.yaw))*cfg.sensitivity);
  // Pitch inversion applies to analog inputs only; up/down keyboard labels stay literal.
  const pitch=axis((digitalPitch+(-val(joy.y)+val(pad.pitch))*(cfg.invertPitch?-1:1))*cfg.sensitivity);
  const brake=!!keys.Space||!!pad.brake;
  return {yaw,pitch,strafe:axis(key(keys,"KeyE")-key(keys,"KeyQ")+val(pad.strafe)),
    lift:axis(key(keys,"KeyT")-key(keys,"KeyG")+val(pad.lift)),
    roll:axis(key(keys,"KeyV")-key(keys,"KeyZ")+val(pad.roll)),
    throttle:axis(key(keys,"KeyW")-key(keys,"KeyS")+val(pad.throttle)),
    reverse:!!keys.KeyB,boost:!brake&&(!!keys.ShiftLeft||!!keys.ShiftRight||!!pad.boost),
    brake,cut:!!keys.KeyX||!!pad.cut,steering:Math.abs(yaw)>.04||Math.abs(pitch)>.04};
}
export function approachAxis(previous,target,dt,response=13){
  return target+(previous-target)*Math.exp(-Math.max(0,dt)*response);
}
export function inertialVelocity(v,basis,input,throttle,dt,boosting=false){
  const step=Math.max(0,dt);
  if(input.brake)return v.map(a=>a*Math.exp(-5.5*step));
  const thrust=input.reverse?-18:boosting?42:24*clamp(throttle/119,0,1);
  const next=v.map((n,i)=>n+(basis.forward[i]*thrust+basis.right[i]*input.strafe*19+basis.up[i]*input.lift*19)*step);
  const mag=Math.hypot(...next),cap=240;
  return mag>cap?next.map(a=>a*cap/mag):next;
}
