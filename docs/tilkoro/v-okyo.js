// 子犬の寺の絵。輪郭線は引かず、にじみと筆の毛の線で描く。
import * as THREE from 'three';
import { canvasTex, rng, lin } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, PI = Math.PI;
const INK = '#17110d';
const ease = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };

// ---- 筆 ----
const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = fill; g.fill(); };
// 両端の細い一筆。かすれは細い毛を何本か重ねる
const brush = (g, x0, y0, cx, cy, x1, y1, w, col, dry = 0, r = Math.random) => {
  const at = (t) => [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1];
  const L = [], R = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, [x, y] = at(t), [a, b] = at(Math.min(1, t + 0.02)), [c, d] = at(Math.max(0, t - 0.02)), l = Math.hypot(a - c, b - d) || 1, h = w * Math.pow(Math.sin(PI * (0.06 + 0.9 * t)), 0.8) / 2;
    L.push([x - (b - d) / l * h, y + (a - c) / l * h]); R.push([x + (b - d) / l * h, y - (a - c) / l * h]);
  }
  g.fillStyle = col; g.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill();
  g.strokeStyle = col; g.lineCap = 'round';
  for (let k = 0; k < dry; k++) {
    const o = (r() - 0.5) * w * 1.5, o1 = (r() - 0.5) * w * 0.8, ext = 1 + r() * 0.12;
    g.lineWidth = 0.8 + r() * w * 0.07; g.beginPath(); g.moveTo(x0 + o, y0 + o); g.quadraticCurveTo(cx + o, cy + o1, x0 + (x1 - x0) * ext + o1, y0 + (y1 - y0) * ext + o1); g.stroke();
  }
};
// 毛の群れ。dir(x,y) の向きへ短い線を並べる
const hairs = (g, r, n, sample, dir, len, width, col) => {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const [x, y] = sample(), a = dir(x, y) + (r() - 0.5) * 0.5, l = len * (0.5 + r());
    g.strokeStyle = typeof col === 'function' ? col(x, y) : col; g.lineWidth = width * (0.5 + r());
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - Math.sin(a) * l * 0.08, y + Math.sin(a) * l * 0.5 + Math.cos(a) * l * 0.08, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
};
const wash = (g, x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
// 和紙の繊維
const fibers = (g, r, S, n, col, a = 0.25) => {
  g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = 1;
  for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, t = r() * TAU, l = 4 + r() * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(t + 0.8) * l * 0.5, y + Math.sin(t + 0.8) * l * 0.5, x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); }
  g.globalAlpha = 1;
};
const draw = (size, f, seed = 1) => canvasTex(size, (g, S) => f(g, S, rng(seed)));

// ---- 床の絵。1枚が4マス ----
const FLOORS = {
  // 磨いた縁側の板。板は x 向き
  floor: (g, S, r) => {
    for (let i = 0; i < 6; i++) {
      const y = i * S / 6, base = ['#b9854c', '#c29056', '#ad7a45'][i % 3];
      g.fillStyle = base; g.fillRect(0, y, S, S / 6);
      g.strokeStyle = 'rgba(90,50,22,0.35)';
      for (let k = 0; k < 9; k++) { const yy = y + 6 + r() * (S / 6 - 12); g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(S * 0.3, yy + (r() - 0.5) * 14, S * 0.6, yy + (r() - 0.5) * 14, S, yy); g.stroke(); }
      g.fillStyle = 'rgba(255,232,190,0.28)'; g.fillRect(0, y + 3, S, 5);
      g.fillStyle = '#4b2c16'; g.fillRect(0, y, S, 3); g.fillRect((i * 197) % S, y, 4, S / 6);
    }
  },
  // 畳。2×1 の畳を互い違いに、濃い緑のへりに金の小紋
  table: (g, S, r) => {
    const u = S / 4;
    const mat = (x, y, w, h) => {
      g.fillStyle = '#b9b56a'; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(105,100,40,0.35)'; g.lineWidth = 1.5;
      const wide = w > h;
      for (let k = 0; k < (wide ? h : w); k += 5) { g.beginPath(); if (wide) { g.moveTo(x, y + k); g.lineTo(x + w, y + k + (r() - 0.5) * 3); } else { g.moveTo(x + k, y); g.lineTo(x + k + (r() - 0.5) * 3, y + h); } g.stroke(); }
      g.fillStyle = '#24382a';
      const e = 17;
      if (wide) { g.fillRect(x, y, w, e); g.fillRect(x, y + h - e, w, e); } else { g.fillRect(x, y, e, h); g.fillRect(x + w - e, y, e, h); }
      g.fillStyle = '#c9a44e';
      for (let k = 14; k < (wide ? w : h); k += 26) for (const q of [8, (wide ? h : w) - 9]) { g.beginPath(); const px = wide ? x + k : x + q, py = wide ? y + q : y + k; g.moveTo(px - 6, py); g.lineTo(px, py - 5); g.lineTo(px + 6, py); g.lineTo(px, py + 5); g.fill(); }
      g.strokeStyle = 'rgba(60,45,20,0.6)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    };
    mat(0, 0, u * 4, u * 2); mat(0, u * 2, u * 2, u * 2); mat(u * 2, u * 2, u * 2, u * 2);
  },
  // 雪。白を残し、影だけ薄い青墨
  snow: (g, S, r) => {
    g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) wash(g, r() * S, r() * S, 40 + r() * 90, '#9fb0c4', 0.22);
    fibers(g, r, S, 500, '#8c96a6', 0.3);
    g.fillStyle = 'rgba(70,84,110,0.28)';
    for (let i = 0; i < 16; i++) { const x = 40 + i * 30, y = 90 + Math.sin(i * 0.7) * 60 + (i % 2) * 22; for (const [dx, dy, q] of [[0, 0, 8], [-9, -9, 3.5], [0, -12, 3.5], [9, -9, 3.5]]) oval(g, x + dx, y + dy, q, q * 0.9, g.fillStyle); }
  },
  // 濡れた岩。墨のにじみと白い筋
  leaf: (g, S, r) => {
    g.fillStyle = '#8b939a'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) wash(g, r() * S, r() * S, 30 + r() * 80, i % 3 ? '#27303c' : '#d9e2e6', 0.5);
    for (let i = 0; i < 30; i++) { const x = r() * S, y = r() * S; brush(g, x, y, x + 40, y - 14 + r() * 28, x + 70 + r() * 60, y + (r() - 0.5) * 30, 7 + r() * 10, i % 4 ? 'rgba(25,30,38,0.55)' : 'rgba(240,245,245,0.6)', 4, r); }
    fibers(g, r, S, 260, '#1f262e', 0.35);
  },
  // 墨の竹の道。淡い紙に節の線
  vine: (g, S, r) => {
    g.fillStyle = '#cfd3c2'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 24; i++) wash(g, r() * S, r() * S, 50 + r() * 90, '#4a5a4a', 0.28);
    for (let i = 0; i < 34; i++) { const x = r() * S, y = r() * S, a = r() * TAU, l = 45 + r() * 45; brush(g, x, y, x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l, 10 + r() * 8, 'rgba(30,42,32,0.75)', 3, r); }
    fibers(g, r, S, 300, '#394236', 0.3);
  },
  // 金ぱくの雲。四角い箔の継ぎと、雲の縁
  cloud: (g, S, r) => {
    const u = S / 5;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      g.fillStyle = `hsl(${41 + r() * 2},${70 + r() * 6}%,${46 + r() * 3}%)`; g.fillRect(i * u, j * u, u, u);
      g.fillStyle = 'rgba(255,240,180,0.45)'; g.fillRect(i * u, j * u, u, 2); g.fillRect(i * u, j * u, 2, u);
    }
    for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(130,88,22,0.4)' : 'rgba(255,240,175,0.65)'; g.fillRect(r() * S, r() * S, 1 + r(), 1 + r()); }
    g.strokeStyle = 'rgba(120,72,18,0.6)'; g.lineWidth = 4; g.lineCap = 'round';
    for (const [x, y] of [[120, 130], [380, 340], [130, 420]]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - 70 + k * 12, y + k * 14); g.bezierCurveTo(x - 30, y + k * 14, x - 26, y - 34 + k * 14, x + 4, y - 26 + k * 14); g.bezierCurveTo(x + 36, y - 40 + k * 14, x + 46, y + k * 14, x + 90 - k * 12, y + k * 14); g.stroke(); }
  },
  // 虎の背。毛並みは道の向き(縦)に、縞は横に
  nest: (g, S, r) => {
    g.fillStyle = '#d98f2e'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) wash(g, r() * S, r() * S, 40 + r() * 70, i % 2 ? '#f3c566' : '#a5541a', 0.6);
    const any = () => [r() * S, r() * S];
    hairs(g, r, 3200, any, () => PI / 2, 26, 2.4, () => ['#f6cf7a', '#b4621f', '#e9a945', '#7d3d12', '#fbe6b0'][Math.floor(r() * 5)]);
    for (let k = 0; k < 4; k++) {
      const y = 50 + k * S / 4;
      for (const s of [0, 1]) brush(g, s ? S : 0, y + (s ? 40 : 0), S / 2 + (s ? 90 : -90), y + 46, S / 2 + (s ? 20 : -20), y + (s ? 58 : 20), 46, 'rgba(24,14,8,0.92)', 14, r);
    }
    hairs(g, r, 700, any, () => PI / 2, 22, 1.4, 'rgba(255,232,180,0.55)');
  },
};

// ---- 虎の顔。1024 の画布に、中心は (512,540) ----
const inOval = (r, cx, cy, rx, ry) => () => { const a = r() * TAU, d = Math.sqrt(r()); return [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]; };
const EYES = [[368, 478], [656, 478]];
const faceTex = () => draw(1024, (g, S, r) => {
  g.clearRect(0, 0, S, S);
  const out = (x, y) => Math.atan2(y - 590, x - 512);
  // 耳
  for (const s of [-1, 1]) {
    const x = 512 + s * 290, y = 210;
    oval(g, x, y, 122, 132, '#2a170b', s * 0.5); oval(g, x, y + 14, 80, 92, '#c97b33', s * 0.5); oval(g, x - s * 6, y + 28, 52, 66, '#f1dcc0', s * 0.5);
    hairs(g, r, 500, inOval(r, x, y, 128, 138), (a, b) => Math.atan2(b - y - 40, a - x), 30, 2.6, () => (r() < 0.5 ? '#3a200e' : '#b0661f'));
    hairs(g, r, 160, inOval(r, x - s * 6, y + 46, 46, 50), () => -PI / 2 - s * 0.3, 60, 1.8, '#fdf6e8');
  }
  // 頭の地
  const q = g.createRadialGradient(512, 500, 60, 512, 560, 420); q.addColorStop(0, '#f0b452'); q.addColorStop(0.7, '#dd8f2c'); q.addColorStop(1, '#b96a1e');
  oval(g, 512, 545, 384, 348, q);
  for (let i = 0; i < 46; i++) wash(g, 180 + r() * 660, 260 + r() * 560, 40 + r() * 80, i % 2 ? '#ffd784' : '#a4501a', 0.45);
  // ほおの毛。外へはね出す
  for (const s of [-1, 1]) for (let i = 0; i < 150; i++) {
    const t = r(), a = (s > 0 ? 0 : PI) - s * (-0.25 + t * 1.15), x = 512 + Math.cos(a) * 340, y = 560 + Math.sin(a) * 300, l = 50 + r() * 95;
    brush(g, x - Math.cos(a) * 50, y - Math.sin(a) * 50, x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.4 + 8, x + Math.cos(a) * l, y + Math.sin(a) * l + 30 * t, 13 + r() * 12, ['#fdf3df', '#f7e2b4', '#e79c3a', '#fffaf0'][i % 4], 2, r);
  }
  // 白い所。目の上、口もと、あご
  const white = [[356, 392, 92, 52], [668, 392, 92, 52], [440, 706, 126, 104], [584, 706, 126, 104], [512, 815, 150, 76], [262, 640, 76, 110], [762, 640, 76, 110]];
  for (const [x, y, rx, ry] of white) { for (let k = 0; k < 3; k++) wash(g, x, y, Math.max(rx, ry) * 1.05, '#fff8ea', 0.75); oval(g, x, y, rx * 0.72, ry * 0.72, '#fdf4e2'); }
  // 毛並み
  hairs(g, r, 5200, inOval(r, 512, 545, 380, 342), out, 30, 2.4, () => ['#f9cf78', '#c36c1d', '#eaa443', '#8a4614', '#fde0a0'][Math.floor(r() * 5)]);
  for (const [x, y, rx, ry] of white) hairs(g, r, 260, inOval(r, x, y, rx, ry), out, 28, 2.2, () => (r() < 0.8 ? '#fffdf6' : '#d9c6a4'));
  // 鼻すじ
  const nose = g.createLinearGradient(0, 420, 0, 640); nose.addColorStop(0, 'rgba(255,214,130,0)'); nose.addColorStop(1, 'rgba(197,100,30,0.75)');
  g.fillStyle = nose; g.beginPath(); g.moveTo(480, 410); g.lineTo(544, 410); g.lineTo(590, 640); g.lineTo(434, 640); g.fill();
  hairs(g, r, 420, inOval(r, 512, 540, 56, 120), () => PI / 2, 22, 2, () => (r() < 0.5 ? '#f6c46a' : '#a95a1c'));
  // 縞。額は横、わきは内へ
  const stripe = (x0, y0, cx, cy, x1, y1, w) => brush(g, x0, y0, cx, cy, x1, y1, w, 'rgba(23,13,7,0.93)', 9, r);
  stripe(420, 262, 512, 232, 604, 262, 34); stripe(446, 316, 512, 296, 578, 316, 28); stripe(512, 222, 508, 290, 512, 362, 24); stripe(466, 362, 512, 350, 558, 362, 20);
  for (const s of [-1, 1]) {
    const X = (d) => 512 + s * d;
    stripe(X(150), 210, X(120), 300, X(60), 330, 30); stripe(X(232), 280, X(160), 300, X(116), 356, 26);
    stripe(X(368), 400, X(290), 388, X(246), 430, 34); stripe(X(390), 488, X(320), 476, X(250), 520, 36); stripe(X(380), 580, X(320), 566, X(262), 596, 34); stripe(X(352), 670, X(300), 650, X(240), 662, 28); stripe(X(290), 748, X(250), 726, X(196), 734, 22);
    stripe(X(64), 420, X(46), 500, X(74), 566, 16);
  }
  // 目のくぼみと目の地
  for (const [x, y] of EYES) {
    const s = x < 512 ? -1 : 1;
    oval(g, x, y, 96, 80, '#1d1008', s * 0.16); oval(g, x, y + 4, 80, 66, '#fff0c4', s * 0.16);
    const iris = g.createRadialGradient(x, y, 10, x, y, 66); iris.addColorStop(0, '#f8e06a'); iris.addColorStop(0.65, '#d9b12a'); iris.addColorStop(1, '#6f7a1c');
    oval(g, x, y + 2, 66, 63, iris);
    for (let i = 0; i < 90; i++) { const a = r() * TAU; g.strokeStyle = i % 2 ? 'rgba(120,82,8,0.5)' : 'rgba(255,246,170,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28); g.lineTo(x + Math.cos(a) * (46 + r() * 18), y + Math.sin(a) * (46 + r() * 18)); g.stroke(); }
    brush(g, x - 96, y - 6 + s * 8, x, y - 118, x + 96, y - 6 - s * 8, 30, '#150b05', 10, r);
    brush(g, x - s * 80, y + 16, x - s * 96, y + 60, x - s * 78, y + 110, 20, '#1d1008', 6, r);
  }
  // 眉の白い長い毛
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const x = 512 + s * (100 + i * 11), y = 402 - Math.sin(i / 15 * PI) * 30; brush(g, x, y, x + s * (10 + i * 3), y - 46, x + s * (40 + i * 5), y - 40 - r() * 46, 5, 'rgba(255,252,240,0.9)'); }
  // 鼻と口。口の端を上げて、にこりと
  g.fillStyle = '#c9646a'; g.beginPath(); g.moveTo(444, 624); g.bezierCurveTo(470, 598, 554, 598, 580, 624); g.bezierCurveTo(570, 670, 534, 678, 512, 696); g.bezierCurveTo(490, 678, 454, 670, 444, 624); g.fill();
  wash(g, 488, 628, 40, '#ffd4cd', 0.9);
  for (const s of [-1, 1]) oval(g, 512 + s * 38, 640, 15, 9, '#4a1a1c', s * 0.5);
  brush(g, 512, 694, 510, 716, 512, 744, 12, INK);
  for (const s of [-1, 1]) { brush(g, 512, 740, 512 + s * 56, 802, 512 + s * 128, 752, 17, INK, 4, r); brush(g, 512 + s * 112, 766, 512 + s * 140, 752, 512 + s * 140, 728, 10, INK); }
  g.fillStyle = '#d9707a'; g.beginPath(); g.moveTo(476, 762); g.bezierCurveTo(480, 828, 544, 828, 548, 762); g.bezierCurveTo(520, 780, 504, 780, 476, 762); g.fill();
  brush(g, 512, 776, 511, 792, 512, 806, 5, '#8e3541');
  // ひげの付け根
  g.fillStyle = INK; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) oval(g, 512 + s * (62 + k * 30 + i * 6), 700 + i * 24 - k * 3, 4.2, 3.6, '#3a200e');
}, 41);
// 長いひげは顔の外まで伸びるので、別の板に描く
const whiskerTex = () => draw(1024, (g, S, r) => {
  g.clearRect(0, 0, S, S);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const x = 512 + s * (50 + (i % 3) * 30), y = 468 + (i % 3) * 24 + i * 3, x1 = 512 + s * (400 + r() * 100), y1 = y - 90 + i * 34;
    brush(g, x, y, x + s * 150, y - 70 + i * 6, x1, y1, 6, i % 3 ? 'rgba(255,253,244,0.95)' : 'rgba(40,24,12,0.8)');
  }
}, 43);
const pupilTex = () => draw(256, (g) => {
  g.clearRect(0, 0, 256, 256); oval(g, 128, 128, 78, 100, '#0d0704'); oval(g, 94, 84, 30, 30, '#ffffff'); oval(g, 160, 168, 13, 13, '#fff7d8');
});
const lidTex = () => draw(256, (g, S, r) => {
  g.clearRect(0, 0, 256, 256); oval(g, 128, 128, 122, 100, '#df9230');
  hairs(g, r, 260, inOval(r, 128, 120, 116, 90), () => PI / 2, 22, 2.4, () => (r() < 0.5 ? '#f6c46a' : '#a95a1c'));
  brush(g, 14, 140, 128, 236, 242, 140, 26, '#1d1008', 6, r);
}, 47);
// 虎の胴。猫のように背を丸め、尾を立てる
const bodyTex = () => draw(1024, (g, S, r) => {
  g.clearRect(0, 0, S, S);
  const path = () => { g.beginPath(); g.moveTo(40, 900); g.bezierCurveTo(60, 560, 220, 270, 480, 230); g.bezierCurveTo(760, 200, 900, 430, 940, 640); g.bezierCurveTo(975, 780, 985, 860, 990, 900); g.closePath(); };
  // 尾
  brush(g, 840, 560, 1040, 330, 870, 90, 130, '#c97a26'); for (let i = 0; i < 6; i++) { const t = 0.2 + i * 0.13, x = (1 - t) * (1 - t) * 840 + 2 * t * (1 - t) * 1040 + t * t * 870, y = (1 - t) * (1 - t) * 560 + 2 * t * (1 - t) * 330 + t * t * 90; brush(g, x - 60, y + 10, x, y - 6, x + 62, y + 16, 26, '#1d1008', 5, r); }
  g.save(); path(); g.clip();
  const q = g.createLinearGradient(0, 200, 0, 900); q.addColorStop(0, '#c97a26'); q.addColorStop(0.6, '#e09a38'); q.addColorStop(1, '#f6dcae'); g.fillStyle = q; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) wash(g, r() * S, 200 + r() * 700, 40 + r() * 90, i % 2 ? '#ffd784' : '#8e4314', 0.5);
  const any = () => [r() * S, 200 + r() * 720];
  hairs(g, r, 6000, any, (x, y) => Math.atan2(y - 900, x - 500) + PI / 2, 36, 2.6, () => ['#f9cf78', '#a9581a', '#eaa443', '#6f340d'][Math.floor(r() * 4)]);
  for (let i = 0; i < 11; i++) { const a = -PI + 0.25 + i * 0.26, x = 505 + Math.cos(a) * 450, y = 890 + Math.sin(a) * 660; brush(g, x, y - 20, x - Math.cos(a) * 130 + 30, y - Math.sin(a) * 130, x - Math.cos(a) * (230 + r() * 90), y - Math.sin(a) * (240 + r() * 90), 52, 'rgba(23,13,7,0.92)', 14, r); }
  g.restore();
  // 輪郭は線でなく、毛でぼかす
  for (let i = 0; i < 700; i++) { const t = r(), a = -PI + t * PI, x = 505 + Math.cos(a) * 440, y = 800 + Math.sin(a) * 565; brush(g, x, y + 30, x + Math.cos(a) * 14, y + Math.sin(a) * 14, x + Math.cos(a - 0.5) * 36, y + Math.sin(a - 0.5) * 36, 5, i % 3 ? 'rgba(201,122,38,0.85)' : 'rgba(90,44,14,0.7)'); }
}, 53);
// 3D の前足や尾に貼る毛皮
const furTex = () => draw(512, (g, S, r) => {
  g.fillStyle = '#dd9332'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) wash(g, r() * S, r() * S, 40 + r() * 60, i % 2 ? '#ffd784' : '#9d4d18', 0.55);
  hairs(g, r, 2200, () => [r() * S, r() * S], () => PI / 2, 24, 2.2, () => ['#f9cf78', '#a9581a', '#eaa443', '#fde0a0'][Math.floor(r() * 4)]);
  for (let k = 0; k < 4; k++) brush(g, 0, 60 + k * 128, 200, 96 + k * 128, 380, 50 + k * 128, 34, 'rgba(23,13,7,0.9)', 10, r);
}, 59);

// ---- 子犬の毛。白地に茶のぶち ----
const coatTex = (patches, seed) => draw(256, (g, S, r) => {
  g.fillStyle = '#f7f1e6'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) wash(g, r() * S, r() * S, 20 + r() * 40, '#cdb9a0', 0.4);
  for (const [x, y, q] of patches) { for (let k = 0; k < 3; k++) wash(g, x, y, q * 1.2, '#a8682f', 0.95); oval(g, x, y, q * 0.7, q * 0.62, '#a66a34'); }
  hairs(g, r, 700, () => [r() * S, r() * S], () => PI / 2, 14, 1.3, () => (r() < 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(120,84,50,0.28)'));
}, seed);

// ---- 立体の部品 ----
const std = (map, o) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.95, metalness: 0 }, o));
const col = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, metalness: 0 }, o));
const art = (map, o) => new THREE.MeshBasicMaterial(Object.assign({ map, fog: false, transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide }, o));
const cutMat = (map, o) => new THREE.MeshBasicMaterial(Object.assign({ map, fog: false, alphaTest: 0.5, side: THREE.DoubleSide }, o));
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
// 画面の側(+x,+z)を向く立て絵。足もとを原点にする
const standee = (map, w, h, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), cutMat(map, o)); m.rotation.y = PI / 4; return m; };
const lying = (map, w, d, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), art(map, o)); m.userData.fx = true; return m; };
const BALL = new THREE.SphereGeometry(1, 16, 11);
const blob = (mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(BALL, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };

// 丸い子犬。+z が顔の向き。描画を減らすため、胴・頭・尾をそれぞれ1つの形にまとめる
const PUPS = [];
function pupGeo(parts) {
  const out = { position: [], normal: [], uv: [], color: [] }, c = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), src = BALL.toNonIndexed();
  for (const [color, x, y, z, sx, sy, sz, rz = 0] of parts) {
    const g = src.clone().applyMatrix4(M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz)));
    c.set(color || '#ffffff');
    for (let i = 0; i < g.attributes.position.count; i++) {
      for (const k of ['position', 'normal']) out[k].push(g.attributes[k].getX(i), g.attributes[k].getY(i), g.attributes[k].getZ(i));
      // ぶちを出すのは毛の所だけ。ほかは白い角を引く
      out.uv.push(color ? 0.01 : g.attributes.uv.getX(i), color ? 0.99 : g.attributes.uv.getY(i)); out.color.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], n));
  return g;
}
function pupMake(i) {
  const coat = std(coatTex([[[64, 70, 46], [196, 150, 30]], [[128, 60, 62]], [[30, 130, 40], [170, 80, 34], [220, 190, 24]], [[100, 100, 20]]][i], 61 + i), { vertexColors: true, roughness: 0.8 });
  const F = null, W_ = '#f7f1e6', K = '#160e0a', E = '#96592c', P = '#d77c80';
  const body = [[F, 0, 0.34, -0.1, 0.38, 0.33, 0.46], [F, 0, 0.36, -0.33, 0.37, 0.34, 0.3]], head = [[F, 0, 0, 0, 0.31, 0.28, 0.28], [W_, 0, -0.08, 0.23, 0.16, 0.12, 0.13], [K, 0, -0.04, 0.36, 0.055, 0.042, 0.042], [P, 0, -0.16, 0.3, 0.045, 0.028, 0.05]];
  for (const k of [-1, 1]) {
    head.push([K, k * 0.115, 0.03, 0.255, 0.043, 0.05, 0.03], ['#ffffff', k * 0.103, 0.048, 0.286, 0.013, 0.013, 0.008], [E, k * 0.27, 0.06, -0.02, 0.09, 0.17, 0.12, k * 0.6]);
    body.push([W_, k * 0.2, 0.09, 0.3, 0.11, 0.09, 0.15], [F, k * 0.27, 0.13, -0.34, 0.13, 0.13, 0.19]);
  }
  // 閉じた目は、目の玉を毛の色にして黒い弧を引く
  const shut = head.filter(([c, x, y]) => !(c === K && y === 0.03) && !(c === '#ffffff' && y > 0));
  for (const k of [-1, 1]) for (let i = -2; i <= 2; i++) shut.push([K, k * 0.115 + i * 0.022, 0.028 - (4 - i * i) * 0.007, 0.272 - i * k * 0.006, 0.017, 0.012, 0.012]);
  return { mat: coat, body: pupGeo(body), head: pupGeo(head), shut: pupGeo(shut), tail: pupGeo([[W_, 0, 0.16, 0, 0.07, 0.19, 0.07]]) };
}
let FUZZ;
// 毛の房。胴と頭を少しふくらませた殻に穴をあける
function fuzz(geo, mat) {
  const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv[i * 2] = (x + z) * 2.2; uv[i * 2 + 1] = (y - z) * 2.2;
    p.setXYZ(i, x + n.getX(i) * 0.026, y + n.getY(i) * 0.026, z + n.getZ(i) * 0.026);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  FUZZ ||= draw(256, (c, S, r) => { c.fillStyle = '#000'; c.fillRect(0, 0, S, S); hairs(c, r, 1500, () => [r() * S, r() * S], () => PI / 2, 11, 1.7, '#fff'); }, 211);
  return new THREE.Mesh(g, mat.fz ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, color: '#fff4e2', alphaMap: FUZZ, alphaTest: 0.5, emissive: '#6a5a44' }));
}
function puppy(i, s = 1, big = false) {
  const k = i % 4, P = PUPS[k] || (PUPS[k] = pupMake(k)), o = new THREE.Group(), head = new THREE.Group();
  const part = (g) => { const m = new THREE.Mesh(g, P.mat); m.castShadow = true; return m; };
  const face = part(P.head);
  head.position.set(0, 0.62, 0.28); head.add(face);
  const tail = part(P.tail); tail.position.set(0, 0.36, -0.52); tail.rotation.x = -0.7; tail.castShadow = false;
  const body = part(P.body);
  o.add(body, head, tail); o.scale.setScalar(s); o.userData = { head, tail, eyes: (open) => { face.geometry = open ? P.head : P.shut; } };
  // 毛の殻は白い毛色なので、目鼻の前には出さない
  // 締めの子犬は数が多いので、頭の影を省いて描画数を抑える
  if (big) { o.add(fuzz(P.body, P.mat)); face.castShadow = false; }
  return o;
}
// しっぽを振り、首をかしげる
const wag = (anim, p, ph, fast = 9) => anim.push((t) => { p.userData.tail.rotation.z = Math.sin(t * fast + ph) * 0.55; p.userData.head.rotation.z = Math.sin(t * 1.3 + ph) * 0.14; });

// ---- 景色の絵 ----
// にじんだ地面。縁は透けて消える
const groundTex = (base, stains, extra, seed, fade = true) => draw(1024, (g, S, r) => {
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 110; i++) wash(g, r() * S, r() * S, 40 + r() * 150, stains[i % stains.length], 0.3 + r() * 0.3);
  fibers(g, r, S, 2400, '#6e5a44', 0.25);
  extra?.(g, S, r);
  if (!fade) return;
  g.globalCompositeOperation = 'destination-in';
  const q = g.createRadialGradient(512, 512, 200, 512, 512, 510); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'source-over';
}, seed);
const kumo = (g, r, x, y, w, h, gold) => {
  const lane = (dx, dy, len) => { g.beginPath(); g.roundRect(x + dx - len / 2, y + dy - h / 2, len, h, h / 2); g.fill(); };
  const lanes = [[0, 0, w], [-w * 0.2, -h * 0.8, w * 0.55], [w * 0.24, h * 0.8, w * 0.62]];
  g.fillStyle = 'rgba(70,46,16,0.28)'; for (const [a, b, c] of lanes) lane(a + 7, b + 9, c);
  g.fillStyle = gold; for (const l of lanes) lane(...l);
  for (let i = 0; i < w * h / 14; i++) { g.fillStyle = ['rgba(255,244,190,0.95)', 'rgba(150,102,28,0.55)', 'rgba(255,230,140,0.85)'][i % 3]; const d = 1 + r() * 1.6; g.fillRect(x + (r() - 0.5) * w, y + (r() - 0.5) * h * 2, d, d); }
};
const bambooLeaves = (g, r, x, y, n, c) => { for (let i = 0; i < n; i++) { const a = 0.4 + r() * 2.3, l = 46 + r() * 50, px = x + (r() - 0.5) * 70, py = y + (r() - 0.5) * 50; brush(g, px, py, px + Math.cos(a) * l * 0.5 + 8, py + Math.sin(a) * l * 0.5 - 8, px + Math.cos(a) * l, py + Math.sin(a) * l, 13 + r() * 8, c, 2, r); } };
const pineTex = (seed) => draw(512, (g, S, r) => {
  g.clearRect(0, 0, S, S);
  brush(g, 240, 510, 320, 330, 230, 90, 52, '#2a211a', 16, r); brush(g, 250, 500, 320, 330, 236, 96, 20, '#54423a', 8, r);
  for (const [x, y, w] of [[240, 90, 150], [140, 190, 170], [360, 230, 160], [180, 310, 140], [370, 370, 120]]) {
    brush(g, 262, y + 50, (262 + x) / 2, y - 10, x, y + 6, 17, '#2a211a', 5, r);
    for (let i = 0; i < 90; i++) { const px = x + (r() - 0.5) * w, py = y + 8 + (r() - 0.5) * 34, a = -PI / 2 + (r() - 0.5) * 2.6; g.strokeStyle = i % 3 ? '#1f3328' : '#4d6b52'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 30, py + Math.sin(a) * 24); g.stroke(); }
    for (let i = 0; i < 9; i++) oval(g, x + (r() - 0.5) * w * 0.8, y - 14 + (r() - 0.5) * 12, 18 + r() * 22, 9 + r() * 8, '#fbfaf6');
  }
}, seed);
const fusumaTex = (kind) => draw(512, (g, S, r) => {
  g.fillStyle = '#e4c66e'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.fillStyle = `rgba(255,${230 - r() * 40},${140 - r() * 60},0.35)`; g.fillRect(i * 103, j * 103, 101, 101); }
  if (kind === 'pine') {
    brush(g, 20, 500, 180, 300, 420, 190, 46, '#2b2018', 14, r); brush(g, 190, 340, 220, 200, 120, 130, 22, '#2b2018', 8, r);
    for (const [x, y] of [[420, 180], [120, 130], [300, 250]]) { for (let i = 0; i < 160; i++) { const px = x + (r() - 0.5) * 170, py = y + (r() - 0.5) * 50; g.strokeStyle = i % 2 ? '#1f3328' : '#3f5c40'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - 0.5) * 36, py - r() * 26); g.stroke(); } for (let i = 0; i < 8; i++) oval(g, x + (r() - 0.5) * 130, y - 30 + (r() - 0.5) * 16, 24, 11, '#fcfaf2'); }
  } else {
    wash(g, 390, 130, 90, '#fff6d8', 1); oval(g, 390, 130, 52, 52, '#fff8e2');
    for (const x of [70, 150, 420]) { brush(g, x, 520, x + 18, 300, x + 6, 40, 24, 'rgba(38,48,34,0.9)', 5, r); for (let y = 130; y < 500; y += 110) brush(g, x - 8, y, x + 12, y + 8, x + 32, y - 2, 9, '#1c241a'); bambooLeaves(g, r, x + 20, 110 + r() * 90, 14, 'rgba(34,46,30,0.85)'); }
  }
  // 黒漆の枠と引き手
  g.strokeStyle = '#1b120c'; g.lineWidth = 22; g.strokeRect(0, 0, S, S); g.fillStyle = '#2a1a10'; oval(g, kind === 'pine' ? 462 : 50, 300, 16, 24, '#2a1a10');
}, kind === 'pine' ? 71 : 73);
const fallTex = () => draw(512, (g, S, r) => {
  g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, S, S);
  fibers(g, r, S, 500, '#b8b2a4', 0.35);
  // 水の筋は数本の束にして、間の白を広く残す
  for (const [x0, w, a] of [[46, 26, 0.75], [150, 10, 0.4], [262, 34, 0.55], [372, 8, 0.8], [452, 20, 0.35]]) {
    for (let i = 0; i < 7; i++) { const x = x0 + (r() - 0.5) * w * 2, y = r() * S, l = 200 + r() * 260, wide = i ? 2 + r() * 4 : w * 0.45; for (const dy of [0, -S]) brush(g, x, y + dy, x + (r() - 0.5) * 22, y + dy + l / 2, x + (r() - 0.5) * 8, y + dy + l, wide, `rgba(38,48,66,${a * (i ? 0.95 : 0.5)})`, 3, r); }
  }
});
// 滝の裾の霧
const mistTex = () => draw(512, (g, S, r) => {
  g.clearRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) wash(g, 70 + r() * 372, 300 + r() * 150, 40 + r() * 70, '#f8f6f0', 0.85);
}, 191);
// 鯉の横姿。上が口、左が背、右が腹。座標は横6.4、長さ9.4の寸法で書く
const KOI_W = 6.4, KOI_L = 9.4;
const koiTex = () => draw(1024, (g, S, r) => {
  g.clearRect(0, 0, S, S);
  const P = (x, y) => [S / 2 + x * S / KOI_W, y * S / KOI_L];
  const ink = (a) => `rgba(22,20,20,${a})`, shu = 'rgba(206,104,72,';
  const stroke = (a, c, b, w, col, dry = 0) => brush(g, ...P(...a), ...P(...c), ...P(...b), w * S / KOI_W, col, dry, r);
  const path = (pts) => { g.beginPath(); g.moveTo(...P(...pts[0])); for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...P(...pts[i]), ...P(...pts[i + 1])); g.closePath(); };
  // ひれと尾。薄墨の半透明の膜に数本の筋
  const fin = (pts, base, tips, a) => {
    const q = g.createLinearGradient(...P(...base), ...P(...tips[Math.floor(tips.length / 2)]));
    q.addColorStop(0, ink(Math.min(1, a * 1.7))); q.addColorStop(0.65, ink(a * 1.3)); q.addColorStop(1, ink(a * 0.7));
    g.fillStyle = q; path(pts); g.fill();
    for (const [x, y] of tips) stroke(base, [(base[0] + x) / 2 + (x - base[0]) * 0.08, (base[1] + y) / 2 - 0.22], [x, y], 0.09, ink(0.72), 1);
  };
  fin([[-1.0, 2.3], [-2.55, 2.6], [-2.7, 4.3], [-1.85, 4.2], [-2.0, 5.5], [-1.05, 5.1], [-0.55, 5.6]], [-0.7, 3.2], [[-2.45, 3.1], [-2.5, 4.1], [-1.85, 4.7], [-1.85, 5.35]], 0.42);
  fin([[0.85, 4.2], [1.8, 4.6], [1.85, 5.6], [1.1, 5.3], [0.55, 5.1]], [0.7, 4.4], [[1.65, 4.85], [1.75, 5.45]], 0.36);
  fin([[0.4, 5.6], [1.15, 6.0], [1.1, 6.9], [0.6, 6.4], [0.3, 6.35]], [0.35, 5.8], [[1.0, 6.7]], 0.34);
  fin([[-0.3, 6.7], [-1.0, 7.4], [-2.4, 8.9], [-0.9, 8.4], [0, 8.1], [0.7, 8.6], [2.2, 9.2], [1.2, 7.6], [0.3, 6.7]], [0, 6.7], [[-2.2, 8.75], [-1.45, 8.75], [-0.6, 8.55], [0.45, 8.7], [1.3, 9.0], [2.05, 9.1]], 0.36);
  // 胴
  const BODY = [[0.05, 0.08], [-0.45, 0.12], [-0.72, 0.85], [-1.22, 2.0], [-1.2, 3.1], [-1.12, 4.3], [-0.6, 5.4], [-0.26, 6.3], [-0.36, 7.05], [0, 6.85], [0.36, 7.05], [0.24, 6.3], [0.6, 5.4], [1.05, 4.3], [1.12, 3.1], [1.1, 1.9], [0.66, 1.0], [0.56, 0.45], [0.28, 0.22]];
  g.fillStyle = '#f6f1e4'; path(BODY); g.fill();
  g.save(); path(BODY); g.clip();
  const back = g.createLinearGradient(...P(-1.25, 0), ...P(1.0, 0));
  back.addColorStop(0, ink(0.78)); back.addColorStop(0.35, ink(0.42)); back.addColorStop(0.65, ink(0.1)); back.addColorStop(1, ink(0.02));
  g.fillStyle = back; g.fillRect(0, 0, S, S);
  for (const [x, y, rad, a] of [[-0.35, 0.55, 0.55, 0.95], [-0.5, 3.0, 0.95, 0.85], [-0.1, 3.5, 0.6, 0.7], [-0.3, 5.5, 0.6, 0.8], [0.1, 6.6, 0.45, 0.6]]) { const [X, Y] = P(x, y); wash(g, X, Y, rad * S / KOI_W, shu + '1)', a); wash(g, X + 14, Y - 10, rad * 0.6 * S / KOI_W, shu + '1)', a * 0.8); }
  // うろこ。背は濃く、腹へ行くほど淡い
  for (let row = 0; row < 24; row++) for (let i = 0; i < 11; i++) {
    const y = 1.95 + row * 0.2, x = -1.35 + i * 0.26 + (row % 2) * 0.13, k = Math.max(0, Math.min(1, (x + 1.1) / 2.1));
    const [X, Y] = P(x, y), R = 0.15 * S / KOI_W;
    wash(g, X, Y, R, '#161414', 0.4 * (1 - k));
    g.strokeStyle = ink(0.72 * Math.pow(1 - k, 1.1) + 0.07); g.lineWidth = 2 + 3.5 * (1 - k); g.beginPath(); g.ellipse(X, Y, R, R * 0.9, 0, 0.12 * PI, 0.88 * PI); g.stroke();
  }
  for (let i = 0; i < 40; i++) { const [X, Y] = P(-1.2 + r() * 0.7, 0.3 + r() * 6.3); wash(g, X, Y, 20 + r() * 50, '#14100e', 0.18); }
  g.restore();
  // 輪郭。背は太い一筆、腹は細く淡く
  stroke([0.08, 0.1], [-0.75, 0.2], [-1.0, 1.7], 0.13, ink(0.95), 4);
  stroke([-0.95, 1.5], [-1.5, 3.2], [-0.8, 5.0], 0.2, ink(0.92), 8);
  stroke([-0.85, 4.8], [-0.2, 6.2], [-0.36, 7.1], 0.13, ink(0.9), 5);
  stroke([0.58, 0.45], [0.66, 1.3], [1.08, 2.1], 0.07, ink(0.75), 2);
  stroke([1.05, 1.9], [1.35, 3.7], [0.6, 5.4], 0.07, ink(0.6), 3);
  stroke([0.65, 5.2], [0.15, 6.3], [0.36, 7.1], 0.07, ink(0.7), 2);
  // えら蓋、口、目
  stroke([-0.85, 1.35], [0.35, 2.35], [0.9, 1.35], 0.12, ink(0.85), 4);
  stroke([-0.55, 1.45], [0.25, 2.0], [0.68, 1.4], 0.05, ink(0.4));
  stroke([0.07, 0.1], [0.3, 0.3], [0.56, 0.48], 0.11, ink(0.95));
  stroke([0.12, 0.52], [0.34, 0.5], [0.54, 0.48], 0.06, ink(0.8));
  const [ex, ey] = P(-0.2, 0.8);
  oval(g, ex, ey, 36, 27, '#fbf7ea'); g.lineWidth = 7; g.strokeStyle = ink(0.95); g.stroke();
  oval(g, ex + 3, ey - 2, 19, 16, '#0e0c0c'); oval(g, ex + 9, ey - 8, 5, 4, '#ffffff');
  // 口ひげ2本
  stroke([0.5, 0.42], [2.1, -0.05], [2.4, 1.55], 0.14, ink(0.95), 1);
  stroke([0.54, 0.62], [1.7, 0.85], [1.6, 2.2], 0.11, ink(0.9), 1);
  // 胸びれは胴の上に重ね、胴が透ける
  fin([[0.55, 1.95], [2.3, 1.9], [3.15, 3.7], [2.3, 3.5], [2.2, 4.7], [1.2, 3.7], [0.35, 2.3]], [0.5, 2.1], [[2.95, 3.55], [2.6, 3.7], [2.15, 4.45], [1.7, 4.1]], 0.36);
  // 尾の先はかすれて、しぶきに溶ける
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i++) { const x = -2.5 + r() * 5, y = 8.2 + r() * 1.1, [X, Y] = P(x, y); g.lineWidth = 2 + r() * 5; g.strokeStyle = `rgba(0,0,0,${0.35 + (y - 8.2) * 0.5})`; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + x * 14, Y + 30 + r() * 40); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 5.4, y = 8.1 + r() * 1.2, [X, Y] = P(x, y), d = 2 + r() * r() * 11; oval(g, X, Y, d, d * 1.15, r() < 0.55 ? ink(0.3 + r() * 0.3) : 'rgba(255,255,252,0.95)'); }
}, 71);
const splashTex = () => draw(256, (g, S, r) => {
  g.clearRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 60 + r() * 50, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; brush(g, x, y, x + Math.cos(a + 1.4) * 22, y + Math.sin(a + 1.4) * 22, x + Math.cos(a + 2.3) * 36, y + Math.sin(a + 2.3) * 36, 6, i % 2 ? 'rgba(62,82,112,0.85)' : 'rgba(250,253,255,0.95)'); oval(g, 128 + Math.cos(a) * (d + 18), 128 + Math.sin(a) * (d + 18), 3 + r() * 3, 3 + r() * 3, i % 2 ? '#6d86a8' : '#ffffff'); }
}, 89);
// 手まりの紋。チェックと終点に置く
const temariTex = (ring) => draw(256, (g) => {
  g.clearRect(0, 0, 256, 256); g.lineCap = 'round';
  oval(g, 128, 128, 112, 112, 'rgba(255,248,232,0.8)');
  g.strokeStyle = ring; g.lineWidth = 13; g.beginPath(); g.arc(128, 128, 108, 0, TAU); g.stroke();
  for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * TAU / 12); oval(g, 0, -62, 15, 38, i % 2 ? '#c8323c' : ring); g.restore(); }
  oval(g, 128, 128, 30, 30, '#c8323c'); oval(g, 128, 128, 13, 13, '#fff8e8');
});
const pawTex = () => draw(256, (g, S, r) => {
  g.clearRect(0, 0, S, S); for (let k = 0; k < 3; k++) wash(g, 128, 150, 92, '#e8747c', 0.9);
  oval(g, 128, 158, 52, 44, '#d86a74'); for (const [x, y] of [[58, 100], [100, 62], [156, 62], [198, 100]]) oval(g, x, y, 23, 27, '#d86a74', (x - 128) / 150);
}, 97);

// ---- 虎 ----
function tiger(kit, T) {
  const o = new THREE.Group(), W = 10.6;
  o.position.set(T.x, T.y, T.z); o.scale.setScalar(1.3); o.rotation.set(-0.42, PI / 4, 0, 'YXZ');
  const dome = (x, y) => 1.7 * Math.max(0, 1 - (x * x + y * y) / (W * W * 0.2));
  const domed = (w, seg, map, lift, mat = cutMat) => {
    const g = new THREE.PlaneGeometry(w, w, seg, seg), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, dome(p.getX(i), p.getY(i)) + lift);
    return new THREE.Mesh(g, mat(map));
  };
  o.add(domed(W, 28, faceTex(), 0));
  const whisk = domed(W * 1.3, 20, whiskerTex(), 0.45, art); whisk.userData.fx = true; o.add(whisk);
  // 瞳は玉を追い、まぶたは時々と、前足の上に来たときに閉じる
  const pupil = pupilTex(), lid = lidTex(), eyes = EYES.map(([px, py]) => {
    const x = (px - 512) / 1024 * W, y = (512 - py) / 1024 * W, z = dome(x, y);
    const p = at(plane(1.0, 1.0, art(pupil)), x, y, z + 0.14), l = at(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35).translate(0, -0.675, 0), cutMat(lid)), x, y + 0.68, z + 0.2);
    p.userData.fx = true; o.add(p, l); return { p, l, x, y };
  });
  const v = new THREE.Vector3();
  let happy = 0;
  kit.anim.push((t, w) => {
    const b = w.ball, dx = b.x - T.x, dy = b.y - T.y, dz = b.z - T.z;
    // 虎の顔の向きから見た玉の位置
    v.set((dx - dz) * 0.707, dy, (dx + dz) * 0.707);
    const k = Math.min(1, 0.22 / Math.max(1, Math.hypot(v.x, v.y)) * 2.4);
    happy += ((b.y > 11 && Math.hypot(b.x - 21, b.z + 0.6) < 1.6 ? 1 : 0) - happy) * 0.06;
    const blink = Math.max(0, 1 - Math.abs((t % 4.3) - 0.15) / 0.15), shut = Math.max(0.04, blink, happy * 0.78);
    for (const e of eyes) { e.p.position.x = e.x + v.x * k * 0.34; e.p.position.y = e.y + v.y * k * 0.3; e.l.scale.y = shut; e.l.visible = shut > 0.06; }
    o.position.y = T.y + Math.sin(t * 1.1) * 0.1;
    o.rotation.z = Math.sin(t * 0.55) * 0.045;
  });
  kit.group.add(o);
  const body = plane(22, 19.5, cutMat(bodyTex())); body.position.set(T.x - 2.8, T.y + 1.8, T.z - 2.8); body.rotation.set(-0.2, PI / 4, 0, 'YXZ'); kit.group.add(body);
}
let FUR;
const furMat = () => FUR || (FUR = std(furTex()));
// 前足。上から見た絵を、ふっくらした面に貼る。+z が指先
let PAW;
function pawArt() {
  return PAW || (PAW = draw(256, (g, S, r) => {
    g.clearRect(0, 0, S, S);
    const shape = () => { g.beginPath(); g.moveTo(70, 0); g.bezierCurveTo(60, 90, 20, 130, 30, 190); for (let i = 0; i < 4; i++) { const x = 30 + i * 49; g.bezierCurveTo(x - 6, 262, x + 55, 262, x + 49, i === 3 ? 190 : 214); } g.bezierCurveTo(236, 130, 196, 90, 186, 0); g.closePath(); };
    g.save(); shape(); g.clip();
    g.fillStyle = '#de9534'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 16; i++) wash(g, r() * S, r() * S, 24 + r() * 40, i % 2 ? '#ffd27c' : '#a5521a', 0.6);
    wash(g, 128, 232, 118, '#fff4da', 1); wash(g, 128, 232, 100, '#fff4da', 1);
    hairs(g, r, 1100, () => [r() * S, r() * S], () => PI / 2, 17, 1.7, (x, y) => (y > 170 ? '#fffaf0' : ['#f9cf78', '#a9581a', '#eaa443', '#fde0a0'][Math.floor(r() * 4)]));
    for (const y of [26, 70, 116]) for (const k of [-1, 1]) brush(g, 128 + k * 100, y, 128 + k * 40, y + 30, 128 + k * 8, y + 16, 19, '#1c1009', 6, r);
    for (let i = 1; i < 4; i++) brush(g, 30 + i * 49, 250, 28 + i * 49, 220, 40 + i * 44, 186, 7, '#3a2414', 2, r);
    g.restore();
    g.strokeStyle = 'rgba(70,36,14,0.8)'; g.lineWidth = 3; shape(); g.stroke();
  }, 171));
}
let PAWM;
function paw(s = 1) {
  const o = new THREE.Group(), W = 2.7, L = 3.8;
  const g = new THREE.PlaneGeometry(W, L, 16, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (W / 2), y = p.getY(i) / (L / 2); p.setZ(i, 0.85 * Math.sqrt(Math.max(0, 1 - x * x)) * Math.min(1, (y + 1) * 3, 0.45 + (y + 1))); }
  g.rotateX(-PI / 2); g.computeVertexNormals();
  const top = new THREE.Mesh(g, PAWM || (PAWM = cutMat(pawArt()))); top.position.set(0, 0.08, -0.45); top.castShadow = true;
  o.add(top);
  o.scale.setScalar(s); return o;
}

// ---- 鯉。背に水しぶきの台を乗せて昇る ----
function koi(m, kit) {
  const o = new THREE.Group(), side = new THREE.Vector3(0.707, 0, -0.707), back = new THREE.Vector3(0.707, 0, 0.707).multiplyScalar(-0.6);
  // 1枚の絵を、背をしならせたS字に曲げる。口は玉の台のすぐ下
  const NU = 40, NV = 4, geo = new THREE.PlaneGeometry(1, 1, NV, NU), pos = geo.attributes.position;
  const body = new THREE.Mesh(geo, art(koiTex())); body.frustumCulled = false; body.userData.fx = true;
  const sway = (d, t, a) => -Math.sin(d * 0.86) * 0.9 + Math.sin(d * 0.65 - t) * a * d / KOI_L * (d / KOI_L + 0.4);
  const splash = lying(splashTex(), 2.7, 2.55, { opacity: 0.75 }); splash.position.y = 0.01;
  const N = 40, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#a9a9a6', fog: false }), N), D = new THREE.Object3D();
  drops.frustumCulled = false;
  o.add(body, splash, drops);
  let last = -1;
  kit.anim.push((t) => {
    o.position.set(m.px, m.py, m.pz);
    const phase = t * (m.going ? 9 : 2.5), amp = m.going ? 0.75 : 0.35;
    if (t !== last) {
      last = t;
      for (let j = 0; j <= NU; j++) {
        const d = j / NU * KOI_L, x = sway(d, phase, amp), k = (sway(d + 0.05, phase, amp) - x) / 0.05, l = Math.hypot(1, k);
        for (let i = 0; i <= NV; i++) {
          // 中心線の法線の向きへ横幅をとる
          const w = (i / NV - 0.5) * KOI_W, h = x + w / l;
          // 滝の面より奥へ回る所は、画面上の位置を変えずに視線の向きへ手前に出す
          const vx = 0.45 + back.x + side.x * h, out = Math.max(0, 5.3 - m.px - vx);
          pos.setXYZ(j * (NV + 1) + i, vx + out, -0.75 - d * 0.9 + w * k / l + out * 0.98, back.z + side.z * h + out);
        }
      }
      pos.needsUpdate = true;
    }
    splash.rotation.y = t * (m.going ? 2.5 : 0.4);
    for (let i = 0; i < N; i++) {
      const q = (t * 1.6 + i * 0.137) % 1, a = i * 2.39, d = 0.9 + q * (1.3 + (i % 5) * 0.25);
      D.position.set(0.4 + Math.cos(a) * d, -0.3 + Math.sin(q * PI) * 0.9 - q * 1.6 - (i % 3) * 0.5, Math.sin(a) * d); D.scale.setScalar((1 - q) * (m.going ? 1.4 : 0.6) * (0.6 + (i % 4) * 0.3)); D.updateMatrix(); drops.setMatrixAt(i, D.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  });
  return o;
}

const TMP = new THREE.Color();
const ZONE_RAIL = (x, y, z) => (y > 11.5 ? (x > 8 && z < 4 ? '#8e1f18' : '#2f3d2c') : z > 29 ? '#6a4324' : z > 19.5 ? '#231810' : z > 9 && x > 14 ? '#77806a' : '#343b46');

// 背の模様。横は腹から腹まで、縦は4.5ごとに繰り返す
const backTex = () => draw(512, (g, S, r) => {
  g.fillStyle = '#dc8f2f'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) wash(g, 110 + r() * 290, r() * S, 30 + r() * 60, i % 2 ? '#f8c465' : '#a9541b', 0.55);
  for (const x of [0, S]) for (let y = 0; y <= S; y += 64) wash(g, x, y, 120, '#fff0d0', 1);
  hairs(g, r, 3000, () => [r() * S, r() * S], () => PI / 2, 22, 2, (x) => (x < 70 || x > S - 70 ? '#fff7e4' : ['#f9cf78', '#a9581a', '#eaa443', '#fde0a0'][Math.floor(r() * 4)]));
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const y = 40 + k * 128 + (s > 0 ? 26 : 0);
    brush(g, 256 + s * 215, y + 30, 256 + s * 120, y - 14, 256 + s * 22, y + 34, 30 - (k % 2) * 8, 'rgba(26,14,8,0.93)', 9, r);
    brush(g, 256 + s * 190, y + 76, 256 + s * 140, y + 58, 256 + s * 92, y + 72, 11, 'rgba(26,14,8,0.85)', 4, r);
  }
  brush(g, 256, -20, 268, 256, 256, S + 20, 15, 'rgba(60,28,10,0.75)', 6, r);
}, 173);
function tigerBack(s) {
  const W = s.nu + 1, pos = [], uv = [], idx = [];
  const put = (p, u, v) => { pos.push(p[0], p[1], p[2]); uv.push(u, v); };
  let len = 0;
  for (let i = 0; i <= s.nu; i++) {
    const A = s.pts[i], B = s.pts[s.nv * W + i], M = s.pts[Math.max(0, i - 1)];
    len += Math.hypot(A[0] - M[0], A[2] - M[2]);
    const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz), ox = dx / l, oz = dz / l;
    const t = i / s.nu, k = Math.min(1, t * 5, (1 - t) * 4), v = len / 4.5;
    const skirt = (p, side, out, down) => [p[0] + ox * side * out * k, p[1] - down * k - 0.01, p[2] + oz * side * out * k];
    put(skirt(A, -1, 0.15, 1.9), 0, v); put(skirt(A, -1, 0.85, 1.15), 0.09, v); put(skirt(A, -1, 0.5, 0.3), 0.18, v);
    for (let j = 0; j <= s.nv; j++) put(s.pts[j * W + i], 0.24 + 0.52 * j / s.nv, v);
    put(skirt(B, 1, 0.5, 0.3), 0.82, v); put(skirt(B, 1, 0.85, 1.15), 0.91, v); put(skirt(B, 1, 0.15, 1.9), 1, v);
  }
  const n = s.nv + 7;
  for (let i = 0; i < s.nu; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const map = backTex(), m = new THREE.Mesh(g, std(map, { side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.14 }));
  m.receiveShadow = true; return m;
}

export default {
  sheet: (s) => (s.skin === 'fur' ? tigerBack(s) : null),
  ground: 1.4,
  dust: [0.05, 0.1, '#ffffff'],
  floor: Object.fromEntries(['main', 'floor', 'table', 'snow', 'leaf', 'vine', 'cloud', 'nest', 'bamboo', 'fur'].map((k) => [k, ['#ffffff', '#ffffff']])),
  trim: null,
  skirt: (w) => { const y = Math.min(w.a[1], w.b[1]); return y > 11.5 ? 2.6 : y > 5 ? 1.2 : y - 2.4; },
  mat(name) {
    const key = { bamboo: 'vine', fur: 'nest', main: 'floor' }[name] || name;
    const map = draw(512, FLOORS[key] || FLOORS.floor, key.length * 31 + 7);
    return std(map, { vertexColors: true, side: THREE.DoubleSide, roughness: key === 'floor' ? 0.55 : 0.95, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: key === 'snow' ? 0.24 : 0.12 });
  },
  side(name) {
    const key = { bamboo: 'vine', fur: 'nest', main: 'floor', nest: 'nest' }[name] || name;
    if (key === 'nest') return std(draw(256, FLOORS.nest, 29), { side: THREE.DoubleSide });
    // 画布の行は壁の高さに対応する。foot は地面に隠れる手前の行
    const foot = { floor: 96, table: 96, snow: 96, leaf: 96, vine: 160, cloud: 168 }[key] || 96;
    const map = draw(256, (g, S, r) => {
      const fade = (c0, c1) => { const q = g.createLinearGradient(0, 0, 0, foot); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(0, 0, S, S); };
      if (key === 'floor' || key === 'table') {
        fade('#17100c', '#7c8292');
        for (const x of [10, 138]) { g.fillStyle = '#8a5c34'; g.fillRect(x, 0, 18, foot - 12); g.fillStyle = 'rgba(30,16,8,0.45)'; g.fillRect(x + 12, 0, 6, foot - 12); oval(g, x + 9, foot - 10, 20, 9, '#aab0b8'); }
        g.fillStyle = '#6e4628'; g.fillRect(0, 26, S, 6); g.fillStyle = key === 'floor' ? '#a8743f' : '#3b4a34'; g.fillRect(0, 0, S, 15); g.fillStyle = 'rgba(255,230,190,0.5)'; g.fillRect(0, 2, S, 3);
        for (let i = 0; i < 30; i++) oval(g, r() * S, foot - 4 + r() * 6, 8 + r() * 16, 4 + r() * 4, '#dde1e8');
      } else if (key === 'snow') {
        fade('#fbfaf6', '#d5dae4');
        for (let i = 0; i < 40; i++) wash(g, r() * S, 20 + r() * foot, 14 + r() * 26, i % 2 ? '#8e9bb4' : '#ffffff', 0.55);
      } else if (key === 'cloud') {
        fade('#7c1a14', '#c99a32');
        for (let i = 0; i < 70; i++) { const x = r() * S; brush(g, x, 6, x + (r() - 0.5) * 14, 30 + r() * 40, x + (r() - 0.5) * 20, 50 + r() * 110, 6 + r() * 16, 'rgba(36,16,6,0.55)', 4, r); }
        for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(255,232,150,0.8)'; g.fillRect(r() * S, foot * 0.4 + r() * foot * 0.6, 1.5, 1.5); }
        g.fillStyle = '#d4a93e'; g.fillRect(0, 0, S, 7);
      } else {
        // 墨がたれて、下の紙へ溶ける
        fade('#161c24', key === 'leaf' ? '#f2f0ea' : '#24344a');
        for (let i = 0; i < 46; i++) { const x = r() * S, l = foot * (0.35 + r() * 0.55); brush(g, x, -6, x + (r() - 0.5) * 10, l * 0.5, x + (r() - 0.5) * 16, l, 7 + r() * 18, 'rgba(14,20,28,0.55)', 3, r); }
        for (let i = 0; i < 16; i++) wash(g, r() * S, foot, 30 + r() * 40, key === 'leaf' ? '#f6f4ee' : '#2c4060', 0.9);
      }
    }, key.length * 13 + 3);
    return std(map, { side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: key === 'leaf' ? 0.4 : 0.12 });
  },
  sky(g, W, H) {
    const r = rng(5), q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#d8d0bc'); q.addColorStop(1, '#bfb59e');
    g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) wash(g, r() * W, r() * H, 40 + r() * 160, i % 3 ? '#8d8572' : '#f4efe0', 0.3);
  },
  rails(rails, kit) {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), col('#ffffff', { roughness: 0.55 }), rails.length * 2), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a), c = new THREE.Color();
    rails.forEach((q, i) => {
      const color = ZONE_RAIL(...q.c);
      // 上の笠木と、下の細い貫
      for (const [k, up, thick] of [[0, q.e[1] - 0.05, 0.06], [1, -q.e[1] * 0.1, 0.028]]) {
        const p = v(q.c).addScaledVector(v(q.v), up);
        M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(thick), v(q.w).multiplyScalar(Math.min(q.e[2], thick))).setPosition(p); m.setMatrixAt(i * 2 + k, M); m.setColorAt(i * 2 + k, c.set(color));
      }
    });
    const posts = [];
    for (const q of rails) { const n = Math.max(1, Math.round(q.e[0])); for (let i = 0; i <= n; i++) posts.push([v(q.c).addScaledVector(v(q.u), -q.e[0] + 2 * q.e[0] * i / n), q.e[1], ZONE_RAIL(...q.c)]); }
    const p = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 7), col('#ffffff', { roughness: 0.55 }), posts.length);
    posts.forEach(([at0, h, color], i) => { M.makeScale(1, h * 2 + 0.04, 1).setPosition(at0); p.setMatrixAt(i, M); p.setColorAt(i, c.set(color)); });
    const out = new THREE.Group(); m.castShadow = p.castShadow = true; m.frustumCulled = p.frustumCulled = false; out.add(m, p); return out;
  },
  mover(m, kit) {
    const o = new THREE.Group(), anim = kit.anim;
    if (m.skin === 'koi') return koi(m, kit);
    if (m.skin === 'puppyrun') {
      const p = puppy(1, 0.95); o.add(p); wag(anim, p, 0, 14);
      let z = m.z, face = 0;
      anim.push((t) => { const pz = m.pz ?? m.z, px = m.px ?? m.x; if (Math.abs(pz - z) > 0.002) face = pz > z ? 0 : PI; z = pz; o.position.set(px, m.py ?? m.y, pz); p.rotation.y += (face - p.rotation.y) * 0.18; p.position.y = Math.abs(Math.sin(t * 11)) * 0.1; });
      return o;
    }
    if (m.skin === 'sleeper') {
      const p = puppy(3, 1.05); p.rotation.y = 0.5; o.add(p); o.position.set(m.x, m.y, m.z);
      const { head, tail } = p.userData; let up = 0;
      const z = standee(draw(128, (g) => { g.clearRect(0, 0, 128, 128); g.strokeStyle = '#4a3826'; g.lineWidth = 8; g.lineCap = 'round'; for (const [x, y, s] of [[14, 76, 34], [64, 34, 24], [96, 8, 16]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x + s, y + s); g.stroke(); } }), 0.8, 0.8); o.add(z);
      anim.push((t, w) => {
        up += ((Math.hypot(w.ball.x - m.x, w.ball.z - m.z) < 2.6 ? 1 : 0) - up) * 0.08;
        head.position.set(0, 0.62 - 0.34 * (1 - up), 0.28 + 0.12 * (1 - up)); tail.rotation.z = Math.sin(t * 16) * 0.6 * up; p.scale.y = 1.05 * (1 + Math.sin(t * 2.2) * 0.04 * (1 - up));
        z.visible = up < 0.3; z.position.set(0.1, 1.0 + Math.sin(t * 1.5) * 0.1, 0);
      });
      return o;
    }
    if (m.skin === 'pile') {
      // 6匹がだんごに重なって、こちらを見上げる
      const spots = [[-0.62, 0, 0.28, 0, 0.3], [0.62, 0, -0.2, 1, 1.15], [0.05, 0, 0.6, 2, 0.75], [-0.42, 0.52, -0.2, 3, 0.5], [0.3, 0.55, 0.05, 0, 1.05], [-0.04, 1.06, -0.06, 1, 0.78]];
      for (const [x, y, z, k, yaw] of spots) { const p = puppy(k, 0.93); p.position.set(x, y, z); p.rotation.y = yaw; p.userData.head.rotation.x = -0.4; o.add(p); wag(anim, p, x * 7 + y * 3, 7 + k); }
      o.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const k = m.hit > 0 && w.t - m.hit < 1 ? Math.sin((w.t - m.hit) * 18) * Math.exp(-(w.t - m.hit) * 5) : 0; o.scale.set(1 + k * 0.1, 1 - k * 0.12, 1 + k * 0.1); });
      return o;
    }
    if (m.skin === 'mound') {
      const snow = col('#fbfaf6', { emissive: '#8890a0', emissiveIntensity: 0.25 });
      o.add(blob(snow, 0, 0.1, 0, 0.45, 0.3, 0.45)); o.position.set(m.x, m.y, m.z);
      // すずめ。玉が来ると飛び立つ
      const bird = new THREE.Group(), brown = col('#8a5a34'), cream = col('#efe2c8');
      bird.add(blob(brown, 0, 0, 0, 0.14, 0.13, 0.2), blob(cream, 0, -0.03, 0.05, 0.11, 0.1, 0.14), blob(brown, 0, 0.12, 0.13, 0.1, 0.1, 0.1), blob(col('#2a1c10'), 0, 0.11, 0.23, 0.03, 0.025, 0.05));
      const wings = [-1, 1].map((k) => { const q = blob(brown, k * 0.13, 0.03, -0.02, 0.05, 0.09, 0.14); bird.add(q); return q; });
      bird.position.set(0, 0.48, 0); bird.rotation.y = 0.8; o.add(bird);
      let gone = -1;
      anim.push((t, w) => {
        if (w.t < 0.3) gone = -1;
        if (gone < 0 && Math.hypot(w.ball.x - m.x, w.ball.z - m.z) < 2.2) gone = t;
        const a = gone < 0 ? 0 : t - gone;
        bird.visible = a < 3; bird.position.set(-a * 2.2, 0.48 + a * 2.8 + (a ? 0 : Math.abs(Math.sin(t * 3)) * 0.05), -a * 2.6);
        wings.forEach((q, i) => { q.rotation.z = a ? Math.sin(t * 34) * (i ? 1 : -1) : 0; });
      });
      return o;
    }
    if (m.skin === 'tigerpaw') {
      const p = paw(1.05); p.rotation.y = 0.75; o.add(p); o.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 0.8 ? Math.sin(a * 16) * Math.exp(-a * 5) : 0; p.position.y = Math.max(0, k * 0.4) + Math.max(0, Math.sin(t * 1.4 + m.x)) * 0.05; });
      return o;
    }
    if (m.type === 'striker' && m.skin === 'paw') {
      const pad = lying(pawTex(), m.r * 2.3, m.r * 2.3); pad.position.y = 0.03; pad.rotation.y = 0; o.add(pad);
      const arm = new THREE.Group(), p = paw(0.9); p.position.z = 1.5; arm.add(p); arm.position.set(0.3, 0.05, -4.4); o.add(arm);
      o.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 0.7 ? Math.sin(Math.min(1, a / 0.7) * PI) : 0; arm.position.z = -4.4 + k * 2.2; arm.position.y = 0.05 + k * 0.35; pad.scale.setScalar(1 + Math.sin(t * 5) * 0.05); });
      return o;
    }
    if (m.type === 'striker') {
      // しなる竹
      const green = col('#5d7248', { roughness: 0.6 }), node = col('#1f2a1a');
      const pole = new THREE.Group(), curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-1.9, 0.1, 0), new THREE.Vector3(-2.5, 1.7, 0));
      pole.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.14, 8), green));
      for (let i = 1; i < 6; i++) { const q = curve.getPoint(i / 6), n = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 5, 12), node); n.position.copy(q); n.lookAt(q.clone().add(curve.getTangent(i / 6))); pole.add(n); }
      const leaves = standee(draw(256, (g, S, r) => { g.clearRect(0, 0, S, S); bambooLeaves(g, r, 128, 100, 16, 'rgba(36,54,30,0.95)'); }, 91), 1.6, 1.6); leaves.position.set(-2.5, 1.2, 0); pole.add(leaves);
      const ring = lying(temariTex('#2f4a28'), m.r * 2.1, m.r * 2.1); ring.position.y = 0.035; o.add(ring);
      pole.position.set(-0.55, 0.12, -0.35); o.add(pole); o.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 1.6 ? Math.cos(a * 14) * Math.exp(-a * 3) : 0; pole.rotation.z = -Math.max(-0.4, k) * 0.9; ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06); });
      return o;
    }
    return null;
  },
  goal(G) {
    const o = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const ring = lying(temariTex('#d9a23a'), 2.5, 2.5); o.add(ring); o.position.set(x, G.h + 0.02, z);
    return o;
  },
  check(c, i, kit) {
    const o = new THREE.Group(), map = temariTex('#d9a23a');
    for (const [a, b] of [[0, 0], [1, 1], [1, 0], [0, 1]]) {
      const m = lying(map, 0.62, 0.62); m.position.set(c.x + 0.55 + a * (c.w - 1.1), c.h + 0.016, c.z + 0.55 + b * (c.d - 1.1)); o.add(m);
      kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.rotation.y = on ? t * 0.8 : 0; m.scale.setScalar(on ? 1.35 : 0.8); });
    }
    return o;
  },
  build(kit) {
    const { group, world, anim, lv } = kit, stage = world.stage, r = rng(17);
    const add = (m, x, y, z) => { group.add(at(m, x, y, z)); return m; };

    // ---- 滝と竹林は大きなふすま絵の中。黒い枠と引き手を画面の端に置く ----
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, a: { value: 1.5 } },
      vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform float k, a; varying vec2 p;
        void main() {
          vec2 q = vec2(p.x * a, p.y);
          float d = min(a - abs(q.x), 1.0 - abs(q.y)), w = 0.07 * min(1.0, a);
          vec2 h = vec2((a - w * 1.7) - abs(q.x), q.y * 0.55);
          float ring = length(h);
          vec4 c = vec4(0.0);
          if (d < w * 1.3) c = vec4(0.45, 0.3, 0.07, 1.0);
          if (d < w) c = vec4(vec3(0.012, 0.007, 0.004) + 0.05 * smoothstep(w * 0.75, w * 0.55, d) * smoothstep(w * 0.35, w * 0.55, d), 1.0);
          float t = atan(h.y, h.x), flower = w * (0.2 + 0.09 * abs(cos(t * 3.0)));
          if (q.x > 0.0 && ring < w * 0.78) c = vec4(0.55, 0.36, 0.08, 1.0);
          if (q.x > 0.0 && ring < w * 0.62) c = vec4(0.05, 0.022, 0.008, 1.0);
          if (q.x > 0.0 && ring < flower) c = vec4(0.5, 0.33, 0.08, 1.0);
          gl_FragColor = vec4(c.rgb, c.a * k);
        }`,
    }));
    frame.frustumCulled = false; frame.userData.fx = true; frame.renderOrder = 999; group.add(frame);
    this.frame = frame.material.uniforms;

    // ---- 地面の絵。場所ごとの時刻 ----
    // 地面は白い紙1枚。場面の色は mood で掛ける
    const paper = draw(1024, (g, S, q) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) wash(g, q() * S, q() * S, 70 + q() * 150, i % 2 ? '#c4c4c8' : '#ffffff', 0.35); fibers(g, q, S, 1400, '#9a9a9a', 0.35); }, 101);
    paper.repeat.set(2, 2);
    const base = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: paper, color: '#cdd8ee', fog: false, toneMapped: false }));
    add(base, 20, 1.3, 10);
    // ground は地面の高さの設定なので、材質は別の名で持つ
    this.groundMat = base.material;
    // 広間は金箔に墨の雲
    const leafGold = draw(1024, (g, S, q) => { g.fillStyle = '#d3a237'; g.fillRect(0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(255,236,160,${q() * 0.16})`; g.fillRect(x * 128, y * 128, 127, 127); } for (let i = 0; i < 16000; i++) { g.fillStyle = q() < 0.6 ? 'rgba(255,240,170,0.8)' : 'rgba(110,74,16,0.45)'; g.fillRect(q() * S, q() * S, 1.5, 1.5); } for (let i = 0; i < 9; i++) { const x = q() * S * 0.8, y = q() * S; for (let k = 0; k < 6; k++) wash(g, x + k * 30, y + (q() - 0.5) * 24, 34 + q() * 34, '#2a1a0a', 0.45); brush(g, x - 30, y + 16, x + 70, y - 14, x + 210, y + 8, 14, 'rgba(30,18,8,0.6)', 10, q); } }, 113);
    leafGold.repeat.set(3, 3);
    const gilt = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: leafGold, fog: false, transparent: true, opacity: 0, depthWrite: false }));
    add(gilt, 13, 9.3, -11);
    this.gilt = gilt;
    const zone = (map, w, d, x, y, z, order) => { const m = lying(map, w, d, { alphaTest: 0.05 }); m.renderOrder = order; return add(m, x, y, z); };
    // 雪の庭の鳥の足あと
    zone(draw(1024, (g, S, q) => { g.clearRect(0, 0, S, S); for (let i = 0; i < 40; i++) wash(g, 170 + q() * 680, 170 + q() * 680, 40 + q() * 110, '#ffffff', 0.7); for (let i = 0; i < 90; i++) { const x = 100 + q() * 820, y = 100 + q() * 820; for (let k = 0; k < 3; k++) brush(g, x, y, x + (k - 1) * 3, y - 7, x + (k - 1) * 7, y - 9 - q() * 7, 2, 'rgba(78,86,108,0.55)'); } }, 103), 30, 30, 25, 2.45, 20, -8);
    // 月夜の竹林の地。月の明かりと墨の竹の影
    zone(draw(1024, (g, S, q) => { g.clearRect(0, 0, S, S); for (let i = 0; i < 26; i++) wash(g, 190 + q() * 640, 190 + q() * 640, 40 + q() * 110, i % 3 ? '#05080f' : '#c4d4f0', 0.55); g.strokeStyle = 'rgba(196,214,244,0.35)'; for (let i = 0; i < 60; i++) { g.lineWidth = 1 + q() * 3; const x = 150 + q() * 720, y = 150 + q() * 720, l = 30 + q() * 90; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } for (let i = 0; i < 22; i++) { const x = 180 + q() * 660, y = 260 + q() * 600; brush(g, x, y, x + 20, y - 90, x + (q() - 0.3) * 90, y - 200, 9, 'rgba(6,10,22,0.6)', 5, q); bambooLeaves(g, q, x, y - 180, 9, 'rgba(6,10,22,0.7)'); } }, 127), 30, 36, -2, 9.6, 2, -4);
    // ---- 滝の両わきの墨の崖 ----
    const cliff = (seed) => draw(512, (g, S, q) => {
      g.clearRect(0, 0, S, S);
      // 岩を下から積む。上ほど濃く、裾は霧に消える
      for (const [cx, cy, w, h] of [[250, 390, 210, 190], [190, 270, 130, 150], [310, 230, 110, 140], [245, 140, 90, 110]]) {
        const pts = []; for (let i = 0; i < 9; i++) { const a = PI + i / 8 * PI, k = 0.78 + q() * 0.34; pts.push([cx + Math.cos(a) * w * k * 0.75, cy + Math.sin(a) * h * k * 0.8]); }
        const fill = g.createLinearGradient(0, cy - h, 0, cy + 90); fill.addColorStop(0, 'rgba(38,46,60,0.92)'); fill.addColorStop(0.55, 'rgba(96,108,128,0.7)'); fill.addColorStop(1, 'rgba(160,170,186,0)');
        g.fillStyle = fill; g.beginPath(); g.moveTo(cx - w * 0.6, cy + 90); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(cx + w * 0.6, cy + 90); g.fill();
        for (let i = 0; i < 8; i++) brush(g, pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2 + (q() - 0.5) * 24, (pts[i][1] + pts[i + 1][1]) / 2 - 8, pts[i + 1][0], pts[i + 1][1], 5 + q() * 9, 'rgba(12,16,24,0.9)', 7, q);
        for (let i = 0; i < 5; i++) { const x = cx + (q() - 0.5) * w * 0.7, y = cy - h * 0.5 + q() * h * 0.3; brush(g, x, y, x + 8, y + 30, x - 6 + q() * 30, y + 60 + q() * 50, 6 + q() * 8, 'rgba(14,18,28,0.6)', 8, q); }
        for (let i = 0; i < 22; i++) { const [x, y] = pts[1 + (q() * 7 | 0)]; oval(g, x + (q() - 0.5) * 34, y + (q() - 0.5) * 18, 2 + q() * 5, 2 + q() * 3, '#0b0f16'); }
      }
      bambooLeaves(g, q, 170, 110, 7, 'rgba(20,26,36,0.85)');
      // すそは霧にちぎって消す。板の下端を見せない
      g.globalCompositeOperation = 'destination-out';
      const v = g.createLinearGradient(0, 270, 0, 480); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 270, S, S - 270);
      for (let i = 0; i < 40; i++) wash(g, q() * S, 340 + q() * 160, 40 + q() * 70, '#000000', 0.7);
      g.globalCompositeOperation = 'source-over';
    }, seed);
    for (const [z, seed] of [[20.4, 213], [7.2, 217]]) { const m = plane(7.5, 9.5, art(cliff(seed))); m.rotation.y = PI / 2; m.userData.fx = true; add(m, 4.6, 6.6, z); }


    // ---- 1 雪の朝の縁側 ----
    const shoji = draw(256, (g, S, q) => { g.fillStyle = '#f6f0df'; g.fillRect(0, 0, S, S); fibers(g, q, S, 300, '#a8987a', 0.4); g.fillStyle = '#4a3020'; for (let i = 0; i <= 4; i++) g.fillRect(i * 62, 0, 7, S); for (let j = 0; j <= 6; j++) g.fillRect(0, j * 41.5, S, 6); g.fillRect(0, S - 40, S, 40); }, 137);
    const panel = (map, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), std(map, { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18 })); m.rotation.y = ry; m.castShadow = true; return add(m, x, y + h / 2, z); };
    for (const x of [17, 27]) panel(shoji, 1.9, 1.7, x, 4, 29.9);
    for (const [x, y, z, k, s, yaw] of [[17, 4, 32.6, 2, 1, 1.5], [16.9, 4, 31.2, 3, 0.8, 1]]) { const p = add(puppy(k, s), x, y, z); p.rotation.y = yaw; wag(anim, p, x); }
    for (const [x, z, s, y] of [[13.5, 27, 5.4, 2.4], [14, 33, 4, 2.4], [38.5, 26, 5, 2.4], [26.5, 17, 4.6, 2.4], [13.8, 9.6, 5.6, 2.4], [19.5, 8.6, 4.2, 2.4], [25.8, 9.2, 5.2, 2.4], [12.6, 18.5, 3.4, 2.4], [37, 17, 5, 2.4], [42, 11, 3.8, 2.4], [33, 8, 4.4, 2.4], [44, 22, 3.2, 2.4]]) add(standee(pineTex(140 + Math.round(x)), s, s), x, y, z);

    // ---- 寺の建物。道の奥(-x)に障子とふすまの壁、柱、軒の屋根 ----
    const wood = col('#4a2e1c', { roughness: 0.7 }), under = col('#2a1d14'), snowM = col('#fbfaf6', { emissive: '#8890a0', emissiveIntensity: 0.3 });
    const tiles = draw(256, (g, S, q) => { g.fillStyle = '#39404a'; g.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) { g.fillStyle = '#20262e'; g.fillRect(i * 32, 0, 8, S); g.fillStyle = '#6c7684'; g.fillRect(i * 32 + 14, 0, 5, S); } for (let i = 0; i < 60; i++) wash(g, q() * S, q() * S * 0.55, 14 + q() * 26, '#f6f6f2', 0.8); }, 193);
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; return add(m, x, y, z); };
    const gold = fusumaTex('pine'), goldB = fusumaTex('bamboo');
    const wallRun = (x, z0, z1, kinds) => {
      const n = kinds.length, d = (z1 - z0) / n;
      kinds.forEach((k, i) => { panel(k, d - 0.08, 2.5, x, 4, z0 + d * (i + 0.5), PI / 2); });
      for (let i = 0; i <= n; i += 1) box(0.22, 3.5, 0.22, wood, x + 0.1, 5.65, z0 + d * i);
      box(0.3, 0.22, z1 - z0 + 0.3, wood, x + 0.08, 6.65, (z0 + z1) / 2);
      box(0.14, 0.5, z1 - z0, std(shoji), x, 7.0, (z0 + z1) / 2);
      box(0.5, 1.7, z1 - z0, under, x - 0.05, 3.15, (z0 + z1) / 2);
      // 軒。庭の側へ下がる瓦屋根に雪
      const roof = box(2.4, 0.18, z1 - z0 + 1.2, std(tiles, { emissive: '#ffffff', emissiveMap: tiles, emissiveIntensity: 0.15 }), x - 0.15, 7.55, (z0 + z1) / 2); roof.rotation.z = -0.3;
      box(0.45, 0.3, z1 - z0 + 1.3, snowM, x - 1.25, 7.98, (z0 + z1) / 2);
    };
    wallRun(17.6, 20.2, 29.8, [gold, shoji, goldB, shoji, gold]);
    wallRun(15.6, 30.2, 34, [shoji, shoji]);
    // 沓脱ぎ石、飛び石、縁の下の雪だまり
    const stone = std(draw(256, FLOORS.leaf, 197), { color: '#d9d9d4' });
    const rock = (x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), stone); m.scale.set(sx, sy, sz); m.castShadow = true; add(m, x, y, z); add(blob(snowM, 0, 0, 0, sx * 0.55, sy * 0.3, sz * 0.55), x - sx * 0.25, y + sy * 0.85, z - sz * 0.2); };
    rock(22, 2.75, 35, 1.3, 0.55, 0.65); rock(32.3, 2.75, 35, 1.2, 0.55, 0.65); rock(27, 2.6, 24.6, 0.65, 0.5, 1.1);
    for (const [x, z, k] of [[22.6, 36.6, 0.55], [23.8, 37.9, 0.45], [32.8, 36.7, 0.5], [34.3, 37.6, 0.6], [28.3, 25.8, 0.45], [29.2, 23.8, 0.55]]) rock(x, 2.45, z, k, 0.22, k * 0.85);
    const drifts = [[17, 34.3], [19.5, 34.5], [25.5, 34.4], [28.4, 34.2], [30, 34.4], [35.5, 34.5], [36.4, 32.6], [36.3, 30], [26.4, 29], [26.5, 21], [28.4, 30]], drift = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), snowM, drifts.length), DM = new THREE.Matrix4();
    drifts.forEach(([x, z], i) => drift.setMatrixAt(i, DM.makeScale(0.9 + (i % 3) * 0.3, 0.3, 0.55 + (i % 2) * 0.25).setPosition(x, 2.5, z)));
    drift.frustumCulled = false; group.add(drift);

    // ---- 2 座敷のふすま ----
    const sheets = [];
    const fusuma = (kind, x, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.7), new THREE.MeshBasicMaterial({ map: kind === 'pine' ? gold : goldB, fog: false, transparent: true, side: THREE.DoubleSide })); add(m, x, 5.35, 19.92); sheets.push(m); return m; };
    fusuma('pine', 17, 2); fusuma('bamboo', 19, 2); fusuma('pine', 25, 2); fusuma('bamboo', 27, 2);
    const doors = [fusuma('pine', 21, 2), fusuma('bamboo', 23, 2)]; doors.forEach((d) => { d.position.z = 19.8; });
    // 鴨居と柱も、ふすまと一緒に透ける
    const lintel = col('#3a2416', { transparent: true });
    for (const [w, h, x, y] of [[12.2, 0.24, 22, 6.82], [0.24, 2.9, 15.9, 5.45], [0.24, 2.9, 28.1, 5.45]]) sheets.push(box(w, h, 0.26, lintel, x, y, 19.9));
    let openK = 0;
    anim.push((t, w) => {
      const b = w.ball; openK += ((b.z < 27 ? 1 : 0) - openK) * 0.06;
      doors[0].position.x = 21 - openK * 1.95; doors[1].position.x = 23 + openK * 1.95;
      const fade = b.z < 20.6 && b.y < 8 ? 0 : 1;
      for (const m of sheets) { m.material.opacity += (fade - m.material.opacity) * 0.1; m.material.depthWrite = m.material.opacity > 0.9; m.visible = m.material.opacity > 0.03; }
    });

    // ---- 3 雪の庭の子犬と、こぼれた雪 ----
    for (const [x, z, s] of [[15.6, 11, 0.8], [16.2, 10.6, 0.55], [24.3, 10.6, 0.75], [15.5, 19.3, 0.5]]) add(blob(col('#fbfaf6', { emissive: '#8890a0', emissiveIntensity: 0.25 }), 0, 0, 0, s, s * 0.55, s), x, 4, z);

    // ---- 4 滝と鯉 ----
    const fall = fallTex(), water = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 10.4), new THREE.MeshBasicMaterial({ map: fall, fog: false, color: '#f2f1ec' })); water.rotation.y = PI / 2; fall.repeat.set(1, 1.2); add(water, 5.04, 7.3, 14);
    const mist = plane(9, 6, art(mistTex())); mist.rotation.y = PI / 2; mist.userData.fx = true; add(mist, 5.2, 3.6, 14);
    anim.push((t) => { fall.offset.y = (t * 0.55) % 1; });
    const foam = splashTex();
    for (let i = 0; i < 6; i++) { const m = add(lying(foam, 2, 2), 5.6 + (i % 2) * 0.5, 2.62, 11.6 + i); anim.push((t) => { m.rotation.y = t * (i % 2 ? 1 : -1); m.scale.setScalar(0.8 + Math.sin(t * 3 + i * 2) * 0.25); }); }
    const rockM = std(draw(512, FLOORS.leaf, 149));
    for (const [x, y, z, s] of [[5.3, 3, 10.8, 1.4], [5.6, 2.8, 17.4, 1.1], [13.5, 2.5, 17.6, 0.8], [9, 2.5, 18, 1], [3.6, 11.6, 17.8, 0.9]]) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), rockM); m.scale.y = 0.75; m.rotation.y = x; add(m, x, y, z); }
    // 岩の上のかえる。ときどき跳ねる
    const frog = new THREE.Group(), green = col('#4d7a36'), eye = col('#f1d34a'), black = col('#111111');
    frog.add(blob(green, 0, 0.15, 0, 0.27, 0.18, 0.32)); for (const k of [-1, 1]) frog.add(blob(eye, k * 0.13, 0.33, 0.18, 0.1, 0.1, 0.1), blob(black, k * 0.13, 0.35, 0.27, 0.045, 0.055, 0.03), blob(green, k * 0.27, 0.06, -0.08, 0.12, 0.07, 0.24));
    add(frog, 9, 3.2, 18); frog.rotation.y = 0.9;
    anim.push((t) => { const q = t % 3.4; frog.position.y = 3.22 + (q < 0.5 ? Math.sin(q / 0.5 * PI) * 0.7 : 0); });

    // ---- 5 竹と月 ----
    const green2 = col('#62784f', { roughness: 0.6 }), knot = col('#1e2a19'), stalk = new THREE.CylinderGeometry(0.13, 0.17, 1, 7), ringG = new THREE.TorusGeometry(0.16, 0.035, 4, 10).rotateX(PI / 2);
    const stalks = [[0.2, 10], [-0.9, 8.4], [0.4, 5.6], [-1.6, 4], [0.5, 1.2], [-1, -0.4], [-0.2, -3], [0.2, -6], [1.8, -6.4], [-1.8, -5], [3.6, -6.2], [-2.6, 7], [-3, 1], [0.1, 18.4], [-1.4, 14]];
    const S1 = new THREE.InstancedMesh(stalk, green2, stalks.length), K = new THREE.InstancedMesh(ringG, knot, stalks.length * 6), M = new THREE.Matrix4();
    const leaf = draw(256, (g, S, q) => { g.clearRect(0, 0, S, S); bambooLeaves(g, q, 128, 96, 26, 'rgba(30,48,30,0.95)'); }, 151), sprigs = [];
    stalks.forEach(([x, z], i) => {
      const h = 5 + r() * 4, y0 = 9.4;
      S1.setMatrixAt(i, M.makeScale(1, h, 1).setPosition(x, y0 + h / 2, z));
      for (let k = 0; k < 6; k++) K.setMatrixAt(i * 6 + k, M.makeTranslation(x, y0 + h * (k + 0.5) / 6, z));
      for (const f of [1, 0.66]) sprigs.push([x, y0 + h * f - 1.4, z]);
    });
    S1.castShadow = true; S1.frustumCulled = K.frustumCulled = false; group.add(S1, K);
    const L = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 2.4).translate(0, 1.2, 0), cutMat(leaf), sprigs.length), D = new THREE.Object3D();
    L.frustumCulled = false; group.add(L);
    anim.push((t) => { sprigs.forEach(([x, y, z], i) => { D.position.set(x, y, z); D.rotation.set(0, PI / 4, Math.sin(t * 1.2 + i) * 0.07, 'YXZ'); D.updateMatrix(); L.setMatrixAt(i, D.matrix); }); L.instanceMatrix.needsUpdate = true; });
    const moon = plane(5.2, 5.2, art(draw(512, (g, S, q) => { g.clearRect(0, 0, S, S); wash(g, 256, 256, 252, '#e8ecd8', 0.55); oval(g, 256, 256, 150, 150, '#f7f3dc'); for (let i = 0; i < 12; i++) wash(g, 160 + q() * 190, 160 + q() * 190, 20 + q() * 40, '#b9b49a', 0.5); }, 157))); moon.rotation.y = PI / 4; moon.userData.fx = true; add(moon, -7.5, 13.5, -4);

    // ---- 6 虎の大広間 ----
    tiger(kit, stage.tiger);
    // 床の金地に置く、墨の大きな払いと笹
    const sumi = draw(1024, (g, S, q) => {
      g.clearRect(0, 0, S, S);
      // 竹の幹を左右の端に。節ごとに区切る
      for (const [x0, y0, x1, y1, w] of [[50, 1010, 120, 420, 46], [150, 1020, 250, 700, 26], [985, 640, 880, 20, 40], [930, 420, 760, 30, 22]]) {
        for (let i = 0; i < 4; i++) { const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], [a, b] = at(i / 4 + 0.012), [c, d] = at((i + 1) / 4 - 0.012); brush(g, a, b, (a + c) / 2 + 3, (b + d) / 2, c, d, w * 1.5, 'rgba(18,11,6,0.86)', 9, q); const [e, f] = at((i + 1) / 4); brush(g, e - w * 0.8, f, e, f + 8, e + w * 0.8, f - 3, 10, 'rgba(18,11,6,0.95)'); }
        bambooLeaves(g, q, x1, y1 + 40, 12, 'rgba(18,11,6,0.9)');
      }
      for (const [x, y] of [[110, 830], [200, 920], [90, 700], [880, 130], [950, 260], [930, 900]]) bambooLeaves(g, q, x, y, 11, 'rgba(18,11,6,0.9)');
      for (let i = 0; i < 60; i++) oval(g, 60 + q() * 900, q() < 0.5 ? 870 + q() * 120 : 30 + q() * 130, 2 + q() * 7, 2 + q() * 6, 'rgba(18,11,6,0.7)');
    }, 179);
    add(lying(sumi, 13.7, 11.7), 17, 12.012, -3);
    // 虎のうしろの大ぶすま。金地に墨の雲で顔を浮かせ、上の端は空へ溶かす
    const wall = draw(1024, (g, S, q) => {
      FLOORS.cloud(g, S, q);
      for (let i = 0; i < 60; i++) wash(g, 512 + (q() - 0.5) * 520, 520 + (q() - 0.5) * 380, 90 + q() * 130, '#140c06', 0.42);
      for (let i = 0; i < 14; i++) { const x = q() * S, y = 330 + q() * 600; brush(g, x - 150, y + 20, x, y - 60, x + 170, y - 6, 16 + q() * 22, 'rgba(20,12,6,0.6)', 14, q); }
      for (const [x, y] of [[80, 760], [150, 640], [60, 520], [940, 720], [880, 600], [960, 470]]) { brush(g, x, 1024, x + 14, (y + 1024) / 2, x - 8, y, 16, 'rgba(20,12,6,0.9)', 4, q); bambooLeaves(g, q, x - 8, y, 14, 'rgba(20,12,6,0.9)'); bambooLeaves(g, q, x, y + 110, 9, 'rgba(20,12,6,0.85)'); }
      g.fillStyle = 'rgba(60,34,8,0.55)'; for (let i = 1; i < 8; i++) g.fillRect(i * S / 8, 0, 4, S);
      g.globalCompositeOperation = 'destination-in';
      const v = g.createLinearGradient(0, 0, 0, S); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.3, '#000'); g.fillStyle = v; g.fillRect(0, 0, S, S);
      const h = g.createLinearGradient(0, 0, S, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.08, '#000'); h.addColorStop(0.92, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = 'source-over';
    }, 181);
    const back2 = plane(62, 30, art(wall, { alphaTest: 0.05 })); back2.rotation.y = PI / 4; back2.userData.fx = true; add(back2, 2.5, 18, -17.5);
    anim.push((t, w) => { back2.visible = w.ball.y > 11.5 && w.ball.x > 8 && w.ball.z < 4.5; });
    // 奥の金びょうぶ
    const screen = draw(512, (g, S, q) => { FLOORS.cloud(g, S, q); brush(g, -20, 420, 200, 330, 520, 440, 60, 'rgba(20,12,6,0.9)', 18, q); for (let i = 0; i < 5; i++) bambooLeaves(g, q, 40 + i * 110, 380 - q() * 90, 8, 'rgba(20,12,6,0.85)'); g.fillStyle = '#1b120c'; g.fillRect(0, 0, 14, S); g.fillRect(0, 0, S, 14); }, 163);
    for (let i = 0; i < 4; i++) { panel(screen, 2.6, 4.2, 17.6 + i * 2.5, 12, -9.5 - (i % 2) * 0.3, (i % 2 ? -1 : 1) * 0.22); }

    // ---- 7 虎の背の毛。道の両わきに毛の房を並べる ----
    const back = lv.sheets.find((s) => s.skin === 'fur');
    const tuft = draw(128, (g, S, q) => { g.clearRect(0, 0, S, S); for (let i = 0; i < 16; i++) { const x = 20 + i * 6; brush(g, x, 126, x + (q() - 0.5) * 30, 70, x + 20 + (q() - 0.5) * 50, 20 + q() * 50, 9, ['#e9a945', '#b4621f', '#fbe6b0', '#3a1d0a'][Math.floor(q() * 4)]); } }, 167);
    const W = back.nu + 1, ends = [], tg = new THREE.PlaneGeometry(0.9, 0.42).translate(0, 0.19, 0);
    for (let i = 0; i <= back.nu; i++) for (const row of [0, back.nv]) ends.push([i, row]);
    const tufts = new THREE.InstancedMesh(tg, cutMat(tuft), ends.length), O = new THREE.Object3D();
    ends.forEach(([i, row], k) => {
      const p = back.pts[row * W + i], q = back.pts[row * W + Math.min(back.nu, i + 1)], p0 = back.pts[row * W + Math.max(0, i - 1)], inner = back.pts[(row ? row - 1 : 1) * W + i];
      O.position.set(p[0], p[1] - 0.15, p[2]); O.rotation.set(0, Math.atan2(-(q[2] - p0[2]), q[0] - p0[0]), 0); O.rotateX((inner[0] - p[0]) * Math.sin(O.rotation.y) + (inner[2] - p[2]) * Math.cos(O.rotation.y) > 0 ? -0.7 : 0.7); O.updateMatrix(); tufts.setMatrixAt(k, O.matrix);
    });
    tufts.frustumCulled = false; group.add(tufts);

    // ---- 8 朝の縁側。奥のふすまの虎と、手まりを囲んで重なる子犬 ----
    const eyeFusuma = draw(1024, (g, S, q) => {
      FLOORS.cloud(g, S, q);
      g.drawImage(faceTex().image, 62, 40, 900, 900);
      const X = (v) => 62 + v * 900 / 1024, Y = (v) => 40 + v * 900 / 1024;
      // 左目は閉じ、右目だけ開けてこちらを見る
      oval(g, X(368), Y(482), 90, 70, '#df9230'); hairs(g, q, 220, inOval(q, X(368), Y(478), 74, 54), () => PI / 2, 18, 2.2, () => (q() < 0.5 ? '#f6c46a' : '#a95a1c'));
      brush(g, X(272), Y(482), X(368), Y(560), X(464), Y(482), 20, '#1d1008', 5, q);
      oval(g, X(650), Y(490), 27, 36, '#0d0704'); oval(g, X(636), Y(470), 10, 10, '#ffffff');
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) brush(g, 512 + s * 80, 650 + i * 16, 512 + s * 300, 595 + i * 32, 512 + s * 500, 605 + i * 56, 4, 'rgba(255,252,240,0.95)');
      g.strokeStyle = '#1b120c'; g.lineWidth = 34; g.strokeRect(0, 0, S, S); g.fillStyle = '#1b120c';  oval(g, 70, 560, 22, 34, '#2a1a10'); oval(g, S - 70, 560, 22, 34, '#2a1a10');
    }, 199);
    const art2 = panel(eyeFusuma, 4.6, 4.1, 35.1, 4.1, 28.7, 0.12); art2.material.emissiveIntensity = 0.42;
    // 尾を下る玉がふすまの裏を通る間は、枠ごと透かす
    const post = wood.clone(), base2 = under.clone(), screenParts = [art2];
    for (const x of [32.75, 37.65]) screenParts.push(box(0.24, 4.5, 0.24, post, x, 6.25, 28.7));
    screenParts.push(box(5.2, 0.24, 0.3, post, 35.2, 8.3, 28.7), box(5, 1.6, 0.4, base2, 35.2, 3.15, 28.55));
    for (const m of screenParts) { m.material.transparent = true; m.castShadow = false; }
    anim.push((t, w) => {
      const fade = w.ball.z < 28.6 && w.ball.x > 27 && w.ball.y < 9 ? 0.16 : 1;
      for (const m of screenParts) { m.material.opacity += (fade - m.material.opacity) * 0.1; m.material.depthWrite = m.material.opacity > 0.9; }
    });
    // 朝日の帯
    const beam = add(lying(draw(256, (g) => { g.clearRect(0, 0, 256, 256); for (const [x, w] of [[20, 44], [96, 22], [150, 60]]) { const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, 'rgba(255,214,120,0)'); q.addColorStop(0.5, 'rgba(255,214,120,0.55)'); q.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = q; g.fillRect(x, 0, w, 256); } }), 6.6, 4.6, { blending: THREE.AdditiveBlending }), 32.6, 4.02, 31.6);
    beam.rotation.y = 0.5;

    // 手まりから見た位置 [右, 奥, 高さ, 毛色, 向き, 姿, 大きさ]
    const G = lv.goal, gx = G.x + G.w / 2, gz = G.z + G.d / 2, spots = [
      [-2.2, 0.35, 0, 0, 1.5, 'sleep', 2], [2.2, 0.15, 0, 2, 0.2, 'sit', 1.95], [-1.3, 1.6, 0, 1, 0.9, 'sit', 1.9], [0.25, 1.85, 0, 3, 0.7, 'sleep', 2.1], [1.55, 1.45, 0, 1, 0.2, 'sleep', 1.85],
      [-0.55, 1.75, 1.05, 2, 0.95, 'sit', 1.55], [1, 1.7, 0.95, 0, 0.4, 'sleep', 1.5], [-1.45, -0.9, 0, 3, 2, 'roll', 1.55], [1.5, -0.85, 0, 0, -0.55, 'sit', 1.5]];
    const pups = spots.map(([right, back, up, k, yaw, pose, s], i) => {
      const p = puppy(k, s, true), U = p.userData, x = (right - back) * 0.707, z = -(right + back) * 0.707;
      p.rotation.y = yaw;
      if (pose === 'sleep') { U.head.position.set(0.08, 0.36, 0.4); U.head.rotation.z = 0.28; U.eyes(false); }
      if (pose === 'sit') { U.head.rotation.x = -0.28; wag(anim, p, i * 1.7, 9); }
      const tip = new THREE.Group(); tip.add(p); if (pose === 'roll') { p.rotation.set(-0.3, yaw, 1.75, 'YXZ'); p.position.y = 0.55; U.eyes(false); }
      group.add(tip);
      return { tip, x, z, up, i };
    });
    let gather = 0;
    anim.push((t, w) => {
      const near = w.done || (w.ball.x > 29 && w.ball.y < 6 && Math.hypot(w.ball.x - gx, w.ball.z - gz) < 5.5) ? 1 : 0;
      gather = w.t < 0.3 ? 0 : gather + (near - gather) * 0.07;
      // 集まる前は縁側の端に散っている
      for (const { tip, x, z, up, i } of pups) {
        const far = 1 + (1 - gather) * 1.5;
        tip.position.set(Math.min(35.6, Math.max(29.4, gx + x * far)), 4 + up * gather + Math.abs(Math.sin(t * 5 + i * 1.7)) * 0.06 * (up ? 0 : 1) + Math.sin(gather * PI) * 0.4, Math.min(33.7, Math.max(29.4, gz + z * far)));
        tip.visible = !up || gather > 0.5;
      }
    });

    // ---- 雪。朝の縁側へ戻るころにはやんでいる ----
    const N = 260, snow = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), N), seeds = Array.from({ length: N }, () => [r(), r(), r()]);
    snow.userData.fx = true; snow.frustumCulled = false; group.add(snow);
    anim.push((t, w) => {
      const b = w.ball, on = b.z > 9.5 && b.z < 34 && b.y < 8 && b.x > 14 && b.x < 29 && !(b.z > 20.4 && b.z < 29.6) ? 1 : 0;
      snow.visible = !!on;
      if (!on) return;
      seeds.forEach(([a, c, d], i) => { const y = (d * 8 - t * (0.6 + a * 0.4)) % 8; snow.setMatrixAt(i, M.makeTranslation(b.x - 11 + a * 22 + Math.sin(t + i) * 0.3, b.y - 1 + (y + 8) % 8, b.z - 11 + c * 22)); });
      snow.instanceMatrix.needsUpdate = true;
    });
  },
  mood(t, w, env) {
    const { camera, sun, fill, rim } = env, b = w.ball, dt = Math.min(0.05, env.dt || 0.016);
    const zone = b.y > 11.5 ? (b.x > 8 && b.z < 4.5 ? 'hall' : b.x < 8 ? 'moon' : 'gold') : b.x > 29 && b.z > 20 ? 'home' : b.z > 29.5 ? 'dawn' : b.z > 20 ? 'room' : b.x > 15 ? 'snow' : 'falls';
    const [c, p, rc] = { dawn: ['#e6eeff', 1.9, '#b8c8ff'], room: ['#ffd9a0', 2.1, '#ffb070'], snow: ['#eef2ff', 1.7, '#c8d8ff'], falls: ['#f0b8c0', 1.8, '#6a80d0'], moon: ['#a9bfff', 1.5, '#d8e4ff'], hall: ['#ffe2a0', 2.7, '#ff9a40'], gold: ['#ffd890', 2.4, '#ffc070'], home: ['#ffd690', 2.6, '#ffe2b0'] }[zone];
    const k = 1 - Math.exp(-2 * dt);
    sun.color.lerp(lin(c), k); sun.intensity += (p - sun.intensity) * k; rim?.color?.lerp(lin(rc), k);
    // 虎の広間では引いて、顔を見上げる
    const want = zone === 'hall' && b.x < 25 ? Math.min(1, Math.max(0, (b.x - 4) / 7)) : 0;
    this.k = w.t < 0.2 ? 0 : (this.k || 0) + (want - (this.k || 0)) * (1 - Math.exp(-1.6 * dt));
    const h = this.k;
    // 子犬の山と、帰り着いた縁側では寄る
    if (this.groundMat) {
      // 雪の庭は淡い藍ねず、滝は白、竹林は月夜の青墨、広間は金箔
      const k = w.t < 0.2 ? 1 : 1 - Math.exp(-1.6 * dt), gold = zone === 'hall' || zone === 'gold' ? 1 : 0;
      this.groundMat.color.lerp(TMP.set(zone === 'falls' ? '#ffffff' : zone === 'moon' ? '#33435f' : '#cdd8ee'), k);
      this.gilt.material.opacity += (gold - this.gilt.material.opacity) * k; this.gilt.visible = this.gilt.material.opacity > 0.01;
    }
    const P = w.stage.pile, close = zone === 'snow' ? Math.min(1, Math.max(0, (8 - Math.hypot(b.x - P.x, b.z - P.z)) / 4)) : 0;
    const end = w.done || (zone === 'home' && Math.hypot(b.x - 34, b.z - 32) < 4.5) ? 1 : 0;
    // 鯉に乗る間は、下の胴が入るように目を下げる
    const carp = zone === 'falls' && b.x < 8.3 ? 1 : 0;
    const ease2 = (v, to, speed) => (w.t < 0.2 ? 0 : (v || 0) + (to - (v || 0)) * (1 - Math.exp(-speed * dt)));
    this.n = ease2(this.n, close, 2); this.e = ease2(this.e, end, 2.4); this.c = ease2(this.c, carp, 2);
    const e = this.e, cp = this.c, d = camera.position.length();
    camera.position.set(1, 0.98 - 0.36 * e, 1).setLength(d);
    // 縦長では寄りを弱め、右の虎の目が入るように横へずらす
    const tall = camera.aspect < 0.8 ? 1 : 0, side = 1.3 * e * tall;
    camera.fov = 30 + 9 * h - 8 * this.n - (15.5 - 7 * tall) * e - 3 * cp; camera.updateProjectionMatrix();
    camera.lookAt(-2.7 * h - 0.75 * e + side, 4 * h + 1.15 * e - 1.9 * cp, -2.7 * h - 0.75 * e - side);
    if (this.frame) {
      const inside = zone === 'moon' || (zone === 'falls' && b.z < 20) ? 1 : 0;
      this.frame.k.value = ease2(this.frame.k.value, inside, 3); this.frame.a.value = camera.aspect;
    }
  },
};
