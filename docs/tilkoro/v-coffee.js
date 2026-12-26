// 赤いコーヒーの実の一日。崖の朝から夜の家の前まで、道の下はひと続きの大地。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { kiji } from 'tilkoro/kiji.js';
import { canvasTex, rng, shade } from 'tilkoro/scene.js';

const stage = () => globalThis.KatamukiStages.find((s) => s.id === 'coffee');
const V3 = THREE.Vector3, C = (h) => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---- 質感。色のむら・細かい凹凸・粗さのむらを、材質の種類ごとに足す ----
// 0 ふつう 1 毛 2 布 3 肌 4 岩 5 木 6 編み 7 焼き物 8 草屋根 9 豆 10 土 11 大地（草・土・崖を色と傾きで分ける）
let MK = 0;
const GLSL = `
varying vec3 vTP; varying float vTK; varying float vTN; uniform float uTK;
float sd(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
float th(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float tn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(th(i), th(i + vec3(1,0,0)), f.x), mix(th(i + vec3(0,1,0)), th(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(th(i + vec3(0,0,1)), th(i + vec3(1,0,1)), f.x), mix(th(i + vec3(0,1,1)), th(i + vec3(1,1,1)), f.x), f.y), f.z); }
void surf(vec3 p, float k, vec3 c, out vec3 m, out float h, out float ro){
  float a = tn(p * 1.3), b = tn(p * 6.0), g = tn(p * 17.0); m = vec3(0.86 + 0.24 * a + 0.08 * (b - 0.5)); h = 0.006 * b; ro = 0.75 + 0.4 * a;
  if (k > 11.5) { float g1 = tn(p * 5.0), g2 = tn(p * 19.0), cr = 1.0 - smoothstep(0.0, 0.07, abs(tn(p * vec3(1.6, 3.4, 1.6) + a) - 0.5)), cr2 = 1.0 - smoothstep(0.0, 0.09, abs(tn(p * vec3(5.0, 2.0, 5.0)) - 0.5));
    float lum = dot(c, vec3(0.3, 0.6, 0.1));
    m = vec3(0.7 + 0.34 * g1 + 0.22 * (g2 - 0.5) + 0.22 * (b - 0.5) + 0.3 * step(0.76, g)) * (1.0 - 0.45 * cr - 0.2 * cr2); h = 0.035 * g1 + 0.012 * g2 - 0.035 * cr - 0.012 * cr2; ro = mix(0.3, 1.05, smoothstep(0.025, 0.11, lum)); }
  else if (k > 10.5) {
    float big = tn(p * 0.35), mid = tn(p * 1.7);
    if (vTN < 0.6) { float yy = p.y * 1.5 + tn(p * 0.45) * 0.9, band = th(vec3(floor(yy), 3.0, 7.0)), lip = smoothstep(0.5, 0.86, fract(yy)) * (1.0 - smoothstep(0.86, 1.0, fract(yy))), cr = tn(p * 2.6);
      m = vec3(0.62 + 0.45 * band + 0.1 * (cr - 0.5) + 0.08 * (b - 0.5) + 0.3 * lip - 0.3 * smoothstep(0.25, 0.08, fract(yy)) * smoothstep(0.0, 0.08, fract(yy))) * mix(vec3(1.14, 0.88, 0.72), vec3(1.02, 1.0, 0.96), th(vec3(floor(yy), 1.0, 2.0)));
      m *= 0.86 + 0.18 * tn(p * 5.0) + 0.1 * tn(p * 14.0); h = 0.09 * lip + 0.03 * cr + 0.012 * b; ro = 1.0; }
    else { float bl = tn(p * vec3(13.0, 3.0, 13.0)), pb = smoothstep(0.66, 0.74, tn(p * 7.0)), gw = smoothstep(0.9, 1.14, c.g / max(c.r, 0.001) + 0.3 * (tn(p * 2.3) - 0.5));
      gw = smoothstep(0.3, 0.7, gw + 1.1 * (tn(p * 0.8) - 0.5) + 0.7 * (tn(p * 3.1) - 0.5));
      float straw = smoothstep(0.5, 0.7, tn(p * 0.55 + 7.3) * 0.65 + tn(p * 3.0) * 0.35);
      vec3 gm = vec3(0.42 + 0.6 * bl + 0.3 * mid + 0.2 * g) * mix(vec3(1.34, 1.04, 0.62), vec3(0.88, 0.98, 0.94), smoothstep(0.3, 0.7, big));
      gm = mix(gm, vec3(0.45 + 0.75 * bl + 0.2 * mid + 0.2 * g) * vec3(1.9, 1.28, 0.9), straw * 0.8);
      vec3 em = vec3(0.78 + 0.16 * mid + 0.14 * (g - 0.5) + 0.12 * b + 0.12 * pb) * mix(vec3(1.02, 0.96, 0.92), vec3(0.96, 1.0, 1.0), big);
      m = mix(em, gm, gw); h = mix(0.008 * pb + 0.004 * b + 0.008 * mid, 0.045 * bl + 0.03 * mid, gw); ro = 0.95;
      // 干し場の土: 踏み固めた道、荒い土、小石、草の生えぎわ
      float yard = smoothstep(-13.0, -16.0, p.x) * smoothstep(-21.0, -26.0, p.z) * step(-62.0, p.x) * step(-64.0, p.z) * step(p.y, 2.7);
      if (yard > 0.0) {
        vec2 q = p.xz + (vec2(tn(p * 0.6), tn(p * 0.6 + 11.0)) - 0.5) * 1.6;
        float d = min(min(min(sd(q, vec2(-23.8, -29.8), vec2(-29.5, -33.0)), sd(q, vec2(-29.5, -33.0), vec2(-31.5, -37.0))), min(sd(q, vec2(-31.5, -37.0), vec2(-37.5, -42.5)), sd(q, vec2(-37.5, -42.5), vec2(-37.5, -45.5)))), sd(q, vec2(-37.5, -45.5), vec2(-42.0, -50.0)));
        d = min(d, 0.55 + min(min(sd(q, vec2(-31.5, -37.0), vec2(-24.5, -39.5)), sd(q, vec2(-35.0, -39.5), vec2(-38.5, -30.0))), min(sd(q, vec2(-33.0, -38.0), vec2(-27.0, -46.5)), sd(q, vec2(-37.5, -45.0), vec2(-46.0, -37.0)))));
        d += (tn(p * 1.9) - 0.5) * 0.9;
        float path = 1.0 - smoothstep(0.7, 1.6, d);
        float n1 = tn(p * 0.42 + 3.1) * 0.62 + tn(p * 1.5) * 0.38;
        float tuftn = tn(p * 7.5) * 0.6 + tn(p * 18.0) * 0.4;
        float weed = smoothstep(0.47, 0.6, n1 + (tn(p * 4.2) - 0.5) * 0.3) * smoothstep(1.3, 2.4, d);
        float st1 = smoothstep(0.69, 0.74, tn(p * 4.6 + 1.7)), st2 = smoothstep(0.7, 0.76, tn(p * 11.0 + 5.0));
        float damp = smoothstep(0.42, 0.68, tn(p * 0.8 + 9.0));
        vec3 soil = vec3(0.7 + 0.26 * mid + 0.3 * (g - 0.5) + 0.2 * (b - 0.5)) * mix(vec3(1.0, 0.98, 0.96), vec3(0.66, 0.56, 0.52), damp);
        soil *= 1.0 + 0.6 * st1 * (1.0 - 0.6 * path) + 0.45 * st2;
        soil *= 1.0 - 0.28 * smoothstep(0.62, 0.74, tn(p * 4.6 + vec3(1.76, 1.7, 1.7)));
        vec3 tr_ = vec3(1.14 + 0.07 * (b - 0.5) + 0.06 * (g - 0.5) + 0.08 * tn(p * 2.6)) * vec3(1.02, 1.04, 1.06);
        tr_ *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.16, abs(d - 0.45))) - 0.14 * (1.0 - smoothstep(0.0, 0.3, abs(d - 1.45)));
        vec3 wm = mix(vec3(0.34, 0.62, 0.42), vec3(1.2, 1.36, 0.6), smoothstep(0.3, 0.72, tuftn));
        vec3 dry = vec3(1.12, 1.3, 0.85) * (0.5 + 0.9 * tuftn);
        wm = mix(wm, dry, smoothstep(0.45, 0.65, tn(p * 1.1 + 2.0)));
        vec3 ym = mix(soil, tr_, path); ym = mix(ym, wm, weed);
        m = mix(m, ym, yard);
        h = mix(h, 0.014 * st1 + 0.006 * st2 + (1.0 - path) * 0.012 * mid + weed * 0.05 * tuftn, yard);
      } }
  } else if (k > 9.5) { float pb = smoothstep(0.62, 0.72, tn(p * 9.0)); m = vec3(0.86 + 0.18 * a + 0.1 * (b - 0.5) + 0.16 * pb); h = 0.018 * b + 0.018 * pb; ro = 1.0; }
  else if (k > 8.5) { float q = tn(p * 11.0); m = vec3(0.6 + 0.8 * q) * mix(vec3(1.15, 0.9, 0.8), vec3(1.0), a); h = 0.01 * q; ro = 0.35 + 1.2 * b; }
  else if (k > 7.5) { float q = tn(p * vec3(14.0, 2.2, 14.0)); m = vec3(0.45 + 1.0 * q + 0.2 * (a - 0.5)) * (0.86 + 0.14 * step(0.3, fract(p.y * 4.0))); h = 0.06 * q; ro = 1.0; }
  else if (k > 6.5) { float ring = sin(p.y * 38.0 + a * 4.0); m = vec3(0.7 + 0.55 * tn(p * 3.5) + 0.06 * ring + 0.2 * (g - 0.5)); h = 0.008 * b + 0.002 * ring; ro = 0.6 + 0.9 * b; }
  else if (k > 5.5) { float u = sin((p.x + p.z) * 24.0), v = sin((p.x - p.z) * 24.0 + p.y * 30.0), w = u * v; m = vec3(0.72 + 0.4 * smoothstep(-0.35, 0.35, w) + 0.25 * (a - 0.5)); h = 0.02 * abs(w); ro = 0.9; }
  else if (k > 4.5) { float q = tn(p * vec3(12.0, 1.6, 12.0)), q2 = tn(p * vec3(2.0, 12.0, 2.0)); float gr = mix(q, q2, 0.4); m = vec3(0.55 + 0.9 * gr + 0.15 * (b - 0.5)); h = 0.03 * gr; ro = 0.85 + 0.3 * q; }
  else if (k > 3.5) { float n1 = tn(p * 2.2); m = vec3(0.58 + 0.6 * n1 + 0.3 * (b - 0.5) + 0.3 * step(0.74, g)) * mix(vec3(1.0), vec3(0.82, 1.08, 0.72), smoothstep(0.62, 0.75, a)); h = 0.09 * n1 + 0.035 * b; ro = 0.9 + 0.2 * g; }
  else if (k > 2.5) { m = vec3(0.95 + 0.1 * b); h = 0.001 * g; ro = 0.7; }
  else if (k > 1.5) { float w = sin(p.x * 48.0 + p.y * 48.0) * sin(p.z * 48.0 - p.y * 48.0); m = vec3(0.82 + 0.1 * w + 0.28 * tn(p * 4.0)); h = 0.004 * w + 0.025 * tn(p * vec3(6.0, 2.0, 6.0)); ro = 1.2; }
  else if (k > 0.5) { float q = tn(p * vec3(5.0, 17.0, 17.0)), t = tn(p * 5.0); m = vec3(0.66 + 0.42 * q + 0.3 * t); h = 0.03 * q + 0.03 * t; ro = 1.15; }
}
`;
function tex(mat, kind = -1) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTK = { value: kind };
    sh.vertexShader = 'attribute float mk; varying vec3 vTP; varying float vTK; varying float vTN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTP = transformed; vTK = mk; vTN = normal.y;
      #ifdef USE_INSTANCING
      vTP += instanceMatrix[3].xyz;
      #endif`);
    sh.fragmentShader = GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 tm; float thh, tr; surf(vTP, uTK < -0.5 ? floor(vTK + 0.5) : uTK, diffuseColor.rgb, tm, thh, tr); diffuseColor.rgb *= tm;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor * tr, 0.08, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
        normal = normalize(abs(det) * normal - sign(det) * (clamp(dFdx(thh), -0.012, 0.012) * r1 + clamp(dFdy(thh), -0.012, 0.012) * r2)); }`);
  };
  mat.customProgramCacheKey = () => 'coffee-tex' + kind;
  return mat;
}

// ---- 形の道具。色は頂点に塗り、まとめて 1 つの mesh にする ----
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
function at(geo, color, pos = [0, 0, 0], rot, scale, jit = 0.06, r) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (scale) g.scale(...(typeof scale === 'number' ? [scale, scale, scale] : scale));
  if (rot) g.applyQuaternion(Q.setFromEuler(E.set(rot[0], rot[1], rot[2])));
  g.translate(pos[0], pos[1], pos[2]);
  const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3), k = r ? 1 + (r() - 0.5) * jit * 2 : 1;
  for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('mk', new THREE.BufferAttribute(new Float32Array(n).fill(MK), 1));
  if (!g.attributes.kEdge) g.setAttribute('kEdge', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
const G = {};
const ball_ = (s = 9, t = 6) => (G['b' + s + t] ||= new THREE.SphereGeometry(1, s, t));
const cylG = (a, b, s = 8, open = false) => new THREE.CylinderGeometry(a, b, 1, s, 1, open);
const boxG = () => (G.box ||= new THREE.BoxGeometry(1, 1, 1));
const coneG = (s = 10) => (G['c' + s] ||= new THREE.ConeGeometry(1, 1, s));
function stick(a, b, r, color, s = 6, r2 = r) {
  const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  const g = cylG(r2, r, s, r < 0.2); g.scale(1, l, 1); g.applyQuaternion(Q.setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
  return at(g, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
}
let PAINT, GLOSS;
const paint = () => (PAINT ||= tex(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide })));
const gloss = () => (GLOSS ||= tex(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15 })));
// 大きなまとまりは影を落とさず、描く三角を抑える
const solid = (parts, mat, cast = true) => {
  const one = (list) => { const m = shade(new THREE.Mesh(mergeGeometries(list), mat || paint())); m.castShadow = cast && m.geometry.attributes.position.count <= 45000; return m; };
  if (parts.reduce((n, g) => n + g.attributes.position.count, 0) < 12000) return one(parts);
  // 広く散らばる部品は区画ごとに分けて、画面の外と遠くを描かない
  const cells = new Map();
  for (const g of parts) { g.computeBoundingBox(); const b = g.boundingBox, k = Math.floor((b.min.x + b.max.x) / 36) + ',' + Math.floor((b.min.z + b.max.z) / 36); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g); }
  if (cells.size === 1) return one(parts);
  const out = new THREE.Group(); out.userData.chunks = true;
  for (const list of cells.values()) out.add(one(list));
  return out;
};

// kiji の生地。色は頂点に持たせる
let MATS;
const mats_ = () => (MATS ||= (() => {
  const v = { vertexColors: true }, two = { vertexColors: true, side: THREE.DoubleSide };
  const skin = new THREE.MeshPhysicalMaterial({ ...two, roughness: 0.52, sheen: 0.7, sheenColor: C('#c87058'), sheenRoughness: 0.45 });
  return {
    fur: kiji.velvet('#ffffff', { ...two, scale: 0.8, tone: 0.32, bump: 0.7, rough: 0.5, dirt: '#8a6c58', sheen: 0.25 }),
    horn: kiji.bone('#ffffff', { ...v, scale: 1.2 }),
    eye: kiji.glaze('#ffffff', { ...v, tone: 0, bump: 0, roughness: 0.1 }),
    stone: kiji.stone('#ffffff', { ...v, scale: 0.45, bump: 1.0, tone: 0.55, dirt: '#4a3c34' }),
    wood: kiji.wood('#ffffff', { ...v, scale: 0.5, dirt: '#3c2010' }),
    trunk: kiji.wood('#ffffff', { ...v, scale: 0.7, up: true, bump: 0.9, roughness: 0.7, clearcoat: 0, dirt: '#2c1c10' }),
    cloth: kiji.cloth('#ffffff', { ...two, scale: 0.9, tone: 0.3, dirt: '#5a4438' }),
    straw: kiji.cloth('#ffffff', { ...two, scale: 1.3, tone: 0.55, bump: 0.8, dirt: '#6a4a24', sheen: 0 }),
    wall: kiji.plaster('#ffffff', v),
    pot: Object.assign(kiji.glaze('#ffffff', { ...v, tone: 0.3, roughness: 0.42, clearcoat: 0, dirt: '#000000' }), { envMapIntensity: 0.12, clearcoat: 0 }),
    skin,
  };
})());

// 岩肌。丸い塊を割れ目で区切る
const hash3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
function vnoise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = smooth(x - i), g = smooth(y - j), h = smooth(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(i, j, k), hash3(i + 1, j, k), f), L(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), f), g), L(L(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), f), L(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), f), g), h);
}
function cell(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9, id = 0;
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let w = -1; w <= 1; w++) {
    const X = i + u, Y = j + v, Z = k + w, d = Math.hypot(X + hash3(X, Y, Z) - x, Y + hash3(Y, Z, X) - y, Z + hash3(Z, X, Y) - z);
    if (d < a) { b = a; a = d; id = hash3(X + 7, Y + 3, Z + 5); } else if (d < b) b = d;
  }
  return { edge: b - a, id };
}
const ROCK = ['#8c7866', '#6c605a', '#9a8670', '#6a564a', '#86705a', '#767068'];
// 岩の色を頂点に塗る。割れ目は暗く、ぬれた所は黒く、上を向く面にはこけ
function paintRock(g, wet = () => 0, green = 1) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color(), moss = C('#4a6628'), moss2 = C('#7a7c34'), damp = C('#182024');
  const base = ROCK.map((v) => C(v));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i), w = cell(x * 0.85 + vnoise(x * 1.4, y * 1.4, z * 1.4) * 0.5, y * 1.25, z * 0.85);
    c.copy(base[Math.floor(w.id * 6)]).multiplyScalar((0.8 + 0.4 * vnoise(x * 3.1, y * 3.1, z * 3.1)) * (0.45 + 0.55 * smooth(w.edge * 5)));
    const q = clamp(wet(x, y, z) * (0.7 + 0.6 * vnoise(x * 2.2, y * 0.6, z * 2.2)));
    c.lerp(damp, q * 0.8);
    const m = green * smooth((ny - 0.52 + 0.7 * (vnoise(x * 1.7, y * 1.7, z * 1.7) - 0.5) + 0.25 * (vnoise(x * 6, y * 6, z * 6) - 0.5)) * 4);
    c.lerp(vnoise(x * 4.3, y * 4.3, z * 4.3) > 0.55 ? moss2 : moss, m * (1 - q * 0.45));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g;
}
const rockMat = () => (G.rockMat ||= tex(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 12));
const nearWater = (x, y) => smooth((WATER + 0.55 - y) / 0.5);
// 水や地面から立つ大岩。上は平らに切れて、床や道の下に隠れる
function boulder(cx, cz, rx, rz, top, bot, seed, pow = 2, na = 48, nh = 10) {
  const P = [], I = [];
  for (let j = 0; j <= nh; j++) for (let i = 0; i < na; i++) {
    const a = i / na * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), R = (Math.abs(ca) ** pow + Math.abs(sa) ** pow) ** (-1 / pow), k = j / nh, y = top + (bot - top) * k;
    const w = cell(ca * 2.6 + seed, y * 1.4, sa * 2.6 - seed), w2 = cell(ca * 6 + seed, y * 3.4, sa * 6);
    const m = j === 0 ? 0.95 : 1.02 + Math.sin(k * 2.6) * 0.07 + (w.id - 0.5) * 0.34 * smooth(w.edge * 3) - 0.13 * (1 - smooth(w.edge * 5)) + (w2.id - 0.5) * 0.08;
    P.push(cx + ca * R * rx * m, y + (j && j < nh ? (w2.id - 0.5) * 0.14 : 0), cz + sa * R * rz * m);
  }
  for (let j = 0; j < nh; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + (i + 1) % na, c = a + na, d = b + na; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// でこぼこで角の丸い岩。同じ種なら同じ形
function rockG(seed, detail = 2, amp = 0.24) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = seed * 1.7;
    const n = 1 + amp * Math.sin(x * 2.3 + a) * Math.sin(y * 2.9 - a) * Math.sin(z * 2.6 + a * 0.6) * 1.8 + amp * 0.45 * Math.sin(x * 5.1 - a + y * 3) * Math.sin(z * 4.7 + y * 2 + a);
    const f = (v) => Math.sign(v) * Math.abs(v) ** 0.82;
    p.setXYZ(i, f(x) * n, f(y) * n, f(z) * n);
  }
  g.computeVertexNormals(); return g;
}

// 地面や道の表の細かなむら
let NOISE;
const noiseTex = () => {
  if (NOISE) return NOISE;
  NOISE = canvasTex(512, (g, s) => {
    const r = rng(7); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const x = r() * s, y = r() * s, w = 3 + r() * 14, v = r() < 0.5 ? 255 : 150;
      g.fillStyle = `rgba(${v},${v},${v},${0.18 + r() * 0.22})`;
      for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + dx, y + dy, w, w * 0.55, r() * 3, 0, 7); g.fill(); }
    }
  });
  NOISE.wrapS = NOISE.wrapT = THREE.RepeatWrapping;
  return NOISE;
};

// ---- 大地 ----
// 0 崖 1 森 2 花の丘 3 川 4 干し場 5 夜の庭
const FLOOR = [-15, 4.7, 2.0, 0.3, 1.12, 1.12];
const DROP = [(d) => (d < 0.7 ? d * 0.3 : 0.21 + (d - 0.7) * 3.6), (d) => Math.min(d * 0.5, 1.3 + d * 0.05), (d) => d * 0.28, (d) => d * 1.3, (d) => d * 0.6, (d) => d * 0.6];
const TOP = [['#928c42', '#b0a250'], ['#5c5a2a', '#7a4e2a'], ['#868e3a', '#a6a648'], ['#667040', '#888252'], ['#b07a4a', '#c08a54'], ['#8a5a44', '#7a4e40']];
function samples(st) {
  const out = [], add = (x, z, y, hw, reg) => out.push({ x, z, y, hw, reg });
  const reg = { ledge: 0, roots1: 1, roots2: 1, bloom: 2, down: 4 };
  for (const [name, rows] of Object.entries(st.ROADS)) {
    const n = (rows.length - 1) * 6;
    for (let i = 0; i <= n; i++) { const p = st.lineOf(rows, i / n); add(p[0], p[2], p[1], p[3], reg[name]); }
  }
  const rect = (x, z, w, d, y, g) => { for (let i = x + 0.5; i < x + w; i++) for (let j = z + 0.5; j < z + d; j++) add(i, j, y, 0.75, g); };
  rect(56, 38, 5, 4, 10, 0); rect(30, 30, 4, 3, 8, 1); rect(29, 20, 3, 4, 7.2, 1); rect(18, 20, 3, 4, 7.2, 1); rect(12, 13, 4, 3, 6.4, 1);
  rect(12, 2, 4, 3, 6.4, 2); rect(-6, -16, 4, 4, 5, 3); rect(-21, -26, 5, 5, 2.2, 3); rect(-40, -44, 15, 16, 1.4, 4); rect(-46, -54, 11, 10, 1.4, 5);
  for (let x = 21.5; x < 29; x += 0.8) add(x, 22, 5.0, 1.6, 1);
  for (let z = 6; z < 12; z += 0.8) add(14, z, 5.2, 1.5, 2);
  return out;
}
function terrainFn(S) {
  return (x, z) => {
    let top = -99, hold = -99, under = 99, fw = 0, f = 0, best = 1e9, reg = 0;
    for (const s of S) {
      const q = Math.hypot(x - s.x, z - s.z), d = Math.max(0, q - s.hw), w = 1 / (d * d * d + 0.6);
      f += FLOOR[s.reg] * w; fw += w;
      if (d < best) { best = d; reg = s.reg; }
      top = Math.max(top, s.y - 0.3 - DROP[s.reg](d));
      if (d < 2) hold = Math.max(hold, s.y - 0.3 - d * 0.5);
      if (d < 0.35) under = Math.min(under, s.y - 0.3);
    }
    const n = Math.sin(x * 0.53 + z * 0.29) * Math.sin(z * 0.61 - x * 0.17) + 0.5 * Math.sin(x * 1.31) * Math.sin(z * 1.17);
    // 干し場の手前の高まりは、庭の人を隠すので下げる
    let base = f / fw + n * (reg === 0 ? 0.6 : 0.16) * clamp(best / 3);
    let h = Math.max(base, top);
    const keep = Math.max(1.12, hold);
    if (h > keep) h += (keep - h) * smooth((-z - 21) / 4) * smooth((-(x + z) - 28) / 6) * smooth((-x - 4) / 4) * smooth((z + 60) / 8);
    // 遠くの台地は段々に刻まれた谷
    const far = smooth((best - 7) / 6) * smooth((-(x + z) - 24) / 18) * smooth((Math.hypot(x + 33, z + 40) - 22) / 8);
    if (far > 0) {
      const wx = x + 5 * Math.sin(z * 0.11) + 2 * Math.sin(z * 0.29 + x * 0.07), wz = z + 5 * Math.sin(x * 0.09 + 1.7) + 2 * Math.sin(x * 0.31);
      const v = Math.abs(Math.sin(wx * 0.092 + 0.6 * Math.sin(wz * 0.06)) * Math.sin(wz * 0.081 + 0.5 * Math.sin(wx * 0.05)));
      const cutv = clamp(1 - v * 2.2), steps = cutv * 4, k = (Math.floor(steps) + smooth((steps % 1 - 0.6) / 0.4)) / 4;
      h = Math.max(h - k * 5.2 * far, Math.min(h, 1.75));
      const up = clamp((v - 0.55) * 2.6), us = up * 2; h += (Math.floor(us) + smooth((us % 1 - 0.7) / 0.3)) * 0.8 * far;
      // 台地の上に水面をのぞかせない
      if (h < 1.75) h += (1.75 - h) * clamp(far * 4);
    }
    const basin = smooth((13 - Math.hypot(x + 13, (z + 15) * 1.1)) / 3.5);
    if (basin > 0) h = Math.min(h, h + (0.3 - h) * basin);
    const sea = smooth(Math.max((x - 36) / 5, (z - 39) / 5)) * smooth((best - 1.2) / 2.5);
    h += (-15 - h) * sea;
    h = Math.min(h, under);
    const gorge = smooth((x - 20.9) / 0.9) * smooth((29.1 - x) / 0.9) * smooth((5 - Math.abs(z - 22)) / 1.6);
    if (h > 4.35) h += (4.35 - h) * gorge;
    // 川の中と、滝のまわりは低くする
    return { h, reg, d: best, far };
  };
}
const WATER = 1.5;
// 崖の側面の縦の雨の筋
function rain(mat) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, renderer) => {
    prev.call(mat, sh, renderer);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP; varying float vRU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP = position; vRU = normal.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP; varying float vRU;\nfloat rn(float x) { float i = floor(x), f = fract(x); return mix(fract(sin(i * 91.7) * 4375.5), fract(sin((i + 1.0) * 91.7) * 4375.5), f * f * (3.0 - 2.0 * f)); }').replace('#include <color_fragment>', `#include <color_fragment>
      { float u = vRP.x - vRP.z + 0.12 * sin(vRP.y * 2.6 + vRP.x);
        float side = (1.0 - smoothstep(0.45, 0.75, abs(vRU))) * smoothstep(-1.0, 2.0, max(vRP.x - 30.0, vRP.z - 33.0));
        float a = rn(u * 3.1) * 0.65 + rn(u * 8.7) * 0.35, b = rn(u * 5.3 + 40.0);
        diffuseColor.rgb *= 1.0 + side * (0.3 * smoothstep(0.62, 0.85, b) - 0.5 * smoothstep(0.5, 0.78, a)); }`);
  };
  mat.customProgramCacheKey = () => key() + 'rain';
}
// 夜は遠くの台地を沈める(頂点に塗った昼のかすみは、明かりが落ちても白く残る)
const NIGHT = { value: 0 };
function dimFar(mat) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, renderer) => {
    prev.call(mat, sh, renderer);
    sh.uniforms.night = NIGHT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBack;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBack = -(position.x + position.z);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;\nvarying float vBack;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(0.4, 0.3, 0.34), night * smoothstep(98.0, 114.0, vBack));');
  };
  mat.customProgramCacheKey = () => key() + 'dimFar';
}
function terrain(H, r) {
  const x0 = -66, x1 = 74, z0 = -76, z1 = 54, st = 1.25, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st);
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, col = new Float32Array(p.count * 3), uv = g.attributes.uv, info = [];
  for (let i = 0; i < p.count; i++) {
    const a = i % (nx + 1), b = Math.floor(i / (nx + 1)), x = x0 + a * st, z = z0 + b * st, q = H(x, z);
    p.setXYZ(i, x, q.h, z); uv.setXY(i, x / 5, z / 5); info.push(q);
  }
  g.computeVertexNormals();
  const nm = g.attributes.normal, c = new THREE.Color(), rock = C('#8a5a3c'), rock2 = C('#b8805a'), bed = C('#4a4a40');
  for (let i = 0; i < p.count; i++) {
    const q = info[i], x = p.getX(i), z = p.getZ(i), y = q.h, k = 0.5 + 0.5 * Math.sin(x * 0.37 + z * 0.21) * Math.sin(z * 0.43 - x * 0.11);
    const wx = x + 2.2 * Math.sin(z * 0.53) + 1.1 * Math.sin(z * 1.37 + x * 0.4), wz = z + 2.2 * Math.sin(x * 0.47 + 1) + 1.1 * Math.sin(x * 1.21 + z * 0.3);
    c.setRGB(0, 0, 0);
    for (const [dx, dz] of [[0, 0], [1.8, 0.6], [-0.6, 1.8], [-1.8, -0.6], [0.6, -1.8]]) { const reg = H(wx + dx, wz + dz).reg; c.add(C(TOP[reg][0]).clone().lerp(C(TOP[reg][1]), smooth(k * 1.4 - 0.2)).multiplyScalar(0.2)); }
    const steep = smooth((0.82 - nm.getY(i)) * 3.2);
    if (steep > 0) c.lerp(Math.sin(y * 2.3 + x * 0.1) > 0.2 ? rock2 : rock, steep);
    const away = smooth((q.d - 3) / 5) * smooth((-(x + z) - 16) / 14);
    if (away > 0) {
      // 段ごとに畑・枯れ草・赤土の色を変える
      const lv = Math.floor((y + 9) / 1.05 + 0.3 * Math.sin(x * 0.13) * Math.sin(z * 0.17));
      const pal = ['#8c6c3c', '#b8924c', '#76743a', '#a87848', '#c0a460', '#848040'];
      const patch = Math.sin(x * 0.19 + 2 * Math.sin(z * 0.07)) * Math.sin(z * 0.23 + 1.5 * Math.sin(x * 0.09));
      const t = C(pal[((lv % 6) + 6 + (patch > 0.35 ? 2 : patch < -0.35 ? 4 : 0)) % 6]);
      c.lerp(t, away * 0.85);
      const face = smooth((0.93 - nm.getY(i)) * 6);
      c.lerp(C('#6a3c2c'), face * away * 0.8);
      const cloud = smooth((Math.sin(x * 0.085 + z * 0.043 + 1.2 * Math.sin(z * 0.06)) * Math.sin(z * 0.094 - x * 0.031 + 0.8 * Math.sin(x * 0.05)) - 0.12) * 2.6);
      c.multiplyScalar(1 - 0.42 * cloud * away);
      const haze = smooth((-(x + z) - 62) / 60);
      c.lerp(C('#a89ca8'), haze * 0.62 * away);
    }
    if (q.reg === 3 && y < WATER + 0.3) c.lerp(C('#b49c6c'), smooth((WATER + 0.3 - y) * 3)).lerp(bed, smooth((WATER - 0.2 - y) * 1.4));
    c.multiplyScalar(0.93 + r() * 0.14);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // 画面の外を描かないように、大地は区画に分ける
  const mat = tex(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: '#e4e4e4' }), 11), out = new THREE.Group(); out.userData.chunks = true;
  dimFar(mat); rain(mat);
  const N = 14, idx = g.index.array;
  const cells = new Map();
  for (let i = 0; i < idx.length; i += 3) { const v = idx[i], k = Math.floor((v % (nx + 1)) / N) + ',' + Math.floor(v / (nx + 1) / N); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(idx[i], idx[i + 1], idx[i + 2]); }
  for (const list of cells.values()) {
    const c = new THREE.BufferGeometry(), map = new Map(), order = [], index = list.map((v) => { if (!map.has(v)) { map.set(v, order.length); order.push(v); } return map.get(v); });
    for (const [name, a] of Object.entries(g.attributes)) { const n = a.itemSize, d = new Float32Array(order.length * n); order.forEach((v, i) => { for (let j = 0; j < n; j++) d[i * n + j] = a.array[v * n + j]; }); c.setAttribute(name, new THREE.BufferAttribute(d, n)); }
    c.setIndex(index);
    const m = new THREE.Mesh(c, mat); m.receiveShadow = true; out.add(m);
  }
  return out;
}

// ---- 生き物 ----
// ヤギ。+x が前。背の上が y = 0、足の先が y = -legs。耳・しっぽ・口は userData.tick で動く
function goat(coat, o = {}) {
  const M = mats_(), len = o.len || 1.5, wide = o.wide || 0.7, tall = o.tall || 0.75, legs = o.legs || 1.45, dark = o.dark || '#3a2418', h = o.head || 1, side = o.side || 0, hi = !!o.hi;
  const root = new THREE.Group(), fur = [];
  const sph = (a, b) => ball_(Math.ceil(a * (hi ? 0.7 : 0.45)), Math.ceil(b * (hi ? 0.7 : 0.5)));
  const mesh = (parts, mat, parent = root, cast = true) => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  // 胴。腹はふくらみ、胸が厚い。ぶちは頂点の色で塗る
  const bg = new THREE.SphereGeometry(1, hi ? 34 : 16, hi ? 24 : 11), bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    let x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const f = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    x = f(x, 0.78); y = f(y, 0.8); z = f(z, 0.82);
    const k = 1 + 0.09 * x - 0.07 * Math.exp(-x * x * 8) * (y > 0 ? 1 : 0) + 0.025 * Math.sin(x * 13 + z * 7) * Math.sin(y * 11 - z * 9);
    bp.setXYZ(i, x * len / 2, -tall / 2 + y * tall / 2 * (y < 0 ? k + 0.08 * (1 - x * x) : 1), z * wide / 2 * k);
  }
  bg.computeVertexNormals();
  const body = at(bg, coat);
  if (o.patch) {
    const c = C(o.patch), p = body.attributes.position, col = body.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / len, y = (p.getY(i) + tall / 2) / tall, z = p.getZ(i) / wide, w = 0.05 * Math.sin(x * 23 + y * 17) + 0.04 * Math.sin(z * 29 - y * 13);
      if ([[-0.3, 0.15, 0.45, 0.27], [0.12, 0.45, -0.25, 0.22], [0.2, -0.05, 0.5, 0.17], [-0.15, 0.3, -0.5, 0.25]].some(([px, py, pz, rr]) => Math.hypot(x - px, (y - py) * 0.7, (z - pz) * 0.8) < rr + w)) col.setXYZ(i, c.r, c.g, c.b);
    }
  }
  fur.push(body);
  // 脚。前はまっすぐ、後ろは飛節で曲げる。ひづめは黒く
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * len * 0.33, z = sz * wide * 0.3, kick = o.kick ? sx * 0.3 : 0, below = legs - tall * 0.7;
    const knee = [x + (sx < 0 ? -0.2 : 0.05) * h + kick * 0.6, -tall * 0.7 - below * 0.48, z], foot = [x + (sx < 0 ? -0.04 : 0.04) + kick, -legs + 0.16, z];
    fur.push(stick([x, -tall * 0.6, z], knee, 0.19 * h, coat, hi ? 14 : 8, 0.095 * h), at(sph(12, 9), coat, knee, null, 0.11 * h), stick(knee, foot, 0.085 * h, coat, hi ? 12 : 7, 0.07 * h), at(sph(10, 8), coat, foot, null, 0.09 * h));
    fur.push(at(cylG(0.095, 0.13, hi ? 14 : 8), '#2c1c14', [foot[0] + 0.03, -legs + 0.085, z], null, [h, 0.17, h]));
  }
  // 首と頭。side が 0 でなければ首を横へ出して、こちらを向く
  const hp = side ? [len / 2 - 0.05, 0.42 * h, side * (wide / 2 + 0.36 * h)] : [len / 2 + 0.22 * h, 0.42 * h, 0];
  const n0 = side ? [len * 0.3, -tall * 0.55, side * wide * 0.36] : [len * 0.33, -tall * 0.42, 0];
  const n1 = [hp[0] - 0.14, hp[1] - 0.16, hp[2] - side * 0.1];
  fur.push(at(sph(14, 10), coat, n0, null, 0.34 * h), stick(n0, n1, 0.32 * h, coat, hi ? 18 : 9, 0.2 * h));
  mesh(fur, M.fur);
  const head = new THREE.Group(); head.position.set(...hp); head.scale.setScalar(h); head.rotation.y = side ? -side * 0.62 : 0; root.add(head);
  const hf = [], he = [], hh = [], muzzle = o.muzzle || '#e8d4bc';
  hf.push(at(sph(28, 20), coat, [0, 0, 0], [0, 0, -0.15], [0.36, 0.34, 0.31]));
  hf.push(at(sph(24, 18), muzzle, [0.3, -0.09, 0], [0, 0, -0.18], [0.29, 0.19, 0.19]), at(sph(14, 10), '#c89c8c', [0.555, -0.085, 0], null, [0.055, 0.09, 0.11]));
  for (const e of [-1, 1]) {
    hf.push(at(sph(8, 6), '#40201c', [0.6, -0.065, e * 0.055], [e * 0.6, 0, 0], [0.018, 0.022, 0.034]));
    const ex = 0.245, ey = 0.085, ez = e * 0.215;
    he.push(at(sph(16, 12), '#fbf6e8', [ex, ey, ez], null, 0.098), at(sph(14, 10), '#c8861c', [ex + 0.045, ey, ez + e * 0.055], null, [0.062, 0.068, 0.052]), at(sph(10, 8), '#140a04', [ex + 0.082, ey, ez + e * 0.08], [0, -e * 0.9, 0], [0.025, 0.026, 0.05]), at(sph(8, 6), '#ffffff', [ex + 0.1, ey + 0.03, ez + e * 0.085], null, 0.018));
    hf.push(at(new THREE.SphereGeometry(1, hi ? 18 : 10, hi ? 7 : 4, 0, Math.PI * 2, 0, Math.PI * 0.34), coat, [ex, ey, ez], [e * 0.5, 0, -0.35], 0.11));
    const curve = new THREE.CatmullRomCurve3([[0.04, 0.27, e * 0.12], [-0.06, 0.55, e * 0.16], [-0.25, 0.68, e * 0.24], [-0.45, 0.62, e * 0.32]].map((q) => new V3(...q)));
    const seg = hi ? 16 : 8, rad = hi ? 8 : 5, tube = new THREE.TubeGeometry(curve, seg, 0.075, rad), tp = tube.attributes.position;
    for (let i = 0; i <= seg; i++) { const c = curve.getPointAt(i / seg), q = (1 - i / seg * 0.82) * (i % 2 ? 0.86 : 1.06); for (let j = 0; j <= rad; j++) { const v = i * (rad + 1) + j; tp.setXYZ(v, c.x + (tp.getX(v) - c.x) * q, c.y + (tp.getY(v) - c.y) * q, c.z + (tp.getZ(v) - c.z) * q); } }
    tube.computeVertexNormals(); hh.push(at(tube, '#d8c49c'));
  }
  hf.push(at(sph(10, 8), '#3c1814', [0.33, -0.22, 0], [0, 0, -0.18], [0.19, 0.04, 0.12]));
  // 遠くのヤギは、描く回数を抑えるために頭をひとまとめにする
  if (hi) { mesh(hf, M.fur, head); mesh(he, M.eye, head, false); mesh(hh, M.horn, head); }
  const jaw = new THREE.Group(); jaw.position.set(0.08, -0.19, 0); head.add(jaw);
  const jp = [at(sph(18, 12), muzzle, [0.22, -0.06, 0], [0, 0, -0.18], [0.24, 0.075, 0.14]), at(coneG(hi ? 12 : 7), o.beard || '#e8dcc8', [0.15, -0.25, 0], [0, 0, Math.PI - 0.15], [0.075, 0.28, 0.075])];
  if (hi) mesh(jp, M.fur, jaw, false);
  const ears = [-1, 1].map((e) => {
    const g = new THREE.Group(); g.position.set(-0.1, 0.12, e * 0.27); head.add(g);
    const q = [at(sph(18, 12), dark, [0, -0.02, e * 0.23], [e * 0.22, -e * 0.25, -0.1], [0.12, 0.055, 0.27]), at(sph(12, 8), '#d89888', [0.035, 0.012, e * 0.23], [e * 0.22, -e * 0.25, -0.1], [0.07, 0.04, 0.2])];
    if (hi) mesh(q, M.fur, g, false); else for (const p of q) hf.push(p.translate(-0.1, 0.12, e * 0.27));
    return g;
  });
  if (!hi) mesh([...hf, ...he, ...hh, ...jp.map((p) => p.translate(0.08, -0.19, 0))], M.fur, head);
  const tail = new THREE.Group(); tail.position.set(-len * 0.47, -tall * 0.25, 0); root.add(tail);
  mesh([stick([0, 0, 0], [-0.24, 0.28, 0], 0.11 * h, coat, hi ? 12 : 7, 0.06 * h), at(sph(12, 9), dark, [-0.26, 0.31, 0], null, [0.1, 0.13, 0.09])], M.fur, tail, false);
  const ph = len * 7 + h * 3 + (o.seed || 0);
  root.userData.tick = (t) => {
    const flick = Math.max(0, Math.sin(t * 1.3 + ph) - 0.6) * 2.5;
    ears.forEach((g, i) => { const e = i ? 1 : -1; g.rotation.x = e * (0.05 * Math.sin(t * 2.1 + ph + i) + flick * 0.45 * Math.sin(t * 17 + i * 2)); });
    tail.rotation.x = Math.sin(t * 8 + ph) * 0.55 * (Math.sin(t * 0.9 + ph) > -0.2 ? 1 : 0.15);
    jaw.rotation.z = -Math.max(0, Math.sin(t * 5.2 + ph)) * 0.2 * (Math.sin(t * 0.7 + ph * 2) > 0 ? 1 : 0.1);
    head.rotation.z = Math.sin(t * 1.7 + ph) * 0.07; head.rotation.x = Math.sin(t * 1.1 + ph * 3) * 0.08;
  };
  root.userData.tick(0);
  // 遠くのヤギは影を落とさず、足もとの薄い影で済ませる
  if (!hi) {
    root.traverse((m) => { m.castShadow = false; });
    const d = new THREE.Mesh(G.disc ||= new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), G.discM ||= new THREE.MeshBasicMaterial({ color: '#0c0804', transparent: true, opacity: 0.38, depthWrite: false }));
    d.position.y = -legs + 0.06; d.scale.set(len * 0.65, 1, wide * 0.75); d.userData.fx = true; root.add(d);
  }
  return root;
}
// 人。足もとが原点で +z を向く。sit なら腰をおろす
function person(o) {
  MK = 2;
  const skin = o.skin || '#8a5030', s = o.s || 1, sit = o.sit, hip = sit ? 0.28 : 0.62, p = [];
  if (sit) {
    for (const e of [-1, 1]) p.push(stick([e * 0.14, 0.25, 0], [e * 0.26, 0.2, 0.5], 0.13, o.low || o.cloth), stick([e * 0.26, 0.2, 0.5], [e * 0.06, 0.1, 0.62], 0.1, o.low || o.cloth), at(ball_(), skin, [e * 0.04, 0.08, 0.68], null, [0.09, 0.07, 0.14]));
  } else for (const e of [-1, 1]) p.push(stick([e * 0.13, hip, 0], [e * 0.16, 0.08, 0], 0.11, o.low || '#5a4a60'), at(ball_(), '#4a2c1c', [e * 0.16, 0.06, 0.05], null, [0.11, 0.07, 0.17]));
  p.push(at(cylG(0.2, o.skirt ? 0.44 : 0.3, 14), o.cloth, [0, hip + 0.34, 0], null, [1, 0.72, 0.85]), at(ball_(), o.cloth, [0, hip + 0.68, 0], null, [0.24, 0.14, 0.19]));
  if (o.shawl) p.push(at(new THREE.TorusGeometry(0.22, 0.075, 8, 20), o.shawl, [0, hip + 0.68, 0], [Math.PI / 2 + 0.15, 0, 0]));
  const hy = hip + 1.07, R = 0.33;
  p.push(at(ball_(12, 9), skin, [0, hy, 0], null, [R, R * 1.04, R * 0.96]));
  p.push(at(new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), o.hair || '#1c100c', [0, hy + 0.03, -0.035], [-0.42, 0, 0], R * 1.08));
  if (o.scarf) p.push(at(new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), o.scarf, [0, hy + 0.06, -0.05], [-0.5, 0, 0], R * 1.16));
  for (const e of [-1, 1]) {
    p.push(at(ball_(7, 5), '#f8f0e4', [e * 0.115, hy + 0.03, R * 0.87], null, [0.066, 0.06, 0.035]), at(ball_(6, 4), '#1c0c06', [e * 0.115, hy + 0.025, R * 0.95], null, [0.038, 0.044, 0.025]));
    p.push(at(ball_(6, 4), '#d8705c', [e * 0.19, hy - 0.08, R * 0.8], null, [0.055, 0.035, 0.02]), at(ball_(8, 6), skin, [e * R, hy, 0], null, [0.05, 0.08, 0.05]));
  }
  p.push(at(ball_(8, 6), skin, [0, hy - 0.05, R * 0.95], null, [0.045, 0.04, 0.045]));
  p.push(at(new THREE.TorusGeometry(0.1, 0.022, 6, 14, Math.PI), '#5c1c14', [0, hy - 0.11, R * 0.9], [0.25, 0, Math.PI]));
  const hand = o.arms || [[-0.34, hip + 0.2, 0.22], [0.34, hip + 0.2, 0.22]];
  hand.forEach((h, i) => { const e = i ? 1 : -1, el = [(e * 0.24 + h[0]) / 2 + e * 0.12, (hip + 0.62 + h[1]) / 2 - 0.06, h[2] / 2]; p.push(stick([e * 0.22, hip + 0.66, 0], el, 0.075, o.cloth), stick(el, h, 0.06, skin), at(ball_(8, 6), skin, h, null, 0.075)); });
  // 肌の色の部品は布の織り目にしない
  const sc = C(skin);
  for (const g of p) { const c = g.attributes.color; if (Math.abs(c.getX(0) / sc.r - 1) < 0.1 && Math.abs(c.getZ(0) / sc.b - 1) < 0.1) g.attributes.mk.array.fill(3); }
  MK = 0;
  // 肌と布は材質を分ける
  const M = mats_(), m = new THREE.Group(), skins = p.filter((g) => g.attributes.mk.array[0] === 3), rest = p.filter((g) => g.attributes.mk.array[0] !== 3);
  for (const [parts, mat] of [[rest, M.cloth], [skins, M.skin]]) { const q = shade(new THREE.Mesh(mergeGeometries(parts), mat)); m.add(q); }
  m.scale.setScalar(s); return m;
}

export default {
  ground: -9, trim: null, thick: 0.4, dust: [0.18, 0.035, '#fff0c0'], skirt: 0.9,
  floor: { main: ['#c08858', '#b88050'], station: ['#c8a070', '#c09868'], slide: ['#8c5a34', '#84542f'], lawn: ['#a09c44', '#989240'], parlor: ['#8a7662', '#7e6a58'] },
  rail: { color: '#6a4428', roughness: 0.8 },
  mat(name) {
    const water = name === 'rock';
    if (name === 'parlor') return tex(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, color: '#e8e8e8' }), 12);
    return tex(new THREE.MeshStandardMaterial({ vertexColors: true, map: noiseTex(), roughness: water ? 0.4 : 0.9, metalness: water ? 0.1 : 0 }), water ? 4 : 11);
  },
  side(name) { return tex(new THREE.MeshStandardMaterial({ userData: { noCast: true }, color: name === 'rock' || name === 'parlor' ? '#2c2a2c' : '#6a4228', roughness: name === 'rock' ? 0.35 : 0.95, side: THREE.DoubleSide, map: noiseTex() }), 10); },
  paint(s, u, v) {
    const k = s.skin, e = Math.abs(v - 0.5) * 2, n = Math.sin(u * 130 + v * 7) * Math.sin(u * 47 - v * 23);
    if (k === 'rock') { const c = C('#968068').lerp(C('#5c6c30'), smooth((v - 0.72) * 6 + n * 0.8)); return c.multiplyScalar(1 + n * 0.15); }
    const [mid, rim] = k === 'ledge' ? ['#d0a064', '#8a9a3c'] : k === 'soil' ? ['#9a6238', '#5c3a20'] : k === 'bloom' ? ['#c8b060', '#98943a'] : ['#c08858', '#8c5a38'];
    return C(mid).lerp(C(rim), smooth((e - 0.6) * 4 + n * 0.5)).multiplyScalar(1 + n * 0.07);
  },
  // ヤギの橋は背の上が道なので、帯は描かない
  sheet(s) { return s.skin === 'goats' ? new THREE.Group() : null; },
  rails(rails) {
    const r = rng(11), parts = [], stones = [], M = mats_(), rocks = [0, 1, 2, 3].map((i) => { const g = new THREE.SphereGeometry(1, 6, 4), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = 1 + 0.18 * Math.sin(x * 3 + i * 2) * Math.sin(y * 2.5 - i) * Math.cos(z * 3 + i); p.setXYZ(k, x * n, y * n, z * n); } return g; });
    for (const q of rails) {
      const c = new V3(...q.c), u = new V3(...q.u), v = new V3(...q.v), len = q.e[0] - 0.06, h = q.e[1], base = c.clone().addScaledVector(v, -h + 0.06);
      const stone = c.z < -24 || c.x > 52, rad = Math.min(0.17, h * 0.55);
      MK = stone ? 4 : 5;
      const a = base.clone().addScaledVector(u, -len), b = base.clone().addScaledVector(u, len);
      if (stone) {
        const n = Math.max(1, Math.round(len * 2 / 0.5));
        for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 0.5) / n); stones.push(at(rocks[i % 4], ['#b09478', '#9c8068', '#c4a88a'][i % 3], [p.x, p.y + rad * 0.5, p.z], [r() * 3, r() * 3, 0], [0.24 + r() * 0.08, rad * (0.9 + r() * 0.4), 0.2 + r() * 0.08])); }
      } else {
        a.y += rad * 0.8 + r() * 0.04; b.y += rad * 0.8 + r() * 0.04;
        parts.push(stick(a.toArray(), b.toArray(), rad * (0.9 + r() * 0.35), ['#6a4428', '#7a5030', '#5c3a22'][Math.floor(r() * 3)], 6, rad * (0.7 + r() * 0.3)), at(ball_(8, 6), '#6a4428', b.toArray(), null, rad * 0.85));
      }
    }
    MK = 0;
    const out = new THREE.Group();
    if (parts.length) out.add(solid(parts, M.wood));
    if (stones.length) out.add(solid(stones, M.stone, false));
    return out;
  },
  sky(g, W, H) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fb4d8'); gr.addColorStop(0.55, '#f4d8b8'); gr.addColorStop(1, '#a8b890');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  },
  mover(m, { anim }) {
    if (m.skin !== 'ridegoat') return null;
    // 玉を背に乗せて、はねていく大きなヤギ
    const g = new THREE.Group(), body = goat('#f0e4cc', { len: 3.1, wide: 2.3, tall: 1.0, legs: 1.55, head: 1.35, patch: '#a85c2c', dark: '#8a4a24', hi: true });
    body.rotation.y = Math.PI / 2; g.add(body);
    anim.push((t) => {
      body.userData.tick(t);
      const moving = m.going ? 1 : 0;
      g.position.set(m.px, m.py - 0.02, m.pz);
      body.rotation.y = m.s === 1 && !moving ? -Math.PI / 2 : Math.PI / 2;
      body.rotation.z = moving ? Math.sin(m.s * Math.PI * 6) * 0.05 : 0;
    });
    return g;
  },
  check(c, i, { anim }) {
    // 赤い実の小枝。通ると実が明るくなる
    const g = new THREE.Group(), x = c.x + 0.45, z = c.z + 0.45, y = c.h, leaves = [], mat = new THREE.MeshStandardMaterial({ color: '#c01828', roughness: 0.2, emissive: C('#ff3018'), emissiveIntensity: 0 });
    leaves.push(stick([0, 0, 0], [0.05, 0.75, 0], 0.035, '#6a4428'));
    for (let k = 0; k < 6; k++) leaves.push(at(ball_(8, 6), '#2c6a2c', [Math.cos(k * 2.1) * 0.22, 0.3 + k * 0.09, Math.sin(k * 2.1) * 0.22], [0, -k * 2.1, 0.35], [0.24, 0.035, 0.11]));
    g.add(solid(leaves));
    const fr = []; for (let k = 0; k < 9; k++) { const s = ball_(7, 5).clone(); s.scale(0.085, 0.095, 0.085); s.translate(Math.cos(k * 2.4) * 0.11, 0.32 + k * 0.055, Math.sin(k * 2.4) * 0.11); fr.push(s); }
    g.add(shade(new THREE.Mesh(mergeGeometries(fr), mat)));
    g.position.set(x, y, z);
    anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 1.6 : 0; g.rotation.z = Math.sin(t * 2 + i) * 0.04; });
    return g;
  },
  goal(Gl, { anim }) {
    // 小さな白いカップと、敷物
    MK = 2;
    const g = new THREE.Group(), cx = Gl.x + Gl.w / 2, cz = Gl.z + Gl.d / 2, y = Gl.h, p = [];
    p.push(at(new THREE.CircleGeometry(1.45, 40), '#8c2c24', [cx, y + 0.012, cz], [-Math.PI / 2, 0, 0]));
    for (const [r0, c] of [[1.3, '#e0a040'], [0.95, '#f0e0b8'], [0.55, '#2c6a50']]) p.push(at(new THREE.RingGeometry(r0 - 0.09, r0, 40), c, [cx, y + 0.02, cz], [-Math.PI / 2, 0, 0]));
    g.add(solid(p));
    MK = 0;
    return g;
  },
  build({ group, fixed, anim, lv, world }) {
    kiji.light([0, 1, 0], 1, 1); kiji.foot(-1000, 0);
    const st = stage(), r = rng(41), S = samples(st), H = terrainFn(S), Hy = (x, z) => H(x, z).h;
    const land = terrain(H, r); fixed.add(land);
    // ボールの近くの大地は盤と一緒に傾ける。上に置いた物が沈んだり浮いたりしない
    const uLean = { value: new THREE.Matrix4() }, uFocus = { value: new THREE.Vector3() };
    const lean = () => { uLean.value.copy(fixed.matrixWorld).invert().multiply(group.matrixWorld); uFocus.value.copy(fixed.position).negate(); };
    const tilted = (m) => {
      if (!m.material.userData.lean) {
        m.material.userData.lean = true;
        const compile = m.material.onBeforeCompile, key = m.material.customProgramCacheKey();
        m.material.onBeforeCompile = (sh) => {
          compile(sh); sh.uniforms.uLean = uLean; sh.uniforms.uFocus = uFocus;
          sh.vertexShader = 'uniform mat4 uLean; uniform vec3 uFocus;\n' + sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
            { transformed = mix(transformed, (uLean * vec4(transformed, 1.0)).xyz, 1.0 - smoothstep(42.0, 70.0, length(transformed.xz - uFocus.xz))); }`);
        };
        m.material.customProgramCacheKey = () => key + '-lean';
      }
      m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 6; m.onBeforeRender = lean;
    };
    land.children.forEach(tilted);
    // 雲の崖の張り出し(地層の段)。大地の急な面を段の高さで切った線に、切れ目のない岩棚を足す
    const cuts = [], outs = new Map(), tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], nrm = new THREE.Vector3(), LV = 1.9;
    const key = (v, lv) => `${lv},${Math.round(v.x * 20)},${Math.round(v.z * 20)}`;
    for (const m of land.children) {
      const p = m.geometry.attributes.position, ix = m.geometry.index;
      for (let i = 0; i < ix.count; i += 3) {
        tri.forEach((v, j) => v.fromBufferAttribute(p, ix.getX(i + j)));
        new THREE.Triangle(...tri).getNormal(nrm);
        if (nrm.y > 0.55) continue;
        for (let lv = 0; lv <= 5; lv++) {
          const y = lv * LV + 0.3, cut = [];
          tri.forEach((v, j) => { const w = tri[(j + 1) % 3]; if ((v.y - y) * (w.y - y) < 0) cut.push(v.clone().lerp(w, (y - v.y) / (w.y - v.y))); });
          if (cut.length < 2) continue;
          const c = cut[0].clone().add(cut[1]).multiplyScalar(0.5);
          if ((c.x < 34 && c.z < 37) || H(c.x, c.z).d < 0.9) continue;
          const n = new THREE.Vector2(nrm.x, nrm.z).normalize();
          for (const v of cut) { const k = key(v, lv); outs.set(k, (outs.get(k) || new THREE.Vector2()).add(n)); }
          cuts.push([cut[0], cut[1], lv]);
        }
      }
    }
    {
      // 切れ端の端点をつないで均し、大地の三角の並びから来るぎざぎざを消す
      const pts = new Map(), at_ = (v, lv) => { const k = key(v, lv); if (!pts.has(k)) pts.set(k, { x: v.x, y: v.y, z: v.z, n: outs.get(k).clone().normalize(), nb: new Set() }); return pts.get(k); };
      const segs = cuts.map(([a, b, lv]) => { const A = at_(a, lv), B = at_(b, lv); if (A !== B) { A.nb.add(B); B.nb.add(A); } return [A, B, lv]; });
      for (let it = 0; it < 7; it++) {
        const next = [...pts.values()].map((p) => { if (p.nb.size !== 2) return [p, p.x, p.z, p.n.x, p.n.y]; const [a, b] = p.nb; return [p, (p.x * 2 + a.x + b.x) / 4, (p.z * 2 + a.z + b.z) / 4, (p.n.x * 2 + a.n.x + b.n.x) / 4, (p.n.y * 2 + a.n.y + b.n.y) / 4]; });
        for (const [p, x, z, nx, nz] of next) { p.x = x; p.z = z; p.n.set(nx, nz); }
      }
      const COL = ['#b87850', '#8c5034', '#c08c62', '#9c6042'].map((c) => C(c)), moss = C('#8c8440'), cells = new Map(), tmp = new THREE.Color();
      const cellOf = (x, z) => { const k = Math.floor(x / 16) + ',' + Math.floor(z / 16); if (!cells.has(k)) cells.set(k, { P: [], Q: [], D: [], E: [] }); return cells.get(k); };
      // 出っ張りと厚みは場所だけで決める。隣の切れ端と端が合う。ふちは丸める
      const edge = (x, y, z, nx, nz, lv) => {
        const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        const w = 0.18 + 0.5 * vnoise(x * 0.5, lv * 3.1, z * 0.5) + 0.34 * vnoise(x * 1.7, lv * 5.3, z * 1.7) + 0.22 * vnoise(x * 4.3, lv, z * 4.3);
        const t = 0.3 + 0.34 * vnoise(x * 0.9 + 7, lv, z * 0.9), Y = y + 0.07 * (vnoise(x * 2.2, lv, z * 2.2) - 0.5);
        const o = (d, dy) => [x + nx * d, Y + dy, z + nz * d];
        return [o(-0.35, 0.17), o(w - 0.2, 0.13), o(w, 0.0), o(w - 0.03, -t * 0.45), o(w - 0.24, -t), o(-0.2, -t - 0.14)];
      };
      const rr = rng(311);
      for (let [a, b, lv] of segs) {
        if ((b.x - a.x) * (a.n.y + b.n.y) - (b.z - a.z) * (a.n.x + b.n.x) > 0) [a, b] = [b, a];
        const c = COL[((lv % 4) + 4) % 4], cell = cellOf(a.x, a.z), m = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.3));
        const sec = (f) => edge(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f, a.n.x + (b.n.x - a.n.x) * f, a.n.y + (b.n.y - a.n.y) * f, lv);
        for (let i = 0; i < m; i++) {
          const A = sec(i / m), B = sec((i + 1) / m);
          for (let j = 0; j < 5; j++) {
            for (const [v, e] of [[A[j], j], [A[j + 1], j + 1], [B[j + 1], j + 1], [A[j], j], [B[j + 1], j + 1], [B[j], j]]) {
              tmp.copy(c).multiplyScalar([1.0, 1.12, 1.05, 0.86, 0.66, 0.52][e]);
              if (e < 3) tmp.lerp(moss, clamp(vnoise(v[0] * 0.9, lv, v[2] * 0.9) * 2.4 - 1.1) * (e === 2 ? 0.5 : 0.85));
              cell.P.push(...v); cell.Q.push(tmp.r, tmp.g, tmp.b);
            }
          }
          const [x, y, z] = A[2], nx = A[2][0] - A[0][0], nz = A[2][2] - A[0][2], nl = Math.hypot(nx, nz) || 1, ox = nx / nl, oz = nz / nl;
          const tri_ = (col, ...v) => { for (const p of v) { cell.D.push(...p); cell.E.push(col.r, col.g, col.b); } };
          // 垂れる草
          if (vnoise(x * 0.7, lv * 2, z * 0.7) > 0.48 && rr() < 0.3) {
            const long = 0.4 + rr() * 1.1;
            for (let k = 0, n = 4 + Math.floor(rr() * 7); k < n; k++) {
              const s = (rr() - 0.5) * 0.6, len = (0.12 + rr() * 0.55) * long, wd = 0.035 + rr() * 0.025, sp = (rr() - 0.5) * 0.25;
              const bx = x - oz * s - ox * 0.08, bz = z + ox * s - oz * 0.08, mid = [bx + ox * 0.22 - oz * sp * 0.5, y + 0.14 - len * 0.12, bz + oz * 0.22 + ox * sp * 0.5], tip = [bx + ox * 0.3 - oz * sp, y - len, bz + oz * 0.3 + ox * sp];
              const g = C(['#6c8430', '#98983c', '#b89c50', '#54742c'][Math.floor(rr() * 4)]);
              tri_(g, [bx - oz * wd, y + 0.12, bz + ox * wd], [bx + oz * wd, y + 0.12, bz - ox * wd], mid); tri_(g, [mid[0] - oz * wd * 0.7, mid[1], mid[2] + ox * wd * 0.7], [mid[0] + oz * wd * 0.7, mid[1], mid[2] - ox * wd * 0.7], tip);
            }
          }
          // 小石
          if (rr() < 0.1) {
            const sz = 0.05 + rr() * rr() * 0.14, px = x - ox * (0.1 + rr() * 0.3), pz = z - oz * (0.1 + rr() * 0.3), py = y + 0.13 + sz * 0.3, g = C(['#94745c', '#705444', '#ac8c6c'][Math.floor(rr() * 3)]);
            const ring = (h, q) => Array.from({ length: 5 }, (_, k) => { const an = k / 5 * 6.283, w = sz * q * (0.85 + 0.3 * vnoise(px * 9 + k, pz * 9, h)); return [px + Math.cos(an) * w, py + sz * h, pz + Math.sin(an) * w]; });
            const R = [ring(-0.4, 1.1), ring(0.2, 1.05), ring(0.55, 0.65), ring(0.7, 0.05)];
            for (let j = 0; j < 3; j++) for (let k = 0; k < 5; k++) { const m = (k + 1) % 5; tri_(g, R[j][k], R[j + 1][m], R[j][m]); tri_(g, R[j][k], R[j + 1][k], R[j + 1][m]); }
          }
          // 木の根
          if (rr() < 0.045) {
            const len = 0.7 + rr() * 1.5, ph = rr() * 6, g = C(['#b08a5c', '#8c6440'][Math.floor(rr() * 2)]);
            const ring = (k) => { const q = k / 9, sw = Math.sin(q * 7 + ph) * 0.14 * q, cx = x + ox * (0.07 - 0.2 * q) - oz * sw, cz = z + oz * (0.07 - 0.2 * q) + ox * sw, cy = y + 0.05 - q * len, rad = 0.11 * (1 - q * 0.85); return [[cx - oz * rad, cy, cz + ox * rad], [cx + ox * rad, cy, cz + oz * rad], [cx + oz * rad, cy, cz - ox * rad]]; };
            for (let k = 0; k < 9; k++) { const p = ring(k), q = ring(k + 1); for (let e = 0; e < 2; e++) tri_(g, p[e], q[e], q[e + 1]), tri_(g, p[e], q[e + 1], p[e + 1]); }
          }
        }
      }
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide });
      tex(mat, 4); rain(mat);
      const bits = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
      for (const { P, Q, D, E } of cells.values()) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3));
        const sm = mergeVertices(g, 1e-3); sm.computeVertexNormals();
        const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); d.setAttribute('color', new THREE.Float32BufferAttribute(E, 3)); d.computeVertexNormals();
        for (const [geo, mt] of [[sm, mat], [d, bits]]) { if (!geo.attributes.position.count) continue; const m = new THREE.Mesh(geo, mt); m.receiveShadow = true; fixed.add(m); tilted(m); }
      }
    }
    const add = (o) => { group.add(o); return o; };
    const put = (mesh, x, y, z, ry = 0) => { mesh.position.set(x, y, z); mesh.rotation.y = ry; return add(mesh); };
    // 道や足場の上でないか。front はカメラの側から道を隠すか
    const clear = (x, z, gap) => S.every((s) => Math.hypot(x - s.x, z - s.z) > s.hw + gap);
    const hides = (x, z, top, wide) => S.some((s) => { const dx = x - s.x, dz = z - s.z, f = (dx + dz) * 0.707, side = Math.abs(dx - dz) * 0.707; return f > 0 && side < s.hw + wide && top - s.y > f * 0.55 - 0.2 && f < 15; });
    const scatter = (x0, z0, x1, z1, n, gap, f) => { let k = 0; for (let i = 0; i < n * 8 && k < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (!clear(x, z, gap)) continue; if (f(x, z, Hy(x, z)) !== false) k++; } };
    // 離れた区画は描かないように、並べる物は区画ごとに分ける。返すのは区画の mesh の配列
    const inst = (geo, mat, list, cast = false, cell = 18) => {
      const cells = new Map();
      for (const q of list) { const k = Math.floor(q[0] / cell) + ',' + Math.floor(q[2] / cell); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); }
      return [...cells.values()].map((part) => {
        const m = new THREE.InstancedMesh(geo, mat, part.length), o = new THREE.Object3D();
        part.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[4] || 0, q[3] || 0, q[5] || 0); const s = q[6] ?? 1; if (q[8]) o.scale.set(...q[8]); else o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q[7]) m.setColorAt(i, C(q[7])); });
        m.castShadow = cast; m.receiveShadow = true; m.userData.list = part; m.computeBoundingSphere(); add(m); return m;
      });
    };

    // ---- 遠い物は描かない
    let far = null; const box3 = new THREE.Box3();
    anim.push(() => {
      far ||= group.children.flatMap((o) => (o.userData.chunks ? o.children : [o])).filter((o) => !o.userData.keep).map((o) => { box3.setFromObject(o); if (o.isInstancedMesh) { o.computeBoundingBox(); box3.copy(o.boundingBox); } return [o, box3.getBoundingSphere(new THREE.Sphere())]; });
      const b = world.ball;
      for (const [o, q] of far) {
        const d = Math.hypot(q.center.x - b.x, q.center.z - b.z) - q.radius;
        o.visible = d < (b.x + b.z > -20 && b.x + b.z < 62 ? 26 : 40);
        // 遠い物は影を落とさない。足元の影は丸いぼかしが受け持つ
        o.traverse((m) => { if (m.isMesh) m.castShadow = (m.userData.shade ??= m.castShadow) && d < 11; });
      }
    });

    // ---- 葉と実と草花。全部の場所で使い回す ----
    const leafGeo = (() => {
      const g = new THREE.BufferGeometry(), P = [], tri = (a, b, c) => P.push(...a, ...b, ...c);
      const rim = [[0, 0, 0], [0.16, 0.02, 0.13], [0.36, 0.02, 0.14], [0.56, -0.04, 0], [0.36, 0.02, -0.14], [0.16, 0.02, -0.13]];
      for (let i = 0; i < 6; i++) tri([0.28, -0.03, 0], rim[(i + 1) % 6], rim[i]);
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
    })();
    // 近くの葉は、反って中の筋が折れ、表と裏に厚みのある形
    const leafThick = (() => {
      const rim = [[0, 0, 0], [0.16, 0.035, 0.13], [0.36, 0.035, 0.145], [0.57, -0.02, 0], [0.36, 0.035, -0.145], [0.16, 0.035, -0.13]].map(([x, y, z]) => [x, y - x * x * 0.32, z]);
      const P = [], I = [];
      for (const [dy, flip] of [[-0.012, false]]) {
        const base = P.length / 3;
        for (const q of rim) P.push(...q);
        for (const x of [0.17, 0.38]) P.push(x, dy - x * x * 0.32, 0);
        for (const [a, b, c] of [[0, 1, 6], [1, 2, 6], [6, 2, 7], [2, 3, 7], [3, 4, 7], [7, 4, 6], [4, 5, 6], [5, 0, 6]]) I.push(...(flip ? [base + a, base + c, base + b] : [base + a, base + b, base + c]));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      // 表裏の向きが逆なら、面の順を入れ替える
      if (g.attributes.normal.getY(6) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); }
      return g;
    })();
    const leafMat = tex(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.38, side: THREE.DoubleSide }), 0);
    const berryMat = tex(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: C('#3a0000'), emissiveIntensity: 0.4 }), 9);
    const berryGeo = new THREE.OctahedronGeometry(0.11, 0);
    { const p = berryGeo.attributes.position, n = berryGeo.attributes.normal; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } }
    { const p = berryGeo.attributes.position, n = berryGeo.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) * 10, p.getY(i) * 10, p.getZ(i) * 10); }

    // 干した実は数が多いので、4 面の粒にする
    const dryGeo = new THREE.TetrahedronGeometry(0.135, 0);
    { const p = dryGeo.attributes.position, n = dryGeo.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) * 9, p.getY(i) * 9, p.getZ(i) * 9); }

    // コーヒーの木。幹と、垂れる枝と、葉と、枝に並ぶ実
    function coffee(trees) {
      const wood = [], leaves = [], berries = [];
      for (const [x, z, y, s] of trees) {
        MK = 5;
        wood.push(stick([x, y - 0.4, z], [x, y + 2.0 * s, z], 0.13 * s, '#6a4a34', 7, 0.06 * s));
        for (let b = 0; b < 9; b++) {
          const a = b * 2.4 + r(), h = y + (0.55 + b * 0.18) * s, l = (1.35 - b * 0.085) * s, ex = x + Math.cos(a) * l, ez = z + Math.sin(a) * l, ey = h - 0.12 * s + r() * 0.2;
          wood.push(stick([x, h, z], [ex, ey, ez], 0.035 * s, '#6a4a34', 4));
          for (let k = 0; k < 7; k++) { const t = 0.3 + k * 0.11, e = k % 2 ? 1 : -1; leaves.push([x + (ex - x) * t, h + (ey - h) * t + 0.06, z + (ez - z) * t, -a + e * 1.1 + r() * 0.5, e * 0.25, -0.25 - r() * 0.3, (0.82 + r() * 0.46) * s, ['#1c5a28', '#2a7030', '#144a22', '#3c8034'][Math.floor(r() * 4)]]); }
          if (b < 7) for (let k = 0; k < 5; k++) { const t = 0.25 + r() * 0.65; berries.push([x + (ex - x) * t + (r() - 0.5) * 0.14, h + (ey - h) * t - 0.02 - r() * 0.06, z + (ez - z) * t + (r() - 0.5) * 0.14, 0, 0, 0, (0.8 + r() * 0.4) * s, r() < 0.72 ? '#d01420' : r() < 0.5 ? '#e86818' : '#7c0c20']); }
        }
      }
      MK = 0;
      add(solid(wood, mats_().trunk)); inst(leafThick, leafMat, leaves.filter((_, i) => i % 5 !== 4).map((l) => (l[6] *= 1.07, l)), false, 11); inst(berryGeo, berryMat, berries, false, 11);
    }
    const plant = (x0, z0, x1, z1, n, gap) => { const t = []; scatter(x0, z0, x1, z1, n, gap, (x, z, y) => { const s = 0.85 + r() * 0.35; if ((x > 19 && x < 32 && z > 22 && z < 31) || hides(x, z, y + 2.3 * s, 1.3) || t.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.2)) return false; t.push([x, z, y, s]); }); coffee(t); };
    plant(22, 10, 42, 34, 22, 1.2);
    plant(4, 6, 24, 24, 16, 1.2);
    plant(34, 28, 58, 40, 5, 2.0);
    plant(2, 26, 26, 38, 9, 2.0);

    // 崖と森の大きな木。道の向こう側だけに立てて、木もれ日の屋根にする
    const big = (x, z, s, leafC) => {
      MK = 5;
      const y = Hy(x, z), p = [stick([x, y - 1, z], [x + 0.2, y + 3.2 * s, z - 0.1], 0.42 * s, '#5c4232', 8, 0.25 * s)];
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + x; const e = [x + Math.cos(a) * 1.9 * s, y + (3.9 + r()) * s, z + Math.sin(a) * 1.9 * s]; p.push(stick([x + 0.15, y + 2.4 * s, z], e, 0.18 * s, '#5c4232', 6, 0.08 * s)); }
      add(solid(p, mats_().trunk));
      const lv_ = []; for (let i = 0; i < 440; i++) { const a = r() * 7, q = Math.sqrt(r()) * 2.9 * s; lv_.push([x + Math.cos(a) * q, y + (4.3 + (1 - q / (2.9 * s)) * 0.9 + (r() - 0.5) * 0.7) * s, z + Math.sin(a) * q, r() * 7, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6, 1.1 + r() * 0.7, leafC[i % 3]]); }
      inst(leafThick, leafMat, lv_.filter((_, i) => i % 4 !== 3).map((l) => (l[6] *= 1.14, l)), true);
    };
    for (const [x, z, s] of [[24, 30, 1.1], [23, 14, 1.0], [8, 18, 1.15], [6, 9, 0.9], [23, 3, 0.8]]) if (!hides(x, z, Hy(x, z) + 5 * s, 2.4)) big(x, z, s, ['#2c6428', '#468034', '#1e5024']);

    // 根。道の脇を太くはう
    const roots = [];
    MK = 5;
    for (const [x, z] of [[33.8, 29], [30, 26], [33, 23.5], [33, 19], [17, 24.5], [17.6, 17], [11.6, 17], [16.2, 12]]) {
      let p = [x, Hy(x, z) + 0.5, z]; const a = r() * 6;
      for (let i = 1; i < 6; i++) { const nx = x + Math.cos(a) * i * 0.55 + Math.sin(i * 2) * 0.2, nz = z + Math.sin(a) * i * 0.55; const q = [nx, Hy(nx, nz) + 0.22 - i * 0.04, nz]; if (clear(nx, nz, 0.3) && !(nx > 18 && nx < 33 && nz > 21 && nz < 33)) roots.push(stick(p, q, 0.26 - i * 0.035, '#6a4a30', 7, 0.23 - i * 0.035), at(ball_(8, 6), '#6a4a30', q, null, 0.23 - i * 0.035)); p = q; }
    }
    add(solid(roots, mats_().trunk));
    MK = 0;
    // 落ち葉。森の道と地面
    const fallen = [];
    for (const s of S) if (s.reg === 1) for (let i = 0; i < 3; i++) { const x = s.x + (r() - 0.5) * s.hw * 2.6, z = s.z + (r() - 0.5) * s.hw * 2.6, on = !clear(x, z, -0.1); if (on && (x > 20.5 && x < 29.5) && Math.abs(z - 22) < 2) continue; fallen.push([x, (on ? s.y : Hy(x, z)) + 0.03, z, r() * 7, 0, 0, 0.45 + r() * 0.4, ['#c87828', '#a85020', '#d8a838', '#8a4a20'][Math.floor(r() * 4)]]); }
    inst(leafGeo, leafMat, fallen);

    // 草むら
    const tuft = (() => { const p = []; for (let i = 0; i < 5; i++) { const a = i * 1.3, l = 0.32 + (i % 3) * 0.1; p.push(at(new THREE.ConeGeometry(1, 1, 3, 1, true), '#ffffff', [Math.cos(a) * 0.11, l / 2, Math.sin(a) * 0.11], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], [0.03, l, 0.03])); } return mergeGeometries(p); })();
    const tuftMat = tex(new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: false }), 0);
    const tufts = [], grass = (x0, z0, x1, z1, n, cols) => scatter(x0, z0, x1, z1, n, 0.1, (x, z, y) => { if (y < WATER + 0.1) return false; tufts.push([x, y - 0.03, z, r() * 7, 0, 0, 0.8 + r() * 0.8, cols[Math.floor(r() * cols.length)]]); });
    grass(28, 24, 68, 48, 200, ['#98943c', '#c0aa58', '#747c34']);
    grass(2, 4, 40, 34, 220, ['#607028', '#8c842c', '#b0944c']);
    grass(-24, -30, 8, -6, 170, ['#708038', '#a09848', '#586830']);
    grass(-50, -46, -18, -24, 80, ['#a8944c', '#8c8c3c']);
    grass(-64, -28, -30, 30, 210, ['#7c8c38', '#a89c48', '#5c7430']);
    grass(-36, -66, 2, -34, 110, ['#7c8c38', '#a89c48', '#5c7430']);
    // 遠い台地のアカシア。手前の木と同じ形を、面を減らして作る
    {
      const q = rng(61), trunk = [], crown = [], top = [], pad = rockG(5, 1, 0.14);
      for (let n = 0, k = 0; k < 300 && n < 22; k++) {
        const west = n % 3 !== 2, x = west ? -64 + q() * 36 : -36 + q() * 38, z = west ? -30 + q() * 54 : -68 + q() * 30, y = Hy(x, z), s = 0.9 + q() * 0.7;
        if (!clear(x, z, 4) || y < WATER + 0.3) continue;
        n++; MK = 5;
        trunk.push(stick([x, y - 0.4, z], [x + 0.3 * s, y + 1.3 * s, z], 0.16 * s, '#5c4030', 4, 0.1 * s), stick([x + 0.3 * s, y + 1.3 * s, z], [x - 0.5 * s, y + 2.3 * s, z], 0.08 * s, '#5c4030', 3), stick([x + 0.3 * s, y + 1.3 * s, z], [x + 1.1 * s, y + 2.2 * s, z - 0.3], 0.07 * s, '#5c4030', 3));
        for (const [dx, dy, dz, w] of [[-0.6, 2.35, 0.2, 1.1], [1.1, 2.25, -0.3, 0.9], [0.3, 2.62, 0.1, 1.2]]) {
          crown.push(at(pad, '#3c5c24', [x + dx * s, y + dy * s, z + dz * s], null, [w * s * 0.62, 0.12 * s, w * s * 0.55]));
          for (let i = 0; i < 16; i++) { const a = q() * 7, e = (0.45 + 0.6 * q()) * w * s * 0.75; top.push([x + dx * s + Math.cos(a) * e, y + dy * s + (q() - 0.4) * 0.24 * s, z + dz * s + Math.sin(a) * e, a, (q() - 0.5) * 0.5, (q() - 0.5) * 0.4, 0.95 * s, ['#4c7c2c', '#649038', '#386424'][i % 3]]); }
        }
      }
      MK = 0;
      for (const m of [add(solid(trunk)), add(solid(crown)), ...inst(leafGeo, leafMat, top.filter((_, i) => i % 4 !== 3), false, 80)]) m.userData.keep = true;
    }
    {
      // 遠い谷の木立は小さな丸い塊
      const q = rng(83), dots = [];
      for (let i = 0; i < 2600 && dots.length < 150; i++) {
        const x = -66 + q() * 92, z = -76 + q() * 92, grove = vnoise(x * 0.13, 7, z * 0.13);
        if (x + z > -40 || grove < 0.55 || !clear(x, z, 6) || Math.hypot(x + 36, z + 42) < 20 || Math.hypot(x + 40, z + 56) < 34) continue;
        const y = Hy(x, z); if (y < WATER + 0.2 && x > -30) continue;
        const k = 0.4 + q() * q() * 0.6; dots.push([x, y + k * 0.55, z, q() * 6, 0, 0, k, ['#38481c', '#4c5824', '#2c4020', '#5c5c28'][Math.floor(q() * 4)], [k * 1.15, k * 0.85, k * 1.1]]);
      }
      // 大地と同じ傾け方をするように、大地の側に置く
      const base = rockG(8, 0, 0.2), woods = new THREE.Mesh(mergeGeometries(dots.map(([x, y, z, turn, , , , color, size]) => {
        const g = base.clone().scale(...size).rotateY(turn).translate(x, y, z), c = C(color);
        g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
        return g;
      })), new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true }));
      woods.receiveShadow = true; fixed.add(woods); tilted(woods);
    }
    // 台地の踏み分け道。土の色の明るいすじ
    {
      const P = [], Q = [], c = C('#e8c48c');
      for (const pts of [[[-64, 14], [-50, 6], [-44, -8], [-33, -14], [-30, -26]], [[-52, 26], [-46, 12], [-50, 6]], [[-30, -26], [-18, -40], [-20, -54], [-6, -66]], [[-44, -8], [-58, -20], [-66, -36]]]) {
        const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = 40;
        const row = (i) => { const p = curve.getPoint(i / n), d = curve.getTangent(i / n), w = 0.8 + 0.2 * Math.sin(i * 1.7); return [-1, 0, 1].map((e) => { const x = p.x - d.z * w * e, z = p.z + d.x * w * e; return [x, Hy(x, z) + 0.09, z]; }); };
        const ok = Array.from({ length: n + 1 }, (_, i) => { const [, [x, y, z]] = row(i); return clear(x, z, 1) && y >= WATER + 0.2; });
        // 途切れる所の手前で薄くする
        const fade = (i) => clamp(([-3, -2, -1, 1, 2, 3].filter((o) => ok[i + o]).length - 3) / 3) * (ok[i] ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const a = row(i), b = row(i + 1), fa = fade(i), fb = fade(i + 1);
          if (!fa && !fb) continue;
          for (let j = 0; j < 2; j++) for (const [v, e, f] of [[a[j], j, fa], [a[j + 1], j + 1, fa], [b[j + 1], j + 1, fb], [a[j], j, fa], [b[j + 1], j + 1, fb], [b[j], j, fb]]) { P.push(...v); Q.push(c.r, c.g, c.b, e === 1 ? f : 0); }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 4)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.userData.fx = true; m.receiveShadow = true; fixed.add(m); tilted(m);
    }
    // 森の地面。落ち葉と下草と、こもれ日の明るいまだら
    {
      const q = rng(63), litter = [], herbs = [];
      for (let n = 0, k = 0; k < 4000 && n < 420; k++) { const x = 8 + q() * 30, z = 10 + q() * 26, y = Hy(x, z); if (!clear(x, z, 0.1) || y < 3) continue; n++; litter.push([x, y + 0.04, z, q() * 7, (q() - 0.5) * 0.4, (q() - 0.5) * 0.4, 0.5 + q() * 0.5, ['#c8782c', '#8c5424', '#d8a840', '#6c4020', '#7c8c30'][Math.floor(q() * 5)]]); }
      inst(leafGeo, leafMat, litter, false, 40);
      for (let n = 0, k = 0; k < 3000 && n < 90; k++) { const x = 8 + q() * 30, z = 10 + q() * 26, y = Hy(x, z); if (!clear(x, z, 0.4) || y < 3) continue; n++; for (let i = 0; i < 4; i++) herbs.push([x, y + 0.08, z, i * 1.57 + q(), 0, 0.35 + q() * 0.4, 0.7 + q() * 0.6, ['#3c7c2c', '#5c9434', '#2c6428'][n % 3]]); }
      inst(leafThick, leafMat, herbs, false, 40);
      const spot = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
      const P = [], U = [];
      for (let n = 0, k = 0; k < 2000 && n < 110; k++) {
        const x = 9 + q() * 30, z = 10 + q() * 26, w = 0.3 + q() * q() * 1.1, a = q() * 3;
        if (!clear(x, z, 0.3) || Hy(x, z) < 3) continue; n++;
        const c = Math.cos(a) * w, d = Math.sin(a) * w, v = [[x - c, z - d], [x + d * 0.6, z - c * 0.6], [x + c, z + d], [x - d * 0.6, z + c * 0.6]].map(([X, Z]) => [X, Hy(X, Z) + 0.1, Z]), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (const i of [0, 2, 1, 0, 3, 2]) { P.push(...v[i]); U.push(...uv[i]); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: spot, color: '#ffd878', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.userData.fx = true; add(m);
    }
    // 下り道の付け根。石の足場の角が道の上に三角に出るので、土を敷いて隠す
    {
      const rim = [[-21, -26], [-19.3, -26], [-18.7, -24.9], [-19.2, -23.9], [-20.3, -24], [-21, -24.6]], P = [], U = [];
      for (let i = 0; i < rim.length; i++) for (const [x, z] of [[-20.2, -25.2], rim[(i + 1) % rim.length], rim[i]]) { P.push(x, 2.212, z); U.push(x / 4, z / 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, tex(new THREE.MeshStandardMaterial({ color: '#b07c50', roughness: 0.95, side: THREE.DoubleSide }), 11)); m.receiveShadow = true; add(m);
    }

    // ---- 1 崖の朝 ----
    // 雲の海
    const puff = new THREE.SphereGeometry(1, 8, 5), cloudMat = new THREE.MeshStandardMaterial({ color: '#fff4ec', roughness: 1, emissive: C('#c8a8b0'), emissiveIntensity: 0.4 }), clouds = [];
    // ふちを溶かして霧の塊にする
    cloudMat.transparent = true; cloudMat.depthWrite = false;
    cloudMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n{ float f = abs(dot(normalize(vNormal), normalize(vViewPosition))), q = sin(vViewPosition.x * 2.1 + sin(vViewPosition.y * 3.3)) * sin(vViewPosition.y * 2.7 + sin(vViewPosition.x * 1.4)); gl_FragColor.a *= 0.62 * pow(smoothstep(0.08, 1.0, f + 0.16 * q), 1.6); }'); };
    cloudMat.customProgramCacheKey = () => 'coffee-cloud';
    for (let i = 0; i < 6000 && clouds.length < 460; i++) {
      const x = 16 + r() * 76, z = -8 + r() * 82; if (x + z < 34 || Hy(x, z) > -3) continue;
      const s = 1.6 + r() * 2.6; clouds.push([x, -1.4 + r() * 1.4 - s * 0.2, z, r() * 3, 0, 0, s]);
    }
    const cg = puff.clone(); cg.scale(1, 0.45, 1); const cm = inst(cg, cloudMat, clouds.filter((_, i) => i % 6 !== 5), false, 30); cm.forEach((m) => { m.receiveShadow = false; });
    anim.push((t) => { for (const m of cm) { m.position.x = Math.sin(t * 0.08) * 1.2; m.position.z = -Math.sin(t * 0.08) * 1.2; } });
    // 崖の上の平たい木（アカシア）と岩の柱
    const flatTree = (x, z, s) => {
      MK = 5;
      const y = Hy(x, z), p = [stick([x, y - 0.6, z], [x + 0.3 * s, y + 1.3 * s, z], 0.17 * s, '#5c4030', 6, 0.11 * s), stick([x + 0.3 * s, y + 1.3 * s, z], [x - 0.5 * s, y + 2.3 * s, z + 0.2], 0.1 * s, '#5c4030'), stick([x + 0.3 * s, y + 1.3 * s, z], [x + 1.1 * s, y + 2.2 * s, z - 0.3], 0.09 * s, '#5c4030')];
      for (const [dx, dy, dz, q] of [[-0.6, 2.4, 0.2, 1.2], [1.1, 2.3, -0.3, 1.0], [0.3, 2.65, 0.1, 1.3]]) p.push(at(rockG(5, 2, 0.14), '#2c4c20', [x + dx * s, y + dy * s, z + dz * s], null, [q * s * 0.7, 0.13 * s, q * s * 0.6]));
      const top = [];
      for (const [dx, dy, dz, q] of [[-0.6, 2.4, 0.2, 1.2], [1.1, 2.3, -0.3, 1.0], [0.3, 2.65, 0.1, 1.3]]) for (let i = 0; i < 90; i++) { const a = r() * 7, k = Math.sqrt(r()) * q * s; top.push([x + dx * s + Math.cos(a) * k, y + dy * s + (r() - 0.3) * 0.3 * s, z + dz * s + Math.sin(a) * k, a, (r() - 0.5) * 0.5, (r() - 0.5) * 0.4, 0.75 * s, ['#4c7c2c', '#649038', '#386424'][i % 3]]); }
      inst(leafThick, leafMat, top);
      add(solid(p)); MK = 0;
    };
    for (const [x, z, s] of [[53.5, 35.6, 1.0], [43, 35.4, 0.8], [30.6, 37.4, 1.1], [36, 33.6, 0.7]]) if (clear(x, z, 0.4) && Hy(x, z) > -3) flatTree(x, z, s);

    // ---- 3 花の丘。黄色い花がいちめんに咲く ----
    const flower = (() => {
      const p = [at(coneG(3), '#5c8c2c', [0, 0.17, 0], null, [0.025, 0.36, 0.025])];
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.push(at(new THREE.CircleGeometry(1, 4), '#ffd018', [Math.cos(a) * 0.11, 0.36, Math.sin(a) * 0.11], [-Math.PI / 2 + 0.14, -a, 0], [0.13, 0.08, 1])); }
      p.push(at(coneG(6), '#c86c08', [0, 0.38, 0], null, [0.06, 0.04, 0.06]));
      return mergeGeometries(p);
    })();
    const flowers = [];
    scatter(-10, -18, 24, 8, 520, 0.12, (x, z, y) => { if (H(x, z).reg !== 2 || y < WATER + 0.3) return false; flowers.push([x, y - 0.02, z, r() * 7, (r() - 0.5) * 0.25, 0, 0.9 + r() * 0.7]); });
    const fm = inst(flower, paint(), flowers, false, 12);
    // 風の波。花をゆらす
    const fo = new THREE.Object3D(); let tick = 0;
    anim.push((t) => {
      if ((tick++ & 1) || Math.abs(world.ball.x + world.ball.z) > 26) return;
      for (const m of fm) {
        if (!m.visible) continue;
        m.userData.list.forEach((q, i) => { const w = Math.sin(t * 2.2 - (q[0] - q[2]) * 0.55) * 0.28; fo.position.set(q[0], q[1], q[2]); fo.rotation.set(q[4] + w * 0.6, q[3], w); fo.scale.setScalar(q[6]); fo.updateMatrix(); m.setMatrixAt(i, fo.matrix); });
        m.instanceMatrix.needsUpdate = true;
      }
    });

    // ---- 4 川と滝 ----
    // 水。浅い所は底が透け、深い所は暗い。滝の落ち口は白い泡
    const wg = new THREE.PlaneGeometry(34, 28, 56, 46), wp = wg.attributes.position, wc = new Float32Array(wp.count * 4), gc = new Float32Array(wp.count * 4);
    {
      const shallow = C('#8fd4bc'), mid = C('#23808c'), deep = C('#07303e'), white = C('#f4fcff'), c = new THREE.Color();
      for (let i = 0; i < wp.count; i++) {
        const x = -12 + wp.getX(i), z = -15 - wp.getY(i), far = Math.hypot(x + 13, (z + 15) * 1.1), d = Math.max(0, WATER - Hy(x, z));
        const t = clamp(0.5 * d + 0.5 * d * clamp((10.5 - far) / 5));
        c.copy(shallow).lerp(mid, smooth(t * 2)).lerp(deep, smooth(t * 2 - 1));
        let alpha = d <= 0 ? 0 : 0.3 + 0.66 * smooth(t * 1.7);
        // 落ち口は (-20.5, -11) を中心に、崖に沿って伸びる
        const u = ((x + 20.5) - (z + 11)) * 0.7071, v = ((x + 20.5) + (z + 11)) * 0.7071, fq = Math.hypot(Math.max(0, Math.abs(u) - 2.3), v - 0.3);
        const foam = clamp(1.05 - fq / 2 + 0.55 * Math.sin(u * 4.1 + v * 3) * Math.sin(v * 5.3 - u * 1.7)) * 0.8;
        c.lerp(white, foam); alpha = Math.max(alpha, foam * 0.97);
        alpha *= clamp((13.6 - far) / 1.5);
        wc.set([c.r, c.g, c.b, alpha], i * 4); gc.set([1, 1, 1, alpha * (1 - foam * 0.6)], i * 4);
      }
    }
    wg.setAttribute('color', new THREE.BufferAttribute(wc, 4));
    const ripple = canvasTex(256, (g, s) => { const q = rng(33); g.clearRect(0, 0, s, s); g.lineCap = 'round'; for (let i = 0; i < 150; i++) { const x = q() * s, y = q() * s, l = 8 + q() * 26, a = 0.25 + q() * 0.6; g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 0.8 + q() * 1.8; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 2 - q() * 3, x + dx + l, y + dy); g.stroke(); } } });
    ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping; ripple.repeat.set(5, 4);
    const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.14, metalness: 0.15, transparent: true, depthWrite: false, emissive: C('#04181e'), emissiveIntensity: 0.6 }));
    water.rotation.x = -Math.PI / 2; water.position.set(-12, WATER, -15); water.userData.fx = true; water.receiveShadow = true; add(water);
    const sheen = wg.clone(); sheen.setAttribute('color', new THREE.BufferAttribute(gc, 4));
    const glint = new THREE.Mesh(sheen, new THREE.MeshBasicMaterial({ map: ripple, vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }));
    glint.rotation.x = -Math.PI / 2; glint.position.set(-12, WATER + 0.09, -15); glint.userData.fx = true; glint.renderOrder = 1; add(glint);
    anim.push((t) => { for (let i = 0; i < wp.count; i++) wp.setZ(i, Math.sin(wp.getX(i) * 1.6 + t * 2) * Math.sin(wp.getY(i) * 1.3 - t * 1.4) * 0.05 + Math.sin(wp.getX(i) * 3.7 - wp.getY(i) * 2.9 + t * 3.3) * 0.018); wp.needsUpdate = true; wg.computeVertexNormals(); ripple.offset.set((t * 0.025) % 1, Math.sin(t * 0.4) * 0.02); });
    // 浅い底の小石
    {
      const pebbles = [], q = rng(71);
      for (let i = 0; i < 900 && pebbles.length < 260; i++) { const x = -27 + q() * 30, z = -28 + q() * 25, y = Hy(x, z), d = WATER - y; if (d < 0.04 || d > 0.7 || Math.hypot(x + 13, (z + 15) * 1.1) > 13) continue; const k = 0.09 + q() * q() * 0.3; pebbles.push([x, y + k * 0.25, z, q() * 6, 0, 0, k, ['#a89470', '#7c6c58', '#b4a47c', '#5c544a', '#8c6c48'][Math.floor(q() * 5)], [k * 1.3, k * 0.55, k]]); }
      inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), pebbles, false);
    }
    // 黒い岩の足もとと、まわりの岩
    const rk = [];
    MK = 4;
    const rocks = [0, 1, 2, 3, 4, 5].map((i) => rockG(i, 2, 0.22));
    // 飛び石の柱。横腹はでこぼこ
    for (const [x, y, z, rad] of st.ROCKS) {
      const g = new THREE.CylinderGeometry(rad * 0.9, rad * 1.14, y - 0.5, 36, 7, true), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), h = p.getY(i), k = 1 + 0.09 * Math.sin(a * 5 + h * 2.3 + x) + 0.06 * Math.sin(a * 11 - h * 5 + z) - (h > (y - 0.5) * 0.45 ? 0.04 : 0); p.setXYZ(i, p.getX(i) * k, h, p.getZ(i) * k); }
      g.computeVertexNormals();
      rk.push(at(g, '#4a464c', [x, (y - 0.3 + 0.2) / 2, z]));
      for (let i = 0; i < 9; i++) { const a = i * 0.71 + x; rk.push(at(rocks[i % 6], i % 3 ? '#3c3a40' : '#565058', [x + Math.cos(a) * rad * 0.94, WATER + 0.1 + (i % 4) * (y - WATER - 0.9) / 4, z + Math.sin(a) * rad * 0.94], [0, a, 0], [0.45, 0.3 + (i % 3) * 0.15, 0.45])); }
    }
    const wetRocks = [];
    scatter(-24, -28, 2, -4, 22, 1.0, (x, z, y) => { if (hides(x, z, y + 1, 0.4)) return false; const s = 0.6 + r() * 1.1, yy = Math.max(y, WATER - 0.1), a = r() * 3; wetRocks.push(at(rockG(Math.floor(a * 9), 2, 0.34), '#ffffff', [x, yy, z], [0, a * 2, 0], [s * 1.05, s * 0.62, s * 0.9])); });
    // 滝の崖。玉の道の奥に立つ
    const FX = -21, FZ = -11.5, moss = [], hang = [];
    for (let i = -9; i <= 9; i++) {
      const x = FX + i * 0.8 - Math.abs(i) * 0.08, z = FZ - i * 0.8 - Math.abs(i) * 0.08, h = 8.6 + Math.sin(i * 1.9) * 0.9 - (Math.abs(i) > 5 ? (Math.abs(i) - 5) * 1.3 : 0), in_ = Math.abs(i) < 4 ? -0.7 : 0;
      MK = 10;
      // てっぺんの苔と、垂れる草
      if (Math.abs(i) > 6) continue;
      for (let k = 0; k < 24; k++) { const a = r() * 6.28, q = 0.4 + r() * 0.85, out = q > 0.95; hang.push([x - 1.2 + in_ + Math.cos(a) * q, h + 0.42 - q * q * 0.35, z - 1.2 + in_ + Math.sin(a) * q, -a, 0, out ? -1.1 - r() * 0.3 : 0.3 - r() * 0.6, 0.6 + r() * 0.7, ['#3c7c2c', '#5c9434', '#2c6428'][k % 3]]); }
    }
    add(solid(rk, mats_().stone));
    // 崖の岩肌。s は崖に沿う向き(右が正)、n は手前
    const at2 = (s, n, y) => [FX - 1.2 + (s + n) * 0.7071, y, FZ - 1.2 + (n - s) * 0.7071];
    const topOf = (s) => { const i = s / 1.13; return 9.0 + 0.55 * Math.sin(i * 1.9) - Math.max(0, Math.abs(i) - 5) * 1.3 - 0.85 * smooth((2.1 - Math.abs(s)) / 0.8); };
    const face = (s, y) => {
      const t = s + (vnoise(s * 0.8, y * 0.8, 2) - 0.5) * 0.9, u = y + (vnoise(s * 0.7, y * 0.7, 9) - 0.5) * 0.9, w = cell(t * 0.62, u * 0.95, 3.5), w2 = cell(t * 1.7, u * 2.4, 8.5);
      return 1.75 - (y - 1.5) * 0.055 - 0.16 * Math.floor(y / 1.8) - 0.75 * smooth((4 - Math.abs(s)) / 1.2) - Math.max(0, Math.abs(s) - 9.3) * 1.4 + 1.3 * smooth((2.6 - y) / 1.6) * smooth((Math.abs(s) - 2.6) / 1.2) * vnoise(s * 0.9, y, 4)
        + (w.id - 0.5) * 1.15 * smooth(w.edge * 3.2) + 0.28 * smooth(w.edge * 1.6) - 0.34 * (1 - smooth(w.edge * 5)) + (w2.id - 0.5) * 0.22 * smooth(w2.edge * 3) - 0.08 * (1 - smooth(w2.edge * 5));
    };
    const fallWet = (x, y, z) => { const s = ((x - FX) - (z - FZ)) * 0.7071; return Math.max(1.15 * smooth((5.4 - Math.abs(s)) / 2), nearWater(x, y)); };
    {
      const P = [], I = [], NS = 92, NF = 40, rows = NF + 8;
      for (let i = 0; i <= NS; i++) {
        const s = -11 + 22 * i / NS, top = topOf(s), back = -1.3, y1 = top - 0.45, n1 = face(s, y1);
        for (let j = 0; j <= NF; j++) { const y = 0.3 + (y1 - 0.3) * j / NF; P.push(...at2(s + (vnoise(s * 3, y * 3, 1) - 0.5) * 0.12, face(s, y), y + (vnoise(s * 2.3, y * 2.3, 5) - 0.5) * 0.14)); }
        for (let j = 1; j <= 4; j++) { const a = j / 4 * Math.PI / 2; P.push(...at2(s, n1 - 0.45 * (1 - Math.cos(a)), y1 + 0.45 * Math.sin(a) + (vnoise(s * 2, j, 3) - 0.5) * 0.14)); }
        for (let j = 1; j <= 4; j++) { const n = n1 - 0.45 + (back - n1 + 0.45) * j / 4; P.push(...at2(s, n, top - (j === 4 ? 0.6 : 0) + (vnoise(s * 1.6, n * 2, 7) - 0.5) * 0.45)); }
      }
      const R = rows + 1;
      for (let i = 0; i < NS; i++) for (let j = 0; j < rows; j++) { const a = i * R + j, b = a + R; I.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      paintRock(g, fallWet);
      const m = new THREE.Mesh(g, rockMat()); m.receiveShadow = true; add(m);
      // 足もとに崩れた丸い岩
      const rubble = [], q = rng(57);
      for (let k = 0; k < 17; k++) { const s = -9.6 + k * 1.2 + q() * 0.6, w = 0.4 + q() * 0.55; if (Math.abs(s) < 3) continue; const p = at2(s, Math.max(1.5, face(s, 1.8)) + q() * 0.6, WATER + q() * 0.3); rubble.push(at(rockG(k + 3, 2, 0.32), '#ffffff', p, [q() * 0.5, q() * 6, q() * 0.4], [w, w * (0.6 + q() * 0.4), w * 0.9])); }
      wetRocks.push(...rubble);
      // 段の上の草と苔
      for (let k = 0; k < 420; k++) { const s = -9.5 + q() * 19, y = 3 + q() * 6.5; if (Math.abs(s) < 3.6 || y > topOf(s) - 0.3) continue; const n = face(s, y); if (n - face(s, y + 0.25) < 0.16) continue; for (let e = 0; e < 4; e++) { const p = at2(s + (q() - 0.5) * 0.5, n - 0.08, y + 0.03); hang.push([p[0], p[1], p[2], q() * 6.3, 0, 0.3 - q() * 0.8, 0.34 + q() * 0.3, ['#54782c', '#7c8c34', '#3c6428', '#a09444'][Math.floor(q() * 4)]]); } }
      for (let k = 0; k < 150; k++) { const s = -9.5 + q() * 19; if (Math.abs(s) < 2.4) continue; const p = at2(s, face(s, topOf(s) - 0.45) - 0.15 - q() * 0.8, topOf(s)); hang.push([p[0], p[1], p[2], q() * 6.3, 0, 0.6 - q() * 1.2, 0.4 + q() * 0.3, ['#54782c', '#7c8c34', '#a09444'][Math.floor(q() * 3)]]); }
    }
    for (const g of wetRocks) paintRock(g, nearWater);
    // 飛び石と岩場の下は大岩。四角い台の形を隠す
    const stacks = st.ROCKS.map(([x, y, z, r], i) => boulder(x, z, r * 0.99, r * 0.99, y - 0.07, WATER - 0.6, i * 3 + 1));
    stacks.push(boulder(-4, -14, 2.12, 2.12, 4.92, WATER - 0.8, 11, 7, 64, 18), boulder(-18.5, -23.5, 2.62, 2.62, 2.12, WATER - 0.6, 17, 7, 56, 8));
    for (const g of stacks) paintRock(g, nearWater);
    add(solid([...wetRocks, ...stacks.map((g) => { const o = g.toNonIndexed(); o.setAttribute('mk', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count), 1)); o.setAttribute('kEdge', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 4), 4)); return o; })], rockMat()));
    inst(leafThick, leafMat, hang);
    MK = 0;
    // 滝。落ち口でひとまとまりになり、途中で筋に分かれ、下ほど白く砕ける
    const feet = [];
    {
      const streak = (seed, gaps) => canvasTex(256, (g, s) => {
        const q = rng(seed); g.fillStyle = gaps ? '#c4c4c4' : '#b4b4b4'; g.fillRect(0, 0, s, s);
        for (let i = 0; i < (gaps ? 210 : 320); i++) { const v = gaps ? (q() < 0.55 ? 255 : 20) : (q() < 0.6 ? 255 : 130), x = q() * s, y = q() * s, w = 1.5 + q() * (gaps ? 6 : 5), l = 34 + q() * 110; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const gr = g.createLinearGradient(0, y + dy, 0, y + dy + l); gr.addColorStop(0, `rgba(${v},${v},${v},0)`); gr.addColorStop(0.7, `rgba(${v},${v},${v},${0.5 + q() * 0.5})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.beginPath(); g.ellipse(x + dx, y + dy + l / 2, w, l / 2, 0, 0, 7); g.fill(); } }
      });
      const water = [streak(8, false), streak(21, true)];
      for (const t of water) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
      anim.push((t) => { water[0].offset.y = (t * 0.95) % 1; water[1].offset.y = (t * 0.95) % 1; });
      const hi = C('#2c849c'), mid = C('#8cd0dc'), lo = C('#ffffff'), c = new THREE.Color();
      const q = rng(5), geos = [];
      const ribbon = ({ s0, s1, w0, w1, off = 0, a = 1, end = 1, white = 0, lip = true }) => {
        const P = [], UV = [], COL = [], I = [], N = 40, ph = q() * 7, us = q(), rows = [];
        const top = topOf(s0) + 0.1, n0 = face(s0, top - 0.55) + 0.05;
        if (lip) for (let j = 0; j < 4; j++) { const k = j / 4; rows.push({ s: s0 * (0.75 + 0.25 * k), n: -1.25 + (n0 + 1.25) * k, y: top + 0.04 - 0.1 * k * k, w: w0, k: 0, a: j ? 1 : 0, v: -0.5 + k * 0.4 }); }
        for (let j = 0; j <= N; j++) {
          const k = j / N * end, y = top - 0.1 - (top - 0.1 - WATER) * k ** 1.3, s = s0 + (s1 - s0) * k ** 1.5 + Math.sin(k * 8 + ph) * 0.13 * k, w = w0 + (w1 - w0) * k;
          let f = -9; for (const ds of [-0.5, 0, 0.5]) for (const dy of [-0.2, 0.15]) f = Math.max(f, face(s + ds * w, y + dy));
          rows.push({ s, n: Math.max(n0 + 1.35 * Math.sqrt(k), f + 0.2), y, w, k, a: end < 1 ? 1 - smooth((k / end - 0.45) / 0.55) : 1, v: k * 2.2 });
        }
        for (let pass = 0; pass < 3; pass++) for (let j = 5; j < rows.length - 1; j++) rows[j].n = Math.max(rows[j].n, (rows[j - 1].n + rows[j + 1].n) / 2);
        rows.forEach((r) => {
          c.copy(hi).lerp(mid, smooth(r.k * 0.6 + 0.55 + white)).lerp(lo, smooth(r.k * 1.0 + 0.3 + white));
          [[-0.5, 0], [-0.28, 0.85], [0, 1], [0.28, 0.85], [0.5, 0]].forEach(([u, al], i) => {
            P.push(...at2(r.s + u * r.w, r.n + off + (0.5 - Math.abs(u)) * 0.26 * Math.min(1.4, r.w), r.y)); UV.push(us + u * r.w * 0.8, r.v); COL.push(c.r, c.g, c.b, al * a * r.a);
          });
        });
        for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < 4; i++) { const x = j * 5 + i; I.push(x, x + 5, x + 1, x + 1, x + 5, x + 6); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(COL, 4)); g.setIndex(I); geos.push(g);
        if (end >= 1) feet.push(rows[rows.length - 1]);
      };
      // まとまった本流、そこから分かれる筋、横に離れる糸
      ribbon({ s0: 0, s1: 0, w0: 3.0, w1: 3.1, end: 0.6, a: 1 });
      ribbon({ s0: 0, s1: 0.1, w0: 2.2, w1: 2.6, off: -0.05, a: 0.85, end: 0.82 });
      for (const [s0, s1, w0, w1] of [[-0.95, -2.6, 0.85, 0.65], [-0.35, -0.9, 0.95, 0.8], [0.3, 0.65, 1.0, 0.9], [0.95, 2.35, 0.75, 0.65]]) ribbon({ s0, s1, w0, w1, off: 0.06 });
      for (const [s0, s1, w0, w1] of [[-0.6, -1.7, 0.28, 0.55], [0, -0.15, 0.34, 0.6], [0.65, 1.35, 0.3, 0.55]]) ribbon({ s0, s1, w0, w1, off: 0.2, white: 0.55, a: 0.92 });
      for (const [s0, s1] of [[-1.3, -3.5], [1.3, 3.3], [1.15, 2.85]]) ribbon({ s0, s1, w0: 0.14, w1: 0.34, off: 0.1, white: 0.3 });
      const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ map: water[0], alphaMap: water[1], vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.userData.fx = true; m.userData.keep = true; m.renderOrder = 2; add(m);
    }
    const soft = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
    const puffs = (n, size, color, opacity, f) => {
      const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ map: soft, size, color, transparent: true, opacity, depthWrite: false })); m.userData.fx = true; m.frustumCulled = false; add(m);
      anim.push((t) => { for (let i = 0; i < n; i++) f(a, i, t); g.attributes.position.needsUpdate = true; });
      return m;
    };
    const hash = (i) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h); };
    const foot = (i) => feet[i % feet.length], lipN = face(0, 7.4);
    // 滝つぼで盛り上がる白い水
    puffs(120, 1.15, '#ffffff', 0.6, (a, i, t) => { const f = foot(i), u = (i * 0.618) % 1 - 0.5, v = (i * 0.381) % 1; a.set(at2(f.s + u * 1.3, f.n + v * 0.9 - 0.2, WATER + 0.12 + v * 0.18 + Math.abs(Math.sin(t * 4.3 + i * 2.1)) * 0.24), i * 3); });
    // はね上がる粒
    puffs(240, 0.16, '#f4fcff', 0.9, (a, i, t) => { const f = foot(i), k = (t * (0.9 + (i % 5) * 0.14) + hash(i)) % 1, u = hash(i + 0.3) - 0.5, v = hash(i + 0.7); a.set(at2(f.s + u * (0.8 + k * 1.8), f.n + 0.2 + (v - 0.3) * k * 1.9, WATER + 0.15 + 4 * k * (1 - k) * (0.4 + v * 1.1)), i * 3); });
    // 裾の霧
    puffs(80, 3.0, '#eefaff', 0.19, (a, i, t) => { const k = (t * 0.16 + hash(i)) % 1, u = (hash(i + 0.3) - 0.5) * 6.6; a.set(at2(u * (1 + k * 0.2), 1.6 + hash(i + 0.7) * 1.4 + k * 1.3, WATER + 0.35 + k * 3.2), i * 3); });
    // 落ち口の白いしぶき
    puffs(50, 0.45, '#ffffff', 0.55, (a, i, t) => { const k = (t * 0.8 + i * 0.173) % 1, u = ((i * 0.618) % 1 - 0.5) * 3; a.set(at2(u, lipN + 0.1 + k * 0.8, 8.3 - k * k * 1.6), i * 3); });
    // 虹
    const bow = new THREE.Group(); ['#ff5050', '#ff9830', '#ffe040', '#60d860', '#40b0f0', '#5060e0', '#a050d0'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(5.4 - i * 0.2, 0.1, 4, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.42, depthWrite: false })); m.userData.fx = true; bow.add(m); });
    put(bow, FX + 1.6, WATER + 0.6, FZ + 0.4, Math.PI / 4);

    // ---- 5 干し場の庭 ----
    // むしろ。赤と金の実を丸く干してある。道はその上を通る
    const drying = [], mats = [];
    const spread = (x, z, rad, seed) => {
      const q = rng(seed), y = Hy(x, z) > 1.3 ? Hy(x, z) : (x > -40 && x < -25 && z > -44 && z < -28 ? 1.4 : 1.12);
      MK = 6;
      mats.push(at(new THREE.CircleGeometry(rad, 40), '#d8b878', [x, y + 0.015 + seed * 0.0006, z], [-Math.PI / 2, 0, 0]), at(new THREE.TorusGeometry(rad, 0.07, 4, 32), '#8a5a2c', [x, y + 0.03, z], [Math.PI / 2, 0, 0]));
      const bands = ['#c81c24', '#e8a828', '#8c1428', '#e86420'];
      for (let ring = 0.2; ring < rad - 0.12; ring += 0.19) { const col = bands[(Math.floor(ring / 0.57) + seed) % 4], n = Math.floor(ring * 2 * Math.PI / 0.2); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + q() * 0.04; drying.push([x + Math.cos(a) * ring, y + 0.04, z + Math.sin(a) * ring, 0, 0, 0, 0.8 + q() * 0.25, col]); } }
    };
    spread(-28.6, -32, 1.9, 1); spread(-33.6, -35.6, 2.5, 2); spread(-34.5, -42, 2.2, 3); spread(-29, -39, 1.8, 0); spread(-38.6, -35, 1.6, 2);
    add(solid(mats)); MK = 0; inst(dryGeo, berryMat, drying);
    // 大きな編みかご。渦の模様
    const basket = (x, z, s) => {
      const y = 1.3, p = [];
      MK = 6;
      for (let i = 0; i < 7; i++) p.push(at(new THREE.TorusGeometry(1, 0.11, 4, 22), ['#c89448', '#a86c2c', '#c89448', '#8c2c24'][i % 4], [x, y + i * 0.14 * s, z], [Math.PI / 2, 0, 0], [s * (0.55 + Math.sin((i + 1) / 8 * Math.PI) * 0.45 + i * 0.02), s * (0.55 + Math.sin((i + 1) / 8 * Math.PI) * 0.45 + i * 0.02), s]));
      for (let i = 0; i < 90; i++) { const a = i * 0.34, q = i / 90 * 0.62 * s; p.push(at(ball_(5, 4), Math.floor((a / 2.1)) % 2 ? '#8c2c24' : '#e0b060', [x + Math.cos(a) * q, y + 0.82 * s, z + Math.sin(a) * q], [0, -a, 0], [0.13 * s, 0.07 * s, 0.08 * s])); }
      add(solid(p, mats_().straw)); MK = 0;
    };
    basket(-37.4, -31, 1.1); basket(-27, -43, 0.9); basket(-39, -40.5, 0.8);
    // 草屋根の丸い家
    const house = (x, z, s, door) => {
      const y = Math.max(1.12, Hy(x, z)) - 0.05, p = [], dir = Math.PI / 4;
      MK = 10;
      p.push(at(cylG(2.1, 2.2, 24), '#c89464', [x, y + 0.95 * s, z], null, [s, 1.9 * s, s]));
      p.push(at(cylG(2.22, 2.24, 24), '#8c4c30', [x, y + 0.22 * s, z], null, [s, 0.45 * s, s]));
      MK = 8;
      for (let i = 0; i < 5; i++) p.push(at(new THREE.ConeGeometry(1, 1, 28, 1, true), i % 2 ? '#a88440' : '#c4a052', [x, y + (2.35 + i * 0.4) * s, z], [0, i, 0], [(2.9 - i * 0.55) * s, (1.15 - i * 0.05) * s, (2.9 - i * 0.55) * s]));
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; p.push(stick([x + Math.cos(a) * 2.95 * s, y + 1.72 * s, z + Math.sin(a) * 2.95 * s], [x + Math.cos(a) * 2.45 * s, y + 2.3 * s, z + Math.sin(a) * 2.45 * s], 0.06 * s, '#b89448', 4)); }
      MK = 5;
      p.push(stick([x, y + 4.3 * s, z], [x, y + 4.9 * s, z], 0.08 * s, '#6a4428'));
      add(solid(p)); MK = 0;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.0 * s, 1.5 * s), new THREE.MeshStandardMaterial({ color: '#301408', emissive: C('#ff9428'), emissiveIntensity: door }));
      put(d, x + Math.sin(dir) * 2.16 * s, y + 0.76 * s, z + Math.cos(dir) * 2.16 * s, dir);
    };
    house(-46, -35, 0.9, 0.3); house(-40, -52.6 - 7, 1.25, 2.2); house(-54, -46, 1.0, 1.4); house(-20, -44, 0.85, 0.6); 
    // バナナに似た大きな葉の木（エンセーテ）
    const enset = (x, z, s) => {
      const y = Hy(x, z), p = [stick([x, y - 0.3, z], [x, y + 1.6 * s, z], 0.24 * s, '#8c7c40', 8, 0.16 * s)];
      for (let i = 0; i < 8; i++) { const a = i * 0.8 + x, up = 0.5 + (i % 3) * 0.3; let prev = [x, y + 1.5 * s, z]; for (let k = 1; k <= 5; k++) { const t = k / 5, q = [x + Math.cos(a) * t * 2.1 * s, y + (1.5 + up * t * 2.6 - t * t * 1.6) * s, z + Math.sin(a) * t * 2.1 * s]; p.push(stick(prev, q, 0.04 * s, '#c87850', 4)); p.push(at(ball_(10, 6), i % 2 ? '#4c8c30' : '#68a038', [(prev[0] + q[0]) / 2, (prev[1] + q[1]) / 2, (prev[2] + q[2]) / 2], [0, -a, Math.atan2(q[1] - prev[1], Math.hypot(q[0] - prev[0], q[2] - prev[2]))], [0.34 * s, 0.035 * s, Math.sin(t * 2.8) * 0.45 * s + 0.08])); prev = q; } }
      add(solid(p));
    };
    for (const [x, z, s] of [[-43, -31, 1.1], [-42, -40, 0.9], [-22, -37, 1.0], [-49, -53, 1.3], [-37, -58, 1.1], [-52, -40, 0.9]]) if (clear(x, z, 0.6) && !hides(x, z, Hy(x, z) + 3 * s, 1)) enset(x, z, s);

    // ---- ヤギの群れ ----
    // 橋になる 3 頭。背の上を玉が渡る。脚が見えるように胴のあいだを空けて立たせる
    const B = st.BRIDGE, seg = (B.x0 - B.x1) / B.n, coats = [['#f0e6d0', '#a0602c'], ['#c07c40', '#f4e8d4'], ['#f6f0e4', '#4c382c']];
    for (let i = 0; i < B.n; i++) {
      const g = goat(coats[i][0], { len: 1.9, wide: 1.6, tall: 1.05, legs: 2.46, head: 1.38, side: 1, patch: coats[i][1], dark: coats[i][1], hi: true, seed: i * 2.3 });
      const x = B.x0 - seg * (i + 0.5);
      put(g, x, B.y - 0.02, B.z);
      anim.push((t) => { g.userData.tick(t); g.position.y = B.y - 0.02 + Math.sin(world.t * 3.1 + i * 2.2) * 0.12; });
    }
    // はねて遊ぶヤギ
    const herd = (x, z, s, face, c, p, hop) => {
      const g = goat(c, { legs: 1.35, head: 1.15, kick: hop > 0.3, patch: p, dark: p, seed: x }), y = Hy(x, z) + 1.35 * s; g.scale.setScalar(s); put(g, x, y, z, face);
      const ph = x * 1.7 + z;
      anim.push((t) => { if (!g.visible) return; g.userData.tick(t); const k = Math.max(0, Math.sin(t * 3.4 + ph)); g.position.y = y + k * hop; g.rotation.z = Math.cos(t * 3.4 + ph) * hop * 0.3 * (k > 0); });
    };
    for (const [x, z, s, f, c, p, hop] of [
      [28.2, 15.4, 1.0, -0.6, '#e8d8bc', '#7c4824', 0.7], [23.2, 13.6, 0.8, -1.9, '#8c5830', '#f0e0c8', 1.0], [20.6, 15.2, 0.95, -1.0, '#f0ece4', '#2c201c', 0.5], [25.8, 11.5, 1.05, -0.3, '#c88c50', '#f4e8d0', 0.15],
      [34.4, 22, 0.85, 3.6, '#ecdcc0', '#9c5c2c', 0.45], [17.5, 10, 0.9, -2.4, '#a86430', '#f0e4cc', 0.8], [10.4, 9.6, 0.85, 0.6, '#f0e8d8', '#6c3c20', 0.6], [52, 34.8, 0.7, 2.2, '#e8d8bc', '#7c4824', 0.4],
    ]) if (clear(x, z, 0.3)) herd(x, z, s, f, c, p, hop);
    // ヤギ飼いの子。びっくりして、うれしそうに両手を上げる
    const boy = person({ cloth: '#3c78b8', low: '#6c5440', s: 0.95, arms: [[-0.62, 1.72, 0.1], [0.66, 1.5, 0.18]] });
    const bx = 19.8, bz = 18.8, by = Hy(bx, bz); put(boy, bx, by, bz, 0.9);
    anim.push((t) => { boy.position.y = by + Math.abs(Math.sin(t * 3.4)) * 0.22; });
    add(solid([stick([bx + 0.7, by, bz - 0.2], [bx + 0.45, by + 1.9, bz + 0.1], 0.04, '#8c6438')]));

    // ---- 人びと ----
    const folk = (x, z, ry, o, bob) => { const y = o.y ?? Math.max(Hy(x, z), 1.12), p = person(o); put(p, x, y, z, ry); if (bob) anim.push((t) => { p.position.y = y + Math.abs(Math.sin(t * bob + x)) * 0.09; p.rotation.z = Math.sin(t * bob * 0.5 + z) * 0.04; }); return p; };
    // 庭で実をならす人、かごを運ぶ子
    folk(-36.6, -37.4, 1.2, { cloth: '#e8e0d0', low: '#54607c', arms: [[-0.2, 0.9, 0.5], [0.3, 1.1, 0.4]], s: 1.5, y: 1.4 }, 2);
    folk(-27.4, -35.6, -0.3, { cloth: '#c85c34', skirt: true, scarf: '#e8b848', arms: [[-0.25, 0.85, 0.5], [0.25, 0.85, 0.5]], s: 1.45, y: 1.4 }, 1.6);
    folk(-31.6, -43, 0.9, { cloth: '#4c8c6c', skirt: true, scarf: '#f0ece0', s: 1.5, y: 1.4 }, 1.3);
    folk(-39.4, -37.6, 0.9, { cloth: '#d8a838', s: 1.1, y: 1.4 }, 3);
    add(solid([stick([-36.4, 1.5, -36.6], [-35.6, 1.45, -36.2], 0.04, '#8c6438'), at(boxG(), '#8c6438', [-35.6, 1.48, -36.2], [0, -0.5, 0], [0.12, 0.08, 0.7])]));
    // 花の丘を手をふって歩く子ら
    folk(9.2, -3.6, 0.9, { cloth: '#e85c48', skirt: true, s: 0.85, arms: [[-0.6, 1.7, 0.1], [0.34, 0.8, 0.2]] }, 3);
    folk(10.3, -4.9, 0.6, { cloth: '#f0ece0', low: '#3c5c8c', s: 0.75 }, 3.4);

    // ---- 干し場の道具 ----
    const Mt = mats_(), yardY = (x, z) => (x > -40 && x < -25 && z > -44 && z < -28 ? Math.max(1.4, Hy(x, z)) : Hy(x, z));
    const disc = G.disc ||= new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), shadeM = new THREE.MeshBasicMaterial({ color: '#1c0c04', map: canvasTex(128, (g, s) => { g.clearRect(0, 0, s, s); const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (const [k, a] of [[0, 1], [0.55, 0.9], [0.75, 0.5], [1, 0]]) gr.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = gr; g.fillRect(0, 0, s, s); }), transparent: true, opacity: 0.66, depthWrite: false });
    const blot = (x, z, rx, rz, ry = 0, y = yardY(x, z)) => { const m = new THREE.Mesh(disc, shadeM); m.scale.set(rx * 1.22, 1, rz * 1.22); m.userData.fx = true; put(m, x, y + 0.035, z, ry); };
    // ほうきの掃き跡。明るい筋だけを足して、地面の色は変えない
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const cx = cv.getContext('2d'), q = rng(41); cx.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const rad = 70 + i * 3.4; cx.strokeStyle = i % 2 ? `rgba(255,226,176,${0.3 + q() * 0.4})` : `rgba(130,70,30,${0.12 + q() * 0.18})`; cx.lineWidth = 1.2 + q() * 2; cx.beginPath(); cx.arc(128, 290, rad, -Math.PI * (0.68 + q() * 0.05), -Math.PI * (0.32 - q() * 0.05)); cx.stroke(); }
    const sweepT = new THREE.CanvasTexture(cv); sweepT.colorSpace = THREE.SRGBColorSpace;
    const sweepM = new THREE.MeshBasicMaterial({ map: sweepT, transparent: true, opacity: 0.4, depthWrite: false });
    for (const [x, z, ry, w] of [[-24, -36, 0.9, 6], [-27.5, -45, -0.4, 6], [-36, -28.5, 1.9, 5.5], [-43.5, -36, 0.3, 6], [-30, -35, -1.2, 5], [-37, -46.5, 2.4, 5], [-21.5, -44, 0.2, 5], [-33, -50, 1.2, 5], [-47, -43, -0.8, 6]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), sweepM); m.userData.fx = true; put(m, x, yardY(x, z) + 0.03, z, ry);
    }
    // 高い干し台。木の脚の上の網に実を広げる
    const rackW = [], rackS = [], beans = [];
    const rack = (x, z, ry, seed) => {
      const y = yardY(x, z), c = Math.cos(ry), sn = Math.sin(ry), at_ = (u, h, v) => [x + u * c + v * sn, y + h, z - u * sn + v * c], w = 1.9, d = 0.95, h = 0.95, k = rng(seed + 7);
      for (const u of [-w, 0, w]) for (const v of [-d, d]) rackW.push(stick(at_(u * 0.94, 0, v * 0.9), at_(u * 0.94, h, v * 0.9), 0.085, '#7c5030', 6));
      for (const v of [-d, d]) rackW.push(stick(at_(-w - 0.1, h, v), at_(w + 0.1, h, v), 0.1, '#a87040', 6));
      for (const u of [-w, w]) rackW.push(stick(at_(u, h, -d), at_(u, h, d), 0.1, '#a87040', 6));
      rackS.push(at(boxG(), '#d8b470', at_(0, h - 0.04, 0), [0, ry, 0], [w * 2, 0.05, d * 2]));
      const col = [['#c41a22', '#e03028', '#98101c'], ['#8c1428', '#6c1020', '#b42430'], ['#e8a020', '#e86420', '#d8c030']][seed % 3];
      for (let i = 0; i < 330; i++) { const u = (k() - 0.5) * (w * 2 - 0.3), v = (k() - 0.5) * (d * 2 - 0.3); beans.push([...at_(u, h + 0.04 + (1 - Math.abs(v) / d) * 0.09 * k(), v), 0, 0, 0, 0.85 + k() * 0.3, col[Math.floor(k() * 3)]]); }
      blot(x, z, w * 1.15, d * 1.3, ry, y);
    };
    for (const [x, z, ry, seed] of [[-23.5, -40, 0.75, 0], [-26.5, -47, 0.75, 1], [-37.5, -28.5, 0.75, 2], [-43, -33.5, 0.75, 1], [-20.5, -45.5, 0.75, 2], [-33, -50.5, 0.75, 0], [-46, -39.5, 0.75, 0], [-21.5, -35.5, 0.75, 2], [-34, -27, 0.75, 0], [-41.5, -27.5, 0.75, 1], [-28.5, -52, 0.75, 1], [-18, -39, 0.75, 1]]) if (clear(x, z, 1.3)) rack(x, z, ry, seed);
    add(solid(rackW, Mt.wood)); add(solid(rackS, Mt.straw)); inst(dryGeo, berryMat, beans);
    // 実を盛った背の高いかご、麻袋、立てかけたほうきと熊手
    const weave = [], sacks = [], tools = [], heaps = [];
    const hamper = (x, z, k) => {
      const y = yardY(x, z), v = [[0, 0], [0.42, 0], [0.6, 0.3], [0.66, 0.66], [0.6, 0.9], [0.66, 0.95], [0.52, 0.96], [0, 0.86]].map(([a, b]) => new THREE.Vector2(a * k, b * k));
      weave.push(at(new THREE.LatheGeometry(v, 32), '#c89448', [x, y, z]));
      for (const h of [0.34, 0.62]) weave.push(at(new THREE.TorusGeometry(0.64 * k, 0.05 * k, 4, 22), '#8c2c24', [x, y + h * k, z], [Math.PI / 2, 0, 0]));
      const e = rng(Math.floor(x * 9 - z)); for (let i = 0; i < 46; i++) { const a = e() * 6.283, rr = Math.sqrt(e()) * 0.5 * k; heaps.push([x + Math.cos(a) * rr, y + (0.92 + (0.5 * k - rr) * 0.45) * k, z + Math.sin(a) * rr, 0, 0, 0, 1.1, i % 3 ? '#c41a22' : '#98101c']); }
      blot(x, z, 0.95 * k, 0.95 * k, 0, y);
    };
    for (const [x, z, k] of [[-25.5, -37.8, 1.2], [-24.6, -36.4, 0.9], [-36, -30.4, 1.1], [-30, -45.6, 1.25], [-28.6, -46.2, 0.85], [-42, -36.4, 1.0], [-35, -47.6, 1.0], [-22.8, -32.6, 1.1], [-33.5, -28.4, 0.9], [-42.6, -29.5, 1.2], [-20.5, -37.4, 0.8]]) if (clear(x, z, 0.8)) hamper(x, z, k);
    const sack = (x, z, ry, k) => {
      const y = yardY(x, z);
      sacks.push(at(new THREE.SphereGeometry(1, 14, 9), '#c8ac7c', [x, y + 0.48 * k, z], [0, ry, 0.08], [0.46 * k, 0.56 * k, 0.4 * k]), at(cylG(0.13, 0.2, 10), '#b89c6c', [x - 0.05 * k, y + 1.08 * k, z], [0, 0, 0.12], [k, 0.22 * k, k]), at(new THREE.TorusGeometry(0.15 * k, 0.035 * k, 6, 16), '#5c3420', [x - 0.04 * k, y + 1.01 * k, z], [Math.PI / 2, 0.12, 0]));
      blot(x, z, 0.62 * k, 0.55 * k, ry, y);
    };
    for (const [x, z, ry, k] of [[-39.5, -30, 0.4, 1.2], [-40.4, -30.9, 2.1, 1.0], [-22.6, -34.6, 1.0, 1.1], [-31, -47, 0.2, 1.1], [-44.6, -37, 1.6, 1.0], [-25, -29.4, 0.8, 1.0], [-38.5, -26.5, 1.2, 1.1]]) if (clear(x, z, 0.6)) sack(x, z, ry, k);
    const broom = (x, z, ry) => { const y = yardY(x, z), c = Math.cos(ry), s_ = Math.sin(ry); tools.push(stick([x, y + 0.45, z], [x + 0.5 * c, y + 2.2, z - 0.5 * s_], 0.05, '#8c6438', 8)); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; weave.push(stick([x, y + 0.55, z], [x + Math.cos(a) * 0.24, y + 0.03, z + Math.sin(a) * 0.24], 0.035, '#d8b058', 4)); } blot(x, z, 0.35, 0.35, 0, y); };
    for (const [x, z, ry] of [[-24, -43, 0.6], [-35, -29.2, 2.4]]) if (clear(x, z, 0.4)) broom(x, z, ry);
    // 実をならす熊手を持つ人と、かごのそばの子
    const worker = (x, z, ry, o, rake) => {
      if (!clear(x, z, 0.5)) return;
      const y = yardY(x, z); folk(x, z, ry, { ...o, y, arms: rake ? [[-0.15, 0.95, 0.5], [0.3, 1.2, 0.42]] : o.arms }, 1.7); blot(x, z, 0.55, 0.55, 0, y);
      if (!rake) return;
      const dx = Math.sin(ry), dz = Math.cos(ry), k = o.s, e = [x + dx * 2.2, y + 0.1, z + dz * 2.2];
      tools.push(stick([x + dx * 0.3 * k + dz * 0.35 * k, y + 1.3 * k, z + dz * 0.3 * k - dx * 0.35 * k], e, 0.05, '#8c6438', 8), stick([e[0] - dz * 0.45, e[1], e[2] + dx * 0.45], [e[0] + dz * 0.45, e[1], e[2] - dx * 0.45], 0.08, '#6c4428', 8));
    };
    worker(-25, -43.6, 1.3, { cloth: '#e8e0d0', low: '#54607c', s: 1.5 }, true);
    worker(-38.6, -30.6, 1.2, { cloth: '#c85c34', skirt: true, scarf: '#e8b848', s: 1.45 }, true);
    worker(-31.4, -46.6, 0.4, { cloth: '#3c78a0', skirt: true, scarf: '#f0ece0', s: 1.45, arms: [[-0.25, 0.8, 0.5], [0.25, 0.8, 0.5]] });
    worker(-24.2, -34.6, 2.6, { cloth: '#d8a838', s: 1.05, arms: [[-0.6, 1.6, 0.1], [0.3, 0.8, 0.3]] });
    worker(-23.2, -31, -2.2, { cloth: '#4c8c6c', low: '#54402c', s: 1.45 }, true);
    worker(-36.2, -27.6, 2.2, { cloth: '#f0ece0', skirt: true, scarf: '#c85c34', s: 1.4 }, true);
    add(solid(tools, Mt.wood)); add(solid(weave, Mt.straw)); add(solid(sacks, Mt.cloth)); inst(dryGeo, berryMat, heaps);
    {
      // 土の台のふちは、石と草で不ぞろいにする
      const k = rng(93), stones = [], edge = [], pebble = [], spill = [], dry = ['#98943c', '#c0aa58', '#747c34', '#d0b870'];
      const sides = [[-40, -44, -25, -44, 0, -1], [-25, -44, -25, -28, 1, 0], [-25, -28, -40, -28, 0, 1], [-40, -28, -40, -44, -1, 0], [-46, -54, -46, -44, -1, 0], [-35, -54, -35, -44, 1, 0]];
      const kinds = [0, 1, 2, 3, 4].map((i) => rockG(i + 20, 1, 0.3));
      for (const [ax, az, bx, bz, ox, oz] of sides) {
        const len = Math.hypot(bx - ax, bz - az);
        for (let t = 0; t < len; t += 0.34) {
          const x = ax + (bx - ax) * t / len, z = az + (bz - az) * t / len, o = (vnoise(x * 0.8, 0, z * 0.8) - 0.42) * 0.9, px = x + ox * o, pz = z + oz * o;
          if (!clear(px, pz, 0.15)) continue;
          const y = yardY(x - ox * 0.1, z - oz * 0.1), v = vnoise(x * 0.55, 3, z * 0.55);
          if (v > 0.55 && k() < 0.65) { const q = 0.09 + k() * k() * 0.16; stones.push(at(kinds[Math.floor(k() * 5)], ['#6c5444', '#86705c', '#5c4c44', '#80583c'][Math.floor(k() * 4)], [px, y - q * 0.15, pz], [k() * 0.4, k() * 6, k() * 0.4], [q, q * 0.55, q * 0.85])); }
          if (v < 0.66) for (let e = 0; e < 2; e++) { const u = (k() - 0.5) * 0.8, qx = px + ox * u + (k() - 0.5) * 0.3, qz = pz + oz * u + (k() - 0.5) * 0.3; if (clear(qx, qz, 0.1)) edge.push([qx, yardY(qx - ox * 0.45, qz - oz * 0.45) - 0.06, qz, k() * 7, 0, 0, 0.45 + k() * 0.6, dry[Math.floor(k() * 4)]]); }
        }
      }
      // 庭の中の草の株と小石。道の上には置かない
      for (let i = 0; i < 700; i++) {
        const x = -52 + k() * 36, z = -56 + k() * 31, y = yardY(x, z);
        if (!clear(x, z, 0.35) || y < WATER - 0.6) continue;
        const patch = vnoise(x * 0.42 + 4, 1, z * 0.42);
        if (patch > 0.56) { if (edge.length < 900) edge.push([x, y - 0.05, z, k() * 7, 0, 0, 0.35 + k() * 0.5, dry[Math.floor(k() * 4)]]); }
        else if (pebble.length < 105) { const q = 0.04 + k() * k() * 0.14; pebble.push([x, y + q * 0.25, z, k() * 6, k(), 0, q, ['#d8c4a0', '#8c7c68', '#e8d8b8', '#70645c', '#c09870'][Math.floor(k() * 5)], [q * 1.25, q * 0.6, q]]); }
      }
      // こぼれた豆は、むしろや袋のまわりに固まる
      for (const [x, z, n, rad] of [[-28.6, -32, 46, 2.5], [-33.6, -35.6, 56, 3.1], [-34.5, -42, 46, 2.8], [-29, -39, 40, 2.4], [-25.5, -37.8, 30, 1.3], [-22.8, -32.6, 26, 1.2], [-39.5, -30.4, 30, 1.2]]) for (let i = 0; i < n; i++) { const a = k() * 6.283, q = rad * (0.82 + k() * k() * 0.5), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; spill.push([px, yardY(px, pz) + 0.06, pz, k() * 6, k(), k(), 0.55 + k() * 0.3, ['#a41c20', '#701820', '#c86820', '#c8a870'][Math.floor(k() * 4)]]); }
      add(solid(stones, Mt.stone, false));
      inst(tuft, tuftMat, edge);
      inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.75 }), pebble, false);
      inst(dryGeo, berryMat, spill);
    }
    for (const [x, z] of [[-36.6, -37.4], [-27.4, -35.6], [-31.6, -43], [-39.4, -37.6]]) blot(x, z, 0.55, 0.55, 0, 1.4);
    for (const [x, z, s] of [[-37.4, -31, 1.1], [-27, -43, 0.9], [-39, -40.5, 0.8]]) blot(x, z, 1.35 * s, 1.35 * s, 0, 1.3);

    // ---- 6 夜の庭 ----
    // ゴールの奥に炭火の台と黒いポット。まわりに家族と近所の人
    const PX = -42.4, PZ = -50.4, PY = 1.4;
    MK = 7;
    const pot = [];
    const lathe = (pts, color, pos, s) => at(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48).map((v) => v.set(Math.max(0, v.x), v.y)), 56), color, pos, null, s);
    const brazier = [lathe([[0, 0], [0.5, 0], [0.4, 0.12], [0.3, 0.3], [0.56, 0.52], [0.62, 0.7], [0.5, 0.7], [0.45, 0.6], [0, 0.6]], '#a85030', [PX, PY, PZ])];
    const br = add(solid(brazier, mats_().wall));
    const jy = PY + 0.68, K = 1.45;
    const grow = (m) => { m.scale.setScalar(K); m.position.set(PX * (1 - K), PY * (1 - K), PZ * (1 - K)); return m; };
    grow(br);
    pot.push(lathe([[0, 0], [0.32, 0.02], [0.56, 0.2], [0.64, 0.44], [0.54, 0.7], [0.3, 0.88], [0.14, 1.02], [0.12, 1.3], [0.14, 1.42], [0.19, 1.48], [0.15, 1.5], [0, 1.46]], '#20181a', [PX, jy, PZ]));
    // 口は右（画面の右は +x −z）へ
    const n = (k, y) => [PX + k * 0.707, jy + y, PZ - k * 0.707];
    const bend = (path, r0, r1) => {
      const curve = new THREE.CatmullRomCurve3(path.map(([k, y]) => new THREE.Vector3(...n(k, y)))), g = new THREE.TubeGeometry(curve, 16, 1, 8, false), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 9) / 16; curve.getPointAt(u, c); v.fromBufferAttribute(p, i).sub(c).multiplyScalar(r0 + (r1 - r0) * u).add(c); p.setXYZ(i, v.x, v.y, v.z); }
      return at(g, '#20181a');
    };
    pot.push(bend([[0.46, 0.46], [0.72, 0.68], [0.88, 0.94], [1.0, 1.2]], 0.115, 0.055));
    pot.push(bend([[-0.1, 1.34], [-0.38, 1.34], [-0.6, 1.12], [-0.64, 0.86], [-0.48, 0.62]], 0.055, 0.06));
    pot.push(at(new THREE.TorusGeometry(0.3, 0.025, 6, 30), '#c8904c', [PX, jy + 0.89, PZ], [Math.PI / 2, 0, 0]));
    grow(add(solid(pot, mats_().pot)));
    MK = 0;
    const coal = new THREE.MeshStandardMaterial({ color: '#401004', emissive: C('#ff5a10'), emissiveIntensity: 2.4 }), coals = [];
    for (let i = 0; i < 22; i++) { const s = new THREE.IcosahedronGeometry(0.06 + r() * 0.04, 0); s.translate(PX + Math.cos(i * 2.4) * (0.34 + r() * 0.18), PY + 0.68, PZ + Math.sin(i * 2.4) * (0.34 + r() * 0.18)); coals.push(s); }
    grow(add(new THREE.Mesh(mergeGeometries(coals), coal))); anim.push((t) => { coal.emissiveIntensity = 2 + Math.sin(t * 7) * 0.4 + Math.sin(t * 13) * 0.3; });
    // 湯気。口から星空へ
    const sx = PX + K * 0.98 * 0.707, sz = PZ - K * 0.98 * 0.707, sy = PY + K * (jy - PY + 1.2);
    puffs(70, 0.55, '#fff4e8', 0.3, (a, i, t) => { const k = (t * 0.11 + i / 70) % 1, w = Math.sin(k * 9 + t + i) * 0.22 * k; a.set([sx - k * 0.9 + w, sy + k * 5.5, sz - k * 0.5 - w], i * 3); });
    // 敷いた草と花、臼と香炉
    const strewn = [], g6 = rng(77);
    for (let i = 0; i < 420; i++) { const a = g6() * 6.283, rr = 0.8 + Math.sqrt(g6()) * 3.0; strewn.push(at(coneG(4), ['#5c9c34', '#88b848', '#3c7c2c'][i % 3], [PX + 1.2 + Math.cos(a) * rr, PY + 0.05, PZ + 1.0 + Math.sin(a) * rr], [Math.PI / 2, 0, g6() * 6.283], [0.035, 0.5, 0.02])); }
    for (let i = 0; i < 70; i++) { const a = g6() * 6.283, rr = 0.9 + Math.sqrt(g6()) * 2.8; strewn.push(at(ball_(6, 4), i % 3 ? '#f8d838' : '#f8f0e0', [PX + 1.2 + Math.cos(a) * rr, PY + 0.09, PZ + 1.0 + Math.sin(a) * rr], null, [0.09, 0.04, 0.09])); }
    add(solid(strewn, mats_().cloth, false));
    add(solid([lathe([[0, 0], [0.34, 0], [0.22, 0.2], [0.2, 0.4], [0.34, 0.62], [0.38, 0.95], [0.28, 0.95], [0.22, 0.7], [0, 0.68]], '#8c5428', [-38.8, PY, -48]), ], mats_().wood));
    {
      // きね。先の丸い太い棒に、縦の木目
      const g = new THREE.CapsuleGeometry(0.095, 1.1, 3, 16), grain = canvasTex(256, (c, n) => {
        const q = rng(57); c.fillStyle = '#c08c58'; c.fillRect(0, 0, n, n);
        for (let i = 0; i < 46; i++) { const x = q() * n, ph = q() * 6; c.strokeStyle = q() < 0.7 ? 'rgba(84,46,20,.75)' : 'rgba(236,196,140,.6)'; c.lineWidth = 1 + q() * 4; c.beginPath(); for (let y = -8; y <= n + 8; y += 8) c.lineTo(x + Math.sin(y * 0.03 + ph) * 5, y); c.stroke(); }
      });
      const a = new V3(-38.8, PY + 0.75, -48), b = new V3(-38.4, PY + 1.75, -47.8), d = b.clone().sub(a).normalize(), mid = a.add(b).multiplyScalar(0.5);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d)); g.translate(mid.x, mid.y, mid.z);
      add(shade(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: grain, roughness: 0.55 }))));
    }
    add(solid([lathe([[0, 0], [0.22, 0], [0.1, 0.12], [0.1, 0.22], [0.26, 0.34], [0.2, 0.36], [0, 0.3]], '#a85030', [-41, PY, -47.6])], mats_().wall));
    puffs(24, 0.45, '#d8d8f0', 0.22, (a, i, t) => { const k = (t * 0.09 + i / 24) % 1; a.set([-41 + Math.sin(k * 7 + t * 0.6) * 0.3 * k, PY + 0.4 + k * 3, -47.6 - k * 0.6], i * 3); });
    // 炭火と灯りの光
    const fires = [[PX + 1.4, PY + 2.1, PZ + 2.0, '#ff8c30', 14, 13], [-38.6, PY + 2.2, -49.4, '#ffc070', 14, 10], [-43.5, PY + 3, -54, '#ffd090', 22, 14], [-38.6, PY + 1.6, -57.4, '#ff9428', 16, 11]].map(([x, y, z, c, I, d]) => { const l = new THREE.PointLight(c, I, d, 1.5); l.userData.keep = true; put(l, x, y, z); return l; });
    anim.push((t) => { fires[0].intensity = 14 + Math.sin(t * 7) * 1.8 + Math.sin(t * 13) * 1.1; });
    // 盆と小さなカップ
    const cups = [at(cylG(0.62, 0.62, 30), '#8c5828', [-39.7, PY + 0.14, -49.6], null, [1, 0.07, 1]), at(cylG(0.45, 0.5, 14), '#6a3c1c', [-39.7, PY + 0.06, -49.6], null, [1, 0.12, 1])];
    for (const [dx, dz] of [[-0.3, -0.1], [0.05, -0.3], [0.32, 0.05], [0, 0.22], [-0.28, 0.27]]) cups.push(at(cylG(0.12, 0.075, 18, true), '#fdf8ee', [-39.7 + dx, PY + 0.28, -49.6 + dz], null, [1, 0.2, 1]), at(new THREE.CircleGeometry(0.11, 18), '#3a1808', [-39.7 + dx, PY + 0.36, -49.6 + dz], [-Math.PI / 2, 0, 0]));
    add(solid(cups, mats_().pot));
    // 輪になって座る人びと
    const sitter = (x, z, o) => folk(x, z, Math.atan2(PX + 2 - x, PZ + 2.6 - z), { ...o, y: PY }, 1.1);
    sitter(-44.4, -49.6, { cloth: '#f0ece0', skirt: true, shawl: '#e8d8b0', scarf: '#f4f0e4', sit: true, arms: [[-0.1, 0.6, 0.45], [0.45, 0.75, 0.5]] });
    sitter(-44.8, -47.4, { cloth: '#b84c34', sit: true, low: '#4c4458', s: 0.95 });
    sitter(-41.9, -52.6, { cloth: '#3c78a0', sit: true, low: '#54402c' });
    sitter(-39.4, -52.8, { cloth: '#d89c38', skirt: true, sit: true, scarf: '#8c3428' });
    sitter(-37.6, -51, { cloth: '#5c8c4c', sit: true, s: 0.78, arms: [[-0.4, 1.2, 0.2], [0.5, 1.45, 0.2]] });
    folk(-45.2, -52.4, 0.8, { cloth: '#7c6490', low: '#3c3444', y: PY }, 0.9);
    folk(-37.4, -54.4, 0.3, { cloth: '#e8e0d0', shawl: '#a86c4c', y: PY }, 1.0);
    // 軒の灯り
    const lamps = []; for (let i = 0; i <= 16; i++) { const k = i / 16; const s = new THREE.SphereGeometry(0.09, 8, 6); s.translate(-47 + k * 13, 4.6 - Math.sin(k * Math.PI) * 0.8, -52.5 - k * 9); lamps.push(s); }
    add(new THREE.Mesh(mergeGeometries(lamps), new THREE.MeshStandardMaterial({ color: '#402000', emissive: C('#ffc050'), emissiveIntensity: 1.05 })));
    {
      // 灯りのにじみは丸い板で描く(bloom は四角く広がる)
      const round = canvasTex(128, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (const [k, a] of [[0, 1], [0.12, 0.75], [0.25, 0.32], [0.45, 0.12], [0.7, 0.03], [1, 0]]) gr.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
      const P = []; for (let i = 0; i <= 16; i++) { const k = i / 16; P.push(-47 + k * 13, 4.6 - Math.sin(k * Math.PI) * 0.8, -52.5 - k * 9); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ map: round, size: 1.5, color: '#ffa838', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.fx = true; add(m);
    }
  },
  hikari: { flip: -1, amb: 0.75 },
  mood(t, world, env) {
    const b = world.ball, s = b.x + b.z, { camera, scene, sun, fill, haze, bloom } = env;
    const st = (this.st ||= {});
    if (!st.sky || st.sky.parent !== scene) makeSky(st, scene);
    // 道の側面は影を落とさない(上の面の影で足りる)
    if (this.cut !== scene) { this.cut = scene; scene.traverse((o) => { if (o.isMesh && o.material.userData?.noCast) o.castShadow = false; }); }
    if (Math.abs(camera.position.length() - (st.set ?? -1)) > 1e-3) st.base = camera.position.length();
    const a = key(s), k = st.cur && Math.abs(st.s - s) < 30 ? 1 - Math.exp(-(env.dt || 0.016) * 2.2) : 1;
    if (!st.cur) st.cur = { ...a, c: a.c.map((c) => c.clone()) };
    const cur = st.cur; st.s = s;
    for (const n of ['el', 'dist', 'up', 'sun', 'fill', 'night', 'bloom', 'far']) cur[n] += (a[n] - cur[n]) * k;
    cur.c.forEach((c, i) => c.lerp(a.c[i], k));
    // 着いたら、ポットを低く見上げる
    const goal = s < -84 && world.done;
    st.fin = goal ? Math.min(1, (st.fin || 0) + (env.dt || 0.016) * 0.55) : 0;
    const f = smooth(st.fin);
    if (!goal) st.still = st.base;
    const el = (cur.el + (-3.5 - cur.el) * f) * Math.PI / 180, dist = (st.still || st.base) * (cur.dist + (0.27 - cur.dist) * f);
    const h = Math.cos(el) * dist * 0.7071;
    const look = new V3(0, cur.up, 0);
    if (f > 0) look.lerp(new V3(-41.9 - b.x, 1.4 + 2.15 - b.y, -50.2 - b.z), f);
    camera.position.set(look.x + h, look.y + Math.sin(el) * dist, look.z + h); camera.lookAt(look);
    camera.near = 0.5; camera.far = 260; camera.updateProjectionMatrix();
    st.set = camera.position.length();
    sun.color.copy(cur.c[3]); sun.intensity = cur.sun;
    fill.color.copy(cur.c[0]); fill.groundColor.copy(cur.c[4]); fill.intensity = cur.fill;
    haze.color.copy(cur.c[2]); haze.near = dist + 6; haze.far = dist + cur.far;
    bloom.strength = cur.bloom;
    scene.environmentIntensity = 0.55 - cur.night * 0.3;
    // 空と山は玉について動く
    st.sky.position.set(0, 0, 0);
    st.sky.material.uniforms.top.value.copy(cur.c[0]); st.sky.material.uniforms.mid.value.copy(cur.c[1]); st.sky.material.uniforms.low.value.copy(cur.c[2]);
    NIGHT.value = cur.night;
    st.stars.material.opacity = cur.night; st.moon.material.opacity = cur.night;
    st.hills.forEach((m, i) => m.material.color.copy(cur.c[4]).lerp(cur.c[2], [0.18, 0.4, 0.6][i]));
  },
};

// 玉の場所 (x + z) で、空・光・見る高さが移る。[s, 仰角, 距離の倍率, 見る高さ, 空の上, 中, 地平, 日の色, 山の色, 日の強さ, 環境光, 夜, にじみ, かすみの奥]
const KEYS = [
  [99, 14, 0.98, 0.4, '#6c8cc8', '#ffc8a0', '#f8dcc0', '#ffd0a0', '#3c4c6c', 2.58, 0.39, 0, 0.3, 80],
  [86, 20, 1.0, 0.2, '#74a0d4', '#ffd8b0', '#f4e0c8', '#ffe0b8', '#3c546c', 2.80, 0.43, 0, 0.28, 80],
  [60, 26, 0.74, 0.3, '#88bcd0', '#dcecc0', '#b8cc90', '#ffe8b0', '#2c5434', 3.25, 0.43, 0, 0.26, 55],
  [30, 27, 0.72, 0.3, '#88bcd0', '#dcecc0', '#b8cc90', '#ffe8b0', '#2c5434', 3.25, 0.43, 0, 0.26, 55],
  [13, 17, 1.05, 0.5, '#3c88e0', '#a8d8f8', '#e8f0e0', '#fff4d8', '#40647c', 3.14, 0.47, 0, 0.22, 90],
  [-8, 24, 1.05, 0.3, '#3c88e0', '#a8d8f8', '#e8f0e0', '#fff4d8', '#40647c', 3.14, 0.47, 0, 0.22, 90],
  [-22, 13, 1.1, 0.9, '#4890d8', '#b8e0f0', '#d0e8e0', '#f0f4ff', '#2c545c', 2.80, 0.51, 0, 0.3, 75],
  [-44, 20, 1.08, 0.6, '#5c84c8', '#e8d8c0', '#f0d8b0', '#ffe0b0', '#3c4c64', 2.91, 0.43, 0, 0.3, 75],
  [-62, 52, 1.08, 0, '#6c68b0', '#ff9c60', '#f8b870', '#ffb060', '#5c3454', 3.36, 0.35, 0, 0.34, 80],
  [-74, 46, 1.0, 0, '#54489c', '#ff7c54', '#d8806c', '#ff9450', '#48264c', 3.02, 0.35, 0.15, 0.4, 70],
  [-83, 17, 0.95, 0.9, '#0c1440', '#28305c', '#4c3c5c', '#a8b8ff', '#181430', 1.00, 0.50, 1, 0.6, 70],
  [-99, 14, 0.9, 1.0, '#080e34', '#1c2450', '#40305c', '#a0b0ff', '#140f2c', 0.90, 0.45, 1, 0.6, 70],
].map(([s, el, dist, up, a, b, c, d, e, sun, fill, night, bloom, far]) => ({ s, el, dist, up, c: [a, b, c, d, e].map(C), sun, fill, night, bloom, far }));
function key(s) {
  let i = 0; while (i < KEYS.length - 2 && s < KEYS[i + 1].s) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = smooth((a.s - s) / (a.s - b.s)), o = {};
  for (const n of ['el', 'dist', 'up', 'sun', 'fill', 'night', 'bloom', 'far']) o[n] = a[n] + (b[n] - a[n]) * k;
  o.c = a.c.map((c, j) => c.clone().lerp(b.c[j], k));
  return o;
}

// 空の丸天井、星と月、3 段の山なみ。玉が原点にいるので、原点のまわりに置く
function makeSky(st, scene) {
  if (st.root) st.root.removeFromParent();
  const root = new THREE.Group(); scene.add(root);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;uniform vec3 top,mid,low;void main(){float h=normalize(p).y;vec3 c=h<0.03?mix(low,mid,smoothstep(-.09,.03,h)):mix(mid,top,smoothstep(.03,.3,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}',
  }));
  sky.renderOrder = -10; sky.userData.fx = true; sky.frustumCulled = false; root.add(sky);
  const r = rng(3), sp = [];
  for (let i = 0; i < 700; i++) { const a = Math.PI * (0.8 + r() * 0.9), y = -0.03 + r() * 0.45, q = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * q * 140, y * 140, Math.sin(a) * q * 140); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff8e8', size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); stars.userData.fx = true; stars.frustumCulled = false; root.add(stars);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, fog: false, depthWrite: false })); moon.position.set(-105, 9, -82); moon.lookAt(0, 0, 0); moon.userData.fx = true; root.add(moon);
  // 山は平らな頂と切り立った肩（テーブル状の山）
  const hills = [0, 1, 2].map((i) => {
    const q = rng(20 + i), rad = 62 + i * 22, n = 150, P = [], a0 = Math.PI * 0.55, a1 = Math.PI * 1.95;
    const Q = []; let h = 0, hold = 0, goal = 0; const tops = [];
    for (let j = 0; j <= n; j++) { if (hold-- <= 0) { hold = 3 + Math.floor(q() * 9); goal = q() < 0.45 ? 0.7 + q() * 0.3 : q() * 0.45; } h += (goal - h) * 0.55; tops.push(-13 + i * 2.2 + h * (8 + i * 2.5) + q() * 0.3); }
    // 頂の下の明るい岩の帯、影の段、沢の筋、裾のかすみを頂点の色で塗る
    const rows = [[0, 0.92], [-0.45, 1.2], [-1.3, 1.08], [-1.7, 0.74], [-3.2, 0.9], [-3.6, 1.14], [-7, 0.94], [-13, 1.06], [-50, 1.12]];
    for (let j = 0; j < n; j++) {
      const p = (k, y) => { const a = a0 + (a1 - a0) * k / n; return [Math.cos(a) * rad, y, Math.sin(a) * rad]; };
      const at_ = (k, r) => { const y = tops[k] + rows[r][0] + (r && r < rows.length - 1 ? Math.sin(k * 1.7 + r * 2.1) * 0.22 : 0), gully = r && r < 7 ? (Math.sin(k * 2.3) * Math.sin(k * 0.71 + r * 0.2) > 0.3 ? 0.84 : 1) : 1, f = 1 + (rows[r][1] * gully - 1) * [1, 0.7, 0.4][i]; P.push(...p(k, y)); Q.push(f, f * (f > 1 ? 1 - (f - 1) * 0.18 : 1), f * (f > 1 ? 1 - (f - 1) * 0.2 : 1.03)); };
      for (let r = 0; r < rows.length - 1; r++) { at_(j, r + 1); at_(j + 1, r + 1); at_(j + 1, r); at_(j, r + 1); at_(j + 1, r); at_(j, r); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, vertexColors: true })); m.userData.fx = true; m.frustumCulled = false; root.add(m); return m;
  });
  Object.assign(st, { root, sky, stars, moon, hills });
}
