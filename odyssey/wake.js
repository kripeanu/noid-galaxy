import * as T from 'three';
import {V,group,mesh,halo,rng,clamp,tau,rockShape,rockMat} from './art.js';

import {track} from './expedition.js';
export function createComet(world){
  const base=group(world),rng1=rng(781);
  const nucleus=mesh(base,rockShape(7,17),rockMat);nucleus.scale.set(61,42,51);
  halo(base,0,0,0,780,0x22ffa8,.95);
  halo(base,28,0,12,320,0xbaffff,1.2);
  const dust=new T.BufferGeometry(),points=[],colors=[],sizes=[];
  for(let i=0;i<15500;i++){
    const u=rng1()**1.55, d=2380*u,angle=tau*rng1();
    const ion=i%4===0, spread=(ion?12+u*55:18+u*220)*rng1()**.7;
    points.push(-d,.095*d+Math.cos(angle)*spread,
      (ion?.24*d:.00037*d*d)+Math.sin(angle)*spread);
    const v=(1-u)**1.4*(.35+rng1()*.65);
    colors.push(.19*v,(ion?.6:1)*v,(ion?1:.65)*v);
    sizes.push(ion?1+rng1()*4:1+rng1()**5*21);
  }
  for(const [key,data,n] of [['position',points,3],['color',colors,3],['radius',sizes,1]])
    dust.setAttribute(key,new T.Float32BufferAttribute(data,n));
  const mat=new T.ShaderMaterial({
    uniforms:{age:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float age; attribute vec3 color;attribute float radius;varying vec3 tint;
    void main(){vec3 p=position;p.y+=sin(age*1.4+p.z*.033+p.x*.021)*12.;
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(radius*1100./max(-v.z,1.),1.,70.);
    tint=color*smoothstep(0.,220.,-v.z)*(.78+.22*sin(age*3.+p.y));}`,
    fragmentShader:`varying vec3 tint;void main(){float f=max(0.,1.-length(gl_PointCoord-.5)*2.);
      gl_FragColor=vec4(tint,f*f*.47);}`
  });
  base.add(new T.Points(dust,mat));
  const trail=[];
  for(let i=0;i<3;i++){
    const beacon=group(world);
    const cyan=new T.MeshBasicMaterial({color:0x78ffe5});
    const chrome=new T.MeshStandardMaterial({color:0x77bada,metalness:.56,roughness:.33,flatShading:true});
    const shell=mesh(beacon,new T.OctahedronGeometry(6),chrome);
    shell.scale.y=1.64;
    mesh(beacon,new T.OctahedronGeometry(7.5),new T.MeshBasicMaterial({color:0x7cfff1,wireframe:true})).scale.y=1.62;
    const ring=mesh(beacon,new T.TorusGeometry(11,.17,5,48),cyan);
    ring.rotation.x=1.23;
    halo(beacon,0,0,0,60,0x3fffea,.84);
    trail.push(beacon);
  }
  return (s)=>{
    const t=s?.age||0;
    base.visible=!!s;
    track(t,3,base.position);
    mat.uniforms.age.value=t;
    nucleus.rotation.set(.04*t,-.075*t,.34);
    trail.forEach((a,i)=>{
      a.visible=!!s?.pursuit && i>=s.fragments;
      track(t,i,a.position);
      a.rotation.set(.45*Math.sin(t+i),t*.82,.22*Math.cos(t));
      a.scale.setScalar(s?.scanning&&s.fragments===i?1+.2*Math.sin(t*11):1);
    });
  };
}
// Cosmetic ribbon in world space. Break the path between flights.
export function aurora(world){
  const history=[],lines=[];
  for(const k of [-1,1]){
    const geo=new T.BufferGeometry(),pos=new Float32Array(48*3),rgb=[];
    for(let i=0;i<48;i++){
      const u=(1-i/48)**2;
      rgb.push(.07*u,u,u*(.58+i/38));
    }
    geo.setAttribute("position", new T.BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    const line=new T.Line(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    line.frustumCulled=false;world.add(line);lines.push({line,pos,k});
  }
  return (s,pod)=>{
    if(!s)history.length=0;
    else if(!history.length||s.age-history[0].t>.019){
      history.unshift({p:s.p.clone(),v:new V(1,0,0).applyQuaternion(pod.quaternion),t:s.age});
      history.length=Math.min(48,history.length);
    }
    for(const {line,pos,k} of lines){
      line.visible=!!s;
      if(!s)continue;
      history.forEach(({p,v},i)=>p.clone().addScaledVector(v,k*4.68).toArray(pos,i*3));
      line.geometry.setDrawRange(0,history.length);
      line.geometry.attributes.position.needsUpdate=true;
    }
  };
}
