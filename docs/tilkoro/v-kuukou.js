// 「荷物の旅」の見た目。夜明け前の受付 → ベルトの大部屋 → 仕分けの皿 → 駐機場 → 雲の上 → 南の国の受け取り台。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h), GY = -2.2, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const R = rng(2828), rr = (a, b) => a + R() * (b - a), pick = (l) => l[Math.floor(R() * l.length)];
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
const METAL = () => once('metal', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.45, flatShading: true }));
const GLOW = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 10, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  taper(c, x, y, z, r, h, top, n = 10, rx, ry, rz) { return this.add(CYL(n, top), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, d = Math.max(r, sy, sz) < 0.2 ? 0 : 1) { return this.add(BALL(d), c, x, y, z, 0, 0, 0, r, sy, sz); }
  ring(c, x, y, z, r, t, rx = Math.PI / 2, ry = 0, n = 24) { return this.add(once('tor' + r + '_' + t, () => new THREE.TorusGeometry(r, t, 5, n)), c, x, y, z, rx, ry); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize()));
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  // 上から見た輪郭を厚みのある板にする
  plate(c, pts, y, t) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    this.list.push(piece(g, c, 0, y - t, 0)); g.dispose(); return this;
  }
  mesh(m = M0(), shadow = true) {
    const o = new THREE.Mesh(mergeGeometries(this.list), m); o.castShadow = o.receiveShadow = shadow; return o;
  }
}
const put = (kit, bag, m, shadow) => { if (bag.list.length) { const o = bag.mesh(m, shadow); kit.group.add(o); return o; } };

/* ---- 人 ---- */
const SKIN = ['#f0c098', '#b87c54', '#dca478', '#8a5a3c'];
function person(b, x, y, z, { coat = '#d8402c', leg = '#27304a', hat = null, hair = '#3a2418', ry = 0, s = 1, wave = false } = {}) {
  const k = (dx, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s];
  for (const q of [-0.09, 0.09]) { const [px, pz] = k(q, 0); b.cyl(leg, px, y + 0.16 * s, pz, 0.07 * s, 0.32 * s, 6); }
  b.taper(coat, x, y + 0.52 * s, z, 0.21 * s, 0.44 * s, 0.7, 9);
  for (const q of [-0.22, 0.22]) { const up = wave && q > 0, [px, pz] = k(q, 0.02); b.cyl(coat, px, y + (up ? 0.84 : 0.54) * s, pz, 0.05 * s, 0.34 * s, 5, 0, ry, up ? -0.45 : q > 0 ? 0.3 : -0.3); }
  b.ball(pick(SKIN), x, y + 0.9 * s, z, 0.165 * s);
  const [hx, hz] = k(0, -0.03);
  if (hat) { b.ball(hat, x, y + 1.02 * s, z, 0.18 * s, 0.11 * s, 0.18 * s); b.cyl(hat, x, y + 0.99 * s, z, 0.23 * s, 0.03 * s, 10); }
  else b.ball(hair, hx, y + 0.97 * s, hz, 0.175 * s, 0.15 * s, 0.175 * s);
}

/* ---- かばん8種。白い所が品ごとの色になる ---- */
const BAGS = [
  // 旅行かばん(立てて車輪)
  (b) => { b.box('#ffffff', 0, 0.46, 0, 0.62, 0.7, 0.34); for (const x of [-0.18, 0, 0.18]) b.box('#d8d8d8', x, 0.46, 0.175, 0.05, 0.6, 0.02); b.box('#303038', 0, 0.91, 0, 0.3, 0.06, 0.08); for (const x of [-0.12, 0.12]) b.box('#303038', x, 0.85, 0, 0.04, 0.12, 0.06); for (const x of [-0.24, 0.24]) b.cyl('#202028', x, 0.07, 0, 0.07, 0.3, 8, Math.PI / 2); },
  // トランク(帯と金具)
  (b) => { b.box('#ffffff', 0, 0.25, 0, 0.95, 0.46, 0.56); for (const x of [-0.26, 0.26]) b.box('#5a3420', x, 0.25, 0, 0.1, 0.49, 0.59); for (const x of [-0.45, 0.45]) for (const z of [-0.26, 0.26]) b.box('#e8c060', x, 0.45, z, 0.1, 0.1, 0.1); b.ring('#5a3420', 0, 0.5, 0, 0.13, 0.03, 0, 0, 10); b.box('#e8f0ff', 0.04, 0.49, 0.14, 0.22, 0.02, 0.16, 0, 0.3); },
  // ギターの箱
  (b) => { b.cyl('#ffffff', -0.24, 0.16, 0, 0.34, 0.26, 14); b.cyl('#ffffff', 0.14, 0.16, 0, 0.25, 0.26, 14); b.box('#ffffff', 0.6, 0.16, 0, 0.66, 0.2, 0.2); b.box('#ffffff', 0.98, 0.16, 0, 0.2, 0.22, 0.28); for (const x of [-0.3, 0.2, 0.8]) b.box('#e8c060', x, 0.3, 0.06, 0.07, 0.02, 0.07); },
  // ベビーカー
  (b) => { b.add(once('dome', () => new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2)), '#ffffff', -0.1, 0.55, 0, 0, 0, 0.5, 0.34, 0.34, 0.3); b.box('#ffffff', 0.04, 0.45, 0, 0.6, 0.22, 0.46); b.stick('#404048', [0.3, 0.5, 0], [0.62, 0.95, 0], 0.035); b.box('#404048', 0.62, 0.96, 0, 0.06, 0.06, 0.42); for (const x of [-0.24, 0.3]) for (const z of [-0.24, 0.24]) { b.ring('#202028', x, 0.13, z, 0.11, 0.035, 0, 0, 12); b.stick('#808088', [x, 0.13, z], [0.04, 0.4, z * 0.7], 0.022); } },
  // 編みかご(ふた付き)
  (b) => { b.taper('#ffffff', 0, 0.22, 0, 0.34, 0.42, 1.2, 12); for (const y of [0.1, 0.22, 0.34]) b.ring('#c8b090', 0, y, 0, 0.36 + y * 0.15, 0.025, Math.PI / 2, 0, 14); b.ball('#f4f0e0', 0, 0.43, 0, 0.4, 0.12, 0.4); b.ring('#a07848', 0, 0.45, 0, 0.26, 0.03, 0, 0, 12); },
  // 図面の筒
  (b) => { b.cyl('#ffffff', 0, 0.17, 0, 0.17, 1.1, 12, 0, 0, Math.PI / 2); for (const x of [-0.56, 0.56]) b.cyl('#303038', x, 0.17, 0, 0.19, 0.08, 12, 0, 0, Math.PI / 2); b.box('#ffe890', 0.1, 0.34, 0, 0.26, 0.02, 0.14); },
  // 段ボール箱
  (b) => { b.box('#ffffff', 0, 0.3, 0, 0.66, 0.56, 0.6); b.box('#f0e0b0', 0, 0.585, 0, 0.67, 0.012, 0.14); b.box('#f0e0b0', 0, 0.44, 0.3, 0.14, 0.3, 0.012); b.box('#f8f8f0', -0.16, 0.3, 0.31, 0.22, 0.16, 0.012); },
  // ボストンバッグ
  (b) => { b.cyl('#ffffff', 0, 0.27, 0, 0.27, 0.8, 12, 0, 0, Math.PI / 2); b.box('#ffffff', 0, 0.14, 0, 0.8, 0.26, 0.54); for (const x of [-0.18, 0.18]) b.ring('#303038', x, 0.5, 0, 0.14, 0.03, 0, Math.PI / 2, 10); b.box('#303038', 0, 0.54, 0, 0.5, 0.03, 0.04); },
];
const TINT = ['#e8483a', '#2a9ab8', '#f4b030', '#6a58c8', '#3aa860', '#e86898', '#c87840', '#4a70d8', '#d8c8a0'];
const BROWN = ['#b8784a', '#a85a38', '#8a6a48', '#c89060'];
const WOVEN = ['#e0b878', '#c89858'], CARD = ['#d8a868', '#c89860'];
const tintOf = (i) => (i === 1 ? pick(BROWN) : i === 4 ? pick(WOVEN) : i === 6 ? pick(CARD) : pick(TINT));
const bagGeo = (i) => once('bag' + i, () => { const b = new Bag(); BAGS[i](b); return mergeGeometries(b.list); });

/* ---- 道の点と、視線をさえぎらない置き場所 ---- */
function roadPoints(kit) {
  const { lv, world } = kit, pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 3) pts.push(s.pts[i]);
  for (const m of world.movers) {
    if (m.type === 'tray') for (let k = 0; k <= 1.001; k += 0.05) pts.push([m.a[0] + (m.b[0] - m.a[0]) * k, m.a[1] + (m.b[1] - m.a[1]) * k + (m.skin === 'jet' ? 11 * Math.sin(Math.PI * k) ** 2 : 0), m.a[2] + (m.b[2] - m.a[2]) * k]);
    if (m.type === 'disc') for (let a = 0; a < TAU; a += 0.4) for (const q of [0.5, 0.95]) pts.push([m.x + Math.cos(a) * m.r * q, m.y, m.z + Math.sin(a) * m.r * q]);
  }
  return pts;
}
// 中心 (x,y,z) 半径 r の物が、道そのものにも、道を見る視線にもかからないか
function clear(pts, x, y, z, r) {
  for (const [px, py, pz] of pts) {
    const dx = x - px, dy = y - py - 0.4, dz = z - pz;
    const t = Math.max(0, (dx + dz) * 0.58 + dy * 0.57);
    if (Math.hypot(dx - t * 0.58, dy - t * 0.57, dz - t * 0.58) < r) return false;
  }
  return true;
}

/* ---- 床とベルトの模様。1枚が4マス ---- */
const speckle = (g, r, n, m, a) => { for (let i = 0; i < m; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,30,30' : '255,250,240'},${a * r()})`; g.beginPath(); g.arc(r() * n, r() * n, 1 + r() * 3, 0, TAU); g.fill(); } };
const PAINT = {
  // 磨いた石。大きな菱の象嵌
  station: (g, r, n) => {
    g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, n, n); speckle(g, r, n, 900, 0.22);
    g.strokeStyle = 'rgba(120,90,70,.35)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.strokeRect(i * n / 2 - n / 2, 0, n / 2, n); g.strokeRect(0, i * n / 2 - n / 2, n, n / 2); }
    g.fillStyle = '#b86858'; for (const [x, y] of [[n / 4, n / 4], [n * 3 / 4, n * 3 / 4]]) { g.beginPath(); g.moveTo(x, y - 90); g.lineTo(x + 90, y); g.lineTo(x, y + 90); g.lineTo(x - 90, y); g.fill(); }
    g.fillStyle = '#5a7890'; for (const [x, y] of [[n * 3 / 4, n / 4], [n / 4, n * 3 / 4]]) { g.beginPath(); g.arc(x, y, 34, 0, TAU); g.fill(); }
  },
  // はかりの台。すべり止めの丸
  parlor: (g, r, n) => { g.fillStyle = '#c8d0d8'; g.fillRect(0, 0, n, n); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = 'rgba(70,80,100,.5)'; g.beginPath(); g.arc((x + (y % 2) / 2) * n / 16, (y + 0.5) * n / 16, 9, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc((x + (y % 2) / 2) * n / 16 - 2, (y + 0.5) * n / 16 - 3, 5, 0, TAU); g.fill(); } },
  // 縞鋼板
  fair: (g, r, n) => {
    g.fillStyle = '#9aa6b8'; g.fillRect(0, 0, n, n); speckle(g, r, n, 300, 0.2);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.save(); g.translate((x + 0.5) * n / 8, (y + 0.5) * n / 8); g.rotate((x + y) % 2 ? 0.8 : -0.8); g.fillStyle = '#e8eef8'; g.fillRect(-38, -8, 76, 12); g.fillStyle = 'rgba(30,40,70,.5)'; g.fillRect(-38, 4, 76, 5); g.restore(); }
  },
  // 黄と黒の縞で縁どった機械の床
  court: (g, r, n) => {
    g.fillStyle = '#f4c428'; g.fillRect(0, 0, n, n); g.fillStyle = '#2a2830';
    for (let k = -n; k < n * 2; k += n / 4) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + n / 8, 0); g.lineTo(k + n / 8 - n, n); g.lineTo(k - n, n); g.fill(); }
    g.fillStyle = '#8890a0'; g.fillRect(n * 0.09, n * 0.09, n * 0.82, n * 0.82); speckle(g, r, n, 500, 0.3);
  },
  // ぬれたアスファルトと黄色い誘導線
  tower: (g, r, n) => {
    g.fillStyle = '#56607a'; g.fillRect(0, 0, n, n); speckle(g, r, n, 2600, 0.45);
    for (let i = 0; i < 14; i++) { const x = r() * n, y = r() * n, q = g.createRadialGradient(x, y, 0, x, y, 90 + r() * 90); q.addColorStop(0, 'rgba(160,190,240,.35)'); q.addColorStop(1, 'rgba(160,190,240,0)'); g.fillStyle = q; g.fillRect(x - 200, y - 200, 400, 400); }
    g.fillStyle = '#ffd030'; g.fillRect(0, n * 0.62, n, 22); g.fillStyle = '#f8f4e8'; for (let i = 0; i < 4; i++) g.fillRect(i * n / 4 + 20, n * 0.12, n / 8, 14);
  },
  // 荷物室の木の床と金具
  sweets: (g, r, n) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#d8a868', '#c89458', '#e0b478'][i % 3]; g.fillRect(0, i * n / 8, n, n / 8); g.fillStyle = 'rgba(70,40,20,.5)'; g.fillRect(0, i * n / 8, n, 4); g.fillRect(((i * 397) % 1000) / 1000 * n, i * n / 8, 4, n / 8); }
    speckle(g, r, n, 300, 0.25); g.fillStyle = '#a0a8b8'; for (const x of [n * 0.25, n * 0.75]) { g.fillRect(x - 14, 0, 28, n); g.fillStyle = '#505868'; for (let y = 30; y < n; y += 90) g.fillRect(x - 7, y, 14, 34); g.fillStyle = '#a0a8b8'; }
  },
  // 南の国の色タイル
  slide: (g, r, n) => {
    const u = n / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const a = (x + y) % 2; g.fillStyle = a ? '#fdf4dc' : '#f4e4c4'; g.fillRect(x * u, y * u, u, u); g.save(); g.translate(x * u + u / 2, y * u + u / 2);
      if (a) { g.fillStyle = '#1ca8b0'; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -u * 0.22, u * 0.1, u * 0.2, 0, 0, TAU); g.fill(); } g.fillStyle = '#ff7a50'; g.beginPath(); g.arc(0, 0, u * 0.1, 0, TAU); g.fill(); }
      else { g.strokeStyle = '#e8785a'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, u * 0.2, 0, TAU); g.stroke(); }
      g.restore(); g.strokeStyle = 'rgba(150,110,80,.6)'; g.lineWidth = 5; g.strokeRect(x * u, y * u, u, u);
    }
  },
  // 迎えの広間の編んだ敷物
  table: (g, r, n) => {
    g.fillStyle = '#e86850'; g.fillRect(0, 0, n, n); const u = n / 16;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? 'rgba(255,220,160,.35)' : 'rgba(110,20,40,.18)'; g.fillRect(x * u + 3, y * u + 3, u - 6, u - 6); }
    g.fillStyle = '#ffd860'; for (const k of [0.25, 0.75]) { g.fillRect(0, n * k - 12, n, 24); g.fillStyle = '#20a0a0'; g.fillRect(0, n * k + 16, n, 12); g.fillStyle = '#ffd860'; }
  },
  chute: (g, r, n) => { g.fillStyle = '#d8e0ea'; g.fillRect(0, 0, n, n); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(70,90,130,.5)'; g.fillRect(i * n / 8, 0, 10, n); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(i * n / 8 + 16, 0, 16, n); } speckle(g, r, n, 200, 0.15); },
  // 黒いゴムのベルト。横の筋と流れの矢印
  belt: (g, r, n) => {
    g.fillStyle = '#3a3a48'; g.fillRect(0, 0, n, n); speckle(g, r, n, 700, 0.18);
    for (let i = 0; i < 16; i++) { g.fillStyle = '#54546a'; g.fillRect(i * n / 16, 0, 16, n); g.fillStyle = '#20202a'; g.fillRect(i * n / 16 + 16, 0, 8, n); }
    g.strokeStyle = '#ffd040'; g.lineWidth = 22; g.lineCap = 'round'; for (const x of [n * 0.2, n * 0.7]) { g.beginPath(); g.moveTo(x - 46, n / 2 - 90); g.lineTo(x + 46, n / 2); g.lineTo(x - 46, n / 2 + 90); g.stroke(); }
  },
};
const tile = (name) => once('tex' + name, () => canvasTex(1024, (g, n) => PAINT[name](g, rng(name.length * 631 + 7), n)));
const SIDE = { main: '#6a7488', station: '#a85848', parlor: '#7888a0', fair: '#5a6480', court: '#c89820', tower: '#39415a', sweets: '#8a5a38', slide: '#2a9aa0', table: '#b84838', chute: '#8898b0', belt1: '#c8ccd8', belt2: '#c8ccd8', belt3: '#c8ccd8', loader: '#f4b828' };
const BELT_SPEED = { belt1: 2.2, belt2: 2.2, belt3: 1.2, loader: 2.4 };

/* ---- まわりの飾りのベルト。かばんが流れる ---- */
// [点の列, 速さ]
const DECO = [
  [[[24, -1, 14], [12, -1, 14], [4, 0.5, 14]], 1.6],
  [[[11, 1.6, 22], [11, 2.2, 12], [11, 0, 2], [11, 0, -8]], -1.4],
  [[[28, 1.4, 10], [20, 3.2, 4], [6, 3.2, 4], [0, 1, 4]], 1.8],
  [[[22, -0.6, -4], [22, 4.4, 6], [22, 4.4, 17]], 1.2],
  [[[26, 7.4, 2], [10, 7.4, 2], [2, 9.6, 2], [-6, 9.6, 2]], -1.6],
  [[[8, 1.4, 21], [8, 3.4, 13], [8, 3.4, -2]], 1.5],
  [[[20, 1, -2], [2, 1, -2], [-6, 3, -2]], -2],
  [[[2, -1.6, 18], [2, 1.4, 6], [-4, 2.6, -6]], 1.3],
  [[[30, 0, 4], [30, 0, 17], [18, -1.6, 19], [2, -1.6, 22]], 1.5],
];
function decoBelts(kit, pts) {
  const rubber = new Bag(), steel = new Bag(), posts = new Bag(), runs = [];
  for (const [line, speed] of DECO) {
    // 道の視線にかかる所は切り取る
    let run = [];
    const flush = () => { if (run.length > 3) runs.push({ run, speed }); run = []; };
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.8);
      for (let k = 0; k < n; k++) {
        const p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * (k / n));
        if (clear(pts, p[0], p[1] + 0.3, p[2], 1.9)) run.push(p); else flush();
      }
    }
    flush();
  }
  for (const { run } of runs) {
    for (let i = 0; i + 1 < run.length; i++) {
      const a = run[i], b = run[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), ry = Math.atan2(-dz, dx), rz = Math.atan2(dy, Math.hypot(dx, dz));
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], o = [dz / Math.hypot(dx, dz) * 0.66, -dx / Math.hypot(dx, dz) * 0.66];
      rubber.box(i % 2 ? '#40404e' : '#32323e', m[0], m[1] - 0.09, m[2], l + 0.03, 0.14, 1.2, 0, ry, rz);
      for (const s of [-1, 1]) steel.box('#c8d0e0', m[0] + o[0] * s, m[1] - 0.04, m[2] + o[1] * s, l + 0.03, 0.2, 0.1, 0, ry, rz);
      if (i % 5 === 2) for (const s of [-1, 1]) posts.stick(i % 10 === 2 ? '#e0a028' : '#506088', [m[0] + o[0] * s, GY, m[2] + o[1] * s], [m[0] + o[0] * s, m[1] - 0.1, m[2] + o[1] * s], 0.09);
    }
    for (const p of [run[0], run[run.length - 1]]) { const q = p === run[0] ? run[1] : run[run.length - 2], ry = Math.atan2(-(q[2] - p[2]), q[0] - p[0]); steel.cyl('#e8ecf4', p[0], p[1] - 0.14, p[2], 0.2, 1.44, 10, Math.PI / 2, ry); }
  }
  put(kit, rubber); put(kit, steel, METAL()); put(kit, posts);
  // かばんを種類ごとに1回の描画で流す
  const items = BAGS.map(() => []);
  for (const r of runs) {
    const len = [0]; for (let i = 1; i < r.run.length; i++) len.push(len[i - 1] + Math.hypot(...[0, 1, 2].map((q) => r.run[i][q] - r.run[i - 1][q])));
    r.len = len; const total = len[len.length - 1];
    for (let s = rr(0, 1); s < total; s += rr(1.7, 2.4)) { const t = Math.floor(R() * BAGS.length); items[t].push({ r, s, color: tintOf(t), turn: rr(-0.4, 0.4) }); }
  }
  const O = new THREE.Object3D(), meshes = items.map((list, t) => {
    const im = new THREE.InstancedMesh(bagGeo(t), M0(), Math.max(1, list.length)); im.count = list.length; im.frustumCulled = false;
    list.forEach((it, i) => im.setColorAt(i, C(it.color))); kit.group.add(im); return im;
  });
  kit.anim.push((time) => {
    items.forEach((list, t) => {
      list.forEach((it, i) => {
        const { run, len, speed } = it.r, total = len[len.length - 1], s = (((it.s + time * speed) % total) + total) % total;
        let k = 1; while (k < len.length - 1 && len[k] < s) k++;
        const a = run[k - 1], b = run[k], f = (s - len[k - 1]) / (len[k] - len[k - 1] || 1);
        O.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 0.02, a[2] + (b[2] - a[2]) * f);
        O.rotation.set(0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]) + it.turn, 0);
        // 端では縮んで、ふっと出入りする
        O.scale.setScalar(1.05 * Math.min(1, s * 2, (total - s) * 2)); O.updateMatrix(); meshes[t].setMatrixAt(i, O.matrix);
      });
      meshes[t].instanceMatrix.needsUpdate = true;
    });
  });
}

/* ---- 地面。区画ごとに素材を変える ---- */
const G0 = { x: -100, z: -76, s: 168 };
const groundTex = () => canvasTex(2048, (g, n) => {
  const k = n / G0.s, X = (x) => (x - G0.x) * k, Z = (z) => (z - G0.z) * k, r = rng(77);
  const rect = (col, x, z, w, d) => { g.fillStyle = col; g.fillRect(X(x), Z(z), w * k, d * k); };
  rect('#68708e', G0.x, G0.z, G0.s, G0.s); speckle(g, r, n, 9000, 0.3);
  // 誘導路と滑走路
  rect('#545c7a', -58, -40, 56, 76); g.strokeStyle = '#ffd030'; g.lineWidth = 0.35 * k;
  for (const off of [0, 9]) { g.beginPath(); g.moveTo(X(-2), Z(16 + off)); g.bezierCurveTo(X(-20), Z(16 + off), X(-20), Z(2 + off), X(-58), Z(2 + off)); g.stroke(); }
  rect('#464c68', -60, -20, 36, 14); for (let x = -58; x < -26; x += 5) rect('#f4f0e0', x, -13.4, 2.6, 0.7); for (let z = -19; z < -7; z += 1.6) rect('#f4f0e0', -30, z, 4, 0.8);
  // ベルトの部屋のコンクリート
  rect('#6a6478', -2, -12, 40, 40); g.strokeStyle = 'rgba(30,26,50,.35)'; g.lineWidth = 0.14 * k;
  for (let x = -2; x <= 38; x += 4) { g.beginPath(); g.moveTo(X(x), Z(-12)); g.lineTo(X(x), Z(28)); g.stroke(); } for (let z = -12; z <= 28; z += 4) { g.beginPath(); g.moveTo(X(-2), Z(z)); g.lineTo(X(38), Z(z)); g.stroke(); }
  for (const z of [-6, 11, 17]) rect('#e0a830', -2, z, 40, 0.25);
  // ロビーの石
  for (let z = 14; z < 46; z += 3) for (let x = 22; x < 56; x += 3) rect((x + z) % 2 ? '#c8b8a8' : '#b8a8a0', x, z, 2.9, 2.9);
  // 南の国。砂と海
  const sand = (col, pts) => { g.fillStyle = col; g.beginPath(); g.moveTo(X(pts[0][0]), Z(pts[0][1])); for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; g.quadraticCurveTo(X((a[0] + b[0]) / 2 + 3), Z((a[1] + b[1]) / 2 - 2), X(b[0]), Z(b[1])); } g.closePath(); g.fill(); };
  sand('#f4dca0', [[-56, -76], [-54, -40], [-58, -14], [-64, 8], [-100, 20], [-100, -76]]);
  sand('#fff6e0', [[-78, -76], [-80, -44], [-84, -20], [-82, 0], [-100, 6], [-100, -76]]);
  sand('#38c8c0', [[-81, -76], [-83, -44], [-87, -20], [-85, -2], [-100, 2], [-100, -76]]);
  sand('#1890b8', [[-89, -76], [-92, -30], [-93, -8], [-100, -4], [-100, -76]]);
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? '#e8c880' : '#fff0c8'; g.fillRect(X(-78 + r() * 22), Z(-70 + r() * 66), 2 + r() * 4, 2 + r() * 3); }
  g.fillStyle = '#58b060'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(X(-78 + r() * 20), Z(-70 + r() * 30), (0.6 + r() * 1.8) * k, 0, TAU); g.fill(); }
}, true);

/* ---- 場所ごとの飾り ---- */
// 路面の台と、それを支える足
function deck(b, x0, x1, z0, z1, y, top, side) {
  b.box(side, (x0 + x1) / 2, y - 0.25, (z0 + z1) / 2, x1 - x0, 0.42, z1 - z0); b.box(top, (x0 + x1) / 2, y - 0.02, (z0 + z1) / 2, x1 - x0 - 0.3, 0.05, z1 - z0 - 0.3);
  for (let x = x0 + 0.8; x < x1; x += 4) for (const z of [z0 + 0.5, z1 - 0.5]) b.cyl('#6a7090', x, (y - 0.4 + GY) / 2, z, 0.16, y - 0.4 - GY, 7);
}
// 土台の下の柱。道の下を支えて宙に浮かないようにする
function pillars(kit, pts) {
  const b = new Bag(), seen = new Set();
  for (const [x, y, z] of pts) {
    const key = Math.round(x / 3.4) + ',' + Math.round(z / 3.4);
    if (seen.has(key) || y > 9 || y < 0 || (x < -36 && x > -61) || (x > 17.6 && z > 18)) continue;
    seen.add(key);
    b.cyl('#59607c', x, (y - 0.7 + GY) / 2, z, 0.14, y - 0.7 - GY, 7); b.box('#e0a830', x, y - 0.8, z, 0.5, 0.14, 0.5); b.box('#59607c', x, GY + 0.1, z, 0.6, 0.2, 0.6);
  }
  put(kit, b);
}

function lobby(kit, pts, st) {
  const b = new Bag(), glow = new Bag(), Y = 3;
  // 受付の後ろの床。下は石の台にして床までつなげる
  const plinth = (x, z, w, d, top, c = '#8a6878') => { b.box(c, x, (top + GY) / 2, z, w, top - GY, d); b.box('#e0a830', x, top - 0.12, z, w + 0.12, 0.14, d + 0.12); b.box('#4c3c5c', x, GY + 0.2, z, w + 0.16, 0.4, d + 0.16); };
  plinth(31, 16.4, 16, 6.6, Y - 0.1); b.box('#f0e0c8', 31, Y - 0.08, 16.4, 15.6, 0.04, 6.2);
  plinth(33, 23, 5.6, 5.6, Y - 0.3); plinth(28.5, 23, 2.8, 3.6, Y - 0.3, '#5a5480');
  for (const [x0, x1, h] of [[18, 20.2, 3.75], [20.2, 22.4, 3.35], [22.4, 24.6, 2.95], [24.6, 27.2, 2.55]]) plinth((x0 + x1) / 2, 23, x1 - x0 - 0.16, 2.4, h, '#5a5480');
  for (const z of [20.4, 23, 25.7]) b.box('#e0a830', 35.82, 0.2, z, 0.08, 4.6, 0.16);
  for (const x of [30.4, 33.2, 35.7]) b.box('#e0a830', x, 0.2, 25.82, 0.16, 4.6, 0.08);
  for (let z = 21; z < 26; z += 1.3) b.box('#ffd890', 35.82, 0.9, z, 0.06, 0.9, 0.7);
  for (let x = 31; x < 36; x += 1.3) b.box('#ffd890', x, 0.9, 25.82, 0.7, 0.9, 0.06);
  // 大きなガラス窓の壁、柱、天井の梁
  const WZ = 13.1;
  b.box('#506088', 34, (Y + 0.7 + GY) / 2, WZ - 0.2, 20, Y + 0.7 - GY, 0.4); b.box('#e0a830', 34, Y + 0.75, WZ, 20, 0.14, 0.2);
  for (let x = 26.5; x < 44; x += 2.5) b.box('#e8d8c0', x, Y + 4.2, WZ + 0.06, 0.1, 6.8, 0.1);
  for (const y of [3.1, 7.6]) b.box('#e8d8c0', 34, Y + y, WZ + 0.06, 20, y > 5 ? 0.5 : 0.1, 0.16);
  for (const x of [24, 34, 44]) { b.cyl('#f0e4d4', x, (Y + 8.2 + GY) / 2, WZ + 0.3, 0.42, Y + 8.2 - GY, 12); for (const y of [Y + 0.2, Y + 7.6]) b.cyl('#e0a830', x, y, WZ + 0.3, 0.52, 0.3, 12); b.stick('#343a5c', [x, Y + 7.9, WZ + 0.3], [x, Y + 9.2, WZ + 5], 0.14); }
  // 窓の外。夜明けの空と旅客機
  const view = canvasTex(1024, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, '#24306c'); q.addColorStop(0.42, '#8868a8'); q.addColorStop(0.66, '#ff9c80'); q.addColorStop(0.76, '#ffe0a0'); q.addColorStop(0.761, '#4a4670'); q.addColorStop(1, '#2c2c50'); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024);
    const oval = (c, x, y, rx, ry, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
    const poly = (c, l) => { g.fillStyle = c; g.beginPath(); l.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); };
    for (let i = 0; i < 14; i++) oval('rgba(255,190,170,.45)', (i * 263) % 1024, 420 + (i % 5) * 50, 90 + (i % 3) * 40, 14);
    g.fillStyle = '#383460'; g.fillRect(840, 420, 22, 360); oval('#383460', 851, 415, 46, 30); oval('#a0f0ff', 851, 415, 36, 9);
    // 画面は横長に引き伸ばすので、縦を高めに描く
    poly('#20408a', [[560, 560], [640, 250], [700, 250], [690, 580]]); oval('#ffd040', 658, 340, 18, 40);
    oval('#eef0fc', 430, 620, 270, 88); oval('#c8c8e4', 430, 660, 240, 40);
    g.fillStyle = '#e85848'; g.fillRect(200, 628, 480, 16);
    for (let x = 230; x < 620; x += 34) oval('#384878', x, 590, 9, 20);
    oval('#384878', 190, 590, 30, 24, -0.5);
    poly('#aab0d4', [[380, 640], [500, 640], [640, 790], [590, 800]]); oval('#dcdff0', 450, 730, 52, 50); oval('#30384c', 408, 730, 20, 42);
    for (const x of [280, 470, 520]) { g.fillStyle = '#20203a'; g.fillRect(x, 690, 9, 100); oval('#181828', x + 4, 800, 20, 36); }
    for (let i = 0; i < 26; i++) { const x = i * 41 + 10, y = 850 + (i % 3) * 40; oval(i % 2 ? '#ffd860' : '#70d0ff', x, y, 7, 10); g.fillStyle = i % 2 ? 'rgba(255,216,96,.35)' : 'rgba(112,208,255,.35)'; g.fillRect(x - 3, y, 6, 90); }
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(20, 6.8), new THREE.MeshBasicMaterial({ map: view, fog: false, color: '#e8e0e8' })); win.position.set(34, Y + 4.2, WZ); kit.group.add(win);
  // 窓から差す朝の光の筋と、床の日だまり
  const soft = canvasTex(64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x++) { g.fillStyle = `rgba(0,0,0,${1 - Math.sin((x + 0.5) / 64 * Math.PI)})`; g.fillRect(x, 0, 1, 64); } });
  const beam = new THREE.MeshBasicMaterial({ map: soft, color: '#ffb878', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const quad = (p) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 2, 1, 3].flatMap((i) => p[i]), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2, 2, 1, 3].flatMap((i) => [[0, 1], [1, 1], [0, 0], [1, 0]][i]), 2)); kit.group.add(fx(new THREE.Mesh(geo, beam))); };
  for (const x of [27, 32, 37]) { quad([[x, Y + 7, WZ + 0.2], [x + 2.6, Y + 7, WZ + 0.2], [x + 3, Y + 0.05, 19.5], [x + 6.2, Y + 0.05, 19.5]]); quad([[x + 4, GY + 0.05, 27], [x + 7.4, GY + 0.05, 27], [x + 8, GY + 0.05, 38], [x + 11.6, GY + 0.05, 38]]); }
  // 受付の台と係の人
  for (const x of [30.6, 34.4]) {
    b.box('#c8584a', x, Y + 0.45, 18.4, 2.6, 0.9, 0.8); b.box('#fff0d8', x, Y + 0.94, 18.45, 2.8, 0.1, 1);
    b.box('#283048', x - 0.5, Y + 1.25, 18.2, 0.6, 0.45, 0.08); glow.box('#80e0ff', x - 0.5, Y + 1.25, 18.25, 0.5, 0.35, 0.02);
    person(b, x + 0.5, Y, 17.6, { coat: '#2a5a90', hat: '#2a5a90', wave: true, s: 1.15 });
    b.cyl('#e8c060', x + 1.4, Y + 0.45, 19.2, 0.05, 0.9, 6); b.ball('#e8c060', x + 1.4, Y + 0.94, 19.2, 0.09);
  }
  b.stick('#c83848', [32, Y + 0.72, 19.2], [35.8, Y + 0.72, 19.2], 0.04);
  // 並ぶ客とかばんの山
  for (const [x, z, c, h] of [[25.2, 17.4, '#e8a030', 1], [26.3, 15.8, '#3a9a70', 0], [28.4, 16, '#8a58b8', 0], [37.4, 17.4, '#d84858', 1], [37.6, 15.2, '#4880c8', 0], [33, 15.2, '#f4c850', 0]]) {
    person(b, x, Y, z, { coat: c, hat: h ? '#f8e8c0' : null, ry: rr(-0.6, 0.6), s: rr(1.05, 1.25) });
    const t = Math.floor(R() * 8); b.list.push(piece(bagGeo(t), tintOf(t), x + 0.65, Y, z + 0.1, 0, rr(-1, 1)));
  }
  // 台車に積んだ荷物
  b.box('#c0c8d8', 27.2, Y + 0.18, 19, 1.5, 0.1, 0.9); for (const x of [26.6, 27.8]) b.cyl('#202028', x, Y + 0.09, 19, 0.09, 1, 8, Math.PI / 2);
  for (const [dx, dy, t] of [[-0.35, 0.23, 1], [0.4, 0.23, 4], [-0.2, 0.72, 6], [0.3, 0.7, 7]]) b.list.push(piece(bagGeo(t), tintOf(t), 27.2 + dx, Y + dy, 19, 0, rr(-0.4, 0.4), 0, 0.8, 0.8, 0.8));
  // 鉢の木
  for (const x of [23.6, 39]) { b.taper('#c87848', x, Y + 0.3, 19, 0.34, 0.6, 1.3, 9); for (let i = 0; i < 7; i++) b.ball(['#3a9a60', '#58b868'][i % 2], x + rr(-0.35, 0.35), Y + 1 + rr(0, 0.7), 19 + rr(-0.3, 0.3), 0.32); }
  // 床に並ぶ客の列と順番の綱。大時計
  b.box('#a84860', 30, GY + 0.03, 28, 15, 0.05, 2.2); b.box('#e0b040', 30, GY + 0.07, 28, 14.4, 0.03, 0.14);
  for (let i = 0; i < 7; i++) {
    const x = 23.6 + i * 2.2;
    b.cyl('#e0b040', x, GY + 0.6, 26.8, 0.08, 1.2, 6); if (i < 6) b.box('#c83848', x + 1.1, GY + 1.05, 26.8, 2.2, 0.09, 0.05);
    person(b, x + 0.5, GY, 28, { coat: TINT[(i * 3) % TINT.length], hat: i % 3 ? null : '#f8e8c0', s: 1.5 + (i % 2) * 0.25, ry: -1.57 });
    if (i % 2) { const t = (i * 3) % 8; b.list.push(piece(bagGeo(t), tintOf(t), x + 1.4, GY, 28.3, 0, 0.3, 0, 1.2, 1.2, 1.2)); }
  }
  b.cyl('#e0a830', 34, Y + 5.9, WZ + 0.72, 1, 0.16, 24, Math.PI / 2); b.cyl('#fff8e8', 34, Y + 5.9, WZ + 0.82, 0.84, 0.03, 24, Math.PI / 2);
  b.box('#303048', 34, Y + 6.2, WZ + 0.86, 0.08, 0.6, 0.02); b.box('#303048', 34.2, Y + 5.9, WZ + 0.86, 0.44, 0.1, 0.02);
  put(kit, b); put(kit, glow, GLOW(), false);
  // 出発の案内板
  const board = canvasTex(512, (g) => {
    g.fillStyle = '#101830'; g.fillRect(0, 0, 512, 512); g.textBaseline = 'middle'; g.font = 'bold 52px sans-serif'; g.fillStyle = '#ffe070'; g.fillText('出発のごあんない', 40, 55);
    g.font = '42px sans-serif';
    [['06:40', 'みなみの島', 'まもなく'], ['07:05', 'こおりの町', 'あんない中'], ['07:30', 'すなの都', 'あんない中'], ['08:10', 'もりの村', 'じゅんび中'], ['08:45', 'ほしの港', 'じゅんび中']].forEach(([a, c, d], i) => { const y = 135 + i * 76; g.fillStyle = '#80e0ff'; g.fillText(a, 24, y); g.fillStyle = '#fff'; g.fillText(c, 150, y); g.fillStyle = i ? '#90d890' : '#ff9060'; g.font = '32px sans-serif'; g.fillText(d, 385, y); g.font = '42px sans-serif'; });
  });
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.4), new THREE.MeshBasicMaterial({ map: board, fog: false, color: '#b4b4bc' })); bm.position.set(25.8, Y + 3.9, 14.2); kit.group.add(bm);
  for (const [w, h, z] of [[5.1, 3.7, 14.12]]) { const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), new THREE.MeshStandardMaterial({ color: '#e0a830' })); back.position.set(25.8, Y + 3.9, z - 0.01); kit.group.add(back); }
  // はかりの目盛り板。玉が乗ると針が回る
  const dial = new Bag(); dial.cyl('#c8ccd8', 28.4, Y + 0.6, 20.4, 0.09, 1.2, 8); dial.cyl('#d84a3a', 28.4, Y + 1.55, 20.4, 0.66, 0.2, 24, Math.PI / 2); dial.cyl('#fff8e8', 28.4, Y + 1.55, 20.52, 0.55, 0.02, 24, Math.PI / 2);
  for (let i = 0; i <= 8; i++) { const a = -2.2 + i * 0.55; dial.box('#303048', 28.4 + Math.sin(a) * 0.45, Y + 1.55 + Math.cos(a) * 0.45, 20.54, 0.04, 0.11, 0.01, 0, 0, -a); }
  put(kit, dial);
  const needle = new THREE.Group(), nm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.02), new THREE.MeshBasicMaterial({ color: '#d82828' })); nm.position.y = 0.2; needle.add(nm); needle.position.set(28.4, Y + 1.55, 20.57); kit.group.add(needle);
  let v = 0, a = -2.2, last = 0;
  kit.anim.push((t, w) => { const dt = Math.min(0.05, Math.max(0, t - last)); last = t; const on = w.ball.x > 26.8 && w.ball.x < 30 && w.ball.z > 21 && w.ball.z < 25 && w.ball.y < 4; v += ((on ? 1.4 : -2.2) - a) * 80 * dt; v *= Math.exp(-6 * dt); a += v * dt; needle.rotation.z = -a; });
  // ゴムののれん
  const strips = [];
  const sm = new THREE.MeshStandardMaterial({ color: '#2c6a70', roughness: 0.6 }), sg = new THREE.BoxGeometry(0.07, 1.15, 0.34); sg.translate(0, -0.575, 0);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(sg, sm); m.position.set(27, Y + 2, 21.55 + i * 0.36); m.castShadow = true; kit.group.add(m); strips.push(m); }
  const frame = new Bag(); for (const z of [20.9, 25.1]) frame.box('#d8dce8', 27, Y + 1.1, z, 0.4, 2.2, 0.4); frame.box('#f4b828', 27, Y + 2.25, 23, 0.55, 0.5, 4.7); for (let z = 21.2; z < 25; z += 0.8) frame.box('#2a2830', 27.29, Y + 2.25, z, 0.02, 0.5, 0.3, 0.6);
  put(kit, frame);
  let kick = 0, lt = 0;
  kit.anim.push((t, w) => { const dt = Math.min(0.05, Math.max(0, t - lt)); lt = t; if (Math.abs(w.ball.x - 27) < 0.5 && Math.abs(w.ball.z - 23) < 2) kick = 1; kick *= Math.exp(-2.2 * dt); strips.forEach((s, i) => { s.rotation.z = -kick * (1 - Math.abs(i - 4) / 6) * Math.abs(Math.sin(t * 7 + i * 0.3)) * 0.9 + Math.sin(t * 1.5 + i) * 0.03; }); });
}

function sortingHall(kit, pts) {
  const b = new Bag(), glow = new Bag();
  // 出発ロビーの待合。じゅうたん、長いす、順番待ちの綱、手押し車
  for (const [x, z, w, d, c] of [[40, 28, 8, 5, '#3a5a9a'], [31, 33, 9, 4, '#9a3a50']]) { b.box(c, x, GY + 0.03, z, w, 0.05, d); b.box('#e0b040', x, GY + 0.07, z, w - 0.8, 0.03, 0.2); }
  for (const [x, z, c] of [[39, 27, '#e85848'], [39, 30, '#2a9ab8'], [44, 24, '#f4b030'], [30, 33, '#3aa860']]) {
    b.box(c, x, GY + 0.5, z, 2.6, 0.18, 0.7); b.box(c, x, GY + 0.95, z - 0.32, 2.6, 0.6, 0.14); for (const s of [-1.1, 1.1]) b.box('#404860', x + s, GY + 0.22, z, 0.14, 0.44, 0.6);
    person(b, x - 0.6, GY + 0.1, z + 0.55, { coat: c === '#e85848' ? '#48a8d0' : '#f48030', s: 1.4, ry: rr(-0.6, 0.6) });
    const t = Math.floor(R() * 8); b.list.push(piece(bagGeo(t), tintOf(t), x + 1.7, GY, z + 0.4, 0, rr(-1, 1), 0, 1.2, 1.2, 1.2));
  }
  for (const [x, z] of [[20, 28], [26, 30], [23, 34]]) { b.box('#c8ccd8', x, GY + 0.35, z, 1.8, 0.12, 1.1); for (const s of [-0.7, 0.7]) b.cyl('#202028', x + s, GY + 0.17, z, 0.17, 1.2, 8, Math.PI / 2); b.box('#f4b828', x - 0.9, GY + 0.9, z, 0.1, 1.2, 1); for (let i = 0; i < 4; i++) { const t = Math.floor(R() * 8); b.list.push(piece(bagGeo(t), tintOf(t), x - 0.5 + (i % 3) * 0.5, GY + 0.4 + (i > 2 ? 0.55 : 0), z, 0, rr(-0.4, 0.4), 0, 1.15, 1.15, 1.15)); } person(b, x + 1.5, GY, z, { coat: pick(TINT), s: 1.5, ry: -1.6 }); }
  for (let i = 0; i < 7; i++) { const x = 33 + i * 1.6; b.cyl('#e0b040', x, GY + 0.55, 31.6, 0.07, 1.1, 6); b.box('#e0b040', x, GY + 1.14, 31.6, 0.18, 0.1, 0.18); if (i < 6) b.box('#c83848', x + 0.8, GY + 0.92, 31.6, 1.55, 0.09, 0.05); }
  for (const [x, z] of [[43, 30], [35, 29]]) { b.box('#c8ccd8', x, GY + 0.35, z, 1.5, 0.12, 0.9); for (const s of [-0.55, 0.55]) b.cyl('#202028', x + s, GY + 0.16, z, 0.16, 1, 8, Math.PI / 2); b.box('#c8ccd8', x - 0.75, GY + 0.9, z, 0.08, 1.2, 0.8); for (let i = 0; i < 3; i++) { const t = Math.floor(R() * 8); b.list.push(piece(bagGeo(t), tintOf(t), x - 0.35 + i * 0.45, GY + 0.4 + (i === 1 ? 0.35 : 0), z, 0, rr(-0.4, 0.4))); } }
  for (const [x, z] of [[45, 27], [27, 30], [43, 33]]) { b.taper('#c87840', x, GY + 0.4, z, 0.55, 0.8, 0.75, 10); b.ball('#3a9a50', x, GY + 1.3, z, 0.75, 0.7, 0.75); }
  // 奥の壁。二段の高い窓、柱、天井の梁で大きな部屋にする
  for (const [x, z, w, d] of [[-2.5, -9, 0.6, 15], [21, -12.3, 46, 0.6]]) {
    b.box('#4a5078', x, GY + 5.5, z, w, 11, d); for (const y of [0.3, 5.4, 11]) b.box('#e0a830', x, GY + y, z, w + 0.2, 0.28, d + 0.2);
  }
  for (let x = 0; x < 43; x += 3.2) {
    for (const [y, h, c] of [[3, 2.6, '#ffc890'], [8.3, 3.4, '#ffd8a8']]) { glow.box(c, x, GY + y, -11.95, 1.9, h, 0.05); b.box('#303860', x, GY + y, -11.9, 0.12, h + 0.1, 0.05); b.box('#303860', x, GY + y, -11.9, 2, 0.12, 0.05); }
    b.box('#5c6490', x + 1.6, GY + 5.5, -11.8, 0.45, 11, 0.4); b.box('#343a5c', x + 1.6, GY + 11.3, -9.6, 0.3, 0.3, 5); b.stick('#343a5c', [x + 1.6, GY + 9, -11.8], [x + 1.6, GY + 11.2, -8], 0.12);
  }
  for (let z = -15; z < -2; z += 2.6) for (const [y, h] of [[3, 2.4], [8.3, 3.2]]) glow.box('#ffc890', -2.15, GY + y, z, 0.05, h, 1.4);
  for (const z of [-11.6, -7.2]) b.box('#343a5c', 21, GY + 11.3, z, 46, 0.3, 0.3);
  // つり下がる笠の灯
  for (const [x, y, z] of [[24, 9, 14], [21, 10.5, 4], [9, 11, 1], [3, 12, 3], [17, 12, -4], [27, 10, 7], [8, 10.5, 17]]) {
    if (!clear(pts, x, y, z, 1.6)) continue;
    b.cyl('#2a2c40', x, y + 3, z, 0.035, 5.6, 5); b.taper('#2a8a80', x, y, z, 0.75, 0.55, 0.3, 14); glow.cyl('#ffedb0', x, y - 0.3, z, 0.55, 0.06, 14);
  }
  // 床で働く人と、待っている荷物の山、送風の大きな羽根
  for (const [x, z, c] of [[27, 7, '#f48030'], [6, 9, '#f4c030'], [15, 0, '#f48030'], [25, -3, '#48a8d0'], [3, 20, '#f4c030'], [19, 17, '#f48030']]) {
    person(b, x, GY, z, { coat: c, hat: '#f8f0d0', s: 1.7, wave: R() < 0.5, ry: rr(0, 6) });
    for (let i = 0; i < 9; i++) { const t = Math.floor(R() * 8), px = x + 1.6 + (i % 3) * 0.95, pz = z + Math.floor(i / 3) * 0.8 - 0.8; b.list.push(piece(bagGeo(t), tintOf(t), px, GY, pz, 0, rr(-1, 1), 0, 1.1, 1.1, 1.1)); }
  }
  // 緑の管
  for (const [a, c] of [[[-1.8, 5.5, -11.6], [30, 5.5, -11.6]], [[30, 5.5, -11.6], [30, GY, -11.6]]]) b.stick('#3a9a80', a, c, 0.45, 10);
  put(kit, b); put(kit, glow, GLOW(), false);
}

function sorterFrame(kit) {
  // 皿の台座と、うでの支柱
  const b = new Bag();
  b.cyl('#4a5474', 3.7, (5 + GY) / 2, 10, 1.1, 5 - GY, 16); b.cyl('#e0a830', 3.7, 4.9, 10, 2, 0.4, 20); b.ring('#c8ccd8', 3.7, 5.1, 10, 3.5, 0.16, Math.PI / 2, 0, 40);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.4; b.stick('#4a5474', [3.7, 3, 10], [3.7 + Math.cos(a) * 3.4, 5.1, 10 + Math.sin(a) * 3.4], 0.12); }
  // 歯車が皿の下で回っている
  b.cyl('#4a5474', -2, (5.4 + GY) / 2, 10, 0.5, 5.4 - GY, 12);
  put(kit, b, METAL());
  const gears = [[6.6, 4, 7.2, 1.5, 1], [1, 3.4, 12.8, 1.1, -1.6], [0.8, 2.6, 7.6, 1.8, -0.8]].map(([x, y, z, r, sp]) => {
    const g = new Bag(); g.cyl('#e8b040', 0, 0, 0, r * 0.85, 0.3, 24); for (let i = 0; i < 14; i++) { const a = i * TAU / 14; g.box('#e8b040', Math.cos(a) * r * 0.92, 0, Math.sin(a) * r * 0.92, r * 0.28, 0.28, r * 0.18, 0, -a); } g.cyl('#404860', 0, 0, 0, r * 0.25, 0.42, 10);
    const m = g.mesh(METAL()); m.position.set(x, y, z); kit.group.add(m); return [m, sp];
  });
  kit.anim.push((t) => gears.forEach(([m, sp]) => { m.rotation.y = t * sp; }));
}

// 濡れた路面。夜明け前の空と誘導灯が長く映る
function wetRoad(kit) {
  const X0 = -52, Z0 = -24, W = 50, D = 52;
  const map = canvasTex(1024, (g, n) => {
    const r = rng(19), P = (x, z) => [((x - X0) / W) * n, ((z - Z0) / D) * n];
    g.fillStyle = '#1e2444'; g.fillRect(0, 0, n, n); speckle(g, r, n, 2500, 0.25);
    const blot = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    for (let i = 0; i < 80; i++) blot(r() * n, r() * n, 40 + r() * 90, 14 + r() * 26, ['#e890a8cc', '#ffc090aa', '#6878d0cc'][i % 3], -0.6);
    // 灯の映り込みは、見ている向き(+x,+z)へ伸びる
    const light = (x, z, c) => { const [u, v] = P(x, z); blot(u + 34, v + 50, 74, 9, c + 'dd', Math.atan2(50, 34)); blot(u, v, 13, 13, c + 'ff', 0); blot(u, v, 4, 5, '#ffffffff', 0); };
    for (let x = -50; x < -3; x += 3.2) { light(x, 5.8, '#ffc848'); light(x + 1.6, 15.2, '#58c8ff'); light(x, 22, '#58ff98'); light(x + 1, -1.5, '#ff6060'); light(x + 0.6, -9, '#ffc848'); light(x + 2.2, -16.5, '#58c8ff'); }
    g.strokeStyle = '#f0b830'; g.lineWidth = 7; for (const [z, k] of [[3.4, 3], [17.4, -2]]) { g.beginPath(); g.moveTo(...P(X0, z)); g.quadraticCurveTo(...P(-27, z + k), ...P(-3, z)); g.stroke(); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map })); m.rotation.x = -Math.PI / 2; m.position.set(X0 + W / 2, GY - 0.01, Z0 + D / 2); kit.group.add(m);
}

// 駐機中の大きな機体。道の奥の頭上に腹と車輪が見える
function parked(b, glow) {
  const x = -11.5, y = 10.4, z = -2.4;
  b.cyl('#dfe4f4', x, y, z, 2.3, 15, 20, 0, 0, Math.PI / 2);
  b.add(once('nose', () => new THREE.SphereGeometry(1, 18, 10)), '#dfe4f4', x - 7.5, y, z, 0, 0, 0, 3.4, 2.3, 2.3);
  b.taper('#dfe4f4', x + 9.6, y + 0.5, z, 2.3, 4.4, 0.5, 18, 0, 0, -Math.PI / 2);
  b.box('#e85848', x, y - 0.3, z + 2.3, 15, 0.5, 0.06); b.box('#8c94bc', x, y - 2.22, z, 13, 0.2, 1.4);
  for (let k = -6.4; k < 7; k += 1.1) glow.box('#ffd890', x + k, y + 0.7, z + 2.22, 0.4, 0.55, 0.06);
  b.plate('#aab4d4', [[x - 4, z + 1.6], [x + 2, z + 1.6], [x + 7.6, z + 8.6], [x + 5.4, z + 8.6]], y - 1.5, 0.4);
  b.cyl('#eef0fa', x + 0.6, y - 3, z + 4.6, 1.15, 3.4, 16, 0, 0, Math.PI / 2); b.cyl('#20408a', x - 1.2, y - 3, z + 4.6, 1.22, 0.4, 16, 0, 0, Math.PI / 2); b.cyl('#20243c', x - 1.42, y - 3, z + 4.6, 0.92, 0.1, 16, 0, 0, Math.PI / 2);
  b.box('#aab4d4', x + 1, y - 2, z + 4.6, 2.2, 0.8, 0.3);
  for (const [wx, wz] of [[x - 7, z], [x + 1.6, z - 1.9], [x + 1.6, z + 1.9]]) {
    b.cyl('#8890a8', wx, (y - 1.9 + GY + 1) / 2, wz, 0.28, y - 2.9 - GY, 10); b.cyl('#c8ccd8', wx, GY + 2.4, wz, 0.38, 1.4, 10);
    for (const s of [-0.65, 0.65]) { b.cyl('#14141e', wx, GY + 1.1, wz + s, 1.1, 0.7, 18, Math.PI / 2); b.cyl('#b8bcd0', wx, GY + 1.1, wz + s, 0.45, 0.74, 10, Math.PI / 2); }
  }
}

// 給油車、雪かき車、誘導する人
function trucks(b, glow) {
  const wheels = (x, z, xs) => { for (const dx of xs) for (const dz of [-0.95, 0.95]) b.cyl('#14141e', x + dx, GY + 0.55, z + dz, 0.55, 0.45, 12, Math.PI / 2); };
  const lamp = (x, y, z, c = '#ffb030') => glow.ball(c, x, y, z, 0.18);
  let x = -17, z = 17.6;
  b.box('#404860', x, GY + 0.9, z, 6.4, 0.35, 1.8); b.cyl('#e8ecf6', x + 0.9, GY + 2, z, 1, 4, 18, 0, 0, Math.PI / 2);
  for (const k of [-0.2, 2]) b.cyl('#3a9ad0', x + k, GY + 2, z, 1.03, 0.25, 18, 0, 0, Math.PI / 2);
  b.box('#f4b828', x - 2.4, GY + 2, z, 1.5, 1.8, 1.9); b.box('#30486a', x - 2.5, GY + 2.4, z, 1.4, 0.6, 1.94); lamp(x - 2.4, GY + 3.1, z); wheels(x, z, [-2.3, 0.6, 2.2]);
  x = -29; z = 16;
  b.box('#e86830', x, GY + 1.3, z, 3.2, 1.2, 1.9); b.box('#f08838', x + 0.6, GY + 2.5, z, 1.5, 1.3, 1.8); b.box('#80d8ff', x + 0.6, GY + 2.75, z, 1.54, 0.6, 1.84); lamp(x + 0.6, GY + 3.4, z);
  b.box('#f4c428', x - 2.5, GY + 0.75, z, 0.3, 1.3, 3.6, 0, 0.45); for (let i = 0; i < 9; i++) b.ball('#f4f8ff', x - 3.4 - (i % 3) * 0.4, GY + 0.2 + (i % 2) * 0.2, z - 0.4 + i * 0.28, 0.5, 0.35, 0.45); wheels(x, z, [-1.1, 1.1]);
  person(b, -26.6, GY, 12.6, { coat: '#d8f040', hat: '#e84838', s: 2.4, wave: true, ry: 1.2 });
  for (const s of [-1, 1]) { glow.stick('#ff8020', [-26.6 + s * 0.8, GY + 2.3, 12.6], [-26.6 + s * 1.5, GY + 3.7, 12.6], 0.13); }
}

function apron(kit, pts) {
  const b = new Bag(), glow = new Bag();
  wetRoad(kit); parked(b, glow); trucks(b, glow);
  deck(b, -27, -10, 8.3, 11.7, 5.45, '#3c445e', '#f4b828');
  for (let x = -26; x < -11; x += 1.6) b.box('#ffd030', x, 5.45, 10, 0.8, 0.03, 0.14);
  // 誘導の灯。順に光る
  const lamps = [];
  for (let i = 0; i < 10; i++) for (const z of [8.45, 11.55]) { const x = -11.5 - i * 1.55; b.cyl('#303850', x, 5.55, z, 0.07, 0.25, 6); lamps.push([x, 5.74, z, i]); }
  const lm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ fog: false }), lamps.length), O = new THREE.Object3D();
  lamps.forEach(([x, y, z], i) => { O.position.set(x, y, z); O.updateMatrix(); lm.setMatrixAt(i, O.matrix); lm.setColorAt(i, C('#60a0ff')); }); kit.group.add(lm);
  const on = C('#eaffc0'), off = C('#2860c0'); kit.anim.push((t) => { lamps.forEach(([, , , i], k) => lm.setColorAt(k, (i - Math.floor(t * 8)) % 5 === 0 ? on : off)); lm.instanceColor.needsUpdate = true; });
  // 地上の車と人、並ぶ小型の荷車
  const cart = (x, y, z, col, ry = 0) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    b.box(col, x, y + 0.75, z, 2.4, 0.2, 1.5, 0, ry);
    for (const dx of [-0.9, 0.9]) for (const dz of [-0.7, 0.7]) { const [px, pz] = at(dx, dz); b.cyl('#181820', px, y + 0.35, pz, 0.35, 0.25, 10, Math.PI / 2, ry); }
    for (let i = 0; i < 4; i++) { const t = Math.floor(R() * 8), [px, pz] = at(-0.7 + (i % 2) * 1.3, i < 2 ? -0.35 : 0.35); b.list.push(piece(bagGeo(t), tintOf(t), px, y + 0.85, pz, 0, ry + rr(-0.3, 0.3))); }
  };
  for (let i = 0; i < 2; i++) cart(-22 - i * 2.9, GY, 2.4 + i * 0.3, '#f4b828', -0.1);
  cart(-8, GY, 19, '#3a9ad0');
  for (const [x, z] of [[-9, 3], [-24, 3.5], [-15, 16], [-30, 17], [-40, 6]]) person(b, x, GY, z, { coat: '#f4a020', hat: '#e84838', s: 1.6, wave: true });
  // 手前と奥にも荷車の列と、積み場の箱
  for (let i = 0; i < 3; i++) cart(-15 - i * 2.9, GY, 5.2 - i * 0.25, '#e85848', 0.1);
  for (let i = 0; i < 4; i++) cart(-7 - i * 2.9, GY, 14.6 + i * 0.4, '#f4b828', -0.12);
  for (const [x, z] of [[-27, 13.5], [-31, 5], [-8, 16.5], [-36, 12]]) {
    b.box('#c8ccd8', x, GY + 1, z, 2, 2, 1.6); b.box('#506088', x, GY + 1, z + 0.81, 1.6, 1.6, 0.04); b.box('#f4b828', x, GY + 2.05, z, 2.1, 0.12, 1.7);
    for (let i = 0; i < 4; i++) { const t = Math.floor(R() * 8); b.list.push(piece(bagGeo(t), tintOf(t), x + 1.6, GY + (i > 1 ? 0.6 : 0), z - 0.4 + (i % 2) * 0.9, 0, rr(-1, 1))); }
  }
  for (let i = 0; i < 16; i++) b.taper('#ff7030', -9 - i * 1.9, GY + 0.3, 7.2 + Math.sin(i) * 0.2, 0.22, 0.6, 0.15, 8);
  // 管制塔
  b.taper('#e8e0d8', -24, GY + 6, -16, 1.5, 12, 0.6, 12); b.taper('#506088', -24, GY + 12.6, -16, 1.2, 1.4, 1.6, 10); b.cyl('#d84a3a', -24, GY + 13.5, -16, 2, 0.35, 10); b.cyl('#303850', -24, GY + 14.3, -16, 0.06, 1.4, 5);
  glow.cyl('#a0f0ff', -24, GY + 12.6, -16, 1.52, 0.8, 10);
  // 格納庫
  for (const [x, z] of [[-6, -28], [-20, -32], [-36, -34]]) { b.add(once('arch', () => new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, -Math.PI / 2, Math.PI)), '#8890b8', x, GY, z, -Math.PI / 2, 0, 0, 6, 9, 5); glow.box('#ffd890', x, GY + 1.6, z + 4.55, 7, 3.2, 0.05); }
  // 滑走路の灯の列
  for (let x = -60; x <= -28; x += 3) for (const z of [-20.5, -5]) glow.ball(x % 2 ? '#ffd860' : '#80d0ff', x, GY + 0.2, z, 0.2);
  put(kit, b); put(kit, glow, GLOW(), false);
}

function holdArea(kit) {
  const b = new Bag(), glow = new Bag();
  // 荷物室の後ろの壁と丸窓、積んだ箱
  b.box('#d8dce8', -31, 9, -9.5, 8, 1.6, 0.4); b.box('#e85848', -31, 9.9, -9.5, 8.1, 0.22, 0.45);
  for (let x = -34; x < -27; x += 1.7) { b.ring('#8890a8', x, 9.1, -9.28, 0.36, 0.07, 0, 0, 16); glow.cyl('#ffd8a0', x, 9.1, -9.3, 0.34, 0.05, 16, Math.PI / 2); }
  for (const [x, y, z, t] of [[-27.6, 8.18, -8.6, 6], [-27.6, 8.75, -8.6, 4], [-30.6, 8.18, -8.6, 1], [-34.4, 8.18, -8.5, 0], [-32.2, 8.18, -8.6, 2]]) b.list.push(piece(bagGeo(t), tintOf(t), x, y, z, 0, rr(-0.3, 0.3)));
  for (const x of [-35.2, -26.8]) for (const z of [-9.4, -2]) { b.cyl('#7880a0', x, (7.8 + GY) / 2, z, 0.18, 7.8 - GY, 8); }
  put(kit, b); put(kit, glow, GLOW(), false);
}

function island_(kit, pts) {
  const b = new Bag(), glow = new Bag();
  // 着いた床の下の台
  b.box('#c87848', -66, 1.2, -25, 3, 0.6, 3);
  for (const [x, z] of [[-70, -10], [-70, -20], [-62, -31], [-70, -31], [-66, -25]]) b.cyl('#a8704c', x, (1.6 + GY) / 2, z, 0.3, 1.6 - GY, 9);
  // やしの木
  const palm = (x, z, h, s = 1) => {
    if (!clear(pts, x, GY + h, z, 2.6 * s)) return;
    let p = [x, GY, z];
    for (let i = 1; i <= 6; i++) { const q = [x + (i / 6) ** 2 * 1.4, GY + (h * i) / 6, z]; b.stick(i % 2 ? '#a87848' : '#96683c', p, q, (0.36 - i * 0.025) * s, 8, 0.85); p = q; }
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + x, dx = Math.cos(a), dz = Math.sin(a); const m = [p[0] + dx * 1.5 * s, p[1] + 0.45 * s, p[2] + dz * 1.5 * s], e = [p[0] + dx * 3 * s, p[1] - 0.6 * s, p[2] + dz * 3 * s]; for (const [u, v, w] of [[p, m, 0.34], [m, e, 0.26]]) b.box(['#2a9a58', '#48b860'][i % 2], (u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2, Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) + 0.1, 0.07, w * 2.4 * s, 0, -a, Math.atan2(v[1] - u[1], Math.hypot(v[0] - u[0], v[2] - u[2]))); }
    for (const [dx, dz] of [[0.25, 0], [-0.2, 0.2], [0, -0.26]]) b.ball('#8a5a30', p[0] + dx, p[1] - 0.2, p[2] + dz, 0.22 * s);
  };
  for (const [x, z, h, s] of [[-75, -10, 9, 1.1], [-77, -24, 11, 1.2], [-74, -37, 9, 1], [-66, -43, 10, 1.2], [-55, -36, 8, 1], [-76, 1, 7, 1], [-70, -52, 9, 1.1], [-57, -48, 11, 1.2], [-80, -35, 7, 0.9]]) palm(x, z, h, s);
  // 迎えの建物。茅ぶきの屋根と旗
  b.box('#f4e0b8', -68, 3.4, -38.6, 11, 2.6, 0.4); b.box('#c87848', -68, 2.1, -37.6, 11.4, 0.3, 2.6);
  for (const x of [-73.4, -68, -62.6]) b.cyl('#a8704c', x, 3.4, -36.9, 0.2, 2.8, 8);
  b.add(once('roof', () => new THREE.ConeGeometry(1, 1, 4, 1, false, Math.PI / 4)), '#d8a848', -68, 5.6, -38, 0, 0, 0, 8.6, 2, 2.6);
  for (let x = -73; x <= -63; x += 0.7) b.add(once('flag', () => new THREE.ConeGeometry(1, 1, 3)), pick(TINT), x, 4.35 - Math.sin((x + 73) / 10 * Math.PI) * 0.3, -36.6, Math.PI, 0, 0, 0.2, 0.42, 0.04);
  // 浜の傘と舟、花
  for (const [x, z, c] of [[-77, -16, '#e84838'], [-76, -30, '#3a9ad0'], [-60, -33, '#f4b030']]) { b.cyl('#f0f0f0', x, GY + 1.2, z, 0.06, 2.4, 6); b.taper(c, x, GY + 2.5, z, 1.4, 0.6, 0.05, 10); b.box('#fff0d8', x + 1.4, GY + 0.1, z + 0.4, 1.6, 0.12, 0.8, 0, 0.4); }
  for (const [x, z] of [[-88, -12], [-91, -30], [-87, -50]]) { b.box('#c8583a', x, GY + 0.25, z, 3, 0.5, 1.1, 0, 0.5); b.cyl('#f0e8d8', x, GY + 1.6, z, 0.08, 2.6, 6); b.add(once('sail', () => new THREE.ConeGeometry(1, 1, 3)), '#fff8e8', x, GY + 1.9, z + 0.55, 0, 0.5, 0, 0.9, 2, 0.08); }
  for (let i = 0; i < 60; i++) { const x = rr(-78, -55), z = rr(-48, -4); if (!clear(pts, x, GY + 0.4, z, 1)) continue; b.cyl('#3a9a50', x, GY + 0.2, z, 0.04, 0.4, 3); b.ball(pick(['#ff6a80', '#ffd040', '#ff9040', '#ffffff']), x, GY + 0.45, z, 0.18, 0.1, 0.18); }
  // 浜の市場。しま屋根の屋台と果物、迎えの小さなバス、立てた波乗り板
  const bags = (x, y, z, n) => { for (let i = 0; i < n; i++) { const t = Math.floor(R() * 8); b.list.push(piece(bagGeo(t), tintOf(t), x + (i % 3) * 0.6, y + (i > 2 ? 0.55 : 0), z + rr(-0.2, 0.2), 0, rr(-0.5, 0.5))); } };
  const open = (x, z, r) => clear(pts, x, GY + 1.5, z, r);
  for (const [x, z, c] of [[-72.5, -5, '#e85848'], [-57, -15, '#2a9ab8'], [-74, -16, '#f4a030'], [-56, -24, '#e86898']]) {
    if (!open(x, z, 2)) continue;
    b.box('#b87848', x, GY + 0.55, z, 2.4, 1.1, 1.1); for (const s of [-1.1, 1.1]) b.cyl('#a8704c', x + s, GY + 1.2, z - 0.4, 0.07, 2.4, 6);
    for (let i = 0; i < 6; i++) b.box(i % 2 ? '#fff8e8' : c, x - 1.15 + i * 0.46, GY + 2.5, z, 0.46, 0.12, 1.8, 0.28);
    for (let i = 0; i < 8; i++) b.ball(pick(['#ff9030', '#ffd030', '#60b840', '#e84848']), x - 0.9 + i * 0.26, GY + 1.25, z + (i % 2) * 0.25, 0.17);
    person(b, x + 1.8, GY, z + 0.6, { coat: pick(TINT), hat: '#f0d890', s: 1.5, wave: true, ry: 0.6 });
  }
  for (const [x, z, a] of [[-58.5, -4, 0.3], [-75, -33, -0.4]]) {
    if (!open(x, z, 2.6)) continue;
    b.box('#f4b828', x, GY + 0.95, z, 3.6, 1.1, 1.6, 0, a); b.box('#fff4d8', x, GY + 1.85, z, 3.2, 0.7, 1.5, 0, a); b.box('#30486a', x, GY + 1.85, z, 2.9, 0.45, 1.54, 0, a);
    for (const s of [-1.2, 1.2]) b.cyl('#202028', x + s * Math.cos(a), GY + 0.35, z - s * Math.sin(a), 0.35, 1.8, 10, Math.PI / 2, a);
    bags(x - 0.6, GY + 2.2, z, 3);
  }
  for (const [x, z, c] of [[-60, -11, '#ff6a80'], [-59.2, -11.6, '#48c0e0'], [-72, -22, '#ffd040']]) if (open(x, z, 1.2)) b.ball(c, x, GY + 1.1, z, 0.36, 1.2, 0.1);
  for (const [x, z] of [[-61, -19], [-73, -10], [-59, -28]]) if (open(x, z, 1.8)) bags(x, GY, z, 6);
  put(kit, b); put(kit, glow, GLOW(), false);
  // 看板
  const sign = canvasTex(512, (g) => { g.fillStyle = '#1ca8a0'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff4d0'; g.fillRect(16, 130, 480, 252); g.fillStyle = '#e8583a'; g.font = 'bold 118px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('おかえり', 256, 262); });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: sign, fog: false })); sm.scale.y = 0.55; sm.position.set(-67.6, 4.7, -35.9); kit.group.add(sm);
}

/* ---- 雲の海と朝日。飛んでいる間だけ見える ---- */
function clouds(kit, st) {
  // 朝日に照らされた丸い雲。機体の影と虹の輪は雲の色に混ぜて描く
  const u = { a: { value: 0 }, eye: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, fog: false,
    vertexShader: `varying vec3 n, p; void main() {
      vec4 q = vec4(position, 1.); vec3 m = normal;
      #ifdef USE_INSTANCING
      q = instanceMatrix * q; m = normalize(mat3(instanceMatrix) * (m / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz))));
      #else
      m = vec3(0., .25, 0.);
      #endif
      p = q.xyz; n = m; gl_Position = projectionMatrix * modelViewMatrix * q; }`,
    fragmentShader: `uniform float a; uniform vec3 eye; varying vec3 n, p;
      float box(vec2 q, vec2 h) { vec2 d = abs(q) - h; return 1. - smoothstep(0., .9, max(d.x, d.y)); }
      void main() {
        if (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .0058)))) > a) discard;
        float sun = dot(normalize(n + 1e-4), normalize(vec3(-.75, .5, -.45)));
        vec3 c = mix(vec3(.50, .45, .70), vec3(.94, .68, .68), smoothstep(-.4, .35, sun));
        c = mix(c, vec3(1., .91, .76), smoothstep(.3, .95, sun));
        c *= mix(.82, 1., smoothstep(8.5, 13., p.y));
        // 影と輪は画面の上で丸く見せる。向きは飛んでいる間のカメラに合わせる
        vec3 d = normalize(p - eye), f = normalize(vec3(-.82, -.15, -.55)), rt = normalize(cross(f, vec3(0., 1., 0.)));
        vec2 v = (vec2(dot(d, rt), dot(d, cross(rt, f))) / max(dot(d, f), .1) - vec2(-.37, -.085)) * 55.;
        vec2 o = vec2(.9 * v.x - .4 * v.y, .4 * v.x + .9 * v.y), q = o + vec2(0., -1.2);
        float body = box(q - vec2(.3, -2.1), vec2(4.3, .45)), wing = box(vec2(q.x - .45 * abs(q.y), q.y + 1.), vec2(.55, 4.6)), tail = box(vec2(q.x - 3.9, q.y + 2.1), vec2(.35, 1.9));
        c *= 1. - .5 * max(body, max(wing, tail));
        float r = length(o) - 6.4;
        if (abs(r) < 1.5) { vec3 rb = clamp(vec3(1.5) - abs(vec3(r) - vec3(.8, 0., -.8)) * 1.7, 0., 1.); float k = (1. - smoothstep(.8, 1.5, abs(r))) * .55; c = mix(c, rb * .75 + .3, k * max(rb.r, max(rb.g, rb.b))); }
        c = mix(c, vec3(1., .74, .62), smoothstep(45., 150., distance(p.xz, eye.xz - vec2(18., 10.))));
        gl_FragColor = vec4(c, 1.);
      }` });
  const g = new THREE.Group(), r = rng(31), O = new THREE.Object3D(), list = [];
  const puff = (x, y, z, s, h) => list.push([x, y, z, s, h]);
  for (let gx = -8; gx <= 8; gx++) for (let gz = -8; gz <= 8; gz++) {
    const x = -48 + gx * 7 + (r() - 0.5) * 5, z = -5 + gz * 7 + (r() - 0.5) * 5, s = 3.4 + r() * 2.2, y = 9.8 + r() * 1.4;
    puff(x, y, z, s, s * 0.55);
    if (r() < 0.4) { puff(x + (r() - 0.5) * s, y + s * 0.3, z + (r() - 0.5) * s, s * 0.55, s * 0.45); puff(x + s * 0.6, y + 0.2, z - s * 0.4, s * 0.45, s * 0.3); }
  }
  for (let i = 0; i < 150; i++) { const a = r() * TAU, d = 68 + r() * 130, s = 8 + r() * 9; puff(-48 + Math.cos(a) * d, 8.6 + r() * 2 + (r() < 0.1 ? 4 : 0), -5 + Math.sin(a) * d, s, s * (0.35 + r() * 0.2)); }
  const im = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), mat, list.length));
  list.forEach(([x, y, z, s, h], i) => { O.position.set(x, y, z); O.scale.set(s, h, s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.frustumCulled = false; g.add(im);
  // 雲の下を隠して、地上が透けないようにする
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2).translate(-48, 9.6, -5), mat); g.add(floor);
  // 朝日。にじむ光と、水平線に広がる明かり
  const glowTex = (stops) => canvasTex(256, (c) => { const q = c.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([k, v]) => q.addColorStop(k, v)); c.fillStyle = q; c.fillRect(0, 0, 256, 256); });
  const sprite = (tex, w, h) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.scale.set(w, h, 1); return fx(m); };
  const sun = new THREE.Group();
  sun.add(sprite(glowTex([[0, 'rgba(255,255,240,1)'], [0.11, 'rgba(255,244,200,1)'], [0.17, 'rgba(255,200,120,.55)'], [1, 'rgba(255,150,90,0)']]), 50, 50), sprite(glowTex([[0, 'rgba(255,190,120,.75)'], [1, 'rgba(255,120,90,0)']]), 230, 34));
  g.add(sun); g.visible = false; kit.group.add(g);
  kit.anim.push((t, w) => {
    const k = st.high || 0; g.visible = k > 0.02;
    if (!g.visible) return;
    u.a.value = Math.min(1, k * 1.6); sun.children.forEach((m) => { m.material.opacity = k; });
    sun.position.set(w.ball.x - 110, w.ball.y + 2, w.ball.z - 66); u.eye.value.set(w.ball.x + 18.2, w.ball.y + 5.5, w.ball.z + 10);
  });
}

/* ---- 小ネタ。近くを通ると跳ねる ---- */
function secrets(kit) {
  const make = {
    cat: (b) => { b.taper('#d8a868', 0, 0.14, 0, 0.36, 0.3, 1.15, 12); b.ring('#a87840', 0, 0.3, 0, 0.4, 0.04); b.ball('#f8a848', 0, 0.32, 0, 0.28, 0.18, 0.24); b.ball('#f8a848', 0.06, 0.55, 0.06, 0.18); for (const x of [-0.04, 0.17]) b.taper('#f8a848', x, 0.73, 0.04, 0.07, 0.14, 0.05, 4); for (const x of [0.01, 0.13]) b.ball('#203028', x, 0.58, 0.23, 0.028); b.stick('#f8a848', [-0.22, 0.35, 0], [-0.5, 0.62, 0.1], 0.06); },
    sock: (b) => { b.box('#e84858', 0, 0.45, 0, 0.24, 0.5, 0.2); b.box('#e84858', 0.14, 0.16, 0, 0.5, 0.22, 0.22); for (const y of [0.42, 0.62]) b.box('#fff4e0', 0, y, 0, 0.26, 0.08, 0.22); b.ball('#fff4e0', 0.39, 0.16, 0, 0.13); for (const x of [-0.05, 0.08]) b.ball('#202028', x, 0.52, 0.12, 0.035); },
    duck: (b) => { b.ball('#ffd830', 0, 0.26, 0, 0.36, 0.26, 0.3, 2); b.ball('#ffd830', 0.18, 0.62, 0, 0.22, 0.22, 0.22, 2); b.taper('#ff8028', 0.44, 0.58, 0, 0.09, 0.2, 0.4, 8, 0, 0, -Math.PI / 2); for (const z of [-0.14, 0.14]) b.ball('#182028', 0.32, 0.68, z, 0.035); b.box('#4868c8', 0.16, 0.85, 0, 0.34, 0.06, 0.34); b.box('#4868c8', 0.16, 0.92, 0, 0.22, 0.1, 0.22); },
    pilot: (b) => person(b, 0, 0, 0, { coat: '#28386a', hat: '#f4f4f8', s: 1.15, wave: true, ry: 0.7 }),
    bear: (b) => { b.ball('#b87840', 0, 0.3, 0, 0.3, 0.32, 0.26); b.ball('#b87840', 0, 0.74, 0, 0.26); b.ball('#e8c090', 0, 0.68, 0.22, 0.12, 0.09, 0.09); for (const x of [-0.2, 0.2]) { b.ball('#b87840', x, 0.96, 0, 0.11); b.ball('#b87840', x * 1.5, 0.42, 0.08, 0.11, 0.18, 0.11); b.ball('#b87840', x, 0.1, 0.2, 0.13, 0.11, 0.2); b.ball('#201810', x * 0.45, 0.8, 0.23, 0.035); } b.box('#e84858', 0, 0.54, 0.22, 0.26, 0.1, 0.08); },
    crab: (b) => { b.ball('#e85040', 0, 0.25, 0, 0.36, 0.18, 0.28, 2); for (const s of [-1, 1]) { b.ball('#e85040', s * 0.46, 0.44, 0.12, 0.17, 0.14, 0.14); b.stick('#e85040', [s * 0.3, 0.28, 0.1], [s * 0.46, 0.42, 0.12], 0.05); for (let i = 0; i < 3; i++) b.stick('#c83830', [s * 0.28, 0.2, -0.1 + i * 0.1], [s * 0.56, 0, -0.18 + i * 0.16], 0.035); b.cyl('#e85040', s * 0.1, 0.46, 0.14, 0.03, 0.18, 6); b.ball('#fff', s * 0.1, 0.57, 0.14, 0.065); b.ball('#181820', s * 0.1, 0.58, 0.19, 0.035); } },
  };
  const list = window.KatamukiKuukou.SECRETS.map(([id, x, y, z]) => { const b = new Bag(); make[id](b); const m = b.mesh(); m.position.set(x, y, z); m.scale.setScalar(1.15); kit.group.add(m); return [m, id, y]; });
  kit.anim.push((t, w) => list.forEach(([m, id, y], i) => { const got = w.kuukou?.got?.[id], a = got === undefined ? 9 : w.t - got; m.position.y = y + (a < 1.6 ? Math.abs(Math.sin(a * 6)) * (1.6 - a) * 0.5 : Math.max(0, Math.sin(t * 2 + i * 2)) * 0.04); m.rotation.y = a < 1.6 ? a * 8 : Math.sin(t * 0.7 + i) * 0.25; }));
}

/* ---- 動くもの ---- */
function tug(b) {
  b.box('#f4b828', 0, -0.22, 0, 2.66, 0.3, 2.66); b.box('#3a4260', 0, -0.06, 0, 2.5, 0.05, 2.5);
  for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) { b.cyl('#e8ecf4', x, 0.22, z, 0.07, 0.6, 7); b.ball('#e85040', x, 0.55, z, 0.1); }
  b.box('#e8ecf4', 0, 0.4, -1.26, 2.5, 0.08, 0.08);
  for (const x of [-0.85, 0.85]) for (const z of [-1.2, 1.2]) { b.cyl('#181820', x, -0.34, z, 0.32, 0.26, 12, Math.PI / 2); b.cyl('#d0d4e0', x, -0.34, z, 0.13, 0.28, 8, Math.PI / 2); }
}
function tractor(b) {
  b.stick('#303848', [0.9, -0.2, 0], [2, -0.2, 0], 0.07);
  b.box('#e85038', -0.2, 0.05, 0, 1.9, 0.55, 1.5); b.box('#fff0d0', -0.65, 0.45, 0, 0.8, 0.3, 1.3); b.box('#303848', 0.3, 0.45, 0, 0.6, 0.2, 1.2);
  for (const x of [-0.85, 0.5]) for (const z of [-0.8, 0.8]) { b.cyl('#181820', x, -0.2, z, 0.34, 0.3, 12, Math.PI / 2); b.cyl('#d0d4e0', x, -0.2, z, 0.14, 0.32, 8, Math.PI / 2); }
  person(b, 0.25, 0.3, 0, { coat: '#2858a0', hat: '#ffd030', ry: -Math.PI / 2, s: 0.95 });
  b.ball('#ffd060', -0.5, 0.72, 0, 0.13);
}
// 大きな旅客機。原点が玉の乗る翼の上面。機首は -x
function airliner(b, m) {
  const Z = -4.6, Y = 0.15;
  b.cyl('#f4f6fc', -1, Y, Z, 1.35, 13, 18, 0, 0, Math.PI / 2);
  b.add(once('nose', () => new THREE.SphereGeometry(1, 18, 10)), '#f4f6fc', -7.5, Y, Z, 0, 0, 0, 2.2, 1.35, 1.35);
  b.taper('#f4f6fc', 7.6, Y + 0.35, Z, 1.35, 4.4, 0.28, 18, 0, 0, -Math.PI / 2);
  for (const s of [-1, 1]) b.box('#e85848', -1, Y - 0.15, Z + s * 1.34, 13.4, 0.34, 0.05);
  b.box('#20408a', -8.6, Y + 0.6, Z, 0.9, 0.42, 1.7, 0, 0, -0.5);
  for (let x = -6.2; x < 5; x += 0.82) for (const s of [-1, 1]) b.ball('#ffd890', x, Y + 0.45, Z + s * 1.3, 0.2, 0.25, 0.09);
  // 主翼は手前と奥へ後ろ向きに伸びる
  for (const s of [1, -1]) {
    const z0 = Z + s * 1, z1 = s > 0 ? 5.6 : Z - 10;
    b.plate('#c8d0e4', [[-3, z0], [2.6, z0], [4.6, z1], [2.9, z1]], -0.06, 0.34);
    b.plate('#f4b828', [[3.0, z1 - s * 0.05], [4.6, z1 - s * 0.05], [4.85, z1 + s * 0.6], [3.9, z1 + s * 0.6]], 0.02, 0.34);
    const ez = s > 0 ? 3.4 : Z - 5.6;
    b.cyl('#e8ecf8', -0.9, -1.05, ez, 0.82, 2.6, 16, 0, 0, Math.PI / 2); b.cyl('#20408a', -2.25, -1.05, ez, 0.86, 0.3, 16, 0, 0, Math.PI / 2); b.cyl('#30384c', -2.36, -1.05, ez, 0.66, 0.12, 16, 0, 0, Math.PI / 2); b.box('#c8d0e4', -0.4, -0.55, ez, 1.8, 0.5, 0.2);
    // 水平尾翼
    b.plate('#c8d0e4', [[6, Z + s * 0.5], [8.4, Z + s * 0.5], [9.6, Z + s * 4.4], [8.5, Z + s * 4.4]], Y + 0.6, 0.18);
  }
  // 垂直尾翼。太陽の印
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([[5.4, 0], [9.4, 0], [10.6, 4.4], [8.8, 4.4]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.22, bevelEnabled: false }); b.list.push(piece(g, '#2a68c0', 0, Y + 0.9, Z - 0.11)); g.dispose();
  for (const s of [-1, 1]) { b.cyl('#ffd040', 8.7, Y + 3.6, Z + s * 0.13, 0.62, 0.04, 20, Math.PI / 2); b.cyl('#ff8040', 8.7, Y + 3.6, Z + s * 0.15, 0.36, 0.04, 16, Math.PI / 2); }
  // 翼の上の荷物置きの枠。玉はここに乗る
  b.box('#f4b828', 0, -0.05, 0, 2.6, 0.07, 2.6); b.box('#3a4260', 0, -0.012, 0, 2.3, 0.02, 2.3);
  for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) { b.cyl('#e8ecf4', x, 0.2, z, 0.08, 0.5, 7); b.ball('#e85040', x, 0.48, z, 0.1); }
  b.box('#e8ecf4', 0, 0.3, -1.26, 2.5, 0.08, 0.08);
  // 車輪。地上にいる間の支え
  for (const [x, z] of [[-6.5, Z], [1.5, Z + 1.3], [1.5, Z - 1.3]]) { b.cyl('#8890a8', x, -1.45, z, 0.12, 0.9, 7); b.cyl('#181820', x, -1.95, z, 0.45, 0.4, 12, Math.PI / 2); }
}
function movers(m, kit) {
  const g = new THREE.Group();
  if (m.skin === 'tug') {
    const c = new Bag(); tug(c); g.add(c.mesh()); const t = new Bag(); tractor(t); const tm = t.mesh(); kit.base.add(tm);
    kit.anim.push(() => {
      g.position.set(m.px, m.py, m.pz);
      // 着いたら牽引車は荷車を外して脇へよける
      const s = (m.a[0] - m.px) / (m.a[0] - m.b[0]), k = smooth(0.72, 1, s);
      tm.position.set(m.px - 2.7 + k * 0.6, m.py - 0.05, m.pz - k * 4.2); tm.rotation.y = -Math.sin(k * Math.PI) * 0.8;
    });
  } else if (m.skin === 'jet') {
    const p = new Bag(); airliner(p, m); g.add(p.mesh());
    // 翼の端の灯と、後ろに引く雲
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff4040' })); lamp.position.set(4.2, 0.2, 5.6); g.add(lamp);
    const puff = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff4ec', transparent: true, opacity: 0.5, depthWrite: false }), 44)), O = new THREE.Object3D(); puff.frustumCulled = false; kit.base.add(puff);
    kit.anim.push((t, w) => {
      const s = (m.a[0] - m.px) / (m.a[0] - m.b[0]), climb = Math.sin(TAU * s) * (s > 0 && s < 1 ? 1 : 0);
      // 玉が降りて離れるほど、後ろへ下がって道を空ける
      const off = w.ball.x < -55 ? Math.max(0, -62.4 - w.ball.x) + Math.max(0, m.pz - w.ball.z) : 0, away = smooth(0, 4.5, off) * 70;
      g.position.set(m.px + away, m.py, m.pz); g.rotation.z = -0.1 * climb; g.visible = away < 69;
      lamp.visible = Math.sin(t * 6) > 0;
      const air = smooth(0.05, 0.2, s) * (1 - smooth(0.85, 1, s));
      puff.visible = air > 0.01;
      for (let i = 0; i < 44; i++) {
        const k = ((i >> 1) / 22 + t * 0.9) % 1, z = i % 2 ? 3.4 : -10.2;
        O.position.set(m.px + 1 + k * 16, m.py - 1.05 - climb * k * 2.5, m.pz + z + Math.sin(i * 3 + t) * 0.15); O.scale.setScalar((0.25 + k * 0.8) * air * Math.min(1, (1 - k) * 3)); O.updateMatrix(); puff.setMatrixAt(i, O.matrix);
      }
      puff.instanceMatrix.needsUpdate = true;
    });
  } else if (m.skin === 'sorter') {
    // 黄と黒の大皿
    const b = new Bag(), n = 16;
    for (let i = 0; i < n; i++) {
      const geo = new THREE.CylinderGeometry(m.r, m.r, 0.24, 4, 1, false, i * TAU / n, TAU / n); b.add(geo, i % 2 ? '#f4c428' : '#343240', 0, -0.122, 0); geo.dispose();
      const a = (i + 0.5) * TAU / n; b.cyl('#e8ecf4', Math.sin(a) * m.r * 0.86, 0.005, Math.cos(a) * m.r * 0.86, 0.09, 0.02, 8);
    }
    b.cyl('#e85040', 0, 0.008, 0, 0.8, 0.02, 24); b.cyl('#fff0d0', 0, 0.02, 0, 0.45, 0.02, 20); for (const a of [0, 2.1, 4.2]) b.box('#e85040', Math.sin(a) * 1.5, 0.01, Math.cos(a) * 1.5, 0.16, 0.02, 1.2, 0, a);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; });
  } else if (m.type === 'arm') {
    const b = new Bag(); b.box('#e85040', 0, 0, 0, m.len * 2, 0.32, 0.26); for (let x = -m.len + 0.3; x < m.len; x += 0.5) b.box('#fff0d0', x, 0, 0, 0.18, 0.34, 0.28);
    for (const s of [-1, 1]) { b.ball('#f4f0e8', s * m.len, 0, 0, 0.27, 0.27, 0.27, 2); b.cyl('#3a4260', s * (m.len - 0.24), 0, 0, 0.2, 0.12, 10, 0, 0, Math.PI / 2); }
    b.cyl('#f4c428', 0, -0.05, 0, 0.36, 0.5, 14); b.ball('#3a4260', 0, 0.25, 0, 0.22);
    g.add(b.mesh()); g.position.set(m.x, m.y + 0.3, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; });
  } else if (m.skin === 'carousel') {
    // 重なる銀の板の受け取り台
    const b = new Bag(), n = 24;
    for (let i = 0; i < n; i++) { const geo = new THREE.CylinderGeometry(m.r, m.r, 0.2, 3, 1, false, i * TAU / n, TAU / n); b.add(geo, ['#d8dce8', '#b8c0d4', '#d8dce8', '#2a9aa0'][i % 4], 0, -0.102, 0); geo.dispose(); }
    b.ring('#f4b828', 0, 0.0, 0, m.r * 0.98, 0.07, Math.PI / 2, 0, 64); b.ring('#e85848', 0, 0, 0, m.r * 0.34, 0.06, Math.PI / 2, 0, 40);
    for (const [a, t] of [[0.3, 1], [2.3, 4], [4.4, 0]]) b.list.push(piece(bagGeo(t), tintOf(t), Math.cos(a) * 2, 0, Math.sin(a) * 2, 0, -a + 1.57, 0, 0.55, 0.55, 0.55));
    g.add(b.mesh(METAL())); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; });
  } else if (m.type === 'bump' || m.type === 'slider') {
    const b = new Bag();
    if (m.skin === 'island') {
      b.cyl('#c87848', 0, 0.2, 0, m.r, 0.4, 20); b.cyl('#f4e0b8', 0, 0.42, 0, m.r * 0.9, 0.06, 20);
      for (const [x, z, t, s] of [[-0.45, 0.2, 1, 0.9], [0.4, -0.3, 0, 1], [0.35, 0.5, 4, 0.9]]) b.list.push(piece(bagGeo(t), tintOf(t), x, 0.45, z, 0, rr(-1, 1), 0, s, s, s));
      b.cyl('#a8704c', -0.2, 0.9, -0.4, 0.05, 1, 6); b.ball('#3ac060', -0.2, 1.52, -0.4, 0.2, 0.26, 0.2); b.ball('#ffd030', -0.05, 1.66, -0.3, 0.14); b.taper('#e84830', 0.1, 1.64, -0.3, 0.07, 0.18, 0.2, 6, 0, 0, -Math.PI / 2); b.stick('#2870d0', [-0.3, 1.4, -0.5], [-0.55, 1, -0.6], 0.06);
    } else {
      b.cyl('#2a9ab8', 0, m.tall * 0.45, 0, m.r, m.tall * 0.85, 16); for (const y of [0.1, 0.75]) b.ring('#fff0d0', 0, y * m.tall, 0, m.r * 1.01, 0.04); b.ball('#f4b828', 0, m.tall * 0.9, 0, m.r * 0.9, m.r * 0.4, m.r * 0.9, 2); b.ring('#303038', 0, m.tall * 1.08, 0, 0.16, 0.035, 0, 0, 12);
    }
    g.add(b.mesh());
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  } else return null;
  return g;
}

/* ---- ゴール。待っている家族 ---- */
function family(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, Y = G.h;
  const rug = new Bag(); rug.cyl('#ffd860', cx, Y + 0.008, cz, 1.9, 0.012, 36); rug.cyl('#fff4d8', cx, Y + 0.014, cz, 1.55, 0.012, 36); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; rug.ball('#e8583a', cx + Math.cos(a) * 1.72, Y + 0.02, cz + Math.sin(a) * 1.72, 0.12, 0.02, 0.12); }
  g.add(rug.mesh());
  const who = [[cx - 2.2, cz - 1.2, { coat: '#1ca8a0', hat: '#fff0c0', s: 1.9, ry: 0.9, wave: true }], [cx + 0.2, cz - 2.6, { coat: '#e85878', s: 1.75, ry: 0.4 }], [cx - 0.4, cz - 0.9, { coat: '#f4a828', s: 1.15, ry: 0.6, wave: true }]].map(([x, z, o]) => {
    const b = new Bag(); person(b, 0, 0, 0, o); const m = b.mesh(); m.position.set(x, Y, z); g.add(m); return m;
  });
  const dog = new Bag(); dog.ball('#e8c898', 0, 0.3, 0, 0.34, 0.22, 0.2); dog.ball('#e8c898', 0.34, 0.54, 0, 0.18); for (const z of [-0.14, 0.14]) { dog.ball('#a87848', 0.3, 0.64, z, 0.07, 0.13, 0.05); dog.ball('#201810', 0.5, 0.57, z * 0.5, 0.028); } for (const x of [-0.2, 0.2]) for (const z of [-0.12, 0.12]) dog.cyl('#e8c898', x, 0.1, z, 0.05, 0.2, 6); dog.stick('#e8c898', [-0.3, 0.38, 0], [-0.52, 0.66, 0], 0.05);
  const dm = dog.mesh(); dm.position.set(cx - 2.2, Y, cz + 0.9); g.add(dm);
  let done;
  kit.anim.push((t, w) => {
    if (w.phase !== 'done') done = undefined; else if (done === undefined) done = t;
    const a = done === undefined ? 0 : t - done;
    who.forEach((m, i) => { m.position.y = Y + (a ? Math.abs(Math.sin(a * 5 + i)) * 0.5 : Math.max(0, Math.sin(t * 3 + i * 2)) * 0.05); });
    dm.position.y = Y + (a ? Math.abs(Math.sin(a * 8)) * 0.4 : 0); dm.rotation.y = 0.5 + Math.sin(t * 9) * 0.05;
  });
  return g;
}

let ST = null;
const newState = () => ({ phase: 0, last: 0, high: 0, desk: 0, ramp: 0, hall: 0, fly: 0, open: 0, tmp: C('#000') });
// 0 夜明け前の受付  1 ベルトの部屋  2 朝焼けの駐機場  3 雲の上の朝日  4 南の国の昼
const LOOK = [
  { top: '#1c2250', mid: '#5a4a88', low: '#d88098', sun: '#c8c0ff', p: 1.5, up: '#8890d8', haze: '#6a5890', fill: 1.15, env: 0.75, bloom: 0.5 },
  { top: '#2a3468', mid: '#8a6898', low: '#f0a088', sun: '#ffd0a0', p: 2.6, up: '#d8d0f0', haze: '#8a6c8c', fill: 1.2, env: 0.72, bloom: 0.42 },
  { top: '#182a64', mid: '#b86c98', low: '#ffa870', sun: '#ffb890', p: 2.3, up: '#98a8e8', haze: '#9c6890', fill: 0.85, env: 0.7, bloom: 0.45 },
  { top: '#2858b8', mid: '#ffb0a0', low: '#ffd8a0', sun: '#ffc890', p: 2.4, up: '#b8c8ff', haze: '#f0b0a8', fill: 0.8, env: 0.7, bloom: 0.28 },
  { top: '#2a8ae0', mid: '#80d0f0', low: '#e8fcff', sun: '#fff4d8', p: 3.2, up: '#c0ecff', haze: '#c8ecf0', fill: 0.85, env: 0.82, bloom: 0.22 },
];
function dome(kit, st) {
  const u = { top: { value: C(LOOK[0].top) }, mid: { value: C(LOOK[0].mid) }, low: { value: C(LOOK[0].low) } };
  const m = fx(new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;uniform vec3 top,mid,low;void main(){float h=normalize(p).y;vec3 c=h>-.35?mix(mid,top,smoothstep(-.35,.25,h)):mix(low,mid,smoothstep(-.75,-.35,h));gl_FragColor=vec4(c,1.);}' })));
  m.renderOrder = -10; kit.group.add(m); st.dome = u; kit.anim.push((t, w) => m.position.set(w.ball.x, 0, w.ball.z));
}

export default {
  ground: GY,
  dust: [0.1, 0.05, '#ffe8c0'],
  floor: { main: ['#ffffff', '#e8e8f0'], station: ['#ffffff', '#f4ece4'], parlor: ['#ffffff', '#eef2f8'], fair: ['#ffffff', '#eceef8'], court: ['#ffffff', '#f8f4ec'], tower: ['#ffffff', '#f0f0f8'], sweets: ['#ffffff', '#f4ece4'], slide: ['#ffffff', '#fbf6ee'], table: ['#ffffff', '#f8ece8'], chute: ['#ffffff', '#eef0f8'] },
  rail: { color: '#d8e0f0', metalness: 0.7, roughness: 0.28 },
  trim: { color: '#f4b828', roughness: 0.4, metalness: 0.35 },
  skirt: 0.45,
  thick: 0.24,
  foe: null,
  mat(name) {
    const belt = name in BELT_SPEED, t = tile(belt ? 'belt' : PAINT[name] ? name : 'fair');
    const map = belt ? t.clone() : t; if (belt) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true; (this.belts ||= {})[name] = map; }
    const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: name === 'station' || name === 'tower' || name === 'slide' ? 0.3 : 0.65, metalness: name === 'fair' || name === 'parlor' || name === 'chute' ? 0.3 : 0 });
    m.emissive = C('#ffffff'); m.emissiveMap = map; m.emissiveIntensity = 0.06;
    return m;
  },
  side(name) { return new THREE.MeshStandardMaterial({ color: SIDE[name] || SIDE.main, roughness: 0.5, metalness: 0.25, side: THREE.DoubleSide }); },
  paint(s, u, v) { return v < 0.11 || v > 0.89 ? (Math.floor(u * 24) % 2 && s.skin === 'loader' ? '#404050' : s.skin === 'loader' ? '#ffd040' : '#f4f8ff') : '#ffffff'; },
  mover: movers,
  goal: family,
  check(c, i, kit) {
    // 荷札の旗。通ると立つ
    const g = new THREE.Group(), flags = [];
    for (const [x, z] of [[c.x + 0.14, c.z + 0.14], [c.x + c.w - 0.14, c.z + 0.14]]) {
      const b = new Bag(); b.cyl('#c8ccd8', 0, 0.45, 0, 0.04, 0.9, 6); b.ball('#f4b828', 0, 0.92, 0, 0.08);
      const f = new Bag(); f.box('#e84858', 0.24, 0, 0, 0.44, 0.28, 0.03); f.cyl('#fff4e0', 0.34, 0, 0.02, 0.06, 0.02, 10, Math.PI / 2);
      const o = new THREE.Group(), fm = f.mesh(); fm.position.y = 0.72; o.add(b.mesh(), fm); o.position.set(x, c.h, z); g.add(o); flags.push(fm);
    }
    kit.anim.push((t, w) => flags.forEach((f) => { const up = w.checkIndex >= i; f.position.y = up ? 0.72 : 0.26; f.rotation.y = up ? Math.sin(t * 4 + i) * 0.25 : 0; }));
    return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2a3468'); q.addColorStop(0.6, '#8a6898'); q.addColorStop(1, '#f0a088'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const st = (ST = newState()), pts = roadPoints(kit);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(G0.s, G0.s), new THREE.MeshStandardMaterial({ map: groundTex(), roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.position.set(G0.x + G0.s / 2, GY - 0.06, G0.z + G0.s / 2); floor.receiveShadow = true; kit.group.add(floor);
    dome(kit, st); pillars(kit, pts); lobby(kit, pts, st); sortingHall(kit, pts); decoBelts(kit, pts); sorterFrame(kit); apron(kit, pts); holdArea(kit); island_(kit, pts); clouds(kit, st); secrets(kit);
    const self = this;
    kit.anim.push((t) => { for (const [k, map] of Object.entries(self.belts || {})) map.offset.x = -((t * BELT_SPEED[k]) / 4) % 1; });
  },
  mood(t, w, env) {
    const st = ST; if (!st) return;
    const b = w.ball, jet = w.movers.find((q) => q.skin === 'jet');
    const js = clamp01((jet.a[0] - jet.px) / (jet.a[0] - jet.b[0]));
    const flying = js > 0.001 && js < 0.999 && Math.abs(b.x - jet.px) < 2.5;
    const want = flying ? (js < 0.75 ? 3 : 4) : [0, 0, 1, 2, 2, 2, 4, 4][Math.max(0, Math.min(7, w.checkIndex + 1))];
    const dt = Math.abs(t - st.last) > 0.5 ? 99 : Math.max(0, t - st.last); st.last = t;
    const ease = (k, to, r) => (k + (to - k) * (1 - Math.exp(-r * dt)));
    st.phase = ease(st.phase, want, 0.8);
    const p = st.phase, i = Math.min(LOOK.length - 2, Math.floor(p)), f = p - i, A = LOOK[i], B = LOOK[i + 1], num = (k) => A[k] + (B[k] - A[k]) * f;
    const col = (k, out) => out.set(A[k]).lerp(st.tmp.set(B[k]), f);
    col('sun', env.sun.color); env.sun.intensity = num('p'); col('haze', env.haze.color); col('up', env.fill.color); env.fill.groundColor.copy(env.haze.color).multiplyScalar(0.7); env.fill.intensity = num('fill');
    env.rim.color.set('#ffb080'); env.rim.intensity = 0.9;
    env.scene.environmentIntensity = num('env'); env.bloom.strength = num('bloom');
    env.haze.near = 24; env.haze.far = 100;
    st.high = smooth(9.5, 13.5, jet.py) * (flying ? 1 : 0);
    if (st.dome) { col('top', st.dome.top.value); col('mid', st.dome.mid.value); col('low', st.dome.low.value); }
    const cam = env.camera;
    if (!cam) return;
    // ベルトの部屋は低く見上げ、飛ぶ間は大きく引く
    const hall = b.x > 3 && b.x < 22 && b.z > 6 && b.z < 25 && b.y > 3 ? 1 : 0;
    const fly = flying ? smooth(0, 0.14, js) * (1 - smooth(0.86, 1, js)) : 0;
    const open = w.phase === 'done' ? 1 : smooth(-30, -33.5, b.z) * (b.x < -55 ? 1 : 0);
    const desk = b.x > 28.5 && b.z > 18 ? 1 : 0, ramp = b.x < -9 && b.x > -27 && b.y > 5 && Math.abs(b.z - 10) < 3 ? 1 : 0;
    st.desk = dt > 1 ? desk : ease(st.desk, desk, 1.4); st.ramp = dt > 1 ? ramp : ease(st.ramp, ramp, 1.2);
    const low = st.desk + st.ramp;
    st.hall = dt > 1 ? hall : ease(st.hall, hall, 1.2); st.fly = dt > 1 ? fly : ease(st.fly, fly, 2.4); st.open = dt > 1 ? open : ease(st.open, open, 1.6);
    const tall = cam.aspect < 1, base = 25 * Math.max(1, Math.min(1.45, 0.95 / cam.aspect));
    cam.position.set(1, 0.98 - 0.58 * st.hall - 0.68 * st.fly - 0.3 * st.open - 0.36 * st.desk - 0.43 * st.ramp, 1 - 0.45 * st.fly).setLength(base * (1 - 0.12 * st.hall - 0.14 * st.fly + (tall ? 0.1 : -0.06) * st.open));
    const o = st.open;
    cam.lookAt(-3 * st.hall - 1.2 * st.fly - 0.8 * low + o * (-67.5 - b.x), 1.3 * st.hall + 2 * st.fly + 1.4 * o + 1.5 * st.desk + 1.6 * st.ramp, -2.2 * st.hall - 3 * st.fly - 2 * low + o * (-34.5 - b.z));
    cam.fov = 30 + 9 * st.hall + 9 * st.fly; cam.far = 700; cam.updateProjectionMatrix();
    env.haze.near += 14 * st.hall + 30 * st.fly; env.haze.far += 30 * st.hall + 90 * st.fly;
  },
  react(e, api) {
    if (e.type !== 'secret') return false;
    const b = api.world.ball; api.burst?.({ x: b.x, y: b.y + 0.8, z: b.z }, 24, 3, ['#ffd84a', '#ff8ab0', '#8ad0ff'], 1, 1.2, 6);
    api.sound?.event?.(e);
    return true;
  },
};
