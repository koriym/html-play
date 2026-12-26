// 「消える湖」の見た目。ph: 0 春 / 1 夏の渦 / 2 地下 / 3 秋の湖底 / 4 冬。地面の群れは ph で入れ替える。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
const fx = (m) => { m.userData.fx = true; return m; };
const EYE = { x: 10, z: 31 }, LAKE = 5.35, MEADOW = 0.7, ICE = 3.95, CAVE = -4.6;
const funnel = (x, z) => { const r = Math.hypot(x - EYE.x, z - EYE.z), y = Math.min(LAKE, 2.9 + (r - 2.6) * 0.63); return r < 2.6 ? 2.9 - (2.6 - r) ** 2 * 1.1 : y; };

// ---- 部品を色つきで 1 つにまとめる ----
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
class Bag {
  constructor() { this.list = []; }
  add(geo, color, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
    g.applyMatrix4(M.compose(V3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V3(sx, sy, sz)));
    this.list.push(g); return this;
  }
  mesh(o = {}, shadow = true) {
    const m = new THREE.Mesh(this.list.length ? mergeGeometries(this.list) : new THREE.BufferGeometry(), std(Object.assign({ vertexColors: true, flatShading: true }, o)));
    m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 8), CONE = new THREE.ConeGeometry(1, 1, 7), BALL = new THREE.IcosahedronGeometry(1, 1), ROCK = new THREE.IcosahedronGeometry(1, 0);
const DISC = new THREE.CylinderGeometry(1, 1, 1, 14), TORUS = new THREE.TorusGeometry(1, 0.09, 5, 20);
const box = (b, c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => b.add(BOX, c, x, y, z, ry, w, h, d, rx, rz);
const cyl = (b, c, x, y, z, r, h, rx = 0, rz = 0) => b.add(CYL, c, x, y, z, 0, r, h, r, rx, rz);
const roof = (b, c, x, y, z, r, h) => b.add(CONE, c, x, y, z, Math.PI / 7, r, h, r);

const pine = (b, x, y, z, s, c) => { cyl(b, '#5a4434', x, y + s * 0.25, z, s * 0.09, s * 0.5); roof(b, c, x, y + s * 0.85, z, s * 0.42, s * 0.9); roof(b, c, x, y + s * 1.3, z, s * 0.3, s * 0.7); };
const leafy = (b, x, y, z, s, c) => { cyl(b, '#6a5038', x, y + s * 0.3, z, s * 0.1, s * 0.6); b.add(ROCK, c, x, y + s * 0.95, z, x, s * 0.55, s * 0.65, s * 0.55); };
const reed = (b, r, x, y, z, c, n = 5) => { for (let i = 0; i < n; i++) { const h = 0.35 + r() * 0.5; b.add(CONE, c, x + r() * 0.4 - 0.2, y + h / 2, z + r() * 0.4 - 0.2, 0, 0.035, h, 0.035, r() * 0.3 - 0.15, r() * 0.3 - 0.15); } };
const stone = (b, r, x, y, z, s, c) => b.add(ROCK, c, x, y, z, r() * 6, s, s * 0.6, s * (0.7 + r() * 0.5));

// 城。崖の上の塔と屋根。窓は別の袋に入れて、冬の夜に灯す
function castle(b, lit, x, y, z, s, snow) {
  const wall = '#ded4bf', red = snow ? '#8d4a44' : '#b4503c';
  const tower = (dx, dz, r, h) => { cyl(b, wall, x + dx * s, y + h * s / 2, z + dz * s, r * s, h * s); roof(b, red, x + dx * s, y + (h + r * 1.1) * s, z + dz * s, r * 1.35 * s, r * 2.4 * s); for (let k = 1; k < h - 0.4; k += 0.9) box(lit, '#ffcf6a', x + (dx + r * 0.72) * s, y + k * s, z + (dz + r * 0.72) * s, 0.17 * s, 0.3 * s, 0.17 * s, Math.PI / 4); };
  box(b, wall, x, y + 1.1 * s, z, 3.4 * s, 2.2 * s, 2.2 * s); box(b, red, x, y + 2.55 * s, z, 2.6 * s, 2.6 * s * 0.55, 2.3 * s, 0, 0, 0);
  for (let i = -2; i <= 2; i++) box(lit, '#ffd98a', x + i * 0.6 * s, y + 1.2 * s, z + 1.12 * s, 0.22 * s, 0.42 * s, 0.06);
  tower(-1.9, 0.6, 0.62, 3.4); tower(1.9, 0.9, 0.5, 2.6); tower(0.5, -1.1, 0.7, 4.6);
}
function crag(b, r, x, y, z, rad, h, c, top) {
  for (let i = 0; i < 26; i++) { const a = r() * TAU, q = Math.sqrt(r()) * rad, k = 1 - q / rad * 0.6, s = 0.9 + r() * 1.1; b.add(ROCK, c, x + Math.cos(a) * q, y + h * k - s, z + Math.sin(a) * q, r() * 6, s, s * 1.5, s); }
  b.add(DISC, top, x, y + h - 0.25, z, 0, rad * 0.75, 0.5, rad * 0.75);
}

const above = new Set();
let S = null, snow = null, railUp = null;

function planks(b, r, x, z, w, d, h) {
  for (let i = 0; i < w * 2; i++) box(b, ['#b08a5a', '#9c764a', '#c09a68'][i % 3], x + 0.25 + i * 0.5, h + 0.004, z + d / 2 + (r() - 0.5) * 0.12, 0.44, 0.012, d - 0.04 - r() * 0.12);
  for (let i = 0; i <= w; i += 2) for (const e of [0.12, d - 0.12]) { cyl(b, '#6b5136', x + clamp(i, 0.1, w - 0.1), h - 0.55, z + e, 0.13, 1.5); cyl(b, '#8b6c48', x + clamp(i, 0.1, w - 0.1), h + 0.22, z + e, 0.15, 0.06); }
}
// 床に薄く敷く模様(縁はぎざぎざ)
function patch(b, r, x, z, w, d, h, cols, n, s0, s1) { for (let i = 0; i < n; i++) { const s = s0 + r() * (s1 - s0); b.add(DISC, cols[i % cols.length], x + s + r() * Math.max(0, w - 2 * s), h + 0.002 + (i % 7) * 0.0012, z + s + r() * Math.max(0, d - 2 * s), r() * 6, s, 0.004, s * 0.75); } }

// 四角い床を包む、角の丸い不ぞろいな輪郭
function outline(r, x, z, w, d, g) {
  const P = [], side = [[x, z, 1, 0, 0, -1, w], [x + w, z, 0, 1, 1, 0, d], [x + w, z + d, -1, 0, 0, 1, w], [x, z + d, 0, -1, -1, 0, d]];
  for (const [sx, sz, dx, dz, nx, nz, len] of side) {
    const n = Math.max(2, Math.round(len / 0.8));
    for (let i = 0; i < n; i++) { const u = len * (i + (i ? r() * 0.5 - 0.25 : 0)) / n, o = i ? g * (0.25 + r() * 0.85) : g * 0.45; P.push([sx + dx * u + nx * o + (i ? 0 : -dz * o), sz + dz * u + nz * o + (i ? 0 : dx * o)]); }
  }
  return P;
}
// 床の上に絵を敷き、下に同じ形の厚みをつける。当たり判定は四角いまま
function slab(r, b, x, z, w, d, h, g, sides, paint, o = {}) {
  const P = outline(r, x, z, w, d, g), shape = new THREE.Shape(P.map(([px, pz]) => new THREE.Vector2(px, -pz)));
  const x0 = x - g * 1.2, z0 = z - g * 1.2, ww = w + g * 2.4, dd = d + g * 2.4;
  const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / ww, 1 - (p.getZ(i) - z0) / dd);
  const k = Math.min(96, 1024 / Math.max(ww, dd)), tex = canvasTex(1024, (c, s) => { c.save(); c.scale(s / ww, s / dd); paint(c, ww, dd, rng(Math.round(x * 7 + z * 13 + 999))); c.restore(); });
  const m = new THREE.Mesh(geo, std(Object.assign({ map: tex, roughness: 0.85 }, o))); m.position.y = h + 0.003; m.receiveShadow = true;
  const cx = x + w / 2, cz = z + d / 2;
  sides.forEach(([col, depth, shrink], i) => {
    const q = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); q.rotateX(-Math.PI / 2);
    const top = h - 0.012 - sides.slice(0, i).reduce((a, v) => a + v[1], 0);
    b.add(q, col, cx * (1 - shrink), top - depth, cz * (1 - shrink), 0, shrink, 1, shrink);
  });
  m.userData.edge = P; return m;
}
const blob = (c, r, x, y, rx, ry, style) => { c.fillStyle = style; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, k = i % 14 ? 0.7 + r() * 0.55 : 1; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } c.fill(); };
const line = (c, pts, style, lw) => { c.strokeStyle = style; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
const grain = (c, r, w, d, n, dark, light) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < 0.5 ? dark : light; const s = 0.02 + r() * 0.06; c.fillRect(r() * w, r() * d, s, s * 0.6); } };

// 洞くつ: 水に削られた岩棚。流れ跡の段と、灯を照り返す水たまり
const caveRock = (c, w, d, r) => {
  c.fillStyle = '#9d917b'; c.fillRect(0, 0, w, d);
  for (let i = 0; i < w * d / 3; i++) blob(c, r, r() * w, r() * d, 0.4 + r() * 1.3, 0.3 + r(), ['rgba(190,172,140,.5)', 'rgba(104,94,82,.45)', 'rgba(150,120,96,.35)'][i % 3]);
  for (let i = 0; i < w * d / 7; i++) { const x = r() * w, y = r() * d, a = r() * 6; for (let k = 1; k < 5; k++) { const P = []; for (let j = 0; j <= 12; j++) { const t = a + j * 0.24; P.push([x + Math.cos(t) * k * 0.28 + Math.sin(j * 1.7 + k) * 0.05, y + Math.sin(t) * k * 0.2]); } line(c, P, 'rgba(60,50,40,.5)', 0.05); line(c, P.map((p) => [p[0], p[1] - 0.06]), 'rgba(246,232,198,.65)', 0.035); } }
  for (let i = 0; i < w * d / 11 + 1; i++) { const x = 0.8 + r() * (w - 1.6), y = 0.8 + r() * (d - 1.6), rx = 0.35 + r() * 0.65, ry = rx * (0.45 + r() * 0.3), q = rng(i + 5); blob(c, q, x, y, rx + 0.1, ry + 0.1, '#e4d6b0'); blob(c, rng(i + 5), x, y, rx, ry, '#1d5560'); blob(c, r, x - rx * 0.1, y + ry * 0.1, rx * 0.6, ry * 0.5, '#2c8c94'); line(c, [[x - rx * 0.5, y - ry * 0.25], [x + rx * 0.1, y - ry * 0.4]], '#d4fbff', 0.07); line(c, [[x + rx * 0.2, y + ry * 0.25], [x + rx * 0.45, y + ry * 0.18]], '#ffd58a', 0.08); }
  grain(c, r, w, d, w * d * 14, 'rgba(50,42,34,.45)', 'rgba(255,244,214,.45)');
};
// 秋の湖底: ひび割れた泥、帯になって生える草、取り残された水の筋
const lakeBed = (c, w, d, r) => {
  c.fillStyle = '#b08a52'; c.fillRect(0, 0, w, d);
  for (let i = 0; i < w * d / 4; i++) blob(c, r, r() * w, r() * d, 0.5 + r() * 1.4, 0.3 + r(), ['rgba(212,176,112,.55)', 'rgba(120,88,54,.4)'][i % 2]);
  const q = 0.85, pt = [], nx = Math.ceil(w / q) + 1, ny = Math.ceil(d / q) + 1;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pt.push([(i + (j % 2) * 0.5 - 0.5 + (r() - 0.5) * 0.5) * q, (j + (r() - 0.5) * 0.6) * q]);
  const at = (i, j) => pt[j * (nx + 1) + i], seam = (a, b) => { const m = [(a[0] + b[0]) / 2 + (r() - 0.5) * 0.2, (a[1] + b[1]) / 2 + (r() - 0.5) * 0.2]; line(c, [a, m, b], 'rgba(58,36,20,.85)', 0.055); line(c, [a, m, b].map((p) => [p[0] + 0.04, p[1] + 0.05]), 'rgba(246,214,150,.6)', 0.028); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { seam(at(i, j), at(i + 1, j)); seam(at(i, j), at(i, j + 1)); }
  const tuft = (x, y, col) => { for (let k = -2; k <= 2; k++) line(c, [[x, y], [x + k * 0.07 + (r() - 0.5) * 0.08, y - 0.18 - r() * 0.22]], col, 0.04); };
  for (let b = 0; b < 3; b++) { const y0 = d * (0.12 + b * 0.36) + r() * 0.6, ph = r() * 6; for (let x = 0; x < w; x += 0.09) { const y = y0 + Math.sin(x * 0.8 + ph) * 0.45 + (x / w - 0.5) * 1.6; blob(c, r, x, y, 0.14, 0.1, 'rgba(150,140,50,.55)'); for (let k = 0; k < 2; k++) tuft(x + r() * 0.2, y + (r() - 0.5) * 0.6, ['#e9c75c', '#8f9a36', '#c99a30', '#f5dd8a'][Math.floor(r() * 4)]); } }
  for (let k = 0; k < 2; k++) { const P = []; const y0 = d * (0.3 + k * 0.38), ph = r() * 6; for (let x = w * 0.05 + r(); x < w * (0.62 + k * 0.3); x += 0.3) P.push([x, y0 + Math.sin(x * 1.3 + ph) * 0.35 + Math.sin(x * 2.9) * 0.1]); for (let i = 0; i < P.length - 1; i++) { const t = Math.sin(i / (P.length - 1) * Math.PI), q = [P[i], P[i + 1]]; line(c, q, '#6e5434', 0.18 + t * 0.26); } for (let i = 0; i < P.length - 1; i++) { const t = Math.sin(i / (P.length - 1) * Math.PI), q = [P[i], P[i + 1]]; if (t > 0.3) line(c, q, '#5f9aa6', t * 0.26); if (i % 3 && t > 0.5) line(c, q, '#b8e4e6', t * 0.08); } for (let i = 1; i < P.length - 1; i += 3) line(c, [P[i], [P[i][0] + 0.22, P[i][1]]], '#fff4dc', 0.06); }
  grain(c, r, w, d, w * d * 16, 'rgba(70,44,20,.4)', 'rgba(255,230,170,.45)');
};
// 春の浮き島: 草と土と小さな花
const marsh = (c, w, d, r) => {
  c.fillStyle = '#7c9a48'; c.fillRect(0, 0, w, d);
  for (let i = 0; i < w * d / 2; i++) blob(c, r, r() * w, r() * d, 0.3 + r(), 0.2 + r() * 0.6, ['rgba(160,184,84,.6)', 'rgba(78,112,50,.55)', 'rgba(128,108,70,.35)'][i % 3]);
  for (let i = 0; i < w * d * 26; i++) { const x = r() * w, y = r() * d; line(c, [[x, y], [x + (r() - 0.5) * 0.12, y - 0.08 - r() * 0.18]], ['#b7d06a', '#4f7a34', '#8fae50'][i % 3], 0.03); }
  for (let i = 0; i < w * d / 2; i++) { const x = r() * w, y = r() * d; for (let k = 0; k < 5; k++) blob(c, r, x + Math.cos(k * 1.26) * 0.07, y + Math.sin(k * 1.26) * 0.07, 0.05, 0.05, i % 3 ? '#fff6fa' : '#ffd24a'); }
};
// 氷: 暗い水の底が透け、泡の列と魚の影、白いひび
const fishShape = (c, x, y, s, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, s, s * 0.34, 0, 0, TAU); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.55, -s * 0.42); c.lineTo(-s * 1.4, 0); c.lineTo(-s * 1.55, s * 0.42); c.fill(); c.restore(); };
const clearIce = (c, w, d, r, base) => {
  if (base) { c.fillStyle = base; c.fillRect(0, 0, w, d); }
  for (let i = 0; i < w * d / 9; i++) { const x = r() * w, y = r() * d, q = 0.8 + r() * 2.6, gr = c.createRadialGradient(x, y, 0, x, y, q), deep = r() < 0.7; gr.addColorStop(0, deep ? 'rgba(8,40,78,.85)' : 'rgba(225,246,255,.55)'); gr.addColorStop(1, deep ? 'rgba(8,40,78,0)' : 'rgba(225,246,255,0)'); c.fillStyle = gr; c.fillRect(x - q, y - q, q * 2, q * 2); }
  c.fillStyle = 'rgba(6,26,54,.62)'; for (let i = 0; i < w * d / 14; i++) { const x = r() * w, y = r() * d, a = r() * 6.3; for (let k = 0; k < 3; k++) fishShape(c, x + k * 0.7 * Math.cos(a + 1.9), y + k * 0.7 * Math.sin(a + 1.9), 0.26 + r() * 0.2, a); }
  for (let i = 0; i < w * d / 7; i++) { let x = r() * w, y = r() * d; const n = 4 + Math.floor(r() * 7); for (let k = 0; k < n; k++) { const q = 0.03 + r() * 0.11 * (1 - k / n / 2); c.strokeStyle = 'rgba(235,252,255,.9)'; c.lineWidth = 0.025; c.beginPath(); c.arc(x, y, q, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x - q * 0.3, y - q * 0.3, q * 0.35, 0, TAU); c.fill(); x += (r() - 0.35) * 0.3; y += (r() - 0.35) * 0.3; } }
  for (let i = 0; i < w * d / 10; i++) { let x = r() * w, y = r() * d, a = r() * 6; const P = [[x, y]]; for (let k = 0; k < 7; k++) { a += r() - 0.5; P.push([(x += Math.cos(a) * 0.5), (y += Math.sin(a) * 0.5)]); } line(c, P, 'rgba(240,250,255,.7)', 0.02 + r() * 0.03); }
};

function hills(r, path) {
  const b = new Bag();
  for (let x = -52; x <= 60; x += 2.8) for (let z = -70; z <= 56; z += 2.8) {
    const px = x + r() * 1.8, pz = z + r() * 1.8;
    let d = 1e9, p = null; for (const q of path) { const k = Math.hypot(q[0] - px, q[1] - pz); if (k < d) { d = k; p = q; } }
    const front = px + pz - p[0] - p[1];
    if (d < 11 || front > 3 || d > 34 || Math.hypot(px + 25, pz + 37) < 18) continue;
    const h = Math.min(5.5, (d - 11) * 0.32) + r() * 0.8, layer = d < 16 ? 0 : d < 23 ? 1 : 2;
    const col = ['#e4ece4', '#cfdcd8', '#bccbd2'][layer];
    b.add(ROCK, col, px, -1.4, pz, r() * 6, 3.1, h + 1.6, 3.1);
    for (let i = 0; i < 2; i++) { const s = 0.9 + r() * 0.9; roof(b, ['#c8d4c4', '#b4c6bc'][i], px + r() * 3 - 1.5, h * 0.8 + s * 0.3, pz + r() * 3 - 1.5, s * 0.55, s * 1.5); }
  }
  return b.mesh({}, false);
}

const water = () => canvasTex(512, (g, s) => {
  const r = rng(31); g.fillStyle = '#d5e6e6'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.55 ? `rgba(20,90,100,${0.3 * r()})` : `rgba(255,255,255,${0.7 * r()})`; const x = r() * s, y = r() * s, w = 6 + r() * 30; for (const dx of [0, -s, s]) { g.beginPath(); g.ellipse(x + dx, y, w, 1 + r() * 3, 0, 0, TAU); g.fill(); } }
}, true);

function lakeGroup(r) {
  const g = new THREE.Group(), tex = water(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const geo = new THREE.PlaneGeometry(112, 126, 160, 180); geo.rotateX(-Math.PI / 2); geo.translate(4, 0, -7);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = C(0), deep = C('#04202a'), mid = C('#1c7f8c'), far = C('#4fa9b4');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = funnel(x, z); p.setY(i, y);
    const rr = Math.hypot(x - EYE.x, z - EYE.z), a = Math.atan2(z - EYE.z, x - EYE.x);
    c.copy(mid).lerp(far, ease(8, 30, rr)).lerp(deep, 1 - ease(-1, 4.6, y));
    if (rr < 12) c.offsetHSL(0, 0, Math.sin(a * 3 + rr * 1.7) > 0.55 ? 0.13 * (1 - rr / 12) : 0);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9);
  const surf = new THREE.Mesh(geo, std({ vertexColors: true, map: tex, roughness: 0.25 })); surf.receiveShadow = true; g.add(surf);

  // 渦の泡の筋
  const foam = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 0.09), new THREE.MeshBasicMaterial({ color: '#eafcff', transparent: true, opacity: 0.75, depthWrite: false }), 260));
  const seeds = Array.from({ length: 260 }, () => ({ r: 1 + r() ** 1.4 * 10.5, a: r() * TAU, l: 0.3 + r() * 1.1 }));
  g.add(foam);
  // 回りながら吸いこまれる舟と水草
  const things = [];
  const boat = (hull) => { const b = new Bag(); b.add(BALL, hull, 0, 0.1, 0, 0, 1, 0.32, 0.45); b.add(BALL, '#e8d2a4', 0, 0.22, 0, 0, 0.82, 0.2, 0.33); box(b, '#7a5636', 0, 0.4, 0, 0.12, 0.06, 0.7); box(b, '#c9a86a', -0.2, 0.46, 0.2, 1.3, 0.05, 0.06, 0.5); return b.mesh(); };
  const weed = () => { const b = new Bag(); for (let i = 0; i < 7; i++) b.add(DISC, i % 2 ? '#4f8f3a' : '#6aa844', r() - 0.5, 0.04, r() - 0.5, 0, 0.22 + r() * 0.2, 0.04, 0.2); b.add(ROCK, '#fff4f8', 0.1, 0.14, 0.1, 0, 0.12); return b.mesh(); };
  for (const [rad, a, big, m] of [[8.4, 0.4, 1.3, boat('#b4503c')], [9.4, 2.9, 1.2, boat('#3d6f8a')], [7.9, 4.4, 1, boat('#c99a3c')], [4.6, 1.2, 0.55, boat('#6a8a4a')], [1.9, 3.4, 0.6, boat('#a4603c')]]) { m.scale.setScalar(big); g.add(m); things.push({ m, rad, a }); }
  const w0 = weed(), inst = new THREE.InstancedMesh(w0.geometry, w0.material, 22); g.add(inst);
  const weeds = Array.from({ length: 22 }, () => ({ r: 1.2 + r() * 10, a: r() * TAU, s: 0.5 + r() * 0.7 }));
  // 湖の島: 古い城と森
  const b = new Bag(), lit = new Bag();
  crag(b, r, 34.5, 1.8, 25, 3.8, 4.6, '#97917f', '#5f8a48'); castle(b, lit, 34.5, 6.2, 24.4, 0.78);
  for (let i = 0; i < 46; i++) { const a = r() * TAU, q = 2.5 + r() * 2.2, x = 34.5 + Math.cos(a) * q, z = 25 + Math.sin(a) * q; if (i % 3 === 0) leafy(b, x, LAKE + 0.3, z, 0.8 + r() * 0.5, ['#f6c4d6', '#ffe0ea', '#a8cc6a'][i % 9 / 3]); else pine(b, x, LAKE + (q < 3.4 ? 0.8 : 0), z, 0.7 + r() * 0.6, ['#3f6e46', '#5c8c4a'][i % 2]); }
  for (const [x, z] of [[44, 32], [45.5, 36], [43, 27]]) { b.add(DISC, '#7ea45c', x, LAKE, z, 0, 1.6, 0.5, 1.3); leafy(b, x, LAKE + 0.2, z, 1.5, '#f6c4d6'); reed(b, r, x - 1.4, LAKE, z + 0.4, '#a8b468', 8); }
  for (const [ix, iz] of [[-6, 36], [46, 14], [15, 14]]) { b.add(DISC, '#77995a', ix, LAKE, iz, 0, 3, 0.7, 2.4); for (let i = 0; i < 18; i++) pine(b, ix + r() * 4 - 2, LAKE + 0.2, iz + r() * 3 - 1.5, 0.9 + r(), '#3f6e46'); }
  // 水草の浮き島と葦
  for (let i = 0; i < 140; i++) { const x = -8 + r() * 56, z = 14 + r() * 38; if (Math.hypot(x - EYE.x, z - EYE.z) < 10 || (x > 12 && z > 33 && z < 42)) continue; b.add(DISC, ['#5e9444', '#7aae4c'][i % 2], x, LAKE + 0.02, z, 0, 0.25 + r() * 0.5, 0.05, 0.3 + r() * 0.4); if (i % 4 === 0) reed(b, r, x, LAKE, z, '#a8b468', 7); if (i % 9 === 0) b.add(ROCK, '#ffffff', x, LAKE + 0.15, z, 0, 0.14); }
  g.add(b.mesh()); const lamps = lit.mesh({ emissive: C('#ffb84a'), emissiveIntensity: 0.3 }, false); g.add(lamps);
  const o = new THREE.Object3D();
  g.userData.tick = (t) => {
    tex.offset.set(t * 0.006, t * 0.011);
    seeds.forEach((q, i) => { const a = q.a + t * 3.2 / q.r, rr = q.r; const x = EYE.x + Math.cos(a) * rr, z = EYE.z + Math.sin(a) * rr; o.position.set(x, funnel(x, z) + 0.05, z); o.rotation.set(0, -a - Math.PI / 2 - 0.16, 0); o.scale.set(q.l * (0.5 + rr / 9), 1, rr < 2.5 ? 1.8 : 1); o.updateMatrix(); foam.setMatrixAt(i, o.matrix); });
    foam.instanceMatrix.needsUpdate = true;
    for (const q of things) { const a = q.a + t * 2.6 / q.rad, x = EYE.x + Math.cos(a) * q.rad, z = EYE.z + Math.sin(a) * q.rad; q.m.position.set(x, funnel(x, z) + 0.05, z); q.m.rotation.set(0, -a - Math.PI / 2 - 0.3, q.rad < 5 ? 0.35 : 0.08, 'YXZ'); }
    weeds.forEach((q, i) => { const a = q.a + t * 2.4 / q.r, x = EYE.x + Math.cos(a) * q.r, z = EYE.z + Math.sin(a) * q.r; o.position.set(x, funnel(x, z), z); o.rotation.set(0, -a + t, 0); o.scale.setScalar(q.s); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
    inst.instanceMatrix.needsUpdate = true;
  };
  return g;
}

function caveGroup(r) {
  const g = new THREE.Group(), b = new Bag(), glow = new Bag();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std({ color: '#1b2b3c', roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(10, CAVE, 20); g.add(floor);
  // 石灰の棚田(手前に低く)、石筍と柱(奥と左右)
  for (let i = 0; i < 90; i++) { const x = -4 + r() * 28, z = -4 + r() * 42, s = 0.5 + r() ** 2 * 1.4, y = CAVE + 0.1 + (i % 3) * 0.16; if (x > 6.5 && x < 15 && z > 5 && z < 36) continue; b.add(TORUS, ['#8f8470', '#776e60', '#a3967c'][i % 3], x, y, z, r() * 6, s, s * (0.6 + r() * 0.3), s * 1.8, Math.PI / 2); glow.add(DISC, i % 6 ? '#10364a' : '#24707c', x, y - 0.05, z, 0, s * 0.95, 0.05, s * 0.95); }
  const spike = (x, z, h, rad) => { const n = 4 + Math.floor(r() * 4), tone = r() < 0.35 ? ['#8c5e48', '#a8745a', '#c49276', '#dcb294'] : ['#83745e', '#9c8b70', '#b8a686', '#d6c5a2']; for (let k = 0; k < n; k++) { const u = k / n, w = rad * (1 - u * 0.75) * (k % 2 ? 0.8 : 1.05); b.add(BALL, tone[Math.min(3, Math.floor(u * 4))], x + (r() - 0.5) * 0.12, CAVE + h * u + h / n * 0.5, z + (r() - 0.5) * 0.12, r() * 6, w, h / n * 0.85, w); } b.add(BALL, '#efe2c4', x, CAVE + h + 0.05, z, 0, rad * 0.14, rad * 0.45, rad * 0.14); };
  for (let i = 0; i < 90; i++) { const z = -10 + r() * 50, side = r() < 0.72 ? -1 : 1, x = 10 + side * (5.5 + r() * 11), far = side < 0; spike(x, z, far ? 2 + r() * 5 : 0.5 + r() * 1.2, far ? 0.5 + r() * 1.1 : 0.35 + r() * 0.4); }
  for (let i = 0; i < 26; i++) { const x = -5 + r() * 5 - (i % 3) * 2, z = -8 + i * 1.9; cyl(b, i % 2 ? '#7f7466' : '#9a8c74', x, CAVE + 3, z, 0.5 + r() * 0.8, 8); b.add(ROCK, '#6c6458', x - 2.5, CAVE + 3 + r() * 3, z, r() * 6, 2.4, 3.4, 2.2); }
  for (let i = 0; i < 90; i++) { const x = 6 + r() * 9, z = 4 + r() * 32; stone(b, r, x < 10 ? x - 1.6 : x + 1.8, CAVE + 0.2, z, 0.35 + r() * 0.5, '#5d584e'); }
  for (let i = 0; i < 240; i++) glow.add(ROCK, i % 3 ? '#7fe8e0' : '#c6f6ff', -6 + r() * 30, CAVE + 0.1 + r() * (i % 9 ? 0.3 : 5), -8 + r() * 46, 0, 0.03 + r() * 0.04);
  for (let i = 0; i < 90; i++) stone(b, r, 7.7 + r() * 0.3, -3.4 + r() * 4.4, 4 + r() * 6.4, 0.3 + r() * 0.4, ['#6c6458', '#807668', '#574f44'][i % 3]);
  g.add(b.mesh()); g.add(glow.mesh({ emissive: C('#2a8a90'), emissiveIntensity: 0.55, roughness: 0.2 }, false));
  return g;
}

// 干し草棚(コゾレツ): 柱と横木に草の束をかけ、板屋根をのせる
function rack(b, r, x, y, z, len, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u) => [x + c * u, z - s * u];
  for (let u = -len / 2; u <= len / 2 + 0.01; u += len / 3) { const [px, pz] = at(u); box(b, '#6e4c30', px, y + 0.85, pz, 0.12, 1.7, 0.12, ry); }
  for (let k = 0; k < 4; k++) for (let u = -len / 2 + 0.25; u < len / 2; u += 0.42) { const [px, pz] = at(u); box(b, ['#e3bd5c', '#d5a847', '#eccb74'][(k + Math.round(u * 5)) % 3 < 0 ? 0 : (k + Math.abs(Math.round(u * 5))) % 3], px, y + 0.35 + k * 0.34, pz, 0.4, 0.26, 0.24 + r() * 0.08, ry); }
  for (const e of [-1, 1]) box(b, '#8d3f30', x + s * e * 0.24, y + 1.82, z + c * e * 0.24, len + 0.4, 0.08, 0.62, ry, e * 0.6);
}

function meadowGroup(r) {
  const g = new THREE.Group(), b = new Bag();
  // 境目 z - x = 14: こちら側は干し草、向こうは湖
  const edge = (x) => x + 14 + Math.sin(x * 0.7) * 1.1 + Math.sin(x * 1.9) * 0.45;
  const sheet = (lo, hi, y, color, o) => { const P = []; const I = []; const n = 120; for (let i = 0; i <= n; i++) { const x = -45 + i * 0.75; P.push(x, y, lo(x), x, y, hi(x)); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const m = new THREE.Mesh(q, std(Object.assign({ color }, o))); m.receiveShadow = true; return m; };
  g.add(sheet(() => -50, edge, MEADOW, '#b9a54a'));
  const tex = water(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(0.14, 0.14);
  const lake = sheet(edge, () => 75, MEADOW + 0.02, '#2f8a9a', { roughness: 0.2, map: tex }); const p = lake.geometry.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i), p.getZ(i)); lake.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.add(lake);
  for (let x = -20; x < 24; x += 0.55) { stone(b, r, x, MEADOW + 0.06, edge(x), 0.2 + r() * 0.2, '#d8cfae'); if (r() < 0.6) reed(b, r, x, MEADOW, edge(x) + 0.35, '#c9b45c', 5); }
  // 刈った草の筋と、集めた山
  for (let k = -26; k < 24; k += 1.5) for (let x = -20; x < 26; x += 1.1) { const z = k + x * 0.5 + Math.sin(x * 0.35 + k) * 0.5; if (z > edge(x) - 0.8 || (x > -2.4 && x < 8.4 && z > 2.6 && z < 10.4)) continue; const c = ['#e2c766', '#d2b04c', '#94a03e'][Math.abs(Math.round(k / 1.5)) % 3]; for (let j = 0; j < 2; j++) b.add(ROCK, c, x + j * 0.55 + r() * 0.2, MEADOW + 0.02, z + j * 0.25 + r() * 0.3 - 0.15, r() * 6, 0.3 + r() * 0.2, 0.07 + r() * 0.1, 0.2 + r() * 0.12); }
  for (let i = 0; i < 46; i++) { const x = -16 + r() * 34, z = -14 + r() * 28; if (z > edge(x) - 2 || (x > -4 && x < 10 && z > 1 && z < 12)) continue; if (i % 3) { roof(b, '#d9ac46', x, MEADOW + 0.6, z, 0.55, 1.2); cyl(b, '#6e4c30', x, MEADOW + 1.25, z, 0.04, 0.35); } else leafy(b, x, MEADOW, z, 1.4 + r(), ['#d97b2e', '#c4502e', '#e6b437'][i % 9 / 3]); }
  for (const [x, z, l] of [[-1, 0.6, 3.6], [4.2, 0.2, 3.6], [9.6, 2, 3], [-8, -4, 4], [13, 9, 3.4]]) rack(b, r, x, MEADOW, z, l);
  rack(b, r, 2.4, 1.5, 2.55, 3.4); rack(b, r, 6.8, 1.5, 2.55, 2.4);
  for (let x = -15; x <= -4.4; x += 1.5) for (let z = 3; z <= 10; z += 1.4) { const edge = x > -5.5 || z > 8.6; b.add(ROCK, ['#8a7a5c', '#a08c66', '#77694e'][Math.abs(Math.round(x + z)) % 3], x, 2 + r() * 0.3, z, r() * 6, 1.1, 1.7 + r() * 0.2, 1.1); if (edge) leafy(b, x + 0.9, MEADOW, z + 0.9, 0.9 + r() * 0.6, ['#d97b2e', '#e6b437'][r() < 0.5 ? 0 : 1]); }
  g.add(b.mesh());
  const stubble = new Bag();
  const bed = slab(r, stubble, -16, 2, 13, 9, 4.512, 0.55, [], lakeBed);
  for (let i = 0; i < 110; i++) { const u = i % 3, x = -15.6 + r() * 12.2, z = 3 + u * 3.3 + Math.sin(x * 0.8 + u * 2) * 0.45 + (r() - 0.5) * 0.4; if (Math.abs(z - 6.5) > 1.1) reed(stubble, r, x, 4.5, z, ['#e5c45a', '#b9962f', '#8f9a36'][i % 3], 2); }
  const cut = stubble.mesh(); cut.add(bed); g.add(cut);
  // 渡り鳥の群れ
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.12, 0, 0.62, -0.22, 0, 0.1, 0, 0, 0, -0.22, 0, -0.1, 0.12, 0, -0.62, 0.3, 0, 0, -0.22, 0, 0.1, -0.22, 0, -0.1], 3)); wing.computeVertexNormals();
  const birds = new THREE.InstancedMesh(wing, std({ color: '#f4efe4', side: THREE.DoubleSide }), 34); birds.castShadow = true; g.add(birds);
  const o = new THREE.Object3D();
  g.userData.cut = cut;
  g.userData.tick = (t) => {
    tex.offset.set(t * 0.004, t * 0.01);
    for (let i = 0; i < 34; i++) { const k = i % 17, row = k === 0 ? 0 : Math.ceil(k / 2), side = k % 2 ? 1 : -1, flock = i < 17 ? 0 : 1; const x = 16 - ((t * 1.7 + flock * 19 + 6) % 40) + row * 0.75, z = 5 - flock * 9 + row * side * 0.62; o.position.set(x, 4.2 + flock * 1.5 + Math.sin(t * 2 + i) * 0.12, z); o.rotation.set(Math.sin(t * 6 + i * 1.3) * 0.5, Math.PI, 0); o.scale.setScalar(0.75); o.updateMatrix(); birds.setMatrixAt(i, o.matrix); }
    birds.instanceMatrix.needsUpdate = true;
  };
  return g;
}

function winterGroup(r) {
  const g = new THREE.Group(), b = new Bag(), lit = new Bag();
  const tex = canvasTex(512, (c, s) => { c.save(); c.scale(s / 40, s / 40); c.fillStyle = '#8cc0da'; c.fillRect(0, 0, 40, 40); for (const dx of [-40, 0, 40]) for (const dy of [-40, 0, 40]) { c.save(); c.translate(dx, dy); clearIce(c, 40, 40, rng(41), null); c.restore(); } c.restore(); }, true); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2.5, 2.75);
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(100, 110), std({ map: tex, roughness: 0.1, metalness: 0.15, emissive: C('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.12 })); ice.rotation.x = -Math.PI / 2; ice.position.set(-10, ICE, -14); ice.receiveShadow = true; g.add(ice);
  // 道のそばの氷の下を泳ぐ魚
  const fg = new THREE.ShapeGeometry(new THREE.Shape([[0.5, 0], [0.2, 0.16], [-0.25, 0.08], [-0.55, 0.22], [-0.45, 0], [-0.55, -0.22], [-0.25, -0.08], [0.2, -0.16]].map((q) => new THREE.Vector2(...q)))); fg.rotateX(-Math.PI / 2);
  const fish = fx(new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#07254a', transparent: true, opacity: 0.55, depthWrite: false }), 42)); fish.frustumCulled = false; g.add(fish);
  const swim = Array.from({ length: 42 }, (_, i) => ({ x: (i < 28 ? -23 : -36) + r() * (i < 28 ? 22 : 10), z: -32 + r() * 40, a: r() * TAU, q: 0.8 + r() * 1.8, s: 0.7 + r() * 0.9 }));
  const clear = (x, z) => (x > -18 && x < -5 && z > -39 && z < 13) || Math.hypot(x + 30.2, z + 40.9) < 9 || (x + z > -68 && x + z < -47 && x - z < 18 && x - z > 0.5);
  for (let i = 0; i < 250; i++) { const x = -34 + r() * 46, z = -44 + r() * 58; if (clear(x, z) || (x > -22 && x < -2 && i % 3)) continue; b.add(BALL, i % 4 ? '#f8f6fa' : '#e6e8f8', x, ICE - 0.1, z, r() * 6, 0.5 + r() * 1.6, 0.2 + r() * 0.35, 0.4 + r()); if (i % 3 === 0) pine(b, x, ICE, z, 0.9 + r() * 1.2, i % 2 ? '#27464e' : '#e4ecf6'); }
  for (let z = -8; z < 2; z += 0.7) for (const x of [-15.35, -8.65]) stone(b, r, x + (r() - 0.5) * 0.4, ICE + 0.3, z + r() * 0.3, 0.2 + r() * 0.45, '#f4f4fa');
  // 岩の崖に抱かれた城。門の左奥
  crag(b, r, -30.2, 1, -40.9, 5, 7.4, '#6e6878', '#f6f2f8');
  for (const [dx, dz, h, q] of [[-4.6, 1.8, 10, 1.9], [-3.2, -3.4, 12.5, 2.2], [0.8, -4.6, 11, 2], [4, -2.6, 8, 1.8], [-5.6, -1, 8.5, 2], [3.6, 2.8, 5, 1.6], [-2, 4.4, 4.6, 1.7]]) { for (let k = 0; k < 4; k++) b.add(ROCK, k % 2 ? '#5f596c' : '#777086', -30.2 + dx + r() * 0.6, 3 + h * k / 4, -40.9 + dz + r() * 0.6, r() * 6, q * (1 - k * 0.17), h / 5.5, q * (1 - k * 0.17)); b.add(ROCK, '#f8f4fa', -30.2 + dx + 0.2, 3 + h * 0.86, -40.9 + dz + 0.2, r() * 6, q * 0.5, 0.35, q * 0.5); }
  castle(b, lit, -30.2, 8.1, -40.9, 1.05, true);
  for (let i = 0; i < 26; i++) { const a = -0.9 + i * 0.13 + r() * 0.1, q = 3.5 + r() * 0.7, k = 0.9 + r() * 0.9, x = -30.2 + Math.cos(a) * q, z = -40.9 + Math.sin(a) * q, y = 7.2 + r() * 0.8; b.add(ROCK, ['#6e6878', '#847c90', '#5a5468'][i % 3], x, y, z, r() * 6, k, k * 1.3, k); if (i % 3 === 0) pine(b, x, y + k * 0.8, z, 0.9 + r() * 0.6, '#2a4652'); }
  // 雪の森と山を 2 段
  const F = [-0.707, -0.707], R = [0.707, -0.707];
  const at = (f, s) => [-12.5 + F[0] * f + R[0] * s, -36 + F[1] * f + R[1] * s];
  for (let i = 0; i < 90; i++) { const far = i % 2, s = -30 + r() * 60, [x, z] = at((far ? 37 : 24) + r() * 5 + (Math.abs(s + 6) < 9 ? 4 : 0), s); pine(b, x, ICE, z, (far ? 3 : 2) + r() * 1.6, far ? ['#56648a', '#aab2d4'][i % 4 >> 1] : ['#2a4652', '#dfe4f2'][i % 6 ? 0 : 1]); }
  for (const [far, n, h, c, cap] of [[31, 9, 7, '#56608e', '#f2e6f0'], [50, 8, 15, '#7c7aac', '#ffe0d8']]) for (let i = 0; i < n; i++) { const [x, z] = at(far + r() * 4, -34 + i * 68 / (n - 1) + r() * 5), hh = h * (0.6 + r() * 0.5); roof(b, c, x, ICE + hh / 2, z, hh * 0.9, hh); roof(b, cap, x, ICE + hh * 0.83, z, hh * 0.31, hh * 0.345); }
  g.add(b.mesh()); const lamps = lit.mesh({ emissive: C('#ffb040'), emissiveIntensity: 1.2 }, false); g.add(lamps);
  // 窓の灯が氷に映る筋
  const streak = canvasTex(64, (c, s) => { const gr = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, s, s); });
  const glint = new THREE.MeshBasicMaterial({ color: '#ffb24a', map: streak, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }), strip = new THREE.PlaneGeometry(1, 1); strip.rotateX(-Math.PI / 2);
  for (let i = 0; i < 40; i++) { const s = -3.5 + (i % 8) * 0.9 + r() * 0.5, f = 3.5 + Math.floor(i / 8) * 2.1 + r() * 1.5, m = fx(new THREE.Mesh(strip, glint)); m.position.set(-30.2 + 0.707 * f + 0.707 * s, ICE + 0.03 + i * 0.0005, -40.9 + 0.707 * f - 0.707 * s); m.rotation.y = Math.PI / 4; m.scale.set(0.55 + r() * 0.35, 1, 2.4 + r() * 2.6); g.add(m); }
  for (const [col, seed] of [['#ff6f8e', 3], ['#ffb23c', 5]]) {
    const q = rng(seed), mat = new THREE.MeshBasicMaterial({ color: col, map: streak, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const im = fx(new THREE.InstancedMesh(strip, mat, 110)), o = new THREE.Object3D(); for (let i = 0; i < 110; i++) { o.position.set(-38 + q() * 30, ICE + 0.05 + i * 0.0003, -40 + q() * 56); o.rotation.y = -0.25; o.scale.set(1.2 + q() * 3.5, 1, 0.16 + q() * 0.45); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; g.add(im);
  }
  // 西の空の色を映す大きな明るみ
  for (const [col, x, z, w] of [['#ff5c80', -27, -2, 20], ['#ffa030', -23, -15, 15], ['#ff7a5c', -30, -27, 18], ['#ffb048', -22, 10, 14]]) { const m = fx(new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ color: col, map: streak, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }))); m.position.set(x, ICE + 0.04, z); m.scale.set(w, 1, w * 1.3); g.add(m); }
  const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([-45 + r() * 70, 6 + r() * 22, -75 + r() * 50], i * 3);
  const stars = fx(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#fff4d8', size: 2.4, sizeAttenuation: false, fog: false }))); g.add(stars);
  const m = 420, flake = new Float32Array(m * 3); for (let i = 0; i < m; i++) flake.set([-26 + r() * 30, r() * 12, -46 + r() * 62], i * 3);
  const fall = fx(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(flake, 3)), new THREE.PointsMaterial({ color: '#ffffff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false }))); fall.frustumCulled = false; g.add(fall);
  g.userData.tick = (t) => { const p = fall.geometry.attributes.position; for (let i = 0; i < m; i++) p.setXYZ(i, flake[i * 3] + Math.sin(t * 0.7 + i) * 0.4, ICE + ((flake[i * 3 + 1] - t * 0.9) % 12 + 12) % 12, flake[i * 3 + 2]); p.needsUpdate = true;
    const o = new THREE.Object3D(); swim.forEach((q, i) => { const a = q.a + t * 0.5 / q.q; o.position.set(q.x + Math.cos(a) * q.q, ICE + 0.02, q.z + Math.sin(a) * q.q); o.rotation.set(0, -a - Math.PI / 2 + Math.sin(t * 5 + i) * 0.08, 0); o.scale.setScalar(q.s); o.updateMatrix(); fish.setMatrixAt(i, o.matrix); }); fish.instanceMatrix.needsUpdate = true; };
  g.userData.lamps = lamps.material;
  return g;
}

// 道そのものの飾り。季節の群れに入らず、いつも置いておく
function road(r) {
  const b = new Bag(), glow = new Bag(), up = new Bag(), white = new Bag(), rock = new THREE.Group();
  // 春の桟橋
  planks(b, r, 33, 34, 7, 7, 6); planks(b, r, 27, 36, 6, 3, 6); planks(b, r, 29, 39, 2, 2, 6);
  // 桟橋の縁: 苔の杭、葦、睡蓮、つないだ小舟
  const inDock = (x, z, m) => [[33, 34, 7, 7], [27, 36, 6, 3], [29, 39, 2, 2], [22, 34, 5, 7]].some(([a, c, w, d]) => x > a - m && x < a + w + m && z > c - m && z < c + d + m);
  for (const [x0, z0, x1, z1, nx, nz] of [[33, 34, 40, 34, 0, -1], [40, 34, 40, 41, 1, 0], [33, 41, 40, 41, 0, 1], [33, 34, 33, 36, -1, 0], [33, 39, 33, 41, -1, 0], [27, 36, 33, 36, 0, -1], [31, 39, 33, 39, 0, 1], [27, 39, 29, 39, 0, 1], [29, 41, 31, 41, 0, 1], [29, 39, 29, 41, -1, 0]]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    for (let u = r() * 0.5; u < len; u += 0.3 + r() * 0.5) {
      const x = x0 + (x1 - x0) * u / len, z = z0 + (z1 - z0) * u / len, o = 0.2 + r() * 0.35, px = x + nx * o, pz = z + nz * o, k = r();
      box(b, ['#b08a5a', '#8c6a44'][k < 0.5 ? 0 : 1], x + nx * 0.12, 5.97, z + nz * 0.12, nx ? 0.18 + r() * 0.35 : 0.32, 0.05, nz ? 0.18 + r() * 0.35 : 0.32);
      if (inDock(px, pz, 0.05)) continue;
      if (k < 0.3) { const h = 0.8 + r() * 0.5; cyl(b, '#5d4a34', px, 5.1 + h / 2, pz, 0.14, h); b.add(BALL, '#6f8f34', px, 5.1 + h, pz, 0, 0.19, 0.11, 0.19); b.add(BALL, '#56762c', px + nx * 0.1, 4.9 + h, pz + nz * 0.1, 0, 0.09, 0.2, 0.09); }
      else if (k < 0.75) { for (let i = 0; i < 6; i++) { const hh = 0.6 + r() * 0.55, qx = px + nx * r() * 0.3 + (r() - 0.5) * 0.3, qz = pz + nz * r() * 0.3 + (r() - 0.5) * 0.3; b.add(CONE, ['#9cb45c', '#7d9a44', '#c3bc6a'][i % 3], qx, LAKE + hh / 2, qz, 0, 0.04, hh, 0.04, r() * 0.4 - 0.2, r() * 0.4 - 0.2); if (i === 0) cyl(b, '#7a4a2a', qx, LAKE + hh, qz, 0.05, 0.22); } }
      for (let i = 0; i < 2; i++) { const q = 0.45 + r() * 1.1; if (inDock(x + nx * q, z + nz * q, 0.15)) continue; b.add(DISC, ['#4f8a3c', '#78ac4a', '#94bc58'][Math.floor(r() * 3)], x + nx * q + (r() - 0.5) * 0.4, LAKE + 0.03 + r() * 0.02, z + nz * q + (r() - 0.5) * 0.4, r() * 6, 0.18 + r() * 0.28, 0.02, 0.14 + r() * 0.22); if (r() < 0.16) { for (let p = 0; p < 6; p++) b.add(ROCK, '#ffd6ea', x + nx * q + Math.cos(p) * 0.13, LAKE + 0.14, z + nz * q + Math.sin(p) * 0.13, -p, 0.13, 0.06, 0.07); b.add(ROCK, '#ffd23d', x + nx * q, LAKE + 0.2, z + nz * q, 0, 0.07); } }
    }
  }
  for (const [x, z, ry, hull] of [[35.4, 42.3, 0.15, '#b4503c'], [38.9, 42.2, -0.25, '#3d6f8a'], [41.3, 36.4, 1.45, '#c99a3c'], [28.2, 34.6, 0.35, '#6a8a4a']]) {
    b.add(BALL, hull, x, LAKE + 0.12, z, ry, 1.15, 0.34, 0.52); b.add(BALL, '#5a3c28', x, LAKE + 0.34, z, ry, 0.9, 0.14, 0.36); box(b, '#d9b47a', x, LAKE + 0.45, z, 0.16, 0.06, 0.82, ry);
    for (const e of [-1, 1]) box(b, '#e8d2a4', x + Math.sin(ry) * e * 0.45, LAKE + 0.45, z + Math.cos(ry) * e * 0.45, 1.5, 0.07, 0.08, ry);
    const dz = z > 40 ? -1 : z < 36 ? 1 : 0, dx = x > 40 ? -1 : 0; box(b, '#efe3c2', x + dx * 0.6, LAKE + 0.55, z + dz * 0.62, dx ? 1.1 : 0.04, 0.03, dz ? 1.1 : 0.04, 0, dz * 0.45, -dx * 0.45);
  }
  // 水草の浮き島
  const isle = slab(r, up, 22, 34, 5, 7, 6, 0.4, [['#5c6e38', 0.3, 0.99], ['#5a4a32', 0.35, 0.93]], marsh);
  for (let i = 0; i < 90; i++) { const x = 21.7 + r() * 5.6, z = 33.7 + r() * 7.6, rim = x < 22.3 || x > 26.6 || z < 34.3 || z > 40.7; if (!rim || Math.abs(z - 37.5) < 1.3) continue; up.add(DISC, ['#5e9444', '#7aae4c'][i % 2], x, 5.9, z, 0, 0.3 + r() * 0.35, 0.14, 0.3 + r() * 0.3); if (i % 2) reed(up, r, x, 5.95, z, '#a8b468', 6); if (i % 7 === 0) up.add(ROCK, '#ffe6f0', x, 6.1, z, 0, 0.13); }
  // 秘密 1: 舟だまりの蛙
  b.add(BALL, '#62a83a', 30.2, 6.2, 40.55, 0, 0.3, 0.2, 0.26); for (const e of [-1, 1]) { b.add(BALL, '#62a83a', 30.2 + e * 0.13, 6.4, 40.45, 0, 0.09); b.add(BALL, '#14240c', 30.2 + e * 0.13, 6.42, 40.38, 0, 0.04); }
  // 地下: 石灰の床と段のふち
  for (const [x, z, w, d, h] of [[6, 28, 8, 7, -3], [8, 5, 6, 10, -3.62], [14, 11, 2, 2, -3.62]]) {
    const shelf = slab(r, b, x, z, w, d, h, 0.75, [['#8d8270', 0.34, 1], ['#6f6659', 0.4, 0.93], ['#544d44', 0.5, 0.82]], caveRock, { roughness: 0.4 });
    rock.add(shelf);
    // 縁の丸石と、鍾乳石の根もと
    shelf.userData.edge.forEach(([px, pz], i) => {
      if (Math.abs(px - 10) < 1.8 && (Math.abs(pz - 28) < 1.2 || Math.abs(pz - 15) < 1.2)) return;
      stone(b, r, px, h - 0.22, pz, 0.24 + r() * 0.3, ['#9d917a', '#847a68', '#b3a488'][i % 3]);
      if (i % 4 === 1) { const ox = (px - x - w / 2) * 0.07, oz = (pz - z - d / 2) * 0.07, q = 0.26 + r() * 0.2; for (let k = 0; k < 4; k++) b.add(BALL, ['#8f8068', '#a8987a', '#c2b292', '#ddcfae'][k], px + ox, h - 0.35 + k * q * 0.8, pz + oz, r() * 6, q * (1 - k * 0.22), q * 0.65, q * (1 - k * 0.22)); }
    });
  }
  // 秘密 2: 白いホライモリのいる水たまり
  glow.add(DISC, '#3fb8c0', 15.1, -3.6, 12, 0, 0.7, 0.02, 0.7);
  // 秋の湖底の床
  const flats = slab(r, up, -2, 3, 10, 7, 1.5, 0.6, [['#8a6c3c', 0.3, 1], ['#6e5432', 0.4, 0.95], ['#54402a', 0.4, 0.86]], lakeBed);
  flats.userData.edge.forEach(([x, z], i) => { if (i % 2) reed(up, r, x, 1.45, z, ['#e5c45a', '#c79a36', '#9ea23e'][i % 3], 5); else stone(up, r, x, 1.4, z, 0.16 + r() * 0.2, '#b59a70'); });
  // 冬: 雪の岸・城への石だたみ
  box(white, '#d8dcf0', -9.5, 4.502, 6.5, 13, 0.006, 9);
  patch(white, r, -16, 2, 13, 9, 4.506, ['#e6e8f6', '#c8d0ee', '#dcdff2'], 90, 0.3, 0.8);
  for (let i = 0; i < 70; i++) reed(white, r, -15.6 + r() * 12.2, 4.45, i % 2 ? 2.3 + r() * 0.4 : 10.3 + r() * 0.4, '#8a7c5c', 3);
  for (let i = 0; i < 9; i++) white.add(DISC, '#7688ae', -4 - i * 1.15, 4.52, 6.5 + (i % 2 ? 0.25 : -0.25), 0, 0.14, 0.004, 0.1);
  // 雪だるまと、岸の小さなもみ
  for (const [y, q, c] of [[0.3, 0.34, '#f4f8ff'], [0.75, 0.24, '#f4f8ff'], [1.08, 0.17, '#ffffff']]) white.add(BALL, c, -15, 4.5 + y, 9.9, 0, q);
  roof(white, '#e07a30', -14.82, 5.58, 10.02, 0.05, 0.2); cyl(white, '#8d3f30', -15, 5.32, 9.9, 0.13, 0.22);
  pine(white, -15.2, 4.5, 2.8, 1.1, '#2e5058'); pine(white, -4.2, 4.5, 10.4, 0.8, '#2e5058');
  // 氷の細道
  box(b, '#74aad6', -12, 4.502, -3, 6, 0.006, 10);
  const pane = slab(r, b, -15, -8, 6, 10, 4.503, 0.35, [['#6f9cc8', 0.16, 0.995], ['#40669a', 0.2, 0.96]], (c, w, d, q) => clearIce(c, w, d, q, '#70b0d6'), { roughness: 0.1, emissive: C('#123a5c') });
  for (let i = 0; i < 26; i++) box(b, '#e4f4ff', -14.4 + r() * 4.8, 4.52, -7.4 + r() * 8.8, 0.4 + r() * 1.2, 0.004, 0.03, r() * 3);
  for (let z = -19.6; z < -14.2; z += 0.62) for (let x = -14.7; x < -9.1; x += 0.7) box(b, ['#b9b4b4', '#cac4c2', '#a8a3a8'][(Math.round(x * 3 + z * 5) % 3 + 3) % 3], x + (r() - 0.5) * 0.1, 4.503, z, 0.62, 0.01, 0.54, (r() - 0.5) * 0.2);
  for (let z = -29.7; z < -20; z += 0.6) box(b, z % 1.2 < -0.5 ? '#c4bcb4' : '#ada6a2', -12, 4.5 + 1.8 * (-20 - z) / 10 + 0.01, z, 3.7, 0.02, 0.5, 0, Math.atan(0.18));
  for (let z = -37.6; z < -30; z += 0.75) for (let x = -15.6; x < -8.2; x += 0.75) box(b, (Math.round((x + z) * 1.34) % 2) ? '#d9c8ae' : '#bfae98', x, 6.303, z, 0.68, 0.01, 0.68);
  for (const [x, z, w, d, h] of [[-16, 2, 13, 9, 4.5], [-15, -20, 6, 6, 4.5], [-16, -38, 8, 8, 6.3]]) for (let i = 0; i <= (w + d) * 3; i++) { const u = r(), e = r() < 0.5; const px = e ? x + u * w : x + (r() < 0.5 ? 0 : w), pz = e ? z + (r() < 0.5 ? 0 : d) : z + u * d; if ((px > -4 || Math.abs(px + 12) < 3.2) && !(h > 6 && pz < -36)) continue; stone(white, r, px, h - 0.15, pz, 0.3 + r() * 0.3, '#eef3fd'); }
  for (let k = 0; k < 3; k++) { box(b, ['#8c8890', '#77747e', '#625f6c'][k], -12, 5.9 - k * 0.55, -34, 8 + k * 0.6, 0.55, 8 + k * 0.6); box(b, ['#8c8890', '#77747e', '#625f6c'][k], -12, 4.2 - k * 0.2, -17, 6 + k * 0.3, 0.2, 6); }
  // 城の庭の灯籠
  for (const [x, z] of [[-15.6, -37.6], [-8.4, -37.6], [-15.6, -30.4], [-8.4, -30.4], [-14.4, -20], [-9.6, -20]]) { const y = z > -25 ? 4.5 : 6.3; cyl(b, '#4c3c30', x, y + 0.5, z, 0.08, 1); box(glow, '#ffc65c', x, y + 1.1, z, 0.28, 0.32, 0.28); roof(b, '#4c3c30', x, y + 1.38, z, 0.26, 0.22); }
  const g = new THREE.Group(); g.add(rock, pane); g.add(b.mesh()); g.add(glow.mesh({ emissive: C('#ff9a30'), emissiveIntensity: 0.9 }, false)); const u = up.mesh(); u.add(isle, flats); g.add(u); g.userData.up = u; const w = white.mesh(); g.add(w); g.userData.white = w; return g;
}

// 秘密の生き物。玉が近づくと顔を出す
function critter(kind) {
  const b = new Bag();
  if (kind === 'olm') { for (let i = 0; i < 9; i++) b.add(BALL, '#ffd9d0', -0.4 + i * 0.11, 0, Math.sin(i * 0.9) * 0.12, 0, 0.11 - i * 0.008); for (const e of [-1, 1]) for (let k = 0; k < 3; k++) cyl(b, '#ff7a80', -0.36 + k * 0.05, 0.05, e * 0.14, 0.015, 0.14, e * 0.9); }
  else { b.add(BALL, '#a89a86', 0, 0, 0, 0, 0.24, 0.26, 0.22); for (const e of [-1, 1]) { b.add(BALL, '#8a7c6a', e * 0.15, 0.25, 0, 0, 0.08); b.add(BALL, '#14100c', e * 0.09, 0.07, 0.19, 0, 0.05); } b.add(BALL, '#d9a0a0', 0, -0.02, 0.23, 0, 0.04); }
  return b.mesh(kind === 'olm' ? { emissive: C('#ff9a90'), emissiveIntensity: 0.25 } : {});
}

const KEY = {
  sun: ['#fff0d8', '#fffaf0', '#8fd8ff', '#ffb45e', '#ff9c58'], power: [2.0, 2.5, 1.0, 2.5, 4.4], env: [0.85, 0.8, 0.45, 0.65, 0.3],
  haze: ['#cfe0de', '#a9d4dc', '#07131f', '#e8a270', '#7a5c94'], hill: ['#8fb088', '#5f9a5c', '#5f9a5c', '#c8823c', '#8c8cc4'],
  sky: [['#a8c4d0', '#e8ecdc'], ['#5aa4d0', '#cfeaea'], ['#02060c', '#0c2234'], ['#8a5a8c', '#ffb06a'], ['#141c4c', '#f09c94']], deep: [0.4, 0.4, 0, 0.3, 0],
};
const mixC = (list, ph, out) => { const i = Math.min(3, Math.floor(ph)); return out.set(list[i]).lerp(C(list[i + 1]), ph - i); };
const mixN = (list, ph) => { const i = Math.min(3, Math.floor(ph)); return list[i] + (list[i + 1] - list[i]) * (ph - i); };

const floorTex = canvasTex(256, (g, s) => { const r = rng(2); g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, s, s); for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? `rgba(60,50,30,${0.18 * r()})` : `rgba(255,255,255,${0.7 * r()})`; g.beginPath(); g.ellipse(r() * s, r() * s, 2 + r() * 12, 1 + r() * 4, r() * 3, 0, TAU); g.fill(); } }, true);
const COLORS = { court: '#b9ad96', floor: '#b9ad96', lawn: '#a9ac62', cloth: '#dcdcea', ice: '#c4e4f6' };

export default {
  ground: -8, dust: [0.25, 0.03, '#ffffff'],
  floor: { main: ['#ffffff', '#f4f2ee'], mat: {} },
  rail: { phys: {} }, trim: null, thick: 0.3,
  skirt: (w) => (w.a[1] < 0 ? 1.6 : w.a[1] > 5.9 && w.a[1] < 6.1 ? 0.35 : 0.8),

  mat(name) { const m = std({ vertexColors: true, map: floorTex, color: COLORS[name] || '#b9ad96', roughness: name === 'ice' ? 0.12 : 0.85 }); if (name === 'lawn' || name === 'court') above.add(m); if (name === 'cloth') snow = m; return m; },
  side(name) { const m = std({ color: '#76664e', side: THREE.DoubleSide, vertexColors: false }); if (name === 'lawn' || name === 'court') above.add(m); return m; },

  sheet(s, kit) {
    const { nu, nv, pts } = s, P = [], col = [], uv = [], I = [], swirl = s.skin === 'swirl', c = C(0), len = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const q = pts[j * (nu + 1) + i], e = Math.abs(j / nv - 0.5) * 2;
      P.push(...q); uv.push(i / nu * (swirl ? 22 : 9), j / nv);
      c.set(swirl ? '#3fb8c4' : '#2f9aa8').lerp(C(swirl ? '#e8fbff' : '#bfeee8'), ease(0.5, 1, e));
      col.push(c.r, c.g, c.b);
      if (i < nu && j < nv) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(I); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const tex = water(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const g = new THREE.Group(), m = new THREE.Mesh(geo, std({ vertexColors: true, map: tex, side: THREE.DoubleSide, roughness: 0.18, emissive: C(swirl ? '#0e4a52' : '#0c5a60'), emissiveIntensity: swirl ? 0.25 : 0.7 }));
    m.receiveShadow = true; g.add(m);
    // 水ぎわの石と葦
    const b = new Bag(), r = rng(swirl ? 51 : 53);
    for (const j of [0, nv]) for (let i = 0; i <= nu; i++) { const q = pts[j * (nu + 1) + i]; stone(b, r, q[0], q[1] - 0.06, q[2], 0.14 + r() * 0.12, swirl ? '#e6f6f2' : ['#d8c9a8', '#a99c86'][i % 2]); if (swirl && j === nv && i % 5 === 2) reed(b, r, q[0], q[1], q[2], '#8fae58', 4); }
    g.add(b.mesh());
    kit.anim.push((t) => { tex.offset.x = -t * (swirl ? 1.1 : 0.55) % 1; if (swirl && S) g.visible = S.ph < 1.6; });
    return g;
  },

  rails(rails) {
    const r = rng(71), low = new Bag(), high = new Bag(), frost = new Bag();
    for (const q of rails) {
      if (q.e[1] > 1) continue;
      const b = q.c[1] > 5.4 && q.c[0] > 18 ? high : low, [x, y, z] = q.c, len = q.e[0] * 2, u = q.u, n = Math.max(1, Math.round(len / 0.34)), base = y - q.e[1] * q.v[1];
      for (let i = 0; i < n; i++) {
        const k = ((i + 0.5) / n - 0.5) * len, px = x + u[0] * k, pz = z + u[2] * k, py = base + u[1] * k;
        if (base > 5.8 && px > 26.5) { if (i % 3 === 0) cyl(b, '#6b5136', px, py + 0.2, pz, 0.08, 0.44); box(b, '#d8b47a', px, py + q.e[1] * 1.6, pz, len / n + 0.04, 0.07, 0.07, Math.atan2(-u[2], u[0])); }
        else if (base > 5.8 && px > 18) reed(b, r, px, py, pz, '#9cb45c', 5);
        else if (base < 0) { stone(b, r, px + u[2] * (r() - 0.5) * 0.4, py + 0.05, pz + u[0] * (r() - 0.5) * 0.4, 0.14 + r() * 0.3, ['#e0d2b0', '#b4a58a'][i % 2]); if (i % 4 === 0) roof(b, '#d8c8a4', px, py + 0.35, pz, 0.13, 0.55); }
        else if (base < 3) { stone(b, r, px + u[2] * (r() - 0.5) * 0.5, py + 0.04, pz + u[0] * (r() - 0.5) * 0.5, 0.1 + r() * 0.24, '#b89a5a'); reed(b, r, px, py + 0.1, pz, '#e5c45a', 4); }
        else stone(frost, r, px + u[2] * (r() - 0.5) * 0.25, py + 0.12, pz + u[0] * (r() - 0.5) * 0.25, 0.16 + r() * 0.22, i % 3 ? '#eef3ff' : '#b8c0d4');
      }
    }
    const g = new THREE.Group(), u = high.mesh(); const ice = frost.mesh(); this.frost = ice.material; g.add(low.mesh(), u, ice); if (S) S.railUp = u; else railUp = u; return g;
  },

  mover(m, kit) {
    const b = new Bag(); let o;
    if (m.type === 'tray') {
      b.add(BALL, '#9c5a34', 0, -0.2, 0, 0, 1.35, 0.34, 1.05); box(b, '#c9a06a', 0, -0.06, 0, m.hw * 2, 0.12, m.hd * 2);
      for (const e of [-1, 1]) { box(b, '#a8643a', 0, 0.2, e * 0.93, 2.1, 0.46, 0.14); box(b, '#e6c48c', 0, 0.45, e * 0.93, 2.2, 0.07, 0.2); }
      cyl(b, '#7a5636', 0.2, 0.55, 1.35, 0.04, 1.6, 1.1);
      o = b.mesh(); kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); o.visible = !S || S.ph < 1.6; });
    } else if (m.type === 'disc') {
      const s = new THREE.Shape(), r = rng(81); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, k = m.r * (i % 18 ? 0.95 + r() * 0.09 : 1); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
      const slab = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }); slab.rotateX(Math.PI / 2); b.add(slab, '#cfeaff', 0, 0, 0);
      for (let i = 0; i < 40; i++) { const a = r() * TAU, q = m.r * (0.55 + r() * 0.38); b.add(DISC, '#ffffff', Math.cos(a) * q, 0.004, Math.sin(a) * q, 0, 0.12 + r() * 0.3, 0.006, 0.1 + r() * 0.2); }
      for (let i = 0; i < 9; i++) { let x = (r() - 0.5) * m.r, z = (r() - 0.5) * m.r, a = r() * TAU; for (let k = 0; k < 3; k++) { const nx = x + Math.cos(a) * 0.5, nz = z + Math.sin(a) * 0.5; if (Math.hypot(nx, nz) > m.r * 0.9) break; box(b, '#6fa4d8', (x + nx) / 2, 0.009, (z + nz) / 2, 0.52, 0.004, 0.035, -a); x = nx; z = nz; a += r() - 0.5; } }
      o = b.mesh({ roughness: 0.2 }); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
    } else if (m.type === 'bump') {
      const r = rng(83);
      if (m.skin === 'lily') { b.add(BALL, '#5e9444', 0, 0.1, 0, 0, m.r, 0.25, m.r); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(BALL, '#ffd0e4', Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2, -a, 0.24, 0.09, 0.11); } b.add(BALL, '#ffd23d', 0, 0.5, 0, 0, 0.13); }
      else if (m.skin === 'stone') { for (let k = 0; k < 4; k++) b.add(DISC, ['#a99c86', '#c4b69a', '#ddd0b0', '#efe6cc'][k], 0, m.tall * (k + 0.5) / 4, 0, 0, m.r * (1 - k * 0.12), m.tall / 4, m.r * (1 - k * 0.12)); }
      else { roof(b, '#e0b24c', 0, m.tall * 0.6, 0, m.r * 1.15, m.tall * 1.2); cyl(b, '#c79a36', 0, m.tall * 0.3, 0, m.r, m.tall * 0.6); cyl(b, '#6e4c30', 0, m.tall * 1.3, 0, 0.05, 0.4); for (let i = 0; i < 10; i++) reed(b, r, Math.cos(i) * m.r, 0, Math.sin(i) * m.r, '#e5c45a', 2); }
      o = b.mesh(); o.position.set(m.x, m.y, m.z);
    } else if (m.type === 'spring') {
      cyl(b, '#c99a3a', 0, 0.02, 0, m.r, 0.05); for (let i = 0; i < 70; i++) { const a = i * 2.4, q = Math.sqrt(i / 70) * m.r; box(b, i % 2 ? '#f0d070' : '#d8ac44', Math.cos(a) * q, 0.06 + (i % 3) * 0.008, Math.sin(a) * q, 0.34, 0.025, 0.05, a * 1.7); }
      o = b.mesh(); o.position.set(m.x, m.y, m.z);
      const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.07, 8, 40), std({ color: '#fff0a0', emissive: C('#ffcf40'), emissiveIntensity: 1.2 }))); ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; o.add(ring);
      kit.anim.push((t, w) => { const a = w.t - m.hit; o.scale.y = a < 0.5 ? 1 + Math.sin(a * 25) * 6 * (0.5 - a) : 1; ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06); });
    } else return null;
    return o;
  },

  float(f, kit) {
    const hole = f.skin === 'hole', n = 130, r = rng(hole ? 91 : 93), y0 = f.y0, y1 = f.y1;
    const im = fx(new THREE.InstancedMesh(BALL, new THREE.MeshBasicMaterial({ color: '#e4fbff', transparent: true, opacity: 0.8, depthWrite: false }), n)), o = new THREE.Object3D();
    const seeds = Array.from({ length: n }, () => [r(), r() * TAU, r()]), cx = f.x + f.w / 2, cz = f.z + f.d / 2;
    kit.anim.push((t) => {
      im.visible = !S || (hole ? S.ph < 1.6 : S.ph > 1.6 && S.ph < 2.5);
      seeds.forEach(([k, a, q], i) => { const u = (k + t * (hole ? 0.45 : 0.7)) % 1, y = hole ? y0 - u * (y0 - y1) : y1 + u * (y0 - y1), rad = hole ? 0.5 + q * 1.6 * (1 - u * 0.6) : 0.3 + q * q * 1.5; const b = a + t * (hole ? 3 : 1) + u * 5; o.position.set(cx + Math.cos(b) * rad, y, cz + Math.sin(b) * rad); o.scale.set(0.05 + q * 0.04, hole ? 0.22 : 0.09 + q * 0.09, 0.05 + q * 0.04); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.instanceMatrix.needsUpdate = true;
    });
    im.frustumCulled = false; return im;
  },

  goal(G) {
    const b = new Bag(), lit = new Bag(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    b.add(TORUS, '#ffd27a', 0, 0.03, 0, 0, 1.25, 1.25, 0.6, Math.PI / 2);
    for (const e of [-1, 1]) { cyl(b, '#ded4bf', e * 1.6, 1.1, -0.6, 0.4, 2.2); roof(b, '#8d4a44', e * 1.6, 2.7, -0.6, 0.55, 1); box(lit, '#ffd070', e * 1.6, 1.4, -0.18, 0.2, 0.36, 0.1); }
    box(b, '#ded4bf', 0, 2.1, -0.6, 2.8, 0.35, 0.45); box(lit, '#ffd070', 0, 1.75, -0.6, 0.3, 0.34, 0.3);
    const g = new THREE.Group(); g.add(b.mesh()); g.add(lit.mesh({ emissive: C('#ffb040'), emissiveIntensity: 1.6 }, false)); g.position.set(x, G.h, z); return g;
  },

  check(c, i, kit) {
    const g = new THREE.Group(), b = new Bag(); cyl(b, '#5a4434', 0, 0.45, 0, 0.05, 0.9); box(b, '#6a5038', 0, 0.9, 0, 0.26, 0.05, 0.26); g.add(b.mesh());
    const lamp = std({ color: '#d8d0b8', emissive: C('#ffb840'), emissiveIntensity: 0 }), m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), lamp); m.position.y = 1.05; g.add(m);
    g.position.set(c.x + 0.25, c.h, c.z + 0.25); kit.anim.push((t, w) => { lamp.emissiveIntensity = w.checkIndex >= i ? 1.8 : 0; g.visible = !S || (c.h > 5.9 ? S.ph < 1.6 : true); }); return g;
  },

  sky(g, W, H, ph) {
    const k = typeof ph === 'number' && ph <= 4 ? ph : 0, gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#' + mixC(KEY.sky.map((q) => q[0]), k, C(0)).getHexString()); gr.addColorStop(1, '#' + mixC(KEY.sky.map((q) => q[1]), k, C(0)).getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  },

  build(kit) {
    const r = rng(7), group = kit.base;
    const path = kit.world.stage.path.map((p) => [p[0], typeof p[1] === 'function' ? 0 : p[1]]);
    const dense = []; for (let i = 1; i < path.length; i++) for (let k = 0; k < 1; k += 0.25) dense.push([path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k]);
    const olm = critter('olm'), mouse = critter('mouse'); olm.position.set(15.1, -3.52, 12); mouse.position.set(2.4, 2.7, 3.05);
    S = { ph: 0, lake: lakeGroup(r), cave: caveGroup(r), meadow: meadowGroup(r), winter: winterGroup(r), hills: hills(r, dense), olm, mouse, top: 0, end: 0, railUp };
    S.road = road(r); group.add(S.lake, S.cave, S.meadow, S.winter, S.hills, S.road, olm, mouse);
  },

  mood(t, w, e) {
    if (!S) return;
    const b = w.ball, dt = e.dt ?? 0.016;
    let zone, target;
    if (b.y < 1.3 && w.checkIndex >= 0) { zone = 'cave'; target = 2; }
    else if (w.checkIndex >= 2 && b.x < -4.5) { zone = 'winter'; target = 4; }
    else if (w.checkIndex >= 2 && b.z < 15) { zone = 'meadow'; target = 3; }
    else { zone = 'lake'; target = ease(24, 13, b.x); }
    S.ph += (target - S.ph) * Math.min(1, dt * 3); if (Math.abs(target - S.ph) > 1.2) S.ph = target;
    const ph = S.ph;
    for (const k of ['lake', 'cave', 'meadow', 'winter']) { S[k].visible = k === zone; if (k === zone) S[k].userData.tick?.(t); }
    S.road.userData.up.visible = zone !== 'cave'; S.road.userData.white.visible = zone === 'winter'; if (snow) snow.color.set('#c9ac58').lerp(C(COLORS.cloth), ease(3, 4, ph)); if (snow && ph < 3.5) snow.color.lerp(C('#e2b852'), 0.6); S.meadow.userData.cut.visible = zone === 'meadow'; this.frost?.color.set(ph < 3.5 ? '#c9a266' : '#ffffff'); if (S.railUp) S.railUp.visible = zone !== 'cave'; for (const m of above) m.visible = zone !== 'cave';
    S.hills.visible = zone !== 'cave'; S.hills.position.y = zone === 'meadow' ? MEADOW - 0.6 : zone === 'winter' ? ICE - 0.6 : LAKE - 0.4;
    mixC(KEY.hill, ph, S.hills.material.color);
    mixC(KEY.sun, ph, e.sun.color); e.sun.intensity = mixN(KEY.power, ph); e.scene.environmentIntensity = mixN(KEY.env, ph);
    if (e.haze) { mixC(KEY.haze, ph, e.haze.color); e.haze.near = zone === 'cave' ? 8 : 9; e.haze.far = zone === 'cave' ? 34 : 42; }
    const bg = e.scene.background, step = Math.round(ph * 8);
    if (bg?.image?.getContext && bg.userData.step !== step) { bg.userData.step = step; this.sky(bg.image.getContext('2d'), bg.image.width, bg.image.height, step / 8); bg.needsUpdate = true; }
    if (S.winter.userData.lamps) S.winter.userData.lamps.emissiveIntensity = 0.8 + ease(-14, -30, b.z) * 1.4 + (w.done ? 1 : 0);
    const near = (o, d) => ease(d + 2, d, Math.hypot(b.x - o.position.x, b.z - o.position.z));
    S.olm.visible = zone === 'cave'; S.olm.rotation.y = Math.sin(t * 0.8) * 0.5 + near(S.olm, 3) * t * 2;
    S.mouse.visible = zone === 'meadow'; S.mouse.position.y = 2.15 + near(S.mouse, 3.5) * 0.65;
    // 冬は低い夕日。片側が桃色と金、反対側は青い影
    const dusk = ease(3.2, 4, ph);
    e.sun.position.set(-18 - 20 * dusk, 44 - 29 * dusk, 10 + 2 * dusk);
    e.fill.color.set('#5a74e0'); e.fill.groundColor.set('#30386a'); e.fill.intensity = 0.75 * dusk;
    // 干し草の跳び台では、真上から湖と草原の境目を見る
    const want = zone !== 'cave' && b.fly && w.checkIndex >= 3 && b.x < 0 && b.x > -9 ? 1 : 0;
    S.top += (want - S.top) * Math.min(1, dt * (want ? 2.6 : 1.4));
    const cam = e.camera, len = cam.position.length(), k = S.top;
    // 城の庭では、向きは変えずに低く構えて城を見上げる
    const last = zone === 'winter' && (w.done || b.z < -32) ? 1 : 0;
    S.end += (last - S.end) * Math.min(1, dt * (w.done ? 5 : 1.8));
    const n = S.end;
    cam.position.set(1 - 0.72 * k, 0.98 + 0.9 * k - 0.6 * n, 1 - 0.4 * k).setLength(len); cam.lookAt(-2.6 * n, 2.6 * n, -2.6 * n);
    if (e.haze && n > 0) { e.haze.near += (len - 4 - e.haze.near) * n; e.haze.far += (len + 75 - e.haze.far) * n; }
  },
};
