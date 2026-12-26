// ジャックと豆の木。夜明け前の庭から、葉と雲をのぼって、巨人の台所へ。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, tex, rng, shade } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const { PI, sin, cos, abs, max, min, hypot, sqrt, exp, floor, sign, pow } = Math, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color(), D = new THREE.Color();
const mixHex = (a, b, t) => '#' + C.set(a).lerp(D.set(b), clamp(t)).getHexString();
const glow = (c, k, o = {}) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(c), emissiveIntensity: k, ...o });
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

/* ---------- まとめ焼き: 材質ごとに 1 つの網へ ---------- */
class Bag {
  constructor() { this.m = new Map(); }
  add(mat, g, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], s = 1, col = '#fff') {
    const M = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V3(...s) : V3(s, s, s));
    return this.put(mat, g, M, col);
  }
  put(mat, g0, M, col = '#fff') {
    const g = g0.clone().applyMatrix4(M), P = g.attributes.position, n = P.count, a = new Float32Array(n * 3);
    if (!g.index) g.setIndex([...Array(n).keys()]);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (typeof col !== 'function') C.set(col);
    for (let i = 0; i < n; i++) { if (typeof col === 'function') C.set(col(P.getX(i), P.getY(i), P.getZ(i), i)); a.set([C.r, C.g, C.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (M.determinant() < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } }
    (this.m.get(mat) || this.m.set(mat, []).get(mat)).push(g); return this;
  }
  into(group, soft) { for (const [mat, list] of this.m) { const o = shade(new THREE.Mesh(mergeGeometries(list), mat)); if (soft) { fx(o); o.receiveShadow = true; o.frustumCulled = false; } group.add(o); } return group; }
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 14, 9), bead: new THREE.SphereGeometry(1, 10, 7), rod: new THREE.CylinderGeometry(1, 1, 1, 10), cone: new THREE.ConeGeometry(1, 1, 12),
};
const lathe = (p, n = 28) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
const curve = (p) => new THREE.CatmullRomCurve3(p.map((q) => V3(...q)));
const tube = (c, r, n = 40, m = 9, f) => {
  n = Math.ceil(n * 0.8); m = Math.max(5, Math.round(m * 0.8)); const g = new THREE.TubeGeometry(c, n, r, m), P = g.attributes.position;
  if (f) for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = f(i / n); for (let j = 0; j <= m; j++) { const v = i * (m + 1) + j; P.setXYZ(v, o.x + (P.getX(v) - o.x) * k, o.y + (P.getY(v) - o.y) * k, o.z + (P.getZ(v) - o.z) * k); } }
  return g;
};
// 節の列を毎こま動かせる管
function liveTube(mat, n, m) {
  const P = new Float32Array((n + 1) * (m + 1) * 3), uv = new Float32Array((n + 1) * (m + 1) * 2), I = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) uv.set([j / m, i / 3], (i * (m + 1) + j) * 2);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I);
  const o = shade(new THREE.Mesh(g, mat)), p = V3(), q = V3(), t = V3(), a = V3(), b = V3(), up = V3(0.3, 0.1, 1).normalize(); o.frustumCulled = false;
  o.set = (at, rad) => {
    for (let i = 0; i <= n; i++) {
      at(i / n, p); at(min(1, i / n + 0.01), q); if (i === n) { q.copy(p); at(0.99, a); t.copy(p).sub(a).normalize(); } else t.copy(q).sub(p).normalize();
      a.crossVectors(t, up).normalize(); b.crossVectors(a, t);
      const r = rad(i / n); for (let j = 0; j <= m; j++) { const h = j / m * TAU, c = cos(h) * r, s = sin(h) * r; P.set([p.x + a.x * c + b.x * s, p.y + a.y * c + b.y * s, p.z + a.z * c + b.z * s], (i * (m + 1) + j) * 3); }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return o;
}
function many(geo, mat, list, soft) {
  const o = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(({ p, r = [0, 0, 0], s = 1, c }, i) => { o.setMatrixAt(i, M.compose(V3(...p), q.setFromEuler(e.set(...r)), Array.isArray(s) ? V3(...s) : V3(s, s, s))); if (c) o.setColorAt(i, C.set(c)); });
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (soft) { fx(o); o.receiveShadow = true; } return o;
}

/* ---------- 遠くほど丸く沈む世界: 空と地平線がいつも見える ---------- */
const U = { ball: { value: V3(0, 0, 0) }, k: { value: new THREE.Vector2(4.5, 0.06) }, land: { value: new THREE.Vector2(4.5, 0.06) }, day: { value: 0 }, t: { value: 0 }, water: { value: lin('#40508a') }, lit: { value: lin('#fff') }, dim: { value: lin('#445') }, near: { value: 0 }, deep: { value: lin('#336') }, rim: { value: lin('#fc8') } };
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
function bend(m, name, frag, vert = '') {
  m.customProgramCacheKey = () => 'bean-' + name;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBall: U.ball, uK: name === 'cloud' ? U.k : U.land, uDay: U.day, uT: U.t, uWater: U.water, uLit: U.lit, uDim: U.dim, uNear: U.near, uDeep: U.deep, uRim: U.rim });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uBall; uniform vec2 uK; uniform float uNear, uT; varying vec3 vL; varying vec3 vO;' + (name === 'cloud' ? '\n' + NOISE : ''))
      .replace('#include <project_vertex>', `vO=position; vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
${vert}
vL=mvPosition.xyz; float bd=dot(uBall.xz-mvPosition.xz,vec2(.7071))-uK.x; if(bd>0.) mvPosition.y-=uK.y*bd*bd;
mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDay,uT; uniform vec3 uWater,uLit,uDim,uBall,uDeep,uRim; varying vec3 vL; varying vec3 vO;\n${NOISE}`);
    if (frag) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (frag.color || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (frag.glow || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (frag.normal || ''));
  };
  return m;
}

/* ---------- 絵 ---------- */
// 1 枚の葉: 主脈と、先へ流れる側脈。明るい筋が裏からの光を通す
const leafPic = () => canvasTex(1024, (g, s) => {
  const r = rng(11), q = g.createLinearGradient(0, 0, 0, s); for (const [k, c] of [[0, '#2f7a34'], [0.3, '#57a83c'], [0.5, '#79c24a'], [0.7, '#57a83c'], [1, '#2f7a34']]) q.addColorStop(k, c);
  g.fillStyle = q; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,70,30,.10)' : 'rgba(190,235,110,.10)'; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 14, 0, TAU); g.fill(); }
  g.lineCap = 'round';
  for (let i = -3; i < 15; i++) for (const d of [-1, 1]) {
    const x = i * s / 14; g.strokeStyle = 'rgba(214,246,150,.95)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, s / 2); g.quadraticCurveTo(x + s * 0.1, s / 2 + d * s * 0.25, x + s * 0.22, s / 2 + d * s * 0.5); g.stroke();
    g.strokeStyle = 'rgba(200,238,130,.4)'; g.lineWidth = 2.5;
    for (let k = 1; k < 7; k++) { const u = k / 7, px = x + s * 0.2 * u * (0.5 + 0.5 * u), py = s / 2 + d * s * 0.5 * u; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 40, py + d * 4, px + 74, py + d * 34); g.stroke(); }
  }
  g.strokeStyle = 'rgba(232,252,180,1)'; g.lineWidth = 20; g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
  g.strokeStyle = 'rgba(22,74,34,.42)'; g.lineWidth = 5; for (let i = 0; i <= 14; i++) { g.beginPath(); g.moveTo(i * s / 14, 0); g.lineTo(i * s / 14, s); g.stroke(); }
});
const blob = () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
// 巨人の部屋の石積み
const stonePic = () => canvasTex(1024, (g, s) => {
  const r = rng(5); g.fillStyle = '#5c4636'; g.fillRect(0, 0, s, s);
  for (let j = 0; j < 6; j++) { const h = s / 6; let x = -(j % 2) * 90; while (x < s) { const w = 130 + r() * 130, l = 44 + r() * 20; g.fillStyle = `hsl(${24 + r() * 14} ${24 + r() * 14}% ${l}%)`; g.beginPath(); g.roundRect(x + 5, j * h + 5, w - 10, h - 10, 26); g.fill();
    g.fillStyle = 'rgba(255,240,214,.22)'; g.beginPath(); g.roundRect(x + 12, j * h + 9, w - 24, 22, 12); g.fill(); g.fillStyle = 'rgba(40,20,10,.22)'; g.beginPath(); g.roundRect(x + 12, j * h + h - 32, w - 24, 20, 12); g.fill();
    for (let k = 0; k < 26; k++) { g.fillStyle = r() < 0.5 ? 'rgba(60,34,20,.12)' : 'rgba(255,236,206,.12)'; g.beginPath(); g.arc(x + 14 + r() * (w - 28), j * h + 14 + r() * (h - 28), 2 + r() * 9, 0, TAU); g.fill(); } x += w; } }
});
const crustPic = () => canvasTex(512, (g, s) => {
  const r = rng(8); g.fillStyle = '#c47a34'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1500; i++) { g.fillStyle = ['rgba(120,58,18,.16)', 'rgba(232,170,92,.2)', 'rgba(250,216,150,.14)'][i % 3]; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 20, 0, TAU); g.fill(); }
  for (let i = 0; i < 5; i++) { const x = (i + 0.5) * s / 5; g.fillStyle = '#f0cf95'; g.beginPath(); g.ellipse(x, s * 0.3, 15, s * 0.2, 0.42, 0, TAU); g.fill(); g.strokeStyle = '#8a4a1c'; g.lineWidth = 6; g.stroke(); }
});
const coinPic = () => canvasTex(256, (g, s) => { g.fillStyle = '#d9a336'; g.fillRect(0, 0, s, s); g.strokeStyle = '#8f5f14'; g.lineWidth = 10; g.beginPath(); g.arc(s / 2, s / 2, s * 0.4, 0, TAU); g.stroke(); g.fillStyle = '#8f5f14'; g.beginPath(); g.moveTo(70, 170); g.lineTo(62, 92); g.lineTo(98, 126); g.lineTo(128, 74); g.lineTo(158, 126); g.lineTo(194, 92); g.lineTo(186, 170); g.fill(); });
// 雲の布団: 1 ますごとにふくらみ、境目をやわらかく縫う
const fleecePic = () => canvasTex(1024, (g, s) => {
  const r = rng(21); g.fillStyle = '#f4f1fb'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, q = 30 + r() * 80; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const k = g.createRadialGradient(x + dx - q * 0.3, y + dy - q * 0.3, q * 0.1, x + dx, y + dy, q); k.addColorStop(0, 'rgba(255,255,255,.95)'); k.addColorStop(0.72, 'rgba(250,246,255,.5)'); k.addColorStop(0.86, 'rgba(150,160,220,.22)'); k.addColorStop(1, 'rgba(150,160,220,0)'); g.fillStyle = k; g.beginPath(); g.arc(x + dx, y + dy, q, 0, TAU); g.fill(); } }
});
// 巨人の定規: 数字ひとつ分を 8 つに割った目盛り
const rulerPic = () => canvasTex(1024, (g, s) => {
  const r = rng(5); g.fillStyle = '#e7b458'; g.fillRect(0, 0, s, s); for (let i = 0; i < 70; i++) { const y = r() * s, a = 20 * r(); g.strokeStyle = `rgba(146,88,30,${0.05 + 0.12 * r()})`; g.lineWidth = 3 + 9 * r(); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + a, s * 0.7, y - a, s, y); g.stroke(); }
  for (let i = 0; i <= 40; i++) { const x = 32 + i * 24, l = i % 8 === 0 ? 0.46 : i % 4 === 0 ? 0.3 : 0.18; g.fillStyle = 'rgba(92,48,16,.12)'; g.fillRect(x - 1, 0, 2, s); g.fillStyle = '#4a2812'; g.fillRect(x - 3, s * (1 - l), 6, s * l); }
  g.font = 'bold 360px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 1; k < 5; k++) { g.save(); g.translate(32 + k * 192, s * 0.29); g.scale(0.26, 1); g.fillText(k, 0, 0); g.restore(); }
});
let pics; const pic = (k) => ((pics ||= {})[k] ||= { leaf: leafPic, blob, stone: stonePic, crust: crustPic, coin: coinPic, fleece: fleecePic, ruler: rulerPic, star: starPic, snore: snorePic }[k]());

/* ---------- 葉の形と材質 ---------- */
const leafMat = () => phys({ map: pic('leaf'), emissiveMap: pic('leaf'), emissive: lin('#8fe04a'), emissiveIntensity: 0.16, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, vertexColors: true, side: THREE.DoubleSide });
let LM; const leaves = () => (LM ||= leafMat());
const leafGeo = (n, m) => {
  const g = new THREE.PlaneGeometry(1, 1, n, m), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, v = P.getY(i) * 2, w = 0.4 * pow(sin(PI * pow(u, 0.62)), 0.85); P.setXYZ(i, u, 0.2 * u - 0.42 * u * u + 0.12 * v * v * w * 2 + 0.02 * sin(u * 26) * abs(v), v * w); }
  g.computeVertexNormals(); return g;
}, leafShape = leafGeo(12, 6), leafLow = leafGeo(6, 2);

/* ---------- 空 ---------- */
function skyPlane() {
  const u = { hi: { value: lin('#0c1238') }, mid: { value: lin('#27306e') }, low: { value: lin('#5a4f8e') }, puff: { value: lin('#8a86c0') }, H: { value: 0.3 }, star: { value: 1 }, day: U.day, t: U.t, asp: { value: 1.5 }, sea: { value: 0 }, th: { value: 0.27 }, cam: { value: V3() }, rot: { value: new THREE.Matrix3() }, deep: U.deep, lit: U.lit, dim: U.dim, rim: U.rim };
  const m = new THREE.ShaderMaterial({ uniforms: u, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=vec4(position.xy,.99999,1.); }', fragmentShader: `
varying vec2 p; uniform vec3 hi,mid,low,puff,deep,lit,dim,rim,cam; uniform mat3 rot; uniform float H,star,day,t,asp,sea,th; ${NOISE}
float fbm(vec2 x){ return vn(x)*.52+vn(x*2.13+7.)*.27+vn(x*4.37+3.)*.14+vn(x*8.9)*.07; }
float bank(float x,float s,float q){ float h=-9.,c=floor(x/s); for(int i=-2;i<=2;i++){ float k=c+float(i),r=s*(.55+.7*h2(vec2(k,q))),d=x-(k+.5)*s; if(abs(d)<r) h=max(h,sqrt(r*r-d*d)*.85+s*.7*h2(vec2(k*1.7,q+3.))); } return h; }
void main(){ vec2 q=vec2(p.x*asp,p.y-H); float y=q.y;
 vec3 c=mix(low,mid,smoothstep(0.,.42,y)); c=mix(c,hi,smoothstep(.3,1.15,y));
 vec2 sp=vec2(-.95,.36); float d=distance(q,sp), sun=smoothstep(.3,1.,day);
 c+=sun*mix(vec3(1.,.5,.22),vec3(1.,.93,.75),clamp(day-1.,0.,1.))*(.9*exp(-d*3.2)+3.*smoothstep(.115,.095,d));
 float ray=.5+.5*sin(atan(q.y-sp.y,q.x-sp.x)*14.+t*.05); c+=sun*vec3(1.,.62,.36)*.12*ray*exp(-d*1.1);
 vec2 g=q*34.,i=floor(g); float s=h2(i); vec2 o=fract(g)-.5-.6*(vec2(h2(i+3.),h2(i+7.))-.5); c+=star*step(.86,s)*vec3(.9,.95,1.2)*smoothstep(.16*s,.0,length(o))*(.6+.4*sin(t*2.+s*90.))*1.6;
 vec2 mo=q-vec2(.62,.5); float ml=length(mo); c+=star*(vec3(1.1,1.12,1.3)*smoothstep(.105,.095,ml)*(.72+.28*vn(mo*30.))+vec3(.3,.36,.7)*.5*exp(-ml*5.));
 float ci=vn(vec2(q.x*1.6+t*.006,q.y*9.))*vn(vec2(q.x*4.+t*.01,q.y*22.)); c=mix(c,puff,smoothstep(.22,.6,ci)*.55*smoothstep(.05,.3,y));
 for(int k=0;k<3;k++){ float f=float(k),z=.34-.1*f,h=bank(q.x+t*.002*(f+1.)+f*7.3,z,f*5.)+.2-.13*f+(vn(q*vec2(16.,16.)+f*9.)-.5)*.03; float a=smoothstep(.0,.012,h-y); vec3 cc=mix(mix(low,mid,.45),puff,smoothstep(-.02,-.3,y-h)*-.6+1.)*(.86+.07*f); cc=mix(cc,mix(low,mid,.3),smoothstep(0.,.3,h-y)*.75); c=mix(c,cc,a*(.62+.16*f)); }
 if(sea>0.){ vec3 rd=rot*normalize(vec3(p.x*th*asp,p.y*th,-1.)); if(rd.y<-.05){
  float k=(1.-cam.y)/rd.y; vec2 w=cam.xz+rd.xz*k; float f0=fbm(w*.11+vec2(t*.012,0.)); vec3 u=mix(deep*.82,deep*1.18,smoothstep(.3,.7,f0)); u=mix(u,dim,smoothstep(.52,.72,f0)*.55);
  { vec2 v=w*.98, ci=floor(v), cf=fract(v)-.5; float town=smoothstep(.45,.62,vn(ci*.23+4.)), h=h2(ci); vec3 land=mix(vec3(.09,.19,.1),vec3(.3,.3,.09),step(.5,h2(floor(w*.21+vec2(.4*sin(w.y*.3),0.))))); land*=.8+.4*vn(w*1.7); land=mix(land,vec3(.34,.27,.18),smoothstep(.5,.15,abs(w.y*.8+w.x*.35+vn(w*.5)*2.6-floor((w.y*.8+w.x*.35+vn(w*.5)*2.6)/9.)*9.-4.5))*.5);
   if(h<town*.7){ vec2 o=cf-(vec2(h2(ci+5.),h2(ci+9.))-.5)*.35; float wall=step(abs(o.x),.2)*step(abs(o.y-.08),.13), roof=step(abs(o.x),.27*(1.-clamp((-o.y-.05)/.25,0.,1.)))*step(-.3,o.y)*step(o.y,-.05); land=mix(land,vec3(.85,.72,.55),wall); land=mix(land,h2(ci+2.)<.6?vec3(.55,.13,.08):vec3(.12,.2,.4),roof); land+=vec3(1.6,.9,.3)*wall*step(abs(o.x+.07),.05)*step(abs(o.y-.08),.05); }
   else if(h>.8) land=mix(land,vec3(.05,.13,.08),.55*smoothstep(.42,.12,length(cf+(vn(w*3.)-.5)*.3)));
   u=mix(land,u,.46+.4*smoothstep(12.,60.,k)); u=mix(u,dim,.34*smoothstep(.3,.75,fbm(w*.23-vec2(t*.02,3.)))); }
  k=(8.5-cam.y)/rd.y; w=cam.xz+rd.xz*k+vec2(t*.22,t*.08); float wisp=(vn(w*vec2(.9,1.7)+t*.03)-.5)*.13+(vn(w*3.1)-.5)*.05; float f=fbm(w*.17)+wisp, g=fbm((w+vec2(-1.1,.6))*.17)+wisp; float a=smoothstep(.34,.72,f);
  float l=clamp(.6+(f-g)*2.6,0.,1.); vec3 cc=mix(dim,lit,l); cc=mix(cc,dim*.9,smoothstep(.62,.82,f)*(1.-l)*.6); cc*=.94; cc+=rim*.55*smoothstep(.55,.95,l)*smoothstep(.68,.5,f); cc=mix(cc,dim,.3*smoothstep(20.,60.,k)); cc=mix(cc,cc*vec3(1.16,.97,.74),smoothstep(.55,.95,l)); cc+=vec3(.34,.14,.03)*smoothstep(.55,.95,l)*smoothstep(.62,.42,f);
  u*=1.-.3*smoothstep(.45,.62,g)*(1.-a); u=mix(u,cc,a); u=mix(u,c,smoothstep(34.,95.,k)); c=mix(c,u,sea); } }
 gl_FragColor=vec4(c,1.); }` });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); o.frustumCulled = false; o.renderOrder = -10; o.u = u; return o;
}

/* ---------- 地面と村 ---------- */
const LAND = -1.7;
function land(kit) {
  const { group, anim, r } = kit, n = 92, m = 64, g = new THREE.PlaneGeometry(1, 1, n, m), P = g.attributes.position, h = Math.SQRT1_2;
  for (let i = 0; i < P.count; i++) { const a = lerp(-78, 26, P.getX(i) + 0.5), b = lerp(24, 104, P.getY(i) + 0.5), x = (b + a) / 2, z = (b - a) / 2; P.setXYZ(i, x, LAND + (b < 62 ? 0.5 * S(62, 54, b) * (sin(x * 0.33) + sin(z * 0.27 + 1) + 0.6 * sin((x + z) * 0.6)) : 0) - 0.05, z); }
  const q = g.index.array; g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } g.computeVertexNormals(); }
  const mat = bend(new THREE.MeshStandardMaterial({ roughness: 0.95, map: tex('grass') }), 'land', {
    color: `{ vec2 g=vL.xz; float n=vn(g*1.4)*.6+vn(g*6.)*.4, b=g.x+g.y; diffuseColor.rgb=.55+.9*(diffuseColor.rgb-.12);
 vec3 lawn=mix(vec3(.09,.25,.07),vec3(.36,.52,.11),n)*(.93+.14*smoothstep(.3,.7,abs(fract((g.x-g.y)*.11)-.5)*2.)); float pa=vn(g*.55+3.); lawn=mix(lawn,vec3(.06,.2,.07),smoothstep(.55,.8,pa)*.75); lawn=mix(lawn,vec3(.5,.52,.12),smoothstep(.38,.12,pa)*.6); float tu=h2(floor(g*9.)); lawn*=1.+.45*step(.86,tu)-.3*step(tu,.12); vec2 cl=fract(g*1.15)-.5; float ch=h2(floor(g*1.15)+7.), dot5=smoothstep(.09,.04,length(cl-vec2(.2,.1)))+smoothstep(.08,.03,length(cl+vec2(.15,.05)))+smoothstep(.07,.03,length(cl-vec2(-.05,.25))); lawn=mix(lawn,ch>.9?vec3(1.,.55,.6):vec3(1.,.93,.7),clamp(dot5,0.,1.)*step(.8,ch)); float fl=h2(floor(g*3.)); vec2 ff=fract(g*3.)-.5; lawn=mix(lawn,fl>.985?vec3(.95,.85,.4):vec3(.85,.8,.95),step(.955,fl)*smoothstep(.2,.1,length(ff)));
 float pd=min(abs(g.y-51.2-.5*sin(g.x*.7))+max(0.,17.-g.x)*9.+max(0.,g.x-26.)*9., abs(g.x-17.9-.3*sin(g.y))+max(0.,g.y-51.6)*9.+max(0.,48.-g.y)*9.); lawn=mix(lawn,vec3(.42,.36,.29)*(.6+.8*vn(g*4.)),smoothstep(.75,.45,pd));
 vec2 w=vec2(g.x*.17+.5*sin(g.y*.15+1.),g.y*.21+.5*sin(g.x*.13)),c=floor(w),f=fract(w); float e=min(min(f.x,1.-f.x)/.17,min(f.y,1.-f.y)/.21),q=h2(c),a=floor(q*4.)*.785+.3,row=.5+.5*sin(dot(g,vec2(cos(a),sin(a)))*9.);
 vec3 crop=q<.25?vec3(.62,.44,.12):q<.45?vec3(.17,.34,.07):q<.6?vec3(.36,.42,.1):q<.78?vec3(.27,.15,.09):vec3(.1,.27,.1); crop*=(.62+.6*row)*(.8+.4*n); crop=mix(vec3(.035,.1,.035)*(.6+n),crop,smoothstep(.2,.42,e));
 vec3 col=mix(lawn,crop,smoothstep(62.,59.,b)); float rv=abs((g.x-g.y)+27.+5.*sin(b*.15)+1.5*sin(b*.37)); float wa=smoothstep(1.5,1.2,rv)*smoothstep(58.,55.,b); col=mix(col,vec3(.3,.26,.18),smoothstep(2.,1.6,rv)*smoothstep(58.,55.,b)); float rip=sin(g.x*3.1+g.y*2.3+uT*1.3+3.*vn(g*.9)); col=mix(col,vec3(.05,.2,.42)*(.8+.6*vn(g*vec2(1.2,3.)+uT*.2))+uWater*.4*smoothstep(.86,1.,rip),wa); diffuseColor.rgb*=col; diffuseColor.rgb=mix(diffuseColor.rgb,uDim*.62,.42*uFar*(.6+.4*vn(g*.12))); float wv=vn(vec2((g.x-g.y)*2.6,b*.7-uT*.9)+vn(g*.8)); float ea=g.x-g.y, ed=smoothstep(-78.,-56.,ea)*smoothstep(26.,6.,ea)*smoothstep(104.,84.,b)*smoothstep(24.,36.,b); diffuseColor.a*=mix(1.,ed*.92,uFar); vWa=wa*(.08+.3*smoothstep(.55,.8,wv)+1.1*step(.93,h2(floor(g*5.)))*(.5+.5*sin(uT*3.+h2(floor(g*5.))*60.))); }`,
    glow: 'totalEmissiveRadiance+=uWater*vec3(.45,.8,1.25)*vWa;' });
  const old = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { old(s); s.uniforms.uFar = uFar; s.fragmentShader = s.fragmentShader.replace('varying vec3 vO;', 'varying vec3 vO; float vWa=0.; uniform float uFar;'); };
  const uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 5, P.getZ(i) / 5);
  mat.transparent = true; const o = new THREE.Mesh(g, mat); o.renderOrder = -1; fx(o); o.receiveShadow = true; o.frustumCulled = false; group.add(o);

  // 村: 小さな家々の灯り
  const wall = bend(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'plain'), lamp = bend(new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffb347'), emissiveIntensity: 5 }), 'plain'), bag = new Bag();
  const roof = new THREE.CylinderGeometry(0.72, 0.72, 1.25, 3, 1); roof.rotateX(-PI / 2); roof.rotateZ(0); roof.rotateY(PI / 2);
  const house = (x, z, t, s, c) => {
    const y = LAND + 0.1, q = (dx, dy, dz) => [x + (cos(t) * dx + sin(t) * dz) * s, y + dy * s, z + (-sin(t) * dx + cos(t) * dz) * s];
    bag.add(wall, G.box, q(0, 0.35, 0), [0, t, 0], [1.05 * s, 0.9 * s, 0.86 * s], '#e9dcc4'); bag.add(wall, roof, q(0, 0.98, 0), [0, t, 0], [s, s * 0.95, s * 0.9], c); bag.add(wall, G.box, q(0.3, 1.45, -0.1), [0, t, 0], [0.16 * s, 0.5 * s, 0.16 * s], '#8d6a58');
    for (const [dx, dz, w, d] of [[-0.25, 0.44, 0.2, 0.02], [0.25, 0.44, 0.2, 0.02], [0.535, 0, 0.02, 0.22]]) bag.add(lamp, G.box, q(dx, 0.42, dz), [0, t, 0], [w * s, 0.24 * s, d * s]);
  };
  const homes = [[7, 35], [9.6, 33.4], [12, 35.6], [10.4, 37.4], [13.8, 31.4], [6.4, 31], [15.4, 34], [17.4, 30.6], [3.6, 34.4], [20.6, 31.6], [23.6, 34.6], [34.6, 24], [37.4, 27], [36, 30.6], [39.6, 31.4], [33.4, 20.6], [24.4, 28], [40, 36]];
  homes.forEach(([x, z], i) => house(x, z, [0, PI / 2, 0.3, -0.35][i % 4], 1.05 + r() * 0.35, ['#a5523c', '#7d4636', '#c08a48', '#8a5a6a'][i % 4]));
  for (const [x, z] of [[12.6, 33], [35.6, 27.6]]) { bag.add(wall, G.box, [x, LAND + 1.4, z], [0, 0.2, 0], [0.8, 3, 0.8], '#efe5d2'); bag.add(wall, G.cone, [x, LAND + 4, z], [0, 0.2, 0], [0.66, 2.4, 0.66], '#4a6a8a'); bag.add(lamp, G.box, [x, LAND + 2.3, z], [0, 0.2, 0], [0.84, 0.4, 0.3]); }
  const crown = new Bag(), leafy = bend(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'plain'), puffs = [[0, 0, 0, 1], [0.55, -0.2, 0.3, 0.68], [-0.5, -0.15, 0.35, 0.7], [0.1, 0.55, -0.1, 0.72], [-0.2, -0.2, -0.6, 0.66]];
  for (const [x, y, z, s] of puffs) crown.add(leafy, new THREE.SphereGeometry(1, 6, 4), [x, y, z], [0, 0, 0], s, (px, py, pz) => mixHex('#1f4a26', '#86b84a', 0.5 + py * 0.5));
  const cg = mergeGeometries(crown.m.get(leafy)), trees = [];
  for (let i = 0; i < 260 && trees.length < 96; i++) { const a = lerp(-46, 22, r()), b = lerp(34, 60, r()), x = (b + a) / 2, z = (b - a) / 2; if (homes.some(([p, q]) => hypot(p - x, q - z) < 1.7) || abs(a + 27 + 5 * sin(b * 0.15)) < 2.6 || hypot(x - 5, z - 44) < 4 || (x > 25 && z > 30)) continue; const s = 0.5 + r() * 0.5; trees.push({ p: [x, LAND + 1.0 * s, z], r: [0, r() * 6, 0], s: [s, s * (0.9 + r() * 0.5), s], c: ['#ffffff', '#d8f0c0', '#ffe2a0', '#c8e8d8'][i % 4] }); }
  group.add(many(cg, leafy, trees.filter(({ p }) => hypot(p[0] - 7.9, p[2] - 54) > 4.8), true)); bag.into(group, true); // 苗床の皿の下には木を置かない
  anim.push(() => { lamp.emissiveIntensity = lerp(6, 0.5, S(0.7, 1.6, U.day.value)); });
}

/* ---------- 庭 ---------- */
function mist({ group, anim, r }) {
  // 地を這う横長の朝もや
  const map = pic('blob'), mats = [['#ffe6d0', 0.55], ['#fff6ea', 0.38]].map(([color, opacity]) => new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, fog: false }));
  const list = Array.from({ length: 72 }, (_, i) => {
    const s = fx(new THREE.Sprite(mats[i % 2])), w = 6 + r() * 7; s.scale.set(w, w * (0.2 + r() * 0.12), 1); group.add(s);
    return { s, x: lerp(-8, 36, r()), y: -0.9 + r() * (i % 2 ? 1.8 : 0.6), z: lerp(32, 66, r()), p: r() * TAU };
  });
  anim.push((t) => { for (const q of list) q.s.position.set(q.x + 1.2 * sin(t * 0.13 + q.p), q.y, q.z + 0.4 * sin(t * 0.09 + q.p * 2)); });
}
function garden(kit) {
  mist(kit);
  const { group, anim, r } = kit, bag = new Bag(), wood = phys({ map: tex('wood'), roughness: 0.75, vertexColors: true }), straw = phys({ map: tex('straw'), roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }), plain = phys({ roughness: 0.7, vertexColors: true }), veg = phys({ roughness: 0.55, vertexColors: true, side: THREE.DoubleSide }), stone = phys({ map: tex('cobble'), roughness: 0.85, vertexColors: true }), lamp = glow('#ffb040', 7);
  // 小屋
  const [cx, cz] = [17.6, 46.2], y = LAND;
  bag.add(plain, G.box, [cx, y + 0.95, cz], [0, 0, 0], [4, 1.9, 2.6], '#efe2c8'); bag.add(stone, G.box, [cx, y + 0.15, cz], [0, 0, 0], [4.14, 0.34, 2.74], '#b5a894');
  for (const x of [-1.95, -0.62, 0.62, 1.95]) bag.add(wood, G.box, [cx + x, y + 1, cz + 1.3], [0, 0, 0], [0.13, 1.9, 0.09], '#6e4a30');
  for (const z of [-1.25, 0, 1.25]) bag.add(wood, G.box, [cx + 2, y + 1, cz + z], [0, 0, 0], [0.09, 1.9, 0.13], '#6e4a30');
  bag.add(wood, G.box, [cx, y + 1.86, cz + 1.31], [0, 0, 0], [4.1, 0.14, 0.12], '#6e4a30'); bag.add(wood, G.box, [cx + 2.01, y + 1.86, cz], [0, 0, 0], [0.12, 0.14, 2.7], '#6e4a30');
  const thatch = new THREE.PlaneGeometry(1, 1, 24, 16), TP = thatch.attributes.position;
  for (let i = 0; i < TP.count; i++) { const u = TP.getX(i) * 2, v = TP.getY(i) * 2, e = abs(u) > 0.9 ? 0.12 : 0; TP.setXYZ(i, u * 2.45, 1.62 * (1 - pow(abs(v), 1.45)) + 0.12 * cos(u * 3) - e, -v * 1.86); } thatch.computeVertexNormals();
  bag.add(straw, thatch, [cx, y + 1.78, cz], [0, 0, 0], 1, (px, py) => mixHex('#9a7238', '#f0cf86', (py - y - 1.7) / 1.5));
  for (let i = 0; i < 5; i++) bag.add(straw, G.rod, [cx - 1.9 + i * 0.95, y + 3.42, cz], [0, 0, PI / 2], [0.17, 0.98, 0.17], i % 2 ? '#b98a48' : '#d9ac62');
  bag.add(stone, G.box, [cx - 1.3, y + 3.2, cz - 0.4], [0, 0, 0], [0.62, 1.7, 0.62], '#a4988a'); bag.add(stone, G.box, [cx - 1.3, y + 4.1, cz - 0.4], [0, 0, 0], [0.78, 0.18, 0.78], '#c0b4a4');
  for (const x of [-1.28, 1.28]) { bag.add(lamp, G.box, [cx + x, y + 1.1, cz + 1.31], [0, 0, 0], [0.78, 0.72, 0.04]); for (const [w, h] of [[0.05, 0.8], [0.86, 0.05]]) bag.add(wood, G.box, [cx + x, y + 1.1, cz + 1.35], [0, 0, 0], [w, h, 0.05], '#50341f'); bag.add(wood, G.box, [cx + x, y + 0.66, cz + 1.42], [0, 0, 0], [0.96, 0.16, 0.24], '#7c5636'); for (let k = 0; k < 6; k++) bag.add(veg, G.bead, [cx + x - 0.4 + k * 0.16, y + 0.82, cz + 1.44], [0, 0, 0], 0.1, ['#ff6f7a', '#ffd35c', '#ff9fc0'][k % 3]); }
  bag.add(lamp, G.box, [cx + 2.03, y + 1.1, cz + 0.6], [0, 0, 0], [0.04, 0.7, 0.7]); bag.add(wood, G.box, [cx + 2.07, y + 1.1, cz + 0.6], [0, 0, 0], [0.04, 0.05, 0.78], '#50341f'); bag.add(wood, G.box, [cx + 2.07, y + 1.1, cz + 0.6], [0, 0, 0], [0.04, 0.78, 0.05], '#50341f');
  bag.add(wood, G.box, [cx, y + 0.78, cz + 1.32], [0, 0, 0], [0.86, 1.5, 0.08], '#3f7a78'); bag.add(lamp, G.bead, [cx + 0.62, y + 1.62, cz + 1.52], [0, 0, 0], 0.12);
  // 井戸
  const wx = 24.4, wz = 47;
  bag.add(stone, lathe([[0.62, 0], [0.86, 0], [0.86, 0.86], [0.62, 0.86], [0.62, 0]]), [wx, y, wz], [0, 0, 0], 1, '#c4bbae'); for (const s of [-1, 1]) bag.add(wood, G.box, [wx + s * 0.8, y + 1.3, wz], [0, 0, 0], [0.13, 1.7, 0.13], '#7a5434');
  for (const s of [-1, 1]) bag.add(straw, G.box, [wx, y + 2.28, wz + s * 0.42], [s * 0.72, 0, 0], [2.2, 0.12, 1.15], '#c99c58'); bag.add(wood, G.rod, [wx, y + 1.62, wz], [0, 0, PI / 2], [0.09, 1.6, 0.09], '#5c3c24'); bag.add(wood, lathe([[0.02, 0], [0.18, 0], [0.24, 0.36]], 16), [wx, y + 0.95, wz], [0, 0, 0], 1, '#a87a4a');
  // 編み柵
  const fence = (x0, z0, x1, z1) => { const L = hypot(x1 - x0, z1 - z0), n = floor(L / 0.7), a = Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i++) bag.add(wood, G.rod, [lerp(x0, x1, i / n), y + 0.5, lerp(z0, z1, i / n)], [0, 0, 0], [0.07, 1.15 + 0.2 * sin(i * 5), 0.07], '#8a6442'); for (let k = 0; k < 4; k++) bag.add(wood, tube(curve(Array.from({ length: n * 2 + 1 }, (_, i) => { const u = i / (n * 2), s = 0.11 * cos(i * PI / 2 + k * PI) * (i % 2 ? 0 : 1); return [lerp(x0, x1, u) - sin(a) * s, y + 0.2 + k * 0.22, lerp(z0, z1, u) + cos(a) * s]; })), 0.055, n * 6, 6), [0, 0, 0], [0, 0, 0], 1, k % 2 ? '#a47c52' : '#7d5a3a'); };
  fence(9.5, 49.4, 15.4, 49.4); fence(20.4, 44.6, 26.2, 44.6); fence(11, 45, 14.9, 45);
  // 野菜
  const cabbage = new Bag(); for (let k = 0; k < 3; k++) { const g = new THREE.SphereGeometry(1, 14, 5, 0, TAU, 0.3 + k * 0.1, 1.5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), h = P.getY(i), s = 1 + 0.12 * sin(a * (5 + k) + k) + 0.05 * sin(a * 17) * h; P.setXYZ(i, P.getX(i) * s, h * (1 - k * 0.16), P.getZ(i) * s); } g.computeVertexNormals(); cabbage.add(veg, g, [0, 0, 0], [0, k, 0], 0.62 + k * 0.2, (px, py) => mixHex('#3f8a5a', '#d6ef9a', py * 1.2 - k * 0.2)); }
  const cab = mergeGeometries(cabbage.m.get(veg)), cabs = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) cabs.push({ p: [10 + i * 0.95, y + 0.02, 46.4 + j * 1.05], r: [0, i * 2 + j, 0], s: 0.42 + r() * 0.1 }); for (let i = 0; i < 5; i++) cabs.push({ p: [13.4 + i * 0.95, y + 0.02, 57.6 + (i % 2) * 0.2], r: [0, i, 0], s: 0.42 + r() * 0.12 });
  group.add(many(cab, veg, cabs));
  const pk = new THREE.SphereGeometry(1, 30, 10), PP = pk.attributes.position; for (let i = 0; i < PP.count; i++) { const a = Math.atan2(PP.getZ(i), PP.getX(i)), k = 1 - 0.14 * pow(abs(cos(a * 5)), 6); PP.setXYZ(i, PP.getX(i) * k, PP.getY(i) * 0.74 * (k * 0.6 + 0.4), PP.getZ(i) * k); } pk.computeVertexNormals();
  for (const [x, z, s, c] of [[20.7, 57.6, 0.62, '#e8862a'], [21.9, 58.2, 0.46, '#f0a23a'], [19.4, 58.3, 0.5, '#d86f22'], [26.3, 50.6, 0.5, '#e8862a'], [25.7, 49.6, 0.36, '#f4b04a'], [5.2, 58.4, 0.6, '#e8862a']]) { bag.add(plain, pk, [x, y + s * 0.6, z], [0, x, 0], s, c); bag.add(plain, G.rod, [x, y + s * 1.42, z], [0.2, 0, 0.3], [0.05, 0.3, 0.05], '#5a7a34'); }
  // 畝の芽: 土の両わき
  const sprig = new Bag(); for (const s of [0, 1, 2]) sprig.add(veg, leafLow, [0, 0.02, 0], [0, s * TAU / 3, 0.75], 0.34, '#9ad05a'); const sg = mergeGeometries(sprig.m.get(veg)), sprigs = []; for (let i = 0; i < 26; i++) for (const z of [51.35, 56.75]) sprigs.push({ p: [12.9 + i * 0.37, z < 54 ? -0.25 : -0.35, z], r: [0, i * 1.7, 0], s: 0.8 + r() * 0.5 }); group.add(many(sg, veg, sprigs));
  bag.add(plain, G.box, [17.5, -0.95, 51.35], [0, 0, 0], [9.8, 1.4, 0.5], '#5a3a28'); bag.add(plain, G.box, [17.5, -1.05, 56.75], [0, 0, 0], [9.8, 1.4, 0.5], '#5a3a28');
  // 白い牛
  const hide = (px, py, pz) => (sin(px * 5.1 + 1) + sin(pz * 6.3) + sin(py * 5.7 + px * 2) > 1.05 ? '#4b3a34' : '#fbf6ec'), ox = 21.2, oz = 49.3;
  bag.add(plain, G.ball, [ox, y + 0.92, oz], [0, 0, 0], [0.82, 0.48, 0.44], hide); for (const [a, b] of [[-0.5, -0.22], [-0.5, 0.22], [0.5, -0.22], [0.5, 0.22]]) bag.add(plain, G.rod, [ox + a, y + 0.34, oz + b], [0, 0, 0], [0.1, 0.72, 0.1], '#f1e8da');
  bag.add(plain, G.ball, [ox - 0.96, y + 1.24, oz + 0.1], [0, 0.3, 0.5], [0.33, 0.24, 0.23], '#fbf6ec'); bag.add(plain, G.ball, [ox - 1.2, y + 1.1, oz + 0.16], [0, 0.3, 0.4], [0.17, 0.15, 0.17], '#f0a9a0'); for (const s of [-1, 1]) { bag.add(plain, G.cone, [ox - 0.86, y + 1.52, oz + 0.1 + s * 0.14], [s * 0.5, 0, 0], [0.05, 0.24, 0.05], '#d8c8a0'); bag.add(plain, G.ball, [ox - 0.8, y + 1.36, oz + 0.1 + s * 0.28], [0, 0, 0], [0.06, 0.07, 0.15], '#e0c8b8'); bag.add(plain, G.bead, [ox - 1.09, y + 1.3, oz + 0.12 + s * 0.17], [0, 0, 0], 0.035, '#1a1412'); }
  bag.add(kit.brass, G.bead, [ox - 0.86, y + 0.9, oz + 0.1], [0, 0, 0], 0.1); bag.into(group);
  // 提灯と蛍
  const tips = [[9.5, 49.4], [15.4, 49.4], [20.4, 44.6], [26.2, 44.6], [11, 50.9], [21.7, 57], [12.6, 57]], posts = new Bag(), bulb = glow('#ffb648', 6); for (const [x, z] of tips) { posts.add(wood, G.rod, [x, y + 0.95, z], [0, 0, 0], [0.06, 1.9, 0.06], '#6a4a30'); posts.add(bulb, G.ball, [x, y + 1.95, z], [0, 0, 0], [0.17, 0.21, 0.17]); posts.add(wood, G.cone, [x, y + 2.2, z], [0, 0, 0], [0.2, 0.14, 0.2], '#4a3322'); } posts.into(group);
  const N = 90, fp = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [lerp(2, 32, r()), lerp(-0.9, 2.4, r()), lerp(44, 62, r()), r() * 9]), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); const fm = new THREE.PointsMaterial({ size: 0.34, map: pic('blob'), color: lin('#d8ff70').multiplyScalar(2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), fly = fx(new THREE.Points(fg, fm)); fly.frustumCulled = false; group.add(fly);
  anim.push((t) => { const k = 1 - S(0.5, 1, U.day.value); fly.visible = k > 0.01; bulb.emissiveIntensity = lamp.emissiveIntensity = 1.2 + 5 * k; if (!fly.visible) return; fm.opacity = k; seed.forEach(([x, h, z, q], i) => { const b = max(0, sin(t * 1.3 + q * 5)); fp.set([x + sin(t * 0.4 + q) * 1.1, b > 0 ? h + sin(t * 0.7 + q * 2) * 0.4 : -50, z + cos(t * 0.33 + q * 3) * 1.1], i * 3); }); fg.attributes.position.needsUpdate = true; });
}

/* ---------- 豆の木 ---------- */
const TRUNK = curve([[3.6, -1.9, 47.6], [4, 2, 44.6], [4.6, 5.5, 41.4], [8, 9, 35], [5.5, 13, 27], [0, 18, 16], [-3, 24, 6]]);
const barkPaint = (px, py, pz) => mixHex(mixHex('#2c6a34', '#8fc64a', 0.5 + 0.5 * sin(px * 3.1 + py * 2.2 + pz * 2.7)), '#c8e676', 0.25 + 0.25 * sin(py * 5 + px * 3));
function stalk(kit) {
  const first = kit.group.children.length;
  const { group, anim, r } = kit, green = phys({ roughness: 0.5, clearcoat: 0.35, vertexColors: true, emissive: lin('#3f8a2c'), emissiveIntensity: 0.12 }), grow = [], e1 = V3(), e2 = V3(), tan = V3();
  const strand = (base, rad, off, spin, ph, n, delay, taper = 0.62) => {
    const pts = []; for (let i = 0; i <= 46; i++) { const t = i / 46, c = base.getPointAt(t); base.getTangentAt(t, tan); e1.set(tan.z, 0, -tan.x).normalize(); e2.crossVectors(tan, e1); const a = t * spin + ph, o = off * lerp(1.1, 0.7, t); pts.push(c.addScaledVector(e1, cos(a) * o).addScaledVector(e2, sin(a) * o)); }
    const g = tube(new THREE.CatmullRomCurve3(pts), rad, n, 11, (t) => lerp(1.2, taper, t) * (1 + 0.05 * sin(t * 90))), P = g.attributes.position, c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { C.set(barkPaint(P.getX(i), P.getY(i), P.getZ(i))); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const o = shade(new THREE.Mesh(g, green)); o.frustumCulled = false; group.add(o); grow.push({ g, n, m: 11, delay });
  };
  for (let k = 0; k < 3; k++) strand(TRUNK, 0.6, 0.74, 15, k * TAU / 3, 170, 0);
  strand(TRUNK, 0.13, 1.28, 26, 1, 260, 0.05, 0.8);
  const side = curve([[4.6, 2.6, 44], [8.4, 3.4, 39.5], [12.4, 5, 37], [17.6, 8, 34.4], [17.8, 10.6, 30.8], [16.9, 12.1, 29.4]]), slideStem = curve([[24, -1.8, 41], [25.4, 1.4, 43.4], [27.6, 2.6, 40], [30.6, 6, 33.6], [28.6, 9.4, 26], [29.6, 11.6, 18], [32.4, 14.4, 11.6], [31, 16.2, 4.4], [27.6, 16.8, 0.6]]);
  for (const k of [0, PI]) strand(side, 0.26, 0.27, 17, k, 110, 0.22, 0.04); for (const k of [0, PI]) strand(slideStem, 0.34, 0.36, 26, k, 200, 0.3, 0.9);
  // 葉: 根もとから順に開く
  const list = [], up = V3(0, 1, 0);
  const sprout = (c, t, a, s, delay, tilt = 0.35) => { const p = c.getPointAt(t); c.getTangentAt(t, tan); e1.set(tan.z, 0, -tan.x).normalize(); e2.crossVectors(tan, e1); const d = e1.clone().multiplyScalar(cos(a)).addScaledVector(e2, sin(a)); d.y += tilt; d.normalize(); const z = V3().crossVectors(d, up).normalize(), y = V3().crossVectors(z, d); list.push({ M: new THREE.Matrix4().makeBasis(d, y, z).setPosition(p.addScaledVector(d, 0.5)), s, t: delay + t * (1 - delay) }); };
  for (let i = 0; i < 74; i++) sprout(TRUNK, 0.05 + 0.93 * i / 74, i * 2.4, 1.7 + r() * 1.5, 0); for (let i = 0; i < 26; i++) sprout(side, 0.08 + 0.9 * i / 26, i * 2.2, 0.9 + r() * 0.8, 0.22); for (let i = 0; i < 54; i++) sprout(slideStem, 0.04 + 0.95 * i / 54, (i % 2 ? 0 : PI) + (r() - 0.5) * 0.8, 1.7 + r() * 0.8, 0.3, -0.1);
  const L = new THREE.InstancedMesh(leafShape, leaves(), list.length), M = new THREE.Matrix4(); L.castShadow = L.receiveShadow = true; L.frustumCulled = false; group.add(L);
  // つるの巻きひげ
  const curl = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * 15; curl.push([t * 1.5 + 0.02, 0.24 * sin(a) * t + 0.5 * t, 0.24 * cos(a) * t]); }
  const cg = tube(curve(curl), 0.05, 44, 4, (t) => 1.3 - t), curls = []; for (let i = 0; i < 22; i++) { const p = TRUNK.getPointAt(0.06 + 0.9 * i / 22); curls.push({ p: [p.x + 0.7 * cos(i * 2.1), p.y, p.z + 0.7 * sin(i * 2.1)], r: [0, -i * 2.1, 0.2], s: 0.9 + r() * 0.8, c: '#b6e070' }); }
  const cm = many(cg, phys({ roughness: 0.5 }), curls); cm.castShadow = false; group.add(cm);
  let g0 = 0, last = -1;
  anim.push((t, w) => {
    const tr = w.movers.find((m) => m.skin === 'sprout'), want = tr.s > 0.004 || tr.going || w.checkIndex >= 2 || w.ball.y > 3 ? 1.08 : 0; g0 += clamp(want - g0, -0.05, 0.0085);
    if (w.checkIndex >= 2) g0 = 1.08; if (g0 === last) return; last = g0;
    for (const q of grow) { const k = clamp((g0 - q.delay) / (1 - q.delay)); q.g.setDrawRange(0, floor(q.n * k) * q.m * 6); }
    list.forEach((q, i) => { const k = S(q.t, q.t + 0.07, g0) * q.s; L.setMatrixAt(i, M.copy(q.M).scale(V3(k + 1e-4, k + 1e-4, k + 1e-4))); }); L.instanceMatrix.needsUpdate = true; cm.visible = g0 > 1;
  });
  anim.push(() => { const d = U.day.value; leaves().emissiveIntensity = lerp(0.13, 0.5, S(0.2, 1, d)) - 0.22 * S(1.2, 2, d); green.emissiveIntensity = lerp(0.3, 0.1, S(0.2, 1, d)); });
  // 雲は隅の影の計算に入らない。後ろに隠れた幹の隅の影が雲に乗らないよう、雲の上では幹も外す
  const own = group.children.slice(first); anim.push((t, w) => { for (const o of own) o.userData.fx = w.ball.y > 11.4; });
}

/* ---------- 雲の海 ---------- */
const ROADS = [[21.6, 29.75, 1.3], [21.4, 27.6, 2.3], [19.8, 25.6, 2.5], [17.5, 24.8, 1.4], [15.9, 24.3, 1], [13.9, 23.5, 1], [11.9, 22.7, 1], [10.1, 22, 1.2], [8, 20.4, 3.2], [7.6, 16.5, 1.1], [31.2, 12.5, 2.4], [30.4, 14.5, 2.4], [29.7, 16.4, 2.4], [29.2, 18.6, 2.5], [28.8, 20.6, 2.6], [28.9, 22.7, 2.6], [29, 24.8, 2.6], [21.6, 30.6, 1.8], [22.4, 33, 1.8], [23.3, 36, 1.8]];
// 雲の絵: R は日の当たり具合、G は日の側の薄い縁、A は濃さ。上の 2 段が大きな雲、3 段目がちぎれ雲、4 段目が霞
const cloudAtlas = () => {
  const TW = 512, TH = 256, c = document.createElement('canvas'); c.width = TW * 4; c.height = TH * 4;
  const g = c.getContext('2d'), im = g.createImageData(TW, TH), H = new Float32Array(TW * TH), D = new Float32Array(TW * TH), r = rng(29);
  const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
  const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 9, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 5) * 0.15 + noise(x * 9, y * 9) * 0.08;
  const at = (A, x, y) => A[min(TH - 1, max(0, y | 0)) * TW + min(TW - 1, max(0, x | 0))];
  for (let n = 0; n < 16; n++) {
    const row = n >> 2, balls = [];
    if (row < 2) { // 大: 大小の丸みを山なりに積み、下は平らにほどける
      for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6 + (r() - 0.5) * 0.08, q = sin(PI * u); balls.push([80 + u * 352, 168 - q * 34 * r(), 22 + q * (24 + 46 * r())]); }
      for (let i = 0; i < 9; i++) balls.push([110 + r() * 290, 105 + r() * 75, 12 + r() * 24]);
    } else if (row === 2) for (let i = 0; i < 9; i++) balls.push([90 + r() * 330, 128 + (r() - 0.5) * 50, 10 + r() * 30]);
    else for (let i = 0; i < 7; i++) balls.push([110 + r() * 290, 128 + (r() - 0.5) * 30, 30 + r() * 36]);
    const ox = r() * 90, oy = r() * 90, warp = [14, 14, 56, 80][row];
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const wx = x + (fbm(x / 46 + ox, y / 46) - 0.5) * warp * 2, wy = y + (fbm(x / 46, y / 46 + oy) - 0.5) * warp * (row > 1 ? 0.7 : 2);
      let h = 0, d = 0;
      for (const [bx, by, br] of balls) { const k = 1 - ((wx - bx) ** 2 + ((wy - by) * (row > 1 ? 2.3 : 1.15)) ** 2) / (br * br); if (k > 0) { const s = sqrt(k) * br; h = max(h, s); d += k; } }
      const edge = min(1, min(min(x, TW - 1 - x) / 40, min(y, TH - 1 - y) / 30)), f = fbm(x / 22 + oy, y / (row > 1 ? 11 : 22) + ox);
      D[y * TW + x] = S(0, row < 2 ? 1.25 : 1.1, d + (f - 0.52) * [0.8, 0.8, 1.7, 1.1][row]) * edge * (row < 2 ? S(236, 160, y + (f - 0.5) * 80) : 1);
      H[y * TW + x] = h;
    }
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      // 日は画面の左上手前
      const nx = -(at(H, x + 9, y) - at(H, x - 9, y)) / 18, ny = (at(H, x, y + 9) - at(H, x, y - 9)) / 18, nl = hypot(nx, ny, 0.8), lam = (-0.6 * nx + 0.66 * ny + 0.45 * 0.8) / nl;
      let shadow = 0; for (let k = 1; k <= 4; k++) shadow += max(0, at(H, x - k * 9, y - k * 10) - at(H, x, y) - k * 4) / 60;
      const d = D[y * TW + x], out = d - at(D, x - 11, y - 13), i = (y * TW + x) * 4;
      im.data[i] = 255 * clamp(0.5 + lam * 0.32 - shadow * 0.18 + (128 - y) / 210);
      im.data[i + 1] = 255 * clamp(max(0, out) * 1.1 * S(1, 0.2, d));
      im.data[i + 2] = 0; im.data[i + 3] = 255 * d;
    }
    g.putImageData(im, (n % 4) * TW, row * TH);
  }
  const o = new THREE.CanvasTexture(c); o.premultiplyAlpha = false; o.anisotropy = 4; return o;
};
let atlas;
// 雲の板の束。カメラの向きは変わらないので、奥から手前への順は作るときに一度決めれば足りる
function cloudSheet(list) {
  list.sort((a, b) => a.p[0] + a.p[1] * 0.98 + a.p[2] - (b.p[0] + b.p[1] * 0.98 + b.p[2]));
  const n = list.length, g = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 2), at = new Float32Array(n * 3), box = new Float32Array(n * 4), tile = new Float32Array(n * 2);
  g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.instanceCount = n;
  list.forEach((q, i) => { at.set(q.p, i * 3); box.set([q.w, q.h, q.a, q.near ? 1 : 0], i * 4); tile.set([q.tile, q.flip ? -1 : 1], i * 2); });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute('box', new THREE.InstancedBufferAttribute(box, 4)); g.setAttribute('tile', new THREE.InstancedBufferAttribute(tile, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { map: { value: (atlas ||= cloudAtlas()) }, uBall: U.ball, uK: U.k, uNear: U.near, uT: U.t, uLit: U.lit, uDim: U.dim, uDeep: U.deep, uRim: U.rim },
    vertexShader: `attribute vec3 at; attribute vec4 box; attribute vec2 tile; uniform vec3 uBall; uniform vec2 uK; uniform float uNear,uT; varying vec2 vU; varying float vA,vY,vSeed;
void main(){ vec3 c=at; c.x+=.25*sin(uT*.11+at.z); c.z-=.25*sin(uT*.11+at.z); float bd=dot(uBall.xz-c.xz,vec2(.7071))-uK.x; if(bd>0.) c.y-=uK.y*bd*bd;
 vec4 mv=viewMatrix*modelMatrix*vec4(c,1.), b=viewMatrix*modelMatrix*vec4(uBall,1.);
 vA=box.z*(box.w>.5?uNear:1.);
 // 雲の下にいる間、玉の手前にかかる雲は透かす
 if(mv.z>b.z && uBall.y<11.) vA*=smoothstep(box.x*.5,box.x+3.,length(mv.xy-b.xy));
 mv.xy+=position.xy*box.xy; vY=c.y+position.y*box.y*.82; vSeed=at.x*3.1+at.z;
 vec2 u=vec2(position.x*tile.y,position.y)*.5+.5; vU=vec2((mod(tile.x,4.)+u.x)/4.,(3.-floor(tile.x/4.)+u.y)/4.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uLit,uDim,uDeep,uRim; uniform float uT; varying vec2 vU; varying float vA,vY,vSeed; ${NOISE}
void main(){ vec2 w=vU*vec2(58.,29.)+vec2(uT*.07+vSeed,0.); vec4 q=texture2D(map,vU+(vec2(vn(w),vn(w+17.))-.5)*.008);
 float a=q.a*vA*(.82+.36*vn(w*.55+5.)); if(a<.006) discard;
 vec3 c=mix(uDeep,uDim,smoothstep(.0,.45,q.r)); c=mix(c,uLit,smoothstep(.36,.95,q.r)); c=mix(c,uRim,clamp(q.g*1.1,0.,.8)); c+=uRim*q.g*.25; c=mix(c,c*vec3(1.16,.98,.76),smoothstep(.5,.9,q.r)); c+=vec3(.5,.22,.06)*q.g;
 float low=smoothstep(10.6,7.6,vY); c=mix(c,mix(uDeep,uDim,.65),low*.75); a*=1.-.45*low;
 gl_FragColor=vec4(c,clamp(a,0.,1.)); }` });
  const o = fx(new THREE.Mesh(g, m)); o.frustumCulled = false; return o;
}
function clouds(kit) {
  const { group, r } = kit, list = [];
  // 道と重なる雲は置かず、かまど（x 18〜24, z 4〜9）の板と火口や、手前の道は隠さない高さに収める
  const add = (kind, count, size) => {
    for (let i = 0, n = 0; i < 4000 && n < count; i++) {
      const a = lerp(-42, 34, r()), b = lerp(12, 66, r()), x = (b + a) / 2, z = (b - a) / 2; if (b < 26 && x < 13.5) continue; if (b < 30 && a < -14) continue;
      const w = size(); let near = 9; for (const [p, q, v] of ROADS) near = min(near, hypot(p - x, q - z) - v); if (near < w * (kind === 0 ? 0.45 : 0.2)) continue;
      const q = (x - z) * 0.7071, d = hypot(max(0, 18 - x, x - 24), max(0, 4 - z, z - 9)), front = x > 24 || z > 9, h = w * [0.55, 0.45, 0.36][kind];
      const top = d === 0 ? 9.3 : front && q > 5 && q < 16.5 ? 10.8 + 0.42 * max(0, d - 0.6 * w) : d < w * 1.3 || near < w ? 12.5 : 14.2;
      const y = [11.7 - h * 0.6, 11.3 + r() * 0.9, 7 + r() * 2.2][kind];
      list.push({ p: [x, min(y, top - h * 0.5), z], w, h, a: [1, 0.92, 0.5][kind], tile: kind === 0 ? floor(r() * 8) : (kind === 1 ? 8 : 12) + floor(r() * 4), flip: r() < 0.5, near: x + z > 46 });
      n++;
    }
  };
  add(2, 70, () => 4 + r() * 4.5); add(0, 80, () => 3 + 4 * r() * r() + r() * 0.6); add(1, 55, () => 1.8 + 2 * r() * r());
  group.add(cloudSheet(list));
  // 道のふちのちぎれ雲。雲の下から見ると粒になるので上でだけ描く
  const rims = [], rim = (x, y, z, s) => rims.push({ p: [x, min(y, 12.95 - s * 0.5), z], w: s * 2.1, h: s * 1.15, a: 0.95, tile: (r() < 0.6 ? 0 : 8) + floor(r() * 4), flip: r() < 0.5 }), path = curve([[21.6, 13, 29.75], [21.4, 13, 27.6], [19.8, 13, 25.6], [17.5, 12.95, 24.8]]), wide = [0.95, 2, 2.2, 0.9], t = V3();
  for (let i = 1; i < 26; i += 2) { const u = i / 26, p = path.getPoint(u), k = floor(u * 3), w = lerp(wide[k], wide[min(3, k + 1)], u * 3 - k); path.getTangent(u, t); for (const s of [-1, 1]) { const q = 0.5 + 0.5 * r(); rim(p.x - t.z * s * (w + q * 0.62), p.y - 0.7 - 0.2 * r(), p.z + t.x * s * (w + q * 0.62), q); } }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = 0.5 + 0.6 * r(); if (abs(a - 0.65) < 0.34 || abs(a - 4.712) < 0.34) continue; rim(8 + cos(a) * (3 + q * 0.55), 13.1, 20.4 + sin(a) * (3 + q * 0.55), q); }
  for (let i = 0; i < 6; i++) rim(8 + cos(i) * 1.7 * r(), 11.6, 20.4 + sin(i) * 1.7 * r(), 1.8);
  const edge = cloudSheet(rims); group.add(edge); kit.anim.push((t, w) => { edge.visible = w.ball.y > 11.2; });
  // 雲から雲へ跳ねる光の粒と、虹の足もとの霧
  const N = 120, p = new Float32Array(N * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) p.set([lerp(4, 34, r()), lerp(12.4, 17, r()), lerp(12, 34, r())], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const q = fx(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2, map: pic('blob'), color: lin('#ffe2a8').multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); group.add(q);
}

/* ---------- きらめきと巨人の大きさ ---------- */
const starPic = () => canvasTex(128, (g, s) => { const c = s / 2, k = g.createRadialGradient(c, c, 0, c, c, c * 0.5); k.addColorStop(0, '#fff'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); g.fillStyle = '#fff'; for (const [a, b] of [[c, 3], [3, c]]) { g.beginPath(); g.ellipse(c, c, a, b, 0, 0, TAU); g.fill(); } });
function sparkle({ group, anim, r }, [x, y, z], [w, h], n, size, color = '#ffe08a') {
  const p = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = Array.from({ length: n }, () => r() * TAU), g = new THREE.BufferGeometry(), c = lin(color);
  for (let i = 0; i < n; i++) p.set([x + (r() - 0.5) * w, y + r() * h, z + (r() - 0.5) * w], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  group.add(fx(new THREE.Points(g, new THREE.PointsMaterial({ size, map: pic('star'), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))));
  anim.push((t) => { for (let i = 0; i < n; i++) { const k = 0.25 + Math.max(0, sin(t * 2.2 + seed[i] * 3)) ** 6 * 3; col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; } g.attributes.color.needsUpdate = true; });
}
function halo({ group, anim }, at, size, color, k) {
  const m = new THREE.SpriteMaterial({ map: pic('blob'), color: lin(color).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), o = fx(new THREE.Sprite(m)); o.position.set(...at); group.add(o); anim.push((t) => o.scale.setScalar(size * (1 + 0.08 * sin(t * 2.4))));
  return o;
}
/* ---------- 眠る巨人 ---------- */
const snorePic = () => canvasTex(256, (g, s) => { g.font = `900 ${s * 0.44}px 'Hiragino Maru Gothic ProN', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * 0.07; g.strokeStyle = '#4a3a6a'; g.fillStyle = '#fff6e0'; g.strokeText('ぐぅ', s / 2, s / 2); g.fillText('ぐぅ', s / 2, s / 2); });
// 食卓の奥で腕まくらをして眠る横顔と、手。顔は +x を向く。胸と頭がゆっくり上下するだけ
function giant({ group, anim, r }, T) {
  const bag = new Bag(), o = new THREE.Group(), H = 2.35, skin = phys({ roughness: 0.6, vertexColors: true, emissive: lin('#5a2010'), emissiveIntensity: 0.12 }), hair = phys({ roughness: 0.85, vertexColors: true, emissive: lin('#6a5a70'), emissiveIntensity: 0.12 }), cloth = phys({ roughness: 0.9, vertexColors: true });
  const ball = (m, p, s, c, rot = [0, 0, 0]) => bag.add(m, (Array.isArray(s) ? Math.max(...s) : s) < 0.7 ? G.bead : G.ball, p, rot, s, c), rod = (m, pts, k, c, taper) => bag.add(m, tube(curve(pts), k, 16, 8, taper), [0, 0, 0], [0, 0, 0], 1, c), round = (t) => 1 - 0.22 * t;
  ball(skin, [0, 0, 0], [2, 2.15, 1.6], '#eeb084');
  ball(skin, [2.05, -0.2, 0.5], [0.95, 0.68, 0.66], '#e8906c', [0, 0, -0.25]); ball(skin, [1.75, -0.5, 0.85], [0.42, 0.34, 0.34], '#e08464');
  ball(skin, [1.05, -0.55, 1.2], [0.75, 0.6, 0.45], '#f09878');
  ball(skin, [-0.55, -0.05, 1.55], [0.42, 0.66, 0.24], '#e89470', [0, 0, 0.2]); ball(skin, [-0.52, -0.08, 1.75], [0.2, 0.38, 0.1], '#b8603c', [0, 0, 0.2]);
  bag.add(cloth, new THREE.TorusGeometry(0.42, 0.085, 10, 24, PI), [1.22, 0.42, 1.34], [0, 0.45, PI], 1, '#4a2418');
  for (let i = 0; i < 3; i++) bag.add(cloth, G.rod, [1 + i * 0.24, -0.06 - 0.02 * (i === 1), 1.42 - i * 0.08], [0, 0, (i - 1) * 0.5], [0.035, 0.22, 0.035], '#4a2418');
  rod(hair, [[0.55, 0.95, 1.4], [1.25, 1.12, 1.36], [1.85, 0.82, 1.05]], 0.24, '#e8e4ee', (t) => 0.4 + 0.8 * sin(PI * t));
  for (const [z, x] of [[1.15, 0], [0.1, 0.3]]) rod(hair, [[1.9 + x, -0.7, z * 0.8], [1.2 + x, -1.15, z + 0.35], [0.45, -1.05, z + 0.2], [0.1, -0.65, z]], 0.34, '#f4f0f6', (t) => 1.1 - 0.9 * t);
  for (let i = 0; i < 90; i++) { const u = r(), x = lerp(-0.2, 3.3, u), y = lerp(-1.25, -H + 0.2, S(0, 0.8, r())) - 0.25 * u, s = 0.28 + r() * 0.3; ball(hair, [x, max(-H + s * 0.45, y), (r() - 0.35) * 2 * (1.15 - u * 0.5)], [s * 1.25, s * 0.8, s], ['#f6f2f8', '#e2dcea', '#d0c8dc', '#fffaf4'][i % 4], [0, r() * 0.6, -0.5 - r() * 0.4]); }
  for (let i = 0; i < 16; i++) { const a = r() * 1.9 - 0.3; ball(hair, [-1.45 - 0.45 * sin(a), -1.1 + i * 0.13, 0.5 + 0.8 * cos(a * 2)], [0.5, 0.38, 0.42], i % 2 ? '#d8d0e0' : '#f0ecf4'); }
  const stripe = (x, y) => (floor((x * 0.8 - y) * 1.5) & 1 ? '#f4ead4' : '#3f66b8');
  rod(cloth, [[0.1, 1.2, 0], [-0.7, 2.35, 0], [-2.1, 2.5, 0.35], [-3.1, 1.5, 0.85], [-3.3, 0.2, 1.2]], 1.55, stripe, (t) => 1.05 - 0.92 * t);
  bag.add(cloth, new THREE.TorusGeometry(1.55, 0.27, 8, 32), [0.05, 1.3, 0], [PI / 2, -0.42, 0], [1.05, 1.02, 1], '#e8b84a'); ball(cloth, [-3.3, -0.1, 1.25], 0.46, '#fff2d8');
  // 肩と腕と手
  ball(cloth, [-3.1, -0.9, -0.9], [2.7, 2.4, 1.6], (x, y) => mixHex('#3e5238', '#8aa060', (y + 3) / 4)); ball(cloth, [-1.6, -0.2, -0.9], [1.3, 0.9, 1.1], '#e8ddc4', [0, 0, 0.5]);
  rod(cloth, [[-3.6, -0.9, -0.1], [-3, -1.75, 1.1], [-0.6, -1.85, 1.3], [1.8, -1.95, 1], [3.4, -1.98, 0.7]], 0.78, '#6e8450', round);
  rod(cloth, [[3.05, -1.98, 0.75], [3.6, -1.98, 0.68]], 0.72, '#e8ddc4');
  ball(skin, [4.45, -1.95, 0.6], [1.05, 0.5, 0.95], '#eaa478');
  for (let i = 0; i < 4; i++) { const z = 1.2 - i * 0.46, l = [0.9, 1.15, 1.2, 0.95][i]; rod(skin, [[4.7, -1.85, z], [5.4, -1.62, z + 0.04], [5.4 + l * 0.55, -1.8, z + 0.05], [5.5 + l * 0.75, -2.12, z + 0.05]], 0.25, '#eeb084', round); ball(skin, [5.5 + l * 0.75, -2.12, z + 0.05], 0.2, '#e8a47c'); }
  rod(skin, [[4.1, -1.9, 1.3], [4.9, -1.95, 1.75], [5.6, -2.08, 1.55]], 0.29, '#eaa478', round); ball(skin, [5.6, -2.08, 1.55], 0.23, '#e8a47c');
  bag.into(o); const K = 1.12, Y = T + H * K - 1.1; o.position.set(8.4, Y, 0.1); o.scale.setScalar(K); group.add(o);
  const zs = [0, 1, 2].map(() => { const s = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: pic('snore'), transparent: true, depthWrite: false, fog: false }))); group.add(s); return s; });
  anim.push((t) => {
    const k = 1 + 0.028 * sin(t * 1.25); o.scale.y = K * k; o.position.y = Y + H * K * (k - 1);
    zs.forEach((s, i) => { const u = (t * 0.22 + i / 3) % 1; s.position.set(12 + u * 1.6 + 0.25 * sin(u * 9), T + 3 + u * 3, 0.6); s.scale.setScalar(0.8 + u * 1.5); s.material.opacity = sin(PI * u); });
  });
}

/* ---------- 巨人の台所 ---------- */
const uvBy = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return g; };
const egg = (() => { const p = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * PI, y = -cos(a); p.push([sin(a) * (0.76 - 0.12 * y) + 1e-4, y]); } return lathe(p, 32); })();
function kitchen(kit) {
  const { group, anim, r, brass, copper } = kit, bag = new Bag(), T = 14.6, wood = phys({ map: tex('wood'), roughness: 0.6, vertexColors: true }), stone = phys({ map: pic('stone'), bumpMap: pic('stone'), bumpScale: 3, roughness: 0.9, vertexColors: true }), china = phys({ roughness: 0.14, clearcoat: 1, vertexColors: true, side: THREE.DoubleSide }), gold = phys({ color: '#f0b63c', metalness: 1, roughness: 0.2, emissive: lin('#6a3c08'), emissiveIntensity: 0.5 }), wax = phys({ roughness: 0.5, vertexColors: true, emissive: lin('#ffb870'), emissiveIntensity: 0.12 }), crumb = phys({ map: pic('crust'), roughness: 0.75, vertexColors: true }), plain = phys({ roughness: 0.6, vertexColors: true, side: THREE.DoubleSide }), ember = glow('#ff6a1c', 5), flame = glow('#ffb84a', 7);
  // 壁と朝の窓
  const side = new THREE.Shape([[-13.2, 9], [1.6, 9], [1.6, 27], [-13.2, 27]].map(([x, y]) => new THREE.Vector2(x, y))), hole = new THREE.Path(); hole.moveTo(-9, 16.4); hole.lineTo(-9, 19.6); hole.absarc(-5.75, 19.6, 3.25, PI, 0, true); hole.lineTo(-2.5, 16.4); hole.lineTo(-9, 16.4); side.holes.push(hole);
  bag.add(stone, uvBy(new THREE.ExtrudeGeometry(side, { depth: 0.9, bevelEnabled: false, curveSegments: 24 }), 1 / 7), [-0.9, 0, 0], [0, PI / 2, 0], 1, (x, y) => mixHex('#8a7a80', '#ffe9cc', (y - 11) / 9));
  const back = new THREE.Shape([[0, 9], [25.4, 9], [25.4, 24], [24.4, 24.6], [24.6, 26], [23, 27], [0, 27]].map(([x, y]) => new THREE.Vector2(x, y)));
  bag.add(stone, uvBy(new THREE.ExtrudeGeometry(back, { depth: 0.9, bevelEnabled: false }), 1 / 7), [0, 0, -2.4], [0, 0, 0], 1, (x, y) => mixHex('#8a7a80', '#ffe3c0', (y - 11) / 9));
  for (const z of [2.5, 5.75, 9]) bag.add(wood, G.box, [-0.35, 19.4, z], [0, 0, 0], [0.26, 6.6, 0.22], '#7a5236'); for (const y of [16.4, 18.5, 20.6]) bag.add(wood, G.box, [-0.35, y, 5.75], [0, 0, 0], [0.24, 0.2, 6.5], '#7a5236'); bag.add(wood, G.box, [0.12, 16.2, 5.75], [0, 0, 0], [0.9, 0.3, 7.3], '#a87648');
  for (const x of [0.2, 9, 17.6]) bag.add(wood, G.box, [x, 18, -1.42], [0, 0, 0], [0.7, 18, 0.5], '#6a4630');
  // 巨人が脱いだ長靴。食卓の脚より低い雲の上に、玉の何十倍もの大きさで置く
  for (const [bx, bz, t, lean] of [[15.6, 12.4, -0.5, 0], [18.2, 14.6, -0.15, 0.13]]) {
    const by = 8.4, q = (dx, dy, dz) => [bx + cos(t) * dx + sin(t) * dz, by + dy, bz - sin(t) * dx + cos(t) * dz], add = (geo, at, sc, c, rx = 0) => bag.add(plain, geo, q(...at), [rx, t, 0], sc, c);
    add(lathe([[0.01, 0], [1.02, 0], [0.98, 1], [1.08, 2.6], [1.34, 4.1], [1.16, 4.15], [0.95, 3.4]], 20), [0, 0.5, 0], 1, (x, y) => mixHex('#4a2616', '#9a5a30', (y - by) / 4.5), lean);
    add(G.bead, [0, 1, 1.1], [1.18, 0.92, 2.05], '#6e3a20'); add(G.rod, [0, 0.28, 1.05], [1.28, 0.5, 2.2], '#2a1810'); add(new THREE.TorusGeometry(1.3, 0.26, 8, 22).rotateX(PI / 2), [0, 4.62, lean * 4.2], 1, '#c4884a', lean); add(G.rod, [0, 4.5, lean * 4.1], [1.12, 0.06, 1.12], '#160c08', lean); add(new THREE.TorusGeometry(0.22, 0.09, 6, 10, PI), [0, 4.85, -1.3 + lean * 4.2], 1, '#c4884a', lean); for (const h of [2.9, 3.45]) for (const k of [-0.55, 0.55]) add(G.box, [0, h, 1.17 + (h - 2.6) * 0.17 + lean * h * 0.9], [0.8, 0.09, 0.08], '#e8d2a0', k); add(G.rod, [0, 2.3, lean * 2], [1.14, 0.3, 1.14], '#2f1a10', lean);
    bag.add(brass, G.box, q(0, 2.3, 1.14 + lean * 2), [lean, t, 0], [0.62, 0.55, 0.16]); add(G.box, [0, 2.3, 1.22 + lean * 2], [0.3, 0.26, 0.1], '#2f1a10', lean);
  }
  // 食卓の奥と脚
  const cloth = kit.matOf('cloth'), cell = new THREE.PlaneGeometry(1, 1); cell.rotateX(-PI / 2);
  for (let x = 0; x < 14; x++) for (let z = -2; z < 11; z++) { if (x >= 3 && z >= 2) continue; const g = cell.clone(), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + u.getX(i)) / 4, (z + 1 - u.getY(i)) / 4); bag.add(cloth, g, [x + 0.5, T - 0.004, z + 0.5], [0, 0, 0], 1, SELF.floor.cloth[(x + z) & 1]); }
  bag.add(wood, G.box, [7, T - 0.5, 4.6], [0, 0, 0], [13.6, 0.5, 12.4], '#8a5a36'); bag.add(plain, G.box, [1.5, T - 0.55, 11.02], [0, 0, 0], [3, 1.1, 0.04], '#e9d3c4');
  const leg = lathe([[0.3, -6], [0.62, -5], [0.4, -4.4], [0.72, -3.4], [0.72, -2.6], [0.44, -2.1], [0.8, -1.5], [0.8, 0]], 28); for (const [x, z] of [[1.2, 10], [13, 10], [13, 0]]) bag.add(wood, leg, [x, T - 0.6, z], [0, 0, 0], 1, '#9a663c');
  // 建物ほどの食器: まとめて拡大して立てる
  const big = (x, z, k, fill) => { const b = new Bag(), o = new THREE.Group(); fill(b); b.into(o); o.scale.setScalar(k); o.position.set(x * (1 - k), T * (1 - k), z * (1 - k)); group.add(o); return o; };
  // 水差し・杯・ろうそく
  const blue = (cx, cz, h) => (x, y, z) => { const a = Math.atan2(z - cz, x - cx), v = (y - T) / h; return abs(v - 0.18) < 0.03 || abs(v - 0.72) < 0.03 || (v > 0.25 && v < 0.65 && sin(a * 6) * sin(v * 24) > 0.55) ? '#2f56a8' : '#fbf8f0'; };
  big(1.3, 0.4, 1.5, (b) => {
  b.add(china, lathe([[0, 0], [0.8, 0], [1.12, 0.6], [1.2, 1.3], [0.86, 2.2], [0.6, 2.7], [0.72, 3.3], [0.66, 3.3], [0.52, 2.7]], 40), [1.7, T, 0.4], [0, 0, 0], 1, blue(1.7, 0.4, 3.3)); b.add(china, new THREE.TorusGeometry(0.72, 0.13, 8, 24, PI * 1.15), [2.55, T + 1.95, 0.75], [0, -0.4, -1.75], 1, '#2f56a8');
  });
  big(1.35, 3.4, 1.7, (b) => {
  b.add(gold, lathe([[0, 0], [0.7, 0], [0.62, 0.12], [0.16, 0.3], [0.14, 0.9], [0.3, 1.05], [0.74, 1.5], [0.82, 2.3], [0.76, 2.3], [0.66, 1.5], [0, 1.2]], 28), [1.35, T, 3.4]); for (let i = 0; i < 8; i++) b.add([ember, flame][i % 2], G.bead, [1.35 + cos(i * TAU / 8) * 0.83, T + 1.95, 3.4 + sin(i * TAU / 8) * 0.83], [0, 0, 0], 0.07);
  });
  big(1.3, 9.3, 1.9, (b) => {
  b.add(brass, lathe([[0, 0], [1, 0.02], [1.1, 0.2], [0.98, 0.14], [0.4, 0.14], [0.42, 0.5]], 28), [1.3, T, 9.3]); b.add(wax, lathe([[0, 0.2], [0.37, 0.2], [0.35, 2.2], [0.27, 2.3], [0, 2.2]], 28), [1.3, T, 9.3], [0, 0, 0], 1, '#fff0d4'); for (let i = 0; i < 7; i++) b.add(wax, G.bead, [1.3 + cos(i * 0.9) * 0.35, T + 2 - (i * 37 % 10) * 0.07, 9.3 + sin(i * 0.9) * 0.35], [0, 0, 0], [0.09, 0.3 + (i % 3) * 0.1, 0.09], '#fff0d4');
  });
  const fl = shade(new THREE.Mesh(lathe([[0, 0], [0.13, 0.16], [0.11, 0.36], [0, 0.72]], 18), flame)); fl.position.set(1.3, T + 4.4, 9.3); halo(kit, [1.3, T + 4.9, 9.3], 4.5, '#ff9a30', 0.55); fl.castShadow = false; group.add(fl); anim.push((t) => fl.scale.set(1.9, 1.9 * (1 + 0.12 * sin(t * 11) + 0.08 * sin(t * 17)), 1.9));
  // 金貨と鍵
  const coin = new THREE.CylinderGeometry(0.62, 0.62, 0.15, 44), cm = phys({ map: pic('coin'), bumpMap: pic('coin'), bumpScale: 3, metalness: 0.95, roughness: 0.24, emissive: lin('#6a3c08'), emissiveIntensity: 0.4 }), heap = []; for (let i = 0; i < 9; i++) heap.push({ p: [1.2 + 0.06 * sin(i * 3), T + 0.08 + i * 0.155, 6.1 + 0.06 * cos(i * 5)], r: [0, i * 1.3, 0] }); for (const [x, y, z, a] of [[2.35, 0.08, 6.8, 0], [2.2, 0.34, 5.5, 0.9], [2.45, 0.08, 7.9, 0], [1, 0.08, 7.5, 0], [2.6, 0.08, 4.2, 0], [4.2, 0.08, 1.2, 0], [5, 0.08, 1.45, 0]]) heap.push({ p: [x, T + y, z], r: [0, x * 5, a] }); group.add(many(coin, cm, heap));
  bag.add(gold, new THREE.TorusGeometry(0.46, 0.13, 8, 24), [7.3, T + 0.14, 1.3], [PI / 2, 0, 0]); bag.add(gold, G.rod, [8.75, T + 0.14, 1.3], [0, 0, PI / 2], [0.12, 2.1, 0.12]); for (const [x, l] of [[9.35, 0.5], [9.7, 0.62]]) bag.add(gold, G.box, [x, T + 0.14, 1.3 - l / 2], [0, 0, 0], [0.2, 0.16, l]);
  // 棚・びん・鍋
  // かまど
  const brick = SELF.brick(); bag.add(brick, uvBy(new THREE.BoxGeometry(5.98, 5.2, 4.98), 1.6), [21, T - 2.62, 6.5], [0, 0, 0], 1, '#ffffff'); const arch = new THREE.Shape(); arch.moveTo(-1.2, 0); arch.lineTo(-1.2, 0.7); arch.absarc(0, 0.7, 1.2, PI, 0, true); arch.lineTo(1.2, 0); bag.add(plain, new THREE.ShapeGeometry(arch, 20), [21, T - 3, 9.02], [0, 0, 0], 1, '#140a08'); for (let i = 0; i < 16; i++) bag.add(i % 3 ? ember : flame, G.bead, [20 + i * 0.133, T - 2.85 + 0.12 * sin(i * 3), 9.03], [0, 0, 0], [0.13, 0.12 + 0.08 * (i % 4), 0.06]);
  bag.add(copper, new THREE.TorusGeometry(1.34, 0.045, 6, 48), [21, T - 2.3, 9.05], [0, 0, 0], 1);
  // 食器棚の扉と、めんどり
  bag.add(wood, uvBy(new THREE.BoxGeometry(2.7, 9, 3), 0.8), [17.6, 13.88, 2.5], [0, 0, 0], 1, '#b07a4a'); for (let i = 0; i < 3; i++) for (const y of [15.6, 17.35]) { bag.add(wood, G.box, [17.6 + i * 1.95, y, 4.04], [0, 0, 0], [1.7, 1.5, 0.1], '#c98f58'); bag.add(wood, G.box, [17.6 + i * 1.95, y, 4.08], [0, 0, 0], [1.3, 1.1, 0.08], '#a86e40'); bag.add(brass, G.bead, [17.6 + i * 1.95, y, 4.2], [0, 0, 0], 0.13); }
  const hx = 17.5, hy = 18.38, hz = 2.4, white = (x, y, z) => mixHex('#e6d2bc', '#fffaf2', 0.5 + 0.5 * sin(x * 9 + y * 13) * cos(z * 9));
  bag.add(phys({ map: tex('straw'), roughness: 0.9, vertexColors: true }), new THREE.TorusGeometry(0.86, 0.26, 8, 24), [hx, hy + 0.2, hz], [PI / 2, 0, 0], [1, 1, 1.2], '#e8c272'); bag.add(plain, G.ball, [hx, hy + 0.82, hz], [0, -0.7, 0.12], [0.98, 0.72, 0.74], white); bag.add(plain, G.ball, [hx + 0.55, hy + 1.4, hz + 0.5], [0, -0.7, 0.5], [0.4, 0.62, 0.38], white); bag.add(plain, G.ball, [hx + 0.7, hy + 1.92, hz + 0.62], [0, 0, 0], 0.31, '#fffaf2');
  bag.add(plain, G.cone, [hx + 0.95, hy + 1.88, hz + 0.86], [0.6, 0.8, -1.2], [0.11, 0.3, 0.11], '#f2a63a'); for (let i = 0; i < 3; i++) bag.add(plain, G.bead, [hx + 0.62 + (i - 1) * 0.12, hy + 2.24 - abs(i - 1) * 0.05, hz + 0.56 + (i - 1) * 0.1], [0, 0, 0], [0.1, 0.17, 0.1], '#d8342e'); for (const s of [-1, 1]) bag.add(plain, G.bead, [hx + 0.8 - s * 0.16, hy + 1.98, hz + 0.74 + s * 0.16], [0, 0, 0], 0.045, '#20140e'); for (let i = 0; i < 5; i++) bag.add(plain, G.ball, [hx - 0.86, hy + 1.24 + i * 0.05, hz - 0.62 + (i - 2) * 0.1], [0, -0.7 + (i - 2) * 0.2, 2.2], [0.56, 0.12, 0.17], i % 2 ? '#f6e6d2' : '#e0c4a6'); bag.add(plain, G.ball, [hx + 0.2, hy + 0.9, hz + 0.66], [0, -0.6, 0.2], [0.6, 0.42, 0.14], '#efdcc4'); bag.add(gold, egg, [hx + 0.98, hy + 0.3, hz - 0.5], [0, 0, 0.3], 0.34);
  // 壁に掛かった大さじと大フォーク
  const silver = phys({ color: '#e8eef6', metalness: 0.9, roughness: 0.22, vertexColors: true });
  bag.add(silver, G.ball, [15, 18.7, -1.15], [0, 0, 0], [0.95, 1.3, 0.35], '#ffffff'); bag.add(silver, G.rod, [15, 16.3, -1.15], [0, 0, 0], [0.24, 3.2, 0.24], '#e8eef6'); bag.add(silver, G.ball, [15, 14.9, -1.15], [0, 0, 0], [0.4, 0.6, 0.25], '#ffffff');
  bag.add(silver, G.box, [17.3, 17.9, -1.15], [0, 0, 0], [1.6, 0.6, 0.28], '#ffffff'); for (let i = 0; i < 4; i++) bag.add(silver, G.rod, [16.63 + i * 0.45, 19, -1.15], [0, 0, 0], [0.13, 1.8, 0.13], '#e8eef6'); bag.add(silver, G.rod, [17.3, 16.3, -1.15], [0, 0, 0], [0.24, 3.2, 0.24], '#e8eef6'); bag.add(silver, G.ball, [17.3, 14.9, -1.15], [0, 0, 0], [0.4, 0.6, 0.25], '#ffffff');
  giant(kit, T);
  // 寝台の奥の大きな金の卵
  bag.add(plain, G.ball, [20.6, 18.3, -0.15], [0, 0, 0], [1.3, 0.55, 1.1], '#b0303a'); bag.add(wood, G.box, [20.6, 17, -0.2], [0, 0, 0], [2.2, 2.2, 1.9], '#8a5a36'); bag.add(gold, egg, [20.6, 20.1, -0.15], [0, 0, 0], 1.45);
  halo(kit, [20.6, 20.2, 0.9], 7, '#ffb428', 1.2); sparkle(kit, [20.6, 18.8, 0.5], [3.6, 3.2], 26, 0.9); sparkle(kit, [25, 18.6, 1.6], [4.6, 3.6], 30, 0.7);
  // 竪琴の枠
  const neck = curve([[22.7, 18.3, 1.2], [22.8, 20.4, 1.1], [23.8, 22, 1.05], [25.2, 21.3, 1.05], [26.4, 21.7, 1.05], [27.2, 20.9, 1.1]]); bag.add(gold, tube(neck, 0.17, 36, 8)); bag.add(gold, G.rod, [27.2, 19.5, 1.15], [0, 0, 0], [0.16, 2.9, 0.16]); bag.add(gold, G.ball, [27.2, 21.1, 1.1], [0, 0, 0], 0.27); bag.add(gold, G.box, [25, 18.22, 2.5], [0, 0, 0], [4.7, 0.2, 2.5]); bag.add(wood, G.box, [25, 17.5, 1.6], [0, 0, 0], [0.4, 1.6, 0.4], '#8a5a36');
  bag.into(group);
  const strings = [], sm = new THREE.MeshBasicMaterial({ color: '#fff' }); for (let i = 0; i < 15; i++) { const x = 23 + i * 0.28, p = neck.getPoint(clamp((x - 22.6) / 4.7 * 0.72 + 0.25)); strings.push({ p: [x, (18.3 + p.y) / 2, 1.12], s: [0.022, p.y - 18.3, 0.022], c: '#ffe9a8' }); }
  const sg = many(G.rod, sm, strings); sg.castShadow = false; group.add(sg); const lit = strings.map(() => 0); anim.push((t, w) => { const b = w.ball, on = b.y > 18 && b.x > 22.6 && b.x < 28; strings.forEach((s, i) => { if (on && abs(b.x - s.p[0]) < 0.16) lit[i] = 1; lit[i] *= 0.97; sg.setColorAt(i, C.set('#e8c060').multiplyScalar(0.8 + lit[i] * 7)); }); sg.instanceColor.needsUpdate = true; });
  // 窓から差す光の帯
  const ray = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { k: { value: 0 }, t: U.t }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k,t; void main(){ float a=smoothstep(0.,.08,u.x)*smoothstep(1.,.25,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.8,u.y); gl_FragColor=vec4(vec3(1.,.72,.42)*a*k*(.8+.2*sin(t*.6+u.y*9.)),1.); }' });
  const rg = []; for (const z of [2.9, 4, 5.2, 6.3, 7.4, 8.6]) { const g = new THREE.BufferGeometry(), y0 = 16.5, y1 = 21.6, k = 0.3; g.setAttribute('position', new THREE.Float32BufferAttribute([0, y0, z, 0, y1, z, 26 * k, y0 - 24 * k, z - 14 * k, 26 * k, y1 - 24 * k, z - 14 * k], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); rg.push(g); }
  const rays = fx(new THREE.Mesh(mergeGeometries(rg), ray)); group.add(rays); anim.push((t, w) => { ray.uniforms.k.value = 0.11 * S(14, 14.6, w.ball.y) * (w.ball.x < 25 ? 1 : 0); rays.visible = ray.uniforms.k.value > 0.001; });
}

/* ---------- 巣 ---------- */
function nest(kit) {
  const { group, r, anim } = kit, straw = phys({ map: tex('straw'), roughness: 0.85, vertexColors: true }), gold = phys({ color: '#ffe07a', metalness: 1, roughness: 0.2, emissive: lin('#c89018'), emissiveIntensity: 0.55 }), [x, z] = [28.6, 59], twigs = [], arc = []; for (let i = 0; i <= 14; i++) { const a = (i / 14 - 0.5) * 1.15; arc.push([cos(a) * 3.3, 0.16 * sin(i * 0.8), sin(a) * 3.3]); }
  const g = tube(curve(arc), 0.085, 12, 4, (t) => 0.4 + 1.3 * sin(PI * t)); for (let i = 0; i < 150; i++) { const a = r() * TAU, d = abs(((a - 4.712 + PI + TAU) % TAU) - PI), h = min(1, S(0.45, 1.1, d)); if (d < 0.62) continue; twigs.push({ p: [x, 0.7 + r() * 1.75 * h, z], r: [(r() - 0.5) * 0.24, -a, (r() - 0.5) * 0.24], s: [1 + r() * 0.13, 1, 1 + r() * 0.13], c: ['#f0cf86', '#c99548', '#a87434', '#e0b566'][i % 4] }); }
  group.add(many(g, phys({ roughness: 0.8 }), twigs)); const bag = new Bag();
  bag.add(phys({ map: tex('wood'), roughness: 0.85, vertexColors: true }), lathe([[3.4, -3], [2.7, -1.9], [2.5, -0.6], [3, 0.4]], 30), [x, 1.1, z], [0, 0, 0], 1, '#8a6240'); bag.add(straw, lathe([[2.6, 0.2], [3.3, 0.7], [3.5, 1.4], [3.1, 1.7]], 48), [x, 0.2, z], [0, 0, 0], 1, '#c99a50');
  for (const [px, py, pz, s, a] of [[25.75, 2.55, 58.3, 0.86, 0.3], [26, 2.4, 60.3, 0.74, -0.35], [25, 2.05, 59.5, 0.7, 0.1]]) bag.add(gold, egg, [px, py, pz], [0.15, 0, a], s); bag.into(group);
  { const glow = halo(kit, [25.6, 3.4, 59.4], 6, '#ffb428', 0.9); kit.anim.push((t, w) => { glow.visible = w.ball.x > 25; }); } // 出発の画面では手前を白く飛ばさない
  sparkle(kit, [25.7, 1.8, 59.4], [3, 2.6], 30, 0.9); sparkle(kit, [x, 1.3, z], [5, 2.4], 24, 0.7);
}

/* ---------- 台 ---------- */
function gates(g, m, mat, anim) {
  const k = {}; for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
    const o = new THREE.Group(), w = (x ? m.hd : m.hw) * 2, b = new Bag(); b.add(mat, tube(curve([[-w / 2, m.wall, 0], [-w / 4, m.wall + 0.07, 0.03], [0, m.wall, 0], [w / 4, m.wall + 0.07, -0.03], [w / 2, m.wall, 0]]), 0.05, 24, 8), [0, 0, 0], [0, x ? PI / 2 : 0, 0], 1, '#cdea8a'); for (let i = 0; i < 5; i++) { const u = (i / 4 - 0.5) * (w - 0.1); b.add(mat, G.rod, [x ? 0 : u, m.wall / 2, x ? u : 0], [0, 0, 0], [0.032, m.wall, 0.032], '#8fc64a'); b.add(mat, G.bead, [x ? 0 : u, m.wall + 0.07, x ? u : 0], [0, 0, 0], 0.075, '#fff2a8'); }
    b.into(o); o.position.set(x * (m.hw - 0.05), 0, z * (m.hd - 0.05)); g.add(o); k[s] = 1; anim.push(() => { k[s] += ((m.open.includes(s) ? 0.02 : 1) - k[s]) * 0.25; o.scale.y = k[s]; });
  }
}
function lift(m, kit) {
  const { anim } = kit, g = new THREE.Group(), o = new THREE.Group(), bag = new Bag(), plain = phys({ roughness: 0.42, clearcoat: 0.5, vertexColors: true, emissive: lin('#6fb03a'), emissiveIntensity: 0.18, side: THREE.DoubleSide }), stem = phys({ color: '#7fbc48', roughness: 0.5, clearcoat: 0.4, emissive: lin('#4f9a30'), emissiveIntensity: 0.25 }), LV = leaves();
  const top = new THREE.PlaneGeometry(m.hw * 2, m.hd * 2); top.rotateX(-PI / 2); bag.add(LV, top, [0, 0.004, 0], [0, 0, 0], 1, '#ffffff'); bag.add(plain, G.box, [0, -m.th - 0.004, 0], [0, 0, 0], [m.hw * 2, m.th * 2, m.hd * 2], '#5a9a3c');
  if (m.skin === 'sprout') {
    for (let k = 0; k < 4; k++) bag.add(LV, leafShape, [cos(k * PI / 2 + 0.78) * m.hw * 0.7, -0.3, sin(k * PI / 2 + 0.78) * m.hd * 0.7], [0, -k * PI / 2 - 0.78, 0.35], [1.9, 1.6, 2.2]);
    const st = liveTube(stem, 26, 10); o.add(st); let last = -1; anim.push(() => { if (last === m.s) return; last = m.s; const ty = m.py - 0.35, h = ty + 1.6; st.set((u, p) => p.set(m.px + 0.3 * sin(u * 5) * (1 - u) * min(1, h), lerp(-1.75, ty, u), lerp(54, m.pz, S(0.1, 1, u))), (u) => 0.34 - 0.12 * u + 0.03 * sin(u * 30)); });
  } else {
    const pod = new THREE.SphereGeometry(1, 28, 9, 0, TAU, PI / 2, PI / 2); bag.add(plain, pod, [0, 0.02, 0], [0, 0, 0], [m.hw * 1.28, 0.95, m.hd * 1.75], (x, y, z) => mixHex('#3f8a34', '#b6e068', 0.5 + 0.5 * sin(z * 4))); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) bag.add(plain, G.ball, [s * (m.hw + 0.16), 0.05 - 0.04 * i * i, i * 0.42], [0, 0, 0], 0.25 - 0.015 * i * i, '#d6f08a');
    for (const s of [-1, 1]) bag.add(LV, leafShape, [0, 0.05, s * m.hd * 1.5], [0, -s * PI / 2, 0.5], 0.9);
    const A = [24.4, 6.7, 39.3], B = [21.6, 13.2, 30.6]; o.add(shade(new THREE.Mesh(tube(curve([[24.8, -1.8, 42], [24.6, 3, 41], [A[0], A[1] - 1.1, A[2]], [23, 9 - 0.9, 35], [B[0], B[1] - 1.1, B[2]], [21.2, 12, 28.6], [20.8, 12.1, 26.8]]), 0.24, 90, 10), stem)));
  }
  bag.into(g); gates(g, m, plain, anim); anim.push(() => g.position.set(m.px, m.py, m.pz)); o.add(g); return o;
}
function spoon(m, kit) {
  const o = new THREE.Group(), g = new THREE.Group(), bag = new Bag(), face = phys({ map: pic('ruler'), roughness: 0.38, clearcoat: 0.7, vertexColors: true }), cap = phys({ color: '#e2ad45', metalness: 0.45, roughness: 0.28, clearcoat: 1, vertexColors: true }), wood = phys({ map: tex('wood'), roughness: 0.5, vertexColors: true });
  const top = new THREE.PlaneGeometry(m.len * 2, m.hw * 2); top.rotateX(-PI / 2); bag.add(face, top, [0, 0.004, 0]); bag.add(wood, G.box, [0, -0.085, 0], [0, 0, 0], [m.len * 2, 0.165, m.hw * 2], '#c98f45'); for (const s of [-1, 1]) bag.add(cap, G.box, [s * (m.len - 0.08), -0.078, 0], [0, 0, 0], [0.18, 0.18, m.hw * 2 + 0.03]); bag.into(g); g.position.set(m.x, m.y, m.z); o.add(g);
  const pin = new Bag(); pin.add(wood, G.rod, [m.x, m.y - 0.62, m.z], [PI / 2, 0, 0], [0.42, 3.2, 0.42], '#e0b070'); for (const s of [-1, 1]) { pin.add(wood, G.rod, [m.x, m.y - 0.62, m.z + s * 1.95], [PI / 2, 0, 0], [0.14, 0.8, 0.14], '#a8683a'); pin.add(wood, G.ball, [m.x, m.y - 0.62, m.z + s * 2.35], [0, 0, 0], 0.2, '#a8683a'); } pin.into(o);
  kit.anim.push(() => { g.rotation.z = m.a; }); return o;
}
function steam(f, kit) {
  const { anim, brass, copper, r } = kit, o = new THREE.Group(), [x, y, z] = [22, 14.6, 5.5], bag = new Bag(); bag.add(copper, new THREE.TorusGeometry(1.42, 0.09, 8, 48), [x, y + 0.04, z], [PI / 2, 0, 0]); for (const q of [0.5, 0.96]) bag.add(brass, new THREE.TorusGeometry(q, 0.035, 5, 40), [x, y + 0.02, z], [PI / 2, 0, 0]); bag.into(o);
  const hot = glow('#ff9a4a', 1.6), dots = []; for (const [q, n] of [[0.26, 5], [0.73, 11], [1.18, 17]]) for (let i = 0; i < n; i++) dots.push({ p: [x + cos(i / n * TAU) * q, y + 0.014, z + sin(i / n * TAU) * q], s: [0.09, 0.012, 0.09] }); const h = many(G.rod, hot, dots); h.castShadow = false; o.add(h);
  const N = 70, p = new Float32Array(N * 3), g = new THREE.BufferGeometry(), sd = Array.from({ length: N }, () => [r(), r() * TAU, r()]); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pt = fx(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, map: pic('blob'), color: '#ffe9d4', opacity: 0.17, transparent: true, depthWrite: false, fog: false }))); pt.frustumCulled = false; o.add(pt);
  anim.push((t) => { sd.forEach(([a, b, c], i) => { const u = (a + t * (0.22 + 0.1 * c)) % 1, q = (0.3 + c * 0.9) * (0.7 + 0.7 * u); p.set([x + cos(b + u * 3) * q, y + 0.2 + u * 5.2, z + sin(b + u * 3) * q], i * 3); }); g.attributes.position.needsUpdate = true; hot.emissiveIntensity = 1.6 + 0.5 * sin(t * 3); }); return o;
}

/* ---------- 光の移り変わり ---------- */
const STOP = [0, 0.5, 1, 1.5, 2]; // 朝もや / 朝焼け / 雲の上の青空 / 午後の日 / 夕金
const KEY = {
  hi: ['#5874b0', '#5270c4', '#1c58cc', '#2a5cc0', '#5a62b0'], mid: ['#bca8c8', '#cc94c0', '#5aa4f0', '#8cb0e8', '#f0a878'], low: ['#ffd9bc', '#ffc29c', '#cbe6ff', '#ffe2b0', '#ffcc6a'], puff: ['#f6f0f4', '#ffd0b8', '#ffffff', '#fff2d8', '#ffdc9a'],
  sun: ['#f2eeff', '#ffae6c', '#ffefcc', '#ffd898', '#ffbc62'], haze: ['#c8d4ec', '#e4aab2', '#a4caf6', '#d0d4e4', '#f0c490'], water: ['#c8a8c0', '#ffb09a', '#8cc8f8', '#c8d0d8', '#ffc068'], lit: ['#ffe2d4', '#ffd8bc', '#f6f0ea', '#fbeacc', '#ffe0a8'],
  dim: ['#aaa2c8', '#b890bc', '#7894d8', '#98a0cc', '#c8949c'], deep: ['#747cae', '#66609e', '#27509e', '#3c5498', '#5e4e8c'], rim: ['#ffd0a0', '#ffb468', '#ffcc80', '#ffc468', '#ffaa40'], fill: ['#a8ccff', '#ffc0b0', '#bcd8ff', '#d0dcf8', '#ffd0b0'], low2: ['#66705a', '#8a5a78', '#6a86b8', '#8a9478', '#948050'],
}, NUM = { sunI: [2.7, 3.3, 3, 3.3, 3.5], env: [0.42, 0.46, 0.5, 0.5, 0.46], bloom: [0.3, 0.32, 0.12, 0.15, 0.2], fillI: [0.62, 0.5, 0.42, 0.44, 0.45], star: [0.14, 0.04, 0, 0, 0] };
const at3 = (v, d) => { let i = 0; while (i < STOP.length - 2 && d > STOP[i + 1]) i++; return [v[i], v[i + 1], clamp((d - STOP[i]) / (STOP[i + 1] - STOP[i]))]; }, tint = (out, v, d) => { const [a, b, t] = at3(v, d); return out.set(a).lerp(D.set(b), t); }, num = (v, d) => { const [a, b, t] = at3(v, d); return lerp(a, b, t); };
let sky, root, eye = null, dayNow = 0;
const seen = { x: 0, y: 0, z: 0 }; // 前に描いたときの玉の場所
const wow = { k: 0, done: false };
function dayOf(w) {
  const b = w.ball, y = b.y; if (w.checkIndex >= 7 && b.x > 24.7) return 2 - 0.5 * S(9, 18, y); if (y > 13.4 && b.x + b.z < 32) return 1 + 0.5 * S(13.6, 19, y);
  return w.checkIndex >= 7 ? 2 : 0.32 * S(0.5, 5.4, y) + 0.68 * S(6.6, 12.8, y);
}

let ground, deep = -1;
const uFar = { value: 0 };
const SELF = {
  ground: LAND, dust: [0.05, 0.26, '#fff0c0'], skirt: (w) => ({ cloth: 1.15, table: 0.3, bed: 0.3 })[w.cell.mat] ?? (w.a[1] < 1 ? Infinity : 0.7), thick: 0.16,
  floor: { main: ['#d6cfbd', '#a9a893'], cloth: ['#f7ead8', '#d2564a'], table: ['#e0a866', '#c98a4a'], bed: ['#e6bd84', '#cf9c60'] }, rail: { color: '#b98a56', roughness: 0.55 },
  brick() { return (this.bm ||= phys({ map: pic('stone'), bumpMap: pic('stone'), bumpScale: 2, color: '#d08464', roughness: 0.9, vertexColors: true })); },
  mat(n) {
    const o = { vertexColors: true }; switch (n) {
      case 'soil': case 'seedbed': case 'lawn': return phys({ ...o, map: tex('pebble'), bumpMap: tex('pebble'), bumpScale: 1.4, roughness: 0.92 });
      case 'cloud': return phys({ ...o, map: pic('fleece'), roughness: 0.8, sheen: 1, sheenColor: lin('#ffe8c0'), emissive: lin('#ffd9a0'), emissiveIntensity: 0.05, sheenRoughness: 0.5 });
      case 'rainbow': return phys({ ...o, roughness: 0.14, clearcoat: 1, emissive: lin('#ffffff'), emissiveIntensity: 0.06, iridescence: 0.6 });
      case 'vine': return phys({ ...o, map: tex('wood'), roughness: 0.5, clearcoat: 0.3 });
      case 'cloth': return phys({ ...o, map: tex('linen'), bumpMap: tex('linen'), bumpScale: 1, roughness: 0.85 });
      case 'plate': return phys({ ...o, roughness: 0.1, clearcoat: 1 });
      case 'harp': return phys({ ...o, roughness: 0.2, metalness: 0.55, clearcoat: 1 });
      case 'slide': case 'chute': return phys({ ...o, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15 });
      case 'nest': return phys({ ...o, map: tex('straw'), bumpMap: tex('straw'), bumpScale: 2, roughness: 0.85 });
      case 'table': case 'bed': case 'ladle': return phys({ ...o, map: tex('wood'), roughness: 0.42, clearcoat: 0.4 });
      default: return phys({ ...o, map: tex('cobble'), bumpMap: tex('cobble'), bumpScale: 1.5, roughness: 0.8 });
    }
  },
  side(n) {
    const o = { side: THREE.DoubleSide, roughness: 0.8 }, c = { soil: '#4a3022', seedbed: '#4a3022', lawn: '#4a3022', leaf: '#4f8f3a', twist: '#4f8f3a', vine: '#4a8038', cloud: '#e8b860', rainbow: '#fff4f0', plate: '#e9edf4', ladle: '#8a5a34', harp: '#c8902c', chute: '#3f8a34', slide: '#3f8a34', nest: '#b98a44' }[n];
    if (n === 'cloth') return phys({ ...o, map: tex('linen'), color: '#e6a090' }); if (n === 'table' || n === 'bed') return phys({ ...o, map: tex('wood'), color: '#b0784a' });
    return c ? phys({ ...o, color: c }) : phys({ ...o, map: pic('stone'), color: '#b8ab98' });
  },
  paint(s, u, v, [x, y, z]) {
    const k = s.skin || s.mat, line = (q, w) => abs(q - Math.round(q)) < w;
    switch (k) {
      case 'soil': return mixHex(mixHex('#6d4530', '#c08a5a', clamp(0.55 + (y + 0.19) * 1.9)), '#3c2418', line(z * 1.6, 0.1) ? 0.5 : line(x, 0.05) ? 0.28 : 0);
      case 'seedbed': return mixHex(mixHex('#5a3826', '#b98456', v), '#38211a', line(v * 7 + u * 3, 0.13) ? 0.5 : 0);
      case 'cloud': { const e = s.round ? v : abs(v - 0.5) * 2; return e > 0.9 ? '#ffbe4a' : mixHex('#ffffff', '#fff0d0', S(0.3, 0.9, e)); }
      case 'rainbow': { const c = ['#ff6f7d', '#ff9f5e', '#ffd95e', '#7fdc82', '#5fc6ea', '#6f8cf0', '#b487ee']; return mixHex(c[min(6, floor(v * 7))], '#ffffff', line(u * 16, 0.05) ? 0.7 : 0.12); }
      case 'plate': { const a = u * TAU; if (v > 0.965) return '#2c52a6'; if (v > 0.84 && v < 0.88) return '#2c52a6'; if (v > 0.6 && v < 0.63) return '#3e68b8'; if (v > 0.63 && v < 0.84) return sin(a * 12) * sin((v - 0.63) * 30) > 0.45 ? '#4a76c4' : '#f8f6f0'; if (v < 0.42 && v < 0.2 + 0.2 * abs(cos(a * 3))) return v < 0.09 ? '#e9b43c' : '#5c86cc'; return line(v * 8, 0.05) ? '#d9deea' : '#fbf9f4'; }
      case 'ladle': return mixHex('#e6b173', '#8a5630', line(u * 9, 0.05) ? 0.6 : abs(v - 0.5) > 0.42 ? 0.35 : 0.1);
      case 'harp': return line(v * 7 + 0.5, 0.12) ? '#fff0b8' : line(u * 9, 0.05) ? '#a86a24' : '#d99a3c';
      case 'slide': case 'chute': return abs(v - 0.5) > 0.41 ? '#4f9a3c' : line(u * 34, 0.09) ? '#6fae48' : floor(u * 34) % 2 ? '#d3ee94' : '#bfe37c';
      case 'nest': return mixHex('#f2d089', '#a8763a', line(v * 6 + u * 4, 0.16) ? 0.6 : 0.5 * v);
      case 'vine': return mixHex(mixHex('#7fb84a', '#d2ec92', 1 - abs(v - 0.5) * 2), '#4a7a34', line(u * 9, 0.07) ? 0.6 : 0);
      default: return '#ffffff';
    }
  },
  // 葉は 1 枚の絵を敷き、縁に波打つひれを付ける
  sheet(s, kit) {
    // 大きな床は刻みを粗くする。影は裏の面だけで落ちる
    if (['slide', 'soil', 'seedbed', 'nest'].includes(s.skin || s.mat)) { const k = s.skin || s.mat, q = Object.create(s, { nu: { value: Math.round(s.nu * 2 / 3) }, nv: { value: Math.round(s.nv * 2 / 3) } }), o = sheetMesh(q, kit.matOf(k), SELF.side(k), kit.anim, SELF.thick, (u, v, p) => SELF.paint(s, u, v, p)); o.children[0].castShadow = false; return o; }
    if (s.mat === 'cloud') { const o = sheetMesh(s, kit.matOf('cloud'), SELF.side('cloud'), kit.anim, SELF.thick, (u, v, p) => SELF.paint(s, u, v, p)); o.children[0].receiveShadow = false; return o; }
    if (s.mat !== 'leaf') return null;
    const o = sheetMesh(s, leaves(), SELF.side('leaf'), kit.anim, 0.07), g = o.children[0].geometry, k = s.V ? 1 : 2, nu = s.nu * k, nv = s.nv * k, W = nu + 1, P = g.attributes.position, uv = g.attributes.uv; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.setXY(j * W + i, i / nu, 0.06 + 0.88 * j / nv);
    const q = new Float32Array(W * 4 * 3), Q = new Float32Array(W * 4 * 2), I = [], f = new THREE.BufferGeometry(); for (let i = 0; i <= nu; i++) for (let e = 0; e < 4; e++) Q.set([i / nu, [0.06, 0, 0.94, 1][e]], (i * 4 + e) * 2); for (let i = 0; i < nu; i++) for (const e of [0, 2]) { const a = i * 4 + e; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    f.setAttribute('position', new THREE.BufferAttribute(q, 3)); f.setAttribute('uv', new THREE.BufferAttribute(Q, 2)); f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(W * 12).fill(0.86), 3)); f.setIndex(I); const fin = shade(new THREE.Mesh(f, leaves())); fin.frustumCulled = false; o.add(fin); let last = 1e9;
    const lay = () => { let sum = 0; for (let i = 0; i <= nu; i++) for (const [e, j, d] of [[0, 0, 1], [2, nv, -1]]) { const a = j * W + i, b = (j + d * k) * W + i, x = P.getX(a), y = P.getY(a), z = P.getZ(a), ux = x - P.getX(b), uz = z - P.getZ(b), l = hypot(ux, uz) || 1, t = i / nu, w = (0.34 + 0.13 * sin(t * 46) + 0.08 * sin(t * 19 + e)) * S(0, 0.12, t) * S(1, 0.88, t); sum += y; q.set([x, y, z, x + ux / l * w, y - 0.1 - w * 0.75, z + uz / l * w], (i * 4 + e) * 3); } if (abs(sum - last) < 1e-4) return; last = sum; f.attributes.position.needsUpdate = true; f.computeVertexNormals(); };
    lay(); if (s.V) kit.anim.push(lay); return o;
  },
  mover: (m, kit) => (m.type === 'tray' ? lift(m, kit) : m.type === 'seesaw' ? spoon(m, kit) : null), float: steam,
  goal(Q, { anim }) {
    const o = new THREE.Group(), x = Q.x + Q.w / 2, z = Q.z + Q.d / 2, m = glow('#ffc83c', 4), ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 12, 80), m); ring.rotation.x = PI / 2; const u = { t: U.t }, beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 4.6, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float a=pow(max(0.,1.-u.y),2.2)*(.6+.4*sin(u.x*40.+t*1.5)*sin(u.x*17.-t)); gl_FragColor=vec4(vec3(1.,.74,.24)*a*.42,1.); }' }))); beam.position.set(x, Q.h + 2.3, z); o.add(ring, beam); anim.push((t) => ring.position.set(x, Q.h + 0.35 + 0.2 * sin(t * 2), z)); return o;
  },
  check(c, i, { anim }) {
    const m = new THREE.MeshStandardMaterial({ color: '#6fae48', emissive: lin('#9fe050'), emissiveIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide }), bud = glow('#fff0b0', 1), b = new Bag(), x = c.x + c.w / 2, z = c.z + c.d / 2, q = min(c.w, c.d) * 0.36; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; b.add(m, leafShape, [x + cos(a) * q, c.h + 0.03, z + sin(a) * q], [0, -a - 1.35, 0], [0.42, 0.06, 0.42]); } for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; b.add(bud, G.bead, [x + cos(a) * q * 1.32, c.h + 0.07, z + sin(a) * q * 1.32], [0, 0, 0], 0.085); }
    const o = b.into(new THREE.Group()); o.children.forEach((k) => { k.castShadow = false; }); anim.push((t, w) => { const on = w.checkIndex >= i; m.emissiveIntensity = on ? 1.5 : 0.35; bud.emissiveIntensity = on ? 7 : 1 + 0.6 * sin(t * 3 + i); }); return o;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0d1440'); q.addColorStop(0.6, '#3a3f86'); q.addColorStop(1, '#c58aa8'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) { root = kit.group; dayNow = 0; sky = skyPlane(); kit.fixed.add(sky); 
    // 玉のいる高さから見えない場所は描かない。始めの数こまは全部描いて、色の準備を済ませる
    const zone = (f, on, far, at = kit.group) => { const g = new THREE.Group(); let n = 0; at.add(g); f({ ...kit, group: g }); kit.anim.push((t, w) => { g.visible = n++ < 3 || on(w.ball); g.userData.fx = !!far && far(w.ball); }); };
    ground = new THREE.Group(); kit.group.add(ground); deep = -1; land({ ...kit, group: ground }); zone(garden, (b) => b.y < 10.5, null, ground); stalk(kit); clouds(kit); zone(kitchen, (b) => b.y > 9.5 || b.z < 32, (b) => b.z > 23.5); zone(nest, (b) => b.y < 11);
  },
  mood(t, w, e) {
    eye = e.camera; const b = w.ball, jump = hypot(b.x - seen.x, b.y - seen.y, b.z - seen.z) > 2, d = (dayNow = jump ? dayOf(w) : dayNow + clamp(dayOf(w) - dayNow, -1, 1) * (1 - exp(-min(e.dt || 0.016, 0.1) * 2.6))); seen.x = b.x; seen.y = b.y; seen.z = b.z;
    // 登るほど下の村を視線上の地面の点へ縮める。遠くの地面として小さく見え、視差もつく
    const far = S(2.2, 11.5, b.y); deep = jump || deep < 0 ? far : deep + (far - deep) * (1 - exp(-min(e.dt || 0.016, 0.1) * 3)); const sc = 1 - 0.56 * deep, run = (b.y - LAND) / 0.98; uFar.value = deep; ground.scale.setScalar(sc); ground.position.set((b.x - run) * (1 - sc), LAND * (1 - sc), (b.z - run) * (1 - sc)); U.day.value = d; U.t.value = t; U.ball.value.set(b.x, b.y, b.z); U.land.value.x = 4.5 + max(0, (b.x + b.z) * 0.7071 - 45.5); /* 小屋の向こうまで平ら */ U.near.value = S(10.9, 12.4, b.y);
    tint(e.sun.color, KEY.sun, d); e.sun.intensity = num(NUM.sunI, d);
    const up = S(2.5, 9, b.y), dawn = 1 - up; e.sun.position.set(lerp(-30, -18, up), lerp(17, 44, up), lerp(19, 10, up)); e.sun.intensity += 1.1 * dawn; tint(e.fill.color, KEY.fill, d); tint(e.fill.groundColor, KEY.low2, d); e.fill.intensity = num(NUM.fillI, d) * (1 - 0.3 * dawn); tint(e.rim.color, KEY.puff, d);
    const inCloud = S(9.6, 11.6, b.y) * S(13.1, 11.9, b.y); tint(e.haze.color, KEY.haze, d); e.haze.near = lerp(7, 0, inCloud); e.haze.far = lerp(30, 19, inCloud); e.scene.environmentIntensity = num(NUM.env, d); e.bloom.strength = num(NUM.bloom, d);
    tint(U.water.value, KEY.water, d); tint(U.lit.value, KEY.lit, d); tint(U.dim.value, KEY.dim, d); tint(U.deep.value, KEY.deep, d); tint(U.rim.value, KEY.rim, d); if (!sky) return; for (const k of ['hi', 'mid', 'low', 'puff']) tint(sky.u[k].value, KEY[k], d); sky.u.star.value = num(NUM.star, d); sky.u.asp.value = e.camera.aspect;
    const above = S(10.6, 12.8, b.y); sky.u.sea.value = above; e.camera.fov = 30 + 4 * above * S(13, 19, b.z); sky.u.th.value = Math.tan(e.camera.fov * PI / 360); sky.u.cam.value.setFromMatrixPosition(e.camera.matrixWorld); sky.u.rot.value.setFromMatrix4(e.camera.matrixWorld);
    // 雲を抜けた瞬間は光があふれる
    if (b.y < 10) wow.done = false; else if (b.y > 11.7 && !wow.done && b.z > 20) { wow.done = true; wow.k = 1; } wow.k *= exp(-min(e.dt || 0.016, 0.1) * 1.1); e.bloom.strength += 0.16 * wow.k; e.sun.intensity += 0.6 * wow.k;
    const edge = (y0, k) => { let h = -9; for (let q = 5; q < k.x + 19.5; q += 1) { const p = V3(b.x - q * 0.7071, y0 - k.y * max(0, q - k.x) ** 2, b.z - q * 0.7071); root.localToWorld(p); p.project(e.camera); h = max(h, p.y); } return h; };
    sky.u.H.value = lerp(edge(LAND, U.land.value), edge(12.2, U.k.value), S(10, 12.4, b.y));
  },
};
export default SELF;
