// 面「白雪姫」の見た目。鏡の間・黒い森・小人の家・宝石の坑道・毒りんご・朝の山を、玉の居場所に合わせた光でつなぐ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k), blend = (a, b, k) => col(a).lerp(col(b), clamp(k));
const APPLE = [52.2, 13.3, 19.8, 3.7], COFFIN = [74.6, 9.1, 20.3], POND = 3.3;
const BED = (i) => [8.8 + 1.75 * i, 16.6 - 0.48 * i];
// 鏡の間の炎（燭台と壁の灯り）
const FLAMES = [[1.1, 32.6, 0.45], [2.7, 32.6, 0.45], [8.3, 32.6, 0.45], [9.9, 32.6, 0.45], [0.45, 32.6, 2], [0.45, 32.6, 4.5], [0.45, 32.6, 7], [7.5, 31.78, 6.5], [1.5, 31.78, 5.5], [8.5, 31.78, 2.5]];

// ---- 材質の共通部品 ----
const U = { uBall: { value: new V3(0, 99, 0) }, uBallL: { value: new V3() }, uAxis: { value: new V3(0, 1, 0) }, uCamL: { value: new V3() }, uLamp: { value: 0 }, uT: { value: 0 }, uMagic: { value: 0 }, uFire: { value: FLAMES.map((f) => new V3(...f)) }, uFog: { value: new THREE.Color() } };
const NOISE = `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.55+vn(p*2.1+3.)*.29+vn(p*4.3+9.)*.16; }`;
// 鏡の間を1本の光線で見た色。磨いた床と大鏡が、玉・炎・窓を映すのに使う
const HALL = `uniform vec3 uBallL,uAxis,uCamL,uFire[${FLAMES.length}]; uniform float uMagic;
vec3 hall(vec3 o, vec3 d){
  vec3 c=vec3(.006,.004,.009), P; float T=1e3,t;
  if(d.y<-.001){ t=(30.-o.y)/d.y; P=o+d*t; if(t>0.&&P.x>0.&&P.x<11.&&P.z>0.&&P.z<9.){ T=t; vec2 g=abs(fract(P.xz*.5)-.5); c=vec3(.02,.016,.024)*(1.+step(1.,mod(floor(P.x)+floor(P.z),2.)))+vec3(1.,.62,.2)*.45*smoothstep(.475,.49,max(g.x,g.y)); } }
  if(d.z<-.001){ t=-o.z/d.z; P=o+d*t; if(t>.05&&t<T&&P.x>-.2&&P.x<11.&&P.y>30.&&P.y<37.){ T=t; c=vec3(.018,.01,.014)+vec3(1.,.6,.2)*.35*smoothstep(.42,.47,abs(fract(P.x/1.83)-.5)); float e=length((P.xy-vec2(5.5,33.3))/vec2(1.75,2.4)); c=mix(c,vec3(.16,.2,.3),1.-smoothstep(.9,1.,e)); c+=vec3(1.,.66,.25)*.8*smoothstep(.1,.0,abs(e-1.)); c+=vec3(.3,.01,.03)*step(1.1,e)*step(e,1.55); } }
  if(d.x<-.001){ t=-o.x/d.x; P=o+d*t; if(t>.05&&t<T&&P.z>-.2&&P.z<9.&&P.y>30.&&P.y<37.){ T=t; float q=abs(fract(P.z/2.25)-.5); c=vec3(.018,.01,.014)+vec3(1.,.6,.2)*.3*smoothstep(.43,.47,q); float w=(1.-smoothstep(.26,.29,q+.12*max(0.,P.y-34.6)))*step(31.1,P.y)*step(P.y,36.2); c=mix(c,vec3(.2,.36,.8)*(.55+.45*smoothstep(31.,36.,P.y)),w); } }
  for(int i=0;i<${FLAMES.length};i++){ vec3 q=uFire[i]-o; float b=dot(q,d); if(b>.05&&b<T+.6){ float e=dot(q,q)-b*b; c+=vec3(1.,.55,.18)*(1.6*exp(-e*55.)+.22*exp(-e*4.)); } }
  vec3 q=uBallL-o; float b=dot(q,d), e=dot(q,q)-b*b;
  if(b>0.&&e<.09&&b<T){ vec3 n=normalize(o+d*(b-sqrt(.09-e))-uBallL); c=mix(vec3(.8,.02,.04),vec3(.95,.86,.76),step(abs(dot(n,uAxis)),.3))*(.3+.7*max(0.,dot(n,normalize(vec3(-.35,1.,.5))))); }
  return c;
}`;
// 玉の灯りで照る材質。tint は地の色、glow は光と法線に手を入れる GLSL
function lit(m, { decl = '', tint = '', glow = '', k = 1 } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vL;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvL = q.xyz; vW = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vL; uniform vec3 uBall; uniform float uLamp, uT;${NOISE}\n${decl}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ ${tint} }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec3 l = (viewMatrix * vec4(uBall + vec3(0., .75, 0.), 1.)).xyz + vViewPosition; float D = length(l); totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .72, .46) * uLamp * ${k.toFixed(2)} * (.35 + .65 * max(0., dot(normal, l / D))) * 3. / (1. + D * D * .2); ${glow} }`);
  };
  m.customProgramCacheKey = () => `sw|${k}|${decl.length}|${tint}|${glow}`;
  return m;
}
const FACET = 'vec3 V = normalize(vViewPosition); vec3 q = refract(-V, normal, .5); float s = vn(vL * 2.6 + (vec4(q, 0.) * viewMatrix).xyz * 2.4), f = 1. - abs(dot(normal, V)); totalEmissiveRadiance += diffuseColor.rgb * (.1 + .5 * f * f + 2.4 * pow(s, 4.));';
const GLOSS = 'vec3 V = normalize(vViewPosition), q = reflect(-V, normal); float w = smoothstep(-.66, -.6, q.x) * smoothstep(-.14, -.2, q.x) * smoothstep(.36, .42, q.y) * smoothstep(.86, .8, q.y) * smoothstep(.008, .02, abs(q.x + .4)) * smoothstep(.008, .02, abs(q.y - .61)); totalEmissiveRadiance += vec3(1., .96, .92) * w * .6;';
const paint = (o, h) => lit(phys({ vertexColors: true, ...o }), h);
const matte = () => paint({ roughness: 0.82 }), glossy = () => paint({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 }), golden = () => paint({ roughness: 0.24, metalness: 1 });
const crystal = () => paint({ roughness: 0.06, clearcoat: 1, flatShading: true }, { glow: FACET });
const ember = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

// ---- 形をまとめる道具 ----
const tidy = (g) => { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
const facet = (g) => { g = tidy(g); g.computeVertexNormals(); return g; };
const dye = (g, c) => {
  g = tidy(g); const p = g.attributes.position, m = g.attributes.normal, n = p.count, a = new Float32Array(n * 3), q = new THREE.Color();
  for (let i = 0; i < n; i++) { if (typeof c === 'function') q.set(c(p.getX(i), p.getY(i), p.getZ(i), m.getY(i))); else if (!i) q.set(c); a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; }
  g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g;
};
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler();
class Pile {
  constructor() { this.m = new Map(); }
  push(mat, g) { if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this; }
  add(mat, g, c, x = 0, y = 0, z = 0, r = 0, s = 1) {
    M4.compose(new V3(x, y, z), QT.setFromEuler(EU.set(...(Array.isArray(r) ? r : [0, r, 0]))), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
    return this.push(mat, dye(g, c).applyMatrix4(M4));
  }
  put(make, x, y, z, r = 0, s = 1) {
    const p = new Pile(); make(p); const k = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(Array.isArray(r) ? r : [0, r, 0]))), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
    for (const [m, l] of p.m) for (const g of l) this.push(m, g.applyMatrix4(k)); return this;
  }
  pour(to, cast = true) {
    for (const [mat, l] of this.m) { const m = new THREE.Mesh(mergeGeometries(l), mat), fx = !!mat.userData.fx; m.castShadow = cast && !fx && !mat.isMeshBasicMaterial; m.receiveShadow = !fx; m.userData.fx = fx; to.add(m); }
    return to;
  }
}
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cy = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), sp = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), tr = (R, r, a = 8, b = 28, k = TAU) => new THREE.TorusGeometry(R, r, a, b, k), ln = (p, n = 20) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), n);
// 先細りのねじれた枝・幹・根
const limb = (pts, r0, r1, n = 12, m = 7, knob = 0.16, twist = 2) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), f = c.computeFrenetFrames(n, false), P = c.getSpacedPoints(n), pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const a = j / m * TAU, R = mix(r0, r1, (i / n) ** 0.8) * (1 + knob * Math.sin(a * 3 + i * 0.5 * twist) + knob * 0.5 * Math.sin(i * 1.9 + a)), N = f.normals[i], B = f.binormals[i], x = Math.cos(a) * R, y = Math.sin(a) * R;
    pos.push(P[i].x + N.x * x + B.x * y, P[i].y + N.y * x + B.y * y, P[i].z + N.z * x + B.z * y); uv.push(j / m, i / n * 3);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const rock = (r, R, flat = 0.75) => { const g = new THREE.IcosahedronGeometry(R, 1), p = g.attributes.position, h = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(), s = h[k] ||= 0.72 + r() * 0.5; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * flat, p.getZ(i) * s); } return facet(g); };
const shard = (R, h) => mergeGeometries([facet(cy(R, R * 0.82, h * 0.72, 6).translate(0, h * 0.36, 0)), facet(cy(0, R, h * 0.28, 6).translate(0, h * 0.86, 0))]);
const snowy = (base, dark, at = 0.55) => (x, y, z, n) => (n > at ? blend('#e8eefc', '#b9c8ea', (1 - n) * 2) : blend(base, dark, 0.5 + 0.5 * Math.sin(x * 5 + z * 7 + y * 3)));
const BARK = snowy('#2b2936', '#15131c', 0.62), STONE = snowy('#3a3644', '#1c1a24', 0.5), CRAG = snowy('#4a4560', '#1f1c2b', 0.62);
// 岩にかぶる雪: 縁に厚みを持たせ、ところどころ垂らす
const cap = (R, r) => {
  const m = 15, S = [[0.74, -0.16], [0.95, -0.13], [1.04, 0.02], [0.94, 0.22], [0.68, 0.42], [0.34, 0.54]], P = [0, R * 0.58, 0], I = [], f = r() * 6, h = r() * 6;
  S.forEach(([d, y], j) => { for (let i = 0; i < m; i++) { const a = i / m * TAU, k = 1 + 0.1 * Math.sin(a * 2 + f) + 0.06 * Math.sin(a * 5 + h); P.push(Math.sin(a) * d * k * R, (y - 0.2 * d * d * (0.5 + 0.5 * Math.sin(a * 3 + h))) * R, Math.cos(a) * d * k * R); const o = 1 + j * m, e = (i + 1) % m; if (j < S.length - 1) I.push(o + i, o + e, o + m + e, o + i, o + m + e, o + m + i); else I.push(o + i, o + e, 0); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
const boulder = (p, K, r, x, y, z, R, c = STONE, flat = 0.75) => {
  const g = rock(r, R, flat), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = q.getY(i), k = v > 0 ? 1 - 0.3 * Math.min(1, v / R) : 1; q.setXYZ(i, q.getX(i) * 0.94 * k, v > 0 ? v * 0.5 : v, q.getZ(i) * 0.94 * k); } g.computeVertexNormals();
  p.add(K.stone, g, c, x, y, z, r() * 6); p.add(K.matte, cap(R, r), (a, b, e, n) => blend('#6f88cc', '#fcfdff', ease(-0.05, 0.6, n)), x, y + R * flat * 0.5, z, r() * 6);
};

// ---- 絵 ----
const speck = (g, s, r, n, list, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = list[Math.floor(r() * list.length)]; const w = a + r() * (b - a); g.fillRect(r() * s, r() * s, w, w); } };
const marble = () => canvasTex(1024, (g, s) => {
  const r = rng(3); g.fillStyle = '#15121a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillStyle = '#231e2b'; g.fillRect(i * 256, j * 256, 256, 256); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${i % 5 ? '150,140,170' : '190,60,70'},${0.05 + r() * 0.14})`; g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.3) * 110; y += (r() - 0.4) * 110; g.lineTo(x, y); } g.stroke(); }
  const gold = (w) => { g.strokeStyle = '#d9a04a'; g.lineWidth = w; };
  gold(9); for (const k of [0, 512, 1024]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, s); g.moveTo(0, k); g.lineTo(s, k); g.stroke(); }
  gold(3); for (const k of [256, 768]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, s); g.moveTo(0, k); g.lineTo(s, k); g.stroke(); }
  for (const x of [256, 768]) for (const y of [256, 768]) {
    gold(4); g.beginPath(); g.arc(x, y, 170, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, 150, 0, TAU); g.stroke();
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, R = k % 2 ? 78 : 142; g.fillStyle = k % 2 ? '#8e1522' : '#d9a04a'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - 0.3) * R * 0.3, y + Math.sin(a - 0.3) * R * 0.3); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(a + 0.3) * R * 0.3, y + Math.sin(a + 0.3) * R * 0.3); g.fill(); }
  }
});
const planks = (a, b, seam) => canvasTex(512, (g, s) => {
  const r = rng(8); for (let i = 0; i < 8; i++) { const y = i * 64; g.fillStyle = `#${blend(a, b, r()).getHexString()}`; g.fillRect(0, y, s, 64); for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(30,12,8,${0.05 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 1.6; const q = y + r() * 64; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(170, q + r() * 10 - 5, 340, q + r() * 10 - 5, s, q); g.stroke(); } g.fillStyle = seam; g.fillRect(0, y, s, 4); g.fillRect(((i * 197) % 512), y, 4, 64); g.fillStyle = 'rgba(20,12,14,.8)'; for (const x of [14, 256, 498]) { g.beginPath(); g.arc(x, y + 32, 4, 0, TAU); g.fill(); } }
});
const moss = () => canvasTex(512, (g, s) => {
  const r = rng(5); g.fillStyle = '#c4d2dc'; g.fillRect(0, 0, s, s); speck(g, s, r, 5200, ['#8fa7b4', '#a9bcc6', '#dfe8f4', '#7e98a0'], 2, 9);
  for (let i = 0; i < 150; i++) { const x = r() * s, y = r() * s; g.fillStyle = i % 9 ? 'rgba(240,246,255,.55)' : '#b2283a'; g.beginPath(); g.ellipse(x, y, i % 9 ? 6 + r() * 22 : 6, i % 9 ? 4 + r() * 12 : 3, r() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(60,82,104,.55)'; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, k * 128 + Math.sin(x * TAU / 256) * 5); g.stroke(); g.beginPath(); for (let y = 0; y <= s; y += 16) g.lineTo(k * 128 + Math.sin(y * TAU / 256) * 5, y); g.stroke(); }
});
const bark = () => canvasTex(512, (g, s) => {
  const r = rng(6); g.fillStyle = '#b3a69a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 420; i++) { const y = r() * s; g.strokeStyle = r() < 0.5 ? `rgba(52,38,44,${0.1 + r() * 0.35})` : `rgba(240,236,232,${0.1 + r() * 0.3})`; g.lineWidth = 1 + r() * 4; let x = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 60, y + r() * 14 - 7, x + 120, y + r() * 14 - 7, x + 60 + r() * 160, y); g.stroke(); }
  for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(40,26,34,.6)'; g.lineWidth = 6; g.beginPath(); for (let y = 0; y <= s; y += 16) g.lineTo(k * 128 + 20 + Math.sin(y * TAU / 256 + k) * 12, y); g.stroke(); }
});
const thatch = () => canvasTex(1024, (g, s) => {
  const r = rng(9); g.fillStyle = '#b98a4a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { const x = r() * s, y = r() * s, l = 30 + r() * 70; g.strokeStyle = ['#e9c682', '#c99a55', '#8d6231', '#f4dca4', '#6d4a28'][Math.floor(r() * 5)]; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y + l); g.stroke(); }
  for (let k = 0; k < 4; k++) { const y = k * 256 + 30; g.fillStyle = 'rgba(60,34,18,.55)'; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + (x / 32 % 2 ? 16 : 0)); g.lineTo(s, y + 26); g.lineTo(0, y + 26); g.fill(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(250,250,255,${0.2 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * s, r() * s, 14 + r() * 50, 6 + r() * 16, 0, 0, TAU); g.fill(); }
});
const quilt = (i) => {
  const t = canvasTex(256, (g, s) => {
    const base = ['#fbf6ec', '#dfe6ee', '#f7e9d8', '#c9d3de', '#fdfaf4', '#e7dccd', '#f4f1ee'][i], red = ['#b3172a', '#8f1526', '#c42436', '#a51a2c', '#b3172a', '#9a1830', '#c42436'][i], ink = '#2a2632', r = rng(20 + i);
    g.fillStyle = base; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(70,60,80,.22)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.setLineDash([7, 6]); g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, s); g.moveTo(0, k * 64); g.lineTo(s, k * 64); g.stroke(); } g.setLineDash([]);
    const heart = (x, y, k) => { g.beginPath(); g.moveTo(x, y + 14 * k); g.bezierCurveTo(x - 26 * k, y - 4 * k, x - 12 * k, y - 22 * k, x, y - 8 * k); g.bezierCurveTo(x + 12 * k, y - 22 * k, x + 26 * k, y - 4 * k, x, y + 14 * k); g.fill(); };
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const x = a * 64 + 32, y = b * 64 + 32, on = (a + b) % 2; g.fillStyle = on ? red : ink; g.strokeStyle = on ? red : ink; g.lineWidth = 3;
      if (i === 0) { if (on) heart(x, y, 1); else { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } }
      else if (i === 1) { if (on) g.fillRect(x - 32, y - 32, 64, 64); }
      else if (i === 2) for (let k = 0; k < 6; k++) { const q = k / 6 * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * 20, y + Math.sin(q) * 20); g.stroke(); }
      else if (i === 3) { g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 15, y); g.lineTo(x, y + 24); g.lineTo(x - 15, y); g.fill(); }
      else if (i === 4) { g.fillRect(a * 64, 0, on ? 8 : 0, s); g.fillStyle = red; g.beginPath(); g.arc(x + 12, y, 6, 0, TAU); g.fill(); g.fillRect(a * 64, 0, 9, s); }
      else if (i === 5) { for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(q) * 9, y + Math.sin(q) * 9, 7, 0, TAU); g.fill(); } g.fillStyle = '#f3d9a0'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
      else { g.beginPath(); g.moveTo(a * 64, b * 64); g.lineTo(a * 64 + 64, b * 64); g.lineTo(a * 64, b * 64 + 64); if (on) g.fill(); }
    }
    speck(g, s, r, 500, ['rgba(255,255,255,.12)', 'rgba(40,20,40,.07)'], 1, 3);
  });
  t.repeat.set(2.42, 2.42); return t;
};
// 塔の屋根板。段ごとに半分ずらした、先の丸い石の板
const shingle = () => canvasTex(512, (g, s) => {
  const r = rng(31), N = 8, w = s / N; g.fillStyle = '#17112a'; g.fillRect(0, 0, s, s);
  for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) {
    const x = (i + (j % 2 ? 0.5 : 0)) * w, y = j * w, q = rng(((i + N) % N) * 31 + ((j + N) % N) * 7 + 5), h = 236 + q() * 34, l = 27 + q() * 17;
    g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + w - 2, y); g.lineTo(x + w - 2, y + w * 0.95); g.quadraticCurveTo(x + w * 0.93, y + w * 1.4, x + w / 2, y + w * 1.46); g.quadraticCurveTo(x + w * 0.07, y + w * 1.4, x + 2, y + w * 0.95); g.closePath();
    const f = g.createLinearGradient(0, y + w * 0.4, 0, y + w * 1.46); f.addColorStop(0, `hsl(${h},30%,${l * 0.42}%)`); f.addColorStop(0.5, `hsl(${h},30%,${l}%)`); f.addColorStop(1, `hsl(${h - 14},38%,${l * 1.45}%)`);
    g.fillStyle = f; g.shadowColor = 'rgba(4,2,14,.95)'; g.shadowBlur = 9; g.shadowOffsetY = 5; g.fill(); g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(190,196,255,.2)'; g.lineWidth = 1.6; g.stroke();
  }
  speck(g, s, r, 700, ['rgba(210,216,255,.12)', 'rgba(6,2,16,.25)'], 1, 4);
});
const slate = () => canvasTex(512, (g, s) => {
  const r = rng(12); g.fillStyle = '#6d687c'; g.fillRect(0, 0, s, s); speck(g, s, r, 2600, ['#575268', '#837d95', '#4a465a'], 3, 14);
  for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(20,16,30,.6)'; g.lineWidth = 1 + r() * 2; let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(190,190,230,.4)'; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128, s); g.moveTo(0, k * 128); g.lineTo(s, k * 128); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = ['#ff4a5c', '#e9f4ff', '#a08cff'][i % 3]; g.save(); g.translate(r() * s, r() * s); g.rotate(r() * 3); g.fillRect(-3, -3, 6, 6); g.restore(); }
});
const drift = () => canvasTex(512, (g, s) => {
  const r = rng(14); g.fillStyle = '#f6f8ff'; g.fillRect(0, 0, s, s); speck(g, s, r, 1500, ['#e6ecfb', '#ffffff', '#dbe4f7'], 2, 8);
  for (let k = 0; k < 8; k++) { g.strokeStyle = k % 2 ? 'rgba(120,145,200,.34)' : 'rgba(150,170,215,.2)'; g.lineWidth = k % 2 ? 4 : 8; g.beginPath(); for (let y = 0; y <= s; y += 16) g.lineTo(k * 64 + 20 + Math.sin(y * TAU / 256 + k) * 9, y); g.stroke(); }
});
const rosette = () => canvasTex(1024, (g, s) => {
  const r = rng(15); g.fillStyle = '#f4f1f6'; g.fillRect(0, 0, s, s); speck(g, s, r, 2200, ['#e8e4ee', '#ffffff', '#ddd9e8'], 3, 16);
  g.strokeStyle = '#a9a3bd'; g.lineWidth = 4; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 256, 0); g.lineTo(k * 256, s); g.moveTo(0, k * 256); g.lineTo(s, k * 256); g.stroke(); }
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const x = a * 256 + 128, y = b * 256 + 128, on = (a + b) % 2, n = on ? 8 : 6;
    g.save(); g.translate(x, y); for (let k = 0; k < n; k++) { g.rotate(TAU / n); g.fillStyle = on ? '#c01a30' : '#cfd9ee'; g.beginPath(); g.ellipse(0, -56, 19, 44, 0, 0, TAU); g.fill(); g.strokeStyle = on ? '#7f0f20' : '#93a3c6'; g.lineWidth = 2; g.stroke(); } g.fillStyle = on ? '#f5d48c' : '#c01a30'; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); g.restore();
  }
});
const castle = (glow) => canvasTex(1024, (g, s) => {
  const r = rng(17); g.fillStyle = glow ? '#000' : '#2a2430'; g.fillRect(0, 0, s, s);
  if (!glow) for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { g.fillStyle = `#${blend('#3a3342', '#1b1722', r()).getHexString()}`; g.fillRect(i * 128 - (j % 2) * 64 + 3, j * 64 + 3, 122, 58); }
  for (const [x, y, k] of [[180, 190, 1], [690, 330, 1], [420, 700, 1], [880, 820, 0], [120, 860, 1]]) {
    if (!glow) { g.fillStyle = '#c08a3c'; g.beginPath(); g.moveTo(x - 58, y + 110); g.lineTo(x - 58, y - 40); g.quadraticCurveTo(x - 50, y - 90, x, y - 128); g.quadraticCurveTo(x + 50, y - 90, x + 58, y - 40); g.lineTo(x + 58, y + 110); g.fill(); }
    const q = g.createLinearGradient(0, y - 100, 0, y + 100); q.addColorStop(0, k ? '#ffb84e' : '#5b7fd8'); q.addColorStop(1, k ? '#ff6a2a' : '#22356e'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 44, y + 98); g.lineTo(x - 44, y - 36); g.quadraticCurveTo(x - 38, y - 76, x, y - 106); g.quadraticCurveTo(x + 38, y - 76, x + 44, y - 36); g.lineTo(x + 44, y + 98); g.fill();
    g.fillStyle = '#120c12'; g.fillRect(x - 4, y - 106, 8, 206); for (const h of [-40, 10, 60]) g.fillRect(x - 44, y + h, 88, 6);
  }
});
// 遠景の影絵。R=木立、G=峰（明るい面と陰の面）、B=星
const ink = () => canvasTex(1024, (g, s) => {
  const r = rng(31); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  const wrap = (f) => { for (const o of [-s, 0, s]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  for (const [n, c, w] of [[16, 'rgb(110,0,0)', 26], [9, 'rgb(140,0,0)', 44]]) for (let i = 0; i < n; i++) {
    const x = (i + r() * 0.7) * s / n, k = w * (0.6 + r() * 0.7), b = (r() - 0.5) * 90, arms = Array.from({ length: 6 }, () => [r() * 0.75 + 0.1, r() < 0.5 ? -1 : 1, 60 + r() * 130, r() * 90]);
    wrap(() => { g.fillStyle = c; g.beginPath(); g.moveTo(x - k, s); g.bezierCurveTo(x - k * 0.4 + b, s * 0.6, x - k * 0.5 - b, s * 0.3, x - k * 0.4 + b, 0); g.lineTo(x + k * 0.4 + b, 0); g.bezierCurveTo(x + k * 0.5 - b, s * 0.3, x + k * 0.4 + b, s * 0.6, x + k, s); g.fill(); g.strokeStyle = c; for (const [y, d, l, u] of arms) { g.lineWidth = k * 0.3; g.beginPath(); g.moveTo(x, y * s); g.quadraticCurveTo(x + d * l * 0.6, y * s - u * 0.2, x + d * l, y * s - u); g.stroke(); } });
  }
  for (const [n, base, amp, lo] of [[7, 0.5, 0.3, 90], [9, 0.72, 0.24, 130]]) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + (r() - 0.5) * 0.5) * s / n, h = s * (base - amp * (0.4 + r() * 0.6)), w = s / n * (0.8 + r() * 0.4), j = [r(), r(), r(), r()];
    wrap(() => { const L = [[x, h], [x - w * 0.3, h + w * (0.3 + j[0] * 0.2)], [x - w * 0.6, h + w * (0.75 + j[1] * 0.2)], [x - w * 1.1, s], [x + w * 0.1, s], [x + w * 0.16, h + w * 0.7], [x - w * 0.02, h + w * 0.36]], R = [[x, h], [x + w * 0.28, h + w * (0.34 + j[2] * 0.2)], [x + w * 0.62, h + w * (0.8 + j[3] * 0.2)], [x + w * 1.1, s], [x + w * 0.1, s], [x + w * 0.16, h + w * 0.7], [x - w * 0.02, h + w * 0.36]];
      g.globalCompositeOperation = 'source-over'; for (const [P, c] of [[L, lo + 110], [R, lo]]) { g.globalCompositeOperation = 'lighten'; g.fillStyle = `rgb(0,${c},0)`; g.beginPath(); P.forEach((p) => g.lineTo(...p)); g.fill(); } });
  }
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 420; i++) { g.fillStyle = `rgb(0,0,${90 + Math.floor(r() * 165)})`; const q = r() < 0.06 ? 3 : 1.4; g.beginPath(); g.arc(r() * s, r() * s, q, 0, TAU); g.fill(); }
}, false);

// ---- 場所。0 鏡の間、1 黒い森、2 小人の家、3 坑道、4 毒りんご、5 朝の山 ----
const zone = (x, y, z) => (y > 25.3 && z < 25 && x < 12 ? ease(29.6, 26, y) : x < 25 ? 1 + ease(2, 9.5, x) : x < 40 ? 2 + ease(24.5, 29, x) : x < 45 ? 3 + ease(8, 16, y) : 4 + ease(57.5, 66, x));
const LIGHT = [
  { sun: '#ffcf96', sp: 2.1, at: [-7, 22, 15], up: '#6a2a1c', dn: '#1a0d18', f: 0.5, rim: '#ffb060', rp: 1.7, fog: '#0d0710', near: 7, far: 30, env: 0.5, bloom: 0.5, lamp: 0, sky: ['#050308', '#170a18', '#3a1122'], tree: ['#0a0610', 0.0], peak: ['#1c1226', '#0c0814', 1], star: 0.5, moon: ['#b8c8ff', 0.25, 0.16, 0.86] },
  { sun: '#a9c6ff', sp: 2.7, at: [-20, 24, 5], up: '#33498a', dn: '#0c121c', f: 0.6, rim: '#7fa8ff', rp: 1.6, fog: '#1b2a54', near: 6, far: 26, env: 0.36, bloom: 0.42, lamp: 0, sky: ['#060b1f', '#16244f', '#4460a4'], tree: ['#0a1128', 1], peak: ['#2c3f74', '#16224a', 0], star: 0.7, moon: ['#dfe9ff', 1, 0.3, 0.8] },
  { sun: '#ffc48c', sp: 2.7, at: [-14, 20, 19], up: '#6a6aa6', dn: '#3a2220', f: 0.65, rim: '#ff9a5a', rp: 1.4, fog: '#4a3a62', near: 7, far: 30, env: 0.42, bloom: 0.42, lamp: 0, sky: ['#141a40', '#4e3a6c', '#cf7a60'], tree: ['#1a1734', 0.7], peak: ['#6b5488', '#33284f', 0.8], star: 0.5, moon: ['#ffb27a', 0.5, 0.8, 0.5] },
  { sun: '#ffd9ae', sp: 0.75, at: [-8, 30, 12], up: '#2a3460', dn: '#141022', f: 0.72, rim: '#8a9cff', rp: 1.15, fog: '#070713', near: 6, far: 26, env: 0.27, bloom: 0.62, lamp: 1, sky: ['#020208', '#070816', '#10132c'], tree: ['#000000', 0], peak: ['#0c0e20', '#05060f', 0.6], star: 0, moon: ['#3a4aa0', 0.1, 0.5, 0.4] },
  { sun: '#fff0e2', sp: 3, at: [-15, 28, 15], up: '#a88a9c', dn: '#4a1c26', f: 0.7, rim: '#ff6a5c', rp: 1.6, fog: '#6a2a38', near: 8, far: 32, env: 0.5, bloom: 0.34, lamp: 0, sky: ['#23081a', '#74182a', '#d8584a'], tree: ['#1c0612', 0.8], peak: ['#8c2f3c', '#4a1424', 0.7], star: 0.15, moon: ['#ffb199', 0.7, 0.72, 0.62] },
  { sun: '#ffdcba', sp: 3.4, at: [-22, 19, 10], up: '#b9caff', dn: '#d0a4a8', f: 0.95, rim: '#ffb8a2', rp: 1.5, fog: '#e6b9ba', near: 9, far: 38, env: 0.6, bloom: 0.34, lamp: 0, sky: ['#6f95da', '#e3b0bb', '#ffe3c4'], tree: ['#7a6c96', 0], peak: ['#ffe9e2', '#a99ac6', 1], star: 0, moon: ['#fff0cf', 1.1, 0.26, 0.66] },
].map((l) => ({ ...l, sun: col(l.sun), up: col(l.up), dn: col(l.dn), rim: col(l.rim), fog: col(l.fog), sky: l.sky.map((c) => col(c)), tree: [col(l.tree[0]), l.tree[1]], peak: [col(l.peak[0]), col(l.peak[1]), l.peak[2]], moon: [col(l.moon[0]), ...l.moon.slice(1)] }));
const BG = { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, tree: { value: new THREE.Color() }, treeK: { value: 0 }, pk0: { value: new THREE.Color() }, pk1: { value: new THREE.Color() }, peakK: { value: 0 }, star: { value: 0 }, moon: { value: new THREE.Color() }, moonAt: { value: new THREE.Vector3() }, pan: { value: new THREE.Vector2() }, asp: { value: 1.6 }, ink: { value: null } };
const backdrop = () => {
  BG.ink.value = ink();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: BG, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `
varying vec2 p; uniform vec3 c0, c1, c2, tree, pk0, pk1, moon, moonAt; uniform float treeK, peakK, star, asp; uniform vec2 pan; uniform sampler2D ink;
void main(){
  vec3 c = mix(mix(c2, c1, smoothstep(.0, .55, p.y)), c0, smoothstep(.45, 1.1, p.y)); vec2 a = vec2(p.x * asp, p.y);
  float s = texture2D(ink, a * 1.3 + pan * .3).b; c += s * s * star * vec3(.8, .88, 1.) * smoothstep(.3, .8, p.y);
  vec2 q = (p - moonAt.yz) * vec2(asp, 1.); float d = length(q); c += moon * moonAt.x * (smoothstep(.062, .054, d) * .9 + .5 * exp(-d * d * 26.) + .28 * exp(-d * 2.6));
  float g = texture2D(ink, vec2(a.x * .5 + pan.x * .5, p.y * 1.05 + pan.y * .3)).g; vec3 r = mix(pk1, pk0, smoothstep(.3, .92, g)); c = mix(c, mix(c2, r, smoothstep(.0, .75, p.y)), step(.1, g) * peakK * .92);
  for (int i = 0; i < 2; i++) { float k = float(i), t = texture2D(ink, vec2(a.x * (.8 - k * .25) + pan.x * (.7 + k * .5) + k * .37, p.y * .9)).r; c = mix(c, mix(mix(c2, c1, .5), tree, .45 + k * .5), smoothstep(.12, .4, t) * treeK * (.62 + k * .3)); }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
  m.frustumCulled = false; m.renderOrder = -1000; m.userData.fx = true; return m;
};
// 半透明で足す光。霧・光の筋・灯りのにじみ
const veil = (g, frag, u = {}, add = true) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, ...u }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; varying vec2 u; varying vec3 w; ${NOISE} ${frag}` })); m.userData.fx = true; return m; };
const shafts = (list, c, k) => veil(mergeGeometries(list.map(([x, y, z, w, h, roll]) => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0).rotateZ(roll).rotateY(Math.PI / 4).translate(x, y, z))), 'uniform vec3 c; void main(){ float a = smoothstep(0., .5, u.x) * smoothstep(1., .5, u.x) * smoothstep(0., .3, u.y) * smoothstep(1., .6, u.y); gl_FragColor = vec4(c * a * (.35 + .8 * vn(vec3(u.x * 6., u.y * .8, w.x * .2 + uT * .15))), 1.); }', { c: { value: col(c, k) } });
const mist = (x, y, z, w, d, c, a) => { const m = veil(new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2).translate(x, y, z), 'uniform vec3 c; uniform float a; void main(){ vec2 e = smoothstep(0., .22, u) * smoothstep(1., .78, u); float n = fbm(vec3(w.x * .22 + uT * .06, uT * .03, w.z * .22 - uT * .04)); gl_FragColor = vec4(c, a * e.x * e.y * smoothstep(.3, .74, n)); }', { c: { value: col(c) }, a: { value: a } }, false); m.renderOrder = 2; return m; };
const FACE = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), new V3(1, 0.98, 1).normalize());
const halos = (list) => {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; varying vec3 c; uniform float uT; void main(){ u = uv * 2. - 1.; vec4 q = instanceMatrix * vec4(0., 0., 0., 1.); float s = q.x * 7. + q.z * 5.; c = instanceColor * (.86 + .1 * sin(uT * 9. + s) + .08 * sin(uT * 17.3 + s * 2.)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; varying vec3 c; void main(){ float d = length(u); gl_FragColor = vec4(c * pow(max(0., 1. - d), 2.4), 1.); }' }), list.length);
  list.forEach(([x, y, z, s, c, k = 0.5], i) => { M4.compose(new V3(x, y, z), FACE, new V3(s, s, s)); m.setMatrixAt(i, M4); m.setColorAt(i, col(c, k)); }); m.userData.fx = true; m.frustumCulled = false; return m;
};

// ---- 地形 ----
const SPOTS = [[5, 3, 14, '#3b425f'], [-3, 13, 18, '#46527a'], [-8, 23, 22.6, '#8da4cc'], [1, 31, 20.2, '#7f97c0'], [15, 29, 12.4, '#e4ebfb'], [14, 39, 11.8, '#e9effc'], [33, 34, 2, '#2f2b3b'], [30, 44, 2, '#2a2736'], [41, 28, 3.5, '#4b4557'], [53, 21, 8, '#efeaf4'], [50, 36, 6.5, '#efeaf4'], [66, 27, 6.8, '#fbfaff'], [74, 26, 6.2, '#ffffff']];
let land = () => 0;
const survey = (lv) => {
  const pts = []; for (const c of lv.cells.values()) pts.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let n = 0; n < s.pts.length; n += 5) pts.push(s.pts[n]);
  for (let k = 0; k <= 14; k++) pts.push([mix(41, 44, k / 14), mix(6.6, 17.5, k / 14), mix(42, 15.5, k / 14)]);
  return (x, z) => {
    let a = 0, b = 0, top = 99; for (const [u, v, h] of SPOTS) { const w = 1 / ((x - u) ** 2 + (z - v) ** 2 + 3) ** 2; a += w * h; b += w; }
    for (const p of pts) top = Math.min(top, p[1] - (x > 58 ? 1.15 : 2) + Math.hypot(p[0] - x, p[2] - z) * 0.5);
    return Math.min(a / b + Math.sin(x * 0.7 + z * 0.3) * 0.4 + Math.sin(x * 0.23 - z * 0.61 + 1) * 0.6 + Math.sin(x * 1.3 + z * 1.1) * 0.16, top);
  };
};
const terrain = () => {
  const x0 = -34, z0 = -24, nx = 124, nz = 90, P = [], C = [], I = [], H = (i, j) => P[(j * (nx + 1) + i) * 3 + 1], q = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push(x0 + i, land(x0 + i, z0 + j), z0 + j);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i, z = z0 + j, s = Math.hypot(H(Math.min(nx, i + 1), j) - H(Math.max(0, i - 1), j), H(i, Math.min(nz, j + 1)) - H(i, Math.max(0, j - 1))) / 2; let b = 0; const c = new THREE.Color(0, 0, 0);
    for (const [u, v, , k] of SPOTS) { const w = 1 / ((x - u) ** 2 + (z - v) ** 2 + 6) ** 2; b += w; c.add(q.set(k).multiplyScalar(w)); }
    c.multiplyScalar(1 / b).lerp(q.set('#1b1824'), ease(0.45, 1.3, s)); C.push(c.r, c.g, c.b);
    if (i < nx && j < nz) { const n = j * (nx + 1) + i; I.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = paint({ roughness: 0.9, transparent: true }, { tint: 'float n = fbm(vL * vec3(.8, 1.6, .8)), k = vn(vL * 5.); diffuseColor.rgb *= .5 + .85 * n + .16 * k; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.5, .55, .72), smoothstep(.5, .72, vn(vL * .55 + 7.)) * .7); vec3 F = normalize(cross(dFdx(vL), dFdy(vL))); float st = smoothstep(.9, .74, abs(F.y) + (vn(vL * 2.) - .5) * .1), b = vL.y * 1.15 + 1.2 * vn(vL * vec3(.45, .2, .45)) + .4 * vn(vL * 1.7), e = fract(b); vec3 rk = mix(vec3(.045, .04, .08), vec3(.16, .14, .24), h13(vec3(floor(b), 3., 5.))) * (.55 + .95 * vn(vec3(vL.x * 2.6, vL.y * 7., vL.z * 2.6))); rk *= mix(.3, 1., smoothstep(.0, .18, e)); rk = mix(rk, vec3(.56, .66, .92), smoothstep(.64, .72, e) * smoothstep(1., .93, e) * (.35 + .65 * vn(vL * 2.2))); diffuseColor.rgb = mix(diffuseColor.rgb, rk, st);', glow: 'float s = h13(floor(vL * 14.)); totalEmissiveRadiance += diffuseColor.rgb * step(.9965, s) * (.6 + .6 * sin(uT * 3. + s * 900.)) * 1.6;', k: 0.8 }), f = m.onBeforeCompile;
  // 遠い地面は霧の色で塗らず、背景の絵へ溶かす
  m.onBeforeCompile = (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.a = 1. - smoothstep(fogNear, fogFar, vFogDepth);\n#endif'); };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = -10; return o;
};

// ---- 共有の材質 ----
let KM = null;
const stock = () => (KM ||= {
  brick: paint({ map: castle(false), emissiveMap: castle(true), emissive: '#ffb060', emissiveIntensity: 1, roughness: 0.9 }),
  roof: paint({ map: shingle(), roughness: 0.62 }, { tint: 'float n = fbm(vL * vec3(1.5, 1.1, 1.5)) + .3 * vn(vL * 7.), e = fract(vMapUv.y * 8.), s = smoothstep(.8, .86, n + .14 * e + .2 * smoothstep(.5, .1, vMapUv.y / 2.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, 1.), s);' }),
  matte: matte(), glossy: glossy(), gold: golden(), gem: crystal(), glow: ember(),
  paper: paint({ roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }, { tint: 'vec2 q = vec2(vL.x + vL.z, vL.y - 30.) * .95, r = vec2(q.x + q.y, q.x - q.y), f = fract(r) - .5; float e = max(abs(f.x), abs(f.y)), a = atan(f.y, f.x), d = length(f); vec3 c = vec3(.03, .012, .02) * (1. + .5 * vn(vL * 7.)); c = mix(c, vec3(.3, .012, .03), smoothstep(.02, 0., d - .24 - .09 * cos(a * 4.))); c = mix(c, vec3(.62, .36, .1), smoothstep(.03, 0., d - .09) + smoothstep(.455, .475, e) * .8); diffuseColor.rgb = c;' }),
  cloth: paint({ roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color('#ff6a5a'), side: THREE.DoubleSide }),
  bark: paint({ roughness: 0.95 }, { tint: 'diffuseColor.rgb *= .62 + .75 * fbm(vec3(vL.x * 5., vL.y * 1.3, vL.z * 5.));' }),
  stone: paint({ roughness: 0.88, flatShading: true }, { tint: 'diffuseColor.rgb *= .6 + .8 * fbm(vL * 2.3);' }),
  wood: paint({ roughness: 0.7 }, { tint: 'float g = vn(vec3((vL.x + vL.z) * 1.4, vL.y * 9., (vL.x - vL.z) * 9.)); diffuseColor.rgb *= .68 + .5 * g;' }),
  plaster: paint({ roughness: 0.92 }, { tint: 'diffuseColor.rgb *= .78 + .34 * fbm(vL * 1.7);' }),
  apple: paint({ roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.03 }, { glow: GLOSS }),
});

// ---- 手すり ----
const railing = (list) => {
  const K = stock(), piles = {}, r = rng(77), out = new THREE.Group();
  for (const R of list) {
    const [x, y, z] = R.c, L = R.e[0], H = R.e[1], a = y > 29.5 ? 'hall' : x < -2.5 || (y > 24.5) ? 'wood' : x < 25.2 ? 'home' : y < 14.2 && x < 45 ? 'mine' : x < 59 ? 'apple' : 'peak', p = (piles[a] ||= new Pile());
    let u = new V3(...R.u); const v = new V3(...R.v), w = new V3(...R.w); if (u.clone().cross(v).dot(w) < 0) u = u.negate();
    const B = new THREE.Matrix4().makeBasis(u, v, w).setPosition(x, y, z), put = (mat, g, c, at) => p.push(mat, dye(g.translate(...at), c).applyMatrix4(B)), n = Math.max(1, Math.round(L * 2 / 0.44));
    if (a === 'hall') {
      for (let i = 0; i <= n; i++) { const s = -L + L * 2 * i / n; put(K.gold, cy(0.022, 0.03, H * 1.8, 6), '#e2a54c', [s, 0, 0]); put(K.gold, sp(0.055, 8, 6), '#f0bd62', [s, -H * 0.15, 0]); }
      put(K.glossy, bx(L * 2 + 0.08, 0.09, 0.13), '#120e14', [0, H, 0]); put(K.gold, bx(L * 2 + 0.1, 0.025, 0.15), '#f0bd62', [0, H - 0.055, 0]); put(K.gold, bx(L * 2, 0.04, 0.09), '#c98a34', [0, -H * 0.86, 0]);
    } else if (a === 'wood') {
      const k = Math.max(2, Math.round(L * 1.4)), pts = []; for (let i = 0; i <= k; i++) pts.push([-L + L * 2 * i / k, H * (0.55 + 0.35 * r()), (r() - 0.5) * 0.1]);
      put(K.bark, limb(pts, 0.075, 0.05, k * 3, 6, 0.2), snowy('#4a3f46', '#28222c', 0.45), [0, 0, 0]);
      for (let i = 0; i <= n; i += 2) { const s = -L + L * 2 * i / n, q = (r() - 0.5) * 0.3; put(K.bark, limb([[s + q, -H * 1.5, 0], [s, 0, 0.04 * r()], [s - q * 0.6, H * (1.1 + r() * 0.7), 0]], 0.07, 0.025, 5, 5, 0.2), snowy('#4a3f46', '#28222c', 0.55), [0, 0, 0]); }
    } else if (a === 'home') {
      for (let i = 0; i <= n; i++) { const s = -L + L * 2 * i / n; put(K.wood, bx(0.09, H * 1.7, 0.05), '#7a4a2c', [s, 0, 0]); put(K.wood, sp(0.06, 8, 6), '#b4412f', [s, H * 0.9, 0]); }
      put(K.wood, bx(L * 2 + 0.1, 0.08, 0.1), '#a06a3c', [0, H * 0.5, 0]); put(K.wood, bx(L * 2, 0.06, 0.07), '#6b4027', [0, -H * 0.55, 0]);
    } else if (a === 'mine') {
      for (let i = 0; i <= n; i += 2) { const s = -L + L * 2 * i / n; put(K.wood, bx(0.13, H * 2, 0.13), '#8a6242', [s, 0, 0]); put(K.gem, shard(0.05, 0.2), i % 4 ? '#bfe0ff' : '#ff2c4a', [s, H, 0]); }
      put(K.wood, bx(L * 2 + 0.12, 0.09, 0.11), '#a57a52', [0, H * 0.7, 0]); put(K.glow, bx(L * 2, 0.035, 0.05), col('#ffb765', 1.5), [0, H * 0.7 + 0.06, 0]); put(K.wood, bx(L * 2, 0.08, 0.08), '#5f4430', [0, -H * 0.5, 0]);
    } else if (a === 'apple') {
      for (let i = 0; i <= n; i++) { const s = -L + L * 2 * i / n; put(K.glossy, cy(0.028, 0.04, H * 1.9, 6), '#f4ead8', [s, 0, 0]); put(K.glossy, sp(0.07, 10, 8), '#c4101f', [s, H, 0]); }
      put(K.glossy, bx(L * 2, 0.06, 0.07), '#fff6e6', [0, H * 0.45, 0]);
    } else {
      for (let i = 0; i < n; i++) { const s = -L + L * 2 * (i + 0.5) / n, R = 0.25 + r() * 0.06; put(K.matte, sp(R, 7, 5), (a, b, c, m) => (m > 0.45 ? '#fbfcff' : blend('#101a1c', '#2b4a3c', 0.5 + 0.5 * Math.sin(a * 37 + b * 23 + c * 29))), [s, -H * 0.2, 0]); }
      for (let i = 0; i < n * 1.2; i++) { const s = -L + L * 2 * r(); put(K.cloth, sp(0.075 + r() * 0.03, 5, 4), r() < 0.7 ? '#d01424' : '#fff7f2', [s, H * (0.2 + r() * 0.5), (r() < 0.5 ? -1 : 1) * (0.14 + r() * 0.08)]); }
    }
  }
  for (const k in piles) piles[k].pour(out); return out;
};

// ---- 動くもの ----
const riders = {
  boar(m, K, g, anim) {
    const p = new Pile(), S = m.r / 0.62, fur = (x, y, z, n) => blend('#3a3340', '#14101a', 0.5 - n * 0.5);
    p.add(K.matte, sp(0.42, 16, 12), fur, 0, 0.46, 0, 0, [1.35, 1, 0.9]); p.add(K.matte, sp(0.3, 14, 10), fur, 0.5, 0.42, 0, 0, [1.15, 0.95, 0.9]); p.add(K.matte, cy(0.13, 0.19, 0.3, 10), fur, 0.84, 0.36, 0, [0, 0, -1.5]); p.add(K.matte, cy(0.14, 0.13, 0.05, 10), '#8a4a50', 1, 0.36, 0, [0, 0, -1.5]);
    for (let i = 0; i < 9; i++) p.add(K.matte, cy(0, 0.05, 0.28, 5), i % 2 ? '#d9dff0' : '#5a4e60', 0.4 - i * 0.12, 0.84 - Math.abs(i - 3) * 0.02, 0, [0, 0, 0.5]);
    for (const s of [-1, 1]) { p.add(K.glossy, limb([[0, 0, 0], [0.12, 0.02, 0.05 * s], [0.15, 0.17, 0.08 * s]], 0.045, 0.008, 6, 6, 0), '#fff4dc', 0.83, 0.32, 0.11 * s); p.add(K.matte, cy(0, 0.09, 0.22, 6), '#241d28', 0.42, 0.72, 0.17 * s, [0.3 * s, 0, 0.4]); p.add(K.glow, sp(0.042, 8, 6), col('#ff2b1c', 3), 0.68, 0.53, 0.18 * s); for (const x of [-0.32, 0.3]) p.add(K.matte, cy(0.08, 0.05, 0.36, 7), '#1b161f', x, 0.16, 0.2 * s); }
    const b = new THREE.Group(); p.pour(b); b.scale.setScalar(S); g.add(b); let turn = 0;
    anim.push((t) => { const v = m.vx || 0; if (Math.abs(v) > 0.05) turn += ((v > 0 ? 0 : Math.PI) - turn) * 0.12; b.rotation.y = turn; b.position.y = Math.abs(Math.sin(t * 11)) * 0.07 * Math.min(1, Math.abs(v)); b.rotation.z = Math.sin(t * 11) * 0.05 * Math.min(1, Math.abs(v)); });
  },
  chimney(m, K, g) {
    const p = new Pile(), r = rng(5), R = m.r * 1.3;
    for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) { const a = (i + (j % 2) * 0.5) / 8 * TAU, q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); p.add(K.stone, bx(0.5, 0.25, 0.3), blend('#8a4038', '#5a2c30', r()), Math.cos(a) / q * R * 0.6, 0.1 + j * 0.28, Math.sin(a) / q * R * 0.6, Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) + 0.05 ? Math.PI / 2 : 0); }
    p.add(K.stone, bx(R * 1.75, 0.22, R * 1.75), '#6e4a48', 0, 3.42, 0); p.add(K.matte, sp(R * 0.95, 14, 8), '#f1f5ff', 0, 3.46, 0, 0, [1.05, 0.3, 1.05]); p.add(K.matte, cy(0.3, 0.34, 0.4, 10), '#3a2a2c', 0, 3.75, 0); p.add(K.glow, cy(0.24, 0.24, 0.02, 10), col('#ff7a2a', 1.6), 0, 3.96, 0); p.pour(g);
    const s = veil(new THREE.PlaneGeometry(2.4, 6).translate(0, 3, 0).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Math.PI / 4)).translate(0, 3.9, 0), 'void main(){ vec2 q = vec2(u.x - .5 - .16 * sin(u.y * 4. - uT * .7) * u.y, u.y); float n = fbm(vec3(q.x * 6., q.y * 5. - uT * .6, uT * .1)); gl_FragColor = vec4(mix(vec3(.75, .5, .42), vec3(.5, .48, .66), u.y), smoothstep(.06 + u.y * .4, 0., abs(q.x)) * smoothstep(0., .08, u.y) * smoothstep(1., .35, u.y) * smoothstep(.22, .7, n) * .85); }', {}, false); g.add(s);
  },
  cart(m, K, g, anim) {
    const p = new Pile(), r = rng(9), W = m.r * 1.35, wheels = [];
    p.add(K.wood, bx(W * 1.5, 0.62, W * 1.2), '#7d5636', 0, 0.62, 0); for (const s of [-1, 1]) { p.add(K.gold, bx(W * 1.54, 0.07, 0.06), '#b98a4a', 0, 0.95, s * W * 0.6); p.add(K.gold, bx(W * 1.54, 0.07, 0.06), '#7e6a5a', 0, 0.36, s * W * 0.6); for (const x of [-0.5, 0, 0.5]) p.add(K.gold, bx(0.07, 0.66, 0.05), '#8b7358', x * W * 1.4, 0.62, s * W * 0.61); }
    for (const x of [-1, 1]) p.add(K.gold, bx(0.06, 0.07, W * 1.24), '#b98a4a', x * W * 0.75, 0.95, 0);
    for (let i = 0; i < 26; i++) p.add(K.gem, shard(0.09 + r() * 0.08, 0.3 + r() * 0.3), ['#ff1e3c', '#e9f6ff', '#5fb8ff', '#ff6a86', '#ffd06a'][i % 5], (r() - 0.5) * W * 1.2, 0.85 + r() * 0.08, (r() - 0.5) * W * 0.9, [(r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 1.2]);
    p.pour(g); g.add(halos([[0, 1.2, 0, 3, '#ff8a7a', 0.35]]));
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = new THREE.Group(), q = new Pile(); q.add(K.gold, cy(0.2, 0.2, 0.08, 14), '#5b5560', 0, 0, 0, [Math.PI / 2, 0, 0]); q.add(K.gold, bx(0.34, 0.05, 0.09), '#b99a6a'); q.add(K.gold, bx(0.05, 0.34, 0.09), '#b99a6a'); q.pour(w); w.position.set(x * W * 0.5, 0.2, z * W * 0.55); g.add(w); wheels.push(w); }
    let a = 0; anim.push((t, w) => { a -= (m.vx || 0) * (w && w.dt ? w.dt : 1 / 60) / 0.2; for (const k of wheels) k.rotation.z = a; });
  },
  trolley(m, K, g, anim) {
    const p = new Pile(), W = m.hw, D = m.hd;
    p.add(K.wood, bx(W * 2, m.th * 2, D * 2), '#8a5f3c', 0, -m.th, 0); for (let i = 0; i < 6; i++) p.add(K.wood, bx(0.02, 0.012, D * 2), '#3a2618', -W + (i + 0.5) * W / 3, 0.004, 0);
    p.add(K.gold, bx(W * 2.06, 0.05, 0.05), '#e0a850', 0, 0.02, D); p.add(K.gold, bx(0.05, 0.05, D * 2.06), '#e0a850', W, 0.02, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { p.add(K.gold, cy(0.035, 0.035, 1.9, 8), '#d79a48', x * W * 0.98, 0.95, z * D * 0.98); p.add(K.gold, limb([[x * W, 1.9, z * D], [x * W * 0.7, 2.3, z * D * 0.7], [0, 2.55, 0]], 0.035, 0.035, 8, 6, 0), '#d79a48'); }
    p.add(K.gold, tr(0.13, 0.04, 8, 16), '#ffce7a', 0, 2.68, 0, Math.PI / 4); p.add(K.gem, shard(0.13, 0.42), '#ff2442', 0, 2.05, 0, [Math.PI, 0, 0]); p.pour(g); g.add(halos([[0, 1.9, 0, 2.2, '#ff7a6a', 0.5]]));
    for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
      const q = new Pile(), w = (x ? D : W) * 2, leaf = new THREE.Group(); let k = 1; for (const y of [0.16, m.wall]) q.add(K.gold, bx(x ? 0.05 : w, 0.05, x ? w : 0.05), '#d79a48', 0, y, 0);
      for (let i = 0; i < 6; i++) q.add(K.gold, cy(0.02, 0.02, m.wall, 6), '#b98038', x ? 0 : (i / 5 - 0.5) * (w - 0.1), m.wall / 2, x ? (i / 5 - 0.5) * (w - 0.1) : 0);
      q.pour(leaf); leaf.position.set(x * (W - 0.05), 0, z * (D - 0.05)); g.add(leaf); anim.push(() => { k += ((m.open.includes(s) ? 0.02 : 1) - k) * 0.25; leaf.scale.y = k; });
    }
  },
};
const uvs = (g, a, b) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; };
const stageAt = (group) => (f) => { const p = new Pile(), g = new THREE.Group(); f(p, g); p.pour(g); group.add(g); return g; };

// ---- 0 鏡の間 ----
const arch = (w, y0, y1, y2) => { const s = new THREE.Shape(); s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, y1); s.quadraticCurveTo(w * 0.86, mix(y1, y2, 0.62), 0, y2); s.quadraticCurveTo(-w * 0.86, mix(y1, y2, 0.62), -w, y1); return s; };
const tube = (pts, r, n = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new V3(...q)), closed), n, r, 6, closed);
const drape = (x, y0, y1, side) => {
  const g = new THREE.PlaneGeometry(1, 1, 30, 18), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = a.getY(i) + 0.5, k = Math.abs(v - 0.36), w = 0.28 + 1.05 * k ** 0.8 * (v > 0.36 ? 1.15 : 0.8); a.setXYZ(i, x + side * w * (1 - u) * 1.05, mix(y0, y1, v) - 0.25 * Math.sin(u * Math.PI) * v, 0.17 + 0.09 * Math.sin(u * 27 + v * 2) * (0.35 + k * 1.6)); }
  g.computeVertexNormals(); return g;
};
const candle = (p, K, x, y, z, h) => { p.add(K.matte, cy(0.042, 0.048, h, 10), '#fff0d6', x, y + h / 2, z); p.add(K.glow, sp(0.052, 8, 8), col('#ffb04a', 2.6), x, y + h + 0.1, z, 0, [0.9, 2.1, 0.9]); };
const tower = (p, K, x, z, r, y0, y1, h, flag) => {
  p.push(K.brick, dye(uvs(cy(r, r * 1.06, y1 - y0, 20), r * TAU / 4, (y1 - y0) / 4), '#8f88a8').translate(x, (y0 + y1) / 2, z)); p.add(K.stone, cy(r * 1.18, r * 1.02, 0.5, 20), '#4b4458', x, y1 + 0.1, z);
  for (let i = 0; i < 10; i++) p.add(K.stone, bx(0.34, 0.4, 0.3), '#5a5268', x + Math.cos(i / 10 * TAU) * r * 1.08, y1 + 0.5, z + Math.sin(i / 10 * TAU) * r * 1.08, -i / 10 * TAU);
  p.add(K.roof, uvs(cy(0.03, r * 1.2, h, 24, 8), Math.max(1, Math.round(r * 1.8)), 2), '#fff', x, y1 + 0.42 + h / 2, z);
  p.add(K.matte, new THREE.TorusGeometry(r * 1.17, 0.09, 8, 36).rotateX(Math.PI / 2), (a, b, c, n) => blend('#8fa2dc', '#f6f9ff', ease(-0.2, 0.7, n)), x, y1 + 0.46, z); p.add(K.gold, cy(0.02, 0.03, 1.1, 6), '#f0bd62', x, y1 + h + 0.8, z);
  if (flag) p.add(K.cloth, new THREE.PlaneGeometry(1.1, 0.4, 8, 1), '#c81626', x + 0.4, y1 + h + 1.1, z - 0.4, Math.PI / 4);
};
const hallScene = (K, group, anim) => stageAt(group)((p, g) => {
  p.add(K.paper, bx(11.6, 9.8, 0.4), '#fff', 5.4, 32.5, -0.2); p.add(K.paper, bx(0.4, 9.8, 9.6), '#fff', -0.2, 32.5, 4.4);
  for (const [y, h, d, c, m] of [[30.1, 0.2, 0.12, '#17121b', K.glossy], [30.95, 0.07, 0.1, '#f0bd62', K.gold], [36.9, 0.1, 0.24, '#f0bd62', K.gold], [37.2, 0.5, 0.36, '#17121b', K.glossy], [37.5, 0.1, 0.46, '#f0bd62', K.gold]]) { p.add(m, bx(11.6, h, d), c, 5.4, y, d / 2); p.add(m, bx(d, h, 9.4), c, d / 2, y, 4.5); }
  for (let i = 0; i < 12; i++) p.add(K.glossy, bx(0.72, 0.62, 0.05), '#1c1420', 0.6 + i * 0.93, 30.5, 0.03); for (let i = 0; i < 10; i++) p.add(K.glossy, bx(0.05, 0.62, 0.72), '#1c1420', 0.03, 30.5, 0.5 + i * 0.9);
  const post = (x, z) => { p.add(K.gold, cy(0.12, 0.12, 6, 9), '#c98a34', x, 33.5, z); for (let i = 0; i < 3; i++) p.push(K.gold, dye(tube(Array.from({ length: 26 }, (_, k) => [x + Math.cos(k * 0.62 + i * 2.1) * 0.13, 30.7 + k * 0.224, z + Math.sin(k * 0.62 + i * 2.1) * 0.13]), 0.03, 60), '#ffd98c')); p.add(K.gold, ln([[0.12, 0], [0.16, 0.1], [0.28, 0.32], [0.3, 0.42], [0, 0.42]], 12), '#ffcf7a', x, 36.35, z); p.add(K.gold, ln([[0.3, 0], [0.3, 0.12], [0.2, 0.2], [0.24, 0.34], [0.13, 0.5]], 12), '#ffcf7a', x, 30, z); };
  for (const x of [1.83, 9.15, 10.85]) post(x, 0.14); for (const z of [2.25, 4.5, 6.75, 8.9]) post(0.14, z); post(0.16, 0.16);
  // 大鏡
  const glass = new THREE.CircleGeometry(1, 64).scale(1.75, 2.4, 1).translate(5.5, 33.3, 0.06), magic = new THREE.Mesh(glass, lit(phys({ color: '#04050a', roughness: 0.03, metalness: 0.6 }), { decl: HALL, glow: `
    vec2 e = (vL.xy - vec2(5.5, 33.3)) / vec2(1.75, 2.4); float d = length(e), rp = sin(d * 24. - uT * 5.) * exp(-d * 1.4) * uMagic; vec3 I = normalize(vL - uCamL); vec3 c = hall(vL + vec3(0., 0., .03), normalize(vec3(I.x + rp * .05, I.y + rp * .05, -I.z)));
    vec2 q = e + e / max(d, .1) * rp * .05; vec3 n = mix(vec3(.05, .1, .3), vec3(.32, .42, .8), smoothstep(.9, -.7, q.y)); float m = length(q - vec2(.28, .42)); n += vec3(.8, .9, 1.) * (smoothstep(.17, .15, m) + .4 * exp(-m * 3.)); n += vec3(.8, .9, 1.) * step(.985, h13(floor(vec3(q * 24. + vec2(0., uT * .9), 1.)))) * .8;
    for (int i = 0; i < 7; i++) { float k = float(i), x = q.x + .86 - k * .29, h = .1 + .45 * h13(vec3(k, 2., 5.)), w = (h - q.y) * .17; n = mix(n, vec3(.006, .01, .03), step(abs(x) + .02 * sin(q.y * 40.), w) * step(q.y, h)); } n = mix(n, vec3(.75, .82, 1.) * .5, smoothstep(-.62, -.7, q.y + .04 * sin(q.x * 7.)));
    totalEmissiveRadiance += mix(c * .95 + vec3(.012, .016, .03), n * (.9 + rp * .5), uMagic * .92) + vec3(.4, .55, 1.) * smoothstep(.8, 1., d) * .12;` })); g.add(magic);
  const oval = (s, d, z) => Array.from({ length: 48 }, (_, i) => [5.5 + Math.cos(i / 48 * TAU) * (1.75 + s), 33.3 + Math.sin(i / 48 * TAU) * (2.4 + s), z]);
  p.push(K.gold, dye(tube(oval(0.12, 0, 0.12), 0.13, 90, true), '#f0b858')); p.push(K.gold, dye(tube(oval(0.3, 0, 0.08), 0.05, 90, true), '#ffdf9a')); p.push(K.glossy, dye(tube(oval(0.23, 0, 0.09), 0.09, 90, true), '#17101a'));
  oval(0.24, 0, 0.17).forEach(([x, y, z], i) => { if (i % 2) p.add(K.gold, sp(0.07, 10, 8), '#ffe0a0', x, y, z); if (i % 6 === 0) p.add(K.gem, shard(0.075, 0.24), '#ff2040', x, y, z + 0.02, [Math.PI / 2, 0, 0]); });
  for (let i = -3; i <= 3; i++) p.add(K.gold, cy(0, 0.09, 0.62 - Math.abs(i) * 0.09, 6), '#ffd98c', 5.5 + i * 0.2, 36.22 - Math.abs(i) * 0.05, 0.14, [0, 0, -i * 0.17]); p.add(K.gem, shard(0.14, 0.4), '#ff1a3a', 5.5, 35.95, 0.3, [0.3, 0, 0]);
  for (const s of [-1, 1]) { p.push(K.cloth, dye(drape(5.5 + s * 2.05, 30.05, 36.7, s), (x, y, z) => blend('#b80f20', '#3a0410', 0.5 - (z - 0.17) * 6))); p.add(K.gold, tr(0.2, 0.045, 8, 18), '#ffcf7a', 5.5 + s * 2.22, 32.44, 0.2, [Math.PI / 2, 0, 0], [1.1, 1, 1]); p.push(K.gold, dye(limb([[5.5 + s * 2.2, 32.4, 0.32], [5.5 + s * 2.32, 32, 0.34], [5.5 + s * 2.3, 31.6, 0.32]], 0.03, 0.06, 6, 6, 0.3), '#ffcf7a')); }
  p.add(K.gold, bx(6.6, 0.1, 0.14), '#ffcf7a', 5.5, 36.72, 0.16);
  // 雪の降る細窓
  const panes = []; for (const z of [1.125, 3.375, 5.625, 7.875]) { panes.push(new THREE.ShapeGeometry(arch(0.585, 31.1, 34.6, 36.2), 10).rotateY(Math.PI / 2).translate(0.035, 0, z)); const s = arch(0.62, 31.06, 34.6, 36.26).getPoints(10).map((q) => [0.07, q.y, z + q.x]); p.push(K.gold, dye(tube(s, 0.05, 70, true), '#f0bd62')); p.add(K.glossy, bx(0.3, 0.09, 1.4), '#1c1420', 0.14, 31, z); p.add(K.matte, bx(0.22, 0.05, 1.1), '#e9effd', 0.14, 31.07, z); }
  g.add(veil(mergeGeometries(panes), `void main(){ float y = (w.y - 31.) / 5.2; vec3 c = mix(vec3(.3, .42, .86), vec3(.05, .09, .3), y); c += vec3(.5, .6, 1.) * .35 * exp(-pow(abs(w.z - 5.) * .4, 2.) - pow(abs(w.y - 34.6) * .6, 2.)); for (int i = 0; i < 3; i++) { float k = 5. + float(i) * 3.; vec2 q = vec2(w.z * k + sin(uT * .6 + w.y * 2. + k) * .4, w.y * k + uT * (1.6 + k * .12)); vec2 f = fract(q) - .5; float h = h13(vec3(floor(q), k)); c += vec3(.9, .95, 1.) * step(.62, h) * smoothstep(.2, .06, length(f + (h - .8) * .8)); }
    vec2 r = vec2(w.z * 2.4 + w.y * 1.4, w.z * 2.4 - w.y * 1.4); vec2 f = abs(fract(r) - .5); c = mix(c, vec3(.01), smoothstep(.45, .47, max(f.x, f.y))); gl_FragColor = vec4(c, 1.); }`, {}, false));
  // 燭台
  for (const [x, y, z] of FLAMES.slice(0, 7)) { const a = z < 1 && x > 0.5, d = a ? [0, 0, -0.45] : [-0.45, 0, 0]; p.push(K.gold, dye(limb([[x + d[0], y - 0.55, z + d[2]], [x + d[0] * 0.5, y - 0.66, z + d[2] * 0.5], [x, y - 0.36, z]], 0.045, 0.03, 8, 6, 0), '#f0bd62')); p.add(K.gold, sp(0.13, 10, 8), '#ffcf7a', x + d[0], y - 0.5, z + d[2]); p.add(K.gold, cy(0.1, 0.05, 0.06, 12), '#ffcf7a', x, y - 0.33, z); candle(p, K, x, y - 0.32, z, 0.22); }
  for (const [x, y, z] of FLAMES.slice(7)) { p.add(K.gold, bx(1.04, 0.05, 1.04), '#f0bd62', x, 31.08, z); p.add(K.gold, bx(1.04, 0.05, 1.04), '#c98a34', x, 30.06, z); p.add(K.gold, ln([[0.26, 0], [0.24, 0.06], [0.06, 0.12], [0.04, 0.36], [0.1, 0.4], [0.09, 0.44], [0, 0.44]], 14), '#ffcf7a', x, 31.1, z); candle(p, K, x, y - 0.24, z, 0.14); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78, u = Math.cos(a) * 0.3, v = Math.sin(a) * 0.3; p.push(K.gold, dye(limb([[x, 31.3, z], [x + u * 0.7, 31.26, z + v * 0.7], [x + u, 31.42, z + v]], 0.025, 0.02, 6, 5, 0), '#f0bd62')); candle(p, K, x + u, 31.42, z + v, 0.14); } }
  const lamp = [4.6, 36.2, 4.6]; p.add(K.gold, tr(0.95, 0.05, 8, 40), '#f0bd62', ...lamp, [Math.PI / 2, 0, 0]); p.add(K.gold, tr(0.5, 0.04, 8, 30), '#f0bd62', lamp[0], lamp[1] + 0.5, lamp[2], [Math.PI / 2, 0, 0]); p.add(K.gold, cy(0.02, 0.02, 5, 6), '#c98a34', lamp[0], lamp[1] + 2.5, lamp[2]); p.add(K.gem, shard(0.13, 0.5), '#ff2444', lamp[0], lamp[1] + 0.1, lamp[2], [Math.PI, 0, 0]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, x = lamp[0] + Math.cos(a) * 0.95, z = lamp[2] + Math.sin(a) * 0.95; candle(p, K, x, lamp[1] + 0.05, z, 0.2); p.push(K.gold, dye(tube([[x, lamp[1], z], [lamp[0] + Math.cos(a) * 0.6, lamp[1] + 0.35, lamp[2] + Math.sin(a) * 0.6], [lamp[0], lamp[1] + 1.4, lamp[2]]], 0.015, 10), '#c98a34')); p.add(K.gem, shard(0.035, 0.16), '#e9f6ff', x, lamp[1] - 0.06, z, [Math.PI, 0, 0]); }
  g.add(halos([...FLAMES.map(([x, y, z]) => [x + 0.06, y + 0.06, z + 0.06, 1.9, '#ff9a3c', 0.36]), [lamp[0], lamp[1] + 0.2, lamp[2], 4.6, '#ff9a3c', 0.34], [5.5, 33.3, 0.5, 6.5, '#7fa0ff', 0.07]]));
  // 塔の外側
  for (const x of [6.9, 9.4]) { p.add(K.cloth, new THREE.PlaneGeometry(1.25, 5, 6, 10), (a, b) => (Math.abs(a) > 0.52 || b < -2.3 ? '#e2a54c' : Math.hypot(a, (b - 0.8) * 0.9) < 0.34 ? '#fff2dc' : '#a50f1e'), x, 26.4, 9.12); p.add(K.gold, cy(0.04, 0.04, 1.6, 8), '#f0bd62', x, 28.95, 9.16, [0, 0, Math.PI / 2]); }
  for (const z of [2.2, 5.4]) { p.add(K.cloth, new THREE.PlaneGeometry(1.25, 5, 6, 10), (a, b) => (Math.abs(a) > 0.52 || b < -2.3 ? '#e2a54c' : Math.hypot(a, (b - 0.8) * 0.9) < 0.34 ? '#fff2dc' : '#a50f1e'), 11.12, 26.4, z, Math.PI / 2); p.add(K.gold, cy(0.04, 0.04, 1.6, 8), '#f0bd62', 11.16, 28.95, z, [Math.PI / 2, 0, 0]); }
  p.add(K.glossy, bx(0.3, 0.34, 9.3), '#1a141f', 11.06, 29.7, 4.5); p.add(K.gold, bx(0.34, 0.06, 9.3), '#f0bd62', 11.08, 29.5, 4.5); p.add(K.glossy, bx(6.1, 0.34, 0.3), '#1a141f', 8.05, 29.7, 9.06); p.add(K.gold, bx(6.1, 0.06, 0.34), '#f0bd62', 8.05, 29.5, 9.08);
  tower(p, K, -4.5, 3.4, 1.7, 12, 31.4, 4.6, true); tower(p, K, -9.4, 5.6, 1.35, 12, 28.6, 3.8, true); tower(p, K, -6.6, 9.8, 1, 12, 27.4, 3, false); tower(p, K, 13.6, -1.2, 1.6, 10, 27.2, 4.4, true); tower(p, K, 17.6, -3.4, 1.2, 8, 23.4, 3.4, false); p.push(K.brick, dye(uvs(bx(9, 12, 1), 2.25, 3), '#8f88a8').translate(-5, 19, 6.4));
});

// ---- 1 黒い森 ----
const tree = (p, K, r, x, z, h, R, twigs = 6) => {
  const y = land(x, z) - 0.7, s = () => (r() - 0.5) * 2, pts = [[x, y, z]]; for (let k = 1; k <= 5; k++) pts.push([x + s() * 0.32 * k, y + h * k / 5, z + s() * 0.32 * k]);
  p.push(K.bark, dye(limb(pts, R, R * 0.3, 16, 8, 0.2, 2.4), BARK)); const c = new THREE.CatmullRomCurve3(pts.map((q) => new V3(...q)));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(), e = R * (2.4 + r() * 1.6); p.push(K.bark, dye(limb([[x, y + R * 2.6, z], [x + Math.cos(a) * R * 1.3, y + R * 1.3, z + Math.sin(a) * R * 1.3], [x + Math.cos(a) * e, y + 0.5, z + Math.sin(a) * e]], R * 0.5, R * 0.1, 6, 5), BARK)); }
  for (let i = 0; i < twigs; i++) { const q = c.getPoint(0.42 + 0.56 * i / twigs), a = i * 2.4 + r(), l = h * (0.2 + 0.18 * r()), d = [Math.cos(a), Math.sin(a)]; p.push(K.bark, dye(limb([[q.x, q.y, q.z], [q.x + d[0] * l * 0.4, q.y + l * 0.1, q.z + d[1] * l * 0.4], [q.x + d[0] * l * 0.75, q.y + l * (0.45 + s() * 0.2), q.z + d[1] * l * 0.75], [q.x + d[0] * l * (1 + s() * 0.2), q.y + l * 0.5, q.z + d[1] * l]], R * 0.3, 0.025, 8, 5, 0.2), BARK)); }
};
const toadstool = (p, K, x, y, z, s, a = 0) => p.put((q) => { q.add(K.matte, ln([[0.13, 0], [0.09, 0.2], [0.075, 0.42], [0, 0.42]], 10), '#f6ead8'); q.add(K.glossy, ln([[0.05, 0.36], [0.4, 0.4], [0.37, 0.52], [0.22, 0.66], [0, 0.72]], 16), '#c30f1e'); for (let i = 0; i < 9; i++) { const b = i * 2.4, k = i < 1 ? 0 : i < 4 ? 0.17 : 0.31; q.add(K.matte, sp(0.05, 7, 5), '#fff6ec', Math.cos(b) * k, i < 1 ? 0.71 : i < 4 ? 0.67 : 0.55, Math.sin(b) * k, 0, [1, 0.6, 1]); } }, x, y, z, [Math.sin(a) * 0.2, a, Math.cos(a) * 0.2], s);
const watchers = (group, anim, list) => {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 14), new THREE.MeshBasicMaterial({ fog: false }), list.length * 4), S = list.map(() => 1), P = new V3(), W = new V3(), Q = new V3(); m.userData.fx = true; m.frustumCulled = false; const X = new V3(1, 0, -1).normalize(), N = new V3(1, 0.98, 1).normalize();
  list.forEach(([, , , , c], i) => { for (let k = 0; k < 4; k++) m.setColorAt(i * 4 + k, k % 2 ? col('#050308') : col(c || '#ffc23a', 2.2)); }); group.add(m);
  anim.push((t) => { const b = U.uBallL.value; list.forEach(([x, y, z, s], i) => { const near = Math.hypot(b.x - x, b.y - y, b.z - z) < 5.2, blink = Math.sin(t * 0.9 + i * 2.7) > 0.985; S[i] += ((near || blink ? 0.03 : 1) - S[i]) * 0.2; for (let e = 0; e < 2; e++) { P.set(x, y, z).addScaledVector(X, (e - 0.5) * s * 1.35); M4.compose(P, FACE, W.set(s, s * 0.8 * S[i], s)); m.setMatrixAt(i * 4 + e * 2, M4); Q.copy(b).sub(P); const k = clamp(Q.dot(X) * 0.05, -0.2, 0.2); M4.compose(P.addScaledVector(N, 0.03).addScaledVector(X, k * s), FACE, W.set(s * 0.26, s * 0.7 * S[i], s)); m.setMatrixAt(i * 4 + e * 2 + 1, M4); } }); m.instanceMatrix.needsUpdate = true; });
};
const forestScene = (K, group, anim, L) => stageAt(group)((p, g) => {
  const r = rng(31), near = (x, z) => { let d = 99; for (const q of L.path) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z)); return d; };
  for (const [x, z, h, R] of [[-14, 14.6, 13, 0.62], [-10.4, 12.4, 14, 0.55], [-6.4, 11.6, 13, 0.5], [-3, 11, 12, 0.42], [-16.4, 18, 14, 0.7], [-13.4, 21.4, 11, 0.42], [-15.4, 25.4, 13, 0.6], [-14, 29.6, 12, 0.5], [-18.6, 22, 14, 0.7], [-20, 28, 13, 0.7], [-17.4, 33, 12, 0.6], [-12.6, 34.6, 9.5, 0.45], [-20, 14, 15, 0.8], [-9, 8.6, 13, 0.5], [0.4, 12.6, 11, 0.36], [2.6, 22.6, 13, 0.55], [-0.6, 24.4, 11.5, 0.42], [5.8, 21, 13, 0.5], [-24, 24, 15, 0.8], [-22, 34, 13, 0.7], [-15.6, 39, 9, 0.5], [-10, 39.4, 6.5, 0.36]]) tree(p, K, r, x, z, h, R);
  // うろのある巨木
  { const x = -12.8, z = 17.4, y = land(x, z) - 1; p.push(K.bark, dye(limb([[x, y, z], [x + 0.3, y + 3, z], [x - 0.2, y + 7, z - 0.3], [x - 1, y + 12, z - 0.2], [x - 0.4, y + 16, z - 1]], 1.75, 0.8, 22, 16, 0.13, 1.6), BARK)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, e = 3.4 + r() * 1.6; p.push(K.bark, dye(limb([[x, y + 4, z], [x + Math.cos(a) * 1.7, y + 2.4, z + Math.sin(a) * 1.7], [x + Math.cos(a) * e, y + 1.2, z + Math.sin(a) * e]], 0.75, 0.12, 8, 7), BARK)); }
    for (let i = 0; i < 5; i++) { const a = i * 1.7 + 0.4; p.push(K.bark, dye(limb([[x - 0.6, y + 9 + i * 1.2, z], [x + Math.cos(a) * 2, y + 10.4 + i, z + Math.sin(a) * 2], [x + Math.cos(a) * 3.6, y + 10.2 + i, z + Math.sin(a) * 3.6], [x + Math.cos(a) * 4.6, y + 11.6 + i, z + Math.sin(a) * 4.6]], 0.45, 0.05, 10, 7), BARK)); }
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 24).scale(0.62, 0.95, 1), new THREE.MeshBasicMaterial({ color: '#020104' })); hole.quaternion.copy(FACE); hole.position.set(x + 1.5, 28.7, z + 1.35); g.add(hole); L.hole = [x + 1.6, 28.8, z + 1.45]; p.push(K.bark, dye(tube(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, q = new V3(Math.cos(a) * 0.7, Math.sin(a) * 1.03, 0).applyQuaternion(FACE); return [x + 1.5 + q.x, 28.7 + q.y, z + 1.35 + q.z]; }), 0.13, 40, true), BARK)); }
  // 根の橋を支える太い根
  const way = L.root.map((q) => new V3(q[0], q[1], q[2])), C = new THREE.CatmullRomCurve3(way), side = (u, d, h) => { const a = C.getPoint(u), t = C.getTangent(u); return [a.x - t.z * d, a.y + h, a.z + t.x * d]; };
  for (const [d, h, w, q] of [[0.95, -0.42, 0.42, 1], [-0.95, -0.42, 0.42, 2], [0.2, -0.75, 0.6, 3], [-0.5, -0.85, 0.4, 4]]) p.push(K.bark, dye(limb(Array.from({ length: 22 }, (_, i) => side(i / 21, d + 0.18 * Math.sin(i * 1.3 + q * 2), h + 0.12 * Math.sin(i * 1.9 + q))), w, w * 0.8, 70, 8, 0.16, 1), snowy('#54423f', '#2a2024', 0.7)));
  for (let i = 0; i < 13; i++) { const u = 0.06 + i / 13 * 0.9, a = side(u, i % 2 ? 0.8 : -0.8, -0.6), y = land(a[0], a[2]) - 0.5, o = i % 2 ? 1 : -1; p.push(K.bark, dye(limb([a, [a[0] + o * 0.5, mix(a[1], y, 0.4), a[2] + 0.5], [a[0] - o * 0.3, mix(a[1], y, 0.75), a[2] + 0.9], [a[0] + o * 0.9 * r(), y, a[2] + 0.6 + r()]], 0.36, 0.16, 12, 7, 0.2), snowy('#4a3a3a', '#241c22', 0.7))); }
  // 下草・切り株・雪の岩・赤いきのこ
  for (let i = 0; i < 150; i++) { const x = mix(-24, 7, r()), z = mix(9, 44, r()), y = land(x, z), d = near(x, z); if (d < 2.1) continue; const k = r(); if (k < 0.45) boulder(p, K, r, x, y, z, 0.3 + r() * 0.7); else if (k < 0.7) toadstool(p, K, x, y - 0.05, z, 0.7 + r() * 1.3, r() * 6); else if (k < 0.85) { p.add(K.bark, cy(0.32, 0.46, 0.7, 9), snowy('#3a2f34', '#1d181f', 2), x, y + 0.2, z); p.add(K.matte, cy(0.34, 0.33, 0.12, 9), '#eef3ff', x, y + 0.6, z); } else for (let j = 0; j < 7; j++) { const a = j * 0.9 + r(); p.push(K.bark, dye(limb([[x, y - 0.1, z], [x + Math.cos(a) * 0.4, y + 0.7, z + Math.sin(a) * 0.4], [x + Math.cos(a) * 1.1, y + 0.5 + r() * 0.8, z + Math.sin(a) * 1.1]], 0.05, 0.012, 6, 4, 0), BARK)); } }
  for (const [x, z, s] of [[-10.4, 27.6, 1.3], [-9.6, 27.8, 0.9], [-4.2, 27.7, 1.2], [-2.3, 25.4, 1.1], [-2.4, 23.9, 0.8], [-11.9, 26.8, 1]]) toadstool(p, K, x, 24.4, z, s * 1.2, x);
  watchers(g, anim, [[...L.hole, 0.42, '#ff8a2a'], [-14.4, 29.4, 16.2, 0.26], [-9.6, 28.2, 13.8, 0.24], [-6.8, 29.8, 13, 0.2, '#ff5a3a'], [-4.4, 27.6, 12.8, 0.22], [-14.6, 27.4, 24.4, 0.24], [-14.2, 29, 28, 0.26, '#ff5a3a'], [-12.7, 26.2, 31.4, 0.2], [-10.6, 25, 34.4, 0.22], [1.4, 25.6, 22.6, 0.24], [-0.2, 26.6, 23.6, 0.18, '#ff5a3a'], [4.6, 25.2, 21.6, 0.22], [2.4, 28.2, 21.8, 0.2], [-1.8, 26.6, 13.4, 0.2]].map((e) => (e.length > 5 ? [e[0], e[1], e[2], e[3], e[4]] : e)));
  // 玉が近づくと逃げる影
  for (const [x, z, a] of [[-10.6, 18.9, 0.6], [-4.4, 18.6, 0], [-12, 28.4, 1], [3.4, 26.8, 0.4]]) { const q = new Pile(), h = new THREE.Group(), y = land(x, z); q.add(K.matte, sp(0.3, 12, 9), '#1a1626', 0, 0.3, 0, 0, [1.3, 1, 0.9]); q.add(K.matte, sp(0.19, 10, 8), '#1a1626', 0.42, 0.55, 0); for (const s of [-1, 1]) q.add(K.matte, sp(0.09, 8, 6), '#241e34', 0.32, 0.92, 0.09 * s, [0, 0, 0.35], [0.7, 3.4, 0.5]); q.add(K.matte, sp(0.12, 8, 6), '#e9effd', -0.42, 0.36, 0); q.add(K.glow, sp(0.035, 6, 5), col('#ffd27a', 2), 0.56, 0.6, 0.12); q.pour(h); h.position.set(x, y, z); h.rotation.y = a; g.add(h); let k = 0;
    anim.push((t) => { const b = U.uBallL.value, d = Math.hypot(b.x - x, b.y - y, b.z - z); k = clamp(k + (d < 5.6 ? 0.016 : -0.006)); h.position.set(x - k * 5, y + Math.abs(Math.sin(k * 14)) * 0.8, z - k * 4); h.rotation.y = mix(a, 2.6, ease(0, 0.1, k)); h.visible = k < 0.98; }); }
  g.add(shafts([[-11, 21, 17, 1.5, 17, 0.5], [-8.4, 21, 16.4, 0.9, 17, 0.52], [-5, 21, 19, 1.9, 17, 0.48], [-13, 21, 25, 1.4, 16, 0.5], [-7.6, 21, 29.4, 1.1, 16, 0.5], [-1, 19.5, 27, 1.6, 16, 0.5], [3.6, 18.5, 25, 1, 16, 0.52]], '#9fc0ff', 0.3));
  g.add(mist(-9, 23.8, 17, 22, 15, '#8fa8e6', 0.5), mist(-7, 22.6, 33, 26, 15, '#7f98d8', 0.55), mist(4, 20.2, 26, 16, 16, '#7f98d8', 0.45));
});

// ---- 2 七人の家 ----
const heart = (s) => { const h = new THREE.Shape(); h.moveTo(0, -0.5 * s); h.bezierCurveTo(-0.9 * s, 0.1 * s, -0.45 * s, 0.75 * s, 0, 0.3 * s); h.bezierCurveTo(0.45 * s, 0.75 * s, 0.9 * s, 0.1 * s, 0, -0.5 * s); return h; };
const cut = (s, d = 0.08) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
const TIMBER = '#1d1318', RED = '#a5101d', IVORY = '#f1e7d4';
const pane = (p, K, x, y, z, w, h, turn = 0, shut = true) => p.put((q) => {
  q.add(K.glow, new THREE.PlaneGeometry(w, h), (a, b) => col('#ffae52', 1.05 + 0.9 * (0.5 - b / h)), 0, 0, 0.02); q.add(K.wood, bx(0.05, h, 0.06), TIMBER, 0, 0, 0.05); q.add(K.wood, bx(w, 0.05, 0.06), TIMBER, 0, h * 0.12, 0.05);
  for (const s of [-1, 1]) { q.add(K.wood, bx(0.09, h + 0.2, 0.12), TIMBER, s * (w / 2 + 0.04), 0, 0.04); q.add(K.wood, bx(w + 0.26, 0.1, 0.16), TIMBER, 0, s * (h / 2 + 0.05), 0.05); if (shut) { q.add(K.matte, bx(w * 0.44, h + 0.08, 0.06), RED, s * (w * 0.74 + 0.1), 0, 0.06); q.add(K.matte, cut(heart(w * 0.26), 0.02), IVORY, s * (w * 0.74 + 0.1), h * 0.12, 0.09); } }
  q.add(K.plaster, bx(w + 0.4, 0.09, 0.24), '#eef3ff', 0, -h / 2 + 0.02, 0.1);
}, x, y, z, turn);
// 地面の格子にぴたりと沿う布。光のにじみを描く
const patch = (x0, z0, w, d, lift = 0.1) => { const q = new THREE.PlaneGeometry(w, d, w, d).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, land(Math.round(a.getX(i)), Math.round(a.getZ(i))) + lift); return q; };
const lantern = (p, K, x, y, z, h, arm = 0.5) => { p.add(K.wood, cy(0.06, 0.09, h, 8), TIMBER, x, y + h / 2, z); p.add(K.wood, bx(arm, 0.07, 0.07), TIMBER, x + arm / 2, y + h - 0.1, z); p.add(K.gold, cy(0.02, 0.17, 0.14, 8), '#6b4a22', x + arm, y + h - 0.2, z); p.add(K.glow, cy(0.1, 0.13, 0.26, 8), col('#ffb048', 2.4), x + arm, y + h - 0.4, z); p.add(K.gold, cy(0.15, 0.15, 0.05, 8), '#6b4a22', x + arm, y + h - 0.55, z); return [x + arm, y + h - 0.4, z]; };
const homeScene = (K, group, anim) => stageAt(group)((p, g) => {
  const r = rng(53), T = (w, h, d, x, y, z, a = 0) => p.add(K.wood, bx(w, h, d), TIMBER, x, y, z, a), s = new THREE.Shape(); s.moveTo(-30.6, 11); s.lineTo(-19.4, 11); s.lineTo(-19.4, 17.3); s.lineTo(-25, 20.75); s.lineTo(-30.6, 17.3);
  p.push(K.plaster, dye(new THREE.ShapeGeometry(s).rotateY(Math.PI / 2).translate(21, 0, 0), IVORY));
  for (const z of [19.5, 22.2, 24.9, 27.6, 30.5]) T(0.16, 6.3, 0.26, 21.02, 14.2, z);
  for (const y of [12.4, 15, 17.3]) T(0.2, 0.26, 11.2, 21.03, y, 25); for (const [z, a] of [[20.8, 0.5], [23.6, -0.5], [26.2, 0.5]]) T(0.14, 2.7, 0.2, 21.02, 13.7, z, [a * 1.5, 0, 0]);
  for (const [z, h] of [[22.4, 1.7], [23.7, 2.6], [26.3, 2.6], [27.6, 1.7]]) T(0.14, h, 0.2, 21.02, 17.3 + h / 2, z);
  for (const [z, a] of [[27.95, 0.545], [22.1, -0.545]]) { p.add(K.wood, bx(0.24, 0.42, 7), RED, 21.2, 19.1, z, [a, 0, 0]); p.add(K.plaster, bx(0.5, 0.2, 7.1), '#eef3ff', 21.12, 19.42, z, [a, 0, 0]); }
  p.add(K.glow, new THREE.CircleGeometry(0.62, 28), col('#ffb657', 1.5), 21.06, 18.75, 25, Math.PI / 2); p.add(K.wood, tr(0.66, 0.09), TIMBER, 21.1, 18.75, 25, Math.PI / 2); T(0.08, 1.3, 0.07, 21.1, 18.75, 25); T(0.08, 0.07, 1.3, 21.1, 18.75, 25);
  for (const [z, y, w, h] of [[20.9, 16.15, 0.72, 0.8], [23.55, 16.15, 0.72, 0.8], [26.25, 16.15, 0.72, 0.8], [23.5, 13.75, 0.9, 1.1], [26.3, 13.75, 0.9, 1.1]]) pane(p, K, 21.06, y, z, w, h, Math.PI / 2);
  p.put((q) => { const d = arch(0.58, 0, 1.6, 2.1); q.add(K.wood, cut(d, 0.1), RED); q.add(K.wood, tr(0.6, 0.09, 6, 16, Math.PI), TIMBER, 0, 1.6, 0.1, 0, [1, 0.86, 1]); for (const e of [-1, 1]) q.add(K.wood, bx(0.14, 1.7, 0.2), TIMBER, e * 0.64, 0.8, 0.08); q.add(K.matte, cut(heart(0.5), 0.04), IVORY, 0, 1.3, 0.1); q.add(K.gold, sp(0.07, 8, 6), '#e8b04a', 0.36, 0.8, 0.16); }, 21.04, 12.9, 29.15, Math.PI / 2);
  // 寝台の並ぶ壁
  p.add(K.plaster, bx(12.3, 6.6, 0.1), IVORY, 14.85, 14.2, 30.3); T(12.4, 0.22, 0.2, 14.85, 17.35, 30.36);
  for (let i = 0; i < 7; i++) {
    const [x, y] = BED(i), c = x + 0.825, H = Math.min(1.1, 17.3 - y), body = y - 0.24 - 11.2, dark = i % 2, b = new THREE.Shape(); T(0.14, 17.3 - y + 0.3, 0.16, x - 0.05, (17.3 + y) / 2, 30.38);
    b.moveTo(-0.78, 0); b.lineTo(0.78, 0); b.lineTo(0.78, H * 0.62); b.quadraticCurveTo(0.6, H * 0.66, 0.5, H * 0.84); b.quadraticCurveTo(0, H * 1.12, -0.5, H * 0.84); b.quadraticCurveTo(-0.6, H * 0.66, -0.78, H * 0.62); const o = heart(H * 0.36); b.holes.push(new THREE.Path(o.getPoints(10).map((q) => new THREE.Vector2(q.x, q.y + H * 0.52))));
    p.add(K.glossy, cut(b, 0.12), dark ? '#17101a' : RED, c, y - 0.05, 30.38); p.add(K.cloth, sp(0.5, 16, 10), '#fbf6ee', c, y + 0.09, 30.86, 0, [1.25, 0.24, 0.42]);
    if (17.3 - y > 1.8) { const room = 17.2 - y - H; pane(p, K, c, y + H + 0.05 + room / 2, 30.36, 0.8, Math.min(0.95, room - 0.3), 0, false); }
    p.add(K.wood, bx(1.66, body, 3.44), dark ? '#2a1a22' : '#6e0f1a', c, 11.2 + body / 2, 32.24); p.add(K.matte, bx(1.24, Math.min(2.4, body - 0.5), 0.05), dark ? '#7d1220' : IVORY, c, y - 0.42 - Math.min(2.4, body - 0.5) / 2, 33.99);
    p.add(K.matte, cut(heart(0.62), 0.05), dark ? IVORY : RED, c, y - 0.86, 34); p.add(K.matte, cut(heart(0.3), 0.07), dark ? RED : '#1b1218', c, y - 0.86, 34);
    for (const e of [-1, 1]) { p.add(K.matte, limb([[0, -0.6, 0], [e * 0.1, -0.3, 0], [e * 0.36, 0.05, 0]], 0.035, 0.03, 6, 5, 0), dark ? IVORY : '#1b1218', c, y - 1.25, 34.03); p.add(K.matte, sp(0.12, 8, 6), dark ? IVORY : RED, c + e * 0.38, y - 1.14, 34.03, 0, [0.8, 1.3, 0.5]); p.add(K.glossy, cy(0.07, 0.09, 1, 8), dark ? '#17101a' : RED, x + (e > 0 ? 1.6 : 0.05), y + 0.2, 34.02); p.add(K.gold, sp(0.12, 10, 8), '#eab552', x + (e > 0 ? 1.6 : 0.05), y + 0.78, 34.02); }
  }
  // 雪の庭: 七つの皿と杯
  const tx = 14.6, tz = 38.6, ty = land(tx, tz) + 0.5; p.add(K.wood, bx(6.4, 0.16, 1.5), '#54303a', tx, ty + 0.8, tz); p.add(K.cloth, bx(6.5, 0.04, 0.62), '#f6f0e6', tx, ty + 0.9, tz); for (const e of [-1, 1]) T(0.2, 1.4, 1.2, tx + e * 2.5, ty + 0.1, tz);
  for (let i = 0; i < 7; i++) { const x = tx - 2.7 + i * 0.9, f = i % 2 ? 1 : -1, y = ty + 0.93; p.add(K.glossy, cy(0.24, 0.16, 0.05, 18), '#ffffff', x, y, tz + f * 0.4); p.add(K.glossy, sp(0.1, 10, 8), i % 3 ? '#c80f1e' : '#f6ecd2', x, y + 0.11, tz + f * 0.4); p.add(K.gold, cy(0.08, 0.05, 0.17, 10), '#d9a146', x + 0.3, y + 0.08, tz + f * 0.3); p.add(K.wood, cy(0.24, 0.27, 0.46, 12), i % 2 ? RED : '#2a1a22', x, ty + 0.2, tz + f * 1.15); p.add(K.plaster, cy(0.25, 0.25, 0.05, 12), '#eef3ff', x, ty + 0.45, tz + f * 1.15); }
  candle(p, K, tx - 0.45, ty + 0.92, tz, 0.3); candle(p, K, tx + 1.35, ty + 0.92, tz, 0.36);
  const L = [lantern(p, K, 21.4, 13.2, 34.5, 2.2), lantern(p, K, 25.6, land(26, 28) - 0.2, 28.4, 3, -0.6), lantern(p, K, 9.4, land(9, 37) - 0.2, 36.8, 2.8), lantern(p, K, 19.6, land(20, 37) - 0.2, 37.4, 2.6)];
  for (let i = 0; i < 22; i++) { const x = 5.6 + i * 0.8, z = 42.4 + Math.sin(i * 0.5) * 0.5, y = land(x, z); p.add(K.wood, bx(0.16, 1.3, 0.1), i % 2 ? '#2c1d26' : RED, x, y + 0.5, z); p.add(K.plaster, bx(0.2, 0.09, 0.16), '#eef3ff', x, y + 1.18, z); if (i % 3 === 0) T(2.4, 0.08, 0.06, x + 0.8, y + 0.7, z - 0.06); }
  for (let i = 0; i < 15; i++) { const k = i % 5, l = Math.floor(i / 5); p.add(K.wood, cy(0.17, 0.17, 1, 9), i % 3 ? '#6b4636' : '#8a5a42', 22, land(22, 21) + 0.2 + l * 0.3, 20 + k * 0.36 + (l % 2) * 0.18, [0, 0, Math.PI / 2]); } p.add(K.plaster, bx(1.1, 0.12, 2), '#eef3ff', 22, land(22, 21) + 1.02, 20.8);
  const sx = 24.4, sz = 22.6, sy = land(sx, sz); for (const e of [-0.36, 0.36]) p.push(K.glossy, dye(tube([[sx - 1.2, sy + 0.12, sz + e], [sx + 0.7, sy + 0.1, sz + e], [sx + 1.25, sy + 0.34, sz + e], [sx + 1.1, sy + 0.62, sz + e]], 0.05, 20), RED)); for (let i = 0; i < 4; i++) T(0.36, 0.07, 0.94, sx - 0.9 + i * 0.5, sy + 0.42, sz); p.add(K.cloth, sp(0.4, 12, 9), '#e9ddca', sx - 0.4, sy + 0.8, sz, 0, [1.3, 0.8, 0.9]);
  // 軒のつらら
  for (let i = 0; i < 46; i++) p.add(K.gem, cy(0.055, 0.004, 0.22 + r() * 0.5, 5), '#cfe2ff', 8.9 + i * 0.265, 17.12 - r() * 0.05, 30.72); for (let i = 0; i < 20; i++) { const z = 20.2 + i * 0.5, y = 20.6 - Math.abs(z - 25) * 0.605; p.add(K.gem, cy(0.05, 0.004, 0.25 + r() * 0.4, 5), '#cfe2ff', 21.36, y - 0.2, z); }
  g.add(veil(new THREE.PlaneGeometry(2.2, 5.4).translate(0, 2.7, 0).rotateY(Math.PI / 4).translate(15.6, 22.2, 27.2), 'void main(){ float k = u.y, x = (u.x - .5) * 2. + .45 * sin(k * 5. - uT * .8) * k, n = fbm(vec3(u.x * 3., k * 4. - uT * .7, uT * .15)), a = smoothstep(.2 + .7 * k, 0., abs(x)) * smoothstep(0., .1, k) * smoothstep(1., .4, k) * (.3 + n); gl_FragColor = vec4(mix(vec3(1., .72, .5), vec3(.74, .72, .86), smoothstep(0., .4, k)), a * .5); }', {}, false));
  g.add(veil(patch(21, 18, 7, 13), 'float beam(float z){ float d = (w.x - 21.) / 6., q = abs(w.z - z - d * .9) / (.5 + d * .7); return smoothstep(1., .8, q) * (1. - smoothstep(.25, 1., d)) * (.55 + .45 * step(.07, q)); } void main(){ float a = beam(23.5) + beam(26.3) + .7 * beam(29.2); gl_FragColor = vec4(vec3(1., .58, .22) * a * .55, 1.); }'));
  g.add(halos([...L.map((q) => [...q, 3.4, '#ff9a3c', 0.55]), [21.3, 13.8, 23.5, 3.4, '#ff9238', 0.4], [21.3, 13.8, 26.3, 3.4, '#ff9238', 0.4], [21.3, 18.75, 25, 3, '#ff9238', 0.42], [tx + 0.4, ty + 1.3, tz, 3.4, '#ff9a3c', 0.42], [19.9, 15.8, 30.6, 2.4, '#ff9238', 0.36], [18.1, 16, 30.6, 2.2, '#ff9238', 0.32]]));
});

// ---- 3 宝石の坑道 ----
const HUES = ['#e01530', '#f4f8ff', '#8fc4ff', '#c0102a', '#dfeaff', '#7a5cff', '#ffcf6a'];
const cluster = (p, K, r, x, y, z, s, c, n = 6) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.7, t = i ? 0.28 + r() * 0.42 : 0.06, h = s * (i ? 0.45 + r() * 0.5 : 1.15), R = s * (i ? 0.12 + r() * 0.07 : 0.2); p.add(K.gem, shard(R, h), (u, v) => blend(c, '#ffffff', clamp(v / h) * 0.3).multiplyScalar(0.55 + 0.6 * clamp(v / h)), x + Math.cos(a) * R * (i ? 1.5 : 0), y - 0.1, z + Math.sin(a) * R * (i ? 1.5 : 0), [Math.sin(a) * t, r() * 3, -Math.cos(a) * t]); } };
const miner = (p, K, x, y, z, a, i) => p.put((q) => {
  q.add(K.matte, ln([[0.3, 0], [0.33, 0.12], [0.27, 0.5], [0.16, 0.78], [0, 0.8]], 14), ['#7c1420', '#2a2030', '#d9cdb8'][i % 3]); q.add(K.matte, sp(0.19, 12, 9), '#d8a67e', 0, 0.94, 0); q.add(K.matte, sp(0.17, 10, 8), '#f3eee4', 0, 0.78, 0.13, 0, [1, 1.35, 0.6]); q.add(K.matte, cy(0.2, 0.21, 0.13, 14), '#3a2630', 0, 1.08, 0); q.add(K.matte, cy(0.25, 0.25, 0.03, 14), '#3a2630', 0, 1.02, 0.03);
  q.add(K.wood, cy(0.025, 0.025, 1, 6), '#7a5238', 0.3, 0.75, 0.05, [0, 0, -0.35]); q.add(K.gold, limb([[-0.28, -0.08, 0], [0, 0.05, 0], [0.28, -0.08, 0]], 0.045, 0.02, 8, 6, 0), '#9aa3b8', 0.47, 1.2, 0.05, [0, 0, -0.35]);
  q.add(K.glow, sp(0.09, 8, 8), col('#ffb84e', 2.6), -0.36, 0.42, 0.22); q.add(K.gold, tr(0.1, 0.018, 5, 12), '#5a4226', -0.36, 0.54, 0.22);
}, x, y, z, a, 1.15);
const mouth = (p, K, x, y, z, w, h, turn) => p.put((q) => {
  [1, 0.8, 0.62, 0.46, 0.33].forEach((k, i) => q.add(K.glow, cut(arch(w * k, 0, h * 0.7 * k, h * k), 0.01), col(['#0c0508', '#2a0f0a', '#6a2a10', '#c8601c', '#ffb054'][i], i > 3 ? 1.5 : 1), 0, (1 - k) * h * 0.16, 0.012 * i));
  for (const e of [-1, 1]) q.add(K.wood, bx(0.3, h, 0.34), '#5a3d3a', e * (w + 0.1), h / 2, 0.15, [0, 0, e * 0.06]); q.add(K.wood, bx(w * 2 + 1, 0.34, 0.4), '#6b4a40', 0, h + 0.05, 0.15);
}, x, y, z, turn);
// ---- 家の裏の崖（坑道の谷へ落ちる岩の段） ----
const cliffScene = (K, group, L) => stageAt(group)((p, g) => {
  const r = rng(47), at = (s, u) => [1 + 0.85 * s - 0.52 * u, 31 + 0.52 * s + 0.85 * u], near = (x, z) => { let d = 99; for (const q of L.path) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z)); return d; }, glow = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const [x, z] = at(1.2 + i * 2.1 + (r() - 0.5) * 0.7, -2.4 + j * 1.75 + (i % 2) * 0.8 + (r() - 0.5) * 0.6); if (near(x, z) < 2.3 || Math.hypot(x - 14, z - 39) < 3.2) continue; boulder(p, K, r, x, land(x, z) + 0.12, z, 0.7 + r() * 0.65, CRAG, 0.85); }
  for (let j = 0; j < 8; j++) { const u = -2.4 + j * 1.6, q = [-0.6, 0.9, 2.2, 3.6, 4.8 + r()].map((s, k) => { const [x, z] = at(s, u + Math.sin(k * 1.7 + j) * 0.5); return [x, land(x, z) + (k ? 0.42 - k * 0.06 : -0.3), z]; }); p.push(K.bark, dye(limb(q, 0.36, 0.05, 16, 7, 0.2, 2), snowy('#4a3a3a', '#241c22', 0.72))); }
  [[3, 1, 0], [4.6, 5, 2], [6.4, -0.6, 1], [6.8, 3.4, 5], [8.4, 6.6, 0], [2.6, 7.6, 2], [10.6, 1.8, 3]].forEach(([s, u, c], i) => { const [x, z] = at(s, u); if (near(x, z) < 1.6) return; const y = land(x, z); cluster(p, K, r, x, y + 0.2, z, 0.9 + (i % 3) * 0.3, HUES[c], 5); glow.push([x, y + 0.7, z, 2.6, HUES[c], 0.3]); });
  { const [x, z] = at(8.6, 3.6), y = land(x, z); mouth(p, K, x, y - 0.1, z, 0.8, 2, Math.PI / 4); glow.push([x + 0.4, y + 0.9, z + 0.4, 4.2, '#ff8a34', 0.42]); for (let i = 0; i < 6; i++) { const a = x + 0.5 + i * 0.4, b = z + 0.5 + i * 0.4; p.add(K.wood, bx(1.1, 0.1, 0.2), '#5b3f3a', a, land(a, b) + 0.12, b, Math.PI / 4); } }
  g.add(halos(glow), mist(6, 13.6, 39, 14, 14, '#8a7fc0', 0.35));
});
const mineScene = (K, group, anim) => stageAt(group)((p, g) => {
  const r = rng(91), ROCK = (x, y, z, n) => blend('#3d3a56', '#15131f', 0.55 - n * 0.4), wall = (x, y, z, R, f = 1) => p.add(K.stone, rock(r, R, f), ROCK, x, y, z, r() * 6);
  for (let i = 0; i < 9; i++) { const x = 26.6 + i * 1.62; wall(x, 15.2 + Math.sin(i * 1.9) * 1, 24.6, 2.1 + r() * 0.5, 1.1); wall(x, 11, 25.4, 2.2, 1.2); wall(x, 6.4, 26.4, 2.3, 1.3); }
  for (let i = 0; i < 8; i++) { const z = 35.6 + i * 1.7; wall(26.4, 9.4 + Math.sin(i * 2.3) * 1.2, z, 1.9 + r() * 0.5, 1.2); wall(27.4, 4.6, z, 2, 1.1); }
  for (const [x, z, R] of [[29.6, 46.4, 1.6], [32.4, 47.8, 1.8], [36.4, 48, 1.5], [40.2, 47, 1.7], [44.6, 44.6, 1.8], [45.6, 40.4, 1.5], [44.8, 36, 1.7], [40.6, 33.6, 1.2], [38.4, 41, 0.9], [37.6, 36, 0.8]]) wall(x, POND - 0.2, z, R, 0.6);
  // 岩棚と坑口
  p.add(K.wood, bx(12, 0.22, 1.3), '#4a3340', 33.6, 12.5, 27); for (let i = 0; i < 16; i++) p.add(K.wood, bx(0.08, 0.26, 1.4), '#251820', 27.9 + i * 0.77, 12.5, 27); for (const x of [28.4, 32, 36, 39.2]) p.add(K.wood, cy(0.14, 0.18, 9, 8), '#33232c', x, 8, 27.5);
  mouth(p, K, 30.4, 12.6, 26.5, 0.95, 2.5, 0.1); mouth(p, K, 28.5, 7.3, 42.5, 0.9, 2.3, Math.PI / 2 - 0.1);
  for (let i = 0; i < 7; i++) miner(p, K, 32.3 + i * 1.05, 12.62, 26.9 + (i % 2) * 0.25, 0.8 + Math.sin(i * 2.1) * 0.5, i);
  // 線路
  for (const e of [-0.34, 0.34]) p.add(K.gold, bx(9.4, 0.06, 0.07), '#b9c2d8', 33, 7.52, 37.6 + e); for (let i = 0; i < 15; i++) { const x = 28.7 + i * 0.62; if (x > 31.7 && x < 34.2) continue; p.add(K.wood, bx(0.24, 0.12, 1.15), '#5b3f3a', x, 7.42, 37.6); if (i % 3 === 0) for (const e of [-1, 1]) p.add(K.wood, cy(0.09, 0.12, 5.4, 7), '#3f2b30', x, 4.8, 37.6 + e * 0.5, [e * 0.09, 0, 0]); } for (const x of [28.6, 37.5]) p.add(K.wood, bx(0.3, 0.7, 1), '#7a1522', x, 7.7, 37.6);
  // 結晶
  for (const [x, y, z, s, c, n] of [[28.6, 12.4, 25.8, 2.6, 0, 7], [39.8, 11.8, 26.2, 3.2, 2, 8], [35.6, 14.8, 25.6, 1.8, 1, 6], [38, 15.6, 25, 1.7, 3, 6], [27.6, 10.4, 35.4, 2.4, 1, 7], [28.4, 9.4, 38.2, 2.7, 0, 8], [27.8, 10, 41, 1.9, 2, 6], [28.6, 6.4, 45, 2.4, 5, 7], [30.2, POND - 0.4, 35.6, 2.2, 2, 7], [30, POND - 0.4, 39.2, 1.7, 4, 6], [36.4, POND - 0.4, 34.6, 2.5, 0, 8], [37, POND - 0.4, 39.4, 1.9, 1, 7], [40.8, POND - 0.4, 36.6, 2.3, 2, 7], [33.6, POND - 0.4, 45.8, 2, 0, 7], [38.8, POND - 0.4, 45.4, 2.4, 1, 8], [42.8, POND - 0.4, 45.6, 1.7, 6, 6], [44.4, POND - 0.4, 39, 2.2, 3, 7], [40.8, 7.6, 30.6, 1.9, 6, 6], [36.2, 8.4, 29.4, 2.2, 2, 7], [30.2, 8.2, 29.6, 2, 0, 7]]) cluster(p, K, r, x, y, z, s, HUES[c], n);
  // 地底湖: 暗い水に宝石の色が縦に伸びる
  const lamps = [[28.4, 38.2, 0], [30.2, 35.6, 2], [36.4, 34.6, 0], [37, 39.4, 1], [40.8, 36.6, 2], [33.6, 45.8, 0], [38.8, 45.4, 1], [44.4, 39, 3], [30, 39.2, 2], [42.8, 45.6, 6]];
  g.add(veil(new THREE.PlaneGeometry(24, 27).rotateX(-Math.PI / 2).translate(37, POND, 37), `uniform vec3 P[${lamps.length}], C[${lamps.length}]; void main(){ float n = fbm(vec3(w.xz * 1.1, uT * .25)), m = vn(vec3(w.x * 3. - w.z * 3., (w.x + w.z) * .9, uT * .7)); vec3 c = vec3(.008, .012, .03) + vec3(.05, .07, .16) * pow(n, 3.); for (int i = 0; i < ${lamps.length}; i++) { vec2 d = w.xz - P[i].xz; float a = (d.x + d.y) * .707, b = (d.x - d.y) * .707 + (m - .5) * .9; c += C[i] * exp(-b * b * 2.2) * smoothstep(-.6, .4, a) * exp(-max(a, 0.) * .34) * (.35 + m); } gl_FragColor = vec4(c, .94); }`, { P: { value: lamps.map((q) => new V3(q[0], 0, q[1])) }, C: { value: lamps.map((q) => col(HUES[q[2]], 0.42)) } }, false));
  // 籠の綱と滑車
  p.push(K.gold, dye(tube([[41.4, 10.2, 42.6], [42.6, 15.4, 29], [44.2, 21, 14.6]], 0.035, 30), '#8f97ab')); for (const [x, y, z, h] of [[40.6, 3, 43.3, 7.4], [44.6, 13, 13.4, 8.2]]) { for (const e of [-0.9, 0.9]) p.add(K.wood, bx(0.22, h, 0.22), '#4c333a', x + e, y + h / 2, z - e * 0.2); p.add(K.wood, bx(2.4, 0.26, 0.26), '#6b4a40', x, y + h, z); p.add(K.gold, tr(0.42, 0.07, 6, 22), '#d8a24a', x + 0.3, y + h - 0.45, z, Math.PI / 2); }
  g.add(halos([[30.4, 13.6, 26.8, 5, '#ff8a34', 0.4], [28.7, 8.2, 42.5, 4.4, '#ff8a34', 0.38], ...Array.from({ length: 7 }, (_, i) => [32 + i * 1.05, 13.2, 27.2, 1.5, '#ffa040', 0.42]), [28.6, 14, 26, 4.4, '#ff2a48', 0.26], [39.8, 13.6, 26.4, 5.4, '#5a9cff', 0.28], [28.4, 10.8, 38.2, 4.6, '#ff2a48', 0.26], [36.4, 4.6, 34.6, 4, '#ff2a48', 0.22], [40.8, 4.4, 36.6, 4, '#5a9cff', 0.22], [33.6, 4.2, 45.8, 3.6, '#ff2a48', 0.22], [28.6, 7.6, 45, 4, '#7a5cff', 0.24]]));
  g.add(mist(36, POND + 0.9, 40, 24, 22, '#4a62c8', 0.35));
  // 宙に浮く光の粒
  const N = 160, a = new Float32Array(N * 3), h = new Float32Array(N); for (let i = 0; i < N; i++) { a.set([mix(27, 45, r()), mix(4, 15, r()), mix(26, 47, r())], i * 3); h[i] = r(); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setAttribute('h', new THREE.BufferAttribute(h, 1));
  const m = new THREE.Points(q, new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float h; uniform float uT; varying float k, c; void main(){ c = h; vec3 q = position + vec3(sin(uT * .4 + h * 40.), sin(uT * .3 + h * 90.), cos(uT * .35 + h * 60.)) * .5; k = pow(.5 + .5 * sin(uT * (1. + h) + h * 80.), 4.); vec4 e = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * e; gl_PointSize = 90. * (.4 + h) / -e.z * (.5 + k); }', fragmentShader: 'varying float k, c; void main(){ float d = length(gl_PointCoord - .5) * 2.; vec3 t = c < .4 ? vec3(1., .25, .3) : c < .75 ? vec3(.6, .8, 1.) : vec3(1., .85, .5); gl_FragColor = vec4(t * exp(-d * d * 6.) * k * 1.4, 1.); }' })); m.userData.fx = true; g.add(m);
});

// ---- 4 毒りんご ----
const appleScene = (K, group, anim) => stageAt(group)((p, g) => {
  const [ax, ay, az, R] = APPLE, r = rng(17), s = new THREE.SphereGeometry(1, 96, 72), a = s.attributes.position;
  for (let i = 0; i < a.count; i++) { const y = a.getY(i), th = Math.acos(clamp(y, -1, 1)), f = Math.atan2(a.getX(i), a.getZ(i)), w = R * (1 + 0.1 * Math.sin(th) * (0.6 + 0.4 * y) + 0.02 * Math.cos(f * 5) * (1 - y)); a.setXYZ(i, a.getX(i) * w, y * R * 0.96 - 1.15 * Math.exp(-((th / 0.36) ** 2)) + 0.7 * Math.exp(-(((Math.PI - th) / 0.34) ** 2)), a.getZ(i) * w); }
  s.computeVertexNormals(); s.translate(ax, ay, az);
  const skin = lit(phys({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }), { tint: `
vec3 q = vL - vec3(${ax}, ${ay}, ${az}); float t = atan(q.x, q.z), n = fbm(vec3(sin(t) * 7., q.y * .5, cos(t) * 7.)), e = smoothstep(-.12, .12, (q.x - q.z) * .7 - 1.1 + (fbm(q * 1.1) - .5) * 2.4 + (n - .5) * .8);
vec3 a = mix(vec3(.3, .0, .012), vec3(.86, .015, .03), smoothstep(.2, .75, n)); a = mix(a, vec3(.95, .5, .12), smoothstep(.62, .9, n) * .35 + .5 * smoothstep(2.4, 3.6, q.y));
vec3 b = mix(vec3(.96, .9, .72), vec3(.8, .84, .5), smoothstep(.3, .8, n) * .5); b = mix(b, vec3(.95, .35, .25), .35 * smoothstep(.6, .85, n)); diffuseColor.rgb = mix(a, b, e);
vec3 c = floor(q * 3.2), h = fract(q * 3.2) - .5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .86, .6), .75 * step(.55, h13(c)) * smoothstep(.13, .07, length(h)));
float ct = cos(t), st = sin(t), k = 1.35 + .7 * vn(vec3(st * 1.5, ct * 1.5, 3.)) + 2.3 * pow(vn(vec3(st * 4.6, ct * 4.6, 9.)), 3.4), u = length(q.xz) - k; if (q.y < 0.) u = 1.;
diffuseColor.rgb *= 1. - .55 * smoothstep(.26, .0, u); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.03, .006, .045), vec3(.2, .03, .26), smoothstep(-.2, -.02, u)), smoothstep(.03, -.03, u));`, glow: GLOSS.replace('* w * .6', '* w * .6 * smoothstep(.12, .4, diffuseColor.r)') });
  const apple = new THREE.Mesh(s, skin); apple.castShadow = apple.receiveShadow = true; g.add(apple);
  p.push(K.bark, dye(limb([[ax, ay + 2.2, az], [ax - 0.1, ay + 3.8, az - 0.1], [ax - 0.5, ay + 5.2, az - 0.3]], 0.17, 0.24, 12, 8, 0.1), '#2a1716')); { const l = new THREE.Shape(); l.moveTo(0, 0); l.quadraticCurveTo(0.9, 0.75, 2.2, 0.1); l.quadraticCurveTo(1, -0.6, 0, 0); const q = new THREE.ShapeGeometry(l, 14), b = q.attributes.position; for (let i = 0; i < b.count; i++) b.setZ(i, Math.sin(b.getX(i) * 1.4) * 0.35 - Math.abs(b.getY(i)) * 0.3); q.computeVertexNormals(); p.add(K.cloth, q, (x, y) => blend('#24503a', '#0c1f18', Math.abs(Math.sin(x * 6 + Math.abs(y) * 5)) * 0.6), ax - 0.1, ay + 3.9, az - 0.1, [-0.7, 0.75, 0.25]); }
  // 台を抱く黒い林檎の木
  const bough = (pts, r0, r1) => p.push(K.bark, dye(limb(pts, r0, r1, 18, 9, 0.18), BARK)), fruit = (x, y, z, s) => { p.add(K.apple, sp(s, 14, 10), (u, v, w) => (u - w > s * 0.5 ? '#f4e6c4' : '#c00d1c'), x, y, z, 0, [1.06, 0.95, 1.06]); p.add(K.bark, cy(0.02, 0.02, 0.24, 5), '#1a1014', x, y + s * 1.1, z); };
  bough([[46.4, 5, 13.2], [46.1, 9, 13.6], [46.9, 13, 13.4], [46.5, 17.1, 14.2]], 1.15, 0.7);
  for (const q of [[[46.6, 13, 13.4], [44.4, 15, 12.6], [42.6, 18, 11.4], [40.6, 21.4, 10.6]], [[46.6, 14, 13], [47.6, 17.4, 11.4], [49.6, 20.4, 10], [52.4, 22, 8.4]], [[42.8, 17.6, 11.6], [43.8, 20, 10.6], [44.2, 23, 9]], [[49, 19.6, 10.4], [49, 22, 9.6], [47.8, 24.4, 8.4]], [[46.5, 12, 13.4], [49, 13, 12.4], [52, 15.4, 10.6], [55.4, 16.6, 9.8]], [[52, 15.4, 10.6], [54, 18, 9.6], [57, 19.4, 8]], [[46.6, 16.8, 14], [48, 17, 13.4], [48.6, 16.7, 14.4]]]) bough(q, 0.42, 0.1);
  for (const q of [[42.4, 17, 11.8], [41.4, 19.6, 11.2], [44, 21.6, 10], [48.6, 18.2, 11], [50.4, 19.4, 9.9], [52.4, 14.7, 10.8], [54.4, 15.7, 10.2], [55.6, 18, 8.9], [49, 21, 10], [46.2, 22.8, 9]]) { p.push(K.bark, dye(limb([[q[0], q[1] + 1.2, q[2]], [q[0] + 0.2, q[1] + 0.8, q[2]], [q[0], q[1] + 0.3, q[2]]], 0.06, 0.03, 6, 5), BARK)); fruit(...q, 0.36 + r() * 0.14); }
  // 毒の櫛
  p.put((q) => { const c = new THREE.Shape(); c.moveTo(-1.7, 0); for (let i = 0; i < 13; i++) { const x = -1.7 + i * 0.262; c.lineTo(x + 0.03, -2.2 + 0.25 * Math.abs(i - 6) / 6); c.lineTo(x + 0.17, -2.2 + 0.25 * Math.abs(i - 6) / 6); c.lineTo(x + 0.2, 0); c.lineTo(x + 0.262, 0); } c.lineTo(1.7, 0.7); c.quadraticCurveTo(0.9, 1.9, 0, 1.9); c.quadraticCurveTo(-0.9, 1.9, -1.7, 0.7); q.add(K.glossy, cut(c, 0.16), '#17101a'); q.add(K.gold, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.66, 0.66], [-0.9, 1.6], [0, 1.88], [0.9, 1.6], [1.66, 0.66]].map((b) => new V3(b[0], b[1], 0.1))), 30, 0.07, 6), '#e8b04a'); q.add(K.gold, bx(3.4, 0.08, 0.22), '#e8b04a', 0, 0.12, 0.08); q.add(K.gem, sp(0.3, 8, 6), '#e01530', 0, 1.02, 0.14, 0, [1, 1.2, 0.5]); for (const e of [-1, 1]) { q.add(K.gem, sp(0.17, 7, 5), '#f4f8ff', e * 0.66, 0.84, 0.14, 0, [1, 1, 0.5]); q.add(K.gem, sp(0.12, 7, 5), '#e01530', e * 1.16, 0.58, 0.14, 0, [1, 1, 0.5]); } }, 46.7, 9.6, 21.2, [-0.18, Math.PI / 4, -0.22], 1.15);
  // 締め紐
  const lace = (pts, w) => { p.push(K.cloth, dye(tube(pts, w, 90).scale(1, 1, 1), RED)); for (const q of [pts[0], pts[pts.length - 1]]) p.add(K.gold, cy(0.07, 0.03, 0.5, 8), '#e8b04a', ...q); };
  lace(Array.from({ length: 30 }, (_, i) => { const k = i / 29, f = 2.6 + k * 9.6, w = R * 0.98 + 0.9 - k * 0.3; return [ax + Math.cos(f) * w, 9.3 - k * 1.3 + Math.sin(f * 2) * 0.3, az + Math.sin(f) * w]; }), 0.1);
  // 雪の上の三輪の赤い薔薇と花びら・黒檀の窓枠・針と糸
  const bxz = [52.2, 38], by = land(...bxz); for (const [dx, dz, s, t] of [[0, 0, 3.6, 0.4], [1.8, -0.9, 2.8, 2], [-1.5, 0.9, 2.6, 4]]) { const x = bxz[0] + dx, z = bxz[1] + dz, y = land(x, z); p.add(K.cloth, ROSE(6), (a, b, c) => blend('#4a030c', '#e01a2c', clamp(b * 2.1 + Math.hypot(a, c) * 1.5 - 0.12)), x, y - 0.1, z, [0.25, t, -0.2], s); for (let i = 0; i < 3; i++) { const a = t + i * 2.1; p.add(K.cloth, sp(0.3, 7, 4), (u, v, w, n) => (n > 0.3 ? '#dfe8fb' : '#1d3326'), x + Math.cos(a) * s * 0.24, y + 0.06, z + Math.sin(a) * s * 0.24, -a, [1.25, 0.16, 0.6]); } }
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 0.9 + r() * r() * 5, x = bxz[0] + Math.cos(a) * d, z = bxz[1] + Math.sin(a) * d * 0.8; p.add(K.cloth, sp(0.15, 6, 4), ['#c40d1d', '#e01e30', '#8c0814'][i % 3], x, land(x, z) + 0.07, z, [r() * 0.5, r() * 6, r() * 0.5], [1.1, 0.22, 0.75]); }
  p.put((q) => { for (const e of [-1, 1]) q.add(K.wood, bx(0.24, 3.4, 0.3), '#120c12', e * 1.3, 1.7, 0); for (const y of [0.1, 1.9, 3.35]) q.add(K.wood, bx(2.84, 0.24, 0.3), '#120c12', 0, y, 0); q.add(K.wood, bx(0.14, 3.3, 0.2), '#120c12', 0, 1.7, 0); q.add(K.plaster, bx(3.1, 0.16, 0.5), '#f4f7ff', 0, 3.54, 0); q.add(K.plaster, bx(2.6, 0.14, 0.4), '#f4f7ff', 0, 0.28, 0.02); }, 48.4, land(48.4, 36.4) - 0.2, 36.4, [-0.08, Math.PI / 4 + 0.15, 0.05]);
  p.add(K.gold, cy(0.012, 0.05, 2.6, 8), '#dfe6f4', bxz[0] + 2.7, by + 0.6, bxz[1] - 1.5, [0.9, 0.3, 0.7]); p.push(K.cloth, dye(tube([[54.2, by + 0.2, 37.4], [54.9, by + 0.5, 38.4], [53.9, by + 0.26, 39.6], [52.4, by + 0.3, 40.2], [51.2, by + 0.3, 39.8], [50.2, by + 0.4, 40.4]], 0.035, 50), RED));
  for (let i = 0; i < 46; i++) { const x = mix(41, 60, r()), z = mix(12, 38, r()), y = land(x, z); if (y > 9.4) continue; boulder(p, K, r, x, y, z, 0.4 + r() * 0.9, STONE, 0.8); }
  for (let i = 0; i < 26; i++) { const x = mix(44, 60, r()), z = mix(18, 37, r()), y = land(x, z); if (y < 9) fruit(x, y + 0.24, z, 0.24 + r() * 0.16); }
  g.add(mist(52, 8.6, 26, 20, 24, '#ff9a8c', 0.3), shafts([[46, 9, 14, 1.4, 17, 0.5], [50, 9, 11, 2, 17, 0.52], [55.4, 8, 13, 1.2, 17, 0.5]], '#ffc0a4', 0.24));
});

// ---- 5 山の朝 ----
// 薔薇: 外へ反る花びらを四重に。n は花びら1枚の刻み
const ROSE = (n = 2) => {
  const P = [], C = [], I = [];
  for (const [m, r0, r1, h, curl, l, a0] of [[5, 0.06, 0.25, 0.18, 0.07, 0.72, 0], [5, 0.05, 0.19, 0.27, 0.05, 0.88, 0.6], [4, 0.035, 0.125, 0.32, 0.028, 1, 0.2], [3, 0.012, 0.06, 0.35, 0.008, 0.8, 0.9]]) for (let i = 0; i < m; i++) {
    const o = P.length / 3; for (let b = 0; b <= n; b++) for (let c = 0; c <= n; c++) {
      const u = c / n * 2 - 1, v = b / n, a = a0 + (i + u * 0.66) / m * TAU, d = r0 + (r1 - r0) * v ** 0.7 + curl * v ** 4 * (1 - 0.5 * u * u) + (i % 2) * 0.01;
      P.push(Math.sin(a) * d, h * (v - 0.16 * u * u * v * v) - curl * 0.6 * v ** 4, Math.cos(a) * d); const k = l * (0.2 + 0.8 * v ** 1.4) * (1 - 0.16 * u * u); C.push(k, k, k);
      if (b < n && c < n) { const q = o + b * (n + 1) + c, w = q + n + 1; I.push(q, q + 1, w + 1, q, w + 1, w); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
// 樅の絵: 上半分は針の葉、下半分は雪。どちらも下端を抜いて、枝先のぎざぎざにする
const needles = () => canvasTex(256, (g, s) => {
  g.clearRect(0, 0, s, s); const r = rng(3), w = (x, f) => { for (const e of [-s, 0, s]) f(x + e); }; g.lineCap = 'round';
  g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, s, 88); for (let i = 0; i < 620; i++) { const y = r() * 104, l = 14 + r() * 22, e = (r() - 0.5) * 16, k = 80 + r() * 175 | 0; g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 1.6 + r() * 2; w(r() * s, (x) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + e, Math.min(125, y + l)); g.stroke(); }); }
  g.fillStyle = '#fff'; g.fillRect(0, 128, s, 88); for (let i = 0; i < 26; i++) { const q = 9 + r() * 13, y = 212 + r() * 12; w(r() * s, (x) => { g.beginPath(); g.ellipse(x, y, q * 0.7, q, 0, 0, TAU); g.fill(); }); }
  g.globalCompositeOperation = 'source-atop'; const b = g.createLinearGradient(0, 170, 0, 240); b.addColorStop(0, 'rgba(150,172,226,0)'); b.addColorStop(1, 'rgba(150,172,226,.75)'); g.fillStyle = b; g.fillRect(0, 128, s, 128);
});
const FIR = () => {
  const P = [], N = [], T = [], C = [], k = new THREE.Color(), e = new V3(), f = new V3(), h = new V3();
  const skirt = (y, R, up, m, a0, dip, snow) => { const at = (i) => { const tip = i % 2 < 1, j = (i % (m * 2)) * 1.7 + R * 9, a = a0 + i / m * Math.PI, d = R * (tip ? 1 + 0.12 * Math.sin(j * 3) : 0.7); return [Math.sin(a) * d, y - (tip ? dip : 0), Math.cos(a) * d, tip]; };
    for (let i = 0; i < m * 2; i++) { const A = at(i), B = at(i + 1); f.set(...A).sub(e.set(0, y + up, 0)).cross(h.set(...B).sub(e)).normalize();
      for (const [q, t, v] of [[[0, y + up, 0], i + 0.5, 1], [A, i, 0], [B, i + 1, 0]]) { P.push(q[0], q[1], q[2]); const l = Math.hypot(q[0], q[2]) || 1; h.set(q[0] / l * 0.6, 0.8, q[2] / l * 0.6).lerp(f, 0.55).normalize().toArray(N, N.length); T.push(t * 0.31, snow ? 0.02 + v * 0.46 : 0.51 + v * 0.47); k.set(snow ? '#ffffff' : v ? '#0a1a1a' : q[3] ? '#5f9a86' : '#1d4440').toArray(C, C.length); } } };
  [[0.62, 1.42, 1.1, 9], [1.24, 1.2, 1.05, 8], [1.84, 0.97, 1, 8], [2.42, 0.75, 0.95, 7], [2.96, 0.54, 0.9, 6], [3.44, 0.34, 0.84, 5]].forEach(([y, R, up, m], i) => { skirt(y, R, up, m, i * 1.1, R * 0.24, false); skirt(y + 0.13 + R * 0.07, R * 0.84, up - 0.06, m, i * 1.1, R * 0.17, true); });
  const g = new THREE.BufferGeometry(); for (const [n, a, d] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, d));
  const t = dye(new THREE.CylinderGeometry(0.1, 0.17, 1, 6, 1, true).translate(0, 0.3, 0), '#3a2c2c'); t.attributes.uv.array.fill(0.3); return mergeGeometries([g, t]);
};
const firMat = () => paint({ map: needles(), alphaTest: 0.45, roughness: 0.88 }, { glow: 'float s = h13(floor(vL * 15.)); totalEmissiveRadiance += diffuseColor.rgb * step(.9955, s) * step(.6, diffuseColor.r) * (.6 + .6 * sin(uT * 3. + s * 900.)) * 1.5;' });
const swarm = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), q = new THREE.Quaternion(), e = new THREE.Euler(); list.forEach(([x, y, z, s, t, c, k = 0], i) => { M4.compose(new V3(x, y, z), q.setFromEuler(e.set(k, t, k * 0.6)), new V3(s, s, s)); m.setMatrixAt(i, M4); if (c) m.setColorAt(i, col(c)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); return m; };
const herd = (geo, mat, list, cell = 16) => { const m = new Map(), out = new THREE.Group(); for (const q of list) { const k = Math.floor(q[0] / cell) + '|' + Math.floor(q[2] / cell); if (!m.has(k)) m.set(k, []); m.get(k).push(q); } for (const l of m.values()) out.add(swarm(geo, mat, l)); return out; };
const bird = (p, K, x, y, z, a, s, c, belly, kind) => p.put((q) => { q.add(K.matte, sp(0.24, 12, 9), (u, v, w) => (w > 0.08 && v < 0.1 ? belly : c), 0, 0.3, 0, [kind ? -0.2 : 0.35, 0, 0], [0.86, kind === 1 ? 1.35 : 1, 1.3]); q.add(K.matte, sp(0.155, 12, 9), c, 0, kind === 1 ? 0.68 : 0.58, 0.2, 0, kind === 1 ? [1.35, 1.1, 1] : 1); q.add(K.gold, cy(0.002, 0.045, 0.16, 6), '#e0a040', 0, kind === 1 ? 0.64 : 0.57, 0.4, [1.7, 0, 0]); q.add(K.matte, bx(0.2, 0.04, 0.42), c, 0, 0.26, -0.42, [-0.2, 0, 0]); for (const e of [-1, 1]) { q.add(K.matte, sp(0.2, 10, 7), c, e * 0.18, 0.32, -0.06, [0.3, 0, 0], [0.35, 0.8, 1.3]); if (kind === 1) { q.add(K.matte, cy(0.085, 0.085, 0.03, 12), '#f8efe0', e * 0.09, 0.7, 0.345, [1.57, 0, 0]); q.add(K.matte, cy(0.045, 0.045, 0.035, 10), '#120c10', e * 0.09, 0.7, 0.355, [1.57, 0, 0]); } else q.add(K.matte, sp(0.024, 6, 5), kind === 2 ? '#d02030' : '#120c10', e * 0.1, 0.62, 0.32); } }, x, y, z, a, s);
const summitScene = (K, group, anim, L) => stageAt(group)((p, g) => {
  const r = rng(5), [cx, cy0, cz] = COFFIN, near = (x, z) => { let d = 99; for (const q of L.path) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z)); return d; };
  // 棺を載せる岩と段
  for (const [x, y, z, R] of [[71, 6.8, 18.6, 2], [73.4, 6.9, 18.4, 2.2], [76, 6.8, 18.6, 2.1], [78.4, 6.6, 19, 1.7], [69.4, 7.2, 17, 1.8], [72.4, 7.6, 15.6, 2.2], [76, 7.4, 15.6, 2.3]]) boulder(p, K, r, x, y, z - 1.2, R, snowy('#6b6076', '#37303f', 0.6), 0.95);
  p.add(K.stone, bx(5.6, 2.9, 2.5), snowy('#5a5064', '#2c2634', 0.8), cx, cy0 - 1.75, cz); p.add(K.stone, bx(6, 0.24, 2.9), '#eef3ff', cx, cy0 - 0.41, cz); p.add(K.gold, bx(4.4, 0.14, 1.75), '#e8b85a', cx, cy0 - 0.23, cz); p.add(K.glossy, bx(4.25, 0.2, 1.6), '#14101a', cx, cy0 - 0.08, cz); p.add(K.cloth, bx(3.9, 0.16, 1.3), '#b3101f', cx, cy0 + 0.08, cz);
  // 象牙の姫
  const y = cy0 + 0.34; p.add(K.cloth, sp(0.5, 18, 12), '#fbf8f2', cx - 0.95, y - 0.02, cz, 0, [0.95, 0.4, 0.95]); p.add(K.matte, sp(0.42, 16, 12), '#120c14', cx - 1.06, y + 0.12, cz, 0, [1.1, 0.42, 1.25]); p.add(K.glossy, sp(0.25, 18, 14), '#fbeee2', cx - 0.9, y + 0.24, cz, 0, [1.12, 0.95, 0.92]); p.add(K.matte, sp(0.045, 8, 6), '#c80f1e', cx - 0.72, y + 0.45, cz, 0, [0.7, 0.5, 1.2]);
  p.add(K.cloth, ln([[0.05, 0], [0.2, 0.06], [0.25, 0.4], [0.19, 0.75], [0.32, 1.2], [0.46, 2.1], [0.42, 2.3], [0, 2.3]], 22), (a, b, c) => (Math.sin(Math.atan2(c, a) * 11) > 0.55 && b > 0.8 ? '#d5cfe0' : '#fdfaf6'), cx - 0.62, y + 0.08, cz, [0, 0, -Math.PI / 2], [0.62, 1, 1]); for (const e of [-1, 1]) p.push(K.glossy, dye(limb([[cx - 0.45, y + 0.2, cz + e * 0.24], [cx - 0.1, y + 0.3, cz + e * 0.27], [cx + 0.16, y + 0.4, cz + e * 0.06]], 0.075, 0.055, 8, 7, 0), '#fbeee2'));
  // ガラスの棺
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dfeeff', transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.2 }), lid = new THREE.Shape(); lid.moveTo(-0.78, 0); lid.lineTo(0.78, 0); lid.lineTo(0.78, 0.72); lid.lineTo(0.46, 1.12); lid.lineTo(-0.46, 1.12); lid.lineTo(-0.78, 0.72); lid.lineTo(-0.78, 0);
  const box = new THREE.Mesh(new THREE.ExtrudeGeometry(lid, { depth: 4.1, bevelEnabled: false }).translate(0, 0, -2.05).rotateY(Math.PI / 2).translate(cx, cy0 + 0.02, cz), glass); box.userData.fx = true; box.renderOrder = 5; g.add(box);
  for (const [a, b] of [[-0.78, 0], [0.78, 0], [0.78, 0.72], [0.46, 1.12], [-0.46, 1.12], [-0.78, 0.72]]) p.add(K.gold, bx(4.16, 0.07, 0.07), '#f0c062', cx, cy0 + 0.02 + b, cz + a); for (const x of [-2.05, 0, 2.05]) for (const [a, b, c, d] of [[-0.78, 0, -0.78, 0.72], [0.78, 0, 0.78, 0.72], [0.78, 0.72, 0.46, 1.12], [-0.78, 0.72, -0.46, 1.12], [-0.46, 1.12, 0.46, 1.12]]) p.add(K.gold, bx(0.06, Math.hypot(c - a, d - b), 0.06), '#f0c062', cx + x, cy0 + 0.02 + (b + d) / 2, cz + (a + c) / 2, [Math.atan2(c - a, d - b), 0, 0]);
  p.add(K.gem, sp(0.16, 7, 5), '#e01530', cx, cy0 + 1.22, cz);
  bird(p, K, cx - 3.2, cy0 - 0.45, cz + 0.7, 1, 1.5, '#8a6a52', '#e8d8bc', 1); bird(p, K, cx + 2.7, cy0 - 0.3, cz + 0.2, -0.7, 1.35, '#17131c', '#241e2a', 0); bird(p, K, cx + 1.4, cy0 + 1.14, cz, -0.3, 1.1, '#fbfaff', '#ffffff', 2);
  // 薔薇
  const petal = ['#c40d1d', '#e01e30', '#fffaf4', '#ffffff', '#a30a18'], roses = [], put = (x, z, y, s) => roses.push([x, y, z, s, r() * 6, petal[Math.floor(r() * 5)], (r() - 0.5) * 0.7]);
  for (let i = 0; i < 150; i++) { const a = r() * TAU, d = 1 + r() * 0.35, x = cx + Math.cos(a) * d * 2.75, z = cz + Math.sin(a) * d * 1.35; put(x, z, cy0 - 0.34 - (d - 1) * 1.2, 0.8 + r() * 0.7); } for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; put(75.5 + Math.cos(a) * (1.62 + r() * 0.2), 27.5 + Math.sin(a) * (1.62 + r() * 0.2), 7.38, 0.7 + r() * 0.3); }
  for (let i = 0; i < 1400 && roses.length < 400; i++) { const x = mix(58, 84, r()), z = mix(16, 40, r()), d = near(x, z); if (d < 0.75 || d > 5.5 || r() > 1.4 / d) continue; put(x, z, land(x, z) - 0.04, 0.8 + r() * 0.9); } g.add(swarm(ROSE(), paint({ roughness: 0.6, side: THREE.DoubleSide }), roses));
  // 樅
  const firs = []; for (let i = 0; i < 2600 && firs.length < 260; i++) { const x = mix(-30, 88, r()), z = mix(-20, 62, r()), d = near(x, z), h = land(x, z); if (d < 3.4 || d > 24 || h < 4.4 || (x > 24 && x < 47 && z > 22) || (x > 6 && x < 27 && z > 18 && z < 44) || (x > 45 && x < 61 && z > 8 && z < 36)) continue; const s = 0.75 + r() * 1; let low = 99; for (const q of L.path) { const t = Math.min(x - q[0], z - q[2]), e = Math.abs(x - q[0] - z + q[2]); if (t > 0 && e < 3.4) low = Math.min(low, q[1] + 0.98 * t - 0.6); } if (h + 5.4 * s > low) continue; firs.push([x, h - 0.2, z, s, r() * 6, null]); } group.add(herd(FIR(), firMat(), firs));
  for (let i = 0; i < 40; i++) { const x = mix(57, 84, r()), z = mix(12, 40, r()), d = near(x, z); if (d > 1.8 && d < 9) boulder(p, K, r, x, land(x, z) - 0.1, z, 0.4 + r(), snowy('#7a6e88', '#40384c', 0.6), 0.8); }
  g.add(shafts([[64, 6, 14, 2.4, 22, 0.55], [69, 6, 12, 1.5, 22, 0.53], [73, 6, 11, 2.8, 22, 0.55], [79, 6, 13, 1.8, 22, 0.56]], '#ffd9a8', 0.42), mist(66, 5.2, 34, 34, 20, '#ffd9d6', 0.7), mist(76, 4.4, 38, 34, 20, '#ffe6da', 0.8), mist(82, 6, 14, 20, 30, '#ffd6cf', 0.6), halos([[cx, cy0 + 0.7, cz, 7.5, '#ffd79a', 0.4]]));
});

// ---- 床と曲面 ----
// 雪の原の絵: 六つ折りの霜の花と、ゴールへ散るりんごの花
const FROST = `
vec2 q = vL.xz - vec2(65., 27.5); float R = length(q), s = abs(fract(atan(q.y, q.x) / 1.0472 + .5) - .5) * 1.0472; vec2 v = R * vec2(cos(s), sin(s)); float f = smoothstep(.08, .03, v.y) * smoothstep(4., 3.8, v.x);
for (int i = 1; i < 6; i++) { float k = float(i) * .68, al = (v.x - k) * .5 + v.y * .866, d = abs((v.x - k) * .866 - v.y * .5); f = max(f, smoothstep(.065, .02, d) * step(0., al) * smoothstep((4.1 - k) * .42, (4.1 - k) * .42 - .1, al)); }
f = max(f, smoothstep(.06, .02, abs(v.x * .866 + v.y * .5 - 1.05))); f = max(f, smoothstep(.06, .02, abs(R - 4.3)));
diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(.5, .66, .98), smoothstep(4.34, 4.26, R) * (.45 + .4 * smoothstep(4.3, .5, R))), vec3(.98, .99, 1.), f);
vec2 c = vL.xz * 1.5, j = floor(c), o = fract(c) - .5; float h = h13(vec3(j, 4.)), h2 = h13(vec3(j, 9.)); o -= (vec2(h, h2) - .5) * .5; float e = length(o), t = atan(o.y, o.x) + h * 6., m = .16 + .1 * abs(cos(t * 2.5)), w = abs(vL.z - 27.4 - 1.6 * sin((vL.x - 60.) * .62));
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1., .72, .2), mix(vec3(.93, .16, .26), vec3(1., .86, .88), smoothstep(.05, .22, e)), smoothstep(.03, .05, e)), step(.35, h2) * smoothstep(1.5, 1., w) * smoothstep(m, m - .04, e));`;
const W = { vertexColors: true };
const floors = {
  main: () => lit(phys({ ...W, map: marble(), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }), { decl: HALL, glow: 'vec3 I = normalize(vL - uCamL), R = vec3(I.x, -I.y, I.z); totalEmissiveRadiance += hall(vL + R * .02, R) * (.34 + .5 * pow(max(0., 1. - abs(I.y)), 3.));' }),
  wall: () => lit(phys({ ...W, roughness: 0.2, clearcoat: 1 }), { tint: 'vec2 q = abs(fract(vL.xz) - .5); float e = max(q.x, q.y), v = fbm(vL * 2.4); vec3 c = mix(vec3(.03, .02, .035), vec3(.3, .02, .04), smoothstep(.52, .6, v) * smoothstep(.7, .6, v)); diffuseColor.rgb = mix(c, vec3(1., .66, .24), smoothstep(.36, .38, e) * smoothstep(.44, .42, e));' }),
  lawn: () => lit(phys({ ...W, map: moss(), roughness: 0.95 })), table: () => lit(phys({ ...W, map: planks('#a9826a', '#7d5a4c', '#2a1a1c'), roughness: 0.7 })), nest: () => lit(phys({ ...W, map: slate(), roughness: 0.6, clearcoat: 0.3 }), { k: 1.3 }),
  snow: () => lit(phys({ ...W, map: drift(), roughness: 0.75 }), { tint: FROST, glow: 'float s = h13(floor(vL * 22.)); totalEmissiveRadiance += vec3(1., .9, .86) * step(.996, s) * (.5 + .5 * sin(uT * 3. + s * 900.)) * 1.8;' }),
  cloth: () => lit(phys({ ...W, map: rosette(), roughness: 0.4, clearcoat: 0.5 })), root: () => lit(phys({ ...W, map: bark(), roughness: 0.85, side: THREE.DoubleSide })), thatch: () => lit(phys({ ...W, map: thatch(), roughness: 0.9, side: THREE.DoubleSide })),
  silver: () => lit(phys({ ...W, color: '#34466c', metalness: 0.6, roughness: 0.38, side: THREE.DoubleSide }), { k: 0.5, tint: 'diffuseColor.rgb *= .35 + 1.2 * fbm(vec3(vL.xz * 1.1, vL.y * 1.7 + uT * .5));', glow: 'vec3 P = vec3(vL.xz * 2.2, uT * 1.3 + vL.y * 2.); float a = vn(P), b = vn(P + vec3(.4, 0., 0.)), c = vn(P + vec3(0., .4, 0.)); normal = normalize(normal - (viewMatrix * vec4(b - a, 0., c - a, 0.)).xyz * .5); float w = abs(vn(vec3(vL.xz * 1.5, vL.y * 2.2 + uT * 1.1)) - .5); totalEmissiveRadiance += vec3(.55, .7, 1.) * smoothstep(.02, .0, w) * .8;' }),
  petal: () => lit(phys({ ...W, roughness: 0.1, clearcoat: 1 }), { k: 0.7, tint: 'vec2 g = vec2(vL.x + vL.z * .5, vL.z * .87) * 1.15, i = floor(g), f = fract(g); float u = step(1., f.x + f.y), h = h13(vec3(i, u * 5. + 1.)), e = u < .5 ? min(min(f.x, f.y), 1. - f.x - f.y) : min(min(1. - f.x, 1. - f.y), f.x + f.y - 1.); vec3 c = h > .9 ? vec3(.85, .03, .07) : mix(vec3(.2, .36, .72), vec3(.82, .9, 1.), h); diffuseColor.rgb = mix(vec3(1.), c * (.7 + 1.3 * e), smoothstep(.015, .05, e));', glow: 'totalEmissiveRadiance += diffuseColor.rgb * (.2 + .16 * vn(vL * 1.6 + uT * .3));' }),
  geode: () => lit(phys({ ...W, roughness: 0.16, clearcoat: 1, side: THREE.DoubleSide }), { k: 0.9, tint: 'vec2 q = vL.xz - vec2(32.4, 32.5); float R = length(q), t = atan(q.x, q.y), k = R * 2.7 + .5 * vn(vec3(q * 1.3, 1.)) + .12 * sin(t * 9.), i = floor(k), f = fract(k), h = h13(vec3(i, 3., 7.)); vec3 c = mod(i, 4.) == 0. ? vec3(.88, .9, 1.) : mod(i, 4.) == 1. ? vec3(.26, .32, .52) : mod(i, 4.) == 2. ? vec3(.07, .08, .17) : vec3(.5, .56, .74); c = mix(c, vec3(.78, .02, .07), step(3., mod(i, 4.)) * smoothstep(.3, .36, f) * smoothstep(.8, .74, f)); c *= .75 + .4 * vn(vec3(t * 14., R * 1.4, 2.)); diffuseColor.rgb = mix(c, vec3(.02, .02, .05), smoothstep(.06, .0, f) * .8);', glow: 'totalEmissiveRadiance += diffuseColor.rgb * .16;' }),
  peel: () => lit(phys({ ...W, roughness: 0.34, clearcoat: 0.8, side: THREE.DoubleSide }), { tint: 'float n = fbm(vL * 2.6), k = vn(vL * vec3(9., 2., 9.)); diffuseColor.rgb *= .86 + .2 * n + .06 * k;' }),
};
const sides = {
  main: () => lit(phys({ ...W, map: castle(false), emissiveMap: castle(true), emissive: '#ffb060', emissiveIntensity: 1, roughness: 0.9, side: THREE.DoubleSide })),
  wall: () => lit(phys({ roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide }), { tint: 'float q = abs(fract(vL.y) - .5); diffuseColor.rgb = mix(vec3(.04, .025, .04), vec3(1., .66, .24), smoothstep(.34, .36, q) * smoothstep(.44, .42, q));' }),
  peel: () => lit(phys({ color: '#b20d1c', roughness: 0.16, clearcoat: 1, side: THREE.DoubleSide }), { glow: GLOSS }),
  petal: () => lit(phys({ color: '#7fa2e6', roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide }), { glow: 'totalEmissiveRadiance += diffuseColor.rgb * (.16 + .5 * pow(vn(vec3(vL.x * 3., vL.y * 5., vL.z * 3.)), 3.));' }),
  wood: () => lit(phys({ color: '#5a3a36', roughness: 0.8, side: THREE.DoubleSide }), { tint: 'diffuseColor.rgb *= .55 + .7 * vn(vec3((vL.x + vL.z) * 2., vL.y * 11., (vL.x - vL.z) * 2.));' }),
  rock: () => lit(phys({ color: '#5a5266', roughness: 0.92, side: THREE.DoubleSide }), { tint: 'float n = fbm(vL * vec3(1.5, 2.6, 1.5)); diffuseColor.rgb *= .5 + .9 * n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, 1.), smoothstep(.56, .66, fbm(vec3(vL.x * 1.3, vL.y * 5., vL.z * 1.3))) * .8);' }),
};
const WOODEN = /root|thatch|quilt|table/;

// 根の橋の中心線（l-snowwhite.js の ROOT と同じ点）
const ROOT = [[-7, 25.4, 27], [-7.3, 25.05, 29], [-6, 24.5, 31.2], [-3.4, 23.9, 32.4], [-0.6, 23.3, 31.8], [1.8, 22.7, 30.1], [4.2, 22.05, 28.4], [6.6, 21.45, 27.1], [8.8, 21, 26.5]];
let Q = 0, seen = -9;
export default {
  ground: 0, dust: [-0.5, 0.05, '#f4f7ff'],
  floor: { main: ['#ffffff', '#ffffff'], wall: ['#ffffff', '#ffffff'], lawn: ['#ffffff', '#e4eadf'], table: ['#ffffff', '#ecdccf'], nest: ['#ffffff', '#d6d9ea'], petal: ['#ffffff', '#ffffff'], snow: ['#ffffff', '#ece4ee'], cloth: ['#ffffff', '#ffffff'] },
  rail: { color: '#d9a146', roughness: 0.25, metalness: 1 }, trim: null, foe: '#c40d1d', thick: 0.22,
  skirt: (w) => ({ main: Infinity, lawn: 2.2, nest: 3, cloth: 3, snow: 1.3, table: 0.9, petal: 0.5, wall: 1.1 }[w.cell.mat || 'main'] ?? 0.9),
  mat: (name) => (floors[name] || (name.startsWith('quilt') ? () => lit(phys({ ...W, map: quilt(+name.slice(5)), roughness: 0.85, sheen: 0.5, side: THREE.DoubleSide })) : floors.table))(),
  side: (name) => (sides[name] || (WOODEN.test(name) ? sides.wood : name === 'silver' ? floors.silver : name === 'geode' ? floors.geode : sides.rock))(),
  paint: (s, u, v) => ((s.skin || s.mat) === 'peel' ? (Math.abs(v - 0.5) > 0.42 ? '#b8101f' : '#fff1d2') : '#ffffff'),
  rails: (list) => railing(list),
  mover(m, kit) { const f = riders[m.skin] || riders[m.mat]; if (!f) return null; const o = new THREE.Group(), g = new THREE.Group(); o.add(g); f(m, stock(), g, kit.anim); kit.anim.push(() => g.position.set(m.px, m.py, m.pz)); return o; },
  goal(G) {
    const o = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.05, 8, 60), stock().glow); ring.geometry = dye(ring.geometry, col('#ffc766', 1.6)); ring.rotation.x = Math.PI / 2; ring.position.set(x, G.h + 0.05, z); ring.userData.fx = true; o.add(ring);
    o.add(veil(new THREE.CylinderGeometry(1.34, 1.34, 6, 48, 1, true).translate(x, G.h + 3, z), 'void main(){ float k = 1. - u.y, n = vn(vec3(u.x * 40., u.y * 2. - uT * .5, 1.)); gl_FragColor = vec4(vec3(1., .82, .5) * k * k * (.25 + .6 * n) * .55, 1.); }')); return o;
  },
  sky(g, w, h) {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#0c1430'); l.addColorStop(0.42, '#5a5f94'); l.addColorStop(0.52, '#ffcaa0'); l.addColorStop(0.58, '#5a3340'); l.addColorStop(1, '#120a12'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const x = w * (0.08 + i * 0.16); g.fillStyle = i % 2 ? 'rgba(255,214,160,.95)' : 'rgba(214,230,255,.95)'; g.fillRect(x, h * 0.2, w * 0.05, h * 0.2); g.fillStyle = '#181428'; g.fillRect(x + w * 0.024, h * 0.2, w * 0.003, h * 0.2); g.fillRect(x, h * 0.29, w * 0.05, h * 0.007); }
  },
  build({ group, fixed, anim, lv }) {
    land = survey(lv); fixed.add(backdrop()); group.add(terrain()); const K = stock(), path = [];
    for (const c of lv.cells.values()) path.push([c.x + 0.5, c.h[0], c.z + 0.5]); for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 5) path.push(s.pts[i]);
    const L = { path, root: ROOT }; hallScene(K, group, anim); forestScene(K, group, anim, L); homeScene(K, group, anim); cliffScene(K, group, L); mineScene(K, group, anim); appleScene(K, group, anim); summitScene(K, group, anim, L);
  },
  mood(t, w, env) {
    const p = env.ball.position, q = zone(p.x, p.y, p.z); Q = w.t < seen || w.t - seen > 0.3 ? q : Q + (q - Q) * (1 - Math.exp(-env.dt * 3)); seen = w.t;
    const i = Math.min(4, Math.floor(Q)), k = Q - i, a = LIGHT[i], c = LIGHT[i + 1], n = (u) => mix(a[u], c[u], k), h = (o, u) => o.copy(a[u]).lerp(c[u], k), hh = (o, u, j) => o.copy(a[u][j]).lerp(c[u][j], k), nn = (u, j) => mix(a[u][j], c[u][j], k);
    h(env.sun.color, 'sun'); env.sun.intensity = n('sp'); env.sun.position.set(nn('at', 0), nn('at', 1), nn('at', 2)); h(env.fill.color, 'up'); h(env.fill.groundColor, 'dn'); env.fill.intensity = n('f'); h(env.rim.color, 'rim'); env.rim.intensity = n('rp');
    h(env.haze.color, 'fog'); env.haze.near = n('near') + 14; env.haze.far = n('far') + 18; env.scene.environmentIntensity = n('env'); env.bloom.strength = n('bloom'); U.uLamp.value = n('lamp');
    hh(BG.c0.value, 'sky', 0); hh(BG.c1.value, 'sky', 1); hh(BG.c2.value, 'sky', 2); hh(BG.tree.value, 'tree', 0); BG.treeK.value = nn('tree', 1); hh(BG.pk0.value, 'peak', 0); hh(BG.pk1.value, 'peak', 1); BG.peakK.value = nn('peak', 2); BG.star.value = n('star'); hh(BG.moon.value, 'moon', 0); BG.moonAt.value.set(nn('moon', 1), nn('moon', 2), nn('moon', 3)); BG.pan.value.set((p.x - p.z) * 0.012, p.y * 0.02); BG.asp.value = env.camera.aspect;
    env.ball.getWorldPosition(U.uBall.value); U.uBallL.value.copy(p); U.uAxis.value.set(0, 1, 0).applyQuaternion(env.ball.quaternion); env.ball.parent.worldToLocal(U.uCamL.value.copy(env.camera.position)); U.uT.value = t; U.uMagic.value = p.y > 29 ? ease(7.5, 2.8, Math.hypot(p.x - 5.5, p.z)) : 0;
  },
};
