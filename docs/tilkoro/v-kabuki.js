// 回り舞台、千両役者の見た目。雲母の黒地に、太い墨の線と少ない色。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const SUMI = '#17121a', KAKI = '#d2622a', MOEGI = '#5f7d3a', SHIRO = '#f4ecda', HADA = '#efd9bd', BENI = '#b8332c', AI = '#27487e', AI2 = '#5f8fb4', KI = '#e1b650', HINOKI = '#d9b57c', KI2 = '#8a5c36', KOGE = '#4a3022', MURA = '#6b4a72', NEZU = '#8c8793', MOMO = '#edb6b4';
const TAU = Math.PI * 2, YAW = Math.PI / 4;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const made = {};
const once = (k, f) => made[k] || (made[k] = f());
const toon = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
const flat = () => once('flat', () => toon({ vertexColors: true, side: THREE.DoubleSide }));
const glow = () => once('glow', () => toon({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
const tx = (k, size, draw) => once('tx' + k, () => { const t = canvasTex(size, (g, s) => draw(g, s, rng(k.length * 577 + k.charCodeAt(0)))); t.anisotropy = 8; return t; });

/* ---- 色を頂点に持たせて、まとめて1つの形にする ---- */
const DUMMY = new THREE.Object3D(), COL = new THREE.Color();
const prim = (k, f) => once('prim' + k, f);
function piece(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals();
  DUMMY.position.set(x, y, z); DUMMY.rotation.set(rx, ry, rz); DUMMY.scale.set(sx, sy, sz); DUMMY.updateMatrix(); g.applyMatrix4(DUMMY.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), N = g.attributes.normal; COL.set(color);
  for (let i = 0; i < n; i++) {
    const k = !N || N.getY(i) > 0.35 ? 1 : N.getX(i) > N.getZ(i) ? 0.72 : 0.86;
    c[i * 3] = COL.r * k; c[i * 3 + 1] = COL.g * k; c[i * 3 + 2] = COL.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const BOX = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top = 1) => prim('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = () => prim('ball', () => new THREE.IcosahedronGeometry(1, 1));
class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  cone(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CYL(n, 0), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r) { return this.add(BALL(), c, x, y, z, 0, 0, 0, r, sy, sz); }
  stick(c, a, b, r, n = 5) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
    return this.add(CYL(n), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  // 大道具の切り出し板。pts は板の面の [横, 縦]。line があれば墨の縁を後ろに敷く
  flat(c, pts, x, y, z, ry = 0, line = 0.09) {
    const shape = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    this.add(new THREE.ShapeGeometry(shape), c, x, y, z, 0, ry, 0);
    if (line) {
      const p = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * line / 2, ny = (b[0] - a[0]) / l * line / 2;
        p.push(a[0] - nx, a[1] - ny, 0.012, b[0] - nx, b[1] - ny, 0.012, b[0] + nx, b[1] + ny, 0.012, a[0] - nx, a[1] - ny, 0.012, b[0] + nx, b[1] + ny, 0.012, a[0] + nx, a[1] + ny, 0.012);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      this.add(g, SUMI, x, y, z, 0, ry, 0);
    }
    return this;
  }
  mesh(mat = flat()) { return new THREE.Mesh(mergeGeometries(this.list), mat); }
}
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

/* ---- 刷りの模様 ---- */
function fiber(g, s, r, n, a) {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = r() < 0.5 ? `rgba(255,248,225,${a * 2})` : `rgba(60,36,16,${a})`; g.lineWidth = 0.5 + r() * 1.5;
    const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 26, y + (r() - 0.5) * 8); g.stroke();
  }
}
// 板目。幅 w の板を横（x の向き）に並べる
function planks(g, s, r, base, seam, w, len) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += w) {
    g.fillStyle = `rgba(90,50,20,${r() * 0.14})`; g.fillRect(0, y, s, w);
    for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(120,76,36,0.28)'; g.lineWidth = 1.5; const v = y + 4 + r() * (w - 8); g.beginPath(); g.moveTo(0, v); for (let x = 0; x <= s; x += s / 8) g.lineTo(x, v + Math.sin(x / s * TAU * (1 + i % 2) + i) * 3); g.stroke(); }
    g.fillStyle = seam; g.fillRect(0, y, s, 4); g.fillRect((r() * s) | 0, y, 4, len || w);
  }
  fiber(g, s, r, 350, 0.06);
}
const PAT = {
  main: (g, s, r) => planks(g, s, r, '#cf9f66', '#5c3a20', 64, 64),
  hana: (g, s, r) => { planks(g, s, r, '#e8c78e', '#7a5028', 85, 85); g.fillStyle = 'rgba(122,80,40,.5)'; for (let x = 20; x < s; x += 170) g.fillRect(x, 0, 3, s); },
  suberi: (g, s, r) => { planks(g, s, r, '#a8713f', '#3a2314', 128, 128); g.strokeStyle = 'rgba(245,220,170,.5)'; g.lineWidth = 6; for (let x = 0; x < s; x += 128) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 50, s / 2); g.lineTo(x, s - 40); g.stroke(); } },
  stone: (g, s, r) => {
    g.fillStyle = '#4c4650'; g.fillRect(0, 0, s, s);
    for (let y = 0, k = 0; y < s; y += 64, k++) for (let x = -(k % 2) * 40; x < s; x += 80 + r() * 16) { g.fillStyle = ['#8f8791', '#9d9498', '#827b87', '#a89c96'][(r() * 4) | 0]; g.beginPath(); g.roundRect(x + 4, y + 4, 74, 56, 16); g.fill(); }
    fiber(g, s, r, 250, 0.08);
  },
  shosa: (g, s, r) => { planks(g, s, r, '#8a3d24', '#2a100a', 128, 128); g.strokeStyle = 'rgba(255,205,120,.35)'; g.lineWidth = 3; g.strokeRect(10, 10, s - 20, s - 20); },
  naraku: (g, s, r) => { planks(g, s, r, '#6d4b30', '#1d120b', 51, 51); g.fillStyle = 'rgba(15,8,4,.55)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 3, 0, TAU); g.fill(); } },
  kawara: (g, s) => {
    g.fillStyle = '#41475c'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 64) { g.fillStyle = '#687089'; g.fillRect(x + 6, 0, 26, s); g.fillStyle = '#20222e'; g.fillRect(x + 40, 0, 6, s); for (let y = 0; y < s; y += 64) { g.strokeStyle = '#20222e'; g.lineWidth = 5; g.beginPath(); g.arc(x + 19, y, 14, 0.1, Math.PI - 0.1); g.stroke(); } }
  },
  mosen: (g, s, r) => {
    g.fillStyle = '#a8292a'; g.fillRect(0, 0, s, s); fiber(g, s, r, 500, 0.08);
    g.strokeStyle = '#d8a548'; g.lineWidth = 5; g.strokeRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) { g.save(); g.translate(20 + r() * (s - 40), 20 + r() * (s - 40)); g.rotate(r() * 6); g.fillStyle = [KI, SHIRO, MOEGI, KAKI, MOMO][i % 5]; g.fillRect(-8, -5, 16, 10); g.restore(); }
  },
  dais: (g, s, r) => { planks(g, s, r, '#e7c68c', '#80542a', 73, 73); },
};
const pat = (k) => { const t = tx(k, 512, PAT[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ---- 役者の顔。実在の人でも特定の役でもない ---- */
const INK = (g, w) => { g.strokeStyle = SUMI; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; };
function shape(g, fill, line, f) { g.beginPath(); f(g); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { INK(g, line); g.stroke(); } }
const FACE = [
  { skin: '#f1dfc6', hair: SUMI, robe: KAKI, robe2: SUMI, line: BENI, pate: '#8fa4b4' },
  { skin: '#f3e7d8', hair: SUMI, robe: MOEGI, robe2: SHIRO, comb: true },
  { skin: '#e9c49c', hair: SUMI, robe: AI, robe2: SHIRO, line: BENI, beard: true },
  { skin: '#efd9bd', hair: '#d9d6d0', robe: MURA, robe2: KI, old: true },
];
function drawFace(g, s, v, bust = true) {
  const F = FACE[v], k = s / 1024; g.scale(k, k);
  // 肩と衿
  if (bust) {
  shape(g, F.robe, 16, () => { g.moveTo(20, 1010); g.bezierCurveTo(60, 800, 250, 750, 380, 720); g.lineTo(644, 720); g.bezierCurveTo(774, 750, 964, 800, 1004, 1010); });
  g.save(); g.clip(); g.fillStyle = F.robe2; for (let x = -40; x < 1040; x += 150) { g.beginPath(); g.moveTo(x, 1024); g.lineTo(x + 56, 1024); g.lineTo(x + 130, 700); g.lineTo(x + 74, 700); g.fill(); } g.restore();
  }
  shape(g, F.skin, 12, () => { g.moveTo(410, 640); g.lineTo(614, 640); g.lineTo(640, 760); g.lineTo(512, 900); g.lineTo(384, 760); });
  for (const d of [-1, 1]) shape(g, SHIRO, 14, () => { g.moveTo(512 + d * 130, 724); g.lineTo(512 + d * 190, 740); g.lineTo(512, 960); g.lineTo(512, 880); });
  // 後ろの髪
  shape(g, F.hair, 14, () => { g.moveTo(250, 640); g.bezierCurveTo(60, 620, 120, 90, 512, 90); g.bezierCurveTo(904, 90, 964, 620, 774, 640); g.bezierCurveTo(720, 560, 300, 560, 250, 640); });
  shape(g, F.hair, 14, () => { g.moveTo(448, 120); g.bezierCurveTo(420, -10, 604, -10, 576, 120); });
  // 面長の顔
  shape(g, F.skin, 15, () => { g.moveTo(286, 300); g.bezierCurveTo(330, 190, 694, 190, 738, 300); g.bezierCurveTo(770, 470, 720, 640, 600, 730); g.quadraticCurveTo(512, 786, 424, 730); g.bezierCurveTo(304, 640, 254, 470, 286, 300); });
  if (F.pate) shape(g, F.pate, 8, () => { g.moveTo(390, 236); g.quadraticCurveTo(512, 150, 634, 236); g.quadraticCurveTo(512, 290, 390, 236); });
  shape(g, F.hair, 8, () => { g.moveTo(276, 340); g.bezierCurveTo(300, 150, 420, 190, 440, 200); g.bezierCurveTo(360, 240, 330, 300, 322, 380); g.lineTo(300, 520); });
  shape(g, F.hair, 8, () => { g.moveTo(748, 340); g.bezierCurveTo(724, 150, 604, 190, 584, 200); g.bezierCurveTo(664, 240, 694, 300, 702, 380); g.lineTo(724, 520); });
  if (F.comb) { for (const [x, y, r] of [[300, 200, 40], [724, 200, 40], [360, 140, 26]]) { shape(g, BENI, 10, () => g.arc(x, y, r, 0, TAU)); shape(g, KI, 0, () => g.arc(x, y, r * 0.4, 0, TAU)); } shape(g, KI, 10, () => { g.moveTo(392, 190); g.quadraticCurveTo(512, 100, 632, 190); g.quadraticCurveTo(512, 160, 392, 190); }); }
  for (const d of [-1, 1]) {
    const X = (x) => 512 + d * x;
    if (F.line) { g.strokeStyle = F.line; g.lineCap = 'round'; for (const [w, a] of [[30, [[76, 560], [130, 520], [200, 420]]], [20, [[170, 640], [200, 590], [224, 520]]]]) { g.lineWidth = w; g.beginPath(); g.moveTo(X(a[0][0]), a[0][1]); g.quadraticCurveTo(X(a[1][0]), a[1][1], X(a[2][0]), a[2][1]); g.stroke(); } }
    // 眉
    shape(g, F.old ? '#e8e4dc' : SUMI, F.old ? 8 : 0, () => { g.moveTo(X(36), 380); g.quadraticCurveTo(X(110), F.comb ? 318 : 330, X(214), F.comb ? 336 : 282); g.quadraticCurveTo(X(120), F.comb ? 344 : 386, X(40), 410); });
    // 目。黒目は別の板で動かす
    shape(g, '#fdf8ec', 0, () => { g.moveTo(X(44), 454); g.quadraticCurveTo(X(120), 396, X(214), 428); g.quadraticCurveTo(X(134), 488, X(44), 454); });
    INK(g, 20); g.beginPath(); g.moveTo(X(40), 456); g.quadraticCurveTo(X(120), 390, X(222), 424); g.stroke();
    INK(g, 8); g.beginPath(); g.moveTo(X(52), 462); g.quadraticCurveTo(X(134), 490, X(212), 432); g.stroke();
    g.strokeStyle = BENI; g.lineWidth = 14; g.beginPath(); g.moveTo(X(150), 466); g.quadraticCurveTo(X(200), 448, X(238), 408); g.stroke();
  }
  INK(g, 11); g.beginPath(); g.moveTo(486, 420); g.bezierCurveTo(500, 500, 486, 560, 466, 590); g.quadraticCurveTo(512, 626, 546, 596); g.stroke();
  for (const d of [-1, 1]) { g.beginPath(); g.arc(512 + d * 46, 584, 16, d < 0 ? 1.4 : -1.2, d < 0 ? 4.4 : 1.8); g.stroke(); }
  shape(g, BENI, 9, () => { g.moveTo(420, 682); g.quadraticCurveTo(470, 640, 512, 652); g.quadraticCurveTo(554, 640, 604, 682); g.quadraticCurveTo(512, 668, 420, 682); });
  shape(g, '#c9564a', 8, () => { g.moveTo(452, 684); g.quadraticCurveTo(512, 668, 572, 684); g.quadraticCurveTo(512, 716, 452, 684); });
  if (F.beard) { g.fillStyle = 'rgba(60,70,100,.4)'; g.beginPath(); g.ellipse(512, 728, 92, 30, 0, 0, TAU); g.fill(); }
  if (F.old) { INK(g, 6); for (const d of [-1, 1]) for (const y of [540, 620]) { g.beginPath(); g.moveTo(512 + d * 110, y); g.quadraticCurveTo(512 + d * 160, y + 30, 512 + d * 150, y + 70); g.stroke(); } }
}
function drawHand(g, s) {
  const k = s / 512; g.scale(k, k);
  shape(g, HADA, 13, () => {
    g.moveTo(180, 500); g.lineTo(160, 360);
    g.quadraticCurveTo(60, 300, 24, 220); g.quadraticCurveTo(52, 190, 90, 228); g.lineTo(160, 288);
    g.lineTo(128, 70); g.quadraticCurveTo(160, 40, 184, 68); g.lineTo(224, 250);
    g.lineTo(236, 24); g.quadraticCurveTo(268, 4, 294, 26); g.lineTo(286, 250);
    g.lineTo(336, 56); g.quadraticCurveTo(370, 40, 388, 70); g.lineTo(344, 272);
    g.lineTo(442, 156); g.quadraticCurveTo(480, 150, 488, 184); g.lineTo(382, 344); g.lineTo(344, 500);
  });
  shape(g, SUMI, 0, () => { g.moveTo(150, 446); g.lineTo(372, 446); g.lineTo(380, 512); g.lineTo(140, 512); });
}
// 全身の体。大きな袖、幅広の帯、流れる裾。柄は役者ごとに違う
function drawBody(g, s, v) {
  const F = FACE[v]; g.scale(s / 1024, s / 1024);
  const path = (pts) => (c) => { c.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(...p); };
  const motif = () => {
    g.fillStyle = F.robe2; g.strokeStyle = F.robe2;
    if (v === 0) { for (let x = 0; x < 1024; x += 150) g.fillRect(x, 0, 62, 1024); g.globalAlpha = 0.6; for (let y = 20; y < 1024; y += 150) g.fillRect(0, y, 1024, 62); g.globalAlpha = 1; }
    else if (v === 1) { g.lineWidth = 17; for (let y = 320, n = 0; y < 1100; y += 68, n++) for (let x = (n % 2) * 72; x < 1100; x += 144) for (const q of [66, 34]) { g.beginPath(); g.arc(x, y, q, Math.PI, TAU); g.stroke(); } }
    else if (v === 2) { for (let y = 330, n = 0; y < 1060; y += 90, n++) for (let x = (n % 2) * 60; x < 1080; x += 120) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60, y + 90); g.lineTo(x - 60, y + 90); g.fill(); } }
    else { g.lineWidth = 40; for (let x = 20; x < 1100; x += 130) { g.beginPath(); for (let y = 300; y < 1100; y += 80) { g.lineTo(x, y); g.lineTo(x + 56, y + 40); g.lineTo(x, y + 80); } g.stroke(); } }
  };
  const cloth = (pts) => { shape(g, F.robe, 0, path(pts)); g.save(); g.clip(); motif(); g.restore(); g.beginPath(); path(pts)(g); g.closePath(); INK(g, 17); g.stroke(); };
  // 後ろの足
  shape(g, SHIRO, 13, path([[300, 900], [390, 900], [372, 985], [236, 1000, 232, 978], [300, 956]]));
  cloth([[396, 640], [628, 640], [700, 780, 800, 930], [640, 985], [520, 900], [392, 975], [262, 940], [330, 780, 396, 640]]);
  // 左の袖は横へ張り、右の袖は振り上げる
  cloth([[430, 380], [230, 368, 34, 420], [10, 700], [150, 690, 262, 738], [300, 600, 420, 590]]);
  cloth([[594, 380], [760, 360, 930, 268], [1014, 560], [900, 590, 836, 690], [730, 590, 604, 590]]);
  cloth([[408, 370], [616, 370], [630, 620], [394, 620]]);
  // 衿
  for (const d of [-1, 1]) { shape(g, SHIRO, 13, path([[512 + d * 60, 370], [512 + d * 112, 380], [512 + d * 8, 596], [512 - d * 12, 556]])); shape(g, BENI, 9, path([[512 + d * 112, 380], [512 + d * 142, 388], [512 + d * 20, 600], [512 + d * 8, 596]])); }
  // 帯と垂れ
  const obi = [KI, BENI, KI, MOEGI][v], obi2 = [SUMI, SHIRO, BENI, SHIRO][v];
  shape(g, obi, 16, path([[384, 582], [512, 606, 640, 582], [652, 694], [512, 724, 372, 694]]));
  g.strokeStyle = obi2; g.lineWidth = 20; g.beginPath(); g.moveTo(384, 636); g.quadraticCurveTo(512, 664, 644, 636); g.stroke();
  shape(g, obi, 16, path([[462, 660], [566, 660], [628, 880], [574, 862, 510, 912]]));
  for (const y of [740, 800]) shape(g, obi2, 0, () => g.arc(540 + (y - 740) * 0.2, y, 22, 0, TAU));
  // 握った左手
  shape(g, HADA, 13, () => g.ellipse(52, 718, 44, 34, 0.3, 0, TAU));
}
// 踏み出す足。脚絆と白足袋
function drawLeg(g, s) {
  g.scale(s / 512, s / 512);
  const path = (pts) => (c) => { c.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(...p); };
  shape(g, HADA, 14, path([[40, 30], [200, 20], [370, 200, 388, 370], [296, 392], [250, 240, 70, 160]]));
  shape(g, SUMI, 0, path([[268, 250], [360, 226], [386, 340], [292, 366]]));
  shape(g, SHIRO, 14, path([[290, 366], [392, 346], [500, 440, 480, 478], [330, 486, 300, 456]]));
  INK(g, 9); g.beginPath(); g.moveTo(452, 440); g.lineTo(424, 480); g.stroke();
}
// 全身の役者。見得のときは首を傾げ、黒目が寄り、手と足が突き出る
function actor(v, H) {
  const g = new THREE.Group(), head = new THREE.Group(), h = H * 0.48;
  const card = (w, hh, map, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), toon({ map, alphaTest: 0.5, side: THREE.DoubleSide })); m.position.z = z; return m; };
  const at = (px, py, size) => [(px / 1024 - 0.5) * size, (0.5 - py / 1024) * size];
  g.add(card(H, H, tx('body' + v, 1024, (c, s) => drawBody(c, s, v)), -0.06));
  head.add(card(h, h, tx('neck' + v, 1024, (c, s) => drawFace(c, s, v, false)), 0));
  const home = H / 2 - h / 2; head.position.y = home;
  const eyes = [-1, 1].map((d) => {
    const b = new Bag(); b.add(prim('disc', () => new THREE.CircleGeometry(1, 20)), SUMI, 0, 0, 0, 0, 0, 0, h * 0.027, h * 0.027, 1); b.add(prim('disc', () => new THREE.CircleGeometry(1, 20)), SHIRO, h * 0.008, h * 0.01, 0.01, 0, 0, 0, h * 0.007, h * 0.007, 1);
    const m = b.mesh(); const [x, y] = at(512 + d * 130, 446, h); m.position.set(x, y, 0.03); m.userData.home = x; m.userData.side = d; head.add(m); return m;
  });
  const hand = card(H * 0.24, H * 0.24, tx('hand', 512, drawHand), 0.1), leg = card(H * 0.34, H * 0.34, tx('leg', 512, drawLeg), 0.05);
  g.add(head, hand, leg);
  g.step = { x: 0, y: 0, z: 0 }; // 踏み出す足を手前へ出す量
  g.pose = (k) => {
    head.rotation.z = -0.14 * k; head.position.x = -h * 0.02 * k;
    for (const e of eyes) e.position.x = e.userData.home - e.userData.side * h * 0.043 * k;
    const [hx, hy] = at(940 + 40 * k, 380 - 40 * k, H); hand.position.set(hx - H * 0.02, hy, 0.1 + 0.3 * k); hand.rotation.z = -0.45 - 0.35 * k; hand.scale.setScalar(0.85 + 0.3 * k);
    const [lx, ly] = at(690 + 90 * k, 850 + 10 * k, H); leg.position.set(lx + g.step.x, ly + g.step.y, 0.05 + 0.2 * k + g.step.z); leg.scale.setScalar(0.85 + 0.2 * k);
    g.scale.setScalar(1 + 0.04 * k);
  };
  g.pose(0);
  g.rotation.order = 'YXZ'; g.rotation.set(-0.42, YAW, 0);
  return g;
}
// 雲母摺りの黒い板。面の奥に立てる
function kira(w, h) {
  const t = tx('kira', 512, (c, s, r) => {
    c.fillStyle = '#26232e'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 9; i++) { const q = c.createLinearGradient(i * 130 - 500, 0, i * 130 - 140, s); q.addColorStop(0.42, 'rgba(190,190,215,0)'); q.addColorStop(0.5, 'rgba(190,190,215,.13)'); q.addColorStop(0.58, 'rgba(190,190,215,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(226,224,240,${0.08 + r() * r() * 0.8})`; const d = 0.8 + r() * r() * 3; c.fillRect(r() * s, r() * s, d, d); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t, side: THREE.DoubleSide }));
  m.rotation.order = 'YXZ'; m.rotation.set(-0.42, YAW, 0); return m;
}

/* ---- 小道具と人 ---- */
function person(b, x, y, z, robe, k = 1, ry = 0, up = 0) {
  const v = Math.abs(Math.round(x * 7 + z * 13)) % 4, turn = ry + (v - 1.5) * 0.35;
  const fx = Math.sin(turn + YAW) * k, fz = Math.cos(turn + YAW) * k, sx = fz, sz = -fx, hy = y + 0.67 * k;
  b.add(CYL(7, 0.55), robe, x, y + 0.26 * k, z, 0, turn, 0, 0.27 * k, 0.52 * k, 0.21 * k);
  if (v === 1) for (const q of [-1, 0, 1]) b.box(SHIRO, x + sx * q * 0.1 + fx * 0.19, y + 0.22 * k, z + sz * q * 0.1 + fz * 0.19, 0.035 * k, 0.36 * k, 0.035 * k, 0, turn + YAW, 0);
  if (v === 2) for (const q of [-1, 1]) for (const w of [0.14, 0.3]) b.box(q * (w > 0.2 ? 1 : -1) > 0 ? SHIRO : SUMI, x + sx * q * 0.08 + fx * 0.19, y + w * k, z + sz * q * 0.08 + fz * 0.19, 0.13 * k, 0.13 * k, 0.03 * k, 0, turn + YAW, 0);
  if (v !== 1) b.cyl(v === 3 ? KI : SHIRO, x, y + 0.26 * k, z, 0.245 * k, 0.09 * k, 7);
  b.ball(HADA, x, hy, z, 0.16 * k);
  for (const q of [-1, 1]) b.ball(SUMI, x + fx * 0.145 + sx * q * 0.055, hy + 0.01 * k, z + fz * 0.145 + sz * q * 0.055, 0.024 * k);
  if (v === 0) { b.ball(SUMI, x - fx * 0.04, hy + 0.09 * k, z - fz * 0.04, 0.16 * k, 0.1 * k, 0.16 * k); b.cyl(SUMI, x - fx * 0.02, hy + 0.2 * k, z - fz * 0.02, 0.045 * k, 0.16 * k, 5, 1.2, turn + YAW, 0); }
  else if (v === 1) { b.ball(SUMI, x - fx * 0.06, hy + 0.08 * k, z - fz * 0.06, 0.2 * k, 0.15 * k, 0.2 * k); b.box(KI, x + fx * 0.02, hy + 0.21 * k, z + fz * 0.02, 0.2 * k, 0.04 * k, 0.04 * k, 0, turn + YAW, 0); b.ball(BENI, x + sx * 0.12, hy + 0.2 * k, z + sz * 0.12, 0.045 * k); }
  else if (v === 2) { b.ball('#7d8fa0', x - fx * 0.02, hy + 0.07 * k, z - fz * 0.02, 0.15 * k, 0.11 * k, 0.15 * k); }
  else { b.ball([AI2, MOMO, SHIRO][Math.abs(Math.round(x * 3)) % 3], x - fx * 0.05, hy + 0.06 * k, z - fz * 0.05, 0.19 * k, 0.16 * k, 0.19 * k); }
  if (up) for (const s of [-1, 1]) b.stick(robe, [x + s * 0.12 * k, y + 0.42 * k, z - s * 0.12 * k], [x + s * 0.34 * k, y + 0.8 * k, z - s * 0.34 * k], 0.055 * k);
}
// 提灯。紙の胴に黒い口輪
function lantern(b, l, x, y, z, k = 1, c = '#f08a3c') {
  l.add(CYL(10), c, x, y, z, 0, 0, 0, 0.24 * k, 0.46 * k, 0.24 * k);
  for (const s of [-1, 1]) b.cyl(SUMI, x, y + s * 0.27 * k, z, 0.17 * k, 0.09 * k, 10);
}
// のぼり。字は入れず、色の帯と丸だけ
function nobori(b, x, y, z, c1, c2, h = 3.4) {
  b.stick(KOGE, [x, y, z], [x, y + h, z], 0.045);
  b.stick(KOGE, [x, y + h, z], [x + 0.5, y + h, z - 0.5], 0.03);
  b.flat(c1, [[0, 0], [0.75, 0], [0.75, h * 0.8], [0, h * 0.8]], x + 0.02, y + h * 0.18, z - 0.02, YAW, 0.06);
  for (const k of [0.3, 0.52, 0.74]) b.flat(c2, arc(0.37, h * 0.8 * k, 0.24, 0.2, 0, TAU, 12), x + 0.05, y + h * 0.18, z + 0.01, YAW, 0);
}
// 町家の表。格子と瓦の庇
function house(b, l, x, y, z, w, h) {
  b.box('#3a2a26', x, y + h / 2, z, w, h, 1.6);
  b.box('#40465a', x, y + h + 0.12, z + 0.3, w + 0.4, 0.22, 2.2, 0.18, 0, 0);
  for (let i = -w / 2 + 0.2; i < w / 2; i += 0.4) b.box('#676f88', x + i, y + h + 0.25, z + 0.34, 0.12, 0.08, 2.15, 0.18, 0, 0);
  l.box('#f2b45c', x, y + h * 0.34, z + 0.81, w * 0.8, h * 0.45, 0.02);
  for (let i = -w * 0.4; i <= w * 0.4; i += 0.28) b.box(SUMI, x + i, y + h * 0.34, z + 0.84, 0.07, h * 0.48, 0.03);
}

// 白壁の蔵。腰はなまこ壁
function kura(b, x, y, z, h) {
  b.box('#e6dfd0', x, y + h / 2, z, 2.2, h, 1.6);
  b.box('#2c2e38', x, y + h * 0.18, z + 0.81, 2.22, h * 0.36, 0.02);
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) b.box('#d8d2c4', x + i * 0.45, y + h * 0.18, z + 0.83, 0.05, h * 0.44, 0.02, 0, 0, s * 0.75);
  b.box('#3a2a26', x, y + h * 0.68, z + 0.82, 0.6, 0.7, 0.04);
  for (const s of [-1, 1]) b.box('#383d4f', x + s * 0.62, y + h + 0.42, z, 1.5, 0.22, 2, 0, 0, -s * 0.48);
}
// 火の見櫓
function tower(b, x, y, z, h) {
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.stick(KOGE, [x + s * 0.8, y, z + q * 0.6], [x + s * 0.45, y + h, z + q * 0.35], 0.08);
  for (let k = 1.4; k < h; k += 1.4) b.box(KOGE, x, y + k, z + 0.5, 1.3, 0.1, 0.1);
  b.box('#5a3a2a', x, y + h, z, 1.3, 0.16, 1); b.cyl(KI2, x, y + h + 0.6, z, 0.2, 0.4, 10);
  b.cone('#2c2e38', x, y + h + 1.4, z, 1, 0.6, 4);
}

/* ---- 場面 ---- */
function street(kit, put) {
  const b = new Bag(), l = new Bag(), r = rng(11);
  // 通りの地面と、その下の町
  for (let x = -7; x < 17; x += 3.4) house(b, l, x, 7, -6.2 - r() * 0.6, 3.1, 2.4 + r() * 1.1);
  for (let x = -12; x < 20; x += 2.6) house(b, l, x, 5, -11 - r() * 2, 2.4, 2 + r() * 2.4);
  for (let x = -10; x < 16; x += 3.6) for (const z of [7, 11.5]) house(b, l, x + r(), z > 8 ? 1.6 : 3.8, z + r(), 3, 2.2 + r());
  const cols = [[KAKI, SHIRO], [MOEGI, SHIRO], [SHIRO, BENI], [AI, SHIRO], [MURA, KI]];
  for (let i = 0; i < 10; i++) { const [a, c] = cols[i % 5]; nobori(b, 0.8 + i * 1.35, 10, -3.35, a, c, 3 + (i % 3) * 0.5); }
  for (let x = 0.5; x < 15.5; x += 1.25) lantern(b, l, x, 11.25, 3.25, 0.8, x % 2.5 < 1.2 ? '#f08a3c' : '#e0503a');
  b.stick(KOGE, [0, 11.65, 3.25], [15.6, 11.65, 3.25], 0.04);
  for (const x of [0.2, 5, 10, 15.4]) b.stick(KOGE, [x, 8, 3.25], [x, 11.7, 3.25], 0.07);
  // 芝居小屋の木戸と櫓。低い口をくぐって花道へ
  for (const s of [-1, 1]) { b.box('#5a3624', 16, 11.2, s * 2.4, 0.7, 2.4, 1.6); for (let i = 0; i < 4; i++) b.box(SHIRO, 16.37, 11.2, s * 2.4 - 0.6 + i * 0.4, 0.04, 2.2, 0.06); }
  b.box(SUMI, 16, 12.55, 0, 0.5, 0.4, 6.6);
  b.box('#40465a', 15.9, 12.95, 0, 1.6, 0.2, 7.4);
  const yx = 15, yz = -5;
  b.box('#5a3624', yx, 11, yz, 2.6, 4, 2.6);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.stick(SHIRO, [yx + sx, 13, yz + sz], [yx + sx, 14.6, yz + sz], 0.08);
  b.box('#40465a', yx, 14.75, yz, 3.1, 0.22, 3.1); b.cone('#40465a', yx, 15.3, yz, 2, 0.9, 4, 0, YAW, 0);
  b.cyl(KI2, yx, 13.65, yz, 0.6, 0.9, 16, Math.PI / 2, 0, -YAW); b.cyl(SHIRO, yx + 0.33, 13.65, yz + 0.33, 0.56, 0.02, 16, Math.PI / 2, 0, -YAW);
  for (let i = 0; i < 6; i++) b.flat(i % 3 === 0 ? SUMI : i % 3 === 1 ? KAKI : MOEGI, [[0, 0], [0.45, 0], [0.45, 1.1], [0, 1.1]], yx - 1.4 + i * 0.47, 11.7, yz + 1.35, 0, 0.04);
  // 明けの空。紅のぼかしと、屋根の影
  for (let i = 0; i < 9; i++) b.flat(['#5a3f63', '#8a4f66', '#b96b62', '#e0915c'][3 - Math.min(3, i % 4)], arc(0, 0, 3.6, 0.7 + r() * 0.4, 0, TAU, 20), -8 + i * 3.1, 9.5 + (i % 4) * 0.75, -16 + i * 0.05, 0, 0);
  // 早起きの客と、屋根の猫
  for (let i = 0; i < 7; i++) person(b, 2.2 + i * 1.7, 9.2, -4.2 - (i % 2) * 0.4, [AI, MOEGI, KAKI, NEZU, MURA][i % 5], 1.1, r());
  const cat = new THREE.Group(), c = new Bag(); c.ball(SHIRO, 0, 0.22, 0, 0.34, 0.24, 0.24); c.ball(SHIRO, 0.3, 0.45, 0, 0.19); for (const s of [-1, 1]) c.cone(SHIRO, 0.3, 0.65, s * 0.1, 0.08, 0.16, 4); c.ball(KAKI, -0.1, 0.38, 0.05, 0.18, 0.12, 0.18);
  const tail = new Bag(); tail.stick(KAKI, [0, 0, 0], [-0.3, 0.4, 0], 0.06);
  cat.add(c.mesh()); const tm = tail.mesh(); tm.position.set(-0.3, 0.2, 0); cat.add(tm); cat.position.set(6.6, 10.45, -5.2); put(cat);
  kit.anim.push((t) => { tm.rotation.x = Math.sin(t * 2.2) * 0.6; });
  put(b.mesh()); put(l.mesh(glow()));
}

function seats(kit, put) {
  const b = new Bag(), l = new Bag(), r = rng(23), Y = 7.8, robes = [AI, MOEGI, KAKI, NEZU, MURA, '#a8452f', AI2, '#c9a24e'];
  const cheer = [new Bag(), new Bag(), new Bag()];
  // 枡席。木の仕切りの中に小さなお客
  for (let x = 17; x < 51; x += 2.2) for (const z0 of [2, 4.2, 6.4, -4.2, -6.4, -8.6]) {
    if (z0 < 0 && x > 33 && x < 51) continue;
    b.box(z0 > 0 ? '#7a3a2a' : '#63422c', x + 1.1, Y - 0.15, z0 + 1.1, 2.16, 0.2, 2.16);
    b.box(HINOKI, x + 1.1, Y + 0.12, z0, 2.2, 0.16, 0.1); b.box(HINOKI, x, Y + 0.12, z0 + 1.1, 0.1, 0.16, 2.2);
    for (let i = 0; i < 3; i++) {
      const px = x + 0.45 + (i % 2) * 1.1 + r() * 0.25, pz = z0 + 0.45 + (i > 1 ? 1.1 : 0) + r() * 0.3, up = r() < 0.18;
      person(up ? cheer[(r() * 3) | 0] : b, px, Y, pz, robes[(r() * robes.length) | 0], (z0 > 0 && z0 < 6 ? 1.3 : 0.88) + r() * 0.12, (r() - 0.5) * 2 + (r() < 0.2 ? 3.1 : 0), up);
    }
    if (r() < 0.25) { b.box('#c9a24e', x + 1.2, Y + 0.14, z0 + 1.2, 0.5, 0.1, 0.5); b.ball(SHIRO, x + 1.2, Y + 0.27, z0 + 1.2, 0.13); }
  }
  cheer.forEach((c, i) => { const m = c.mesh(); put(m); kit.anim.push((t) => { m.position.y = Math.max(0, Math.sin(t * 3.1 + i * 2.1)) * 0.22; }); });
  // 花道の下の柱と、縁の板
  for (let x = 18; x < 50; x += 4) for (const s of [-1, 1]) b.stick(KOGE, [x, Y, s * 1.25], [x, 9.55, s * 1.25], 0.13);
  for (const s of [-1, 1]) b.box(SUMI, 33, 9.45, s * 1.36, 34, 0.28, 0.1);
  // 二階の桟敷と提灯の列
  for (let x = 17; x < 52; x += 3) {
    if (x > 33 && x < 49) continue;
    b.box('#5a3624', x + 1.5, 9.4, -11.6, 3, 0.25, 1.8); b.box(BENI, x + 1.5, 9.85, -10.75, 3, 0.55, 0.1); b.stick(KOGE, [x, 7.6, -10.8], [x, 12.6, -10.8], 0.12);
    for (let i = 0; i < 3; i++) person(b, x + 0.6 + i * 0.9, 9.55, -11.4, robes[(r() * robes.length) | 0], 0.95, r());
    lantern(b, l, x + 1.5, 11.6, -10.6, 1.1);
  }
  // 七三の踊り場を照らすろうそく（面明かり）
  for (const x of [28.6, 35.4]) for (const z of [-1.9, 1.9]) { b.stick(KOGE, [x, 8, z], [x, 10.3, z], 0.05); b.box(KOGE, x, 10.32, z, 0.34, 0.05, 0.34); b.cyl(SHIRO, x, 10.48, z, 0.06, 0.28, 8); l.cone('#ffd25a', x, 10.75, z, 0.09, 0.3, 8); }
  put(b.mesh()); put(l.mesh(glow()));
  // 主役の大首。雲母の黒地の前で見得
  const back = kira(12, 11); back.position.set(45.2, 11.6, -9.2); put(back);
  const frame = new Bag(); for (const s of [-1, 1]) frame.box(SUMI, s * 6.05, 0, 0.05, 0.3, 11.3, 0.2); frame.box(SUMI, 0, 5.6, 0.05, 12.4, 0.3, 0.2);
  back.add(frame.mesh());
  const star = actor(0, 8.8); star.position.set(44, 11.7, -5.8); put(star);
  star.step = { x: -2.9, y: 0.2, z: 4.2 };
  kit.anim.push((t, w) => { const x = w.ball.x, k = smooth(33, 35.5, x) * (1 - smooth(46, 48, x)); star.pose(k); });
}

// 回り舞台の大道具。3つの世界を1つずつ板と布で作る
function worlds() {
  const snow = new Bag(), sakura = new Bag(), sea = new Bag(), r = rng(31);
  const zig = (x0, x1, y, amp, n) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y + (i % 2 ? amp : 0)]);
  // 雪の山
  snow.flat('#1f2c52', [[-6, 0], [6, 0], [6, 6.2], [-6, 6.2]], 0, 0, -0.5, 0, 0.14);
  for (const [x, w, h, z] of [[-2.6, 3.4, 4.4, -0.3], [2.4, 3.8, 5.6, -0.35]]) {
    snow.flat(SHIRO, [[-w, 0], [-w * 0.45, h * 0.6], [0, h], [w * 0.4, h * 0.68], [w, 0]], x, 0, z);
    snow.flat('#a9c0d8', [[0, h], [w * 0.4, h * 0.68], [w, 0], [w * 0.2, 0], [w * 0.3, h * 0.3], [0, h * 0.55], [w * 0.1, h * 0.75]], x, 0, z + 0.02, 0, 0);
  }
  for (let i = 0; i < 5; i++) { const x = -4.6 + i * 2.3, h = 1.6 + r(); snow.flat('#2f5a4a', [[-0.7, 0.2], [0, h], [0.7, 0.2]], x, 0, 0.1); snow.flat(SHIRO, [[-0.35, h * 0.56], [0, h], [0.35, h * 0.56], [0, h * 0.68]], x, 0, 0.14, 0, 0); }
  snow.flat(SHIRO, [[-6, 0], [6, 0], ...zig(6, -6, 0.6, 0.35, 10)], 0, 0, 0.4);
  // 桜の川
  sakura.flat('#e7c56a', [[-6, 0], [6, 0], [6, 6.2], [-6, 6.2]], 0, 0, -0.5, 0, 0.14);
  for (const [x, y] of [[-3.8, 4], [0, 4.8], [3.8, 3.8]]) {
    sakura.stick(KOGE, [x, 0, -0.3], [x + 0.3, y - 0.5, -0.3], 0.2);
    for (let i = 0; i < 6; i++) sakura.flat(i % 2 ? MOMO : '#f7d8d4', Array.from({ length: 20 }, (_, j) => { const a = j / 20 * TAU, q = j % 4 ? 1 : 0.78; return [Math.cos(a) * q * (1 + r() * 0.1), Math.sin(a) * q * 0.75]; }), x + (i % 3 - 1) * 0.95, y + (i > 2 ? 0.7 : 0), -0.25 + i * 0.02, 0, 0.05);
  }
  [[AI, 1.9, -0.1], [AI2, 1.35, 0.15], [AI, 0.8, 0.4]].forEach(([c, y, z], k) => { sakura.flat(c, [[-6, 0], [6, 0], ...Array.from({ length: 41 }, (_, i) => [6 - i * 0.3, y + Math.sin(i * 0.8 + k * 2) * 0.2])], 0, 0, z, 0, 0.07); for (let i = 0; i < 6; i++) sakura.flat(SHIRO, arc(0, 0, 0.55, 0.22, 0.3, 2.8, 8).concat(arc(0, -0.08, 0.45, 0.16, 2.8, 0.3, 8)), -5 + i * 2 + k * 0.6, y - 0.45, z + 0.03, 0, 0); });
  // 嵐の海
  sea.flat('#2b2a3c', [[-6, 0], [6, 0], [6, 6.2], [-6, 6.2]], 0, 0, -0.5, 0, 0.14);
  for (let i = 0; i < 4; i++) sea.flat('#55566e', arc(0, 0, 1.9, 0.6, 0, TAU, 18), -4.2 + i * 2.8, 5.4 - (i % 2) * 0.4, -0.4 + i * 0.01, 0, 0.05);
  sea.flat(KI, [[0.4, 3], [-0.5, 1.2], [0.1, 1.3], [-0.6, -0.4], [0.9, 1.7], [0.25, 1.65], [1.1, 3]], 1.4, 2.4, -0.3, 0, 0.07);
  const wave = (x, y, z, k, c) => {
    sea.flat(c, [[-2.2, 0], [-1.3, 1.1], [-0.5, 2.1], [0.6, 2.5], [1.5, 2.15], [1.75, 1.5], [1.3, 1.7], [0.75, 1.75], [0.4, 1.25], [0.6, 0.55], [2, 0]].map(([a, b]) => [a * k, b * k]), x, y, z);
    for (const [a, b] of [[0.7, 2.42], [1.25, 2.28], [1.66, 1.92], [1.75, 1.45]]) sea.flat(SHIRO, arc(0, 0, 0.2 * k, 0.2 * k, 0, TAU, 10), x + a * k, y + b * k, z + 0.03, 0, 0.04);
    sea.flat(SHIRO, [[-1.25, 1.02], [-0.5, 1.9], [0.6, 2.32], [1.35, 2.05], [0.5, 2.05], [-0.3, 1.66]].map(([a, b]) => [a * k, b * k]), x, y, z + 0.02, 0, 0);
  };
  wave(-2.6, 0.6, -0.2, 1.5, '#1f3a66'); wave(2.8, 0.2, 0, 1.2, AI);
  sea.flat('#16294a', [[-6, 0], [6, 0], ...zig(6, -6, 0.7, 0.55, 12)], 0, 0, 0.4);
  return [snow.mesh(), sakura.mesh(), sea.mesh()];
}
const BON = 6.5;
// 今どの世界が正面か。6.5 秒ごとに1つ回る
const turnOf = (s) => { const t = s + 13.6; return Math.floor(t / BON) + smooth(0.72, 1, (t % BON) / BON); };
function bon(kit, put) {
  const C = [62, 12.6, 0], R = 6.7, BACK = 4.25;
  const set = worlds().map((m, i) => { const g = new THREE.Group(); g.add(m); put(g); return g; });
  kit.anim.push((t, w) => {
    const q = turnOf(w.t);
    set.forEach((g, i) => {
      let d = ((i - q) % 3 + 4.5) % 3 - 1.5;
      const a = BACK + d * TAU / 5, k = 1 - smooth(0.25, 0.95, Math.abs(d));
      g.visible = k > 0.02;
      g.position.set(C[0] + Math.cos(a) * R, C[1] - 1.5, C[2] + Math.sin(a) * R);
      g.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); g.scale.set((0.55 + 0.45 * k) * 0.95, Math.max(0.02, k) * 0.95, 1);
    });
  });
  // 紙の雪、花びら、しぶき
  const N = 150, r = rng(41), seed = Array.from({ length: N }, () => [r() * 16 - 8, r() * 7, r() * 12 - 8, r() * TAU]);
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), toon({ side: THREE.DoubleSide }), N); im.userData.fx = true; im.frustumCulled = false; put(im);
  const o = new THREE.Object3D(), cols = [new THREE.Color(SHIRO), new THREE.Color(MOMO), new THREE.Color('#bcd8ea')];
  for (let i = 0; i < N; i++) im.setColorAt(i, cols[0]);
  let shown = -1;
  kit.anim.push((t, w) => {
    const k = ((Math.round(turnOf(w.t)) % 3) + 3) % 3;
    if (k !== shown) { shown = k; for (let i = 0; i < N; i++) im.setColorAt(i, cols[k]); im.instanceColor.needsUpdate = true; }
    const fall = k === 2 ? 5 : k === 1 ? 0.8 : 1.1;
    seed.forEach(([x, y, z, a], i) => {
      o.position.set(C[0] + x + Math.sin(t * 1.3 + a) * 0.4 - (k === 2 ? (t * 2) % 3 : 0), C[1] + 0.2 + (y - t * fall % 7 + 7) % 7, C[2] + z);
      o.rotation.set(t * 2 + a, a, t + a); o.scale.set(k === 2 ? 0.4 : 1, k === 2 ? 2 : 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  });
  // 盆の外の床の円と、舞台の縁の幕
  const b = new Bag();
  b.add(prim('bonring', () => new THREE.RingGeometry(5.65, 6.1, 80)), SUMI, C[0], 12.595, 0, -Math.PI / 2);
  for (let i = 0; i < 36; i++) { const x = 53.25 + i * 0.5; b.box([SUMI, KAKI, MOEGI][i % 3], x, 11.6, 7.06, 0.5, 1.8, 0.08); }
  put(b.mesh());
}

// 張りぼての顔が3つ。寄り目になったら風
// 緋毛氈の雛壇に長唄の連中
function hayashi(b, x0, x1) {
  for (let x = x0; x < x1; x += 3) for (let k = 0; k < 2; k++) {
    const y = 9.4 - k * 1.2, z = 5 + k * 1.8;
    b.box('#b02c24', x + 1.5, y - 0.6, z, 2.96, 1.2, 1.7); b.box(SHIRO, x + 1.5, y - 0.1, z + 0.86, 2.96, 0.08, 0.02);
    for (let i = 0; i < 2; i++) {
      const px = x + 0.7 + i * 1.5;
      person(b, px, y, z, k ? '#2b2a36' : AI, 1.35, 0);
      if (k) { b.stick(KI2, [px - 0.3, y + 0.35, z + 0.3], [px + 0.55, y + 1.05, z + 0.05], 0.04); b.box(SHIRO, px - 0.15, y + 0.42, z + 0.3, 0.34, 0.34, 0.12, 0, 0, 0.7); }
      else { b.cyl(KI, px + 0.32, y + 0.62, z + 0.18, 0.2, 0.3, 10, 0, 0, 0.5); b.cyl(SHIRO, px + 0.4, y + 0.76, z + 0.18, 0.2, 0.03, 10, 0, 0, 0.5); }
    }
  }
}
function faces(kit, put) {
  const K = globalThis.KabukiStage;
  const b = new Bag(), l = new Bag();
  const lines = tx('tsuke', 1024, (g, s, r) => {
    const c = s / 2;
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + r() * 0.05, q = 190 + r() * 180, d = 0.006 + r() * 0.016; g.fillStyle = i % 4 ? 'rgba(255,248,228,.92)' : SUMI; g.beginPath(); g.moveTo(c + Math.cos(a) * q, c + Math.sin(a) * q); g.lineTo(c + Math.cos(a - d) * s, c + Math.sin(a - d) * s); g.lineTo(c + Math.cos(a + d) * s, c + Math.sin(a + d) * s); g.fill(); }
  });
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(54, 40), toon({ color: BENI, side: THREE.DoubleSide }));
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), toon({ map: lines, alphaTest: 0.4, side: THREE.DoubleSide })); rays.position.z = 0.1;
  wash.add(rays); wash.rotation.order = 'YXZ'; wash.rotation.set(-0.42, YAW, 0); wash.userData.fx = true; put(wash);
  const tones = ['#c8342c', '#e2a52c', '#2a58a0'];
  kit.anim.push((t, w) => {
    const i = K.FACES.findIndex((f) => w.ball.x > f.x - 3.5 && w.ball.x < f.x + 2.5), f = K.FACES[i], on = i >= 0 && w.ball.y > 11;
    wash.visible = on; if (!on) return;
    wash.material.color.set(tones[i]); wash.position.set(f.x - 1.6, 9.5, -10); rays.position.set(2.6, 6.2, 0.1); rays.scale.setScalar(1 + Math.sin(t * 40) * 0.015);
  });
  K.FACES.forEach((f, i) => {
    const a = actor(i + 1, 7.4); a.position.set(f.x + 2.8, 14.2, -7); put(a);
    b.stick(KOGE, [f.x + 2.2, 8, -7.6], [f.x + 2.2, 11, -7.6], 0.14); b.box(KI2, f.x + 2.6, 10.6, -6.8, 2.6, 0.3, 1.2);
    // 風の帯。道の上を手前へ流れる
    const streak = new Bag();
    for (let j = 0; j < 9; j++) streak.flat(j % 3 ? SHIRO : '#bcd8ea', [[0, 0], [0.07, 0.04], [0.16, 1.5], [0.07, 1.55]], 0, 0, 0, 0, 0);
    const parts = streak.list.map((g) => { const m = new THREE.Mesh(g, flat()); m.userData.fx = true; put(m); return m; });
    kit.anim.push((t, w) => {
      const tell = K.gust(w.t + 0.7, f.ph), blow = K.gust(w.t, f.ph);
      const k = Math.max(tell, blow, w.ball.x > f.x - 3.5 && w.ball.x < f.x + 2.5 ? 1 : 0); a.pose(k); a.position.z = -7 + blow * 0.4; a.scale.setScalar(k > 0.6 ? 1.07 : 0.9);
      parts.forEach((m, j) => {
        const u = (t * 1.5 + j * 0.23) % 1;
        m.visible = blow > 0.05; m.rotation.set(-Math.PI / 2 + 0.001, 0, Math.PI);
        m.position.set(f.x - 2 + (j % 5) + Math.sin(j * 7) * 0.3, 13 + (j % 3) * 0.35, -3.6 + u * 6); m.rotation.set(Math.PI / 2, 0, 0); m.scale.set(1, blow * (0.5 + 0.5 * Math.sin(u * Math.PI)), 1);
      });
    });
  });
  for (let x = 72; x < 94; x += 2.4) { lantern(b, l, x, 14.1, 3.4, 0.75); b.stick(KOGE, [x, 9, 3.4], [x, 14.4, 3.4], 0.06); }
  for (let i = 0; i < 44; i++) b.box([SUMI, KAKI, MOEGI][i % 3], 71.25 + i * 0.5, 11.6, 3.08, 0.5, 1.8, 0.08);
  hayashi(b, 71, 92);
  put(b.mesh()); put(l.mesh(glow()));
}

function gearShape(b, c, r, teeth, x, y, z, th) {
  const pts = [];
  for (let i = 0; i < teeth; i++) for (const [d, q] of [[0, r], [0.18, r + 0.32], [0.48, r + 0.32], [0.66, r]]) { const a = (i + d) / teeth * TAU; pts.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: th, bevelEnabled: false });
  return b.add(g, c, x, y, z, Math.PI / 2, 0, 0);
}
function shishi() {
  const head = new Bag(), low = new Bag(), r = rng(7);
  // 白い毛。外へ向かって長く垂れる
  for (let i = 0; i < 26; i++) {
    const a = -0.6 + i / 25 * (Math.PI + 1.2), c = Math.cos(a), q = Math.sin(a), n = 1.9 + r() * 0.5;
    head.stick(i % 3 ? SHIRO : '#d9d2c4', [c * 0.9, q * 0.8, -0.15], [c * n, q * n * 0.7 - 0.5 - r() * 0.4, -0.25], 0.1);
  }
  head.flat(BENI, [[-1.1, -0.2], [-1.2, 0.6], [-0.7, 1.1], [0.7, 1.1], [1.2, 0.6], [1.1, -0.2]], 0, 0, 0.1, 0, 0.12);
  head.flat(KI, [[-0.8, 0.8], [-0.35, 1.45], [0, 1.05], [0.35, 1.45], [0.8, 0.8]], 0, 0, 0.13, 0, 0.08);
  for (const s of [-1, 1]) {
    head.flat(KI, arc(s * 0.52, 0.4, 0.36, 0.3, 0, TAU, 18), 0, 0, 0.16, 0, 0.09);
    head.flat(SUMI, arc(s * 0.44, 0.38, 0.14, 0.14, 0, TAU, 12), 0, 0, 0.2, 0, 0);
    head.stick(SUMI, [s * 0.12, 0.68, 0.22], [s * 0.95, 0.94, 0.22], 0.09);
  }
  head.ball(KI, 0, 0.06, 0.25, 0.3, 0.2, 0.18);
  head.box(SHIRO, 0, -0.26, 0.18, 1.7, 0.22, 0.14); for (let x = -0.6; x < 0.7; x += 0.3) head.box(SUMI, x, -0.26, 0.26, 0.03, 0.22, 0.02);
  low.box(SHIRO, 0, -0.58, 0.18, 1.6, 0.2, 0.14); for (let x = -0.6; x < 0.7; x += 0.3) low.box(SUMI, x, -0.58, 0.26, 0.03, 0.2, 0.02);
  low.flat(BENI, [[-1, -0.64], [1, -0.64], [0.6, -1.15], [-0.6, -1.15]], 0, 0, 0.14, 0, 0.11);
  const g = new THREE.Group(), jaw = new THREE.Group(), inner = new THREE.Group();
  jaw.add(low.mesh()); inner.add(head.mesh(), jaw); g.add(inner); g.rotation.order = 'YXZ'; inner.rotation.y = YAW;
  return { g, jaw };
}
function under(kit, put) {
  const b = new Bag(), l = new Bag(), r = rng(53);
  // 板壁と太い梁
  for (let x = 96; x < 125; x += 0.9) b.box(r() < 0.5 ? '#3c281b' : '#4a3222', x, 9.5, -10 - r() * 0.15, 0.85, 7 + r() * 0.3, 0.3);
  for (let x = 98; x < 125; x += 5) { b.box('#2a1a11', x, 10, -9.6, 0.5, 8, 0.5); b.stick('#2a1a11', [x, 11, -9.5], [x + 2.4, 13.2, -9.5], 0.16); }
  b.box('#2a1a11', 110, 13.3, -9.5, 29, 0.55, 0.55);
  // 床の下の闇へ下りる柱
  for (let x = 105; x < 123; x += 4) for (const z of [-6.6, 2.6]) b.box(KOGE, x, 4.6, z, 0.45, 6.4, 0.45);
  const candle = (x, y, z) => { b.cyl(KOGE, x, y + 0.03, z, 0.26, 0.06, 10); b.cyl(SHIRO, x, y + 0.36, z, 0.09, 0.62, 8); l.cone('#ffd25a', x, y + 0.9, z, 0.13, 0.42, 8); l.add(prim('halo', () => new THREE.RingGeometry(0.55, 0.62, 28)), '#8a5a22', x, y + 0.9, z, 0, YAW, 0); };
  for (const [x, z] of [[104.6, -6.4], [110, -6.6], [116, -6.6], [121.4, -6.4], [104.6, 2.4], [112, 2.5]]) candle(x, 7.98, z);
  // 綱
  for (let i = 0; i < 9; i++) { const x = 100 + i * 3 + r(); b.stick('#c2a069', [x, 13.2, -9], [x + (r() - 0.5), 7.6 + r() * 2, -8.4 + r()], 0.05); b.cyl(KI2, x, 13, -9, 0.35, 0.2, 10, Math.PI / 2, 0, 0); }
  // 仕舞ってある大道具。紙の月、松、波の板、長持
  for (const [x, z] of [[100, 6.5], [112, 8], [121, 6]]) { b.box(AI, x, 4.6, z, 3.4, 1.6, 1.7); b.box(SHIRO, x, 4.6, z + 0.87, 3.4, 0.14, 0.02); for (const s of [-1, 1]) b.box(KI, x + s * 1.2, 4.6, z + 0.88, 0.14, 1.62, 0.02); }
  b.flat(SHIRO, arc(0, 0, 1.3, 1.3, 0, TAU, 28), 99.4, 11.2, -9.3, YAW, 0.1); b.flat(KI, arc(0, 0, 0.95, 0.95, 0, TAU, 24), 99.4, 11.2, -9.27, YAW, 0);
  // 壁に掛けた獅子頭。ときどき口を鳴らして毛を振る
  [[108.4, 10.4, 1.15, 0], [121.8, 9.9, 0.95, 2.4]].forEach(([x, y, k, ph]) => {
    const { g, jaw } = shishi(); g.position.set(x, y, -8.6); g.scale.setScalar(k); put(g);
    kit.anim.push((t) => { const a = Math.max(0, Math.sin(t * 0.9 + ph)) ** 6; jaw.position.y = -a * Math.abs(Math.sin(t * 16)) * 0.34; g.rotation.z = a * Math.sin(t * 7) * 0.22; });
  });
  for (const x of [97, 113]) { const w = []; for (let i = 0; i <= 12; i++) w.push([4 - i * 0.66, 1.2 + (i % 2) * 0.6]); b.flat(AI2, [[-3.9, 0], [4, 0], ...w], x + 2, 3, 8.5, 0, 0.1); }
  // 奈落の底。石敷きに樽と太鼓と提灯
  for (let x = 90; x < 124; x += 2) for (let z = -9; z < 22; z += 2) b.box(['#5a3420', '#6c4026', '#4a2a1c'][Math.floor(r() * 3)], x + (z % 4 ? 1 : 0), 0.6 + r() * 0.2, z, 1.9, 0.5, 1.9);
  for (const [x, z] of [[99, 13], [101, 12.4], [100, 12.7, 1], [116, 14], [118, 13.2]]) { const y = z === 12.7 ? 3 : 1.9; b.cyl(KI2, x, y, z, 0.8, 1.5, 12); for (const d of [-0.5, 0.5]) b.cyl(SUMI, x, y + d, z, 0.83, 0.12, 12); b.cyl(HINOKI, x, y + 0.77, z, 0.72, 0.05, 12); }
  for (const [x, z] of [[108, 15], [122, 11]]) { b.cyl(BENI, x, 2.3, z, 1.3, 1.6, 14, Math.PI / 2, 0, YAW); for (const d of [-0.85, 0.85]) b.cyl(SHIRO, x - d * 0.7, 2.3, z + d * 0.7, 1.15, 0.08, 14, Math.PI / 2, 0, YAW); }
  for (const [x, z] of [[104, 17], [105.2, 16.2], [113, 12], [96, 9]]) lantern(b, l, x, 2.4, z, 1.2);
  for (let x = 96; x < 126; x += 2.4) b.stick('#2a1a11', [x, 2.6, 9.6], [x + 2.4, 2.6 + (x % 4.8 < 2 ? 1.4 : 0), 9.6], 0.14);
  put(b.mesh()); put(l.mesh(glow()));
  // ろうそくの明かりの輪
  const halo = tx('halo', 256, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,190,90,.55)'); q.addColorStop(0.55, 'rgba(255,150,60,.22)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const hm = toon({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pools = [[105.2, -5.6], [110, -5.8], [116, -5.8], [121, -5.6], [105.2, 1.8], [112, 1.8]].map(([x, z]) => new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2).translate(x, 8.02, z));
  const pm = new THREE.Mesh(mergeGeometries(pools), hm); pm.userData.fx = true; put(pm);
  kit.anim.push((t) => { hm.opacity = 0.85 + Math.sin(t * 9) * 0.07 + Math.sin(t * 23) * 0.05; });
  // 壁の大歯車
  for (const [x, y, rr, sp] of [[104, 11, 1.6, 0.4], [112.5, 10.3, 2.4, -0.27], [118.5, 11.4, 1.3, 0.5]]) {
    const g = new Bag(); gearShape(g, '#8a5c36', rr, Math.round(rr * 8), 0, 0, 0, 0.3);
    for (let i = 0; i < 4; i++) g.box('#5a3a22', 0, -0.17, 0, rr * 1.8, 0.1, 0.22, 0, i * Math.PI / 4, 0);
    const m = g.mesh(), h = new THREE.Group(); h.add(m); m.rotation.x = -Math.PI / 2; h.position.set(x, y, -9.2); put(h); kit.anim.push((t) => { h.rotation.z = t * sp; });
  }
  // 下からの灯り。壁を照らし、歯車の影を大きく映す
  const up = tx('up', 256, (g, s) => { const q = g.createRadialGradient(s / 2, s, 8, s / 2, s, s); q.addColorStop(0, 'rgba(255,224,140,1)'); q.addColorStop(0.55, 'rgba(240,142,52,.85)'); q.addColorStop(1, 'rgba(170,70,30,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const um = new THREE.Mesh(mergeGeometries([101, 111, 120].map((x) => new THREE.PlaneGeometry(13, 14).translate(x, 8, -9.75))), toon({ map: up, transparent: true, depthWrite: false, opacity: 0.95 })); um.userData.fx = true; put(um);
  const shade = toon({ color: '#2a0e06', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const wheel = (rr, color) => {
    const g = new Bag(); gearShape(g, color, rr, Math.round(rr * 7), 0, 0, 0, 0.36);
    for (let i = 0; i < 4; i++) g.box('#3e2616', 0, -0.38, 0, rr * 1.8, 0.08, 0.3, 0, i * Math.PI / 4, 0);
    g.cyl(KI, 0, -0.42, 0, rr * 0.18, 0.16, 10);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.box(HINOKI, Math.cos(a) * rr * 0.82, -0.4, Math.sin(a) * rr * 0.82, rr * 0.19, 0.04, 0.1, 0, -a + Math.PI / 2, 0); }
    return g;
  };
  // 影は壁の上、実物は奥と手前（床より下）の2層
  [[102.5, 10.6, 2.9, 0.22], [110, 9, 3.7, -0.18], [118, 11.2, 2.6, 0.3]].forEach(([x, y, rr, sp]) => {
    const geo = wheel(rr, SUMI).mesh(shade); geo.userData.fx = true; const h = new THREE.Group(); h.add(geo); geo.rotation.x = -Math.PI / 2; h.position.set(x, y, -9.62); h.scale.set(1, 1, 0.02); put(h); kit.anim.push((t) => { h.rotation.z = -t * sp; });
  });
  [[100.6, 7.6, -7.9, 2.2, -0.35], [115.6, 8.4, -8.2, 2.1, 0.33], [106, 5.2, 5.6, 2.5, 0.25], [110.8, 4.4, 6.4, 1.7, -0.38], [119.6, 5.4, 5.2, 2.3, -0.24], [99, 7, 2, 1.8, 0.4], [112.5, 7.2, 8.8, 2.8, 0.2], [107.6, 6.4, 8.4, 1.7, -0.33], [118.6, 7.4, 8.2, 2, -0.3]].forEach(([x, y, z, rr, sp]) => {
    const m = wheel(rr, z > 0 ? '#c08a4e' : '#a97440').mesh(), h = new THREE.Group(), o = new THREE.Group(); h.add(m); m.rotation.x = -Math.PI / 2; o.add(h); o.position.set(x, y, z); o.rotation.y = z > 0 ? YAW * 0.7 : 0; put(o); kit.anim.push((t) => { h.rotation.z = t * sp; });
    b.stick('#4a3020', [x, 0.8, z - 0.5], [x, y, z - 0.5], 0.2);
  });
  // 手前の綱と滑車
  for (const [x, z] of [[103, 4.2], [112.6, 4.6], [116.8, 4], [122.6, 3.8]]) {
    b.cyl('#c99a5c', x, 7, z, 0.6, 0.24, 14, Math.PI / 2, 0, -YAW); b.cyl(SUMI, x, 7, z, 0.16, 0.34, 8, Math.PI / 2, 0, -YAW);
    for (const s of [-1, 1]) b.stick('#e0c084', [x + s * 0.4, 7, z - s * 0.4], [x + s * 1.3, 1, z - s * 1.3], 0.09);
    b.stick('#4a3020', [x, 7.6, z], [x, 7.6, z - 1.2], 0.12);
  }
  // 黒衣が手を振る。ねずみが小さな歯車を回す
  const k = new Bag(); k.add(CYL(8, 0.5), SUMI, 0, 0.55, 0, 0, 0, 0, 0.45, 1.1, 0.35); k.ball('#221c28', 0, 1.3, 0, 0.24); k.box('#3a3044', 0.14, 1.3, 0.14, 0.26, 0.3, 0.06, 0, YAW, 0);
  const arm = new Bag(); arm.stick(SUMI, [0, 0, 0], [0.5, 0.45, -0.4], 0.09); arm.ball(HADA, 0.55, 0.5, -0.44, 0.1);
  const kg = new THREE.Group(), am = arm.mesh(); am.position.set(0.2, 0.9, -0.2); kg.add(k.mesh(), am); kg.position.set(107.5, 7.98, -6.2); put(kg);
  kit.anim.push((t) => { am.rotation.z = Math.sin(t * 6) * 0.45; });
  const gr = new Bag(); gearShape(gr, KI2, 0.45, 8, 0, 0, 0, 0.12); const gm = gr.mesh(); gm.position.set(119.2, 8.15, 1.9); put(gm);
  const mo = new Bag(); mo.ball('#d8d2cc', 0, 0.2, 0, 0.22, 0.16, 0.16); mo.ball('#d8d2cc', 0.2, 0.3, 0, 0.11); for (const s of [-1, 1]) mo.ball(MOMO, 0.2, 0.43, s * 0.08, 0.06); mo.stick(MOMO, [-0.18, 0.18, 0], [-0.5, 0.1, 0.15], 0.02);
  const mm = mo.mesh(); put(mm); kit.anim.push((t) => { gm.rotation.y = t * 1.6; mm.position.set(119.2 + Math.cos(t * 1.6) * 0.75, 8, 1.9 - Math.sin(t * 1.6) * 0.75); mm.rotation.y = t * 1.6 + Math.PI / 2; });
}

function roof(kit, put) {
  const b = new Bag(), l = new Bag(), r = rng(61);
  // 夜明けの空
  const dawn = tx('dawn', 1024, (g, s, r) => {
    const q = g.createLinearGradient(0, 0, 0, s); [[0, '#1b2452'], [0.3, '#48508c'], [0.46, '#c97b8c'], [0.58, '#f39a55'], [0.68, '#f8c76a'], [0.8, '#b8685c'], [1, '#4a2f4c']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) { const x = r() * s, y = s * (0.3 + r() * 0.42), w = 40 + r() * 130; g.fillStyle = ['#f6d9a8', '#e7a08c', '#8d6a9c'][i % 3]; g.beginPath(); g.roundRect(x - w / 2, y, w, 9 + r() * 7, 9); g.roundRect(x - w * 0.2, y + 10, w * 0.8, 9, 9); g.fill(); }
    for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,250,230,${r()})`; g.fillRect(r() * s, r() * s * 0.3, 3, 3); }
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(110, 60), toon({ map: dawn })); sky.position.set(132, 6, -25); sky.userData.fx = true; put(sky);
  const town = [], rest = put;
  // 眼下の町。奥へ何段も重ねる
  const far = new Bag();
  for (let row = 0; row < 4; row++) for (let x = 106 + row; x < 168; x += 2.6) {
    const y = [15.4, 14.8, 13.8, 12.8][row] + r() * 1.2, z = -10.5 - row * 3.2 - r(), h = 2.2 + r() * 1.8, roofc = ['#2f3552', '#3c4266', '#554a6e', '#6d5474'][row], wall = ['#e8dcc4', '#c9b3a4', '#a98e98', '#8c7290'][row];
    far.box(wall, x, y + h / 2, z, 2.2, h, 1.4);
    for (const s of [-1, 1]) far.box(roofc, x, y + h + 0.32, z + s * 0.56, 2.6, 0.18, 1.35, s * 0.5, 0, 0);
    far.box(SUMI, x, y + h + 0.66, z, 2.7, 0.16, 0.24);
    if (row < 2) far.box('#f4b255', x - 0.3, y + h * 0.5, z + 0.72, 0.8, 0.5, 0.02);
    if ((x * 3 | 0) % 11 === 0 && row) tower(far, x, y + h, z, 3.5);
  }
  for (let row = 0; row < 5; row++) for (let x = 108 + (row % 2) * 1.6; x < 162; x += 3.4) {
    const y = [13, 11, 9, 7, 5][row] + r() * 1.4, z = 8.5 + row * 3.8 + r(), h = 1.7 + r() * 1.3;
    if (((x * 2) | 0) % 7 === 0) { kura(far, x, y, z, h + 0.6); nobori(far, x + 1.9, y, z, [KAKI, AI, MOEGI][row % 3], SHIRO, 4); } else {
      far.box(['#f0e4c8', '#d8c0a8', '#c4a898'][row % 3], x, y + h / 2, z, 2.6, h, 2);
      for (const s of [-1, 1]) far.box(['#3a4468', '#4a5478', '#5a4a6c'][(row + (x | 0)) % 3], x, y + h + 0.45, z + s * 0.75, 3, 0.2, 1.85, s * 0.52, 0, 0);
      far.box(SHIRO, x, y + h + 0.93, z, 3.1, 0.16, 0.24); far.box('#f4b255', x - 0.4, y + h * 0.5, z + 1.02, 0.9, 0.7, 0.02);
    }
  }
  l.flat('#ffe08a', arc(0, 0, 3.2, 3.2, 0, TAU, 40), 134, 8.5, -23.5, YAW, 0);
  // 芝居小屋の屋根。瓦の筋と棟、鬼瓦、手前の軒と白壁
  for (const [x0, x1, z0, z1, y] of [[126, 133, -5, 1, 19], [134, 145, -7, 3, 21.4]]) {
    for (let x = x0 + 0.4; x < x1; x += 0.8) far.cyl('#737c98', x, y + 0.012, (z0 + z1) / 2, 0.1, z1 - z0, 6, Math.PI / 2, 0, 0);
    far.box('#20222e', (x0 + x1) / 2, y + 0.42, z0 - 0.2, x1 - x0 + 0.5, 0.5, 0.42); far.box(SHIRO, (x0 + x1) / 2, y + 0.42, z0 + 0.02, x1 - x0 + 0.5, 0.1, 0.02);
    for (const x of [x0, x1]) { far.cyl('#20222e', x, y + 0.85, z0 - 0.2, 0.5, 0.3, 10, Math.PI / 2, 0, -YAW); far.cyl(KI, x, y + 0.85, z0 - 0.02, 0.18, 0.06, 8, Math.PI / 2, 0, 0); }
    // 軒の斜面
    far.box('#40465a', (x0 + x1) / 2, y - 0.95, z1 + 1.15, x1 - x0, 0.2, 2.8, 0.6, 0, 0);
    for (let x = x0 + 0.4; x < x1; x += 0.8) { far.box('#8d97b4', x, y - 0.83, z1 + 1.15, 0.24, 0.18, 2.8, 0.6, 0, 0); far.cyl(SHIRO, x, y - 1.75, z1 + 2.36, 0.15, 0.1, 8, Math.PI / 2, 0, 0); }
    far.box(SHIRO, (x0 + x1) / 2, y - 1.95, z1 + 2.3, x1 - x0, 0.24, 0.2);
    // 下の段の大屋根
    far.box('#4a5272', (x0 + x1) / 2, y - 4.6, z1 + 2.2, x1 - x0 + 0.8, 0.2, 4.6, 0.55, 0, 0);
    for (let x = x0; x < x1 + 0.4; x += 0.9) { far.box('#98a2c0', x, y - 4.46, z1 + 2.22, 0.26, 0.18, 4.6, 0.55, 0, 0); far.cyl(SHIRO, x, y - 5.8, z1 + 4.2, 0.17, 0.12, 8, Math.PI / 2, 0, 0); }
    far.box('#e8dfcc', (x0 + x1) / 2, y - 3.2, z1 - 0.1, x1 - x0 - 0.3, 3.4, 0.2);
    for (let x = x0 + 0.6; x < x1; x += 1.7) far.box(KOGE, x, y - 3.6, z1 + 0.02, 0.18, 3.4, 0.04);
  }
  const fm = far.mesh(); put(fm);
  kit.anim.push((t, w) => { sky.visible = fm.visible = w.ball.x > 122.5; });
  // 太鼓やぐら。打ち上げの太鼓を四本柱で囲み、梵天を立てる
  for (const x of [130.4, 132.8]) for (const z of [-3.5, -0.5]) { b.box(KOGE, x, 17.4, z, 0.22, 6.4, 0.22); b.ball(KI, x, 20.75, z, 0.17); }
  for (const y of [15.6, 18.4]) for (const z of [-3.5, -0.5]) { b.box(BENI, 131.6, y, z, 2.6, 0.2, 0.14); b.stick(KOGE, [130.4, y - 2.6, z], [132.8, y - 0.1, z], 0.08); }
  for (const x of [130.4, 132.8]) { b.stick(KOGE, [x, 20.6, -3.5], [x, 24.2, -3.5], 0.06); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.stick(SHIRO, [x, 24.3, -3.5], [x + Math.cos(a) * 0.55, 24.3 + Math.sin(a) * 0.55, -3.45], 0.055); } }
  // 奥の大きなやぐら
  const tx0 = 135, tz = -9.4, dy = 0.6, big = new Bag();
  for (const s of [-1, 1]) for (const q of [-1, 1]) big.stick(KOGE, [tx0 + s * 1.7, 9, tz + q * 1.2], [tx0 + s * 1.2, 21, tz + q * 0.9], 0.16);
  for (const y of [13, 16.5]) for (const s of [-1, 1]) big.stick(KI2, [tx0 - 1.5, y, tz + 1.1], [tx0 + 1.4, y + s * 1.6 + 1.6, tz + 1.05], 0.08);
  big.box(HINOKI, tx0, 20.9, tz, 3.4, 0.25, 2.6); for (let i = 0; i < 11; i++) big.box(i % 2 ? AI : SHIRO, tx0 - 1.5 + i * 0.3, 21.5, tz + 1.3, 0.3, 1, 0.06);
  big.cyl(BENI, tx0, 22.5, tz, 0.95, 1.2, 16, Math.PI / 2, 0, -YAW); for (const d of [-1, 1]) big.cyl(SHIRO, tx0 + d * 0.43, 22.5, tz + d * 0.43, 0.86, 0.06, 16, Math.PI / 2, 0, -YAW);
  for (const s of [-1, 1]) big.stick(SHIRO, [tx0 + s * 1.5, 21, tz], [tx0 + s * 1.5, 24.2, tz], 0.09);
  for (const s of [-1, 1]) big.box('#2c2e42', tx0 + s * 0.95, 24.5, tz, 2.3, 0.22, 2.8, 0, 0, -s * 0.45);
  const bm = big.mesh(); bm.position.y = dy; put(bm); kit.anim.push((t, w) => { bm.visible = w.ball.x > 122.5; });
  // 大ぜりの綱と滑車
  for (const [x, z] of [[122.6, -4.1], [122.6, 0.1]]) { b.stick(KOGE, [x, 7.9, z], [x, 22.4, z], 0.13); b.cyl(KI2, x, 22.4, z, 0.4, 0.22, 12, Math.PI / 2, 0, 0); }
  b.stick(KOGE, [122.6, 22.4, -4.1], [122.6, 22.4, 0.1], 0.14);
  // 鯱の代わりに、屋根で言い合う馬の足の二人
  for (const s of [0, 1]) person(b, 127.4 + s * 1.1, 19, -4.4, s ? '#8a5c36' : '#a9784a', 1.1, s * 3, 1);
  b.ball('#8a5c36', 128, 19.9, -4.6, 0.34, 0.24, 0.24);
  put(b.mesh()); put(l.mesh(glow()));
  const star = actor(0, 10.6); star.position.set(148.7, 24, -5.2); put(star);
  // 紙吹雪
  const N = 220, seed = Array.from({ length: N }, () => [r() * 12, r() * 7, r() * 10, r() * TAU]);
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.12), toon({ side: THREE.DoubleSide }), N); im.userData.fx = true; im.frustumCulled = false; put(im);
  const cols = [KAKI, MOEGI, SHIRO, KI, MOMO].map((c) => new THREE.Color(c)), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) im.setColorAt(i, cols[i % 5]);
  let won = 0;
  kit.anim.push((t, w) => {
    const k = smooth(134, 138, w.ball.x); star.pose(k * (0.75 + 0.25 * Math.sin(t * 1.4)));
    im.visible = k > 0.02;
    seed.forEach(([x, y, z, a], i) => { o.position.set(134 + x + Math.sin(t + a) * 0.5, 21.5 + (y - t * 1.2 % 7 + 7) % 7, -6.5 + z); o.rotation.set(t * 3 + a, a, t * 2); o.scale.setScalar(k); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  });
}

// 場所ごとの床を、当たりのある床の上に薄く重ねる
function pads(put) {
  const pad = (k, x, z, w, d, y, tint = '#ffffff') => {
    const geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4);
    const m = new THREE.Mesh(geo, toon({ map: pat(k), color: tint, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -Math.PI / 2; m.position.set(x + w / 2, y + 0.006, z + d / 2); put(m);
  };
  pad('stone', 0, -3, 16, 6, 10);
  pad('dais', 30, -2, 4, 4, 9.97);
  pad('shosa', 71, -3, 22, 6, 12.58);
  pad('naraku', 104, -7, 18, 10, 7.97);
  pad('kawara', 126, -5, 7, 6, 19);
  pad('kawara', 134, -7, 11, 10, 21.4);
}

// 小屋の内側。土間の枡席、二段の桟敷、太い梁、格子天井、引き幕
function hall(kit, put) {
  const b = new Bag(), l = new Bag(), r = rng(71), X0 = 17, X1 = 96, F = 0.8, Z = -12.8;
  const doma = tx('doma', 512, (g, s, r) => {
    g.fillStyle = '#6e3424'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 128) for (let x = 0; x < s; x += 128) {
      g.fillStyle = (x + y) % 256 ? '#7d3d28' : '#8a4a2c'; g.fillRect(x + 8, y + 8, 112, 112);
      for (let i = 0; i < 4; i++) { const px = x + 36 + (i % 2) * 56 + r() * 10, py = y + 34 + (i > 1 ? 56 : 0) + r() * 10; g.fillStyle = [AI, MOEGI, KAKI, NEZU, MURA, '#c9a24e'][(r() * 6) | 0]; g.beginPath(); g.ellipse(px, py + 6, 22, 15, 0, 0, TAU); g.fill(); g.fillStyle = HADA; g.beginPath(); g.arc(px, py - 4, 11, 0, TAU); g.fill(); g.fillStyle = SUMI; g.beginPath(); g.arc(px - (r() - 0.5) * 8, py - 8, 9, 0, TAU); g.fill(); }
      g.strokeStyle = '#d9b57c'; g.lineWidth = 9; g.strokeRect(x, y, 128, 128);
    }
  });
  doma.wrapS = doma.wrapT = THREE.RepeatWrapping;
  const geo = new THREE.PlaneGeometry(X1 - X0, 44), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (X1 - X0) / 7, uv.getY(i) * 44 / 7);
  const floor = new THREE.Mesh(geo, toon({ map: doma, color: '#b8a8a0' })); floor.rotation.x = -Math.PI / 2; floor.position.set((X0 + X1) / 2, F, 9); put(floor);
  const earth = tx('earth', 512, (g, s, r) => { g.fillStyle = '#54392e'; g.fillRect(0, 0, s, s); for (let i = 0; i < 420; i++) { g.fillStyle = ['#6b4a38', '#7a5a46', '#47302a', '#8a6a50'][i % 4]; g.beginPath(); g.ellipse(r() * s, r() * s, 8 + r() * 18, 6 + r() * 10, r() * 3, 0, TAU); g.fill(); } });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(50, 56), toon({ map: earth }));
  earth.wrapS = earth.wrapT = THREE.RepeatWrapping; const eu = road.geometry.attributes.uv; for (let i = 0; i < eu.count; i++) eu.setXY(i, eu.getX(i) * 9, eu.getY(i) * 10); road.rotation.x = -Math.PI / 2; road.position.set(-8, F - 0.05, 3); put(road);
  // 奥の壁と二段の桟敷
  b.box('#4a2a1e', (X0 + X1) / 2, 9, Z - 0.3, X1 - X0, 18, 0.4);
  for (let x = X0; x < X1; x += 3.2) {
    for (const y of [1.4, 4.6]) {
      l.box('#e9a552', x + 1.6, y + 1.5, Z - 0.05, 2.7, 1.9, 0.04);
      for (let i = 0; i < 8; i++) b.box(KOGE, x + 0.35 + i * 0.36, y + 2.2, Z + 0.02, 0.06, 0.55, 0.03);
      for (let i = 0; i < 3; i++) person(b, x + 0.75 + i * 0.85, y + 0.35, Z + 0.55, [AI, MOEGI, KAKI, NEZU, MURA, '#a8452f'][(r() * 6) | 0], 1.35, (r() - 0.5) * 2);
      b.box('#8a5c36', x + 1.6, y + 0.22, Z + 0.7, 3.2, 0.26, 1.5); b.box(BENI, x + 1.6, y + 0.66, Z + 1.42, 3.2, 0.5, 0.1); b.box(KI, x + 1.6, y + 0.95, Z + 1.42, 3.2, 0.1, 0.14);
    }
    b.box('#2e1a10', x, 9, Z + 1.3, 0.42, 17, 0.42);
    lantern(b, l, x + 0.8, 4.25, Z + 1.6, 1.25, '#e8412c'); lantern(b, l, x + 2.4, 7.5, Z + 1.6, 1.25, '#e8412c');
  }
  // 太い梁
  for (const y of [4.35, 7.7, 12]) b.box('#2e1a10', (X0 + X1) / 2, y, Z + 1.5, X1 - X0, 0.55, 0.55);
  // 格子天井
  for (let x = X0; x < X1; x += 1.6) b.box('#c08a4e', x, 10, Z + 0.3, 0.2, 4, 0.16);
  for (let y = 8.6; y < 12; y += 1.1) b.box('#c08a4e', (X0 + X1) / 2, y, Z + 0.34, X1 - X0, 0.18, 0.16);
  // 引き幕。藍、生成り、紅
  for (let i = 0, x = 55; x < 94; x += 1.1, i++) { const c = ['#1f4a8c', '#efe4c8', '#b8262e'][i % 3]; b.box(c, x, 5.6, -10.4 + (i % 2) * 0.22, 1.1, 8.4, 0.12); }
  b.stick('#2e1a10', [54.2, 10, -10.2], [94, 10, -10.2], 0.22);
  // 行灯。土間の通りに並ぶあたたかい光
  const glowTx = tx('halo2', 128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,196,100,.8)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const pools = [];
  for (let x = X0 + 2; x < X1; x += 5.4) for (const z of [-7.6, 9.4]) {
    b.box(SUMI, x, F + 0.1, z, 0.75, 0.2, 0.75); l.box('#ffd07a', x, F + 0.85, z, 0.55, 1.3, 0.55); b.box(SUMI, x, F + 1.55, z, 0.75, 0.12, 0.75);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(SUMI, x + sx * 0.28, F + 0.85, z + sz * 0.28, 0.07, 1.4, 0.07);
    pools.push(new THREE.PlaneGeometry(5.5, 5.5).rotateX(-Math.PI / 2).translate(x, F + 0.05, z));
  }
  const pm = new THREE.Mesh(mergeGeometries(pools), toon({ map: glowTx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); pm.userData.fx = true; put(pm);
  // 道の奥に渡す梁と大提灯の列
  for (const [x0, x1, y, z] of [[18, 36, 13.6, -8], [52, 71, 16, -9.6], [72, 96, 19, -9.6]]) {
    b.box('#2e1a10', (x0 + x1) / 2, y + 0.9, z, x1 - x0, 0.5, 0.5); b.box(KI, (x0 + x1) / 2, y + 1.18, z + 0.02, x1 - x0, 0.1, 0.5);
    for (let x = x0 + 1; x < x1; x += 2.2) lantern(b, l, x, y - 0.1, z + 0.2, 1.7, '#e8412c');
  }
  // 二階から下がるのぼり
  for (let x = 20; x < 54; x += 4.5) nobori(b, x, 3.6, Z + 2, [KAKI, AI, MOEGI, BENI, MURA][(x / 4.5 | 0) % 5], SHIRO, 4);
  put(b.mesh()); put(l.mesh(glow()));
}

/* ---- 仕掛け ---- */
function mover(m, kit) {
  const o = new THREE.Group(), b = new Bag(), { anim } = kit;
  const follow = () => { const f = () => o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); f(); anim.push(f); };
  if (m.skin === 'chochin') {
    // 大提灯を担ぐ男
    person(b, 0, 0, 0, AI, 1.25); b.stick(KOGE, [0, 0.55, 0], [0, 2.3, 0], 0.04);
    const l = new Bag(); lantern(b, l, 0, 1.75, 0, 1.7);
    o.add(b.mesh(), l.mesh(glow())); follow();
  } else if (m.skin === 'kyaku') {
    // 花道へ身を乗り出すお客。台ごとせり出す
    person(b, 0, 0, 0, KAKI, 1.45, 0, 1); b.box(HINOKI, 0, -0.08, 0, 0.8, 0.14, 0.8); b.box(KI2, 0, -0.9, 0, 0.16, 1.5, 0.16);
    o.add(b.mesh()); follow(); anim.push((t) => { o.rotation.z = Math.sin(t * 4 + m.a[0]) * 0.07; });
  } else if (m.skin === 'bon') {
    const t = tx('bon', 1024, (g, s, r) => {
      const c = s / 2;
      [['#c3d2e2', '#e9eef2'], ['#3f74a8', '#8fc0da'], ['#1d2f55', '#55769e']].forEach(([base, line], k) => {
        g.save(); g.beginPath(); g.moveTo(c, c); g.arc(c, c, c, k * TAU / 3, (k + 1) * TAU / 3); g.closePath(); g.fillStyle = base; g.fill(); g.clip(); g.strokeStyle = line; g.fillStyle = line;
        if (k === 0) for (let i = 0; i < 200; i++) { const x = r() * s, y = r() * s, q = 5 + r() * 9; g.fillStyle = r() < 0.5 ? '#fffdf6' : '#c6d6e4'; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q, y); g.lineTo(x, y + q * 0.6); g.lineTo(x - q * 0.8, y - 2); g.fill(); }
        // 波の布は青海波
        else for (let y = -40, n = 0; y < s + 60; y += 36, n++) for (let x = (n % 2) * 45; x < s + 45; x += 90) { g.fillStyle = base; g.beginPath(); g.arc(x, y, 45, 0, TAU); g.fill(); g.lineWidth = 6; for (const q of [42, 28, 14]) { g.beginPath(); g.arc(x, y, q, Math.PI, TAU); g.stroke(); } }
        if (k === 1) for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? MOMO : '#f9dcd8'; g.beginPath(); g.ellipse(r() * s, r() * s, 13, 7, r() * 3, 0, TAU); g.fill(); }
        if (k === 0) for (let i = 0; i < 9; i++) {
          const a = 0.2 + (i % 5) * 0.4 + (i > 4 ? 0.2 : 0), q = i > 4 ? c * 0.34 : c * 0.68, x = c + Math.cos(a) * q, y = c + Math.sin(a) * q, w = 62 + r() * 30;
          shape(g, '#5d7597', 8, () => { g.moveTo(x - w, y + w * 0.6); g.lineTo(x, y - w * 0.7); g.lineTo(x + w, y + w * 0.6); });
          shape(g, '#fffdf6', 0, () => { g.moveTo(x - w * 0.45, y - w * 0.12); g.lineTo(x, y - w * 0.7); g.lineTo(x + w * 0.45, y - w * 0.12); g.lineTo(x + w * 0.15, y - w * 0.24); g.lineTo(x - w * 0.1, y - w * 0.02); });
        }
        // 川の土手の桜
        if (k === 1) for (let i = 0; i < 9; i++) {
          const a = TAU / 3 + 0.2 + (i % 5) * 0.4 + (i > 4 ? 0.2 : 0), q = i > 4 ? c * 0.34 : c * 0.68, x = c + Math.cos(a) * q, y = c + Math.sin(a) * q;
          for (const [dx, dy, w, col] of [[-34, 8, 40, '#f7d8d4'], [34, 6, 38, MOMO], [0, -18, 48, '#fbe6e2']]) shape(g, col, 7, () => { for (let j = 0; j <= 20; j++) { const b = j / 20 * TAU, u = j % 4 ? 1 : 0.78; g.lineTo(x + dx + Math.cos(b) * w * u, y + dy + Math.sin(b) * w * u * 0.8); } });
        }
        g.restore();
      });
      INK(g, 12); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(k * TAU / 3) * c, c + Math.sin(k * TAU / 3) * c); g.stroke(); }
      for (const [q, w] of [[c - 12, 24], [c - 46, 6], [70, 12]]) { g.lineWidth = w; g.beginPath(); g.arc(c, c, q, 0, TAU); g.stroke(); }
      g.fillStyle = KI; g.beginPath(); g.arc(c, c, 60, 0, TAU); g.fill();
    });
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 72), toon({ map: t })); top.rotation.x = -Math.PI / 2; top.position.y = 0.004; o.add(top);
    b.add(prim('bonside', () => new THREE.CylinderGeometry(1, 1, 1, 72, 1, true)), KI2, 0, -0.15, 0, 0, 0, 0, m.r, 0.3, m.r);
    o.add(b.mesh()); o.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; });
  } else if (m.skin === 'haguruma') {
    gearShape(b, '#d9ac6c', m.r - 0.28, 16, 0, 0.004, 0, 0.3);
    for (const q of [0.3, 0.68]) b.add(prim('gr' + q, () => new THREE.RingGeometry(q, q + 0.07, 40)), KOGE, 0, 0.012, 0, -Math.PI / 2, 0, 0, m.r, m.r, 1);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.box(KOGE, Math.cos(a) * m.r * 0.5, 0.012, -Math.sin(a) * m.r * 0.5, m.r * 0.38, 0.01, 0.2, 0, a, 0); }
    b.cyl(KI, 0, 0.012, 0, 0.3, 0.02, 14);
    o.add(b.mesh()); o.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw * (m.w > 0 ? 1 : 1); });
  } else if (m.skin === 'makiro') {
    // 綱を巻いた腕木
    b.box('#a8713f', 0, 0, 0, m.len * 2, 0.34, 0.26);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box('#d9bd84', s * (m.len - 0.15 - i * 0.14), 0, 0, 0.09, 0.4, 0.32);
    b.cyl(KOGE, 0, -0.05, 0, 0.3, 0.75, 10);
    o.add(b.mesh()); o.position.set(m.x, m.y + 0.3, m.z); anim.push(() => { o.rotation.y = m.yaw; });
  } else if (m.type === 'spring') {
    // 大太鼓。乗ると沈んで打ち上げる
    const top = new THREE.Group();
    b.cyl(SHIRO, 0, 0.03, 0, m.r, 0.06, 28);
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; b.ball(i === 0 ? SUMI : i === 1 ? KAKI : MOEGI, Math.cos(a) * 0.2, 0.07, Math.sin(a) * 0.2, 0.22, 0.015, 0.22); }
    b.add(prim('tr', () => new THREE.TorusGeometry(1, 0.07, 6, 32)), SUMI, 0, 0.05, 0, Math.PI / 2, 0, 0, m.r, m.r, 1);
    top.add(b.mesh()); const body = new Bag(); body.add(CYL(20), BENI, 0, -0.3, 0, 0, 0, 0, m.r * 1.02, 0.56, m.r * 1.02);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; body.ball(KI, Math.cos(a) * m.r * 1.04, -0.12, Math.sin(a) * m.r * 1.04, 0.06); }
    o.add(top, body.mesh()); o.position.set(m.x, m.y + 0.06, m.z);
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a >= 0 && a < 0.8 ? Math.sin(a * 22) * Math.exp(-a * 5) : 0; top.position.y = -k * 0.3; });
  } else if (m.type === 'tray') {
    const big = m.skin === 'ozeri';
    b.box(HINOKI, 0, -m.th / 2 - 0.005, 0, m.hw * 2, m.th, m.hd * 2);
    for (const s of [-1, 1]) { b.box(SUMI, 0, 0.004, s * (m.hd - 0.12), m.hw * 2, 0.008, 0.1); b.box(BENI, 0, 0.45, s * (m.hd - 0.05), m.hw * 2, 0.1, 0.1); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(SUMI, sx * (m.hw - 0.06), 0.25, sz * (m.hd - 0.06), 0.11, 0.5, 0.11);
    const gates = ['w', 'e'].map((k) => { const gb = new Bag(); gb.box(BENI, 0, 0.45, 0, 0.1, 0.1, m.hd * 2); gb.box(BENI, 0, 0.23, 0, 0.07, 0.07, m.hd * 2); const g = gb.mesh(); g.position.x = (k === 'w' ? -1 : 1) * (m.hw - 0.05); o.add(g); return [k, g]; });
    anim.push(() => { for (const [k, g] of gates) g.position.y += ((m.open.includes(k) ? -0.55 : 0) - g.position.y) * 0.2; });
    // 下の柱と筋交い
    for (const s of [-1, 1]) { b.box(KOGE, 0, -2.6, s * (m.hd - 0.15), 0.26, 5, 0.26); b.stick(KI2, [-m.hw + 0.2, -0.2, s * (m.hd - 0.15)], [0, -1.8, s * (m.hd - 0.15)], 0.07); b.stick(KI2, [m.hw - 0.2, -0.2, s * (m.hd - 0.15)], [0, -1.8, s * (m.hd - 0.15)], 0.07); }
    o.add(b.mesh()); follow();
    // 白い煙。動いている間だけ
    const puff = new Bag(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; puff.ball(SHIRO, Math.cos(a) * m.hw * 1.05, 0, Math.sin(a) * m.hd * 1.05, 0.34, 0.26, 0.34); }
    const pm = puff.mesh(toon({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false })); pm.userData.fx = true; o.add(pm);
    anim.push((t) => { pm.visible = !!m.going; pm.scale.setScalar(1 + Math.sin(t * 8) * 0.08); pm.position.y = 0.15 + (big ? -0.2 : 0); });
  } else return null;
  return o;
}

// 欄干。黒塗りに朱の笠木。下の道は白木
function rails(list) {
  const b = new Bag(), v = new THREE.Vector3(), M = new THREE.Matrix4(), unit = prim('unit', () => new THREE.BoxGeometry(2, 2, 2));
  for (const q of list) {
    const [x, y, z] = q.c, col = x < 16 ? KI2 : x > 100 && x < 124 ? '#a8713f' : x > 125 ? '#2c2e42' : BENI;
    const g = piece(unit, col);
    M.makeBasis(v.clone().set(...q.u).multiplyScalar(q.e[0]), v.clone().set(...q.v).multiplyScalar(q.e[1]), v.clone().set(...q.w).multiplyScalar(q.e[2])).setPosition(x, y, z);
    g.applyMatrix4(M); b.list.push(g);
  }
  return b.mesh();
}

// 中間点は行灯。通ると灯る
function check(c, i, { anim }) {
  const g = new THREE.Group(), b = new Bag(), x = c.x + 0.2, z = c.z + 0.15, y = c.h;
  b.box(SUMI, x, y + 0.08, z, 0.42, 0.16, 0.42); b.box(SUMI, x, y + 0.95, z, 0.42, 0.08, 0.42);
  const m = toon({ color: '#6a5f55', toneMapped: false }), l = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.7, 0.34), m); l.position.set(x, y + 0.54, z); g.add(b.mesh(), l);
  const off = new THREE.Color('#6a5f55'), on = new THREE.Color('#ffc260');
  anim.push((t, w) => m.color.copy(w.checkIndex >= i ? on : off));
  return g;
}

function goal(G0, { anim }) {
  const g = new THREE.Group(), b = new Bag(), x = G0.x + G0.w / 2, z = G0.z + G0.d / 2, y = G0.h;
  [[1.15, SUMI], [0.98, KAKI], [0.74, SHIRO], [0.52, MOEGI], [0.28, KI]].forEach(([r, c], i) => b.cyl(c, x, y + 0.01 + i * 0.005, z, r, 0.012, 40));
  g.add(b.mesh());
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 8, 48), toon({ color: '#ffd36a', toneMapped: false })); ring.rotation.x = Math.PI / 2; g.add(ring);
  anim.push((t) => { ring.position.set(x, y + 0.2 + (t * 0.6 % 1) * 1.1, z); ring.scale.setScalar(1 - (t * 0.6 % 1) * 0.4); });
  return g;
}

/* ---- 刷り。墨の輪郭と紙の目 ---- */
const uniforms = { tPre: { value: null } };
const post = {
  uniforms,
  fragmentShader: `uniform sampler2D tDiffuse, tPre; uniform vec2 px; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float sharp;
    vec3 src(vec2 p){ return sharp > .5 ? texture2D(tPre, p).rgb : texture2D(tDiffuse, p).rgb; }
    void main(){
      vec3 a = texture2D(tPre, vec2(.5)).rgb; a = mix(vec3(dot(a, vec3(.3,.59,.11))), a, 1.1); a = mix(a, a*a*(3.-2.*a), .22);
      sharp = step(distance(a, texture2D(tDiffuse, vec2(.5)).rgb), .05);
      float unit = max(1., 1. / px.y / 760.);
      vec2 q = v / px / unit, d = px * unit * (.6 + .7 * n(q * .04));
      vec3 c = src(v);
      vec3 gx = src(v+vec2(d.x,0.)) - src(v-vec2(d.x,0.)), gy = src(v+vec2(0.,d.y)) - src(v-vec2(0.,d.y));
      c = mix(c, vec3(.09,.07,.1), smoothstep(.14,.42, length(abs(gx) + abs(gy))) * .8);
      c *= .95 + .07 * n(q * .6) + .035 * n(q * vec2(.06,.7)) - .015;
      vec2 e = v - .5; c *= 1. - dot(e, e) * .35;
      gl_FragColor = vec4(c, 1.);
    }`,
};

export default {
  ground: 4, dust: [0.04, 0.03, '#f4ecda'], skirt: (w) => (w.cell.mat === 'table' ? 0.35 : 0.9), thick: 0.35,
  floor: { main: ['#ffffff', '#f2e8da'], table: ['#ffffff', '#ffffff'], hana: ['#ffffff', '#ffffff'], suberi: ['#ffffff', '#ffffff'] },
  trim: { color: '#17121a', roughness: 1 },
  mat(name) { return toon({ map: pat(PAT[name] ? name : 'main'), vertexColors: true, side: THREE.DoubleSide }); },
  side(name) { return toon({ color: name === 'hana' ? '#7a2a1c' : '#4a2c1c', side: THREE.DoubleSide }); },
  paint(s, u, v) { return new THREE.Color('#ffffff').multiplyScalar(Math.abs(v - 0.5) > 0.42 ? 0.55 : 1); },
  // 雲母の黒。下のほうに明けの紅を少し
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#121016'); q.addColorStop(0.6, '#24212c'); q.addColorStop(1, '#4a2f38'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const r = rng(7);
    for (let i = -3; i < 9; i++) { const x = i * W / 6, b = g.createLinearGradient(x, 0, x + W / 7, W / 14); b.addColorStop(0, 'rgba(170,165,200,0)'); b.addColorStop(0.5, 'rgba(170,165,200,.09)'); b.addColorStop(1, 'rgba(170,165,200,0)'); g.fillStyle = b; g.fillRect(0, 0, W, H); }
    for (let i = 0; i < W * H / 130; i++) { g.fillStyle = `rgba(220,218,235,${r() * r() * 0.8})`; const s = 1 + r() * r() * 3; g.fillRect(r() * W, r() * H, s, s); }
  },
  rails, mover, check, goal, post,
  mood(t, w, env) { env.bloom.strength = 0.12; env.haze.color.set('#1a161e'); env.haze.near = 34; env.haze.far = 80; env.fill.intensity = 1.9; },
  build(kit) {
    const put = (o) => { o.traverse?.((c) => { c.userData.modern = true; }); kit.group.add(o); };
    pads(put); hall(kit, put); street(kit, put); seats(kit, put); bon(kit, put); faces(kit, put); under(kit, put); roof(kit, put);
  },
};
