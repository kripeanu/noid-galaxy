import * as T from "three";
import { craft, colors } from "./ship.js";
export const V = T.Vector3,
  pi = Math.PI,
  tau = 2 * pi,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
import { rng } from "./random.js";
export { rng };
const R = rng(3471);
export const mesh = (p, g, m, x = 0, y = 0, z = 0) => {
  let a = new T.Mesh(g, m);
  a.position.set(x, y, z);
  p.add(a);
  return a;
};
const unit = new T.BoxGeometry();
const box = (p, m, x, y, z, w, h, d) => {
  const b = mesh(p, unit, m, x, y, z);
  b.scale.set(w, h, d);
  return b;
};
export function group(p, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
export const basic = (color) => new T.MeshBasicMaterial({ color }),
  metal = (color) =>
    new T.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.4 });
export function hoop(p, r, w, m, z = 0) {
  return mesh(p, new T.TorusGeometry(r, w, 6, 96), m, 0, 0, z);
}
function disk() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let [f, a] of [
    [0, 1],
    [0.09, 0.86],
    [0.19, 0.4],
    [0.41, 0.125],
    [0.69, 0.038],
    [1, 0],
  ])
    grad.addColorStop(f, "rgba(255,255,255," + a + ")");
  c.fillStyle = grad;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
const haze = disk();
export function halo(p, x, y, z, r, col, k = 1) {
  const m = new T.SpriteMaterial({
    map: haze,
    color: col,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: k,
  });
  const a = new T.Sprite(m);
  p.add(a);
  a.position.set(x, y, z);
  a.scale.setScalar(r);
  return a;
}
export function vesper(p, paint) {
  const a = craft(paint);
  p.add(a);
  const engines = [];
  for (let i of [-1, 0, 1]) {
    const x = i * 2.856,
      z = i === 0 ? 4.54 : 4.82,
      y = i === 0 ? 0.19 : 0.056;
    for (let j = 0; j < 4; j++) {
      const ring = hoop(
        a,
        0.54 - j * 0.079,
        0.055,
        j < 2 ? metal(j ? "#223346" : "#97b7cb") : basic(colors[paint]),
      );
      ring.position.set(x, y, z + j * 0.055);
    }
    mesh(a, new T.CircleGeometry(0.315, 24), basic("#ffffff"), x, y, z + 0.2);
    const flame = group(a, x, y, z + 0.11);
    for (let j = 0; j < 3; j++) {
      const plume = mesh(
        flame,
        new T.ConeGeometry(0.335 - j * 0.09, 1, 14, 1, true),
        new T.MeshBasicMaterial({
          color: j === 2 ? "#ffffff" : colors[paint],
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          opacity: [0.26, 0.56, 0.96][j],
        }),
      );
      plume.rotation.x = pi / 2;
      plume.scale.y = 1 - j * 0.25;
      plume.position.z = plume.scale.y * 0.5;
    }
    const bloom = halo(a, x, y, z + 0.29, 4.8, colors[paint], 0.94);
    engines.push({ flame, bloom });
  }
  a.userData.fire = (t, v) =>
    engines.forEach(({ flame, bloom }, i) => {
      flame.scale.z = (0.51 + v * 5.6) * (1 + 0.09 * Math.sin(t * 39 + i * 3));
      bloom.material.opacity = 0.63 + 0.53 * v + 0.05 * Math.sin(t * 37 + i);
    });
  return a;
}
const uvVert =
  "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const hash = `
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise2(vec2 p){vec2 i=floor(p), d=fract(p);d=d*d*(3.-2.*d);return mix(mix(hash(i),hash(i+vec2(1,0)),d.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),d.x),d.y);}
float fbm(vec2 p){float f=.0;float k=.55;for(int i=0;i<5;i++){ f+=k*noise2(p);p=mat2(1.71,1.2,-1.2,1.71)*p+9.;k*=.51;}return f;}`;
export function singularity(p, size) {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader: uvVert,
    fragmentShader: `
 varying vec2 vUv;uniform float time;
 ${hash}
 void main(){
 vec2 p=(vUv-.5)*8.;
 p=mat2(.968,.251,-.251,.968)*p;
 float r=length(p),a=atan(p.y,p.x);
 float d=abs(r-1.);
 float rim=exp(-d*86.)*2.+exp(-d*13.)*.56;
 float orbit=fbm(vec2(r*61.,3.*sin(a-time*.67)))+.38*noise2(vec2(130.*r+time,a*11.));
 float bend=p.y+.105*exp(-abs(p.x)*.85);
 float h=abs(bend);
 float pulse=fbm(vec2(p.x*2.-time*1.4,h*39.+.5*sin(p.x+time)))+.35*noise2(vec2(p.x*4.-time*5.,h*125.));
 float glow=(.45+.8*pulse)*exp(-h*5.)+exp(-h*51.)*1.8;
 glow*=1.-smoothstep(.85,3.5,abs(p.x));
 float jet=glow*(.3+1.22*pulse)*(.75+.25*sin(169.*h+3.*pulse));
 float ring=(.28+1.1*orbit)*rim*(.32+.68*smoothstep(-.95,.5,p.y));
 float outside=smoothstep(.98,1.,r);
 float alpha= (1.-smoothstep(1.02,1.10,r));
 float mist=outside*exp(-d*1.7)*(.3+.47*orbit)+.16*exp(-abs(p.y)*4.)*(1.-smoothstep(1.3,3.6,abs(p.x)));
 float intensity=jet+ring+mist;
 vec3 tint=mix(vec3(.39,.23,1.),vec3(1.,.32,.084),smoothstep(-1.7,1.6,p.x));
 vec3 col=vec3(.004,.002,.021)+tint*intensity+vec3(.41,.46,.49)*pow(intensity,2.4)+vec3(.65,.39,.96)*exp(-d*165.);
 float opacity=clamp(alpha+intensity*1.38,0.,1.)*(1.-smoothstep(3.55,3.97,r));
 gl_FragColor=vec4(col/max(.045,opacity),opacity);
 }`,
  });
  const hole = mesh(p, new T.PlaneGeometry(8 * size, 8 * size), m);
  hole.renderOrder = -2;
  hole.userData.tick = (cam, t) => {
    hole.quaternion.copy(cam.quaternion);
    m.uniforms.time.value = t;
  };
  return hole;
}
export function space(scene) {
  const sky = group(scene),
    tex = new T.TextureLoader().load("assets/deep-space.webp");
  tex.wrapS = T.MirroredRepeatWrapping;
  tex.wrapT = T.MirroredRepeatWrapping;
  const dome = mesh(
    sky,
    new T.SphereGeometry(19000, 40, 28),
    new T.ShaderMaterial({
      uniforms: { map: { value: tex }, hazeGain:{value:1} },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: uvVert,
      fragmentShader: `
 varying vec2 vUv;uniform sampler2D map;uniform float hazeGain;
 void main(){
 vec3 a=texture2D(map,vec2(vUv.x*4.0+.04,clamp(vUv.y*1.72-.33,.04,.96))).rgb;
 vec3 b=texture2D(map,vUv*vec2(6.0,-3.7)+.24).bgr;
 float band=smoothstep(.13,.31,min(vUv.y,1.-vUv.y));
 gl_FragColor=vec4((a*vec3(.40,.40,.49)+b*.025)*band*hazeGain+vec3(.001,.002,.007)+vec3(.004,.004,.01)*(1.-band),1.);
 }`,
    }),
  );
  dome.renderOrder = -5;
  const stars = [],
    tint = [];
  for (let i = 0; i < 6500; i++) {
    const z=R()*2-1,a=R()*tau,rad=Math.sqrt(1-z*z);
    let p=new V(rad*Math.cos(a),z,rad*Math.sin(a)).multiplyScalar(10600);
    stars.push(...p.toArray());
    let b = 0.18 + R() ** 4 * 0.9;
    tint.push(b * 0.82, b * 0.9, b);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  const sparkles=new T.Points(geo,new T.PointsMaterial({
    size:1.15,sizeAttenuation:false,vertexColors:true,transparent:true,
    opacity:.82,depthWrite:false,blending:T.AdditiveBlending,
  }));
  sparkles.renderOrder=-4;sky.add(sparkles);
  // Aether is the sole directional star. A restrained cool hemisphere term
  // stands in for scattered planet/cabin light, not three arbitrary suns.
  const ambient=new T.HemisphereLight(0xb2c9e1,0x53637b,.70);
  const key=new T.DirectionalLight(0xffe2b5,2.6),bounce=new T.DirectionalLight(0x86b9e2,.5);
  scene.add(ambient,key,bounce);
  bounce.position.set(0,-1,0);
  return (cam,t,orbital)=>{
    sky.position.copy(cam.position);
    dome.material.uniforms.hazeGain.value=orbital?.orbiter==="silent-ark"?.31:1;
    if(orbital){
      key.position.copy(orbital.sun);
      key.intensity=orbital.eclipse?.10:2.6;
      ambient.intensity=orbital.eclipse?.54:.72;
      bounce.intensity=orbital.eclipse?.13:.52;
    }
  };

}
function planet(p, r, style, x, y, z) {
  const holder = group(p, x, y, z);
  holder.rotation.z = style ? -0.38 : 0.36;
  const globe = mesh(
    holder,
    new T.SphereGeometry(r, 64, 48),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 norm;varying vec3 point;varying vec3 loc;
 void main(){norm=mat3(modelMatrix)*normal;point=(modelMatrix*vec4(position,1.)).xyz;loc=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 norm;varying vec3 point;varying vec3 loc;
  ${hash}
  void main(){
   vec3 n=normalize(norm);float light=max(0.,dot(n,normalize(vec3(-.9,.5,-.23))));
   float limb=pow(1.-max(0.,dot(n,normalize(cameraPosition-point))),3.);
   vec2 u=vec2(loc.x+.49*loc.z,loc.y);
   float f=fbm(u*5.);
   float v=fbm(18.*u+f*3.);
   float h=loc.y+.053*f+.019*v;
   float belt=.39+.14*sin(h*72.)+.13*sin(h*143.)+.57*fbm(vec2(u.x*3.,h*48.))+.1*v;
   vec3 col=${style === 0 ? "mix(vec3(.19,.041,.06),vec3(1.16,.72,.44),belt*abs(belt))" : style === 1 ? "mix(vec3(.04,.09,.29),vec3(.11,.36,.52),smoothstep(.34,.63,f+.13*v))+vec3(.39,.42,.55)*smoothstep(.52,.75,fbm(u*16.+f*5.))" : "mix(vec3(.14,.025,.25),vec3(.73,.41,.95),v)"};
   vec3 shade=vec3(.012,.017,.051)+col*(.055+.94*pow(light,.59));
   shade+=limb*${style ? "vec3(.30,.57,1.0)" : "vec3(1.,.66,.45)"}*(.43+light);
   gl_FragColor=vec4(shade,1.);
  }`,
    }),
  );
  if (style === 0) {
    const rings = mesh(
      holder,
      new T.RingGeometry(r * 1.29, r * 2.12, 240),
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        vertexShader:
          "varying vec2 pp;void main(){pp=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 pp;void main(){float t=length(pp)/1400.;float f=.52+.21*sin(t*427.)+.13*sin(850.*t)+.12*cos(t*91.);float b=smoothstep(1.28,1.41,t)*(1.-smoothstep(1.88,2.12,t));gl_FragColor=vec4(vec3(1.,.78,.58)*(.58+.35*f), f*b*(.16+.7*smoothstep(.017,.026,abs(t-1.76))));}`,
      }),
    );
    rings.rotation.x = 1.47;
  }
  return globe;
}
// Displace each vertex using its unit direction so face boundaries stay closed.
export function rockShape(id, n) {
  const geo = new T.IcosahedronGeometry(1, n),
    v = geo.attributes.position,
    q = new V(),
    tint = [];
  const { sin, cos } = Math;
  for (let i = 0; i < v.count; i++) {
    q.fromBufferAttribute(v, i);
    const { x, y, z } = q;
    const grain =
      sin(x * 38 + z * 19) * sin(y * 48 + id) * cos(z * 29 + y * 11);
    const fold =
      sin(x * 12 + y * 7 + id) * cos(z * 9 - y * 8 + id) +
      sin(16 * y - z * 19) * 0.45;
    let d =
      0.94 +
      0.118 * sin(x * 4 + id) * cos(y * 5 - z * 2 + id) +
      0.064 * fold +
      0.035 * grain;
    const l = 0.93 + 0.13 * fold + 0.24 * grain;
    tint.push(0.41 * l, 0.4 * l, 0.46 * l);
    v.setXYZ(i, x * d * (1 + sin(id) * 0.11), y * d * 0.89, z * d);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  geo.computeVertexNormals();
  return geo;
}
export const rockMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  metalness: 0.08,
  flatShading: true,
});
// A seamless height field supplies rock dust, fractured veins and bump detail.
// Object coordinates keep these fine marks attached to the tumbling mesh.
function makeBasalt() {
  const n = 512,
    data = new Uint8Array(n * n * 4),
    random = rng(77);
  const grid = Float32Array.from({ length: n * n }, random);
  function noise(x, y, scale) {
    x *= scale;
    y *= scale;
    const l = Math.floor(x),
      t = Math.floor(y),
      mask = scale - 1;
    const u = x - l,
      v = y - t,
      i = l & mask,
      j = t & mask,
      ii = (l + 1) & mask,
      jj = (t + 1) & mask;
    return (
      (grid[i + n * j] * (1 - u) + grid[ii + n * j] * u) * (1 - v) +
      (grid[i + n * jj] * (1 - u) + grid[ii + n * jj] * u) * v
    );
  }
  for (let i = 0; i < n * n; i++) {
    const u = (i % n) / n,
      v = Math.floor(i / n) / n;
    const shift = noise(u, v, 16) * 0.038 + noise(u, v, 64) * 0.011;
    let a = 0;
    for (let j = 4; j <= 512; j *= 2)
      a += (noise(u + shift, v + shift, j) - 0.5) * Math.pow(4 / j, 0.46);
    let h = clamp(0.5 + a * 0.66 + random() * 0.11);
    let crack = Math.abs(noise(u + shift, v - shift, 8) - 0.45);
    const o = i * 4;
    data[o] = 255 * clamp(h - 0.21 * Math.exp(-crack * 122));
    data[o + 3] = 255;
  }
  for (let i = 0; i < n * n; i++) {
    const o = i * 4;
    data[o + 1] = clamp(
      128 + (data[o] - data[((i + 1) % (n * n)) * 4]) * 2.1,
      0,
      255,
    );
    data[o + 2] = clamp(
      128 + (data[o] - data[((i + n) % (n * n)) * 4]) * 2.1,
      0,
      255,
    );
  }
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const basalt = makeBasalt();
rockMat.onBeforeCompile = (shader) => {
  shader.uniforms.basalt = { value: basalt };
  shader.vertexShader =
    "varying vec3 lith;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nlith=position;",
    );
  shader.fragmentShader =
    "uniform sampler2D basalt;varying vec3 lith;\n" +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  vec3 weight=pow(abs(normalize(lith)),vec3(4.));
  weight/=dot(weight,vec3(1.));
  vec2 tc=lith.xy*.91;
  vec3 sample1=texture2D(basalt,tc).rgb*weight.z+texture2D(basalt,lith.yz*.91).rgb*weight.x+texture2D(basalt,lith.xz*.91).rgb*weight.y;
  float luma=sample1.x;
  diffuseColor.rgb*=vec3(.76,.79,.84)*(.025+pow(luma,2.7)*1.71);
 `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
   normal=normalize(normal+vec3(sample1.yz-.5,0.)*1.74);
 `,
      );
};

const dummy = new T.Object3D();
export function rocks(parent, count) {
  const sets = Array.from({ length: 6 }, (_, i) => {
    const a = new T.InstancedMesh(rockShape(i, i < 3 ? 10 : 6), rockMat, count);
    a.frustumCulled = false;
    a.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(a);
    return a;
  });
  return (arr, cam, time) => {
    for (const s of sets) s.count = 0;
    for (let a of arr) {
      const d = a.p.distanceTo(cam.position);
      if (d > 3100 || a.r / d < 0.003) continue;
      const k = sets[(a.id % 3) + (d < 380 ? 0 : 3)];
      dummy.position.copy(a.p);
      dummy.scale.setScalar(a.r * clamp((3100 - d) / 650));
      dummy.rotation.set(
        a.id + time * a.spin,
        time * 0.19 + a.id * 2.1,
        a.id * 5.24 + time * 0.12,
      );
      dummy.updateMatrix();
      k.setMatrixAt(k.count++, dummy.matrix);
    }
    for (const s of sets) s.instanceMatrix.needsUpdate = true;
  };
}
export function deposit(p, r) {
  const base = group(p);
  base.scale.setScalar(r);
  mesh(base, rockShape(17, 30), rockMat);
  const facets = new T.CylinderGeometry(0.025, 0.18, 0.77, 5),
    tip = new T.ConeGeometry(0.18, 0.31, 5);
  const a = new T.MeshStandardMaterial({
    color: 0x966bff,
    emissive: 0x3b0e97,
    metalness: 0.32,
    roughness: 0.2,
    flatShading: true,
  });
  const b = new T.MeshStandardMaterial({
    color: 0xddaaff,
    emissive: 0x763ae1,
    flatShading: true,
  });
  for (let i = 0; i < 35; i++) {
    const y = i / 17 - 1,
      k = Math.sqrt(1 - y * y),
      u = i * 2.4;
    const dir = new V(k * Math.sin(u), y, k * Math.cos(u)),
      g = group(base);
    g.position.copy(dir).multiplyScalar(0.79);
    g.quaternion.setFromUnitVectors(new V(0, 1, 0), dir);
    g.scale.setScalar(0.29 + 0.53 * R());
    const cr = mesh(g, facets, a, 0, 0.25, 0);
    cr.rotation.z = pi;
    mesh(g, tip, b, 0, 0.79, 0);
    if (i % 3 === 0) halo(g, 0, 0.89, 0, 1.25, 0xb06aff, 0.65);
  }
  const light = new T.PointLight(0xb46fff, 9 * r * r, 3.4 * r, 2);
  light.position.set(r, r, r);
  base.add(light);
  halo(base, 0, 0, 0, 5.2, 0x863bfa, 0.8);
  return base;
}
export function haven(p, r, col = 0x74ffde) {
  const base = group(p);
  base.scale.setScalar(r);
  const steel = metal("#b4c1da"),
    dark = metal("#304056"),
    voids = metal("#111c31"),
    light = basic(col);
  const ring = group(base);
  for (let [radius, width, m] of [
    [0.94, 0.075, dark],
    [0.87, 0.009, light],
    [0.72, 0.04, steel],
    [0.65, 0.012, light],
    [0.45, 0.032, voids],
  ])
    hoop(ring, radius, width, m);
  for (let i = 0; i < 16; i++) {
    const part = group(ring);
    part.rotation.z = (i * pi) / 8;
    box(part, steel, 0.95, 0, 0, 0.18, 0.27, 0.21);
    box(part, voids, 0.95, 0, 0.11, 0.14, 0.22, 0.04);
    box(part, light, 0.95, 0, 0.142, 0.03, 0.18, 0.015);
    if (i % 4 === 0) {
      box(part, dark, 0.85, 0, -0.11, 0.97, 0.12, 0.14);
      for (let sign of [-1, 1]) {
        box(part, steel, 1.29, sign * 0.25, -0.11, 0.075, 0.54, 0.13);
        box(part, light, 1.29, sign * 0.33, -0.02, 0.035, 0.34, 0.03);
      }
      halo(part, 1.3, 0, 0, 0.93, col);
    }
  }
  const core = mesh(base, new T.SphereGeometry(0.29, 24, 16), basic("#bffff6"));
  halo(base, 0, 0, 0.3, 2.15, col, 1.3);
  return {
    base,
    tick: (t) => {
      ring.rotation.z = 0.13 * t;
      core.scale.setScalar(1 + 0.06 * Math.sin(2 * t));
    },
  };
}
export function dustCloud(parent, n, rad) {
  let p = [],
    v = [];
  for (let i = 0; i < n; i++) {
    let a = R() * tau,
      d = rad * (0.35 + 0.86 * R()),
      y = (R() - 0.5) * rad * 0.15;
    p.push(d * Math.cos(a), y, d * Math.sin(a));
    v.push(R() * 0.51 + 0.49, 0.37 + R() * 0.55, 0.75 + R() * 0.25);
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(v, 3));
  let field = new T.Points(
    geo,
    new T.PointsMaterial({
      size: rad * 0.005,
      map: haze,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  parent.add(field);
  return field;
}

// Sample the actual path of fast bodies. Trail particles retain their own
// positions when a rock accelerates or is deflected by another body.
export function plumes(parent) {
  const limit = 490 * 36;
  const geo = new T.BufferGeometry(),
    xyz = new Float32Array(limit * 3),
    rgb = new Float32Array(limit * 3);
  geo.setAttribute(
    "position",
    new T.BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage),
  );
  geo.setAttribute(
    "color",
    new T.BufferAttribute(rgb, 3).setUsage(T.DynamicDrawUsage),
  );
  const jets = new T.Points(
    geo,
    new T.PointsMaterial({
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.78,
      size: 2.6,
      depthWrite: false,
    }),
  );
  jets.frustumCulled = false;
  parent.add(jets);
  let prev = -1;
  return (rocks, cam, t) => {
    let count = 0;
    const sample = t < prev || t - prev > 0.068;
    for (const rock of rocks) {
      const d2 = rock.p.distanceToSquared(cam.position);
      if (d2 > 1650 ** 2) {
        rock.wake = null;
        continue;
      }
      if (sample && rock.v.lengthSq() > 14 * 14) {
        const trail = (rock.wake ??= []);
        const pt = trail.length === 36 ? trail.shift() : { p: new V() };
        pt.p
          .copy(rock.p)
          .addScaledVector(new V().randomDirection(), rock.r * 0.42);
        pt.time = t;
        trail.push(pt);
      }
      if (!rock.wake) continue;
      for (const pt of rock.wake) {
        const k = 1 - (t - pt.time) / 2.45;
        if (k <= 0) continue;
        pt.p.toArray(xyz, count);
        rgb[count++] = 0.17 * k;
        rgb[count++] = 0.57 * k;
        rgb[count++] = k;
      }
    }
    if (sample) prev = t;
    geo.setDrawRange(0, count / 3);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
}
