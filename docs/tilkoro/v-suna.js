// 夏のおわりの砂の城の見た目。一日の時刻は玉の位置から決め、空・海・光・灯りがそれに従う
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

let PADS, TOWER, surge, WAVE;
const plan = () => ({ PADS, TOWER, surge, WAVE } = globalThis.KatamukiSuna);
const TAU = Math.PI * 2, FLOOR = -3.2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (c) => lin(c);
const clamp = (q, a = 0, b = 1) => Math.min(b, Math.max(a, q));
const smooth = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
const mix = (a, b, t) => a + (b - a) * t;
const noise = (x, y, z) => Math.sin(x * 2.1 + y * 1.3) * Math.sin(y * 2.7 - z * 1.7) * Math.sin(z * 2.3 + x * 0.9);
// 画面の手前を向く回転
const FACING = (() => { const b = V(1, 0.6, 1).normalize(), x = V(1, 0, -1).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// ───── 時刻。0 朝、1 午前、2 真昼、3 午後、4 夕立、5 夕焼け、6 宵
const ROUTE = [[31, 31, 0], [18, 30, 0.2], [11, 24, 0.7], [11, 20, 1], [5, 16, 1.2], [2.5, 8, 1.5], [2.5, -4, 1.9], [-9, -6, 2.1], [-10, -13, 2.8], [-11, -18, 3], [-19, -15, 3.2], [-16, -9, 3.7], [-21, -7, 4], [-29, -9, 4.1], [-30.6, -11, 4.7], [-31, -15, 5], [-30, -19, 5.4], [-30.6, -25, 6]];
const day = { p: 0, night: 0, rain: 0, sea: -1.3, won: 0, flash: 0 };
const phaseAt = (x, z) => {
  let best = 1e9, p = 0;
  for (let i = 1; i < ROUTE.length; i++) {
    const [ax, az, ap] = ROUTE[i - 1], [bx, bz, bp] = ROUTE[i], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best) { best = d; p = mix(ap, bp, k); }
  }
  return p;
};
const SKY = [
  { top: '#4f86b8', low: '#fbdcc0', sea: '#2a708c', foam: '#fff2e0', sun: '#ffd2a0', power: 4.1, fill: '#90b4f0', fp: 0.9 },
  { top: '#56a8e0', low: '#d8f4f4', sea: '#2fb4bc', foam: '#ffffff', sun: '#fff4e0', power: 2.8, fill: '#d8ecff', fp: 0.8 },
  { top: '#2a86dc', low: '#f4f8ec', sea: '#1594c4', foam: '#ffffff', sun: '#fffaf0', power: 3.0, fill: '#e8f0ff', fp: 0.75 },
  { top: '#6fa0c8', low: '#ffdc9a', sea: '#3a94a0', foam: '#fff2cc', sun: '#ffd088', power: 2.9, fill: '#ffe4b8', fp: 0.7 },
  { top: '#4a3f62', low: '#8c7488', sea: '#4c4866', foam: '#c8bcd4', sun: '#c8b0c8', power: 1.3, fill: '#9c88b8', fp: 1.1 },
  { top: '#48468c', low: '#ff9a62', sea: '#8a5a86', foam: '#ffd0b0', sun: '#ff9a5c', power: 2.4, fill: '#c890c0', fp: 0.8 },
  { top: '#0c1440', low: '#54589c', sea: '#141c4c', foam: '#74e4ff', sun: '#90a8ff', power: 1.0, fill: '#5868b8', fp: 0.95 },
];
const tmp = new THREE.Color(), tmp2 = new THREE.Color();
const sample = (key, out) => { const i = Math.min(5, Math.floor(day.p)), k = clamp(day.p - i); return out.set(SKY[i][key]).lerp(tmp2.set(SKY[i + 1][key]), k); };
const sampleN = (key) => { const i = Math.min(5, Math.floor(day.p)); return mix(SKY[i][key], SKY[i + 1][key], clamp(day.p - i)); };
const U = { t: { value: 0 }, night: { value: 0 }, level: { value: -1.3 }, top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sea: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, alpha: { value: 1 }, inv: { value: new THREE.Matrix4() }, morn: { value: 1 } };

// ───── 絵と材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const grain = () => once('grain', () => canvasTex(512, (g, s) => {
  const r = rng(11); g.fillStyle = '#ecebe8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 26000; i++) { const l = 190 + r() * 65 | 0; g.fillStyle = `rgb(${l},${l - 3},${l - 8})`; g.fillRect(r() * s, r() * s, 1 + r() * 2.4, 1 + r() * 2.4); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.95)' : 'rgba(160,140,120,.5)'; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 2.2, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(150,130,100,.12)'; g.lineWidth = 7;
  for (let y = 20; y < s; y += 42) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 3 + y) * 7); g.stroke(); }
}));
const SANDFX = (m) => {
  kiji.on(m, 'stone', { scale: 0.42, tone: 0.34, rough: 0.6, bump: 1.1, wear: 0, dirt: '#7a5428' });
  const grainy = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'kiji-suna-sand';
  m.onBeforeCompile = (sh, renderer) => {
    grainy(sh, renderer);
    sh.uniforms.sLevel = U.level; sh.uniforms.sT = U.t; sh.uniforms.sInv = U.inv;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sw;uniform mat4 sInv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nsw=(sInv*modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 sw;uniform float sLevel,sT;
float sh3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float sn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(sh3(i),sh3(i+vec3(1,0,0)),f.x),mix(sh3(i+vec3(0,1,0)),sh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh3(i+vec3(0,0,1)),sh3(i+vec3(1,0,1)),f.x),mix(sh3(i+vec3(0,1,1)),sh3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 vec3 nw=normalize(cross(dFdx(sw),dFdy(sw)));
 float side=1.-smoothstep(.55,.9,abs(nw.y));
 float lay=sw.y*1.15+sn3(sw*vec3(.5,.2,.5))*.9+sn3(sw*2.3)*.45;
 float fl=fract(lay),band=sn3(vec3(floor(lay)*7.31,sw.x*.5,sw.z*.5));
 diffuseColor.rgb*=mix(.93,.9+.3*band,side);
 diffuseColor.rgb*=1.-side*.34*smoothstep(.24,.02,fl)*smoothstep(.4,.65,sn3(sw*1.1));
 diffuseColor.rgb*=1.+side*.2*smoothstep(.72,1.,fl)*smoothstep(.3,.6,sn3(sw*.9+4.));
 diffuseColor.rgb*=1.+((sn3(sw*3.4)-.5)*.26+(sn3(sw*11.)-.5)*.26)*(.45+.55*side);
 float gn=sh3(floor(sw*22.));diffuseColor.rgb*=1.+(step(.9,gn)*.18-step(gn,.09)*.28)*smoothstep(.5,.1,length(fwidth(sw*22.))*.35);
 float pat=smoothstep(.6,.7,sn3(sw*.55+9.));
 float gr=sin((sw.x-sw.z)*5.+sw.y*11.+sn3(sw*1.6)*11.);
 diffuseColor.rgb*=1.-side*pat*(.17*smoothstep(.35,.95,gr)-.09*smoothstep(.35,.95,-gr));
 vec3 cell=floor(sw*7.);float hh=sh3(cell);
 if(hh>.955){float d=length((fract(sw*7.)-.5)*vec3(1.,1.7,1.));diffuseColor.rgb=mix(diffuseColor.rgb,hh>.98?vec3(.74,.62,.46):hh>.968?vec3(.72,.36,.3):vec3(.16,.09,.05),smoothstep(.46,.3,d)*(.35+.6*side));}
 float dz=sw.y-sLevel-sn3(sw*1.3)*.6;
 float wet=smoothstep(1.2,.1,dz);
 diffuseColor.rgb*=1.-.26*wet;
 float fm=smoothstep(.36,.05,abs(dz+.05))*smoothstep(.28,.6,sn3(sw*2.4+vec3(sT*.6)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.66,.52),fm*.25);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.03,.07,.1)*fm;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.5,wet);');
  };
  return m;
};
const BEACHFX = (m) => {
  kiji.on(m, 'stone', { scale: 0.5, tone: 0.3, rough: 0.5, bump: 0.8, wear: 0, dirt: '#8a6a48' });
  const grainy = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'kiji-suna-beach';
  m.onBeforeCompile = (sh, renderer) => {
    grainy(sh, renderer);
    sh.uniforms.sLevel = U.level; sh.uniforms.sT = U.t; sh.uniforms.sInv = U.inv;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bw;uniform mat4 sInv;').replace('#include <begin_vertex>', '#include <begin_vertex>\n bw=(sInv*modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 bw;uniform float sLevel,sT;
float bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 vec2 pw=bw.xz+(vec2(bn(bw.xz*1.3),bn(bw.xz*1.3+7.))-.5)*.7;
 float ps=sin(pw.x*.42+sin(pw.y*.31)*2.)*sin(pw.y*.55+pw.x*.12);
 float pool=smoothstep(.4,.5,ps),wet=smoothstep(.12,.3,ps);
 float sh2=pw.y+pw.x*.45+sin(pw.x*.33)*1.4+sin(pw.y*.5)*.8+(bn(bw.xz*.35)-.5)*3.+sin(sT*1.3+pw.x*.5)*.45;
 wet=max(wet,smoothstep(36.6,37.8,pw.y+pw.x*.45+(bn(bw.xz*.6)-.5)*3.5+sin(pw.x*.9)*.5));
 float fm=smoothstep(.7,0.,abs(sh2-43.6))*smoothstep(.45,.75,bn(bw.xz*2.6+vec2(0.,sT*.6)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.78,.7),fm*.6);
 float gn=bh(floor(bw.xz*16.));diffuseColor.rgb*=1.+(step(.92,gn)*.18-step(gn,.07)*.24)*smoothstep(.5,.1,length(fwidth(bw.xz*16.))*.35);
 diffuseColor.rgb*=.92+.14*bn(bw.xz*2.1);
 float rip=sin((pw.x*.55+pw.y)*6.5+bn(pw*.7)*5.);
 diffuseColor.rgb*=1.+rip*.09*smoothstep(.35,.65,bn(pw*.23+3.))*(1.-wet);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.5,.47),wet);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.34,.4),vec3(.05,.19,.32),smoothstep(.5,.95,ps))*(.92+.16*bn(bw.xz*3.+vec2(sT*.4,0))),pool*.92);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.7,.62),smoothstep(.028,0.,abs(ps-.43))*smoothstep(.5,.75,bn(bw.xz*3.5+sT*.25))*.55);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,.24,wet),.04,pool);');
  };
  return m;
};
const M = {
  beach: () => once('beach', () => BEACHFX(phys({ roughness: 0.82, vertexColors: true, side: THREE.DoubleSide }))),
  skin: () => once('skin', () => phys({ roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.45, sheen: 0.35, sheenRoughness: 0.5, sheenColor: '#ff9a70', vertexColors: true, side: THREE.DoubleSide })),
  cloth: () => once('cloth', () => kiji.cloth('#ffffff', { vertexColors: true, side: THREE.DoubleSide, sheenColor: '#ffffff', sheen: 0.6, scale: 0.9, tone: 0.26, bump: 0.7, wear: 0 })),
  hair: () => once('hair', () => kiji.wood('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.38, clearcoat: 0.3, up: true, scale: 1.3, tone: 0.3, bump: 0.8, wear: 0, dirt: '#140a04' })),
  straw: () => once('straw', () => kiji.cloth('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, sheen: 0.2, scale: 1.1, tone: 0.5, bump: 1.5, wear: 0, dirt: '#8a6420' })),
  sand: () => once('sand', () => SANDFX(phys({ map: grain(), bumpMap: grain(), bumpScale: 2.2, roughness: 0.86, vertexColors: true, side: THREE.DoubleSide }))),
  wet: () => once('wet', () => phys({ map: grain(), bumpMap: grain(), bumpScale: 1.1, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.14, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 1.1 })),
  matte: () => once('matte', () => phys({ roughness: 0.7, vertexColors: true, side: THREE.DoubleSide })),
  gloss: () => once('gloss', () => phys({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, vertexColors: true, side: THREE.DoubleSide })),
  pearl: () => once('pearl', () => phys({ roughness: 0.3, clearcoat: 0.8, iridescence: 0.5, vertexColors: true, side: THREE.DoubleSide })),
  metal: () => once('metal', () => kiji.brass('#ffffff', { roughness: 0.3, metalness: 0.85, vertexColors: true, side: THREE.DoubleSide, scale: 0.8, tone: 0.3, wear: 0 })),
};
// 灯りは一枚ずつ明るさを変える
const glows = [];
const glow = (color, day0, night1) => once('glow' + color + night1, () => { const m = new THREE.MeshStandardMaterial({ color: '#201408', emissive: lin(color), emissiveIntensity: day0, roughness: 0.5 }); glows.push([m, day0, night1]); return m; });

// ───── 形の道具
const O = new THREE.Object3D();
const mtx = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const paint = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3);
  for (let i = 0; i < A.count; i++) C(typeof f === 'function' ? f(A.getX(i), A.getY(i), A.getZ(i)) : f).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
// 色ごとの部品を材質ごとに一つにまとめる
const bag = () => {
  const lists = new Map();
  const add = (geo, color, p, r, s, m = M.matte) => { const g = paint(geo, color); if (p) g.applyMatrix4(mtx(p, r, s)); if (!lists.has(m)) lists.set(m, []); lists.get(m).push(g); return g; };
  add.into = (parent, cast = true) => { for (const [m, l] of lists) { const o = new THREE.Mesh(mergeGeometries(l), typeof m === 'function' ? m() : m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); } return parent; };
  return add;
};
const ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
const cap = (r, a, h = 0.5) => new THREE.SphereGeometry(r, a, 10, 0, TAU, 0, Math.PI * h);
const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rod = (r0, r1, h, k = 12, open = false) => new THREE.CylinderGeometry(r0, r1, h, k, 1, open);
const pipe = (pts, r, seg = 24, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, k);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 8);
// a から b へ渡る太さのある棒
const limb = (bg, a, b, r, color, m) => {
  const d = V(...b).sub(V(...a)), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), g = capsule(r, d.length());
  g.applyQuaternion(q); bg(g, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], null, null, m);
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
// 扇の貝。原点が蝶番で、+y へ開く
const fan = (r, ribs = 9) => {
  const g = new THREE.PlaneGeometry(1, 1, ribs * 2, 3), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) {
    const u = A.getX(i), v = A.getY(i) + 0.5, a = u * 2.2, q = v * r * (1 + 0.05 * Math.abs(Math.sin((u + 0.5) * ribs * Math.PI)));
    A.setXYZ(i, Math.sin(a) * q, Math.cos(a) * q, Math.sin(v * Math.PI * 0.55) * r * 0.36 + Math.abs(Math.sin((u + 0.5) * ribs * Math.PI)) * v * r * 0.08);
  }
  g.computeVertexNormals(); return g;
};
const clam = (q) => { const g = ball(1, 12, 6), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = 1 + 0.1 * Math.abs(Math.sin(Math.atan2(x, z + 1.1) * 14)); A.setXYZ(i, x * q * k, y * q * 0.42 * (y > 0 ? k : 0.5), z * q * 0.85 * k); } g.computeVertexNormals(); return g; };
// 巻貝。原点が口の下
const spiral = (r, h, turns = 4) => {
  const g = new THREE.PlaneGeometry(1, 1, r > 1.6 ? 60 : r > 0.6 ? 36 : 22, r > 1.6 ? 8 : r > 0.6 ? 6 : 5), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) {
    const u = A.getX(i) + 0.5, v = (A.getY(i) + 0.5) * TAU, a = u * turns * TAU, k = 1 - u * 0.93, R = r * k * 0.62, t = r * k * 0.46;
    A.setXYZ(i, Math.cos(a) * (R + Math.cos(v) * t), u * h + Math.sin(v) * t + r * 0.4, Math.sin(a) * (R + Math.cos(v) * t));
  }
  g.computeVertexNormals(); return g;
};
// しずくを垂らして積んだ塔。足元が y=0
const drip = (h, r0, seed = 1, k = 18) => {
  const n = Math.max(8, Math.round(h * 3)), pts = [];
  for (let i = 0; i <= n; i++) { const q = i / n, taper = r0 * (1 - q * 0.82); pts.push(new THREE.Vector2(Math.max(0.02, taper * (1 + 0.13 * Math.abs(Math.sin(i * 1.45 + seed)))), q * h)); }
  pts.push(new THREE.Vector2(0.001, h + r0 * 0.25));
  const g = new THREE.LatheGeometry(pts, k), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), m = 1 + 0.12 * Math.sin(Math.atan2(z, x) * 7 + y * 2.2 + seed) * (y < h ? 1 : 0); A.setXYZ(i, x * m, y, z * m); }
  g.computeVertexNormals(); return g;
};
const drops = (bg, x, y, z, n, rad, size, color, seed) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()) * rad, s = size * (0.6 + r()); bg(ball(1, 8, 6), color, [x + Math.cos(a) * q, y + s * 0.3, z + Math.sin(a) * q], null, [s, s * 0.8, s], M.sand); }
};

// ───── 床の色。場所ごとに砂の色を変える
const FLOORS = {
  wet: ['#d4bc94', '#f0dcb8'], surf: ['#ccb490', '#e8d4b0'], shell: ['#f0b8a4', '#fbdccc'], shells: ['#eeb098', '#f8d4bc'], drift: ['#b09478', '#d8c0a0'],
  court: ['#e8cc94', '#f4dcaa'], gate: ['#e4c48a', '#f0d6a0'], base: ['#e8b466', '#f8d490'], tower: ['#e6ac5c', '#f6ce86'], tower2: ['#dc9c56', '#f0c07a'],
  tunnel: ['#a67c58', '#c8a078'], hourglass: ['#e0c890', '#fff0b8'], last: ['#cc9468', '#ecbc8c'], top: ['#c4a080', '#ead0ac'],
};
const paintSheet = (skin, u, v, p) => {
  const [a, b] = FLOORS[skin] || ['#d8c090', '#e8d8b0'];
  const n = noise(p[0] * 0.8, p[1], p[2] * 0.8), edge = skin in PADS ? v : Math.abs(v - 0.5) * 2;
  const c = tmp.set(a).lerp(tmp2.set(b), clamp(0.5 + n * 1.2));
  if (skin === 'wet') c.lerp(tmp2.set('#a08868'), smooth(0.72, 0.86, edge + noise(p[0] * 2, 0, p[2] * 2) * 0.12) * (1 - smooth(0.9, 0.99, edge)) * 0.9);
  else if (skin === 'hourglass') c.lerp(tmp2.set('#b89458'), smooth(0.6, 1, Math.sin(u * 46 + edge * 5)) * 0.6);
  else if (skin === 'shell' || skin === 'top') { const a2 = u * TAU; c.lerp(tmp2.set('#f0d4a8'), smooth(0.7, 1, Math.abs(Math.sin(a2 * 9))) * v * 0.35).lerp(tmp2.set('#c87a68'), smooth(0.9, 1, v)); }
  else if (skin === 'court' || skin === 'gate' || skin === 'base') { c.lerp(tmp2.set('#b8883c'), smooth(0.04, 0, Math.abs(v - 0.62)) * 0.5 + smooth(0.86, 1, v) * 0.55); }
  else c.lerp(tmp2.set('#8a6a48'), smooth(0.72, 1, edge) * 0.38);
  return c;
};

// 上の面と、道の縁から海の下まで裾を広げた砂の土手
const bankMesh = (s, ground = FLOOR) => {
  const skin = s.skin, k = 2, nu = s.round ? s.nu : s.nu * k, nv = s.nv, W = nu + 1;
  const pos = [], col = [], uv = [], idx = [], at = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = s.at(i / nu, j / nv); at.push(p); pos.push(...p); const c = paintSheet(skin, i / nu, j / nv, p); col.push(c.r, c.g, c.b); uv.push(p[0] / 4, p[2] / 4);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; idx.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  top.setIndex(idx); top.computeVertexNormals();
  const n = top.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i);
  if (up < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; top.setIndex(idx); top.computeVertexNormals(); }
  const group = new THREE.Group(), o = new THREE.Mesh(top, skin === 'wet' || skin === 'surf' ? M.wet() : M.sand()); o.receiveShadow = o.castShadow = true; group.add(o);
  if (skin === 'wet' || skin === 'surf') for (const j of [0, nv]) {
    const edge = Array.from({ length: 25 }, (_, i) => { const p = at[j * W + Math.round(i / 24 * nu)]; return [p[0], p[1] + 0.02, p[2]]; });
    group.add(new THREE.Mesh(pipe(edge, 0.13, 72, 5), new THREE.MeshStandardMaterial({ color: '#b8a078', roughness: 0.85 })));
  }
  if (skin === 'drift') return group;
  // 土手
  const sides = s.round ? [[(i) => nv * W + i, (i) => nv * W + i - (i < nu ? 0 : 0)]] : [[(i) => i, (i) => nv * W + i], [(i) => nv * W + i, (i) => i]];
  const ends = s.round ? [] : [[(j) => j * W, nv], [(j) => j * W + nu, nv]];
  const bp = [], bc = [], bu = [], bi = [];
  const band = (line, out) => {
    const L = 6, base = bp.length / 3;
    let run = 0;
    line.forEach((p, i) => {
      if (i) run += Math.hypot(p[0] - line[i - 1][0], p[2] - line[i - 1][2]);
      const h = Math.max(0.3, p[1] - ground), o2 = out(i), flare = Math.min(1.25, 0.25 + h * 0.13);
      for (let l = 0; l <= L; l++) {
        const q = l / L, y = p[1] - 0.02 - h * q, lump = l === 0 ? 0 : 0.16 * noise(p[0] * 1.7, y * 2.4, p[2] * 1.7) + (l % 2 ? 0.17 : -0.03) + Math.max(0, noise(p[0] * 0.55 + 2, y * 0.7, p[2] * 0.55)) * 0.75 * Math.min(1, q * 2) + noise(p[0] * 3.9, y * 5, p[2] * 3.9) * 0.1, f = l === 0 ? 0 : (l === 1 ? 0.04 : 0.06 + flare * 1.2 * q ** 1.6) + lump;
        bp.push(p[0] + o2[0] * f, y, p[2] + o2[1] * f); bu.push(run / 4, y / 4);
        const strat = 0.5 + 0.5 * Math.sin(y * 5.5 + noise(p[0], y, p[2]) * 3);
        const c = tmp.set((FLOORS[skin] || ['#d0b080'])[0]).lerp(tmp2.set('#8a6440'), 0.28 + strat * 0.2 + smooth(1, 0, y - ground - 1.5) * 0.3);
        if (l === 1) c.lerp(tmp2.set('#e8c890'), 0.2); else if (l) c.lerp(tmp2.set(l % 2 ? '#e8c890' : '#4a3040'), 0.12);
        bc.push(c.r, c.g, c.b);
      }
    });
    for (let i = 0; i < line.length - 1; i++) for (let l = 0; l < L; l++) { const a = base + i * (L + 1) + l, b = a + L + 1; bi.push(a, b, b + 1, a, b + 1, a + 1); }
  };
  const norm = (x, z) => { const d = Math.hypot(x, z) || 1; return [x / d, z / d]; };
  if (s.round) {
    const c = at[0], line = Array.from({ length: nu + 1 }, (_, i) => at[nv * W + i]);
    band(line, (i) => norm(line[i][0] - c[0], line[i][2] - c[2]));
  } else {
    for (const j of [0, nv]) {
      const line = Array.from({ length: nu + 1 }, (_, i) => at[j * W + i]);
      band(line, (i) => { const other = at[(j ? 0 : nv) * W + i]; return norm(line[i][0] - other[0], line[i][2] - other[2]); });
    }
    for (const i of [0, nu]) {
      const line = Array.from({ length: nv + 1 }, (_, j) => at[j * W + i]), q = at[(nv >> 1) * W + i], q2 = at[(nv >> 1) * W + (i ? i - 2 : 2)], d = norm(q[0] - q2[0], q[2] - q2[2]);
      band(line, () => [d[0] * 0.3, d[1] * 0.3]);
    }
  }
  const bank = new THREE.BufferGeometry();
  bank.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bank.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); bank.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2));
  bank.setIndex(bi); bank.computeVertexNormals();
  const b = new THREE.Mesh(bank, M.sand()); b.receiveShadow = b.castShadow = true; group.add(b);
  return group;
};
const sheets = [];
const shores = [];
const lampAt = [];
// 岸からの近さを描いた地図。x -60〜52、z -58〜54
const shoreTex = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 512, height: 512 }));
shoreTex.flipY = false;
const drawShores = () => {
  const c = shoreTex.image, g = c.getContext('2d'), k = c.width / 112, X = (x) => (x + 60) * k, Z = (z) => (z + 58) * k;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighten'; g.lineCap = g.lineJoin = 'round';
  for (let n = 0; n <= 16; n++) {
    const q = n / 16, grow = 4.6 * (1 - q), v = Math.round(q * 255);
    g.strokeStyle = g.fillStyle = `rgb(${v},${v},${v})`;
    for (const [x, z, r] of shores) { g.beginPath(); g.arc(X(x), Z(z), (r + grow - 0.6) * k, 0, TAU); g.fill(); }
    for (const [s] of sheets) {
      if (s.skin === 'drift') continue;
      if (s.round) { const a = s.at(0, 0), b = s.at(0, 1); g.beginPath(); g.arc(X(a[0]), Z(a[2]), (Math.hypot(b[0] - a[0], b[2] - a[2]) + grow) * k, 0, TAU); g.fill(); continue; }
      const a = s.at(0.5, 0), b = s.at(0.5, 1); g.lineWidth = (Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.6 + grow * 2) * k; g.beginPath();
      for (let i = 0; i <= 24; i++) { const p = s.at(i / 24, 0.5); g[i ? 'lineTo' : 'moveTo'](X(p[0]), Z(p[2])); }
      g.stroke();
    }
  }
  shoreTex.needsUpdate = true;
};

// ───── 子ども。向きは手前、足元が原点、背は約 3
const faceParts = (bg, y, look = {}) => {
  const skin = M.skin, gl = M.gloss, hair = M.hair;
  for (const s of [-1, 1]) {
    bg(ball(0.105, 12, 9), '#f6d0ae', [s * 0.21, y + 0.03, 0.5], null, [1, 0.85, 0.5], skin);
    if (look.smile) {
      bg(new THREE.TorusGeometry(0.092, 0.024, 8, 20, Math.PI), '#3a2014', [s * 0.21, y + 0.01, 0.565], null, null, gl);
      for (let i = 0; i < 3; i++) bg(rod(0.004, 0.012, 0.07, 5), '#3a2014', [s * (0.29 + i * 0.012), y + 0.075 - i * 0.032, 0.55], [0, 0, -s * (0.6 + i * 0.4)], null, gl);
    } else {
      bg(ball(0.082, 12, 9), '#fffaf4', [s * 0.21, y + 0.035, 0.52], null, [1.1, 0.95, 0.6], gl);
      bg(ball(0.058, 14, 10), '#5a3218', [s * 0.21 - s * 0.008, y + 0.028, 0.56], null, [1, 1.05, 0.5], gl);
      bg(ball(0.032, 10, 8), '#120804', [s * 0.21 - s * 0.008, y + 0.028, 0.588], null, [1, 1, 0.4], gl);
      bg(ball(0.017, 8, 6), '#ffffff', [s * 0.21 + 0.014, y + 0.056, 0.604], null, null, gl);
      bg(new THREE.TorusGeometry(0.09, 0.017, 6, 20, Math.PI * 0.86), '#3a2014', [s * 0.21, y + 0.04, 0.57], [0, 0, Math.PI * 0.07], [1.05, 0.95, 1], gl);
    }
    bg(ball(0.12, 12, 9), '#f29484', [s * 0.34, y - 0.13, 0.462], [0, s * 0.62, 0], [1, 0.66, 0.34], skin);
    bg(new THREE.TorusGeometry(0.13, 0.017, 6, 16, Math.PI * 0.55), '#5a3820', [s * 0.21, y + 0.105, 0.555], [-0.2, s * 0.25, Math.PI * 0.22], null, hair);
  }
  bg(ball(0.055, 12, 9), '#eeb08a', [0, y - 0.075, 0.6], null, [1, 0.85, 0.9], skin);
  bg(rod(0.018, 0.038, 0.13, 10), '#f2c29c', [0, y - 0.015, 0.568], [-0.3, 0, 0], null, skin);
  bg(ball(0.085, 12, 8), '#9c3428', [0, y - 0.212, 0.525], null, [1.25, look.smile ? 0.55 : 0.3, 0.35], gl);
  bg(new THREE.TorusGeometry(0.115, 0.016, 6, 20, Math.PI), '#c85848', [0, y - 0.195, 0.548], [0, 0, Math.PI], [1, 0.75, 1], skin);
  if (look.smile) bg(cube(0.12, 0.022, 0.02), '#fff8ee', [0, y - 0.198, 0.56], null, null, gl);
};
const head = (bg, y, q) => {
  const hs = new THREE.SphereGeometry(0.6, 32, 24), A = hs.attributes.position;
  // ほおは張り、あごは細く少し前へ
  for (let i = 0; i < A.count; i++) { const u = A.getY(i) / 0.6, x = A.getX(i), z = A.getZ(i), jaw = smooth(-0.3, -1, u), cheek = Math.exp(-((u + 0.3) ** 2) * 18); A.setXYZ(i, x * (1 - 0.24 * jaw + 0.045 * cheek), A.getY(i) * (1 - 0.03 * jaw), z * (1 - 0.1 * jaw) + (z > 0 ? 0.035 * jaw : 0)); }
  hs.computeVertexNormals(); bg(hs, '#f2c29c', [0, y, 0], null, [1, 1.02, 0.95], M.skin);
  faceParts(bg, y, q);
  bg(new THREE.SphereGeometry(0.645, 30, 11, 0, TAU, 0, Math.PI * 0.42), q.hair, [0, y + 0.03, -0.03], [-0.42, 0, 0], null, M.hair);
  // 前髪と横の髪は束で
  const lock = (pts, r0) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))); for (let k = 0; k < 3; k++) { const a = c.getPoint(k / 3), b = c.getPoint((k + 1) / 3); along(bg, [a.x, a.y, a.z], [b.x, b.y, b.z], r0 * (1 - k * 0.29), r0 * (1 - (k + 1) * 0.29), q.hair, M.hair); } };
  for (let i = 0; i < 11; i++) { const a = -0.95 + i * 0.19, x = Math.sin(a), c = Math.cos(a); lock([[x * 0.36, y + 0.56, c * 0.36], [x * 0.55 + 0.03, y + 0.42 - Math.abs(a) * 0.1, c * 0.53], [x * 0.58 + 0.09, y + 0.24 - Math.abs(a) * 0.18 + (i % 2) * 0.05, c * 0.55]], 0.075); }
  for (const s of [-1, 1]) {
    lock([[s * 0.53, y + 0.32, 0.22], [s * 0.62, y + 0.05, 0.24], [s * 0.56, y - 0.22, 0.28]], 0.07);
    bg(ball(0.11, 12, 9), '#eeb690', [s * 0.6, y - 0.06, -0.02], null, [0.55, 1.1, 0.85], M.skin);
    bg(new THREE.TorusGeometry(0.055, 0.016, 6, 14, Math.PI * 1.4), '#d88c6c', [s * 0.66, y - 0.06, -0.01], [0, s * Math.PI / 2, -0.4], null, M.skin);
    if (q.girl) {
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; lock([[s * (0.64 + Math.cos(a) * 0.06), y - 0.02, -0.14 + Math.sin(a) * 0.08], [s * (0.73 + Math.cos(a) * 0.17), y - 0.24, -0.14 + Math.sin(a) * 0.16], [s * (0.7 + Math.cos(a) * 0.05), y - 0.52 - (k % 2) * 0.07, -0.08 + Math.sin(a) * 0.05]], 0.11); }
      bg(new THREE.TorusGeometry(0.11, 0.05, 10, 20), '#e8506a', [s * 0.65, y + 0.01, -0.14], [Math.PI / 2, s * 0.4, 0], null, M.cloth);
    }
  }
  if (q.hat) {
    const tilt = [-0.22, 0, 0];
    bg(rod(0.98, 1.04, 0.06, 36), '#eccb7c', [0, y + 0.5, -0.12], tilt, null, M.straw);
    bg(new THREE.TorusGeometry(1.035, 0.035, 5, 40), '#c8a050', [0, y + 0.5, -0.12], [Math.PI / 2 - 0.22, 0, 0], null, M.straw);
    for (const rr of [0.7, 0.8, 0.9]) bg(new THREE.TorusGeometry(rr, 0.016, 3, 36), '#d8b058', [0, y + 0.532 + (rr - 0.5) * 0.001, -0.12], [Math.PI / 2 - 0.22, 0, 0], [1, 1, 0.6], M.straw);
    bg(new THREE.SphereGeometry(0.6, 30, 9, 0, TAU, 0, Math.PI * 0.46), '#f4d890', [0, y + 0.46, -0.11], tilt, [1, 0.85, 1], M.straw);
    bg(new THREE.CylinderGeometry(0.58, 0.6, 0.14, 30, 1, true), q.hat, [0, y + 0.6, -0.14], tilt, null, M.cloth);
  }
};
const kid = (q) => {
  const g = new THREE.Group(), bg = bag(), skin = '#eab48c';
  for (const s of [-1, 1]) { limb(bg, [s * 0.24, 0.12, 0], [s * 0.2, 0.9, 0], 0.13, skin); bg(ball(0.17, 10, 8), '#8a5a3c', [s * 0.25, 0.08, 0.1], null, [1, 0.5, 1.5]); limb(bg, [s * 0.2, 0.9, 0], [s * 0.14, 1.2, 0], 0.19, q.pants); }
  bg(rod(0.3, 0.42, 0.85, 14), q.shirt, [0, 1.55, 0], null, [1, 1, 0.75]); bg(cap(0.31, 14), q.shirt, [0, 1.96, 0], null, [1, 0.55, 0.75]);
  if (q.stripe) for (const y of [1.4, 1.62, 1.84]) bg(new THREE.TorusGeometry(0.385 - (y - 1.4) * 0.16, 0.025, 5, 18), q.stripe, [0, y, 0], [Math.PI / 2, 0, 0], [1, 0.75, 1]);
  const arms = q.arms || [[-0.66, 1.2, 0.1], [0.66, 1.2, 0.1]];
  [-1, 1].forEach((s, i) => { const e = arms[i]; limb(bg, [s * 0.34, 1.86, 0], [s * 0.34 + (e[0] - s * 0.34) * 0.4, 1.86 + (e[1] - 1.86) * 0.4, e[2] * 0.4], 0.13, q.shirt); limb(bg, [s * 0.34 + (e[0] - s * 0.34) * 0.4, 1.86 + (e[1] - 1.86) * 0.4, e[2] * 0.4], e, 0.085, skin); bg(ball(0.12, 8, 6), skin, e); });
  limb(bg, [0, 1.9, 0], [0, 2.2, 0], 0.11, skin);
  head(bg, 2.62, q);
  return bg.into(g);
};
const SIS = { shirt: '#f4647a', pants: '#3c6cb0', hair: '#4a2a1c', girl: true, hat: '#e8506a', smile: true };
const BRO = { shirt: '#f8f4ec', stripe: '#2f7ac8', pants: '#e8a03c', hair: '#2c1c14', hat: '#2f7ac8', smile: true };
// ひざをついた子ども。足元が原点で +z を向く。hands は左右の手首、elbows はひじ
const folds = (profile, n, depth, seed) => {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), a = Math.atan2(z, x), m = 1 + depth * Math.sin(a * n + y * 5 + seed) * Math.sin(a * 3 + y * 9) + depth * 0.7 * Math.sin(a * n * 0.5 + seed); A.setXYZ(i, x * m, y, z * m); }
  g.computeVertexNormals(); return g;
};
const along = (bg, a, b, r0, r1, color, m) => {
  const d = V(...b).sub(V(...a)), len = d.length(), g = rod(r1, r0, len, Math.max(r0, r1) < 0.08 ? 6 : 12, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); bg(g, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], null, null, m);
};
const kneel = (q, o) => {
  const g = new THREE.Group(), bg = bag(), skin = '#eab48c', m = M.cloth;
  const lb = (a, b, r, c) => { const mm = c === skin ? M.skin : m, d = V(...b).sub(V(...a)), g = new THREE.CapsuleGeometry(r, d.length(), 2, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); bg(g, c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], null, null, mm); }, ab = (a, b, r0, r1, c) => along(bg, a, b, r0, r1, c, c === skin ? M.skin : m);
  const dot = (r, c, p, s, rot) => bg(ball(r, 8, 6), c, p, rot, s, c === skin ? M.skin : m);
  for (const s of [-1, 1]) {
    lb([s * 0.2, 0.62, -0.12], [s * 0.3, 0.36, 0.28], 0.2, q.pants); lb([s * 0.3, 0.36, 0.28], [s * 0.34, 0.17, 0.56], 0.135, skin);
    bg(new THREE.TorusGeometry(0.2, 0.03, 6, 18), '#fff0d8', [s * 0.29, 0.38, 0.26], [-0.55, 0, 0], null, m);
    lb([s * 0.34, 0.15, 0.52], [s * 0.3, 0.13, -0.4], 0.11, skin); dot(0.15, skin, [s * 0.3, 0.12, -0.52], [0.9, 0.7, 1.3]);
  }
  const body = folds([[0.34, 0], [0.31, 0.22], [0.33, 0.55], [0.39, 0.82], [0.34, 0.98], [0.16, 1.08], [0.001, 1.1]], 9, 0.055, q.girl ? 1 : 4);
  body.applyMatrix4(mtx([0, 0.6, -0.12], [0.27, 0, 0], [1, 1, 0.76])); bg(body, q.shirt, null, null, null, m);
  if (q.stripe) for (const y of [0.25, 0.48, 0.71]) bg(new THREE.TorusGeometry(0.335 + y * 0.07, 0.025, 5, 24), q.stripe, [0, 0.6 + y * 0.96, -0.12 + y * 0.27], [Math.PI / 2 + 0.27, 0, 0], [1.02, 0.78, 1], m);
  if (q.girl) { const sk = folds([[0.74, 0], [0.7, 0.06], [0.52, 0.28], [0.35, 0.52]], 11, 0.11, 2); sk.applyMatrix4(mtx([0, 0.3, 0.02], [-0.12, 0, 0], [1, 1, 1.05])); bg(sk, '#e85070', null, null, null, m); }
  else { const sk = folds([[0.4, 0], [0.37, 0.2], [0.34, 0.34]], 7, 0.08, 5); sk.applyMatrix4(mtx([0, 0.5, -0.1], [0.1, 0, 0], [1, 1, 0.8])); bg(sk, q.pants, null, null, null, m); }
  bg(new THREE.TorusGeometry(0.17, 0.045, 8, 28), '#fff8ec', [0, 1.65, 0.19], [Math.PI / 2 + 0.3, 0, 0], null, m);
  for (const [y, z] of [[1.47, 0.34], [1.3, 0.33], [1.13, 0.3]]) dot(0.033, q.girl ? '#fff0d0' : '#2f5a90', [0, y, z], [1, 1, 0.55]);
  [-1, 1].forEach((s, i) => {
    const sh = [s * 0.34, 1.52, 0.14], w = o.hands[i], e = o.elbows[i], mid = sh.map((v, k) => v + (e[k] - v) * 0.62);
    dot(0.16, q.shirt, sh);
    ab(sh, mid, 0.165, 0.135, q.shirt); ab(sh.map((v, k) => v + (mid[k] - v) * 0.86), mid, 0.152, 0.15, '#fff0d8');
    lb(mid, e, 0.115, skin); ab(e, w, 0.122, 0.078, skin); dot(0.122, skin, e);
    if (o.bare && o.bare === i + 1) return;
    const d = V(...w).sub(V(...e)).normalize(), x = V(0, 1, 0).cross(d).normalize(), at = (f, l, u = 0) => [w[0] + d.x * f + x.x * l, w[1] + d.y * f + u, w[2] + d.z * f + x.z * l];
    dot(0.105, skin, at(0.08, 0), [1, 0.65, 1.1]);
    for (let f = -1.5; f <= 1.5; f++) {
      const len = 0.15 - Math.abs(f - 0.3) * 0.022, p0 = at(0.12, f * 0.052), p1 = at(0.12 + len * 0.6, f * 0.064, 0.008), p2 = at(0.12 + len, f * 0.069, -0.045);
      ab(p0, p1, 0.031, 0.025, skin); ab(p1, p2, 0.025, 0.017, skin); dot(0.026, skin, p1); dot(0.018, skin, p2);
    }
    const t0 = at(0.03, -s * 0.08), t1 = at(0.11, -s * 0.15, -0.01), t2 = at(0.18, -s * 0.15, -0.035);
    ab(t0, t1, 0.044, 0.032, skin); ab(t1, t2, 0.032, 0.021, skin); dot(0.033, skin, t1); dot(0.022, skin, t2);
    // そで口の折り返しとボタン
    const cuff = sh.map((v, k) => v + (mid[k] - v) * 0.93); dot(0.035, '#ffd23c', [cuff[0], cuff[1], cuff[2] + 0.16]);
  });
  lb([0, 1.6, 0.17], [0, 1.95, 0.28], 0.11, skin);
  bg.into(g);
  const h = new THREE.Group(), hb = bag(); head(hb, 0, q); hb.into(h);  h.position.set(0, 2.36, 0.34); h.rotation.set(0.14, o.look || 0, o.tilt || 0); g.add(h);
  return g;
};
// 子どもが座る砂の盛り上がり。上が平らで、すそは崩れて海へ落ちる
const mound = (rx, rz, top, seed, beach) => {
  const prof = beach ? [[0.001, top + 0.06], [0.25, top + 0.04], [0.48, top + 0.02], [0.62, top - 0.04], [0.72, top - 0.35], [0.8, top - 0.6], [0.9, top - 1.15], [1.0, top - 1.6], [1.12, top - 2.3], [1.34, -3.4]] : [[0.001, top + 0.1], [0.45, top + 0.05], [0.72, top - 0.08], [0.82, top - 0.5], [0.86, top - 1.3], [1.0, top - 1.8], [1.02, top - 3], [1.2, top - 3.8], [1.34, -3.4]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), beach ? 96 : 48), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = 1 + (r > 0.5 ? 0.09 * Math.sin(a * 5 + seed) + 0.06 * Math.sin(a * 11 + y * 2 + seed * 3) + 0.04 * (beach ? 0 : Math.sin(a * 23 + y * 4)) : 0); A.setXYZ(i, x * rx * k, y + (beach && r > 0.6 ? 0.22 * noise(x * 7, seed, z * 7) : beach && r > 0.2 ? 0.07 * noise(x * 19, seed, z * 19) : 0), z * rz * k); g.attributes.uv.setXY(i, A.getX(i) / 4, A.getZ(i) / 4 + (r > 0.75 ? y / 4 : 0)); }
  g.computeVertexNormals();
  return paint(g, (x, y, z) => (y > top - 0.3 ? (noise(x * 0.4, 1, z * 0.5) > 0.05 ? '#f0d8a4' : '#e4c488') : '#c8a06c'));
};

// 大人。パラソルの下に座っている
const parasol = (x, z, y) => {
  const g = new THREE.Group(), bg = bag();
  bg(rod(0.09, 0.09, 4.6, 8), '#d8d0c0', [0, 2.3, 0]);
  const c = new THREE.ConeGeometry(2.7, 1.1, 32, 1, true), A = c.attributes.position;
  const cg = paint(c, '#ffffff'), col = cg.attributes.color, pa = cg.attributes.position;
  for (let i = 0; i < pa.count; i += 3) { const a = Math.atan2(pa.getZ(i) + pa.getZ(i + 1) + pa.getZ(i + 2), pa.getX(i) + pa.getX(i + 1) + pa.getX(i + 2)), q = C(Math.floor((a / TAU + 1) * 8) % 2 ? '#e85a50' : '#fff4dc'); for (let k = 0; k < 3; k++) col.setXYZ(i + k, q.r, q.g, q.b); }
  const top = new THREE.Mesh(cg, M.matte()); top.position.y = 4.7; g.add(top); A;
  bg(cube(3.4, 0.06, 2.4), '#5ab0d0', [0, 0.03, 0.2]);
  for (const [s, shirt, hair] of [[-0.8, '#5c8c5c', '#2a1c14'], [0.8, '#e8a8c0', '#4a2c20']]) {
    limb(bg, [s, 0.35, 0], [s, 1.35, -0.1], 0.34, shirt); limb(bg, [s, 0.3, 0.1], [s + s * 0.1, 0.55, 0.9], 0.17, '#4a5a80'); limb(bg, [s + s * 0.1, 0.55, 0.9], [s, 0.2, 1.5], 0.12, '#e8b490');
    bg(ball(0.36, 14, 10), '#f0c098', [s, 2, -0.05]); bg(cap(0.39, 14, 0.5), hair, [s, 2.02, -0.09], [-0.4, 0, 0]);
    for (const e of [-0.12, 0.12]) bg(ball(0.04, 6, 5), '#2a1a12', [s + e, 2.02, 0.3]);
    bg(new THREE.TorusGeometry(0.09, 0.018, 5, 10, Math.PI), '#a04438', [s, 1.88, 0.3], [0, 0, Math.PI]);
    bg(new THREE.TorusGeometry(0.2, 0.05, 6, 16), '#fff6e4', [s, 1.64, -0.08], [Math.PI / 2 + 0.2, 0, 0]);
    for (const e of [-1, 1]) {
      const sh = [s + e * 0.34, 1.42, -0.06], el = [s + e * 0.5, 0.96, 0.18], w = [s + e * 0.2, 0.92, 0.62];
      along(bg, sh, el, 0.13, 0.1, shirt); along(bg, el, w, 0.085, 0.065, '#e8b490'); bg(ball(0.1, 8, 6), '#e8b490', [w[0] - e * 0.04, w[1], w[2] + 0.08], null, [1, 0.7, 1.2]);
    }
    if (s < 0) { bg(cube(0.5, 0.05, 0.36), '#fff6e0', [s, 0.99, 0.74], [-0.6, 0, 0]); bg(cube(0.54, 0.03, 0.4), '#b84838', [s, 0.955, 0.75], [-0.6, 0, 0]); }
    else { bg(rod(0.14, 0.11, 0.3, 12), '#f8f0e0', [s, 1.02, 0.72]); bg(new THREE.TorusGeometry(0.09, 0.025, 5, 12), '#f8f0e0', [s + 0.16, 1.02, 0.72]); }
  }
  bg.into(g); g.position.set(x, y, z); g.quaternion.copy(FACING); return g;
};
// 上から垂れる大きな手。指先が原点
const hand = () => {
  const g = new THREE.Group(), bg = bag(), skin = '#eeb88e';
  bg(ball(0.8, 22, 16), skin, [0.45, 1.75, -0.25], [0, 0, -0.5], [0.95, 0.8, 0.55]);
  limb(bg, [-0.15, 1.6, 0], [-0.2, 0.9, 0.1], 0.2, skin); limb(bg, [-0.2, 0.9, 0.1], [0, 0.2, 0.1], 0.17, skin);
  limb(bg, [0.55, 1.25, 0.2], [0.35, 0.65, 0.3], 0.2, skin); limb(bg, [0.35, 0.65, 0.3], [0.06, 0.14, 0.15], 0.16, skin);
  for (const [i, x] of [[0, 0.55], [1, 0.95], [2, 1.3]]) { limb(bg, [x, 1.9 - i * 0.05, -0.2], [x + 0.25, 1.2 + i * 0.1, 0.05 - i * 0.2], 0.19 - i * 0.015, skin); limb(bg, [x + 0.25, 1.2 + i * 0.1, 0.05 - i * 0.2], [x, 0.85 + i * 0.15, 0.1 - i * 0.2], 0.16 - i * 0.015, skin); }
  along(bg, [0.75, 2.15, -0.35], [1.05, 2.5, -0.45], 0.42, 0.34, skin);
  for (const [x, y, z] of [[0.02, 0.1, 0.27], [0.03, 0.12, 0.3]]) bg(ball(0.09, 8, 6), '#f8d0c0', [x, y, z], null, [0.9, 1.2, 0.5], M.gloss);
  return bg.into(g);
};

// ───── 海
const seaMat = () => once('sea', () => new THREE.ShaderMaterial({
  uniforms: { t: U.t, night: U.night, top: U.top, low: U.low, sea: U.sea, foam: U.foam, alpha: U.alpha, inv: U.inv, morn: U.morn, shore: { value: shoreTex } }, transparent: true, depthWrite: false,
  vertexShader: 'uniform mat4 inv;varying vec3 wp,ep;void main(){vec4 q=modelMatrix*vec4(position,1.);ep=q.xyz;wp=(inv*q).xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `uniform sampler2D shore;uniform float t,night,alpha,morn;uniform vec3 top,low,sea,foam;varying vec3 wp,ep;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 float a=(wp.x+wp.z)*.707,b=(wp.x-wp.z)*.707;
 float far=smoothstep(20.,110.,distance(ep,cameraPosition));
 float n=vn(vec2(b*.22,a*.55-t*.35)),m=vn(vec2(b*.8,a*1.9-t*1.1));
 vec3 c=mix(sea*.78,sea*1.12,n);
 c=mix(c,low,smoothstep(.45,.85,vn(vec2(b*.1,a*.32-t*.12)))*.55);
 float w=sin(a*1.05-t*1.5+vn(vec2(b*.3,a*.2))*3.2);
 c=mix(c,foam,smoothstep(.95,1.,w)*smoothstep(.45,.75,vn(vec2(b*.5,a*.3-t*.3)))*.75);
 c+=foam*smoothstep(.8,.92,m)*.12;
 vec2 g=wp.xz;
 float d=texture2D(shore,(g-vec2(-60.,-58.))/112.).r;
 d=clamp(d+((vn(g*.55+vec2(0.,t*.25))-.5)*.22+(vn(g*1.9-vec2(t*.3,0.))-.5)*.08)*step(.01,d),0.,1.);
 float open=1.-smoothstep(.0,.45,d),blot=vn(g*.13)*.7+vn(g*.47)*.3;
 c*=1.-.34*open*smoothstep(.45,.75,blot);
 c=mix(c,sea*1.45+low*.08,open*smoothstep(.55,.8,vn(vec2(b*.05+7.,a*.16)))*.5);
 float sha=smoothstep(.2,.85,d);
 vec3 bed=mix(sea*1.5,vec3(.74,.55,.27),.6)*(1.-.72*night);
 bed*=.82+.3*vn(g*2.6)+.12*sin((a+vn(g*.4)*2.)*5.5);
 bed*=1.-.35*smoothstep(.68,.8,vn(g*1.15+3.));
 bed*=1.-.42*morn;
 c=mix(c,bed,sha*.72);
 float ca=1.-abs(vn(g*1.7+vec2(t*.4,0.))-vn(g*1.9-vec2(0.,t*.35)))*3.2;
 c+=foam*smoothstep(.72,1.,ca)*sha*(.24-.14*night);
 float ring=sin(d*30.+t*1.8+vn(g*.8)*4.);
 c=mix(c,foam,smoothstep(.7,.98,ring)*smoothstep(.3,.55,d)*smoothstep(.99,.75,d)*smoothstep(.3,.68,vn(g*1.3-t*.2))*(.75-.3*night));
 c=mix(c,foam,smoothstep(.7,.78,d)*smoothstep(.92,.82,d)*smoothstep(.3,.62,vn(g*2.8+t*.6))*.75);
 c=mix(c,sea*.95,smoothstep(.55,.95,dot(c,vec3(.333))-dot(sea,vec3(.333))+.5)*morn*.45);
 float s=(1.-morn)*step(.994,h(floor(vec2(b,a)*7.)))*smoothstep(.3,1.,sin(t*3.+h(floor(vec2(a,b)*7.))*30.)*.5+.5);
 c+=mix(vec3(1.),vec3(.25,.85,1.2)*1.8,night)*s*(.5+night);
 c+=vec3(.1,.55,.9)*night*smoothstep(.62,.95,vn(vec2(b*.45,a*.45-t*.2)))*.35;
 c=mix(c,low,far*.72);
 c=mix(c,sea*.85,smoothstep(.5,.72,vn(vec2(b*.035,a*.17-t*.05))+(vn(vec2(b*.2,a*.9))-.5)*.3)*far*.6);
 c=mix(c,foam,smoothstep(.7,.85,vn(vec2(b*.09,a*.6-t*.2)))*far*(1.-far*.6)*.35);
 float near=morn*(1.-smoothstep(-8.,14.,distance(ep,cameraPosition)-length(cameraPosition)));
 c*=mix(vec3(1.),vec3(.28,.52,.72),near);
 gl_FragColor=vec4(c,mix(alpha,1.,max(max(far,near*.9),smoothstep(.25,.8,night))));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
}));
const skyDome = () => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), new THREE.ShaderMaterial({
    uniforms: { t: U.t, night: U.night, top: U.top, low: U.low }, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,night;uniform vec3 top,low;varying vec3 d;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
void main(){vec3 n=normalize(d);vec3 c=mix(low,mix(low,top,.55),smoothstep(-.02,.13,n.y));c=mix(c,top,smoothstep(.1,.46,n.y));c=mix(c,top*.72,smoothstep(.45,.95,n.y));
 c+=low*vec3(.24,.1,.02)*pow(max(dot(n,normalize(vec3(-.85,.12,-.3))),0.),5.)*(1.-night);
 c=mix(c,low*1.08,smoothstep(.62,.95,sin(n.y*70.+sin(atan(n.z,n.x)*5.)*2.4)*.5+.5)*smoothstep(.02,.06,n.y)*smoothstep(.2,.09,n.y)*(.35+.3*sin(atan(n.z,n.x)*3.+1.))*(1.-night));
 c+=vec3(1.)*night*step(.996,h(floor(n*120.)))*smoothstep(.05,.2,n.y)*(.6+.4*sin(t*2.+h(floor(n*120.+3.))*20.));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  }));
  o.renderOrder = -10; o.frustumCulled = false; return fx(o);
};

// ───── 動くもの
const crabMover = (m, { anim }) => {
  const g = new THREE.Group(), bg = bag(), legs = [];
  // 乗り台は大きな巻貝の殻の口
  bg(rod(1.05, 0.95, 0.16, 20), '#f4c8a8', [0, -0.09, 0], null, null, M.pearl);
  bg(new THREE.TorusGeometry(1.02, 0.11, 8, 28), '#e8906c', [0, 0.0, 0], [Math.PI / 2, 0, 0], null, M.pearl);
  bg(spiral(1.3, 1.5, 3.5), (x, y) => (Math.sin(y * 9) > 0.4 ? '#d87858' : '#f4bc94'), [-1.55, -1.15, 0], [0, 0, 0.55], null, M.pearl);
  bg(ball(0.55, 16, 12), '#e86850', [0, -0.7, 0], null, [1.3, 0.7, 1], M.gloss);
  for (const s of [-1, 1]) {
    bg(rod(0.06, 0.08, 0.55, 8), '#e86850', [0.95, -0.35, s * 0.32], [0, 0, -0.6]);
    bg(ball(0.17, 12, 9), '#ffffff', [1.14, -0.08, s * 0.32], null, null, M.gloss); bg(ball(0.09, 10, 8), '#1a1008', [1.27, -0.05, s * 0.32], null, null, M.gloss);
    bg(ball(0.3, 12, 9), '#f07858', [1.25, -0.82, s * 0.8], [0, -s * 0.5, 0], [1.4, 0.75, 0.8], M.gloss);
  }
  bg.into(g);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = new THREE.Group(), l = bag(); limb(l, [0, 0, 0], [0.1, 0.1, s * 0.6], 0.1, '#e86850'); limb(l, [0.1, 0.1, s * 0.6], [0.2, -0.55, s * 0.9], 0.07, '#d85840'); l.into(q); q.position.set(0.4 - i * 0.45, -0.75, s * 0.5); g.add(q); legs.push(q); }
  anim.push((t, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); const go = m.going ? 1 : 0.1; legs.forEach((q, i) => { q.rotation.y = Math.sin(w.t * 11 + i * 2.1) * 0.32 * go; }); });
  return g;
};
const boatMover = (m, { anim }) => {
  const g = new THREE.Group(), bg = bag();
  const leaf = new THREE.CircleGeometry(1, 40), A = leaf.attributes.position;
  for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), k = 1 + 0.16 * Math.abs(Math.cos(a)) ** 8; A.setXYZ(i, x * k * 1.35, -0.015 + smooth(0.75, 1, r) * 0.28, y * k * 1.12); }
  leaf.computeVertexNormals();
  bg(leaf, (x, y, z) => (Math.abs(z) < 0.04 || Math.abs(Math.sin((Math.abs(x) - Math.abs(z)) * 8)) < 0.14 ? '#b8dc70' : '#3c9048'), null, null, null, M.gloss);
  bg(rod(0.04, 0.04, 1.2, 6), '#e8dcc0', [-0.95, 0.6, -0.6]); bg(new THREE.ConeGeometry(0.42, 0.8, 3), '#fff6e0', [-0.66, 0.85, -0.6], [0, 0, -Math.PI / 2], [1, 1, 0.08]);
  bg.into(g);
  anim.push((t) => { g.position.set(m.px, m.py, m.pz); g.rotation.y = Math.sin(t * 1.3) * 0.04; });
  return g;
};
const dripMover = (m, { anim }) => {
  const g = new THREE.Group(), bg = bag();
  bg(rod(1.2, 0.8, 0.3, 22), '#f0bc70', [0, -0.151, 0], null, null, M.sand);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; bg(ball(0.2, 10, 8), i % 2 ? '#e8ac60' : '#f6cc88', [Math.cos(a) * 1.08, -0.2 - (i % 3) * 0.06, Math.sin(a) * 1.08], null, [1, 1.1 + (i % 3) * 0.3, 1], M.sand); }
  const t2 = drip(3.2, 0.75, 3); bg(t2, '#d89c54', [0, -3.5, 0], null, null, M.sand);
  bg.into(g); anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
};
const lidMover = (m, { anim }) => {
  const g = new THREE.Group(), bg = bag();
  const R = m.r, V2 = (x, y) => new THREE.Vector2(x, y), prof = [V2(0.001, -0.62), V2(R * 0.55, -0.62), V2(R * 0.82, -0.56), V2(R - 0.03, -0.44), V2(R + 0.05, -0.38), V2(R + 0.05, -0.32), V2(R - 0.02, -0.28), V2(R - 0.02, -0.17)];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; prof.push(V2(R - 0.01 + Math.cos(a) * 0.1, -0.075 + Math.sin(a) * 0.085)); }
  for (let i = 1; i <= 18; i++) { const q = R * 0.94 * (1 - i / 18); prof.push(V2(Math.max(0.001, q), -0.014 + (i % 3 === 1 ? 0.03 : i % 3 === 2 ? 0.004 : -0.022))); }
  bg(new THREE.LatheGeometry(prof, 56), (x, y, z) => { const d = Math.hypot(x, z); if (y > -0.05 && d < R * 0.93) { const i = Math.round(18 * (1 - d / (R * 0.94))) % 3; return i === 2 || i < 0 ? '#8a6848' : Math.floor(Math.atan2(z, x) / TAU * 16 + 16) % 2 ? (i ? '#d8b890' : '#f4e4c4') : (i ? '#c08870' : '#dca890'); } return y < -0.43 ? '#8a6a34' : '#d8a84c'; }, null, null, null, M.pearl);
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; bg(ball(0.075, 8, 6), i % 2 ? '#f0e4cc' : '#b88c3c', [Math.cos(a) * (R - 0.01), -0.23, -Math.sin(a) * (R - 0.01)], [0, a, 0], [0.8, 1.2, 1], M.pearl); }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; bg(ball(0.06, 8, 5), '#d8a84c', [Math.cos(a) * R * 0.66, -0.012, Math.sin(a) * R * 0.66], null, [1, 0.55, 1], M.metal); }
  for (const r of [0.45, 0.85]) bg(new THREE.TorusGeometry(m.r * r, 0.03, 6, 56), '#c89858', [0, 0.0, 0], [Math.PI / 2, 0, 0], null, M.metal);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; bg(fan(0.45, 6), ['#f4a0a8', '#ffe0a0', '#a8d8f0'][i % 3], [Math.cos(a) * 1.3, 0.012, Math.sin(a) * 1.3], [-Math.PI / 2, 0, a], [1, 1, 0.12], M.pearl); }
  bg.into(g); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
};
const scoopMover = (m, { anim }) => {
  const g = new THREE.Group(), bg = bag(), red = '#e8382c';
  const blade = new THREE.CircleGeometry(1, 30), A = blade.attributes.position;
  for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i); A.setXYZ(i, x * 0.85, 0.02 + smooth(0.7, 1, Math.hypot(x, y)) * 0.12 * (y > -0.3 ? 0.2 : 1), y * 1.05); }
  blade.computeVertexNormals(); bg(blade, red, null, null, null, M.gloss);
  limb(bg, [0, -0.02, 0.95], [0, -0.1, 2.0], 0.17, red, M.gloss);
  bg(new THREE.TorusGeometry(0.3, 0.1, 8, 24), red, [0, -0.1, 2.35], [Math.PI / 2, 0, 0], null, M.gloss);
  bg.into(g); g.position.set(m.x, m.y, m.z);
  let last = -9; anim.push((t, w) => { if (m.hit && m.hit !== last) last = m.hit; const a = w.t - last, k = a >= 0 && a < 0.9 ? (a < 0.16 ? a / 0.16 * -0.12 : Math.exp(-(a - 0.16) * 5) * Math.cos((a - 0.16) * 18) * 0.45) : 0; g.rotation.x = k; });
  return g;
};
const dropletMover = (m, { anim }) => {
  const g = new THREE.Group(), bg = bag();
  bg(drip(0.55, 0.32, 5, 14), '#f4c478', null, null, null, M.sand); bg.into(g);
  anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  return g;
};

// 灯りの貝。区切りと終点の目印
const lamp = (bg, x, y, z, s, color) => {
  lampAt.push([x, y, z]);
  bg(fan(0.6 * s), color, [x, y - 0.05, z], [-0.35, Math.PI / 4, 0], null, M.pearl);
  bg(ball(0.13 * s, 10, 8), '#fffaf0', [x + 0.14 * s, y + 0.13 * s, z + 0.14 * s], null, null, M.pearl);
};

export default {
  ground: FLOOR, dust: [0.012, 0.02, '#ffe8c0'], trim: null, thick: 0.2,
  floor: { main: ['#ffffff', '#f4ecdc'] },
  mat() { return M.sand(); },
  side() { return M.sand(); },
  sheet(s) { plan(); const g = bankMesh(s); sheets.push([s, g]); return g; },
  rails() { return new THREE.Group(); },
  mover(m, kit) {
    const f = { crab: crabMover, leafboat: boatMover, drip: dripMover, lid: lidMover, scoop: scoopMover, droplet: dropletMover }[m.skin];
    return f ? f(m, kit) : null;
  },
  check(c, i, { anim }) {
    const g = new THREE.Group(), bg = bag(), x = c.x + 0.2, z = c.z + 0.2;
    lamp(bg, x, c.h + 0.05, z + c.d - 0.3, 0.7, '#ffb0a0'); lamp(bg, x + c.w - 0.3, c.h + 0.05, z, 0.7, '#ffb0a0'); bg.into(g);
    const m = new THREE.MeshStandardMaterial({ color: '#402810', emissive: lin('#9fe8ff'), emissiveIntensity: 0 });
    for (const [px, pz] of [[x, z + c.d - 0.3], [x + c.w - 0.3, z]]) { const q = new THREE.Mesh(ball(0.12, 10, 8), m); q.position.set(px + 0.12, c.h + 0.42, pz + 0.12); g.add(q); }
    anim.push((t, w) => { m.emissiveIntensity = w.checkIndex >= i ? 2.6 : 0.05; });
    return g;
  },
  goal(G) {
    const g = new THREE.Group(), bg = bag(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bg(fan(0.45, 7), i % 2 ? '#ffb8a8' : '#fff0d0', [x + Math.cos(a) * 1.25, G.h + 0.03, z + Math.sin(a) * 1.25], [-Math.PI / 2 + 0.25, -a + Math.PI / 2, 0], null, M.pearl); }
    bg.into(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 60), glow('#6fe4ff', 0.9, 3.4)); ring.rotation.x = Math.PI / 2; ring.position.set(x, G.h + 0.06, z); g.add(ring);
    return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#9cc4e0'); q.addColorStop(1, '#e8f0ee'); g.fillStyle = q; g.fillRect(0, 0, W, H); },

  build(kit) {
    plan();
    const { group, anim, world, lv } = kit, r = rng(7);
    shores.length = 0; lampAt.length = 0; kiji.foot(-1e3, 0); kiji.light([0, 1, 0], 1, 1); let drawn = false;
    anim.push(() => { if (drawn) return; drawn = true; drawShores(); });
    const dome = skyDome(); group.add(dome); dome.onBeforeRender = () => U.inv.value.copy(group.matrixWorld).invert();
    const sea = fx(new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 1, 1), seaMat())); sea.rotation.x = -Math.PI / 2; sea.renderOrder = 2; sea.position.set(0, -1.3, 0); group.add(sea);
    anim.push((t, w) => { sea.position.y = day.sea; dome.position.copy(w.ball); });

    const deco = bag();
    const lit = [], light = (rad, x, y, z, sy = 1.25) => { const g = ball(rad, 7, 6); g.applyMatrix4(mtx([x, y, z], null, [1, sy, 1])); lit.push(g); };
    // 1 朝。波打ちぎわの泡の線と、道ばたの貝
    for (let i = 0; i < 26; i++) { const x = 15 + r() * 18, z = 33.2 + r() * 2.4 - (x < 19 ? 1 : 0), s = 0.11 + r() * 0.15; if (i % 3) deco(fan(s * 1.3), ['#e0c4a0', '#d89888', '#c8ac8c'][i % 3], [x, -0.97, z], [-Math.PI / 2 + 0.08, r() * TAU, 0], null, M.pearl); else deco(spiral(s, s * 1.8), '#f0d8c0', [x, -1.1, z], [0.9, r() * TAU, 0], null, M.pearl); }
    const foamMat = new THREE.MeshBasicMaterial({ color: '#f4e8d8', transparent: true, opacity: 0.5, depthWrite: false });
    for (let k = 0; k < 3; k++) {
      const pts = []; for (let i = 0; i <= 40; i++) pts.push([10 + i * 0.65, 0, 34.6 + Math.sin(i * 0.9 + k * 2) * 0.35 + Math.sin(i * 2.3) * 0.12]);
      const o = fx(new THREE.Mesh(pipe(pts, 0.07 - k * 0.018, 90, 4), foamMat)); o.scale.y = 0.3; group.add(o);
      anim.push((t, w) => { const q = surge(w.t + 2 - k * 0.5); o.position.set(0, day.sea + 0.06, -q * 1.7 + k * 1.1); o.visible = day.p < 1.6; });
    }
    // 寄せ波の坂を走る波
    const tongue = (() => {
      const pts = [[16.3, 0.08, 30.1], [13.6, 0.6, 28.6], [11.9, 1.55, 25.9], [11.1, 2.5, 23.5], [11, 2.62, 22.4]], curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
      return [0, 1, 2].map((k) => {
        const o = fx(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1 - k * 0.02, 6, 30, Math.PI), foamMat)); group.add(o);
        anim.push((t, w) => { const q = ((w.t / WAVE) - k * 0.07 + 1) % 1, s = surge(w.t - k * 0.3), u = clamp(q * 2); const p = curve.getPoint(u), d = curve.getTangent(u); o.position.copy(p); o.position.y += 0.07; o.rotation.set(-Math.PI / 2, 0, Math.atan2(-d.x, -d.z)); o.scale.set(1, 0.45, 0.5); o.visible = s > 0.15; });
        return o;
      });
    })();
    // 砂の城づくりの道具と、朝のふたり
    const bucket = (x, y, z, s) => { deco(rod(0.6, 0.45, 0.9, 20, true), '#e8382c', [x, y + 0.45 * s, z], null, s, M.gloss); deco(rod(0.45, 0.45, 0.04, 20), '#b82820', [x, y + 0.03, z], null, s); deco(new THREE.TorusGeometry(0.58, 0.03, 6, 24, Math.PI), '#ffd23c', [x, y + 0.9 * s, z], [0, Math.PI / 4, 0], s, M.gloss); };
    const walkers = new THREE.Group();
    for (const [q, dx, s] of [[{ ...SIS, smile: false, arms: [[-0.6, 1.2, 0.1], [0.75, 1.15, 0.2]] }, 0, 0.82], [{ ...BRO, smile: false }, 1.6, 0.68]]) { const k = kid(q); k.scale.setScalar(s); k.position.set(dx, 0, -dx); walkers.add(k); k.quaternion.copy(FACING); }
    const pail = bag(); pail(rod(0.34, 0.25, 0.5, 18, true), '#e8382c', [0.72, 0.62, 0.2], null, null, M.gloss); pail(new THREE.TorusGeometry(0.32, 0.02, 5, 18, Math.PI), '#ffd23c', [0.72, 0.86, 0.2]); pail.into(walkers);
    group.add(walkers); anim.push((t) => { const k = (t * 0.12) % 9; walkers.position.set(17 - k * 0.6, day.sea - 0.05 + Math.abs(Math.sin(t * 3)) * 0.07, 22 + k * 0.6 - 2); walkers.visible = day.p < 1.4; });
    // 遠くの大人
    for (const [x, z] of [[21, 17], [-16, 16], [-42, -8]]) { const p = parasol(x, z, 0.3); group.add(p); // 砂の洲は潮に合わせて上がり、大人はぬれない
      const isle = new THREE.Mesh(paint(ball(4.6, 20, 10), '#ecd4a0'), M.sand()); isle.scale.set(1.35, 0.2, 1.35); group.add(isle); shores.push([x, z, 6]); anim.push(() => { p.position.y = day.sea + 0.5; isle.position.set(x, day.sea - 0.35, z); }); }

    // 朝だけ現れる浜。潮が満ちると沈む
    const beach = new THREE.PlaneGeometry(64, 60, 56, 54); beach.rotateX(-Math.PI / 2); beach.translate(8, 0, 12);
    const BA = beach.attributes.position, bcol = new Float32Array(BA.count * 3);
    for (let i = 0; i < BA.count; i++) {
      const x = BA.getX(i), z = BA.getZ(i), shore = z + x * 0.45 + Math.sin(x * 0.33) * 1.4 + Math.sin(z * 0.5) * 0.8 + noise(x * 0.35, 9, z * 0.35) * 3.4;
      const out = Math.max(smooth(44, 52, shore), smooth(-20, -28, x), smooth(30, 39, x), smooth(-8, -16, z));
      const pool = smooth(0.25, 0.7, Math.sin(x * 0.42 + Math.sin(z * 0.31) * 2) * Math.sin(z * 0.55 + x * 0.12));
      const y = -1.02 - pool * 0.02 + Math.sin(x * 1.7 + z * 1.2 + Math.sin(x * 0.53 + z * 0.31) * 3) * 0.028 + noise(x * 1.3, 5, z * 1.3) * 0.035 - out * 2.6;
      BA.setY(i, y);
      tmp.set('#bca890').lerp(tmp2.set('#e2c494'), smooth(30, 8, shore));
      tmp.multiplyScalar(1 + 0.13 * noise(x * 0.8, 2, z * 0.8) + 0.09 * noise(x * 2.3, 7, z * 2.3));
      tmp.toArray(bcol, i * 3);
    }
    beach.setAttribute('color', new THREE.BufferAttribute(bcol, 3)); beach.computeVertexNormals();
    const uvb = beach.attributes.uv; for (let i = 0; i < uvb.count; i++) uvb.setXY(i, BA.getX(i) / 4, BA.getZ(i) / 4);
    const shoreMesh = new THREE.Mesh(beach, M.beach()); shoreMesh.receiveShadow = true; group.add(shoreMesh);
    anim.push(() => { shoreMesh.position.y = -Math.max(0, day.sea + 1.25) * 1.6; shoreMesh.visible = day.sea < -0.4; });
    for (let i = 0; i < 60; i++) { const x = -4 + r() * 36, z = 6 + r() * 32, s = 0.1 + r() * 0.14; if (i % 4 === 0) deco(spiral(s, s * 1.8), '#e8c8a8', [x, -1.05, z], [1.2, r() * TAU, 0], null, M.pearl); else deco(fan(s * 1.5, 7), ['#e0c4a0', '#d89080', '#b8a0b8'][i % 3], [x, -0.99, z], [-Math.PI / 2 + 0.06, r() * TAU, 0], null, M.pearl); }
    // 低い朝日で長い影を落とすもの。型抜きの砂の山と、立てたままのスコップと旗
    for (const [x, z, k] of [[29.4, 27.2, 1], [30.7, 25.6, 0.8], [31.6, 28.3, 0.65], [21.2, 37.2, 0.75]]) {
      deco(rod(0.42 * k, 0.62 * k, 0.75 * k, 16), '#d0a870', [x, -1.04 + 0.37 * k, z], null, null, M.sand);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; deco(ball(0.11 * k, 6, 4), '#d8b078', [x + Math.cos(a) * 0.26 * k, -1.04 + 0.78 * k, z + Math.sin(a) * 0.26 * k], null, [1, 0.8, 1], M.sand); }
    }
    for (const [x, z, c] of [[30.2, 26.6, '#e85a50'], [32.3, 24.2, '#3c7cb0'], [22.3, 36.2, '#e8a030']]) {
      deco(rod(0.035, 0.045, 1.5, 6), '#a88458', [x, -0.35, z]);
      deco(new THREE.PlaneGeometry(0.6, 0.36, 6, 2), c, [x + 0.21, 0.2, z - 0.21], [0, Math.PI / 4, 0]);
    }
    deco(pipe([[28.4, -1.1, 24.4], [28.6, -0.1, 24.5]], 0.07, 4, 8), '#c89050', null, null, null, M.matte);
    deco(new THREE.TorusGeometry(0.17, 0.05, 6, 14), '#e8382c', [28.63, 0.06, 24.52], [0, Math.PI / 4, 0], null, M.gloss);
    // 子どもの足あと
    for (let i = 0; i < 26; i++) { const x = 30 - i * 0.75, z = 25.5 + i * 0.12 + (i % 2) * 0.55; deco(ball(0.22, 8, 5), '#c0ac94', [x, -1.04, z], [0, 1.4, 0], [1, 0.12, 1.6], M.wet); }

    // 2 貝の丘
    for (let i = 0; i < 40; i++) {
      const a = r() * TAU, q = 3.1 + r() * 0.9, x = PADS.shell[0] + Math.cos(a) * q, z = PADS.shell[1] + Math.sin(a) * q;
      if (z < 18.6 || z > 22.2) deco(clam(0.22 + r() * 0.26), ['#f8a890', '#fbd0c0', '#fff0e4', '#e89070'][i % 4], [x, 0.6 + r() * 1.2, z], [0.8 - r() * 0.4, -a + Math.PI / 2, r() - 0.5], null, M.pearl);
    }
    for (const [x, z, y, s] of [[14.6, 18, 0.5, 2.2], [7, 20.5, 0.2, 1.7], [8.6, 11.6, 1.2, 2.4], [-1.4, 18, 1.6, 1.5], [6.6, 12.8, 2.0, 1.3], [-2.8, 11, 1.0, 2.0], [14.5, 13.5, 0, 1.8]]) deco(spiral(s, s * 1.9), (px, py, pz) => (Math.sin(Math.atan2(pz, px) * 9 + py * 2) > 0.35 ? '#c8644c' : '#f8d8c0'), [x, y - 1.8, z], [1.15, r() * TAU, 0.2], null, M.pearl);
    for (let i = 0; i < 34; i++) { const p = [[10.2, 16.2], [7.6, 15.2], [5.2, 16.4], [2.8, 15.4]][i % 4], a = r() * TAU; deco(clam(0.1 + r() * 0.08), ['#e0b898', '#d8887a', '#d8b070'][i % 3], [p[0] + Math.cos(a) * 1.55, 2.6 + r() * 0.6, p[1] + Math.sin(a) * 1.55], [0.3, r() * TAU, 0], null, M.pearl); }
    // 流木の橋
    for (const e of [-1, 1]) deco(pipe([[2.45 + e * 0.86, 4.32, 13.4], [2.55 + e * 0.8, 4.4, 10.5], [2.4 + e * 0.82, 4.36, 8.6], [2.5 + e * 0.95, 4.3, 6.5]], 0.2, 40, 9), (x, y, z) => (Math.sin(z * 7 + x * 9) > 0.6 ? '#8a6e52' : '#c4a888'), null, null, null, M.matte);
    deco(pipe([[2.45, 3.95, 13.2], [2.5, 4.1, 9.5], [2.5, 3.9, 6.6]], 0.34, 30, 9), '#9a7c5c');
    for (const [z, s] of [[11.6, 1], [8, -1]]) deco(pipe([[2.5, 4, z], [2.5 + s * 1.3, 3.2, z + 0.4], [2.5 + s * 1.7, 0, z + 0.9], [2.5 + s * 2.2, -2.5, z + 1]], 0.22, 20, 7), '#a8896a');

    // 3 城の門と堀
    const tower = (x, z, y0, h, rad, color, seed, flag) => {
      shores.push([x, z, rad * 1.1]);
      deco(drip(h, rad, seed), color, [x, y0, z], null, null, M.sand);
      for (let i = 0; i < Math.floor(h * rad * 1.3); i++) { const q = r() * 0.75, a = r() * TAU, rr = rad * (1 - q * 0.82) * 1.05; deco(ball(1, 5, 3), color, [x + Math.cos(a) * rr, y0 + q * h, z + Math.sin(a) * rr], null, [0.12 + r() * 0.1, 0.22 + r() * 0.16, 0.12 + r() * 0.1], M.sand); }
      if (flag) {
        const top = y0 + h + rad * 0.2; deco(rod(0.035, 0.035, 1.4, 5), '#d8b880', [x, top + 0.6, z]);
        deco(new THREE.PlaneGeometry(0.9, 0.55, 8, 4), (px, py) => (Math.floor((px + 5) * 9) % 2 ? flag : '#fff8e8'), [x + 0.33, top + 1.02, z - 0.33], [0, Math.PI / 4, 0]);
      }
    };
    // 窓は指で押した穴。夜に灯る
    const windows = (x, z, y0, h, rad, ys, n) => { for (const q of ys) for (let i = 0; i < n; i++) { const a = -0.2 + i * (2 / Math.max(1, n - 1)) * 1.0 + (q % 2) * 0.3, rr = rad * (1 - q / h * 0.82) * 1.17; const ox = x + Math.cos(a) * rr, oz = z + Math.sin(a) * rr; light(0.19, ox, y0 + q, oz); deco(new THREE.TorusGeometry(0.22, 0.06, 4, 10), '#c89458', [ox + Math.cos(a) * 0.05, y0 + q, oz + Math.sin(a) * 0.05], [0, Math.PI / 2 - a, 0], [0.85, 1.28, 1], M.sand); } };
    // 門。跳ね橋の先の二本の塔
    for (const [x, z, h] of [[-13.3, -4.2, 6.4], [-6.4, -9.6, 7.2], [6.6, -7.6, 5.4], [3.2, -10, 7.4], [-4.6, -12, 6]]) { tower(x, z, FLOOR, h + 3.2, 1.25, '#f2dca4', x, h > 6 ? '#e8506a' : '#3c8ce0'); windows(x, z, FLOOR, h + 3.2, 1.25, [h + 0.2, h - 1.8], 3); }
    deco(pipe([[-13.3, 5.4, -4.2], [-12, 7.2, -8], [-9, 7.6, -10], [-6.4, 6, -9.6]], 0.45, 30, 10), '#eed498', null, null, null, M.sand);
    // 堀の水。波が来ると走る
    const moatPic = canvasTex(256, (g2, n) => {
      const gr = g2.createRadialGradient(n / 2, n / 2, n * 0.08, n / 2, n / 2, n / 2); gr.addColorStop(0, '#1c7894'); gr.addColorStop(0.55, '#34acbe'); gr.addColorStop(0.86, '#86d4c4'); gr.addColorStop(0.95, '#d8d4a4'); gr.addColorStop(1, '#f8fcf4'); g2.fillStyle = gr; g2.fillRect(0, 0, n, n);
      const q = rng(41); g2.strokeStyle = 'rgba(235,255,250,.3)'; g2.lineWidth = 1.6;
      for (let i = 0; i < 150; i++) { const x = q() * n, y = q() * n, w = 5 + q() * 11; g2.beginPath(); g2.moveTo(x - w, y); g2.quadraticCurveTo(x, y + (q() - 0.5) * w * 1.6, x + w, y + (q() - 0.5) * 5); g2.stroke(); }
    });
    const moatMat = new THREE.MeshPhysicalMaterial({ map: moatPic, roughness: 0.08, clearcoat: 1, bumpMap: moatPic, bumpScale: 1.4, transparent: true, opacity: 0.9 });
    const moat = fx(new THREE.Mesh(new THREE.CircleGeometry(5.5, 40), moatMat)); moat.rotation.x = -Math.PI / 2; moat.position.set(-3.2, 3.4, -5.5); group.add(moat);
    deco(rod(5.6, 6.2, 6, 36, true), '#e8d098', [-3.2, 0.7, -5.5], null, null, M.sand);
    for (let k = 0; k < 4; k++) { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 4, 48, Math.PI * 1.4), foamMat)); o.rotation.x = -Math.PI / 2; group.add(o); anim.push((t) => { const q = (t / 3 + k / 4) % 1; o.position.set(-3.2, 3.45, -5.5); o.scale.setScalar(0.6 + q * 4.2); o.rotation.z = k * 1.9 + t * 0.2; o.visible = q < 0.92; }); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, q = 5.6 + r() * 0.2; deco(ball(1, 8, 6), '#f4dca0', [-3.2 + Math.cos(a) * q, 3.7, -5.5 + Math.sin(a) * q], null, [0.45, 0.3, 0.45], M.sand); }
    for (const k2 of ['court', 'gate', 'base']) { const [px, pz, pr, py] = PADS[k2]; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; if (Math.cos(a) + Math.sin(a) > -0.35) continue; deco(rod(0.17, 0.24, 0.42, 7), '#f4d898', [px + Math.cos(a) * (pr + 0.12), py + 0.16, pz + Math.sin(a) * (pr + 0.12)], null, null, M.sand); } for (let i = 0; i < 9; i++) { const a = -0.1 + i * 0.22; deco(fan(0.34, 6), i % 2 ? '#f8a890' : '#fff0e0', [px + Math.cos(a) * (pr + 0.35), py - 0.7, pz + Math.sin(a) * (pr + 0.35)], [-0.25, Math.PI / 2 - a, 0], null, M.pearl); } }
    bucket(5.8, 5.6, -2.6, 1.1); drops(deco, 4.8, 5.55, -7.4, 30, 0.7, 0.09, '#f8e4b0', 21);

    // 4 しずくの塔
    tower(TOWER.x, TOWER.z, FLOOR, 18.6, 2.9, '#e4a85c', 2, '#f07830'); windows(TOWER.x, TOWER.z, FLOOR, 18.6, 2.9, [11.5, 13.4], 3);
    for (const [a, q, h, rad] of [[-2.9, 7.4, 13, 1.1], [-2.0, 7.6, 16, 1.3], [-1.0, 7.8, 12.4, 1], [0.9, 7.6, 8.4, 1.1], [2.3, 5.8, 9.4, 1.2]]) { const x = TOWER.x + Math.cos(a) * q, z = TOWER.z + Math.sin(a) * q; tower(x, z, FLOOR, h, rad, '#e0a054', a * 3, a < -1.5 ? '#38a860' : '#e8506a'); }
    for (const [x, z, y] of [[-13.7, -10.4, 7.1], [-7.0, -10.8, 7.1], [-13.4, -12.6, 7.1]]) { drops(deco, x, y, z, 12, 0.3, 0.12, '#f0bc6c', x * 7); deco(drip(1.1, 0.34, x), '#e8b064', [x, y, z], null, null, M.sand); }
    const sis = hand(); group.add(sis);
    const falling = new THREE.Mesh(paint(ball(0.22, 12, 10), '#e8b064'), M.sand()); group.add(falling);
    const tip = V(TOWER.x + 0.2, 17.1, TOWER.z + 0.2);
    // 塔のうしろの砂の台にひざをつき、腕をのばして砂をたらす
    const SS = 3.7, feet = V(-23.2, 10.1, -15.4), yaw = Math.PI / 4 + 0.2;
    sis.scale.set(-1.05, 1.05, 1.05); sis.position.set(tip.x, tip.y + 0.7, tip.z); sis.quaternion.copy(FACING);
    const wrist = V(1.05 * -1.0, 2.5 * 1.05, -0.45 * 1.05).applyQuaternion(FACING).add(sis.position);
    const w1 = wrist.clone().sub(feet).applyAxisAngle(V(0, 1, 0), -yaw).divideScalar(SS).toArray();
    const sh1 = [0.34, 1.52, 0.14], el = sh1.map((v, i) => (v + w1[i]) / 2); el[0] += 0.2; el[1] -= 0.35;
    const big = kneel({ ...SIS, smile: false }, { hands: [[-0.55, 0.62, 0.62], w1], elbows: [[-0.66, 1.02, 0.14], el], bare: 2, look: 0.45, tilt: -0.1 });
    big.position.copy(feet); big.rotation.y = yaw; big.scale.setScalar(SS); group.add(big);
    const perch = new THREE.Group(), pm = new THREE.Mesh(mound(5.6, 5, feet.y, 2), M.sand()); pm.castShadow = pm.receiveShadow = true; pm.position.set(feet.x, 0, feet.z); pm.rotation.y = yaw; perch.add(pm);
    const pd = bag(); for (let i = 0; i < 16; i++) { const a = r() * TAU, q = 3.4 + r() * 1.4, x = feet.x + Math.cos(a) * q, z = feet.z + Math.sin(a) * q; if (Math.hypot(x - TOWER.x, z - TOWER.z) < 6) continue; if (i % 2) pd(fan(0.4 + r() * 0.3, 7), ['#fff0e0', '#f4a898'][i % 4 >> 1], [x, feet.y + 0.12, z], [-1.4, r() * TAU, 0], null, M.pearl); else pd(drip(0.8 + r(), 0.4, i), '#e8b064', [x, feet.y, z], null, null, M.sand); } pd.into(perch); group.add(perch);
    shores.push([feet.x, feet.z, 7.5]);
    anim.push((t, w) => { const q = (w.t / 2.2) % 1; big.visible = perch.visible = sis.visible = day.p > 1.9 && day.p < 4.4; falling.visible = big.visible; falling.position.set(tip.x, tip.y + 0.5 - q * q * 1.6, tip.z); falling.scale.set(0.8, 1.1 + q * 0.4, 0.8); });
    // 5 夕立のトンネル。上に砂の輪をかけ、穴から光が入る
    const way = new THREE.CatmullRomCurve3([[-16.6, 11.35, -9.6], [-17.8, 11.25, -7.3], [-20.3, 11.15, -6.5], [-23.2, 11.05, -7]].map((p) => V(...p)));
    const NU = 72, NV = 22, vp = [], vc = [], vi = [], vu = [];
    const holes = [[0.2, 0.55], [0.47, 0.42], [0.7, 0.6], [0.88, 0.4], [0.34, 0.8]];
    for (let j = 0; j <= NU; j++) {
      const u = j / NU, p = way.getPoint(u), d = way.getTangent(u); let nx = -d.z, nz = d.x; if (nx + nz > 0) { nx = -nx; nz = -nz; }
      for (let i = 0; i <= NV; i++) {
        const v = i / NV, a = v * Math.PI * 0.68, rr = 2 + 0.12 * noise(u * 20, v * 9, 1);
        vp.push(p.x + nx * Math.cos(a) * rr, p.y - 0.15 + Math.sin(a) * rr * 1.55, p.z + nz * Math.cos(a) * rr); vu.push(u * 3, v);
        C(v > 0.9 ? '#e4c090' : noise(u * 30, v * 14, 2) > 0 ? '#b48454' : '#9c7044').toArray(vc, vc.length);
      }
    }
    for (let j = 0; j < NU; j++) for (let i = 0; i < NV; i++) {
      if (holes.some(([u, v]) => Math.hypot(((j + 0.5) / NU - u) * 7.5, ((i + 0.5) / NV - v) * 4.3) < 0.42)) continue;
      const a = j * (NV + 1) + i, b = a + NV + 1; vi.push(a, b, b + 1, a, b + 1, a + 1);
    }
    const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); roof.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3)); roof.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); roof.setIndex(vi); roof.computeVertexNormals();
    const roofMat = M.sand(); roofMat.side = THREE.DoubleSide;
    const roofMesh = new THREE.Mesh(roof, roofMat); roofMesh.receiveShadow = roofMesh.castShadow = true; group.add(roofMesh);
    deco(pipe(Array.from({ length: 9 }, (_, i) => { const j = i / 8 * NU | 0, k = (j * (NV + 1) + NV) * 3; return [vp[k], vp[k + 1], vp[k + 2]]; }), 0.24, 40, 7), '#dcb484', null, null, null, M.sand);
    // 道をまたぐ砂のアーチ。これでトンネルと分かる
    for (const u of [0.03, 0.5, 0.97]) {
      const p = way.getPoint(u), d = way.getTangent(u);
      deco(new THREE.TorusGeometry(1.95, 0.34, 8, 28, Math.PI), u === 0.5 ? '#b88a58' : '#d8ac74', [p.x, p.y - 0.15, p.z], [0, Math.atan2(d.x, d.z), 0], [1, 1.25, 1], M.sand);
    }
    const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beams = [];
    for (const [x, z] of [[-18.4, -7], [-20.3, -6.4], [-22.3, -6.9]]) { const o = fx(new THREE.Mesh(rod(0.14, 0.55, 3.2, 14, true), beamMat)); o.position.set(x + 0.45, 12.5, z - 0.3); o.rotation.set(0.2, 0, -0.3); group.add(o); beams.push(o); const s = fx(new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), beamMat)); s.rotation.x = -Math.PI / 2; s.position.set(x, 11.45, z); group.add(s); beams.push(s); }
    anim.push((t) => { beamMat.opacity = 0.1 + Math.sin(t * 2.3) * 0.04 + day.flash * 0.3; for (const o of beams) o.visible = day.p > 3.3 && day.p < 5.3; });
    const rainN = 520, rainGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.85, 3), rain = fx(new THREE.InstancedMesh(rainGeo, new THREE.MeshBasicMaterial({ color: '#dcd8f8', transparent: true, opacity: 0.55, depthWrite: false }), rainN));
    const drop = Array.from({ length: rainN }, () => [r() * 26 - 13, r() * 14, r() * 26 - 13]); rain.frustumCulled = false; group.add(rain);
    const dm = new THREE.Object3D();
    anim.push((t, w) => {
      rain.visible = day.rain > 0.03; if (!rain.visible) return; rain.count = Math.floor(rainN * day.rain);
      for (let i = 0; i < rain.count; i++) { const [x, y, z] = drop[i]; dm.position.set(w.ball.x + x, w.ball.y - 4 + ((y - t * 13) % 14 + 14) % 14, w.ball.z + z); dm.rotation.set(0.14, 0, 0.1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
      rain.instanceMatrix.needsUpdate = true;
    });
    // 虹
    const bow = new THREE.Group();
    bow.add(fx(new THREE.Mesh(new THREE.RingGeometry(4.9, 7.8, 96, 1, 0, Math.PI), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;
void main(){float u=(length(p)-4.9)/2.9,a=atan(p.y,p.x);
 vec3 c=clamp(abs(mod((1.-clamp((u-.12)/.76,0.,1.))*4.6+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);c=mix(c,vec3(1.),.12);
 float al=.38*smoothstep(0.,.3,u)*smoothstep(1.,.68,u)*smoothstep(0.,1.,a)*smoothstep(3.14159,2.14,a);
 gl_FragColor=vec4(c,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    }))));
    bow.position.set(-33, 7, -15); bow.quaternion.copy(FACING); group.add(bow);
    anim.push(() => { bow.visible = day.p > 3.9 && day.p < 5.6; });
    // 砂時計の坂を流れる砂つぶ
    const grains = []; for (let i = 0; i < 40; i++) { const o = new THREE.Mesh(ball(0.05, 6, 4), glow('#ffd880', 0.35, 0.8)); group.add(o); grains.push([o, r(), r() * 1.4 - 0.7]); }
    anim.push((t) => { for (const [o, ph, off] of grains) { const q = (t * 0.35 + ph) % 1; o.position.set(mix(-23.4, -28, q) + off * 0.3, mix(11.0, 9.45, smooth(0, 0.85, q)) + 0.06, mix(-7, -9.2, q) - off * 0.75); } });
    // 缶のふたを支える砂の台
    deco(rod(2.0, 2.9, 12, 30), '#b48a78', [PADS.lid[0], 2.7, PADS.lid[1]], null, null, M.sand);

    // 6 頂の城。最後の台のうしろに天守を立てる
    const keep = [[-36.4, -30.6, 22, 2.3], [-31.4, -32.2, 19.5, 1.7], [-38, -25, 18, 1.6], [-27.6, -30.4, 17, 1.3], [-37.4, -19, 16, 1.2], [-24.6, -25.6, 14.6, 1]];
    for (const [i, [x, z, h, rad]] of keep.entries()) { tower(x, z, FLOOR, h, rad, i % 2 ? '#c8a0a0' : '#d4aca4', i * 2.3, ['#e8506a', '#ffd040', '#3c8ce0'][i % 3]); windows(x, z, FLOOR, h, rad, [h * 0.72, h * 0.62, h * 0.53], 3); }
    for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5]]) { const p = keep[a], q = keep[b], y = 10.2; deco(pipe([[p[0], y - 1, p[1]], [(p[0] + q[0]) / 2, y + 0.4, (p[1] + q[1]) / 2], [q[0], y - 1, q[1]]], 0.7, 16, 9), '#c49c98', null, null, null, M.sand); deco(cube(Math.hypot(p[0] - q[0], p[1] - q[1]), 13, 0.9), '#b89090', [(p[0] + q[0]) / 2, 3, (p[1] + q[1]) / 2], [0, -Math.atan2(q[1] - p[1], q[0] - p[0]), 0], null, M.sand); }
    // 道の縁の貝の灯り
    for (const [x, y, z] of [[-31.9, 9.5, -12.4], [-29, 9.9, -14], [-32.6, 10.5, -16.4], [-29, 11.1, -19], [-33.6, 11.9, -23.6], [-27.6, 11.9, -24.6], [-12.4, 7.2, -11.2], [-8, 7.2, -11], [-11.6, 5.7, -3.6], [5, 5.7, -3.2]]) {
      lamp(deco, x, y, z, 0.8, '#ffc8b0'); light(0.14, x + 0.14, y + 0.42, z + 0.14, 1);
    }
    // 夜光虫と蛍
    const sparks = 260, sg = new THREE.BufferGeometry(), sp = new Float32Array(sparks * 3);
    for (let i = 0; i < sparks; i++) { sp[i * 3] = -48 + r() * 30; sp[i * 3 + 1] = r(); sp[i * 3 + 2] = -40 + r() * 30; }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sm = new THREE.PointsMaterial({ color: '#8ff0ff', size: 0.16, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = fx(new THREE.Points(sg, sm)); pts.frustumCulled = false; group.add(pts);
    anim.push((t) => { sm.opacity = U.night.value * (0.75 + 0.25 * Math.sin(t * 2)); pts.position.y = day.sea + 0.15 + Math.sin(t * 1.4) * 0.08; });
    // 締め。城のうしろの砂浜にふたりがひざをついて、城をのぞきこむ
    const watch = new THREE.Group();
    const shore = new THREE.Mesh(mound(14, 9, 9, 5, true), M.sand()); shore.receiveShadow = true; shore.position.set(-29.4, 0, -41); watch.add(shore);
    for (const [q, x, z, turn, o] of [[SIS, -33.6, -39.4, 0.3, { hands: [[-0.5, 0.16, 0.92], [0.52, 1.06, 1.12]], elbows: [[-0.62, 0.86, 0.45], [0.68, 1.04, 0.56]], look: 0.1, tilt: 0.14 }], [BRO, -25, -39.6, -0.36, { hands: [[-0.34, 0.16, 1.02], [0.4, 0.16, 0.98]], elbows: [[-0.66, 0.9, 0.48], [0.68, 0.9, 0.45]], look: -0.12, tilt: -0.12 }]]) {
      const k = kneel(q, o); k.position.set(x, 9.05, z); k.rotation.y = turn - 0.24; k.scale.setScalar(q.girl ? 3.25 : 3.0); watch.add(k);
    }
    const toys = bag();
    toys(rod(0.75, 0.55, 1.2, 20, true), '#e8382c', [-29.2, 9.65, -37], null, null, M.gloss); toys(new THREE.TorusGeometry(0.72, 0.05, 6, 24, Math.PI), '#ffd23c', [-29.2, 10.25, -37], [0, 0.3, 0], null, M.gloss);
    for (let i = 0; i < 34; i++) { const a = r() * TAU, q = 0.2 + r() * 0.4, x = -29.4 + Math.cos(a) * q * 13, z = -41 + Math.abs(Math.sin(a)) * q * 8.5; if (i % 3) toys(fan(0.4 + r() * 0.4, 7), ['#fff0e0', '#f4a898', '#d8c8f0'][i % 3], [x, 9.12, z], [-1.42, r() * TAU, 0], null, M.pearl); else toys(ball(0.3, 8, 5), '#c8a878', [x, 9.1, z], [0, r() * TAU, 0], [1.3, 0.45, 0.9], M.sand); }
    for (let i = 0; i < 16; i++) toys(ball(0.22, 8, 5), '#b89060', [-35 + i * 0.75 + (i % 2) * 0.1, 9.05, -36.3 + Math.sin(i * 0.5) * 0.7], null, [1, 0.25, 1.4], M.sand); // 足あと
    for (const [x, z, k] of [[-36.6, -34.6, 0.9], [-35.2, -33.6, 0.65], [-22.4, -34.4, 0.8], [-38.4, -40.6, 0.7]]) {
      toys(rod(0.34 * k, 0.6 * k, 0.6 * k, 20), '#e8c890', [x, 9.3 + 0.0 * k, z]); toys(rod(0.14 * k, 0.28 * k, 0.3 * k, 16), '#f0d4a0', [x, 9.3 + 0.44 * k, z]);
      for (let i = 0; i < 5; i++) toys(ball(0.09 * k, 8, 6), i % 2 ? '#fff0e4' : '#f0a890', [x + Math.cos(i * 1.25) * 0.66 * k, 9.1, z + Math.sin(i * 1.25) * 0.66 * k], null, [1, 0.6, 1.2]);
    }
    toys(rod(0.09, 0.09, 1.5, 10), '#3c8ad8', [-33.4, 9.2, -34.3], [Math.PI / 2, 0, 0.9]); toys(ball(0.36, 14, 10), '#3c8ad8', [-32.6, 9.14, -34.9], [0, 0.9, 0], [1.3, 0.22, 0.9]);
    for (let i = 0; i < 60; i++) { const h = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, a = h(1) * TAU, r = 0.25 + h(2) * 0.5; toys(ball(0.07 + h(3) * 0.1, 6, 4), ['#c89c68', '#f4e0b4', '#a8805a', '#fff4e8'][i % 4], [-29.4 + Math.cos(a) * r * 14, 9.06, -41 + Math.sin(a) * r * 9], [0, a, 0], [1.4, 0.45, 1]); }
    toys.into(watch, false); group.add(watch); shores.push([-29.4, -41, 14], [-24, -41, 11], [-35, -41, 11]);
    // ふたりの間の瓶の灯り。まわりの砂と顔を温かく照らす
    const jar = bag(), flame = [];
    for (const [x, z, k] of [[-29.5, -35.6, 1.15], [-37.2, -37.5, 0.75], [-21.4, -37.8, 0.75]]) {
      const y = 9.02;
      jar(rod(0.44 * k, 0.44 * k, 0.14 * k, 24), '#8a5a2c', [x, y + 0.1 * k, z], null, null, M.metal); jar(rod(0.3 * k, 0.4 * k, 0.16 * k, 24), '#c89040', [x, y + 1.14 * k, z], null, null, M.metal);
      jar(new THREE.TorusGeometry(0.3 * k, 0.035 * k, 6, 24, Math.PI), '#c89040', [x, y + 1.22 * k, z], null, null, M.metal);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; jar(rod(0.025 * k, 0.025 * k, 0.96 * k, 6), '#a87838', [x + Math.cos(a) * 0.4 * k, y + 0.63 * k, z + Math.sin(a) * 0.4 * k], null, null, M.metal); }
      const f = new THREE.SphereGeometry(0.22 * k, 10, 8); f.scale(1, 1.55, 1); f.translate(x, y + 0.56 * k, z); flame.push(f);
    }
    jar.into(watch, false); watch.add(new THREE.Mesh(mergeGeometries(flame), glow('#ffb040', 0.4, 2.6)));
    anim.push(() => { watch.visible = day.p > 5.3; });
    // 灯りのまわりに落ちる光。点の灯りは 3 つ、残りはぼかした板
    const lights = [[-29.5, 10.6, -35.2, '#ffa850', 15, 46], [-31, 13.4, -24.4, '#60d8ff', 10, 18], [-23.6, 10.8, -37, '#ffb060', 9, 18]].map(([x, y, z, c, d, power]) => { const l = new THREE.PointLight(c, 0, d, 1.5); l.position.set(x, y, z); group.add(l); return [l, power]; });
    const soft = canvasTex(128, (g2) => { const gr = g2.createRadialGradient(64, 64, 2, 64, 64, 63); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128); });
    const pools = (list, color, blend) => { const m = new THREE.MeshBasicMaterial({ color, map: soft, transparent: true, opacity: 0, depthWrite: false, blending: blend }); const o = fx(new THREE.Mesh(mergeGeometries(list.map(([x, y, z, rx, rz]) => { const g = new THREE.PlaneGeometry(rx * 2, rz * 2); g.rotateX(-Math.PI / 2); g.translate(x, y, z); return g; })), m)); o.renderOrder = 1; group.add(o); return o; };
    const warm = pools([[-29.5, 9.16, -35.8, 4.2, 3], [-37.2, 9.13, -37.5, 2.2, 1.8], [-21.4, 9.13, -37.8, 2.2, 1.8]], '#ff9838', THREE.AdditiveBlending);
    const shade = pools([[-33.6, 9.12, -38.8, 2.8, 2.6], [-25, 9.12, -39, 2.8, 2.6], [-29.2, 9.14, -37, 1.3, 1.1]], '#1c0c10', THREE.NormalBlending);
    const lampPool = pools(lampAt.map(([x, y, z]) => [x, y + 0.09, z, 1.05, 1.05]), '#ff9a50', THREE.AdditiveBlending);
    anim.push((t) => {
      const n = day.night, flick = 0.94 + 0.06 * Math.sin(t * 9) * Math.sin(t * 5.3);
      for (const [l, power] of lights) l.intensity = power * n * flick;
      warm.material.opacity = 0.5 * n * flick; warm.visible = day.p > 5.3; shade.visible = day.p > 5.3; shade.material.opacity = 0.6; lampPool.material.opacity = 0.4 * n; lampPool.visible = n > 0.01;
    });
    // 遠景。沖の島、入道雲、海の家、松林
    const far = bag(), island = (x, z, rad, h, c) => { far(new THREE.ConeGeometry(rad, h, 18, 3), c, [x, h / 2 - 2.5, z]); for (let i = 0; i < 16; i++) { const a = r() * TAU, q = r() * rad * 0.65; far(new THREE.ConeGeometry(0.6 + r() * 0.4, 1.8 + r(), 7), '#2c6450', [x + Math.cos(a) * q, h * (1 - q / rad) - 2.1, z + Math.sin(a) * q]); } };
    island(12, -30, 7, 6, '#5c8874'); island(36, -4, 6, 4.4, '#54806c'); island(-8, -52, 11, 9, '#6c90a0'); island(-58, -6, 9, 7, '#7088a4');
    const house = (x, z, s, roof) => { far(cube(5, 2.6, 3.4), '#d8c49c', [x, 1, z], [0, s, 0]); for (const i of [-1.6, 0, 1.6]) { const at = (d, y) => [x + Math.cos(s) * i + Math.sin(s) * d, y, z - Math.sin(s) * i + Math.cos(s) * d]; far(cube(0.95, i ? 0.9 : 1.5, 0.08), '#f4ead0', at(1.71, i ? 1 : 0.6), [0, s, 0]); far(cube(0.75, i ? 0.7 : 1.3, 0.08), i ? '#3c5870' : '#7a5034', at(1.74, i ? 1 : 0.55), [0, s, 0]); far(cube(1.05, 0.12, 0.24), '#a89068', at(1.8, i ? 0.5 : -0.12), [0, s, 0]); } far(cube(5.3, 0.22, 3.7), '#a08660', [x, 2.3, z], [0, s, 0]); far(new THREE.ConeGeometry(4, 2, 4), roof, [x, 3.3, z], [0, s + Math.PI / 4, 0], [1, 1, 0.8]); for (let i = -2; i <= 2; i++) far(cube(0.5, 0.9, 0.06), i % 2 ? '#e85a50' : '#fff4dc', [x + Math.cos(s) * i * 0.55 + Math.sin(s) * 1.75, 1.9, z - Math.sin(s) * i * 0.55 + Math.cos(s) * 1.75], [0, s, 0]); };
    house(-8, 24, 0.8, '#c85040'); house(-15, 30, 0.6, '#3c7cb0'); house(30, 4, 0.8, '#d88830');
    for (let i = 0; i < 70; i++) { const x = -34 + r() * 30, z = 12 + r() * 24; if (x > -13 && z < 16) continue; const h = 2.6 + r() * 2.4; far(rod(0.14, 0.2, h, 6), '#7a5638', [x, h / 2 - 1.5, z]); for (let k = 0; k < 3; k++) far(new THREE.ConeGeometry(1.5 - k * 0.32, 1.1, 7, 1, true), ['#2e6a4c', '#38785c', '#428668'][k], [x + (r() - 0.5) * 0.3, h - 1.4 + k * 0.62, z]); }
    far(rod(14, 17, 3, 40), '#e4cc94', [-22, -3.2, 26], null, null, M.sand);
    far.into(group, false);
    // 雲。底は平らで、ふちがちぎれた薄い朝の雲
    const cloudTex = (seed) => canvasTex(512, (g, S) => {
      const q = rng(seed);
      const puff = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.6})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
      const base = S * 0.64;
      g.save(); g.beginPath(); g.rect(0, 0, S, base); g.clip();
      for (let i = 0; i < 150; i++) { const u = q(), hump = Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.abs(Math.sin(u * 8.3 + seed))), rr = S * (0.025 + q() * 0.06) * (0.4 + hump); puff(S * (0.1 + u * 0.8), base - q() * S * 0.24 * hump, rr * 1.7, rr * 0.8, 0.16 + q() * 0.26); }
      for (let i = 0; i < 40; i++) puff(S * (0.12 + q() * 0.76), base - S * 0.012, S * (0.04 + q() * 0.08), S * 0.022, 0.4);
      g.restore();
      g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, base - S * 0.22, 0, base); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(150,150,190,.6)'); g.fillStyle = sh; g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 90; i++) puff(S * q(), base - q() * S * 0.3, S * (0.008 + q() * 0.05), S * (0.003 + q() * 0.012), 0.5 * q());
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 14; i++) puff(S * (0.25 + q() * 0.5), base - S * 0.02 + q() * S * 0.12, S * (0.07 + q() * 0.16), S * (0.004 + q() * 0.008), 0.35);
      g.globalCompositeOperation = 'destination-in'; const edge = g.createLinearGradient(0, 0, S, 0); for (const [at, a] of [[0, 0], [0.18, 1], [0.82, 1], [1, 0]]) edge.addColorStop(at, `rgba(0,0,0,${a})`); g.fillStyle = edge; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over';
    }, true);
    const cloudMats = [3, 11].map((n) => new THREE.MeshBasicMaterial({ map: cloudTex(n), transparent: true, opacity: 0.85, depthWrite: false, fog: false })), clouds = [];
    for (const [i, [x, y, z, s]] of [[-72, 2, -44, 1.3], [-40, 0, -76, 1.6], [10, 0, -70, 1], [-78, 0, 0, 1.1], [-58, 9, -62, 0.8], [30, 3, -60, 0.9]].entries()) {
      const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(36, 36), cloudMats[i % 2])); o.position.set(x, y + 4, z); o.scale.set(s, s * 0.6, 1); o.quaternion.copy(FACING); o.renderOrder = 3; group.add(o); clouds.push(o);
    }
    anim.push(() => { sample('low', tmp); for (const m of cloudMats) { m.color.set('#ffffff').lerp(tmp, 0.45 + 0.4 * day.night); m.opacity = 0.85 - 0.5 * day.night; } });
    deco.into(group);

    group.add(new THREE.Mesh(mergeGeometries(lit), glow('#7fdcff', 0.02, 3.0)));
    // 水に映る城。塔の影と窓の光が手前へゆれる
    const dark = [], shine = [], fwd = [-0.24, 0.97];
    const strip = (list, x, z, from, to, w0, w1, seed) => {
      const n = 26, p = [], idx = [];
      for (let i = 0; i <= n; i++) {
        const q = i / n, d = mix(from, to, q), sway = Math.sin(i * 1.7 + seed) * 0.28 * q, wid = mix(w0, w1, q) * (0.75 + 0.25 * Math.sin(i * 2.9 + seed * 2));
        const cx = x + fwd[0] * d + fwd[1] * sway, cz = z + fwd[1] * d - fwd[0] * sway;
        p.push(cx - fwd[1] * wid, 0, cz + fwd[0] * wid, cx + fwd[1] * wid, 0, cz - fwd[0] * wid);
        if (i < n && i % 4 !== 3) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); list.push(g);
    };
    for (const [i, [x, z, h, rad]] of keep.entries()) {
      const up = Math.max(3, h + FLOOR - 7.4);
      strip(dark, x, z, rad * 0.6, up * 2.3, rad * 0.9, 0.1, i * 2.1);
      for (const [j, q] of [0.72, 0.62, 0.53].entries()) { const at = Math.max(0.3, h * q + FLOOR - 7.4) * 2.1; strip(shine, x + (j - 1) * 0.55, z, at, at + 3.2, 0.24, 0.08, i + j * 3); }
    }
    for (const [x, z] of [[-31.9, -12.4], [-29, -14], [-32.6, -16.4], [-29, -19], [-27.6, -24.6], [PADS.top[0], PADS.top[1] + 3.4]]) strip(shine, x, z + 1, 0.6, 9, 0.2, 0.05, x);
    const flat = (list, color, op, blend) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: blend }); const o = fx(new THREE.Mesh(mergeGeometries(list), m)); o.renderOrder = 3; group.add(o); anim.push((t) => { const k = smooth(5.4, 6, day.p); o.visible = k > 0.01; m.opacity = op * k; o.position.set(Math.sin(t * 0.9) * 0.08, day.sea + 0.04, -Math.sin(t * 0.9) * 0.08); }); };
    flat(dark, '#2a1c50', 0.6, THREE.NormalBlending);
    flat(shine, '#9ff0ff', 0.85, THREE.AdditiveBlending);
    const amber = []; for (const [x, z, n] of [[-29.5, -30.6, 3], [-40, -34.5, 2], [-19, -34.5, 2]]) for (let j = 0; j < n; j++) strip(amber, x + (j - (n - 1) / 2) * 0.7, z, 0.4, 7 - Math.abs(j - 1) * 1.6, 0.26, 0.06, x + j * 4);
    flat(amber, '#ffb458', 0.7, THREE.AdditiveBlending);
  },

  mood: (() => {
    let last = -9, far = 25, k = { tower: 0, end: 0, tunnel: 0 };
    const mine = V(), bg = new THREE.Color(), base = V(1, 0.98, 1).normalize(), dir = V(), aim = V(), at = V();
    return (t, w, env) => {
      const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || t - last > 0.5 || w.t < 0.2; last = t;
      const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
      const won = w.done ? 1 : 0;
      const target = won ? 6 : phaseAt(b.x, b.z);
      day.p += (target - day.p) * ease(0.8); day.won += (won - day.won) * ease(1);
      day.night = smooth(5.1, 5.9, day.p); day.rain = smooth(3.55, 3.85, day.p) * (1 - smooth(4.15, 4.55, day.p));
      const lvl = [-1.3, -1.0, -0.3, 1.6, 2.4, 4.2, 6.2][Math.min(6, w.checkIndex + 1)];
      day.sea += (Math.min(won ? 7.4 : lvl, b.y - 2.2 < -1.3 ? -1.3 : Math.max(-1.3, b.y - 2.6)) - day.sea) * ease(0.35);
      day.flash = day.rain > 0.5 && (t % 5.3) < 0.12 ? 1 : 0;
      U.t.value = t; U.level.value = day.sea; U.night.value = day.night; sample('top', U.top.value); sample('low', U.low.value); sample('sea', U.sea.value); sample('foam', U.foam.value);
      U.alpha.value = mix(0.95, 0.62, smooth(5.2, 5.9, day.p));
      env.scene.background = bg.copy(U.low.value);
      const morn = 1 - smooth(0.6, 1.8, day.p); U.morn.value = morn;
      env.haze.color.copy(U.low.value); env.haze.near = mix(26, 34, morn); env.haze.far = mix(150, 190, morn);
      env.scene.environmentIntensity = mix(0.7, 0.48, morn); if (env.bloom) env.bloom.strength = mix(0.4, 0.18, morn);
      sample('sun', env.sun.color); env.sun.intensity = sampleN('power') + day.flash * 2;
      sample('fill', env.fill.color); env.fill.intensity = sampleN('fp') + day.flash; env.fill.groundColor.set('#8a7058').lerp(tmp2.set('#5c5870'), morn);
      env.rim.color.copy(U.low.value); env.rim.intensity = mix(0.8, 0.3, morn);
      const eve = smooth(3, 5, day.p);
      env.sun.position.set(mix(mix(-8, -26, eve) + smooth(0, 2, day.p) * 22, -30, morn), mix(mix(22, 40, smooth(0, 2, day.p)) - eve * 24, 13, morn), mix(mix(30, 14, eve), 2, morn));
      for (const [m, a, c] of glows) m.emissiveIntensity = mix(a, c, day.night);
      if (env.ball?.material?.emissive) { env.ball.material.emissive.set('#60b0ff'); env.ball.material.emissiveIntensity = 0.1 + day.night * 0.6; }

      // 見せ場はカメラを下げて見上げる
      const want = {
        tower: b.y > 6 && b.y < 10.6 ? smooth(-7.5, -10.5, b.z) * smooth(-22, -19, b.x) : 0,
        end: won ? 1 : smooth(-18, -23, b.z) * smooth(-25, -28, b.x),
        tunnel: smooth(-15.5, -17.5, b.x) * smooth(-24.5, -22, b.x) * (b.y > 10.5 && b.z > -11 ? 1 : 0),
      };
      for (const q in k) k[q] += (want[q] - k[q]) * ease(q === 'end' ? 0.8 : 1.2);
      const cam = env.camera;
      if (!cam.position.equals(mine)) far = cam.position.length();
      const tall = clamp(1 / cam.aspect - 0.8, 0, 1.2);
      at.set(0, 0, 0); cam.getWorldDirection(at);
      aim.set(0, 0.3, 0); dir.copy(base); let len = 1 + tall * 0.05;
      const shot = (s, d, l, p) => { if (s < 0.002) return; dir.lerp(V(...d).normalize(), s); len = mix(len, l + tall * 0.55, s); aim.lerp(V(p[0] - b.x, p[1] - b.y, p[2] - b.z), s); };
      shot(k.tower, [1, 0.62, 1], 1.82, [TOWER.x - 2.2, 14.4, TOWER.z]);
      shot(k.tunnel, [1, 0.6, 1], 0.95, [b.x, b.y + 0.9, b.z]);
      shot(k.end, [-0.24, 0.34, 0.97], 1.72, [-30, 12.8, -29]);
      cam.position.copy(dir.normalize()).multiplyScalar(far * len).add(aim); mine.copy(cam.position);
      cam.far = far * len + 260; cam.near = 1; cam.updateProjectionMatrix(); cam.lookAt(aim); cam.updateMatrixWorld();
    };
  })(),
};
