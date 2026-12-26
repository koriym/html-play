// 花かざりの四つの時の見た目。飾り絵の女神と、朝昼夕夜の刷り絵。
import * as THREE from 'three';
import { canvasTex, rng, shade } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const INK = '#47291f';
const made = {}, once = (k, f) => (made[k] ||= f());
const hex = (c, k) => '#' + C(c).multiplyScalar(k).getHexString();

// ── 筆の道具 ────────────────────────────────
function path(g, pts, close) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 6) g.bezierCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]);
  if (close) g.closePath();
}
function form(g, pts, fill, line = 4, ink = INK) {
  path(g, pts, true); if (fill) { g.fillStyle = fill; g.fill(); }
  if (line) { g.strokeStyle = ink; g.lineWidth = line; g.stroke(); }
}
function stroke(g, pts, w, c = INK) { path(g, pts); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function dot(g, x, y, r, c, line = 0) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } }
// 紙の刷りの粒
function grain(g, w, h, r, n, a = 0.09) {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(70,40,20,${a * r()})` : `rgba(255,248,225,${a * r()})`; const d = 1 + r() * 2.4; g.fillRect(r() * w, r() * h, d, d); }
}
// 五弁や六弁の花。kind で形を変える
function flower(g, x, y, s, kind, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn);
  const petal = (n, len, wid, c, tip = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); form(g, [0, 0, -wid, -len * 0.35, -wid * 0.9, -len * 0.95, 0, -len - tip, wid * 0.9, -len * 0.95, wid, -len * 0.35, 0, 0], c, Math.max(1.5, s * 0.05)); stroke(g, [0, -s * 0.1, 0, -len * 0.3, 0, -len * 0.5, 0, -len * 0.7], Math.max(1, s * 0.025), 'rgba(90,50,30,.55)'); g.restore(); } };
  if (kind === 'lily') { petal(6, s, s * 0.34, '#f7ead4', s * 0.12); petal(3, s * 0.55, s * 0.18, '#f0c9a6'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; stroke(g, [0, 0, 0, 0, Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3, Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55], s * 0.045, '#a9802f'); dot(g, Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.07, '#8a4a22'); } }
  else if (kind === 'poppy') { petal(5, s, s * 0.72, '#cd5a3c'); petal(5, s * 0.62, s * 0.4, '#e08a4a'); dot(g, 0, 0, s * 0.25, '#3a2420'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(g, Math.cos(a) * s * 0.33, Math.sin(a) * s * 0.33, s * 0.045, '#e8c060'); } }
  else if (kind === 'vine') { for (let row = 0; row < 4; row++) for (let i = 0; i <= 3 - row; i++) dot(g, (i - (3 - row) / 2) * s * 0.42, row * s * 0.36 - s * 0.3, s * 0.24, ['#7d6292', '#94789f', '#67507c'][(row + i) % 3], Math.max(1.4, s * 0.04)); form(g, [0, -s * 0.55, -s * 0.9, -s * 1.3, -s * 1.3, -s * 0.2, -s * 0.5, -s * 0.35, -s * 0.3, -s * 0.3, -s * 0.2, -s * 0.5, 0, -s * 0.55], '#9b9a5c', Math.max(1.5, s * 0.05)); }
  else if (kind === 'snow') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, cx = Math.cos(a), cy = Math.sin(a); stroke(g, [0, 0, 0, 0, cx * s, cy * s, cx * s, cy * s], s * 0.09, '#e9eef8'); for (const k of [0.45, 0.72]) for (const d of [-1, 1]) stroke(g, [cx * s * k, cy * s * k, cx * s * k, cy * s * k, cx * s * (k + 0.18) - cy * d * s * 0.16, cy * s * (k + 0.18) + cx * d * s * 0.16, cx * s * (k + 0.18) - cy * d * s * 0.16, cy * s * (k + 0.18) + cx * d * s * 0.16], s * 0.06, '#e9eef8'); } dot(g, 0, 0, s * 0.18, '#d9c37a', 2); }
  else if (kind === 'star') { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? s * 0.26 : i % 4 ? s * 0.62 : s; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = '#f0d98a'; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, s * 0.05); g.stroke(); }
  if (kind !== 'vine' && kind !== 'poppy' && kind !== 'star' && kind !== 'snow') dot(g, 0, 0, s * 0.13, '#c99a3c', 2);
  g.restore();
}
function leaf(g, x, y, len, turn, c = '#8f9a62') {
  g.save(); g.translate(x, y); g.rotate(turn);
  form(g, [0, 0, len * 0.2, -len * 0.3, len * 0.65, -len * 0.28, len, 0, len * 0.65, len * 0.22, len * 0.25, len * 0.28, 0, 0], c, 3);
  stroke(g, [0, 0, len * 0.3, -len * 0.03, len * 0.6, len * 0.02, len * 0.85, 0], 1.6, 'rgba(70,45,25,.6)');
  g.restore();
}

// ── 女神の絵 ────────────────────────────────
const W0 = 700, H0 = 1150;
const HOURS = [
  { key: 'morning', sky: ['#f3e5c2', '#e9c4a2', '#c6cc99'], halo: ['#f6ecd0', '#c9ce98', '#e2ae8e'], hair: '#c07a3e', hairHi: '#e8b46a', dress: '#cfd3a4', dress2: '#e8b39a', fl: 'lily', band: '#b8923f' },
  { key: 'noon', sky: ['#f0d89a', '#e0a558', '#b9603c'], halo: ['#f4e0a8', '#d9913f', '#a84a36'], hair: '#7a3526', hairHi: '#c4683c', dress: '#d98a4e', dress2: '#f0d08a', fl: 'poppy', band: '#a8472f' },
  { key: 'evening', sky: ['#c9b6b8', '#9a82a0', '#6d5574'], halo: ['#dcc9a4', '#8d7398', '#b8923f'], hair: '#5a3830', hairHi: '#a8745a', dress: '#8c6f96', dress2: '#c9a25c', fl: 'vine', band: '#b8923f' },
  { key: 'night', sky: ['#4a5a8c', '#2c3562', '#1c2146'], halo: ['#cfd8ee', '#56679c', '#d9c37a'], hair: '#2c2a48', hairHi: '#6a74a8', dress: '#44548c', dress2: '#aab8d8', fl: 'snow', band: '#cdb26a' },
];
function goddess(g, s, v) {
  const q = HOURS[v], r = rng(311 + v * 97);
  g.clearRect(0, 0, s, s); g.save(); g.scale(s / W0, s / H0); g.lineJoin = 'round';
  // 枠の中。上が丸い
  const arch = (m) => { g.beginPath(); g.moveTo(m, H0 - m); g.lineTo(m, 350); g.arc(350, 350, 350 - m, Math.PI, 0); g.lineTo(W0 - m, H0 - m); g.closePath(); };
  arch(6); g.fillStyle = INK; g.fill(); arch(14); g.fillStyle = q.band; g.fill();
  arch(34); g.save(); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, H0); q.sky.forEach((c, i) => bg.addColorStop(i / 2, c)); g.fillStyle = bg; g.fillRect(0, 0, W0, H0);
  // 背の細い蔓と小さな星
  for (let i = 0; i < 26; i++) { const x = r() * W0, y = r() * H0; if (v === 3 || v === 2) flower(g, x, y, 9 + r() * 12, 'star', r()); else { stroke(g, [x, y, x + 60, y - 30, x + 30, y - 90, x + 70, y - 100], 2, 'rgba(110,80,40,.35)'); leaf(g, x + 70, y - 100, 26, r() * 6, 'rgba(150,160,95,.5)'); } }
  // 大きな円環。刷りの金と小石の帯
  const HX = 350, HY = 330;
  dot(g, HX, HY, 318, q.halo[2], 6); dot(g, HX, HY, 292, q.halo[0], 3); dot(g, HX, HY, 238, q.halo[1], 4);
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; g.save(); g.translate(HX + Math.cos(a) * 265, HY + Math.sin(a) * 265); g.rotate(a); g.fillStyle = [q.halo[2], '#c99a3c', q.halo[1], '#efe2bd'][i % 4]; g.fillRect(-18, -11, 36, 22); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(-18, -11, 36, 22); g.restore(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; flower(g, HX + Math.cos(a) * 265, HY + Math.sin(a) * 265, 24, q.fl === 'vine' ? 'star' : q.fl, a); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; stroke(g, [HX + Math.cos(a) * 180, HY + Math.sin(a) * 180, HX + Math.cos(a) * 200, HY + Math.sin(a) * 200, HX + Math.cos(a) * 215, HY + Math.sin(a) * 215, HX + Math.cos(a) * 232, HY + Math.sin(a) * 232], 2.4, 'rgba(80,50,30,.5)'); }

  // 後ろ髪。大きく流れる塊と、その中の細い筋
  const locks = [
    [250, 250, 120, 300, 210, 520, 90, 640, -20, 750, 150, 900, 40, 1040, 130, 1000, 170, 940, 150, 870, 140, 800, 230, 760, 270, 660, 320, 540, 270, 440, 300, 330, 300, 280, 280, 260, 250, 250],
    [450, 250, 580, 300, 500, 500, 610, 630, 720, 760, 540, 860, 680, 1010, 600, 1020, 520, 950, 540, 860, 560, 780, 460, 740, 430, 650, 390, 540, 440, 440, 400, 330, 400, 280, 420, 260, 450, 250],
  ];
  for (const [i, L] of locks.entries()) {
    form(g, L, q.hair, 7);
    g.save(); path(g, L, true); g.clip();
    const d = i ? 1 : -1;
    for (let k = 0; k < 34; k++) { const o = r() * 190 - 80, y = 240 + r() * 130; stroke(g, [350 + d * (60 + o * 0.4), y, 350 + d * (210 + o), y + 140, 350 + d * (90 + o), y + 330, 350 + d * (220 + o), y + 500], 1.5 + r() * 2.5, r() < 0.5 ? q.hairHi : hex(q.hair, 0.55)); }
    g.restore();
  }
  // 衣。高い襟と流れる襞
  form(g, [300, 520, 250, 570, 120, 575, 100, 690, 80, 800, 110, 960, 60, 1150, 200, 1170, 500, 1170, 640, 1150, 590, 960, 625, 800, 600, 690, 580, 575, 450, 570, 400, 520, 380, 548, 320, 548, 300, 520], q.dress, 7);
  form(g, [305, 545, 320, 640, 250, 720, 210, 850, 180, 960, 250, 1070, 230, 1160, 290, 1165, 400, 1165, 470, 1160, 450, 1060, 520, 960, 490, 850, 450, 720, 380, 640, 395, 545, 370, 575, 330, 575, 305, 545], q.dress2, 4);
  for (let k = 0; k < 9; k++) { const x = 130 + k * 55; stroke(g, [300 + k * 12, 600 + Math.abs(k - 4) * 14, x + 70, 760, x - 40, 920, x + 10, 1150], 2.4, 'rgba(70,40,25,.6)'); }
  // 胸の帯と飾り石
  form(g, [155, 815, 280, 860, 420, 860, 545, 815, 550, 840, 548, 855, 545, 868, 420, 915, 280, 915, 158, 868, 156, 855, 154, 840, 155, 815], q.band, 5);
  for (let i = 0; i < 9; i++) { const x = 190 + i * 40, y = 866 + Math.sin(i / 8 * Math.PI) * 22; dot(g, x, y, 11, ['#6f8f8a', '#c2685a', '#efe2bd'][i % 3], 3); }
  // 襟飾り
  form(g, [300, 520, 320, 560, 380, 560, 400, 520, 408, 532, 414, 545, 412, 552, 385, 600, 315, 600, 288, 552, 286, 545, 292, 532, 300, 520], q.band, 4);
  dot(g, 350, 582, 13, '#c2685a', 3);
  // 首
  form(g, [318, 425, 320, 470, 316, 505, 298, 528, 320, 555, 380, 555, 402, 528, 384, 505, 380, 470, 382, 425, 360, 430, 340, 430, 318, 425], '#efd2b4', 4);
  g.save(); path(g, [318, 425, 320, 470, 316, 505, 298, 528, 320, 555, 380, 555, 402, 528, 384, 505, 380, 470, 382, 425, 360, 430, 340, 430, 318, 425], true); g.clip(); form(g, [300, 420, 320, 468, 380, 468, 400, 420, 400, 400, 300, 400, 300, 420], 'rgba(190,120,90,.35)', 0); g.restore();
  // 顔
  g.save(); g.translate(350, 350); g.rotate((v % 2 ? -1 : 1) * 0.045); g.translate(-350, -350);
  const face = [350, 180, 420, 182, 455, 235, 455, 312, 455, 375, 425, 430, 388, 458, 370, 472, 330, 472, 312, 458, 275, 430, 245, 375, 245, 312, 245, 235, 280, 182, 350, 180];
  form(g, face, '#f4dcc0', 5);
  g.save(); path(g, face, true); g.clip();
  form(g, [250, 200, 265, 300, 260, 390, 330, 475, 200, 480, 180, 300, 250, 200], 'rgba(196,128,96,.22)', 0);
  for (const d of [-1, 1]) { const c = g.createRadialGradient(350 + d * 68, 382, 2, 350 + d * 68, 382, 42); c.addColorStop(0, 'rgba(206,106,90,.34)'); c.addColorStop(1, 'rgba(206,106,90,0)'); g.fillStyle = c; g.fillRect(350 + d * 68 - 45, 335, 90, 90); }
  g.restore();
  // 眉と目。夜は目を伏せる
  for (const d of [-1, 1]) {
    const x = (dx) => 350 + d * dx;
    stroke(g, [x(20), 296, x(36), 278, x(68), 274, x(88), 292], 5, hex(q.hair, 0.7));
    const lid = [x(22), 320, x(36), 303, x(66), 302, x(82), 318];
    if (v === 3) {
      stroke(g, [x(22), 320, x(36), 336, x(64), 336, x(82), 319], 6);
      stroke(g, [x(24), 312, x(40), 298, x(62), 298, x(80), 310], 2.2, 'rgba(70,40,30,.7)');
      for (let k = 0; k < 4; k++) stroke(g, [x(36 + k * 13), 334, x(36 + k * 13), 338, x(38 + k * 14), 342, x(40 + k * 15), 346], 2.4);
    } else {
      form(g, [x(22), 320, x(36), 303, x(66), 302, x(82), 318, x(64), 334, x(38), 335, x(22), 320], '#fbf2e2', 0);
      g.save(); path(g, [x(22), 320, x(36), 303, x(66), 302, x(82), 318, x(64), 334, x(38), 335, x(22), 320], true); g.clip();
      dot(g, x(51), 318, 15, ['#5c6e58', '#6a4228', '#4c4566', '#34405e'][v]); dot(g, x(51), 318, 7.5, '#1e1210'); dot(g, x(51) - 5, 313, 3.4, '#fff6e6'); g.restore();
      stroke(g, lid, 7.5); stroke(g, [x(80), 317, x(86), 316, x(90), 312, x(93), 308], 4);
      stroke(g, [x(28), 327, x(42), 336, x(62), 336, x(76), 325], 2.2, 'rgba(80,45,30,.75)');
      stroke(g, [x(24), 303, x(40), 290, x(64), 290, x(80), 303], 2, 'rgba(90,50,30,.55)');
    }
  }
  // 鼻と唇
  stroke(g, [338, 312, 340, 340, 336, 370, 332, 385], 3, 'rgba(120,70,45,.8)');
  stroke(g, [332, 385, 336, 397, 345, 398, 351, 394], 3.4); stroke(g, [358, 395, 364, 397, 368, 393, 367, 387], 2.6);
  form(g, [318, 424, 332, 411, 343, 411, 350, 417, 357, 411, 368, 411, 382, 424, 362, 427, 340, 427, 318, 424], '#b4544c', 2.4);
  form(g, [320, 425, 340, 429, 362, 429, 380, 425, 372, 444, 330, 444, 320, 425], '#c96a5c', 2.4);
  stroke(g, [316, 423, 338, 429, 362, 429, 384, 423], 3.6);
  dot(g, 340, 437, 3, 'rgba(255,235,215,.9)');
  // 前髪。額を分けて、耳の前に巻き毛
  for (const d of [-1, 1]) {
    const x = (dx) => 350 + d * dx;
    const hair = [x(0), 168, x(70), 160, x(128), 210, x(118), 300, x(112), 370, x(150), 400, x(120), 450, x(106), 430, x(120), 396, x(100), 370, x(82), 340, x(112), 300, x(92), 248, x(76), 214, x(34), 232, x(0), 196];
    form(g, [...hair, x(0), 188, x(0), 178, x(0), 168], q.hair, 5);
    for (let k = 0; k < 7; k++) stroke(g, [x(4), 172 + k * 4, x(60 + k * 6), 168 + k * 10, x(118 - k * 3), 226 + k * 10, x(100 - k * 2), 300 + k * 14], 2, k % 2 ? q.hairHi : hex(q.hair, 0.6));
    stroke(g, [x(112), 330, x(160), 400, x(104), 460, x(140), 520], 12, q.hair); stroke(g, [x(112), 330, x(160), 400, x(104), 460, x(140), 520], 2.4, q.hairHi);
    stroke(g, [x(140), 520, x(164), 556, x(124), 574, x(122), 548], 8, q.hair);
  }
  g.restore();
  // 花の冠
  for (let i = 0; i < 9; i++) { const a = -Math.PI + i / 8 * Math.PI, x = 350 + Math.cos(a) * 130, y = 238 + Math.sin(a) * 82; leaf(g, x, y, 56, a + (i < 4 ? -0.6 : 0.6), v === 3 ? '#7488a8' : '#8f9a62'); }
  for (let i = 0; i < 7; i++) { const a = -Math.PI + (i + 0.5) / 7 * Math.PI, x = 350 + Math.cos(a) * 128, y = 232 + Math.sin(a) * 80; flower(g, x, y, i === 3 ? 42 : 29, q.fl, i * 0.9); }
  for (const d of [-1, 1]) flower(g, 350 + d * 142, 268, 40, q.fl, d);
  // 耳飾り
  for (const d of [-1, 1]) { stroke(g, [350 + d * 108, 385, 350 + d * 110, 400, 350 + d * 112, 412, 350 + d * 112, 424], 2.6, '#8a6418'); dot(g, 350 + d * 112, 440, 15, '#d8ae50', 3); dot(g, 350 + d * 112, 440, 6, '#6f8f8a'); }
  // 手。胸の前で花を持つ
  const skin = '#f2d8bb';
  form(g, [610, 800, 560, 900, 500, 960, 430, 930, 410, 900, 405, 860, 420, 840, 470, 850, 520, 830, 540, 770, 570, 760, 600, 775, 610, 800], q.dress, 6);
  form(g, [432, 848, 400, 830, 385, 800, 372, 775, 360, 750, 345, 720, 352, 712, 362, 704, 375, 728, 392, 752, 396, 730, 390, 700, 388, 678, 386, 662, 402, 660, 408, 678, 416, 710, 422, 728, 424, 748, 428, 722, 430, 696, 434, 680, 440, 668, 452, 674, 452, 690, 450, 716, 446, 750, 448, 768, 456, 750, 464, 728, 474, 718, 486, 720, 484, 736, 474, 770, 466, 815, 470, 840, 455, 852, 432, 848], skin, 3.6);
  for (const [a, b, c, d2] of [[392, 752, 404, 786], [422, 748, 426, 790], [448, 768, 444, 800]]) stroke(g, [a, b, a + 3, b + 12, c, d2 - 8, c, d2], 2.2, 'rgba(110,60,40,.7)');
  // 持つ花
  stroke(g, [405, 735, 390, 660, 330, 640, 300, 600], 7, '#6f7a44');
  leaf(g, 350, 660, 70, 2.5); leaf(g, 380, 690, 60, -0.5);
  flower(g, 292, 590, 72, q.fl, 0.4); flower(g, 246, 648, 38, q.fl, 1.3);
  grain(g, W0, H0, r, 9000, 0.1);
  g.restore();
  // 内の細い金の線
  arch(34); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); arch(24); g.strokeStyle = '#f3dc98'; g.lineWidth = 3; g.stroke();
  for (let i = 0; i < 40; i++) { const t = i / 40; const y = 380 + t * 740; dot(g, 24, y, 5, '#f4e2a8'); dot(g, W0 - 24, y, 5, '#f4e2a8'); }
  g.restore();
}
const goddessTex = (v) => once('god' + v, () => canvasTex(1024, (g, s) => goddess(g, s, v)));

// ── 背の繰り返し模様 ─────────────────────────
const PATTERNS = {
  street: { bg: ['#1d2450', '#29315e'], line: 'rgba(160,170,220,.2)', fl: 'snow', s: 20, n: 6 },
  morning: { bg: ['#efe2c0', '#e7d0ac'], line: 'rgba(132,140,82,.55)', fl: 'lily', s: 56, n: 6 },
  noon: { bg: ['#d9a552', '#c88440'], line: 'rgba(120,56,26,.55)', fl: 'poppy', s: 54, n: 7 },
  evening: { bg: ['#80698c', '#6a5478'], line: 'rgba(226,190,112,.55)', fl: 'vine', s: 50, n: 7 },
  night: { bg: ['#202a58', '#161d40'], line: 'rgba(188,200,236,.42)', fl: 'snow', s: 46, n: 6 },
  rose: { bg: ['#6a4a30', '#3c2a3c'], line: 'rgba(240,206,120,.5)', fl: 'star', s: 34, n: 12 },
};
function pattern(g, s, name) {
  const q = PATTERNS[name], r = rng(name.length * 31 + name.charCodeAt(0));
  g.fillStyle = q.bg[0]; g.fillRect(0, 0, s, s);
  const all = (f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
  // 地の色むら。刷りの濃淡
  for (let i = 0; i < 7; i++) { const x = r() * s, y = r() * s, R = 160 + r() * 200, c = C(q.bg[1]).getStyle().replace('rgb(', '').replace(')', ''); all(() => { const m = g.createRadialGradient(x, y, 0, x, y, R); m.addColorStop(0, `rgba(${c},.8)`); m.addColorStop(1, `rgba(${c},0)`); g.fillStyle = m; g.fillRect(x - R, y - R, R * 2, R * 2); }); }
  // 蔓
  const vines = [];
  for (let i = 0; i < 6; i++) vines.push([i * s / 6 + r() * 60, r() * s, r() < 0.5 ? -1 : 1]);
  all(() => { for (const [x, y, d] of vines) { stroke(g, [x, y, x + 200 * d, y + 80, x - 120 * d, y + 240, x + 60 * d, y + 380], 7, q.line); stroke(g, [x + 60 * d, y + 190, x + 200 * d, y + 150, x + 190 * d, y + 40, x + 110 * d, y + 70], 4, q.line); stroke(g, [x + 110 * d, y + 70, x + 80 * d, y + 100, x + 120 * d, y + 130, x + 138 * d, y + 100], 3, q.line); } });
  const pts = [];
  for (let i = 0; i < q.n; i++) pts.push([(i % 3 + 0.5) * s / 3 + (r() - 0.5) * 120, (Math.floor(i / 3) + 0.5) * s / Math.ceil(q.n / 3) + (r() - 0.5) * 100, q.s * (0.7 + r() * 0.6), r() * 7]);
  all(() => { for (const [x, y, sz, a] of pts) { if (name !== 'street') { leaf(g, x, y, sz * 1.7, a + 1, name === 'night' ? '#4a5e90' : name === 'evening' ? '#9a8a52' : '#98a268'); leaf(g, x, y, sz * 1.5, a + 3.6, name === 'night' ? '#3c4e80' : name === 'noon' ? '#8a8440' : '#a8ae78'); } flower(g, x, y, sz, q.fl, a); } });
  if (name === 'night' || name === 'rose') for (let i = 0; i < 60; i++) flower(g, r() * s, r() * s, 6 + r() * 12, 'star', r());
  // 金の細い点の帯
  for (let i = 0; i < 260; i++) dot(g, r() * s, r() * s, 1.5 + r() * 2.5, 'rgba(236,206,130,.55)');
  grain(g, s, s, r, 8000, 0.08);
}

// ── 冬の夜の劇場の壁 ─────────────────────────
function theater(g, s) {
  const r = rng(5);
  g.clearRect(0, 0, s, s);
  const W = 1024, H = 1024;
  // 屋根と軒。下は灯のにじむ石の壁
  const roof = (x, y, w, h) => { g.fillStyle = '#2a2d4a'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w * 0.12, y); g.lineTo(x + w * 0.88, y); g.lineTo(x + w, y + h); g.fill(); g.fillStyle = '#e4e8f4'; g.fillRect(x + w * 0.1, y - 8, w * 0.8, 14); g.fillStyle = '#2a2d4a'; g.fillRect(x + w * 0.25, y - 60, 24, 54); g.fillStyle = '#e4e8f4'; g.fillRect(x + w * 0.25 - 3, y - 66, 30, 10); };
  roof(30, 210, 300, 120); roof(690, 250, 300, 120); roof(300, 130, 430, 130);
  g.fillStyle = '#6c5566'; g.fillRect(30, 320, 300, 704); g.fillRect(690, 360, 300, 664); g.fillStyle = '#8a6a68'; g.fillRect(300, 250, 430, 774);
  for (let y = 350; y < H; y += 46) { g.fillStyle = 'rgba(40,20,40,.25)'; g.fillRect(30, y, 960, 3); }
  const win = (x, y, w, h, lit) => { g.fillStyle = INK; g.beginPath(); g.moveTo(x - 8, y + h + 8); g.lineTo(x - 8, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + 8, Math.PI, 0); g.lineTo(x + w + 8, y + h + 8); g.fill(); g.fillStyle = lit ? '#f0c070' : '#3a3a62'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill(); g.fillStyle = INK; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * 0.55, w, 4); };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { win(70 + i * 90, 380 + j * 190, 50, 100, r() < 0.55); win(730 + i * 90, 420 + j * 190, 50, 100, r() < 0.55); }
  for (let i = 0; i < 4; i++) win(340 + i * 96, 320, 60, 120, i !== 2);
  // 黒猫が窓にすわる
  win(250, 380, 50, 100, true); g.fillStyle = '#160e18'; const cx = 273, cy = 480; g.beginPath(); g.ellipse(cx, cy - 18, 19, 24, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(cx + 2, cy - 48, 14, 0, TAU); g.fill(); g.beginPath(); g.moveTo(cx - 9, cy - 56); g.lineTo(cx - 8, cy - 74); g.lineTo(cx + 1, cy - 60); g.lineTo(cx + 9, cy - 75); g.lineTo(cx + 14, cy - 52); g.fill(); stroke(g, [cx - 14, cy, cx - 40, cy + 8, cx - 38, cy - 20, cx - 26, cy - 26], 7, '#160e18'); dot(g, cx - 3, cy - 49, 3, '#f0d060'); dot(g, cx + 8, cy - 49, 3, '#f0d060');
  // ひさしと柱
  g.fillStyle = '#b8923f'; g.fillRect(300, 480, 430, 26); g.fillStyle = INK; g.fillRect(300, 506, 430, 8);
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#9a3a40' : '#c2685a'; g.beginPath(); g.moveTo(300 + i * 30.7, 514); g.lineTo(330.7 + i * 30.7, 514); g.arc(315.3 + i * 30.7, 514, 15.3, 0, Math.PI); g.fill(); }
  for (const x of [330, 430, 600, 700]) { g.fillStyle = '#d8c4a0'; g.fillRect(x - 12, 530, 24, 494); g.fillStyle = INK; g.fillRect(x - 14, 530, 3, 494); g.fillRect(x + 12, 530, 3, 494); }
  // 石の目地、軒の歯飾り、窓あかりと窓台の雪
  for (let y = 350, k = 0; y < H; y += 46, k++) for (let x = 30 + (k % 2) * 45; x < 990; x += 90) { g.fillStyle = 'rgba(40,20,40,.18)'; g.fillRect(x, y, 3, 46); }
  for (let x = 304; x < 726; x += 22) { g.fillStyle = '#e8d8b4'; g.fillRect(x, 262, 12, 18); g.fillStyle = INK; g.fillRect(x, 280, 12, 3); }
  const glow = (x, y, R, a) => { const m = g.createRadialGradient(x, y, 0, x, y, R); m.addColorStop(0, `rgba(255,200,110,${a})`); m.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = m; g.fillRect(x - R, y - R, R * 2, R * 2); };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const [x, y] of [[70 + i * 90, 380 + j * 190], [730 + i * 90, 420 + j * 190]]) { glow(x + 25, y + 60, 62, 0.16); g.fillStyle = '#e4e8f4'; g.beginPath(); g.roundRect(x - 10, y + 104, 70, 11, 5); g.fill(); }
  // 入口の大きなアーチと電球の列
  g.lineCap = 'round';
  for (const [R, w, c] of [[178, 30, INK], [178, 20, '#c99a3c'], [150, 8, '#e8d8b4']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(515 - R, H); g.lineTo(515 - R, 720); g.arc(515, 720, R, Math.PI, 0); g.lineTo(515 + R, H); g.stroke(); }
  g.fillStyle = '#3c2230'; g.beginPath(); g.moveTo(370, H); g.lineTo(370, 720); g.arc(515, 720, 145, Math.PI, 0); g.lineTo(660, H); g.fill(); glow(515, 800, 210, 0.75);
  for (let i = 0; i <= 18; i++) { const a = Math.PI + i / 18 * Math.PI, x = 515 + Math.cos(a) * 178, y = 720 + Math.sin(a) * 178; glow(x, y, 20, 0.8); dot(g, x, y, 6, '#fff2c8'); }
  for (let i = 0; i < 22; i++) { const x = 308 + i * 19.6; glow(x, 493, 16, 0.7); dot(g, x, 493, 4.5, '#fff2c8'); }
  flower(g, 515, 640, 40, 'star', 0); for (const x of [470, 560]) flower(g, x, 655, 22, 'lily', x < 515 ? -0.4 : 0.4);
  grain(g, W, H, r, 12000, 0.14);
}

// ── 床と側面の模様 ───────────────────────────
function tileTex(name) {
  return once('floor-' + name, () => canvasTex(512, (g, s) => {
    const r = rng(name.length * 13 + 3);
    const P = { station: ['#8d86a4', '#77708e', '#d8dcec'], parlor: ['#f1e3c3', '#e3d3a8', '#a9b27a'], fair: ['#e6b864', '#d89a4c', '#b9523a'], tower: ['#b39db5', '#9c84a2', '#d6b25e'], court: ['#3e4d84', '#2f3b6c', '#dfe4f4'], main: ['#efe0c0', '#dcc690', '#b8923f'] }[name] || ['#efe0c0', '#dcc690', '#b8923f'];
    g.fillStyle = P[0]; g.fillRect(0, 0, s, s);
    if (name === 'station') {
      for (let y = 0; y < s; y += 64) for (let x = (y / 64 % 2) * 32 - 64; x < s; x += 64) { g.fillStyle = r() < 0.5 ? P[0] : P[1]; g.beginPath(); g.roundRect(x + 3, y + 3, 58, 58, 16); g.fill(); g.strokeStyle = 'rgba(30,20,50,.6)'; g.lineWidth = 3; g.stroke(); }
      for (let i = 0; i < 900; i++) dot(g, r() * s, r() * s, 1 + r() * 3, 'rgba(236,240,252,.55)');
    } else {
      // 小石の帯と、真ん中の花
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? P[0] : P[1]; g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? P[2] : '#c99a3c'; g.fillRect(i * 32 + 3, 3, 26, 26); g.fillRect(3, i * 32 + 3, 26, 26); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(i * 32 + 3, 3, 26, 26); g.strokeRect(3, i * 32 + 3, 26, 26); }
      const kind = { parlor: 'lily', fair: 'poppy', tower: 'vine', court: 'snow' }[name] || 'star';
      dot(g, 272, 272, 150, 'rgba(255,244,214,.18)', 4); dot(g, 272, 272, 112, 'rgba(0,0,0,0)', 2);
      flower(g, 272, 272, 92, kind, 0.3);
      for (const [x, y] of [[110, 110], [432, 110], [110, 432], [432, 432]]) { leaf(g, x, y, 60, Math.atan2(y - 272, x - 272), name === 'court' ? '#53669c' : '#9aa26a'); flower(g, x, y, 24, 'star', 0); }
    }
    grain(g, s, s, r, 4000, 0.12);
  }));
}
const sideTex = (name) => once('side-' + name, () => canvasTex(256, (g, s) => {
  const c = { station: '#6b4c62', parlor: '#98a070', fair: '#a85a36', tower: '#6c5478', court: '#27315e', petal: '#8a5030', cloth: '#b98a86', floor: '#8a6a5a' }[name] || '#8a6a5a', r = rng(17);
  g.fillStyle = c; g.fillRect(0, 0, s, s);
  g.fillStyle = '#c99a3c'; g.fillRect(0, 0, s, 30); g.fillStyle = INK; g.fillRect(0, 30, s, 6);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f1e3c3' : '#6f8f8a'; g.fillRect(i * 32 + 6, 6, 20, 18); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(i * 32 + 6, 6, 20, 18); }
  for (let i = 0; i < 4; i++) { const x = i * 64 + 32; stroke(g, [x, 45, x + 46, 90, x - 40, 140, x, 196], 4, 'rgba(244,220,150,.8)'); flower(g, x, 112, 18, i % 2 ? 'lily' : 'star'); }
  grain(g, s, s, r, 1800, 0.14);
}));
const hairTex = (base, hi) => once('hair' + base, () => canvasTex(1024, (g, s) => {
  const r = rng(77);
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 190; i++) {
    const y = r() * s, a = 10 + r() * 60, ph = r() * TAU, k = 1 + Math.floor(r() * 2), w = 2 + r() * r() * 12, c = r() < 0.34 ? hi : r() < 0.5 ? hex(base, 0.55) : r() < 0.5 ? '#f2cc84' : hex(base, 1.25);
    for (const oy of [-s, 0, s]) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + oy + Math.sin(x / s * TAU * k + ph) * a); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
  }
  grain(g, s, s, r, 5000, 0.1);
}));
const veilTex = () => once('veil', () => canvasTex(512, (g, s) => {
  const r = rng(23);
  g.fillStyle = '#d9b4ae'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 30; i++) { const y = r() * s; for (const oy of [-s, 0, s]) stroke(g, [0, y + oy, s * 0.3, y + oy - 50, s * 0.7, y + oy + 50, s, y + oy], 3 + r() * 12, r() < 0.5 ? 'rgba(255,240,226,.5)' : 'rgba(130,90,130,.35)'); }
  for (let i = 0; i < 14; i++) flower(g, r() * s, r() * s, 16 + r() * 12, 'star', r());
  for (let i = 0; i < 8; i++) flower(g, r() * s, r() * s, 26, 'vine', r() - 0.5);
  grain(g, s, s, r, 3000, 0.1);
}));
// 円窓。四つの色の花びらが輪になる
const roseTex = () => once('rose', () => canvasTex(1024, (g, s) => {
  const c = s / 2, r = rng(9);
  g.fillStyle = '#4a2f24'; g.fillRect(0, 0, s, s);
  const cols = [['#e8c9a0', '#a9b27a'], ['#e0a14c', '#b9523a'], ['#9c82a8', '#c9a25c'], ['#4a5a98', '#aab8d8']];
  for (let ring = 0; ring < 4; ring++) {
    const n = [24, 16, 12, 8][ring], R1 = [0.47, 0.37, 0.27, 0.17][ring] * s, R0 = R1 - [0.1, 0.1, 0.1, 0.09][ring] * s;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + ring * 0.13, b = a + TAU / n, m = (a + b) / 2, q = cols[Math.floor(((m % TAU) + TAU) % TAU / (TAU / 4)) % 4];
      g.beginPath(); g.arc(c, c, R1, a, b); g.arc(c, c, R0, b, a, true); g.closePath(); g.fillStyle = q[(i + ring) % 2]; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
      flower(g, c + Math.cos(m) * (R0 + R1) / 2, c + Math.sin(m) * (R0 + R1) / 2, 24 - ring * 1, ['lily', 'poppy', 'vine', 'snow'][Math.floor(((m % TAU) + TAU) % TAU / (TAU / 4)) % 4], m);
    }
  }
  dot(g, c, c, s * 0.09, '#f0d98a', 10); flower(g, c, c, s * 0.075, 'star');
  for (const q of [0.47, 0.37, 0.27, 0.17]) { g.beginPath(); g.arc(c, c, q * s, 0, TAU); g.strokeStyle = '#d8ae50'; g.lineWidth = 8; g.stroke(); }
  grain(g, s, s, r, 9000, 0.1);
}));

// ── 材料 ────────────────────────────────
const std = (o) => new THREE.MeshStandardMaterial(o);
const gold = () => once('gold', () => std({ color: '#d7a94c', metalness: 0.75, roughness: 0.32, emissive: C('#3a2606'), emissiveIntensity: 0.6 }));
const ink = () => once('ink', () => std({ color: '#3b231c', roughness: 0.7 }));
const paint = (c, o = {}) => once('paint' + c + JSON.stringify(o), () => std({ color: c, roughness: 0.55, ...o }));
const flat = (c, o = {}) => once('flat' + c + JSON.stringify(o), () => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, ...o }));
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = cast; return o; };
const tinted = (g, c) => { const col = C(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
const vcol = () => once('vcol', () => std({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));

// 花の切り絵。貼って使う小さな絵
const bloomTex = (kind) => once('bloom-' + kind, () => canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); leaf(g, s / 2, s / 2, 118, 2.5, kind === 'snow' ? '#6a80b0' : '#8f9a62'); leaf(g, s / 2, s / 2, 118, 0.6, kind === 'snow' ? '#55699a' : '#a6ac76'); flower(g, s / 2, s / 2, 100, kind, 0.3); }));
const bloomMat = (kind) => once('bm-' + kind, () => new THREE.MeshBasicMaterial({ map: bloomTex(kind), alphaTest: 0.5, side: THREE.DoubleSide, color: '#d8d0c4' }));
// 花を並べた物。items は [x,y,z,大きさ,回り]
function wreath(items, kind) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bloomMat(kind), items.length), o = new THREE.Object3D();
  items.forEach(([x, y, z, s, a], i) => { o.position.set(x, y, z); o.lookAt(x + 1, y + 0.98, z + 1); o.rotateZ(a); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  return m;
}

// ── 動く物 ────────────────────────────────
// 花びら 1 枚。根元が原点で、先が +x
function petalGeo(len, wid, c) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(len * 0.25, -wid, len * 0.85, -wid * 0.9, len, 0); s.bezierCurveTo(len * 0.85, wid * 0.9, len * 0.25, wid, 0, 0);
  const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, x * x / len * 0.22 + Math.abs(y) * 0.4, y); }
  g.computeVertexNormals();
  const edge = []; for (const d of [-1, 1]) edge.push(new THREE.CatmullRomCurve3([0, 0.25, 0.55, 0.85, 1].map((k) => V3(len * k, len * k * k * 0.22 + Math.sin(Math.PI * k) * wid * 0.32 + 0.008, d * Math.sin(Math.PI * Math.pow(k, 0.8)) * wid * 0.74))));
  return mergeGeometries([tinted(g, c), ...edge.map((q) => tinted(new THREE.TubeGeometry(q, 10, 0.022, 4), '#3b231c'))]);
}
// 玉が近づくと開く花。弾く柱の上に咲く
function opener(m, kit, c1, c2, n, len, wid) {
  const g = new THREE.Group(), stem = mesh(new THREE.CylinderGeometry(m.r * 0.35, m.r * 0.6, m.tall, 8), paint('#6f7a44'));
  stem.position.y = m.tall / 2; g.add(stem);
  const rings = [[petalGeo(len, wid, c1), 0, 0.0], [petalGeo(len * 0.7, wid * 0.8, c2), Math.PI / n, 0.08]].map(([geo, turn, up]) => Array.from({ length: n }, (_, i) => {
    const hinge = new THREE.Group(), p = mesh(geo, vcol()); hinge.rotation.y = turn + i / n * TAU; hinge.position.y = m.tall + up; p.position.x = m.r * 0.25; hinge.add(p); g.add(hinge); return p;
  }));
  const heart = mesh(new THREE.SphereGeometry(m.r * 0.55, 14, 10), paint('#e0b04a', { emissive: C('#5a3a08') })); heart.position.y = m.tall + 0.1; g.add(heart);
  let k = 0;
  kit.anim.push((t, w) => {
    const b = w.ball, near = Math.hypot(b.x - m.x, b.z - m.z) < 3.2 && Math.abs(b.y - m.y) < 2 ? 1 : 0;
    k += (near - k) * 0.06;
    rings[0].forEach((p) => { p.rotation.z = 1.25 - 1.15 * k; });
    rings[1].forEach((p) => { p.rotation.z = 1.4 - 0.9 * k; });
    const a = w.t - m.hit, s = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0;
    g.position.set(m.px, m.py, m.pz); g.scale.set(1 + s, 1 - s, 1 + s);
  });
  return g;
}
function lamp(m, kit) {
  const g = new THREE.Group();
  const post = mesh(mergeGeometries([new THREE.CylinderGeometry(0.06, 0.12, m.tall + 0.9, 8).translate(0, (m.tall + 0.9) / 2, 0), new THREE.TorusGeometry(0.16, 0.03, 6, 14).rotateX(Math.PI / 2).translate(0, m.tall, 0), new THREE.ConeGeometry(0.34, 0.24, 6).translate(0, m.tall + 1.5, 0), new THREE.SphereGeometry(0.07, 8, 6).translate(0, m.tall + 1.66, 0)]), ink());
  const glass = mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.44, 6), flat('#ffd58a'), false); glass.position.y = m.tall + 1.16;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb860', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.set(2.6, 2.6, 1); halo.position.y = m.tall + 1.15; halo.userData.fx = true;
  g.add(post, glass, halo);
  kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
  return g;
}
const glowTex = () => once('glow', () => canvasTex(128, (g, s) => { g.clearRect(0, 0, s, s); const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.35, 'rgba(255,220,170,.35)'); q.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
function grapes(m, kit) {
  const g = new THREE.Group(), r = rng(41), list = [];
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - row * 1.5; i++) { const n = Math.floor(9 - row * 1.5), a = i / n * TAU + row, q = m.r * (0.95 - row * 0.16); list.push(tinted(new THREE.SphereGeometry(0.14, 8, 6).translate(Math.cos(a) * q, m.tall - 0.1 - row * 0.12 + r() * 0.05, Math.sin(a) * q), ['#7d5c96', '#94729f', '#5e4478'][(row + i) % 3])); }
  list.push(tinted(new THREE.CylinderGeometry(0.09, 0.14, m.tall, 8).translate(0, m.tall / 2, 0), '#7a5a38'));
  g.add(mesh(mergeGeometries(list), vcol()));
  for (let i = 0; i < 3; i++) { const p = mesh(petalGeo(0.7, 0.34, '#9b9a5c'), vcol()); p.position.y = m.tall + 0.05; p.rotation.set(0, i * 2.2, 0.15); g.add(p); }
  kit.anim.push((t, w) => { const a = w.t - m.hit, s = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + s, 1 - s, 1 + s); });
  return g;
}
// 月。中に小さな玉の形の花が隠れている
function moon(m, kit) {
  const g = new THREE.Group();
  const orb = mesh(new THREE.SphereGeometry(m.r, 24, 18), std({ map: once('moon', () => canvasTex(512, (g2, s) => { const r = rng(3); g2.fillStyle = '#efe6c4'; g2.fillRect(0, 0, s, s); for (let i = 0; i < 70; i++) dot(g2, r() * s, r() * s, 4 + r() * 22, 'rgba(160,150,130,.25)'); flower(g2, s * 0.62, s * 0.52, 26, 'lily'); dot(g2, s * 0.62, s * 0.52, 11, '#f3e6cf', 2); g2.fillStyle = '#b85c6a'; g2.fillRect(s * 0.62 - 11, s * 0.52 - 3, 22, 6); grain(g2, s, s, r, 3000, 0.15); })), emissive: C('#8a7a50'), emissiveIntensity: 0.5, roughness: 0.6 }));
  orb.position.y = m.tall; const stem = mesh(new THREE.CylinderGeometry(0.1, 0.16, m.tall, 8), gold()); stem.position.y = m.tall / 2;
  const ring = mesh(new THREE.TorusGeometry(m.r * 1.5, 0.035, 6, 40), gold()); ring.position.y = m.tall; g.add(orb, stem, ring);
  kit.anim.push((t, w) => { ring.rotation.set(Math.PI / 2 + Math.sin(t * 0.7) * 0.4, t * 0.3, 0); const a = w.t - m.hit, s = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; g.position.set(m.px, m.py, m.pz); g.scale.setScalar(1 + s); });
  return g;
}
// 女神の頭の後ろの円環。回ってかごを運ぶ
function halo(m, kit) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.position.set(m.x, m.y, m.z); g.add(spin);
  for (const [R, t] of [[m.r + 0.55, 0.12], [m.r, 0.07], [m.r - 0.75, 0.09]]) spin.add(mesh(new THREE.TorusGeometry(R, t, 8, 72), gold()));
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.3, 0.12), std({ roughness: 0.4, metalness: 0.2 }), 64), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; o.position.set(Math.cos(a) * (m.r + 0.28), Math.sin(a) * (m.r + 0.28), 0); o.rotation.z = a; o.updateMatrix(); tiles.setMatrixAt(i, o.matrix); tiles.setColorAt(i, c.set(['#b9523a', '#efe2bd', '#6f8f8a', '#d99a40'][i % 4])); }
  tiles.castShadow = true; spin.add(tiles);
  const spokes = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = (q, b) => V3(Math.cos(a + b) * q, Math.sin(a + b) * q, 0); spokes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p(0.4, 0), p(m.r * 0.35, 0.34), p(m.r * 0.62, -0.1), p(m.r - 0.75, 0.05)]), 18, 0.05, 5)); }
  spin.add(mesh(mergeGeometries(spokes), gold()));
  const inner = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26; inner.push([Math.cos(a) * (m.r - 0.75), Math.sin(a) * (m.r - 0.75), 0.12, 0.85, a]); }
  const fl = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bloomMat('poppy'), inner.length);
  inner.forEach(([x, y, z, s, a], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, a); o.scale.setScalar(s); o.updateMatrix(); fl.setMatrixAt(i, o.matrix); }); spin.add(fl);
  const hub = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 24), gold()); hub.rotation.x = Math.PI / 2; g.add(hub);
  const axle = mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 10), ink()); axle.rotation.x = Math.PI / 2; axle.position.z = -1.1; g.add(axle);
  kit.anim.push(() => { spin.rotation.z = m.yaw; });
  return g;
}
function gondola(m, kit) {
  const g = new THREE.Group(), hw = m.hw, hd = m.hd ?? m.hw;
  const floor = mesh(new THREE.BoxGeometry(hw * 2, 0.16, hd * 2), std({ map: tileTex('fair'), roughness: 0.5 })); floor.position.y = -0.08; g.add(floor);
  const walls = [['e', hw, 0, 0.1, hd * 2], ['w', -hw, 0, 0.1, hd * 2], ['s', 0, hd, hw * 2, 0.1], ['n', 0, -hd, hw * 2, 0.1]].map(([side, x, z, wx, wz]) => { const w = mesh(new THREE.BoxGeometry(wx, m.wall, wz), gold()); w.position.set(x, m.wall / 2, z); g.add(w); return [side, w]; });
  const rods = [-1, 1].flatMap((s) => [-1, 1].map((d) => { const a = V3(s * hw * 0.95, 0, d * hd * 0.95), b = V3(0, 1.7, 0), v = b.clone().sub(a), o = new THREE.CylinderGeometry(0.028, 0.028, v.length(), 5); o.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.clone().normalize())); o.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return o; }));
  g.add(mesh(mergeGeometries(rods), ink()));
  const top = mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 20), gold()); top.position.y = 1.7; g.add(top);
  kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const [side, w] of walls) w.visible = m.open !== side; });
  return g;
}
function starDisc(m, kit) {
  const g = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(m.r, m.r * 0.92, 0.24, 64), [gold(), std({ map: once('disc', () => canvasTex(1024, (c, s) => { const r = rng(8), h = s / 2; c.fillStyle = '#1e2852'; c.fillRect(0, 0, s, s); for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(h, h, h * [0.95, 0.72, 0.48, 0.24][k], 0, TAU); c.strokeStyle = '#d9c37a'; c.lineWidth = 9; c.stroke(); } for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; flower(c, h + Math.cos(a) * h * 0.83, h + Math.sin(a) * h * 0.83, 30, i % 2 ? 'star' : 'snow', a); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; stroke(c, [h, h, h + Math.cos(a + 0.6) * h * 0.3, h + Math.sin(a + 0.6) * h * 0.3, h + Math.cos(a - 0.2) * h * 0.5, h + Math.sin(a - 0.2) * h * 0.5, h + Math.cos(a) * h * 0.7, h + Math.sin(a) * h * 0.7], 12, '#8a98c8'); flower(c, h + Math.cos(a) * h * 0.58, h + Math.sin(a) * h * 0.58, 44, 'snow', a); } flower(c, h, h, 130, 'star'); grain(c, s, s, r, 6000, 0.12); })), roughness: 0.4, emissive: C('#0c1030') }), ink()]);
  // 側面、上面、下面の順
  top.material = [top.material[0], top.material[1], top.material[2]]; top.position.y = -0.121; g.add(top);
  g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; });
  return g;
}
function mover(m, kit) {
  if (m.skin === 'lamp') return lamp(m, kit);
  if (m.skin === 'lily') return opener(m, kit, '#f6e8d2', '#f0c4a2', 6, 1.0, 0.3);
  if (m.skin === 'poppy') { const g = opener(m, kit, '#cd5a3c', '#e88a48', 5, 0.9, 0.55); return g; }
  if (m.skin === 'grape') return grapes(m, kit);
  if (m.skin === 'moon') return moon(m, kit);
  if (m.skin === 'halo') return m.type === 'wheel' ? halo(m, kit) : gondola(m, kit);
  if (m.skin === 'stars') return starDisc(m, kit);
  return null;
}

// 星の風。下から金の星が渦を巻いて上がる
function float(f, kit) {
  const n = 90, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: once('spark', () => canvasTex(128, (g, s) => { g.clearRect(0, 0, s, s); flower(g, s / 2, s / 2, 60, 'star'); })), alphaTest: 0.4, side: THREE.DoubleSide }), n), o = new THREE.Object3D(), r = rng(12);
  const seed = Array.from({ length: n }, () => [r(), r() * TAU, 0.2 + r() * 0.8, 0.5 + r()]);
  m.frustumCulled = false; m.userData.fx = true;
  const cx = f.x + f.w / 2, cz = f.z + f.d / 2;
  kit.anim.push((t) => {
    seed.forEach(([ph, a, q, s], i) => {
      const u = (ph + t * 0.28) % 1, an = a + t * 1.6 + u * 5;
      o.position.set(cx + Math.cos(an) * q * f.w * 0.55, f.y1 + u * (f.y0 - f.y1), cz + Math.sin(an) * q * f.d * 0.55);
      o.lookAt(o.position.x + 1, o.position.y + 0.98, o.position.z + 1); o.rotateZ(t * 2 + i); o.scale.setScalar(s * Math.sin(u * Math.PI)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return m;
}

// 通過の印。小石の花が灯る
function check(c, i, kit) {
  const m = new THREE.MeshBasicMaterial({ map: once('mark', () => canvasTex(512, (g, s) => { g.clearRect(0, 0, s, s); const h = s / 2; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g.save(); g.translate(h + Math.cos(a) * 224, h + Math.sin(a) * 224); g.rotate(a); g.fillStyle = k % 2 ? '#f2d488' : '#efe6d0'; g.fillRect(-18, -22, 36, 44); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(-18, -22, 36, 44); g.restore(); } flower(g, h, h, 110, 'star'); })), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, color: '#9a8c80' });
  const q = Math.min(c.w, c.d) * 0.82, o = new THREE.Mesh(new THREE.PlaneGeometry(q, q).rotateX(-Math.PI / 2), m);
  o.position.set(c.x + c.w / 2, c.h + 0.02, c.z + c.d / 2);
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.color.set(on ? '#ffffff' : '#9a8c80'); o.rotation.y = on ? t * 0.35 : 0; });
  return o;
}
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  const m = new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffdca0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const light = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), m); light.position.set(cx, G.h + 0.06, cz); light.userData.fx = true; g.add(light);
  const ring = mesh(new THREE.TorusGeometry(1.2, 0.06, 8, 64), gold()); ring.rotation.x = Math.PI / 2; ring.position.set(cx, G.h + 0.8, cz); g.add(ring);
  const stars = wreath(Array.from({ length: 10 }, (_, i) => [0, 0, 0, 0.5, i]), 'star'); g.add(stars);
  const o = new THREE.Object3D();
  kit.anim.push((t, w) => {
    ring.position.y = G.h + 0.8 + Math.sin(t * 2) * 0.25; m.opacity = 0.55 + 0.25 * Math.sin(t * 3);
    for (let i = 0; i < 10; i++) { const a = t * 0.8 + i / 10 * TAU; o.position.set(cx + Math.cos(a) * 1.2, ring.position.y, cz + Math.sin(a) * 1.2); o.lookAt(o.position.x + 1, o.position.y + 0.98, o.position.z + 1); o.scale.setScalar(0.42); o.updateMatrix(); stars.setMatrixAt(i, o.matrix); }
    stars.instanceMatrix.needsUpdate = true;
  });
  return g;
}

// ── 髪の道 ────────────────────────────────
// 道の両脇を流れる髪の束。玉が進むほど先へほどける
function strands(s, kit) {
  const r = rng(61), list = [], cols = ['#c07a3e', '#e8b46a', '#8a4a2a', '#f2cc84', '#a85c30'];
  for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, off = 0.08 + r() * r() * 1.4, ph = r() * TAU, amp = 0.15 + r() * 0.5, lift = (r() - 0.55) * 0.9, pts = [];
    const from = r() * 0.12, to = 0.88 + r() * 0.12;
    for (let i = 0; i <= 56; i++) {
      const u = from + (to - from) * i / 56, a = V3(...s.at(u, side > 0 ? 1 : 0)), c = V3(...s.at(u, 0.5)), out = a.clone().sub(c).setY(0).normalize(), far = off * (0.4 + Math.sin(u * Math.PI));
      a.addScaledVector(out, far + Math.sin(u * 17 + ph) * amp * Math.min(1, far)); a.y += lift * far + Math.sin(u * 23 + ph) * 0.1 - 0.06;
      pts.push(a);
    }
    const g = tinted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 0.03 + r() * 0.05, 4), cols[k % 5]);
    list.push(g);
  }
  const time = { value: 0 }, show = { value: 0 };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += sin(position.x*1.4+position.z*1.1+uTime*1.8)*0.07; transformed.x += sin(position.z*0.9+uTime*1.3)*0.05;');
  };
  // 束ごとに先から順に現れる
  const geo = mergeGeometries(list), each = list[0].attributes.position.count, total = geo.attributes.position.count;
  const slices = 40, per = each / slices, order = [];
  for (let sl = 0; sl < slices; sl++) for (let k = 0; k < list.length; k++) for (let v = 0; v < per; v++) order.push(k * each + sl * per + v);
  geo.setIndex(order);
  const o = mesh(geo, m); o.frustumCulled = false;
  let shown = 0.3;
  kit.anim.push((t, w) => {
    time.value = t;
    const b = w.ball, want = w.done || w.checkIndex >= 2 ? 1 : b.y > 11 && b.x < 12 && b.z < 14 ? 1 : 0.3;
    if (w.t < 0.5) shown = 0.3;
    shown += Math.sign(want - shown) * Math.min(Math.abs(want - shown), 0.008);
    geo.setDrawRange(0, Math.floor(total * shown / 3) * 3);
  });
  return o;
}

// ── 置き物 ────────────────────────────────
// 花の輪の門。通り道に立つ
function gate(x, y, z, turn, kind, R = 1.45) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const ring = mesh(new THREE.TorusGeometry(R, 0.09, 8, 56), paint('#7d8450')); ring.rotation.y = turn; g.add(ring);
  const items = [], n = 22, c = Math.cos(turn), s = Math.sin(turn);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, px = Math.cos(a) * R; if (Math.sin(a) < -0.85) continue; items.push([px * c, Math.sin(a) * R, -px * s, i % 2 ? 0.72 : 0.5, a * 3]); }
  g.add(wreath(items, kind));
  return g;
}
function build(kit) {
  const { group, anim, lv } = kit;
  const hair = lv.sheets.find((s) => s.skin === 'hair');
  group.add(strands(hair, kit));
  group.add(gate(9.2, 13.75, 3.5, Math.PI / 2, 'lily'), gate(0.6, 7.75, 14, Math.PI / 2.2, 'poppy', 1.6), gate(-4, 16.8, 3.2, 0, 'vine', 1.7), gate(2.9, 22.8, -14.5, Math.PI / 2, 'snow', 1.6));
  // 床のふちの下に垂れる花の綱
  const hang = { lily: [], poppy: [], vine: [], snow: [] }, r = rng(4);
  const swag = (kind, a, b, n, sag) => { for (let i = 0; i <= n; i++) { const u = i / n; hang[kind].push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u, 0.42 + r() * 0.34, r() * 6]); } };
  const front = (x0, z0, w, d, h, kind) => { swag(kind, [x0, h - 0.2, z0 + d + 0.08], [x0 + w, h - 0.2, z0 + d + 0.08], w * 3, 0.55); swag(kind, [x0 + w + 0.08, h - 0.2, z0], [x0 + w + 0.08, h - 0.2, z0 + d], d * 3, 0.55); };
  front(9, 1, 6, 5, 13, 'lily'); front(-7, 11, 7, 6, 7, 'poppy'); front(-7, 3, 7, 6, 16, 'vine'); front(-7, -8, 5, 4, 15.88, 'vine'); front(-6, -17, 6, 5, 21.98, 'snow'); front(3, -17, 7, 5, 21.98, 'snow');
  for (const k in hang) group.add(wreath(hang[k], k));
  // 床の下をささえる細い金の茎
  const stems = [];
  for (const [x, z, h] of [[12, 3.5, 13], [-3.5, 14, 7], [-3.5, 6, 16], [-4.5, -6, 15.88], [-3, -14.5, 22], [6.5, -14.5, 22]]) {
    const top = h - 0.3, c = new THREE.CatmullRomCurve3([V3(x, top, z), V3(x + 0.9, top - 2.4, z - 0.3), V3(x - 0.7, top - 5.4, z + 0.2), V3(x + 0.2, top - 9, z - 0.4), V3(x, top - 14, z)]);
    stems.push(new THREE.TubeGeometry(c, 48, 0.2, 8));
    for (const d of [-1, 1]) { const p = c.getPoint(0.22 + (d > 0 ? 0.16 : 0)); const q = []; for (let i = 0; i <= 20; i++) { const u = i / 20, a = u * 4.6, rr = 1.1 * (1 - u * 0.75); q.push(V3(p.x + d * (1.1 - Math.cos(a) * rr) * 0.8, p.y + Math.sin(a) * rr * 0.9, p.z - d * (1.1 - Math.cos(a) * rr) * 0.8)); } stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 30, 0.07, 6)); }
  }
  group.add(mesh(mergeGeometries(stems), gold()));
  // 絵に吸いこむ飾り絵。劇場の壁の額
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.91), new THREE.MeshBasicMaterial({ map: goddessTex(0), alphaTest: 0.5, color: '#d8ccbc' }));
  poster.position.set(11, 6.96, 13.9); group.add(poster);
  const frame = mesh(mergeGeometries([new THREE.BoxGeometry(0.2, 4.6, 0.2).translate(-1.9, 2.3, 0), new THREE.BoxGeometry(0.2, 4.6, 0.2).translate(1.9, 2.3, 0), new THREE.BoxGeometry(4, 0.24, 0.3).translate(0, 0, 0), new THREE.TorusGeometry(1.9, 0.11, 6, 40, Math.PI).translate(0, 4.6, 0)]), gold());
  frame.position.set(11, 4, 13.85); group.add(frame);
  // 飾り絵の前の印。渦の光
  const pads = [[11, 4, 16], [-4.5, 15.88, -6]].map(([x, y, z]) => {
    const m = new THREE.MeshBasicMaterial({ map: once('swirl', () => canvasTex(512, (g, s) => { g.clearRect(0, 0, s, s); const h = s / 2; for (let k = 0; k < 6; k++) { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, a = k / 6 * TAU + u * 3.4, q = 20 + u * 220; g.lineTo(h + Math.cos(a) * q, h + Math.sin(a) * q); } g.strokeStyle = 'rgba(255,224,150,.95)'; g.lineWidth = 14; g.stroke(); } flower(g, h, h, 60, 'star'); })), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), m); o.position.set(x, y + 0.025, z); group.add(o); return o;
  });
  anim.push((t, w) => { for (const p of pads) p.rotation.y = -t * (w.dwell > 0 ? 8 : 1); });
  // 竪琴。大きく打ち上げる
  const lyre = new THREE.Group(); lyre.position.set(-4.5, 15.88, -7.3);
  const arm = (d) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.3, 0), V3(d * 1.1, 0.8, 0), V3(d * 0.75, 2.2, 0), V3(d * 0.95, 3.1, 0), V3(d * 1.45, 3.35, 0), V3(d * 1.5, 2.95, 0)]), 48, 0.13, 8);
  lyre.add(mesh(mergeGeometries([arm(1), arm(-1), new THREE.BoxGeometry(2, 0.18, 0.24).translate(0, 2.75, 0), new THREE.CylinderGeometry(0.55, 0.75, 0.35, 16).translate(0, 0.18, 0)]), gold()));
  const strings = Array.from({ length: 7 }, (_, i) => { const x = -0.6 + i * 0.2, s = mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.4, 4), flat('#fff0c0'), false); s.position.set(x, 1.55, 0); lyre.add(s); return s; });
  group.add(lyre);
  anim.push((t, w) => { const on = w.kazari?.kind === 'lyre'; strings.forEach((s, i) => { s.position.z = on ? Math.sin(t * 40 + i * 2) * 0.09 * Math.max(0, 1 - w.kazari.t) : 0; }); });
  // 芥子の間の蜂
  const bee = mesh(mergeGeometries([tinted(new THREE.SphereGeometry(0.11, 10, 8).scale(1.4, 1, 1), '#e0a828'), tinted(new THREE.TorusGeometry(0.1, 0.028, 5, 12).rotateY(Math.PI / 2), '#2a1810'), tinted(new THREE.SphereGeometry(0.07, 8, 6).translate(0.17, 0.02, 0), '#2a1810'), tinted(new THREE.CircleGeometry(0.12, 10).rotateX(-1.2).translate(0, 0.14, 0.08), '#f4f0ff'), tinted(new THREE.CircleGeometry(0.12, 10).rotateX(-1.9).translate(0, 0.14, -0.08), '#f4f0ff')]), vcol()); group.add(bee);
  anim.push((t) => { const a = t * 1.3; bee.position.set(-5.2 + Math.cos(a) * 1.1, 8.1 + Math.sin(t * 9) * 0.08, 14.6 + Math.sin(a * 2) * 0.6); bee.rotation.y = -a - Math.PI / 2; });
  // 玉の形の花。朝の床の隅に一つだけ
  const odd = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: once('odd', () => canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; leaf(g, s / 2 + Math.cos(a) * 60, s / 2 + Math.sin(a) * 60, 60, a, '#f0c9a6'); } dot(g, s / 2, s / 2, 62, '#f3e6cf', 6); g.fillStyle = '#b85c6a'; g.fillRect(s / 2 - 61, s / 2 - 13, 122, 26); })), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 }));
  odd.position.set(14.3, 13.03, 1.6); group.add(odd);
  group.add(backdrop(kit));
  finale(kit);
}

// ── 背景と空気 ─────────────────────────────
const toCam = V3(1, 0.98, 1).normalize(), right = V3(1, 0, -1).normalize(), up = V3().crossVectors(toCam, right).normalize();
// 玉から見て、右へ X、上へ Y、奥へ D の位置
// 盤は回るので、画面の向きは盤の回りを打ち消して決める
const facing = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(toCam, V3(0, 0, 0), V3(0, 1, 0))), inv = new THREE.Quaternion(), off = V3(0, 0, 0);
const unturn = (parent) => parent.getWorldQuaternion(inv).invert();
const behind = (o, b, X, Y, D) => { off.set(0, 0, 0).addScaledVector(right, X).addScaledVector(up, Y).addScaledVector(toCam, -D).applyQuaternion(inv); o.position.copy(b).add(off); o.quaternion.copy(inv).multiply(facing); };
const ZONES = ['street', 'morning', 'noon', 'evening', 'night', 'rose'];
function zoneWeights(b, w) {
  const k = w.kazari, out = [0, 0, 0, 0, 0, 0];
  if (k?.kind === 'paint') { const u = ease((k.t / k.time - 0.2) / 0.5); out[0] = 1 - u; out[1] = u; return out; }
  if (k?.kind === 'lyre') { const u = ease((k.t / k.time - 0.2) / 0.6); out[3] = 1 - u; out[4] = u; return out; }
  if (b.y > 20) { const u = ease((b.x - 6) / 3); out[4] = 1 - u; out[5] = u; }
  else if (b.y > 14.6 && b.z < 12) out[3] = 1;
  else if (b.x < 1.5 && b.y < 16.8 && b.z > 3) { const u = ease((b.y - 9) / 6); out[2] = 1 - u; out[3] = u; }
  else if (b.y < 6 && b.x > 7) out[0] = 1;
  else { const u = ease((1.6 - b.x + (b.z - 12) * 0.5) / 2.4) * ease((b.z - 9) / 3); out[1] = 1 - u; out[2] = u; }
  return out;
}
// 場所ごとの絵の置き方。[右, 上, 奥, 幅]
const SPOT = { morning: [-8.2, 1.7, 9, 10.4], noon: [8.6, -2.3, 10, 10.2], evening: [12.4, 1.6, 10, 10.2], night: [-8, 0, 10, 10.2] };
function backdrop(kit) {
  const g = new THREE.Group(), now = [1, 0, 0, 0, 0, 0];
  const layers = ZONES.map((name, i) => {
    const t = canvasTex(1024, (c, s) => pattern(c, s, name)); t.repeat.set(6.6, 4.6);
    const pm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, color: name === 'morning' || name === 'noon' ? '#e8e0d4' : '#d4d0d8' });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(150, 104), pm); wall.renderOrder = -20 + i; wall.userData.fx = true; wall.frustumCulled = false; g.add(wall);
    const list = [[wall, pm]];
    const v = ['morning', 'noon', 'evening', 'night'].indexOf(name);
    if (v >= 0) {
      const [X, Y, D, wide] = SPOT[name];
      const gm = new THREE.MeshBasicMaterial({ map: goddessTex(v), transparent: true, depthWrite: false, fog: false, color: '#f0e8dc' });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * H0 / W0), gm); q.renderOrder = -10; q.userData.fx = true; q.frustumCulled = false; g.add(q);
      list.push([q, gm, X, Y, D]);
    }
    if (name === 'street') {
      const tm = new THREE.MeshBasicMaterial({ map: canvasTex(1024, theater), transparent: true, depthWrite: false, fog: false, color: '#c8c0d0' });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), tm); q.renderOrder = -10; q.userData.fx = true; q.frustumCulled = false; g.add(q);
      list.push([q, tm, -1, -5, 14]);
    }
    return { name, list, t };
  });
  // 舞い落ちる花びら。街では雪
  const N = 130, fall = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 6).scale(1, 0.62, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), r = rng(19), o = new THREE.Object3D();
  const seed = Array.from({ length: N }, () => [r() * 26 - 13, r(), r() * 14 - 7, 0.5 + r(), r() * 7]);
  fall.frustumCulled = false; fall.userData.fx = true; g.add(fall);
  const tints = ['#eef0ff', '#f6c8b0', '#d8603c', '#d8b860', '#cfd8f4', '#f4d890'].map(C), col = new THREE.Color();
  for (let i = 0; i < N; i++) fall.setColorAt(i, tints[0]);
  let first = true, last = 0;
  kit.anim.push((t, w) => {
    const b = V3(w.ball.x, w.ball.y, w.ball.z), want = zoneWeights(w.ball, w);
    const dt = w.t - last; last = w.t;
    const step = first || dt < 0 ? 1 : 1 - Math.exp(-dt * 5);
    for (let i = 0; i < 6; i++) now[i] += (want[i] - now[i]) * step;
    first = false;
    unturn(g);
    let main = 0; for (let i = 1; i < 6; i++) if (now[i] > now[main]) main = i;
    layers.forEach((L, i) => {
      const a = now[i] < 0.02 ? 0 : now[i];
      for (const [q, m, X, Y, D] of L.list) {
        q.visible = a > 0; if (!a) continue;
        // 下の場の模様は不透明のまま、上の場を重ねる
        m.opacity = X === undefined ? (i === main ? 1 : a) : a;
        if (X === undefined) { behind(q, b, 0, 0, 24); q.renderOrder = i === main ? -30 : -20 + i; } else behind(q, b, X * clamp(aspect / 1.6, 0.3, 1) - (w.ball.vx - w.ball.vz) * 0.03, Y + (aspect < 1 ? 3 : 0), D);
      }
      if (a) L.t.offset.set((b.x - b.z) * 0.012, b.y * 0.02 - (b.x + b.z) * 0.006);
    });
    seed.forEach(([x, ph, z, v, a], i) => {
      const u = (ph + t * 0.06 * v) % 1;
      o.position.set(b.x + x * 0.9 + Math.sin(t * v + a) * 0.5 - z * 0.4, b.y + 8 - u * 14, b.z - x * 0.9 + z);
      o.rotation.set(t * v * 2 + a, a, t + a); o.scale.setScalar(main === 0 ? 0.6 : 0.9 + (i % 5) * 0.14); o.updateMatrix(); fall.setMatrixAt(i, o.matrix);
      fall.setColorAt(i, col.copy(tints[main]).multiplyScalar(0.85 + (i % 4) * 0.08));
    });
    fall.instanceMatrix.needsUpdate = true; fall.instanceColor.needsUpdate = true;
  });
  return g;
}
// 終わり。四枚の絵が合わさって大きな円窓になり、幕が上がる
function finale(kit) {
  const { group, anim } = kit, all = new THREE.Group(), R = 5.2;
  const end0 = V3(13.4, 26, -14.5);
  group.add(all);
  const quads = [0, 1, 2, 3].map((v) => {
    const a0 = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][v], a = a0 + Math.PI / 4, geo = new THREE.CircleGeometry(R, 24, a0, Math.PI / 2), p = geo.attributes.position, uv = geo.attributes.uv;
    // 顔が扇の真ん中に来るように絵を当てる
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - Math.cos(a) * R * 0.55, y = p.getY(i) - Math.sin(a) * R * 0.55; uv.setXY(i, 0.5 + x / (R * 1.45), (H0 - 390) / H0 + y / (R * 1.45 * H0 / W0)); }
    const q = new THREE.Group(), pic = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: goddessTex(v), color: '#f4ece0', fog: false, side: THREE.DoubleSide }));
    const edge = new THREE.Mesh(mergeGeometries([new THREE.TorusGeometry(R, 0.14, 6, 24, Math.PI / 2).rotateZ(a0), new THREE.BoxGeometry(R, 0.14, 0.14).translate(R / 2, 0, 0).rotateZ(a0), new THREE.BoxGeometry(R, 0.14, 0.14).translate(R / 2, 0, 0).rotateZ(a0 + Math.PI / 2)]), gold());
    q.add(pic, edge); all.add(q); return [q, a];
  });
  const hub = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ map: roseTex(), fog: false })); hub.position.z = 0.1; all.add(hub);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.4, 0.2, 8, 80), gold()); all.add(rim);
  const beads = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.9), bloomMat('star'), 36), o = new THREE.Object3D();
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; o.position.set(Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4), 0.25); o.rotation.z = a; o.updateMatrix(); beads.setMatrixAt(i, o.matrix); } all.add(beads);
  // 劇場の幕
  const curtainTex = once('curtain', () => canvasTex(512, (g, s) => { const r = rng(27); g.clearRect(0, 0, s, s); for (let x = 0; x < s; x++) { const k = 0.5 + 0.5 * Math.sin(x / s * TAU * 9 + Math.sin(x / s * TAU * 2)); g.fillStyle = `rgb(${90 + k * 100 | 0},${22 + k * 30 | 0},${36 + k * 30 | 0})`; g.fillRect(x, 0, 1, s - 40); } for (let i = 0; i < 32; i++) { dot(g, i * 16 + 8, s - 40, 12, '#c99a3c', 3); g.fillStyle = '#d8ae50'; g.fillRect(i * 16 + 5, s - 34, 6, 30); } g.fillStyle = '#d8ae50'; g.fillRect(0, s - 70, s, 10); for (let i = 0; i < 6; i++) flower(g, (i + 0.5) * s / 6, s - 110, 22, 'star'); grain(g, s, s - 40, r, 4000, 0.12); }));
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshBasicMaterial({ map: curtainTex, alphaTest: 0.5, fog: false })); curtain.position.z = -0.6; all.add(curtain);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffe2a8', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); glow.position.z = -0.4; glow.userData.fx = true; all.add(glow);
  let k = 0, lift = 0, end = -1;
  anim.push((t, w) => {
        all.visible = w.done;
    curtain.visible = glow.visible = w.done;
    if (all.visible) { unturn(group); const tall = aspect < 1; behind(all, end0, tall ? 0 : 8.8, tall ? 4.6 : 2.3, 8); all.scale.setScalar(tall ? 0.64 : 0.84); curtain.scale.setScalar(tall ? 1.4 : 1); }
    if (!w.done) { end = -1; k += (0 - k) * 0.2; lift = 0; } else { if (end < 0) end = t; k = ease((t - end) / 1.3); lift = ease((t - end - 0.8) / 2); }
    const open = 1 - k;
    for (const [q, a] of quads) { q.position.set(Math.cos(a) * open * 9, Math.sin(a) * open * 9, 0); q.rotation.z = open * 0.25; }
    hub.scale.setScalar(0.01 + k); rim.scale.setScalar(1 + open * 0.55); beads.scale.copy(rim.scale);
    hub.rotation.z = t * 0.4; beads.rotation.z = t * 0.12;
    curtain.position.y = lift * 27; glow.material.opacity = 0.15 + lift * 0.75;
  });
}

// ── 場ごとの空気 ─────────────────────────
const AIR = [['#2c3566', '#ffd9a8', 2.4, 0.34], ['#e8d6b4', '#fff0d4', 2.8, 0.2], ['#d69a50', '#ffe6b0', 2.9, 0.22], ['#80688c', '#ffd8b0', 2.5, 0.3], ['#222c5c', '#c8d4ff', 2.2, 0.4], ['#7a5a48', '#ffe4b4', 2.9, 0.3]].map(([h, s, p, g]) => [C(h), C(s), p, g]);
const air = { haze: C('#2c3566'), sun: C('#ffd9a8'), power: 2.4, glow: 0.3 };
let aspect = 1.6;
function mood(t, w, { sun, haze, bloom, camera, dt }) {
  if (camera) aspect = camera.aspect;
  const z = zoneWeights(w.ball, w); let i = 0; for (let k = 1; k < 6; k++) if (z[k] > z[i]) i = k;
  const [h, s, p, g] = AIR[i], k = Math.min(1, (dt || 1 / 60) * 2);
  air.haze.lerp(h, k); air.sun.lerp(s, k); air.power += (p - air.power) * k; air.glow += (g - air.glow) * k;
  haze.color.copy(air.haze); sun.color.copy(air.sun); sun.intensity = w.done ? air.power + 0.6 : air.power; if (bloom) bloom.strength = air.glow;
}

// 低い枠は金の角棒。高い風よけは、玉が透けて見える金の格子
function rails(list) {
  const boxes = [], v3 = (a) => new THREE.Vector3(...a);
  for (const q of list) {
    const u = v3(q.u), v = v3(q.v), w = v3(q.w), [len, h] = q.e;
    const bar = (along, up, a, b, c) => boxes.push(new THREE.Matrix4().makeBasis(u.clone().multiplyScalar(a * 2), v.clone().multiplyScalar(b * 2), w.clone().multiplyScalar(c * 2)).setPosition(v3(q.c).addScaledVector(u, along).addScaledVector(v, up)));
    if (h <= 0.8) { bar(0, 0, len, h, 0.08); bar(0, h, len, 0.07, 0.11); continue; }
    for (const up of [h, -h + 0.25, -h + 0.55]) bar(0, up, len, 0.06, 0.07);
    const n = Math.max(1, Math.round(len * 2 / 1.1));
    for (let i = 0; i <= n; i++) { const x = -len + (len * 2 * i) / n; bar(x, 0, 0.045, h, 0.05); bar(x, h + 0.12, 0.11, 0.11, 0.07); }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gold(), boxes.length);
  boxes.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = im.receiveShadow = true;
  return im;
}

const FLOORS = ['station', 'parlor', 'fair', 'tower', 'court'];
export default {
  ground: -8, dust: [0.1, 0.26, '#fff0c8'],
  floor: { main: ['#ffffff', '#efe6da'], station: ['#ffffff', '#e8e4ee'], parlor: ['#ffffff', '#ece6d8'], fair: ['#ffffff', '#f0e0cc'], tower: ['#ffffff', '#e4dae8'], court: ['#ffffff', '#d8dcf0'], petal: ['#ffffff', '#fff4e4'], cloth: ['#ffffff', '#f4ecec'] },
  rail: { color: '#cda04a', metalness: 0.8, roughness: 0.3 },
  trim: { color: '#e0b456', metalness: 0.8, roughness: 0.3, emissive: '#2c1c00' },
  skirt: 0.6,
  mat(name) {
    if (name === 'petal' || name === 'hair') return once('m-hair', () => std({ map: hairTex('#b86c34', '#e8b46a'), vertexColors: true, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }));
    if (name === 'cloth' || name === 'veil') return once('m-veil', () => std({ map: veilTex(), vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
    if (name === 'rose') return once('m-rose', () => { const t = roseTex().clone(); t.needsUpdate = true; t.repeat.set(0.5, 0.5); t.offset.set(0.5 - 13.4 / 8, 0.5 + 14.5 / 8); return std({ map: t, vertexColors: true, roughness: 0.4, metalness: 0.15, emissive: C('#ffffff'), emissiveMap: t, emissiveIntensity: 0.18 }); });
    const n = FLOORS.includes(name) ? name : 'main';
    return once('m-' + n, () => std({ map: tileTex(n), vertexColors: true, roughness: 0.62, metalness: 0.08 }));
  },
  side(name) {
    const n = name === 'hair' ? 'petal' : name === 'veil' ? 'cloth' : name === 'rose' ? 'floor' : name;
    return once('s-' + n, () => std({ map: sideTex(n), roughness: 0.6, side: THREE.DoubleSide }));
  },
  mover, float, goal, check, build, mood, rails,
};
