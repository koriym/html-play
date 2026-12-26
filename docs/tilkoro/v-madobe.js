// 窓からひとすじの光の見た目。左の窓の静かな光と、部屋ごとの色(藍・白黒と黄・赤茶と銅・青緑の地図・深緑・群青・金の空)。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const C = (h) => new THREE.Color(h);
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const made = {};
const once = (k, f) => made[k] || (made[k] = f());

const U = {
  uT: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uBall: { value: new THREE.Vector3() },
  uShadow: { value: new THREE.Vector2(2.6, 0.55) }, uGlow: { value: 0.6 }, uWarm: { value: C('#ffd9a0') },
};

/* ---- 絵具の面。Standard に、場所ごとの色・筆のむら・窓の光・長い影を足す ---- */
const NOISE = `
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+1.),f.x),f.y);}
float fbm(vec2 p){return nz(p)*.6+nz(p*2.7+3.)*.28+nz(p*7.1+9.)*.12;}
`;
const lin3 = (h) => { const c = C(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
const GLSL = {
  // 道の床。場所で材が変わる
  floor: `
  vec2 q=vW.xz;float up=step(.6,abs(nW.y));
  float zA=step(q.x,12.)*step(q.y,8.), zB=step(12.,q.x)*step(q.x,30.)*step(q.y,8.), zC=step(8.,q.y)*step(q.y,16.5)*step(19.,q.x)*step(q.x,39.), zD=step(16.5,q.y)*step(q.y,31.)*step(q.x,39.), zE=step(39.,q.x)*step(q.y,31.), zF=step(31.,q.y)*step(39.,q.x);
  vec3 col=diffuseColor.rgb;
  if(zA+zB+zC+zD+zE+zF>.5){
    vec2 g=vec2(q.x*1.05+step(1.,mod(q.y*1.05,2.))*.5,q.y*1.05),f=abs(fract(g)-.5);float j=smoothstep(.44,.5,max(f.x,f.y));
    vec3 a=mix(${lin3('#d3ae78')},${lin3('#b98f66')},hsh(floor(g)))*(1.-.45*j);
    vec2 ck=floor(q);float od=mod(ck.x+ck.y,2.);
    float vein=smoothstep(.05,0.,abs(fbm(q*1.7+vec2(fbm(q*3.),0.))-.5));
    vec3 b=od<.5?${lin3('#e9e1cb')}*(1.-vein*.22):${lin3('#242a3a')}*(1.+vein*1.3);
    vec2 g2=q*1.6,f2=abs(fract(g2)-.5);
    vec3 c=mix(${lin3('#a5492f')},${lin3('#c06a3e')},hsh(floor(g2)))*(1.-.4*smoothstep(.43,.5,max(f2.x,f2.y)));
    float land=fbm(q*.55+17.);vec3 d=mix(${lin3('#d6bd84')},${lin3('#c9a868')},fbm(q*2.1));
    d=mix(d,${lin3('#7a5a30')},smoothstep(.035,0.,abs(land-.52))*.9);d=mix(d,d*.86,smoothstep(.06,0.,abs(fract(q.x*.5)-.5)-.47)+smoothstep(.06,0.,abs(fract(q.y*.5)-.5)-.47));
    float grain=fbm(vec2(q.x*.7,q.y*9.));vec3 e=mix(${lin3('#70421f')},${lin3('#a86a34')},grain)*(1.-.35*smoothstep(.47,.5,abs(fract(q.y*1.4)-.5)));
    vec3 ff=mix(${lin3('#e0d5bb')},${lin3('#cbbd9c')},fbm(q*1.3));
    col=a*zA+b*zB+c*zC+d*zD+e*zE+ff*zF;
  }
  col*=.88+.24*fbm(q*1.9);
  if(up<.5) col*=vec3(.5,.48,.55);
  diffuseColor.rgb=col;`,
  // 壁の白。窓に近い左は青み、奥へ温かい灰
  wall: `
  float k=smoothstep(0.,1.,fract((vW.x+6.)/22.));
  diffuseColor.rgb*=mix(vec3(.90,.97,1.10),vec3(1.06,.98,.86),k)*(.86+.28*fbm(vec2(vW.x+vW.z,vW.y)*1.4))*(.72+.28*smoothstep(0.,4.,vW.y-9.));`,
  plain: `diffuseColor.rgb*=.86+.28*fbm(vec2(vW.x+vW.z*.7,vW.y*1.3+vW.z*.5)*2.3);`,
  // 布。折り目の明暗
  cloth: `
  float fo=sin((vW.x*2.1+vW.z*.9)+fbm(vW.xz*.6)*5.)*.5+.5;
  diffuseColor.rgb*=(.55+.85*fo*fo)*(.9+.2*fbm(vW.xz*9.));`,
  checker: `
  vec2 ck=floor(vW.xz*.72);float od=mod(ck.x+ck.y,2.);float vein=smoothstep(.06,0.,abs(fbm(vW.xz*1.1+vec2(fbm(vW.xz*2.),0.))-.5));
  diffuseColor.rgb=(od<.5?${lin3('#b8b3a4')}*(1.-vein*.25):${lin3('#181c28')}*(1.+vein*1.6))*(.85+.3*fbm(vW.xz));`,
  boards: `
  vec2 q=vW.xz;float pl=floor(q.x*.9),j=smoothstep(.46,.5,abs(fract(q.x*.9)-.5)),e=smoothstep(.492,.5,abs(fract(q.y*.14+hsh(vec2(pl,1.)))-.5));
  vec3 col=mix(${lin3('#6c655e')},${lin3('#8a7c6a')},hsh(vec2(pl,3.)))*(.9+.2*fbm(vec2(q.x*7.,q.y*.6)))*(1.-.45*max(j,e));
  float k=smoothstep(8.,40.,q.x);col=mix(col*vec3(.82,.9,1.14),col*vec3(1.1,1.,.86),k);
  vec2 w=vec2(q.x+q.y*.55,q.y);vec2 c=mod(w,vec2(17.,14.))-vec2(4.,3.);
  float pane=step(abs(c.x),2.6)*step(abs(c.y),3.4)*smoothstep(.04,.14,abs(fract(c.x/1.3)-.5)-0.)*smoothstep(.02,.09,abs(fract(c.y/1.36)-.5));
  float lit=pane*step(14.,q.x);col=mix(col,col*vec3(2.1,1.85,1.35),lit*.8);
  diffuseColor.rgb=col;`,
  map: `
  vec2 q=vW.xz;float land=fbm(q*.27+vec2(3.,7.))+.1*fbm(q*1.2);
  float sea=smoothstep(.53,.50,land);
  vec3 wat=mix(${lin3('#1f6e72')},${lin3('#3f8f8a')},fbm(q*.8));
  wat+=vec3(.10,.14,.12)*smoothstep(.06,0.,abs(fract(land*22.)-.5))*smoothstep(.40,.52,land);
  vec3 lan=mix(${lin3('#c8ac70')},${lin3('#a98a4e')},fbm(q*1.6));
  vec3 col=mix(lan,wat,sea);col=mix(col,${lin3('#4a3218')},smoothstep(.012,0.,abs(land-.515)));
  float gl=max(smoothstep(.025,0.,abs(fract(q.x/3.)-.5)-.0),smoothstep(.025,0.,abs(fract(q.y/3.)-.5)));
  float rh=max(smoothstep(.012,0.,abs(fract((q.x-q.y)*.16)-.5)),smoothstep(.012,0.,abs(fract((q.x+q.y)*.11)-.5)));
  col=mix(col,${lin3('#6a4a26')},max(gl*.4,rh*.5));
  diffuseColor.rgb=col*(.9+.2*fbm(q*5.));`,
};
function painted(kind, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.color || '#ffffff', vertexColors: o.vc !== false, roughness: o.rough ?? 0.86, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uInv: U.uInv, uBall: U.uBall, uShadow: U.uShadow, uGlow: U.uGlow, uWarm: U.uWarm });
    s.vertexShader = 'uniform mat4 uInv;varying vec3 vW;varying vec3 vNw;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec4 ww=vec4(transformed,1.);vec3 nn=objectNormal;
    #ifdef USE_INSTANCING
    ww=instanceMatrix*ww;nn=mat3(instanceMatrix)*nn;
    #endif
    vW=(uInv*modelMatrix*ww).xyz;vNw=mat3(uInv)*mat3(modelMatrix)*nn;`);
    s.fragmentShader = 'uniform vec3 uBall,uWarm;uniform vec2 uShadow;uniform float uGlow;varying vec3 vW;varying vec3 vNw;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 nW=normalize(vNw);
    { ${GLSL[kind]} }
    {
      // 玉の後ろへ長く伸びる影。窓は左なので右へ
      vec2 dir=normalize(vec2(26.,-20.)),rel=vW.xz-uBall.xz;float al=clamp(dot(rel,dir),0.,uShadow.x),d=length(rel-dir*al);
      float below=uBall.y-.3-vW.y;
      float sh=smoothstep(.36,.08,d)*(1.-al/uShadow.x*.75)*uShadow.y*step(.6,abs(nW.y))*smoothstep(.6,.1,abs(below));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.28,.30,.46),sh);
    }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    ${o.lit ? 'totalEmissiveRadiance+=diffuseColor.rgb*uWarm*uGlow*' + o.lit.toFixed(2) + '*(vW.x<30.&&vW.z<8.?1.:.25)*step(.6,abs(normalize(vNw).y));' : ''}`);
  };
  m.customProgramCacheKey = () => 'madobe-' + kind + (o.lit || 0);
  return m;
}
const flatM = () => once('flat', () => painted('plain', { side: THREE.DoubleSide }));
const shinyM = () => once('shiny', () => painted('plain', { rough: 0.22, metal: 0.55, side: THREE.DoubleSide }));
const glazeM = () => once('glaze', () => painted('plain', { rough: 0.14, side: THREE.DoubleSide }));
const clothM = () => once('cloth', () => painted('cloth', { rough: 0.9, side: THREE.DoubleSide }));
const glowM = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }));

/* ---- 形をまとめる ---- */
const D = new THREE.Object3D();
function piece(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
  for (let i = 0; i < n; i++) k.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
const prim = (k, f) => once('prim' + k, f);
const BOX = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top = 1) => prim('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = (d = 1) => prim('ball' + d, () => new THREE.IcosahedronGeometry(1, d));
const UP = new THREE.Vector3(0, 1, 0);
class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 10, top = 1, rx, ry, rz) { return this.add(CYL(n, top), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, ry = 0, d = 1) { return this.add(BALL(d), c, x, y, z, 0, ry, 0, r, sy, sz); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, v.normalize()));
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  torus(c, x, y, z, R, r, rx = Math.PI / 2, n = 28, arc = TAU) { const g = new THREE.TorusGeometry(R, r, 6, n, arc); this.add(g, c, x, y, z, rx, 0, 0); g.dispose(); return this; }
  // 回転体。pts は [半径, 高さ]
  lathe(c, x, y, z, pts, n = 24, rx = 0, ry = 0, rz = 0) { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n); this.add(g, c, x, y, z, rx, ry, rz); g.dispose(); return this; }
  roof(c, x, y, z, w, d, h, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); this.add(g, c, x, y, z, 0, ry, 0); g.dispose(); return this;
  }
  mesh(mat = flatM(), cast = true) { const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.castShadow = cast; m.receiveShadow = true; for (const g of this.list) g.dispose(); this.list = []; return m; }
}
const fx = (o) => { o.userData.fx = true; return o; };
const dotTex = () => once('dot', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#fff9'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); });
function halo(color, size, x, y, z, opacity = 0.7) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.position.set(x, y, z); s.scale.set(size, size, 1); return fx(s);
}
/* 窓から落ちる光の帯。a は窓の4隅、b は床の4隅 */
function beam(a, b, color, strength) {
  const P = [], Uv = [], I = [];
  for (const k of [0.08, 0.36, 0.64, 0.92]) {
    const n = P.length / 3, mix = (q, i, j) => q[i].map((v, c) => v + (q[j][c] - v) * k);
    P.push(...mix(a, 0, 3), ...mix(a, 1, 2), ...mix(b, 1, 2), ...mix(b, 0, 3)); Uv.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: C(color) }, uK: { value: strength }, uT: U.uT },
    vertexShader: 'varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 uC;uniform float uK,uT;varying vec2 u;varying vec3 p;${NOISE}
    void main(){float e=smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x);float f=smoothstep(0.,.12,u.y)*(1.-u.y*.55);
    float st=.7+.6*nz(vec2(u.x*9.+uT*.04,u.y*1.5));gl_FragColor=vec4(uC*e*f*st*uK,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
  });
  const mesh = fx(new THREE.Mesh(g, m)); mesh.renderOrder = 3; mesh.frustumCulled = false; return mesh;
}
/* 光の中のほこり */
function motes(n, r, at, color, size, anim) {
  const P = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([...at(r(), r(), r()), r() * TAU]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const pts = fx(new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex(), color, size, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))); pts.frustumCulled = false;
  anim.push((t) => { base.forEach(([x, y, z, ph], i) => { P[i * 3] = x + Math.sin(t * 0.23 + ph) * 0.45; P[i * 3 + 1] = y + Math.sin(t * 0.31 + ph * 2) * 0.35; P[i * 3 + 2] = z + Math.cos(t * 0.19 + ph) * 0.45; }); g.attributes.position.needsUpdate = true; });
  return pts;
}

/* 広い面。上の面が y */
function slab(kind, x0, z0, x1, z1, y, color = '#ffffff', thick = 0.5) {
  const m = new THREE.Mesh(piece(BOX(), color, (x0 + x1) / 2, y - thick / 2, (z0 + z1) / 2, 0, 0, 0, x1 - x0, thick, z1 - z0), once('slab' + kind, () => painted(kind)));
  m.receiveShadow = true; return m;
}
/* 鉛の格子の窓。x が一定の壁に開く。中の光は時刻で変わる */
function window_(b, g, x, y, z, w, h, glow) {
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow); pane.position.set(x + 0.05, y, z); pane.rotation.y = Math.PI / 2; g.add(pane);
  for (let i = 0; i <= 4; i++) b.box('#2a211c', x + 0.1, y, z - w / 2 + (w * i) / 4, 0.06, h, i % 4 ? 0.04 : 0.16);
  for (let i = 0; i <= 6; i++) b.box('#2a211c', x + 0.1, y - h / 2 + (h * i) / 6, z, 0.06, i % 6 ? 0.035 : 0.16, w);
  b.box('#d8cfbb', x + 0.25, y - h / 2 - 0.15, z, 0.6, 0.18, w + 0.4);
}
/* つぼ、皿、かご、パン */
const jug = (b, x, y, z, s, c, lip = true) => {
  b.lathe(c, x, y, z, [[0, 0], [0.5, 0], [0.72, 0.35], [0.74, 0.8], [0.5, 1.25], [0.42, 1.55], [0.52, 1.8], [0.44, 1.8], [0.36, 1.55]].map(([r, h]) => [r * s, h * s]), 22);
  b.torus(c, x - 0.62 * s, y + 1.05 * s, z, 0.34 * s, 0.07 * s, 0, 16);
  if (lip) b.cyl(c, x + 0.52 * s, y + 1.76 * s, z, 0.14 * s, 0.34 * s, 8, 0.5, 0, 0, -1.1);
};
const bread = (b, x, y, z, s, a) => { b.ball('#b8782f', x, y + 0.18 * s, z, 0.46 * s, 0.26 * s, 0.3 * s, a, 2); b.ball('#d9a14f', x, y + 0.3 * s, z, 0.34 * s, 0.17 * s, 0.2 * s, a, 1); for (let i = -1; i <= 1; i++) b.box('#e9c583', x + Math.cos(a) * i * 0.2 * s, y + 0.45 * s, z - Math.sin(a) * i * 0.2 * s, 0.05 * s, 0.03, 0.26 * s, 0, a + 0.4, 0); };
const chair = (b, x, y, z, c, a = 0) => {
  const at = (u, v) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)];
  for (const [u, v] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const [px, pz] = at(u, v), hi = v < 0 ? 2.6 : 1.2; b.cyl('#3a2416', px, y + hi / 2, pz, 0.09, hi, 6); b.ball('#c99a48', px, y + hi + 0.06, pz, 0.11); }
  b.box(c, x, y + 1.2, z, 1.4, 0.18, 1.4, 0, a, 0); const [px, pz] = at(0, -0.6); b.box(c, px, y + 2.15, pz, 1.2, 0.7, 0.12, 0, a, 0);
};

/* ---- 景色 ---- */
function build(kit) {
  const { group, anim, r } = kit, add = (o) => (group.add(o), o);
  const room = new THREE.Group(), town = new THREE.Group(); add(room); add(town); town.visible = false;
  const b = new Bag(), s = new Bag(), gl = new Bag(), c = new Bag(), lg = new Bag();
  const R = (...a) => room.add(...a);
  anim.push((t, w) => {
    U.uT.value = t; kit.base.updateWorldMatrix(true, false); U.uInv.value.copy(kit.base.matrixWorld).invert(); U.uBall.value.set(w.ball.x, w.ball.y, w.ball.z);
    const out = w.ball.z > 38 && w.ball.y > 9.3 || w.ball.x > 63.5 && w.ball.z > 36; town.visible = out; room.visible = !out;
  });
  const panes = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: '#8fa8d0', toneMapped: false }));
  room.userData.panes = panes; town.userData.panes = panes; U.panes = panes;

  R(slab('boards', -30, -26, 92, 66, 3, '#ffffff'));

  /* 1 夜明け前の台所。藍の闇と、左の窓 */
  R(slab('plain', -14, -10, 12, 16, 9.6, '#232c4c'));
  for (let x = -8; x < 12; x += 1.5) b.box('#1a2140', x, 9.62, 3, 0.05, 0.02, 24);
  R(slab('wall', -8, -8.6, 12, -7.8, 17, '#3b4a78', 7.4));
  R(slab('wall', -8.8, -8.6, -8, 14, 16.2, '#46558a', 6.6));
  window_(b, room, -8, 13.8, 2.6, 4.2, 4.4, panes[0]);
  R(beam([[-7.9, 15.8, 0.8], [-7.9, 15.8, 4.6], [-7.9, 12.4, 4.6], [-7.9, 12.4, 0.8]], [[10.5, 11.3, 2.4], [10.5, 11.3, 6.4], [4.5, 12.6, 3.4], [4.5, 12.6, 0.2]], '#ffd59a', 0.2));
  R(motes(420, r, (u, v, w) => { const x = -7 + u * 17; return [x, 15.6 - (x + 7) * 0.2 - v * 2.6, 1.2 + w * 3.4 + (x + 7) * 0.1]; }, '#ffe8b8', 0.15, anim));
  // かまど、銅なべ、棚の青い皿
  b.box('#2b2630', 2, 11, -6.8, 4.2, 2.8, 1.8); b.box('#161219', 2, 10.6, -5.88, 2, 1.4, 0.05); gl.ball('#ff7a2a', 1.6, 10.1, -5.84, 0.34, 0.12, 0.02); gl.ball('#ffb040', 2.3, 10.05, -5.84, 0.22, 0.09, 0.02);
  R(halo('#ff7a2a', 2.6, 2, 10.4, -5.5, 0.4));
  s.lathe('#b05a30', 1, 12.4, -6.6, [[0, 0], [0.8, 0], [0.9, 0.7], [0.98, 0.75]], 20); s.torus('#c9743c', 1, 13.15, -6.6, 0.95, 0.05);
  s.lathe('#8a5030', 3.2, 12.4, -6.6, [[0, 0], [0.55, 0], [0.62, 0.5]], 18);
  b.box('#4a2e1e', 8, 13.4, -7.3, 5.6, 0.14, 0.9);
  for (let i = 0; i < 5; i++) { const x = 5.8 + i * 1.1; gl.cyl('#40609a', x, 14.0, -7.55, 0.5, 0.06, 18, 1, Math.PI / 2); b.torus('#c9d4e8', x, 14.0, -7.5, 0.34, 0.04, 0, 18); }
  jug(b, 9.4, 9.6, -2.6, 1.15, '#7a4a38'); jug(b, -3, 9.6, -3.4, 1.5, '#5a3a3a', false);
  b.box('#3a2618', -2, 10.9, 9.6, 4, 0.2, 2.4); for (const [x, z] of [[-3.8, 8.6], [-0.2, 8.6], [-3.8, 10.6], [-0.2, 10.6]]) b.cyl('#2c1c12', x, 10.2, z, 0.12, 1.4, 6);
  s.ball('#9aa8c8', -2.6, 11.35, 9.6, 0.55, 0.35, 0.55, 0, 2); b.cyl('#d9d2c0', -1, 11.25, 9.8, 0.12, 0.5, 8); gl.ball('#ffcf70', -1, 11.65, 9.8, 0.07, 0.14, 0.07); R(halo('#ffb050', 1.5, -1, 11.65, 9.8, 0.5));
  chair(b, 4.5, 9.6, 8.6, '#5a2c24', 0.5);
  // 小ネタ: チーズを抱えたねずみと、暗がりの猫の目
  const mouse = new THREE.Group(), mb = new Bag();
  mb.ball('#9a8a86', 0, 0.22, 0, 0.34, 0.24, 0.24, 0, 2); mb.ball('#a8958f', 0.33, 0.34, 0, 0.17, 0.15, 0.15, 0, 1); for (const q of [-1, 1]) { mb.ball('#c99090', 0.34, 0.5, q * 0.13, 0.04, 0.1, 0.1); mb.ball('#101010', 0.47, 0.38, q * 0.07, 0.025); }
  mb.stick('#c99090', [-0.3, 0.2, 0], [-0.8, 0.08, 0.25], 0.025); mb.cyl('#e8b83a', 0.55, 0.16, 0, 0.18, 0.2, 3);
  mouse.add(mb.mesh()); mouse.position.set(9.6, 9.6, 0); mouse.scale.setScalar(1.35); R(mouse);
  const eyes = new THREE.Group(); for (const q of [-0.22, 0.22]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#d8f060', toneMapped: false })); e.position.set(q, 0, -q); e.scale.y = 1.4; eyes.add(e); }
  eyes.position.set(6.4, 10.6, -6.4); R(eyes);
  b.ball('#10101a', 6.3, 10.2, -6.9, 0.8, 0.7, 0.7, 0, 2); b.ball('#10101a', 6.4, 10.75, -6.7, 0.42, 0.38, 0.38, 0, 2); for (const q of [-0.26, 0.26]) b.cyl('#10101a', 6.4 + q, 11.1, -6.7 - q, 0.12, 0.3, 4, 0.02);
  anim.push((t, w) => {
    const near = w.ball.x > 5 && w.ball.x < 13; mouse.position.x = 9.6 + (near ? Math.min(2.2, Math.max(0, w.ball.x - 6) * 0.9) : 0); mouse.position.y = 9.6 + (near ? Math.abs(Math.sin(t * 14)) * 0.08 : 0);
    eyes.visible = (t % 4.3) > 0.18; eyes.scale.x = near ? 1.25 : 1;
  });

  /* 2 市松の間。白と黒の床と、黄色いカーテン */
  R(slab('checker', 12, -10, 31, 8, 9.6));
  R(slab('wall', 12, -8.6, 36, -7.8, 16.4, '#d9d6c8', 7));
  for (const [x0, dx] of [[14.2, 1], [21.6, -1]]) for (let i = 0; i < 6; i++) c.cyl(i % 2 ? '#e3b32c' : '#c8921c', x0 + dx * i * 0.34, 13.6 + 0.02 * i, -7.4, 0.26, 5.6 - i * 0.05, 8, 0.55 + i * 0.05);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.6), panes[1]); front.position.set(17.9, 13.6, -7.74); R(front);
  for (let i = 0; i <= 5; i++) b.box('#3a2c20', 15.1 + i * 1.12, 13.6, -7.68, 0.07, 4.6, 0.05);
  for (let i = 0; i <= 4; i++) b.box('#3a2c20', 17.9, 11.3 + i * 1.15, -7.68, 5.6, 0.07, 0.05);
  R(beam([[16, 15.6, -7.6], [20.2, 15.6, -7.6], [20.2, 12, -7.6], [16, 12, -7.6]], [[21, 10, 2], [26.5, 10, 2], [23, 10, 7], [17.5, 10, 7]], '#fff0c0', 0.15));
  R(motes(180, r, (u, v, w) => [15 + u * 9, 10.4 + v * 4.4 * (1 - w * 0.5), -6 + w * 10], '#fff2c8', 0.08, anim));
  // 壁の小さな額(白い舟の絵のような色面)と、椅子と水差し
  for (const [x, y, w, h] of [[25.4, 14, 2.4, 1.9], [29.6, 13.2, 1.5, 1.9]]) { b.box('#241a14', x, y, -7.72, w + 0.36, h + 0.36, 0.14); b.box('#8a9aa0', x, y, -7.62, w, h, 0.05); b.box('#4a5a48', x, y - h * 0.3, -7.58, w, h * 0.4, 0.02); b.box('#e8e0c8', x - 0.2, y - h * 0.05, -7.56, w * 0.2, h * 0.34, 0.02); }
  chair(b, 14, 9.6, -3.4, '#1f4a8a', 0.4); chair(b, 27.6, 9.6, -3, '#1f4a8a', -0.5); chair(b, 22, 9.6, -5.2, '#8a2c24', 0.15);
  c.box('#8a2a26', 19, 10.6, -4.8, 3, 0.16, 2); c.box('#6a1c1c', 19, 10.1, -3.82, 3, 0.9, 0.06); for (const [x, z] of [[17.8, -5.5], [20.2, -5.5], [17.8, -4.1], [20.2, -4.1]]) b.cyl('#2c1c12', x, 10.05, z, 0.1, 0.9, 6);
  s.lathe('#c9ccd6', 19.6, 10.7, -4.8, [[0, 0], [0.34, 0], [0.16, 0.2], [0.42, 0.6], [0.24, 1.05], [0.34, 1.2]], 18); s.cyl('#d8a84a', 18.3, 10.74, -4.6, 0.6, 0.06, 20);
  // 立てかけた弦楽器
  b.ball('#8a4a20', 24.6, 10.6, -5.4, 0.7, 1, 0.3, 0, 2); b.ball('#8a4a20', 24.6, 11.6, -5.45, 0.5, 0.7, 0.24, 0, 2); b.box('#2a1a10', 24.6, 12.9, -5.45, 0.18, 2, 0.14); b.ball('#1a100a', 24.6, 10.9, -5.08, 0.14, 0.14, 0.02);

  /* 3 赤い織物の卓。牛乳つぼ、パンのかご、銅なべ */
  R(slab('cloth', 20, 8, 39, 16.5, 7.4, '#7a2420'));
  for (let x = 20.5; x < 39; x += 1.3) { b.box('#d8a84a', x, 7.42, 15.9, 0.5, 0.03, 0.16); b.box('#1f3a6a', x + 0.6, 7.42, 15.5, 0.4, 0.03, 0.4, 0, Math.PI / 4, 0); }
  // 注ぎ口のつぼ。道の始まりの奥で傾く
  { const j = new Bag(); jug(j, 0, 0, 0, 2.2, '#c98a50'); const m = j.mesh(glazeM()); m.position.set(25.4, 7.4, 9.2); m.scale.setScalar(0.82); m.rotation.set(0.2, -0.5, -0.5); R(m); }
  s.lathe('#31507a', 28.2, 7.4, 9.3, [[0, 0], [0.5, 0], [0.9, 0.55], [1.0, 0.6]], 20); b.cyl('#f6f1e2', 28.2, 7.9, 9.3, 0.82, 0.04, 20);
  const milk = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glazeM()); m.geometry = piece(BALL(1), '#f6f1e2', 0, 0, 0, 0, 0, 0, 0.12, 0.2, 0.12); R(m); milk.push(m); }
  anim.push((t) => { milk.forEach((m, i) => { const k = (t * 0.7 + i / milk.length) % 1; m.position.set(26.9 + k * 1.2, 9.9 - k * k * 1.9, 9.25); }); });
  jug(s, 36.4, 7.4, 8.6, 1.2, '#9aa4b8'); jug(b, 36.8, 7.4, 14.2, 1.0, '#31507a');
  for (const [x, z, a, k] of [[35.6, 10.6, 0.4, 1.6], [36.4, 12, -0.6, 1.3], [24.4, 8.9, 1, 1.5], [29.4, 15.4, 0.2, 1.4], [33.8, 15.2, 2, 1.1]]) bread(b, x, 7.4, z, k, a);
  for (let i = 0; i < 26; i++) b.torus(i % 2 ? '#a8742c' : '#8a5a20', 32, 7.7 + i * 0.036, 12.2, 2.0 + i * 0.026, 0.05, Math.PI / 2, 40);
  s.lathe('#c0623a', 27.6, 7.4, 12.2, [[0, 0], [1.5, 0], [1.85, 0.4], [1.95, 1.1], [2.12, 1.2]], 36); s.torus('#e0905a', 27.6, 8.62, 12.2, 2.12, 0.07, Math.PI / 2, 44);
  s.stick('#a04c28', [27.6, 8.2, 14.2], [27.4, 8.6, 16.4], 0.16, 8);
  for (const [x, z] of [[21.4, 10], [21.6, 14.4]]) { s.cyl('#d8a84a', x, 7.55, z, 0.7, 0.12, 20); s.cyl('#d8a84a', x, 8.3, z, 0.14, 1.4, 8); b.cyl('#efe6cc', x, 9.4, z, 0.14, 0.8, 8); gl.ball('#ffd070', x, 9.98, z, 0.08, 0.18, 0.08); R(halo('#ffb050', 1.6, x, 9.95, z, 0.45)); }

  /* 4 壁の地図の中。海と帆船と運河の町 */
  R(slab('map', 17, 16.5, 39, 31.6, 6.9));
  for (const z of [16.6, 31.8]) { b.cyl('#3a2012', 28, 7.05, z, 0.28, 23, 10, 1, 0, 0, Math.PI / 2); for (const x of [16.4, 39.6]) s.ball('#d8a84a', x, 7.05, z, 0.34); }
  // 運河の町。赤い屋根の切妻と、尖塔
  const house = (bag, x, y, z, w, d, h, roof, wall, ry = 0) => { bag.box(wall, x, y + h / 2, z, w, h, d, 0, ry, 0); bag.roof(roof, x, y + h, z, w + 0.1, d + 0.14, d * 0.55, ry); for (let i = 0; i < 2; i++) bag.box('#2a2430', x + (i - 0.5) * w * 0.45 * Math.cos(ry), y + h * 0.55, z + d / 2 * Math.cos(ry) - (i - 0.5) * w * 0.45 * Math.sin(ry) + 0.01, w * 0.16, h * 0.3, 0.03, 0, ry, 0); };
  for (let i = 0; i < 46; i++) {
    const x = 33 + r() * 6, z = 28 + r() * 3.4; if (x < 38.6 && z < 30.6) continue;
    house(b, x, 6.9, z, 0.5 + r() * 0.3, 0.5, 0.35 + r() * 0.35, ['#a8402a', '#b8532e', '#7a3424'][i % 3], ['#c9b28a', '#a8825a', '#d8c8a4'][i % 3], r() < 0.5 ? 0 : Math.PI / 2);
  }
  for (let i = 0; i < 40; i++) house(b, 18 + r() * 3.6, 6.9, 18 + r() * 12, 0.5 + r() * 0.3, 0.45, 0.3 + r() * 0.4, ['#a8402a', '#3a4a6a', '#b8532e'][i % 3], '#c9b28a', Math.PI / 2);
  for (const [x, z] of [[19.6, 21], [36.8, 29.8], [20.4, 28]]) { b.box('#8a6a4a', x, 7.9, z, 0.55, 2, 0.55); b.cyl('#3a4a5a', x, 9.4, z, 0.42, 1.1, 4, 0.02); s.ball('#d8a84a', x, 10, z, 0.09); }
  const boats = [];
  for (const [x, z, a, k] of [[29.4, 19.2, 0.6, 1.1], [33.6, 17.8, -0.3, 0.8], [27.6, 29, 2.6, 1.0], [31.2, 27.4, 0.2, 0.7], [36, 19.6, 1.4, 0.9]]) {
    const g = new THREE.Group(), q = new Bag();
    q.ball('#5a3418', 0, 0.14, 0, 0.9, 0.24, 0.36, 0, 2); q.cyl('#3a2012', 0.1, 0.9, 0, 0.035, 1.5, 5); q.ball('#efe4c4', 0.16, 1.05, 0, 0.1, 0.5, 0.45, 0, 2); q.box('#c8402a', 0.24, 1.68, 0, 0.3, 0.14, 0.02); q.ball('#cfe6e0', -0.95, 0.03, 0, 0.5, 0.03, 0.5);
    g.add(q.mesh()); g.scale.setScalar(k); g.position.set(x, 6.9, z); g.rotation.y = a; R(g); boats.push(g);
  }
  anim.push((t) => boats.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.08; g.position.y = 6.9 + Math.sin(t * 1.7 + i) * 0.04; }));
  // 羅針図
  for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16, l = i % 4 ? (i % 2 ? 0.7 : 1.1) : 1.8; b.stick(i % 2 ? '#8a2a1c' : '#d8a84a', [36.4, 6.93, 18.4], [36.4 + Math.cos(a) * l, 6.93, 18.4 + Math.sin(a) * l], 0.13, 3, 0.02); }
  b.torus('#4a3218', 36.4, 6.93, 18.4, 1.3, 0.03, Math.PI / 2, 40);
  // 小ネタ: 地図の海の怪物
  const beast = new THREE.Group();
  { const q = new Bag(); for (let i = 0; i < 3; i++) q.torus('#3a7a4a', -i * 0.85, 0, 0, 0.36 - i * 0.05, 0.13 - i * 0.02, 0, 14, Math.PI); q.stick('#3a7a4a', [0.7, -0.1, 0], [1.0, 0.75, 0], 0.16, 8); q.ball('#4a8a54', 1.12, 0.86, 0, 0.3, 0.22, 0.22, 0, 2); for (const s0 of [-1, 1]) { q.ball('#f4e8b0', 1.24, 0.98, s0 * 0.14, 0.07); q.ball('#101010', 1.29, 0.99, s0 * 0.17, 0.03); } q.box('#c8402a', 1.45, 0.8, 0, 0.3, 0.05, 0.1); beast.add(q.mesh()); }
  beast.position.set(29.6, 6.9, 28.4); R(beast);
  anim.push((t, w) => { const near = w.ball.z > 19 && w.ball.x < 31; beast.position.y = 6.9 + (near ? Math.sin(t * 1.6) * 0.16 + 0.05 : -0.5); beast.rotation.y = -0.6 + Math.sin(t * 0.5) * 0.4; });

  R(slab('wall', 14.6, 16.6, 15.4, 33, 12.4, '#dcdad0', 9.4));
  window_(b, room, 15.4, 9.8, 23.6, 5, 3.6, panes[1]);
  for (let z = 17; z < 33; z += 0.8) { b.box('#e8e6dc', 15.46, 7.3, z + 0.4, 0.04, 0.74, 0.74); b.box('#2a55a0', 15.49, 7.3, z + 0.4, 0.02, 0.34, 0.34, Math.PI / 4, 0, 0); }
  R(beam([[15.5, 11.5, 21.4], [15.5, 11.5, 25.8], [15.5, 8.2, 25.8], [15.5, 8.2, 21.4]], [[24, 6.95, 24], [24, 6.95, 29], [19.5, 6.95, 28], [19.5, 6.95, 23]], '#fff0c8', 0.14));

  /* 5 深緑の机。手紙、楽器、天びん */
  R(slab('cloth', 39, 20, 65, 31.4, 6.3, '#1e4a34'));
  R(slab('wall', 39, 19.2, 66, 20, 11.6, '#8e8a6e', 8.6));
  { const pane = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.4), panes[2]); pane.position.set(44, 9.3, 20.05); R(pane);
    for (let i = 0; i <= 5; i++) b.box('#2a211c', 41.5 + i, 9.3, 20.1, i % 5 ? 0.05 : 0.18, 3.4, 0.05);
    for (let i = 0; i <= 4; i++) b.box('#2a211c', 44, 7.6 + i * 0.85, 20.1, 5, i % 4 ? 0.05 : 0.18, 0.05); b.box('#e4dcc6', 44, 7.4, 20.3, 5.5, 0.18, 0.6); }
  for (const [x, w, h] of [[50.5, 2.6, 2.2], [62.6, 2, 2.6]]) { b.box('#c99a48', x, 9.4, 20.08, w + 0.3, h + 0.3, 0.1); b.box('#2c5a8a', x, 9.4, 20.16, w, h, 0.05); b.box('#d8c078', x, 9.4 - h * 0.28, 20.2, w, h * 0.44, 0.02); b.ball('#f4f0e4', x - w * 0.15, 9.8, 20.2, w * 0.18, h * 0.08, 0.02); }
  R(beam([[41, 11, 20.2], [46, 11, 20.2], [46, 9, 20.2], [41, 9, 20.2]], [[46, 6.4, 24], [53, 6.4, 24], [50, 6.4, 30], [43, 6.4, 30]], '#ffca78', 0.17));
  R(motes(150, r, (u, v, w) => [42 + u * 12, 7.2 + v * 3.4 * (1 - w * 0.5), 21 + w * 8], '#ffe0a0', 0.08, anim));
  const paper = (x, z, a, k) => { b.box('#efe4c8', x, 6.33 + r() * 0.04, z, 2.1 * k, 0.04, 1.4 * k, 0, a, 0); for (let i = 0; i < 5; i++) b.box('#5a4632', x + Math.sin(a) * (i - 2) * 0.2 * k, 6.39, z + Math.cos(a) * (i - 2) * 0.2 * k, (1.1 + r() * 0.5) * k, 0.01, 0.035, 0, a, 0); b.cyl('#a8201c', x + 0.7 * k, 6.4, z + 0.4 * k, 0.17 * k, 0.08, 12); };
  paper(41.4, 30.2, 0.3, 1); paper(46.8, 23.2, -0.5, 1.2); paper(48.6, 30.4, 0.1, 0.9); paper(55, 23.4, 0.7, 1); paper(58.6, 30.2, -0.2, 1.1);
  b.lathe('#2a2a38', 45.6, 6.3, 22.2, [[0, 0], [0.55, 0], [0.55, 0.55], [0.22, 0.75], [0.26, 0.95]], 16); b.stick('#f4f0e4', [45.6, 7, 22.2], [46.7, 8.9, 21.4], 0.04, 4); b.ball('#f4f0e4', 46.45, 8.5, 21.6, 0.16, 0.55, 0.05, 0.6);
  // 弦を張った胴
  b.ball('#7a3c18', 49, 6.2, 27, 4.2, 0.7, 2.2, 0, 3); b.torus('#e0b070', 49, 6.9, 27, 0.7, 0.05); b.box('#3a2012', 44.9, 6.7, 27, 1.2, 0.6, 1.4); b.box('#3a2012', 53.3, 6.7, 27, 0.5, 0.6, 2.2);
  for (let i = 0; i < 6; i++) s.stick('#d8c890', [44.4, 6.85, 26.1 + i * 0.36], [53.4, 6.85, 26.1 + i * 0.36], 0.018, 4);
  // 地球儀、砂時計、本
  b.cyl('#3a2012', 56.4, 6.5, 22, 0.8, 0.3, 16); s.torus('#d8a84a', 56.4, 8.2, 22, 1.25, 0.06, 0, 36); gl.ball('#2a5a78', 56.4, 8.2, 22, 1.12, 1.12, 1.12, 0, 3); for (const [x, y, z, k] of [[57.1, 8.7, 22.6, 0.45], [56.1, 7.9, 23, 0.35], [57.3, 8, 22.2, 0.3]]) b.ball('#a89050', x, y, z, k, k * 0.7, k * 0.5, 0.4, 1);
  for (let i = 0; i < 4; i++) b.box(['#7a2a24', '#23486a', '#4a5a30', '#8a6a3a'][i], 61.8, 6.55 + i * 0.36, 22.4, 2.6 - i * 0.25, 0.34, 1.7 - i * 0.1, 0, i * 0.17 - 0.2, 0);
  for (const y of [6.36, 8.3]) s.cyl('#c99a48', 51.5, y, 22.6, 0.55, 0.12, 14); gl.cyl('#d8b878', 51.5, 6.9, 22.6, 0.36, 0.9, 12, 0.08); gl.cyl('#a8c0c0', 51.5, 7.8, 22.6, 0.08, 0.9, 12, 4.5); for (const [u, v] of [[-0.42, 0], [0.42, 0], [0, 0.42]]) b.cyl('#5a3418', 51.5 + u, 7.3, 22.6 + v, 0.04, 1.9, 5);
  // 天びんの柱(奥)
  s.cyl('#c99a48', 57.55, 6.5, 24.7, 0.7, 0.3, 18); s.cyl('#d8a84a', 57.55, 8.3, 24.7, 0.12, 3.6, 10); s.ball('#e8c060', 57.55, 10.2, 24.7, 0.22);
  // 小ネタ: 手紙を読むはえ
  const fly = new THREE.Group(), wings = [];
  { const q = new Bag(); q.ball('#1a1a22', 0, 0.22, 0, 0.24, 0.18, 0.18, 0, 2); q.ball('#1a1a22', 0.24, 0.32, 0, 0.13); for (const s0 of [-1, 1]) { q.ball('#a82a20', 0.33, 0.37, s0 * 0.08, 0.07); q.stick('#1a1a22', [0, 0.2, 0], [0.12, 0, s0 * 0.22], 0.015); } q.box('#fffaf0', 0.55, 0.12, 0, 0.04, 0.3, 0.42, 0, 0, -0.5); fly.add(q.mesh()); }
  for (const s0 of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); m.scale.set(1, 0.5, 1); m.position.set(-0.12, 0.42, s0 * 0.16); m.rotation.x = -Math.PI / 2; fly.add(fx(m)); wings.push(m); }
  fly.position.set(46.9, 6.36, 23.6); fly.scale.setScalar(1.4); R(fly);
  anim.push((t, w) => { const near = Math.abs(w.ball.x - 45) < 4; wings.forEach((m, i) => { m.rotation.y = near ? Math.sin(t * 60 + i) * 0.8 : 0; }); fly.position.y = 6.36 + (near ? 0.5 + Math.sin(t * 5) * 0.2 : 0); });

  /* 6 群青の布と真珠、開いた窓 */
  R(slab('cloth', 52, 31.4, 72, 47, 4.4, '#17367e'));
  // 黄の上着のような布の山と、真珠の首飾り、器
  for (const [x, y, z, k] of [[57, 4.6, 33, 1.6], [58.2, 4.4, 34.8, 1.2], [67, 4.5, 31.6, 1.4]]) c.ball('#d9a822', x, y, z, k, k * 0.55, k * 0.9, 0.5, 3);
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, x = 66 + Math.cos(a) * (1.5 + 0.3 * Math.sin(a * 3)), z = 35.4 + Math.sin(a) * 2.2; s.ball('#f4f0ea', x, 4.56, z, 0.16); if (i % 6 === 0) R(halo('#ffffff', 0.34, x - 0.08, 4.72, z - 0.04, 0.8)); }
  for (let i = 0; i < 14; i++) s.ball('#eceae4', 57.4 + r() * 1.6, 4.55, 36.4 + r() * 3, 0.13 + r() * 0.08);
  s.lathe('#c9ccd8', 67.4, 4.4, 39.2, [[0, 0], [0.5, 0], [0.3, 0.2], [0.9, 0.9], [1.0, 1.3]], 22);
  b.box('#20140e', 67.6, 4.9, 33.6, 1.4, 1, 1.1); s.box('#d8a84a', 67.6, 5.45, 33.6, 1.5, 0.08, 1.2);
  R(slab('wall', 54.4, 31.4, 55.2, 47, 9.4, '#cfcab8', 5));
  // 開いた窓の枠(風の柱の奥)
  for (const z of [38.2, 45]) b.box('#e4dcc6', 58.6, 9.3, z, 0.45, 9.6, 0.45);
  b.box('#e4dcc6', 58.6, 14, 41.6, 0.45, 0.45, 7.2); b.box('#e4dcc6', 58.7, 5.4, 41.6, 0.7, 0.3, 7.2);
  for (const [z, a] of [[38.2, 0.75], [45, -0.75]]) {
    const q = new Bag(), L2 = 2.9, dir = z < 41 ? 1 : -1;
    for (let i = 0; i <= 3; i++) q.box('#3a2c20', 0, 0, dir * L2 * i / 3, 0.1, 6.4, 0.07);
    for (let i = 0; i <= 5; i++) q.box('#3a2c20', 0, -3.2 + i * 1.28, dir * L2 / 2, 0.1, 0.07, L2);
    const m = q.mesh(); m.position.set(58.9, 9.6, z); m.rotation.y = -a * 1.7 * 0 + (z < 41 ? -0.9 : 0.9); R(m);
  }
  R(beam([[58.8, 12.8, 39], [58.8, 12.8, 44], [58.8, 7, 44], [58.8, 7, 39]], [[66, 5.7, 36], [66, 5.7, 42], [61, 5.7, 40], [61, 5.7, 34]], '#ffbe5a', 0.22));
  R(motes(170, r, (u, v, w) => [59 + u * 7, 6 + v * 6 * (1 - u * 0.6), 37 + w * 7], '#ffd890', 0.09, anim));

  for (const [bag, m] of [[b, flatM()], [s, shinyM()], [c, clothM()]]) R(bag.mesh(m));
  R(gl.mesh(once('gl2', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: '#000000' }))));
  for (const [x, y, z] of [[1, 13.3, -6.4], [19.4, 11.9, -4.3], [27, 9, 13.6], [35.9, 8.8, 8.9], [57.55, 10.3, 24.9], [66.9, 5.9, 39.4]]) R(halo('#fff4d8', 0.55, x, y, z, 0.8));

  /* 7 窓の外。運河の町と、大きな雲の空 */
  const t = new Bag(), tw = new Bag(), Y = 6.6, GX = 68, GZ = 44.2;
  town.add(slab('plain', -20, -60, 140, 110, Y, '#b09c7c'));
  const canal = (x0, z0, x1, z1) => { town.add(slab('plain', x0, z0, x1, z1, Y + 0.04, '#4f7d96', 0.1)); for (let i = 0; i < 40; i++) tw.box('#f4e4b8', x0 + r() * (x1 - x0), Y + 0.06, z0 + r() * (z1 - z0), 0.5 + r() * 0.8, 0.01, 0.05); };
  canal(34, 26, 80, 31); canal(48, 30, 53, 62); canal(70, 30, 74, 40);
  for (let i = 0; i < 520; i++) {
    const x = 30 + r() * 60, z = 4 + r() * 62, dx = x - GX, dz = z - GZ, front = dx + dz;
    if (Math.hypot(dx, dz) < 5.6 || front > 7 || (z > 25 && z < 32 && x > 33) || (x > 47 && x < 54 && z > 30) || (x > 69 && x < 75 && z > 29 && z < 41)) continue;
    const far = cl(-front / 30), h = 0.9 + r() * 1.2 + far * 0.6, ry = r() < 0.5 ? 0 : Math.PI / 2;
    house(t, x, Y, z, 1.2 + r() * 0.9, 1.1, h, ['#b04a2e', '#c4623a', '#8a3a28', '#3f4f6e', '#d07a3a'][i % 5], ['#e0cca0', '#b8865a', '#f0e2c0', '#9a5a40'][i % 4], ry);
    if (i % 17 === 0) { t.box('#c9b084', x + 0.2, Y + h + 0.9, z, 0.7, 2.6, 0.7); t.cyl('#35465e', x + 0.2, Y + h + 2.9, z, 0.55, 1.6, 6, 0.02); tw.ball('#ffd870', x + 0.2, Y + h + 3.8, z, 0.12); }
  }
  for (let i = 0; i < 8; i++) { const x = 38 + i * 5 + r(), z = 27.4 + r() * 2; t.ball('#4a2a18', x, Y + 0.2, z, 1.1, 0.35, 0.45, 0, 2); t.cyl('#3a2012', x, Y + 1.5, z, 0.05, 2.4, 5); t.ball('#f4e8c4', x + 0.1, Y + 1.7, z, 0.12, 0.9, 0.6, 0, 2); }
  for (let i = 0; i < 90; i++) { const x = 40 + r() * 44, z = 14 + r() * 48; if (Math.hypot(x - GX, z - GZ) < 6 || x - GX + z - GZ > 8) continue; t.ball(['#4a6a34', '#5c7a3a', '#3c5a34'][i % 3], x, Y + 0.6, z, 0.6 + r() * 0.4, 0.8, 0.6 + r() * 0.4, 0, 1); }
  // 着地する屋根の下の塔
  t.cyl('#b8865a', GX, 7.6, GZ, 2.9, 3.2, 8); t.torus('#f0e2c0', GX, 9.0, GZ, 2.95, 0.14, Math.PI / 2, 8);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.39; t.box('#2a2430', GX + Math.cos(a) * 2.72, 7.9, GZ + Math.sin(a) * 2.72, 0.4, 0.9, 0.12, 0, -a + Math.PI / 2, 0); }
  // 遠景の畑、水路、風車
  for (let i = 0; i < 260; i++) {
    const x = -18 + r() * 120, z = -56 + r() * 110; if (x + z > 52 || (x > 24 && z > 0)) continue;
    t.box(['#8a9a48', '#c8b050', '#6a8a48', '#a8a860', '#5a86a0', '#b89858'][i % 6], x, Y + 0.02 + r() * 0.05, z, 5 + r() * 8, 0.05, 3 + r() * 5);
    if (i % 3 === 0) t.ball('#4a6a38', x + 2, Y + 0.7, z - 1, 0.8, 0.9, 0.8, 0, 1);
  }
  for (const [x, z] of [[20, 22], [40, -6], [8, 38], [56, -16], [14, 2]]) {
    t.cyl('#8a5a3a', x, Y + 1.8, z, 1.2, 3.6, 8, 0.6); t.cyl('#3a2a28', x, Y + 4, z, 0.85, 0.9, 8, 0.1);
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.5; t.box('#f0e6cc', x + 0.8 + Math.cos(a) * 1.3, Y + 3.5 + Math.sin(a) * 1.3, z + 0.8 - Math.cos(a) * 1.3, 2.6, 0.45, 0.08, 0, Math.PI / 4, a); }
  }
  town.add(t.mesh(), tw.mesh(glowM(), false));
  // 雲。下が灰紫、上が日に照った白の積み雲を町の向こうへ
  const cloud = [1, 2, 3].map((seed) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const q = cv.getContext('2d'), rr = rng(seed * 97);
    for (const [col, lift, n, size] of [['150,138,166', 0, 26, 40], ['232,206,190', -16, 40, 34], ['255,246,226', -34, 34, 24]]) for (let i = 0; i < n; i++) {
      const u = rr(), x = 70 + u * 372, hill = Math.sin(u * Math.PI), y = 190 + lift - hill * rr() * 90, rad = size * (0.5 + hill * 0.7 * rr() + 0.3), g = q.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(0.7, `rgba(${col},.85)`); g.addColorStop(1, `rgba(${col},0)`); q.fillStyle = g; q.beginPath(); q.arc(x, y, rad, 0, TAU); q.fill();
    }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  });
  [[40, 17, 4, 34], [6, 22, 40, 30], [72, 24, -16, 38], [20, 30, -10, 46], [58, 34, -40, 50], [-12, 26, 22, 40], [34, 12, -30, 30]].forEach(([x, y, z, w], i) => {
    const m = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud[i % 3], transparent: true, depthWrite: false, fog: false, toneMapped: false }))); m.position.set(x, y, z); m.scale.set(w, w * 0.5, 1); town.add(m);
    anim.push((t0) => { m.position.x = x + Math.sin(t0 * 0.05 + i) * 2; });
  });
  // 小ネタ: 屋根の小窓から、鳩時計のように顔を出す鳩
  const pigeon = new THREE.Group();
  { const q = new Bag(); q.ball('#aab4c8', 0, 0, 0, 0.42, 0.34, 0.32, 0, 2); q.ball('#c4ccdc', 0.34, 0.28, 0, 0.2, 0.2, 0.2, 0, 2); q.cyl('#e8a030', 0.58, 0.26, 0, 0.07, 0.18, 6, 0.02, 0, 0, -Math.PI / 2); for (const s0 of [-1, 1]) q.ball('#101010', 0.44, 0.34, s0 * 0.16, 0.04); q.ball('#6a7a9a', -0.1, 0.06, 0.3, 0.3, 0.16, 0.08); pigeon.add(q.mesh()); }
  pigeon.position.set(GX - 3.9, 9.4, GZ - 1.2); pigeon.scale.setScalar(1.3); pigeon.rotation.y = -0.3; town.add(pigeon);
  anim.push((t0, w) => { const k = Math.max(0, Math.sin(t0 * 2.1)); pigeon.position.x = GX - 4.2 + k * 0.8; pigeon.rotation.z = k * 0.2; });
}

/* ---- 仕掛けの形 ---- */
function mover(m, kit) {
  const { anim } = kit, g = new THREE.Group(), b = new Bag();
  if (m.type === 'tray' && m.skin === 'ray') {
    // 窓の動きで滑る、光の四角
    b.box('#f2dca0', 0, -0.08, 0, m.hw * 2, 0.14, m.hd * 2);
    const top = b.mesh(once('lit', () => painted('plain', { lit: 0.9 }))); g.add(top);
    const gl = new Bag(); for (const s of [-1, 1]) { gl.box('#fff0b8', 0, 0.01, s * (m.hd - 0.05), m.hw * 2, 0.02, 0.09); gl.box('#fff0b8', s * (m.hw - 0.05), 0.01, 0, 0.09, 0.02, m.hd * 2); }
    for (let i = -1; i <= 1; i += 2) gl.box('#ffe8a8', i * 0.45, 0.012, 0, 0.05, 0.01, m.hd * 2 - 0.2);
    g.add(gl.mesh(glowM(), false));
    const h = m.hw, d = m.hd;
    g.add(beam([[-9, 5.6, -10], [-9 + h * 2, 5.6, -10], [-9 + h * 2, 4, -10], [-9, 4, -10]], [[-h, 0, -d], [h, 0, -d], [h, 0, d], [-h, 0, d]], '#ffe4a0', 0.22));
    g.add(halo('#ffd880', 4.5, 0, -0.5, 0, 0.3));
  } else if (m.type === 'tray') {
    // 帆船。帆は奥に立てて玉を隠さない
    const w = m.hw, d = m.hd;
    b.box('#c99c5c', 0, -0.07, 0, w * 2, 0.14, d * 2); for (let i = -3; i <= 3; i++) b.box('#7a5028', 0, 0.006, i * 0.36, w * 2, 0.008, 0.035);
    b.ball('#5a3014', 0, -0.45, 0, w * 1.25, 0.52, d * 0.98, 0, 3); b.box('#d8a84a', 0, -0.17, d + 0.02, w * 2.1, 0.09, 0.09);
    b.cyl('#3a2012', -0.2, 1.7, -d - 0.12, 0.08, 3.6, 8); b.ball('#f4ead0', -0.1, 2.1, -d - 0.18, 1.15, 1.15, 0.14, 0, 3); b.stick('#3a2012', [-1.4, 3.2, -d - 0.16], [1.1, 3.2, -d - 0.16], 0.05);
    b.box('#c8402a', 0.2, 3.6, -d - 0.12, 0.7, 0.24, 0.03); b.stick('#3a2012', [w, -0.1, 0], [w + 1.1, 0.4, 0], 0.07);
    g.add(b.mesh());
    const wake = new Bag(); for (let i = 0; i < 5; i++) wake.box('#dcefe8', -w - 0.5 - i * 0.45, -0.82, (i % 2 ? 1 : -1) * (0.4 + i * 0.22), 0.6, 0.02, 0.09); g.add(wake.mesh(glowM(), false));
  } else if (m.type === 'seesaw') {
    // 真ちゅうの天びん
    const tilt = new THREE.Group(); b.box('#d8a84a', 0, -0.08, 0, m.len * 2, 0.13, m.hw * 2);
    for (const s of [-1, 1]) { b.box('#8a5a20', 0, 0.002, s * (m.hw - 0.06), m.len * 2, 0.04, 0.1); b.box('#8a5a20', s * (m.len - 0.06), 0.002, 0, 0.1, 0.04, m.hw * 2); }
    for (let i = -4; i <= 4; i++) b.box('#8a5a20', i * 0.5, 0.004, m.hw - 0.3, 0.035, 0.01, i % 2 ? 0.2 : 0.34);
    b.torus('#f0cc70', 0, 0.01, 0, 0.45, 0.025);
    tilt.add(b.mesh(shinyM())); g.add(tilt);
    const top = new THREE.Group(), q = new Bag();
    q.box('#d8a84a', 0, 0, 0, m.len * 2.3, 0.1, 0.1);
    for (const s of [-1, 1]) { const x = s * m.len * 1.12; for (const dz of [-0.4, 0.4]) q.stick('#c99a48', [x, 0, 0], [x + dz, -1.5, 0], 0.014, 3); q.lathe('#e0b458', x, -1.72, 0, [[0, 0], [0.45, 0.04], [0.6, 0.2]], 18); if (s > 0) for (let i = 0; i < 3; i++) q.cyl('#c99a48', x - 0.2 + i * 0.2, -1.55, 0, 0.09, 0.2 + i * 0.05, 8); else q.ball('#f4f0ea', x, -1.52, 0, 0.14); }
    top.add(q.mesh(shinyM())); top.position.set(0, 10.1 - m.y, -2.3); g.add(top);
    g.position.set(m.x, m.y, m.z);
    anim.push(() => { tilt.rotation.z = m.a; top.rotation.z = m.a; });
    return g;
  } else if (m.type === 'disc') {
    // 銅なべのふた
    b.cyl('#c0603a', 0, -0.09, 0, m.r, 0.16, 48); for (const k of [0.98, 0.66, 0.3]) b.torus('#eea070', 0, 0.0, 0, m.r * k, 0.028, Math.PI / 2, 48);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.ball('#f4c088', Math.cos(a) * m.r * 0.82, 0.0, Math.sin(a) * m.r * 0.82, 0.09, 0.02, 0.09); b.box('#8a3c22', Math.cos(a) * m.r * 0.48, 0.004, -Math.sin(a) * m.r * 0.48, m.r * 0.34, 0.01, 0.07, 0, a, 0); }
    g.add(b.mesh(shinyM())); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  } else if (m.type === 'arm') {
    // 風車の羽根。横に回って玉を払う
    for (const s of [-1, 1]) {
      b.box('#6a3c1c', s * m.len / 2, 0, 0, m.len, 0.14, 0.12);
      b.box('#f0e4c4', s * (m.len * 0.62), -0.02, s * 0.22, m.len * 0.72, 0.1, 0.36);
      for (let i = 0; i < 4; i++) b.box('#6a3c1c', s * (m.len * 0.3 + i * m.len * 0.22), 0.04, s * 0.22, 0.05, 0.05, 0.4);
    }
    b.cyl('#d8a84a', 0, 0.06, 0, 0.26, 0.42, 12);
    g.add(b.mesh()); g.position.set(m.x, m.y + 0.3, m.z); anim.push(() => { g.rotation.y = m.yaw; });
    const t = new Bag(); t.cyl('#b8704a', m.x, m.y - 0.45, m.z, 0.7, 0.9, 8, 0.7); const all = new THREE.Group(); all.add(g, t.mesh()); return all;
  } else if (m.type === 'bump') {
    if (m.skin === 'bread') { bread(b, 0, -0.02, 0, 0.85, 0.5); bread(b, 0.02, 0.26, -0.02, 0.62, 2); }
    else { b.cyl('#a81c1c', 0, 0.14, 0, m.r, 0.28, 20, 0.9); b.ball('#b82420', 0, 0.28, 0, m.r * 0.8, 0.1, m.r * 0.8, 0, 2); b.torus('#e05040', 0, 0.36, 0, m.r * 0.45, 0.04); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; b.ball('#981818', Math.cos(a) * m.r * 0.92, 0.04, Math.sin(a) * m.r * 0.92, 0.14, 0.06, 0.14); } }
    g.add(b.mesh(glazeM()));
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  } else return null;
  if (m.type === 'tray') { g.position.set(m.a[0], m.a[1], m.a[2]); anim.push(() => g.position.set(m.px, m.py, m.pz)); }
  return g;
}

/* 時刻。道のりの何割かで、夜明け前から夕方の金の窓へ */
const KEYS = [
  // s, 太陽色, 強さ, 空からの色, 下からの色, 補いの強さ, かすみ, 窓の色, 道の光, 影の長さ, 映り込み
  [0.00, '#8aa8e8', 1.2, '#6a80d0', '#282c48', 2.6, '#1c2650', '#6a88c8', 0.6, 5.5, 0.6],
  [0.10, '#ffc890', 1.3, '#6070b0', '#2a2838', 1.3, '#202a50', '#f0c8a0', 0.7, 3.4, 0.35],
  [0.22, '#fff4e0', 3.0, '#e0ecff', '#8a7c70', 2.0, '#8a98b8', '#fff4dc', 0.18, 2.6, 0.75],
  [0.40, '#fff8ee', 3.2, '#e4f0ff', '#a08a78', 2.2, '#aab8d0', '#f8f8ff', 0.06, 1.6, 0.8],
  [0.55, '#ffffff', 3.4, '#e8f6ff', '#a8a494', 2.3, '#b8d4e4', '#ffffff', 0, 1.0, 0.85],
  [0.72, '#ffe8c0', 3.1, '#d0e4f8', '#7a8878', 2.0, '#8aa4b0', '#ffd890', 0.06, 2.0, 0.7],
  [0.86, '#ffc87c', 3.3, '#b0c0f8', '#7a5444', 1.6, '#6a6490', '#ffb860', 0.1, 3.0, 0.55],
  [1.00, '#ffd090', 3.0, '#c8dcff', '#a07c60', 1.6, '#a8bcdc', '#ffc070', 0.05, 2.4, 0.6],
];
const cA = C('#000'), cB = C('#000');
const mixC = (out, a, b, k) => out.copy(cA.set(a)).lerp(cB.set(b), k);
let shown = 0, path = null, cum = null;
function progress(w, L) {
  if (!path) { path = L.path; cum = [0]; for (let i = 1; i < path.length; i++) cum[i] = cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); }
  const { x, z } = w.ball; let best = 1e9, at = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], dx = path[i + 1][0] - ax, dz = path[i + 1][1] - az, l2 = dx * dx + dz * dz || 1, t = cl(((x - ax) * dx + (z - az) * dz) / l2), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; at = cum[i] + t * Math.sqrt(l2); }
  }
  return at / cum[cum.length - 1];
}
let up = 0, lastT = 0;

export default {
  ground: 3,
  dust: [0.05, 0.05, '#ffe4b0'],
  thick: 0.26,
  skirt: (w) => (w.cell.mat === 'table' ? 0.3 : 0.45),
  trim: { color: '#c99a48', roughness: 0.3, metalness: 0.8, emissive: '#4a3010', emissiveIntensity: 0.5 },
  rail: { color: '#8a5a2c', roughness: 0.35, metalness: 0.2 },
  floor: { main: ['#ffffff', '#ebe6e0'], table: ['#ffffff', '#f4f0e8'] },
  mat(name) {
    if (name === 'main') return once('m-main', () => painted('floor', { lit: 0.6 }));
    if (name === 'slabs') return once('m-slabs', () => painted('plain', { lit: 1.0, side: THREE.DoubleSide }));
    if (name === 'blue') return once('m-blue', () => painted('cloth', { side: THREE.DoubleSide }));
    if (name === 'milk' || name === 'roof') return glazeM();
    return flatM();
  },
  side(name) {
    return once('side' + name, () => painted('plain', { vc: false, side: THREE.DoubleSide, color: { milk: '#b8a890', basket: '#6a4418', strings: '#5a2c10', blue: '#0e2250', roof: '#22304a', slabs: '#4a3a30' }[name] || '#5a4030' }));
  },
  paint(s, u, v, p) {
    const edge = v < 0.1 || v > 0.9;
    if (s.skin === 'slabs') { const row = Math.floor(u * 10), col = Math.floor(v * 2 + (row % 2) * 0.5), seam = Math.abs(u * 10 - row - 0.5) > 0.46 || (!edge && Math.abs(v * 2 + (row % 2) * 0.5 - col - 0.5) > 0.47); return C(edge ? '#e8d4a8' : seam ? '#6a5848' : ['#b7a288', '#a89078', '#bfae94'][(row + col * 2) % 3]); }
    if (s.skin === 'milk') return C(edge ? '#7aa0c8' : '#f4efdf').multiplyScalar(0.94 + 0.06 * Math.sin(u * 30 + v * 7));
    if (s.skin === 'basket') { const a = Math.floor(u * 36), k = Math.floor(v * 8); return C((a + k) % 2 ? '#c99448' : '#96641e'); }
    if (s.skin === 'strings') { const t = (v * 7) % 1; return C(Math.abs(t - 0.5) < 0.1 ? '#fff0c0' : u < 0.03 || u > 0.97 ? '#d8a84a' : edge ? '#a86428' : '#5a2a12'); }
    if (s.skin === 'blue') return C(edge ? '#e8c040' : (Math.floor(u * 22) % 7 === 0 ? '#3a68c0' : '#2450a8'));
    if (s.skin === 'roof') { const k = Math.floor(v * 7); return C(v > 0.9 ? '#f4e4c0' : (Math.floor(u * 36) + k) % 2 ? '#48628c' : '#354a70'); }
    return C('#d8c8a4');
  },
  rails: null,
  mover,
  float(f, kit) {
    // 窓からの風。細い筋が昇る
    const g = new THREE.Group(), n = 34, r = rng(11);
    const im = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1, 0.035), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), n)); im.frustumCulled = false; g.add(im);
    const P = Array.from({ length: n }, () => [f.x + 0.3 + r() * (f.w - 0.6), f.z + 0.3 + r() * (f.d - 0.6), r(), 0.5 + r() * 0.9]), D2 = new THREE.Object3D();
    kit.anim.push((t) => { P.forEach(([x, z, p, l], i) => { const k = (p + t * 0.42) % 1; D2.position.set(x + Math.sin(k * 6 + i) * 0.25, f.y1 + k * (f.y0 - f.y1), z + Math.cos(k * 6 + i) * 0.25); D2.scale.set(1, l * Math.sin(k * Math.PI), 1); D2.updateMatrix(); im.setMatrixAt(i, D2.matrix); }); im.instanceMatrix.needsUpdate = true; });
    return g;
  },
  goal(G) {
    const g = new THREE.Group(), b = new Bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    b.torus('#f4d265', cx, G.h + 0.05, cz, 1.05, 0.07); b.torus('#2457a8', cx, G.h + 0.04, cz, 0.75, 0.05);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.stick('#f4d265', [cx, G.h + 0.03, cz], [cx + Math.cos(a) * 0.62, G.h + 0.03, cz + Math.sin(a) * 0.62], 0.08, 3, 0.02); }
    // 風見の塔の先
    b.cyl('#5a3a20', cx - 2.2, G.h + 1.6, cz - 2.2, 0.08, 3.2, 8); b.box('#f4d265', cx - 1.8, G.h + 3, cz - 2.2, 0.8, 0.3, 0.05); b.ball('#f4d265', cx - 2.2, G.h + 3.35, cz - 2.2, 0.18);
    g.add(b.mesh(glazeM()), halo('#ffd880', 2.6, cx, G.h + 0.4, cz, 0.35));
    return g;
  },
  check(c, i, kit) {
    // 真ちゅうの燭台。通ると火がともる
    const g = new THREE.Group(), b = new Bag(), x = c.x + 0.22, z = c.z + 0.22;
    b.cyl('#c99a48', x, c.h + 0.04, z, 0.2, 0.08, 14); b.cyl('#c99a48', x, c.h + 0.28, z, 0.045, 0.46, 8); b.cyl('#c99a48', x, c.h + 0.5, z, 0.12, 0.05, 12); b.cyl('#f0e8d0', x, c.h + 0.72, z, 0.07, 0.42, 8);
    g.add(b.mesh(shinyM()));
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffd070', toneMapped: false })); flame.scale.y = 2; flame.position.set(x, c.h + 1.07, z);
    const h = halo('#ffa840', 1.3, x, c.h + 1.07, z, 0.65); g.add(flame, h);
    kit.anim.push((t, w) => { flame.visible = h.visible = w.checkIndex >= i; h.scale.setScalar(1.3 + Math.sin(t * 9 + i) * 0.1); });
    return g;
  },
  // 窓の外の夕空。室内では床に隠れる
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); [[0, '#3f66a8'], [0.45, '#8fa8c8'], [0.75, '#e8c89a'], [1, '#c98a58']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (const [cy, n, a, c] of [[0.26, 60, 0.3, '#8a8098'], [0.22, 60, 0.35, '#f8e4c8'], [0.5, 50, 0.3, '#fff0d8']]) for (let i = 0; i < n; i++) {
      const x = r() * W, y = H * (cy + (r() - 0.5) * 0.16), rad = W * (0.02 + r() * 0.07), s = g.createRadialGradient(x, y, 0, x, y, rad);
      s.addColorStop(0, c + 'cc'); s.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = s; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.globalAlpha = 1;
  },
  build(kit) { path = null; shown = 0; up = 0; build(kit); },
  mood(t, w, env) {
    const L = w.stage; if (!L?.path) return;
    const s = progress(w, L); shown += (s - shown) * Math.min(1, (env.dt || 0.016) * (Math.abs(s - shown) > 0.3 ? 50 : 2.5));
    let i = 0; while (i < KEYS.length - 2 && shown > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = cl((shown - a[0]) / (b[0] - a[0])), n = (j) => a[j] + (b[j] - a[j]) * k;
    mixC(env.sun.color, a[1], b[1], k); env.sun.intensity = n(2);
    mixC(env.fill.color, a[3], b[3], k); mixC(env.fill.groundColor, a[4], b[4], k); env.fill.intensity = n(5);
    mixC(env.haze.color, a[6], b[6], k); env.rim.intensity = 0.5; env.rim.color.copy(env.fill.color);
    U.uGlow.value = n(8); U.uShadow.value.set(n(9), Math.min(0.85, 0.36 + n(9) * 0.09)); env.scene.environmentIntensity = n(10);
    for (const p of U.panes || []) { mixC(p.color, a[7], b[7], k); }
    // 窓を出たら引いて、町と空を見せる
    const want = w.ball.z > 39 && w.ball.y > 8.5 || w.ball.x > 63.5 && w.ball.z > 38 ? 1 : 0;
    if (Math.abs(t - lastT) > 0.5) up = want; lastT = t;
    up += (want - up) * Math.min(1, (env.dt || 0.016) * 1.3);
    const cam = env.camera, d = cam.position.length();
    cam.fov = 30 + 19 * up; cam.updateProjectionMatrix(); cam.lookAt(0, 9 * up, 0);
    env.haze.near = d + 5; env.haze.far = d + 40 + up * 40;
    env.dust.visible = false;
  },
};
