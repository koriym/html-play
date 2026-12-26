// とりどりの庭の見た目。絹に描いた絵の胡粉の白・群青・朱・緑青・裏の金と、細い線。終盤は絵が小さな桝目に変わる。
import * as THREE from 'three';
import { canvasTex, rng } from 'tilkoro/scene.js';

const GOFUN = '#f6f1e2', GUNJO = '#22468f', SHU = '#d8421f', ROKU = '#3d8a6e', ROKU2 = '#2a6252', KIN = '#d9a62a', SUMI = '#261c17', KINU = '#c9a56b', DAIDAI = '#e0862c', FUJI = '#7d5a92', BENI = '#c9566a';
const TAU = Math.PI * 2, GY = 4;
const made = {};
const once = (k, f) => made[k] || (made[k] = f());
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const flat = (o) => new THREE.MeshBasicMaterial(o);
const col = (c) => once('c' + c, () => flat({ color: c }));
const tx = (k, size, draw, repeat = true) => once('t' + k, () => { const t = canvasTex(size, (g, s) => draw(g, s, rng([...k].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0))); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });

/* ---- 筆の道具 ---- */
const path2 = (g, pts, close = true) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); };
const ell = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); };
const paintIt = (g, fill, line = SUMI, w = 2) => { g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = w * 0.6; g.stroke(); } };
const stroke = (g, c, w, a, b, m) => { g.strokeStyle = c; g.lineWidth = w <= 3.5 ? w * 0.6 : w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); if (m) g.quadraticCurveTo(m[0], m[1], b[0], b[1]); else g.lineTo(b[0], b[1]); g.stroke(); };
// 絹の目と、古びたしみ
function silk(g, s, r, a = 0.05) {
  for (let i = 0; i < s; i += 3) { g.fillStyle = `rgba(90,55,20,${a * r()})`; g.fillRect(i, 0, 1, s); g.fillStyle = `rgba(255,245,215,${a * r()})`; g.fillRect(0, i, s, 1); }
}
function blot(g, s, r, c, n, size) {
  for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, q = size * (0.4 + r()), gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
}
// 一枚の羽。軸と、細い羽枝の線。根元が (x,y)、a の向きへ len
function feather(g, x, y, a, len, w, body, line, gold, slit) {
  g.save(); g.translate(x, y); g.rotate(a);
  const shape = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.25, -w, len * 0.8, -w * 0.9, len, 0); g.bezierCurveTo(len * 0.8, w * 0.9, len * 0.25, w, 0, 0); };
  g.translate(2, w * 0.14); shape(); g.fillStyle = 'rgba(122,82,24,.28)'; g.fill(); g.translate(-2, -w * 0.14);
  shape(); paintIt(g, body, line, 0.9);
  if (gold) { const q = g.createLinearGradient(0, 0, len, 0); q.addColorStop(0, gold); q.addColorStop(0.75, 'rgba(232,184,60,0)'); shape(); g.fillStyle = q; g.fill(); }
  const barb = (i, s) => { const u = i / 22 * len * 0.92, e = Math.sin(Math.PI * Math.min(0.85, u / len + 0.12)) * w * 0.82; g.beginPath(); g.moveTo(u, 0); g.quadraticCurveTo(u + len * 0.07, s * e * 0.55, u + len * 0.16, s * e * 1.15); g.stroke(); };
  if (slit) { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = slit; for (let i = 2; i < 22; i += 2) for (const s of [-1, 1]) barb(i + 0.5, s); g.globalCompositeOperation = 'source-over'; }
  g.strokeStyle = line; g.lineWidth = 0.4;
  for (let i = 1; i < 22; i++) for (const s of [-1, 1]) barb(i, s);
  stroke(g, gold ? '#b8862a' : line, 1.2, [2, 0], [len * 0.95, 0]);
  g.restore();
}
function kiku(g, x, y, rad, petal, heart = KIN) {
  for (let ring = 0; ring < 3; ring++) {
    const n = 30 - ring * 6, R = rad * (1 - ring * 0.25);
    for (let i = 0; i < n; i++) { const a = (i + ring * 0.5) / n * TAU; ell(g, x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.48, R * 0.085, a); paintIt(g, petal, 'rgba(60,35,25,.65)', 1); }
  }
  ell(g, x, y, rad * 0.22, rad * 0.22); paintIt(g, heart, '#7a4e12', 1.5);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * rad * 0.18; g.fillStyle = '#8a5a12'; g.fillRect(x + Math.cos(a) * q - 1, y + Math.sin(a) * q - 1, 2.4, 2.4); }
}
// 虫食いのある葉
function leaf(g, x, y, a, len, w, c, r) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.2, -w, len * 0.6, -w * 1.1, len, 0); g.bezierCurveTo(len * 0.6, w * 1.1, len * 0.2, w, 0, 0); paintIt(g, c, '#153a2d', 1.6);
  stroke(g, '#b9cf8e', 1.6, [0, 0], [len * 0.93, 0]);
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) stroke(g, '#a9c283', 0.9, [len * i / 7, 0], [len * (i / 7 + 0.14), s * w * 0.66], [len * (i / 7 + 0.09), s * w * 0.3]);
  if (r && r() < 0.6) { const hx = len * (0.3 + r() * 0.4), hy = (r() - 0.5) * w; g.globalCompositeOperation = 'destination-out'; ell(g, hx, hy, 3 + r() * 5, 2 + r() * 4, r() * 3); g.fill(); g.globalCompositeOperation = 'source-over'; ell(g, hx, hy, 8, 6); g.strokeStyle = 'rgba(150,100,40,.7)'; g.lineWidth = 2; g.stroke(); }
  g.restore();
}

/* ---- 切り抜きの絵 ---- */
const ART = {
  kikuW: [256, (g, s, r) => plant(g, s, r, GOFUN)],
  kikuR: [256, (g, s, r) => plant(g, s, r, SHU)],
  kikuY: [256, (g, s, r) => plant(g, s, r, '#f0c23c')],
  ajisai: [256, (g, s, r) => { for (let i = 0; i < 7; i++) leaf(g, 128, 230, -Math.PI / 2 + (i - 3) * 0.42, 110, 30, i & 1 ? ROKU : ROKU2, r); for (const [cx, cy, R] of [[86, 110, 52], [170, 88, 48], [130, 150, 40]]) for (let i = 0; i < 38; i++) { const a = i * 2.4, q = Math.sqrt(i / 38) * R, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * 0.82; for (let k = 0; k < 4; k++) { ell(g, x + Math.cos(k * 1.57 + i) * 5, y + Math.sin(k * 1.57 + i) * 5, 6, 4.2, k * 1.57 + i); paintIt(g, i % 3 ? '#3f6bb4' : '#8fb0dd', '#1c2f62', 0.8); } g.fillStyle = GOFUN; g.fillRect(x - 1.5, y - 1.5, 3, 3); } }],
  ume: [256, (g, s, r) => { const b = (a, q, w) => { stroke(g, SUMI, w + 3, a, q, [(a[0] + q[0]) / 2 + 18, (a[1] + q[1]) / 2]); stroke(g, '#6b4a35', w, a, q, [(a[0] + q[0]) / 2 + 18, (a[1] + q[1]) / 2]); stroke(g, GOFUN, w * 0.45, [a[0], a[1] - w * 0.45], [q[0], q[1] - w * 0.4], [(a[0] + q[0]) / 2 + 18, (a[1] + q[1]) / 2 - w * 0.4]); }; b([30, 250], [120, 120], 18); b([120, 120], [220, 60], 9); b([108, 140], [60, 50], 8); b([160, 92], [236, 140], 6); for (let i = 0; i < 30; i++) { const t = r(), x = 40 + t * 180 + (r() - 0.5) * 70, y = 220 - t * 180 + (r() - 0.5) * 80; for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + i; ell(g, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 7.5, 7.5); paintIt(g, i % 3 ? '#d8402a' : GOFUN, '#7a1f14', 1); } for (let k = 0; k < 7; k++) stroke(g, KIN, 1.2, [x, y], [x + Math.cos(k * 0.9) * 7, y + Math.sin(k * 0.9) * 7]); } }],
  matsu: [256, (g, s, r) => { stroke(g, SUMI, 24, [128, 256], [112, 90], [160, 170]); stroke(g, '#7a5236', 19, [128, 256], [112, 90], [160, 170]); for (let i = 0; i < 16; i++) { ell(g, 128 + (r() - 0.5) * 20, 110 + r() * 130, 6, 4, r()); g.strokeStyle = '#3c2616'; g.lineWidth = 2; g.stroke(); } for (const [x, y, R] of [[74, 92, 56], [170, 70, 62], [190, 150, 48], [70, 160, 44], [122, 42, 40]]) { for (let i = 0; i < 90; i++) { const a = -Math.PI * (r() * 1.1 - 0.05), q = R * (0.6 + r() * 0.45); stroke(g, i % 3 ? ROKU2 : ROKU, 1.6, [x + (r() - 0.5) * R * 0.7, y + 8], [x + Math.cos(a) * q, y + 8 + Math.sin(a) * q * 0.6]); } g.beginPath(); g.moveTo(x - R * 0.85, y - 6); for (let i = 0; i <= 5; i++) { const u = x - R * 0.85 + R * 1.7 * i / 5; g.quadraticCurveTo(u - R * 0.17, y - R * (0.55 - Math.abs(i - 2.5) * 0.08) - 8, u, y - R * 0.2 * (1 - Math.abs(i - 2.5) / 2.5) - 6); } g.quadraticCurveTo(x, y + 12, x - R * 0.85, y - 6); paintIt(g, '#f7f4ea', '#8a96a4', 1.5); } }],
  leafy: [256, (g, s, r) => { for (let i = 0; i < 11; i++) leaf(g, 128 + (r() - 0.5) * 30, 244, -Math.PI / 2 + (i - 5) * 0.27, 130 + r() * 90, 26 + r() * 14, i % 3 ? ROKU : i & 1 ? ROKU2 : '#8a9b4a', r); }],
  daikon: [256, (g, s, r) => { for (let i = 0; i < 6; i++) leaf(g, 60, 140, Math.PI + (i - 2.5) * 0.3, 56, 16, i & 1 ? ROKU : ROKU2, r); g.beginPath(); g.moveTo(52, 140); g.bezierCurveTo(70, 90, 170, 108, 248, 150); g.bezierCurveTo(170, 196, 72, 190, 52, 140); paintIt(g, GOFUN, SUMI, 2.5); for (let i = 0; i < 22; i++) { const x = 70 + i * 7.5; stroke(g, 'rgba(120,100,70,.6)', 1, [x, 128 + r() * 30], [x + 3, 140 + r() * 30]); } stroke(g, SUMI, 1.5, [248, 150], [255, 164], [254, 150]); }],
  nasu: [256, (g) => { g.beginPath(); g.moveTo(100, 56); g.bezierCurveTo(60, 110, 40, 236, 130, 240); g.bezierCurveTo(226, 236, 196, 110, 150, 56); g.closePath(); paintIt(g, '#3c2660', SUMI, 3); for (let i = 0; i < 7; i++) stroke(g, 'rgba(190,160,230,.55)', 2, [110 + i * 3, 80], [72 + i * 14, 214], [70 + i * 9, 150]); for (let i = -2; i <= 2; i++) leaf(g, 125, 52, Math.PI / 2 + i * 0.45, 54, 12, ROKU2); stroke(g, '#5a7a3a', 12, [125, 56], [138, 14], [122, 34]); }],
  kabocha: [256, (g, s, r) => { for (let i = -2; i <= 2; i++) { ell(g, 128 + i * 34, 150, 40 - Math.abs(i) * 3, 72 - Math.abs(i) * 7); paintIt(g, i & 1 ? '#c9801f' : '#dd9a2a', SUMI, 2.5); } for (let i = 0; i < 180; i++) { g.fillStyle = i & 1 ? 'rgba(70,100,50,.55)' : 'rgba(250,230,170,.6)'; g.fillRect(48 + r() * 160, 90 + r() * 116, 3, 3); } stroke(g, ROKU2, 12, [128, 84], [152, 44], [126, 56]); leaf(g, 140, 56, -0.4, 90, 34, ROKU, r); }],
  kinoko: [256, (g, s, r) => { for (const [x, y, k] of [[80, 170, 1], [160, 140, 1.25], [190, 200, 0.8]]) { g.beginPath(); g.moveTo(x - 14 * k, y); g.quadraticCurveTo(x - 20 * k, y + 60 * k, x, y + 62 * k); g.quadraticCurveTo(x + 20 * k, y + 60 * k, x + 14 * k, y); paintIt(g, '#e9dcc0'); g.beginPath(); g.ellipse(x, y, 52 * k, 34 * k, 0, Math.PI, 0); g.quadraticCurveTo(x, y + 14 * k, x - 52 * k, y); paintIt(g, '#8a4a26'); for (let i = -5; i <= 5; i++) stroke(g, '#c79a66', 1, [x, y - 30 * k], [x + i * 9 * k, y - 2]); } }],
  suzume: [256, (g) => bird(g, '#8a5530', '#e8d3ae', '#5a3418')],
  oshidori: [256, (g) => { bird(g, DAIDAI, GOFUN, GUNJO, ROKU); }],
  kai: [256, (g, s, r) => { for (const [x, y, k, c] of [[70, 170, 1, '#f1d3c2'], [180, 190, 0.8, '#d9b36a'], [140, 90, 0.7, GOFUN], [200, 90, 0.55, BENI]]) { g.beginPath(); g.moveTo(x, y + 30 * k); g.arc(x, y - 6 * k, 56 * k, Math.PI * 0.95, Math.PI * 2.05); g.closePath(); paintIt(g, c, '#6a3a2a', 2); for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.98 + i * 0.104); stroke(g, '#9a5a44', 1.6, [x, y + 26 * k], [x + Math.cos(a) * 54 * k, y - 6 * k + Math.sin(a) * 54 * k]); } } }],
  tako: [256, (g) => { for (let i = 0; i < 8; i++) { const a = 0.15 + i * 0.4; stroke(g, '#7a2a1c', 17, [128, 130], [128 + Math.cos(a) * 104, 140 + Math.sin(a) * 92], [128 + Math.cos(a + 0.55) * 80, 130 + Math.sin(a + 0.55) * 60]); stroke(g, '#c8553a', 13, [128, 130], [128 + Math.cos(a) * 104, 140 + Math.sin(a) * 92], [128 + Math.cos(a + 0.55) * 80, 130 + Math.sin(a + 0.55) * 60]); } ell(g, 128, 92, 54, 62); paintIt(g, '#c8553a', '#7a2a1c', 3); for (const x of [106, 150]) { ell(g, x, 118, 14, 14); paintIt(g, KIN); ell(g, x, 120, 6, 6); paintIt(g, SUMI, null); } }],
  shika: [256, (g, s, r) => { for (const x of [86, 108, 164, 186]) stroke(g, '#8a5a32', 10, [x, 160], [x + 6, 248]); ell(g, 136, 148, 68, 40); paintIt(g, '#b98048'); for (let i = 0; i < 30; i++) { ell(g, 90 + r() * 92, 126 + r() * 38, 3.5, 3); paintIt(g, GOFUN, null); } stroke(g, '#b98048', 30, [88, 138], [66, 82]); ell(g, 60, 74, 28, 18, 0.4); paintIt(g, '#b98048'); ell(g, 52, 70, 3.5, 3.5); paintIt(g, SUMI, null); for (const d of [0, 22]) { stroke(g, '#5a3a22', 4, [66 + d, 60], [58 + d * 2.2, 8], [76 + d * 2, 34]); stroke(g, '#5a3a22', 3, [70 + d * 1.5, 32], [92 + d * 1.6, 20]); } }],
  saru: [256, (g) => { ell(g, 132, 168, 52, 60); paintIt(g, '#c9b293'); stroke(g, '#c9b293', 18, [168, 200], [226, 116], [246, 214]); ell(g, 122, 84, 46, 44); paintIt(g, '#c9b293'); for (const x of [78, 168]) { ell(g, x, 76, 13, 15); paintIt(g, '#e79a7a'); } ell(g, 120, 92, 30, 30); paintIt(g, '#e8876a'); for (const x of [108, 134]) { ell(g, x, 84, 4.5, 5); paintIt(g, SUMI, null); } stroke(g, SUMI, 2, [108, 108], [134, 108], [121, 116]); stroke(g, '#c9b293', 20, [96, 150], [62, 222], [56, 170]); stroke(g, '#c9b293', 20, [160, 160], [178, 228]); ell(g, 60, 224, 14, 14); paintIt(g, SHU); }],
  usagi: [256, (g) => { for (const [x, a] of [[92, -0.22], [146, 0.2]]) { ell(g, x, 62, 17, 58, a); paintIt(g, GOFUN); ell(g, x, 66, 7, 42, a); paintIt(g, '#eaa9a0', null); } ell(g, 128, 180, 70, 58); paintIt(g, GOFUN); ell(g, 122, 126, 50, 44); paintIt(g, GOFUN); for (const x of [104, 142]) { ell(g, x, 122, 6, 7); paintIt(g, '#b0301c', SUMI, 1.5); } stroke(g, SUMI, 2, [112, 146], [134, 146], [123, 156]); }],
  kujaku: [256, (g) => { for (let i = 0; i < 34; i++) { const a = -Math.PI * (0.02 + (i % 17) / 17 * 0.96), R = i < 17 ? 122 : 86, x = 128 + Math.cos(a) * R, y = 180 + Math.sin(a) * R; stroke(g, ROKU, 3, [128, 180], [x, y]); ell(g, x, y, 17, 13, a); paintIt(g, ROKU, '#123a2c', 1.5); ell(g, x, y, 10, 8, a); paintIt(g, KIN, null); ell(g, x, y, 5.5, 4.5, a); paintIt(g, GUNJO, null); } ell(g, 128, 190, 30, 46); paintIt(g, GUNJO); stroke(g, GUNJO, 22, [128, 166], [116, 108], [140, 136]); ell(g, 114, 104, 17, 15); paintIt(g, GUNJO); ell(g, 108, 102, 3.5, 3.5); paintIt(g, GOFUN); path2(g, [[100, 106], [80, 114], [102, 114]]); paintIt(g, KIN); for (const d of [-12, 0, 12]) { stroke(g, SUMI, 1.5, [116, 92], [116 + d, 70]); ell(g, 116 + d, 68, 4, 4); paintIt(g, KIN); } stroke(g, KIN, 4, [118, 232], [118, 254]); stroke(g, KIN, 4, [140, 232], [140, 254]); }],
  hoo: [256, (g, s, r) => { for (let i = 0; i < 5; i++) { const y = 150 + i * 16; stroke(g, [SHU, KIN, GOFUN, ROKU, GUNJO][i], 9, [140, 128], [250, y + 30 - i * 30], [210, y + 70 - i * 36]); ell(g, 250, y + 30 - i * 30, 11, 8); paintIt(g, KIN); } for (let i = 0; i < 11; i++) feather(g, 116, 118, -2.6 + i * 0.17, 104 - Math.abs(i - 5) * 5, 13, i & 1 ? GOFUN : SHU, '#7a2414', i & 1 ? KIN : null); ell(g, 128, 140, 40, 30, -0.4); paintIt(g, GOFUN); stroke(g, GOFUN, 20, [106, 128], [66, 66], [110, 82]); ell(g, 66, 62, 18, 16); paintIt(g, GOFUN); ell(g, 62, 59, 4, 4); paintIt(g, SUMI, null); path2(g, [[52, 62], [24, 76], [58, 74]]); paintIt(g, KIN); for (let i = 0; i < 4; i++) stroke(g, SHU, 5, [70, 48], [86 + i * 14, 14 + i * 10], [66 + i * 10, 20]); }],
  zou: [512, (g, s, r) => zou(g, s, r)],
  ki: [512, (g, s, r) => { stroke(g, SUMI, 46, [256, 512], [230, 250], [300, 380]); stroke(g, '#8a5f3c', 40, [256, 512], [230, 250], [300, 380]); for (const [a, b] of [[[232, 300], [110, 190]], [[236, 270], [390, 160]], [[232, 256], [240, 90]]]) { stroke(g, SUMI, 22, a, b); stroke(g, '#8a5f3c', 17, a, b); } for (const [x, y, R] of [[108, 170, 90], [396, 150, 96], [250, 96, 92], [190, 210, 60], [330, 230, 66]]) for (let i = 0; i < 90; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R; leaf(g, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.75, r() * TAU, 24, 9, [ROKU, ROKU2, '#8aa052', '#5a9a7a'][i % 4]); } for (let i = 0; i < 26; i++) { const x = 60 + r() * 400, y = 60 + r() * 180; ell(g, x, y, 11, 11); paintIt(g, DAIDAI, '#7a3a10', 2); } }],
};
ART.kusa = [256, (g, s, r) => { for (let i = 0; i < 26; i++) { const x = 128 + (r() - 0.5) * 60, a = (r() - 0.5) * 180; stroke(g, i & 1 ? ROKU : ROKU2, 7 - (i % 3), [x, 252], [x + a * 0.7, 100 + r() * 90], [x + a * 0.15, 150]); } for (let i = 0; i < 9; i++) { const x = 40 + r() * 176, y = 70 + r() * 110; stroke(g, '#5a7a3a', 3, [128, 240], [x, y]); for (let k = 0; k < 5; k++) { ell(g, x + Math.cos(k * 1.26) * 9, y + Math.sin(k * 1.26) * 9, 9, 7, k * 1.26); paintIt(g, [GOFUN, SHU, FUJI, '#f0c23c'][i % 4], '#5a2a20', 1); } ell(g, x, y, 4, 4); paintIt(g, KIN, null); } }];
ART.cho = [256, (g) => { for (const k of [-1, 1]) { for (const [x, y, rx, ry, a, c] of [[62, -34, 66, 46, -0.5, SHU], [46, 42, 44, 36, 0.6, '#f0c23c']]) { ell(g, 128 + k * x, 128 + y, rx, ry, a * k); paintIt(g, c, SUMI, 6); ell(g, 128 + k * (x + 12), 128 + y, rx * 0.34, ry * 0.34); paintIt(g, GOFUN, SUMI, 3); } stroke(g, SUMI, 3, [128, 90], [128 + k * 46, 30], [128 + k * 12, 40]); } ell(g, 128, 134, 12, 52); paintIt(g, SUMI, null); }];
ART.tonbo = [256, (g) => { for (const k of [-1, 1]) for (const [y, a] of [[96, -0.12], [132, 0.16]]) { ell(g, 128 + k * 62, y, 62, 15, a * k); paintIt(g, 'rgb(225,238,240)', '#4a6a80', 3); for (let i = 1; i < 5; i++) stroke(g, '#6a8aa0', 2, [128, y], [128 + k * i * 28, y + a * i * 22]); } stroke(g, SHU, 15, [128, 90], [128, 226]); for (let y = 140; y < 220; y += 16) stroke(g, SUMI, 3, [121, y], [135, y]); ell(g, 128, 82, 17, 14); paintIt(g, SHU, SUMI, 3); }];
function plant(g, s, r, petal) {
  for (let i = 0; i < 9; i++) leaf(g, 128, 250, -Math.PI / 2 + (i - 4) * 0.33, 80 + r() * 56, 22 + r() * 10, i & 1 ? ROKU : ROKU2, r);
  for (const [x, y, R] of [[72, 110, 46], [178, 90, 56], [128, 170, 40]]) { stroke(g, '#4d6e3a', 5, [128, 248], [x, y], [(x + 128) / 2 + 16, 190]); kiku(g, x, y, R, petal); }
}
function bird(g, back, belly, wing, cap = back) {
  path2(g, [[176, 150], [250, 100], [232, 150], [252, 176]]); paintIt(g, wing);
  ell(g, 134, 160, 66, 46, -0.25); paintIt(g, back, SUMI, 2.5);
  ell(g, 122, 180, 46, 26, -0.25); paintIt(g, belly, null);
  ell(g, 86, 108, 36, 33); paintIt(g, cap, SUMI, 2.5); ell(g, 80, 122, 22, 14); paintIt(g, belly, null);
  ell(g, 76, 102, 6, 6); paintIt(g, SUMI, GOFUN, 2);
  path2(g, [[52, 106], [24, 118], [54, 124]]); paintIt(g, KIN);
  for (let i = 0; i < 6; i++) feather(g, 116, 140 + i * 4, 0.12 + i * 0.07, 112 - i * 9, 10, wing, SUMI, i % 2 ? GOFUN : null);
  for (const x of [112, 148]) stroke(g, KIN, 6, [x, 200], [x - 6, 232]);
}
// 正面を向いた白い象。体は小さな桝目で描く
function zou(g, s) {
  const shape = () => {
    g.beginPath();
    g.ellipse(256, 210, 150, 165, 0, 0, TAU);
    g.ellipse(106, 232, 100, 138, -0.25, 0, TAU);
    g.ellipse(406, 232, 100, 138, 0.25, 0, TAU);
    g.rect(130, 300, 252, 212);
  };
  g.save(); shape(); g.clip('nonzero');
  const r = rng(5);
  for (let y = 0; y < s; y += 16) for (let x = 0; x < s; x += 16) {
    const k = 232 + r() * 20 | 0; g.fillStyle = `rgb(${k},${k - 4},${k - 18})`; g.fillRect(x, y, 16, 16);
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.75)' : 'rgba(150,140,128,.28)'; g.fillRect(x + 4, y + 4, 8, 8);
    g.strokeStyle = 'rgba(120,100,80,.35)'; g.lineWidth = 1; g.strokeRect(x, y, 16, 16);
  }
  g.restore();
  g.strokeStyle = '#2e2019'; g.lineWidth = 9;
  for (const [x, y, rx, ry, a] of [[106, 232, 100, 138, -0.25], [406, 232, 100, 138, 0.25]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, x < 256 ? 0.6 : -2.2, x < 256 ? 5.5 : 2.5); g.stroke(); g.beginPath(); g.ellipse(x, y, rx * 0.62, ry * 0.68, a, 0, TAU); paintIt(g, 'rgba(205,84,76,.8)', '#4a241c', 7); }
  g.beginPath(); g.ellipse(256, 200, 128, 155, 0, 0, TAU); g.strokeStyle = '#2e2019'; g.stroke();
  // 鼻、牙、目、背の鞍掛け
  g.beginPath(); g.moveTo(208, 236); g.bezierCurveTo(196, 370, 224, 440, 180, 486); g.quadraticCurveTo(214, 520, 256, 488); g.bezierCurveTo(306, 430, 296, 340, 304, 236); paintIt(g, '#fbf7ea', '#2e2019', 11);
  for (let y = 262; y < 470; y += 17) stroke(g, '#6a5444', 5, [212 - (y > 420 ? (y - 420) * 0.4 : 0), y], [298 - (y > 390 ? (y - 390) * 0.5 : 0), y], [255, y + 16]);
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(256 + k * 56, 294); g.quadraticCurveTo(256 + k * 118, 400, 256 + k * 66, 448); g.quadraticCurveTo(256 + k * 84, 380, 256 + k * 36, 318); paintIt(g, '#fffdf2', '#2e2019', 7); ell(g, 256 + k * 66, 212, 25, 14, k * 0.2); paintIt(g, '#f0c23c', SUMI, 9); ell(g, 256 + k * 66, 213, 11, 12); paintIt(g, SUMI, null); stroke(g, SUMI, 10, [256 + k * 44, 190], [256 + k * 92, 196], [256 + k * 68, 172]); }
  g.beginPath(); g.moveTo(158, 110); g.quadraticCurveTo(256, 20, 354, 110); g.lineTo(336, 144); g.quadraticCurveTo(256, 92, 176, 144); g.closePath(); paintIt(g, SHU, KIN, 6);
  for (let i = 0; i < 9; i++) { const x = 182 + i * 18.5, y = 122 - Math.sin(i / 8 * Math.PI) * 30; ell(g, x, y, 6, 6); paintIt(g, i & 1 ? GUNJO : KIN, GOFUN, 1.5); }
}
// 象の後ろの暗い影絵。白い体を地から切り離す
ART.zouKage = [256, (g) => { g.scale(0.5, 0.5); g.fillStyle = '#1f3f3a'; for (const [x, y, rx, ry, a] of [[256, 210, 150, 165, 0], [106, 232, 100, 138, -0.25], [406, 232, 100, 138, 0.25]]) { ell(g, x, y, rx, ry, a); g.fill(); } g.fillRect(130, 300, 252, 212); }];
const art = (k) => tx('art-' + k, ART[k][0] * 2, (g, s, r) => { g.scale(2, 2); ART[k][1](g, s / 2, r); }, false);
const artMat = (k) => once('am' + k, () => flat({ map: art(k), alphaTest: 0.45, side: THREE.DoubleSide }));
const PLANE = () => once('plane', () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0));
// カメラの方を向いて立つ絵。足元が (x,y,z)
function card(k, x, y, z, w, h = w, lean = -0.3, turn = 0) {
  const m = new THREE.Mesh(PLANE(), artMat(k)); m.position.set(x, y, z); m.scale.set(w, h, 1); m.rotation.set(lean, Math.PI / 4 + turn, 0, 'YXZ'); return m;
}
function cards(group, k, list, lean = -0.45) {
  if (!list.length) return;
  const im = new THREE.InstancedMesh(PLANE(), artMat(k), list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, w, turn = 0], i) => { o.position.set(x, y, z); o.scale.set(w, w, 1); o.rotation.set(lean, Math.PI / 4 + turn, 0, 'YXZ'); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  group.add(im); return im;
}

// 道のすぐ脇に重ねて植える。d0〜d1 は道の芯からの距離
function crowd(group, r, x0, x1, kinds, n, w0, w1, d0 = 2.8, d1 = 8, y = GY) {
  const lists = kinds.map(() => []);
  for (let i = 0, got = 0; i < n * 14 && got < n; i++) {
    const x = x0 + r() * (x1 - x0), z = -18 + r() * 30, q = clearOf(x, z);
    if (q < d0 || q > d1) continue;
    lists[(r() * kinds.length) | 0].push([x, y - 0.05, z, (w0 + r() * (w1 - w0)) * (z > -2 ? 0.7 : 1), (r() - 0.5) * 0.6]); got++;
  }
  kinds.forEach((k, i) => cards(group, k, lists[i]));
}

/* ---- 床の絵。横が道の向き、1 枚が 4 マス ---- */
const FLOOR = {
  // 市場の筵。編んだ藁と麻の綴じ紐、こぼれた菜の葉
  main: (g, s, r) => {
    g.fillStyle = '#d9bd7c'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) { for (let x = (y / 16 & 1) * -16; x < s; x += 32) { g.fillStyle = '#e8d29a'; g.fillRect(x + 1, y + 2, 26, 11); stroke(g, 'rgba(130,90,35,.5)', 1.2, [x + 3, y + 5], [x + 24, y + 6]); stroke(g, 'rgba(130,90,35,.4)', 1.2, [x + 4, y + 10], [x + 23, y + 9]); } stroke(g, 'rgba(120,80,30,.55)', 1.5, [0, y], [s, y]); }
    for (const x of [64, 192, 320, 448]) for (let y = 0; y < s; y += 16) stroke(g, '#8a5a2c', 3.5, [x - 4, y + 3], [x + 4, y + 12]);
    for (let i = 0; i < 7; i++) leaf(g, 40 + r() * (s - 100), 40 + r() * (s - 80), r() * TAU, 30 + r() * 16, 9, i & 1 ? ROKU : '#8a9b4a', r);
    silk(g, s, r);
  },
  // 雪の積もった枝を敷きつめた地
  snow: (g, s, r) => {
    g.fillStyle = '#e3e9ee'; g.fillRect(0, 0, s, s); blot(g, s, r, 'rgba(120,150,195,.25)', 30, 60);
    // 節くれた枝を折れ線で交差させ、上の側にまだらな雪
    const limb = (x, y, a, n, w) => { for (let k = 0; k < n; k++) { const q = a + (r() - 0.5) * 1.3, x1 = x + Math.cos(q) * 62, y1 = y + Math.sin(q) * 62, t = w * (1 - k / (n + 1));
      for (const ex of [-s, 0, s]) for (const ey of [-s, 0, s]) { stroke(g, '#5c3e30', t, [x + ex, y + ey], [x1 + ex, y1 + ey]); if (r() < 0.8) { const u = r() * 0.4; ell(g, x + ex + (x1 - x) * (u + 0.3), y + ey + (y1 - y) * (u + 0.3) - t * 0.32, 20 + r() * 12, t * 0.36 + 1, q); g.fillStyle = '#fdfbf4'; g.fill(); } }
      if (w > 10 && k % 2) limb(x1, y1, q + (k & 2 ? 1.1 : -1.1), 2, t * 0.55); x = x1; y = y1; } };
    for (let i = 0; i < 4; i++) limb(r() * s, i * s / 4 + r() * 60, (i & 1 ? 0.5 : -0.3) + (r() - 0.5) * 0.4, 7, 19);
    for (let i = 0; i < 9; i++) { const x = 20 + r() * (s - 40), y = 20 + r() * (s - 40); for (let k = 0; k < 5; k++) { ell(g, x + Math.cos(k * 1.26) * 6, y + Math.sin(k * 1.26) * 6, 6, 6); paintIt(g, '#d8402a', '#7a1f14', 1); } ell(g, x, y, 3, 3); paintIt(g, KIN, null); }
    for (let i = 0; i < 700; i++) { g.fillStyle = '#ffffff'; ell(g, r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); g.fill(); }
    silk(g, s, r, 0.03);
  },
  // 濡れた砂。引いた波の光る筋と、埋もれた貝
  straw: (g, s, r) => {
    g.fillStyle = '#bba070'; g.fillRect(0, 0, s, s); blot(g, s, r, 'rgba(90,75,60,.34)', 26, 80); blot(g, s, r, 'rgba(190,225,230,.5)', 16, 56);
    for (let y = 16; y < s; y += 64) for (const [c, w, d] of [['rgba(250,250,238,.85)', 3, 0], ['rgba(95,70,45,.35)', 4, 6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, y + d + Math.sin(x / s * TAU * 2 + y) * 14 + Math.sin(x / s * TAU * 5) * 3); g.stroke(); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,245,215,.8)' : 'rgba(90,65,40,.5)'; g.fillRect(r() * s, r() * s, 2, 2); }
    for (let i = 0; i < 16; i++) { const x = 20 + r() * (s - 40), y = 20 + r() * (s - 40), R = 8 + r() * 9; g.beginPath(); g.arc(x, y, R, Math.PI, 0); g.closePath(); paintIt(g, [GOFUN, '#eab5a0', '#b9724a', '#8fa9c4'][i % 4], '#6a3a2a', 1.2); for (let k = 1; k < 6; k++) stroke(g, 'rgba(110,60,40,.7)', 1, [x, y], [x + Math.cos(Math.PI + k * Math.PI / 6) * R, y + Math.sin(Math.PI + k * Math.PI / 6) * R]); }
    silk(g, s, r);
  },
  // 白い尾の長い羽。裏の金が透ける
  o: (g, s, r) => { g.fillStyle = '#e8dab4'; g.fillRect(0, 0, s, s); for (let j = 0; j < 12; j++) for (let i = -1; i < 3; i++) { const x = i * s / 2 + (j % 2) * s / 4 + r() * 30, y = j * s / 12 + 8; for (const e of [-s, 0, s]) feather(g, x + e, y, (r() - 0.5) * 0.1, s * 0.62, 26, j % 3 ? GOFUN : '#f0e2b8', '#a98d58', j % 3 === 0 ? 'rgba(217,166,42,.75)' : null); } silk(g, s, r); },
  // 背の鱗のような羽
  se: (g, s, r) => { g.fillStyle = '#e4d2a4'; g.fillRect(0, 0, s, s); const n = 8, q = s / n; for (let i = n; i >= -1; i--) for (let j = -1; j <= n; j++) { const x = i * q, y = j * q + (i & 1) * q / 2; feather(g, x, y, (r() - 0.5) * 0.12, q * 1.55, q * 0.62, GOFUN, '#9a7c48', (i + j * 3) % 4 === 0 ? 'rgba(217,166,42,.9)' : null); } silk(g, s, r); },
  // 鶏冠の朱。細かな粒と皺
  tosaka: (g, s, r) => { g.fillStyle = '#d2391c'; g.fillRect(0, 0, s, s); blot(g, s, r, 'rgba(255,130,60,.45)', 30, 60); for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) { const x = i * s / 20 + (j & 1) * s / 40 + r() * 5, y = j * s / 20 + r() * 5; ell(g, x, y, 7 + r() * 4, 7 + r() * 4); paintIt(g, '#e2532a', '#8c1a0e', 1.4); g.fillStyle = 'rgba(255,205,150,.9)'; ell(g, x - 2, y - 2, 2, 2); g.fill(); } silk(g, s, r); },
  // 雪をのせた枝の肌
  eda: (g, s, r) => { g.fillStyle = '#8a6248'; g.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { const y = r() * s; stroke(g, r() < 0.5 ? 'rgba(48,28,18,.7)' : 'rgba(205,165,125,.55)', 1 + r() * 3, [r() * s, y], [r() * s + 90, y + (r() - 0.5) * 14]); } for (let i = 0; i < 60; i++) { ell(g, r() * s, r() * s, 4 + r() * 7, 3 + r() * 5, r()); paintIt(g, r() < 0.5 ? ROKU : '#9ab87a', '#23503c', 1); } for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s; ell(g, x, y, 14 + r() * 30, 7 + r() * 12, (r() - 0.5) * 0.4); paintIt(g, '#f8f5ec', '#aab6c6', 1.5); } silk(g, s, r); },
  suna: (g, s, r) => FLOOR.straw(g, s, r),
  // 色とりどりの桝目。一つずつ内側の小さな四角の濃さが違う
  masu: (g, s, r) => { const n = 8, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = ['#e9d9a8', '#f1e6c2', '#cfdcae', '#e8c590', '#b9d0c6', '#e9d9a8'][(r() * 6) | 0]; g.fillStyle = c; g.fillRect(i * q, j * q, q, q); g.fillStyle = r() < 0.5 ? 'rgba(255,255,245,.7)' : 'rgba(150,100,40,.32)'; g.fillRect(i * q + q * 0.25, j * q + q * 0.25, q * 0.5, q * 0.5); g.strokeStyle = '#fbf4dc'; g.lineWidth = 3; g.strokeRect(i * q, j * q, q, q); g.strokeStyle = 'rgba(120,85,40,.5)'; g.lineWidth = 1; g.strokeRect(i * q + 2, j * q + 2, q - 4, q - 4); } },
};
const floorOf = (n) => (FLOOR[n] ? n : 'main');
const floorTex = (k) => tx('f-' + k, 512, FLOOR[k]);
// 平らな床。市場は筵、蹴り台は鶏冠、舟着き場は濡れた砂、庭から先は桝目(uv.x は道の x / 4)
function ground4() {
  const m = flat({ map: floorTex('main'), vertexColors: true }), more = { mapB: floorTex('tosaka'), mapC: floorTex('straw'), mapD: floorTex('masu') };
  m.onBeforeCompile = (sh) => {
    for (const k in more) sh.uniforms[k] = { value: more[k] };
    sh.fragmentShader = 'uniform sampler2D mapB, mapC, mapD;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float wx = vMapUv.x * 4.; diffuseColor *= wx < 20.001 ? texture2D(map, vMapUv) : wx < 60. ? texture2D(mapB, vMapUv) : wx < 128. ? texture2D(mapC, vMapUv) : texture2D(mapD, vMapUv);');
  };
  m.customProgramCacheKey = () => 'niwa-ground';
  return m;
}
const SIDEC = { main: '#8a5228', snow: '#8d9ab0', straw: '#a8834a', o: '#b39455', se: '#a9853f', tosaka: '#8c1f10', eda: '#4c3224', suna: '#a8834a', masu: '#8a7a40' };

/* ---- 下の地の絵。道の場所ごとに色が変わる ---- */
const LAND = [[-20, '#dcc7a6'], [18, '#d6bd8e'], [24, '#c8a366'], [56, '#c5a062'], [62, '#cfdbe4'], [92, '#cbd8e2'], [98, '#c9ad72'], [122, '#c8ab6c'], [128, '#a9c6a6'], [146, '#b7cfae'], [180, '#9dbfc0']];
function ground(group) {
  const geo = new THREE.PlaneGeometry(240, 130, 240, 90).rotateX(-Math.PI / 2).translate(75, GY, -15), P = geo.attributes.position, c = new THREE.Color(), d = new THREE.Color(), a = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i); let k = 0; while (k < LAND.length - 2 && x > LAND[k + 1][0]) k++;
    c.set(LAND[k][1]).lerp(d.set(LAND[k + 1][1]), smooth(LAND[k][0], LAND[k + 1][0], x)).lerp(d.set(x > 60 && x < 96 ? '#efe4bc' : '#e9c35c'), smooth(7, 17, clearOf(x, P.getZ(i))) * 0.85); a.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const map = tx('ground', 1024, (g, s, r) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); blot(g, s, r, 'rgba(120,80,30,.16)', 60, 120); blot(g, s, r, 'rgba(255,250,225,.5)', 30, 100);
    // 描き込みの草と苔の点
    for (let i = 0; i < 90; i++) { const x = 40 + r() * (s - 80), y = 40 + r() * (s - 80); for (let k = -3; k <= 3; k++) stroke(g, 'rgba(46,70,40,.55)', 2, [x, y], [x + k * 7, y - 22 + Math.abs(k) * 3], [x + k * 2, y - 16]); }
    for (let i = 0; i < 400; i++) { ell(g, r() * s, r() * s, 2 + r() * 4, 2 + r() * 3); g.fillStyle = r() < 0.6 ? 'rgba(50,90,70,.4)' : 'rgba(255,248,215,.7)'; g.fill(); }
    silk(g, s, r, 0.09);
  });
  map.repeat.set(12, 6.5);
  group.add(new THREE.Mesh(geo, flat({ map, vertexColors: true })));
}

// 道の近くを避けて、地面に植える場所
let ROUTE = [];
function clearOf(x, z) {
  let best = 1e9;
  for (let i = 1; i < ROUTE.length; i++) { const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i], vx = bx - ax, vz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))); best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t)); }
  return best;
}
// x0〜x1 の地面に、大きさ w の絵を n 枚。手前側は低い絵だけ
function scatter(group, r, x0, x1, kinds, n, w0, w1, y = GY) {
  const lists = kinds.map(() => []);
  for (let i = 0, got = 0; i < n * 12 && got < n; i++) {
    const x = x0 + r() * (x1 - x0), z = -28 + r() * 46, front = clearOf(x, z) < 5 || z > -2;
    if (clearOf(x, z) < 2.6) continue;
    const w = (w0 + r() * (w1 - w0)) * (front ? 0.62 : 1), k = (r() * kinds.length) | 0;
    lists[k].push([x, y - 0.05, z, w, (r() - 0.5) * 0.5]); got++;
  }
  kinds.forEach((k, i) => cards(group, k, lists[i]));
}

// 曲がる帯。pts は通る点、w(t) は幅
function plume(pts, w, map, color = '#ffffff', n = 24) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), view = new THREE.Vector3(1, 1.1, 1).normalize(), P = [], U = [], I = [], t = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = curve.getPoint(u); curve.getTangent(u, t); s.crossVectors(t, view).normalize().multiplyScalar(w(u) / 2);
    P.push(p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z); U.push(u, 1, u, 0);
    if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return new THREE.Mesh(g, flat({ map, color, alphaTest: 0.4, side: THREE.DoubleSide }));
}
const tailTex = (gold) => tx('tail' + gold, 512, (g, s) => {
  g.translate(0, s / 2); g.scale(1, 3.4);
  feather(g, 4, 0, 0, s - 8, 70, gold ? '#fbeab0' : GOFUN, gold ? '#a8761e' : '#a89470', gold ? 'rgba(232,176,36,.95)' : 'rgba(232,180,50,.75)', 2.6);
}, false);
const hackle = () => tx('hackle', 256, (g, s) => { g.translate(0, s / 2); g.scale(1, 1.8); feather(g, 4, 0, 0, s - 8, 60, GOFUN, '#9a7c48', 'rgba(232,174,36,.9)', 2.4); }, false);

// 絹の裏に置いた金
const urahaku = () => once('urahaku', () => { const t = tx('urahaku', 512, (g, s, r) => { g.fillStyle = '#d7a338'; g.fillRect(0, 0, s, s); blot(g, s, r, 'rgba(255,232,140,.75)', 50, 70); blot(g, s, r, 'rgba(160,105,20,.3)', 24, 60); silk(g, s, r, 0.16); }); t.repeat.set(3, 2); return flat({ map: t }); });
// 首の付け根。細かな羽の地
const kubi = () => once('kubi', () => { const t = floorTex('se').clone(); t.repeat.set(3, 2); t.needsUpdate = true; return flat({ map: t }); });

/* ---- 白い大きな鶏 ---- */
const BODY = { x: 36.5, y: 6.2, z: -2.2, rx: 12.5, ry: 4, rz: 4.4, yaw: 0.19 };
function rooster(group, anim, r) {
  const body = new THREE.Group(); body.position.set(BODY.x, BODY.y, BODY.z); body.rotation.y = BODY.yaw; group.add(body);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), urahaku()); core.scale.set(BODY.rx * 0.97, BODY.ry * 0.97, BODY.rz * 0.97); body.add(core);
  // 体を覆う羽。先は尾の側へ流れる
  const geo = new THREE.PlaneGeometry(1, 0.56).translate(-0.3, 0, 0), mat = flat({ map: hackle(), alphaTest: 0.4, side: THREE.DoubleSide });
  const list = [];
  for (let i = 0; i < 20; i++) for (let j = 0; j < 34; j++) {
    const u = -0.96 + i * 0.1 + (j & 1) * 0.05, a = j / 34 * TAU, k = Math.sqrt(Math.max(0, 1 - u * u));
    const p = new THREE.Vector3(u * BODY.rx, Math.sin(a) * k * BODY.ry, Math.cos(a) * k * BODY.rz);
    if (p.y < -1.5) continue;
    list.push(p);
  }
  const im = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), nrm = new THREE.Vector3(), fx = new THREE.Vector3(), fy = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((p, i) => {
    nrm.set(p.x / BODY.rx ** 2, p.y / BODY.ry ** 2, p.z / BODY.rz ** 2).normalize();
    fx.set(1, 0, 0).addScaledVector(nrm, -nrm.x).normalize(); nrm.addScaledVector(fx, 0.14).normalize(); fx.addScaledVector(nrm, -fx.dot(nrm)).normalize(); fy.crossVectors(nrm, fx);
    const len = 2.1 + r() * 0.6; M.makeBasis(fx.clone().multiplyScalar(len), fy.clone().multiplyScalar(len * 0.9), nrm.clone()).setPosition(p.clone().multiplyScalar(1.015));
    im.setMatrixAt(i, M); c.set(i % 11 === 0 ? '#ffe7a0' : i % 3 === 0 ? '#f6efdc' : '#ffffff'); im.setColorAt(i, c);
  });
  body.add(im);
  // 翼。こちら側に大きく畳んだ、先の黒い羽
  for (let i = 0; i < 9; i++) group.add(plume([[43 - i * 0.5, 8.6 - i * 0.28, 1.6 + i * 0.12], [36 - i, 8.8 - i * 0.55, 3.6], [27.5 - i * 0.5, 7.6 - i * 0.45, 3 - i * 0.1]], (u) => 1.5 * Math.sin(Math.PI * (0.12 + u * 0.86)), tailTex(i & 1), i > 6 ? '#8a86a0' : '#ffffff'));
  // 尾。道の奥で大きく弧を描く
  const sway = new THREE.Group(); group.add(sway);
  for (let i = 0; i < 11; i++) {
    const k = i / 10;
    sway.add(plume([[29, 8.5, -3 - k * 2], [24 - k * 3, 14 + Math.sin(k * 3) * 3, -6 - k * 2], [15 - k * 8, 13.5 + Math.sin(k * 4) * 3 - k * 2, -7 - k * 4], [10 - k * 5 + i % 3, 7 - k, -6 - k * 8]], (u) => (1.5 + 0.5 * (i % 2)) * Math.sin(Math.PI * (0.1 + u * 0.88)), tailTex(i % 3 === 0 ? 1 : 0), i % 4 === 3 ? '#4a5f9e' : '#ffffff', 36));
  }
  anim.push((t) => { sway.position.y = Math.sin(t * 1.3) * 0.18; });
  // 首。金の透ける細い羽が幾重にも垂れる
  const neck = [[44, 8, -5], [49, 10.5, -7.2], [54, 13.2, -8.6], [56.5, 16, -8.8]], nc = new THREE.CatmullRomCurve3(neck.map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i <= 12; i++) { const u = i / 12, s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), kubi()); s.position.copy(nc.getPoint(u)); s.scale.setScalar(2.5 - u * 1.2); group.add(s); }
  for (let i = 0; i < 46; i++) {
    const u = i / 46, a = r() * 2.6 - 1.3, p = nc.getPoint(u * 0.95), R = 2.5 - u * 1.2, out = [Math.sin(a) * 0.75 + 0.3 * Math.cos(a), 0.4 * Math.cos(a), Math.cos(a)];
    const q = [p.x + out[0] * R, p.y + out[1] * R + 0.5, p.z + out[2] * R];
    group.add(plume([[q[0] + 0.5, q[1] + 1.1, q[2] - 0.4], q, [q[0] - 1.2 - r(), q[1] - 1.6 - r(), q[2] + 0.2]], (v) => 0.75 * Math.sin(Math.PI * (0.15 + v * 0.83)), tailTex(i % 4 === 0 ? 1 : 0), '#ffffff', 8));
  }
  // 頭の付け根を巻く細い羽
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, ox = Math.cos(a) * 1.9, oz = Math.sin(a) * 1.9; group.add(plume([[56.6 + ox * 0.5, 16.6, -8.8 + oz * 0.5], [56.2 + ox, 14.9, -8.6 + oz], [55.2 + ox * 1.15, 12.9 - (i % 3) * 0.4, -8.2 + oz]], (v) => 0.7 * Math.sin(Math.PI * (0.15 + v * 0.83)), tailTex(i % 4 === 0 ? 1 : 0), '#ffffff', 8)); }
  // 頭。大きく作り、首を振る
  const head = new THREE.Group(); head.position.set(57, 16.4, -8.4); head.scale.setScalar(1.3); group.add(head);
  const ball = (c, x, y, z, rx, ry = rx, rz = rx) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), col(c)); m.position.set(x, y, z); m.scale.set(rx, ry, rz); head.add(m); return m; };
  const face = tx('head', 512, (g, s, q) => {
    g.translate(256, 256);
    // とさか
    g.beginPath(); g.moveTo(-90, -80); for (const [x, y] of [[-92, -200], [-40, -130], [-16, -238], [30, -134], [76, -228], [88, -118], [150, -170], [116, -60]]) g.quadraticCurveTo(x - 24, y - 4, x, y); g.closePath(); paintIt(g, SHU, '#7a160a', 6);
    for (let i = 0; i < 260; i++) { const x = -80 + q() * 210, y = -170 + q() * 90; ell(g, x, y, 3.5, 3.5); g.fillStyle = q() < 0.5 ? 'rgba(255,170,110,.8)' : 'rgba(130,20,8,.5)'; if (g.isPointInPath(x + 256, y + 256)) g.fill(); }
    // 肉垂
    for (const [x, y, rx, ry] of [[-44, 130, 34, 80], [6, 122, 30, 66]]) { ell(g, x, y, rx, ry, 0.15); paintIt(g, SHU, '#7a160a', 5); }
    // 顔
    ell(g, 14, 0, 138, 122); paintIt(g, GOFUN, '#8a6a3a', 5);
    for (let i = 0; i < 70; i++) feather(g, 40 + q() * 80, -70 + q() * 150, q() * 0.7, 60 + q() * 40, 9, GOFUN, '#a88d5a', i % 3 ? null : 'rgba(217,166,42,.7)');
    ell(g, -34, -8, 74, 70, -0.2); paintIt(g, SHU, null);
    for (let i = 0; i < 120; i++) { const a = q() * TAU, d = 30 + q() * 40; ell(g, -34 + Math.cos(a) * d, -8 + Math.sin(a) * d, 3, 3); g.fillStyle = 'rgba(255,190,140,.8)'; g.fill(); }
    ell(g, -36, -20, 36, 36); paintIt(g, KIN, SUMI, 7); ell(g, -40, -20, 17, 19); paintIt(g, SUMI, null); ell(g, -47, -28, 6, 6); paintIt(g, '#fff', null);
    stroke(g, SUMI, 6, [-86, -38], [12, -40], [-38, -84]);
    // くちばし
    g.beginPath(); g.moveTo(-90, -8); g.quadraticCurveTo(-200, -6, -226, 58); g.quadraticCurveTo(-150, 26, -88, 34); g.closePath(); paintIt(g, '#eeb52e', '#6a4208', 5);
    g.beginPath(); g.moveTo(-96, 38); g.quadraticCurveTo(-150, 40, -184, 66); g.quadraticCurveTo(-130, 82, -80, 62); g.closePath(); paintIt(g, '#d99a1e', '#6a4208', 5);
    ell(g, -130, 4, 12, 5, 0.2); paintIt(g, '#6a4208', null);
  }, false);
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), flat({ map: face, alphaTest: 0.4, side: THREE.DoubleSide })); fm.rotation.set(-0.25, Math.PI / 4 - 0.1, 0, 'YXZ'); fm.position.set(0, 0.6, 0.6); head.add(fm);
  ball('#e6d3a0', 0.5, -0.6, -1.2, 1.7).material = kubi();
  // 脚。蹴り台を下から支え、爪がはね上がる
  const leg = (x0, y0, z0, x1, y1, z1, rad) => { const a = new THREE.Vector3(x0, y0, z0), d = new THREE.Vector3(x1, y1, z1).sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.8, rad, d.length(), 12), flat({ map: scales() })); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); group.add(m); return m; };
  const scales = () => tx('scales', 128, (g, s) => { g.fillStyle = '#e0a42c'; g.fillRect(0, 0, s, s); for (let y = 0; y <= s; y += 16) for (let x = 0; x <= s; x += 32) { g.beginPath(); g.arc(x + (y % 32 ? 16 : 0), y, 16, 0, Math.PI); g.strokeStyle = '#7a4a10'; g.lineWidth = 3; g.stroke(); } });
  for (const [x, z] of [[33, 1.2], [42, -0.2]]) { leg(x, GY, z + 0.6, x + 0.8, 6.8, z - 0.6, 0.55); for (const [dx, dz] of [[2.2, 0.6], [1.4, 1.8], [-0.4, 2], [-1.4, -0.4]]) leg(x, GY + 0.35, z + 0.6, x + dx, GY + 0.1, z + 0.6 + dz, 0.28); }
  leg(54.6, GY, -5, 54.2, 12.2, -4.6, 0.75);
  const claws = new THREE.Group(); claws.position.set(54, 12.35, -6.1); group.add(claws);
  for (const dx of [-1.4, 0, 1.4]) { const toe = plume([[0, -0.4, 0], [dx * 0.7, 0.5, -0.3], [dx, 0.2, 0.7]], (u) => 0.7 * (1 - u * 0.8), scales(), '#ffffff', 10); claws.add(toe); }
  // 蹴り上げで舞う羽
  const bits = [];
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(1.1); m.visible = false; group.add(m); bits.push({ m, v: [r() * 5 - 1.5, 3 + r() * 5, r() * 5 - 2.5], s: r() * 6 }); }
  anim.push((t, w) => {
    const wait = w.niwa || 0, a = w.niwaHit === undefined ? 9 : w.t - w.niwaHit, jerk = a < 1 ? Math.sin(a * 11) * Math.exp(-a * 3.4) : 0;
    head.rotation.set(0, Math.sin(t * 2.3) * 0.09 + Math.sin(t * 7) * (wait > 0.45 ? 0.16 : 0), Math.sin(t * 1.1) * 0.05 - smooth(0, 0.7, wait) * 0.45 + jerk * 0.75);
    head.position.y = 16.4 + Math.sin(t * 1.7) * 0.15 + jerk * 1.4;
    claws.position.y = 12.35 - smooth(0.2, 0.8, wait) * 0.5 + (a < 0.6 ? Math.sin(a / 0.6 * Math.PI) * 1.5 : 0);
    claws.rotation.x = a < 0.6 ? -Math.sin(a / 0.6 * Math.PI) * 1.1 : 0;
    for (const b of bits) { const on = a < 2.2; b.m.visible = on; if (on) { b.m.position.set(54 + b.v[0] * a, 13 + b.v[1] * a - 2.6 * a * a, -4 + b.v[2] * a); b.m.rotation.set(a * 3 + b.s, a * 2, a * 4 + b.s); } }
  });
  // とさかの峰。鶏冠の坂の奥に朱の丸い山が並ぶ
  const comb = new THREE.Shape(); comb.moveTo(-0.9, -1.2); comb.lineTo(0.9, -1.2); comb.quadraticCurveTo(1.1, 0.8, 0.25, 1.2); comb.quadraticCurveTo(-0.9, 1.1, -0.9, -1.2);
  const cg = new THREE.ExtrudeGeometry(comb, { depth: 0.3, bevelEnabled: false, curveSegments: 6 });
  for (let i = 0; i < 6; i++) { const u = i / 5, m = new THREE.Mesh(cg, col(i & 1 ? '#c02f16' : SHU)); m.position.set(43 + u * 8.4, 11.3 + u * 1.3, -5.3 - smooth(0, 0.4, u) * 0.4); m.scale.set(0.95, 0.7 + Math.sin(u * Math.PI) * 0.55, 1); group.add(m); const e = new THREE.LineSegments(new THREE.EdgesGeometry(cg, 30), once('edge', () => new THREE.LineBasicMaterial({ color: '#6a1408' }))); m.add(e); }
}

function build({ anim, group, r, world }) {
  // 本体を描いた先の絵を覚える。後段で周辺のぼけと暗がりが入る前の絵が読める
  const probe = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false }));
  probe.frustumCulled = false;
  probe.onBeforeRender = (renderer, scene, camera, geo, material) => { const rt = renderer.getRenderTarget(); if (rt && camera === mainCamera && material === probe.material) uniforms.tPre.value = rt.texture; };
  group.add(probe);
  ROUTE = [[0, 2.5], [20, 2.5], [23, 2.3], [31, 0], [39, -2.8], [45, -3.8], [54, -4], [67, -4], [73, -4], [80, -2.8], [89, -4], [93, -4], [100, -2], [124, -2], [131, -6.5], [141, -7], [153, -7]];
  ground(group);

  // 市場。野菜の山と菜の葉
  scatter(group, r, -10, 19, ['daikon', 'nasu', 'kabocha', 'kinoko', 'leafy', 'leafy'], 75, 1.4, 3.2);
  for (const [x, z, w, k] of [[2, -5, 4.6, 'kabocha'], [7, -4.4, 5.2, 'leafy'], [11.5, -5.5, 4.4, 'nasu'], [-2.5, -2.5, 4, 'kinoko']]) group.add(card(k, x, 7.2, z, w));
  // 店の藍の暖簾と籠。夜明けの提灯
  const noren = tx('noren', 256, (g, s, q) => { g.fillStyle = GUNJO; g.fillRect(0, 0, s, s); kiku(g, s / 2, s / 2, 70, GOFUN, KIN); g.fillStyle = GOFUN; g.fillRect(0, 0, s, 18); for (const x of [s / 3, s * 2 / 3]) { g.clearRect(x - 3, s * 0.55, 6, s * 0.45); } silk(g, s, q, 0.12); }, false);
  const basket = tx('basket', 128, (g, s) => { g.fillStyle = '#c9984e'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 12) for (let x = (y % 24 ? 8 : 0); x < s; x += 16) { g.fillStyle = '#8a5f2a'; g.fillRect(x, y, 8, 10); } });
  const box = (c, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), col(c)); m.position.set(x, y, z); group.add(m); return m; };
  for (const [x, veg] of [[-1, 'daikon'], [5, 'kabocha'], [11, 'nasu']]) {
    for (const dx of [-2.2, 2.2]) box('#4a2a16', x + dx, 7.6, -8, 0.22, 7.2, 0.22);
    box('#6a4020', x, 11.2, -8, 5, 0.28, 0.5);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2), flat({ map: noren, alphaTest: 0.4, side: THREE.DoubleSide })); n.position.set(x, 10, -7.9); group.add(n);
    box('#8a5a2c', x, 6.2, -6.6, 4.4, 0.4, 2.2);
    for (const dx of [-1.3, 1.3]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.75, 0.7, 20, 1, true), flat({ map: basket, side: THREE.DoubleSide })); b.position.set(x + dx, 6.75, -6.4); group.add(b);
      for (let i = 0; i < 4; i++) group.add(card(veg, x + dx + (i - 1.5) * 0.35, 6.8 + (i % 2) * 0.25, -6.4 + (i % 2) * 0.4, 1.3));
    }
  }
  for (const [x, z] of [[2, -7.4], [8, -7.4], [14, -7.4]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), col(SHU)); l.position.set(x, 10.2, z); l.scale.set(0.45, 0.62, 0.45); group.add(l); box(SUMI, x, 10.85, z, 0.55, 0.14, 0.55); box(SUMI, x, 9.55, z, 0.55, 0.14, 0.55); }
  // 地面の敷き筵と、その上の青物
  const mush = tx('mushiro', 256, (g, s, q) => { g.fillStyle = '#caa35c'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 8) { g.fillStyle = y % 16 ? '#b88c46' : '#dcbc78'; g.fillRect(0, y, s, 4); } g.strokeStyle = SHU; g.lineWidth = 14; g.strokeRect(7, 7, s - 14, s - 14); silk(g, s, q, 0.1); }, false);
  for (const [x, z, veg, w] of [[2, 9.5, 'kabocha', 1.8], [9, 9, 'daikon', 2.4], [16, 8.6, 'leafy', 2], [-4, 6, 'nasu', 1.6]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.6).rotateX(-Math.PI / 2), flat({ map: mush })); m.position.set(x, GY + 0.06, z); m.rotation.y = 0.1; group.add(m);
    for (let i = 0; i < 9; i++) group.add(card(veg, x - 1.8 + (i % 3) * 1.8 + (r() - 0.5) * 0.4, GY + 0.1, z - 1 + Math.floor(i / 3) * 1, w));
  }
  // ゴールの台の前に垂らす錦
  const nishiki = tx('nishiki', 512, (g, s, q) => { g.fillStyle = SHU; g.fillRect(0, 0, s, s); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) kiku(g, 64 + x * 128, 64 + y * 128, 46, (x + y) % 2 ? GOFUN : KIN, (x + y) % 2 ? GUNJO : GOFUN); g.strokeStyle = KIN; g.lineWidth = 26; g.strokeRect(13, 13, s - 26, s - 26); silk(g, s, q, 0.12); }, false);
  for (const [x, z, ry, w] of [[152, -3.93, 0, 5.2], [148.93, -7, -Math.PI / 2, 5.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 6), flat({ map: nishiki, side: THREE.DoubleSide })); m.position.set(x, 10.1, z); m.rotation.y = ry; group.add(m); }
  // 大根の涅槃。籠にやすむ大根を野菜が囲む
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.3, 0.7, 24), col('#8a5a2c')); dais.position.set(17, 7.1, -4.6); group.add(dais);
  group.add(card('daikon', 17, 6.2, -4.6, 6.4, 6.4));
  for (const [i, k] of ['nasu', 'kabocha', 'kinoko', 'nasu', 'leafy', 'kinoko'].entries()) group.add(card(k, 14.2 + i * 1.15 + (i > 2 ? 0.6 : 0), 7.2, -3 - (i % 3) * 0.5 - Math.abs(i - 2.5) * 0.9, 1.5));
  for (const x of [15.2, 19]) group.add(card('leafy', x, 7.3, -7.4, 4.2));

  // 掛け軸の門。ここから先は絵の中
  const gate = new THREE.Group(); gate.position.set(20.6, 8, 2.5); group.add(gate);
  const scroll = tx('scroll', 256, (g, s, q) => {
    g.fillStyle = GUNJO; g.fillRect(0, 0, s, s); for (let y = 14; y < s; y += 30) for (let x = (y % 60 ? 15 : 0); x < s; x += 30) { kiku(g, x, y, 9, '#c9a54e'); }
    g.fillStyle = KIN; g.fillRect(28, 0, 6, s); g.fillRect(s - 34, 0, 6, s); g.fillStyle = '#d9c090'; g.fillRect(34, 0, s - 68, s); silk(g, s, q, 0.1);
    for (let i = 0; i < 5; i++) leaf(g, 128, 236, -Math.PI / 2 + (i - 2) * 0.4, 100, 24, ROKU, q); kiku(g, 108, 96, 40, GOFUN); kiku(g, 150, 156, 30, SHU);
  }, false);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, s < 0 ? 7.4 : 1.7), flat({ map: scroll, side: THREE.DoubleSide })); p.rotation.y = -Math.PI / 2; p.position.set(0, s < 0 ? 3.4 : 0.6, s * 3.7); gate.add(p);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, s < 0 ? 8.4 : 2.2, 10), col('#4a2a16')); post.position.set(0, s < 0 ? 3.4 : 0.8, s * 2.25); gate.add(post);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 5.6, 12), col(KIN)); top.rotation.x = Math.PI / 2; top.position.set(0, 7.6, -2.4); gate.add(top);

  // 道の脇の草花と虫、小鳥
  crowd(group, r, -8, 19, ['kusa', 'leafy', 'kikuW'], 45, 1.2, 2.4);
  crowd(group, r, 19, 62, ['kusa', 'kusa', 'kikuW', 'kikuR', 'kikuY', 'ajisai'], 260, 1.4, 3);
  crowd(group, r, 62, 96, ['kusa', 'ume', 'leafy'], 55, 1.2, 2.6);
  crowd(group, r, 96, 130, ['kusa', 'kai', 'kikuY'], 70, 1, 2.4);
  crowd(group, r, 126, 165, ['kusa', 'kikuW', 'kikuR', 'ajisai'], 90, 1.3, 2.8);
  crowd(group, r, 116, 134, ['kusa', 'kusa', 'kikuW', 'kikuY', 'ajisai'], 70, 1.3, 2.8, 4, 15);
  crowd(group, r, -4, 160, ['cho', 'tonbo'], 60, 0.9, 1.5, 3, 7, GY + 2.2);
  crowd(group, r, 10, 130, ['suzume'], 26, 1.1, 1.6, 3.5, 8);
  // 鶏の庭。菊と紫陽花の海
  scatter(group, r, 19, 61, ['kikuW', 'kikuR', 'kikuY', 'ajisai', 'leafy', 'leafy'], 120, 1.5, 3.8);
  rooster(group, anim, r);
  for (const [x, y, z, w] of [[46, 4, 4, 2], [27, 4, 7, 2], [59, 4, 1, 2.2]]) group.add(card('suzume', x, y, z, w));

  // 雪の庭
  scatter(group, r, 62, 94, ['matsu', 'matsu', 'ume', 'ume', 'leafy'], 55, 2, 5.4);
  for (const [x, y, z, w, k] of [[64, 9, -12.5, 8, 'matsu'], [72, 8.5, -11, 6.5, 'ume'], [82, 6, -10, 8.5, 'matsu'], [91, 8, -11, 6, 'ume'], [59, 6, -11, 6, 'ume']]) group.add(card(k, x, y, z, w, w, -0.2));
  // 枝の下の池と、つがいのおしどり
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), flat({ map: waves('#2f5f9a', '#dfe8ee') })); pond.position.set(80.5, GY + 0.3, -1); pond.scale.set(7.5, 1, 5); group.add(pond);
  const ducks = [card('oshidori', 79, GY + 0.3, 1.4, 2.4), card('oshidori', 82.2, GY + 0.3, 0.2, 2)]; group.add(...ducks);
  anim.push((t) => { ducks.forEach((d, i) => { d.position.x = 79 + i * 3.2 + Math.sin(t * 0.4 + i) * 1.1; d.position.y = GY + 0.3 + Math.sin(t * 2 + i * 2) * 0.05; }); });
  // 枝の下を支える太い幹と、縁の紅梅
  for (const [x, z] of [[74, -5], [87, -5.6]]) { group.add(plume([[x - 3, GY, z - 3], [x - 1, 7, z - 1], [x + 0.4, 9.5, z + 1]], (u) => 2.2 - u, tx('bark', 256, FLOOR.eda), '#c9b4a4')); }
  for (const [x, y, z, w] of [[75, 9, -5.4, 2.4], [79.5, 9, -5, 1.8], [84, 8.8, -6, 2.6]]) group.add(card('ume', x, y, z, w));
  const flakes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 6), col('#ffffff'), 260), seeds = Array.from({ length: 260 }, () => [60 + r() * 34, r() * 14, -16 + r() * 24, r() * 6]), o = new THREE.Object3D();
  flakes.userData.fx = true; flakes.frustumCulled = false; group.add(flakes); o.rotation.set(-0.6, Math.PI / 4, 0, 'YXZ');
  anim.push((t) => { seeds.forEach(([x, y, z, p], i) => { o.position.set(x + Math.sin(t * 0.8 + p) * 0.6, GY + 1 + ((y - t * 0.9 + 1000) % 14), z); o.updateMatrix(); flakes.setMatrixAt(i, o.matrix); }); flakes.instanceMatrix.needsUpdate = true; });

  // 貝と魚の浜。入り江の水と、泳ぐ魚
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(12, 34).rotateX(-Math.PI / 2), flat({ map: umi() })); sea.position.set(114, 7.0, -5); sea.material.map.repeat.set(2, 5); group.add(sea);
  anim.push((t) => { sea.material.map.offset.y = t * 0.03; });
  for (const s of [-1, 1]) { const bank = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 34), col('#c9a96a')); bank.position.set(114 + s * 6.4, 5.4, -5); if (s < 0) { bank.scale.z = 0.3; bank.position.z = -18; } group.add(bank); }
  const fishTex = (c, k) => tx('fish' + k, 256, (g) => { g.beginPath(); g.moveTo(20, 128); g.quadraticCurveTo(110, 50, 190, 118); g.lineTo(244, 80); g.lineTo(232, 130); g.lineTo(246, 180); g.lineTo(188, 140); g.quadraticCurveTo(110, 200, 20, 128); paintIt(g, c, SUMI, 4); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(84 + i * 20, 104 + j * 22 + (i & 1) * 10, 12, -1.2, 1.2); g.strokeStyle = 'rgba(255,250,230,.8)'; g.lineWidth = 2; g.stroke(); } ell(g, 52, 118, 9, 9); paintIt(g, GOFUN, SUMI, 3); ell(g, 50, 118, 4, 4); paintIt(g, SUMI, null); }, false);
  const fish = [];
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), flat({ map: fishTex([SHU, GUNJO, '#8aa0a8', KIN][i % 4], i % 4), alphaTest: 0.4, side: THREE.DoubleSide })); m.scale.setScalar(0.7 + r() * 0.6); group.add(m); fish.push({ m, x: 109.5 + r() * 9, z: r() * 30, p: r() * 6 }); }
  anim.push((t) => { for (const f of fish) { f.m.position.set(f.x + Math.sin(t + f.p) * 0.4, 7.06, -20 + ((f.z + t * 1.3) % 30)); f.m.rotation.y = Math.PI / 2 + Math.cos(t + f.p) * 0.3; } });
  for (const [x, z, k, w, c] of [[111.2, 2.6, 0, 3.6, SHU], [116.4, 1.8, 1, 3, GUNJO], [113.4, -7.2, 3, 3.4, KIN], [117.6, -5.6, 0, 2.6, SHU], [110.6, -9.4, 2, 2.8, '#8aa0a8']]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), flat({ map: fishTex(c, k), alphaTest: 0.4, side: THREE.DoubleSide })); m.position.set(x, 7.09, z); group.add(m);
    anim.push((t) => { m.position.x = x + Math.sin(t * 0.7 + z) * 0.5; m.rotation.y = Math.PI / 2 + Math.sin(t * 1.4 + x) * 0.22; });
  }
  for (const [k, x, z, w] of [['tako', 115, 4.6, 4], ['kai', 111, 6, 3], ['kai', 117.6, 7, 2.4], ['kai', 110, -5.4, 2], ['tako', 118, -9.6, 2.4]]) group.add(card(k, x, 7.05, z, w, w, -0.75));
  scatter(group, r, 94, 107, ['kai', 'kai', 'leafy', 'kikuY'], 40, 1.4, 3.4);
  scatter(group, r, 121, 126, ['kai', 'ajisai'], 14, 1.6, 2.6);
  for (const [x, y, z, w] of [[97, 7.5, -8, 4.4], [105, 6.8, -10, 5], [102, 5, 4, 2.6], [121, 6.6, -9, 3.6]]) group.add(card('kai', x, y, z, w));
  group.add(card('tako', 105.5, 6.6, 3.6, 2.4));

  // 桝目の庭。白い象と鳥や獣
  scatter(group, r, 126, 175, ['kikuW', 'kikuR', 'ajisai', 'leafy', 'leafy', 'usagi'], 95, 1.6, 3.6);
  group.add(card('ki', 134, 5, -22, 20, 20, -0.15), card('ki', 172, 6, -12, 14, 14, -0.15));
  zou3 = card('zou', 153.9, 4.6, -14.9, 13.6, 13.6, -0.3); group.add(zou3);
  const kage = new THREE.Mesh(PLANE(), artMat('zouKage')); kage.scale.set(1.12, 1.09, 1); kage.position.set(0, -0.035, -0.03); zou3.add(kage);
  const zou = zou3; anim.push((t) => { zou.position.y = zou.userData.y + Math.sin(t * 1.2) * 0.12; }); zou.userData.y = 7;
  for (const [k, x, y, z, w] of [['kujaku', 133, 8.5, -16, 6.4], ['hoo', 140, 15, -18, 6.5], ['shika', 137, 8.6, -14.4, 3.8], ['saru', 159, 8.6, -4, 2.8], ['usagi', 135, 9.2, -12.8, 1.8], ['shika', 160, 9, -4, 3.6], ['kujaku', 152, 6, 2.5, 3.6], ['suzume', 141, 9.4, -12.6, 1.4], ['oshidori', 133, 5, 0, 2.6]]) group.add(card(k, x, y, z, w));
  const d = new THREE.Vector3(1, 1.1, 1).normalize(), right = new THREE.Vector3(1, 0, -1).normalize(), up = new THREE.Vector3().crossVectors(d, right);
  if (up.y < 0) up.negate();
  for (const [k, R, U, w] of [['shika', 7.4, -2.6, 3.4], ['kujaku', -7.6, -3.6, 3.8], ['oshidori', -4.6, -5.4, 2.6], ['usagi', 5, -4.8, 2], ['saru', 12.6, -5.6, 2.6], ['hoo', 9.6, 2.2, 4.4], ['suzume', 6, 0.6, 1.5], ['suzume', 7.4, 1.5, 1.2], ['usagi', -3.4, -6.8, 1.8], ['shika', 3.6, -6.8, 2.8], ['cho', -6, 0.5, 1.6], ['cho', 6.4, -6, 1.3]]) {
    const q = new THREE.Vector3(152, 13.9, -7).addScaledVector(right, R).addScaledVector(up, U - w / 2), y = k === 'cho' || k === 'hoo' || k === 'suzume' ? 8.5 : 4.2;
    q.addScaledVector(d, (y - q.y) / d.y); group.add(card(k, q.x, q.y, q.z, w, w, -0.45));
  }
  const dais2 = new THREE.Mesh(new THREE.BoxGeometry(6.08, 9.4, 6.08), flat({ map: tx('masu-side', 512, FLOOR.masu), color: '#efdcae' })); dais2.position.set(152, 8.8, -7); group.add(dais2);
  // 象の鼻。台をつかんで持ち上げる
  const tray = world.movers.find((m) => m.skin === 'hana');
  const seg = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), col('#f1ecdd'), 34), from = new THREE.Vector3(), mid = new THREE.Vector3(), end = new THREE.Vector3(), q = new THREE.Vector3();
  seg.frustumCulled = false; group.add(seg);
  const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.07, 6, 20), col('#c4b398'), 34); ring.frustumCulled = false; group.add(ring);
  anim.push(() => {
    from.set(zou.position.x - 0.5, zou.userData.y + zou.scale.y * 0.54, zou.position.z - 0.1); end.set(tray.x, tray.y - 0.45, tray.z - 1.5); mid.set((from.x + end.x) / 2 - 1, Math.min(from.y, end.y) - 2.4, (from.z + end.z) / 2 + 1.4);
    const curve = new THREE.QuadraticBezierCurve3(from, mid, end);
    for (let i = 0; i < 34; i++) {
      const u = i / 33, k = 1.15 - u * 0.62; curve.getPoint(u, q); o.position.copy(q); o.scale.setScalar(k); o.rotation.set(0, 0, 0); o.updateMatrix(); seg.setMatrixAt(i, o.matrix);
      o.lookAt(curve.getPoint(Math.min(1, u + 0.03))); o.scale.setScalar(k * 0.99); o.updateMatrix(); ring.setMatrixAt(i, o.matrix);
    }
    seg.instanceMatrix.needsUpdate = ring.instanceMatrix.needsUpdate = true;
  });
}
// 青海波の海。濃い群青と浅い緑青のまだら
const umi = () => tx('umi', 512, (g, s, r) => {
  g.fillStyle = '#1d4f86'; g.fillRect(0, 0, s, s); blot(g, s, r, 'rgba(8,24,70,.75)', 14, 110); blot(g, s, r, 'rgba(90,190,170,.65)', 14, 100);
  for (let y = 0; y <= s + 32; y += 32) for (let x = (y / 32 & 1) * 32; x <= s + 32; x += 64) for (const [R, c] of [[30, 'rgba(12,30,80,.5)'], [24, '#eef4e8'], [17, 'rgba(150,205,215,.9)'], [10, '#eef4e8']]) { g.beginPath(); g.arc(x, y, R, Math.PI, 0); g.strokeStyle = c; g.lineWidth = 2.4; g.stroke(); }
  silk(g, s, r);
});
function waves(bg, line) {
  return tx('waves' + bg, 512, (g, s, r) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s); blot(g, s, r, 'rgba(120,190,200,.35)', 20, 80);
    for (let y = 0; y <= s + 32; y += 32) for (let x = (y / 32 & 1) * 32; x <= s + 32; x += 64) for (const R of [28, 20, 12]) { g.beginPath(); g.arc(x, y, R, Math.PI, 0); g.strokeStyle = line; g.globalAlpha = 0.55; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
    silk(g, s, r);
  });
}

/* ---- 仕掛けの絵 ---- */
function mover(m, { anim }) {
  const o = new THREE.Group();
  const follow = () => { o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); anim.push(() => o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z)); };
  const ball = (mat, x, y, z, rx, ry = rx, rz = rx) => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat); b.position.set(x, y, z); b.scale.set(rx, ry, rz); o.add(b); return b; };
  if (m.skin === 'kabu') {
    ball(flat({ map: tx('kabu', 256, (g, s, r) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#8a3a6a'); q.addColorStop(0.4, GOFUN); q.addColorStop(1, '#f6f1e2'); g.fillStyle = q; g.fillRect(0, 0, s, s); for (let i = 0; i < 60; i++) { const x = r() * s; stroke(g, 'rgba(110,70,80,.4)', 1, [x, r() * s], [x + 14, r() * s * 0.2 + s * 0.4]); } }) }), 0, m.r * 0.95, 0, m.r * 1.15, m.r);
    o.add(card('leafy', 0, m.r * 1.6, 0, 1.3)); o.position.set(m.x, m.y, m.z);
  } else if (m.skin === 'yuki') {
    ball(col('#c3cedd'), 0, m.r * 0.55, 0, m.r * 1.2, m.r); ball(col(GOFUN), -0.04, m.r * 0.8, -0.04, m.r); o.add(card('suzume', 0, m.r * 1.4, 0, 0.9)); o.position.set(m.x, m.y, m.z);
  } else if (m.skin === 'kai') {
    for (let i = 0; i < 4; i++) ball(col(i & 1 ? '#f1d3c2' : '#b9724a'), 0, 0.08 + i * 0.13, 0, m.r * (1.1 - i * 0.22), 0.13);
    o.add(card('kai', 0, m.r * 0.9, 0, 1.1)); o.position.set(m.x, m.y, m.z);
  } else if (m.skin === 'nasu' || m.skin === 'saru' || m.skin === 'usagi') {
    const w = m.skin === 'nasu' ? 1.5 : m.skin === 'saru' ? 2 : 1.4;
    if (m.skin === 'nasu') { ball(col('#3c2660'), 0, 0.42, 0, 0.42, 0.42, 0.42); o.add(card('nasu', 0, 0, 0, w)); }
    else o.add(card(m.skin, 0, 0, 0, w, w, -0.15));
    const sh = new THREE.Mesh(new THREE.CircleGeometry(m.r, 20).rotateX(-Math.PI / 2), flat({ color: '#2a1c10', transparent: true, opacity: 0.35, depthWrite: false })); sh.position.y = 0.02; sh.userData.fx = true; o.add(sh);
    if (m.type === 'bump') o.position.set(m.x, m.y, m.z); else follow();
  } else if (m.skin === 'hotate') {
    const sh = new THREE.Shape(); sh.moveTo(-0.5, -m.hd); for (let i = 0; i <= 8; i++) { const a = -Math.PI * 0.62 + i * Math.PI * 1.24 / 8; sh.quadraticCurveTo(Math.cos(a - 0.12) * m.hw * 1.5 - 0.1, Math.sin(a - 0.12) * m.hd * 1.5, Math.cos(a) * m.hw * 1.28 - 0.1, Math.sin(a) * m.hd * 1.28); } sh.lineTo(-0.5, m.hd);
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }).rotateX(Math.PI / 2), col('#c9684a')); hull.position.y = -0.06; o.add(hull);
    const face = new THREE.Mesh(new THREE.BoxGeometry(m.hw * 2, 0.05, m.hd * 2), flat({ map: tx('hotate', 256, (g, s, r) => { g.fillStyle = '#f4dcc4'; g.fillRect(0, 0, s, s); for (let i = 0; i <= 12; i++) stroke(g, '#c8785a', 6, [0, 128], [s, i * s / 12]); for (let R = 50; R < 260; R += 46) { g.beginPath(); g.arc(0, 128, R, -1.5, 1.5); g.strokeStyle = 'rgba(150,80,60,.6)'; g.lineWidth = 3; g.stroke(); } silk(g, s, r); }, false) })); face.position.y = -0.025; o.add(face);
    follow();
  } else if (m.skin === 'hana') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(m.hw * 1.2, m.hw * 0.7, 0.45, 24), col(SHU)); base.position.y = -0.23; o.add(base);
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.hw * 1.2, 32).rotateX(-Math.PI / 2), flat({ map: tx('dai', 256, (g) => { g.fillStyle = GUNJO; g.fillRect(0, 0, 256, 256); kiku(g, 128, 128, 116, GOFUN, KIN); }, false) })); top.position.y = 0.005; o.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(m.hw * 1.2, 0.07, 8, 40).rotateX(Math.PI / 2), col(KIN)); o.add(rim);
    follow();
  } else return null;
  if (m.type === 'bump') anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
}

// 道の縁は絵の中の物。市場は青物、鶏の上は鶏冠の玉、雪の庭は枝、浜は貝、庭は桝目
function rails(list) {
  const shade = tx('round', 128, (g, s, r) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#ffffff'); q.addColorStop(0.45, '#e9e2d2'); q.addColorStop(1, '#8c7a62'); g.fillStyle = q; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 11) stroke(g, 'rgba(90,60,30,.35)', 1.6, [x, 0], [x, s]); silk(g, s, r, 0.12); });
  const ball = new THREE.SphereGeometry(1, 16, 10), cube = new THREE.BoxGeometry(2, 2, 2), rod = new THREE.CylinderGeometry(1, 1, 2, 10).rotateZ(-Math.PI / 2);
  const sets = [[ball, flat({ map: shade })], [rod, flat({ map: shade })], [cube, flat({ color: '#ffffff' })]].map(([g, m]) => ({ g, m, list: [] }));
  const v = (a) => new THREE.Vector3(...a);
  for (const q of list) {
    const x = q.c[0], u = v(q.u), up = v(q.v), w = v(q.w), [a, h, d] = q.e;
    const put = (set, along, lift, side, sx, sy, sz, c) => { const M = new THREE.Matrix4().makeBasis(u.clone().multiplyScalar(sx), up.clone().multiplyScalar(sy), w.clone().multiplyScalar(sz)); M.setPosition(v(q.c).addScaledVector(u, along).addScaledVector(up, lift).addScaledVector(w, side)); sets[set].list.push([M, c]); };
    const each = (len, f) => { const n = Math.max(1, Math.round(2 * a / len)), l = 2 * a / n; for (let i = 0; i < n; i++) f(-a + (i + 0.5) * l, l, i); };
    if (x < 20.5) each(1.15, (t, l, i) => { const c = [GOFUN, GOFUN, '#5a3884', '#e0902a'][i % 4]; put(0, t, 0, 0, l * 0.52, h, d * 1.8, c); put(0, t + l * 0.43, h * 0.4, 0, l * 0.17, h * 0.75, d * 1.6, ROKU); put(0, t - l * 0.48, 0, 0, l * 0.09, h * 0.2, d * 0.5, '#8a6a3a'); });
    else if (x < 60) each(0.6, (t, l, i) => { put(0, t, 0, 0, l * 0.55, h * (i & 1 ? 1.15 : 0.9), d * 1.7, i & 1 ? '#e8502a' : '#c22a14'); put(0, t, h * 0.9, 0, 0.06, 0.06, 0.06, KIN); });
    else if (x < 95) { put(1, 0, -h * 0.25, 0, a, h * 0.65, d * 1.3, '#7a5440'); each(0.8, (t, l, i) => { put(0, t, h * 0.55, 0, l * 0.56, h * (i % 3 ? 0.5 : 0.7), d * 1.55, GOFUN); if (i % 4 === 2) put(0, t + 0.2, h * 0.5, d, 0.14, 0.14, 0.14, '#d8402a'); }); }
    else if (x < 126) each(0.62, (t, l, i) => { put(0, t, 0, 0, l * 0.56, h * 1.05, d * 1.9, [GOFUN, '#eeb09a', '#d0955a', '#9bb6d2'][i % 4]); });
    else each(0.42, (t, l, i) => { const k = i + Math.round(x); put(2, t, -h * 0.1, 0, l * 0.44, h * 0.9, d * 1.2, [GUNJO, KIN, SHU, ROKU, '#e9d9a8'][k % 5]); put(2, t, h * 0.82, 0, l * 0.22, 0.03, d * 0.65, k & 1 ? GOFUN : KIN); });
  }
  const g = new THREE.Group(), c = new THREE.Color();
  for (const s of sets) if (s.list.length) { const im = new THREE.InstancedMesh(s.g, s.m, s.list.length); s.list.forEach(([M, k], i) => { im.setMatrixAt(i, M); im.setColorAt(i, c.set(k)); }); g.add(im); }
  return g;
}
// 中間点は道の脇の菊。通ると大きく開く
function check(c, i, { anim }) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), flat({ map: tx('check', 256, (q) => kiku(q, 128, 128, 120, GOFUN, KIN), false), alphaTest: 0.4 }));
  f.position.set(c.x + 0.55, c.h + 0.03, c.z + 0.55); g.add(f);
  const f2 = f.clone(); f2.position.z = c.z + c.d - 0.55; g.add(f2);
  const lm = flat({ color: GOFUN }), line = new THREE.Mesh(new THREE.PlaneGeometry(0.1, c.d - 1.4).rotateX(-Math.PI / 2), lm); line.position.set(c.x + c.w / 2, c.h + 0.02, c.z + c.d / 2); g.add(line);
  const off = new THREE.Color(GOFUN), on = new THREE.Color(SHU);
  anim.push((t, w) => { const k = w.checkIndex >= i; lm.color.copy(k ? on : off); f.material.color.copy(k ? on : off).lerp(off, k ? 0.15 : 0); for (const m of [f, f2]) { m.scale.setScalar(k ? 1.25 : 0.8); m.rotation.y = k ? t * 0.6 : 0; } });
  return g;
}
function goal(G, { anim }) {
  const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, y = G.h;
  const lotus = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), flat({ map: tx('goal', 512, (q) => { kiku(q, 256, 256, 250, SHU, GOFUN); kiku(q, 256, 256, 140, GOFUN, KIN); }, false), alphaTest: 0.4 }));
  lotus.position.set(x, y + 0.03, z); g.add(lotus);
  const rings = [0, 1, 2].map(() => { const t = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 8, 48).rotateX(Math.PI / 2), col(KIN)); g.add(t); return t; });
  anim.push((t) => { lotus.rotation.y = t * 0.3; rings.forEach((q, i) => { const k = (t * 0.45 + i / 3) % 1; q.position.set(x, y + 0.15 + k * 2.2, z); q.scale.setScalar(1 - k * 0.75); }); });
  return g;
}

/* ---- 絹の目と、時刻の色、桝目への切り替え ---- */
const uniforms = { tPre: { value: null }, uGrade: { value: new THREE.Color(1, 1, 1) }, uMos: { value: 0 }, uBall: { value: new THREE.Vector2(0.5, 0.5) } };
const HOURS = [[0, '#e8e2fa'], [14, '#fbe9e6'], [30, '#fffaf0'], [56, '#fff8ec'], [68, '#eef4ff'], [90, '#eef4ff'], [100, '#fffcf2'], [118, '#fff6e2'], [132, '#fff4d8'], [170, '#fff0d0']];
const c1 = new THREE.Color(), P = new THREE.Vector3();
let mos = 0, seen = 0, mainCamera = null, zou3 = null;
function mood(t, w, env) {
  const x = w.ball.x;
  mainCamera = env.camera;
  if (zou3) { const tall = env.camera.aspect < 0.85, [zx, zy, zz, k] = tall ? [147.6, 9.8, -11.4, 9.9] : [153.9, 4.6, -14.9, 13.6]; zou3.position.x = zx; zou3.position.z = zz; zou3.userData.y = zy; zou3.scale.set(k, k, 1); }
  env.bloom.strength = 0; env.haze.near = 60; env.haze.far = 160; env.haze.color.set('#c9a56b');
  let i = 0; while (i < HOURS.length - 2 && x > HOURS[i + 1][0]) i++;
  uniforms.uGrade.value.set(HOURS[i][1]).lerp(c1.set(HOURS[i + 1][1]), smooth(HOURS[i][0], HOURS[i + 1][0], x));
  const want = x > 122.5 ? 1 : 0, jump = Math.abs(w.t - seen) > 1; seen = w.t;
  mos = jump ? want : Math.max(0, Math.min(1, mos + (want ? env.dt / 2.6 : -env.dt / 1.2)));
  uniforms.uMos.value = mos;
  env.camera.updateMatrixWorld(); env.ball.updateWorldMatrix(true, false); env.ball.getWorldPosition(P).project(env.camera); uniforms.uBall.value.set(P.x * 0.5 + 0.5, P.y * 0.5 + 0.5);
}
const post = {
  uniforms,
  fragmentShader: `uniform sampler2D tDiffuse, tPre; uniform vec2 px, uBall; uniform vec3 uGrade; uniform float uMos; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float sharp;
    vec3 src(vec2 p){ return sharp > .5 ? texture2D(tPre, p).rgb : texture2D(tDiffuse, p).rgb; }
    void main(){
      // ぼけと周辺の暗がりが入る前の絵が読めていれば、そちらを写す
      vec3 a = texture2D(tPre, vec2(.5)).rgb; a = mix(vec3(dot(a, vec3(.3,.59,.11))), a, 1.1); a = mix(a, a*a*(3.-2.*a), .22);
      sharp = step(distance(a, texture2D(tDiffuse, vec2(.5)).rgb), .05);
      float unit = max(1., 1. / px.y / 760.);
      vec2 q = v / px / unit;
      vec3 c = src(v);
      // 桝目。画面の左下から順に、一つずつ裏返るように切り替わる
      float S = 13.;
      vec2 id = floor(q / S), mid = (id + .5) * S * unit * px;
      float when = dot(mid, vec2(.62, .38)) * .78 + h(id) * .05;
      float k = uMos * 1.06 - when;
      float away = length((v - uBall) / px / unit);
      if (uMos > 0. && k > 0. && away > 34.) {
        // 裏返る瞬間は色まで桝目になり、落ち着くと下の絵が読める濃さへ戻る
        float fresh = 1. - smoothstep(.05, .5, k), near = smoothstep(34., 200., away);
        vec3 b = mix(src(v), src(mid), mix(.3 * near, 1., fresh));
        float L0 = dot(b, vec3(.3,.55,.15));
        b = clamp(mix(vec3(L0), b, 1.25), 0., 1.);
        vec2 f = fract(q / S);
        float inner = step(.24, f.x) * step(f.x, .76) * step(.24, f.y) * step(f.y, .76);
        float tone = h(id + 7.);
        b *= .93 + .14 * h(id + 3.);
        b = mix(b, tone < .5 ? b * .84 : 1. - (1. - b) * .66, inner * mix(.3 + .3 * near, .85, fresh));
        b = mix(b, vec3(.96,.92,.78), max(step(f.x, .09), step(f.y, .09)) * mix(.16 + .2 * near, .5, fresh));
        b = mix(b, mix(vec3(1.,.82,.3), vec3(1.,.98,.85), h(id + 11.)), 1. - smoothstep(.05, .11, k));
        b = mix(b, b * vec3(.62,.5,.4), smoothstep(.09, .12, k) * (1. - smoothstep(.14, .2, k)));
        c = mix(c, b, smoothstep(34., 60., away));
      }
      float L = dot(c, vec3(.3,.55,.15));
      c = mix(vec3(L), c, 1.08) * uGrade;
      // 絹の縦糸と横糸、しみ
      float weave = (n(q * vec2(.9, .06)) + n(q * vec2(.06, .9)) - 1.) * .07;
      c *= 1. + weave + (n(q * .012) - .5) * .08;
      c += vec3(.05,.038,.0) * smoothstep(.62, .9, n(q * .07 + 30.)) * (1. - L);
      // 掛け軸の裂の縁
      vec2 e = min(v, 1. - v) / px / unit;
      float side = e.x;
      vec3 cloth = vec3(.13,.2,.36) + .05 * step(.5, h(floor(q / 3.)));
      c = mix(c, cloth, step(side, 9.));
      c = mix(c, vec3(.83,.66,.24), step(9., side) * step(side, 12.));
      gl_FragColor = vec4(c, 1.);
    }`,
};

export default {
  ground: GY, dust: [0.04, 0.03, '#fff1c8'], skirt: (w) => (w.cell.mat === 'snow' ? 1.6 : 1.1), thick: 0.3,
  floor: Object.fromEntries(['main', 'snow', 'straw'].map((k) => [k, ['#ffffff', '#ffffff']])),
  trim: { color: '#3a2414', roughness: 1 },
  mat(name) { const k = floorOf(name); return k === 'main' ? ground4() : flat({ map: floorTex(k), vertexColors: true }); },
  side(name) { return flat({ color: SIDEC[name] || SIDEC.main, side: THREE.DoubleSide }); },
  paint(s, u, v) {
    // 道の端を濃くして、縁がわかるようにする
    const edge = Math.abs(v - 0.5) * 2, c = new THREE.Color('#ffffff');
    if (edge > 0.84) c.set(s.skin === 'tosaka' ? '#7a3a30' : s.skin === 'eda' ? '#6a5a58' : '#a8824c');
    return c;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#6a5578'); q.addColorStop(0.5, '#d9b98a'); q.addColorStop(1, '#f0d9b2'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build, rails, mover, check, goal, mood, post,
};
