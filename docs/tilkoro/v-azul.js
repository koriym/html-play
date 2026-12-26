// 青いタイルの町。青と白のタイル絵の世界と、しっくいと瓦の日なたの町。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
const BLUE = ['#0e2a66', '#1a46a0', '#2f68c4', '#6a9bda', '#a9c8ea'];
const GLAZE = '#f1efe4';

// ───────── 手描きのタイル ─────────
const jitter = (r, k) => (r() - 0.5) * k;
function glaze(g, x, y, s, r, base = GLAZE) {
  g.fillStyle = base; g.fillRect(x, y, s, s);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '160,178,200' : '255,250,235'},0.16)`;
    g.beginPath(); g.ellipse(x + r() * s, y + r() * s, s * (0.1 + r() * 0.3), s * (0.08 + r() * 0.2), r() * TAU, 0, TAU); g.fill();
  }
}
// 目地、うわぐすりの光の縁、細かいひび、欠けた角
function grout(g, x, y, s, r) {
  g.strokeStyle = 'rgba(118,116,108,0.65)'; g.lineWidth = Math.max(1, s * 0.016); g.strokeRect(x, y, s, s);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(1, s * 0.012);
  g.beginPath(); g.moveTo(x + s * 0.04, y + s * 0.5); g.lineTo(x + s * 0.04, y + s * 0.04); g.lineTo(x + s * 0.5, y + s * 0.04); g.stroke();
  if (r() < 0.45) {
    g.strokeStyle = 'rgba(90,96,110,0.22)'; g.lineWidth = 1; g.beginPath();
    let px = x + r() * s, py = y; g.moveTo(px, py);
    for (let i = 0; i < 5; i++) { px += jitter(r, s * 0.22); py += s * 0.14 * r(); g.lineTo(px, py); }
    g.stroke();
  }
  if (r() < 0.12) { g.fillStyle = '#c9a57c'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 0.1, y); g.lineTo(x, y + s * 0.09); g.fill(); }
}
// 筆の一はね。太さが中ほどでふくらむ。
function brush(g, pts, width, color, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineCap = 'round';
  const [a, b, c, d] = pts, at = (t, k) => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k];
  for (let i = 0; i < 14; i++) {
    const t = i / 14, u = (i + 1) / 14;
    g.lineWidth = width * (0.25 + 0.75 * Math.sin(Math.PI * (t + u) / 2));
    g.beginPath(); g.moveTo(at(t, 0), at(t, 1)); g.lineTo(at(u, 0), at(u, 1)); g.stroke();
  }
  g.restore();
}
function fish(g, x, y, s, r, dir = 1) {
  const c = BLUE[1 + (r() * 2 | 0)];
  g.fillStyle = BLUE[3]; g.beginPath(); g.ellipse(x, y, s, s * 0.42, 0, 0, TAU); g.fill();
  brush(g, [[x + dir * s, y], [x + dir * s * 0.3, y - s * 0.7], [x - dir * s * 0.6, y - s * 0.4], [x - dir * s, y]], s * 0.14, c);
  brush(g, [[x + dir * s, y], [x + dir * s * 0.3, y + s * 0.65], [x - dir * s * 0.6, y + s * 0.35], [x - dir * s, y]], s * 0.14, c);
  brush(g, [[x - dir * s, y], [x - dir * s * 1.3, y - s * 0.2], [x - dir * s * 1.4, y - s * 0.4], [x - dir * s * 1.6, y - s * 0.55]], s * 0.2, c);
  brush(g, [[x - dir * s, y], [x - dir * s * 1.3, y + s * 0.2], [x - dir * s * 1.4, y + s * 0.4], [x - dir * s * 1.6, y + s * 0.55]], s * 0.2, c);
  for (let i = 0; i < 4; i++) brush(g, [[x + dir * s * (0.3 - i * 0.32), y - s * 0.28], [x + dir * s * (0.12 - i * 0.32), y - s * 0.1], [x + dir * s * (0.12 - i * 0.32), y + s * 0.1], [x + dir * s * (0.3 - i * 0.32), y + s * 0.28]], s * 0.06, c, 0.8);
  g.fillStyle = BLUE[0]; g.beginPath(); g.arc(x + dir * s * 0.6, y - s * 0.08, s * 0.09, 0, TAU); g.fill();
}
function boat(g, x, y, s) {
  g.fillStyle = BLUE[1]; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x, y + s * 0.65, x + s, y - s * 0.12); g.quadraticCurveTo(x, y + s * 0.12, x - s, y); g.fill();
  brush(g, [[x, y + s * 0.05], [x, y - s * 0.4], [x, y - s], [x, y - s * 1.5]], s * 0.09, BLUE[0]);
  g.fillStyle = BLUE[3]; g.beginPath(); g.moveTo(x + s * 0.06, y - s * 1.45); g.quadraticCurveTo(x + s * 0.9, y - s * 0.8, x + s * 0.75, y - s * 0.12); g.lineTo(x + s * 0.06, y - s * 0.12); g.fill();
  brush(g, [[x + s * 0.06, y - s * 1.45], [x + s * 0.9, y - s * 0.8], [x + s * 0.75, y - s * 0.4], [x + s * 0.75, y - s * 0.12]], s * 0.08, BLUE[0]);
  for (const k of [0.3, 0.55]) brush(g, [[x + s * k, y - s * 1.1 + k * s * 0.4], [x + s * k, y - s * 0.7], [x + s * k, y - s * 0.4], [x + s * k, y - s * 0.14]], s * 0.04, BLUE[1], 0.7);
}
function bird(g, x, y, s) {
  brush(g, [[x - s, y - s * 0.25], [x - s * 0.55, y - s * 0.6], [x - s * 0.2, y - s * 0.25], [x, y]], s * 0.2, BLUE[1]);
  brush(g, [[x, y], [x + s * 0.2, y - s * 0.25], [x + s * 0.55, y - s * 0.6], [x + s, y - s * 0.25]], s * 0.2, BLUE[1]);
}
function wave(g, x, y, s, r) {
  for (let k = 0; k < 3; k++) brush(g, [[x - s, y + k * s * 0.22], [x - s * 0.4, y - s * (0.55 - k * 0.14) + jitter(r, s * 0.1)], [x + s * 0.25, y - s * (0.5 - k * 0.14)], [x + s * 0.3, y - s * 0.05 + k * s * 0.18]], s * (0.22 - k * 0.055), BLUE[k], 0.92);
  brush(g, [[x + s * 0.3, y + s * 0.1], [x + s * 0.55, y + s * 0.34], [x + s * 0.8, y + s * 0.24], [x + s, y]], s * 0.12, BLUE[2], 0.85);
}
function blossom(g, x, y, s, r) {
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.2;
    g.fillStyle = BLUE[2 + (i & 1)]; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.42, s * 0.2, a, 0, TAU); g.fill();
    brush(g, [[x, y], [x + Math.cos(a - 0.5) * s * 0.7, y + Math.sin(a - 0.5) * s * 0.7], [x + Math.cos(a - 0.2) * s, y + Math.sin(a - 0.2) * s], [x + Math.cos(a) * s, y + Math.sin(a) * s]], s * 0.09, BLUE[0]);
  }
  g.fillStyle = '#e9b23c'; g.beginPath(); g.arc(x, y, s * 0.17, 0, TAU); g.fill();
}

// 海の床。波は 4 枚のタイルにまたがる。
function seaTex(seed, deep) {
  return canvasTex(1024, (g) => {
    const r = rng(seed);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) glaze(g, i * 128, j * 128, 128, r, deep ? '#cfe0f2' : GLAZE);
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(106,155,218,0.24)'; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 120 + r() * 160, 40 + r() * 50, jitter(r, 0.6), 0, TAU); g.fill(); }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) wave(g, i * 360 + (j & 1) * 180 + jitter(r, 60), j * 220 + 80 + jitter(r, 40), 90 + r() * 46, r);
    for (const [x, y, d] of [[250, 320, 1], [760, 190, -1], [620, 760, 1], [150, 830, -1]]) { g.fillStyle = 'rgba(241,239,228,0.9)'; g.beginPath(); g.ellipse(x, y, 90, 46, 0, 0, TAU); g.fill(); fish(g, x, y, 56, r, d); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) grout(g, i * 128, j * 128, 128, r);
  }, true);
}
// 庭の床。花と葉の幾何の模様。
function gardenTex(seed) {
  return canvasTex(1024, (g) => {
    const r = rng(seed);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 256, y = j * 256, alt = (i + j) & 1;
      glaze(g, x, y, 256, r, alt ? '#f6edd2' : GLAZE);
      for (const [cx, cy] of [[0, 0], [256, 0], [0, 256], [256, 256]]) {
        g.fillStyle = alt ? '#2e8b72' : BLUE[1]; g.beginPath(); g.moveTo(x + cx, y + cy); g.arc(x + cx, y + cy, 70, Math.atan2(128 - cy, 128 - cx) - Math.PI / 4, Math.atan2(128 - cy, 128 - cx) + Math.PI / 4); g.fill();
        brush(g, [[x + cx, y + cy], [x + (cx + 128) / 2 + 22, y + (cy + 128) / 2 - 22], [x + (cx + 128) / 2, y + (cy + 128) / 2], [x + 128, y + 128]], 12, BLUE[2]);
      }
      if (alt) blossom(g, x + 128, y + 128, 72, r); else { g.strokeStyle = BLUE[0]; g.lineWidth = 9; g.beginPath(); g.arc(x + 128, y + 128, 52, 0, TAU); g.stroke(); blossom(g, x + 128, y + 128, 40, r); }
      grout(g, x, y, 256, r);
    }
  }, true);
}
// 路地の石畳。白い小石の上に黒い波。
function cobbleTex() {
  return canvasTex(512, (g) => {
    const r = rng(17);
    g.fillStyle = '#b8ad9c'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) {
      const px = x + 8 + jitter(r, 3), py = y + 8 + jitter(r, 3), dark = ((py + Math.sin(px / 256 * TAU) * 38 + 512) % 128) < 34;
      const l = dark ? 42 + r() * 26 : 222 + r() * 30;
      g.fillStyle = `rgb(${l},${l - (dark ? -3 : 6)},${l - (dark ? -10 : 18)})`;
      g.beginPath(); g.ellipse(px, py, 7.2, 6.4, r() * TAU, 0, TAU); g.fill();
    }
  }, true);
}
function woodTex() {
  return canvasTex(1024, (g) => {
    const r = rng(5);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(${28 + r() * 8},48%,${50 + r() * 12}%)`; g.fillRect(0, i * 128, 1024, 128);
      for (let k = 0; k < 14; k++) brush(g, [[0, i * 128 + r() * 128], [300, i * 128 + r() * 128], [700, i * 128 + r() * 128], [1024, i * 128 + r() * 128]], 3, '#7a4a22', 0.35);
      g.fillStyle = '#6b4020'; g.fillRect(0, i * 128, 1024, 3);
    }
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(250,246,236,${0.1 + r() * 0.5})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 4, 2 + r() * 4); }
    // こぼれた絵の具と、描きかけのタイル
    for (let k = 0; k < 16; k++) { g.fillStyle = BLUE[r() * 4 | 0]; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 6 + r() * 22, 5 + r() * 14, r() * 3, 0, TAU); g.fill(); }
    for (const [x, y] of [[90, 130], [700, 560], [300, 800]]) { g.save(); g.translate(x, y); g.rotate(jitter(r, 0.6)); glaze(g, 0, 0, 150, r); wave(g, 75, 90, 50, r); grout(g, 0, 0, 150, r); g.restore(); }
  }, true);
}
function terraceTex() {
  return canvasTex(512, (g) => {
    const r = rng(23);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      glaze(g, i * 128, j * 128, 128, r, ['#e7a372', '#d98a5c', '#eab486'][(i * 3 + j) % 3]);
      if ((i + j) % 2 === 0) { g.save(); g.translate(i * 128 + 64, j * 128 + 64); g.rotate(Math.PI / 4); glaze(g, -28, -28, 56, r); grout(g, -28, -28, 56, r); g.restore(); blossom(g, i * 128 + 64, j * 128 + 64, 22, r); }
      grout(g, i * 128, j * 128, 128, r);
    }
  }, true);
}
// 壁の腰に青いタイル、その下は石積みとしっくい
function sideTex(plaster, blue) {
  return canvasTex(512, (g) => {
    const r = rng(plaster.length * 7 + 3);
    g.fillStyle = plaster; g.fillRect(0, 0, 512, 512);
    for (let y = 40; y < 512; y += 46) for (let x = -(y / 46 & 1) * 40; x < 512; x += 80) {
      g.fillStyle = `rgba(${r() < 0.5 ? '120,90,70' : '255,240,220'},${0.05 + r() * 0.1})`; g.fillRect(x + 2, y + 2, 76, 42);
      g.strokeStyle = 'rgba(110,88,70,0.3)'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, 76, 42);
    }
    if (blue) for (let i = 0; i < 8; i++) { glaze(g, i * 64, 0, 64, r); blossom(g, i * 64 + 32, 32, 22, r); grout(g, i * 64, 0, 64, r); }
  }, true);
}

// ───────── 大きなタイル絵 ─────────
// 海の道の奥に立つ壁。左は工房の白いタイルで、右へ行くほど絵が描き込まれる。
function muralTex() {
  const W = 2048, H = 1024;
  return canvasTex(W, (g) => {
    g.scale(1, W / H);
    const r = rng(41), T = 64;
    for (let i = 0; i < W / T; i++) for (let j = 0; j < H / T; j++) glaze(g, i * T, j * T, T, r, j < 6 ? '#eaf0f4' : GLAZE);
    // 空の雲と鳥、遠い岬、帆の舟、近い波
    for (let i = 0; i < 26; i++) { const x = r() * W, y = 90 + r() * 260, s = 60 + r() * 90; for (let k = 0; k < 4; k++) brush(g, [[x - s, y + k * 14], [x - s * 0.3, y - 34 + k * 12], [x + s * 0.3, y - 30 + k * 12], [x + s, y + k * 10]], 16 - k * 3, BLUE[4], 0.55); }
    for (let i = 0; i < 22; i++) bird(g, 220 + r() * 1700, 80 + r() * 300, 20 + r() * 34);
    g.fillStyle = BLUE[3]; g.beginPath(); g.moveTo(0, 520); for (const [x, y] of [[170, 390], [330, 450], [520, 330], [700, 470], [900, 500], [1300, 505], [1500, 420], [1700, 300], [1880, 380], [W, 340], [W, 540], [0, 540]]) g.lineTo(x, y); g.fill();
    for (let i = 0; i < 130; i++) { const x = r() < 0.5 ? r() * 800 : 1350 + r() * 690, y = 440 + r() * 90; brush(g, [[x - 26, y + 14], [x - 8, y - 16], [x + 8, y - 16], [x + 26, y + 14]], 9, BLUE[1 + (r() * 2 | 0)], 0.8); }
    for (let i = 0; i < 24; i++) brush(g, [[r() * W, 545 + r() * 30], [r() * W, 560], [r() * W, 560], [r() * W, 548 + r() * 30]], 4, BLUE[2], 0.4);
    boat(g, 500, 610, 100); boat(g, 1150, 570, 66); boat(g, 1560, 640, 130); boat(g, 880, 550, 40);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) {
      const x = i * 150 + (j & 1) * 75 + jitter(r, 30), y = 690 + j * 56 + jitter(r, 18);
      g.fillStyle = `rgba(106,155,218,${0.1 + j * 0.05})`; g.beginPath(); g.ellipse(x, y + 16, 100, 34, 0, 0, TAU); g.fill();
      wave(g, x, y, 58 + j * 7, r);
    }
    for (const [x, y, s, d] of [[300, 830, 54, 1], [860, 900, 70, -1], [1250, 780, 40, 1], [1800, 860, 62, -1], [1010, 700, 30, -1]]) { g.fillStyle = 'rgba(241,239,228,0.92)'; g.beginPath(); g.ellipse(x, y, s * 1.8, s * 0.8, 0, 0, TAU); g.fill(); fish(g, x, y, s, r, d); }
    // 描きはじめの左端は、まだ白い
    const white = g.createLinearGradient(0, 0, 340, 0); white.addColorStop(0, 'rgba(242,240,230,1)'); white.addColorStop(0.55, 'rgba(242,240,230,0.85)'); white.addColorStop(1, 'rgba(242,240,230,0)');
    g.fillStyle = white; g.fillRect(0, 0, 340, H);
    // ふちの帯
    for (let i = 0; i < W / T; i++) for (const y of [0, H - T]) { glaze(g, i * T, y, T, r, '#f3dd96'); blossom(g, i * T + 32, y + 32, 24, r); }
    for (let i = 0; i < W / T; i++) for (let j = 0; j < H / T; j++) grout(g, i * T, j * T, T, r);
    // 逆さに貼られた 1 枚
    const x = 1408, y = 256; g.save(); g.translate(x + T, y + T); g.rotate(Math.PI); glaze(g, 0, 0, T, r); boat(g, 30, 46, 22); grout(g, 0, 0, T, r); g.restore();
  }, true);
}
// 町じゅうの壁がそろうと 1 枚になる絵
// タイルの絵ではない本物の水。目地を持たず、流れの筋が動く
function waterTex() {
  const t = canvasTex(256, (g) => {
    g.fillStyle = '#2aa9c8'; g.fillRect(0, 0, 256, 256);
    const q = rng(91);
    for (let i = 0; i < 170; i++) {
      g.strokeStyle = i % 3 ? `rgba(225,252,255,${0.25 + q() * 0.55})` : 'rgba(12,90,150,0.45)';
      g.lineWidth = 1.5 + q() * 4; g.lineCap = 'round';
      const x = q() * 256, y = q() * 256, l = 18 + q() * 46;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + jitter(q, 7), x + l, y); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
}

function panoramaTex() {
  const W = 2048, H = 1152;
  return canvasTex(W, (g) => {
    g.scale(1, W / H);
    const r = rng(73), T = 72;
    for (let i = 0; i < W / T; i++) for (let j = 0; j < H / T; j++) glaze(g, i * T, j * T, T, r);
    g.lineCap = g.lineJoin = 'round';
    const path = (d, fill, line = 24, color = BLUE[0]) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = color; g.lineWidth = line; g.stroke(p); } };
    // カモメ
    for (const [x, y, k] of [[250, 300, 1.2], [650, 220, 0.8], [1520, 250, 1.35], [1860, 400, 0.85], [960, 330, 0.65]]) {
      g.save(); g.translate(x, y); g.scale(k, k);
      path('M -150 10 Q -90 -90 0 0 Q 90 -90 150 10 Q 80 -34 14 34 L -14 34 Q -80 -34 -150 10 Z', BLUE[1], 18);
      g.restore();
    }
    // 小舟。大きな帆
    const boat2 = (x, y, k) => {
      g.save(); g.translate(x, y); g.scale(k, k);
      path('M 0 -360 L 0 0', null, 26);
      path('M 18 -350 Q 250 -200 220 -50 L 18 -50 Z', BLUE[1]);
      path('M -18 -300 Q -190 -170 -200 -50 L -18 -50 Z', BLUE[2]);
      path('M -270 -20 L 280 -20 Q 230 100 120 100 L -130 100 Q -230 80 -270 -20 Z', BLUE[0], 20);
      path('M -220 30 L 225 30', null, 18, GLAZE);
      g.restore();
    };
    // 波 3 段。下ほど濃い
    const sea = (y, color, step, phase, h) => {
      let d = `M ${-step + phase} ${y}`;
      for (let x = -step + phase; x < W + step; x += step) d += ` C ${x + step * 0.25} ${y - h} ${x + step * 0.8} ${y - h * 1.25} ${x + step * 0.72} ${y - h * 0.35} C ${x + step * 0.7} ${y - h * 0.05} ${x + step * 0.85} ${y} ${x + step} ${y}`;
      g.save(); g.translate(0, 14); path(d, null, 30, GLAZE); g.restore();
      path(d + ` L ${W + step * 2} ${H} L ${-step * 2} ${H} Z`, color, 0);
      path(d, null, 22);
    };
    sea(640, BLUE[2], 250, 0, 70);
    boat2(440, 720, 1.05); boat2(1810, 660, 0.6);
    sea(820, BLUE[1], 300, 130, 92);
    // はねる魚
    const leap = (x, y, k, a, body) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
      path('M -230 0 L -390 -130 Q -330 0 -390 130 Z', body, 26);
      path('M -250 0 C -130 -190 170 -190 300 -10 C 170 150 -130 150 -250 0 Z', body, 30);
      path('M -200 26 C -90 120 150 124 272 10 C 130 60 -60 66 -200 26 Z', GLAZE, 14);
      path('M -40 -135 Q 30 -250 120 -140 Z', BLUE[0], 14);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) path(`M ${-150 + i * 90 + j * 44} ${-82 + j * 62} q 60 30 0 64`, null, 16, GLAZE);
      path('M 140 -100 Q 100 -10 145 60', null, 20);
      g.fillStyle = GLAZE; g.beginPath(); g.arc(208, -40, 34, 0, TAU); g.fill();
      g.fillStyle = BLUE[0]; g.beginPath(); g.arc(214, -40, 18, 0, TAU); g.fill();
      g.restore();
    };
    const splash = (x, y, k) => { for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + i * 0.105), d = (130 + (i % 3) * 36) * k; g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8); g.rotate(a + Math.PI / 2); path(`M 0 ${-32 * k} Q ${22 * k} 0 0 ${16 * k} Q ${-22 * k} 0 0 ${-32 * k} Z`, BLUE[2], 8); g.restore(); } };
    splash(800, 760, 1.3); leap(1110, 570, 1.2, -0.42, BLUE[1]);
    splash(1690, 870, 0.8); leap(1590, 800, 0.62, -0.75, BLUE[2]);
    sea(1010, BLUE[0], 340, 40, 100);
    leap(380, 990, 0.55, -0.15, BLUE[2]);
    for (let i = 0; i < W / T; i++) for (let j = 0; j < H / T; j++) { g.strokeStyle = 'rgba(150,150,150,0.3)'; g.lineWidth = 2; g.strokeRect(i * T, j * T, T, T); }
  }, true);
}

// ───────── 材質 ─────────
let MATS = null;
function mats() {
  if (MATS) return MATS;
  const tile = (map, o = {}) => phys({ map, vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12, ...o });
  const stone = (map) => phys({ map, roughness: 0.85, side: THREE.DoubleSide });
  const sea = seaTex(3, false);
  MATS = {
    main: phys({ map: woodTex(), vertexColors: true, roughness: 0.6 }),
    leaf: tile(sea), sea: tile(sea), spill: phys({ map: waterTex(), vertexColors: true, roughness: 0.05, clearcoat: 1, emissive: '#1b8fb8', emissiveIntensity: 0.3 }),
    canal: tile(seaTex(12, true)),
    table: phys({ map: cobbleTex(), vertexColors: true, roughness: 0.8 }),
    petal: tile(gardenTex(31)), cloud: phys({ map: terraceTex(), vertexColors: true, roughness: 0.45 }),
    side: { main: stone(sideTex('#efc9a0', false)), leaf: stone(sideTex('#e9e4d6', true)), table: stone(sideTex('#f0b8a0', true)), petal: stone(sideTex('#efdba6', true)), cloud: stone(sideTex('#e2b99a', true)) },
  };
  return MATS;
}

// ───────── 形を色つきでまとめる ─────────
class Bag {
  constructor() { this.list = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    this.list.push(g); return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(r0, r1, h, color, x, y, z, seg = 10, rx, ry, rz) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, seg = 10) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(5, seg * 0.7 | 0)), color, x, y, z); }
  mesh(o = {}) {
    const m = new THREE.Mesh(mergeGeometries(this.list), phys({ vertexColors: true, roughness: 0.75, ...o }));
    m.castShadow = m.receiveShadow = true; return m;
  }
}
// 切り妻の瓦屋根。棟は x の向き。
function roof(w, h, d) {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
}

const WALLS = ['#fbf1dc', '#f7cfa0', '#f2b6a6', '#f6de8e', '#bcd9b0', '#fbf6ea', '#e9a47e'];
const ROOFS = ['#cc7a5c', '#bd6c52', '#d68b68', '#b76a58'];
const PALE = new THREE.Color('#f4e0da');

// 道の点。町の屋根は、手前側で玉を隠さない高さまでにする。
function roadPoints(world) {
  const pts = [];
  for (const c of world.level.cells.values()) pts.push([c.x + 0.5, c.h[0], c.z + 0.5]);
  for (const s of world.level.sheets) for (let i = 0; i < s.pts.length; i += 5) pts.push(s.pts[i]);
  const { RUN, along, smooth: sm, TILES } = globalThis.KatamukiAzul;
  for (let k = 0; k <= 30; k++) pts.push(along(sm(k / 30)));
  for (const x of [...TILES, 47, 49, 51, 53]) pts.push([x, x < 20 ? 14 : 7.4, x < 20 ? 2.5 : 14]);
  for (const x of [96.5, 98.5, 100.5, 104.5, 106, 107.5]) pts.push([x, 15.9, -2.5]);
  return { pts, RUN };
}

// 丸瓦の列、棟、軒の影
function rows(bag, x, y, z, w, rh, d, yaw, tile) {
  const len = Math.hypot(d / 2, rh), a = Math.atan2(rh, d / 2), c = Math.cos(yaw), s = Math.sin(yaw);
  const ridge = '#' + tile.clone().offsetHSL(0, 0, 0.1).getHexString(), n = Math.floor(w / 0.46);
  for (const side of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const lx = (i + 0.5) / n * w - w / 2, lz = side * d / 4;
      bag.add(new THREE.CylinderGeometry(0.07, 0.1, len, 3, 1, true), ridge, x + lx * c + lz * s, y + rh / 2 + 0.02, z - lx * s + lz * c, -side * (Math.PI / 2 - a), yaw);
    }
    const lz = side * (d / 2 - 0.04);
    bag.box(w, 0.09, 0.1, '#7a4a48', x + lz * s, y - 0.03, z + lz * c, 0, yaw);
  }
  bag.add(new THREE.CylinderGeometry(0.1, 0.1, w, 6), ridge, x, y + rh, z, 0, yaw, Math.PI / 2);
}

function town(kit, road) {
  const r = rng(97), bag = new Bag(), back = new Bag(), tiles = new Bag(), glow = [];
  const house = (x, z, w, d, top, yaw, far, fade, dist) => {
    const out = far ? back : bag;
    const wall = '#' + new THREE.Color(WALLS[r() * WALLS.length | 0]).lerp(PALE, fade * 0.6).getHexString(), rh = 0.5 + r() * 0.5, h = top - rh;
    out.box(w, h, d, wall, x, h / 2, z, 0, yaw);
    out.box(w + 0.1, 0.45, d + 0.1, r() < 0.5 ? '#2f5fae' : '#d8cbb4', x, 0.22, z, 0, yaw);
    const tile = new THREE.Color(ROOFS[r() * ROOFS.length | 0]).lerp(PALE, fade);
    out.add(roof(w + 0.3, rh, d + 0.3), '#' + tile.getHexString(), x, h, z, 0, yaw);
    if (dist < 9) rows(tiles, x, h, z, w + 0.3, rh, d + 0.3, yaw, tile);
    if (r() < 0.4) out.box(0.22, 0.5, 0.22, '#fbf6ea', x + w * 0.22, h + rh * 0.7, z);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    // 見える 2 面に窓
    if (!far) for (let y = h - 0.65; y > Math.max(0.6, h - 4); y -= 1.15) for (const k of [-0.27, 0.27]) {
      for (const [lx, lz, turn] of [[k * w, d / 2 + 0.02, 0], [w / 2 + 0.02, k * d, Math.PI / 2]]) {
        const px = x + lx * c + lz * s, pz = z - lx * s + lz * c, lit = r() < 0.4;
        const nx = Math.sin(yaw + turn) * 0.02, nz = Math.cos(yaw + turn) * 0.02;
        out.add(new THREE.PlaneGeometry(0.5, 0.66), '#fdf8ee', px, y, pz, 0, yaw + turn);
        out.add(new THREE.PlaneGeometry(0.36, 0.52), '#35506e', px + nx, y, pz + nz, 0, yaw + turn);
        if (r() < 0.22) out.box(0.55, 0.16, 0.2, r() < 0.5 ? '#c2402f' : '#4d8a45', px, y - 0.4, pz, 0, yaw + turn);
        if (lit) glow.push({ px, y, pz, a: yaw + turn });
      }
    }
  };
  for (let gx = -26; gx < 135; gx += 3.1) for (let gz = -46; gz < 52; gz += 3.1) {
    const x = gx + jitter(r, 1), z = gz + jitter(r, 1);
    // 川と、見晴らしの丘の場所は空ける
    const river = z - (30 + Math.sin(x * 0.07) * 6);
    if (Math.abs(river) < 6.5) continue;
    const w = 1.8 + r() * 1.1, d = 1.8 + r() * 1.1;
    let top = 3 + r() * 3.6 + Math.max(0, -z - 8) * 0.16, near = false, dist = 999;
    for (const [qx, , qz] of road.pts) dist = Math.min(dist, Math.hypot(x - qx, z - qz));
    if (dist > 34) continue;
    for (const [qx, qy, qz] of road.pts) {
      const dx = x - qx, dz = z - qz;
      if (Math.abs(dx) < w / 2 + 1.3 && Math.abs(dz) < d / 2 + 1.3) { near = true; break; }
      const t = (dx + dz) / 2, side = Math.abs(dx - dz) / Math.SQRT2;
      if (t > -0.5 && side < 3.5) top = Math.min(top, qy - 1.6 + 0.9 * t);
    }
    if (near || top < 1.6) continue;
    house(x, z, w, d, Math.min(top, 11), r() < 0.5 ? 0 : jitter(r, 0.5), dist > 13, clamp01((dist - 4) / 15), dist);
  }
  return { bag, back, tiles, glow };
}

// 人。丸い体に、服と帽子。
function person(bag, x, y, z, k, shirt, extra, yaw) {
  const at = (lx, ly, lz) => [x + (lx * Math.cos(yaw) + lz * Math.sin(yaw)) * k, y + ly * k, z + (-lx * Math.sin(yaw) + lz * Math.cos(yaw)) * k];
  for (const s of [-0.14, 0.14]) bag.cyl(0.09 * k, 0.1 * k, 0.45 * k, '#4a3b32', ...at(s, 0.22, 0));
  bag.cyl(0.2 * k, 0.36 * k, 0.72 * k, shirt, ...at(0, 0.78, 0), 14);
  for (const s of [-0.34, 0.34]) bag.cyl(0.07 * k, 0.07 * k, 0.55 * k, shirt, ...at(s, 0.84, 0.02), 8, 0, 0, s * 0.9);
  bag.ball(0.25 * k, '#e8b48c', ...at(0, 1.36, 0), 14);
  if (extra === 'cap') { bag.ball(0.262 * k, '#7a6a5a', ...at(0, 1.43, -0.04), 12); bag.cyl(0.29 * k, 0.29 * k, 0.05 * k, '#1f4fa0', ...at(0, 1.56, 0), 14); }
  else if (extra === 'bun') { bag.ball(0.265 * k, '#dcd8d2', ...at(0, 1.4, -0.05), 12); bag.ball(0.13 * k, '#dcd8d2', ...at(0, 1.56, -0.2)); }
  else bag.ball(0.266 * k, '#5a3622', ...at(0, 1.4, -0.04), 12);
}

// 目あての見晴らし台から眺める向き(手前から奥へ)と、その横
const LOOK = [-Math.SQRT1_2, -Math.SQRT1_2], SIDE = [Math.SQRT1_2, -Math.SQRT1_2];
const EYE = { ball: [115.5, 17.4, -2.5], back: 10.5, up: 1.7, aim: 9, rise: 5.4, fov: 40 };

function panorama(kit) {
  const [bx, by, bz] = EYE.ball, cam = new THREE.PerspectiveCamera(EYE.fov, 1.5, 0.5, 400);
  cam.position.set(bx - LOOK[0] * EYE.back, by + EYE.up, bz - LOOK[1] * EYE.back);
  cam.lookAt(bx + LOOK[0] * EYE.aim, by + EYE.rise, bz + LOOK[1] * EYE.aim); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const r = rng(131), bag = new Bag(), pos = [], uv = [], windows = [], v = new THREE.Vector3();
  const at = (s, side, y) => [bx + LOOK[0] * s + SIDE[0] * side, y, bz + LOOK[1] * s + SIDE[1] * side];
  const project = (p) => { v.set(...p).project(cam); return [0.5 + v.x * 0.5, (v.y + 0.66) / 1.36]; };
  const yaw = Math.PI / 4;
  // 奥の列ほど高い。家の正面に、眺めの位置から見た絵の一部を貼る。
  [[17, by + 2.6, 2.4], [23, by + 6, 2.9], [30, by + 11, 3.4], [38, by + 16.5, 3.8], [47, by + 23, 4.4]].forEach(([s, top, w], row) => {
    const half = (s + 10.5) * 0.66 + 2;
    for (let side = -half + (row & 1) * w * 0.5; side < half; side += w + 0.12) {
      const h = top + jitter(r, row < 2 ? 1 : 2) - Math.abs(side) * 0.03, wd = w * (0.92 + r() * 0.14), base = by - 14;
                  // 上の列だけ、輪郭に小さな煙突
      if (row === 4 && r() < 0.5) bag.box(0.5, 0.9, 0.5, '#f3e2da', ...at(s, side + wd * 0.25, h + 0.3), 0, yaw);
      for (const k of [-0.24, 0.24]) windows.push(at(s - 0.08, side + k * wd, h - 0.6 - r() * (row < 2 ? 1.6 : 4)));
      const f = at(s - 0.02, side, 0);
      // 同じ向きから貼るので、重ねてもずれない。隙間だけ埋まる
      const corner = (dx, y) => [f[0] + SIDE[0] * dx * (w + 0.3) / wd, y, f[2] + SIDE[1] * dx * (w + 0.3) / wd];
      const n = 4, m = 8;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => corner((a / n - 0.5) * wd, base + 4 + (h - 0.04 - base - 4) * b / m));
        for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); uv.push(...project(q[k])); }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const uni = { uGlint: { value: -1 }, uT: { value: 0 } }, tex = panoramaTex();
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const mat = phys({ map: tex, roughness: 0.2, clearcoat: 0.6, color: '#ffd9d2', emissive: '#ff9c98', emissiveMap: tex, emissiveIntensity: 0.32, side: THREE.DoubleSide, fog: false });
  // 夕日がタイルの角を左から右へ順に光らせる
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.fragmentShader = 'uniform float uGlint,uT;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec2 cell=vec2(vMapUv.x*28.44,vMapUv.y*16.); vec2 f=fract(cell); float d=length(f-vec2(.14,.86));
  float wave=fract((cell.x+cell.y)/22.-uT*.22); float h=fract(sin(dot(floor(cell),vec2(12.9,78.2)))*43758.5);
  totalEmissiveRadiance+=vec3(1.,.72,.35)*step(0.,uGlint)*smoothstep(.16,0.,d)*smoothstep(.12,0.,abs(wave-.5))*step(.45,h)*7.; }`);
  };
  const face = new THREE.Mesh(g, mat); face.receiveShadow = false;
  const lights = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.52), new THREE.MeshBasicMaterial({ color: '#ffd45e', fog: false }), windows.length), o = new THREE.Object3D();
  const order = windows.map((p) => [r(), p]).sort((a, b) => a[0] - b[0]);
  order.forEach(([, p], i) => { o.position.set(...p); o.rotation.set(0, yaw, 0); o.updateMatrix(); lights.setMatrixAt(i, o.matrix); });
  lights.userData.fx = true; lights.count = 0;
  return { bag, face, uni, lights };
}

// 空。町の上へ、夕焼けの幕。
function eveningSky() {
  const tex = canvasTex(512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#2c4a86'); gr.addColorStop(0.45, '#8a7fb0'); gr.addColorStop(0.72, '#f3a06a'); gr.addColorStop(1, '#ffd58a');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  }, true);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(300, 110), new THREE.MeshBasicMaterial({ map: tex, fog: false, transparent: true, opacity: 0 }));
  const [bx, by, bz] = EYE.ball;
  m.position.set(bx + LOOK[0] * 75, by + 50, bz + LOOK[1] * 75); m.rotation.y = Math.PI / 4; m.userData.fx = true;
  return m;
}

const LIVE = { glow: null, sky: null, uni: null, group: null, cam: null, water: null };

function build(kit) {
  LIVE.group = kit.group;
  const { group, anim, world } = kit, road = roadPoints(world), r = rng(211);
  const stat = new Bag();

  // 地面と川
  const groundTex = canvasTex(1024, (g) => {
    const q = rng(61), W = 1024, sx = (x) => (x + 60) / 240 * W, sz = (z) => (z + 100) / 200 * W;
    g.fillStyle = '#c9b497'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 2400; i++) { g.fillStyle = ['#8fae5e', '#b69a7c', '#d8c6a6', '#a98f78'][q() * 4 | 0]; g.beginPath(); g.ellipse(q() * W, q() * W, 3 + q() * 12, 3 + q() * 9, q() * 3, 0, TAU); g.fill(); }
    const river = (o) => { g.beginPath(); for (let x = -60; x <= 180; x += 4) g[x === -60 ? 'moveTo' : 'lineTo'](sx(x), sz(30 + Math.sin(x * 0.07) * 6 + o)); };
    g.lineCap = 'round';
    river(0); g.strokeStyle = '#e8dcc0'; g.lineWidth = 60; g.stroke();
    river(0); g.strokeStyle = '#2f86b8'; g.lineWidth = 48; g.stroke();
    river(-1); g.strokeStyle = '#4ba6cc'; g.lineWidth = 24; g.stroke();
    for (let i = 0; i < 500; i++) { const x = -60 + q() * 240, z = 30 + Math.sin(x * 0.07) * 6 + jitter(q, 9); g.fillStyle = 'rgba(235,250,255,0.7)'; g.fillRect(sx(x), sz(z), 4 + q() * 9, 1.6); }
  }, true);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 200), phys({ map: groundTex, roughness: 0.8 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(60, 0, 0); ground.receiveShadow = true; group.add(ground);
  // 漁の小舟
  for (const [x, o] of [[8, 1], [33, -1.4], [57, 1.2], [88, -0.8], [112, 1]]) {
    const z = 30 + Math.sin(x * 0.07) * 6 + o;
    stat.add(new THREE.SphereGeometry(1, 12, 6, 0, TAU, Math.PI / 2, Math.PI / 2).scale(1.3, 0.55, 0.55), r() < 0.5 ? '#c8452f' : '#2f68b4', x, 0.55, z, 0, 0.3);
    stat.cyl(0.04, 0.04, 1.6, '#6a4a30', x, 1.3, z); stat.add(new THREE.ConeGeometry(0.55, 1.2, 3), '#fbf3e0', x + 0.25, 1.5, z, 0, 0.3);
  }

  const { bag: houses, back, tiles, glow } = town(kit, road);
  const farMesh = back.mesh(); farMesh.castShadow = false;
  const tileMesh = tiles.mesh(); tileMesh.castShadow = false;
  group.add(houses.mesh(), farMesh, tileMesh);
  const lamp = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.32, 0.46), new THREE.MeshBasicMaterial({ color: '#ffc061', transparent: true, opacity: 0 }), glow.length), o = new THREE.Object3D();
  glow.forEach((w, i) => { o.position.set(w.px + Math.sin(w.a) * 0.045, w.y, w.pz + Math.cos(w.a) * 0.045); o.rotation.set(0, w.a, 0); o.updateMatrix(); lamp.setMatrixAt(i, o.matrix); });
  lamp.userData.fx = true; group.add(lamp); LIVE.glow = lamp;

  // ── 朝の工房 ──
  const Y = 14;
  stat.box(6.6, 5, 0.5, '#f1dcbc', 3, Y + 2.3, -0.35).box(0.5, 5, 5.2, '#efd5b2', -0.35, Y + 2.3, 2.5);
  stat.add(roof(7.4, 0.7, 1.1), ROOFS[0], 3, Y + 4.8, -0.35);
  // 棚に積んだ白いタイル
  for (const h of [1.3, 2.5, 3.6]) {
    stat.box(3, 0.1, 0.5, '#8a5a34', 4.2, Y + h, 0.15);
    for (let i = 0; i < 6; i++) { const n = 2 + (r() * 5 | 0); for (let k = 0; k < n; k++) stat.box(0.36, 0.075, 0.36, k % 3 ? '#f6f3ea' : '#e2ded2', 2.95 + i * 0.5, Y + h + 0.1 + k * 0.085, 0.15, 0, jitter(r, 0.25)); }
  }
  // 焼き窯
  stat.add(new THREE.SphereGeometry(1.05, 16, 10, 0, TAU, 0, Math.PI / 2), '#c9673c', 0.55, Y + 0.55, 0.75);
  stat.cyl(1.08, 1.15, 0.6, '#a9553a', 0.55, Y + 0.3, 0.75, 16).cyl(0.18, 0.24, 1.2, '#8d4730', 0.3, Y + 1.9, 0.5);
  stat.box(0.6, 0.55, 0.2, '#3a2018', 1.1, Y + 0.45, 1.66, 0, 0.5);
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8).scale(1, 0.9, 0.3), new THREE.MeshBasicMaterial({ color: '#ff9a2a' }));
  fire.position.set(1.16, Y + 0.42, 1.76); fire.rotation.y = 0.5; group.add(fire);
  // 絵の具の皿と筆立て
  for (const [x, z, c] of [[0.6, 3.9, BLUE[0]], [1.25, 4.4, BLUE[2]], [2.1, 4.5, BLUE[4]], [5.3, 0.9, BLUE[1]]]) stat.cyl(0.34, 0.24, 0.16, '#f2ede0', x, Y + 0.08, z, 16).cyl(0.26, 0.26, 0.04, c, x, Y + 0.17, z, 16);
  stat.cyl(0.24, 0.2, 0.55, '#3f6fb0', 0.55, Y + 0.28, 3.0);
  for (let i = 0; i < 5; i++) stat.cyl(0.025, 0.025, 1, '#a0703c', 0.55 + jitter(r, 0.25), Y + 0.9, 3.0 + jitter(r, 0.25), 6, jitter(r, 0.6), 0, jitter(r, 0.6)).ball(0.06, BLUE[i % 4], 0.55 + jitter(r, 0.3), Y + 1.42, 3 + jitter(r, 0.3), 6);
  person(stat, 1.0, Y, 2.0, 1.15, '#e8dcc0', 'cap', 1.9);
  stat.cyl(0.03, 0.03, 0.8, '#a0703c', 1.55, Y + 1.15, 2.2, 6, 0, 0, -1.2).ball(0.09, BLUE[1], 1.95, Y + 1.3, 2.25);

  // ── 大きなタイル絵の壁 ──
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), phys({ map: muralTex(), roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.1 }));
  mural.position.set(23, 15.2, -1.5); mural.receiveShadow = true; group.add(mural);
  stat.box(24.6, 21.4, 0.7, '#efd8b6', 23, 10.7, -1.93);
  stat.add(roof(25.2, 0.8, 1.4), ROOFS[2], 23, 21.4, -1.8);
  for (const x of [10.9, 35.1]) stat.box(0.6, 12.4, 0.5, '#2f5fae', x, 15.2, -1.5).ball(0.36, '#e9b23c', x, 21.6, -1.5);
  // 絵から抜け出した青い猫
  const cat = new Bag();
  cat.ball(0.34, '#2458b8', 0, 0.3, 0, 14).ball(0.23, '#2458b8', 0.28, 0.66, 0.08, 14);
  for (const s of [-0.11, 0.11]) cat.add(new THREE.ConeGeometry(0.08, 0.17, 4), '#1a46a0', 0.28 + s, 0.9, 0.08).ball(0.032, '#fdf6d8', 0.4 + s * 0.6, 0.7, 0.27 - s * 0.6, 6);
  cat.add(new THREE.TorusGeometry(0.3, 0.055, 6, 14, Math.PI), '#1a46a0', -0.38, 0.34, 0, 0, 0, 1.2);
  const blueCat = cat.mesh({ roughness: 0.15, clearcoat: 1 }); blueCat.position.set(25, 21.9, -1.6); group.add(blueCat);
  anim.push((t) => { blueCat.position.x = 25 + Math.sin(t * 0.25) * 4; blueCat.rotation.y = Math.cos(t * 0.25) > 0 ? 0.4 : -2.6; });
  // 壁の端でこぼれる水しぶき
  const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.8 }), 90);
  foam.userData.fx = true; group.add(foam);
  const { SPILL } = globalThis.KatamukiAzul;
  LIVE.water = mats().spill.map;
  anim.push((t) => { LIVE.water.offset.x = -t * 0.35; });
  anim.push((t) => {
    for (let i = 0; i < 90; i++) {
      const u = (i * 0.618 + t * 0.35) % 1, k = u * 3, a = SPILL[k | 0], b = SPILL[(k | 0) + 1], f = k % 1, s = i & 1 ? 1 : -1;
      const hop = Math.abs(Math.sin(t * 5 + i)) * 0.22;
      o.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + hop, 2.5 + s * (1.2 + (i % 5) * 0.09)); o.rotation.set(0, 0, 0); o.scale.setScalar(0.5 + (i % 7) * 0.13); o.updateMatrix(); foam.setMatrixAt(i, o.matrix);
    }
    o.scale.setScalar(1); foam.instanceMatrix.needsUpdate = true;
  });

  // ── 起き上がるタイル ──
  const faceTex = canvasTex(256, (g) => { const q = rng(88); glaze(g, 0, 0, 256, q); wave(g, 128, 150, 100, q); brush(g, [[0, 30], [80, 18], [170, 42], [256, 30]], 20, BLUE[1]); brush(g, [[0, 226], [80, 214], [170, 238], [256, 226]], 20, BLUE[1]); grout(g, 0, 0, 256, q); }, true);
  const slabMat = phys({ map: faceTex, roughness: 0.14, clearcoat: 1 });
  globalThis.KatamukiAzul.TILES.forEach((x, i) => {
    const hinge = new THREE.Group(), slab = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.16, 1.98), slabMat);
    hinge.position.set(x - 0.5, Y, 2.5); slab.position.set(0.5, -0.08, 0); slab.castShadow = slab.receiveShadow = true; hinge.add(slab); group.add(hinge);
    let k = 0, last = null;
    anim.push((t, w) => {
      const up = (w.brush || 0) >= (i + 1) * 0.42, dt = last === null ? 1 : Math.min(0.1, Math.max(0, t - last)); last = t;
      k += ((up ? 1 : 0) - k) * Math.min(1, dt * 9);
      hinge.rotation.z = -(1 - k) * 2.3; slab.visible = true;
    });
  });
  // 橋の下の石のアーチ
  for (const z of [1.55, 3.45]) {
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; stat.box(0.62, 0.45, 0.3, i & 1 ? '#d8b896' : '#c9a886', 8.5 - Math.cos(a) * 2.6, 11 + Math.sin(a) * 2.2, z, 0, 0, Math.PI / 2 - a); }
  }

  // ── 昼の坂の路地 ──
  const cloth = ['#f2efe6', '#d8452f', '#2f68c4', '#f3c23c', '#4f9a6a', '#f2a7a0'];
  const line = (x0, z0, x1, z1, y, n) => {
    stat.cyl(0.015, 0.015, Math.hypot(x1 - x0, z1 - z0), '#5a4a3a', (x0 + x1) / 2, y, (z0 + z1) / 2, 4, Math.PI / 2, Math.atan2(x1 - x0, z1 - z0));
    for (let i = 1; i < n; i++) { const f = i / n, w = 0.4 + r() * 0.35, h = 0.45 + r() * 0.4; stat.box(w, h, 0.04, cloth[r() * cloth.length | 0], x0 + (x1 - x0) * f, y - h / 2, z0 + (z1 - z0) * f, 0, Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2); }
  };
  // 路地の家。玉の奥側に建てて、窓と花を見せる
  const front = (x, z, w, d, top, color) => {
    stat.box(w, top, d, color, x, top / 2, z); const tile = new THREE.Color(ROOFS[r() * 4 | 0]);
    stat.add(roof(w + 0.3, 0.9, d + 0.3), '#' + tile.getHexString(), x, top, z); rows(stat, x, top, z, w + 0.3, 0.9, d + 0.3, 0, tile);
    for (let y = top - 1; y > top - 5; y -= 1.6) for (let k = -w / 2 + 0.7; k < w / 2 - 0.4; k += 1.3) {
      stat.box(0.72, 1, 0.08, '#fdf8ee', x + k, y, z + d / 2).box(0.52, 0.82, 0.12, '#2f5fae', x + k, y, z + d / 2).box(0.8, 0.2, 0.3, '#b9552f', x + k, y - 0.6, z + d / 2 + 0.1);
      for (let i = 0; i < 4; i++) stat.ball(0.1, ['#e8364a', '#ff8ab0', '#ffd23f', '#4d8a45'][r() * 4 | 0], x + k - 0.3 + i * 0.2, y - 0.45, z + d / 2 + 0.16, 6);
    }
  };
  front(43.5, -2, 6, 3, 13.4, '#f6de8e'); front(38.4, -0.1, 2.6, 2.4, 9.8, '#f2b6a6');
  for (const [x, z, t, c] of [[39.4, 7, 9.2, '#bcd9b0'], [39.2, 11.2, 10, '#fbf1dc'], [39, 15, 9, '#f7cfa0']]) front(x, z, 2.6, 3, t, c);
  line(40.9, 6, 46.2, 6, 12.3, 7); line(40.9, 10.5, 46.2, 10.5, 11.9, 6);
  for (const x of [40.9, 46.2]) for (const z of [6, 10.5]) stat.cyl(0.05, 0.05, 4.6, '#6a4a30', x, z === 6 ? 10.1 : 9.7, z);
  // 窓のカナリア
  stat.add(new THREE.TorusGeometry(0.34, 0.025, 4, 14), '#d9a03e', 39.4, 8.3, 16.65).add(new THREE.TorusGeometry(0.34, 0.025, 4, 14), '#d9a03e', 39.4, 8.3, 16.65, 0, Math.PI / 2).ball(0.14, '#ffd21f', 39.4, 8.18, 16.65).ball(0.09, '#ffd21f', 39.5, 8.38, 16.7).add(new THREE.ConeGeometry(0.035, 0.1, 4), '#e8741f', 39.6, 8.37, 16.72, 0, 0, -1.57);
  // 路地の猫
  for (const [x, y, z, c] of [[46.4, 7.4, 12.4, '#e0913c'], [40.7, 8.95, 4.6, '#3c3834']]) {
    stat.ball(0.3, c, x, y + 0.26, z, 12).ball(0.2, c, x + 0.1, y + 0.6, z + 0.14, 12).cyl(0.05, 0.05, 0.55, c, x - 0.3, y + 0.2, z + 0.2, 6, 1.3);
    for (const s of [-0.09, 0.09]) stat.add(new THREE.ConeGeometry(0.065, 0.14, 4), c, x + 0.1 + s, y + 0.8, z + 0.14 - s);
  }
  // 塀の上で見下ろす猫
  { const x = 42, y = 8.3, z = 10.2, c = '#e0913c';
    stat.ball(0.34, c, x, y + 0.28, z, 14).ball(0.25, c, x - 0.05, y + 0.72, z + 0.12, 14).cyl(0.06, 0.06, 0.7, c, x + 0.3, y - 0.05, z - 0.1, 6, 0, 0, 0.5);
    for (const k of [-0.12, 0.12]) stat.add(new THREE.ConeGeometry(0.085, 0.18, 4), c, x - 0.05 + k, y + 0.98, z + 0.12 - k).ball(0.04, '#1f2a1a', x - 0.1 + k * 0.8, y + 0.76, z + 0.35 - k * 0.8, 6); }
  // かごの綱と柱
  for (const x of [46.1, 53.9]) { stat.cyl(0.09, 0.12, 4.2, '#6a4a30', x, 9.3, 12.6).cyl(0.09, 0.12, 4.2, '#6a4a30', x, 9.3, 15.4); stat.box(0.2, 0.2, 3, '#6a4a30', x, 11.3, 14); }
  stat.cyl(0.035, 0.035, 7.8, '#3a3028', 50, 11.2, 14, 6, 0, 0, Math.PI / 2);
  line(46.1, 2.5, 53.9, 2.5, 11, 9);

  // ── 電車の線路の土手 ──
  const { along, smooth: sm, RUN } = globalThis.KatamukiAzul;
  let prev = along(0);
  for (let i = 1; i <= 64; i++) {
    const p = along(i / 64), dx = p[0] - prev[0], dy = p[1] - prev[1], dz = p[2] - prev[2], flat = Math.hypot(dx, dz), len = Math.hypot(flat, dy);
    const cx = (p[0] + prev[0]) / 2, cy = (p[1] + prev[1]) / 2, cz = (p[2] + prev[2]) / 2, a = Math.atan2(dx, dz), pitch = -Math.atan2(dy, flat);
    if (i > 2 && i < 62) {
      stat.box(2.3, 0.35, len + 0.08, '#b9a58a', cx, cy - 2.05, cz, pitch, a);
      stat.box(1.9, Math.max(0.2, cy - 2.2), flat + 0.12, i % 6 < 3 ? '#d9bf9c' : '#cfb290', cx, (cy - 2.2) / 2, cz, 0, a);
      // 石の段目、上の青い帯、アーチの小窓
      for (let y = cy - 3.5, n = 0; y > 0.5; y -= 0.9, n++) stat.box(1.96, 0.07, flat + 0.12, '#a98a6c', cx, y, cz, 0, a);
      if (cy > 3.4) for (let j = 0; j < 2; j++) stat.box(1.98, 0.34, flat * 0.46, (i + j) % 2 ? '#2f5fae' : '#f4f1e6', cx + Math.sin(a) * flat * (j - 0.5) * 0.5, cy - 2.6, cz + Math.cos(a) * flat * (j - 0.5) * 0.5, 0, a);
      if (i % 5 === 3) {
        let ox = Math.cos(a), oz = -Math.sin(a); if (ox + oz < 0) { ox = -ox; oz = -oz; }
        for (let y = cy - 4.6; y > 1.5; y -= 3.6) {
          const x = cx + ox * 0.97, z = cz + oz * 0.97;
          stat.box(0.08, 1.2, 0.9, '#f4ead6', x, y, z, 0, a).cyl(0.45, 0.45, 0.08, '#f4ead6', x, y + 0.6, z, 12, 0, a, Math.PI / 2);
          stat.box(0.1, 1.1, 0.64, '#4a3b52', x + ox * 0.02, y, z + oz * 0.02, 0, a).cyl(0.32, 0.32, 0.1, '#4a3b52', x + ox * 0.02, y + 0.55, z + oz * 0.02, 12, 0, a, Math.PI / 2);
        }
      }
      for (const s of [-0.55, 0.55]) stat.box(0.09, 0.1, len + 0.05, '#5a5f68', cx + Math.cos(a) * s, cy - 1.83, cz - Math.sin(a) * s, pitch, a);
      if (i % 2) stat.box(1.6, 0.06, 0.22, '#7a5232', cx, cy - 1.88, cz, pitch, a);
      if (i % 9 === 4) { let ox = Math.cos(a) * 1.5, oz = -Math.sin(a) * 1.5; if (ox + oz > 0) { ox = -ox; oz = -oz; } const x = cx + ox, z = cz + oz; stat.cyl(0.05, 0.07, 3, '#2f4038', x, cy - 0.5, z, 8).ball(0.16, '#ffe7a8', x, cy + 1.05, z); }
    }
    prev = p;
  }
  // 両わきの家の壁(手が届く近さで流れる)
  front(63.5, 10.6, 3.6, 2.4, 9.8, '#f2b6a6'); front(65, 7.2, 2.6, 2.4, 11.4, '#fbf1dc'); front(66.2, 2.6, 2.4, 3, 13.4, '#f6de8e'); front(67, -2, 2.6, 3.4, 14.6, '#bcd9b0');

  // ── タイルの庭と噴水 ──
  const jets = [];
  for (const [x, z] of [[77.5, -6.2], [86, -7.6], [86, 2.4], [94, -6.2], [103, -6.2]]) {
    stat.cyl(1, 0.8, 0.5, '#f2ede0', x, 15.7, z, 18).cyl(0.82, 0.82, 0.06, '#3f86c8', x, 15.96, z, 18).cyl(0.85, 1.15, 15.5, '#d9c3a0', x, 7.7, z, 8);
    for (const y of [13.6, 10.4, 7.2]) stat.cyl(1.18, 1.18, 0.22, '#2f5fae', x, y, z, 8);
    stat.cyl(0.16, 0.2, 0.55, '#f2ede0', x, 16.2, z).ball(0.18, BLUE[1], x, 16.55, z);
    jets.push([x, 16.6, z]);
  }
  for (let i = 0; i < 70; i++) {
    const x = 75 + r() * 30, z = r() < 0.5 ? -5.45 - r() * 0.3 : 0.5 + r() * 0.3;
    if (x > 79.5 && x < 92) continue;
    stat.box(0.55, 0.4, 0.45, '#c8693c', x, 15.75, z).ball(0.3, r() < 0.7 ? '#4d8a45' : '#e2557a', x, 16.15, z, 8);
  }
  for (const [x, z] of [[76.4, -6.4], [93, 1.4], [103.8, -6.8]]) stat.cyl(0.16, 0.2, 2.2, '#8a5a34', x, 16.6, z).ball(0.95, '#4f8f4c', x, 18.2, z, 10).ball(0.22, '#f59a1f', x + 0.6, 18.3, z + 0.5, 6).ball(0.22, '#f59a1f', x + 0.2, 17.9, z + 0.85, 6);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: '#d5efff', transparent: true, opacity: 0.85 }), jets.length * 36);
  drops.userData.fx = true; group.add(drops);
  anim.push((t) => {
    jets.forEach(([x, y, z], j) => {
      for (let i = 0; i < 36; i++) { const u = (t * 0.8 + i / 36) % 1, a = i * 2.4; o.position.set(x + Math.cos(a) * u * 0.75, y + 4 * u * (1 - u) * 1.1 - u * 0.55, z + Math.sin(a) * u * 0.75); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); drops.setMatrixAt(j * 36 + i, o.matrix); }
    });
    drops.instanceMatrix.needsUpdate = true;
  });
  // 回る石盤の受け
  stat.cyl(2.7, 1.4, 1.2, '#d9c3a0', 98.5, 14.85, -2.5, 28).cyl(1.7, 2.1, 14.4, '#cfb290', 98.5, 7.2, -2.5, 8);
  for (const y of [12.6, 9]) stat.cyl(2.1, 2.1, 0.24, '#2f5fae', 98.5, y, -2.5, 8);

  const pool = waterGarden();
  group.add(pool);
  anim.push((t, w) => {
    // 庭に着くあいだだけ、水が満ちてくる
    const k = w.done ? 0 : smooth((w.ball.x - 68) / 6) * (1 - smooth((w.ball.x - 101) / 5));
    pool.visible = k > 0; pool.position.y = (k - 1) * 16;
    pool.userData.water.offset.set(Math.sin(t * 0.4) * 0.006, t * 0.008);
  });

  // ── 見晴らしの丘 ──
  const G = 17.1;
  for (let x = 108.5; x < 119; x += 0.8) stat.box(0.22, 0.6, 0.22, '#f2ede0', x, G + 0.35, -7.9);
  stat.box(10.6, 0.14, 0.34, '#f2ede0', 113.5, G + 0.72, -7.9);
  person(stat, 111.2, G, -5.2, 1.25, '#e8dcc0', 'cap', Math.PI * 1.25);
  person(stat, 112.9, G, -4.7, 1.12, '#7a4a78', 'bun', Math.PI * 1.25);
  person(stat, 114.3, G, -4.4, 0.8, '#d8452f', 'hair', Math.PI * 1.25);
  stat.box(1.8, 0.12, 0.6, '#8a5a34', 110, G + 0.45, -6, 0, 0.5).box(0.12, 0.45, 0.5, '#6a4a30', 109.3, G + 0.22, -5.6, 0, 0.5).box(0.12, 0.45, 0.5, '#6a4a30', 110.7, G + 0.22, -6.4, 0, 0.5);
  for (const [x, z] of [[108.8, -7.2], [108.8, 2.2], [118, -7.2]]) stat.cyl(0.05, 0.07, 2.4, '#2f4038', x, G + 1.2, z, 8).ball(0.2, '#ffd98a', x, G + 2.5, z);
  for (const [x, z, k] of [[113.5, 3, 1.3], [108.4, 3, 1], [119, -7.6, 1]]) {
    stat.cyl(k, k * 1.25, G, '#e2b99a', x, G / 2 - 0.12, z, 12).cyl(k + 0.12, k + 0.12, 0.3, '#2f5fae', x, G - 0.5, z, 12).cyl(k * 1.12, k * 1.12, 0.25, '#f2ede0', x, G - 4, z, 12);
    stat.cyl(k * 0.6, k * 0.45, 0.45, '#c8693c', x + 0.2, G + 0.1, z + 0.2, 10).ball(k * 0.55, '#4f8f4c', x + 0.2, G + 0.55, z + 0.2, 9);
    for (let i = 0; i < 6; i++) stat.ball(0.14, i & 1 ? '#e8364a' : '#ffd23f', x + 0.2 + Math.cos(i) * k * 0.5, G + 0.8, z + 0.2 + Math.sin(i) * k * 0.5, 6);
  }
  const arch = (x, y, z, ry) => { stat.add(new THREE.CircleGeometry(0.65, 12, 0, Math.PI), '#5a3f52', x, y, z, 0, ry).add(new THREE.PlaneGeometry(1.3, 1.6), '#5a3f52', x, y - 0.8, z, 0, ry).add(new THREE.TorusGeometry(0.72, 0.13, 4, 10, Math.PI), '#f2ede0', x, y, z, 0, ry); };
  for (const y of [14, 9.5]) { for (const x of [109.8, 111.8, 115.8, 117]) arch(x, y, 3.03, 0); for (const z of [-5.4, 0.2]) arch(119.03, y, z, Math.PI / 2); }
  for (const x of [110, 112, 116, 117.8]) { stat.box(1, 0.3, 0.35, '#b9552f', x, G - 1.2, 3.15); for (let i = 0; i < 4; i++) stat.ball(0.16, ['#e8364a', '#ff8ab0', '#4d8a45'][i % 3], x - 0.36 + i * 0.24, G - 1, 3.2, 6); }
  group.add(stat.mesh());

  const pan = panorama(kit), sky = eveningSky();
  const rise = new THREE.Group();
  rise.add(pan.bag.mesh(), pan.face, pan.lights);
  let lit = 0, then = 0; group.add(rise, sky); LIVE.sky = sky; LIVE.uni = pan.uni;
  anim.push((t, w) => {
    // 目あての眺めは、見晴らし台に近づくと下からせり上がる
    const up = w.done ? 1 : smooth((w.ball.x - 100) / 10);
    rise.visible = up > 0; rise.position.y = (up - 1) * 70;
    lit = w.done ? lit + Math.min(0.1, Math.max(0, t - then)) : 0; then = t;
    pan.lights.count = w.done ? Math.min(pan.lights.instanceMatrix.count, 2 + Math.floor(lit * 4)) : 0;
    pan.uni.uT.value = t; pan.uni.uGlint.value = w.done || w.ball.x > 104 ? 1 : -1; fire.scale.set(1, 1 + 0.3 * Math.sin(t * 13) * Math.sin(t * 7), 1); });
  // カモメ
  const gull = new THREE.InstancedMesh(mergeGeometries([-1, 1].map((s) => new THREE.BoxGeometry(0.55, 0.04, 0.16).rotateY(s * 0.35).rotateZ(s * 0.3).translate(s * 0.25, 0.07, 0))), new THREE.MeshBasicMaterial({ color: '#f7f7f2' }), 24);
  gull.userData.fx = true; group.add(gull);
  anim.push((t, w) => {
    for (let i = 0; i < 24; i++) {
      const a = t * 0.25 + i * 1.7, cx = w.ball.x - 14 + (i % 4) * 6, cz = w.ball.z - 12 + (i % 3) * 5;
      o.position.set(cx + Math.cos(a) * 4, w.ball.y - 3 + (i % 5) * 1.1, cz + Math.sin(a) * 4); o.rotation.set(Math.sin(t * 6 + i) * 0.5, -a, 0); o.scale.setScalar(w.ball.x > 70 && w.ball.x < 101 ? 0 : 0.55); o.updateMatrix(); gull.setMatrixAt(i, o.matrix);
    }
    o.scale.setScalar(1); gull.instanceMatrix.needsUpdate = true;
  });
}

function waterGarden() {
  const r = rng(311), bag = new Bag(), g = new THREE.Group(), Y = 15;
  const tex = canvasTex(1024, (c) => {
    c.fillStyle = '#1f6a70'; c.fillRect(0, 0, 1024, 1024);
    const blot = (color, n, a, b) => { for (let i = 0; i < n; i++) { c.fillStyle = color; c.beginPath(); c.ellipse(r() * 1024, r() * 1024, a + r() * a, b + r() * b, 0, 0, TAU); c.fill(); } };
    blot('rgba(12,62,56,0.5)', 70, 30, 14); blot('rgba(110,176,96,0.4)', 70, 18, 8); blot('rgba(178,224,236,0.45)', 50, 30, 6);
    c.lineCap = 'round';
    for (let i = 0; i < 420; i++) { const x = r() * 1024, y = r() * 1024, l = 10 + r() * 40; c.strokeStyle = `rgba(230,252,246,${0.15 + r() * 0.5})`; c.lineWidth = 1 + r() * 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + 4, x + l, y); c.stroke(); }
  }, true);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(36, 34), phys({ map: tex, roughness: 0.04, clearcoat: 1 }));
  water.rotation.x = -Math.PI / 2; water.position.set(89, Y, -1); water.receiveShadow = true; g.add(water); g.userData.water = tex;
  for (const [x, z, w, d] of [[89, -18.2, 36.8, 0.8], [89, 16.2, 36.8, 0.8], [70.8, -1, 0.8, 35], [107.2, -1, 0.8, 35]]) bag.box(w, 0.7, d, '#f2ede0', x, Y + 0.1, z).box(w * 0.98, 9, d * 0.98, '#2f5fae', x, Y - 4.7, z);
  // 睡蓮
  for (let i = 0; i < 60; i++) {
    const x = 74 + r() * 30, z = r() < 0.5 ? -15 + r() * 8 : 3 + r() * 11, k = 0.3 + r() * 0.35;
    bag.cyl(k, k, 0.05, r() < 0.5 ? '#4d8a45' : '#6aa24c', x, Y + 0.04, z, 9);
    if (r() < 0.3) bag.ball(0.16, r() < 0.5 ? '#ff8ab0' : '#fff6e0', x, Y + 0.18, z, 7);
  }
  // 木。奥は高く、手前は低く
  const leaves = ['#3f7a42', '#4f8f4c', '#69a44e', '#85b455'];
  const tree = (x, z, top, k) => {
    bag.cyl(0.18, 0.3, top - Y, '#7a5236', x, (top + Y) / 2, z, 7);
    for (let i = 0; i < 9; i++) bag.ball(k * (0.55 + r() * 0.35), leaves[r() * 4 | 0], x + jitter(r, k * 2.2), top + jitter(r, k * 0.9), z + jitter(r, k * 2.2), 8);
    for (let i = 0; i < 5; i++) bag.ball(0.16, '#f59a1f', x + jitter(r, k * 2), top + k * 0.5 + jitter(r, k * 0.6), z + jitter(r, k * 2), 6);
  };
  for (let x = 73; x < 106; x += 4.2) tree(x + jitter(r, 1), -10.5 + jitter(r, 3), 18.6 + r() * 1.6, 1.3);
  for (let z = -6; z < 14; z += 4.6) tree(73 + jitter(r, 1), z, 17.8 + r(), 1.2);
  for (const [x, z] of [[82, 7], [90, 9.5], [97, 7.5], [104, 10]]) tree(x, z, 16.4 + r() * 0.6, 1.05);
  for (let x = 71.5; x < 107; x += 1.3) bag.ball(1 + r() * 0.5, leaves[r() * 2 | 0], x, Y + 0.6 + r() * 0.5, -17 + jitter(r, 1), 8);
  g.add(bag.mesh());
  return g;
}

// ───────── 動く仕掛けの姿 ─────────
function mover(m, kit) {
  const { anim } = kit, g = new THREE.Group(), bag = new Bag();
  const follow = () => anim.push(() => g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z));
  if (m.skin === 'tile') return g;
  if (m.skin === 'tram') {
    // 屋根に玉を乗せる黄色い電車
    bag.box(2.05, 0.14, 2.05, '#f6e9c4', 0, -0.07, 0).box(2.15, 0.16, 2.15, '#c99a1c', 0, -0.22, 0).box(1.95, 0.55, 1.95, '#ffc61a', 0, -1.27, 0).box(2.05, 0.2, 2.05, '#c99a1c', 0, -1.55, 0);
    // 窓は開けて、中の客が見えるようにする
    bag.box(0.08, 0.72, 1.95, '#6a4a3a', -0.93, -0.64, 0).box(1.95, 0.72, 0.08, '#6a4a3a', 0, -0.64, -0.93).box(1.95, 0.06, 0.06, '#fff6dc', 0, -0.98, 0.99).box(0.06, 0.06, 1.95, '#fff6dc', 0.99, -0.98, 0);
    for (const k of [-0.93, -0.31, 0.31, 0.93]) bag.box(0.09, 0.72, 0.09, '#ffc61a', 0.93, -0.64, k).box(0.09, 0.72, 0.09, '#ffc61a', k, -0.64, 0.93);
    // 客。[x, z, 向き, 服, 髪]
    for (const [x, z, a, shirt, hair] of [[0.68, -0.62, Math.PI / 2, '#7a4a78', '#dcd8d2'], [0.68, 0, Math.PI / 2, '#d8452f', '#5a3622'], [0.68, 0.62, Math.PI / 2, '#2f68c4', '#2e2420'], [0, 0.68, 0, '#4f9a6a', '#8a5a34'], [-0.62, 0.68, 0, '#f2efe6', '#3a2a22']]) {
      const at = (lx, y, lz) => [x + lx * Math.cos(a) + lz * Math.sin(a), y, z - lx * Math.sin(a) + lz * Math.cos(a)];
      bag.cyl(0.13, 0.25, 0.3, shirt, ...at(0, -0.87, 0), 10).ball(0.2, '#e8b48c', ...at(0, -0.6, 0), 14).ball(0.205, hair, ...at(0, -0.54, -0.06), 12);
      for (const e of [-0.07, 0.07]) bag.ball(0.028, '#2a1c18', ...at(e, -0.59, 0.19), 6);
      bag.box(0.08, 0.022, 0.02, '#a8453a', ...at(0, -0.69, 0.185), 0, a);
    }
    for (const x of [-0.6, 0.6]) for (const z of [-0.99, 0.99]) bag.cyl(0.24, 0.24, 0.12, '#3a3f48', x, -1.68, z, 14, Math.PI / 2);
    for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) bag.cyl(0.035, 0.035, 0.55, '#a8462c', x, 0.27, z, 6);
    for (const z of [-0.95, 0.95]) bag.box(1.9, 0.07, 0.07, '#a8462c', 0, 0.55, z);
    bag.ball(0.17, '#ffd96a', 0.95, 0.75, -0.95).ball(0.12, '#fff3c0', 1.04, -1.2, 0.6);
    g.add(bag.mesh({ roughness: 0.35, clearcoat: 0.8 })); follow(); return g;
  }
  if (m.skin === 'basket') {
    bag.box(1.95, 0.12, 1.95, '#c99a58', 0, -0.06, 0).box(2, 0.3, 2, '#a9753c', 0, -0.26, 0);
    for (const z of [-0.93, 0.93]) { bag.box(1.9, 0.09, 0.09, '#8a5a2c', 0, 0.45, z); for (let x = -0.9; x <= 0.91; x += 0.3) bag.cyl(0.03, 0.03, 0.45, '#b9854a', x, 0.22, z, 5); }
    for (const x of [-0.95, 0.95]) for (const z of [-0.93, 0.93]) bag.cyl(0.018, 0.018, 3.8, '#5a4a3a', x * 0.5, 2.1, z * 0.5, 4, -z * 0.14, 0, x * 0.14);
    bag.add(new THREE.TorusGeometry(0.22, 0.06, 6, 14), '#3a3f48', 0, 3.85, 0);
    g.add(bag.mesh()); follow(); return g;
  }
  if (m.skin === 'wheel') {
    const top = canvasTex(512, (c) => {
      const q = rng(9); c.fillStyle = GLAZE; c.beginPath(); c.arc(256, 256, 256, 0, TAU); c.fill();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; blossom(c, 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190, 40, q); brush(c, [[256, 256], [256 + Math.cos(a + 0.5) * 80, 256 + Math.sin(a + 0.5) * 80], [256 + Math.cos(a + 0.4) * 130, 256 + Math.sin(a + 0.4) * 130], [256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150]], 16, BLUE[i % 3]); }
      blossom(c, 256, 256, 66, q); c.strokeStyle = BLUE[0]; c.lineWidth = 14; c.beginPath(); c.arc(256, 256, 244, 0, TAU); c.stroke();
    }, true);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r - 0.15, 0.4, 40), [phys({ color: '#2f5fae', roughness: 0.3 }), phys({ map: top, roughness: 0.14, clearcoat: 1 }), phys({ color: '#2f5fae' })]);
    d.position.set(m.x, m.y - 0.2, m.z); d.receiveShadow = true; anim.push(() => { d.rotation.y = -(m.yaw || 0); }); return d;
  }
  if (m.skin === 'brush') {
    const pivot = new THREE.Group();
    bag.cyl(0.14, 0.1, 2.6, '#a0703c', 0, 2.0, 0).cyl(0.2, 0.2, 0.4, '#d9a03e', 0, 0.62, 0).add(new THREE.ConeGeometry(0.3, 0.75, 14), '#1a46a0', 0, 0.08, 0, Math.PI);
    pivot.add(bag.mesh({ roughness: 0.25, clearcoat: 1 })); pivot.position.set(-1.0, 0.1, 0); pivot.rotation.z = -0.5;
    g.add(pivot); g.position.set(m.x, m.y, m.z);
    let hit = -9;
    anim.push((t, w) => { if (w.swing === m) hit = t; const k = t - hit; pivot.rotation.z = k < 0.5 ? -0.5 + Math.sin(k / 0.5 * Math.PI) * 1.4 : -0.5 + Math.sin(t * 2) * 0.08; });
    return g;
  }
  if (m.skin === 'pot') {
    bag.cyl(m.r, m.r * 0.7, m.tall * 0.8, '#c8693c', 0, m.tall * 0.4, 0, 14).cyl(m.r * 1.08, m.r * 1.08, 0.08, '#2f68c4', 0, m.tall * 0.72, 0, 14).ball(m.r * 0.75, '#4d8a45', 0, m.tall * 0.92, 0);
    for (let i = 0; i < 5; i++) bag.ball(0.09, '#e8364a', Math.cos(i * 1.3) * m.r * 0.6, m.tall * 1.15, Math.sin(i * 1.3) * m.r * 0.6, 6);
    g.add(bag.mesh()); follow(); return g;
  }
  return null;
}

const DAY = {
  x: [0, 30, 48, 74, 96, 112],
  sun: ['#ffd9a8', '#fff2da', '#fffaf0', '#fff0d0', '#ffc27a', '#ff9a55'],
  power: [2.5, 2.8, 3.1, 2.9, 2.7, 2.5],
  haze: ['#f3d6b8', '#cfe4f0', '#d8ecf4', '#e8dcc8', '#f0b890', '#e89a80'],
  bloom: [0.24, 0.2, 0.18, 0.2, 0.28, 0.36],
};
const tmp = new THREE.Color();
let dusk = 0;

export default {
  ground: 0,
  dust: [0.05, 0.25, '#fff4da'],
  floor: { main: ['#ffffff', '#f2ece2'], leaf: ['#ffffff', '#eef4fa'], table: ['#ffffff', '#f4efe6'], petal: ['#ffffff', '#f6f2ea'], cloud: ['#ffffff', '#f4ebe2'] },
  trim: null,
  skirt: 40,
  thick: 0.7,
  rail: { color: '#1f4fa0', roughness: 0.15, clearcoat: 1 },
  mat(name) { const m = mats(); return m[name] || m.main; },
  side(name) { const s = mats().side; return s[name] || (name === 'sea' || name === 'spill' || name === 'canal' ? s.leaf : s.main); },
  goal: () => new THREE.Group(),
  mover,
  build,
  sky(g, W, H) {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#5a9fd6'); gr.addColorStop(0.55, '#b4dcee'); gr.addColorStop(1, '#f8e2bd');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  },
  mood(t, w, env) {
    const x = w.ball.x;
    let i = 0; while (i < DAY.x.length - 2 && x > DAY.x[i + 1]) i++;
    const f = clamp01((x - DAY.x[i]) / (DAY.x[i + 1] - DAY.x[i]));
    const mix = (a) => a[i] + (a[i + 1] - a[i]) * f;
    env.sun.color.set(DAY.sun[i]).lerp(tmp.set(DAY.sun[i + 1]), f);
    env.sun.intensity = mix(DAY.power);
    env.haze?.color?.set(DAY.haze[i]).lerp(tmp.set(DAY.haze[i + 1]), f);
    if (env.bloom) env.bloom.strength = mix(DAY.bloom);
    if (LIVE.glow) LIVE.glow.material.opacity = smooth((x - 92) / 20);
    // 着いたら低く見上げて、町の壁がそろった絵を眺める
    dusk = w.done ? Math.min(1, dusk + (env.dt || 0) * 0.55) : 0;
    // 場面ごとの眺め。[効き, 向き, 距離の倍率, 見る所(玉から), 画角]
    // 向きを変えるのは、玉を運んでもらう電車の中だけ
    const tram = w.movers.find((m) => m.skin === 'tram' && m.type === 'tray'), ride = tram?.s || 0;
    const shots = dusk ? [] : [
      [smooth((x - 22) / 7) * (1 - smooth((x - 37) / 4)), [1, 0.69, 1], 1.4, [-1.5, 2.6, -1.5], 30],
      [smooth((x - 38) / 3.5) * (1 - smooth((x - 44) / 1.4)), [1, 0.2, 0.9], 0.5, [-1, 2.2, -1], 52],
      [smooth((ride - 0.12) / 0.14) * (1 - smooth((ride - 0.7) / 0.18)), [1, 0.1, 0.16], 0.42, [0, -0.45, 0], 34],
      [smooth((x - 73) / 4) * (1 - smooth((x - 96) / 5)), [1, 1.25, 1], 0.78, [-0.6, 0, -0.6], 32],
    ].filter((v) => v[0] > 0);
    // aim() は毎コマは呼ばれないので、触る前の値を覚えて戻す
    const cam = env.camera;
    if (cam && (shots.length || dusk > 0)) LIVE.cam ||= { len: cam.position.length(), fov: cam.fov };
    else if (cam && LIVE.cam) {
      cam.position.set(1, 0.98, 1).setLength(LIVE.cam.len); cam.lookAt(0, 0, 0); cam.fov = LIVE.cam.fov; cam.far = LIVE.cam.len + 110; cam.near = Math.max(1, LIVE.cam.len - 45);
      cam.updateProjectionMatrix(); LIVE.cam = null;
    }
    if (shots.length && cam) {
      const pos = new THREE.Vector3(1, 0.98, 1).setLength(LIVE.cam.len), look = new THREE.Vector3(), eye = new THREE.Vector3(), at = new THREE.Vector3();
      let fov = LIVE.cam.fov;
      for (const [k, dir, far, off, angle] of shots) {
        at.set(...off); eye.set(...dir).setLength(LIVE.cam.len * far).add(at);
        pos.lerp(eye, k); look.lerp(at, k); fov += (angle - fov) * k;
      }
      cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.near = 1; cam.far = LIVE.cam.len * 1.5 + 150; cam.updateProjectionMatrix();
    }
    if (LIVE.sky) LIVE.sky.material.opacity = smooth((x - 104) / 8);
    if (dusk > 0 && env.camera) {
      const k = smooth(dusk), cam = env.camera, [bx, by, bz] = EYE.ball;
      LIVE.group.updateWorldMatrix(true, false);
      const to = LIVE.group.localToWorld(new THREE.Vector3(bx + LOOK[0] * EYE.aim, by + EYE.rise, bz + LOOK[1] * EYE.aim));
      const from = LIVE.group.localToWorld(new THREE.Vector3(bx - LOOK[0] * EYE.back, by + EYE.up, bz - LOOK[1] * EYE.back));
      cam.position.lerp(from, k); cam.lookAt(to.multiplyScalar(k));
      cam.fov = 30 + (EYE.fov + (cam.aspect < 1 ? 12 : 0) - 30) * k; cam.far = 400; cam.near = 0.5;
      if (cam.view) { cam.view.offsetX *= 1 - k; cam.view.offsetY *= 1 - k; }
      cam.updateProjectionMatrix();
    }
  },
};
