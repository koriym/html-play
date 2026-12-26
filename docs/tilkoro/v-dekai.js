// 玉が来るぞ！ の見た目。玉はそのまま、場所が進むほど置く物を小さく多くして、玉が大きくなったように見せる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { kiji } from 'tilkoro/kiji.js';

const TAU = Math.PI * 2, LAND = -0.25, R = 0.3;
const SIZE = ['3cm', '1.5m', '12m', '80m', '1km', '3000km'];
const ZONE_OF = { parlor: 0, lawn: 1, court: 2, table: 2, fair: 3, station: 4, tower: 4, cloud: 5 };
const O = new THREE.Object3D();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const elastic = (k) => (k >= 1 ? 1 : 1 - Math.cos(k * 11) * Math.exp(-k * 5));

// ───── 形。色は頂点に焼く。原色は少しおさえて、塗ったおもちゃの色にする
const HSL = {};
const tone = (c) => { const col = new THREE.Color(c); col.getHSL(HSL, THREE.SRGBColorSpace); return col.setHSL(HSL.h, HSL.s * (HSL.l > 0.82 ? 1 : 0.92), HSL.l * 0.98, THREE.SRGBColorSpace); };
const part = (g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
  if (!g.attributes.kEdge) kiji.edge(g);
  O.position.set(...p); O.rotation.set(...r); O.scale.set(...s); O.updateMatrix();
  const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(O.matrix);
  const n = q.attributes.position.count, a = new Float32Array(n * 3), col = tone(c);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); q.clearGroups(); return q;
};
const B = (w, h, d, c, x = 0, y = 0, z = 0, r) => part(new THREE.BoxGeometry(w, h, d), c, [x, y, z], r);
// 角の丸い箱
// 面取りした箱(44枚)。法線を面の向きのままにすると、縁は丸く見える。縁には塗りのすれが出る
const chamfer = (w, h, d, q) => {
  const half = [w / 2, h / 2, d / 2], pos = [], nor = [], edge = [];
  const vert = (axis, sg) => { const p = half.map((v, i) => sg[i] * (i === axis ? v : v - q)), n = [0, 0, 0]; n[axis] = sg[axis]; return { p, n }; };
  const tri = (a, b, c, e) => {
    const u = [0, 1, 2].map((i) => b.p[i] - a.p[i]), v = [0, 1, 2].map((i) => c.p[i] - a.p[i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (m[0] * (a.p[0] + b.p[0] + c.p[0]) + m[1] * (a.p[1] + b.p[1] + c.p[1]) + m[2] * (a.p[2] + b.p[2] + c.p[2]) < 0) [b, c, e] = [c, b, e && [e[0], e[2], e[1]]];
    [a, b, c].forEach((t, i) => { pos.push(...t.p); nor.push(...t.n); edge.push(...(e ? e[i] : [0.035, 0.5, 1, 1])); });
  };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const [i, j] = [0, 1, 2].filter((k) => k !== a), W = half[i] * 2, H = half[j] * 2;
    const at = (si, sj) => { const sg = [0, 0, 0]; sg[a] = s; sg[i] = si; sg[j] = sj; return [vert(a, sg), [si < 0 ? q : W - q, sj < 0 ? q : H - q, W, H]]; };
    const [A, B2, C2, D] = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
    tri(A[0], B2[0], C2[0], [A[1], B2[1], C2[1]]); tri(A[0], C2[0], D[0], [A[1], C2[1], D[1]]);
  }
  for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    const k = 3 - a - b, at = (ax, sk) => { const sg = [0, 0, 0]; sg[a] = sa; sg[b] = sb; sg[k] = sk; return vert(ax, sg); };
    const A = at(a, -1), B2 = at(a, 1), C2 = at(b, 1), D = at(b, -1); tri(A, B2, C2); tri(A, C2, D);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(vert(0, [sx, sy, sz]), vert(1, [sx, sy, sz]), vert(2, [sx, sy, sz]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('kEdge', new THREE.Float32BufferAttribute(edge, 4)); return g;
};
const Q = (w, h, d, c, x = 0, y = 0, z = 0, rad = 0.06, r, seg = 2) => part(seg > 2 ? new RoundedBoxGeometry(w, h, d, seg, Math.min(rad, w / 2.05, h / 2.05, d / 2.05)) : chamfer(w, h, d, Math.min(rad, w / 2.4, h / 2.4, d / 2.4)), c, [x, y, z], r);
let LO = 1;
const lo = (n, min) => Math.max(Math.min(n, min), Math.round(n * LO));
const lod = (kind, fn) => { LO = { cheese: 1, sugar: 1, biscuit: 1, flower: 0.52, cabbage: 0.6, post: 0.6, stall: 0.6, crate: 0.6, car: 0.65, pumpkin: 0.65, house: 0.6 }[kind] || 0.72; const g = fn(); LO = 1; return g; };
const C = (r0, r1, h, c, x = 0, y = 0, z = 0, k = 8, r) => part(new THREE.CylinderGeometry(r0, r1, h, lo(k, 5)), c, [x, y, z], r);
const S = (rad, c, x = 0, y = 0, z = 0, s = [1, 1, 1], a = 7, b = 5) => part(new THREE.SphereGeometry(rad, lo(a, 5), lo(b, 4)), c, [x, y, z], [0, 0, 0], s);
const P = (rad, len, c, x = 0, y = 0, z = 0, r = [0, 0, 0], s = [1, 1, 1], k = 10) => part(new THREE.CapsuleGeometry(rad, len, LO < 1 ? 2 : 3, lo(k, 6)), c, [x, y, z], r, s);
const T = (R0, tube, c, x = 0, y = 0, z = 0, r = [0, 0, 0], arc = TAU, k = 16, j = 6, s = [1, 1, 1]) => part(new THREE.TorusGeometry(R0, tube, lo(j, 4), lo(k, 9), arc), c, [x, y, z], r, s);
const merge = (list) => mergeGeometries(list);
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
// 頂点ごとに色を塗り直す
const bake = (g, f) => { const p = g.attributes.position, c = g.attributes.color, col = new THREE.Color(); for (let i = 0; i < p.count; i++) { f(col.fromArray(c.array, i * 3), p.getX(i), p.getY(i), p.getZ(i)); col.toArray(c.array, i * 3); } return g; };
// でこぼこにする(同じ場所の点は同じだけ動くので、裂けない)
const lumpy = (g, amp, flat = false) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (n) => (hash(Math.round(x * 97), Math.round(y * 97), Math.round(z * 97) + n) - 0.5) * amp; p.setXYZ(i, x + k(1), y + k(2), z + k(3)); } if (flat) g.computeVertexNormals(); return g; };
// 葉の色むら。下は影の深い緑、上は日の当たる黄緑
const leaves = (g) => { const dark = new THREE.Color('#1f4a2a'), lit = new THREE.Color('#c8d860'); return bake(g, (c, x, y, z) => { const n = hash(Math.round(x * 23), Math.round(y * 23), Math.round(z * 23)); c.lerp(n < 0.5 ? dark : lit, Math.abs(n - 0.5) * 0.7).lerp(dark, clamp((0.75 - y) * 0.5, 0, 0.3)); }); };
// 毛並み。楕円体の表面に短い毛の房を植える
const fur = (n, c, at, rad, s, len, seed, skip) => {
  const u = rng(seed), pos = [], nor = [], colr = [], base = tone(c), col = new THREE.Color(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), tip = new THREE.Vector3(), down = new THREE.Vector3(0, -0.7, 0), V = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < n; i++) {
    const y = u() * 2 - 1, q = Math.sqrt(1 - y * y), t = u() * TAU; d.set(q * Math.cos(t), y, q * Math.sin(t));
    p.set(d.x * rad * s[0] + at[0], d.y * rad * s[1] + at[1], d.z * rad * s[2] + at[2]);
    if (skip && skip(p)) continue;
    d.set(d.x / s[0], d.y / s[1], d.z / s[2]).normalize();
    a.set(d.y, -d.x, 0.001).normalize(); b.crossVectors(d, a);
    tip.copy(p).addScaledVector(d, len * (0.5 + u() * 0.7)).addScaledVector(down, len * (0.3 + u() * 0.5));
    for (let k = 0; k < 3; k++) V[k].copy(p).addScaledVector(a, Math.cos(k * 2.094) * len * 0.34).addScaledVector(b, Math.sin(k * 2.094) * len * 0.34).addScaledVector(d, -len * 0.2);
    col.copy(base).multiplyScalar(0.82 + u() * 0.42);
    for (let k = 0; k < 3; k++) for (const v of [V[k], V[(k + 1) % 3], tip]) { pos.push(v.x, v.y, v.z); nor.push(d.x, d.y, d.z); colr.push(col.r, col.g, col.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setAttribute('kEdge', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 4), 4)); return g;
};

// ───── 材質。塗った木、フェルト、陶器、ブリキ、焼き菓子
let MT = null;
const materials = () => {
  if (MT) return MT;
  const v = { vertexColors: true }, k = (kind, o) => kiji[kind]('#ffffff', { ...v, ...o });
  return (MT = {
    wood: k('wood', { scale: 0.55, tone: 0.55, wear: 1.5, dirt: '#5a3418', roughness: 0.38 }),
    toy: k('wood', { scale: 0.9, tone: 0.42, wear: 1.7, dirt: '#5a3418', roughness: 0.3, clearcoat: 0.7 }),
    bake: k('plaster', { scale: 1.3, tone: 0.55, bump: 1.6, dirt: '#6a3008', roughness: 0.82 }),
    sugar: k('stone', { scale: 2.2, tone: 0.22, bump: 1.8, dirt: '#8a8478', roughness: 0.34, emissive: lin('#2a2620') }),
    soft: k('bone', { scale: 0.9, tone: 0.3, bump: 0.5, dirt: '#c88a10', roughness: 0.45 }),
    waxy: k('glaze', { scale: 0.9, tone: 0.55, bump: 0.4, dirt: '#4a1a08', roughness: 0.3, clearcoat: 0.6 }),
    felt: k('velvet', { scale: 1.3, tone: 0.55, bump: 1.1, dirt: '#1a3010' }),
    cloth: k('cloth', { scale: 1.1, tone: 0.45, bump: 1.4, dirt: '#2a1a10' }),
    glaze: k('glaze', { scale: 0.7, tone: 0.25, roughness: 0.1, dirt: '#8a7a52' }),
    tin: k('brass', { scale: 1.1, tone: 0.5, dirt: '#6a3414', metalness: 0.45, roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.12 }),
    steel: k('brass', { scale: 0.8, tone: 0.45, dirt: '#3a3c44', metalness: 1, roughness: 0.2 }),
    stone: k('stone', { scale: 0.8, tone: 0.85, bump: 1.2 }),
    plush: k('velvet', { scale: 0.9, tone: 0.5, bump: 0.9, dirt: '#4a2408' }),
    paint: k('wood', { scale: 0.9, tone: 0.12, wear: 0.25, dirt: '#c08868', roughness: 0.32, clearcoat: 0.7 }),
    cotton: k('velvet', { scale: 2.2, tone: 0.18, bump: 1.6, dirt: '#6a78b8', roughness: 0.98 }),
    felt2: k('velvet', { scale: 1.6, tone: 0.3, bump: 1.2, dirt: '#5a3a6a' }),
    gold: k('brass', { scale: 1.6, tone: 0.3, dirt: '#8a5a10', metalness: 0.6, roughness: 0.3, emissive: lin('#6a4400') }),
  });
};
const KMAT = { bean: 'waxy', pea: 'waxy', biscuit: 'bake', sugar: 'sugar', cheese: 'soft', flower: 'felt', cabbage: 'felt', pumpkin: 'waxy', post: 'toy', house: 'toy', hut: 'toy', cottage: 'paint', stall: 'toy', crate: 'wood', tree: 'felt', tower: 'toy', block: 'toy', car: 'tin', pine: 'felt', peak: 'stone', puff: 'cotton', starF: 'felt2', starG: 'gold', starW: 'wood' };
const BMAT = { ant: 'waxy', hen: 'glaze', cow: 'glaze', horse: 'wood', sheep: 'plush', man: 'toy', ufo: 'tin', boat: 'toy', hat: 'cloth' };

// 床との接し目の影
let blobTex = null;
const blobMat = (opacity = 0.55) => {
  blobTex ||= canvasTex(128, (g, s) => { const G = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); G.addColorStop(0, 'rgba(40,16,4,1)'); G.addColorStop(0.55, 'rgba(40,16,4,.62)'); G.addColorStop(1, 'rgba(40,16,4,0)'); g.clearRect(0, 0, s, s); g.fillStyle = G; g.fillRect(0, 0, s, s); });
  return new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
};
const flatPlane = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

// 潰れる物。大きさ1で作り、足元が y=0
const pane = (w, h, c, x, y, z, ry = 0) => part(new THREE.PlaneGeometry(w, h), c, [x, y, z], [0, ry, 0]);
const starShape = (a, b) => new THREE.Shape(Array.from({ length: 10 }, (_, k) => new THREE.Vector2(Math.sin(k * Math.PI / 5) * (k % 2 ? b : a), Math.cos(k * Math.PI / 5) * (k % 2 ? b : a))));
// 後ろの日が当たる側の輪郭に、細く光る縁を足す
const starRim = (a, b, z, w) => merge(Array.from({ length: 10 }, (_, k) => k).flatMap((k) => {
  const pt = (i) => { const q = (i % 2 ? b : a); return [Math.sin(i * Math.PI / 5) * q, Math.cos(i * Math.PI / 5) * q]; }, p0 = pt(k), p1 = pt(k + 1), mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
  return (-0.55 * mx + 0.83 * my) / Math.hypot(mx, my) > 0.25 ? [bake(B(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + w * 0.6, w, w, '#fff2b8', mx, my, z, [0, 0, Math.atan2(p1[1] - p0[1], p1[0] - p0[0])]), (c) => c.multiplyScalar(3.2))] : [];
}));
const houseShape = (wall, roof, strip, ridge) => merge([Q(0.9, 0.62, 0.72, wall, 0, 0.31, 0, 0.035, undefined, 1),
    // 切妻の壁と、軒の出た屋根板
    part(new THREE.CylinderGeometry(0.42, 0.42, 0.88, 3), wall, [0, 0.74, 0], [0, 0, Math.PI / 2], [0.72, 1, 0.99]),
    ...[-1, 1].map((i) => B(1.02, 0.07, 0.6, roof, 0, 0.8, i * 0.235, [i * 0.72, 0, 0])),
    ...[-1, 1].flatMap((i) => [1, 2].map((j) => B(1.04, 0.022, 0.03, strip, 0, 0.84 - (j - 1.5) * 0.19 + 0.03, i * (0.235 + (j - 1.5) * 0.22), [i * 0.72, 0, 0]))),
    Q(0.98, 0.07, 0.09, ridge, 0, 1.0, 0, 0.03, undefined, 1), B(0.13, 0.3, 0.13, '#8d5a44', 0.25, 1.02, 0.16), B(0.17, 0.05, 0.17, '#e8d8c0', 0.25, 1.18, 0.16),
    pane(0.24, 0.38, '#f8f0dc', 0, 0.19, 0.364), pane(0.18, 0.34, '#7a4a2a', 0, 0.17, 0.374), S(0.018, '#e8c050', 0.05, 0.18, 0.39),
    ...[-0.29, 0.29].flatMap((x) => [pane(0.22, 0.22, '#f8f0dc', x, 0.39, 0.364), pane(0.17, 0.17, '#4a86a8', x, 0.39, 0.372), pane(0.17, 0.018, '#f8f0dc', x, 0.39, 0.38), pane(0.018, 0.17, '#f8f0dc', x, 0.39, 0.38), B(0.24, 0.03, 0.06, '#c8a070', x, 0.27, 0.38)]),
    pane(0.22, 0.22, '#f8f0dc', 0.454, 0.39, 0, Math.PI / 2), pane(0.17, 0.17, '#4a86a8', 0.462, 0.39, 0, Math.PI / 2), pane(0.17, 0.018, '#f8f0dc', 0.47, 0.39, 0, Math.PI / 2)]);
const KIND = {
  bean: () => merge([bake(S(0.45, '#a8482a', 0, 0.28, 0, [1.3, 0.65, 0.85], 18, 12), (c, x, y, z) => c.multiplyScalar(0.8 + hash(Math.round(x * 9), Math.round(y * 9), Math.round(z * 9)) * 0.45)), T(0.2, 0.028, '#f0d8a8', 0.06, 0.5, 0.06, [Math.PI / 2, 0, 0.2], 3.4, 14, 5, [1.4, 0.8, 1])]),
  pea: () => merge([S(0.4, '#7cb43c', 0, 0.38, 0, [1, 1, 1], 18, 12), S(0.07, '#cfe890', 0.14, 0.7, 0.1), C(0.02, 0.03, 0.14, '#6a8a2a', 0, 0.82, 0, 5, [0.3, 0, 0.2])]),
  biscuit: () => {
    const body = part(new THREE.LatheGeometry([[0.01, 0], [0.52, 0], [0.6, 0.03], [0.635, 0.09], [0.62, 0.16], [0.56, 0.215], [0.46, 0.2], [0.36, 0.235], [0.2, 0.25], [0.01, 0.26]].map(([a, b]) => new THREE.Vector2(a, b)), 22), '#e2a85a');
    body.computeVertexNormals();
    const brown = new THREE.Color('#8a4616'), pale = new THREE.Color('#f2cd8c');
    bake(body, (c, x, y, z) => { const d = Math.hypot(x, z), n = hash(Math.round(x * 14), 1, Math.round(z * 14)); c.lerp(brown, clamp((d - 0.42) * 4.2 + (n - 0.5) * 0.6 + (y < 0.05 ? 0.5 : 0), 0, 0.92)).lerp(pale, clamp(0.55 - d * 1.6 + (n - 0.6), 0, 0.6)); });
    const list = [body];
    for (let i = 0; i < 7; i++) { const a = i * 0.9, d = i ? 0.28 : 0; list.push(C(0.034, 0.022, 0.012, '#8a4a18', Math.cos(a) * d, 0.256 - d * 0.06, Math.sin(a) * d, 7)); }
    for (const [x, z, a, l] of [[0.3, 0.2, 0.6, 0.2], [0.42, 0.24, 0.1, 0.16], [-0.36, -0.14, -0.5, 0.22], [-0.46, -0.06, 0.4, 0.14], [0.06, -0.38, 1.5, 0.18]]) list.push(B(l, 0.014, 0.018, '#a8641e', x, 0.232, z, [0, a, 0]));
    for (let i = 0; i < 22; i++) { const a = hash(i, 2, 3) * TAU, d = Math.sqrt(hash(i, 5, 1)) * 0.46; list.push(part(new THREE.OctahedronGeometry(0.018), '#fff6e0', [Math.cos(a) * d, 0.256 - d * 0.07, Math.sin(a) * d], [i, i * 2, 0])); }
    return merge(list);
  },
  sugar: () => {
    const list = [lumpy(Q(0.62, 0.62, 0.62, '#fbf7ee', 0, 0.31, 0, 0.07, undefined, 3), 0.026, true)];
    for (let i = 0; i < 30; i++) { const f = i % 3, a = hash(i, 1, 2) * 0.5 - 0.25, b = hash(i, 3, 4) * 0.5 - 0.25; list.push(part(new THREE.OctahedronGeometry(0.02 + hash(i, 6, 6) * 0.014), i % 4 ? '#ffffff' : '#e4ecf4', f === 0 ? [a, 0.62, b] : f === 1 ? [0.31, 0.31 + a, b] : [a, 0.31 + b, 0.31], [i, i * 3, i * 5])); }
    for (let i = 0; i < 7; i++) list.push(part(new THREE.OctahedronGeometry(0.025), '#ffffff', [0.36 + hash(i, 8, 8) * 0.2, 0.02, hash(i, 9, 9) * 0.6 - 0.2], [i, i, 0]));
    return merge(list);
  },
  cheese: () => {
    const sh = new THREE.Shape([[0.6, 0], [-0.36, 0.5], [-0.36, -0.5]].map(([x, z]) => new THREE.Vector2(x, z)));
    const body = part(new THREE.ExtrudeGeometry(sh, { depth: 0.34, bevelSegments: 3, bevelSize: 0.05, bevelThickness: 0.05 }), '#f7c43e', [0, 0.39, 0], [Math.PI / 2, 0, 0]);
    bake(body, (c, x, y) => { if (y > 0.415) c.offsetHSL(0.004, 0, 0.035); });
    const list = [body];
    // 穴。くぼみの底は濃く、ふちは明るく
    for (const [x, z, q] of [[0.06, -0.04, 0.12], [-0.2, 0.2, 0.085], [-0.2, -0.22, 0.06], [0.26, 0.05, 0.05], [-0.06, 0.16, 0.035]]) list.push(part(new THREE.CircleGeometry(q, 12), '#c07c0c', [x, 0.443, z], [-Math.PI / 2, 0, 0]), part(new THREE.CircleGeometry(q * 0.72, 10), '#e2a018', [x + q * 0.18, 0.445, z + q * 0.14], [-Math.PI / 2, 0, 0]), T(q, 0.018, '#fbd460', x, 0.44, z, [Math.PI / 2, 0, 0], TAU, 12, 4));
    for (const [y, z, q] of [[0.25, 0.15, 0.085], [0.14, -0.2, 0.06], [0.3, -0.06, 0.035]]) list.push(part(new THREE.CircleGeometry(q, 16), '#c88410', [-0.413, y, z], [0, -Math.PI / 2, 0]), T(q, 0.015, '#f6c84a', -0.41, y, z, [0, Math.PI / 2, 0], TAU, 12, 4));
    return merge(list);
  },
  flower: () => merge([C(0.05, 0.05, 0.5, '#3f8f35', 0, 0.25, 0, 5), ...[0, 1, 2, 3, 4].map((i) => S(0.15, '#ffffff', Math.cos(i * 1.256) * 0.17, 0.55, Math.sin(i * 1.256) * 0.17, [1, 0.4, 1], 6, 4)), S(0.11, '#ffc51e', 0, 0.59, 0, [1, 0.7, 1], 6, 4), B(0.3, 0.04, 0.12, '#4fa83a', 0.12, 0.18, 0)]),
  cabbage: () => leaves(merge([S(0.4, '#80b85c', 0, 0.3, 0, [1, 0.8, 1], 10, 7), S(0.3, '#b4d884', 0, 0.45, 0, [1, 0.8, 1], 8, 6), ...[0, 1, 2, 3].map((i) => S(0.3, '#579c44', Math.cos(i * 1.57) * 0.32, 0.12, Math.sin(i * 1.57) * 0.32, [1, 0.35, 1], 6, 4))])),
  pumpkin: () => merge([...[0, 1, 2, 3, 4, 5].map((i) => S(0.27, i % 2 ? '#f07c1c' : '#ff9426', Math.cos(i * 1.047) * 0.18, 0.28, Math.sin(i * 1.047) * 0.18, [1, 1.05, 1], 8, 6)), C(0.04, 0.07, 0.18, '#557a2a', 0, 0.58, 0, 5)]),
  post: () => merge([Q(0.14, 0.64, 0.14, '#f4e6cc', -0.38, 0.32, 0, 0.03, undefined, 1), Q(0.14, 0.64, 0.14, '#f4e6cc', 0.38, 0.32, 0, 0.03, undefined, 1), B(1, 0.1, 0.07, '#dfc49a', 0, 0.47, 0), B(1, 0.1, 0.07, '#dfc49a', 0, 0.22, 0), ...[-0.38, 0.38].map((x) => S(0.075, '#c8503a', x, 0.68, 0, [1, 0.8, 1], 8, 6))]),
  house: () => houseShape('#f6efe2', '#c4503a', '#96382a', '#a83c2c'),
  // 牧場の家。白い壁に赤い屋根の、塗りたての色
  cottage: () => houseShape('#fffaf0', '#ee4a36', '#d43a2a', '#d8362a'),
  // 遠くの家。面の少ない形
  hut: () => merge([B(0.9, 0.62, 0.72, '#f6efe2', 0, 0.31, 0), part(new THREE.CylinderGeometry(0.42, 0.42, 0.88, 3), '#f6efe2', [0, 0.74, 0], [0, 0, Math.PI / 2], [0.72, 1, 0.99]),
    ...[-1, 1].map((i) => B(1.02, 0.07, 0.6, '#c4503a', 0, 0.8, i * 0.235, [i * 0.72, 0, 0])), B(0.98, 0.07, 0.09, '#a83c2c', 0, 1.0, 0), B(0.13, 0.3, 0.13, '#8d5a44', 0.25, 1.02, 0.16),
    pane(0.2, 0.36, '#7a4a2a', 0, 0.18, 0.364), ...[-0.29, 0.29].flatMap((x) => [pane(0.23, 0.23, '#f8f0dc', x, 0.39, 0.362), pane(0.17, 0.17, '#4a86a8', x, 0.39, 0.37)]),
    pane(0.23, 0.23, '#f8f0dc', 0.452, 0.39, 0, Math.PI / 2), pane(0.17, 0.17, '#4a86a8', 0.46, 0.39, 0, Math.PI / 2)]),
  stall: () => merge([...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => B(0.07, 0.8, 0.07, '#8a5a34', a * 0.45, 0.4, b * 0.32)), Q(1.0, 0.3, 0.7, '#b5793f', 0, 0.3, 0, 0.035, undefined, 1), ...[0, 1, 2, 3, 4].flatMap((i) => [B(0.23, 0.05, 0.9, i % 2 ? '#f6efe0' : '#d8505a', -0.46 + i * 0.23, 0.87, 0, [0.16, 0, 0]), part(new THREE.CircleGeometry(0.11, 7), i % 2 ? '#f6efe0' : '#d8505a', [-0.46 + i * 0.23, 0.79, 0.455])]), ...[0, 1, 2, 3, 4, 5].map((i) => part(new THREE.IcosahedronGeometry(0.11, 0), ['#e8602a', '#f0b41e', '#7cb43c'][i % 3], [-0.35 + i * 0.14, 0.52, 0.1 * (i % 2)]))]),
  crate: () => merge([Q(0.6, 0.5, 0.6, '#c88c50', 0, 0.25, 0, 0.03, undefined, 1), ...[0.08, 0.26, 0.44].map((y) => B(0.64, 0.05, 0.64, '#a86c38', 0, y, 0)), S(0.16, '#cc4030', -0.12, 0.55, 0, [1, 1, 1], 10, 7), S(0.16, '#cc4030', 0.14, 0.55, 0.1, [1, 1, 1], 10, 7)]),
  tree: () => merge([C(0.08, 0.12, 0.5, '#8a5a34', 0, 0.25, 0, 8), C(0.2, 0.22, 0.07, '#b8854e', 0, 0.035, 0, 10), leaves(lumpy(S(0.42, '#4c8c46', 0, 0.78, 0, [1, 1.05, 1], 13, 10), 0.05)), leaves(lumpy(S(0.27, '#6ea850', 0.18, 1.04, 0.12, [1, 1, 1], 10, 8), 0.04))]),
  tower: () => merge([Q(0.8, 2.2, 0.8, '#f4eee2', 0, 1.1, 0, 0.05, undefined, 1), ...[0, 1, 2, 3, 4].flatMap((i) => [-0.2, 0.2].flatMap((x) => [pane(0.2, 0.2, '#3a6488', x, 0.3 + i * 0.4, 0.418), B(0.25, 0.035, 0.06, '#c8a070', x, 0.18 + i * 0.4, 0.41), pane(0.2, 0.2, '#3a6488', 0.418, 0.3 + i * 0.4, x, Math.PI / 2)])), Q(0.92, 0.12, 0.92, '#b05844', 0, 2.25, 0, 0.04, undefined, 1), C(0.14, 0.17, 0.24, '#c87850', 0.15, 2.43, -0.1, 10), part(new THREE.ConeGeometry(0.2, 0.18, 10), '#8a4030', [0.15, 2.64, -0.1]), C(0.018, 0.018, 0.4, '#7a5a3a', -0.2, 2.5, 0.2, 5), S(0.05, '#d8a840', -0.2, 2.72, 0.2)]),
  block: () => merge([Q(0.9, 0.8, 0.9, '#f4eee2', 0, 0.4, 0, 0.07, undefined, 1), ...[0.3, 0.58].flatMap((y) => [-0.22, 0.22].flatMap((x) => [B(0.2, 0.15, 0.025, '#4a5878', x, y, 0.452), B(0.025, 0.15, 0.2, '#4a5878', 0.452, y, x)])), Q(0.98, 0.1, 0.98, '#c8a878', 0, 0.85, 0, 0.04, undefined, 1), Q(0.3, 0.16, 0.3, '#8a96a8', 0.18, 0.96, 0.1, 0.04, undefined, 1)]),
  car: () => merge([Q(0.94, 0.27, 0.52, '#f6f2ea', 0, 0.25, 0, 0.11), Q(0.5, 0.27, 0.46, '#f6f2ea', -0.06, 0.48, 0, 0.11), ...[-0.232, 0.232].flatMap((z) => [-0.17, 0.05].map((x) => B(0.17, 0.13, 0.012, '#35506a', x, 0.5, z))), B(0.012, 0.13, 0.34, '#35506a', 0.19, 0.5, 0), B(0.012, 0.13, 0.34, '#35506a', -0.312, 0.5, 0),
    // 折り返しの継ぎ目と、ぜんまいの鍵
    B(0.945, 0.018, 0.525, '#b0a898', 0, 0.21, 0), ...[-0.17, 0.17].map((z) => S(0.045, '#f8e090', 0.465, 0.27, z, [0.5, 1, 1], 8, 6)), C(0.025, 0.025, 0.16, '#c8a040', -0.5, 0.33, 0, 6, [0, 0, Math.PI / 2]), T(0.07, 0.022, '#c8a040', -0.6, 0.33, 0, [0.4, Math.PI / 2, 0], TAU, 12, 5),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [C(0.135, 0.135, 0.09, '#2e2a2c', a * 0.29, 0.135, b * 0.26, 14, [Math.PI / 2, 0, 0]), C(0.065, 0.065, 0.11, '#d8d4c8', a * 0.29, 0.135, b * 0.26, 10, [Math.PI / 2, 0, 0])])]),
  pine: () => merge([C(0.07, 0.1, 0.3, '#7b4e2d', 0, 0.15, 0, 7), lumpy(part(new THREE.ConeGeometry(0.42, 0.62, 12, 2), '#2f6e4c', [0, 0.55, 0]), 0.04), lumpy(part(new THREE.ConeGeometry(0.3, 0.5, 11, 2), '#45885c', [0, 0.92, 0]), 0.035)]),
  peak: () => merge([part(new THREE.ConeGeometry(0.72, 1.05, 7), '#8d7a68', [0, 0.52, 0]), part(new THREE.ConeGeometry(0.3, 0.44, 7), '#ffffff', [0, 0.85, 0]), part(new THREE.ConeGeometry(0.9, 0.3, 7), '#5f9a50', [0, 0.15, 0])]),
  // 綿をちぎった雲。ふくらみの上は白く、下へ行くほど青い影
  puff: () => {
    const g = merge([[0, 0.17, 0, 0.36], [0.34, 0.11, 0.1, 0.25], [-0.34, 0.1, -0.06, 0.24], [0.1, 0.09, -0.3, 0.2], [-0.12, 0.08, 0.3, 0.2], [0.52, 0.05, -0.1, 0.13], [-0.5, 0.05, 0.18, 0.14]].map(([x, y, z, q]) => { const b = lumpy(new THREE.SphereGeometry(q, 11, 8), q * 0.1); b.computeVertexNormals(); return part(b, '#ffffff', [x, y, z], [0, 0, 0], [1, 0.62, 1]); }));
    const lit = new THREE.Color('#ffffff'), shade = new THREE.Color('#8fa2dc');
    return bake(g, (c, x, y) => c.copy(shade).lerp(lit, clamp((y + 0.02) / 0.26 - x * 0.25)));
  },
  // 星は三つ。縫ったフェルト、折った金紙、木の板
  starF: () => {
    const sh = starShape(0.38, 0.2);
    const g = part(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.05, bevelSegments: 3, curveSegments: 1 }), '#ffffff', [0, 0.45, -0.01]);
    g.computeVertexNormals();
    const st = [], pts = sh.getPoints(1);
    for (let k = 0; k < 10; k++) { const a = pts[k], b = pts[(k + 1) % 10]; for (const t of [0.22, 0.5, 0.78]) st.push(B(0.05, 0.018, 0.02, '#8a6a90', (a.x + (b.x - a.x) * t) * 0.8, 0.45 + (a.y + (b.y - a.y) * t) * 0.8, 0.114, [0, 0, Math.atan2(b.y - a.y, b.x - a.x)])); }
    return merge([g, ...st, starRim(0.44, 0.245, 0, 0.032).translate(0, 0.45, 0)]);
  },
  starG: () => {
    const pts = starShape(0.46, 0.19).getPoints(1), pos = [];
    for (let k = 0; k < 10; k++) { const a = pts[k], b = pts[(k + 1) % 10]; pos.push(b.x, b.y, 0, a.x, a.y, 0, 0, 0, 0.13); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return merge([part(g, '#ffc22a', [0, 0.16, 0], [-1.2, 0, 0]), starRim(0.47, 0.2, 0, 0.026).rotateX(-1.2).translate(0, 0.16, 0)]);
  },
  starW: () => {
    const g = new THREE.ExtrudeGeometry(starShape(0.4, 0.21), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2, curveSegments: 1 });
    return merge([starRim(0.425, 0.23, 0.14, 0.028).rotateX(-Math.PI / 2).translate(0, 0.04, 0), part(g, '#d99a55', [0, 0.04, 0], [-Math.PI / 2, 0, 0]), C(0.075, 0.075, 0.03, '#c2402c', 0, 0.2, 0, 14)]);
  },
};
// 逃げる者たち。前が +z
const legs = (c, x, z, h, w) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => B(w, h, w, c, a * x, h / 2, b * z));
const BEAST = {
  ant: () => merge([S(0.07, '#3a1d12', 0, 0.09, -0.11, [1, 0.9, 1.3]), S(0.05, '#3a1d12', 0, 0.09, 0.01), S(0.065, '#4a2616', 0, 0.11, 0.11), ...[-1, 0, 1].map((i) => B(0.3, 0.015, 0.015, '#2a140c', 0, 0.06, i * 0.07)), B(0.015, 0.015, 0.14, '#2a140c', 0.04, 0.18, 0.2, [-0.5, 0.4, 0]), B(0.015, 0.015, 0.14, '#2a140c', -0.04, 0.18, 0.2, [-0.5, -0.4, 0]), S(0.02, '#ffffff', 0.035, 0.15, 0.16), S(0.02, '#ffffff', -0.035, 0.15, 0.16)]),
  hen: () => merge([S(0.2, '#ffffff', 0, 0.27, 0, [1, 0.95, 1.2], 9, 7), S(0.12, '#ffffff', 0, 0.47, 0.19), B(0.05, 0.12, 0.13, '#e8322c', 0, 0.6, 0.18), part(new THREE.ConeGeometry(0.05, 0.13, 5), '#ffab1c', [0, 0.46, 0.34], [Math.PI / 2, 0, 0]), S(0.025, '#111111', 0.09, 0.5, 0.26), S(0.025, '#111111', -0.09, 0.5, 0.26), B(0.04, 0.2, 0.18, '#f0f0f0', 0, 0.38, -0.26, [-0.6, 0, 0]), C(0.025, 0.025, 0.14, '#ffab1c', 0.08, 0.07, 0, 4), C(0.025, 0.025, 0.14, '#ffab1c', -0.08, 0.07, 0, 4)]),
  cow: () => merge([P(0.25, 0.38, '#f4ecdc', 0, 0.52, -0.02, [Math.PI / 2, 0, 0], [1.05, 1, 0.9], 14),
    S(0.17, '#33282a', 0.1, 0.62, -0.18, [1, 0.8, 1.2], 9, 7), S(0.14, '#33282a', -0.15, 0.5, 0.12, [0.8, 1, 1.1], 9, 7),
    S(0.21, '#f4ecdc', 0, 0.78, 0.5, [0.95, 0.95, 0.9], 14, 10), S(0.14, '#e8a0a0', 0, 0.7, 0.66, [1.15, 0.75, 0.75], 12, 8), S(0.02, '#8a5050', 0.06, 0.71, 0.77), S(0.02, '#8a5050', -0.06, 0.71, 0.77), S(0.085, '#33282a', 0.11, 0.86, 0.55, [1, 1, 0.9], 8, 6),
    ...[-1, 1].flatMap((i) => [part(new THREE.ConeGeometry(0.04, 0.18, 8), '#e0cc98', [i * 0.13, 0.99, 0.46], [0, 0, -i * 0.55]), S(0.09, '#f4ecdc', i * 0.24, 0.84, 0.44, [1.25, 0.6, 0.6], 8, 6), S(0.034, '#181214', i * 0.1, 0.82, 0.69, [1, 1, 1], 8, 6)]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [C(0.075, 0.065, 0.3, '#f0e8d8', a * 0.16, 0.2, b * 0.27, 9), C(0.072, 0.078, 0.07, '#4a3830', a * 0.16, 0.035, b * 0.27, 9)]),
    S(0.11, '#e8a0a0', 0, 0.3, -0.12, [1.1, 0.7, 1.1]), C(0.018, 0.018, 0.42, '#f0e8d8', 0, 0.46, -0.48, 5, [0.3, 0, 0]), S(0.05, '#33282a', 0, 0.26, -0.54, [1, 1.5, 1]), T(0.17, 0.025, '#b84038', 0, 0.68, 0.36, [-0.5, 0, 0], TAU, 14, 5), S(0.055, '#e0b040', 0, 0.54, 0.47)]),
  horse: () => merge([P(0.18, 0.42, '#b06c30', 0, 0.68, 0, [Math.PI / 2, 0, 0], [1, 1, 1.05], 12), P(0.11, 0.36, '#b06c30', 0, 0.97, 0.4, [0.55, 0, 0]), P(0.12, 0.2, '#b06c30', 0, 1.17, 0.62, [1.82, 0, 0]), S(0.09, '#dcbc90', 0, 1.12, 0.83, [1.1, 0.9, 1], 10, 8), Q(0.07, 0.56, 0.16, '#4a2a18', 0, 1.08, 0.27, 0.03, [0.55, 0, 0], 1),
    ...[-1, 1].flatMap((i) => [part(new THREE.ConeGeometry(0.045, 0.14, 7), '#b06c30', [i * 0.08, 1.36, 0.52]), S(0.03, '#181210', i * 0.11, 1.22, 0.69, [1, 1, 1], 8, 6)]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [C(0.062, 0.042, 0.52, '#a0602a', a * 0.11, 0.3, b * 0.27, 8), C(0.052, 0.062, 0.08, '#3a2418', a * 0.11, 0.04, b * 0.27, 8)]), P(0.06, 0.34, '#4a2a18', 0, 0.55, -0.48, [0.55, 0, 0], [1, 1, 1.4], 8), T(0.185, 0.022, '#3a5a8a', 0, 0.68, -0.02, [0, 0, 0], TAU, 16, 5)]),
  sheep: () => merge([...[[0, 0, 0], [0.14, 0.06, 0.16], [-0.14, 0.06, -0.1], [0.1, 0.08, -0.2], [-0.1, 0.08, 0.18]].map(([x, y, z]) => S(0.24, '#fbf6ea', x, 0.46 + y, z)), S(0.14, '#4a3c38', 0, 0.62, 0.42, [0.9, 1, 0.95], 10, 8), S(0.06, '#4a3c38', 0.15, 0.68, 0.38, [1.6, 0.6, 0.8]), S(0.06, '#4a3c38', -0.15, 0.68, 0.38, [1.6, 0.6, 0.8]), S(0.035, '#ffffff', 0.07, 0.66, 0.53), S(0.035, '#ffffff', -0.07, 0.66, 0.53), ...legs('#3a3238', 0.13, 0.17, 0.26, 0.08)]),
  man: () => merge([C(0.1, 0.17, 0.34, '#ffffff', 0, 0.35, 0, 8), S(0.14, '#ffd3a8', 0, 0.66, 0, [1, 1, 1], 9, 7), B(0.08, 0.2, 0.09, '#2c3b66', 0.08, 0.1, 0), B(0.08, 0.2, 0.09, '#2c3b66', -0.08, 0.1, 0), B(0.06, 0.34, 0.06, '#ffd3a8', 0.19, 0.64, 0, [0, 0, -0.55]), B(0.06, 0.34, 0.06, '#ffd3a8', -0.19, 0.64, 0, [0, 0, 0.55]), S(0.025, '#222222', 0.05, 0.69, 0.13), S(0.025, '#222222', -0.05, 0.69, 0.13), S(0.04, '#8a2a20', 0, 0.61, 0.125, [1, 1.2, 0.5])]),
  ufo: () => merge([S(0.3, '#d8deee', 0, 0.3, 0, [1, 0.34, 1], 12, 6), S(0.16, '#7ff0ff', 0, 0.4, 0, [1, 1, 1], 10, 6), S(0.09, '#8fe05a', 0, 0.46, 0.06), S(0.022, '#111111', 0.04, 0.5, 0.14), S(0.022, '#111111', -0.04, 0.5, 0.14), ...[0, 1, 2, 3, 4, 5].map((i) => S(0.04, i % 2 ? '#ff5a7a' : '#ffd23d', Math.cos(i * 1.047) * 0.27, 0.28, Math.sin(i * 1.047) * 0.27))]),
  boat: () => merge([B(0.3, 0.14, 0.55, '#e8402c', 0, 0.08, 0), part(new THREE.ConeGeometry(0.19, 0.25, 4), '#e8402c', [0, 0.08, 0.38], [Math.PI / 2, Math.PI / 4, 0], [1, 1, 0.6]), C(0.015, 0.015, 0.55, '#6b4226', 0, 0.4, 0, 5), part(new THREE.ConeGeometry(0.22, 0.44, 3), '#ffffff', [0, 0.45, -0.02], [0, 0, 0], [0.15, 1, 1])]),
  hat: () => merge([C(0.2, 0.2, 0.03, '#f2c14e', 0, 0, 0, 12), C(0.1, 0.12, 0.11, '#f2c14e', 0, 0.06, 0, 10), C(0.122, 0.125, 0.035, '#d8402a', 0, 0.035, 0, 10)]),
};

// ───── 地面の絵
const made = {};
let cloudMat = null;
const pic = (k, draw, size = 512) => made[k] ||= canvasTex(size, (g, s) => draw(g, s, rng(k.length * 397 + k.charCodeAt(0))));
const specks = (g, s, r, cols, n, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const x = r() * s, y = r() * s; for (const o of [0, -s]) { g.fillRect(x + o, y, w * (0.5 + r()), h * (0.5 + r())); } } };
const tiles = (g, s, r, n, gap, cols, round) => { g.fillStyle = gap; g.fillRect(0, 0, s, s); const q = s / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.roundRect(i * q + (j % 2) * q / 2 + 3, j * q + 3, q - 6, q - 6, round); g.fill(); if (i === -1) { g.beginPath(); g.roundRect((n - 1) * q + (j % 2) * q / 2 + 3, j * q + 3, q - 6, q - 6, round); g.fill(); } } };
const planks = (g, s, r, cols, seam, n = 4) => {
  const q = s / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i % cols.length]; g.fillRect(i * q, 0, q, s);
    // 木目の流れと節
    const knot = [i * q + q * (0.3 + r() * 0.4), r() * s];
    for (let k = 0; k < 26; k++) {
      let x = i * q + r() * q; const y0 = r() * s, len = s * (0.2 + r() * 0.6); g.strokeStyle = r() < 0.8 ? `rgba(92,46,14,${0.1 + r() * 0.22})` : `rgba(255,224,170,${0.14 + r() * 0.2})`; g.lineWidth = 0.7 + r() * r() * 5;
      for (const o of [0, -s]) { g.beginPath(); for (let t = 0; t <= len; t += 16) { const y = y0 + t + o, d = (y - knot[1]) / 46, bend = Math.exp(-d * d) * 14 * Math.sign(x - knot[0]) * clamp(1 - Math.abs(x - knot[0]) / 30); g[t ? 'lineTo' : 'moveTo'](x + bend + Math.sin(t * 0.02 + k) * 3, y); } g.stroke(); }
    }
    if (i % 2 === 0) for (let k = 4; k > 0; k--) { g.fillStyle = `rgba(86,40,12,${0.55 - k * 0.1})`; g.beginPath(); g.ellipse(knot[0], knot[1], k * 3, k * 6, 0, 0, TAU); g.fill(); }
    g.fillStyle = seam; g.fillRect(i * q, 0, 4, s); const cut = ((i * 0.37) % 1) * s; g.fillRect(i * q, cut, q, 4); g.fillStyle = 'rgba(255,230,190,.35)'; g.fillRect(i * q + 4, 0, 2.5, s); g.fillRect(i * q, cut + 4, q, 2.5);
  }
};
const FLOOR = {
  main: () => pic('wood', (g, s, r) => planks(g, s, r, ['#e2b170', '#cf9a58', '#ebc284', '#d8a866', '#c68f52', '#e5b676'], '#7a4c24', 6), 1024),
  lawn: () => pic('lawn', (g, s, r) => { g.fillStyle = '#7ba44e'; g.fillRect(0, 0, s, s); specks(g, s, r, ['#64903e', '#96b862', '#6f9a44', '#87ac56'], 4200, 3, 9); specks(g, s, r, ['#f4ecd8', '#e8c050', '#d8849a'], 30, 6, 6); }),
  court: () => pic('court', (g, s, r) => tiles(g, s, r, 8, '#9c8a78', ['#f3e2c4', '#e8d2b0', '#f7ead2', '#ddc7a6'], 20)),
  table: () => pic('bridgew', (g, s, r) => { planks(g, s, r, ['#b87a40', '#a86c34', '#c48a50', '#b07238'], '#4a2a10'); }),
  fair: () => pic('asphalt', (g, s, r) => { g.fillStyle = '#737b94'; g.fillRect(0, 0, s, s); specks(g, s, r, ['#656d86', '#848ca4'], 1400, 5, 5); g.fillStyle = '#fff6c8'; for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4 + 14, s / 2 - 5, s / 8, 10); g.fillRect(s / 2 - 5, i * s / 4 + 14, 10, s / 8); } g.strokeStyle = '#aab0c4'; g.lineWidth = 6; g.strokeRect(0, 0, s, s); }),
  // 織りのじゅうたん。ひし形とぎざぎざの帯
  station: () => pic('rock', (g, s, r) => {
    g.fillStyle = '#c26a4c'; g.fillRect(0, 0, s, s);
    const q = s / 4;
    for (const y of [0, s / 2]) {
      g.fillStyle = '#3f7f86'; g.fillRect(0, y, s, 34); g.strokeStyle = '#f3dfb4'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 16; i++) g[i ? 'lineTo' : 'moveTo'](i * s / 16, y + (i % 2 ? 7 : 27)); g.stroke();
      for (let i = 0; i <= 4; i++) {
        const x = i * q, cy = y + 34 + (s / 2 - 34) / 2;
        for (const [k, c] of [[54, '#f3dfb4'], [38, '#3f7f86'], [20, '#e8a93c']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, cy - k); g.lineTo(x + k, cy); g.lineTo(x, cy + k); g.lineTo(x - k, cy); g.closePath(); g.fill(); }
      }
    }
    // 毛足
    for (let y = 0; y < s; y += 6) for (let x = 0; x < s; x += 6) { g.fillStyle = r() < 0.5 ? `rgba(255,240,210,${r() * 0.22})` : `rgba(70,20,10,${r() * 0.22})`; g.fillRect(x + r() * 2, y, 3, 6); }
  }),
  tower: () => pic('bed', (g, s, r) => { g.fillStyle = '#7fc7b8'; g.fillRect(0, 0, s, s); specks(g, s, r, ['#e8d9a8', '#5aa89c', '#f4ecc8'], 420, 14, 10); }),
  // 綿をちぎって敷いた雲。光は左から。ふくらみの右に青い影
  cloud: () => pic('cloud', (g, s, r) => {
    g.fillStyle = '#9fb0e4'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    const blob = (x, y, q, c0, c1) => { const G = g.createRadialGradient(x, y, 0, x, y, q); G.addColorStop(0, c0); G.addColorStop(0.55, c0); G.addColorStop(1, c1); g.fillStyle = G; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); };
    for (let i = 0; i < 16; i++) {
      const cx = (i % 4 + 0.15 + r() * 0.7) / 4 * s, cy = (Math.floor(i / 4) + 0.15 + r() * 0.7) / 4 * s, q = s * (0.115 + r() * 0.05);
      const bits = Array.from({ length: 7 }, (_, k) => { const a = k * 0.9 + r() * 0.7, d = k ? q * (0.35 + r() * 0.5) : 0; return [Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.85, q * (k ? 0.3 + r() * 0.3 : 0.75)]; });
      const hair = Array.from({ length: 130 }, () => { const a = r() * TAU, d = q * (0.7 + r() * 0.55), t = a + (r() - 0.5) * 2.6; return [Math.cos(a) * d * 1.15, Math.sin(a) * d * 0.85, Math.cos(t) * q * 0.3, Math.sin(t) * q * 0.3]; });
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        const x = cx + ox, y = cy + oy; if (x < -q * 2 || x > s + q * 2 || y < -q * 2 || y > s + q * 2) continue;
        for (const [a, b, d] of bits) blob(x + a + q * 0.3, y + b + q * 0.22, d * 1.15, 'rgba(92,108,184,.5)', 'rgba(92,108,184,0)');
        for (const [a, b, d] of bits) blob(x + a, y + b, d, 'rgba(214,224,250,.96)', 'rgba(214,224,250,0)');
        for (const [a, b, d] of bits) blob(x + a - d * 0.3, y + b - d * 0.24, d * 0.62, 'rgba(255,255,255,.95)', 'rgba(255,255,255,0)');
        g.lineWidth = s / 420; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); for (const [a, b, u, v] of hair) { g.moveTo(x + a, y + b); g.quadraticCurveTo(x + a + u * 0.5 - v * 0.4, y + b + v * 0.5 + u * 0.4, x + a + u, y + b + v); } g.stroke();
      }
    }
  }, 1024),
};
const LANDPIC = {
  kitchen: () => pic('kland', (g, s, r) => planks(g, s, r, ['#8e5630', '#7e4a28', '#9a6236', '#86502c', '#754424'], '#42240c', 5), 1024),
  field: () => pic('field', (g, s, r) => { g.fillStyle = '#9c6c42'; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { const y = i * s / 8, G = g.createLinearGradient(0, y, 0, y + s / 8); G.addColorStop(0, '#70482a'); G.addColorStop(0.4, '#a2714a'); G.addColorStop(0.75, '#b48458'); G.addColorStop(1, '#70482a'); g.fillStyle = G; g.fillRect(0, y, s, s / 8 + 1); } specks(g, s, r, ['#84582f', '#bc905e'], 1500, 5, 5); for (let i = 0; i < 8; i++) for (let x = 0; x < s; x += 32) { g.fillStyle = r() < 0.5 ? '#5c8838' : '#74a046'; g.beginPath(); g.arc(x + r() * 10, i * s / 8 + 38 + r() * 6, 6 + r() * 5, 0, TAU); g.fill(); } }),
  meadow: () => pic('meadow', (g, s, r) => { g.fillStyle = '#668f42'; g.fillRect(0, 0, s, s); for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, q = 30 + r() * 70, G = g.createRadialGradient(x, y, 0, x, y, q); G.addColorStop(0, r() < 0.5 ? 'rgba(150,170,80,.55)' : 'rgba(60,96,40,.55)'); G.addColorStop(1, 'rgba(100,140,60,0)'); g.fillStyle = G; g.fillRect(x - q, y - q, q * 2, q * 2); } specks(g, s, r, ['#547c34', '#80a854', '#73984a'], 3000, 4, 10); specks(g, s, r, ['#e8dca0'], 50, 6, 6); }),
  village: () => pic('vland', (g, s, r) => { g.fillStyle = '#c99668'; g.fillRect(0, 0, s, s); specks(g, s, r, ['#b07e52', '#dcb084', '#a87448'], 2200, 7, 6); for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? '#6c9448' : '#80a456'; g.beginPath(); g.arc(r() * s, r() * s, 14 + r() * 30, 0, TAU); g.fill(); } }),
  city: () => pic('cland', (g, s, r) => { g.fillStyle = '#4b5370'; g.fillRect(0, 0, s, s); const q = s / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#c9c2b4', '#b9b3c4', '#9ccb6a', '#d8c2a4'][Math.floor(r() * 4)]; g.fillRect(i * q + 12, j * q + 12, q - 24, q - 24); } g.fillStyle = '#fff2b0'; for (let i = 0; i < 4; i++) for (let k = 0; k < 16; k++) { g.fillRect(k * s / 16 + 8, i * q - 2, 16, 4); g.fillRect(i * q - 2, k * s / 16 + 8, 4, 16); } }),
  hills: () => pic('hills', (g, s, r) => { g.fillStyle = '#6fa84e'; g.fillRect(0, 0, s, s); for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, rx = 22 + r() * 48, ry = 16 + r() * 30, a = r() * 3, c = ['#5c9444', '#85bc58', '#a5a05a', '#4c8440'][Math.floor(r() * 4)]; g.save(); g.shadowColor = 'rgba(20,40,10,.5)'; g.shadowBlur = 9; g.shadowOffsetX = 4; g.shadowOffsetY = 6; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); g.restore(); g.strokeStyle = 'rgba(244,240,200,.6)'; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); g.ellipse(x, y, rx - 6, ry - 6, a, 0, TAU); g.stroke(); g.setLineDash([]); } specks(g, s, r, ['rgba(40,80,30,.35)', 'rgba(190,220,130,.35)'], 2600, 3, 7); g.strokeStyle = '#3fa0d8'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, s * 0.3); g.bezierCurveTo(s * 0.3, s * 0.1, s * 0.6, s * 0.7, s, s * 0.3); g.stroke(); g.strokeStyle = '#efe4c0'; g.lineWidth = 4; g.beginPath(); g.moveTo(s * 0.2, 0); g.bezierCurveTo(s * 0.5, s * 0.4, s * 0.1, s * 0.6, s * 0.2, s); g.stroke(); }),
  sea: () => pic('sea', (g, s, r) => { g.fillStyle = '#1f7fc4'; g.fillRect(0, 0, s, s); g.strokeStyle = '#8fd4f2'; g.lineWidth = 4; for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.arc(x, y, 10 + r() * 14, 3.6, 5.8); g.stroke(); } }),
  // 子ども部屋の道の絵のマット。フェルトを切って縫ったもの
  rug: () => pic('rug', (g, s, r) => {
    g.fillStyle = '#80a466'; g.fillRect(0, 0, s, s); specks(g, s, r, ['#6e9256', '#93b678', '#779c5e'], 9000, 3, 7);
    const loops = [[120, 130, 340, 300], [500, 120, 400, 320], [150, 560, 330, 340], [560, 540, 330, 380]];
    const stitch = (color, w, dash, f) => { g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash); f(); g.setLineDash([]); };
    const each = (f) => { for (const [x, y, w, h] of loops) { g.beginPath(); f(x, y, w, h); g.stroke(); } };
    stitch('rgba(40,30,10,.3)', 72, [], () => each((x, y, w, h) => g.roundRect(x + 5, y + 7, w, h, 90)));
    stitch('#77747c', 62, [], () => each((x, y, w, h) => g.roundRect(x, y, w, h, 90)));
    stitch('#f0e8d4', 3.5, [10, 8], () => each((x, y, w, h) => g.roundRect(x - 26, y - 26, w + 52, h + 52, 112)));
    stitch('#f0e8d4', 3.5, [10, 8], () => each((x, y, w, h) => g.roundRect(x + 26, y + 26, w - 52, h - 52, 66)));
    stitch('#f4e4a0', 6, [22, 18], () => each((x, y, w, h) => g.roundRect(x, y, w, h, 90)));
    const patch = (x, y, rx, ry, c) => { g.fillStyle = 'rgba(30,30,10,.28)'; g.beginPath(); g.ellipse(x + 4, y + 6, rx, ry, 0.3, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, TAU); g.fill(); g.strokeStyle = '#f4ecd8'; g.lineWidth = 3; g.setLineDash([8, 7]); g.beginPath(); g.ellipse(x, y, rx - 9, ry - 9, 0.3, 0, TAU); g.stroke(); g.setLineDash([]); };
    patch(300, 760, 100, 68, '#5c9cbc'); patch(330, 285, 90, 74, '#b4bc68'); patch(700, 280, 110, 70, '#c89460'); patch(730, 730, 80, 100, '#b4bc68'); patch(520, 505, 46, 40, '#c4685c');
    const rim = (c, w, k) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(k, k, s - k * 2, s - k * 2); };
    rim('#c89838', 40, 20); rim('#b4503c', 16, 46); g.setLineDash([16, 12]); rim('#f4ecd8', 4, 20); rim('#f4ecd8', 3, 46); g.setLineDash([]);
  }, 1024),
};
const textPic = (text) => made['t' + text] ||= canvasTex(512, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(6, 156, s - 12, 200, 100); g.fill(); g.lineWidth = 14; g.strokeStyle = '#ff5a3c'; g.stroke(); g.fillStyle = '#2a2440'; g.textAlign = 'center'; g.textBaseline = 'middle'; const face = (n) => `bold ${n}px "Hiragino Maru Gothic ProN", sans-serif`; g.font = face(96); g.font = face(Math.floor(96 * Math.min(1, 420 / g.measureText(text).width))); g.fillText(text, s / 2, 260); });

let state = null;

// 道の縁。場所ごとに、まな板、柵、石垣、線路、海の岸、雲に替える
const zoneOf = (x, y, z) => (y > 5 || (x < -18 && z < -14) ? (x < -18 && y > 5 ? 5 : 4) : z < 8.2 && x < 12 ? 4 : x < 10.2 && z < 30 ? 3 : z < 32.3 && x < 32 ? 2 : x < 36.2 ? 1 : 0);
let rimToy = null;
function rails(list, { lv }) {
  const out = new THREE.Group(), m0 = materials(), mts = [m0.wood, m0.toy, m0.stone, m0.wood, m0.stone, m0.cotton], per = [[], [], [], [], [], []], toy = [], u = rng(63);
  const onCourse = (x, z) => lv.cells.has(Math.floor(x) + ',' + Math.floor(z));
  for (const q of list) {
    const k = zoneOf(q.c[0], q.c[1], q.c[2]), len = q.e[0] * 2, H = q.e[1] * 2, side = onCourse(q.c[0] + q.w[0] * 0.5, q.c[2] + q.w[2] * 0.5) ? -1 : 1;
    const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(q.c[0] - q.v[0] * q.e[1], q.c[1] - q.v[1] * q.e[1], q.c[2] - q.v[2] * q.e[1]);
    const along = (step, f) => { const n = Math.max(1, Math.round(len / step)); for (let i = 0; i < n; i++) f(-len / 2 + (i + 0.5) * len / n, i, len / n); };
    let p = [];
    if (k === 0) p = [Q(len, H * 0.62, 0.24, '#d8ac6a', 0, H * 0.31, 0, 0.05), B(len, 0.02, 0.035, '#c2904e', 0, H * 0.63, 0.04), B(len, 0.02, 0.02, '#d9ac68', 0, H * 0.63, -0.06), C(0.14, 0.14, H * 0.66, '#eac684', -len / 2, H * 0.33, 0, 10)];
    else if (k === 1) { along(0.5, (x, i, d) => p.push(B(0.11, H, 0.11, '#ffffff', x - d / 2, H / 2, 0), part(new THREE.ConeGeometry(0.09, 0.11, 4), '#ffffff', [x - d / 2, H + 0.05, 0], [0, Math.PI / 4, 0]))); p.push(B(len, 0.075, 0.05, '#ffffff', 0, H * 0.78, 0), B(len, 0.075, 0.05, '#ffffff', 0, H * 0.38, 0)); }
    else if (k === 2) along(0.3, (x, i) => { p.push(S(0.16, ['#a9a4ad', '#c3bcbc', '#8f8a98'][i % 3], x, H * 0.22, 0, [1.05, 0.9, 0.85], 5, 4), S(0.12, ['#d0c8c2', '#9d98a4'][i % 2], x + 0.12, H * 0.6, 0, [1.15, 0.85, 0.9], 5, 4)); if (i % 3 === 0) p.push(S(0.1, '#6fb552', x, H * 0.1, side * 0.16, [1, 0.7, 1], 6, 4)); });
    else if (k === 3) { p.push(B(len, 0.2, 0.42, '#7d7480', 0, 0.1, 0), B(len, 0.06, 0.05, '#eef3ff', 0, 0.3, 0.12), B(len, 0.06, 0.05, '#eef3ff', 0, 0.3, -0.12)); along(0.24, (x) => p.push(B(0.09, 0.06, 0.46, '#6b4026', x, 0.23, 0))); }
    else if (k === 4) { p.push(B(len, H * 0.45, 0.2, '#f0d48e', 0, H * 0.22, 0)); along(0.34, (x, i) => p.push(S(0.14 + (i % 2) * 0.03, '#fae3a4', x, H * 0.42, side * 0.04, [1.3, 0.6, 1], 7, 4), S(0.09, '#ffffff', x + 0.14, H * 0.12, side * 0.2, [1.7, 0.45, 1], 6, 3), S(0.08, '#2f9fe0', x, 0.03, side * 0.34, [2, 0.3, 1], 6, 3))); }
    else {
      along(0.27, (x, i) => p.push(S(0.14 + u() * 0.07, i % 3 ? '#ffffff' : '#d8e4ff', x, H * 0.4, side * 0.03, [1.1, 0.95, 0.95], 7, 4)));
      along(0.5, (x, i, d) => toy.push(B(d * 0.9, H * 0.7, 0.2, ['#ff5a4c', '#3fa4ff', '#ffcc22', '#4cc46a'][(toy.length + i) % 4], x, H * 0.35, 0).applyMatrix4(M)));
    }
    for (const g of p) per[k].push(g.applyMatrix4(M));
  }
  const add = (parts, mt) => { const m = new THREE.Mesh(merge(parts), mt); m.castShadow = m.receiveShadow = true; out.add(m); return m; };
  const meshes = per.map((p, k) => p.length && add(p, mts[k]));
  meshes.forEach((m, k) => { if (m && k >= 2) m.castShadow = false; });
  rimToy = toy.length ? { cloud: meshes[5], toy: add(toy, m0.toy) } : null; if (rimToy) rimToy.toy.visible = false;
  return out;
}

function build(kit) {
  const { world, group, base, fixed, anim } = kit, lv = world.level, r = rng(4177);
  const cells = [...lv.cells.values()];
  const onCourse = (x, z) => lv.cells.has(Math.floor(x) + ',' + Math.floor(z));
  const near = (x, z, m) => { for (let dx = -m; dx <= m + 1e-9; dx += m) for (let dz = -m; dz <= m + 1e-9; dz += m) if (onCourse(x + dx, z + dz)) return true; return false; };
  // 道より手前に立つ物は、道を隠さない高さまで
  const room = (x, z) => { for (let k = 0.7; k < 6; k += 0.5) if (onCourse(x - k, z - k)) return Math.max(0.35, k * 0.75); return 9; };
  const zones = [0, 1, 2, 3, 4, 5].map((i) => { const g = new THREE.Group(), props = new THREE.Group(), flat = new THREE.Group(); g.add(flat, props); base.add(g); const marks = new THREE.Group(); props.add(marks); return { i, g, props, flat, marks }; });

  // ───── 周りの地面
  const land = (z, x0, z0, x1, z1, name, rep, y = LAND) => {
    const w = x1 - x0, d = z1 - z0, t = LANDPIC[name]().clone(); t.needsUpdate = true; t.repeat.set(w / rep, d / rep); t.offset.set(x0 / rep, -z1 / rep);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), phys({ map: t, roughness: name === 'sea' ? 0.15 : 0.85 })); m.rotation.x = -Math.PI / 2; m.position.set(x0 + w / 2, y, z0 + d / 2); m.receiveShadow = true; zones[z].flat.add(m);
  };
  land(0, 36, 30, 68, 64, 'kitchen', 8);
  land(1, 14, 32, 36, 62, 'field', 7); land(1, -2, 36, 14, 58, 'meadow', 6);
  land(2, 16, 4, 50, 32, 'village', 8); land(2, 36, 18, 52, 30, 'village', 8, LAND - 0.01); land(2, 8, 4, 10, 32, 'meadow', 6); land(2, 10, 4, 16, 32, 'sea', 4, -0.9);
  land(3, -24, 8, 8, 40, 'city', 8);
  land(4, -18, -16, 18, 8, 'hills', 14); land(4, -18, -34, 18, -24, 'hills', 14); land(4, 6, -24, 18, -16, 'hills', 14); land(4, -18, -24, -12, -22, 'hills', 14); land(4, -18, -16.1, -12, -15.9, 'hills', 14); land(4, -30, -16, -18, 14, 'sea', 6, LAND - 0.03); land(4, -30, -40, -18, -16, 'sea', 6, LAND - 0.02);

  // ───── 潰れる物
  const mats = materials(), items = [], kinds = {}, tints = {
    bean: ['#ffffff'], pea: ['#ffffff'], biscuit: ['#ffffff'], sugar: ['#ffffff'], cheese: ['#ffffff'], flower: ['#ffffff', '#ff7aa8', '#ffe25a', '#c79bff', '#ff8a5a'], cabbage: ['#ffffff'], pumpkin: ['#ffffff'], post: ['#ffffff'],
    house: ['#ffffff', '#ffe9a8', '#bfe4ff', '#ffc9c0', '#d4f2b8'], cottage: ['#ffffff', '#ffffff', '#fff6dc'], hut: ['#ffffff', '#ffe9a8', '#bfe4ff', '#ffc9c0', '#d4f2b8'], stall: ['#ffffff'], crate: ['#ffffff'], tree: ['#ffffff', '#e8ffb0', '#ffd27a'], tower: ['#ffffff', '#ffd9a0', '#c4f0e0', '#ffc4d4', '#d8ccff'], block: ['#ffffff', '#ffb89a', '#a8e0ff', '#ffe27a', '#b8f0b0'], car: ['#ff5a4c', '#3fa4ff', '#ffcc22', '#4cc46a', '#ffffff'], pine: ['#ffffff'], peak: ['#ffffff'], puff: ['#ffffff', '#ffffff', '#ffe4ee'], starF: ['#ff7a8a', '#ffd84a', '#6fd6c0', '#c89bff'], starG: ['#ffffff'], starW: ['#ffffff'],
  };
  const FALL = { tower: 1, tree: 1, pine: 1, post: 1 };
  const item = (zone, kind, x, y, z, s, o = {}) => items.push({ zone, kind, x, y, z, s, a: o.a ?? (kind[0] === 's' && kind[3] === 'r' ? Math.PI / 4 + (r() - 0.5) * 1.1 : r() * TAU), h: o.h ?? 1, c: tints[kind][Math.floor(r() * tints[kind].length)], t: 0, dx: 0, dz: 0, on: !!o.on });
  // 道の上に置く物を避ける所
  const keep = [[46.4, 46, 1.6], [-46.5, -26, 2.2], ...lv.checks.map((c) => [c.x + c.w / 2, c.z + c.d / 2, 0.7])];
  for (const m of world.movers) if (m.type === 'bump') keep.push([m.x, m.z, m.r + 0.5]); else if (m.type === 'slider') for (let k = 0; k <= 8; k++) keep.push([m.a[0] + (m.b[0] - m.a[0]) * k / 8, m.a[2] + (m.b[2] - m.a[2]) * k / 8, m.r + 0.3]);
  const sprinkle = (zone, mats, list, n, gap) => {
    const pool = cells.filter((c) => mats.includes(c.mat)), put = [];
    for (let tries = 0; put.length < n && tries < n * 40; tries++) {
      const c = pool[Math.floor(r() * pool.length)], x = c.x + r(), z = c.z + r();
      if (c.mat === 'table' || keep.some(([a, b, q]) => Math.hypot(x - a, z - b) < q) || put.some(([a, b]) => Math.hypot(x - a, z - b) < gap)) continue;
      put.push([x, z]); const [kind, s] = list[Math.floor(r() * list.length)]; item(zone, kind, x, c.h[0], z, s * (0.85 + r() * 0.3), { on: true });
    }
  };
  sprinkle(0, ['parlor'], [['bean', 1], ['bean', 0.9], ['biscuit', 0.8], ['biscuit', 1], ['sugar', 0.9], ['cheese', 1]], 22, 1.3);
  sprinkle(1, ['lawn'], [['flower', 0.8], ['flower', 0.7], ['flower', 0.75], ['cabbage', 0.7], ['post', 0.7], ['post', 0.6]], 110, 0.72);
  sprinkle(2, ['court'], [['house', 0.55], ['house', 0.5], ['stall', 0.55], ['crate', 0.5], ['stall', 0.45], ['house', 0.45]], 110, 0.68);
  for (let k = 0; k <= 12; k++) keep.push([-1.3 + k * 0.4, 18.4 - k * 0.4, 0.9]);
  sprinkle(3, ['fair'], [['tower', 0.55], ['block', 0.65], ['block', 0.55], ['house', 0.55], ['tower', 0.45], ['car', 0.55]], 46, 1.5);
  sprinkle(4, ['station'], [['pine', 0.3], ['pine', 0.24], ['pine', 0.36], ['house', 0.2]], 24, 1.2);
  sprinkle(5, ['cloud'], [['puff', 1.1], ['puff', 0.75], ['puff', 0.55], ['starF', 1.25], ['starF', 0.75], ['starG', 1.2], ['starG', 0.7], ['starW', 1.1]], 90, 0.95);
  // 道の外の町並み
  const scatter = (zone, x0, z0, x1, z1, list, n, gap, margin) => {
    let put = 0;
    for (let tries = 0; put < n && tries < n * 30; tries++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
      if (near(x, z, margin) || items.some((o) => o.zone === zone && Math.hypot(o.x - x, o.z - z) < gap)) continue;
      const [kind, s0, tall = 1] = list[Math.floor(r() * list.length)]; let s = s0 * (0.85 + r() * 0.3); s = Math.min(s, room(x, z) / tall);
      if (s < s0 * 0.35) continue;
      item(zone, kind, x, LAND, z, s); put++;
    }
  };
  scatter(0, 36, 34, 56, 56, [['biscuit', 1.5], ['bean', 1.3], ['sugar', 1.2], ['cheese', 1.6]], 60, 1.7, 0.8);
  scatter(1, 14, 32, 40, 56, [['flower', 1], ['cabbage', 0.9], ['pumpkin', 0.9], ['tree', 1.8, 1.3], ['post', 1.1], ['cottage', 2.2, 1.2]], 90, 1.3, 0.8);
  scatter(2, 6, 12, 40, 40, [['house', 1.1, 1.2], ['house', 0.9, 1.2], ['tree', 0.9, 1.3], ['stall', 0.9], ['tree', 0.7, 1.3]], 110, 1.1, 0.8);
  scatter(3, -20, 4, 12, 34, [['tower', 0.95, 2.3], ['tower', 0.75, 2.3], ['block', 1.1], ['block', 0.9], ['house', 0.8]], 80, 1.5, 0.8);
  scatter(4, -16, -34, 16, 12, [['pine', 0.6, 1.2], ['pine', 0.45, 1.2], ['pine', 0.5, 1.2], ['house', 0.28]], 70, 1.0, 0.6);
  // 町の見せ場。広場のまん中に並んだビルが、将棋倒しになる
  const row = [];
  for (let k = 0; k < 10; k++) { const x = 3.3 - k * 0.5, z = 13.8 + k * 0.5; item(3, 'tower', x, onCourse(x, z) ? 0 : LAND, z, 0.72 + (k % 2) * 0.1, { a: Math.PI / 4 }); row.push(items[items.length - 1]); row[k].max = k < 9 ? 1.12 : 1.5; }
  for (let i = items.length - 1; i >= 0; i--) { const o = items[i]; if (o.zone === 3 && !row.includes(o) && row.some((q) => Math.hypot(o.x - q.x, o.z - q.z) < 1.3)) items.splice(i, 1); }
  const shadeMat = blobMat(0.5);
  for (const o of items) if (o.kind === 'house' && (o.zone === 2 || o.zone === 4)) o.kind = 'hut';
  for (let i = items.length - 1; i >= 0; i--) { const o = items[i]; if (o.zone === 0 && (((o.x - 53.1) / 2.9) ** 2 + ((o.z - 46.3) / 2.0) ** 2 < 1 || Math.hypot(o.x - 51.0, o.z - 47.0) < 1.6)) items.splice(i, 1); }
  {
    const all = items.filter((o) => o.zone === 5 && o.kind.startsWith('star')), keepStar = all.filter((o, i) => i % 2 === 0), types = ['starF', 'starG', 'starW'], done = [], bigs = [];
    for (const o of all) if (!keepStar.includes(o)) items.splice(items.indexOf(o), 1);
    for (const o of keepStar) {
      const near = done.map((q) => [Math.hypot(q.x - o.x, q.z - o.z), q.kind]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((q) => q[1]);
      const free = types.filter((k) => !near.includes(k)).sort((a, b) => done.filter((q) => q.kind === a).length - done.filter((q) => q.kind === b).length);
      o.kind = free[0]; o.c = tints[o.kind][done.length % tints[o.kind].length]; o.a = Math.PI / 4 + (hash(done.length, 3, 5) - 0.5) * 1.0;
      const large = bigs.length < 5 && bigs.every((q) => Math.hypot(q.x - o.x, q.z - o.z) > 3.2); if (large) bigs.push(o);
      o.s = large ? 1.2 : 0.5 + hash(done.length, 7, 1) * 0.22; done.push(o);
    }
  }
  for (let z = 0; z < 6; z++) {
    const byKind = {};
    for (const o of items) if (o.zone === z) (byKind[o.kind] ||= []).push(o);
    for (const [kind, list] of Object.entries(byKind)) {
      const m = new THREE.InstancedMesh(kinds[kind] ||= lod(kind, KIND[kind]), mats[KMAT[kind]], list.length); m.frustumCulled = false; m.userData.shade = kind !== 'flower' && kind !== 'puff'; m.castShadow = false; m.receiveShadow = true;
      const sm = kind === 'puff' || kind === 'starG' ? null : new THREE.InstancedMesh(flatPlane(1.7, 1.7), shadeMat, list.length);
      if (sm) { sm.frustumCulled = false; sm.userData.fx = true; zones[z].props.add(sm); }
      list.forEach((o, i) => { o.m = m; o.sm = sm; o.i = i; m.setColorAt(i, tone(o.c)); set(o, 0); }); zones[z].props.add(m);
    }
  }

  // ───── 逃げる者たち
  const beasts = [], herd = (zone, kind, n, x0, z0, x1, z1, s, o = {}) => {
    const m = new THREE.InstancedMesh(lod(kind, BEAST[kind]), mats[BMAT[kind]], n); m.frustumCulled = false; m.userData.shade = kind !== 'ant'; zones[zone].props.add(m);
    for (let i = 0; i < n; i++) {
      let x, z, tries = 0; do { x = x0 + r() * (x1 - x0); z = z0 + r() * (z1 - z0); } while (tries++ < 30 && (o.course ? !onCourse(x, z) : o.off && near(x, z, 0.6)));
      const q = { zone, kind, m, i, s: s * (0.9 + r() * 0.2), hx: x, hz: z, x, z, a: r() * TAU, y: 0, leap: 0, lx: 0, lz: 0, p: r() * TAU, run: 0, speed: o.speed ?? 2.6, far: o.far ?? 2.8, box: [x0 - 3, z0 - 3, x1 + 3, z1 + 3] };
      if (kind === 'man') m.setColorAt(i, tone(['#ff5a4c', '#3fa4ff', '#ffcc22', '#4cc46a', '#c46bff', '#ff8ac0'][i % 6]));
      beasts.push(q);
    }
    return beasts.slice(-n);
  };
  herd(0, 'ant', 22, 37, 41, 47, 47.5, 1.25, { course: true, speed: 2.2, far: 2.2 });
  herd(1, 'hen', 14, 24, 37, 35, 47, 1.0, { course: true, speed: 2.8 });
  herd(1, 'sheep', 8, 17, 34, 34, 53, 1.0, { off: true });
  const stampede = [...herd(1, 'cow', 10, 28, 37, 35.5, 47, 0.92, { speed: 3.3, far: 3.2 }), ...herd(1, 'horse', 8, 27, 33, 34, 47, 0.85, { speed: 3.9, far: 3.4 })];
  herd(2, 'man', 22, 17, 22, 29, 31, 0.8, { course: true, speed: 2.4 });
  herd(2, 'man', 14, 16, 13, 32, 36, 0.8, { off: true });
  herd(2, 'hen', 6, 17, 22, 29, 31, 0.7, { course: true });
  herd(2, 'cow', 4, 30, 18, 38, 30, 0.6, { off: true });
  // 町は、玉から外へ伸びる列になって逃げる
  const lines = ['man', 'cow', 'horse'].map((kind) => { const m = new THREE.InstancedMesh(lod(kind, BEAST[kind]), mats[BMAT[kind]], 14); m.frustumCulled = false; m.castShadow = true; m.visible = false; zones[3].g.add(m); if (kind === 'man') for (let i = 0; i < 14; i++) m.setColorAt(i, new THREE.Color(['#ff5a4c', '#3fa4ff', '#ffcc22', '#4cc46a', '#c46bff', '#ff8ac0'][i % 6])); return m; });
  herd(4, 'sheep', 30, -7, 2.3, 3, 7.7, 0.24, { course: true, speed: 1.8, far: 1.8 });
  const men = beasts.filter((q) => q.kind === 'man');
  herd(5, 'ufo', 14, -46, -30, -26, -18, 0.95, { course: true, speed: 2.8, far: 3 });
  herd(4, 'boat', 14, -7.5, -23.5, 5.5, -14.5, 0.9, { course: true, speed: 1.8, far: 2.6 });
  const hats = [2].map((z) => { const list = men.filter((q) => q.zone === z && q.i % 2 === 0), m = new THREE.InstancedMesh(BEAST.hat(), mats.cloth, list.length); m.frustumCulled = false; zones[z].props.add(m); list.forEach((q, i) => { q.hat = { m, i, t: 0, x: 0, y: 0, z: 0 }; }); return m; });
  // アリの巣穴
  const holes = [[38.3, 42.2], [42.2, 44.6], [44.6, 41.2], [40.8, 46.8]];
  for (const [x, z] of holes) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: '#2a1408' })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006, z); zones[0].props.add(m); }

  // ───── 場所ごとの大きな目印
  const big = (z, parts, x, y, zz, ry = 0, mt = mats.toy) => { const m = new THREE.Mesh(merge(parts), mt); m.position.set(x, y, zz); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; zones[z].marks.add(m); return m; };
  const contact = (z, x, zz, w, d, y = LAND, k = 0.6) => { const m = new THREE.Mesh(flatPlane(w, d), blobMat(k)); m.position.set(x, y + 0.015, zz); m.userData.fx = true; zones[z].marks.add(m); return m; };
  // 台所。いすの脚、牛乳びん、コップ、スプーン、食器だな、眠っているねこ
  big(0, [...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [C(0.17, 0.13, 2.2, '#a8503a', a * 1.1, 1.1, b * 1.1, 14), T(0.155, 0.045, '#8a3c2c', a * 1.1, 0.5, b * 1.1, [Math.PI / 2, 0, 0], TAU, 14, 6)]), Q(2.7, 0.32, 2.7, '#c0704a', 0, 2.3, 0, 0.14), ...[-0.9, 0, 0.9].map((z) => Q(0.14, 2.0, 0.34, '#a8503a', -1.2, 3.5, z, 0.06)), Q(0.3, 0.55, 2.7, '#c0704a', -1.2, 4.6, 0, 0.13), ...[-1.25, 1.25].map((z) => C(0.14, 0.14, 2.5, '#a8503a', -1.2, 3.6, z, 12))], 37.4, LAND, 37.6, -0.3, mats.wood);
  const lathe = (pts, c, k = 48) => { const g = part(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), k), c); g.computeVertexNormals(); return g; };
  // 牛乳びん: 中の白い牛乳と、まわりのガラス
  big(0, [lathe([[0.01, 0.06], [0.86, 0.08], [0.9, 0.2], [0.9, 2.45], [0.82, 2.65], [0.5, 2.95], [0.45, 3.1], [0.01, 3.1]], '#f6f2e6'), lathe([[0.91, 0.85], [0.935, 0.9], [0.935, 1.85], [0.91, 1.9]], '#e8dcc0'), lathe([[0.918, 1.05], [0.95, 1.07], [0.95, 1.25], [0.918, 1.27]], '#b85040'), lathe([[0.01, 3.56], [0.5, 3.55], [0.56, 3.5], [0.54, 3.3], [0.45, 3.28]], '#3a6c9c')], 44.6, LAND, 38.6, 0, mats.glaze);
  { const shell = new THREE.Mesh(new THREE.LatheGeometry([[0.9, 0.02], [0.98, 0.16], [0.98, 2.5], [0.9, 2.72], [0.58, 3.02], [0.53, 3.36], [0.57, 3.4]].map(([a, b]) => new THREE.Vector2(a, b)), 36), new THREE.MeshPhysicalMaterial({ color: '#d8ece8', roughness: 0.04, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 2.4, depthWrite: false })); shell.position.set(44.6, LAND, 38.6); shell.userData.fx = true; zones[0].marks.add(shell); }
  // 陶器のマグ
  big(0, [lathe([[0.01, 0.02], [0.72, 0], [0.8, 0.05], [0.86, 0.2], [1.0, 1.45], [1.0, 1.55], [0.95, 1.6], [0.89, 1.55], [0.86, 1.4], [0.01, 1.4]], '#d8a43a'), lathe([[0.01, 1.43], [0.5, 1.44], [0.87, 1.42]], '#6a3c1c'), T(0.5, 0.13, '#d8a43a', 1.06, 0.82, 0, [0, 0, -Math.PI / 2 - 0.12], Math.PI * 1.15, 24, 12), lathe([[0.918, 0.62], [0.935, 0.63], [0.965, 0.95], [0.952, 0.97]], '#f4ecd8'), S(0.13, '#f4ecd8', 0.2, 0.8, 0.95, [1, 1, 0.35], 12, 8)], 47.6, LAND, 39.4, 0, mats.glaze);
  big(0, [bake(S(0.9, '#c8ccd4', 0, 0.2, 0, [1, 0.26, 1.4], 32, 16), (c, x, y, z) => { if (y > 0.3) c.multiplyScalar(1 - 0.3 * clamp(1 - Math.hypot(x / 0.9, z / 1.26))); }), T(0.87, 0.05, '#d8dce4', 0, 0.29, 0, [Math.PI / 2, 0, 0], TAU, 40, 8, [1, 1.4, 1]), P(0.14, 3.2, '#c8ccd4', 0, 0.2, 2.9, [Math.PI / 2, 0, 0], [1.3, 1, 0.7], 12), S(0.32, '#c8ccd4', 0, 0.2, 4.6, [0.9, 0.4, 1.4], 16, 10)], 38.6, LAND, 47.2, 1.2, mats.steel);
  {
    const gx = 51.0, gz = 47.0, V = (pts) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 40);
    const add = (geo, m, ry = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(gx, LAND, gz); q.userData.fx = true; zones[0].marks.add(q); return q; };
    // ジュース。左(日の側)は明るい黄みの橙、右は濃い赤橙。底ほど濃い。上は水平な液面
    const top = 2.0, floor = 0.42, outer = (y) => 0.76 + 0.19 * (y - 0.12) / 2.33, inner = (y) => outer(y) - 0.055;
    const tint = (geo) => {
      const p = geo.attributes.position, col = new Float32Array(p.count * 3), lo = new THREE.Color('#e24e00'), hi = new THREE.Color('#ffa80c'), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), side = clamp(0.5 + 0.62 * (p.getZ(i) - p.getX(i)) / (r * Math.SQRT2)), h = clamp((p.getY(i) - floor) / (top - floor)); c.copy(lo).lerp(hi, side * side * (3 - 2 * side)).multiplyScalar(0.62 + 0.38 * h); c.toArray(col, i * 3); }
      return geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    };
    add(tint(new THREE.CylinderGeometry(inner(top), inner(floor), top - floor, 48, 10, true).translate(0, (top + floor) / 2, 0)), new THREE.MeshBasicMaterial({ vertexColors: true }));
    add(new THREE.CircleGeometry(inner(top), 48).rotateX(-Math.PI / 2).translate(0, top, 0), new THREE.MeshBasicMaterial({ color: '#ffbe2c' }));
    add(new THREE.TorusGeometry(inner(top) - 0.018, 0.018, 6, 48).rotateX(Math.PI / 2).translate(0, top + 0.004, 0), new THREE.MeshBasicMaterial({ color: '#ffee9c' }));
    // ガラス。薄い胴と、厚い底と、厚みのある口
    const glassy = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    add(V([[0.01, 0.02], [0.7, 0.01], [0.76, 0.12], [0.95, 2.45]]), new THREE.MeshPhysicalMaterial({ color: '#d8f2ff', roughness: 0.02, transparent: true, opacity: 0.08, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide })).renderOrder = 1;
    add(new THREE.CylinderGeometry(inner(floor), 0.71, floor - 0.04, 48, 1, true).translate(0, (floor + 0.04) / 2, 0), glassy('#ff9400', 0.66)).renderOrder = 2;
    add(new THREE.CylinderGeometry(outer(floor), 0.75, floor - 0.02, 48, 1, true).translate(0, (floor + 0.02) / 2, 0), glassy('#ffe4c0', 0.1)).renderOrder = 3;
    add(new THREE.TorusGeometry(0.74, 0.022, 6, 48).rotateX(Math.PI / 2).translate(0, 0.05, 0), glassy('#ffc880', 0.42)).renderOrder = 4;
    add(new THREE.RingGeometry(0.868, 0.962, 48).rotateX(-Math.PI / 2).translate(0, 2.455, 0), glassy('#e4f4ff', 0.36)).renderOrder = 4;
    for (const [q, o] of [[0.962, 0.5], [0.868, 0.34]]) add(new THREE.TorusGeometry(q, 0.011, 6, 48).rotateX(Math.PI / 2).translate(0, 2.455, 0), glassy('#f0faff', o)).renderOrder = 4;
    // 照り。日の側に細い筋が一本、反対側に淡い筋が一本
    const fade = canvasTex(64, (g) => { const G = g.createLinearGradient(0, 0, 0, 64); G.addColorStop(0, '#000'); G.addColorStop(0.2, '#fff'); G.addColorStop(0.7, '#bbb'); G.addColorStop(1, '#000'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); });
    for (const [at, span, o] of [[-0.12, 0.09, 0.85], [1.62, 0.16, 0.5]]) add(new THREE.CylinderGeometry(outer(2.3) + 0.006, outer(0.5) + 0.006, 1.8, 4, 1, true, at, span).translate(0, 1.4, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', alphaMap: fade, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })).renderOrder = 5;
    // ガラスとジュースを通った光。日の反対側へ伸びる明るい模様
    const caustic = canvasTex(512, (g) => {
      const u = rng(41); g.clearRect(0, 0, 512, 512); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      // ふちのない、ぼんやりした形。中ほどにジュースの赤み
      const glow = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const G = g.createRadialGradient(0, 0, 0, 0, 0, 1); G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(0.5, `rgba(${c},${a * 0.55})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(-1, -1, 2, 2); g.restore(); };
      glow(236, 256, 215, 125, '255,150,50', 0.55); glow(268, 256, 150, 78, '255,82,30', 0.4);
      // 中の筋は、細く淡く何本も
      g.filter = 'blur(2.5px)';
      for (let i = 0; i < 26; i++) {
        const q = (i + 0.5) / 26 * 2 - 1 + (u() - 0.5) * 0.08, x0 = 90 + u() * 70, x1 = 300 + u() * 140, y0 = 256 + q * 70, y1 = 256 + q * 38 + (u() - 0.5) * 30;
        const G = g.createLinearGradient(x0, 0, x1, 0), c = i % 3 ? '255,214,130' : '255,120,60'; G.addColorStop(0, `rgba(${c},0)`); G.addColorStop(0.45, `rgba(${c},${0.2 + u() * 0.2})`); G.addColorStop(1, `rgba(${c},0)`);
        g.strokeStyle = G; g.lineWidth = 2.5 + u() * 3.5; g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + 70, y0 + q * 46 + (u() - 0.5) * 20, x1 - 80, y1 + q * 30, x1, y1); g.stroke();
      }
    });
    const lit = new THREE.Mesh(flatPlane(5.6, 5.6), new THREE.MeshBasicMaterial({ map: caustic, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    lit.position.set(gx + 1.95, LAND + 0.03, gz - 0.68); lit.rotation.y = 0.33; lit.userData.fx = true; zones[0].marks.add(lit);
    anim.push((t) => { lit.material.opacity = 0.85 + Math.sin(t * 1.2) * 0.05; lit.rotation.y = 0.33 + Math.sin(t * 0.9) * 0.02; });
    contact(0, gx, gz, 2.2, 2.2, LAND, 0.35);
    // 格子のナプキン(ふんわりした布)
    const check = canvasTex(256, (g) => { g.fillStyle = '#f6eee0'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(214,60,52,.55)'; for (let i = 0; i < 256; i += 64) { g.fillRect(i, 0, 32, 256); g.fillRect(0, i, 256, 32); } const u = rng(5); for (let i = 0; i < 2600; i++) { g.fillStyle = u() < 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(90,30,20,.14)'; g.fillRect(u() * 256, u() * 256, 4, 1.5); } g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([9, 7]); g.strokeRect(14, 14, 228, 228); });
    const cg = new THREE.PlaneGeometry(3.4, 3.4, 16, 16).rotateX(-Math.PI / 2), cp = cg.attributes.position;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i); cp.setY(i, 0.05 + 0.07 * Math.sin(x * 2.6 + z * 1.3) * Math.sin(z * 2.1) + 0.05 * Math.max(0, (Math.abs(x) + Math.abs(z)) - 2.4)); }
    cg.computeVertexNormals();
    const nap = new THREE.Mesh(cg, kiji.on(phys({ map: check, roughness: 0.95, side: THREE.DoubleSide }), 'cloth', { scale: 0.8 })); nap.position.set(48.3, LAND + 0.02, 39.7); nap.rotation.y = 0.55; nap.receiveShadow = true; nap.userData.fx = true; zones[0].marks.add(nap);
  }
  // 町の道: わだちと、継ぎはぎの補修あと。日の低く当たる西側は、ほんのり暖かい
  {
    const town = (draw) => canvasTex(1024, (g) => { g.clearRect(0, 0, 1024, 1024); g.setTransform(64, 0, 0, 1024 / 12, 6 * 64, -14 * 1024 / 12); draw(g); });
    const lay = (mat, y) => { const m = new THREE.Mesh(flatPlane(16, 12), mat); m.position.set(2, y, 20); m.userData.fx = true; zones[3].flat.add(m); return m; };
    const wear = town((g) => {
      const u = rng(31);
      // 継ぎはぎ。少し濃い色と薄い色を、黒い目地で囲む
      for (const [x, z, w, d, c] of [[3.0, 21.4, 2.2, 1.3, '28,34,56,.3'], [6.0, 18.4, 1.5, 2.1, '210,214,232,.16'], [-3.6, 18.6, 1.7, 1.2, '28,34,56,.26'], [0.8, 15.4, 2.4, 1.1, '210,214,232,.13'], [6.6, 23.2, 1.9, 1.3, '28,34,56,.24']]) {
        g.fillStyle = `rgba(${c})`; g.beginPath(); g.moveTo(x - w / 2, z - d / 2 + u() * 0.14); g.lineTo(x + w / 2 - u() * 0.2, z - d / 2); g.lineTo(x + w / 2, z + d / 2 - u() * 0.16); g.lineTo(x - w / 2 + u() * 0.2, z + d / 2); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(20,22,40,.42)'; g.lineWidth = 0.05; g.stroke();
        for (let i = 0; i < 90; i++) { g.fillStyle = u() < 0.5 ? 'rgba(20,24,44,.3)' : 'rgba(220,224,240,.2)'; g.fillRect(x - w / 2 + u() * w, z - d / 2 + u() * d, 0.04, 0.03); }
      }
      // わだち。玉と車の通る所に、二本ずつ
      g.filter = 'blur(5px)'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const pts of [[[9.8, 21], [6.6, 21], [6, 17.5], [2.4, 17.5], [-2, 20], [-2.4, 16], [-2, 13.8]], [[0.4, 14.4], [0.4, 25.6]]]) {
        for (const [q, w, c] of [[0, 0.5, 'rgba(220,224,240,.18)'], [-0.42, 0.26, 'rgba(22,26,48,.46)'], [0.42, 0.26, 'rgba(22,26,48,.46)']]) {
          g.strokeStyle = c; g.lineWidth = w; g.beginPath();
          pts.forEach(([x, z], i) => { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az), px = x - (bz - az) / l * q, pz = z + (bx - ax) / l * q; if (i) g.lineTo(px, pz); else g.moveTo(px, pz); });
          g.stroke();
        }
      }
    });
    lay(new THREE.MeshStandardMaterial({ map: wear, transparent: true, roughness: 0.3, envMapIntensity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0.012).receiveShadow = true;
    const warm = town((g) => {
      const G = g.createLinearGradient(-6, 0, 8, 0); G.addColorStop(0, 'rgba(255,170,50,.14)'); G.addColorStop(0.55, 'rgba(255,176,60,.05)'); G.addColorStop(1, 'rgba(255,176,60,0)'); g.fillStyle = G; g.fillRect(-6, 14, 16, 12);
      // 端をなだらかに消す
      g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(30px)'; g.strokeStyle = '#000'; g.lineWidth = 1.2; g.strokeRect(-6, 14, 16, 12);
    });
    lay(new THREE.MeshBasicMaterial({ map: warm, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 0.018);
  }
  for (const [x, z, w, d] of [[37.4, 37.6, 3.8, 3.8], [44.6, 38.6, 3, 3], [47.7, 39.4, 3, 3], [39.5, 47.5, 4.5, 3], [42.8, 37.4, 5, 3.6]]) contact(0, x, z, w, d);
  for (let i = 0; i < 7; i++) big(0, [Q(0.3, 4.2, 3.9, i % 2 ? '#6c96a0' : '#78a2aa', 0, 2.1, 0, 0.05), ...[-0.95, 0.95].flatMap((z) => [Q(0.1, 2.3, 1.75, '#90b4b8', 0.18, 2.75, z, 0.05), Q(0.1, 1.2, 1.75, '#90b4b8', 0.18, 0.85, z, 0.05), Q(0.08, 1.9, 1.35, '#6c96a0', 0.22, 2.75, z, 0.04), S(0.12, '#d8b050', 0.34, 2.2, z * 0.2, [1, 1, 1], 12, 8)]), Q(0.55, 0.24, 4.05, '#e4d4b0', 0.06, 4.3, 0, 0.09)], 33.6, LAND, 33 + i * 4).visible = i < 2;
  const cat = big(0, [S(1.2, '#d89444', 0, 0.75, 0, [1.3, 0.7, 1], 30, 20), fur(1500, '#d89444', [0, 0.75, 0], 1.2, [1.3, 0.7, 1], 0.11, 11), ...[-0.7, -0.15, 0.4].map((x) => fur(160, '#a85a1c', [x, 0.8, 0], 1.14, [0.14, 0.73, 1.03], 0.14, 12 + x * 9 | 0)),
    S(0.68, '#d89444', 1.35, 0.9, 0.5, [1, 0.9, 1], 26, 18), fur(600, '#d89444', [1.35, 0.9, 0.5], 0.68, [1, 0.9, 1], 0.08, 21, (p) => p.x > 1.72 && p.z > 0.72 && p.y < 1.12),
    ...[[1.14, 0.22], [1.74, 0.78]].flatMap(([x, z], i) => [part(new THREE.ConeGeometry(0.25, 0.46, 14), '#d89444', [x, 1.55, z], [0, Math.PI / 4, i ? -0.2 : 0.2], [1, 1, 0.7]), part(new THREE.ConeGeometry(0.14, 0.3, 12), '#e8a8a0', [x + 0.09, 1.52, z + 0.09], [0, Math.PI / 4, i ? -0.2 : 0.2], [1, 1, 0.6])]),
    // 閉じた目、鼻、口、ひげ
    ...[[1.98, 0.5], [1.55, 1.0]].map(([x, z]) => T(0.11, 0.022, '#4a2a12', x, 1.08, z, [0, Math.PI / 4, Math.PI], Math.PI, 14, 6)), S(0.075, '#c86a70', 1.86, 0.92, 0.99, [1.2, 0.8, 1], 10, 8), S(0.17, '#f4e8d4', 1.77, 0.78, 0.92, [1, 0.75, 1], 14, 10), ...[-1, 1].flatMap((i) => [0, 1].map((j) => C(0.006, 0.006, 0.7, '#fff8e8', 1.85 + i * 0.27, 0.82 + j * 0.08, 0.98 - i * 0.27, 4, [0, Math.PI / 4, Math.PI / 2 + i * (j - 0.5) * 0.25]))),
    S(0.3, '#f4e8d4', 1.5, 0.28, 1.2, [1.4, 0.6, 1], 16, 10), T(1.25, 0.24, '#c88434', 0.1, 0.3, 0.2, [Math.PI / 2, 0, 0.6], 3.2, 32, 12)], 42.6, LAND, 37.2, 0.3, mats.plush);
  anim.push((t) => { cat.scale.y = 1 + Math.sin(t * 2.2) * 0.04; });
  // 農場。赤い納屋、サイロ、風車。塗った木のおもちゃ
  const boards = (w, h, x, y, z, c, n, ry = 0) => Array.from({ length: n }, (_, i) => Q(w / n - 0.025, h, 0.08, c, x + (ry ? 0 : (i + 0.5) * w / n - w / 2), y, z + (ry ? (i + 0.5) * w / n - w / 2 : 0), 0.025, [0, ry, 0], 1));
  big(1, [B(3.9, 2.4, 2.9, '#e0442e', 0, 1.2, 0), ...[-1, 1].flatMap((i) => boards(4, 2.4, 0, 1.2, i * 1.46, '#ee5a40', 12)), ...[-1, 1].flatMap((i) => boards(3, 2.4, i * 1.96, 1.2, 0, '#ee5a40', 9, Math.PI / 2)),
    part(new THREE.CylinderGeometry(1.78, 1.78, 3.9, 3), '#e85038', [0, 2.93, 0], [0, 0, Math.PI / 2], [0.68, 1, 1]),
    ...[-1, 1].flatMap((i) => [0, 1, 2, 3, 4].map((j) => Q(4.4, 0.09, 0.46, j % 2 ? '#c8382c' : '#da4434', 0, 4.16 - j * 0.3, i * (0.2 + j * 0.37), 0.035, [i * 0.69, 0, 0], 1))), Q(4.45, 0.16, 0.2, '#e8dcc0', 0, 4.32, 0, 0.07),
    Q(1.4, 1.7, 0.1, '#e8dcc0', 0, 0.85, 1.52, 0.04), Q(1.16, 1.46, 0.12, '#e0442e', 0, 0.76, 1.53, 0.04), Q(0.11, 1.8, 0.14, '#e8dcc0', 0, 0.76, 1.55, 0.04, [0, 0, 0.66]), Q(0.11, 1.8, 0.14, '#e8dcc0', 0, 0.76, 1.55, 0.04, [0, 0, -0.66]), Q(0.6, 0.6, 0.12, '#e8dcc0', 0, 2.75, 1.52, 0.04), B(0.44, 0.44, 0.14, '#4a2c1c', 0, 2.75, 1.52)], 25, LAND, 33.2, 0, mats.paint);
  big(1, [...Array.from({ length: 24 }, (_, i) => Q(0.29, 4.4, 0.08, i % 2 ? '#e0d8c4' : '#d6ccb4', Math.cos(i / 24 * TAU) * 1.1, 2.2, Math.sin(i / 24 * TAU) * 1.1, 0.025, [0, Math.PI / 2 - i / 24 * TAU, 0], 1)), C(1.06, 1.06, 4.4, '#c8bea4', 0, 2.2, 0, 24), S(1.18, '#4a789c', 0, 4.4, 0, [1, 0.8, 1], 28, 14), T(1.16, 0.07, '#8a8c94', 0, 4.4, 0, [Math.PI / 2, 0, 0], TAU, 36, 8), ...[1.6, 3.2].map((y) => T(1.15, 0.07, '#a83c2c', 0, y, 0, [Math.PI / 2, 0, 0], TAU, 36, 8)), S(0.12, '#d8b050', 0, 5.4, 0)], 20.8, LAND, 34.6);
  big(1, [C(0.38, 0.75, 3.6, '#ece0c4', 0, 1.8, 0, 14), part(new THREE.ConeGeometry(0.6, 0.75, 14), '#b04430', [0, 3.95, 0]), ...[0.4, 1.4, 2.4].map((y) => T(0.73 - y * 0.105, 0.035, '#a8845c', 0, y, 0, [Math.PI / 2, 0, 0], TAU, 18, 6)), Q(0.3, 0.55, 0.1, '#7a4a2a', 0.5, 0.28, 0.52, 0.04, [0, 0.78, 0])], 18.6, LAND, 41);
  const sails = big(1, [0, 1, 2, 3].flatMap((i) => { const a = i * Math.PI / 2, at = (d, side = 0) => [-Math.sin(a) * d + Math.cos(a) * side, Math.cos(a) * d + Math.sin(a) * side]; return [Q(0.07, 2.1, 0.08, '#8a5a34', ...at(1.05), 0, 0.02, [0, 0, a], 1), ...[0.45, 0.8, 1.15, 1.5, 1.85].map((d) => Q(0.5, 0.05, 0.05, '#c89a64', ...at(d, 0.2), 0, 0.015, [0, 0, a], 1)), B(0.38, 1.5, 0.02, '#f0e6cc', ...at(1.2, 0.22), -0.03, [0, 0, a])]; }).concat([S(0.16, '#b04430', 0, 0, 0.06, [1, 1, 1], 12, 8)]), 18.6, 3.4, 41); sails.rotation.order = 'YXZ'; sails.rotation.y = Math.PI / 4; sails.translateZ(0.62); anim.push((t) => { sails.rotation.z = t * 1.4; });
  contact(1, 25, 33.2, 6.4, 5); contact(1, 20.8, 34.6, 3.6, 3.6); contact(1, 18.6, 41, 2.4, 2.4);
  // 村。教会の塔、橋の手すり
  big(2, [B(1.8, 4.2, 1.8, '#fff0d2', 0, 2.1, 0), part(new THREE.ConeGeometry(1.45, 2.3, 4), '#2f7a9a', [0, 5.35, 0], [0, Math.PI / 4, 0]), C(0.5, 0.5, 0.1, '#ffffff', 0.92, 3.4, 0, 16, [0, 0, Math.PI / 2]), B(0.06, 0.4, 0.06, '#222222', 0.99, 3.55, 0), B(0.06, 0.06, 0.3, '#222222', 0.99, 3.4, 0.12), B(0.06, 0.8, 0.5, '#7a4a2a', 0.92, 0.4, 0), B(2.6, 1.7, 1.8, '#ffe2b0', -2.1, 0.85, 0), part(new THREE.CylinderGeometry(1.1, 1.1, 2.7, 3), '#d9482f', [-2.1, 2.2, 0], [0, 0, Math.PI / 2], [0.7, 1, 1])], 19, LAND, 16.5);
  contact(2, 19, 16.5, 3.6, 3.6); contact(2, 17, 17, 4, 3.4);
  for (let i = 0; i < 7; i++) for (const z of [20.9, 24.1]) big(2, [C(0.07, 0.07, 0.5, '#8a5a34', 0, 0.25, 0, 6), S(0.11, '#ffd23d', 0, 0.55, 0)], 10 + i, 0, z);
  // 町。線路と駅
  for (let i = 0; i < 40; i++) big(3, [B(1.1, 0.04, 0.12, '#8a5a34', 0, 0.02, 0)], 4.2, 0.002, 14.2 + i * 0.3);
  for (const x of [3.82, 4.58]) big(3, [B(0.07, 0.05, 12, '#c9d0de', 0, 0.035, 0)], x, 0, 20, 0, mats.steel);
  big(3, [B(1.4, 0.8, 4, '#ff8a5a', 0, 0.4, 0), B(1.8, 0.14, 4.4, '#2a8a7a', 0, 0.95, 0)], 4.2, LAND, 10.5);
  // 山。尾根の続く地形で、玉が近づくとぺたんと平らになり、跡に湖ができる
  // 張り子の山。紙の段を一枚ずつ重ね、いちばん上に厚い白の絵の具
  const paper = canvasTex(512, (g, s) => {
    const u = rng(31); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 110; i++) {
      const x = u() * s, y = u() * s, w = 40 + u() * 70, h = 22 + u() * 40, a = (u() - 0.5) * 1.2, c = 205 + Math.floor(u() * 50);
      const pts = Array.from({ length: 9 }, (_, k) => { const t = k / 9 * TAU, d = 0.75 + u() * 0.5; return [Math.cos(t) * w / 2 * d, Math.sin(t) * h / 2 * d]; });
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); pts.forEach(([p, q], k) => (k ? g.lineTo(p, q) : g.moveTo(p, q))); g.closePath(); g.fillStyle = `rgb(${c},${c},${c})`; g.fill();
        g.lineWidth = 2; g.strokeStyle = 'rgba(70,50,30,.3)'; g.stroke(); g.restore();
      }
    }
    // 筆あと
    for (let i = 0; i < 420; i++) { const x = u() * s, y = u() * s, l = 24 + u() * 46; g.strokeStyle = u() < 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(80,70,60,.16)'; g.lineWidth = 2 + u() * 4; for (const o of [-s, 0, s]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + l * 0.2, y + l * 0.5, x + o + l * 0.15, y + l); g.stroke(); } }
  });
  const ridgeMat = kiji.on(new THREE.MeshStandardMaterial({ map: paper, bumpMap: paper, bumpScale: 3, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), 'plaster', { scale: 1.4, tone: 0.12, bump: 0.6, dirt: '#6a4a2a' });
  const ridge = (len, wid, h, seed) => {
    const u = rng(seed), N = 24, M = 12, grid = [], phase = u() * 9;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const a = i / N, c = j / M * 2 - 1, end = Math.sin(Math.PI * a) ** 0.55, peak = 0.68 + 0.32 * Math.abs(Math.sin(a * 7.5 + phase)), spur = 1 + 0.45 * Math.sin(a * 17 + phase) * Math.abs(c);
      const y = h * end * peak * Math.max(0, 1 - Math.abs(c) ** 0.8) * (0.96 + u() * 0.08), x = (a - 0.5) * len, z = c * wid * end * spur + Math.sin(a * 6 + phase) * wid * 0.35;
      // 段の縁は、はさみで切ったようにゆるく波打たせる
      grid.push({ p: [x, y, z], k: y / h + Math.sin(a * 31 + c * 7 + phase) * 0.04 + Math.sin(a * 13 - c * 17) * 0.03 });
    }
    const idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, c = a + M + 1; idx.push(a, a + 1, c, c, a + 1, c + 1); }
    const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute(grid.flatMap((q) => q.p), 3)); base.setIndex(idx); base.computeVertexNormals();
    const nor = base.attributes.normal.array; grid.forEach((q, i) => { q.n = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]; });
    const pos = [], nn = [], colr = [], uv = [];
    const vert = (p, n, col) => { pos.push(...p); nn.push(...n); colr.push(col.r, col.g, col.b); uv.push((p[0] + p[2] * 0.4) * 0.55, (p[1] * 1.2 + p[2] * 0.7) * 0.55); };
    const up = (q, d) => [q.p[0], q.p[1] + d, q.p[2]];
    for (const [at, lift, hex] of [[-1, 0, '#4f9a46'], [0.18, 0.035, '#b9925c'], [0.4, 0.07, '#8d6a50'], [0.62, 0.15, '#ffffff']]) {
      const col = lin(hex).multiplyScalar(at > 0.6 ? 1.3 : 1), edge = col.clone().multiplyScalar(at > 0.6 ? 0.55 : 0.5), thick = at > 0.6 ? 0.09 : 0.045;
      for (let t = 0; t < idx.length; t += 3) {
        const tri = [grid[idx[t]], grid[idx[t + 1]], grid[idx[t + 2]]], poly = [], cut = [];
        for (let e = 0; e < 3; e++) {
          const a = tri[e], b = tri[(e + 1) % 3];
          if (a.k >= at) poly.push(a);
          if ((a.k >= at) !== (b.k >= at)) { const w = (at - a.k) / (b.k - a.k), mix = (x, y) => x.map((v, i) => v + (y[i] - v) * w), q = { p: mix(a.p, b.p), n: mix(a.n, b.n) }; poly.push(q); cut.push([q, a.k >= at]); }
        }
        for (let i = 1; i + 1 < poly.length; i++) for (const q of [poly[0], poly[i], poly[i + 1]]) vert(up(q, lift), q.n, col);
        if (cut.length === 2) {
          const [a, b] = cut[0][1] ? [cut[0][0], cut[1][0]] : [cut[1][0], cut[0][0]], out = [a.n[0], 0.2, a.n[2]];
          for (const v of [up(a, lift), up(a, lift - thick), up(b, lift), up(b, lift), up(a, lift - thick), up(b, lift - thick)]) vert(v, out, edge);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, arr, n] of [['position', pos, 3], ['normal', nn, 3], ['color', colr, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, n));
    base.dispose(); return g;
  };
  // 足あとの湖。白い岸と青い水
  const sand = new THREE.MeshStandardMaterial({ color: lin('#fff0c4'), roughness: 0.9 }), water = new THREE.MeshStandardMaterial({ color: lin('#1593e0'), roughness: 0.12, emissive: lin('#0a5fa8'), emissiveIntensity: 0.5 });
  const pond = (rx, rz, seed) => {
    const u = rng(seed), wob = Array.from({ length: 9 }, () => 0.8 + u() * 0.4), g = new THREE.Group();
    const disc = (k, m, y) => { const sh = new THREE.Shape(wob.map((v, i) => new THREE.Vector2(Math.cos(i / 9 * TAU) * rx * v * k, Math.sin(i / 9 * TAU) * rz * v * k))); const q = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); q.rotation.x = -Math.PI / 2; q.position.y = y; q.receiveShadow = true; g.add(q); };
    disc(1.18, sand, 0); disc(0.94, water, 0.006); g.visible = false; zones[4].marks.add(g); return g;
  };
  const ridges = [], addRidge = (x, z, y, len, wid, h, a, reach) => {
    const n = ridges.length, m = new THREE.Mesh(ridge(len, wid, h, 300 + n), ridgeMat); m.position.set(x, y, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; zones[4].marks.add(m);
    const lake = pond(len * 0.3, wid * 0.65, 700 + n); lake.position.set(x, y + 0.02, z); lake.rotation.y = a; ridges.push({ m, lake, x, z, y, reach, t: 0 });
  };
  // 道の上の尾根。玉の行く手に連なり、次々に踏みつぶされる
  [[-2.1, 5.9], [-3.9, 4.6], [-0.1, 4.1], [-2.0, 2.9], [-5.6, 6.4], [1.6, 6.3], [-5.4, 3.0], [1.4, 2.7]].forEach(([x, z], i) => addRidge(x, z, 0, 2.3 + (i % 3) * 0.3, 0.6, 1.5 + (i % 2) * 0.45, -0.75 + (i % 3 - 1) * 0.3, 1.8));
  { const u = rng(58);
    for (let tries = 0, put = 0; put < 26 && tries < 3000; tries++) {
      const x = -17 + u() * 31, z = -31 + u() * 42, len = 3 + u() * 3;
      if (near(x, z, 1.3) || near(x + len * 0.35, z - len * 0.25, 0.8) || near(x - len * 0.35, z + len * 0.25, 0.8) || (z > 8 && x > -11) || Math.hypot(x + 2, z + 9.5) < 4 || ridges.some((o) => Math.hypot(o.x - x, o.z - z) < 2.5)) continue;
      addRidge(x, z, LAND, len, 0.7 + u() * 0.4, Math.min(1.2 + u() * 1.8, room(x, z)), (u() - 0.5) * 0.8 - 0.7, 5.2); put++;
    }
  }
  addRidge(-2, -9.5, LAND, 6.5, 2.2, 3.8, -0.6, 0); const hop = ridges[ridges.length - 1];
  // 通ったあとにも小さな湖が点々と残る
  const prints = Array.from({ length: 22 }, (_, i) => pond(0.55, 0.45, 900 + i));
  // 湖の波の輪
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 6, 48), phys({ color: '#ffffff', roughness: 0.3, transparent: true, opacity: 0.9 })); m.rotation.x = Math.PI / 2; m.visible = false; m.userData.fx = true; zones[4].marks.add(m); return m; });
  // クジラ。潮で玉を打ち上げる
  const whale = big(4, [S(1.6, '#3f72c8', 0, 0, 0, [1.5, 0.75, 1], 18, 12), S(1.45, '#dbe9ff', 0.2, -0.35, 0, [1.5, 0.6, 0.98], 16, 10), S(0.17, '#ffffff', 1.7, 0.3, 1.05), S(0.09, '#111122', 1.77, 0.33, 1.18), S(0.17, '#ffffff', 1.7, 0.3, -1.05), B(0.9, 0.14, 0.07, '#20345a', 1.9, -0.15, 0.95, [0, 0.45, -0.15]), B(1.2, 0.3, 0.3, '#3f72c8', -2.6, 0.35, 0, [0, 0, -0.5]), S(0.7, '#3f72c8', -3.2, 0.9, 0.45, [0.8, 0.2, 0.7]), S(0.7, '#3f72c8', -3.2, 0.9, -0.45, [0.8, 0.2, 0.7])], -20.4, 0, -18.6, -0.5, mats.glaze);
  anim.push((t) => { whale.position.y = -0.1 + Math.sin(t * 1.7) * 0.12; });
  const spout = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), phys({ color: '#dff6ff', roughness: 0.2, emissive: lin('#5fb8ff'), emissiveIntensity: 0.25 }), 70); spout.frustumCulled = false; zones[4].marks.add(spout);
  // 雲の下の丸い地球
  const earth = new THREE.Mesh(new THREE.SphereGeometry(34, 96, 64)); earth.position.set(-44, -32, -34); earth.rotation.set(0.5, 0, 0.4); zones[5].flat.add(earth);
  // 夜の側は画面の左下。テクスチャの位置と球の上の向きを行き来して塗る。座標は 1024 を一周とする
  const nightDir = new THREE.Vector3(-0.7, -0.3, 0.65).normalize(), np = new THREE.Vector3(), unspin = earth.quaternion.clone().invert();
  const dirAt = (px, py) => { const th = py / 1024 * Math.PI, ph = px / 1024 * TAU; return np.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)).applyQuaternion(earth.quaternion); };
  const pxAt = (v) => { const q = v.clone().normalize().applyQuaternion(unspin); return [((Math.atan2(q.z, -q.x) + TAU) % TAU) / TAU * 1024, Math.acos(clamp(q.y, -1, 1)) / Math.PI * 1024]; };
  const nightAt = (px, py) => { const k = clamp((dirAt(px, py).dot(nightDir) + 0.045) / 0.065); return k * k * (3 - 2 * k); };
  const glintDir = new THREE.Vector3(0.07, 0.965, 0.25).normalize(), [gx, gy] = pxAt(glintDir);
  const lands = [];
  { const u = rng(91);
    for (let i = 0; i < 84; i++) {
      const cx = (i % 12 + u()) / 12 * 1024, cy = 70 + (Math.floor(i / 12) + u()) / 7 * 880, R0 = 22 + u() * 42;
      let pts = Array.from({ length: 7 }, (_, k) => { const a = k / 7 * TAU, d = R0 * (0.5 + u() * 0.8); return [cx + Math.cos(a) * d * 1.35, cy + Math.sin(a) * d * 0.75]; });
      // 辺を何度も折って、入り組んだ海岸線にする
      for (let n = 0; n < 4; n++) pts = pts.flatMap(([x, y], k) => { const [x2, y2] = pts[(k + 1) % pts.length], j = 0.5; return [[x, y], [(x + x2) / 2 - (y2 - y) * (u() - 0.5) * j, (y + y2) / 2 + (x2 - x) * (u() - 0.5) * j]]; });
      lands.push({ pts, col: ['#4fae55', '#6cc25c', '#8fbb55', '#c9b868'][i % 4] });
    }
  }
  // 画面の左下に見える海に、小さな島を足す
  for (const [a, b, c, q] of [[-0.22, 0.9, 0.37, 24], [-0.09, 0.89, 0.45, 20], [0.02, 0.9, 0.44, 17], [-0.3, 0.9, 0.3, 18], [-0.14, 0.94, 0.33, 13], [0.14, 0.89, 0.43, 16]]) {
    const [cx, cy] = pxAt(new THREE.Vector3(a, b, c)), u = rng(Math.round(q * 7 + a * 100 + 90));
    lands.push({ col: q % 2 ? '#8fbb55' : '#4fae55', pts: Array.from({ length: 18 }, (_, k) => { const t = k / 18 * TAU, d = q * (0.65 + u() * 0.6); return [cx + Math.cos(t) * d * 1.25, cy + Math.sin(t) * d * 0.85]; }) });
  }
  const coast = (g, o, dx) => { g.beginPath(); o.pts.forEach(([x, y], k) => (k ? g.lineTo(x + dx, y) : g.moveTo(x + dx, y))); g.closePath(); };
  const beads = [];
  const globe = canvasTex(2048, (g) => {
    const u = rng(17), s = 1024;
    g.scale(2, 2);
    g.fillStyle = '#1f74c4'; g.fillRect(0, 0, s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    // 継いだ海の布。縫い目は球の上の大きな円なので、縁へ向かって詰まって見える
    const axis = new THREE.Vector3(0.35, 0.55, -0.76).normalize(), e1 = new THREE.Vector3(1, 0, 0).addScaledVector(axis, -axis.x).normalize(), e2 = axis.clone().cross(e1), v = new THREE.Vector3(), side = new THREE.Vector3();
    const circle = (f) => { let last = null; g.beginPath(); for (let i = 0; i <= 720; i++) { const [x, y] = pxAt(f(i / 720 * TAU)); if (last && Math.abs(x - last) < 300) g.lineTo(x, y); else g.moveTo(x, y); last = x; } g.stroke(); };
    const seams = [...Array.from({ length: 10 }, (_, k) => (t) => { side.copy(e1).multiplyScalar(Math.cos(k * Math.PI / 10)).addScaledVector(e2, Math.sin(k * Math.PI / 10)); return v.copy(axis).multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t)); }),
      ...[0.62, 1.1, 1.55].map((q) => (t) => v.copy(axis).multiplyScalar(Math.cos(q)).addScaledVector(e1, Math.sin(q) * Math.cos(t)).addScaledVector(e2, Math.sin(q) * Math.sin(t)))];
    for (const f of seams) { g.strokeStyle = 'rgba(6,40,100,.55)'; g.lineWidth = 5; circle(f); g.strokeStyle = '#cdeeff'; g.lineWidth = 1.7; g.setLineDash([9, 8]); circle(f); g.setLineDash([]); }
    const nearGlint = (x, y) => dirAt(x, y).dot(glintDir) > 0.994;
    for (const dx of [-s, 0, s]) for (const o of lands) {
      if (o.pts.some(([x, y]) => nearGlint(x, y))) continue;
      coast(g, o, dx + 7); g.save(); g.translate(0, 8); g.fillStyle = 'rgba(0,20,70,.45)'; g.fill(); g.restore();
      coast(g, o, dx); g.fillStyle = o.col; g.fill(); g.strokeStyle = 'rgba(30,70,20,.55)'; g.lineWidth = 4; g.stroke();
      const cx = o.pts.reduce((a, q) => a + q[0], 0) / o.pts.length, cy = o.pts.reduce((a, q) => a + q[1], 0) / o.pts.length;
      g.save(); g.translate(cx + dx, cy); g.scale(0.74, 0.74); g.translate(-cx - dx, -cy); coast(g, o, dx); g.setLineDash([10, 9]); g.strokeStyle = '#fff6d8'; g.lineWidth = 4; g.stroke(); g.setLineDash([]); g.restore();
    }
    // 白い布の雲を、ところどころに縫いつける
    for (let i = 0; i < 14; i++) {
      const x = (i % 5 + u()) / 5 * s, y = 180 + (Math.floor(i / 5) + u()) / 3 * 640, q = 22 + u() * 18;
      if (dirAt(x, y).dot(glintDir) > 0.99) continue;
      for (const ox of [-s, 0, s]) {
        const path = () => { g.beginPath(); for (const [a, b, d] of [[0, -0.35, 1], [1, 0, 0.75], [-1, 0.05, 0.7]]) { g.moveTo(x + ox + a * q + d * q, y + b * q); g.arc(x + ox + a * q, y + b * q, d * q, 0, TAU); } };
        g.save(); g.translate(6, 9); path(); g.fillStyle = 'rgba(0,20,70,.35)'; g.fill(); g.restore(); path(); g.fillStyle = '#f4f2ea'; g.fill();
      }
    }
    // 布目
    for (let i = 0; i < 7000; i++) { g.fillStyle = 'rgba(0,10,50,.1)'; const x = u() * s, y = u() * s; if (i % 2) g.fillRect(x, y, 5, 1); else g.fillRect(x, y, 1, 5); }
    // 昼から夜へは幅を広くとり、画素ごとに細かい粒を混ぜて、段が出ないようにする
    {
      const im = g.getImageData(0, 0, 2048, 2048), a = im.data, n0 = nightDir.clone().applyQuaternion(unspin), grain = rng(53);
      const sinPh = Float32Array.from({ length: 2048 }, (_, x) => Math.sin((x + 0.5) / 2048 * TAU)), cosPh = Float32Array.from({ length: 2048 }, (_, x) => Math.cos((x + 0.5) / 2048 * TAU));
      for (let y = 0, i = 0; y < 2048; y++) {
        const th = (y + 0.5) / 2048 * Math.PI, st = Math.sin(th), ct = Math.cos(th);
        for (let x = 0; x < 2048; x++, i += 4) {
          const k = clamp(((-cosPh[x] * n0.x + sinPh[x] * n0.z) * st + ct * n0.y + 0.11) / 0.2);
          if (!k) continue;
          const n = k * k * (3 - 2 * k) * 0.7, d = (grain() - 0.5) * 3;
          a[i] += (4 - a[i]) * n + d; a[i + 1] += (8 - a[i + 1]) * n + d; a[i + 2] += (38 - a[i + 2]) * n + d;
        }
      }
      g.putImageData(im, 0, 0);
    }
    // 夜の町の灯りは、縫いつけた金のビーズ
    const bead = (x, y, q) => { if (nightAt(x, y) < 0.6) return; beads.push([x, y, q]); g.fillStyle = 'rgba(0,0,20,.6)'; g.beginPath(); g.arc(x + q * 0.4, y + q * 0.5, q * 1.1, 0, TAU); g.fill(); g.fillStyle = '#e0a028'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.fillStyle = '#fff8d8'; g.beginPath(); g.arc(x - q * 0.3, y - q * 0.3, q * 0.35, 0, TAU); g.fill(); };
    for (const o of lands) {
      const cx = o.pts.reduce((a, q) => a + q[0], 0) / o.pts.length, cy = o.pts.reduce((a, q) => a + q[1], 0) / o.pts.length;
      for (let t = 0; t < 3; t++) { const hx = cx + (u() - 0.5) * 76, hy = cy + (u() - 0.5) * 52; for (let i = 0; i < 11; i++) { const a = u() * TAU, d = u() ** 0.7 * 27; bead((hx + Math.cos(a) * d + s) % s, hy + Math.sin(a) * d, 1 + u() * u() * 2); } }
    }
  });
  // 自分で光るのは、ビーズの灯りと、昼の海の一つの照り
  const shine = canvasTex(2048, (g) => {
    g.scale(2, 2); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    for (const [x, y, q] of beads) { const G = g.createRadialGradient(x, y, 0, x, y, q * 2.2); G.addColorStop(0, '#ffe9a0'); G.addColorStop(0.35, '#d89420'); G.addColorStop(1, 'rgba(120,60,0,0)'); g.fillStyle = G; g.fillRect(x - q * 3.5, y - q * 3.5, q * 7, q * 7); }
    const spot = (q, color) => { const m = dirAt(gx, gy).clone(), t1 = new THREE.Vector3(1, 0, 0).addScaledVector(m, -m.x).normalize(), t2 = m.clone().cross(t1); g.fillStyle = color; g.filter = 'blur(14px)'; for (let ring = 1; ring > 0; ring -= 0.08) { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, v = m.clone().addScaledVector(t1, Math.cos(a) * q * ring).addScaledVector(t2, Math.sin(a) * q * ring * 0.7), [x, y] = pxAt(v); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.fill(); } };
    spot(0.085, 'rgba(150,215,255,.06)'); spot(0.04, 'rgba(235,248,255,.075)'); spot(0.012, 'rgba(255,255,255,.2)');
  });
  earth.material = phys({ map: globe, bumpMap: globe, bumpScale: 4, roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.35, emissiveMap: shine, emissive: lin('#ffffff'), emissiveIntensity: 2, fog: false });
  // 縁へ向かって暗くし、いちばん外を細い青白い光でふちどる
  const air = new THREE.Mesh(new THREE.SphereGeometry(34.12, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float rim = smoothstep(0.8, 0.95, f); float dark = smoothstep(0.2, 0.8, f) * 0.56; gl_FragColor = vec4(mix(vec3(0.004, 0.01, 0.07), vec3(0.55, 0.8, 1.0), rim), max(dark, rim * 0.95)); }' }));
  air.position.copy(earth.position); air.userData.fx = true; zones[5].flat.add(air);
  // 夜の丸天井と星
  const dome = new THREE.Mesh(new THREE.SphereGeometry(62, 24, 16), new THREE.MeshBasicMaterial({ map: canvasTex(1024, (g, z) => { const u = rng(23), G = g.createLinearGradient(0, 0, 0, z); G.addColorStop(0.3, '#05071c'); G.addColorStop(0.62, '#2a3584'); G.addColorStop(0.76, '#171c56'); G.addColorStop(0.95, '#06081e'); g.fillStyle = G; g.fillRect(0, 0, z, z); g.lineWidth = 1; for (let i = 0; i < 16000; i++) { const x = u() * z, y = u() * z, a = u() * TAU; g.strokeStyle = u() < 0.5 ? 'rgba(160,170,255,.1)' : 'rgba(0,0,10,.22)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 4); g.stroke(); } }), side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false })); dome.userData.fx = true; dome.renderOrder = -2; fixed.add(dome);
  const sp = []; { const u = rng(7); for (let i = 0; i < 700; i++) { const a = u() * TAU, b = u() * 2 - 1, q = Math.sqrt(1 - b * b); sp.push(Math.cos(a) * q * 58, b * 58, Math.sin(a) * q * 58); } }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: '#f4f2ff', map: canvasTex(64, (g) => { g.clearRect(0, 0, 64, 64); g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(32, 8); g.lineTo(32, 56); g.moveTo(10, 32); g.lineTo(54, 32); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(19, 19); g.lineTo(45, 45); g.moveTo(45, 19); g.lineTo(19, 45); g.stroke(); }), alphaTest: 0.25, fog: false, size: 9, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.userData.fx = true; stars.renderOrder = -1; fixed.add(stars);

  {
    const bow = [], W1 = 0.3, D = 0.2, cream = '#fff6e0';
    ['#ff5a5a', '#ffa62b', '#ffe23d', '#5fd36a', '#45b6ff', '#a47bff'].forEach((c, i) => {
      const a = 4.4 - i * W1, b = a - W1 + 0.035, sh = new THREE.Shape();
      sh.absarc(0, 0, a, 0, Math.PI, false); sh.absarc(0, 0, b, Math.PI, 0, true);
      const lift = (i % 2) * 0.05;
      bow.push(part(new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.02, bevelSegments: 2, curveSegments: 36 }), c, [0, 0, -D / 2 + lift]));
      const m = (a + b) / 2, n = Math.round(Math.PI * m / 0.3);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * Math.PI; for (const z of [D / 2 + 0.08 + lift, -D / 2 - 0.08 + lift]) bow.push(B(0.03, 0.15, 0.025, cream, Math.cos(t) * m, Math.sin(t) * m, z, [0, 0, t + Math.PI / 2])); }
    });
    for (const x of [-3.5, 3.5]) for (const [dx, dy, q] of [[0, 0.1, 0.75], [0.75, -0.05, 0.5], [-0.75, -0.05, 0.55], [0.3, 0.45, 0.45], [-0.35, 0.4, 0.4]]) bow.push(lumpy(S(q, '#f4f6ff', x + dx, dy, 0, [1, 0.8, 0.9], 12, 9), q * 0.12));
    const m = new THREE.Mesh(merge(bow), mats.felt2); m.position.set(-35.5, 7.4, -30.6); m.rotation.y = 0.45; zones[5].marks.add(m);
  }

  // ───── 結末の子ども部屋
  const room3 = new THREE.Group(); room3.visible = false; base.add(room3);
  const GX = -46.5, GZ = -26, FL = 7.7;
  const roomFx = [];
  {
    const R3 = (parts, x, y, z, ry = 0, mt = mats.toy, shadow = true) => { const m = new THREE.Mesh(merge(parts), mt); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = shadow; m.receiveShadow = true; room3.add(m); return m; };
    const soft = (x, z, w, d, k = 0.6, y = FL + 0.02) => { const m = new THREE.Mesh(flatPlane(w, d), blobMat(k)); m.position.set(x, y, z); m.userData.fx = true; room3.add(m); };
    // 床: 蜜色の板。つやと節と木目
    const wood = pic('rfloor', (g, s, r) => planks(g, s, r, ['#b9783c', '#a86a32', '#c48646', '#b07034', '#9c602c', '#bd7e40'], '#4e2a0e', 6), 1024).clone(); wood.needsUpdate = true; wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(7, 7);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), kiji.on(phys({ map: wood, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 }), 'bone', { scale: 0.3, tone: 0.08, bump: 0.15, dirt: '#7a4820' })); fl.rotation.x = -Math.PI / 2; fl.position.set(GX, FL - 0.06, GZ); fl.receiveShadow = true; room3.add(fl);
    // 道の絵のマット: 厚みとふさ
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(27, 27), kiji.on(phys({ map: LANDPIC.rug(), roughness: 0.95 }), 'velvet', { scale: 0.9, tone: 0.14, bump: 1.3, dirt: '#386018' })); rug.rotation.x = -Math.PI / 2; rug.position.set(GX, FL, GZ); rug.receiveShadow = true; room3.add(rug);
    { const list = []; for (const side of [0, 1, 2, 3]) for (let i = 0; i < 90; i++) { const a = -13.35 + i * 0.3, o = 13.78 + hash(i, side, 1) * 0.08, sw = (hash(i, side, 2) - 0.5) * 0.5; list.push(side < 2 ? B(0.07, 0.04, 0.6, i % 3 ? '#efe4c8' : '#c8503a', a, 0, side ? o : -o, [0, sw, 0]) : B(0.6, 0.04, 0.07, i % 3 ? '#efe4c8' : '#c8503a', side === 2 ? o : -o, 0, a, [0, sw, 0])); } R3(list, GX, FL, GZ, 0, mats.cloth, false); }
    // 壁: 下は塗った板の腰壁、上は夕方の色の壁紙
    const paper = canvasTex(1024, (g, s) => { const u = rng(8), G = g.createLinearGradient(0, 0, 0, s); G.addColorStop(0, '#5c4a6c'); G.addColorStop(0.45, '#a87478'); G.addColorStop(0.8, '#dca880'); G.addColorStop(1, '#f0c894'); g.fillStyle = G; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 64) { g.fillStyle = 'rgba(255,240,210,.14)'; g.fillRect(x, 0, 22, s); g.fillStyle = 'rgba(90,40,50,.16)'; g.fillRect(x + 30, 0, 3, s); }
      for (let j = 0; j < 22; j++) for (let i = 0; i < 16; i++) { const x = i * 64 + 48 + (u() - 0.5) * 6, y = j * 48 + (i % 2) * 24; g.fillStyle = 'rgba(255,232,170,.5)'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? 4 : 10; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); } specks(g, s, u, ['rgba(255,255,255,.08)', 'rgba(60,20,30,.08)'], 2600, 3, 6); });
    const paperMat = kiji.on(phys({ map: paper, roughness: 0.9 }), 'plaster', { scale: 0.5, tone: 0.3, bump: 0.8, dirt: '#5a3030' });
    const wallAt = (x, z, ry) => {
      const g = new THREE.Group(); g.position.set(x, FL, z); g.rotation.y = ry; room3.add(g);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(44, 11.6), paperMat); p.rotation.y = Math.PI / 2; p.position.set(0, 8.2, 0); p.receiveShadow = true; g.add(p);
      const list = [B(0.3, 2.5, 44, '#5f8a8c', 0, 1.25, 0), Q(0.6, 0.45, 44, '#e8dcc0', 0.16, 0.22, 0, 0.12), Q(0.62, 0.24, 44, '#e8dcc0', 0.18, 2.55, 0, 0.11), Q(0.4, 0.1, 44, '#c8b490', 0.14, 2.32, 0, 0.04), Q(0.5, 0.5, 44, '#e8dcc0', 0.1, 13.9, 0, 0.2)];
      for (let i = -10; i <= 10; i++) { const zz = i * 2.1; list.push(Q(0.14, 0.14, 1.6, '#8ab0ac', 0.2, 1.95, zz, 0.06), Q(0.14, 0.14, 1.6, '#4c7478', 0.2, 0.75, zz, 0.06), Q(0.14, 1.34, 0.14, '#8ab0ac', 0.2, 1.35, zz - 0.73, 0.06), Q(0.14, 1.34, 0.14, '#4c7478', 0.2, 1.35, zz + 0.73, 0.06), Q(0.1, 0.9, 1.0, '#6c989a', 0.17, 1.35, zz, 0.045)); }
      const m = new THREE.Mesh(merge(list), mats.toy); m.receiveShadow = true; g.add(m);
      return g;
    };
    wallAt(GX - 13.5, GZ + 4, 0); wallAt(GX + 4, GZ - 13.5, -Math.PI / 2);
    soft(GX - 13.2, GZ + 4, 2.2, 44, 0.75); soft(GX + 4, GZ - 13.2, 44, 2.2, 0.75);
    // 窓: 木の枠、夕暮れの空と三日月、ひだのあるカーテン
    const sky = canvasTex(512, (g, s) => { const G = g.createLinearGradient(0, 0, 0, s); G.addColorStop(0, '#22306c'); G.addColorStop(0.45, '#6a62a8'); G.addColorStop(0.72, '#f09a80'); G.addColorStop(1, '#ffd890'); g.fillStyle = G; g.fillRect(0, 0, s, s); const u = rng(4); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.4 + u() * 0.6) + ')'; g.beginPath(); g.arc(u() * s, u() * s * 0.45, 1 + u() * 2.5, 0, TAU); g.fill(); } g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(s * 0.3, s * 0.26, 50, 0, TAU); g.fill(); g.fillStyle = '#2c3874'; g.beginPath(); g.arc(s * 0.35, s * 0.23, 46, 0, TAU); g.fill();
      for (const [c, y, a] of [['#7a5680', 0.82, 30], ['#4c3a5c', 0.9, 22]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, s); for (let x = 0; x <= s; x += 8) g.lineTo(x, s * y + Math.sin(x * 0.021 + a) * a + Math.sin(x * 0.057) * 8); g.lineTo(s, s); g.fill(); } });
    { const pane = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 5), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false })); pane.rotation.y = Math.PI / 2; pane.position.set(GX - 13.22, FL + 5.3, GZ - 2); room3.add(pane); }
    const win = [Q(0.45, 0.4, 7.0, '#f4ead4', 0, 2.65, 0, 0.1), Q(0.45, 0.4, 7.0, '#f4ead4', 0, -2.65, 0, 0.1), Q(0.95, 0.24, 7.4, '#f4ead4', 0.25, -2.9, 0, 0.1), Q(0.45, 5.6, 0.4, '#f4ead4', 0, 0, 3.3, 0.1), Q(0.45, 5.6, 0.4, '#f4ead4', 0, 0, -3.3, 0.1), Q(0.24, 5.2, 0.16, '#f4ead4', 0, 0, 0, 0.06), Q(0.24, 0.16, 6.3, '#f4ead4', 0, 0, 0, 0.06), C(0.13, 0.13, 10.4, '#b88a3c', 0.55, 3.35, 0, 16, [Math.PI / 2, 0, 0]), S(0.26, '#d8a848', 0.55, 3.35, 5.25, [1, 1, 1], 14, 10), S(0.26, '#d8a848', 0.55, 3.35, -5.25, [1, 1, 1], 14, 10)];
    R3(win, GX - 13.1, FL + 5.3, GZ - 2, 0, mats.toy, false);
    for (const side of [-1, 1]) { const list = []; for (let i = 0; i < 6; i++) { const z = side * (3.55 + i * 0.28); list.push(P(0.19, 5.7, i % 2 ? '#c4505c' : '#b44454', 0.5 + (i % 2) * 0.16, 0, z, [0, 0, 0], [1, 1, 0.9], 10)); } list.push(Q(0.62, 0.34, 1.85, '#e0b450', 0.6, -0.9, side * 4.25, 0.14)); R3(list, GX - 13.1, FL + 5.2, GZ - 2, 0, mats.plush, false); }
    // ベッド: 丸い柱の木枠、つぎはぎの掛けぶとん、ふくらんだ枕
    const quilt = canvasTex(512, (g, s) => { const u = rng(6), cols = ['#5a7ab8', '#e8d4a8', '#c86a5c', '#7aa488', '#e0b052']; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = i * s / 6, y = j * s / 6, q = s / 6; g.fillStyle = cols[(i * 2 + j * 3 + (u() * 2 | 0)) % 5]; g.fillRect(x, y, q, q); g.fillStyle = 'rgba(255,250,230,.5)'; if ((i + j) % 3 === 0) for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + 14 + (k % 3) * 28, y + 14 + (k / 3 | 0) * 28, 5, 0, TAU); g.fill(); } if ((i + j) % 3 === 1) for (let k = 0; k < 5; k++) g.fillRect(x, y + 8 + k * 18, q, 4); g.strokeStyle = '#fff4dc'; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(x + 6, y + 6, q - 12, q - 12); g.setLineDash([]); g.strokeStyle = 'rgba(60,20,10,.45)'; g.lineWidth = 4; g.strokeRect(x, y, q, q); } });
    const bx = GX - 1, bz = GZ - 10;
    { const g = new RoundedBoxGeometry(4.35, 0.8, 4.5, 6, 0.38), m = new THREE.Mesh(g, kiji.on(phys({ map: quilt, roughness: 0.92, sheen: 0.8, sheenColor: lin('#ffe8d0') }), 'cloth', { scale: 0.7, tone: 0.3, bump: 1.6 })); m.position.set(bx + 1.0, FL + 1.75, bz); m.rotation.y = Math.PI / 2; m.castShadow = m.receiveShadow = true; room3.add(m); }
    R3([Q(4.3, 0.75, 6.5, '#9a6436', 0, 0.75, 0, 0.14), Q(4.1, 0.55, 6.3, '#f4efe2', 0, 1.3, 0, 0.24, undefined, 4), ...[-2.15, 2.15].flatMap((x) => [-3.3, 3.3].flatMap((z) => [C(0.2, 0.2, z < 0 ? 3.1 : 2.1, '#8a5428', x, z < 0 ? 1.55 : 1.05, z, 18), S(0.31, '#a86c38', x, z < 0 ? 3.3 : 2.3, z, [1, 1, 1], 18, 12)])), Q(4.3, 0.35, 0.3, '#a86c38', 0, 2.85, -3.3, 0.14), Q(4.3, 0.3, 0.3, '#a86c38', 0, 1.9, 3.3, 0.13), ...[-1.4, -0.7, 0, 0.7, 1.4].map((x) => C(0.11, 0.11, 1.5, '#b47c44', x, 2.0, -3.3, 14))], bx, FL, bz, Math.PI / 2, mats.wood);
    R3([S(1, '#fbf6ea', 0, 0, 0, [1.55, 0.45, 0.85], 36, 24), T(1.0, 0.03, '#d8c8a8', 0, 0, 0, [Math.PI / 2, 0, 0], TAU, 48, 6, [1.54, 0.84, 1])], bx - 2.3, FL + 2.0, bz, Math.PI / 2, mats.cloth);
    soft(bx, bz, 8.6, 6, 0.8);
    // くまのぬいぐるみ: 短い毛、縫い目、ボタンの目、足の裏の布
    {
      const F = '#b4763c', D = '#e8cc98', ball = (rad, c, x, y, z, sc = [1, 1, 1], a = 36, b = 26) => S(rad, c, x, y, z, sc, a, b);
      const limbs = [[1.45, 0, 1.55, 0, [1, 1.1, 0.9], 2600], [1.08, 0, 3.6, 0.05, [1.05, 0.98, 1], 1900], [0.46, -0.82, 4.45, 0, [1, 1, 0.62], 330], [0.46, 0.82, 4.45, 0, [1, 1, 0.62], 330], [0.56, -1.45, 2.05, 0.45, [0.82, 1.4, 0.82], 620], [0.56, 1.45, 2.05, 0.45, [0.82, 1.4, 0.82], 620], [0.66, -0.95, 0.58, 1.25, [0.92, 0.86, 1.35], 700], [0.66, 0.95, 0.58, 1.25, [0.92, 0.86, 1.35], 700]];
      const body = limbs.map(([r, x, y, z, sc]) => ball(r, F, x, y, z, sc));
      // 顔や腹の布の上には毛を植えない
      const bare = (p) => (p.z > 0.72 && Math.hypot(p.x, p.y - 3.3) < 0.52) || (p.z > 0.9 && Math.hypot(p.x / 0.8, (p.y - 1.55) / 1.05) < 1);
      limbs.forEach(([r, x, y, z, sc, n], i) => body.push(fur(Math.round(n * 0.7), F, [x, y, z], r, sc, 0.13, 40 + i, bare)));
      body.push(ball(0.52, D, 0, 3.32, 0.86, [1, 0.8, 0.8]), ball(0.88, D, 0, 1.55, 0.85, [0.9, 1.15, 0.52]), ...[-0.82, 0.82].map((x) => ball(0.27, D, x, 4.45, 0.21, [1, 1, 0.36], 20, 14)), ...[-0.95, 0.95].flatMap((x) => [ball(0.4, D, x, 0.6, 2.08, [1, 1, 0.22], 24, 16), ...[-0.22, 0, 0.22].map((dx) => ball(0.09, D, x + dx, 1.02, 1.98, [1, 1, 0.45], 12, 8))]));
      R3(body, GX - 9.5, FL, GZ + 3, 1.1, mats.plush);
      const face = [ball(0.19, '#3a2014', 0, 3.5, 1.3, [1.2, 0.85, 0.7], 18, 12), ...[-0.42, 0.42].flatMap((x) => [ball(0.15, '#181010', x, 3.88, 0.98, [1, 1, 0.7], 18, 12), ball(0.038, '#ffffff', x + 0.05, 3.94, 1.09, [1, 1, 1], 8, 6), T(0.165, 0.028, '#5a3418', x, 3.88, 0.985, [0, x * 0.5, 0], TAU, 22, 6)]), B(0.035, 0.22, 0.035, '#4a2a14', 0, 3.27, 1.3, [0.25, 0, 0]), ...[-0.12, 0.12].map((x) => T(0.12, 0.022, '#4a2a14', x, 3.19, 1.25, [0, 0, Math.PI], Math.PI, 14, 6))];
      R3(face, GX - 9.5, FL, GZ + 3, 1.1, mats.glaze);
      const sew = [];
      const seam = (r, x, y, z, sc, a0, a1, n, c = '#f4e4c0') => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); sew.push(B(0.15, 0.028, 0.03, c, x, y + Math.cos(a) * r * sc[1] * 1.035, z + Math.sin(a) * r * sc[2] * 1.035, [a + Math.PI / 2, (i % 2 ? 0.45 : -0.45), 0])); } };
      seam(1.08, 0, 3.6, 0.05, [1.05, 0.98, 1], -0.9, 0.55, 12); seam(0.88, 0, 1.55, 0.85, [0.9, 1.15, 0.53], -1.35, 1.5, 0);
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; sew.push(B(0.13, 0.03, 0.03, '#8a5a2c', Math.sin(a) * 0.8, 1.55 + Math.cos(a) * 1.03, 1.16 + Math.abs(Math.sin(a)) * -0.04, [0, 0, -a])); }
      for (const x of [-0.95, 0.95]) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; sew.push(B(0.08, 0.025, 0.03, '#8a5a2c', x + Math.sin(a) * 0.34, 0.6 + Math.cos(a) * 0.34, 2.17, [0, 0, -a])); }
      sew.push(Q(0.42, 0.34, 0.1, '#7a94b8', 0.62, 1.05, 1.22, 0.05, [-0.15, 0.45, 0.3]));
      R3(sew, GX - 9.5, FL, GZ + 3, 1.1, mats.cloth, false);
      R3([...[-1, 1].flatMap((i) => [part(new THREE.ConeGeometry(0.34, 0.75, 18), '#c4384a', [i * 0.42, 2.72, 1.12], [0, 0, i * Math.PI / 2], [1, 1, 0.45]), P(0.1, 0.55, '#c4384a', i * 0.22, 2.3, 1.3, [-0.1, 0, i * 0.3], [1, 1, 0.45], 10)]), ball(0.18, '#a82c40', 0, 2.72, 1.18, [1, 1, 0.8], 16, 12)], GX - 9.5, FL, GZ + 3, 1.1, mats.plush);
      soft(GX - 9.0, GZ + 3.3, 5.6, 5.2, 0.85);
    }
    // おもちゃ箱: 塗った板と金具。ボール、棒、三角の積み木
    R3([Q(3.4, 1.8, 2.2, '#3f9c94', 0, 0.9, 0, 0.1), ...[0.45, 1.2].map((y) => Q(3.46, 0.06, 2.26, '#2c746e', 0, y, 0, 0.02)), Q(3.6, 0.26, 2.4, '#e4ac38', 0, 1.85, 0, 0.1), ...[-1.66, 1.66].flatMap((x) => [-1.06, 1.06].map((z) => Q(0.3, 1.85, 0.3, '#c8943c', x, 0.92, z, 0.09))), S(0.72, '#d8485c', -0.7, 2.6, 0, [1, 1, 1], 32, 22), T(0.725, 0.055, '#f4e8cc', -0.7, 2.6, 0, [1.2, 0.3, 0], TAU, 40, 6), C(0.3, 0.3, 1.5, '#4c74c0', 0.6, 2.4, 0.2, 24, [0.4, 0, 0.7]), part(new THREE.ConeGeometry(0.55, 1, 4), '#e8b838', [1.2, 2.45, -0.4])], GX + 3, FL, GZ - 10.5, 0.2);
    soft(GX + 3, GZ - 10.4, 5, 3.6, 0.75);
    // 積み木: 角の丸い塗った木。面に星・丸・三角
    const star = new THREE.Shape(Array.from({ length: 10 }, (_, k) => new THREE.Vector2(Math.sin(k * Math.PI / 5) * (k % 2 ? 0.15 : 0.34), Math.cos(k * Math.PI / 5) * (k % 2 ? 0.15 : 0.34))));
    const mark = (k, c) => (k === 0 ? new THREE.ShapeGeometry(star) : k === 1 ? new THREE.CircleGeometry(0.3, 28) : new THREE.CircleGeometry(0.36, 3, Math.PI / 2));
    for (const [x, z, a, n, k0] of [[-9, -6.5, 0.3, 3, 0], [-7.4, -7.4, -0.4, 2, 1], [-10.6, -5, 0.7, 2, 2], [8, -9, 0.4, 2, 3]]) {
      for (let i = 0; i < n; i++) {
        const cols = ['#cc4a3c', '#3c86c4', '#e0aa30', '#4c9c5c'], c = cols[(i + k0) % 4], face = [Q(1.14, 1.14, 1.14, '#e8c890', 0, 0, 0, 0.11, undefined, 3)];
        for (const [ry, rx, j] of [[0, 0, 0], [Math.PI / 2, 0, 1], [0, -Math.PI / 2, 2]]) {
          const nrm = new THREE.Vector3(0, 0, 0.578).applyEuler(new THREE.Euler(rx, ry, 0));
          face.push(part(new THREE.PlaneGeometry(0.86, 0.86), c, nrm.toArray(), [rx, ry, 0]), part(mark((i + j + k0) % 3), '#f6ecd4', nrm.clone().multiplyScalar(1.012).toArray(), [rx, ry, 0]));
        }
        R3(face, GX + x, FL + 0.58 + i * 1.16, GZ + z, a + i * 0.5);
      }
      soft(GX + x, GZ + z, 2.4, 2.4, 0.7);
    }
    // 本の棚と本、壁の絵
    { const u = rng(12), list = [Q(1.0, 0.2, 7.2, '#8a5428', 0.4, 0, 0, 0.06), Q(0.5, 0.9, 0.22, '#8a5428', 0.2, -0.45, -3, 0.08), Q(0.5, 0.9, 0.22, '#8a5428', 0.2, -0.45, 3, 0.08)];
      for (let z = -3.3; z < 0.9;) { const t = 0.2 + u() * 0.24, h = 1.1 + u() * 0.7, c = ['#a8443c', '#3c6490', '#d09c3c', '#4c7c54', '#7a4c80', '#e0d4b4'][u() * 6 | 0]; list.push(Q(0.75, h, t - 0.02, c, 0.42, h / 2 + 0.1, z + t / 2, 0.05), B(0.76, 0.07, t - 0.04, '#e8c878', 0.425, h * 0.78, z + t / 2)); z += t; }
      list.push(S(0.55, '#d8a43a', 0.45, 0.65, 2.0, [1, 1, 1], 24, 16), C(0.32, 0.4, 0.2, '#5a3418', 0.45, 0.2, 2.0, 18), T(0.62, 0.05, '#b88a3c', 0.45, 0.65, 2.0, [0.4, 0.9, 0], TAU, 36, 6));
      R3(list, GX + 9.5, FL + 4.3, GZ - 13.3, -Math.PI / 2, mats.wood, false); }
    for (const [x, z, ry, w, h, y, kind] of [[GX - 13.2, GZ + 8.5, 0, 3.2, 2.6, 5.4, 0], [GX - 3.5, GZ - 13.2, -Math.PI / 2, 2.6, 3.0, 5.6, 1], [GX - 8.5, GZ - 13.2, -Math.PI / 2, 2.4, 2.0, 4.6, 2]]) {
      const art = canvasTex(256, (g, s) => { g.fillStyle = ['#9cc8e0', '#f0d8a0', '#384878'][kind]; g.fillRect(0, 0, s, s); if (kind === 0) { g.fillStyle = '#78a458'; g.beginPath(); g.ellipse(70, 260, 160, 90, 0, 0, TAU); g.ellipse(220, 250, 120, 70, 0, 0, TAU); g.fill(); g.fillStyle = '#f4c440'; g.beginPath(); g.arc(186, 64, 34, 0, TAU); g.fill(); } else if (kind === 1) { g.fillStyle = '#c4503c'; g.beginPath(); g.moveTo(128, 30); g.lineTo(210, 170); g.lineTo(46, 170); g.fill(); g.fillStyle = '#3c6c90'; g.fillRect(40, 176, 176, 38); } else { g.fillStyle = '#f4e8b0'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc((i * 97) % 240 + 8, (i * 61) % 180 + 10, 3 + i % 3, 0, TAU); g.fill(); } g.beginPath(); g.arc(128, 170, 44, 0, TAU); g.fill(); } });
      const g = new THREE.Group(); g.position.set(x, FL + y, z); g.rotation.y = ry; room3.add(g);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, h - 0.3), phys({ map: art, roughness: 0.6 })); m.rotation.y = Math.PI / 2; m.position.x = 0.13; g.add(m);
      const f = new THREE.Mesh(merge([Q(0.3, 0.24, w, '#c89848', 0.1, h / 2 - 0.1, 0, 0.08), Q(0.3, 0.24, w, '#c89848', 0.1, -h / 2 + 0.1, 0, 0.08), Q(0.3, h, 0.24, '#c89848', 0.1, 0, w / 2 - 0.1, 0.08), Q(0.3, h, 0.24, '#c89848', 0.1, 0, -w / 2 + 0.1, 0.08)]), mats.toy); g.add(f);
    }
    R3([C(0.02, 0.02, 9, '#8a8f9c', 0, 6, 0, 6)], -50.6, 9.6, -28.4, 0, mats.steel, false);
    // 枕元の灯り
    { const x = GX - 6, z = GZ - 11.6;
      R3([Q(2.0, 1.7, 1.8, '#9a6436', 0, 0.85, 0, 0.12), Q(2.2, 0.18, 2.0, '#b47c44', 0, 1.78, 0, 0.07), Q(1.5, 0.5, 0.1, '#8a5428', 0, 1.2, 0.93, 0.04), S(0.12, '#d8b050', 0, 1.2, 1.03, [1, 1, 1], 12, 8), C(0.4, 0.55, 0.2, '#c89848', 0, 1.97, 0, 28), S(0.38, '#c89848', 0, 2.35, 0, [1, 1, 1], 24, 16), C(0.07, 0.07, 0.9, '#c89848', 0, 2.9, 0, 12)], x, FL, z, 0, mats.wood);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, 1.1, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#f4d8a0', emissive: lin('#ffb050'), emissiveIntensity: 0.85, side: THREE.DoubleSide, roughness: 0.9 })); shade.position.set(x, FL + 3.55, z); room3.add(shade);
      soft(x, z, 3.4, 3.2, 0.75); }
    // 灯りの暈と、窓から斜めに差す光の筋
    const glowTex = canvasTex(256, (g, s) => { const G = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.35, 'rgba(255,255,255,.4)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, s, s); g.fillStyle = G; g.fillRect(0, 0, s, s); });
    const glow = (color, opacity) => new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const halo2 = (x, y, z, size, color, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.setScalar(size); m.userData.fx = true; room3.add(m); };
    halo2(GX - 6, FL + 3.4, GZ - 11.4, 5, '#ffb460', 0.55);
    { const m = new THREE.Mesh(flatPlane(9, 8), glow('#ffa850', 0.34)); m.position.set(GX - 6, FL + 0.05, GZ - 9.5); m.userData.fx = true; room3.add(m); }
    const rayTex = canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); const u = rng(14); for (let i = 0; i < s; i += 2) { g.fillStyle = `rgba(255,255,255,${0.25 + 0.75 * Math.abs(Math.sin(i * 0.05 + Math.sin(i * 0.013) * 3))})`; g.fillRect(i, 0, 2, s); } const G = g.createLinearGradient(0, 0, 0, s); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(0.3, 'rgba(0,0,0,.95)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = G; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter'; specks(g, s, u, ['rgba(255,255,255,.5)'], 120, 2, 2); });
    for (const [z, w, op] of [[-3.6, 2.6, 0.13], [-0.4, 3.0, 0.11]]) {
      const a = new THREE.Vector3(GX - 13, FL + 6.6, GZ + z), b = new THREE.Vector3(GX + 0.8 + z * 0.5, FL + 0.1, GZ + 9.6 + z * 0.8), d = b.clone().sub(a), g = new THREE.PlaneGeometry(w, d.length());
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rayTex, color: '#ffd090', transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); m.userData.fx = true; m.frustumCulled = false; room3.add(m); roomFx.push(m);
    }
    const winTex = canvasTex(512, (g) => { g.clearRect(0, 0, 512, 512); g.filter = 'blur(3px)'; g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(34 + i * 152, 62 + j * 200, 136, 182); });
    const sun = new THREE.Mesh(flatPlane(10.5, 7), new THREE.MeshBasicMaterial({ map: winTex, color: '#ffd488', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    sun.position.set(GX + 0.6, FL + 0.12, GZ + 8.6); sun.rotation.y = -0.42; sun.userData.fx = true; room3.add(sun);
    const du = rng(55), A = new THREE.Vector3(GX - 12, FL + 6, GZ - 2), specs = Array.from({ length: 220 }, () => { const e = new THREE.Vector3(GX + 0.6 + (du() - 0.5) * 9, FL + 0.3, GZ + 8.6 + (du() - 0.5) * 5.5); return { at: A.clone().lerp(e, 0.55 + du() * 0.43), ph: du() * TAU }; });
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(specs.length * 3), 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowTex, color: '#fff0c0', size: 9, sizeAttenuation: false, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); dust.frustumCulled = false; dust.userData.fx = true; room3.add(dust); specs.forEach((q, i) => dg.attributes.position.setXYZ(i, q.at.x, q.at.y, q.at.z));
    anim.push((t) => { if (!room3.visible) return; dust.visible = true; specs.forEach((q, i) => dg.attributes.position.setXYZ(i, q.at.x + Math.sin(t * 0.23 + q.ph) * 0.5, q.at.y + Math.sin(t * 0.31 + q.ph * 2) * 0.4, q.at.z + Math.cos(t * 0.19 + q.ph) * 0.5)); dg.attributes.position.needsUpdate = true; sun.material.opacity = 0.8 + Math.sin(t * 1.1) * 0.035; });
  }
  // 部屋の灯り(影なし)。面のあいだは消しておく
  const lamps = [[GX - 6, FL + 3.6, GZ - 10.4, '#ffa850'], [GX - 10, FL + 5.5, GZ - 1, '#ff9a80']].map(([x, y, z, c]) => { const l = new THREE.PointLight(c, 0, 17, 1.4); l.position.set(x, y, z); base.add(l); return l; });
  // 起き上がるおもちゃの町
  const toys = [];
  {
    const u = rng(31), list = [['house', 0.8], ['house', 0.65], ['tower', 0.55], ['tree', 0.65], ['pine', 0.7], ['block', 0.6], ['car', 0.65]], by = {};
    for (let tries = 0; toys.length < 150 && tries < 6000; tries++) {
      const x = GX - 11 + u() * 22, z = GZ - 8.5 + u() * 20, d = Math.hypot(x - GX, z - GZ);
      if (d < 2.6 || (x > -49.3 && x < -34 && z > -30.3 && z < -20) || toys.some((o) => Math.hypot(o.x - x, o.z - z) < 1.05)) continue;
      const [kind, s] = list[Math.floor(u() * list.length)]; toys.push({ x, z, y: FL, s: (x + z > GX + GZ + 3 ? 0.6 : 1) * s, a: u() * TAU, d, kind, c: tints[kind][Math.floor(u() * tints[kind].length)] });
    }
    for (const o of toys) (by[o.kind] ||= []).push(o);
    for (const [kind, l] of Object.entries(by)) { const m = new THREE.InstancedMesh(kinds[kind] ||= lod(kind, KIND[kind]), mats[KMAT[kind]], l.length); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; l.forEach((o, i) => { o.m = m; o.i = i; m.setColorAt(i, tone(o.c)); }); room3.add(m); }
    for (const kind of ['man', 'cow', 'horse', 'sheep', 'hen']) {
      const n = kind === 'man' ? 18 : 7, m = new THREE.InstancedMesh(lod(kind, BEAST[kind]), mats[BMAT[kind]], n); m.frustumCulled = false; m.castShadow = true; room3.add(m);
      for (let i = 0; i < n; i++) { let x, z, k = 0; do { const a = u() * TAU, d = 2.3 + u() * 5; x = GX + Math.cos(a) * d; z = GZ + Math.sin(a) * d; } while (k++ < 30 && x > -46 && Math.abs(z - GZ) < 3.6); toys.push({ x, z, y: z > -29 && z < -23 && x > -46 ? 8 : FL, s: kind === 'man' ? 1.1 : 0.9, a: Math.atan2(GX - x, GZ - z), d: Math.hypot(x - GX, z - GZ), kind, m, i, live: true }); if (kind === 'man') m.setColorAt(i, new THREE.Color(['#ff5a4c', '#3fa4ff', '#ffcc22', '#4cc46a', '#c46bff', '#ff8ac0'][i % 6])); }
    }
  }

  // ───── 土煙と破片
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), phys({ roughness: 0.8 }), 160), smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), phys({ color: '#fff1d8', roughness: 1, transparent: true, opacity: 0.75, depthWrite: false }), 90);
  for (const m of [bits, smoke]) { m.frustumCulled = false; m.userData.fx = true; base.add(m); }
  for (let i = 0; i < 160; i++) bits.setColorAt(i, new THREE.Color('#ffffff'));
  const debris = Array.from({ length: 160 }, () => ({ life: 0 })), puffs = Array.from({ length: 90 }, () => ({ life: 0 }));
  let bn = 0, sn = 0;
  const boom = (x, y, z, s, col, k = 1) => {
    for (let i = 0; i < 4 * k; i++) { const q = debris[bn], a = r() * TAU; Object.assign(q, { life: 0.6 + r() * 0.3, x, y: y + 0.1, z, vx: Math.cos(a) * (1 + r() * 2), vz: Math.sin(a) * (1 + r() * 2), vy: 2.5 + r() * 2.5, s: 0.05 + s * 0.1 * r() }); bits.setColorAt(bn, new THREE.Color(r() < 0.5 ? col : '#ffffff')); bn = (bn + 1) % 160; }
    bits.instanceColor.needsUpdate = true;
    for (let i = 0; i < 3 * k; i++) { const a = r() * TAU; Object.assign(puffs[sn], { life: 0.5, x: x + Math.cos(a) * s * 0.35, y: y + 0.08, z: z + Math.sin(a) * s * 0.35, vx: Math.cos(a) * 1.1, vz: Math.sin(a) * 1.1, s: 0.08 + s * 0.16 }); sn = (sn + 1) % 90; }
  };

  // 玉の足もとの輪。物が多くても玉を見失わない
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.64, 40), new THREE.MeshBasicMaterial({ color: '#fff23a', transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.userData.fx = true; halo.renderOrder = 5; base.add(halo);
  // ───── 大きさの札
  // 遮蔽の影（AO）が後ろの景色から字の上に落ちないよう、札は板にして形として扱わせる
  const capsule = new THREE.Shape().absarc(-0.29, 0, 0.206, Math.PI / 2, Math.PI * 1.5).absarc(0.29, 0, 0.206, -Math.PI / 2, Math.PI / 2), face = new THREE.ShapeGeometry(capsule, 24);
  face.attributes.position.array.forEach((v, i) => { if (i % 3 < 2) face.attributes.uv.array[Math.floor(i / 3) * 2 + i % 3] = v + 0.5; });
  const tag = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: textPic('いま ' + SIZE[0]), transparent: true, depthTest: false, fog: false, toneMapped: false })); tag.renderOrder = 50; fixed.add(tag);

  state = { giant: null, big: 1, fov: 30, lines, center: null, ridges, hop, prints, pn: 0, step: null, halo, zones, items, beasts, hats, stampede, holes, row, rings, spout, dome, stars, room3, lamps, roomFx, toys, bits, smoke, debris, puffs, boom, tag, fixed, world, at: -1, grow: -9, last: 0, t: null, splash: -9, sound: 0, goal: -9, rowAt: -9, dust: [] };
}

// 潰れる物の形。k は潰れ始めてからの進み
function set(o, k) {
  const e = clamp(k / 0.16);
  O.position.set(o.x, o.y, o.z); O.rotation.set(0, o.a, 0); O.scale.setScalar(o.s);
  if (o.fall) {
    const q = clamp(k / 0.55), tip = Math.min(o.max || 1.5, q * q * 1.7) - (k > 0.55 && k < 0.85 ? Math.sin((k - 0.55) * 10.5) * 0.12 : 0);
    O.rotation.set(0, 0, 0); O.rotateOnAxis(new THREE.Vector3(o.dz, 0, -o.dx).normalize(), tip); O.rotateY(o.a);
    O.scale.set(o.s, o.s * (1 - clamp((k - 0.55) / 0.3) * 0.35), o.s); O.position.y = o.y + q * 0.06;
  } else if (e > 0) { const w = 1 + 0.4 * e; O.scale.set(o.s * w, o.s * Math.max(0.09, 1 - e * 0.91), o.s * w); O.position.y = o.y + 0.006; }
  O.updateMatrix(); o.m.setMatrixAt(o.i, O.matrix); o.m.instanceMatrix.needsUpdate = true;
  if (o.sm) { O.position.set(o.x + o.s * 0.08, o.y + 0.012, o.z - o.s * 0.06); O.rotation.set(0, 0, 0); O.scale.setScalar(o.s * (e > 0 && !o.fall ? 1 + 0.4 * e : 1)); O.updateMatrix(); o.sm.setMatrixAt(o.i, O.matrix); o.sm.instanceMatrix.needsUpdate = true; }
}

function crush(S_, o, w, dx, dz, quiet) {
  o.t = w.t; const d = Math.hypot(dx, dz) || 1; o.dx = dx / d; o.dz = dz / d;
  o.fall = o.kind === 'tower' || o.kind === 'tree' || o.kind === 'pine' || o.kind === 'post';
  S_.boom(o.x, o.y, o.z, o.s, o.c === '#ffffff' ? { biscuit: '#e3a24c', bean: '#b4552e', flower: '#ff7aa8', house: '#d9482f', stall: '#ff4d5a', pumpkin: '#ff9426', cabbage: '#8ccf63', pine: '#2f9a5c', peak: '#8d7a68' }[o.kind] || '#ffe9b0' : o.c, o.zone > 3 ? 0.5 : 1);
  if (!quiet && w.t - S_.sound > 0.09) { S_.sound = w.t; w.emit('crumble', clamp(o.s), { skin: o.fall ? 'fall' : ['soft', 'soft', 'wood', 'wood', 'tiny', 'puff'][o.zone] }); }
}

function reset(S_) {
  for (const o of S_.items) { o.t = 0; o.fall = false; set(o, 0); }
  for (const o of S_.ridges) o.t = 0; for (const p of S_.prints) p.visible = false; S_.step = null; S_.center = null; S_.big = 1; S_.fov = 30;
  for (const q of S_.beasts) { q.x = q.hx; q.z = q.hz; q.leap = 0; q.run = 0; q.go = 0; if (q.hat) q.hat.t = 0; }
  for (const d of S_.debris) d.life = 0; for (const p of S_.puffs) p.life = 0;
  Object.assign(S_, { at: -1, grow: -9, splash: -9, goal: -9, rowAt: -9, back: null });
}

const SUN = [['#ffd090', 3.7], ['#ffe2ac', 4.0], ['#ffeac4', 3.9], ['#ffd6a0', 3.8], ['#ffac68', 3.8], ['#fff0d4', 3.3]];
const DAY = new THREE.Vector3(-26, 27, 9), ROOM = new THREE.Vector3(-24, 26, 8), sunTo = new THREE.Vector3();
const v = new THREE.Vector3(), dir = new THREE.Vector3(), col = new THREE.Color();

function mood(t, w, env) {
  const S_ = state; if (!S_) return;
  const b = w.ball, dt = clamp(env.dt ?? 1 / 60, 0, 0.05);
  if (S_.t !== null && w.t < S_.t - 0.5 && w.t < 1) reset(S_);
  S_.t = w.t;
  let z = 0; const x = b.x, q = b.z;
  if (b.y > 5 || (x < -18 && q < -14)) z = x < -18 ? (b.y > 5 || w.dk?.fly?.id === 'whale' ? 5 : 4) : 5; else if (q < 8.2 && x < 12) z = 4; else if (x < 10.2 && q < 30) z = 3; else if (q < 32.3 && x < 32) z = 2; else if (x < 36.2) z = 1;
  if (w.done && S_.goal < 0) { S_.goal = t; w.emit('ding', 1, { skin: 'room' }); }
  if (z !== S_.at) {
    if (S_.at >= 0 && z > S_.at) { S_.grow = w.t; S_.pivot = [b.x, b.y, b.z]; S_.back = S_.at; w.emit('ding', z, { skin: 'up' }); }
    S_.at = z; S_.tag.material.map = textPic('いま ' + SIZE[z]); S_.tag.material.needsUpdate = true;
  }
  const g = w.t - S_.grow, k = clamp(g / 1.5), ease = 1 - (1 - k) ** 3, room = S_.goal >= 0 ? clamp((t - S_.goal) / 2.6) : 0;
  for (const Z of S_.zones) {
    const isNow = Z.i === S_.at, growing = k < 1 && S_.pivot;
    Z.g.visible = Math.abs(Z.i - S_.at) <= 1 && !(S_.goal >= 0 && t - S_.goal > 0.5);
    let s = 1;
    if (growing && isNow) s = 2.6 - 1.6 * ease; else if (growing && Z.i === S_.back) s = 1 - 0.55 * ease;
    Z.marks.visible = isNow || Z.i === S_.at + 1 || (growing && Z.i === S_.back);
    if (Z.at !== S_.at) { Z.at = S_.at; for (const m of Z.props.children) if (m.isInstancedMesh) m.castShadow = isNow && m.userData.shade !== false; }
    Z.props.scale.setScalar(s); if (s !== 1) Z.props.position.set(S_.pivot[0] * (1 - s), S_.pivot[1] * (1 - s), S_.pivot[2] * (1 - s)); else Z.props.position.set(0, 0, 0);
  }
  // 視野がふわっと広がる
  const ball = env.ball, soft = 1 - Math.exp(-3 * dt);
  // 大きくなった手ざわり。玉の見た目を大きくし、町と山ではカメラも寄る
  const want = S_.goal >= 0 ? 1 : [1, 1.2, 1.5, 2.9, 2.1, 1.5][S_.at];
  S_.big += (want - S_.big) * soft; S_.fov += ((S_.goal >= 0 ? 30 : [30, 30, 29, 18, 24, 30][S_.at]) - S_.fov) * soft;
  if (!S_.giant) { S_.giant = new THREE.Mesh(ball.geometry, ball.material); S_.giant.castShadow = true; S_.zones[0].g.parent.add(S_.giant); }
  S_.giant.material = ball.material; S_.giant.visible = !b.smashed && S_.big > 1.02;
  S_.giant.scale.setScalar(S_.big); S_.giant.quaternion.copy(ball.quaternion); S_.giant.position.set(b.x, b.y + R * (S_.big - 1), b.z);
  if (S_.giant.visible) ball.visible = false;
  if (rimToy) { rimToy.toy.visible = S_.room3.visible; rimToy.cloud.visible = !S_.room3.visible; }
  const fov = S_.fov + (k < 1 ? Math.sin(Math.PI * Math.min(1, k * 1.25)) * 6 : 0) + room * 9;
  if (Math.abs(env.camera.fov - fov) > 0.01) { env.camera.fov = fov; env.camera.updateProjectionMatrix(); }

  const under = S_.world.level.cells.get(Math.floor(b.x) + ',' + Math.floor(b.z));
  S_.halo.visible = !b.fly && !w.done && !!under && Math.abs(b.y - R - under.h[0]) < 0.25;
  if (S_.halo.visible) { S_.halo.position.set(b.x, b.y - R + 0.025, b.z); S_.halo.scale.setScalar(Math.max(1, S_.big * 0.55) * (1 + Math.sin(w.t * 5) * 0.06)); }

  // 潰す
  for (const o of S_.items) {
    if (o.t) { const a = w.t - o.t; if (a < 1) set(o, a + 1e-4); continue; }
    if (o.zone !== S_.at && o.zone !== S_.at - 1 || o.max) continue;
    const dx = o.x - b.x, dz = o.z - b.z, reach = R * S_.big * 0.85 + o.s * 0.42;
    if (dx * dx + dz * dz < reach * reach && b.y - o.y < 1.1 && b.y - o.y > -0.3) crush(S_, o, w, dx, dz);
  }
  // 町のビルが続けて倒れる
  if (S_.rowAt < 0 && S_.at === 3 && b.x < 5 && b.z > 8) S_.rowAt = w.t;
  if (S_.rowAt >= 0) S_.row.forEach((o, i) => { if (!o.t && w.t - S_.rowAt > 0.15 + i * 0.2) { crush(S_, o, w, -1, 1, i % 2); o.fall = true; } });

  // 逃げる
  if (S_.at === 1 && !S_.stampedeDone) for (const p of S_.stampede) p.go = 3.2 + (p.i % 5) * 0.35;
  S_.stampedeDone = S_.at >= 1;
  const speed = Math.hypot(b.vx, b.vz);
  for (const p of S_.beasts) {
    if (p.zone !== S_.at && p.zone !== S_.at - 1) continue;
    let dx = p.x - b.x, dz = p.z - b.z; const d = Math.hypot(dx, dz) || 1e-6;
    let vx = 0, vz = 0, lift = 0, hide = 0;
    const low = b.y < 2 || p.zone === 5;
    if (p.go > 0) { p.go -= dt; vx = -p.speed * 0.95 + Math.sin(p.p + p.i) * 0.7; vz = (p.z < 42.5 ? -1 : 1) * (d < 3 ? 2 : 0.5); if (p.x < 17) { vx = 0; vz = 0; p.go = 0; p.hx = p.x; p.hz = p.z; } }
    else if (d < p.far && low) { const u = 1 - d / p.far; vx = dx / d * p.speed * (0.5 + u); vz = dz / d * p.speed * (0.5 + u); }
    else if (p.kind !== 'ant') { const hx = p.hx - p.x, hz = p.hz - p.z, h = Math.hypot(hx, hz); if (h > 0.3 && d > p.far + 2) { vx = hx / h * 0.6; vz = hz / h * 0.6; } else { vx = Math.sin(w.t * 0.7 + p.p) * 0.12; vz = Math.cos(w.t * 0.5 + p.p * 2) * 0.12; } }
    if (p.kind === 'ant') {
      let hx = null, hd = 1e9; for (const [a, c] of S_.holes) { const e = Math.hypot(a - p.x, c - p.z); if (e < hd && Math.hypot(a - b.x, c - b.z) > 0.7) { hd = e; hx = [a, c]; } }
      if (d < p.far && hx) { p.run = 1; vx = (hx[0] - p.x) / (hd || 1) * p.speed; vz = (hx[1] - p.z) / (hd || 1) * p.speed; if (hd < 0.15) { vx = vz = 0; hide = 1; p.under = w.t; } }
      else if (p.under && w.t - p.under < 2) hide = w.t - p.under < 1.4 ? 1 : 0.45;
    }
    // ぎりぎりで横に跳びのく
    if (!p.leap && d < 0.55 + p.s * 0.22 && low && speed > 0.3 && !hide) {
      const nx = -b.vz / speed, nz = b.vx / speed, side = nx * dx + nz * dz >= 0 ? 1 : -1;
      p.leap = 1e-3; p.lx = nx * side * 1.5 * (0.6 + p.s * 0.6); p.lz = nz * side * 1.5 * (0.6 + p.s * 0.6);
      if (p.hat && !p.hat.t) Object.assign(p.hat, { t: w.t, x: p.x, z: p.z });
      if (w.t - (S_.cry || 0) > 0.35) { S_.cry = w.t; w.emit('sniff', 1, { skin: p.kind }); }
    }
    if (p.leap) { p.leap += dt / 0.5; const u = Math.min(1, p.leap); vx = p.lx / 0.5; vz = p.lz / 0.5; lift = Math.sin(u * Math.PI) * (0.4 + p.s * 0.6); if (p.leap >= 1) p.leap = 0; }
    p.x = clamp(p.x + vx * dt, p.box[0], p.box[2]); p.z = clamp(p.z + vz * dt, p.box[1], p.box[3]);
    const v0 = Math.hypot(vx, vz);
    if (v0 > 0.2) { let a = Math.atan2(vx, vz) - p.a; a = Math.atan2(Math.sin(a), Math.cos(a)); p.a += a * Math.min(1, dt * 12); }
    if (v0 > 1 && !p.leap) lift = Math.abs(Math.sin(w.t * (p.kind === 'ant' ? 24 : 11) + p.p)) * p.s * (p.kind === 'ant' ? 0.03 : 0.22);
    const cell = S_.world.level.cells.get(Math.floor(p.x) + ',' + Math.floor(p.z)), ground = cell ? Math.max(0, cell.h[0]) : LAND;
    O.position.set(p.x, ground + lift - (hide ? hide * p.s * 0.25 : 0), p.z);
    O.rotation.set(p.go > 0 || v0 > 1.5 ? Math.sin(w.t * 11 + p.p) * 0.16 : 0, p.a, p.leap ? Math.sin(p.leap * Math.PI * 2) * 0.35 : 0);
    O.scale.setScalar(p.s * (hide >= 1 ? 0.001 : 1)); O.updateMatrix(); p.m.setMatrixAt(p.i, O.matrix); p.m.instanceMatrix.needsUpdate = true;
    if (p.hat) {
      const h = p.hat, a = h.t ? w.t - h.t : 0;
      if (!h.t) O.position.y += 0.75 * p.s; else { const u = Math.min(1, a / 0.9); O.position.set(h.x + u * 0.3, ground + 0.75 * p.s * (1 - u) + Math.sin(u * Math.PI) * 1.1 + 0.03, h.z); O.rotation.set(u * TAU * 2 % TAU, 0, 0); if (u >= 1) O.rotation.set(0, 0, 0); if (a > 6) h.t = 0; }
      O.scale.setScalar(p.s * 1.1); O.updateMatrix(); h.m.setMatrixAt(h.i, O.matrix); h.m.instanceMatrix.needsUpdate = true;
    }
  }

  // 町の列。玉のまわりから外へ走り続け、玉には決して触れない
  const inTown = S_.at === 3;
  S_.lines.forEach((m) => { m.visible = inTown; });
  if (inTown) {
    if (!S_.center || Math.hypot(S_.center.x - b.x, S_.center.z - b.z) > 4) S_.center = { x: b.x, z: b.z };
    const c = S_.center; c.x += (b.x - c.x) * Math.min(1, dt * 6); c.z += (b.z - c.z) * Math.min(1, dt * 6);
    const used = [0, 0, 0];
    // 画面の上の向きを基準にした角度。左上の札と真上は空ける
    [[1, -1.9], [0, -0.8], [2, 0.75], [1, 1.75], [0, 2.75], [2, -2.75]].forEach(([kind, turn], j) => {
      const a = Math.PI * 1.25 - turn, ax = Math.sin(a), az = Math.cos(a), m = S_.lines[kind];
      for (let n = 0; n < 5; n++) {
        const i = used[kind]++; if (i >= 14) continue;
        const d = 1.35 + ((n * 0.86 + w.t * 1.5 + j * 0.37) % 4.3), wob = Math.sin(d * 2.2 + j) * 0.22, x = c.x + ax * d + az * wob, z = c.z + az * d - ax * wob;
        const cell = S_.world.level.cells.get(Math.floor(x) + ',' + Math.floor(z)), ground = cell ? Math.max(0, cell.h[0]) : LAND, q = [0.82, 0.62, 0.62][kind] * clamp((d - 1.3) / 0.5) * clamp((5.65 - d) / 0.6);
        O.position.set(x, ground + Math.abs(Math.sin(w.t * 12 + n * 1.7 + j)) * 0.13, z); O.rotation.set(Math.sin(w.t * 12 + n) * 0.14, a, 0); O.scale.setScalar(Math.max(0.001, q)); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
      }
    });
    for (const m of S_.lines) m.instanceMatrix.needsUpdate = true;
  }

  // 山がぺたんとつぶれ、跡が湖になる
  for (const o of S_.ridges) {
    if (!o.t && S_.at === 4 && o.reach && Math.hypot(o.x - b.x, o.z - b.z) < o.reach && b.y < 3) { o.t = w.t; S_.boom(o.x, o.y + 0.2, o.z, 1.4, '#8d7158', o.reach > 2 ? 1 : 2); if (w.t - S_.sound > 0.2) { S_.sound = w.t; w.emit('crumble', 1, { skin: 'soft' }); } }
    const a = o.t ? w.t - o.t : 0, f = o.t ? elastic(clamp(a / 1.1)) : 0;
    o.m.scale.set(1 + 0.4 * f, Math.max(0.05, 1 - 0.95 * f), 1 + 0.55 * f);
    o.lake.visible = o.t > 0 && a > 0.6; if (o.lake.visible) { const g = elastic(clamp((a - 0.6) / 0.8)); o.lake.scale.set(g, 1, g); o.lake.position.y = o.y + 0.07; }
  }
  if (S_.at < 4) { for (const p of S_.prints) p.visible = false; S_.step = null; }
  else if (S_.at === 4 && b.ground && !b.wet && (!S_.step || Math.hypot(S_.step[0] - b.x, S_.step[1] - b.z) > 1.3)) {
    const under4 = S_.world.level.cells.get(Math.floor(b.x) + ',' + Math.floor(b.z));
    if (under4 && under4.mat === 'station') { const p = S_.prints[S_.pn++ % S_.prints.length]; p.visible = true; p.position.set(b.x, under4.h[0] + 0.012, b.z); p.rotation.y = S_.pn * 2.1; S_.step = [b.x, b.z]; }
  }

  // 破片と土煙
  S_.debris.forEach((d, i) => {
    if (d.life > 0) { d.life -= dt; d.vy -= 11 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; }
    O.position.set(d.x || 0, d.y || 0, d.z || 0); O.rotation.set(d.life * 11, d.life * 8, 0); O.scale.setScalar(d.life > 0 ? d.s * Math.min(1, d.life * 3) : 0); O.updateMatrix(); S_.bits.setMatrixAt(i, O.matrix);
  });
  S_.puffs.forEach((d, i) => {
    if (d.life > 0) { d.life -= dt; d.x += d.vx * dt; d.z += d.vz * dt; d.y += dt * 0.4; }
    O.position.set(d.x || 0, d.y || 0, d.z || 0); O.rotation.set(0, 0, 0); O.scale.setScalar(d.life > 0 ? d.s * Math.sin(Math.min(1, d.life * 2) * Math.PI * 0.85 + 0.15) : 0); O.updateMatrix(); S_.smoke.setMatrixAt(i, O.matrix);
  });
  S_.bits.instanceMatrix.needsUpdate = S_.smoke.instanceMatrix.needsUpdate = true;

  // 湖の波と、山がぺしゃん
  if (S_.splash < 0 && S_.at >= 4 && b.wet) {
    S_.splash = w.t; S_.wet = [b.x, b.z];
    for (let i = 0; i < 12; i++) S_.boom(b.x + Math.cos(i * 0.52) * 1.2, 0, b.z + Math.sin(i * 0.52) * 1.2, 1.2, '#8fe4ff', 1);
  }
  const sa = S_.splash >= 0 ? w.t - S_.splash : 99;
  S_.rings.forEach((m, i) => { const a = sa - i * 0.3; m.visible = a > 0 && a < 1.8; if (m.visible) { m.position.set(S_.wet[0], 0.06, S_.wet[1]); m.scale.set(0.5 + a * 5, 0.5 + a * 5, 1 + 3 * Math.sin(clamp(a / 1.8) * Math.PI)); m.material.opacity = 0.9 * (1 - a / 1.8); } });
  const jolt = S_.splash >= 0 ? elastic(clamp(sa / 1.2)) : 0;
  if (S_.splash >= 0 && !S_.hop.t && sa > 0.05) S_.hop.t = w.t;
  // クジラの潮
  const wl = w.dk?.last?.id === 'whale' ? w.t - w.dk.last.t : 99;
  for (let i = 0; i < 70; i++) {
    const a = i < 40 && wl < 2 ? (wl * 1.6 - i / 40 * 0.9) : ((w.t * 0.7 + i / 30) % 1), big = i < 40 && wl < 2;
    const u = clamp(a), ang = i * 2.4;
    if (big) { O.position.set(-19.6 + u * 3.4 + Math.cos(ang) * u * 0.9, 0.9 + Math.sin(u * Math.PI * 0.62) * 5.5, -18.9 - u * 0.5 + Math.sin(ang) * u * 0.9); O.scale.setScalar(a > 0 && a < 1 ? 0.28 * (1 - u * 0.5) : 0); }
    else { O.position.set(-19.9 + Math.cos(ang) * u * 0.6, 1.1 + Math.sin(u * Math.PI) * 1.1, -18.8 + Math.sin(ang) * u * 0.6); O.scale.setScalar(i < 16 ? 0.1 * (1 - u) : 0); }
    O.rotation.set(0, 0, 0); O.updateMatrix(); S_.spout.setMatrixAt(i, O.matrix);
  }
  S_.spout.instanceMatrix.needsUpdate = true;

  // 空と日の色
  S_.room3.visible = S_.goal >= 0 && t - S_.goal > 0.5;
  const sun = SUN[S_.at]; env.sun.color.lerp(col.set(room > 0 ? '#ffb868' : sun[0]), 1 - Math.exp(-3 * dt)); env.sun.intensity += ((room > 0 ? 3.0 : sun[1]) - env.sun.intensity) * (1 - Math.exp(-3 * dt));
  // 低めの暖かい日と、控えた空の光。影が出て、向きが分かる
  env.sun.position.copy(sunTo.copy(DAY).lerp(ROOM, room));
  if (env.scene) env.scene.environmentIntensity = S_.at === 5 && !S_.room3.visible ? 0.36 : 0.46;
  kiji.follow(S_.room3.parent); kiji.foot(0, 0); kiji.light([-24, 26, 8], S_.room3.visible ? 1.25 : 1, S_.room3.visible ? 0.72 : 1);
  S_.lamps[0].intensity = S_.room3.visible ? 26 * room : 0; S_.lamps[1].intensity = S_.room3.visible ? 14 * room : 0;
  const night = S_.at === 5 ? (S_.goal >= 0 ? 1 - room : clamp((w.t - S_.grow) / 1.2)) : S_.at === 4 && w.dk?.fly?.id === 'whale' ? clamp(wl / 1.5) * 0.6 : 0;
  S_.dome.position.copy(S_.fixed.position).negate(); S_.stars.position.copy(S_.dome.position);
  S_.dome.material.opacity = night * 0.96; S_.stars.material.opacity = night; S_.dome.visible = S_.stars.visible = night > 0.01;
  env.haze.color.lerp(col.set(night > 0.3 ? '#2a3170' : ['#ffe6c4', '#dff2ff', '#fdeeda', '#e6e8fa', '#ffd2a4', '#2a3170'][S_.at]), 1 - Math.exp(-3 * dt));
  if (S_.at === 5) { env.haze.near = 14; env.haze.far = 60; }

  const wood = S_.room3.visible;
  if (cloudMat && cloudMat.userData.wood !== wood) { cloudMat.userData.wood = wood; cloudMat.map = wood ? FLOOR.main() : FLOOR.cloud(); cloudMat.emissiveIntensity = wood ? 0 : 0.08; cloudMat.bumpMap = wood ? null : FLOOR.cloud(); cloudMat.bumpScale = 3; cloudMat.needsUpdate = true; }

  // 子ども部屋。物がぽんぽん起き上がり、みんなが手を振る
  if (S_.room3.visible) {
    const a = t - S_.goal - 0.6;
    for (const o of S_.toys) {
      const p = a - o.d * 0.13 - (o.live ? 0.5 : 0), e = p > 0 ? elastic(clamp(p / 0.9)) : 0;
      O.position.set(o.x, o.y + (o.live && p > 0.9 ? Math.abs(Math.sin(t * 6 + o.i)) * 0.22 : 0), o.z); O.rotation.set(0, o.a, o.live && p > 0.9 ? Math.sin(t * 9 + o.i) * 0.18 : 0); O.scale.set(o.s, o.s * Math.max(0.08, e), o.s); O.updateMatrix(); o.m.setMatrixAt(o.i, O.matrix); o.m.instanceMatrix.needsUpdate = true;
    }
    if (a > 0.3 && !S_.said) { S_.said = true; S_.tag.material.map = textPic('ほんとうは 3cm でした'); S_.tag.material.needsUpdate = true; }
  } else S_.said = false;

  // 札はいつも左上
  const cam = env.camera, aspect = cam.aspect, final = S_.said;
  v.set(final ? 0 : aspect < 1 ? -0.55 : -0.74, final ? 0.66 : aspect < 1 ? 0.6 : 0.62, 0.5).unproject(cam); dir.copy(v).sub(cam.position).normalize();
  S_.tag.position.copy(cam.position).addScaledVector(dir, 10).sub(S_.fixed.position); S_.tag.quaternion.copy(cam.quaternion);
  const h = 2 * 10 * Math.tan(cam.fov * Math.PI / 360), pop = 1 + (k < 1 ? Math.sin(k * Math.PI) * 0.6 : 0), size = h * (final ? 0.34 : 0.19) * (aspect < 1 ? (final ? 0.75 : 0.72) : 1) * pop;
  S_.tag.scale.set(size, size, 1);
  S_.tag.visible = !(w.done && !S_.said);
}

// 当たる物
function mover(m, { anim }) {
  const mm = materials(), mt = mm[{ bean: 'waxy', sugar: 'sugar', hay: 'felt', well: 'stone', fountain: 'stone', cart: 'wood', train: 'tin', car: 'tin', rock: 'stone', balloon: 'glaze' }[m.skin] || 'toy'];
  const o = new THREE.Group(), add = (parts) => { const q = new THREE.Mesh(merge(parts), mt); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
  let spin = null;
  if (m.skin === 'bean') add([S(0.56, '#8a2f3a', 0, 0.28, 0, [1.15, 0.6, 0.9], 16, 10), S(0.12, '#ffe9c8', 0.2, 0.6, 0.1, [1.6, 0.4, 0.8])]);
  else if (m.skin === 'sugar') add([lumpy(Q(0.85, 0.6, 0.85, '#fbf7ee', 0, 0.3, 0, 0.09, [0, 0.4, 0], 5), 0.028, true), lumpy(Q(0.6, 0.1, 0.6, '#f2f4f8', 0, 0.63, 0, 0.04, [0, 0.4, 0], 3), 0.02, true)]);
  else if (m.skin === 'hay') spin = add([C(0.56, 0.56, 1.0, '#f2c23a', 0, 0, 0, 16, [0, 0, Math.PI / 2]), C(0.575, 0.575, 0.09, '#b8862a', 0, 0, 0, 16, [0, 0, Math.PI / 2]), C(0.3, 0.3, 1.04, '#e0a828', 0, 0, 0, 12, [0, 0, Math.PI / 2])]), spin.position.y = 0.56;
  else if (m.skin === 'well') add([C(0.62, 0.66, 0.5, '#a9a5b8', 0, 0.25, 0, 14), C(0.42, 0.42, 0.04, '#2a6fb0', 0, 0.51, 0, 14), B(0.08, 0.9, 0.08, '#8a5a34', -0.55, 0.75, 0), B(0.08, 0.9, 0.08, '#8a5a34', 0.55, 0.75, 0), part(new THREE.ConeGeometry(0.8, 0.45, 4), '#d8402a', [0, 1.4, 0], [0, Math.PI / 4, 0])]);
  else if (m.skin === 'fountain') add([C(0.88, 0.94, 0.34, '#d9d2e4', 0, 0.17, 0, 20), C(0.74, 0.74, 0.04, '#57c4ee', 0, 0.35, 0, 20), C(0.16, 0.2, 0.55, '#d9d2e4', 0, 0.55, 0, 10), C(0.36, 0.2, 0.16, '#d9d2e4', 0, 0.88, 0, 14), S(0.14, '#bfefff', 0, 1.1, 0, [1, 1.6, 1])]);
  else if (m.skin === 'cart') add([B(0.9, 0.34, 0.6, '#c2783c', 0, 0.45, 0), ...[-0.25, 0, 0.25].map((x) => S(0.18, '#ff5a2a', x, 0.68, 0, [1, 1, 1], 8, 6)), C(0.24, 0.24, 0.1, '#5a3416', 0, 0.24, 0.36, 12, [Math.PI / 2, 0, 0]), C(0.24, 0.24, 0.1, '#5a3416', 0, 0.24, -0.36, 12, [Math.PI / 2, 0, 0])]);
  else if (m.skin === 'train') add([B(0.56, 0.42, 0.9, '#ff3f3f', 0, 0.34, 0), B(0.58, 0.14, 0.7, '#bfe9ff', 0, 0.46, 0), B(0.5, 0.1, 0.86, '#ffffff', 0, 0.6, 0), ...[-0.28, 0.28].flatMap((z) => [-0.28, 0.28].map((x) => C(0.12, 0.12, 0.08, '#2a2a33', x, 0.12, z, 10, [0, 0, Math.PI / 2])))]);
  else if (m.skin === 'car') add([B(0.44, 0.24, 0.8, '#ffc814', 0, 0.22, 0), B(0.4, 0.2, 0.42, '#bfe9ff', 0, 0.44, -0.03), ...[-0.24, 0.24].flatMap((z) => [-0.23, 0.23].map((x) => C(0.11, 0.11, 0.08, '#2a2a33', x, 0.11, z, 10, [0, 0, Math.PI / 2])))]);
  else if (m.skin === 'rock') add([part(new THREE.DodecahedronGeometry(0.5), '#9a8c7c', [0, 0.36, 0]), part(new THREE.DodecahedronGeometry(0.26), '#b4a794', [0.28, 0.62, 0.1])]);
  else if (m.skin === 'balloon') add([S(0.48, '#ff5a7a', 0, 0.95, 0, [1, 1.15, 1], 16, 12), part(new THREE.ConeGeometry(0.1, 0.14, 8), '#ff5a7a', [0, 0.38, 0]), C(0.012, 0.012, 0.36, '#ffffff', 0, 0.18, 0, 4)]);
  else return null;
  anim.push((t, w) => {
    const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k);
    if (spin) spin.rotation.x = (m.pz) / 0.56;
  });
  return o;
}

// ゴール。月に見える、天井のまんまるランプ
function goal(G, { anim }) {
  const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  const tex = canvasTex(1024, (g, s) => {
    const u = rng(5); g.fillStyle = '#f7e08a'; g.fillRect(0, 0, s, s);
    // ちぎった紙を重ねて貼る。端の影と白い毛羽で、重なりが分かる
    for (let i = 0; i < 260; i++) {
      const x = u() * s, y = u() * s, w = 55 + u() * 90, h = 35 + u() * 55, a = u() * TAU, c = ['#fff1b0', '#f6dc80', '#fbe89c', '#edd072', '#fff6c8'][Math.floor(u() * 5)];
      const pts = Array.from({ length: 11 }, (_, k) => { const t = k / 11 * TAU, d = 0.8 + u() * 0.4; return [Math.cos(t) * w / 2 * d, Math.sin(t) * h / 2 * d]; });
      for (const o of [-s, 0, s]) {
        g.save(); g.translate(x + o, y); g.rotate(a); const path = () => { g.beginPath(); pts.forEach(([p, q], k) => (k ? g.lineTo(p, q) : g.moveTo(p, q))); g.closePath(); };
        g.save(); g.translate(3, 5); path(); g.fillStyle = 'rgba(150,100,20,.3)'; g.fill(); g.restore();
        path(); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(255,253,230,.7)'; g.lineWidth = 2.5; g.stroke(); g.restore();
      }
    }
    for (let i = 0; i < 30; i++) { const x = u() * s, y = s * 0.15 + u() * s * 0.7, q = 18 + u() * 46; const G = g.createRadialGradient(x + q * 0.3, y + q * 0.3, 0, x, y, q); G.addColorStop(0, 'rgba(214,158,40,.15)'); G.addColorStop(0.75, 'rgba(190,130,30,.55)'); G.addColorStop(1, 'rgba(255,250,210,.8)'); g.fillStyle = G; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.55, 40, 28), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 6, emissiveMap: tex, emissive: lin('#ffdc70'), emissiveIntensity: 0.18, roughness: 0.85 })); m.position.set(cx - 3.6, G.h + 1.7, cz - 2.2); o.add(m);
  const face = new THREE.Mesh(merge([S(0.13, '#5a3a20', 0.45, 0.25, 0), S(0.13, '#5a3a20', -0.1, 0.25, 0.5), part(new THREE.TorusGeometry(0.3, 0.05, 6, 16, Math.PI), '#5a3a20', [0.18, -0.18, 0.25], [0, Math.PI / 4, Math.PI])]), new THREE.MeshBasicMaterial({ vertexColors: true })); face.position.copy(m.position).add(new THREE.Vector3(1.05, 0, 1.05)); o.add(face);
  // 着く場所
  const pad = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1, 10, 48), new THREE.MeshStandardMaterial({ color: '#ffd23d', emissive: lin('#ffb020'), emissiveIntensity: 1.2 })); pad.rotation.x = Math.PI / 2; pad.position.set(cx, G.h + 0.06, cz); o.add(pad);
  let hit = null;
  anim.push((t, w) => {
    if (w.done && hit === null) hit = t; if (!w.done) hit = null;
    const a = hit === null ? 99 : t - hit, k = a < 1.5 ? Math.sin(a * 14) * Math.exp(-a * 3) : 0;
    // 子ども部屋では、月は小さな吊りランプになって上へ退く
    const up = hit === null ? 0 : clamp((a - 0.5) / 1.6), q = 1 - 0.45 * up;
    m.position.y = G.h + 1.7 + 1.6 * up; m.scale.set((1 + k * 0.14) * q, (1 - k * 0.14) * q, (1 + k * 0.14) * q); m.rotation.y = -Math.PI / 4; m.material.emissiveIntensity = hit === null ? 0.18 : 1.1; face.scale.setScalar(1 + k * 0.2);
  });
  return o;
}

function check(c, i, { anim }) {
  const o = new THREE.Group(), flag = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide });
  for (const [x, z] of [[c.x + 0.12, c.z + 0.12], [c.x + c.w - 0.12, c.z + c.d - 0.12]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), flag); pole.position.set(x, c.h + 0.3, z); o.add(pole);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), flag); f.position.set(x + 0.13, c.h + 0.48, z - 0.13); f.rotation.y = Math.PI / 4; o.add(f);
    anim.push((t) => { f.rotation.y = Math.PI / 4 + Math.sin(t * 5 + x) * 0.25; });
  }
  anim.push((t, w) => { flag.color.set(w.checkIndex >= i ? '#ffd23d' : '#ff5a4c'); });
  return o;
}

export default {
  ground: -3, dust: [0.1, 0.03, '#fff6d8'],
  floor: { main: ['#ffffff', '#f7f2ea'], lawn: ['#ffffff', '#f2f8ec'], court: ['#ffffff', '#f6f2ee'], table: ['#ffffff', '#f4ece4'], fair: ['#ffffff', '#f2f2f8'], station: ['#ffffff', '#f6f0e8'], tower: ['#ffffff', '#eef6f4'], cloud: ['#ffffff', '#f4f6ff'] },
  rail: { color: '#e8ac30', roughness: 0.22, metalness: 0.45, clearcoat: 1 }, trim: null,
  skirt: (w) => (w.cell.mat === 'cloud' ? 0.5 : w.cell.mat === 'table' ? 0.25 : 0.7),
  mat(name) {
    const map = (FLOOR[name] || FLOOR.main)();
    const m = phys({ map, vertexColors: true, roughness: name === 'main' || name === 'table' ? 0.34 : name === 'cloud' || name === 'lawn' || name === 'tower' ? 0.95 : 0.78, clearcoat: name === 'main' || name === 'table' ? 0.45 : 0, emissive: lin(name === 'cloud' ? '#5a68b0' : '#000000'), emissiveIntensity: 0.2 });
    const K = { main: ['bone', { scale: 0.5, tone: 0.06, bump: 0.2, dirt: '#8a5428' }], table: ['bone', { scale: 0.5, tone: 0.08, bump: 0.2, dirt: '#6a3818' }], lawn: ['velvet', { scale: 1.2, tone: 0.14, bump: 1.4, dirt: '#386018' }], court: ['stone', { scale: 0.6, tone: 0.1, bump: 0.5, dirt: '#9a7450' }], fair: ['plaster', { scale: 0.8, tone: 0.08, bump: 0.7, dirt: '#9a6c44' }], station: ['velvet', { scale: 1.2, tone: 0.1, bump: 1.1, dirt: '#6a3020' }], tower: ['cloth', { scale: 0.9, tone: 0.1, bump: 1.1, dirt: '#386850' }], cloud: ['velvet', { scale: 0.5, tone: 0.08, bump: 0.8, dirt: '#8088c8' }] }[name];
    if (K) kiji.on(m, ...K);
    if (name === 'cloud') cloudMat = m;
    return m;
  },
  side(name) { return kiji[name === 'court' || name === 'station' ? 'stone' : name === 'cloud' ? 'velvet' : 'wood']({ main: '#9a6030', lawn: '#7a4c28', court: '#96745c', table: '#6a3c1c', fair: '#5a5468', station: '#8a6a4a', tower: '#76846c', cloud: '#b4bef0' }[name] || '#9a6030', { side: THREE.DoubleSide, tone: 0.6 }); },
  mover, goal, check,
  sky(g, W, H) {
    const G = g.createLinearGradient(0, 0, W * 0.5, H); G.addColorStop(0, '#f6dcae'); G.addColorStop(0.3, '#b9cbd8'); G.addColorStop(0.7, '#5c86b4'); G.addColorStop(1, '#3c5480'); g.fillStyle = G; g.fillRect(0, 0, W, H);
    // 遠くの部屋の灯りのぼけ
    const u = rng(31); for (let i = 0; i < 70; i++) { const x = u() * W, y = u() * H, q = W * (0.012 + u() * 0.05), R = g.createRadialGradient(x, y, 0, x, y, q), c = ['255,226,160', '255,190,170', '200,230,255'][i % 3]; R.addColorStop(0, `rgba(${c},.42)`); R.addColorStop(0.75, `rgba(${c},.3)`); R.addColorStop(1, `rgba(${c},0)`); g.fillStyle = R; g.fillRect(x - q, y - q, q * 2, q * 2); }
  },
  build, mood, rails,
};
