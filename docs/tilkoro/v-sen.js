// 「線のさんぽ」の見た目。にじんだ水彩と、玉の少し先で伸びていく墨の線
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng, lin } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, INK = '#1d1712';
const smooth = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(w * 7 + h * 3 + draw.toString().length)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ───── 筆の道具
// 水彩: 少しずつ形をずらして薄く何度も重ねると、縁に色がたまって見える
function wash(g, r, pts, color, a = 0.22, spread = 6) {
  g.fillStyle = color;
  for (let k = 0; k < 6; k++) {
    g.globalAlpha = a * (0.6 + r() * 0.6); g.beginPath();
    pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + (r() - 0.5) * spread * 2, y + (r() - 0.5) * spread * 2));
    g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
}
const blob = (x, y, rx, ry, n = 14) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * rx, y + Math.sin(i / n * TAU) * ry]);
const rect = (x, y, w, h) => [[x, y], [x + w / 2, y - 2], [x + w, y], [x + w + 2, y + h / 2], [x + w, y + h], [x + w / 2, y + h + 2], [x, y + h], [x - 2, y + h / 2]];
// 油の転写のような、かすれた黒い線
function ink(g, r, pts, w = 5, color = INK, close = false) {
  const P = close ? [...pts, pts[0]] : pts;
  g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    g.lineWidth = w * (k ? 0.45 : 1); g.globalAlpha = k ? 0.5 : 0.95; g.beginPath();
    P.forEach(([x, y], i) => {
      if (!i) return g.moveTo(x, y);
      const [a, b] = P[i - 1], n = Math.max(1, Math.hypot(x - a, y - b) / 14 | 0);
      for (let s = 1; s <= n; s++) g.lineTo(a + (x - a) * s / n + (r() - 0.5) * w * 0.45, b + (y - b) * s / n + (r() - 0.5) * w * 0.45);
    });
    g.stroke();
  }
  g.fillStyle = color;
  for (let i = 0; i < P.length * 9; i++) { const j = (r() * (P.length - 1)) | 0, t = r(); g.globalAlpha = r() * 0.3; g.beginPath(); g.arc(P[j][0] + (P[j + 1][0] - P[j][0]) * t + (r() - 0.5) * w * 4, P[j][1] + (P[j + 1][1] - P[j][1]) * t + (r() - 0.5) * w * 4, r() * w * 0.3, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}
const grain = (g, r, W, H, n, col = '90,70,40') => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? col : '255,252,240'},${r() * 0.16})`; g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5); } };

// ───── 紙の模様
// 床の紙。下地はほぼ白にして、色は頂点色にまかせる
const paperTex = tex(256, 256, (g, W, H, r) => { g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) wash(g, r, blob(r() * W, r() * H, 20 + r() * 40, 16 + r() * 30), ['#e9d3a4', '#d9c9b0', '#f0d8c0', '#cfd8d0'][i % 4], 0.07, 8); grain(g, r, W, H, 2600); });
paperTex.wrapS = paperTex.wrapT = THREE.RepeatWrapping;

// 下に広がる大きな紙。昼・夜・夕の 3 枚
const GS = 26;
const groundTex = (base, cols, a, lines, extra) => { const t = tex(1024, 1024, (g, W, H, r) => {
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    if (r() < 0.25) continue;
    const x = i * 114 + r() * 26, y = j * 114 + r() * 26, w = 66 + r() * 52, h = 60 + r() * 56, c = cols[(r() * cols.length) | 0];
    for (const [ox, oy] of [[0, 0], [-W, 0], [0, -H]]) wash(g, rng(i * 31 + j * 7 + 1), rect(x + ox, y + oy, w, h), c, a, 7);
  }
  for (let i = 0; i < lines; i++) { let x = r() * W, y = r() * H; const P = [[x, y]]; let d = r() * TAU; for (let k = 0; k < 7; k++) { d += (r() - 0.5) * 2; x += Math.cos(d) * 30; y += Math.sin(d) * 30; P.push([x, y]); } ink(g, r, P, 2.5, extra || 'rgba(60,45,30,.5)'); }
  grain(g, r, W, H, 9000);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// 昼の紙: 場所ごとに主役の色を変える。濃い所・薄い所・水の溜まった縁を大きく
const DAY = [
  { paper: '#f1eee2', cols: ['#3f6fb0', '#6fa0c8', '#2f4f8a', '#8fb8c0', '#e9c25a'], motif: 'sun' },       // 始まり: 白い紙に青
  { paper: '#e3dcb4', cols: ['#5f8a45', '#3f7866', '#c98a45', '#a8a03e', '#f3ecc8'], motif: 'tree' },      // 山: 緑と土
  { paper: '#f2c878', cols: ['#d9432f', '#e8783a', '#f2c43a', '#a8336a', '#ffe9a8'], motif: 'wave' },      // 魚: 赤と黄の夕日
  { paper: '#d3e2c2', cols: ['#4f9c80', '#8cbc72', '#3f8f9b', '#d98ca4', '#f4f6dc'], motif: 'note' },      // 小鳥の機械: 薄緑
];
const dayTex = (th, seed) => { const t = tex(1024, 1024, (g, W, H) => {
  const r = rng(seed);
  g.fillStyle = th.paper; g.fillRect(0, 0, W, H);
  const wrap = (f) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
  for (let i = 0; i < 15; i++) {
    const x = r() * W, y = r() * H, a = 70 + r() * (i < 5 ? 210 : 90), b = a * (0.45 + r() * 0.5), c = th.cols[i % th.cols.length], al = [0.34, 0.1, 0.2][i % 3], pts = blob(x, y, a, b, 18).map(([px, py]) => [px + (r() - 0.5) * 50, py + (r() - 0.5) * 40]);
    wrap(() => { wash(g, rng(i + seed), pts, c, al * 0.55, 16); g.strokeStyle = c; g.lineJoin = 'round'; for (const [lw, ga] of [[16, 0.1], [5, 0.34]]) { g.lineWidth = lw; g.globalAlpha = ga * (i % 3 === 1 ? 0.6 : 1); g.beginPath(); pts.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px, py)); g.closePath(); g.stroke(); } g.globalAlpha = 1; });
  }
  const C = 'rgba(52,36,24,.62)';
  const M = {
    sun: (x, y, R, w) => { ink(g, r, blob(x, y, R * 0.55, R * 0.55, 14), w, C, true); for (let n = 0; n < 11; n++) { const a = n / 11 * TAU; ink(g, r, [[x + Math.cos(a) * R * 0.75, y + Math.sin(a) * R * 0.75], [x + Math.cos(a) * R * 1.25, y + Math.sin(a) * R * 1.25]], w, C); } },
    tree: (x, y, R, w) => { ink(g, r, [[x, y + R * 1.3], [x, y - R * 1.1]], w * 1.2, C); for (let n = 0; n < 3; n++) ink(g, r, [[x - R * 0.8, y - R * 0.8 + n * R * 0.6], [x, y - R * 0.3 + n * R * 0.6], [x + R * 0.8, y - R * 0.8 + n * R * 0.6]], w, C); },
    wave: (x, y, R, w) => { for (let n = 0; n < 3; n++) ink(g, r, Array.from({ length: 17 }, (_, i) => [x - R * 1.4 + i * R * 0.18, y + n * R * 0.45 + Math.sin(i * 0.9) * R * 0.22]), w, C); },
    note: (x, y, R, w) => { ink(g, r, blob(x - R * 0.4, y + R * 0.5, R * 0.34, R * 0.26, 9), w, C, true); ink(g, r, [[x - R * 0.06, y + R * 0.5], [x, y - R], [x + R * 0.8, y - R * 0.6]], w, C); },
  }[th.motif];
  M(250 + r() * 80, 260, 92, 6); M(760, 700 + r() * 80, 70, 5); for (let i = 0; i < 7; i++) M(60 + r() * 900, 60 + r() * 900, 14 + r() * 8, 2.6);
  for (let i = 0; i < 4; i++) { const x = 90 + r() * 800, y = 90 + r() * 800, P = [[x, y]]; let d = r() * TAU; for (let n = 0; n < 9; n++) { d += (r() - 0.5) * 1.8; P.push([P[n][0] + Math.cos(d) * 34, P[n][1] + Math.sin(d) * 34]); } wrap(() => ink(g, rng(seed + i), P, 3, C)); }
  grain(g, r, W, H, 12000);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// 玉から見た画面上の位置 (sx 右, sy 上) と高さから、世界の位置を決める
function under(ax, ay, az, sx, sy, y) { const q = (0.82 * (y - ay) - sy) / 0.4, d = sx / 0.707; return [ax + (q + d) / 2, y, az + (q - d) / 2]; }

// 奥の、線だけの町と山。2 層
function lineScape(G) {
  const draw = (kind, col, lw) => (g, W, H, r) => {
    const fill = (pts) => { g.fillStyle = 'rgba(252,246,228,.55)'; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); ink(g, r, pts, lw, col); };
    if (kind) { let x = 8; while (x < W - 60) { const w = 44 + r() * 60, h = H * (0.3 + r() * 0.45), top = H - h, roof = r(); fill(roof < 0.35 ? [[x, H - 4], [x, top], [x + w / 2, top - 34], [x + w, top], [x + w, H - 4]] : roof < 0.6 ? [[x, H - 4], [x, top], ...Array.from({ length: 7 }, (_, i) => [x + w / 2 - Math.cos(i / 6 * Math.PI) * w / 2, top - Math.sin(i / 6 * Math.PI) * 30]), [x + w, H - 4]] : [[x, H - 4], [x, top], [x + w, top], [x + w, H - 4]]); ink(g, r, rect(x + w * 0.35, top + 18, w * 0.28, 16), lw * 0.7, col, true); x += w + 4; } }
    else { let x = 6; while (x < W - 90) { const w = 130 + r() * 130, h = H * (0.35 + r() * 0.5), e = Math.min(x + w, W - 6); fill([[x, H - 4], [(x + e) / 2 - 10, H - h], [e, H - 4]]); for (let i = 1; i < 3; i++) ink(g, r, [[(x + e) / 2 - 10 - i * 22, H - h + i * 30], [(x + e) / 2 - 2 + i * 14, H - h + i * 36]], lw * 0.7, col); x += w * 0.66; } }
  };
  const near = [0, 1].map((k) => card(9, 3.6, 60, draw(k, 'rgba(38,26,20,.85)', 6))), far = [0, 1].map((k) => card(8, 3, 60, draw(k, 'rgba(70,60,80,.5)', 5)));
  const Z = [[42.5, 16, 34, 1], [44.5, 16.3, 20, 0], [35, 14.8, 5.5, 1], [22, 14.6, 5.5, 0]];
  Z.forEach(([x, y, z, k], n) => {
    for (const [c, sx, sy, dy, sc] of [[near[k], n % 2 ? 7 : -7, 3.6, -4.5, 1], [far[1 - k], n % 2 ? -5 : 5, 8, -6, 1.1], [far[k], n % 2 ? 9 : -10, 6.5, -5.5, 0.9]]) {
      const m = c.clone(); m.scale.setScalar(sc); put(G, m, ...under(x, y, z, sx, sy, y + dy));
    }
  });
}

// 水彩の切り抜き。カメラの向きに立てて置く
function card(w, h, pw, draw, o = {}) {
  const W = Math.round(w * pw), H = Math.round(h * pw);
  const m = new THREE.MeshBasicMaterial({ map: tex(W, H, draw), transparent: true, depthWrite: false, fog: o.fog !== false });
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(geo, m); mesh.userData.fx = true;
  mesh.rotation.order = 'YXZ'; mesh.rotation.set(o.flat ? -Math.PI / 2 : -0.42, Math.PI / 4, 0);
  return mesh;
}
const put = (g, m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
const SQ = ['#d9573f', '#e8913a', '#e9b93e', '#7c9e57', '#3f8f9b', '#3f66a8', '#8a5f9e', '#d97f8c'];

// ───── 道にそって伸びる墨の線
const U = { uDraw: { value: 3 } };
let line = [], at = 0, pen = null;
function lineMat(color, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({ uCol: { value: lin(color) } }, U), transparent: false,
    vertexShader: 'attribute float s; varying float vS; void main(){ vS = s; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uCol; uniform float uDraw; varying float vS; void main(){ if (vS > uDraw) discard; gl_FragColor = vec4(uCol, 1.);\n#include <colorspace_fragment>\n }`,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, ...o,
  });
}
// 点の列 [x,y,z,s] から、幅のある平たい線を作る
function strip(P, width, seed, lift = 0.035) {
  const r = rng(seed), pos = [], s = [], idx = [];
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[2] - a[2]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const w = width * (0.75 + r() * 0.5) / 2, j = (r() - 0.5) * width * 0.35;
    pos.push(p[0] - dz * (w + j), p[1] + lift, p[2] + dx * (w + j), p[0] + dz * (w - j), p[1] + lift, p[2] - dx * (w - j));
    s.push(p[3], p[3]);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1));
  return g;
}
// 細かく刻み直して、長さ s を付ける
function sample(P, s0, step = 0.22) {
  const out = []; let s = s0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(d / step));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n, s + d * k / n]);
    s += d;
  }
  return out;
}
function buildLine(lv, group) {
  const sh = (name) => lv.sheets.find((q) => q.skin === name);
  const row = (q, j) => Array.from({ length: q.nu + 1 }, (_, i) => q.pts[j * (q.nu + 1) + i]);
  const mid = (name) => row(sh(name), sh(name).nv / 2);
  const runs = [
    [[44.5, 16, 42.3], ...mid('line'), ...mid('mountain'), [44.5, 15, 7], [44, 15, 5.8], ...mid('fish'), [22, 14.6, 5.5], ...mid('chute'), [1, 7, 22], [-1.9, 7, 22]],
    [[-12.2, 7, 22], [-15.3, 7, 22.8], [-15.5, 7, 25.2]],
    [[-15.5, 13.6, 28.3], [-15.5, 13.6, 35], [-15.5, 12.8, 42], [-15.5, 12.8, 44.6]],
  ];
  line = []; let s = 0; const geos = [];
  runs.forEach((run, n) => { const P = sample(run, s); s = P[P.length - 1][3] + 2; line.push(...P); geos.push(strip(P, 0.2, 11 + n)); });
  // 道の縁も同じ筆で引く。中の線より少し先まで見える
  for (const q of lv.sheets) {
    if (!q.skin) continue;
    const c = row(q, q.nv / 2), near = c.map((p) => line.reduce((best, l) => { const d = (l[0] - p[0]) ** 2 + (l[2] - p[2]) ** 2 + (l[1] - p[1]) ** 2; return d < best[0] ? [d, l[3]] : best; }, [1e9, 0])[1]);
    for (const j of [0, q.nv]) geos.push(strip(row(q, j).map((p, i) => [p[0], p[1], p[2], near[i] - 3]), 0.1, 40 + j + q.nu, 0.02));
  }
  const mesh = new THREE.Mesh(mergeGeometries(geos), lineMat('#17110d')); mesh.frustumCulled = false; group.add(mesh);
  pen = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: '#17110d' })); group.add(pen);
}

// ───── 道の紙(曲面)
const skinDraw = {
  line: (g, W, H, r) => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) wash(g, r, rect(i * W / 8 + 14, 20 + r() * 40, W / 8 - 22, H - 80), ['#f2cf6b', '#a9cbc4', '#eaa58a', '#c7c48e'][i % 4], 0.09, 8); },
  mountain: (g, W, H, r) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, W, H); for (let i = 0; i < 7; i++) { const x = i * W / 7; wash(g, r, [[x, H], [x + W / 14, 24], [x + W / 7, H]], ['#5d93a8', '#7c9e57', '#c98a45', '#8a7fb0'][i % 4], 0.14, 6); ink(g, r, [[x + 10, H - 20], [x + W / 14, 34], [x + W / 7 - 10, H - 20]], 3, 'rgba(50,35,25,.55)'); } },
  // 尾(左)から頭(右)へ。うろこを手描きの弧で並べる
  fish: (g, W, H, r) => {
    g.fillStyle = '#f7d9a0'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) wash(g, r, blob(r() * W, r() * H, 50 + r() * 80, 26 + r() * 40), ['#e8783a', '#d9573f', '#e9b93e', '#3f8f9b'][i % 4], 0.16, 10);
    for (let i = 3; i < 17; i++) for (let j = 0; j < 7; j++) { const x = i * 46 + (j % 2) * 23, y = 20 + j * 36; ink(g, r, Array.from({ length: 7 }, (_, k) => [x - Math.sin(k / 6 * Math.PI) * 22, y - 17 + k * 34 / 6]), 3.4, 'rgba(70,35,20,.65)'); }
    ink(g, r, [[W * 0.81, 12], [W * 0.77, H * 0.3], [W * 0.765, H * 0.62], [W * 0.8, H - 12]], 7);
    ink(g, r, [[W - 8, H * 0.52], [W * 0.95, H * 0.62], [W * 0.91, H * 0.63]], 6);
  },
  chute: (g, W, H, r) => { const q = g.createLinearGradient(0, 0, W, 0); ['#fbf4e2', '#f0c878', '#c96a6e', '#5a4a92', '#232a58'].forEach((c, i) => q.addColorStop(i / 4, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let i = 0; i < 24; i++) wash(g, r, rect(i * W / 24, r() * H * 0.6, W / 26, 50 + r() * 100), SQ[i % 8], 0.11, 8); for (let i = 0; i < 16; i++) ink(g, r, [[i * W / 16 + 10, 40], [i * W / 16 + 44, H / 2], [i * W / 16 + 10, H - 40]], 4, i > 10 ? 'rgba(255,240,200,.7)' : 'rgba(40,25,20,.6)'); },
};
function sheetRoad(s, kit) {
  const W = s.nu + 1, P = [], uv = [], idx = [], side = [], sidx = [];
  s.pts.forEach((p, n) => { P.push(...p); uv.push((n % W) / s.nu, 1 - Math.floor(n / W) / s.nv); });
  for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  if (g.attributes.normal.array[1] < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
  const map = tex(1024, 256, skinDraw[s.skin] || skinDraw.line), group = new THREE.Group();
  const top = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.16 }));
  top.receiveShadow = true; group.add(top);
  // 厚紙の切り口
  for (const j of [0, s.nv]) for (let i = 0; i < s.nu; i++) {
    const a = s.pts[j * W + i], b = s.pts[j * W + i + 1], n = side.length / 3;
    side.push(...a, ...b, a[0], a[1] - 0.28, a[2], b[0], b[1] - 0.28, b[2]); sidx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  const sg = new THREE.BufferGeometry(); sg.setIndex(sidx); sg.setAttribute('position', new THREE.Float32BufferAttribute(side, 3)); sg.computeVertexNormals();
  group.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: '#b89c70', side: THREE.DoubleSide })));
  return group;
}

// ───── 飾り
function mountains(G) {
  const peak = (w, h, color, o = {}) => card(w, h, 60, (g, W, H, r) => {
    const tri = [[10, H - 8], [W * 0.44, 18], [W - 10, H - 8]];
    g.fillStyle = '#f6efdc'; g.beginPath(); tri.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill();
    wash(g, r, tri, color, 0.24, 9); wash(g, r, [[W * 0.3, H * 0.35], [W * 0.44, 18], [W * 0.6, H * 0.33], [W * 0.47, H * 0.42]], '#fff8e8', 0.3, 5);
    ink(g, r, tri, 7); for (let i = 1; i < 4; i++) ink(g, r, [[W * (0.44 - i * 0.07), H * (0.15 + i * 0.2)], [W * (0.44 + i * 0.03), H * (0.2 + i * 0.22)]], 4);
  }, o);
  put(G, peak(6, 5, '#3f66a8'), 38.5, 11.4, 22); put(G, peak(5, 4, '#7c9e57'), 37, 11.8, 16.5); put(G, peak(7, 6, '#c98a45'), 36, 9.4, 27); put(G, peak(4.5, 4, '#8a5f9e'), 40, 11.6, 11);
  put(G, card(3.4, 3.4, 60, (g, W, H, r) => { wash(g, r, blob(W / 2, H / 2, W * 0.4, H * 0.4, 20), '#d9472f', 0.3, 6); ink(g, r, blob(W / 2, H / 2, W * 0.43, H * 0.43, 22), 4, INK, true); }), 37.5, 16.4, 15);
}
function squares(G, x, y, z, n, seed, big = 1.1) {
  const r = rng(seed);
  put(G, card(big * 3, n * big * 0.85 + 0.8, 70, (g, W, H, rr) => {
    let yy = H - 8;
    for (let k = 0; k < n; k++) {
      const h = (H - 30) / n, cols = 3 - (k > n / 2 ? 1 : 0); let xx = (W - cols * W / 3.2) / 2;
      for (let i = 0; i < cols; i++) { const c = SQ[(rr() * 8) | 0]; g.fillStyle = '#f3e9d2'; g.fillRect(xx + 4, yy - h + 4, W / 3.2 - 8, h - 8); wash(g, rr, rect(xx + 4, yy - h + 4, W / 3.2 - 8, h - 8), c, 0.3, 4); xx += W / 3.2; }
      yy -= h;
    }
    ink(g, rr, [[W * 0.06, H - 6], [W * 0.95, H - 8]], 6);
  }), x, y - r() * 0.2, z);
}
const dome = (color, w) => card(w, w * 1.35, 80, (g, W, H, r) => {
  g.fillStyle = '#f3e9d2'; g.fillRect(W * 0.18, H * 0.55, W * 0.64, H * 0.43); wash(g, r, rect(W * 0.18, H * 0.55, W * 0.64, H * 0.43), SQ[(r() * 8) | 0], 0.25, 5);
  const d = Array.from({ length: 15 }, (_, i) => [W / 2 - Math.cos(i / 14 * Math.PI) * W * 0.4, H * 0.55 - Math.sin(i / 14 * Math.PI) * H * 0.34]);
  g.fillStyle = '#f3e9d2'; g.beginPath(); d.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); wash(g, r, d, color, 0.34, 4);
  ink(g, r, d, 6, INK, true); ink(g, r, [[W / 2, H * 0.2], [W / 2, H * 0.05]], 5); ink(g, r, blob(W / 2, H * 0.06, 8, 8), 4, INK, true);
  ink(g, r, rect(W * 0.18, H * 0.57, W * 0.64, H * 0.41), 5, INK, true); ink(g, r, [[W * 0.42, H * 0.98], [W * 0.43, H * 0.8], [W * 0.5, H * 0.73], [W * 0.57, H * 0.8], [W * 0.58, H * 0.98]], 4);
});
// 顔のある三日月。片目をつぶる
const moonDraw = (wink) => (g, W, H, r) => {
  const d = [...Array.from({ length: 17 }, (_, i) => { const a = 0.55 + i / 16 * 4.9; return [W / 2 + Math.cos(a) * W * 0.44, H / 2 + Math.sin(a) * H * 0.44]; }), ...Array.from({ length: 9 }, (_, i) => { const a = 5.0 - i / 8 * 3.8; return [W * 0.72 + Math.cos(a) * W * 0.29, H / 2 + Math.sin(a) * H * 0.35]; })];
  g.fillStyle = '#f7dc7e'; g.beginPath(); d.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); wash(g, r, d, '#e9a03a', 0.2, 6); ink(g, r, d, 5, '#4a3015', true);
  if (wink) ink(g, r, [[W * 0.2, H * 0.36], [W * 0.27, H * 0.4], [W * 0.34, H * 0.36]], 6); else ink(g, r, blob(W * 0.27, H * 0.37, 9, 11), 7, INK, true);
  ink(g, r, [[W * 0.24, H * 0.62], [W * 0.33, H * 0.7], [W * 0.45, H * 0.68]], 6);
};
// 線の足で歩く生きもの
const walker = () => card(2, 2.2, 90, (g, W, H, r) => {
  wash(g, r, blob(W * 0.5, H * 0.34, W * 0.3, H * 0.24), '#d9573f', 0.28, 5);
  ink(g, r, blob(W * 0.5, H * 0.34, W * 0.3, H * 0.24, 16), 5, INK, true);
  for (const x of [0.4, 0.62]) { ink(g, r, blob(W * x, H * 0.3, 5, 6), 6, INK, true); }
  ink(g, r, [[W * 0.42, H * 0.43], [W * 0.5, H * 0.47], [W * 0.6, H * 0.43]], 4);
  ink(g, r, [[W * 0.42, H * 0.57], [W * 0.34, H * 0.8], [W * 0.38, H * 0.97], [W * 0.26, H * 0.97]], 5); ink(g, r, [[W * 0.58, H * 0.57], [W * 0.68, H * 0.8], [W * 0.64, H * 0.97], [W * 0.78, H * 0.97]], 5);
  ink(g, r, [[W * 0.78, H * 0.3], [W * 0.92, H * 0.14], [W * 0.86, H * 0.05]], 5);
});
const fishCard = (body, w) => card(w, w * 0.6, 90, (g, W, H, r) => {
  const d = [[W * 0.06, H * 0.2], [W * 0.26, H * 0.5], [W * 0.06, H * 0.8], [W * 0.22, H * 0.55], [W * 0.45, H * 0.82], [W * 0.75, H * 0.8], [W * 0.96, H * 0.5], [W * 0.72, H * 0.18], [W * 0.45, H * 0.18], [W * 0.23, H * 0.46]];
  g.globalAlpha = 0.9; g.fillStyle = body; g.beginPath(); d.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); g.globalAlpha = 1;
  wash(g, r, blob(W * 0.6, H * 0.45, W * 0.2, H * 0.22), '#fff2c0', 0.16, 8); ink(g, r, d, 4, '#fff0c8', true);
  for (let i = 0; i < 4; i++) ink(g, r, [[W * (0.4 + i * 0.09), H * 0.32], [W * (0.36 + i * 0.09), H * 0.5], [W * (0.4 + i * 0.09), H * 0.68]], 3, '#fff0c8');
  g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(W * 0.8, H * 0.42, H * 0.09, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(W * 0.81, H * 0.42, H * 0.045, 0, TAU); g.fill();
}, { fog: false });

// ───── ひと筆の顔。玉が鼻になる
const FACE = [-15.5, 12.8, 47.5];
const faceAt = (rt0, up0, rt = rt0 * 0.85, up = up0 * 0.85) => new THREE.Vector3(FACE[0] + (rt - up) * 0.707, FACE[1] + 0.05, FACE[2] + (-rt - up) * 0.707);
const tube = (pts, w, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, w, 5, false);
function faceStroke() {
  const eye = (cx, cy, from) => Array.from({ length: 12 }, (_, i) => { const a = from + i / 11 * TAU * 1.08; return [cx + Math.cos(a) * 0.62, cy + Math.sin(a) * 0.7]; });
  const P = [[2.05, 2.05], [0.3, 3.4], [-2, 2.9], [-3.4, 0.9], [-3.1, -1.7], [-1.4, -3.3], [1, -3.4], [2.9, -2.1], [3.4, 0.2], [2.8, 1.7], ...eye(1.35, 1.15, 0.4), [0.45, 1.9], ...eye(-1.35, 1.15, 0.2)];
  return tube(P.map(([a, b]) => faceAt(a, b)), 0.085, 600);
}
const smile = (half, deep) => tube(Array.from({ length: 9 }, (_, i) => { const q = i / 4 - 1; return faceAt(q * half, -2.15 + deep * q * q); }), 0.11, 60);
function goal(G, kit) {
  const g = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: '#1b130e' });
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.9, 28), new THREE.MeshBasicMaterial({ color: '#e9653f', transparent: true, opacity: 0.55, depthWrite: false })); spot.rotation.x = -Math.PI / 2; spot.position.set(FACE[0], FACE[1] + 0.025, FACE[2]); g.add(spot);
  const face = new THREE.Mesh(faceStroke(), dark); g.add(face);
  // 口は別にして、着いたら大きく笑う
  const mouth = new THREE.Mesh(smile(1.15, 0.3), dark), grin = new THREE.Mesh(smile(2.0, 1.7), dark); g.add(mouth, grin);
  const pupils = [-1.35, 1.35].map((a) => { const p = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({ color: '#1b130e', polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); p.rotation.x = -Math.PI / 2; p.position.copy(faceAt(a, 1.05)); p.position.y += 0.03; g.add(p); return p; });
  // 笑った瞬間、床の小さな四角が顔の色に塗り替わる
  const tiles = [];
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const x = FACE[0] + i * 0.52, z = FACE[2] + j * 0.52, rt = ((x - FACE[0]) - (z - FACE[2])) * 0.707 / 0.85, up = -((x - FACE[0]) + (z - FACE[2])) * 0.707 / 0.85, d = Math.hypot(rt, up);
    if (d > 3.45) continue;
    const q = rt / 2, col = Math.abs(q) <= 1.08 && Math.abs(up - (-2.15 + 1.7 * q * q)) < 0.45 ? '#c01f3c' : Math.hypot(Math.abs(rt) - 2.35, up + 0.5) < 0.9 ? '#ef3f6c' : Math.hypot(Math.abs(rt) - 1.35, up - 1.1) < 0.72 ? '#fff7e2' : ['#ffcf48', '#ffc23a', '#ffda66', '#f7b23c'][(i * 7 + j * 3 + 64) % 4];
    tiles.push({ x, z, d, col: lin(col) });
  }
  const tile = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.52, 0.52).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', polygonOffset: true, polygonOffsetFactor: -3 }), tiles.length), TM = new THREE.Matrix4();
  tiles.forEach((c, i) => { tile.setMatrixAt(i, TM.makeScale(0, 0, 0)); tile.setColorAt(i, c.col); }); tile.frustumCulled = false; g.add(tile);
  // ほどけた線が何本も空へ
  const strands = [[3.5, 0.2, 1, 7.5], [-3.3, 1.4, -1, 6.4], [-0.5, 3.4, 0.4, 8.5]].map(([a, b, dir, high], n) => {
    const P = Array.from({ length: 70 }, (_, i) => { const q = i / 69, an = q * TAU * 2.6 + n * 2, rad = 0.15 + q * 1.1; return faceAt(a + dir * q * 2.4 + Math.cos(an) * rad * 0.8, b + Math.sin(an) * rad * 0.8).add(new THREE.Vector3(0, q * high, 0)); });
    const m = new THREE.Mesh(tube(P, 0.075, 260), dark); m.geometry.setDrawRange(0, 0); g.add(m); return m;
  });
  let done = -1;
  kit.anim.push((t, w) => {
    const near = w.done ? 1 : w.ball.x > -21 && w.ball.x < -9 ? smooth(33, 46, w.ball.z) * (w.ball.y < 14.4 ? 1 : 0) : 0;
    if (w.done) { if (done < 0) done = t; } else done = -1;
    const n = face.geometry.index.count, from = done < 0 ? 0 : Math.floor(n * 0.07 * smooth(1.6, 3, t - done)) * 3;
    face.geometry.setDrawRange(from, Math.floor(n * Math.max(0.03, near) / 3) * 3 - from);
    const k = done < 0 ? 0 : smooth(0, 1.2, t - done);
    mouth.visible = near > 0.7 && k < 0.4; grin.visible = k >= 0.4;
    for (const p of pupils) { p.visible = near > 0.85; p.scale.set(1, k > 0.5 ? 0.7 : 1, 1); }
    spot.visible = done < 0;
    tiles.forEach((c, i) => { const s = done < 0 ? 0 : smooth(c.d * 0.12, c.d * 0.12 + 0.3, t - done); tile.setMatrixAt(i, TM.makeScale(s, 1, s).setPosition(c.x, FACE[1] + 0.026, c.z)); });
    tile.instanceMatrix.needsUpdate = true;
    strands.forEach((m, i) => m.geometry.setDrawRange(0, done < 0 ? 0 : Math.floor(m.geometry.index.count * smooth(0.3 + i * 0.25, 2.2 + i * 0.4, t - done) / 3) * 3));
  });
  return g;
}

// ───── 町の色の四角。踏むと色が濃くなる
function mosaic(G, anim) {
  const floors = [[-19, -12, 28, 35, () => 13.6], [-18, -13, 35, 42, (z) => 13.6 - (z - 35) / 7 * 0.8], [-21, -9, 42, 54, () => 12.8]];
  const pos = [], col = [], cells = [], r = rng(77);
  for (const [x0, x1, z0, z1, h] of floors) for (let i = Math.floor(x0 / 2); i * 2 < x1; i++) for (let j = Math.floor(z0 / 2); j * 2 < z1; j++) {
    const a = Math.max(x0, i * 2) + 0.09, b = Math.min(x1, i * 2 + 2) - 0.09, c = Math.max(z0, j * 2) + 0.09, d = Math.min(z1, j * 2 + 2) - 0.09;
    if (b - a < 0.3 || d - c < 0.3) continue;
    cells.push({ key: `${i},${j}`, n: pos.length / 3, c: lin(SQ[(r() * 8) | 0]), on: 0 });
    const q = [[a, c], [a, d], [b, c], [b, c], [a, d], [b, d]];
    for (const [x, z] of q) { pos.push(x + (r() - 0.5) * 0.04, h(z) + 0.016, z); col.push(1, 1, 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 2, pos[i + 2] / 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: paperTex, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); m.receiveShadow = true; G.add(m);
  const white = new THREE.Color('#fff6e4'), q = new THREE.Color();
  for (const c of cells) c.far = Math.hypot(pos[c.n * 3] + 1 - FACE[0], pos[c.n * 3 + 2] + 1 - FACE[2]);
  let done = -1;
  anim.push((t, w) => {
    if (w.done) { if (done < 0) done = t; } else done = -1;
    for (const c of cells) {
      const wave = done < 0 ? -1 : t - done - c.far * 0.05, hit = w.lit?.get(c.key), on = wave > 0 || hit !== undefined, a = wave > 0 ? wave : hit === undefined ? 9 : w.t - hit, flash = a < 0.7 ? 1 - a / 0.7 : 0;
      q.copy(white).lerp(c.c, on ? 1 : 0.58).multiplyScalar(1 + flash * 0.7);
      for (let v = 0; v < 6; v++) g.attributes.color.setXYZ(c.n + v, q.r, q.g, q.b);
    }
    g.attributes.color.needsUpdate = true;
  });
}

// 町のまわりの低い積み木と窓の灯。手前側 (+x, +z) は床より下に沈める
function blocks(G, anim) {
  const r = rng(909), list = [];
  const add = (x, z, top, s) => list.push({ x, z, top, s, c: lin(SQ[(r() * 8) | 0]) });
  for (let z = 27; z < 55; z += 1.9) { const h = z < 35 ? 13.6 : z < 42 ? 13.2 : 12.8, w = z < 42 ? [-19.9, -10.9] : [-22, -7.9]; add(w[0] - (z < 42 && z >= 35 ? -1 : 0), z, h - 0.2 + r() * 1.1, 1.5); add(w[0] - 1.8, z + 0.6, h - 0.6 + r() * 1.5, 1.6); add(w[1], z, h - 1.6 - r() * 1.6, 1.5); add(w[1] + 1.8, z + 0.9, h - 2.6 - r() * 2, 1.5); }
  for (let x = -22; x < -8; x += 1.9) add(x, 55.4, 11 - r() * 1.5, 1.6);
  const root = new THREE.Group(); G.add(root);
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 1 }), list.length);
  const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.46), new THREE.MeshBasicMaterial({ color: '#ffffff' }), list.length * 2);
  const edge = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#3a1f28' }), list.length * 2);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), one = V(1, 1, 1);
  const lamps = [];
  list.forEach((b, i) => {
    box.setMatrixAt(i, M.compose(V(b.x, b.top - 3, b.z), Q.identity(), V(b.s, 6, b.s))); box.setColorAt(i, b.c);
    edge.setMatrixAt(i * 2, M.compose(V(b.x + b.s / 2, b.top, b.z), Q.identity(), V(0.07, 0.07, b.s))); edge.setMatrixAt(i * 2 + 1, M.compose(V(b.x, b.top, b.z + b.s / 2), Q.identity(), V(b.s, 0.07, 0.07)));
    for (const [j, p, a] of [[0, V(b.x + b.s / 2 + 0.01, b.top - 0.6, b.z), Math.PI / 2], [1, V(b.x, b.top - 0.6, b.z + b.s / 2 + 0.01), 0]]) { const lit = r() < 0.7; win.setMatrixAt(i * 2 + j, M.compose(p, Q.setFromAxisAngle(Y, a), lit ? one : V(0, 0, 0))); lamps.push(r() * 9); win.setColorAt(i * 2 + j, lin('#ffe79a')); }
  });
  root.add(box, edge, win);
  const warm = lin('#ffe79a'), c = new THREE.Color();
  anim.push((t, w) => { root.visible = ground[5].material.opacity > 0.25; for (let i = 0; i < lamps.length; i++) win.setColorAt(i, c.copy(warm).multiplyScalar(w.done ? 1.35 : 0.85 + 0.2 * Math.sin(t * 2 + lamps[i]))); win.instanceColor.needsUpdate = true; });
  // 柵と家の、斜めに落ちる線の影
  const shade = new THREE.MeshBasicMaterial({ color: '#5a2a4a', transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const strip2 = (x, y, z, len, wid, a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), shade); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, a, 0); m.userData.fx = true; put(G, m, x, y, z); };
  for (let z = 29; z < 34.5; z += 1.4) strip2(-18.1, 13.63, z, 1.8, 0.14, -0.5);
  for (let z = 43; z < 53.5; z += 1.5) strip2(-20, 12.83, z, 2, 0.16, -0.5);
  strip2(-18.6, 12.83, 44.4, 3.4, 0.7, -0.5); strip2(-19, 12.83, 51, 3, 0.9, -0.5);
}

// 広場にも水彩と落書き。平らな紙のままにしない
function doodles(G, lv) {
  const map = (seed) => tex(512, 512, (g, W, H) => {
    const r = rng(seed * 131 + 5);
    for (let i = 0; i < 7; i++) wash(g, r, rect(30 + r() * 340, 30 + r() * 340, 70 + r() * 90, 60 + r() * 80), SQ[(r() * 8) | 0], 0.085, 8);
    const spiral = (x, y, R) => ink(g, r, Array.from({ length: 30 }, (_, i) => [x + Math.cos(i * 0.5) * R * i / 30, y + Math.sin(i * 0.5) * R * i / 30]), 3);
    const star = (x, y, R) => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI + r(); ink(g, r, [[x - Math.cos(a) * R, y - Math.sin(a) * R], [x + Math.cos(a) * R, y + Math.sin(a) * R]], 3); } };
    const arrow = (x, y) => { ink(g, r, [[x + 30, y + 50], [x, y], [x - 10, y - 40]], 5); ink(g, r, [[x - 26, y - 14], [x - 10, y - 40], [x + 12, y - 20]], 5); };
    spiral(90 + r() * 40, 100 + r() * 300, 46); star(380 + r() * 60, 90 + r() * 60, 30); star(120 + r() * 80, 420, 18); spiral(390, 380 + r() * 40, 30); if (seed % 2) arrow(400, 230); else ink(g, r, blob(410, 230, 34, 34, 16), 4, INK, true);
  });
  for (const [x, z, w, d, h, seed] of [[42, 40, 5, 5, 16, 1], [42, 3, 5, 7, 15, 2], [18, 1, 8, 9, 14.6, 3], [-2, 19, 6, 6, 7, 4], [-18, 19, 6, 6, 7, 5], [-19, 28, 7, 7, 13.6, 6]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), new THREE.MeshBasicMaterial({ map: map(seed), transparent: true, depthWrite: false, opacity: seed === 4 || seed === 5 ? 0.55 : 0.85 }));
    m.rotation.x = -Math.PI / 2; m.userData.fx = true; put(G, m, x + w / 2, h + 0.012, z + d / 2);
  }
}

// 光る魚。縁取りの線と、中の色の四角が内から光る
function glowFish(edge, cols, seed, W = 384) {
  const H = W * 0.6;
  return tex(W, H, (g) => {
    const r = rng(seed), k = W / 384;
    const body = () => { g.beginPath(); g.moveTo(92 * k, 115 * k); g.bezierCurveTo(140 * k, 16 * k, 290 * k, 24 * k, 360 * k, 115 * k); g.bezierCurveTo(290 * k, 206 * k, 140 * k, 214 * k, 92 * k, 115 * k); g.lineTo(24 * k, 48 * k); g.quadraticCurveTo(52 * k, 115 * k, 24 * k, 182 * k); g.lineTo(92 * k, 115 * k); g.closePath(); };
    g.save(); g.shadowColor = edge; g.shadowBlur = 26 * k; body(); g.fillStyle = 'rgba(14,12,40,.82)'; g.fill(); g.restore();
    g.save(); body(); g.clip();
    const n = W > 600 ? 26 : 42;
    for (let x = 20 * k; x < W; x += n * k) for (let y = 30 * k; y < H - 20 * k; y += n * k) { g.fillStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = 0.35 + r() * 0.6; g.fillRect(x + r() * 5 * k, y + r() * 5 * k, (n - 4) * k, (n - 4) * k); }
    g.globalAlpha = 1; wash(g, r, blob(230 * k, 90 * k, 90 * k, 50 * k), '#fff4c8', 0.08, 14 * k); g.restore();
    g.save(); g.shadowColor = edge; g.shadowBlur = 16 * k; body(); g.strokeStyle = edge; g.lineWidth = 5 * k; g.lineJoin = 'round'; g.stroke();
    for (const [a, b] of [[[190, 56], [190, 174]], [[275, 66], [275, 166]]]) ink(g, r, [[a[0] * k, a[1] * k], [(a[0] - 16) * k, 115 * k], [b[0] * k, b[1] * k]], 3.4 * k, edge);
    ink(g, r, [[180 * k, 40 * k], [150 * k, 8 * k], [240 * k, 30 * k]], 4 * k, edge); ink(g, r, [[180 * k, 188 * k], [160 * k, 222 * k], [235 * k, 200 * k]], 4 * k, edge); g.restore();
    g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(315 * k, 100 * k, 17 * k, 0, TAU); g.fill(); g.fillStyle = '#0b0a18'; g.beginPath(); g.arc(321 * k, 100 * k, 9 * k, 0, TAU); g.fill();
    ink(g, r, [[360 * k, 118 * k], [338 * k, 132 * k]], 4 * k, edge);
  });
}
const glowMat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, ...o });
const facing = (w, h, m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.userData.fx = true; q.rotation.order = 'YXZ'; q.rotation.set(-0.6, Math.PI / 4, 0); return q; };
function night(G, anim) {
  const root = new THREE.Group(); G.add(root);
  const r = rng(515);
  // 黒の上ににじむ光
  const bleed = ['#3150c8', '#8a2f9a', '#178a8e', '#b0462e'].map((c, i) => glowMat(tex(256, 256, (g, W, H, rr) => { for (let k = 0; k < 5; k++) wash(g, rr, blob(98 + rr() * 60, 98 + rr() * 60, 30 + rr() * 40, 24 + rr() * 34), c, 0.05, 14); }), { blending: THREE.AdditiveBlending, opacity: 0.9 }));
  for (const [ax, az] of [[3, 22], [-7, 22], [-15, 22], [6, 13]]) for (let i = 0; i < 5; i++) put(root, facing(9 + r() * 7, 7 + r() * 5, bleed[(r() * 4) | 0]), ...under(ax, 7, az, (r() - 0.5) * 26, (r() - 0.5) * 16, -4.5 + r()));
  // 星
  const star = glowMat(tex(96, 96, (g, W) => { const q = g.createRadialGradient(48, 48, 0, 48, 48, 46); q.addColorStop(0, 'rgba(255,246,200,1)'); q.addColorStop(0.18, 'rgba(255,220,130,.6)'); q.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = q; g.fillRect(0, 0, W, W); g.strokeStyle = '#fff6d0'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(48 - Math.cos(a) * (k % 2 ? 18 : 40), 48 - Math.sin(a) * (k % 2 ? 18 : 40)); g.lineTo(48 + Math.cos(a) * (k % 2 ? 18 : 40), 48 + Math.sin(a) * (k % 2 ? 18 : 40)); g.stroke(); } }), { blending: THREE.AdditiveBlending });
  const stars = [];
  for (let i = 0; i < 46; i++) { const s = 0.35 + r() * r() * 1.3, q = put(root, facing(s, s, star), ...under([3, -7, -15, 6][i % 4], 7, i % 4 === 3 ? 13 : 22, (r() - 0.5) * 28, (r() - 0.5) * 18, -3.8 + r() * 2)); stars.push(q); }
  // 水草
  const weed = ['#3fd09a', '#4aa8d8', '#c060a8'].map((c, i) => glowMat(tex(192, 512, (g, W, H, rr) => { g.shadowColor = c; g.shadowBlur = 14; for (let k = 0; k < 3; k++) { const x0 = 40 + k * 55, P = Array.from({ length: 10 }, (_, n) => [x0 + Math.sin(n * 0.9 + k * 2 + i) * 22, H - n * (44 - k * 7)]); ink(g, rr, P, 8, c); for (let n = 2; n < 9; n += 2) ink(g, rr, [P[n], [P[n][0] + (n % 4 ? 28 : -28), P[n][1] - 22]], 6, c); } })));
  const weeds = [];
  for (const [ax, sx, sy, i] of [[3, 9, -5, 0], [3, 12, 2, 1], [3, -11, 4, 2], [-7, 10, -4, 2], [-7, -12, -1, 0], [-7, 4, 7, 1], [-15, -9, -5, 1], [-15, 11, -2, 0], [-15, -12, 5, 2], [-7, 13, 5, 0]]) {
    const q = facing(2.4, 6.4, weed[i]); put(root, q, ...under(ax, 7, 22, sx, sy, -1.5)); weeds.push(q);
  }
  // 沈んだ月
  const moonTex = (wink) => tex(384, 384, (g, W, H, rr) => { g.shadowColor = '#ffd870'; g.shadowBlur = 36; g.translate(30, 30); moonDraw(wink)(g, W - 60, H - 60, rr); });
  const mA = glowMat(moonTex(false)), mB = glowMat(moonTex(true)), moon = put(root, facing(6.4, 6.4, mA), ...under(-3, 7, 22, 9, 3.2, 0.5));
  // 魚。[縁, 中の色, 大きさ, 岸, 画面の右, 画面の上, 深さ]
  const PAL = [['#ffd36a', ['#e8783a', '#d9573f', '#e9b93e']], ['#7ff0e0', ['#3f8f9b', '#4fd0b0', '#3f66a8']], ['#ff8ab0', ['#d9477a', '#8a5f9e', '#e8783a']], ['#c8b8ff', ['#6a62c8', '#4f8fe0', '#d97f8c']], ['#b8ff8a', ['#3fb08a', '#9ac84a', '#e9b93e']]];
  const maps = PAL.map(([e, c], i) => glowMat(glowFish(e, c, 31 + i)));
  const L = [[2.8, 3, -9, 2.5, 4], [2, 3, -5, 5.6, 1], [1.4, 3, 9, 4.4, 5], [3.4, 3, 9, -1.5, 0], [1.8, 3, 2, 6.8, 3], [3, -7, -9, 3, 3], [1.5, -7, -2, 6, 4.5], [2.4, -7, 11, 1, 3], [1.6, -7, 8, -6, 4], [4, -7, 9, 6, -1], [2, -15, -10, 1.5, 3.5], [3.2, -15, -7, 6, 0], [1.6, -15, 8, 4, 5], [2.6, -15, 11, -4, 2], [1.3, -15, 3, -6.5, 4], [2.2, -7, -12, -5, 2], [1.2, 3, 5, -6, 5]];
  const fish = L.map(([w, ax, sx, sy, y], i) => { const [x, yy, z] = under(ax, 7, 22, sx, sy, y - 1); const f = put(root, facing(w, w * 0.6, maps[i % 5]), x, yy, z); return { f, x, y: yy, z, w, i, dir: r() < 0.5 ? -1 : 1 }; });
  // 画面の半分を占める大きな魚。玉のあとをゆっくり追う
  const big = facing(17, 10.2, glowMat(glowFish('#ffcf5a', ['#e8783a', '#d9573f', '#e9b93e', '#d9477a', '#3f8f9b', '#f2d060'], 7, 1024))); root.add(big);
  let bx = 0, bdir = 1, pt = -9;
  anim.push((t, w) => {
    const on = ground[4].material.opacity > 0.6; root.visible = on; if (!on) return;
    const dt = Math.min(0.1, Math.max(0, t - pt)), snap = t < pt || t - pt > 1; pt = t;
    const b = w.ball, ax = Math.min(2, Math.max(-14, b.x));
    bx = snap ? ax : bx + (ax - bx) * (1 - Math.exp(-0.7 * dt));
    big.position.set(...under(bx, 7, 22, -4.8 + Math.sin(t * 0.3) * 1.2, -3.9 + Math.sin(t * 0.7) * 0.3, 1.2));
    big.rotation.z = Math.sin(t * 0.8) * 0.03;
    for (const s of fish) {
      const d = Math.sin(t * 0.35 + s.i * 1.9), x = s.x + d * 0.9, z = s.z - d * 0.9, y = s.y + Math.sin(t * 1.2 + s.i) * 0.25;
      // 画面の上で玉が近い魚は、玉のほうを向く
      const sx = 0.707 * ((b.x - x) - (b.z - z)), sy = -0.4 * ((b.x - x) + (b.z - z)) + 0.82 * (b.y - y), near = Math.hypot(sx, sy) < 7.5;
      const want = near ? Math.sign(sx) || 1 : Math.cos(t * 0.35 + s.i * 1.9) > 0 ? 1 : -1;
      s.dir = snap ? want : s.dir + Math.max(-dt * 5, Math.min(dt * 5, want - s.dir));
      s.f.position.set(x, y, z); s.f.scale.x = Math.abs(s.dir) < 0.12 ? 0.12 : s.dir;
      s.f.rotation.z = near ? Math.atan2(sy, Math.abs(sx) + 1) * 0.6 * Math.sign(s.dir) : Math.sin(t * 2 + s.i) * 0.06;
    }
    weeds.forEach((q, i) => { q.rotation.z = Math.sin(t * 1.1 + i) * 0.09; });
    stars.forEach((q, i) => { q.scale.setScalar(0.8 + 0.3 * Math.sin(t * 2.2 + i * 2.3)); });
    const wink = b.x > -3 && b.x < 5 && b.y < 9 && Math.sin(t * 2.4) > 0; moon.material = wink ? mB : mA;
  });
}

let ground = null;
function build(kit) {
  const { lv, group: G, fixed, anim } = kit;
  buildLine(lv, G); at = 0; U.uDraw.value = 3;
  // 下の紙
  const layers = [
    ...DAY.map((th, i) => dayTex(th, 11 + i * 7)),
    groundTex('#0e1022', ['#2c3a78', '#4a2c62', '#1d5360', '#6a3a30'], 0.14, 14, 'rgba(150,170,255,.25)'),
    groundTex('#e7a873', ['#d9573f', '#e9b93e', '#8a5f9e', '#d97f8c', '#3f8f9b', '#f4dba0'], 0.24, 10),
    groundTex('#ffd27a', ['#ff4a2a', '#ffc400', '#9a3fd0', '#ff5a9a', '#00a6b0', '#4a7ae8'], 0.5, 6),
  ].map((map, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshBasicMaterial({ map, transparent: i > 0, opacity: i ? 0 : 1, depthWrite: !i }));
    map.userData.gs = i < 4 ? 36 : GS; map.repeat.set(150 / map.userData.gs, 150 / map.userData.gs); m.rotation.x = -Math.PI / 2; m.userData.fx = true; m.renderOrder = -10 + i; m.frustumCulled = false; G.add(m); return m;
  });
  ground = layers;
  lineScape(G);
  doodles(G, lv);
  // 目を覚ます点
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.3, 9), new THREE.MeshBasicMaterial({ color: '#1b130e', polygonOffset: true, polygonOffsetFactor: -4 })); dot.rotation.x = -Math.PI / 2; put(G, dot, 44.5, 16.02, 42.4);
  squares(G, 40.2, 14.6, 41.5, 4, 3); squares(G, 38.6, 13.6, 34, 3, 9, 1.4);
  const w1 = put(G, walker(), 41, 15.2, 37.5);
  anim.push((t) => { w1.position.y = 15.2 + Math.abs(Math.sin(t * 3)) * 0.14; w1.position.z = 37.5 + Math.sin(t * 0.4) * 1.2; });
  put(G, card(2.6, 4, 70, (g, W, H, r) => { wash(g, r, blob(W / 2, H * 0.3, W * 0.4, H * 0.24), '#7c9e57', 0.3, 7); ink(g, r, blob(W / 2, H * 0.3, W * 0.4, H * 0.25, 18), 5, INK, true); ink(g, r, [[W / 2, H - 4], [W * 0.52, H * 0.3]], 7); ink(g, r, [[W * 0.51, H * 0.5], [W * 0.7, H * 0.38]], 4); ink(g, r, [[W * 0.51, H * 0.42], [W * 0.32, H * 0.3]], 4); }), 41, 15.3, 30.5);
  mountains(G);
  // 大きな魚の目と尾びれ
  const eye = put(G, card(1.7, 1.7, 100, (g, W, H, r) => { g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.42, 0, TAU); g.fill(); ink(g, r, blob(W / 2, H / 2, W * 0.43, H * 0.43, 20), 9, INK, true); g.fillStyle = INK; g.beginPath(); g.arc(W * 0.4, H / 2, W * 0.18, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(W * 0.36, H * 0.44, W * 0.05, 0, TAU); g.fill(); }, { flat: true }), 29.9, 14.76, 4.2);
  eye.rotation.set(-Math.PI / 2, Math.PI / 4, 0); eye.geometry.translate(0, -0.85, 0);
  anim.push((t, w) => { const a = w.ball.x < 32 && w.ball.x > 27 && w.ball.z < 10; eye.scale.y = a && Math.sin(t * 5) > 0.6 ? 0.12 : Math.sin(t * 0.9) > 0.97 ? 0.12 : 1; });
  const fin = (x, z, rot, c, s) => { const m = card(2.6 * s, 2.2 * s, 60, (g, W, H, r) => { const d = [[W * 0.06, H * 0.1], [W * 0.94, H * 0.45], [W * 0.5, H * 0.6], [W * 0.7, H * 0.95], [W * 0.1, H * 0.8]]; wash(g, r, d, c, 0.34, 7); ink(g, r, d, 6, INK, true); for (let i = 0; i < 4; i++) ink(g, r, [[W * 0.14, H * (0.25 + i * 0.16)], [W * 0.6, H * (0.4 + i * 0.1)]], 3); }, { flat: true }); m.rotation.set(-Math.PI / 2, rot, 0); m.geometry.translate(0, -1.1 * s, 0); put(G, m, x, 14.2, z); };
  fin(33.5, 1.4, 0.6, '#d9573f', 1.1); fin(33.5, 9.6, -1.9, '#e9b93e', 1.1); fin(41.6, 2.9, 0.2, '#e8783a', 1);
  // さえずる機械
  const BX = 19.6, BZ = -0.4, BY = 14.2;
  put(G, card(6.6, 4.6, 70, (g, W, H, r) => {
    wash(g, r, blob(W / 2, H / 2, W * 0.46, H * 0.44), '#d97f8c', 0.13, 18); wash(g, r, blob(W * 0.6, H * 0.45, W * 0.3, H * 0.35), '#6c8fc4', 0.15, 16);
    ink(g, r, [[W * 0.06, H * 0.56], [W * 0.3, H * 0.6], [W * 0.55, H * 0.52], [W * 0.84, H * 0.56]], 6);
    for (const x of [0.12, 0.8]) ink(g, r, [[W * x, H * 0.56], [W * x, H * 0.96]], 7);
    ink(g, r, [[W * 0.04, H * 0.96], [W * 0.92, H * 0.95]], 8);
    ink(g, r, [[W * 0.84, H * 0.56], [W * 0.95, H * 0.56], [W * 0.95, H * 0.78], [W * 0.9, H * 0.82]], 7); ink(g, r, blob(W * 0.84, H * 0.56, 20, 20), 5, INK, true);
  }), BX, BY, BZ);
  const birds = [-2.2, -0.9, 0.5, 1.7].map((off, i) => {
    const b = card(1.2, 1.5, 100, (g, W, H, r) => {
      const c = ['#3f66a8', '#d9573f', '#e9b93e', '#3f8f9b'][i];
      wash(g, r, blob(W * 0.5, H * 0.42, W * 0.26, H * 0.17), c, 0.34, 5); ink(g, r, blob(W * 0.5, H * 0.42, W * 0.26, H * 0.17, 14), 4, INK, true);
      ink(g, r, [[W * 0.7, H * 0.36], [W * 0.96, H * 0.26], [W * 0.76, H * 0.46]], 4); ink(g, r, blob(W * 0.6, H * 0.37, 3, 3), 5, INK, true);
      ink(g, r, [[W * 0.28, H * 0.42], [W * 0.04, H * 0.3], [W * 0.14, H * 0.5]], 3);
      ink(g, r, [[W * 0.45, H * 0.59], [W * 0.44, H * 0.96]], 3); ink(g, r, [[W * 0.58, H * 0.59], [W * 0.6, H * 0.96]], 3);
      ink(g, r, [[W * 0.5, H * 0.26], [W * (0.3 + i * 0.12), H * 0.08], [W * (0.5 + i * 0.1), H * 0.04]], 3);
    });
    put(G, b, BX + off * 0.707, BY + 2.05, BZ - off * 0.707 + 0.05); return b;
  });
  anim.push((t, w) => { const sing = w.ball.x < 27 && w.ball.x > 16 && w.ball.z < 11 && w.ball.y > 14; birds.forEach((b, i) => { b.position.y = BY + 2.05 + (sing ? Math.max(0, Math.sin(t * 9 + i * 1.7)) * 0.35 : 0); b.rotation.z = Math.sin(t * (sing ? 7 : 1.3) + i) * (sing ? 0.2 : 0.05); }); });
  squares(G, 26, 12.6, -2.5, 3, 21);
  // 紙の裂け目。玉はここから裏へもぐる
  const tear = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: tex(768, 768, (g, W, H, r) => {
    const edge = Array.from({ length: 150 }, (_, i) => { const a = i / 150 * TAU, q = 0.4 + Math.sin(a * 3 + 1) * 0.035 + Math.sin(a * 7) * 0.022 + r() * 0.028; return [W / 2 + Math.cos(a) * W * q, H / 2 + Math.sin(a) * H * q]; });
    g.fillStyle = '#efe4c8'; g.beginPath(); edge.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill();
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 26; i++) wash(g, r, blob(r() * W, r() * H, 40 + r() * 60, 30 + r() * 50), ['#c99a5a', '#7fa79e', '#d98a6e', '#8f8cb4'][i % 4], 0.13, 14); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.4, P = [0.35, 0.385, 0.42].map((q, k) => [W / 2 + Math.cos(a + (k % 2) * 0.09) * W * q, H / 2 + Math.sin(a + (k % 2) * 0.09) * H * q]); ink(g, r, P, 3); }
    const hole = Array.from({ length: 44 }, (_, i) => { const a = i / 44 * TAU, q = 0.3 + r() * 0.05 + (i % 2) * 0.012; return [W / 2 + Math.cos(a) * W * q, H / 2 + Math.sin(a) * H * q]; });
    ink(g, r, hole.map(([x, y]) => [W / 2 + (x - W / 2) * 1.08, H / 2 + (y - H / 2) * 1.08]), 6, INK, true);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); hole.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#fffdf4'; g.lineWidth = 9; g.beginPath(); hole.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.stroke();
    grain(g, r, W, H, 0);
  }), alphaTest: 0.5, side: THREE.DoubleSide }));
  tear.rotation.x = -Math.PI / 2; put(G, tear, 9, 10.7, 13.8);
  night(G, anim);
  // 夜の岸の下に、色の四角の島
  squares(G, 10, 2.2, 12, 4, 37);
  // 町
  mosaic(G, anim);
  put(G, dome('#3f8f9b', 3), -22.4, 11.4, 44.5); put(G, dome('#d9573f', 2.2), -21.8, 12, 40.5); put(G, dome('#e9b93e', 3.6), -23.5, 10.6, 50);
  put(G, dome('#8a5f9e', 2.4), -21.0, 12.4, 33); put(G, dome('#d97f8c', 2), -20.6, 12.8, 29);
  squares(G, -20.0, 11.2, 37, 4, 41); squares(G, -25.0, 10, 40, 5, 43, 1.3); squares(G, -24.5, 9.5, 56, 4, 47, 1.3); squares(G, -24, 9, 33, 4, 59);
  put(G, card(3.4, 3.4, 90, moonDraw(false), { fog: false }), -22.5, 15.6, 33.5);
  blocks(G, anim);
  const w2 = put(G, walker(), -20.2, 12.9, 50);
  anim.push((t, w) => { const on = w.ball.y < 14 && w.ball.z > 40 && w.ball.x < -9 && w.ball.x > -21; w2.position.y = 12.9 + (on ? Math.abs(Math.sin(t * 5)) * 0.5 : 0); w2.rotation.z = on ? Math.sin(t * 5) * 0.16 : 0; });
}

function mover(m, kit) {
  const g = new THREE.Group();
  if (m.skin === 'fish') {
    // 金の魚の舟
    const body = card(3.6, 3.6, 90, (c, W, H, r) => {
      const d = [[W * 0.02, H * 0.22], [W * 0.2, H * 0.4], [W * 0.45, H * 0.2], [W * 0.74, H * 0.2], [W * 0.99, H * 0.5], [W * 0.74, H * 0.8], [W * 0.45, H * 0.8], [W * 0.2, H * 0.6], [W * 0.02, H * 0.78], [W * 0.09, H * 0.5]];
      c.fillStyle = '#e9ac2c'; c.beginPath(); d.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.fill();
      wash(c, r, blob(W * 0.6, H * 0.4, W * 0.24, H * 0.14), '#fff0a0', 0.22, 9); wash(c, r, blob(W * 0.4, H * 0.66, W * 0.24, H * 0.1), '#d9573f', 0.2, 9); ink(c, r, d, 6, '#4a2a08', true);
      for (let i = 0; i < 4; i++) ink(c, r, [[W * (0.3 + i * 0.11), H * 0.28], [W * (0.25 + i * 0.11), H * 0.5], [W * (0.3 + i * 0.11), H * 0.72]], 3, '#7a4a10');
      ink(c, r, blob(W * 0.85, H * 0.4, 10, 10), 8, INK, true);
    }, { flat: true, fog: false });
    body.rotation.set(-Math.PI / 2, 0, 0); body.geometry.translate(0, -1.8, 0); body.position.y = 0.006; g.add(body);
    const keel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.9), new THREE.MeshStandardMaterial({ color: '#c98a1c', roughness: 0.7, emissive: lin('#5a3800') })); keel.position.y = -0.125; g.add(keel);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffd25a' });
    const rim = (x, z, w, d) => { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), mat); r.position.set(x, 0.45, z); g.add(r); for (const s of [-0.45, 0.45]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.07), mat); p.position.set(0, -0.22, 0); r.add(p); p.position.x = w > d ? s * w : 0; p.position.z = w > d ? 0 : s * d; } return r; };
    rim(0, -0.93, 1.86, 0.08); rim(0, 0.93, 1.86, 0.08); const gw = rim(-0.93, 0, 0.08, 1.86), ge = rim(0.93, 0, 0.08, 1.86);
    kit.anim.push(() => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); const gate = { w: gw, e: ge }; gate[m.sides[0]].visible = m.s > 0.03; gate[m.sides[1]].visible = m.s < 0.97; });
    return g;
  }
  if (m.skin === 'bird') {
    const c = card(1.1, 1.3, 100, (x, W, H, r) => {
      wash(x, r, blob(W * 0.5, H * 0.38, W * 0.36, H * 0.26), '#d9573f', 0.4, 5); ink(x, r, blob(W * 0.5, H * 0.38, W * 0.36, H * 0.26, 16), 5, INK, true);
      ink(x, r, [[W * 0.78, H * 0.3], [W * 0.98, H * 0.36], [W * 0.8, H * 0.46]], 5); ink(x, r, blob(W * 0.62, H * 0.3, 4, 4), 6, INK, true);
      ink(x, r, [[W * 0.5, H * 0.64], [W * 0.5, H * 0.98]], 5); ink(x, r, [[W * 0.3, H * 0.98], [W * 0.72, H * 0.97]], 5);
    });
    g.add(c); kit.anim.push((t) => { g.position.set(m.px, m.py, m.pz); c.position.y = Math.abs(Math.sin(t * 6)) * 0.08; });
    return g;
  }
  return null;
}
function float(f, kit) {
  const n = 46, im = new THREE.InstancedMesh(new THREE.TorusGeometry(0.2, 0.028, 5, 16), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false }), n), o = new THREE.Object3D(), r = rng(19);
  const seeds = Array.from({ length: n }, () => [r(), r(), r(), 0.5 + r()]);
  im.frustumCulled = false; im.userData.fx = true;
  const cols = SQ.map(lin); seeds.forEach((_, i) => im.setColorAt(i, cols[i % 8].clone().lerp(lin('#ffffff'), 0.45)));
  kit.anim.push((t) => {
    seeds.forEach(([a, b, c, s], i) => { const q = (c + t * 0.22 * s) % 1; o.position.set(f.x + 0.1 + a * (f.w - 0.2) + Math.sin(t * 2 + i) * 0.1, f.y1 + q * (f.y0 - f.y1 + 0.6), f.z + 0.1 + b * (f.d - 0.2)); o.rotation.set(-0.6, Math.PI / 4, 0, 'YXZ'); o.scale.setScalar(s * (0.6 + q * 0.6)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  });
  return im;
}
// 柵は細い線で。高い風よけは支柱だけ
function rails(list) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), list.length * 6), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
  let n = 0; const day = lin('#2a1d14'), night = lin('#ffd98a'), eve = lin('#4a2038');
  for (const q of list) {
    const c = v(q.c), u = v(q.u), up = v(q.v), w = v(q.w), tall = q.e[1] > 1, col = q.c[1] < 12 ? night : q.c[0] < 40 && q.c[1] < 14.4 ? eve : day;
    const add = (p, sx, sy, sz) => { M.makeBasis(u.clone().multiplyScalar(sx), up.clone().multiplyScalar(sy), w.clone().multiplyScalar(sz)).setPosition(p); im.setMatrixAt(n, M); im.setColorAt(n++, col); };
    const top = c.clone().addScaledVector(up, q.e[1] - 0.05);
    if (tall) continue;
    add(top, q.e[0], 0.04, 0.04);
    const posts = Math.min(5, Math.max(2, Math.round(q.e[0] * 2 / (tall ? 1.4 : 1)) + 1));
    for (let i = 0; i < posts; i++) add(c.clone().addScaledVector(u, -q.e[0] + 0.1 + (q.e[0] * 2 - 0.2) * i / (posts - 1)), tall ? 0.018 : 0.03, q.e[1], tall ? 0.018 : 0.03);
  }
  im.count = n; return im;
}
function check(c, i, kit) {
  const g = new THREE.Group(), flags = [];
  for (const [x, z] of [[c.x + 0.25, c.z + 0.25], [c.x + c.w - 0.25, c.z + c.d - 0.25]]) {
    const m = new THREE.MeshBasicMaterial({ color: '#b9ab93' }), f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), m), pole = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85, 0.035), new THREE.MeshBasicMaterial({ color: '#1b130e' }));
    m.side = THREE.DoubleSide; f.position.set(x + 0.16, c.h + 0.7, z - 0.16); f.rotation.y = Math.PI / 4; pole.position.set(x, c.h + 0.43, z); g.add(f, pole); flags.push(m);
  }
  const col = lin(SQ[[0, 2, 4, 5, 7, 1][i % 6]]), off = lin('#c9bda6');
  kit.anim.push((t, w) => { for (const m of flags) m.color.copy(w.checkIndex >= i ? col : off); });
  return g;
}

// ───── 空と光
const HAZE = ['#eadfc4', '#0d0f20', '#e4a47a'].map((c) => new THREE.Color(c));
let now = [0, 0], base = null, pt = 0, cheer = 0;
function mood(t, w, e) {
  const b = w.ball, inTown = b.x > -20 && b.x < -7 && b.z > 19 && b.y < 14.4;
  const eve = b.x < -9 && b.z > 19 ? smooth(8.5, 13, b.y) : 0, night = b.y < 14.4 ? smooth(12.8, 9.5, b.y) * (1 - eve) : 0;
  const k = t < pt || t - pt > 1 ? 1 : 1 - Math.exp(-3 * (e.dt || 0.016)); pt = t;
  if (!b.dead) { now[0] += (night - now[0]) * k; now[1] += (eve - now[1]) * k; }
  const [n, v] = now;
  cheer = w.done ? Math.min(1, cheer + (e.dt || 0.016) * 1.4) : 0;
  if (k === 1 && w.done) cheer = 1;
  base ||= { sun: e.sun.intensity, env: e.scene.environmentIntensity };
  if (e.haze) { e.haze.color.copy(HAZE[0]).lerp(HAZE[1], n).lerp(HAZE[2], v); e.haze.near = 8; e.haze.far = 34; }
  e.sun.intensity = base.sun * (1 - 0.5 * n); e.sun.color.set('#fff4dc').lerp(new THREE.Color('#9fb4ff'), n).lerp(new THREE.Color('#ffc28a'), v);
  e.scene.environmentIntensity = base.env * (1 - 0.45 * n);
  if (e.bloom) e.bloom.strength = 0.22 + 0.2 * n;
  if (ground) {
    const y = b.y - 7.5 - 7 * n;
    ground.forEach((m, i) => { m.position.set(b.x - 8, ground[0].userData.y ?? y, b.z - 8); const map = m.material.map; map.offset.set(m.position.x / map.userData.gs, -m.position.z / map.userData.gs); });
    const u = ground[0].userData; u.y = u.y === undefined || k === 1 ? y : u.y + (y - u.y) * k * 0.3;
    // 昼の 4 枚は玉のいる場所で混ぜる
    const start = smooth(23, 31, b.z), bird = (1 - start) * smooth(29, 23, b.x), fish = (1 - start) * smooth(44, 40, b.x) * (1 - smooth(29, 23, b.x)), mount = Math.max(0, 1 - start - bird - fish);
    let sum = 0;
    [start, mount, fish, bird].forEach((q, i) => { sum += q; if (i) ground[i].material.opacity = sum > 0 ? q / sum : 0; });
    ground[4].material.opacity = n; ground[5].material.opacity = v; ground[6].material.opacity = v * cheer;
  }
  // 線は玉の少し先まで伸びる。戻っても消えない
  if (line.length && !b.dead) {
    let best = -1, bd = 25;
    for (let i = 0; i < line.length; i += 2) { const l = line[i], d = (l[0] - b.x) ** 2 + (l[2] - b.z) ** 2 + (l[1] - b.y + 0.3) ** 2; if (d < bd && l[3] < U.uDraw.value + 4 && l[3] > at - 12) { bd = d; best = i; } }
    if (best >= 0) at = line[best][3];
    const want = at + 7;
    U.uDraw.value = k === 1 ? Math.max(U.uDraw.value, want) : U.uDraw.value + Math.max(0, Math.min(want - U.uDraw.value, (e.dt || 0.016) * 9));
    let j = 0; while (j < line.length - 1 && line[j][3] < U.uDraw.value) j++;
    pen.position.set(line[j][0], line[j][1] + 0.14, line[j][2]); pen.visible = !w.done && U.uDraw.value < line[line.length - 1][3];
  }
}

export default {
  ground: 0,
  floor: { main: ['#f7efda', '#efe4c8'] },
  skirt: 0.3,
  mat: () => new THREE.MeshStandardMaterial({ map: paperTex, vertexColors: true, roughness: 1, emissive: '#fff', emissiveMap: paperTex, emissiveIntensity: 0.08 }),
  side: () => new THREE.MeshBasicMaterial({ color: '#b89c70', side: THREE.DoubleSide }),
  sheet: sheetRoad, rails, mover, float, goal, check, build, mood,
  dust: [0.06, 0.16, '#fff6e0'],
  sky(g, W, H) { g.fillStyle = '#eadfc4'; g.fillRect(0, 0, W, H); },
};
