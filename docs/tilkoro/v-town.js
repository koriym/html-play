// 面「街角の一日」の見た目。壁をはがした建物と、その前の通り。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, GROUND = -4;
const clamp = (v) => Math.min(1, Math.max(0, v));
const made = {};
const once = (k, f) => (made[k] ||= f());

// ---- 絵 ----
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 137 + 11)), srgb));
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const dot = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const speck = (g, s, r, n, c, a, b) => { for (let i = 0; i < n; i++) dot(g, c[i % c.length], r() * s, r() * s, a + r() * (b - a)); };
const tiles = (g, s, r, n, tones, gap, seam, jitter = 0) => {
  rect(g, seam, 0, 0, s, s);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) rect(g, tones[(i + j * 3 + Math.floor(r() * jitter)) % tones.length], i * s / n + gap, j * s / n + gap, s / n - gap * 2, s / n - gap * 2);
};
const planks = (g, s, r, rows, tones, seam) => {
  for (let j = 0; j < rows; j++) {
    let x = -r() * s * 0.3;
    while (x < s) { const w = s * (0.25 + r() * 0.3); rect(g, tones[Math.floor(r() * tones.length)], x, j * s / rows, w, s / rows); rect(g, seam, x, j * s / rows, 4, s / rows); x += w; }
    rect(g, seam, 0, j * s / rows, s, 5);
    g.strokeStyle = 'rgba(60,30,10,.18)'; g.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const y = (j + r()) * s / rows, a = r() * s; g.beginPath(); g.moveTo(a, y); g.bezierCurveTo(a + 80, y + 6, a + 160, y - 6, a + 260, y); g.stroke(); }
  }
};
const FLOOR = {
  main: (g, s, r) => { tiles(g, s, r, 8, ['#d9804f', '#e8a06a', '#c96a44', '#efc08a'], 4, '#8a4a34', 2); speck(g, s, r, 900, ['rgba(255,255,255,.25)', 'rgba(90,40,20,.2)'], 1, 4); speck(g, s, r, 40, ['rgba(255,250,235,.7)'], 3, 9); },
  parlor: (g, s, r) => { planks(g, s, r, 10, ['#8a4f2c', '#9b5c33', '#7a4426', '#a8663a'], '#3a1f10'); rect(g, '#1f6a58', s * 0.12, s * 0.3, s * 0.76, s * 0.4); g.strokeStyle = '#f0c96a'; g.lineWidth = 12; g.strokeRect(s * 0.14, s * 0.32, s * 0.72, s * 0.36); for (let i = 0; i < 7; i++) dot(g, '#f0c96a', s * (0.2 + i * 0.1), s * 0.5, 14); },
  leaf: (g, s, r) => { planks(g, s, r, 8, ['#c9a06a', '#d8b27a', '#b88c58'], '#6a4a28'); speck(g, s, r, 160, ['#e8667a', '#f4c542', '#7ab55c', '#fff3e0', '#b77ad0'], 5, 11); },
  belt: (g, s) => { rect(g, '#e9dcc0', 0, 0, s, s); for (let j = 0; j < 16; j++) rect(g, j % 4 === 0 ? '#c9424a' : '#d9c6a0', 0, j * s / 16, s, j % 4 === 0 ? 22 : 8); g.setLineDash([26, 18]); g.strokeStyle = '#3a5a8a'; g.lineWidth = 8; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4 + 30, 0); g.lineTo(i * s / 4 + 30, s); g.stroke(); } g.setLineDash([]); },
  sweets: (g, s, r) => { const c = ['#d2607a', '#e9b23c', '#f3e3c2', '#4f8a8b', '#b5453a', '#8e5a8c']; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * s / 4, y = j * s / 4, k = (i * 2 + j * 5) % c.length; rect(g, c[k], x, y, s / 4, s / 4); g.fillStyle = 'rgba(255,255,255,.35)'; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (k % 2) dot(g, 'rgba(255,255,255,.4)', x + (a + 0.5) * s / 20, y + (b + 0.5) * s / 20, 8); else g.fillRect(x + a * s / 20, y, 10, s / 4); g.setLineDash([16, 12]); g.strokeStyle = '#fff6e0'; g.lineWidth = 6; g.strokeRect(x + 10, y + 10, s / 4 - 20, s / 4 - 20); g.setLineDash([]); } },
  slide: (g, s) => { rect(g, '#4a2418', 0, 0, s, s); },
  court: (g, s, r) => { tiles(g, s, r, 8, ['#2f4f8a', '#dfe4f0'], 2, '#1a2a4a'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) rect(g, (i + j) % 2 ? '#d8deee' : '#33539a', i * s / 8 + 3, j * s / 8 + 3, s / 8 - 6, s / 8 - 6); },
  fair: (g, s, r) => {
    rect(g, '#ead9b4', 0, 0, s, s); speck(g, s, r, 1500, ['rgba(120,110,90,.12)'], 1, 3);
    const line = (c, pts, w = 14) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; for (let k = 0; k < 2; k++) { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x + (r() - 0.5) * 0.012) * s, (y + (r() - 0.5) * 0.012) * s)); g.stroke(); } };
    line('#e2483c', [[0.08, 0.3], [0.2, 0.16], [0.32, 0.3], [0.3, 0.45], [0.1, 0.45], [0.08, 0.3], [0.32, 0.3]]);
    line('#2f9a48', [[0, 0.93], [0.12, 0.86], [0.2, 0.93], [0.3, 0.85], [0.4, 0.93], [0.52, 0.86], [0.64, 0.93], [0.8, 0.86], [1, 0.93]]);
    line('#2a62c8', [[0.55, 0.12], [0.6, 0.06], [0.68, 0.09], [0.75, 0.04], [0.85, 0.1], [0.82, 0.18], [0.6, 0.18], [0.55, 0.12]]);
    // 顔を描かれたパン
    g.fillStyle = '#e8a34a'; g.beginPath(); g.arc(s * 0.62, s * 0.58, s * 0.19, 0, TAU); g.fill(); line('#8a4a1c', Array.from({ length: 25 }, (_, i) => [0.62 + 0.19 * Math.cos(i / 24 * TAU), 0.58 + 0.19 * Math.sin(i / 24 * TAU)]), 16);
    dot(g, '#3a2010', s * 0.56, s * 0.54, 20); dot(g, '#3a2010', s * 0.69, s * 0.54, 20); line('#c2302a', [[0.54, 0.63], [0.58, 0.68], [0.63, 0.7], [0.68, 0.68], [0.71, 0.63]], 16);
    line('#f2b020', [[0.9, 0.35], [0.9, 0.5]]); line('#f2b020', [[0.83, 0.42], [0.97, 0.42]]); line('#8a3ab0', [[0.15, 0.62], [0.28, 0.7], [0.16, 0.76], [0.28, 0.8]]);
  },
  station: (g, s, r) => { planks(g, s, r, 8, ['#8c7256', '#9d8264', '#776048', '#a88c6c'], '#35281c'); speck(g, s, r, 500, ['rgba(230,220,200,.22)'], 3, 16); speck(g, s, r, 64, ['#3a2c20'], 6, 8); },
  tower: (g, s, r) => {
    rect(g, '#252a48', 0, 0, s, s);
    const n = 9, d = s / n;
    for (let j = n; j >= -1; j--) for (let i = -1; i <= n; i++) {
      // 端の列は反対側の列と同じ石にして、継ぎ目を消す
      const q = rng(((i + n) % n) * 31 + ((j + n) % n) * 977 + 5), x = (i + (((j % 2) + 2) % 2) * 0.5) * d, y = j * d;
      const path = (k) => { g.beginPath(); g.moveTo(x + 3 + k, y + k); g.lineTo(x + d - 3 - k, y + k); g.lineTo(x + d - 3 - k, y + d * 0.55); g.arc(x + d / 2, y + d * 0.55, d / 2 - 3 - k, 0, Math.PI); g.closePath(); };
      g.fillStyle = 'rgba(6,8,30,.55)'; g.save(); g.translate(0, 6); path(0); g.fill(); g.restore();
      g.fillStyle = ['#4a5a8c', '#5b6ea6', '#3a4874', '#6a78a8', '#52708e', '#5e5a8e', '#465a80', '#76829e'][Math.floor(q() * 8)]; path(0); g.fill();
      g.save(); path(0); g.clip();
      const v = g.createLinearGradient(0, y, 0, y + d); v.addColorStop(0, 'rgba(10,12,44,.42)'); v.addColorStop(0.35, 'rgba(10,12,44,0)'); v.addColorStop(1, 'rgba(190,206,255,.2)'); g.fillStyle = v; g.fillRect(x, y, d, d);
      for (let k = 0; k < 26; k++) dot(g, q() < 0.5 ? 'rgba(200,212,250,.14)' : 'rgba(12,14,40,.2)', x + q() * d, y + q() * d, 1 + q() * 4);
      if (q() < 0.3) for (let k = 0; k < 22; k++) dot(g, ['#4f7a4e', '#6a9050', '#3c6048'][k % 3], x + d * 0.15 + q() * q() * d * 0.8, y + d * 0.08 + q() * q() * d * 0.5, 2 + q() * 5);
      if (q() < 0.16) { g.strokeStyle = 'rgba(12,14,40,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + q() * d, y); g.lineTo(x + d * 0.4 + q() * d * 0.2, y + d * 0.4); g.lineTo(x + q() * d, y + d * 0.8); g.stroke(); }
      g.restore();
      g.strokeStyle = 'rgba(200,216,255,.38)'; g.lineWidth = 3; g.beginPath(); g.arc(x + d / 2, y + d * 0.55, d / 2 - 6, 0.25, Math.PI - 0.25); g.stroke();
      if (q() < 0.35) for (let k = 0; k < 6; k++) dot(g, k % 2 ? '#5a8450' : '#436a48', x + q() * d, y + d * 0.02 + q() * 5, 2 + q() * 3.5);
    }
  },
  nest: (g, s, r) => { planks(g, s, r, 12, ['#b0704a', '#c4855a', '#9a5c3a'], '#4a2a18'); },
  table: (g, s) => { rect(g, '#fbf6ea', 0, 0, s, s); g.globalAlpha = 0.6; for (let i = 0; i < 8; i++) { rect(g, '#d8434a', i * s / 8, 0, s / 16, s); rect(g, '#d8434a', 0, i * s / 8, s, s / 16); } g.globalAlpha = 1;
    for (const v of [s / 4, s * 3 / 4]) for (const [d, c] of [[-9, 'rgba(255,255,255,.55)'], [9, 'rgba(110,60,70,.2)']]) { rect(g, c, v + d - 7, 0, 14, s); rect(g, c, 0, v * 0.7 + d, s, 9); } },
  cloth: (g, s) => { for (let i = 0; i < 8; i++) rect(g, i % 2 ? '#fff4de' : '#d9433c', i * s / 8, 0, s / 8, s); g.fillStyle = 'rgba(0,0,0,.07)'; for (let j = 0; j < 40; j++) g.fillRect(0, j * s / 40, s, 4); },
  // 大小の角丸の石。上と左に光、下と右に影
  cobble: (g, s, r) => {
    rect(g, '#5c5450', 0, 0, s, s);
    for (let j = 0; j < 14; j++) for (let x = (j % 2) * 14; x < s - 6;) {
      let w = s / 14 * (0.8 + r() * 0.7); if (s - x - w < 24) w = s - x;
      const y = j * s / 14, h = s / 14, c = ['#a99c8e', '#b8aa98', '#948a80', '#c2b4a0', '#a6928a', '#9ca09c'][Math.floor(r() * 6)];
      const one = (col, dx, dy, k) => { g.fillStyle = col; g.beginPath(); g.roundRect(x + 2 + dx, y + 2 + dy, w - 4 - k, h - 4 - k, 9 + r() * 4); g.fill(); };
      one('#4a423e', 2, 3, 0); one('#d8ccbc', 0, 0, 0); one(c, 2, 2, 3);
      x += w;
    }
    speck(g, s, r, 900, ['rgba(60,50,45,.22)', 'rgba(255,250,235,.25)'], 1, 3); speck(g, s, r, 60, ['rgba(120,160,80,.55)'], 2, 6);
  },
};
const WALL = {
  bakery: (g, s, r) => { rect(g, '#efd9b0', 0, 0, s, s); for (let j = 0; j < 10; j++) for (let i = -1; i < 5; i++) if (j > 5 || r() < 0.12) rect(g, ['#c4613f', '#b4553a', '#d2714a'][Math.floor(r() * 3)], (i + (j % 2) * 0.5) * s / 5 + 4, j * s / 10 + 4, s / 5 - 8, s / 10 - 8); },
  flower: (g, s, r) => { rect(g, '#7fb8a4', 0, 0, s, s); for (let i = 0; i < 10; i++) rect(g, '#6ea792', i * s / 10, 0, 8, s); for (let i = 0; i < 30; i++) { const x = r() * s, y = r() * s; for (let k = 0; k < 5; k++) dot(g, '#ffe4ea', x + 12 * Math.cos(k * TAU / 5), y + 12 * Math.sin(k * TAU / 5), 9); dot(g, '#f2b020', x, y, 7); } },
  books: (g, s, r) => { rect(g, '#4a2a18', 0, 0, s, s); for (let j = 0; j < 4; j++) { let x = 6; while (x < s - 20) { const w = 18 + r() * 26, h = s / 4 * (0.6 + r() * 0.3); if (r() < 0.93) { rect(g, ['#a8323c', '#2f6a5a', '#d9a03e', '#34508c', '#e8dcc0', '#6e3a62'][Math.floor(r() * 6)], x, (j + 1) * s / 4 - 14 - h, w - 3, h); rect(g, 'rgba(255,240,200,.6)', x + 3, (j + 1) * s / 4 - h, w - 9, 6); } x += w; } rect(g, '#8a5630', 0, (j + 1) * s / 4 - 14, s, 14); } },
  tailor: (g, s) => { rect(g, '#e8b64c', 0, 0, s, s); for (let i = 0; i < 8; i++) { rect(g, '#f2ca6a', i * s / 8, 0, s / 16, s); rect(g, '#c4642f', i * s / 8 + s / 11, 0, 6, s); } },
  music: (g, s) => { rect(g, '#27386a', 0, 0, s, s); g.strokeStyle = '#9fb4e8'; g.lineWidth = 3; for (let j = 0; j < 3; j++) { for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(0, s * (0.12 + j * 0.33) + k * 18); g.lineTo(s, s * (0.12 + j * 0.33) + k * 18); g.stroke(); } for (let i = 0; i < 7; i++) { const x = (i + 0.4) * s / 7, y = s * (0.12 + j * 0.33) + ((i * 3 + j * 2) % 8) * 9; dot(g, '#f2d27a', x, y, 13); rect(g, '#f2d27a', x + 9, y - 60, 5, 60); } } },
  crayon: (g, s, r) => { FLOOR.fair(g, s, r); },
  attic: (g, s, r) => { planks(g, s, r, 9, ['#6d5640', '#7c644c', '#5c4834'], '#241a10'); },
};
const tex = (k, table, size = 1024) => pic(k + (table === WALL ? '-w' : ''), size, table[k]);

// ---- 材料 ----
const std = (k, o) => once('m-' + k, () => new THREE.MeshStandardMaterial(o));
const paintMat = () => once('m-paint', () => kiji.on(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), 'plaster', { scale: 0.5, tone: 0.1, bump: 0.12, wear: 0, dirt: '#6a6070' }));
// 生地ごとの材質。形に tag を付けておくと parts() が分けてまとめる
const KM = {
  paint: paintMat,
  cloth: () => once('m-kc', () => kiji.cloth('#ffffff', { vertexColors: true, scale: 1.3, tone: 0.3, bump: 0.45, dirt: '#2a2030' })),
  wood: () => once('m-kw', () => kiji.wood('#ffffff', { vertexColors: true, clearcoat: 0.15, scale: 0.6, tone: 0.55 })),
  plaster: () => once('m-kp', () => kiji.plaster('#ffffff', { vertexColors: true, scale: 0.42, tone: 0.42, bump: 0.9, wear: 0, dirt: '#8a6a50' })),
  stone: () => once('m-ks', () => kiji.stone('#ffffff', { vertexColors: true, scale: 0.6, tone: 0.45, bump: 0.9 })),
  brass: () => once('m-kb', () => kiji.brass('#ffffff', { vertexColors: true, metalness: 0.6, scale: 0.9 })),
  gloss: () => once('m-kg', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 })),
  brick: () => once('m-kr', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: brickTex(), bumpMap: brickTex(), bumpScale: 2.5 })),
  tile: () => once('m-kt', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, map: tileTex(), bumpMap: tileTex(), bumpScale: 2 })),
  pave: () => once('m-kv', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map: slabTex(), bumpMap: slabTex(), bumpScale: 2 })),
  pane: () => paneMat(),
  lamp: () => lampMat(),
  paper: () => once('m-kpp', () => kiji.paper('#ffffff', { vertexColors: true })),
  roomlamp: () => roomLamp(),
  leaf: () => once('m-kl', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, emissive: lin('#16240a'), side: THREE.DoubleSide })),
};
const tag = (k, g) => { g.userData.k = k; return g; };
// 場所ごとに分けてまとめる。画面の外は描かれない
const SPAN = 18, mid = new THREE.Vector3();
const parts = (list, cast = true, fixed, span = SPAN) => {
  const by = new Map(), o = new THREE.Group();
  for (const g of list) {
    g.computeBoundingBox(); g.boundingBox.getCenter(mid);
    const k = fixed || g.userData.k || 'paint', key = k + ':' + Math.floor(mid.x / span) + ',' + Math.floor(mid.z / span);
    if (!by.has(key)) by.set(key, [k, []]);
    by.get(key)[1].push(g);
  }
  for (const [k, v] of by.values()) o.add(mesh(v, typeof k === 'string' ? KM[k]() : k, cast));
  return o;
};
// 大きさに合わせて模様の繰り返しを決める箱
const ubox = (c, w, h, d, p, pu = 2, pv = 2, rot) => {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [a, b] = size[i >> 2]; uv.setXY(i, uv.getX(i) * a / pu, uv.getY(i) * b / pv); }
  return shape(g, c, p, rot);
};
// 三角と四角の面。out の側が表
const V = (a) => new THREE.Vector3(...a);
const face = (c, pts, uvs, out) => {
  const n = V(pts[1]).sub(V(pts[0])).cross(V(pts[2]).sub(V(pts[0]))), flip = n.dot(V(out)) < 0;
  const order = pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  if (flip) for (let i = 0; i < order.length; i += 3) [order[i + 1], order[i + 2]] = [order[i + 2], order[i + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => pts[i]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => uvs[i]), 2));
  g.computeVertexNormals();
  const col = lin(c), a = new Float32Array(order.length * 3);
  for (let i = 0; i < order.length; i++) col.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
// 切妻屋根。瓦の面、軒、破風の板。along は棟の向き
const gable = (list, { x, z, top, w, rh, col, wall, wk, trim, along = 'z', ov = 0.24, tk = 'tile' }) => {
  const P = (a, y, b) => (along === 'z' ? [x + a, y, z + b] : [x + b, y, z + a]);
  const run = w / 2 + ov, drop = ov * rh / (w / 2), L = Math.hypot(run, rh + drop), D = w / 2 + 0.18, ang = Math.atan2(rh + drop, run);
  for (const s of [-1, 1]) {
    const e = top - drop, r0 = top + rh;
    list.push(tag(tk, face(col, [P(s * run, e, -D), P(s * run, e, D), P(0, r0, D), P(0, r0, -D)], [[0, 0], [D * 2 / 1.2, 0], [D * 2 / 1.2, L / 0.42], [0, L / 0.42]], P(s, 1, 0).map((v, i) => v - [x, 0, z][i]))));
    list.push(tag('wood', box(trim, ...(along === 'z' ? [0.07, 0.11, D * 2] : [D * 2, 0.11, 0.07]), P(s * run, e - 0.05, 0))));
    for (const t of [-1, 1]) list.push(tag('wood', box(trim, ...(along === 'z' ? [L, 0.11, 0.08] : [0.08, 0.11, L]), P(s * run / 2, (e + r0) / 2 - 0.03, t * D), along === 'z' ? [0, 0, -s * ang] : [s * ang, 0, 0])));
  }
  for (const t of [-1, 1]) if (wall) list.push(tag(wk, face(wall, [P(-w / 2, top, t * w / 2), P(w / 2, top, t * w / 2), P(0, top + rh, t * w / 2)], [[0, 0], [w / 2, 0], [w / 4, rh / 2]], along === 'z' ? [0, 0, t] : [t, 0, 0])));
  list.push(tag(tk, ubox(col, ...(along === 'z' ? [0.18, 0.12, D * 2 + 0.06] : [D * 2 + 0.06, 0.12, 0.18]), P(0, top + rh + 0.03, 0), 0.4, 0.42)));
};
// 葉の束でできた木。n 枚の葉を冠の表に散らす
const canopy = (r, c, R, n, tones, size = 0.2) => {
  const pos = [], nor = [], uv = [], col = [], q = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), C = V(c);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 1.75, th = i * 2.39996, ry = Math.sqrt(1 - y * y), out = new THREE.Vector3(Math.cos(th) * ry, y, Math.sin(th) * ry);
    const rr = R * (0.72 + r() * 0.38);
    q.copy(out).multiplyScalar(rr); q.y *= 0.85; q.add(C);
    a.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(out).normalize().multiplyScalar(size * (0.8 + r() * 0.5));
    b.crossVectors(out, a).multiplyScalar(0.62);
    const tip = out.clone().multiplyScalar(size * 0.35);
    const t = lin(tones[Math.floor(r() * tones.length)]).multiplyScalar(0.78 + 0.3 * (y + 0.75) / 1.75 + r() * 0.12);
    const P = [q.clone().add(a).add(tip), q.clone().add(b), q.clone().sub(a), q.clone().sub(b)];
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(P[k].x, P[k].y, P[k].z); const m = out.clone().addScaledVector(q.clone().sub(C).normalize(), 0.3).add(new THREE.Vector3(0, 0.35, 0)).normalize(); nor.push(m.x, m.y, m.z); uv.push(0, 0); col.push(t.r, t.g, t.b); }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
  return tag('leaf', g);
};
// 歩道の敷石
const slabTex = () => pic('slab', 256, (g, s, r) => {
  rect(g, '#8c847c', 0, 0, s, s);
  for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const t = 205 + Math.floor(r() * 50); rect(g, `rgb(${t},${t - 4},${t - 10})`, (i + (j % 2) * 0.5) * s / 4 + 3, j * s / 4 + 3, s / 4 - 6, s / 4 - 6); }
  speck(g, s, r, 300, ['rgba(90,80,70,.25)', 'rgba(255,255,255,.3)'], 1, 3);
});
const brickTex = () => pic('brickwall', 512, (g, s, r) => { rect(g, '#d8d0c6', 0, 0, s, s); for (let j = 0; j < 10; j++) for (let i = -1; i < 5; i++) { const x = (i + (j % 2) * 0.5) * s / 5, y = j * s / 10; rect(g, ['#ffffff', '#e2d2c6', '#c4ada0', '#f4e6da', '#a89084'][Math.floor(r() * 5)], x + 4, y + 4, s / 5 - 8, s / 10 - 8); rect(g, 'rgba(60,30,20,.35)', x + 4, y + s / 10 - 9, s / 5 - 8, 5); rect(g, 'rgba(255,255,255,.5)', x + 4, y + 4, s / 5 - 8, 3); } });
// 瓦 1 列。下の端が丸く、下ほど影
const tileTex = () => pic('rooftile', 256, (g, s, r) => {
  rect(g, '#b4aaa6', 0, 0, s, s);
  for (let i = 0; i < 6; i++) {
    const x = i * s / 6, q = g.createLinearGradient(x, 0, x + s / 6, 0), t = 200 + Math.floor(r() * 55);
    q.addColorStop(0, `rgb(${t - 70},${t - 74},${t - 74})`); q.addColorStop(0.4, `rgb(${t},${t},${t})`); q.addColorStop(1, `rgb(${t - 55},${t - 60},${t - 60})`);
    g.fillStyle = q; g.beginPath(); g.moveTo(x + 2, 0); g.lineTo(x + s / 6 - 2, 0); g.lineTo(x + s / 6 - 2, s * 0.72); g.arc(x + s / 12, s * 0.72, s / 12 - 2, 0, Math.PI); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,20,20,.6)'; g.lineWidth = 5; g.stroke();
  }
});
// 窓・鎧戸・扉・看板をまとめた 1 枚。glow は同じ並びの灯りの絵
const SLOTS = 8;
const atlas = (glow) => {
  const t = once('atlas' + glow, () => canvasTex(2048, (g) => {
    const s = 256, r = rng(5);
    rect(g, '#000000', 0, 0, 2048, 2048);
    g.save(); g.scale(1, 8);
    for (let k = 0; k < 4; k++) {
      const x = k * s;
      if (!glow) { rect(g, '#f6efe0', x, 0, s, s); rect(g, '#b9a892', x + 14, 14, s - 28, s - 28); }
      const q = g.createLinearGradient(x, 28, x, 228);
      if (glow) { q.addColorStop(0, '#ffd27a'); q.addColorStop(1, '#e8802a'); } else { q.addColorStop(0, '#2c3c54'); q.addColorStop(0.55, '#4a6480'); q.addColorStop(1, '#7890a4'); }
      g.fillStyle = q; g.fillRect(x + 28, 28, s - 56, s - 56);
      if (!glow) { rect(g, 'rgba(10,14,30,.55)', x + 28, 28, s - 56, 22); rect(g, 'rgba(10,14,30,.4)', x + 28, 28, 16, s - 56); g.fillStyle = 'rgba(220,240,255,.35)'; g.beginPath(); g.moveTo(x + 60, 228); g.lineTo(x + 140, 28); g.lineTo(x + 178, 28); g.lineTo(x + 98, 228); g.fill(); }
      if (k === 1) for (const [a, d] of [[28, 1], [228, -1]]) { g.fillStyle = glow ? '#a8381c' : '#c9424a'; g.beginPath(); g.moveTo(x + a, 28); g.lineTo(x + a + d * 80, 28); g.quadraticCurveTo(x + a + d * 30, 110, x + a + d * 24, 228); g.lineTo(x + a, 228); g.fill(); }
      if (k === 3) { rect(g, glow ? '#ffe4b0' : '#f4ecd8', x + 28, 28, s - 56, 60); for (let i = 0; i < 9; i++) dot(g, glow ? '#ffe4b0' : '#f4ecd8', x + 38 + i * 23, 88, 13); dot(g, glow ? '#3a1c08' : '#4f8a48', x + 90, 180, 28); dot(g, glow ? '#3a1c08' : '#76b05a', x + 112, 164, 20); rect(g, glow ? '#3a1c08' : '#b0603a', x + 70, 192, 62, 36); }
      const bar = glow ? '#2a1408' : '#f6efe0';
      rect(g, bar, x + s / 2 - 7, 28, 14, s - 56); rect(g, bar, x + 28, k === 2 ? 90 : 120, s - 56, 12); if (k === 2) rect(g, bar, x + 28, 158, s - 56, 12);
      if (!glow) rect(g, 'rgba(60,40,20,.35)', x, s - 12, s, 12);
    }
    if (!glow) {
      // 鎧戸
      rect(g, '#d8d8d8', 4 * s, 0, s, s); for (let j = 0; j < 11; j++) { rect(g, '#f4f4f4', 4 * s + 34, 24 + j * 19, s - 68, 11); rect(g, '#6a6a6a', 4 * s + 34, 35 + j * 19, s - 68, 6); } rect(g, '#ffffff', 4 * s + 10, 6, 14, s - 12); rect(g, '#9a9a9a', 5 * s - 24, 6, 14, s - 12);
      // 扉
      rect(g, '#e8e8e8', 5 * s, 0, s, s); for (let i = 0; i < 5; i++) { rect(g, i % 2 ? '#c8c8c8' : '#d8d8d8', 5 * s + i * 52, 0, 50, s); rect(g, '#707070', 5 * s + i * 52 + 49, 0, 4, s); } rect(g, '#606060', 5 * s, 0, s, 14); dot(g, '#fff0b0', 5 * s + 200, 140, 16);
      // 看板(パンと花)
      for (const k of [6, 7]) { rect(g, '#5a3418', k * s, 0, s, s); rect(g, '#f4e4bc', k * s + 16, 16, s - 32, s - 32); }
      g.fillStyle = '#c9803a'; g.beginPath(); g.ellipse(6 * s + 128, 134, 88, 62, 0, 0, TAU); g.fill(); g.strokeStyle = '#7a4418'; g.lineWidth = 12; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(6 * s + 108 + i * 40, 96); g.lineTo(6 * s + 148 + i * 40, 150); g.stroke(); }
      for (let i = 0; i < 6; i++) dot(g, '#d8485a', 7 * s + 128 + 44 * Math.cos(i * TAU / 6), 108 + 44 * Math.sin(i * TAU / 6), 34); dot(g, '#f2b020', 7 * s + 128, 108, 30); rect(g, '#3a7a40', 7 * s + 120, 180, 16, 50);
    }
    g.restore();
  }));
  return t;
};
// atlas の k 番の絵を貼った板
const card = (c, w, h, p, k, ry = 0, rx = 0) => shape(once(`card${w},${h},${k}`, () => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + 0.012 + uv.getX(i) * 0.976) / SLOTS); return g; }), c, p, [rx, ry, 0]);
const paneOpts = () => ({ vertexColors: true, roughness: 0.3, map: atlas(0), emissive: lin('#ffffff'), emissiveMap: atlas(1), emissiveIntensity: 0 });
const paneMat = () => std('pane', paneOpts());
const roomLamp = () => once('m-rl', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: lin('#ffffff'), emissiveIntensity: 1 }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; return m; });
// ふちの消える煙。いつもカメラを向く板
const puffTex = () => pic('puff', 128, (g, s, r) => {
  for (let i = 0; i < 11; i++) {
    const x = s / 2 + (r() - 0.5) * s * 0.42, y = s / 2 + (r() - 0.5) * s * 0.42, R = s * (0.13 + r() * 0.15);
    const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2);
  }
});
const puffMat = (color, opacity) => new THREE.MeshBasicMaterial({ map: puffTex(), color, transparent: true, opacity, depthWrite: false, fog: false });
const facing = () => once('facing', () => { const o = new THREE.Object3D(); o.lookAt(1, 0.98, 1); return o.quaternion.clone(); });
const soft = () => pic('pool', 128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#ffffff'); q.addColorStop(0.5, '#606060'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
const addMat = (color, o) => new THREE.MeshBasicMaterial({ map: soft(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });
const glowMat = () => std('glow', { color: '#000000', emissive: lin('#ffc46a'), emissiveIntensity: 0.15 });
const lampMat = () => std('lamp', { color: '#fff2d0', emissive: lin('#ffb850'), emissiveIntensity: 0.4 });
const floorMat = (k) => once('m-f-' + k, () => {
  const m = new THREE.MeshStandardMaterial({ map: tex(FLOOR[k] ? k : 'main', FLOOR), vertexColors: true, roughness: k === 'slide' ? 0.3 : k === 'tower' ? 0.34 : 0.72 });
  const [kind, o] = FEEL[k] || ['stone', { scale: 0.45 }];
  return kiji.on(m, kind, { wear: 0, dirt: '#5a4a50', tone: 0.2, ...o });
});
const FEEL = { main: ['stone', { scale: 0.7, tone: 0.28, bump: 1 }], parlor: ['wood', { up: false }], leaf: ['wood', {}], station: ['wood', {}], nest: ['wood', {}], belt: ['cloth', { scale: 0.9, bump: 0.8 }], sweets: ['cloth', { scale: 0.9, bump: 0.8 }], table: ['cloth', { scale: 0.8, bump: 0.7, tone: 0.14 }], cloth: ['cloth', { scale: 0.8, bump: 0.8 }], court: ['marble', { scale: 0.3 }], fair: ['paper', { scale: 0.4 }], tower: ['glaze', { scale: 0.4, bump: 0.9, tone: 0.22 }], slide: ['wood', {}] }
const SIDE = { main: '#c9714c', cloth: '#d9433c', awning: '#d9433c', leaf: '#6f9a6a', parlor: '#8a3a32', belt: '#b0905c', sweets: '#d98a3a', slide: '#3a1c14', court: '#46609a', fair: '#7ab0a0', station: '#a8794e', tower: '#8a4a48', nest: '#8a5238', table: '#b0563c' };
const sideMat = (k) => std('s-' + k, { color: SIDE[k] || '#a5563f', map: pic('brick', 512, (g, s, r) => {
  rect(g, '#b4a594', 0, 0, s, s);
  const bw = s / 6, bh = s / 12;
  for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) {
    const q = rng(((i + 6) % 6) * 17 + j * 131 + 3), x = (i + (j % 2) * 0.5) * bw + 3, y = j * bh + 3, w = bw - 6, h = bh - 6;
    rect(g, 'rgba(40,20,16,.45)', x + 2, y + 3, w, h);
    rect(g, ['#ffffff', '#f3e6da', '#dccbbc', '#ffece0', '#c4ada0', '#eedfd0', '#a8928c'][Math.floor(q() * 7)], x, y, w, h);
    rect(g, 'rgba(255,255,255,.4)', x, y, w, 3); rect(g, 'rgba(60,24,20,.22)', x, y + h - 6, w, 6);
    for (let k = 0; k < 16; k++) dot(g, q() < 0.6 ? 'rgba(70,30,24,.2)' : 'rgba(255,255,255,.3)', x + 4 + q() * (w - 8), y + 4 + q() * (h - 8), 1 + q() * 2.5);
    if (q() < 0.12) for (let k = 0; k < 12; k++) dot(g, 'rgba(70,100,50,.55)', x + q() * w, y + h - q() * 8, 2 + q() * 3);
  }
}), roughness: 0.85, side: THREE.DoubleSide });

// ---- 形 ----
// 尖り屋根にも瓦の段が並ぶ
const tiled = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 5); return g; };
const O = new THREE.Object3D();
const shape = (g, c, p, rot, sc) => {
  O.position.set(...p); O.rotation.set(...(rot || [0, 0, 0])); if (Array.isArray(sc)) O.scale.set(...sc); else O.scale.setScalar(sc ?? 1); O.updateMatrix();
  const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(O.matrix);
  const col = lin(c), n = q.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return q;
};
const box = (c, w, h, d, p, rot) => shape(once(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, p, rot);
const rod = (c, r0, r1, h, p, rot, k = Math.max(r0, r1) < 0.1 ? 5 : Math.max(r0, r1) < 0.2 ? 5 : 7) => shape(once(`c${r0},${r1},${h},${k}`, () => new THREE.CylinderGeometry(r0, r1, h, k)), c, p, rot);
const orb = (c, r, p, sc) => shape(r < 0.05 ? once('gem', () => new THREE.OctahedronGeometry(1)) : r < 0.1 ? once('ico0', () => new THREE.IcosahedronGeometry(1, 0)) : r > 0.24 ? once('orb', () => new THREE.SphereGeometry(1, 7, 5)) : r > 0.13 ? once('orb1', () => new THREE.SphereGeometry(1, 6, 4)) : once('orb2', () => new THREE.IcosahedronGeometry(1, 0)), c, p, null, Array.isArray(sc) ? sc.map((v) => v * r) : r * (sc ?? 1));
const ring = (c, R, r, p, rot, arc = TAU) => shape(once(`t${R},${r},${arc}`, () => new THREE.TorusGeometry(R, r, 4, 12, arc)), c, p, rot);
const mesh = (list, m = paintMat(), cast = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = cast; o.receiveShadow = true; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

// 猫。丸い胴と耳としっぽ
const cat = (p, c, yaw = 0.8, k = 1, curl) => {
  const ico = once('catball', () => new THREE.IcosahedronGeometry(1, 1)), ear = once('ear', () => new THREE.ConeGeometry(1, 1.6, 4));
  const list = curl ? [shape(ico, c, [0, 0.09, 0], null, [0.22, 0.11, 0.17]), shape(ico, c, [0.15, 0.13, 0.08], null, 0.095), shape(ear, c, [0.11, 0.22, 0.08], null, 0.035), shape(ear, c, [0.2, 0.22, 0.08], null, 0.035), box(c, 0.22, 0.05, 0.05, [-0.04, 0.05, 0.17], [0, 0.25, 0])]
    : [shape(ico, c, [0, 0.15, 0], null, [0.12, 0.17, 0.12]), shape(ico, c, [0, 0.38, 0.03], null, 0.11), shape(ear, c, [-0.065, 0.49, 0.03], [0, 0, 0.2], 0.042), shape(ear, c, [0.065, 0.49, 0.03], [0, 0, -0.2], 0.042), shape(ico, '#fff6e8', [0, 0.14, 0.085], null, [0.07, 0.1, 0.05]), box(c, 0.05, 0.3, 0.05, [0.17, 0.12, -0.04], [0, 0, -0.9]), shape(once('orb2', () => new THREE.IcosahedronGeometry(1, 0)), '#2a1a10', [-0.04, 0.4, 0.13], null, 0.018), shape(once('orb2', () => new THREE.IcosahedronGeometry(1, 0)), '#2a1a10', [0.04, 0.4, 0.13], null, 0.018)];
  const M = new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(k, k, k)).setPosition(...p);
  for (const g of list) g.applyMatrix4(M);
  return list;
};

// 木の人形の住人。face は向き(0 で +z)、sit は腰かけ、lift は腕の上げ方
const doll = (p, body, hair, o = {}) => {
  const [x, y, z] = p, h = o.h || 1, yaw = o.face ?? Math.PI / 4, list = [];
  const sleeve = '#' + lin(body).multiplyScalar(0.72).getHexString();
  const lathe = once('torso', () => new THREE.LatheGeometry([[0.27, 0], [0.245, 0.13], [0.17, 0.34], [0.2, 0.49], [0.13, 0.59], [0, 0.63]].map((q) => new THREE.Vector2(...q)), 7));
  const ball = once('head', () => new THREE.SphereGeometry(1, 6, 4)), tiny = once('orb2', () => new THREE.IcosahedronGeometry(1, 0));
  const up = o.lift ?? 0.35;
  list.push(tag('cloth', shape(lathe, body, [0, 0, 0], null, h)));
  list.push(tag('cloth', shape(once('collar', () => new THREE.CylinderGeometry(0.075, 0.13, 0.07, 7, 1, true)), '#fff4e4', [0, 0.595 * h, 0], null, h)));
  for (const s of [-1, 1]) {
    const hy = (0.25 + up * 0.3) * h, hz = (0.1 + up * 0.22) * h, a = new THREE.Vector3(s * 0.17 * h, 0.5 * h, 0), b = new THREE.Vector3(s * 0.2 * h, hy, hz), v = b.clone().sub(a);
    const arm = new THREE.CylinderGeometry(0.052 * h, 0.066 * h, v.length(), 5, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.clone().normalize())).translate(...a.addScaledVector(v, 0.5).toArray());
    list.push(tag('cloth', shape(arm, sleeve, [0, 0, 0])), shape(tiny, '#f3c9a0', [b.x, b.y - 0.02 * h, b.z + 0.015 * h], null, 0.065 * h));
    if (o.sit) list.push(tag('cloth', shape(once('leg', () => new THREE.CylinderGeometry(0.07, 0.07, 0.34, 6)), sleeve, [s * 0.1 * h, 0.05 * h, 0.27 * h], [Math.PI / 2, 0, 0], h)), shape(tiny, '#4a2a1a', [s * 0.1 * h, 0.04 * h, 0.47 * h], null, [0.075 * h, 0.06 * h, 0.1 * h]));
    const flat = once('gem', () => new THREE.OctahedronGeometry(1));
    list.push(shape(flat, '#2a1a10', [s * 0.082 * h, 0.8 * h, 0.198 * h], null, 0.03 * h), shape(flat, '#f09a8a', [s * 0.13 * h, 0.745 * h, 0.163 * h], null, [0.04 * h, 0.026 * h, 0.016 * h]));
  }
  list.push(shape(ball, '#f3c9a0', [0, 0.8 * h, 0], null, 0.21 * h), shape(ball, hair, [0, 0.875 * h, -0.045 * h], null, [0.228 * h, 0.172 * h, 0.222 * h]), shape(tiny, hair, [0, 0.76 * h, -0.11 * h], [0.6, 0, 0], [0.2 * h, 0.17 * h, 0.14 * h]));
  if (o.hat) list.push(rod(o.hat, 0.17 * h, 0.17 * h, 0.22 * h, [0, 1.08 * h, 0]), orb(o.hat, 0.2 * h, [0, 1.2 * h, 0], [1, 0.6, 1]));
  const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  for (const g of list) { const k = g.userData.k; g.applyMatrix4(M); g.userData.k = k; }
  return list;
};

// ---- 奥の壁。玉を隠すときは透ける ----
const walls = [], glows = [];
const wall = (group, anim, { axis, at, from, to, y, h = 3, look, decor = [], glow = [] }) => {
  const len = to - from, g = new THREE.BoxGeometry(axis === 'x' ? 0.16 : len, h, axis === 'x' ? len : 0.16);
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (axis === 'x' ? -pos.getZ(i) : pos.getX(i)) / 3, pos.getY(i) / 3 + 0.5);
  const own = (m) => { const q = m.clone(); q.transparent = true; q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; return q; };
  const m = own(std('w-' + look, { map: tex(look, WALL), roughness: 0.9 })), mats = [m];
  const o = new THREE.Mesh(g, m); o.receiveShadow = o.castShadow = true;
  o.position.set(axis === 'x' ? at - 0.08 : from + len / 2, y + h / 2, axis === 'x' ? from + len / 2 : at - 0.08); group.add(o);
  { const face = []; for (const u of [from + 0.07, to - 0.07]) face.push(tag('wood', box('#8a5a34', ...(axis === 'x' ? [0.08, h, 0.14] : [0.14, h, 0.08]), axis === 'x' ? [at + 0.03, y + h / 2, u] : [u, y + h / 2, at + 0.03])));
    face.push(tag('wood', box('#7a4a28', ...(axis === 'x' ? [0.07, 0.22, len] : [len, 0.22, 0.07]), axis === 'x' ? [at + 0.02, y + 0.11, from + len / 2] : [from + len / 2, y + 0.11, at + 0.02])));
    const w = own(KM.wood()); mats.push(w); group.add(mesh(face, w, false)); }
  const list = [box('#f6e7c8', axis === 'x' ? 0.26 : len, 0.12, axis === 'x' ? len : 0.26, [o.position.x, y + h, o.position.z]), ...decor];
  const d = own(paintMat()); mats.push(d); group.add(mesh(list, d));
  if (glow.length) { const l = own(paneMat()); mats.push(l); glows.push(l); group.add(mesh(glow, l, false)); }
  walls.push({ axis, at, from, to, y, h, mats });
};
const hides = (q, b) => {
  const k = q.at - (q.axis === 'x' ? b.x : b.z);
  if (k <= 0.05) return false;
  const u = (q.axis === 'x' ? b.z : b.x) + k, v = b.y + 0.98 * k;
  return u > q.from - 0.5 && u < q.to + 0.5 && v > q.y - 0.3 && v < q.y + q.h + 0.3;
};
// 壁の窓。夜に灯る側は glow へ
const pane = (axis, at, u, y, w, h, frame, decor, glow) => {
  const p = (du, dy, d) => (axis === 'x' ? [at + d, y + dy, u + du] : [u + du, y + dy, at + d]);
  const sz = (a, b, c) => (axis === 'x' ? [c, b, a] : [a, b, c]);
  glow.push(card('#ffffff', w + 0.12, h + 0.12, p(0, 0, 0.03), Math.abs(Math.round(u * 3)) % 4, axis === 'x' ? Math.PI / 2 : 0));
  for (const du of [-w / 2 - 0.05, w / 2 + 0.05]) decor.push(box(frame, ...sz(0.1, h + 0.18, 0.13), p(du, 0, 0.06)));
  decor.push(box(frame, ...sz(w + 0.34, 0.14, 0.18), p(0, h / 2 + 0.1, 0.08)), box(frame, ...sz(w + 0.34, 0.1, 0.32), p(0, -h / 2 - 0.09, 0.13)));
};

// 通る順の目印。4 番目は時刻（0 朝 1 昼 2 夕立 3 夜）
const ROUTE = [[27, 0, 29, 0], [25, 3, 20, 0], [16, 4, 20, 0.2], [7, 4, 20, 0.5], [7, 6, 12, 0.8], [6, 6, 7, 1], [0, 6.6, 6.5, 1.4], [-6, 7.2, 6.5, 2], [-6.5, 7.2, 0, 2], [-6.5, 10, -3, 2.3], [-7, 13, -6, 2.5], [-8, 16, -8, 2.8], [-13, 17.5, -9, 3], [-15, 18, -17, 3]];
const clock = { p: 0 };

export default {
  ground: GROUND, skirt: Infinity, dust: [0.12, 0.035, '#fff2c8'],
  floor: Object.fromEntries(Object.keys(SIDE).concat('wall').map((k) => [k, ['#ffffff', '#ffffff']])),
  rail: { color: '#f4e2b8', roughness: 0.35 }, trim: { color: '#f8e7bd', roughness: 0.3, metalness: 0.2 },
  mat: (k) => (k === 'awning' ? std('awning', { map: tex('cloth', FLOOR), vertexColors: false, roughness: 0.85, side: THREE.DoubleSide }) : floorMat(k)),
  side: (k) => sideMat(k),

  // 道を囲む塗り板。継ぎ目、丸い角、雨だれ、欠け
  rails(list) {
    const r = rng(53), pieces = [];
    const map = pic('rimboard', 512, (g, s, q) => {
      rect(g, '#fffdf8', 0, 0, s, s);
      for (let i = 0; i < 34; i++) { const x = q() * s, len = s * (0.15 + q() * q() * 0.6), w = 3 + q() * 7, v = g.createLinearGradient(0, 0, 0, len); v.addColorStop(0, 'rgba(120,96,74,.32)'); v.addColorStop(1, 'rgba(105,84,68,0)'); g.fillStyle = v; g.fillRect(x, 0, w, len); }
      const low = g.createLinearGradient(0, s * 0.62, 0, s); low.addColorStop(0, 'rgba(96,74,66,0)'); low.addColorStop(1, 'rgba(96,74,66,.42)'); g.fillStyle = low; g.fillRect(0, s * 0.62, s, s * 0.38);
      for (let i = 0; i < 700; i++) dot(g, q() < 0.7 ? 'rgba(120,96,70,.22)' : 'rgba(255,255,255,.7)', q() * s, q() * s, 1 + q() * q() * 6);
      for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(120,92,64,.28)'; g.lineWidth = 1.5; const y = q() * s, x = q() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + q() * 90, y + q() * 8 - 4); g.stroke(); }
    });
    const tones = ['#fbeac2', '#f2ddb0', '#fff1cf', '#e8d2a8', '#f8e4b6'];
    for (const q of list) {
      const [eu, ev] = q.e, c = new THREE.Vector3(...q.c), u = new THREE.Vector3(...q.u), v = new THREE.Vector3(...q.v), w = new THREE.Vector3(...q.w);
      const prof = [[-0.082, -ev], [-0.082, ev - 0.04], [-0.1, ev + 0.015], [-0.068, ev + 0.078], [0, ev + 0.1], [0.068, ev + 0.078], [0.1, ev + 0.015], [0.082, ev - 0.04], [0.082, -ev]];
      const n = Math.max(1, Math.round(eu * 2 / 1.95)), len = eu * 2 / n;
      for (let i = 0; i < n; i++) {
        const a = -eu + i * len + 0.012, b = -eu + (i + 1) * len - 0.012, tone = lin(tones[Math.floor(r() * tones.length)]), lift = r() * 0.008, off = r();
        const pos = [], col = [], uv = [];
        const P = (s, k, p) => c.clone().addScaledVector(u, s).addScaledVector(v, p[1] > -ev ? (p[1] - ev) * k + ev + lift : p[1]).addScaledVector(w, p[0] * k);
        const put = (p3, s, p, shade) => { pos.push(p3.x, p3.y, p3.z); col.push(tone.r * shade, tone.g * shade, tone.b * shade); uv.push(s * 0.42 + off, clamp((p[1] + ev) / (ev * 2 + 0.1))); };
        const rings = [[a, 0.82, 0.76], [a + 0.05, 1, 1], [b - 0.05, 1, 1], [b, 0.82, 0.76]];
        for (let j = 0; j < 3; j++) for (let k = 0; k < prof.length - 1; k++) {
          const [s0, k0, h0] = rings[j], [s1, k1, h1] = rings[j + 1], p = prof[k], m = prof[k + 1];
          for (const [s, kk, h, pp] of [[s0, k0, h0, p], [s0, k0, h0, m], [s1, k1, h1, m], [s0, k0, h0, p], [s1, k1, h1, m], [s1, k1, h1, p]]) put(P(s, kk, pp), s, pp, h);
        }
        for (const [s, rev] of [[a, true], [b, false]]) for (let k = 1; k < prof.length - 1; k++) {
          const tri = rev ? [prof[0], prof[k + 1], prof[k]] : [prof[0], prof[k], prof[k + 1]];
          for (const p of tri) put(P(s, 0.8, p), s, p, 0.55);
        }
        const g = new THREE.BufferGeometry();
        for (const [name, arr, size] of [['position', pos, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
        // 向きは左右の手に合わせる
        if (u.clone().cross(v).dot(w) < 0) for (const at of Object.values(g.attributes)) for (let t = 0; t < at.count; t += 3) for (let d = 0; d < at.itemSize; d++) { const x = at.array[(t + 1) * at.itemSize + d]; at.array[(t + 1) * at.itemSize + d] = at.array[(t + 2) * at.itemSize + d]; at.array[(t + 2) * at.itemSize + d] = x; }
        g.computeVertexNormals();
        pieces.push(g);
        if (r() < 0.36) {
          // 欠け。角から下地の木がのぞく
          const s = a + 0.1 + r() * (b - a - 0.2), e = r() < 0.5 ? -1 : 1, p = c.clone().addScaledVector(u, s).addScaledVector(v, ev + 0.03).addScaledVector(w, e * 0.086);
          const chip = shape(once('rimchip', () => new THREE.OctahedronGeometry(1)), r() < 0.5 ? '#b08a5c' : '#c4a474', [0, 0, 0]);
          const M = new THREE.Matrix4().makeBasis(u.clone().multiplyScalar(0.05 + r() * 0.07), v.clone().multiplyScalar(0.022 + r() * 0.022), w.clone().multiplyScalar(0.022)).setPosition(p);
          chip.applyMatrix4(M); pieces.push(chip);
        }
      }
    }
    return parts(pieces, true, std('rimboard', { map, vertexColors: true, roughness: 0.34, emissive: lin('#2a2418') }), 40);
  },

  mover(m, kit) {
    const g = new THREE.Group(), follow = () => { g.position.set(m.px, m.py, m.pz); };
    const at = () => { follow(); kit.anim.push(follow); return g; };
    if (m.skin === 'sack') { g.add(mesh([orb('#e6d2a8', 0.45, [0, 0.36, 0], [1, 0.95, 1]), rod('#e6d2a8', 0.2, 0.3, 0.2, [0, 0.76, 0]), ring('#8a5a30', 0.2, 0.04, [0, 0.72, 0], [Math.PI / 2, 0, 0]), box('#b5603e', 0.3, 0.2, 0.02, [0.3, 0.42, 0.3], [0, Math.PI / 4, 0])])); return at(); }
    if (m.skin === 'globe') { g.add(mesh([rod('#8a5630', 0.28, 0.34, 0.1, [0, 0.05, 0]), rod('#d9a03e', 0.04, 0.04, 0.25, [0, 0.2, 0]), orb('#4a86b8', 0.34, [0, 0.55, 0]), orb('#7ab55c', 0.2, [0.16, 0.63, 0.12]), orb('#7ab55c', 0.14, [-0.05, 0.45, 0.24]), ring('#d9a03e', 0.38, 0.025, [0, 0.55, 0], [0, -Math.PI / 4, 0.4])])); return at(); }
    if (m.skin === 'spool') { const r = m.r, c = r > 0.35 ? '#c9424a' : '#3f7ab8'; g.add(mesh([rod('#d8b27a', r, r, 0.12, [0, 0.06, 0], null, 20), rod(c, r * 0.75, r * 0.75, m.tall - 0.2, [0, m.tall / 2, 0], null, 20), rod('#d8b27a', r, r, 0.12, [0, m.tall - 0.06, 0], null, 20), ...[0.3, 0.5, 0.7].map((k) => ring('#ffffff', r * 0.76, 0.012, [0, m.tall * k, 0], [Math.PI / 2, 0, 0]))])); return at(); }
    if (m.skin === 'torso') { g.add(mesh([rod('#5a3218', 0.34, 0.4, 0.1, [0, 0.05, 0]), rod('#5a3218', 0.06, 0.06, 0.4, [0, 0.25, 0]), orb('#2f8a80', 0.3, [0, 0.62, 0], [1, 1.1, 0.9]), rod('#2f8a80', 0.2, 0.34, 0.35, [0, 0.9, 0]), orb('#2f8a80', 0.32, [0, 1.05, 0], [1.1, 0.6, 0.8]), rod('#d9a03e', 0.07, 0.09, 0.2, [0, 1.25, 0]), orb('#d9a03e', 0.09, [0, 1.4, 0]), ring('#f2d27a', 0.22, 0.025, [0, 0.82, 0], [Math.PI / 2, 0, 0])])); return at(); }
    if (m.skin === 'metronome') { const arm = new THREE.Group(); g.add(mesh([rod('#8a4a26', 0.08, 0.34, 0.66, [0, 0.33, 0], [0, Math.PI / 4, 0], 4), box('#f6e7c8', 0.06, 0.4, 0.06, [0.16, 0.32, 0.16])])); arm.add(mesh([box('#d9a03e', 0.035, 0.7, 0.035, [0, 0.35, 0]), box('#d9a03e', 0.14, 0.12, 0.14, [0, 0.5, 0])])); arm.position.set(0.2, 0.14, 0.2); g.add(arm); kit.anim.push((t) => { arm.rotation.z = 0.5 * Math.sin(t * 4); arm.rotation.x = -0.5 * Math.sin(t * 4); }); return at(); }
    if (m.skin === 'trunk') { g.add(mesh([box('#8a4a2c', 0.8, 0.7, 0.62, [0, 0.35, 0]), box('#d9a03e', 0.84, 0.08, 0.66, [0, 0.52, 0]), box('#d9a03e', 0.1, 0.72, 0.66, [-0.25, 0.36, 0]), box('#d9a03e', 0.1, 0.72, 0.66, [0.25, 0.36, 0])])); return at(); }
    if (m.skin === 'chimney') { g.add(mesh([ubox('#c8644a', m.r * 1.6, m.tall, m.r * 1.6, [0, m.tall / 2, 0], 1.1, 1.1)], KM.brick()));
      g.add(mesh([box('#b4a498', m.r * 2, 0.11, m.r * 2, [0, m.tall, 0]), ...[-1, 0, 1].flatMap((i) => [box('#8a7a74', 0.022, 0.006, m.r * 1.96, [i * m.r * 0.5 + 0.05, m.tall + 0.057, 0]), shape(once('chip', () => new THREE.CircleGeometry(1, 5)), '#c8bcac', [i * m.r * 0.6, m.tall + 0.06, (i ? -i : 1) * m.r * 0.66], [-Math.PI / 2, 0, i], [0.09, 0.05, 1])]), rod('#4a3c3c', 0.28, 0.3, 0.012, [0, m.tall + 0.062, 0], null, 12), box('#cbb79c', m.r * 1.76, 0.07, m.r * 1.76, [0, m.tall - 0.09, 0]), rod('#c97a4a', 0.14, 0.17, 0.34, [0, m.tall + 0.22, 0]), ring('#8a4a30', 0.14, 0.025, [0, m.tall + 0.39, 0], [Math.PI / 2, 0, 0]), box('#8a7a70', m.r * 1.66, 0.09, m.r * 1.66, [0, 0.05, 0])]));
      const puffs = [0, 1, 2, 3, 4].map(() => fx(new THREE.Mesh(once('pplane', () => new THREE.PlaneGeometry(1, 1)), puffMat('#dfe4f4', 0.5)))); g.add(...puffs);
      kit.anim.push((t) => puffs.forEach((q, i) => { const k = (t * 0.22 + i / 5) % 1; q.position.set(-k * 0.6 + Math.sin(k * 5 + i) * 0.1, m.tall + 0.55 + k * 1.7, -k * 0.6); q.quaternion.copy(facing()); q.rotateZ(i * 1.7 + k); q.scale.setScalar(0.45 + k * 1.1); q.material.opacity = 0.55 * Math.min(1, k * 6) * (1 - k); })); return at(); }
    if (m.skin === 'peel') {
      // 長い焼き板。打つと前へ跳ね上がる
      const paddle = new THREE.Group();
      paddle.add(mesh([rod('#d8a860', 0.85, 0.85, 0.07, [0, 0.035, 0], null, 28), ring('#8a5a30', 0.82, 0.035, [0, 0.07, 0], [Math.PI / 2, 0, 0]), box('#c99850', 1.3, 0.07, 0.16, [-1.3, 0.04, 0]), rod('#8a5a30', 0.09, 0.09, 0.5, [-1.9, 0.05, 0], [0, 0, Math.PI / 2])]));
      paddle.add(mesh([box('#fff2b0', 0.12, 0.02, 0.6, [0, 0.085, -0.05]), box('#fff2b0', 0.12, 0.02, 0.34, [-0.14, 0.085, -0.34], [0, -0.8, 0]), box('#fff2b0', 0.12, 0.02, 0.34, [0.14, 0.085, -0.34], [0, 0.8, 0])], lampMat(), false));
      g.add(paddle); g.position.set(m.x, m.y, m.z);
      let kick = -9;
      kit.anim.push((t, w) => { if (w.gears.includes(m) && w.ball.vy > 6 && Math.hypot(w.ball.x - m.x, w.ball.z - m.z) < 1.5) kick = t; paddle.rotation.x = -0.45 * Math.max(0, 1 - Math.abs(t - kick - 0.12) / 0.3); });
      return g;
    }
    if (m.skin === 'book') {
      const b = new THREE.Group(), L = m.len * 2, W = m.hw * 2;
      b.add(mesh([box('#2f6a5a', L + 0.1, 0.07, W + 0.34, [0, -0.19, 0]), box('#fbf3dc', L, 0.14, W + 0.2, [0, -0.085, 0]), ...[0, 1, 2, 3].flatMap((i) => [box('#d8c8a0', L + 0.004, 0.008, W + 0.204, [0, -0.14 + i * 0.033, 0])]), box('#c9424a', 0.16, 0.014, W + 0.25, [L * 0.06, -0.002, 0.04]), ...[-1, 1].map((e) => box('#2f6a5a', L, 0.14, 0.14, [0, 0.07, e * m.hw]))]));
      g.add(b, mesh([rod('#8a5630', 0.16, 0.16, W + 0.5, [0, -0.36, 0], [Math.PI / 2, 0, 0]), box('#6a3a1e', 0.3, 4.4 + m.y - 0.4, 0.3, [0, -(4.4 + m.y - 0.4) / 2 - 0.4, 0])]));
      { const page = new THREE.Mesh(new THREE.PlaneGeometry(L, W + 0.16).rotateX(-Math.PI / 2), std('page', { roughness: 0.8, map: pic('page', 1024, (c, s, r) => {
        const q = c.createLinearGradient(0, 0, s, 0);
        for (const [k, col] of [[0, '#d9c8a0'], [0.05, '#fff6e0'], [0.34, '#fdf3da'], [0.47, '#e4d2a8'], [0.5, '#8a6c44'], [0.53, '#e4d2a8'], [0.66, '#fdf3da'], [0.95, '#fff6e0'], [1, '#d9c8a0']]) q.addColorStop(k, col);
        c.fillStyle = q; c.fillRect(0, 0, s, s);
        for (let e = 0; e < 2; e++) for (let j = 0; j < 17; j++) { let px = s * (0.06 + e * 0.5); const end = px + s * 0.38 - (j % 6 === 5 ? s * 0.16 : 0), py = s * 0.09 + j * s * 0.05; while (px < end) { const w = 8 + r() * 26; rect(c, '#4a3828', px, py, Math.min(w, end - px), 13 + (r() < 0.2 ? 4 : 0)); px += w + 9; } }
        rect(c, '#fdf3da', s * 0.62, s * 0.56, s * 0.24, s * 0.3); c.strokeStyle = '#7a4a2a'; c.lineWidth = 7; c.strokeRect(s * 0.62, s * 0.56, s * 0.24, s * 0.3); dot(c, '#e8943c', s * 0.74, s * 0.74, 60); dot(c, '#e8943c', s * 0.74, s * 0.66, 42); rect(c, '#c9424a', s * 0.06, s * 0.03, s * 0.2, 16);
      }) })); page.position.y = -0.0015; page.receiveShadow = true; b.add(page); }
      g.position.set(m.x, m.y, m.z); kit.anim.push(() => { b.rotation.z = m.a; }); return g;
    }
    if (m.skin === 'sofa') {
      const seat = new THREE.Group();
      seat.add(mesh([rod('#c9424a', 0.85, 0.85, 0.18, [0, -0.02, 0], null, 28), ring('#f2d27a', 0.82, 0.05, [0, 0.07, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3, 4].map((i) => orb('#f2d27a', 0.07, [0.45 * Math.cos(i * TAU / 5), 0.07, 0.45 * Math.sin(i * TAU / 5)], [1, 0.4, 1]))]));
      g.add(seat, mesh([...[0, 1, 2, 3].map((i) => ring('#c8d0d8', 0.55, 0.045, [0, -0.1 - i * 0.02, 0], [Math.PI / 2, 0, 0])), box('#8a4a2c', 2, 0.9, 0.5, [-0.2, 0.3, -1.2]), box('#c9424a', 1.8, 0.55, 0.2, [-0.2, 0.6, -0.95]), box('#8a4a2c', 0.35, 0.6, 1.2, [-1.15, 0.3, -0.3])]));
      g.position.set(m.x, m.y, m.z); let kick = -9;
      kit.anim.push((t, w) => { if (w.ball.vy > 10 && Math.hypot(w.ball.x - m.x, w.ball.z - m.z) < 1.5) kick = t; const k = t - kick; seat.position.y = k < 0.8 ? Math.sin(k * 16) * 0.45 * (1 - k / 0.8) : 0; });
      return g;
    }
    if (m.skin === 'dumb') {
      const hw = m.hw, car = [box('#b5854e', hw * 2, m.th, hw * 2, [0, -m.th / 2, 0]), box('#d8b27a', 0.1, m.wall, hw * 2, [-hw + 0.05, m.wall / 2, 0]), box('#d8b27a', 0.1, m.wall, hw * 2, [hw - 0.05, m.wall / 2, 0])];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) car.push(box('#d9a03e', 0.07, 1.5, 0.07, [sx * (hw - 0.05), 0.75, sz * (hw - 0.05)]));
      for (const sx of [-1, 1]) car.push(box('#d9a03e', 0.07, 0.07, hw * 2, [sx * (hw - 0.05), 1.5, 0]));
      g.add(mesh(car)); at();
      const root = new THREE.Group(), rope = [], top = 17, low = m.a[1];
      for (const sx of [-1, 1]) rope.push(rod('#6a4a28', 0.035, 0.035, top - GROUND, [m.px + sx * 1.12, (top + GROUND) / 2, m.pz - 0.6]), box('#8a5630', 0.16, top - GROUND, 0.16, [m.px + sx * 1.14, (top + GROUND) / 2, m.pz - 1]));
      rope.push(box('#8a5630', 2.5, 0.18, 0.18, [m.px, top, m.pz - 1]), ring('#d9a03e', 0.36, 0.08, [m.px, top - 0.35, m.pz - 0.85], null), box('#8a5630', 2.3, 0.14, 2, [m.px, low - 1.6, m.pz]));
      root.add(g, mesh(rope)); return root;
    }
    return null;
  },

  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, y = G.h;
    g.add(mesh([rod('#ffffff', 1.25, 1.05, 0.06, [x, y + 0.03, z], null, 40), ring('#3a62c8', 1.12, 0.035, [x, y + 0.07, z], [Math.PI / 2, 0, 0]), ring('#d9a03e', 0.78, 0.02, [x, y + 0.068, z], [Math.PI / 2, 0, 0]),
      box('#cfd6dc', 0.11, 0.04, 1.2, [x - 1.5, y + 0.03, z + 0.4]), ...[-0.07, 0, 0.07].map((d) => box('#cfd6dc', 0.035, 0.04, 0.42, [x - 1.5 + d, y + 0.03, z - 0.38])), box('#cfd6dc', 0.11, 0.04, 1.4, [x + 1.5, y + 0.03, z]), orb('#cfd6dc', 0.18, [x + 1.5, y + 0.04, z - 0.75], [1, 0.3, 1.4])]));
    const halo = fx(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 48), lampMat())); halo.rotation.x = Math.PI / 2; halo.position.set(x, y + 0.09, z); g.add(halo);
    kit.anim.push((t) => halo.scale.setScalar(1 + 0.06 * Math.sin(t * 2.5)));
    return g;
  },

  check(c, i, kit) {
    const g = new THREE.Group(), [x, z] = c.at, y = c.h ?? 0;
    const lamp = fx(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), std('ck' + i, { color: '#fff2d0', emissive: lin('#ffb020'), emissiveIntensity: 0 })));
    const px = x - 1.2, pz = z - 1.2;
    g.add(mesh([rod('#4a3428', 0.035, 0.05, 0.9, [px, y + 0.45, pz]), rod('#d9a03e', 0.16, 0.05, 0.08, [px, y + 0.93, pz])]), lamp);
    lamp.position.set(px, y + 1.08, pz);
    kit.anim.push((t, w) => { lamp.material.emissiveIntensity = w.checkIndex >= i ? 3 : 0.05; });
    return g;
  },

  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H);
    for (const [k, c] of [[0, '#8fc4e8'], [0.4, '#cfe6ee'], [0.65, '#ffe3b8'], [1, '#e9a870']]) q.addColorStop(k, c);
    g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 8; k++) glow(r() * W, H * (0.08 + r() * 0.35), W * (0.05 + r() * 0.08), '255,250,235', 0.8, 0.45);
  },

  mood: (() => {
    const col = (a) => a.map((c) => lin(c));
    const HAZE = col(['#e8c9a8', '#bcd8ea', '#323c68', '#202a5c']), SUN = col(['#ffd9a0', '#fff4e0', '#a8bcf0', '#9cb0ff']), BG = col(['#ffffff', '#ffffff', '#4c5684', '#27315c']);
    const POW = [3.1, 3.2, 0.95, 1.3], ENV = [0.75, 0.85, 0.34, 0.45], BLOOM = [0.3, 0.25, 0.4, 0.55], c = new THREE.Color();
    return (t, w, { sun, rim, haze, bloom, scene, ball: b, dt }) => {
      let best = 1e9, to = 0;
      for (const [x, y, z, k] of ROUTE) { const d = (x - b.position.x) ** 2 + (z - b.position.z) ** 2 + (y - b.position.y) ** 2; if (d < best) { best = d; to = k; } }
      clock.p += (to - clock.p) * Math.min(1, Math.max(0.02, (dt || 0.016) * 2.5));
      const p = clock.p, i = Math.min(2, Math.floor(p)), f = p - i, at = (a) => a[i] + (a[i + 1] - a[i]) * f, mix = (a) => c.copy(a[i]).lerp(a[i + 1], f);
      haze.color.copy(mix(HAZE)); haze.far = 26 + Math.max(0, b.position.y - 4) * 1.5; // 高い所からは下の町まで見渡せる
      sun.color.copy(mix(SUN)); sun.intensity = at(POW); if (rim) rim.intensity = 1.2 + p * 0.4;
      if (scene) { scene.environmentIntensity = at(ENV); if (scene.background?.isTexture) scene.backgroundIntensity = mix(BG).r; }
      if (bloom) bloom.strength = at(BLOOM);
      const night = clamp(p - 1.4);
      const shower = clamp(1 - Math.abs(p - 2.3) * 1.6); // 外が暗いぶん部屋の灯りを強める
      glowMat().emissiveIntensity = 0.04 + night * 1.6 + shower; std('rooms').emissiveIntensity = night * 0.5 + shower * 0.5; lampMat().emissiveIntensity = 0.35 + night * 1.5 + shower;
      paneMat().emissiveIntensity = night * 0.95 + shower * 0.8; for (const m of glows) m.emissiveIntensity = night * 0.9 + shower * 0.8; roomLamp().emissiveIntensity = 0.6 + night * 1.6 + shower;
    };
  })(),

  build(kit) {
    const { group, anim, lv } = kit, r = rng(31), r2 = rng(97);
    walls.length = 0; glows.length = 0; clock.p = 0;
    const out = [], lights = [], warm = [], streaks = [];
    // ぬれた床に寝る灯りの映り
    const streak = (x, y, z, c, len = 3.4, wd = 0.45) => {
      streaks.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), '#' + lin(c).multiplyScalar(0.55).getHexString(THREE.LinearSRGBColorSpace), [x + 0.3, y, z + 0.3], [-Math.PI / 2, 0, Math.PI / 4], [len * 0.62, wd * 2.4, 1]));
    };
    anim.push((t, w) => { for (const q of walls) { const to = hides(q, w.ball) ? 0.16 : 1; for (const m of q.mats) { m.opacity += (to - m.opacity) * 0.18; m.depthWrite = m.opacity > 0.6; } } });

    // 足もとの建物は断面。部屋の暮らしが見える
    {
      const runs = new Map();
      for (const { a, b, open, cell } of lv.walls) {
        if (!open) continue;
        const alongZ = a[0] === b[0], front = alongZ ? Math.abs(a[0] - cell.x - 1) < 0.01 : Math.abs(a[2] - cell.z - 1) < 0.01;
        if (!front) continue;
        const key = (alongZ ? 'x' : 'z') + a[0 + (alongZ ? 0 : 2)];
        if (!runs.has(key)) runs.set(key, []);
        runs.get(key).push({ u: alongZ ? cell.z : cell.x, top: Math.min(a[1], b[1]) });
      }
      const back = [], stuff = [], glows = [], halos = [];
      const PAPER = ['#b8705c', '#557f9c', '#7c9452', '#c89c48', '#80639c', '#4c8c7c', '#a84c40', '#c4a478'];
      const placed = [];
      for (const [key, list] of runs) {
        const axis = key[0], at = +key.slice(1);
        list.sort((p, q) => p.u - q.u);
        const spans = [];
        for (const c of list) {
          const last = spans[spans.length - 1];
          if (last && last.to === c.u && Math.abs(last.top - c.top) < 0.5 && last.to - last.from < 3) { last.to = c.u + 1; last.top = Math.min(last.top, c.top); }
          else spans.push({ from: c.u, to: c.u + 1, top: c.top });
        }
        for (const q of spans) {
          const w = q.to - q.from, mid = q.from + w / 2, ry = axis === 'x' ? Math.PI / 2 : 0, front = axis === 'x' ? Math.PI / 2 : 0;
          // (面に沿う位置, 高さ, 面からの出)
          const P = (du, y, d) => (axis === 'x' ? [at + d, y, mid + du] : [mid + du, y, at + d]);
          const bx = (c, wu, h, wd, du, y, d) => box(c, ...(axis === 'x' ? [wd, h, wu] : [wu, h, wd]), P(du, y, d));
          for (let top = q.top - 0.25; top > GROUND + 1; top -= 2.3) {
            const low = Math.max(GROUND, top - 2.3), h = top - low, wp = PAPER[Math.floor(r() * PAPER.length)];
            const dab = (c, wu, hh, du, y) => shape(once('dab', () => new THREE.PlaneGeometry(1, 1)), c, P(du, y, 0.044), [0, ry, 0], [wu, hh, 1]);
            back.push(bx(wp, w - 0.08, h - 0.16, 0.03, 0, low + h / 2, 0.02));
            const pattern = Math.floor(r() * 3), light = '#' + lin(wp).lerp(lin('#ffffff'), 0.25).getHexString();
            if (pattern === 0) for (let i = 0; i < w * 3; i++) back.push(dab(light, 0.07, h - 0.3, -w / 2 + 0.2 + i * 0.33, low + h / 2));
            if (pattern === 1) for (let i = 0; i < w * 4; i++) for (let j = 0; j < 5; j++) { const y = low + 0.35 + j * 0.4; if (y < top - 0.15) back.push(dab(light, 0.07, 0.07, -w / 2 + 0.17 + i * 0.25 + (j % 2) * 0.1, y)); }
            back.push(bx('#3a2430', w - 0.1, 0.14, 0.02, 0, top - 0.15, 0.05), bx('#8a5a3a', w - 0.1, 0.2, 0.02, 0, low + 0.26, 0.05));
            stuff.push(tag('wood', bx('#f6e7c8', w, 0.16, 0.42, 0, low + 0.08, 0.2)), tag('wood', bx('#f6e7c8', 0.12, h, 0.34, -w / 2, low + h / 2, 0.17)), tag('wood', bx('#f6e7c8', 0.12, h, 0.34, w / 2, low + h / 2, 0.17)));
            if (h < 1.8) continue;
            const f = low + 0.16, here = P(0, low, 0), kind = [0, 2, 3, 1, 5, 4, 6, 7].map((k) => [k, Math.min(99, ...placed.filter((q) => q.k === k).map((q) => Math.hypot(q.p[0] - here[0], q.p[1] - here[1], q.p[2] - here[2]))) - placed.filter((q) => q.k === k).length * 0.15]).sort((a, b) => b[1] - a[1])[0][0], side = r() < 0.5 ? -1 : 1, e = side * Math.max(0, w / 2 - 0.62);
            // 部屋ごとの灯りの色。笠と、壁に広がる光
            const [glowC, shadeC] = [['#7a9cff', '#3a5a9a'], ['#ffb04a', '#c9424a'], ['#ff9a80', '#c86a5a'], ['#ffd070', '#4a7a5a'], ['#ffe6a8', '#2f6a5a'], ['#8ae0e8', '#e8f0f0'], ['#fff0d8', '#d9a03e'], ['#d8a0ff', '#6a4a80']][kind];
            const T = (k, g) => tag(k, g), wood = (g) => tag('wood', g), cl = (g) => tag('cloth', g);
            stuff.push(bx('#3a2a20', 0.025, 0.4, 0.025, -e * 0.25, top - 0.28, 0.24), shape(once('shade', () => new THREE.ConeGeometry(0.2, 0.17, 10, 1, true)), shadeC, P(-e * 0.25, top - 0.52, 0.24)));
            glows.push(orb(glowC, 0.085, P(-e * 0.25, top - 0.61, 0.24)));
            halos.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), glowC, P(-e * 0.25, top - 0.85, 0.065), [0, ry, 0], [Math.min(w, 2.1), 1.7, 1]));
            placed.push({ k: kind, p: here });
            const any = (list) => list[Math.floor(r() * list.length)], HAIR = ['#3a2a20', '#6a3a1a', '#c9602a', '#e8c468', '#1a1418'];
            const dollAt = (du, d, body, hair, o) => stuff.push(...doll(P(du, f, d), body, hair, { face: front, ...o }));
            const jar = (du, y, c) => stuff.push(T('gloss', rod(c, 0.06, 0.07, 0.15, P(du, y + 0.075, 0.14), null, 7)), wood(rod('#8a5a34', 0.045, 0.045, 0.04, P(du, y + 0.17, 0.14), null, 7)));
            if (kind === 0) {
              // 眠る。夜の窓、掛けぶとん、枕もとのろうそく
              stuff.push(wood(bx('#8a5630', 1.04, 0.16, 0.34, e, f + 0.17, 0.2)), wood(bx('#8a5630', 0.09, 0.62, 0.36, e + 0.54 * side, f + 0.31, 0.2)), wood(bx('#8a5630', 0.09, 0.36, 0.36, e - 0.54 * side, f + 0.18, 0.2)));
              for (let i = 0; i < 5; i++) stuff.push(cl(bx(i % 2 ? '#e8c468' : '#3a6ab8', 0.15, 0.14 + (i === 2 ? 0.05 : i % 2 * 0.02), 0.35, e + (0.34 - i * 0.16) * side, f + 0.32, 0.21)));
              stuff.push(cl(orb('#fffaf0', 0.13, P(e + 0.38 * side, f + 0.35, 0.2), [1, 0.6, 1.2])), orb('#f3c9a0', 0.12, P(e + 0.36 * side, f + 0.47, 0.22)), orb('#c9602a', 0.125, P(e + 0.39 * side, f + 0.52, 0.19), [1, 0.7, 1]), cl(rod('#c9424a', 0.001, 0.1, 0.22, P(e + 0.47 * side, f + 0.62, 0.2), [0, 0, -0.9 * side], 6)));
              stuff.push(T('pane', card('#9ab4ff', 0.5, 0.56, P(e - 0.15 * side, f + 1.18, 0.07), 1, ry)), wood(bx('#f6e7c8', 0.62, 0.07, 0.1, e - 0.15 * side, f + 0.86, 0.09)));
              stuff.push(...cat(P(e - 0.34 * side, f + 0.38, 0.24), '#e8943c', front + 0.5, 0.85, true));
            } else if (kind === 1) {
              // 料理。なべの湯気と、下げた道具
              stuff.push(T('brick', bx('#d07a5a', 0.56, 0.56, 0.32, e + 0.2 * side, f + 0.28, 0.2)), T('stone', bx('#e8dcc8', 0.66, 0.08, 0.36, e + 0.2 * side, f + 0.6, 0.21)), bx('#1a0c06', 0.24, 0.22, 0.03, e + 0.2 * side, f + 0.22, 0.37));
              glows.push(orb('#ff8a30', 0.07, P(e + 0.2 * side, f + 0.18, 0.37), [1.3, 1, 0.3]));
              stuff.push(T('brass', rod('#d89050', 0.15, 0.13, 0.19, P(e + 0.2 * side, f + 0.74, 0.21), null, 10)), T('brass', rod('#d89050', 0.02, 0.02, 0.14, P(e + 0.02 * side, f + 0.8, 0.21), [1.2, 0, 1.2 * side], 5)));
              for (let i = 0; i < 4; i++) stuff.push(orb('#f4f4fa', 0.05 + i * 0.022, P(e + 0.2 * side + Math.sin(i * 2) * 0.06, f + 0.92 + i * 0.13, 0.22)));
              stuff.push(T('brass', bx('#8a8a94', 0.6, 0.035, 0.035, e + 0.2 * side, f + 1.55, 0.12)));
              for (const [du, c2, rr] of [[-0.2, '#d89050', 0.11], [0.05, '#6a6a74', 0.085], [0.24, '#d89050', 0.065]]) stuff.push(T('brass', rod(c2, rr, rr, 0.03, P(e + 0.2 * side + du, f + 1.33, 0.12), axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], 10)), T('brass', bx(c2, 0.025, 0.16, 0.025, e + 0.2 * side + du, f + 1.47, 0.12)));
              dollAt(e - 0.38 * side, 0.26, '#f4f0e6', any(HAIR), { hat: '#ffffff', h: 0.86, lift: 0.9 });
              stuff.push(cl(bx(any(['#c9424a', '#3a6ab8', '#4f8a48']), 0.2, 0.26, 0.03, e - 0.38 * side, f + 0.22, 0.49)));
            } else if (kind === 2) {
              // 編み物。ひじ掛けいすのおばあさんと毛糸玉
              stuff.push(cl(bx('#3a8a7a', 0.56, 0.22, 0.34, e, f + 0.14, 0.2)), cl(bx('#3a8a7a', 0.56, 0.72, 0.1, e, f + 0.5, 0.08)), cl(bx('#2f7264', 0.1, 0.36, 0.36, e - 0.3, f + 0.24, 0.2)), cl(bx('#2f7264', 0.1, 0.36, 0.36, e + 0.3, f + 0.24, 0.2)));
              stuff.push(...doll(P(e, f + 0.24, 0.2), '#8a5a9a', '#e4e4ec', { face: front, h: 0.82, sit: true, lift: 0.5 }));
              for (let i = 0; i < 5; i++) stuff.push(cl(bx(i % 2 ? '#e8667a' : '#f4e4bc', 0.24, 0.06, 0.025, e, f + 0.52 - i * 0.055, 0.45 + i * 0.008)));
              stuff.push(T('brass', bx('#cfd6dc', 0.34, 0.014, 0.014, e - 0.04, f + 0.57, 0.47)), wood(rod('#a8743e', 0.16, 0.12, 0.15, P(e - 0.5 * side, f + 0.075, 0.24), null, 9)));
              for (const [du, dy, c2] of [[0, 0.18, '#e8667a'], [0.09, 0.14, '#f4c542'], [-0.09, 0.15, '#4f8ad0'], [0.22 * side, 0.07, '#76b05a']]) stuff.push(cl(orb(c2, 0.08, P(e - 0.5 * side + du, f + dy, 0.25))));
              stuff.push(T('gloss', rod('#f4f0e6', 0.13, 0.13, 0.04, P(e + 0.05, f + 1.45, 0.07), axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], 12)), bx('#2a1a10', 0.012, 0.09, 0.01, e + 0.05, f + 1.49, 0.1));
            } else if (kind === 3) {
              // 猫の部屋
              stuff.push(wood(rod('#c8a070', 0.05, 0.05, 1.05, P(e + 0.3 * side, f + 0.52, 0.18), null, 7)), cl(bx('#d98a6a', 0.4, 0.07, 0.3, e + 0.3 * side, f + 1.07, 0.18)), cl(bx('#d98a6a', 0.34, 0.07, 0.28, e + 0.17 * side, f + 0.56, 0.18)), cl(bx('#8a6a9a', 0.5, 0.06, 0.34, e + 0.28 * side, f + 0.03, 0.2)));
              stuff.push(...cat(P(e + 0.3 * side, f + 1.11, 0.2), '#e8943c', front, 0.95, true), ...cat(P(e + 0.14 * side, f + 0.6, 0.2), '#f4f0e6', front - 0.3, 0.85), ...cat(P(e - 0.3 * side, f, 0.24), '#4a4450', front + 0.3 * side, 1.05));
              stuff.push(T('gloss', rod('#4f8ad0', 0.11, 0.08, 0.07, P(e - 0.06 * side, f + 0.035, 0.3), null, 10)), cl(orb('#e8667a', 0.07, P(e - 0.55 * side, f + 0.07, 0.3))));
            } else if (kind === 4) {
              // 読書。本棚と、床に立つ灯り
              stuff.push(wood(bx('#6a3a1e', 0.62, 1.34, 0.12, e + 0.32 * side, f + 0.67, 0.09)));
              for (let j = 0; j < 3; j++) { for (let i = 0; i < 5; i++) stuff.push(bx(['#a8323c', '#2f6a5a', '#d9a03e', '#34508c', '#e8dcc0'][Math.floor(r() * 5)], 0.085, 0.24 + r() * 0.1, 0.1, e + 0.32 * side - 0.22 + i * 0.105, f + 0.26 + j * 0.42, 0.16)); stuff.push(wood(bx('#8a5630', 0.62, 0.04, 0.16, e + 0.32 * side, f + 0.11 + j * 0.42, 0.15))); }
              stuff.push(cl(bx('#c9424a', 0.4, 0.2, 0.3, e - 0.2 * side, f + 0.1, 0.24)), ...doll(P(e - 0.2 * side, f + 0.18, 0.22), any(['#d9a03e', '#4f8ad0', '#e8667a', '#4f8a48', '#8a5a9a']), any(HAIR), { face: front, h: 0.8, sit: true, lift: 0.8 }));
              for (const k2 of [-1, 1]) stuff.push(T('paper', box('#fdf6e4', ...(axis === 'x' ? [0.02, 0.17, 0.14] : [0.14, 0.17, 0.02]), P(e - 0.2 * side + k2 * 0.07, f + 0.62, 0.46), axis === 'x' ? [0, k2 * 0.35, 0] : [0, -k2 * 0.35, 0])));
              stuff.push(T('brass', rod('#c8a050', 0.015, 0.02, 0.9, P(e - 0.55 * side, f + 0.45, 0.2), null, 5)), rod('#f4e4bc', 0.08, 0.15, 0.17, P(e - 0.55 * side, f + 0.96, 0.2), null, 9));
              glows.push(orb('#ffe6a8', 0.06, P(e - 0.55 * side, f + 0.86, 0.2)));
            } else if (kind === 5) {
              // お風呂。泡と浮かぶあひる、掛けたタオル
              for (let i = 0; i < w * 5 + 1; i++) stuff.push(T('gloss', bx(i % 2 ? '#e8f4f4' : '#a8d8dc', 0.19, 0.5, 0.012, -w / 2 + 0.15 + i * 0.19, f + 0.26, 0.065)));
              stuff.push(T('gloss', shape(once('tub', () => new THREE.CylinderGeometry(1, 0.78, 1, 14)), '#ffffff', P(e, f + 0.26, 0.23), [0, ry, 0], [0.46, 0.34, 0.2])), T('gloss', bx('#bfe4ee', 0.8, 0.03, 0.3, e, f + 0.44, 0.23)));
              for (const s2 of [-0.3, 0.3]) stuff.push(T('brass', orb('#d8b060', 0.045, P(e + s2, f + 0.05, 0.36))));
              stuff.push(orb('#f3c9a0', 0.14, P(e, f + 0.6, 0.23)), orb('#c9602a', 0.148, P(e, f + 0.66, 0.2), [1, 0.65, 1]), orb('#2a1a10', 0.018, P(e - 0.05, f + 0.6, 0.37)), orb('#2a1a10', 0.018, P(e + 0.05, f + 0.6, 0.37)));
              for (let i = 0; i < 9; i++) stuff.push(T('gloss', orb('#ffffff', 0.04 + r() * 0.045, P(e - 0.36 + i * 0.09, f + 0.46 + r() * 0.04, 0.3 + r() * 0.07))));
              stuff.push(T('gloss', orb('#f4c542', 0.075, P(e + 0.3, f + 0.53, 0.33), [1.2, 0.85, 1])), T('gloss', orb('#f4c542', 0.05, P(e + 0.35, f + 0.61, 0.34))), T('brass', bx('#cfd6dc', 0.3, 0.025, 0.04, e - 0.3 * side, f + 1.2, 0.09)), cl(bx('#e8667a', 0.22, 0.42, 0.05, e - 0.3 * side, f + 1.0, 0.11)), cl(bx('#fff6e8', 0.22, 0.06, 0.06, e - 0.3 * side, f + 0.86, 0.11)));
            } else if (kind === 6) {
              // 絵を描く
              for (const k2 of [-1, 1]) stuff.push(wood(bx('#a8743e', 0.045, 1.05, 0.045, e + 0.26 * side + k2 * 0.18, f + 0.5, 0.18)));
              stuff.push(T('paper', bx('#fdf6e4', 0.52, 0.44, 0.04, e + 0.26 * side, f + 0.8, 0.23)));
              for (const [du, dy, ww, hh, c2] of [[0, -0.14, 0.48, 0.13, '#5a9a48'], [0, 0.04, 0.48, 0.24, '#8ac0e8'], [0.12, 0.1, 0.1, 0.1, '#f4c542'], [-0.09, -0.05, 0.12, 0.12, '#c9424a']]) stuff.push(bx(c2, ww, hh, 0.012, e + 0.26 * side + du, f + 0.8 + dy, 0.26 + (ww < 0.2 ? 0.008 : 0)));
              dollAt(e - 0.28 * side, 0.26, any(['#4f8ad0', '#e2804c', '#76b05a']), any(HAIR), { h: 0.84, lift: 1 });
              ['#d9433c', '#f4c542', '#4f8ad0', '#76b05a'].forEach((c2, i) => jar(e - 0.62 * side + i * 0.14 * side, f, c2));
              for (let i = 0; i < 3; i++) stuff.push(T('paper', bx(['#f4f0e6', '#ffe4c0', '#d8ecff'][i], 0.2, 0.25, 0.012, e - 0.34 * side + i * 0.24 * side, f + 1.42 + (i % 2) * 0.07, 0.065)));
            } else {
              // 植物と音楽。蓄音機と鉢
              stuff.push(wood(bx('#6a3a1e', 0.42, 0.42, 0.28, e + 0.28 * side, f + 0.21, 0.18)), wood(bx('#8a5630', 0.34, 0.13, 0.24, e + 0.28 * side, f + 0.49, 0.18)), T('brass', shape(once('horn', () => new THREE.ConeGeometry(1, 1.3, 12, 1, true)), '#e8b850', P(e + 0.2 * side, f + 0.8, 0.22), [axis === 'x' ? -0.5 * side : -0.9, 0, axis === 'x' ? -0.9 : 0.6 * side], 0.2)));
              for (const [du, c2] of [[-0.45, '#d9433c'], [-0.12, '#f2a0b4']]) { stuff.push(T('brick', rod('#c96a48', 0.14, 0.1, 0.2, P(e + du * side, f + 0.1, 0.24), null, 8)), canopy(r, P(e + du * side, f + 0.42, 0.24), 0.21, 22, ['#4f8a48', '#76b05a', '#3a7a40'], 0.12)); for (let i = 0; i < 3; i++) stuff.push(orb(c2, 0.045, P(e + du * side + (i - 1) * 0.11, f + 0.5 + (i % 2) * 0.1, 0.42))); }
              for (let i = 0; i < 3; i++) { const u2 = e - 0.2 * side + i * 0.17, y = f + 1.05 + i * 0.18; stuff.push(bx('#fff0c0', 0.075, 0.055, 0.03, u2, y, 0.08), bx('#fff0c0', 0.018, 0.2, 0.02, u2 + 0.032, y + 0.1, 0.08)); }
            }
            // 広い部屋の反対側には額か戸棚
            const fu = -e;
            if (w > 1.5) {
              const deco = Math.floor(r() * 3);
              if (deco === 2) { stuff.push(wood(bx('#6a3a1e', 0.06, 1.3, 0.06, fu * 1.3, f + 0.65, 0.14)), wood(bx('#6a3a1e', 0.36, 0.05, 0.05, fu * 1.3, f + 1.2, 0.14)), cl(bx(PAPER[Math.floor(r() * 8)], 0.24, 0.56, 0.1, fu * 1.3 - 0.13, f + 0.9, 0.16)), cl(bx('#e8c468', 0.22, 0.12, 0.2, fu * 1.3 + 0.02, f + 1.35, 0.16)), cl(rod(PAPER[Math.floor(r() * 8)], 0.2, 0.2, 0.012, P(fu * 1.3, f + 0.008, 0.27), null, 12))); }
              else if (deco) stuff.push(wood(bx('#d9a03e', 0.46, 0.36, 0.05, fu * 1.3, low + h * 0.6, 0.06)), bx(PAPER[Math.floor(r() * 8)], 0.36, 0.26, 0.03, fu * 1.3, low + h * 0.6, 0.09), orb('#4f8a48', 0.07, P(fu * 1.3, low + h * 0.57, 0.1), [1.4, 0.8, 0.3]));
              else { stuff.push(wood(bx('#8a5630', 0.62, 0.05, 0.2, fu * 1.3, f + 0.95, 0.14))); ['#d9433c', '#4f8ad0', '#f4c542'].forEach((c2, i) => jar(fu * 1.3 - 0.18 + i * 0.18, f + 0.975, c2)); stuff.push(wood(bx('#7a4a28', 0.66, 0.5, 0.26, fu * 1.3, f + 0.25, 0.17)), bx('#3a2010', 0.018, 0.4, 0.02, fu * 1.3, f + 0.25, 0.31)); }
            }
          }
        }
      }
      group.add(parts(back, false, std('rooms', { vertexColors: true, roughness: 0.9, emissive: lin('#ffffff'), emissiveIntensity: 0 }), 24), parts(stuff, false, undefined, 24), parts(glows, false, 'roomlamp', 24));
      const wash = fx(new THREE.Mesh(mergeGeometries(halos), addMat('#000000', { vertexColors: true })));
      group.add(wash); anim.push(() => { const k = 0.16 + clamp(clock.p - 1.2) * 0.3; wash.material.color.setScalar(k); });
      // 灯りのともる部屋は壁紙の色のまま明るむ
      const m = std('rooms');
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb * vec3(1.0, 0.7, 0.4);'); };
    }

    // ---- パン屋 ----
    {
      const d = [], g = [];
      d.push(box('#a8482f', 0.7, 1.7, 2, [24.35, 0.85, 29.6]), rod('#a8482f', 1, 1, 0.7, [24.35, 1.7, 29.6], [0, 0, Math.PI / 2], 24), box('#8a5630', 0.5, 2.8, 0.5, [24.25, 1.4, 31]), rod('#2a1a14', 0.55, 0.55, 0.06, [24.72, 0.95, 29.6], [0, 0, Math.PI / 2], 24));
      g.push(rod('#ffffff', 0.42, 0.42, 0.05, [24.76, 0.95, 29.6], [0, 0, Math.PI / 2], 24));
      for (const y of [1.3, 2.1]) { d.push(box('#8a5630', 0.45, 0.08, 1.9, [24.2, y, 27.2])); for (let i = 0; i < 4; i++) d.push(orb(['#d99a4a', '#c9803a', '#e8b060'][i % 3], 0.2, [24.25, y + 0.18, 26.55 + i * 0.45], i % 2 ? [1, 0.8, 1] : [0.8, 0.7, 1.3])); }
      pane('x', 24, 31.2, 2.3, 0.8, 0.9, '#7a4a2a', d, g);
      wall(group, anim, { axis: 'x', at: 24, from: 26, to: 32, y: 0, h: 3.3, look: 'bakery', decor: d, glow: g });
      out.push(...doll([24.6, 0, 27.5], '#f4f0e6', '#6a3a1a', { hat: '#ffffff', h: 1.25 }));
      // かまどのれんがと、こぼれた粉
      for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; out.push(tag('stone', box(i % 2 ? '#e8b48a' : '#c9704a', 0.12, 0.3, 0.2, [24.74, 1.7 + Math.cos(a) * 0.82, 29.6 + Math.sin(a) * 0.82], [a, 0, 0]))); }
      for (let j = 0; j < 8; j++) for (const s2 of [-1, 1]) { if (j > 7) break; out.push(tag('stone', box(j % 2 ? '#e8b48a' : '#b85a3a', 0.1, 0.18, j % 2 ? 0.3 : 0.22, [24.74, 0.11 + j * 0.21, 29.6 + s2 * (j % 2 ? 0.83 : 0.87)]))); }
      out.push(tag('stone', box('#d8c8b0', 0.45, 0.12, 1.5, [24.85, 0.36, 29.6])));
      for (let i = 0; i < 90; i++) { const a = r() * TAU, q = Math.sqrt(r()); out.push(shape(once('flour', () => new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2)), '#fffaf0', [25.4 + Math.cos(a) * q * 0.9, 0.012 + r() * 0.006, 28 + Math.sin(a) * q * 1.3], null, i < 7 ? 0.14 + r() * 0.1 : 0.02 + r() * 0.04)); }
      out.push(tag('cloth', orb('#f0e4cc', 0.34, [24.75, 0.3, 26.5], [1, 1, 0.9])), tag('cloth', rod('#f0e4cc', 0.2, 0.1, 0.18, [24.75, 0.66, 26.5], null, 9)), ring('#8a5a34', 0.11, 0.025, [24.75, 0.6, 26.5], [Math.PI / 2, 0, 0]), tag('wood', box('#c8945a', 1.3, 0.05, 0.1, [25.3, 0.5, 30.9], [0, 0.3, 0.35])));
      // パンくずをかじるねずみ
      out.push(orb('#9a918a', 0.18, [29.3, 0.14, 31.3], [1.3, 0.8, 0.9]), orb('#9a918a', 0.11, [29.05, 0.2, 31.3]), orb('#e8a0a0', 0.06, [29.07, 0.32, 31.23]), orb('#e8a0a0', 0.06, [29.07, 0.32, 31.38]), ring('#e8a0a0', 0.18, 0.015, [29.55, 0.08, 31.3], [Math.PI / 2, 0, 0], 3), orb('#e8b060', 0.08, [28.85, 0.08, 31.3]), orb('#e8b060', 0.04, [28.7, 0.04, 31.5]));
    }
    // ---- 花屋 ----
    {
      const d = [], g = [];
      for (const x of [24.2, 26.6]) pane('z', 18, x, 4.6, 1.2, 1.5, '#f6e7c8', d, g);
      d.push(box('#c9424a', 2.6, 0.6, 0.14, [25.5, 5.95, 18.06]), ...[24.6, 25.05, 25.5, 25.95, 26.4].map((x) => orb('#fff3e0', 0.13, [x, 5.95, 18.16], [1, 1, 0.3])));
      wall(group, anim, { axis: 'z', at: 18, from: 23, to: 28, y: 3.2, h: 3.2, look: 'flower', decor: d, glow: g });
      out.push(box('#6f9a6a', 5, 3.2 - GROUND - 0.9, 0.3, [25.5, (3.2 + GROUND - 0.9) / 2, 18]), box('#f6e7c8', 5.2, 0.2, 0.5, [25.5, 2.3, 18.1]));
      for (const x of [23.9, 25.5, 27.1]) { out.push(box('#f6e7c8', 1.25, 1.7, 0.12, [x, GROUND + 3.9, 18.2]), box('#bfe4ee', 1.05, 1.5, 0.08, [x, GROUND + 3.9, 18.25]), box('#8a5630', 1.3, 0.12, 0.4, [x, GROUND + 3.0, 18.35])); for (let i = 0; i < 4; i++) out.push(rod('#c97a4a', 0.1, 0.08, 0.18, [x - 0.42 + i * 0.28, GROUND + 3.15, 18.38]), orb(['#e8667a', '#f4c542', '#b77ad0', '#fff3e0'][(i + Math.round(x)) % 4], 0.13, [x - 0.42 + i * 0.28, GROUND + 3.38, 18.38])); }
      out.push(box('#6a3a1e', 1.2, 1.9, 0.16, [25.5, GROUND + 0.95, 18.2]), orb('#d9a03e', 0.07, [25.9, GROUND + 0.95, 18.3]));
      for (const x of [23.15, 27.85]) out.push(rod('#f6e7c8', 0.09, 0.09, 3.2 - GROUND, [x, (3.2 + GROUND) / 2, 22.85]));
      for (let i = 0; i < 20; i++) out.push(orb(i % 2 ? '#d9433c' : '#fff4de', 0.17, [23.12 + i * 0.25, 3.0, 23.08], [0.8, 1, 0.4]));
      for (let i = 0; i < 9; i++) {
        const x = 23.6 + (i % 5) * 1.05 + (i > 4 ? 0.5 : 0), z = i > 4 ? 20.6 : 19.2, c = ['#e8667a', '#f4c542', '#b77ad0', '#fff3e0', '#f08a3c'][i % 5];
        out.push(rod('#8a9aa8', 0.3, 0.22, 0.55, [x, GROUND + 0.28, z]));
        for (let k = 0; k < 7; k++) out.push(orb('#4f8a48', 0.14, [x + (r() - 0.5) * 0.4, GROUND + 0.7, z + (r() - 0.5) * 0.4]), orb(c, 0.11, [x + (r() - 0.5) * 0.45, GROUND + 0.85 + r() * 0.2, z + (r() - 0.5) * 0.45]));
      }
      out.push(...doll([28.6, GROUND, 24], '#4f8a48', '#c9602a', { h: 1.3 }));
    }
    // ---- 本屋 ----
    {
      const d = [], g = [];
      d.push(box('#6a3a1e', 0.14, 3.4, 0.4, [14.1, 5.7, 18.1]), box('#6a3a1e', 0.14, 3.4, 0.4, [18.9, 5.7, 18.1]), rod('#d9a03e', 0.3, 0.14, 0.24, [17.6, 6.6, 18.5]));
      g.push(orb('#ffffff', 0.12, [17.6, 6.45, 18.5]));
      wall(group, anim, { axis: 'z', at: 18, from: 14, to: 19, y: 4, h: 3.2, look: 'books', decor: d, glow: g });
      // 本棚の上で眠る猫
      const cat = [orb('#e8943c', 0.34, [15.4, 7.52, 18], [1.4, 0.75, 0.9]), orb('#e8943c', 0.21, [15.85, 7.58, 18.06]), rod('#e8943c', 0.001, 0.08, 0.16, [15.8, 7.82, 17.97]), rod('#e8943c', 0.001, 0.08, 0.16, [15.98, 7.8, 18.12]), box('#3a2010', 0.02, 0.02, 0.1, [16.06, 7.6, 18.06]), box('#c9702a', 0.07, 0.04, 0.5, [15.3, 7.78, 18]), box('#c9702a', 0.07, 0.04, 0.5, [15.52, 7.78, 18])];
      const c = mesh(cat); group.add(c);
      const tail = mesh([rod('#e8943c', 0.07, 0.05, 0.75, [0, -0.36, 0])]); tail.position.set(14.95, 7.42, 18.14); group.add(tail);
      anim.push((t) => { tail.rotation.z = 0.25 * Math.sin(t * 1.3); c.position.y = 0.015 * Math.sin(t * 1.8); });
      const d2 = [], g2 = [];
      pane('x', 5, 19.2, 5.6, 1.5, 1.5, '#7a4a2a', d2, g2);
      wall(group, anim, { axis: 'x', at: 5, from: 18, to: 23, y: 4, h: 3.2, look: 'books', decor: d2, glow: g2 });
      // 窓辺でひげをそる人
      out.push(...doll([5.45, 4.3, 19.1], '#8ab0d8', '#3a2a20', { h: 1.2 }), orb('#ffffff', 0.15, [5.64, 5.18, 19.24], [1, 0.8, 1]), box('#cfd6dc', 0.04, 0.2, 0.05, [5.8, 5.14, 19.4], [0.5, 0, 0.3]));
      for (let i = 0; i < 6; i++) out.push(box(['#a8323c', '#2f6a5a', '#d9a03e'][i % 3], 0.7, 0.18, 0.5, [5.6, 4.1 + i * 0.18, 22.3], [0, i * 0.4, 0]));
    }
    // ---- ミシン ----
    out.push(box('#8a5630', 0.9, 6.4 - GROUND - 1, 1.6, [4.3, (5.4 + GROUND) / 2, 14]), box('#1d1d24', 0.8, 0.3, 1.5, [4.3, 5.55, 14]), box('#1d1d24', 0.5, 1.7, 0.55, [4.2, 6.5, 14.4]), box('#1d1d24', 2.6, 0.45, 0.45, [5.3, 7.5, 14.4]), box('#1d1d24', 0.4, 0.6, 0.4, [6.5, 7.25, 14.4]), ring('#d9a03e', 0.42, 0.08, [3.9, 6.9, 14.75], null), box('#d9a03e', 1.4, 0.05, 0.02, [5, 7.5, 14.64]), rod('#c9424a', 0.2, 0.2, 0.4, [4.6, 7.95, 14.4]));
    { const needle = mesh([rod('#cfd6dc', 0.025, 0.025, 0.5, [0, 0, 0]), orb('#d9a03e', 0.07, [0, 0.25, 0])]); group.add(needle); anim.push((t) => needle.position.set(6.5, 6.75 + 0.14 * Math.abs(Math.sin(t * 9)), 14.4)); }
    // ---- 仕立屋 ----
    {
      const d = [], g = [];
      for (let i = 0; i < 9; i++) d.push(rod(['#d2607a', '#4f8a8b', '#f3e3c2', '#8e5a8c', '#b5453a'][i % 5], 0.16, 0.16, 1.4, [3.6 + i * 0.36, 6.75, 4.25], [0.08, 0, 0]));
      d.push(box('#8a5630', 3.6, 0.1, 0.5, [5, 7.55, 4.2]), ring('#d9a03e', 0.7, 0.09, [8.4, 7.6, 4.08], null), rod('#bfe4ee', 0.68, 0.68, 0.04, [8.4, 7.6, 4.02], [Math.PI / 2, 0, 0], 32));
      pane('z', 4, 5.2, 8.5, 2, 0.8, '#7a4a2a', d, g);
      wall(group, anim, { axis: 'z', at: 4, from: 3, to: 10, y: 6, h: 3.2, look: 'tailor', decor: d, glow: g });
      wall(group, anim, { axis: 'x', at: 3, from: 4, to: 5, y: 6, h: 3.2, look: 'tailor' });
      wall(group, anim, { axis: 'x', at: 3, from: 8, to: 10, y: 6, h: 3.2, look: 'tailor', decor: [ring('#cfd6dc', 0.2, 0.04, [3.08, 8, 8.7], [0, Math.PI / 2, 0]), ring('#cfd6dc', 0.2, 0.04, [3.08, 8, 9.3], [0, Math.PI / 2, 0]), box('#cfd6dc', 0.03, 1.1, 0.07, [3.08, 7.45, 9], [0.55, 0, 0]), box('#cfd6dc', 0.03, 1.1, 0.07, [3.08, 7.45, 9], [-0.55, 0, 0])] });
      out.push(...doll([9.45, 6, 4.6], '#8e5a8c', '#2a1a10', { h: 1.2 }), ring('#f4c542', 0.28, 0.04, [9.45, 6.55, 4.6], [1.3, 0.4, 0]));
    }
    // ---- 音楽教室 ----
    {
      const d = [], g = [];
      for (const z of [4.6, 8.4]) pane('x', -9, z, 8.9, 1.4, 1.6, '#f6e7c8', d, g);
      d.push(box('#7a4a2a', 0.1, 0.1, 1.2, [-8.9, 9.3, 6.5]), orb('#d99a3c', 0.34, [-8.8, 8.4, 6.5], [0.5, 1.2, 1]), box('#3a2010', 0.08, 0.9, 0.1, [-8.78, 9.05, 6.5]), ring('#d9a03e', 0.3, 0.07, [-8.85, 9.6, 9.5], [0, Math.PI / 2, 0]));
      wall(group, anim, { axis: 'x', at: -9, from: 3, to: 10, y: 7.2, h: 3.2, look: 'music', decor: d, glow: g });
      wall(group, anim, { axis: 'z', at: 3, from: -4, to: -3, y: 7.2, h: 3.2, look: 'music' });
      // 指揮をする先生と金魚鉢
      out.push(...doll([-8.3, 7.2, 9.4], '#1d2440', '#b0b0b8', { h: 1.2 }), box('#8a5630', 0.6, 0.7, 0.6, [-8.45, 7.55, 3.5]), orb('#f08a3c', 0.11, [-8.3, 8.18, 3.55], [1.4, 0.9, 0.7]), rod('#f08a3c', 0.001, 0.09, 0.14, [-8.48, 8.18, 3.55], [0, 0, -Math.PI / 2]));
      const bowl = fx(new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 12), std('glass', { color: '#bfe8ff', transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false }))); bowl.position.set(-8.4, 8.2, 3.55); group.add(bowl);
      const baton = mesh([box('#ffffff', 0.55, 0.03, 0.03, [0.27, 0, 0])]); baton.position.set(-8, 7.75, 9.35); group.add(baton); anim.push((t) => { baton.rotation.z = 0.5 + 0.5 * Math.sin(t * 5.2); baton.rotation.y = 0.3 * Math.sin(t * 2.6); });
    }
    // ---- ピアノの鍵盤 ----
    {
      const K = { x0: 3, z0: 5, z1: 8, w: 0.5, n: 12 }, tilt = -Math.atan(1.2 / 6), top = (x) => 6 + (K.x0 - x) * 0.2;
      const keys = Array.from({ length: K.n }, (_, i) => {
        const x = K.x0 - K.w * (i + 0.5), m = new THREE.MeshPhysicalMaterial({ color: '#f4eedc', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, emissive: lin(`hsl(${i * 30}, 90%, 60%)`), emissiveIntensity: 0 }), o = new THREE.Mesh(new THREE.BoxGeometry(K.w * 0.93, 0.05, K.z1 - K.z0 - 0.16), m);
        o.position.set(x, top(x) - 0.005, (K.z0 + K.z1) / 2); o.rotation.z = tilt; o.receiveShadow = true; group.add(o); return o;
      });
      for (let i = 1; i < K.n; i++) if (![3, 7, 10].includes(i)) { const x = K.x0 - K.w * i; out.push(tag('gloss', box('#141018', 0.3, 0.09, 1, [x, top(x) + 0.04, K.z0 + 0.58], [0, 0, tilt])), tag('gloss', box('#4a4450', 0.2, 0.02, 0.9, [x, top(x) + 0.095, K.z0 + 0.55], [0, 0, tilt]))); }
      const lit = new Array(K.n).fill(0);
      anim.push((t, w) => { if (w.key >= 0 && w.key < K.n) lit[w.key] = 1; keys.forEach((o, i) => { lit[i] *= 0.95; o.material.emissiveIntensity = lit[i] * 1.2; }); });
      out.push(box('#2a1410', 6.2, 0.5, 0.2, [0, 6.3, 4.82], [0, 0, tilt]), box('#2a1410', 6, 5.6 - GROUND, 2.6, [0, (5.6 + GROUND) / 2, 6.5]), box('#d9a03e', 6.02, 0.08, 2.62, [0, 4.9, 6.5]));
    }
    // ---- こども部屋。紙の世界 ----
    {
      const paper = (at, pos, w, h, ry) => {
        const t = pic('cut-' + at, 256, (g, s) => {
          g.lineWidth = 10; g.lineCap = g.lineJoin = 'round';
          const poly = (fill, pts) => { g.fillStyle = fill; g.strokeStyle = '#3a3030'; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); g.stroke(); };
          if (at === 'house') { poly('#fff6da', [[50, 250], [50, 120], [206, 120], [206, 250]]); poly('#e2483c', [[25, 125], [128, 20], [231, 125]]); poly('#4aa0e0', [[75, 150], [120, 150], [120, 195], [75, 195]]); poly('#a86a30', [[145, 250], [145, 170], [190, 170], [190, 250]]); }
          if (at === 'tree') { poly('#a86a30', [[108, 250], [112, 150], [146, 150], [150, 250]]); g.fillStyle = '#4fb050'; g.strokeStyle = '#2a7030'; for (const [x, y] of [[90, 110], [165, 110], [128, 70], [128, 130]]) { g.beginPath(); g.arc(x, y, 55, 0, TAU); g.fill(); } }
          if (at === 'sun') { g.strokeStyle = '#f2a020'; for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(128 + 70 * Math.cos(k * 0.63), 128 + 70 * Math.sin(k * 0.63)); g.lineTo(128 + 118 * Math.cos(k * 0.63), 128 + 118 * Math.sin(k * 0.63)); g.stroke(); } dot(g, '#ffd030', 128, 128, 58); dot(g, '#3a2010', 108, 115, 8); dot(g, '#3a2010', 148, 115, 8); g.strokeStyle = '#3a2010'; g.beginPath(); g.arc(128, 135, 26, 0.3, 2.8); g.stroke(); }
        });
        const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }));
        o.position.set(...pos); o.rotation.y = ry; o.castShadow = true; group.add(o); return o;
      };
      wall(group, anim, { axis: 'x', at: -9, from: -2, to: 3, y: 7.2, h: 3, look: 'crayon' });
      paper('house', [-8.6, 8.2, -1], 1.7, 2, Math.PI / 4); paper('tree', [-8.6, 8, 1.8], 1.4, 1.7, Math.PI / 4);
      const sun = paper('sun', [-8.7, 10.5, 0.4], 1.4, 1.4, Math.PI / 4);
      anim.push((t) => { sun.rotation.z = 0.15 * Math.sin(t * 1.5); });
      out.push(...doll([-4.5, 7.2, 2.3], '#e2483c', '#f2b020', { h: 0.85 }), ...['#e2483c', '#2a62c8', '#2f9a48', '#f2b020'].flatMap((c, i) => [rod(c, 0.07, 0.07, 0.7, [-4.45 - i * 0.04, 7.28, 0.6 + i * 0.2], [0, 0.3 * i, Math.PI / 2]), rod(c, 0.001, 0.07, 0.15, [-4.02 - i * 0.04, 7.28, 0.6 + i * 0.2 - 0.13 * i * 0.3], [0, 0.3 * i, -Math.PI / 2])]));
    }
    // ---- 屋根裏 ----
    {
      const d = [], g = [];
      for (const x of [-8.7, -6, -3.3]) d.push(box('#4a3424', 0.26, 3.2, 0.26, [x, 14.6, -10.9]));
      d.push(box('#4a3424', 6, 0.22, 0.22, [-6, 15.6, -10.85]), ring('#f6e7c8', 0.7, 0.1, [-4.7, 14.7, -10.9], null), box('#f6e7c8', 1.4, 0.07, 0.07, [-4.7, 14.7, -10.88]), box('#f6e7c8', 0.07, 1.4, 0.07, [-4.7, 14.7, -10.88]));
      g.push(rod('#ffffff', 0.68, 0.68, 0.04, [-4.7, 14.7, -10.95], [Math.PI / 2, 0, 0], 32));
      wall(group, anim, { axis: 'z', at: -11, from: -9, to: -3, y: 13, h: 3.2, look: 'attic', decor: d, glow: g });
      // 編み物をするおばあさん
      out.push(ring('#6a3a1e', 0.6, 0.05, [-8.2, 13.55, -10.2], [0, Math.PI / 2, Math.PI], Math.PI), box('#8a5630', 0.7, 0.1, 0.6, [-8.2, 13.35, -10.2]), box('#8a5630', 0.7, 0.9, 0.1, [-8.2, 13.85, -10.55]), ...doll([-8.2, 13.3, -10.2], '#6e3a62', '#d8d8de', { h: 1.05 }), box('#e8667a', 0.35, 0.28, 0.05, [-7.85, 13.8, -9.95], [0, 0.7, 0]), orb('#e8667a', 0.17, [-7.3, 13.17, -10.4]), ring('#e8667a', 0.35, 0.015, [-7.6, 13.03, -10.2], [Math.PI / 2, 0, 0], 3.5));
      for (const [x, z, s] of [[-3.5, -10.4, 0.7], [-3.5, -9.7, 0.45]]) out.push(box('#c9a06a', s, s, s, [x, 13 + s / 2, z], [0, 0.3, 0]));
      out.push(rod('#d9a03e', 0.03, 0.03, 0.6, [-5.4, 15.5, -10.6])); lights.push(orb('#ffffff', 0.18, [-5.4, 15.1, -10.6]));
    }
    // 夕立の屋根裏。外は青い稲光、部屋の中は暖かい灯り
    {
      const soft = pic('pool', 128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
      const add = (o) => new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });
      const lamp = new THREE.PointLight(lin('#ffa040'), 0, 7.5, 1.6); lamp.position.set(-6.8, 14.9, -8.6); group.add(lamp);
      const pool = fx(new THREE.Mesh(mergeGeometries([[-7.9, -9.6, 1.9], [-5.3, -10, 1.5]].map(([x, z, rad]) => shape(new THREE.CircleGeometry(rad, 24), '#ffffff', [x, 13.03, z], [-Math.PI / 2, 0, 0]))), add({ map: soft })));
      // 天窓から床へ落ちる光の筋
      const beam = (() => {
        const from = new THREE.Vector3(-4.7, 14.7, -10.8), to = new THREE.Vector3(-5.9, 13.05, -7.6), dir = from.clone().sub(to), g = new THREE.CylinderGeometry(0.62, 1.25, dir.length(), 20, 1, true);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())).translate(...from.add(to).multiplyScalar(0.5).toArray());
        return fx(new THREE.Mesh(g, add()));
      })();
      const spot = fx(new THREE.Mesh(new THREE.CircleGeometry(1.3, 24).rotateX(-Math.PI / 2).translate(-5.9, 13.04, -7.6), add({ map: soft })));
      const sky = fx(new THREE.Mesh(new THREE.CircleGeometry(0.66, 28).translate(-4.7, 14.7, -10.83), new THREE.MeshBasicMaterial({ color: '#6c8cc8', fog: false })));
      const bars = fx(mesh([box('#3a2418', 1.4, 0.08, 0.04, [-4.7, 14.7, -10.8]), box('#3a2418', 0.08, 1.4, 0.04, [-4.7, 14.7, -10.8])], paintMat(), false));
      // 外の稲妻
      const bolt = (pts) => pts.slice(1).map((q, i) => { const a = new THREE.Vector3(...pts[i]), v = new THREE.Vector3(...q).sub(a), g = new THREE.CylinderGeometry(0.07, 0.07, v.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())).translate(...a.addScaledVector(v, 0.5).toArray()); return g; });
      const zig = fx(new THREE.Mesh(mergeGeometries([...bolt([[-13, 23, -11], [-11.6, 20.4, -11.4], [-12.6, 19.6, -11.2], [-10.8, 17, -11.6], [-11.6, 16.4, -11.4], [-10.4, 13.6, -11.8]]), ...bolt([[-10.8, 17, -11.6], [-9.8, 16, -12], [-10, 14.6, -12]])]), new THREE.MeshBasicMaterial({ color: '#eaf2ff', fog: false })));
      group.add(pool, beam, spot, sky, bars, zig);
      anim.push((t) => {
        const wet = clamp(1.6 - Math.abs(clock.p - 2.4) * 2.8), s = (t + 1.2) % 3.6, flash = wet > 0 && (s < 0.16 || (s > 0.3 && s < 0.42)) ? 1 : 0;
        lamp.intensity = wet * 30; beam.visible = spot.visible = sky.visible = bars.visible = pool.visible = wet > 0; zig.visible = flash > 0;
        const k = wet * (0.26 + flash * 0.45);
        beam.material.color.setRGB(k * 0.55, k * 0.75, k);
        spot.material.color.setRGB(wet * (0.18 + flash * 0.45), wet * (0.3 + flash * 0.55), wet * (0.55 + flash * 0.45));
        sky.material.color.set(flash ? '#f4f8ff' : '#6c8cc8');
        pool.material.color.setRGB(wet * 0.8, wet * 0.4, wet * 0.08);
      });
    }
    // ---- 屋上の東の壁。窓、雨どい、つた ----
    {
      const r3 = rng(61), x = -9, glow = [];
      for (const [z, y, c] of [[-10.2, 15.7, '#ffc878'], [-7.4, 15.7, '#3a4a7a'], [-8.9, 14.2, '#ffb060']]) {
        out.push(box('#e8d8bc', 0.08, 1.12, 0.98, [x + 0.04, y, z]), box('#cdbb9c', 0.2, 0.1, 1.14, [x + 0.1, y - 0.6, z]), box('#d8c4a4', 0.16, 0.12, 1.1, [x + 0.08, y + 0.6, z]));
        glow.push(box(c, 0.03, 0.92, 0.78, [x + 0.085, y, z]));
        out.push(box('#6a4434', 0.04, 0.92, 0.05, [x + 0.11, y, z]), box('#6a4434', 0.04, 0.05, 0.78, [x + 0.11, y + 0.1, z]));
        for (const e of [-1, 1]) glow.push(box(y > 15 && z < -9 ? '#c8605a' : '#8a5a50', 0.02, 0.9, 0.16, [x + 0.105, y, z + e * 0.31]));
      }
      out.push(rod('#5a5a72', 0.07, 0.07, 4.4, [x + 0.11, 15.3, -11.5], null, 6));
      for (const y of [13.7, 15.2, 16.7]) out.push(box('#3a3a4e', 0.1, 0.08, 0.22, [x + 0.08, y, -11.5]));
      const leaf = once('ivy', () => new THREE.OctahedronGeometry(1));
      for (const [z0, top, spread] of [[-5.7, 17.3, 0.85], [-6.3, 15.6, 0.5], [-11.1, 14.6, 0.55], [-9.2, 17.35, 0.6]]) for (let i = 0; i < 48; i++) {
        const k = r3(), y = top - k * (top > 17 ? 2.4 : 1.3), z = z0 + (r3() - 0.5) * spread * 2 * (1 - k * 0.6) + Math.sin(y * 3) * 0.12;
        out.push(shape(leaf, ['#4f8a48', '#6aa050', '#3a6a44', '#84ac54'][i % 4], [x + 0.06 + r3() * 0.05, y, z], [r3() * TAU, 0, 0], [0.035, 0.1 + r3() * 0.05, 0.075 + r3() * 0.03]));
      }
      group.add(mesh(glow, roomLamp(), false));
    }
    {
      const map = pic('roofwet', 512, (g, s, q) => {
        const X = (x) => (x + 18) / 9 * s, Z = (z) => (z + 12) / 7 * s;
        const blot = (x, y, rx, c, a) => { const v = g.createRadialGradient(x, y, 0, x, y, rx); v.addColorStop(0, `rgba(${c},${a})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(x - rx, y - rx, rx * 2, rx * 2); };
        for (let i = 0; i < 26; i++) blot(q() * s, q() * s, 30 + q() * 75, ['10,14,46', '10,14,46', '150,130,190', '70,150,150'][i % 4], 0.22 + q() * 0.22);
        // ぬれた照り
        for (let i = 0; i < 34; i++) { const x = q() * s, y = q() * s; g.save(); g.translate(x, y); g.rotate(-Math.PI / 4); g.scale(1, 0.34); blot(0, 0, 16 + q() * 34, '196,220,255', 0.3 + q() * 0.25); g.restore(); }
        // 縁と灯りの足もとにたまる苔
        for (let i = 0; i < 70; i++) {
          const e = Math.floor(q() * 4), t = q() * s, d = 8 + q() * q() * 46, x = e === 0 ? d : e === 1 ? s - d : t, y = e === 2 ? d : e === 3 ? s - d : t, n = 8 + q() * 26;
          for (let k = 0; k < n; k++) dot(g, ['rgba(76,128,70,.8)', 'rgba(112,152,76,.75)', 'rgba(52,96,66,.8)'][k % 3], x + (q() - 0.5) * 34, y + (q() - 0.5) * 22, 1.5 + q() * 4.5);
        }
        for (const [x, z, rr] of [[-12.6, -8.6, 120], [-15.5, -9.6, 100], [-11.6, -7.4, 90], [-16.6, -6.2, 80]]) blot(X(x), Z(z), rr, '255,170,90', 0.34);
      });
      const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.3, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0 })));
      m.rotation.x = -Math.PI / 2; m.position.set(-13.5, 17.508, -8.5); m.receiveShadow = true; group.add(m);
      anim.push(() => { m.material.emissiveIntensity = 0.16 * clamp((clock.p - 2.2) * 3); });
    }

    // ---- 屋上 ----
    {
      const string = (ax, az, bx, bz, y) => {
        for (const [x, z] of [[ax, az], [bx, bz]]) out.push(rod('#4a3428', 0.05, 0.06, 2, [x, y + 1, z]));
        for (let i = 0; i <= 14; i++) { const k = i / 14, x = ax + (bx - ax) * k, z = az + (bz - az) * k, dy = 2 - 0.45 * Math.sin(k * Math.PI); out.push(orb('#2a2030', 0.035, [x, y + dy, z])); (i % 2 ? lights : warm).push(orb('#ffffff', 0.085, [x, y + dy - 0.1, z])); }
      };
      string(-17.8, -5.2, -17.8, -11.8, 17.5); string(-17.8, -15.2, -17.8, -19.8, 18.2); string(-17.8, -19.8, -13.2, -19.8, 18.2);
      // 洗濯物
      for (const x of [-12.8, -9.6]) out.push(rod('#4a3428', 0.05, 0.05, 1.8, [x, 18.4, -11.8]));
      out.push(box('#4a3428', 3.2, 0.025, 0.025, [-11.2, 19.25, -11.8]), box('#f4f0e6', 0.8, 0.8, 0.04, [-12, 18.82, -11.8]), box('#d9433c', 0.5, 0.55, 0.04, [-11, 18.95, -11.8]), box('#4f8ad0', 0.6, 0.7, 0.04, [-10.2, 18.88, -11.8]));
      // 望遠鏡で月を見る子と、敷物の上の猫
      out.push(box('#e0a840', 2, 0.02, 1.5, [-16.4, 17.515, -6.3]), box('#d9605a', 2, 0.022, 0.3, [-16.4, 17.517, -6.3]), ...doll([-16.9, 17.5, -5.9], '#4f8a48', '#3a2a20', { h: 0.85 }));
      out.push(rod('#c9a06a', 0.11, 0.16, 1, [-16.1, 18.35, -6.4], [0.7, 0, -0.7], 10));
      for (const [dx, dz] of [[-0.22, 0], [0.22, 0], [0, 0.22]]) out.push(rod('#4a3428', 0.03, 0.03, 0.8, [-16.1 + dx, 17.88, -6.4 + dz], [dz * 1.4, 0, -dx * 1.4], 5));
      out.push(orb('#e89040', 0.26, [-15.5, 17.7, -5.6], [1.3, 0.75, 1]), orb('#e89040', 0.16, [-15.2, 17.88, -5.5]), orb('#e89040', 0.06, [-15.25, 18.04, -5.55]), orb('#e89040', 0.06, [-15.12, 18.04, -5.42]));
      // 長椅子でうたた寝
      out.push(box('#3aa0a0', 1.4, 0.12, 0.6, [-10.4, 17.8, -5.9]), box('#3aa0a0', 0.12, 0.7, 0.6, [-9.75, 18.1, -5.9], [0, 0, -0.35]), box('#f4f0e6', 0.85, 0.16, 0.56, [-10.6, 17.94, -5.9]), orb('#f3c9a0', 0.2, [-9.95, 18.14, -5.9]), orb('#c9602a', 0.19, [-9.86, 18.24, -5.93], [1, 0.8, 1]));
      // 屋上の菜園
      for (const z of [-7.6, -9.4, -11.2]) { out.push(box('#8a5630', 0.6, 0.35, 1.3, [-17.45, 17.68, z])); for (const k of [-0.4, 0, 0.4]) { out.push(canopy(r2, [-17.45, 17.96 + r2() * 0.06, z + k], 0.19 + r2() * 0.05, 18, ['#4f9a48', '#6cb058', '#3a7a3c'], 0.1)); for (let i = 0; i < 3; i++) out.push(shape(once('dot', () => new THREE.OctahedronGeometry(1, 0)), '#e8503c', [-17.33 + r2() * 0.1, 18.0 + r2() * 0.16, z + k + (r2() - 0.5) * 0.3], [r2(), r2(), r2()], 0.045)); } }
      // 水たまりに映る灯り
      for (const [x, z, s] of [[-12.4, -7, 0.7], [-16, -10.4, 0.9], [-10.6, -9.6, 0.5]]) { const p = fx(new THREE.Mesh(new THREE.CircleGeometry(s, 24), std('puddle', { color: '#6a80c0', roughness: 0.03, metalness: 0.9, transparent: true, opacity: 0.7, depthWrite: false }))); p.rotation.x = -Math.PI / 2; p.position.set(x, 17.515, z); p.scale.y = 0.7; group.add(p); }
      // 食卓の家族と料理。いすに腰かけ、さじを持って笑う
      const diner = (x, z, body, hair, h, yaw, hand) => {
        const f = [Math.sin(yaw), Math.cos(yaw)], side = [f[1], -f[0]], P = (a, y, d) => [x + side[0] * a + f[0] * d, 18.2 + y, z + side[1] * a + f[1] * d];
        for (const a of [-0.26, 0.26]) for (const d of [-0.24, 0.16]) out.push(tag('wood', box('#8a5630', 0.07, 0.42, 0.07, P(a, 0.21, d), [0, yaw, 0])));
        out.push(tag('wood', box('#a86c3c', 0.64, 0.07, 0.5, P(0, 0.44, -0.04), [0, yaw, 0])), tag('wood', box('#a86c3c', 0.62, 0.22, 0.07, P(0, 1.02, -0.3), [0, yaw, 0])));
        for (const a of [-0.27, 0, 0.27]) out.push(tag('wood', box('#8a5630', 0.06, 0.62, 0.06, P(a, 0.74, -0.3), [0, yaw, 0])));
        out.push(...doll(P(0, 0.46, -0.02), body, hair, { h, face: yaw, sit: true, lift: hand }));
        // 笑った口と前髪、ナプキン
        out.push(orb('#a8403a', 0.04 * h, P(0, 0.46 + 0.715 * h, 0.19 * h - 0.02), [1.5, 0.7, 0.5]));
        for (const a of [-0.11, 0, 0.11]) out.push(orb(hair, 0.07 * h, P(a * h, 0.46 + 0.955 * h - Math.abs(a) * 0.12, 0.13 * h - 0.02), [1.1, 0.7, 0.8]));
        out.push(tag('cloth', box('#fff8ee', 0.2 * h, 0.17 * h, 0.03, P(0, 0.46 + 0.46 * h, 0.19 * h), [-0.3, yaw, 0])));
        const spoon = P(0.2 * h, 0.46 + (0.25 + hand * 0.3) * h + 0.07, (0.1 + hand * 0.22) * h);
        out.push(tag('brass', box('#d8dce4', 0.03, 0.2, 0.03, spoon, [0.4, yaw, 0])), tag('brass', orb('#d8dce4', 0.045, [spoon[0], spoon[1] + 0.11, spoon[2]], [1, 1.3, 0.6])));
        // 前の皿と料理
        const d = 0.78;
        out.push(tag('gloss', rod('#ffffff', 0.34, 0.27, 0.06, P(0, 0.03, d), null, 16)), tag('gloss', ring('#4f8ad0', 0.27, 0.018, P(0, 0.065, d), [Math.PI / 2, 0, 0])), orb('#d98a3a', 0.16, P(-0.04, 0.08, d), [1.2, 0.55, 1]), orb('#4f9a48', 0.07, P(0.13, 0.09, d + 0.05)), orb('#d9433c', 0.055, P(0.08, 0.09, d - 0.1)));
      };
      diner(-17.45, -17.3, '#4f8ad0', '#3a2a20', 1.5, Math.PI * 0.38, 0.9);
      diner(-17.45, -15.7, '#e8667a', '#c9602a', 1.25, Math.PI * 0.36, 0.55);
      diner(-15.9, -19.45, '#4f8a48', '#d8d8de', 1.44, Math.PI * 0.14, 0.45);
      diner(-14.2, -19.45, '#f4c542', '#2a1a10', 1.15, Math.PI * 0.1, 1);
      // 湯気とろうそくの光
      {
        const at = [[-17.3, 18.6, -19.3], [-13.6, 18.55, -19.4], [-16.55, 18.35, -16.9], [-15.55, 18.35, -18.65]], N = 7;
        const puff = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), puffMat('#fff6ec', 0.5), at.length * N));
        puff.frustumCulled = false; group.add(puff);
        const halos = [[-16.9, 18.72, -19.6, 1.9], [-17.4, 18.87, -18.4, 1.9], [-15.7, 18.9, -17.3, 5.5]].map(([x, y, z, k], i) => {
          const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#000000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: i < 2, fog: false })));
          o.position.set(x, y, z); o.scale.setScalar(k); group.add(o); return o;
        });
        anim.push((t) => {
          const night = clamp(clock.p - 1.8);
          puff.visible = night > 0;
          halos.forEach((o, i) => { o.visible = night > 0; const k = night * (i < 2 ? 0.55 + 0.06 * Math.sin(t * 9 + i * 2) : 0.13); o.material.color.setRGB(k, k * 0.62, k * 0.25); });
          if (!puff.visible) return;
          at.forEach(([x, y, z], c) => { for (let i = 0; i < N; i++) { const k = (t * 0.3 + i / N + c * 0.29) % 1; O.position.set(x + Math.sin(k * 7 + c + i) * 0.09, y + k * 0.9, z); O.quaternion.copy(facing()); O.rotateZ(i * 2.1 + k); O.scale.setScalar((0.08 + k * 0.18) * Math.min(1, (1 - k) * 2.5)); O.updateMatrix(); puff.setMatrixAt(c * N + i, O.matrix); } });
          puff.instanceMatrix.needsUpdate = true;
        });
      }
      out.push(rod('#f4f0e6', 0.45, 0.3, 0.3, [-17.3, 18.35, -19.3], null, 24), orb('#d96a3a', 0.4, [-17.3, 18.45, -19.3], [1, 0.45, 1]), rod('#8a5630', 0.3, 0.3, 0.12, [-13.6, 18.26, -19.4], null, 24), orb('#e8b060', 0.24, [-13.6, 18.4, -19.4], [1.2, 0.6, 1]), rod('#7a2a4a', 0.09, 0.13, 0.55, [-13.4, 18.48, -15.6]), rod('#f4f0e6', 0.05, 0.05, 0.4, [-16.9, 18.4, -19.6]), rod('#f4f0e6', 0.05, 0.05, 0.55, [-12.8 - 4.6, 18.48, -18.4]));
      lights.push(orb('#ffffff', 0.075, [-16.9, 18.68, -19.6], [1, 1.5, 1]), orb('#ffffff', 0.075, [-17.4, 18.83, -18.4], [1, 1.5, 1]));
    }
    // 屋上の天窓と植木。床の上のものは平ら
    for (const [x, z] of [[-15.5, -9.5], [-11.5, -7.4]]) {
      out.push(tag('wood', box('#b89870', 1.66, 0.03, 1.26, [x, 17.51, z])));
      for (const a of [-0.34, 0.34]) out.push(tag('pane', card('#8a7e78', 0.66, 0.92, [x + a, 17.532, z], 2, 0, -Math.PI / 2)));
      for (const a of [-0.71, 0, 0.71]) out.push(tag('wood', box('#6a4a34', 0.09, 0.09, 1.06, [x + a, 17.55, z])));
      for (const b of [-0.5, 0.5]) out.push(tag('wood', box('#6a4a34', 1.5, 0.09, 0.09, [x, 17.55, z + b])));
    }
    for (let i = 0; i < 6; i++) { const x = -17.6 + i * 0.95; out.push(box('#a8583a', 0.7, 0.32, 0.32, [x, 17.66, -12.15])); for (let k = 0; k < 3; k++) { const u = x - 0.22 + k * 0.22; out.push(canopy(r2, [u, 17.9 + r2() * 0.08, -12.15], 0.14 + r2() * 0.07, 16, ['#4f8a48', '#76b05a', '#3a6e3c'], 0.09)); if (r2() < 0.7) out.push(shape(once('dot', () => new THREE.OctahedronGeometry(1, 0)), ['#f2a0b4', '#f4f0e6', '#f4c542'][(i + k) % 3], [u + 0.04, 18.04 + r2() * 0.08, -12.04], [r2(), r2(), r2()], 0.05)); } if (i > 2) break; }
    for (const x of [-13.2, -12.4]) out.push(orb('#b8c0d0', 0.14, [x, 18.0, -12.1], [1.3, 0.9, 0.9]), orb('#8a94ac', 0.08, [x + 0.16, 18.13, -12.04]), box('#e8943c', 0.08, 0.03, 0.03, [x + 0.27, 18.12, -12.0]));
    {
      // 板張りの水槽。灯りの当たる側を焼き込んで、夜はそのぶんだけ自分で光る
      const cx = -18.7, cz = -8.5, wood = [], lit = (a) => Math.max(0, Math.cos(a - 0.45)), mix = (c, k) => '#' + lin(c).multiplyScalar(0.5 + k * 0.75).lerp(lin('#ffb060'), k * k * 0.22).getHexString();
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * TAU, c = Math.cos(a), d = Math.sin(a), k = lit(Math.PI / 2 - a), t = r2(), tone = ['#b48a58', '#8a6238', '#c89c66', '#7a5432'][Math.floor(r2() * 4)];
        wood.push(box(mix(tone, k), 0.235, 1.44, 0.1, [cx + c * 0.9, 19, cz + d * 0.9], [0, Math.PI / 2 - a, 0]));
        if (t < 0.3) wood.push(box(mix('#4a3a2c', k), 0.1, 0.35 + t * 1.6, 0.02, [cx + c * 0.955, 19.68 - (0.35 + t * 1.6) / 2, cz + d * 0.955], [0, Math.PI / 2 - a, 0]));
      }
      for (const y of [18.45, 19.05, 19.6]) for (let i = 0; i < 22; i++) { const a = (i + 0.5) / 22 * TAU; wood.push(box(mix('#8890ac', lit(Math.PI / 2 - a)), 0.29, 0.09, 0.05, [cx + Math.cos(a) * 0.975, y, cz + Math.sin(a) * 0.975], [0, Math.PI / 2 - a, 0])); }
      // ふた。扇に並べた板の目と、つまみ
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU, g = new THREE.CylinderGeometry(0.04, 1.08, 0.5, 1, 1, true, a, TAU / 14);
        wood.push(shape(g, mix(['#a87c50', '#8a6440', '#96704a'][i % 3], 0.15 + lit(a) * 0.7), [cx, 19.98, cz]));
        wood.push(rod(mix('#4a3020', lit(a)), 0.014, 0.022, 1.16, [cx + Math.sin(a) * 0.54, 20, cz + Math.cos(a) * 0.54], [Math.cos(a) * -1.12, 0, Math.sin(a) * 1.12], 4));
      }
      wood.push(orb(mix('#c8a070', 0.8), 0.09, [cx, 20.27, cz]));
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) wood.push(box(mix('#6a4a34', x > 0 || z > 0 ? 0.5 : 0), 0.14, 1, 0.14, [cx + x * 0.6, 17.8, cz + z * 0.6]));
      for (const e of [-1, 1]) wood.push(box(mix('#5a3e2c', 0.3), 0.07, 0.07, 1.6, [cx + 0.6, 17.85, cz], [e * 0.6, 0, 0]), box(mix('#5a3e2c', 0.6), 1.6, 0.07, 0.07, [cx, 17.85, cz + 0.6], [0, 0, e * 0.6]));
      const tm = roomLamp().clone(); tm.onBeforeCompile = roomLamp().onBeforeCompile; tm.side = THREE.DoubleSide;
      group.add(mesh(wood, tm));
      anim.push(() => { tm.emissiveIntensity = 0.34 * clamp((clock.p - 2) * 2.5); });
    }
    // 屋上の床のふち。雨の跡と苔、はげたペンキのかけら
    for (let i = 0; i < 46; i++) {
      const west = i % 2, u = r2(), x = west ? -17.72 + r2() * 0.3 : -17.4 + u * 7.6, z = west ? -11.6 + u * 6.2 : -5.28 - r2() * 0.3;
      if (i % 3 === 0) for (let k = 0; k < 4; k++) out.push(shape(once('chip', () => new THREE.CircleGeometry(1, 5)), '#e8dcc4', [x + (r2() - 0.5) * 0.35, 17.516 + k * 0.0004, z + (r2() - 0.5) * 0.3], [-Math.PI / 2, 0, r2() * TAU], [0.03 + r2() * 0.05, 0.02 + r2() * 0.03, 1]));
      else out.push(shape(once('chip', () => new THREE.CircleGeometry(1, 5)), ['#1e2a52', '#3a5a40', '#2a3864'][i % 3], [x, 17.512 + (i % 7) * 0.0004, z], [-Math.PI / 2, 0, r2() * TAU], [west ? 0.1 + r2() * 0.1 : 0.2 + r2() * 0.3, west ? 0.2 + r2() * 0.3 : 0.1 + r2() * 0.1, 1]));
    }
    // 屋上の白いふちの、塗りのはげと雨だれ
    {
      const sq = () => once('spq', () => new THREE.PlaneGeometry(1, 1));
      for (let i = 0; i < 34; i++) {
        const south = i % 2, k = (Math.floor(i / 2) + r2() * 0.7) / 17, x = south ? -17.9 + k * 8.8 : -9, z = south ? -5 : -11.9 + k * 6.8, top = south ? 17.9 : 18.1;
        out.push(shape(sq(), r2() < 0.5 ? '#a8927a' : '#8c7c6c', [x, top + 0.003, z], [-Math.PI / 2, 0, r2() * TAU], [0.05 + r2() * 0.13, 0.03 + r2() * 0.07, 1]));
        const h = 0.1 + r2() * 0.26;
        out.push(shape(sq(), r2() < 0.6 ? '#b4a690' : '#8e9a80', south ? [x, top - 0.02 - h / 2, z + 0.083] : [x + 0.083, top - 0.02 - h / 2, z], [0, south ? 0 : Math.PI / 2, 0], [0.03 + r2() * 0.07, h, 1]));
      }
    }
    // 音楽室の敷物と楽器
    out.push(rod('#c9424a', 1.7, 1.7, 0.02, [-6.2, 7.205, 6.6], null, 36), ring('#f2d27a', 1.5, 0.012, [-6.2, 7.217, 6.6], [Math.PI / 2, 0, 0]), orb('#f2d27a', 0.34, [-6.5, 7.215, 7], [1.2, 0.03, 0.9]), box('#f2d27a', 0.1, 0.012, 1.3, [-6.2, 7.22, 6.4], [0, 0.5, 0]), box('#f2d27a', 0.6, 0.012, 0.14, [-5.6, 7.22, 6.0], [0, -0.4, 0]));
    out.push(orb('#b5602a', 0.42, [-8.55, 7.75, 5.3], [0.7, 1.15, 1]), orb('#b5602a', 0.3, [-8.55, 8.3, 5.3], [0.7, 1, 1]), box('#3a2010', 0.08, 1.1, 0.12, [-8.4, 8.6, 5.3]), box('#1a0c06', 0.05, 0.5, 0.05, [-8.24, 7.9, 5.3]));
    for (const z of [6.4, 8.2]) out.push(rod('#2a2a34', 0.03, 0.03, 0.9, [-8.5, 7.65, z]), box('#2a2a34', 0.08, 0.5, 0.62, [-8.48, 8.2, z], [0, 0, 0.3]), box('#fbf6e8', 0.04, 0.4, 0.5, [-8.42, 8.21, z], [0, 0, 0.3]));

    // 月と、月のうさぎ
    {
      const t = pic('moon', 512, (g, s, r) => {
        const C = s / 2, R = s * 0.48;
        g.save(); g.beginPath(); g.arc(C, C, R, 0, TAU); g.clip();
        rect(g, '#f4ecd0', 0, 0, s, s);
        const blot = (x, y, rx, ry, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(120,128,150,${k})`); q.addColorStop(0.65, `rgba(120,128,150,${k * 0.75})`); q.addColorStop(1, 'rgba(120,128,150,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
        // 海の影がうさぎに見える
        for (const [x, y, rx, ry, a] of [[270, 310, 105, 82, 0.2], [200, 235, 62, 55, 0], [160, 150, 30, 82, -0.45], [232, 140, 28, 80, 0.15], [362, 345, 36, 36, 0]]) blot(x, y, rx, ry, a, 0.24);
        for (const [x, y, rx, ry] of [[345, 165, 70, 55], [120, 330, 60, 75], [395, 265, 45, 90]]) blot(x, y, rx, ry, 0.5, 0.26);
        for (let i = 0; i < 16; i++) blot(r() * s, r() * s, 20 + r() * 50, 16 + r() * 40, r() * 3, 0.16);
        // くぼみは左上が影、右下の縁が光る
        for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, q = i < 5 ? 18 + r() * 16 : 3 + r() * 10; dot(g, 'rgba(110,104,110,.3)', x, y, q); dot(g, 'rgba(255,252,235,.35)', x + q * 0.2, y + q * 0.2, q * 0.72); g.strokeStyle = 'rgba(255,255,245,.6)'; g.lineWidth = q * 0.18; g.beginPath(); g.arc(x, y, q, -0.3, 1.9); g.stroke(); }
        const limb = g.createRadialGradient(C - 40, C - 40, R * 0.4, C, C, R); limb.addColorStop(0, 'rgba(255,255,240,0)'); limb.addColorStop(1, 'rgba(190,150,90,.45)'); rect(g, limb, 0, 0, s, s);
        g.restore();
      });
      const m = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, alphaTest: 0.5 }));
      fx(m); m.position.set(-21.6, 19, -21.6); m.lookAt(m.position.x + 1, m.position.y + 0.98, m.position.z + 1); group.add(m);
      const halo = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#8a94c0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
      halo.position.set(-21.7, 18.9, -21.7); halo.scale.setScalar(8.5); group.add(halo);
      const ring2 = pic('kasa', 256, (g, s) => {
        const q = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        for (const [k, a] of [[0, 0], [0.5, 0], [0.66, 0.34], [0.72, 0.5], [0.86, 0.12], [1, 0]]) q.addColorStop(k, `rgba(200,214,255,${a})`);
        g.fillStyle = q; g.fillRect(0, 0, s, s);
      });
      const cloud = pic('cloud', 256, (g, s, r) => {
        for (let i = 0; i < 46; i++) {
          const x = 128 + (r() - 0.5) * 190, y = 128 + (r() - 0.5) * 30 + Math.sin(x * 0.03) * 10, R = 10 + r() * 22;
          g.save(); g.translate(x, y); g.scale(2, 0.55); const q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-R, -R, R * 2, R * 2); g.restore();
        }
      });
      const sheets = [[ring2, '#aebcf0', 0.7, 9.5, 9.5, 0, 0, -0.1], [cloud, '#8f9ede', 0.85, 7.5, 7.5, -1.6, -1.2, 0.2], [cloud, '#a8b4ea', 0.6, 6, 5, 2.4, 1.0, 0.25], [cloud, '#7484c8', 0.7, 10, 8, 5.5, -0.4, -0.2]].map(([map, color, opacity, w, h, du, dy, dn]) => {
        const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, fog: false })));
        o.position.set(-21.6 + (du + dn) * Math.SQRT1_2, 19 + dy, -21.6 + (dn - du) * Math.SQRT1_2); o.scale.set(w, h, 1); group.add(o); return o;
      });
      anim.push((t) => { m.visible = halo.visible = clock.p > 2.2; sheets.forEach((o, i) => { o.visible = m.visible; if (i) o.position.y += Math.sin(t * 0.2 + i) * 0.0008; }); });
    }
    // ---- 通り ----
    {
      const G = new THREE.PlaneGeometry(400, 400, 80, 80).rotateX(-Math.PI / 2), uv = G.attributes.uv, at0 = G.attributes.position;
      // 石畳の色むら
      const cc = new Float32Array(at0.count * 3);
      for (let i = 0; i < at0.count; i++) { const X = at0.getX(i), Z = at0.getZ(i), n = Math.sin(X * 0.31 + Math.sin(Z * 0.17) * 2) * Math.sin(Z * 0.27 + Math.sin(X * 0.21) * 2), m = Math.sin(X * 0.09 - Z * 0.13); const k = 0.9 + 0.2 * n; cc.set([k * (1 + 0.07 * m), k, k * (1 - 0.08 * m)], i * 3); }
      G.setAttribute('color', new THREE.BufferAttribute(cc, 3));
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 80, uv.getY(i) * 80);
      const ground = new THREE.Mesh(G, std('street', { map: tex('cobble', FLOOR), bumpMap: tex('cobble', FLOOR), bumpScale: 2.5, vertexColors: true, roughness: 0.82 })); ground.position.set(4, GROUND, 6); ground.receiveShadow = true; group.add(ground);
      const busy = [...lv.cells.values()].map((c) => [c.x + 0.5, c.z + 0.5]);
      const free = (x, z, d) => busy.every(([a, b]) => Math.hypot(a - x, b - z) > d) && !(x > 22 && x < 30 && z > 16 && z < 25);
      // behind は屋上の奥の家。夜は影の町に入れ替わる
      const town = [], behind = [], pools = [], HOUSE = ['#e8a85a', '#c9605a', '#7ab0a0', '#e8d8b0', '#8a9ac8', '#d98a6a'], ROOF = ['#a8483a', '#4a5a8c', '#5a7a52', '#8a4a6a'];
      // 通りの暮らし。先に場所を取り、家はよけて建てる
      const life = [];
      const spot = (x, z, make, d = 1.6) => { if (free(x, z, d)) { life.push([x, z]); make(x, z); } };
      const wheel = (x, y, z, R) => town.push(ring('#2a2a34', R, 0.045, [x, y, z], [0, -Math.PI / 4, 0]), box('#cfd6dc', R * 1.3, 0.03, 0.03, [x, y, z], [0, -Math.PI / 4, 0]), box('#cfd6dc', 0.03, R * 1.3, 0.03, [x, y, z]));
      const k7 = Math.SQRT1_2;
      const bike = (c) => (x, z) => {
        for (const s of [-0.55, 0.55]) wheel(x + s * k7, GROUND + 0.42, z - s * k7, 0.4);
        town.push(box(c, 1.1, 0.09, 0.09, [x, GROUND + 0.72, z], [0, Math.PI / 4, 0]), box(c, 0.09, 0.45, 0.09, [x - 0.15, GROUND + 0.62, z + 0.15]), box('#2a2a34', 0.3, 0.09, 0.14, [x - 0.15, GROUND + 0.88, z + 0.15], [0, Math.PI / 4, 0]), ...doll([x, GROUND + 0.75, z], c, '#3a2a20', { h: 0.95 }));
      };
      const cart = (load) => (x, z) => {
        town.push(box('#a8743e', 1.5, 0.35, 0.9, [x, GROUND + 0.7, z], [0, Math.PI / 4, 0]), box('#6a3a1e', 1, 0.08, 0.08, [x + 0.95 * k7, GROUND + 0.75, z - 0.95 * k7], [0, Math.PI / 4, 0]));
        for (const s of [-0.55, 0.55]) wheel(x + s * k7, GROUND + 0.45, z + s * k7, 0.42);
        for (let i = 0; i < 5; i++) town.push(orb(load, 0.19, [x + (i - 2) * 0.27 * k7, GROUND + 1 + (i % 2) * 0.12, z - (i - 2) * 0.27 * k7]));
        town.push(...doll([x + 1.7 * k7, GROUND, z - 1.7 * k7], '#4a6a9a', '#3a2a20', { h: 1.2, hat: '#d9a03e' }));
      };
      const stall = (c, goods) => (x, z) => {
        town.push(box('#a8743e', 2, 0.7, 1, [x, GROUND + 0.35, z]));
        for (const [dx, dz] of [[-0.95, -0.45], [0.95, -0.45], [-0.95, 0.45], [0.95, 0.45]]) town.push(box('#6a3a1e', 0.09, 2, 0.09, [x + dx, GROUND + 1, z + dz]));
        for (let i = 0; i < 6; i++) town.push(box(i % 2 ? '#fff6e8' : c, 0.38, 0.07, 1.5, [x - 0.95 + i * 0.38, GROUND + 2.05, z + 0.1], [0.28, 0, 0]));
        for (let i = 0; i < 6; i++) town.push(orb(goods[i % goods.length], 0.15, [x - 0.7 + i * 0.28, GROUND + 0.85, z + 0.18 - (i % 2) * 0.3]));
        town.push(...doll([x, GROUND, z - 0.85], c, '#3a2a20', { h: 1.3 }), ...doll([x + 0.5, GROUND, z + 1.3], '#6e3a62', '#c9602a', { h: 1.05 }));
        lights.push(orb('#ffffff', 0.12, [x, GROUND + 1.75, z + 0.6]));
        streak(x + 0.3, GROUND + 0.09, z + 1, '#ffc070', 3.4);
        town.push(tag('cloth', box('#a8483a', 2.6, 0.05, 1.2, [x, GROUND + 0.05, z + 1.25])), tag('cloth', box('#f4e4bc', 2.3, 0.05, 0.16, [x, GROUND + 0.06, z + 0.9])), tag('cloth', box('#f4e4bc', 2.3, 0.05, 0.16, [x, GROUND + 0.06, z + 1.6])));
        for (let i = 0; i < 2; i++) town.push(tag('wood', box('#a8743e', 0.55, 0.45, 0.55, [x + 1.4, GROUND + 0.23 + i * 0.45, z - 0.15 + i * 0.08], [0, i * 0.3, 0])), tag('cloth', orb(goods[i], 0.2, [x + 1.4, GROUND + 0.5 + i * 0.45, z - 0.15], [1.2, 0.5, 1.2])));
      };
      spot(31.5, 25, stall('#d9433c', ['#e8943c', '#d9433c', '#f4c542']), 2); spot(20, 31, stall('#3a7ac0', ['#76b05a', '#4f8a48', '#e8943c']), 2);
      spot(17, 13, stall('#3a9a6a', ['#e8667a', '#f4c542', '#f4f0e6']), 2); spot(-13, 9, stall('#d98a3a', ['#c98a3e', '#e8b060']), 2);
      spot(31, 31, bike('#c9424a')); spot(20, 26, bike('#2a62c8')); spot(12, 24.5, bike('#2f9a48')); spot(0, 14, bike('#d9a03e')); spot(-13, 0, bike('#8a4a9a'));
      spot(34, 21, cart('#c98a3e'), 2); spot(23, 36, cart('#4f9a48'), 2); spot(8, 14, cart('#e8943c'), 2); spot(-1, -2, cart('#d9433c'), 2);
      for (const [x, z, c, h] of [[30.5, 34, '#c9424a', 1.3], [31.4, 34.6, '#f4c542', 0.85], [17.5, 27, '#4f8ad0', 1.3], [21, 14, '#4f8a48', 1.25], [2.5, 0, '#e8667a', 1.2], [-13, 4.5, '#3aa0a0', 1.3], [-1, 16, '#c9424a', 0.9]]) spot(x, z, () => town.push(...doll([x, GROUND, z], c, '#3a2a20', { h })), 1.2);

      const TRIM = ['#f6ecd8', '#7a4a2a', '#4a6a5a', '#f6ecd8'], SHUT = ['#3a7a5a', '#3a6aa0', '#a8483a', '#c8883a', '#6a4a80'], BLOOM3 = ['#d8485a', '#f2a0b4', '#f4c542', '#ffffff', '#c05aa0'];
      const pick = (a) => a[Math.floor(r() * a.length)];
      // 正面(+x と +z)の位置。u は面に沿う向き、d は面からの出
      const on = (px, pz, w, side) => (u, y, d) => (side ? [px + u, y, pz + w / 2 + d] : [px + w / 2 + d, y, pz - u]);
      const flat = (side, wu, h, wd) => (side ? [wu, h, wd] : [wd, h, wu]);
      const window1 = (list, F, side, u, y, trim, shut, style) => {
        const ry = side ? 0 : Math.PI / 2, v = Math.floor(r() * 4);
        list.push(tag('pane', card('#ffffff', 0.56, 0.7, F(u, y, 0.025), v, ry)));
        if (y < GROUND + 2 && (v + side) % 2 === 0) { const q = F(u, y, 0.5); streak(q[0], GROUND + 0.095, q[2], '#e89048', 2.6, 0.5); }
        list.push(tag('wood', box(trim, ...flat(side, 0.72, 0.09, 0.14), F(u, y + 0.4, 0.05))), tag('stone', box('#e8dcc4', ...flat(side, 0.74, 0.08, 0.2), F(u, y - 0.39, 0.08))));
        if (style === 1) for (const s of [-1, 1]) list.push(tag('pane', card(shut, 0.26, 0.72, F(u + s * 0.44, y, 0.03), 4, ry)));
        if (style === 2) { list.push(tag('wood', box('#8a5230', ...flat(side, 0.7, 0.14, 0.18), F(u, y - 0.51, 0.1)))); for (let i = 0; i < 4; i++) list.push(tag('leaf', shape(once('gem', () => new THREE.OctahedronGeometry(1)), pick(['#4f8a48', '#76b05a']), F(u - 0.24 + i * 0.16, y - 0.42, 0.14), [r(), r(), r()], 0.11)), shape(once('gem', () => new THREE.OctahedronGeometry(1)), pick(BLOOM3), F(u - 0.22 + i * 0.15 + r() * 0.05, y - 0.35 + r() * 0.05, 0.2), [r(), r(), r()], 0.065)); }
      };
      const house = (list, px, pz, tall) => {
        const kind = Math.floor(r() * 4), w = 2.3 + r() * 1.3, stuff = pick([0, 0, 1, 2, 2]), trim = pick(TRIM), shut = pick(SHUT);
        const h = !tall ? 1.6 + r() * 0.9 : kind === 3 ? 4.5 + r() * 2.5 : kind === 2 ? 2.4 + r() * 2 : 2.4 + r() * 3.6, top = GROUND + h;
        const c = stuff === 1 ? pick(['#e09070', '#c8705a', '#e8b080', '#b87868']) : stuff === 2 ? pick(['#f6ead0', '#f2dcc0', '#e8e4d4']) : pick(HOUSE), wk = stuff === 1 ? 'brick' : 'plaster', rc = pick(ROOF);
        list.push(tag(wk, ubox(c, w, h, w, [px, GROUND + h / 2, pz])), tag('stone', ubox('#b0a496', w + 0.1, 0.4, w + 0.1, [px, GROUND + 0.2, pz])), tag('pave', ubox('#cfc2ac', w + 1.3, 0.07, w + 1.3, [px, GROUND + 0.035, pz], 1.8, 1.8)));
        const sides = [on(px, pz, w, 0), on(px, pz, w, 1)], floors = Math.max(1, Math.floor((h - 0.2) / 1.25));
        const door = r() < 0.5 ? 0 : 1, shop = r(), style = r() < 0.55 ? 1 : 2;
        sides.forEach((F, side) => {
          const ry = side ? 0 : Math.PI / 2;
          if (list === town) { const q = F(side === door ? w / 4 : -w / 4, GROUND, 0.55); streak(q[0], GROUND + 0.092, q[2], '#e8904a', 2.4, 0.55); }
          for (const u of [-w / 2, w / 2]) if (stuff !== 1 && (side === 1 || u < 0)) list.push(tag(stuff === 2 ? 'wood' : 'stone', box(stuff === 2 ? '#6a4228' : '#efe2c8', ...flat(side, 0.15, h, 0.09), F(u, GROUND + h / 2, 0.02))));
          for (let j = 0; j < floors; j++) {
            const y = GROUND + 0.9 + j * 1.25;
            if (stuff === 2) {
              list.push(tag('wood', box('#6a4228', ...flat(side, w, 0.11, 0.08), F(0, y + 0.62, 0.02))), tag('wood', box('#6a4228', ...flat(side, 0.11, 1.25, 0.08), F(0, y, 0.02))));
              if (j > 0) for (const s of [-1, 1]) list.push(tag('wood', box('#6a4228', ...flat(side, 0.08, 0.6, 0.07), F(s * (w / 2 - 0.2), y - 0.3, 0.015), side ? [0, 0, s * 0.65] : [s * 0.65, 0, 0])));
            }
            for (const u of [-w / 4 - 0.03, w / 4 + 0.03]) {
              if (j === 0 && side === door && u < 0) {
                list.push(tag('pane', card(shut, 0.62, 1.1, F(u, GROUND + 0.56, 0.06), 5, ry)), tag('wood', box(trim, ...flat(side, 0.78, 0.11, 0.18), F(u, GROUND + 1.17, 0.07))), tag('stone', box('#c8bca8', ...flat(side, 0.9, 0.12, 0.34), F(u, GROUND + 0.09, 0.22))),
                  tag('cloth', box(pick(['#a8483a', '#4a6a8a', '#8a7a3a']), ...flat(side, 0.66, 0.04, 0.42), F(u, GROUND + 0.09, 0.62))));
              } else window1(list, F, side, u, y, trim, shut, style);
            }
          }
          if (side === door && shop < 0.45) {
            const stripe = pick(['#d9433c', '#3a7ac0', '#3a9a6a', '#d98a3a']), n = Math.floor(w / 0.32);
            for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * w / n; list.push(tag('cloth', box(i % 2 ? '#fff6e8' : stripe, ...flat(side, w / n, 0.05, 0.62), F(u, GROUND + 1.48, 0.29), side ? [0.45, 0, 0] : [0, 0, -0.45])), tag('cloth', box(i % 2 ? '#fff6e8' : stripe, ...flat(side, w / n * 0.8, 0.12, 0.03), F(u, GROUND + 1.28, 0.57)))); }
            const k = r() < 0.5 ? 6 : 7;
            list.push(tag('wood', box('#5a3418', ...flat(side, 0.82, 0.6, 0.08), F(w / 4, GROUND + 2.0, 0.08))), tag('pane', card('#ffffff', 0.72, 0.5, F(w / 4, GROUND + 2.0, 0.13), k, ry)));
          }
        });
        if (kind === 0 || kind === 1) {
          const rh = kind ? w * 0.62 : w * 0.42 + r() * 0.4, along = r() < 0.5 ? 'z' : 'x';
          gable(list, { x: px, z: pz, top, w, rh, col: rc, wall: c, wk, trim, along });
          window1(list, sides[along === 'z' ? 1 : 0], along === 'z' ? 1 : 0, 0, top + rh * 0.34, trim, shut, 0);
          const cx = px - w * 0.24, cz = pz - w * 0.2, cy = top + rh * 0.75;
          list.push(tag('brick', ubox('#c07058', 0.34, 1, 0.34, [cx, cy, cz], 1, 1)), tag('stone', box('#d8ccb8', 0.46, 0.1, 0.46, [cx, cy + 0.54, cz])), rod('#a85030', 0.07, 0.09, 0.2, [cx, cy + 0.68, cz], null, 6));
        } else if (kind === 2) {
          list.push(tag('pave', ubox('#a89888', w * 0.96, 0.06, w * 0.96, [px, top + 0.02, pz], 1, 1)));
          for (const [dx, dz, a, b] of [[0, 0.5, w, 0.16], [0.5, 0, 0.16, w], [0, -0.5, w, 0.16], [-0.5, 0, 0.16, w]]) list.push(tag(wk, ubox(c, a, 0.28, b, [px + dx * w, top + 0.14, pz + dz * w])), tag('stone', box('#e8dcc4', a + 0.1, 0.07, b + 0.1, [px + dx * w, top + 0.31, pz + dz * w])));
          for (const s of [-0.4, 0.4]) list.push(tag('wood', box('#4a3428', 0.07, 1.2, 0.07, [px + s * w, top + 0.6, pz])));
          list.push(box('#4a3428', w * 0.8, 0.02, 0.02, [px, top + 1.18, pz]));
          ['#f4f0e6', '#d9433c', '#4f8ad0'].forEach((cl, i) => list.push(tag('cloth', box(cl, w * 0.17, 0.55, 0.04, [px + (i - 1) * w * 0.25, top + 0.88, pz], [0.12 * (i - 1), 0, 0.05 * (i - 1)]))));
          for (const s of [-0.28, 0.3]) list.push(tag('brick', rod('#c96a48', 0.2, 0.15, 0.24, [px + w * 0.3, top + 0.17, pz + s * w], null, 8)), canopy(r, [px + w * 0.3, top + 0.45, pz + s * w], 0.22, 22, ['#4f8a48', '#76b05a'], 0.11));
        } else {
          list.push(tag('tile', shape(once('cone4', () => tiled(new THREE.ConeGeometry(0.74, 1, 4, 1, true))), rc, [px, top + 1.05, pz], [0, Math.PI / 4, 0], [w, 2.1, w])), tag('stone', box('#e8dcc4', w + 0.3, 0.14, w + 0.3, [px, top + 0.02, pz])),
            tag('stone', rod('#e8dcc4', 0.55, 0.55, h + 0.7, [px + w / 2, GROUND + (h + 0.7) / 2, pz + w / 2], null, 10)), tag('stone', rod('#c8bca8', 0.64, 0.64, 0.14, [px + w / 2, GROUND + h + 0.7, pz + w / 2], null, 10)),
            tag('tile', shape(once('cone10', () => tiled(new THREE.ConeGeometry(0.72, 1.4, 10, 1, true))), rc, [px + w / 2, top + 1.4, pz + w / 2])), orb('#f4c542', 0.1, [px + w / 2, top + 2.15, pz + w / 2]));
          for (let y = GROUND + 1.2; y < top; y += 1.25) list.push(tag('pane', card('#ffffff', 0.3, 0.55, [px + w / 2 + 0.4, y, pz + w / 2 + 0.4], 2, Math.PI / 4)));
        }
      };
      for (let x = -30; x < 40; x += 5.4) for (let z = -32; z < 40; z += 5.4) {
        const px = x + r() * 1.6, pz = z + r() * 1.6;
        if (!free(px, pz, 5) || life.some(([a, b]) => Math.hypot(a - px, b - pz) < 3.4)) continue;
        // 手前に高い家を置かない
        const low = busy.every(([a, b]) => (a + b) - (px + pz) > 3 || Math.hypot(a - px, b - pz) > 14);
        const far = px + pz < -40, list = far ? behind : town;
        const kind = r();
        if (kind < 0.66) house(list, px, pz, low);
        else if (kind < 0.85) {
          list.push(tag('wood', rod('#8a5a38', 0.12, 0.23, 1.5, [px, GROUND + 0.75, pz])));
          const R = 0.95 + r() * 0.3, hy = GROUND + 1.9 + r() * 0.3, greens = pick([['#5a9a48', '#76b05a', '#4a8a50'], ['#6aa844', '#8ac058', '#5a9840'], ['#d8a03a', '#c87830', '#e8c050'], ['#4a8a50', '#5a9a48', '#3a7a48']]);
          for (const [dx, dy, dz, k] of [[0, 0.25, 0, 1], [-0.6, -0.15, 0.25, 0.7], [0.55, -0.1, -0.35, 0.68], [0.3, -0.25, 0.5, 0.6]]) {
            list.push(canopy(r, [px + dx, hy + dy, pz + dz], R * k, Math.round(54 * k * k), greens, 0.22), tag('leaf', shape(once('ico0', () => new THREE.IcosahedronGeometry(1, 0)), greens[2], [px + dx, hy + dy - 0.05, pz + dz], null, [R * k * 0.62, R * k * 0.62, R * k * 0.62])));
            for (let i = 7 * (Math.round(120 * k * k) - Math.round(54 * k * k)); i > 0; i--) r(); // 葉を減らしても町並みを変えない
          }
          for (const a of [0.6, -0.7]) list.push(tag('wood', rod('#8a5a38', 0.05, 0.08, 0.8, [px + a * 0.35, GROUND + 1.55, pz], [0, 0, -a], 5)));
          list.push(tag('stone', rod('#a89c8c', 0.55, 0.6, 0.14, [px, GROUND + 0.07, pz], null, 10)));
          for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 0.5 + r() * 1.5; list.push(shape(once('fallen', () => new THREE.CircleGeometry(0.11, 4)), pick(['#d8903a', '#c8602a', '#e8c050', '#8a9a40']), [px + Math.cos(a) * d, GROUND + 0.085 + r() * 0.01, pz + Math.sin(a) * d], [-Math.PI / 2, 0, r() * TAU], [1.3, 0.75, 1])); }
        } else {
          list.push(tag('brass', rod('#3a3a48', 0.06, 0.1, 2.6, [px, GROUND + 1.3, pz])), tag('brass', rod('#3a3a48', 0.3, 0.12, 0.14, [px, GROUND + 2.97, pz])), tag('stone', rod('#a89c8c', 0.2, 0.26, 0.2, [px, GROUND + 0.1, pz])));
          if (!far) { lights.push(orb('#ffffff', 0.17, [px, GROUND + 2.75, pz])); streak(px, GROUND + 0.09, pz, '#ffb860', 4.6, 0.55); pools.push(shape(new THREE.CircleGeometry(2.6, 24), '#ffffff', [px, GROUND + 0.1, pz], [-Math.PI / 2, 0, 0])); }
        }
      }
      // 水たまり
      const wet = [];
      for (let i = 0; i < 500 && wet.length < 150; i++) {
        const x = -26 + r() * 62, z = -26 + r() * 62;
        if (!free(x, z, 2.5)) continue;
        const a = r() * TAU;
        for (let k = 0; k < 3; k++) wet.push(shape(once('wet', () => new THREE.CircleGeometry(1, 9)), '#ffffff', [x + Math.cos(a) * k * 0.45, GROUND + 0.012 + k * 0.001, z + Math.sin(a) * k * 0.45], [-Math.PI / 2, 0, r() * TAU], [0.55 - k * 0.12 + r() * 0.3, 0.32 + r() * 0.2, 1]));
      }
      const water = parts(wet, false, once('m-wet', () => new THREE.MeshStandardMaterial({ color: '#8ca0b8', roughness: 0.04, metalness: 0.55, transparent: true, opacity: 0.6, depthWrite: false })));
      water.children.forEach(fx); group.add(water);
      anim.push(() => { const wet = clamp(1.3 - Math.abs(clock.p - 2.1) * 2); water.children.forEach((o) => { o.material.opacity = 0.24 + wet * 0.66; o.material.color.setRGB(0.26 + wet * 0.2, 0.35 + wet * 0.24, 0.48 + wet * 0.36); }); });
      // 通りの帯。れんがの車道と縁石と轍
      for (const [ax, az, len, alongX] of [[5, 29.6, 76, true], [30.4, 2, 76, false], [-12, 1, 56, false], [2, -14, 60, true]]) {
        for (let t = -len / 2; t < len / 2; t += 4) {
          const x = alongX ? ax + t + 2 : ax, z = alongX ? az : az + t + 2;
          if (!free(x, z, 3)) continue;
          const sz = (a, b) => (alongX ? [a, b] : [b, a]), at1 = (u, v, y) => (alongX ? [x + u, y, z + v] : [x + v, y, z + u]), [w1, d1] = sz(4, 2.2);
          town.push(tag('brick', ubox('#b89484', w1, 0.03, d1, [x, GROUND + 0.015, z])));
          for (const v of [-1.18, 1.18]) { const [a, b] = sz(3.96, 0.18); town.push(tag('stone', ubox('#d0c4b0', a, 0.1, b, at1(0, v, GROUND + 0.05)))); }
          for (const v of [-0.45, 0.45]) { const [a, b] = sz(4, 0.09); town.push(box('#6a4a40', a, 0.012, b, at1(0, v, GROUND + 0.034))); }
        }
      }
      group.add(parts(town, false, undefined, 26));
      const day = [parts(behind, false, undefined, 30)];
      day[0].traverse((o) => { o.castShadow = false; });
      group.add(...day);

      // ---- 夜の町影。屋上の奥に家の形を三列重ね、その中に窓を灯す ----
      {
        const dark = [], glass = [], lamps = [], halo = [], chimneys = [], roof = [], stone = [], spill = [];
        // 屋上の奥へ d、横へ u
        const at = (d, u) => [-15 + (u - d) * k7, -15 - (u + d) * k7];
        const tint = (c, k, to = '#8fa8ff') => '#' + lin(c).lerp(lin(to), k).getHexString();
        // 月の当たる面と陰の面。足もとは街の灯りともやで少し明るい
        const nbox = (c, w, h, d, p, rot) => {
          const g = box(c, w, h, d, p, rot), col = g.attributes.color, nr = g.attributes.normal, ps = g.attributes.position, lo = lin('#3a3050');
          const t = new THREE.Color(), y0 = p[1] - h / 2;
          for (let i = 0; i < col.count; i++) {
            t.fromBufferAttribute(col, i);
            const k = nr.getY(i) > 0.5 ? 1.35 : nr.getZ(i) > nr.getX(i) + 0.1 ? 0.75 : 1.6;
            t.multiplyScalar(k);
            if (h > 1.5) t.lerp(lo, 0.55 * clamp(1 - (ps.getY(i) - y0) / h * 1.6));
            col.setXYZ(i, t.r, t.g, t.b);
          }
          return g;
        };
        const window2 = (c, w, h, p, side) => {
          glass.push(card(c, w, h, p, Math.floor(r() * 4), side ? 0 : Math.PI / 2));
          const q = side ? [p[0], p[1], p[2] + 0.03] : [p[0] + 0.03, p[1], p[2]];
          spill.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), '#ffffff', q, [0, side ? 0 : Math.PI / 2, 0], [w * 3, h * 2.4, 1]));
          // 灯った窓の中身。桟、寄せたカーテン、人の影
          const at2 = (du, dy, dn) => (side ? [p[0] + du, p[1] + dy, p[2] + dn] : [p[0] + dn, p[1] + dy, p[2] - du]);
          const bar = (c, bw, bh, du, dy, dn = 0.03) => dark.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), c, at2(du, dy, dn), [0, side ? 0 : Math.PI / 2, 0], [bw, bh, 1]));
          bar('#2a2450', w + 0.08, 0.05, 0, h / 2); bar('#2a2450', 0.04, h, 0, 0); bar('#2a2450', w, 0.04, 0, h * 0.06);
          for (const e of [-1, 1]) bar('#2a2450', 0.05, h, e * w / 2, 0);
          const kind = r();
          if (kind < 0.36) { const c = ['#c8485a', '#d98a3a', '#5a8ac0', '#e8d0a0'][Math.floor(r() * 4)]; for (const e of [-1, 1]) { bar(c, w * 0.22, h * 0.92, e * w * 0.36, 0, 0.02); bar(c, w * 0.34, h * 0.24, e * w * 0.3, h * 0.36, 0.022); } }
          else if (kind < 0.55) { const du = (r() < 0.5 ? -1 : 1) * w * 0.22; bar('#4a2a3a', w * 0.34, h * 0.3, du, -h * 0.33, 0.035); dark.push(shape(once('head', () => new THREE.CircleGeometry(1, 10)), '#4a2a3a', at2(du, -h * 0.08, 0.036), [0, side ? 0 : Math.PI / 2, 0], [w * 0.15, w * 0.15, 1])); }
          stone.push(nbox('#2c3a6a', ...(side ? [w + 0.14, 0.09, 0.16] : [0.16, 0.09, w + 0.14]), side ? [p[0], p[1] - h / 2 - 0.05, p[2] + 0.04] : [p[0] + 0.04, p[1] - h / 2 - 0.05, p[2]]));
        };
        // 灯らない窓。暗いガラス、縦の桟、窓台の板
        const flatWin = (pane, mull, sill, p, side) => {
          for (const [c, bw, bh, dy, dn] of [[pane, 0.42, 0.6, 0, 0], [mull, 0.03, 0.6, 0, 0.005], [sill, 0.52, 0.06, -0.33, 0.01]]) dark.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), c, side ? [p[0], p[1] + dy, p[2] + dn] : [p[0] + dn, p[1] + dy, p[2]], [0, side ? 0 : Math.PI / 2, 0], [bw, bh, 1]));
        };
        const shade = (d, u, w, h, col, kind, far) => {
          const [x, z] = at(d, u), top = GROUND + h;
          dark.push(nbox(col, w, h, w, [x, GROUND + h / 2, z]));
          // 壁と瓦は昼の家の色を夜に沈める。遠いほど空の色
          const HUE = ['#e8a85a', '#c9605a', '#7ab0a0', '#e8d8b0', '#8a9ac8', '#d98a6a'], TILE = ['#c8584a', '#5a70b0', '#5a9070', '#a85a90'];
          const own = tint(col, 0.22 - far * 0.14, HUE[Math.floor(r() * 6)]), roofCol = tint(col, 0.5 - far * 0.3, TILE[Math.floor(r() * 4)]), rim = tint(col, 0.42 - far * 0.18);
          dark[dark.length - 1] = nbox(own, w, h, w, [x, GROUND + h / 2, z]);
          const roofList = [];
          if (kind === 0 || kind === 1) gable(roofList, { x, z, top, w, rh: 0.9 + r() * 0.9, col: roofCol, wall: own, wk: 'wall', trim: rim, along: kind ? 'x' : 'z' });
          else if (kind === 2) {
            // 手すりのある平らな屋根。小屋と洗濯物
            const q = w / 2;
            dark.push(nbox(tint(col, 0.05), w - 0.2, 0.06, w - 0.2, [x, top + 0.03, z]));
            for (const [dx, dz] of [[q, 0], [-q, 0], [0, q], [0, -q]]) dark.push(nbox(rim, dx ? 0.12 : w + 0.12, 0.09, dx ? w + 0.12 : 0.12, [x + dx, top + 0.46, z + dz]));
            for (let a = -q; a <= q + 0.01; a += w / 5) dark.push(box(rim, 0.05, 0.42, 0.05, [x + q, top + 0.23, z + a]), box(tint(rim, 0.2, '#05071a'), 0.05, 0.42, 0.05, [x + a, top + 0.23, z + q]));
            const hx = x - w * 0.16, hz = z - w * 0.18;
            dark.push(nbox(tint(own, 0.1), 0.95, 0.85, 0.95, [hx, top + 0.45, hz]));
            gable(roofList, { x: hx, z: hz, top: top + 0.87, w: 1, rh: 0.4, col: roofCol, wall: own, wk: 'wall', trim: rim, along: r() < 0.5 ? 'x' : 'z', ov: 0.14 });
            if (r() < 0.6) window2('#ffd090', 0.32, 0.5, [hx + 0.51, top + 0.36, hz], 0);
            if (r() < 0.6) {
              for (const a of [-0.3, 0.3]) dark.push(box(rim, 0.04, 0.8, 0.04, [x + a * w, top + 0.4, z + w * 0.24]));
              dark.push(box(rim, w * 0.6, 0.02, 0.02, [x, top + 0.78, z + w * 0.24]));
              for (let i = 0; i < 3; i++) dark.push(box(tint(['#f4f0e6', '#d9605a', '#6a9ad8'][i], 0.45, '#1a2458'), 0.32, 0.34 + (i % 2) * 0.1, 0.03, [x + (i - 1) * 0.46, top + 0.6 - (i % 2) * 0.05, z + w * 0.24]));
            }
          }
          else { roof.push(shape(once('cone4', () => tiled(new THREE.ConeGeometry(0.74, 1, 4, 1, true))), roofCol, [x, top + 1.3, z], [0, Math.PI / 4, 0], [w, 2.6, w])); dark.push(nbox(rim, w + 0.18, 0.1, w + 0.18, [x, top + 0.02, z]), rod(rim, 0.03, 0.03, 0.5, [x, top + 2.75, z], null, 4)); }
          // 月の当たる流れと陰の流れ
          for (const g of roofList) {
            const nr = g.attributes.normal, c = g.attributes.color;
            for (let i = 0; i < c.count; i++) { const k = nr.getX(i) > 0.3 ? 1.35 : nr.getZ(i) > 0.3 ? 0.72 : nr.getY(i) > 0.9 ? 1.2 : 0.9; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
            (g.userData.k === 'tile' ? roof : dark).push(g);
          }
          if (kind !== 3 && r() < 0.55) {
            const cx = x - w * 0.25, cz = z - w * 0.2;
            stone.push(nbox(tint(col, 0.22), 0.42, 1.3, 0.42, [cx, top + 0.65, cz]), nbox(rim, 0.56, 0.1, 0.56, [cx, top + 1.34, cz]));
            dark.push(rod(tint(col, 0.2), 0.09, 0.11, 0.24, [cx, top + 1.5, cz], null, 6)); chimneys.push([cx, top + 1.6, cz]);
          }
          let low = true;
          for (let y = Math.max(GROUND + 0.8, top - 4.45); y < top - 0.5; y += 1.25) for (const s of [-w / 4, w / 4]) {
            const lit = r() < 0.4, lit2 = r() < 0.4;
            if (lit) window2(r() < 0.8 ? '#ffe0b0' : '#fff0d0', 0.56, 0.74, [x + w / 2 + 0.03, y, z + s], 0);
            else flatWin(tint(col, 0.1, '#04061a'), tint(col, 0.3), rim, [x + w / 2 + 0.01, y, z + s], 0);
            if (lit2) window2(r() < 0.8 ? '#ffc890' : '#ffe0b0', 0.56, 0.74, [x + s, y, z + w / 2 + 0.03], 1);
            else flatWin(tint(col, 0.1, '#04061a'), tint(col, 0.2), tint(rim, 0.3, '#05071a'), [x + s, y, z + w / 2 + 0.01], 1);
            if (low && (lit || lit2)) { spill.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), '#ffffff', [x + (lit ? w / 2 + 0.9 : s), GROUND + 0.05, z + (lit ? s : w / 2 + 0.9)], [-Math.PI / 2, 0, 0], [2.4, 2.4, 1])); low = false; }
          }
        };
        for (const [d, lo, hi, col, from, far] of [[5, 3, 8, '#0a1030', 17, 0], [13, 3.5, 8, '#101a42', 0, 0.2], [27, 2.5, 5.5, '#1a2860', 0, 0.6], [34, 1.6, 3.6, '#2e4488', 0, 1]]) {
          for (let u = -40 + r() * 2; u < 40;) {
            const w = 2.6 + r() * 2;
            if (Math.abs(u) >= from && !(d > 30 && u > -19 && u < -5)) shade(d + r() * 1.6, u + w / 2, w, lo + r() * (hi - lo), col, Math.floor(r() * 4), far);
            u += w - 0.3;
          }
        }
        // 丘の上の時計塔。石積みと文字盤
        {
          const [x, z] = at(31, -10);
          const turn = [0, Math.PI / 4, 0], out2 = (dx, y, k) => [x + (k + dx) * k7, y, z + (k - dx) * k7];
          for (let i = 0; i < 420; i++) r();
          // 塔の後ろも家並み。遠い列のすき間を低い屋根で埋める
          for (let u = -20; u < -4;) { const w = 2.6 + r() * 1.2; shade(34 + r(), u + w / 2, w, 1.8 + r() * 1.8, '#2e4488', Math.floor(r() * 2), 1); u += w - 0.3; }
          const course = (c, w, h, y) => stone.push(nbox(c, w, h, w, [x, y, z], turn));
          course('#2e3c72', 2.3, 5.6, GROUND + 2.8);
          course('#3a4a86', 2, 8, GROUND + 9.5); course('#6a80c0', 2.5, 0.22, GROUND + 13.55); course('#6a80c0', 2.3, 0.18, GROUND + 11.3); course('#55699c', 2.35, 0.3, GROUND + 5.7);
          for (const [a, b] of [[1, 1], [1, -1], [-1, 1]]) stone.push(nbox('#5a70ac', 0.22, 8, 0.22, [x + (a + b) * k7, GROUND + 9.5, z + (b - a) * k7], turn));
          roof.push(shape(once('cone4', () => tiled(new THREE.ConeGeometry(0.74, 1, 4, 1, true))), '#6a7ccc', [x, GROUND + 15.3, z], [0, Math.PI / 4 + Math.PI / 4, 0], [2.5, 3.2, 2.5]));
          dark.push(orb('#d8b870', 0.16, [x, GROUND + 17, z]), rod('#d8b870', 0.03, 0.03, 0.5, [x, GROUND + 17.2, z], null, 4));
          const dial = new THREE.Mesh(new THREE.CircleGeometry(0.86, 32), new THREE.MeshBasicMaterial({ fog: false, color: '#f0e4c0', map: pic('dial', 256, (g, s) => {
            dot(g, '#6a5430', 128, 128, 128); dot(g, '#fff4d4', 128, 128, 112);
            const q = g.createRadialGradient(128, 128, 20, 128, 128, 112); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(190,140,70,.45)'); g.fillStyle = q; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.fill();
            g.strokeStyle = '#4a3418'; g.lineCap = 'round';
            for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, m = i % 5 ? 101 : 82; g.lineWidth = i % 5 ? 2 : 9; g.beginPath(); g.moveTo(128 + Math.cos(a) * m, 128 + Math.sin(a) * m); g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.stroke(); }
            g.lineWidth = 11; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke(); g.lineWidth = 13; g.beginPath(); g.moveTo(128, 128); g.lineTo(172, 144); g.stroke(); dot(g, '#4a3418', 128, 128, 11);
          }) }));
          dial.position.set(...out2(0, GROUND + 12.4, 1.06)); dial.rotation.y = Math.PI / 4; group.add(fx(dial)); anim.push(() => { dial.visible = clock.p > 1.9; });
          for (const y of [10.2, 8.4, 6.9]) { window2('#ffe0b0', 0.42, 0.8, out2(0, GROUND + y, 1.02), 1); const g = glass[glass.length - 1], pos = out2(0, GROUND + y, 1.03); g.translate(-pos[0], -pos[1], -(pos[2])); g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 4)); g.translate(...pos); spill.pop(); spill.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), '#ffffff', out2(0, GROUND + y, 1.08), turn, [1.4, 1.8, 1])); stone.pop(); }
          for (const y of [4.6, 2.9]) window2('#ffd090', 0.42, 0.7, out2(0, GROUND + y, 1.17), 1);
        }
        // 通りの街灯の帯
        for (let u = -38; u < 40; u += 2.4) {
          const [x, z] = at(20.5 + Math.sin(u * 0.17) * 1.2, u);
          dark.push(rod('#05071a', 0.07, 0.1, 2.6, [x, GROUND + 1.3, z], null, 5));
          lamps.push(shape(once('lampgem', () => new THREE.OctahedronGeometry(0.22)), '#ffd488', [x, GROUND + 2.8, z]));
          dark.push(nbox('#2c3a6a', 0.56, 0.12, 0.56, [x, GROUND + 3.08, z]));
          spill.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), '#ffffff', [x + 0.1, GROUND + 2.8, z + 0.1], [0, Math.PI / 4, 0], [1.6, 1.6, 1]));
          halo.push(shape(once('halo', () => new THREE.CircleGeometry(2.6, 12)), '#ffffff', [x, GROUND + 0.04, z], [-Math.PI / 2, 0, 0]));
          // ぬれた石に、灯りが手前へ伸びる
          for (const [o, len, wd] of [[1.7, 3.6, 0.42], [3.4, 1.4, 0.3]]) spill.push(shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), '#ffffff', [x + o * k7, GROUND + 0.07, z + o * k7], [-Math.PI / 2, 0, Math.PI / 4], [wd, len, 1]));
        }
        const flat = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
        const glowSoft = (color, o) => new THREE.MeshBasicMaterial({ map: soft(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...o });
        const night = [new THREE.Mesh(mergeGeometries(dark), flat()), new THREE.Mesh(mergeGeometries(stone), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, map: brickTex() })),
          new THREE.Mesh(mergeGeometries(roof), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, map: tileTex(), color: '#d8e0ff' })),
          new THREE.Mesh(mergeGeometries(glass), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, map: atlas(1) })), new THREE.Mesh(mergeGeometries(lamps), flat()),
          new THREE.Mesh(mergeGeometries(halo), glowSoft('#e08a2a')), new THREE.Mesh(mergeGeometries(spill), glowSoft('#7a3c10'))];
        // 遠くほど青くかすむ幕
        const veil = pic('veil', 64, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#000000'); q.addColorStop(0.45, '#303030'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
        for (const [d, h, o] of [[10.5, 6, 0.13], [22, 8, 0.18], [31.5, 9, 0.2]]) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(100, h), new THREE.MeshBasicMaterial({ color: '#3858b8', alphaMap: veil, transparent: true, opacity: o, depthWrite: false, fog: false }));
          const [x, z] = at(d, 0); m.position.set(x, GROUND + h / 2, z); m.rotation.y = Math.PI / 4; night.push(m);
        }
        // 地面はここで切る。その先は遠い屋根、丘、もや、星の空
        {
          const W = 150, H = 30;
          const units = (g, s) => { g.setTransform(s / W, 0, 0, -s / H, s / 2, s); };
          const back = pic('sky', 2048, (g, s, r) => {
            units(g, s);
            const sky = g.createLinearGradient(0, H, 0, 0);
            for (const [y, c] of [[H, '#070c2a'], [14, '#111c52'], [10, '#22337a'], [7.5, '#4a5aa0'], [5, '#5a66a4'], [0, '#1a2458']]) sky.addColorStop(1 - y / H, c);
            g.fillStyle = sky; g.fillRect(-W / 2, 0, W, H);
            const ridge = (base, amp, col, step, ph) => {
              g.fillStyle = col; g.beginPath(); g.moveTo(-W / 2, 0);
              for (let x = -W / 2; x <= W / 2 + step; x += step) g.lineTo(x, base + amp * (0.62 * Math.sin(x * 0.19 + ph) + 0.38 * Math.sin(x * 0.53 + ph * 2.7)));
              g.lineTo(W / 2, 0); g.fill();
            };
            const haze = (y0, y1, a) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(110,128,200,${a})`); q.addColorStop(1, 'rgba(110,128,200,0)'); g.fillStyle = q; g.fillRect(-W / 2, y0, W, y1 - y0); };
            ridge(7, 1.3, '#31428a', 1, 1); haze(5, 8, 0.5); ridge(5.2, 1.2, '#212f6c', 0.8, 4); haze(3.5, 6, 0.42);
            for (let i = 0; i < 260; i++) { const x = r() * W - W / 2, y = 0.6 + r() * r() * 5.6; dot(g, r() < 0.75 ? 'rgba(255,200,120,.85)' : 'rgba(200,220,255,.7)', x, y, 0.05 + r() * 0.05); }
            for (let x = -W / 2; x < W / 2;) {
              const w = 1 + r() * 1.8, h = 1.4 + r() * 2.2;
              g.fillStyle = ['#131c4a', '#18224f', '#101840'][Math.floor(r() * 3)]; g.fillRect(x, 0, w, h);
              if (r() < 0.6) { g.beginPath(); g.moveTo(x - 0.1, h); g.lineTo(x + w / 2, h + 0.5 + r() * 0.7); g.lineTo(x + w + 0.1, h); g.fill(); }
              else g.fillRect(x + w * 0.2, h, 0.3, 0.55);
              for (let i = 0; i < 4; i++) if (r() < 0.45) rect(g, '#ffc478', x + 0.2 + r() * (w - 0.5), 0.3 + r() * (h - 0.6), 0.16, 0.24);
              x += w * 0.92;
            }
            haze(0, 3, 0.35);
          });
          const front = pic('stars', 2048, (g, s, r) => {
            units(g, s);
            for (let i = 0; i < 900; i++) {
              const x = r() * W - W / 2, y = 7.4 + r() * (H - 7.4), k = r();
              dot(g, k < 0.12 ? '#ffe0b0' : '#e4ecff', x, y, k > 0.96 ? 0.15 : 0.04 + r() * 0.055);
              if (k > 0.96) { dot(g, 'rgba(190,210,255,.18)', x, y, 0.45); g.fillStyle = 'rgba(220,232,255,.55)'; g.fillRect(x - 0.55, y - 0.025, 1.1, 0.05); g.fillRect(x - 0.025, y - 0.55, 0.05, 1.1); }
            }
          });
          const card2 = (map, d, o) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false, ...o }));
            const [x, z] = at(d, 0); m.position.set(x, GROUND + H / 2, z); m.rotation.y = Math.PI / 4; night.push(m); return m;
          };
          card2(back, 40.5);
          const stars = card2(front, 40.3, { transparent: true, depthWrite: false });
          anim.push(() => { stars.material.opacity = clamp((clock.p - 2.2) * 2.5); });
        }
        for (const m of night) group.add(fx(m));
        // 煙突の煙
        const picked = chimneys.sort((p, q) => (q[0] + q[2]) - (p[0] + p[2])).filter((p, i) => i % 3 === 0).slice(0, 8), N = 9;
        const smoke = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), puffMat('#9aa8dc', 0.42), picked.length * N));
        smoke.frustumCulled = false; group.add(smoke);
        anim.push((t) => {
          const dusk = clock.p > 1.9;
          for (const m of night) m.visible = dusk;
          for (const m of day) m.visible = !dusk;
          smoke.visible = dusk; if (!dusk) return;
          picked.forEach(([x, y, z], c) => { for (let i = 0; i < N; i++) { const k = (t * 0.14 + i / N + c * 0.37) % 1; O.position.set(x + k * 1.5 + Math.sin(k * 6 + c) * 0.2, y + k * 2.6, z - k * 1.5); O.quaternion.copy(facing()); O.rotateZ(i * 2.3 + c + k); O.scale.setScalar((0.28 + k * 0.85) * Math.min(1, (1 - k) * 2)); O.updateMatrix(); smoke.setMatrixAt(c * N + i, O.matrix); } });
          smoke.instanceMatrix.needsUpdate = true;
        });
      }
      if (pools.length) {
        const glow = pic('pool', 128);
        const light = fx(new THREE.Mesh(mergeGeometries(pools), new THREE.MeshBasicMaterial({ map: glow, color: '#000000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))); group.add(light);
        const street = std('street'); street.emissiveMap = street.map; street.emissive.set('#3a4a9a');
        anim.push(() => { const night = clamp(clock.p - 1.4); light.visible = night > 0; light.material.color.setRGB(night * 0.55, night * 0.28, night * 0.06); street.emissiveIntensity = night * 0.3; street.color.setRGB(1 - night * 0.42, 1 - night * 0.3, 1); });
      }
    }
    group.add(parts(out, true), parts(lights, false, 'lamp'));
    if (warm.length) group.add(mesh(warm, std('warm', { color: '#ff9a70', emissive: lin('#ff6a40'), emissiveIntensity: 1.6 }), false));
    // ぬれた床。音楽室の平らな所に水たまりと窓の映り
    {
      for (const [z, c] of [[4.6, '#ff9a70'], [8.4, '#ffc880']]) streak(-8.8, 7.222, z, c, 3, 0.7);
      streak(-6.1, 7.224, 5.9, '#ffd890', 2.6, 0.4);
      const water2 = pic('mizu', 256, (g, s) => {
        // ふちのぼけた水面。空の色と、窓の灯りのにじみだけ
        g.filter = 'blur(7px)';
        const sky = g.createLinearGradient(0, 0, s, s); sky.addColorStop(0, 'rgba(24,38,108,.6)'); sky.addColorStop(1, 'rgba(120,154,224,.45)');
        g.fillStyle = sky; g.beginPath();
        for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = s * 0.36 * (1 + 0.2 * Math.sin(a * 3 + 1) + 0.13 * Math.sin(a * 5 + 4)); g.lineTo(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q * 0.9); }
        g.closePath(); g.fill();
        g.filter = 'blur(16px)';
        g.fillStyle = 'rgba(255,190,120,.42)'; g.beginPath(); g.ellipse(s * 0.44, s * 0.56, s * 0.2, s * 0.09, -0.3, 0, TAU); g.fill();
        g.fillStyle = 'rgba(214,232,255,.4)'; g.beginPath(); g.ellipse(s * 0.62, s * 0.36, s * 0.14, s * 0.07, -0.3, 0, TAU); g.fill();
        g.filter = 'none';
      });
      const pools2 = [[-4.2, 8.9, 1.9, 1.3], [-4.0, 4.3, 1.4, 1.0], [-7.7, 7.6, 1.25, 1.1], [-5.2, 9.7, 0.9, 0.7], [-7.2, 3.8, 1.1, 0.75]].map(([x, z, w, h], i) => shape(once('spq', () => new THREE.PlaneGeometry(1, 1)), '#ffffff', [x, 7.208 + i * 0.001, z], [-Math.PI / 2, 0, Math.PI / 4], [i % 2 ? -w : w, h, 1]));
      const puddle = fx(mesh(pools2, new THREE.MeshBasicMaterial({ map: water2, transparent: true, opacity: 0, depthWrite: false, fog: false }), false));
      const shine = fx(mesh(streaks, new THREE.MeshBasicMaterial({ map: soft(), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), false));
      group.add(puddle, shine);
      // 夜の屋上。天窓と灯りのまわりの暖かい照り返しと、月の当たる側の青い明るみ
      const pool = (x, z, rx, rz, color, opacity) => { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(rx, rz), addMat(color, { opacity }))); m.rotation.x = -Math.PI / 2; m.position.set(x, 17.53, z); group.add(m); anim.push(() => { m.material.opacity = opacity * clamp((clock.p - 2.2) * 3); m.visible = m.material.opacity > 0.02; }); };
      for (const [x, z] of [[-15.5, -9.5], [-11.5, -7.4]]) pool(x, z, 4, 3.4, '#ff9a48', 0.55);
      pool(-12.6, -10.6, 7, 6, '#7a8ab8', 0.34); pool(-16.6, -6.4, 3.6, 3, '#ffc070', 0.34);
      anim.push(() => {
        const wet = clamp(1.3 - Math.abs(clock.p - 2.1) * 2), night = clamp(clock.p - 2.2);
        puddle.visible = wet > 0.02; puddle.material.opacity = wet;
        shine.visible = wet + night > 0.02; shine.material.opacity = Math.min(1, wet * 1 + night * 0.28);
      });
    }
    // 玉のまわりの薄い影と明るいふち。にぎやかな背景の中で玉を見つけやすくする
    {
      const map = pic('ballmark', 128, (g, s) => {
        const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        for (const [at_, c] of [[0, 'rgba(255,250,225,0)'], [0.24, 'rgba(255,250,225,0)'], [0.3, 'rgba(255,250,225,.85)'], [0.36, 'rgba(255,245,215,.25)'], [0.43, 'rgba(20,14,50,.5)'], [0.66, 'rgba(20,14,50,.28)'], [1, 'rgba(20,14,50,0)']]) q.addColorStop(at_, c);
        g.fillStyle = q; g.fillRect(0, 0, s, s);
      });
      const mark = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })));
      mark.quaternion.copy(facing()); mark.renderOrder = 2; group.add(mark);
      anim.push((t, w) => { mark.position.set(w.ball.x, w.ball.y, w.ball.z); });
    }
    // 夕立
    {
      const n = 260, rain = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.6, 0.018), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.5, depthWrite: false }), n));
      const seed = Array.from({ length: n }, () => [r() * 24 - 12, r() * 12, r() * 24 - 12]);
      rain.frustumCulled = false; group.add(rain);
      anim.push((t, w) => {
        const wet = clamp(1 - Math.abs(clock.p - 2) * 2);
        rain.visible = wet > 0.02; if (!rain.visible) return;
        rain.material.opacity = wet * 0.55;
        seed.forEach(([x, y, z], i) => { const h = ((y - t * 13) % 12 + 12) % 12; O.position.set(w.ball.x + x, w.ball.y - 4 + h, w.ball.z + z); O.rotation.set(0.1, 0, 0.1); O.scale.setScalar(1); O.updateMatrix(); rain.setMatrixAt(i, O.matrix); });
        // 部屋の中には降らせない
        seed.forEach(([x, , z], i) => { const px = w.ball.x + x, pz = w.ball.z + z; if (px > -9 && px < -3 && pz > -2 && pz < 10) rain.setMatrixAt(i, once('gone', () => new THREE.Matrix4().makeScale(0, 0, 0))); });
        rain.instanceMatrix.needsUpdate = true;
      });
    }
  },
};
