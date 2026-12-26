// 「はしご車、出動!」の見た目。夜の消防署 → 夜の町と川 → 火の手の丘 → 星へのはしご → 樽の水 → 夜明けの広場。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h), GY = -2.6, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const R = rng(1192), rr = (a, b) => a + R() * (b - a), pick = (l) => l[Math.floor(R() * l.length)];
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const smooth = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const fx = (o) => { o.userData.fx = true; return o; };

/* ---- 色を頂点に焼いて1つの形にまとめる ---- */
const D = new THREE.Object3D();
function piece(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
  for (let i = 0; i < n; i++) k.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
const BOX = () => once('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top = 1) => once('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = (d) => once('ball' + d, () => new THREE.IcosahedronGeometry(1, d));
const M0 = () => once('m0', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true }));
const GLOW = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 10, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  taper(c, x, y, z, r, h, top, n = 10, rx, ry, rz) { return this.add(CYL(n, top), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, d = 1) { return this.add(BALL(d), c, x, y, z, 0, 0, 0, r, sy, sz); }
  ring(c, x, y, z, r, t, rx = Math.PI / 2, ry = 0, n = 24) { return this.add(once('tor' + r + '_' + t, () => new THREE.TorusGeometry(r, t, 6, n)), c, x, y, z, rx, ry); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize()));
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  roof(c, x, y, z, w, d, h, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    this.list.push(piece(g, c, x, y, z, 0, ry)); g.dispose(); return this;
  }
  mesh(m = M0(), shadow = true) {
    const o = new THREE.Mesh(mergeGeometries(this.list), m); o.castShadow = o.receiveShadow = shadow; return o;
  }
}
function wheel(b, x, y, z, r, axis = 'x', w = 0.28) {
  const rx = axis === 'z' ? Math.PI / 2 : 0, rz = axis === 'x' ? Math.PI / 2 : 0;
  b.cyl('#1c1a24', x, y, z, r, w, 16, rx, 0, rz); b.cyl('#e8e4d8', x, y, z, r * 0.5, w + 0.03, 10, rx, 0, rz); b.cyl('#c8302a', x, y, z, r * 0.2, w + 0.06, 6, rx, 0, rz);
}
// 小さな隊員と町の人。腕は 1 本だけ上げると手を振って見える
function person(b, x, y, z, { coat = '#d8402c', hat = '#f4c23a', ry = 0, s = 1, wave = false, stripe = true } = {}) {
  const k = (dx, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s];
  for (const q of [-0.09, 0.09]) { const [px, pz] = k(q, 0); b.cyl('#27304a', px, y + 0.15 * s, pz, 0.07 * s, 0.3 * s, 6); }
  b.taper(coat, x, y + 0.5 * s, z, 0.2 * s, 0.44 * s, 0.72, 10);
  if (stripe) b.cyl('#ffe680', x, y + 0.4 * s, z, 0.19 * s, 0.05 * s, 10);
  for (const q of [-0.21, 0.21]) { const up = wave && q > 0, [px, pz] = k(q, 0.02); b.cyl(coat, px, y + (up ? 0.82 : 0.52) * s, pz, 0.05 * s, 0.32 * s, 6, 0, ry, up ? -0.45 : q > 0 ? 0.3 : -0.3); }
  b.ball(pick(['#f0c098', '#b87c54', '#dca478']), x, y + 0.86 * s, z, 0.16 * s);
  b.ball(hat, x, y + 0.98 * s, z, 0.175 * s, 0.12 * s, 0.175 * s); b.cyl(hat, x, y + 0.95 * s, z, 0.22 * s, 0.03 * s, 12);
}
function tree(b, x, y, z, s = 1) {
  b.stick('#4a3428', [x, y, z], [x, y + 0.9 * s, z], 0.1 * s, 5, 0.7);
  const g = pick([['#2a5c58', '#3a7866', '#4c9070'], ['#34486a', '#3e6078', '#54788a']]);
  b.ball(g[0], x, y + 1.15 * s, z, 0.6 * s, 0.5 * s, 0.6 * s); b.ball(g[1], x + 0.25 * s, y + 1.45 * s, z - 0.1 * s, 0.42 * s); b.ball(g[2], x - 0.2 * s, y + 1.55 * s, z + 0.15 * s, 0.3 * s);
}

/* ---- 模様 ---- */
const speckle = (g, r, n, m, a) => { for (let i = 0; i < m; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '50,25,20' : '255,245,225'},${a * r()})`; g.beginPath(); g.arc(r() * n, r() * n, 1 + r() * 4, 0, TAU); g.fill(); } };
const PAINT = {
  // 2階の板張り
  parlor(g, n, r) {
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(70,35,20,${0.08 + r() * 0.22})`; g.fillRect(i * 64, 0, 64, n); g.fillStyle = 'rgba(50,20,10,.55)'; g.fillRect(i * 64, 0, 4, n); const y = r() * n; g.fillRect(i * 64, y, 64, 4); for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(90,45,20,.25)'; g.lineWidth = 2; g.beginPath(); const x = i * 64 + 6 + r() * 52, yy = r() * n; g.moveTo(x, yy); g.quadraticCurveTo(x + 6, yy + 40, x, yy + 90); g.stroke(); } }
  },
  // 車庫の打ちっぱなしの床と黄色い線
  station(g, n, r) {
    speckle(g, r, n, 2200, 0.35); g.strokeStyle = 'rgba(40,40,70,.4)'; g.lineWidth = 4; for (let x = 0; x <= n; x += 256) { g.strokeRect(x, 0, 1, n); g.strokeRect(0, x, n, 1); }
    g.fillStyle = '#ffcc34'; g.fillRect(56, 0, 22, n); g.fillRect(434, 0, 22, n); for (let y = 30; y < n; y += 128) { g.beginPath(); g.moveTo(196, y + 60); g.lineTo(256, y); g.lineTo(316, y + 60); g.lineTo(316, y + 92); g.lineTo(256, y + 32); g.lineTo(196, y + 92); g.fill(); }
  },
  // 丘の石畳
  court(g, n, r) {
    g.fillStyle = '#7a6458'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const v = 190 + r() * 65 | 0; g.fillStyle = `rgb(${v},${v * 0.92 | 0},${v * 0.82 | 0})`; g.beginPath(); g.roundRect(i * 64 + (j % 2) * 32 + 4, j * 64 + 4, 56, 56, 18); g.fill(); }
    speckle(g, r, n, 900, 0.3);
  },
  // 放水口の回りの煉瓦
  fair(g, n, r) {
    g.fillStyle = '#e8d8c8'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { g.fillStyle = `hsl(${12 + r() * 14},${45 + r() * 20}%,${58 + r() * 18}%)`; g.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); }
    speckle(g, r, n, 500, 0.25);
  },
  // 屋上の青いタイル
  slide(g, n, r) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${205 + r() * 40},${28 + r() * 14}%,${36 + r() * 24}%)`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
    for (const [rad, col] of [[200, '#e8382c'], [160, '#fff0d0'], [120, '#e8382c'], [80, '#fff0d0'], [40, '#f4b420']]) { g.fillStyle = col; g.beginPath(); g.arc(256, 256, rad, 0, TAU); g.fill(); }
    speckle(g, r, n, 700, 0.25);
  },
  // 屋根瓦
  sweets(g, n, r) {
    for (let j = 0; j < 9; j++) for (let i = -1; i < 9; i++) { const x = i * 64 + (j % 2) * 32, y = j * 57; g.fillStyle = `hsl(${8 + r() * 16},55%,${55 + r() * 25}%)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 62, y); g.arc(x + 31, y + 36, 31, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = 'rgba(70,20,10,.45)'; g.lineWidth = 4; g.stroke(); }
  },
  // すべり棒の穴を回る道。赤と白の帯
  pole(g, n, r) {
    g.fillStyle = '#fff2dc'; g.fillRect(0, 0, n, n); g.fillStyle = '#e0503c';
    for (let x = -n; x < n; x += 170) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 84, 0); g.lineTo(x + 84 + 170, n); g.lineTo(x + 170, n); g.fill(); }
    speckle(g, r, n, 500, 0.2);
  },
  // 布のホース。織り目と赤い縫い目
  hose(g, n, r) {
    g.fillStyle = '#f0dca8'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 16) for (let x = 0; x < n; x += 16) { g.fillStyle = `rgba(120,85,30,${((x + y) / 16) % 2 ? 0.2 : 0.05})`; g.fillRect(x, y, 14, 14); }
    g.fillStyle = '#d8442c'; for (const y of [118, 384]) g.fillRect(0, y, n, 14); g.fillStyle = 'rgba(90,60,20,.3)'; for (let x = 0; x < n; x += 128) g.fillRect(x, 0, 8, n);
    speckle(g, r, n, 300, 0.25);
  },
  // はしご。銀の横木の間は夜の深さ、両端は赤い親骨
  ladder(g, n) {
    g.fillStyle = '#141a38'; g.fillRect(0, 0, n, n);
    for (let x = 0; x < n; x += 128) { const q = g.createLinearGradient(x + 20, 0, x + 66, 0); q.addColorStop(0, '#8894bc'); q.addColorStop(0.4, '#ffffff'); q.addColorStop(1, '#6a749c'); g.fillStyle = q; g.fillRect(x + 20, 0, 46, n); g.fillStyle = '#ffd860'; for (const y of [96, 400]) { g.beginPath(); g.arc(x + 43, y, 9, 0, TAU); g.fill(); } }
    g.fillStyle = '#e8382c'; g.fillRect(0, 172, n, 34); g.fillRect(0, 306, n, 34); // 帯の端がここに当たる
    g.fillStyle = '#fff0d0'; g.fillRect(0, 206, n, 6); g.fillRect(0, 300, n, 6);
  },
  // 流れる水
  flume(g, n, r) {
    const q = g.createLinearGradient(0, 0, 0, n); q.addColorStop(0, '#2a78c8'); q.addColorStop(0.5, '#62c4ec'); q.addColorStop(1, '#2a78c8'); g.fillStyle = q; g.fillRect(0, 0, n, n);
    g.lineCap = 'round'; for (let i = 0; i < 170; i++) { g.strokeStyle = `rgba(255,255,255,${0.2 + r() * 0.7})`; g.lineWidth = 2 + r() * 6; const x = r() * n, y = r() * n, l = 20 + r() * 90; for (const dx of [0, -n]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + l / 2, y + 8 - r() * 16, x + dx + l, y); g.stroke(); } }
  },
  wall(g, n, r) { speckle(g, r, n, 600, 0.3); },
};
const tile = (k) => once('t_' + k, () => canvasTex(512, (g, n) => { const r = rng(k.length * 53 + k.charCodeAt(0)); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); (PAINT[k] || PAINT.wall)(g, n, r); }));
const SIDE = { parlor: '#8a3a30', station: '#9a3c32', court: '#7a5a4a', fair: '#9a5038', slide: '#4a6888', sweets: '#7a3a3a', pole: '#8a3028', hose: '#b89458', ladder: '#c0342a', flume: '#d8d4cc', main: '#8a5a4a' };

/* ---- 町の建物の壁。夜は窓が光る ---- */
function wallTex(seed) {
  const draw = (lit) => canvasTex(256, (g, n) => {
    const r = rng(seed * 17 + 3);
    g.fillStyle = lit ? '#000' : '#f4f1ea'; g.fillRect(0, 0, n, n);
    if (!lit) for (let j = 0; j < 32; j++) for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(90,50,50,${r() * 0.14})`; g.fillRect(i * 16 + (j % 2) * 8, j * 8, 14, 6); }
    const cw = n / 4, rh = n / 3;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      const x = i * cw + cw * 0.24, y = j * rh + rh * 0.24, w = cw * 0.52, h = rh * 0.54, on = r() < 0.42, arch = seed % 2;
      const shape = (p) => { g.beginPath(); g.roundRect(x - p, y - p, w + p * 2, h + p * 2, arch ? [w / 2, w / 2, 2, 2] : 3); g.fill(); };
      if (lit) { if (on) { g.fillStyle = r() < 0.75 ? '#ffbe5a' : '#ffe8b0'; shape(0); g.fillStyle = '#000'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h / 2, w, 3); } continue; }
      g.fillStyle = '#fff'; shape(4); g.fillStyle = r() < 0.5 ? '#38466a' : '#4a5c80'; shape(0); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x - 5, y + h + 3, w + 10, 6);
    }
  });
  return { map: draw(false), lit: draw(true) };
}
function wallMat(seed) { const t = wallTex(seed); return new THREE.MeshStandardMaterial({ map: t.map, vertexColors: true, emissive: '#ffffff', emissiveMap: t.lit, emissiveIntensity: 1.3, roughness: 0.8 }); }
function walls(list, color, x0, x1, y0, y1, z0, z1) {
  const k = C(color), face = (ax, az, bx, bz, nx, nz) => {
    const l = Math.hypot(bx - ax, bz - az) / 4, v = (y1 - y0) / 3.2, g = new THREE.BufferGeometry();
    const P = [ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az], U = [0, -v, l, -v, l, 0, 0, -v, l, 0, 0, 0], N = [], Co = [];
    for (let i = 0; i < 6; i++) { N.push(nx, 0, nz); Co.push(k.r, k.g, k.b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Co, 3)); list.push(g);
  };
  face(x0, z1, x1, z1, 0, 1); face(x1, z1, x1, z0, 1, 0); face(x1, z0, x0, z0, 0, -1); face(x0, z0, x0, z1, -1, 0);
}

/* ---- 地面の町。川と橋と街灯の光だまり ---- */
const G0 = { x: -90, z: -80, s: 140 }, RIVER = [-0.5, 6.5], ROADS_X = [-44, -30, -16, -3, 12.5, 32], ROADS_Z = [-52, -39, -24, -9, 10, 30];
function groundTex(night) {
  return canvasTex(2048, (g, n) => {
    const r = rng(31), k = n / G0.s, X = (x) => (x - G0.x) * k, Z = (z) => (z - G0.z) * k;
    const box = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); };
    const glow = (x, z, rad, rgb, a) => { const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad * k); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(X(x - rad), Z(z - rad), 2 * rad * k, 2 * rad * k); };
    g.fillStyle = night ? '#000' : '#8a7c8c'; g.fillRect(0, 0, n, n);
    if (!night) for (let i = 0; i < 9000; i++) { const x = G0.x + r() * G0.s, z = G0.z + r() * G0.s; box(x, z, x + 0.4 + r(), z + 0.3 + r() * 0.6, pick(['#96869a', '#7c6e86', '#a08c8e', '#70687a'])); }
    for (const x of ROADS_X) { if (!night) { box(x - 1.6, G0.z, x + 1.6, G0.z + G0.s, '#4e4a66'); for (let z = G0.z; z < G0.z + G0.s; z += 1.8) box(x - 0.07, z, x + 0.07, z + 0.9, '#e8dcb0'); } for (let z = G0.z + 2; z < G0.z + G0.s; z += 5) { if (night) { glow(x - 1.7, z, 1.9, '255,180,80', 0.75); glow(x + 1.7, z + 2.5, 1.9, '255,180,80', 0.75); } } }
    for (const z of ROADS_Z) { if (!night) { box(G0.x, z - 1.6, G0.x + G0.s, z + 1.6, '#4e4a66'); for (let x = G0.x; x < G0.x + G0.s; x += 1.8) box(x, z - 0.07, x + 0.9, z + 0.07, '#e8dcb0'); } else for (let x = G0.x + 2; x < G0.x + G0.s; x += 5) { glow(x, z - 1.7, 1.9, '255,180,80', 0.75); glow(x + 2.5, z + 1.7, 1.9, '255,180,80', 0.75); } }
    box(G0.x, RIVER[0] - 0.5, G0.x + G0.s, RIVER[1] + 0.5, night ? '#000' : '#b0a494'); box(G0.x, RIVER[0], G0.x + G0.s, RIVER[1], night ? '#02061a' : '#2a5c90');
    for (let i = 0; i < 1400; i++) { const x = G0.x + r() * G0.s, z = RIVER[0] + 0.2 + r() * (RIVER[1] - RIVER[0] - 0.4); box(x, z, x + 0.5 + r(), z + 0.08, night ? (i % 3 ? 'rgba(90,140,240,.55)' : 'rgba(255,190,90,.7)') : 'rgba(210,235,255,.45)'); }
    for (const x of ROADS_X) { box(x - 1.9, RIVER[0] - 0.6, x + 1.9, RIVER[1] + 0.6, night ? '#000' : '#c8a080'); if (night) for (const s of [-1.7, 1.7]) for (let z = RIVER[0]; z <= RIVER[1]; z += 1.75) glow(x + s, z, 0.8, '255,210,130', 0.9); else for (const s of [-1.75, 1.6]) box(x + s, RIVER[0] - 0.6, x + s + 0.15, RIVER[1] + 0.6, '#f0e0c0'); }
  });
}

/* ---- 町並み。玉の手前に来る建物は低くする ---- */
function town(kit, st) {
  const { group, lv, world } = kit, pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 5) pts.push(s.pts[i]);
  for (const m of world.movers) if (m.type === 'tray') for (let s = 0; s <= 1.001; s += 0.06) pts.push([m.a[0] + (m.b[0] - m.a[0]) * s, m.a[1] + (m.b[1] - m.a[1]) * s - 2, m.a[2] + (m.b[2] - m.a[2]) * s]);
  const limit = (x0, x1, z0, z1) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, half = Math.max(x1 - x0, z1 - z0) * 0.7; let top = 99;
    for (const [px, py, pz] of pts) {
      if (px > x0 - 1.8 && px < x1 + 1.8 && pz > z0 - 1.8 && pz < z1 + 1.8) { top = Math.min(top, py - 2.4); continue; }
      const dx = cx - px, dz = cz - pz, along = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071;
      if (side < half + 1 && along > 0) top = Math.min(top, py + 0.62 * (along - half) - 0.9);
    }
    return top;
  };
  const arms = [], mats = [1, 2, 3, 4].map(wallMat), lists = mats.map(() => []), roofs = new Bag(), deco = new Bag(), lamps = new Bag();
  const WALL = ['#e8a088', '#c86a5a', '#e8c890', '#88a8c8', '#90b8a8', '#b898c0', '#e8dcd0', '#b88068', '#7890b8'], ROOF = ['#a83c38', '#38607c', '#4a7060', '#6a4670', '#b86c34', '#565070'];
  const xs = [G0.x + 2, ...ROADS_X, 48], zs = [G0.z + 2, ...ROADS_Z, 58];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const bx0 = xs[i] + 2.2, bx1 = xs[i + 1] - 2.2, bz0 = zs[j] + 2.2, bz1 = zs[j + 1] - 2.2;
    const nx = Math.max(1, Math.round((bx1 - bx0) / 3.8)), nz = Math.max(1, Math.round((bz1 - bz0) / 3.8)), w = (bx1 - bx0) / nx, d = (bz1 - bz0) / nz;
    for (let a = 0; a < nx; a++) for (let q = 0; q < nz; q++) {
      const x0 = bx0 + a * w + 0.15, x1 = bx0 + (a + 1) * w - 0.15, z0 = bz0 + q * d + 0.15, z1 = bz0 + (q + 1) * d - 0.15, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (x1 - x0 < 1 || z1 - z0 < 1 || (z1 > RIVER[0] - 0.8 && z0 < RIVER[1] + 0.8)) continue;
      const want = rr(1.8, 5) + Math.max(0, -(cx + cz)) * 0.07 + (R() < 0.14 ? 3.5 : 0), max = limit(x0, x1, z0, z1) - GY;
      if (max < 1.1) { if (max > 0.2 && R() < 0.5) tree(deco, cx, GY, cz, Math.min(1, max / 2)); continue; }
      if (x1 > 9 && x1 < 10.5 && ((cz > -7 && cz < -1) || (cz > 11.5 && cz < 14))) continue;
      const h = Math.min(want, max), y = GY + h, wc = pick(WALL), rc = pick(ROOF), room = max - h;
      walls(lists[Math.floor(R() * 4)], wc, x0, x1, GY, y, z0, z1);
      roofs.box(rc, cx, y + 0.05, cz, x1 - x0 + 0.18, 0.14, z1 - z0 + 0.18);
      const kind = R();
      if (kind < 0.34 && room > 1.1) { const turn = R() < 0.5; roofs.roof(rc, cx, y + 0.1, cz, turn ? z1 - z0 + 0.2 : x1 - x0 + 0.2, turn ? x1 - x0 + 0.2 : z1 - z0 + 0.2, Math.min(1.2, room - 0.1), turn ? Math.PI / 2 : 0); if (R() < 0.6) roofs.box('#8a5a50', cx + 0.5, y + 0.7, cz, 0.28, 0.8, 0.28); }
      else if (kind < 0.46 && room > 1.6) { roofs.cyl('#a8704a', cx, y + 0.95, cz, 0.55, 0.85, 12).taper('#5a3c38', cx, y + 1.55, cz, 0.66, 0.35, 0.05, 12); roofs.ring('#3a2a2a', cx, y + 0.75, cz, 0.56, 0.035); roofs.ring('#3a2a2a', cx, y + 1.2, cz, 0.56, 0.035); for (const s of [-0.35, 0.35]) for (const t of [-0.35, 0.35]) roofs.cyl('#4a3a3a', cx + s, y + 0.3, cz + t, 0.05, 0.5, 5); }
      else if (kind < 0.56 && room > 1.4) { roofs.ball(rc, cx, y + 0.1, cz, Math.min(1, (x1 - x0) * 0.4), Math.min(1, (x1 - x0) * 0.4), Math.min(1, (z1 - z0) * 0.4), 2); roofs.cyl('#f4ce6a', cx, y + 1.25, cz, 0.035, 0.6, 5); }
      else { for (const [sx, sz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) roofs.box(wc, cx + sx * (x1 - x0) * 0.46, y + 0.24, cz + sz * (z1 - z0) * 0.46, sx ? 0.12 : x1 - x0, 0.26, sz ? 0.12 : z1 - z0); if (R() < 0.6) { roofs.box('#c8ccd8', cx + rr(-0.4, 0.4), y + 0.3, cz + rr(-0.4, 0.4), 0.7, 0.36, 0.5); } }
      if (R() < 0.45) { const aw = pick(['#d8483c', '#3a90a0', '#f0b038', '#7a60b0']); for (let s = x0 + 0.2, m = 0; s < x1 - 0.3; s += 0.34, m++) deco.box(m % 2 ? '#fff0dc' : aw, s + 0.17, GY + 1.05, z1 + 0.24, 0.34, 0.07, 0.55, 0.5); }
      if (R() < 0.5) { deco.cyl('#343048', x1 + 0.35, GY + 0.75, z1 + 0.35, 0.05, 1.5, 6); lamps.ball('#ffd078', x1 + 0.35, GY + 1.6, z1 + 0.35, 0.14); }
    }
  }
  // 出動の通り。川の両岸の家は窓から、橋と歩道は道ばたから手を振る
  const skin = ['#f0c098', '#b87c54', '#dca478'], hair = ['#4a2a20', '#2a2030', '#c87830'], COAT = ['#d8402c', '#3a68b8', '#7ab060', '#f4b060', '#fff4e0'];
  for (const [z0, z1, top, wc, rc] of [[-6.7, -4.15, 2.9, '#e8c890', '#a83c38'], [-4.0, -1.35, 1.9, '#e8a088', '#38607c'], [11.85, 13.6, 2.4, '#90b8a8', '#6a4670']]) {
    const x1 = 10.2, cz = (z0 + z1) / 2;
    walls(lists[0], wc, 7.4, x1, GY, top, z0, z1); roofs.box(rc, 8.8, top + 0.08, cz, 3, 0.2, z1 - z0 + 0.2);
    for (let wy = top - 0.95; wy > GY + 0.7; wy -= 1.55) for (const wz of z1 - z0 > 2 ? [cz - 0.6, cz + 0.6] : [cz]) {
      deco.box('#fff0d8', x1 + 0.06, wy, wz, 0.12, 1.28, 1.04); lamps.box('#ffc868', x1 + 0.13, wy, wz, 0.03, 1.08, 0.84); deco.box('#a85040', x1 + 0.3, wy - 0.66, wz, 0.42, 0.13, 1.14);
      const coat = pick(COAT); deco.taper(coat, x1 + 0.36, wy - 0.34, wz - 0.08, 0.27, 0.6, 0.75, 8).ball(pick(skin), x1 + 0.4, wy + 0.16, wz - 0.08, 0.23).ball(pick(hair), x1 + 0.37, wy + 0.29, wz - 0.08, 0.24, 0.15, 0.24); arms.push([x1 + 0.45, wy - 0.12, wz + 0.17, coat]);
    }
  }
  for (const [x, y, z] of [[10.55, GY, 0.6], [10.55, GY, 3.4], [10.55, GY, 8], [10.55, GY, -7.6], [14.5, GY, 2], [14.5, GY, 5], [14.5, GY, -3], [14.5, GY, -5.6]]) person(deco, x, y, z, { stripe: false, wave: true, s: 1.1, ry: x < 12 ? 1.57 : -1.57, coat: pick(COAT), hat: pick(hair) });
  const wave = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 5).translate(0, 0.23, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), arms.length), O = new THREE.Object3D(), tint = new THREE.Color();
  arms.forEach(([x, y, z, c], i) => wave.setColorAt(i, tint.set(c))); wave.frustumCulled = false; group.add(wave);
  kit.anim.push((t) => { arms.forEach(([x, y, z], i) => { O.position.set(x, y, z); O.rotation.x = 0.45 + Math.sin(t * 7 + i * 1.7) * 0.5; O.updateMatrix(); wave.setMatrixAt(i, O.matrix); }); wave.instanceMatrix.needsUpdate = true; });
  mats.forEach((m, i) => { if (lists[i].length) { const o = new THREE.Mesh(mergeGeometries(lists[i]), m); o.castShadow = false; o.receiveShadow = true; group.add(o); } });
  group.add(roofs.mesh(M0(), false), deco.mesh(M0(), false), lamps.mesh(once('lampm', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: '#ffffff' })), false));
  st.walls = mats;
  // 橋の欄干と信号
  const br = new Bag(), lights = [new Bag(), new Bag()];
  for (const x of [-30, -16, -3, 12.5, 32]) for (const s of [-1.75, 1.75]) {
    for (let z = RIVER[0] - 0.5; z <= RIVER[1] + 0.5; z += 1.17) br.cyl('#e8d8b8', x + s, GY + 0.35, z, 0.07, 0.6, 8).ball('#f4ce6a', x + s, GY + 0.72, z, 0.11);
    br.box('#e8d8b8', x + s, GY + 0.55, (RIVER[0] + RIVER[1]) / 2, 0.1, 0.1, RIVER[1] - RIVER[0] + 1);
  }
  for (const [x, z, k] of [[14.6, 8.2, 0], [10.4, -1.8, 1], [10.4, 12, 0], [14.6, -7.6, 1]]) {
    br.cyl('#3a3a52', x, GY + 1.5, z, 0.07, 3, 8); br.box('#26243a', x, GY + 3.2, z, 0.3, 0.75, 0.3);
    lights[k].ball('#ff5040', x, GY + 3.4, z + 0.16, 0.11); lights[1 - k].ball('#48f0a0', x, GY + 3.0, z + 0.16, 0.11);
  }
  group.add(br.mesh(M0(), false));
  const lm = lights.map((l) => { const o = l.mesh(GLOW(), false); group.add(o); return o; });
  kit.anim.push((t) => { const k = Math.floor(t / 2.5) % 2; lm[0].visible = !k; lm[1].visible = !!k; });
}

/* ---- 炎・火の粉・煙・湯気 ---- */
const flameGeo = () => once('flame', () => { const g = new THREE.LatheGeometry([[0, 0], [0.34, 0.14], [0.4, 0.34], [0.26, 0.62], [0.1, 0.84], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x, y)), 10); return g; });
function fire(kit, st, spots) {
  // spots: [x, y, z, 大きさ, 消える順]
  const N = spots.length * 9, mk = (color, op) => fx(new THREE.InstancedMesh(flameGeo(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), N));
  const out = mk('#e8501c', 0.62), core = mk('#ffc040', 0.72), glow = fx(new THREE.InstancedMesh(BALL(2), new THREE.MeshBasicMaterial({ color: '#ff7a20', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), spots.length));
  const tongues = [];
  for (const [x, y, z, s, grp] of spots) for (let i = 0; i < 9; i++) { const a = R() * TAU, q = i ? rr(0.2, 0.75) * s : 0; tongues.push([x + Math.cos(a) * q, y, z + Math.sin(a) * q, s * (i ? rr(0.45, 0.85) : 1.15), R() * 10, grp]); }
  const sparks = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: '#ffb040', fog: false }), spots.length * 26));
  const smoke = fx(new THREE.InstancedMesh(BALL(1), new THREE.MeshStandardMaterial({ color: '#6a5878', transparent: true, opacity: 0.34, depthWrite: false, roughness: 1 }), spots.length * 9));
  const steam = fx(new THREE.InstancedMesh(BALL(1), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#a08890', transparent: true, opacity: 0.2, depthWrite: false, roughness: 1 }), spots.length * 14));
  const O = new THREE.Object3D(), seed = Array.from({ length: 400 }, () => R());
  for (const o of [out, core, glow, sparks, smoke, steam]) { o.frustumCulled = false; kit.group.add(o); }
  kit.anim.push((t) => {
    const lvl = (grp) => 1 - smooth(0, 1, st.doused * 1.6 - grp * 0.5);
    tongues.forEach(([x, y, z, s, ph, grp], i) => {
      const L = lvl(grp), f = 1 + Math.sin(t * 9 + ph) * 0.18 + Math.sin(t * 15 + ph * 3) * 0.12;
      O.position.set(x, y, z); O.rotation.set(Math.sin(t * 5 + ph) * 0.12, ph, Math.cos(t * 6 + ph) * 0.12); O.scale.set(s * L, s * 1.35 * f * L, s * L); O.updateMatrix(); out.setMatrixAt(i, O.matrix);
      O.scale.multiplyScalar(0.55); O.updateMatrix(); core.setMatrixAt(i, O.matrix);
    });
    spots.forEach(([x, y, z, s, grp], j) => {
      const L = lvl(grp), out1 = 1 - L;
      O.rotation.set(0, 0, 0); O.position.set(x, y + s * 0.6, z); O.scale.setScalar(s * (1.8 + Math.sin(t * 7 + j) * 0.15) * L); O.updateMatrix(); glow.setMatrixAt(j, O.matrix);
      for (let i = 0; i < 26; i++) { const q = seed[(j * 26 + i) % 400], p = (t * (0.18 + q * 0.2) + q * 7) % 1; O.position.set(x + Math.sin(q * 40 + p * 5) * (0.4 + p) * s + p * p * 1.6, y + 0.3 + p * 6 * s, z + Math.cos(q * 70 + p * 4) * (0.4 + p) * s); O.scale.setScalar((1 - p) * 1.6 * L); O.updateMatrix(); sparks.setMatrixAt(j * 26 + i, O.matrix); }
      for (let i = 0; i < 9; i++) { const p = (t * 0.09 + i / 9 + j * 0.31) % 1; O.position.set(x + p * 3.4, y + 1.4 * s + p * 7, z - p * 1.2 + Math.sin(i * 7) * 0.3); O.scale.setScalar(Math.sin(Math.PI * p) * (0.4 + p) * s * L); O.updateMatrix(); smoke.setMatrixAt(j * 9 + i, O.matrix); }
      const steamK = out1 * (1 - smooth(0.82, 1, st.after));
      for (let i = 0; i < 14; i++) { const q = seed[(j * 14 + i) % 400], p = (t * (0.12 + q * 0.1) + i / 14) % 1; O.position.set(x + Math.sin(i * 2.4) * (0.5 + p * 1.6) * s, y + 0.2 + p * 5.5, z + Math.cos(i * 2.4) * (0.5 + p * 1.6) * s); O.scale.setScalar(Math.sin(Math.PI * p) * (0.18 + q * 0.35 + p * 0.5) * s * steamK); O.updateMatrix(); steam.setMatrixAt(j * 14 + i, O.matrix); }
    });
    for (const o of [out, core, glow, sparks, smoke, steam]) o.instanceMatrix.needsUpdate = true;
  });
}

/* ---- 水。青く透ける芯の帯が、先へ行くほど白くほどけて霧になる ---- */
const soft = () => once('soft', () => canvasTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }));
const bow = () => once('bow', () => canvasTex(256, (g, n) => { ['#ff4a4a', '#ff9a30', '#ffe840', '#50e070', '#40b0ff', '#6060ff', '#b060e0'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(n / 2, n * 0.8, n * 0.44 - i * 8, Math.PI, TAU); g.stroke(); }); }));
const WATER_VS = `uniform vec3 a,b;uniform float rise,w,time;attribute float aP,aS;varying float vP,vS;
vec3 at(float p){vec3 q=mix(a,b,p);q.y=a.y+(b.y-a.y+4.*rise)*p-4.*rise*p*p;return q;}
void main(){vP=aP;vS=aS;vec4 m=modelViewMatrix*vec4(at(aP),1.);vec3 t=(modelViewMatrix*vec4(at(aP+.01),1.)).xyz-m.xyz;
vec3 n=normalize(cross(t,-m.xyz));float wide=w*(1.15+1.1*aP*aP)*(1.+.14*sin(aP*31.-time*11.)+.09*sin(aP*57.-time*17.+aS*2.));
m.xyz+=n*aS*wide;gl_Position=projectionMatrix*m;}`;
const WATER_FS = `uniform float time,k;varying float vP,vS;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float e=abs(vS),n=no(vec2(vP*16.-time*7.,vS*3.)),m=no(vec2(vP*40.-time*15.,vS*7.));
vec3 c=mix(vec3(.03,.22,.62),vec3(.16,.56,.95),smoothstep(0.,.55,e));c+=vec3(.3,.5,.6)*smoothstep(.62,.95,m)*(1.-e);
float foam=smoothstep(.42,.8,e+(n-.5)*.5+vP*vP*.55);c=mix(c,vec3(.93,.97,1.),foam);
float al=mix(.74,.95,foam)*(1.-smoothstep(.42,1.06,e+(m-.5)*.55));al*=1.-smoothstep(.55,1.,vP+(n-.5)*.7)*.85;
al*=smoothstep(0.,.04,vP)*k;if(al<.02)discard;gl_FragColor=vec4(c,al);}`;
function water(kit, from, to, rise, { thick = 0.22, on = () => 1, hit = false } = {}) {
  const S = 44, P = [], Sd = [], idx = [];
  for (let i = 0; i <= S; i++) for (const q of [-1, 1]) { P.push(i / S); Sd.push(q); }
  for (let i = 0; i < S; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.length * 3), 3)).setAttribute('aP', new THREE.Float32BufferAttribute(P, 1)).setAttribute('aS', new THREE.Float32BufferAttribute(Sd, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ uniforms: { a: { value: V3(...from) }, b: { value: V3(...to) }, rise: { value: rise }, w: { value: thick * 1.75 }, time: { value: 0 }, k: { value: 1 } }, vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const band = fx(new THREE.Mesh(geo, mat));
  const at = (p, v) => v.set(from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1] + 4 * rise) * p - 4 * rise * p * p, from[2] + (to[2] - from[2]) * p);
  const cloud = (n, size, opacity) => fx(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)), new THREE.PointsMaterial({ color: '#eaf6ff', map: soft(), size, opacity, transparent: true, depthWrite: false })));
  const seed = Array.from({ length: 48 }, () => [R(), R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]), v = V3(0, 0, 0);
  const mist = cloud(34, thick * 4.6, 0.3), parts = [band, mist];
  const steam = hit ? cloud(18, thick * 9, 0.55) : null;
  let rain = null;
  if (steam) {
    rain = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: bow(), transparent: true, opacity: 0.25, depthWrite: false, fog: false })));
    rain.center.set(0.5, 0.2); rain.position.set(to[0], to[1] + 0.2, to[2]); rain.scale.setScalar(1.5 + thick * 5); parts.push(steam, rain);
  }
  for (const o of parts) { o.frustumCulled = false; (kit.group || kit.base).add(o); }
  kit.anim.push((t) => {
    const k = on();
    for (const o of parts) o.visible = k > 0.01;
    if (k <= 0.01) return;
    mat.uniforms.time.value = t; mat.uniforms.k.value = k;
    const M = mist.geometry.attributes.position;
    for (let i = 0; i < 34; i++) { const [q, sx, sy, sz] = seed[i], p = (q + t * (0.35 + q * 0.3)) % 1, spread = p * p * thick * 4; at(0.55 + p * 0.5, v); M.setXYZ(i, v.x + sx * spread, v.y + sy * spread, v.z + sz * spread); }
    M.needsUpdate = true; mist.material.opacity = 0.3 * k;
    if (!steam) return;
    const Q = steam.geometry.attributes.position;
    for (let i = 0; i < 18; i++) { const [q, sx, , sz] = seed[i + 30], p = (i / 18 + t * 0.4) % 1; Q.setXYZ(i, to[0] + sx * (0.3 + p) * thick * 4, to[1] - 0.2 + p * (1.6 + q), to[2] + sz * (0.3 + p) * thick * 4); }
    Q.needsUpdate = true; steam.material.opacity = 0.55 * k; rain.material.opacity = (0.24 + 0.07 * Math.sin(t * 1.7)) * k;
  });
}

/* ---- 場所ごとの物 ---- */
function station(kit, st) {
  const { group, anim } = kit, b = new Bag(), l = new Bag();
  // 2階の建物(床の下は煉瓦の車庫の壁)
  b.box('#b04a3a', 24.5, 1.6, 24.5, 4.9, 8.4, 4.9); for (const y of [0.6, 3.4]) for (const x of [23, 24.5, 26]) { b.box('#fff0d8', x, y, 26.97, 0.9, 1.4, 0.06); l.box('#ffcc70', x, y, 27.02, 0.7, 1.2, 0.02); }
  for (const x of [22.1, 26.9]) b.box('#f0d8a8', x, 1.6, 26.9, 0.3, 8.6, 0.3);
  // 2段ベッドと制帽
  for (const z of [24.2, 26.2]) { for (const y of [6.25, 7.05]) { b.box('#c89060', 26.3, y, z, 1, 0.12, 1.4); b.box(z > 25 ? '#4a78b8' : '#d8503c', 26.3, y + 0.12, z + 0.12, 0.92, 0.14, 1.05); b.ball('#fff8ec', 26.3, y + 0.17, z - 0.52, 0.26, 0.1, 0.18); } for (const dx of [-0.5, 0.5]) for (const dz of [-0.7, 0.7]) b.box('#8a5a34', 26.3 + dx, 6.7, z + dz, 0.09, 1.4, 0.09); }
  for (let z = 22.6; z < 27; z += 0.8) { b.box('#e8c890', 22.05, 6.9, z, 0.08, 0.1, 0.5); b.ball(pick(['#f4c23a', '#d8402c', '#f4f0e4']), 22.25, 7.05, z, 0.22, 0.14, 0.22); }
  person(b, 23, 6, 26.2, { wave: true, ry: 2.6 });
  // すべり棒。床の穴の周りに金の輪
  for (const [x, z, y] of [[21.5, 22, 8.4], [15.5, 22, 5.4]]) { b.cyl('#ffd060', x, (y + GY) / 2, z, 0.14, y - GY, 16); l.ball('#ffe8a0', x, y + 0.1, z, 0.22); for (const yy of [0.4, y - 0.5]) b.ring('#f4ce6a', x, yy, z, 0.45, 0.06); b.taper('#a83c34', x, GY + 0.3, z, 0.7, 0.6, 0.6, 16); }
  person(b, 21.5, 6.2, 22, { s: 0.8, coat: '#3a68b8' });
  // 車庫の赤いアーチと道具
  for (const z of [14.6, 17.6, 20.6]) { for (const x of [9.7, 15.3]) { b.box('#d8402c', x, 1.3, z, 0.34, 2.6, 0.34); l.ball('#ffd078', x, 2.75, z, 0.16); } }
  for (const x of [9.55, 15.45]) b.box('#f4e4c4', x, 0.75, 17.6, 0.12, 1.5, 7.6);
  for (let z = 15.2; z < 21.5; z += 0.9) { b.taper('#d8a030', 9.75, 0.85, z, 0.24, 0.75, 0.6, 8); b.ball('#d8402c', 9.75, 1.45, z, 0.2, 0.14, 0.2); b.cyl('#27304a', 9.75, 0.2, z, 0.12, 0.4, 8); }
  for (const z of [16, 19.4]) for (let i = 0; i < 4; i++) b.ring(i % 2 ? '#f0dca8' : '#e0c880', 15.5, 0.9, z, 0.55 - i * 0.11, 0.07, 0, Math.PI / 2);
  // 鐘と鐘の台
  for (const x of [6.9, 8.7]) b.stick('#8a5a34', [x, GY, 15.4], [7.8, 6.1, 15.4], 0.14, 6); b.box('#8a5a34', 7.8, 2.6, 15.4, 1.8, 0.2, 0.9);
  const bell = new Bag(); bell.taper('#f4c850', 0, -0.55, 0, 0.55, 0.75, 0.45, 16); bell.ball('#f4c850', 0, -0.18, 0, 0.26); bell.ring('#ffe49a', 0, -0.92, 0, 0.56, 0.07); bell.ball('#6a4a20', 0, -1.0, 0, 0.14);
  const bm = bell.mesh(); bm.position.set(7.8, 6.0, 15.4); group.add(bm);
  anim.push((t, w) => { const k = w.t < 6 ? 1 - w.t / 6 : 0.06; bm.rotation.x = Math.sin(t * 9) * 0.7 * k; });
  // 車庫のシャッター。玉が来ると巻き上がる
  const sh = new Bag(); for (let i = 0; i < 11; i++) sh.box(i % 2 ? '#e8e4dc' : '#c4c0c8', 0, -0.12 - i * 0.23, 0, 3.4, 0.21, 0.14);
  const shm = sh.mesh(); shm.position.set(12.5, 2.55, 14.02); group.add(shm);
  b.box('#d8402c', 12.5, 2.85, 14.02, 4.4, 0.55, 0.5); for (const x of [10.6, 14.4]) b.box('#d8402c', x, 1.3, 14.02, 0.4, 2.6, 0.4);
  anim.push((t, w) => { shm.scale.y = 1 - 0.93 * smooth(18.5, 15.8, w.ball.z) * (w.ball.x < 16 ? 1 : 0); });
  l.ball('#ff4838', 12.5, 3.35, 14.02, 0.24);
  group.add(b.mesh(), l.mesh(GLOW(), false));
}
function hill(kit, st) {
  const { group, anim } = kit, b = new Bag(), l = new Bag();
  // 丘の土台
  for (const [x, z, w, d, h] of [[13, -12.5, 9.6, 10.6, 3], [-6.5, -12, 5.4, 6.4, 2.6]]) { b.box('#8a6a58', x, (GY + h - 0.7) / 2, z, w - 0.8, h - 0.7 - GY, d - 0.8); for (let i = 0; i < 28; i++) { const a = R() * TAU; b.ball(pick(['#5a7a58', '#4a6a54', '#6a8a5a']), x + Math.cos(a) * w * 0.52, GY + rr(0, 1.3), z + Math.sin(a) * d * 0.52, rr(0.45, 0.9)); } }
  // パン屋と大きな煙突、粉の倉
  b.box('#e8c090', 12, 1.9, -21.5, 6, 9, 4.6); b.roof('#a83c38', 12, 6.4, -21.5, 6.4, 5, 2.2); for (const x of [10, 12, 14]) for (const y of [2.2, 4.6]) { b.box('#8a5a44', x, y, -19.17, 1.2, 1.4, 0.06); l.box('#ffb850', x, y, -19.12, 0.95, 1.15, 0.02); }
  b.box('#b86050', 14.2, 8.2, -22.4, 1.3, 4.6, 1.3); b.box('#d8d0c0', 14.2, 10.55, -22.4, 1.6, 0.25, 1.6);
  // 看板は丸いパンの絵
  b.cyl('#fff0d0', 10.2, 6.1, -19.1, 0.9, 0.12, 24, Math.PI / 2); b.ball('#d89040', 10.2, 6.05, -18.98, 0.6, 0.4, 0.16); for (const x of [-0.28, 0, 0.28]) b.box('#a86020', 10.2 + x, 6.18, -18.82, 0.09, 0.3, 0.05, 0, 0, -0.5);
  b.cyl('#c8b898', 6.2, 1.2, -19.6, 1.7, 7.6, 18); b.taper('#6a4670', 6.2, 5.6, -19.6, 1.95, 1.3, 0.12, 18); for (const y of [0.5, 2.5, 4.4]) b.ring('#7a6a58', 6.2, y, -19.6, 1.73, 0.08);
  for (let i = 0; i < 9; i++) { const x = rr(14.6, 16.6), z = rr(-9.8, -8.6); b.ball('#f4ecd8', x, 3.3 + R() * 0.2, z, 0.32, 0.36, 0.28); }
  for (const x of [9.4, 16.6]) { b.cyl('#343048', x, 4, -16.6, 0.07, 2, 6); l.ball('#ffd078', x, 5.1, -16.6, 0.17); }
  person(b, 16.2, 3, -13, { coat: '#fff4e0', hat: '#fff8ee', stripe: false, ry: -1.5, wave: true });
  person(b, 9.6, 3, -15.6, { ry: 0.8 }); person(b, 10.6, 3, -16.3, { ry: 0.3, wave: true });
  // ホースをつなぐ金具とポンプ車
  for (const [x, y, z] of [[8.6, 2.97, -12.1], [0.5, 2.8, -11], [-3.6, 2.62, -12]]) b.ring('#ffd060', x, y - 0.22, z, 1.34, 0.12, 0, Math.PI / 2);
  for (const [x, y, z] of [[6, 2.9, -13.7], [2, 2.8, -12.2], [-1.6, 2.6, -11.5]]) { b.cyl('#7a5a48', x, (y - 0.35 + GY) / 2, z, 0.18, y - 0.35 - GY, 8); b.box('#a87a50', x, y - 0.4, z, 0.5, 0.2, 2); }
  b.box('#d8402c', 3, GY + 0.9, -17, 3.2, 1.2, 1.6); b.box('#c8302a', 4.3, GY + 1.8, -17, 1, 0.9, 1.55); b.box('#8ac8e8', 4.82, GY + 1.95, -17, 0.05, 0.55, 1.2); b.cyl('#f4c850', 2.2, GY + 1.85, -17, 0.45, 0.8, 14);
  for (const x of [2, 4.2]) for (const z of [-17.85, -16.15]) wheel(b, x, GY + 0.45, z, 0.45, 'z');
  // 放水口。消火栓と水を出す筒
  for (const z of [-14.2, -9.8]) { b.cyl('#d8402c', -8, 3.0, z, 0.3, 0.8, 12).ball('#d8402c', -8, 3.45, z, 0.3, 0.22, 0.3).cyl('#f4c850', -8, 3.15, z, 0.14, 0.75, 8, Math.PI / 2).cyl('#f4c850', -8, 3.66, z, 0.09, 0.14, 6); }
  person(b, -8.4, 2.6, -11, { ry: -1.57 }); person(b, -8.4, 2.6, -13, { ry: -1.57, coat: '#3a68b8', wave: true });
  group.add(b.mesh(), l.mesh(GLOW(), false));
  // 放水の水のアーチ: 屋上の燃える倉へ
  water(kit, [2.4, -0.2, -17], [6.6, 5.4, -20], 2.4, { hit: true, n: 260, thick: 0.19, on: () => 1 });
  water(kit, [-4.6, 3.4, -15.4], [-11.6, 5.4, -20.6], 2.6, { hit: true, n: 360, thick: 0.2, on: () => 1 - smooth(0.7, 1, st.doused) });
}
function roofs(kit, st) {
  const { group } = kit, b = new Bag(), l = new Bag();
  // 放水で飛んだ先の屋上の建物
  for (const [x, z, w, d, h, c] of [[-17, -12, 9.6, 9.6, 5, '#587898'], [-38, -35, 5.6, 5.6, 9.58, '#8a5a70'], [-43.5, -35.5, 5, 2.8, 9.58, '#7a6890']]) {
    b.box(c, x, (GY + h - 0.7) / 2, z, w, h - 0.7 - GY, d);
    for (const y of [h - 2, h - 4.4, h - 6.8]) if (y > GY + 0.6) for (let q = -w / 2 + 0.9; q < w / 2 - 0.3; q += 1.6) { b.box('#f4e4c8', x + q, y, z + d / 2 + 0.03, 0.8, 1.2, 0.04); l.box(R() < 0.7 ? '#ffc060' : '#5a6898', x + q, y, z + d / 2 + 0.06, 0.62, 1, 0.02); }
    b.box('#f4e4c8', x, h - 0.82, z, w + 0.3, 0.24, d + 0.3);
  }
  // 屋上の貯水槽、洗濯物、手を振る人
  for (const [x, z] of [[-23.6, -15.5]]) { for (const s of [-0.5, 0.5]) for (const t of [-0.5, 0.5]) b.cyl('#4a3a3a', x + s, 4.6, z + t, 0.08, 1.6, 6); b.cyl('#b87a4a', x, 6.2, z, 0.85, 1.7, 16).taper('#6a4040', x, 7.35, z, 1.0, 0.6, 0.06, 16); for (const y of [5.7, 6.7]) b.ring('#3a2a2a', x, y, z, 0.87, 0.05); }
  for (const x of [-21.6, -13]) b.cyl('#d8d4cc', x, 5.8, -7.4, 0.05, 1.6, 6); b.box('#d8d4cc', -17.3, 6.5, -7.4, 8.6, 0.03, 0.03);
  for (let x = -21; x < -13.5; x += 1.1) b.box(pick(['#fff4e0', '#d8402c', '#4a90c8', '#f4c23a']), x, 6.2, -7.4, 0.6, rr(0.45, 0.7), 0.04);
  person(b, -12.6, 5, -8, { coat: '#7ab060', hat: '#5a3a2a', stripe: false, wave: true, ry: -0.6 }); person(b, -12.5, 5, -9.3, { coat: '#f4b060', hat: '#7a4a2a', stripe: false, s: 0.7, wave: true, ry: -1 });
  // 燃える倉(はしごの脇)
  for (const [x, z, h, c] of [[-13.5, -23, 5, '#a86050'], [-33, -23, 6.4, '#8a5860']]) { b.box(c, x, (GY + h) / 2, z, 4.2, h - GY, 4); b.box('#4a3040', x, h + 0.1, z, 4.5, 0.25, 4.3); for (let q = -1.2; q <= 1.3; q += 1.2) for (const y of [h - 1.3, h - 3.2]) l.box('#ff8a30', x + q, y, z + 2.02, 0.65, 0.9, 0.02); }
  // はしご車(下に停まる)と、はしごを支える骨組み
  b.box('#d8402c', -14.6, GY + 0.95, -15, 4.6, 1.2, 2, 0, Math.PI / 4); b.box('#f4f0e4', -14.6, GY + 1.2, -15, 4.66, 0.18, 2.06, 0, Math.PI / 4); b.box('#c8302a', -13, GY + 1.9, -13.4, 1.6, 1.1, 1.95, 0, Math.PI / 4);
  for (const [x, z] of [[-13, -15.2], [-14.8, -13.4], [-15, -17.2], [-16.8, -15.4]]) wheel(b, x, GY + 0.5, z, 0.5, 'x');
  b.cyl('#c8ccd8', -16.2, GY + 2, -16.6, 0.7, 1.2, 14);
  for (const [x, z] of [[-11.9, -13.6], [-13.2, -12.3], [-17.6, -16.4], [-15.6, -18.4]]) l.ball('#ff4838', x, GY + 1.7, z, 0.24);
  person(b, -11.6, GY, -16.4, { wave: true, ry: 0.8 }); person(b, -16.8, GY, -12.8, { coat: '#3a68b8', ry: 0.8 });
  const L2 = [[-16.2, GY + 2.4, -16.6], [-20.6, 5, -19], [-27, 6.85, -25.4], [-33, 8.65, -31.4]];
  for (const s of [-1, 1]) for (let i = 0; i < L2.length - 1; i++) {
    const a = L2[i], c = L2[i + 1], o = (p, dy = 0) => [p[0] + s * 0.8, p[1] + dy, p[2] - s * 0.8], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    b.stick('#e8ecf4', o(a, -0.35), o(c, -0.35), 0.1, 6); b.stick('#b8c0d4', o(a, -1.25), o(c, -1.25), 0.08, 5);
    for (const [p, q] of [[o(a, -1.25), o(m, -0.35)], [o(m, -0.35), o(c, -1.25)], [o(a, -0.35), o(a, -1.25)]]) b.stick('#c8d0e0', p, q, 0.045, 4);
  }
  for (const p of [[-21, 5.0, -19.5], [-27, 6.8, -25.4], [-33, 8.6, -31.4]]) l.ball('#ff4838', p[0] + 1, p[1] - 0.6, p[2] - 1, 0.16);
  // 屋根の上の風見と子猫
  b.cyl('#d8d4cc', -38.8, 10.8, -38.4, 0.07, 2.6, 6); b.box('#f4c850', -38.8, 12.1, -38.4, 1.4, 0.07, 0.07); b.box('#f4c850', -38.2, 12.1, -38.4, 0.35, 0.35, 0.04, 0, 0, Math.PI / 4);
  b.box('#b86050', -46.5, 9.9, -38, 0.8, 1.6, 0.8);
  // 流れの脇の燃える大きな倉
  for (const [x, z, h] of [[-46.5, -24.5, 5.2], [-59.5, -31, 6], [-44, -13.5, 0.8]]) { b.box('#96584e', x, (GY + h) / 2, z, 4.4, h - GY, 4.6); b.roof('#4a3048', x, h, z, 4.8, 5, 0.9); for (const q of [-1.2, 0, 1.2]) l.box('#ff8a30', x + q, h - 1.3, z + 2.32, 0.7, 1, 0.02); }
  // 流れを支える柱
  for (const [x, y, z] of [[-47.6, 9.5, -35.5], [-51.5, 8.6, -34], [-54, 7, -29], [-54, 5.2, -23.5], [-51, 3.6, -18.5], [-50, 2.3, -13.6]]) { for (const s of [-1.2, 1.2]) b.stick('#8a5a3a', [x + s, GY, z], [x + s * 0.7, y - 0.3, z], 0.14, 6); b.box('#8a5a3a', x, y - 0.4, z, 2.6, 0.22, 0.4); b.stick('#8a5a3a', [x - 1.2, GY, z], [x + 0.85, y - 1, z], 0.07, 4); }
  group.add(b.mesh(), l.mesh(GLOW(), false));
  // 子猫
  const cat = new Bag(); cat.ball('#f4a040', 0, 0.2, 0, 0.24, 0.2, 0.3); cat.ball('#f4a040', 0, 0.46, 0.2, 0.18); for (const s of [-0.11, 0.11]) { cat.taper('#f4a040', s, 0.64, 0.2, 0.07, 0.15, 0.05, 4); cat.ball('#20182a', s * 0.6, 0.49, 0.37, 0.028); } cat.stick('#f4a040', [0, 0.2, -0.26], [0.18, 0.6, -0.4], 0.05, 5);
  const cm = cat.mesh(); cm.position.set(-43.5, 9.58, -36.6); group.add(cm);
  kit.anim.push((t, w) => { const s = w.shobo?.kitten; cm.position.y = 9.58 + (s ? Math.abs(Math.sin((w.t - s) * 6)) * 0.5 * Math.exp(-(w.t - s) * 0.6) : 0); cm.rotation.y = 0.5 + Math.sin(t * 1.3) * 0.4; cm.scale.setScalar(1.25); });
}
// 樽。玉がはしごを登り切ると傾いて、水が流れに落ちる
function barrel(kit, st) {
  const { group, anim } = kit, b = new Bag(), o = new THREE.Group(), stand = new Bag();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.box(i % 2 ? '#c8864a' : '#b07038', Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3, 0.56, 2.6, 0.12, 0, -a + Math.PI / 2); }
  for (const y of [-0.9, 0.9]) b.ring('#4a3a40', 0, y, 0, 1.38, 0.1, Math.PI / 2, 0, 32); b.cyl('#62c4ec', 0, 1.05, 0, 1.24, 0.1, 24); b.cyl('#8a5a34', 0, -1.3, 0, 1.3, 0.14, 24);
  o.add(b.mesh()); o.scale.setScalar(1.25); o.position.set(-45.6, 12.4, -38.6); group.add(o);
  for (const x of [-47.2, -44]) { stand.stick('#8a5a3a', [x, GY, -39.6], [-45.6 + (x + 45.6) * 0.9, 12.4, -39.6], 0.16, 6); stand.stick('#8a5a3a', [x, GY, -37.4], [-45.6 + (x + 45.6) * 0.9, 9, -38.4], 0.12, 6); }
  stand.box('#6a4a3a', -45.6, 12.4, -39.6, 3.6, 0.2, 0.2); group.add(stand.mesh());
  anim.push(() => { o.rotation.z = st.tip * 1.15; o.rotation.x = st.tip * 0.5; });
  water(kit, [-46.8, 12.6, -37.6], [-48.2, 9.5, -35.4], 1.0, { n: 300, thick: 0.34, on: () => st.tip * (1 - smooth(0.9, 1, st.after)) });
  water(kit, [-47.4, 11.8, -36.6], [-46.5, 6.4, -24.5], 3.2, { hit: true, n: 700, thick: 0.34, on: () => st.tip * (1 - smooth(0.8, 1, st.after)) });
  water(kit, [-52.6, 9, -33], [-59.5, 7, -31], 2.6, { hit: true, n: 260, thick: 0.24, on: () => st.tip * (1 - smooth(0.8, 1, st.after)) });
  water(kit, [-52, 3.6, -18.5], [-44, 1.6, -13.5], 2.4, { hit: true, n: 260, thick: 0.22, on: () => st.tip * (1 - smooth(0.8, 1, st.after)) });
}
function plaza(kit, st) {
  const { group, anim } = kit, b = new Bag();
  b.box('#c8a080', -49.5, (GY + 1.3) / 2, -6, 11, 1.3 - GY, 10);
  for (const x of [-53.4, -51.2, -49, -46.8]) for (const y of [-1.4, 0.4]) { b.box('#f4e4c8', x, y, -0.96, 1, 1.2, 0.06); b.box('#ffc060', x, y, -0.92, 0.76, 0.96, 0.02); }
  for (const z of [-9, -6.4, -3.8]) for (const y of [-1.4, 0.4]) { b.box('#f4e4c8', -43.98, y, z, 0.06, 1.2, 1); b.box('#ffc060', -43.94, y, z, 0.02, 0.96, 0.76); }
  b.box('#f4e4c8', -49.5, 1.3, -6, 11.3, 0.22, 10.3);
  // パンの屋台
  for (const [x, z] of [[-46, -8.6], [-53, -2.6]]) { b.box('#b87a48', x, 2.35, z, 1.8, 0.75, 0.9); for (let i = 0; i < 8; i++) b.ball('#e8a848', x - 0.65 + (i % 4) * 0.43, 2.83, z - 0.18 + (i >> 2) * 0.36, 0.19, 0.14, 0.14); for (const s of [-0.85, 0.85]) b.cyl('#f4f0e4', x + s, 3.3, z - 0.4, 0.05, 1.3, 6); for (let i = 0; i < 6; i++) b.box(i % 2 ? '#fff4e0' : '#e8604a', x - 0.78 + i * 0.31, 4.0, z - 0.1, 0.31, 0.07, 1.1, 0.3); }
  // 町の人と隊員
  const folk = [[-45, -5.5], [-45.2, -3.8], [-44.6, -2.2], [-54.4, -6.6], [-54.2, -8.6], [-47, -1.4], [-49, -1.3], [-53, -9.8], [-45.4, -9.8]];
  folk.forEach(([x, z], i) => person(b, x, 1.98, z, { coat: pick(['#e8604a', '#4a90c8', '#f4c23a', '#7ab060', '#b85ac0', '#d8402c']), hat: i % 3 ? '#8a5a34' : '#f4c23a', stripe: i % 3 === 0, s: i % 4 === 1 ? 0.75 : 1, wave: true, ry: Math.atan2(-50 - x, -6 - z) }));
  // 旗の列
  for (const z of [-10.6, -1.4]) { for (const x of [-54.8, -44.2]) b.cyl('#8a6a5a', x, 3.8, z, 0.08, 3.6, 6); for (let i = 0; i < 18; i++) { const x = -54.5 + i * 0.6, y = 5.4 - Math.sin(i / 17 * Math.PI) * 0.6; b.add(CYL(3, 0.02), pick(['#e8503e', '#ffd23a', '#4a90c8', '#fff4e0']), x, y - 0.18, z, Math.PI, 0, 0, 0.2, 0.38, 0.04); b.box('#4a3a40', x, y, z, 0.62, 0.02, 0.02); } }
  group.add(b.mesh());
  // 朝の虹
  const rb = new THREE.Group();
  ['#ff6a6a', '#ffa850', '#ffe060', '#78e080', '#60c8ff', '#8a8aff', '#c880ff'].forEach((c, i) => { const m = fx(new THREE.Mesh(new THREE.TorusGeometry(9 - i * 0.32, 0.15, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false }))); rb.add(m); });
  rb.position.set(-55, 1, -16); rb.rotation.y = Math.PI / 4; group.add(rb);
  anim.push(() => { const k = smooth(0.35, 0.9, st.after) * 0.55; rb.children.forEach((m) => { m.material.opacity = k; }); rb.visible = k > 0.01; });
  water(kit, [-56.4, 2.2, -1], [-50, 7.2, -13], 2.2, { n: 200, thick: 0.13, on: () => smooth(0.3, 0.8, st.after) });
}
function secrets(kit) {
  const { group, anim } = kit;
  const peng = new Bag(); peng.ball('#27304a', 0, 0.36, 0, 0.24, 0.34, 0.22); peng.ball('#fff8ee', 0, 0.32, 0.12, 0.17, 0.26, 0.12); peng.ball('#27304a', 0, 0.74, 0, 0.18); peng.ball('#ffb030', 0, 0.72, 0.19, 0.07, 0.05, 0.09); for (const s of [-0.07, 0.07]) peng.ball('#fff', s, 0.79, 0.15, 0.035); peng.ball('#d8402c', 0, 0.9, 0, 0.2, 0.12, 0.2); peng.cyl('#d8402c', 0, 0.86, 0, 0.25, 0.03, 12);
  const mouse = new Bag(); mouse.ball('#b8b0c0', 0, 0.16, 0, 0.16, 0.15, 0.24); mouse.ball('#b8b0c0', 0, 0.28, 0.2, 0.13); for (const s of [-0.1, 0.1]) mouse.ball('#f0a0b0', s, 0.4, 0.18, 0.08, 0.08, 0.03); mouse.ball('#e8a848', 0, 0.44, 0.0, 0.22, 0.13, 0.15);
  const owl = new Bag(); owl.ball('#a8784c', 0, 0.3, 0, 0.26, 0.3, 0.22); for (const s of [-0.1, 0.1]) { owl.ball('#fff4c0', s, 0.4, 0.18, 0.09); owl.ball('#20182a', s, 0.4, 0.26, 0.04); owl.taper('#8a5a34', s * 1.4, 0.62, 0, 0.07, 0.15, 0.05, 4); } owl.ball('#ffb030', 0, 0.3, 0.22, 0.05);
  const list = [['penguin', peng, 14.7, 0, 16.2, -0.9, 1.1], ['mouse', mouse, 16, 3, -14.8, -1.2, 1.2], ['owl', owl, -38.8, 12.15, -38.4, 0.7, 1.3]];
  for (const [id, bag, x, y, z, ry, s] of list) {
    const o = bag.mesh(); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); group.add(o);
    anim.push((t, w) => { const at = w.shobo?.[id], a = at ? w.t - at : 99; o.position.y = y + (a < 3 ? Math.abs(Math.sin(a * 8)) * 0.6 * (1 - a / 3) : Math.sin(t * 2 + x) * 0.015); o.rotation.y = ry + (a < 3 ? a * 6 : Math.sin(t * 0.8 + x) * 0.25); });
  }
}
function heli(kit, st) {
  const { group, anim } = kit, b = new Bag(), o = new THREE.Group(), rotor = new Bag(), l = new Bag();
  b.ball('#d8302a', 0, 0, 0, 1.3, 0.85, 0.85, 2); b.ball('#9ad8f0', 0.75, 0.12, 0, 0.68, 0.56, 0.7, 2); b.box('#f4f0e4', -0.2, -0.2, 0, 1.6, 0.16, 1.72);
  b.stick('#d8302a', [-0.9, 0.15, 0], [-3, 0.35, 0], 0.32, 8, 0.4); b.box('#f4f0e4', -3, 0.75, 0, 0.45, 0.8, 0.1); b.cyl('#343048', 0, 0.9, 0, 0.12, 0.4, 8);
  for (const s of [-0.7, 0.7]) { b.box('#c8ccd8', 0, -1.15, s, 2.2, 0.1, 0.12); for (const x of [-0.6, 0.6]) b.stick('#c8ccd8', [x, -1.12, s], [x * 0.8, -0.6, s * 0.6], 0.06); }
  b.stick('#e8d8a8', [0, -0.8, 0], [0, -2.4, 0], 0.025, 4); b.taper('#f4c23a', 0, -2.75, 0, 0.42, 0.7, 1.35, 12);
  for (const a of [0, Math.PI / 2]) rotor.box('#e8ecf8', 0, 0, 0, 4.8, 0.04, 0.2, 0, a);
  l.ball('#ff5040', -3.1, 1.2, 0, 0.14); l.ball('#fff0b0', 1.35, -0.25, 0, 0.16);
  const r = rotor.mesh(M0(), false); r.position.y = 1.15; o.add(b.mesh(), r, l.mesh(GLOW(), false)); group.add(o);
  const beam = fx(new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); beam.position.set(0.6, -5.2, 0); o.add(beam);
  anim.push((t) => { const a = t * 0.35; o.position.set(-27 + Math.cos(a) * 3, 13.8 + Math.sin(t * 1.7) * 0.2, -37 + Math.sin(a) * 3); o.rotation.y = -a - Math.PI / 2; r.rotation.y = t * 22; beam.visible = st.after < 0.5; });
  // はしご車と町からの放水
  water(kit, [-17.4, 0.2, -18.4], [-31.5, 7, -23], 3.6, { hit: true, n: 520, thick: 0.26, on: () => 1 - smooth(0.6, 1, st.doused) });
  water(kit, [-9.5, -1.6, -18], [-13.2, 5.4, -22.6], 2.2, { hit: true, n: 220, thick: 0.2, on: () => 1 - smooth(0.6, 1, st.doused) });
}
/* ---- 夜明けの空 ---- */
function dawn(kit, st) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float k;varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(1.,.72,.45),vec3(.96,.55,.6),smoothstep(-.75,-.45,h));c=mix(c,vec3(.46,.6,.9),smoothstep(-.45,.05,h));float s=max(0.,dot(p,normalize(vec3(-.8,-.42,-.45))));c+=vec3(1.,.85,.5)*(pow(s,60.)+pow(s,8.)*.35);gl_FragColor=vec4(c,k);}' });
  const o = fx(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), m)); o.renderOrder = -10; o.frustumCulled = false; kit.group.add(o);
  kit.anim.push((t, w) => { m.uniforms.k.value = smooth(0.1, 0.8, st.after); o.visible = st.after > 0.1; o.position.set(w.ball.x, w.ball.y, w.ball.z); });
}

/* ---- 動くもの ---- */
function movers(m, kit) {
  const g = new THREE.Group(), { anim, base: group } = kit, b = new Bag(), l = new Bag();
  if (m.skin === 'truck') {
    // 荷台が道。運転席は進む向き(-z)
    b.box('#d8dce4', 0, -0.08, 0, m.hw * 2, 0.16, m.hd * 2); for (let z = -1; z <= 1.01; z += 0.34) b.box('#a8aebc', 0, 0.004, z, m.hw * 1.6, 0.008, 0.08);
    b.box('#d8302a', 0, -0.78, 0.15, 2.5, 1.25, 3); b.box('#f4f0e4', 0, -0.78, 0.15, 2.54, 0.16, 3.04);
    for (const s of [-1.28, 1.28]) { for (const z of [-0.7, 0.2, 1.1]) { b.box('#b82824', s, -1.05, z, 0.04, 0.55, 0.75); b.box('#f4c850', s * 1.01, -0.98, z, 0.02, 0.06, 0.3); } b.box('#c8ccd8', s * 0.94, -0.42, 0.2, 0.08, 0.08, 2.8); }
    b.box('#d8302a', 0, -0.85, -2.05, 2.4, 1.3, 1.35); b.box('#c8282a', 0, -0.14, -2.1, 2.2, 0.14, 1.1); b.box('#9ad8f0', 0, -0.62, -2.74, 2.0, 0.55, 0.05); for (const s of [-1.21, 1.21]) b.box('#9ad8f0', s, -0.62, -2.05, 0.03, 0.55, 0.85);
    b.box('#c8ccd8', 0, -1.55, -2.78, 2.55, 0.25, 0.18); for (const s of [-0.85, 0.85]) l.ball('#fff0b0', s, -1.15, -2.76, 0.17);
    for (const x of [-1.18, 1.18]) for (const z of [-2.1, 0.1, 1.35]) wheel(b, x, -1.7, z, 0.52, 'x', 0.34);
    for (const s of [-0.75, 0.75]) l.ball('#ff4030', s, 0.06, -2.3, 0.14); l.ball('#ff4030', -1.3, -0.3, 1.6, 0.12); l.ball('#ff4030', 1.3, -0.3, 1.6, 0.12);
    person(b, -0.5, -1.38, -2.4, { s: 0.75, wave: true }); person(b, 1.0, -1.45, 1.95, { s: 0.8 });
    g.add(b.mesh(), l.mesh(GLOW(), false));
    const beam = fx(new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.4, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe8a0', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); beam.rotation.x = Math.PI / 2; beam.position.set(0, -1.2, -4.5); g.add(beam);
    // 開いた側の扉は下がる
    for (const [side, z] of [['n', -1], ['s', 1]]) { const q = new Bag(); q.box('#f4c850', 0, 0.3, 0, m.hw * 2, 0.09, 0.09); for (let i = 0; i <= 4; i++) q.box('#f4c850', -m.hw + i * m.hw / 2, 0.15, 0, 0.07, 0.3, 0.07); const o = q.mesh(); o.position.z = z * (m.hd - 0.05); g.add(o); let k = 1, last = 0; anim.push((t) => { const dt = Math.min(0.05, Math.max(0, t - last)); last = t; k += ((m.open.includes(side) ? 0.05 : 1) - k) * Math.min(1, dt * 10); o.scale.y = k; }); }
    for (const x of [-1, 1]) { const q = new Bag(); q.box('#f4c850', 0, 0.3, 0, 0.09, 0.09, m.hd * 2); for (let i = 0; i <= 4; i++) q.box('#f4c850', 0, 0.15, -m.hd + i * m.hd / 2, 0.07, 0.3, 0.07); const o = q.mesh(); o.position.x = x * (m.hw - 0.05); g.add(o); }
    const siren = new THREE.PointLight('#ff2818', 22, 11, 1.6); g.add(siren);
    const sweep = new THREE.Group(); sweep.position.set(0, 0.1, -2.3); g.add(sweep);
    for (const s of [-1, 1]) { const c = fx(new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ff3020', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); c.rotation.z = s * Math.PI / 2; c.position.x = s * 1.8; sweep.add(c); }
    anim.push((t) => { const a = t * 4.2; sweep.rotation.y = a; siren.position.set(Math.cos(a) * 2.6, 0.9, -0.5 - Math.sin(a) * 2.6); });
    g.position.set(m.px, m.py, m.pz); anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
  }
  if (m.skin === 'nozzle') {
    // 金の輪の上でボタンを押すと、足元から水が噴き上げる
    b.ring('#ffd050', 0, 0.02, 0, m.r * 0.92, 0.07, Math.PI / 2, 0, 40); b.ring('#fff0b0', 0, 0.015, 0, m.r * 0.5, 0.04);
    for (let i = 0; i < 3; i++) for (const s of [-0.22, 0.22]) b.box('#ffd050', -0.35 + i * 0.3, 0.015, s * 0.7, 0.42, 0.012, 0.09, 0, s > 0 ? 0.7 : -0.7);
    b.stick('#c8ccd8', [1.5, 0, 0], [0.75, 0.55, 0], 0.22, 10, 0.55); b.stick('#f4c850', [0.85, 0.48, 0], [0.62, 0.65, 0], 0.17, 10, 0.8);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z);
    water(kit, [m.x + 0.6, m.y + 0.2, m.z], [m.x - 9, m.y + 2.6, m.z - 0.2], 3.4, { n: 520, thick: 0.3, on: () => { const a = kit.world.t - (m.hit || -99); return m.hit > 0 && a < 2.6 ? smooth(0, 0.12, a) * (1 - smooth(1.8, 2.6, a)) : 0; } });
    water(kit, [m.x + 0.6, m.y + 0.66, m.z], [m.x - 1.2, m.y + 0.1, m.z], 0.55, { n: 70, thick: 0.08 });
    const h = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.04, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffe080', transparent: true, depthWrite: false }))); h.rotation.x = Math.PI / 2; g.add(h);
    anim.push((t) => { const p = (t * 0.9) % 1; h.position.y = p * 1.1; h.scale.setScalar(1 - p * 0.35); h.material.opacity = (1 - p) * 0.8; });
    return g;
  }
  if (m.skin === 'bucket') {
    const o = new THREE.Group();
    b.stick('#d8c8a0', [0, 0, 0], [0, -m.len + 0.3, 0], 0.035, 6); b.taper('#d8402c', 0, -m.len, 0, 0.26, 0.52, 1.35, 14); b.ring('#f4f0e4', 0, -m.len + 0.27, 0, 0.35, 0.04); b.cyl('#62c4ec', 0, -m.len + 0.24, 0, 0.31, 0.04, 14);
    o.add(b.mesh()); g.add(o); g.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.z = m.th; o.rotation.y = 0; });
    const post = new Bag(); post.stick('#c8ccd8', [m.x + 1.9, m.y - 4, m.z - 1.9], [m.x + 1.9, m.y + 0.2, m.z - 1.9], 0.09, 6); post.stick('#c8ccd8', [m.x + 1.9, m.y + 0.1, m.z - 1.9], [m.x - 0.3, m.y + 0.1, m.z + 0.3], 0.08, 6); group.add(post.mesh());
    return g;
  }
  if (m.skin === 'sack') {
    b.ball('#e8d8b8', 0, 0.26, 0, m.r * 0.95, 0.36, m.r * 0.95, 2); b.ball('#f4ecd8', 0, 0.52, 0, m.r * 0.6, 0.18, m.r * 0.6, 2); b.ring('#a86a40', 0, 0.56, 0, 0.2, 0.05); b.ball('#d89040', 0, 0.27, m.r * 0.93, 0.18, 0.11, 0.05);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z); anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.scale.set(1 + k, 1 - k, 1 + k); }); return g;
  }
  return null;
}

/* ---- 時間の流れ: 真夜中 → 出動 → 火の夜 → 星 → 夜明け ---- */
const LOOK = [
  { sun: '#a8c0ff', p: 1.6, haze: '#1a2450', up: '#8aa0e8', fill: 0.9 },
  { sun: '#c0c8ff', p: 1.7, haze: '#243268', up: '#90a8f0', fill: 0.95 },
  { sun: '#ffc098', p: 1.7, haze: '#4a2a52', up: '#c890b8', fill: 0.95 },
  { sun: '#b8d0ff', p: 1.8, haze: '#12183c', up: '#88a0f0', fill: 1.0 },
  { sun: '#ffd8a8', p: 2.6, haze: '#e8a8a0', up: '#c8d8ff', fill: 1.3 },
];
let ST = null;
const newState = () => ({ tip: 0, doused: 0, after: 0, phase: 0, last: 0, walls: [] });

export default {
  ground: GY,
  dust: [-0.2, 0.05, '#ffd0a0'],
  floor: { main: ['#ffd8c0', '#f0c8b0'], parlor: ['#e8a870', '#d89860'], station: ['#b8bcd8', '#a8accc'], court: ['#e8b898', '#dcaa8c'], fair: ['#f0b898', '#e4aa8c'], slide: ['#a8d8f0', '#98c8e4'], sweets: ['#e88870', '#dc7c66'] },
  rail: { color: '#e8b848', metalness: 0.65, roughness: 0.32 },
  trim: { color: '#ffe0a0', roughness: 0.3, metalness: 0.4 },
  skirt: (w) => (w.cell.mat === 'parlor' ? 0.5 : 0.7),
  thick: 0.22,
  foe: null,
  mat(name) {
    const water = name === 'flume', t = tile(name === 'main' || name === 'tower' ? 'wall' : name);
    const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: water ? 0.12 : name === 'ladder' ? 0.3 : 0.7, metalness: name === 'ladder' ? 0.3 : water ? 0.2 : 0 });
    if (water) { const f = t.clone(); f.wrapS = f.wrapT = THREE.RepeatWrapping; f.needsUpdate = true; m.map = f; m.emissive = C('#2a70a8'); m.emissiveIntensity = 0.45; this.flow = f; }
    else { m.emissive = C('#ffffff'); m.emissiveMap = t; m.emissiveIntensity = 0.06; }
    return m;
  },
  side(name) { return new THREE.MeshStandardMaterial({ color: SIDE[name] || SIDE.main, roughness: 0.6, side: THREE.DoubleSide }); },
  paint(s, u) {
    if (s.skin === 'pole') return u > 0.96 || u < 0.04 ? '#fff0c0' : '#ffffff';
    if (s.skin === 'ladder') return '#ffffff';
    if (s.skin === 'flume') return u < 0.04 ? '#e8d0a0' : '#ffffff';
    return '#ffffff';
  },
  mover: movers,
  check(c, i, kit) {
    const g = new THREE.Group(), b = new Bag(), lamps = [];
    for (const [x, z] of [[c.x + 0.14, c.z + 0.14], [c.x + c.w - 0.14, c.z + 0.14], [c.x + 0.14, c.z + c.d - 0.14], [c.x + c.w - 0.14, c.z + c.d - 0.14]]) { b.cyl('#4a3a48', x, c.h + 0.09, z, 0.08, 0.18, 8); lamps.push([x, z]); }
    const l = new Bag(); for (const [x, z] of lamps) l.ball('#ffffff', x, c.h + 0.24, z, 0.09);
    const lm = new THREE.MeshBasicMaterial({ color: '#7a4038' });
    g.add(b.mesh(), l.mesh(lm, false)); kit.anim.push((t, w) => { lm.color.set(w.checkIndex >= i ? '#ffd860' : '#7a4038'); });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), b = new Bag(), l = new Bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.box((i + j) % 2 ? '#fff4e0' : '#e8604a', G.x + 0.5 + i, G.h + 0.008, G.z + 0.5 + j, 0.96, 0.012, 0.96);
    // ホースの輪をくぐる門と、大きなパン
    for (const s of [-2.3, 2.3]) b.cyl('#d8402c', cx + s, G.h + 1.2, G.z - 0.1, 0.18, 2.4, 12);
    b.add(new THREE.TorusGeometry(2.3, 0.17, 8, 40, Math.PI), '#f0dca8', cx, G.h + 2.4, G.z - 0.1); b.ball('#e8a848', cx, G.h + 4.85, G.z - 0.1, 0.75, 0.48, 0.45, 2); for (const s of [-0.3, 0, 0.3]) b.box('#b86c28', cx + s, G.h + 5.15, G.z + 0.22, 0.1, 0.4, 0.1, -0.5, 0, -0.5);
    for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; l.ball('#ffd860', cx - Math.cos(a) * 2.3, G.h + 2.4 + Math.sin(a) * 2.3, G.z + 0.12, 0.11); }
    g.add(b.mesh(), l.mesh(GLOW(), false)); return g;
  },
  sky(g, W, H, r, glow, disc) {
    for (let i = 0; i < 700; i++) { const y = r() * H * 0.7; g.fillStyle = `rgba(255,${230 + r() * 25 | 0},${200 + r() * 55 | 0},${0.25 + r() * 0.7})`; g.beginPath(); g.arc(r() * W, y, r() < 0.04 ? 3 : 0.6 + r() * 1.1, 0, TAU); g.fill(); }
    glow(W * 0.76, H * 0.17, 300, '190,200,255', 0.45); disc(W * 0.76, H * 0.17, 56, '#fff4d8'); disc(W * 0.782, H * 0.158, 48, '#d8d4e8');
    glow(W * 0.2, H * 0.82, 520, '255,120,60', 0.4);
    for (let n = 0; n < 3; n++) {
      const base = H * (0.62 + n * 0.12); g.fillStyle = ['#2c2a5c', '#211f48', '#161534'][n];
      for (let x = -20; x < W;) { const w = 30 + r() * 80, h = 30 + r() * 120; g.fillStyle = ['#2c2a5c', '#211f48', '#161534'][n]; g.fillRect(x, base - h, w, H); if (r() < 0.4) { g.beginPath(); g.moveTo(x, base - h); g.lineTo(x + w / 2, base - h - 30); g.lineTo(x + w, base - h); g.fill(); } for (let i = 0; i < 5; i++) if (r() < 0.6) { g.fillStyle = 'rgba(255,190,100,.7)'; g.fillRect(x + 6 + r() * (w - 14), base - h + 8 + r() * h * 0.8, 5, 7); } x += w + r() * 12; }
    }
  },
  build(kit) {
    const st = (ST = newState());
    const day = groundTex(false), night = groundTex(true);
    st.ground = new THREE.MeshStandardMaterial({ map: day, emissive: '#ffffff', emissiveMap: night, emissiveIntensity: 0.9, roughness: 0.85 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(G0.s, G0.s), st.ground); floor.rotation.x = -Math.PI / 2; floor.position.set(G0.x + G0.s / 2, GY - 0.02, G0.z + G0.s / 2); floor.receiveShadow = true; kit.group.add(floor);
    town(kit, st); station(kit, st); hill(kit, st); roofs(kit, st); barrel(kit, st); plaza(kit, st); secrets(kit); heli(kit, st); dawn(kit, st);
    fire(kit, st, [[6.2, 6.1, -19.6, 0.9, 0.6], [14.2, 10.7, -22.4, 0.9, 0.8], [-13.5, 5.2, -23, 1.2, 0.3], [-33, 6.6, -23, 1.25, 0.2], [-46.5, 5.9, -24.5, 1.4, 0], [-59.5, 6.8, -31, 1.3, 0.1], [-44, 1.6, -13.5, 0.85, 0.4]]);
    const self = this;
    kit.anim.push((t, w) => {
      const b = w.ball, over = w.checkIndex >= 4 && (b.x < -40.5 || b.z > -20 && b.x < -40);
      // 樽は一度傾いたら戻らない。やり直したら戻る
      if (w.checkIndex < 4 || st.at > w.t) st.at = undefined; else if (over) st.at ??= w.t;
      const age = st.at === undefined ? 0 : w.t - st.at;
      st.tip = clamp01(age / 1.1); st.doused = clamp01((age - 0.6) / 5); st.after = clamp01((age - 0.6) / 8);
      if (self.flow) self.flow.offset.x = -(t * 1.4) % 1;
    });
  },
  mood(t, w, env) {
    const st = ST; if (!st) return;
    const want = st.after > 0 ? 3 + Math.min(1, st.after * 1.25) : [0, 0, 1.3, 2, 2.3, 3][Math.max(0, Math.min(5, w.checkIndex + 1))];
    const dt = Math.abs(w.t - st.last) > 0.5 ? 99 : Math.max(0, w.t - st.last); st.last = w.t;
    st.phase += (want - st.phase) * (1 - Math.exp(-0.8 * dt));
    const p = st.phase, i = Math.min(LOOK.length - 2, Math.floor(p)), f = p - i, A = LOOK[i], B = LOOK[i + 1], num = (k) => A[k] + (B[k] - A[k]) * f;
    const col = (k, out) => out.set(A[k]).lerp(st.tmp.set(B[k]), f);
    st.tmp ||= new THREE.Color();
    col('sun', env.sun.color); env.sun.intensity = num('p'); col('haze', env.haze.color); col('up', env.fill.color); env.fill.groundColor.copy(env.haze.color).multiplyScalar(0.7); env.fill.intensity = num('fill');
    const day = smooth(0.1, 0.85, st.after), flick = Math.sin(t * 11) * 0.05 + Math.sin(t * 17) * 0.03, heat = Math.max(0, 1 - Math.abs(p - 2)) * (1 - st.doused);
    env.rim.color.set('#ff8a40').lerp(st.tmp.set('#ffc0c8'), day); env.rim.intensity = 0.8 + heat * (0.8 + flick * 4) + day * 0.4;
    st.ground.emissiveIntensity = 0.9 * (1 - day);
    for (const m of st.walls) m.emissiveIntensity = 1.3 * (1 - day * 0.85);
    env.scene.environmentIntensity = 0.4 + day * 0.9;
    env.bloom.strength = 0.55 - day * 0.3;
    env.haze.near = 16 - 9 * day; env.haze.far = 82 - 26 * day;
    env.sun.intensity += day * 1.4; env.fill.intensity += day * 1.3; env.fill.groundColor.lerp(st.tmp.set('#ffc890'), day);
    const cam = env.camera;
    if (!cam) return;
    // はしごを登るほど引いて、町と水のアーチを見下ろす。樽の水と虹も大きく引いて見せる
    const b = w.ball, climb = b.x < -20 && b.x > -41 && b.y > 4 ? smooth(-20, -30, b.x) : 0;
    const pour = smooth(0, 0.1, st.tip) * (1 - smooth(0.25, 0.5, st.after)), end = smooth(0.7, 1, st.after);
    const want2 = Math.max(climb, pour, end * 0.7);
    const car = w.movers.find((m) => m.skin === 'truck'), riding = car && car.s < 0.99 && Math.abs(b.x - car.px) < 1.7 && Math.abs(b.z - car.pz) < 2.2 ? 1 : 0;
    st.ride = st.ride === undefined || dt > 1 ? riding : st.ride + (riding - st.ride) * (1 - Math.exp(-2 * dt));
    st.zoom = st.zoom === undefined || dt > 1 ? want2 : st.zoom + (want2 - st.zoom) * (1 - Math.exp(-1.6 * dt));
    const k = st.zoom, base = 25 * Math.max(1, Math.min(1.45, 0.95 / cam.aspect));
    const down = st.climb === undefined || dt > 1 ? climb : st.climb + (climb - st.climb) * (1 - Math.exp(-1.6 * dt)); st.climb = down;
    const q = st.ride;
    cam.position.set(1, 0.98 - 0.4 * q, 1).setLength(base * (1 + 0.34 * k) * (1 - 0.47 * q)); cam.lookAt(2.6 * down, -2.5 * k - 2 * down - 0.7 * q, 2.6 * down - 0.6 * q);
    cam.fov = 30 + 8 * k; cam.far = 420; cam.updateProjectionMatrix();
    env.haze.near += 20 * k - 9 * st.ride; env.haze.far += 50 * k - 9 * st.ride;
  },
  react(e, api) {
    if (e.type !== 'secret') return false;
    const b = api.world.ball; api.burst?.({ x: b.x, y: b.y + 0.8, z: b.z }, 24, 3, ['#ffd84a', '#ff8ab0', '#8ad0ff'], 1, 1.2, 6);
    api.sound?.event?.(e);
    return true;
  },
};
