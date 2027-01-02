// Physical-angle sky for Haven Prime. Real model distance/radius and stellar
// direction; render in a far camera-relative layer, never a giant nearby mesh.
// Local mission coordinates remain the existing explicitly simulated sectors.
import * as T from "three";
import {units,system,body,relativeState,angularDiameter} from "./aether-system.js";
const V=T.Vector3;
const H=body("haven"),R=H.radius,star=system.star;
const epochOffset=46*60; // choose a day-side/terminator departure along the modeled orbit
export function orbitalFrame(seconds=0,orbiter="haven-prime",offset=epochOffset){
  const t=offset+seconds;
  const state=relativeState(orbiter,"haven",t);
  const sunGlobal=new V(...relativeState("aether",orbiter,t).position);
  const up=new V(...state.position).normalize();
  const forward=new V(...state.velocity).addScaledVector(up,-new V(...state.velocity).dot(up)).normalize();
  const right=new V().crossVectors(forward,up).normalize();
  const local=v=>new V(v.dot(right),v.dot(up),-v.dot(forward));
  const sun=local(sunGlobal).normalize(),sunDistance=sunGlobal.length();
  const radiusAngle=angularDiameter(H.radius,Math.hypot(...state.position))/2;
  return {seconds:t,orbiter,sun,starAngularRadius:Math.asin(star.radius/sunDistance),up,right,forward,
    distance:Math.hypot(...state.position),radiusAngle,eclipse:sun.dot(new V(0,-1,0))>Math.cos(radiusAngle)};
}
export function havenSky(scene){
  const holder=new T.Group();scene.add(holder);
  const surface=new T.TextureLoader().load("assets/haven-surface.webp"),weather=new T.TextureLoader().load("assets/haven-weather.webp");
  for(const t of [surface,weather]){t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;}
  const m=new T.ShaderMaterial({
    side:T.BackSide,transparent:true,depthWrite:false,depthTest:true,
    uniforms:{surfaceMap:{value:surface},weatherMap:{value:weather},center:{value:new V(0,-1.0666,0)},sun:{value:new V(-.4,.5,-.2).normalize()},sunAngle:{value:.006},frame:{value:new T.Matrix3()},spin:{value:0},tilt:{value:H.tilt}},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D surfaceMap,weatherMap;
      uniform vec3 center,sun;uniform float sunAngle,spin,tilt;uniform mat3 frame;
      const float PI=3.14159265359;
      vec2 mapping(vec3 n,float rotation){
        vec3 q=frame*n;
        float c=cos(tilt),s=sin(tilt);
        q=vec3(q.x,c*q.y+s*q.z,-s*q.y+c*q.z);
        float u=atan(q.y,q.x)/6.28318530718+.5+rotation;
        return vec2(fract(u),asin(clamp(q.z,-1.,1.))/PI+.5);
      }
      void main(){
        vec3 d=normalize(ray);
        float b=dot(d,center),d2=dot(center,center)-b*b;
        const float atmos=1.013;
        float disc=1.-d2,outer=atmos*atmos-d2;
        bool ground=b>0.&&disc>=0.;
        if(!ground && !(b>0.&&outer>0.)){
          // Star radius derives from the actual stellar angular diameter.
          float a=sqrt(max(0.,2.*(1.-dot(d,sun))));
          float discStar=1.-smoothstep(sunAngle*.97,sunAngle*1.04,a);
          float glow=exp(-a/max(.001,sunAngle*2.3))*.23;
          if(discStar+glow<.002)discard;
          gl_FragColor=vec4(vec3(1.,.88,.68)*(discStar+glow*.7),clamp(discStar+glow,0.,1.));return;
        }
        float edge=sqrt(max(0.,outer)),nearT=b-edge;
        vec3 nAtmo=normalize(nearT*d-center);
        float litAtmo=smoothstep(-.28,.20,dot(nAtmo,sun));
        float solarScatter=.36+.64*pow(max(0.,dot(d,sun)),3.);
        vec3 blue=mix(vec3(.10,.28,.64),vec3(.33,.76,1.),litAtmo)*litAtmo*solarScatter;
        if(!ground){
          float density=exp(-max(0.,sqrt(d2)-1.)/.0043);
          float a=clamp(density*edge*10.0,0.,.92);
          if(a<.003)discard;
          gl_FragColor=vec4(blue,a);return;
        }
        float t=b-sqrt(max(0.,disc));vec3 n=normalize(d*t-center);
        vec2 uv=mapping(n,spin),cloudUv=mapping(n,spin-.009);
        vec3 base=texture2D(surfaceMap,uv).rgb,weather=texture2D(weatherMap,cloudUv).rgb;
        float mu=dot(n,sun),daylight=smoothstep(-.035,.15,mu),ndl=max(0.,mu);
        vec3 lin=pow(base,vec3(2.15));
        float detail=texture2D(weatherMap,fract(cloudUv*vec2(31.,23.)+vec2(.13,.27))).r;
        float micro=texture2D(weatherMap,fract(cloudUv*vec2(89.,63.)+vec2(.36,.08))).r;
        float clouds=smoothstep(.12,.94,weather.r+(detail-.5)*.21+(micro-.5)*.08);
        lin*=.94+.12*texture2D(surfaceMap,fract(uv*vec2(37.,19.))).r;
        float cloudLit=pow(max(0.,mu),.52);
        // Cloud cover and warm stellar direct light; nightside has only faint reflected starlight.
        vec3 color=lin*(.004+1.02*ndl*vec3(1.04,.95,.80));
        color=mix(color,vec3(.71,.77,.84)*(.002+cloudLit*(.85+.13*detail)),clouds*.94);
        vec3 halfDir=normalize(sun-d);
        float spec=pow(max(0.,dot(n,halfDir)),90.)*weather.g*(1.-clouds)*daylight*.68;
        color+=vec3(1.,.82,.59)*spec;
        float limb=pow(1.-clamp(-dot(n,d),0.,1.),4.0);
        float haze=limb*mix(.012,.30,daylight);
        color+=vec3(.036,.16,.38)*haze+vec3(.012,.055,.15)*limb*litAtmo;
        color=mix(color,vec3(.13,.31,.62)*litAtmo,limb*.28*litAtmo);
        // Convert approximate scene-linear values to display RGB.
        gl_FragColor=vec4(pow(clamp(color,0.,1.),vec3(1./2.15)),1.);
      }`
  });
  const dome=new T.Mesh(new T.SphereGeometry(17900,48,32),m);
  dome.frustumCulled=false;dome.renderOrder=-3;holder.add(dome);
  let frame=null,epochSecond=-1e9,lastOrbiter=null;
  return {
    tick(cam,clock,origin,visible=true,orbiter="haven-prime",offset=epochOffset){
      holder.visible=visible;if(!visible)return null;
      // Ephemerides need only one update per second; local camera parallax remains per frame.
      if(!frame||lastOrbiter!==orbiter||Math.abs(clock-epochSecond)>.75){frame=orbitalFrame(clock,orbiter,offset);epochSecond=clock;lastOrbiter=orbiter;}
      holder.position.copy(cam.position);
      m.uniforms.center.value.set(origin.x-cam.position.x,origin.y-cam.position.y-frame.distance,origin.z-cam.position.z).multiplyScalar(1/R);
      m.uniforms.sun.value.copy(frame.sun);
      m.uniforms.sunAngle.value=frame.starAngularRadius;
      const {right,up,forward}=frame;
      m.uniforms.frame.value.set(right.x,up.x,-forward.x,right.y,up.y,-forward.y,right.z,up.z,-forward.z);
      m.uniforms.spin.value=(frame.seconds/H.rotation)%1;
      return frame;
    }
  };
}
