// 傘をたたむ市場の見た目。線路ぎわの市を、色の布と品物の山で詰める
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, WATER = 1.35, TRACK = 9.5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const CLOTH = ['#e23a2e', '#f7b500', '#1f6fd0', '#f4701f', '#149a8c', '#e23a2e', '#f7b500', '#1f6fd0', '#c8387e'];

// ───── 形の貯め場所。色は頂点に焼いて、材質ごとに 1 枚へまとめる
const O = new THREE.Object3D(), C = new THREE.Color();
const G = {
  ball: new THREE.IcosahedronGeometry(1, 1), gem: new THREE.IcosahedronGeometry(1, 0), box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8), drum: new THREE.CylinderGeometry(1, 0.8, 1, 10), cone: new THREE.ConeGeometry(1, 1, 6),
  banana: new THREE.TorusGeometry(1, 0.28, 3, 6, 1.9), ring: new THREE.TorusGeometry(1, 0.22, 3, 10), bit: new THREE.OctahedronGeometry(1, 0), hat: new THREE.ConeGeometry(1, 0.5, 10, 1, true),
};
class Heap {
  constructor() { this.list = []; }
  add(geo, color, p, s = 1, r) {
    O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(O.matrix);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    C.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) C.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.list.push(g); return this;
  }
  // 区画ごとに分けて、画面の外は描かせない
  mesh(mat, cell = 16, cast = true) {
    const out = new THREE.Group(), parts = new Map();
    for (const g of this.list) { g.computeBoundingBox(); const k = Math.floor((g.boundingBox.min.x + g.boundingBox.max.x) / 2 / cell); (parts.get(k) || parts.set(k, []).get(k)).push(g); }
    for (const l of parts.values()) { const m = new THREE.Mesh(mergeGeometries(l), mat); m.castShadow = cast; m.receiveShadow = true; out.add(m); }
    this.list = []; return out;
  }
}
const paint = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, ...o });
const made = {};
const once = (k, f) => (made[k] ||= f());

// ───── 絵
const planks = (base, gap) => once('planks' + base, () => canvasTex(512, (g, s) => {
  const r = rng(5); g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 64) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,236,200' : '70,40,16'},${0.08 + r() * 0.14})`; g.fillRect(0, y, s, 64);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(74,42,18,${0.08 + r() * 0.16})`; g.fillRect(r() * s, y + r() * 62, 20 + r() * 90, 1.5); }
    g.fillStyle = gap; g.fillRect(0, y, s, 4); g.fillRect((y * 7 + 90) % s, y, 4, 64);
  }
}));
const gravel = () => once('gravel', () => canvasTex(512, (g, s) => {
  const r = rng(9); g.fillStyle = '#bcae98'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1700; i++) { const v = r(); g.fillStyle = v < 0.45 ? '#a39584' : v < 0.7 ? '#d2c6ae' : v < 0.9 ? '#ae9f8a' : '#8f8274'; g.beginPath(); g.ellipse(r() * s, r() * s, 1.5 + r() * 5, 1.5 + r() * 4, r() * 3, 0, TAU); g.fill(); }
}));
const stripes = () => once('stripes', () => canvasTex(256, (g, s) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 64) { g.fillStyle = 'rgba(120,90,70,.20)'; g.fillRect(x, 0, 26, s); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 30, 0, 3, s); }
  const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(70,40,30,.32)'); q.addColorStop(0.3, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s);
}));
const ripple = () => once('ripple', () => canvasTex(512, (g, s) => {
  const r = rng(21); g.fillStyle = '#3f8c86'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 700; i++) { const x = r() * s, y = r() * s, w = 10 + r() * 46; g.strokeStyle = r() < 0.5 ? 'rgba(190,232,214,.26)' : 'rgba(14,62,68,.30)'; g.lineWidth = 2 + r() * 3; for (const dx of [-s, 0, s]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + w / 2, y - 5, x + dx + w, y); g.stroke(); } }
}));

const soft = () => once('soft', () => canvasTex(128, (g, s) => {
  const q = g.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s * 0.56); q.addColorStop(0, '#fff'); q.addColorStop(0.55, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s);
}));

const ice = () => once('ice', () => canvasTex(512, (g, s) => {
  const r = rng(33); g.fillStyle = '#cfe8f6'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, w = 30 + r() * 60; g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(96,160,196,.3)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + 12); g.lineTo(x + w * 0.7, y + w * 0.8); g.lineTo(x - 8, y + w * 0.5); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.stroke(); }
}));

const bamboo = () => once('bamboo', () => canvasTex(256, (g, s) => {
  for (let y = 0; y < s; y += 32) { const q = g.createLinearGradient(0, y, 0, y + 32); q.addColorStop(0, '#7a6428'); q.addColorStop(0.35, '#fff0b4'); q.addColorStop(1, '#a88c3c'); g.fillStyle = q; g.fillRect(0, y, s, 32); g.fillStyle = 'rgba(90,66,20,.6)'; g.fillRect((y * 5) % s, y, 6, 32); }
}));

// ───── 品物。(x, y, z) は台の上の中心、w×d は広さ
const fruit = {
  mango(h, x, y, z, r) { pile(x, y, z, 0.17, (px, py, pz) => h.add(G.gem, r() < 0.3 ? '#e98a1c' : '#ffc928', [px, py, pz], [0.13, 0.1, 0.1], [0, r() * 3, 0.3])); },
  melon(h, x, y, z, r) { pile(x, y, z, 0.3, (px, py, pz) => { h.add(G.gem, '#2e8b3a', [px, py + 0.04, pz], [0.22, 0.18, 0.18], [0, r(), 0]); h.add(G.ring, '#b8dc62', [px, py + 0.04, pz], [0.185, 0.185, 0.04], [0, 1.4 + r(), 0]); }, 2); },
  dragon(h, x, y, z, r) { pile(x, y, z, 0.2, (px, py, pz) => { h.add(G.gem, '#e8267c', [px, py, pz], [0.12, 0.14, 0.12], [r(), r() * 3, 0]); for (let i = 0; i < 3; i++) h.add(G.cone, '#8fd14a', [px + (r() - 0.5) * 0.18, py + 0.08, pz + (r() - 0.5) * 0.18], [0.03, 0.12, 0.03], [r() - 0.5, 0, r() - 0.5]); }); },
  banana(h, x, y, z, r) { for (let j = 0; j < 7; j++) { const px = x + (r() - 0.5) * 0.8, pz = z + (r() - 0.5) * 0.6, a = r() * TAU; for (let i = 0; i < 4; i++) h.add(G.banana, r() < 0.2 ? '#c9d63a' : '#ffdc2e', [px + i * 0.035, y + 0.08 + (j > 4 ? 0.14 : 0), pz], 0.14, [-1.2 + i * 0.2, a, 0]); } },
  rambutan(h, x, y, z, r) { pile(x, y, z, 0.16, (px, py, pz) => h.add(G.bit, r() < 0.25 ? '#ff6a3c' : '#cf1f2e', [px, py, pz], 0.11, [r() * 3, r() * 3, r() * 3])); },
  lime(h, x, y, z, r) { pile(x, y, z, 0.16, (px, py, pz) => h.add(G.bit, r() < 0.2 ? '#d4e64a' : '#63b32e', [px, py, pz], 0.1, [r(), r(), r()])); },
  eggplant(h, x, y, z, r) { pile(x, y, z, 0.2, (px, py, pz) => { h.add(G.gem, '#5d2a86', [px, py, pz], [0.14, 0.08, 0.08], [0, 0.4, 0]); h.add(G.cone, '#3d8a3a', [px - 0.13, py + 0.02, pz], [0.05, 0.07, 0.05], [0, 0, 1.4]); }); },
  chili(h, x, y, z, r) { for (let i = 0; i < 34; i++) h.add(G.cone, r() < 0.25 ? '#2f9a34' : '#e3231b', [x + (r() - 0.5) * 0.75, y + 0.04 + r() * 0.1, z + (r() - 0.5) * 0.55], [0.038, 0.22, 0.038], [1.57, 0, r() * TAU]); },
  fish(h, x, y, z, r) {
    h.add(G.box, '#e8f6ff', [x, y + 0.03, z], [1, 0.08, 0.72]);
    for (let i = 0; i < 9; i++) { const px = x - 0.33 + (i % 3) * 0.33, pz = z - 0.22 + Math.floor(i / 3) * 0.22, c = r() < 0.3 ? '#e8705a' : '#8fa9bf'; h.add(G.gem, c, [px, y + 0.11, pz], [0.14, 0.035, 0.065]); h.add(G.cone, c, [px - 0.16, y + 0.11, pz], [0.05, 0.09, 0.02], [0, 0, -1.57]); h.add(G.gem, '#16232e', [px + 0.08, y + 0.14, pz + 0.02], 0.014); }
    for (let i = 0; i < 14; i++) h.add(G.gem, '#d6f1ff', [x + (r() - 0.5) * 0.95, y + 0.09, z + (r() - 0.5) * 0.68], 0.04, [r() * 3, r() * 3, 0]);
  },
  flowers(h, x, y, z, r) {
    for (let k = 0; k < 5; k++) {
      const px = x - 0.34 + (k % 3) * 0.34, pz = z - 0.16 + Math.floor(k / 3) * 0.32, c = ['#ff9b10', '#ffd21e', '#f04a92', '#ffffff', '#b04ad8', '#ff5a36'][Math.floor(r() * 6)];
      h.add(G.drum, '#8a9aa6', [px, y + 0.12, pz], [0.13, 0.24, 0.13]);
      for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? 0.1 : 0; h.add(G.gem, '#2f8a3c', [px + Math.cos(a) * q, y + 0.27, pz + Math.sin(a) * q], [0.07, 0.04, 0.07]); h.add(G.gem, c, [px + Math.cos(a) * q, y + 0.34 + (i ? 0 : 0.06), pz + Math.sin(a) * q], 0.065, [r(), r(), 0]); }
    }
  },
  garland(h, x, y, z, r) { for (let j = 0; j < 6; j++) h.add(G.ring, j % 3 === 2 ? '#fdfaf0' : j % 2 ? '#ff8c0a' : '#ffc414', [x - 0.3 + (j % 3) * 0.3, y + 0.07 + Math.floor(j / 3) * 0.08, z + (j > 2 ? 0.08 : -0.1)], 0.14, [1.57, 0, 0]); },
  spice(h, x, y, z, r) {
    for (let k = 0; k < 6; k++) {
      const px = x - 0.33 + (k % 3) * 0.33, pz = z - 0.18 + Math.floor(k / 3) * 0.36, c = ['#d43a14', '#e9a015', '#7a8c2a', '#f2d24a', '#8a4a22', '#e8661c', '#c8b48a'][Math.floor(r() * 7)];
      h.add(G.drum, '#b98a4a', [px, y + 0.07, pz], [0.16, 0.14, 0.16]); h.add(G.cone, c, [px, y + 0.23, pz], [0.14, 0.2, 0.14], [0, r(), 0]);
    }
  },
};
function pile(x, y, z, q, put, tall = 3) {
  const nx = Math.round(0.95 / q), nz = Math.round(0.66 / q);
  for (let k = 0; k < tall; k++) for (let i = 0; i < nx - k; i++) for (let j = 0; j < nz - k; j++) if (k === tall - 1 || i === 0 || j === 0 || i === nx - k - 1 || j === nz - k - 1) put(x + (i - (nx - k - 1) / 2) * q, y + q * 0.42 + k * q * 0.72, z + (j - (nz - k - 1) / 2) * q);
}
const KINDS = Object.keys(fruit);

// 店の人。台の向こうにしゃがんで品を並べる
function person(h, x, y, z, r, face = 0) {
  const shirt = ['#3a78c2', '#d0563f', '#6b9b52', '#8a5ea8', '#e8e0c8', '#2f8f8a', '#d98a2b'][Math.floor(r() * 7)], skin = '#c9895c';
  h.add(G.drum, '#3c4252', [x, y + 0.1, z], [0.2, 0.2, 0.2]); h.add(G.drum, shirt, [x, y + 0.36, z], [0.18, 0.36, 0.15], [Math.PI, 0, 0]);
  h.add(G.ball, skin, [x, y + 0.67, z], 0.13); h.add(G.ball, '#241a18', [x, y + 0.72, z - 0.02], [0.135, 0.1, 0.13]);
  if (r() < 0.6) h.add(G.hat, '#e2bd72', [x, y + 0.82, z], [0.27, 0.3, 0.27]);
  for (const s of [-1, 1]) h.add(G.cyl, shirt, [x + s * 0.19, y + 0.36, z + 0.08 * Math.cos(face)], [0.045, 0.3, 0.045], [-0.6 * Math.cos(face), 0, s * 0.35]);
}
function catHeap(c = '#e8913a', belly = '#f6e2c2') {
  const h = new Heap();
  h.add(G.ball, c, [0, 0.14, 0], [0.19, 0.14, 0.13]); h.add(G.ball, belly, [0.1, 0.11, 0], [0.1, 0.1, 0.1]);
  h.add(G.ball, c, [0.2, 0.28, 0], 0.11); h.add(G.ball, belly, [0.28, 0.25, 0], [0.05, 0.04, 0.06]);
  for (const s of [-1, 1]) { h.add(G.cone, c, [0.2, 0.4, s * 0.065], [0.045, 0.1, 0.045]); h.add(G.gem, '#1d1a12', [0.3, 0.3, s * 0.045], 0.018); h.add(G.ball, c, [0.14, 0.03, s * 0.08], [0.07, 0.035, 0.04]); }
  for (let i = 0; i < 6; i++) h.add(G.ball, i > 4 ? belly : c, [-0.2 - i * 0.035, 0.1 + i * i * 0.012, 0], 0.045);
  return h;
}
const cat = (mat, c, belly) => catHeap(c, belly).mesh(mat, 1e9);
function palm(h, x, y, z, r, tall = 3) {
  const lean = (r() - 0.5) * 0.6;
  for (let i = 0; i < 6; i++) h.add(G.cyl, i % 2 ? '#8a6a48' : '#9c7a54', [x + lean * (i / 6) ** 2, y + tall * (i + 0.5) / 6, z], [0.13 - i * 0.01, tall / 6 + 0.04, 0.13 - i * 0.01]);
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + r(); for (let k = 1; k <= 4; k++) h.add(G.bit, k % 2 ? '#3f9a3e' : '#58b04a', [x + lean + Math.cos(a) * k * 0.32, y + tall + 0.25 - k * k * 0.055, z + Math.sin(a) * k * 0.32], [0.24, 0.035, 0.1 - k * 0.012], [0, -a, -k * 0.14]); }
  for (let i = 0; i < 3; i++) h.add(G.ball, '#7a9a34', [x + lean + Math.cos(i * 2) * 0.16, y + tall - 0.05, z + Math.sin(i * 2) * 0.16], 0.13);
}
function house(h, x, y, z, r, w = 2.2) {
  const wall = ['#b9794a', '#8fa9a0', '#c9a066', '#a86a52', '#d8c8a0'][Math.floor(r() * 5)], roof = ['#8a3f30', '#5f6e78', '#9a6a3a', '#3f6a5a'][Math.floor(r() * 4)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) h.add(G.cyl, '#5a4030', [x + a * w * 0.4, y + 0.35, z + b * 0.6], [0.07, 0.9, 0.07]);
  h.add(G.box, '#7a5638', [x, y + 0.82, z], [w + 0.3, 0.1, 1.8]); h.add(G.box, wall, [x, y + 1.4, z - 0.1], [w, 1.1, 1.3]);
  for (let i = -1; i <= 1; i++) h.add(G.box, '#3a2a22', [x + i * w * 0.3, y + 1.35, z + 0.56], [0.34, i ? 0.42 : 0.8, 0.03]);
  for (const s of [-1, 1]) h.add(G.box, roof, [x, y + 2.25, z - 0.1 + s * 0.42], [w + 0.5, 0.08, 1.1], [s * 0.62, 0, 0]);
  h.add(G.box, '#e8d8b0', [x, y + 2.55, z - 0.1], [w + 0.56, 0.08, 0.1]);
}
function boatShape(h, x, y, z, len, wide, c, rot = 0) {
  const ax = Math.sin(rot), az = Math.cos(rot);
  h.add(G.box, c, [x, y, z], [wide, 0.22, len], [0, rot, 0]); h.add(G.box, '#5a3a26', [x, y + 0.13, z], [wide * 1.08, 0.06, len * 0.98], [0, rot, 0]);
  for (const s of [-1, 1]) h.add(G.cone, c, [x + ax * s * (len / 2 + 0.3), y + 0.03, z + az * s * (len / 2 + 0.3)], [wide / 2, 0.66, 0.13], [s * 1.5708, rot, 0]);
}

const awningGeo = () => {
  const g = new THREE.PlaneGeometry(1.46, 1, 6, 4), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) { const u = A.getX(i), v = 0.5 - A.getY(i); A.setXYZ(i, u, -Math.sin(Math.PI * v) * 0.09 + Math.abs(Math.sin(u * 8)) * 0.018, v); }
  // 軒の垂れ。半円を並べる
  const drop = new THREE.PlaneGeometry(1.46, 0.17, 18, 1), B = drop.attributes.position;
  for (let i = 0; i < B.count; i++) { const u = B.getX(i), low = B.getY(i) < 0; B.setXYZ(i, u, low ? -0.07 - Math.abs(Math.sin(u * 13)) * 0.11 : 0.004, 1); }
  g.computeVertexNormals(); drop.computeVertexNormals();
  return mergeGeometries([g, drop]);
};
const clothMat = (o) => {
  const m = new THREE.MeshStandardMaterial({ map: stripes(), side: THREE.DoubleSide, roughness: 0.85, ...o });
  // 布は光を透かす
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uGlow;').replace('void main() {', 'uniform float uGlow;\nvoid main() {'); s.uniforms.uGlow = glow; };
  return m;
};
const glow = { value: 0.26 };

// 日よけの並び。zh は軒の付け根、dir は伸びる向き
const RUNS = [
  { x0: -18, x1: 7.6, zh: 6.55, dir: 1, y: 5.05, len: 2.05, slope: 0.22 },
  { x0: 12.4, x1: 52, zh: 6.55, dir: 1, y: 5.05, len: 2.05, slope: 0.22 },
  { x0: -18, x1: 7.4, zh: 11.95, dir: -1, y: 4.3, len: 0.95, slope: 0.2 },
  { x0: 12.6, x1: 22.8, zh: 12.0, dir: -1, y: 4.2, len: 0.95, slope: 0.2 },
  { x0: 35.6, x1: 45.6, zh: 12.0, dir: -1, y: 4.0, len: 0.9, slope: 0.2 },
  { x0: 13, x1: 50, zh: 3.7, dir: 1, y: 5.35, len: 1.7, slope: 0.3 },
];
const stalls = () => RUNS.flatMap((q, k) => { const l = []; for (let x = q.x0 + 0.75, i = 0; x < q.x1 - 0.7; x += 1.55, i++) l.push({ ...q, x, run: k, c: CLOTH[(i * 2 + k * 3 + (i >> 2)) % CLOTH.length] }); return l; });

const api = {
  awnings: null, drops: null, train: null, floats: [], rain: null, wet: [], lamps: [], stage: 0, water: null,
};
const folded = (w, x) => {
  const s = w.ich; if (!s || !s.phase) return 0;
  const wave = Math.max(ease(0, 3, s.X + 9 - x), ease(0, 2.4, (w.t - s.tb - 4.6) * 16 - (x - 33)));
  return s.phase >= 3 ? wave * (1 - ease(0, 3.5, s.X - 13 - x)) : s.phase === 2 ? wave * (1 - ease(0, 3.5, s.X - 13 - x) * ease(0, 2, w.t - s.tb - 6)) : wave;
};

function market(kit) {
  const { group, anim } = kit, r = rng(77), wood = new Heap(), goods = new Heap(), far = new Heap(), matte = paint(), gloss = paint({ roughness: 0.38 }), soil = new THREE.MeshStandardMaterial({ map: gravel(), color: '#c2b4a2', roughness: 0.9 });
  // 線路の土手と、店の下の地面
  for (const [x0, x1, z0, z1] of [[-30, 7.9, 3, 8], [12.1, 56, 2.6, 8], [-30, 8, 8, 14.3], [12, 23, 11, 14.3], [26, 45.8, 7.95, 11], [35, 45.8, 11, 14.3], [50, 62, 8, 11], [-30, 8, 14.3, 17], [12, 45, 14.3, 17]]) {
    const top = new THREE.BoxGeometry(x1 - x0, 0.6, z1 - z0), uv = top.attributes.uv, pos = top.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 4 + pos.getY(i) / 4, pos.getZ(i) / 4 + pos.getY(i) / 4);
    const bank = new THREE.Mesh(top, soil); bank.position.set((x0 + x1) / 2, 2.62, (z0 + z1) / 2); bank.receiveShadow = true; group.add(bank);
    wood.add(G.box, '#6e5846', [(x0 + x1) / 2, 1.6, (z0 + z1) / 2], [x1 - x0 - 0.5, 1.5, z1 - z0 - 0.5]);
    for (let i = 0; i < (x1 - x0) * 1.6; i++) { const x = x0 + r() * (x1 - x0), z = r() < 0.5 ? z0 : z1; wood.add(G.gem, r() < 0.5 ? '#8b8478' : '#5f8a3e', [x, 1.5 + r() * 0.3, z], [0.3, 0.22, 0.3], [r(), r() * 3, 0]); }
  }
  // 線路。通りの床の上にも続く
  for (let x = -30; x < 62; x += 0.62) wood.add(G.box, '#5c3f2c', [x, x > 26 && x < 46 ? 2.96 : 2.985, TRACK], [0.24, 0.05, 1.75]);
  const iron = new Heap();
  for (const s of [-1, 1]) iron.add(G.box, '#c9d0d4', [16, 3.012, TRACK + s * 0.6], [92, 0.028, 0.075]);
  group.add(iron.mesh(paint({ metalness: 0.9, roughness: 0.28 }), 1e9));
  // 屋台。台、柱、品物、人
  const list = stalls();
  list.forEach((s, i) => {
    const back = s.run === 0 || s.run === 1, rear = s.run === 5, near = !back && !rear;
    const z = back ? 7.55 : rear ? 4.45 : 11.6, base = 2.92, top = near ? 3.14 : 3.34, h = rear ? far : goods;
    wood.add(G.box, ['#8a5a34', '#a06c3c', '#74492e'][i % 3], [s.x, (base + top) / 2, z], [1.3, top - base, near ? 0.7 : 0.95]);
    wood.add(G.box, s.c, [s.x, top - 0.1, z + (near ? -0.36 : 0.49)], [1.32, 0.16, 0.02]);
    const kind = KINDS[(i * 3 + s.run * 5 + (i >> 3)) % KINDS.length];
    if (near) { const t = new Heap(); fruit[kind](t, 0, 0, 0, r); for (const g of t.list) { g.scale(1.2, 0.62, 0.85); g.translate(s.x, top, z); goods.list.push(g); } }
    else fruit[kind](h, s.x, top, z, r);
    if (back) { // 後ろの棚と、吊り下げた籠と束
      wood.add(G.box, '#6a4a32', [s.x, 3.55, 6.45], [1.4, 1.2, 0.14]);
      for (let k = 0; k < 4; k++) goods.add(k % 2 ? G.drum : G.gem, CLOTH[(i + k * 2) % CLOTH.length], [s.x - 0.45 + k * 0.3, 3.95 - (k % 2) * 0.35, 6.58], [0.11, 0.14, 0.09]);
    }
    if (!near && r() < (rear ? 0.35 : 0.55)) person(h, s.x + (r() - 0.5) * 0.6, 2.92, z - 0.72, r);
    if (near && r() < 0.3) person(h, s.x + (r() - 0.5) * 0.5, 2.92, z + 0.65, r, Math.PI);
    if (i % 3 === 0) for (const [dx, c] of [[-0.62, '#b98a4a'], [0.66, '#8a5a34']]) if (!near) { wood.add(G.drum, c, [s.x + dx, 3.05, z + 0.62], [0.17, 0.26, 0.17]); goods.add(G.ball, CLOTH[(i + 3) % CLOTH.length], [s.x + dx, 3.2, z + 0.62], [0.14, 0.08, 0.14]); }
  });
  // 通りの手前側は、地べたにござを広げた店
  const floor = new Heap();
  for (let x = -16; x < 45; x += 1.5) for (const z of [12.9, 14.9]) {
    if ((x > 7.4 && x < 12.6) || (x > 23 && x < 36 && z < 14.5) || r() < 0.14) continue;
    const px = x + (r() - 0.5) * 0.4, pz = z + (r() - 0.5) * 0.5, c = CLOTH[Math.floor(r() * CLOTH.length)];
    floor.add(G.box, c, [px, 2.93, pz], [1.24, 0.02, 1.08], [0, (r() - 0.5) * 0.3, 0]); floor.add(G.box, '#f4e6c4', [px, 2.942, pz], [1.06, 0.01, 0.9]);
    const t = new Heap(), kind = KINDS[Math.floor(r() * KINDS.length)]; fruit[kind](t, 0, 0, 0, r); for (const g of t.list) { g.scale(0.9, 0.6, 0.9); g.translate(px, 2.95, pz); floor.list.push(g); }
    if (r() < 0.4) person(floor, px + 0.2, 2.92, pz - 0.72, r);
    if (r() < 0.22 && z > 14) { floor.add(G.cyl, '#c9a066', [px - 0.6, 3.4, pz], [0.025, 1, 0.025]); floor.add(G.cone, CLOTH[Math.floor(r() * CLOTH.length)], [px - 0.5, 3.94, pz], [0.66, 0.24, 0.66]); floor.add(G.ball, '#f6e8c0', [px - 0.5, 4.08, pz], 0.05); }
    if (r() < 0.3) for (let k = 0; k < 3; k++) floor.add(G.box, k % 2 ? '#b98a4a' : '#9a6c3a', [px + 0.72, 3.03 + k * 0.2, pz + 0.3], [0.36, 0.18, 0.36], [0, r(), 0]);
  }
  group.add(floor.mesh(gloss, 16, false));
  api.rear = far.mesh(gloss, 16, false); group.add(wood.mesh(matte), goods.mesh(gloss, 16, false), api.rear);

  // 日よけ
  const geo = awningGeo(), solid = list.filter((s) => s.dir > 0), thin = list.filter((s) => s.dir < 0);
  const cloth = [[solid, clothMat()], [thin, clothMat({ transparent: true, opacity: 0.82, depthWrite: false })]].map(([l, m]) => {
    const o = new THREE.InstancedMesh(geo, m, l.length); o.frustumCulled = false; l.forEach((s, i) => o.setColorAt(i, C.set(s.c))); o.castShadow = false; o.receiveShadow = false; if (l === thin) o.userData.fx = true; group.add(o); return o;
  });
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.028, 0.034, 1, 6), new THREE.MeshStandardMaterial({ color: '#e0c078', roughness: 0.5 }), list.length); poles.frustumCulled = false; group.add(poles);
  const tintGeo = new THREE.PlaneGeometry(1.45, 0.85); tintGeo.rotateX(-Math.PI / 2);
  const under = list.filter((s) => s.run === 1 || s.run === 3 || s.run === 4 || s.run === 0);
  const tint = new THREE.InstancedMesh(tintGeo, new THREE.MeshBasicMaterial({ map: soft(), transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), under.length);
  tint.frustumCulled = false; tint.userData.fx = true; under.forEach((s, i) => tint.setColorAt(i, C.set(s.c))); group.add(tint);
  const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  const lay = (w) => {
    let n = [0, 0];
    list.forEach((s, i) => {
      const f = folded(w, s.x), k = s.dir > 0 ? 0 : 1, len = s.len * (1 - (k ? 0.82 : 0.5) * f), ang = s.slope - f * 1.5, flutter = Math.sin(w.t * 2.2 + s.x * 1.7) * 0.018;
      O.position.set(s.x, s.y + flutter * (1 - f), s.zh); O.rotation.set(ang + flutter, s.dir > 0 ? 0 : Math.PI, 0, 'YXZ'); O.scale.set(1, 1 - 0, len); O.updateMatrix(); cloth[k].setMatrixAt(n[k]++, O.matrix);
      const ez = s.zh + s.dir * len * Math.cos(ang), ey = s.y - len * Math.sin(ang);
      a.set(s.x - 0.7, 2.92, s.zh + s.dir * s.len * (1 - 0.92 * f) * 0.96); b.set(s.x - 0.7, ey + (2.92 - ey) * 0.55 * f, ez); d.copy(b).sub(a);
      const L = d.length(); O.position.copy(a).addScaledVector(d, 0.5); O.quaternion.setFromUnitVectors(up, d.normalize()); O.scale.set(1, L, 1); O.updateMatrix(); poles.setMatrixAt(i, O.matrix);
    });
    under.forEach((s, i) => { const k = 1 - folded(w, s.x); O.position.set(s.x, 3.006, s.dir > 0 ? 8.95 : 10.6); O.rotation.set(0, 0, 0, 'XYZ'); O.scale.set(k || 1e-4, 1, k || 1e-4); O.updateMatrix(); tint.setMatrixAt(i, O.matrix); });
    cloth[0].instanceMatrix.needsUpdate = cloth[1].instanceMatrix.needsUpdate = poles.instanceMatrix.needsUpdate = tint.instanceMatrix.needsUpdate = true;
  };
  let live = null;
  anim.push((t, w) => { const s = w.ich, key = s && s.phase ? w.t : Math.floor(t * 12); if (key !== live) { live = key; lay(w); } });
}

// ───── 町の外側。運河、家、ヤシ、小舟
function outside(kit) {
  const { group, anim } = kit, r = rng(311), h = new Heap(), boats = new Heap();
  const tex = ripple(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(34, 34);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.12, metalness: 0.25 }));
  water.rotation.x = -Math.PI / 2; water.position.set(25, WATER, 12); water.receiveShadow = true; group.add(water); api.water = water.material;
  anim.push((t) => { tex.offset.set((t * 0.008) % 1, (Math.sin(t * 0.3) * 0.01)); });
  // 対岸(朝の村)
  for (let x = -26; x < 56; x += 3.4) {
    h.add(G.box, '#7c9a4e', [x + 1.7, 1.45, -8.4], [3.5, 0.5, 7]);
    if (r() < 0.8) house(h, x + r(), 1.5, -6.2 - r(), r, 1.9 + r() * 0.8);
    palm(h, x + 1.9 + r(), 1.6, -4.9 - r() * 1.4, r, 2.3 + r() * 1.8);
    if (r() < 0.6) palm(h, x + r() * 3, 1.6, -9.5 - r() * 2, r, 3 + r() * 2);
    for (let i = 0; i < 5; i++) h.add(G.gem, r() < 0.5 ? '#3f7f3a' : '#69a345', [x + r() * 3.4, 1.7, -5 + r() * 0.8], [0.5 + r() * 0.4, 0.35, 0.45]);
    h.add(G.box, '#8a6a48', [x + 1, 1.7, -4.4], [0.9, 0.1, 1.2]);
  }
  // 蓮の葉と花
  const lotus = (x, z) => { h.add(G.cyl, '#4f9a4a', [x, WATER + 0.02, z], [0.28 + r() * 0.16, 0.02, 0.28]); if (r() < 0.35) for (let i = 0; i < 6; i++) h.add(G.cone, '#ff8fc0', [x + Math.cos(i) * 0.07, WATER + 0.12, z + Math.sin(i) * 0.07], [0.05, 0.17, 0.05], [Math.sin(i) * 0.5, 0, -Math.cos(i) * 0.5]); };
  for (let i = 0; i < 90; i++) lotus(-8 + r() * 30, -3.4 + r() * 2.2);
  for (let i = 0; i < 110; i++) lotus(27 + r() * 26, 15.5 + r() * 20);
  // 船着き場の杭
  for (const [x, z] of [[8.1, -0.9], [10.9, -0.9], [8.1, 2.9], [10.9, 2.9], [8.1, 8.3], [11.9, 8.3], [54.1, 25.2], [57.9, 25.2], [54.1, 38.8], [58, 38.8], [70.8, 35.2], [70.8, 38.8], [54.1, 29.8], [57.9, 29.8]]) { h.add(G.cyl, '#6a4a30', [x, 2.2, z], [0.13, 2.4, 0.13]); h.add(G.cyl, '#f2e2b8', [x, 3.3, z], [0.145, 0.14, 0.145]); }
  // 荷を積んだ小舟がもやってある
  for (const [x, z, rot, kind] of [[6.9, 0.6, 0.12, 'melon'], [12.3, 1.2, -0.1, 'flowers'], [6.6, 5.4, -0.2, 'spice'], [5, -2.4, 1.4, 'banana'], [17, -2.2, 1.66, 'mango'], [31, 17.8, 1.3, 'flowers'], [42, 21.5, 1.8, 'lime'], [61, 20, 0.4, 'melon'], [50.8, 33, 0.2, 'flowers'], [63, 41.5, 1.5, 'mango']]) {
    boatShape(boats, x, WATER + 0.12, z, 2.2, 0.85, '#8a5530', rot);
    fruit[kind](boats, x, WATER + 0.28, z, r); person(boats, x + Math.sin(rot) * 0.85, WATER + 0.26, z + Math.cos(rot) * 0.85, r);
  }
  // 小さな橋
  for (let i = 0; i <= 12; i++) { const z = -4 + i * 0.6, y = 1.75 + Math.sin(i / 12 * Math.PI) * 1.1; h.add(G.box, i % 2 ? '#a5522e' : '#b86034', [21, y, z], [1.5, 0.12, 0.66]); if (i % 3 === 0) for (const s of [-1, 1]) h.add(G.cyl, '#5a3a26', [21 + s * 0.72, y + 0.3, z], [0.05, 0.6, 0.05]); }
  // 手前の岸と川辺の家
  for (let x = -20; x < 44; x += 4.2) { h.add(G.box, '#86a052', [x + 2, 1.45, 19.2], [4.3, 0.5, 4.6]); house(h, x + 1 + r(), 1.4, 19.4, r, 1.7); palm(h, x + 3.4, 1.55, 17.8 + r(), r, 1.6 + r()); }
  // 灯籠の川の両岸
  for (let x = 40; x < 92; x += 3.6) { if (x > 50) { h.add(G.box, '#5f7a46', [x, 1.45, 17], [3.7, 0.5, 6]); house(h, x, 1.5, 17.5 + r(), r, 2); palm(h, x + 1.6, 1.6, 20 + r(), r, 2.2 + r() * 1.4); } h.add(G.box, '#5f7a46', [x, 1.45, 47], [3.7, 0.5, 6]); house(h, x + 1, 1.5, 46.5, r, 1.8); palm(h, x, 1.6, 44.4, r, 1.4 + r()); }
  for (let z = 22; z < 46; z += 3.4) { h.add(G.box, '#5f7a46', [46.6, 1.45, z], [5, 0.5, 3.5]); if (r() < 0.8) palm(h, 47 + r(), 1.6, z, r, 1.8 + r() * 1.6); for (let i = 0; i < 5; i++) h.add(G.gem, '#4f8a40', [48.8 + r() * 0.5, 1.7, z + r() * 3], [0.45, 0.35, 0.45]); }
  group.add(h.mesh(paint(), 16, false), boats.mesh(paint({ roughness: 0.45 }), 16, false));
}

// ───── 列車。無地の車体で、屋根が玉の乗り場
function train(kit) {
  const { group, anim } = kit, h = new Heap(), o = new THREE.Group(), m = paint({ roughness: 0.34, metalness: 0.15 });
  const wheels = (x0, x1) => { for (const x of [x0 + 0.45, x0 + 1.05, x1 - 1.05, x1 - 0.45]) for (const s of [-1, 1]) { h.add(G.cyl, '#2a2a30', [x, 3.22, s * 0.62], [0.22, 0.14, 0.22], [1.5708, 0, 0]); h.add(G.cyl, '#d8dce0', [x, 3.22, s * 0.71], [0.08, 0.03, 0.08], [1.5708, 0, 0]); } };
  const car = (x0, x1, body, roof) => {
    const cx = (x0 + x1) / 2, L = x1 - x0;
    wheels(x0, x1); h.add(G.box, '#38343a', [cx, 3.36, 0], [L, 0.16, 1.7]);
    h.add(G.box, body, [cx, 3.72, 0], [L - 0.08, 0.6, 1.8]); h.add(G.box, '#f3e6c4', [cx, 3.5, 0], [L - 0.06, 0.09, 1.83]);
    for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.52) for (const s of [-1, 1]) h.add(G.box, '#25384a', [x, 3.8, s * 0.905], [0.34, 0.3, 0.02]);
    h.add(G.box, roof, [cx, 4.09, 0], [L, 0.14, 1.95]);
  };
  // 玉が乗る車: 平らな屋根は高さ 4.2
  car(-1.7, 1.7, '#e8a72c', '#b8c4c8');
  h.add(G.box, '#d6dee0', [0, 4.175, 0], [3.4, 0.045, 2.86]);
  for (let x = -1.55; x < 1.7; x += 0.31) h.add(G.box, '#aab6ba', [x, 4.2, 0], [0.07, 0.012, 2.8]);
  for (const s of [-1, 1]) { h.add(G.box, '#c0582c', [0, 4.44, s * 1.43], [3.4, 0.07, 0.07]); for (const x of [-1.66, -0.55, 0.55, 1.66]) h.add(G.cyl, '#c0582c', [x, 4.32, s * 1.43], [0.035, 0.26, 0.035]); }
  for (let k = 0; k < 3; k++) car(-1.7 - 3.5 * (k + 1), -1.8 - 3.5 * k, k === 2 ? '#2f8f8a' : '#e8a72c', '#8f9ca2');
  // 先頭の機関車
  car(1.8, 3.1, '#c8432a', '#7a2c20'); wheels(3.1, 5.2);
  h.add(G.box, '#38343a', [4.1, 3.38, 0], [2.1, 0.18, 1.7]); h.add(G.box, '#d24c2e', [4.05, 3.75, 0], [1.9, 0.56, 1.35]); h.add(G.box, '#f3e6c4', [4.05, 4.05, 0], [1.95, 0.07, 1.4]);
  h.add(G.box, '#38343a', [5.12, 3.3, 0], [0.16, 0.2, 1.75]);
  for (const s of [-1, 1]) { h.add(G.ball, '#fff2b0', [5.03, 3.85, s * 0.42], 0.11); h.add(G.cyl, '#d8dce0', [5.18, 3.3, s * 0.55], [0.09, 0.14, 0.09], [0, 0, 1.5708]); }
  h.add(G.cyl, '#38343a', [4.4, 4.24, 0], [0.16, 0.34, 0.16]); h.add(G.ball, '#d9a441', [3.6, 4.14, 0], [0.22, 0.16, 0.22]);
  o.add(h.mesh(m, 1e9));
  // 屋根の猫
  const rider = cat(m, '#f4f0e6', '#d8a24a'); rider.position.set(2.45, 4.16, -0.45); rider.scale.setScalar(1.15); rider.rotation.y = 0; o.add(rider);
  o.position.z = TRACK; group.add(o);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff4c0' })); lamp.position.set(5.08, 4.02, 0); o.add(lamp);
  anim.push((t, w) => { const s = w.ich; o.visible = !!(s && s.phase); if (!o.visible) return; o.position.set(s.X, s.phase === 1 || s.phase === 3 ? Math.abs(Math.sin(s.X * 4.6)) * 0.012 : 0, TRACK); rider.rotation.z = Math.sin(t * 1.3) * 0.04; });
}

// ───── 暮らし。猫、家鴨の子、跳ねる魚、鐘
function life(kit) {
  const { group, anim } = kit, m = paint({ roughness: 0.55 }), r = rng(91);
  // 通りの縁で寝ていて、玉が来ると顔を上げる猫
  const sleeper = cat(m, '#8a8f98', '#e8e4da'); sleeper.position.set(17.4, 3.34, 11.05); sleeper.rotation.y = -2.2; group.add(sleeper);
  let near = 0; anim.push((t, w) => { near += ((Math.abs(w.ball.x - 17.4) < 3 ? 1 : 0) - near) * 0.08; sleeper.scale.set(1.1, 0.72 + near * 0.45, 1.1); sleeper.rotation.z = near * 0.14; });
  // 日よけがたたまれると、猫は軒を渡って逃げる
  const jumper = cat(m, '#2c2a2e', '#f4f0e6'); group.add(jumper);
  anim.push((t, w) => {
    const s = w.ich, k = s && s.phase ? (w.t - s.tb - 1.2) : -1, hop = clamp(k, 0, 5), x = 21.5 + hop * 1.55;
    jumper.position.set(x, 5.1 + Math.abs(Math.sin(hop * Math.PI)) * 0.55, 6.6); jumper.rotation.z = k > 0 && k < 5 ? Math.cos(hop * Math.PI) * 0.4 : 0;
  });
  // ひとつだけ、たたまない日よけ。小さな猫の傘
  const par = new Heap(); par.add(G.cone, '#ff6fa8', [0, 0.82, 0], [0.56, 0.24, 0.56]); par.add(G.cyl, '#c9a066', [0, 0.45, 0], [0.025, 0.7, 0.025]); par.add(G.drum, '#8a5a34', [0, 0.06, 0], [0.34, 0.12, 0.34]);
  for (const g of catHeap('#f7c96a').list) { g.scale(0.7, 0.7, 0.7); g.translate(0, 0.12, 0); par.list.push(g); }
  const tiny = par.mesh(m, 1e9); tiny.position.set(24.7, 3.0, 7.75); tiny.scale.setScalar(1.15); group.add(tiny);
  // 鐘
  const bellPost = new Heap(); bellPost.add(G.cyl, '#6a4a30', [0, 0.9, 0], [0.09, 1.8, 0.09]); bellPost.add(G.box, '#6a4a30', [0.3, 1.75, 0], [0.7, 0.1, 0.1]);
  const post = bellPost.mesh(m, 1e9); post.position.set(30.7, 3.0, 14.05); group.add(post);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.36, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#f0bc40', metalness: 1, roughness: 0.25, side: THREE.DoubleSide })); bell.geometry.translate(0, -0.22, 0); bell.position.set(31.2, 4.72, 14.05); group.add(bell);
  anim.push((t, w) => { const s = w.ich, a = s && s.phase ? w.t - s.tb : 9; bell.rotation.z = a < 4 ? Math.sin(a * 14) * Math.exp(-a * 0.9) * 0.8 : 0; });
  // 運河の家鴨の子。小舟についていく
  const ducks = [0, 1, 2, 3].map((i) => {
    const h = new Heap(), s = i ? 0.62 : 1, c = i ? '#ffe14a' : '#f8f4ea';
    h.add(G.ball, c, [0, 0.12, 0], [0.24, 0.14, 0.15]); h.add(G.ball, c, [0.2, 0.3, 0], 0.11); h.add(G.cone, '#f4901e', [0.33, 0.28, 0], [0.045, 0.11, 0.045], [0, 0, -1.57]); h.add(G.cone, c, [-0.25, 0.18, 0], [0.07, 0.15, 0.07], [0, 0, 1.2]); for (const e of [-1, 1]) h.add(G.gem, '#201c14', [0.27, 0.34, e * 0.06], 0.02);
    const o = h.mesh(m, 1e9); o.scale.setScalar(s); group.add(o); return o;
  });
  const boat = kit.world.movers.find((q) => q.skin === 'boat');
  anim.push((t) => ducks.forEach((o, i) => { const z = clamp(boat.pz - 0.6 - i * 0.5, 2.6, 6.8); o.position.set(11.5 + Math.sin(t * 1.4 + i) * 0.16, WATER + Math.sin(t * 3 + i * 2) * 0.02, z); o.rotation.y = -1.57 + Math.sin(t * 1.1 + i) * 0.2; }));
  // 氷の坂の魚屋。ときどき跳ねる
  const fishStall = new Heap(); for (const x of [26.6, 28, 29.4]) { fishStall.add(G.box, '#74492e', [x, 3.2, 10.45], [1.2, 1.1, 0.7]); fruit.fish(fishStall, x, 3.76, 10.45, r); } person(fishStall, 27.4, 2.92, 14.6, r, Math.PI);
  for (const x of [26.8, 28.6, 30]) fruit.fish(fishStall, x, 2.92, 14.6, r);
  for (let i = 0; i < 26; i++) { const x = 26.2 + i * 0.2, y = 3.0 + clamp((x - 26) / 5, 0, 1) * 1.2; for (const z of [10.85, 14.15]) fishStall.add(G.box, '#e4f6ff', [x, y + 0.06, z + (r() - 0.5) * 0.12], 0.14 + r() * 0.1, [r(), r(), r()]); }
  group.add(fishStall.mesh(paint({ roughness: 0.25, metalness: 0.2 })));
  const leap = new Heap(); leap.add(G.gem, '#e8705a', [0, 0, 0], [0.2, 0.08, 0.05]); leap.add(G.cone, '#e8705a', [-0.23, 0, 0], [0.09, 0.13, 0.02], [0, 0, -1.57]); leap.add(G.gem, '#16232e', [0.11, 0.02, 0.05], 0.02);
  const jump = leap.mesh(m, 1e9); group.add(jump);
  anim.push((t) => { const k = (t % 3.2) / 0.9; jump.visible = k < 1; jump.position.set(27.5 + k * 1.2, 3.85 + Math.sin(k * Math.PI) * 0.9, 10.45); jump.rotation.z = (0.5 - k) * 2.2; });
  // 通りの外れの香辛料の台。到着の足場まわり
  const sp = new Heap();
  for (let i = 0; i < 5; i++) { const x = 46.6 + i * 0.95; sp.add(G.box, '#74492e', [x, 3.6, 10.55], [0.85, 1.2, 0.5]); const t = new Heap(); fruit.spice(t, 0, 0, 0, r); for (const g of t.list) { g.scale(0.85, 0.85, 0.75); g.translate(x, 4.2, 10.55); sp.list.push(g); } }
  for (let z = 14.6; z < 22; z += 1.5) { sp.add(G.box, '#8a5a34', [45.2, 3.1, z], [0.9, 0.5, 1.2]); fruit[z % 3 < 1.5 ? 'spice' : 'flowers'](sp, 45.2, 3.35, z, r); sp.add(G.box, '#6e5846', [45.6, 2.2, z], [1.8, 1.4, 1.45]); if (z > 16) person(sp, 44.5, 2.9, z, r); }
  for (const [x, z, y] of [[47.5, 16, 3.5], [47.5, 20.5, 2.6], [56, 27.5, 1.2], [56, 37, 1.2], [69, 37, 1.2], [48, 12.5, 3.5], [33, 12.5, 3.5], [24.5, 11, 2.2]]) for (const a of [-1, 1]) for (const b of [-1, 1]) sp.add(G.cyl, '#5a4030', [x + a * 1.2, (y + 1) / 2, z + b * 1.2], [0.11, y - 0.6, 0.11]);
  group.add(sp.mesh(paint()));
}

// ───── 灯籠と花
const lantern = (c) => once('lantern' + c, () => new THREE.MeshStandardMaterial({ color: c, emissive: lin(c), emissiveIntensity: 0.4, roughness: 0.6 }));
function lanterns(kit) {
  const { group, anim } = kit, r = rng(57);
  // 軒の提灯の綱。灯籠の川に渡す
  const strings = [[[54.1, 3.9, 25.2], [57.9, 3.9, 25.2]], [[54.1, 3.9, 38.8], [58, 3.9, 38.8]], [[70.8, 3.9, 35.2], [70.8, 3.9, 38.8]], [[8.1, 4.4, -0.9], [10.9, 4.4, -0.9]], [[12, 5.9, 4.2], [50, 5.9, 4.2]], [[49.3, 2.9, 17], [49.3, 2.9, 44]], [[50, 2.9, 44.2], [86, 2.9, 44.2]], [[52, 3.2, 20.2], [86, 3.2, 20.2]]];
  const at = [];
  for (const [a, b] of strings) { const n = Math.max(5, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.8)); for (let i = 0; i <= n; i++) at.push([a[0] + (b[0] - a[0]) * i / n, a[1] - Math.sin(i % 8 / 8 * Math.PI) * 0.3, a[2] + (b[2] - a[2]) * i / n]); }
  const colors = ['#ff5a2a', '#ffb31a', '#ff3f6a'];
  const meshes = colors.map((c, k) => { const l = at.filter((_, i) => i % 3 === k), o = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 6, 4), lantern(c), l.length); l.forEach((p, i) => { O.position.set(...p); O.rotation.set(0, 0, 0); O.scale.set(1, 1.25, 1); O.updateMatrix(); o.setMatrixAt(i, O.matrix); }); group.add(o); return o; });
  // 川に浮かぶ灯籠。花の台に小さな火
  const spots = [];
  for (let i = 0; i < 150; i++) { const x = 49.5 + r() * 36, z = 21.5 + r() * 22; if ((x > 53 && x < 58.6 && z > 24 && z < 40) || (x > 58 && x < 71.5 && z > 35 && z < 39.5)) continue; spots.push({ x, z, ph: r() * TAU, s: 0.8 + r() * 0.5 }); }
  const base = new Heap(); base.add(G.cyl, '#3f8a3a', [0, 0, 0], [0.2, 0.07, 0.2]); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; base.add(G.cone, i % 2 ? '#ff86b8' : '#ffc414', [Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14], [0.06, 0.16, 0.06], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]); }
  const petals = new THREE.InstancedMesh(mergeGeometries(base.list), paint(), spots.length);
  const flame = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.2, 4), new THREE.MeshBasicMaterial({ color: '#ffe08a' }), spots.length);
  petals.frustumCulled = flame.frustumCulled = false; group.add(petals, flame);
  // 窓あかり
  const panes = []; for (let x = 51; x < 86; x += 3.6) panes.push([x + 0.66, 2.9, 18.6], [x + 1.2, 2.9, 47.1], [x - 0.3, 2.9, 18.6]);
  const win = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.46, 0.04), lantern('#ffc060'), panes.length);
  panes.forEach((p, i) => { O.position.set(...p); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); win.setMatrixAt(i, O.matrix); }); group.add(win);
  // ゴールの空へのぼる紙の灯籠
  const rise = Array.from({ length: 46 }, () => [55 + r() * 24, r() * 9, 26 + r() * 17, r() * TAU]);
  const sky = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.14, 0.42, 8), lantern('#ff9a3a'), rise.length); sky.frustumCulled = false; group.add(sky);
  anim.push((t) => {
    sky.visible = api.stage > 3.4;
    rise.forEach(([x, h, z, ph], i) => { const y = (h + t * 0.35) % 9, q = Math.min(1, y / 1.2, (9 - y) / 1.5); O.position.set(x + Math.sin(t * 0.4 + ph) * 0.5 - y * 0.2, 2 + y, z - y * 0.2); O.rotation.set(0, ph, Math.sin(t + ph) * 0.08); O.scale.setScalar(Math.max(0.01, q)); O.updateMatrix(); sky.setMatrixAt(i, O.matrix); });
    sky.instanceMatrix.needsUpdate = true;
  });
  anim.push((t) => {
    spots.forEach((q, i) => {
      O.position.set(q.x + Math.sin(t * 0.2 + q.ph) * 0.4, WATER + 0.05 + Math.sin(t * 1.3 + q.ph) * 0.02, q.z + Math.cos(t * 0.17 + q.ph) * 0.4); O.rotation.set(0, q.ph, 0); O.scale.setScalar(q.s); O.updateMatrix(); petals.setMatrixAt(i, O.matrix);
      O.position.y += 0.2 * q.s; O.scale.set(q.s, q.s * (1 + Math.sin(t * 9 + q.ph) * 0.2), q.s); O.updateMatrix(); flame.setMatrixAt(i, O.matrix);
    });
    petals.instanceMatrix.needsUpdate = flame.instanceMatrix.needsUpdate = true;
  });
}

// 夕立。玉のまわりにだけ降らせる
function gate(kit) {
  const { group, anim } = kit, pivot = new THREE.Group(); pivot.position.set(54.15, 2.32, 29.95);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#8a6a30' })); post.position.set(54.15, 2.1, 29.95); group.add(post);
  for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.47, 6), new THREE.MeshStandardMaterial({ color: i % 2 ? '#fff0d0' : '#e8412c', roughness: 0.6 })); c.rotation.z = Math.PI / 2; c.position.x = 0.23 + i * 0.47; c.castShadow = true; pivot.add(c); }
  group.add(pivot);
  let up = 0; anim.push((t, w) => { const m = w.movers.find((q) => q.skin === 'raft'); up += ((m && m.s <= 0.02 ? 1 : 0) - up) * 0.12; pivot.rotation.z = up * 1.4; });
}
function mist(kit) {
  const { group, anim } = kit, r = rng(44), geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: soft(), color: '#eef6f2', transparent: true, depthWrite: false });
  const banks = Array.from({ length: 46 }, () => ({ x: -14 + r() * 38, z: r() < 0.7 ? -5 + r() * 8 : 3 + r() * 12, y: r(), s: 2.4 + r() * 3.4, ph: r() * TAU }));
  const o = new THREE.InstancedMesh(geo, mat, banks.length); o.frustumCulled = false; o.userData.fx = true; group.add(o);
  anim.push((t) => {
    mat.opacity = 0.23 * (1 - ease(0.1, 0.9, api.stage)); o.visible = mat.opacity > 0.01; if (!o.visible) return;
    banks.forEach((q, i) => { O.position.set(q.x + Math.sin(t * 0.13 + q.ph) * 1.4, WATER + 0.25 + q.y * (q.z < 3 ? 0.9 : 0.3) + (q.z < 3 ? 0 : 1.9), q.z); O.rotation.set(0, q.ph, 0); O.scale.set(q.s * 1.6, 1, q.s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); });
    o.instanceMatrix.needsUpdate = true;
  });
}
function rain(kit) {
  const { group, anim } = kit, r = rng(8), N = 700, drops = Array.from({ length: N }, () => [r() * 22 - 11, r() * 10, r() * 22 - 11]);
  const o = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.55, 0.014), new THREE.MeshBasicMaterial({ color: '#d8eefa', transparent: true, opacity: 0.55, depthWrite: false }), N);
  o.frustumCulled = false; o.userData.fx = true; o.visible = false; group.add(o);
  anim.push((t, w) => {
    o.visible = api.stage > 1.35 && api.stage < 2.9; if (!o.visible) return;
    const n = Math.floor(N * clamp(1 - Math.abs(api.stage - 2) * 1.2, 0.15, 1));
    o.count = n;
    for (let i = 0; i < n; i++) { const [x, y, z] = drops[i]; O.position.set(w.ball.x + x, w.ball.y - 2 + ((y - t * 13) % 10 + 10) % 10, w.ball.z + z); O.rotation.set(0.08, 0, 0.14); O.scale.set(1, 1, 1); O.updateMatrix(); o.setMatrixAt(i, O.matrix); }
    o.instanceMatrix.needsUpdate = true;
  });
}

// ───── 見せ場の絵。玉の場所と列車の動きに合わせて、そこだけ飾りとカメラを出す
const glowMat = (color, opacity, map = soft()) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
function spread(group, geo, mat, items) {
  const o = new THREE.InstancedMesh(geo, mat, items.length); o.frustumCulled = false; o.userData.fx = true;
  items.forEach((q, i) => {
    O.position.set(...q.p); O.rotation.set(...(q.r || [0, 0, 0]), 'YXZ'); Array.isArray(q.s) ? O.scale.set(...q.s) : O.scale.setScalar(q.s ?? 1); O.updateMatrix(); o.setMatrixAt(i, O.matrix);
    if (q.c) o.setColorAt(i, C.set(q.c));
  });
  group.add(o); return o;
}
const flat = () => once('flat', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
const upright = () => once('upright', () => new THREE.PlaneGeometry(1, 1));

const view = { canopy: 0, train: 0, rain: 0, finale: 0 };
const weigh = (w) => {
  const b = w.ball, s = w.ich || {}, tau = w.t - s.t0;
  view.canopy = !s.phase && b.z > 7.5 && b.z < 11.5 ? ease(12.6, 14.8, b.x) * (1 - ease(20.5, 23, b.x)) : 0;
  view.train = s.phase === 1 ? ease(0, 1.1, tau) * (1 - ease(3.8, 4.8, tau)) : 0;
  view.rain = b.z < 27 ? ease(43.5, 46, b.x) * ease(12.5, 15.5, b.z) * (1 - ease(22, 26.5, b.z)) : 0;
  view.finale = b.z > 33 ? ease(62.5, 68, b.x) : 0;
};

// 低い目線で見える空。上下 2 色の幕を奥に立てる
const backdrop = (group, stops, p, w, h) => {
  const map = canvasTex(256, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); stops.forEach(([at, c]) => q.addColorStop(at, c)); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const m = new THREE.Mesh(upright(), new THREE.MeshBasicMaterial({ map, fog: false, transparent: true, depthWrite: false })); m.position.set(...p); m.rotation.y = 0.785; m.scale.set(w, h, 1); m.userData.fx = true; m.renderOrder = -1; group.add(m); return m;
};

// 列車の到着だけ、線路の両側の布を頭上へ出す。列車に押されて引っこむ
function overhead(kit) {
  const { group, anim } = kit, cols = ['#e8281e', '#f7b500', '#1f6fd0', '#f4701f', '#149a8c', '#c8387e'], list = [];
  for (let i = 0, x = 26.5; x < 41; x += 1.5, i++) for (const [zh, dir, k] of [[8.05, 1, 0], [11.15, -1, 3]]) list.push({ x, zh, dir, c: cols[(i + k) % cols.length], y: 4.86 + (i % 2) * 0.12 });
  const o = new THREE.InstancedMesh(awningGeo(), clothMat(), list.length); o.frustumCulled = false; o.userData.fx = true; list.forEach((q, i) => o.setColorAt(i, C.set(q.c))); group.add(o);
  anim.push((t, w) => {
    o.visible = view.train > 0.3; if (!o.visible) return;
    list.forEach((q, i) => {
      const f = folded(w, q.x), ang = 0.3 - f * 0.7;
      O.position.set(q.x, q.y, q.zh); O.rotation.set(ang + Math.sin(t * 2.4 + q.x) * 0.03, q.dir > 0 ? 0 : Math.PI, 0, 'YXZ'); O.scale.set(1, 1, 1.6 * (1 - 0.5 * f)); O.updateMatrix(); o.setMatrixAt(i, O.matrix);
    });
    o.instanceMatrix.needsUpdate = true;
  });
}

// 日よけの中。布を渡して、透けた赤と青を野菜かごと玉に落とす
function canopy(kit) {
  const { group, anim } = kit, r = rng(91), o = new THREE.Group(), cols = ['#e8281e', '#1f5fe0', '#f7a800', '#e8281e', '#1f5fe0', '#149a8c'];
  const cloth = clothMat({ transparent: true, opacity: 0, depthWrite: false, emissiveIntensity: 1 }), geo = awningGeo(), panels = [];
  for (let i = 0, x = 11.6; x < 25; x += 1.46, i++) for (const [z, rot, k] of [[7.9, 0, 0], [12.1, Math.PI, 2]]) panels.push({ p: [x, 5.55, z], r: [0.16, rot, 0], s: [1, 1, 2.1], c: cols[(i + k) % cols.length] });
  spread(o, geo, cloth, panels);
  const pool = [], baskets = new Heap(), ribs = new Heap(), veg = ['#3fa62c', '#e8301c', '#ff8c0a', '#7a2a8a', '#b8d436', '#f4f0d8'];
  for (let x = 11.6; x < 25; x += 1.46) ribs.add(G.cyl, '#d8b868', [x + 0.73, 5.5, 10], [0.035, 4.4, 0.035], [1.5708, 0, 0]);
  for (let i = 0, x = 13; x < 23.5; x += 0.95, i++) {
    pool.push({ p: [x, 3.012 + (i % 3) * 0.001, 8.6 + r() * 1.9], s: [1.5 + r(), 1, 1.1 + r() * 0.8], c: cols[i % 3 === 2 ? 2 : i % 2] });
    for (const z of [7.95, 11.35]) {
      const bx = x + r() * 0.2, c = veg[(i + (z > 9 ? 3 : 0)) % veg.length];
      baskets.add(G.drum, '#c4924e', [bx, 3.22, z], [0.36, 0.3, 0.36]); baskets.add(G.ring, '#8a5a2a', [bx, 3.38, z], [0.36, 0.36, 0.14], [1.5708, 0, 0]);
      for (let k = 0; k < 11; k++) { const a = k * 2.4, d = Math.sqrt(k / 11) * 0.28; baskets.add(G.gem, c, [bx + Math.cos(a) * d, 3.43 + (0.3 - d) * 0.5, z + Math.sin(a) * d], [0.11, 0.09, 0.11], [r(), a, 0]); }
    }
  }
  const pm = glowMat('#ffffff', 0); spread(o, flat(), pm, pool); o.add(baskets.mesh(paint({ roughness: 0.45 }), 1e9), ribs.mesh(paint(), 1e9));
  group.add(o);
  const red = new THREE.PointLight('#ff3a20', 0, 7, 1.4), blue = new THREE.PointLight('#2a6cff', 0, 7, 1.4); group.add(red, blue);
  anim.push((t, w) => {
    const k = view.canopy; o.visible = k > 0.01; cloth.opacity = 0.9 * k; pm.opacity = 0.6 * k;
    red.intensity = blue.intensity = 14 * k; red.position.set(w.ball.x - 1.6, 4.3, 8.6); blue.position.set(w.ball.x + 1.4, 4.3, 10.6);
  });
}

// 夕立。黒い雲の切れ間の金の光、水たまりの傘の色、軒の水の幕
function squall(kit) {
  const { group, anim } = kit, r = rng(17), o = new THREE.Group();
  // 雲と光は、夕立のカメラから見て奥に置く
  const at = (far, side, y) => [43.5 - far * 0.707 + side * 0.707, y, 14.5 - far * 0.707 - side * 0.707];
  const cloudMat = new THREE.MeshBasicMaterial({ map: soft(), color: '#0b0e18', transparent: true, depthWrite: false, fog: false });
  const clouds = Array.from({ length: 70 }, () => { const side = r() * 66 - 33, gap = Math.abs(side - 2) < 9; return { p: at(23 + r() * 6, side, gap ? (r() < 0.5 ? 16 + r() * 4 : 8 + r()) : 8.5 + r() * 11), r: [0, 0.785, 0], s: [8 + r() * 9, 2.4 + r() * 3, 1] }; });
  spread(o, upright(), cloudMat, clouds);
  const gold = glowMat('#ffc23a', 0.9); gold.fog = false;
  spread(o, upright(), gold, [{ p: at(29.5, 2, 12.5), r: [0, 0.785, 0], s: [22, 4.6, 1] }, { p: at(29, 1, 12.8), r: [0, 0.785, 0], s: [9, 2.4, 1] }]);
  const beam = canvasTex(128, (g, s) => { const q = g.createLinearGradient(0, 0, s, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.75)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, s, s); });
  const shaft = glowMat('#ffb31a', 0.34, beam); shaft.fog = false;
  spread(o, upright(), shaft, [[-3, 1.6, 0.5], [2, 2.6, 0.36], [6, 1.2, 0.3], [10, 2.2, 0.42], [14, 1, 0.28]].map(([side, wide, tilt]) => ({ p: at(22, side - 5, 7), r: [0, 0.785, tilt + 0.22], s: [wide * 1.5, 13, 1] })));
  const storm = backdrop(o, [[0, '#0a0d18'], [0.45, '#1c2438'], [0.62, '#c89030'], [0.72, '#ffd870'], [0.84, '#4a4858'], [1, '#2c3446']], at(30, 0, 15), 130, 21);
  // 軒。傘を並べた小さな屋根から、水の幕が落ちる
  const h = new Heap(), eaves = [[42.6, 16.2, 3.2, 3.4], [42.4, 21.4, 3.4, 3.2], [51.6, 13.4, 3.2, 3], [52.4, 19.4, 3, 2.8]], falls = [], puddles = [], shine = [];
  const cols = ['#e23a2e', '#f7b500', '#1f6fd0', '#c8387e', '#149a8c', '#f4701f'];
  eaves.forEach(([x, z, wx, wz], i) => {
    h.add(G.box, '#8a5a34', [x, 2.3, z], [wx, 0.14, wz]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) h.add(G.cyl, '#b89050', [x + sx * wx * 0.44, 2.8, z + sz * wz * 0.44], [0.06, 3, 0.06]);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const ux = x + (a - 0.5) * wx * 0.5, uz = z + (b - 0.5) * wz * 0.5, c = cols[(i * 2 + a * 3 + b) % cols.length]; h.add(G.cone, c, [ux, 4.42 + (a + b) * 0.08, uz], [wx * 0.36, 0.56, wz * 0.36]); h.add(G.ball, '#fff0c0', [ux, 4.76 + (a + b) * 0.08, uz], 0.07); }
    for (let k = 0; k < 9; k++) h.add(G.gem, cols[(k + i) % cols.length], [x - wx * 0.35 + (k % 3) * wx * 0.35, 2.55, z - wz * 0.3 + Math.floor(k / 3) * wz * 0.3], [0.3, 0.2, 0.3]);
    falls.push({ p: [x, 2.75, z + wz * 0.54], s: [wx * 1.1, 2.8, 1] }, { p: [x + wx * 0.54, 2.75, z], r: [0, 1.5708, 0], s: [wz * 1.1, 2.8, 1] });
    // 水に映る傘の色。手前へ長く伸びる
    for (let k = 0; k < 4; k++) shine.push({ p: [x + 1.2 + (k % 2) * 1.1 + k * 0.2, WATER + 0.03 + k * 0.002, z + 2.4 - (k % 2) * 1.1 + k * 0.2], r: [0, 0.785, 0], s: [1.3, 1, 5.2], c: cols[(i * 2 + (k % 2) * 3 + (k >> 1)) % cols.length] });
  });
  // 列車の屋根から落ちる水
  falls.push({ p: [48, 3.6, 10.98], s: [3.4, 1.4, 1] });
  // 市の地面の水たまり
  for (let i = 0; i < 30; i++) {
    const x = 34 + r() * 11.5, z = r() < 0.6 ? 11.8 + r() * 4.8 : 8.4 + r() * 2.2, c = cols[i % cols.length], wide = 0.9 + r() * 1.4;
    puddles.push({ p: [x, 2.945 + i * 0.0002, z], r: [0, 0.785, 0], s: [wide, 1, wide * 1.7] });
    shine.push({ p: [x, 2.956 + i * 0.0002, z], r: [0, 0.785, 0], s: [wide * 0.45, 1, wide * 1.5], c });
  }
  // 坂と踊り場の濡れた照り
  for (let i = 0; i < 9; i++) { const z = 14.6 + i * 0.85, y = z < 19 ? 4.2 - (z - 14) / 5 : 3.2; shine.push({ p: [46.5 + (i % 3) * 0.9, y + 0.02, z], r: [z < 19 ? 0.19 : 0, 0.785, 0], s: [0.45, 1, 1.5], c: cols[i % cols.length] }); }
  o.add(h.mesh(paint({ roughness: 0.3 }), 1e9));
  const mirror = new THREE.MeshBasicMaterial({ map: soft(), color: '#8ba4c4', transparent: true, opacity: 0.7, depthWrite: false });
  spread(o, flat(), mirror, puddles); spread(o, flat(), glowMat('#ffffff', 0.9), shine);
  const sheet = canvasTex(256, (g, s) => { const q = rng(6); g.clearRect(0, 0, s, s); g.fillStyle = 'rgba(190,225,250,.3)'; g.fillRect(0, 0, s, s); for (let i = 0; i < 150; i++) { const x = q() * s, y = q() * s, l = 26 + q() * 90; g.fillStyle = `rgba(235,250,255,${0.45 + q() * 0.55})`; g.fillRect(x, y, 1 + q() * 2.4, l); g.fillRect(x, y - s, 1 + q() * 2.4, l); } });
  sheet.wrapS = sheet.wrapT = THREE.RepeatWrapping;
  spread(o, upright(), new THREE.MeshBasicMaterial({ map: sheet, color: '#fff4d8', transparent: true, depthWrite: false, side: THREE.DoubleSide }), falls);
  const rings = Array.from({ length: 70 }, (_, i) => (i < 46 ? [34 + r() * 11.5, 2.97, 8.3 + r() * 8.4, r()] : [38 + r() * 17, WATER + 0.04, 13 + r() * 12, r()]));
  const ringGeo = new THREE.RingGeometry(0.8, 1, 12).rotateX(-Math.PI / 2);
  const splash = spread(o, ringGeo, glowMat('#cfe8ff', 0.45, null), rings.map((q) => ({ p: [q[0], q[1], q[2]] })));
  group.add(o);
  anim.push((t) => {
    const k = ease(1.45, 1.95, api.stage) * (1 - ease(2.45, 2.9, api.stage)); o.visible = k > 0.01; if (!o.visible) return;
    sheet.offset.y = (t * 1.7) % 1; cloudMat.opacity = 0.92 * k; storm.material.opacity = k; gold.opacity = 0.95 * k; shaft.opacity = 0.34 * k;
    rings.forEach(([x, y, z, ph], i) => { const a = (t * 1.6 + ph) % 1; O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.setScalar(0.06 + a * 0.34 * (1 - a * 0.3)); O.updateMatrix(); splash.setMatrixAt(i, O.matrix); });
    splash.instanceMatrix.needsUpdate = true;
  });
}

// 締めの夜。手前に大きな灯りの花、奥に舟の列と岸の屋台、空の灯り、それを水に映す
const EYE = [74.6, 4.5, 43.1], LOOK = [63.5, 3, 32];
function finale(kit) {
  const { group, anim } = kit, r = rng(63), o = new THREE.Group(), h = new Heap(), lit = new Heap(), mirrors = [], halos = [];
  const hot = ['#ff5a2a', '#ffb31a', '#ff4f8a', '#ffd86a'];
  // 明かりの映り。目の位置から水面で折り返した所へ、手前向きに細長く置く
  const reflect = (x, y, z, c, wide = 0.4, long = 2.2) => {
    const up = y - WATER, down = EYE[1] - WATER, k = down / (down + Math.max(0.05, up));
    mirrors.push({ p: [EYE[0] + (x - EYE[0]) * k, WATER + 0.02 + r() * 0.012, EYE[2] + (z - EYE[2]) * k], c, wide, long, ph: r() * TAU });
  };
  // 手前の灯りの花
  const bloomAt = (x, z, s, c) => {
    for (const [ring, n, rad, tall, lift] of [[0, 10, 0.78, 0.34, 0.1], [1, 8, 0.55, 0.52, 0.26], [2, 6, 0.32, 0.6, 0.4]]) for (let i = 0; i < n; i++) {
      const a = (i + ring * 0.5) * TAU / n, tone = ring === 0 ? c : ring === 1 ? '#ff9ac0' : '#ffe2a8';
      (ring === 2 ? lit : h).add(G.cone, tone, [x + Math.cos(a) * rad * s * 0.8, WATER + lift * s, z + Math.sin(a) * rad * s * 0.8], [0.2 * s, tall * s, 0.09 * s], [Math.sin(a) * (0.95 - ring * 0.3), 0, -Math.cos(a) * (0.95 - ring * 0.3)]);
    }
    for (let i = 0; i < 4; i++) h.add(G.cyl, i % 2 ? '#2f7a34' : '#43934a', [x + Math.cos(i * 1.7) * s * 0.9, WATER + 0.03 + i * 0.004, z + Math.sin(i * 1.7) * s * 0.9], [0.5 * s, 0.02, 0.5 * s]);
    lit.add(G.ball, '#fff2b0', [x, WATER + 0.5 * s, z], [0.2 * s, 0.26 * s, 0.2 * s]);
    reflect(x, WATER + 0.3 * s, z, c, 1.5 * s, 3 * s); halos.push({ p: [x, WATER + 0.55 * s, z], r: [0, 0.785, 0], s: [2.3 * s, 1.5 * s, 1], c });
  };
  backdrop(o, [[0, '#05081c'], [0.55, '#111a44'], [0.86, '#3a3470'], [0.93, '#8a5470'], [1, '#1c2450']], [43.5, 18.5, 12], 120, 36);
  bloomAt(72.6, 39.3, 1.55, '#ff4f8a'); bloomAt(69.5, 41.4, 1.4, '#ff7a2a'); bloomAt(74, 36, 1.15, '#ff4f8a'); bloomAt(67.2, 41.2, 0.62, '#ffb31a'); bloomAt(72.8, 33, 0.7, '#ff7a2a'); bloomAt(65, 40.4, 0.55, '#ff4f8a');
  spread(o, upright(), glowMat('#ffffff', 0.34), halos);
  // 奥の舟の列
  for (let i = 0; i < 8; i++) {
    const side = -9 + i * 2.9, x = 59 + side * 0.707, z = 29 - side * 0.707; if (x < 59 && z > 33) continue;
    boatShape(h, x, WATER + 0.2, z, 2.4, 0.8, ['#8a4a2a', '#a03a2a', '#2a5a7a'][i % 3], 2.356);
    h.add(G.cyl, '#c9a066', [x, WATER + 0.9, z], [0.04, 1.3, 0.04]); lit.add(G.drum, hot[i % 4], [x, WATER + 1.66, z], [0.26, 0.34, 0.26]);
    for (let k = -2; k <= 2; k++) if (k) { const bx = x + k * 0.3, bz = z - k * 0.3; lit.add(G.gem, hot[(i + k + 4) % 4], [bx, WATER + 0.52, bz], 0.11); }
    reflect(x, WATER + 1.6, z, hot[i % 4], 0.6, 3.4); reflect(x, WATER + 0.5, z, '#ffb45a', 2, 1);
  }
  // 岸の屋台
  for (let i = 0; i < 12; i++) {
    const side = -15 + i * 2.75, x = 52.6 + side * 0.707, z = 22.4 - side * 0.707, c = CLOTH[(i * 2) % CLOTH.length];
    const turn = [0, 0.785, 0];
    h.add(G.box, '#5a3c28', [x, WATER + 0.22, z], [2.8, 0.44, 2], turn);
    h.add(G.box, '#8a5a34', [x + 0.35, WATER + 0.8, z + 0.35], [2, 0.6, 0.5], turn);
    lit.add(G.box, '#ffca70', [x - 0.3, WATER + 1.4, z - 0.3], [2.1, 1.3, 0.08], turn);
    h.add(G.cone, c, [x, WATER + 2.5, z], [1.55, 0.7, 1.55], [0, i, 0]);
    for (let k = -1; k <= 1; k++) { lit.add(G.ball, hot[(i + k + 1) % 4], [x + 0.6 + k * 0.6, WATER + 2.02, z + 0.6 - k * 0.6], [0.14, 0.18, 0.14]); h.add(G.gem, CLOTH[(i + k + 3) % CLOTH.length], [x + 0.35 + k * 0.5, WATER + 1.22, z + 0.35 - k * 0.5], [0.24, 0.18, 0.24]); }
    h.add(G.cyl, '#7a2a20', [x + 0.2, WATER + 1.35, z + 0.2], [0.2, 0.55, 0.2]); h.add(G.ball, '#c89a6a', [x + 0.2, WATER + 1.8, z + 0.2], 0.17); h.add(G.hat, '#e8cc88', [x + 0.2, WATER + 1.98, z + 0.2], [0.3, 0.3, 0.3]);
    reflect(x, WATER + 1.5, z, '#ffc060', 1.8, 2.4); reflect(x, WATER + 2.5, z, c, 0.7, 3);
  }
  // 空へのぼる灯り
  const sky = Array.from({ length: 44 }, (_, i) => { const far = 8 + r() * 20, side = r() * 30 - 15; return { x: 68 - far * 0.707 + side * 0.707, z: 36 - far * 0.707 - side * 0.707, y: 4.2 + r() * 5.6 + (i % 3), ph: r() * TAU }; });
  const lamps = spread(o, new THREE.CylinderGeometry(0.26, 0.18, 0.52, 8), lantern('#ff9a3a'), sky.map((q) => ({ p: [q.x, q.y, q.z] })));
  for (const q of sky) reflect(q.x, q.y, q.z, '#ff9a3a', 0.42, 1.5);
  // 甲板の縁。布を垂らし、花を巻き、まわりの水に葉を浮かべる
  const drape = new Heap();
  for (const [x0, z0, x1, z1] of [[67, 35, 71, 35], [71, 35, 71, 39], [67, 39, 71, 39], [54, 39, 58, 39], [58, 35, 58, 36], [54, 35, 54, 39], [54, 25, 54, 30], [58, 25, 58, 29]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.5), rot = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i + 0.5) / n, z = z0 + (z1 - z0) * (i + 0.5) / n, c = ['#c8287a', '#e8a020'][(i >> 1) % 2];
      drape.add(G.box, c, [x, 1.66, z], [0.1, 0.44, len / n * 0.98], [0, rot, 0]); drape.add(G.ball, c, [x, 1.45, z], [0.09, 0.12, len / n * 0.48], [0, rot, 0]);
      drape.add(G.gem, i % 2 ? '#3f8a3a' : ['#ff8c0a', '#fdfaf0', '#f04a92'][i % 3], [x, 1.9, z], [0.15, 0.11, 0.15], [i, i, 0]);
      if (i % 2) drape.add(G.cyl, '#2f7a34', [x + Math.cos(rot) * 0.32 * (i % 4 - 2), WATER + 0.03, z - Math.sin(rot) * 0.32 * (i % 4 - 2)], [0.3, 0.02, 0.3]);
    }
  }
  const soften = lantern('#ffffff'); soften.emissive.set('#ffffff');
  const shine = new THREE.MeshBasicMaterial({ vertexColors: true });
  o.add(h.mesh(paint({ emissive: lin('#3a2418'), emissiveIntensity: 0.6 }), 1e9), lit.mesh(shine, 1e9, false), drape.mesh(paint({ roughness: 0.5 }), 1e9));
  const streak = canvasTex(128, (g, s) => { for (let y = 0; y < s; y += 7) { const a = Math.sin(Math.PI * (y + 3) / s), w = s * (0.5 + 0.45 * Math.sin(y * 2.3) ** 2), q = g.createLinearGradient((s - w) / 2, 0, (s + w) / 2, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect((s - w) / 2, y, w, 4); } });
  const water = spread(o, flat(), glowMat('#ffffff', 0.85, streak), mirrors.map((q) => ({ p: q.p, c: q.c })));
  group.add(o);
  anim.push((t, w) => {
    o.visible = api.stage > 3.3 && w.ball.x > 59; if (!o.visible) return;
    mirrors.forEach((q, i) => { O.position.set(...q.p); O.rotation.set(0, 0.785, 0, 'YXZ'); O.scale.set(q.wide * (1 + Math.sin(t * 2.1 + q.ph) * 0.16), 1, q.long * (1 + Math.sin(t * 1.4 + q.ph) * 0.12)); O.updateMatrix(); water.setMatrixAt(i, O.matrix); });
    water.instanceMatrix.needsUpdate = true;
    sky.forEach((q, i) => { O.position.set(q.x + Math.sin(t * 0.3 + q.ph) * 0.3, q.y + Math.sin(t * 0.5 + q.ph) * 0.35, q.z); O.rotation.set(0, q.ph, 0, 'XYZ'); O.scale.setScalar(1); O.updateMatrix(); lamps.setMatrixAt(i, O.matrix); });
    lamps.instanceMatrix.needsUpdate = true;
  });
}

// カメラ。見せ場だけ寄せて下げる。向きを変えるのは、玉を待たせている列車の到着だけ
const eyeAt = new THREE.Vector3(), lookAt = new THREE.Vector3(), eyeBase = new THREE.Vector3(), lookBase = new THREE.Vector3();
function direct(w, cam) {
  weigh(w);
  // 低い目線では後ろの列の品物が布に隠れるので、描かない
  api.rear.visible = view.rain < 0.6;
  if (!api.eye || !cam.position.equals(api.eye)) api.dist = cam.position.length();
  api.fov ??= cam.fov;
  eyeBase.set(1, 0.98, 1).setLength(api.dist); lookBase.set(0, 0, 0);
  const b = w.ball, root = api.root; let fov = api.fov;
  // 低い目線は遠くまで見えるので、奥行きを切って描く量を抑える
  let far = api.dist + 110;
  const k = Math.max(view.canopy, view.train, view.rain, view.finale);
  if (k > 0.001) {
    let eye, look, f;
    if (k === view.canopy) { look = [b.x - 0.6, 4, b.z - 0.3]; eye = [b.x + 5.6, 4.75, b.z + 5.2]; f = 40; }
    else if (k === view.train) { look = [w.ich.X + 1.5, 4.25, 9.6]; eye = [37.8, 3.55, 9.55]; f = 34; }
    else if (k === view.rain) { look = [b.x - 4, b.y + 2, b.z - 4]; eye = [b.x + 7, b.y + 3.9, b.z + 7]; f = 46; far += (50 - far) * k; }
    else { look = LOOK; eye = EYE; f = 40; far += (48 - far) * k; }
    root.updateWorldMatrix(true, false);
    eyeAt.set(...eye); root.localToWorld(eyeAt); lookAt.set(...look); root.localToWorld(lookAt);
    eyeBase.lerp(eyeAt, k); lookBase.lerp(lookAt, k); fov += (f - fov) * k;
  }
  cam.position.copy(eyeBase); cam.lookAt(lookBase); (api.eye ||= new THREE.Vector3()).copy(eyeBase);
  const near = Math.max(1, api.dist - 45);
  if (cam.fov !== fov || cam.far !== far || cam.near !== near) { cam.fov = fov; cam.far = far; cam.near = near; cam.updateProjectionMatrix(); }
}

// 時刻の表。0 朝もや、1 昼、2 夕立、3 夕暮れ、4 灯籠の夜
const HOURS = {
  sun: ['#ffe4c4', '#fff3d6', '#ffd07a', '#ff9a5a', '#93a8e8'], power: [2.3, 3.3, 2.5, 2.1, 1.35], env: [0.68, 0.62, 0.52, 0.45, 0.38],
  haze: ['#d4e4e0', '#f4e4c4', '#8c93a4', '#d98a6a', '#2a3468'], rim: [0.7, 0.45, 1.1, 1, 0.9], bloom: [0.22, 0.22, 0.34, 0.5, 0.75], cloth: [0.22, 0.28, 0.24, 0.2, 0.16],
  water: ['#bfe0d8', '#ffffff', '#8aa0ac', '#e08a78', '#5a6cc0'],
};
const A = new THREE.Color(), B = new THREE.Color();
const mixC = (list, p, out) => { const i = Math.min(3, Math.floor(p)); return out.copy(A.set(list[i])).lerp(B.set(list[i + 1]), p - i); };
const mixN = (list, p) => { const i = Math.min(3, Math.floor(p)); return list[i] + (list[i + 1] - list[i]) * (p - i); };
const hourAt = (b) => (b.z > 33 ? 4 : b.z > 24 ? 3 + ease(25, 33, b.z) : b.z > 19 ? 2 + ease(19, 24, b.z) : b.x > 43 && b.z > 8 ? 1 + ease(43, 48, b.x) : b.z < 4 ? 0 : ease(4, 9, b.z));

const WOOD = { main: ['#c79a68', '#bd8f5f'], pier: ['#a9754a', '#9d6c44'], alley: ['#e2c49a', '#d8ba90'], ice: ['#dff4ff', '#cdeafc'], chute: ['#d8c46a', '#ccb862'] };
export default {
  ground: -3, dust: [0.3, 0.5, '#fff0c8'], skirt: 0.5, thick: 0.22, floor: WOOD,
  rail: { color: '#d9a83e', roughness: 0.42, metalness: 0.2 },
  trim: { color: '#f0d08a', roughness: 0.4 },
  mat(name) {
    const m = name === 'ice' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, clearcoat: 1, emissive: lin('#3a8ab0'), emissiveIntensity: 0.1, map: ice() })
      : name === 'alley' ? new THREE.MeshPhysicalMaterial({ map: gravel(), bumpMap: gravel(), bumpScale: 2, vertexColors: true, roughness: 0.8 })
        : new THREE.MeshPhysicalMaterial({ map: name === 'chute' ? bamboo() : planks('#dcae78', 'rgba(60,34,16,.7)'), vertexColors: true, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.3, side: name === 'chute' ? THREE.DoubleSide : THREE.FrontSide });
    api.wet.push([m, m.roughness]); return m;
  },
  side() { return new THREE.MeshStandardMaterial({ map: planks('#8a5e3c', 'rgba(40,22,10,.8)'), roughness: 0.75, side: THREE.DoubleSide }); },
  mover(m, kit) {
    const { anim } = kit, o = new THREE.Group(), h = new Heap(), r = rng(m.skin.length * 41), mat = paint({ roughness: 0.45 });
    if (m.skin === 'train') return o;
    if (m.type === 'bump') { // 通りに転がり出た椰子の実
      h.add(G.ball, '#4f9a34', [0, 0.26, 0], [m.r, 0.3, m.r]); h.add(G.cone, '#c9d67a', [0, 0.58, 0], [0.18, 0.12, 0.18]); h.add(G.ring, '#8a6a3a', [0, 0.08, 0], [m.r, m.r, 0.1], [1.5708, 0, 0]);
      o.add(h.mesh(mat, 1e9)); o.position.set(m.x, m.y, m.z); return o;
    }
    if (m.skin === 'raft') {
      for (let x = -1.25; x <= 1.3; x += 0.42) h.add(G.cyl, '#d8b45c', [x, -0.2, 0], [0.2, m.hd * 2, 0.2], [1.5708, 0, 0]);
      h.add(G.box, '#a9754a', [0, -0.035, 0], [m.hw * 2, 0.07, m.hd * 2]);
      for (let z = -0.9; z <= 0.9; z += 0.36) h.add(G.box, '#c08a56', [0, 0.002, z], [m.hw * 2 - 0.1, 0.012, 0.3]);
      for (const x of [-1.33, 1.33]) for (let z = -0.95; z <= 1; z += 0.24) h.add(G.gem, z % 0.48 > 0.2 ? '#ff8c0a' : '#ffc414', [x, 0.03, z], 0.09);
    } else {
      const flower = m.skin === 'hana', hd = m.hd ?? 0.95;
      h.add(G.box, flower ? '#c85a38' : '#8a5530', [0, -0.22, 0], [m.hw * 2 + 0.18, 0.3, hd * 2]);
      h.add(G.box, '#d9a86a', [0, -0.04, 0], [m.hw * 2, 0.08, hd * 2 - 0.04]);
      // 舳先は進む向きの前後へ、甲板より低く伸ばす
      for (const s of [-1, 1]) if (flower) { h.add(G.cone, '#c85a38', [s * (m.hw + 0.45), -0.2, 0], [0.16, 0.8, hd * 0.8], [0, 0, -s * 1.5708]); h.add(G.cone, '#f0c24a', [s * (m.hw + 0.8), -0.02, 0], [0.07, 0.34, 0.07], [0, 0, -s * 0.9]); }
      else { h.add(G.cone, '#8a5530', [0, -0.22, s * (hd + 0.4)], [m.hw * 0.8, 0.8, 0.16], [s * 1.5708, 0, 0]); }
      // 進む向きの脇は船べり
      for (const s of [-1, 1]) {
        const along = flower ? [0, 0.17, s * (hd + 0.06)] : [s * (m.hw + 0.07), 0.17, 0], size = flower ? [m.hw * 2, 0.34, 0.1] : [0.1, 0.34, hd * 2];
        h.add(G.box, flower ? '#e8a040' : '#a86c3c', along, size);
        for (let k = -0.8; k <= 0.81; k += 0.2) { const p = flower ? [k * m.hw, 0.4, s * (hd + 0.1)] : [s * (m.hw + 0.16), 0.3, k * hd]; if (flower) h.add(G.gem, ['#ff8c0a', '#ffc414', '#f04a92', '#fdfaf0'][Math.floor(r() * 4)], p, 0.1, [r(), r(), 0]); }
      }
      if (!flower) { // 積み荷は船べりの外に下げる
        for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) { const x = s * (m.hw + 0.38), z = k * 0.6; h.add(G.drum, '#b98a4a', [x, 0.0, z], [0.24, 0.3, 0.24]); for (let i = 0; i < 9; i++) h.add(G.gem, ['#ffc928', '#63b32e', '#cf1f2e', '#e8267c', '#ff8c0a', '#5d2a86'][(k + 1) * 2 + (s > 0 ? 1 : 0)], [x + (r() - 0.5) * 0.3, 0.17 + r() * 0.1, z + (r() - 0.5) * 0.3], 0.09); }
      }
    }
    if (m.skin !== 'boat') { const hx = m.hw + 0.12, hz = (m.hd ?? 0.95) + 0.12;
      for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = -hx + (i + 0.5) * hx / 6, c = ['#c8287a', '#e8a020'][(i >> 1) % 2]; h.add(G.box, c, [x, -0.2, s * hz], [hx / 6, 0.36, 0.06]); h.add(G.ball, c, [x, -0.38, s * hz], [hx / 12, 0.1, 0.05]); h.add(G.gem, i % 2 ? '#3f8a3a' : ['#ff8c0a', '#fdfaf0', '#f04a92'][i % 3], [x, 0.02, s * (hz + 0.04)], [0.12, 0.09, 0.12]); } }
    o.add(h.mesh(mat, 1e9));
    if (m.skin !== 'boat') for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), lantern('#ffb31a')); l.position.set(x * (m.hw + 0.12), 0.56, z * (m.hd + 0.1)); o.add(l); }
    anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  check(c, i, kit) {
    const o = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#c8b890', emissive: lin('#ffb31a'), emissiveIntensity: 0, roughness: 0.6 }), y = c.h ?? c.y;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.075, 8, 40), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; o.add(ring);
    for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), mat); b.position.set(Math.cos(k * TAU / 14) * 0.62, 0.1, Math.sin(k * TAU / 14) * 0.62); o.add(b); }
    o.position.set(c.x + c.w / 2, y, c.z + c.d / 2);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; mat.color.set(on ? '#ff8c0a' : '#c8b890'); mat.emissiveIntensity = on ? 0.5 : 0; });
    return o;
  },
  goal(Z, kit) {
    const o = new THREE.Group(), h = new Heap(), cx = Z.x + Z.w / 2, cz = Z.z + Z.d / 2;
    // 花の輪の門。川辺の花の台
    for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI; for (let i = 0; i < 5; i++) h.add(G.gem, ['#ff8c0a', '#ffc414', '#ff8c0a', '#f04a92', '#fdfaf0'][(k + i) % 5], [69.9 + Math.sin(k * 5 + i * 2) * 0.16, 1.9 + Math.sin(a) * 2.6 + Math.sin(i * 1.7) * 0.14, cz - Math.cos(a) * 1.75 + Math.cos(i * 2.4) * 0.1], 0.15, [k, i, 0]); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { h.add(G.drum, '#c9a066', [70.4, 2.14 + i * 0.001, cz + s * (0.6 + i * 0.5)], [0.2, 0.42, 0.2]); for (let k = 0; k < 9; k++) h.add(G.gem, ['#ff8c0a', '#f04a92', '#fdfaf0'][i], [70.4 + Math.cos(k) * 0.15, 2.42 + (k % 3) * 0.08, cz + s * (0.6 + i * 0.5) + Math.sin(k) * 0.15], 0.1); }
    o.add(h.mesh(paint(), 1e9));
    const l = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), lantern('#ff5a2a'), 7);
    for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * Math.PI; O.position.set(69.9, 1.9 + Math.sin(a) * 2.05, cz - Math.cos(a) * 1.35); O.rotation.set(0, 0, 0); O.scale.set(1, 1.3, 1); O.updateMatrix(); l.setMatrixAt(i, O.matrix); }
    o.add(l);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 8, 48), new THREE.MeshStandardMaterial({ color: '#ffd46a', emissive: lin('#ffb31a'), emissiveIntensity: 1.1 })); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, Z.h + 0.04, cz); o.add(ring);
    kit.anim.push((t) => { ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); });
    return o;
  },
  sky(g, W, H, r, glowAt) { glowAt(W * 0.2, H * 0.15, H * 0.5, '255,236,190', 0.7); },
  build(kit) { api.wet.length = 0; api.root = kit.group; api.eye = null; outside(kit); market(kit); train(kit); life(kit); lanterns(kit); gate(kit); mist(kit); rain(kit); canopy(kit); squall(kit); finale(kit); overhead(kit); },
  mood(t, w, env) {
    direct(w, env.camera);
    const want = hourAt(env.ball.position), jump = Math.abs(want - api.stage) > 1.6;
    api.stage += (want - api.stage) * (jump ? 1 : Math.min(1, (env.dt || 0.016) * 1.5));
    const p = clamp(api.stage, 0, 4);
    mixC(HOURS.sun, p, env.sun.color); env.sun.intensity = mixN(HOURS.power, p);
    mixC(HOURS.haze, p, env.haze.color); env.haze.near = p < 0.6 ? 6 : 10; env.haze.far = p < 0.6 ? 34 : 50;
    env.rim.intensity = mixN(HOURS.rim, p); env.scene.environmentIntensity = mixN(HOURS.env, p); env.bloom.strength = mixN(HOURS.bloom, p);
    glow.value = mixN(HOURS.cloth, p); if (api.water) mixC(HOURS.water, p, api.water.color);
    const wet = ease(1.4, 2, p) * (1 - ease(3.2, 4, p));
    for (const [m, rough] of api.wet) m.roughness = rough * (1 - wet * 0.85) + 0.02 * wet;
    for (const c of ['#ff5a2a', '#ffb31a', '#ff3f6a', '#ffc060', '#ff9a3a']) lantern(c).emissiveIntensity = 0.25 + ease(2.6, 3.8, p) * 1.5;
  },
};
