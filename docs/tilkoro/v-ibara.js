// いばらの窓の見た目。色ガラスと鉛の線は canvas で描き、後ろから光る面は MeshBasic にする。
import * as THREE from 'three';
import { canvasTex, rng, lin } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, YAW = Math.PI / 4; // YAW は板をカメラへ向ける回転
const LEAD = '#0c0a12';
const DEEP = ['#14226e', '#1c2f8c', '#2a1a66', '#4a1a6e', '#0f3a6a', '#123b4a'];
const DUSK = ['#2742b0', '#6a2390', '#a41c46', '#c8283c', '#1a6a86', '#3a2a92'];
const DAWN = ['#ffd36a', '#ff9e4a', '#ff6a6a', '#e8507a', '#ffe9a8', '#ffb45c'];
const GREEN = ['#1f6a48', '#2c8c50', '#14503c', '#3a7a2a'];

const pick = (r, a) => a[Math.floor(r() * a.length)];
const shadeHex = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)))).join()})`; };

// 1 枚のガラス。色むら、筋、気泡を入れてから鉛で囲む
function pane(g, path, color, r, lead = 9, box = null) {
  const [x, y, w, h] = box || [0, 0, g.canvas.width, g.canvas.height];
  g.save(); g.clip(path);
  g.fillStyle = color; g.fillRect(x - 20, y - 20, w + 40, h + 40);
  const d = Math.max(w, h);
  for (let i = 0; i < 3; i++) {
    const cx = x + r() * w, cy = y + r() * h, rad = d * (0.3 + r() * 0.5), k = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const c = i === 0 ? '255,240,220' : i === 1 ? '6,0,20' : '255,255,255';
    k.addColorStop(0, `rgba(${c},${i === 1 ? 0.4 : 0.3})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - 20, y - 20, w + 40, h + 40);
  }
  const a = r() * TAU;
  for (let i = 0; i < 7; i++) {
    g.strokeStyle = r() < 0.5 ? `rgba(255,245,255,${0.06 + r() * 0.16})` : `rgba(10,0,30,${0.06 + r() * 0.18})`; g.lineWidth = 1 + r() * d * 0.035;
    const px = x + r() * w, py = y + r() * h, l = d * 0.7; g.beginPath(); g.moveTo(px - Math.cos(a) * l, py - Math.sin(a) * l);
    g.quadraticCurveTo(px + (r() - 0.5) * d * 0.4, py + (r() - 0.5) * d * 0.4, px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 6; i++) { const bx = x + r() * w, by = y + r() * h, br = 1 + r() * r() * 7; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(bx - br * 0.3, by - br * 0.3, br * 0.3, 0, TAU); g.fill(); }
  g.restore();
  if (!lead) return;
  g.strokeStyle = LEAD; g.lineJoin = g.lineCap = 'round'; g.lineWidth = lead; g.stroke(path);
  g.save(); g.setLineDash([20 + r() * 90, 60 + r() * 160]); g.lineWidth = lead * 1.6; g.stroke(path); g.restore();
}

// ゆがんだ格子のガラス。隣り合う辺は同じ曲がりを使う
function mosaic(g, W, H, cell, color, r, lead = 9) {
  const nx = Math.ceil(W / cell), ny = Math.ceil(H / cell), P = [], E = new Map();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([(i + (i && i < nx ? (r() - 0.5) * 0.7 : 0)) * W / nx, (j + (j && j < ny ? (r() - 0.5) * 0.7 : 0)) * H / ny]);
  const at = (i, j) => j * (nx + 1) + i;
  const edge = (path, a, b) => {
    const key = a < b ? a * 10000 + b : b * 10000 + a;
    if (!E.has(key)) { const A = P[Math.min(a, b)], B = P[Math.max(a, b)], k = (r() - 0.5) * 0.45; E.set(key, [(A[0] + B[0]) / 2 - (B[1] - A[1]) * k, (A[1] + B[1]) / 2 + (B[0] - A[0]) * k]); }
    path.quadraticCurveTo(...E.get(key), ...P[b]);
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], split = r() < 0.35;
    for (const ids of split ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [q]) {
      const path = new Path2D(); path.moveTo(...P[ids[0]]); for (let k = 0; k < ids.length; k++) edge(path, ids[k], ids[(k + 1) % ids.length]); path.closePath();
      const xs = ids.map((n) => P[n][0]), ys = ids.map((n) => P[n][1]), bx = [Math.min(...xs), Math.min(...ys)];
      pane(g, path, color((bx[0] + Math.max(...xs)) / 2, (bx[1] + Math.max(...ys)) / 2), r, lead, [bx[0], bx[1], Math.max(...xs) - bx[0], Math.max(...ys) - bx[1]]);
    }
  }
}

const poly = (pts) => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); return p; };
const circle = (x, y, rx, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
function petalPath(x, y, a, len, wid) {
  const p = new Path2D(), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  p.moveTo(x, y); p.bezierCurveTo(...at(len * 0.25, -wid), ...at(len, -wid * 0.8), ...at(len, 0)); p.bezierCurveTo(...at(len, wid * 0.8), ...at(len * 0.25, wid), x, y); return p;
}
function bloom(g, x, y, R, color, r, lead = 6) {
  const a = r() * TAU;
  for (let i = 0; i < 6; i++) pane(g, petalPath(x, y, a + i * TAU / 6, R, R * 0.55), color, r, lead, [x - R, y - R, R * 2, R * 2]);
  pane(g, circle(x, y, R * 0.28), '#ffd34a', r, lead * 0.8, [x - R, y - R, R * 2, R * 2]);
}
function vine(g, pts, width, r, leafColor = GREEN) {
  g.lineCap = g.lineJoin = 'round';
  const p = new Path2D(); p.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; p.quadraticCurveTo(a[0] + (b[1] - a[1]) * 0.35, a[1] - (b[0] - a[0]) * 0.35, ...b); }
  g.strokeStyle = LEAD; g.lineWidth = width + 10; g.stroke(p); g.strokeStyle = '#1c4a34'; g.lineWidth = width; g.stroke(p);
  for (const [x, y] of pts) for (let i = 0; i < 3; i++) {
    const a = r() * TAU;
    pane(g, petalPath(x, y, a, width * 3.4, width * 1.3), pick(r, leafColor), r, 4, [x - width * 4, y - width * 4, width * 8, width * 8]);
    g.fillStyle = LEAD; g.fill(poly([[x + Math.cos(a + 2) * width * 0.4, y + Math.sin(a + 2) * width * 0.4], [x + Math.cos(a + 2.6) * width * 2.2, y + Math.sin(a + 2.6) * width * 2.2], [x + Math.cos(a + 3.2) * width * 0.4, y + Math.sin(a + 3.2) * width * 0.4]]));
  }
}

const cv = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// ---- 床。1024px が 4x4 マス ----
const wrap = (s, fn) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) fn(ox, oy); };
const FLOOR = {
  table(g, s, r) { // 工房の板床
    g.fillStyle = '#2a170e'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 8; j++) for (let x = -r() * 400, y = j * s / 8; x < s;) {
      const w = 340 + r() * 300, v = 0.75 + r() * 0.55;
      for (const ox of [0, s]) { g.fillStyle = shadeHex('#70401f', v); g.fillRect(x + ox + 3, y + 3, w - 6, s / 8 - 6); }
      for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(30,10,0,${0.15 + r() * 0.3})`; g.lineWidth = 1 + r() * 3; const yy = y + 8 + r() * (s / 8 - 16); g.beginPath(); g.moveTo(x + 6, yy); g.bezierCurveTo(x + w * 0.3, yy + 9, x + w * 0.6, yy - 9, x + w - 6, yy); g.stroke(); }
      x += w;
    }
    for (let i = 0; i < 60; i++) { g.fillStyle = shadeHex(pick(r, DUSK), 1.2); const x = r() * s, y = r() * s; g.fill(poly([[x, y], [x + 8 + r() * 12, y + r() * 6], [x + r() * 6, y + 7 + r() * 10]])); }
  },
  leaf(g, s, r) { // 森。藍の大きなガラスに深緑の葉
    mosaic(g, s, s, 256, () => shadeHex(pick(r, ['#101c52', '#14285e', '#1a1648', '#0e3048']), 0.85 + r() * 0.3), r, 12);
    for (let i = 0; i < 12; i++) { const x = r() * s, y = r() * s, a = r() * TAU, c = pick(r, GREEN); wrap(s, (ox, oy) => pane(g, petalPath(x + ox, y + oy, a, 130, 48), c, rng(i * 7 + 3), 8, [x + ox - 130, y + oy - 130, 260, 260])); }
  },
  floor(g, s, r) { // 台所。琥珀の八角タイル
    g.fillStyle = '#3a1a12'; g.fillRect(0, 0, s, s); const q = s / 4, k = q * 0.29;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * q, y = j * q; pane(g, poly([[x + k, y], [x + q - k, y], [x + q, y + k], [x + q, y + q - k], [x + q - k, y + q], [x + k, y + q], [x, y + q - k], [x, y + k]]), pick(r, ['#c4681e', '#d8842a', '#b4501c', '#e09a3a']), r, 8, [x, y, q, q]); }
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) pane(g, poly([[i * q - k, j * q], [i * q, j * q - k], [i * q + k, j * q], [i * q, j * q + k]]), (i + j) % 2 ? '#123a6e' : '#0f5a5a', r, 8, [i * q - k, j * q - k, k * 2, k * 2]);
  },
  cloth(g, s, r) { // 塔の石
    g.fillStyle = '#1a1626'; g.fillRect(0, 0, s, s); const q = s / 4;
    for (let j = 0; j < 4; j++) for (let x = -r() * q; x < s;) {
      const w = q * (0.8 + r()), v = 0.8 + r() * 0.4;
      for (const ox of [0, s]) { g.fillStyle = shadeHex('#6a6488', v); g.beginPath(); g.roundRect(x + ox + 6, j * q + 6, w - 12, q - 12, 22); g.fill(); }
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,10,40' : '210,200,255'},${r() * 0.18})`; g.beginPath(); g.arc(x + 12 + r() * (w - 24), j * q + 12 + r() * (q - 24), 1 + r() * 9, 0, TAU); g.fill(); }
      x += w;
    }
  },
  lawn(g, s, r) { // 大広間の寄せ木。矢羽根
    g.fillStyle = '#1c0c0c'; g.fillRect(0, 0, s, s); const q = s / 4;
    for (let i = 0; i < 4; i++) for (let j = -1; j < 9; j++) {
      const x = i * q, y = j * q / 2, d = i % 2 ? -q / 2 : q / 2, o = i % 2 ? q / 2 : 0;
      g.fillStyle = shadeHex(j % 2 ? '#8a4a24' : '#5a2a1a', 0.8 + ((j + 8) % 8) * 0.04 + (i % 2) * 0.1);
      g.fill(poly([[x + 3, y + o + 3], [x + q - 3, y + o + d + 3], [x + q - 3, y + o + d + q / 2 - 3], [x + 3, y + o + q / 2 - 3]]));
      for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(255,200,140,.14)'; g.lineWidth = 2; const t = 12 + r() * (q / 2 - 24); g.beginPath(); g.moveTo(x + 8, y + o + t); g.lineTo(x + q - 8, y + o + d + t); g.stroke(); }
    }
  },
  bed(g, s, r) { mosaic(g, s, s, 340, () => shadeHex(pick(r, ['#5a1438', '#481a52', '#6a1c2c', '#2c1a5a']), 0.9 + r() * 0.3), r, 10); },
  chute(g, s, r) { mosaic(g, s, s, 200, () => shadeHex(pick(r, ['#2a50c0', '#3a3ab0', '#6a2ea0', '#1a70a0']), 0.8 + r() * 0.35), r, 14); },
};
const floorTex = {};
const ftex = (k) => (floorTex[k] ||= (() => { const t = cv(1024, 1024, (g, s) => FLOOR[k](g, s, rng(k.length * 131 + 7))); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());

// ---- 窓の絵 ----
const arch = (w, h, m = 8) => { const p = new Path2D(), R = w / 2 - m; p.moveTo(m, h - m); p.lineTo(m, R * 1.15 + m); p.bezierCurveTo(m, R * 0.35, w * 0.3, m, w / 2, m); p.bezierCurveTo(w * 0.7, m, w - m, R * 0.35, w - m, R * 1.15 + m); p.lineTo(w - m, h - m); p.closePath(); return p; };
function arched(w, h, seed, draw) {
  return cv(w, h, (g) => { const r = rng(seed), a = arch(w, h); g.save(); g.clip(a); draw(g, w, h, r); g.restore(); g.strokeStyle = LEAD; g.lineWidth = 24; g.stroke(a); });
}
// 森の窓。藍の空に黒い幹といばら
const forestWin = (seed) => arched(512, 896, seed, (g, w, h, r) => {
  mosaic(g, w, h, 150, (x, y) => shadeHex(pick(r, y < h * 0.4 ? ['#2a3aa0', '#3a2a92', '#1a5a96'] : ['#14226e', '#0f2a52', '#2a1a66']), 1.1 - y / h * 0.4), r, 8);
  const mx = w * (0.25 + r() * 0.5); pane(g, circle(mx, h * 0.2, 56), '#d8ecff', r, 10, [mx - 56, h * 0.2 - 56, 112, 112]);
  for (let i = 0; i < 3; i++) { const x = w * (0.1 + i * 0.4 + r() * 0.1); pane(g, poly([[x - 26, h], [x - 8, h * 0.45], [x - 40, h * 0.24], [x + 2, h * 0.38], [x + 30, h * 0.2], [x + 14, h * 0.5], [x + 34, h]]), '#120c22', r, 10); }
  for (let j = 0; j < 4; j++) { const y = h * (0.5 + j * 0.14); vine(g, [[-20, y], [w * 0.3, y - 60 + r() * 90], [w * 0.62, y + r() * 80], [w + 20, y - 40 * r()]], 14, r); }
  for (let i = 0; i < 5; i++) bloom(g, r() * w, h * (0.55 + r() * 0.4), 26 + r() * 14, '#c8203e', r);
});
// 明るい窓。琥珀と紅の大きな面に花と鳥
const roseWin = (seed) => arched(512, 896, seed, (g, w, h, r) => {
  const main = pick(r, [['#c8283c', '#8a1a5a'], ['#2742b0', '#1a6a86'], ['#6a2390', '#3a2a92'], ['#d8842a', '#a41c46']]);
  mosaic(g, w, h, 190, (x) => shadeHex(x > w * 0.18 && x < w * 0.82 ? main[0] : main[1], 0.85 + r() * 0.35), r, 9);
  pane(g, circle(w / 2, h * 0.34, 130), '#ffd36a', r, 12, [w / 2 - 130, h * 0.34 - 130, 260, 260]);
  const by = h * 0.34;
  pane(g, petalPath(w / 2 - 20, by, -2.4, 120, 46), '#1a8aa0', r, 7, [w / 2 - 140, by - 100, 200, 140]); pane(g, petalPath(w / 2 - 20, by + 4, -0.5, 130, 46), '#2aa0b0', r, 7, [w / 2 - 30, by - 90, 170, 120]); pane(g, circle(w / 2 - 14, by + 12, 56, 30, 0.2), '#2742b0', r, 7, [w / 2 - 70, by - 20, 120, 70]); pane(g, circle(w / 2 + 44, by - 2, 22), '#2742b0', r, 6, [w / 2 + 20, by - 26, 50, 50]);
  vine(g, [[w * 0.5, h], [w * 0.3, h * 0.82], [w * 0.62, h * 0.66], [w * 0.45, h * 0.52]], 16, r);
  for (const [x, y, R] of [[0.3, 0.8, 60], [0.66, 0.66, 72], [0.44, 0.52, 48]]) bloom(g, x * w, y * h, R, '#ff6a7a', r, 8);
});
// 塔の細窓。1 色がはっきり勝つ
const slitWin = (color, seed) => arched(192, 768, seed, (g, w, h, r) => { mosaic(g, w, h, 110, () => shadeHex(color, 0.8 + r() * 0.6), r, 8); bloom(g, w / 2, h * 0.3, 60, '#ffe9a8', r, 7); });

// 温室の天窓。花と星と鳥
const skyTex = () => cv(1024, 1024, (g, s) => {
  const r = rng(91), c = s / 2;
  g.save(); g.clip(circle(c, c, c - 4));
  const sector = (a0, a1, r0, r1, col, lead = 11) => { const p = new Path2D(); p.arc(c, c, r1, a0, a1); p.arc(c, c, r0, a1, a0, true); p.closePath(); const am = (a0 + a1) / 2, rm = (r0 + r1) / 2, d = r1 - r0; pane(g, p, col, r, lead, [c + Math.cos(am) * rm - d, c + Math.sin(am) * rm - d, d * 2, d * 2]); };
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; sector(a, a + TAU / 12, 250, 510, i % 2 ? '#2742b0' : '#6a2390'); sector(a, a + TAU / 12, 120, 250, i % 2 ? '#c8283c' : '#a41c46'); }
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * TAU / 12, x = c + Math.cos(a) * 385, y = c + Math.sin(a) * 385;
    if (i % 3 === 0) bloom(g, x, y, 74, '#ffb45c', r);
    else if (i % 3 === 1) pane(g, poly([...Array(10)].map((_, k) => { const b = k * TAU / 10, R = k % 2 ? 28 : 74; return [x + Math.cos(b) * R, y + Math.sin(b) * R]; })), '#ffe9a8', r, 8, [x - 74, y - 74, 148, 148]);
    else { for (const d of [-1, 1]) pane(g, petalPath(x, y, a + d * 1.7, 86, 30), '#2aa0b0', r, 7, [x - 90, y - 90, 180, 180]); pane(g, circle(x, y, 40, 24, a), '#1a6a86', r, 7, [x - 40, y - 40, 80, 80]); }
  }
  bloom(g, c, c, 140, '#ff6a7a', r, 12);
  g.restore(); g.strokeStyle = LEAD; g.lineWidth = 26; g.beginPath(); g.arc(c, c, c - 14, 0, TAU); g.stroke();
});

// 大窓。朝日と、横顔の少女。open で目が開き、いばらが花になる
const greatTex = (open) => arched(1024, 1229, 5, (g, W, H, r) => {
  const sx = 150, sy = 330;
  mosaic(g, W, H, 210, (x, y) => { const d = Math.hypot(x - sx, y - sy) / 1000; return shadeHex(d < 0.3 ? pick(r, ['#ffe9a8', '#ffd36a']) : d < 0.55 ? pick(r, ['#ff9e4a', '#ff7a5a']) : d < 0.8 ? pick(r, ['#e8507a', '#b42a6a']) : pick(r, ['#4a2a90', '#2742b0']), 0.9 + r() * 0.25); }, r, 9);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; pane(g, poly([[sx + Math.cos(a - 0.05) * 120, sy + Math.sin(a - 0.05) * 120], [sx + Math.cos(a - 0.035) * 520, sy + Math.sin(a - 0.035) * 520], [sx + Math.cos(a + 0.09) * 500, sy + Math.sin(a + 0.09) * 500], [sx + Math.cos(a + 0.05) * 120, sy + Math.sin(a + 0.05) * 120]]), i % 2 ? '#ffe9a8' : '#ffc24a', r, 7, [sx - 400, sy - 400, 800, 800]); }
  pane(g, circle(sx, sy, 118), '#fff4c8', r, 14, [sx - 118, sy - 118, 236, 236]);
  const curve = (a) => { const p = new Path2D(); p.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 6) p.bezierCurveTo(...a.slice(i, i + 6)); p.closePath(); return p; };
  // 太さに強弱のある鉛の線。中ほどが太く、両端が細い
  const taper = (a, w, color = LEAD) => {
    const at = (t) => [0, 1].map((k) => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * a[2 + k] + 3 * (1 - t) * t * t * a[4 + k] + t ** 3 * a[6 + k]);
    g.lineCap = 'round'; g.strokeStyle = color;
    for (let i = 0; i < 24; i++) { g.lineWidth = w * (0.25 + 0.75 * Math.sin((i + 0.5) / 24 * Math.PI)); g.beginPath(); g.moveTo(...at(i / 24)); g.lineTo(...at((i + 1) / 24)); g.stroke(); }
  };
  // 髪の束。2 本の曲線の間を 1 枚のガラスにする
  const strand = (a, b, col) => {
    const p = new Path2D(); p.moveTo(a[0], a[1]); p.bezierCurveTo(...a.slice(2)); p.lineTo(b[6], b[7]); p.bezierCurveTo(b[4], b[5], b[2], b[3], b[0], b[1]); p.closePath();
    const xs = [...a, ...b].filter((_, i) => !(i % 2)), ys = [...a, ...b].filter((_, i) => i % 2), x = Math.min(...xs), y = Math.min(...ys);
    pane(g, p, col, r, 5, [x, y, Math.max(...xs) - x, Math.max(...ys) - y]);
  };
  // 後ろの髪。頭の上から肩へ流れる細いガラス
  const HAIR = ['#7a2a1c', '#a8481e', '#c86a24', '#8a2030', '#d88a2c', '#64201c'];
  const flow = (i) => { const t = i / 11; return [520 + t * 90, 290 + t * 20, 700 + t * 170, 190 + t * 150, 910 + t * 60 - t * t * 260, 520 + t * 260, 960 - t * 340 + Math.sin(i * 1.7) * 30, 900 + t * 260]; };
  g.save(); g.translate(540, 780); g.scale(1.24, 1.14); g.translate(-540, -740);
  for (let i = 0; i < 11; i++) strand(flow(i), flow(i + 1), HAIR[i % HAIR.length]);
  g.restore();
  g.save(); g.translate(0, -30);
  // 普段着。紺の上っぱりと生成りの襟
  pane(g, curve([510, 846, 420, 880, 290, 960, 250, 1229, 470, 1229, 700, 1229, 880, 1229, 850, 1030, 750, 900, 640, 850, 600, 850, 540, 848, 510, 846]), '#2346a8', r, 13);
  for (const a of [[420, 900, 380, 1000, 360, 1100, 350, 1220], [690, 900, 740, 1000, 760, 1100, 760, 1220]]) taper(a, 12);
  pane(g, curve([488, 830, 480, 900, 520, 935, 575, 900, 610, 940, 690, 915, 690, 835, 630, 860, 540, 860, 488, 830]), '#f4e8cc', r, 9);
  g.fillStyle = '#2346a8'; g.fillRect(262, 1215, 600, 44); g.restore();
  g.save(); g.translate(540, 780); g.scale(1.24, 1.14); g.translate(-540, -740);
  // 首と、10 歳くらいの横顔。ひたいは丸く、鼻と口とあごは小さくなだらかに
  pane(g, curve([500, 730, 512, 780, 508, 820, 490, 842, 540, 872, 610, 872, 650, 838, 630, 800, 632, 740, 650, 690, 600, 690, 540, 710, 500, 730]), '#f4c4a2', r, 7);
  const face = curve([560, 318, 470, 320, 404, 388, 394, 470, 390, 510, 398, 530, 394, 552, 386, 573, 374, 590, 376, 603, 380, 616, 392, 614, 398, 622, 396, 632, 386, 637, 390, 645, 394, 650, 404, 651, 398, 658, 394, 666, 404, 670, 406, 678, 402, 698, 416, 718, 452, 722, 500, 725, 560, 704, 610, 672, 680, 624, 720, 540, 690, 420, 660, 350, 610, 318, 560, 318]);
  g.save(); g.clip(face); g.fillStyle = '#ffdcc0'; g.fillRect(0, 0, W, H);
  for (const [x, y, rad, c] of [[410, 430, 260, '255,240,212,.6'], [490, 646, 80, '240,120,110,.2'], [690, 470, 220, '190,100,110,.38'], [520, 790, 130, '170,90,90,.3']]) { const k = g.createRadialGradient(x, y, 0, x, y, rad); k.addColorStop(0, `rgba(${c})`); k.addColorStop(1, `rgba(${c.replace(/[^,]+$/, '0')})`); g.fillStyle = k; g.fillRect(0, 0, W, H); }
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,250,${0.15 + r() * 0.3})`; g.lineWidth = 1.5; g.stroke(circle(380 + r() * 300, 330 + r() * 440, 1 + r() * r() * 5)); }
  g.restore();
  taper([560, 318, 420, 326, 386, 440, 398, 532], 12); taper([398, 532, 394, 565, 372, 589, 376, 603], 11); taper([376, 603, 380, 618, 390, 613, 398, 622], 8);
  taper([398, 622, 396, 634, 386, 637, 390, 645], 7); taper([398, 656, 392, 669, 408, 667, 406, 678], 7); taper([406, 678, 398, 712, 420, 723, 456, 722], 11); taper([456, 722, 520, 722, 590, 692, 640, 640], 13);
  taper([508, 723, 512, 744, 508, 768, 490, 786], 10); taper([642, 650, 626, 704, 630, 752, 652, 782], 12);
  // 目、眉、口。まぶたは半分ひらく
  g.fillStyle = '#d4707a'; g.fill(curve([390, 643, 400, 648, 408, 651, 426, 653, 416, 658, 404, 658, 398, 658, 394, 664, 396, 669, 408, 666, 418, 661, 424, 658, 426, 653]));
  taper([390, 646, 402, 653, 418, 654, 434, 648], 6);
  taper([414, 496, 436, 480, 468, 480, 496, 494], 11, '#5a2014');
  if (open) {
    const eye = curve([422, 552, 436, 538, 466, 536, 486, 548, 470, 565, 440, 566, 422, 552]);
    g.save(); g.clip(eye); g.fillStyle = '#fffaf0'; g.fillRect(410, 520, 90, 60); g.fillStyle = '#284a90'; g.fill(circle(444, 552, 14, 18)); g.fillStyle = '#0c0c28'; g.fill(circle(442, 552, 8, 11)); g.fillStyle = '#fff'; g.fill(circle(441, 556, 3.5)); g.fillStyle = '#f6c6a8'; g.fill(curve([400, 510, 500, 510, 500, 510, 500, 551, 478, 546, 444, 544, 418, 555])); g.restore();
    taper([416, 555, 436, 545, 468, 543, 496, 552], 13); taper([430, 563, 446, 568, 464, 568, 478, 562], 3); taper([420, 530, 442, 518, 470, 520, 488, 532], 4, '#a8604c');
  } else {
    taper([420, 546, 440, 562, 470, 562, 492, 544], 10);
    for (const x of [436, 454, 472]) taper([x, 558, x - 1, 564, x - 3, 568, x - 6, 572], 4);
  }
  // 前髪と横の髪
  const front = (i) => { const t = i / 6; return [500 + t * 50, 300 - t * 22, 420 + t * 340, 300 + t * 20, 392 + t * 420, 360 + t * 260, 398 + t * 300 + (i ? 60 : 0), 430 + t * 340]; };
  const fr = curve([398, 442, 392, 330, 470, 268, 575, 272, 720, 280, 790, 420, 770, 560, 760, 700, 830, 800, 760, 920, 690, 860, 640, 760, 640, 660, 630, 540, 600, 420, 540, 374, 490, 352, 430, 390, 398, 442]);
  g.save(); g.clip(fr); g.fillStyle = '#8a2c24'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) strand(front(i), front(i + 1), HAIR[(i + 2) % HAIR.length]);
  g.restore(); g.strokeStyle = LEAD; g.lineWidth = 11; g.stroke(fr);
  for (const [a, w] of [[[520, 290, 640, 300, 720, 420, 690, 600], 9], [[690, 600, 670, 720, 790, 780, 750, 900], 12], [[500, 310, 450, 330, 410, 380, 404, 436], 8]]) taper(a, w);
  // 眉の上で切りそろえた前髪
  const bangs = curve([396, 452, 392, 360, 450, 300, 540, 300, 620, 300, 650, 360, 640, 430, 610, 420, 590, 390, 580, 420, 560, 455, 530, 430, 520, 400, 505, 450, 470, 458, 455, 420, 440, 455, 410, 462, 396, 452]);
  pane(g, bangs, '#a8481e', r, 9, [390, 300, 260, 160]);
  for (const a of [[540, 310, 520, 350, 520, 380, 520, 400], [520, 310, 470, 340, 455, 390, 455, 420], [570, 315, 590, 340, 592, 370, 590, 390]]) taper(a, 7);
  // 髪に編んだ蔓と花と葉
  vine(g, [[430, 320], [560, 262], [690, 300], [780, 420], [790, 560]], 9, r);
  for (const [x, y, R] of [[560, 270, 30], [700, 312, 42], [784, 446, 34], [800, 600, 24], [780, 800, 30], [860, 700, 22]]) { if (open) bloom(g, x, y, R, R > 33 ? '#fff0e0' : '#ff7a8a', r, 6); else pane(g, circle(x, y, R * 0.35, R * 0.5), '#8a2040', r, 6, [x - R, y - R, R * 2, R * 2]); }
  g.restore();
  pane(g, curve([466, 822, 468, 890, 540, 910, 574, 862, 610, 912, 696, 892, 690, 818, 650, 850, 510, 856, 466, 822]), '#f4e8cc', r, 9, [466, 818, 232, 96]);
  // 縁のいばら。朝には花が開く
  const ring = [[60, 1200], [50, 940], [90, 720], [40, 520], [110, 300], [260, 130], [480, 50], [700, 90], [880, 220], [970, 430], [940, 640], [990, 850], [950, 1070]];
  vine(g, ring, 22, r); vine(g, [[20, 1190], [260, 1150], [520, 1200], [760, 1140], [1000, 1190]], 20, r);
  const spots = [...ring, [260, 1150], [520, 1200], [760, 1140], [720, 300], [800, 500], [860, 760]];
  spots.forEach(([x, y], i) => { if (open) bloom(g, x + (r() - 0.5) * 30, y + (r() - 0.5) * 30, i > 15 ? 40 : 58, i % 3 ? '#ff5a78' : '#fff0e0', r, 7); else if (i % 3 === 0) pane(g, circle(x, y, 18, 26), '#6a1030', r, 6, [x - 26, y - 26, 52, 52]); });
});

// ---- 人の顔 ----
const faceTex = (open, skin = '#ffd4b2') => cv(256, 256, (g) => {
  g.fillStyle = skin; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.fill();
  for (const x of [58, 198]) { const k = g.createRadialGradient(x, 160, 0, x, 160, 36); k.addColorStop(0, 'rgba(240,90,90,.6)'); k.addColorStop(1, 'rgba(240,90,90,0)'); g.fillStyle = k; g.fillRect(x - 36, 124, 72, 72); }
  g.strokeStyle = g.fillStyle = '#1a0c14'; g.lineCap = 'round';
  for (const x of [80, 176]) {
    if (open) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 124, 27, 24, 0, 0, TAU); g.fill(); g.fillStyle = '#2a3a80'; g.beginPath(); g.arc(x, 127, 18, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 6, 119, 7, 0, TAU); g.fill(); g.lineWidth = 9; g.beginPath(); g.ellipse(x, 124, 28, 25, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
    else { g.lineWidth = 9; g.beginPath(); g.arc(x, 112, 27, 0.5, Math.PI - 0.5); g.stroke(); g.lineWidth = 5; for (const d of [-18, 0, 18]) { g.beginPath(); g.moveTo(x + d, 137 - Math.abs(d) * 0.25); g.lineTo(x + d * 1.4, 150 - Math.abs(d) * 0.25); g.stroke(); } }
  }
  g.strokeStyle = '#a03048'; g.lineWidth = 7; g.beginPath(); g.arc(128, 168, 26, 0.6, Math.PI - 0.6); g.stroke();
  g.strokeStyle = LEAD; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.stroke();
});

const tint = new THREE.Color();
const ST = { faces: [] }; // 面を作るたびに入れ替える。faces は先に作る仕掛けの 3 人を残す
const basic = (o) => new THREE.MeshBasicMaterial(o);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const glassy = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, clearcoat: 1, emissive: lin(color), emissiveIntensity: 0.45, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d), SPH = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b), CYL = (a, b, h, n = 16, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);

// 動かないものは材質ごとに 1 つへまとめる
function bag() {
  const m = new Map();
  const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
    if (!m.has(mat)) m.set(mat, []); m.get(mat).push(g);
  };
  const into = (group, cast = false) => { for (const [mat, gs] of m) { const o = new THREE.Mesh(mergeGeometries(gs), mat); o.castShadow = cast && !mat.transparent; o.receiveShadow = !mat.transparent; if (mat.transparent) o.userData.fx = true; group.add(o); } };
  return { add, into };
}

// 人。顔はカメラへ向ける
function person(cloth, hair, { s = 1, seated = true } = {}) {
  const o = new THREE.Group(), c = std(cloth, { roughness: 0.5, emissive: lin(cloth), emissiveIntensity: 0.18 }), h = std(hair), skin = std('#f4c4a0', { emissive: lin('#7a3a28'), emissiveIntensity: 0.3 });
  const b = bag();
  b.add(new THREE.ConeGeometry(0.5, seated ? 0.8 : 1.1, 14), c, 0, seated ? 0.4 : 0.55, 0);
  const hy = seated ? 1.02 : 1.3;
  b.add(SPH(0.34), h, -0.05, hy + 0.05, -0.05);
  for (const d of [-1, 1]) { b.add(CYL(0.07, 0.09, 0.55, 8), c, 0.3 * d * 0.7 + 0.12, hy - 0.48, -0.3 * d * 0.7 + 0.12, 0, 0.5, d * 0.3); b.add(SPH(0.09, 8, 6), skin, 0.14 * d + 0.3, hy - 0.72, -0.14 * d + 0.3); }
  b.into(o, true);
  const closed = faceTex(false), awake = faceTex(true), face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), basic({ map: closed, color: new THREE.Color(0.85, 0.85, 0.85) }));
  face.position.set(0.21, hy, 0.21); face.rotation.y = YAW; face.material.map = closed; o.add(face);
  ST.faces.push({ face, closed, awake }); o.scale.setScalar(s); return o;
}

// 寝ている犬と猫
function curl(color, s = 1) {
  const o = new THREE.Group(), m = std(color, { emissive: lin(color), emissiveIntensity: 0.16 }), dark = std('#1a0c10'), b = bag();
  b.add(SPH(0.5), m, 0, 0.22, 0, 0.6, 0, 0, 1.15, 0.55, 0.95);
  const h = 0.46, ear = std(color, { emissive: lin(color), emissiveIntensity: 0.04 });
  ear.color.multiplyScalar(0.45);
  b.add(SPH(0.32), m, h, 0.34, h);
  for (const d of [-1, 1]) { b.add(new THREE.ConeGeometry(0.12, 0.26, 8), ear, h + d * 0.18, 0.64, h - d * 0.18); b.add(new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI), dark, h + d * 0.095 + 0.215, 0.38, h - d * 0.095 + 0.215, YAW, 0, Math.PI); }
  b.add(SPH(0.055, 8, 6), dark, h + 0.235, 0.29, h + 0.235);
  b.add(new THREE.TorusGeometry(0.46, 0.09, 8, 20, 3.6), m, 0, 0.14, 0, 0, Math.PI / 2);
  b.into(o, true); o.scale.setScalar(s); return o;
}

// 寝息。背中がゆっくり上下して、小さな泡が立ちのぼる
function sleeping(pet, anim, phase) {
  const o = new THREE.Group(), s = pet.scale.x, soft = softTex();
  const puffs = [0, 1, 2].map(() => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#dff0ff', transparent: true, depthWrite: false })); p.userData.fx = true; o.add(p); return p; });
  anim.push((t) => { pet.scale.set(s, s * (1 + Math.sin(t * 2 + phase) * 0.09), s); puffs.forEach((p, i) => { const k = (t * 0.45 + i / 3 + phase) % 1; p.position.set(0.55 + k * 0.4, 0.8 + k * 1.3, 0.55); p.scale.setScalar(0.2 + k * 0.45); p.material.opacity = 0.8 * Math.sin(k * Math.PI); }); });
  o.add(pet); return o;
}

const softTex = () => cv(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.4, 'rgba(255,255,255,.4)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
// 床に落ちる色の影。窓の形に色ガラスが並ぶ
const poolTex = (seed, cols) => cv(512, 512, (g) => {
  const r = rng(seed), src = cv(512, 512, (c) => {
    c.beginPath(); c.moveTo(96, 480); c.lineTo(96, 200); c.bezierCurveTo(96, 90, 190, 40, 256, 24); c.bezierCurveTo(322, 40, 416, 90, 416, 200); c.lineTo(416, 480); c.closePath(); c.clip();
    mosaic(c, 512, 512, 92, () => pick(r, cols), r, 13);
    bloom(c, 256, 190, 92, cols[0], r, 13);
  });
  g.filter = 'blur(5px)'; g.setTransform(1, 0, -0.2, 1, 52, 0); g.drawImage(src.image || src, 0, 0);
});
const beamTex = () => cv(64, 256, (g) => { const k = g.createLinearGradient(0, 0, 64, 0); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(0.5, 'rgba(255,255,255,1)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,.9)'); v.addColorStop(1, 'rgba(0,0,0,.1)'); g.fillStyle = v; g.fillRect(0, 0, 64, 256); });
const additive = (o) => basic({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });

export default {
  ground: -3,
  dust: [0.25, 0.07, '#ffd9a0'],
  floor: { main: ['#ffffff', '#e4e0f0'] },
  rail: { color: '#3a2c1c', metalness: 0.85, roughness: 0.32 },
  trim: { color: '#c89a50', metalness: 1, roughness: 0.3 },
  skirt: 0.9,

  mat(name) {
    const k = name === 'main' ? 'floor' : FLOOR[name] ? name : 'table', map = ftex(k), glass = k === 'leaf' || k === 'bed' || k === 'chute';
    return new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: glass ? 1.4 : 2, vertexColors: true, roughness: glass ? 0.18 : k === 'lawn' || k === 'floor' ? 0.3 : 0.7, clearcoat: glass || k === 'lawn' ? 1 : 0.2, clearcoatRoughness: 0.15, emissive: new THREE.Color(1, 1, 1), emissiveMap: map, emissiveIntensity: { chute: 0.75, leaf: 0.78, bed: 0.55, cloth: 0.45, floor: 0.4, table: 0.48, lawn: 0.6 }[k] });
  },
  side(name) { return std(name === 'floor' ? '#3a1c18' : name === 'lawn' ? '#2a1218' : '#1c1838', { side: THREE.DoubleSide, roughness: 0.5 }); },

  sheet(s, kit) {
    if (s.skin !== 'stair') return null;
    return sheetMesh(s, this.mat('cloth'), std('#2c2644', { side: THREE.DoubleSide }), kit.anim, 0.5);
  },

  sky(g, W, H, r) {
    mosaic(g, W, H, 210, (x, y) => shadeHex(pick(r, DEEP), 0.45 + r() * 0.2 + (y / H) * 0.15), r, 7);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,240,210,${r() * 0.7})`; g.beginPath(); g.arc(r() * W, r() * H * 0.6, 0.6 + r() * r() * 2.6, 0, TAU); g.fill(); }
  },

  build(kit) {
    const { group, anim, L, world } = kit, S = world.stage;
    Object.assign(ST, { faces: (ST.faces || []).slice(-3), pools: [], buds: [], done: 0, last: 0 });
    const B = bag(), r = rng(17), soft = softTex();
    const lead = std('#120e1a', { metalness: 0.6, roughness: 0.4 }), brick = std('#6a2c20', { roughness: 0.85 }), wood = std('#4a2816', { roughness: 0.6 }), stone = std('#3a3456', { roughness: 0.8 }), iron = std('#14121a', { metalness: 0.7, roughness: 0.35 }), brass = std('#c89a50', { metalness: 1, roughness: 0.3 });
    const lit = (t, k = 1) => basic({ map: t, alphaTest: 0.5, color: new THREE.Color(k, k, k), side: THREE.DoubleSide });
    const window_ = (mat, w, h, x, y, z, ry = 0) => { group.add(mesh(new THREE.PlaneGeometry(w, h), mat, x, y + h / 2, z)); group.children.at(-1).rotation.y = ry; };
    const pool = (seed, cols, w, d, x, y, z, ry = 0, k = 0.5) => {
      const m = mesh(new THREE.PlaneGeometry(w, d), additive({ map: poolTex(seed, cols), opacity: k }), x, y + 0.025, z); m.rotation.set(-Math.PI / 2, 0, ry); m.userData.fx = true; group.add(m); ST.pools.push({ m, k, x, y, z, lit: 0 });
    };
    const bt = beamTex();
    const beam = (color, from, to, w, k = 0.35) => {
      const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = a.clone().sub(b), len = d.length(); d.normalize();
      const side = new THREE.Vector3(1, 0, -1).normalize(), n = new THREE.Vector3().crossVectors(side, d).normalize();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), additive({ map: bt, color, opacity: k }));
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, d, n)); m.position.copy(a).add(b).multiplyScalar(0.5); m.userData.fx = true; group.add(m); return m;
    };
    const glow = (color, size, x, y, z, k = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); s.userData.fx = true; group.add(s); return s; };

    // 底の色ガラスの地面。場所ごとに色と模様が変わる
    const zone = (x, z) => (z > 30 ? 0 : z > 19 ? 1 : x > 8 && z > 6 ? 2 : z > -6 ? 3 : x > 1 ? 4 : 5);
    {
      const GROUND = [['#24306a', '#2c3a86', '#40468c'], ['#0f5a3a', '#1c7048', '#2a6a5a', '#104a44'], ['#8a4a1a', '#a85c1e', '#7a2c2a'], ['#1c3a80', '#2a2a84', '#14586a'], ['#4a2a7a', '#6a3a8e', '#382a78'], ['#b0741e', '#c89030', '#a84a3a']];
      const t = cv(2048, 2048, (g, s) => mosaic(g, s, s, 68, (x, y) => shadeHex(pick(r, GROUND[zone(14 - 80 + x / s * 160, 10 - 80 + y / s * 160)]), 0.6 + r() * 0.45), r, 6));
      const f = ST.under = mesh(new THREE.PlaneGeometry(160, 160), basic({ map: t, color: '#c8c8d8', fog: false }), 14, -3, 10); f.rotation.x = -Math.PI / 2; group.add(f);
    }
    // 遠くの館と森の影。濃さ 2 段。床より低いので道をかくさない
    {
      const sil = (kind, col, win) => cv(512, 512, (g) => {
        g.fillStyle = col;
        if (kind === 'trees') for (let i = 0; i < 9; i++) { const x = 30 + i * 56, h = 200 + r() * 250; g.fill(circle(x, 512 - h * 0.7, 40 + r() * 40, h * 0.3)); g.fillRect(x - 7, 512 - h * 0.6, 14, h * 0.6); }
        else {
          for (const [x, w, h] of [[20, 130, 230], [140, 90, 390], [225, 170, 270], [385, 110, 340]]) { g.fillRect(x, 512 - h, w, h); g.fill(poly([[x - 14, 512 - h], [x + w / 2, 512 - h - w * 0.6], [x + w + 14, 512 - h]])); g.fillStyle = win; for (let y = 512 - h + 30; y < 470; y += 60) for (let i = x + 18; i < x + w - 20; i += 40) if (r() < 0.4) g.fillRect(i, y, 14, 24); g.fillStyle = col; }
        }
      });
      const mats = [[['trees', '#04121a', '#0'], ['house', '#0a0c22', '#ffc870']], [['trees', '#1a3a48', '#0'], ['house', '#2a2c58', '#d8a860']]].map((tier) => tier.map((a) => basic({ map: sil(...a), alphaTest: 0.5 })));
      for (let i = 0; i < 190; i++) {
        const x = -30 + r() * 90, z = -40 + r() * 105, zn = zone(x, z), far = x + z < 14 ? 1 : 0;
        const inside = [[29, 44, 29, 44], [8, 32, 17, 30], [6, 22, 6, 22], [-2, 14, -7, 18], [3, 26, -23, -5], [-13, 2, -23, -7]].some(([a, b, c, d]) => x > a - 2 && x < b + 2 && z > c - 2 && z < d + 2);
        if (inside) continue;
        const h = 2.4 + r() * (far ? 3 : 1.8), k = zn === 1 || r() < (zn === 3 ? 0.2 : 0.4) ? 0 : 1;
        B.add(new THREE.PlaneGeometry(h * 1.1, h), mats[far][k], x, -3 + h / 2, z, YAW);
      }
    }
    // 床を地面まで支える石組み。浮いて見えないようにする
    const texMat = (draw, rx, ry, color, o = {}) => { const t = cv(512, 512, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return std(color, { map: t, roughness: 0.85, emissive: lin(color), emissiveMap: t, emissiveIntensity: 0.22, ...o }); };
    const bricks = (g, sz) => { g.fillStyle = '#1c0e0c'; g.fillRect(0, 0, sz, sz); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { g.fillStyle = shadeHex('#d06a44', 0.7 + r() * 0.5); g.fillRect(i * 128 + (j % 2) * 64 + 4, j * 64 + 4, 120, 56); } };
    const brickM = texMat(bricks, 2, 2, '#c89080'), ashlar = texMat((g, sz) => FLOOR.cloth(g, sz, rng(12)), 2, 2, '#d0c0e0'), amberStone = texMat((g, sz) => FLOOR.cloth(g, sz, rng(14)), 2, 2, '#e8b880'), violet = texMat((g, sz) => FLOOR.cloth(g, sz, rng(15)), 3, 2, '#dcc0f4', { emissiveIntensity: 0.4 });
    const base = (x, z, w, d, h, m) => B.add(BOX(w - 0.16, h + 2.4, d - 0.16), m, x + w / 2, (h - 3.6) / 2 - 0, z + d / 2);
    base(32, 32, 9, 9, 2, brickM); base(8, 8, 11, 12, 1.98, amberStone); base(1, 8, 7, 8, 4.5, ashlar); base(9, -4, 6, 5, 8, ashlar); base(5, -20, 16, 13, 9, violet); base(-11, -21, 11, 12, 9, amberStone);
    B.add(CYL(1.7, 2.3, 9, 20), ashlar, 6, 1.5, 2.5);
    // 石段。手前の縁をかくす
    const steps = (x, z, dx, dz, w, h, m) => { for (let i = 0; i < 5; i++) { const top = h - 0.25 - i * 0.8; B.add(BOX(dx ? 0.7 : w, top + 3, dz ? 0.7 : w), m, x + dx * (0.35 + i * 0.65), (top - 3) / 2, z + dz * (0.35 + i * 0.65)); } };
    steps(36.5, 41, 0, 1, 8, 2, brickM); steps(19, 11, 1, 0, 5, 1.98, amberStone); steps(13, 20, 0, 1, 4, 1.98, amberStone); steps(21, -14, 1, 0, 9, 9, violet); steps(-5.5, -9, 0, 1, 9, 9, amberStone);

    // 1 工房。低い梁とれんがの壁のある 1 部屋。奥の戸口から窓の絵へ
    const fw = lit(forestWin(3), 0.95), fw2 = lit(forestWin(8), 0.95);
    window_(fw, 1.7, 3.2, 33.1, 2, 32.05); window_(fw2, 1.7, 3.2, 37.9, 2, 32.05);
    B.add(BOX(2.4, 5.4, 0.4), brickM, 33, 4.5, 31.75); B.add(BOX(4.4, 5.4, 0.4), brickM, 39.2, 4.5, 31.75); B.add(BOX(0.4, 5.4, 9.2), brickM, 31.6, 4.5, 36.5);
    const snow = cv(384, 384, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#2a3c80'); k.addColorStop(1, '#a8c8f0'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#eef6ff'; g.fill(poly([[0, 300], [110, 250], [220, 290], [300, 240], [384, 280], [384, 384], [0, 384]])); for (let i = 0; i < 150; i++) g.fill(circle(r() * w, r() * h, 1 + r() * 3.5)); g.strokeStyle = '#3a2010'; g.lineWidth = 22; g.strokeRect(0, 0, w, h); g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); });
    window_(basic({ map: snow }), 2.1, 2.2, 40, 3.6, 31.98);
    for (const x of [34.05, 36.95]) B.add(BOX(0.3, 5.4, 0.5), wood, x, 4.5, 31.9);
    B.add(new THREE.TorusGeometry(1.45, 0.14, 8, 32, Math.PI), brass, 35.5, 5.7, 31.9);
    glow('#4a6aff', 4.5, 35.5, 3.6, 31.2, 0.35); glow('#c0e0ff', 3.6, 40, 4.7, 32.4, 0.35);
    B.add(BOX(10.2, 0.45, 0.55), wood, 36.4, 7.25, 32.1); B.add(BOX(0.55, 0.45, 9.6), wood, 31.95, 7.25, 36.5);
    for (const x of [33.4, 39.4]) B.add(BOX(0.35, 0.35, 2.4), wood, x, 7.35, 33.2);
    for (const z of [35, 39]) B.add(BOX(2.4, 0.35, 0.35), wood, 33, 7.35, z);
    // れんがのかまどと、壁の道具
    B.add(BOX(1.3, 1.9, 2.2), brickM, 32.45, 2.95, 40.1); B.add(BOX(0.9, 3.2, 1.2), brickM, 32.25, 5.5, 40.1);
    B.add(new THREE.CircleGeometry(0.55, 20), basic({ color: new THREE.Color(3.2, 1.2, 0.25) }), 33.11, 2.8, 40.1, Math.PI / 2); glow('#ff7a20', 4, 33.5, 2.9, 40.1, 0.7);
    B.add(BOX(3.6, 0.14, 0.14), wood, 39.2, 6.3, 32);
    for (let i = 0; i < 6; i++) { const x = 37.8 + i * 0.55; if (i < 3) continue; B.add(CYL(0.04, 0.04, 1.3, 6), iron, x + 1, 5.6, 32.05, 0, 0, 0.08); B.add(new THREE.TorusGeometry(0.14, 0.035, 6, 14), brass, x + 1.05, 4.9, 32.05); }
    for (let i = 0; i < 4; i++) { const z = 33.4 + i * 1.7; B.add(CYL(0.05, 0.05, 1.5, 6), iron, 31.85, 6.1, z, 0, 0, 0.1); B.add(SPH(0.17, 10, 8), glassy('#ffb020'), 31.95, 5.4, z); }
    // 色ガラスの板の棚
    for (const y of [2.1, 3.5, 4.9]) B.add(BOX(0.7, 0.12, 6.4), wood, 32.15, y, 36.3);
    for (const z of [33.1, 36.3, 39.5]) B.add(BOX(0.6, 3.4, 0.14), wood, 32.1, 3.7, z);
    const panes = DUSK.concat(DAWN).map((c) => glassy(c, { emissiveIntensity: 0.55 }));
    for (const y of [2.2, 3.6]) for (let z = 33.4; z < 39.2; z += 0.3) if (Math.abs(z - 36.3) > 0.2) B.add(BOX(0.55, 0.8 + r() * 0.4, 0.08), pick(r, panes), 32.25, y + 0.55, z, 0, (r() - 0.5) * 0.12);
    // 下絵の台
    const sketch = cv(512, 384, (g, w, h) => { g.fillStyle = '#e8d8b0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2418'; g.lineWidth = 7; g.beginPath(); g.ellipse(250, 170, 80, 100, 0, 0, TAU); g.stroke(); for (let i = 0; i < 16; i++) { g.lineWidth = 3; g.beginPath(); g.moveTo(250, 170); g.quadraticCurveTo(r() * w, r() * h, r() * w, i % 2 ? 0 : h); g.stroke(); } });
    B.add(BOX(2.6, 0.14, 1.8), wood, 40, 3, 39.6, -0.3); for (const [dx, dz] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) B.add(BOX(0.14, 1, 0.14), wood, 40 + dx, 2.5, 39.6 + dz);
    B.add(new THREE.PlaneGeometry(2.1, 1.4), std('#fff', { map: sketch }), 40, 3.09, 39.6, -0.3, -Math.PI / 2);
    for (const [x, z, s] of [[33.1, 39.9, 1], [34.3, 40.4, 0.7]]) for (let i = 0; i < 4; i++) B.add(new THREE.TorusGeometry(0.42 * s, 0.045, 6, 24), lead, x, 2.07 + i * 0.08, z, 0, Math.PI / 2 + (r() - 0.5) * 0.1);

    pool(80, ['#ffb020', '#ff7a2a', '#e8304f'], 3.4, 4.6, 35.6, 2, 37.4, 0.5, 0.75);
    pool(81, ['#3a70ff', '#20c080', '#a040e0'], 2.6, 4, 36.6, 2, 34, 0.3, 0.8);
    for (const [x, z, s] of [[37.6, 35.5, 5], [33.8, 38.2, 4], [35.5, 33, 3.4]]) { const g = mesh(new THREE.PlaneGeometry(s, s), additive({ map: soft, color: '#ff8a28', opacity: 0.45 }), x, 2.04, z); g.rotation.x = -Math.PI / 2; g.userData.fx = true; group.add(g); }
    for (const [x, y, z, c] of [[33.6, 5.6, 34, '#ffb020'], [38.6, 5.2, 33.4, '#e8304f']]) { B.add(CYL(0.015, 0.015, 2, 4), lead, x, y + 1.2, z); B.add(new THREE.OctahedronGeometry(0.3), glassy(c, { emissiveIntensity: 1.2 }), x, y, z); glow(c, 2.4, x, y, z, 0.4); }
    // 2 いばらの森。奥に月と館の影
    {
      const t = cv(1024, 768, (g, w, h) => {
        const k = g.createRadialGradient(700, 220, 20, 700, 220, 520); k.addColorStop(0, 'rgba(220,255,240,.95)'); k.addColorStop(0.25, 'rgba(120,200,190,.55)'); k.addColorStop(1, 'rgba(40,110,110,0)'); g.fillStyle = k; g.fillRect(0, 0, w, h);
        g.fillStyle = '#f4fff4'; g.fill(circle(700, 220, 105));
        g.fillStyle = '#081420';
        for (const [x, bw, bh] of [[220, 110, 420], [330, 300, 300], [630, 110, 380], [150, 80, 260]]) { g.fillRect(x, h - bh, bw, bh); g.fill(poly([[x - 16, h - bh], [x + bw / 2, h - bh - 140], [x + bw + 16, h - bh]])); }
        g.fillStyle = '#9ad8c0'; for (const [x, y] of [[270, 450], [400, 560], [530, 560], [680, 500]]) g.fill(circle(x, y, 9, 22));
        g.fillStyle = '#04100e'; for (let i = 0; i < 26; i++) g.fill(circle(i * 42 + r() * 30, h - r() * 90, 50 + r() * 60));
      });
      window_(basic({ map: t, transparent: true, depthWrite: false, fog: false }), 12, 9, 25, -1.4, 17.4, YAW * 0.4);
    }
    const thorn = std('#161028', { roughness: 0.45, metalness: 0.3 }), leafG = glassy('#1f6a48', { emissiveIntensity: 0.3 });
    const bramble = (pts, rad) => {
      const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      B.add(new THREE.TubeGeometry(c, 40, rad, 6), thorn);
      const up = new THREE.Vector3(0, 1, 0);
      for (let i = 1; i < 26; i++) {
        const p = c.getPoint(i / 26), d = new THREE.Vector3(r() - 0.5, r() - 0.3, r() - 0.5).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d), 'YXZ');
        B.add(new THREE.ConeGeometry(rad * 0.7, rad * 3.4, 5), thorn, p.x + d.x * rad * 2, p.y + d.y * rad * 2, p.z + d.z * rad * 2, e.y, e.x, e.z);
        if (i % 3 === 0) B.add(SPH(0.22, 8, 5), leafG, p.x, p.y + rad, p.z, r() * TAU, r() - 0.5, 0, 1.3, 0.2, 0.7);
      }
    };
    bramble([[21.5, -1, 20], [22, 3.5, 19.4], [24.5, 5, 19], [26.5, 3, 19.3], [27.5, 5.2, 19]], 0.17);
    bramble([[30, -1, 19.5], [29.4, 3.6, 20], [28, 4.4, 18.8], [25.5, 2.6, 18.9]], 0.14);
    bramble([[29.4, 0.5, 27.5], [29.6, 2.4, 25], [29.3, 1.6, 23], [29.8, 2.6, 20.6]], 0.09);
    // 道の上でアーチになる太い幹と枝
    for (const [x, z0, z1, h] of [[26.4, 19.6, 27.4, 6.4], [11.8, 20.4, 27.4, 3.9]]) { bramble([[x, -3, z0 - 0.3], [x - 0.3, 3.4, z0], [x + 0.4, h, (z0 + z1) / 2 - 1], [x - 0.3, h - 0.6, z1 - 1.6], [x + 0.2, 3.2, z1], [x, -3, z1 + 0.4]], 0.27); bramble([[x, 3.4, z0], [x - 1.8, 5, z0 + 0.8], [x - 3, 4.6, z0 - 0.4]], 0.11); }
    bramble([[31, -3, 30.6], [31.4, 3.6, 29.6], [33.2, 6.2, 27.8], [35.6, 4.4, 26.4], [37, -3, 25.6]], 0.24);
    // 床の縁から地面へ伸びる根
    const root = std('#3c2a20', { roughness: 0.8, emissive: lin('#0c1a10') });
    for (let i = 0; i < 18; i++) { const west = i % 2, x = west ? 11 + r() * 6 : 22 + r() * 7, z = 27.1, q = r() - 0.5; B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, 1.9, z - 0.3], [x + q, 1.2, z + 0.25], [x + q * 2.5, -0.6, z + 0.5 + r()], [x + q * 4, -3, z + 1.2 + r()]].map((a) => new THREE.Vector3(...a))), 14, 0.08 + r() * 0.13, 6), root); }
    bramble([[16.5, -1, 27.6], [18, 1.4, 26], [20.5, 0.6, 27], [22.5, 1.6, 27.6]], 0.13);
    bramble([[17, -1, 19.6], [19, 1.5, 20.6], [21.5, 0.4, 20], [23, 2.4, 19.6]], 0.11);
    bramble([[10.8, -1, 27.4], [10.6, 3, 24], [10.4, 2.4, 22], [11, 4.4, 20.4]], 0.15);
    // 通ったそばから灯る赤い花
    for (const [x, y, z] of [[34.4, 2.4, 29], [32.6, 2.3, 24.6], [29, 2.2, 26.6], [27, 2.15, 20.4], [24.4, 2.15, 20.3], [22.3, 2.15, 26.6], [28.7, 2.15, 23.4], [20.6, 2.3, 21.6], [18.4, 2.3, 25.6], [16.4, 2.15, 26.6], [11.4, 2.15, 26.5], [11.4, 2.15, 20.6], [25.6, 4.6, 19.2], [22.4, 3.6, 19.5]]) {
      const petal = glassy('#d8203e', { emissiveIntensity: 0.05 }), f = new THREE.Group(), gs = [...Array(6)].map((_, i) => { const g = SPH(0.2, 8, 6).scale(1.2, 0.35, 0.7).translate(0.2, 0, 0); g.rotateZ(0.4); g.rotateY(i * TAU / 6); return g; });
      f.add(mesh(mergeGeometries(gs), petal), mesh(SPH(0.09, 8, 6), basic({ color: '#ffd34a' }), 0, 0.06, 0));
      f.position.set(x, y, z); group.add(f); const gl = glow('#ff3050', 1.5, x, y + 0.2, z, 0);
      ST.buds.push({ f, petal, gl, x, z, k: 0 }); B.add(CYL(0.03, 0.05, 0.6, 6), thorn, x, y - 0.32, z);
    }
    pool(2, ['#3a5aff', '#2ad0a0', '#8a3aff'], 6, 6, 25.5, 1.99, 23.5, 0.4, 0.3);

    // 3 台所と中庭。奥の壁にかまどと窓
    // 石のアーチの回廊と、その上の夜空
    const nightSky = cv(1024, 512, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, 'rgba(20,30,100,0)'); k.addColorStop(0.35, '#1a2a78'); k.addColorStop(1, '#4a4a9a'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4d8'; for (let i = 0; i < 170; i++) g.fill(circle(r() * w, 60 + r() * (h - 60), 0.8 + r() * r() * 5)); g.fill(circle(760, 150, 54)); g.fillStyle = '#1e2c7c'; g.fill(circle(736, 136, 48)); });
    window_(basic({ map: nightSky, transparent: true, depthWrite: false, fog: false }), 13, 7, 14, 2, 6.9);
    const arcade = (x, z, ry, n, span) => { const c = Math.cos(ry), sn = -Math.sin(ry); for (let i = 0; i <= n; i++) { const px = x + c * i * span, pz = z + sn * i * span; B.add(CYL(0.22, 0.26, 3, 12), amberStone, px, 3.5, pz); B.add(BOX(0.62, 0.22, 0.62), amberStone, px, 5.05, pz, ry); if (i < n) { B.add(new THREE.TorusGeometry(span / 2, 0.2, 8, 24, Math.PI), amberStone, px + c * span / 2, 5.1, pz + sn * span / 2, ry); B.add(BOX(span + 0.3, 0.3, 0.6), amberStone, px + c * span / 2, 5.25 + span / 2, pz + sn * span / 2, ry); } } };
    arcade(11.6, 7.8, 0, 3, 2.47); arcade(7.8, 20, Math.PI / 2, 2, 2.1);
    window_(lit(roseWin(4)), 1.7, 2.7, 14, 2.2, 7.5); window_(lit(roseWin(21)), 1.7, 2.7, 17.8, 2.2, 7.5);
    for (const [x, y, z] of [[11.6, 4.4, 8.2], [16.5, 4.4, 8.2], [8.2, 4.4, 17.9]]) { B.add(SPH(0.2, 10, 8), basic({ color: new THREE.Color(3, 1.9, 0.7) }), x, y, z); glow('#ffb040', 3.2, x, y, z, 0.65); }
    B.add(BOX(2.6, 0.9, 1.1), brick, 10.6, 2.45, 8.6); B.add(BOX(1, 0.45, 0.2), basic({ color: '#ff8a2a' }), 10.6, 2.4, 9.16);
    B.add(new THREE.LatheGeometry([[0, 0], [0.55, 0.05], [0.72, 0.4], [0.66, 0.8], [0.72, 0.9], [0.6, 0.9]].map((p) => new THREE.Vector2(...p)), 24), iron, 10.6, 2.9, 8.6);
    const steam = std('#e8eaff', { emissive: lin('#8a90d0'), emissiveIntensity: 0.6, roughness: 0.2 });
    for (let i = 0; i < 16; i++) { const t = i / 16; glow('#c8d0ff', 0.9 + t * 1.1, 10.6 + Math.sin(t * 8) * 0.45 * t, 3.9 + t * 2, 8.6 + Math.cos(t * 6) * 0.25, 0.32 - t * 0.2); }
    for (let i = 0; i < 9; i++) { const a = -0.3 + i * 0.3; B.add(SPH(0.11, 8, 6), steam, 10.6 + Math.sin(a) * 0.72, 3.7 - (i % 3) * 0.22, 8.6 + Math.cos(a) * 0.7, 0, 0, 0, 1, 2.2, 1); }
    pool(5, ['#ff7a3a', '#e8304f', '#ffd34a'], 7, 5.5, 15, 1.98, 11, 0.5, 0.42);
    pool(6, ['#6a5aff', '#2ab0d0', '#e8508a'], 4, 4, 10.4, 1.98, 16.5, -0.3, 0.3);

    // 4 塔。奥側だけの丸い壁と、色の窓と光の柱
    const stones = cv(1024, 1024, (g, s) => { FLOOR.cloth(g, s, rng(3)); }); stones.wrapS = stones.wrapT = THREE.RepeatWrapping; stones.repeat.set(4, 4);
    const wall = mesh(new THREE.CylinderGeometry(7.2, 7.2, 14, 40, 1, true, Math.PI * 0.86, Math.PI * 0.78), std('#8a80b8', { map: stones, side: THREE.BackSide, roughness: 0.9 }), 5.5, 4, 3);
    const cols = ['#e8304f', '#ffb020', '#20c080', '#3a70ff', '#a040e0'];
    const tower = new THREE.Group(); group.add(tower); tower.add(wall); ST.tower = tower;
    cols.forEach((c, i) => {
      const a = Math.PI * (0.92 + i * 0.163), x = 5.5 + Math.sin(a) * 7, z = 3 + Math.cos(a) * 7, y = 5.6 + i * 0.75;
      window_(lit(slitWin(c, 30 + i), 1.15), 1.05, 4.2, x, y, z, a + Math.PI); tower.add(group.children.at(-1));
      const to = [x + 4.6, y - 2.6, z + 3.4];
      tower.add(beam(c, [x + 0.2, y + 2.6, z + 0.2], to, 1.5, 0.55), glow(c, 3.4, x + 0.5, y + 2.4, z + 0.5, 0.35));
    });
    // 光る糸の道。らせんを上り、糸車から大広間へ飛ぶ
    const thread = basic({ color: new THREE.Color(3, 2.2, 0.9) }); ST.thread = thread;
    const run = (pts, rad) => ST.tower.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 120, rad, 5), thread));
    run(S.spiral.map((p, i) => [p[0] + (i && i < 5 ? 0.35 : 0), p[1] + 0.05, p[2]]), 0.028);
    const W = S.wheel, arc = [...Array(12)].map((_, i) => { const t = i * 0.1; return [W.x, W.y + 0.9 + 9.5 * t - 8 * t * t, W.z - 7 * t]; });
    run(arc, 0.04); run(arc.map(([x, y, z], i) => [x + Math.sin(i * 1.3) * 0.5, y + 0.25, z]), 0.018); run(arc.map(([x, y, z], i) => [x - Math.sin(i * 1.3) * 0.5, y + 0.1, z]), 0.018);
    for (let i = 1; i < 11; i += 2) ST.tower.add(glow('#ffc860', 1.3, ...arc[i], 0.5));

    // 5 大広間
    for (const [i, x] of [6.6, 9.4, 12.2, 15, 17.8].entries()) { window_(lit(roseWin(40 + i * 3)), 2.1, 4.4, x, 9, -20.3); if (i) B.add(CYL(0.2, 0.24, 4.6, 10), stone, x - 1.4, 11.3, -20.2); pool(50 + i, i % 2 ? ['#e8304f', '#ffb020', '#a040e0'] : ['#3a70ff', '#20c0a0', '#e8508a'], 2.6, 6, x + 1.6, 9, -15.6, -0.45, 0.85); beam(i % 2 ? '#ff7a6a' : '#6a8aff', [x, 12.4, -20.1], [x + 2.2, 9, -15.4], 1.3, 0.2); }
    pool(61, ['#ffd34a', '#e8304f', '#3a70ff'], 6, 6, 13, 9, -10.5, 0.7, 0.6);
    // 広間の下の階にともる窓
    for (const x of [7.6, 11, 14.4, 17.8]) { window_(lit(roseWin(Math.round(x) + 70), 0.8), 1.4, 3, x, 3.4, -6.96); glow('#c890ff', 2.6, x, 5, -6.4, 0.3); }
    // 上の回廊、丸い天窓、奥へ上る階段
    const WN = S.window;
    B.add(BOX(15, 0.5, 0.9), violet, 12.2, 13.9, -20.4);
    for (let i = 0; i <= 15; i++) B.add(CYL(0.07, 0.07, 0.8, 8), brass, 4.9 + i, 14.55, -20.1); B.add(BOX(15, 0.14, 0.14), brass, 12.4, 15, -20.1);
    { const t = skyTex(); B.add(new THREE.CircleGeometry(2.2, 48), basic({ map: t }), 12.2, 17.3, -20.6); B.add(new THREE.TorusGeometry(2.25, 0.2, 8, 48), violet, 12.2, 17.3, -20.55); glow('#b890ff', 8, 12.2, 17.3, -20, 0.45); }
    for (const x of [5.2, 19.6]) B.add(CYL(0.42, 0.5, 8, 16), violet, x, 13, -20.1);
    for (let i = 0; i < 10; i++) { const y = 9.1 + i * 0.5; B.add(BOX(2.4, y - 8.8, 0.6), violet, 22.4, (y + 8.8) / 2, -13 - i * 0.65); B.add(BOX(2.5, 0.08, 0.6), brass, 22.4, y, -13 - i * 0.65); }
    // 朝の金色の空。目がさめると窓のまわりに広がる
    { const t = cv(1024, 640, (g, w, h) => { mosaic(g, w, h, 96, (x, y) => { const d = Math.hypot(x - w * 0.42, y - h * 0.4) / (w * 0.5); return shadeHex(pick(r, d < 0.35 ? ['#ffe6a0', '#ffd272'] : d < 0.65 ? ['#ffb852', '#f09a48'] : ['#d8705a', '#b85a78', '#c8804a']), 0.85 + r() * 0.2); }, r, 6); });
      const m = mesh(new THREE.PlaneGeometry(64, 40), basic({ map: t, color: '#e8e0d8', transparent: true, opacity: 0, fog: false }), WN.x - 3, 12, WN.z - 3); m.rotation.y = YAW; m.receiveShadow = false; group.add(m); ST.dawn = m.material; m.material.visible = false; }
    // 朝に大窓の絵の色が床へ長く落ちる
    { const t = greatTex(true), m = mesh(new THREE.PlaneGeometry(8.6, 9.6), additive({ map: t, opacity: 0 }), WN.x + 3.6, WN.y + 0.04, WN.z + 3.6); m.rotation.set(-Math.PI / 2, 0, YAW); m.userData.fx = true; group.add(m); ST.cast = m.material; }
    // 止まった柱時計
    {
      const cx = 19.6, cz = -18.6;
      B.add(BOX(0.9, 2.6, 0.7), wood, cx, 10.3, cz, YAW); B.add(CYL(0.62, 0.62, 0.75, 24), wood, cx, 12.1, cz, YAW, Math.PI / 2);
      const dial = cv(256, 256, (g) => { g.fillStyle = '#f4e8cc'; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.fill(); g.strokeStyle = LEAD; g.lineWidth = 10; g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * TAU / 12); g.fillStyle = LEAD; g.fillRect(-4, -110, 8, i % 3 ? 14 : 26); g.restore(); } });
      const face = new THREE.Group(); face.position.set(cx + 0.29, 12.1, cz + 0.29); face.rotation.y = YAW; face.add(mesh(new THREE.CircleGeometry(0.54, 24), basic({ map: dial })));
      ST.hands = [[0.3, 0.07], [0.45, 0.045]].map(([l, w]) => { const h = mesh(BOX(w, l, 0.02).translate(0, l / 2, 0), iron, 0, 0, 0.03); face.add(h); return h; }); group.add(face);
    }

    // 6 大窓と、目をさます人びと
    const closed = greatTex(false), open = greatTex(true);
    const great = mesh(new THREE.PlaneGeometry(10, 12), lit(closed, 0.55), WN.x, WN.y + 6, WN.z); great.rotation.y = YAW; group.add(great);
    ST.great = { m: great.material, closed, open, c: new THREE.Vector3(WN.x, WN.y + 6, WN.z) };
    for (const d of [-1, 1]) { const x = WN.x + d * 3.75, z = WN.z - d * 3.75; B.add(CYL(0.32, 0.42, 9, 12), stone, x, 13.2, z); B.add(SPH(0.45), brass, x, 17.9, z); }
    B.add(BOX(10.6, 0.3, 0.6), stone, WN.x, 8.95, WN.z, YAW);
    ST.halo = glow('#ffd080', 15, WN.x - 1.6, WN.y + 8, WN.z - 1.6, 0);
    ST.rays = [['#ffd060', -2.6, 2.2], ['#ff6a70', 0, 1.6], ['#ffb040', 2.4, 2], ['#a070ff', 4, 1.2]].map(([c, u, w]) => { const m = beam(c, [WN.x + u * 0.7 + 0.2, WN.y + 14, WN.z - u * 0.7 - 2.9], [WN.x + u * 0.7 + 4.4, WN.y, WN.z - u * 0.7 + 4.4], w, 0.04); return m; });
    pool(70, ['#ffd34a', '#ff5a6a', '#ff9e4a', '#a050e0'], 8, 7, -4.6, 9, -14.6, YAW, 0.3);
    for (const [x, z, c, h, s] of [[-9.4, -12.6, '#2346a8', '#2a1410', 1.15], [-2.2, -19.4, '#a41c46', '#7a3a14', 1.1], [-8.2, -11, '#1f6a48', '#c89a50', 0.8]]) { const p = person(c, h, { s }); p.position.set(x, 9, z); group.add(p); }
    // 朝に咲く花
    const n = 130, fl = new THREE.InstancedMesh(mergeGeometries([...Array(5)].map((_, i) => SPH(0.16, 8, 5).scale(1.1, 0.35, 0.7).translate(0.15, 0, 0).rotateY(i * TAU / 5))), basic({ color: '#ffffff' }), n), o = new THREE.Object3D(), C = new THREE.Color();
    ST.flowers = [...Array(n)].map((_, i) => {
      let x, y, z;
      if (i < 70) { const u = (i / 70) * 10.4 - 5.2; x = WN.x + u * 0.707 + 0.3 + r() * 0.3; z = WN.z - u * 0.707 + 0.3 + r() * 0.3; y = 9.15 + r() * 0.5; }
      else { x = -10.8 + r() * 10; z = r() < 0.5 ? -9.2 - r() * 0.4 : -20.6 + r() * 0.5; y = 9.3 + r() * 0.5; if (i % 2) { x = -10.7 + r() * 0.4; z = -20 + r() * 10.5; } }
      fl.setColorAt(i, C.set(pick(r, ['#ff5a78', '#ffd0d8', '#ffb45c', '#c8203e', '#fff0e0']))); return { x, y, z, s: 0.7 + r() * 0.8, at: r() * 1.4 };
    });
    const setFlowers = (t) => { ST.flowers.forEach((f, i) => { const k = Math.max(0, Math.min(1, (t - f.at) * 1.4)); o.position.set(f.x, f.y, f.z); o.rotation.set(0.5, f.at * 4, 0.5); o.scale.setScalar(k * f.s || 1e-4); o.updateMatrix(); fl.setMatrixAt(i, o.matrix); }); fl.instanceMatrix.needsUpdate = true; };
    setFlowers(0); fl.frustumCulled = false; group.add(fl); ST.setFlowers = setFlowers;
    B.into(group, true);
    const halo = glow('#ffd890', 1.7, 0, 0, 0, 0.55), core = glow('#fff6e0', 0.75, 0, 0, 0, 0.6);
    anim.push((t, w) => { halo.position.set(w.ball.x, w.ball.y, w.ball.z); core.position.set(w.ball.x + 0.2, w.ball.y + 0.2, w.ball.z + 0.2); });
  },

  goal(G) {
    const o = new THREE.Group(), m = mesh(new THREE.RingGeometry(1, 1.35, 48), additive({ color: '#ffd080', opacity: 0.6 }), G.x + G.w / 2, G.h + 0.03, G.z + G.d / 2);
    m.rotation.x = -Math.PI / 2; m.userData.fx = true; o.add(m); return o;
  },

  check(c, i, kit) {
    if (i === 6) return new THREE.Group();
    const o = new THREE.Group(), glass = glassy('#ffb020', { emissiveIntensity: 0.1 });
    o.add(mesh(CYL(0.05, 0.07, 0.8, 8), std('#c89a50', { metalness: 1, roughness: 0.3 }), 0, 0.4, 0));
    const bud = mesh(new THREE.OctahedronGeometry(0.22), glass, 0, 1, 0); o.add(bud);
    o.position.set(c.x + 0.15, c.h, c.z + 0.15);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; glass.emissiveIntensity = on ? 1.6 : 0.1; bud.rotation.y = on ? t * 1.6 : 0; bud.scale.setScalar(on ? 1.25 : 1); });
    return o;
  },

  mover(m, kit) {
    const { anim } = kit, o = new THREE.Group(), brass = std('#c89a50', { metalness: 1, roughness: 0.3 }), iron = std('#14121a', { metalness: 0.7, roughness: 0.35 }), thorn = std('#241840', { roughness: 0.4, metalness: 0.3 });
    o.position.set(m.x || 0, m.y || 0, m.z || 0);
    const follow = () => anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
    if (m.skin === 'bramble') {
      const b = bag(), green = glassy('#1f7a50', { emissiveIntensity: 0.35 }), red = glassy('#d8203e', { emissiveIntensity: 0.6 }), deck = new THREE.MeshPhysicalMaterial({ map: ftex('leaf'), color: '#9adfb0', roughness: 0.25, clearcoat: 1, emissive: lin('#1f7a50'), emissiveIntensity: 0.3 }), r = rng(4);
      b.add(BOX(m.hw * 2, 0.2, m.hd * 2), deck, 0, -0.11, 0);
      for (let k = 0; k < 5; k++) b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(9)].map((_, i) => new THREE.Vector3(-m.hw + i * m.hw / 4, -0.02, (k - 2) * m.hd * 0.4 + Math.sin(i * 1.5 + k * 2.1) * m.hd * 0.28))), 40, 0.045, 5), k % 2 ? green : thorn);
      for (let k = 0; k < 4; k++) b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(9)].map((_, i) => new THREE.Vector3(-m.hw + i * m.hw / 4, (k < 2 ? 0.02 : -0.4) + Math.sin(i * 1.7 + k * 2) * (k < 2 ? 0.04 : 0.25), (k % 2 ? 1 : -1) * m.hd * (0.94 + Math.sin(i * 2.3 + k) * 0.1)))), 40, 0.09, 6), thorn);
      for (let i = 0; i < 26; i++) { const x = -m.hw + r() * m.hw * 2, s = i % 2 ? 1 : -1, z = s * (m.hd + r() * 0.12); b.add(SPH(0.2, 8, 5), green, x, -0.02, z, r() * TAU, 0, 0, 1.3, 0.25, 0.7); b.add(new THREE.ConeGeometry(0.05, 0.28, 5), thorn, x + 0.2, 0.06, z + s * 0.1, 0, s * 1.2); if (i % 5 === 0) b.add(SPH(0.13, 8, 6), red, x, 0.08, z); }
      b.into(o, true); anim.push(() => { o.position.set(m.px, m.py, m.pz); o.visible = m.py > -3; });
      return o;
    }
    if (m.skin === 'splash') { // 止まった噴水のしずくの冠。踏むとはじく
      const b = bag(), water = new THREE.MeshPhysicalMaterial({ color: '#8ad0ff', roughness: 0.02, clearcoat: 1, emissive: lin('#2a80ff'), emissiveIntensity: 0.5, transparent: true, opacity: 0.8 });
      b.add(new THREE.TorusGeometry(0.85, 0.09, 10, 40), water, 0, 0.05, 0, 0, Math.PI / 2); b.add(new THREE.CircleGeometry(0.8, 32), water, 0, 0.015, 0, 0, -Math.PI / 2);
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; for (let k = 0; k < 3; k++) { const d = 0.9 + k * 0.16, h = 0.28 + k * 0.3 - k * k * 0.06 + (i % 2) * 0.12; b.add(SPH(0.11 - k * 0.022, 8, 6), water, Math.cos(a) * d, h, Math.sin(a) * d, 0, 0, 0, 1, 1.6, 1); } }
      b.into(o); o.position.set(m.x, m.y, m.z);
      anim.push((t, w) => { const a = w.t - m.hit; o.scale.setScalar(m.hit && a < 0.7 ? 1 + Math.sin(a / 0.7 * Math.PI) * 0.35 : 1); });
      return o;
    }
    if (m.skin === 'wheel') { // 糸車。はじくと勢いよく回る
      const b = bag(), wood = std('#8a4a20', { roughness: 0.45, emissive: lin('#3a1a08') });
      const spin = new THREE.Group(), s = bag();
      s.add(new THREE.TorusGeometry(1.15, 0.09, 8, 48), wood); s.add(new THREE.TorusGeometry(0.98, 0.04, 6, 48), brass);
      for (let i = 0; i < 10; i++) s.add(CYL(0.035, 0.035, 2.2, 6), wood, 0, 0, 0, 0, 0, i * Math.PI / 10);
      s.add(CYL(0.18, 0.18, 0.3, 16), brass, 0, 0, 0, 0, Math.PI / 2);
      s.into(spin, true); spin.position.set(-1.55, 1.35, 0); spin.rotation.y = Math.PI / 2 - 0.5; o.add(spin);
      for (const d of [-0.5, 0.5]) b.add(BOX(0.12, 1.6, 0.12), wood, -1.55 + d * 0.4, 0.75, d, 0, 0, -d * 0.2);
      b.add(new THREE.ConeGeometry(0.09, 0.9, 8), brass, 1.35, 1.1, -0.3); b.add(BOX(0.14, 0.9, 0.14), wood, 1.35, 0.45, -0.3);
      b.add(new THREE.TorusGeometry(m.r * 0.85, 0.05, 6, 40), basic({ color: new THREE.Color(2.4, 1.7, 0.6) }), 0, 0.04, 0, 0, Math.PI / 2);
      b.into(o, true); let a = 0, last = 0;
      anim.push((t, w) => { const dt = Math.min(0.05, Math.max(0, t - last)); last = t; const k = m.hit ? w.t - m.hit : 9; a += dt * (k < 2.5 ? 14 * (1 - k / 2.5) : 0.25); spin.children.forEach((c) => (c.rotation.z = a)); o.visible = !w.done; });
      return o;
    }
    if (m.type === 'hammer') {
      const b = bag();
      b.add(CYL(0.035, 0.035, m.len, 8), brass, 0, -m.len / 2, 0);
      b.add(new THREE.OctahedronGeometry(m.r * 1.15), glassy('#ffb020', { emissiveIntensity: 1.3, transparent: true, opacity: 0.92 }), 0, -m.len, 0);
      b.add(new THREE.TorusGeometry(m.r * 0.85, 0.05, 6, 24), iron, 0, -m.len, 0, 0, Math.PI / 2); b.add(new THREE.ConeGeometry(0.3, 0.3, 8), brass, 0, -m.len + m.r * 1.2, 0);
      b.into(o, true); anim.push(() => { o.rotation.z = m.th; }); return o;
    }
    if (m.type === 'disc') {
      const t = skyTex();
      o.add(mesh(new THREE.CircleGeometry(m.r, 72).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.1, clearcoat: 1, emissive: new THREE.Color(1, 1, 1), emissiveMap: t, emissiveIntensity: 0.55 }), 0, 0, 0));
      o.add(mesh(CYL(m.r, m.r, 0.28, 72, true), brass, 0, -0.14, 0)); const q = mesh(new THREE.TorusGeometry(m.r, 0.08, 8, 90), brass); q.rotation.x = Math.PI / 2; o.add(q);
      anim.push(() => { o.rotation.y = m.yaw; }); return o;
    }
    const b = bag(), brick = std('#8a3a26', { roughness: 0.85, emissive: lin('#3a1206') });
    if (m.skin === 'furnace' || m.skin === 'kiln') {
      const s = m.r / 0.85;
      b.add(CYL(0.82, 0.92, 0.6, 20), brick, 0, 0.3, 0); b.add(new THREE.SphereGeometry(0.82, 24, 10, 0, TAU, 0, Math.PI / 2), brick, 0, 0.6, 0);
      for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.86 - i * 0.14, 0.035, 6, 32), iron, 0, 0.3 + i * 0.4, 0, 0, Math.PI / 2);
      b.add(new THREE.CircleGeometry(0.36, 24), basic({ color: new THREE.Color(3.4, 1.3, 0.25) }), 0.64, 0.62, 0.64, YAW); b.add(new THREE.TorusGeometry(0.38, 0.08, 8, 24), iron, 0.64, 0.62, 0.64, YAW);
      b.add(CYL(0.2, 0.24, 1, 12), brick, -0.2, 1.6, -0.2);
      b.into(o, true); o.children.forEach((c) => c.scale.setScalar(s));
      const soft = softTex(), g = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ff8a20', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); g.position.set(0.8 * s, 0.6 * s, 0.8 * s); g.userData.fx = true; o.add(g);
      anim.push((t) => g.scale.setScalar((1.1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 4.3) * 0.16) * s));
    } else if (m.skin === 'thornbud') {
      for (let i = 0; i < 7; i++) b.add(new THREE.TorusGeometry(m.r * 0.7, 0.06, 6, 20), thorn, 0, 0.25, 0, i * 0.9, i * 1.3);
      for (let i = 0; i < 24; i++) { const a = i * 2.4, h = (i % 5) / 5; b.add(new THREE.ConeGeometry(0.05, 0.26, 5), thorn, Math.cos(a) * m.r * 0.9, 0.1 + h * 0.5, Math.sin(a) * m.r * 0.9, -a, 0, -Math.PI / 2 + h); }
      b.add(SPH(0.24, 12, 10), glassy('#d8203e', { emissiveIntensity: 0.7 }), 0, 0.42, 0, 0, 0, 0, 1, 1.25, 1); b.into(o, true);
    } else if (m.skin === 'fountain') { // 止まった噴水。弧の途中で止まったしずく
      const stone = std('#8a80b8', { roughness: 0.5 }), water = new THREE.MeshPhysicalMaterial({ color: '#9ad8ff', roughness: 0.03, clearcoat: 1, emissive: lin('#2a70e0'), emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
      b.add(CYL(m.r, m.r * 1.05, 0.5, 32, true), stone, 0, 0.25, 0); b.add(new THREE.TorusGeometry(m.r, 0.1, 8, 40), stone, 0, 0.5, 0, 0, Math.PI / 2);
      b.add(new THREE.CircleGeometry(m.r, 32), water, 0, 0.42, 0, 0, -Math.PI / 2); b.add(CYL(0.14, 0.24, 1.5, 12), stone, 0, 0.9, 0); b.add(SPH(0.26), water, 0, 1.75, 0, 0, 0, 0, 1, 1.5, 1);
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.2; for (let k = 1; k < 11; k++) { const t = k / 10, d = t * 1.5, h = 1.8 + t * 2.6 - t * t * 3.6; b.add(SPH(0.05 + t * 0.05, 8, 6), water, Math.cos(a) * d, h, Math.sin(a) * d, 0, 0, 0, 1, 1.4, 1); } }
      b.into(o, true);
    } else if (m.skin === 'dog') o.add(sleeping(curl('#d89a50', 2), anim, 0));
    else if (m.skin === 'cat') o.add(sleeping(curl('#f4ecf8', 1.7), anim, 1.7));
    else if (m.skin === 'cook') { const p = person('#e8e0d0', '#5a2a14', { s: 1.15 }); p.add(mesh(SPH(0.3, 12, 8).scale(1, 0.7, 1), std('#f4f0ff'), -0.05, 1.42, -0.05)); o.add(p); }
    else o.add(person(m.z < -13 ? '#6a2390' : '#a41c46', m.z < -13 ? '#c8c0d8' : '#3a1c10', { s: 1.15 }));
    follow(); o.position.set(m.px, m.py, m.pz); return o;
  },

  mood(t, w, env) {
    const { sun, fill, camera, ball, dt = 0.016 } = env, S = ST;
    if (!S.great) return;
    const b = w.ball, far = Math.max(0, Math.min(1, (41 - (b.x + 2 * b.z) / 2.4) / 40));
    const done = w.done ? Math.min(6, S.done + dt) : 0; S.done = done;
    const k = Math.min(1, done / 2.2), e = k * k * (3 - 2 * k);
    // 場所ごとの光: 工房は火、森は月、台所は琥珀、塔は虹、広間は夜明け前、締めは金
    const zn = b.z > 30 ? 0 : b.z > 19 ? 1 : b.y > 8.5 ? (b.x > 1 ? 4 : 5) : b.x > 8 && b.z > 6 ? 2 : 3;
    const LIGHT = [['#ffb878', '#c0603a'], ['#c8f0e8', '#2a9a70'], ['#ffd088', '#c06a30'], ['#d8c8ff', '#7a50e0'], ['#e8d0ff', '#9a70d0'], ['#ffe0a8', '#e09050']][zn];
    const mix = Math.min(1, dt * 1.5);
    if (sun) { (S.sunC ||= new THREE.Color(LIGHT[0])).lerp(tint.set(LIGHT[0]), mix); sun.color.copy(S.sunC).lerp(tint.set('#ffd8a0'), e); sun.intensity = 2.7 + e * 0.3; }
    if (fill) { (S.fillC ||= new THREE.Color(LIGHT[1])).lerp(tint.set(LIGHT[1]), mix); fill.color.copy(S.fillC).lerp(tint.set('#ff9a70'), e); }
    for (const f of S.buds) {
      if (Math.hypot(b.x - f.x, b.z - f.z) < 3.2) f.k = Math.max(f.k, 0.01);
      if (f.k > 0 && f.k < 1) f.k = Math.min(1, f.k + dt * 1.6);
      if (t < S.last - 1) f.k = 0;
      f.petal.emissiveIntensity = 0.05 + f.k * 1.5; f.gl.material.opacity = f.k * 0.75; f.f.scale.setScalar(0.55 + f.k * 0.75);
    }
    for (const p of S.pools) {
      if (Math.hypot(b.x - p.x, b.z - p.z) < 4.5 && Math.abs(b.y - p.y) < 4) p.lit = Math.min(1, p.lit + dt);
      p.m.material.opacity = p.k * (0.5 + p.lit * 0.7 + e * 0.5);
    }
    if (S.thread) S.thread.color.setRGB(2.6, 1.9, 0.8).multiplyScalar(0.85 + Math.sin(t * 3) * 0.2);
    if (S.tower) S.tower.visible = done < 0.3;
    const G = S.great;
    G.m.map = done > 0.9 ? G.open : G.closed;
    G.m.color.setScalar(0.55 + far * 0.12 + e * 0.42);
    S.dawn.opacity = e; S.dawn.visible = e > 0.01;
    S.under.material.color.set('#c8c8d8').lerp(tint.set('#ffdcb0'), e);
    S.cast.opacity = e * 0.8;
    S.halo.material.opacity = 0.05 + e * 0.5;
    S.rays.forEach((m, i) => (m.material.opacity = 0.05 + e * (0.34 + Math.sin(t * 0.8 + i * 2) * 0.05)));
    S.setFlowers(done > 0 ? done - 0.3 : 0);
    for (const f of S.faces) f.face.material.map = done > 1.6 ? f.awake : f.closed;
    if (S.hands) { S.hands[0].rotation.z = -1.1 - done * 0.5; S.hands[1].rotation.z = 0.9 - done * 4; }
    S.last = t;
    if (!done || !camera) return;
    // 締め。低い目線で大窓を大きく見せる
    const n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), tan = Math.tan(camera.fov * Math.PI / 360);
    const d = Math.max(7.7 / tan, 5.4 / (tan * camera.aspect));
    const to = G.c.clone().add(new THREE.Vector3(1.3, -1.6, 1.3)), from = to.clone().addScaledVector(n, d).add(new THREE.Vector3(0, d * 0.2, 0));
    // 面がずれて置かれる場合にそなえ、世界の回転を玉の親からもらう
    const P = ball?.parent; if (P) { P.updateWorldMatrix(true, false); P.localToWorld(to); P.localToWorld(from); }
    const m = Math.min(1, done / 2.4), q = m * m * (3 - 2 * m);
    camera.position.lerp(from, q);
    const look = P ? P.localToWorld(new THREE.Vector3(b.x, b.y, b.z)) : new THREE.Vector3(b.x, b.y, b.z);
    camera.lookAt(look.lerp(to, q)); camera.near = 1; camera.far = 500; camera.clearViewOffset(); camera.updateProjectionMatrix();
  },
};
