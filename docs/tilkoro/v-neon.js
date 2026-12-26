// 雨の未来都市。濡れた床に伸びるネオン、数千の窓、雨、錦鯉のホログラム、雨上がりの屋上庭園。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const VIEW = 2, GROUND = -16, NP = 12; // VIEW は玉の映り込みに入れない層、NP は床に映す看板の数
const vec4s = () => Array.from({ length: NP }, () => new THREE.Vector4(0, -99, 0, 1));
const U = {
  uT: { value: 0 }, uRain: { value: 1 }, uDawn: { value: 0 }, uHaze: { value: new THREE.Color() },
  uCam: { value: new THREE.Vector3(30, 40, 30) }, uBall: { value: new THREE.Vector3() }, uP: { value: vec4s() }, uC: { value: vec4s() },
};
const C = { pink: [1, 0.14, 0.4], red: [1, 0.1, 0.06], orange: [1, 0.34, 0.06], amber: [1, 0.6, 0.14], cyan: [0.12, 0.8, 1], teal: [0.08, 1, 0.66], blue: [0.2, 0.38, 1], white: [1, 0.88, 0.72], violet: [0.6, 0.25, 1] };
const PICK = ['pink', 'orange', 'cyan', 'amber', 'red', 'teal', 'white', 'violet', 'orange', 'pink'].map((k) => C[k]);

// ---- 共通の GLSL ----
const LIB = /* glsl */`
uniform float uT, uRain, uDawn; uniform vec3 uCam, uBall, uHaze;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return n2(p) * .5 + n2(p * 2.1 + 3.1) * .3 + n2(p * 4.3 + 7.7) * .2; }
float ln(float x, float w){ float f = abs(fract(x + .5) - .5); return smoothstep(w + .02, w, f); }
`;
const FOGV = /* glsl */`varying float vFg; void fogAt(vec4 mv){ vFg = smoothstep(5., 26., max(-dot(viewMatrix[1].xyz, mv.xyz - viewMatrix[3].xyz), (-mv.z + viewMatrix[3].z - 12.) * .6)); }`;
const WET = /* glsl */`
uniform vec4 uP[${NP}], uC[${NP}];
vec2 rip(vec2 p){ vec2 s = vec2(0.);
  for (int i = 0; i < 3; i++) { float k = float(i); vec2 q = p * (1.3 + k * .6) + k * vec2(7.3, 3.9), c = floor(q); float h = h1(c + k * 3.1), t = fract(uT * (.7 + h * .6) + h * 7.); vec2 d = fract(q) - .5 - (vec2(h1(c + 1.7), h1(c + 9.2)) - .5) * .4; float r = length(d), R = t * .48; s += d / (r + .01) * (1. - t) * smoothstep(.1, 0., abs(r - R)) * sin((r - R) * 45.); }
  return s * uRain; }
// 場所ごとの主役の色(a)と添える色(b)
void zoneCol(vec2 p, out vec3 a, out vec3 b){ vec3 A = vec3(0.), B = vec3(0.); float S = 0., w; vec2 d;
#define ZN(x, z, ca, cb) d = p - vec2(x, z); w = 1. / (dot(d, d) + 6.); w = w * w * w; S += w; A += ca * w; B += cb * w;
  ZN(5., 3., vec3(1., .03, .32), vec3(.0, .62, 1.))
  ZN(17., 9., vec3(.36, .08, 1.), vec3(1., .05, .5))
  ZN(19., 22., vec3(1., .46, .02), vec3(1., .05, .03))
  ZN(8., 36., vec3(1., .04, .36), vec3(.1, .22, 1.))
  ZN(20., 41., vec3(1., .04, .42), vec3(.4, .1, 1.))
  ZN(33., 40., vec3(1., .3, .01), vec3(1., .03, .06))
  ZN(46., 36., vec3(.0, .4, 1.), vec3(1., .5, .04))
  ZN(51., 50., vec3(.45, .08, 1.), vec3(.0, .7, 1.))
  a = A / S; b = B / S; }
vec3 neonIn(vec3 P, vec3 R, float soft){ vec3 c = vec3(0.); float rr = dot(R.xz, R.xz) + 1e-4;
  for (int i = 0; i < ${NP}; i++) { vec3 d = uP[i].xyz - P; float t = dot(d.xz, R.xz) / rr; if (t <= 0.) continue; vec2 m = d.xz - R.xz * t; float y = d.y - R.y * t, w = uP[i].w + t * soft * .1, h = uC[i].w + t * soft; c += uC[i].rgb * exp(-dot(m, m) / (w * w)) * exp(-y * y / (h * h)) * min(1., 8. / (t + 2.)); }
  return c; }
`;
// 窓の並ぶ壁。P は装置の座標、id は建物ごとの乱数。
const FACADE = /* glsl */`
void facade(vec3 P, vec3 N, float id, inout vec3 dif, inout vec3 glow){
  bool sx = abs(N.x) > abs(N.z); float u = sx ? P.z : P.x, k0 = sx ? 3.7 : 9.1, kind = h1(vec2(id * 3., 6.6)), tone = h1(vec2(id * 7., 1.9));
  float ws = mix(.46, .95, h1(vec2(id, 2.3))), hs = mix(.62, .98, h1(vec2(id, 5.1)));
  vec2 g = vec2(u / ws, P.y / hs), c = floor(g), f = fract(g);
  vec4 b = kind < .34 ? vec4(.03, .97, .36, .8) : kind < .7 ? vec4(.18, .82, .22, .84) : vec4(.3, .7, .08, .95);
  float w = smoothstep(b.x, b.x + .06, f.x) * smoothstep(b.y, b.y - .06, f.x) * smoothstep(b.z, b.z + .05, f.y) * smoothstep(b.w, b.w - .05, f.y), k = h1(c * 1.7 + id * 7.);
  float lit = mix(.07, .32, h1(vec2(id, 8.8))), on = max(step(1. - lit, h1(c + k0 + id * 31.)), step(1. - lit * .45, h1(vec2(floor(g.x / 4.), c.y) + id * 13. + k0)));
  vec3 warm = tone < .45 ? vec3(1., .5, .18) : tone < .75 ? vec3(1., .74, .42) : vec3(.36, .74, 1.), col = k < .82 ? warm : k < .95 ? vec3(.4, .85, .95) : vec3(1., .25, .4);
  float blind = mix(1., .3, step(.55, h1(c + 2.2)) * step(f.y, mix(.4, .7, k)));
  dif *= (.5 + .9 * fb(vec2(u * .8, P.y * .1) + id * 7.)) * (.8 + .5 * smoothstep(.12, .02, f.y)) * (1. - .6 * w) * (1. - .35 * smoothstep(.06, .02, abs(fract(g.x / 4.) - .5) * ws * 4.));
  glow += col * w * on * (.25 + .75 * h1(c + 4.4)) * blind * mix(.55, .12, uDawn);
  glow += (sx ? mix(vec3(1., .46, .2), vec3(1., .78, .5), k) * (.12 + 1.1 * step(.62, h1(c + 6.1))) : vec3(.3, .36, .62) * (.1 + .2 * k)) * w * (1. - on) * uDawn;
  dif *= mix(vec3(1.), sx ? vec3(1.3, .98, .80) : vec3(.50, .60, 1.), uDawn);
  glow += vec3(.5, .15, .05) * smoothstep(0., -15., P.y) * .22 * (1. - uDawn);
}
`;
// 装置の座標と uv をフラグメントへ渡す。
function pass(s, lib) {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD, vDN, vSz; varying float vId; varying vec2 vT;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 dq = vec4(position, 1.); vec3 dn = normal; vSz = vec3(1.); vId = .37; vT = uv;
      #ifdef USE_INSTANCING
      dq = instanceMatrix * dq; dn = normalize(mat3(instanceMatrix) * normal); vSz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vId = fract(dot(instanceMatrix[3].xz, vec2(.137, .231)));
      #endif
      vD = dq.xyz; vDN = dn;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vD, vDN, vSz; varying float vId; varying vec2 vT;\n${LIB}${lib}`);
}
function hook(m, key, f) { m.customProgramCacheKey = () => `neon-${key}`; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); f(s); }; return m; }

// 雨に濡れた面。art は模様（diffuseColor と glow を書き換える）。
function wet(key, o, art, pools = 1, shine = 1, streak = .6) {
  return hook(phys({ vertexColors: true, roughness: 0.5, ...o }), key, (s) => {
    pass(s, WET);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 dN = normalize(vDN), glow = vec3(0.); float upN = smoothstep(.35, .8, dN.y), pool = smoothstep(.45, .6, fb(vD.xz * .45 + 2.7)) * upN * ${pools.toFixed(2)}; vec2 rp = rip(vD.xz) * upN;
      ${art}
      diffuseColor.rgb *= mix(1., .62, pool * (1. - uDawn * .5));
      vec3 zA, zB; zoneCol(vD.xz, zA, zB); diffuseColor.rgb *= mix(vec3(1.), .62 + zA * .75, .4 * (1. - uDawn));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .06, pool * .9);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(rp.x, 0., rp.y, 0.)).xyz * .3);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V = normalize(uCam - vD), W = normalize(dN + vec3(n2(vD.xz * 7.) - .5, 0., n2(vD.zx * 7. + 5.) - .5) * .16 * (1. - pool * .85) + vec3(rp.x, 0., rp.y) * (.08 + .2 * pool)), R = reflect(-V, W);
        float F = .3 + .7 * pow(1. - max(dot(V, W), 0.), 2.);
        glow += neonIn(vD, R, mix(.8, .3, pool)) * F * upN * mix(.42, 1.15, pool) * (1. - .85 * uDawn) * ${shine.toFixed(2)};
        glow += mix(vec3(.02, .09, .12), mix(vec3(.16, .36, .92), vec3(1., .42, .40), smoothstep(.36, .64, fb(vD.xz * .24 + uT * .015))), uDawn) * F * pool * mix(.6, .55, uDawn) * (.6 + .4 * fb(vD.xz * .3 + uT * .05));
        { // 雨上がり。水たまりは朝焼けの空と雲を映し、日の道がきらめく
          vec2 m = vec2(vD.x - vD.z, vD.x + vD.z) + rp * 1.4;
          float cl = smoothstep(.48, .72, fb(m * vec2(.55, .9) + vec2(uT * .05, 3.))), hz = smoothstep(.3, .7, fb(m * .17 + 8.));
          vec3 sk = mix(mix(vec3(.08, .34, .85), vec3(.9, .28, .5), hz), vec3(1.35, .82, .38), cl);
          glow += sk * pool * .55 * uDawn;
          float path = exp(-pow((m.x + 23. + sin(m.y * .3) * .8) / 1.7, 2.)), tw = step(.93, h1(floor(vec2(m.x * 6., m.y * 11.)))) * (.5 + .5 * sin(uT * 5. + h1(floor(m * 9.)) * 30.));
          glow += vec3(1.6, 1.05, .45) * path * (tw * (.35 + pool) + .05 + pool * .18) * upN * smoothstep(.6, 1., uDawn); }
        { float s1 = vD.x - vD.z + rp.x * 1.1, t1 = vD.x + vD.z, near = smoothstep(42., 45., uBall.x) * smoothstep(27., 31., uBall.z) * smoothstep(48., 42., uBall.z);
          float kx = s1 - (uBall.x - uBall.z) - 5.2, ky = t1 - (uBall.x + uBall.z) + 3.;
          float blob = exp(-kx * kx / 3.2) * exp(-ky * ky / 60.) * near * (.55 + .9 * n2(vec2(s1 * 3., t1 * 3.6 - uT)));
          glow += mix(vec3(1.5, .62, .06), vec3(1.3, .08, .02), smoothstep(.45, .65, n2(vec2(s1 * 1.6, t1 * .5 - uT * .2)))) * blob * upN * (.75 + pool * .5) * (1. - uDawn); }
        glow += length(rp) * .09 * vec3(.6, .85, 1.);
        // 鏡の床に立つ看板の灯。画面の縦に長く伸び、雨で揺れる
        float s1 = vD.x - vD.z + rp.x * 1.1 + (n2(vec2((vD.x + vD.z) * 3.3, vD.x - vD.z)) - .5) * .22, t1 = vD.x + vD.z;
        float col = n2(vec2(s1 * 1.55, t1 * .16)), cut = .5 + n2(vec2(s1 * 4., t1 * 4.6 - uT * .7));
        float body = smoothstep(.56, .86, col), core = smoothstep(.74, .95, col);
        vec3 hue = mix(zA, zB, smoothstep(.44, .56, n2(vec2(s1 * .75 + 9., t1 * .07))));
        glow += (hue * body * .62 + (hue + .35) * core * .42) * cut * upN * mix(.55, 1.15, pool) * (1. - uDawn) * ${streak.toFixed(2)};
        glow += zA * pool * .07 * (1. - uDawn); }
      totalEmissiveRadiance += glow;`);
  });
}
// 窓のある壁や、細い光の帯を持つ切り口。
function facadeSide(key, color, id) {
  return hook(phys({ color, roughness: 0.45, side: THREE.DoubleSide }), key, (s) => {
    pass(s, FACADE);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 glow = vec3(0.); facade(vD, normalize(vDN), ${id.toFixed(3)}, diffuseColor.rgb, glow);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;');
  });
}
function strip(key, color, glow, art) {
  return hook(phys({ color, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide }), key, (s) => {
    pass(s, '');
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec3 G = vec3(${glow.map((v) => v.toFixed(3)).join(',')}); float a = 0.; ${art} totalEmissiveRadiance += G * a; }`);
  });
}

// ---- 小物を1つの網にまとめる袋。色と光の強さは頂点が持つ ----
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 12), tube: new THREE.CylinderGeometry(1, 1, 1, 6), cone: new THREE.ConeGeometry(1, 1, 12), ball: new THREE.SphereGeometry(1, 12, 7),
  dome: new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), torus: new THREE.TorusGeometry(1, 0.06, 5, 30), umbrella: new THREE.ConeGeometry(1, 0.42, 8, 1, true),
};
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
class Bag {
  constructor() { this.list = []; }
  put(geo, color, matrix, glow = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, c = lin(color), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1));
    if (matrix) g.applyMatrix4(matrix); this.list.push(g); return this;
  }
  at(geo, color, p, s = [1, 1, 1], glow = 0, r = [0, 0, 0]) { return this.put(geo, color, M4.compose(P3.set(...p), Q.setFromEuler(E.set(...r)), S3.set(...s)), glow); }
  rod(a, b, r, color, glow = 0) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); return this.put(G.tube, color, M4.compose(A.add(B).multiplyScalar(0.5), Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), S3.set(r, l, r)), glow); }
  // 大きい束は区画に分け、画面の外を描かない
  mesh(o = {}) {
    const mat = bagMaterial(o), make = (l) => shade(new THREE.Mesh(mergeGeometries(l), mat)), list = this.list; this.list = [];
    if (list.reduce((s, g) => s + g.attributes.position.count, 0) < 9000) return make(list);
    const cells = new Map(); for (const g of list) { g.computeBoundingBox(); const b = g.boundingBox, k = `${Math.floor((b.min.x + b.max.x) / 28)},${Math.floor((b.min.z + b.max.z) / 28)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); }
    return new THREE.Group().add(...[...cells.values()].map(make));
  }
}
const bagMaterial = (o) => hook(phys({ vertexColors: true, roughness: 0.42, clearcoat: 0.3, ...o }), `bag${o.side || ''}`, (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = aGlow;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGw; uniform float uDawn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor * vGw * (1. - .55 * uDawn);');
});

// ---- 加算の光。1回で描く四角の群れ ----
function quads(attrs, n, mat) {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  for (const [k, [a, size]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), size));
  g.instanceCount = n; mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}
const fx = (m, order = 3) => { m.userData.fx = true; m.layers.set(VIEW); m.renderOrder = order; m.castShadow = m.receiveShadow = false; return m; };
const glsl = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...o.uniforms }, vertexShader: LIB + FOGV + v, fragmentShader: `${LIB}varying float vFg;\n${f}`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o, ...{ uniforms: { ...U, ...o.uniforms } } });
class Halo {
  constructor() { this.p = []; this.c = []; }
  add(x, y, z, size, c, blink = 0) { this.p.push(x, y, z, size); this.c.push(...c, blink); }
  mesh() {
    return fx(quads({ aP: [this.p, 4], aC: [this.c, 4] }, this.p.length / 4, glsl(
      'attribute vec4 aP, aC; varying vec2 vU; varying vec3 vC; void main(){ vU = uv - .5; float b = aC.w > 0. ? .15 + .85 * smoothstep(.2, 1., sin(uT * aC.w + aP.x)) : 1.; vC = aC.rgb * b * (1. - .75 * uDawn); vec4 mv = modelViewMatrix * vec4(aP.xyz, 1.); fogAt(mv); mv.xy += position.xy * aP.w; mv.z += .25; gl_Position = projectionMatrix * mv; }',
      'varying vec2 vU; varying vec3 vC; void main(){ float r = length(vU) * 2., a = pow(max(0., 1. - r), 2.6); gl_FragColor = vec4(vC * a * (1. - vFg), 1.); }')), 4);
  }
}
class Puffs {
  constructor() { this.a = []; this.b = []; }
  add(x, y, z, size, rise, seed, c = [0.5, 0.6, 0.65], k = 0.2) { this.a.push(x, y, z, size); this.b.push(rise, seed, ...c, k); }
  mesh() {
    const n = this.a.length / 4, b1 = [], b2 = []; for (let i = 0; i < n; i++) { b1.push(this.b[i * 6], this.b[i * 6 + 1], this.b[i * 6 + 5]); b2.push(this.b[i * 6 + 2], this.b[i * 6 + 3], this.b[i * 6 + 4]); }
    return fx(quads({ aP: [this.a, 4], aB: [b1, 3], aC: [b2, 3] }, n, glsl(
      'attribute vec4 aP; attribute vec3 aB, aC; varying vec2 vU; varying vec4 vC; void main(){ float f = fract(uT * .22 + aB.y), a = aB.y * 40. + uT * .3; vU = uv; vec3 p = aP.xyz + vec3(sin(f * 5. + aB.y * 20.) * .35, f * aB.x, cos(f * 4. + aB.y * 31.) * .3); vC = vec4(aC, aB.z * smoothstep(0., .15, f) * (1. - f)); vec4 mv = modelViewMatrix * vec4(p, 1.); fogAt(mv); vec2 q = position.xy * aP.w * (.5 + f); mv.xy += mat2(cos(a), -sin(a), sin(a), cos(a)) * q; gl_Position = projectionMatrix * mv; }',
      'varying vec2 vU; varying vec4 vC; void main(){ float r = length(vU - .5) * 2., n = fb(vU * 3.5 + vC.a * 9.); gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(1., .1, r) * (.35 + n) * (1. - vFg)); }', { blending: THREE.NormalBlending })), 5);
  }
}

// ---- 看板。赤＝管、緑＝にじみ、青＝枠 ----
const TALL = ['電氣珈琲', '湯けむり', '麺夜更け', '月待酒場', '金魚', '喫茶雨音', '古本', '占い水鏡'], WIDE = ['湯けむり堂', 'かたむき堂書店', '無人空車', '傘貸します', '星屑写真館', '屋上庭園へ', '空席あり', '天気管制局'];
let theAtlas;
const atlas = () => canvasTex(1024, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const face = (px) => `900 ${px}px "Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif`;
  const cell = (x, y, w, h, text, i) => {
    const tall = h > w, ch = [...text], px = tall ? Math.min(w * 0.74, (h - 60) / ch.length * 0.94) : Math.min(h * 0.68, (w - 50) / ch.length);
    const ink = (dx) => { g.font = face(px); ch.forEach((t, n) => { const o = (n - (ch.length - 1) / 2); g.fillText(t, x + w / 2 + dx + (tall ? 0 : o * px * 1.02), y + h / 2 + (tall ? o * px * 1.08 : px * 0.04)); }); };
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.strokeStyle = 'rgb(0,0,255)'; g.lineWidth = 5; g.beginPath(); g.roundRect(x + 9, y + 9, w - 18, h - 18, i % 3 ? 12 : 40); g.stroke();
    if (i % 2) { g.lineWidth = 2; g.beginPath(); g.roundRect(x + 18, y + 18, w - 36, h - 36, 8); g.stroke(); }
    g.shadowColor = 'rgb(0,255,0)'; g.shadowOffsetX = 3000; g.fillStyle = '#0f0'; for (const b of [34, 14]) { g.shadowBlur = b; ink(-3000); } g.shadowColor = 'transparent'; g.shadowOffsetX = g.shadowBlur = 0;
    g.fillStyle = 'rgb(255,0,0)'; ink(0); g.restore();
  };
  TALL.forEach((t, i) => cell(i * 128, 0, 128, 512, t, i)); WIDE.forEach((t, i) => cell((i % 2) * 512, 512 + Math.floor(i / 2) * 128, 512, 128, t, i));
}, false);
const uvOf = (tall, i) => (tall ? [i * 0.125, 0.5, 0.125, 0.5] : [(i % 2) * 0.5, 0.5 - (Math.floor(i / 2) + 1) * 0.125, 0.5, 0.125]);
function signMesh(list) {
  const a = { aP: [[], 4], aS: [[], 4], aUv: [[], 4], aA: [[], 3], aB: [[], 3], aK: [[], 2] };
  for (const s of list) { a.aP[0].push(s.x, s.y, s.z, s.yaw); a.aS[0].push(s.w, s.h, s.type || 0, s.r); a.aUv[0].push(...s.uv); a.aA[0].push(...s.a); a.aB[0].push(...s.b); a.aK[0].push(s.p, 0); }
  const m = quads(a, list.length, glsl(
    `attribute vec4 aP, aS, aUv; attribute vec3 aA, aB; attribute vec2 aK; varying vec2 vU, vL; varying vec3 vA, vB, vW; varying vec4 vS; varying float vK;
     void main(){ vU = aUv.xy + uv * aUv.zw; vL = uv; vA = aA; vB = aB; vS = aS; vK = aK.x; vec3 p = vec3(position.x * aS.x * cos(aP.w), position.y * aS.y, -position.x * aS.x * sin(aP.w)) + aP.xyz; vW = p; vec4 mv = modelViewMatrix * vec4(p, 1.); fogAt(mv); gl_Position = projectionMatrix * mv; }`,
    `uniform sampler2D uMap; varying vec2 vU, vL; varying vec3 vA, vB, vW; varying vec4 vS; varying float vK;
     void main(){ vec3 t = texture2D(uMap, vU).rgb, c; float n = h1(vec2(vS.w * 91., floor(uT * 12.))), fl = vS.w > .88 ? mix(.2, 1., step(.35, n)) : .94 + .06 * n;
       if (vS.z > .5) { vec2 q = vL * vec2(vS.x / vS.y, 1.); float w = 0.; for (int i = 0; i < 4; i++) { float k = float(i); w += smoothstep(.045, 0., abs(q.y - .3 - k * .09 - sin(q.x * (2.2 + k * .5) + uT * (.6 + k * .2) + vS.w * 9.) * .1)); }
         float sun = smoothstep(.3, .28, length(q - vec2(vS.x / vS.y * .5, .58))) * step(.12, fract(q.y * 9. - uT * .15)); c = mix(vB * .10, vA * .22, vL.y) + vA * sun * .95 + vB * w * .8; c *= .8 + .2 * sin(vL.y * vS.y * 60.); c *= smoothstep(0., .03, min(min(vL.x, 1. - vL.x), min(vL.y, 1. - vL.y)) * 2.); }
       else c = vec3(.006, .012, .018) + vA * .035 + vB * t.b * .95 + vA * t.g * .85 + mix(vA, vec3(1.), .5) * t.r * 1.9;
       c *= fl * vK * mix(1., .4, uDawn); c += vec3(.16, .11, .09) * uDawn * .6; gl_FragColor = vec4(mix(c, uHaze, vFg), 1.); }`,
    { uniforms: { uMap: { value: (theAtlas ??= atlas()) } }, transparent: false, depthWrite: true, blending: THREE.NoBlending, side: THREE.DoubleSide }));
  m.userData.fx = true; return m;
}

// ---- 道の点。建物の高さの上限を決める ----
const line = (pts, step = 1.2) => pts.slice(1).flatMap((b, i) => { const a = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / step); return Array.from({ length: n + 1 }, (_, k) => a.map((v, j) => v + (b[j] - v) * k / n)); });
const area = (x0, x1, z0, z1, y) => { const o = []; for (let x = x0; x <= x1; x += 1.5) for (let z = z0; z <= z1; z += 1.5) o.push([x, y, z]); return o; };
const PATH = [
  ...area(0, 11, 0, 6, 21), ...line([[10.9, 20.8, 3], [15.5, 20.3, 3.2], [18.1, 19.8, 6.9], [17.5, 19.3, 12.1]]), ...area(15, 20, 12, 16, 19.27), ...line([[21.1, 19.3, 13], [21.1, 21.3, 30]]), ...area(15, 20, 27, 31, 21.3),
  ...line([[15.1, 21.2, 29], [9.5, 20.5, 29], [4.5, 19.5, 31.9], [3.75, 19, 34.75], [6.6, 18, 39.7], [9.5, 17.5, 40.5], [21.1, 15.4, 40.5], [26.1, 14.2, 40.5]]), ...area(26, 40, 38, 43, 13), ...area(40, 43, 39, 42, 13), ...area(38, 54, 31, 39, 18.4),
  ...line([[52, 18.4, 37], [52, 17.6, 39.4], [50.7, 13.6, 44.6], [49.3, 8.9, 49.8], [50.3, 5.2, 55], [51, 3, 60.2], [50.5, 2.6, 65.2]]), ...area(44, 57, 65, 78, 2.6),
];
const LANES = [ // 空の車の道 [始点, 終点, 台数, 秒]
  [[24.6, 16.2, -34], [24.6, 16.2, 34], 13, 17], [[26, 16.9, 36], [26, 16.9, -34], 13, 15], [[-30, 15.6, 20.4], [74, 15.6, 20.4], 20, 25], [[74, 16.4, 22.6], [-30, 16.4, 22.6], 20, 22],
  [[-5, 16.4, -26], [-5, 14, 66], 16, 24], [[31, 8, 104], [31, 8.4, 46], 12, 17], [[-14, 6.2, 47.6], [100, 5, 47.6], 20, 26], [[62, 9, -10], [62, -2, 110], 18, 24], [[20, 25.5, 12], [92, 25.5, 12], 9, 21],
];
const ZONES = [[-9, 12, -8, 7, 21], [25, 40.5, 33.6, 38, 14], [34, 60, 19, 31, 17], [32, 44, 54, 82, 2], [44, 49, 55, 65, 2], [55, 62.5, 56, 63, 2], [23, 43, 43.2, 51, 10], [24, 37.2, 29.5, 33.7, 14], [57, 61, 64, 80, 2], [61, 84, 44, 74, 6.4]];
function cap(x0, x1, z0, z1) {
  const sA = x0 + z0, sB = x1 + z1, dA = x0 - z1, dB = x1 - z0; let top = 99, y0 = 0, best = 1e9;
  for (const [x, y, z] of PATH) {
    const s = x + z, d = x - z, far = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); if (far < best) { best = far; y0 = y; }
    if (d < dA - 3 || d > dB + 3) continue;
    if (far < 2.6) top = Math.min(top, y - 3.6); else if (s < sB) top = Math.min(top, y - 2.4 + 0.36 * Math.max(0, sA - s));
  }
  for (const [a, b, c, d, y] of ZONES) if (x1 > a && x0 < b && z1 > c && z0 < d) top = Math.min(top, y - 3.4);
  for (const [a, b] of LANES) if (a[0] === b[0] ? x1 > a[0] - 1 && x0 < a[0] + 1 && z1 > Math.min(a[2], b[2]) && z0 < Math.max(a[2], b[2]) : z1 > a[2] - 1 && z0 < a[2] + 1 && x1 > Math.min(a[0], b[0]) && x0 < Math.max(a[0], b[0])) top = Math.min(top, Math.min(a[1], b[1]) - 1.1);
  return { top, y0, far: best };
}
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = { pink: '#ff2f6e', cyan: '#22c8ff', amber: '#ffa02a', orange: '#ff5a1c', red: '#ff2a1a', teal: '#1cf0b0', violet: '#9a4cff', white: '#fff0d8' };
const lights = []; // 床に映る光 {x, y, z, w, h, c}
const slots = Array.from({ length: NP }, () => ({ l: null, k: 0, on: false }));

// ---- 床の模様 ----
const ART = {
  main: [0.55, `
    float L1 = max(ln(vD.x, .016), ln(vD.z, .016)), dr = smoothstep(.24, .2, abs(vD.z - 3.)) * smoothstep(3.6, 4.2, vD.x), r0 = length(vD.xz - vec2(1.8, 3.));
    diffuseColor.rgb *= (1. - .6 * L1 * upN) * (.7 + .5 * fb(vD.xz * 1.7));
    float mk = max(smoothstep(.07, .04, abs(r0 - 1.3)), smoothstep(.05, .02, abs(r0 - 1.55)) * step(.5, fract(atan(vD.z - 3., vD.x - 1.8) * 3.82))) * smoothstep(.25, .5, n2(vD.xz * 9.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .22, .45), mk * .85); glow += vec3(1., .1, .35) * mk * .25;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .02, .026) + .14 * step(.55, fract(vD.x * 4.)), dr);`],
  wall: [0.4, `
    vec2 q = fract(vD.xz) - .5; float r = length(q), bl = step(.5, fract(atan(q.y, q.x) * .6366 + uT * 1.3 + r * .8));
    diffuseColor.rgb *= .8 + .25 * step(.5, fract(vD.x * 6.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.015, .02, .025) + .12 * bl * step(.08, r), smoothstep(.42, .4, r)); diffuseColor.rgb += .25 * smoothstep(.025, 0., abs(r - .42));`],
  bed: [0.35, `
    vec2 q = abs(fract(vD.xz * 3.) - .5); float zc = vD.z < 20. ? 14. : 29., dir = vD.z < 20. ? 1. : -1., az = abs(vD.z - zc);
    diffuseColor.rgb *= (1. - .55 * max(ln(vD.x, .014), ln(vD.z, .014))) * (.72 + .3 * step(.16, abs(q.x - q.y)));
    float hz = step(19.4, vD.x), st = step(.5, fract((vD.x + vD.z) * 1.1)), tp = step(18.62, vD.x) * step(vD.x, 19.18);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.02), vec3(1., .5, .04), st), hz); glow += hz * st * vec3(1., .42, .03) * .4;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .5, .05) * (.45 + .75 * smoothstep(.36, .26, length(fract(vD.xz * 5.) - .5))), tp);
    float ph = fract((vD.x * dir + az) * .62 - uT * .55); glow += vec3(1., .5, .08) * smoothstep(.0, .06, ph) * smoothstep(.3, .22, ph) * step(az, 1.15) * step(15.5, vD.x) * step(vD.x, 18.4) * 1.15;`],
  table: [0.5, `
    vec2 q = vD.xz * vec2(1.55, 2.1); q.x += .5 * mod(floor(q.y), 2.); vec2 c = floor(q), f = fract(q) - .5; float st = smoothstep(.5, .41, max(abs(f.x), abs(f.y))), hh = h1(c);
    diffuseColor.rgb *= mix(.22, .62 + .75 * hh, st) * (.85 + .3 * n2(vD.xz * 6.)); rp += f * .55 * (1. - pool * .7) * upN;
    float gt = smoothstep(.17, .13, abs(vD.z - 40.5)) * step(vD.x, 39.9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02) + .1 * step(.5, fract(vD.x * 4.)), gt);`],
  street: [0.45, `
    float zb = step(.5, fract(vD.x * .8)) * smoothstep(2.2, 2.15, abs(vD.z - 46.6)), zb2 = step(.5, fract(vD.z * .8)) * smoothstep(1.5, 1.45, abs(vD.x - 31.)) * step(49.4, vD.z); diffuseColor.rgb = vec3(.05, .065, .08) * (.7 + .6 * fb(vD.xz * 3.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .66, .66) * (.6 + .5 * n2(vD.xz * 5.)), max(zb, zb2));`],
  cloth: [0.18, `
    float g1 = max(ln(vD.x, .014), ln(vD.z, .014)), g2 = max(ln(vD.x * 4., .035), ln(vD.z * 4., .035)), rb = length(vD.xz - uBall.xz), w1 = fract(uT * .6), ring = smoothstep(.5, 0., abs(rb - w1 * 6.)) * (1. - w1), k = h1(floor(vD.xz));
    vec3 hue = vec3(.06, .5, 1.); float tone = .7 + .6 * step(.5, fract((floor(vD.x) + floor(vD.z)) * .5));
    diffuseColor.rgb = vec3(.035, .075, .14) * tone * (1. - .5 * g1) * (.8 + .4 * n2(vD.xz * 3.));
    glow += hue * (g1 * .22 + ring * (.1 + g2 * .8)) + hue * .18 * smoothstep(.86, .99, fract(k + uT * .1)) * (1. - g1);`],
  lawn: [0.9, `
    { vec2 P = vD.xz, A = vec2(50.5, 70.), B = vec2(50.5, 75.); float r1 = length(P - A), r2 = length(P - B), n = fb(P * .55), k = fb(P * 3.1), fine = fb(P * vec2(13., 17.));
      float r = min(r1, r2), sand = smoothstep(.14, -.14, min(r1 - 3.3, r2 - 4.6) + (n - .5) * 1.9); vec2 dir = normalize((r1 < r2 ? P - A : P - B) + 1e-3);
      vec3 c = mix(vec3(.07, .17, .06), vec3(.33, .42, .13), clamp(.48 + .13 * sign(sin(P.x * 2.4)) + (k - .5) * .9 + (fine - .5) * .8, 0., 1.)); c = mix(c, vec3(.10, .24, .16), smoothstep(.5, .7, fb(P * .9 + 9.)) * .6);
      c = mix(c, vec3(.50, .47, .48) * (.66 + .34 * cos(r * 14.)) * (.9 + .2 * fine), sand); rp += dir * sin(r * 14.) * .45 * sand;
      float id = floor(P.y / 1.35); vec2 f = vec2(P.x - 50.5 - .5 * sin(P.y * .9) - (h1(vec2(id, 4.)) - .5) * .5, (fract(P.y / 1.35) - .5) * 1.35);
      float l = length(f * vec2(.82, 1.05)) + .1 * (k - .5), on = step(P.y, 73.) * step(abs(P.x - 50.5), 2.), st = smoothstep(.60, .55, l) * on; c *= 1. - .5 * smoothstep(.74, .58, l) * on; c = mix(c, vec3(.36, .37, .40) * (.6 + .7 * k), st);
      float w = fb(P * .42 + 4.7); pool = smoothstep(.565, .59, w) * (1. - sand) * (1. - st) * upN; c *= 1. - .45 * smoothstep(.48, .565, w) * (1. - sand); c = mix(c, vec3(.02, .03, .05), pool);
      vec2 g = floor(P * 3.4), o = fract(P * 3.4) - .5 - (vec2(h1(g), h1(g + 7.)) - .5) * .6; float pet = step(h1(g + 3.), .07 + .4 * smoothstep(9., 2., length(P - vec2(45., 76.)))) * smoothstep(.2, .16, length(o * vec2(1., 1.7)));
      diffuseColor.rgb = mix(c, vec3(1., .55, .66), pet);
      glow += vec3(1., .62, .34) * pow(.5 + .5 * cos(r2 * 14.), 3.) * smoothstep(.8, 0., abs(r2 - mod(uT * 1.6, 6.5))) * sand * uDawn * .5;
      glow += vec3(1., .75, .5) * step(.987, h1(floor(P * 17.))) * (.5 + .5 * sin(uT * 3. + P.x * 9.)) * uDawn * (1. - st) * (1. - sand) * (1. - pool) * .8; }
  `, 0.3],
  straw: [0.8, `
    { vec2 P = vD.xz, A = vec2(50.5, 70.), B = vec2(50.5, 75.); float r1 = length(P - A), r2 = length(P - B), n = fb(P * .55), k = fb(P * 3.1), fine = fb(P * vec2(13., 17.));
      float r = min(r1, r2), sand = smoothstep(.14, -.14, min(r1 - 3.3, r2 - 4.6) + (n - .5) * 1.9); vec2 dir = normalize((r1 < r2 ? P - A : P - B) + 1e-3);
      vec3 c = mix(vec3(.07, .17, .06), vec3(.33, .42, .13), clamp(.48 + .13 * sign(sin(P.x * 2.4)) + (k - .5) * .9 + (fine - .5) * .8, 0., 1.)); c = mix(c, vec3(.10, .24, .16), smoothstep(.5, .7, fb(P * .9 + 9.)) * .6);
      c = mix(c, vec3(.50, .47, .48) * (.66 + .34 * cos(r * 14.)) * (.9 + .2 * fine), sand); rp += dir * sin(r * 14.) * .45 * sand;
      float id = floor(P.y / 1.35); vec2 f = vec2(P.x - 50.5 - .5 * sin(P.y * .9) - (h1(vec2(id, 4.)) - .5) * .5, (fract(P.y / 1.35) - .5) * 1.35);
      float l = length(f * vec2(.82, 1.05)) + .1 * (k - .5), on = step(P.y, 73.) * step(abs(P.x - 50.5), 2.), st = smoothstep(.60, .55, l) * on; c *= 1. - .5 * smoothstep(.74, .58, l) * on; c = mix(c, vec3(.36, .37, .40) * (.6 + .7 * k), st);
      float w = fb(P * .42 + 4.7); pool = smoothstep(.565, .59, w) * (1. - sand) * (1. - st) * upN; c *= 1. - .45 * smoothstep(.48, .565, w) * (1. - sand); c = mix(c, vec3(.02, .03, .05), pool);
      vec2 g = floor(P * 3.4), o = fract(P * 3.4) - .5 - (vec2(h1(g), h1(g + 7.)) - .5) * .6; float pet = step(h1(g + 3.), .07 + .4 * smoothstep(9., 2., length(P - vec2(45., 76.)))) * smoothstep(.2, .16, length(o * vec2(1., 1.7)));
      diffuseColor.rgb = mix(c, vec3(1., .55, .66), pet);
      glow += vec3(1., .62, .34) * pow(.5 + .5 * cos(r2 * 14.), 3.) * smoothstep(.8, 0., abs(r2 - mod(uT * 1.6, 6.5))) * sand * uDawn * .5;
      glow += vec3(1., .75, .5) * step(.987, h1(floor(P * 17.))) * (.5 + .5 * sin(uT * 3. + P.x * 9.)) * uDawn * (1. - st) * (1. - sand) * (1. - pool) * .8; }
  `, 0.12],
  sign: [0.3, `
    float a = vT.y * 4., l = vT.x * 4.; diffuseColor.rgb *= (.7 + .4 * step(.06, fract(l * 1.))) * (1. - .4 * ln(l * 4., .06));
    float ph = fract((l + abs(a)) * .5 - uT * .7); glow += mix(vec3(1., .2, .5), vec3(.55, .25, 1.), smoothstep(0., 8., l)) * smoothstep(0., .08, ph) * smoothstep(.36, .28, ph) * smoothstep(.62, .56, abs(a)) * 1.2;`],
  road: [0.6, `
    float a = vT.y * 4., l = vT.x * 4., e = smoothstep(.075, .04, abs(abs(a) - 1.62)), m = smoothstep(.08, .05, abs(a)) * step(.45, fract(l * .42)), wv = smoothstep(9.5, 11.5, vD.x) * smoothstep(38., 39., vD.z);
    diffuseColor.rgb *= .62 + .33 * n2(vD.xz * 14.) + .2 * fb(vD.xz * .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .9, .8), m * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .85, .62), e * .9);
    glow += vec3(.05, .85, .55) * e * .45 + vec3(.8, .75, .62) * m * .2; diffuseColor.rgb *= 1. - .35 * ln(l, .09) * smoothstep(1.5, 1.3, abs(a)) * wv;
    { float in_ = smoothstep(1.55, 1.3, abs(a)), s1 = vD.x - vD.z, t1 = vD.x + vD.z, br = .45 + .9 * n2(vec2(s1 * 7., t1 * 2.6 - uT * .6));
      float tl = smoothstep(.2, .03, abs(abs(a - .15) - .72)) * pow(max(0., sin(l * .55 - uT * 2.1 + step(.15, a) * 2.4)), 5.);
      float ad = smoothstep(.56, .8, n2(vec2(s1 * .85, t1 * .09))), k = n2(vec2(s1 * .27 + 7., t1 * .06));
      glow += (vec3(1., .04, .02) * tl * 1.5 + mix(mix(vec3(1., .08, .42), vec3(1., .5, .06), smoothstep(.36, .5, k)), vec3(.38, .12, 1.), smoothstep(.56, .68, k)) * ad * .85) * br * in_ * (1. - uDawn); }`],
  tube: [0.2, `
    float a = vT.y * 4., l = vT.x * 4., k = smoothstep(0., 30., l), ph = fract(l * .28 - uT * 1.5), rb = smoothstep(.1, 0., abs(fract(l * .56) - .5) - .02); vec3 hue = mix(mix(vec3(.25, .3, 1.), vec3(.65, .15, .95), smoothstep(0., .5, k)), vec3(1., .35, .5), smoothstep(.55, 1., k));
    diffuseColor.rgb = vec3(.02, .035, .06) + hue * .03; glow += hue * (rb * .2 + smoothstep(.35, 0., ph) * .4 * smoothstep(.2, .9, abs(a)) + smoothstep(.06, .0, abs(a)) * .5) * (1. - .35 * uDawn);`],
  pond: [0.05, `
    pool = 1.; { vec2 P = vD.xz - vec2(41., 70.); float n = fb(P * .42 + vec2(uT * .03, 3.)), q = fb(P * vec2(1.1, 4.2) + vec2(uT * .05, n * 2.)), e = length(P / vec2(2.1, 2.6)), ring = 0.;
      for (int i = 0; i < 4; i++) { float s = float(i), t = fract(uT * .21 + s * .27), c = floor(uT * .21 + s * .27); vec2 o = (vec2(h1(vec2(s, c)), h1(vec2(c, s + 5.))) - .5) * vec2(2.2, 3.); float d = length(P - o); ring += (smoothstep(.06, 0., abs(d - t * 1.7)) + .5 * smoothstep(.05, 0., abs(d - t * 1.7 + .22)) * step(.22, t * 1.7)) * (1. - t); }
      vec3 up = mix(mix(vec3(.05, .20, .62), vec3(.62, .30, .62), smoothstep(-1.1, .2, (P.x - P.y) * .4 + (n - .5) * 2.4)), vec3(1., .46, .34), smoothstep(-.1, 1.3, (P.x - P.y) * .4 + (n - .5) * 2.4));
      diffuseColor.rgb = vec3(.01, .05, .05); glow += up * mix(.04, .62, uDawn) * (1. - .75 * smoothstep(.72, 1., e)); glow += vec3(1., .84, .66) * smoothstep(.60, .72, q) * smoothstep(1., .7, e) * uDawn * .5; glow += vec3(.95, .92, 1.) * min(ring, 1.) * mix(.12, .5, uDawn);
      vec2 g = floor(P * 3.1), o2 = fract(P * 3.1) - .5 - (vec2(h1(g), h1(g + 7.)) - .5) * .6; float pet = step(h1(g + 3.), .2) * smoothstep(.21, .16, length(o2 * vec2(1., 1.7))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .62, .72), pet); glow *= 1. - .7 * pet; }
  `],
};
const STREAK = { main: 1, wall: .8, bed: .8, table: 1, street: .9, cloth: .85, road: .4, tube: 0, sign: 0, pond: 0, lawn: 0, straw: 0 };
const surface = (name) => { const [rough, art, pools] = ART[name] || ART.main, own = name === 'pond' || name === 'street'; return wet(name, { roughness: rough, ...(own ? { vertexColors: false } : {}) }, art, pools ?? 1, name === 'tube' ? 0.5 : 1, STREAK[name] ?? .6); };
const edge = (name) => {
  if (name === 'main') return facadeSide('side-main', '#33434e', 0.21);
  if (name === 'table') return facadeSide('side-table', '#4a3c3c', 0.47);
  if (name === 'lawn') return facadeSide('side-lawn', '#6d6a66', 0.83);
  if (name === 'wall') return strip('side-wall', '#5a6974', [0.16, 0.5, 0.62], 'a = .06 * step(.6, fract(vD.y * 5.));');
  if (name === 'bed') return strip('side-bed', '#2a333c', [1, 0.5, 0.08], 'a = smoothstep(.05, .02, abs(fract(vD.y + .3) - .5)) * 1.8;');
  if (name === 'cloth') return strip('side-cloth', '#0c1a26', [0.1, 0.75, 1], 'a = smoothstep(18.1, 18.4, vD.y) * 2.2 + .05;');
  if (name === 'straw') return strip('side-straw', '#7a7268', [0, 0, 0], '');
  const g = { sign: [0.6, 0.22, 1], road: [0.03, 0.36, 0.3], tube: [0.55, 0.25, 1] }[name] || [0.2, 0.6, 0.8];
  return strip(`side-${name}`, '#1c242c', g, 'a = .10 + .25 * step(.8, fract(vT.x * 4.));');
};

// ---- 光るガラスと柵 ----
const pane = (c, k = 1) => glsl(
  `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 q = vec4(position, 1.);
  #ifdef USE_INSTANCING
  q = instanceMatrix * q;
  #endif
  vW = q.xyz; vec4 mv = modelViewMatrix * q; fogAt(mv); gl_Position = projectionMatrix * mv; }`,
  `varying vec2 vU; varying vec3 vW; void main(){ vec2 e = min(vU, 1. - vU); float rim = smoothstep(.035, 0., min(e.x, e.y)), dp = smoothstep(.72, .8, n2(vec2((vW.x + vW.z) * 9., vW.y * 1.6 + uT * 1.4))) * uRain; vec3 c = vec3(${c.join(',')}); gl_FragColor = vec4((c * (.05 + rim * .5) + vec3(.5, .8, 1.) * dp * .1) * ${k.toFixed(2)} * (1. - vFg), 1.); }`, { side: THREE.DoubleSide });

function railing(list) {
  const b = new Bag(), glass = [], M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a), o = new THREE.Group();
  for (const q of list) {
    const [x, y, z] = q.c, U3 = v(q.u), V3 = v(q.v), h = q.e[1], at = (a, c) => v(q.c).addScaledVector(U3, a * q.e[0]).addScaledVector(V3, c * h).toArray(), n = Math.max(1, Math.round(q.e[0] * 2 / 1.1));
    if (h * 2 > 2) { glass.push(M.makeBasis(U3.clone().multiplyScalar(q.e[0] * 2), V3.clone().multiplyScalar(h * 2), v(q.w).multiplyScalar(q.e[2] * 2)).setPosition(v(q.c)).clone()); b.rod(at(-1, 1), at(1, 1), 0.04, hex.white, 0.8); for (const s of [-1, 1]) b.rod(at(s, -1), at(s, 1), 0.035, '#5f7a88', 0.3); continue; }
    if (z > 64) { for (const s of [-0.5, 0.35, 1]) b.rod(at(-1, s), at(1, s), 0.05, '#8d9a4a'); for (let i = 0; i <= n; i++) b.rod(at(i / n * 2 - 1, -1), at(i / n * 2 - 1, 1.3), 0.06, '#6d5a34'); continue; }
    const roof = y > 20 && x < 12, c = roof ? hex.pink : y > 18.9 && x < 21 ? hex.amber : x > 37 && y > 16 ? hex.cyan : x < 26 ? hex.teal : hex.orange;
    for (let i = 0; i <= n; i++) b.rod(at(i / n * 2 - 1, -1.2), at(i / n * 2 - 1, 1), 0.035, '#46545f');
    b.rod(at(-1, 0), at(1, 0), 0.025, '#5c6b76'); b.rod(at(-1, 1), at(1, 1), 0.06, c, 2.6);
  }
  o.add(b.mesh());
  if (glass.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pane([0.5, 0.55, 0.6], 0.6), glass.length); glass.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; o.add(fx(m, 7)); }
  return o;
}

// ---- 動く物 ----
const plate = (tall, i, x, y, z, yaw, w, h, a, b, p = 1, type = 0, r = 0.5) => ({ x, y, z, yaw, w, h, type, r, uv: uvOf(tall, i), a, b, p });
function taxi(m, { anim }) {
  const o = new THREE.Group(), b = new Bag(), Y = '#ffae14', K = '#10151b', hw = m.hw, hd = m.hd;
  b.at(G.box, '#313b46', [0, -0.07, 0], [hw * 2, 0.14, hd * 2]); for (let i = -3; i <= 3; i++) b.at(G.box, '#4d5966', [0, 0.003, i * 0.36], [hw * 1.8, 0.01, 0.07]);
  b.at(G.ball, K, [0, -0.3, 0], [hw + 0.32, 0.3, hd + 1.05]); b.at(G.ball, Y, [0, -0.02, hd + 0.35], [hw + 0.2, 0.42, 0.78]); b.at(G.ball, Y, [0, 0.02, -hd - 0.3], [hw + 0.2, 0.46, 0.62]);
  b.at(G.box, Y, [hw + 0.11, 0.08, 0], [0.22, 0.68, hd * 2 + 0.5]); for (const s of [-1, 1]) b.at(G.box, Y, [0, 0.08, s * (hd + 0.1)], [hw * 2 + 0.3, 0.68, 0.2]);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) b.at(G.box, (i + j) % 2 ? K : '#fff6e2', [hw + 0.225, 0.02 + j * 0.13, -hd + 0.02 + i * 0.245], [0.012, 0.13, 0.245]);
  for (const s of [-1, 1]) { b.at(G.ball, hex.white, [s * 0.62, 0.02, hd + 0.98], [0.17, 0.12, 0.1], 2.6); b.at(G.box, hex.red, [s * 0.68, 0.12, -hd - 0.8], [0.34, 0.09, 0.1], 2.6); b.rod([s * 0.7, 0.35, -hd - 0.2], [s * 0.7, 0.72, -hd - 0.2], 0.03, K); }
  b.rod([-hw - 0.05, -0.3, -hd - 0.4], [-hw - 0.05, -0.3, hd + 0.4], 0.05, hex.amber, 1.6); b.rod([hw + 0.2, -0.3, -hd - 0.4], [hw + 0.2, -0.3, hd + 0.4], 0.05, hex.amber, 1.6);
  o.add(b.mesh({ roughness: 0.2, clearcoat: 1 })); o.add(signMesh([plate(false, 2, 0, 0.93, -hd - 0.19, 0, 1.72, 0.43, C.amber, C.orange, 0.9)]));
  const door = new Bag().at(G.box, Y, [0, 0, 0], [0.14, 0.44, hd * 2 - 0.02]).at(G.box, '#fff6e2', [0.075, 0.1, 0], [0.01, 0.06, hd * 1.8]).mesh({ roughness: 0.2, clearcoat: 1 }); o.add(door);
  const h = new Halo(); h.add(0, -0.7, 0, 4.4, [0.16, 0.09, 0.02]); h.add(0, 0.05, hd + 1.4, 1.4, [0.36, 0.3, 0.2]); h.add(0, 0.15, -hd - 1, 1.4, [0.5, 0.05, 0.02]); o.add(h.mesh());
  let gate = 0; const l = { x: 0, y: -90, z: 0, w: 1, h: 0.35, c: [0.9, 0.5, 0.12] }; lights.push(l);
  anim.push(() => {
    const k = Math.min(1, Math.max(0.001, m.tq / 0.5), Math.max(0.001, (13 - m.tq) / 0.5)); o.scale.setScalar(k); o.position.set(m.px, m.py, m.pz); gate += ((m.open ? 1 : 0) - gate) * 0.16;
    door.position.set(-hw - 0.08, 0.21 - gate * 0.46, 0); l.t = U.uT.value; l.x = m.px; l.y = m.py + 0.4; l.z = m.pz - 1.4;
  });
  return o;
}
function robo(m, { anim }) {
  const o = new THREE.Group(), b = new Bag();
  b.at(G.cyl, '#e9eef0', [0, 0.12, 0], [0.4, 0.2, 0.4]); b.at(G.cyl, '#1c242c', [0, 0.03, 0], [0.42, 0.06, 0.42]); b.rod([0, 0.2, -0.22], [0, 0.95, -0.22], 0.05, '#c8d2d8');
  for (const y of [0.42, 0.7]) { b.at(G.cyl, '#d8dfe2', [0, y, 0], [0.38, 0.04, 0.38]); for (const [x, z, c] of [[-0.15, 0.1, '#c8321e'], [0.16, 0.04, '#1f5f8a']]) { b.at(G.cyl, c, [x, y + 0.08, z], [0.13, 0.1, 0.13]); b.at(G.cyl, '#ffd890', [x, y + 0.125, z], [0.11, 0.02, 0.11], 0.6); } }
  b.at(G.ball, '#f4f6f6', [0, 1.02, -0.05], [0.34, 0.2, 0.3]); b.at(G.box, '#0a1016', [0, 1.02, 0.2], [0.4, 0.17, 0.12]); for (const s of [-1, 1]) b.at(G.ball, hex.teal, [s * 0.09, 1.03, 0.262], [0.04, 0.05, 0.02], 6);
  b.at(G.torus, hex.teal, [0, 0.24, 0], [0.4, 0.4, 0.4], 3, [Math.PI / 2, 0, 0]); o.add(b.mesh({ roughness: 0.25 })); const h = new Halo(); h.add(0, 0.2, 0, 2.2, [0.04, 0.5, 0.36]); o.add(h.mesh());
  anim.push((t, w) => { const a = w.t - (m.hit ?? -9), k = a >= 0 && a < 0.8 ? Math.sin(a * 26) * Math.exp(-a * 5) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.rotation.set(0, m.vz < 0 ? Math.PI : 0, k); });
  return o;
}
function holoDisc(m, { anim }) {
  const o = new THREE.Group(), mat = hook(phys({ color: '#071420', roughness: 0.15, clearcoat: 1 }), 'disc', (s) => {
    pass(s, ''); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { float r = length(vD.xz), a = atan(vD.z, vD.x), up = step(.5, vDN.y), sp = smoothstep(.5 - .035 / max(r, .2), .5, abs(fract(a * 1.2732) - .5)), rg = ln(r * 1.25, .03), ph = fract(a * 2.5465 - r * .55); vec3 hue = mix(vec3(.04, .5, 1.), vec3(.1, .85, 1.), .5 + .5 * sin(a * 2.));
      totalEmissiveRadiance += hue * up * (sp * .28 + rg * .18 + step(2.45, r) * step(r, 3.05) * smoothstep(.3, .0, ph) * .25 + smoothstep(.16, .04, abs(r - 3.12)) * 1.8 + .03) + hue * (1. - up) * 1.1; }`);
  });
  const d = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r - 0.25, 0.4, 96), mat); d.position.y = -0.2; d.receiveShadow = d.castShadow = true; o.add(d);
  anim.push(() => { o.position.set(m.x, m.y, m.z); o.rotation.y = m.yaw; }); return o;
}

// ---- 錦鯉のホログラム ----
function koi() {
  const tex = canvasTex(1024, (g) => {
    g.scale(1, 2); g.clearRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
    const gold = '#ffd58a', dim = 'rgba(16,10,34,.80)';
    const path = (d, fill, w = 9, line = gold) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (w) { g.strokeStyle = line; g.lineWidth = w; g.shadowColor = '#ff8a2a'; g.shadowBlur = 16; g.stroke(p); g.shadowBlur = 0; } return p; };
    const rays = (from, tips) => { for (const [x, y] of tips) path(`M${from[0]} ${from[1]}Q${(from[0] + x) / 2} ${(from[1] + y) / 2 + 6} ${x} ${y}`, null, 4, '#ff9d4a'); };
    // 尾びれ・背びれ・腹びれ
    path('M742 238C820 190 870 90 996 62C960 150 930 200 905 254C940 310 965 380 990 452C880 430 820 330 742 278Z', dim, 10);
    rays([748, 258], [[975, 82], [950, 140], [925, 200], [895, 254], [928, 315], [950, 375], [972, 435]]);
    path('M350 150C390 40 520 30 690 104L662 178Z', dim, 10); rays([430, 165], [[400, 82]]); for (let k = 0; k < 7; k++) path(`M${390 + k * 40} ${158 + k * 3}L${430 + k * 40} ${62 + k * k * 2.2}`, null, 4, '#ff9d4a');
    path('M600 340C640 420 690 430 720 420C700 380 690 345 690 318Z', dim, 8); rays([620, 340], [[680, 410], [708, 418]]);
    // 体
    const body = path('M48 262C60 200 130 140 270 128C430 112 610 160 760 232L760 284C640 340 500 380 320 376C170 372 60 322 48 262Z', 'rgba(20,12,40,.86)', 0);
    g.save(); g.clip(body);
    for (const [x, y, rx, ry] of [[150, 160, 75, 60], [400, 170, 110, 75], [620, 215, 75, 52]]) { g.fillStyle = 'rgba(255,66,30,.62)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0.25, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,214,140,.85)'; g.lineWidth = 4;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const x = 262 + i * 42, y = 130 + j * 38 + (i % 2) * 19; g.beginPath(); g.arc(x, y, 24, -1.15, 1.15); g.stroke(); }
    g.restore();
    path('M48 262C60 200 130 140 270 128C430 112 610 160 760 232L760 284C640 340 500 380 320 376C170 372 60 322 48 262Z', null, 11);
    path('M225 138C275 200 280 300 220 366', null, 9);
    path('M262 300C330 320 380 380 392 456C320 450 262 400 240 330Z', dim, 9); rays([258, 310], [[376, 446], [338, 440], [300, 415]]);
    // 目・口・ひげ
    path('M132 214a27 27 0 1 0 .1 0', '#1a0c20', 8, '#fff3d0'); g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(128, 236, 11, 0, 7); g.fill();
    path('M50 268Q78 286 104 284', null, 8);
    path('M66 284C30 320 40 390 88 424', null, 9, '#ffe2ac'); path('M104 298C92 350 118 394 170 404', null, 8, '#ffe2ac');
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 60, 1), glsl(`varying vec2 vU; varying float vA;
    void main(){ vU = uv; float x = uv.x; vec3 R = vec3(.707, 0., -.707), V = vec3(-.403, .822, -.403), A = R * .945 - V * .326, B = R * .326 + V * .945;
      vec3 near = clamp(uBall, vec3(41., 18.6, 32.), vec3(52., 19., 37.)); vA = smoothstep(6., 1.5, distance(uBall, near));
      float hw = -(modelViewMatrix * vec4(near, 1.)).z / projectionMatrix[0][0], x0 = clamp(hw - 4.7, 0., 5.4), k = min(1., (hw * 2. - .8) / 8.4);
      vec3 c = near + R * (x0 + sin(uT * .37) * .5 * x0 / 5.4) + V * (3.45 + (5.4 - x0) * .35 + sin(uT * .61) * .22);
      float wv = sin(x * 5.2 - uT * 3.) * (.04 + .42 * x * x);
      vec3 p = c + (A * ((x - .5) * 7.8) + B * ((uv.y - .5) * 3.9 + wv)) * k; vec4 mv = modelViewMatrix * vec4(p, 1.); fogAt(mv); gl_Position = projectionMatrix * mv; }`,
  `uniform sampler2D uMap; varying vec2 vU; varying float vA;
    void main(){ vec4 t = texture2D(uMap, vU); float sc = .9 + .1 * sin(vU.y * 260. - uT * 6.), run = 1. + .5 * smoothstep(.12, 0., abs(fract(vU.x * .8 - uT * .35) - .5));
      gl_FragColor = vec4(t.rgb * 1.5 * sc * run, t.a * vA * (1. - uDawn) * (1. - .5 * vFg)); }`,
  { side: THREE.DoubleSide, blending: THREE.NormalBlending, depthTest: false, uniforms: { uMap: { value: tex } } })); m.frustumCulled = false; return fx(m, 6);
}

// ======== 街 ========
// 場所ごとの主役の色 [x, z, 主, 添え]
const ZC = [[5, 3, C.pink, C.white], [17, 9, C.violet, C.white], [19, 22, C.amber, C.white], [8, 36, C.pink, C.white], [20, 41, C.amber, C.white], [33, 40, C.orange, C.amber], [46, 33, C.cyan, C.white], [51, 50, C.violet, C.cyan], [50, 72, C.pink, C.amber]];
const zoneOf = (x, z) => { let best, d = 1e9; for (const [X, Z, a, b] of ZC) { const q = (X - x) ** 2 + (Z - z) ** 2; if (q < d) { d = q; best = { a, b }; } } return best; };
const many = (bag, list, o) => {
  const m = shade(new THREE.InstancedMesh(mergeGeometries(bag.list), bagMaterial(o || {}), list.length)); bag.list = [];
  list.forEach(([x, y, z, s = 1, r = 0, sy = s], i) => m.setMatrixAt(i, M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(0, r, 0)), S3.set(s, sy, s)))); m.computeBoundingSphere(); m.castShadow = false; return m;
};
const slab = (x0, x1, z0, z1, y, name, color) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), c = lin(color);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat()), 3));
  const m = shade(new THREE.Mesh(g, surface(name))); m.castShadow = false; return m;
};
const tubes = (lines, color, k, r = 0.045) => new THREE.Mesh(mergeGeometries(lines.map((p) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), p.length * 3, r, 4))), new THREE.MeshBasicMaterial({ color: lin(color).multiplyScalar(k) }));
// 看板の後ろの骨組み。y0 は立っている高さ
const frame = (b, p, y0) => {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (u, y, n) => [p.x + u * c + n * s, y, p.z - u * s + n * c], W = p.w / 2, t = p.y + p.h / 2, q = p.y - p.h / 2, k = '#36424c';
  b.at(G.box, '#141b22', [p.x - s * 0.1, p.y, p.z - c * 0.1], [p.w + 0.16, p.h + 0.16, 0.16], 0, [0, p.yaw, 0]);
  for (const u of [-W, 0, W]) { b.rod(at(u, y0, -0.24), at(u, t + 0.1, -0.24), 0.05, k); b.rod(at(u, y0, -1.2), at(u, t - 0.2, -0.3), 0.035, k); }
  for (const y of [q, t]) b.rod(at(-W, y, -0.24), at(W, y, -0.24), 0.045, k);
};

function towers(list) {
  const m = new THREE.InstancedMesh(G.box, hook(phys({ roughness: 0.6, metalness: 0.15 }), 'tower', (s) => {
    pass(s, FACADE);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 NN = normalize(vDN), glow = vec3(0.); float rf = .62;
      if (NN.y > .5) {
        vec2 P = vD.xz, e = (.5 - abs(vT - .5)) * vSz.xz, tl = abs(fract(P / 1.3) - .5); float m = min(e.x, e.y), pud = smoothstep(.5, .6, fb(P * .36 + vId * 20.));
        diffuseColor.rgb *= (.7 + .7 * fb(P * 1.1 + vId * 9.)) * (1. - .3 * smoothstep(.47, .5, max(tl.x, tl.y))) * mix(1., .38, pud);
        vec2 sq = floor(P / 1.3); glow += step(.9, h1(sq + floor(vId * 31.))) * step(.7, m) * step(max(tl.x, tl.y), .38) * mix(vec3(1., .5, .16), vec3(.2, .7, .9), step(.5, fract(vId * 7.))) * (.3 + .5 * h1(sq + 3.)) * (1. - uDawn);
        glow += mix(vec3(1., .6, .42), vec3(.5, .6, .95), h1(vec2(vId, 3.))) * pud * uDawn * .35;
        diffuseColor.rgb *= m < .22 ? 1.9 : mix(.35, 1., smoothstep(.22, .5, m)); rf = m < .22 ? .5 : mix(.62, .06, pud);
      } else facade(vD, NN, vId, diffuseColor.rgb, glow);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rf;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;');
  }), list.length);
  list.forEach(([x, y0, y1, z, w, d, c], i) => { m.setMatrixAt(i, M4.compose(P3.set(x, (y0 + y1) / 2, z), Q.identity(), S3.set(w, y1 - y0, d))); m.setColorAt(i, lin(c)); });
  m.computeBoundingSphere(); return shade(m);
}

// 画面の外を描かないよう、26 四方の区画に分ける
const split = (list, z, make) => { const q = new Map(); for (const v of list) { const k = `${Math.floor(v[0] / 26)},${Math.floor(v[z] / 26)}`; if (!q.has(k)) q.set(k, []); q.get(k).push(v); } return [...q.values()].map((l) => make(l)); };
const manyIn = (bag, list) => { const geo = mergeGeometries(bag.list), mat = bagMaterial({}); return split(list, 2, (l) => { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, s = 1, ry = 0], i) => m.setMatrixAt(i, M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S3.set(s, s, s)))); m.computeBoundingSphere(); m.receiveShadow = true; return m; }); };

function city(out) {
  const rnd = rng(4207), box = [], ac = [], tank = [], mast = [], cases = [], tint = ['#3d4d59', '#4b565c', '#33434f', '#5a5a5c', '#414858', '#544f4c'];
  const sign = (tall, x, y, z, yaw, w, h, far, p) => {
    const pa = PICK[Math.floor(rnd() * 10)], pb = PICK[Math.floor(rnd() * 10)], own = zoneOf(x, z), a = far < 9 ? own.a : pa, b = far < 9 ? own.b : pb; out.signs.push(plate(tall, Math.floor(rnd() * 8), x, y, z, yaw, w, h, a, b, p, 0, rnd()));
    if (far < 8) lights.push({ x, y, z, w, h, c: a.map((v) => v * 0.8) });
    if (far < 11) out.halo.add(x + Math.sin(yaw) * 0.5, y, z + Math.cos(yaw) * 0.5, Math.max(w, h) * 1.8, a.map((v) => v * 0.04));
  };
  box.push([-4.3, GROUND, 20.86, -0.3, 8.6, 13.8, '#42525e'], [5.85, GROUND, 20.86, -3.65, 11.6, 7.2, '#42525e']);
  for (let gx = -66; gx < 100; gx += 8.6) for (let gz = -66; gz < 116; gz += 8.6) {
    const x = gx + rnd() * 1.6 - 0.8, z = gz + rnd() * 1.6 - 0.8, w = 5.6 + rnd() * 2.3, d = 5.6 + rnd() * 2.3, q = cap(x - w / 2, x + w / 2, z - d / 2, z + d / 2), k = rnd(), j = rnd(), c = tint[Math.floor(rnd() * 6)];
    if (q.far > 30) continue;
    const free = q.top > 90, top = free ? q.y0 + (k < 0.3 ? -3 - j * 5 : 1 + j * 11) : Math.min(q.top - 0.4 - j * j * 7, q.y0 + 8), X = x + w / 2, Z = z + d / 2, room = free ? 9 : q.top - top;
    if (top < GROUND + 2) continue;
    box.push([x, GROUND, top, z, w, d, c]);
    let deck = top; if (free && k > 0.55) { deck = top + 1.4 + j * 2.4; box.push([x - 0.5, top, deck, z - 0.5, w * 0.58, d * 0.58, c]); }
    if (q.far < 15) {
      if (rnd() < 0.85) { const tall = rnd() < 0.45, h = tall ? 2.8 + rnd() * 1.6 : 0.9 + rnd() * 0.5, W = tall ? h * 0.26 : h * 3.8; sign(tall, x + (rnd() - 0.5) * (w - W) * 0.8, top - 0.5 - h / 2 - rnd() * 1.4, Z + 0.1, 0, W, h, q.far, 0.42); }
      if (rnd() < 0.85) { const tall = rnd() < 0.45, h = tall ? 2.8 + rnd() * 1.6 : 0.9 + rnd() * 0.4, W = tall ? h * 0.26 : h * 3.8; sign(tall, X + 0.1, top - 0.5 - h / 2 - rnd() * 1.4, z + (rnd() - 0.5) * (d - W) * 0.8, Math.PI / 2, W, h, q.far, 0.42); }
      if (rnd() < 0.6) { const h = 2.6 + rnd() * 2, W = h * 0.26, sx = X + 0.25 + W / 2, sy = top - 0.4 - h / 2, sz = Z - 0.5 - rnd() * 2; cases.push([sx, sy, sz - 0.1, W + 0.12, h + 0.12, 0.18]); sign(true, sx, sy, sz, 0, W, h, q.far, 0.6); }
      if (room > 2.8 && rnd() < 0.55) { const h = 1.1 + rnd() * 0.5, W = h * 3.8, side = rnd() < 0.5, sy = deck + h / 2 + 0.5; if (side) { cases.push([x, sy, z - d * 0.3 - 0.1, W + 0.14, h + 0.14, 0.18]); sign(false, x, sy, z - d * 0.3, 0, W, h, q.far, 0.55); } else { cases.push([x - w * 0.3 - 0.1, sy, z, 0.18, h + 0.14, W + 0.14]); sign(false, x - w * 0.3, sy, z, Math.PI / 2, W, h, q.far, 0.55); } }
    }
    if (q.far < 13) { for (let i = 2 + Math.floor(rnd() * 4); i--;) { const ax = x + (rnd() * 0.5) * (w - 2.2), az = z + (rnd() - 0.3) * (d - 2.4) * 0.9; ac.push([ax, top, az, 0.75 + rnd() * 0.35, Math.floor(rnd() * 4) * Math.PI / 2]); } if (room > 3.4 && rnd() < 0.4) tank.push([x - w * 0.25, deck, z - d * 0.2, 0.9 + rnd() * 0.3]); }
    if (free && rnd() < 0.4) { const mx = x + w * 0.1, mz = z - d * 0.1; mast.push([mx, deck, mz, 1]); out.halo.add(mx, deck + 4.3, mz, 1.7, [1, 0.06, 0.03], 2.2 + rnd()); }
  }
  ac.push([-2.4, 20.9, 0.6, 1.1], [-2.4, 20.9, 2.1, 1.1], [-2.4, 20.9, 3.6, 1.1], [-5.4, 20.9, 4.9, 1.2, 1.57], [2.2, 20.9, -4.6, 1.1], [3.9, 20.9, -4.6, 1.1], [9.9, 20.9, -2.1, 1, 1.57]); tank.push([-5.6, 20.9, -0.6, 1.25], [7.2, 20.9, -4.6, 1.1]); mast.push([-3.8, 20.9, -3.2, 1.2]); out.halo.add(-3.8, 26.1, -3.2, 2.6, [1.2, 0.08, 0.03], 2.4);
  const cs = shade(new THREE.InstancedMesh(G.box, phys({ color: '#161d24', roughness: 0.5, metalness: 0.4 }), cases.length)); cases.forEach(([x, y, z, w, h, d], i) => cs.setMatrixAt(i, M4.compose(P3.set(x, y, z), Q.identity(), S3.set(w, h, d)))); cs.computeBoundingSphere();
  const A = new Bag(), T = new Bag(), M = new Bag();
  A.at(G.box, '#a9b5ba', [0, 0.5, 0], [1.2, 0.78, 0.72]); A.at(G.box, '#5d6a72', [0, 0.05, 0], [1.05, 0.12, 0.6]); A.at(G.tube, '#232c33', [0, 0.9, 0], [0.3, 0.03, 0.3]); for (let i = 0; i < 2; i++) A.at(G.box, '#7f8c93', [0, 0.925, 0], [0.54, 0.02, 0.07], 0, [0, i * 1.571, 0]);
  A.at(G.tube, '#1c242a', [-0.2, 0.5, 0.365], [0.29, 0.02, 0.29], 0, [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) A.at(G.box, '#717e86', [0.38, 0.3 + i * 0.1, 0.365], [0.3, 0.03, 0.02]); A.rod([0.55, 0.3, -0.2], [0.95, 0.06, -0.2], 0.05, '#8b4a34'); A.at(G.box, hex.teal, [0.5, 0.75, 0.37], [0.05, 0.05, 0.02], 5);
  T.at(G.cyl, '#6b5748', [0, 1.7, 0], [0.85, 1.5, 0.85]); T.at(G.cone, '#39424a', [0, 2.75, 0], [0.95, 0.6, 0.95]); for (const y of [1.15, 1.7, 2.25]) T.at(G.cyl, '#2d353b', [0, y, 0], [0.875, 0.06, 0.875]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.rod([a * 0.6, 0, b * 0.6], [a * 0.5, 1, b * 0.5], 0.06, '#39424a'); T.rod([0.86, 0.2, 0], [0.86, 2.6, 0], 0.03, '#8a959b');
  for (const [a, b] of [[-1, -1], [1, -1], [0, 1.2]]) M.rod([a * 0.32, 0, b * 0.32], [0, 4.2, 0], 0.035, '#8f3a30'); for (const y of [1, 2, 3]) M.rod([-0.3 * (1 - y / 4.3), y, -0.3 * (1 - y / 4.3)], [0.3 * (1 - y / 4.3), y, -0.3 * (1 - y / 4.3)], 0.025, '#c8d0d4'); M.at(G.ball, hex.red, [0, 4.3, 0], [0.13, 0.16, 0.13], 5);
  return [...split(box, 3, towers), ...manyIn(A, ac), ...manyIn(T, tank), ...manyIn(M, mast), cs];
}

function traffic(anim) {
  const b = new Bag(), rnd = rng(55), cars = [], a = [], c = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), tint = ['#ffffff', '#9fd4e6', '#e6a77a', '#c4b4e0', '#8d99a3', '#f0d486'].map((h) => lin(h));
  b.at(G.bit, '#cfd9df', [0, 0, 0], [0.5, 0.21, 1.1]); b.at(G.bit, '#0d141a', [0, 0.13, 0.14], [0.35, 0.2, 0.56]); b.at(G.box, '#2a6a80', [0, -0.17, 0], [0.5, 0.02, 1.2], 0.8);
  for (const s of [-1, 1]) { b.at(G.nub, '#8696a2', [s * 0.48, -0.05, -0.45], [0.17, 0.12, 0.42]); b.at(G.nub, hex.white, [s * 0.27, 0.01, 1.0], [0.1, 0.07, 0.07], 5); b.at(G.box, hex.red, [s * 0.29, 0.05, -1.02], [0.3, 0.07, 0.07], 5); }
  for (const [p, e, n, T] of LANES) for (let i = 0; i < n; i++) { const al = p[0] === e[0], o = (rnd() - 0.5) * 0.7, y = (rnd() - 0.5) * 0.5, A = [p[0] + (al ? o : 0), p[1] + y, p[2] + (al ? 0 : o)], B = [e[0] + (al ? o : 0), e[1] + y, e[2] + (al ? 0 : o)], f = (i + rnd() * 0.6) / n; cars.push([A, B, f, T]); a.push(...A, f); c.push(...B, T); }
  const m = new THREE.InstancedMesh(mergeGeometries(b.list), bagMaterial({ roughness: 0.2, clearcoat: 1 }), cars.length); m.frustumCulled = false; cars.forEach((_, i) => m.setColorAt(i, tint[i % 6]));
  // 玉の近くを走る車だけ描く
  anim.push(() => { const t = U.uT.value, o = U.uBall.value; let n = 0; cars.forEach(([A, B, f, T], i) => { const k = (f + t / T) % 1; P3.set(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); if (Math.hypot(P3.x - o.x, P3.z - o.z) > 40) return; dir.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); q.setFromUnitVectors(up, dir); m.setMatrixAt(n, M4.compose(P3, q, one)); m.setColorAt(n++, tint[i % 6]); }); m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
  const trail = quads({ aA: [a, 4], aB: [c, 4] }, cars.length, glsl(
    'attribute vec4 aA, aB; varying vec2 vU; void main(){ vU = uv; float f = fract(aA.w + uT / aB.w), e = mix(-5., 3.4, uv.y); vec3 d = normalize(aB.xyz - aA.xyz), p = mix(aA.xyz, aB.xyz, f); vec4 a = modelViewMatrix * vec4(p, 1.), mv = modelViewMatrix * vec4(p + d * e, 1.); vec2 v = normalize((modelViewMatrix * vec4(d, 0.)).xy); mv.xy += vec2(-v.y, v.x) * position.x * (e > 0. ? .7 + e * .35 : .75); fogAt(mv); gl_Position = projectionMatrix * mv; }',
    'varying vec2 vU; void main(){ float e = mix(-5., 3.4, vU.y), s = pow(max(0., 1. - abs(vU.x - .5) * 2.), 1.6); vec3 c = e > .9 ? vec3(.9, .85, .7) * pow(max(0., 1. - (e - .9) / 2.5), 1.6) * .8 : vec3(1.3, .07, .04) * smoothstep(-5., -1., e) * step(e, -.7) * .8; gl_FragColor = vec4(c * s * (1. - vFg * .8) * (1. - .6 * uDawn) * .32, 1.); }'));
  return [m, fx(trail, 3)];
}

const rain = (n, box, len, wide, alpha, speed) => { const rnd = rng(n + 7), a = Array.from({ length: n * 4 }, () => rnd()); return fx(quads({ aR: [a, 4] }, n, glsl(
  `attribute vec4 aR; varying vec2 vU; varying float vA; void main(){ vU = uv; vec3 B = vec3(${box.map((v) => v.toFixed(1)).join(',')}), V = vec3(-.34, -1., .14), p = mod(aR.xyz * B + V * uT * ${speed.toFixed(1)} * (.85 + .3 * aR.w) - uBall, B) + uBall - B * .5;
    vec4 a = modelViewMatrix * vec4(p, 1.), b = modelViewMatrix * vec4(p - V * ${len.toFixed(2)} * (.6 + .8 * aR.w), 1.); vec2 d = normalize(b.xy - a.xy); vec4 mv = mix(a, b, position.y + .5); mv.xy += vec2(-d.y, d.x) * position.x * ${wide.toFixed(3)}; vA = (.3 + .7 * aR.w) * (.3 + 1.5 * pow(.5 + .5 * sin(p.x * .31 + p.z * .17 + p.y * .11) * sin(p.z * .23 - p.x * .12 + 2.), 2.)); vFg = 0.; gl_Position = projectionMatrix * mv; }`,
  `varying vec2 vU; varying float vA; void main(){ gl_FragColor = vec4(vec3(.62, .84, 1.) * vA * uRain * ${alpha.toFixed(2)} * smoothstep(1., .1, vU.y) * smoothstep(0., .06, vU.y) * (1. - abs(vU.x - .5) * 2.), 1.); }`)), 7); };

const veil = () => fx(quads({ aV: [[-11, 0.1, 0.5, -6, 0.4, 0.42, -1, 0.7, 0.36, 4, 0.2, 0.3, 9, 0.9, 0.26, 13, 0.55, 0.22], 3] }, 6, glsl(
  'attribute vec3 aV; varying vec3 vW, vV; void main(){ vV = aV; vW = vec3(position.x * 230. + 20., aV.x, 25. - position.y * 230.); vec4 mv = modelViewMatrix * vec4(vW, 1.); fogAt(mv); gl_Position = projectionMatrix * mv; }',
  'varying vec3 vW, vV; void main(){ vec2 p = vW.xz * .055 + vec2(uT * .012, -uT * .008) + vV.y * 19.; float n = fb(p + fb(p * 1.7) * .6), k = n2(vW.xz * .035 + vV.y * 7.); vec3 c = mix(vec3(.02, .20, .26), mix(vec3(.42, .06, .16), vec3(.40, .17, .04), smoothstep(.4, .7, n2(vW.xz * .02 + 4.))), smoothstep(.42, .68, k)); c = mix(c * .8 + uHaze * .3, uHaze * 1.15 + vec3(.10, .05, .02), uDawn); gl_FragColor = vec4(mix(c, uHaze, vFg * .7), vV.z * smoothstep(.36, .7, n) * smoothstep(2., 6., uBall.y - vV.x) * .7); }', { blending: THREE.NormalBlending })), 2);

const streets = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2).translate(20, GROUND, 25), glsl(
  'varying vec3 vW; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.); fogAt(mv); gl_Position = projectionMatrix * mv; }',
  `varying vec3 vW; float flow(float d, float s, float seed){ float o = 0.; for (int i = 0; i < 2; i++) { float k = float(i) * 2. - 1.; o += smoothstep(.34, .1, abs(d - k * .7)) * smoothstep(.55, 1., sin(s * .8 * k + uT * 2.4 + h1(vec2(seed, k)) * 9.)) * (k > 0. ? 1. : -1.); } return o; }
   void main(){ vec2 g = (vW.xz + 66.) / 8.6, r = (fract(g) - .5) * 8.6; float a = flow(r.x, vW.z, floor(g.x)), b = flow(r.y, vW.x, floor(g.y) + 40.); vec3 c = vec3(.012, .02, .026) + (max(a, 0.) + max(b, 0.)) * vec3(1.6, 1.3, .9) + (max(-a, 0.) + max(-b, 0.)) * vec3(1.8, .1, .05) + vec3(.35, .16, .04) * (smoothstep(2.4, .4, abs(r.x)) + smoothstep(2.4, .4, abs(r.y))) * .5; gl_FragColor = vec4(mix(c * (1. - .7 * uDawn), uHaze, vFg * .85), 1.); }`,
  { transparent: false, depthWrite: true, blending: THREE.NoBlending })); m.userData.fx = true; m.layers.set(VIEW); return m; };

// ======== 屋台の路地 ========
const facet = new THREE.IcosahedronGeometry(1, 0); facet.setIndex([...Array(60).keys()]);
Object.assign(G, { nub: new THREE.SphereGeometry(1, 5, 3), puff: (() => { const q = new THREE.OctahedronGeometry(1, 0); q.setAttribute('normal', q.attributes.position.clone()); return q; })(), bit: new THREE.SphereGeometry(1, 7, 5), chip: facet, hoop: new THREE.TorusGeometry(1, 0.014, 3, 44) });
const HALF = Math.PI / 2;
function alley(kit, g, out) {
  const b = new Bag(), r = rng(88), fy = (x) => 14.14 - (x - 26) * 0.05, cloth = [['#c8402c', '#f3e3c8'], ['#b85a20', '#f6e6c8'], ['#c9872c', '#f6ecd4'], ['#a8324a', '#f3e3c8'], ['#8a2a22', '#f0dcc0']];
  for (let i = 0; i < 5; i++) {
    const x = 27.4 + i * 2.75, y = fy(x), [c1, c2] = cloth[i];
    b.at(G.box, '#4a3d34', [x, (y + GROUND) / 2, 35.9], [2.75, y - GROUND, 4.2]); b.at(G.box, '#6a4a34', [x, y + 1.35, 33.92], [2.75, 2.7, 0.14]); b.at(G.box, '#ffb060', [x, y + 1.75, 34.02], [2.3, 0.9, 0.04], 1);
    for (const s of [-1, 1]) b.rod([x + s * 1.3, y, 37.1], [x + s * 1.3, y + 2.4, 37.1], 0.05, '#7a5438');
    b.at(G.box, '#8a5a38', [x, y + 0.5, 36.8], [2.3, 1, 0.5]); b.at(G.box, '#d9a468', [x, y + 1.04, 36.86], [2.45, 0.08, 0.72], 0.25);
    for (let k = 0; k < 9; k++) b.at(G.box, k % 2 ? c2 : c1, [x - 1.24 + k * 0.31, y + 2.62, 35.45], [0.31, 0.05, 3.5], k % 2 ? 0.2 : 0.16, [0.17, 0, 0]);
    for (let k = 0; k < 9; k++) b.at(G.box, k % 2 ? c2 : c1, [x - 1.24 + k * 0.31, y + 2.18, 37.19], [0.29, 0.26, 0.03], k % 2 ? 0.4 : 0.3);
    for (let k = 0; k < 4; k++) { b.at(G.box, c1, [x - 0.93 + k * 0.62, y + 1.82, 37.02], [0.56, 0.46, 0.03], 0.3, [0.12 * (r() - 0.5), 0, 0]); b.at(G.tube, '#fff2dc', [x - 0.93 + k * 0.62, y + 1.82, 37.05], [0.15, 0.02, 0.15], 0.5, [HALF, 0, 0]); }
    b.at(G.tube, '#8d99a2', [x + 0.75, y + 1.25, 36.8], [0.26, 0.34, 0.26]); b.at(G.tube, '#ff9a40', [x + 0.75, y + 1.43, 36.8], [0.21, 0.02, 0.21], 1.5);
    if (i % 2 === 0) g.add(steam([[x + 0.6, y + 2.25, 37.6, i * 1.9]]));
    for (let k = 0; k < 3; k++) { b.at(G.tube, k % 2 ? '#e8e0d0' : '#b8402c', [x - 0.9 + k * 0.5, y + 1.14, 36.9], [0.12, 0.12, 0.12]); b.at(G.tube, '#ffcf80', [x - 0.9 + k * 0.5, y + 1.205, 36.9], [0.1, 0.01, 0.1], 0.6); }
    for (let k = 0; k < 2 + (i % 2); k++) { const X = x - 0.85 + k * 0.72, t = ['#33475c', '#7a3a48', '#4c5c44', '#8a744c', '#54487a'][(i + k * 2) % 5]; b.at(G.tube, '#5a4636', [X, y + 0.28, 37.55], [0.17, 0.56, 0.17]); b.at(G.bit, t, [X, y + 0.92, 37.52], [0.25, 0.42, 0.2]); b.at(G.bit, ['#2a201c', '#5c3a24', '#c8c2b8'][(i + k) % 3], [X, y + 1.44, 37.48], [0.17, 0.18, 0.17]); }
    if (i < 4) hang(out, b, plate(false, [0, 6, 4, 3][i], x + 0.1, y + 3.75, 34.0, 0, 2.5, 0.66, [C.orange, C.amber, C.red, C.orange][i], [C.amber, C.orange, C.amber, C.white][i]), y + 2.6, 0.9);
    lights.push({ x, y: y + 2.1, z: 37.4, w: 2.4, h: 0.6, c: [1.2, 0.5, 0.16], st: 1 });
  }
  b.rod([26, fy(26) + 2.32, 37.42], [39.8, fy(39.8) + 2.32, 37.42], 0.02, '#20180f');
  for (let i = 0; i < 25; i++) { const x = 26.25 + i * 0.56, y = fy(x) + 2.06; b.at(G.bit, i % 5 === 2 ? '#fff0d0' : '#ff4a22', [x, y, 37.42], [0.17, 0.2, 0.17], i % 5 === 2 ? 1.3 : 2); for (const s of [-0.2, 0.2]) b.at(G.tube, '#2a1c14', [x, y + s, 37.42], [0.09, 0.05, 0.09]); if (i % 3 === 1) out.halo.add(x, y, 37.7, 1.7, [0.4, 0.12, 0.035]); }
  // 裏の家並み。右へ行くほど低い
  g.add(towers([[29.1, GROUND, 22.2, 31.6, 3, 3.6, '#40505c'], [32.3, GROUND, 20.6, 31.7, 3, 3.8, '#5c4238'], [35.5, GROUND, 19, 31.6, 3, 3.6, '#4a4a56']]));
  for (const [i, x, y, h, a, c] of [[2, 28.2, 20.2, 3.3, C.red, C.amber], [4, 29.9, 20.6, 2, C.cyan, C.pink], [6, 31.4, 19.3, 1.9, C.teal, C.white], [1, 33.1, 19, 2.6, C.amber, C.red]]) { const w = h * 0.26; hang(out, b, plate(true, i, x, y, 33.75, 0, w, h, a, c), undefined, 0.7); b.at(G.box, '#161d24', [x, y, 33.64], [w + 0.12, h + 0.12, 0.16]); }
  hang(out, b, plate(false, 4, 35.5, 18.3, 33.5, 0, 2.5, 0.66, C.violet, C.amber), undefined, 0.6);
  for (const [i, x] of [[2, 28.8], [7, 32.9], [5, 37]]) hang(out, b, plate(false, i, x, 11.75, 43.09, 0, 3.3, 0.86, x > 30 && x < 35 ? C.red : C.amber, C.orange), undefined, 0.7);
  // 手前の通りと傘の人波
  g.add(slab(23.4, 43.2, 43.6, 50.6, 10.3, 'street')); b.at(G.box, '#38434c', [33.3, 9.96, 47.1], [19.8, 0.64, 7]); for (let x = 25; x < 43; x += 5.8) b.at(G.tube, '#2d3840', [x, (9.6 + GROUND) / 2, 45], [0.5, 9.6 - GROUND, 0.5]);
  b.at(G.box, hex.amber, [33.3, 10.06, 50.62], [19.8, 0.06, 0.05], 1.6);
  for (const [x, c] of [[24.9, hex.cyan], [26.1, hex.red], [31, hex.white], [40.9, hex.cyan], [42.1, hex.pink]]) { b.at(G.box, '#c9d2d6', [x, 11.1, 43.98], [0.95, 1.6, 0.62]); b.at(G.box, c, [x - 0.08, 11.25, 44.3], [0.66, 1, 0.02], 1.2); lights.push({ x, y: 11.2, z: 44.35, w: 0.9, h: 1, c: lin(c).toArray(), st: 1 }); }
  g.add(b.mesh());
  const p = new Bag(); p.at(G.umbrella, '#ffffff', [0, 1.56, 0], [0.6, 0.8, 0.6], 0.16); p.rod([0, 0.8, 0], [0, 1.74, 0], 0.018, '#889098'); p.at(G.bit, '#39424c', [0, 0.72, 0], [0.2, 0.42, 0.17]); p.at(G.bit, '#8a6a58', [0, 1.2, 0], [0.13, 0.15, 0.13]); for (const s of [-1, 1]) p.at(G.box, '#20262c', [s * 0.08, 0.2, 0], [0.1, 0.4, 0.12]);
  const walk = Array.from({ length: 40 }, (_, i) => [r() * 19, 44.9 + r() * 5, (i % 2 ? 1 : -1) * (0.5 + r() * 0.5), r() * 6]), crowd = many(p, walk.map(() => [0, 0, 0]), { side: THREE.DoubleSide, roughness: 0.25 }), tint = ['#c8d0d4', '#d8503c', '#3a4a60', '#e89a30', '#8a949c', '#a8382c', '#2e3a4a', '#d8782c'];
  crowd.frustumCulled = false; walk.forEach((_, i) => crowd.setColorAt(i, lin(tint[i % 8]))); g.add(crowd);
  kit.anim.push(() => { const t = U.uT.value; walk.forEach(([x, z, v, q], i) => crowd.setMatrixAt(i, M4.compose(P3.set(23.8 + (((x + t * v) % 19) + 19) % 19, 10.3 + Math.abs(Math.sin(t * 4 * Math.abs(v) + q)) * 0.05, z + Math.sin(t * 0.3 + q) * 0.2), Q.setFromEuler(E.set(0, v > 0 ? HALF : -HALF, Math.sin(t * 2 + q) * 0.05)), S3.set(1, 1, 1)))); crowd.instanceMatrix.needsUpdate = true; });
}

// 鍋の湯気。下はちょうちんの橙、上は白
const steam = (list) => fx(quads({ aP: [list.flat(), 4] }, list.length, glsl(
  'attribute vec4 aP; varying vec3 vU; void main(){ vU = vec3(uv, aP.w); float h = uv.y; vec3 p = aP.xyz + vec3(sin(h * 3.5 - uT * .9 + aP.w) * .45 * h, h * 5.2, 0.); vec4 mv = modelViewMatrix * vec4(p, 1.); fogAt(mv); mv.x += position.x * (.55 + 1.5 * h); mv.z += .6; gl_Position = projectionMatrix * mv; }',
  'varying vec3 vU; void main(){ vec2 q = vec2(vU.x * 2.6 + vU.z, vU.y * 3.2 - uT * .75); float n = fb(q + fb(q * 1.7) * .8), e = smoothstep(.5, .08, abs(vU.x - .5 + (n - .5) * .45)); float a = e * smoothstep(.16, .6, n) * smoothstep(0., .05, vU.y) * smoothstep(1., .55, vU.y); gl_FragColor = vec4(mix(vec3(1.7, .62, .14), vec3(1.25, 1.08, .92), smoothstep(.05, .5, vU.y)), min(1., a * 2.2) * .95 * (1. - vFg)); }', { blending: THREE.NormalBlending })), 5);
// ======== 光の広場 ========
// 下から広がる光。[足もと, 向き, 長さ, 太さ, 色]
const beams = (list) => {
  const a = [], b = [], c = []; for (const [p, d, l, w, k] of list) { a.push(...p, w); b.push(...d, l); c.push(...k); }
  return fx(quads({ aP: [a, 4], aD: [b, 4], aC: [c, 3] }, list.length, glsl(
    'attribute vec4 aP, aD; attribute vec3 aC; varying vec2 vU; varying vec3 vC; void main(){ vU = uv; vC = aC; vec3 d = normalize(aD.xyz); vec4 mv = modelViewMatrix * vec4(aP.xyz + d * aD.w * uv.y, 1.); vec2 v = normalize((modelViewMatrix * vec4(d, 0.)).xy); mv.xy += vec2(-v.y, v.x) * position.x * aP.w * (.12 + uv.y); fogAt(mv); gl_Position = projectionMatrix * mv; }',
    'varying vec2 vU; varying vec3 vC; void main(){ float e = 1. - abs(vU.x - .5) * 2., m = .7 + .3 * sin(vU.x * 24. + uT * .7) * sin(vU.x * 11. - uT * .4); gl_FragColor = vec4(vC * pow(max(e, 0.), 1.5) * m * smoothstep(1., .15, vU.y) * smoothstep(0., .03, vU.y) * (1. - vFg) * (1. - uDawn), 1.); }')), 4); };
function plaza(kit, g, out) {
  const b = new Bag();
  g.add(koi());
  g.add(beams([[[37.2, 17.6, 30.2], [-0.2, 1, -0.3], 13, 5, [0.02, 0.17, 0.3]], [[42.5, 17.6, 29.8], [0.1, 1, -0.4], 14, 5, [0.05, 0.08, 0.3]], [[48, 17.6, 29.8], [-0.1, 1, -0.4], 14, 5, [0.02, 0.15, 0.3]], [[54.6, 17.6, 30.4], [0.2, 1, -0.3], 13, 5, [0.05, 0.08, 0.3]]]));
  // 走査線のある光の幕
  const veilOf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 48, 1), glsl('varying vec2 vU; void main(){ vU = uv; vec3 p = vec3(37.6 + uv.x * 17.2, 18.4 + uv.y * 5.6, 29.7 + sin(uv.x * 9. + uT * .5) * .5); vec4 mv = modelViewMatrix * vec4(p, 1.); fogAt(mv); gl_Position = projectionMatrix * mv; }',
    'varying vec2 vU; void main(){ float x = vU.x * 17.2, fold = .45 + .55 * pow(.5 + .5 * sin(x * 2.3 + sin(x * .7 + uT * .4) * 2. + uT * .5), 2.), s = .55 + .45 * sin(vU.y * 230. - uT * 7.); float gl = step(.97, h1(vec2(floor(uT * 7.), floor(vU.y * 24.)))); vec3 c = mix(vec3(.05, .62, .9), vec3(.14, .2, .85), smoothstep(.1, .9, vU.y + .25 * sin(x * .5 + uT * .3))); gl_FragColor = vec4(c * fold * s * (1. + gl * 2.) * smoothstep(1., .1, vU.y) * smoothstep(0., .02, vU.y) * .24 * (1. - vFg) * (1. - uDawn), 1.); }', { side: THREE.DoubleSide }));
  veilOf.frustumCulled = false; g.add(fx(veilOf, 4));
  for (const [i, c] of [hex.cyan].entries()) { const m = fx(new THREE.Mesh(G.hoop, new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 4); g.add(m); kit.anim.push(() => { const t = U.uT.value; m.position.set(46.4, 18.5 + 0.5 * i + Math.sin(t * 0.9 + i * 2) * 0.16, 32.5); m.rotation.set(HALF + Math.sin(t * 0.5 + i) * 0.1, Math.cos(t * 0.4 + i) * 0.1, 0); m.scale.set(3.75 + i * 0.42, 3.75 + i * 0.42, 1.6); }); }
  for (const [x, z] of [[40.5, 33.5], [40.5, 36.5], [52, 33], [52, 36]]) { b.at(G.tube, '#28333d', [x, (17 + GROUND) / 2, z], [0.5, 17 - GROUND, 0.5]); b.at(G.cone, '#3a4854', [x, 17.4, z], [1.7, 0.9, 1.7], 0, [Math.PI, 0, 0]); b.at(G.torus, hex.cyan, [x, 17.7, z], [1.6, 1.6, 1.6], 0.9, [HALF, 0, 0]); }
  g.add(b.mesh());
}

// ======== 急降下 ========
function descent(kit, g) {
  for (const s of sheetsOf(kit, 'tube')) {
    g.add(fx(tubes([brink(s, 0, 0.08, 0.04), brink(s, 1, 0.08, 0.04)], hex.violet, 2.6, 0.06), 1));
    const n = 11, m = new THREE.InstancedMesh(G.hoop, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n), A = new THREE.Vector3(), B = new THREE.Vector3(), a = lin(hex.violet), c = lin('#c070ff'), z = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < n; i++) { const u = 0.03 + i / n * 0.8; A.set(...s.at(u, 0.5)); B.set(...s.at(u + 0.01, 0.5)).sub(A).normalize(); m.setMatrixAt(i, M4.compose(A.add(P3.set(0, 0.5, 0)), Q.setFromUnitVectors(z, B), S3.set(2.15, 2.15, 2.15))); m.setColorAt(i, a.clone().lerp(c, i / n)); }
    const base = m.material.color; kit.anim.push(() => base.setScalar(1.1 * (1 - 0.75 * U.uDawn.value))); m.frustumCulled = false; g.add(fx(m, 4));
  }
  const r = rng(9), a = [], c = []; for (let i = 0; i < 90; i++) { const u = r(), z = 38 + u * 26, x = 51.5 + (r() < 0.62 ? -3 - r() * 6 : 3 + r() * 5), y = 18 - u * 17; a.push(x, y, z, r()); c.push(...(i % 3 ? C.violet : [0.4, 0.3, 0.8])); }
  g.add(fx(quads({ aP: [a, 4], aC: [c, 3] }, 90, glsl('attribute vec4 aP; attribute vec3 aC; varying vec2 vU; varying vec3 vC; void main(){ vU = uv; float f = fract(uT * (.25 + aP.w * .3) + aP.w * 9.); vC = aC * sin(f * 3.14159); vec4 mv = modelViewMatrix * vec4(aP.xyz + vec3(0., -5. + f * 12. + (uv.y - .5) * (2. + aP.w * 4.), 0.), 1.); mv.x += position.x * .07; fogAt(mv); gl_Position = projectionMatrix * mv; }',
    'varying vec2 vU; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * (1. - abs(vU.x - .5) * 2.) * smoothstep(0., .8, vU.y) * smoothstep(1., .93, vU.y) * .9 * (1. - vFg) * (1. - uDawn), 1.); }')), 4));
}
// ======== 朝の庭 ========
function garden(kit, g, out) {
  const b = new Bag(), r = rng(612), leaf = ['#5f8a4a', '#7fa65a', '#4c7444', '#9bb86a'], stone = ['#9aa09a', '#b8b6aa', '#7f8782'], wood = '#5a4238', glass = [], pts = [], core = [];
  const panel = (p, s, e = [0, 0, 0]) => glass.push(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), new THREE.Vector3(...s)));
  g.add(slab(32.5, 43.98, 54.5, 80, 2.32, 'lawn', '#7fa866'), slab(44, 49, 54.6, 64.98, 2.3, 'lawn', '#7fa866'), slab(57.02, 60.4, 64.4, 79, 2.3, 'lawn', '#7fa866'), towers([[38.24, GROUND, 2.3, 67.25, 11.48, 25.5, '#8a8274'], [58.7, GROUND, 2.28, 71.7, 3.36, 14.6, '#8a8274'], [46.5, GROUND, 2.28, 59.8, 5, 10.4, '#8a8274']]));
  // 温室
  const x0 = 37.6, x1 = 46.2, z0 = 55.8, z1 = 63.2, y0 = 2.32, e = 4.5, t = 6.3, zm = (z0 + z1) / 2, xm = (x0 + x1) / 2, rise = Math.atan2(t - e, zm - z0), run = Math.hypot(t - e, zm - z0), W = '#e6ece8';
  for (let i = 0; i <= 6; i++) { const x = x0 + (x1 - x0) * i / 6; for (const z of [z0, z1]) { b.rod([x, y0, z], [x, e, z], 0.045, W); b.rod([x, e, z], [x, t, zm], 0.045, W); } if (i < 6) for (const s of [-1, 1]) panel([x + (x1 - x0) / 12, (e + t) / 2, zm + s * (zm - z0) / 2], [(x1 - x0) / 6 - 0.06, 0.02, run], [s * rise, 0, 0]); }
  for (const z of [z0, z1]) { for (const y of [y0 + 0.1, 3.4, e]) b.rod([x0, y, z], [x1, y, z], 0.045, W); panel([xm, (y0 + e) / 2, z], [x1 - x0, e - y0, 0.02]); } b.rod([x0, t, zm], [x1, t, zm], 0.07, W);
  for (const x of [x0, x1]) { for (const y of [y0 + 0.1, 3.4, e]) b.rod([x, y, z0], [x, y, z1], 0.045, W); for (const k of [0.25, 0.5, 0.75]) b.rod([x, y0, z0 + (z1 - z0) * k], [x, e + (t - e) * (1 - Math.abs(k - 0.5) * 2), z0 + (z1 - z0) * k], 0.04, W); panel([x, (y0 + e) / 2, zm], [0.02, e - y0, z1 - z0]); }
  for (let i = 0; i < 5; i++) for (const z of [57.2, 59.5, 61.8]) { const x = 38.6 + i * 1.65; b.at(G.box, '#b07a52', [x, 2.6, z], [1.3, 0.5, 1]); for (let k = 0; k < 4; k++) { const h = 0.5 + r() * 1.1, X = x + (r() - 0.5) * 0.9, Z = z + (r() - 0.5) * 0.7; b.rod([X, 2.8, Z], [X, 2.8 + h, Z], 0.03, '#4c6a3c'); b.at(G.nub, leaf[k], [X, 2.9 + h, Z], [0.34, 0.3, 0.34]); if (k < 2) b.at(G.nub, ['#ff6a86', '#ffd24a', '#ffffff', '#ff8a3c'][Math.floor(r() * 4)], [X + 0.16, 3.1 + h, Z + 0.16], [0.13, 0.12, 0.13], 0.5); } }
  for (const x of [39.6, 42, 44.4]) { b.at(G.bit, '#ffdca0', [x, 4.8, zm], [0.16, 0.16, 0.16], 3); out.halo.add(x, 4.8, zm + 1, 4, [0.6, 0.36, 0.15]); }
  // 桜。大きい木はゴールの左奥、小さい木は右奥の角
  const grow = (p, d, l, w, m, k, n) => {
    const q = p.map((v, i) => v + d[i] * l); b.rod(p, q, w, wood);
    if (!m) { core.push([q[0], q[1], q[2], 0.5 * k, r() * 6, 0.34 * k]); for (let i = 0; i < n; i++) { const R = k * (0.46 + 0.54 * Math.sqrt(r())), a = r() * 6.3, h = r() * 2 - 1, c = Math.sqrt(1 - h * h); const s = 0.055 + r() * 0.065; pts.push([q[0] + R * c * Math.cos(a), q[1] + R * h * 0.72, q[2] + R * c * Math.sin(a), s, r() * 6, s, Math.min(1, Math.max(0, 0.22 + 0.45 * R / k + 0.38 * h + 0.2 * r()))]); } return; }
    for (let i = 0; i < 3; i++) { const a = r() * 6.3, f = [d[0] + Math.cos(a) * 0.75, d[1] * 0.7 + 0.25, d[2] + Math.sin(a) * 0.75], L = Math.hypot(...f); grow(q, f.map((v) => v / L), l * 0.72, w * 0.62, m - 1, k, n); }
  };
  for (const [x, z, k, n] of [[42.4, 77, 1, 130], [58.9, 66, 0.62, 84]]) { const p = [x + 0.3 * k, 2.3 + 2 * k, z - 0.2 * k]; b.rod([x, 2.3, z], p, 0.3 * k, wood); for (const a of [0.3, 1.8, 3.4, 5]) grow(p, [Math.cos(a) * 0.62, 0.72, Math.sin(a) * 0.62], 1.4 * k, 0.16 * k, 2, k, n); }
  const petal = new THREE.TetrahedronGeometry(1.25, 0), up = petal.attributes.position.clone(); for (let i = 0; i < up.count; i++) up.setXYZ(i, up.getX(i) * 0.4, 1, up.getZ(i) * 0.4); petal.setAttribute('normal', up);
  const bloom = Object.assign(many(new Bag().at(petal, '#ffffff', [0, 0, 0], [1, 0.75, 1], 0.26), pts, { roughness: 0.9 }), { castShadow: false }), lo = lin('#d84c78'), hi = lin('#ffc6d4'); pts.forEach((v, i) => bloom.setColorAt(i, lo.clone().lerp(hi, v[6]))); g.add(bloom);
  g.add(many(new Bag().at(G.bit, '#e67f9c', [0, 0, 0], [1, 1, 1], 0.3), core, { roughness: 0.9 }));
  // 竹・池・石灯籠・盆栽・草花
  for (let i = 0; i < 26; i++) { const x = 33.4 + r() * 5, z = 65 + r() * 14, h = 4 + r() * 2.6, lx = (r() - 0.5) * 0.9, lz = (r() - 0.5) * 0.9; b.rod([x, 2.3, z], [x + lx, 2.3 + h, z + lz], 0.075, i % 3 ? '#8fae4e' : '#b4bd5c'); for (let k = 0; k < 7; k++) { const v = 0.45 + k * 0.085; b.at(G.chip, leaf[k % 4], [x + lx * v + (r() - 0.5) * 0.9, 2.3 + h * v, z + lz * v + (r() - 0.5) * 0.9], [0.4, 0.05, 0.13], 0, [0.4, r() * 6, 0.3]); } }
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-HALF).scale(2.1, 1, 2.6).translate(41, 2.36, 70), surface('pond')); pond.receiveShadow = true; g.add(pond);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.6 + (i % 4) * 0.36, X = 41 + Math.cos(a) * q, Z = 70 + Math.sin(a) * q * 1.25, R = 0.2 + r() * 0.16; b.at(G.tube, leaf[i % 4], [X, 2.385, Z], [R, 0.02, R]); if (i % 4 === 1) { b.at(G.bit, '#ffc2d2', [X, 2.46, Z], [0.14, 0.1, 0.14], 0.3); b.at(G.bit, '#ffe9a0', [X, 2.53, Z], [0.06, 0.06, 0.06], 0.4); } }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, q = 0.16 + r() * 0.24; b.at(G.nub, stone[i % 3], [41 + Math.cos(a) * 2.25, 2.36, 70 + Math.sin(a) * 2.8], [q * 1.3, q, q * 1.2], 0, [0, a, 0]); }
  for (let i = 0; i < 9; i++) out.puffs.add(39.8 + r() * 2.4, 2.5, 68.6 + r() * 2.8, 1.4, 2.4, i / 9, [0.95, 0.82, 0.8], 0.16);
  for (const [x, z, k] of [[43.2, 74.2, 1], [43.3, 66.4, 0.9], [58.6, 75, 0.7]]) { const st = '#a8a69a', y = 2.3; b.at(G.tube, st, [x, y + 0.5 * k, z], [0.16 * k, k, 0.16 * k]); b.at(G.box, st, [x, y + 1.1 * k, z], [0.62 * k, 0.12 * k, 0.62 * k]); b.at(G.box, '#ffcf80', [x, y + 1.36 * k, z], [0.4 * k, 0.4 * k, 0.4 * k], 1.6); b.at(G.cone, st, [x, y + 1.75 * k, z], [0.6 * k, 0.4 * k, 0.6 * k]); b.at(G.nub, st, [x, y + 2 * k, z], [0.12 * k, 0.14 * k, 0.12 * k]); out.halo.add(x, y + 1.36 * k, z + 0.3, 2.4 * k, [0.4, 0.22, 0.08]); }
  // 縁台の上の鉢と盆栽
  for (const [z, pot, lean] of [[68.4, '#3f7fc0', 1], [72.3, '#efe9dc', -1], [77.4, '#3a9a8c', 1]]) {
    const X = 58.6, y = 2.3, P = y + 0.55, S = [[0, 0.44, 0], [0.2, 0.74, 0.1], [-0.02, 1.04, 0.24], [-0.24, 1.32, 0.08], [-0.06, 1.62, -0.1]].map(([u, v, w]) => [X + u * lean, P + v, z + w]);
    for (let i = 0; i < 5; i++) b.at(G.box, i % 2 ? '#d8ae78' : '#c89a64', [X - 0.6 + i * 0.3, P, z], [0.25, 0.08, 2.1]);
    for (const v of [-0.8, 0.8]) { b.at(G.box, '#8a6238', [X, P - 0.09, z + v], [1.45, 0.1, 0.12]); for (const u of [-0.55, 0.55]) b.at(G.box, '#8a6238', [X + u, y + 0.23, z + v], [0.13, 0.46, 0.13]); }
    b.at(G.cyl, pot, [X, P + 0.21, z], [0.4, 0.3, 0.4]); b.at(G.cyl, pot, [X, P + 0.39, z], [0.5, 0.1, 0.5]); b.at(G.bit, '#86a84e', [X, P + 0.42, z], [0.42, 0.13, 0.42]);
    for (let i = 0; i < 4; i++) b.rod(S[i], S[i + 1], 0.11 - i * 0.018, '#7a5238');
    for (const [u, v, w, q] of [[0.44, 0.92, 0.24, 0.32], [-0.36, 1.14, 0.5, 0.34], [-0.52, 1.44, -0.06, 0.32], [0.2, 1.5, -0.36, 0.3], [-0.04, 1.76, -0.08, 0.38]]) {
      const c = [X + u * lean, P + v, z + w]; b.rod([X + u * lean * 0.3, c[1] - 0.14, z + w * 0.4], [c[0], c[1] - 0.05, c[2]], 0.035, '#7a5238'); b.at(G.bit, '#4f8040', c, [q, q * 0.4, q]);
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + u * 5; b.at(G.bit, k % 2 ? '#8dbb58' : '#76a84c', [c[0] + Math.cos(a) * q * 0.58, c[1] + q * 0.2, c[2] + Math.sin(a) * q * 0.58], [q * 0.44, q * 0.32, q * 0.44]); }
    }
  }
  for (let i = 0; i < 190; i++) { const right = i % 3 === 0, x = right ? 57.4 + r() * 2.6 : r() < 0.5 ? 43 + r() * 0.8 : 33 + r() * 10.6, z = right ? 65 + r() * 13.5 : 64.6 + r() * 15; if (!right && Math.hypot((x - 41) / 2.6, (z - 70) / 3.1) < 1) continue; const h = 0.16 + r() * 0.22; b.at(G.nub, leaf[i % 4], [x, 2.36, z], [0.25, 0.15, 0.25]); b.at(G.nub, ['#ff7f9a', '#ffe06a', '#ffffff', '#ff9a4a', '#c79aff'][i % 5], [x, 2.38 + h, z], [0.11, 0.09, 0.11], 0.35); }
  g.add(b.mesh());
  const pm = new THREE.InstancedMesh(G.box, pane([0.95, 0.85, 0.75], 0.6), glass.length); glass.forEach((q, i) => pm.setMatrixAt(i, q)); pm.frustumCulled = false; g.add(fx(pm, 6));
  // 散る花びら・鳥・朝の光・虹。夜は出ない
  const A = Array.from({ length: 170 * 4 }, () => r());
  g.add(fx(quads({ aR: [A, 4] }, 170, glsl('attribute vec4 aR; varying vec2 vU; varying float vK; void main(){ vU = uv - .5; float f = fract(uT * (.05 + aR.w * .05) + aR.x * 7.); vec3 p = vec3(40. + aR.x * 5. + f * (8. + aR.y * 10.), 7.4 - f * 5. + sin(f * 20. + aR.z * 9.) * .25, 75. + aR.z * 5. - f * (2. + aR.z * 8.) + cos(f * 14. + aR.y * 9.) * .5); vK = uDawn * smoothstep(0., .08, f) * smoothstep(1., .9, f); vec4 mv = modelViewMatrix * vec4(p, 1.); float a = f * 30. + aR.y * 6.; mv.xy += mat2(cos(a), -sin(a), sin(a), cos(a)) * (position.xy * vec2(.2, .2 * abs(cos(f * 40. + aR.w * 6.)) + .03)); fogAt(mv); gl_Position = projectionMatrix * mv; }',
    'varying vec2 vU; varying float vK; void main(){ gl_FragColor = vec4(1.2, .82, .88, vK * smoothstep(.5, .4, length(vU))); }', { blending: THREE.NormalBlending })), 6));
  const B = Array.from({ length: 18 * 4 }, () => r()), wing = new THREE.PlaneGeometry(1, 1, 2, 1), bird = quads({ aR: [B, 4] }, 18, glsl('attribute vec4 aR; varying float vK; void main(){ float s = position.x * 2., f = sin(uT * (7. + aR.w * 3.) + aR.x * 20.), k = fract(uT * .035 + aR.w * .12); vec3 p = vec3(30. + k * 44., 7.5 + aR.y * 3. + sin(k * 20. + aR.x * 6.) * .4, 74. - k * 10. + aR.z * 7.); p += vec3(position.y * .34 * (1. - abs(s)) - abs(s) * .12, abs(s) * f * .3, s * .62); vK = uDawn; vec4 mv = modelViewMatrix * vec4(p, 1.); fogAt(mv); gl_Position = projectionMatrix * mv; }',
    'varying float vK; void main(){ gl_FragColor = vec4(1.3, 1.22, 1.12, smoothstep(.4, .8, vK)); }', { blending: THREE.NormalBlending, side: THREE.DoubleSide }));
  bird.geometry.setAttribute('position', wing.attributes.position); bird.geometry.setAttribute('uv', wing.attributes.uv); bird.geometry.setIndex(wing.index); g.add(fx(bird, 7));
  const L = Array.from({ length: 9 }, (_, i) => [40 + i * 2.2, r(), r()]).flat();
  g.add(fx(quads({ aV: [L, 3] }, 9, glsl('attribute vec3 aV; varying vec2 vU; varying float vA; void main(){ vU = uv; vA = aV.y; vec3 d = vec3(18., 9.5, -8.); vec4 mv = modelViewMatrix * vec4(vec3(aV.x, 2.4, 63. + aV.z * 15.) + d * uv.y, 1.); vec2 v = normalize((modelViewMatrix * vec4(d, 0.)).xy); mv.xy += vec2(-v.y, v.x) * position.x * (.8 + aV.y * 1.6); vFg = 0.; gl_Position = projectionMatrix * mv; }',
    'varying vec2 vU; varying float vA; void main(){ gl_FragColor = vec4(vec3(1., .72, .42) * pow(max(0., 1. - abs(vU.x - .5) * 2.), 1.4) * smoothstep(0., .3, vU.y) * smoothstep(1., .5, vU.y) * (.12 + .05 * sin(uT * .5 + vA * 9.)) * smoothstep(.5, 1., uDawn), 1.); }')), 6));
  const bow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glsl('varying vec2 vU; void main(){ vU = position.xy; vec4 mv = modelViewMatrix * vec4(52., 2.6, 81., 1.); mv.xy += position.xy * 10.; vFg = 0.; gl_Position = projectionMatrix * mv; }',
    'varying vec2 vU; void main(){ float h = (length(vU) - .74) / .12; if (h < 0. || h > 1.) discard; vec3 c = smoothstep(vec3(.45, .15, -.25), vec3(1., .55, .15), vec3(h)) * smoothstep(vec3(1.4, 1., .6), vec3(.9, .6, .2), vec3(h)); gl_FragColor = vec4(c * sin(3.14159 * h) * .42 * smoothstep(.6, 1., uDawn) * smoothstep(-.05, .3, vU.y) * smoothstep(.8, .25, vU.x), 1.); }', { depthTest: false })); bow.frustumCulled = false; g.add(fx(bow, 8));
}
const MORE = [alley, plaza, descent, garden];

// ======== 場面 ========
const sheetsOf = (kit, name) => kit.lv.sheets.filter((s) => (s.skin || s.mat) === name);
// 曲面の縁から外へ out、上へ up ずらした線
const brink = (s, v, out = 0.1, up = 0.02, n = 90) => Array.from({ length: n + 1 }, (_, i) => { const a = s.at(i / n, v), b = s.at(i / n, 1 - v), dx = a[0] - b[0], dz = a[2] - b[2], l = Math.hypot(dx, dz) || 1; return [a[0] + dx / l * out, a[1] + up, a[2] + dz / l * out]; });
const hang = (out, b, p, y0, k = 1) => { out.signs.push(p); if (y0 !== undefined) frame(b, p, y0); lights.push({ x: p.x, y: p.y, z: p.z, w: p.w, h: p.h, c: p.a.map((v) => v * k), st: 1 }); out.halo.add(p.x + Math.sin(p.yaw) * 0.5, p.y, p.z + Math.cos(p.yaw) * 0.5, Math.max(p.w, p.h) * 1.7, p.a.map((v) => v * 0.07)); };

function roof(kit, g, out) {
  const b = new Bag(), H = Math.PI / 2;
  g.add(slab(-8.6, 0, -7.2, 6.6, 20.9, 'main', '#5d7082'), slab(0, 11.6, -7.2, -0.05, 20.9, 'main', '#5d7082'));
  hang(out, b, plate(false, 0, 3.9, 24.5, -1.3, 0, 5.6, 1.4, C.orange, C.cyan), 20.9);
  hang(out, b, plate(false, 7, -1.3, 24.1, 3.1, H, 4.6, 1.15, C.cyan, C.pink), 20.9);
  hang(out, b, plate(true, 0, -1.35, 23.9, 6.0, H, 0.95, 3.7, C.pink, C.amber), 20.9);
  hang(out, b, plate(false, 0, 6.2, 27, -6.8, 0, 6.4, 3.6, C.violet, C.cyan, 1, 1), 20.9, 0.7);
  for (const [z, y, r, c] of [[-0.62, 21.2, 0.13, '#8b4a34'], [-0.95, 21.14, 0.08, '#6e7f88']]) { b.rod([-0.7 + z * 0.4, y, z], [11.2, y, z], r, c); for (let x = 1; x < 11; x += 2.4) b.at(G.box, '#39454d', [x, 21, z], [0.16, 0.24, 0.36]); }
  for (const [x, y, r, c] of [[-0.55, 21.2, 0.13, '#8b4a34'], [-0.86, 21.14, 0.08, '#6e7f88']]) { b.rod([x, y, -0.8], [x, y, 6.4], r, c); for (let z = 0.4; z < 6; z += 1.9) b.at(G.box, '#39454d', [x, 21, z], [0.36, 0.24, 0.16]); }
  // 細道を支える看板の段
  for (const [i, y, a, c] of [[1, 18.95, C.amber, C.pink], [3, 17.5, C.cyan, C.amber], [6, 16.05, C.pink, C.teal]]) hang(out, b, plate(false, i, 13.8, y, 4.4, 0, 5, 1.25, a, c), 9);
  for (const [i, y, a, c] of [[4, 18.45, C.violet, C.cyan], [2, 17, C.orange, C.cyan], [0, 15.55, C.teal, C.pink]]) hang(out, b, plate(false, i, 19.4, y, 8.7, H, 5, 1.25, a, c), 9);
  g.add(b.mesh());
  for (const s of sheetsOf(kit, 'sign')) { const m = tubes([brink(s, 0), brink(s, 1)], hex.violet, 2.4, 0.06); g.add(fx(m, 1)); }
}

function stands(kit, g, out) {
  const b = new Bag();
  for (const [y, z] of [[19.27, 14], [21.3, 29]]) {
    b.at(G.cyl, '#2c3842', [17.5, (y - 0.6 + GROUND) / 2, z], [0.75, y - 0.6 - GROUND, 0.75]);
    b.at(G.cone, '#33424d', [17.5, y - 1.1, z], [2.1, 1.2, 2.1], 0, [Math.PI, 0, 0]);
    for (const d of [2, 3.4, 4.8]) b.at(G.torus, hex.amber, [17.5, y - d, z], [1.3, 1.3, 1.3], 0.7, [Math.PI / 2, 0, 0]);
    out.halo.add(17.5, y - 3, z, 4.6, [0.11, 0.065, 0.012]);
    for (let i = 0; i < 6; i++) b.at(G.box, i % 2 ? '#f2b033' : '#20272d', [20.06, y - 0.12, z - 1.67 + i * 0.67], [0.1, 0.16, 0.6], i % 2 ? 1.2 : 0);
  }
  hang(out, b, plate(false, 2, 15.65, 21.15, 12.1, 0, 1.3, 0.36, C.amber, C.cyan), 19.27);
  hang(out, b, plate(false, 6, 17.4, 23.3, 27.05, 0, 3, 0.8, C.teal, C.pink), 21.3);
  g.add(b.mesh());
}

function highway(kit, g, out) {
  const b = new Bag();
  for (const s of sheetsOf(kit, 'road')) {
    g.add(fx(tubes([brink(s, 0, 0.16, 0.05), brink(s, 1, 0.16, 0.05)], hex.teal, 1.7, 0.055), 1));
    for (let u = 0.08; u < 0.98; u += 0.19) {
      const p = s.at(u, 0), q = s.at(u, 1), [a, c] = p[0] + p[2] < q[0] + q[2] ? [p, q] : [q, p], dx = c[0] - a[0], dz = c[2] - a[2], l = Math.hypot(dx, dz), x = a[0] - dx / l * 0.35, z = a[2] - dz / l * 0.35, y = a[1];
      b.rod([x, y - 0.3, z], [x, y + 2.5, z], 0.055, '#51616c'); b.rod([x, y + 2.5, z], [x + dx / l * 1.1, y + 2.75, z + dz / l * 1.1], 0.04, '#51616c');
      b.at(G.box, '#ffb35a', [x + dx / l * 1.1, y + 2.7, z + dz / l * 1.1], [0.34, 0.07, 0.34], 2.6); out.halo.add(x + dx / l * 1.1, y + 2.6, z + dz / l * 1.1, 2.6, [0.34, 0.17, 0.03]);
      lights.push({ x: x + dx / l * 1.1, y: y + 2.6, z: z + dz / l * 1.1, w: 0.5, h: 0.6, c: [1.1, 0.55, 0.1], st: 1 });
    }
    for (let u = 0.06; u < 0.97; u += 0.115) { const c = s.at(u, 0.5); b.at(G.cyl, '#36434d', [c[0], (c[1] - 0.5 + GROUND) / 2, c[2]], [0.45, c[1] - 0.5 - GROUND, 0.45]); b.at(G.box, '#3f4e59', [c[0], c[1] - 0.62, c[2]], [2.3, 0.4, 2.3], 0, [0, 0.4, 0]); }
  }
  hang(out, b, plate(false, 7, 0.6, 22.4, 35, Math.PI / 2, 10, 3.2, C.pink, C.violet, 1.1, 1), 6, 0.5);
  hang(out, b, plate(false, 2, 11, 21.2, 27.2, 0, 6.4, 1.9, C.amber, C.red, 1), 6, 0.4);
  hang(out, b, plate(false, 0, 4.2, 13.6, 43.4, 0, 6.6, 2.5, C.pink, C.violet, 1.15, 1), 6, 0.5); hang(out, b, plate(false, 5, 15.6, 13.2, 43.6, 0, 4.6, 1.5, C.amber, C.orange, 1.1), 6, 0.4);
  g.add(b.mesh());
}

// ======== 光と空気 ========
let D = 0, wait = 0, was = null, stage = null;
const AIR = [[5, 3, '#0f3442', '#ff4a7a', 0.7], [17, 9, '#24184c', '#9a5cff', 0.9], [20, 22, '#0d3550', '#ffb04a', 0.7], [6, 35, '#1c1c46', '#8a90ff', 0.7], [18, 40.5, '#2a1a40', '#ff86b0', 0.7], [33, 40.5, '#3a2430', '#ff7a2c', 1.2], [41.5, 40.5, '#1c3a44', '#ffd0a0', 0.8], [46, 33, '#10264e', '#2f9cff', 1.1], [51, 47, '#221650', '#a060ff', 1]].map(([x, z, a, b, k]) => [x, z, lin(a), lin(b), k]);
const c0 = new THREE.Color(), c1 = new THREE.Color(), inv = new THREE.Matrix4(), DAWN = lin('#eeb6ac'), LILAC = lin('#7a5f94'), SUN = [lin('#a9d6e6'), lin('#ffb27a')], WARM = lin('#ffd9b0');
function glimmer(dt, b, jump) {
  wait -= dt;
  if (jump || wait <= 0) {
    wait = 0.25; const now = U.uT.value;
    for (const l of lights) { const dx = l.x - b.x, dy = l.y - b.y, dz = l.z - b.z; l.s = (l.t !== undefined && Math.abs(now - l.t) > 1) || dy < -0.6 || dy > 11 ? 0 : (l.w * l.h + 0.6) / (1 + 0.05 * (dx * dx + dz * dz) + 0.03 * dy * dy) * (dx + dz > 5 ? 0.1 : 1); }
    const keep = new Set(lights.filter((l) => l.s > 0.02).sort((p, q) => q.s - p.s).slice(0, NP));
    for (const s of slots) { s.on = keep.delete(s.l); }
    for (const s of slots) if (!s.on && keep.size && (jump || s.k < 0.03)) { [s.l] = keep; keep.delete(s.l); s.on = true; s.k = jump ? 1 : 0; }
  }
  slots.forEach((s, i) => {
    s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * 4); const l = s.l; if (!l) { U.uC.value[i].set(0, 0, 0, 1); return; }
    U.uP.value[i].set(l.x, l.y, l.z, l.w * 0.5); U.uC.value[i].set(l.c[0] * s.k * 1.4, l.c[1] * s.k * 1.4, l.c[2] * s.k * 1.4, Math.max(0.12, l.h * 0.5));
  });
}
function mood(t, w, { sun, fill, rim, haze, bloom, scene, camera, dt }) {
  const b = w.ball, aim = b.x > 43 ? ss(44, 62, b.z) : 0, jump = !was || Math.hypot(b.x - was[0], b.z - was[1]) > 4; was = [b.x, b.z];
  D = jump ? aim : D + (aim - D) * Math.min(1, dt * 2.2);
  U.uT.value = t; U.uDawn.value = D; U.uRain.value = 1 - ss(0.15, 0.7, D); U.uBall.value.set(b.x, b.y, b.z);
  if (stage) U.uCam.value.copy(camera.position).applyMatrix4(inv.copy(stage.matrixWorld).invert());
  let sum = 0, k = 0; c0.setRGB(0, 0, 0); c1.setRGB(0, 0, 0);
  for (const [x, z, a, c, s] of AIR) { const d = (x - b.x) ** 2 + (z - b.z) ** 2 + 4, q = 1 / (d * d); sum += q; k += s * q; c0.r += a.r * q; c0.g += a.g * q; c0.b += a.b * q; c1.r += c.r * q; c1.g += c.g * q; c1.b += c.b * q; }
  haze.color.copy(c0.multiplyScalar(1 / sum)).lerp(LILAC, ss(0, 0.5, D)).lerp(DAWN, ss(0.35, 1, D)); U.uHaze.value.copy(haze.color);
  rim.color.copy(c1.multiplyScalar(1 / sum)).lerp(WARM, D); rim.intensity = (k / sum) * 1.25 * (1 - D) + 1.1 * D;
  sun.color.copy(SUN[0]).lerp(SUN[1], D); sun.intensity = 1.8 + 4.6 * D; sun.position.set(-18 + 54 * D, 44 - 29 * D, 10 - 26 * D);
  fill.intensity = 0.35 + 0.1 * D; scene.environmentIntensity = 0.6 + 0.12 * D; bloom.strength = 0.55 - 0.15 * D;
  glimmer(dt, b, jump);
}

function sky(g, W, H, r, glow) {
  const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#0a1c2a'); a.addColorStop(0.35, '#123a48'); a.addColorStop(0.62, '#2a2348'); a.addColorStop(1, '#05080e'); g.fillStyle = a; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) glow(r() * W, H * (0.3 + r() * 0.5), 160 + r() * 240, ['255,60,120', '40,190,220', '255,140,40'][i % 3], 0.2, 0.6);
  for (let i = 0; i < 46; i++) { const w = 26 + r() * 60, x = r() * W, y = H * (0.18 + r() * 0.5); g.fillStyle = ['#08131c', '#0b1a24', '#101624'][i % 3]; g.fillRect(x, y, w, H - y); for (let v = y + 8; v < H; v += 9) for (let u = x + 4; u < x + w - 5; u += 7) if (r() < 0.22) { g.fillStyle = r() < 0.6 ? 'rgba(255,190,110,.55)' : 'rgba(120,220,240,.5)'; g.fillRect(u, v, 3, 4); } }
  for (let i = 0; i < 70; i++) { const c = ['255,60,120', '60,210,255', '255,150,40', '255,70,40', '40,240,180'][i % 5], x = r() * W, y = H * (0.25 + r() * 0.65), h = 14 + r() * 50; g.fillStyle = `rgba(${c},.9)`; if (i % 3) g.fillRect(x, y, 5, h); else g.fillRect(x, y, h, 5); glow(x, y + h / 2, 46, c, 0.34); }
}

export default {
  ground: GROUND, dust: [-0.15, 0.035, '#8fd0e6'], trim: null, thick: 0.16,
  floor: { main: ['#74879a', '#5f7184'], bed: ['#6b8794', '#56707e'], table: ['#8f847c', '#766c66'], cloth: ['#8fb4e0', '#7596c8'], lawn: ['#7f9a6a', '#6d885b'], straw: ['#d9c9a0', '#c7b58a'], wall: ['#8796a0', '#7d8b95'] },
  skirt: (w) => (['bed', 'cloth'].includes(w.cell?.mat) ? 0.5 : Infinity),
  mat: surface, side: edge, rails: railing,
  paint: (s) => ({ sign: '#3a4650', road: '#5a6670', tube: '#101820', straw: '#d9c9a0' })[s.skin || s.mat] ?? '#74879a',
  mover: (m, kit) => (m.skin === 'taxi' ? taxi(m, kit) : m.skin === 'robo' ? robo(m, kit) : m.skin === 'holo' ? holoDisc(m, kit) : null),
  float(f, { anim }) {
    const p = new Puffs(), r = rng(31), g = new THREE.Group(), rings = [];
    for (let i = 0; i < 28; i++) p.add(40.5 + r() * 2, 12.5, 39.5 + r() * 2, 1.5, 7.4, i / 28, i % 3 ? [0.95, 0.92, 0.88] : [1, 0.78, 0.55], 0.28);
    const geo = new THREE.TorusGeometry(1, 0.022, 6, 40).rotateX(Math.PI / 2), mat = new THREE.MeshBasicMaterial({ color: lin('#ffc890').multiplyScalar(0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 7; i++) { const m = fx(new THREE.Mesh(geo, mat), 4); rings.push(m); g.add(m); }
    anim.push(() => rings.forEach((m, i) => { const k = (U.uT.value * 0.22 + i / 7) % 1; m.position.set(41.5, 12.9 + k * 6.8, 40.5); m.scale.setScalar(Math.max(0.001, 1.3 * Math.sin(k * Math.PI) ** 0.4)); }));
    g.add(p.mesh()); return g;
  },
  sky, mood,
  build(kit) {
    for (let i = lights.length; i--;) if (lights[i].st || (lights[i].t !== undefined && U.uT.value - lights[i].t > 1)) lights.splice(i, 1);
    slots.forEach((s) => { s.l = null; s.k = 0; s.on = false; }); D = 0; was = null; stage = kit.base;
    const g = new THREE.Group(), out = { signs: [], halo: new Halo(), puffs: new Puffs() }; kit.group.add(g);
    g.add(...city(out), ...traffic(kit.anim), streets(), veil());
    for (const f of [roof, stands, highway, ...MORE]) f(kit, g, out);
    g.add(signMesh(out.signs), out.halo.mesh()); if (out.puffs.a.length) { const leaves = out.puffs.mesh(); leaves.castShadow = false; g.add(leaves); }
    kit.fixed.add(rain(1700, [30, 22, 30], 1.6, 0.026, 0.62, 26), rain(1700, [60, 40, 60], 1.5, 0.036, 0.34, 20));
  },
};
