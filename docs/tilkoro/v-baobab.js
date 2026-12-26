// さかさの木の並木道の見た目。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, TAU = PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const q = clamp((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const mix = (a, b, t) => a + (b - a) * t;
const C = new THREE.Color();

/* ---------- 絵 ---------- */
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
const noiseDots = (g, s, r, n, a, b, size, alpha) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? a : b; g.globalAlpha = r() * alpha; const x = r() * s, y = r() * s, w = 1 + r() * size; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, w * (0.4 + r() * 0.6), r() * 3, 0, TAU); g.fill(); } } g.globalAlpha = 1; };
const strokes = (g, s, r, n, col, len, ang, jit, width, alpha) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { g.strokeStyle = col[(r() * col.length) | 0]; g.globalAlpha = 0.2 + r() * alpha; g.lineWidth = 1 + r() * width; const x = r() * s, y = r() * s, a = ang + (r() - 0.5) * jit, l = len * (0.3 + r()); for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l / 2 + (r() - 0.5) * 8, y + oy + Math.sin(a) * l / 2, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } } g.globalAlpha = 1; };
const PAINT = {
  soil(g, s, r) { g.fillStyle = '#e8ddd0'; g.fillRect(0, 0, s, s); noiseDots(g, s, r, 2600, '#7a3020', '#fff0dc', 5, 0.55); noiseDots(g, s, r, 90, '#8a4028', '#ffe8c8', 22, 0.18); strokes(g, s, r, 70, ['#6a2a18'], 30, 0.7, 6, 1.5, 0.35); },
  stone(g, s, r) { g.fillStyle = '#d6d8de'; g.fillRect(0, 0, s, s); noiseDots(g, s, r, 1400, '#50586a', '#ffffff', 9, 0.4); strokes(g, s, r, 160, ['#3c4256', '#ffffff'], 70, PI / 2, 0.25, 4, 0.4); strokes(g, s, r, 18, ['#2a2c3c'], 120, 0.2, 1.4, 2, 0.6); },
  planks(g, s, r) { for (let i = 0; i < 8; i++) { const v = 170 + r() * 70; g.fillStyle = `rgb(${v},${v * 0.86},${v * 0.68})`; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = 'rgba(40,20,10,.7)'; g.fillRect(i * s / 8, 0, 7, s); } strokes(g, s, r, 300, ['#5a3218', '#f0d8a8'], 60, PI / 2, 0.15, 2, 0.45); },
  weave(g, s, r) { g.fillStyle = '#6a5838'; g.fillRect(0, 0, s, s); strokes(g, s, r, 500, ['#c8b478', '#8a7040', '#e0d098'], 80, 0.6, 0.35, 6, 0.8); strokes(g, s, r, 500, ['#a89058', '#584020', '#d8c488'], 80, -0.7, 0.35, 6, 0.8); noiseDots(g, s, r, 110, '#4a7830', '#9ac050', 9, 0.9); },
  bark(g, s, r) { g.fillStyle = '#e4d2cc'; g.fillRect(0, 0, s, s); strokes(g, s, r, 420, ['#7a4a40', '#fff0e8', '#a86a58'], 90, PI / 2, 0.18, 5, 0.5); noiseDots(g, s, r, 70, '#6a3a34', '#f4e0da', 14, 0.35); strokes(g, s, r, 34, ['#5a2c28'], 36, 0, 0.3, 4, 0.7); for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, w = 6 + r() * 14; g.strokeStyle = 'rgba(70,30,26,.7)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, w, w * 0.6, 0, 0, TAU); g.stroke(); } },
  rings(g, s, r) { g.fillStyle = '#eedcc0'; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(120,70,30,.45)'; for (let i = 0; i < 5; i++) { const x = r() * s, y = r() * s; for (let k = 1; k < 12; k++) { g.lineWidth = 1 + r() * 2; g.beginPath(); g.ellipse(x, y, k * 13, k * 9, 0.3, 0, TAU); g.stroke(); } } noiseDots(g, s, r, 500, '#7a4a20', '#fff', 6, 0.35); },
  road(g, s, r) { PAINT.soil(g, s, r); for (const x of [0.28, 0.72]) { g.fillStyle = 'rgba(90,30,15,.28)'; g.fillRect(x * s - 24, 0, 48, s); strokes(g, s, r, 6, ['#fff0d0'], 90, PI / 2, 0.1, 3, 0.4); } },
  petal(g, s, r) { g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, s, s); strokes(g, s, r, 180, ['#d8a8b8', '#ffffff', '#e8c878'], 140, PI / 2, 0.12, 3, 0.4); noiseDots(g, s, r, 200, '#ffd070', '#ffffff', 4, 0.6); },
  wing(g, s, r) { g.fillStyle = '#c8a890'; g.fillRect(0, 0, s, s); strokes(g, s, r, 260, ['#5a3848', '#f0d8c0', '#a06858'], 110, 0, 0.7, 6, 0.6); for (const [x, y] of [[0.3, 0.3], [0.7, 0.7]]) for (let k = 5; k > 0; k--) { g.fillStyle = k % 2 ? '#3a2038' : '#ffd890'; g.beginPath(); g.arc(x * s, y * s, k * s * 0.028, 0, TAU); g.fill(); } },
};
const tx = (name) => once('tx' + name, () => canvasTex(512, (g, s) => PAINT[name](g, s, rng(name.length * 733 + name.charCodeAt(0)))));
const mat = (name, map, o) => once('m' + name, () => phys(Object.assign({ map: tx(map), bumpMap: tx(map), bumpScale: 2, roughness: 0.85, vertexColors: true }, o)));
const SKIN = {
  main: ['stone'], stone: ['stone', { bumpScale: 3 }], bridge: ['planks', { bumpScale: 4 }], net: ['weave', { bumpScale: 4 }],
  redsoil: ['soil'], slide: ['soil', { roughness: 0.3, clearcoat: 0.7, bumpScale: 1 }], river: ['stone', { roughness: 0.25, clearcoat: 1 }],
  heart: ['rings', { roughness: 0.6 }], knot: ['bark', { bumpScale: 4 }], root: ['bark', { roughness: 0.45, clearcoat: 0.5, bumpScale: 3 }],
  avenue: ['road'], petal: ['petal', { roughness: 0.5, sheen: 0.8, sheenColor: new THREE.Color('#ffe0f0'), emissive: new THREE.Color('#40203a') }], bloom: ['petal', { roughness: 0.5, emissive: new THREE.Color('#403018') }], sprout: ['soil'],
};
const PAL = { stone: ['#d0d8e4', '#8890a8'], bridge: ['#c49466', '#7a5034'], net: ['#d8d0a0', '#8a9a60'], redsoil: ['#e6d6b4', '#a89474'], slide: ['#a08a5c', '#4c5c34'], river: ['#9aa090', '#4c6458'], heart: ['#9a7a54', '#3a5a54'], knot: ['#a07a60', '#46463c'], root: ['#b8765c', '#6a3426'], avenue: ['#d8764a', '#9c4228'], petal: ['#fff0f4', '#e8a0c0'], bloom: ['#fff8d8', '#ffc870'], sprout: ['#8a4a38', '#4a2420'] };

/* ---------- 形の部品 ---------- */
let bins;
const BIN = () => ({
  matte: once('bMatte', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })),
  rock: once('bRock', () => phys({ vertexColors: true, map: tx('stone'), bumpMap: tx('stone'), bumpScale: 3, roughness: 0.8 })),
  bark: once('bBark', () => phys({ vertexColors: true, map: tx('bark'), bumpMap: tx('bark'), bumpScale: 3, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 })),
  soil: once('bSoil', () => new THREE.MeshStandardMaterial({ vertexColors: true, map: tx('soil'), roughness: 0.95 })),
  leaf: once('bLeaf', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })),
  glow: once('bGlow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
});
// g を置いて色を付け、まとめの箱に入れる。col は色か (x,y,z,i)=>色
function put(bin, g, col, m4) {
  if (m4) g.applyMatrix4(m4);
  const h = g.index ? g.toNonIndexed() : g;
  if (!h.attributes.uv) h.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2));
  const p = h.attributes.position, c = new Float32Array(p.count * 3), fixed = typeof col !== 'function' && new THREE.Color(col);
  for (let i = 0; i < p.count; i++) { const k = fixed || col(p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  h.setAttribute('color', new THREE.BufferAttribute(c, 3));
  for (const n of Object.keys(h.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) h.deleteAttribute(n);
  h.morphAttributes = {};
  h.computeBoundingBox();
  if (Number.isNaN(h.boundingBox.min.x + h.boundingBox.max.y)) console.warn('NAN ' + bin + ' ' + new Error().stack.split('\n')[2]);
  const cx = (h.boundingBox.min.x + h.boundingBox.max.x) / 2, cast = bin === 'bark' && cx < -26 && cx > -100 ? 1 : 0; // 影を落とすのは並木道の木だけ
  const key = bin + '|' + cast + '|' + Math.floor(cx / 28) + '|' + Math.floor((h.boundingBox.min.z + h.boundingBox.max.z) / 56);
  (bins.get(key) || bins.set(key, []).get(key)).push(h);
}
function flush(group, shadow) {
  const M = BIN();
  for (const [k, list] of bins) {
    const name = k.split('|')[0], m = new THREE.Mesh(mergeGeometries(list), M[name]);
    m.castShadow = shadow && k.split('|')[1] === '1'; m.receiveShadow = name !== 'glow';
    m.name = name; group.add(m); for (const g of list) g.dispose();
  }
  bins.clear();
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));
const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
// 点の列に沿った管。r は太さ (t)=>数
function tube(pts, r, sides = 6, seg = pts.length * 3) {
  const curve = new THREE.CatmullRomCurve3(pts), pos = [], uv = [], idx = [], f = curve.computeFrenetFrames(seg, false);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = curve.getPointAt(t), R = typeof r === 'function' ? r(t) : r;
    for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, n = f.normals[i], b = f.binormals[i], c = Math.cos(a) * R, s = Math.sin(a) * R; pos.push(p.x + n.x * c + b.x * s, p.y + n.y * c + b.y * s, p.z + n.z * c + b.z * s); uv.push(j / sides, t * 3); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const shadeCol = (base, r, amt = 0.14) => { const c = new THREE.Color(base); return () => C.copy(c).multiplyScalar(1 - amt / 2 + r() * amt); };

/* ---------- バオバブ ---------- */
// kind 0: まっすぐな巨木 1: とっくり型 2: 細く高い 3: ずんぐり
const PROFILE = [
  (t) => 1.08 - 0.22 * t + 0.14 * Math.max(0, 1 - t / 0.08) - 0.14 * smooth(0.86, 1, t),
  (t) => 0.9 + 0.42 * Math.sin(Math.min(1, t * 1.25) * PI) - 0.45 * smooth(0.55, 0.95, t),
  (t) => 0.9 - 0.3 * t + 0.2 * Math.max(0, 1 - t / 0.1) + 0.06 * Math.sin(t * 9),
  (t) => 1.12 + 0.2 * Math.sin(t * PI * 0.9) - 0.55 * smooth(0.6, 1, t),
];
export const TIPS = [];
function baobab(x, y, z, H, R, kind, seed, o = {}) {
  const r = rng(seed * 97 + 13), seg = o.seg || 28, rings = o.rings || 15, ph = r() * 9;
  const pos = [], uv = [], idx = [], prof = PROFILE[kind];
  const lean = (t) => [Math.sin(ph) * 0.3 * t * t, Math.cos(ph * 1.7) * 0.3 * t * t];
  const knots = [...Array(6)].map(() => [r() * TAU, 0.1 + r() * 0.75, 0.1 + r() * 0.12]);
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, [lx, lz] = lean(t);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU;
      let k = prof(t) * (1 + 0.045 * Math.sin(a * 11 + ph + Math.sin(t * 5) * 1.3) + 0.025 * Math.sin(a * 23 + t * 17) + 0.05 * Math.sin(a * 3 + ph) * (1 - t) + 0.012 * Math.sin(t * 62 + a * 2));
      if (t < 0.07) k *= 1 + 0.22 * (1 - t / 0.07) * (0.5 + 0.5 * Math.sin(a * 7 + ph));
      for (const [ka, kt, ks] of knots) { const d = Math.hypot(Math.atan2(Math.sin(a - ka), Math.cos(a - ka)) * 0.8, (t - kt) * 5); if (d < 0.6) k += ks * (1 - d / 0.6); }
      pos.push(x + lx + Math.cos(a) * R * k, y + t * H, z + lz + Math.sin(a) * R * k); uv.push(i / seg * Math.max(2, Math.round(R * 2.4)), t * H / 3.2);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const low = new THREE.Color(o.low || '#a8584a'), mid = new THREE.Color(o.mid || '#d09078'), top = new THREE.Color(o.top || '#d8a896'), dark = new THREE.Color('#70382e');
  put('bark', g, (px, py, pz) => {
    const t = (py - y) / H, a = Math.atan2(pz - z, px - x);
    C.copy(low).lerp(mid, smooth(0, 0.45, t)).lerp(top, smooth(0.6, 1, t));
    const s = Math.sin(a * 11 + ph + Math.sin(t * 5) * 1.3); if (s < -0.6) C.lerp(dark, 0.45); else if (s > 0.8) C.multiplyScalar(1.12);
    if (Math.sin(a * 5 + t * 23 + ph) > 0.86) C.lerp(dark, 0.35);
    return C;
  });
  const [ex, ez] = lean(1), tx0 = x + ex, tz0 = z + ez, ty = y + H, rt = R * prof(1);
  put('bark', new THREE.SphereGeometry(rt * 1.02, seg / 2, 5, 0, TAU, 0, PI / 2), top, at(tx0, ty - 0.02, tz0, 0, 0, 0, 1, 0.55, 1));
  const limbs = o.limbs || (kind === 1 ? 6 : 8), col = shadeCol(o.limb || '#c08070', r);
  const grow = (from, dir, len, rad, depth) => {
    const mid1 = from.clone().addScaledVector(dir, len * 0.55).add(V3((r() - 0.5) * len * 0.22, (r() - 0.3) * len * 0.2, (r() - 0.5) * len * 0.22));
    const end = from.clone().addScaledVector(dir, len).add(V3(0, len * 0.14, 0));
    put('bark', tube([from, mid1, end], (t) => rad * (1 - 0.45 * t), depth > 1 ? 6 : 4, depth > 1 ? 4 : 2), col());
    if (depth <= 0) { if (o.tips !== false) TIPS.push(end); return; }
    const n = depth > 1 ? 3 : 2 + (r() < 0.5);
    for (let i = 0; i < n; i++) {
      const d = dir.clone().add(V3((r() - 0.5) * 1.5, r() * 0.7 - 0.15, (r() - 0.5) * 1.5)).normalize();
      grow(i ? mid1.clone().lerp(end, r()) : end.clone(), d, len * (0.55 + r() * 0.2), rad * 0.5, depth - 1);
    }
  };
  for (let i = 0; i < limbs; i++) {
    const a = i / limbs * TAU + r() * 0.6 + ph, up = 0.25 + r() * 0.75;
    grow(V3(tx0 + Math.cos(a) * rt * 0.55, ty - 0.15, tz0 + Math.sin(a) * rt * 0.55), V3(Math.cos(a), up, Math.sin(a)).normalize(), R * (kind === 3 ? 1.5 : 1.9) * (0.8 + r() * 0.4) * (o.len || 1), rt * 0.34, o.depth ?? 2);
  }
  // 根の張り出し
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + ph + r(); const rr = R * prof(0); put('bark', tube([V3(x + Math.cos(a) * rr * 0.8, y + 0.9, z + Math.sin(a) * rr * 0.8), V3(x + Math.cos(a) * rr * 1.25, y + 0.2, z + Math.sin(a) * rr * 1.25), V3(x + Math.cos(a + 0.2) * rr * 1.9, y - 0.15, z + Math.sin(a + 0.2) * rr * 1.9)], (t) => R * 0.18 * (1 - 0.8 * t), o.seg ? 4 : 5, o.seg ? 4 : 6), low); }
}

// ツィンギの石の刃
function needle(x, y, z, h, w, r) {
  const g = new THREE.CylinderGeometry(0.02 + (w > 0.9 ? w * 0.28 : 0), w, h, 6, 4), p = g.attributes.position, ph = r() * 9;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), t = py / h + 0.5, a = Math.atan2(pz, px);
    const k = 1 + 0.34 * Math.sin(a * 3 + ph + t * 4) + 0.2 * Math.sin(t * 23 + a * 2 + ph);
    p.setXYZ(i, px * k, py + 0.12 * h / 5 * Math.sin(a * 5 + t * 11 + ph), pz * k * 0.7);
  }
  g.computeVertexNormals();
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * h / 3);
  const low = new THREE.Color('#4a5270'), top = new THREE.Color('#dce8f0'), rose = new THREE.Color('#d0b0a8'), pick = r();
  put('rock', g, (px, py) => { const t = (py - y + h / 2) / h; C.copy(low).lerp(top, t * t); if (pick > 0.7) C.lerp(rose, 0.3); return C; }, at(x, y, z, (r() - 0.5) * 0.12, r() * TAU, (r() - 0.5) * 0.12));
}
// タコの腕のようなとげの木
function didierea(x, y, z, h, r) {
  const arms = 3 + ((r() * 3) | 0), col = shadeCol('#93a892', r), leaf = shadeCol('#769a6c', r, 0.4), tw = r() * 9;
  put('matte', new THREE.CylinderGeometry(0.18, 0.28, 1, 6), '#8c8272', at(x, y + 0.5, z));
  for (let i = 0; i < arms; i++) {
    const a = i / arms * TAU + r(), sp = 0.25 + r() * 0.8, hh = h * (0.65 + r() * 0.4);
    const pts = [...Array(6)].map((_, k) => { const t = k / 5, b = tw + k * 1.9 + i; return V3(x + Math.cos(a) * sp * t * 1.4 + Math.cos(b) * 0.28 * Math.min(1, k), y + 0.8 + (hh - 0.8) * t, z + Math.sin(a) * sp * t * 1.4 + Math.sin(b) * 0.28 * Math.min(1, k)); });
    put('matte', tube(pts, (t) => 0.2 * (1 - 0.65 * t), 4, 7), col());
    const curve = new THREE.CatmullRomCurve3(pts);
    for (let k = 0; k < 5; k++) { const t = 0.2 + k / 6.2, p = curve.getPoint(t), b = k * 2.4; put('leaf', new THREE.CircleGeometry(0.2, 4), leaf(), at(p.x + Math.cos(b) * 0.14, p.y, p.z + Math.sin(b) * 0.14, r() - 0.5, -b, r(), 1, 0.7, 1)); }
  }
}
// 草むら
function tuft(x, y, z, s, col, r) {
  const c = shadeCol(col, r, 0.35);
  for (let i = 0; i < 9; i++) { const a = r() * TAU, l = s * (0.5 + r() * 0.8); const g = new THREE.ConeGeometry(0.035 * s, l, 3, 1); g.translate(0, l / 2, 0); put('leaf', g, c(), at(x + Math.cos(a) * 0.1 * s, y, z + Math.sin(a) * 0.1 * s, Math.sin(a) * 0.55 * r(), 0, -Math.cos(a) * 0.55 * r())); }
}
function rock(x, y, z, s, col, r) {
  const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), k = 1 + 0.28 * Math.sin(px * 7 / s + py * 5 / s + 2 * Math.sin(pz * 4 / s)); p.setXYZ(i, px * k, py * k * 0.62, pz * k); }
  g.computeVertexNormals(); put('rock', g, shadeCol(col, r)(), at(x, y, z, 0, r() * TAU, 0));
}

/* ---------- 生きもの ---------- */
const mesh = (g, col, m) => { const o = new THREE.Mesh(g, m || once('am' + col, () => new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }))); o.castShadow = true; return o; };
const add = (p, g, col, x, y, z, o = {}) => { const m = mesh(g, col, o.m); m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r); p.add(m); return m; };
const eye = (p, x, y, z, r, iris) => { add(p, ball(r, 10, 8), iris, x, y, z, { m: once('eye' + iris, () => new THREE.MeshStandardMaterial({ color: iris, emissive: iris, emissiveIntensity: 0.35, roughness: 0.15 })) }); add(p, ball(r * 0.5, 8, 6), '#100808', x, y, z + r * 0.7); add(p, ball(r * 0.17, 5, 4), '#fffef0', x + r * 0.22, y + r * 0.25, z + r * 1.12, { m: once('spark', () => new THREE.MeshBasicMaterial({ color: '#ffffff' })) }); };
// 正面は +z
function sifaka() {
  const g = new THREE.Group(), W = '#f4eee0', D = '#2a2026', O = '#c8702c';
  add(g, ball(0.36), W, 0, 0.45, 0, { s: [0.85, 1.25, 0.8] });
  const head = new THREE.Group(); head.position.set(0, 1.05, 0.08); g.add(head);
  add(head, ball(0.29, 16, 12), W, 0, 0, 0); add(head, ball(0.19, 14, 10), D, 0, -0.03, 0.17, { s: [1, 0.95, 0.8] });
  add(head, ball(0.09), D, 0, -0.1, 0.33, { s: [0.85, 0.75, 1.2] });
  for (const s of [-1, 1]) { eye(head, s * 0.095, 0.035, 0.3, 0.062, '#ffa020'); add(head, ball(0.085), W, s * 0.22, 0.2, -0.02); add(head, ball(0.05), D, s * 0.22, 0.2, 0.04); }
  add(head, ball(0.15), '#8a4a28', 0, 0.2, 0.02, { s: [1, 0.55, 1] });
  for (const s of [-1, 1]) {
    add(g, tube([V3(s * 0.22, 0.7, 0), V3(s * 0.55, 0.92, 0.1), V3(s * 0.6, 1.4, 0.05)], (t) => 0.1 - 0.04 * t, 6, 8), W, 0, 0, 0);
    add(g, ball(0.07), D, s * 0.6, 1.42, 0.05);
    add(g, tube([V3(s * 0.18, 0.25, 0), V3(s * 0.52, 0.28, 0.25), V3(s * 0.4, -0.2, 0.2)], (t) => 0.13 - 0.07 * t, 6, 8), s > 0 ? W : O, 0, 0, 0);
    add(g, ball(0.08), D, s * 0.4, -0.22, 0.22, { s: [1, 0.6, 1.4] });
  }
  add(g, tube([V3(0, 0.15, -0.2), V3(0.1, -0.5, -0.35), V3(0.3, -1, -0.2), V3(0.55, -0.9, -0.05)], (t) => 0.1 - 0.04 * t, 7, 14), W, 0, 0, 0);
  g.userData.head = head; return g;
}
function chameleon() {
  const g = new THREE.Group(), body = '#3aa860', band = '#e8b830';
  const skin = once('chamSkin', () => new THREE.MeshPhysicalMaterial({ map: canvasTex(256, (c, s) => { const r = rng(5); c.fillStyle = '#3ab068'; c.fillRect(0, 0, s, s); for (let i = 0; i < 9; i++) { c.fillStyle = i % 3 ? 'rgba(255,210,60,.75)' : 'rgba(40,110,200,.7)'; c.fillRect(i * s / 9, 0, s / 26 + r() * 9, s); } for (let i = 0; i < 1200; i++) { c.fillStyle = r() < 0.5 ? 'rgba(20,80,40,.4)' : 'rgba(230,255,150,.45)'; c.beginPath(); c.arc(r() * s, r() * s, 1 + r() * 3.4, 0, TAU); c.fill(); } }), roughness: 0.4, clearcoat: 0.6 }));
  const S = (geo, x, y, z, o = {}) => add(g, geo, body, x, y, z, Object.assign({ m: skin }, o));
  S(ball(1, 20, 14), 0, 1.15, -0.3, { s: [0.62, 0.92, 1.35] });
  S(ball(0.62, 18, 12), 0, 1.45, 0.95, { s: [0.85, 0.82, 1.15] });
  S(new THREE.ConeGeometry(0.34, 0.9, 10), 0, 2.02, 0.62, { r: [-0.75, 0, 0], s: [0.55, 1, 1] });
  add(g, tube([V3(-0.46, 1.24, 1.25), V3(0, 1.14, 1.68), V3(0.46, 1.24, 1.25)], 0.05, 5, 12), '#1a5030', 0, 0, 0);
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.5, 1.6, 1.12); e.userData.side = s; g.add(e); eyes.push(e);
    add(e, ball(0.27, 16, 12), band, 0, 0, 0, { m: skin });
    add(e, new THREE.TorusGeometry(0.12, 0.05, 8, 16), '#e87828', 0, 0, 0.245); add(e, ball(0.1), '#140c08', 0, 0, 0.23); add(e, ball(0.028, 6, 5), '#ffffff', 0.04, 0.05, 0.32, { m: once('spark', () => new THREE.MeshBasicMaterial({ color: '#ffffff' })) });
  }
  for (let i = 0; i < 16; i++) S(new THREE.ConeGeometry(0.07, 0.2, 5), 0, 2.07 - Math.abs(i - 6) ** 2 * 0.007, 0.5 - i * 0.11);
  for (const s of [-1, 1]) for (const z of [0.45, -0.85]) { add(g, tube([V3(s * 0.4, 0.85, z), V3(s * 0.82, 0.62, z + 0.12), V3(s * 0.62, 0.08, z + 0.05)], 0.13, 7, 8), body, 0, 0, 0, { m: skin }); S(ball(0.15), s * 0.62, 0.06, z + 0.05, { s: [1, 0.6, 1.3] }); }
  const curl = [V3(0, 1.1, -1.5), V3(0, 0.6, -2.2)];
  for (let i = 0; i <= 14; i++) { const a = 2.6 + i * 0.55, rr = 0.75 * (1 - i / 17); curl.push(V3(0, 0.15 + Math.sin(a) * rr * 0.9 + 0.2, -2.2 + Math.cos(a) * rr * -0.9 - 0.2)); }
  add(g, tube(curl, (t) => 0.27 * (1 - 0.85 * t), 8, 50), body, 0, 0, 0, { m: skin });
  g.userData.eyes = eyes; return g;
}
function lemur(seed) {
  const g = new THREE.Group(), r = rng(seed), F = '#a8a0a0', W = '#f4f0e8', D = '#241c20';
  add(g, ball(0.32), F, 0, 0.42, 0, { s: [0.85, 0.95, 1.15] }); add(g, ball(0.2), W, 0, 0.36, 0.14);
  const h = new THREE.Group(); h.position.set(0, 0.82, 0.3); g.add(h); add(h, ball(0.24, 14, 10), W, 0, 0, 0); add(h, ball(0.13), '#d8d0cc', 0, -0.07, 0.19); add(h, ball(0.05), D, 0, -0.05, 0.31);
  for (const s of [-1, 1]) { add(h, ball(0.085), D, s * 0.1, 0.04, 0.17, { s: [1, 1.1, 0.7] }); eye(h, s * 0.1, 0.045, 0.225, 0.048, '#ffb818'); add(h, new THREE.ConeGeometry(0.09, 0.19, 8), W, s * 0.17, 0.23, -0.02, { r: [0, 0, -s * 0.35] }); add(g, tube([V3(s * 0.18, 0.4, 0.15), V3(s * 0.22, 0.02, 0.28)], 0.075, 5, 4), F, 0, 0, 0); add(g, tube([V3(s * 0.2, 0.4, -0.2), V3(s * 0.34, 0.18, -0.05), V3(s * 0.25, 0.02, 0.02)], 0.09, 5, 6), F, 0, 0, 0); }
  const top = 2 + r() * 0.5, bend = (r() - 0.5) * 0.9, pts = [V3(0, 0.45, -0.35), V3(bend * 0.3, 0.9, -0.75), V3(bend, 1.5, -0.75), V3(bend * 1.3, top, -0.45), V3(bend, top - 0.1, -0.1)];
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i < 13; i++) add(g, tube([curve.getPoint(i / 13), curve.getPoint((i + 0.5) / 13), curve.getPoint((i + 1) / 13)], 0.105, 8, 3), i % 2 ? D : W, 0, 0, 0);
  g.userData.head = h; return g;
}
// 牛車。a へ向かう向きは -z（置いてから回す）
function zebu() {
  const g = new THREE.Group(), H = '#c8a890', D = '#4a3028', W = '#f0e4d0';
  add(g, ball(0.62, 16, 12), H, 0, 0.95, 0, { s: [0.85, 0.85, 1.5] }); add(g, ball(0.34), H, 0, 1.45, -0.4, { s: [0.9, 1.1, 1] });
  add(g, tube([V3(0, 1.1, -0.7), V3(0, 1.3, -1.15), V3(0, 1.28, -1.45)], (t) => 0.3 - 0.08 * t, 10, 8), H, 0, 0, 0);
  add(g, ball(0.3, 14, 10), H, 0, 1.22, -1.55, { s: [0.85, 0.9, 1.1] }); add(g, ball(0.17), W, 0, 1.08, -1.82, { s: [1.1, 0.85, 1] });
  for (const s of [-1, 1]) {
    add(g, tube([V3(s * 0.18, 1.45, -1.5), V3(s * 0.55, 1.75, -1.55), V3(s * 0.5, 2.3, -1.45)], (t) => 0.09 * (1 - 0.85 * t), 7, 10), W, 0, 0, 0);
    add(g, ball(0.13), H, s * 0.36, 1.28, -1.4, { s: [1.5, 0.5, 0.8] });
    add(g, ball(0.045), '#100808', s * 0.21, 1.32, -1.76); add(g, ball(0.03), D, s * 0.08, 1.08, -1.98);
    for (const z of [-0.55, 0.6]) { add(g, new THREE.CylinderGeometry(0.11, 0.08, 0.75, 8), H, s * 0.32, 0.38, z); add(g, new THREE.CylinderGeometry(0.11, 0.13, 0.14, 8), D, s * 0.32, 0.05, z); }
  }
  add(g, tube([V3(0, 1.3, 0.85), V3(0.05, 0.8, 1.05), V3(0, 0.35, 1.0)], 0.045, 5, 8), D, 0, 0, 0);
  return g;
}
// 御者。頭と肩と腕のある普通の人
function driver() {
  const g = new THREE.Group(), skin = '#8a5434', shirt = '#3a78b0', cloth = '#d8a040';
  add(g, new THREE.CylinderGeometry(0.24, 0.29, 0.62, 12), shirt, 0, 0.5, 0); add(g, ball(0.27), shirt, 0, 0.78, 0, { s: [1.25, 0.6, 0.85] });
  add(g, new THREE.CylinderGeometry(0.08, 0.09, 0.12, 8), skin, 0, 0.96, 0); add(g, ball(0.2, 16, 12), skin, 0, 1.16, 0, { s: [0.95, 1.08, 1] });
  add(g, new THREE.CylinderGeometry(0.18, 0.22, 0.17, 14), '#e8c878', 0, 1.34, 0); add(g, new THREE.CylinderGeometry(0.4, 0.42, 0.04, 18), '#e8c878', 0, 1.27, 0);
  for (const s of [-1, 1]) { eye(g, s * 0.07, 1.17, -0.18, 0.028, '#f0e8e0'); add(g, tube([V3(s * 0.3, 0.76, 0), V3(s * 0.4, 0.5, -0.2), V3(s * 0.16, 0.52, -0.55)], 0.075, 7, 8), shirt, 0, 0, 0); add(g, ball(0.085), skin, s * 0.16, 0.52, -0.57); add(g, tube([V3(s * 0.14, 0.2, 0), V3(s * 0.2, 0.2, -0.5), V3(s * 0.2, -0.3, -0.6)], 0.11, 7, 8), cloth, 0, 0, 0); }
  return g;
}
function moth() {
  const g = new THREE.Group(), wm = once('wing', () => new THREE.MeshStandardMaterial({ map: tx('wing'), side: THREE.DoubleSide, roughness: 0.6, emissive: '#806050', emissiveIntensity: 0.5, emissiveMap: tx('wing') }));
  const wing = (pts) => { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i < pts.length; i += 3) s.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); const q = new THREE.ShapeGeometry(s, 10); const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 3, u.getY(i) / 3 + 0.5); q.rotateX(-PI / 2); return q; };
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.userData.s = s; g.add(w); wings.push(w);
    for (const [geo, y] of [[wing([[0.5, 1.5], [2.6, 2.4], [3.1, 1.6], [2.8, 0.5], [1.5, 0], [0, 0]]), 0.02], [wing([[1.4, -0.1], [2.3, -0.8], [1.7, -1.7], [1.1, -2.4], [0.2, -1.2], [0, 0]]), 0]]) { const m = mesh(geo, '#fff', wm); m.scale.x = s; m.position.y = y; w.add(m); }
  }
  add(g, ball(0.45, 14, 10), '#c89878', 0, -0.1, 0.55, { s: [0.7, 0.7, 2] }); add(g, ball(0.36, 14, 10), '#e8d0b0', 0, 0.02, -0.55);
  for (const s of [-1, 1]) { add(g, ball(0.14), '#401830', s * 0.24, 0.12, -0.8); add(g, ball(0.04, 6, 5), '#ffffff', s * 0.27, 0.2, -0.9); add(g, tube([V3(s * 0.1, 0.2, -0.75), V3(s * 0.45, 0.8, -1.2), V3(s * 0.95, 0.9, -1.5)], 0.035, 4, 10), '#f0d8a0', 0, 0, 0); add(g, ball(0.09), '#ffe0a0', s * 0.95, 0.9, -1.5); }
  g.userData.wings = wings; return g;
}
// 花。五枚の花びらが反り返り、糸の束が下がる
function flowerGeo() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.PlaneGeometry(0.34, 0.6, 2, 4), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k), v = p.getY(k) + 0.3, w = Math.sin(v / 0.6 * PI * 0.85) + 0.25; p.setXYZ(k, u * w, -v * v * 0.55 + u * u * 1.6, v); }
    g.rotateY(i / 5 * TAU); parts.push(g);
  }
  const core = new THREE.SphereGeometry(0.14, 6, 4); core.translate(0, -0.1, 0); parts.push(core);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, g = new THREE.ConeGeometry(0.014, 0.42, 3, 1); g.translate(0, -0.21, 0); g.rotateZ(Math.cos(a) * 0.55); g.rotateX(Math.sin(a) * 0.55); g.translate(0, -0.1, 0); parts.push(g); }
  const list = parts.map((g, i) => { const h = g.index ? g.toNonIndexed() : g; const n = h.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color(i < 5 ? '#f4e6c4' : i === 5 ? '#ffc840' : '#ffe8a0'); for (let k = 0; k < n; k++) col.toArray(c, k * 3); h.setAttribute('color', new THREE.BufferAttribute(c, 3)); h.computeVertexNormals(); return h; });
  return mergeGeometries(list);
}

// 締めの大きな花。反って垂れる長い白い花びらと、ふさのしべ
function hangGeo() {
  const parts = [], paint = (g, col) => { const h = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(h.attributes)) if (n !== 'position') h.deleteAttribute(n); h.computeVertexNormals(); const n = h.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(); for (let i = 0; i < n; i++) { if (typeof col === 'function') k.copy(col(h.attributes.position.getY(i))); else k.set(col); k.toArray(c, i * 3); } h.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(h); };
  const root = new THREE.Color('#e8d890'), white = new THREE.Color('#fffaf0'), tmp = new THREE.Color();
  for (let i = 0; i < 5; i++) {
    const g = new THREE.PlaneGeometry(1, 1, 2, 9), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k), t = p.getY(k) + 0.5, w = 0.34 * Math.sin(PI * Math.min(1, t * 0.86 + 0.1)); p.setXYZ(k, u * w, 0.22 * Math.sin(t * PI * 0.8) - 0.75 * t * t * t + u * u * 0.18, 0.08 + 0.95 * Math.sin(t * PI * 0.55)); }
    g.rotateY(i / 5 * TAU); paint(g, (y) => tmp.copy(root).lerp(white, smooth(0.12, -0.2, Math.abs(y - 0.1) - 0.1)));
  }
  paint(tube([V3(0, 0.05, 0), V3(0, -0.45, 0)], 0.07, 6, 2), '#f4ead0');
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 30), end = V3(Math.cos(a) * q * 0.46, -0.98 + q * q * 0.22, Math.sin(a) * q * 0.46);
    paint(tube([V3(0, -0.36, 0), V3(end.x * 0.35, -0.68, end.z * 0.35), end], 0.011, 3, 4), '#fff0c8');
    const tip = new THREE.OctahedronGeometry(0.038); tip.translate(end.x, end.y, end.z); paint(tip, '#ffc848');
  }
  return mergeGeometries(parts);
}

// 動かない部品をまとめて、描く回数を減らす。頭や目のような子の組はそのまま
const paintMat = () => once('mPaint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
function bake(node, shadow = true) {
  const by = new Map(), drop = [];
  for (const o of node.children) {
    if (!o.isMesh || o.isInstancedMesh) { bake(o, shadow); continue; }
    o.updateMatrix();
    const plain = !o.material.vertexColors && !o.material.map && o.material.isMeshStandardMaterial && o.material.emissive.getHex() === 0 && !o.material.clearcoat && o.material.roughness === 0.75;
    const m = plain ? paintMat() : o.material, g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
    if (o.scale.x * o.scale.y * o.scale.z < 0) { const p = g.attributes; for (const k of ['position', 'normal', 'uv']) { const a = p[k]; if (!a) continue; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const t = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = t; } } }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (plain || !g.attributes.color) {
      const n = g.attributes.position.count, col = new Float32Array(n * 3), c = plain ? o.material.color : C.set('#ffffff');
      for (let i = 0; i < n; i++) c.toArray(col, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    (by.get(m) || by.set(m, []).get(m)).push(g); drop.push(o);
  }
  node.remove(...drop);
  for (const [m, list] of by) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow && m.type === 'MeshStandardMaterial' && m.vertexColors; node.add(o); }
  return node;
}

/* ---------- 空と光 ---------- */
// 0 夜明け 1 昼 2 夕焼け 3 夜
const SKY = [['#3a4c8a', '#a8b8e0', '#ffd8c0'], ['#2a7ae0', '#8ccaf8', '#fff0d0'], ['#3a1a50', '#d8405a', '#ffb050'], ['#03051a', '#101a48', '#2a3a70']];
const mixCol = (list, n) => { const k = clamp(n, 0, 2.999), i = k | 0; return new THREE.Color(list[i]).lerp(C.set(list[i + 1]), k - i); };
const num = (list, n) => { const k = clamp(n, 0, 2.999), i = k | 0; return mix(list[i], list[i + 1], k - i); };
const skyAt = (n, k) => mixCol(SKY.map((s) => s[k]), n);
function paintSky(g, W, H, n) {
  const r = rng(11), css = (c) => '#' + c.getHexString();
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, css(skyAt(n, 0))); q.addColorStop(0.36, css(skyAt(n, 1))); q.addColorStop(0.66, css(skyAt(n, 2))); q.addColorStop(1, css(skyAt(n, 2))); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const glow = (x, y, w, col, a, sy = 1) => { const k = g.createRadialGradient(0, 0, 0, 0, 0, w); k.addColorStop(0, `rgba(${col},${a})`); k.addColorStop(0.4, `rgba(${col},${a * 0.35})`); k.addColorStop(1, `rgba(${col},0)`); g.save(); g.translate(x, y); g.scale(1, sy); g.fillStyle = k; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); };
  const night = smooth(2.3, 3, n), eve = 1 - Math.min(1, Math.abs(n - 2)), dawn = 1 - Math.min(1, n);
  if (night > 0) {
    g.globalAlpha = night;
    for (let i = 0; i < 120; i++) { const t = r(), o = (r() + r() - 1) * 120; glow(W * (0.15 + t * 0.7) + o, H * (0.6 - t * 0.62) + o * 0.6, 40 + r() * 110, ['130,130,220', '200,160,220', '110,170,230'][i % 3], 0.14); }
    for (let i = 0; i < 2600; i++) { const band = i < 1700, t = r(), o = (r() + r() + r() - 1.5) * 130, x = band ? W * (0.15 + t * 0.7) + o : r() * W, y = band ? H * (0.6 - t * 0.62) + o * 0.6 : r() * H * 0.7; g.fillStyle = `rgba(${i % 4 ? '225,232,255' : '255,225,190'},${0.3 + r() * 0.7})`; const s = 0.5 + r() ** 6 * 3; g.fillRect(x, y, s, s); }
    g.globalAlpha = 1;
  }
  if (eve > 0) { glow(W * 0.52, H * 0.5, 620, '255,150,60', 0.9 * eve, 0.6); glow(W * 0.52, H * 0.5, 190, '255,230,160', eve); g.fillStyle = `rgba(255,238,190,${eve})`; g.beginPath(); g.arc(W * 0.52, H * 0.5, 62, 0, TAU); g.fill(); }
  if (dawn > 0) { glow(W * 0.3, H * 0.55, 500, '255,200,170', 0.7 * dawn, 0.5); g.fillStyle = `rgba(235,240,255,${dawn * 0.8})`; for (let i = 0; i < 160; i++) g.fillRect(r() * W, r() * H * 0.35, 1.6, 1.6); }
  // 雲。長く伸びて、下の端が光る
  for (let i = 0; i < 46; i++) { const x = r() * W, y = H * (0.08 + r() * 0.5), w = 60 + r() * 220, col = n > 2.5 ? '70,80,130' : eve > 0.3 ? (i % 2 ? '255,120,90' : '120,40,90') : dawn > 0.3 ? '245,195,200' : '255,255,255'; glow(x, y, w, col, 0.45, 0.11); if (eve > 0.3) glow(x, y + w * 0.04, w * 0.6, '255,200,110', 0.5 * eve, 0.05); }
}

/* ---------- 組み立て ---------- */
let S0 = null;
function build(kit) {
  const { group, anim, lv, world } = kit;
  bins = new Map(); TIPS.length = 0;
  const r = rng(2026);
  // 道の通る点。手前に立つ物が道を隠さないかを見る
  const road = [];
  for (const s of lv.sheets) for (let n = 0; n < s.pts.length; n += 3) road.push(s.pts[n]);
  for (const c of lv.cells.values()) road.push([c.x + 0.5, c.h[0], c.z + 0.5]);
  for (const m of world.movers) if (m.a) for (let i = 0; i <= 12; i++) road.push([mix(m.a[0], m.b[0], i / 12), mix(m.a[1], m.b[1], i / 12), mix(m.a[2], m.b[2], i / 12)]);
  // (x,z) に半径 rr の物を立てるとき、道を隠さず突き抜けない高さの上限
  const room = (x, z, rr, slope = 0.66) => {
    let top = 99;
    for (const [px, py, pz] of road) {
      const dx = x - px, dz = z - pz, t = (dx + dz) * Math.SQRT1_2, l = Math.abs(dx - dz) * Math.SQRT1_2;
      if (Math.hypot(dx, dz) < rr + 1.2) top = Math.min(top, py - 0.9);
      else if (t > 0 && l < rr + 0.5) top = Math.min(top, py - 0.2 + t * slope);
    }
    return top;
  };

  const RV = (x, z) => [((x + 5.5) + (z - 11.4)) * Math.SQRT1_2, ((x + 5.5) - (z - 11.4)) * Math.SQRT1_2];
  const bend = (s) => 1.1 * Math.sin(s * 0.3) * smooth(2, 7, Math.abs(s));
  const rvXZ = (s, q) => [-5.5 + (s + q + bend(s)) * Math.SQRT1_2, 11.4 + (s - q - bend(s)) * Math.SQRT1_2];
  const C2 = new THREE.Color();
  // 地面。場所ごとに色を分ける: 並木道は赤土、とげの森は白い砂、川は深い緑
  {
    const g = new THREE.PlaneGeometry(230, 210, 90, 80); g.rotateX(-PI / 2); g.translate(-12, 0, 0);
    const p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = -2.3 + 0.55 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * Math.cos(z * 0.17) + 0.25 * Math.sin(x * 0.67 + z * 0.51); p.setXYZ(i, x, y, z); u.setXY(i, x / 6, z / 6); }
    g.computeVertexNormals();
    const red = new THREE.Color('#b8502c'), ochre = new THREE.Color('#d88a48'), plum = new THREE.Color('#6a2c34'), grey = new THREE.Color('#646080'), sand = new THREE.Color('#f2e8cc'), sand2 = new THREE.Color('#d4c4a0'), green = new THREE.Color('#2c5a30'), moss = new THREE.Color('#1c4430');
    put('soil', g, (x, y, z) => {
      C.copy(red).lerp(ochre, clamp(0.5 + 0.8 * Math.sin(x * 0.11 + 2 * Math.sin(z * 0.09)), 0, 1)).lerp(plum, clamp(Math.sin(x * 0.07 - z * 0.13 + 1) * 0.9, 0, 0.7));
      C.lerp(grey, smooth(26, 40, x));
      const [rs, rq] = RV(x, z), wild = 0.5 + 0.5 * Math.sin(x * 0.5 + Math.sin(z * 0.37) * 2);
      C.lerp(C2.copy(sand).lerp(sand2, wild * 0.7), smooth(1, 6, x + Math.sin(z * 0.4)) * smooth(36, 31, x) * smooth(-4, 3, z) * smooth(46, 40, z));
      C.lerp(C2.copy(green).lerp(moss, wild), smooth(16, 10, Math.abs(rq)) * smooth(-20, -12, rs) * smooth(20, 13, rs));
      return C;
    });
  }
  // 草と石
  for (let i = 0; i < 480; i++) {
    const x = -112 + r() * 185, z = -90 + r() * 165;
    let near = 99; for (let k = 0; k < road.length; k += 3) near = Math.min(near, Math.hypot(x - road[k][0], z - road[k][2]));
    if (near > 17) continue;
    if (x > 32) { if (i % 3 === 0) rock(x, -2, z, 0.5 + r(), '#8a86a0', r); } else tuft(x, -2.4, z, 0.7 + r() * 0.9, x < -30 ? '#d8a050' : x > 5 ? '#b8b478' : '#3c8844', r);
  }

  // 1 石の針の森
  for (let i = 0; i < 300; i++) {
    const x = 27 + r() * 48, z = 19 + r() * 40, w = 0.3 + r() ** 2 * 1.6, top = Math.min(room(x, z, w), 6.6 + 2.6 * Math.sin(x * 0.5) * Math.cos(z * 0.4) + r() * 1.6 - Math.max(0, x + z - 100) * 0.25);
    const h = top + 2.8; if (h < 1.2) continue;
    needle(x, -2.8 + h / 2, z, h, w * Math.min(1, h / 4), r);
    if (r() < 0.14) tuft(x + 0.3, top - 0.5, z + 0.3, 0.55, '#7a9050', r);
  }
  // 奥にそびえる刃の壁
  for (let i = 0; i < 150; i++) { const t = r(), x = 26 + t * 36 + r() * 7, z = 46 - t * 34 - r() * 9 - 10; const h = Math.min(room(x, z, 1.4), 6 + r() * 9) + 3; if (h > 2) needle(x, -3 + h / 2, z, h, 0.7 + r() * 0.9, r); }
  // 出発の岩棚を岩で縁取る
  for (let i = 0; i < 34; i++) { const t = i / 34 * 4, e = t % 1, k = t | 0, x = k === 0 ? 58 + e * 4 : k === 1 ? 62 : k === 2 ? 62 - e * 4 : 58, z = k === 0 ? 38 : k === 1 ? 38 + e * 4 : k === 2 ? 42 : 42 - e * 4; if (Math.hypot(x - 58, z - 38) > 1.6) rock(x, 7.45, z, 0.35 + r() * 0.35, '#b8bccc', r); }
  // 道の下を支える石の柱と、縁の小石
  for (const s of lv.sheets) {
    const skin = s.skin || s.mat, W = s.nu + 1;
    if (skin === 'stone' || skin === 'bridge') for (let i = 0; i <= s.nu; i += 2) for (const j of [0, s.nv]) {
      const p = s.pts[j * W + i];
      if (skin === 'stone') rock(p[0], p[1] - 0.45, p[2], 0.28 + r() * 0.22, '#9a96b0', r);
      else { put('matte', new THREE.CylinderGeometry(0.05, 0.06, 1.1, 5), '#6a4028', at(p[0], p[1] + 0.25, p[2])); }
    }
    if (skin === 'bridge') for (const j of [0, s.nv]) put('matte', tube([...Array(9)].map((_, k) => { const p = s.pts[j * W + Math.round(k / 8 * s.nu)]; return V3(p[0], p[1] + 0.8 - 0.3 * Math.sin(k / 8 * PI), p[2]); }), 0.05, 5, 20), '#c8a068');
    if (skin === 'redsoil' || skin === 'avenue' || skin === 'sprout') for (let i = 0; i <= s.nu; i += 1) for (const j of [0, s.nv]) {
      const p = s.pts[j * W + i];
      if (i % 2) tuft(p[0], p[1] - 0.1, p[2], 0.45 + r() * 0.35, skin === 'sprout' ? '#70b048' : skin === 'redsoil' ? '#a8b064' : '#d0a048', r);
      else if (skin !== 'sprout') rock(p[0], p[1] - 0.45, p[2], 0.3 + r() * 0.3, skin === 'redsoil' ? '#d8ccac' : '#b0583a', r);
    }
    if (skin === 'river') for (let i = 0; i <= s.nu; i += 2) for (const j of [0, s.nv]) { const p = s.pts[j * W + i]; rock(p[0], p[1] - 0.15, p[2], 0.35 + r() * 0.35, '#8a8088', r); if (i % 4 === 0) tuft(p[0], p[1] - 0.2, p[2], 1.1, '#58a048', r); }
    if (skin === 'slide') for (const j of [0, s.nv]) put('rock', tube([...Array(12)].map((_, k) => { const p = s.pts[j * W + Math.round(k / 11 * s.nu)]; return V3(p[0], p[1] - 0.25, p[2]); }), 0.34, 7, 30), '#6a7038');
    if (skin === 'root' || skin === 'knot' || skin === 'net') {
      for (const j of skin === 'net' ? [s.nv] : [0, s.nv]) put('bark', tube([...Array(12)].map((_, k) => { const p = s.pts[j * W + Math.round(k / 11 * s.nu)]; return V3(p[0], p[1] - (skin === 'net' ? 0.05 : 0.2), p[2]); }), skin === 'net' ? 0.14 : 0.24, 7, 30), skin === 'net' ? '#8a9050' : '#9a5a48');
    }
    // 足もとを支える根や赤土の段
    if (skin === 'redsoil' || skin === 'avenue' || skin === 'sprout' || skin === 'root' || skin === 'knot' || skin === 'slide') for (let i = 3; i <= s.nu; i += 7) {
      const p = s.pts[Math.round(s.nv / 2) * W + i], h = p[1] + 2.3;
      if (h > 0.8) { const g = new THREE.CylinderGeometry(0.85, 1.35, h, 9, 3), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const a = Math.atan2(q.getZ(k), q.getX(k)), m = 1 + 0.22 * Math.sin(a * 5 + i) + 0.14 * Math.sin(q.getY(k) * 5); q.setX(k, q.getX(k) * m); q.setZ(k, q.getZ(k) * m); } g.computeVertexNormals(); put('rock', g, skin === 'root' || skin === 'knot' ? '#6a4434' : skin === 'redsoil' ? '#bcaa8a' : skin === 'slide' ? '#56603a' : '#a84a2c', at(p[0], p[1] - 0.5 - h / 2, p[2])); }
    }
  }
  // 2 とげの森。ねじれた細い灰緑の木が、列になって高く立つ
  for (let row = 0; row < 12; row++) for (let col = 0; col < 11; col++) {
    const x = 3 + col * 3.1 + (row % 2) * 1.5 + (r() - 0.5) * 0.8, z = 1 + row * 3.3 + (r() - 0.5) * 0.8, [rs, rq] = RV(x, z);
    if ((Math.abs(rq) < 6.8 && rs < 14) || Math.hypot(x - 9, z - 15.5) < 4.5 || Math.hypot(x - 12, z - 19) < 3.5 || x > 28.5) continue;
    const top = Math.min(room(x, z, 0.9, 0.24), 8.5 + r() * 4), h = top + 2.4; if (h < 2.4) continue;
    didierea(x, -2.4, z, Math.min(h, 8 + r() * 5), r);
  }
  // カメレオンの奥の木立
  for (let i = 0; i < 12; i++) { const x = 7.6 + (i % 8) * 1.05 + r() * 0.5, z = 7.4 - (i > 7 ? 2.2 : 0) - r(), h = Math.min(room(x, z, 0.6, 0.3), 6 + r() * 2) + 2.4; if (h > 3.5) didierea(x, -2.4, z, h, r); }
  const animals = [];
  const place = (o, x, y, z, ry, s = 1) => { bake(o); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); group.add(o); animals.push(o); return o; };
  // カメレオンは舌の着く先の向こうで待つ
  const cham = place(chameleon(), 8.7, 2.3, 15.4, 0.68, 2.05);
  put('bark', tube([V3(11.4, -2.4, 20), V3(10.4, 1.6, 17.6), V3(8.6, 2.3, 15.4), V3(6.4, 2.3, 13.2), V3(4.6, 3.4, 12.6)], (t) => 0.8 * (1 - 0.6 * t), 10, 30), '#a49a88');
  anim.push((t) => { cham.userData.eyes.forEach((e, i) => e.rotation.set(Math.sin(t * 0.9 + i * 2.4) * 0.3, e.userData.side * 0.3 + Math.sin(t * 0.63 + i * 4) * 0.45, 0)); cham.position.y = 2.3 + Math.sin(t * 1.1) * 0.05; });
  // 木の上のシファカ
  for (const [x, y, z] of [[24.5, 4.2, 23.5], [14.6, 4.3, 29.5], [28.4, 3.6, 25.4]]) {
    didierea(x + 0.2, -2.4, z - 0.8, y + 4.2, r);
    put('bark', tube([V3(x, -2.4, z), V3(x - 0.1, y * 0.5, z - 0.1), V3(x, y, z)], 0.28, 8, 8), '#9a8c7a');
    const s = place(sifaka(), x, y + 0.2, z + 0.2, PI / 4, 1.45); anim.push((t) => { s.userData.head.rotation.y = Math.sin(t * 0.8 + x) * 0.5; s.position.y = y + 0.2 + Math.max(0, Math.sin(t * 2.6 + x)) ** 8 * 0.5; });
  }

  // 3 川。緑の谷を奥から手前へ流れ、道の下をくぐる。板の水は隠し、流れはここで描く
  for (const o of group.children) if (o.userData.plain) o.visible = false;
  {
    const grid = (ns, nq, s0, s1, fq, fy, col) => {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= ns; j++) for (let i = 0; i <= nq; i++) { const sv = mix(s0, s1, j / ns), q = fq(i / nq, sv), [x, z] = rvXZ(sv, q); pos.push(x, fy(q, sv), z); uv.push(q / 4, sv / 5); }
      for (let j = 0; j < ns; j++) for (let i = 0; i < nq; i++) { const a = j * (nq + 1) + i, b = a + nq + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const bankY = (q, sv) => { const a = Math.abs(q), lumpy = 0.18 * Math.sin(sv * 1.7 + q) * Math.sin(q * 1.3); if (a < 3.2) return 1.5; if (a < 4.6) return mix(1.5, 2.75, smooth(3.2, 4.6, a)) + lumpy * 0.5; return mix(2.75 + lumpy, -2.6, smooth(6.6, 10.5, a)); };
    const lo = new THREE.Color('#14301e'), hi = new THREE.Color('#4c8438'), wet = new THREE.Color('#566450');
    put('matte', grid(30, 44, -8.5, 13, (u) => mix(-10.5, 10.5, u), bankY), (x, y, z) => { C.copy(lo).lerp(hi, smooth(-1, 3, y) * (0.6 + 0.4 * Math.sin(x * 2.1) * Math.sin(z * 1.8))); return C.lerp(wet, smooth(2.5, 1.7, y)); });
    const stream = canvasTex(512, (g, sz) => { const q = rng(31); g.fillStyle = '#1f7468'; g.fillRect(0, 0, sz, sz); noiseDots(g, sz, q, 200, '#0c4440', '#3aa090', 30, 0.5); strokes(g, sz, q, 260, ['#bff0dc', '#6cc8b4', '#e8fff4'], 90, PI / 2, 0.2, 3, 0.55); });
    stream.wrapS = stream.wrapT = THREE.RepeatWrapping;
    const water = new THREE.Mesh(grid(36, 6, -8, 12.6, (u) => mix(-4.1, 4.1, u), () => 2.38), new THREE.MeshStandardMaterial({ map: stream, roughness: 0.18, metalness: 0.1, emissive: '#1a3a34', emissiveMap: stream, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
    water.receiveShadow = true; group.add(water); anim.push((t) => { stream.offset.y = -t * 0.22; });
    // 手前の端は短い滝になって落ちる
    const fall = new THREE.Mesh(grid(8, 6, 12.6, 14, (u) => mix(-3.6, 3.6, u), (q, sv) => 2.38 - (sv - 12.6) ** 2 * 2.4), water.material); group.add(fall);
    // 岸の石、水草、蓮
    for (let i = 0; i < 70; i++) {
      const sv = -8 + r() * 21, side = i % 2 ? 1 : -1, q = side * (3.4 + r() * 0.9), [x, z] = rvXZ(sv, q);
      if (i % 3 === 0) rock(x, 2.3, z, 0.3 + r() * 0.45, '#8c9a80', r); else tuft(x, 2.2, z, 0.9 + r() * 0.8, i % 4 ? '#58a848' : '#8cc858', r);
    }
    for (let i = 0; i < 22; i++) { const sv = -6 + r() * 17, q = (i % 2 ? 1 : -1) * (1.6 + r() * 1.6), [x, z] = rvXZ(sv, q); if (room(x, z, 0.4) < 1.4) continue; put('leaf', new THREE.CircleGeometry(0.3 + r() * 0.35, 9, 0.4, TAU - 0.4), shadeCol('#54a850', r)(), at(x, 2.42, z, -PI / 2, 0, r() * 6)); if (i % 5 === 0) put('glow', ball(0.11, 8, 6), '#ffc8e0', at(x, 2.52, z)); }
    // 木かげをつくる丸い葉の木
    const crown = (x, y, z, s) => { for (let k = 0; k < 6; k++) { const a = k * 2.4, g = new THREE.IcosahedronGeometry(s * (0.55 + r() * 0.35), 1); put('matte', g, (px, py) => C.set('#163c24').lerp(C2.set(k % 2 ? '#4f9a40' : '#2f7c46'), smooth(y - s * 0.7, y + s * 0.9, py)), at(x + Math.cos(a) * s * 0.75 * (k ? 1 : 0), y + (r() - 0.5) * s * 0.7, z + Math.sin(a) * s * 0.75 * (k ? 1 : 0), 0, r() * 6, 0, 1, 0.7, 1)); } for (let k = 0; k < 12; k++) { const a = r() * TAU, rr = s * (0.6 + r() * 0.8); put('leaf', new THREE.CircleGeometry(0.22, 5), shadeCol('#6cb448', r, 0.5)(), at(x + Math.cos(a) * rr, y + (r() - 0.35) * s, z + Math.sin(a) * rr, r() * 2 - 1, r() * 6, r(), 1, 0.55, 1)); } };
    for (let i = 0; i < 28; i++) {
      const sv = -13 + r() * 22, q = (i % 2 ? 1 : -1) * (6 + r() * 7), [x, z] = rvXZ(sv, q);
      if (Math.hypot(x + 14.4, z - 7) < 10.5 || Math.hypot(x - 13.5, z - 9) < 5) continue;
      const s = 1.2 + r(), top = Math.min(room(x, z, s * 1.4), 4 + r() * 4); if (top < 1) continue;
      put('bark', tube([V3(x, -2.4, z), V3(x + r() - 0.5, (top - 2.4) / 2, z + r() - 0.5), V3(x, top - s * 0.5, z)], 0.18, 5, 5), '#6a5a48'); crown(x, top - s * 0.4, z, s);
    }
    // 奥の泉の岩
    for (let i = 0; i < 16; i++) { const [x, z] = rvXZ(-8.3 - r() * 0.8, -4 + i * 0.55); rock(x, 2 + r() * 0.8, z, 0.6 + r() * 0.5, '#5c7860', r); }
    // 倒木の上の、しっぽを立てた列。顔は玉を追う
    [[2.6, 8.1, 3.7], [0.5, 7.7, 4.2], [-1.6, 8.0, 3.6], [-3.7, 7.6, 4.1], [-5.8, 8.2, 3.5], [4.9, 8.6, 3.3]].forEach(([x, z, y], i) => {
      rock(x, y - 0.55, z, 0.95, '#6c8260', r); put('rock', new THREE.CylinderGeometry(0.55, 0.9, y + 1.2, 8), '#56684a', at(x, (y - 0.8 + 0.8) / 2 - 1, z));
      const l = place(lemur(40 + i), x, y - 0.05, z, PI / 4, 1.75), head = l.userData.head; head.scale.setScalar(1.25);
      anim.push((t, w) => { const d = Math.atan2(w.ball.x - x, w.ball.z - z) - l.rotation.y, a = clamp(Math.atan2(Math.sin(d), Math.cos(d)), -0.9, 0.9); head.rotation.y = a; head.rotation.x = clamp((y + 1.4 - w.ball.y) * 0.08, -0.2, 0.3); });
    });
  }
  // 苔むした崖
  for (let i = 0; i < 26; i++) { const x = 10 - i * 1.15, z = 3.2 - 1.2 * Math.sin(i * 0.5); if (x < -9) continue; const h = Math.min(room(x, z, 1.3), 3.6 + 1.2 * Math.sin(i * 1.7)) + 2.4; if (h < 1) continue; const g = new THREE.CylinderGeometry(0.75, 1.25, h, 9, 8), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const a = Math.atan2(q.getZ(k), q.getX(k)), m = 1 + 0.2 * Math.sin(a * 7 + i) + 0.1 * Math.sin(q.getY(k) * 6 + i); q.setX(k, q.getX(k) * m); q.setZ(k, q.getZ(k) * m); } g.computeVertexNormals(); put('rock', g, (px, py) => C.set(Math.sin(py * 3.2) > 0.3 ? '#5c7450' : Math.sin(py * 7) > 0.5 ? '#98a878' : '#3c4c3c'), at(x, -2.4 + h / 2, z)); tuft(x, -2.4 + h, z, 1.3, '#68b044', r); }

  // 4 幹の中の丸い空洞。壁は内向きの面だけなので、手前側は見通せる。上の丸い穴から光が落ちる
  const trunk = new THREE.Group(); group.add(trunk);
  const drips = [];
  const lip = new THREE.Group(); trunk.add(lip);
  {
    const rest = bins; bins = new Map();
    const cx = -14.4, cz = 7.2, R = 9.2, y0 = -2.4, H = 22, seg = 96, rings = 40, gap = -2.3, HY = 10.6, HR = 2.3;
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const radius = (a, y) => R * (1 + 0.035 * Math.sin(a * 11 + y * 0.5) + 0.04 * Math.sin(a * 5 - y * 0.9)) * (1 - 0.34 * smooth(10, 19, y)) + 0.5 * smooth(2, -2.4, y);
    const P = (a, y, inset = 0) => { const k = radius(a, y) - inset; return V3(cx + Math.cos(a) * k, y, cz + Math.sin(a) * k); };
    const hole = (a, y) => Math.hypot(wrap(a - gap) * 6.6, y - HY);
    const door = (a, y) => y < 8.6 && Math.abs(wrap(a - gap - 0.12)) < 0.33 - 0.01 * Math.max(0, y - 6) * 8;
    {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, y = y0 + j / rings * H + (j === rings ? Math.sin(a * 9) * 0.6 : 0), p = P(a, y); pos.push(p.x, p.y, p.z); uv.push(i / seg * 16, j / rings * 6); }
      for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i, b = a + seg + 1, ang = (i + 0.5) / seg * TAU, y = y0 + (j + 0.5) / rings * H;
        if (hole(ang, y) < HR || door(ang, y)) continue;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const teal = new THREE.Color('#2a7c7a'), brown = new THREE.Color('#6a4430'), umber = new THREE.Color('#2a1a18'), pale = new THREE.Color('#d8f4e0'), moss = new THREE.Color('#48a898');
      put('bark', g, (x, y, z) => {
        const a = Math.atan2(z - cz, x - cx);
        C.copy(teal).lerp(brown, smooth(2, 7.5, y + Math.sin(a * 7) * 1.2)).lerp(umber, smooth(13, 19, y));
        if (Math.sin(a * 13 + Math.sin(y * 0.7) * 2) > 0.72) C.lerp(moss, 0.75 * smooth(12, 6, y));
        if (Math.sin(a * 37 + y * 0.6) > 0.55) C.multiplyScalar(0.68);
        C.lerp(pale, smooth(HR + 2.6, HR - 0.2, hole(a, y)));
        return C.multiplyScalar(1 - 0.55 * smooth(0.6, 1.7, Math.abs(wrap(a - gap))));
      });
    }
    // 穴のふちと、そこから見える空
    const rim = (rr, th, col) => put('bark', tube([...Array(17)].map((_, i) => { const t = i / 16 * TAU, a = gap + Math.cos(t) * rr / 6.6, y = HY + Math.sin(t) * rr; return P(a, y, 0.15); }), th, 7, 48), col);
    rim(HR, 0.42, '#a88060'); rim(HR + 0.8, 0.22, '#5a3c2c');
    {
      const pos = [], cols = [], idx = [], c0 = new THREE.Color('#e8fbff'), c1 = new THREE.Color('#58a8f0');
      const q = P(gap, HY, -0.5); pos.push(q.x, q.y, q.z); c0.toArray(cols, 0);
      for (let i = 0; i <= 24; i++) { const t = i / 24 * TAU, p = P(gap + Math.cos(t) * (HR + 0.3) / 6.6, HY + Math.sin(t) * (HR + 0.3), -0.5); pos.push(p.x, p.y, p.z); c1.toArray(cols, (i + 1) * 3); if (i < 24) idx.push(0, i + 1, i + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
      const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide })); trunk.add(sky);
    }
    // 丸みを見せる横の棚と、縦に巻く根
    for (const [y, th] of [[0.6, 0.5], [5.2, 0.28], [15.5, 0.4]]) put('bark', tube([...Array(22)].map((_, i) => { const a = gap + 0.55 + i / 21 * (TAU - 1.1); return P(a, y + 0.35 * Math.sin(a * 3 + y), 0.2); }).filter((p) => (p.x - cx) + (p.z - cz) < 4), th, 6, 40), y > 10 ? '#3a241e' : '#6a4a34');
    for (const off of [-2.5, -1.75, -1.05, 0.95, 1.6, 2.35]) put('bark', tube([...Array(9)].map((_, i) => { const y = -2.4 + i * 1.9, a = gap + off + i * 0.06 * Math.sign(off); return P(a, y, 0.15); }), (t) => 0.62 * (1 - 0.6 * t), 7, 24), Math.abs(off) < 1.4 ? '#7a5238' : '#4a3226');
    // しみ出た水の筋と、青い茸
    for (let i = 0; i < 16; i++) {
      const a = gap + (i % 2 ? 1 : -1) * (0.45 + r() * 1.35), y = 4 + r() * 6, len = 1.2 + r() * 2.2;
      put('glow', tube([P(a, y, 0.2), P(a + 0.015, y - len / 2, 0.22), P(a, y - len, 0.2)], (t) => 0.02 + 0.035 * t, 3, 5), '#3894c8');
      put('glow', ball(0.13, 6, 5), '#90e8ff', at(...P(a, y - len, 0.25).toArray(), 0, 0, 0, 1, 1.35, 1));
      drips.push([P(a, y - len, 0.4), r()]);
    }
    for (let i = 0; i < 34; i++) { const a = gap + (r() - 0.5) * 3.8, y = 1 + r() * 6.5; if (hole(a, y) < HR + 0.5 || door(a, y)) continue; const p = P(a, y, 0.3); put('glow', new THREE.SphereGeometry(0.1 + r() * 0.17, 7, 4, 0, TAU, 0, PI / 2), r() < 0.7 ? '#58e0c8' : '#80c8ff', at(p.x, p.y, p.z)); put('bark', ball(0.2 + r() * 0.4, 6, 4), '#5a4030', at(p.x, p.y - 0.4, p.z, 0, -a, 0, 0.5, 0.7, 1)); }
    // 下がるつる
    for (let i = 0; i < 9; i++) { const a = gap + (i - 4) * 0.42; put('leaf', tube([P(a, 14.5, 0.3), P(a + 0.04, 11.5, 0.8 + r()), P(a, 8 + r() * 2.5, 0.6)], 0.05, 4, 10), '#5c9868'); }
    const walls = bins; bins = new Map();
    // 画面の端にかかる手前の暗いふち
    for (const off of [-2.1, -1.92, 1.95, 2.16]) { const a = PI / 4 + off; put('glow', tube([...Array(7)].map((_, i) => V3(cx + Math.cos(a) * (10.6 - Math.sin(i / 6 * PI) * 0.6), -2.4 + i * 2.8, cz + Math.sin(a) * (10.6 - Math.sin(i / 6 * PI) * 0.6))), (t) => 1.25 - 0.5 * Math.sin(t * PI) + 0.2 * Math.sin(t * 23), 8, 18), '#140c0c'); }
    flush(lip, false); bins = walls; flush(trunk, false); bins = rest;
    // 上の穴から落ちる光
    const from = P(gap, HY - 0.4, 0.5), to = V3(-15.6, 2.9, 5.6), dir = from.clone().sub(to), len = dir.length();
    for (const [a, b, o] of [[1.8, 2.6, 0.06], [1.0, 1.7, 0.08]]) { const beam = new THREE.Mesh(new THREE.CylinderGeometry(a, b, len, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#c8f4e8', transparent: true, opacity: o * 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.copy(from).add(to).multiplyScalar(0.5); beam.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); beam.userData.fx = true; lip.add(beam); }
  }
  // 落ちるしずく
  const dripMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 6, 5), new THREE.MeshBasicMaterial({ color: '#a8ecff', toneMapped: false }), drips.length);
  dripMesh.userData.fx = true; dripMesh.frustumCulled = false; trunk.add(dripMesh);
  // 壁はゆっくり薄れる: 画素を少しずつ抜く
  const fade = { value: 0 }, mats = new Map();
  trunk.traverse((o) => {
    if (!o.isMesh) return;
    let m = mats.get(o.material);
    if (!m) {
      m = o.material.clone();
      m.onBeforeCompile = (sh) => { sh.uniforms.uFade = fade; sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < uFade) discard;'); };
      m.customProgramCacheKey = () => 'baobabFade';
      mats.set(o.material, m);
    }
    o.material = m;
  });

  // 5 並木道。道の両側に巨木
  const D = V3(-Math.SQRT1_2, 0, -Math.SQRT1_2), N = V3(Math.SQRT1_2, 0, -Math.SQRT1_2), o0 = V3(-31, 0, -6.6);
  let seed = 1;
  for (const [s, side, off, H, R, k] of [
    [4, 1, 6.2, 12, 1.5, 0], [7, -1, 6.4, 10, 1.7, 1], [13, 1, 5.4, 14, 1.7, 0], [17, -1, 5.6, 13.5, 1.6, 0], [23, 1, 6.6, 10.5, 2.1, 3], [26, -1, 5.2, 15, 1.75, 0],
    [32, 1, 5.3, 15, 1.7, 0], [36, -1, 6.6, 11, 1.2, 2], [41, 1, 6, 13, 1.5, 0], [44, -1, 5.4, 14, 1.9, 0], [52, 1, 7.5, 11, 1.8, 1], [55, -1, 7.8, 12, 1.6, 0],
    [13, 1, 13, 11, 1.1, 2], [20, -1, 14, 12, 1.4, 0], [34, 1, 14.5, 9, 1.6, 1], [44, -1, 13.5, 11, 1.2, 0], [58, 1, 15, 12, 1.5, 0],
  ]) { const near0 = off <= 9, p = o0.clone().addScaledVector(D, s).addScaledVector(N, side * (near0 ? off + 1.3 : off)); const near = off <= 9, far = off > 9; baobab(p.x, -2.4, p.z, H * (near ? (seed % 3 ? 0.72 : 0.92) : 0.95), R * (near ? 0.95 : 1), k, seed++, far ? { seg: 20, rings: 10, depth: 1 } : seed % 3 === 1 ? { low: '#8a5a68', mid: '#b08890', top: '#c8a8a8', limb: '#a88088' } : {}); }
  // 遠くの木
  for (let i = 0; i < 22; i++) { const x = -112 + r() * 90, z = -95 + r() * 60; if (x - z > -55 && x - z < 62 && Math.abs((x + 31) - (z + 6.6)) < 24) continue; baobab(x, -2.6, z, 6 + r() * 7, 0.6 + r() * 0.7, (r() * 4) | 0, seed++, { seg: 12, rings: 7, depth: 1, limbs: 5, tips: false }); }
  // 手前の遠景にも小さな木
  for (let i = 0; i < 26; i++) { const x = -48 + r() * 58, z = -36 + r() * 38; const h = Math.min(room(x, z, 3.5), 9); if (h < 3 || Math.hypot(x + 14.4, z - 7) < 11) continue; baobab(x, -2.5, z, Math.min(6, h), 0.55 + r() * 0.3, (r() * 4) | 0, seed++, { seg: 12, rings: 7, depth: 1, limbs: 5, tips: false }); }
  // 締めの場所を囲む 3 本
  for (const [x, z, H, R, k] of [[-101, -59, 15, 2, 0], [-82, -78, 14, 1.8, 1]]) baobab(x, -2.4, z, H, R, k, seed++);

  // 花。夜になると開く
  const near = (p) => Math.hypot(p.x + 84, p.z + 60), tips = TIPS.filter((p) => p.x + p.z < -80 && p.x + p.z > -185).sort((a, b) => near(a) - near(b)).slice(0, 110), extra = [];
  for (const p of tips) for (let i = 0; i < 2; i++) extra.push(p.clone().add(V3((r() - 0.5) * 1.3, (r() - 0.5) * 0.9, (r() - 0.5) * 1.3)));
  const spots = [...tips, ...extra].slice(0, 300);
  const flowerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: '#c8b090', emissiveIntensity: 0.28 });
  const flowers = new THREE.InstancedMesh(flowerGeo(), flowerMat, Math.max(1, spots.length));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const setFlowers = (k) => { spots.forEach((p, i) => { const q = smooth(0, 1, k * 1.8 - (i % 17) / 17 * 0.8), s = 0.02 + q * (0.6 + (i % 5) * 0.1); E.set(0.6 + (i % 7) * 0.1, PI / 4 + Math.sin(i) * 0.9, Math.sin(i * 3) * 0.4); M.compose(p, Q.setFromEuler(E), V3(s, s, s)); flowers.setMatrixAt(i, M); }); flowers.instanceMatrix.needsUpdate = true; flowers.visible = k > 0.01; };
  flowers.frustumCulled = false; setFlowers(0); group.add(flowers);

  // 雨の最初のしずくと、光る粉
  const rainG = new THREE.CylinderGeometry(0.012, 0.012, 0.55, 3), rain = new THREE.InstancedMesh(rainG, new THREE.MeshBasicMaterial({ color: '#a8c8ff', transparent: true, opacity: 0.45, depthWrite: false }), 90);
  rain.userData.fx = true; rain.frustumCulled = false; rain.visible = false; group.add(rain);
  const dustN = 220, dust = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#ffe8a0', toneMapped: false }), dustN);
  dust.userData.fx = true; dust.frustumCulled = false; group.add(dust);
  const moths = [[-70, 6, -53, 0.55], [-84, 8, -54, 0.7], [-79, 9.5, -66, 0.45], [-66, 7, -55, 0.4]].map(([x, y, z, s], i) => { const m = bake(moth(), false); m.position.set(x, y, z); m.scale.setScalar(s); group.add(m); return { m, x, y, z, i }; });

  // 締め。ほかの景色はしまい、赤い土の盛り上がりに立つ一本を根元から見上げる。座標は若木の根元が原点
  const finale = new THREE.Group(); finale.visible = false; group.add(finale);
  const sprout = new THREE.Group(); finale.add(sprout);
  const blooms = [], callers = [];
  const ground = (x, z) => { const d = Math.hypot(x, z); return -1.5 * smooth(3.2, 17, d) + (0.34 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.7 - x * 0.3) + 0.5 * Math.max(0, Math.sin(x * 0.23) * Math.sin(z * 0.31))) * smooth(2.8, 6, d); };
  {
    const rest = bins, tipsAll = TIPS.length; bins = new Map();
    baobab(0, 0, 0, 4.3, 0.95, 1, 77, { limbs: 7, len: 2, low: '#a86878', mid: '#e0a494', top: '#f4ccb0', limb: '#d09c88' });
    const crown = TIPS.splice(tipsAll);
    // 手前へ張り出す 3 本の枝と、大きな花
    const big = [[-3.6, 4.3, 3.1, 1.4], [3.7, 4.8, 2.8, 1.3], [-0.5, 6.3, 2.5, 1.2]];
    for (const [x, y, z] of big) put('bark', tube([V3(x * 0.1, 4.1, z * 0.1), V3(x * 0.55, y + 0.9, z * 0.55), V3(x, y + 0.1, z)], (t) => 0.3 * (1 - 0.85 * t), 6, 12), '#c89484');
    // 小さめの花は重ならないように枝先から選ぶ
    const picked = big.map(([x, y, z]) => V3(x, y, z)), small = [];
    for (const p of crown.slice().sort((a, b) => b.z - a.z)) { if (small.length >= 22) break; if (p.y > 3.6 && picked.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 1.35)) { picked.push(p); small.push(p); } }
    flush(sprout, false);
    const fg = hangGeo(), fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: '#b8b4c8', emissiveIntensity: 0.27 });
    const bloom = (p, sc) => { const f = new THREE.Mesh(fg, fm); f.position.copy(p); f.rotation.set(-0.85 + (r() - 0.5) * 0.3, (r() - 0.5) * 0.4, (r() - 0.5) * 0.3); f.rotateY(r() * TAU); sprout.add(f); blooms.push([f, sc]); return f; };
    big.forEach(([x, y, z, sc]) => bloom(V3(x, y, z), sc));
    small.forEach((p) => bloom(p.clone().add(V3(0, -0.1, 0.15)), 0.62 + r() * 0.22));
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.22, 0.2, 0, 0.62); shape.quadraticCurveTo(-0.22, 0.2, 0, 0);
    const n = crown.length * 3, lm = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, side: THREE.DoubleSide }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) { const p = crown[i % crown.length]; e.set(r() * 2.4 - 1.2, r() * TAU, r() * 2.4 - 1.2); m4.compose(p.clone().add(V3((r() - 0.5) * 0.9, (r() - 0.5) * 0.6, (r() - 0.5) * 0.9 - 0.3)), q.setFromEuler(e), V3(1, 1, 1).multiplyScalar(0.5 + r() * 0.4)); lm.setMatrixAt(i, m4); lm.setColorAt(i, C.set(['#2c6838', '#3c8048', '#1e5434'][i % 3])); }
    lm.frustumCulled = false; sprout.add(lm);

    // 花に口吻をのばして蜜を吸う蛾
    bins = new Map();
    [[0, 1.35, -1.25, 0.6, 0.4], [1, -1.3, -1.15, 0.65, 0.36]].forEach(([k, dx, dy, dz, sc], i) => {
      const f = blooms[k][0], nectar = V3(0, -0.62, 0).multiplyScalar(blooms[k][1]).applyQuaternion(f.quaternion).add(f.position);
      const g = new THREE.Group(), m = bake(moth(), false), pos = f.position.clone().add(V3(dx, dy, dz));
      const fwd = nectar.clone().sub(pos).normalize(), up = V3(-dx * 0.15, 0.55, 0.85); up.addScaledVector(fwd, -up.dot(fwd)).normalize();
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(fwd.clone().negate()), up, fwd.clone().negate())); m.position.copy(pos); m.scale.setScalar(sc);
      const head = pos.clone().addScaledVector(fwd, 0.95 * sc);
      add(g, tube([head, head.clone().lerp(nectar, 0.5).add(V3(0, -0.3, 0.1)), nectar], 0.022, 4, 14), '#ffe4a8', 0, 0, 0);
      g.add(m); finale.add(g); callers.push({ g, m, i });
    });

    // 赤い土の盛り上がり、根、草、石
    bins = new Map();
    {
      const nr = 34, na = 80, pos = [], idx = [];
      for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const d = 75 * (j / nr) ** 1.8, a = i / na * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d; pos.push(x, ground(x, z), z); }
      for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      put('soil', g, (x, y, z) => { const d = Math.hypot(x, z - 1); C.set('#b86848').lerp(C2.set('#843420'), smooth(2, 9, d)).lerp(C2.set('#341420'), smooth(12, 45, d)); return C.multiplyScalar(1 + 0.12 * Math.sin(x * 2.3 + Math.sin(z)) * Math.sin(z * 1.9)); });
    }
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + 0.45, len = 3.4 + r() * 2.6, at2 = (d, w) => { const x = Math.cos(a + w) * d, z = Math.sin(a + w) * d; return V3(x, ground(x, z), z); };
      put('bark', tube([V3(Math.cos(a) * 0.85, 1, Math.sin(a) * 0.85), at2(1.7, 0).add(V3(0, 0.22, 0)), at2(len * 0.65, (r() - 0.5) * 0.5).add(V3(0, 0.1, 0)), at2(len, (r() - 0.5) * 0.7).add(V3(0, -0.15, 0))], (t) => 0.34 * (1 - 0.82 * t), 7, 16), '#a0645c');
    }
    for (let i = 0; i < 120; i++) { const d = 1.6 + r() ** 1.5 * 12, a = r() * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - 0.3, z - 2.1) < 1 || z > 7.5) continue; tuft(x, ground(x, z) - 0.05, z, 0.35 + r() * 0.5, ['#587c48', '#6c9050', '#8c8c58'][i % 3], r); }
    for (let i = 0; i < 26; i++) { const d = 2.6 + r() * 11, a = r() * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 6.5) continue; rock(x, ground(x, z), z, 0.15 + r() * 0.3, '#a0584a', r); }
    // 奥の並木。遠く小さい、濃さ二段の影絵
    for (const [back, step, H, col] of [[26, 6.2, 6.5, '#160c2c'], [44, 5.4, 6, '#282058']]) for (let i = -9; i <= 9; i++) {
      const x = i * step + (r() - 0.5) * 3, z = -back + (r() - 0.5) * 6, h = H * (0.7 + r() * 0.6), R = 0.4 + r() * 0.4, y0 = -1.8;
      put('glow', new THREE.LatheGeometry([[R * 1.2, 0], [R * 1.05, h * 0.3], [R * 0.95, h * 0.7], [R * 0.6, h], [0, h + 0.2]].map(([a, y]) => new THREE.Vector2(a, y)), 8), col, at(x, y0, z));
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + r(), p = V3(x, y0 + h - 0.1, z), m = p.clone().add(V3(Math.cos(a) * R * 1.4, 0.6 + r() * 0.8, Math.sin(a) * R * 1.4)), e = m.clone().add(V3(Math.cos(a) * R * 1.3, 0.2 + r() * 0.5, Math.sin(a) * R * 1.3)); put('glow', tube([p, m, e], (t) => R * 0.24 * (1 - 0.8 * t), 3, 3), col); }
    }
    flush(finale, false); bins = rest;
  }
  // 月
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff4dc', toneMapped: false, fog: false })); moon.position.set(31, 21, -45); finale.add(moon);
  // 花と月の照り返し。光の数が変わらないよう、ふだんは強さ 0 で置いておく
  const glowLight = new THREE.PointLight('#dce4ff', 0, 18, 1.4); group.add(glowLight);
  let grow = 0, doneAt = -1;

  S0 = { n: 0, k: 0, painted: -1, last: -1, group, keep: [group, finale, rain, dust] };
  anim.push((t, w) => {
    const dt = clamp(t - (S0.last < 0 ? t : S0.last), 0, 0.1); S0.last = t;
    const gone = w.ball.x < -13 && w.ball.x > -48 && w.ball.z < 2.2;
    fade.value = w.t < 0.5 ? (gone ? 1 : 0) : clamp(fade.value + (gone ? dt : -dt) / 1.6, 0, 1.01);
    if (w.ball.x <= -48) fade.value = 1.01;
    trunk.visible = fade.value < 1;
    lip.visible = Math.hypot(w.ball.x + 14.4, w.ball.z - 7.2) < 7.5;
    if (trunk.visible) { drips.forEach(([p, ph], i) => { const f = (t * 0.45 + ph) % 1; M.makeTranslation(p.x, p.y - f * f * 3.6, p.z); dripMesh.setMatrixAt(i, M); }); dripMesh.instanceMatrix.needsUpdate = true; }
    const b = w.ball, night = smooth(2.25, 2.95, S0.n), done = w.done;
    if (Math.abs(night - (S0.night ?? -1)) > 0.015) { S0.night = night; setFlowers(night); }
    rain.visible = night > 0.3 && night < 1.01;
    if (rain.visible) { for (let i = 0; i < 90; i++) { const a = i * 2.39996, rr = 2 + (i * 7 % 13), y = 9 - ((t * 7 + i * 1.73) % 12); M.makeTranslation(b.x + Math.cos(a) * rr, b.y + y, b.z + Math.sin(a) * rr); rain.setMatrixAt(i, M); } rain.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < dustN; i++) {
      const f = (t * 0.08 + i / dustN * 7) % 1, a = i * 2.39996 + t * 0.4;
      const hx = i < 70 ? -16.4 + Math.cos(a) * (0.4 + (i % 9) * 0.2) : -80 + Math.cos(a) * (2 + (i % 23) * 0.5) - (i % 11) * 0.6, hy = i < 70 ? 3 + f * 8 : 1.5 + ((i % 31) / 31) * 8 + Math.sin(t + i) * 0.4, hz = i < 70 ? 5.2 + Math.sin(a) * (0.4 + (i % 7) * 0.22) : -58 + Math.sin(a) * (2 + (i % 19) * 0.55) - (i % 13) * 0.5;
      const s = i < 70 ? 0.45 : night * (0.6 + 0.8 * Math.max(0, Math.sin(t * 3 + i)));
      M.compose(V3(hx, hy, hz), Q.identity(), V3(s, s, s)); dust.setMatrixAt(i, M);
    }
    dust.instanceMatrix.needsUpdate = true;
    for (const q of moths) { q.m.visible = night > 0.2; q.m.position.set(q.x + Math.sin(t * 0.6 + q.i * 2) * 2, q.y + Math.sin(t * 1.3 + q.i) * 0.7, q.z + Math.cos(t * 0.5 + q.i) * 2); q.m.rotation.y = t * 0.3 + q.i * 2; for (const wg of q.m.userData.wings) wg.rotation.z = wg.userData.s * Math.sin(t * 9 + q.i) * 0.55; }
    if (!done) doneAt = -1; else if (doneAt < 0) doneAt = t; grow = done ? smooth(0.2, 4.5, t - doneAt) : 0;
    finale.visible = done;
    glowLight.intensity = done ? 30 * smooth(0.4, 1, grow) : 0;
    if (done) {
      finale.position.set(w.ball.x - 0.3, w.ball.y - 0.35, w.ball.z - 2.1);
      glowLight.position.set(w.ball.x + 0.2, w.ball.y + 2.6, w.ball.z + 0.8);
      sprout.scale.set(0.3 + 0.7 * grow, 0.12 + 0.88 * grow, 0.3 + 0.7 * grow);
      for (const [f, sc] of blooms) f.scale.setScalar(sc * Math.max(0.02, smooth(0.6, 1, grow)));
      for (const c of callers) { c.g.visible = grow > 0.93; c.g.position.y = Math.sin(t * 1.7 + c.i * 3) * 0.04; for (const wg of c.m.userData.wings) wg.rotation.z = wg.userData.s * (0.18 + Math.sin(t * 7 + c.i) * 0.32); }
    }
  });

  flush(group, true);
}

/* ---------- 仕掛け ---------- */
function mover(m, kit) {
  if (m.type !== 'tray') return null;
  const g = new THREE.Group(), { anim, group } = kit, follow = () => g.position.set(m.px, m.py, m.pz);
  follow();
  const prev = bins; bins = new Map();
  const disc = (col, rimCol, r = m.hw * 1.12, th = 0.26) => {
    put('matte', new THREE.CylinderGeometry(r, r * 0.8, th, 22), col, at(0, -th / 2 - 0.005, 0));
    put('matte', new THREE.TorusGeometry(r, 0.09, 7, 26), rimCol, at(0, -0.02, 0, PI / 2));
  };
  if (m.skin === 'branch') {
    disc('#9a6a50', '#c89070');
    put('bark', tube([V3(1, -0.45, -1), V3(0.1, -0.5, 0), V3(-1.1, -0.3, 1.1), V3(-2.4, 0.4, 2.4), V3(-3.4, 2, 3.4)], (t) => 0.34 * (1 - 0.35 * t), 9, 24), '#a06a54');
    for (let i = 0; i < 26; i++) put('leaf', ball(0.22, 7, 5), i % 2 ? '#88b848' : '#b8c860', at(-1.6 - Math.random() * 1.8, 0.2 + Math.random() * 1.7, 1.6 + Math.random() * 1.8, Math.random(), Math.random() * 3, 0, 1, 0.25, 0.6));
    flush(g, true);
    const s = bake(sifaka()); s.position.set(-2.1, 0.55, 2.1); s.rotation.y = 0.9; s.scale.setScalar(1.3); g.add(s);
    anim.push((t) => { follow(); s.userData.head.rotation.y = Math.sin(t * 1.3) * 0.5; });
  } else if (m.skin === 'tongue') {
    disc('#e86880', '#ff98a8');
    flush(g, true);
    // 舌の根もとはカメレオンの口
    const mouth = V3(10.85, 4.75, 18.05), sm = new THREE.MeshPhysicalMaterial({ color: '#e05878', roughness: 0.25, clearcoat: 1 });
    let line = null, seen = '';
    anim.push(() => {
      follow();
      const key = m.px.toFixed(1) + m.pz.toFixed(1); if (key === seen) return; seen = key;
      const end = V3(m.px + 0.9, m.py - 0.35, m.pz), mid = mouth.clone().lerp(end, 0.5); mid.y += 0.4;
      const geo = tube([mouth, mid, end, V3(m.px, m.py - 0.3, m.pz)], 0.2, 8, 24);
      if (line) { line.geometry.dispose(); line.geometry = geo; } else { line = new THREE.Mesh(geo, sm); line.castShadow = true; S0.group.add(line); }
    });
  } else if (m.skin === 'cart') {
    for (let i = 0; i < 9; i++) put('matte', new THREE.BoxGeometry(0.3, 0.16, m.hd * 2.05), i % 2 ? '#b0784c' : '#9a6640', at(-m.hw + 0.14 + i * 0.3, -0.1, 0));
    for (const s of [-1, 1]) { put('matte', new THREE.BoxGeometry(0.14, 0.14, m.hd * 2.2), '#6a4028', at(s * (m.hw + 0.02), 0.34, 0)); for (let k = -2; k <= 2; k++) put('matte', new THREE.CylinderGeometry(0.045, 0.055, 0.45, 6), '#7a4a2c', at(s * (m.hw + 0.02), 0.14, k * 0.55)); }
    // 米の袋
    for (let i = 0; i < 4; i++) { put('matte', ball(0.34, 12, 9), '#e0cca0', at(-0.75 + i * 0.5, 0.0, m.hd + 0.32, 0, i, 0, 1, 1.2, 0.85)); put('matte', new THREE.ConeGeometry(0.12, 0.18, 7), '#c0a878', at(-0.75 + i * 0.5, 0.46, m.hd + 0.32)); }
    flush(g, true);
    const wheels = [];

    for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(s * (m.hw + 0.3), -0.25, 0.25); g.add(w); wheels.push(w);
      add(w, new THREE.TorusGeometry(0.82, 0.1, 8, 26), '#5a3420', 0, 0, 0, { r: [0, PI / 2, 0] });
      add(w, new THREE.CylinderGeometry(0.16, 0.16, 0.26, 10), '#8a5030', 0, 0, 0, { r: [0, 0, PI / 2] });
      for (let k = 0; k < 6; k++) add(w, new THREE.BoxGeometry(0.07, 1.6, 0.09), '#a06a40', 0, 0, 0, { r: [k * PI / 6, 0, 0] });
    }
    const z = bake(zebu()); z.position.set(0, -1.0, -m.hd - 1.75); g.add(z);
    const z2 = bake(driver()); z2.position.set(-m.hw + 0.1, -0.15, -m.hd - 0.12); g.add(z2);
    for (const s of [-1, 1]) add(g, tube([V3(s * 0.75, -0.2, -m.hd), V3(s * 0.62, 0.05, -m.hd - 1.3), V3(s * 0.35, 0.3, -m.hd - 2.3)], 0.07, 6, 10), '#6a4028', 0, 0, 0);
    // 道の向き（奥へ）に合わせる。床の当たりは軸にそろったまま
    g.rotation.y = 0;
    let last = m.px;
    anim.push((t) => { follow(); const d = last - m.px; last = m.px; for (const w of wheels) w.rotation.x -= d * 1.4; z.position.y = -1.0 + Math.abs(Math.sin(m.px * 2.6)) * 0.08; });
    g.userData.yaw = true;
    for (const w of wheels) bake(w);
    bake(g);
    const turn = new THREE.Group(); while (g.children.length) turn.add(g.children[0]); turn.rotation.y = PI / 4; g.add(turn);
  } else if (m.skin === 'moth') {
    disc('#f0c878', '#fff0c8', m.hw * 0.62, 0.12);
    for (let i = 0; i < 11; i++) {
      const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.62, 0.3, 0.55, 1.15, 0, 1.55); s.bezierCurveTo(-0.55, 1.15, -0.62, 0.3, 0, 0);
      const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k), v = p.getY(k); p.setXYZ(k, u, -0.03 - 0.02 * i / 11 + 0.16 * Math.max(0, v - 1) + u * u * 0.3, v); }
      g.computeVertexNormals(); put('leaf', g, (x, y, z) => C.set('#ffe8a8').lerp(new THREE.Color(i % 2 ? '#f4a8c8' : '#ffd8e8'), smooth(0.3, 1.5, Math.hypot(x, z))), at(0, 0, 0, 0, i / 11 * TAU, 0, m.hw * 0.78, 1, m.hw * 0.78));
    }
    flush(g, true);
    const q = bake(moth(), false); q.position.set(0, -0.7, 0); q.rotation.y = PI / 4; q.scale.setScalar(1.05); g.add(q);
    anim.push((t, w0) => { follow(); if (w0.done) g.position.y -= 60; for (const w of q.userData.wings) w.rotation.z = w.userData.s * (0.12 + Math.sin(t * (m.going ? 9 : 3)) * 0.3); });
  } else anim.push(follow);
  bins = prev;
  return g;
}

export default {
  ground: -2.4, dust: [0.25, 0.05, '#ffe0b0'],
  floor: { main: ['#a8acc0', '#9c9eb4'] },
  rail: { color: '#6a3a28', roughness: 0.8 }, trim: null, skirt: 0.9, thick: 0.42,
  mat(name) { const [map, o] = SKIN[name] || ['soil']; return mat(name, map, o); },
  side(name) {
    const col = { stone: '#5a5474', bridge: '#6a4228', net: '#6a6a34', heart: '#3a2e24', knot: '#4a3428', redsoil: '#a08a6c', slide: '#4a4a2c', root: '#6a3426', petal: '#e890b8', bloom: '#e8a860', river: '#3a4a40' }[name] || '#8a3820';
    return once('side' + col, () => phys({ color: col, roughness: 0.75, side: THREE.DoubleSide, map: tx('stone'), bumpMap: tx('stone'), bumpScale: 3 }));
  },
  paint(s, u, v, p) {
    const skin = s.skin || s.mat, pal = PAL[skin] || PAL.redsoil, a = new THREE.Color(pal[0]), b = new THREE.Color(pal[1]);
    const n = 0.5 + 0.35 * Math.sin(p[0] * 1.3 + 2 * Math.sin(p[2] * 0.9)) + 0.25 * Math.sin(p[2] * 2.3 - p[0] * 0.7);
    let k = clamp(1 - n, 0, 1) * 0.7;
    if (skin === 'bloom' || skin === 'net') k = smooth(0.1, 1, v) * 0.8 + 0.2 * (Math.sin(u * TAU * (skin === 'net' ? 14 : 5)) > 0.3);
    else if (skin === 'heart') k = 0.5 + 0.5 * Math.sin(v * 34 + Math.sin(u * TAU * 3) * 1.5);
    else if (skin === 'petal') k = Math.abs(v - 0.5) * 1.8 + 0.2 * Math.sin(u * 30) * (Math.abs(v - 0.5) > 0.25);
    else { const edge = Math.abs(v - 0.5) * 2; if (edge > 0.72) k = Math.min(1, k + (edge - 0.72) * 2.6); }
    a.lerp(b, clamp(k, 0, 1));
    if (skin === 'avenue') { const e = Math.abs(Math.abs(v - 0.5) - 0.17); if (e < 0.07) a.multiplyScalar(0.78); }
    if (skin === 'bridge' && Math.sin(u * 62) > 0.82) a.multiplyScalar(0.45);
    return a;
  },
  sky(g, W, H) { paintSky(g, W, H, 0); },
  build,
  mover,
  float(f) {
    const g = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: '#a8e8d8', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (const [a, b, h] of [[1.5, 2.2, 0], [0.8, 1.4, 0.2]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(a, b, f.y0 - f.y1 + 4 + h, 20, 1, true), m); c.position.set(f.x + f.w / 2, (f.y0 + f.y1) / 2 + 2, f.z + f.d / 2); c.userData.fx = true; g.add(c); }
    return g;
  },
  goal(G) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const soil = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.2, 8, 26), new THREE.MeshStandardMaterial({ color: '#5a2c24', roughness: 1 })); soil.rotation.x = PI / 2; soil.position.set(x, G.h - 0.06, z); g.add(soil);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.035, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffe8a0', toneMapped: false })); ring.rotation.x = PI / 2; ring.position.set(x, G.h + 0.1, z); g.add(ring);
    return g;
  },
  check(c) {
    const g = new THREE.Group(), x = c.at ? c.at[0] : c.x + c.w / 2, z = c.at ? c.at[1] : c.z + c.d / 2;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, m = new THREE.Mesh(ball(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd878', toneMapped: false })); m.position.set(x + Math.cos(a) * 0.9, c.h + 0.06, z + Math.sin(a) * 0.9); m.scale.y = 0.6; g.add(m); }
    return g;
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, bloom, scene, camera, dt } = env, b = w.ball, st = S0; if (!st) return;
    // 締めの間は、ほかの景色を全部しまう。道の板は面の組の外にあるので、隣の組もいっしょに
    for (const o of [...st.group.children, ...st.group.parent.children]) {
      if (st.keep.includes(o) || o === env.ball || o.isLight) continue;
      if (w.done) { o.userData.was ??= o.visible; o.visible = false; } else if (o.userData.was !== undefined) { o.visible = o.userData.was; delete o.userData.was; }
    }
    const x = b.x, inside = smooth(5.6, 4.4, Math.hypot(x + 14.4, b.z - 7)) + smooth(3, 1.5, Math.hypot(x + 17.8, b.z - 3));
    const want = x > 34 ? 0.05 : x > 22 ? 0.55 : x > -10 ? 1 : x > -20 ? 1.35 : x > -63 ? 2 : x > -72 ? 2.6 : 3;
    st.n = w.t < 0.5 ? want : st.n + (want - st.n) * (1 - Math.exp(-0.9 * dt));
    const n = st.n, sky = scene.background;
    if (sky?.image?.getContext && Math.abs(st.painted - n) > 0.05) { st.painted = n; paintSky(sky.image.getContext('2d'), sky.image.width, sky.image.height, n); sky.needsUpdate = true; }
    sun.color.copy(mixCol(['#ffd8c8', '#fff8e8', '#ffb050', '#6890ff'], n)); sun.intensity = num([2.6, 3.0, 4.2, 1.9], n);
    fill.color.copy(mixCol(['#a0c0f0', '#c8e0ff', '#4a58c8', '#4878e0'], n)); fill.groundColor.copy(mixCol(['#8a90a8', '#c8a080', '#6a2838', '#302050'], n)); fill.intensity = num([1.5, 1.0, 0.7, 1.5], n);
    if (rim) rim.color.copy(mixCol(['#ffb0c0', '#ffe0b0', '#ff5070', '#c0d0ff'], n));
    const dark = smooth(0.2, 1, inside); sun.intensity *= 1 - 0.45 * dark; bloom.strength = num([0.35, 0.22, 0.42, 0.55], n) + 0.15 * dark;
    // 並木道と締めでは、目線を下げて木を見上げる
    const bow = smooth(-81, -84, x) * 1;
    const cham = smooth(6, 9, x) * smooth(17, 14, x) * smooth(12, 14, b.z) * smooth(25, 21, b.z), ford = smooth(-12, -8, x) * smooth(4, 0, x) * smooth(16, 13, b.z) * smooth(7, 9, b.z);
    const look = w.done ? 1 : x > -28 ? Math.max(0.55 * dark, 0.4 * cham, 0.34 * ford) : x > -64 ? smooth(-28, -36, x) * 0.82 : x > -81 ? 0.6 : 0.6 + 0.4 * bow;
    st.k = w.t < 0.5 ? look : st.k + (look - st.k) * (1 - Math.exp(-(w.done ? 0.8 : 1.3) * dt));
    st.near = (w.t < 0.5 ? 0 : st.near || 0) + ((w.done ? 1 : 0) - (w.t < 0.5 ? 0 : st.near || 0)) * (1 - Math.exp(-0.8 * dt));
    st.in = w.t < 0.5 ? dark : st.in + (dark - st.in) * (1 - Math.exp(-1.2 * dt));
    // カメラの距離は前のコマの値が残るので、寄せる前の長さを覚えておく
    const len = camera.position.length(); if (st.set === undefined || Math.abs(len - st.set) > 0.01) st.base = len;
    const k = st.k, d = st.base * (1 - 0.36 * st.in - 0.46 * cham), tall = Math.max(0, 1 - camera.aspect);
    // 舌に乗って待つ間だけ少し回り込み、とげの森を背にしたカメレオンを見る
    const ride = smooth(9, 11, x) * smooth(15, 13, x) * smooth(13.6, 16, b.z) * smooth(22, 20.5, b.z);
    camera.position.set(mix(1, 0.1, ride), mix(0.98, 0.27, k) - 0.3 * cham, 1).setLength(d).lerp(V3(0.6, 0.95, 9.9).applyAxisAngle(UP, w.yaw), st.near);
    if (w.done) camera.near = 1; // 祝いで引く分だけ手前が切られないように
    st.set = camera.position.length();
    camera.fov = mix(30 + (16 + 6 * tall) * k, 50 + 16 * tall, st.near); camera.updateProjectionMatrix(); const aimAt = V3(-0.3, 0, -2.1).applyAxisAngle(UP, w.yaw).multiplyScalar(st.near); camera.lookAt(aimAt.x, mix(4.3 * k, 4.75, st.near), aimAt.z);
    haze.color.copy(skyAt(n, 2)).lerp(skyAt(n, 1), 0.25); if (dark) haze.color.lerp(C.set('#0e2224'), dark);
    fill.color.lerp(C.set('#58c8c0'), dark * 0.7); fill.groundColor.lerp(C.set('#4a2c20'), dark); sun.color.lerp(C.set('#c8f0e0'), dark * 0.5);
    haze.near = mix(d - 3 + 6 * k - 8 * Math.max(0, 1 - n), 22, st.near); haze.far = mix(d + num([30, 70, 85, 80], n) + 20 * k, 130, st.near);
  },
};
