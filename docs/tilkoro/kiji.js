// 生地: 塗り一色の材質に、色むら・粗さのむら・細かい凹凸・角のすれ・すきまの汚れを足す。UV は使わない。
//   import { kiji } from 'tilkoro/kiji.js';
//   kiji.wood('#5a3420', { roughness: .4 })   // flat('#5a3420', …) と1対1で置き替える
//   kiji.on(mat, 'cloth')                     // 床の絵などを持つ材質に重ねる
//   scene.js に値だけ渡す所(rail・trim): kiji.params('brass', '#8a6a34')
// 種類: wood brass stone marble bone plaster cloth velvet glaze glass paper
// 足せる値: scale(くり返し/1単位) tone(色むら) rough(粗さのむら) bump(凹凸) wear(角のすれ) dirt(汚れの色) up(木目を縦に)
// 角のすれは kiji.edge(geometry) を通した箱と円柱にだけ出る。まとめる前の、拡大していない形に通し、まとめる形すべてに通す。
// 窓の光: kiji.light(向き, 明るい所の倍率, 影の倍率) と、毎コマ kiji.follow(面の group)。呼ばなければ何もしない。
// 平らに塗りたい面(画家の面・紙の面)には使わない。
import * as THREE from 'three';

const SIZE = 256;
function noise(seed) {
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const fade = (t) => t * t * (3 - 2 * t);
  // 周期 (px, py) で端がつながる値ノイズ
  return (u, v, px, py = px) => {
    const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), a = fade(x - i), b = fade(y - j), at = (p, q) => hash(((p % px) + px) % px, ((q % py) + py) % py);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}
const clamp = (x) => x < 0 ? 0 : x > 1 ? 1 : x, line = (d, w) => clamp(1 - Math.abs(d) / w);

// 種類ごとの絵: (u, v) → [色むら 0..1(.5 が元の色), 高さ, 粗さ 0..1]
function patterns() {
  const n = noise(7), m = noise(31), k = noise(101);
  const fbm = (u, v, p, q = p) => n(u, v, p, q) * .55 + n(u, v, p * 2, q * 2) * .3 + n(u, v, p * 4, q * 4) * .15;
  return {
    wood: (u, v) => { const bend = fbm(u, v, 3) * .09, ring = Math.abs(Math.sin((v + bend) * Math.PI * 18 + m(u, v, 2, 9) * 5)), fine = n(u, v, 6, 96), pore = k(u, v, 40, 128) > .72 ? 1 : 0; return [.5 + (fbm(u, v, 3, 7) - .5) * .9 - Math.pow(1 - ring, 3) * .34 + (fine - .5) * .34 - pore * .2, fine * .5 + ring * .35 - pore * .5, .35 + fbm(u, v, 4) * .5 + pore * .2]; },
    brass: (u, v) => { const t = fbm(u, v, 4), spot = clamp((k(u, v, 11) * .65 + k(u, v, 37) * .35 - .68) * 6) * clamp((m(u, v, 3) - .5) * 5), sc = line(n(u, v, 3, 48) - .5, .012) + line(m(u, v, 48, 4) - .5, .008); return [.5 + (t - .5) * 1.1 - spot * .2 + sc * .14, t * .25 - sc * .2 - spot * .1, clamp(.5 - (t - .5) * 1.1 + spot * .3 - sc * .1)]; },
    stone: (u, v) => { const t = fbm(u, v, 5), g = k(u, v, 96), pit = m(u, v, 48) > .74 ? 1 : 0; return [.5 + (t - .5) * .9 + (g - .5) * .5 - pit * .25, t * .6 + g * .4 - pit, .4 + t * .4 + pit * .2]; },
    marble: (u, v) => { const w = fbm(u, v, 4), vein = Math.pow(line(Math.sin((u * 2 + v + w * 1.6) * Math.PI * 2), .35), 2), thin = line(fbm(u, v, 7) - .5, .025); return [.55 + (w - .5) * .7 - vein * .3 - thin * .28, w * .15 - thin * .2, .3 + vein * .4 + (m(u, v, 8) - .5) * .5]; },
    bone: (u, v) => { const t = fbm(u, v, 4), pore = k(u, v, 80, 48) > .73 ? 1 : 0, crack = line(n(u, v, 5, 24) - .5, .018) * (m(u, v, 3) > .45 ? 1 : 0); return [.52 + (t - .5) * 1.1 - pore * .2 - crack * .4, m(u, v, 8, 64) * .4 - pore * .4 - crack * .8, .4 + t * .4 + pore * .2]; },
    plaster: (u, v) => { const t = fbm(u, v, 3), trowel = fbm(u + t * .3, v, 6, 10), grain = k(u, v, 128), crack = line(n(u, v, 6) - .5, .01) * (m(u, v, 3) > .6 ? 1 : 0); return [.52 + (t - .5) * .8 + (trowel - .5) * .25 - crack * .35, trowel * .8 + grain * .35 - crack, .6 + (trowel - .5) * .5]; },
    cloth: (u, v) => { const a = Math.sin(u * Math.PI * 128), b = Math.sin(v * Math.PI * 128), weave = a * b > 0 ? Math.abs(a) : Math.abs(b) * .45, fade = fbm(u, v, 3), slub = n(u, v, 4, 64); return [.5 + (fade - .5) * .95 + (weave - .55) * .3 + (slub - .5) * .25, weave * .8, .75 + (fade - .5) * .4]; },
    velvet: (u, v) => { const nap = fbm(u + m(u, v, 3) * .2, v, 6), g = k(u, v, 128); return [.5 + (nap - .5) * 1.2 + (g - .5) * .35, g * .6, .7 + (nap - .5) * .8]; },
    glaze: (u, v) => { // 貫入(細かいひび)と、わずかなゆず肌
      const N = 9; let d1 = 9, d2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = Math.floor(u * N) + i, cy = Math.floor(v * N) + j, a = (cx + N) % N, b = (cy + N) % N, d = Math.hypot(u * N - cx - n(a / N, b / N, N), v * N - cy - m(a / N, b / N, N)); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const craze = line(d2 - d1, .06), peel = fbm(u, v, 12); return [.53 + (fbm(u, v, 3) - .5) * .5 - craze * .18, peel * .3 - craze * .15, .3 + (m(u, v, 5) - .5) * .5 + craze * .3];
    },
    glass: (u, v) => { const smear = fbm(u + v * .5, v, 3, 9), dust = k(u, v, 96) > .82 ? 1 : 0; return [.5 + dust * .15, smear * .1, clamp(.3 + (smear - .5) * 1.4 + dust * .4)]; },
    paper: (u, v) => { const fib = n(u, v, 24, 96) * .5 + m(u, v, 96, 24) * .5, age = fbm(u, v, 3), fox = k(u, v, 24) > .84 ? 1 : 0; return [.52 + (age - .5) * .7 + (fib - .5) * .3 - fox * .22, fib * .6, .7 + (age - .5) * .3]; },
  };
}
// 材質の既定値と、重ね方の既定値 [scale, tone, rough, bump, wear, dirt]
const KIND = {
  wood: [{ roughness: .42, clearcoat: .45, clearcoatRoughness: .16 }, .34, .8, .5, 1.1, .7, '#2a1408'],
  brass: [{ roughness: .38, metalness: .9 }, .45, .7, .7, .5, .9, '#4a4022'],
  stone: [{ roughness: .75 }, .3, .75, .4, 1.6, .6, '#3c3020'],
  marble: [{ roughness: .24, clearcoat: .6, clearcoatRoughness: .08 }, .22, .8, .5, .4, .4, '#4a3a28'],
  bone: [{ roughness: .52 }, .55, .75, .5, 1.2, .6, '#7a5020'],
  plaster: [{ roughness: .86 }, .22, .7, .35, 1.8, .4, '#6a5030'],
  cloth: [{ roughness: .92, sheen: .5, sheenRoughness: .5 }, .5, .75, .3, 1.6, .5, '#101a10'],
  velvet: [{ roughness: .95, sheen: 1, sheenRoughness: .35 }, .5, .8, .4, 1.2, .3, '#0c140c'],
  glaze: [{ roughness: .16, clearcoat: 1, clearcoatRoughness: .05 }, .45, .5, .35, .7, .2, '#6a5a34'],
  glass: [{ roughness: .08 }, .25, .2, .6, .2, 0, '#404840'],
  paper: [{ roughness: .85 }, .6, .7, .3, .9, .4, '#7a5424'],
};

const textures = {};
let draws;
function texture(kind) {
  if (textures[kind]) return textures[kind];
  const f = (draws ||= patterns())[kind], h = new Float32Array(SIZE * SIZE), data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const [tone, height, rough] = f(x / SIZE, y / SIZE), i = y * SIZE + x; h[i] = height; data[i * 4] = clamp(tone) * 255; data[i * 4 + 3] = clamp(rough) * 255; }
  // G・B には高さそのものでなく傾きを入れる(1 回の読み取りで凹凸が出る)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const at = (p, q) => h[((q + SIZE) % SIZE) * SIZE + (p + SIZE) % SIZE], i = (y * SIZE + x) * 4; data[i + 1] = clamp(.5 + (at(x + 1, y) - at(x - 1, y)) * .9) * 255; data[i + 2] = clamp(.5 + (at(x, y + 1) - at(x, y - 1)) * .9) * 255; }
  const t = new THREE.DataTexture(data, SIZE, SIZE);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return textures[kind] = t;
}

// 全部の生地が共有する値
const shared = {
  kInv: { value: new THREE.Matrix4() }, kSun: { value: new THREE.Vector3(0, 1, 0) },
  kWin: { value: new THREE.Vector2(1, 1) }, kFoot: { value: new THREE.Vector2(-1e3, 1) },
};

const VERT = `
#include <project_vertex>
{
  vec4 kp = vec4(transformed, 1.);
  vec3 kn = objectNormal;
  #ifdef USE_INSTANCING
    kp = instanceMatrix * kp; kn = mat3(instanceMatrix) * kn;
  #endif
  vKP = kp.xyz; vKN = kn; vKW = (kInv * (modelMatrix * kp)).xyz; vKE = kEdge;
  vKX = normalMatrix[0]; vKY = normalMatrix[1]; vKZ = normalMatrix[2];
}`;
const VARY = 'varying vec3 vKP; varying vec3 vKN; varying vec3 vKW; varying vec4 vKE; varying vec3 vKX; varying vec3 vKY; varying vec3 vKZ;';
const HEAD = `${VARY}
uniform sampler2D kTex; uniform vec4 kA; uniform float kWear; uniform float kUp; uniform vec3 kDirt; uniform vec3 kSun; uniform vec2 kWin; uniform vec2 kFoot;`;
const COLOR = `
#include <color_fragment>
vec3 kW = pow(abs(normalize(vKN)), vec3(6.)); kW /= kW.x + kW.y + kW.z;
vec3 kq = vKP * kA.x;
vec2 kux = mix(kq.zy, kq.yz, kUp), kuz = mix(kq.xy, kq.yx, kUp), kuy = kq.xz;
vec4 kx = texture2D(kTex, kux), ky = texture2D(kTex, kuy), kz = texture2D(kTex, kuz);
vec4 kt = kx * kW.x + ky * kW.y + kz * kW.z;
float kBig = texture2D(kTex, (vKP.xz + vKP.y * vec2(.7, -.6)) * kA.x * .21).r - .5;
float kTone = ((kt.r - .5) + kBig * .8) * kA.y;
diffuseColor.rgb = kTone < 0. ? mix(diffuseColor.rgb, kDirt, min(1., -kTone * 1.5)) : diffuseColor.rgb * (1. + kTone * 1.3);
float kRub = 0.;
if (vKE.z > 0.) { // 面の縁からの距離
  float d = min(vKE.x, vKE.z - vKE.x), small = vKE.z;
  if (vKE.w > 0.) { d = min(d, min(vKE.y, vKE.w - vKE.y)); small = min(small, vKE.w); }
  float thin = smoothstep(.1, .3, small);
  kRub = (1. - smoothstep(.015, .075, d + (kt.r - .5) * .06)) * kWear * thin;
  float grime = (1. - smoothstep(.06, .24, d + (kt.r - .5) * .12)) * smoothstep(.03, .07, d) * kWear * thin;
  diffuseColor.rgb = mix(diffuseColor.rgb, kDirt, grime * .55);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.8 + .06, kRub * .7);
}
diffuseColor.rgb *= mix(1., mix(.3, 1., smoothstep(kFoot.x, kFoot.x + 4.5, vKW.y + kBig)), kFoot.y);`;
const ROUGH = `
#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + (kt.a - .5) * kA.z - kRub * .2, .05, 1.);`;
const NORMAL = `
#include <normal_fragment_maps>
{
  vec2 gx = mix(kx.gb, kx.bg, kUp) - .5, gy = ky.gb - .5, gz = mix(kz.gb, kz.bg, kUp) - .5;
  vec3 dn = kW.x * vec3(0., gx.y, gx.x) + kW.y * vec3(gy.x, 0., gy.y) + kW.z * vec3(gz.x, gz.y, 0.);
  normal = normalize(normal - faceDirection * kA.w * (vKX * dn.x + vKY * dn.y + vKZ * dn.z));
}`;
const LIGHT = `
#include <lights_fragment_end>
{ // 高い窓: 日の向きに沿って落とした所が、窓の形に明るい
  vec2 q = vKW.xz - kSun.xz / max(kSun.y, .2) * vKW.y;
  vec2 s = vec2(q.x * .82 + q.y * .57, -q.x * .57 + q.y * .82);
  float a = fract(s.x / 8.5), pane = smoothstep(.08, .14, a) * (1. - smoothstep(.58, .66, a));
  float bar = smoothstep(.012, .03, abs(a - .35)) * smoothstep(.07, .16, abs(fract(s.y / 3.2) - .5) * 1.6 + .02);
  float g = mix(kWin.y, kWin.x, pane * mix(.45, 1., bar));
  reflectedLight.directDiffuse *= g; reflectedLight.directSpecular *= g;
  // 空からの光も少し窓に従わせると、窓の形がはっきり出る
  reflectedLight.indirectDiffuse *= mix(1., g, .35);
  // 影は青みに
  vec3 cool = mix(vec3(1.), vec3(.82, .95, 1.3), clamp(kWin.x - kWin.y, 0., 1.) * (1. - pane * mix(.45, 1., bar)));
  reflectedLight.directDiffuse *= cool; reflectedLight.indirectDiffuse *= cool;
  #ifdef USE_CLEARCOAT
    clearcoatSpecularDirect *= g;
  #endif
}`;

function patch(material, kind, o) {
  const [, scale, tone, rough, bump, wear, dirt] = KIND[kind];
  const own = {
    kTex: { value: texture(kind) }, kA: { value: new THREE.Vector4(o.scale ?? scale, o.tone ?? tone, o.rough ?? rough, o.bump ?? bump) },
    kWear: { value: o.wear ?? wear }, kUp: { value: o.up ? 1 : 0 }, kDirt: { value: new THREE.Color(o.dirt ?? dirt) },
  };
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 kEdge; uniform mat4 kInv;\n${VARY}`).replace('#include <project_vertex>', VERT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <color_fragment>', COLOR).replace('#include <roughnessmap_fragment>', ROUGH).replace('#include <normal_fragment_maps>', NORMAL).replace('#include <lights_fragment_end>', LIGHT);
  };
  material.customProgramCacheKey = () => 'kiji';
  return material;
}

const split = (o) => { const look = { ...o }, own = {}; for (const k of ['scale', 'tone', 'rough', 'bump', 'wear', 'dirt', 'up']) if (k in look) { own[k] = look[k]; delete look[k]; } return [look, own]; };
const make = (kind) => (color, o = {}) => { const [look, own] = split(o); return patch(new THREE.MeshPhysicalMaterial({ color, ...KIND[kind][0], ...look }), kind, own); };

export const kiji = Object.fromEntries(Object.keys(KIND).map((k) => [k, make(k)]));
kiji.on = (material, kind, o = {}) => patch(material, kind, o);
kiji.params = (kind, color, o = {}) => { const [look, own] = split(o), p = {}; patch(p, kind, own); return { color, ...KIND[kind][0], ...look, onBeforeCompile: p.onBeforeCompile, customProgramCacheKey: p.customProgramCacheKey }; };

// 箱と円柱の各点に「面の中の位置と面の大きさ」を持たせる。ほかの形は 0(すれ無し)
kiji.edge = (g) => {
  const count = g.attributes.position.count, e = new Float32Array(count * 4), p = g.parameters;
  if (g.type === 'BoxGeometry' && g.index) {
    const uv = g.attributes.uv, nr = g.attributes.normal;
    for (let i = 0; i < count; i++) {
      const [w, h] = Math.abs(nr.getX(i)) > .5 ? [p.depth, p.height] : Math.abs(nr.getY(i)) > .5 ? [p.width, p.depth] : [p.width, p.height];
      e.set([uv.getX(i) * w, uv.getY(i) * h, w, h], i * 4);
    }
  } else if (g.type === 'CylinderGeometry' && !p.openEnded && p.height > .2 && Math.max(p.radiusTop, p.radiusBottom) > .12) {
    const nr = g.attributes.normal, pos = g.attributes.position;
    for (let i = 0; i < count; i++) if (Math.abs(nr.getY(i)) < .9) e.set([pos.getY(i) + p.height / 2, 0, p.height, 0], i * 4);
  }
  g.setAttribute('kEdge', new THREE.BufferAttribute(e, 4));
  return g;
};

kiji.light = (sun, lit = 1, shade = 1) => { shared.kSun.value.set(...sun).normalize(); shared.kWin.value.set(lit, shade); };
// 下ほど暗く(y より上 4.5 単位で抜ける)
kiji.foot = (y, k = 1) => shared.kFoot.value.set(y, k);
kiji.follow = (group) => { group.updateWorldMatrix(true, false); shared.kInv.value.copy(group.matrixWorld).invert(); };
