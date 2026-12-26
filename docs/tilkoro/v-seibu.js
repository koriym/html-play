// 西部の町の見た目。赤い縞の谷に、板張りの町と暮らしを組み木のおもちゃで置く
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const R = rng(1887);

// 道の点と、そのまわりの谷底の高さ
const PATH = [[2, 1.5, 16, 13.1], [6, 1.5, 16, 13.1], [10, 1.5, 16, 13.1], [13, 1.5, 16, 14], [16, 1.5, 16, 15], [19, 1.5, 16, 15.4], [22, 2, 16, 15.4], [22, 6, 16, 14], [22, 10, 15, 11], [22, 15, 14, 13.4], [22, 19.5, 14, 13.4], [18, 17, 14, 13.4], [18, 23, 14, 13.4], [26, 17, 14, 12.6], [26, 23, 14, 12.6], [30, 21.5, 13.2, 11], [33, 21.2, 12.4, 11.4], [35, 21, 12.4, 11.4], [39, 21.2, 12, 8], [43, 21.5, 8.4, 5], [46, 24, 5.4, 2.8], [47, 30, 6, 2.8], [47.5, 34, 4.3, 2.6], [52, 36, 4, 3], [54.5, 36, 4, 3.2], [54.5, 40, 4, 2.9], [54, 45, 3.7, 2.8], [54, 50, 3.6, 2.8], [55, 56, 3.6, 2.8], [55, 61, 3.6, 3.2], [55, 66, 3.6, 3.2], [55, 70, 3.6, 3.2]];
const near = (x, z) => {
  let d = 1e9, s = 0, w = 0;
  for (const [px, pz, , g] of PATH) { const q = Math.hypot(x - px, z - pz); d = Math.min(d, q); const k = 1 / (q * q * q + 0.5); s += g * k; w += k; }
  return [d, s / w];
};
// 道を奥へ隠さない高さの上限。カメラは (+x,+z) の上から見ている
const limit = (x, z, rad = 0) => {
  let top = 1e9;
  for (const [px, pz, py] of PATH) {
    const s = ((px - x) + (pz - z)) / Math.SQRT2, side = Math.abs((x - px) - (z - pz)) / Math.SQRT2;
    if (s < 0 && side < rad + 2.2) top = Math.min(top, py - 0.6 + Math.max(0, -s - rad) * 0.66);
  }
  return top;
};
const noise = (x, z) => Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.11) + 0.5 * Math.sin(x * 0.83 + z * 0.61);
const ground = (x, z) => {
  const [d, g] = near(x, z);
  let h = g + noise(x, z) * 0.28 * ease(1, 4, d) - 0.15;
  // 道から離れた奥は段々の崖になる
  const far = ease(7, 13, d + noise(z, x) * 2.5);
  if (far) { const up = far * (7 + 4 * noise(x * 0.5, z * 0.5)); h += Math.floor(up / 1.7) * 1.7 + 1.7 * ease(0.62, 1, (up / 1.7) % 1); }
  return Math.min(h, limit(x, z, 0.4));
};

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size)), srgb));
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const x = r() * s, y = r() * s, w = a + r() * (b - a); for (const ox of [0, -s, s]) { g.beginPath(); g.ellipse(x + ox, y, w, w * 0.7, r() * 3, 0, TAU); g.fill(); } } };
const P = {
  plank: () => pic('plank', 512, (g, s, r) => {
    for (let i = 0; i < 8; i++) {
      const y = i * s / 8; g.fillStyle = `hsl(${24 + r() * 10},${38 + r() * 14}%,${66 + r() * 16}%)`; g.fillRect(0, y, s, s / 8);
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(90,48,24,${0.08 + r() * 0.2})`; g.fillRect(r() * s, y + r() * s / 8, 20 + r() * 150, 1 + r() * 2); }
      g.fillStyle = 'rgba(60,28,14,.75)'; g.fillRect(0, y, s, 3); g.fillStyle = 'rgba(255,240,214,.5)'; g.fillRect(0, y + 3, s, 2);
      const j = r() * s; g.fillStyle = 'rgba(60,28,14,.7)'; g.fillRect(j, y, 3, s / 8);
      for (const x of [j - 10, j + 12]) { g.beginPath(); g.arc(x, y + 18, 3, 0, TAU); g.arc(x, y + 48, 3, 0, TAU); g.fill(); }
    }
  }),
  dirt: () => pic('dirt', 512, (g, s, r) => {
    g.fillStyle = '#d9c4a8'; g.fillRect(0, 0, s, s);
    speck(g, s, r, 700, ['#c4a888', '#eedcc0', '#b89878', '#e4ccaa'], 2, 14);
    speck(g, s, r, 160, ['#8a6a52', '#f8ead0', '#a88468'], 2, 6);
    g.strokeStyle = 'rgba(110,76,52,.45)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 30; g.lineTo(x, y); } g.stroke(); }
  }),
  stone: () => pic('stone', 512, (g, s, r) => {
    g.fillStyle = '#8c7a74'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = (i + (j & 1) * 0.5) * 64 + r() * 8, y = j * 64 + r() * 6; g.fillStyle = `hsl(${12 + r() * 20},${10 + r() * 14}%,${62 + r() * 24}%)`; for (const ox of [0, -s]) { g.beginPath(); g.roundRect(x + ox + 3, y + 3, 56, 54, 16); g.fill(); } }
    speck(g, s, r, 300, ['rgba(60,40,40,.3)', 'rgba(255,235,220,.3)'], 1, 5);
  }),
  grass: () => pic('grass', 512, (g, s, r) => {
    g.fillStyle = '#e4dcb8'; g.fillRect(0, 0, s, s);
    speck(g, s, r, 260, ['#b0cc7c', '#c8d490', '#9cbc6c', '#f0e0bc'], 6, 30);
    for (let i = 0; i < 2600; i++) { const x = r() * s, y = r() * s; g.strokeStyle = ['#64883c', '#a8c468', '#7c9c48', '#d8d488'][i % 4]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y - 4 - r() * 9); g.stroke(); }
    speck(g, s, r, 90, ['#fff4d8', '#ffc4d8', '#c8b0ff'], 2, 4);
  }),
  strata: () => pic('strata', 512, (g, s, r) => {
    g.fillStyle = '#eee0d4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 7; i++) { g.fillStyle = r() < 0.5 ? 'rgba(170,96,70,.14)' : 'rgba(255,248,236,.35)'; g.fillRect(0, r() * s, s, 14 + r() * 40); }
    let y = 0; while (y < s) { const a = r() * 6; g.strokeStyle = r() < 0.7 ? `rgba(120,56,44,${0.16 + r() * 0.36})` : 'rgba(255,250,240,.7)'; g.lineWidth = 0.8 + r() * r() * 4; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + a) * 3 + Math.sin(x / s * TAU * 5 + a * 2) * 1.5); g.stroke(); y += 4 + r() * r() * 34; }
    speck(g, s, r, 260, ['rgba(110,60,50,.14)', 'rgba(255,240,226,.3)'], 3, 14);
  }),
  sand: () => pic('sand', 512, (g, s, r) => {
    g.fillStyle = '#e9ddcb'; g.fillRect(0, 0, s, s);
    speck(g, s, r, 240, ['rgba(214,190,166,.5)', 'rgba(255,246,230,.55)', 'rgba(190,160,140,.3)'], 10, 36);
    for (let k = 0; k < 40; k++) { g.strokeStyle = k & 1 ? 'rgba(255,248,232,.7)' : 'rgba(150,116,92,.22)'; g.lineWidth = 2 + r() * 2; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 24, y - 9 - r() * 6, x + 50 + r() * 30, y + r() * 6); g.stroke(); }
    speck(g, s, r, 900, ['#a88468', '#fff4e0', '#c8a888'], 1, 3);
    speck(g, s, r, 50, ['#9a7a6a', '#cdb6a0', '#fff6e6'], 4, 9);
  }),
};

const M = {
  matte: () => once('m-matte', () => phys({ vertexColors: true, roughness: 0.82 })),
  wood: () => once('m-wood', () => phys({ map: P.plank(), vertexColors: true, roughness: 0.66, bumpMap: P.plank(), bumpScale: 1.4 })),
  rock: () => once('m-rock', () => phys({ map: P.strata(), bumpMap: P.strata(), bumpScale: 3, vertexColors: true, roughness: 0.88 })),
  metal: () => once('m-metal', () => phys({ vertexColors: true, metalness: 0.8, roughness: 0.34 })),
  glow: () => once('m-glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
  far: () => M.rock(),
  flat: () => once('m-flat', () => phys({ vertexColors: true, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
  ground: () => once('m-ground', () => phys({ map: P.sand(), vertexColors: true, roughness: 0.92 })),
};

// ───── 形の小道具。色を頂点に焼いて、材質ごとに 1 つにまとめる
const O = new THREE.Object3D(), C = new THREE.Color();
const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return g.applyMatrix4(O.matrix); };
class Kit {
  constructor() { this.bins = {}; }
  add(bin, geom, color, p, r, s) {
    const g = geom.index ? geom.toNonIndexed() : geom;
    if (p) xf(g, p, r, s);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    C.set(color);
    if (bin === 'glow') C.multiplyScalar(1.7);
    for (let i = 0; i < n; i++) C.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.clearGroups(); g.morphAttributes = {};
    (this.bins[bin] ||= []).push(g); return g;
  }
  box(bin, c, w, h, d, p, r) { return this.add(bin, new THREE.BoxGeometry(w, h, d), c, p, r); }
  soft(bin, c, w, h, d, p, r, rad) { return this.add(bin, new RoundedBoxGeometry(w, h, d, 1, rad ?? Math.min(w, h, d) * 0.22), c, p, r); }
  cyl(bin, c, r0, r1, h, p, r, k = 12) { return this.add(bin, new THREE.CylinderGeometry(r0, r1, h, k), c, p, r); }
  ball(bin, c, rad, p, s, a = rad < 0.09 ? 6 : rad < 0.2 ? 9 : 12, b = rad < 0.09 ? 4 : rad < 0.2 ? 6 : 9) { return this.add(bin, new THREE.SphereGeometry(rad, a, b), c, p, [0, 0, 0], s); }
  torus(bin, c, rad, t, p, r, k = 20, arc = TAU) { return this.add(bin, new THREE.TorusGeometry(rad, t, 6, k, arc), c, p, r); }
  cone(bin, c, rad, h, p, r, k = 12) { return this.add(bin, new THREE.ConeGeometry(rad, h, k, 1, k < 5), c, p, r); }
  lathe(bin, c, pts, p, k = 16, s) { return this.add(bin, new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), k), c, p, [0, 0, 0], s); }
  tube(bin, c, pts, rad, seg = 20, k = 6) { return this.add(bin, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V3(...q))), seg, rad, k), c); }
  // 棒を 2 点の間に渡す
  bar(bin, c, a, b, t = 0.1) {
    const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.BoxGeometry(t, d.length(), t), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
    g.applyQuaternion(q); return this.add(bin, g, c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
  }
  group(mats = M) {
    const o = new THREE.Group();
    for (const [k, list] of Object.entries(this.bins)) { const m = new THREE.Mesh(mergeGeometries(list), mats[k]()); m.castShadow = !['glow', 'far', 'flat'].includes(k); m.receiveShadow = k !== 'glow'; o.add(m); }
    return o;
  }
}

// ───── 岩。遠くの平らな台地、中くらいの塔、近くの崩れた石。奥ほど青紫に淡い
const VIOLET = new THREE.Color('#9c94d0');
const rockPaint = (K, bin, g, seed) => {
  const n = g.index ? g.toNonIndexed() : g, Q = n.attributes.position, col = new Float32Array(Q.count * 3);
  const PAL = ['#b06450', '#c8866a', '#d89c7c', '#a8584c', '#e4b898', '#bc745c'];
  for (let i = 0; i < Q.count; i++) {
    const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), v = y * 0.55 + noise(x * 0.7, z * 0.7) * 0.7 + seed * 0.37, k = Math.floor(v), u = v - k;
    C.set(PAL[((k % 6) + 6) % 6]).lerp(new THREE.Color(PAL[(((k + 1) % 6) + 6) % 6]), ease(0.3, 1, u));
    C.lerp(VIOLET, ease(6, 24, near(x, z)[0]) * 0.85).toArray(col, i * 3);
  }
  n.setAttribute('color', new THREE.BufferAttribute(col, 3));
  (K.bins[bin] ||= []).push(n);
};
const rock = (K, x, z, rad, top, seed, mesa) => {
  const base = ground(x, z) - 1.2, h = top - base; if (h < 1.5) return;
  const r = rng(seed), seg = mesa ? 18 : 12, rows = mesa ? 8 : Math.round(clamp(h * 1.4, 9, 16)), a0 = r() * 9, a1 = r() * 9, neck = 0.35 + r() * 0.3, cap = 0.66 + r() * 0.14;
  const pts = [];
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, start = mesa ? 0.78 : 0.82, round = u > start ? Math.sqrt(Math.max(0, 1 - ((u - start) / (1 - start)) ** 2)) : 1;
    const body = mesa ? 1.35 - 0.45 * ease(0, 0.4, u) + 0.06 * Math.sin(u * 14 + a0)
      : 1.3 - 0.62 * ease(0, neck, u) + 0.3 * Math.exp(-(((u - cap) / 0.13) ** 2)) + 0.05 * Math.sin(u * 17 + a0);
    pts.push(new THREE.Vector2(Math.max(0.02, rad * body * (0.94 + r() * 0.12) * (mesa ? 0.6 + 0.4 * round : 0.25 + 0.75 * round)), h * u));
  }
  pts.push(new THREE.Vector2(0.01, h * (mesa ? 1.01 : 1.02)));
  const g = new THREE.LatheGeometry(pts, seg), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) { const px = A.getX(i), pz = A.getZ(i), a = Math.atan2(pz, px), k = 1 + 0.14 * Math.sin(a * 2 + a1) + 0.07 * Math.sin(a * 3 + a0 + A.getY(i) * 0.5); A.setX(i, px * k * (mesa ? 1.5 : 1)); A.setZ(i, pz * k); }
  g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(rad)), (A.getY(i) + base) / (mesa ? 9 : 5));
  xf(g, [x, base, z], [0, mesa ? -0.78 + r() * 0.3 : r() * 6, 0]);
  rockPaint(K, mesa ? 'far' : 'rock', g, seed % 7);
};
const boulder = (K, x, z, s, seed) => {
  const r = rng(seed), g = new THREE.SphereGeometry(s, 8, 6), A = g.attributes.position, a = r() * 9;
  for (let i = 0; i < A.count; i++) { const px = A.getX(i), py = A.getY(i), pz = A.getZ(i), k = 1 + 0.22 * Math.sin(px * 3.1 / s + a) * Math.cos(pz * 2.7 / s + a * 2) + 0.1 * Math.sin(py * 5 / s + a); A.setXYZ(i, px * k * 1.2, Math.max(-0.35 * s, py * k * 0.75), pz * k); }
  g.computeVertexNormals();
  xf(g, [x, ground(x, z) + s * 0.2, z], [(r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5]);
  rockPaint(K, 'far', g, seed % 5);
};

// ───── 町の部品
const WOOD = '#d8a878', DARK = '#7a4a30', CREAM = '#f6e6c8', TEAL = '#4a9a94', RED = '#c0503a', MUSTARD = '#e0a838', NAVY = '#3a4a78', ROSE = '#e8948a';
// 板張りの正面を持つ家。正面は +z を向く
const house = (K, x, y, z, w, h, d, wall, trim, o = {}) => {
  K.box('wood', wall, w, h, d, [x, y + h / 2, z]);
  K.box('wood', trim, w + 0.25, 0.22, 0.2, [x, y + h, z + d / 2]);
  if (o.false !== false) { K.box('wood', wall, w, 0.7, 0.16, [x, y + h + 0.35, z + d / 2 - 0.08]); K.cyl('wood', trim, w * 0.22, w * 0.22, 0.16, [x, y + h + 0.7, z + d / 2 - 0.08], [Math.PI / 2, 0, 0], 18); }
  K.box('wood', trim, w + 0.3, 0.12, 1.0, [x, y + 1.55, z + d / 2 + 0.4], [0.22, 0, 0]);
  for (const s of [-1, 1]) K.cyl('wood', DARK, 0.05, 0.06, 1.5, [x + s * w / 2, y + 0.75, z + d / 2 + 0.82]);
  for (const s of o.win ?? [-1, 1]) {
    const wx = x + s * w * 0.28;
    K.box('matte', trim, 0.64, 0.78, 0.08, [wx, y + 0.84, z + d / 2 + 0.02]);
    K.box('glow', o.lit ?? '#c89050', 0.5, 0.62, 0.04, [wx, y + 0.84, z + d / 2 + 0.06]);
    K.box('matte', DARK, 0.05, 0.62, 0.03, [wx, y + 0.84, z + d / 2 + 0.09]); K.box('matte', DARK, 0.5, 0.05, 0.03, [wx, y + 0.86, z + d / 2 + 0.09]);
  }
  if (o.sign) { K.soft('matte', trim, w * 0.72, 0.46, 0.1, [x, y + 1.98, z + d / 2 + 0.06]); o.sign(x, y + 1.98, z + d / 2 + 0.13); }
};
// こけし風の町の人
const person = (K, x, y, z, coat, hat, yaw = 0, o = {}) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  K.lathe('matte', coat, [[0.01, 0], [0.24, 0], [0.26, 0.08], [0.17, 0.5], [0.1, 0.6], [0.01, 0.62]], [x, y, z], 14);
  K.ball('matte', '#f0c8a0', 0.17, at(0, 0.74, 0));
  for (const q of [-1, 1]) { K.ball('matte', '#3a2418', 0.022, at(q * 0.06, 0.76, 0.158)); K.ball('matte', '#f0c8a0', 0.06, at(q * 0.22, o.up ? 0.56 : 0.32, o.up ? 0.12 : 0.06)); }
  K.cyl('matte', hat, 0.24, 0.24, 0.035, [x, y + 0.87, z]); K.cyl('matte', hat, 0.1, 0.14, 0.16, [x, y + 0.96, z]);
};
const barrel = (K, x, y, z, rad = 0.3, h = 0.6) => {
  K.lathe('wood', '#c08050', [[0.01, 0], [rad * 0.82, 0], [rad, h * 0.5], [rad * 0.82, h], [0.01, h]], [x, y, z], 16);
  for (const k of [0.16, 0.84]) K.torus('metal', '#6a6460', rad * 0.89, 0.022, [x, y + h * k, z], [Math.PI / 2, 0, 0], 18);
};
const crate = (K, x, y, z, s, yaw = 0) => { K.soft('wood', '#c89860', s, s, s, [x, y + s / 2, z], [0, yaw, 0]); K.box('wood', DARK, s * 1.04, 0.05, s * 1.04, [x, y + s * 0.82, z], [0, yaw, 0]); };
const cactus = (K, x, z, h, y = ground(x, z)) => {
  const G = '#5a9a58';
  K.add('matte', new THREE.CapsuleGeometry(0.19, h, 4, 10), G, [x, y + h / 2 + 0.1, z]);
  for (const [s, k] of [[1, 0.55], [-1, 0.38]]) { K.tube('matte', G, [[x, y + h * k, z], [x + s * 0.34, y + h * k, z], [x + s * 0.42, y + h * k + 0.25, z], [x + s * 0.42, y + h * k + 0.55, z]], 0.11, 10, 8); K.ball('matte', G, 0.11, [x + s * 0.42, y + h * k + 0.55, z]); }
  return y + h + 0.3;
};
const grassTuft = (K, x, y, z, s, col) => { for (let i = 0; i < 5; i++) { const a = i * 1.26 + x; K.cone('matte', col, 0.045 * s, 0.4 * s, [x + Math.cos(a) * 0.09 * s, y + 0.18 * s, z + Math.sin(a) * 0.09 * s], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4], 4); } };

// 馬。足は別の組にして駆けさせる
const horse = (coat, mane) => {
  const g = new THREE.Group(), K = new Kit();
  K.add('matte', new THREE.CapsuleGeometry(0.3, 0.6, 5, 12), coat, [0, 0.86, 0], [0, 0, Math.PI / 2]);
  K.tube('matte', coat, [[0.34, 0.95, 0], [0.56, 1.22, 0], [0.66, 1.46, 0]], 0.15, 8, 10);
  K.add('matte', new THREE.CapsuleGeometry(0.13, 0.26, 4, 10), coat, [0.8, 1.47, 0], [0, 0, 1.15]);
  K.ball('matte', mane, 0.085, [0.98, 1.39, 0]);
  for (const s of [-1, 1]) { K.cone('matte', coat, 0.05, 0.17, [0.66, 1.68, s * 0.08], [s * 0.25, 0, 0], 6); K.ball('matte', '#1c1410', 0.028, [0.78, 1.53, s * 0.125]); }
  K.tube('matte', mane, [[0.64, 1.64, 0], [0.5, 1.46, 0], [0.34, 1.2, 0]], 0.075, 8, 6);
  K.tube('matte', mane, [[-0.56, 0.98, 0], [-0.82, 0.86, 0], [-0.9, 0.5, 0]], 0.08, 8, 6);
  g.add(K.group());
  const L = new Kit(); L.cyl('matte', coat, 0.085, 0.055, 0.56, [0, -0.28, 0]); L.cyl('matte', '#2c2018', 0.075, 0.085, 0.11, [0, -0.58, 0]);
  const proto = L.group(), legs = [[0.34, 0.16], [0.34, -0.16], [-0.34, 0.16], [-0.34, -0.16]].map(([x, z]) => { const l = proto.clone(); l.position.set(x, 0.68, z); g.add(l); return l; });
  g.userData.gallop = (t, k = 1) => legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 9 + [0, 0.7, 3.1, 3.8][i]) * 0.65 * k; });
  return g;
};

// ───── 町と谷を組む
const clock = { value: 0 };
function build(kit, self) {
  const { group, anim, world, L } = kit, K = new Kit(), N = self.nodes, level = world.level;
  const fxMesh = (g, m) => { const o = new THREE.Mesh(g, m); o.userData.fx = true; return o; };

  // 地面
  {
    const X0 = -26, X1 = 84, Z0 = -30, Z1 = 100, step = 1.25, nx = Math.round((X1 - X0) / step), nz = Math.round((Z1 - Z0) / step);
    const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz), A = g.attributes.position, col = new Float32Array(A.count * 3), uv = g.attributes.uv;
    for (let i = 0; i < A.count; i++) { const x = A.getX(i) + (X0 + X1) / 2, z = -A.getY(i) + (Z0 + Z1) / 2; A.setXYZ(i, x, ground(x, z), z); uv.setXY(i, x / 5, z / 5); }
    g.computeVertexNormals();
    const Nn = g.attributes.normal, c2 = new THREE.Color(), BANDS = ['#a8604c', '#cc8c6c', '#eec4a0', '#b87464', '#f8e2c4'];
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i), y = A.getY(i), z = A.getZ(i), flat = ease(0.62, 0.92, Nn.getY(i)), k = Math.floor((y + noise(x, z) * 0.25) * 1.35);
      C.set(BANDS[((k % 5) + 5) % 5]); c2.set('#e6c4a0').lerp(new THREE.Color('#cc9c80'), ease(-0.6, 0.9, noise(x * 1.7, z * 1.7)));
      if (noise(x * 0.6 + 9, z * 0.6) > 0.72) c2.lerp(new THREE.Color('#a4a47c'), 0.75);
      // 花の町のまわりは草が戻っている
      const green = ease(55, 62, z) * ease(30, 44, x) * ease(-0.4, 0.7, noise(x * 0.9, z * 0.9) + 0.4);
      c2.lerp(new THREE.Color('#94a85c'), green);
      C.lerp(c2, flat).multiplyScalar(0.86 + 0.24 * ease(-0.9, 0.9, noise(x * 0.34 + 3, z * 0.34))).lerp(VIOLET, ease(9, 26, near(x, z)[0]) * 0.6).toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const o = new THREE.Mesh(g, M.ground()); o.receiveShadow = true; group.add(o);
  }

  // わだち、水たまりの跡、草の群れ
  {
    const flatGeo = (verts, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.computeVertexNormals(); K.add('flat', g, color); };
    const P3 = (x, z, up) => [x, ground(x, z) + up, z];
    const stripe = (pts, w, color) => {
      const path = [];
      for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6); for (let j = 0; j < n; j++) path.push([mix(ax, bx, j / n), mix(az, bz, j / n)]); }
      path.push(pts[pts.length - 1]);
      const v = [];
      for (let i = 0; i < path.length - 1; i++) {
        const [ax, az] = path[i], [bx, bz] = path[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / l * w, oz = (bx - ax) / l * w;
        const a = P3(ax + ox, az + oz, 0.1), b = P3(ax - ox, az - oz, 0.1), c = P3(bx + ox, bz + oz, 0.1), d = P3(bx - ox, bz - oz, 0.1);
        v.push(...a, ...c, ...b, ...b, ...c, ...d);
      }
      flatGeo(v, color);
    };
    const pool = (x, z, rx, rz, color, up) => { const v = [], n = 12, ring = (i) => { const a = i / n * TAU, k = 1 + 0.25 * Math.sin(a * 3 + x); return P3(x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k, up); }; for (let i = 0; i < n; i++) v.push(...P3(x, z, up), ...ring(i + 1), ...ring(i)); flatGeo(v, color); };
    for (const o of [0, 0.9]) {
      stripe([[-6, 4 + o], [3, 3.9 + o], [8, 4.4 + o], [14, 4 + o], [19, 4.3 + o], [23, 7.4 + o], [30, 9 + o], [38, 10 + o]], 0.13, '#a06c56');
      stripe([[58.4 + o, 36], [59 + o, 43], [57.6 + o, 50], [59.6 + o, 57], [63 + o, 64]], 0.14, '#94684c');
      stripe([[28, 29 + o], [36, 31 + o], [42, 37 + o], [46, 47 + o], [45, 58 + o]], 0.13, '#98705c');
    }
    const r = rng(311);
    for (let i = 0, n = 0; i < 900 && n < 34; i++) {
      const x = -6 + r() * 74, z = -8 + r() * 86, [d] = near(x, z); if (d < 2.8 || d > 11) continue;
      n++; const s = 0.6 + r() * 1.3;
      if (n % 3) { pool(x, z, s * 1.12, s * 0.72, '#d0ac90', 0.07); pool(x, z, s, s * 0.62, n % 2 ? '#a48078' : '#b08c76', 0.1); }
      else for (let k = 0; k < 9; k++) { const gx = x + (r() - 0.5) * s * 2.2, gz = z + (r() - 0.5) * s * 2.2; grassTuft(K, gx, ground(gx, gz), gz, 0.8 + r() * 0.7, ['#8c9c58', '#a8a860', '#748c50'][n % 9 / 3 | 0]); }
    }
  }

  // 岩の柱。奥と左右に、道を隠さない高さで
  {
    const spots = [];
    const town = (x, z) => x > -4 && x < 27 && z > -6.5 && z < 10.5;
    const free = (x, z, rad) => !town(x, z) && !spots.some(([a, b, c]) => Math.hypot(a - x, b - z) < (c + rad) * 1.2);
    // 遠くの平らな台地
    for (let i = 0; i < 1500 && spots.length < 14; i++) {
      const x = -24 + R() * 104, z = -28 + R() * 122, [d] = near(x, z), rad = 2.6 + R() * 2.2;
      if (d < 15 || d > 30 || !free(x, z, rad * 1.5)) continue;
      spots.push([x, z, rad * 1.5]); rock(K, x, z, rad, Math.min(ground(x, z) + 3 + R() * 5, limit(x, z, rad * 2)), i + 3, true);
    }
    // 中くらいの塔
    for (let i = 0; i < 2400 && spots.length < 46; i++) {
      const x = -20 + R() * 96, z = -22 + R() * 112, [d] = near(x, z), rad = 0.6 + R() * R() * 1.8;
      if (d < rad * 1.5 + 4.4 || d > 16 || !free(x, z, rad)) continue;
      spots.push([x, z, rad]); rock(K, x, z, rad, Math.min(ground(x, z) + rad * (2 + R() * 2.8), limit(x, z, rad * 1.4)), i + 3);
    }
    // 近くの崩れた石
    for (let i = 0, n = 0; i < 2000 && n < 46; i++) {
      const x = -8 + R() * 76, z = -9 + R() * 90, [d] = near(x, z); if (d < 3.4 || d > 10 || !free(x, z, 0.8)) continue;
      n++; const s = 0.35 + R() * 0.55;
      boulder(K, x, z, Math.min(s, Math.max(0.2, limit(x, z, 1) - ground(x, z))), i + 11);
      for (let k = 0; k < 2; k++) boulder(K, x + (R() - 0.5) * 2.4, z + (R() - 0.5) * 2.4, s * (0.25 + R() * 0.3), i * 3 + k);
    }
    // 見せ場の近くの大岩
    for (const [x, z, rad, h] of [[-4, -5, 2.6, 22], [2, -8, 1.6, 20.5], [6.5, -6.5, 1.1, 18.5], [27, -6, 2.4, 22], [31, -2, 1.3, 19.5], [11, 17, 2.2, 19], [8, 22, 1.4, 16.5], [37, 12, 2.3, 17], [42.5, 16.5, 1.7, 14.5], [40, 27, 2.2, 10.5], [41.5, 32.5, 1.6, 8.5], [44.5, 17.5, 1.2, 12], [46, 45, 1.8, 8], [45.5, 57, 1.5, 7], [62, 33, 1.6, 7], [43, 68, 2.4, 10]]) rock(K, x, z, rad, Math.min(h, limit(x, z, rad)), Math.round(x * 31 + z));
    // 小石と枯れ草
    const Q = new Kit();
    for (let i = 0; i < 360; i++) {
      const x = -6 + R() * 74, z = -8 + R() * 86, [d] = near(x, z); if (d < 2 || d > 13 || (x < 24 && x > -1 && z > -1.5 && z < 9)) continue;
      const y = ground(x, z);
      if (i % 3 === 0) Q.add('matte', new THREE.SphereGeometry(0.08 + R() * R() * 0.3, 6, 4), ['#c06a48', '#a44c34', '#d89068'][i % 9 / 3 | 0], [x, y, z], [0, R() * 6, 0], [1.3, 0.6, 1]);
      else grassTuft(Q, x, y, z, 0.7 + R() * 0.8, z > 58 ? '#8ca850' : ['#c8a858', '#b0a060', '#98945c'][i % 3]);
    }
    const low = Q.group(); low.children.forEach((m) => { m.castShadow = false; }); group.add(low);
    for (const [x, z, h] of [[-2.5, -3.5, 1.3], [-3, 7, 1.8], [21.5, 9.6, 1.2], [27.5, 9, 1.5], [12, 25, 1.6], [33, 29, 1.1], [58, 43, 1.4], [49, 48, 1.0], [61, 52, 1.7], [29.5, -4.5, 1.6]]) cactus(K, x, z, h);
  }

  // 板張りの通り。高床の桟道の下に杭
  for (let x = 11.3; x <= 20; x += 1.74) for (const z of [0.15, 2.85]) { K.cyl('wood', DARK, 0.11, 0.14, 2.9, [x, 14.25, z]); if (x < 19) K.bar('wood', '#94603c', [x, 14.2, z], [x + 1.74, 15.5, z], 0.08); }
  K.box('wood', DARK, 9, 0.2, 0.14, [15.5, 15.55, 3.02]);
  // 馬車の道のわだちと柵
  for (const z of [0.55, 2.45]) K.box('matte', '#b06c48', 11, 0.04, 0.2, [6, 13.14, z]);
  for (let x = -1; x < 11; x += 1.6) { K.cyl('wood', DARK, 0.06, 0.07, 0.7, [x, 13.45, -0.9]); K.bar('wood', WOOD, [x, 13.65, -0.9], [x + 1.6, 13.65, -0.9], 0.07); }
  // 駅馬車の停車場
  house(K, 3.2, 13.2, -3, 3.2, 2.0, 1.8, '#d89a6a', CREAM, { sign: (x, y, z) => { for (let i = -3; i <= 3; i++) K.box('matte', DARK, 0.14, 0.2, 0.03, [x + i * 0.26, y, z]); } });

  // 通りの北側の家並み
  const yS = 15.6;
  // 郵便局
  house(K, 12.4, yS, -1.6, 2.2, 2.2, 2.2, '#7aa8b0', CREAM, { sign: (x, y, z) => { K.box('matte', CREAM, 0.6, 0.34, 0.04, [x, y, z]); K.bar('matte', RED, [x - 0.3, y + 0.17, z + 0.03], [x, y - 0.02, z + 0.03], 0.04); K.bar('matte', RED, [x, y - 0.02, z + 0.03], [x + 0.3, y + 0.17, z + 0.03], 0.04); } });
  K.soft('matte', RED, 0.34, 0.5, 0.3, [11.55, 16.55, -0.22]); K.cyl('wood', DARK, 0.05, 0.05, 0.6, [11.55, 16.1, -0.22]); K.box('matte', CREAM, 0.2, 0.04, 0.02, [11.55, 16.66, -0.06]);
  person(K, 13.2, 16, -0.3, NAVY, '#2a3458', 0.3, { up: true }); K.box('matte', CREAM, 0.26, 0.17, 0.05, [13.42, 16.6, -0.12], [0, 0.3, 0.2]);
  K.soft('matte', '#8a5a34', 0.34, 0.3, 0.2, [12.85, 16.3, -0.2]);
  // 酒場。回る扉の奥にピアノと寝ている猫
  house(K, 15.6, yS, -2.4, 3.6, 2.6, 2.0, '#c86a48', '#f0d090', { win: [], sign: (x, y, z) => { for (const s of [-0.7, 0.7]) { K.lathe('metal', '#e8c060', [[0.01, 0], [0.11, 0], [0.04, 0.04], [0.03, 0.14], [0.12, 0.2], [0.13, 0.34]], [x + s, y - 0.18, z + 0.08], 10); } K.ball('glow', '#ffcf70', 0.09, [x, y, z]); } });
  for (const s of [-1, 1]) { K.box('matte', '#3a1c14', 0.9, 1.1, 0.05, [15.6 + s * 1.15, 16.95, -1.38]); K.box('glow', '#b86838', 0.72, 0.9, 0.03, [15.6 + s * 1.15, 16.95, -1.35]); }
  K.box('wood', DARK, 3.6, 0.2, 1.5, [15.6, 15.9, -0.75]);
  K.soft('wood', '#5a2c1c', 1.25, 0.95, 0.46, [16.5, 16.47, -0.95]); K.box('matte', '#fbf4e4', 1.05, 0.08, 0.2, [16.5, 16.5, -0.65]);
  for (let i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) K.box('matte', '#201414', 0.045, 0.05, 0.12, [16.08 + i * 0.11, 16.55, -0.68]);
  {
    const x = 16.4, y = 17.08, z = -0.9, fur = '#e89850';
    K.ball('matte', fur, 0.22, [x, y, z], [1.35, 0.75, 1]); K.ball('matte', fur, 0.14, [x + 0.27, y + 0.03, z + 0.08]);
    for (const s of [-0.07, 0.07]) K.cone('matte', fur, 0.05, 0.11, [x + 0.27 + s, y + 0.17, z + 0.08], [0, 0, -s], 6);
    for (const s of [-0.05, 0.05]) K.box('matte', '#4a2410', 0.05, 0.012, 0.01, [x + 0.3 + s, y + 0.04, z + 0.22]);
    K.tube('matte', fur, [[x - 0.25, y - 0.05, z + 0.05], [x - 0.15, y - 0.1, z + 0.22], [x + 0.14, y - 0.08, z + 0.2]], 0.05, 10);
  }
  barrel(K, 14.2, 16, -0.75); barrel(K, 14.75, 16, -0.95, 0.26, 0.52); crate(K, 17.55, 16, -0.6, 0.42, 0.3);
  // 写真屋。犬がすまして、主が布をかぶる
  house(K, 19.3, yS, -2.0, 2.6, 2.3, 1.8, '#d8b860', '#7a4a30', { win: [-1], sign: (x, y, z) => { K.box('matte', CREAM, 0.42, 0.28, 0.04, [x, y, z]); K.cyl('metal', '#504840', 0.09, 0.09, 0.06, [x, y, z + 0.04], [Math.PI / 2, 0, 0]); } });
  K.box('wood', DARK, 3.0, 0.2, 1.5, [19.4, 15.9, -0.55]);
  {
    const x = 18.7, y = 16, z = -0.45, c = '#f0e0c0', ear = '#8a5630';
    K.ball('matte', c, 0.2, [x, y + 0.24, z], [1, 1.15, 0.9]); K.ball('matte', c, 0.16, [x + 0.06, y + 0.56, z + 0.04]);
    K.ball('matte', c, 0.08, [x + 0.2, y + 0.52, z + 0.08]); K.ball('matte', '#201410', 0.035, [x + 0.28, y + 0.54, z + 0.09]);
    for (const s of [-1, 1]) { K.ball('matte', ear, 0.07, [x, y + 0.62, z + s * 0.15], [0.7, 1.7, 0.7]); K.ball('matte', '#201410', 0.022, [x + 0.19, y + 0.61, z + s * 0.07]); K.cyl('matte', c, 0.04, 0.05, 0.26, [x + 0.13, y + 0.13, z + s * 0.09]); }
    K.torus('matte', RED, 0.13, 0.03, [x + 0.03, y + 0.44, z + 0.02], [Math.PI / 2, 0, 0], 16);
  }
  for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [0, 0.24]]) K.bar('wood', DARK, [20.3 + dx, 16, -0.4 + dz], [20.3, 16.7, -0.4], 0.05);
  K.soft('wood', '#6a3a24', 0.4, 0.34, 0.36, [20.3, 16.86, -0.4]); K.cyl('metal', '#d8b060', 0.09, 0.09, 0.16, [20.07, 16.86, -0.4], [0, 0, Math.PI / 2]);
  K.soft('matte', '#2a2030', 0.34, 0.36, 0.44, [20.58, 16.9, -0.4]); person(K, 20.75, 16, -0.4, '#4a3a5a', '#2a2030', -1.5);
  const flash = fxMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff6e0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  flash.position.set(20.1, 17.25, -0.3); group.add(flash); anim.push((t) => { const q = (t % 4.2); flash.visible = q < 0.35; flash.scale.setScalar(1 + q * 6); flash.material.opacity = 1 - q / 0.35; });
  // 南側は低い物だけ。台所の煙突と洗濯物が下の段に見える
  for (let i = 0; i < 4; i++) K.box('matte', [CREAM, ROSE, TEAL, CREAM][i], 0.4, 0.5, 0.03, [15.4 + i * 0.55, 14.55, 6.2], [0.06, 0, 0]);
  K.bar('wood', DARK, [15, 13.3, 6.2], [15, 14.9, 6.2], 0.07); K.bar('wood', DARK, [17.6, 13.3, 6.2], [17.6, 14.9, 6.2], 0.07); K.bar('matte', DARK, [15, 14.82, 6.2], [17.6, 14.82, 6.2], 0.02);
  person(K, 16.2, 13.3, 7, ROSE, CREAM, 0.5, { up: true });

  // 通りの両側の看板建築。南の列は道より低く、北の列は高く
  {
    const lit = '#ffb458';
    const sideWin = (x, y, z, w) => { K.box('matte', CREAM, 0.06, 0.6, 0.5, [x + w / 2 + 0.01, y, z]); K.box('glow', lit, 0.04, 0.46, 0.36, [x + w / 2 + 0.04, y, z]); };
    const upper = (x, y, z, w) => { for (const s of [-0.26, 0.26]) { K.box('matte', CREAM, 0.46, 0.6, 0.06, [x + s * w, y, z + 0.02]); K.box('glow', lit, 0.34, 0.48, 0.03, [x + s * w, y, z + 0.06]); K.box('matte', DARK, 0.04, 0.48, 0.02, [x + s * w, y, z + 0.085]); } };
    const awning = (x, y, z, w, a, b) => { const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) K.box('matte', i % 2 ? a : b, w / n, 0.07, 0.9, [x - w / 2 + (i + 0.5) * w / n, y, z], [0.36, 0, 0]); };
    const board = (x, y, z, w, c, kind) => {
      K.soft('matte', c, w, 0.55, 0.12, [x, y, z]);
      if (kind === 'cup') for (const s of [-0.3, 0.3]) K.lathe('metal', '#f0c860', [[0.01, 0], [0.1, 0], [0.03, 0.05], [0.03, 0.14], [0.12, 0.2], [0.12, 0.3]], [x + s, y - 0.15, z + 0.09], 8);
      if (kind === 'goods') for (let i = 0; i < 4; i++) K.ball('matte', [RED, MUSTARD, TEAL, ROSE][i], 0.13, [x - 0.45 + i * 0.3, y, z + 0.08]);
      if (kind === 'comb') { K.box('matte', CREAM, 0.6, 0.1, 0.04, [x, y + 0.08, z + 0.08]); for (let i = 0; i < 7; i++) K.box('matte', CREAM, 0.04, 0.2, 0.04, [x - 0.27 + i * 0.09, y - 0.06, z + 0.08]); }
      if (kind === 'coin') { K.cyl('metal', '#f8d060', 0.2, 0.2, 0.06, [x, y, z + 0.08], [Math.PI / 2, 0, 0], 16); K.torus('metal', '#c89840', 0.13, 0.025, [x, y, z + 0.12], null, 16); }
    };
    const shop = (x, z, y0, w, h, wall, trim, kind, o = {}) => {
      const y = y0 ?? ground(x, z) - 0.15;
      house(K, x, y, z, w, h, 1.8, wall, trim, { lit, false: false, win: o.win });
      const front = z + 0.82;
      K.box('wood', wall, w, o.ff ?? 0.9, 0.18, [x, y + h + (o.ff ?? 0.9) / 2, front]);
      K.box('wood', trim, w + 0.24, 0.14, 0.28, [x, y + h + (o.ff ?? 0.9), front]);
      if (o.step) { K.box('wood', wall, w * 0.55, 0.4, 0.18, [x, y + h + (o.ff ?? 0.9) + 0.25, front]); K.box('wood', trim, w * 0.55 + 0.2, 0.12, 0.28, [x, y + h + (o.ff ?? 0.9) + 0.47, front]); }
      board(x, y + h + (o.ff ?? 0.9) * 0.5, front + 0.14, w * 0.76, trim, kind);
      sideWin(x, y + 0.85, z, w); if (h > 2.6) { upper(x, y + h - 0.55, z + 0.9, w); sideWin(x, y + h - 0.55, z, w); }
      K.box('wood', '#a87850', w + 0.4, 0.12, 1.1, [x, y + 0.12, z + 1.4]);
      return y;
    };
    // 南の列。ホテル、馬屋、銀行、雑貨屋、理髪店
    shop(1.6, 6.8, null, 2.8, 1.9, '#5a8c9c', CREAM, 'cup', { step: true });
    shop(5.2, 7.2, null, 2.6, 1.3, '#b8704c', '#f0d090', 'goods');
    const yb = shop(9.0, 6.6, null, 3.0, 2.0, '#d8d0c0', '#8a6a50', 'coin', { ff: 1.0, win: [-1, 1] });
    for (const s of [-1.3, -0.45, 0.45, 1.3]) K.cyl('matte', '#f4ecdc', 0.1, 0.12, 1.5, [9 + s, yb + 0.8, 8.15], null, 10);
    const yg = shop(12.8, 6.4, null, 2.9, 1.7, '#6c9460', CREAM, 'goods', { ff: 0.8 });
    awning(12.8, yg + 1.62, 7.65, 2.9, RED, CREAM);
    barrel(K, 11.6, yg + 0.18, 7.75, 0.26, 0.5); crate(K, 14.0, yg + 0.18, 7.8, 0.4, 0.4); crate(K, 14.05, yg + 0.58, 7.8, 0.28, -0.2);
    K.box('matte', '#a85a40', 0.34, 1.2, 0.34, [13.9, yg + 3.1, 5.9]);
    const ys = shop(19.3, 7.0, null, 2.4, 1.7, '#e0b0a0', NAVY, 'comb', { step: true });
    for (let i = 0; i < 10; i++) K.cyl('matte', [RED, CREAM, NAVY, CREAM][i % 4], 0.11, 0.11, 0.11, [20.75, ys + 0.45 + i * 0.11, 8.15], null, 10);
    K.ball('metal', '#f0c860', 0.14, [20.75, ys + 1.6, 8.15]);
    // 北の列。もとの家の下に一階を足し、空へは高さの違う看板を重ねる
    for (const [x, w, c] of [[12.4, 2.2, '#5c848c'], [15.6, 3.6, '#98503a'], [19.3, 2.6, '#a8884a']]) {
      const g = ground(x, -2) - 0.2; K.box('wood', c, w, 15.7 - g, 2.0, [x, (15.7 + g) / 2, -2.3]);
      for (const s of [-0.26, 0.26]) K.box('glow', lit, 0.5, 0.7, 0.04, [x + s * w, g + 1.1, -1.27]);
    }
    for (const [x, y, z, w, h, c, t] of [[12.4, 17.8, -0.9, 1.9, 1.0, '#7aa8b0', CREAM], [15.6, 18.2, -1.5, 3.6, 1.5, '#c86a48', '#f0d090']]) { K.box('wood', c, w, h, 0.18, [x, y + h / 2, z]); K.box('wood', t, w + 0.25, 0.16, 0.28, [x, y + h, z]); if (h > 1.2) upper(x, y + h * 0.5, z + 0.09, w); }
    shop(6.6, -3.4, null, 2.5, 3.2, '#a86a8c', CREAM, 'cup', { step: true, ff: 0.8 });
    shop(9.5, -3.6, null, 2.6, 4.2, '#c8a060', '#5a3424', 'goods', { ff: 1.1 });
    shop(22.6, -3.2, null, 3.2, 4.0, '#5c7aa0', CREAM, 'coin', { step: true, ff: 0.9 });
    shop(0.2, -3.6, null, 2.6, 2.8, '#789868', '#f0d090', 'comb', { ff: 0.7 });
    // 横木につながれた馬
    for (const [x, z, yaw, c, m] of [[3.4, 5.0, 1.7, '#a8603a', '#4a2414'], [11.0, 4.7, 1.45, '#e8d8c0', '#a88a68'], [17.6, 4.8, 1.75, '#4a3028', '#1c120c']]) {
      const y = ground(x, z), h = horse(c, m); h.position.set(x, y, z); h.rotation.y = -yaw + Math.PI; h.scale.setScalar(1.05); group.add(h);
      for (const s of [-0.8, 0.8]) K.cyl('wood', DARK, 0.07, 0.08, 0.95, [x + s, y + 0.45, z + 1.0]); K.bar('wood', WOOD, [x - 0.95, y + 0.86, z + 1.0], [x + 0.95, y + 0.86, z + 1.0], 0.09);
    }
    // 手を振る人
    const waver = (x, y, z, coat, hat, ph) => {
      person(K, x, y, z, coat, hat, 0.6);
      const A = new Kit(); A.add('matte', new THREE.CapsuleGeometry(0.06, 0.3, 3, 8), coat, [0, 0.2, 0]); A.ball('matte', '#f0c8a0', 0.075, [0, 0.44, 0]);
      const arm = A.group(); arm.position.set(x + 0.17, y + 0.48, z - 0.1); group.add(arm); anim.push((t) => { arm.rotation.z = -0.5 + Math.sin(t * 6 + ph) * 0.5; });
    };
    const gy = (x, z) => ground(x, z);
    waver(3.0, gy(3, 4.2), 4.2, ROSE, CREAM, 0); waver(7.2, gy(7.2, -1.8), -1.8, TEAL, DARK, 1.4); waver(10.4, gy(10.4, 4.6), 4.6, NAVY, '#2a3458', 2.2);
    waver(14.6, gy(14.6, 5.0), 5.0, MUSTARD, RED, 3.1); waver(19.0, 16, 2.6, '#6a8a58', CREAM, 4.4);
  }

  // 鍛冶屋
  house(K, 25.6, yS, 1.2, 1.9, 2.0, 2.2, '#9a6a54', '#e0c090', { win: [], false: false });
  K.box('matte', '#7a4a40', 0.5, 1.4, 0.5, [25.9, 18, 0.6]); K.box('matte', '#2a1810', 1.0, 0.9, 0.06, [25.6, 16.6, 2.32]);
  K.soft('matte', '#a0584a', 0.9, 0.55, 0.6, [24.7, 16.2, 3.0]); for (let i = 0; i < 12; i++) K.ball('glow', i % 3 ? '#ff7a20' : '#ffc040', 0.07 + R() * 0.05, [24.45 + R() * 0.5, 16.5, 2.82 + R() * 0.34]);
  K.box('wood', DARK, 2.6, 0.2, 5.4, [25.3, 15.9, 3.2]);
  K.soft('metal', '#5a5a64', 0.62, 0.2, 0.28, [24.7, 16.55, 4.1]); K.cone('metal', '#5a5a64', 0.12, 0.34, [25.16, 16.56, 4.1], [0, 0, -Math.PI / 2]); K.box('metal', '#4a4a54', 0.26, 0.34, 0.2, [24.7, 16.28, 4.1]); K.cyl('wood', DARK, 0.26, 0.3, 0.2, [24.7, 16.1, 4.1]);
  person(K, 24.6, 16, 4.75, '#5a6a50', '#4a3020', -2.2, { up: true });
  for (let i = 0; i < 4; i++) K.torus('metal', '#8a8078', 0.12, 0.028, [24.66 + i * 0.32, 17.4, 2.36], [0, 0, -0.6], 12, TAU * 0.8);
  // 場違いの甲冑が、順番を待って腰かけている
  {
    const x = 24.7, z = 5.55, y = 16, S = '#c8d0dc';
    K.soft('wood', WOOD, 0.7, 0.12, 0.5, [x, y + 0.34, z]); for (const s of [-0.28, 0.28]) K.box('wood', DARK, 0.08, 0.3, 0.4, [x + s, y + 0.15, z]);
    K.lathe('metal', S, [[0.01, 0], [0.2, 0], [0.17, 0.15], [0.24, 0.4], [0.12, 0.52], [0.01, 0.54]], [x, y + 0.4, z], 14);
    K.ball('metal', S, 0.19, [x, y + 1.12, z]); K.cyl('metal', S, 0.19, 0.19, 0.16, [x, y + 1.04, z]); K.box('matte', '#181820', 0.06, 0.035, 0.24, [x - 0.17, y + 1.12, z]); K.cone('matte', RED, 0.08, 0.34, [x + 0.05, y + 1.42, z], [0, 0, -0.5]);
    for (const s of [-1, 1]) { K.ball('metal', S, 0.1, [x, y + 0.88, z + s * 0.24]); K.bar('metal', S, [x, y + 0.86, z + s * 0.27], [x - 0.22, y + 0.5, z + s * 0.2], 0.09); K.bar('metal', S, [x, y + 0.44, z + s * 0.12], [x - 0.36, y + 0.42, z + s * 0.12], 0.13); K.bar('metal', S, [x - 0.36, y + 0.42, z + s * 0.12], [x - 0.4, y + 0.05, z + s * 0.12], 0.11); }
  }
  

  // 丘の井戸と、帽子をかぶった柱サボテン
  {
    const x = 17.6, z = 15.6, y = 14;
    K.lathe('rock', '#d09070', [[0.42, 0], [0.5, 0], [0.5, 0.45], [0.56, 0.52], [0.36, 0.52], [0.36, 0]], [x, y, z], 16);
    K.cyl('glow', '#2a6a80', 0.36, 0.36, 0.02, [x, y + 0.3, z]);
    for (const s of [-0.45, 0.45]) K.cyl('wood', DARK, 0.05, 0.05, 1.3, [x + s, y + 0.65, z]);
    K.cone('wood', RED, 0.72, 0.42, [x, y + 1.48, z], [0, Math.PI / 4, 0], 4);
    const top = cactus(K, 19.4, 14.7, 1.3, 14);
    K.cyl('matte', '#6a4028', 0.34, 0.34, 0.05, [19.4, top, 14.7], [0, 0, 0.12]); K.cyl('matte', '#6a4028', 0.16, 0.2, 0.24, [19.39, top + 0.13, 14.7], [0, 0, 0.12]); K.torus('matte', MUSTARD, 0.19, 0.025, [19.4, top + 0.05, 14.7], [Math.PI / 2, 0.12, 0]);
    for (let i = 0; i < 26; i++) { const px = 16.5 + R() * 11, pz = 14.4 + R() * 10.4; if (Math.hypot(px - 21, pz - 21) > 2.4 && Math.abs(pz - 21.5) > 1.6 && Math.abs(px - 22) > 1.4) grassTuft(K, px, 14, pz, 0.6, '#c4a050'); }
  }

  {
    const y = 14.012, R2 = rng(77);
    for (const [r, c] of [[1.5, '#b08850'], [2.6, '#c09a60'], [3.7, '#b08850']]) K.torus('matte', c, r, 0.06, [21, y - 0.035, 20.6], [Math.PI / 2, 0, 0], 48);
    for (let i = 0; i < 150; i++) { const x = 16.4 + R2() * 11.2, z = 14.4 + R2() * 10.2; K.box('matte', ['#f4dc90', '#d4b060', '#fff0b4', '#a8b060'][i % 4], 0.34 + R2() * 0.3, 0.012, 0.035, [x, y + R2() * 0.008, z], [0, R2() * 3.14, 0]); }
    for (let i = 0; i < 9; i++) K.cyl('matte', i & 1 ? '#c8b8a8' : '#b4a090', 0.34, 0.36, 0.03, [17.4 + i * 1.05, y, 16.2 + Math.sin(i * 0.9) * 0.7], null, 9);
    for (let i = 0; i < 40; i++) { const x = 17 + (i % 10) * 1.05, z = 26.2 + Math.floor(i / 10) * 0.8, gy = ground(x, z); if (gy > 13.6) continue; K.box('matte', '#7a4c30', 1.0, 0.12, 0.34, [x, gy + 0.05, z]); K.ball('matte', i % 3 ? '#e8862c' : '#6c9c44', 0.22, [x, gy + 0.24, z], [1, 0.75, 1], 9, 6); }
    for (const [x, z] of [[15.2, 15], [15.2, 16.3], [15.1, 22], [29, 15]]) { const gy = ground(x, z); K.cyl('matte', '#e0bc60', 0.55, 0.55, 0.9, [x, gy + 0.5, z], [Math.PI / 2, 0, 0], 14); for (const d of [-0.28, 0.28]) K.torus('matte', '#a87c38', 0.56, 0.03, [x, gy + 0.5, z + d], null, 18); }
  }

  // 風車。丘の奥で羽根が回る
  {
    const x = 14.2, z = 14.6, base = ground(x, z), top = 18.4;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.bar('wood', DARK, [x + a * 0.9, base, z + b * 0.9], [x + a * 0.25, top, z + b * 0.25], 0.14);
    for (const k of [0.35, 0.68]) { const y = mix(base, top, k), w = mix(0.9, 0.25, k); for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) K.bar('wood', WOOD, [x + a * w, y, z + b * w], [x + c * w, y, z + d * w], 0.09); }
    K.soft('wood', RED, 0.6, 0.5, 0.6, [x, top + 0.2, z]);
    const W = new Kit();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; W.box('wood', i % 2 ? CREAM : '#e8c890', 0.34, 1.05, 0.05, [-Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0], [0, 0.35, a]); }
    W.torus('metal', '#8a7a68', 0.7, 0.03, [0, 0, -0.04], [0, 0, 0], 28); W.torus('metal', '#8a7a68', 1.3, 0.03, [0, 0, -0.04], [0, 0, 0], 36);
    W.cyl('wood', RED, 0.2, 0.2, 0.34, [0, 0, 0.1], [Math.PI / 2, 0, 0]);
    const wheel = W.group(), hub = new THREE.Group(); hub.add(wheel); hub.position.set(x + 0.3, top + 0.2, z + 0.34); hub.rotation.y = Math.PI / 4; group.add(hub);
    let a = 0, last = 0; anim.push((t) => { a += Math.min(0.1, t - last) * (0.8 + 2.6 * ease(0, 1, self.storm)); last = t; wheel.rotation.z = a; });
  }

  // 水の塔。倒れると樋に水が流れる
  {
    const x = 29.3, z = 17.6, base = ground(x, z);
    const pivot = new THREE.Group(); pivot.position.set(x, 13.6, z + 0.9); group.add(pivot);
    const T = new Kit();
    for (const [a, b] of [[-0.8, -1.7], [0.8, -1.7], [0.8, -0.1], [-0.8, -0.1]]) T.bar('wood', DARK, [a, 0, b], [a * 0.7, 2.7, b * 0.7 - 0.27], 0.16);
    T.bar('wood', WOOD, [-0.75, 0.5, -0.12], [0.6, 2.2, -0.34], 0.09); T.bar('wood', WOOD, [0.75, 0.5, -0.12], [-0.6, 2.2, -0.34], 0.09);
    T.cyl('wood', '#c88858', 0.82, 0.88, 1.6, [0, 3.7, -0.9], null, 22);
    for (const k of [3.05, 3.7, 4.35]) T.torus('metal', '#6a5a58', 0.86, 0.04, [0, k, -0.9], [Math.PI / 2, 0, 0], 32);
    T.cone('wood', TEAL, 1.02, 0.66, [0, 4.82, -0.9], null, 22); T.ball('metal', '#e0b050', 0.12, [0, 5.2, -0.9]);
    T.cyl('glow', '#58b8d8', 0.3, 0.3, 0.06, [0, 3.2, 0.22], [Math.PI / 2, 0, 0]);
    pivot.add(T.group());
    for (const [a, b] of [[-0.8, -1.7], [0.8, -1.7], [0.8, -0.1], [-0.8, -0.1]]) K.bar('wood', DARK, [x + a, base, z + 0.9 + b], [x + a, 13.7, z + 0.9 + b], 0.18);
    K.box('wood', WOOD, 2, 0.14, 2, [x, 13.6, z]);
    const water = new THREE.MeshPhysicalMaterial({ color: '#66c8e0', roughness: 0.12, transparent: true, opacity: 0.8, emissive: lin('#1a5a70'), emissiveIntensity: 0.6 });
    const n = 260, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 5), water, n); drops.userData.fx = true; drops.frustumCulled = false; group.add(drops);
    anim.push((t) => {
      const f = N.state.flood, a = 0.66 * ease(0.1, 1.5, f) - 0.08 * ease(1.5, 1.8, f) * (1 - ease(1.8, 2.2, f));
      pivot.rotation.x = a;
      drops.visible = f > 1.1 && !self.late;
      if (!drops.visible) return;
      // 口から樋へ落ちる水
      const mouth = [x, 13.6 + Math.cos(a) * 3.2 - Math.sin(a) * 0.22, z + 0.9 + Math.sin(a) * 3.2 + Math.cos(a) * 0.22];
      for (let i = 0; i < n; i++) {
        const u = (t * 1.3 + i * 0.618) % 1, j = (i * 0.37) % 1 - 0.5;
        O.position.set(mix(mouth[0], 28.6, u) + j * 0.5 * u, mix(mouth[1], 14.05, u * u) + Math.abs(j) * 0.2, mix(mouth[2], 21.4, ease(0, 1, u)) + j * 0.3);
        O.rotation.set(0, 0, 0); O.scale.setScalar((0.6 + Math.abs(j)) * ease(1.1, 1.6, f) * (1 - 0.6 * ease(4, 8, f))); O.updateMatrix(); drops.setMatrixAt(i, O.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    });
  }

  // 樋のふち・支え・水面・浮かぶあひる
  {
    const s = level.sheets.find((q) => q.skin === 'flume');
    for (const v of [0, 1]) K.tube('wood', DARK, Array.from({ length: 17 }, (_, i) => { const p = s.at(i / 16, v); return [p[0], p[1] + 0.02, p[2]]; }), 0.09, 40);
    for (const u of [0.15, 0.45, 0.75]) { const p = s.at(u, 0.5), y = ground(p[0], p[2]); for (const q of [-0.8, 0.8]) K.bar('wood', DARK, [p[0], y, p[2] + q * 1.3], [p[0], p[1] - 0.25, p[2] + q], 0.14); K.box('wood', WOOD, 0.14, 0.12, 2.4, [p[0], p[1] - 0.3, p[2]]); }
    const tex = pic('flow', 256, (g, sz, r) => { g.clearRect(0, 0, sz, sz); for (let i = 0; i < 80; i++) { g.strokeStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; g.lineWidth = 2 + r() * 3; const px = r() * sz, py = r() * sz, len = 20 + r() * 60; for (const o of [-sz, 0]) { g.beginPath(); g.moveTo(px + o, py); g.quadraticCurveTo(px + o + len / 2, py + 8, px + o + len, py); g.stroke(); } } });
    const g = new THREE.PlaneGeometry(1, 1, 30, 6), A = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < A.count; i++) { const u = A.getX(i) + 0.5, v = 0.5 - A.getY(i), p = s.at(u, 0.04 + v * 0.92); A.setXYZ(i, p[0], p[1] + 0.04, p[2]); uv.setXY(i, u * 4, v); }
    g.computeVertexNormals();
    const m = new THREE.MeshPhysicalMaterial({ color: '#7ad8ec', alphaMap: null, map: tex, transparent: true, opacity: 0.9, roughness: 0.15, emissive: lin('#1f7088'), emissiveIntensity: 0.7, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const under = m.clone(); under.map = null; under.opacity = 0.45;
    const w0 = fxMesh(g, under), w1 = fxMesh(g.clone().translate(0, 0.012, 0), m); group.add(w0, w1);
    const D = new Kit();
    D.ball('matte', '#ffd030', 0.2, [0, 0.12, 0], [1.3, 0.85, 1]); D.ball('matte', '#ffd030', 0.13, [0.17, 0.34, 0]); D.cone('matte', '#ff8020', 0.07, 0.14, [0.34, 0.32, 0], [0, 0, -Math.PI / 2], 8);
    for (const q of [-0.07, 0.07]) D.ball('matte', '#181008', 0.025, [0.26, 0.39, q]); D.cone('matte', '#ffd030', 0.1, 0.22, [-0.28, 0.2, 0], [0, 0, 0.9], 8);
    const duck = D.group(); group.add(duck);
    anim.push((t) => {
      const on = N.state.flood > 1.7; w0.visible = w1.visible = on; tex.offset.x = -t * 1.4;
      const u = (t * 0.16) % 1, p = s.at(u, 0.14 + Math.sin(t * 1.7) * 0.03), q = s.at(Math.min(1, u + 0.03), 0.14);
      duck.visible = on; duck.position.set(p[0], p[1] + 0.02 + Math.sin(t * 5) * 0.02, p[2]); duck.rotation.y = Math.atan2(p[2] - q[2], q[0] - p[0]) + Math.sin(t * 2) * 0.25;
    });
  }

  // 鉱山。線路、坑木、青い石
  {
    const at = (t) => { const p = N.at(t); return V3(p[0], p[1], p[2]); };
    const n = 90, pts = Array.from({ length: n + 1 }, (_, i) => at(N.RIDE * i / n));
    const side = (i) => { const d = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]); return V3(-d.z, 0, d.x).normalize(); };
    for (const s of [-0.36, 0.36]) K.tube('metal', '#b8a49a', pts.map((p, i) => p.clone().addScaledVector(side(i), s).add(V3(0, -0.08, 0)).toArray()), 0.05, 200, 5);
    let len = 0, mark = 0, arch = 1.2;
    for (let i = 1; i <= n; i++) {
      len += pts[i].distanceTo(pts[i - 1]);
      const d = side(i), p = pts[i], yaw = Math.atan2(-d.z, d.x);
      if (len > mark) { mark += 0.55; K.box('wood', '#8a5a3c', 1.05, 0.09, 0.2, [p.x, p.y - 0.18, p.z], [0, yaw, 0]); if (Math.round(mark / 0.55) % 5 === 0) { const y = ground(p.x, p.z); for (const s of [-0.4, 0.4]) K.bar('wood', DARK, [p.x + d.x * s * 1.7, Math.min(y, p.y - 0.4), p.z + d.z * s * 1.7], [p.x + d.x * s, p.y - 0.2, p.z + d.z * s], 0.13); } }
      if (len > arch) {
        arch += 2.9;
        for (const s of [-1.05, 1.05]) K.bar('wood', '#a06a44', [p.x + d.x * s, p.y - 0.3, p.z + d.z * s], [p.x + d.x * s, p.y + 1.55, p.z + d.z * s], 0.18);
        K.box('wood', '#b07a50', 2.45, 0.2, 0.22, [p.x, p.y + 1.62, p.z], [0, yaw, 0]);
        K.ball('glow', '#ffc860', 0.1, [p.x + d.x * 0.9, p.y + 1.32, p.z + d.z * 0.9]);
      }
    }
    // 奥の岩壁と青い石
    const lights = [], crystal = (x, y, z, s) => { lights.push([x, y, z, s]); for (let k = 0; k < 4; k++) { const a = R() * 6, t = R() * 0.7, h = s * (0.8 + R() * 1.1); K.add('glow', new THREE.OctahedronGeometry(1, 0), ['#40a8ff', '#70e0ff', '#3068e8'][k % 3], [x + Math.cos(a) * s * 0.3, y + h * 0.35, z + Math.sin(a) * s * 0.3], [Math.sin(a) * t, 0, -Math.cos(a) * t], [s * 0.19, h * 0.55, s * 0.19]); } };
    for (let i = 4; i <= n; i += 4) {
      const p = pts[i], d = side(i), s = (d.x + d.z) > 0 ? -1 : 1, off = 2.1 + R() * 0.7, x = p.x + d.x * s * off, z = p.z + d.z * s * off;
      if (near(x, z)[0] < 1) continue;
      const top = Math.min(p.y + 1.6 + R() * 1.6, limit(x, z, 1) + 1.2, x < 37 && z < 25 && x > 31 ? 11.6 : 99);
      rock(K, x, z, 0.75 + R() * 0.45, top, 700 + i);
      crystal(x - d.x * s * 0.75 + 0.3, Math.min(top - 0.3, p.y - 0.5 + R()), z - d.z * s * 0.75 + 0.3, 0.55 + R() * 0.35);
      const f = 1.25; crystal(p.x - d.x * s * f, p.y - 0.75, p.z - d.z * s * f, 0.35);
    }
    {
      const tex = pic('blue', 64, (g, sz) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(150,230,255,.85)'); q.addColorStop(0.35, 'rgba(60,150,255,.35)'); q.addColorStop(1, 'rgba(30,80,255,0)'); g.fillStyle = q; g.fillRect(0, 0, sz, sz); });
      const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), lights.length);
      halo.userData.fx = true; halo.frustumCulled = false; group.add(halo);
      anim.push((t, w) => {
        const on = phaseOf(w) === 2;
        lights.forEach(([x, y, z, s], i) => { O.position.set(x, y + 0.3, z); O.lookAt(x + 1, y + 1.28, z + 1); O.scale.setScalar((on ? 2.8 : 1.2) * (s + 0.35) * (1 + 0.14 * Math.sin(t * 2.4 + i * 1.7))); O.updateMatrix(); halo.setMatrixAt(i, O.matrix); });
        halo.instanceMatrix.needsUpdate = true;
      });
    }
    // 分かれ道。右の枝線は行き止まりで、てこが立つ
    const b = [[46.2, 5.3, 24], [44.6, 5.0, 26.2], [42.6, 4.6, 27.2]];
    for (const s of [-0.3, 0.3]) K.tube('metal', '#8a7a74', b.map(([x, y, z], i) => [x + s * (i ? 0.6 : 1), y, z + s * (i ? 0.8 : 0.3)]), 0.045, 20, 5);
    for (let i = 0; i < 9; i++) { const u = i / 8, x = mix(46.2, 42.6, u), z = mix(24, 27.2, u) + Math.sin(u * Math.PI) * 0.55; K.box('wood', '#8a5a3c', 0.9, 0.08, 0.18, [x, mix(5.2, 4.5, u), z], [0, 0.9, 0]); }
    K.box('wood', RED, 0.9, 0.3, 0.2, [42.4, 4.9, 27.3], [0, 0.9, 0]);
    K.cyl('metal', '#5a5054', 0.2, 0.26, 0.18, [47.3, 5.2, 23]); K.bar('metal', '#c8c0b8', [47.3, 5.2, 23], [47.8, 6.1, 22.7], 0.08); K.ball('matte', RED, 0.14, [47.82, 6.14, 22.69]);
    // 坑口の門
    for (const z of [19.3, 22.7]) K.bar('wood', DARK, [35.4, 12.3, z], [35.4, 14.3, z], 0.28);
    K.box('wood', WOOD, 0.34, 0.34, 4.0, [35.4, 14.45, 21]); K.soft('wood', CREAM, 0.14, 0.5, 1.5, [35.55, 14.95, 21]);
    for (const [q, c] of [[-0.4, DARK], [0, DARK], [0.4, DARK]]) K.box('matte', c, 0.03, 0.22, 0.2, [35.64, 14.95, 21 + q]);
    crate(K, 33.6, 12.4, 19.5, 0.45, 0.2); barrel(K, 34.3, 12.4, 19.45, 0.25, 0.5);
  }

  // 砂嵐の板道。杭と灯
  {
    const s = level.sheets.find((q) => q.skin === 'plank');
    for (let i = 0; i <= 9; i++) {
      const u = i / 9, p = s.at(u, 0.5);
      for (const v of [0, 1]) { const q = s.at(u, v); K.cyl('wood', DARK, 0.09, 0.11, q[1] - 2.2, [q[0], (q[1] + 2.2) / 2 - 0.1, q[2]]); }
      if (i % 2 === 0) {
        const q = s.at(u, 0), x = q[0] - 0.42, z = q[2];
        K.cyl('wood', DARK, 0.06, 0.09, 1.9, [x, q[1] + 0.6, z]); K.bar('wood', DARK, [x, q[1] + 1.5, z], [x + 0.42, q[1] + 1.5, z], 0.07);
        K.cone('metal', '#5a4a40', 0.18, 0.14, [x + 0.42, q[1] + 1.42, z]); K.cyl('glow', '#ffc868', 0.11, 0.13, 0.24, [x + 0.42, q[1] + 1.22, z]); K.cyl('metal', '#5a4a40', 0.14, 0.14, 0.04, [x + 0.42, q[1] + 1.08, z]);
      }
      K.box('wood', WOOD, 0.1, 0.06, 0.1, [p[0], p[1] - 0.2, p[2]]);
    }
    const glowTex = pic('halo', 128, (g, sz) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,140,.95)'); q.addColorStop(0.3, 'rgba(255,170,80,.4)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(0, 0, sz, sz); });
    const halo = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (let i = 0; i <= 8; i += 2) { const q = s.at(i / 9, 0), h = new THREE.Sprite(halo); h.position.set(q[0], q[1] + 1.22, q[2]); h.scale.setScalar(2); h.userData.fx = true; group.add(h); anim.push(() => { h.visible = self.storm > 0.05; h.material.opacity = self.storm; }); }
    // 埋もれた荷車の車輪
    for (const [x, z, a] of [[49.5, 41, 0.3], [57.5, 47.5, -0.5], [50, 55, 0.7]]) { const y = ground(x, z) + 0.45; K.torus('wood', DARK, 0.7, 0.08, [x, y, z], [a, 0.7, 0], 24); for (let k = 0; k < 4; k++) K.box('wood', WOOD, 1.36, 0.07, 0.07, [x, y, z], [a, 0.7, k * Math.PI / 4]); }
    // 奥から迫る背の高い砂の壁。町あとで左右に割れる
    {
      const n = 170, r = rng(909);
      const puff = new THREE.IcosahedronGeometry(1, 1), N0 = puff.attributes.position, shade = new Float32Array(N0.count * 3);
      for (let i = 0; i < N0.count; i++) shade.fill(0.62 + 0.38 * ease(-0.6, 0.9, N0.getY(i)), i * 3, i * 3 + 3);
      puff.setAttribute('color', new THREE.BufferAttribute(shade, 3));
      const wall = new THREE.InstancedMesh(puff, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), n);
      wall.userData.fx = true; wall.frustumCulled = false; group.add(wall);
      const puffs = Array.from({ length: n }, (_, i) => { const row = i % 5, u = (Math.floor(i / 5) / 33 - 0.5) * 36 + (r() - 0.5) * 1.6; return { u, h: row * 1.55 + (r() - 0.5) * 0.9 + Math.sin(u * 0.45) * row * 0.35, s: 1.9 - row * 0.12 + r() * 0.7, d: -row * 0.8 + (r() - 0.5) * 1.4, p: r() * 6 }; });
      puffs.forEach((q, i) => wall.setColorAt(i, C.set(['#8a4a30', '#b06a3c', '#d89454', '#f4bc74', '#ffdca0'][i % 5]).multiplyScalar(0.9 + r() * 0.2)));
      anim.push((t, w) => {
        const b = w.ball, inStorm = b.x > 46 && b.z > 37.5, on = inStorm ? 0.55 + 0.45 * ease(37.5, 42, b.z) : 0, open = inStorm ? ease(55, 61, b.z) : 0;
        self.open = open;
        wall.visible = on > 0.02 && open < 0.999; if (!wall.visible) return;
        const D = 6.6 - 1.8 * ease(38, 57, b.z), cz = Math.min(b.z, 58.6), cx = b.x > 46 ? b.x : 54, part = ease(0, 1, open);
        puffs.forEach((q, i) => {
          const sgn = q.u > 0 ? 1 : -1, u = q.u + sgn * part * 17, back = D - q.d + part * 3;
          const x = cx - back * 0.707 + u * 0.707, z = cz - back * 0.707 - u * 0.707;
          O.position.set(x, b.y - 1.2 + q.h * on * (1 - part * 0.55) + Math.sin(t * 2.2 + q.p) * 0.35, z);
          O.rotation.set(t * 0.7 + q.p, q.p * 3, t * 0.5); O.scale.setScalar(q.s * on * (1 - part * 0.6) * (1 + 0.1 * Math.sin(t * 3 + q.p * 2))); O.updateMatrix(); wall.setMatrixAt(i, O.matrix);
        });
        wall.instanceMatrix.needsUpdate = true;
      });
      // 割れた空から差す光
      const tex = pic('shaft', 128, (g, s) => { const a = g.createLinearGradient(0, 0, s, 0); a.addColorStop(0, 'rgba(255,240,190,0)'); a.addColorStop(0.5, 'rgba(255,240,190,1)'); a.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = a; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-in'; const b = g.createLinearGradient(0, 0, 0, s); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,1)'); b.addColorStop(1, 'rgba(0,0,0,.15)'); g.fillStyle = b; g.fillRect(0, 0, s, s); });
      const beam = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, opacity: 0 });
      for (const [x, z, wd] of [[51, 59, 2.8], [53.5, 55.5, 1.4], [56.5, 57.5, 2], [50, 65, 1.6], [58.5, 54.5, 1.2]]) {
        const h = new THREE.Mesh(new THREE.PlaneGeometry(wd, 15), beam); h.userData.fx = true; h.position.set(x, 10, z); h.rotation.set(0, Math.PI / 4, -0.42); group.add(h);
      }
      anim.push((t, w) => { const k = w.ball.x > 46 && w.ball.z > 55 ? self.open : 0; beam.opacity = k * (0.9 - 0.45 * ease(0.7, 1, k)) * (1 + 0.1 * Math.sin(t * 2)); });
    }
    // 風にはためく布と、風下へ傾く看板。向きは突風に合わせる
    {
      for (const [x, z, c] of [[51.6, 40.5, RED], [56.6, 43.5, CREAM], [50.4, 47.5, TEAL], [57.4, 51.5, MUSTARD], [52.4, 54.5, RED], [58, 57, CREAM]]) {
        const y = ground(x, z), top = Math.max(y + 2.4, 5.6);
        K.cyl('wood', DARK, 0.07, 0.1, top - y, [x, (top + y) / 2, z]); K.ball('metal', '#e0b050', 0.11, [x, top + 0.05, z]);
        const geo = new THREE.PlaneGeometry(1.9, 0.9, 10, 2).translate(0.95, 0, 0), base = geo.attributes.position.array.slice();
        const m = new THREE.Mesh(geo, phys({ color: c, roughness: 0.8, side: THREE.DoubleSide })); m.userData.fx = true; m.position.set(x, top - 0.5, z); group.add(m);
        let dir = 1;
        anim.push((t, w) => {
          const g = N.gust(z, w.t); dir = mix(dir, g >= 0 ? 1 : -1, 0.12);
          const A = geo.attributes.position, amp = 0.1 + 0.2 * Math.abs(g);
          for (let i = 0; i < A.count; i++) { const px = base[i * 3], u = px / 1.9; A.setXYZ(i, px * dir, base[i * 3 + 1] * (1 - u * 0.35) - u * u * 0.6 * (1 - Math.abs(g)), Math.sin(t * 11 - px * 4 + x) * amp * u); }
          A.needsUpdate = true; geo.computeVertexNormals();
        });
      }
      for (const [x, z, c] of [[57.6, 41, '#c89060'], [51, 51.5, '#b07a50'], [58.4, 54, '#d8a878']]) {
        const y = ground(x, z), S = new Kit();
        S.bar('wood', DARK, [0, 0, 0], [0, 1.7, 0], 0.13); S.soft('wood', c, 1.5, 0.55, 0.1, [0, 1.7, 0]); for (const s of [-0.35, 0, 0.35]) S.box('matte', CREAM, 0.2, 0.22, 0.03, [s, 1.7, 0.07]);
        const o = S.group(); o.position.set(x, y, z); o.rotation.y = 0.5; group.add(o);
        anim.push((t, w) => { o.rotation.z = -0.28 * N.gust(z, w.t) - 0.08 + Math.sin(t * 7 + x) * 0.04 * self.storm; });
      }
      // 道の外を転がる草の玉
      const parts = []; for (let i = 0; i < 7; i++) parts.push(xf(new THREE.TorusGeometry(0.34 + (i % 3) * 0.08, 0.025, 4, 12), [0, 0, 0], [i * 2.4, i * 1.7, i * 0.9]));
      const n = 14, weeds = new THREE.InstancedMesh(mergeGeometries(parts), phys({ color: '#8a5a2c', roughness: 0.9 }), n), r = rng(55);
      weeds.userData.fx = true; weeds.frustumCulled = false; group.add(weeds);
      const q = Array.from({ length: n }, () => ({ z: 39 + r() * 22, o: r() * 18, s: 0.7 + r() * 0.9 }));
      let off = 0, last = 0;
      anim.push((t, w) => {
        const dt = clamp(t - last, 0, 0.1); last = t; weeds.visible = self.storm > 0.05; if (!weeds.visible) return;
        off += dt * (N.gust(w.ball.z, w.t) * 6 + 1.5);
        q.forEach((e, i) => { const x = 45 + (((e.o + off * (0.8 + e.s * 0.3)) % 18) + 18) % 18, onRoad = x > 52 && x < 57.6; O.position.set(x, (onRoad ? 5.4 : ground(x, e.z) + 0.4) + Math.abs(Math.sin(x * 1.7 + i)) * 0.7, e.z); O.rotation.set(i, 0, -x * 2.2); O.scale.setScalar(e.s * self.storm); O.updateMatrix(); weeds.setMatrixAt(i, O.matrix); });
        weeds.instanceMatrix.needsUpdate = true;
      });
    }
    // 横風の砂
    const n = 220, dust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.025), new THREE.MeshBasicMaterial({ color: '#ffe0b0', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }), n);
    dust.userData.fx = true; dust.frustumCulled = false; group.add(dust);
    const seeds = Array.from({ length: n }, () => [R(), R(), R(), R()]);
    let off = 0, last = 0;
    anim.push((t, w) => {
      dust.visible = self.storm > 0.02; const dt = clamp(t - last, 0, 0.1); last = t; if (!dust.visible) return;
      dust.material.opacity = 0.32 * self.storm;
      const b = w.ball, g = N.gust(b.z, w.t); off += dt * (g * 9 + Math.sign(g || 1) * 2);
      seeds.forEach(([a, c, d, e], i) => {
        const x = b.x - 9 + ((a * 18 + off * (0.7 + e * 0.6)) % 18 + 18) % 18;
        O.position.set(x, b.y - 1 + c * 4.5 + Math.sin(t * 3 + i) * 0.15, b.z - 9 + d * 18); O.rotation.set(0, 0.2, Math.sin(t * 2 + i) * 0.08); O.scale.set(0.4 + e * 0.7 + Math.abs(g) * 1.4, 0.8 + c, 1); O.updateMatrix(); dust.setMatrixAt(i, O.matrix);
      });
      dust.instanceMatrix.needsUpdate = true;
    });
  }

  // 使われなくなった町と、戻ってきた花
  {
    const ruin = (x, z, w, h, d, c, tilt) => {
      const y = ground(x, z);
      K.box('wood', c, w, h * 0.6, 0.14, [x, y + h * 0.3, z - d / 2]); K.box('wood', c, 0.14, h * 0.8, d, [x - w / 2, y + h * 0.4, z]);
      for (let i = 0; i < 5; i++) { const k = 0.35 + R() * 0.65; K.box('wood', i % 2 ? c : '#b89878', w / 5.6, h * k, 0.1, [x - w / 2 + (i + 0.5) * w / 5, y + h * 0.6 + h * k * 0.3 - 0.2, z - d / 2 + 0.02], [0, 0, (R() - 0.5) * 0.16]); }
      K.box('wood', '#8a6a58', w * 0.9, 0.1, d * 0.7, [x, y + h * 0.55, z + 0.1], [tilt, 0, tilt * 0.6]);
      K.box('matte', '#3a2a30', 0.5, 0.6, 0.06, [x + w * 0.2, y + h * 0.3, z - d / 2 + 0.09]);
      for (let i = 0; i < 16; i++) K.ball('matte', ['#6c9a48', '#88b458', '#5a8840'][i % 3], 0.14 + R() * 0.18, [x - w / 2 + R() * w, y + R() * R() * h, z - d / 2 + 0.12 + R() * 0.1], [1, 0.8, 0.5], 7, 5);
    };
    ruin(46.4, 62.5, 2.6, 2.4, 1.8, '#c0907a', 0.25); ruin(46.2, 67.5, 2.2, 1.9, 1.6, '#a8a090', -0.3); ruin(52, 57.3, 2.4, 2.2, 1.6, '#b89a70', 0.2); ruin(58, 57.5, 1.8, 1.7, 1.4, '#a89888', -0.22);
    // 傾いた鐘の塔と、看板の柱
    for (const s of [-0.5, 0.5]) K.bar('wood', '#9a8070', [48 + s, 3.2, 71.5], [48.2 + s * 0.5, 6.6, 71.5], 0.14);
    K.lathe('metal', '#c8a050', [[0.01, 0.6], [0.18, 0.56], [0.26, 0.2], [0.38, 0], [0.3, 0.02]], [48.2, 5.6, 71.5], 14); K.cone('wood', '#8a5a4a', 0.9, 0.6, [48.2, 6.9, 71.5], [0, Math.PI / 4, 0.08], 4);
    for (const [x, z] of [[62, 62], [62, 66], [44.5, 58.5]]) { const y = ground(x, z); for (let i = 0; i < 4; i++) K.bar('wood', '#b09478', [x, y, z + i * 0.8], [x + (R() - 0.5) * 0.3, y + 0.6 + R() * 0.3, z + i * 0.8], 0.1); K.bar('wood', '#b09478', [x, y + 0.45, z], [x, y + 0.35, z + 2.4], 0.07); }
    // 花。玉が近づくと開く
    const spots = [];
    for (let i = 0; i < 6000 && spots.length < 380; i++) {
      const x = 40 + R() * 28, z = 57 + R() * 27, inside = x > 49 && x < 61 && z > 60 && z < 72;
      if (inside) { const edge = Math.min(x - 49, 61 - x); if (edge > 2.4 && R() > 0.12) continue; }
      if (z < 60 && x > 49 && x < 61) continue;
      spots.push({ x, z, y: inside ? 3.6 : ground(x, z), s: (inside ? 0.9 : 1.3) + R() * 0.8, c: ['#ff6a8a', '#ffd040', '#fff4e0', '#b080ff', '#ff8a3a', '#70b0ff'][Math.floor((noise(x * 0.8, z * 0.8) + 2) * 2.3 + R() * 1.4) % 6], d: R() });
    }
    const head = mergeGeometries([...Array.from({ length: 5 }, (_, k) => { const a = k / 5 * TAU; return xf(new THREE.OctahedronGeometry(0.085), [Math.cos(a) * 0.085, 0.26, Math.sin(a) * 0.085], [0, -a, 0], [1.1, 0.4, 0.85]).toNonIndexed(); }), xf(new THREE.OctahedronGeometry(0.055), [0, 0.29, 0])]);
    const stem = xf(new THREE.CylinderGeometry(0.014, 0.022, 0.27, 3, 1, true), [0, 0.13, 0]);
    const heads = new THREE.InstancedMesh(head, phys({ roughness: 0.7, emissive: lin('#402010'), emissiveIntensity: 0.3 }), spots.length), stems = new THREE.InstancedMesh(stem, phys({ color: '#5a8a3a', roughness: 0.8 }), spots.length);
    spots.forEach((q, i) => heads.setColorAt(i, C.set(q.c)));
    heads.frustumCulled = stems.frustumCulled = false; group.add(stems, heads);
    let shown = -1;
    anim.push((t, w) => { self.late = w.ball.x > 46 && w.ball.z > 36; heads.visible = stems.visible = self.late; });
    anim.push((t, w) => {
      const front = Math.max(56, w.ball.z + 7 + (w.done ? 30 : 0)) * (w.ball.x > 46 ? 1 : 0);
      shown = front < shown - 6 ? front : Math.max(shown, front);
      spots.forEach((q, i) => {
        const k = ease(0, 1, (shown - q.z) / 3 + (q.d - 0.5) * 0.6), bud = 0.22 + 0.78 * k;
        O.position.set(q.x, q.y, q.z); O.rotation.set(Math.sin(t * 1.4 + q.x) * 0.08, q.d * 6, Math.sin(t * 1.1 + q.z) * 0.08); O.scale.setScalar(q.s * bud * (1 + 0.25 * Math.sin(k * Math.PI))); O.updateMatrix();
        heads.setMatrixAt(i, O.matrix); stems.setMatrixAt(i, O.matrix);
      });
      heads.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
    });
  }

  // 野生の馬の群れ。花の町の奥を駆けて、丘で立ち止まる
  {
    const coats = [['#a8603a', '#4a2414'], ['#e8d8c0', '#b89a78'], ['#4a3028', '#1c120c'], ['#c88a50', '#f0dcb0'], ['#8a8480', '#3a3434'], ['#b87048', '#2c180e'], ['#f4ece0', '#8a7a68']];
    const herd = coats.map(([a, b], i) => { const h = horse(a, b); h.scale.setScalar(i === 6 ? 1.0 : 1.4 + (i % 3) * 0.1); group.add(h); return h; });
    let k = 0, last = 0;
    anim.push((t, w) => { const on = w.ball.x > 46 && w.ball.z > 44; herd.forEach((h) => { h.visible = on; }); });
    anim.push((t, w) => {
      const b = w.ball, dt = clamp(t - last, 0, 0.1); last = t;
      const to = w.done ? 1 : b.x > 46 ? 0.96 * ease(57, 68, b.z) : 0, prev = k;
      k = to < k - 0.3 || to - k > 0.3 ? to : mix(k, to, Math.min(1, dt * 1.6));
      const running = Math.abs(k - prev) > 0.0006 ? 1 : 0;
      herd.forEach((h, i) => {
        h.visible = k > 0.02; if (!h.visible) return;
        const q = clamp(k * 1.25 - i * 0.04, 0, 1), [ex, ez] = [[48.2, 62], [46.6, 64.6], [48.2, 67.4], [46.8, 70.2], [62.8, 63.4], [64.6, 66.8], [62.8, 70.2]][i];
        const x = mix(i < 4 ? 34 - i * 1.4 : 68 + (i - 4) * 2, ex, q), z = mix(i < 4 ? 66 + i : 78 + (i - 4) * 2, ez, q);
        h.position.set(x, ground(x, z) + running * Math.abs(Math.sin(t * 9 + i)) * 0.14, z);
        h.rotation.y = running ? Math.atan2(-(ez - z), ex - x) : -0.2 + Math.sin(i * 2.1) * 0.7;
        h.userData.gallop(t + i * 0.4, running);
      });
    });
  }

  const all = K.group();
  for (const m of all.children) if (m.material === M.matte()) m.castShadow = false;
  group.add(all);
}

// ───── 動く物
const mover = (m, kit, self) => {
  const { anim } = kit, g = new THREE.Group(), K = new Kit(), N = self.nodes;
  if (m.skin === 'coach') {
    // 屋根が足場。下に丸い車体と、前を引く 2 頭
    K.soft('wood', '#b07048', 1.98, 0.14, 1.98, [0, -0.1, 0]);
    K.add('matte', new RoundedBoxGeometry(1.75, 1.25, 1.5, 4, 0.42), '#c03c2c', [0, -0.95, 0]);
    K.soft('matte', MUSTARD, 1.82, 0.14, 1.56, [0, -1.28, 0]);
    for (const x of [-0.45, 0.45]) { K.soft('matte', CREAM, 0.54, 0.56, 0.06, [x, -0.82, 0.76]); K.box('glow', '#ffcf80', 0.42, 0.44, 0.02, [x, -0.82, 0.8]); }
    K.soft('wood', DARK, 0.5, 0.3, 1.2, [1.08, -0.75, 0]);
    for (const [x, z, c] of [[-0.7, -0.55, TEAL], [-0.7, 0.05, '#8a5a34'], [-0.72, 0.6, MUSTARD]]) K.soft('matte', c, 0.34, 0.24, 0.5, [x, 0.02, z * 0.9 - 0.05]);
    K.bar('wood', DARK, [0.9, -1.6, 0], [2.5, -1.75, 0], 0.09);
    g.add(K.group());
    const wheels = [];
    for (const x of [-0.72, 0.72]) for (const z of [-0.95, 0.95]) {
      const W = new Kit(), rad = x < 0 ? 0.66 : 0.5;
      W.torus('wood', MUSTARD, rad, 0.08, [0, 0, 0], [0, 0, 0], 28); for (let k = 0; k < 4; k++) W.box('wood', '#d89030', rad * 2, 0.07, 0.05, [0, 0, 0], [0, 0, k * Math.PI / 4]); W.cyl('metal', '#6a5a50', 0.13, 0.13, 0.18, [0, 0, 0], [Math.PI / 2, 0, 0]);
      const w = W.group(); w.position.set(x, -2.9 + rad + (x < 0 ? 0 : 0), z); w.userData.r = rad; g.add(w); wheels.push(w);
    }
    for (const x of [-0.72, 0.72]) { const A = new Kit(); A.box('wood', DARK, 0.12, 0.9, 0.12, [x, -1.9, 0]); A.cyl('metal', '#4a4040', 0.05, 0.05, 1.9, [x, x < 0 ? -2.24 : -2.4, 0], [Math.PI / 2, 0, 0]); g.add(A.group()); }
    const horses = [-0.45, 0.45].map((z, i) => { const h = horse(i ? '#8a4a2a' : '#e0caa8', i ? '#2c180e' : '#8a6a48'); h.position.set(2.5, -2.9, z); g.add(h); return h; });
    const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#f4d0b0', emissive: lin('#70503c'), transparent: true, opacity: 0.42, depthWrite: false }), 46);
    puffs.userData.fx = true; puffs.frustumCulled = false; g.add(puffs);
    let px = m.px ?? m.x, run = 0, last = 0;
    anim.push((t) => {
      for (let i = 0; i < 46; i++) {
        const u = (t * 0.8 + i / 46) % 1, k = Math.sin(i * 12.9), j = Math.sin(i * 7.3);
        O.position.set(-0.6 - u * 6.5, -2.75 + u * (1.0 + 0.7 * j), k * (0.9 + u * 1.6)); O.rotation.set(i, i * 2 + t, 0);
        O.scale.setScalar(run * (0.25 + 1.0 * Math.sqrt(u)) * (1 - ease(0.6, 1, u)) * (1 + 0.3 * j)); O.updateMatrix(); puffs.setMatrixAt(i, O.matrix);
      }
      puffs.instanceMatrix.needsUpdate = true; puffs.visible = run > 0.03;
      const v = m.px - px; px = m.px; const dt = clamp(t - last, 0, 0.1); last = t;
      run = mix(run, m.going ? 1 : 0, Math.min(1, dt * 5));
      for (const w of wheels) w.rotation.z -= v / w.userData.r;
      horses.forEach((h, i) => { h.userData.gallop(t + i * 0.35, run); h.position.y = -2.9 + Math.abs(Math.sin(t * 9 + i)) * 0.07 * run; });
      g.position.set(m.px, m.py, m.pz);
    });
    return g;
  }
  if (m.skin === 'saloon') {
    // ばね扉。中心の柱のまわりを回る
    for (const s of [-1, 1]) {
      for (const [y, h] of [[0.13, 0.12], [0.62, 0.12]]) K.soft('wood', '#b86a3c', m.len - 0.14, h, 0.14, [s * (m.len / 2 + 0.05), y, 0]);
      for (let k = 0; k < 5; k++) K.box('wood', '#e0a060', m.len - 0.2, 0.055, 0.07, [s * (m.len / 2 + 0.05), 0.22 + k * 0.075, 0], [0.5, 0, 0]);
      K.torus('wood', '#b86a3c', m.len / 2 - 0.1, 0.06, [s * (m.len / 2 + 0.05), 0.6, 0], [0, 0, 0], 14, Math.PI);
      K.soft('wood', DARK, 0.1, 0.72, 0.18, [s * m.len, 0.36, 0]);
    }
    K.cyl('metal', '#e8c060', 0.09, 0.11, 1.1, [0, 0.5, 0]); K.ball('metal', '#f8d878', 0.13, [0, 1.1, 0]);
    g.add(K.group()); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  }
  if (m.skin === 'windmill') {
    // 井戸の水を汲み上げる横木
    K.add('wood', new THREE.CapsuleGeometry(0.15, m.len * 2 - 0.1, 4, 10), '#d89a58', [0, 0.3, 0], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) { K.cyl('metal', '#5a5054', 0.19, 0.19, 0.16, [s * m.len * 0.8, 0.3, 0], [0, 0, Math.PI / 2]); K.cyl('matte', RED, 0.2, 0.2, 0.3, [s * (m.len - 0.05), 0.3, 0], [0, 0, Math.PI / 2]); }
    K.cyl('wood', DARK, 0.34, 0.42, 0.55, [0, 0.27, 0], null, 16); K.cyl('metal', '#e0b050', 0.14, 0.2, 0.4, [0, 0.72, 0]); K.ball('metal', '#f0c860', 0.16, [0, 0.98, 0]);
    g.add(K.group()); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  }
  if (m.skin === 'barrel') {
    barrel(K, 0, 0, 0, m.r, m.tall); g.add(K.group());
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  }
  if (m.skin === 'trough') {
    // 水飲み場の手押しポンプ
    K.cyl('metal', '#3a7a72', 0.22, 0.3, 0.55, [0, 0.28, 0]); K.cyl('metal', '#4a9a90', 0.16, 0.16, 0.2, [0, 0.66, 0]); K.ball('metal', '#e0b050', 0.12, [0, 0.82, 0]);
    K.tube('metal', '#4a9a90', [[0, 0.5, 0], [0.22, 0.58, 0.22], [0.32, 0.4, 0.32]], 0.06, 10); K.bar('metal', '#5a5054', [-0.05, 0.7, -0.05], [-0.45, 0.95, -0.4], 0.07);
    g.add(K.group());
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  }
  if (m.skin === 'smith') {
    // 打ち台の上の玉を、振り子の大槌が打ち上げる
    const S = new Kit();
    S.cyl('matte', '#c8a070', m.r, m.r + 0.08, 0.05, [0, 0.005, 0], null, 28); S.torus('glow', '#ffb040', m.r * 0.72, 0.035, [0, 0.04, 0], [Math.PI / 2, 0, 0], 32);
    for (const x of [-1.35, 1.35]) { S.bar('wood', DARK, [x, 0, -0.7], [x, 2.75, -0.7], 0.26); S.bar('wood', DARK, [x, 0, -1.6], [x, 1.9, -0.7], 0.16); }
    S.box('wood', '#b07a50', 3.1, 0.28, 0.3, [0, 2.82, -0.7]);
    g.add(S.group());
    const H = new Kit(), len = 2.3;
    H.bar('wood', '#c89058', [0, 0, 0], [0, -len + 0.2, 0], 0.17);
    H.add('metal', new RoundedBoxGeometry(0.95, 0.72, 0.62, 3, 0.16), '#7a747c', [0, -len, 0]); for (const z of [-0.24, 0.24]) H.box('metal', '#e0a848', 0.99, 0.76, 0.07, [0, -len, z]);
    H.cyl('metal', '#e0b050', 0.14, 0.14, 0.5, [0, 0, 0], [0, 0, Math.PI / 2]);
    const hammer = H.group(); hammer.position.set(0, 2.75, -0.7); g.add(hammer);
    g.position.set(m.x, m.y, m.z);
    anim.push((t, w) => {
      const a = w.t - m.hit; let q = 1.25;
      if (a >= 0 && a < 0.16) q = mix(1.25, 0, (a / 0.16) ** 2);
      else if (a >= 0.16 && a < 2) q = -0.9 * Math.sin(Math.min(1, (a - 0.16) / 0.3) * Math.PI / 2) * (1 - ease(0.5, 2, a)) + 1.25 * ease(0.5, 2, a);
      else q += Math.sin(t * 2) * 0.05;
      hammer.rotation.x = q;
    });
    return g;
  }
  if (m.skin === 'weed') {
    for (let i = 0; i < 16; i++) K.torus('wood', ['#c89a58', '#a87a40', '#e0b870'][i % 3], m.r * (0.6 + (i % 4) * 0.12), 0.018, [0, 0, 0], [i * 2.4, i * 1.7, i * 0.9], 14, TAU * 0.85);
    const ball = K.group(); g.add(ball);
    let px = m.a[0];
    anim.push((t) => { ball.rotation.z -= (m.px - px) / m.r; ball.rotation.x = Math.sin(t) * 0.2; px = m.px; g.position.set(m.px, m.py + m.r + Math.abs(Math.sin(m.px * 2.4)) * 0.1, m.pz); });
    return g;
  }
  return null;
};

// トロッコ。玉が乗る前は坑口、降りたあとは出口に残る
const cart = (self) => {
  const K = new Kit(), N = self.nodes;
  K.soft('wood', '#a06438', 1.1, 0.1, 0.8, [0, -0.02, 0]);
  for (const z of [-0.4, 0.4]) { K.soft('metal', '#48707a', 1.14, 0.34, 0.09, [0, 0.14, z]); K.box('metal', '#e0b050', 1.16, 0.05, 0.1, [0, 0.32, z]); }
  for (const x of [-0.55, 0.55]) K.soft('metal', '#48707a', 0.09, 0.34, 0.8, [x, 0.14, 0]);
  for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) K.cyl('metal', '#3a3438', 0.15, 0.15, 0.09, [x, -0.1, z], [Math.PI / 2, 0, 0], 14);
  const g = K.group(); g.rotation.order = 'YZX';
  return (w) => {
    const p = w.push, b = w.ball; let pos, ahead;
    if (p && !p.done && p.t > 0.7) { pos = N.at(p.t - 0.7); ahead = N.at(Math.min(N.RIDE, p.t - 0.55)); if (p.t - 0.7 > N.RIDE - 0.3) ahead = null; }
    else pos = p && p.done ? N.at(N.RIDE) : N.at(0);
    g.position.set(pos[0], pos[1], pos[2]);
    if (ahead) { const dx = ahead[0] - pos[0], dy = ahead[1] - pos[1], dz = ahead[2] - pos[2]; g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))); }
    else g.rotation.set(0, 0, 0);
    return g;
  };
};

// ───── 時刻ごとの光。0 朝焼け、1 白い昼、2 坑道、3 砂嵐、4 夕暮れ
const SKY = [
  { tint: [0.94, 1.04, 1.24], sun: '#ffd498', si: 3.6, dir: [-30, 13, 8], fill: '#80a8f8', under: '#b8a0b0', fi: 1.9, haze: '#f0ccb8', near: 14, far: 66, env: 0.5, bloom: 0.3, dust: '#ffd0a0' },
  { tint: [1.0, 1.14, 1.32], sun: '#f4f8ff', si: 2.8, dir: [-8, 42, 16], fill: '#b8dcff', under: '#e8d0c0', fi: 1.5, haze: '#e4ecf4', near: 20, far: 90, env: 0.72, bloom: 0.12, dust: '#fff4e0' },
  { tint: [0.62, 0.7, 1.12], sun: '#9aa0e0', si: 1.1, dir: [-6, 40, 20], fill: '#5060c0', under: '#402850', fi: 0.6, haze: '#2a1c40', near: 6, far: 34, env: 0.28, bloom: 0.62, dust: '#70c8ff' },
  { tint: [0.84, 0.82, 0.86], sun: '#f0b080', si: 1.5, dir: [-26, 24, -6], fill: '#b098b0', under: '#805858', fi: 0.9, haze: '#966458', near: 6, far: 40, env: 0.4, bloom: 0.5, dust: '#ffd090' },
  { tint: [0.86, 0.96, 1.14], sun: '#ffdc98', si: 3.0, dir: [-24, 24, 18], fill: '#88bcff', under: '#a08878', fi: 1.45, haze: '#a8ccf8', near: 18, far: 74, env: 0.62, bloom: 0.34, dust: '#ffe0a0' },
];
const phaseOf = (w) => {
  const b = w.ball;
  if (w.push && !w.push.done) return 2;
  if (b.x > 33.5 && b.z < 34 && b.y < 13) return 2;
  if (b.x > 46 && b.z > 59) return 4;
  if (b.x > 46 && b.z > 37.5) return 3;
  if (b.x > 46) return 1;
  return b.x > 19 || b.z > 8 ? 1 : 0;
};

export default {
  ground: 2,
  dust: [0.15, 0.3, '#ffd0a0'],
  floor: { main: ['#e8b888', '#dca878'], parlor: ['#e8b080', '#dca070'], station: ['#d89a70', '#cc8c64'], fair: ['#e4c884', '#d6b874'], slide: ['#b89088', '#a8807c'], court: ['#fff0c8', '#f2e4bc'], flume: ['#d89a60', '#cc8c54'], plank: ['#e8b478', '#d8a468'] },
  trim: null,
  thick: 0.22,
  skirt: (w) => ({ parlor: 0.34, station: 0.5, fair: 1.4, slide: 2.4, court: 0.5 })[w.cell.mat] ?? 0.6,
  mat(name) {
    const t = { parlor: P.plank, station: P.dirt, fair: P.dirt, slide: P.stone, court: P.grass, flume: P.plank, plank: P.plank }[name] || P.dirt;
    const m = once('floor-' + name, () => phys({ vertexColors: true, map: t(), bumpMap: t(), bumpScale: 1.6, roughness: 0.74, side: THREE.DoubleSide }));
    return m;
  },
  side(name) {
    const t = name === 'parlor' || name === 'flume' || name === 'plank' ? P.plank : P.strata;
    const color = { parlor: '#8a5434', flume: '#94603c', plank: '#8a5c3c', slide: '#8a5460', court: '#b89068' }[name] || '#c87450';
    return once('side-' + name, () => phys({ color, map: t(), roughness: 0.85, side: THREE.DoubleSide }));
  },
  // 柵は丸い柱と綱
  rails(list) {
    const K = new Kit();
    for (const q of list) {
      const half = q.e[0] - 0.06, hh = q.e[1], at = (k, y) => [0, 1, 2].map((i) => q.c[i] + q.u[i] * k + q.v[i] * y);
      const n = Math.max(1, Math.round(half * 2 / 1.5));
      for (let i = 0; i <= n; i++) { const k = -half + i * half * 2 / n; K.bar('wood', '#94603c', at(k, -hh), at(k, hh + 0.06), 0.13); K.ball('wood', '#c89060', 0.09, at(k, hh + 0.08), [1, 1, 1], 8, 6); }
      K.bar('wood', '#e0b078', at(-half, hh - 0.08), at(half, hh - 0.08), 0.085);
      if (hh > 0.18) K.bar('matte', '#d8b888', at(-half, -0.02), at(half, -0.02), 0.04);
    }
    return K.group();
  },
  sheet: null,
  mover(m, kit) { return mover(m, kit, this); },
  build(kit) {
    this.nodes = window.KatamukiStages.find((s) => s.id === 'seibu').nodes;
    build(kit, this);
    const place = cart(this); let o = null;
    kit.anim.push((t, w) => { const g = place(w); if (!o) { o = g; kit.group.add(g); } });
  },
  goal(G) {
    // 花の輪の門。町がなくなった谷に立つ
    const K = new Kit(), x = G.x + G.w / 2, z = G.z + G.d / 2, y = G.h;
    K.torus('glow', '#ffd880', 1.05, 0.04, [x, y + 0.04, z], [Math.PI / 2, 0, 0], 40);
    const a = [G.x + 0.1, y, G.z + G.d - 0.1], b = [G.x + G.w - 0.1, y, G.z + 0.1];
    for (const p of [a, b]) K.bar('wood', '#a87850', p, [p[0], y + 1.9, p[2]], 0.16);
    const curve = [[a[0], y + 1.9, a[2]], [x - 0.6, y + 2.65, z + 0.6], [x, y + 2.8, z], [x + 0.6, y + 2.65, z - 0.6], [b[0], y + 1.9, b[2]]];
    K.tube('wood', '#8a6038', curve, 0.08, 30);
    const path = new THREE.CatmullRomCurve3(curve.map((p) => V3(...p))), r = rng(77);
    for (let i = 0; i < 90; i++) { const p = path.getPoint(i / 89), j = () => (r() - 0.5) * 0.36; K.ball(i % 3 ? 'matte' : 'glow', i % 3 ? ['#ff7a9a', '#fff0d8', '#b890ff', '#70a850', '#70a850'][i % 5] : '#ffc860', i % 3 ? 0.09 + r() * 0.07 : 0.05, [p.x + j(), p.y + j(), p.z + j()], [1, 1, 1], 7, 5); }
    for (const p of [a, b]) { K.cyl('glow', '#ffc868', 0.12, 0.14, 0.26, [p[0], y + 1.45, p[2] + 0.18]); K.cone('metal', '#6a5040', 0.2, 0.16, [p[0], y + 1.66, p[2] + 0.18]); }
    return K.group();
  },
  check(c, i, { anim }) {
    // 中継点は道ばたの灯。通ると点く
    const g = new THREE.Group(), K = new Kit(), lamp = new THREE.MeshBasicMaterial({ color: '#665040', toneMapped: false });
    const spots = [[c.x + 0.16, c.z + 0.16], [c.x + 0.16, c.z + c.d - 0.16]];
    for (const [x, z] of spots) {
      K.cyl('wood', '#7a4a30', 0.05, 0.07, 0.8, [x, c.h + 0.4, z]); K.cone('metal', '#c89040', 0.16, 0.12, [x, c.h + 1.07, z]); K.cyl('metal', '#c89040', 0.11, 0.11, 0.04, [x, c.h + 0.8, z]);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.2, 10), lamp); b.position.set(x, c.h + 0.92, z); g.add(b);
    }
    g.add(K.group());
    anim.push((t, w) => { if (w.checkIndex >= i) lamp.color.setRGB(3, 1.9, 0.6); else lamp.color.setRGB(0.4, 0.3, 0.22).multiplyScalar(1 + 0.2 * Math.sin(t * 3)); });
    return g;
  },
  float: null,
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#6a5890'); q.addColorStop(0.45, '#f09070'); q.addColorStop(1, '#ffd8a0'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (const [y, c] of [[0.2, '#b86878'], [0.34, '#a85058']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); let x = 0, h = y * H; g.lineTo(0, h); while (x < W) { const w = 60 + r() * 170, top = h - 40 - r() * 100; g.quadraticCurveTo(x + 8, top, x + 30, top); g.lineTo(x + w - 30, top); g.quadraticCurveTo(x + w - 8, top, x + w, h); x += w + r() * 60; g.lineTo(x, h); } g.lineTo(W, H); g.fill(); }
  },
  storm: 0,
  mood(t, w, e) {
    const to = phaseOf(w), dt = e.dt || 0.016;
    const st = this.light ||= { sun: new THREE.Color(), haze: new THREE.Color(), dust: new THREE.Color(), fill: new THREE.Color(), under: new THREE.Color(), fi: 0, dir: [0, 0, 0], si: 0, near: 0, far: 0, env: 0, bloom: 0, t: -9 };
    const A = SKY[to], k = st.t < 0 || w.t < 0.2 ? 1 : 1 - Math.exp(-dt * 1.4); st.t = w.t;
    st.tint ||= A.tint.slice(); st.tint = st.tint.map((v, i) => mix(v, A.tint[i], k));
    M.rock().color.setRGB(...st.tint); M.ground().color.setRGB(...st.tint);
    for (const c of ['sun', 'haze', 'dust', 'fill', 'under']) st[c].lerp(C.set(A[c]), k);
    for (const c of ['si', 'fi', 'near', 'far', 'env', 'bloom']) st[c] = mix(st[c], A[c], k);
    st.dir = st.dir.map((v, i) => mix(v, A.dir[i], k));
    this.storm = mix(this.storm, to === 3 ? 1 : 0, k === 1 ? 1 : Math.min(1, dt * 1.2));
    e.sun.color.copy(st.sun); e.sun.intensity = st.si; e.sun.position.set(...st.dir);
    if (e.fill) { e.fill.color.copy(st.fill); e.fill.groundColor.copy(st.under); e.fill.intensity = st.fi; }
    if (e.haze) { e.haze.color?.copy(st.haze); e.haze.near = st.near; e.haze.far = st.far; }
    if (e.scene.background?.isColor) e.scene.background.copy(st.haze);
    e.scene.environmentIntensity = st.env; if (e.bloom) e.bloom.strength = st.bloom;
    e.dust?.material.color.copy(st.dust);
  },
  react(ev, api) {
    const b = api.world.ball, at = { x: b.x, y: b.y, z: b.z };
    if (ev.type === 'strike') { api.burst(at, 60, 4.5, ['#ffd27a', '#ff8a2a', '#ffffff'], 4); api.kick(1); api.sound?.strike?.(); return false; }
    if (ev.type === 'goal') api.burst(at, 120, 4, ['#ff7a9a', '#ffd040', '#fff4e0', '#b080ff'], 2, 1.6, 2.5);
    return false;
  },
};
