// 影の天文台の見た目。桃色がかった黄土の漆喰と白い大理石、真鍮の道具
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -4;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const once = (f) => { let v; return () => v || (v = f()); };

// 道の点と、そこの時刻（0 夜明け前、1 星空）
const ROUTE = [[45, 0, 45, 0], [44, 0, 41, 0.05], [44.5, 0, 35, 0.16], [44, 0, 28, 0.24], [49, 0, 23.5, 0.34], [39, 0, 23.5, 0.42], [32, 1, 23.5, 0.48], [26.5, 2.1, 23.5, 0.55], [20, 2.1, 23.5, 0.62], [12, 3.9, 23.5, 0.68], [7, 4.6, 22, 0.72], [7, 4.6, 14, 0.78], [7, 4.6, 8, 0.82], [7, 3, 1, 0.9], [2, 7, 0, 0.95], [-4, 5.2, 0, 1]];
const night = { value: 0 }, lamps = { value: 0 };

// ───── 模様
const paper = (g, s, base, r, spots, a = 0.1) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < spots; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,235,215' : '130,60,40'},${a * r()})`; const w = 3 + r() * s / 24; g.beginPath(); g.ellipse(r() * s, r() * s, w, w * (0.4 + r() * 0.6), r() * 3, 0, TAU); g.fill(); }
};
const tile = (size, draw, seed) => { const t = canvasTex(size, (g, s) => draw(g, s, rng(seed))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const circ = (g, x, y, r, w, c, a0 = 0, a1 = TAU) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
const WHITE = '#fbf3e4', INK = 'rgba(110,50,40,.55)';
const TEX = {
  // 壁: 漆喰に大理石の帯
  wall: once(() => tile(512, (g, s, r) => { paper(g, s, '#cf7d5c', r, 900, 0.16); for (const y of [0, 256]) { g.fillStyle = '#f4e6d2'; g.fillRect(0, y, s, 14); g.fillStyle = 'rgba(90,30,20,.35)'; g.fillRect(0, y + 14, s, 7); } for (let x = 0; x < s; x += 128) for (const y of [64, 320]) { g.fillStyle = 'rgba(120,45,30,.35)'; g.beginPath(); g.moveTo(x + 34, y + 150); g.lineTo(x + 34, y + 60); g.quadraticCurveTo(x + 34, y + 20, x + 64, y); g.quadraticCurveTo(x + 94, y + 20, x + 94, y + 60); g.lineTo(x + 94, y + 150); g.fill(); line(g, x + 34, y + 150, x + 94, y + 150, 7, '#f4e6d2'); } }, 3)),
  // 大日時計: なめらかな漆喰に白い縁取り
  plaster: once(() => tile(512, (g, s, r) => { paper(g, s, '#e39a72', r, 700, 0.12); for (const x of [0, 256]) for (const y of [0, 256]) { g.strokeStyle = '#fbeedb'; g.lineWidth = 9; g.strokeRect(x + 30, y + 30, 196, 196); g.lineWidth = 3; g.strokeRect(x + 48, y + 48, 160, 160); } }, 43)),
  // 振り子の間: 赤砂岩の透かし格子
  lattice: once(() => tile(512, (g, s, r) => { paper(g, s, '#a8442e', r, 700, 0.18); for (let y = 0; y < s; y += 64) for (let x = 0; x < s; x += 64) { g.fillStyle = '#3a1612'; g.beginPath(); g.moveTo(x + 32, y + 10); g.lineTo(x + 54, y + 32); g.lineTo(x + 32, y + 54); g.lineTo(x + 10, y + 32); g.fill(); circ(g, x, y, 9, 5, '#e8b090'); } for (const y of [0, 256]) line(g, 0, y, s, y, 20, '#f4e6d2'); }, 47)),
  // 頂: 白い大理石に桃色の板
  inlay: once(() => tile(512, (g, s, r) => { paper(g, s, '#fbf0e0', r, 500, 0.09); for (let x = 0; x < s; x += 128) { g.fillStyle = '#dc9478'; g.fillRect(x + 22, 40, 84, 190); g.fillRect(x + 22, 296, 84, 190); circ(g, x + 64, 135, 26, 6, '#fbf0e0'); circ(g, x + 64, 391, 26, 6, '#fbf0e0'); } }, 53)),
  // 床: 敷石。大きさの違う石を互い違いに
  floor: once(() => tile(512, (g, s, r) => { paper(g, s, '#eeb993', r, 700, 0.14); for (let y = 0, k = 0; y < s; y += 128, k++) { line(g, 0, y, s, y, 4, 'rgba(120,55,35,.4)'); for (let x = (k % 2) * 90; x < s + 90; x += 170 + (k % 2) * 8) line(g, x % s, y, x % s, y + 128, 4, 'rgba(120,55,35,.35)'); } }, 5)),
  // 大日時計の背: 段の筋と大理石の縁
  gnomon: once(() => tile(512, (g, s, r) => { paper(g, s, '#f6dcc0', r, 500, 0.1); for (let x = 0; x < s; x += 64) { line(g, x, 0, x, s, 6, 'rgba(150,70,45,.45)'); line(g, x + 6, 0, x + 6, s, 3, '#fff7ea'); } for (let y = 0; y < s; y += 16) line(g, 0, y, y % 128 ? 14 : 30, y, 2, INK); }, 7)),
  brass: once(() => tile(512, (g, s, r) => { paper(g, s, '#f6cf72', r, 600, 0.16); for (let i = 1; i < 6; i++) circ(g, s / 2, s / 2, i * 52, 3, 'rgba(90,55,10,.5)'); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; line(g, 256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200, 256 + Math.cos(a) * (i % 4 ? 222 : 250), 256 + Math.sin(a) * (i % 4 ? 222 : 250), 4, 'rgba(90,55,10,.65)'); } }, 9)),
  roof: once(() => tile(512, (g, s, r) => { paper(g, s, '#f4e4cc', r, 500, 0.1); for (let i = -4; i < 8; i++) { line(g, i * 128, 0, i * 128 + s, s, 3, INK); line(g, i * 128 + s, 0, i * 128, s, 3, INK); } }, 11)),
  // 円い広場の敷石（上から見た図）
  sun: once(() => tile(1024, (g, s, r) => { const c = s / 2; paper(g, s, '#efb48c', r, 1600, 0.14); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = a + TAU / 48; g.fillStyle = i % 2 ? '#fff0da' : '#d9805a'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, i % 2 ? 420 : 340, a - 0.06, b - 0.06); g.fill(); } g.fillStyle = WHITE; g.beginPath(); g.arc(c, c, 130, 0, TAU); g.fill(); for (const [k, w] of [[130, 6], [96, 3], [440, 10], [470, 4]]) circ(g, c, c, k, w, INK); for (let i = 0; i < 144; i++) { const a = i / 144 * TAU, q = i % 6 ? 488 : 500; line(g, c + Math.cos(a) * 470, c + Math.sin(a) * 470, c + Math.cos(a) * q, c + Math.sin(a) * q, 3, INK); } }, 13)),
  ring: once(() => tile(1024, (g, s, r) => { const c = s / 2; paper(g, s, '#f6dfc4', r, 1400, 0.12); for (let i = 0; i < 24; i += 2) { const a = i / 24 * TAU; g.fillStyle = '#d98a66'; g.beginPath(); g.arc(c, c, 470, a, a + TAU / 24); g.arc(c, c, 150, a + TAU / 24, a, true); g.fill(); } for (let k = 150; k <= 470; k += 64) circ(g, c, c, k, 5, '#fff8ea'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; line(g, c + Math.cos(a) * 150, c + Math.sin(a) * 150, c + Math.cos(a) * 500, c + Math.sin(a) * 500, 4, INK); } for (let i = 0; i < 360; i++) { const a = i / 360 * TAU, q = i % 5 ? 484 : 500; line(g, c + Math.cos(a) * 470, c + Math.sin(a) * 470, c + Math.cos(a) * q, c + Math.sin(a) * q, 2, INK); } }, 17)),
  // 道の帯: まん中に目盛りの線
  path: once(() => tile(512, (g, s, r) => { paper(g, s, '#f0c29c', r, 700, 0.14); g.fillStyle = '#fbeedb'; g.fillRect(0, 186, s, 140); line(g, 0, 256, s, 256, 4, INK); for (let x = 0; x < s; x += 32) line(g, x, 186, x, x % 128 ? 210 : 236, 3, INK); for (const y of [40, 470]) line(g, 0, y, s, y, 16, '#c9684a'); }, 19)),
  // 椀の星図。夜は星と線だけが光る
  sky: once(() => tile(1024, (g, s, r) => { const c = s / 2; paper(g, s, '#f3e8d6', r, 900, 0.1); const q = g.createRadialGradient(c, c, 0, c, c, 440); q.addColorStop(0, '#0d1a54'); q.addColorStop(0.75, '#1c3480'); q.addColorStop(1, '#3a5aa8'); g.fillStyle = q; g.beginPath(); g.arc(c, c, 440, 0, TAU); g.fill(); for (let k = 110; k <= 440; k += 110) circ(g, c, c, k, 3, 'rgba(255,240,200,.45)'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, c, c, c + Math.cos(a) * 440, c + Math.sin(a) * 440, 2, 'rgba(255,240,200,.35)'); } for (let i = 0; i < 360; i++) { const a = i / 360 * TAU, k = i % 10 ? 462 : 484; line(g, c + Math.cos(a) * 446, c + Math.sin(a) * 446, c + Math.cos(a) * k, c + Math.sin(a) * k, 2, INK); } }, 23)),
  stars: once(() => tile(1024, (g, s, r) => { const c = s / 2; g.fillStyle = '#000'; g.fillRect(0, 0, s, s); const dot = (x, y, w, col) => { const q = g.createRadialGradient(x, y, 0, x, y, w * 3); q.addColorStop(0, col); q.addColorStop(0.3, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - w * 3, y - w * 3, w * 6, w * 6); }; const near = () => { const a = r() * TAU, k = Math.sqrt(r()) * 420; return [c + Math.cos(a) * k, c + Math.sin(a) * k]; }; for (let i = 0; i < 700; i++) { const [x, y] = near(); dot(x, y, 0.5 + r() ** 5 * 2.5, i % 3 ? '#cfe0ff' : '#ffe2b0'); } for (let i = 0; i < 420; i++) { const t = r() * 2 - 1, o = (r() + r() - 1) * 90; dot(c + t * 380 + o * 0.4, c - t * 190 + o, 0.6 + r() * 1.2, 'rgba(190,200,255,.8)'); } for (let n = 0; n < 9; n++) { let [x, y] = near(); for (let i = 0; i < 5; i++) { const nx = x + (r() - 0.5) * 130, ny = y + (r() - 0.5) * 130; if (Math.hypot(nx - c, ny - c) > 420) continue; line(g, x, y, nx, ny, 2.5, 'rgba(255,215,130,.75)'); dot(x, y, 4, '#fff0c8'); dot(nx, ny, 4, '#fff0c8'); x = nx; y = ny; } } }, 29)),
  // 四分儀の目盛り（u が幅、v が弧の長さ）
  arc: once(() => tile(512, (g, s, r) => { paper(g, s, '#fffcf4', r, 300, 0.05); for (let y = 0; y <= s; y += 32) { const w = y % 256 === 0 ? 150 : y % 128 === 0 ? 108 : 46, k = y % 128 ? 5 : 10; line(g, 40, y, 40 + w, y, k, '#6a3022'); line(g, s - 40, y, s - 40 - w, y, k, '#6a3022'); } for (const x of [40, s - 40]) line(g, x, 0, x, s, 7, '#6a3022'); for (const x of [12, s - 12]) line(g, x, 0, x, s, 22, '#c2603e'); }, 31)),
  house: once(() => tile(256, (g, s, r) => { paper(g, s, '#fff', r, 200, 0.12); for (const x of [40, 110, 180]) { g.fillStyle = '#7a4438'; g.beginPath(); g.moveTo(x, 200); g.lineTo(x, 130); g.arc(x + 18, 130, 18, Math.PI, 0); g.lineTo(x + 36, 200); g.fill(); } g.fillStyle = '#e8d0c0'; g.fillRect(0, 0, s, 24); }, 41)),
};
const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  wall: once(() => std({ map: TEX.wall(), roughness: 0.85, side: THREE.DoubleSide })),
  floor: once(() => std({ map: TEX.floor(), roughness: 0.62, vertexColors: true })),
  gnomon: once(() => std({ map: TEX.gnomon(), roughness: 0.55, vertexColors: true })),
  brassFloor: once(() => std({ map: TEX.brass(), roughness: 0.4, metalness: 0.25, vertexColors: true })),
  roof: once(() => std({ map: TEX.roof(), roughness: 0.4, vertexColors: true })),
  marble: once(() => phys({ color: '#fbf2e2', roughness: 0.25, clearcoat: 0.6 })),
  plaster: once(() => std({ map: TEX.plaster(), roughness: 0.9, side: THREE.DoubleSide })),
  lattice: once(() => std({ map: TEX.lattice(), roughness: 0.75, side: THREE.DoubleSide })),
  inlay: once(() => std({ map: TEX.inlay(), roughness: 0.4, side: THREE.DoubleSide })),
  pink: once(() => std({ color: '#d88a68', roughness: 0.8 })),
  red: once(() => std({ color: '#a8442e', roughness: 0.7 })),
  brass: once(() => std({ color: '#e0aa45', metalness: 0.85, roughness: 0.25 })),
  dark: once(() => std({ color: '#4a2a26', roughness: 0.7 })),
  shade: once(() => std({ color: '#1d1a46', roughness: 0.35, metalness: 0.2 })),
  paint: once(() => std({ vertexColors: true, roughness: 0.75 })),
};

// ───── 形
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, n = 16, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const tint = (g, color) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), c = lin(color); for (let i = 0; i < n; i++) c.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); return q; };
const solid = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const joined = (list, m, cast) => solid(mergeGeometries(list), m, cast);
const many = (g, m, list, cast = true) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = cast; o.receiveShadow = true; return o;
};
// 画面の区画ごとに分け、見えない区画は描かない
const spread = (g, m, list, cast) => { const cell = {}; for (const q of list) (cell[[Math.floor((q.p[0] - q.p[2]) / 22), Math.floor((q.p[0] + q.p[2]) / 30)].join()] ??= []).push(q); return Object.values(cell).map((l) => many(g, m, l, cast)); };
// 三角の指時計。背は -x へ上がる
const wedge = (w, h, d) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(-w / 2, h)]), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
// 縦横の格子から面を張る。at(u, v) は [x, y, z]、uv(u, v, p) は [s, t]
const grid = (at, uv, nu, nv) => {
  const P = [], U = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i / nu, j / nv); P.push(...p); U.push(...uv(i / nu, j / nv, p)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  let up = 0; for (let n = 0; n < I.length; n += 3) { const [a, b, c] = [I[n], I[n + 1], I[n + 2]].map((k) => [P[k * 3], P[k * 3 + 2]]); up += (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); }
  if (up < 0) for (let n = 0; n < I.length; n += 3) [I[n + 1], I[n + 2]] = [I[n + 2], I[n + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
};

const glowTex = once(() => canvasTex(128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
const halo = (color, size, opacity = 0.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.userData.fx = true; return s; };

// ───── 円い床と道
const SHEET = {
  plaza: (s) => disc(s, 'sun'), ring: (s) => disc(s, 'ring'),
  bowl: (s, kit) => {
    const g = disc(s, 'sky'), m = g.children[0].material; m.roughness = 0.18; m.metalness = 0.2; m.emissiveMap = TEX.stars(); m.emissive = lin('#ffffff');
    kit.anim.push((t) => { m.emissiveIntensity = 0.12 + night.value * (1.7 + 0.15 * Math.sin(t * 2)); });
    return g;
  },
  dials: (s) => { const g = new THREE.Group(); g.add(solid(grid(s.at, (u, v) => [u * 4, v], 60, 6), std({ map: TEX.path(), roughness: 0.55 }))); return g; },
};
function disc(s, tex) {
  const c = s.at(0, 0), r = Math.hypot(s.at(0, 1)[0] - c[0], s.at(0, 1)[2] - c[2]);
  const top = solid(grid(s.at, (u, v, p) => [(p[0] - c[0]) / r / 2 + 0.5, 0.5 - (p[2] - c[2]) / r / 2], 48, 10), std({ map: TEX[tex](), roughness: 0.5 }));
  const g = new THREE.Group(); g.add(top); return g;
}

// ───── 動く物
const MOVER = {
  dial(m, kit) {
    const o = new THREE.Group();
    o.add(joined([put(cyl(m.r + 0.06, m.r + 0.1, 0.12, 20), [0, 0.06, 0])], M.marble()), joined([put(wedge(0.46, m.tall - 0.1, 0.12), [0, 0.12, 0])], M.red()), solid(put(ball(0.09), [-0.23, m.tall + 0.06, 0]), M.brass()));
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 26) * Math.exp(-a * 6) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.rotation.z = k; });
    return o;
  },
  pole(m, kit) {
    const g = joined([put(cyl(0.72, 0.8, 0.25, 24), [0, 0.12, 0]), put(cyl(0.42, 0.55, m.tall - 0.5, 20), [0, m.tall / 2, 0]), put(cyl(0.66, 0.42, 0.22, 24), [0, m.tall - 0.16, 0])], M.marble()), o = new THREE.Group();
    o.add(g, solid(put(new THREE.TorusGeometry(0.5, 0.05, 8, 40), [0, m.tall + 0.45, 0]), M.brass()), solid(put(ball(0.16), [0, m.tall + 0.1, 0]), M.brass())); o.position.set(m.x, m.y, m.z); return o;
  },
  // 回る見通し棒。両端と中ほどにのぞき穴の板
  alidade(m, kit) {
    const o = new THREE.Group(), L = m.len, parts = [box(L * 2, 0.22, 0.24)];
    for (const k of [-1, -0.55, 0.55, 1]) parts.push(put(new THREE.TorusGeometry(0.17, 0.05, 8, 20), [k * L, 0.3, 0], [0, Math.PI / 2, 0]));
    for (const k of [-1, 1]) parts.push(put(cyl(0.2, 0.2, 0.34, 16), [k * L, 0, 0]), put(new THREE.ConeGeometry(0.14, 0.5, 4), [k * (L + 0.34), 0, 0], [0, 0, -k * Math.PI / 2]));
    o.add(joined(parts.map((g) => (g.index ? g.toNonIndexed() : g)), M.brass())); o.position.set(m.x, m.y + 0.3, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  },
  // 影の板: 濃い藍の石と真鍮の縁。前後に日時計の指針が立つ
  shade(m, kit) {
    const o = new THREE.Group(), rim = [];
    for (const s of [-1, 1]) rim.push(put(box(m.hw * 2, 0.08, 0.1), [0, -0.03, s * (m.hd - 0.05)]), put(box(0.1, 0.08, m.hd * 2), [s * (m.hw - 0.05), -0.03, 0]));
    o.add(solid(put(box(m.hw * 2 - 0.02, 0.3, m.hd * 2 - 0.02), [0, -0.16, 0]), M.shade()), joined(rim, M.brass()));
    for (const s of [-1, 1]) o.add(solid(put(wedge(1.6, 2.2, 0.1), [0, -0.2, s * (m.hd + 0.14)]), M.shade()), solid(put(ball(0.13), [-0.8, 2.02, s * (m.hd + 0.14)]), M.brass()));
    const glow = halo('#6a6cff', 2.6, 0.35); glow.position.y = -0.7; o.add(glow);
    kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  pendulum(m, kit) {
    const o = new THREE.Group(), face = put(cyl(m.r + 0.12, m.r + 0.12, 0.3, 32), [0, -m.len, 0], [Math.PI / 2, 0, 0]);
    const rays = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rays.push(put(box(0.07, m.r * 0.7, 0.36), [Math.sin(a) * m.r * 0.45, -m.len + Math.cos(a) * m.r * 0.45, 0], [0, 0, -a])); }
    o.add(solid(face, M.brass()), joined(rays, M.marble()), solid(put(new THREE.TorusGeometry(m.r + 0.12, 0.08, 8, 40), [0, -m.len, 0]), M.brass()), solid(put(cyl(0.06, 0.06, m.len - m.r, 8), [0, -(m.len - m.r) / 2, 0]), M.dark()));
    o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.th; }); return o;
  },
  // 天球盤: 同心の輪と、縁で回る環
  astro(m, kit) {
    const o = new THREE.Group(), top = solid(put(new THREE.CircleGeometry(m.r, 64), [0, 0.001, 0], [-Math.PI / 2, 0, 0]), std({ map: TEX.sky(), roughness: 0.2, metalness: 0.4, emissiveMap: TEX.stars(), emissive: lin('#fff'), emissiveIntensity: 0 }), false);
    const rings = [put(new THREE.TorusGeometry(m.r - 0.06, 0.07, 8, 64), [0, -0.02, 0], [Math.PI / 2, 0, 0]), put(new THREE.TorusGeometry(m.r * 0.6, 0.02, 6, 48), [0.35, 0.02, 0], [Math.PI / 2, 0, 0])];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rings.push(put(ball(0.09, 10, 8), [Math.cos(a) * (m.r - 0.2), 0, Math.sin(a) * (m.r - 0.2)])); }
    o.add(top, joined(rings.map((g) => g.toNonIndexed()), M.brass()), solid(put(cyl(m.r, m.r * 0.55, 0.45, 40, true), [0, -0.24, 0]), M.brass()), solid(put(cyl(0.3, 0.45, 8.4, 16), [0, -4.6, 0]), M.pink()));
    o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; top.material.emissiveIntensity = night.value * 1.4; }); return o;
  },
  // 椀の底の星の宝石。踏むと玉が打ち上がる
  gem(m, kit) {
    const o = new THREE.Group(), mat = std({ color: '#ffe9a8', emissive: lin('#ffc34a'), emissiveIntensity: 1, roughness: 0.15, metalness: 0.3 });
    const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = i % 2 ? 0.3 : m.r * (i % 4 ? 0.62 : 1); star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
    const s = new THREE.Mesh(put(new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false }), [0, 0.06, 0], [-Math.PI / 2, 0, 0]), mat), glow = halo('#ffd680', 2.4, 0.5); glow.position.y = 0.3; o.add(s, glow);
    o.position.set(m.x, m.y - 0.02, m.z); kit.anim.push((t) => { mat.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 4); glow.material.opacity = 0.25 + night.value * 0.35; }); return o;
  },
};

// ───── まわりの景色
const near = (x, z) => { let d = 1e9; for (let i = 1; i < ROUTE.length; i++) { const [ax, , az] = ROUTE[i - 1], [bx, , bz] = ROUTE[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
const onArc = (x, z) => x > 12 && x < 33 && z > 13 && z < 34;

// 段と谷のある岩山
function crag() {
  const g = new THREE.CylinderGeometry(0.34, 1, 1, 28, 7), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.13 * Math.sin(a * 5 + y * 7) + 0.08 * Math.sin(a * 11 - y * 13);
    p.setXYZ(i, x * k, y, z * k);
    const band = Math.floor((y + 0.5) * 7 + 0.01) % 2 ? 1 : 0.82, gully = 0.88 + 0.12 * Math.sin(a * 5 + y * 7);
    c.fill(band * gully, i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}

// ───── 町
const STREETS = [
  [[60, 57], [55, 43], [56.5, 29], [54, 14], [42, 11], [30, 10.5], [20, 4], [15, -9]],
  [[35, 57], [36, 44], [36.5, 35], [26, 36], [14, 34.5], [5, 30], [-3, 28], [-8.5, 14], [-12, 2], [-10, -11], [2, -13], [15, -9]],
  [[55, 43], [69, 45]], [[56.5, 29], [72, 24]], [[54, 14], [63, 3], [62, -12]],
  [[36, 44], [26, 49], [13, 45], [0, 43], [-13, 39], [-22, 30]],
  [[-3, 28], [-14, 24], [-24, 12]], [[30, 10.5], [34, -3], [30, -16]], [[-12, 2], [-23, -4]], [[13, 45], [8, 56]],
  [[-10, -11], [-19, -15], [-23, -27]], [[-19, -15], [-31, -5]], [[2, -13], [-5, -23], [-17, -31]],
];
const SQUARES = [[55.6, 36], [36, 44], [-3, 28], [54, 14], [-10, -11], [15, -9], [30, 10.5], [-19, -15]];
const CLEAR = [[44, 44, 5.8], [44, 23.5, 8.4], [7, -0.2, 7.2], [-2, -0.5, 7.5]];
const WALL_LINE = [[-24, 56], [-30, 36], [-32, 14], [-36, -14], [-25, -33], [2, -37], [38, -28], [58, -17], [70, 2], [75, 22]];
const CITY = { x0: -60, z0: -60, size: 160 };

const toLine = (x, z, list) => { let d = 1e9; for (const s of list) for (let i = 1; i < s.length; i++) { const [ax, az] = s[i - 1], [bx, bz] = s[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
// 線に沿って step ごとの点と向きを返す
const along = (list, step) => { const out = []; for (const s of list) { let left = step / 2; for (let i = 1; i < s.length; i++) { const [ax, az] = s[i - 1], [bx, bz] = s[i], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; for (; left < L; left += step) out.push([ax + dx * left, az + dz * left, dx, dz]); left -= L; } } return out; };

// 家の型。wall は色違いの壁、trim は色の決まった飾り、win は夜に灯る窓
function houseTypes() {
  const at = (g, p, r, s) => put(g, p, r, s), b = (w, h, d, x, y, z, ry = 0) => at(box(w, h, d), [x, y, z], [0, ry, 0]);
  const paint = (list) => mergeGeometries(list.map(([g, c]) => tint(g, c)));
  const domeG = (r, x, y, z, k = 1) => at(new THREE.SphereGeometry(r, 8, 3, 0, TAU, 0, Math.PI / 2), [x, y, z], [0, 0, 0], [1, k, 1]);
  const rim = (w, d, y, c, x = 0, z = 0) => [[b(w + 0.1, 0.1, d + 0.1, x, y - 0.03, z), c], [b(w - 0.18, 0.04, d - 0.18, x, y + 0.025, z), '#e2b896']];
  const arch = (x, y, z, w, h, c) => [[b(w, h, 0.05, x, y + h / 2, z), c], [at(new THREE.CircleGeometry(w / 2, 5, 0, Math.PI), [x, y + h, z + 0.026]), c]];
  const jar = (x, y, z, k = 1) => [[at(ball(0.11 * k, 5, 4), [x, y + 0.1 * k, z]), '#b8583a'], [at(cyl(0.05 * k, 0.04 * k, 0.1 * k, 4, true), [x, y + 0.23 * k, z]), '#8a3a28']];
  const court = {
    r: 1.6,
    wall: [b(2.7, 1.25, 0.75, 0, 0.62, -0.95), b(0.65, 0.95, 1.2, -1.02, 0.47, 0), b(0.65, 0.95, 1.2, 1.02, 0.47, 0), b(0.95, 0.95, 0.6, -0.87, 0.47, 0.9), b(0.95, 0.95, 0.6, 0.87, 0.47, 0.9)],
    trim: [...rim(2.7, 0.75, 1.3, '#b4503a', 0, -0.95), ...rim(0.65, 1.2, 1.0, '#b4503a', -1.02, 0), ...rim(0.65, 1.2, 1.0, '#b4503a', 1.02, 0), ...rim(0.95, 0.6, 1.0, '#b4503a', -0.87, 0.9), ...rim(0.95, 0.6, 1.0, '#b4503a', 0.87, 0.9),
      [b(1.4, 0.04, 1.2, 0, 0.03, 0), '#f4e4cc'], [at(cyl(0.3, 0.33, 0.14, 6), [0.25, 0.08, 0.15]), '#fbf3e4'], [at(cyl(0.24, 0.24, 0.02, 6), [0.25, 0.16, 0.15]), '#3a8ab8'],
      [at(cyl(0.06, 0.09, 0.8, 4, true), [-0.32, 0.4, -0.2]), '#6a4030'], [at(ball(0.42, 6, 4), [-0.32, 0.98, -0.2], [0, 0, 0], [1, 0.8, 1]), '#4f8a48'],
      [b(0.8, 0.2, 0.62, 0, 0.98, 0.9), '#f4e4cc'], ...arch(0, 0, 0.62, 0.34, 0.5, '#4a2420'), [domeG(0.22, 0, 1.08, 0.9), '#fbf3e4'], [domeG(0.3, -1.05, 1.32, -0.95), '#fbf3e4'], [domeG(0.3, 1.05, 1.32, -0.95), '#fbf3e4']],
    win: [[-0.9, 0.55, 1.22], [0.9, 0.55, 1.22], [-1.36, 0.5, 0.2], [1.36, 0.5, -0.2], [-0.6, 0.85, -0.55], [0.6, 0.85, -0.55]],
  };
  const roof = {
    r: 1.2,
    wall: [b(2, 1.15, 1.6, 0, 0.575, 0), b(0.85, 0.65, 0.75, -0.5, 1.47, -0.35)],
    trim: [...rim(2, 1.6, 1.2, '#f4e4cc'), ...rim(0.85, 0.75, 1.82, '#b4503a', -0.5, -0.35),
      [at(cyl(0.025, 0.025, 0.8, 4, true), [0.1, 1.5, 0.62]), '#6a4030'], [at(cyl(0.025, 0.025, 0.8, 4, true), [0.88, 1.5, -0.2]), '#6a4030'],
      [b(0.36, 0.42, 0.03, 0.27, 1.62, 0.45, 0.8), '#e0486a'], [b(0.34, 0.36, 0.03, 0.55, 1.65, 0.17, 0.8), '#f2b834'], [b(0.3, 0.46, 0.03, 0.78, 1.6, -0.07, 0.8), '#2f7ac0'],
      ...jar(-0.78, 1.15, 0.55, 1.3), ...jar(-0.48, 1.15, 0.6), ...jar(0.7, 1.15, -0.62, 1.2), ...jar(-0.2, 1.15, 0.52, 0.9),
      [b(0.7, 0.05, 0.5, 0.55, 1.18, 0.3), '#c8503c'], ...arch(0.4, 0, 0.81, 0.36, 0.55, '#4a2420'), [b(0.7, 0.07, 0.3, 0.4, 0.82, 0.93), '#2f8a7a']],
    win: [[-0.55, 0.65, 0.82], [1.01, 0.65, 0.2], [-1.01, 0.65, -0.3], [-0.5, 1.5, 0.04]],
  };
  const domed = {
    r: 1.15,
    wall: [b(1.75, 1.15, 1.75, 0, 0.575, 0)],
    trim: [[b(1.95, 0.1, 1.95, 0, 1.2, 0), '#c25c40'], [at(cyl(0.68, 0.72, 0.28, 8, true), [0, 1.38, 0]), '#f8ead4'], [domeG(0.7, 0, 1.52, 0, 1.1), '#fdf3e2'], [at(cyl(0.02, 0.07, 0.34, 4, true), [0, 2.4, 0]), '#e0aa45'],
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([i, k]) => [[at(cyl(0.11, 0.11, 0.34, 4, true), [i * 0.83, 1.4, k * 0.83]), '#f8ead4'], [domeG(0.15, i * 0.83, 1.57, k * 0.83, 1.3), '#c25c40']]),
      ...arch(0, 0, 0.885, 0.46, 0.6, '#4a2420'), ...arch(-0.58, 0.3, 0.885, 0.2, 0.35, '#5a3428'), ...arch(0.58, 0.3, 0.885, 0.2, 0.35, '#5a3428')],
    win: [[-0.58, 0.52, 0.93], [0.58, 0.52, 0.93], [0.89, 0.55, 0], [-0.89, 0.55, 0.3], [0, 0.45, 0.93]],
  };
  const tall = {
    r: 0.95,
    wall: [b(1.35, 2.5, 1.25, 0, 1.25, 0)],
    trim: [[b(1.5, 0.09, 1.4, 0, 0.95, 0), '#fbf0de'], [b(1.5, 0.09, 1.4, 0, 1.75, 0), '#fbf0de'], [b(1.55, 0.12, 1.45, 0, 2.55, 0), '#fbf0de'], ...rim(1.35, 1.25, 2.67, '#b4503a'),
      ...[1.18, 1.98].flatMap((y) => [-0.34, 0.34].flatMap((x) => [[b(0.4, 0.07, 0.26, x, y - 0.04, 0.72), '#fbf0de'], [b(0.34, 0.4, 0.14, x, y + 0.2, 0.68), '#c25c40'], [b(0.2, 0.26, 0.03, x, y + 0.19, 0.76), '#3a1c1a'], [domeG(0.22, x, y + 0.4, 0.68, 0.8), '#fbf0de']])),
      ...arch(0, 0, 0.635, 0.4, 0.55, '#4a2420'),
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, k]) => [at(cyl(0.035, 0.035, 0.5, 4, true), [i * 0.28, 2.85, k * 0.28]), '#fbf0de']), [domeG(0.46, 0, 3.08, 0, 0.9), '#c25c40'], [at(cyl(0.015, 0.05, 0.24, 4, true), [0, 3.6, 0]), '#e0aa45']],
    win: [[-0.34, 1.37, 0.79], [0.34, 1.37, 0.79], [-0.34, 2.17, 0.79], [0.34, 2.17, 0.79], [0.69, 1.4, 0], [-0.69, 2.1, 0]],
  };
  const awning = (c0, c1) => [0, 1, 2, 3, 4, 5, 6].map((i) => [at(box(0.3, 0.05, 1.05), [-0.9 + i * 0.3, 0.92, 0.32], [0.33, 0, 0]), i % 2 ? c1 : c0]);
  const market = (c0, c1) => ({
    r: 1.15,
    wall: [b(2.1, 1.0, 0.7, 0, 0.5, -0.5)],
    trim: [...awning(c0, c1), ...rim(2.1, 0.7, 1.04, '#f4e4cc', 0, -0.5),
      ...[-0.95, 0.95].map((x) => [at(cyl(0.03, 0.03, 0.78, 4, true), [x, 0.39, 0.8]), '#6a4030']),
      [b(1.8, 0.26, 0.45, 0, 0.13, 0.45), '#8a5a38'],
      ...['#e8a020', '#d8402a', '#f4d040', '#5a9a40', '#a0408a'].map((c, i) => [at(new THREE.ConeGeometry(0.15, 0.22, 5), [-0.68 + i * 0.34, 0.37, 0.48]), c]),
      ...jar(1.18, 0, 0.3, 1.4), ...jar(1.2, 0, 0.66), ...arch(-0.4, 0, -0.14, 0.5, 0.5, '#4a2420'), ...arch(0.45, 0, -0.14, 0.5, 0.5, '#4a2420')],
    win: [[-0.4, 0.45, -0.1], [0.45, 0.45, -0.1], [0, 0.6, 0.3]],
  });
  const all = [court, roof, domed, tall, market('#c8403a', '#fbf0de'), market('#2a6a9a', '#f2c860')];
  for (const t of all) { t.wall = mergeGeometries(t.wall); t.trim = paint(t.trim.map(([g, c]) => [g.index ? g.toNonIndexed() : g, c])); }
  return all;
}

// 地面の一枚絵。まだら、畑、通り、小道、建物の足もとの影、夜の通りの明かり
function cityMaps(houses, greens, r) {
  const S = 2048, K = S / CITY.size, px = (x) => (x - CITY.x0) * K, pz = (z) => (z - CITY.z0) * K;
  const stroke = (g, pts, w, c) => { g.strokeStyle = c; g.lineWidth = w * K; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](px(x), pz(z))); g.stroke(); };
  const blob = (g, x, z, rx, rz, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(px(x), pz(z), rx * K, rz * K, a, 0, TAU); g.fill(); };
  const soft = (g, x, z, w, c) => { const q = g.createRadialGradient(px(x), pz(z), 0, px(x), pz(z), w * K); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(px(x - w), pz(z - w), 2 * w * K, 2 * w * K); };
  const day = canvasTex(S, (g) => {
    g.fillStyle = '#dcb48a'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) soft(g, CITY.x0 + r() * CITY.size, CITY.z0 + r() * CITY.size, 2 + r() * 8, ['rgba(250,222,180,.6)', 'rgba(176,104,70,.42)', 'rgba(140,128,70,.36)', 'rgba(204,130,96,.4)'][i % 4]);
    for (let i = 0; i < 260; i++) { // 畝の畑
      const x = -45 + r() * 130, z = -45 + r() * 130; if (near(x, z) < 6 || toLine(x, z, STREETS) < 5) continue;
      g.save(); g.translate(px(x), pz(z)); g.rotate(Math.floor(r() * 4) * 0.4 - 0.5); const w = (2.5 + r() * 3.5) * K, h = (2 + r() * 3) * K;
      g.fillStyle = ['#b9a062', '#96a05c', '#cf9a68', '#e6c58c'][i % 4]; g.globalAlpha = 0.75; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(90,60,30,.35)'; for (let y = -h / 2 + 4; y < h / 2; y += 9) g.fillRect(-w / 2, y, w, 3); g.restore();
    }
    for (const [x, z, w] of greens) { soft(g, x, z, w * 1.5, 'rgba(88,112,56,.75)'); for (let i = 0; i < 9; i++) blob(g, x + (r() - 0.5) * w * 2, z + (r() - 0.5) * w * 2, 0.25, 0.2, r() * 3, 'rgba(70,104,52,.55)'); }
    for (let i = 0; i < 90; i++) { let x = -40 + r() * 120, z = -40 + r() * 120, a = r() * TAU; const pts = [[x, z]]; for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 1.8; z += Math.sin(a) * 1.8; pts.push([x, z]); } stroke(g, pts, 0.28, 'rgba(252,232,200,.6)'); }
    for (const h of houses) { let best = null, d = 1e9; for (const [sx, sz] of along(STREETS, 1)) { const q = Math.hypot(sx - h.x, sz - h.z); if (q < d) { d = q; best = [sx, sz]; } } if (d < 7) stroke(g, [[h.x, h.z], best], 0.4, 'rgba(250,228,194,.85)'); }
    for (const s of STREETS) { stroke(g, s, 2.3, 'rgba(128,74,46,.55)'); stroke(g, s, 1.85, '#efd4ae'); }
    for (const [x, z, dx, dz] of along(STREETS, 0.62)) for (const k of [-0.42, 0.42]) blob(g, x - dz * k + (r() - 0.5) * 0.3, z + dx * k + (r() - 0.5) * 0.3, 0.24, 0.17, r() * 3, r() < 0.5 ? 'rgba(160,100,64,.3)' : 'rgba(255,244,220,.55)');
    for (const [x, z] of SQUARES) { blob(g, x, z, 3.4, 3.4, 0, '#b06a4c'); blob(g, x, z, 3, 3, 0, '#f2dab6'); for (const q of [2.3, 1.4]) { g.strokeStyle = 'rgba(150,80,56,.6)'; g.lineWidth = 0.14 * K; g.beginPath(); g.arc(px(x), pz(z), q * K, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stroke(g, [[x + Math.cos(a) * 1.4, z + Math.sin(a) * 1.4], [x + Math.cos(a) * 3, z + Math.sin(a) * 3]], 0.1, 'rgba(150,80,56,.45)'); } }
    for (const h of houses) soft(g, h.x - 0.25, h.z - 0.35, h.r * 1.55, 'rgba(70,34,40,.6)');
  });
  const night = canvasTex(1024, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.scale(0.5, 0.5);
    for (const [x, z] of along(STREETS, 1.5)) soft(g, x, z, 1.7, 'rgba(255,170,80,.22)');
    for (const h of houses) soft(g, h.x + Math.sin(h.yaw) * h.r, h.z + Math.cos(h.yaw) * h.r, 1.2, 'rgba(255,190,100,.5)');
    for (const [x, z] of SQUARES) soft(g, x, z, 4, 'rgba(255,190,100,.4)');
  });
  day.anisotropy = 4; return { day, night };
}

function landscape(kit, add) {
  const r = rng(71), dist = (x, z, q) => Math.hypot(x - q[0], z - q[1]);
  const open = (x, z) => !CLEAR.some(([a, b, w]) => Math.hypot(x - a, z - b) < w) && !(onArc(x, z) && near(x, z) < 11);
  const stone = std({ roughness: 0.9 }), cap = std({ roughness: 0.8 }), leaf = std({ roughness: 0.9 }), bed = std({ roughness: 0.85 });
  const hills = [], forts = [], caps = [], beds = [], trees = [], trunks = [], walls = [], merlons = [], posts = [], glows = [], greens = [];
  const hill = std({ roughness: 1, vertexColors: true }), HILL = ['#e0b098', '#d49c94', '#c9ac8c'];
  const crown = (x, z, w, h) => { hills.push({ p: [x, GROUND + h / 2, z], s: [w, h, w], r: [0, r() * TAU, 0], w, c: HILL[hills.length % 3] }); for (let i = 0; i < 14; i++) { const a = r() * TAU, f = 0.2 + r() * 0.62, q = 0.2 + r() * 0.3; beds.push({ p: [x + Math.cos(a) * w * f, GROUND + h * (1 - f) + 0.1, z + Math.sin(a) * w * f], s: [q, q * 0.7, q], c: r() < 0.6 ? '#7d8a50' : '#c99a80' }); } };
  // 外の丘と、丘をつなぐ城壁
  const tops = WALL_LINE.map(([x, z], i) => { const h = 1.8 + (i % 3) * 0.9 + r(); crown(x, z, 4 + r() * 1.8, h); forts.push({ p: [x, GROUND + h + 0.9, z], s: [1.7, 1.8, 1.7], c: '#e8b58c' }); caps.push({ p: [x, GROUND + h + 1.8, z], s: 0.85, c: '#fbf0de' }); return [x, z, h]; });
  for (let i = 1; i < tops.length; i++) {
    const [ax, az, ah] = tops[i - 1], [bx, bz, bh] = tops[i], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.1), a = -Math.atan2(bz - az, bx - ax);
    for (let j = 1; j < n; j++) { const t = j / n, x = mix(ax, bx, t), z = mix(az, bz, t), h = mix(ah, bh, t) * (1 - 0.45 * Math.sin(t * Math.PI)) + 1.3; walls.push({ p: [x, GROUND + h / 2, z], s: [L / n + 0.05, h, 0.7], r: [0, a, 0], c: '#dca07c' }); merlons.push({ p: [x, GROUND + h + 0.14, z], s: [0.5, 0.28, 0.75], r: [0, a, 0], c: '#f4d8b8' }); if (j % 6 === 3) walls.push({ p: [x, GROUND + h / 2 + 0.35, z], s: [1.3, h + 0.7, 1.3], r: [0, a, 0], c: '#e8b58c' }); }
  }
  for (let k = 0; k < 1400 && hills.length < 26; k++) {
    const x = -44 + r() * 130, z = -44 + r() * 120, w = 3 + r() * 3, d = near(x, z);
    if (d < w + 9 || d > w + 30 || toLine(x, z, STREETS) < w + 1.5 || toLine(x, z, [WALL_LINE]) < w + 2 || hills.some((h) => Math.hypot(h.p[0] - x, h.p[2] - z) < (h.w + w) * 0.9)) continue;
    const h = 2 + r() * 2.4; crown(x, z, w, h);
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, q = w * 0.32, big = i % 3 === 0; forts.push({ p: [x + Math.cos(a) * q, GROUND + h + (big ? 0.35 : 0.1), z + Math.sin(a) * q], s: [big ? 0.7 : 1.3, big ? 1.4 : 0.7, big ? 0.7 : 0.5], r: [0, -a + Math.PI / 2, 0], c: '#e8b58c' }); if (big) caps.push({ p: [x + Math.cos(a) * q, GROUND + h + 0.7, z + Math.sin(a) * q], s: 0.4, c: '#fbf0de' }); }
  }
  const onHill = (x, z) => hills.some((h) => Math.hypot(h.p[0] - x, h.p[2] - z) < h.w * 0.95);
  // 家。広場を市の日よけが囲み、通りの両側に寄り添う
  const types = houseTypes(), houses = [];
  const house = (kind, x, z, yaw, gap = 0) => {
    const t = types[kind], k = 0.86 + r() * 0.2, w = t.r * k;
    if (!open(x, z) || near(x, z) < w + 2.4 || onHill(x, z) || toLine(x, z, STREETS) < w * 0.75 + 0.5 - gap || houses.some((h) => Math.hypot(h.x - x, h.z - z) < (h.r + w) * 0.9)) return;
    houses.push({ kind, x, z, yaw, k, r: w, c: ['#fbeedb', '#f6c4a0', '#fff6ea', '#ea967a', '#f6d8ac', '#dc8c70', '#eecb8c'][Math.floor(r() * 7)] });
  };
  for (const [x, z] of SQUARES) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + x, q = 3.7; house(i % 2 ? 5 : 4, x + Math.cos(a) * q, z + Math.sin(a) * q, Math.atan2(-Math.cos(a), -Math.sin(a)), 2); }
  const pick = () => { const k = r(); return k < 0.2 ? 0 : k < 0.45 ? 1 : k < 0.65 ? 2 : k < 0.86 ? 3 : r() < 0.5 ? 4 : 5; };
  for (const [off, step, p] of [[2.15, 2.2, 0.95], [4.5, 2.7, 0.55]]) for (const [sx, sz, dx, dz] of along(STREETS, step)) for (const s of [-1, 1]) {
    if (r() > p) continue;
    const q = off + r() * 0.35, x = sx - dz * s * q, z = sz + dx * s * q;
    if (!SQUARES.some((c) => dist(x, z, c) < 3.4)) house(pick(), x, z, Math.atan2(dz * s, -dx * s));
  }
  // すきまは木立と塀の庭
  const cypress = (x, z, h) => { trees.push({ p: [x, GROUND + 0.3 + h / 2, z], s: [0.34, h, 0.34], c: ['#2f6b4a', '#3f8256', '#4a7c3c'][Math.floor(r() * 3)] }); trunks.push({ p: [x, GROUND + 0.2, z] }); };
  const leafy = (x, z, q) => { trees.push({ p: [x, GROUND + 0.45 + q * 0.8, z], s: [q, q * 0.85, q], c: ['#57904a', '#6fa04c', '#3f7a50', '#8aa850'][Math.floor(r() * 4)] }); trunks.push({ p: [x, GROUND + 0.22, z] }); };
  const flower = (x, z, q) => beds.push({ p: [x, GROUND + q * 0.7, z], s: [q, q * 0.8, q], c: ['#6f9a4a', '#4f8a52', '#8fae5a', '#e0607a', '#f2c044'][Math.floor(r() * 5)] });
  for (let gx = -36; gx < 80; gx += 2.7) for (let gz = -36; gz < 72; gz += 2.7) {
    const x = gx + r() * 1.3, z = gz + r() * 1.3, d = near(x, z), k = r();
    if (d < 3.6 || !open(x, z) || onHill(x, z) || toLine(x, z, STREETS) < 1.7 || toLine(x, z, [WALL_LINE]) < 1.8 || houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.7) || SQUARES.some((c) => dist(x, z, c) < 4.4)) continue;
    const n = Math.sin(x * 0.27 + 1) + Math.sin(z * 0.33) + Math.sin((x - z) * 0.13);
    if (d < 6.2) { if (k < 0.45) cypress(x, z, 0.9 + r() * 1.1); else if (k < 0.8) { greens.push([x, z, 0.9]); for (let i = 0; i < 4; i++) flower(x + (r() - 0.5) * 1.4, z + (r() - 0.5) * 1.4, 0.22 + r() * 0.2); } }
    else if (n > 0.3) { greens.push([x, z, 1.5]); for (let i = 0; i < 3; i++) { const a = x + (r() - 0.5) * 2, b = z + (r() - 0.5) * 2; if (r() < 0.3) cypress(a, b, 1 + r() * 1.2); else leafy(a, b, 0.4 + r() * 0.35); } }
    else if (n < -0.7 && k < 0.75) { // 塀で囲んだ四分庭園
      greens.push([x, z, 1.1]);
      for (const s of [-1, 1]) { walls.push({ p: [x, GROUND + 0.16, z + s * 1.15], s: [2.4, 0.32, 0.14], c: '#e8b090' }, { p: [x + s * 1.15, GROUND + 0.16, z], s: [0.14, 0.32, 2.2], c: '#e8b090' }); }
      merlons.push({ p: [x, GROUND + 0.04, z], s: [2.2, 0.08, 0.22], c: '#5a9ab8' }, { p: [x, GROUND + 0.04, z], s: [0.22, 0.09, 2.2], c: '#5a9ab8' });
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) flower(x + a * 0.6, z + b * 0.6, 0.3);
    } else if (k < 0.3) leafy(x, z, 0.35 + r() * 0.3);
  }
  // 地面
  const maps = cityMaps(houses, greens, rng(5));
  const gm = std({ map: maps.day, roughness: 0.95, emissiveMap: maps.night, emissive: lin('#ffffff'), emissiveIntensity: 0 });
  add(solid(put(new THREE.PlaneGeometry(CITY.size, CITY.size), [CITY.x0 + CITY.size / 2, GROUND, CITY.z0 + CITY.size / 2], [-Math.PI / 2, 0, 0]), gm, false));
  const far = std({ color: '#dcb48a', roughness: 1 }); add(solid(put(new THREE.PlaneGeometry(500, 500), [20, GROUND - 0.05, 20], [-Math.PI / 2, 0, 0]), far, false));
  // 家と、通りに面した窓
  const town = std({ map: TEX.house(), roughness: 0.85 }), trim = std({ vertexColors: true, roughness: 0.75 }), win = [];
  types.forEach((t, i) => {
    const list = houses.filter((h) => h.kind === i).map((h) => ({ p: [h.x, GROUND, h.z], r: [0, h.yaw, 0], s: h.k, c: h.c }));
    if (!list.length) return;
    add(...spread(t.wall, town, list, false), ...spread(t.trim, trim, list.map(({ p, r, s }) => ({ p, r, s })), false));
  });
  for (const h of houses) for (const [x, y, z] of types[h.kind].win) if (r() < 0.8) { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); win.push({ p: [h.x + (x * c + z * s) * h.k, GROUND + y * h.k, h.z + (z * c - x * s) * h.k], r: [0, h.yaw, 0] }); }
  // 通りの灯籠
  along(STREETS, 3.1).forEach(([x, z, dx, dz], i) => { const s = i % 2 ? 1 : -1, a = x - dz * s * 1.05, b = z + dx * s * 1.05; if (near(a, b) < 2.6 || !open(a, b)) return; posts.push({ p: [a, GROUND + 0.45, b] }); glows.push(a, GROUND + 0.98, b); });
  const lm = std({ color: '#5a2c20', emissive: lin('#ffb24a'), emissiveIntensity: 0 }); add(...spread(new THREE.BoxGeometry(0.23, 0.31, 0.05), lm, win, false));
  add(many(cyl(0.04, 0.06, 0.9, 4, 1), M.dark(), posts, false), many(ball(0.11, 4, 3), lm, posts.map((q) => ({ p: [q.p[0], GROUND + 0.98, q.p[2]] })), false));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(glows, 3));
  const gl = new THREE.PointsMaterial({ size: 1.5, map: glowTex(), color: '#ffb458', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), shine = new THREE.Points(lg, gl); shine.userData.fx = true; add(shine);
  add(many(new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2), M.marble(), caps.map(({ p, s }) => ({ p, s })), false));
  add(...spread(ball(1, 6, 5), leaf, trees, false), many(cyl(0.07, 0.1, 0.45, 4, true), M.dark(), trunks, false), ...spread(ball(1, 5, 4), bed, beds, false));
  add(many(crag(), hill, hills, false), many(box(1, 1, 1), stone, forts, false), many(box(1, 1, 1), stone, walls, false), many(box(1, 1, 1), cap, merlons, false));
  // 城壁の外の村の明かり
  const out = [];
  for (let i = 0; i < 90; i++) { const x = -75 + r() * 150, z = -75 + r() * 150; if (x > -38 && z > -38) continue; for (let j = 0; j < 2 + r() * 8; j++) out.push(x + (r() - 0.5) * 5, GROUND + 0.4, z + (r() - 0.5) * 5); }
  const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  const om = new THREE.PointsMaterial({ size: 0.5, map: glowTex(), color: '#ffb864', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), hamlets = new THREE.Points(og, om); hamlets.userData.fx = true; add(hamlets);
  kit.anim.push(() => { om.opacity = night.value; hamlets.visible = night.value > 0.02; });
  // 昼と夜
  const day = lin('#ffffff'), dark = lin('#232a66'), dim = lin('#8486b8'), mats = [M.wall(), M.pink(), M.red(), M.plaster(), M.lattice(), M.inlay(), town, trim, hill, stone, cap, leaf, bed];
  for (const m of mats) m.userData.day ||= m.color.clone();
  kit.anim.push(() => {
    const n = night.value, L = lamps.value;
    gm.color.copy(day).lerp(dark, n); far.color.set('#dcb48a').multiply(gm.color); for (const m of mats) m.color.copy(m.userData.day).lerp(m.userData.day.clone().multiply(dim), n);
    gm.emissiveIntensity = n * 1.1; lm.emissiveIntensity = L * 2.6; gl.opacity = L * 0.55; shine.visible = L > 0.02;
  });
  // 夜の地の上にまたたく蛍のような光
  const P = [], C = [], c = new THREE.Color();
  for (let i = 0; i < 1400; i++) { const x = -30 + r() * 104, z = -30 + r() * 100, y = GROUND + 0.3 + r() ** 3 * 5; if (near(x, z) < 1.8) continue; P.push(x, y, z); c.set(['#ffffff', '#cfe0ff', '#ffe2b0'][i % 3]).multiplyScalar(0.4 + r() ** 3 * 1.6).toArray(C, C.length); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const sm = new THREE.PointsMaterial({ size: 0.18, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), stars = new THREE.Points(sg, sm); stars.userData.fx = true; stars.frustumCulled = false; add(stars);
  kit.anim.push((t) => { sm.opacity = night.value * (1 - FINALE.value) * (0.85 + 0.15 * Math.sin(t * 3)); stars.visible = sm.opacity > 0.02; });
}

// 締めの空: 満天の星と天の川
const FINALE = { value: 0 }, SKYDOME = { mesh: null };
function heavens() {
  const view = V3(-1, 0.15, -1).normalize(), tilt = V3(0.45, 0.89, -0.45).normalize(), axis = new THREE.Vector3().crossVectors(view.clone().add(V3(0, 0.18, 0)).normalize(), tilt).normalize();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, t: { value: 0 }, axis: { value: axis } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float a,t;uniform vec3 axis;
      float h(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      vec3 star(vec3 v,float k,float few,float size){vec3 p=v*k,i=floor(p);float q=h(i);if(q<few)return vec3(0.);vec3 c=i+.25+.5*vec3(h(i+7.),h(i+13.),h(i+29.));
        float s=smoothstep(size,0.,length(p-c));return s*(.4+.6*h(i+3.))*(.85+.15*sin(t*2.+q*90.))*mix(vec3(.7,.8,1.),vec3(1.,.88,.65),h(i+5.));}
      void main(){vec3 v=normalize(d);float y=v.y,w=dot(v,axis);
        vec3 c=mix(vec3(.0033,.0052,.034),vec3(.001,.002,.016),smoothstep(.02,.45,y));c+=vec3(.05,.028,.035)*exp(-pow((y-.025)/.045,2.));
        float cloud=n(v*7.)*.55+n(v*17.)*.3+n(v*41.)*.15,band=exp(-w*w/.022),lane=smoothstep(.42,.72,n(v*13.+5.))*exp(-w*w/.0035);
        c+=band*(.25+1.5*cloud*cloud)*mix(vec3(.1,.1,.24),vec3(.34,.24,.26),n(v*4.))*(1.-.8*lane);
        c+=(star(v,70.,.9,.3)*1.7+star(v,150.,.86,.34)*.9+star(v,260.,.9-.45*band,.4)*(.35+band*.7)+star(v,28.,.965,.2)*4.)*smoothstep(0.,.07,y);
        // 地平の山並みと、その手前の遠い町の明かり
        float az=atan(v.z,v.x),ridge=.012+.075*n(vec3(cos(az)*5.,sin(az)*5.,.5))+.025*n(vec3(cos(az)*17.,sin(az)*17.,2.));
        vec3 land=mix(vec3(.012,.008,.03),vec3(.0033,.0045,.024),smoothstep(-.14,ridge,y));
        float town=smoothstep(.5,.75,n(v*9.+3.))*step(y,-.01);land+=star(v,170.,.8,.3)*town*vec3(2.6,1.3,.35);
        c=mix(c,land,smoothstep(ridge+.003,ridge-.003,y));
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(95, 64, 32), m); o.renderOrder = -10; o.userData.fx = true; o.frustumCulled = false; o.visible = false; return o;
}

// 円い床の下の円筒の台と、大理石の笠
function drum(add, x, z, r, top, y = 0) {
  const h = y - GROUND - 0.12, side = solid(put(cyl(r - 0.05, r + 0.15, h, 48, true), [x, GROUND + h / 2, z]), M.wall());
  const uv = side.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 1.6, uv.getY(i) * h / 4);
  add(side, solid(put(cyl(r + 0.12, r + 0.12, 0.14, 48, true), [x, y - 0.12, z]), M.marble()));
  if (top) add(solid(put(new THREE.TorusGeometry(r + 0.03, 0.09, 8, 72), [x, y - 0.05, z], [Math.PI / 2, 0, 0]), M.marble()));
}

// 弧の目盛り（四分儀）。指時計の付け根から両側へせり上がる
function quadrant(add, side, x0, x1) {
  const R = 10, TOP = 0.92, z0 = side > 0 ? 25 : 22, y0 = -3.6, pt = (u, v) => [mix(x0, x1, u), y0 + R * (1 - Math.cos(v * TOP)), z0 + side * R * Math.sin(v * TOP)];
  const face = solid(grid(pt, (u, v) => [u, v * 2], 2, 28), std({ map: TEX.arc(), roughness: 0.3, side: THREE.DoubleSide }));
  add(face);
  const rails = [], steps = [];
  for (const x of [x0, x1]) for (let i = 0; i < 28; i++) {
    const [, ay, az] = pt(0, i / 28), [, by, bz] = pt(0, (i + 1) / 28), L = Math.hypot(by - ay, bz - az), a = -Math.atan2(by - ay, bz - az);
    rails.push(put(box(0.34, 0.3, L + 0.05), [x, (ay + by) / 2 + 0.06, (az + bz) / 2], [a, 0, 0]));
    const h = (ay + by) / 2 - GROUND; if (h > 0.1 && i % 2 === 0) steps.push(put(box(0.26, h, 0.5), [x, GROUND + h / 2, (az + bz) / 2]));
  }
  add(joined(rails, M.red()), joined(steps, M.pink()));
}

// 孔雀、猿、鸚鵡。玉が近づくと動く
function creatures(kit, add) {
  const part = (list) => joined(list.map(([g, c]) => tint(g, c)), M.paint());
  // 孔雀: 近づくと尾を開く
  const peacock = new THREE.Group(), fan = new THREE.Group();
  peacock.add(part([[put(ball(0.34), [0, 0.45, 0], [0, 0, 0], [1.2, 0.85, 0.8]), '#1668b0'], [put(cyl(0.09, 0.14, 0.55, 8), [0.33, 0.82, 0], [0, 0, -0.35]), '#1f86c4'], [put(ball(0.14), [0.45, 1.12, 0]), '#1f86c4'], [put(new THREE.ConeGeometry(0.05, 0.18, 6), [0.62, 1.1, 0], [0, 0, -Math.PI / 2]), '#f0c060'], [put(ball(0.05, 6, 5), [0.42, 1.34, 0]), '#2fbf8a'], [put(cyl(0.025, 0.025, 0.3, 5), [0, 0.13, 0.1]), '#8a6a40'], [put(cyl(0.025, 0.025, 0.3, 5), [0, 0.13, -0.1]), '#8a6a40']]));
  const feathers = [];
  for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 2.7; feathers.push([put(ball(1, 8, 6), [-0.02, Math.cos(a) * 0.8, Math.sin(a) * 0.8], [a, 0, 0], [0.04, 0.82, 0.13]), '#1d8a6a'], [put(ball(0.11, 8, 6), [0.04, Math.cos(a) * 1.35, Math.sin(a) * 1.35], [0, 0, 0], [0.4, 1, 1]), '#f2c044'], [put(ball(0.06, 8, 6), [0.09, Math.cos(a) * 1.35, Math.sin(a) * 1.35]), '#1a3a9a']); }
  fan.add(part(feathers)); fan.position.set(-0.3, 0.5, 0); peacock.add(fan); peacock.position.set(40.9, -0.02, 43.3); peacock.rotation.y = -0.5; add(peacock);
  add(solid(put(cyl(0.9, 1.05, -GROUND, 24), [40.9, GROUND / 2 - 0.04, 43.3]), M.wall()));
  let open = 0; kit.anim.push((t, w) => { const d = Math.hypot(w.ball.x - 41, w.ball.z - 43); open += ((d < 5 ? 1 : 0) - open) * 0.03; fan.scale.set(1, mix(0.35, 1, open), mix(0.12, 1, open)); fan.rotation.z = mix(1.35, 0.1, open) + 0.03 * Math.sin(t * 3) * open; });
  // 猿: 塀の上から首だけで玉を追う
  for (const [x, y, z] of [[49.6, 0, 33.4], [34.6, 0.4, 27.2], [11.2, 4.6, 19.6]]) {
    const m = new THREE.Group(), head = new THREE.Group();
    m.add(part([[put(ball(0.3), [0, 0.32, 0], [0, 0, 0], [0.9, 1.1, 0.85]), '#8a6a4c'], [put(ball(0.18), [0.1, 0.3, 0], [0, 0, 0], [0.9, 1.1, 0.9]), '#e0c29a'], [put(new THREE.TorusGeometry(0.3, 0.05, 6, 20, 4.2), [-0.42, 0.25, 0], [0, 0, 1]), '#8a6a4c'], [put(ball(0.1), [0.2, 0.08, 0.18]), '#8a6a4c'], [put(ball(0.1), [0.2, 0.08, -0.18]), '#8a6a4c']]));
    head.add(part([[ball(0.23), '#8a6a4c'], [put(ball(0.16), [0.12, -0.02, 0], [0, 0, 0], [0.7, 0.95, 1]), '#eccfa8'], [put(ball(0.035, 6, 5), [0.23, 0.05, 0.07]), '#1a1010'], [put(ball(0.035, 6, 5), [0.23, 0.05, -0.07]), '#1a1010'], [put(ball(0.09), [0, 0.04, 0.22]), '#d8b48c'], [put(ball(0.09), [0, 0.04, -0.22]), '#d8b48c']]));
    head.position.y = 0.76; m.add(head); m.position.set(x, y, z); add(m, solid(put(box(0.9, y - GROUND, 0.9), [x, (y + GROUND) / 2, z]), M.wall()));
    kit.anim.push((t, w) => { const dx = w.ball.x - x, dz = w.ball.z - z; m.rotation.y = -0.8; head.rotation.y = -Math.atan2(dz, dx) + 0.8; head.rotation.z = 0.12 * Math.sin(t * 1.7 + x); });
  }
  // 鸚鵡の群れ: 玉が来ると飛び立つ
  for (const [cx, cy, cz] of [[47.6, 0.1, 29.4], [2.9, 4.6, 24]]) {
    const birds = []; const r = rng(cx | 0);
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Group(), wing = part([[put(ball(1, 8, 6), [0, 0, 0], [0, 0, 0], [0.09, 0.02, 0.3]), '#3fbf5a']]);
      b.add(part([[put(ball(1, 10, 8), [0, 0, 0], [0, 0, 0], [0.2, 0.1, 0.1]), '#4ccc50'], [put(ball(0.08, 8, 6), [0.18, 0.07, 0]), '#5ad860'], [put(new THREE.ConeGeometry(0.035, 0.09, 5), [0.28, 0.06, 0], [0, 0, -Math.PI / 2]), '#e8402a'], [put(new THREE.ConeGeometry(0.04, 0.34, 5), [-0.32, -0.01, 0], [0, 0, Math.PI / 2]), '#2a9a8a']]), wing);
      const home = [cx + (r() - 0.5) * 2.2, cy + 0.1, cz + (r() - 0.5) * 2.2], a = r() * TAU; b.position.set(...home); b.rotation.y = a; add(b); birds.push({ b, wing, home, a, s: r() });
    }
    add(solid(put(cyl(1.6, 1.7, cy - GROUND, 24), [cx, (cy + GROUND) / 2 - 0.02, cz]), M.wall()));
    let since = -1; kit.anim.push((t, w) => {
      const close = Math.hypot(w.ball.x - cx, w.ball.z - cz) < 6; if (close && since < 0) since = t; if (!close && since >= 0 && t - since > 12) since = -1;
      const k = since < 0 ? 0 : t - since;
      for (const { b, wing, home, a, s } of birds) { const f = Math.max(0, k - s * 0.6), up = Math.min(1, f / 2); b.position.set(home[0] - Math.cos(a) * f * 0.3 - f * 0.9 + Math.sin(f * 2 + a) * up, home[1] + f * (0.9 + s), home[2] + Math.sin(a) * f * 0.6 - f * 0.5); b.visible = f < 6; wing.scale.z = f > 0 ? 1 : 0.3; wing.rotation.x = f > 0 ? Math.sin(t * 22 + s * 9) * 0.6 : 0; b.rotation.y = f > 0 ? 2.4 : a + Math.sin(t * 2 + s * 9) * 0.3; }
    });
  }
}

export default {
  ground: GROUND, dust: [0.06, 0.4, '#ffe4c0'],
  floor: { main: ['#ffffff', '#f4ece4'], tower: ['#ffffff', '#ffffff'], parlor: ['#ffffff', '#ffffff'], court: ['#ffffff', '#ffffff'] },
  trim: { color: '#f8ecd8', metalness: 0.05, roughness: 0.3 }, rail: { color: '#f8ecd8', roughness: 0.3 },
  skirt: Infinity,
  mat: (n) => ({ tower: M.gnomon, parlor: M.brassFloor, court: M.roof }[n] || M.floor)(),
  side: (n) => ({ tower: M.plaster, parlor: M.lattice, court: M.inlay }[n] || M.wall)(),
  sheet: (s, kit) => SHEET[s.skin](s, kit),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  rails(list) { // 低い大理石の縁と丸い束柱
    const white = [], knob = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(...q.u), V3(...q.v), V3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1];
      white.push(put(box(L, 0.1, 0.16), [0, h - 0.05, 0]).applyMatrix4(X), put(box(L, h * 1.2, 0.06), [0, -h * 0.3, 0]).applyMatrix4(X));
      const n = Math.max(1, Math.round(L / 2));
      for (let i = 0; i <= n; i++) knob.push(put(ball(0.11, 8, 6), [-L / 2 + i * L / n, h + 0.06, 0]).applyMatrix4(X));
    }
    const g = new THREE.Group(); g.add(joined(white, M.marble()), joined(knob, M.red())); return g;
  },
  check(c, i, kit) { // 通ると灯る真鍮の灯籠
    const g = new THREE.Group(), lamp = std({ color: '#6a4030', emissive: lin('#ffb347'), emissiveIntensity: 0 }), glow = halo('#ffb050', 1.3, 0); let k = 0;
    g.add(joined([put(cyl(0.16, 0.2, 0.12, 12), [0, 0.06, 0]), put(cyl(0.035, 0.05, 0.9, 8), [0, 0.55, 0]), put(cyl(0.2, 0.06, 0.14, 12), [0, 1.06, 0])], M.brass()), new THREE.Mesh(put(ball(0.11), [0, 1.22, 0], [0, 0, 0], [0.8, 1.4, 0.8]), lamp), glow);
    glow.position.y = 1.24; g.position.set(c.x + 0.25, c.h, c.z + 0.25);
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = k * 2.6; glow.material.opacity = k * (0.6 + 0.1 * Math.sin(t * 8)); }); return g;
  },
  // 頂の東屋。細い四本の柱と丸屋根
  goal(G, kit) {
    const g = new THREE.Group(), white = [], red = [];
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) white.push(put(cyl(0.09, 0.11, 2.3, 10), [a * 1.15, 1.15, b * 1.15]), put(cyl(0.2, 0.22, 0.16, 10), [a * 1.15, 0.08, b * 1.15]), put(cyl(0.2, 0.12, 0.2, 10), [a * 1.15, 2.3, b * 1.15]));
    for (const s of [-1, 1]) red.push(put(box(2.8, 0.16, 0.2), [0, 2.48, s * 1.15]), put(box(0.2, 0.16, 2.8), [s * 1.15, 2.48, 0]));
    const dome = put(new THREE.SphereGeometry(1.25, 32, 12, 0, TAU, 0, Math.PI / 2), [0, 2.64, 0], [0, 0, 0], [1, 0.9, 1]);
    const gold = [put(cyl(0.04, 0.09, 0.5, 8), [0, 3.95, 0]), put(ball(0.13), [0, 3.85, 0]), put(ball(0.08), [0, 4.24, 0])];
    g.add(joined(white, M.marble()), joined(red, M.red()), solid(dome, M.marble()), solid(put(new THREE.TorusGeometry(1.3, 0.09, 8, 48), [0, 2.64, 0], [Math.PI / 2, 0, 0]), M.red()), joined(gold, M.brass()));
    const ring = new THREE.Mesh(put(new THREE.TorusGeometry(0.85, 0.05, 8, 48), [0, 0, 0], [Math.PI / 2, 0, 0]), std({ color: '#fff0c0', emissive: lin('#ffc860'), emissiveIntensity: 1.6 })), glow = halo('#ffe0a0', 3.4, 0.6); ring.position.y = 0.12; glow.position.y = 0.6; g.add(ring, glow);
    // 東屋を包んで回る星
    const r = rng(12), at = [], tint = [], c = new THREE.Color();
    for (let i = 0; i < 1100; i++) { const a = r() * TAU, d = 1.7 + r() ** 0.7 * 8; at.push(Math.cos(a) * d, r() * 9 - 2, Math.sin(a) * d); c.set(['#ffffff', '#bcd4ff', '#ffdc9c'][i % 3]).multiplyScalar(0.6 + r() ** 4 * 3.5).toArray(tint, tint.length); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    const sm = new THREE.PointsMaterial({ size: 0.24, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), swarm = new THREE.Points(sg, sm);
    swarm.userData.fx = true; swarm.frustumCulled = false; g.add(swarm);
    g.position.set(G.x + G.w / 2, G.h, G.z + G.d / 2); kit.anim.push((t) => { ring.scale.setScalar(1 + 0.06 * Math.sin(t * 2.4)); swarm.rotation.y = t * 0.05; sm.opacity = night.value * (0.8 + 0.2 * Math.sin(t * 2.3)); swarm.visible = night.value > 0.02; }); return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#8a6a9a'], [0.4, '#e0906c'], [1, '#a85a48']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  mood: (() => {
    const col = (...a) => a.map((c) => lin(c));
    // 時刻の節: 夜明け前、朝、真昼、午後、夕、宵、星空
    const AT = [0, 0.18, 0.38, 0.52, 0.67, 0.78, 0.88, 1];
    const HAZE = col('#6c6aae', '#f4d8c0', '#e8e4e0', '#f2e4d0', '#e8ccaa', '#a87c96', '#3c3068', '#0b1034');
    const SUN = col('#f09ab4', '#ffe6c4', '#fffaf0', '#fff4e0', '#ffd890', '#ffa45c', '#b890d0', '#a4baff');
    const SKY = col('#5058c0', '#a8c0ff', '#a8c8ff', '#a8c0ff', '#a8a8f0', '#8c94ee', '#5a60c0', '#4a5ad0');
    const DIR = [[20, 9, 28], [16, 20, 20], [18, 32, -6], [16, 24, -18], [18, 17, -24], [28, 11, -14], [6, 24, 6], [-8, 28, 18]].map((p) => V3(...p).normalize().multiplyScalar(44));
    const POW = [1.5, 3.2, 3.8, 3.8, 3.5, 3.1, 1.6, 1.4], ENV = [0.42, 0.5, 0.45, 0.45, 0.45, 0.5, 0.4, 0.36], FILL = [0.8, 0.35, 0.4, 0.4, 0.4, 0.55, 0.6, 0.7], GLOW = [0.34, 0.2, 0.12, 0.12, 0.2, 0.3, 0.45, 0.55];
    let p = 0, first = true, seen = null, base = 0, mine = 0;
    return (t, w, { sun, fill, haze, bloom, scene, camera, dt }) => {
      let best = 1e9, to = 0;
      for (let i = 1; i < ROUTE.length; i++) { const A = ROUTE[i - 1], B = ROUTE[i], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = [w.ball.x - A[0], w.ball.y - A[1], w.ball.z - A[2]], k = Math.min(1, Math.max(0, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))), e = Math.hypot(q[0] - d[0] * k, q[1] - d[1] * k, q[2] - d[2] * k); if (e < best) { best = e; to = mix(A[3], B[3], k); } }
      p = first ? to : p + (to - p) * Math.min(1, (dt || 0.016) * 1.5); first = false;
      let i = 0; while (i < AT.length - 2 && p > AT[i + 1]) i++;
      const f = Math.min(1, Math.max(0, (p - AT[i]) / (AT[i + 1] - AT[i]))), at = (a) => mix(a[i], a[i + 1], f), tone = (c, a) => c.copy(a[i]).lerp(a[i + 1], f);
      const fov = 30 + 9 * ease(0.43, 0.52, p) * (1 - ease(0.68, 0.73, p));
      if (seen !== w) { seen = w; FINALE.value = 0; }
      FINALE.value += ((w.done ? 1 : 0) - FINALE.value) * Math.min(1, (dt || 0.016) * 2.5);
      const end = FINALE.value;
      if (camera && end < 0.001 && Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
      if (camera && end >= 0.001) {
        // ゴールでは低く引いて、東屋の上に星空を大きく入れる。game.js の引きによらず距離は一定にする
        const length = camera.position.length(), tall = camera.aspect < 1;
        if (Math.abs(length - mine) > 1e-3) base = length;
        mine = mix(base, tall ? 33 : 30, end);
        camera.position.set(1, mix(0.98, 0.48, end), 1).setLength(mine); camera.lookAt((tall ? 1.2 : 0.6) * end, (tall ? 9.5 : 7.6) * end, (tall ? -1.2 : -0.6) * end);
        camera.fov = mix(fov, tall ? 58 : 50, end); camera.near = 1; camera.far = 800; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      }
      night.value = ease(0.8, 0.95, p); lamps.value = Math.max(night.value, 1 - ease(0.02, 0.16, p));
      tone(haze.color, HAZE); tone(sun.color, SUN); tone(fill.color, SKY); fill.groundColor.set('#b06850'); fill.intensity = at(FILL);
      // ゴールでは霞を遠くへ退け、町の明かりと丘の城壁まで見せる
      const clear = FINALE.value; haze.near = mix(5, 30, clear); haze.far = mix(26, 150, clear);
      sun.intensity = at(POW); sun.position.copy(DIR[i]).lerp(DIR[i + 1], f); if (scene) scene.environmentIntensity = at(ENV); if (bloom) bloom.strength = at(GLOW);
      const dome = SKYDOME.mesh;
      if (dome?.parent?.parent) {
        dome.visible = end > 0.01; dome.material.uniforms.a.value = end; dome.material.uniforms.t.value = t;
        dome.position.set(w.ball.x, w.ball.y, w.ball.z); dome.parent.parent.getWorldQuaternion(dome.quaternion).invert();
      }
    };
  })(),
  build(kit) {
    const { group } = kit, add = (...o) => group.add(...o);
    landscape(kit, add);
    drum(add, 44, 44, 3.6, true); drum(add, 44, 23.5, 5.7, false);
    add(solid(grid((u, v) => [7 + Math.cos(u * TAU) * mix(5.1, 3.4, v), mix(4.55, -0.4, v), -0.2 + Math.sin(u * TAU) * mix(5.1, 3.4, v)], (u, v) => [u * 8, 1.2 - v * 1.2], 48, 3), M.wall()));
    add(solid(put(new THREE.TorusGeometry(5.12, 0.14, 8, 96), [7, 4.56, -0.2], [Math.PI / 2, 0, 0]), M.marble()));
    // 道の下の土台
    const base = [], dials = [], needles = [], gems = [];
    for (let z = 29.4; z < 41; z += 0.9) { const x = z > 37 ? 44.6 : z > 34 ? 43.7 : z > 31 ? 44.5 : 44.1; base.push(put(box(2.7, -GROUND - 0.3, 1), [x, (GROUND - 0.3) / 2, z])); }
    add(joined(base, M.wall()));
    // 道の両脇の十二の日時計。宝石の色で月を分ける
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1, z = 40 - i * 0.98, x = 44.2 + side * 3.15 + Math.sin(z) * 0.3, y = side > 0 ? -0.9 : -0.2, s = 0.8 + 0.25 * ((i * 5) % 3);
      dials.push(put(cyl(0.55, 0.65, y - GROUND, 14), [x, (y + GROUND) / 2, z]));
      needles.push(put(wedge(0.8 * s, 0.9 * s, 0.14), [x, y + 0.18, z], [0, (i % 3) * 0.3, 0]));
      gems.push({ p: [x + 0.3, y + 0.16, z + 0.3], s: 0.12, c: new THREE.Color().setHSL(i / 12, 0.8, 0.55).getStyle() });
      add(solid(put(cyl(0.85, 0.7, 0.22, 24), [x, y + 0.07, z]), M.marble()));
    }
    add(joined(dials, M.wall()), joined(needles, M.brass()), many(ball(1, 10, 8), std({ roughness: 0.15, metalness: 0.3 }), gems));
    // 柱の輪。手前は低く、奥は高い
    const posts = [], tops = [], slats = [];
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * TAU, x = 44 + Math.cos(a) * 6.5, z = 23.5 + Math.sin(a) * 6.5, back = (1 - (Math.cos(a) + Math.sin(a)) / 1.415) / 2, y = 0.1 + back * back * 3;
      if (x < 39 && Math.abs(z - 23.5) < 2.4) continue; if (z > 28.6 && Math.abs(x - 44) < 2) continue;
      posts.push(put(cyl(0.2, 0.26, y - GROUND, 10), [x, (y + GROUND) / 2, z])); tops.push(put(box(0.62, 0.2, 0.62), [x, y + 0.08, z], [0, -a, 0]));
      if (back > 0.55) slats.push(put(box(0.16, 0.14, 1.36), [x, y * 0.5, z], [0, -a - TAU / 60, 0]));
    }
    add(joined(posts, M.pink()), joined(tops, M.marble()), joined(slats, M.marble()));
    for (const side of [-1, 1]) quadrant(add, side, 14.5, 30.5);
    // 指時計の壁の飾り: 縁の大理石と、手前の面の小窓
    const edge = [], niche = [];
    const slope = (x0, y0, x1, y1, z) => { const L = Math.hypot(x1 - x0, y1 - y0); edge.push(put(box(L, 0.22, 0.1), [(x0 + x1) / 2, (y0 + y1) / 2 - 0.12, z], [0, 0, Math.atan2(y1 - y0, x1 - x0)])); };
    for (const z of [21.96, 25.04]) { slope(36, 0, 28, 2.1, z); slope(28, 2.1, 26, 2.1, z); slope(21, 2.1, 19, 2.1, z); slope(19, 2.1, 9, 4.6, z); slope(9, 4.6, 5, 4.6, z); }
    const arch = () => mergeGeometries([put(box(0.5, 0.8, 0.06), [0, 0, 0]).toNonIndexed(), put(new THREE.CircleGeometry(0.25, 12, 0, Math.PI), [0, 0.4, 0.031]).toNonIndexed()]);
    for (const [x, top] of [[7, 4.6], [11, 4.1], [33, 0.7], [30, 1.5], [12.6, 3.7]]) for (let y = top - 1.3; y > GROUND + 0.5; y -= 1.5) niche.push({ p: [x, y, 25.02] });
    for (let z = 10; z < 21; z += 2) for (let y = 3.2; y > GROUND + 0.5; y -= 1.7) niche.push({ p: [9.02, y, z], r: [0, Math.PI / 2, 0] });
    add(joined(edge, M.marble()), many(arch(), M.dark(), niche, false));
    // 切れ目の下の石のアーチ
    add(solid(put(new THREE.TorusGeometry(2.6, 0.32, 8, 32, Math.PI), [23.5, -1.6, 23.5]), M.marble()));
    // 振り子の門
    const gate = [], beam = [];
    for (const z of [17.6, 13.4]) { for (const x of [4.6, 9.4]) gate.push(put(cyl(0.16, 0.22, 8.4 - GROUND, 10), [x, (8.4 + GROUND) / 2, z])); beam.push(put(box(5.4, 0.3, 0.4), [7, 8.4, z]), put(new THREE.SphereGeometry(0.32, 12, 8, 0, TAU, 0, Math.PI / 2), [4.6, 8.55, z]), put(new THREE.SphereGeometry(0.32, 12, 8, 0, TAU, 0, Math.PI / 2), [9.4, 8.55, z])); }
    add(joined(gate, M.marble()), joined(beam, M.red()));
    // 天球盤の渡りの下の壁と、頂の東屋の欄干
    creatures(kit, add);
    add(SKYDOME.mesh = heavens());
  },
};
