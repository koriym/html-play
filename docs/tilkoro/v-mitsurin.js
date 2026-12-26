// 密林の夢の見た目。輪郭のくっきりした平らな葉を幾重にも重ね、丸い実と大きな花と月を置く
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -3;
const clamp = (v) => Math.min(1, Math.max(0, v));
const V3 = (p) => new THREE.Vector3(...p);

// 道の点 [x, y, z, 場面]。場面は 0 部屋、1 緑の午後、2 金の午後、3 雨、4 月夜
const ROUTE = [[27, 2, 23.5, 0], [23, 2, 23, 0], [20.4, 2, 22.6, 0.6], [17.8, 2.1, 22.3, 1], [15.2, 2.5, 21, 1], [11, 3, 18.7, 1], [7.4, 3.5, 15.2, 1], [7, 3.5, 13, 1], [6.5, 3.8, 11, 1.4], [6.8, 4, 9, 1.5], [7.4, 4.6, 6, 1.6], [7, 5, 2.5, 2], [1, 5.4, 2.5, 2], [-6, 5, 2.5, 2], [-8, 5, 2.6, 2], [-8, 7.5, 9, 2.6], [-8, 3.5, 14.6, 3], [-5, 3.5, 17, 3], [-4.8, 3.5, 19.6, 3], [-5.2, 3, 22.5, 3], [-6.8, 2.4, 25, 3], [-7.4, 2, 27.4, 3.4], [-7.4, 2, 29.7, 3.8], [-7.2, 2, 33.2, 4], [-4, 2, 34.6, 4], [-5.5, 2, 37.2, 4], [-9.8, 2, 36.5, 4], [-9.8, 6, 36.5, 4], [-11, 9, 36.5, 4], [-14.2, 7, 36.5, 4], [-14.2, 10, 36.5, 4]];
const seen = (x, y, z) => [0.7071 * (x - z), 0.4025 * (x + z) - 0.822 * y];
const depthOf = (x, y, z) => x + 0.98 * y + z;
// 画面の位置（右、下）と奥行きから座標を出す
const from = (sx, sy, d) => { let y = (0.4025 * d - sy) / 1.2165; if (y < GROUND) { y = GROUND; const s = (sy + 0.822 * y) / 0.4025; return [(s + sx / 0.7071) / 2, y, (s - sx / 0.7071) / 2]; } const s = d - 0.98 * y; return [(s + sx / 0.7071) / 2, y, (s - sx / 0.7071) / 2]; };
const WIDE = [[-29, 2, 30, 2], [-30, 2, 40, 2], [-21, 2, 28, 2], [-23, 2, 36, 2], [-23, 2, 44, 2], [-26, 2, 22, 2], [-25, 2, -12, 2], [-28, 2, 0, 2], [-27, 2, 9, 3], [-18, 2, -8, 2], [-22, 2, 2, 2], [-12, 2, -10, 2], [3.4, 4.3, 5.8, 2], [2.4, 5, 6, 2], [1.6, 4, 5.8, 2], [-4.6, 4, 5.4, 2], [-10, 3.5, 12, 3], [-5, 3.5, 12, 3], [-11, 3.5, 17, 3], [-3, 3.5, 17, 3], [-11, 2, 33, 4], [-5, 2, 33, 4], [-3, 2, 37, 4], [-10, 2, 39, 4], [-17, 6, 39, 4], [-18, 5, 33, 4], [-16, 4, 43, 4], [13, 3, 3, 1.5], [15, 2, 9, 1], [12, 3, -3, 2], [3, 4, -6, 2], [-5, 4, -8, 2], [-16, 3, 4, 2], [-17, 3, 13, 3], [17, 2, 14, 1], [27, 2, 14, 1], [32, 2, 18, 0.6], [-17, 10, 36, 4], [-15, 10, 33.5, 4], [-16.5, 10, 34, 4]];
const SAMPLES = [...ROUTE, ...WIDE].flatMap((a, i) => { const b = i < ROUTE.length - 1 && ROUTE[i + 1]; if (!b) return [a]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.8); return Array.from({ length: n }, (_, k) => a.map((v, j) => v + (b[j] - v) * k / n)); }).map(([x, y, z, k]) => { const [sx, sy] = seen(x, y, z); return { x, y, z, k, sx, sy, d: depthOf(x, y, z) }; });
// 画面の四角 (左右の中心, 上, 下, 半幅) に入る道の、いちばん奥の奥行き。無ければ Infinity
const roadUnder = (sx, top, bottom, hw) => { let d = Infinity; for (const p of SAMPLES) if (Math.abs(p.sx - sx) < hw + 1.3 && p.sy > top - 1.1 && p.sy < bottom + 0.9) d = Math.min(d, p.d); return d; };
const nearest = (x, y, z) => { let best = SAMPLES[0], q = 1e9; for (const p of SAMPLES) { const d = (p.x - x) ** 2 + (p.z - z) ** 2 + 0.6 * (p.y - y) ** 2; if (d < q) { q = d; best = p; } } return [best, Math.sqrt(q)]; };

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + k.charCodeAt(0)))));
// 葉の絵は白黒で描き、色は置くときに掛ける。根元は下の中央
const leafShape = (g, s, pts) => { g.beginPath(); g.moveTo(s / 2, s - 4); for (const [a, b, c, d] of pts) g.quadraticCurveTo(a * s, b * s, c * s, d * s); g.closePath(); };
const inked = (g, s, shade, edge = 9) => { const q = g.createLinearGradient(0, s, 0, 0); for (const [k, c] of shade) q.addColorStop(k, c); g.fillStyle = q; g.fill(); g.strokeStyle = '#5c5c5c'; g.lineWidth = edge; g.lineJoin = 'round'; g.stroke(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
const veins = (g, s, n, reach, top) => { line(g, '#fff', 8, s / 2, s - 4, s / 2 + 5, s / 2, s / 2, top * s); for (let i = 0; i < n; i++) { const y = s * (0.86 - i * (0.66 / n)); for (const k of [-1, 1]) line(g, 'rgba(255,255,255,.75)', 3.5, s / 2, y, s / 2 + k * reach * s * 0.5, y - s * 0.03, s / 2 + k * reach * s * (0.9 - 0.3 * i / n), y - s * 0.13); } };
const LEAF = {
  broad: () => pic('broad', 256, (g, s) => { leafShape(g, s, [[0.02, 0.8, 0.14, 0.45], [0.24, 0.16, 0.5, 0.02], [0.76, 0.16, 0.86, 0.45], [0.98, 0.8, 0.5, 0.98]]); inked(g, s, [[0, '#8a8a8a'], [0.6, '#cfcfcf'], [1, '#f6f6f6']]); veins(g, s, 6, 0.6, 0.08); }),
  blade: () => pic('blade', 256, (g, s) => { leafShape(g, s, [[0.34, 0.7, 0.36, 0.45], [0.38, 0.2, 0.56, 0.01], [0.64, 0.25, 0.64, 0.5], [0.66, 0.75, 0.5, 0.98]]); inked(g, s, [[0, '#868686'], [1, '#eeeeee']], 6); line(g, '#fff', 5, s / 2, s - 6, s * 0.48, s / 2, s * 0.55, s * 0.05); }),
  heart: () => pic('heart', 256, (g, s) => { g.beginPath(); g.moveTo(s / 2, s * 0.84); g.bezierCurveTo(s * 0.2, s * 1.02, -s * 0.06, s * 0.6, s * 0.16, s * 0.34); g.bezierCurveTo(s * 0.26, s * 0.16, s * 0.4, s * 0.14, s / 2, s * 0.02); g.bezierCurveTo(s * 0.6, s * 0.14, s * 0.74, s * 0.16, s * 0.84, s * 0.34); g.bezierCurveTo(s * 1.06, s * 0.6, s * 0.8, s * 1.02, s / 2, s * 0.84); inked(g, s, [[0, '#8c8c8c'], [1, '#ededed']]); g.globalCompositeOperation = 'destination-out'; for (const [y, k] of [[0.42, -1], [0.62, -1], [0.5, 1], [0.7, 1]]) line(g, '#000', 9, s / 2 + k * s * 0.5, s * y - s * 0.08, s / 2 + k * s * 0.3, s * y, s / 2 + k * s * 0.16, s * y + s * 0.02); g.globalCompositeOperation = 'source-over'; line(g, '#fff', 7, s / 2, s - 6, s / 2, s * 0.8, s / 2, s * 0.08); line(g, '#fff', 4, s / 2, s * 0.8, s * 0.3, s * 0.66, s * 0.14, s * 0.46); line(g, '#fff', 4, s / 2, s * 0.8, s * 0.7, s * 0.66, s * 0.86, s * 0.46); }),
  frond: () => pic('frond', 512, (g, s) => { for (let i = 0; i < 15; i++) { const t = i / 15, y = s * (0.93 - t * 0.83), L = s * (0.46 - t * 0.27); for (const k of [-1, 1]) { g.save(); g.translate(s / 2, y); g.rotate(k * (1.15 - t * 0.6)); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-s * 0.04, -L * 0.5, 0, -L); g.quadraticCurveTo(s * 0.045, -L * 0.5, 0, 0); inked(g, s, [[0, '#d8d8d8'], [1, '#a4a4a4']], 5); line(g, '#eee', 2.5, 0, -4, 3, -L / 2, 0, -L * 0.9); g.restore(); } } line(g, '#fff', 9, s / 2, s - 4, s / 2 + 8, s / 2, s / 2, s * 0.06); }),
  fan: () => pic('fan', 512, (g, s) => { for (let i = 0; i < 15; i++) { g.save(); g.translate(s / 2, s * 0.8); g.rotate((i - 7) * 0.27); const L = s * (0.78 - Math.abs(i - 7) * 0.05); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-s * 0.075, -L * 0.55, 0, -L); g.quadraticCurveTo(s * 0.075, -L * 0.55, 0, 0); inked(g, s, [[0, '#999'], [1, '#eee']], 6); line(g, '#fff', 3, 0, 0, 0, -L / 2, 0, -L * 0.86); g.restore(); } line(g, '#bbb', 16, s / 2, s - 4, s / 2, s * 0.9, s / 2, s * 0.8); }),
  flower: () => pic('flower', 512, (g, s) => { const c = s / 2; for (const [n, R, w, t, col] of [[11, 0.48, 0.13, 0, ['#ffffff', '#a8a8a8']], [9, 0.33, 0.11, 0.3, ['#e8e8e8', '#8c8c8c']]]) for (let i = 0; i < n; i++) { g.save(); g.translate(c, c); g.rotate(i / n * TAU + t); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-w * s, -R * s * 0.6, 0, -R * s); g.quadraticCurveTo(w * s, -R * s * 0.6, 0, 0); inked(g, s, [[0, col[1]], [1, col[0]]], 5); line(g, 'rgba(120,120,120,.5)', 3, 0, -20, 0, -R * s * 0.5, 0, -R * s * 0.8); g.restore(); } g.fillStyle = '#777'; g.beginPath(); g.arc(c, c, s * 0.09, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(c + Math.cos(i / 16 * TAU) * s * 0.075, c + Math.sin(i / 16 * TAU) * s * 0.075, 9, 0, TAU); g.fill(); } }),
  eyes: () => pic('eyes', 256, (g, s) => { for (const x of [0.28, 0.72]) { g.fillStyle = '#10180f'; g.beginPath(); g.ellipse(x * s, s / 2, s * 0.2, s * 0.14, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe36a'; g.beginPath(); g.ellipse(x * s, s / 2, s * 0.16, s * 0.1, 0, 0, TAU); g.fill(); g.fillStyle = '#14120c'; g.beginPath(); g.ellipse(x * s, s / 2, s * 0.035, s * 0.09, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * s - 8, s / 2 - 9, 5, 0, TAU); g.fill(); } }),
};
// 道の面の絵。どれも 4×4 マスで 1 枚
const strokes = (g, s, r, n, cols, len, wid, ang, spread) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, a = ang + (r() - 0.5) * spread, L = len * (0.5 + r()); g.strokeStyle = cols[Math.floor(r() * cols.length)]; g.lineWidth = wid * (0.6 + r() * 0.8); for (const ox of [0, -s, s]) for (const oy of [0, -s, s]) { if (Math.abs(x + ox - s / 2) > s / 2 + L || Math.abs(y + oy - s / 2) > s / 2 + L) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L); g.stroke(); } } };
const P = {
  parlor: () => pic('parlor', 1024, (g, s, r) => { for (let j = 0; j < 8; j++) { g.fillStyle = ['#b9713f', '#c98550', '#a96336', '#d0915a'][j % 4]; g.fillRect(0, j * s / 8, s, s / 8); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(80,36,14,${0.12 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; const y = (j + r()) * s / 8, x = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 80, y - 5, x + 160, y + 6, x + 260, y); g.stroke(); } g.fillStyle = '#5a2c14'; g.fillRect(0, j * s / 8, s, 5); g.fillRect((j * 397) % s, j * s / 8, 5, s / 8); } }),
  // 中央の葉脈が上下の端（リボンの中心線）に来る
  leaf: () => pic('leaf', 1024, (g, s, r) => { g.fillStyle = '#d2dca0'; g.fillRect(0, 0, s, s); strokes(g, s, r, 2600, ['rgba(120,150,60,.18)', 'rgba(250,252,190,.22)'], 26, 4, 0, 0.5); for (let i = 0; i < 8; i++) for (const k of [1, -1]) { const x = i * s / 8, y0 = k > 0 ? 0 : s; for (const ox of [0, -s]) { line(g, '#6f8f3a', 12, x + ox, y0, x + ox + 90, y0 + k * s * 0.14, x + ox + 250, y0 + k * s * 0.42); line(g, '#f4f7c4', 6, x + ox, y0, x + ox + 90, y0 + k * s * 0.14, x + ox + 250, y0 + k * s * 0.42); } } for (const y of [0, s]) { g.fillStyle = '#6f8f3a'; g.fillRect(0, y - 26, s, 52); g.fillStyle = '#fbfcd6'; g.fillRect(0, y - 17, s, 34); } }),
  stump: () => pic('stump', 1024, (g, s, r) => { g.fillStyle = '#d8a868'; g.fillRect(0, 0, s, s); for (const [cx, cy] of [[0.25, 0.25], [0.75, 0.75], [0.25, 0.75], [0.75, 0.25]]) { for (let k = 14; k > 0; k--) { g.strokeStyle = k % 3 ? 'rgba(130,80,34,.6)' : 'rgba(96,56,20,.8)'; g.lineWidth = k % 3 ? 4 : 8; g.beginPath(); for (let a = 0; a <= 40; a++) { const t = a / 40 * TAU, R = k * s * 0.018 * (1 + 0.06 * Math.sin(t * 3 + k)); g[a ? 'lineTo' : 'moveTo'](cx * s + Math.cos(t) * R, cy * s + Math.sin(t) * R); } g.stroke(); } } strokes(g, s, r, 500, ['rgba(90,110,40,.5)', 'rgba(140,160,60,.4)'], 10, 7, 1, 6); }),
  bark: () => pic('bark', 512, (g, s, r) => { g.fillStyle = '#a2774a'; g.fillRect(0, 0, s, s); strokes(g, s, r, 700, ['#6d4a2a', '#8a6238', '#caa06a', '#53361c'], 46, 6, 0, 0.16); }),
  lawn: () => pic('lawn', 1024, (g, s, r) => { g.fillStyle = '#b4b060'; g.fillRect(0, 0, s, s); for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? 'rgba(52,86,44,.35)' : 'rgba(150,120,70,.3)'; g.beginPath(); g.ellipse(r() * s, r() * s, 30 + r() * 70, 16 + r() * 36, r() * 3, 0, TAU); g.fill(); } strokes(g, s, r, 5200, ['#8f9a3c', '#e8d77e', '#b4a84a', '#f4e8a0', '#6f8a34'], 36, 5, 1.0, 0.25); }),
  sand: () => pic('sand', 1024, (g, s, r) => { g.fillStyle = '#d9d3c6'; g.fillRect(0, 0, s, s); for (let i = 0; i < 11; i++) for (const [c, w, o] of [['rgba(120,100,130,.22)', 30, 0], ['rgba(120,100,128,.12)', 56, -10], ['rgba(255,253,230,.55)', 12, 26]]) for (const dy of [-s, 0, s]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= s; x += 16) g[x ? 'lineTo' : 'moveTo'](x, dy + i * s / 11 + o + Math.sin(x / s * TAU * 2 + i * 0.6) * 30 + Math.sin(x / s * TAU * 3 + i) * 10); g.stroke(); } strokes(g, s, r, 1800, ['rgba(110,104,120,.35)', 'rgba(255,255,240,.6)'], 3, 4, 0, 6); }),
  fur: () => pic('fur', 1024, (g, s, r) => { g.fillStyle = '#d99a3e'; g.fillRect(0, 0, s, s); strokes(g, s, r, 6000, ['#b06f22', '#efbb5e', '#c8852e', '#f6d084', '#94561a'], 26, 3.5, 3.14, 0.5); }),
  // 地面。白黒の下草。色は頂点で付ける
  under: () => pic('under', 1024, (g, s, r) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, s, s); for (let i = 0; i < 520; i++) { const x = r() * s, y = r() * s, a = r() * TAU, L = 30 + r() * 80, c = Math.round(105 + r() * 150); for (const ox of [0, -s, s]) for (const oy of [0, -s, s]) { if (Math.abs(x + ox - s / 2) > s / 2 + L || Math.abs(y + oy - s / 2) > s / 2 + L) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -L * 0.34, L, 0); g.quadraticCurveTo(L * 0.5, L * 0.34, 0, 0); g.fillStyle = `rgb(${c},${c},${c})`; g.fill(); g.strokeStyle = '#4a4a4a'; g.lineWidth = 3; g.stroke(); line(g, 'rgba(255,255,255,.6)', 2, 4, 0, L / 2, -3, L * 0.9, 0); g.restore(); } } }),
  wallpaper: () => pic('wallpaper', 512, (g, s) => { g.fillStyle = '#c8605a'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 64) { g.fillStyle = '#b44a4a'; g.fillRect(x, 0, 26, s); g.fillStyle = '#e8b878'; g.fillRect(x + 30, 0, 4, s); } for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = '#f2d8a0'; const x = i * 128 + (j % 2) * 64 + 45, y = j * 64 + 20; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k / 5 * TAU) * 9, y + Math.sin(k / 5 * TAU) * 9, 6, 0, TAU); g.fill(); } } }),
};

// ───── 材質
const mat = (k, f) => () => once('mat-' + k, f);
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.7, ...o });
const M = {
  parlor: mat('parlor', () => std({ map: P.parlor(), roughness: 0.55 })),
  leaf: mat('leaf', () => std({ map: P.leaf(), side: THREE.DoubleSide })),
  stump: mat('stump', () => std({ map: P.stump(), bumpMap: P.stump(), bumpScale: 1 })),
  bark: mat('bark', () => std({ map: P.bark(), bumpMap: P.bark(), bumpScale: 2 })),
  lawn: mat('lawn', () => std({ map: P.lawn() })),
  sand: mat('sand', () => std({ map: P.sand(), bumpMap: P.sand(), bumpScale: 1.6 })),
  fur: mat('fur', () => std({ map: P.fur(), side: THREE.DoubleSide, roughness: 0.95 })),
  petal: mat('petal', () => std({ roughness: 0.6, side: THREE.DoubleSide })),
  paint: mat('paint', () => std({ roughness: 0.7 })),
  eye: mat('eye', () => new THREE.MeshBasicMaterial({ color: '#ffe36a' })),
  ground: mat('ground', () => new THREE.MeshLambertMaterial({ map: P.under(), vertexColors: true })),
  bloomEdge: mat('glowgold', () => new THREE.MeshStandardMaterial({ color: '#5a4310', emissive: lin('#ffd45a'), emissiveIntensity: 1.8 })),
};
// 葉。平らな色で、縁を切り抜く。影は受けない
const leafMat = (k) => once('leafmat-' + k, () => new THREE.MeshBasicMaterial({ map: LEAF[k](), alphaTest: 0.5, side: THREE.DoubleSide }));
const wind = { value: 0 };
// 風にそろってなびく葉
const swayMat = (k, amp) => once('sway-' + k + amp, () => { const m = leafMat(k).clone(); m.onBeforeCompile = (s) => { s.uniforms.wt = wind; s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <project_vertex>', `vec4 wp0 = instanceMatrix * vec4(transformed, 1.); float g = uv.y * uv.y * ${amp.toFixed(2)} * (1. + .6 * sin(wt * 1.1 + wp0.z * .3) + .25 * sin(wt * 3.1 + wp0.x)); wp0.x += g; wp0.z += g * .35; vec4 mvPosition = modelViewMatrix * wp0; gl_Position = projectionMatrix * mvPosition;`); }; return m; });

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => { const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3), c = new THREE.Color(); for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i))).toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); return q; };
const tint = (g, c) => paintBy(g, () => c);
const joined = (list, m, cast = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = cast; o.receiveShadow = true; return o; };
const ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const pole = (r0, r1, h, k = 10) => new THREE.CylinderGeometry(r0, r1, h, k);
const tube = (pts, r, seg = 24, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();
// 根元が原点で、先が少し手前へ反る板
const card = () => once('card', () => { const g = new THREE.PlaneGeometry(1, 1, 1, 3).translate(0, 0.5, 0), A = g.attributes.position; for (let i = 0; i < A.count; i++) A.setZ(i, 0.16 * A.getY(i) ** 2); return g; });
const Q = new THREE.Quaternion(), R = new THREE.Quaternion(), Z = V3([0, 0, 1]), X = V3([1, 0, 0]);
// 葉を 1 枚置く行列。roll は画面の中の向き、lean は手前への傾き
const facing = (p, roll, lean, w, h) => { O.position.set(...p); O.quaternion.copy(FACING).multiply(Q.setFromAxisAngle(Z, roll)).multiply(R.setFromAxisAngle(X, lean)); O.scale.set(w, h, h); O.updateMatrix(); return O.matrix.clone(); };
// 画面の区画ごとに分けて、見えない区画を描かない
const bag = new Map();
const sow = (kind, matrix, color, m) => { const e = matrix.elements, cell = [kind, m ? m.uuid : '', Math.floor(0.7071 * (e[12] - e[14]) / 13), Math.floor((0.4025 * (e[12] + e[14]) - 0.822 * e[13]) / 11)].join(); if (!bag.has(cell)) bag.set(cell, { kind, m, list: [] }); bag.get(cell).list.push([matrix, color]); };
const reap = (group) => { const c = new THREE.Color(); for (const { kind, m, list } of bag.values()) { const o = new THREE.InstancedMesh(card(), m || leafMat(kind), list.length); list.forEach(([t, col], i) => { o.setMatrixAt(i, t); o.setColorAt(i, c.set(col)); }); o.computeBoundingSphere(); o.castShadow = o.receiveShadow = false; group.add(o); } bag.clear(); };

// ───── 場面ごとの色。緑は 24 色以上
const GREENS = [
  ['#2f6a48', '#4f8c5a', '#77a95c', '#245a48', '#9cbc62'],
  ['#1f7a3c', '#3f9a3a', '#76b836', '#b4d23c', '#0f5c3e', '#2c8c64', '#5aa84e', '#155030'],
  ['#24480f', '#6a7c14', '#d89a1c', '#17361a', '#f08624', '#a8a424', '#0f2a16'],
  ['#0d2422', '#143430', '#0a181c', '#1c403a', '#102a28', '#264c40', '#0b1e22'],
  ['#12505a', '#1c6a70', '#0c3248', '#2a8a7a', '#48a888', '#123e58', '#6cbc9c', '#2a5a80'],
];
const BLOOMS = [['#f4a0b0', '#f8e0d0'], ['#f26a5a', '#f6b83c', '#fbf0e0'], ['#f6a02c', '#ee5a40', '#fde08a'], ['#e8e4f4', '#9a86d8', '#ec7a9a'], ['#f4f0ff', '#8ab0f0', '#f0a0c8']];
const zone = (k) => Math.min(4, Math.max(0, Math.round(k)));

// ───── 生きもの
const eyesList = [];
const critter = (parts, m = M.paint()) => joined(parts, m);
// 顔は正面から描いた絵を、丸い頭に正射影する。丸く見開いた目、細いひげ
const faceTex = (kind, shut) => once('face-' + kind + shut, () => canvasTex(512, (g, s) => {
  const lion = kind === 'lion', X = (v) => s / 2 + v * s / 2, Y = (v) => s / 2 - v * s / 2, L = (v) => v * s / 2;
  const soft = (x, y, w, h, col) => { g.save(); g.translate(X(x), Y(y)); g.scale(L(w), L(h)); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(0.55, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const curve = (w, col, ...p) => { g.strokeStyle = col; g.lineWidth = L(w); g.lineCap = 'round'; g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.quadraticCurveTo(X(p[2]), Y(p[3]), X(p[4]), Y(p[5])); g.stroke(); };
  const base = g.createRadialGradient(X(0), Y(0.15), 0, X(0), Y(0), L(1.05));
  for (const [k, c] of lion ? [[0, '#e6ae58'], [0.55, '#cd8c38'], [1, '#8a5018']] : [[0, '#f49a2c'], [0.55, '#d97416'], [1, '#8e400c']]) base.addColorStop(k, c);
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  const q = rng(lion ? 5 : 11); g.lineCap = 'round';
  for (let i = 0; i < 2400; i++) { const x = q() * 2 - 1, y = q() * 2 - 1, a = Math.atan2(y + 0.2, x), l = 0.035 + q() * 0.05; curve(0.008, q() < 0.5 ? 'rgba(96,46,8,.3)' : 'rgba(255,224,160,.28)', x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); }
  if (!lion) {
    for (const m of [-1, 1]) {
      soft(m * 0.36, 0.34, 0.2, 0.13, 'rgba(252,242,214,1)'); soft(m * 0.62, -0.3, 0.34, 0.3, 'rgba(250,236,204,1)');
      for (const [a, b, c, d, e, f, w] of [[0.04, 0.9, 0.2, 0.72, 0.05, 0.56, 0.06], [0.22, 0.86, 0.3, 0.66, 0.2, 0.52, 0.05], [0.4, 0.8, 0.5, 0.62, 0.62, 0.56, 0.05], [0.96, 0.3, 0.72, 0.2, 0.58, 0.22, 0.06], [0.98, 0.04, 0.76, -0.04, 0.6, 0.04, 0.06], [0.94, -0.24, 0.76, -0.2, 0.62, -0.18, 0.05], [0.84, -0.5, 0.7, -0.4, 0.58, -0.4, 0.045]]) curve(w, '#1e120a', m * a, b, m * c, d, m * e, f);
    }
    curve(0.05, '#1e120a', -0.1, 0.46, 0, 0.5, 0.1, 0.46); curve(0.045, '#1e120a', -0.07, 0.36, 0, 0.39, 0.07, 0.36);
  }
  soft(0, 0.08, 0.14, 0.42, lion ? 'rgba(240,196,118,.9)' : 'rgba(250,170,60,.8)');
  for (const m of [-1, 1]) soft(m * 0.16, -0.38, 0.23, 0.19, lion ? 'rgba(248,224,176,1)' : 'rgba(253,246,226,1)');
  soft(0, -0.62, 0.22, 0.14, 'rgba(244,222,180,1)');
  for (const m of [-1, 1]) {
    const x = m * 0.31, y = 0.14;
    soft(x, y, 0.23, 0.2, 'rgba(96,48,12,.55)');
    if (shut) { curve(0.04, '#2a1406', x - 0.14, y, x, y - 0.1, x + 0.14, y); continue; }
    g.fillStyle = '#1c0e04'; g.beginPath(); g.arc(X(x), Y(y), L(0.148), 0, TAU); g.fill();
    const iris = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), L(0.122));
    for (const [k, c] of lion ? [[0, '#f8e27a'], [0.7, '#e8b42c'], [1, '#a86a12']] : [[0, '#eef68a'], [0.7, '#c2da3c'], [1, '#6c8a18']]) iris.addColorStop(k, c);
    g.fillStyle = iris; g.beginPath(); g.arc(X(x), Y(y), L(0.122), 0, TAU); g.fill();
    g.fillStyle = '#100804'; g.beginPath(); g.arc(X(x), Y(y), L(0.056), 0, TAU); g.fill();
    g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(X(x - 0.035), Y(y + 0.042), L(0.022), 0, TAU); g.fill();
  }
  for (const m of [-1, 1]) curve(0.022, 'rgba(92,44,12,.7)', m * 0.14, 0.14, m * 0.09, -0.04, m * 0.09, -0.19);
  g.fillStyle = lion ? '#4a1e14' : '#8a2c20'; g.beginPath(); g.moveTo(X(-0.12), Y(-0.19)); g.quadraticCurveTo(X(0), Y(-0.15), X(0.12), Y(-0.19)); g.quadraticCurveTo(X(0.06), Y(-0.31), X(0), Y(-0.33)); g.quadraticCurveTo(X(-0.06), Y(-0.31), X(-0.12), Y(-0.19)); g.fill();
  curve(0.022, '#3a1808', 0, -0.32, 0, -0.38, 0, -0.45);
  for (const m of [-1, 1]) { curve(0.022, '#3a1808', 0, -0.45, m * 0.1, -0.5, m * 0.22, -0.48); for (let i = 0; i < 9; i++) { g.fillStyle = '#4a240c'; g.beginPath(); g.arc(X(m * (0.13 + (i % 3) * 0.07 + (i > 5 ? 0.03 : 0))), Y(-0.31 - Math.floor(i / 3) * 0.055), L(0.012), 0, TAU); g.fill(); } }
}));
const faceMat = (kind, shut) => once('facemat-' + kind + shut, () => { const t = faceTex(kind, shut); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: lin('#ffffff'), emissiveIntensity: 0.22, roughness: 0.92, envMapIntensity: 0.5 }); });
const faceHead = (r, kind) => {
  const geo = ball(r, 48, 36), A = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < A.count; i++) {
    const x = A.getX(i) / r, y = A.getY(i) / r, z = A.getZ(i) / r, w = Math.hypot(x, y) || 1;
    if (z >= 0) uv.setXY(i, 0.5 + x / 2, 0.5 + y / 2); else uv.setXY(i, 0.5 + x / w * 0.497, 0.5 + y / w * 0.497);
    if (z > 0) A.setZ(i, A.getZ(i) + r * 0.2 * Math.exp(-((x / 0.34) ** 2 + ((y + 0.38) / 0.26) ** 2)));
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, faceMat(kind, false));
};
const whiskers = (r) => { const list = []; for (const m of [-1, 1]) for (let i = 0; i < 4; i++) list.push(tint(tube([[m * r * 0.2, -r * (0.32 + i * 0.055), r * 1.14], [m * r * 0.75, -r * (0.27 + i * 0.1), r * 1.08], [m * r * 1.35, -r * (0.34 + i * 0.19), r * 0.8]], r * 0.0075, 14, 4), '#fff6dc')); const o = joined(list, M.paint(), false); return o; };
const tiger = () => {
  const stripe = (x, y, z) => (y < -0.14 ? '#f4e2bc' : Math.sin(x * 21 + Math.sin(y * 6 + z * 4) * 0.9) > 0.55 ? '#1c130a' : y > 0.2 ? '#cc6a10' : '#e68a22');
  const parts = [put(paintBy(ball(0.42, 40, 28), stripe).scale(1.75, 0.82, 0.86), [-0.1, 0.46, 0])];
  for (const s of [-1, 1]) for (const x of [-0.6, 0.42]) parts.push(paintBy(put(pole(0.12, 0.09, 0.36, 14), [x, 0.17, s * 0.24]), stripe), tint(put(ball(0.11, 14, 10), [x + 0.04, 0.03, s * 0.24], [0, 0, 0], [1.25, 0.6, 1]), '#e8a24a'));
  parts.push(paintBy(tube([[-0.75, 0.5, 0], [-1.15, 0.56, 0.05], [-1.3, 0.86, 0.12], [-1.12, 1.08, 0.14]], 0.075, 24, 10), stripe));
  const g = new THREE.Group(); g.add(critter(parts));
  // 顔はいつもこちらを向く
  const head = new THREE.Group(); head.rotation.order = 'YXZ'; head.position.set(0.72, 0.68, 0); head.add(faceHead(0.4, 'tiger'), whiskers(0.4));
  const ears = []; for (const s of [-1, 1]) ears.push(tint(put(ball(0.13, 16, 12), [s * 0.28, 0.31, -0.02], [0, 0, 0], [1, 1, 0.5]), '#c8660e'), tint(put(ball(0.07, 12, 10), [s * 0.28, 0.31, 0.045], [0, 0, 0], [1, 1, 0.4]), '#2a140a'));
  head.add(joined(ears, M.paint())); g.add(head); g.userData.head = head;
  return g;
};
const monkey = () => {
  const b = '#3a2014', f = '#e6b886', g = [tint(put(ball(0.26, 14, 10), [0, 0.3, 0], [0, 0, 0], [1, 1.2, 1]), b), tint(put(ball(0.21, 16, 12), [0, 0.78, 0]), b), tint(put(ball(0.15, 14, 10), [0.09, 0.75, 0.09]), f)];
  for (const s of [-1, 1]) g.push(tint(put(ball(0.075, 10, 8), [-s * 0.15, 0.86, s * 0.15]), f), tint(tube([[0, 0.45, 0], [0.2 - s * 0.14, 0.34, 0.2 + s * 0.14], [0.3, 0.5, 0.3]], 0.05, 10, 6), b));
  for (const [x, z] of [[0.21, 0.13], [0.13, 0.21]]) g.push(tint(put(ball(0.028, 8, 6), [x, 0.8, z]), '#120c08'));
  g.push(tint(tube([[-0.14, 0.14, -0.1], [-0.45, 0.05, -0.2], [-0.55, -0.4, -0.1], [-0.38, -0.55, 0]], 0.045, 20, 6), b), tint(put(ball(0.15, 14, 10), [0.34, 0.54, 0.34]), '#f68a1e'));
  return critter(g);
};
const bird = (c) => critter([tint(put(ball(0.14, 12, 9), [0, 0.14, 0], [0, 0, 0], [1.3, 1, 1]), c), tint(put(ball(0.095, 12, 9), [0.16, 0.28, 0]), c), tint(put(new THREE.ConeGeometry(0.04, 0.13, 8), [0.29, 0.27, 0], [0, 0, -Math.PI / 2]), '#f4b428'), tint(put(new THREE.ConeGeometry(0.07, 0.3, 6), [-0.25, 0.16, 0], [0, 0, 1.9]), '#1f4a9a'), ...[-1, 1].map((s) => tint(put(ball(0.022, 6, 5), [0.21, 0.31, s * 0.075]), '#100c08'))]);
const orange = (r) => { const g = [paintBy(ball(r, 20, 16), (x, y) => (y > r * 0.5 ? '#fbb23a' : y > -r * 0.3 ? '#f4861a' : '#d4600e')), tint(put(pole(0.02, 0.03, 0.1, 6), [0, r + 0.03, 0]), '#4a3414')]; for (const s of [-1, 1]) g.push(tint(put(ball(0.1, 10, 6), [s * 0.09, r + 0.03, 0], [0, 0, s * 0.3], [1.4, 0.22, 0.8]), '#2c7a30')); return critter(g); };
const potted = (s) => { const g = new THREE.Group(); g.add(critter([tint(put(pole(0.34, 0.24, 0.5, 20), [0, 0.25, 0]), '#c4623a'), tint(put(pole(0.38, 0.38, 0.1, 20), [0, 0.52, 0]), '#d87a48'), tint(put(pole(0.32, 0.32, 0.02, 20), [0, 0.57, 0]), '#3a2414')])); for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(card(), leafMat(i % 3 ? 'broad' : 'blade').clone()); l.material.color.set(['#2f8a44', '#56a83a', '#1d6a3c', '#8abc40'][i % 4]); l.position.set(0, 0.52, 0); l.quaternion.copy(FACING).multiply(Q.setFromAxisAngle(Z, (i - 4) * 0.36)).multiply(R.setFromAxisAngle(X, (i % 3) * 0.16 - 0.1)); l.scale.set(0.34, 0.62 + (i % 2) * 0.26, 0.6); g.add(l); } g.scale.setScalar(s); return g; };

const MOVER = {
  pot: (m) => { const g = potted(0.95); g.position.set(m.x, m.y, m.z); return g; },
  fruit: (m, kit) => { const o = orange(m.r); o.position.set(m.x, m.y + m.r, m.z); kit.anim.push((t, w) => { const a = w.t - m.hit; o.scale.setScalar(m.hit && a < 0.5 ? 1 + 0.25 * Math.sin(a * 26) * Math.exp(-a * 7) : 1); }); return o; },
  orange: (m, kit) => { const o = orange(m.r * 1.05); kit.anim.push(() => { o.position.set(m.px, m.py + m.r, m.pz); o.rotation.z = -(m.px - m.a[0]) / m.r; }); return o; },
  tiger: (m, kit) => {
    const g = new THREE.Group(), o = tiger(), head = o.userData.head, blades = []; o.scale.setScalar(1.85); g.add(o);
    // 草の間を分けて歩くように、手前の草を連れて動く
    for (let i = 0; i < 14; i++) { const a = i * 2.4, u = -1.9 + i * 0.29, b = new THREE.Mesh(card(), swayMat('blade', 0.9).clone()); b.material.color.set(['#1c3a30', '#3c6a48', '#789458', '#b8b468'][i % 4]); b.position.set(u * 0.707 + 0.55 + Math.sin(a) * 0.12, 0, -u * 0.707 + 0.55 + Math.cos(a) * 0.12); b.quaternion.copy(FACING).multiply(Q.setFromAxisAngle(Z, Math.sin(a * 3) * 0.3)); b.scale.set(0.3, 0.38 + (i % 5) * 0.1, 0.4); blades.push(b); g.add(b); }
    let at = m.a[0], face = 0; kit.anim.push((t, w) => { const vx = m.px - at; at = m.px; if (Math.abs(vx) > 0.002) face = vx > 0 ? 0 : Math.PI; o.rotation.y += (face - o.rotation.y) * 0.15; head.rotation.set(-0.42, Math.PI / 4 - o.rotation.y, 0); o.position.y = Math.abs(Math.sin(m.px * 3)) * 0.08; g.position.set(m.px, m.py, m.pz); }); return g;
  },
  tail: (m, kit) => { // 眠るライオンのしっぽ。踏むとはね上がる
    const g = new THREE.Group(), arm = new THREE.Group(), fur = critter([tint(tube([[0, -0.2, -1.6], [0.15, -0.3, -0.9], [0, -0.14, -0.3], [0, -0.1, 0]], 0.17, 30, 9), '#d0913a'), tint(put(ball(0.5, 20, 14), [0, -0.2, 0.1], [0, 0, 0], [1.1, 0.4, 1.5]), '#6a3c16'), tint(put(ball(0.36, 16, 12), [0, -0.1, -0.05], [0, 0, 0], [1.2, 0.3, 1.2]), '#8a5220')]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.035, 6, 48).rotateX(Math.PI / 2), M.bloomEdge()); ring.position.y = 0.02;
    arm.add(fur); g.add(arm, ring); g.position.set(m.x, m.y, m.z); kit.anim.push((t, w) => { const a = w.t - m.hit; arm.rotation.x = m.hit && a < 1.2 ? -0.9 * Math.sin(Math.min(1, a * 4) * Math.PI / 2) * Math.exp(-Math.max(0, a - 0.25) * 3) : Math.sin(t * 1.3) * 0.04; }); return g;
  },
  lotus: (m, kit) => { // 回る大きな蓮の葉。上の葉脈で回りが分かる
    const g = new THREE.Group(), disc = (r0, r1, c, y) => tint(put(new THREE.RingGeometry(r0 * m.r, r1 * m.r, 56).rotateX(-Math.PI / 2), [0, y, 0]), c);
    const parts = [disc(0.1, 0.55, '#5aa85a', 0), disc(0.55, 0.9, '#7cc46c', 0), disc(0.9, 1, '#145a48', 0.001), disc(0, 0.1, '#f4d85a', 0.01), tint(put(pole(m.r, m.r * 0.86, 0.2, 56), [0, -0.11, 0]), '#1d6a50')];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; parts.push(tint(put(new THREE.PlaneGeometry(m.r * 0.86, 0.07).rotateX(-Math.PI / 2).translate(m.r * 0.45, 0.006, 0), [0, 0, 0], [0, a, 0]), i % 4 ? '#cdeca4' : '#f68aa0')); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; for (let k = 0; k < 7; k++) parts.push(tint(put(new THREE.CircleGeometry(0.15, 10).rotateX(-Math.PI / 2).scale(1, 1, 0.45).translate(0.14, 0.012 + k * 0.001, 0), [Math.cos(a) * m.r * 0.66, 0, -Math.sin(a) * m.r * 0.66], [0, k / 7 * TAU, 0]), '#ffc4d8')); }
    g.add(critter(parts, M.petal())); const stem = critter([tint(put(pole(0.2, 0.3, m.y - GROUND, 10), [0, (GROUND - m.y) / 2 - 0.2, 0]), '#2a7a48')]);
    const o = new THREE.Group(); o.add(g, stem); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; }); return o;
  },
};

// ───── 道
const SHEET = {
  leafA: ['#8cc63e', '#2f7a2c', '#e6ee8a'], leafB: ['#57b478', '#146048', '#cdeeb0'], leafC: ['#b6c83e', '#53801e', '#f6ee96'],
};
const coarse = (s) => s;
const RIM = (v, inner, dark, light) => (v < 0.04 || v > 0.96 ? dark : v < 0.14 || v > 0.86 ? light : inner);
const sheets = {
  leaf: (s, kit) => { const [c, dark, light] = SHEET[s.skin]; return sheetMesh(s, M.leaf(), std({ color: dark, vertexColors: false, side: THREE.DoubleSide }), kit.anim, 0.12, (u, v) => RIM(v, u < 0.05 || u > 0.95 ? light : c, dark, light)); },
  lion: (s, kit) => sheetMesh(s, M.fur(), M.fur(), kit.anim, 0.7, (u, v) => (Math.abs(v - 0.5) < 0.04 ? '#c8843c' : ['#7a4616', '#a86a26', '#d8964a', '#f8c878', '#ffe8b4'][Math.min(4, Math.floor((0.5 - Math.abs(v - 0.5)) * 11))])),
  windgrass: (s, kit) => sheetMesh(s, M.lawn(), M.bark(), kit.anim, 0.3, (u, v) => RIM(v, '#f4f0c0', '#4a6a1e', '#d8d878')),
  bloom: (s, kit) => sheetMesh(s, M.petal(), std({ color: '#c8486a', vertexColors: false, side: THREE.DoubleSide }), kit.anim, 0.25, (u, v, p) => { const a = Math.atan2(p[2] - 36.5, p[0] + 14.2), r = Math.hypot(p[0] + 14.2, p[2] - 36.5) / 2.8, stripe = Math.abs(Math.sin(a * 7)); return r > 0.93 ? '#fff0f4' : r < 0.2 ? '#f6c83a' : stripe < 0.1 ? '#fbd8e0' : stripe > 0.86 ? '#e0527c' : r < 0.45 ? '#fbc0a0' : '#f694b0'; }),
};

// ───── 場面ごとの空。画面に貼り、地面の上・景色の奥に描く
const SKY = { p: { value: 0 }, bloom: { value: 0 }, t: { value: 0 }, aspect: { value: 1.6 }, far: { value: 0.999 } };
const skyMat = () => new THREE.ShaderMaterial({
  uniforms: SKY, transparent: true,
  vertexShader: 'uniform float far; varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, far, 1.0); }',
  fragmentShader: `uniform float p, bloom, t, aspect; varying vec2 v;
    vec3 hex(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
    float hill(float x, float f, float s) { return sin(x * f + s) * 0.55 + sin(x * f * 2.3 + s * 2.0) * 0.3 + abs(sin(x * f * 5.0 + s)) * 0.15; }
    float disc(vec2 c, float r) { return length((v - c) * vec2(aspect, 1.0)) - r; }
    vec3 dusk() {
      float x = v.x * aspect, h = 0.62;
      vec3 c = mix(hex(255., 214., 110.), hex(236., 112., 40.), smoothstep(h, h + 0.22, v.y));
      c = mix(c, hex(150., 46., 46.), smoothstep(h + 0.2, 1.0, v.y));
      float d = disc(vec2(0.3, 0.76), 0.085);
      c += hex(255., 190., 80.) * 0.55 * exp(-max(d, 0.0) * 9.0);
      c = mix(c, hex(255., 244., 190.), smoothstep(0.004, -0.004, d));
      c = mix(c, hex(120., 70., 34.), step(v.y, h + 0.035 * hill(x, 9.0, 1.0)));
      c = mix(c, mix(hex(20., 34., 18.), hex(62., 56., 22.), smoothstep(0.0, h, v.y)), step(v.y, h - 0.09 + 0.05 * hill(x, 6.0, 4.0)));
      return c;
    }
    vec3 silver() {
      float x = v.x * aspect, h = 0.6;
      vec3 c = mix(hex(232., 238., 236.), hex(160., 178., 188.), smoothstep(h, 1.0, v.y));
      c += 0.09 * sin((x + v.y * 0.35) * 5.0 + sin(v.y * 9.0 + t * 0.2)) * smoothstep(h, h + 0.2, v.y);
      c = mix(c, hex(124., 148., 146.), step(v.y, h + 0.05 * hill(x, 8.0, 2.0)));
      c = mix(c, mix(hex(12., 30., 30.), hex(84., 112., 104.), smoothstep(0.0, h, v.y)), step(v.y, h - 0.07 + 0.06 * hill(x, 5.0, 0.5)));
      return c;
    }
    vec3 night() {
      float x = v.x * aspect, h = 0.66 + 0.07 * bloom;
      vec3 c = mix(hex(150., 204., 214.), hex(52., 122., 180.), smoothstep(h, h + 0.16, v.y));
      c = mix(c, hex(24., 62., 128.), smoothstep(h + 0.14, 1.0, v.y));
      c = mix(c, mix(hex(70., 130., 170.), hex(10., 24., 72.), smoothstep(h, 1.0, v.y)), bloom);
      vec2 g = floor(vec2(x, v.y) * 46.0), f = fract(vec2(x, v.y) * 46.0) - 0.5;
      float n = fract(sin(dot(g, vec2(12.9, 78.2))) * 43758.5);
      c += step(0.965 - bloom * 0.04, n) * smoothstep(0.14, 0.05, length(f)) * step(h, v.y) * (0.6 + 0.4 * sin(t * 2.0 + n * 40.0));
      float d = disc(vec2(0.24, 0.84), 0.07);
      c += hex(200., 224., 255.) * (0.25 + 0.35 * bloom) * exp(-max(d, 0.0) * 7.0);
      c = mix(c, hex(255., 250., 222.), smoothstep(0.004, -0.004, d));
      c = mix(c, c * vec3(0.9, 0.86, 0.72), smoothstep(0.035, 0.02, disc(vec2(0.228, 0.855), 0.0)) * 0.5);
      c = mix(c, hex(52., 96., 140.), step(v.y, h + 0.015 + 0.045 * hill(x, 3.2, 0.3)));
      c = mix(c, hex(150., 196., 204.), step(v.y, h - 0.012));
      vec3 sand = mix(hex(160., 122., 100.), hex(214., 176., 132.), smoothstep(0.1, h, v.y));
      sand = mix(sand, hex(96., 110., 150.), bloom * 0.6);
      sand *= 0.93 + 0.07 * sin(v.y * 130.0 / (1.2 - v.y) + sin(x * 7.0) * 2.0);
      c = mix(c, sand, step(v.y, h - 0.008 + 0.008 * hill(x, 4.0, 2.0)));
      return c;
    }
    void main() {
      vec3 c = p < 3.0 ? mix(dusk(), silver(), clamp(p - 2.0, 0.0, 1.0)) : mix(silver(), night(), clamp(p - 3.0, 0.0, 1.0));
      float h = p < 3.0 ? mix(0.62, 0.6, clamp(p - 2.0, 0.0, 1.0)) : mix(0.6, 0.66 + 0.07 * bloom, clamp(p - 3.0, 0.0, 1.0));
      // 地平線の下は描かず、地面や草を残す
      float a = smoothstep(h - 0.05, h, v.y) * clamp((p - 1.2) / 0.7, 0.0, 1.0);
      if (a < 0.02) discard;
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`,
});
// 画面を縁取る、手前の暗い大きな葉
const FRAME = { colour: { value: new THREE.Color() }, show: { value: 0 } };
const frameLeaf = ([cx, cy, roll, w, h, kind, ph]) => {
  const geo = new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: LEAF[kind]() }, colour: FRAME.colour, show: FRAME.show, t: SKY.t, aspect: SKY.aspect, at: { value: new THREE.Vector2(cx, cy) }, size: { value: new THREE.Vector2(w, h) }, roll: { value: roll }, ph: { value: ph } },
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float t, aspect, roll, ph, show; uniform vec2 at, size; varying vec2 v;
      void main() { v = uv; float a = roll + 0.035 * sin(t * 0.9 + ph) * uv.y, k = min(1.0, 0.45 + aspect * 0.4);
        vec2 q = position.xy * size * k * (0.6 + 0.4 * show); q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
        vec2 o = at * (1.0 + (1.0 - show) * 0.6);
        gl_Position = vec4(o.x + q.x / aspect, o.y + q.y, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 colour; uniform float show; varying vec2 v;
      void main() { vec4 c = texture2D(map, v); if (c.a < 0.5 || show < 0.02) discard; gl_FragColor = vec4(colour * (0.35 + 1.1 * c.r), 1.0);
      #include <colorspace_fragment>
      }`,
  });
  const o = fx(new THREE.Mesh(geo, m)); o.frustumCulled = false; o.renderOrder = 900; return o;
};
const FRAMES = [
  [-1.04, 1.04, -2.2, 0.34, 0.66, 'broad', 0], [-0.82, 1.12, -2.9, 0.26, 0.5, 'heart', 1], [-1.08, 0.66, -1.5, 0.16, 0.56, 'blade', 2],
  [1.05, 1.06, 2.25, 0.42, 0.6, 'frond', 3], [0.78, 1.14, 2.95, 0.24, 0.44, 'broad', 4],
  [-1.04, -1.08, -0.55, 0.36, 0.7, 'frond', 5], [-0.86, -1.1, 0.05, 0.14, 0.46, 'blade', 6],
  [1.04, -1.1, 0.6, 0.34, 0.62, 'broad', 7], [1.1, -0.72, 1.15, 0.24, 0.52, 'heart', 8],
];
const FRAME_TONES = ['#123a1c', '#0e3018', '#1e1606', '#041012', '#031420'];
const beamMat = () => new THREE.ShaderMaterial({
  uniforms: SKY, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform float bloom, t, aspect; varying vec2 v;
    void main() { float x = (v.x - 0.5) * aspect + (v.y - 0.5) * 0.45;
      float a = exp(-pow(x / (0.1 + (1.0 - v.y) * 0.16), 2.0)) * (0.8 + 0.2 * sin(x * 60.0 + t * 0.5)) * smoothstep(0.1, 0.9, v.y);
      gl_FragColor = vec4(vec3(0.55, 0.7, 1.0), a * 0.2 * bloom); }`,
});

// 通った印のつぼみ。通ると開く
const bud = (c, i, kit) => {
  const g = new THREE.Group(), petals = [], stem = critter([tint(put(pole(0.035, 0.05, 0.6, 8), [0, 0.3, 0]), '#2a7a38')]);
  const col = ['#f2607a', '#f8a030', '#9a7ae0', '#f4e060', '#6ab0f0'][i % 5];
  for (let k = 0; k < 7; k++) { const hinge = new THREE.Group(), leaf = new THREE.Group(); const q = critter([tint(put(ball(0.2, 10, 8), [0, 0.22, 0], [0, 0, 0], [0.55, 1.3, 0.2]), col)]); leaf.add(q); hinge.add(leaf); hinge.position.y = 0.6; hinge.rotation.y = k / 7 * TAU; g.add(hinge); petals.push(leaf); }
  const heart = new THREE.Mesh(ball(0.1, 10, 8), M.bloomEdge()); heart.position.y = 0.66; g.add(stem, heart); g.position.set(c.x + 0.3, c.h, c.z + 0.3);
  let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.06; for (const p of petals) p.rotation.x = 0.12 + k * 1.15; heart.scale.setScalar(0.4 + k * 0.9); }); return g;
};

const mood = () => {
  const col = (...a) => a.map((c) => lin(c)), HAZE = col('#e8b890', '#8cc0a0', '#e8863c', '#aebcbe', '#2a5488'), SUN = col('#ffe4bc', '#fff4d0', '#ffb055', '#dce6ec', '#bcd0ff');
  const POW = [2.8, 3, 3, 1.9, 1.7], ENV = [0.6, 0.6, 0.55, 0.5, 0.36], c = new THREE.Color(); let p = 0;
  let zoom = 0;
  return (t, w, { sun, rim, haze, scene, ball: b, dt, camera }) => {
    const step = Math.min(0.1, dt || 0.016), tg = w.movers?.find((m) => m.skin === 'tiger'), x = b.position.x, y = b.position.y, z = b.position.z;
    // 虎が草の間から近づくと、ぐっと寄る
    const close = tg && x > -13.5 && x < -1.5 && z > 10 && z < 20 && y < 5 ? clamp((10.5 - Math.hypot(tg.px - x, tg.pz - z)) / 3.5) : 0;
    zoom += (close - zoom) * Math.min(1, step * 2.2);
    if (camera) { camera.fov = 30 - 9 * zoom; camera.updateProjectionMatrix(); SKY.aspect.value = camera.aspect; }
    wind.value = t; const [q] = nearest(b.position.x, b.position.y, b.position.z); p += (q.k - p) * Math.min(1, Math.max(0.03, (dt || 0.016) * 1.8)); weather.k = p;
    SKY.p.value = p; SKY.t.value = t; SKY.bloom.value += ((x < -9.5 && z > 32 && y > 3 ? 1 : 0) - SKY.bloom.value) * Math.min(1, step * 2);
    { const d = 17 + 7 * SKY.bloom.value; AT.set(x - 0.581 * d, y - 0.57 * d, z - 0.581 * d); }
    const j = Math.min(3, Math.floor(p)); FRAME.colour.value.set(FRAME_TONES[j]).lerp(c.set(FRAME_TONES[j + 1]), p - j); FRAME.show.value = clamp((p - 0.35) * 1.6);
    const i = Math.min(3, Math.floor(p)), f = p - i, at = (a) => a[i] + (a[i + 1] - a[i]) * f;
    haze.color.copy(c.copy(HAZE[i]).lerp(HAZE[i + 1], f)); sun.color.copy(c.copy(SUN[i]).lerp(SUN[i + 1], f)); sun.intensity = at(POW); if (rim) rim.intensity = 1.2; if (scene) scene.environmentIntensity = at(ENV);
  };
};
const weather = { k: 0 }, AT = new THREE.Vector3();

// ───── 景色
function build(kit) {
  const { group, anim } = kit, r = rng(23), pick = (a) => a[Math.floor(r() * a.length)];
  const add = (...o) => { group.add(...o); return o[0]; };

  const full = () => new THREE.PlaneGeometry(2, 2);
  const skyQuad = fx(new THREE.Mesh(full(), skyMat())); skyQuad.frustumCulled = false; skyQuad.renderOrder = -900; add(skyQuad);
  const far = AT.clone();
  skyQuad.onBeforeRender = (renderer, scene, camera) => { SKY.far.value = Math.min(0.99999, far.copy(AT).project(camera).z); skyQuad.material.uniformsNeedUpdate = true; };
  const beam = fx(new THREE.Mesh(full(), beamMat())); beam.frustumCulled = false; beam.renderOrder = 800; add(beam);
  for (const f of FRAMES) add(frameLeaf(f));

  // 地面。場面の色を頂点に持たせ、下草の絵を掛ける
  const ground = new THREE.PlaneGeometry(110, 110, 110, 110).rotateX(-Math.PI / 2).translate(4, GROUND - 0.05, 20), GP = ground.attributes.position, gc = new Float32Array(GP.count * 3), c = new THREE.Color();
  const SOIL = ['#4a7a40', '#4c9a48', '#8a9430', '#2e6a72', '#285868'];
  for (let i = 0; i < GP.count; i++) { const x = GP.getX(i), z = GP.getZ(i), [q, d] = nearest(x, 0, z); c.set(SOIL[zone(q.k)]).multiplyScalar(0.75 + 0.2 * Math.sin(x * 0.55 + Math.sin(z * 0.4) * 2) * Math.cos(z * 0.47) + Math.min(0.35, d * 0.04)); if (zone(q.k) === 4 && d < 5) c.lerp(lin('#8aa0b8'), 1 - d / 5); c.toArray(gc, i * 3); GP.setY(i, GP.getY(i)); ground.attributes.uv.setXY(i, x / 7, z / 7); }
  ground.setAttribute('color', new THREE.BufferAttribute(gc, 3)); const soil = new THREE.Mesh(ground, M.ground()); soil.receiveShadow = false; soil.renderOrder = -1000; add(soil);

  const inRoom = (x, z) => x > 19.6 && x < 31.5 && z > 18.8 && z < 28.5;
  // 床を突き抜ける葉は置かない
  const floors = new Map(); for (const q of kit.lv.cells.values()) floors.set(q.x + ',' + q.z, Math.min(...q.h));
  const pierces = (x, y, z, h) => [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([a, b]) => { const f = floors.get(Math.floor(x + a) + ',' + Math.floor(z + b)); return f !== undefined && y < f && y + h * 0.85 > f - 0.25; });
  // 葉の壁。画面を格子に切り、道の奥へ重ねる。道より手前に出る葉は置かない
  const sxs = SAMPLES.map((p) => p.sx), lo = Math.min(...sxs) - 12, hi = Math.max(...sxs) + 12;
  const KINDS = ['broad', 'broad', 'blade', 'frond', 'heart', 'fan'];
  for (const [step, back, scale] of [[2.3, 9, 1.5], [2.0, 4.5, 1.15], [2.2, 1.8, 0.8]]) {
    for (let sx = lo; sx < hi; sx += step) {
      const near = SAMPLES.filter((p) => Math.abs(p.sx - sx) < 4); if (!near.length) continue;
      const top = Math.min(...near.map((p) => p.sy)) - 9, bottom = Math.max(...near.map((p) => p.sy)) + 8;
      for (let sy = top; sy < bottom; sy += step) {
        const x0 = sx + (r() - 0.5) * step, y0 = sy + (r() - 0.5) * step;
        let ref = near[0], q = 1e9; for (const p of near) { const d = (p.sx - x0) ** 2 + (p.sy - y0) ** 2; if (d < q) { q = d; ref = p; } }
        if (q > 90) continue;
        const h = (1.6 + r() * 2.2) * scale, root = y0 + h * 0.5, under = roadUnder(x0, root - h, root, h * 0.34);
        let d = ref.d - back - r() * 2; if (under < Infinity) d = Math.min(d, under - back * 0.6 - 1.4);
        const p = from(x0, root, d); if (inRoom(p[0], p[2]) || depthOf(...p) > under - 1.2 || pierces(...p, h)) continue;
        const k = zone(ref.k);
        // 空を見せる場面は、道より上の葉を間引く
        if (k >= 2 && y0 < ref.sy - 0.6 && r() < (back > 6 ? 0.94 : k === 2 ? (back > 3 ? 0.5 : 0.2) : (back > 3 ? 0.7 : 0.45))) continue;
        const greens = GREENS[k], kind = pick(KINDS), n = kind === 'broad' || kind === 'blade' ? 3 : 2, col = pick(greens);
        c.set(col).multiplyScalar(back > 6 ? 0.62 : back > 3 ? 0.82 : 1);
        for (let j = 0; j < n; j++) sow(kind, facing(p, (j - (n - 1) / 2) * (0.5 + r() * 0.5) + (r() - 0.5) * 0.5, (r() - 0.5) * 0.3, h * (kind === 'blade' ? 0.7 : kind === 'fan' ? 1.1 : 0.75), h * (1 - Math.abs(j - (n - 1) / 2) * 0.12)), c.clone().multiplyScalar(1 + (j - 1) * 0.13));
        // 大きな花と橙の実
        if (step === 2.0 && r() < 0.11 && k > 0) { const fp = from(x0 + (r() - 0.5), y0 - h * 0.2, d + 0.8); if (depthOf(...fp) < under - 1.2 && under === Infinity) { const s = 0.9 + r() * 1.3, m = facing(fp, r() * TAU, 0, s, s); m.multiply(place([0, -0.5, 0])); sow('flower', m, pick(BLOOMS[k])); } }
        if (step === 2.2 && r() < 0.07 && (k === 1 || k === 2) && under === Infinity) for (let j = 0; j < 4; j++) { const o = orange(0.2 + r() * 0.08); o.position.set(...from(x0 + (r() - 0.5) * 1.1, y0 + (r() - 0.5) * 1.1, d + 1)); o.castShadow = false; add(o); }
        // 葉の間の目
        if (step === 2.0 && r() < 0.1 && k > 0) { const e = from(x0, y0, d + 1.3); if (depthOf(...e) < under - 1.2) eyesList.push({ p: e, s: 0.55 + r() * 0.4, ph: r() * 9 }); }
      }
    }
  }
  // 下草。地面から立つ細い葉
  for (let i = 0; i < 2600; i++) {
    const ref = pick(SAMPLES), x = ref.x + (r() - 0.5) * 22, z = ref.z + (r() - 0.5) * 22; if (inRoom(x, z)) continue;
    const [sx, sy] = seen(x, GROUND, z), h = 0.7 + r() * 1.5; if (depthOf(x, GROUND, z) > roadUnder(sx, sy - h, sy, 0.6) - 1 || pierces(x, GROUND, z, h)) continue;
    const [q] = nearest(x, 0, z), k = zone(q.k); if (k === 4 && r() < 0.7) continue;
    for (let j = 0; j < 3; j++) sow(k === 3 ? 'blade' : pick(['blade', 'blade', 'broad', 'frond']), facing([x, GROUND, z], (j - 1) * 0.55 + (r() - 0.5) * 0.3, 0, h * 0.55, h * (j === 1 ? 1 : 0.75)), pick(GREENS[k]), k === 3 ? swayMat('blade', 0.7) : null);
  }
  // 雨の草原のまわりの草。みな同じ向きになびく
  for (let i = 0; i < 700; i++) {
    const x = -20 + r() * 25, z = 8 + r() * 24; if (x > -13.3 && x < -1.7 && z > 9.7 && z < 20.3) continue;
    const y = -0.4 + r() * 2, [sx, sy] = seen(x, y, z); if (depthOf(x, y, z) > roadUnder(sx, sy - 1.8, sy, 0.6) - 1 || pierces(x, y, z, 2)) continue;
    sow('blade', facing([x, y, z], (r() - 0.5) * 0.3, 0, 0.55, 1.1 + r() * 1.2), pick(['#2c4438', '#4c6450', '#1c3430', '#102420', '#788460']), swayMat('blade', 0.9));
  }
  // 道のそばの大きな花と、葉の間の目
  const front = (ref, dx, dy, back) => { const under = roadUnder(ref.sx + dx, ref.sy + dy - 0.8, ref.sy + dy + 0.8, 0.8), d = Math.min(ref.d - back, under - 1.3), p = from(ref.sx + dx, ref.sy + dy, d); return inRoom(p[0], p[2]) || pierces(...p, 0.6) ? null : p; };
  for (let i = 0, n = 0; i < 900 && n < 120; i++) {
    const ref = pick(SAMPLES), k = zone(ref.k); if (k === 0) continue;
    const p = front(ref, (r() - 0.5) * 17, (r() - 0.5) * 11, 1.6 + r()); if (!p) continue; n++;
    if (i % 3 === 0) { const sz = 0.8 + r() * (k === 4 ? 1.5 : 1.0), m = facing(p, r() * TAU, 0, sz, sz); m.multiply(place([0, -0.5, 0])); sow('flower', m, pick(BLOOMS[k])); if (i % 6 === 0) for (let j = -1; j < 2; j += 2) sow('broad', facing([p[0] - 0.1, p[1] - 0.2, p[2] - 0.1], Math.PI + j * 0.8, 0, sz * 0.6, sz), pick(GREENS[k])); }
    else if (k === 4 || i % 2) eyesList.push({ p, s: 0.6 + r() * 0.45, ph: r() * 9 });
  }
  // 草原の短い草。風で同じ向きになびく
  for (let i = 0; i < 420; i++) { const x = -12.7 + r() * 10.4, z = 10.3 + r() * 9.4; if (Math.abs(z - 17.4) < 0.8) continue; for (let j = 0; j < 2; j++) sow('blade', facing([x, 3.48, z], (j - 0.5) * 0.3, 0, 0.16, 0.28 + r() * 0.26), pick(['#c8d458', '#fbf4a4', '#a8c048', '#e4e070']), swayMat('blade', 0.9)); }
  // 床の外へ続く地面。草地は丘、月の砂は起伏のある砂丘にして、板の縁を消す
  const land = (x0, x1, z0, z1, rect, height, tone, material) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.round((x1 - x0) * 2), Math.round((z1 - z0) * 2)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), A = g.attributes.position, col = new Float32Array(A.count * 3);
    for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i), dx = Math.max(rect[0] - x, 0, x - rect[1]), dz = Math.max(rect[2] - z, 0, z - rect[3]), y = height(x, z, Math.hypot(dx, dz)); A.setY(i, Math.max(GROUND - 0.3, y)); g.attributes.uv.setXY(i, x / 4, z / 4); c.set(tone(x, z, y, Math.hypot(dx, dz))).toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, material); o.receiveShadow = true; return add(o);
  };
  const hill = (x, z, d) => (d === 0 ? 3.1 : d < 0.55 ? 3.525 : 3.45 - d * 0.95 - d * d * 0.05 + Math.min(1, d) * 0.22 * Math.sin(x * 1.7 + z) * Math.cos(z * 1.3));
  land(-19, 3, 5, 25, [-12.6, -2.4, 10.4, 19.6], hill, (x, z, y, d) => new THREE.Color('#8a9a50').lerp(new THREE.Color('#10282a'), clamp(d / 3.5)).multiplyScalar(0.85 + 0.2 * Math.sin(x * 2.1) * Math.sin(z * 1.6)), std({ map: P.lawn() }));
  const wave = (x, z) => Math.sin(x * 0.55 + z * 0.3 + Math.sin(z * 0.41) * 1.8);
  const dune = (x, z, d) => (d === 0 ? 1.55 : d < 0.55 && z > 32 ? 2.025 : 1.97 + Math.min(1, d / 2.5) * wave(x, z) * (x < -17 ? 0.75 : 0.28) - (z < 32 ? Math.min(1, (32 - z) * 1.5) * 0.3 + (32 - z) * 0.55 : 0) - (x > -2 || z > 44 ? d * 0.16 : 0) - (x < -22 ? (-22 - x) * 0.8 : 0));
  land(-29, 6, 27, 56, [-16.6, -2.4, 32.4, 43.6], dune, (x, z, y, d) => new THREE.Color('#f6d29a').lerp(new THREE.Color('#9a7a86'), clamp(-wave(x + 0.9, z) * 0.6) * clamp(d / 2)), std({ map: P.sand(), bumpMap: P.sand(), bumpScale: 1.6 }));
  const pebbles = []; for (let i = 0; i < 130; i++) { const x = -20 + r() * 22, z = 32.2 + r() * 14, inside = x > -17 && x < -2 && z < 44; if (inside && Math.min(x + 17, -2 - x, z - 32, 44 - z) > 2) continue; pebbles.push(tint(put(ball(0.04 + r() * 0.08, 8, 6), [x, inside ? 2.02 : Math.max(dune(x, z, 1), 1.2), z], [0, r() * 6, 0], [1.3, 0.6, 1]), pick(['#f4f0e0', '#b8b0c8', '#8a90a8', '#f0d8c0']))); } add(joined(pebbles, M.paint()));
  // 縁の草むらと大きな葉。奥は高く、手前は玉を隠さない低さに
  const clump = (x, y, z, h, cols, n = 7, kinds = ['blade'], amp = 0.5) => { for (let j = 0; j < n; j++) { const k = pick(kinds); sow(k, facing([x + (r() - 0.5) * 0.35, y, z + (r() - 0.5) * 0.35], (j - (n - 1) / 2) * 0.22 + (r() - 0.5) * 0.25, (r() - 0.5) * 0.3, h * (k === 'blade' ? 0.28 : 0.6), h * (0.7 + r() * 0.4)), pick(cols), swayMat(k, amp)); } };
  const WET = ['#1c4438', '#3c6c48', '#5c8a50', '#8aa458', '#b4b868'], DRY = ['#1e4a48', '#2e6a5a', '#587a50', '#a89a60', '#c8b470'];
  for (let t = 0; t <= 10; t += 0.55) { // 草地の西(奥)と東(手前)
    clump(-13.1 - r() * 0.3, 3.42, 10 + t, 1.2 + r() * 0.8, WET); if (t % 1.65 < 0.5) clump(-13.9, 2.6, 10 + t, 2 + r(), ['#0c201e', '#143430', '#1c403a'], 4, ['broad', 'heart', 'frond'], 0.2);
    clump(-1.85 + r() * 0.3, 3.3, 10 + t, 0.45 + r() * 0.3, WET); clump(-1.2, 2.6, 10 + t + 0.3, 0.8, ['#0c201e', '#143430', '#3c6c48'], 5);
  }
  for (let t = 0; t <= 11; t += 0.6) { // 北(奥)と南(手前)
    if (t > 1.5 && t < 9.5) clump(-13 + t, 3.42, 9.9 - r() * 0.3, 0.7 + r() * 0.5, WET); else clump(-13 + t, 3.42, 10.05, 1.3 + r() * 0.6, WET);
    const x = -13 + t; if (x < -7.2 || x > -2.6) { clump(x, 3.35, 20.1 + r() * 0.2, 0.5 + r() * 0.35, WET); clump(x, 2.4, 21, 0.9, ['#0c201e', '#1c403a', '#3c6c48'], 4, ['broad', 'frond', 'blade'], 0.3); }
  }
  for (let i = 0; i < 260; i++) { const x = -18 + r() * 20, z = 6 + r() * 18, d = Math.hypot(Math.max(-13 - x, 0, x + 2), Math.max(10 - z, 0, z - 20)); if (d < 0.4 || d > 4 || (z > 19.5 && x > -7.6 && x < -2.4)) continue; const [sx, sy] = seen(x, hill(x, z, d), z); if (depthOf(x, hill(x, z, d), z) > roadUnder(sx, sy - 1.2, sy, 0.5) - 1) continue; clump(x, hill(x, z, d) - 0.1, z, 0.6 + r() * 0.8, WET, 4); }
  // 月の砂の縁
  for (let t = 0; t <= 12; t += 0.75) { clump(-17.1 - r() * 0.3, 1.9, 32 + t, 0.9 + r() * 0.9, DRY); if (t % 2.25 < 0.7) clump(-17.8, 1.5, 32 + t + 0.3, 1.8 + r() * 0.9, ['#08202c', '#0e3440', '#1c5458'], 5, ['broad', 'frond', 'heart', 'fan'], 0.15); clump(-1.8 + r() * 0.3, 1.9, 32 + t, 0.3 + r() * 0.35, DRY, 5); if (t % 1.5 < 0.7) clump(-1.1, 1.4, 32 + t, 1 + r() * 0.4, ['#08202c', '#0e3440', '#2e6a5a'], 4, ['broad', 'frond', 'blade'], 0.15); }
  for (let t = 0; t <= 15; t += 0.8) { const x = -17 + t; if (x < -9.4 || x > -5) clump(x, 1.8, 31.8 - r() * 0.3, 0.7 + r() * 0.6, DRY); clump(x, 1.85, 44.15 + r() * 0.3, 0.4 + r() * 0.3, DRY, 5); }
  // 床の縁の線は、少し内側に生えた低い草で切る
  for (const [x0, x1, z0, z1, y, cols] of [[-13, -2, 10, 20, 3.45, WET], [-17, -2, 32, 44, 1.93, DRY]]) {
    const tuft = (x, z) => { if (z === z1 - 0.2 && z1 === 20 && x > -7.2 && x < -2.6) return; clump(x + (r() - 0.5) * 0.3, y, z + (r() - 0.5) * 0.3, 0.28 + r() * 0.38, cols, 5); };
    for (let x = x0 + 0.3; x < x1; x += 0.42) { tuft(x, z0 + 0.2); tuft(x, z1 - 0.2); }
    for (let z = z0 + 0.3; z < z1; z += 0.42) { tuft(x0 + 0.2, z); tuft(x1 - 0.2, z); }
  }
  // 草地の水たまり。空の銀色が映り、雨の輪が広がる
  const puddles = [[-11.3, 12.4, 1.2], [-4.3, 11.8, 0.95], [-9.6, 18.8, 0.8], [-3.6, 15.6, 0.7], [-10.6, 15.6, 0.6]], rings = [];
  puddles.forEach(([x, z, s], i) => {
    const shape = (k, y, color, opacity) => { const g = new THREE.CircleGeometry(s * k, 40).rotateX(-Math.PI / 2), A = g.attributes.position; for (let j = 1; j < A.count; j++) { const a = Math.atan2(A.getZ(j), A.getX(j)), f = 1 + 0.18 * Math.sin(a * 3 + i) + 0.1 * Math.sin(a * 5 + i * 2); A.setX(j, A.getX(j) * f * 1.25); A.setZ(j, A.getZ(j) * f * 0.8); } const o = fx(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }))); o.position.set(x, y, z); add(o); };
    shape(1.12, 3.506, '#26443a', 0.7); shape(1, 3.51, '#b8d0d8', 0.9); shape(0.62, 3.514, '#eef6f6', 0.75);
    for (let j = 0; j < 2; j++) { const o = fx(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }))); add(o); rings.push({ o, x, z, s, ph: i * 0.37 + j * 0.5 }); }
  });
  anim.push((t) => { for (const q of rings) { const k = (t * 0.9 + q.ph) % 1, a = Math.floor(t * 0.9 + q.ph) * 2.4 + q.ph * 7; q.o.position.set(q.x + Math.cos(a) * q.s * 0.45, 3.518, q.z + Math.sin(a) * q.s * 0.3); q.o.scale.setScalar(0.08 + k * q.s * 0.45); q.o.material.opacity = 0.9 * (1 - k) * (weather.k > 2.3 ? 1 : 0); } });
  // 砂の上の葉の影と株、笛の方から花へ向かうライオンの足あと(広い砂が一色の板に見えないように)
  for (let i = 0; i < 46; i++) { const x = -16.6 + r() * 14, z = 32.4 + r() * 11.2, edge = Math.min(x + 17, -2 - x, z - 32, 44 - z); if (edge > 1.6 && r() < 0.7) continue; const h = 0.35 + r() * 0.5; for (let j = 0; j < 4; j++) sow('blade', facing([x, 2.0, z], (j - 1.5) * 0.5 + (r() - 0.5) * 0.3, 0, h * 0.35, h * (1.2 - Math.abs(j - 1.5) * 0.25)), pick(['#2e6a66', '#3e8476', '#6a9a70', '#a8b470'])); }
  const prints = [];
  for (let i = 0; i < 13; i++) { const x = -3.4 - i * 0.82, z = 42.2 - i * 0.34 + (i % 2 ? 0.34 : -0.34), pad = (dx, dz, rad) => tint(put(ball(rad, 10, 6), [x + dx, 2.0, z + dz], [0, 0, 0], [1, 0.12, 1]), '#9a6a48'); prints.push(pad(0, 0, 0.19), pad(-0.24, -0.15, 0.075), pad(-0.29, 0.02, 0.075), pad(-0.24, 0.19, 0.075)); }
  add(joined(prints, M.paint()));

  // 部屋。奥の壁、額の中の小さなライオン、窓、鉢植えはだんだん大きく
  const paper = P.wallpaper().clone(); paper.repeat.set(3, 1.6); paper.needsUpdate = true;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), std({ map: paper, vertexColors: false })); wall.position.set(26.4, 4.5, 19.3); wall.receiveShadow = true; add(wall);
  const floorTex = P.parlor().clone(); floorTex.repeat.set(3, 2.4); floorTex.needsUpdate = true;
  const boards = new THREE.Mesh(new THREE.PlaneGeometry(11, 9).rotateX(-Math.PI / 2), std({ map: floorTex, color: '#b09080', vertexColors: false })); boards.position.set(26, 1.6, 23.8); boards.receiveShadow = true; add(boards);
  // 床板の縁は、外から伸びてきた葉で隠す
  for (let i = 0; i < 70; i++) { const t = r() * 24, p = t < 11 ? [20.5 + t, 1.0, 28.3 + r() * 0.5] : t < 20 ? [31.5 + r() * 0.5, 1.0, 19.3 + t - 11] : [20.5 - r() * 0.4, 0.6, 26.2 + (t - 20) * 0.5], h = 1.0 + r() * 0.9, kind = pick(['broad', 'frond', 'fan', 'heart']), col = pick(GREENS[1]); if (pierces(...p, h)) continue; for (let j = 0; j < 3; j++) sow(kind, facing(p, (j - 1) * 0.8 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.3, h * 0.7, h * (j === 1 ? 1 : 0.75)), col); }
  const deco = [tint(put(new THREE.BoxGeometry(9, 0.3, 0.16), [26.4, 2.15, 19.4]), '#f2e0c0'), tint(put(new THREE.BoxGeometry(2.2, 1.7, 0.12), [24, 4.3, 19.36]), '#e8b83a'), tint(put(new THREE.BoxGeometry(1.9, 1.4, 0.14), [24, 4.3, 19.37]), '#2a5a5a'), tint(put(ball(0.3), [24.25, 4.1, 19.45], [0, 0, 0], [1.6, 0.8, 0.2]), '#e0a040'), tint(put(ball(0.3), [23.65, 4.3, 19.46], [0, 0, 0], [1, 1, 0.2]), '#8a4a18'), tint(put(ball(0.19), [23.65, 4.3, 19.53], [0, 0, 0], [1, 1, 0.2]), '#eab458'), tint(put(ball(0.09), [24.55, 4.75, 19.45]), '#fff4c8')];
  deco.push(tint(put(new THREE.BoxGeometry(2.4, 2.6, 0.1), [27.6, 4.4, 19.34]), '#fbf0da'), tint(put(new THREE.BoxGeometry(2.0, 2.2, 0.12), [27.6, 4.4, 19.35]), '#8ad0e8'), tint(put(new THREE.BoxGeometry(0.1, 2.2, 0.16), [27.6, 4.4, 19.36]), '#fbf0da'), tint(put(new THREE.BoxGeometry(2.0, 0.1, 0.16), [27.6, 4.4, 19.36]), '#fbf0da'));
  add(joined(deco, M.paint(), false));
  for (const [x, z, s] of [[28.9, 20.4, 1.1], [28.9, 23, 0.9], [22.4, 19.9, 1.5], [21, 19.6, 2.1], [19.2, 19, 3], [19.6, 27, 1.6], [21.6, 27.2, 1.1], [28.7, 27.3, 1]]) { const o = potted(s); o.position.set(x, 1.6, z); add(o); }
  // 茂みへの門。最初の鉢から伸びた葉が頭上で重なる
  for (let i = 0; i < 9; i++) { const s = [19.6 - i * 0.1, 2 + i * 0.1, 19.2]; const o = new THREE.Mesh(card(), leafMat(i % 2 ? 'heart' : 'broad').clone()); o.material.color.set(GREENS[1][i % 8]); o.position.set(...s); o.quaternion.copy(FACING).multiply(Q.setFromAxisAngle(Z, -1.3 + i * 0.33)); o.scale.set(1.8, 2.6 + (i % 3) * 0.5, 2); add(o); }

  // 実の枝。道の下を太い枝が支え、実が下がる
  const limbs = [];
  for (const pts of [[[6.5, 2.2, 13], [6.3, 3.2, 11], [6.8, 3.4, 9], [7.5, 4, 6], [7.2, 4.3, 3]], [[7, 3.3, 10], [9.6, 2.6, 8.5], [11, 3.4, 7]], [[7.4, 4, 6], [3.6, 2.8, 7.4], [2.4, 3.4, 9]], [[6.6, 3, 9], [6, -3, 8]]]) limbs.push(tint(tube(pts, 0.34, 30, 9), '#7a5230'));
  add(joined(limbs, M.paint()));
  for (const [x, y, z] of [[9.8, 2.2, 8.6], [11, 3, 7], [10.4, 2.9, 7.6], [3.4, 2.3, 7.5], [2.4, 3, 9], [9.4, 4.4, 10.6], [4.4, 4.2, 6.6], [9.6, 4.8, 5]]) { const o = orange(0.36); o.position.set(x, y, z); add(o, ); add(joined([tint(tube([[x, y + 0.3, z], [x - 0.1, y + 0.8, z], [x - 0.4, y + 1, z - 0.2]], 0.035, 8, 5), '#5a3a1c')], M.paint(), false)); }
  const ape = monkey(); ape.position.set(10.9, 3.75, 7); ape.scale.setScalar(1.25); add(ape); anim.push((t) => { ape.rotation.y = Math.sin(t * 0.8) * 0.4; });
  for (const [x, y, z, col] of [[8.9, 5.1, 3.9, '#e23a3a'], [4.1, 4.6, 11.8, '#2a7ae0']]) { const o = bird(col); o.position.set(x, y, z); add(o); anim.push((t) => { o.position.y = y + Math.max(0, Math.sin(t * 2.3 + x)) * 0.14; }); }

  // 眠るライオン。顔は道の手前に垂れ、月夜に薄目を開ける
  const lion = new THREE.Group(), gold = '#d89a44', parts = [];
  // たてがみは、梳いたような細い房を二重に
  for (const [n, len, rad, z, cols] of [[64, 1.15, 0.92, -0.42, ['#6e3810', '#8a4a16', '#a05c1c']], [56, 0.8, 0.8, -0.14, ['#a8641e', '#c48430', '#8e5018']]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, l = len * (0.85 + r() * 0.3); parts.push(tint(put(new THREE.ConeGeometry(0.085, l, 7), [Math.cos(a) * (rad + l * 0.1), Math.sin(a) * (rad + l * 0.1) - 0.04, z], [0, 0, a - Math.PI / 2 + (r() - 0.5) * 0.16]), cols[i % 3])); }
  parts.push(tint(put(ball(1.08, 32, 24), [0, 0, -0.45], [0, 0, 0], [1, 1, 0.5]), '#8a4c16'));
  for (const s of [-1, 1]) parts.push(tint(put(ball(0.19, 18, 14), [s * 0.56, 0.64, 0.06], [0, 0, 0], [1, 1, 0.5]), gold), tint(put(ball(0.1, 14, 10), [s * 0.56, 0.64, 0.15], [0, 0, 0], [1, 1, 0.4]), '#6a3014'));
  lion.add(critter(parts)); const head = faceHead(0.8, 'lion'); head.scale.set(0.98, 1.06, 0.8); const wh = whiskers(0.8); wh.scale.copy(head.scale); lion.add(head, wh);
  lion.quaternion.copy(FACING).multiply(Q.setFromAxisAngle(Z, 0.14)); lion.position.set(2.5, 3.5, 6.3); lion.scale.setScalar(1.65); add(lion);
  // 遠いうちは目を閉じ、玉が来ると丸く見開く
  let awake = false; const lionAwake = () => awake;
  anim.push((t, w) => { awake = weather.k > 3.5 || Math.hypot(w.ball.x - 1, w.ball.z - 3) < 8; head.material = faceMat('lion', !awake); lion.position.y = 3.5 + Math.sin(t * 1.5) * 0.05; });
  const haunch = []; for (const [x, z, w] of [[-4.6, 3.9, 1.5], [-4.4, 0.9, 1.4], [2.9, 1, 1.1]]) haunch.push(paintBy(put(ball(1, 22, 16), [x, 3.7, z], [0, 0, 0], [w, w * 0.82, 0.9]), (a, y) => (y > 4.45 ? '#f0bc62' : y > 3.6 ? '#dc9a3e' : '#b87424')));
  for (let i = 0; i < 16; i++) { const x = 3.2 - i * 0.55; haunch.push(tint(put(ball(0.34, 10, 8), [x, 4.35 + Math.sin(Math.PI * i / 15) * 0.4, 4.98], [0, 0, 0.5], [0.55, 1.7, 0.35]), i % 2 ? '#c07c28' : '#e8ac50')); }
  haunch.push(tint(tube([[-5.6, 3.6, 4.4], [-7, 3, 5], [-7.4, 3.6, 6.2], [-6.4, 4.2, 6.6]], 0.16, 30, 8), '#d0913a'), tint(put(ball(0.34, 14, 10), [-6.3, 4.25, 6.6], [0, 0, 0], [1.3, 1, 1]), '#7a4418'));
  add(joined(haunch, M.paint()));
  const paws = []; for (const [x, z] of [[1.6, 5.4], [-4.6, 5.2]]) paws.push(tint(put(ball(0.6, 18, 12), [x, 3.9, z - 0.3], [0, 0, 0], [1.1, 0.6, 1.3]), gold), ...[-1, 0, 1].map((k) => tint(put(ball(0.19, 10, 8), [x + k * 0.34, 3.82, z + 0.4]), '#f2c474'))); add(joined(paws, M.paint()));
  const rider = bird('#f4f0e0'); rider.position.set(2.2, 5.2, 6.5); rider.scale.setScalar(0.9); add(rider);
  // Z の寝息
  const zz = P.parlor() && once('zz', () => canvasTex(128, (g, s) => { g.font = `bold ${s * 0.8}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6da'; g.strokeStyle = '#5a3a14'; g.lineWidth = 6; g.strokeText('Z', s / 2, s / 2); g.fillText('Z', s / 2, s / 2); }));
  const zs = [0, 1, 2].map(() => fx(add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: zz, transparent: true, depthWrite: false })))));
  anim.push((t) => zs.forEach((o, i) => { const k = (t * 0.28 + i / 3) % 1; o.quaternion.copy(FACING); o.position.set(1.2 - k * 0.7, 5 + k * 2.2, 7); o.scale.setScalar(0.25 + k * 0.45); o.material.opacity = Math.sin(k * Math.PI) * (lionAwake() ? 0 : 1); }));

  reap(group);

  // 塔のような切り株の根と蔓
  const trunks = [];
  for (const [x, z, h, rr] of [[7, 14, 3.4, 1.7], [7, 2, 4.9, 1.8], [-8, 2.5, 4.9, 1.6]]) { trunks.push(tint(put(pole(rr, rr * 1.35, h - GROUND, 14), [x, (h + GROUND) / 2 - 0.3, z]), '#6a4426')); for (let k = 0; k < 4; k++) trunks.push(tint(tube([[x + Math.cos(k * 1.6) * rr, h - 1, z + Math.sin(k * 1.6) * rr], [x + Math.cos(k * 1.6 + 0.8) * rr * 1.5, (h + GROUND) / 2, z + Math.sin(k * 1.6 + 0.8) * rr * 1.5], [x + Math.cos(k * 1.6 + 1.4) * rr * 2, GROUND, z + Math.sin(k * 1.6 + 1.4) * rr * 2]], 0.2, 20, 7), '#8a5e34')); }
  add(joined(trunks, M.paint(), false));

  // 虎の草むらの手前の草（虎が半分隠れて横切る奥の草）
  // 月の砂(月は空に描く)
  const tiny = potted(0.55); tiny.position.set(-10.6, 2, 38.6); add(tiny);
  // 砂に置き忘れた如雨露
  add(joined([tint(put(pole(0.3, 0.34, 0.5, 16), [-3, 2.25, 39.2]), '#3a9a8a'), tint(tube([[-2.7, 2.2, 39.2], [-2.3, 2.45, 39.2], [-2.05, 2.7, 39.2]], 0.06, 10, 7), '#3a9a8a'), tint(put(new THREE.TorusGeometry(0.24, 0.045, 8, 20, Math.PI), [-3.05, 2.5, 39.2]), '#2a7a70')], M.paint()));

  // 笛を吹く猿と、昇る音符
  const piper = monkey(); piper.position.set(-12.6, 2.9, 33.2); piper.scale.setScalar(1.3); add(piper);
  add(joined([tint(put(pole(0.035, 0.05, 0.85, 8), [-12.05, 3.75, 33.75], [0, -Math.PI / 4, Math.PI / 2]), '#f4d060'), tint(put(pole(0.7, 0.9, 2.9 - GROUND, 12), [-12.6, (2.9 + GROUND) / 2, 33.2]), '#3a2a48')], M.paint()));
  const noteTex = once('note', () => canvasTex(128, (g, s) => { g.fillStyle = '#fff2b0'; g.beginPath(); g.ellipse(s * 0.38, s * 0.74, s * 0.2, s * 0.15, -0.4, 0, TAU); g.fill(); g.fillRect(s * 0.53, s * 0.16, s * 0.08, s * 0.58); g.beginPath(); g.moveTo(s * 0.57, s * 0.16); g.quadraticCurveTo(s * 0.92, s * 0.3, s * 0.8, s * 0.56); g.quadraticCurveTo(s * 0.8, s * 0.34, s * 0.57, s * 0.32); g.fill(); }));
  const notes = Array.from({ length: 16 }, () => fx(add(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: noteTex, transparent: true, depthWrite: false })))));
  anim.push((t) => notes.forEach((o, i) => { const k = (t * 0.22 + i / 16) % 1, a = k * 9 + i; o.quaternion.copy(FACING); o.position.set(-9.8 + Math.cos(a) * 1.3, 2.3 + k * 8, 36.5 + Math.sin(a) * 1.3); o.material.opacity = Math.sin(k * Math.PI); }));

  // 大きな花。奥の花びらは立ち、手前は垂れる
  const cx = -14.2, cz = 36.5, petals = [];
  const petal = (a, len, lift, col, y) => { const g = new THREE.PlaneGeometry(1, 1, 6, 8).translate(0, 0.5, 0), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const u = A.getX(i), v = A.getY(i), w = Math.sin((v * 0.76 + 0.22) * Math.PI) * 1.7; A.setXYZ(i, u * w, lift * v * v * len - u * u * 0.5, -(2.55 + v * len)); } g.computeVertexNormals(); return paintBy(put(g, [cx, y, cz], [0, a, 0]), (x, yy, z) => { const d = Math.hypot(x - cx, z - cz) - 2.55; return d > len * 0.8 ? '#fff0f2' : d > len * 0.35 ? col : '#e2487a'; }); };
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, ox = -Math.sin(a), oz = -Math.cos(a), back = -(ox + oz) / 1.414; petals.push(petal(a, 2.7 + (i % 2) * 0.5, back > 0.2 ? 0.55 : -0.25, i % 2 ? '#f47aa4' : '#fbacc4', back > 0.2 ? 7.6 : 7.35)); }
  petals.push(tint(put(pole(2.4, 0.5, 3, 24), [cx, 5.4, cz]), '#2f8a4c'), tint(put(pole(0.4, 0.6, 5.5 - GROUND, 12), [cx, (5.5 + GROUND) / 2 - 0.4, cz]), '#1f6a3c'));
  add(joined(petals, M.petal(), false));

  // 目。近づくとまばたきし、月夜にはみな開く
  // 砂の上に目だけが浮いて見えないようにする
  for (let i = eyesList.length - 1; i >= 0; i--) { const [x, , z] = eyesList[i].p; if (x > -17 && x < -2 && z > 32 && z < 44) eyesList.splice(i, 1); }
  const eyeGeo = new THREE.PlaneGeometry(1, 1), eyes = new THREE.InstancedMesh(eyeGeo, new THREE.MeshBasicMaterial({ map: LEAF.eyes(), alphaTest: 0.5 }), eyesList.length); eyes.frustumCulled = false; add(eyes);
  // 雨
  const rain = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.02, 0.75), new THREE.MeshBasicMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.55, depthWrite: false }), 420)); rain.frustumCulled = false; add(rain);
  const drops = Array.from({ length: 420 }, () => [(r() - 0.5) * 20, r() * 11, (r() - 0.5) * 20]);
  const centre = V3([0, 0, 0]);
  anim.push((t, w) => {
    const b = w.ball; centre.set(b.x, b.y, b.z);
    const night = clamp((weather.k - 3.4) * 2.5);
    eyesList.forEach((e, i) => {
      const near = Math.hypot(e.p[0] - b.x, e.p[2] - b.z) < 7.5, c0 = (t * (near ? 1.4 : 0.35) + e.ph) % 2, blink = c0 < 0.12 || (near && c0 > 0.24 && c0 < 0.34);
      const shown = night > 0.5 || near || Math.sin(t * 0.3 + e.ph * 3) > 0.3;
      O.position.set(...e.p); O.quaternion.copy(FACING); const s = shown ? e.s * (night > 0.5 ? 1.35 : 1) : 0; O.scale.set(s, blink ? s * 0.08 : s, s); O.updateMatrix(); eyes.setMatrixAt(i, O.matrix);
    });
    eyes.instanceMatrix.needsUpdate = true;
    const wet = clamp(1 - Math.abs(weather.k - 3) * 2.2);
    rain.visible = wet > 0.05;
    if (rain.visible) { drops.forEach((d, i) => { const y = ((d[1] - t * 13) % 11 + 11) % 11; O.position.set(b.x + d[0] + y * 0.22, b.y - 3 + y, b.z + d[2]); O.quaternion.copy(FACING).multiply(Q.setFromAxisAngle(Z, -0.3)); O.scale.set(1, wet, 1); O.updateMatrix(); rain.setMatrixAt(i, O.matrix); }); rain.instanceMatrix.needsUpdate = true; }
  });
}

export default {
  ground: GROUND, dust: [0.12, 0.5, '#fff0b0'],
  floor: { main: ['#ffffff', '#f0e8da'], parlor: ['#ffffff', '#f0e4d4'], tower: ['#ffffff', '#f4ead8'], vine: ['#ffffff', '#f0e6d8'], lawn: ['#fffbe0', '#eee8c4'], bed: ['#f6d29a', '#f0ca90'] },
  trim: { color: '#1c2a14', roughness: 0.6 },
  mat: (n) => ({ main: M.parlor, parlor: M.parlor, tower: M.stump, vine: M.bark, lawn: M.lawn, bed: M.sand, petal: M.petal, nest: M.fur, leaf: M.leaf }[n] || M.bark)(),
  side: (k) => once('side-' + k, () => std({ color: { parlor: '#7a3c22', lawn: '#5a6a24', bed: '#7a7898' }[k] || '#5a3c22', vertexColors: false, side: THREE.DoubleSide, map: P.bark() })),
  sheet: (s, kit) => (s.skin?.startsWith('leaf') ? sheets.leaf : sheets[s.skin])?.(s, kit),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  float: () => new THREE.Group(),
  check: bud,
  goal(G, kit) { // 花の芯。金のしべの輪
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 8, 60).rotateX(Math.PI / 2), M.bloomEdge()); ring.position.set(x, G.h + 0.2, z); g.add(ring);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, stick = critter([tint(tube([[0, 0, 0], [Math.cos(a) * 0.1, 0.5, Math.sin(a) * 0.1], [Math.cos(a) * 0.35, 0.8, Math.sin(a) * 0.35]], 0.025, 8, 5), '#f8e070')]), tip = new THREE.Mesh(ball(0.07, 8, 6), M.bloomEdge()); tip.position.set(Math.cos(a) * 0.35, 0.8, Math.sin(a) * 0.35); const s = new THREE.Group(); s.add(stick, tip); s.position.set(x + Math.cos(a) * 0.92, G.h + 0.1, z + Math.sin(a) * 0.92); g.add(s); }
    kit.anim.push((t) => { ring.scale.setScalar(1 + 0.05 * Math.sin(t * 2.4)); }); return g;
  },
  rails(list) { // 蔓の手すりと小さな葉
    const vine = [], leaves = [];
    for (const q of list) {
      const [qx, qy, qz] = q.c; if ((qx > -13.6 && qx < -1.4 && qz > 9.4 && qz < 20.6 && qy < 4.4) || (qx > -17.6 && qx < -1.4 && qz > 31.4 && qz < 44.6 && qy < 3)) continue;
      const B = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(2, Math.round(L * 2.5));
      const wave = Array.from({ length: n + 1 }, (_, i) => [-L / 2 + i * L / n, h - 0.08 + Math.sin(i * 1.9) * 0.05, Math.cos(i * 1.9) * 0.04]);
      vine.push(tint(tube(wave, 0.055, n * 2, 6), '#6a4a22').applyMatrix4(B));
      for (let i = 0; i <= n; i += 2) vine.push(tint(put(pole(0.04, 0.055, h * 2, 6), wave[i].map((v, j) => (j === 1 ? 0 : v))), '#7a5a2a').applyMatrix4(B));
      for (let i = 1; i < n; i += 2) leaves.push(tint(put(ball(0.13, 8, 5), wave[i], [0.4, i, 0.5], [1.5, 0.22, 0.75]), i % 4 === 1 ? '#3c9a3c' : '#8ac43c').applyMatrix4(B));
    }
    const g = new THREE.Group(); if (vine.length) g.add(joined(vine, M.paint())); if (leaves.length) g.add(joined(leaves, M.paint())); return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#9ac8c0'], [0.4, '#cfe0b0'], [0.6, '#e8d8a0'], [1, '#1f4a40']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  mood: mood(),
  build,
};
