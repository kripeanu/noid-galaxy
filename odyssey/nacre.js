// Fictional Nacre science expedition. Distances in the local sector are metres;
// transfer is explicitly time-compressed, not a claim of realistic propulsion.
import * as T from "three";
import {body,relativeState,units} from "./aether-system.js";
export const nacreId=8, sampleId=9, relayId=10;
const V=T.Vector3, moon=body("nacre"), giant=body("aureon"), star=body("aether");
export const altitude=4800;
export const nacreEpoch=units.day*5.6;
export const moonCenter=new V(0,-moon.radius-altitude,0);
export function surfaceClearance(position){return position.distanceTo(moonCenter)-moon.radius;}
export const sitesNacre=[
  {name:"Plume edge · spectrometer",p:new V(-130,35,-1050),col:"#a1eaff"},
  {name:"Plume core · ice grains",p:new V(280,65,-2130),col:"#f5dfad"},
  {name:"Nacre transfer beacon",p:new V(0,0,0),col:"#81ffcb"}
];
export function transferAU(seconds=0){return Math.hypot(...relativeState("nacre","haven-prime",nacreEpoch+seconds).position)/units.AU;}
export function nacreFrame(seconds=0){
  const t=nacreEpoch+seconds;
  const g=new V(...relativeState("aureon","nacre",t).position);
  const toward=g.clone().normalize();
  // A high southern latitude over the fictional active fissures, positioned
  // on the illuminated side while Aureon remains above the local horizon.
  const solar=new V(...relativeState("aether","nacre",t).position).normalize();
  const cross=new V().crossVectors(toward,new V(0,0,-1)).normalize();
  const south=new V(0,0,-1).addScaledVector(toward,.225).addScaledVector(cross,.52*Math.sign(solar.dot(cross))).normalize();
  const forward=toward.clone().addScaledVector(south,-toward.dot(south)).normalize();
  const right=new V().crossVectors(forward,south).normalize();
  const local=v=>new V(v.dot(right),v.dot(south),-v.dot(forward));
  const center=local(g).add(new V(0,-moon.radius-altitude,0));
  const s=new V(...relativeState("aether","nacre",t).position);
  const sun=local(s).normalize();
  // Fictional equatorial ring plane, tilted from the moon's orbit.
  const ringNormal=local(new V(.34,.28,.898).normalize()).normalize();
  return {sun,starAngularRadius:Math.asin(star.radius/s.length()),center,ringNormal,
    eclipse:sun.y < -Math.sqrt(1-(moon.radius/(moon.radius+altitude))**2),seconds:t};
}
export function sampleStep(s,dt,distance,facing,held){
  const valid=distance>=36&&distance<=145&&facing>.86&&s.v.length()<46;
  s.scanning=!!(valid&&held);
  if(s.scanning)s.lock+=dt;else s.lock=Math.max(0,s.lock-dt*.75);
  if(s.lock<2.6)return false;
  s.lock=0;s.scanning=false;s.fragments++;s.ore=s.fragments/2;return true;
}
export function nacreSky(scene){
  const holder=new T.Group();scene.add(holder);holder.visible=false;
  const uniforms={moon:{value:new V()},planet:{value:new V()},sun:{value:new V()},ringN:{value:new V()},angle:{value:.001}};
  const mat=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms,
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 ray;uniform vec3 moon,planet,sun,ringN;uniform float angle;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
    float fbm(vec2 p){return noise(p)*.50+noise(p*2.13+5.)*.26+noise(p*4.37+21.)*.14+noise(p*9.1+3.)*.07;}
    float craters(vec2 p){
      vec2 cell=floor(p),f=fract(p);float v=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 k=vec2(float(i),float(j)),id=cell+k;
        vec2 o=vec2(hash(id),hash(id+13.7));
        float r=length(k+o-f),radius=.12+.29*hash(id+31.2);
        float rim=exp(-pow((r-radius)/(.042+radius*.06),2.));
        float bowl=1.-smoothstep(radius*.68,radius*.95,r);
        v+=rim*.19-bowl*.12;
      }return v;
    }
    float hit(vec3 d,vec3 c){float b=dot(d,c),q=1.-dot(c,c)+b*b;return b>0.&&q>=0.?b-sqrt(q):-1.;}
    void main(){
      vec3 d=normalize(ray);float m=hit(d,moon),g=hit(d,planet);
      if(m>=0.){
        vec3 n=normalize(d*m-moon);
        vec2 uv=n.xz*3.2;
        float large=fbm(uv*12.),fine=fbm(uv*93.),micro=noise(uv*470.);
        float fissure=1.-smoothstep(.018,.070,abs(sin(uv.x*23.+uv.y*17.+large*15.+fine*3.)));
        float cr=craters(uv*46.)+craters(uv*127.)*.6;
        float rough=large*.32+fine*.19+micro*.09+cr;
        vec3 base=mix(vec3(.20,.33,.43),vec3(.70,.83,.91),clamp(rough+.28,0.,1.));
        base*=1.-fissure*.27;
        float lit=max(0.,dot(n,sun)),bump=(noise(uv*190.+vec2(.01,0.))-noise(uv*190.-vec2(.01,0.)))*.11;
        vec3 col=base*(.045+pow(max(0.,lit+bump),.58)*.92);
        gl_FragColor=vec4(col,1.);return;
      }
      float rn=dot(d,ringN);float tr=abs(rn)>.00001?dot(planet,ringN)/rn:-1.;
      vec3 rp=d*tr-planet;float r=length(rp);bool ring=tr>0.&&r>1.24&&r<2.27;
      float ringGap=1.-smoothstep(.012,.028,abs(r-1.78));
      float ringBands=.56+.13*sin(r*63.+3.*noise(vec2(r*19.,1.)))+.12*noise(vec2(r*155.,2.))+.13*sin(r*348.)+.045*sin(r*893.);
      float a=clamp(ringBands*(1.-ringGap*.94),.025,.9);
      float shadow=hit(sun,-rp)>=0.? .07:1.;
      vec3 ringColor=mix(vec3(.36,.40,.43),vec3(.90,.77,.57),clamp(ringBands,0.,1.))*(.15+.85*sqrt(abs(dot(ringN,sun))))*shadow;
      vec3 col=vec3(0.);float opacity=0.;
      if(g>=0.){
        vec3 n=normalize(d*g-planet);
        float lat=dot(n,ringN),lon=atan(n.z,n.x),flow=fbm(vec2(lon*7.,lat*18.));
        float bands=.54+.23*sin(lat*43.+flow*3.)+.10*sin(lat*117.+flow*5.);
        vec3 base=mix(vec3(.37,.27,.19),vec3(.88,.76,.55),clamp(bands+.12*flow,0.,1.));
        float lit=max(0.,dot(n,sun)),limb=pow(1.-max(0.,-dot(n,d)),4.);
        float shade=1.;float rs=dot(sun,ringN);if(abs(rs)>.001){float t=-dot(n,ringN)/rs;float z=length(n+sun*t);if(t>0.&&z>1.24&&z<2.27)shade=.43;}
        col=base*(.018+shade*pow(lit,.65)) + vec3(.28,.18,.10)*limb*lit*.31;opacity=1.;
      }
      if(ring&&(g<0.||tr<g)){col=mix(col,ringColor,opacity>0.?a:1.);opacity=opacity>0.?1.:a;}
      if(opacity==0.){float a=sqrt(max(0.,2.*(1.-dot(d,sun))));float s=1.-smoothstep(angle*.92,angle*1.06,a);if(s<.002)discard;col=vec3(1.,.90,.72);opacity=s;}
      gl_FragColor=vec4(col,opacity);
    }`});
  const dome=new T.Mesh(new T.SphereGeometry(17800,48,32),mat);dome.frustumCulled=false;dome.renderOrder=-3;holder.add(dome);
  let frame,stamp=-1e9;
  return {tick(cam,time,visible){holder.visible=visible;if(!visible)return null;
    if(!frame||Math.abs(time-stamp)>1){frame=nacreFrame(time);stamp=time;}
    holder.position.copy(cam.position);
    uniforms.moon.value.copy(moonCenter).sub(cam.position).multiplyScalar(1/moon.radius);
    uniforms.planet.value.copy(frame.center).sub(cam.position).multiplyScalar(1/giant.radius);
    uniforms.sun.value.copy(frame.sun);uniforms.ringN.value.copy(frame.ringNormal);uniforms.angle.value=frame.starAngularRadius;
    return frame;
  }};
}
// Ascending ice particles in a broad fictional south-polar jet; local points
// reach the sampling corridor. No solid ring/atmosphere is implied.
export function nacrePlume(world){
  const root=new T.Group();world.add(root);root.visible=false;
  const count=5400, points=new Float32Array(count*3), seeds=new Float32Array(count*3);
  let r=3471;const random=()=>((r=Math.imul(r,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<seeds.length;i++)seeds[i]=random();
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(points,3));
  const p=new T.Points(geo,new T.PointsMaterial({color:0xc2eaff,size:2.8,transparent:true,opacity:.37,depthWrite:false,blending:T.AdditiveBlending}));p.frustumCulled=false;root.add(p);
  const hazeGeo=new T.BufferGeometry();hazeGeo.setAttribute("position",geo.attributes.position);hazeGeo.setDrawRange(0,900);
  const haze=new T.Points(hazeGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{pixels:{value:720}},
    vertexShader:`uniform float pixels;varying float opacity;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(95.*pixels/max(-v.z,1.),1.,100.);opacity=.055*smoothstep(14.,180.,-v.z);}`,
    fragmentShader:`varying float opacity;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*(1.-smoothstep(.75,1.,r));gl_FragColor=vec4(.38,.61,.76,a*opacity);}`
  }));haze.frustumCulled=false;root.add(haze);
  const marks=[];
  for(const site of sitesNacre){
    const beacon=new T.Group();beacon.position.copy(site.p);root.add(beacon);
    const ring=new T.Mesh(new T.TorusGeometry(9,.25,8,32),new T.MeshBasicMaterial({color:site.col}));beacon.add(ring);
    const core=new T.Mesh(new T.OctahedronGeometry(2.2),new T.MeshBasicMaterial({color:site.col}));beacon.add(core);
    marks.push(beacon);
  }
  return (time,active,stage)=>{root.visible=active;haze.material.uniforms.pixels.value=Math.min(1100,innerHeight*devicePixelRatio);if(!active)return;for(let i=0;i<count;i++){const k=i*3,phase=(seeds[k]+time*.026)%1,az=seeds[k+1]*Math.PI*2,w=seeds[k+2]*phase*phase*640;
    points[k]=60+Math.cos(az)*w;points[k+1]=-altitude+phase*5900;points[k+2]=-1770+Math.sin(az)*w;}
    geo.attributes.position.needsUpdate=true;marks.forEach((b,i)=>{b.visible=i===stage;b.rotation.y=time*.6;});};
}
