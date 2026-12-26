import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 空と光の時間。k は道順の番号(夜明け→星)
const HOURS = [
  { k: 0, sun: '#ffab80', p: 2.0, at: [9, 6, -5], near: 8, sky: '#ffbcc0', g: '#5a4a72', fill: 0.65, haze: '#e8a4b4', env: 0.6, lamp: 0.8, fov: 30 },
  { k: 6, sun: '#fff0d0', p: 2.9, at: [8, 16, 3], sky: '#cfe6ff', g: '#7c6a4a', fill: 0.45, haze: '#cfe0ee', env: 0.9, lamp: 0.1, fov: 30 },
  { k: 10.5, sun: '#fff0d0', p: 2.9, at: [8, 16, 3], sky: '#cfe6ff', g: '#7c6a4a', fill: 0.45, haze: '#cfe0ee', env: 0.9, lamp: 0.1, fov: 30 },
  { k: 12.5, sun: '#b8c6dd', p: 1.1, at: [6, 14, 6], sky: '#8a9ab8', g: '#555a66', fill: 0.8, haze: '#8f9db5', env: 0.55, lamp: 0.6, fov: 30 },
  { k: 15.5, sun: '#fff6dc', p: 2.7, at: [12, 12, -2], sky: '#d5ecff', g: '#6f7a48', fill: 0.55, haze: '#d6e6ee', env: 0.9, lamp: 0.1, fov: 30 },
  { k: 20, sun: '#ffc488', p: 2.5, at: [14, 8, 2], sky: '#ffd2b0', g: '#6a5a48', fill: 0.55, haze: '#eab8a0', env: 0.7, lamp: 0.5, fov: 30 },
  { k: 25, sun: '#ff9468', p: 2.0, at: [14, 6, 6], sky: '#b0709a', g: '#50304a', fill: 0.55, haze: '#8a5c86', env: 0.55, lamp: 1.4, fov: 30 },
  { k: 30, sun: '#a8baff', p: 1.25, at: [-4, 14, 8], sky: '#5a70d0', g: '#4a3450', fill: 1.15, haze: '#1c2a66', env: 0.38, lamp: 3, fov: 30 },
];
const S = {};
// l-bokujo.js の道順(x,z)。時間の進み具合はこの番号で決める
const ROUTE = [[3, 2.4], [5.6, 2.3], [8, 2.6], [11, 3.7], [13, 5.4], [13.9, 8], [14.6, 10.6], [15, 12.3], [15, 14], [15, 28], [15, 30.8], [18.4, 31.2], [21, 31.5], [24, 29.5], [27.5, 30], [30.5, 32.1], [33.5, 32.2], [37, 30.5], [38.5, 27], [38, 23.5], [38, 18], [38, 14], [38, 11.8], [50, 11.8], [52.8, 11.8], [55, 11.8], [55.2, 11.8], [57.6, 11.8], [58, 14], [58, 17.6], [59.2, 20.4], [61.6, 22.2], [64.2, 22.9], [68, 23], [73.5, 23.5]];
const C = (h) => new THREE.Color(h);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FLOCK = [[29.8, 6.96, 32], [33.5, 6.72, 32.2], [37, 6.45, 30.5], [38.5, 6.22, 27], [38, 6.03, 22.8]];
const segs = FLOCK.slice(1).map((b, i) => { const a = FLOCK[i], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); return { a, b, l, dx: dx / l, dz: dz / l }; });
const flockLen = segs.reduce((s, q) => s + q.l, 0);
// 群れの道を長さ s でたどる。帯の外まで前後に延ばす
function along(s, side) {
  let i = 0, r = s;
  while (i < segs.length - 1 && r > segs[i].l) r -= segs[i++].l;
  const q = segs[i], k = r / q.l;
  return { x: q.a[0] + q.dx * r - q.dz * side, z: q.a[2] + q.dz * r + q.dx * side, y: q.a[1] + (q.b[1] - q.a[1]) * Math.max(0, Math.min(1, k)), yaw: Math.atan2(q.dx, q.dz) };
}

// 色を持たせた形を作って、まとめて1つの材質で描く
function piece(geo, color, x = 0, y = 0, z = 0, o = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (o.s) g.scale(...o.s);
  if (o.r) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.r)));
  g.translate(x, y, z);
  const c = lin(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const BALL = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const CYL = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const CONE = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
// 乗り物や柵は build より先に作られるので、材質はここで用意する
const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
const glowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3 });
// 光る物は自分の色で光らせる
glowMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); };
const solid = (list, cast = true) => { const m = new THREE.Mesh(mergeGeometries(list), paintMat); m.castShadow = cast; m.receiveShadow = true; return m; };
const lamps = (list) => new THREE.Mesh(mergeGeometries(list), glowMat);

// ── 地面 ─────────────────────────────
const G = { samples: new Map() };
function addSample(x, y, z) { const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); (G.samples.get(k) || G.samples.set(k, []).get(k)).push([x, y, z]); }
function gather(lv) {
  G.samples.clear(); G.all = [];
  for (const c of lv.cells.values()) { addSample(c.x + 0.5, Math.min(...c.h), c.z + 0.5); G.all.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]); }
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 2) { const p = s.pts[i]; addSample(p[0], p[1], p[2]); if (i % 14 === 0) G.all.push(p); }
  for (const [x, y, z] of [[15, 10, 17], [15, 9, 21], [15, 8, 25], [44, 5, 11.8], [41.5, 6, 11.8]]) G.all.push([x, y, z]);
}
// 道の近くの水平距離と高さ
function near(x, z, R = 2.6) {
  let d = 1e9, low = 1e9; const i = Math.floor(x / 4), j = Math.floor(z / 4);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of G.samples.get((i + a) + ',' + (j + b)) || []) {
    const e = Math.hypot(p[0] - x, p[2] - z); if (e < d) d = e; if (e < R && p[1] < low) low = p[1];
  }
  return { d, low };
}
function height(x, z) {
  let a = 0, b = 0;
  for (const p of G.all) { const q = (p[0] - x) ** 2 + (p[2] - z) ** 2 + 6, w = 1 / (q * q); a += p[1] * w; b += w; }
  const far = near(x, z, 3.2);
  let y = a / b - 1.15 + Math.sin(x * 0.21 + z * 0.13) * 0.55 + Math.sin(x * 0.11 - z * 0.27 + 2) * 0.5;
  if (far.low < 1e8) y = Math.min(y, far.low - 0.55);
  return y;
}
const meadow = (x, z) => x > 25 && x < 47 && z > 17 && z < 44;
const farField = (x, z) => x > 62 && z < 20 && x + z < 84;
const barnyard = (x, z) => ((x > 42 && z < 36) || (x > 30 && z < 17)) && !farField(x, z);
const farmyard = (x, z) => x < 20 && z < 15;
const STRIPES = ['#e9b843', '#f4dc34', '#9478cc', '#6fa867', '#a87148', '#ecc75e'];
const stripeAt = (x, z) => (x + z) / 3.6 + Math.sin((x - z) * 0.17) * 1.1 + Math.sin((x - z) * 0.43 + 1) * 0.35;
const band = (u) => ((Math.floor(u) % STRIPES.length) + STRIPES.length) % STRIPES.length;
const TX0 = -40, TZ0 = -40, TW = 160, TD = 130;
function groundTex() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, r = rng(91);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const st = STRIPES.map(rgb), grass = rgb('#86b24a'), grass2 = rgb('#a3c455'), dirt = rgb('#b98a57'), straw = rgb('#d3ad5c'), stubble = rgb('#a98a46');
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = TX0 + (i / n) * TW, z = TZ0 + (j / n) * TD, noise = r() * 0.16 + Math.sin(x * 0.9 + Math.sin(z * 0.7)) * 0.04;
    const wob = Math.sin(x * 0.37) * 1.2 + Math.sin(z * 0.29 + 2) * 1.2, patch = Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.sin(z * 0.27);
    let col, line = 1;
    // 牧草地は刈り跡の縞、納屋の庭は切り株の畝、鶏小屋の庭は踏み固めた小道
    const mow = Math.sin((x - z) * 1.5 + Math.sin((x + z) * 0.21) * 3);
    if (meadow(x + wob, z + wob)) col = mow > 0 ? grass2 : grass;
    else if (barnyard(x + wob, z - wob)) {
      const row = Math.sin((x + z * 0.35) * 2.6 + Math.sin(z * 0.3) * 1.5);
      if (patch > 0.1) { col = row > 0.55 ? stubble : straw; line = 1; } else col = mow > 0.3 ? grass2 : grass;
    } else if (farmyard(x + wob, z + wob)) {
      const path = Math.abs(z - 3 - x * 0.45 - Math.sin(x * 0.5) * 1.2 + 4);
      col = path < 1.1 + noise * 3 ? dirt : mow > 0 ? grass2 : grass;
    }
    else {
      const u = stripeAt(x, z), f = u - Math.floor(u); col = st[band(u)];
      line = f < 0.07 || f > 0.93 ? 0.68 : 0.93 + 0.14 * Math.abs(Math.sin(u * Math.PI * 5));
    }
    const k = (j * n + i) * 4, m = (0.9 + noise) * line;
    d[k] = col[0] * m; d[k + 1] = col[1] * m; d[k + 2] = col[2] * m; d[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
}
function terrain(group) {
  const step = 1.4, nx = Math.ceil(TW / step), nz = Math.ceil(TD / step), pos = [], uv = [], idx = [];
  G.h = new Float32Array((nx + 1) * (nz + 1)); G.nx = nx; G.step = step;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = TX0 + i * step, z = TZ0 + j * step, y = height(x, z);
    G.h[j * (nx + 1) + i] = y; pos.push(x, y, z); uv.push((i * step) / TW, (j * step) / TD);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const map = groundTex();
  G.mat = new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: new THREE.Color('#5a6ad0'), emissiveMap: map, emissiveIntensity: 0 });
  const m = new THREE.Mesh(g, G.mat); m.receiveShadow = true; group.add(m);
}
const gy = (x, z) => { const i = Math.max(0, Math.min(G.nx - 1, (x - TX0) / G.step)), j = Math.max(0, (z - TZ0) / G.step), a = Math.floor(i), b = Math.floor(j), f = i - a, e = j - b, h = (p, q) => G.h[q * (G.nx + 1) + p] ?? 0; return (h(a, b) * (1 - f) + h(a + 1, b) * f) * (1 - e) + (h(a, b + 1) * (1 - f) + h(a + 1, b + 1) * f) * e; };

// 同じ植物は区画ごとに InstancedMesh にして、見えない所を描かない
function scatter(group, geo, spots, cast = false) {
  const tiles = new Map();
  for (const s of spots) { const k = Math.floor(s[0] / 18) + ',' + Math.floor(s[2] / 18); (tiles.get(k) || tiles.set(k, []).get(k)).push(s); }
  const o = new THREE.Object3D();
  for (const list of tiles.values()) {
    const im = new THREE.InstancedMesh(geo, paintMat, list.length);
    list.forEach(([x, y, z, s = 1, yaw = 0], i) => { o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.computeBoundingSphere(); im.receiveShadow = true; im.castShadow = cast; group.add(im);
  }
}
function tufts(group) {
  const r = rng(61), a = [], b = [];
  for (let i = 0; i < 1150; i++) {
    const x = -14 + r() * 100, z = -10 + r() * 56;
    if (!(meadow(x, z) || barnyard(x, z) || farmyard(x, z)) || near(x, z, 1).d < 1.6) continue;
    (r() < 0.3 ? b : a).push([x, gy(x, z) - 0.03, z, 0.7 + r() * 0.7, r() * 6]);
  }
  const blade = (i, c) => piece(CONE(0.05, 0.3, 3), c, Math.cos(i * 2.1) * 0.09, 0.13, Math.sin(i * 2.1) * 0.09, { r: [Math.sin(i * 2.1) * 0.35, 0, -Math.cos(i * 2.1) * 0.35] });
  scatter(group, mergeGeometries([0, 1, 2].map((i) => blade(i, '#679a36'))), a);
  scatter(group, mergeGeometries([blade(0, '#679a36'), blade(1, '#679a36'), piece(BALL(0.08, 0), '#fff6ea', 0, 0.28, 0), piece(BALL(0.06, 0), '#f6a8c4', 0.18, 0.2, 0.1)]), b);
}
function crops(group) {
  const r = rng(5), spots = [[], [], [], [], [], []];
  for (let x = -14; x < 88; x += 0.82) for (let z = -6; z < 56; z += 0.82) {
    const px = x + r() * 0.35, pz = z + r() * 0.35;
    if ((px > 52 && !farField(px, pz)) || r() < 0.31) continue;
    if (meadow(px, pz) || barnyard(px, pz) || farmyard(px, pz)) continue;
    const n = near(px, pz, 1); if (n.d < 1.5) continue;
    if (n.d > 13 && r() < 0.65) continue;
    const u = stripeAt(px, pz), f = u - Math.floor(u); if (f < 0.12 || f > 0.88) continue;
    spots[band(u)].push([px, gy(px, pz) - 0.02, pz, 0.75 + r() * 0.5, r() * 6]);
  }
  const wheat = (c) => mergeGeometries([0, 1, 2, 3].map((i) => piece(CONE(0.07, 0.5, 3), c, Math.cos(i * 1.7) * 0.15, 0.24, Math.sin(i * 1.7) * 0.15, { r: [Math.sin(i) * 0.2, 0, Math.cos(i) * 0.2] })));
  const flower = mergeGeometries([0, 1, 2].map((i) => piece(BALL(0.1, 0), '#ffe63c', Math.cos(i * 2.1) * 0.17, 0.3 + i * 0.04, Math.sin(i * 2.1) * 0.17, { s: [1, 0.6, 1] })).concat(piece(CONE(0.2, 0.3, 4), '#6c9a3c', 0, 0.14, 0)));
  const lav = mergeGeometries([0, 1, 2].map((i) => piece(CONE(0.07, 0.34, 4), i ? '#8d6ad0' : '#b08ae8', Math.cos(i * 2.3) * 0.13, 0.36, Math.sin(i * 2.3) * 0.13)).concat(piece(BALL(0.2, 0), '#718c58', 0, 0.1, 0, { s: [1, 0.7, 1] })));
  const cabbage = mergeGeometries([piece(BALL(0.19, 0), '#b6db8e', 0, 0.17, 0), ...[0, 1, 2, 3].map((i) => piece(BALL(0.17, 0), '#5f9a5c', Math.cos(i * 1.57) * 0.2, 0.08, Math.sin(i * 1.57) * 0.2, { s: [1, 0.45, 1] }))]);
  [wheat('#f0c457'), flower, lav, cabbage, null, wheat('#f7dc84')].forEach((geo, i) => geo && scatter(group, geo, spots[i]));
}

// ── 生きもの ─────────────────────────
function sheepParts() {
  const wool = [piece(BALL(0.34, 1), '#f6f1e4', 0, 0.5, 0, { s: [1, 0.9, 1.25] })];
  for (const [x, y, z, s] of [[0.2, 0.68, 0.18, 0.19], [-0.2, 0.68, 0.16, 0.19], [0, 0.76, -0.1, 0.22], [0.22, 0.6, -0.22, 0.2], [-0.22, 0.6, -0.22, 0.2], [0, 0.58, -0.42, 0.16], [0, 0.84, 0.36, 0.14]]) wool.push(piece(BALL(s, 1), '#fffaf0', x, y, z));
  const face = [piece(BALL(0.19, 1), '#4a3a36', 0, 0.68, 0.52, { s: [0.95, 1.1, 1] }), piece(BALL(0.1, 1), '#6a5450', 0, 0.6, 0.67, { s: [1.1, 0.8, 0.8] })];
  for (const k of [-1, 1]) face.push(piece(BALL(0.05, 0), '#e8b0a8', k * 0.03, 0.6, 0.75, { s: [0.6, 0.6, 0.3] }));
  for (const x of [-0.16, 0.16]) for (const z of [-0.22, 0.24]) face.push(piece(CYL(0.05, 0.045, 0.34, 5), '#4a3a36', x, 0.17, z));
  const eyes = []; for (const k of [-1, 1]) eyes.push(piece(BALL(0.052, 0), '#ffffff', k * 0.085, 0.75, 0.685), piece(BALL(0.028, 0), '#111111', k * 0.085, 0.75, 0.735));
  const ears = []; for (const k of [-1, 1]) ears.push(piece(BALL(0.1, 0), '#4a3a36', k * 0.23, 0.72, 0.47, { s: [1.3, 0.45, 0.7], r: [0, 0, -k * 0.35] }));
  return [wool, face, eyes, ears].map((l) => mergeGeometries(l));
}
function flock(group, anim) {
  const r = rng(17), list = [];
  for (let i = 0; i < 44; i++) {
    const side = i % 2 ? 1 : -1, inner = i % 3 === 0;
    list.push({ s: (i / 44) * (flockLen + 8) + r() * 1.5, side: side * (inner ? 1.4 + r() * 0.7 : 3.2 + r() * 2.6), k: inner ? 0.78 + r() * 0.14 : 0.95 + r() * 0.3, ph: r() * 6 });
  }
  const parts = sheepParts(), ims = parts.map((g, i) => { const m = new THREE.InstancedMesh(g, paintMat, list.length); m.frustumCulled = false; m.castShadow = i < 2; m.receiveShadow = true; group.add(m); return m; });
  const o = new THREE.Object3D(), e = new THREE.Object3D(), M = new THREE.Matrix4(), pivot = [0, 0.73, 0.6];
  anim.push((t, w) => {
    const b = w.ball;
    list.forEach((q, i) => {
      const s = ((q.s + t * 1.15) % (flockLen + 8)) - 4, p = along(s, q.side + Math.sin(t * 0.7 + q.ph) * 0.25);
      let { x, z } = p, y = Math.abs(q.side) < 2.6 && s > 0 && s < flockLen ? p.y + 0.14 * q.side * q.side : gy(x, z);
      const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), gap = 1.15;
      if (d < gap && Math.abs(y - b.y) < 2) { x = b.x + (dx / (d || 1)) * gap; z = b.z + (dz / (d || 1)) * gap; }
      const trot = Math.abs(Math.sin(t * 6 + q.ph)) * 0.07;
      o.position.set(x, y + trot, z); o.rotation.set(0, p.yaw + Math.sin(t * 0.9 + q.ph * 2) * 0.25, 0); o.scale.setScalar(q.k); o.updateMatrix();
      ims[0].setMatrixAt(i, o.matrix); ims[1].setMatrixAt(i, o.matrix);
      const shut = (t * 0.9 + q.ph) % 3.4 < 0.14 ? 0.1 : 1;
      e.matrix.makeTranslation(...pivot).multiply(M.makeScale(1, shut, 1)).multiply(M.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
      ims[2].setMatrixAt(i, M.multiplyMatrices(o.matrix, e.matrix));
      const flick = (t + q.ph) % 2.6 < 0.3 ? Math.sin(t * 30) * 0.035 : 0;
      ims[3].setMatrixAt(i, M.multiplyMatrices(o.matrix, e.matrix.makeTranslation(0, flick, 0)));
    });
    for (const m of ims) m.instanceMatrix.needsUpdate = true;
  });
  // 牧羊犬は玉のうしろを追いかける
  const dog = new THREE.Group(), body = [piece(BALL(0.24, 1), '#2b2730', 0, 0.4, 0, { s: [1, 1, 1.6] }), piece(BALL(0.2, 1), '#ffffff', 0, 0.38, 0.2), piece(BALL(0.19, 1), '#2b2730', 0, 0.66, 0.44), piece(BALL(0.1, 1), '#ffffff', 0, 0.6, 0.6, { s: [0.9, 0.8, 1.2] }), piece(BALL(0.045, 0), '#111111', 0, 0.63, 0.73), piece(BOX(0.08, 0.14, 0.3), '#d5503c', 0, 0.5, 0.33, { r: [0.4, 0, 0] })];
  for (const k of [-1, 1]) body.push(piece(CONE(0.08, 0.2, 4), '#2b2730', k * 0.13, 0.84, 0.4, { r: [0, 0, -k * 0.4] }), piece(BALL(0.035, 0), '#ffffff', k * 0.08, 0.72, 0.6), piece(BALL(0.02, 0), '#111111', k * 0.08, 0.72, 0.64));
  for (const x of [-0.13, 0.13]) for (const z of [-0.22, 0.22]) body.push(piece(CYL(0.05, 0.05, 0.3, 5), z > 0 ? '#ffffff' : '#2b2730', x, 0.15, z));
  dog.add(solid(body));
  const tail = solid([piece(CONE(0.09, 0.5, 5), '#2b2730', 0, 0.22, 0), piece(BALL(0.08, 0), '#ffffff', 0, 0.46, 0)]); tail.position.set(0, 0.45, -0.36); dog.add(tail); group.add(dog);
  let ds = 0;
  anim.push((t, w) => {
    const b = w.ball; let best = 0, bd = 1e9;
    for (let s = 0; s <= flockLen; s += 0.7) { const p = along(s, 0), d = Math.hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; best = s; } }
    const want = bd < 4 ? Math.max(0, best - 2.6) : (t * 1.4) % flockLen; ds += (want - ds) * 0.04;
    const p = along(ds, Math.sin(t * 2.1) * 0.9);
    const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), gap = Math.max(d, 1.7) / (d || 1);
    dog.position.set(b.x + dx * gap, p.y + Math.abs(Math.sin(t * 9)) * 0.16, b.z + dz * gap); dog.rotation.y = p.yaw; tail.rotation.z = Math.sin(t * 14) * 0.5; tail.rotation.x = -0.9;
  });
}
function cow(x, y, z, yaw, anim, phase) {
  const c = new THREE.Group(), body = [piece(BALL(0.62, 2), '#f7f3ea', 0, 0.95, 0, { s: [0.85, 0.85, 1.35] })];
  for (const [px, py, pz, s] of [[0.4, 1.2, 0.25, 0.26], [-0.42, 1.0, -0.3, 0.3], [0.1, 1.38, -0.4, 0.27], [0.44, 0.8, -0.45, 0.2], [-0.3, 1.25, 0.42, 0.2]]) body.push(piece(BALL(s, 1), '#2e2a2e', px * 0.95, py, pz, { s: [0.75, 0.75, 1] }));
  for (const lx of [-0.3, 0.3]) for (const lz of [-0.55, 0.55]) body.push(piece(CYL(0.11, 0.09, 0.62, 6), '#f7f3ea', lx, 0.31, lz), piece(CYL(0.1, 0.11, 0.1, 6), '#3a302c', lx, 0.05, lz));
  body.push(piece(BALL(0.22, 1), '#f3a7a8', 0, 0.45, -0.3, { s: [1, 0.7, 1] }));
  c.add(solid(body));
  const head = new THREE.Group(), h = [piece(BALL(0.34, 2), '#f7f3ea', 0, 0.1, 0.25, { s: [0.9, 1, 1] }), piece(BALL(0.24, 1), '#f3b4ae', 0, -0.07, 0.5, { s: [1.15, 0.75, 0.9] }), piece(BALL(0.17, 1), '#2e2a2e', -0.17, 0.24, 0.36, { s: [0.8, 0.9, 0.9] })];
  for (const k of [-1, 1]) h.push(piece(BALL(0.07, 1), '#ffffff', k * 0.15, 0.18, 0.52), piece(BALL(0.042, 1), '#141014', k * 0.155, 0.18, 0.575), piece(BALL(0.035, 0), '#8a5050', k * 0.09, -0.03, 0.72), piece(BALL(0.14, 1), '#2e2a2e', k * 0.4, 0.27, 0.18, { s: [1.4, 0.5, 0.7], r: [0, 0, k * 0.3] }), piece(CONE(0.06, 0.2, 5), '#e8d9a8', k * 0.18, 0.48, 0.2, { r: [0, 0, -k * 0.5] }));
  head.add(solid(h)); head.position.set(0, 1.25, 0.75); c.add(head);
  const tail = solid([piece(CYL(0.03, 0.03, 0.6, 4), '#f7f3ea', 0, -0.3, 0), piece(BALL(0.09, 0), '#2e2a2e', 0, -0.62, 0)]); tail.position.set(0, 1.2, -0.82); c.add(tail);
  c.position.set(x, y, z); c.rotation.y = yaw;
  anim.push((t) => { head.rotation.x = Math.sin(t * 0.8 + phase) * 0.14 + 0.05; head.rotation.y = Math.sin(t * 0.43 + phase * 2) * 0.3; tail.rotation.z = Math.sin(t * 2.3 + phase) * 0.5; });
  return c;
}
function person(shirt, pants, hat, extra = []) {
  const l = [piece(CYL(0.19, 0.27, 0.55, 8), shirt, 0, 0.66, 0), piece(BALL(0.22, 2), '#f3c59a', 0, 1.15, 0), piece(CYL(0.34, 0.34, 0.04, 14), hat, 0, 1.31, 0), piece(CYL(0.17, 0.2, 0.16, 10), hat, 0, 1.4, 0)];
  for (const k of [-1, 1]) l.push(piece(CYL(0.085, 0.085, 0.4, 6), pants, k * 0.11, 0.2, 0), piece(BALL(0.028, 0), '#2a1c18', k * 0.075, 1.17, 0.205), piece(BALL(0.045, 0), '#f09a8a', k * 0.13, 1.08, 0.18, { s: [1, 0.7, 0.4] }), piece(CYL(0.06, 0.05, 0.42, 5), shirt, k * 0.27, 0.76, 0.1, { r: [-0.7, 0, k * 0.3] }));
  return solid(l.concat(extra));
}
function hen(x, y, z, yaw, anim, ph, color = '#c9752f') {
  const h = new THREE.Group(), l = [piece(BALL(0.22, 1), color, 0, 0.26, 0, { s: [0.9, 0.9, 1.2] }), piece(CONE(0.14, 0.28, 5), color, 0, 0.4, -0.27, { r: [-0.7, 0, 0] }), piece(BALL(0.05, 0), '#e9b038', 0.08, 0.03, 0), piece(BALL(0.05, 0), '#e9b038', -0.08, 0.03, 0)];
  h.add(solid(l));
  const hd = solid([piece(BALL(0.13, 1), color, 0, 0.13, 0.04), piece(CONE(0.045, 0.13, 4), '#f2b632', 0, 0.11, 0.2, { r: [Math.PI / 2, 0, 0] }), piece(BALL(0.05, 0), '#e2433a', 0, 0.27, 0.05, { s: [0.5, 1, 1.4] }), piece(BALL(0.025, 0), '#111111', 0.09, 0.16, 0.12), piece(BALL(0.025, 0), '#111111', -0.09, 0.16, 0.12)]);
  hd.position.set(0, 0.3, 0.18); h.add(hd); h.position.set(x, y, z); h.rotation.y = yaw;
  anim.push((t) => { const k = (t * 0.7 + ph) % 2.4; hd.rotation.x = k < 0.8 ? Math.abs(Math.sin(k * 8)) * 1.1 : 0; });
  return h;
}

// ── 景色 ─────────────────────────────
function house(l, x, y, z, w, h, d, wall, roof) {
  l.push(piece(BOX(w, h, d), wall, x, y + h / 2, z));
  const s = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.25, 0), new THREE.Vector2(w / 2 + 0.25, 0), new THREE.Vector2(0, w * 0.42)]);
  l.push(piece(new THREE.ExtrudeGeometry(s, { depth: d + 0.3, bevelEnabled: false }), roof, x, y + h, z - d / 2 - 0.15));
  l.push(piece(BOX(0.04, h * 0.55, d * 0.22), '#5a3a28', x + w / 2 + 0.01, y + h * 0.28, z), piece(BOX(w * 0.22, h * 0.55, 0.04), '#5a3a28', x, y + h * 0.28, z + d / 2 + 0.01));
}
function tree(l, x, z, s, c = '#5d9440') {
  const y = gy(x, z);
  l.push(piece(CYL(0.1 * s, 0.16 * s, 1.1 * s, 5), '#7a5234', x, y + 0.5 * s, z), piece(BALL(0.7 * s, 1), c, x, y + 1.45 * s, z), piece(BALL(0.48 * s, 0), c, x + 0.45 * s, y + 1.2 * s, z + 0.2 * s), piece(BALL(0.43 * s, 0), c, x - 0.4 * s, y + 1.25 * s, z - 0.3 * s));
}
const bale = (x, y, z, yaw = 0, s = 1) => [piece(CYL(0.45 * s, 0.45 * s, 0.7 * s, 12), '#e6bd58', x, y + 0.42 * s, z, { r: [Math.PI / 2, yaw, 0] }), piece(CYL(0.47 * s, 0.47 * s, 0.07 * s, 12), '#a9702f', x, y + 0.42 * s, z, { r: [Math.PI / 2, yaw, 0] })];

function coop(group, anim) {
  const l = [];
  house(l, -1.6, 13.2, 1.6, 2.6, 2.2, 3.4, '#e9d3a8', '#b8452f');
  for (let z = 0.4; z < 5; z += 0.5) l.push(piece(BOX(0.05, 2, 0.06), '#c9ab7c', -0.28, 14.3, z));
  l.push(piece(BOX(0.06, 0.8, 0.7), '#3b261c', -0.27, 14.4, 2.4));
  for (let i = 0; i < 4; i++) { const x = 0.6 + i * 1.05; l.push(piece(CYL(0.42, 0.32, 0.22, 10), '#c99a48', x, 14.1, -0.5), piece(BALL(0.11, 1), i === 2 ? '#e7c14a' : '#fff6e4', x - 0.1, 14.25, -0.5, { s: [1, 1.3, 1] }), piece(BALL(0.11, 1), '#f1e0c4', x + 0.14, 14.24, -0.42, { s: [1, 1.3, 1] })); }
  for (const [x, z, s] of [[-5, -3, 1.7], [3, -5, 1.4], [9, -3, 1.2], [-4, 7, 1.3], [7, -1.5, 0.9]]) tree(l, x, z, s);
  const wx = 7.6, wz = -0.6, wy = gy(wx, wz);
  l.push(piece(CYL(0.7, 0.75, 0.8, 12), '#b6ad9e', wx, wy + 0.4, wz), piece(CYL(0.55, 0.55, 0.05, 12), '#3a5a78', wx, wy + 0.82, wz), piece(CONE(0.95, 0.7, 4), '#4a6a8a', wx, wy + 2.35, wz, { r: [0, 0.8, 0] }));
  for (const k of [-1, 1]) l.push(piece(BOX(0.12, 1.7, 0.12), '#8a5a34', wx + k * 0.62, wy + 1.25, wz));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const x = 0.5 + j * 0.62, z = 8 + i * 0.85, y = gy(x, z); l.push(piece(BOX(0.62, 0.12, 0.45), '#8e6036', x, y + 0.04, z), piece(BALL(0.2, 0), i % 2 ? '#8cc05a' : '#e8803c', x, y + 0.2, z, { s: [1, i % 2 ? 1 : 0.6, 1] })); }
  for (let x = -5; x < 10; x += 1.1) { const z = -2.6 + Math.sin(x * 0.4) * 0.6, y = gy(x, z); l.push(piece(BOX(0.14, 0.8, 0.14), '#f2ead8', x, y + 0.38, z), piece(BOX(1.15, 0.09, 0.06), '#f2ead8', x + 0.55, y + 0.55, z, { r: [0, -0.2 * Math.cos(x * 0.4), 0] })); }
  group.add(solid(l));
  group.add(hen(wx - 1.4, gy(wx - 1.4, wz + 0.8), wz + 0.8, 1.2, anim, 2, '#f2efe6'));
  group.add(hen(1, 14, -0.45, 0.4, anim, 0), hen(3.2, 14, -0.55, -0.3, anim, 1.1, '#f2efe6'), hen(0.5, 14, 3.9, 2.4, anim, 0.5, '#6a4632'));
  // 金の卵を産むめんどり。玉が近づくと飛び上がる
  const layer = hen(3.9, 14, 4.2, 2.7, anim, 1.7, '#e8a24a'), egg = solid([piece(BALL(0.17, 2), '#ffd23c', 0, 0.2, 0, { s: [1, 1.3, 1] })]);
  egg.position.set(3.9, 14, 4.2); egg.visible = false; group.add(layer, egg);
  let at = 0;
  anim.push((t, w) => {
    const d = Math.hypot(w.ball.x - 3.9, w.ball.z - 4.2);
    if (!at && d < 2.6) at = t; if (at && w.t < 0.5) at = 0;
    const k = at ? t - at : 0; egg.visible = !!at && k > 0.25; layer.position.y = 14 + (at && k < 1.2 ? Math.abs(Math.sin(k * 5.2)) * 0.6 * (1.2 - k) : 0); layer.position.x = 3.9 - (at ? Math.min(0.55, k) : 0);
  });
}
function milking(group, anim) {
  const l = [], y = 11;
  for (const x of [15.2, 17.5, 19.8]) l.push(piece(BOX(0.22, 2.9, 0.22), '#8a5a34', x, y + 1.05, 5), piece(BOX(0.22, 2.9, 0.22), '#8a5a34', x, y + 1.05, 6.8));
  for (let x = 15; x < 20.2; x += 0.55) l.push(piece(BOX(0.5, 0.1, 2.6), x % 1.1 < 0.55 ? '#b8553c' : '#a84a34', x, y + 2.75, 5.6, { r: [0.22, 0, 0] }));
  l.push(piece(BOX(5, 0.22, 0.2), '#7a4a2c', 17.5, y + 2.4, 6.85), piece(BOX(5.4, 1.0, 2.2), '#a8794a', 17.6, y - 0.52, 5.9));
  l.push(piece(BOX(1.1, 0.5, 0.7), '#8a5a34', 19.2, y + 0.25, 6.4), piece(BALL(0.4, 1), '#e6c25c', 19.2, y + 0.55, 6.4, { s: [1.2, 0.4, 0.8] }));
  for (const [x, z] of [[18.6, 8.4], [18.9, 9.5], [18.5, 10.5]]) l.push(piece(CYL(0.22, 0.26, 0.6, 10), '#c4ccd4', x, y - 0.1, z), piece(CYL(0.12, 0.17, 0.2, 10), '#aab2bc', x, y + 0.28, z));
  l.push(piece(CYL(0.22, 0.17, 0.3, 10), '#b9c2cc', 15.8, y + 0.15, 6.1), piece(CYL(0.19, 0.19, 0.05, 10), '#fffdf6', 15.8, y + 0.29, 6.1), piece(CYL(0.22, 0.2, 0.08, 8), '#8a5a34', 14.9, y + 0.3, 6.2));
  group.add(solid(l));
  group.add(cow(16.4, y, 5.6, 0.7, anim, 0), cow(18.6, y, 5.4, -0.3, anim, 2.5));
  const milker = person('#4f82b8', '#5a4634', '#e6c25c'); milker.position.set(14.9, y, 6.35); milker.rotation.y = 1.4; milker.scale.setScalar(0.9); group.add(milker);
  anim.push((t) => { milker.rotation.x = Math.sin(t * 5) * 0.05 + 0.12; });
  // 寝ていた猫が起きて、こぼれた牛乳をなめる
  const cat = new THREE.Group();
  cat.add(solid([piece(BALL(0.25, 1), '#e8913c', 0, 0.18, 0, { s: [1, 0.75, 1.4] })]));
  const hd = solid([piece(BALL(0.17, 1), '#f0a04a', 0, 0, 0), piece(CONE(0.07, 0.14, 4), '#e8913c', -0.1, 0.16, 0), piece(CONE(0.07, 0.14, 4), '#e8913c', 0.1, 0.16, 0), piece(BALL(0.09, 0), '#fff2dc', 0, -0.05, 0.11)]);
  const ey = solid([-1, 1].map((k) => piece(BALL(0.035, 0), '#2a5a2a', k * 0.065, 0.04, 0.155)), false); hd.add(ey); hd.position.set(0, 0.3, 0.33); cat.add(hd);
  const tl = solid([piece(CYL(0.045, 0.06, 0.45, 5), '#c97428', 0, 0.22, 0)]); tl.position.set(0, 0.15, -0.3); cat.add(tl);
  cat.position.set(18.7, y - 0.15, 11.8); cat.rotation.y = -1.6; group.add(cat);
  anim.push((t, w) => { const awake = Math.hypot(w.ball.x - 17, w.ball.z - 11.5) < 4.5 || w.ball.z > 14; hd.position.y = awake ? 0.42 : 0.24; hd.rotation.x = awake ? Math.sin(t * 5) * 0.2 : 0.35; ey.scale.y = awake ? 1 : 0.15; tl.rotation.z = awake ? Math.sin(t * 3) * 0.6 : 1.3; tl.rotation.x = -0.6; });
}
// ひまわりは首を玉へ向ける
function sunflowers(group, anim) {
  const r = rng(29), spots = [];
  for (let x = 10; x < 33; x += 0.95) for (let z = 24.5; z < 40; z += 1.05) {
    const px = x + r() * 0.3, pz = z + r() * 0.3;
    if (meadow(px - 1, pz) && px > 29) continue;
    const n = near(px, pz, 1); if (n.d < 2.1) continue;
    // 手前(画面の下側)は背を低くして玉を隠さない
    const front = near(px - 2.2, pz - 2.2, 1).d < 2.2;
    const u = stripeAt(px, pz); if (band(u) === 2) continue;
    spots.push({ x: px, y: gy(px, pz), z: pz, h: front ? 0.55 : 0.95 + r() * 0.5, ph: r() * 6 });
  }
  const stem = mergeGeometries([piece(CYL(0.035, 0.045, 1, 4), '#5c8a34', 0, 0.5, 0), piece(BALL(0.17, 0), '#6da53c', 0.13, 0.45, 0, { s: [1, 0.25, 0.7] }), piece(BALL(0.17, 0), '#6da53c', -0.13, 0.62, 0, { s: [1, 0.25, 0.7] })]);
  const head = mergeGeometries([piece(CYL(0.15, 0.15, 0.08, 9), '#6b421c', 0, 0, 0, { r: [Math.PI / 2, 0, 0] }), ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2; return piece(CONE(0.07, 0.24, 3), '#ffcc1c', Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.005, { s: [1, 1, 0.3], r: [0, 0, a - Math.PI / 2] }); })]);
  const S1 = new THREE.InstancedMesh(stem, paintMat, spots.length), H = new THREE.InstancedMesh(head, paintMat, spots.length), o = new THREE.Object3D();
  spots.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.scale.set(1, p.h, 1); o.updateMatrix(); S1.setMatrixAt(i, o.matrix); });
  S1.computeBoundingSphere(); H.frustumCulled = false; S1.receiveShadow = true; group.add(S1, H);
  const look = new THREE.Vector3(), cur = spots.map(() => Math.PI / 4);
  o.rotation.order = 'YXZ';
  anim.push((t, w) => {
    const b = w.ball; if (Math.hypot(b.x - 21, b.z - 31) > 24 && S.drawn) return; S.drawn = true;
    spots.forEach((p, i) => {
      const want = Math.atan2(b.x - p.x, b.z - p.z); let d = want - cur[i]; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; cur[i] += d * 0.07;
      o.position.set(p.x + Math.sin(cur[i]) * 0.09, p.y + p.h + Math.sin(t * 1.3 + p.ph) * 0.03, p.z + Math.cos(cur[i]) * 0.09);
      o.rotation.set(-0.7, cur[i], 0); o.scale.setScalar(p.h < 0.7 ? 1.05 : 1.5); o.updateMatrix(); H.setMatrixAt(i, o.matrix);
    });
    H.instanceMatrix.needsUpdate = true;
  });
  // 帽子を取ってあいさつするかかし
  const sx = 20.2, sz = 27.6, sy = gy(sx, sz), scare = new THREE.Group();
  scare.add(solid([piece(CYL(0.07, 0.07, 1.8, 6), '#8a5a34', 0, 0.9, 0), piece(BOX(1.4, 0.1, 0.1), '#8a5a34', 0, 1.35, 0), piece(CYL(0.22, 0.35, 0.75, 8), '#4a78a8', 0, 1.15, 0), piece(BOX(1.1, 0.2, 0.2), '#4a78a8', 0, 1.35, 0), piece(BALL(0.26, 1), '#e8d29a', 0, 1.75, 0), piece(BALL(0.035, 0), '#222222', -0.09, 1.79, 0.24), piece(BALL(0.035, 0), '#222222', 0.09, 1.79, 0.24), piece(BOX(0.16, 0.035, 0.03), '#a4432c', 0, 1.67, 0.25), ...[-1, 1].map((k) => piece(CONE(0.12, 0.3, 5), '#e6bd58', k * 0.75, 1.3, 0, { r: [0, 0, k * 1.9] }))]));
  const hat = solid([piece(CYL(0.42, 0.42, 0.05, 14), '#b4743a', 0, 0, 0), piece(CONE(0.25, 0.34, 10), '#c68844', 0, 0.18, 0)]); scare.add(hat);
  scare.position.set(sx, sy, sz); scare.rotation.y = 0.7; group.add(scare);
  anim.push((t, w) => { const k = smooth(5, 2.5, Math.hypot(w.ball.x - sx, w.ball.z - sz)); hat.position.set(k * 0.5, 1.98 + k * 0.45, 0); hat.rotation.z = -k * 0.9; });
  // 雨の水たまりのかえる
  const fl = [];
  for (const [px, pz] of [[25.5, 27.2], [19.4, 34], [30.5, 28.6]]) fl.push(piece(CYL(0.9, 0.9, 0.03, 18), '#8fb8d8', px, gy(px, pz) + 0.07, pz));
  const puddle = solid(fl, false); group.add(puddle);
  anim.push(() => { puddle.visible = (S.k || 0) > 11.5 && S.k < 24; });
  const frog = solid([piece(BALL(0.22, 1), '#59b34a', 0, 0.15, 0, { s: [1, 0.75, 1.1] }), ...[-1, 1].flatMap((k) => [piece(BALL(0.09, 1), '#6cc75a', k * 0.11, 0.33, 0.1), piece(BALL(0.045, 0), '#ffffff', k * 0.11, 0.35, 0.175), piece(BALL(0.025, 0), '#111111', k * 0.11, 0.35, 0.215), piece(BALL(0.11, 0), '#4b9a3e', k * 0.22, 0.07, -0.08, { s: [1, 0.5, 1.4] })])]);
  frog.rotation.y = 0.8; group.add(frog);
  anim.push((t) => { const k = (t * 0.45) % 1; frog.position.set(25.5, gy(25.5, 27.2) + 0.08 + (k < 0.3 ? Math.sin((k / 0.3) * Math.PI) * 0.7 : 0), 27.2); });
}
function strawHill(group, anim) {
  const l = [];
  for (const [x, z, s] of [[33, 12, 1.5], [33.2, 15.5, 1.2], [42.3, 14.5, 1.1], [34, 19, 1], [42, 18, 1.2], [33.5, 22, 0.9], [42.5, 22.5, 0.9], [32.5, 8, 1.3], [36, 7.6, 1.2], [39.5, 7.5, 1.4]]) l.push(...bale(x, gy(x, z), z, x + z, s * 1.3), ...bale(x + 0.3, gy(x, z) + 0.75 * s, z + 0.1, x, s * 0.8));
  for (let x = 34.5; x < 41; x += 1.3) l.push(...bale(x, 6.75, 8.4, 0, 1));
  // 飛び越える谷のわら山
  for (const [x, z, s] of [[43, 10, 1.8], [43.5, 13.6, 1.5], [42.6, 11.8, 1.2]]) l.push(piece(CONE(s, s * 1.3, 14), '#e8c15a', x, gy(x, z) + s * 0.6, z), piece(CONE(0.12, 0.6, 4), '#a9702f', x, gy(x, z) + s * 1.35, z));
  for (const [x, z, s] of [[30, 6, 1.4], [44, 3, 1.3], [27, 14, 1.1], [56, 30, 1.5], [44, 22, 1]]) tree(l, x, z, s, '#d8842e');
  group.add(solid(l));
  // どろ浴びのぶた
  const px = 43.4, pz = 20.5, py = gy(px, pz), pig = new THREE.Group();
  pig.add(solid([piece(CYL(0.9, 0.9, 0.05, 20), '#7a5030', 0, 0.04, 0), piece(BALL(0.42, 2), '#f2a7a4', 0, 0.32, 0, { s: [1, 0.85, 1.25] }), piece(BALL(0.27, 2), '#f6b2ae', 0, 0.55, 0.5), piece(CYL(0.12, 0.12, 0.12, 10), '#e88a8a', 0, 0.52, 0.76, { r: [Math.PI / 2, 0, 0] }), ...[-1, 1].flatMap((k) => [piece(CONE(0.1, 0.2, 4), '#e88a8a', k * 0.17, 0.8, 0.45, { r: [0.4, 0, -k * 0.4] }), piece(BALL(0.035, 0), '#2a1a1a', k * 0.1, 0.64, 0.73), piece(BALL(0.02, 0), '#8a4444', k * 0.04, 0.52, 0.83)])]));
  const tl = solid([piece(new THREE.TorusGeometry(0.09, 0.022, 4, 10, 5), '#e88a8a', 0, 0, 0, { r: [0, Math.PI / 2, 0] })]); tl.position.set(0, 0.45, -0.55); pig.add(tl);
  pig.position.set(px, py, pz); pig.rotation.y = 0.5; group.add(pig);
  anim.push((t) => { pig.rotation.z = Math.sin(t * 1.8) * 0.18; tl.rotation.z = Math.sin(t * 9) * 0.5; });
}
function barn(group, anim) {
  const l = [], g = [], RED = '#c23a2c', W = '#fff4e2', y = 3.4;
  // 奥の壁と屋根だけを建てる(手前は開けて中を見せる)
  for (let x = 52; x < 62.4; x += 0.62) {
    const c = x % 1.24 < 0.62 ? RED : '#b33428', open = x > 53 && x < 61.2;
    l.push(piece(BOX(0.58, open ? 1.8 : 10.2, 0.3), c, x, y + (open ? 9.3 : 5.1), 7.6));
  }
  // 中。奥の板壁、梁と筋交い、二段の干し草、壁の道具とちょうちん
  for (let x = 53; x < 61.4; x += 0.7) l.push(piece(BOX(0.66, 8.6, 0.12), x % 1.4 < 0.7 ? '#8a5c3a' : '#7c5032', x, y + 4.2, 6.2));
  for (const h of [3.1, 6]) l.push(piece(BOX(8.4, 0.3, 0.5), '#c4925a', 57, y + h, 6.7));
  for (const x of [53.2, 57, 61]) l.push(piece(BOX(0.3, 8.4, 0.5), '#b5824a', x, y + 4.2, 6.75));
  for (const [x, a] of [[54.1, -0.75], [56.1, 0.75], [57.9, -0.75], [60.1, 0.75]]) l.push(piece(BOX(0.18, 2.4, 0.2), '#c4925a', x, y + 5.3, 6.75, { r: [0, 0, a] }));
  for (const h of [3.25, 6.15]) for (let i = 0; i < 6; i++) if ((i + Math.round(h)) % 3) l.push(...bale(53.9 + i * 1.25, y + h, 6.7, 0, 0.85));
  for (let i = 0; i < 4; i++) l.push(...bale(54 + i * 0.95, y + 0.6, 6.8, 0, 0.9));
  const T = 6.9;
  l.push(piece(BOX(0.09, 2, 0.07), '#e6c48a', 58.2, y + 1.6, T), piece(BOX(0.55, 0.08, 0.07), '#c4ccd4', 58.2, y + 2.6, T));
  for (let i = -1; i <= 1; i++) l.push(piece(BOX(0.06, 0.5, 0.06), '#c4ccd4', 58.2 + i * 0.24, y + 2.85, T));
  l.push(piece(BOX(0.09, 1.9, 0.07), '#e6c48a', 59.1, y + 1.7, T), piece(BOX(0.45, 0.55, 0.06), '#aab2bc', 59.1, y + 0.65, T));
  l.push(piece(new THREE.TorusGeometry(0.62, 0.08, 5, 16), '#4a3428', 60.3, y + 1.7, T), piece(BOX(1.2, 0.07, 0.07), '#4a3428', 60.3, y + 1.7, T), piece(BOX(0.07, 1.2, 0.07), '#4a3428', 60.3, y + 1.7, T), piece(new THREE.TorusGeometry(0.4, 0.07, 5, 14), '#e6d09a', 57.6, y + 4.6, T));
  for (const x of [54.8, 58.9]) g.push(piece(BALL(0.24, 1), '#ffc055', x, y + 5.2, 7.2, { s: [1, 1.3, 1] }));
  for (const x of [53, 61.2]) l.push(piece(BOX(0.24, 8.4, 0.16), W, x, y + 4.2, 7.78));
  l.push(piece(BOX(8.4, 0.24, 0.16), W, 57.1, y + 8.4, 7.78));
  for (let z = 7.8; z < 9; z += 0.62) l.push(piece(BOX(0.3, 10.2, 0.58), RED, 52, y + 5.1, z));
  const s = new THREE.Shape([[-5.4, 0], [5.4, 0], [3.9, 2.1], [0, 3.6], [-3.9, 2.1]].map((p) => new THREE.Vector2(...p)));
  l.push(piece(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }), RED, 57, y + 10.2, 7.45));
  for (const [ax, ay, bx, by] of [[-5.6, 0, -3.9, 2.25], [-3.9, 2.25, 0, 3.8], [0, 3.8, 3.9, 2.25], [3.9, 2.25, 5.6, 0]]) l.push(piece(BOX(Math.hypot(bx - ax, by - ay) + 0.2, 0.3, 1.6), '#5a4a58', 57 + (ax + bx) / 2, y + 10.2 + (ay + by) / 2, 7.9, { r: [0, 0, Math.atan2(by - ay, bx - ax)] }));
  for (const x of []) { for (const a of [-1, 1]) l.push(piece(BOX(0.14, 3.2, 0.06), W, x, y + 2, 7.78, { r: [0, 0, a * 0.62] })); for (const dx of [-1, 1]) l.push(piece(BOX(0.14, 2.7, 0.06), W, x + dx, y + 2, 7.79)); l.push(piece(BOX(2.14, 0.14, 0.06), W, x, y + 3.35, 7.79), piece(BOX(2.14, 0.14, 0.06), W, x, y + 0.65, 7.79)); }
  g.push(piece(CYL(0.75, 0.75, 0.06, 20), '#ffdc90', 57, y + 11.3, 7.82, { r: [Math.PI / 2, 0, 0] }));
  for (const a of [0, Math.PI / 2]) l.push(piece(BOX(1.55, 0.09, 0.06), W, 57, y + 11.3, 7.87, { r: [0, 0, a] }));
  // 二階の床を支える柱と、滑り台の支え
  for (const [x, z, top] of [[56.2, 9.2, 9.9], [59.8, 9.2, 9.9], [59.8, 14.8, 9.9], [56.2, 14.8, 9.9], [58, 17.6, 8.6], [59.2, 20.4, 7.1], [61.6, 22.2, 5.6]]) l.push(piece(BOX(0.24, top - 3, 0.24), '#8a5a34', x, (top + 3) / 2, z));
  for (let i = 0; i < 6; i++) l.push(...bale(56.6 + (i % 3) * 1.3, y + 0.6 + (i > 2 ? 0.75 : 0), 9.4, 0, 0.9));
  // 滑車の梁と綱車
  l.push(piece(BOX(0.25, 0.25, 4.4), '#7a4a2c', 55, 13.6, 9.7), piece(BOX(0.22, 6, 0.22), '#7a4a2c', 53.7, 10.8, 8.1));
  group.add(solid(l), lamps(g));
  const wheel = solid([piece(new THREE.TorusGeometry(0.55, 0.09, 6, 18), '#8a5a34', 0, 0, 0), piece(BOX(1.1, 0.08, 0.08), '#8a5a34'), piece(BOX(0.08, 1.1, 0.08), '#8a5a34')]); wheel.position.set(55.02, 13.3, 11.8); group.add(wheel);
  const rope = solid([piece(CYL(0.025, 0.025, 1, 5), '#d9bd80', 0, -0.5, 0)], false); rope.position.set(55.02, 13, 11.8); group.add(rope);
  anim.push((t, w) => { const m = w.level.movers.find((q) => q.skin === 'pulley'); if (!m) return; rope.scale.y = Math.max(0.2, 13 - (m.py + 2.2)); wheel.rotation.z = m.py * 1.8; });
}
function festival(group, anim) {
  const l = [], g = [], y = 4, GX = 73.5, GZ = 23.5;
  // 大きな赤い納屋。庭の奥から手前(画面の方)を向く
  const bl = [], bg = [], W = '#fff4e2', RED = '#cc3c2c';
  for (let x = -4.2; x <= 4.21; x += 0.6) {
    const door = Math.abs(x) < 1.9, c = Math.round(x / 0.6) % 2 ? RED : '#b83226';
    bl.push(piece(BOX(0.57, door ? 1.3 : 4.4, 0.2), c, x, door ? 3.75 : 2.2, 1.6), piece(BOX(0.57, 4.4, 0.2), '#8a2c22', x, 2.2, -1.6));
  }
  for (const k of [-1, 1]) bl.push(piece(BOX(0.2, 4.4, 3.2), '#a83024', k * 4.4, 2.2, 0), piece(BOX(0.24, 4.4, 0.24), W, k * 4.4, 2.2, 1.66));
  const gable = new THREE.Shape([[-4.5, 0], [4.5, 0], [3.3, 1.8], [0, 3.1], [-3.3, 1.8]].map((p) => new THREE.Vector2(...p)));
  bl.push(piece(new THREE.ExtrudeGeometry(gable, { depth: 3.2, bevelEnabled: false }), RED, 0, 4.4, -1.6));
  for (const [ax, ay, bx, by] of [[-4.8, -0.1, -3.3, 1.95], [-3.3, 1.95, 0, 3.28], [0, 3.28, 3.3, 1.95], [3.3, 1.95, 4.8, -0.1]]) {
    const n = Math.hypot(bx - ax, by - ay) + 0.15, q = Math.atan2(by - ay, bx - ax);
    bl.push(piece(BOX(n, 0.24, 3.9), '#4a4468', (ax + bx) / 2, 4.4 + (ay + by) / 2, 0, { r: [0, 0, q] }), piece(BOX(n, 0.18, 0.12), W, (ax + bx) / 2, 4.3 + (ay + by) / 2, 1.98, { r: [0, 0, q] }));
  }
  // 開いた大扉の中は灯の色。干し草の影が見える
  bg.push(piece(BOX(3.7, 3, 0.06), '#d8842c', 0, 1.5, -0.4));
  for (const [x, h] of [[-1.3, 0], [-0.4, 0], [-0.9, 0.7], [1.3, 0]]) bl.push(...bale(x, h, 0.3, 0, 0.9));
  bl.push(piece(BOX(3.7, 0.16, 0.4), '#6a4228', 0, 2.3, 0.4));
  for (const k of [-1, 1]) {
    bl.push(piece(BOX(1.5, 3.1, 0.14), '#a82c22', k * 2.75, 1.55, 1.82), piece(BOX(1.6, 0.14, 0.06), W, k * 2.75, 3.05, 1.92), piece(BOX(1.6, 0.14, 0.06), W, k * 2.75, 0.15, 1.92));
    for (const a of [-1, 1]) bl.push(piece(BOX(0.13, 3.2, 0.06), W, k * 2.75, 1.6, 1.92, { r: [0, 0, a * 0.46] }));
  }
  bl.push(piece(BOX(3.9, 0.18, 0.12), W, 0, 3.08, 1.75));
  bg.push(piece(BOX(1.2, 1.1, 0.06), '#ffd070', 0, 5.3, 1.7), piece(BALL(0.22, 1), '#ffd680', -1.95, 3.5, 2.05), piece(BALL(0.22, 1), '#ffd680', 1.95, 3.5, 2.05));
  bl.push(piece(BOX(0.1, 1.2, 0.06), W, 0, 5.3, 1.76), piece(BOX(1.45, 0.14, 0.1), W, 0, 4.7, 1.76), piece(BOX(1.45, 0.14, 0.1), W, 0, 5.92, 1.76));
  // 屋根の軒の豆電球
  for (let i = 0; i <= 26; i++) { const x = -4.4 + i * 8.8 / 26; bg.push(piece(BALL(0.1, 0), i % 2 ? '#ffe08a' : '#ff8a5c', x, 4.28 - Math.abs(Math.sin(i * 0.8)) * 0.22, 1.95)); }
  const bx = 67.9, bz = 17.9, by = 3.4;
  for (const q of bl) { q.rotateY(Math.PI / 4); q.translate(bx, by, bz); l.push(q); }
  for (const q of bg) { q.rotateY(Math.PI / 4); q.translate(bx, by, bz); g.push(q); }
  // ちょうちんの綱。納屋の軒から庭の柱へ
  const string = (a, b, sag, n) => {
    for (let k = 0; k <= n; k++) { const f = k / n, x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, h = a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * sag; g.push(piece(BALL(0.17, 1), ['#ffb347', '#ff6a4c', '#ffe08a'][k % 3], x, h, z, { s: [1, 1.25, 1] })); l.push(piece(CYL(0.07, 0.07, 0.07, 5), '#4a3020', x, h + 0.22, z)); }
  };
  const P = [[77, 7.3, 19.6], [78.6, 7, 27], [63.6, 7.2, 27.6]];
  for (const [x, h, z] of P) l.push(piece(CYL(0.09, 0.12, h - 2.6, 6), '#6a4630', x, (h + 2.6) / 2, z));
  string([71.6, 7.6, 15.4], P[0], 0.7, 11); string(P[0], P[1], 0.8, 10); string([64.4, 7.6, 22.4], P[2], 0.6, 7);
  // 長い食卓。白い布にパンと果物とパイとろうそく
  const tl = [], tg = [];
  tl.push(piece(BOX(4.6, 0.1, 1.05), '#fff0d8', 0, 0.62, 0), piece(BOX(4.6, 0.26, 0.04), '#d5503c', 0, 0.47, 0.53), piece(BOX(4.7, 0.12, 0.3), '#8a5a34', 0, 0.34, 0.85), piece(BOX(4.7, 0.12, 0.3), '#8a5a34', 0, 0.34, -0.85));
  for (const x of [-2.1, 2.1]) tl.push(piece(BOX(0.14, 0.6, 0.8), '#8a5a34', x, 0.3, 0));
  for (let i = 0; i < 11; i++) {
    const x = -2.05 + i * 0.41, z = (i % 2 ? 0.2 : -0.18);
    if (i % 4 === 0) tl.push(piece(BALL(0.2, 1), '#d89446', x, 0.77, z, { s: [1.3, 0.7, 0.9] }));
    else if (i % 4 === 1) tl.push(piece(CYL(0.22, 0.17, 0.12, 10), '#b86a2c', x, 0.73, z), piece(CYL(0.18, 0.18, 0.04, 10), '#e8b055', x, 0.8, z));
    else if (i % 4 === 2) for (let k = 0; k < 3; k++) tl.push(piece(BALL(0.1, 0), k ? '#e0382c' : '#f4c430', x + Math.cos(k * 2.1) * 0.11, 0.76, z + Math.sin(k * 2.1) * 0.11));
    else { tl.push(piece(CYL(0.035, 0.035, 0.3, 5), '#fff8e8', x, 0.82, z)); tg.push(piece(BALL(0.075, 0), '#ffd060', x, 1.04, z, { s: [0.8, 1.4, 0.8] })); }
  }
  for (const q of tl) { q.rotateY(Math.PI / 4); q.translate(71.5, y - 0.1, 21); l.push(q); }
  for (const q of tg) { q.rotateY(Math.PI / 4); q.translate(71.5, y - 0.1, 21); g.push(q); }
  // かぼちゃ。いくつかは顔の明かりではなく、中に灯を入れた丸いもの
  for (const [x, z, s] of [[69, 24.9, 1.2], [69.7, 25.8, 0.8], [76.4, 21, 1.4], [76.8, 22.2, 0.8], [66.6, 22.4, 1.1], [66.2, 23.8, 0.7], [75.6, 26.4, 1.1], [74.6, 19.4, 1], [63.6, 22, 1.3]]) {
    const b = x > 66 && x < 76 && z > 20 && z < 27 ? y : Math.max(gy(x, z), y - 0.5);
    for (let i = 0; i < 6; i++) l.push(piece(BALL(0.26 * s, 1), '#f08a24', x + Math.cos(i) * 0.15 * s, b + 0.25 * s, z + Math.sin(i) * 0.15 * s, { s: [0.9, 1, 0.9] }));
    l.push(piece(CYL(0.04, 0.06, 0.2, 5), '#5a7a30', x, b + 0.58 * s, z));
  }
  for (const [x, z] of [[79, 13], [82, 36]]) { house(l, x, gy(x, z), z, 2, 1.5, 2, '#d9c09a', '#7a4a6a'); g.push(piece(BOX(0.05, 0.5, 0.5), '#ffd070', x + 1.02, gy(x, z) + 0.8, z + 0.5)); }
  group.add(solid(l), lamps(g));
  // 光の輪と、そのまわりで踊る人と動物
  const ring = document.createElement('canvas'); ring.width = ring.height = 256;
  const cg = ring.getContext('2d'), q = cg.createRadialGradient(128, 128, 0, 128, 128, 128);
  q.addColorStop(0, 'rgba(255,190,90,0.55)'); q.addColorStop(0.6, 'rgba(255,160,70,0.32)'); q.addColorStop(1, 'rgba(255,140,60,0)'); cg.fillStyle = q; cg.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(ring); tex.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(72.6, y + 0.05, 23); glow.userData.fx = true; group.add(glow);
  const warm = [new THREE.PointLight('#ffaa50', 0, 18, 1.6), new THREE.PointLight('#ff9a48', 0, 14, 1.6)];
  warm[0].position.set(73.5, 7.2, 23); warm[1].position.set(69.6, 7, 20); group.add(...warm);
  anim.push((t) => { const n = smooth(25.5, 30, S.k || 0); glow.material.opacity = n * (0.9 + Math.sin(t * 7) * 0.05); warm[0].intensity = n * 16; warm[1].intensity = n * 20; });
  const dancers = [
    ['#d86a7a', '#5a4a3a', '#e6c25c', [], 70.8, 24.6], ['#f0d8e0', '#8a4a6a', '#c86a8a', [], 70.2, 22.9], ['#5a86c0', '#3a3a4a', '#4a6a3a', [], 75.6, 23], ['#8a9a40', '#4a3a2a', '#b84a30', [], 74.9, 21.3],
    ['#b9483a', '#3a4a6a', '#3a2a2a', [piece(BOX(0.34, 0.34, 0.16), '#2a2a3a', 0, 0.72, 0.33), ...[-0.2, 0.2].map((x) => piece(BOX(0.08, 0.4, 0.2), '#e8d8b0', x, 0.72, 0.33))], 68.4, 23.6],
    ['#3f7a5a', '#5a3a2a', '#e6c25c', [piece(BALL(0.16, 1), '#a85a24', 0.12, 0.92, 0.3, { s: [0.8, 1.2, 0.5], r: [0, 0, -0.9] }), piece(BOX(0.5, 0.05, 0.05), '#4a2a14', -0.12, 1.02, 0.34, { r: [0, 0, -0.35] })], 68.8, 22],
    ['#e0a030', '#4a3a5a', '#7a3a2a', [piece(CYL(0.3, 0.3, 0.3, 14), '#d5503c', 0, 0.62, 0.42), piece(CYL(0.28, 0.28, 0.02, 14), '#fff2d8', 0, 0.78, 0.42)], 75.7, 24.6],
  ];
  dancers.forEach(([a, b, h, ex, x, z], i) => {
    const p = person(a, b, h, ex); p.position.set(x, y, z); p.scale.setScalar(1.05); group.add(p);
    const base = Math.atan2(GX - x, GZ - z) + (i < 4 ? 0 : 0.3);
    anim.push((t) => { p.position.y = y + Math.abs(Math.sin(t * 3.2 + i)) * (i < 4 ? 0.3 : 0.08); p.rotation.z = Math.sin(t * 3.2 + i) * 0.14; p.rotation.y = base + (i < 4 ? Math.sin(t * 1.6 + i) * 1.1 : 0); });
  });
  // 羊と犬とめんどりも輪に入る。手前の列は背の低い子だけ
  const [wool, face, eyes, ears] = sheepParts();
  [[72.2, 26, 0.85], [74.4, 25.9, 0.7], [70.6, 26.2, 0.75]].forEach(([x, z, s], i) => {
    const sh = new THREE.Group(); for (const geo of [wool, face, eyes, ears]) { const m = new THREE.Mesh(geo, paintMat); m.castShadow = true; sh.add(m); }
    sh.position.set(x, y, z); sh.scale.setScalar(s); sh.rotation.y = Math.atan2(GX - x, GZ - z); group.add(sh);
    anim.push((t) => { sh.position.y = y + Math.abs(Math.sin(t * 4 + i * 2)) * 0.16; sh.rotation.z = Math.sin(t * 4 + i * 2) * 0.1; });
  });
  group.add(cow(65.2, gy(65.2, 25.8), 25.8, 1.9, anim, 1.3), hen(75.4, y, 25.6, -2.4, anim, 0.4, '#f2efe6'), hen(69.5, y, 21.4, 0.8, anim, 1.9));
  // 納屋の上の空の星。画面の上のほうに置き、近い物には隠れる
  const r = rng(51), pts = [];
  for (let i = 0; i < 110; i++) pts.push(piece(BALL(0.07 + r() * r() * 0.14, 0), ['#ffffff', '#ffe9b0', '#cfe0ff'][i % 3], (r() - 0.5) * 36, 1.5 + r() * 14, r() * -4));
  S.stars = new THREE.Mesh(mergeGeometries(pts), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  S.stars.userData.fx = true; S.stars.visible = false; S.stars.frustumCulled = false; group.add(S.stars);
}

// ── 場所ごとの床と縁 ─────────────────
// 床に重ねる薄い絵。ふちは不ぞろいに透ける
function decal(w, d, paint, seed, wob = 0.1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.max(64, Math.round(256 * d / w));
  const g = c.getContext('2d'), r = rng(seed), W = c.width, H = c.height;
  g.beginPath();
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, k = 1 - r() * wob * 2; g[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * W / 2 * k, H / 2 + Math.sin(a) * H / 2 * k); }
  g.closePath(); g.save(); g.clip(); paint(g, W, H, r); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.85 })); m.receiveShadow = true;
  return m;
}
const swirl = (g, W, H, r) => {
  g.fillStyle = '#e6bf5e'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) { const q = Math.sqrt(r()) * 0.56, a = r() * 6.28; g.strokeStyle = ['#fbe59a', '#b47f2c', '#f3cf6e', '#fff2bc'][i % 4]; g.lineWidth = 2 + r() * 2; g.beginPath(); g.ellipse(W / 2, H / 2, W * q, H * q, 0, a, a + 0.25 + r() * 0.4); g.stroke(); }
};
const milkSpill = (g, W, H) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(W * 0.4, H * 0.4, W * 0.18, H * 0.1, 0.4, 0, 7); g.fill(); };
// 上の縁のまわりに点を置く。open は道の出入り口で、空けておく
function rim(x0, z0, x1, z1, step, open, put) {
  for (const [ax, az, bx, bz, ox, oz] of [[x0, z0, x1, z0, 0, -1], [x1, z0, x1, z1, 1, 0], [x1, z1, x0, z1, 0, 1], [x0, z1, x0, z0, -1, 0]]) {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / step);
    for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f; if (!open(x, z)) put(x, z, ox, oz); }
  }
}
function floors(group) {
  const r = rng(83), l = [];
  // 鶏小屋の庭。草のこぶと、こぼれたわらと羽で縁を崩す
  const exit = (x, z) => x > 4.5 && z > 0.8 && z < 3.7;
  rim(0, 0, 5, 5, 0.4, exit, (x, z, ox, oz) => {
    const s = 0.2 + r() * 0.2;
    l.push(piece(BALL(s, 0), ['#7fae40', '#98c04e', '#6a9a38'][Math.floor(r() * 3)], x + ox * (s * 0.7), 13.9 - r() * 0.2, z + oz * (s * 0.7), { s: [1, 0.75, 1], r: [r(), r(), 0] }));
    for (let k = 0; k < 3; k++) l.push(piece(CONE(0.04, 0.3 + r() * 0.25, 3), k ? '#8ab846' : '#e8c662', x + ox * (0.22 + r() * 0.2) + (r() - 0.5) * 0.25, 14.12, z + oz * (0.22 + r() * 0.2) + (r() - 0.5) * 0.25, { r: [(r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9] }));
  });
  for (let i = 0; i < 46; i++) l.push(piece(BALL(0.09, 0), i % 5 ? '#ffffff' : '#d8894a', 0.3 + r() * 4.4, 14.02, 0.3 + r() * 4.4, { s: [1.5, 0.08, 0.45], r: [0, r() * 3, 0] }));
  for (const [x, z] of [[0.7, 4.3], [4.3, 4.5], [0.6, 0.6]]) for (let k = 0; k < 14; k++) l.push(piece(BOX(0.45, 0.035, 0.04), k % 2 ? '#f6d884' : '#c8963a', x + (r() - 0.5) * 0.5, 14.03 + r() * 0.08, z + (r() - 0.5) * 0.5, { r: [(r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4] }));
  // 牛小屋の石畳。角の丸い石の縁と、こぼれたミルク
  const gate = (x, z) => (z < 7.1 && x > 12 && x < 15.7) || (z > 12.9 && x > 13.7 && x < 16.3);
  rim(11, 7, 18, 13, 0.5, gate, (x, z, ox, oz) => {
    for (let k = 0; k < 2; k++) l.push(piece(BALL(0.23 + r() * 0.1, 0), ['#cfc8b8', '#a8a498', '#8e8a82', '#ddd6c6'][Math.floor(r() * 4)], x + ox * (0.14 + k * 0.1) + (r() - 0.5) * 0.15, 10.88 - k * 0.38, z + oz * (0.14 + k * 0.1) + (r() - 0.5) * 0.15, { s: [1.1, 0.7, 1.1], r: [r(), r() * 3, 0] }));
  });
  for (const [x, z, w, d] of [[15.3, 8, 2.2, 1.4], [13.9, 10.2, 1.3, 1], [16.6, 11.9, 1.1, 0.7], [12.2, 8.4, 0.6, 0.5]]) { const m = decal(w, d, milkSpill, Math.round(x * 31), 0.28); m.position.set(x, 11.014, z); m.material.roughness = 0.2; group.add(m); }
  l.push(piece(CYL(0.24, 0.27, 0.55, 10), '#cdd5dd', 16.2, 11.2, 7.7, { r: [0, 0, 1.5] }), piece(CYL(0.13, 0.2, 0.2, 10), '#aab2bc', 15.82, 11.18, 7.7, { r: [0, 0, 1.5] }));
  // わら山。上は渦を巻くわら、まわりは丸い束の山
  const top = decal(7, 6, swirl, 7, 0.04); top.position.set(37.5, 7.612, 12); group.add(top);
  const slope = decal(4.1, 8.3, swirl, 9, 0.02); slope.position.set(38, 6.82, 19); slope.rotation.x = Math.atan2(1.59, 8); group.add(slope);
  const mound = (x, z, y, rad) => {
    const b = gy(x, z) - 0.2, h = Math.max(0.5, y - b);
    l.push(piece(new THREE.SphereGeometry(rad, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), ['#e8c25a', '#d9ae48', '#f0cf70'][Math.floor(r() * 3)], x, b, z, { s: [1, h / rad, 1] }));
    for (let k = 0; k < 8; k++) { const a = r() * 6.28, e = 0.2 + r() * 1.1, q = Math.cos(e) * rad; l.push(piece(BOX(0.42, 0.035, 0.035), k % 2 ? '#fbe9a0' : '#a9772c', x + Math.cos(a) * q, b + Math.sin(e) * h + 0.03, z + Math.sin(a) * q, { r: [0, -a + r(), -e * 0.6] })); }
  };
  rim(34.2, 9.2, 40.8, 14.8, 1.25, (x, z) => (z > 14 && x > 35 && x < 41) || (x > 40 && z > 10 && z < 13.6), (x, z, ox, oz) => mound(x + ox * 0.5, z + oz * 0.5, 7.42, 1.05 + r() * 0.4));
  for (let z = 15.6; z < 23; z += 1.25) for (const x of [35.35, 40.65]) mound(x, z, 7.6 - (z - 15) * 0.2 - 0.2, 0.8 + r() * 0.3);
  // 納屋の前の板の間。樽と木箱と干し草で角を崩す
  const way = (x, z) => (x > 53 && z > 10 && z < 14) || (x < 46 && z > 9.5 && z < 14.5);
  rim(45, 8, 54, 16, 1.1, way, (x, z, ox, oz) => {
    const px = x + ox * 0.45, pz = z + oz * 0.45, k = r();
    if (k < 0.35) l.push(piece(CYL(0.34, 0.34, 0.8, 10), '#9a5a30', px, 3.95, pz), piece(CYL(0.36, 0.36, 0.08, 10), '#4a3830', px, 4.18, pz), piece(CYL(0.36, 0.36, 0.08, 10), '#4a3830', px, 3.72, pz));
    else if (k < 0.65) l.push(piece(BOX(0.7, 0.6, 0.7), '#c08a4c', px, 3.82, pz, { r: [0, r(), 0] }), piece(BOX(0.74, 0.08, 0.74), '#8a5a34', px, 4.1, pz, { r: [0, 0.4, 0] }));
    else l.push(...bale(px, 3.4, pz, r() * 3, 0.9));
  });
  group.add(solid(l, false));
}
function faraway(group) {
  const l = [], r = rng(41);
  // 奥の丘を三段。画面の外まで続ける
  [['#8fae58', 0, 7], ['#7d9c74', 12, 11], ['#8a94b4', 26, 16]].forEach(([c, off, h], k) => {
    for (let i = 0; i < 16; i++) {
      const s = i / 15, x = -38 - off + s * 130 + r() * 4, z = 56 - off * 0.3 - s * 100 + r() * 3;
      const px = x - 6 + k, pz = z - 26 + k;
      if (near(px, pz, 1).d < 9) continue;
      l.push(piece(BALL(1, 2), c, px, -3 + off * 0.12, pz, { s: [8 + r() * 5, h + r() * 3, 8 + r() * 5] }));
    }
  });
  group.add(solid(l, false));
  const t = [];
  for (let i = 0; i < 170; i++) { const x = -30 + r() * 120, z = -30 + r() * 90, n = near(x, z, 1); if (n.d < 6 || (x > 64 && x < 78 && z > 9 && z < 17) || (x > -4 && x < 10 && z > 6 && z < 13) || (!meadow(x, z) && !barnyard(x, z) && n.d < 12) || (x > 57 && x < 80 && z > 4 && z < 22)) continue; tree(t, x, z, 0.6 + r() * 0.7, ['#5d9440', '#76a83e', '#4c8048'][i % 3]); }
  house(t, -8, gy(-8, 14), 14, 2, 1.5, 2.4, '#efe0bc', '#4a6a8a'); house(t, 50, gy(50, -6), -6, 2.4, 1.7, 2, '#efe0bc', '#b8452f'); house(t, 24, gy(24, 2), 2, 2, 1.5, 2, '#efe0bc', '#b8452f');
  t.push(piece(CYL(0.7, 1.1, 5, 10), '#efe4cc', 30, gy(30, -4) + 2.5, -4), piece(CONE(0.9, 1.1, 10), '#a8483a', 30, gy(30, -4) + 5.5, -4));
  for (let i = 0; i < 4; i++) t.push(piece(BOX(0.45, 3, 0.08), '#fff8e8', 30 + Math.sin(i * 1.57) * 1.5, gy(30, -4) + 4.4 + Math.cos(i * 1.57) * 1.5, -2.9, { r: [0, 0, -i * 1.57] }));
  group.add(solid(t, false));
}
// 雨・虹・星は玉について動く
function weather(group, anim) {
  const follow = new THREE.Group(); group.add(follow);
  const n = 420, r = rng(3), p = new Float32Array(n * 6), seed = Array.from({ length: n }, () => [r() * 22 - 11, r() * 12, r() * 22 - 11]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: lin('#dfeaff'), transparent: true, opacity: 0, depthWrite: false })); rain.frustumCulled = false; rain.userData.fx = true; follow.add(rain);
  const bow = [];
  ['#ff5a5a', '#ff9a3c', '#ffe14a', '#6fd36a', '#4ab8ee', '#5a72e0', '#9a62d0'].forEach((c, i) => bow.push(piece(new THREE.TorusGeometry(8.4 - i * 0.26, 0.135, 4, 64, Math.PI), c, 0, 0, 0)));
  const rainbow = new THREE.Mesh(mergeGeometries(bow), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  rainbow.userData.fx = true; rainbow.position.set(-4.5, -1.6, -4.5); rainbow.rotation.y = Math.PI / 4; follow.add(rainbow);
  const starG = []; for (let i = 0; i < 90; i++) starG.push(piece(BALL(0.035 + r() * 0.04, 0), ['#ffffff', '#ffe9b0', '#cfe0ff'][i % 3], r() * 30 - 15, 4 + r() * 5, r() * 30 - 15));
  const stars = new THREE.Mesh(mergeGeometries(starG), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false })); stars.userData.fx = true; follow.add(stars);
  const shots = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.005, 3.2, 5), new THREE.MeshBasicMaterial({ color: lin('#fff2c0'), transparent: true, opacity: 0, depthWrite: false, fog: false })); m.userData.fx = true; follow.add(m); return m; });
  const dir = new THREE.Vector3(-1, -0.45, 1).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  anim.push((t, w) => {
    const b = w.ball, k = S.k || 0; follow.position.set(b.x, b.y, b.z);
    const wet = smooth(10.6, 11.8, k) * smooth(15.4, 14, k);
    rain.material.opacity = wet * 0.7; rain.visible = wet > 0.01;
    if (rain.visible) { seed.forEach(([x, y, z], i) => { const h = ((y - t * 13) % 12 + 12) % 12 - 3; p.set([x, h, z, x + 0.05, h + 0.55, z], i * 6); }); rg.attributes.position.needsUpdate = true; }
    rainbow.material.opacity = smooth(14.2, 15.6, k) * smooth(21.5, 19, k) * 0.6; rainbow.visible = rainbow.material.opacity > 0.01;
    const night = Math.max(smooth(26, 30, k), w.done ? 1 : 0);
    stars.material.opacity = night * 0.9; stars.visible = night > 0.01;
    shots.forEach((m, i) => {
      const f = (t * (w.done ? 0.9 : 0.34) + i * 0.37) % 1; m.visible = night > 0.3 && f < 0.45;
      if (!m.visible) return;
      m.position.set(-1 + i * 2.5, 5.5 - i * 0.7, -5 + i * 1.6).addScaledVector(dir, f * 14); m.quaternion.copy(q); m.material.opacity = Math.sin((f / 0.45) * Math.PI) * night;
    });
  });
}

// ── 乗り物と仕掛け ───────────────────
function trailer(m, kit) {
  const o = new THREE.Group(), l = [];
  l.push(piece(BOX(2.1, 0.16, 2.1), '#b5824a', 0, -0.08, 0));
  for (const x of [-0.99, 0.99]) l.push(piece(BOX(0.12, 0.44, 2.1), '#9a6434', x, 0.18, 0), piece(BOX(0.16, 0.08, 2.16), '#c99358', x, 0.44, 0));
  for (const x of [-1.12, 1.12]) l.push(piece(CYL(0.42, 0.42, 0.2, 14), '#3a3034', x, -0.45, -0.1, { r: [0, 0, Math.PI / 2] }), piece(CYL(0.17, 0.17, 0.24, 8), '#f0e4c8', x, -0.45, -0.1, { r: [0, 0, Math.PI / 2] }));
  l.push(...bale(-0.55, 0, -1.5, 0, 0.55), piece(BOX(0.12, 0.1, 1.2), '#5a4a44', 0, -0.2, 1.6));
  o.add(solid(l));
  const tr = new THREE.Group(), T = '#2f9aa8', t = [piece(BOX(0.9, 0.55, 1.5), T, 0, 0.55, 0.35), piece(BOX(0.82, 0.12, 1.2), '#f4ecd8', 0, 0.86, 0.5), piece(BOX(1.05, 0.14, 0.9), T, 0, 0.35, -0.6), piece(BOX(0.6, 0.45, 0.1), '#e8dcc0', 0, 0.55, 1.12), piece(CYL(0.06, 0.06, 0.55, 8), '#4a4448', 0.25, 1.15, 0.8), piece(BOX(0.45, 0.1, 0.4), '#d98a3c', 0, 0.75, -0.65)];
  for (const x of [-0.18, 0.18]) t.push(piece(BALL(0.09, 1), '#fff6c0', x, 0.66, 1.18));
  for (const x of [-0.68, 0.68]) t.push(piece(CYL(0.62, 0.62, 0.3, 18), '#383034', x, 0.45, -0.55, { r: [0, 0, Math.PI / 2] }), piece(CYL(0.28, 0.28, 0.34, 10), '#f4ecd8', x, 0.45, -0.55, { r: [0, 0, Math.PI / 2] }), piece(BOX(0.34, 0.1, 0.9), '#f4ecd8', x, 1.14, -0.55), piece(CYL(0.34, 0.34, 0.22, 14), '#383034', x * 0.85, 0.28, 0.85, { r: [0, 0, Math.PI / 2] }), piece(CYL(0.13, 0.13, 0.26, 8), '#f4ecd8', x * 0.85, 0.28, 0.85, { r: [0, 0, Math.PI / 2] }));
  tr.add(solid(t));
  const farmer = person('#e8823c', '#4a5a7a', '#e6c25c'); farmer.scale.setScalar(0.85); farmer.position.set(0, 0.5, -0.55); tr.add(farmer);
  const puffs = [0, 1, 2, 3].map(() => { const p = solid([piece(BALL(0.16, 1), '#f4f0ea')], false); tr.add(p); return p; });
  const root = new THREE.Group(); root.add(o, tr);
  kit.anim.push((time) => {
    o.position.set(m.px, m.py, m.pz); const s = m.s || 0, off = smooth(0.6, 1, s);
    const x = m.px - off * 5.6, z = m.pz + 2.75 - off * 0.2;
    tr.position.set(x, m.py - 0.62 - off * 0.1, z); tr.rotation.y = -Math.sin(off * Math.PI) * 0.6; tr.rotation.x = s > 0 && s < 1 ? 0.14 * (1 - off) : 0;
    farmer.rotation.z = Math.sin(time * 4) * 0.06;
    puffs.forEach((p, i) => { const f = (time * 1.4 + i / 4) % 1; p.position.set(0.25 + f * 0.2, 1.5 + f * 1.2, 0.8 - f * 0.9); p.scale.setScalar((0.3 + f) * (1 - f) * 2.2); });
  });
  return root;
}
function pulley(m, kit) {
  const o = new THREE.Group(), l = [piece(BOX(2.1, 0.16, 2.1), '#b5824a', 0, -0.08, 0), piece(BOX(2.2, 0.1, 0.14), '#8a5a34', 0, 2.2, 0)];
  for (const x of [-0.98, 0.98]) for (const z of [-0.98, 0.98]) l.push(piece(BOX(0.12, x < 0 ? 2.3 : 0.6, 0.12), '#8a5a34', x, x < 0 ? 1.1 : 0.25, z));
  for (const z of [-0.98, 0.98]) l.push(piece(BOX(2.1, 0.1, 0.1), '#c99358', 0, 0.5, z));
  o.add(solid(l));
  kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
  return o;
}
function milkcan(m, kit) {
  const o = solid([piece(CYL(0.27, 0.3, 0.55, 14), '#cdd5dd', 0, 0.28, 0), piece(CYL(0.15, 0.27, 0.14, 14), '#c0c8d2', 0, 0.62, 0), piece(CYL(0.17, 0.17, 0.12, 14), '#d8e0e8', 0, 0.73, 0), piece(CYL(0.31, 0.31, 0.06, 14), '#8d97a4', 0, 0.12, 0), piece(CYL(0.29, 0.29, 0.05, 14), '#8d97a4', 0, 0.48, 0)]);
  o.position.set(m.x, m.y, m.z);
  kit.anim.push((t, w) => { const a = w.t - (m.hit ?? -9), k = a >= 0 && a < 0.8 ? Math.sin(a * 24) * (0.8 - a) * 0.3 : 0; o.rotation.set(k, 0, k * 0.7); });
  return o;
}
function board(m, kit) {
  const o = new THREE.Group(), y = 0.02;
  o.add(solid([piece(CYL(0.82, 0.82, 0.04, 24), '#a9702f', 0, y, 0), piece(CYL(0.66, 0.66, 0.05, 24), '#f4d77a', 0, y + 0.01, 0), piece(BOX(0.7, 0.03, 0.14), '#d5503c', 0, y + 0.05, 0), piece(BOX(0.14, 0.03, 0.34), '#d5503c', 0.3, y + 0.05, 0, { r: [0, 0.7, 0] })], false));
  const arm = new THREE.Group(); arm.add(solid([piece(BOX(0.22, 1.5, 0.22), '#8a5a34', 0, 0.75, 0), piece(BOX(0.3, 0.7, 1.3), '#b5824a', 0, 1.55, 0)])); arm.position.set(-1.05, -0.1, 0); o.add(arm);
  o.position.set(m.x, m.y, m.z);
  kit.anim.push((t, w) => { const a = w.t - (m.hit ?? -9); arm.rotation.z = a >= 0 && a < 1.3 ? (a < 0.35 ? 0.7 * (a / 0.35) : a < 0.55 ? 0.7 - 2.1 * ((a - 0.35) / 0.2) : -1.4 * (1 - (a - 0.55) / 0.75)) : 0; });
  return o;
}
function fences(rails) {
  const wood = [], stone = [], r = rng(13);
  for (const q of rails) {
    const [cx, cy, cz] = q.c, [ux, uy, uz] = q.u, e = q.e[0] - 0.06, h = q.e[1], len = e * 2, yaw = Math.atan2(-uz, ux), tilt = Math.atan2(uy, Math.hypot(ux, uz)), base = cy - h;
    const at = (f, up) => [cx + ux * e * f, base + uy * e * f + up, cz + uz * e * f];
    if (cx > 65 || (cx > 10.5 && cx < 18.5 && cz > 6.5 && cz < 13.5)) {
      const n = Math.max(1, Math.round(len / 0.45));
      for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const [x, y, z] = at(((i + 0.5 + (k ? 0.3 : 0)) / n) * 2 - 1, 0.12 + k * 0.24); if (i === n - 1 && k) continue; stone.push(piece(BALL(0.24, 0), ['#b8b0a0', '#9a9488', '#cac2b0'][Math.floor(r() * 3)], x, y, z, { s: [1, 0.62, 0.7], r: [r(), yaw, r()] })); }
      continue;
    }
    const straw = cx > 33.5 && cx < 41.5 && cz > 8 && cz < 23.5;
    if (straw) {
      const n = Math.max(1, Math.round(len / 1.1));
      for (let i = 0; i < n; i++) { const p = at(((i + 0.5) / n) * 2 - 1, 0.2); wood.push(piece(BOX(len / n - 0.08, 0.42, 0.34), '#e3b955', ...p, { r: [0, yaw, tilt] })); wood.push(piece(BOX(0.07, 0.45, 0.37), '#a9702f', ...p, { r: [0, yaw, tilt] })); }
      continue;
    }
    const n = Math.max(1, Math.round(len / 1.15)), col = cx > 44 ? '#f2ead8' : '#b8834e';
    for (let i = 0; i <= n; i++) { const p = at((i / n) * 2 - 1, h - 0.05); wood.push(piece(BOX(0.13, h * 2 + 0.2, 0.13), col, ...p, { r: [0, yaw, 0] })); }
    for (const up of h > 0.3 ? [0.3, 0.68] : [0.2, 0.38]) wood.push(piece(BOX(len, 0.09, 0.07), col, ...at(0, up), { r: [0, yaw, tilt] }));
  }
  const g = new THREE.Group(); g.add(solid(wood)); if (stone.length) g.add(solid(stone)); return g;
}

// ── 床の材質 ─────────────────────────
function floorTex(kind) {
  return canvasTex(512, (g, s) => {
    const r = rng(kind.length * 77 + kind.charCodeAt(0));
    const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
    const strokes = (n, cols, len, wid, ang = null) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, a = ang === null ? r() * 3.14 : ang + (r() - 0.5) * 0.4, l = len * (0.5 + r()); g.strokeStyle = cols[i % cols.length]; g.lineWidth = wid; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
    const dots = (n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(r() * s, r() * s, a + r() * b, 0, 7); g.fill(); } };
    if (kind === 'straw') { fill('#dcb45a'); strokes(2600, ['#f6d884', '#b9852f', '#ecc865', '#fbe9a8'], 36, 3.2); }
    else if (kind === 'yard') { fill('#a87a4a'); dots(1100, ['#8e6238', '#c09460', '#9a6e42'], 2, 7); strokes(380, ['#f0d07a', '#c99a40'], 24, 2.6); for (let i = 0; i < 26; i++) { g.fillStyle = '#fff8ec'; g.beginPath(); g.ellipse(r() * s, r() * s, 13, 3.5, r() * 3, 0, 7); g.fill(); } }
    else if (kind === 'barnfloor') { fill('#5a3426'); for (let i = 0; i < 6; i++) { g.fillStyle = ['#96523a', '#874830', '#a25c40'][i % 3]; g.fillRect(i * s / 6 + 3, 0, s / 6 - 6, s); } strokes(300, ['#f0cc70', '#d8a848'], 26, 2.4); }
    else if (kind === 'plank') { fill('#b98450'); for (let i = 0; i < 8; i++) { g.fillStyle = ['#c49058', '#ad7a46', '#bd874f'][i % 3]; g.fillRect(0, i * s / 8 + 2, s, s / 8 - 4); g.fillStyle = '#6a4426'; const x = r() * s; g.fillRect(x, i * s / 8, 3, s / 8); for (const dx of [-9, 12]) { g.beginPath(); g.arc(x + dx, i * s / 8 + s / 16, 3, 0, 7); g.fill(); } } strokes(500, ['#9a6a3a', '#d6a56c'], 60, 1.4, 0); }
    else if (kind === 'soil') { fill('#b4834f'); for (let i = 0; i < 6; i++) { g.fillStyle = '#8e6036'; g.fillRect(0, i * s / 6, s, s / 16); g.fillStyle = '#cda06a'; g.fillRect(0, i * s / 6 + s / 12, s, s / 30); } dots(900, ['#8a5c34', '#d4ac76', '#a57545'], 1, 4); }
    else if (kind === 'path') { fill('#d2ab74'); dots(1400, ['#b98e58', '#e6c894', '#c49c66'], 1, 5); strokes(90, ['#8ea83c'], 12, 3); }
    else if (kind === 'grass') { fill('#8fbd50'); strokes(2600, ['#a8d060', '#6f9c3c', '#bcd96c'], 15, 2.4, -1.4); dots(60, ['#ffffff', '#ffe070', '#f4b8d0'], 2, 3); }
    else if (kind === 'cobble') { fill('#7a7066'); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { g.fillStyle = ['#c9bfae', '#b6ad9e', '#d6cbb6', '#a9a293'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse((i + (j % 2) * 0.5) * s / 9 + r() * 8, j * s / 9 + r() * 8 + 20, s / 21 + r() * 5, s / 23 + r() * 5, r(), 0, 7); g.fill(); } }
  });
}
const KIND = { main: 'plank', parlor: 'yard', station: 'cobble', sweets: 'soil', fair: 'barnfloor', tower: 'plank', court: 'cobble', straw: 'straw', eggrun: 'straw', furrow: 'soil', meadow: 'grass', lawn: 'grass', slide: 'straw', chute: 'straw', wall: 'plank' };
const white = ['#ffffff', '#ffffff'];

export default {
  ground: -3,
  dust: [0.3, 0.05, '#fff2c8'],
  floor: Object.fromEntries(['main', 'parlor', 'station', 'sweets', 'fair', 'tower', 'court', 'straw', 'wall'].map((k) => [k, white])),
  trim: null, rail: { color: '#b8834e' }, skirt: 1.3, thick: 0.3,
  mat(name) {
    const map = floorTex(KIND[name] || 'plank');
    return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, vertexColors: true, roughness: name === 'slide' ? 0.45 : 0.85 });
  },
  side(name) {
    if (name === 'meadow') return new THREE.MeshStandardMaterial({ color: lin('#c8dc98'), map: floorTex('grass'), roughness: 0.95, side: THREE.DoubleSide });
    if (name === 'station') return new THREE.MeshStandardMaterial({ color: lin('#b0a898'), map: floorTex('cobble'), roughness: 0.9, side: THREE.DoubleSide });
    if (name === 'parlor') return new THREE.MeshStandardMaterial({ color: lin('#8a6844'), map: floorTex('yard'), roughness: 0.95, side: THREE.DoubleSide });
    const c = { court: '#948a7c', furrow: '#96683e', sweets: '#96683e', eggrun: '#c89a48', slide: '#b5763c', straw: '#c89a48' }[name] || '#9a6a42';
    return new THREE.MeshStandardMaterial({ color: lin(c), map: floorTex(name === 'court' ? 'cobble' : 'plank'), roughness: 0.9, side: THREE.DoubleSide });
  },
  paint(s, u, v) {
    const edge = Math.abs(v * 2 - 1), k = s.skin === 'slide' ? (edge > 0.7 ? [1.0, 0.55, 0.42] : [1, 1, 1]) : s.skin === 'meadow' ? (edge > 0.8 ? [0.72, 0.82, 0.6] : [1, 1, 1]) : s.skin === 'furrow' ? (edge > 0.72 ? [0.55, 0.78, 0.4] : [1, 1, 1]) : (edge > 0.75 ? [0.7, 0.55, 0.4] : [1, 1, 1]);
    return new THREE.Color(...k);
  },
  rails: (rails) => fences(rails),
  mover(m, kit) {
    if (m.skin === 'trailer') return trailer(m, kit);
    if (m.skin === 'pulley') return pulley(m, kit);
    if (m.skin === 'milkcan') return milkcan(m, kit);
    if (m.skin === 'board') return board(m, kit);
    return null;
  },
  check(c, i, kit) {
    const o = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: lin('#ffb347'), emissiveIntensity: 0.1 });
    // 道の脇の小さな灯。通ると明かりがともる
    for (const dz of [0.15, c.d - 0.15]) {
      const x = c.x + 0.2, z = c.z + dz, post = solid([piece(CYL(0.035, 0.05, 0.6, 5), '#6a4630', 0, 0.3, 0), piece(CONE(0.17, 0.14, 6), '#b8452f', 0, 0.86, 0)]), lamp = new THREE.Mesh(BALL(0.11, 1), mat);
      post.position.set(x, c.h, z); lamp.position.set(x, c.h + 0.7, z); o.add(post, lamp);
    }
    kit.anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 2.2 : 0.1; });
    return o;
  },
  goal(G2, kit) {
    const o = new THREE.Group(), x = G2.x + G2.w / 2, z = G2.z + G2.d / 2, l = [], g = [];
    l.push(piece(CYL(1.35, 1.35, 0.03, 36), '#e6bd58', 0, 0.015, 0), piece(CYL(1.0, 1.0, 0.035, 36), '#b8452f', 0, 0.018, 0), piece(CYL(0.7, 0.7, 0.04, 36), '#fff2d0', 0, 0.02, 0));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.push(piece(BALL(0.1, 1), i % 2 ? '#ffd070' : '#ff8a5c', Math.cos(a) * 1.3, 0.16, Math.sin(a) * 1.3)); }
    g.push(piece(new THREE.OctahedronGeometry(0.34, 0), '#ffe58a', 0, 2.6, 0, { s: [1, 1.2, 0.4], r: [0, Math.PI / 4, 0] }), piece(new THREE.OctahedronGeometry(0.34, 0), '#ffe58a', 0, 2.6, 0, { s: [1, 1.2, 0.4], r: [0, Math.PI / 4, Math.PI / 4] }));
    const star = lamps(g); o.add(solid(l, false), star); o.position.set(x, G2.h, z);
    kit.anim.push((t) => { star.position.y = Math.sin(t * 2) * 0.12; });
    return o;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#ffd9b8'); q.addColorStop(1, '#b9a0c0'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  // わら山では藁が舞い、ゴールでは納屋の上に花火(既定の音と演出も出す)
  react(e, { burst }) {
    if (e.type === 'strike') burst({ x: 39.5, y: 8, z: 12.5 }, 90, 5.5, ['#f2d27a', '#e0b054', '#fff0b8'], 1.2, 1.8, 2);
    else if (e.type === 'goal') for (const [x, y, z, c] of [[68, 11, 18, '#ffd070'], [76, 12, 17, '#ff8ab0'], [71, 13, 26, '#9ad8ff']]) burst({ x, y, z }, 60, 4.5, [c, '#ffffff'], 1.6, 2.4, 2.4);
    return false;
  },
  build(kit) {
    const { group, anim, lv } = kit;
    S.k = 0; S.i = 0; S.drawn = false; S.fov = 30; S.fin = 0;
    gather(lv); terrain(group); crops(group); tufts(group); faraway(group);
    coop(group, anim); milking(group, anim); sunflowers(group, anim); flock(group, anim); strawHill(group, anim); floors(group); barn(group, anim); festival(group, anim); weather(group, anim);
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, ball, camera, dt } = env, b = w.ball;
    // 道順のどこまで来たか。戻ったときは近い点へ下がる
    const path = ROUTE;
    let best = S.i, bd = 1e9;
    for (let i = Math.max(0, S.i - 3); i < Math.min(path.length - 1, S.i + 4); i++) {
      const [ax, az] = path[i], [bx, bz] = path[i + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
      const f = Math.max(0, Math.min(1, ((b.x - ax) * ex + (b.z - az) * ez) / l2)), d = Math.hypot(b.x - ax - ex * f, b.z - az - ez * f);
      if (d < bd - 0.01) { bd = d; best = i + f; }
    }
    if (bd > 6) { let m = 1e9; path.forEach(([x, z], i) => { const d = Math.hypot(b.x - x, b.z - z); if (d < m) { m = d; best = i; } }); }
    S.i = Math.floor(best); S.k += (best - S.k) * (1 - Math.exp(-1.5 * dt));
    const k = w.done ? 34 : S.k;
    let n = 0; while (n < HOURS.length - 2 && k > HOURS[n + 1].k) n++;
    const P = HOURS[n], Q = HOURS[n + 1], f = smooth(P.k, Q.k, k), mix = (key) => C(P[key]).lerp(C(Q[key]), f), num = (key) => P[key] + (Q[key] - P[key]) * f;
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(...P.at.map((v, i) => v + (Q.at[i] - v) * f));
    fill.color.copy(mix('sky')); fill.groundColor.copy(mix('g')); fill.intensity = num('fill'); rim.color.copy(mix('sky'));
    haze.color.copy(mix('haze')); haze.near = (P.near ?? 16) * (1 - f) + (Q.near ?? 16) * f; haze.far = 70;
    scene.environmentIntensity = num('env');
    glowMat.emissiveIntensity = 0.15 + num('lamp') * 0.7;
    // 荷台では引いて畑の縞を見せ、羊の中では寄る
    const ride = smooth(13.6, 16, b.z) * smooth(29.5, 26, b.z) * smooth(20, 17, b.x), sheep = smooth(29.5, 32, b.x) * smooth(42, 39, b.x) * smooth(20, 24, b.z);
    const want = 30 + ride * 15 - sheep * 11 + (b.fly ? 9 : 0);
    S.fov += (want - S.fov) * (1 - Math.exp(-1.8 * dt));
        // 締めは低く寄って、大きな納屋と空を背にする。縦画面は少し広く撮る
    const goalNow = w.done ? 1 : smooth(62, 69, b.x) * smooth(19, 21.5, b.z);
    S.fin += (goalNow - S.fin) * (1 - Math.exp(-1.6 * dt));
    const F = S.fin, tall = camera.aspect < 0.8;
    const dist = camera.position.length();
    camera.position.set(1, 0.98 - 0.64 * F, 1).setLength(dist);
    camera.fov = S.fov + ((tall ? 34 : 26) - S.fov) * F; camera.updateProjectionMatrix();
    if (F > 0.01) camera.lookAt(-2.5 * F, 2.5 * F, -2.5 * F);
    else if (ride > 0.01) camera.lookAt(-1.2 * ride, -1.2 * ride, 1.2 * ride); else camera.lookAt(0, 0, 0);
    const night = smooth(26, 30, k);
    G.mat.emissiveIntensity = night * 0.1;
    G.mat.color.setRGB(1 - 0.55 * night, 1 - 0.5 * night, 1 - 0.3 * night);
    scene.backgroundIntensity = 1 - 0.85 * night;
    S.stars.visible = night > 0.05; S.stars.material.opacity = night;
    // 星の板は玉の向こう、画面の奥に立てる
    S.stars.position.set(b.x - 17, b.y - 1, b.z - 17); S.stars.rotation.y = Math.PI / 4;
  },
};
