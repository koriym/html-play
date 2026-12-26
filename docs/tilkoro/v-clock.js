// 真夜中の時計塔の見た目: 月夜の屋根、歯車、鐘楼、光る大文字盤、人形の回廊、振り子と十二時の鐘。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -6;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), FACE = Math.PI / 4; // FACE: カメラへ正面を向ける回り角
const KAN = ['十二', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一'];
const MAP = 44; // 床の絵 1 枚が覆うマス数

// ---- 形を材質ごとに貯めて 1 つにまとめる ----
class Pile {
  constructor() { this.by = new Map(); }
  add(mat, g, pos, rot, scale) {
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    if (scale) g.scale(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ')));
    if (pos) g.translate(...pos);
    if (!this.by.has(mat)) this.by.set(mat, []);
    this.by.get(mat).push(g); return this;
  }
  build(group, shadow = true) {
    for (const [m, list] of this.by) {
      const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = shadow; mesh.receiveShadow = true;
      if (m.transparent) { mesh.userData.fx = true; mesh.castShadow = false; }
      group.add(mesh);
    }
    this.by.clear();
  }
}
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylG = (r0, r1, h, n = 20, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const sphG = (r, a = 16, b = 10) => new THREE.SphereGeometry(r, a, b);
const torG = (r, t, a = 8, b = 40, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const latheG = (pts, n = 24) => new THREE.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? pts.slice().reverse() : pts).map((p) => new THREE.Vector2(...p)), n); // 下から上の順で面が外を向く
// uv を世界の長さに合わせた箱（絵 1 枚 = 4 マス）
function wallBox(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z);
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 4, (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)) / 4);
  return g;
}
// 歯車（XY 面）。歯の中心が角度 0 に来る。pitch は歯の中ほどの半径
function gearG(pitch, teeth, th, { spokes = 6, tooth = 0.13, rim = 0.16 } = {}) {
  const s = new THREE.Shape(), r1 = pitch + tooth, r0 = pitch - tooth, da = TAU / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * da;
    [[-0.3, r0], [-0.16, r1], [0.16, r1], [0.3, r0], [0.7, r0]].forEach(([k, r], j) => { const q = a + k * da; s[i || j ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); });
  }
  const inner = r0 - rim, hub = pitch * 0.2;
  if (spokes) for (let i = 0; i < spokes; i++) {
    const a = i * TAU / spokes, gap = TAU / spokes, w = 0.09 * pitch / 2 + 0.05, h = new THREE.Path(), e0 = w / inner, e1 = w / hub;
    h.absarc(0, 0, inner, a + e0, a + gap - e0, false); h.absarc(0, 0, hub, a + gap - Math.min(e1, gap * 0.45), a + Math.min(e1, gap * 0.45), true);
    s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1, curveSegments: Math.max(6, teeth / 3 | 0) });
  g.translate(0, 0, -th / 2); return g;
}

// ---- 絵 ----
const speck = (g, x, y, w, h, r, n, cols, a) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * r(); g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } g.globalAlpha = 1; };
const star = (g, x, y, r0, r1, n, col, rot = 0) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r0 : r1; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
const circle = (g, x, y, r, fill, stroke, w = 1) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
const word = (g, t, x, y, size, col, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.font = `700 ${size}px "Hiragino Mincho ProN", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };

// 床の地図。1 マス = K px
function floorMap(g, s) {
  const K = s / MAP, r = rng(31);
  g.fillStyle = '#6a6458'; g.fillRect(0, 0, s, s);
  const area = (x, z, w, d, draw) => { g.save(); g.beginPath(); g.rect(x * K, z * K, w * K, d * K); g.clip(); draw(x * K, z * K, w * K, d * K); g.restore(); };
  const frame = (X, Y, W, H, col, col2) => { g.strokeStyle = col; g.lineWidth = K * 0.22; g.strokeRect(X + K * 0.11, Y + K * 0.11, W - K * 0.22, H - K * 0.22); g.strokeStyle = col2; g.lineWidth = K * 0.05; g.strokeRect(X + K * 0.27, Y + K * 0.27, W - K * 0.54, H - K * 0.54); for (let i = 0.5; i < W / K; i += 0.5) { circle(g, X + i * K, Y + K * 0.11, K * 0.05, col2); circle(g, X + i * K, Y + H - K * 0.11, K * 0.05, col2); } for (let i = 0.5; i < H / K; i += 0.5) { circle(g, X + K * 0.11, Y + i * K, K * 0.05, col2); circle(g, X + W - K * 0.11, Y + i * K, K * 0.05, col2); } };
  // 月の屋根: 青い石板と銀の星
  area(0, 0, 4, 4, (X, Y, W, H) => {
    for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const x = X + (i + (j % 2) / 2) * K * 0.5, y = Y + j * K * 0.5; g.fillStyle = ['#5f86c8', '#4c71b4', '#7398d4', '#547cbe'][r() * 4 | 0]; g.fillRect(x + 1, y + 1, K * 0.5 - 2, K * 0.5 - 2); g.fillStyle = 'rgba(220,235,255,.45)'; g.fillRect(x + 2, y + 2, K * 0.5 - 4, 3); g.fillStyle = 'rgba(8,16,50,.5)'; g.fillRect(x + 2, y + K * 0.5 - 5, K * 0.5 - 4, 3); }
    circle(g, X + W / 2, Y + H / 2, K * 1.25, 'rgba(20,34,90,.75)', '#dfeaff', K * 0.09);
    circle(g, X + W / 2 - K * 0.1, Y + H / 2, K * 0.75, '#fdf3c4'); circle(g, X + W / 2 + K * 0.22, Y + H / 2 - K * 0.14, K * 0.66, '#1c2c6c');
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; star(g, X + W / 2 + Math.cos(a) * K * 1.02, Y + H / 2 + Math.sin(a) * K * 1.02, K * 0.04, K * 0.13, 4, '#eaf2ff'); }
    frame(X, Y, W, H, '#c9d8f4', '#24336e');
  });
  // 歯車の間の踊り場: 赤銅の板と鋲
  const plates = (X, Y, W, H) => {
    for (let j = 0; j < H / K; j++) for (let i = 0; i < W / K; i++) { const x = X + i * K, y = Y + j * K, q = g.createLinearGradient(x, y, x + K, y + K); const c = ['#d8804a', '#c06a3a', '#e09058'][(i + j * 2) % 3]; q.addColorStop(0, '#f2b080'); q.addColorStop(0.35, c); q.addColorStop(1, '#8a4224'); g.fillStyle = q; g.fillRect(x + 1.5, y + 1.5, K - 3, K - 3); for (const [a, b] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) { circle(g, x + a * K + 1, y + b * K + 1.5, K * 0.065, '#4a1c0c'); circle(g, x + a * K, y + b * K, K * 0.055, '#ffd9a8'); } }
    speck(g, X, Y, W, H, r, 500, ['#3a8a74', '#ffd8b0', '#5a2410'], 0.5);
  };
  area(14, 0, 4, 4, (X, Y, W, H) => {
    plates(X, Y, W, H);
    const cx = X + W / 2, cy = Y + H / 2; g.save(); g.translate(cx, cy);
    g.fillStyle = '#f4c45a'; g.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, q = i % 4 < 2 ? K * 1.3 : K * 1.08; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.restore();
    circle(g, cx, cy, K * 0.85, '#7a3a1c', '#ffe3a0', K * 0.08); for (let i = 0; i < 6; i++) { g.save(); g.translate(cx, cy); g.rotate(i * TAU / 6); g.fillStyle = '#f4c45a'; g.fillRect(0, -K * 0.07, K * 0.85, K * 0.14); g.restore(); } circle(g, cx, cy, K * 0.24, '#ffe3a0', '#5a2a10', K * 0.06);
    frame(X, Y, W, H, '#e8b050', '#5a2410');
  });
  // 鐘楼: 寄せ木（やはず張り）と緑青の帯
  const parquet = (X, Y, W, H) => {
    g.fillStyle = '#7a4620'; g.fillRect(X, Y, W, H); const u = K * 0.5;
    for (let j = -2; j < H / u + 2; j++) for (let i = 0; i < W / u; i++) { const x = X + i * u, y = Y + j * u, up = i % 2; g.fillStyle = ['#d99a55', '#c4823e', '#e8ad68', '#b06c30'][r() * 4 | 0]; g.beginPath(); g.moveTo(x + 1, y + (up ? u : 0)); g.lineTo(x + u - 1, y + (up ? 0 : u)); g.lineTo(x + u - 1, y + (up ? 0 : u) + u - 2); g.lineTo(x + 1, y + (up ? u : 0) + u - 2); g.fill(); g.strokeStyle = 'rgba(255,226,170,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 3, y + (up ? u : 0) + u * 0.4); g.lineTo(x + u - 3, y + (up ? 0 : u) + u * 0.4); g.stroke(); }
  };
  area(15, 4, 2, 9, (X, Y, W, H) => {
    parquet(X, Y, W, H);
    for (const x of [X, X + W - K * 0.26]) { g.fillStyle = '#4fb59a'; g.fillRect(x, Y, K * 0.26, H); for (let i = 0; i < H / K * 2; i++) circle(g, x + K * 0.13, Y + i * K * 0.5 + K * 0.2, K * 0.06, '#eafff4'); }
    for (const z of [7, 10.5]) { g.fillStyle = 'rgba(40,16,6,.55)'; g.fillRect(X, z * K - K * 0.32, W, K * 0.64); for (let i = 0; i < 5; i++) star(g, X + (i + 0.5) * W / 5, z * K, K * 0.05, K * 0.17, 4, '#ffd46a'); }
  });
  area(14, 13, 4, 4, (X, Y, W, H) => {
    parquet(X, Y, W, H); const cx = X + W / 2, cy = Y + H / 2;
    circle(g, cx, cy, K * 1.35, '#2f7f6c', '#ffe09a', K * 0.1); for (let i = 0; i < 16; i++) { g.save(); g.translate(cx, cy); g.rotate(i * TAU / 16); g.fillStyle = i % 2 ? '#9fe0c8' : '#f6d684'; g.beginPath(); g.moveTo(0, -K * 0.13); g.lineTo(K * 1.24, 0); g.lineTo(0, K * 0.13); g.fill(); g.restore(); } circle(g, cx, cy, K * 0.36, '#8a5a1c', '#ffe09a', K * 0.08);
    frame(X, Y, W, H, '#4fb59a', '#f6d684');
  });
  // 時計盤の広場: 乳白の盤と金の漢数字
  area(12, 25, 8, 7, (X, Y, W, H) => {
    g.fillStyle = '#26386e'; g.fillRect(X, Y, W, H);
    for (let j = 0; j < 14; j++) for (let i = 0; i < 16; i++) { g.fillStyle = (i + j) % 2 ? '#31478a' : '#22336a'; g.fillRect(X + i * K / 2 + 1, Y + j * K / 2 + 1, K / 2 - 2, K / 2 - 2); }
    speck(g, X, Y, W, H, r, 900, ['#cfe0ff', '#ffd46a'], 0.6);
    const cx = 16 * K, cy = 28.5 * K;
    circle(g, cx, cy, K * 3.35, '#c89438'); circle(g, cx, cy, K * 3.12, '#d9bf84'); circle(g, cx, cy, K * 2.95, '#e6d2a0'); circle(g, cx, cy, K * 2.2, null, '#6a4410', K * 0.09); circle(g, cx, cy, K * 1.05, '#2c4488', '#8a6424', K * 0.12);
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = '#4a3010'; g.fillRect(-(i % 5 ? 1 : 3), -K * 3.05, i % 5 ? 2 : 6, K * (i % 5 ? 0.14 : 0.3)); g.restore(); }
    KAN.forEach((n, i) => { const a = i / 12 * TAU; word(g, n, cx + Math.sin(a) * K * 2.5, cy - Math.cos(a) * K * 2.5, K * (n.length > 1 ? 0.4 : 0.56), '#1c0e02', a); });
    for (let i = 0; i < 12; i++) { g.save(); g.translate(cx, cy); g.rotate(i / 12 * TAU); g.strokeStyle = '#b8862c'; g.lineWidth = K * 0.05; g.beginPath(); g.ellipse(0, -K * 1.6, K * 0.16, K * 0.45, 0, 0, TAU); g.stroke(); g.restore(); }
    star(g, cx, cy, K * 0.3, K * 0.95, 8, '#b8862c');
    frame(X, Y, W, H, '#e8c060', '#26386e');
  });
  // 坂: 真ちゅうの踏み板
  area(7, 28, 5, 2, (X, Y, W, H) => {
    for (let i = 0; i < W / K * 2; i++) { const x = X + i * K / 2, q = g.createLinearGradient(x, 0, x + K / 2, 0); q.addColorStop(0, '#ffe7a8'); q.addColorStop(0.3, '#d9a543'); q.addColorStop(1, '#8a5a18'); g.fillStyle = q; g.fillRect(x, Y, K / 2 - 2, H); }
    speck(g, X, Y, W, H, r, 400, ['#fff', '#5a3808'], 0.45); for (const y of [Y, Y + H - K * 0.22]) { g.fillStyle = '#5a3408'; g.fillRect(X, y, W, K * 0.22); for (let i = 0; i < W / K * 3; i++) circle(g, X + i * K / 3 + K / 6, y + K * 0.11, K * 0.06, '#ffd980'); }
  });
  // からくり人形の回廊: 赤いじゅうたんと金の縁
  const carpet = (X, Y, W, H, vertical) => {
    g.fillStyle = '#b81e34'; g.fillRect(X, Y, W, H);
    for (let j = 0; j < H / K * 2; j++) for (let i = 0; i < W / K * 2; i++) { const x = X + (i + 0.5) * K / 2, y = Y + (j + 0.5) * K / 2; if ((i + j) % 2) { g.fillStyle = '#d8364a'; g.beginPath(); g.moveTo(x, y - K * 0.22); g.lineTo(x + K * 0.22, y); g.lineTo(x, y + K * 0.22); g.lineTo(x - K * 0.22, y); g.fill(); } else star(g, x, y, K * 0.045, K * 0.14, 4, '#f4c45a'); }
    speck(g, X, Y, W, H, r, W * H / 140 | 0, ['#ff7a80', '#5a0814'], 0.5);
    frame(X + (vertical ? 0 : -K), Y + (vertical ? -K : 0), W + (vertical ? 0 : 2 * K), H + (vertical ? 2 * K : 0), '#f0bc4c', '#5a0814');
  };
  area(1, 26, 6, 6, (X, Y, W, H) => {
    carpet(X, Y, W, H, false); frame(X, Y, W, H, '#f0bc4c', '#5a0814');
    const cx = 4.4 * K, cy = 29 * K; circle(g, cx, cy, K * 1.95, '#5a0c1c', '#f4c45a', K * 0.14); circle(g, cx, cy, K * 1.55, null, '#f4c45a', K * 0.05); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; star(g, cx + Math.cos(a) * K * 1.75, cy + Math.sin(a) * K * 1.75, K * 0.05, K * 0.15, 4, '#ffe09a'); } star(g, cx, cy, K * 0.4, K * 1.2, 6, '#f4c45a');
  });
  area(1, 32, 2, 5, (X, Y, W, H) => carpet(X, Y, W, H, true));
  // 振り子の間: 深緑の石と金の市松
  const marble = (X, Y, W, H) => {
    for (let j = 0; j < H / K; j++) for (let i = 0; i < W / K; i++) { const x = X + i * K, y = Y + j * K; g.fillStyle = (i + j) % 2 ? '#1f6a50' : '#2f8a68'; g.fillRect(x, y, K, K); g.strokeStyle = 'rgba(190,255,220,.28)'; g.lineWidth = 1.4; g.beginPath(); let px = x, py = y + r() * K; g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += K / 4; py += (r() - 0.5) * K * 0.5; g.lineTo(px, py); } g.stroke(); g.strokeStyle = '#d8ac48'; g.lineWidth = 2.5; g.strokeRect(x, y, K, K); star(g, x, y, K * 0.04, K * 0.14, 4, '#ffd978'); }
  };
  area(1, 37, 6, 5, (X, Y, W, H) => {
    marble(X, Y, W, H); const cx = 4 * K, cy = 39.5 * K; // 十二時の少し前を指す文字盤
    circle(g, cx, cy, K * 2.15, '#e8b84c'); circle(g, cx, cy, K * 1.95, '#d9b872', '#5a3408', K * 0.08); circle(g, cx, cy, K * 1.25, null, '#8a6424', K * 0.06);
    KAN.forEach((n, i) => { const a = i / 12 * TAU; word(g, n, cx + Math.sin(a) * K * 1.6, cy - Math.cos(a) * K * 1.6, K * (n.length > 1 ? 0.26 : 0.36), '#24140a', a); });
    g.strokeStyle = '#1c2450'; g.lineCap = 'round'; for (const [a, len, w] of [[-0.52, 1.35, 0.13], [-0.08, 0.95, 0.22]]) { g.lineWidth = K * w; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * K * len, cy - Math.cos(a) * K * len); g.stroke(); } circle(g, cx, cy, K * 0.22, '#c8962c', '#5a3408', K * 0.05);
    frame(X, Y, W, H, '#e8b84c', '#0c3a2a');
  });
  area(11, 37, 6, 5, (X, Y, W, H) => {
    marble(X, Y, W, H); const cx = 15 * K, cy = 39.5 * K;
    circle(g, cx, cy, K * 1.9, '#e8b84c'); circle(g, cx, cy, K * 1.72, '#14503c'); for (let i = 0; i < 24; i++) { g.save(); g.translate(cx, cy); g.rotate(i / 24 * TAU); g.fillStyle = i % 2 ? '#ffe09a' : '#c8962c'; g.beginPath(); g.moveTo(-K * 0.09, 0); g.lineTo(0, -K * (i % 2 ? 1.25 : 1.65)); g.lineTo(K * 0.09, 0); g.fill(); g.restore(); } circle(g, cx, cy, K * 0.6, '#c99a4c', '#8a5a18', K * 0.1); word(g, '十二', cx, cy, K * 0.55, '#5a2a08', -FACE);
    frame(X, Y, W, H, '#e8b84c', '#0c3a2a');
  });
}

// 切り口の帯: 真ちゅうの縦溝
function ledge(g, s) {
  g.fillStyle = '#c8923a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 16; i++) { const x = i * s / 16, q = g.createLinearGradient(x, 0, x + s / 16, 0); q.addColorStop(0, '#ffdf98'); q.addColorStop(0.45, '#c8923a'); q.addColorStop(1, '#5a3410'); g.fillStyle = q; g.fillRect(x + 3, 0, s / 16 - 6, s); }
}
// 塔の壁。4 マスで 1 枚。窓の灯りは別の絵（光る分）にも描く
const WALLS = {
  roof: { base: '#3a548c', mortar: '#1c2a52', win: '#ffd98a', trim: '#aac4f0' },
  gear: { base: '#9a4c2a', mortar: '#4a200e', win: '#ffb45a', trim: '#f0b450' },
  bell: { base: '#5a8478', mortar: '#26423c', win: '#fff0b0', trim: '#9fe0c8' },
  plaza: { base: '#c8b48c', mortar: '#7a6848', win: '#ffd070', trim: '#e8b84c' },
  doll: { base: '#8a1c30', mortar: '#4a0814', win: '#ffc870', trim: '#f4c45a' },
  green: { base: '#1e5a44', mortar: '#0a2a1e', win: '#ffe09a', trim: '#e8b84c' },
};
function wallArt(k, lit) {
  return (g, s) => {
    const c = WALLS[k], r = rng(k.length * 97 + k.charCodeAt(0)), u = s / 4;
    g.fillStyle = lit ? '#000' : c.mortar; g.fillRect(0, 0, s, s);
    if (!lit) for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const x = (i + (j % 2) / 2) * u / 2, y = j * u / 4; g.fillStyle = c.base; g.fillRect(x + 2, y + 2, u / 2 - 4, u / 4 - 4); g.fillStyle = `rgba(255,255,255,${r() * 0.16})`; g.fillRect(x + 2, y + 2, u / 2 - 4, 4); g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.25})`; g.fillRect(x + 2, y + u / 4 - 9, u / 2 - 4, 7); }
    if (!lit) for (const y of [0, s / 2]) { g.fillStyle = c.trim; g.fillRect(0, y, s, u * 0.14); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + u * 0.14, s, u * 0.07); for (let i = 0; i < 32; i++) { g.fillStyle = c.trim; g.fillRect(i * s / 32 + 4, y + u * 0.2, s / 64, u * 0.1); } }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = (i * 2 + 1) * u + (j ? u * 0.5 : -u * 0.5), y = j * s / 2 + u * 1.2, w = u * 0.36, h = u * 0.5, on = !j || i;
      const arch = (p) => { g.beginPath(); g.moveTo(x - w - p, y + h + p); g.lineTo(x - w - p, y - h * 0.2); g.arc(x, y - h * 0.2, w + p, Math.PI, 0); g.lineTo(x + w + p, y + h + p); g.closePath(); };
      if ((i + j) % 2) { // 窓のない区画は歯車の飾り
        if (lit) continue;
        g.save(); g.translate(x, y); g.fillStyle = c.trim; g.beginPath(); for (let q = 0; q < 48; q++) { const a = q / 48 * TAU, R = q % 4 < 2 ? u * 0.52 : u * 0.42; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.fill();
        circle(g, 0, 0, u * 0.32, c.mortar); for (let q = 0; q < 6; q++) { g.rotate(TAU / 6); g.fillStyle = c.trim; g.fillRect(0, -u * 0.035, u * 0.34, u * 0.07); } circle(g, 0, 0, u * 0.1, c.trim, c.mortar, 4); g.restore();
        continue;
      }
      if (!lit) { arch(u * 0.09); g.fillStyle = c.trim; g.fill(); }
      arch(0); if (on) { const q = g.createLinearGradient(x, y - h, x, y + h); q.addColorStop(0, c.win); q.addColorStop(1, '#e0782a'); g.fillStyle = q; } else g.fillStyle = lit ? '#000' : '#101830'; g.fill();
      if (on && k === 'doll' && !lit) { g.fillStyle = '#4a1020'; circle(g, x, y + h * 0.05, w * 0.32, '#4a1020'); g.beginPath(); g.moveTo(x - w * 0.55, y + h); g.lineTo(x, y + h * 0.1); g.lineTo(x + w * 0.55, y + h); g.fill(); }
      g.fillStyle = lit ? '#000' : c.mortar; g.fillRect(x - 3, y - h, 6, h * 2); g.fillRect(x - w, y - 3, w * 2, 6);
      if (!lit) { g.fillStyle = c.trim; g.fillRect(x - w - u * 0.14, y + h + u * 0.06, (w + u * 0.14) * 2, u * 0.09); }
    }
    if (!lit) speck(g, 0, 0, s, s, r, 2500, ['#000', '#fff'], 0.18);
  };
}
// 大文字盤（乳白のガラスと鉄の枠）
function bigDial(g, s) {
  const c = s / 2, R = s / 2;
  g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  const q = g.createRadialGradient(c, c, 0, c, c, R); q.addColorStop(0, '#fffdf0'); q.addColorStop(0.55, '#ffedbc'); q.addColorStop(1, '#e8b868'); circle(g, c, c, R, q);
  const r = rng(77); for (let i = 0; i < 260; i++) circle(g, r() * s, r() * s, 8 + r() * 46, `rgba(${r() < 0.5 ? '255,255,255' : '210,160,90'},.07)`);
  circle(g, c, c, R * 0.975, null, '#2a1606', R * 0.05); circle(g, c, c, R * 0.9, null, '#3a2208', 7); circle(g, c, c, R * 0.66, null, '#3a2208', 9); circle(g, c, c, R * 0.24, null, '#3a2208', 12);
  g.strokeStyle = '#4a2c0c'; g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; g.beginPath(); g.moveTo(c + Math.cos(a) * R * 0.24, c + Math.sin(a) * R * 0.24); g.lineTo(c + Math.cos(a) * R * 0.9, c + Math.sin(a) * R * 0.9); g.stroke(); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = '#2a1606'; g.fillRect(-(i % 5 ? 2 : 7), -R * 0.95, i % 5 ? 4 : 14, R * 0.05); g.restore(); }
  KAN.forEach((n, i) => { const a = i / 12 * TAU; word(g, n, c + Math.sin(a) * R * 0.78, c - Math.cos(a) * R * 0.78, R * (n.length > 1 ? 0.12 : 0.16), '#24140a'); });
  for (let i = 0; i < 6; i++) { g.save(); g.translate(c, c); g.rotate(i / 6 * TAU); g.strokeStyle = '#6a4414'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, -R * 0.45, R * 0.07, R * 0.17, 0, 0, TAU); g.stroke(); circle(g, 0, -R * 0.45, R * 0.02, '#6a4414'); g.restore(); }
}

function bannerArt(g, s) {
  g.fillStyle = '#b01c38'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#f4c45a'; for (const x of [s * 0.06, s * 0.9]) g.fillRect(x, 0, s * 0.04, s); g.fillRect(0, s * 0.82, s, s * 0.03);
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * s / 6, s); g.lineTo((i + 0.5) * s / 6, s * 0.9); g.lineTo((i + 1) * s / 6, s); g.fillStyle = '#4a0814'; g.fill(); }
  g.save(); g.translate(s / 2, s * 0.4); g.scale(1, 0.4); star(g, 0, 0, s * 0.22, s * 0.38, 12, '#f4c45a'); circle(g, 0, 0, s * 0.2, '#b01c38'); circle(g, -s * 0.02, 0, s * 0.14, '#fff0b8'); circle(g, s * 0.06, -s * 0.03, s * 0.12, '#b01c38'); g.restore();
  for (const y of [0.12, 0.68]) for (let i = 0; i < 3; i++) star(g, s * (0.28 + i * 0.22), s * y, s * 0.02, s * 0.055, 4, '#ffe09a');
}
const cache = {};
const pic = (name, draw, size = 1024, srgb = true) => (cache[name] ||= canvasTex(size, draw, srgb));
const floorTex = (name, srgb) => { const t = pic(name, floorMap, 2048, srgb); t.flipY = false; t.repeat.set(4 / MAP, 4 / MAP); t.anisotropy = 16; return t; };

const metal = (color, o = {}) => phys({ color, metalness: 0.75, roughness: 0.3, emissive: lin(color), emissiveIntensity: 0.12, ...o });
const glow = (color, k = 2) => phys({ color: '#000', emissive: lin(color), emissiveIntensity: k, roughness: 0.5 });
let M;
function mats() {
  if (M) return M;
  M = {
    brass: metal('#f0b648'), gold: metal('#ffd878', { roughness: 0.22, emissiveIntensity: 0.22 }), copper: metal('#e0774a'), iron: phys({ color: '#3a4260', metalness: 0.7, roughness: 0.4 }),
    steel: metal('#b8c6e0', { emissiveIntensity: 0.06 }), verd: metal('#54c4a4', { metalness: 0.55, roughness: 0.38, emissiveIntensity: 0.14 }),
    wood: phys({ color: '#8a4a24', roughness: 0.6, emissive: lin('#2a1004'), emissiveIntensity: 0.4 }), dwood: phys({ color: '#4a2412', roughness: 0.65 }),
    slate: phys({ color: '#3f5fa8', roughness: 0.55, emissive: lin('#0c1440'), emissiveIntensity: 0.6, flatShading: true }),
    stone: phys({ color: '#8a96b8', roughness: 0.8 }), red: phys({ color: '#c8203c', roughness: 0.65, sheen: 0.8, sheenColor: lin('#ff8090'), side: THREE.DoubleSide, emissive: lin('#500814'), emissiveIntensity: 0.5 }),
    green: phys({ color: '#1f7a58', roughness: 0.35, clearcoat: 0.8, emissive: lin('#06301f'), emissiveIntensity: 0.5 }),
    skin: phys({ color: '#ffe0c4', roughness: 0.55, emissive: lin('#4a2a18'), emissiveIntensity: 0.3 }), white: phys({ color: '#f4efe4', roughness: 0.5, emissive: lin('#403c34'), emissiveIntensity: 0.3 }),
    blue: phys({ color: '#2a56c8', roughness: 0.4, clearcoat: 0.6, emissive: lin('#0a1850'), emissiveIntensity: 0.5 }),
    lamp: glow('#ffc870', 3), lampB: glow('#9fc4ff', 2.6), lampG: glow('#8fffd0', 2),
  };
  return M;
}

// ---- 空 ----
function sky(g, W, H) {
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0a1440'); q.addColorStop(0.5, '#1c3474'); q.addColorStop(1, '#0c1838'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(5), k = H / 600;
  for (let i = 0; i < 420; i++) circle(g, r() * W, r() * H * 0.8, (0.4 + r() * r() * 1.8) * k, `rgba(230,240,255,${0.25 + r() * 0.7})`);
  for (let i = 0; i < 14; i++) star(g, r() * W, r() * H * 0.6, 1 * k, (4 + r() * 5) * k, 4, '#fff8e0');
  const mx = W * 0.76, my = H * 0.2, R = H * 0.13, h = g.createRadialGradient(mx, my, R * 0.6, mx, my, R * 3.4); h.addColorStop(0, 'rgba(190,212,255,.55)'); h.addColorStop(0.3, 'rgba(120,160,255,.18)'); h.addColorStop(1, 'rgba(120,160,255,0)'); g.fillStyle = h; g.fillRect(0, 0, W, H);
  circle(g, mx, my, R, '#fff6d4'); for (const [a, b, c] of [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.3], [-0.1, 0.45, 0.14], [0.45, -0.35, 0.12], [-0.5, 0.2, 0.1]]) circle(g, mx + a * R, my + b * R, c * R, 'rgba(200,180,130,.3)');
  for (let i = 0; i < 40; i++) { const x = r() * W, y = H * (0.1 + r() * 0.55), w = (40 + r() * 150) * k; g.fillStyle = `rgba(110,140,220,${0.03 + r() * 0.06})`; g.beginPath(); g.ellipse(x, y, w, w * 0.14, 0, 0, TAU); g.fill(); }
}

// ---- 仕掛け ----
function discGear(m, kit) {
  const t = mats(), o = new THREE.Group(), p = new Pile(), N = 22, pitch = 2.49, second = m.w < 0;
  const faceMat = phys({ map: pic(second ? 'deck2' : 'deck1', deckArt(second), 512), roughness: 0.35, metalness: 0.45, emissive: '#ffffff', emissiveMap: pic(second ? 'deck2' : 'deck1', deckArt(second), 512), emissiveIntensity: 0.2 });
  const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 72), faceMat); top.rotation.x = -Math.PI / 2; top.position.y = 0.002; top.receiveShadow = true; o.add(top);
  p.add(second ? t.copper : t.brass, cylG(m.r, m.r, 0.18, 64, true), [0, -0.09, 0]);
  p.add(t.gold, torG(m.r - 0.04, 0.045, 8, 72), [0, -0.035, 0], [Math.PI / 2, 0, 0]);
  p.add(second ? t.brass : t.copper, gearG(pitch, N, 0.26, { spokes: 6 }), [0, -0.36, 0], [-Math.PI / 2, second ? -Math.PI / N : 0, 0]);
  p.add(t.gold, cylG(0.55, 0.7, 0.3, 24), [0, -0.6, 0]);
  p.add(t.steel, cylG(0.26, 0.26, m.y - GROUND, 16), [0, -(m.y - GROUND) / 2 - 0.5, 0]);
  p.build(o); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
}
const deckArt = (second) => (g, s) => {
  const c = s / 2, R = s / 2, a0 = second ? '#f09058' : '#ffd060', a1 = second ? '#8a3818' : '#9a6814';
  const q = g.createRadialGradient(c * 0.8, c * 0.8, 0, c, c, R); q.addColorStop(0, a0); q.addColorStop(1, a1); g.fillStyle = q; g.fillRect(0, 0, s, s);
  for (const [r, w] of [[0.93, 8], [0.84, 3], [0.56, 6], [0.27, 4]]) circle(g, c, c, R * r, null, '#3a1c06', w);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; circle(g, c + Math.cos(a) * R * 0.885, c + Math.sin(a) * R * 0.885, 5, '#fff0c0'); }
  for (let i = 0; i < 6; i++) { g.save(); g.translate(c, c); g.rotate(i / 6 * TAU); g.fillStyle = second ? '#ffc090' : '#fff0b0'; g.beginPath(); g.moveTo(R * 0.1, -R * 0.07); g.lineTo(R * 0.8, -R * 0.025); g.lineTo(R * 0.8, R * 0.025); g.lineTo(R * 0.1, R * 0.07); g.fill(); g.fillStyle = 'rgba(58,28,6,.7)'; g.beginPath(); g.ellipse(R * 0.42 * Math.cos(Math.PI / 6), R * 0.42 * Math.sin(Math.PI / 6), R * 0.09, R * 0.06, Math.PI / 6, 0, TAU); g.fill(); g.restore(); }
  star(g, c, c, R * 0.08, R * 0.2, 8, '#fff4c8'); circle(g, c, c, R * 0.06, '#3a1c06');
};
// 回る腕は時計の針。当たる範囲（半分の長さ len、幅 .26、厚さ .34）に合わせる
function handMover(m, kit) {
  const t = mats(), o = new THREE.Group(), p = new Pile(), L = m.len, s = new THREE.Shape();
  s.moveTo(-L * 0.72, -0.07); s.lineTo(L - 0.55, -0.09); s.lineTo(L - 0.62, -0.24); s.lineTo(L + 0.02, 0); s.lineTo(L - 0.62, 0.24); s.lineTo(L - 0.55, 0.09); s.lineTo(-L * 0.72, 0.07);
  p.add(t.iron, new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03 }), [0, -0.12, 0], [-Math.PI / 2, 0, 0]);
  p.add(t.gold, boxG(L * 1.5 - 0.6, 0.04, 0.045), [0.05, 0.16, 0]);
  p.add(t.gold, torG(0.2, 0.08, 10, 28), [-L + 0.22, 0, 0], [Math.PI / 2, 0, 0]);
  p.add(t.gold, torG(0.22, 0.05, 8, 24), [L * 0.55, 0.05, 0], [Math.PI / 2, 0, 0]);
  p.add(t.brass, cylG(0.36, 0.44, 0.6, 28), [0, -0.02, 0]); p.add(t.gold, sphG(0.22), [0, 0.3, 0]);
  p.add(t.brass, cylG(0.2, 0.3, 0.3, 16), [0, -0.42, 0]);
  p.build(o); o.position.set(m.x, m.y + 0.3, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
}
function pendulum(m, kit) {
  const t = mats(), o = new THREE.Group(), p = new Pile(), still = new Pile(), g = new THREE.Group();
  p.add(t.gold, cylG(0.055, 0.055, m.len, 10), [0, -m.len / 2, 0]);
  p.add(t.brass, sphG(m.r, 28, 18), [0, -m.len, 0]);
  p.add(t.gold, torG(m.r, 0.07, 10, 48), [0, -m.len, 0]);
  p.add(t.steel, torG(m.r * 0.55, 0.035, 8, 36), [0, -m.len, m.r * 0.84]);
  p.add(glow('#ffe6a0', 1.6), sphG(0.14, 12, 8), [0, -m.len, m.r]);
  for (const k of [0.3, 0.6]) p.add(t.copper, sphG(0.14, 10, 8), [0, -m.len * k, 0], null, [1, 1.4, 1]);
  p.build(o); o.position.set(m.x, m.y, m.z); g.add(o);
  still.add(t.iron, cylG(0.13, 0.13, 0.9, 12), [m.x, m.y, m.z], [Math.PI / 2, 0, 0]);
  still.add(t.gold, torG(0.3, 0.07, 8, 24), [m.x, m.y, m.z + 0.3]);
  // 支えの柱は置かない（手前の床と玉が隠れる）
  still.add(t.brass, latheG([[0.001, 0.6], [0.07, 0.4], [0.2, 0.2], [0.12, 0.08], [0.2, 0]], 12), [m.x, m.y + 0.25, m.z]);
  still.build(g);
  kit.anim.push(() => { o.rotation.z = m.th; }); return g;
}
function liftMover(m, kit) {
  const t = mats(), o = new THREE.Group(), p = new Pile(), w = m.hw, d = m.hd;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, d * 2), phys({ map: pic('lift', liftArt, 512), roughness: 0.3, metalness: 0.45, emissive: '#ffffff', emissiveMap: pic('lift', liftArt, 512), emissiveIntensity: 0.22 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.002; top.receiveShadow = true; o.add(top);
  p.add(t.brass, boxG(w * 2, 0.28, d * 2), [0, -0.142, 0]);
  for (const s of [-1, 1]) { p.add(t.gold, boxG(w * 2, 0.06, 0.07), [0, -0.03, s * d]); p.add(t.gold, boxG(0.07, 0.06, d * 2), [s * w, -0.03, 0]); }
  p.add(t.copper, gearG(0.8, 14, 0.2, { spokes: 5, tooth: 0.11 }), [-w * 0.5, -0.45, d * 0.9]);
  for (const s of [-1, 1]) { p.add(t.copper, cylG(0.05, 0.05, 1.9, 8), [-w + 0.08, 0.95, s * (d - 0.08)]); p.add(t.gold, sphG(0.12, 10, 8), [-w + 0.08, 0.1, s * (d - 0.08)]); }
  p.add(t.gold, torG(d - 0.08, 0.06, 8, 32, Math.PI), [-w + 0.08, 1.9, 0], [0, Math.PI / 2, 0], [1, 0.55, 1]); p.add(t.gold, gearG(0.32, 10, 0.1, { spokes: 4, tooth: 0.07, rim: 0.07 }), [-w + 0.08, 2.55, 0], [0, Math.PI / 2, 0]);
  p.add(t.lamp, sphG(0.16, 12, 8), [w - 0.1, -0.45, d - 0.1]);
  p.build(o); kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
}
function liftArt(g, s) {
  const q = g.createLinearGradient(0, 0, s, s); q.addColorStop(0, '#ffd870'); q.addColorStop(1, '#a86c18'); g.fillStyle = q; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#4a2808'; g.lineWidth = 10; g.strokeRect(16, 16, s - 32, s - 32);
  g.lineWidth = 3; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * s / 8, 26); g.lineTo(i * s / 8, s - 26); g.moveTo(26, i * s / 8); g.lineTo(s - 26, i * s / 8); g.stroke(); }
  circle(g, s / 2, s / 2, s * 0.24, '#8a5410', '#fff0b8', 8); star(g, s / 2, s / 2, s * 0.07, s * 0.2, 8, '#fff0b8');
}

export default {
  retro: true, ground: GROUND, dust: [0.25, 0.09, '#cfe0ff'], skirt: 0.45,
  floor: { main: ['#ffffff', '#e6e6ea'] },
  trim: { color: '#ffd27a', emissive: '#a86a1a', emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.25 },
  mat: () => phys({ map: floorTex('floor', true), bumpMap: floorTex('floorB', false), bumpScale: 1.6, vertexColors: true, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3, emissive: '#ffffff', emissiveMap: floorTex('floor', true), emissiveIntensity: 0.14 }),
  side: () => phys({ map: pic('ledge', ledge, 512), metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: pic('ledge', ledge, 512), emissiveIntensity: 0.14 }),
  sky,
  mover(m, kit) {
    if (m.type === 'disc') return discGear(m, kit);
    if (m.type === 'arm') return handMover(m, kit);
    if (m.type === 'hammer') return pendulum(m, kit);
    if (m.type === 'lift') return liftMover(m, kit);
    return null;
  },
  goal(G, kit) { return goalBell(G, kit); },
  build(kit) { build(kit); },
  mood(t, w, env) {
    const b = w.ball, z = b.y > 15 ? (b.x < 13 && b.z < 5 ? 0 : b.z < 12.8 ? 1 : 2) : b.z > 35 ? 4 : 3;
    const [sky, ground, rim, haze] = MOODS[z];
    env.fill.intensity = 0.9; env.fill.color.lerp(sky, 0.06); env.fill.groundColor.lerp(ground, 0.06);
    env.rim.color.lerp(rim, 0.06); env.rim.intensity = 2.2;
    if (env.haze) { env.haze.near = 9; env.haze.far = 42; env.haze.color.lerp(haze, 0.06); }
  },
};
// 月の屋根、機械室、鐘楼、人形と文字盤、真夜中のゴール
const MOODS = [['#8fb0ff', '#3a2a50', '#7fa8ff', '#152556'], ['#ffb066', '#7a3408', '#ff8428', '#38180c'], ['#ffe09a', '#6a4a10', '#ffc840', '#2e2410'], ['#c8b4ff', '#4a2030', '#ff9ac0', '#1c1c4a'], ['#8c8cff', '#30206a', '#c070ff', '#140c40']].map((m) => m.map((c) => new THREE.Color(c)));

// ---- 十二時の鐘 ----
const bellG = (r) => latheG([[0.001, r * 1.25], [r * 0.34, r * 1.2], [r * 0.55, r * 0.95], [r * 0.62, r * 0.45], [r * 0.78, r * 0.1], [r, -r * 0.08], [r * 0.93, -r * 0.14], [r * 0.82, -r * 0.02]], 32);
function swinging(kit, mat, x, y, z, r, amp, ph, ring, ry = FACE) {
  const t = mats(), o = new THREE.Group(), p = new Pile();
  p.add(mat, bellG(r), [0, -r * 1.45, 0]);
  p.add(t.gold, torG(r * 0.8, r * 0.05, 8, 32), [0, -r * 1.34, 0], [Math.PI / 2, 0, 0]);
  p.add(t.gold, torG(r * 0.57, r * 0.035, 8, 32), [0, -r * 0.7, 0], [Math.PI / 2, 0, 0]);
  p.add(t.iron, sphG(r * 0.2, 10, 8), [0, -r * 1.65, 0]);
  p.add(t.dwood, boxG(r * 0.9, r * 0.24, r * 0.34), [0, -r * 0.1, 0]);
  p.build(o); o.position.set(x, y, z); o.rotation.order = 'YXZ'; o.rotation.y = ry;
  let until = 0, was = false;
  kit.anim.push((time, w) => {
    if (ring && w.done && !was) until = time + 26; was = w.done;
    o.rotation.z = Math.sin(time * (time < until ? 4.2 : 1.6) + ph) * (time < until ? 0.55 : amp);
  });
  return o;
}
function goalBell(G, kit) {
  const t = mats(), o = new THREE.Group(), p = new Pile(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, h = G.h;
  // 鐘の門は道の奥（-z 側）に立てる
  const back = G.z - 0.45;
  for (const x of [G.x + 0.2, G.x + G.w - 0.2]) {
    p.add(t.green, cylG(0.22, 0.26, 4.6, 12), [x, h + 2.3, back]);
    for (const y of [0.2, 3.3, 4.6]) p.add(t.gold, torG(0.25, 0.07, 8, 20), [x, h + y, back], [Math.PI / 2, 0, 0]);
    p.add(t.gold, latheG([[0.001, 0.9], [0.1, 0.55], [0.3, 0.3], [0.16, 0.12], [0.3, 0]], 12), [x, h + 4.6, back]);
  }
  p.add(t.green, boxG(G.w, 0.3, 0.4), [cx, h + 4.45, back]);
  p.add(t.gold, torG(G.w / 2 - 0.2, 0.11, 8, 40, Math.PI), [cx, h + 4.55, back]);
  p.add(t.gold, torG(0.62, 0.08, 8, 32), [cx, h + 5.55, back + 0.05]);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), phys({ color: '#000', emissive: '#ffffff', emissiveMap: pic('dial', bigDial, 1024), emissiveIntensity: 1 }));
  face.position.set(cx, h + 5.55, back + 0.1); face.userData.modern = true; o.add(face);
  p.add(t.iron, boxG(0.06, 0.5, 0.04), [cx, h + 5.75, back + 0.14]); p.add(t.iron, boxG(0.08, 0.36, 0.04), [cx, h + 5.7, back + 0.15]);
  for (const x of [G.x + 0.2, G.x + G.w - 0.2]) { p.add(t.lamp, sphG(0.2, 12, 8), [x, h + 2.6, back + 0.35]); p.add(t.gold, torG(0.22, 0.03, 6, 16), [x, h + 2.6, back + 0.35], [Math.PI / 2, 0, 0]); }
  p.build(o);
  o.add(swinging(kit, t.gold, cx, h + 4.35, back + 0.12, 1.4, 0.09, 0, true));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.05, 8, 80), glow('#ffd878', 2.4)); halo.rotation.x = Math.PI / 2; halo.position.set(cx, h + 0.02, cz); o.add(halo);
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffe6a0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  wave.rotation.x = -Math.PI / 2; wave.position.set(cx, h + 0.04, cz); wave.userData.fx = true; o.add(wave);
  kit.anim.push((time, w) => { const k = (time * (w.done ? 1.1 : 0.35)) % 1; wave.scale.setScalar(0.3 + k * (w.done ? 6 : 1.7)); wave.material.opacity = (1 - k) * (w.done ? 0.9 : 0.5); });
  return o;
}

// ---- 景色 ----
function build(kit) {
  const t = mats(), { anim, lv } = kit, root = new THREE.Group(); kit.group.add(root);
  root.userData.modern = true;
  const p = new Pile(), r = rng(404);
  const wall = {};
  const wm = (k) => (wall[k] ||= phys({ map: pic('w' + k, wallArt(k, false), 512), bumpMap: pic('w' + k, wallArt(k, false), 512), bumpScale: 2, roughness: 0.7, emissive: '#ffffff', emissiveMap: pic('l' + k, wallArt(k, true), 512), emissiveIntensity: 1.25 }));
  // 床の下の塔。床より少し内側に立て、足元は町まで
  const tower = (k, x, z, w, d, top) => {
    const y1 = top - 0.42, h = y1 - GROUND;
    p.add(wm(k), wallBox(w - 0.24, h, d - 0.24, x + w / 2, GROUND + h / 2, z + d / 2));
    for (const [px, pz] of [[x + w - 0.16, z + d - 0.16], [x + 0.16, z + d - 0.16], [x + w - 0.16, z + 0.16]]) {
      p.add(t.brass, cylG(0.13, 0.13, h, 8, true), [px, GROUND + h / 2, pz]);
      for (let y = y1 - 0.1; y > GROUND; y -= 4) p.add(t.gold, torG(0.16, 0.05, 6, 12), [px, y, pz], [Math.PI / 2, 0, 0]);
      p.add(t.gold, sphG(0.17, 10, 8), [px, y1, pz]);
    }
  };
  tower('roof', 0, 0, 4, 4, 18); tower('gear', 14, 0, 4, 4, 18); tower('bell', 15, 4, 2, 9, 18); tower('bell', 14, 13, 4, 4, 18);
  tower('plaza', 12, 25, 8, 7, 11); tower('gear', 7, 28, 5, 2, 8); tower('doll', 1, 26, 6, 6, 8); tower('doll', 1, 32, 2, 5, 5); tower('green', 1, 37, 6, 5, 5); tower('green', 11, 37, 6, 5, 3);

  // 尖り屋根の小塔
  const turret = (x, z, top, R, roof = t.slate, k = 'roof') => {
    const h = top - GROUND;
    const g = cylG(R, R, h, 16, true), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(TAU * R / 4)), u.getY(i) * h / 4);
    p.add(wm(k), g, [x, GROUND + h / 2, z]);
    p.add(roof, cylG(0.02, R * 1.3, R * 2.6, 12), [x, top + R * 1.3, z]);
    p.add(t.gold, torG(R * 1.24, 0.08, 6, 24), [x, top + 0.04, z], [Math.PI / 2, 0, 0]);
    p.add(t.gold, sphG(0.17, 10, 8), [x, top + R * 2.62, z]); p.add(t.gold, cylG(0.03, 0.03, 0.8, 6), [x, top + R * 2.6 + 0.4, z]);
  };
  const lamp = (x, y, z, mat = t.lamp, h = 1.5) => { p.add(t.iron, cylG(0.05, 0.09, h, 8), [x, y + h / 2, z]); p.add(mat, sphG(0.2, 12, 8), [x, y + h + 0.16, z]); p.add(t.gold, cylG(0.04, 0.26, 0.18, 8), [x, y + h + 0.4, z]); p.add(t.gold, torG(0.19, 0.025, 6, 16), [x, y + h + 0.02, z], [Math.PI / 2, 0, 0]); };

  // ---- 月の屋根（始まり） ----
  turret(-2.2, -0.2, 20.4, 1.3); turret(0.4, -2.6, 19.2, 0.9); turret(-3.6, 4.4, 17.2, 1.1);
  lamp(-0.3, 18, -0.3, t.lampB); lamp(-0.3, 18, 4.3, t.lampB);
  { // 風見鶏
    const cock = new THREE.Group(), q = new Pile();
    q.add(t.gold, sphG(0.34, 16, 10), [0, 0, 0], null, [1.3, 1, 0.5]); q.add(t.gold, sphG(0.19, 12, 8), [0.42, 0.34, 0]); q.add(t.gold, cylG(0.001, 0.08, 0.24, 8), [0.68, 0.34, 0], [0, 0, -Math.PI / 2]); q.add(t.red, sphG(0.1, 8, 6), [0.42, 0.55, 0], null, [1.2, 1, 0.5]);
    for (let i = 0; i < 4; i++) q.add(t.gold, torG(0.34 + i * 0.07, 0.035, 6, 20, 1.9), [-0.3, 0, 0], [0, 0, 1.5 + i * 0.12]);
    q.build(cock); cock.position.set(-2.2, 24.9, -0.2); root.add(cock); anim.push((s) => { cock.rotation.y = FACE + Math.sin(s * 0.6) * 0.7 + Math.sin(s * 1.7) * 0.15; });
  }
  // 煙突
  for (const [x, z] of [[-1.4, 2.4], [1.8, -1.3]]) { p.add(wm('gear'), wallBox(0.8, 26, 0.8, x, 6, z)); p.add(t.stone, boxG(1, 0.22, 1), [x, 19.1, z]); p.add(t.copper, cylG(0.2, 0.24, 0.5, 12), [x, 19.45, z]); }

  // ---- 歯車の間 ----
  // 正面を向いた歯車の列。隣どうしがかみ合う
  const train = (list, plane, depth) => {
    let prev = null;
    for (const [i, [sx, sy, n, mat]] of list.entries()) {
      const R = n * 0.15; let x = sx, y = sy, th0 = 0, w = 0.5;
      if (prev) { // 前の歯車から角度 sx の向きに、歯が溝に入る位相で置く
        const phi = sx, d = prev.R + R; x = prev.x + Math.cos(phi) * d; y = prev.y + Math.sin(phi) * d;
        const a = (((phi - prev.th0) / (TAU / prev.n)) % 1 + 1) % 1; th0 = phi + Math.PI - (0.5 - a) * TAU / n; w = -prev.w * prev.n / n;
      }
      const o = new THREE.Group(), q = new Pile();
      q.add(mat, gearG(R, n, depth, { spokes: n > 14 ? 6 : 4, tooth: 0.17, rim: 0.2 }));
      q.add(t.gold, torG(R - 0.42, 0.045, 6, 48), [0, 0, depth / 2 + 0.02]);
      q.add(t.gold, cylG(R * 0.16, R * 0.16, depth + 0.2, 16), null, [Math.PI / 2, 0, 0]); q.add(t.steel, sphG(R * 0.09, 10, 8), [0, 0, depth / 2 + 0.14]);
      q.build(o); o.position.set(x, y, 0); plane.add(o);
      const W = w, T = th0; anim.push((s) => { o.rotation.z = T + W * s; });
      prev = { x, y, R, n, th0, w };
    }
  };
  const faceAt = (x, y, z, ry = FACE) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };
  train([[0, 0, 24, t.brass], [0.55, 0, 14, t.copper], [-0.5, 0, 18, t.brass], [0.7, 0, 10, t.verd]], faceAt(5.5, 17.2, -6.5), 0.5);
  train([[0, 0, 18, t.copper], [-1.0, 0, 12, t.gold], [0.1, 0, 20, t.brass]], faceAt(15.5, 16.4, -6), 0.45);
  // 道の下でかみ合う寝かせた歯車
  const flat = faceAt(8.9, 14.2, 0.4); flat.rotation.set(-Math.PI / 2, 0, 0);
  train([[0, 0, 20, t.copper], [0.25, 0, 14, t.brass], [-0.45, 0, 16, t.verd]], flat, 0.35);
  p.add(t.steel, cylG(0.2, 0.2, 14.2 - GROUND, 10), [8.9, (14.2 + GROUND) / 2, 0.4]);
  for (const [x, z] of [[4, -4.5], [13.2, -4]]) lamp(x, 18.5, z, t.lamp, 1.2);
  turret(19.6, -2.4, 19.4, 1.1, t.copper, 'gear'); turret(11.2, -7.5, 18.5, 1.4, t.copper, 'gear');

  // 塔の側面に張りついて回る歯車の列と、月の旗
  const onSide = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.PI / 2; root.add(g); return g; };
  train([[0, 0, 12, t.gold], [-0.35, 0, 9, t.copper], [0.4, 0, 14, t.brass], [-0.3, 0, 8, t.verd]], onSide(17.06, 15.6, 12.1), 0.16);
  train([[0, 0, 13, t.brass], [-0.6, 0, 8, t.gold], [-0.1, 0, 10, t.verd]], onSide(17.96, 15.3, 3.0), 0.16);
  train([[0, 0, 16, t.brass], [-0.7, 0, 11, t.copper], [0.2, 0, 14, t.gold], [-0.9, 0, 9, t.verd]], faceAt(13.9, 8.3, 32.12, 0), 0.18);
  const banner = phys({ map: pic('banner', bannerArt, 512), roughness: 0.7, emissive: '#ffffff', emissiveMap: pic('banner', bannerArt, 512), emissiveIntensity: 0.3, side: THREE.DoubleSide });
  for (const [x, y, z, k, front] of [[18.0, 14.3, 14.7, 0], [18.0, 14.3, 16.3, 1], [20.0, 8.6, 26.2, 2], [20.0, 8.6, 30.8, 3], [17.7, 8.6, 32.05, 4, 1], [19.1, 8.6, 32.05, 5, 1]]) {
    const g = new THREE.PlaneGeometry(1.1, 3, 6, 10); g.translate(0, -1.5, 0);
    const cloth = new THREE.Mesh(g, banner), at = g.attributes.position, x0 = at.array.slice(); const ox = front ? 0 : 0.08, oz = front ? 0.08 : 0; cloth.position.set(x + ox, y + 1.6, z + oz); cloth.rotation.y = front ? 0 : Math.PI / 2; cloth.frustumCulled = false; root.add(cloth);
    p.add(t.gold, cylG(0.06, 0.06, 1.4, 8), [x + ox, y + 1.62, z + oz], front ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
    anim.push((s) => { for (let i = 0; i < at.count; i++) { const d = -x0[i * 3 + 1] / 3; at.setZ(i, Math.sin(s * 2 + d * 4 + k + x0[i * 3] * 2) * 0.09 * d); } at.needsUpdate = true; });
  }

  // ---- 鐘楼 ----
  for (const [i, [z, y, R]] of [[5.4, 18.1, 1.15], [8.9, 18.7, 1.45], [12.6, 18.1, 1.15]].entries()) {
    const x = 13;
    for (const dz of [-1.6, 1.6]) {
      p.add(t.brass, boxG(0.16, y - 14, 0.16), [x, (y + 14) / 2, z + dz]);
      p.add(t.gold, latheG([[0.001, 0.7], [0.08, 0.45], [0.24, 0.22], [0.14, 0.1], [0.24, 0]], 12), [x, y + 0.15, z + dz]);
    }
    p.add(t.brass, boxG(0.18, 0.14, 3.5), [x, y, z]);
    root.add(swinging(kit, t.gold, x, y - 0.1, z, R, 0.3, i * 2.1));
    lamp(x + 0.4, y - 3.6, z + 1.6, t.lampG, 0.5);
  }
  p.add(wm('bell'), wallBox(1.8, 14 - GROUND, 11, 12.6, (14 + GROUND) / 2, 9));
  p.add(t.verd, boxG(2.1, 0.25, 11.3), [12.6, 14.1, 9]);
  turret(19.2, -0.2 + 1, 15.4, 0.8, t.verd, 'bell');

  // ---- 文字盤の塔（見せ場） ----
  {
    const C = V3(7.4, 9.9, 19.2), R = 5.6, dial = faceAt(C.x, C.y, C.z); dial.scale.setScalar(0.82);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(R, 72), phys({ color: '#3a2a10', roughness: 0.15, emissive: '#ffffff', emissiveMap: pic('dial', bigDial, 1024), emissiveIntensity: 1.12 }));
    dial.add(glass);
    const q = new Pile();
    q.add(t.gold, torG(R + 0.05, 0.24, 10, 96), [0, 0, 0.05]); q.add(t.copper, torG(R + 0.55, 0.3, 8, 96), [0, 0, -0.2]); q.add(t.brass, torG(R + 1, 0.14, 8, 96), [0, 0, -0.35]);
    q.add(t.brass, cylG(R + 0.6, R + 0.6, 1.6, 48, true), [0, 0, -1], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; q.add(t.gold, sphG(0.12, 8, 6), [Math.cos(a) * (R + 0.55), Math.sin(a) * (R + 0.55), 0.12]); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + TAU / 8; q.add(t.lamp, sphG(0.28, 12, 8), [Math.cos(a) * (R + 1.3), Math.sin(a) * (R + 1.3), 0]); q.add(t.gold, torG(0.36, 0.07, 6, 20), [Math.cos(a) * (R + 1.3), Math.sin(a) * (R + 1.3), 0]); }
    q.build(dial);
    // ガラスの裏で回る歯車の影
    const shadow = new THREE.MeshBasicMaterial({ color: '#4a2400', transparent: true, opacity: 0.34, depthWrite: false });
    for (const [x, y, n, w] of [[-1.9, -1.5, 22, 0.22], [1.55, -2.25, 13, -0.372], [2.2, 1.9, 16, -0.3]]) {
      const s = new THREE.Mesh(gearG(n * 0.09, n, 0.001, { spokes: 5, tooth: 0.12 }), shadow); s.position.set(x, y, 0.02); s.userData.fx = true; dial.add(s); anim.push((time) => { s.rotation.z = time * w; });
    }
    // 針。前を横切る影がガラスに落ちて見えるよう、少し浮かせて淡い影を重ねる
    const hand = (len, w, speed, z, start) => {
      const s = new THREE.Shape(); s.moveTo(-w, -len * 0.22); s.lineTo(w, -len * 0.22); s.lineTo(w * 0.55, len * 0.62); s.lineTo(w * 1.9, len * 0.7); s.lineTo(0, len); s.lineTo(-w * 1.9, len * 0.7); s.lineTo(-w * 0.55, len * 0.62); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
      const main = new THREE.Mesh(g, phys({ color: '#141c3a', metalness: 0.6, roughness: 0.35 })), ring = new THREE.Mesh(torG(w * 2.2, w * 0.6, 8, 24), main.material), soft = new THREE.Mesh(g, shadow);
      ring.position.set(0, -len * 0.26, 0.04); main.add(ring); main.position.z = z; soft.position.set(0.3, -0.35, 0.05); soft.userData.fx = true; dial.add(main, soft);
      anim.push((time) => { main.rotation.z = soft.rotation.z = start - time * speed; });
    };
    hand(R * 0.86, 0.14, 0.42, 0.5, 0.6); hand(R * 0.58, 0.22, 0.035, 0.34, -2.2);
    const hub = new THREE.Mesh(sphG(0.42, 20, 12), t.gold); hub.position.z = 0.55; dial.add(hub);
    // 塔の胴と屋根
    p.add(wm('plaza'), wallBox(5, 4.4 - GROUND, 5, C.x - 2.6, (4.4 + GROUND) / 2, C.z - 2.6), null);
    turret(C.x - 4.6, C.z + 3.2, 11, 1.0, t.copper, 'plaza'); turret(C.x + 3.2, C.z - 4.6, 10, 0.8, t.copper, 'plaza');
  }

  // ---- 時計盤の広場 ----
  const faceMat = phys({ color: '#000', emissive: '#ffffff', emissiveMap: pic('dial', bigDial, 1024), emissiveIntensity: 0.85 });
  for (const [x, y, z, yaw, k] of [[16, 7.6, 31.94, 0, 0.7], [19.94, 7.6, 28.5, Math.PI / 2, 2.6]]) {
    const g = new THREE.Group(), q = new Pile(); g.position.set(x, y, z); g.rotation.y = yaw; root.add(g);
    g.add(new THREE.Mesh(new THREE.CircleGeometry(1.8, 48), faceMat)); q.add(t.gold, torG(1.85, 0.15, 8, 64), [0, 0, 0.04]); q.add(t.copper, torG(2.15, 0.11, 8, 64)); q.build(g);
    const hm = new THREE.Mesh(boxG(0.09, 1.4, 0.04), t.iron), hh = new THREE.Mesh(boxG(0.15, 0.95, 0.04), t.iron); hm.geometry.translate(0, 0.55, 0); hh.geometry.translate(0, 0.35, 0); hm.position.z = 0.1; hh.position.z = 0.06; g.add(hm, hh);
    anim.push((s) => { hm.rotation.z = -s * 0.6; hh.rotation.z = -s * 0.05 - k; });
  }
  for (const [x, z] of [[11.6, 24.6], [11.6, 32.3], [19.9, 24.3]]) lamp(x, 11, z, t.lamp, 1.7);
  for (const [x, z, y] of [[10.4, 25.6, 12.4], [20.8, 23.2, 11.6]]) turret(x, z, y, 0.8, t.gold, 'plaza');

  // ---- からくり人形の回廊 ----
  const arch = (x, z, yaw, k) => { // 幕と金の柱と人形の舞台。yaw は舞台の正面
    const g = new THREE.Group(), q = new Pile(); g.position.set(x, 8, z); g.rotation.y = yaw; root.add(g);
    for (const s of [-1, 1]) { q.add(t.gold, cylG(0.12, 0.14, 3, 10), [s * 0.95, 1.5, 0]); q.add(t.gold, sphG(0.2, 10, 8), [s * 0.95, 3.05, 0]);
      const c = cylG(0.3, 0.3, 2.7, 24, true), v = c.attributes.position; for (let i = 0; i < v.count; i++) { const a = Math.atan2(v.getZ(i), v.getX(i)), f = 1 + 0.3 * Math.cos(a * 8), drop = (v.getY(i) + 1.35) / 2.7, tie = 1 - 0.45 * Math.exp(-(((drop - 0.4) / 0.16) ** 2)); v.setX(i, v.getX(i) * f * tie); v.setZ(i, v.getZ(i) * f * tie * 0.6); } c.computeVertexNormals();
      q.add(t.red, c, [s * 0.68, 1.5, -0.1]); q.add(t.gold, torG(0.2, 0.05, 6, 16), [s * 0.68, 1.2, -0.1], [Math.PI / 2, 0, 0]); }
    q.add(t.red, boxG(2, 2.7, 0.1), [0, 1.5, -0.5]); q.add(t.gold, torG(0.95, 0.11, 8, 32, Math.PI), [0, 2.95, 0]); q.add(t.red, new THREE.CircleGeometry(0.95, 24, 0, Math.PI), [0, 2.95, -0.1]);
    for (let i = 0; i < 7; i++) q.add(t.red, sphG(0.17, 10, 8), [-0.75 + i * 0.25, 2.88, 0.02], null, [1, 1.3, 0.6]);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; q.add(t.lamp, sphG(0.07, 8, 6), [Math.cos(a) * 1.08, 2.95 + Math.sin(a) * 1.08, 0.05]); }
    q.add(t.wood, boxG(2.2, 0.2, 0.9), [0, 0.05, 0.05]);
    q.build(g);
    const doll = new THREE.Group(), d = new Pile(), coat = [t.blue, t.green, t.white, t.red][k % 4];
    d.add(t.gold, cylG(0.44, 0.48, 0.14, 20), [0, 0.07, 0]);
    d.add(coat, latheG([[0.001, 0.86], [0.18, 0.82], [0.2, 0.62], [0.42, 0.14], [0.001, 0.12]], 18), [0, 0.1, 0]);
    d.add(t.skin, sphG(0.2, 14, 10), [0, 1.14, 0]); d.add(t.iron, sphG(0.035, 6, 4), [-0.07, 1.17, 0.18]); d.add(t.iron, sphG(0.035, 6, 4), [0.07, 1.17, 0.18]);
    d.add(k % 2 ? t.red : t.blue, cylG(0.001, 0.2, 0.34, 14), [0, 1.44, 0]); d.add(t.gold, sphG(0.06, 8, 6), [0, 1.64, 0]);
    for (const s of [-1, 1]) { d.add(coat, cylG(0.055, 0.07, 0.46, 8), [s * 0.3, 0.88, 0], [0, 0, s * 1.9]); d.add(t.skin, sphG(0.07, 8, 6), [s * 0.52, 0.96, 0]); }
    d.build(doll); doll.position.set(0, 0.15, 0.1); g.add(doll);
    anim.push((s) => { const q2 = s * 0.9 + k * 1.3; doll.rotation.y = Math.sin(q2) * 1.1; doll.rotation.z = Math.sin(q2 * 4) * 0.07; doll.position.y = 0.15 + Math.abs(Math.sin(q2 * 4)) * 0.08; });
  };
  arch(-0.25, 27.3, Math.PI / 2, 0); arch(-0.25, 30.3, Math.PI / 2, 1); arch(2.4, 24.8, 0, 2); arch(5.4, 24.8, 0, 3);
  p.add(wm('doll'), wallBox(1.4, 8 - GROUND, 8, -1, (8 + GROUND) / 2, 29)); p.add(wm('doll'), wallBox(7, 8 - GROUND, 1.2, 3.4, (8 + GROUND) / 2, 23.9));
  turret(-1.2, 24.2, 12.2, 1.0, t.red, 'doll'); turret(-1.2, 33.6, 10.4, 0.8, t.red, 'doll');

  // ---- 振り子の間 ----
  const clockCase = (x, z, y, k) => { // 背の高い振り子時計（奥の壁ぎわ）
    const g = faceAt(x, y, z), q = new Pile();
    q.add(t.green, boxG(1.9, 0.5, 0.9), [0, 0.25, 0]); q.add(t.green, boxG(0.22, 3.4, 0.7), [-0.66, 2.2, 0]); q.add(t.green, boxG(0.22, 3.4, 0.7), [0.66, 2.2, 0]);
    q.add(t.dwood, boxG(1.2, 3.4, 0.1), [0, 2.2, -0.3]); q.add(t.green, boxG(1.9, 1.7, 0.8), [0, 4.7, -0.02]);
    q.add(t.gold, torG(0.66, 0.08, 8, 32), [0, 4.7, 0.42]); q.add(t.green, cylG(1, 1, 0.8, 24), [0, 5.55, -0.02], [Math.PI / 2, 0, 0], [0.95, 1, 0.5]);
    q.add(t.gold, torG(0.96, 0.07, 8, 32, Math.PI), [0, 5.55, 0.4], null, [1, 0.52, 1]); q.add(t.gold, sphG(0.18, 10, 8), [0, 6.2, 0]);
    for (const s of [-1, 1]) { q.add(t.gold, cylG(0.07, 0.07, 3.4, 8), [s * 0.66, 2.2, 0.38]); q.add(t.gold, sphG(0.13, 8, 6), [s * 0.9, 5.7, 0.1]); }
    q.add(t.gold, boxG(2, 0.1, 1), [0, 0.52, 0]); q.add(t.gold, boxG(2, 0.1, 0.95), [0, 3.86, 0]);
    q.build(g);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.64, 32), phys({ color: '#000', emissive: '#ffffff', emissiveMap: pic('dial', bigDial, 1024), emissiveIntensity: 0.95 })); face.position.set(0, 4.7, 0.41); g.add(face);
    const hm = new THREE.Mesh(boxG(0.05, 0.5, 0.02), t.iron), hh = new THREE.Mesh(boxG(0.08, 0.34, 0.02), t.iron); hm.geometry.translate(0, 0.22, 0); hh.geometry.translate(0, 0.14, 0); hm.position.set(0, 4.7, 0.45); hh.position.set(0, 4.7, 0.44); g.add(hm, hh);
    const sw = new THREE.Group(), b = new Pile(); b.add(t.gold, cylG(0.04, 0.04, 2.4, 6), [0, -1.2, 0]); b.add(t.gold, cylG(0.42, 0.42, 0.16, 32), [0, -2.5, 0], [Math.PI / 2, 0, 0]); b.add(t.lamp, sphG(0.13, 10, 8), [0, -2.5, 0.12]); b.build(sw); sw.position.set(0, 3.7, 0.05); g.add(sw);
    anim.push((s) => { sw.rotation.z = Math.sin(s * Math.PI + k) * 0.2; hm.rotation.z = -s * 0.5; hh.rotation.z = -s * 0.05 + k; });
  };
  clockCase(2, 35.6, 5, 0); clockCase(5.2, 35.6, 5, 1.6); clockCase(-0.6, 39.5, 5, 0.8);
  p.add(wm('green'), wallBox(6.6, 5 - GROUND, 2.6, 3.6, (5 + GROUND) / 2, 35.1)); p.add(t.gold, boxG(6.8, 0.14, 2.8), [3.6, 4.98, 35.1]);
  clockCase(10.2, 35.2, 3, 2.4); p.add(wm('green'), wallBox(2.8, 3 - GROUND, 2.2, 10.2, (3 + GROUND) / 2, 35));
  lamp(10.4, 3, 37, t.lamp, 1.4);
  turret(8, 33.5, 7.4, 0.9, t.green, 'green');

  // 塔の壁の時計。どの塔かがひと目で分かるように、始まりと終わりの塔へ大きな文字盤を掛ける
  const wallClock = (x, y, z, yaw, R, hour, min) => {
    const put = (mat, g, dz) => { g.translate(0, 0, dz); g.rotateY(yaw); g.translate(x, y, z); p.add(mat, g); };
    put(faceMat, new THREE.CircleGeometry(R, 40), 0.04);
    put(t.gold, torG(R * 1.03, R * 0.09, 6, 36), 0.08); put(t.copper, torG(R * 1.19, R * 0.06, 6, 36), 0.03);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put(t.lamp, sphG(R * 0.055, 6, 4).translate(Math.sin(a) * R * 1.19, Math.cos(a) * R * 1.19, 0), 0.1); }
    for (const [a, len, w, dz] of [[min, 0.86, 0.075, 0.11], [hour, 0.56, 0.12, 0.09]]) put(t.iron, boxG(R * w, R * len * 1.2, 0.04).translate(0, R * len * 0.4, 0).rotateZ(-a), dz);
    put(t.gold, sphG(R * 0.1, 10, 8), 0.18);
  };
  wallClock(2, 15.4, 3.88, 0, 1.4, -0.52, 0); wallClock(3.88, 15.4, 2, Math.PI / 2, 1.4, -0.52, 0);
  wallClock(14, 0.5, 41.88, 0, 1.45, 0, 0); wallClock(16.88, 0.5, 39.5, Math.PI / 2, 1.45, 0, 0);
  wallClock(16, 0.15, 32.02, 0, 1.65, 0, 0);
  carillon(kit, root, p);
  zoneLights(kit, root);
  plazaShadow(kit, root);
  celebrate(kit, root);
  p.build(root);
  town(kit, root);
}

// ゴール正面の壁: 鐘を吊った 3 つの壁がんと、光る花窓
function roseArt(g, s) {
  const c = s / 2; g.fillStyle = '#140a28'; g.fillRect(0, 0, s, s);
  const cols = ['#ffb23c', '#3fd0c0', '#ff5a6e', '#6f9cff'];
  for (let i = 0; i < 12; i++) { g.save(); g.translate(c, c); g.rotate(i / 12 * TAU); g.fillStyle = cols[i % 4]; g.beginPath(); g.ellipse(c * 0.6, 0, c * 0.3, c * 0.13, 0, 0, TAU); g.fill(); circle(g, c * 0.87 * Math.cos(TAU / 24), c * 0.87 * Math.sin(TAU / 24), c * 0.07, cols[(i + 2) % 4]); g.restore(); }
  circle(g, c, c, c * 0.28, '#ffe9a8'); star(g, c, c, c * 0.1, c * 0.26, 8, '#ff8a30');
}
function carillon(kit, root, p) {
  const t = mats(), z = 32.02;
  const inside = phys({ color: '#000', emissive: lin('#7a3408'), emissiveIntensity: 0.9 });
  const rose = phys({ color: '#000', emissive: '#ffffff', emissiveMap: pic('rose', roseArt, 512), emissiveIntensity: 1.15 });
  for (const [i, x] of [13.7, 16, 18.3].entries()) {
    const y = i === 1 ? 4.9 : 4.3;
    p.add(inside, new THREE.PlaneGeometry(1.8, 2.3), [x, y - 1.1, z]); p.add(inside, new THREE.CircleGeometry(0.9, 24, 0, Math.PI), [x, y + 0.05, z]);
    for (const d of [-0.98, 0.98]) p.add(t.gold, cylG(0.11, 0.13, 2.4, 10), [x + d, y - 1.1, z + 0.14]);
    p.add(t.gold, torG(0.98, 0.14, 8, 32, Math.PI), [x, y + 0.1, z + 0.14]); p.add(t.copper, torG(1.2, 0.07, 6, 32, Math.PI), [x, y + 0.1, z + 0.08]);
    p.add(t.brass, boxG(2.3, 0.2, 0.7), [x, y - 2.38, z + 0.3]); p.add(t.gold, sphG(0.16, 10, 8), [x, y + 1.3, z + 0.1]);
    root.add(swinging(kit, t.gold, x, y + 0.55, z + 0.5, i === 1 ? 0.82 : 0.68, 0.16, i * 2.1, true, 0));
  }
  for (const [x, y, R] of [[13.05, -0.1, 0.62], [18.95, -0.1, 0.62]]) {
    p.add(rose, new THREE.CircleGeometry(R, 40), [x, y, z + 0.02]);
    p.add(t.gold, torG(R + 0.04, 0.1, 8, 48), [x, y, z + 0.1]);
  }
  for (const y of [1.95, -1.5]) p.add(t.gold, boxG(7.8, 0.14, 0.3), [16, y, z + 0.1]);
}

// 場所ごとの光だまり: 機械室は油の灯の橙、鐘楼は金
const spot = (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); };
function zoneLights(kit, root) {
  const t = mats(), { anim } = kit, map = pic('spot', spot, 256);
  const light = (color, opacity) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const oil = light('#ff7a14', 0.6), gold = light('#ffc62a', 0.45), oilAir = new THREE.SpriteMaterial({ map, color: '#ff8420', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const pool = (mat, x, y, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.02, z); m.userData.fx = true; root.add(m); };
  const halo = (mat, x, y, z, k) => { const m = new THREE.Sprite(mat); m.position.set(x, y, z); m.scale.setScalar(k); m.userData.fx = true; root.add(m); };
  for (const z of [5, 8.7, 12.3]) { pool(oil, 16, 18, z, 3.4, 3.4); }
  pool(oil, 16, 18, 2, 4.5, 4.5);
  const q = new Pile();
  for (const [x, y, z] of [[14.6, 17.3, 4.6], [14.6, 17.3, 8.8], [14.6, 17.3, 13], [18.3, 18.3, 0.4], [18.3, 18.3, 3.8]]) {
    q.add(t.copper, cylG(0.22, 0.14, 0.22, 10), [x, y, z]); q.add(t.lamp, sphG(0.13, 8, 6), [x, y + 0.24, z], null, [1, 1.6, 1]); halo(oilAir, x, y + 0.3, z, 2.6);
  }
  q.build(root);
  pool(gold, 16, 18, 15, 5, 5); pool(gold, 16, 11, 26, 4, 3);
  const goldAir = new THREE.SpriteMaterial({ map, color: '#ffcc40', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const [z, y] of [[5.4, 15.8], [8.9, 15.9], [12.6, 15.8]]) halo(goldAir, 12.9, y, z, 3.6);
  anim.push((s) => { oil.opacity = 0.55 + Math.sin(s * 7) * 0.05 + Math.sin(s * 13.7) * 0.04; oilAir.opacity = 0.8 + Math.sin(s * 9 + 1) * 0.1; gold.opacity = 0.4 + Math.sin(s * 1.8) * 0.08; });
}

// 大時計の針の影が広場の床を横切る
function plazaShadow(kit, root) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { a: { value: 0.6 }, b: { value: 1.2 } },
    vertexShader: 'varying vec2 q; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); q = position.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float a, b; varying vec2 q;
      float hand(vec2 p, float ang, float len, float w){ vec2 d = vec2(cos(ang), sin(ang)); float u = dot(p, d), v = abs(p.x * d.y - p.y * d.x);
        float k = u < len - 1.3 ? w * (1.0 - 0.35 * u / len) : w * 3.0 * (len - u) / 1.3;
        float ring = abs(length(p - d * len * 0.55) - w * 2.2);
        return max(u > 0.0 && u < len ? 1.0 - smoothstep(k - 0.05, k + 0.05, v) : 0.0, 1.0 - smoothstep(0.06, 0.14, ring)); }
      void main(){ vec2 p = q + vec2(4.0, -3.5); // 回る中心は大時計に近い角
        float h = max(hand(p, a, 9.5, 0.3), hand(p, b, 6.0, 0.42));
        float lit = 1.0 - smoothstep(3.0, 10.5, length(p));
        gl_FragColor = h > 0.01 ? vec4(0.02, 0.01, 0.09, 0.72 * h) : vec4(1.0, 0.72, 0.3, 0.3 * lit); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 6.8), mat); m.rotation.x = -Math.PI / 2; m.position.set(16, 11.025, 28.5); m.userData.fx = true; root.add(m);
  // 平面の y は世界の -z。角度は 0（+x）から -π/2（+z）の間を通る
  kit.anim.push((s) => { mat.uniforms.a.value = 0.25 - ((s * 0.24 + 0.85) % 2.1); mat.uniforms.b.value = 0.15 - ((s * 0.06 + 1.45) % 1.9); });
}

// 十二時: 星くずが舞い、ゴールすると花火が上がって町の灯りが順に点く
function celebrate(kit, root) {
  const { anim } = kit, r = rng(12), map = pic('spot', spot, 256);
  // 加算の小さな光。depthWrite を切ると奥行きぼかしで消える
  const sparks = (n) => {
    const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending }), n);
    for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(0, 0, 0));
    m.frustumCulled = false; m.userData.fx = true; root.add(m); return m;
  };
  const o = new THREE.Object3D(), Z = V3(0, 0, 1), aim = V3(0, 0, 0), tint = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  const put = (m, i, x, y, z, w, len, c) => { o.position.set(x, y, z); o.scale.set(w, w, len); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); };
  const flush = (m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; };
  const star3 = ['#ffd860', '#a8dcff', '#ffa0bc'].map(lin);
  const N = 110, dust = sparks(N), D = Array.from({ length: N }, () => [6 + r() * 8, r() * 9, 34 + r() * 12, r() * 9, star3[r() * 3 | 0]]);
  // 花火は画面の位置で置く。[横, 縦 (どちらも -1〜1), 半径, 色]
  const B = [[-0.7, 0.66, 1.7, 0], [-0.36, 0.76, 1.4, 1], [-0.86, 0.34, 1.15, 2], [-0.46, 0.47, 1.0, 1], [0.34, 0.84, 0.9, 0], [-0.13, 0.9, 0.75, 2]];
  const S = 64, rays = sparks(B.length * S), heads = sparks(B.length * S), flash = B.map(([, , , c]) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: star3[c], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.fx = true; m.renderOrder = 2; root.add(m); return m;
  });
  rays.renderOrder = heads.renderOrder = 2;
  // 町を見下ろす画面には空がないので、ゴール後は塔より奥の上半分に夜空の幕を下ろす
  const veil = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, z: { value: 0.99 }, aspect: { value: 1.6 } },
    vertexShader: 'uniform float z;varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,z,1.);}',
    fragmentShader: `uniform float k,aspect;varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec3 c=mix(vec3(.012,.022,.10),vec3(.002,.004,.028),smoothstep(.55,1.,v.y));
        vec2 q=v*vec2(aspect,1.)*46.,i=floor(q);
        c+=vec3(.8,.85,1.)*step(.93,h(i))*smoothstep(.16,.02,length(fract(q)-.5))*(.4+h(i+7.));
        float d=length((v-vec2(.075,.87))*vec2(aspect,1.));
        c=mix(c,vec3(1.,.9,.62),smoothstep(.058,.054,d));c+=vec3(.16,.24,.5)*smoothstep(.22,.05,d)*.5;
        gl_FragColor=vec4(c,smoothstep(.4,.7,v.y)*(1.-smoothstep(.58,.74,v.x))*k);
      }` });
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veil); curtain.frustumCulled = false; curtain.userData.fx = true; curtain.renderOrder = 1; root.add(curtain);
  let cam = null; const goalAt = V3(14.5, 5, 39.5), eye = V3(0, 0, 0), C = B.map(() => V3(0, 0, 0));
  curtain.onBeforeRender = (renderer, scene, camera) => { cam = camera; };
  // 画面の (u, v) で、カメラから depth 離れた点
  const onScreen = (u, v, depth, out) => { out.set(u, v, 0.5).applyMatrix4(cam.projectionMatrixInverse); out.multiplyScalar(-depth / out.z).applyMatrix4(cam.matrixWorld); return root.worldToLocal(out); };
  // 球の上に均等に。3 個に 1 個は内側の輪
  const dir = Array.from({ length: S }, (_, i) => { const y = 1 - (i + 0.5) / S * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996; return V3(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(i % 3 ? 0.88 + r() * 0.12 : 0.45 + r() * 0.12); });
  // 町の灯り: ゴールに近い順に点く
  const L = [];
  for (let i = 0; i < 700; i++) { const x = -24 + r() * 66, z = -20 + r() * 76; if (!river(x, z)) L.push([x, z, Math.hypot(x - 14, z - 40), GROUND + 0.6 + r() * 2.6]); }
  const town = new THREE.InstancedMesh(sphG(0.17, 8, 6), mats().lamp, L.length), pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: '#ffb850', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }), L.length);
  for (const m of [town, pools]) { m.frustumCulled = false; m.userData.fx = true; root.add(m); }
  let t0 = null, lit = -1;
  anim.push((s, w) => {
    if (!w.done) t0 = null; else if (t0 === null) t0 = s;
    const age = t0 === null ? -1 : s - t0, reach = age < 0 ? -1 : age * 22;
    if (reach !== lit) {
      lit = reach;
      L.forEach(([x, z, d, y], i) => {
        const k = Math.max(0, Math.min(1, (reach - d) / 3));
        o.position.set(x, y, z); o.scale.setScalar(k); o.updateMatrix(); town.setMatrixAt(i, o.matrix);
        o.position.y = y + 0.1; o.updateMatrix(); pools.setMatrixAt(i, o.matrix);
      });
      town.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
    }
    veil.uniforms.k.value = Math.max(0, Math.min(1, age / 0.8));
    if (cam) {
      // ゴールの塔と鐘の門は幕の手前に残る距離
      const depth = eye.copy(goalAt).applyMatrix4(root.matrixWorld).distanceTo(cam.position) + 1.8;
      veil.uniforms.z.value = eye.set(0, 0, -depth).applyMatrix4(cam.projectionMatrix).z;
      veil.uniforms.aspect.value = cam.aspect;
      B.forEach(([u, v], j) => { onScreen(u, v, depth - 0.5, C[j]); flash[j].position.copy(C[j]); });
    }
    o.quaternion.identity();
    D.forEach(([x, y, z, k, c], i) => { const a = Math.max(0, Math.sin(s * 2.2 + k * 3)), w = 0.02 + a * 0.035; put(dust, i, x + Math.sin(s * 0.5 + k) * 0.7, -1 + ((y + s * 0.6) % 9), z + Math.cos(s * 0.4 + k) * 0.7, w, w, tint.copy(c).multiplyScalar(0.3 + a)); });
    flush(dust);
    B.forEach(([, , size, hue], j) => {
      const { x, y, z } = C[j];
      const since = age - j * 0.18, q = since < 0 ? -1 : since % 2.6, on = q >= 0 && q < 2.2;
      const open = on ? 1 - Math.exp(-q * 3.2) : 0, fade = on ? Math.min(1, (2.2 - q) / 1.3) : 0, drop = on ? q * q * 0.22 : 0, c = star3[hue];
      flash[j].material.opacity = on ? Math.max(0, 1 - q / 0.8) * 0.9 : 0; flash[j].scale.setScalar(size * (0.5 + open));
      dir.forEach((v, i) => {
        const n = j * S + i, R = size * open, px = x + v.x * R, py = y + v.y * R - drop, pz = z + v.z * R;
        // 中心は白く、外へ広がるほど色がつく
        tint.copy(white).lerp(c, Math.min(1, v.length() * open * 1.15)).multiplyScalar(fade * (q > 1.4 ? 0.7 + 0.5 * Math.sin(q * 23 + i) : 1.3));
        // 尾は進んできた向きに短く引く
        aim.copy(v).multiplyScalar(size * 3.2 * Math.exp(-Math.max(0, q) * 3.2)); aim.y -= Math.max(0, q) * 0.44;
        const tail = on ? Math.min(0.3 * size, 0.06 + aim.length() * 0.09) : 0;
        aim.normalize(); o.quaternion.setFromUnitVectors(Z, aim);
        put(rays, n, px - aim.x * tail, py - aim.y * tail, pz - aim.z * tail, on ? 0.032 * size ** 0.3 : 0, tail, tint);
        const k = on ? 0.075 * size ** 0.3 : 0; put(heads, n, px, py, pz, k, k, tint);
      });
    });
    flush(rays); flush(heads);
  });
}

// 眼下の町: 瓦屋根の家と灯り、川に映る月
function town(kit, root) {
  const t = mats(), r = rng(91), p = new Pile(), { anim } = kit;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), phys({ map: pic('street', streetArt, 2048), roughness: 0.75, emissive: '#ffffff', emissiveMap: pic('street', streetArt, 2048), emissiveIntensity: 0.45 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(9, GROUND, 20); ground.receiveShadow = true; root.add(ground);
  const houses = [0, 1, 2].map((k) => phys({ map: pic('w' + ['roof', 'gear', 'plaza'][k], wallArt(['roof', 'gear', 'plaza'][k], false), 512), roughness: 0.8, emissive: '#ffffff', emissiveMap: pic('l' + ['roof', 'gear', 'plaza'][k], wallArt(['roof', 'gear', 'plaza'][k], true), 512), emissiveIntensity: 1.6 }));
  const roofs = ['#a84434', '#3a5cb0', '#2f7c68', '#7a3c8a'].map((c) => phys({ color: c, roughness: 0.6, flatShading: true, emissive: lin(c), emissiveIntensity: 0.16 }));
  for (let gx = -30; gx < 46; gx += 3.4) for (let gz = -30; gz < 62; gz += 3.4) {
    if (river(gx + 1, gz + 1) || r() < 0.18) continue;
    const x = gx + r() * 0.8, z = gz + r() * 0.8, w = 1.5 + r() * 0.9, d = 1.5 + r() * 0.9, h = 1.2 + r() * r() * 4.2;
    p.add(houses[r() * 3 | 0], wallBox(w, h, d, x, GROUND + h / 2, z));
    const along = r() < 0.5, roof = roofs[r() * roofs.length | 0], rh = 0.7 + r() * 0.7;
    const g = cylG(1, 1, 1, 3, false); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); // 切妻の三角柱
    p.add(roof, g, [x, GROUND + h + rh * 0.33, z], [0, along ? 0 : Math.PI / 2, 0], [(along ? w : d) * 0.64, rh * 0.66, (along ? d : w) * 1.08]);
    if (r() < 0.4) p.add(t.stone, boxG(0.28, 0.8, 0.28), [x + w * 0.24, GROUND + h + 0.55, z]);
    if (r() < 0.22) lamp(x + w / 2 + 0.5, z + d / 2 + 0.4);
  }
  function lamp(x, z) { p.add(t.iron, cylG(0.05, 0.08, 1.2, 6), [x, GROUND + 0.6, z]); p.add(t.lamp, sphG(0.17, 8, 6), [x, GROUND + 1.3, z]); }
  p.build(root, false);
  // 町の上を流れる霧と、舞う火の粉のような灯り
  const n = 160, flies = new THREE.InstancedMesh(sphG(0.055, 6, 4), t.lamp, n), o = new THREE.Object3D();
  const F = Array.from({ length: n }, () => [-8 + r() * 36, -1 + r() * 18, -8 + r() * 54, r() * 9]);
  flies.frustumCulled = false; flies.userData.fx = true; root.add(flies);
  anim.push((s) => { for (let i = 0; i < n; i++) { const [x, y, z, k] = F[i]; o.position.set(x + Math.sin(s * 0.3 + k) * 0.8, y + Math.sin(s * 0.5 + k * 2) * 0.6, z + Math.cos(s * 0.27 + k) * 0.8); o.scale.setScalar(0.4 + 0.6 * Math.max(0, Math.sin(s * 1.6 + k * 3))); o.updateMatrix(); flies.setMatrixAt(i, o.matrix); } flies.instanceMatrix.needsUpdate = true; });
}
const river = (x, z) => Math.abs(x - 24 - Math.sin(z * 0.13) * 4) < 4.2;
function streetArt(g, s) { // 130 マス四方。中心は (9, 20)
  const K = s / 130, X = (x) => (x - 9 + 65) * K, Z = (z) => (z - 20 + 65) * K, r = rng(63);
  g.fillStyle = '#1c2850'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { const x = r() * s, y = r() * s, w = 6 + r() * 12; g.fillStyle = ['#2a3a6a', '#223060', '#34447a', '#1a2448'][r() * 4 | 0]; g.beginPath(); g.ellipse(x, y, w, w * 0.7, r() * 3, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,190,90,.5)'; for (let i = 0; i < 700; i++) circle(g, r() * s, r() * s, 2 + r() * 3, 'rgba(255,196,100,.55)');
  const path = (w, col) => { g.strokeStyle = col; g.lineWidth = w * K; g.beginPath(); for (let z = -45; z <= 85; z += 2) g.lineTo(X(24 + Math.sin(z * 0.13) * 4), Z(z)); g.stroke(); };
  path(9, '#6a7088'); path(7.6, '#123a7a'); path(4, '#17489a');
  for (let i = 0; i < 900; i++) { const z = -45 + r() * 130, x = 24 + Math.sin(z * 0.13) * 4 + (r() - 0.5) * 6 * r(); g.fillStyle = `rgba(215,232,255,${0.25 + r() * 0.65})`; g.fillRect(X(x), Z(z), (0.2 + r() * 0.9) * K, 2.2); }
  for (const z of [8, 34, 56]) { const x = 24 + Math.sin(z * 0.13) * 4; g.fillStyle = '#8a8478'; g.fillRect(X(x - 5.2), Z(z - 1), 10.4 * K, 2 * K); for (const s2 of [-1, 1]) for (let i = 0; i < 6; i++) circle(g, X(x - 4.6 + i * 1.84), Z(z + s2), 0.24 * K, '#ffd070'); }
}
