// 面「雪の降る村」の見た目。村はガラス球の中にあり、丘の上で子どもの部屋が現れる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = new THREE.Vector3(-5, 0, -3), R = 31;
const std = (o) => new THREE.MeshStandardMaterial(o);

// 村の暖かい光だまり。窓と街灯を点の光として、面の材質の中で足し合わせる(点光源の数に入らない)
const NL = 128;
const FY = {
  fInv: { value: new THREE.Matrix4() },
  fL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 0.001)) },
  fA: { value: new Array(NL).fill(0) },
  fK: { value: 1 },
  fT: { value: 0 },
  fEye: { value: new THREE.Vector3() },
};
let nLight = 0;
const light = (x, y, z, rad, amp) => { if (nLight >= NL) return; FY.fL.value[nLight].set(x, y, z, rad); FY.fA.value[nLight++] = amp; };
const NOISE = `
float fH(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fNo(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fH(i),fH(i+vec3(1,0,0)),f.x),mix(fH(i+vec3(0,1,0)),fH(i+vec3(1,1,0)),f.x),f.y),mix(mix(fH(i+vec3(0,0,1)),fH(i+vec3(1,0,1)),f.x),mix(fH(i+vec3(0,1,1)),fH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// snow: ふくらみときらめき。brick: れんがの目地
function lit(m, o = {}) {
  const prev = m.onBeforeCompile, had = Object.hasOwn(m, 'onBeforeCompile');
  m.onBeforeCompile = (s, r) => {
    if (had) prev.call(m, s, r);
    Object.assign(s.uniforms, FY);
    const vary = 'varying vec3 fP; varying vec3 fN;';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${vary} uniform mat4 fInv;`).replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 p = vec4(transformed, 1.); vec3 n = objectNormal;
#ifdef USE_INSTANCING
p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
mat4 q = fInv * modelMatrix; fP = (q * p).xyz; fN = mat3(q) * n; }`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${vary} uniform vec4 fL[${NL}]; uniform float fA[${NL}]; uniform float fK, fT; uniform vec3 fEye;${NOISE}`);
    if (o.brick) f = f.replace('#include <color_fragment>', `#include <color_fragment>
{ float row = fP.y / .2; float u = (abs(fN.x) > abs(fN.z) ? fP.z : fP.x) / .46 + step(1., mod(row, 2.)) * .5;
  vec2 c = vec2(fract(u), fract(row)); vec2 w = vec2(fwidth(u), fwidth(row));
  float mortar = 1. - smoothstep(.07 - w.x, .07 + w.x, min(c.x, 1. - c.x) * 2.2) * smoothstep(.1 - w.y, .1 + w.y, min(c.y, 1. - c.y));
  float one = fH(vec3(floor(u), floor(row), 3.));
  diffuseColor.rgb *= .72 + one * .55;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .55, .5), mortar * .75); }`);
    if (o.plank) f = f.replace('#include <color_fragment>', `#include <color_fragment>
{ float u = (abs(fN.x) > abs(fN.z) ? fP.z : fP.x) / .26; float gap = smoothstep(.02, .1, min(fract(u), 1. - fract(u)));
  diffuseColor.rgb *= mix(.45, .8 + fH(vec3(floor(u), 1., 2.)) * .4, gap); }`);
    if (o.snow) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float h = fNo(fP * 1.7) * .11 + fNo(fP * 5.3) * .035;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }`);
    f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float sum = 0.; vec3 n = normalize(fN);
  for (int i = 0; i < ${NL}; i++) { vec3 d = fL[i].xyz - fP; float q = 1. - dot(d, d) / (fL[i].w * fL[i].w);
    if (q > 0.) sum += q * q * fA[i] * clamp(dot(n, normalize(d)) * .75 + .35, 0., 1.); }
  reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .5, .16) * (1. - exp(-sum * .8)) * 1.7 * fK;
  ${o.snow ? `// 上を向かない所ほど空の青を帯びる
  reflectedLight.indirectDiffuse *= mix(vec3(.62, .74, 1.12), vec3(1.), smoothstep(-.1, .95, n.y));
  vec3 cell = floor(fP * 12.); float h = fH(cell);
  if (h > .93) { float tw = abs(fract(h * 91. + fT * .12 + dot(normalize(fEye - fP), vec3(3., 5., 2.))) - .5);
    reflectedLight.directDiffuse += vec3(1., .93, .82) * smoothstep(.3, .02, tw) * min(sum * 1.3, 1.) * 2.6 * (1. - smoothstep(.9, 2., fwidth(fP.x * 12.) + fwidth(fP.z * 12.))); }` : ''}
  ${o.gloss ? `// 凍った面は、まわりの灯りを鋭く映す
  vec3 eye = normalize(fEye - fP);
  ${o.gloss === 'rink' ? `// 氷の傷で映り込みの縁がゆらぐ。重なっても黄色のまま
  vec3 q1 = vec3(fP.x * 1.7, fP.y, fP.z * 1.7), q2 = vec3(fP.x * 7., fP.y, fP.z * 7.);
  vec3 rough = normalize(n + .11 * vec3(fNo(q1) - .5, 0., fNo(q1 + 19.) - .5) + .09 * vec3(fNo(q2) - .5, 0., fNo(q2 + 31.) - .5));
  float lamp = 0.;
  for (int i = 0; i < ${NL}; i++) { vec3 d = fL[i].xyz - fP; float q = 1. - dot(d, d) / (fL[i].w * fL[i].w * 6.);
    if (q > 0.) lamp += q * fA[i] * pow(max(dot(rough, normalize(eye + normalize(d))), 0.), 70.); }
  // 氷の青を引いてから黄を足す
  float shine = (1. - exp(-lamp * 2.)) * fK * (.55 + .45 * fNo(vec3(fP.x * 19., fP.y, fP.z * 3.)));
  reflectedLight.indirectDiffuse *= 1. - shine * .45; reflectedLight.directDiffuse *= 1. - shine * .45;
  reflectedLight.directSpecular += vec3(1., .6, .1) * shine * .7;` : `for (int i = 0; i < ${NL}; i++) { vec3 d = fL[i].xyz - fP; float q = 1. - dot(d, d) / (fL[i].w * fL[i].w * 6.);
    if (q > 0.) reflectedLight.directSpecular += vec3(1., .72, .38) * q * fA[i] * fK * pow(max(dot(n, normalize(eye + normalize(d))), 0.), 70.) * 1.1; }`}
  reflectedLight.directSpecular += vec3(.5, .72, 1.) * pow(1. - abs(dot(n, eye)), 3.) * .55;` : ''}
}`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `fuyu${had ? 'k' : ''}${o.snow ? 's' : ''}${o.brick ? 'b' : ''}${o.gloss === 'rink' ? 'r' : o.gloss ? 'g' : ''}${o.plank ? 'p' : ''}`;
  return m;
}

const M = new Map();
const cache = (k, make) => { if (!M.has(k)) M.set(k, make()); return M.get(k); };
const flat = (color, roughness, metalness = 0) => cache(color + roughness + metalness, () => lit(std({ color, roughness, metalness })));
// 雪は時刻の色を TINT で受けるので、この材質 1 つを使い回す
const snow = () => cache('snow', () => lit(phys({ color: '#eef2fb', roughness: 0.62, sheen: 0.6, sheenRoughness: 0.5, sheenColor: '#9ab8ff' }), { snow: true }));
const icicle = () => cache('ice', () => lit(phys({ color: '#cfe4ff', roughness: 0.03, metalness: 0.25, emissive: '#2a4a8a', clearcoat: 1 }), { gloss: true }));
const wood = () => cache('wood', () => lit(kiji.wood('#7a4a2e', { scale: 0.8 })));
const red = () => cache('red', () => lit(kiji.glaze('#b5342c', { roughness: 0.3 })));
const dark = () => cache('iron', () => lit(kiji.brass('#3d3a48', { roughness: 0.42, metalness: 0.75, wear: 0 })));
const brass = () => cache('brass', () => lit(kiji.brass('#e0b056', { roughness: 0.24 })));
const stone = (color, scale = 0.6) => cache('stone' + color, () => lit(kiji.stone(color, { scale, bump: 2.2 })));
const plaster = (color) => cache('plaster' + color, () => lit(kiji.plaster(color, { scale: 0.45, bump: 2.6, tone: 0.3 })));
const brickMat = (color) => cache('brick' + color, () => lit(kiji.plaster(color, { scale: 0.7, tone: 0.3 }), { brick: true }));
const plank = (color) => cache('plank' + color, () => lit(kiji.wood(color, { scale: 0.7, up: 1 }), { plank: true }));
const tiny = (o) => ((o.userData.small = true), o);
const inst = (geo, mat, list, place, cast = true) => {
  const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.ry || 0, 0); o.scale.set(1, 1, 1); place?.(o, q, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (q.c) im.setColorAt(i, c.set(q.c)); });
  im.castShadow = cast; im.receiveShadow = true; return im;
};
const merge = (parts) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
const bx = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// 動かない部品を材質ごとに 1 つにまとめて、描く回数を減らす。userData.keep は動く部品
function fuse(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map();
  const walk = (o) => {
    if (o !== root && (o.userData.keep || o.userData.fx)) return;
    if (o.isMesh && !o.isInstancedMesh && o !== root) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); }
    for (const c of [...o.children]) walk(c);
  };
  walk(root);
  for (const [mat, list] of by) {
    if (list.length < 2 || list.some((o) => o.children.some((c) => !c.isMesh))) continue;
    const geos = list.map((o) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(mat.vertexColors ? ['color'] : [])].includes(k)) g.deleteAttribute(k); return g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); });
    const m = shade(new THREE.Mesh(mergeGeometries(geos), mat));
    for (const o of list) o.removeFromParent();
    root.add(m);
  }
  return root;
}
const sh = (geo, mat) => shade(new THREE.Mesh(geo, mat));
const at = (o, x, y, z) => (o.position.set(x, y, z), o);

function cobble(g, s, r, base, stone) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  const n = 14, c = s / n;
  for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
    const x = (i + (j % 2) / 2) * c + r() * 6, y = j * c + r() * 6;
    g.fillStyle = `hsl(${stone + r() * 12},${8 + r() * 10}%,${56 + r() * 20}%)`;
    g.beginPath(); g.roundRect(x + 3, y + 3, c - 6 - r() * 6, c - 6 - r() * 6, c * 0.3); g.fill();
  }
  for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(245,248,255,${0.15 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * s, r() * s, 4 + r() * 26, 3 + r() * 12, r() * 3, 0, 7); g.fill(); }
}
function snowTex(g, s, r) {
  g.fillStyle = '#e9eef9'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(160,178,214,.16)' : 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(r() * s, r() * s, 2 + r() * 18, 1 + r() * 7, 0.5, 0, 7); g.fill(); }
}
function iceTex(g, s, r) {
  g.fillStyle = '#9fd0e6'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,150,190,.10)' : 'rgba(225,248,255,.16)'; const x = r() * s, y = r() * s, q = 30 + r() * 120; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + dx, y + dy, q, q * 0.55, 0.6, 0, 7); g.fill(); } }
  g.lineCap = 'round';
  for (let i = 0; i < 130; i++) { g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.45})`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.arc(r() * s, r() * s, 30 + r() * 160, r() * 6, r() * 6 + 0.5 + r()); g.stroke(); }
}
function stoneTex(g, s, r) {
  g.fillStyle = '#6a5560'; g.fillRect(0, 0, s, s);
  const h = s / 8;
  for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
    g.fillStyle = `hsl(${10 + r() * 25},${18 + r() * 14}%,${38 + r() * 18}%)`;
    g.beginPath(); g.roundRect((i + (j % 2) / 2) * s / 4 + 4, j * h + 4, s / 4 - 8, h - 8, 10); g.fill();
  }
}
function rockTex(g, s, r) {
  g.fillStyle = '#5e668f'; g.fillRect(0, 0, s, s);
  const blob = (x, y, w, h, c) => { g.fillStyle = c; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, q = 0.75 + ((i * 37 + x) % 10) / 22; g.lineTo(x + dx + Math.cos(a) * w * q, y + dy + Math.sin(a) * h * q); } g.fill(); } };
  for (let i = 0; i < 60; i++) blob(r() * s, r() * s, 30 + r() * 50, 22 + r() * 36, `hsl(${224 + r() * 24},${14 + r() * 12}%,${34 + r() * 20}%)`);
  for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, w = 18 + r() * 40; blob(x, y, w, 6 + r() * 6, 'rgba(226,233,250,.92)'); blob(x, y + 9, w * 0.8, 4, 'rgba(22,26,60,.28)'); }
}
// 窓の中の暮らし。0: 食卓、1: 暖炉の前の猫、2: 本を読む人、3: パンを焼く人。奥は明るく縁は暗く、手前にカーテン
function windowTex(kind) {
  return canvasTex(128, (g, s) => {
    const gr = g.createRadialGradient(s * 0.55, s * 0.42, 6, s * 0.5, s * 0.55, s * 0.8); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(0.45, '#f6ac48'); gr.addColorStop(1, '#8a3c18'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(70,30,16,.92)';
    const dot = (x, y, rad) => { g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
    if (kind === 0) { g.fillRect(20, 92, 88, 7); g.fillRect(30, 99, 6, 29); g.fillRect(92, 99, 6, 29); dot(40, 62, 11); g.fillRect(29, 72, 23, 22); dot(90, 68, 9); g.fillRect(81, 76, 18, 18); }
    if (kind === 1) { dot(84, 104, 18); dot(84, 80, 12); g.beginPath(); g.moveTo(73, 74); g.lineTo(76, 60); g.lineTo(84, 71); g.moveTo(95, 74); g.lineTo(92, 60); g.lineTo(84, 71); g.fill(); g.fillStyle = '#ffd25a'; dot(36, 100, 9); }
    if (kind === 2) { dot(52, 58, 15); g.fillRect(34, 73, 37, 55); g.fillStyle = '#fff2cf'; g.fillRect(60, 80, 30, 18); g.fillStyle = 'rgba(70,30,16,.92)'; g.fillRect(100, 30, 4, 70); dot(102, 32, 11); }
    if (kind === 3) { g.fillRect(0, 100, 128, 28); dot(46, 56, 13); g.fillRect(33, 68, 27, 34); g.fillStyle = '#fff6e0'; g.fillRect(34, 36, 24, 12); g.fillStyle = '#b5661f'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(76 + i * 17, 96, 9, 7, 0, 0, 7); g.fill(); } }
    const cur = ['#a8323a', '#e9dcc0', '#2e6a5c', '#c8702c'][kind];
    for (const [x, d] of [[0, 1], [s, -1]]) { g.fillStyle = cur; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + d * 46, 0); g.quadraticCurveTo(x + d * 30, 60, x + d * 9, 78); g.quadraticCurveTo(x + d * 24, 100, x + d * 26, s); g.lineTo(x, s); g.fill(); g.strokeStyle = 'rgba(40,10,10,.35)'; g.lineWidth = 3; for (const k of [10, 20, 31]) { g.beginPath(); g.moveTo(x + d * k, 0); g.quadraticCurveTo(x + d * k * 0.7, 55, x + d * 6, 78); g.stroke(); } }
    g.fillStyle = cur; g.fillRect(0, 0, s, 11);
  });
}

// 窓や灯は、玉が近づいた区画から順にともる
const LAMPS = [];
const ZONES = [[12, 16], [2, 16], [-3, 9], [-4, 0], [6, -15], [-4, -16], [-18, -17]];
const zoneOf = (x, z) => ZONES.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(ZONES[b][0] - x, ZONES[b][1] - z) ? i : b), 0);
function lightBank(geo, mat, list, offColor) {
  const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), off = lin(offColor), on = new THREE.Color(1, 1, 1);
  list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.ry || 0, 0); o.scale.set(q.s || 1, q.s || 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, off); });
  LAMPS.push({ im, list, off, on, k: list.map(() => 0) });
  return im;
}

function cellsOf(lv) {
  const used = new Set();
  for (const c of lv.cells.values()) used.add(c.x + ',' + c.z);
  for (const s of lv.sheets) for (const p of s.pts) used.add(Math.floor(p[0]) + ',' + Math.floor(p[2]));
  // 小川と柳とベンチ、鐘楼
  for (let x = -11; x < 5; x++) for (let z = 19; z < 23; z++) used.add(x + ',' + z);
  for (let x = -11; x < -7; x++) for (let z = 8; z < 19; z++) used.add(x + ',' + z);
  for (let x = 8; x < 12; x++) for (let z = -20; z < -16; z++) used.add(x + ',' + z);
  // そりと索道の通り道
  for (let x = 4; x < 9; x++) for (let z = 14; z < 19; z++) used.add(x + ',' + z);
  for (let x = 4; x < 9; x++) for (let z = -13; z < -1; z++) used.add(x + ',' + z);
  return used;
}

// 屋根に積もった厚い雪。軒先は丸く垂れる
function snowCap(w, hw, rh) {
  const S = new THREE.Shape(), k = 0.9, ex = hw * k, ey = rh * (1 - k), t = 0.2;
  S.moveTo(-ex, ey);
  S.quadraticCurveTo(-ex - 0.2, ey + 0.02, -ex - 0.06, ey + t + 0.08);
  S.quadraticCurveTo(-hw * 0.45, rh * 0.62 + t + 0.1, -0.16, rh + t - 0.02);
  S.quadraticCurveTo(0, rh + t + 0.1, 0.16, rh + t - 0.02);
  S.quadraticCurveTo(hw * 0.45, rh * 0.62 + t + 0.1, ex + 0.06, ey + t + 0.08);
  S.quadraticCurveTo(ex + 0.2, ey + 0.02, ex, ey);
  S.lineTo(0, rh); S.closePath();
  return new THREE.ExtrudeGeometry(S, { depth: w, curveSegments: 3, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.06, bevelSegments: 1 });
}

function houses(kit) {
  const used = cellsOf(kit.lv), r = rng(31), r2 = rng(131), g = new THREE.Group();
  const WALLS = [brickMat('#b8583f'), plaster('#e6c592'), plank('#6f86b0'), brickMat('#a8443c'), plaster('#a9bc98'), plaster('#ecd9ae')];
  const roofs = ['#8d3b36', '#4d5a7c', '#5c4038', '#3f6a62'].map((c) => cache('tile' + c, () => lit(kiji.stone(c, { scale: 1.4, bump: 3 }), { brick: true })));
  const cream = plaster('#f3e6cc'), beam = cache('beam', () => lit(kiji.wood('#4a2a18'))), base = stone('#8d8494', 1), frameWood = cache('frameW', () => lit(kiji.wood('#efe2c8', { tone: 0.12, dirt: '#8a7050' })));
  const win = [[], [], [], []], frames = [], sills = [], ice = [], doors = [], sites = [], cap = snow();
  const free = (x, z, w, d) => { for (let i = Math.floor(x - w / 2 - 0.4); i <= Math.floor(x + w / 2 + 0.4); i++) for (let j = Math.floor(z - d / 2 - 0.4); j <= Math.floor(z + d / 2 + 0.4); j++) if (used.has(i + ',' + j)) return false; return true; };
  const house = (x, z, w, d, h) => {
    const wi = (r() * WALLS.length) | 0, wm = WALLS[wi], rm = roofs[(r() * roofs.length) | 0], y0 = -0.5;
    g.add(at(box(w, h, d, wm), x, y0 + h / 2, z));
    g.add(at(box(w + 0.14, 0.42, d + 0.14, base), x, y0 + 0.21, z));
    g.add(at(box(w + 0.12, 0.12, d + 0.12, cream), x, y0 + h - 0.05, z));
    // しっくいの壁には木の骨組み
    if (wi === 1 || wi === 5) {
      for (const dx of [-w / 2, 0, w / 2]) g.add(at(box(0.11, h, 0.07, beam), x + dx, y0 + h / 2, z + d / 2 + 0.03));
      for (const dz of [-d / 2, d / 2]) g.add(at(box(0.07, h, 0.11, beam), x + w / 2 + 0.03, y0 + h / 2, z + dz));
      for (let fy = 1.45; fy < h - 0.2; fy += 1.25) g.add(at(box(w, 0.09, 0.07, beam), x, y0 + fy, z + d / 2 + 0.035), at(box(0.07, 0.09, d, beam), x + w / 2 + 0.035, y0 + fy, z));
    }
    // 切妻の屋根。棟は x 向き
    const tri = new THREE.Shape(); const hw = d / 2 + 0.3, rh = d * 0.45; tri.moveTo(-hw, 0); tri.lineTo(hw, 0); tri.lineTo(0, rh); tri.closePath();
    const roof = sh(new THREE.ExtrudeGeometry(tri, { depth: w + 0.4, bevelEnabled: false }), rm); roof.rotation.y = Math.PI / 2; roof.position.set(x - w / 2 - 0.2, y0 + h, z); g.add(roof);
    // 妻の壁と丸窓
    const gable = new THREE.Shape(); gable.moveTo(-hw + 0.35, 0); gable.lineTo(hw - 0.35, 0); gable.lineTo(0, rh * (1 - 0.35 / hw)); gable.closePath();
    const gm = sh(new THREE.ShapeGeometry(gable), wm); gm.rotation.y = Math.PI / 2; g.add(at(gm, x + w / 2 + 0.215, y0 + h, z));
    const ring = sh(new THREE.TorusGeometry(0.17, 0.05, 4, 10), frameWood); ring.rotation.y = Math.PI / 2; g.add(at(ring, x + w / 2 + 0.24, y0 + h + rh * 0.36, z));
    g.add(at(sh(new THREE.CircleGeometry(0.16, 16).rotateY(Math.PI / 2), cache('gwin', () => std({ color: '#3a2a20', emissive: lin('#ffb04a'), emissiveIntensity: 0.9 }))), x + w / 2 + 0.232, y0 + h + rh * 0.36, z));
    const c = sh(snowCap(w + 0.3, hw, rh), cap); c.rotation.y = Math.PI / 2; c.position.set(x - w / 2 - 0.15, y0 + h + 0.02, z); g.add(c);
    for (const s of [-1, 1]) for (let k = -w / 2 - 0.1; k < w / 2 + 0.15; k += 0.18 + r2() * 0.24) ice.push({ x: x + k, y: y0 + h + 0.08, z: z + s * (hw * 0.93 + 0.03), h: 0.1 + r2() * r2() * 0.55 });
    if (r() < 0.6) { g.add(at(box(0.32, 0.9, 0.32, brickMat('#8b4a3a')), x + w * 0.25, y0 + h + rh * 0.6 + 0.2, z + d * 0.18)); const top = sh(new THREE.SphereGeometry(0.25, 12, 8), cap); top.scale.y = 0.55; g.add(at(top, x + w * 0.25, y0 + h + rh * 0.6 + 0.68, z + d * 0.18)); }
    // 窓はカメラに向く面(+x と +z)だけ
    const put = (kind, px, py, pz, ry) => {
      const nx = ry ? 1 : 0, nz = ry ? 0 : 1, roll = r2();
      win[kind].push({ x: px, y: py, z: pz, ry, zone: zoneOf(x, z), dim: roll < 0.13 ? 0 : 0.5 + r2() * 0.55 });
      frames.push({ x: px + nx * 0.02, y: py, z: pz + nz * 0.02, ry }); sills.push({ x: px + nx * 0.1, y: py - 0.4, z: pz + nz * 0.1, ry });
      if (r2() < 0.3) for (const s of [-1, 1]) { const sw = box(0.2, 0.74, 0.07, plank(wi === 2 ? '#c8a060' : '#3f6a62')); sw.rotation.y = ry; g.add(at(sw, px + nz * s * 0.47 + nx * 0.04, py, pz + nx * s * 0.47 + nz * 0.04)); }
    };
    let row = 0;
    for (let fy = 0.9; fy < h - 0.3; fy += 1.25, row++) {
      for (let k = -w / 2 + 0.7, i = 0; k <= w / 2 - 0.5; k += 1.15, i++) { const kind = (r() * 4) | 0; if (!row && !i) doors.push({ x: x + k, y: y0, z: z + d / 2 + 0.03 }); else put(kind, x + k, y0 + fy, z + d / 2 + 0.025, 0); }
      for (let k = -d / 2 + 0.7; k <= d / 2 - 0.5; k += 1.15) put((r() * 4) | 0, x + w / 2 + 0.025, y0 + fy, z + k, Math.PI / 2);
    }
    light(x + w / 2 + 0.5, y0 + 1.1, z + d / 2 + 0.5, 3.8, 1.1);
    sites.push({ x, z, w, d });
  };
  // 名のある家: パン屋
  house(17.2, 15.5, 3, 4, 4);
  let placed = 1;
  for (let t = 0; t < 1400 && placed < 46; t++) {
    const a = r() * Math.PI * 2, q = Math.sqrt(r()) * (R - 5), x = C.x + Math.cos(a) * q, z = C.z + Math.sin(a) * q;
    const w = 2 + r() * 1.8, d = 2 + r() * 1.4, h = 1.6 + r() * 2.2;
    if (!free(x, z, w, d)) continue;
    // 手前の家は低くして道を隠さない
    const near = [...kit.lv.cells.values()].some((c) => { const dx = x - c.x, dz = z - c.z, along = (dx + dz) / 2; return along > 0 && along < 5 && Math.abs(dx - dz) < 3 && h + 1.2 > c.h[0] - 0.5 - along; });
    if (near) continue;
    house(x, z, w, d, h); placed++;
    for (let i = Math.floor(x - w / 2 - 0.3); i <= x + w / 2 + 0.3; i++) for (let j = Math.floor(z - d / 2 - 0.3); j <= z + d / 2 + 0.3; j++) used.add(i + ',' + j);
  }
  win.forEach((list, k) => g.add(lightBank(new THREE.PlaneGeometry(0.6, 0.72), new THREE.MeshBasicMaterial({ map: windowTex(k), color: new THREE.Color(1.3, 1.22, 1.12) }), list, '#2c3668')));
  const frame = merge([bx(0.72, 0.09, 0.11, 0, 0.39, 0.02), bx(0.09, 0.8, 0.11, -0.33, 0, 0.02), bx(0.09, 0.8, 0.11, 0.33, 0, 0.02), bx(0.72, 0.09, 0.14, 0, -0.37, 0.03)]);
  const bars = merge([bx(0.04, 0.74, 0.04, 0, 0, 0.01), bx(0.62, 0.04, 0.04, 0, 0.08, 0.01)]);
  g.add(tiny(inst(frame, frameWood, frames, null, false)), tiny(inst(bars, frameWood, frames, null, false)));
  g.add(tiny(inst(new THREE.SphereGeometry(1, 6, 4).scale(0.4, 0.075, 0.12), cap, sills, null, false)));
  g.add(tiny(inst(new THREE.ConeGeometry(0.04, 1, 4, 1, true).rotateX(Math.PI).translate(0, -0.5, 0), icicle(), ice, (o, q) => o.scale.set(1, q.h, 1), false)));
  const door = merge([bx(0.52, 0.86, 0.08, 0, 0.43, 0), new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 0.86, 0)]);
  const jamb = merge([bx(0.09, 0.9, 0.14, -0.31, 0.45), bx(0.09, 0.9, 0.14, 0.31, 0.45), new THREE.TorusGeometry(0.31, 0.055, 4, 10, Math.PI).translate(0, 0.88, 0), bx(0.82, 0.1, 0.34, 0, 0.04, 0.1)]);
  g.add(inst(door, plank('#7a3624'), doors, null, false), inst(jamb, frameWood, doors, null, false));
  g.add(tiny(inst(new THREE.SphereGeometry(0.04, 6, 4).translate(0.14, 0.5, 0.07), brass(), doors, null, false)));
  g.add(tiny(inst(new THREE.TorusGeometry(0.14, 0.05, 4, 10).translate(0, 0.78, 0.06), cache('wreath', () => lit(kiji.velvet('#2f6a3a'))), doors, null, false)));
  return { g, used, free, sites };
}

// もみの木。段ごとに枝先が垂れ、上に雪がのる
function tier(rad, h, y, seg, rings, lift, seed, notch = 0.82, droop = 0.22) {
  const r = rng(seed), pos = [], idx = [], jag = Array.from({ length: seg }, (_, i) => (i % 2 ? notch : 1) * (0.9 + r() * 0.2));
  for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
    const k = j / rings, a = i / seg * Math.PI * 2, q = rad * Math.pow(k, 0.85) * (1 + (jag[i] - 1) * k);
    pos.push(Math.cos(a) * q, y + h * (1 - k) - h * droop * Math.pow(k, 4) * jag[i] + lift * (0.4 + k * 0.6), Math.sin(a) * q);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => [(pos[i * 3] + pos[i * 3 + 2]) * 1.5, pos[i * 3 + 1] * 1.7]).flat(), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => { const l = 0.45 + 0.9 * Math.floor(i / seg) / rings * (i % 2 ? 0.9 : 1); return [l, l, l]; }).flat(), 3)); return g;
}
function firs(used, cells) {
  const r = rng(77), spots = [];
  for (let t = 0; t < 900 && spots.length < 84; t++) {
    const a = r() * Math.PI * 2, q = Math.sqrt(r()) * (R - 2), x = C.x + Math.cos(a) * q, z = C.z + Math.sin(a) * q;
    if (used.has(Math.floor(x) + ',' + Math.floor(z)) || used.has(Math.floor(x + 1) + ',' + Math.floor(z + 1))) continue;
    spots.push({ x, z, s: 0.55 + r() * 0.8, y: 0, ry: r() * 6, c: ['#ffffff', '#d8e8d0', '#c4d8e8', '#f0f4d0'][(r() * 4) | 0] });
  }
  const g = new THREE.Group();
  const tint = (geo, l) => { geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(l), 3)); return geo; };
  const trunk = () => tint(new THREE.CylinderGeometry(0.1, 0.15, 0.6, 6).translate(0, 0.3, 0), 0.6);
  const N = [[1.04, 0.5, 0.3], [0.82, 0.5, 0.66], [0.63, 0.48, 1.02], [0.46, 0.46, 1.37], [0.3, 0.55, 1.72]];
  const near = merge([trunk(), tint(new THREE.CylinderGeometry(0, 0.36, 1.7, 8, 1, true).translate(0, 1.25, 0), 0.4), ...N.map(([rad, h, y], i) => tier(rad, h, y, 22, 2, 0, i + 2, 0.64, 0.4))]);
  const nearSnow = merge(N.map(([rad, h, y], i) => tier(rad * 0.84, h * 0.84, y + h * 0.16 + 0.05, 22, 2, 0, i + 9, 0.76, 0.3)));
  const far = merge([trunk(), ...N.map(([rad, h, y], i) => tier(rad, h, y, 14, 1, 0, i + 2, 0.64, 0.4))]);
  const farSnow = merge(N.map(([rad, h, y], i) => tier(rad * 0.86, h * 0.84, y + h * 0.16 + 0.06, 14, 1, 0, i + 9, 0.72, 0.3)));
  const close = (q) => [...cells.values()].some((c) => Math.hypot(c.x + 0.5 - q.x, c.z + 0.5 - q.z) < 6);
  const nears = spots.filter(close), fars = spots.filter((q) => !close(q)), bare = (list) => list.map((p) => ({ ...p, c: null }));
  const place = (o, q) => { o.position.y = -0.55; o.scale.setScalar(q.s); };
  // 下向きの針葉の束
  const needles = canvasTex(256, (q, n) => {
    const r = rng(41); q.fillStyle = '#9ab4a4'; q.fillRect(0, 0, n, n); q.lineCap = 'round';
    for (let i = 0; i < 1100; i++) {
      const x = r() * n, y = r() * n, l = 9 + r() * 15, dx = (r() - 0.5) * 14;
      q.strokeStyle = ['#3e5c4c', '#5f8270', '#d4ecd8', '#ffffff'][r() < 0.04 ? 3 : (r() * 3) | 0]; q.lineWidth = 2 + r() * 2.5;
      for (const [ox, oy] of [[0, 0], [-n, 0], [0, -n], [-n, -n]]) { q.beginPath(); q.moveTo(x + ox, y + oy); q.lineTo(x + ox + dx, y + oy + l); q.stroke(); }
    }
  });
  needles.wrapS = needles.wrapT = THREE.RepeatWrapping;
  const green = lit(std({ map: needles, color: '#4c9070', vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  g.add(inst(near, green, nears, place), inst(nearSnow, snow(), bare(nears), place, false), inst(far, green, fars, place, false), inst(farSnow, snow(), bare(fars), place, false));
  return g;
}

let snowAt = () => -0.4; // 地面の雪の高さ

// 地面の雪。家の足もとに吹きだまりと影、足あと、そりの跡
function ground(lv, sites) {
  const RS = 30, AS = 136, pos = [], uv = [], idx = [];
  const n = (x, z) => Math.sin(x * 0.53 + Math.sin(z * 0.31) * 2) * Math.sin(z * 0.47 + Math.sin(x * 0.29) * 2);
  const stream = (x, z) => x > -11 && x < 4 && z > 19.2 && z < 22.2;
  const height = (x, z) => {
    if (stream(x, z)) return -0.52;
    let near = 9;
    for (const s of sites) near = Math.min(near, Math.hypot(Math.max(0, Math.abs(x - s.x) - s.w / 2), Math.max(0, Math.abs(z - s.z) - s.d / 2)));
    return -0.455 + Math.max(0, n(x, z)) * 0.2 + n(x * 2.7, z * 2.3) * 0.035 + Math.exp(-near * 3) * 0.24;
  };
  snowAt = height;
  for (let j = 0; j <= RS; j++) for (let i = 0; i <= AS; i++) {
    const a = i / AS * Math.PI * 2, q = R * j / RS, x = C.x + Math.cos(a) * q, z = C.z + Math.sin(a) * q;
    pos.push(x, j === RS ? -0.53 : height(x, z), z); uv.push((x - C.x + R) / (2 * R), 1 - (z - C.z + R) / (2 * R));
  }
  for (let j = 0; j < RS; j++) for (let i = 0; i < AS; i++) { const a = j * (AS + 1) + i, b = a + 1, c = a + AS + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const map = canvasTex(2048, (g, s) => {
    const r = rng(9), k = s / (2 * R), X = (x) => (x - C.x + R) * k, Z = (z) => (z - C.z + R) * k;
    g.fillStyle = '#eef3fd'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) { const x = r() * s, y = r() * s, q = 20 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, q); const c = r() < 0.55 ? '130,155,215' : '255,255,255'; gr.addColorStop(0, `rgba(${c},.3)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    // 家と台の足もとの影
    const shadow = (x, z, w, d, a) => { g.save(); g.shadowColor = `rgba(40,56,120,${a})`; g.shadowBlur = k * 0.9; g.shadowOffsetX = s * 2; g.fillStyle = '#000'; g.fillRect(X(x - w / 2) - s * 2, Z(z - d / 2), w * k, d * k); g.restore(); };
    for (const q of sites) shadow(q.x, q.z, q.w + 0.3, q.d + 0.3, 0.75);
    for (const c of lv.cells.values()) shadow(c.x + 0.5, c.z + 0.5, 1.1, 1.1, 0.35);
    const path = (x0, z0, x1, z1, x2, z2, draw, step) => { const len = Math.hypot(x1 - x0, z1 - z0) + Math.hypot(x2 - x1, z2 - z1); for (let t = 0; t <= 1; t += step / len) { const u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, z = u * u * z0 + 2 * u * t * z1 + t * t * z2, dx = 2 * u * (x1 - x0) + 2 * t * (x2 - x1), dz = 2 * u * (z1 - z0) + 2 * t * (z2 - z1); draw(X(x), Z(z), Math.atan2(dz, dx)); } };
    const spot = (x, y, rx, ry, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
    const roam = () => { const a = r() * 7, q = Math.sqrt(r()) * (R - 4); return [C.x + Math.cos(a) * q, C.z + Math.sin(a) * q]; };
    for (let i = 0; i < 70; i++) {
      const s0 = sites[(r() * sites.length) | 0], [x0, z0] = [s0.x + s0.w / 2, s0.z + s0.d / 2 + 0.3], x2 = x0 + (r() - 0.5) * 12, z2 = z0 + (r() - 0.5) * 12;
      let side = 1; path(x0, z0, (x0 + x2) / 2 + (r() - 0.5) * 4, (z0 + z2) / 2 + (r() - 0.5) * 4, x2, z2, (x, y, a) => { side = -side; const px = x - Math.sin(a) * side * k * 0.11, py = y + Math.cos(a) * side * k * 0.11; spot(px + 1.5, py + 2.5, k * 0.11, k * 0.07, a, 'rgba(255,255,255,.95)'); spot(px, py, k * 0.11, k * 0.07, a, 'rgba(84,104,170,.7)'); }, 0.34);
    }
    for (let i = 0; i < 16; i++) {
      const [x0, z0] = roam(), [x1, z1] = roam(), [x2, z2] = [(x0 + x1) / 2 + (r() - 0.5) * 9, (z0 + z1) / 2 + (r() - 0.5) * 9];
      path(x0, z0, x2, z2, x0 + (x1 - x0) * 0.7, z0 + (z1 - z0) * 0.7, (x, y, a) => { for (const side of [-1, 1]) { const px = x - Math.sin(a) * side * k * 0.28, py = y + Math.cos(a) * side * k * 0.28; spot(px + 1, py + 2, k * 0.13, k * 0.05, a, 'rgba(255,255,255,.7)'); spot(px, py, k * 0.13, k * 0.045, a, 'rgba(96,116,184,.42)'); } }, 0.12);
    }
    for (let i = 0; i < 9000; i++) spot(r() * s, r() * s, 1.5, 1.5, 0, r() < 0.5 ? 'rgba(255,255,255,.9)' : 'rgba(130,150,200,.3)');
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const m = lit(std({ map, color: '#dbe2f8', roughness: 0.82 }), { snow: true }); TINT.add(m);
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true;
  return mesh;
}

// 台ごとの役。壁の絵は地面から床までを 1 枚で描き、下に入口と雪だまりを置く
const AREAS = [['bakery', 9, 15, 13, 20], ['market', 1, 4, 13, 19], ['shops', -6, 8, -1, 3], ['station', 5, 8, -17, -13], ['clock', -6, 3, -19, -11]];
const TINT = new Set();
const PX = 80, Y0 = -1.2, GL = 0.68; // GL: 絵の下端から見た地面の高さ
function facadeTex(kind, L, H, seed) {
  const parts = { win: [], awn: [], door: [] };
  const make = () => { const c = document.createElement('canvas'); c.width = Math.round(L * PX); c.height = Math.round(H * PX); const q = c.getContext('2d'); q.translate(0, c.height); q.scale(PX, -PX); return [c, q]; };
  const [c, g] = make(), [ec, e] = make(), r = rng(seed);
  e.fillStyle = '#000'; e.fillRect(0, 0, L, H);
  const rect = (x, y, w, h, col, q = g) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
  const dot = (x, y, rx, ry, col, q = g) => { q.fillStyle = col; q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill(); };
  const arch = (x, y, w, h, col, q = g) => { q.fillStyle = col; q.beginPath(); q.moveTo(x, y); q.lineTo(x + w, y); q.lineTo(x + w, y + h - w / 2); q.arc(x + w / 2, y + h - w / 2, w / 2, 0, Math.PI); q.closePath(); q.fill(); };
  // 灯のともる窓。枠と桟、敷居の雪
  const win = (x, y, w, h, frame = '#5a3624', round = true) => {
    const f = round ? arch : rect;
    parts.win.push({ x: x + w / 2, y: y + h / 2, w, h, round });
    f(x - 0.07, y - 0.05, w + 0.14, h + 0.12, frame); f(x, y, w, h, '#ffc866'); f(x, y, w, h, '#b07a30', e);
    // 灯りを透かすカーテン。ひだの重なりは濃く
    for (const [q, cloth, fold] of [[g, '#f08a5a', '#c0503c'], [e, '#8a3c18', '#4a1808']]) for (const [edge, d] of [[x, 1], [x + w, -1]]) {
      q.fillStyle = cloth; q.beginPath(); q.moveTo(edge, y + h * 0.86); q.lineTo(edge + d * w * 0.44, y + h * 0.86); q.quadraticCurveTo(edge + d * w * 0.3, y + h * 0.4, edge + d * w * 0.12, y + h * 0.3); q.lineTo(edge + d * w * 0.26, y); q.lineTo(edge, y); q.fill();
      for (const k of [0.07, 0.2]) rect(edge + d * w * k - 0.012, y + h * 0.36, 0.024, h * 0.5, fold, q);
    }
    for (const q of [g, e]) { rect(x + w / 2 - 0.025, y, 0.05, h, frame, q); rect(x, y + h * 0.48, w, 0.05, frame, q); }
    rect(x - 0.1, y - 0.12, w + 0.2, 0.08, '#eef2fb');
  };
  const door = (x, w, h, col) => { parts.door.push({ x: x + w / 2, w, h }); arch(x - 0.08, GL, w + 0.16, h + 0.1, '#e8d6bc'); arch(x, GL, w, h, col); dot(x + w * 0.8, GL + h * 0.45, 0.05, 0.05, '#e9c05a'); rect(x - 0.2, GL - 0.12, w + 0.4, 0.14, '#9a93a6'); rect(x - 0.34, GL - 0.26, w + 0.68, 0.14, '#7f788e'); };
  const awning = (x, y, w, a, b) => { parts.awn.push({ x, y, w, a, b }); const n = Math.round(w / 0.24); for (let i = 0; i < n; i++) { rect(x + i * w / n, y, w / n + 0.01, 0.34, i % 2 ? a : b); dot(x + (i + 0.5) * w / n, y, w / n / 2, 0.1, i % 2 ? a : b); } rect(x, y + 0.32, w, 0.09, '#eef2fb'); };
  const swag = (x0, x1, y, sag) => { g.lineWidth = 0.14; g.strokeStyle = '#2f6a55'; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y - sag * 2, x1, y); g.stroke(); for (let k = 0.1; k < 1; k += 0.2) { const x = x0 + (x1 - x0) * k, yy = y - sag * 4 * k * (1 - k) - 0.06, col = ['#ff6a4a', '#ffd34a', '#7ac8ff'][((k * 5) | 0) % 3]; dot(x, yy, 0.07, 0.07, col); dot(x, yy, 0.07, 0.07, col, e); } };
  const icicles = (x0, x1, y) => { rect(x0, y, x1 - x0, 0.14, '#eef2fb'); for (let x = x0; x < x1; x += 0.13 + r() * 0.12) { g.fillStyle = '#d8ecff'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y); g.lineTo(x + 0.05, y - 0.12 - r() * r() * 0.55); g.fill(); } };
  const blocks = (bw, bh, hue, sat, lig, y1 = H) => { for (let j = 0; j * bh < y1; j++) for (let i = -1; i * bw < L; i++) rect((i + (j % 2) / 2) * bw + 0.03, j * bh + 0.03, bw - 0.06, bh - 0.06, `hsl(${hue + r() * 14},${sat}%,${lig + r() * 9}%)`); };
  const top = H - 0.14;
  if (kind === 'bakery') {
    rect(0, 0, L, H, '#f2d8a8'); for (let i = 0; i < 90; i++) rect(r() * L, r() * H, 0.1 + r() * 0.3, 0.08, 'rgba(150,100,60,.14)');
    for (const x of [0, L - 0.28]) for (let y = GL; y < H; y += 0.3) rect(x, y, 0.28, 0.26, '#b5563f');
    rect(0, 0, L, GL + 0.45, '#8d7f8c'); blocks(0.6, 0.3, 260, 8, 48, GL + 0.4);
    door(0.55, 0.9, 1.75, '#7a3b2a'); g.lineWidth = 0.13; g.strokeStyle = '#2f6a55'; g.beginPath(); g.arc(1.0, GL + 1.25, 0.24, 0, 7); g.stroke(); dot(1.0, GL + 1.02, 0.09, 0.07, '#c8413a');
    const x0 = 1.9, w = L - x0 - 0.55;
    rect(x0 - 0.1, GL + 0.4, w + 0.2, 1.55, '#6b3a22'); rect(x0, GL + 0.5, w, 1.35, '#ffd98a'); rect(x0, GL + 0.5, w, 1.35, '#c8903c', e);
    for (const y of [GL + 0.55, GL + 1.2]) { for (const q of [g, e]) rect(x0, y - 0.04, w, 0.07, '#6b3a22', q); for (let x = x0 + 0.3; x < x0 + w - 0.15; x += 0.48) { const k = (r() * 3) | 0; if (k === 0) { dot(x, y + 0.2, 0.2, 0.15, '#b96a24'); for (const d of [-0.08, 0.04]) rect(x + d, y + 0.22, 0.03, 0.1, '#f2c987'); } else if (k === 1) { g.lineWidth = 0.07; g.strokeStyle = '#a5561f'; g.beginPath(); g.ellipse(x - 0.08, y + 0.2, 0.11, 0.14, 0, 0, 7); g.ellipse(x + 0.08, y + 0.2, 0.11, 0.14, 0, 0, 7); g.stroke(); } else { rect(x - 0.16, y + 0.03, 0.32, 0.2, '#f6b8c0'); rect(x - 0.16, y + 0.2, 0.32, 0.08, '#fff6ea'); dot(x, y + 0.33, 0.05, 0.05, '#c8413a'); } } }
    awning(x0 - 0.2, GL + 1.98, w + 0.4, '#c8413a', '#fff1dc');
    for (let x = 0.6; x < L - 0.8; x += 1.35) win(x, H - 1.05, 0.55, 0.6);
    icicles(0, L, top - 0.1);
  } else if (kind === 'market') {
    rect(0, 0, L, H, '#7d4a30'); for (let x = 0; x < L; x += 0.34) rect(x, 0, 0.04, H, '#4e2e1b');
    for (let x = 0.15; x + 1.2 <= L; x += 1.45) { rect(x, GL + 0.55, 1.2, 1.15, '#3d2417'); rect(x + 0.07, GL + 0.62, 1.06, 1.0, '#ffc060'); rect(x + 0.07, GL + 0.62, 1.06, 1.0, '#a86a26', e); for (let i = 0; i < 16; i++) dot(x + 0.2 + (i % 6) * 0.16, GL + 0.75 + ((i / 6) | 0) * 0.14, 0.09, 0.08, i % 2 ? '#6b3416' : '#8a4a1c'); rect(x - 0.05, GL + 0.42, 1.3, 0.14, '#d9bd93'); awning(x - 0.08, GL + 1.72, 1.36, '#2e7d6b', '#fff1dc'); }
    for (let x = 0.3; x < L - 0.5; x += 1.0) { rect(x, GL - 0.05, 0.7, 0.5, '#a5703f'); rect(x, GL + 0.18, 0.7, 0.06, '#5a3624'); }
    swag(0, L, H - 0.45, 0.3); icicles(0, L, top - 0.1);
  } else if (kind === 'shops') {
    const cols = ['#b5563f', '#3f7690', '#d2a14a', '#5d8250', '#8a5078', '#c97b56', '#4f5f9a'];
    const n = Math.max(1, Math.round(L / 2)), w = L / n;
    for (let i = 0; i < n; i++) {
      const x = i * w, col = cols[(i + seed) % cols.length];
      rect(x, 0, w, H, col); rect(x, 0, 0.1, H, '#f0e2c8');
      door(x + 0.18, 0.55, 1.35, '#4a2b22');
      const wx = x + 0.9, ww = w - 1.05;
      rect(wx - 0.07, GL + 0.35, ww + 0.14, 1.05, '#f0e2c8'); rect(wx, GL + 0.42, ww, 0.92, '#ffd070'); rect(wx, GL + 0.42, ww, 0.92, '#b88434', e);
      const k = (i + seed) % 4, mx = wx + ww / 2, y = GL + 0.45;
      if (k === 0) for (let j = 0; j < 6; j++) rect(wx + 0.08 + j * 0.13, y, 0.1, 0.35 + r() * 0.3, cols[j]);
      if (k === 1) { rect(mx - 0.25, y + 0.2, 0.5, 0.22, '#8a4a1c'); dot(mx + 0.25, y + 0.5, 0.14, 0.14, '#8a4a1c'); for (const d of [-0.22, 0.18]) rect(mx + d, y, 0.07, 0.24, '#8a4a1c'); }
      if (k === 2) for (let j = 0; j < 3; j++) { rect(wx + 0.12 + j * 0.28, y, 0.18, 0.2, '#f6f2ea'); dot(wx + 0.21 + j * 0.28, y + 0.36, 0.05, 0.1, '#c8b8e0'); }
      if (k === 3) for (let j = 0; j < 4; j++) { rect(wx + 0.12 + j * 0.22, y, 0.1, 0.3 + (j % 2) * 0.22, '#fff6ea'); dot(wx + 0.17 + j * 0.22, y + 0.38 + (j % 2) * 0.22, 0.05, 0.1, '#ff7a1a'); }
      awning(wx - 0.18, GL + 1.45, ww + 0.36, col === '#b5563f' ? '#2e7d6b' : '#c8413a', '#fff1dc');
      rect(x + 0.3, GL + 1.95, w - 0.6, 0.38, '#f3e6c8'); rect(x + 0.36, GL + 2.01, w - 0.72, 0.26, '#6b4432'); dot(x + w / 2, GL + 2.14, 0.11, 0.1, '#e9c05a');
      if (H - GL > 3.1) for (const d of [0.35, 1.2]) win(x + d, GL + 2.55, 0.4, 0.52, '#f0e2c8');
    }
    icicles(0, L, top - 0.06);
  } else if (kind === 'shore') {
    rect(0, 0, L, H, '#5a566a');
    // 目地。石と雪は houses() が立体で重ねる
    for (let i = 0; i < L * H * 14; i++) dot(r() * L, r() * H, 0.04 + r() * 0.09, 0.03 + r() * 0.05, r() < 0.25 ? 'rgba(236,242,255,.6)' : 'rgba(40,38,58,.5)');
    for (let x = 0.1; x < L; x += 0.07 + r() * 0.3) { g.strokeStyle = '#8a7a4a'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(x, GL - 0.1); g.quadraticCurveTo(x + 0.05, GL + 0.4, x + (r() - 0.5) * 0.3, GL + 0.55 + r() * 0.4); g.stroke(); }
    icicles(0, L, top - 0.06);
  } else if (kind === 'bank') {
    // 目地の色。石と雪は houses() が立体で重ねる
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a3c5e'); gr.addColorStop(1, '#6a6488'); g.fillStyle = gr; g.fillRect(0, 0, L, H);
    for (let y = H - 2.2; y > GL + 1.4; y -= 3.6) for (let x = 1.1; x < L - 1.6; x += 3.2) win(x, y, 0.5, 0.82, '#e8dcc4');
    icicles(0, L, top - 0.06);
  } else {
    const station = kind === 'station';
    rect(0, 0, L, H, station ? '#6e5c5a' : '#8a6a50');
    blocks(0.72, 0.36, station ? 18 : 28, station ? 18 : 34, station ? 52 : 55);
    for (let y = H - 0.3; y > GL + 1.5; y -= station ? 4.4 : 3.7) { rect(0, y - 0.08, L, 0.22, '#f3e6c8'); icicles(0, L, y + 0.12); }
    door(L / 2 - 0.55, 1.1, 1.9, '#5a3020');
    if (station) {
      for (let i = 0; i < 3; i++) { const x = 0.2 + i * (L - 0.4) / 3, w = (L - 0.4) / 3 - 0.16; arch(x, H - 2.0, w + 0.12, 1.6, '#f3e6c8'); arch(x + 0.06, H - 1.95, w, 1.45, '#2a1c30'); dot(x + 0.06 + w / 2, H - 1.35, w * 0.3, w * 0.34, '#d8a748'); rect(x + 0.06 + w * 0.12, H - 1.62, w * 0.76, 0.1, '#d8a748'); }
      const cx = L / 2, cy = H - 3.55, q = Math.min(1.2, L * 0.36);
      dot(cx, cy, q + 0.14, q + 0.14, '#4a2b22'); dot(cx, cy, q, q, '#fff0cc'); dot(cx, cy, q, q, '#6a5a38', e);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; for (const u of [g, e]) dot(cx + Math.cos(a) * q * 0.8, cy + Math.sin(a) * q * 0.8, 0.07, 0.07, '#3a2a22', u); }
      for (const [a, l, w] of [[2.6, 0.5, 0.13], [0.4, 0.75, 0.08]]) for (const u of [g, e]) { u.strokeStyle = '#2b1c16'; u.lineWidth = w; u.beginPath(); u.moveTo(cx, cy); u.lineTo(cx + Math.cos(a) * q * l, cy + Math.sin(a) * q * l); u.stroke(); }
      for (let y = H - 6.6; y > GL + 2.2; y -= 1.9) for (let x = 0.4; x < L - 0.6; x += 1.15) win(x, y, 0.46, 0.95, '#f3e6c8');
      swag(0.1, L - 0.1, H - 5.1, 0.45);
    } else {
      for (let y = H - 2.0, j = 0; y > GL + 2.0; y -= 1.85, j++) for (let i = 0, x = 0.4; x < L - 0.7; x += 1.5, i++) { win(x, y, 0.62, 0.95, '#f3e6c8', j % 2 === 0); if ((i + j) % 3 === 0) { rect(x - 0.3, y, 0.2, 0.95, '#2e7d6b'); rect(x + 0.72, y, 0.2, 0.95, '#2e7d6b'); } }
      for (let y = H - 2.55, j = 0; y > GL + 3; y -= 3.7, j++) for (let x = 0; x < L - 0.5; x += 3) swag(x + 0.1, x + 2.9, y, 0.32);
    }
  }
  for (let x = -0.2; x < L + 0.3; x += 0.36) dot(x, GL - 0.1, 0.3 + r() * 0.2, 0.12 + r() * 0.3, x % 0.72 > 0.3 ? '#eef2fb' : '#dbe3f6');
  rect(0, 0, L, GL - 0.1, '#dbe3f6');
  const map = new THREE.CanvasTexture(c), glow = new THREE.CanvasTexture(ec); map.colorSpace = glow.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return [map, glow, parts];
}
// 窓の形の光。壁から離れるほど広がって薄れ、桟が影になる
const spillMat = () => cache('spill', () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.5, map: canvasTex(256, (c, s) => {
  c.clearRect(0, 0, s, s); c.filter = `blur(${s / 40}px)`;
  const gr = c.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(0.55, '#ffb04c'); gr.addColorStop(1, 'rgba(255,130,50,0)'); c.fillStyle = gr;
  c.beginPath(); c.moveTo(s * 0.28, s * 0.08); c.lineTo(s * 0.72, s * 0.08); c.lineTo(s * 0.86, s * 0.66); c.quadraticCurveTo(s * 0.5, s * 1.02, s * 0.14, s * 0.66); c.fill();
  c.globalCompositeOperation = 'destination-out'; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = s * 0.055; c.beginPath(); c.moveTo(s * 0.5, 0); c.lineTo(s * 0.5, s); c.moveTo(0, s * 0.45); c.lineTo(s, s * 0.45); c.stroke();
}) }));
function walls(lv, used) {
  const g = new THREE.Group(), r = rng(41), ice = [], drifts = [], faces = new Map(), trims = [], plinths = [], blocks = [], caps = [], wins = [], arcs = [], sills = [], stripes = [], doors = [], spills = [];
  const eaves = { bakery: [], market: [], shops: [] };
  const areaOf = (c) => {
    if (c.mat === 'ice') return ['shore', -7, 1, 8, 19];
    if (c.mat === 'snow') return Math.min(...c.h) > 9 ? ['bank', -23, -6, -24, -13] : ['bank', -5, -2, 3, 8];
    return AREAS.find(([, x0, x1, z0, z1]) => c.x >= x0 && c.x < x1 && c.z >= z0 && c.z < z1) || ['bank', c.x, c.x + 1, c.z, c.z + 1];
  };
  for (const c of lv.cells.values()) {
    const h = Math.min(...c.h);
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const n = lv.cells.get(c.x + dx + ',' + (c.z + dz));
      if (n && Math.max(...n.h) > h - 0.6) continue;
      const x = c.x + 0.5 + dx * 0.5, z = c.z + 0.5 + dz * 0.5, along = () => r() - 0.5;
      for (let i = 0; i < 2; i++) { const k = along(); ice.push({ x: x + (dz ? k : dx * 0.05), y: h - 0.34, z: z + (dx ? k : dz * 0.05), s: 0.4 + r() * r() * 1.3 }); }
      if (dx < 0 || dz < 0 || n) continue;
      const [kind, x0, x1, z0, z1] = areaOf(c), a0 = dx ? z0 : x0, L = dx ? z1 - z0 : x1 - x0, H = Math.round((h - Y0) * 2) / 2, plane = dx ? c.x + 1.012 : c.z + 1.012, key = [kind, dx, a0, L, H, plane].join();
      if (!faces.has(key)) faces.set(key, { kind, L, H, dx, a0, z1, plane, has: new Set(), pos: [], uv: [] });
      const q = faces.get(key), y1 = h - 0.14, a = dx ? [c.x + 1.012, c.z + 1] : [c.x, c.z + 1.012], b = dx ? [c.x + 1.012, c.z] : [c.x + 1, c.z + 1.012];
      q.has.add(dx ? c.z : c.x);
      trims.push({ x: x + dx * 0.05, y: h - 0.2, z: z + dz * 0.05, ry: dx ? Math.PI / 2 : 0 });
      if (kind !== 'bank' && kind !== 'shore') { plinths.push({ x: x + dx * 0.07, y: -0.32, z: z + dz * 0.07, ry: dx ? Math.PI / 2 : 0 }); if ((dx ? c.z : c.x) % 2 === 0) light(x + dx * 1.1, 0.5, z + dz * 1.1, 3.4, 1.0); }
      // +x の面は z の大きい方が左
      const u = (p) => (dx ? (z1 - p[1]) : (p[0] - a0)) / L, v = (y) => (y - Y0) / (h - Y0);
      for (const [p, y] of [[a, Y0], [b, Y0], [b, y1], [a, Y0], [b, y1], [a, y1]]) { q.pos.push(p[0], y, p[1]); q.uv.push(u(p), v(y)); }
      for (let i = 0; i < 2; i++) drifts.push({ x: x + (dz ? along() : dx * 0.12), y: -0.55, z: z + (dx ? along() : dz * 0.12), s: 0.25 + r() * 0.3 });
      if (eaves[kind]) eaves[kind].push({ x, z, h, dx });
    }
  }
  let seed = 3;
  for (const q of faces.values()) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2)); geo.computeVertexNormals();
    const [map, glow, parts] = facadeTex(q.kind, q.L, q.H, seed++);
    const mesh = new THREE.Mesh(geo, lit(std({ map, emissive: '#ffffff', emissiveMap: glow, emissiveIntensity: 1.15, roughness: 0.85, side: THREE.DoubleSide }))); mesh.receiveShadow = true; g.add(mesh);
    // 絵の中の窓・ひさし・扉の位置に、厚みのある枠を重ねる
    const where = (u, out) => { const s = q.dx ? q.z1 - u : q.a0 + u; return q.has.has(Math.floor(s)) && (q.dx ? { x: q.plane + out, z: s, ry: Math.PI / 2 } : { x: s, z: q.plane + out, ry: 0 }); };
    for (const p of parts.win) { const at0 = where(p.x, 0.03); if (!at0) continue; wins.push({ ...at0, y: Y0 + p.y - (p.round ? p.w / 4 : 0), w: p.w, h: p.h - (p.round ? p.w / 2 : 0) }); if (p.round) arcs.push({ ...at0, y: Y0 + p.y + p.h / 2 - p.w / 2, w: p.w }); sills.push({ ...where(p.x, 0.09), y: Y0 + p.y - p.h / 2 - 0.06, w: p.w }); }
    for (let i = q.dx ? q.z1 - q.a0 : q.L; i > 0.8; i -= 1.7) { const at0 = where(i - 0.8, 0.85); if (at0 && q.kind !== 'shore') spills.push(at0); }
    for (const p of parts.door) { const at0 = where(p.x, 0.05); if (at0) doors.push({ ...at0, y: Y0 + GL, w: p.w, h: p.h }); }
    if (q.kind === 'bank') {
      const panes = parts.win, hit = (x, y) => panes.some((p) => Math.abs(x - p.x) < 0.8 && Math.abs(y - p.y) < 0.75);
      for (let y = 0.45, j = 0; y < q.H - 0.55; y += 0.42, j++) for (let x = j % 2 ? -0.3 : 0, w; x < q.L; x += w) {
        w = 0.5 + r() * 0.45;
        const x0 = Math.max(0, x), x1 = Math.min(q.L, x + w), mid = (x0 + x1) / 2, out = 0.02 + r() * r() * 0.12, at0 = where(mid, out);
        if (!at0 || x1 - x0 < 0.2 || !where(x0 + 0.03, out) || !where(x1 - 0.03, out) || hit(mid, y)) continue;
        const l = 0.78 + r() * 0.34, warm = r() < 0.3;
        blocks.push({ ...at0, y: Y0 + y, w: x1 - x0 - 0.05, c: new THREE.Color(warm ? '#c4b0b4' : '#a7abcc').multiplyScalar(l) });
        if (r() < 0.16) caps.push({ ...where(mid, out + 0.07), y: Y0 + y + 0.19, w: (x1 - x0) * (0.7 + r() * 0.35) });
      }
    }
    if (q.kind === 'shore') {
      for (let y = 0.2, row; y < q.H - 0.55; y += row) {
        row = 0.24 + r() * 0.24;
        for (let x = -r() * 0.6, w; x < q.L; x += w) {
          w = 0.24 + r() * r() * 0.85;
          const x0 = Math.max(0, x), x1 = Math.min(q.L, x + w), mid = (x0 + x1) / 2, out = -0.02 + r() * 0.06, at0 = where(mid, out);
          if (!at0 || x1 - x0 < 0.18 || !where(x0 + 0.03, out) || !where(x1 - 0.03, out)) continue;
          const tall = row * (0.66 + r() * 0.24), cy = Y0 + y + tall / 2 + r() * (row - tall);
          blocks.push({ ...at0, y: cy, w: x1 - x0 - 0.06, h: tall / 0.37, d: 0.8, tilt: (r() - 0.5) * 0.09, c: new THREE.Color(['#a8968e', '#908ca2', '#b4a490', '#837f96'][(r() * 4) | 0]) });
          if (r() < 0.11) caps.push({ ...where(mid, out + 0.02), y: cy + tall / 2, w: (x1 - x0) * (0.6 + r() * 0.35), h: 0.55 });
        }
      }
    }
    for (const p of parts.awn) { const n = Math.round(p.w / 0.24); for (let i = 0; i < n; i++) { const at0 = where(p.x + (i + 0.5) * p.w / n, 0.2); if (at0) stripes.push({ ...at0, y: Y0 + p.y + 0.2, w: p.w / n, c: i % 2 ? p.a : p.b }); } }
  }
  const sc = (o, q) => o.scale.set(q.w, q.h ?? 1, 1);
  if (spills.length) {
    const spill = new THREE.Mesh(merge(spills.map((q) => {
      const p = new THREE.PlaneGeometry(1.15, 1.7, 5, 7).rotateX(-Math.PI / 2).rotateY(q.ry).translate(q.x, 0, q.z), v = p.attributes.position;
      for (let i = 0; i < v.count; i++) v.setY(i, snowAt(v.getX(i), v.getZ(i)) + 0.03);
      return p;
    })), spillMat());
    spill.userData.fx = true; g.add(spill);
  }
  const block = new THREE.BoxGeometry(1, 0.37, 0.16), bp = block.attributes.position;
  for (let i = 0; i < bp.count; i++) if (bp.getZ(i) > 0) bp.setXY(i, bp.getX(i) * 0.86, bp.getY(i) * 0.72);
  block.computeVertexNormals();
  g.add(inst(block, stone('#ffffff', 1.1), blocks, (o, q) => { o.rotation.z = q.tilt ?? 0; o.scale.set(q.w, q.h ?? 1, q.d ?? 1); }, false));
  g.add(tiny(inst(new THREE.SphereGeometry(1, 6, 4).scale(0.55, 0.075, 0.15), snow(), caps, (o, q) => o.scale.set(q.w, 1, 1), false)));
  const cream = cache('fcream', () => lit(kiji.wood('#f0e2c8', { tone: 0.12, dirt: '#8a7050' })));
  g.add(inst(merge([bx(1.2, 0.07, 0.1, 0, 0.52), bx(0.13, 1.04, 0.1, -0.54), bx(0.13, 1.04, 0.1, 0.54), bx(1.3, 0.08, 0.14, 0, -0.52)]), cream, wins, sc, false));
  g.add(tiny(inst(new THREE.TorusGeometry(0.54, 0.07, 3, 8, Math.PI), cream, arcs, (o, q) => o.scale.set(q.w, q.w, 1), false)));
  g.add(tiny(inst(new THREE.SphereGeometry(1, 6, 4).scale(0.64, 0.07, 0.11), snow(), sills, sc, false)));
  g.add(inst(merge([new THREE.TorusGeometry(0.56, 0.08, 4, 12, Math.PI), bx(0.14, 1, 0.14, -0.56, -0.5), bx(0.14, 1, 0.14, 0.56, -0.5)]), cream, doors, (o, q) => { o.position.y = q.y + q.h - q.w / 2; o.scale.set(q.w, q.w, 1); }, false));
  const awn = merge([new THREE.BoxGeometry(1.04, 0.05, 0.5).rotateX(0.55), new THREE.CylinderGeometry(0.52, 0.52, 0.04, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.3, 1).translate(0, -0.13, 0.22)]);
  g.add(inst(awn, cache('awn', () => lit(kiji.cloth('#ffffff', { scale: 1.6, tone: 0.25 }))), stripes, sc, false));
  g.add(inst(merge([bx(1.06, 0.16, 0.14), bx(1.06, 0.06, 0.2, 0, 0.1)]), stone('#d8cbb4', 1.2), trims, null));
  g.add(inst(merge([bx(1.02, 0.4, 0.16), bx(1.02, 0.08, 0.22, 0, 0.22)]), stone('#8d8494', 1.2), plinths, null));
  const o = new THREE.Object3D(), put = (geo, mat, list, sy = 1) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.scale.set(q.s, q.s * sy, q.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; g.add(tiny(im)); };
  const spike = new THREE.ConeGeometry(0.07, 0.44, 4, 1, true); spike.rotateX(Math.PI); spike.translate(0, -0.2, 0);
  put(spike, icicle(), ice);
  put(new THREE.SphereGeometry(1, 8, 4), snow(), drifts, 0.55);
  // 床の縁の下に張り出す屋根。瓦の色で台の役を分ける
  const roofs = new THREE.Group();
  for (const [kind, color] of [['bakery', '#a8452f'], ['market', '#2e6a5c'], ['shops', '#4d5a86']]) {
    const tile = cache('eave' + color, () => lit(kiji.stone(color, { scale: 1.6, bump: 3 })));
    for (const q of eaves[kind]) {
      const e = new THREE.Group();
      e.add(at(box(1.02, 0.09, 0.62, tile), 0, 0, 0.27), at(sh(new THREE.SphereGeometry(1, 6, 4).scale(0.62, 0.11, 0.24), snow()), 0, 0.09, 0.14));
      for (const dx of [-0.34, 0, 0.34]) e.add(at(box(0.07, 0.05, 0.62, dark()), dx, 0.06, 0.29));
      e.children.forEach((m) => { if (m.position.z < 0.2) m.position.y = 0.09; });
      e.rotation.order = 'YXZ'; e.rotation.set(0.5, q.dx ? Math.PI / 2 : 0, 0); e.position.set(q.x, q.h - 0.34, q.z); roofs.add(e);
    }
  }
  g.add(fuse(roofs));
  return g;
}

// 台ごとの立体の小物。煙突と湯気、柳とベンチと橋、鐘楼、高い壁の吊り飾り
function scenery(anim) {
  const g = new THREE.Group(), r = rng(52), puffs = [];
  const brick = brickMat('#9a4a38'), steam = () => new THREE.MeshBasicMaterial({ color: '#fff0e8', transparent: true, opacity: 0.3, depthWrite: false });
  const puff = (x, y, z, rise, phase) => { const q = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), steam()); q.userData.fx = true; g.add(q); puffs.push({ q, x, y, z, rise, phase }); };
  for (const [x, z, h] of [[9.6, 12.5, 4.4], [13.4, 12.5, 4.9]]) {
    g.add(at(box(0.7, h + 0.6, 0.7, brick), x, h / 2 - 0.5, z), at(box(0.86, 0.16, 0.86, snow()), x, h, z));
    for (let i = 0; i < 4; i++) puff(x, h + 0.2, z, 2, i / 4);
  }
  for (let i = 0; i < 3; i++) puff(15.3, 1.6, 16.2, 1.6, i / 3);
  // 池の向こう岸。雪の土手にベンチと人
  g.add(at(sh(new RoundedBoxGeometry(1.3, 3.2, 9, 3, 0.45), snow()), -7.8, 1.1, 13.5));
  for (const z of [10.6, 13.6, 16.4]) {
    g.add(at(box(0.4, 0.09, 1.2, wood()), -7.7, 3.0, z), at(box(0.08, 0.42, 1.2, wood()), -7.95, 3.25, z));
    const p = person(['#3d5a9a', '#8a3a5a', '#2e7d6b'][(r() * 3) | 0], '#e9c05a'); p.scale.setScalar(0.75); p.rotation.y = Math.PI / 2; g.add(at(p, -7.62, 2.95, z + 0.25));
  }
  // 冬木。枝分かれした裸の枝に雪がのる
  const bark = cache('bark', () => lit(kiji.wood('#5a4036', { up: 1, bump: 2, clearcoat: 0 })));
  const branch = (p, dir, len, rad, depth) => {
    const end = p.clone().addScaledVector(dir, len), mid = p.clone().lerp(end, 0.5); mid.y += len * 0.08;
    const pts = [p, mid, end].map((v) => v.toArray());
    g.add(sh(taper(pts, rad, rad * 0.6, 4, depth > 1 ? 8 : 5), bark));
    if (depth < 3) g.add(sh(taper(pts.map(([x, y, z]) => [x, y + rad * 0.75, z]), rad * 0.8, rad * 0.35, 4, 5), snow()));
    if (depth) for (let i = 0; i < 3; i++) { const a = r() * 6.283; branch(p.clone().lerp(end, 0.55 + i * 0.22), new THREE.Vector3(Math.cos(a) * 0.8 + dir.x * 0.5, 0.35 + r() * 0.6, Math.sin(a) * 0.8 + dir.z * 0.5).normalize(), len * (0.55 + r() * 0.2), rad * 0.5, depth - 1); }
  };
  for (const [x, z, h] of [[-9.6, 9.2, 5.6], [-9.8, 15, 6.4], [-9, 20.6, 4.6], [2.8, 20.8, 3.4]]) branch(new THREE.Vector3(x, -0.6, z), new THREE.Vector3(0, 1, 0), h * 0.62, 0.22, 3);
  // 池の手前の小川と、そり橋
  // 岸は浅く明るく、まんなかは深く。流れの筋と薄氷
  const water = canvasTex(1024, (q, n) => {
    const r = rng(31), gr = q.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, '#b8d6ee'); gr.addColorStop(0.22, '#3a6090'); gr.addColorStop(0.5, '#182c52'); gr.addColorStop(0.78, '#3a6090'); gr.addColorStop(1, '#b8d6ee'); q.fillStyle = gr; q.fillRect(0, 0, n, n);
    q.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const x = r() * n, y = n * (0.12 + r() * 0.76), l = 8 + r() * 34; q.strokeStyle = `rgba(200,228,255,${0.12 + r() * 0.4})`; q.lineWidth = 3 + r() * 6; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + l / 2, y - 10, x + l, y); q.stroke(); }
    for (let i = 0; i < 46; i++) { q.fillStyle = 'rgba(226,240,255,.85)'; q.beginPath(); q.ellipse(r() * n, r() < 0.5 ? r() * n * 0.16 : n - r() * n * 0.16, 8 + r() * 26, 14 + r() * 40, 0, 0, 7); q.fill(); }
  });
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.7), lit(phys({ map: water, roughness: 0.06, metalness: 0.3, clearcoat: 1 }), { gloss: true })); stream.rotation.x = -Math.PI / 2; g.add(at(stream, -3.4, -0.49, 20.6));
  const rb = rng(32), banks = Array.from({ length: 34 }, (_, i) => ({ x: -9.6 + (i >> 1) * 0.76 + rb() * 0.3, y: -0.5, z: 20.6 + (i % 2 ? 0.9 : -0.9) + (rb() - 0.5) * 0.14, s: 0.2 + rb() * 0.26 }));
  g.add(inst(new THREE.SphereGeometry(1, 8, 4).scale(1.4, 0.55, 0.8), snow(), banks, (o, q) => o.scale.setScalar(q.s), false));
  for (let i = 0; i < 13; i++) {
    const k = i / 12, z = 19.3 + k * 2.6, y = -0.4 + Math.sin(k * Math.PI) * 0.9;
    const plank = box(1.2, 0.1, 0.26, wood()); plank.rotation.x = -Math.cos(k * Math.PI) * 0.75; g.add(at(plank, -3.4, y, z));
    if (i % 3 === 0) for (const x of [-4.02, -2.78]) g.add(at(box(0.09, 0.6, 0.09, red()), x, y + 0.3, z), at(sh(new THREE.SphereGeometry(0.09, 8, 6), snow()), x, y + 0.64, z));
  }
  // 駅の向こうの鐘楼。文字盤と鐘と、とがった雪屋根
  const T = new THREE.Group(), tw = brickMat('#c08a68'), cream = stone('#f0e0c0', 1), roof = brickMat('#a8452f');
  T.add(at(box(1.9, 16.4, 1.9, tw), 0, 7.7, 0), at(box(2.3, 0.3, 2.3, cream), 0, 16, 0), at(box(2.2, 0.2, 2.2, snow()), 0, 13.2, 0));
  for (const x of [-0.82, 0.82]) for (const z of [-0.82, 0.82]) T.add(at(box(0.24, 1.9, 0.24, cream), x, 17.1, z));
  const bell = sh(new THREE.CylinderGeometry(0.22, 0.55, 0.8, 18), brass()); bell.userData.keep = true; T.add(at(bell, 0, 17.3, 0));
  T.add(at(box(2.2, 0.26, 2.2, cream), 0, 18.15, 0));
  for (const [rad, h, y, mat] of [[1.75, 3.4, 20, roof], [1.38, 2.75, 20.75, snow()]]) { const c = sh(new THREE.ConeGeometry(rad, h, 4), mat); c.rotation.y = Math.PI / 4; T.add(at(c, 0, y, 0)); }
  T.add(at(sh(new THREE.SphereGeometry(0.2, 12, 8), brass()), 0, 22.2, 0));
  const dial = std({ map: canvasTex(256, (c, s) => { c.fillStyle = '#4a2b22'; c.beginPath(); c.arc(s / 2, s / 2, s / 2, 0, 7); c.fill(); c.fillStyle = '#fff0cc'; c.beginPath(); c.arc(s / 2, s / 2, s * 0.43, 0, 7); c.fill(); c.strokeStyle = '#2b1c16'; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.lineWidth = 8; c.beginPath(); c.moveTo(s / 2 + Math.cos(a) * s * 0.33, s / 2 + Math.sin(a) * s * 0.33); c.lineTo(s / 2 + Math.cos(a) * s * 0.39, s / 2 + Math.sin(a) * s * 0.39); c.stroke(); } c.lineWidth = 14; c.beginPath(); c.moveTo(s * 0.33, s * 0.42); c.lineTo(s / 2, s / 2); c.lineTo(s / 2, s * 0.2); c.stroke(); }), emissive: '#ffd9a0', emissiveIntensity: 0.3, transparent: true });
  for (const [x, z, ry] of [[0, 0.97, 0], [0.97, 0, Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.82, 32), dial); f.rotation.y = ry; T.add(at(f, x, 14.6, z)); for (let y = 2; y < 12; y += 2.4) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.9), std({ color: '#ffd080', emissive: lin('#ffab3c'), emissiveIntensity: 1.1 })); w.rotation.y = ry; T.add(at(w, x, y, z)); } }
  g.add(at(T, 9.1, -3, -17.9));
  // 高い壁に渡した吊り飾り。壁の手前で陰を落とす
  const green = flat('#2f6a55', 0.9), bulbs = [];
  const rope = (a, b, sag) => { const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag * 2; const c = new THREE.QuadraticBezierCurve3(a, mid, b); g.add(sh(new THREE.TubeGeometry(c, 16, 0.07, 6, false), green)); for (let k = 0.1; k < 1; k += 0.16) bulbs.push(c.getPoint(k)); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const y of [10.2, 6.6]) for (let x = -6; x < 3; x += 3) rope(V(x, y, -10.7), V(x + 3, y, -10.7), 0.6);
  for (let z = -19; z < -11; z += 4) rope(V(3.3, 10.6, z), V(3.3, 10.6, z + 4), 0.8);
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulbs.length), o = new THREE.Object3D(), c = new THREE.Color();
  bulbs.forEach((p, i) => { o.position.set(p.x, p.y - 0.12, p.z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(['#ff5a3a', '#ffc53a', '#5ab4ff'][i % 3]).multiplyScalar(2)); }); g.add(im);
  anim.push((t) => { bell.rotation.z = Math.sin(t * 1.7) * 0.25; for (const p of puffs) { const k = (t * 0.3 + p.phase) % 1; p.q.position.set(p.x + Math.sin(k * 4) * 0.25, p.y + k * p.rise, p.z); p.q.scale.setScalar(0.6 + k * 1.8); p.q.material.opacity = 0.38 * (1 - k); } });
  return g;
}

// 時刻ごとの色。夕焼け、青い薄明かり、灯の金色、月の青、朝
const PHASE = [
  { sky: ['#7d6cb4', '#f4979f', '#ffd6a4'], hill: ['#b4789c', '#94628c', '#6e507c'], sun: '#ffbc90', power: 2.5, haze: '#eaa6b0', snow: '#e8eafa', bg: 1, env: 0.62, bloom: 0.38, star: 0 },
  { sky: ['#274a8e', '#5b90cc', '#bfe4f2'], hill: ['#5c7cb4', '#486498', '#34507e'], sun: '#9fd0ff', power: 1.8, haze: '#739fd0', snow: '#c0d6fc', bg: 0.9, env: 0.5, bloom: 0.45, star: 0.25 },
  { sky: ['#141636', '#40285a', '#c07a48'], hill: ['#4a305a', '#352448', '#241a38'], sun: '#a8a0ec', power: 1.05, haze: '#38346a', snow: '#c2ccf6', bg: 0.85, env: 0.34, bloom: 0.62, star: 0.6 },
  { sky: ['#030a26', '#0e2660', '#3f74bc'], hill: ['#1e3a74', '#162c5c', '#0e2046'], sun: '#7ea8ff', power: 1.7, haze: '#213c74', snow: '#a8bef8', bg: 1, env: 0.34, bloom: 0.5, star: 1, moon: true },
  { sky: ['#7fb2ea', '#ffd2b4', '#fff0c4'], hill: ['#c8a0b4', '#a88aac', '#8c7aa4'], sun: '#ffe2b4', power: 2.9, haze: '#f4dacc', snow: '#eef2ff', bg: 1.15, env: 0.8, bloom: 0.28, star: 0 },
];
const phaseOf = (b) => (b.x < -16.5 && b.y > 13 ? 4 : b.y > 11 ? 3 : b.z < 3 ? 2 : b.x < 4.5 || b.z < 12 ? 1 : 0);
const now = { sky: PHASE[0].sky.map((c) => new THREE.Color(c)), hill: PHASE[0].hill.map((c) => new THREE.Color(c)), sun: new THREE.Color(PHASE[0].sun), haze: new THREE.Color(PHASE[0].haze), snow: new THREE.Color(PHASE[0].snow), power: 2.7, bg: 1, env: 0.6, bloom: 0.4, star: 0, moon: 0 };
function paintSky(g, W, H) {
  const gr = g.createLinearGradient(0, 0, 0, H); [0, 0.5, 0.82].forEach((k, i) => gr.addColorStop(k, '#' + now.sky[i].getHexString())); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = rng(21);
  [0.62, 0.72, 0.83].forEach((y, i) => { g.fillStyle = '#' + now.hill[i].getHexString(); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 96) g.lineTo(x, H * (y - r() * 0.1)); g.lineTo(W, H); g.fill(); });
  for (let i = 0; i < 700; i++) { const a = r() * now.star; g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(r() * W, r() * H, 3, 3); }
  if (now.moon > 0.02) { g.globalAlpha = now.moon; g.fillStyle = '#eef4ff'; g.shadowColor = '#bcd4ff'; g.shadowBlur = 60; g.beginPath(); g.arc(W * 0.78, H * 0.2, 54, 0, 7); g.fill(); g.shadowBlur = 0; g.globalAlpha = 1; }
}

function globeBase() {
  const g = new THREE.Group();
  const ground = sh(new THREE.CylinderGeometry(R, R, 0.6, 96), std({ map: canvasTex(1024, (c, s) => snowTex(c, s, rng(9))), color: '#cfd8ee', roughness: 0.9 }));
  TINT.add(ground.material);
  g.add(at(ground, C.x, -0.82, C.z));
  g.add(at(sh(new THREE.CylinderGeometry(R + 0.6, R + 2.6, 5, 96), phys({ color: '#5a2f1c', roughness: 0.25, clearcoat: 1 })), C.x, -3.6, C.z));
  for (const [y, rad] of [[-1.1, R + 0.75], [-6, R + 2.65]]) { const t = sh(new THREE.TorusGeometry(rad, 0.35, 10, 120), brass()); t.rotation.x = Math.PI / 2; g.add(at(t, C.x, y, C.z)); }
  return g;
}

// ガラス球。ふちだけが光る透明な面と、映り込みの筋
function dome() {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, warm: { value: new THREE.Color('#cfe4ff') } },
    vertexShader: 'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float k;uniform vec3 warm;varying vec3 n;varying vec3 v;void main(){vec3 N=normalize(n),V=normalize(v);float f=pow(1.-abs(dot(N,V)),3.);float a=smoothstep(.93,.99,dot(N,normalize(vec3(-.45,.6,.66))));float b=smoothstep(.985,.998,dot(N,normalize(vec3(.55,.25,.8))));gl_FragColor=vec4(warm*(1.+a),clamp(f*.85+a*.55+b*.7+.025,0.,1.)*k);}',
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 28, 0, Math.PI * 2, 0, Math.PI * 0.53), mat); s.userData.fx = true; s.renderOrder = 6;
  g.add(at(s, C.x, -0.6, C.z)); g.visible = false;
  return { g, mat };
}

// 子どもの部屋。球の下に木の机、奥に窓のある壁。球の中心の真下を原点に、x は画面の右、z は手前
const ROOM = { x: C.x, y: -6.4, z: C.z, ry: Math.PI / 4 };
const frameOf = (g) => { g.position.set(ROOM.x, ROOM.y, ROOM.z); g.rotation.y = ROOM.ry; return g; };

function roomLights() {
  const g = frameOf(new THREE.Group()), list = [];
  const add = (color, i, dist, x, y, z) => { const l = new THREE.PointLight(color, 0, dist, 1.3); g.add(at(l, x, y, z)); list.push([l, i]); };
  add('#ffb466', 260, 150, -50, 24, -16); // 机の灯り
  add('#ffc98a', 190, 90, 27, 20, 20); // 球の光が子どもの顔に当たる
  add('#7fa4ff', 130, 90, 58, 30, -24); // 窓からの青い縁取り
  return { g, list };
}

// 先の細くなる曲がった管。髪の束・指・腕
function taper(points, r0, r1, seg = 10, radial = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c); const q = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(q).add(c); p.setXYZ(k, v.x, v.y, v.z); }
  }
  return g;
}
const ball3 = (r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 20) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)).scale(sx, sy, sz).translate(x, y, z);

// メリヤス編みと縄編み。色と、高さ(凹凸)の 2 枚
function knitTex(base, band) {
  const draw = (height) => canvasTex(1024, (g, s) => {
    g.fillStyle = height ? '#404040' : base; g.fillRect(0, 0, s, s);
    const w = 32, h = 26;
    for (let i = 0; i < s / w; i++) for (let j = -1; j < s / h + 1; j++) {
      const x = i * w, y = j * h, stripe = !height && (j % 16 === 5 || j % 16 === 8), dots = !height && (j % 16 === 6 || j % 16 === 7) && (i + j) % 2 === 0;
      for (const d of [-1, 1]) { g.save(); g.translate(x + w / 2 + d * w * 0.22, y + h / 2); g.rotate(-d * 0.45); g.fillStyle = height ? '#c8c8c8' : stripe || dots ? band : base; g.beginPath(); g.ellipse(0, 0, w * 0.21, h * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = height ? '#202020' : 'rgba(10,10,40,.5)'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = height ? '#ffffff' : 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(-2, -3, w * 0.08, h * 0.3, 0, 0, 7); g.fill(); g.restore(); }
    }
    // 縄編みの筋
    for (let x = 64; x < s; x += 256) { g.fillStyle = height ? '#303030' : 'rgba(10,10,40,.3)'; g.fillRect(x - 40, 0, 80, s); g.lineWidth = 22; g.lineCap = 'round'; for (let y = -96; y < s + 96; y += 96) for (const d of [1, -1]) { g.strokeStyle = height ? '#f0f0f0' : base; g.beginPath(); g.moveTo(x - d * 22, y); g.bezierCurveTo(x - d * 22, y + 48, x + d * 22, y + 48, x + d * 22, y + 96); g.stroke(); } }
  }, !height);
  return { map: draw(false), bumpMap: draw(true) };
}

function child() {
  const g = new THREE.Group(), head = new THREE.Group();
  const skin = phys({ vertexColors: true, roughness: 0.52, sheen: 0.6, sheenRoughness: 0.5, sheenColor: '#ffb090', clearcoat: 0.12 });
  // 顔。あごを細く、頬をふくらませ、頬と鼻先に赤み
  const paint = (geo, blush = []) => {
    const p = geo.attributes.position, col = [], base = new THREE.Color('#f0b996'), red = new THREE.Color('#ee6866'), c = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let k = 0; for (const [x, y, z, r, a] of blush) k = Math.max(k, a * Math.max(0, 1 - Math.hypot(v.x - x, v.y - y, v.z - z) / r)); c.copy(base).lerp(red, k); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
  };
  const face = new THREE.SphereGeometry(10, 56, 44);
  { const p = face.attributes.position, v = new THREE.Vector3(), bump = (a, x, y, z, r) => Math.exp(-(a.distanceToSquared(new THREE.Vector3(x, y, z)) / (r * r)));
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const low = Math.max(0, -v.y / 10);
      v.x *= 1 - 0.24 * low * low; v.z *= v.z > 0 ? 1 - 0.07 * low : 1;
      const out = 1.15 * (bump(v, 5.2, -3.4, 7.4, 3) + bump(v, -5.2, -3.4, 7.4, 3)) + 0.7 * bump(v, 0, -8.4, 5.6, 2.4) - 0.4 * (bump(v, 3.5, -0.4, 9.2, 1.9) + bump(v, -3.5, -0.4, 9.2, 1.9));
      v.addScaledVector(v.clone().normalize(), out); p.setXYZ(i, v.x, v.y, v.z);
    }
    face.computeVertexNormals(); }
  head.add(sh(paint(face, [[5.6, -3.0, 7.8, 4.2, 1], [-5.6, -3.0, 7.8, 4.2, 1], [0, -2.4, 10.2, 1.5, 0.4]]), skin));
  // 鼻と耳
  head.add(sh(paint(ball3(0.78, 0, -2.3, 9.75, 1.05, 0.85, 0.85), [[0, -2.4, 10.8, 1.8, 0.45]]), skin));
  for (const s of [-1, 1]) head.add(sh(paint(merge([new THREE.TorusGeometry(1.8, 0.65, 12, 24).scale(0.8, 1.15, 1).rotateY(s * 1.25).translate(s * 9.9, -1.2, -0.4), ball3(1.5, s * 9.6, -1.4, -0.5, 0.45, 1.1, 0.8)]), [[s * 10, -1.2, 0, 3, 0.5]]), skin));
  // 目。大きな白目と黒目に、光を 1 つ
  const white = phys({ color: '#f8f4f0', roughness: 0.15, clearcoat: 1 }), iris = phys({ color: '#6a3818', roughness: 0.08, clearcoat: 1 }), black = phys({ color: '#140906', roughness: 0.05, clearcoat: 1 });
  const glint = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.2) });
  const eyes = [];
  // 顔の面に沿わせる。lift は面からの高さ
  const surface = new THREE.Mesh(face, skin), ray = new THREE.Raycaster(), from = new THREE.Vector3(), back = new THREE.Vector3(0, 0, -1);
  const onFace = (x, y, lift) => { ray.set(from.set(x, y, 30), back); return [x, y, ray.intersectObject(surface)[0].point.z + lift]; };
  const brow = std({ color: '#6a3c22', roughness: 0.8 });
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 3.45, -0.5, 8.0); e.userData.keep = true;
    e.add(sh(ball3(2.0, 0, 0, 0, 1, 1.04, 0.7, 28), white));
    e.add(sh(ball3(1.6, -0.22, -0.1, 0.95, 1, 1.02, 0.48), iris), sh(ball3(1.08, -0.26, -0.12, 1.45, 1, 1, 0.4), black));
    e.add(new THREE.Mesh(ball3(0.46, 0.2, 0.42, 1.82, 1, 1, 0.5, 12), glint));
    head.add(e); eyes.push(e);
    head.add(sh(taper([onFace(s * 2.7, 3.05, 0.24), onFace(s * 3.5, 3.3, 0.3), onFace(s * 4.3, 2.8, 0.22)], 0.15, 0.15, 12, 6), brow));
  }
  // 見とれて少し開いた、小さな笑み。口角の上がった三日月
  const smile = [], sidx = [], NX = 24, NY = 6;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX * 2 - 1, top = -4.05 - 0.45 * (1 - u * u), low = -4.05 - 2.35 * (1 - u * u);
    smile.push(...onFace(u * 1.8, top + (low - top) * j / NY, 0.08));
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; sidx.push(a, c, b, b, c, d); }
  const mouth = new THREE.BufferGeometry(); mouth.setAttribute('position', new THREE.Float32BufferAttribute(smile, 3)); mouth.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(smile.length / 3 * 2), 2)); mouth.setIndex(sidx); mouth.computeVertexNormals();
  head.add(sh(mouth, std({ color: '#c4626a', roughness: 0.55 })));
  // 髪。地の丸みの上に、つむじから流れる束を重ねる
  const hair = ['#4a2a16', '#5a361c', '#3a2012'].map((c) => phys({ color: c, roughness: 0.42, sheen: 1, sheenRoughness: 0.3, sheenColor: '#b07848' }));
  head.add(sh(new THREE.SphereGeometry(10.45, 28, 16, 0, Math.PI * 2, 0, 1.0).rotateX(-0.12), hair[0]));
  head.add(sh(new THREE.SphereGeometry(10.5, 28, 16, Math.PI * 0.82, Math.PI * 1.36, 0.6, 1.45), hair[0]));
  const r = rng(12), locks = [[], [], []];
  const on = (th, ph, q) => [Math.sin(ph) * Math.sin(th) * q, Math.cos(ph) * q, Math.sin(ph) * Math.cos(th) * q];
  for (let i = 0; i < 210; i++) {
    const th = (i * 2.39996) % (Math.PI * 2) - Math.PI, front = Math.abs(th) < 1.05;
    const end = front ? 0.82 + r() * 0.24 : Math.abs(th) < 1.8 ? 1.5 + r() * 0.3 : 1.95 + r() * 0.35, start = 0.05 + r() * 0.5 * end, sweep = 0.35 + r() * 0.25;
    locks[(r() * 3) | 0].push(taper([on(th - sweep, start, 10.3), on(th - sweep * 0.5, (start + end) / 2, 11.3 + r() * 0.6), on(th, end, 10.7 + r() * 0.5), on(th + 0.12, end + 0.12, 10.4 + r() * 1.6)], 0.95 + r() * 0.4, 0.06, 7, 4));
  }
  locks.forEach((l, i) => head.add(sh(merge(l), hair[i])));
  fuse(head); head.userData.keep = true; head.position.set(0, 27, 6); head.rotation.set(0.14, 0, 0.1); g.add(head);
  // セーター。編み目の凹凸を持つ胴と腕、ゴム編みの襟と袖口
  const k = knitTex('#2f4f94', '#f0e6d0');
  const knit = (rx, ry) => { const map = k.map.clone(), bumpMap = k.bumpMap.clone(); map.repeat.set(rx, ry); bumpMap.repeat.set(rx, ry); return phys({ map, bumpMap, bumpScale: 6, roughness: 0.92, sheen: 1, sheenRoughness: 0.5, sheenColor: '#6a86d0' }); };
  const torso = new THREE.LatheGeometry([[10.5, -8], [11.6, -2], [11.4, 4], [11.8, 9], [10.4, 12.6], [7.2, 14.8], [4.2, 15.8]].map(([x, y]) => new THREE.Vector2(x, y)), 64);
  torso.scale(1, 1, 0.74); g.add(sh(torso, knit(3, 1.6)));
  const rib = (rad, tube, mat) => { const t = new THREE.TorusGeometry(rad, tube, 5, 108), p = t.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x); c.set(Math.cos(a) * rad, Math.sin(a) * rad, 0); v.sub(c).multiplyScalar(1 + 0.13 * Math.sin(a * 36)).add(c); p.setXYZ(i, v.x, v.y, v.z); } t.computeVertexNormals(); return sh(t, mat); };
  const ribM = phys({ color: '#f0e6d0', roughness: 0.92, sheen: 1, sheenColor: '#fff0d0' });
  const collar = rib(4.3, 1.3, ribM); collar.rotation.x = Math.PI / 2 + 0.1; g.add(at(collar, 0, 15.4, 1.2));
  g.add(sh(paint(new THREE.CylinderGeometry(3.2, 3.8, 7, 32).translate(0, 17.5, 2)), skin));
  // 腕は机へ下ろし、手を机の上に置く
  const sleeve = knit(3, 3);
  for (const s of [-1, 1]) {
    const pts = [[s * 8.6, 11.5, 0], [s * 14.2, 5, 2], [s * 12.5, 0.5, 9], [s * 7.2, 1.4, 13]];
    g.add(sh(taper(pts, 3.7, 2.45, 40, 24), sleeve), sh(ball3(3.6, s * 8.8, 11.2, 0, 1, 1, 0.9), sleeve));
    const cuff = rib(2.15, 0.95, ribM); cuff.position.set(s * 7.2, 1.4, 13); cuff.lookAt(s * 3, 1.9, 15.4); g.add(cuff);
    const hand = [ball3(2.2, 0, 0, 1.6, 1.05, 0.55, 1.15, 28)];
    for (let f = 0; f < 4; f++) { const x = (f - 1.5) * 1.12, len = [2.6, 3.1, 2.9, 2.2][f]; hand.push(taper([[x * 0.8, 0.25, 2.6], [x, 0.55, 2.8 + len * 0.55], [x * 1.08, -0.35, 2.8 + len]], 0.62, 0.45, 12, 10), ball3(0.45, x * 1.08, -0.35, 2.8 + len, 1, 1, 1, 10)); }
    hand.push(taper([[-s * 1.6, 0, 0.8], [-s * 2.9, -0.1, 2.2], [-s * 3.0, -0.6, 3.7]], 0.85, 0.52, 12, 10), ball3(0.52, -s * 3.0, -0.6, 3.7, 1, 1, 1, 10));
    const h = sh(paint(merge(hand), [[0, 0, 6, 3.5, 0.35]]), skin); h.position.set(s * 6.6, 1.5, 13.4); h.rotation.y = -s * 0.75; g.add(h);
  }
  return { g, head, eyes };
}

// 光の当たる物の足もとの影
let blobTex;
function contact(w, d, a = 0.6) {
  blobTex ||= canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.55, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, color: '#1a0c10', transparent: true, depthWrite: false, opacity: a, fog: false }));
  m.userData.fx = true; return m;
}
const lathe = (pts, mat, seg = 48) => sh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);

function room() {
  const g = frameOf(new THREE.Group()), put = (o, x, y, z) => (g.add(at(o, x, y, z)), o), r = rng(5);
  // 机。板の継ぎ目と木目、つや
  const grain = (rough) => canvasTex(2048, (c, s) => {
    const q = rng(14), n = 9, h = s / n;
    for (let j = 0; j < n; j++) {
      c.fillStyle = rough ? '#606060' : `hsl(${20 + q() * 7},${52 + q() * 10}%,${25 + q() * 9}%)`; c.fillRect(0, j * h, s, h);
      for (let i = 0; i < 70; i++) { const y = j * h + q() * h, a = 5 + q() * 18; c.strokeStyle = rough ? `rgba(200,200,200,${q() * 0.5})` : q() < 0.7 ? `rgba(48,18,6,${0.15 + q() * 0.4})` : `rgba(255,200,130,${0.08 + q() * 0.16})`; c.lineWidth = 1 + q() * q() * 9; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(s * 0.3, y - a * (q() - 0.3), s * 0.65, y + a * q(), s, y + (q() - 0.5) * 20); c.stroke(); }
      for (let i = 0; i < 2; i++) { const x = q() * s, y = j * h + h * (0.3 + q() * 0.4); for (let k = 7; k > 0; k--) { c.strokeStyle = rough ? '#909090' : `rgba(40,14,4,${0.6 - k * 0.06})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, k * 9, k * 2.6, 0.03, 0, 7); c.stroke(); } }
      c.fillStyle = rough ? '#e0e0e0' : '#1c0a04'; c.fillRect(0, j * h, s, 6); c.fillRect((j * 0.37 % 1) * s, j * h, 6, h);
    }
  }, !rough);
  const desk = phys({ map: grain(false), roughnessMap: grain(true), roughness: 0.8, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.7 });
  const top = sh(new THREE.PlaneGeometry(240, 120).rotateX(-Math.PI / 2), desk); put(top, 0, 0, 16);
  // 球の下の敷物と影
  const felt = kiji.velvet('#7c2430', { scale: 0.12 }), gold = kiji.brass('#d8a748');
  put(lathe([[0, 0.3], [39, 0.3], [40, 0]], felt, 96), 0, 0, 0);
  const band = sh(new THREE.TorusGeometry(37, 0.3, 6, 100).rotateX(Math.PI / 2), gold); put(band, 0, 0.3, 0);
  put(contact(88, 88, 0.75), 0, 0.42, 0);
  // 皿とジンジャークッキー
  const china = kiji.glaze('#e8e4dc', { scale: 0.2 }), ginger = kiji.bone('#b06a2c', { scale: 0.35, bump: 2.5, dirt: '#5a2a08' }), icing = std({ color: '#fbf4ee', roughness: 0.45 });
  const plate = new THREE.Group();
  plate.add(contact(30, 30), lathe([[0, 0.5], [7.5, 0.5], [9, 0.9], [12.4, 2.2], [12.8, 2.0], [9.2, 0], [0, 0]], china, 64));
  plate.add(at(sh(new THREE.TorusGeometry(12.5, 0.18, 6, 72).rotateX(Math.PI / 2), gold), 0, 2.15, 0));
  const star = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, q = i % 2 ? 1.9 : 3.8; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); }
  const heart = new THREE.Shape(); heart.moveTo(0, -3.2); heart.bezierCurveTo(-5, 0.2, -3, 4.4, 0, 1.8); heart.bezierCurveTo(3, 4.4, 5, 0.2, 0, -3.2);
  [[star, -4.4, -2, 1.2, 0.3], [heart, 3.8, -3.4, 1.5, -0.5], [heart, -2, 4.6, 1.4, 0.9], [star, 5, 3.4, 2.0, 1.1], [star, 0.6, 0.4, 2.8, -0.2]].forEach(([s, x, z, y, a]) => {
    const c = new THREE.Group();
    c.add(sh(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.3, bevelSegments: 4, curveSegments: 16 }).rotateX(-Math.PI / 2), ginger));
    const line = s.getPoints(16).map((p) => [p.x * 0.72, 1.0, -p.y * 0.72]); c.add(sh(taper(line, 0.16, 0.16, 44, 5), icing));
    for (let i = 0; i < 3; i++) c.add(at(sh(ball3(0.3, 0, 0, 0, 1, 0.7, 1, 10), i % 2 ? red() : icing), (i - 1) * 0.9, 1.0, 0.2));
    c.rotation.set(0.08 * a, a, 0); plate.add(at(c, x, y - 0.6, z));
  });
  put(plate, -30, 0, 17).scale.setScalar(0.9);
  // ココアのカップと湯気
  const mug = new THREE.Group(), glaze = kiji.glaze('#b5342c', { scale: 0.2 });
  mug.add(contact(18, 18), lathe([[0, 0], [5, 0], [5.8, 0.6], [6, 11], [5.7, 11.5], [5.3, 11], [5.1, 2], [0, 1.6]], glaze, 64));
  mug.add(at(sh(new THREE.CircleGeometry(5.25, 48).rotateX(-Math.PI / 2), phys({ color: '#5a2c14', roughness: 0.2, clearcoat: 1 })), 0, 9.8, 0));
  for (const [x, z] of [[-1.6, 0.6], [1.2, -1.4], [1.6, 1.8]]) mug.add(at(sh(new RoundedBoxGeometry(2, 1.4, 2, 3, 0.55), icing), x, 10, z));
  mug.add(at(sh(new THREE.TorusGeometry(3.1, 0.9, 16, 32, Math.PI * 1.25).rotateZ(-Math.PI * 0.625), glaze), 6.2, 6, 0));
  for (const y of [3.4, 7.8]) mug.add(at(sh(new THREE.TorusGeometry(6.03, 0.22, 6, 48).rotateX(Math.PI / 2), icing), 0, y, 0));
  const steamTex = canvasTex(128, (c, s) => { const q = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,240,230,.9)'); q.addColorStop(1, 'rgba(255,240,230,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
  const steam = Array.from({ length: 6 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0, fog: false })); sp.userData.fx = true; mug.add(sp); return sp; });
  put(mug, -43, 0, 5);
  // 毛糸玉と編み棒
  const yarn = new THREE.Group(), wool = phys({ color: '#2e8a70', roughness: 0.95, sheen: 1, sheenColor: '#9ae0c8' }), winds = [];
  for (let i = 0; i < 30; i++) winds.push(new THREE.TorusGeometry(5.6 - (i % 3) * 0.14, 0.38, 3, 20).rotateX(r() * 6.3).rotateY(r() * 6.3));
  yarn.add(at(sh(merge(winds), wool), 0, 6, 0), at(sh(ball3(5.4, 0, 0, 0, 1, 1, 1, 32), wool), 0, 6, 0), contact(18, 18));
  yarn.add(sh(taper([[4, 3, 3], [8, 0.4, 6], [15, 0.4, 3], [19, 0.4, 9], [27, 0.4, 7]], 0.3, 0.3, 60, 6), wool));
  for (const [a, b] of [[[-9, 4, 2], [7, 14, -4]], [[9, 5, 1], [-6, 14, -2]]]) yarn.add(sh(taper([a, b], 0.34, 0.34, 2, 10), gold), at(sh(ball3(0.9, 0, 0, 0), red()), ...b));
  put(yarn, 31, 0, 30).scale.setScalar(0.85);
  // 積んだ本
  const pages = kiji.paper('#e8dcc0', { scale: 0.3 });
  const books = new THREE.Group(); books.add(contact(34, 26));
  [['#2e5a7c', 22, 3.6, 16, 0.12], ['#8c2f3a', 19, 3, 14, -0.1], ['#3f6a48', 16, 2.6, 12, 0.3]].reduce((y, [c, w, h, d, a]) => {
    const b = new THREE.Group(), leather = kiji.cloth(c, { scale: 0.5 });
    b.add(sh(new RoundedBoxGeometry(w - 0.6, h - 1, d - 0.8, 2, 0.3), pages));
    for (const s of [-1, 1]) b.add(at(sh(new RoundedBoxGeometry(w, 0.6, d, 3, 0.25), leather), 0, s * (h / 2 - 0.3), 0));
    b.add(at(sh(new RoundedBoxGeometry(0.9, h, d, 3, 0.4), leather), -w / 2 + 0.3, 0, 0));
    for (const s of [-1, 1]) b.add(at(sh(new THREE.BoxGeometry(0.96, 0.25, d + 0.06), gold), -w / 2 + 0.3, s * h * 0.22, 0));
    b.rotation.y = a; books.add(at(b, 0, y + h / 2, 0)); return y + h;
  }, 0);
  put(books, -49, 0, -16);
  // 灯り。布の笠と真ちゅうの足
  const lamp = new THREE.Group();
  lamp.add(contact(24, 24), lathe([[0, 0], [7, 0], [6.4, 1.2], [2, 2.2], [1, 6], [3, 10], [1, 14], [0.7, 22]], gold));
  const lampShade = phys({ color: '#f0c890', emissive: '#ff9c3a', emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide });
  lamp.add(lathe([[10, 18], [5.6, 29]], lampShade));
  for (const [rad, y] of [[10, 18], [5.6, 29]]) lamp.add(at(sh(new THREE.TorusGeometry(rad, 0.3, 6, 48).rotateX(Math.PI / 2), gold), 0, y, 0));
  put(lamp, -57, 0, -29);
  // 壁。縦じまと小花の壁紙、腰板、廻り縁
  const paper = canvasTex(1024, (c, s) => {
    const q = rng(8); c.fillStyle = '#5a3552'; c.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 128) { c.fillStyle = '#4c2b47'; c.fillRect(x, 0, 52, s); c.fillStyle = 'rgba(216,167,72,.5)'; c.fillRect(x + 54, 0, 4, s); c.fillRect(x - 6, 0, 4, s); }
    for (let y = 32; y < s; y += 128) for (let x = 90; x < s; x += 128) { const yy = y + ((x / 128) % 2) * 64; c.fillStyle = 'rgba(236,190,150,.55)'; for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.beginPath(); c.ellipse(x + Math.cos(a) * 10, yy + Math.sin(a) * 10, 9, 5, a, 0, 7); c.fill(); } c.fillStyle = '#d8a748'; c.beginPath(); c.arc(x, yy, 4, 0, 7); c.fill(); }
    for (let i = 0; i < 9000; i++) { c.fillStyle = q() < 0.5 ? 'rgba(255,230,220,.07)' : 'rgba(20,0,20,.12)'; c.fillRect(q() * s, q() * s, 2, 6); }
  });
  paper.repeat.set(5, 2);
  put(sh(new THREE.PlaneGeometry(240, 90), std({ map: paper, roughness: 0.92 })), 0, 45, -42);
  const oak = kiji.wood('#6a3a1e', { scale: 0.1 });
  put(sh(new THREE.BoxGeometry(240, 9, 1), oak), 0, 4.5, -41.6);
  put(sh(new THREE.BoxGeometry(240, 1.4, 2.4), oak), 0, 9.6, -41);
  for (let x = -112; x < 113; x += 16) put(sh(new RoundedBoxGeometry(12, 5.6, 0.8, 2, 0.35), oak), x, 4.4, -40.9);
  // 窓。外は雪の夜。深い枠と桟、たまった雪、ひだのあるビロードのカーテン
  const WX = 10, WY = 30, WW = 76, WH = 36;
  const outside = canvasTex(1024, (c, s) => {
    const q = rng(6), gr = c.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#0c1844'); gr.addColorStop(0.55, '#3050a0'); gr.addColorStop(1, '#a08ac0'); c.fillStyle = gr; c.fillRect(0, 0, s, s);
    c.fillStyle = '#fff6da'; c.shadowColor = '#cfe0ff'; c.shadowBlur = 80; c.beginPath(); c.arc(s * 0.2, s * 0.24, 56, 0, 7); c.fill(); c.shadowBlur = 0;
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${q() * 0.8})`; c.fillRect(q() * s, q() * s * 0.6, 3, 3); }
    for (const [y, col] of [[0.66, '#27386e'], [0.78, '#4a5e98']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, s); for (let x = 0; x <= s; x += 128) c.quadraticCurveTo(x - 64, s * (y - q() * 0.16), x, s * y); c.lineTo(s, s); c.fill(); }
    for (let i = 0; i < 26; i++) { const x = q() * s, y = s * (0.74 + q() * 0.2), h = 40 + q() * 80; c.fillStyle = '#16244c'; c.beginPath(); c.moveTo(x - h * 0.3, y); c.lineTo(x, y - h); c.lineTo(x + h * 0.3, y); c.fill(); if (i % 3 === 0) { c.fillStyle = '#ffc45a'; c.fillRect(x + 30, y - 16, 14, 18); } }
  });
  put(new THREE.Mesh(new THREE.PlaneGeometry(WW, WH), new THREE.MeshBasicMaterial({ map: outside, fog: false })), WX, WY, -41.4);
  const cream = kiji.wood('#e8d6bc', { scale: 0.12, tone: 0.15, dirt: '#8a7050' }), snowy = std({ color: '#dce6ff', roughness: 0.8, emissive: '#1c2a50' });
  for (const [w, h, x, y] of [[WW + 6, 3, 0, WH / 2 + 1], [3, WH + 4, -WW / 2 - 1, 0], [3, WH + 4, WW / 2 + 1, 0], [1.4, WH, 0, 0], [1.4, WH, -WW / 4, 0], [1.4, WH, WW / 4, 0], [WW, 1.3, 0, 4]]) put(sh(new RoundedBoxGeometry(w, h, 2.4, 2, 0.45), cream), WX + x, WY + y, -40.4);
  put(sh(new RoundedBoxGeometry(WW + 12, 2.4, 7, 3, 0.9), cream), WX, WY - WH / 2 - 0.8, -38.4);
  for (let x = -WW / 2 + 9; x < WW / 2; x += 19) put(sh(ball3(9, 0, 0, 0, 1.05, 0.22, 0.24, 24), snowy), WX + x, WY - WH / 2 + 0.7, -39.6);
  const velvet = kiji.velvet('#a02c3c', { scale: 0.1 }); velvet.side = THREE.DoubleSide;
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(18, 50, 54, 20), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), pinch = Math.exp(-(((y + 8) / 9) ** 2)); p.setXYZ(i, x * (1 - 0.5 * pinch) + s * 4 * pinch, y, Math.sin(x * 2.1) * (1.5 - 0.7 * pinch)); }
    geo.computeVertexNormals();
    put(sh(geo, velvet), WX + s * (WW / 2 + 5), 32, -37.6);
    put(sh(new THREE.TorusGeometry(5, 0.8, 10, 32).scale(1, 0.45, 0.8), gold), WX + s * (WW / 2 + 8.5), 24, -37);
  }
  // 棚の本と木の汽車
  for (const [x0, y] of [[-78, 30], [-78, 17], [68, 19]]) {
    put(sh(new RoundedBoxGeometry(30, 1.6, 9, 2, 0.4), oak), x0, y, -37);
    if (x0 < 0) for (let x = x0 - 13; x < x0 + 12;) { const w = 1.7 + r() * 1.3, h = 6 + r() * 4; const b = sh(new RoundedBoxGeometry(w, h, 6, 2, 0.35), kiji.cloth(['#8c2f3a', '#2e5a7c', '#3f6a48', '#b7812f', '#5a3a6c'][(r() * 5) | 0], { scale: 0.5 })); put(b, x + w / 2, y + 0.8 + h / 2, -37); put(sh(new THREE.BoxGeometry(w + 0.1, 0.4, 6.1), gold), x + w / 2, y + 0.8 + h * 0.78, -37); x += w + 0.15; }
    else for (let i = 0; i < 3; i++) { const x = x0 - 8 + i * 8, paint = [red(), kiji.glaze('#2e7d6b'), kiji.wood('#d09a48')][i]; put(sh(new RoundedBoxGeometry(6.4, 3, 4, 3, 0.6), paint), x, y + 3.4, -37); put(sh(new THREE.CylinderGeometry(1.5, 1.5, 3.6, 24).rotateZ(Math.PI / 2), paint), x - 0.8, y + 5.6, -37); put(sh(new THREE.CylinderGeometry(0.8, 0.6, 2, 16), gold), x - 2, y + 7.4, -37); for (const d of [-2, 2]) put(sh(new THREE.CylinderGeometry(1.3, 1.3, 0.9, 24).rotateX(Math.PI / 2), oak), x + d, y + 2.1, -34.8); }
  }
  fuse(g);
  // 球のガラスを通ったランプの光。机の上に三日月に集まる
  const caustic = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,k;varying vec2 p;
float line(float r,float at,float w){float x=(r-at)/w;return exp(-x*x);}
void main(){float r=length(p),d=atan(p.y,p.x)-.72,fan=smoothstep(.85,.1,abs(d)),w=sin(d*11.+t*.7)*.45+sin(d*23.-t*.5)*.25;
float at=${R}.+11.-9.*d*d+w;
vec3 c=vec3(1.,.82,.5)*(line(r,at,.85)*.95+line(r,at-2.6-w,.9)*.35+line(r,${R}.+8.,4.)*.3);
c+=vec3(.5,.7,1.)*line(r,at+1.5,.8)*.45;gl_FragColor=vec4(c*fan*k*2.2,1.);}`,
  });
  const light0 = new THREE.Mesh(new THREE.RingGeometry(R + 4, R + 22, 72, 6).rotateX(-Math.PI / 2), caustic); light0.userData.fx = true; put(light0, 0, 0.75, 0);
  // 子ども
  const kid = child(), shade0 = contact(44, 30, 0.6);
  fuse(kid.g); g.add(kid.g, shade0);
  // 窓の外に降る雪
  const flakes = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, depthWrite: false, opacity: 0.85 }), 90);
  flakes.userData.fx = true; flakes.frustumCulled = false; g.add(flakes);
  g.traverse((o) => { o.castShadow = false; });
  g.visible = false;
  const live = (t, e, tall) => {
    for (let i = 0; i < 90; i++) {
      const u = (i * 0.6180339) % 1, v = 1 - (((i * 0.377) + t * (0.05 + (i % 5) * 0.012)) % 1);
      tmp.position.set(WX - WW / 2 + u * WW + Math.sin(t + i) * 0.4, WY - WH / 2 + v * WH, -41); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(0.22 + (i % 3) * 0.12); tmp.updateMatrix(); flakes.setMatrixAt(i, tmp.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
    // 子どもは球の右から身を乗り出してのぞく。縦長の画面では球の奥から
    const lean = e * e;
    kid.g.position.set(tall ? 14 : 32 + 7 * (1 - lean), tall ? 24 : 6 + Math.sin(t * 0.9) * 0.25, tall ? -30 : 0);
    kid.g.rotation.set(0.04, -0.5, 0.1 * lean, 'YZX');
    kid.head.rotation.set(0.0, -0.06, 0.08 + Math.sin(t * 0.7) * 0.02);
    const blink = (t % 4.2) < 0.13 ? 0.12 : 1; for (const s of kid.eyes) s.scale.y = blink;
    shade0.position.set(kid.g.position.x, 0.2, kid.g.position.z + 8);
    steam.forEach((sp, i) => { const k = (t * 0.22 + i / 6) % 1; sp.position.set(Math.sin(k * 6 + i) * 1.6, 12 + k * 15, 0); sp.scale.setScalar(3 + k * 7); sp.material.opacity = 0.3 * Math.sin(k * Math.PI); });
  };
  return { g, live, shade: lampShade, caustic };
}

const person = (coat, scarf) => {
  const g = new THREE.Group(), c = flat(coat, 0.7), skin = flat('#f1c3a0', 0.6);
  g.add(at(sh(new THREE.ConeGeometry(0.27, 0.6, 14), c), 0, 0.36, 0));
  g.add(at(sh(new THREE.SphereGeometry(0.15, 14, 10), skin), 0, 0.73, 0));
  g.add(at(sh(new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), flat(scarf, 0.9)), 0, 0.77, 0));
  g.add(at(sh(new THREE.SphereGeometry(0.06, 8, 6), snow()), 0, 0.95, 0));
  const s = sh(new THREE.TorusGeometry(0.13, 0.045, 6, 16), flat(scarf, 0.9)); s.rotation.x = Math.PI / 2; g.add(at(s, 0, 0.6, 0));
  g.add(at(box(0.08, 0.06, 0.42, dark()), -0.1, 0.03, 0.04)); g.add(at(box(0.08, 0.06, 0.42, dark()), 0.1, 0.03, -0.06));
  for (const s of [-1, 1]) { const arm = sh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 8), c); arm.rotation.z = s * 0.7; g.add(at(arm, s * 0.21, 0.46, 0)); g.add(at(sh(new THREE.SphereGeometry(0.05, 8, 6), flat(scarf, 0.9)), s * 0.3, 0.36, 0)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), dark()), s * 0.055, 0.74, 0.14)); }
  return g;
};

function trayLook(m, anim) {
  const g = new THREE.Group(), hw = m.hw, hd = m.hd, gondola = m.skin === 'gondola';
  const body = gondola ? red() : wood(), trim = brass();
  g.add(at(box(hw * 2, 0.12, hd * 2, body), 0, -0.06, 0));
  const doors = [];
  for (const [k, x, z, w, d] of [['w', -hw + 0.06, 0, 0.12, hd * 2], ['e', hw - 0.06, 0, 0.12, hd * 2], ['n', 0, -hd + 0.06, hw * 2, 0.12], ['s', 0, hd - 0.06, hw * 2, 0.12]]) {
    const wl = at(box(w, 0.42, d, body), x, 0.21, z), top = at(box(w + 0.04, 0.07, d + 0.04, trim), 0, 0.23, 0);
    wl.add(top); g.add(wl); if (m.sides.includes(k)) { wl.userData.keep = true; doors.push(wl); }
  }
  if (gondola) {
    for (const x of [-hw + 0.08, hw - 0.08]) g.add(at(cyl(0.05, 0.05, 1.9, dark(), 8), x, 0.95, 0));
    g.add(at(box(hw * 2, 0.08, 0.12, dark()), 0, 1.9, 0)); g.add(at(cyl(0.04, 0.04, 0.7, dark(), 8), 0, 2.25, 0));
    const wheel = sh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), brass()); wheel.rotation.y = Math.PI / 2; g.add(at(wheel, 0, 2.6, 0));
  } else {
    for (const z of [-hd - 0.08, hd + 0.08]) {
      g.add(at(box(hw * 2 + 0.3, 0.07, 0.1, trim), 0, -0.34, z));
      const curl = sh(new THREE.TorusGeometry(0.22, 0.045, 8, 16, Math.PI), trim); curl.rotation.z = Math.PI / 2; g.add(at(curl, -hw - 0.15, -0.12, z));
    }
    g.add(at(sh(new THREE.SphereGeometry(0.26, 12, 10), flat('#c9a77a', 0.9)), hw + 0.28, 0.16, -hd + 0.25));
    g.add(at(box(0.22, 0.14, 0.3, flat('#f5efe0', 1)), hw + 0.25, 0.1, hd - 0.3));
  }
  fuse(g);
  anim.push(() => { g.position.set(m.px, m.py, m.pz); const open = !m.going; for (const d of doors) d.scale.y = open ? 0.15 : 1, d.position.y = open ? 0.03 : 0.21; });
  return g;
}

// 傾けるほど舞い上がり、傾けた向きへ流れる雪
function flurry() {
  const N = 520, im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.55, 1.7), transparent: true, opacity: 0.85, depthWrite: false }), N);
  im.userData.fx = true; im.frustumCulled = false;
  const r = rng(3), p = Array.from({ length: N }, () => ({ x: r() * 16 - 8, y: r() * 9 - 2, z: r() * 16 - 8, s: 0.018 + r() * 0.035, f: r() * 6 }));
  return { im, p };
}

let G, sky;
const tmp = new THREE.Object3D(), col = new THREE.Color(), camDir = new THREE.Vector3(1, 0.98, 1).normalize();
const right = new THREE.Vector3(1, 0, -1).normalize(), up = new THREE.Vector3().crossVectors(camDir, right).normalize();

export default {
  ground: -1.2, skirt: Infinity, dust: [-0.8, 0.14, '#ffffff'],
  floor: { main: ['#d9d3d6', '#cbc2c6'], snow: ['#ffffff', '#fdfdff'], ice: ['#ffffff', '#fbfeff'] },
  trim: '#e7edf8',
  rail: kiji.params('wood', '#6b4028', { scale: 1.2 }),
  mat(name) {
    const m = this.paint(name); TINT.add(m); return m;
  },
  paint(name) {
    if (name === 'main') return lit(kiji.on(phys({ map: canvasTex(1024, (g, s) => cobble(g, s, rng(12), '#4c4258', 12)), vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }), 'stone', { scale: 0.9, tone: 0.02, bump: 1.2, dirt: '#8890b0' }));
    if (name === 'snow') return lit(phys({ map: canvasTex(1024, (g, s) => snowTex(g, s, rng(4))), vertexColors: true, roughness: 0.66 }), { snow: true });
    if (name === 'ice') return lit(phys({ map: canvasTex(1024, (g, s) => iceTex(g, s, rng(8))), vertexColors: true, roughness: 0.04, clearcoat: 1 }), { gloss: 'rink' });
    if (name === 'chute') return phys({ color: '#cfe8fb', roughness: 0.14, clearcoat: 1, side: THREE.DoubleSide });
    return snow();
  },
  side(k) {
    const f = k === 'snow' || k === 'chute' ? rockTex : stoneTex, map = canvasTex(512, (g, s) => f(g, s, rng(2)));
    if (f === rockTex) map.repeat.set(0.5, 0.5);
    return lit(kiji.on(std({ map, roughness: 0.85, side: THREE.DoubleSide }), 'stone', { scale: 0.45, tone: 0.3, bump: 3.5 }));
  },
  sky(g, W, H) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#34427e'); gr.addColorStop(0.45, '#8a6c9a'); gr.addColorStop(0.75, '#e79a80'); gr.addColorStop(1, '#f6cfa0');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const r = rng(21);
    for (const [y, c] of [[0.62, '#6f5f8c'], [0.72, '#54507c'], [0.83, '#3c3e66']]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 96) g.lineTo(x, H * (y - r() * 0.1));
      g.lineTo(W, H); g.fill();
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.8})`; g.fillRect(r() * W, r() * H, 2, 2); }
  },
  mover(m, kit) {
    const g = new THREE.Group(), s = m.skin || '', follow = (f) => { kit.anim.push((t, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); f?.(t, w); }); return g; };
    if (m.type === 'tray') return trayLook(m, kit.anim);
    queueMicrotask(() => { if (!s.startsWith('snowball') && s !== 'chestnut' && s !== 'hand') fuse(g); });
    if (s.startsWith('skater')) {
      const i = +s.slice(6), p = person(['#c2413b', '#2f7f86', '#d79a2b'][i], ['#f4ead2', '#e8e8f4', '#7a2f4a'][i]); g.add(p);
      return follow((t) => { if (m.vx || m.vz) p.rotation.y = Math.atan2(m.vx, m.vz); p.rotation.z = Math.sin(t * 3 + i) * 0.14; });
    }
    if (s === 'snowball') {
      const b = sh(new THREE.IcosahedronGeometry(1, 3), snow()), p = b.geometry.attributes.position, v = new THREE.Vector3(), r = rng(6);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + Math.sin(v.x * 9) * Math.sin(v.y * 8) * Math.sin(v.z * 7) * 0.09); p.setXYZ(i, v.x, v.y, v.z); }
      b.geometry.computeVertexNormals(); g.add(b);
      for (let i = 0; i < 9; i++) { const t = sh(new THREE.DodecahedronGeometry(0.08, 0), wood()); v.set(r() - 0.5, r() - 0.5, r() - 0.5).setLength(0.99); t.position.copy(v); t.scale.setScalar(0.6); b.add(t); }
      return follow(() => { b.scale.setScalar(m.r); b.position.y = m.r; b.rotation.x = -(m.r - 0.24) * 9; });
    }
    if (s.startsWith('drift')) {
      for (const [x, y, z, rad] of [[0, 0.28, 0, 0.55], [0.2, 0.62, 0.1, 0.34], [-0.25, 0.2, 0.2, 0.34]]) g.add(at(sh(new THREE.DodecahedronGeometry(rad, 1), snow()), x, y, z));
      return follow();
    }
    if (s.startsWith('gate')) {
      g.add(at(cyl(0.3, 0.34, 0.62, red(), 16), 0, 0.31, 0));
      for (const y of [0.22, 0.46]) g.add(at(cyl(0.335, 0.335, 0.09, snow(), 16), 0, y, 0));
      g.add(at(sh(new THREE.SphereGeometry(0.19, 12, 8), brass()), 0, 0.72, 0));
      return follow();
    }
    if (s === 'barrel') { g.add(at(cyl(0.34, 0.3, 0.6, wood(), 18), 0, 0.3, 0)); for (const y of [0.12, 0.48]) g.add(at(cyl(0.35, 0.35, 0.05, dark(), 18), 0, y, 0)); g.add(at(cyl(0.33, 0.35, 0.1, snow(), 18), 0, 0.64, 0)); return follow(); }
    if (s === 'postbox') { g.add(at(cyl(0.27, 0.27, 0.62, red(), 20), 0, 0.31, 0)); g.add(at(sh(new THREE.SphereGeometry(0.28, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), snow()), 0, 0.62, 0)); g.add(at(box(0.3, 0.05, 0.05, dark()), 0.02, 0.46, 0.26)); return follow(); }
    if (s === 'chestnut') {
      // 焼き栗の屋台
      g.add(at(box(0.8, 0.45, 0.6, wood()), 0, 0.22, 0));
      g.add(at(cyl(0.26, 0.2, 0.16, dark(), 18), 0, 0.53, 0));
      const coal = std({ color: '#3a1408', emissive: lin('#ff6a1a'), emissiveIntensity: 2.6 }); g.add(at(cyl(0.22, 0.22, 0.02, coal, 18), 0, 0.62, 0));
      for (let i = 0; i < 9; i++) g.add(at(sh(new THREE.SphereGeometry(0.065, 8, 6), flat('#6b3416', 0.4)), Math.cos(i * 2.4) * 0.15 * (i / 9 + 0.2), 0.68, Math.sin(i * 2.4) * 0.15 * (i / 9 + 0.2)));
      for (const x of [-0.42, 0.42]) g.add(at(cyl(0.025, 0.025, 1.2, dark(), 8), x, 0.6, -0.28));
      const aw = box(1.1, 0.07, 0.55, cache('stall', () => lit(kiji.cloth('#b5342c', { scale: 2 })))); aw.rotation.x = 0.25; g.add(at(aw, 0, 1.25, -0.2));
      const smoke = Array.from({ length: 4 }, () => { const q = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#f3e6e0', transparent: true, opacity: 0.3, depthWrite: false })); q.userData.fx = true; g.add(q); return q; });
      return follow((t) => smoke.forEach((q, i) => { const k = (t * 0.45 + i / 4) % 1; q.position.set(Math.sin(k * 5) * 0.12, 0.7 + k * 1.3, 0); q.scale.setScalar(0.5 + k * 1.6); q.material.opacity = 0.35 * (1 - k); }));
    }
    if (s === 'snowman') {
      for (const [y, rad] of [[0.3, 0.38], [0.76, 0.27], [1.12, 0.19]]) g.add(at(sh(new THREE.SphereGeometry(rad, 18, 14), snow()), 0, y, 0));
      const nose = sh(new THREE.ConeGeometry(0.045, 0.22, 8), flat('#e8772a', 0.6)); nose.rotation.set(Math.PI / 2, 0, -0.7); g.add(at(nose, 0.14, 1.12, 0.14));
      const sc = sh(new THREE.TorusGeometry(0.2, 0.055, 8, 20), red()); sc.rotation.x = Math.PI / 2; g.add(at(sc, 0, 0.95, 0));
      g.add(at(cyl(0.12, 0.14, 0.2, dark(), 14), 0, 1.34, 0));
      return follow();
    }
    if (s === 'lamp') {
      g.add(at(cyl(0.07, 0.12, 1.3, dark(), 10), 0, 0.65, 0));
      g.add(at(sh(new THREE.SphereGeometry(0.2, 14, 10), std({ color: '#ffe0a0', emissive: lin('#ffb54a'), emissiveIntensity: 2.4 })), 0, 1.42, 0));
      g.add(at(sh(new THREE.ConeGeometry(0.27, 0.18, 12), dark()), 0, 1.66, 0));
      return follow();
    }
    if (s === 'hub') {
      g.add(at(cyl(0.55, 0.6, 0.5, phys({ color: '#8a5a32', roughness: 0.35, clearcoat: 1 }), 32), 0, 0.25, 0));
      g.add(at(sh(new THREE.SphereGeometry(0.3, 20, 14), brass()), 0, 0.6, 0));
      return follow();
    }
    if (s === 'hand') {
      const arm = new THREE.Group();
      arm.add(at(box(m.len * 2, 0.34, 0.26, dark()), 0, 0.3, 0));
      const tip = sh(new THREE.ConeGeometry(0.34, 0.6, 4), brass()); tip.rotation.z = -Math.PI / 2; arm.add(at(tip, m.len + 0.2, 0.3, 0));
      const tail = sh(new THREE.TorusGeometry(0.24, 0.09, 8, 20), brass()); tail.rotation.x = Math.PI / 2; arm.add(at(tail, -m.len - 0.15, 0.3, 0));
      g.add(arm);
      return follow(() => { arm.rotation.y = m.yaw; });
    }
    return null;
  },
  check(c, i, kit) {
    const g = new THREE.Group();
    for (const [a, b] of [[0.12, 0.12], [c.w - 0.12, c.d - 0.12]]) {
      g.add(at(cyl(0.035, 0.05, 0.8, dark(), 8), c.x + a, c.h + 0.4, c.z + b));
      const m = std({ color: '#ffd9a0', emissive: lin('#ff9a30'), emissiveIntensity: 0.15 }), l = at(sh(new THREE.SphereGeometry(0.13, 12, 8), m), c.x + a, c.h + 0.9, c.z + b);
      g.add(l); kit.anim.push((t, w) => { m.emissiveIntensity = w.checkIndex >= i ? 2.8 : 0.15; });
    }
    return g;
  },
  build(kit) {
    const { group, fixed, anim, lv } = kit;
    LAMPS.length = 0; nLight = 0; FY.fA.value.fill(0);
    group.add(fuse(globeBase()));
    const deco = new THREE.Group(); group.add(deco);
    cache('gwin', () => std({ color: '#3a2a20', emissive: lin('#ffb04a'), emissiveIntensity: 0.9 }));
    icicle();
    const town = houses(kit);
    // 街灯と屋台の光を先に取る(数の上限で切れないように)
    for (const [x, z] of [[2.4, 14], [9.6, 12.5], [13.4, 12.5], [-9, 13.5], [-7, 13.5]]) light(x, 1.2, z, 3.4, 1);
    for (const c of lv.checks) for (const [a, b] of [[0, 0], [1, 1]]) light(c.x + a * c.w, c.h + 1.3, c.z + b * c.d, 3.4, 0.9);
    group.add(fuse(town.g), firs(town.used, lv.cells), ground(lv, town.sites), walls(lv, town.used), fuse(scenery(anim)));
    TINT.add(snow());

    // 通り沿いの街灯
    const posts = [[9.2, 13.2], [14.8, 19.8], [1.2, 18.9], [-6.8, 8.2], [0.8, 8.2], [-6.8, 18.8], [-5.8, -0.8], [1, 2.8], [4.5, -0.8], [7.8, 2.8], [5.2, -16.8], [7.8, -13.2], [-5.8, -11.2], [2.8, -18.8], [-10.8, -13.2], [-13.8, -20.8], [-22.8, -23.8], [-22.8, -16.2]];
    const level = (x, z) => lv.cells.get(Math.floor(x) + ',' + Math.floor(z))?.h[0] ?? [...lv.cells.values()].reduce((b, c) => { const d = Math.hypot(c.x + 0.5 - x, c.z + 0.5 - z); return d < b.d ? { d, h: c.h[0] } : b; }, { d: 9, h: 3 }).h;
    const heads = [];
    for (const [x, z] of posts) {
      const y = level(x, z);
      deco.add(at(cyl(0.05, 0.09, 1.5, dark(), 8), x, y + 0.75, z));
      deco.add(at(sh(new THREE.ConeGeometry(0.22, 0.16, 10), dark()), x, y + 1.82, z));
      heads.push({ x, y: y + 1.62, z, zone: zoneOf(x, z) });
      light(x, y + 1.3, z, 3.6, 1.15);
    }
    const pool = new THREE.MeshBasicMaterial({ map: canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#ffb04a'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, s, s); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 });
    for (const [x, z] of posts) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), pool); c.rotation.x = -Math.PI / 2; c.userData.fx = true; if (lv.cells.has(Math.floor(x) + ',' + Math.floor(z))) deco.add(at(c, x, level(x, z) + 0.03, z)); }
    const bulbs = lightBank(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.1, 1.1) }), heads, '#1d1b24');
    deco.add(bulbs);

    // パン屋の煙突。曲がった管が広場の上へ伸びる
    const pipe = new THREE.CatmullRomCurve3([new THREE.Vector3(17, 4, 15.6), new THREE.Vector3(16.4, 6.6, 15.8), new THREE.Vector3(14, 7.9, 16.4), new THREE.Vector3(12.6, 7.6, 16.5), new THREE.Vector3(12.6, 7.05, 16.5)]);
    const tin = std({ color: '#7d6a66', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
    deco.add(sh(new THREE.TubeGeometry(pipe, 40, 0.34, 20, false), brickMat('#9a4a38')));
    for (let i = 1; i < 7; i++) { const ring = sh(new THREE.TorusGeometry(0.36, 0.08, 6, 8), snow()); ring.position.copy(pipe.getPointAt(i / 7)); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pipe.getTangentAt(i / 7)); deco.add(ring); }
    const lip = sh(new THREE.TorusGeometry(0.44, 0.1, 8, 24), snow()); lip.rotation.x = Math.PI / 2; deco.add(at(lip, 12.6, 7.05, 16.5));
    const sign = sh(new THREE.TorusGeometry(0.42, 0.17, 10, 24, Math.PI * 1.5), std({ color: '#d9963c', roughness: 0.5 })); sign.rotation.y = Math.PI / 2; deco.add(at(sign, 18.9, 3.6, 15.5));

    // 時計の広場の文字盤
    const face = new THREE.Mesh(new THREE.CircleGeometry(3.6, 64), std({ map: canvasTex(1024, (g, s) => {
      g.clearRect(0, 0, s, s); g.translate(s / 2, s / 2);
      g.fillStyle = '#f3e6c8'; g.beginPath(); g.arc(0, 0, s * 0.49, 0, 7); g.fill();
      g.strokeStyle = '#8a5a2a'; g.lineWidth = 22; g.beginPath(); g.arc(0, 0, s * 0.47, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(0, 0, s * 0.33, 0, 7); g.stroke();
      g.fillStyle = '#3a2a22'; g.font = `bold ${s / 13}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i * Math.PI / 6 - Math.PI / 2; g.fillText(n, Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4); });
    }), transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.rotation.x = -Math.PI / 2; face.receiveShadow = true; deco.add(at(face, -1.5, 12.51, -15));

    // 索道の綱と支柱
    const cable = (a, b) => { const v = new THREE.Vector3().subVectors(b, a), c = cyl(0.035, 0.035, v.length(), dark(), 6); c.position.copy(a).addScaledVector(v, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); deco.add(c); };
    cable(new THREE.Vector3(6.5, 6.1, -0.6), new THREE.Vector3(6.5, 16.6, -13.4));
    for (const [z, h] of [[-0.6, 6.1], [-13.4, 16.6]]) for (const x of [4.6, 8.4]) { deco.add(at(cyl(0.1, 0.14, h + 0.5, wood(), 10), x, h / 2 - 0.5, z)); deco.add(at(box(2.1, 0.14, 0.14, wood()), x < 6 ? x + 0.95 : x - 0.95, h, z)); }

    // 丘の時計台
    const tower = new THREE.Group();
    tower.add(at(box(2.4, 18.5, 2.4, brickMat('#a8705c')), 0, 8.7, 0));
    for (let y = 2; y < 16; y += 3.4) { tower.add(at(box(2.66, 0.18, 2.66, stone('#e0cfb0', 1)), 0, y + 1.5, 0)); for (const [x, z, ry] of [[0, 1.22, 0], [1.22, 0, Math.PI / 2]]) for (const k of [-0.5, 0.5]) { const w = new THREE.Group(); w.add(sh(new THREE.TorusGeometry(0.27, 0.07, 6, 12, Math.PI), stone('#e0cfb0', 1)), new THREE.Mesh(new THREE.CircleGeometry(0.25, 12, 0, Math.PI), cache('gwin', () => null)), at(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), cache('gwin', () => null)), 0, -0.3, 0), at(box(0.66, 0.09, 0.14, snow()), 0, -0.62, 0.03)); w.rotation.y = ry; tower.add(at(w, x + (ry ? 0 : k), y + 0.5, z - (ry ? k : 0))); } }
    tower.add(at(box(2.8, 0.3, 2.8, snow()), 0, 18.1, 0));
    const spire = sh(new THREE.ConeGeometry(2, 3, 4), brickMat('#3f6a62')); spire.rotation.y = Math.PI / 4; tower.add(at(spire, 0, 19.7, 0));
    tower.add(at(sh(new THREE.SphereGeometry(0.22, 12, 8), brass()), 0, 21.3, 0));
    for (const [x, z, ry] of [[0, 1.22, 0], [1.22, 0, Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), face.material); f.rotation.y = ry; tower.add(at(f, x, 16.6, z)); }
    deco.add(at(tower, -25.2, 0, -21));

    // 丘の上の望遠鏡と、ベンチの二人と一匹
    const pair = new THREE.Group(); pair.add(at(box(1.4, 0.1, 0.4, wood()), 0, 0.3, 0), at(box(1.4, 0.4, 0.08, wood()), 0, 0.55, -0.2));
    const a = person('#3d5a9a', '#e9c05a'), b = person('#8a3a5a', '#cfe0f0'); a.scale.setScalar(0.85); b.scale.setScalar(0.7); pair.add(at(a, -0.35, 0.2, 0), at(b, 0.3, 0.2, 0));
    deco.add(at(pair, -19.5, 13.5, -23.6));
    // 屋根の上の猫
    const cat = new THREE.Group(), fur = dark(); cat.add(at(sh(new THREE.SphereGeometry(0.22, 12, 10), fur), 0, 0.2, 0), at(sh(new THREE.SphereGeometry(0.14, 12, 10), fur), 0.1, 0.48, 0.08));
    for (const s of [-1, 1]) cat.add(at(sh(new THREE.ConeGeometry(0.05, 0.12, 6), fur), 0.1 + s * 0.08, 0.63, 0.08));
    deco.add(at(cat, 16.2, 5.35, 14.2));
    // 雪に残る小さな足あと
    const step = std({ color: '#aab8d8', roughness: 1 });
    for (let i = 0; i < 16; i++) deco.add(at(cyl(0.07, 0.07, 0.02, step, 8), -13.6 + Math.sin(i) * 0.1 + (i % 2) * 0.16, 13.01, -13.5 - i * 0.4));

    fuse(deco);

    const fl = flurry(); fixed.add(fl.im);
    const dm = dome(); group.add(dm.g);
    const rm = room(); fixed.add(rm.g);
    const lamps = roomLights(); fixed.add(lamps.g);
    const casters = [], small = [];
    group.traverse((o) => { if (TINT.has(o.material) || o.material === brass()) o.castShadow = false; if (o.castShadow && o.isMesh) casters.push(o); if (o.userData.small) small.push(o); });
    G = { casters, small, far: false, group, lamps, fl, dm, rm, pool, ride: 0, d0: 0, mine: new THREE.Vector3(), painted: '', reveal: 0, tx: 0, tz: 0, energy: 0, wx: 0, wz: 0, t: null };
    anim.push((t) => { /* 灯り */
      const w = G.world; if (!w) return;
      for (const bank of LAMPS) {
        let dirty = false;
        bank.list.forEach((q, i) => {
          const want = q.zone <= w.checkIndex + 2 || i % 4 === 0 ? 1 : 0;
          if (Math.abs(bank.k[i] - want) < 0.001) return;
          bank.k[i] += (want - bank.k[i]) * Math.min(1, 0.012 + (i % 7) * 0.006); if (Math.abs(bank.k[i] - want) < 0.02) bank.k[i] = want;
          bank.im.setColorAt(i, col.copy(bank.off).lerp(bank.on, bank.k[i])); dirty = true;
        });
        if (dirty) bank.im.instanceColor.needsUpdate = true;
      }
    });
  },
  mood(t, w, env) {
    if (!G) return;
    G.world = w;
    const dt = Math.min(0.05, env.dt || 0.016);
    // 時刻。場所ごとに空と光と雪の色が移る
    const at5 = phaseOf(w.ball), P = PHASE[at5], k = Math.min(1, dt * 1.6), ease = (key) => { now[key] += (P[key] - now[key]) * k; };
    now.sky.forEach((c, i) => c.lerp(col.set(P.sky[i]), k)); now.hill.forEach((c, i) => c.lerp(col.set(P.hill[i]), k));
    for (const key of ['sun', 'haze', 'snow']) now[key].lerp(col.set(P[key]), k);
    for (const key of ['power', 'bg', 'env', 'bloom', 'star']) ease(key);
    now.moon += ((P.moon ? 1 : 0) - now.moon) * k;
    env.sun.color.copy(now.sun); env.sun.intensity = now.power;
    env.sun.position.set(at5 === 4 ? 34 : -24, at5 === 4 ? 18 : 26, 14);
    env.scene.backgroundIntensity = now.bg; env.scene.environmentIntensity = now.env;
    env.haze.color.copy(now.haze); env.haze.near = 14; env.haze.far = 62; env.bloom.strength = now.bloom;
    for (const m of TINT) m.color.copy(now.snow);
    G.pool.opacity = at5 === 2 ? 0.3 : at5 === 4 ? 0.04 : 0.16;
    FY.fK.value += ([1.0, 1.25, 1.55, 1.45, 0.5][at5] - FY.fK.value) * k;
    FY.fT.value = t;
    spillMat().opacity += ([0.4, 0.55, 0.72, 0.6, 0.1][at5] - spillMat().opacity) * k;
    if (G.group) { kiji.follow(G.group); G.group.updateWorldMatrix(true, false); FY.fInv.value.copy(G.group.matrixWorld).invert(); FY.fEye.value.copy(env.camera.position).applyMatrix4(FY.fInv.value); }
    // 影は空の青を帯びる
    env.fill.color.set('#8fa8ff'); env.fill.groundColor.set('#4a5284'); env.fill.intensity = 0.35;
    const bgc = env.scene.background?.image;
    if (bgc?.width === 1536 && bgc.getContext) {
      const key = now.sky.map((c) => c.getHexString()).join() + now.star.toFixed(1) + now.moon.toFixed(1);
      if (key !== G.painted && (!G.paintedAt || Math.abs(t - G.paintedAt) > 0.12)) { paintSky(bgc.getContext('2d'), bgc.width, bgc.height); env.scene.background.needsUpdate = true; G.painted = key; G.paintedAt = t; }
    }

    // 索道に乗る間はカメラを引き、村の灯を見下ろす
    const riding = w.ball.z < -1.6 && w.ball.z > -12.6 && w.ball.x > 4 && w.ball.y > 3;
    G.ride += ((riding ? 1 : 0) - G.ride) * Math.min(1, dt * 1.4);
    if (G.ride > 0.002 && !G.reveal) {
      const c = env.camera;
      if (c.position.distanceToSquared(G.mine) > 1e-8) G.d0 = c.position.length();
      const d0 = G.d0, target = tmp.position.set(0, -2.6 * G.ride, 0);
      c.position.copy(camDir).multiplyScalar(d0 * (1 + 0.6 * G.ride)).add(target); c.lookAt(target); G.mine.copy(c.position);
      c.far = Math.max(c.far, d0 * 3.5); c.updateProjectionMatrix();
      env.haze.near = 14 + d0 * 0.6 * G.ride; env.haze.far = 62 + d0 * G.ride;
    }

    // 雪の舞い上がり
    const tx = w.tilt.x, tz = w.tilt.z, change = Math.hypot(tx - G.tx, tz - G.tz) / dt;
    G.tx = tx; G.tz = tz;
    G.energy = Math.max(G.energy * Math.exp(-dt * 0.9), Math.min(1, change * 0.45 + Math.max(0, Math.hypot(tx, tz) - 0.22) * 2.2));
    G.wx += (tx * 11 - G.wx) * Math.min(1, dt * 2); G.wz += (tz * 11 - G.wz) * Math.min(1, dt * 2);
    const cam = env.camera, fx = G.rm.g.parent?.position, live = 130 + 490 * G.energy;
    const wrap = (v, lo, span) => ((((v - lo) % span) + span) % span) + lo;
    G.fl.p.forEach((p, i) => {
      p.x = wrap(p.x + (G.wx + Math.sin(t * 1.3 + p.f) * 0.4) * dt, -8, 16);
      p.z = wrap(p.z + (G.wz + Math.cos(t * 1.1 + p.f) * 0.4) * dt, -8, 16);
      p.y = wrap(p.y + (-0.6 - p.s * 8 + G.energy * (2.6 + Math.sin(p.f * 3 + t * 2) * 2)) * dt, -2, 9);
      tmp.position.set(p.x - (fx?.x || 0), p.y - (fx?.y || 0), p.z - (fx?.z || 0));
      tmp.scale.setScalar(i < live && G.reveal < 0.5 ? p.s * (1 + G.energy * 0.5) : 0); tmp.rotation.set(t + p.f, p.f, 0); tmp.updateMatrix(); G.fl.im.setMatrixAt(i, tmp.matrix);
    });
    G.fl.im.instanceMatrix.needsUpdate = true;

    // 明かし。丘の上の広場に着くと少し引き、ゴールで球の全体と部屋が見える
    const done = w.done;
    const want = done ? 1 : w.ball.x < -17.2 && w.ball.y > 13.3 ? 0.3 : 0;
    G.reveal = want > G.reveal ? Math.min(want, G.reveal + dt * (want === 1 ? 0.34 : 0.2)) : Math.max(want, G.reveal - dt * 2);
    const e = G.reveal * G.reveal * (3 - 2 * G.reveal);
    G.dm.g.visible = G.reveal > 0.01; G.dm.mat.uniforms.k.value = Math.min(1, G.reveal * 2.5);
    G.rm.g.visible = G.reveal > 0.2;
    const lum = Math.max(0, Math.min(1, (G.reveal - 0.12) * 1.6));
    // ランプの灯は、ごくゆっくりゆらぐ
    const sway = 1 + Math.sin(t * 1.4) * 0.05 + Math.sin(t * 0.8 + 2) * 0.025;
    G.lamps.list.forEach(([l, i], n) => { l.intensity = i * lum * (n ? 1 : sway); });
    G.rm.shade.emissiveIntensity = 0.55 * sway; G.rm.caustic.uniforms.k.value = lum * sway; G.rm.caustic.uniforms.t.value = t;
    if (lum > 0) { env.fill.intensity = 0.35 + 0.15 * lum; env.bloom.strength = now.bloom * (1 - 0.5 * lum); }
    const away = G.reveal > 0.2; // 部屋が現れたら、町の影と小物を省く
    if (away !== G.far) { G.far = away; for (const o of G.casters) o.castShadow = !away; for (const o of G.small) o.visible = !away; }
    if (!G.reveal) return;
    const tan = Math.tan(cam.fov * Math.PI / 360), tall = cam.aspect < 1, far = Math.max(134, (R + 3) / (tan * Math.min(1, cam.aspect * 1.04)));
    const d0 = cam.position.length(), d = d0 + (far - d0) * e;
    // 見る点を、球の中心より少し下へ。球が画面の上寄りに来る
    const target = tmp.position.copy(C).add(fx || cam.position.clone().set(0, 0, 0)); target.y += 6;
    target.addScaledVector(up, -far * tan * 0.16).multiplyScalar(e);
    cam.position.copy(camDir).multiplyScalar(d).add(target); cam.lookAt(target);
    cam.near = Math.max(1, d - 90); cam.far = d + 220; cam.updateProjectionMatrix();
    env.haze.near = 14 + d * 1.2; env.haze.far = 62 + d * 2.2;
    env.dust.visible = G.reveal < 0.3;
    G.rm.live(t, e, tall);
  },
};
