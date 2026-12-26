// 街の一日の見た目。朝の車庫 → 通り → 工事現場の鉄骨 → 昼の広場 → はしご車 → 夕方の空港 → 夜景。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h), GY = -2.6;
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const R = rng(2012), rr = (a, b) => a + R() * (b - a), pickc = (l) => l[Math.floor(R() * l.length)];
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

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
const M0 = () => once('m0', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, flatShading: true }));
const GLOW = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true }));
class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 10, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  taper(c, x, y, z, r, h, top, n = 10, rx, ry, rz) { return this.add(CYL(n, top), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, ry = 0, d = 1) { return this.add(BALL(d), c, x, y, z, 0, ry, 0, r, sy, sz); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  roof(c, x, y, z, w, d, h, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    this.list.push(piece(g, c, x, y, z, 0, ry)); g.dispose(); return this;
  }
  // 角を丸めた車体。横から見た形を押し出す
  body(c, x, y, z, len, h, wide, round = 0.3, ry = 0, nose = 0) {
    const s = new THREE.Shape(), l = len / 2, r = Math.min(round, h * 0.45);
    s.moveTo(-l + r, 0); s.lineTo(l - r, 0); s.quadraticCurveTo(l, 0, l, r); s.lineTo(l - nose, h - r); s.quadraticCurveTo(l - nose, h, l - nose - r, h);
    s.lineTo(-l + r, h); s.quadraticCurveTo(-l, h, -l, h - r); s.lineTo(-l, r); s.quadraticCurveTo(-l, 0, -l + r, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: wide, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -wide / 2);
    this.list.push(piece(g, c, x, y, z, 0, ry)); g.dispose(); return this;
  }
  mesh(m = M0(), shadow = true) {
    const o = new THREE.Mesh(mergeGeometries(this.list), m); o.castShadow = o.receiveShadow = shadow; return o;
  }
}
function wheel(b, x, y, z, r, axis = 'z', w = 0.26) {
  const rx = axis === 'z' ? Math.PI / 2 : 0, rz = axis === 'x' ? Math.PI / 2 : 0;
  b.cyl('#23222c', x, y, z, r, w, 14, rx, 0, rz); b.cyl('#d8d4cc', x, y, z, r * 0.45, w + 0.03, 8, rx, 0, rz);
}
function person(b, x, y, z, shirt, hat = '#f4c23a', ry = 0, s = 1, wave = false) {
  const skin = pickc(['#e8b890', '#b07850', '#d49c70']), k = (dx, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s];
  for (const q of [-0.09, 0.09]) { const [px, pz] = k(q, 0); b.cyl('#33405a', px, y + 0.17 * s, pz, 0.065 * s, 0.34 * s, 6); }
  b.taper(shirt, x, y + 0.54 * s, z, 0.19 * s, 0.44 * s, 0.75, 8);
  for (const q of [-0.22, 0.22]) { const up = wave && q > 0, [px, pz] = k(q, 0.02); b.cyl(shirt, px, y + (up ? 0.82 : 0.55) * s, pz, 0.045 * s, 0.34 * s, 5, 0, ry, q > 0 ? (up ? -0.5 : 0.3) : -0.3); }
  b.ball(skin, x, y + 0.9 * s, z, 0.15 * s);
  b.ball(hat, x, y + 1.0 * s, z, 0.165 * s, 0.11 * s, 0.165 * s); b.cyl(hat, x, y + 0.98 * s, z, 0.2 * s, 0.025 * s, 10);
}
function tree(b, x, y, z, s = 1) {
  const g = pickc([['#3f8a46', '#5aa84e', '#7cc258'], ['#2f7a58', '#409468', '#62ac72'], ['#b8802e', '#d89a38', '#f0b848']]);
  b.stick('#6a4a32', [x, y, z], [x, y + 0.9 * s, z], 0.1 * s, 5, 0.8);
  b.ball(g[0], x, y + 1.15 * s, z, 0.6 * s, 0.5 * s, 0.6 * s, R()); b.ball(g[1], x + 0.25 * s, y + 1.45 * s, z - 0.1 * s, 0.42 * s); b.ball(g[2], x - 0.2 * s, y + 1.55 * s, z + 0.15 * s, 0.3 * s);
}
function car(b, x, y, z, color, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  b.body(color, x, y + 0.2, z, 1.5, 0.45, 0.76, 0.2, ry); const [px, pz] = at(-0.1, 0); b.body('#f4f0e6', px, y + 0.62, pz, 0.85, 0.38, 0.7, 0.18, ry, 0.12); b.box('#4a6a8a', px, y + 0.82, pz, 0.6, 0.2, 0.73, 0, ry);
  for (const dx of [-0.48, 0.48]) for (const dz of [-0.38, 0.38]) { const [wx, wz] = at(dx, dz); b.cyl('#23222c', wx, y + 0.2, wz, 0.2, 0.16, 10, Math.PI / 2, ry); }
}

/* ---- 窓の並ぶ壁。模様は 4×4 で繰り返し、夜は灯りの絵が光る ---- */
function wallTex(seed, kind = 'win') {
  const draw = (lit) => canvasTex(256, (g, n) => {
    const r = rng(seed * 13 + 5);
    g.fillStyle = lit ? '#000' : '#f4f1ea'; g.fillRect(0, 0, n, n);
    if (!lit) for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,70,60,${r() * 0.12})`; g.fillRect(r() * n, r() * n, 6 + r() * 14, 3); }
    const cols = kind === 'shop' ? 3 : 4, rows = 3, cw = n / cols, rh = n / rows;
    for (let j = 0; j < rows; j++) {
      if (!lit) { g.fillStyle = 'rgba(70,50,60,.28)'; g.fillRect(0, j * rh, n, 6); }
      for (let i = 0; i < cols; i++) {
        const x = i * cw + cw * 0.22, y = j * rh + rh * 0.24, w = cw * (kind === 'shop' ? 0.66 : 0.56), h = rh * 0.54, on = r() < (kind === 'shop' ? 0.85 : 0.62);
        if (lit) { if (on) { g.fillStyle = r() < 0.7 ? '#ffca6a' : r() < 0.5 ? '#fff2c0' : '#ff9a58'; g.fillRect(x, y, w, h); } continue; }
        g.fillStyle = '#fff'; g.fillRect(x - 3, y - 3, w + 6, h + 9);
        g.fillStyle = r() < 0.5 ? '#3f5a78' : '#56708c'; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w * 0.4, h * 0.45);
        g.fillStyle = '#fff'; g.fillRect(x + w / 2 - 1.5, y, 3, h);
      }
    }
  });
  return { map: draw(false), lit: draw(true) };
}
const wallMat = (seed, o, kind) => { const t = wallTex(seed, kind); return new THREE.MeshStandardMaterial({ map: t.map, emissive: '#ffffff', emissiveMap: t.lit, emissiveIntensity: 0, roughness: 0.82, ...o }); };
// 側面4枚。模様の大きさがそろうように uv を長さから決める
function walls(list, color, x0, x1, y0, y1, z0, z1) {
  const k = C(color), face = (ax, az, bx, bz, nx, nz) => {
    const l = Math.hypot(bx - ax, bz - az) / 4, v = (y1 - y0) / 4, g = new THREE.BufferGeometry();
    const P = [ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az], U = [0, -v, l, -v, l, 0, 0, -v, l, 0, 0, 0], N = [], Co = [];
    for (let i = 0; i < 6; i++) { N.push(nx, 0, nz); Co.push(k.r, k.g, k.b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Co, 3)); list.push(g);
  };
  face(x0, z1, x1, z1, 0, 1); face(x1, z1, x1, z0, 1, 0); face(x1, z0, x0, z0, 0, -1); face(x0, z0, x0, z1, -1, 0);
}

/* ---- 床の模様 ---- */
function floorTex(kind) {
  return once('floor' + kind, () => canvasTex(512, (g, n) => {
    const r = rng(kind.length * 37 + kind.charCodeAt(0));
    g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
    const speck = (m, a) => { for (let i = 0; i < m; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,40,30' : '255,250,235'},${a * r()})`; g.beginPath(); g.arc(r() * n, r() * n, 1 + r() * 4, 0, TAU); g.fill(); } };
    g.strokeStyle = 'rgba(60,45,50,.4)'; g.lineWidth = 4;
    if (kind === 'parlor') { speck(1600, 0.3); g.fillStyle = 'rgba(255,205,60,.85)'; for (const x of [30, 286]) { g.fillRect(x, 0, 12, n); } g.fillStyle = 'rgba(60,45,50,.16)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(r() * n, r() * n, 10 + r() * 30, 6 + r() * 18, r() * 3, 0, TAU); g.fill(); } }
    else if (kind === 'station') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(80,70,100,${r() * 0.2})`; g.fillRect(x * 64, y * 64, 64, 64); g.strokeRect(x * 64, y * 64, 64, 64); } g.fillStyle = '#ffd23a'; g.fillRect(0, 236, n, 26); speck(500, 0.2); }
    else if (kind === 'sweets') { for (let x = 0; x <= n; x += 128) { g.strokeRect(x, 0, 2, n); g.strokeRect(0, x, n, 2); } g.fillStyle = '#ffd23a'; g.fillRect(0, 60, n, 18); g.fillStyle = 'rgba(255,255,255,.95)'; for (let x = 20; x < n; x += 96) g.fillRect(x, 420, 56, 20); speck(700, 0.2); }
    else if (kind === 'court') { speck(3000, 0.5); g.lineWidth = 16; g.strokeStyle = 'rgba(90,50,30,.28)'; for (const y of [140, 210, 380, 440]) { g.setLineDash([20, 12]); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y - 30, 340, y + 30, n, y); g.stroke(); } g.setLineDash([]); }
    else if (kind === 'tower') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.strokeStyle = 'rgba(70,20,20,.55)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x * 64 + 14, y * 64 + 14); g.lineTo(x * 64 + 50, y * 64 + 50); g.moveTo(x * 64 + 50, y * 64 + 14); g.lineTo(x * 64 + 14, y * 64 + 50); g.stroke(); g.strokeRect(x * 64 + 4, y * 64 + 4, 56, 56); g.fillStyle = 'rgba(255,240,200,.7)'; g.beginPath(); g.arc(x * 64 + 4, y * 64 + 4, 5, 0, TAU); g.fill(); } }
    else if (kind === 'fair') { for (let q = 0; q < 4; q++) { const cx = (q % 2) * n, cy = (q >> 1) * n; for (let i = 8; i > 0; i--) { g.fillStyle = i % 2 ? 'rgba(200,110,70,.2)' : 'rgba(255,240,200,.3)'; g.beginPath(); g.arc(cx, cy, i * 34, 0, TAU); g.fill(); g.stroke(); } } for (let i = 0; i < 40; i++) { g.fillStyle = pickc(['rgba(255,110,90,.8)', 'rgba(255,200,60,.8)', 'rgba(90,170,220,.8)']); g.save(); g.translate(r() * n, r() * n); g.rotate(r() * 3); g.fillRect(-6, -3, 12, 6); g.restore(); } }
    else if (kind === 'slide') { for (let i = 0; i < 16; i++) { g.strokeRect(i * 32, 0, 32, n); } g.fillStyle = 'rgba(40,110,120,.3)'; g.beginPath(); g.arc(256, 256, 190, 0, TAU); g.fill(); speck(400, 0.2); }
    else if (kind === 'chute') { for (let x = 0; x < n; x += 64) { g.fillStyle = 'rgba(40,80,130,.25)'; g.fillRect(x, 0, 26, n); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x + 28, 0, 6, n); } }
    else speck(1500, 0.3);
  }));
}
const SIDE = { parlor: '#c8624a', station: '#e8d0a0', sweets: '#8ac8d8', fair: '#f0a860', court: '#b88458', slide: '#cfe0e8', chute: '#e8e4dc', tower: '#c8403a', main: '#c0a890' };

/* ---- 地面の街路 ---- */
const G0 = { x: -52, z: -60, s: 96 };
const ROAD_X = [-31, -18, -5.5, 4.5, 20.5, 32], ROAD_Z = [-44, -31.5, -16.5, -1, 11, 23.5, 35];
function groundTex(night) {
  return canvasTex(2048, (g, n) => {
    const r = rng(77), k = n / G0.s, X = (x) => (x - G0.x) * k, Z = (z) => (z - G0.z) * k, box = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); };
    g.fillStyle = night ? '#000' : '#b8ac98'; g.fillRect(0, 0, n, n);
    if (!night) {
      for (let i = 0; i < ROAD_X.length - 1; i++) for (let j = 0; j < ROAD_Z.length - 1; j++) {
        const x0 = ROAD_X[i] + 2, x1 = ROAD_X[i + 1] - 2, z0 = ROAD_Z[j] + 2, z1 = ROAD_Z[j + 1] - 2, lawn = (i * 3 + j * 5) % 7 < 2;
        box(x0, z0, x1, z1, lawn ? '#7aa85a' : ['#c9b9a2', '#bfae9c', '#cdbfae', '#b6a8a0'][(i + j * 2) % 4]);
        for (let m = 0; m < (x1 - x0) * (z1 - z0) * 1.3; m++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); box(x, z, x + 0.1 + r() * 0.35, z + 0.1 + r() * 0.35, lawn ? (r() < 0.5 ? '#689a4c' : '#92bc68') : (r() < 0.5 ? 'rgba(90,70,60,.25)' : 'rgba(255,250,230,.3)')); }
      }
    }
    for (const x of ROAD_X) box(x - 1.7, G0.z, x + 1.7, G0.z + G0.s, night ? '#000' : '#5e5a68');
    for (const z of ROAD_Z) box(G0.x, z - 1.7, G0.x + G0.s, z + 1.7, night ? '#000' : '#5e5a68');
    for (const x of ROAD_X) {
      if (!night) for (let z = G0.z; z < G0.z + G0.s; z += 1.6) box(x - 0.07, z, x + 0.07, z + 0.8, '#f4ecd0');
      else for (let z = G0.z; z < G0.z + G0.s; z += 2.2) for (const s of [-1.6, 1.6]) glow(x + s, z, 1.1, '255,190,90', 0.8);
      if (night) box(x - 0.12, G0.z, x + 0.12, G0.z + G0.s, 'rgba(255,150,60,.5)');
    }
    for (const z of ROAD_Z) {
      if (!night) { for (let x = G0.x; x < G0.x + G0.s; x += 1.6) box(x, z - 0.07, x + 0.8, z + 0.07, '#f4ecd0'); for (const x of ROAD_X) for (let i = -1.4; i <= 1.2; i += 0.55) box(x + i, z - 2.7, x + i + 0.28, z - 1.8, '#f4f0e4'); }
      else { for (let x = G0.x; x < G0.x + G0.s; x += 2.2) for (const s of [-1.6, 1.6]) glow(x, z + s, 1.1, '255,190,90', 0.8); box(G0.x, z - 0.12, G0.x + G0.s, z + 0.12, 'rgba(255,150,60,.5)'); }
    }
    // 電車の線路
    for (const s of [-0.55, 0.55]) box(4.5 + s - 0.06, 6, 4.5 + s + 0.06, 30, night ? '#554' : '#d8d4cc');
    // 滑走路
    box(-44, -41, 26, -34, night ? '#000' : '#48465a');
    for (let x = -42; x < 25; x += 2.4) { if (!night) box(x, -37.7, x + 1.3, -37.3, '#f4ecd0'); else { glow(x, -40.7, 0.7, '120,200,255', 1); glow(x, -34.3, 0.7, '120,200,255', 1); glow(x, -37.5, 0.45, '255,255,220', 1); } }
    // 川と橋
    box(-28, G0.z, -22, G0.z + G0.s, night ? '#000' : '#4a94b8');
    for (let i = 0; i < 700; i++) { const x = -27.8 + r() * 5, z = G0.z + r() * G0.s; box(x, z, x + 0.7, z + 0.09, night ? (i % 3 ? 'rgba(80,120,200,.35)' : 'rgba(255,190,90,.45)') : 'rgba(255,255,255,.4)'); }
    for (const z of ROAD_Z) box(-28.6, z - 1.7, -21.4, z + 1.7, night ? 'rgba(255,190,100,.4)' : '#c8a888');
    function glow(x, z, rad, rgb, a) { const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad * k); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(X(x - rad), Z(z - rad), 2 * rad * k, 2 * rad * k); }
  });
}

/* ---- 街。道の手前に立つ建物は、玉を隠さない高さに抑える ---- */
const NDIST = 6;
function city(kit, st) {
  const { group, lv, world } = kit, pts = [], cells = [...lv.cells.values()];
  for (const c of cells) pts.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const m of world.movers) if (m.type === 'tray' && m.skin !== 'plane') for (let s = 0; s <= 1.001; s += 0.08) pts.push([m.a[0] + (m.b[0] - m.a[0]) * s, m.a[1] + (m.b[1] - m.a[1]) * s, m.a[2] + (m.b[2] - m.a[2]) * s]);
  const limit = (x0, x1, z0, z1) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, half = Math.max(x1 - x0, z1 - z0) * 0.7; let top = 99;
    for (const [px, py, pz] of pts) {
      if (px > x0 - 1.3 && px < x1 + 1.3 && pz > z0 - 1.3 && pz < z1 + 1.3) { top = Math.min(top, py - 3.2); continue; }
      const dx = cx - px, dz = cz - pz, along = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071;
      if (side < half + 0.8 && along > 0) top = Math.min(top, py + 0.69 * (along - half) - 0.7);
    }
    return top;
  };
  const DIST = Array.from({ length: NDIST }, (_, i) => ({ wall: [], lamp: new Bag(), mat: wallMat(i + 3, { vertexColors: true }) }));
  const roofs = new Bag(), deco = new Bag();
  const walls0 = ['#f2c0a0', '#e88a70', '#f4dca0', '#a8cce0', '#b8d8b0', '#d8b0d0', '#f4ece0', '#c89478', '#8fb0c8'];
  const roofc = ['#c8503e', '#4a7890', '#6a8a5a', '#8a5a6a', '#d88a3a', '#77708a'];
  const xs = [G0.x + 1, ...ROAD_X, 41], zs = [G0.z + 1, ...ROAD_Z, 43];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const bx0 = xs[i] + 2.1, bx1 = xs[i + 1] - 2.1, bz0 = zs[j] + 2.1, bz1 = zs[j + 1] - 2.1, lawn = (i * 3 + j * 5 - 8 + 70) % 7 < 1;
    if (bx1 - bx0 < 2 || bz1 - bz0 < 2) continue;
    const nx = Math.max(1, Math.round((bx1 - bx0) / 3.6)), nz = Math.max(1, Math.round((bz1 - bz0) / 3.6)), w = (bx1 - bx0) / nx, d = (bz1 - bz0) / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const x0 = bx0 + a * w + 0.15, x1 = bx0 + (a + 1) * w - 0.15, z0 = bz0 + b * d + 0.15, z1 = bz0 + (b + 1) * d - 0.15, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (cx < -21 && cx > -29) continue;
      if (cz < -32 && cz > -44 && cx < 27) continue;
      const q = Math.min(NDIST - 1, Math.floor(Math.hypot(cx + 9.5, cz + 16.5) / 8.5));
      // 奥ほど高い
      const want = rr(2.2, 5.5) + Math.max(0, -(cx + cz)) * 0.14 + (R() < 0.12 ? 4 : 0), max = limit(x0, x1, z0, z1) - GY - 0.8;
      if (max < 0.9 || lawn) { if (max > 1.6 && lawn) tree(deco, cx + rr(-0.5, 0.5), GY, cz + rr(-0.5, 0.5), rr(0.9, 1.4)); else if (R() < 0.5 && limit(x0, x1, z0, z1) > GY + 1.4) car(deco, cx, GY, cz, pickc(['#e8503e', '#f4c23a', '#4a90c8', '#f4f0e4']), R() < 0.5 ? 0 : Math.PI / 2); continue; }
      const h = Math.min(want, max), y = GY + h, wc = pickc(walls0), rc = pickc(roofc);
      walls(DIST[q].wall, wc, x0, x1, GY, y, z0, z1);
      roofs.box(rc, cx, y + 0.04, cz, x1 - x0 + 0.14, 0.12, z1 - z0 + 0.14);
      const kind = R(), room = max - h;
      if (kind < 0.3 && room > 1) roofs.roof(rc, cx, y + 0.08, cz, x1 - x0 + 0.2, z1 - z0 + 0.2, Math.min(1.1, room), R() < 0.5 ? 0 : Math.PI / 2);
      else if (kind < 0.45 && room > 1.3) { roofs.cyl('#9a6a4a', cx - 0.4, y + 0.75, cz, 0.45, 0.7, 10).taper('#6a4a3a', cx - 0.4, y + 1.22, cz, 0.55, 0.25, 0.05, 10); for (const s of [-0.3, 0.3]) roofs.cyl('#4a3a3a', cx - 0.4 + s, y + 0.25, cz, 0.05, 0.4, 5); }
      else { roofs.box('#d8d0c0', cx + rr(-0.5, 0.5), y + 0.3, cz + rr(-0.5, 0.5), 0.8, 0.4, 0.6); if (R() < 0.5) roofs.box(wc, cx - 0.5, y + 0.3, cz - 0.6, 0.7, 0.45, 0.7); }
      // 店の日よけ
      if (R() < 0.55) { const aw = pickc(['#e8503e', '#3a90a0', '#f4b83a', '#7a60b0']); for (let s = x0 + 0.3, m = 0; s < x1 - 0.3; s += 0.34, m++) deco.box(m % 2 ? '#fff4e4' : aw, s + 0.17, GY + 1.02, z1 + 0.22, 0.34, 0.07, 0.55, 0.5); }
      DIST[q].lamp.ball('#ffdc8a', x1 + 0.3, GY + 1.45, z1 + 0.3, 0.13); deco.cyl('#4a4a5a', x1 + 0.3, GY + 0.7, z1 + 0.3, 0.045, 1.4, 5);
      if (R() < 0.25) person(deco, x0 + rr(0, w - 0.3), GY, z1 + 0.55, pickc(['#e8503e', '#4a90c8', '#f4c23a', '#7ab060']), '#5a3a2a', rr(0, 6), 0.8);
    }
  }
  for (const d of DIST) {
    if (d.wall.length) { const m = new THREE.Mesh(mergeGeometries(d.wall), d.mat); m.castShadow = m.receiveShadow = true; group.add(m); }
    if (d.lamp.list.length) { d.glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); group.add(d.lamp.mesh(d.glow, false)); }
  }
  group.add(roofs.mesh(), deco.mesh());
  st.dist = DIST;
}

/* ---- 道ぞいの物 ---- */
function places(kit, st) {
  const { group, anim } = kit, b = new Bag(), l = new Bag(), cy = (x, y, z, c = '#ffe2a0', r = 0.09) => l.ball(c, x, y, z, r);
  // 車庫の屋上: 開いたシャッター、牛乳の木箱、工具
  b.box('#e8d8c0', 25.5, 1.3, 18.75, 4.6, 2.6, 0.4); b.box('#c8503e', 25.5, 2.75, 18.9, 5, 0.3, 0.9);
  for (let i = 0; i < 3; i++) b.box('#4a5a70', 24 + i * 1.5, 0.9, 18.97, 1.1, 1.7, 0.06);
  for (let z = 19.8; z < 25; z += 1.2) b.cyl('#c8503e', 28.3, 0.3, z, 0.07, 0.6, 8); b.box('#fff4e0', 28.3, 0.52, 22.2, 0.08, 0.08, 5);
  const shutter = new Bag(); for (let i = 0; i < 9; i++) shutter.box(i % 2 ? '#d8d4cc' : '#b8b4ac', 0, -0.12 - i * 0.24, 0, 0.14, 0.22, 3.4);
  const sh = shutter.mesh(); sh.position.set(19.2, 2.45, 23.5); group.add(sh);
  anim.push((t, w) => { const k = smooth(0.3, 2.3, w.t); sh.scale.y = 1 - k * 0.94; });
  for (const z of [21.75, 25.25]) b.box('#c8503e', 19.2, 1.25, z, 0.22, 2.5, 0.22);
  b.box('#c8503e', 19.2, 2.62, 23.5, 0.34, 0.34, 3.8);
  for (const [x, z] of [[23.2, 20], [23.9, 20.1], [23.55, 19.6]]) { b.box('#c89050', x, 0.22, z, 0.6, 0.44, 0.45); for (const s of [-0.18, 0, 0.18]) { b.cyl('#fbfbf4', x + s, 0.56, z, 0.075, 0.28, 8); b.cyl('#e8503e', x + s, 0.73, z, 0.05, 0.06, 8); } }
  person(b, 25, 0, 19.8, '#f4f4ec', '#4a90c8', -0.4, 1, true);
  car(b, 26.9, 0, 20.3, '#f4f0e4', Math.PI / 2); b.box('#4a90c8', 26.9, 1.2, 20.3, 0.72, 0.16, 0.9);
  // 電停の屋根と時計
  for (const x of [3.3, 5.0]) b.cyl('#3a6a5a', x, 1.0, 24.7, 0.07, 2, 8); b.body('#3a8a70', 4.15, 2, 24.7, 2.4, 0.25, 0.9, 0.1);
  b.cyl('#3a6a5a', 6.6, 0.9, 24.6, 0.05, 1.8, 6); b.cyl('#f4f0e4', 6.6, 1.95, 24.6, 0.3, 0.12, 16, Math.PI / 2, Math.PI / 4);
  person(b, 3.6, 0, 24.3, '#e8503e', '#5a3a2a', 2.6); person(b, 6.2, 0, 24.4, '#7a60b0', '#f4f0e4', 3);
  // 工事現場
  for (let i = 0; i < 6; i++) { const x = 2.4 + i * 0.8; b.taper('#f47a2a', x, 0.25, 7.7, 0.18, 0.5, 0.15, 10); b.cyl('#fff', x, 0.28, 7.7, 0.12, 0.1, 10); }
  for (let i = 0; i < 4; i++) b.cyl('#8a8a98', 8 + (i % 2) * 0.45, 0.2 + Math.floor(i / 2) * 0.36, 9.5, 0.2, 2.2, 10, Math.PI / 2);
  b.ball('#c89a62', 8.3, 0.1, 11.2, 0.8, 0.55, 0.8); b.ball('#b88450', 7.8, 0.05, 11.6, 0.5, 0.35, 0.5);
  person(b, 7.7, 0, 9.2, '#f4a02a', '#ffd23a', -1.6, 1); person(b, 1.6, 0, 8.4, '#f4a02a', '#ffd23a', 0.8, 1, true);
  // 塔型クレーンの柱
  const mx = -3, mz = 6, top = 14;
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.45, 0.45]) b.box('#f4b82a', mx + sx, (top + GY) / 2, mz + sz, 0.12, top - GY, 0.12);
  for (let y = GY; y < top - 1; y += 1.1) { b.stick('#f4b82a', [mx - 0.45, y, mz + 0.45], [mx + 0.45, y + 1.1, mz + 0.45], 0.045, 4); b.stick('#f4b82a', [mx + 0.45, y, mz - 0.45], [mx + 0.45, y + 1.1, mz + 0.45], 0.045, 4); }
  b.box('#4a4a5a', mx, GY + 0.2, mz, 2, 0.4, 2);
  // 鉄骨の柱と梁
  for (const [x, z] of [[2.2, 3.2], [2.2, 4.8], [8.9, 3.2], [10.8, 4.8], [10.8, -0.8], [9.2, -4.6], [10.8, -4.6]]) { const h = (z < -3 ? 8 : 9) - 0.3; b.box('#c8403a', x, (h + GY) / 2, z, 0.24, h - GY, 0.24); }
  for (const y of [2.4, 5.6]) { b.box('#c8403a', 6.5, y, 3.2, 8.6, 0.2, 0.14); b.box('#c8403a', 6.5, y, 4.8, 8.6, 0.2, 0.14); b.box('#c8403a', 10.8, y, 0, 0.14, 0.2, 9.4); b.stick('#a83430', [2.2, y - 3.2, 4.8], [8.9, y, 4.8], 0.06); }
  // 鉄骨の上で弁当を広げる人
  b.box('#8a5c34', 10.6, 9.2, -0.6, 0.5, 0.06, 0.6); b.box('#e8503e', 10.6, 9.33, -0.75, 0.3, 0.18, 0.24); b.ball('#fbfbf4', 10.6, 9.3, -0.4, 0.09, 0.07, 0.09);
  person(b, 11.25, 8.55, -0.5, '#f4a02a', '#ffd23a', -1.57, 1);
  // 昼の広場: 花壇、屋台、街灯、風船
  for (const [x, z] of [[6.7, -5.6], [15.3, -5.6], [6.7, -12.4], [15.3, -12.4]]) { b.cyl('#d8c8b0', x, 8.14, z, 0.55, 0.28, 14); for (let i = 0; i < 9; i++) b.ball(pickc(['#ff5a6e', '#fff', '#ffb02e', '#b85ae0']), x + rr(-0.35, 0.35), 8.36, z + rr(-0.35, 0.35), 0.1); }
  for (const x of [6.3, 15.7]) for (const z of [-7.5, -10.5]) { b.cyl('#3a5a5a', x, 8.9, z, 0.05, 1.8, 6); cy(x, 9.85, z, '#ffe2a0', 0.14); }
  person(b, 16.5, 8, -9, '#4a90c8', '#f4f0e4', -1.5); person(b, 16.45, 8, -10, '#e8503e', '#5a3a2a', -1.5, 0.75); person(b, 5.6, 8, -8, '#f4c23a', '#5a3a2a', 1.5, 1, true); person(b, 12.5, 8, -13.5, '#7ab060', '#e8503e', 0, 0.9, true);
  // 百貨店の塔屋と旗
  b.box('#f0c088', 17.6, 9.6, -12, 2.6, 3.2, 2.6); b.roof('#3a90a0', 17.6, 11.2, -12, 2.8, 2.8, 1.4); b.cyl('#f4f0e4', 17.6, 10.2, -10.66, 0.7, 0.08, 20, Math.PI / 2);
  b.box('#33333c', 17.6, 10.4, -10.6, 0.07, 0.45, 0.04); b.box('#33333c', 17.75, 10.2, -10.6, 0.32, 0.07, 0.04);
  for (let i = 0; i < 17; i++) { const x = 6.2 + i * 0.6, y = 11.1 - Math.sin(i / 16 * Math.PI) * 0.5; b.add(CYL(3, 0.02), pickc(['#e8503e', '#ffd23a', '#4a90c8', '#fff']), x, y - 0.18, -13.2, Math.PI, 0, 0, 0.18, 0.34, 0.04); b.box('#555', x, y, -13.2, 0.62, 0.02, 0.02); }
  for (const x of [6.1, 16]) b.cyl('#8a6a5a', x, 9.55, -13.2, 0.06, 3.1, 6);
  // 消防署: はしごの下の建物と赤い車庫
  b.box('#c8403a', 15, GY + 1.6, -19.5, 4, 3.2, 3.4); b.roof('#f4f0e4', 15, GY + 3.2, -19.5, 4.2, 3.6, 1); for (const x of [14, 16]) b.box('#4a4a5a', x, GY + 1.1, -17.77, 1.5, 2.2, 0.08); cy(15, GY + 4.4, -19.5, '#ff5040', 0.18);
  person(b, 11.4, GY, -15.8, '#2a3a6a', '#e8503e', -1.2, 1, true); person(b, 12, GY, -17.6, '#2a3a6a', '#e8503e', -1.8);
  // 高い窓の部屋の枠
  for (const x of [6.3, 10.9]) b.box('#e88a70', x, 14.9, -25.8, 0.35, 2.8, 0.35); b.box('#e88a70', 8.6, 16.4, -25.8, 5.2, 0.35, 0.5);
  for (const x of [7.4, 8.6, 9.8]) { b.box('#4a6a8a', x, 14.7, -26.05, 0.9, 1.5, 0.08); b.box('#f4ece0', x, 14.7, -25.98, 0.07, 1.5, 0.05); }
  b.box('#f4c23a', 6.45, 14.0, -23.5, 0.3, 1.0, 1.4);
  // 空港のターミナル: 荷物、係の人、停まる飛行機
  for (const [x, z, c] of [[0.3, -25.4, '#e8503e'], [-0.4, -25.5, '#4a90c8'], [0.1, -25.45, '#f4c23a'], [-6.8, -25.4, '#7ab060'], [-7.4, -25.5, '#b85ae0']]) { b.body(c, x, 12 + (x === 0.1 ? 0.5 : 0), z, 0.6, 0.48, 0.3, 0.12); b.box('#333', x, 12.55 + (x === 0.1 ? 0.5 : 0), z, 0.2, 0.08, 0.06); }
  person(b, -5.8, 12, -25.6, '#4a90c8', '#2a3a6a', 0.2, 1, true); person(b, -1.4, 12, -25.6, '#f4a02a', '#ffd23a', -0.3);
  for (let x = -7.8; x < 1; x += 1.1) { cy(x, 12.45, -26.25, '#8ad0ff', 0.07); b.cyl('#6a6a7a', x, 12.22, -26.25, 0.03, 0.45, 5); }
  for (const [x, z, s, c] of [[-13, -37.5, 1.6, '#e8503e'], [6, -37.5, 1.4, '#4a90c8'], [-34, -37.5, 1.3, '#3a9a70']]) plane(b, x, GY + 1.2 * s, z, s, c, 0);
  // ターミナルの屋上の看板(飛行機の絵)と吹き流し
  b.box('#2a4a7a', -5, 14.1, -26.3, 4.4, 1.5, 0.16); for (const x of [-6.8, -3.2]) b.cyl('#888', x, 12.8, -26.3, 0.07, 1.4, 6);
  b.body('#fff4e0', -5, 13.95, -26.18, 2.6, 0.34, 0.06, 0.15); b.box('#fff4e0', -5.1, 14.12, -26.17, 0.45, 1.15, 0.05, 0, 0, -0.45); b.box('#fff4e0', -6.05, 14.4, -26.17, 0.24, 0.55, 0.05, 0, 0, -0.45);
  b.cyl('#f4f0e4', 1.6, 13.4, -26.3, 0.05, 2.8, 6); for (let i = 0; i < 4; i++) b.add(CYL(10, 0.82), i % 2 ? '#fff4e0' : '#ff6a2a', 1.85 + i * 0.36, 14.6 - i * 0.05, -26.3, 0, 0, -Math.PI / 2, 0.3 - i * 0.05, 0.36, 0.3 - i * 0.05);
  // 管制塔の上のガラス室
  for (const z of [-22, -18]) b.cyl('#e8e4dc', -11.05, 17.1, z + (z === -22 ? 0.1 : -0.1), 0.07, 2.2, 6);
  b.taper('#3a7a8a', -11.6, 18.5, -20, 1.1, 0.6, 0.4, 8); b.box('#7ab8d8', -11.6, 17.3, -20, 0.9, 1.6, 3.2); b.cyl('#888', -11.6, 19.4, -20, 0.04, 1.4, 5); cy(-11.6, 20.15, -20, '#ff5040', 0.14);
  // 観覧の気球の代わりに、通りの木
  for (const [x, z] of [[13, 27.6], [9, 27.4], [17.5, 27.8], [23, 28], [0.6, 18], [0.8, 14], [8.5, 18.5], [12, 18], [16, 18.3], [8.2, 13.8], [13, 8], [17, 8.5], [-9, 9], [-9, 14]]) tree(b, x, GY, z, rr(1, 1.35));
  // ごみの袋と猫
  for (const [x, z] of [[17.7, 22.4], [18.1, 22.8]]) b.ball('#5a6a7a', x, 0.22, z, 0.26, 0.24, 0.26);
  group.add(b.mesh(), l.mesh(once('lampm', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), false));
}
function plane(b, x, y, z, s, color, ry) {
  const c = Math.cos(ry), sn = Math.sin(ry), at = (dx, dz) => [x + (dx * c + dz * sn) * s, z + (-dx * sn + dz * c) * s];
  const P = (col, dx, dy, dz, w, h, d, yaw = 0) => { const [px, pz] = at(dx, dz); b.body(col, px, y + dy * s, pz, w * s, h * s, d * s, 0.4 * s, ry + yaw); };
  P('#f4f2ea', 0, -0.45, 0, 4.6, 0.9, 0.9); P(color, 0, -0.12, 0, 4.0, 0.16, 0.94);
  for (const q of [-1, 1]) { P(color, -0.1, -0.2, q * 1.45, 1.0, 0.14, 2.2, q * 0.25); P(color, -2.0, 0.1, q * 0.7, 0.55, 0.1, 1.0, q * 0.3); }
  P(color, -2.0, 0.3, 0, 0.7, 0.9, 0.14); const [nx, nz] = at(2.25, 0); b.ball('#4a6a8a', nx, y, nz, 0.3 * s);
  for (const dx of [1.3, -1]) { const [wx, wz] = at(dx, 0); b.cyl('#23222c', wx, y - 0.7 * s, wz, 0.24 * s, 0.2 * s, 10, Math.PI / 2, ry); b.cyl('#888', wx, y - 0.55 * s, wz, 0.05 * s, 0.3 * s, 5); }
}

/* ---- 動くもの ---- */
// かごの縁。開いた側は下がる
function gates(g, m, anim, color) {
  for (const [side, x, z, w, d] of [['n', 0, -1, 1, 0], ['s', 0, 1, 1, 0], ['w', -1, 0, 0, 1], ['e', 1, 0, 0, 1]]) {
    const b = new Bag(), lx = x * (m.hw - 0.05), lz = z * (m.hd - 0.05), len = (w ? m.hw : m.hd) * 2;
    b.box(color, 0, 0.44, 0, w ? len : 0.09, 0.09, d ? len : 0.09); b.box('#fff4e0', 0, 0.22, 0, w ? len : 0.05, 0.06, d ? len : 0.05);
    for (let i = 0; i <= 4; i++) { const q = -len / 2 + i * len / 4; b.box(color, w ? q : 0, 0.22, d ? q : 0, 0.07, 0.44, 0.07); }
    const o = b.mesh(M0(), false); o.position.set(lx, 0, lz); g.add(o); let k = 1, last = 0;
    anim.push((t) => { const dt = Math.min(0.05, Math.max(0, t - last)); last = t; const want = m.open.includes(side) ? 0.06 : 1; k += (want - k) * Math.min(1, dt * 10); o.scale.y = k; });
  }
}
function movers(m, kit) {
  const g = new THREE.Group(), { anim, base: group } = kit, follow = () => anim.push(() => g.position.set(m.px, m.py, m.pz));
  const b = new Bag(), l = new Bag();
  const deck = (c) => { b.box(c, 0, -0.07, 0, m.hw * 2, 0.14, m.hd * 2); b.box('#fff4e0', 0, 0.002, 0, m.hw * 1.4, 0.012, 0.1); b.box('#fff4e0', 0, 0.002, 0, 0.1, 0.012, m.hd * 1.4); };
  const done = (gc) => { g.add(b.mesh()); if (l.list.length) g.add(l.mesh(GLOW(), false)); gates(g, m, anim, gc); g.position.set(m.px, m.py, m.pz); follow(); return g; };
  if (m.skin === 'truck') {
    // 屋根が道になる。運転席は進む向き(-x)
    deck('#3a9a70'); b.body('#4ab088', 0.45, -2.0, 0, 2.5, 1.85, 1.8, 0.5); b.box('#f4f0e4', 0.45, -1.15, 0.92, 2.2, 0.22, 0.04);
    b.body('#f4b82a', -1.45, -2.0, 0, 1.2, 1.5, 1.75, 0.35, Math.PI, 0.25); b.box('#4a6a8a', -1.55, -0.95, 0, 0.7, 0.55, 1.8);
    for (const x of [-1.4, 0.2, 1.15]) for (const z of [-0.85, 0.85]) wheel(b, x, -2.1, z, 0.5);
    for (const z of [-0.6, 0.6]) l.ball('#ffe8a0', -2.08, -1.6, z, 0.13);
    person(b, 2.0, -1.85, 0.55, '#f4a02a', '#ffd23a', -1.57, 0.85, true);
    return done('#f4b82a');
  }
  if (m.skin === 'tram') {
    deck('#e8c080'); b.body('#e86a50', 0, -1.95, 0, 4.2, 1.8, 1.8, 0.5, Math.PI / 2); b.box('#f4ecd0', 0, -0.72, 0, 1.84, 0.72, 3.7);
    for (const s of [-0.93, 0.93]) for (let z = -1.5; z <= 1.6; z += 0.75) { b.box('#4a6a8a', s, -0.7, z, 0.04, 0.5, 0.55); l.box('#ffe2a0', s * 1.005, -0.86, z, 0.02, 0.1, 0.5); }
    for (const z of [-1.3, 1.3]) for (const x of [-0.6, 0.6]) wheel(b, x, -2.2, z, 0.34, 'x', 0.16);
    for (const z of [-2.1, 2.1]) l.ball('#ffe8a0', 0, -1.5, z, 0.16);
    return done('#3a8a70');
  }
  if (m.skin === 'crane') {
    deck('#c89050'); for (const x of [-1, 1]) for (const z of [-1, 1]) b.stick('#4a4a5a', [x * 0.92, 0, z * 0.92], [0, 3.1, 0], 0.028, 4);
    b.box('#f4b82a', 0, 3.2, 0, 0.3, 0.36, 0.3); b.box('#8a5c34', 0, -0.2, 0, 1.9, 0.14, 1.9);
    // 腕は柱を軸に回って、かごを追う
    const jib = new THREE.Group(), jb = new Bag();
    for (const s of [-0.22, 0.22]) jb.box('#f4b82a', 3.4, 0, s, 9, 0.1, 0.1); jb.box('#f4b82a', 3.4, 0.5, 0, 9, 0.1, 0.1);
    for (let x = -1; x < 7.8; x += 0.7) { jb.stick('#f4b82a', [x, 0, 0.22], [x + 0.35, 0.5, 0], 0.035, 4); jb.stick('#f4b82a', [x + 0.35, 0.5, 0], [x + 0.7, 0, -0.22], 0.035, 4); }
    jb.box('#4a4a5a', -1.3, -0.1, 0, 1.1, 0.8, 0.9); jb.body('#f4f0e4', 0.3, -1.1, 0.55, 0.9, 0.85, 0.7, 0.2); jb.box('#4a6a8a', 0.55, -0.65, 0.55, 0.42, 0.4, 0.74);
    person(jb, 0.55, -1.0, 0.95, '#4a90c8', '#ffd23a', 0, 0.7, true);
    jib.add(jb.mesh()); jib.position.set(-3, 14, 6); group.add(jib);
    const cab = new THREE.Mesh(CYL(6), new THREE.MeshStandardMaterial({ color: '#33333c' })); group.add(cab);
    anim.push(() => { const dx = m.px + 3, dz = m.pz - 6, top = 14, h = top - (m.py + 3.2); jib.rotation.y = -Math.atan2(dz, dx); jib.scale.x = Math.max(0.6, Math.hypot(dx, dz) / 7); cab.position.set(m.px, m.py + 3.2 + h / 2, m.pz); cab.scale.set(0.035, h, 0.035); });
    return done('#e8503e');
  }
  if (m.skin === 'ladder') {
    deck('#f4f0e4'); b.box('#e8403a', 0, -0.26, 0, 2, 0.24, 2); l.ball('#ff5040', 0.85, 0.55, 0.85, 0.11);
    // 車は消防署の屋上に置く。地面に置くと手前の広場の建物に隠れる
    const T = 5.2, base = new THREE.Vector3(9, T + 2.8, -16.4);
    const truck = new Bag(); truck.body('#e8403a', 9, T + 0.45, -17.2, 4, 1.3, 1.8, 0.35, Math.PI / 2); truck.body('#e8403a', 9, T + 0.45, -19.9, 1.4, 1.9, 1.75, 0.4, Math.PI / 2); truck.box('#4a6a8a', 9, T + 1.85, -19.95, 1.8, 0.6, 1.2);
    truck.box('#f4f0e4', 9, T + 0.9, -17.2, 1.84, 0.18, 3.6);
    for (const z of [-20.1, -18.0, -16.0]) for (const x of [8.15, 9.85]) wheel(truck, x, T + 0.45, z, 0.45, 'x');
    truck.cyl('#d8d4cc', 9, T + 2.3, -17.2, 0.55, 1.2, 12);
    for (const x of [7.4, 10.6]) for (const z of [-18.4, -16]) truck.stick('#888', [9, T + 1, z], [x, T, z], 0.09);
    truck.box('#e8dcc4', 9, (GY + T) / 2, -17.6, 4.6, T - GY, 6.6); truck.box('#c8403a', 9, T - 0.15, -17.6, 4.8, 0.3, 6.8);
    for (const z of [-19.6, -17.6, -15.6]) { truck.box('#c8403a', 11.32, T - 2.1, z, 0.06, 2.6, 1.5); truck.box('#ffe8a0', 11.34, T - 1.2, z, 0.06, 0.35, 1.1); }
    group.add(truck.mesh());
    // はしごは3段。根元から順に伸びる
    const arm = new THREE.Group(), parts = [0, 1, 2].map((i) => {
      const q = new Bag(), w = 0.95 - i * 0.16;
      for (const s of [-w / 2, w / 2]) { q.box(i % 2 ? '#d8d8e0' : '#f4f4f0', s, 0, 3.1, 0.08, 0.1, 6.2); q.box('#e8403a', s, 0.42, 3.1, 0.05, 0.05, 6.2); for (let z = 0; z <= 6; z += 0.75) q.box('#d8d8e0', s, 0.21, z, 0.04, 0.42, 0.04); }
      for (let z = 0.3; z < 6.2; z += 0.42) q.box('#b8b8c4', 0, 0, z, w, 0.05, 0.07);
      const o = q.mesh(); arm.add(o); return o;
    });
    arm.position.copy(base); group.add(arm); const v = new THREE.Vector3();
    anim.push(() => { v.set(m.px, m.py - 0.45, m.pz); const len = v.distanceTo(base); arm.lookAt(group.localToWorld(v)); parts.forEach((o, i) => { o.position.set(0, i * 0.07, Math.max(0, len - 6.2) * i / 2); o.scale.z = Math.min(1, len / 6.2); }); });
    return done('#e8403a');
  }
  if (m.skin === 'lift') {
    deck('#7ab8d8'); b.box('#4a6a7a', 0, -0.3, 0, 1.9, 0.3, 1.9);
    const post = new Bag(); for (const z of [-24.1, -21.9]) post.box('#8a8a98', -10.15, 7.6, z, 0.14, 20, 0.14); for (let y = -1; y < 17.6; y += 1.6) post.stick('#8a8a98', [-10.15, y, -24.1], [-10.15, y + 1.6, -21.9], 0.04, 4);
    post.taper('#e8e4dc', -10.8, 6, -20, 1.3, 17.2, 0.85, 14); post.cyl('#e8503e', -10.8, 9, -20, 1.24, 0.5, 14); post.cyl('#e8503e', -10.8, 4, -20, 1.35, 0.5, 14); group.add(post.mesh());
    return done('#3a7a8a');
  }
  if (m.skin === 'plane') {
    // 玉は背の平らな台に乗る。機首は進む向き
    const yaw = -Math.atan2(m.b[2] - m.a[2], m.b[0] - m.a[0]);
    deck('#e8503e'); g.add(b.mesh()); gates(g, m, anim, '#f4c23a');
    const q = new Bag(), lamp = new Bag();
    q.body('#f4f2ea', 0.3, -2.1, 0, 7.6, 1.95, 2.3, 0.95); q.body('#4a90c8', 0.3, -1.45, 0, 7.0, 0.3, 2.34, 0.1);
    q.ball('#f4f2ea', 3.9, -1.2, 0, 1.0, 0.92, 1.12, 0, 2); q.ball('#3a5a7a', 4.35, -0.85, 0, 0.55, 0.38, 0.75, 0, 2);
    for (const s of [-1, 1]) {
      q.body('#e8503e', -0.1, -1.55, s * 3.2, 2.0, 0.22, 4.6, 0.1, s * 0.3, 0); q.body('#f4f2ea', 0.3, -2.2, s * 2.7, 1.5, 0.6, 0.65, 0.3);
      q.body('#e8503e', -3.6, -0.9, s * 1.5, 1.0, 0.16, 2.0, 0.08, s * 0.35);
      for (let x = -1.8; x <= 2.6; x += 0.55) lamp.box('#ffe2a0', x, -0.95, s * 1.17, 0.3, 0.3, 0.03);
      lamp.ball(s < 0 ? '#ff4030' : '#40ff90', -0.9, -1.4, s * 5.4, 0.2);
    }
    q.body('#e8503e', -3.6, -0.5, 0, 1.3, 2.0, 0.2, 0.25, 0, 0.6); lamp.ball('#ffffff', -3.95, 1.55, 0, 0.16);
    const fu = new THREE.Group(); fu.add(q.mesh(), lamp.mesh(once('planelamp', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), false)); fu.rotation.y = yaw; g.add(fu);
    const prop = [-1, 1].map((s) => { const p = new Bag(); p.box('#4a4a5a', 0, 0, 0, 0.06, 1.3, 0.14); p.box('#4a4a5a', 0, 0, 0, 0.06, 0.14, 1.3); const o = p.mesh(M0(), false); o.position.set(1.1, -1.9, s * 2.7); fu.add(o); return o; });
    anim.push((t) => { prop.forEach((o) => { o.rotation.x = t * (m.going ? 24 : 5); }); });
    g.position.set(m.px, m.py, m.pz); follow(); return g;
  }
  if (m.type === 'disc') {
    b.cyl('#8a8498', 0, -0.09, 0, m.r, 0.18, 40); b.cyl('#ffd23a', 0, 0.003, 0, m.r * 0.92, 0.006, 40); b.cyl('#77708a', 0, 0.006, 0, m.r * 0.82, 0.008, 40);
    for (const s of [-0.55, 0.55]) b.box('#f4f0e4', 0, 0.012, s, m.r * 1.5, 0.008, 0.16);
    for (const s of [-0.5, 0.2, 0.9]) b.box('#ffd23a', s, 0.012, 0, 0.3, 0.008, 0.5);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  }
  if (m.skin === 'roller') {
    b.cyl('#8a8a98', -0.25, 0.3, 0, 0.3, 0.84, 16, Math.PI / 2); b.body('#f4b82a', 0.15, 0.32, 0, 0.8, 0.32, 0.6, 0.12); b.cyl('#23222c', 0.3, 0.2, 0.34, 0.2, 0.16, 10, Math.PI / 2); b.cyl('#23222c', 0.3, 0.2, -0.34, 0.2, 0.16, 10, Math.PI / 2);
    person(b, 0.2, 0.5, 0, '#f4a02a', '#ffd23a', -1.57, 0.7);
    g.add(b.mesh()); follow(); return g;
  }
  if (m.skin === 'cart') {
    b.body('#f4f0e4', 0, 0.2, 0, 0.8, 0.45, 0.65, 0.1); wheel(b, 0, 0.18, 0.36, 0.18, 'z', 0.08); wheel(b, 0, 0.18, -0.36, 0.18, 'z', 0.08);
    b.cyl('#888', 0, 1.0, 0, 0.025, 0.8, 5); b.taper('#e8503e', 0, 1.45, 0, 0.6, 0.3, 0.05, 10); b.ball('#ff9ac0', -0.2, 0.75, 0, 0.12); b.ball('#fff2a0', 0.05, 0.75, 0.1, 0.12);
    g.add(b.mesh()); follow(); return g;
  }
  if (m.skin === 'case') {
    b.body('#3a90a0', 0, 0, 0, 0.62, 0.5, 0.36, 0.12); b.box('#f4c23a', 0, 0.25, 0, 0.12, 0.52, 0.38); b.box('#333', 0, 0.55, 0, 0.22, 0.09, 0.07);
    g.add(b.mesh()); follow(); return g;
  }
  if (m.skin === 'fountain') {
    b.cyl('#e8dcc8', 0, 0.18, 0, m.r, 0.36, 28); b.cyl('#4ab0d8', 0, 0.37, 0, m.r * 0.84, 0.03, 28); b.cyl('#e8dcc8', 0, 0.6, 0, 0.16, 0.5, 12); b.taper('#e8dcc8', 0, 0.86, 0, 0.3, 0.14, 1.6, 16);
    g.add(b.mesh()); g.position.set(m.px, m.py, m.pz);
    const jm = new THREE.MeshStandardMaterial({ color: '#d8f4ff', emissive: '#4a9ad8', emissiveIntensity: 0.25, transparent: true, opacity: 0.8 }), drops = new THREE.InstancedMesh(BALL(0), jm, 48), o = new THREE.Object3D(); drops.userData.fx = true; drops.frustumCulled = false; g.add(drops);
    st.water = jm;
    anim.push((t, w) => { const boost = m.hit && w.t - m.hit < 1.2 ? 0.8 : 0; for (let i = 0; i < 48; i++) { const a = i % 8 / 8 * TAU, q = (t * 0.8 + i * 0.137) % 1; o.position.set(Math.cos(a) * q * 0.85, 0.95 + q * (4 + boost * 3) * (1 - q) - q * 0.5, Math.sin(a) * q * 0.85); o.scale.setScalar(0.07 * (1.1 - q * 0.4)); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; });
    return g;
  }
  if (m.type === 'hammer') {
    const arm = new THREE.Group(); b.cyl('#33333c', 0, -m.len / 2, 0, 0.035, m.len, 6); b.box('#f4b82a', 0, -m.len + 0.44, 0, 0.2, 0.24, 0.2);
    b.box('#c89050', 0, -m.len, 0, 0.56, 0.5, 0.56); b.box('#8a5c34', 0, -m.len, 0, 0.6, 0.1, 0.6); b.box('#e8503e', 0, -m.len + 0.27, 0, 0.6, 0.06, 0.12);
    arm.add(b.mesh()); arm.position.set(m.x, m.y, m.z); g.add(arm);
    const f = new Bag(); f.box('#f4b82a', m.x, m.y + 0.1, m.z, 0.24, 0.24, 3.2); for (const s of [-1.5, 1.5]) f.box('#c8403a', m.x, (m.y + 9) / 2, m.z + s, 0.14, m.y - 9, 0.14); g.add(f.mesh());
    anim.push(() => { arm.rotation.z = m.th; }); return g;
  }
  return null;
}
const st = {};

/* ---- 時刻。朝 → 昼 → 夕 → 夜 ---- */
const LOOK = [
  { sun: '#ffbe96', p: 2.3, pos: [-34, 17, 6], haze: '#9ab8ee', fill: 0.75, up: '#6a96ff', night: 0.04 },
  { sun: '#fff6e4', p: 3.3, pos: [-14, 46, 14], haze: '#e8eef2', fill: 0.3, up: '#cfe4ff', night: 0 },
  { sun: '#ff7428', p: 3.2, pos: [34, 13, -6], haze: '#f4784a', fill: 0.45, up: '#7450a8', night: 0.3 },
  { sun: '#8aa4ff', p: 0.9, pos: [-16, 40, 22], haze: '#141c48', fill: 0.75, up: '#4a5ab0', night: 1 },
];
const PHASE = [0, 0, 0.3, 0.6, 1, 1.3, 1.8, 2, 2.1];

// 玉のまわりの光の輪。外側の暗い縁で、明るい床でも輪郭が立つ
function halo(kit) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [a, col] of [[0, 'rgba(10,10,30,.5)'], [0.36, 'rgba(10,10,30,.55)'], [0.46, 'rgba(255,246,190,0)'], [0.56, 'rgba(255,246,190,1)'], [0.66, 'rgba(255,246,190,.95)'], [0.76, 'rgba(10,10,30,.4)'], [1, 'rgba(10,10,30,0)']]) q.addColorStop(a, col);
  g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false, toneMapped: false }));
  m.userData.fx = true; m.renderOrder = 2; kit.group.add(m);
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
  kit.anim.push((time, w) => { const b = w.ball, plane = w.movers.find((q) => q.skin === 'plane'); m.visible = b.ground && !b.dead; if (!m.visible) return; m.scale.setScalar(1 + 0.9 * smooth(0.05, 0.5, plane.s)); n.set(b.nx || 0, b.ny || 1, b.nz || 0).normalize(); m.quaternion.setFromUnitVectors(up, n); m.position.set(b.x, b.y, b.z).addScaledVector(n, -0.27); });
}
// 隠れた小ネタ。見つけると動く
function secrets(kit) {
  const add = (id, make, x, y, z, move) => {
    const b = new Bag(); make(b); const o = b.mesh(M0(), false); o.position.set(x, y, z); kit.group.add(o); let at = null;
    kit.anim.push((t, w) => { const got = w.machi && w.machi[id]; move(o, got ? w.t - got : -1, t, y); });
  };
  add('cat', (b) => { b.ball('#f0a040', 0, 0.2, 0, 0.26, 0.2, 0.2); b.ball('#f0a040', 0.22, 0.42, 0, 0.16); for (const s of [-0.09, 0.09]) b.taper('#c87828', 0.22, 0.6, s, 0.06, 0.12, 0.05, 4); b.stick('#f0a040', [-0.2, 0.2, 0], [-0.48, 0.45, 0], 0.045); for (const s of [-0.06, 0.06]) b.ball('#222', 0.36, 0.45, s, 0.025); }, 16.7, 0, 22.3, (o, a, t, y) => { o.position.y = y + (a >= 0 && a < 1.5 ? Math.abs(Math.sin(a * 6)) * 0.5 : 0); o.rotation.y = a >= 0 ? a * 3 % TAU : 0; });
  add('pigeon', (b) => { for (const [x, z] of [[0, 0], [0.5, 0.3], [-0.3, 0.5], [0.3, -0.4], [-0.5, -0.1], [0.7, -0.1]]) { b.ball('#8a90a8', x, 0.14, z, 0.16, 0.12, 0.11); b.ball('#6a7088', x + 0.13, 0.27, z, 0.08); b.ball('#ff9a3a', x + 0.21, 0.26, z, 0.03); } }, 13.2, 8, -11.4, (o, a, t, y) => { o.position.y = y + (a > 0 ? Math.min(7, a * a * 3) : 0); o.visible = a < 0 || a < 2; o.scale.setScalar(a > 0 ? 1 + a * 0.3 : 1); });
  add('lunch', (b) => { b.box('#fbfbf4', 0, 0, 0, 0.34, 0.1, 0.34); b.ball('#e8503e', 0, 0.1, 0, 0.09); b.ball('#f4c23a', 0.1, 0.08, 0.08, 0.07); }, 10.6, 9.3, -0.3, (o, a, t, y) => { o.position.y = y + (a >= 0 && a < 1 ? Math.sin(a * Math.PI) * 0.8 : 0); o.rotation.y = a > 0 ? a * 6 % TAU : 0; });
  add('duck', (b) => { b.ball('#ffd83a', 0, 0.18, 0, 0.24, 0.18, 0.2); b.ball('#ffd83a', 0.16, 0.42, 0, 0.14); b.ball('#ff8a2a', 0.32, 0.4, 0, 0.08, 0.04, 0.07); for (const s of [-0.07, 0.07]) b.ball('#222', 0.26, 0.47, s, 0.025); }, -3, 12, -25.3, (o, a, t, y) => { o.visible = a >= 0; o.position.y = y + (a >= 0 && a < 1 ? Math.sin(a * Math.PI) * 1.2 : 0); });
  add('dog', (b) => { b.ball('#c98a4a', 0, 0.22, 0, 0.3, 0.22, 0.22); b.ball('#c98a4a', 0.24, 0.5, 0, 0.2); for (const s of [-0.17, 0.17]) b.ball('#5a3a26', 0.2, 0.55, s, 0.07, 0.15, 0.07); b.ball('#222', 0.44, 0.47, 0, 0.05); b.cyl('#2a3a6a', 0.24, 0.72, 0, 0.14, 0.08, 10); }, -10.55, 16, -21.3, (o, a, t, y) => { o.position.y = y + (a >= 0 && a < 1.6 ? Math.abs(Math.sin(a * 8)) * 0.3 : 0); });
}

export default {
  ground: GY,
  dust: [0.05, 0.08, '#fff0c8'],
  floor: { main: ['#a89888', '#9c8c7e'], parlor: ['#8c8496', '#817a8c'], station: ['#b8aec0', '#aca2b6'], sweets: ['#a8b4c4', '#9ca8ba'], court: ['#b8845a', '#ac7a52'], tower: ['#b8524a', '#a84842'], fair: ['#e0b898', '#d4aa8c'], slide: ['#8fb8c0', '#84adb8'], chute: ['#b8d4e8', '#a8c8e0'] },
  trim: { color: '#fff0d8', roughness: 0.6 },
  rail: { color: '#ffc040', roughness: 0.45 },
  // 鉄骨と管制塔の上は薄い板にして、下や向こうを走る玉が隠れないようにする
  skirt: (w) => w.cell.mat === 'tower' || w.cell.mat === 'slide' ? 0.35 : Infinity,
  mat(name) {
    return once('mat' + name, () => new THREE.MeshStandardMaterial({ vertexColors: true, map: floorTex(name), roughness: 0.8 }));
  },
  side(name) {
    return once('side' + name, () => {
      const color = SIDE[name] || SIDE.main;
      const m = name === 'court' || name === 'tower' ? new THREE.MeshStandardMaterial({ color, map: floorTex(name), roughness: 0.85, side: THREE.DoubleSide }) : wallMat(name.length + 20, { color, side: THREE.DoubleSide });
      (st.sides ||= []).push(m); return m;
    });
  },
  mover: movers,
  goal(G, kit) {
    // 的と旗は飛行機の台に載って一緒に飛ぶ
    const g = new THREE.Group(), b = new Bag(), m = kit.world.movers.find((q) => q.skin === 'plane');
    b.cyl('#fff4e0', 0, 0.01, 0, 1.1, 0.012, 32); b.cyl('#e8503e', 0, 0.018, 0, 0.8, 0.012, 32); b.cyl('#fff4e0', 0, 0.026, 0, 0.5, 0.012, 32); b.cyl('#4a90c8', 0, 0.034, 0, 0.22, 0.012, 24);
    for (const [x, z] of [[-1.4, -1.4], [-1.4, 1.4]]) { b.cyl('#fff4e0', x, 0.8, z, 0.05, 1.6, 8); b.ball('#ffd84a', x, 1.65, z, 0.1); b.box('#e8503e', x - 0.3, 1.4, z, 0.55, 0.32, 0.03); }
    g.add(b.mesh()); g.position.set(m.px, m.py, m.pz); kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.x + 0.2, z = c.z + 0.2, b = new Bag(), on = new Bag();
    b.cyl('#4a5a70', x, c.h + 0.55, z, 0.05, 1.1, 8); b.taper('#4a5a70', x, c.h + 0.06, z, 0.16, 0.12, 0.6, 10); b.ball('#889', x, c.h + 1.2, z, 0.13);
    on.ball('#6aff9a', x, c.h + 1.2, z, 0.16); const f = on.mesh(GLOW(), false); g.add(b.mesh(), f);
    kit.anim.push((t, w) => { f.visible = w.checkIndex >= i; });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); [[0, '#5a86c8'], [0.5, '#a8c8e8'], [1, '#ffd8b8']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    st.phase = null; st.last = 0; st.k = 0;
    const map = groundTex(false), lit = groundTex(true);
    const gm = new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: lit, emissiveIntensity: 0, roughness: 0.9 });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(G0.s, G0.s).rotateX(-Math.PI / 2), gm); g.position.set(G0.x + G0.s / 2, GY, G0.z + G0.s / 2); g.receiveShadow = true; kit.group.add(g); st.ground = gm;
    // 地面の外まで街の灯りが続く
    const far = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9a9288', roughness: 1 })); far.position.set(-60, GY - 0.05, -60); kit.group.add(far);
    const n = 1800, dots = new THREE.InstancedMesh(BOX(), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), n), o = new THREE.Object3D(), r = rng(99); let c = 0;
    for (let i = 0; i < n * 3 && c < n; i++) {
      const x = G0.x - 80 + r() * 200, z = G0.z - 80 + r() * 200; if (x > G0.x && x < G0.x + G0.s && z > G0.z && z < G0.z + G0.s) continue;
      const gx = Math.round(x / 6) * 6 + (r() - 0.5) * 0.4, snap = r() < 0.5;
      o.position.set(snap ? gx : x, GY + 0.1, snap ? z : Math.round(z / 6) * 6); o.scale.set(0.3, 0.2, 0.3); o.updateMatrix(); dots.setMatrixAt(c, o.matrix);
      dots.setColorAt(c, C(['#ffb860', '#ffd890', '#fff0c8', '#ff9850', '#a8c8ff'][Math.floor(r() * 5)])); c++;
    }
    dots.count = c; dots.frustumCulled = false; dots.visible = false; kit.group.add(dots); st.dots = dots;
    city(kit, st); places(kit, st); secrets(kit); halo(kit);
    // 朝の車と、通りを行く車
    for (const [z, x0, x1, v, col] of [[-1, -20, 34, 2.4, '#e8503e'], [11, 30, -16, 2, '#4a90c8'], [-16.5, -20, 34, 3, '#f4c23a'], [35, -30, 36, 2.6, '#f4f0e4'], [-31.5, 30, -40, 2.2, '#7ab060']]) {
      const b = new Bag(); car(b, 0, 0, 0, col, x1 > x0 ? 0 : Math.PI); const m = b.mesh(); kit.group.add(m);
      kit.anim.push((t) => { const L = Math.abs(x1 - x0), q = (t * v) % L; m.position.set(x0 + Math.sign(x1 - x0) * q, GY, z + 0.7); });
    }
    // 月
    const moon = new THREE.Mesh(BALL(2), new THREE.MeshBasicMaterial({ color: '#fff4cc', fog: false })); moon.scale.setScalar(1.6); moon.position.set(-26, 12, -28); moon.visible = false; kit.group.add(moon); st.moon = moon;
  },
  mood(t, w, env) {
    const b = w.ball, m = w.movers.find((q) => q.skin === 'plane'), s = m.s;
    const want = s > 0 ? 2.1 + 0.9 * smooth(0, 0.35, s) : PHASE[Math.max(0, Math.min(PHASE.length - 1, w.checkIndex + 1))];
    const dt = Math.abs(w.t - st.last) > 0.5 || st.phase === null ? 99 : Math.max(0, w.t - st.last); st.last = w.t;
    st.phase = st.phase === null ? want : st.phase + (want - st.phase) * (1 - Math.exp(-0.7 * dt));
    const p = st.phase, i = Math.min(2, Math.floor(p)), f = p - i, A = LOOK[i], B = LOOK[i + 1], num = (k) => A[k] + (B[k] - A[k]) * f;
    const col = (k, out) => out.set(A[k]).lerp(st.tmp.set(B[k]), f);
    st.tmp ||= new THREE.Color();
    col('sun', env.sun.color); env.sun.intensity = num('p'); env.sun.position.set(...A.pos.map((v, j) => v + (B.pos[j] - v) * f));
    col('haze', env.haze.color); col('up', env.fill.color); env.fill.groundColor.copy(env.haze.color).multiplyScalar(0.6); env.fill.intensity = num('fill');
    const night = num('night');
    env.scene.environmentIntensity = 0.8 - 0.55 * night;
    st.ground.emissiveIntensity = Math.max(0, night - 0.2) * 1.5;
    for (const q of st.sides || []) if (q.emissiveMap) q.emissiveIntensity = Math.max(0, night - 0.15) * 1.25;
    // 街の灯りは飛び立ってから奥の区画から順に点く
    st.dist.forEach((d, j) => { const on = Math.max(night > 0.2 ? 0.15 : 0, smooth(j * 0.11, j * 0.11 + 0.08, s)); d.mat.emissiveIntensity = on * 1.5; if (d.glow) d.glow.color.setScalar(0.45 + on * 2.2); });
    st.dots.visible = s > 0.3; st.moon.visible = night > 0.6; env.dust.visible = night < 0.5;
    env.bloom.strength = 0.25 + night * 0.35;
    // 飛び立つとカメラが引いて、街を見下ろす
    const k = smooth(0.05, 0.5, s);
    env.haze.near = 9 + 18 * k; env.haze.far = 44 + 56 * k;
    const cam = env.camera;
    // はしご車とクレーンに運ばれる間も、下の車が入るまで引く
    let up = 0;
    for (const q of w.movers) if (q.skin === 'ladder' || q.skin === 'crane') up = Math.max(up, Math.sin(Math.PI * q.s));
    if (cam && (k > 0 || up > 0.001 || st.k > 0)) {
      st.k = Math.max(k, up); const base = 25 * Math.max(1, Math.min(1.45, 0.95 / cam.aspect));
      cam.position.set(1, 0.98, 1).setLength(base * (1 + 0.38 * k + 0.22 * up)); cam.lookAt(0, -5 * k - 2.6 * up, 0);
      cam.fov = 30 + 14 * k; cam.far = 320; cam.updateProjectionMatrix();
    }
  },
  react(e, api) {
    if (e.type !== 'secret') return false;
    const b = api.world.ball; api.burst?.({ x: b.x, y: b.y + 0.8, z: b.z }, 24, 3, ['#ffd84a', '#ff8ab0', '#8ad0ff'], 1, 1.2, 6);
    api.sound?.event?.(e);
    return true;
  },
};
