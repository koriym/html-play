// 短い斜めの筆あとで面を作る。影は青と紫、塗り残しの白がのぞく。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -0.6;
const clamp = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => { q = clamp(q); return q * q * (3 - 2 * q); };
const made = {};
const once = (k, f) => (made[k] ||= f());
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ───── 筆
// 同じ向きの短い線の束を 1 つの面にして、継ぎ目なく敷く。座標は 0〜1
const hatch = (g, r, x, y, a, len, w, col, n = 7) => {
  const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2, px = -Math.sin(a) * w * 0.92, py = Math.cos(a) * w * 0.92;
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const q = i - n / 2, s = (r() - 0.5) * len * 0.3, x0 = x + px * q + dx / len * 2 * s, y0 = y + py * q + dy / len * 2 * s;
    g.lineWidth = w * (0.8 + r() * 0.5); g.globalAlpha = 0.6 + r() * 0.35;
    g.beginPath(); g.moveTo(x0 - dx, y0 - dy); g.lineTo(x0 + dx * (0.7 + r() * 0.3), y0 + dy * (0.7 + r() * 0.3)); g.stroke();
  }
  g.globalAlpha = 1;
};
const contour = (g, r, x, y, a, len, w) => {
  const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
  g.strokeStyle = '#2c3f8a'; g.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const o = (r() - 0.5) * w * 4; g.lineWidth = w * (0.4 + r() * 0.5); g.globalAlpha = 0.35 + r() * 0.35;
    g.beginPath(); g.moveTo(x - dx - o * 0.4, y - dy + o); g.quadraticCurveTo(x + o * 2, y - o * 2, x + dx * (0.6 + r() * 0.4) + o, y + dy * (0.6 + r() * 0.4) - o * 0.5); g.stroke();
  }
  g.globalAlpha = 1;
};
const wrap = (x, y, m, f) => { for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) if (Math.abs(x + ox - 0.5) < 0.5 + m && Math.abs(y + oy - 0.5) < 0.5 + m) f(x + ox, y + oy); };
const paintTex = (name, base, cols, { n = 190, len = 0.085, w = 0.013, angle = -0.9, spread = 0.35, lines = 14, size = 1024, seed = name.length * 977 + name.charCodeAt(0), extra } = {}) => once('tex-' + name, () => canvasTex(size, (g, s) => {
  const r = rng(seed);
  g.scale(s, s); g.fillStyle = base; g.fillRect(0, 0, 1, 1);
  for (let i = 0; i < n; i++) {
    const x = r(), y = r(), a = angle + (r() - 0.5) * spread * 0.25, patch = (Math.sin(x * TAU + Math.sin(y * TAU) * 2 + seed) + Math.sin(y * TAU * 2 + x * TAU + seed * 3) + 2) / 4, c = cols[Math.min(cols.length - 1, Math.floor(clamp(patch + (r() - 0.5) * 0.3) * cols.length))], L = len * (0.65 + r() * 0.7), seedK = r() * 4e9;
    wrap(x, y, L + w * 8, (px, py) => hatch(g, rng(seedK >>> 0), px, py, a, L, w, c));
  }
  extra?.(g, r);
  for (let i = 0; i < Math.min(lines, 2); i++) { const x = r(), y = r(), a = (r() < 0.6 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.4, L = 0.08 + r() * 0.14, k = r() * 4e9; wrap(x, y, L, (px, py) => contour(g, rng(k >>> 0), px, py, a, L, 0.006)); }
}));

// 色の組。塗り残しの白は base
const P = {
  table: ['#8a5a30', '#a8743a', '#c8964e', '#6a4a3a'],
  cloth: ['#c3cbe0', '#e6eaf0', '#f7f1e2'],
  earth: ['#8f9a44', '#c89a40', '#dcbc68'],
  quarry: ['#9c4230', '#b4583a', '#c8784a'],
  roof: ['#86343a', '#a2462e', '#bc603c'],
  green: ['#2f5a50', '#4d7f52', '#86a04c'],
  blue: ['#35508c', '#4a6fa8', '#7a9cc4'],
  ochre: ['#b08034', '#d6a348', '#e8c46a'],
  violet: ['#48508a', '#6a68a4', '#9a8ab8'],
  sea: ['#2f5e7c', '#3f7e82', '#6aa090'],
  summit: ['#dfe2ee', '#f4efe0', '#fbf8f0'],
  rock: ['#d8cce0', '#f0e4d8', '#fff4e4'],
};
const BASE = { table: '#b07c42', cloth: '#f8f4ea', earth: '#c8a850', quarry: '#b45a3a', roof: '#9e4432', green: '#5a8450', blue: '#5a7cb0', ochre: '#dcb05a', violet: '#7674a8', sea: '#4a8684', summit: '#fbf6ea', rock: '#f4e8dc' };
const T = {
  table: () => paintTex('table', BASE.table, P.table, { angle: -0.12, len: 0.18, n: 190, lines: 0, extra: (g) => { g.strokeStyle = 'rgba(60,32,24,.6)'; g.lineWidth = 0.007; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i / 4 + 0.05); g.lineTo(1, i / 4 + 0.07); g.stroke(); } } }),
  cloth: () => paintTex('cloth', BASE.cloth, P.cloth, { angle: -1.15, len: 0.1, n: 120, lines: 2 }),
  earth: () => paintTex('earth', BASE.earth, P.earth, { angle: -0.9, n: 210, len: 0.1, w: 0.014, lines: 0 }),
  quarry: () => paintTex('quarry', BASE.quarry, P.quarry, { angle: -0.75, len: 0.14, w: 0.018, n: 150, lines: 0 }),
  roof: () => paintTex('roof', BASE.roof, P.roof, { angle: -1.5, len: 0.12, w: 0.016, n: 150, lines: 0, extra: (g, r) => { g.strokeStyle = 'rgba(60,40,100,.5)'; g.lineWidth = 0.008; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = (i + (j % 2) * 0.5) / 8, y = j / 8 + 0.1; g.beginPath(); g.arc(x, y - 0.03 + r() * 0.01, 0.062, 0.25, Math.PI - 0.25); g.stroke(); } } }),
  rock: () => paintTex('rock', BASE.rock, P.rock, { angle: -1.45, len: 0.22, w: 0.02, n: 90, lines: 0 }),
  ...Object.fromEntries(['green', 'blue', 'ochre', 'violet', 'sea', 'summit'].map((k) => [k, () => paintTex(k, BASE[k], P[k], { angle: { green: -0.9, blue: -0.55, ochre: -1.2, violet: -0.8, sea: -1.0, summit: -0.7 }[k], len: 0.14, w: 0.018, n: 130, lines: 0 })])),
};
const paintMat = (map, extra = {}) => phys({ map, bumpMap: map, bumpScale: 1.6, roughness: 0.82, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.14, ...extra });
const PLANES = ['blue', 'green', 'ochre', 'sea', 'violet', 'ochre', 'blue'];
const FLOOR = { main: 'table', table: 'table', cloth: 'cloth', lawn: 'earth', earth: 'earth', station: 'quarry', slide: 'roof', cloud: 'summit', wall: 'violet' };
const texOf = (name) => (name.startsWith('plane') ? PLANES[+name.slice(5)] : FLOOR[name] || 'table');
const floorMat = (name) => { const k = texOf(name); return once('floor-' + k, () => paintMat(T[k](), { vertexColors: true })); };
const sideMat = (name) => { const k = texOf(name); return once('side-' + k, () => paintMat(T[k](), { color: '#8f86c0', emissiveIntensity: 0.05, side: THREE.DoubleSide })); };

// ───── 形
// 色を頂点に持つ形を 1 つにまとめる
// 布の筆あと。色は頂点が持つので、濃淡だけを置く
T.linen = () => paintTex('linen', '#fdfcf8', ['#d2d2e4', '#ecece8', '#ffffff'], { angle: -1.15, len: 0.13, w: 0.018, n: 230, lines: 0 });
const painted = (k = 'summit') => once('painted-' + k, () => paintMat(T[k](), { vertexColors: true }));
const col = new THREE.Color();
const tint = (geo, hex) => {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new Float32Array(n * 3); col.set(hex);
  for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};
// 高さと向きで色を変える。面ごとの色の変化で丸みを出す
const shadeBy = (geo, f) => {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const m = [0, 1, 2].map((a) => (p.getComponent(i, a) + p.getComponent(i + 1, a) + p.getComponent(i + 2, a)) / 3);
    col.set(f(m[0], m[1], m[2])); for (let j = 0; j < 3; j++) c.set([col.r, col.g, col.b], (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};
const at = (geo, p, rot, s) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(...(s || [1, 1, 1])));
  return geo.applyMatrix4(m);
};
const meshOf = (list, m, cast = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = cast; o.receiveShadow = true; return o; };
// 引き直した青い輪郭。裏側だけを少し大きく描く
const outlineMat = () => once('outline', () => new THREE.MeshBasicMaterial({ color: '#2c3a82', side: THREE.BackSide }));
const outlined = (mesh, k = 1.07) => { const o = new THREE.Mesh(mesh.geometry, outlineMat()); o.scale.setScalar(k); o.position.set(0.012, -0.008, 0.01); mesh.add(o); return mesh; };

// 果物。赤から橙、黄、緑へ面で変わる
const FRUIT = {
  red: ['#7a1c34', '#a8242c', '#c8342a', '#d84a2a', '#e8862e'], apple: ['#8c1f2c', '#c8382a', '#e06a26', '#eeb83a', '#9aa83c'], lemon: ['#b98c1c', '#e8bc24', '#f6d83a', '#fbe86a', '#a8b848'], peach: ['#a83452', '#d45a48', '#ee9050', '#f4c062', '#c8b870'], orange: ['#a8401c', '#d8641c', '#f08a22', '#f6b038', '#c8a030'], pear: ['#6a7a2c', '#9aa436', '#c8c04a', '#e8d066', '#d8883a'] };
const fruit = (kind, R, seed = 1) => {
  const cols = FRUIT[kind], r = rng(seed), phase = r() * TAU;
  const g = new THREE.SphereGeometry(R, 16, 12); if (kind === 'lemon') g.scale(1.25, 0.95, 0.95);
  const o = new THREE.Mesh(shadeBy(g, (x, y, z) => {
    const q = 0.5 + 0.34 * (x * Math.cos(phase) + z * Math.sin(phase)) / R + 0.3 * y / R + (r() - 0.5) * 0.22;
    return cols[Math.min(4, Math.max(0, Math.floor(q * 5)))];
  }), painted());
  o.castShadow = o.receiveShadow = true;
  const stem = new THREE.Mesh(tint(new THREE.CylinderGeometry(R * 0.07, R * 0.09, R * 0.45, 5), '#4a3420'), painted()); stem.position.y = R * 1.05; o.add(stem);
  return outlined(o);
};

const lathe = (pts, hex, seg = 16) => tint(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), hex);
const bottleGeo = () => mergeGeometries([lathe([[0, 0], [0.34, 0], [0.36, 0.1], [0.36, 0.85], [0.26, 1.05], [0.12, 1.2], [0.11, 1.55], [0.15, 1.58], [0, 1.6]], '#3f6a54'), at(lathe([[0.37, 0.3], [0.37, 0.62]], '#e8dcc0'), [0, 0, 0])]);
const pitcherGeo = () => mergeGeometries([
  lathe([[0, 0], [0.3, 0], [0.48, 0.2], [0.5, 0.45], [0.32, 0.7], [0.38, 0.9], [0.3, 0.9], [0, 0.82]], '#e8e4da'),
  at(tint(new THREE.TorusGeometry(0.22, 0.055, 6, 12, Math.PI * 1.3), '#8a9ac4'), [-0.46, 0.55, 0], [0, 0, Math.PI * 0.35]),
  at(lathe([[0.505, 0.38], [0.515, 0.48]], '#4a68a8'), [0, 0, 0]),
]);

function mover(m, kit) {
  const g = new THREE.Group(), r = rng(Math.floor((m.x ?? m.a[0]) * 31 + (m.z ?? m.a[2])));
  const follow = () => kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
  if (m.type === 'bump') {
    const o = outlined(new THREE.Mesh(m.skin === 'bottle' ? bottleGeo() : pitcherGeo(), painted()), 1.05); o.castShadow = true; g.add(o); g.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 26) * Math.exp(-a * 6) * 0.2 : 0; o.rotation.z = k; });
    return g;
  }
  if (m.type === 'slider') {
    if (m.skin === 'lemon' || m.skin === 'peach') {
      const f = fruit(m.skin, m.r, 7 + Math.floor(r() * 90)); f.position.y = m.r; g.add(f);
      kit.anim.push(() => { f.rotation.x = -(m.pz - m.a[2]) / m.r; f.rotation.z = -(m.px - m.a[0]) / m.r; });
    } else if (m.skin === 'cone') {
      const list = [];
      for (let k = 0; k < 5; k++) list.push(at(tint(new THREE.ConeGeometry(0.3 - k * 0.045, 0.22, 7), ['#7a4a2a', '#8c5a30', '#a06c36'][k % 3]), [0, k * 0.11, 0], [0, k * 0.5, 0]));
      const f = outlined(meshOf(list, painted()), 1.08); f.position.y = 0.14; g.add(f); kit.anim.push((t) => { f.rotation.y = t * 2 + (m.s || 0) * 9; });
    } else {
      // 色を置くへら
      const f = meshOf([at(tint(new THREE.BoxGeometry(0.7, 0.05, 0.36), '#c8ccd8'), [0, 0.3, 0], [0, 0, 0.06]), at(tint(new THREE.CylinderGeometry(0.09, 0.11, 0.6, 7), '#7a4a26'), [0, 0.6, 0]), at(tint(new THREE.SphereGeometry(0.2, 8, 6), '#3a6ab0'), [0.28, 0.24, 0], null, [1.2, 0.5, 1])], painted()); g.add(f);
    }
    follow(); return g;
  }
  if (m.type === 'tray') {
    const stone = meshOf([at(tint(new THREE.BoxGeometry(m.hw * 2, 0.24, m.hd * 2), '#e89a3c'), [0, -0.14, 0]), ...[-1, 1].map((s) => at(tint(new THREE.CylinderGeometry(0.14, 0.14, m.hw * 2 + 0.2, 8), '#6a4a30'), [0, -0.38, s * 0.6], [0, 0, Math.PI / 2]))], painted('quarry'));
    g.add(stone);
    const rail = [-1, 1].map((s) => at(tint(new THREE.BoxGeometry(0.1, 0.4, m.hd * 2), '#3a4a90'), [s * (m.hw - 0.05), 0.2, 0]));
    g.add(meshOf(rail, painted()));
    follow(); return g;
  }
  if (m.type === 'seesaw') {
    const tiles = [];
    for (let j = 0; j < 4; j++) for (let x = -m.len; x < m.len - 0.05;) {
      const w = Math.min(m.len - x, 0.7 + r() * 0.9);
      tiles.push(at(tint(new THREE.BoxGeometry(w - 0.02, 0.12, m.hw / 2 - 0.02), pick(r, P.roof)), [x + w / 2, -0.06, -m.hw + (j + 0.5) * m.hw / 2])); x += w;
    }
    const o = meshOf(tiles, painted('roof')); g.add(o, meshOf([at(tint(new THREE.CylinderGeometry(0.16, 0.16, m.hw * 2 + 0.5, 8), '#5a4a7a'), [0, -0.28, 0], [Math.PI / 2, 0, 0])], painted()));
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; }); return g;
  }
  return null;
}

// ───── 山の形。食卓の布の山と、青い山は同じ稜線
const RIDGE = [[-1, 0], [-0.74, 0.2], [-0.46, 0.44], [-0.22, 0.78], [-0.08, 1], [0.08, 0.93], [0.2, 0.74], [0.34, 0.78], [0.5, 0.56], [0.72, 0.28], [1, 0]];
const ridgeAt = (q) => {
  for (let i = 1; i < RIDGE.length; i++) if (q <= RIDGE[i][0]) { const a = RIDGE[i - 1], b = RIDGE[i]; return a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); }
  return 0;
};
// 布の色は折り目の側で決める。光の側は黄みの白、影は青・緑・薄紫
const LINEN = { flat: ['#fff0c2', '#fbeec8', '#f4ecd4'], crest: '#fffae6', shade: ['#8ca6de', '#90c2aa', '#b29ed6'], deep: ['#5a76bc', '#5a9886', '#8a72bc'] };
// tris は {p, c} の三つ組。p を共有する頂点は法線をならす
function linen(tris) {
  const pos = [], cols = [], uv = [], nor = [], sum = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), n = new THREE.Vector3();
  for (const t of tris) {
    const [a, b, c] = t.map((v) => v.p);
    n.crossVectors(A.set(...b).sub(B.set(...a)), B.set(...c).sub(n.set(...a))).normalize();
    for (const p of [a, b, c]) { if (!sum.has(p)) sum.set(p, new THREE.Vector3()); sum.get(p).add(n); }
  }
  for (const { p, c } of tris.flat()) {
    const v = n.copy(sum.get(p)).normalize();
    col.set(c); pos.push(...p); nor.push(v.x, v.y, v.z); cols.push(col.r, col.g, col.b); uv.push((p[0] - p[2]) / 5, (p[1] * 1.6 + p[0] + p[2]) / 5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
const toSegment = (x, z, [ax, az, bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
  return [Math.hypot(x - ax - dx * t, z - az - dz * t), t];
};
// 低い尾根。[線分, 高さ, 裾の幅]。高さと色を返す。light は床に沿った光の向き
const creases = (list, light) => (x, z) => {
  let h = 0, color = LINEN.flat[Math.floor((Math.sin(x * 0.7 + z * 0.4) + 1) * 1.49)];
  list.forEach(([seg, H, w], i) => {
    const [d, t] = toSegment(x, z, seg), here = H * Math.max(0, 1 - d / w) * (0.45 + 0.55 * Math.sin(Math.PI * (0.1 + t * 0.8)));
    if (here <= h) return;
    const [ax, az, bx, bz] = seg, side = (x - ax - (bx - ax) * t) * light[0] + (z - az - (bz - az) * t) * light[1];
    h = here;
    color = d < w * 0.18 ? LINEN.crest : side < 0 && d < w * 0.8 ? LINEN[d < w * 0.45 && H > w * 0.75 ? 'deep' : 'shade'][i % 3] : LINEN.flat[i % 3];
  });
  return [h, color];
};
const strew = (r, n, spot, len, high, wide) => Array.from({ length: n }, () => {
  const [x, z] = spot(r), a = r() * Math.PI, l = len[0] + r() * (len[1] - len[0]), dx = Math.cos(a) * l / 2, dz = Math.sin(a) * l / 2;
  return [[x - dx, z - dz, x + dx, z + dz], high[0] + r() * (high[1] - high[0]), wide[0] + r() * (wide[1] - wide[0])];
});
// 升目の布。at3 が null を返す升は張らない
function sheet(nu, nv, at3) {
  const P = Array.from({ length: (nu + 1) * (nv + 1) }, (_, k) => at3(k % (nu + 1), Math.floor(k / (nu + 1)))), out = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = P[j * (nu + 1) + i], b = P[j * (nu + 1) + i + 1], c = P[(j + 1) * (nu + 1) + i], d = P[(j + 1) * (nu + 1) + i + 1];
    if (!a || !b || !c || !d) continue;
    for (const t of [[a, c, b], [b, c, d]]) out.push(t);
  }
  return out;
}
// 部屋の白い布。食卓のふち (x=50, z=79) から垂れて、床にひと続きでたまる
function roomCloth() {
  const r = rng(61), CELL = 0.5, X0 = 30, Z0 = 59;
  const spines = [[[50, 75.5, 44, 75], 5.2], [[44, 75, 39, 69], 5], [[39, 69, 37, 61.5], 4.4], [[41, 70, 47, 65.5], 3.4], [[54, 80, 47, 81.5], 3.2], [[47, 81.5, 40, 77], 3.4]];
  const reach = (x, z) => spines.map(([seg, w]) => { const [d, t] = toSegment(x, z, seg); return [w + Math.sin(x * 1.1) * 0.35 + Math.sin(z * 0.9 + x * 0.6) * 0.35 - d, seg[0] + (seg[2] - seg[0]) * t, seg[1] + (seg[3] - seg[1]) * t]; }).reduce((a, b) => (b[0] > a[0] ? b : a));
  const inside = (x, z) => reach(x, z)[0];
  const big = [[[32.5, 72, 36.5, 67], 3.8, 2.4], [[33, 76.5, 39, 78.5], 2.8, 2], [[45, 66.5, 48.5, 63], 3, 1.9], [[34.5, 62, 35.5, 66.5], 2.4, 1.6], [[43.5, 80, 49, 83], 2.2, 1.6], [[45.5, 70, 44, 67], 2.6, 1.5]];
  const fold = creases([...big, ...strew(r, 44, (q) => [31 + q() * 25, 60 + q() * 24], [2.5, 6.5], [0.7, 1.7], [1.2, 2])], [-0.5, 0.85]);
  // 道の下へもぐらせる
  const road = [[50.3, 75.5, 7.56], [46, 75.5, 6.6], [42, 74, 5.7], [40, 70.5, 4.9], [39.8, 66.5, 4.2], [39.8, 63.9, 4]];
  const ceiling = (x, z) => road.slice(1).reduce((low, [bx, bz, by], i) => {
    const [ax, az, ay] = road[i], [d, t] = toSegment(x, z, [ax, az, bx, bz]);
    return d < 3 ? Math.min(low, ay + (by - ay) * t - 1.1) : low;
  }, 99);
  const height = (x, z) => {
    const [h, color] = fold(x, z), base = Math.min(GROUND + 0.15 + h * Math.min(1, Math.max(0, inside(x, z)) / 1.5), ceiling(x, z));
    const along = x > 50 ? x : z, gap = x > 50 ? (z >= 79 ? z - 79 : 9) : Math.hypot(50 - x, Math.max(0, z - 79, 72 - z));
    const d = gap + (Math.sin(along * 1.9) * 0.55 + Math.sin(along * 3.7 + 1) * 0.22) * Math.min(1, gap), hang = clamp(1 - d / 2.6);
    // 垂れた所はひだの斜面で塗り分ける
    const slope = Math.cos(along * 1.9) + Math.cos(along * 3.7 + 1) * 0.8, k = Math.floor(along * 0.6) % 3;
    const pleat = slope > 1.2 ? LINEN.deep[k] : slope > 0.35 ? LINEN.shade[k] : slope < -0.9 ? LINEN.crest : LINEN.flat[k];
    return [Math.max(base, base + (7.45 - base) * hang * hang), hang > 0.04 ? pleat : color];
  };
  const tris = sheet(55, 52, (i, j) => {
    const gx = X0 + i * CELL, gz = Z0 + j * CELL;
    const [v, cx, cz] = reach(gx, gz);
    if ((gx > 50 && gz > 72 && gz < 79) || v < -0.8) return null;
    // 外の頂点は縁へ寄せ、布の輪郭をなめらかにする
    const pull = v < 0 ? -v / Math.hypot(gx - cx, gz - cz) : 0;
    let x = gx + (cx - gx) * pull, z = gz + (cz - gz) * pull;
    if (gx !== 50) x += Math.sin(i * 12.9 + j * 4.1) * 0.03;
    if (gz !== 79) z += Math.sin(i * 3.7 + j * 9.3) * 0.03;
    const [y, c] = height(x, z);
    return { p: [x, y, z], c };
  });
  return { geo: linen(tris), top: (x, z) => height(x, z)[0] };
}
// 締めの食卓の布。低い稜線は青い山と同じ形で、手前のふちから垂れる
function tableCloth() {
  const fold = creases(strew(rng(63), 22, (q) => [-2.8 + q() * 4.4, -1.5 + q() * 2.2], [0.6, 2], [0.15, 0.45], [0.3, 0.7]), [-0.97, 0.24]);
  return linen(sheet(24, 26, (i, j) => {
    const x = -3.1 + i * 0.2 + Math.sin(i * 12.9 + j * 4.1) * 0.04, v = -1.9 + j * 0.2;
    if (v > 2.15) {
      const slope = Math.cos(x * 3.1) + Math.cos(x * 5.2) * 0.8;
      return { p: [x, 0.05 - (v - 2.15) * (1 + Math.sin(x * 3.1) * 0.2), 2.34 + Math.sin(x * 5.2) * 0.07 + Math.sin(x * 2.3) * 0.05], c: slope > 0.6 ? LINEN.shade[Math.floor(x + 9) % 3] : LINEN.flat[0] };
    }
    const [h, color] = fold(x, v), back = v + 0.7 + Math.sin(x * 4) * 0.15, peak = ridgeAt(clamp((x + 0.8) / 2.1, -1, 1)) * 1.15 * Math.max(0, 1 - Math.abs(back) / 1.1);
    return { p: [x, 0.05 + Math.max(h, peak), Math.min(v, 2.3)], c: peak <= h ? color : Math.abs(back) < 0.15 ? LINEN.crest : x > -0.8 ? LINEN[x > 0.2 ? 'deep' : 'shade'][back < 0 ? 0 : 2] : LINEN.flat[0] };
  }));
}

// 部屋の床。3〜4 色の短い斜めの筆と、ゆがんだ床板の線
const ROOM = { x: 8, z: 58.7, w: 76, d: 46 };
const roomTex = () => once('room', () => canvasTex(2048, (g, s) => {
  const r = rng(52), { x: X0, z: Z0, w: W, d: D } = ROOM;
  g.scale(s / W, s / D); g.translate(-X0, -Z0);
  g.fillStyle = '#8a5a34'; g.fillRect(X0, Z0, W, D);
  const hues = [['#c88a3c', '#e0a84c'], ['#8c3e2c', '#a85434'], ['#54703c', '#789048'], ['#4a4486', '#6a5ca0']];
  for (let i = 0; i < 5200; i++) {
    const x = X0 + r() * W, z = Z0 + r() * D, k = (Math.sin(x * 0.42 + Math.sin(z * 0.3) * 2) + Math.sin(z * 0.61 - x * 0.17) + 2) / 4;
    hatch(g, r, x, z, -1.45 + (r() - 0.5) * 0.12, 1.1 + r() * 0.7, 0.2, pick(r, hues[Math.min(3, Math.floor(clamp(k + (r() - 0.5) * 0.35) * 4))]), 4);
  }
  // 窓から落ちる朝の日
  g.save(); g.beginPath(); [[40, 62], [52, 62], [50, 75], [34, 77]].forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.clip();
  for (let i = 0; i < 420; i++) hatch(g, r, 34 + r() * 18, 62 + r() * 15, -1.45, 1.2 + r() * 0.6, 0.18, pick(r, ['#f0c468', '#f8da90', '#e8a850']), 4);
  g.restore();
  g.lineCap = 'round';
  for (let z = Z0 + 1; z < Z0 + D; z += 3.4 + r() * 1.6) {
    const phase = r() * TAU, tilt = (r() - 0.5) * 0.05;
    for (const [dz, width, hex] of [[0, 0.11, '#3a2420'], [0.22, 0.05, '#3c4ca0']]) {
      g.strokeStyle = hex; g.lineWidth = width; g.beginPath();
      for (let x = X0; x <= X0 + W; x += 1.5) { const zz = z + dz + Math.sin(x * 0.21 + phase) * 0.55 + (x - 46) * tilt; if (x === X0) g.moveTo(x, zz); else g.lineTo(x, zz); }
      g.stroke();
    }
    g.strokeStyle = '#3a2420'; g.lineWidth = 0.1;
    for (let x = X0 + r() * 9; x < X0 + W; x += 9 + r() * 8) { g.beginPath(); g.moveTo(x, z + Math.sin(x * 0.21 + phase) * 0.55 + (x - 46) * tilt); g.lineTo(x + 0.5, z + 2.7); g.stroke(); }
  }
}));

// ───── 景色
const LAND = {
  room: ['#22361c', '#361e0e', '#4a2a12'],
  meadow: ['#7e9240', '#c4a042', '#5a783e'],
  quarry: ['#a4432a', '#bc5a2e', '#873634'],
  field: ['#d0ac4c', '#86a050', '#dcc484', '#b4763c', '#5e8450'],
  hill: ['#47609a', '#6866a2', '#56809e'],
};
const groundTex = () => once('ground', () => canvasTex(2048, (g, s) => {
  const r = rng(41), W = 90, H = 130, X0 = -25, Z0 = -35;
  g.scale(s / W, s / H); g.translate(-X0, -Z0);
  const zone = (x, z) => (z > 58.6 ? 'room' : z > 45 ? 'meadow' : z > 36 && x > 10 ? 'quarry' : z > 17 ? 'field' : 'hill');
  const light = (hex, k) => '#' + col.set(hex).offsetHSL(-0.02 * Math.sign(k), 0, k).getHexString();
  const patch = (x, z, w, d, c, a, edge) => {
    g.save(); g.beginPath(); g.rect(x, z, w, d); g.clip(); g.fillStyle = c; g.fillRect(x, z, w, d);
    for (let i = 0; i < w * d * 2.2; i++) hatch(g, r, x + r() * w, z + r() * d, a, 0.7 + r() * 0.5, 0.13, light(c, pick(r, [-0.09, -0.04, 0.05, 0.1])), 5);
    g.restore();
    if (edge) { g.strokeStyle = edge; g.lineWidth = 0.16; g.strokeRect(x, z, w, d); }
  };
  for (let z = Z0; z < Z0 + H;) {
    const d = 3 + r() * 2;
    for (let x = X0 - r() * 3; x < X0 + W;) {
      const w = 3 + r() * 3.5, k = zone(x + w / 2, z + d / 2);
      patch(x, z, w + 0.05, d + 0.05, pick(r, LAND[k]), { room: 0, meadow: -0.9, quarry: -1.45, field: pick(r, [0, Math.PI / 2, -0.8]), hill: -0.55 }[k], k === 'field' ? '#4a5a44' : null);
      x += w;
    }
    z += d;
  }
}));

// 枝先や茂みは、同じ向きの筆の房を重ねる。カメラの向きは変わらないので板で足りる
const tuftTex = () => once('tuft', () => canvasTex(256, (g, s) => {
  const r = rng(6); g.scale(s, s);
  for (let i = 0; i < 16; i++) { const u = r() - 0.5, v = r() - 0.5; hatch(g, r, 0.5 + u * 0.55, 0.5 + v * 0.4, -0.5, 0.26 + r() * 0.16, 0.034, pick(r, ['#ffffff', '#d8e0d0', '#aab8b8']), 4); }
}));
const tufts = (list, cols) => {
  const m = new THREE.MeshLambertMaterial({ map: tuftTex(), alphaTest: 0.45, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tuftTex(), emissiveIntensity: 0.06 });
  const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, list.length), d = new THREE.Object3D(), r = rng(17), c = new THREE.Color();
  list.forEach(([x, y, z, k], i) => {
    d.position.set(x, y, z); d.lookAt(x + 1, y + 0.98, z + 1); d.rotateZ((r() - 0.5) * 0.25); d.scale.set(k * 2.5, k * 1.8, 1); d.updateMatrix();
    o.setMatrixAt(i, d.matrix); o.setColorAt(i, c.set(pick(r, cols)));
  });
  o.castShadow = true; return o;
};

// 奥にすわる青い山。画面に貼るので、どの場面でも同じ所に見える
const peakTex = () => once('peak', () => {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 720;
  const g = c.getContext('2d'), r = rng(12), W = c.width, H = c.height;
  const band = (x, y, w, h, a, cols, n, len, lw) => { for (let i = 0; i < n; i++) hatch(g, r, x + r() * w, y + r() * h, a + (r() - 0.5) * 0.08, len * (0.7 + r() * 0.6), lw, pick(r, cols), 5); };
  const foot = H * 0.76, top = H * 0.17, at = (q) => [W / 2 + q * W * 0.44, foot - ridgeAt(q) * (foot - top)];
  // 空
  g.fillStyle = '#b4cad8'; g.fillRect(0, 0, W, foot);
  band(0, 0, W, foot, -0.7, ['#a0bcd4', '#c4d8d8', '#94acd0', '#d8dcd0'], 620, 90, 14);
  // 山。稜線の区切りごとに面を分け、面の中では筆の向きをそろえる
  const face = (pts, base, cols, a) => {
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); g.fillStyle = base; g.fillRect(0, 0, W, H);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    band(x0, y0, w, h, a, cols, w * h / 1100, 62, 11); g.restore();
  };
  face(RIDGE.map(([q]) => at(q)), '#4a68a4', ['#3c5898', '#5a7cb4'], -1.0);
  const summit = at(-0.08);
  face([at(-1), at(-0.74), at(-0.46), at(-0.22), summit, [W * 0.4, foot * 0.62], [W * 0.27, foot]], '#7894c0', ['#8aa6cc', '#6a86b8', '#a0b4d0'], 0.75);
  face([summit, at(0.08), at(0.2), [W * 0.55, foot * 0.55], [W * 0.47, foot]], '#4c5294', ['#3c4688', '#605ca4'], -1.15);
  face([at(0.34), at(0.5), at(0.72), at(1), [W * 0.7, foot], [W * 0.62, foot * 0.62]], '#5c6aa4', ['#70649c', '#4c5c98'], -0.75);
  face([[W * 0.27, foot], [W * 0.4, foot * 0.66], [W * 0.5, foot * 0.8], [W * 0.56, foot]], '#4e7c7c', ['#5a9078', '#3f6c80'], 0.5);
  g.strokeStyle = '#2c3a82'; g.lineCap = 'round'; g.lineWidth = 7;
  for (const [a, b] of [[-1, -0.6], [-0.5, -0.1], [0, 0.18], [0.4, 0.8]]) { g.beginPath(); for (let q = a; q <= b; q += 0.04) { const [x, y] = at(q); if (q === a) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
  // 裾の木立。下の端を不ぞろいにして地面へつなぐ
  for (let x = -40; x < W; x += 26 + r() * 30) {
    const y = foot + 8 + Math.sin(x * 0.011) * 16 + r() * 22, c = pick(r, ['#4e7a70', '#6a8a5e', '#587290', '#7e8c5c']);
    for (let i = 0; i < 26; i++) hatch(g, r, x + (r() - 0.5) * 110, y - 24 + r() * r() * 90, -0.9, 40 + r() * 26, 8, i % 4 ? c : '#8a9a6a', 4);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const backdrop = () => {
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: peakTex() }, base: { value: 0.22 }, cut: { value: 45 }, tone: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `uniform float base, cut; varying vec2 vUv;
      void main() {
        float aspect = projectionMatrix[1][1] / projectionMatrix[0][0], h = 1.02 - base;
        float wide = clamp(h * 2.85, 2.0 * aspect, 2.9 * aspect);
        vec2 p = vec2(position.x, base + (position.y * 0.5 + 0.5) * h);
        vUv = vec2(0.5 + p.x * aspect / wide, position.y * 0.5 + 0.5);
        vec4 far = projectionMatrix * vec4(0.0, 0.0, -cut, 1.0);
        gl_Position = vec4(p, far.z / far.w, 1.0);
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tone; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(map, vUv); if (c.a < 0.5) discard;
        gl_FragColor = vec4(c.rgb * tone, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthWrite: false,
  });
  // cut より遠い地面は山の後ろに隠れる
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = -1; return o;
};

// 道の縁を青い線で 2 度引き直す
const edgeLines = (lv) => {
  const list = [], r = rng(9);
  for (const w of lv.walls) {
    const { a, b, open } = w; if (!open || (a[2] > 34.5 && a[2] < 57)) continue;
    for (let k = 0; k < 1; k++) {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length(), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
      m.compose(new THREE.Vector3((a[0] + b[0]) / 2 + (r() - 0.5) * 0.09, (a[1] + b[1]) / 2 - 0.02 - k * 0.07, (a[2] + b[2]) / 2 + (r() - 0.5) * 0.09), q, new THREE.Vector3(n * (0.4 + r() * 0.4), 1, 1));
      list.push(m);
    }
  }
  const o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.035, 0.035), outlineMat(), list.length); list.forEach((m, i) => o.setMatrixAt(i, m)); return o;
};

function build(kit) {
  const { lv, anim, world, group } = kit, r = rng(23), add = (o) => (group.add(o), o);
  const q = () => r() - 0.5;

  const gt = groundTex(); gt.wrapS = gt.wrapT = THREE.ClampToEdgeWrapping;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 130).rotateX(-Math.PI / 2), phys({ map: gt, roughness: 0.9, emissive: '#ffffff', emissiveMap: gt, emissiveIntensity: 0.05 }));
  floor.position.set(20, GROUND, 30); floor.receiveShadow = true; floor.renderOrder = -2; add(floor);
  const sky = add(backdrop()); skyU = sky.material.uniforms;
  add(edgeLines(lv));

  // 画家の部屋。奥の壁は傾いて、床と合っていない
  const wall = [];
  for (let i = 0; i < 6; i++) wall.push(at(tint(new THREE.BoxGeometry(1.75, 2.6 + r() * 0.6, 0.3), ['#b8c6d8', '#ccd4dc', '#a8b4d0', '#d8d8d0'][i % 4]), [52.6 + i * 1.7, 8.2, 70.4 + q() * 0.2], [q() * 0.03, 0, q() * 0.05]));
  wall.push(at(tint(new THREE.BoxGeometry(10.4, 0.22, 0.45), '#8a6a52'), [56.9, 8.3, 70.7], [0, 0, 0.035]));
  add(meshOf(wall, painted('violet'), false));
  // 食卓の奥の窓。始めから青い山が見える
  const view = new THREE.PlaneGeometry(4.6, 2.5), uv = view.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.06 + uv.getX(i) * 0.88, 0.24 + uv.getY(i) * 0.64);
  const pane = new THREE.Mesh(view, new THREE.MeshBasicMaterial({ map: peakTex() })); pane.position.set(56.4, 10.55, 70.6); add(pane);
  const casing = [[0, 1.32, 5, 0.18], [0, -1.32, 5.3, 0.22], [-2.38, 0, 0.18, 2.8], [2.38, 0, 0.18, 2.8]].map(([x, y, w, h]) => at(tint(new THREE.BoxGeometry(w, h, 0.24), '#8a5a38'), [56.4 + x, 10.55 + y, 70.64]));
  add(meshOf(casing, painted('table'), false));
  // 食卓の脚と、別の目で見た静物
  const legs = [];
  for (const [x, z, a] of [[50.6, 78.5, 0.05], [61.4, 78.4, -0.08], [61.4, 72.6, 0.03]]) legs.push(at(tint(new THREE.CylinderGeometry(0.28, 0.18, 8.4, 9), '#8a5a34'), [x, 3.5, z], [a, 0, a]));
  add(meshOf(legs, painted('table')));
  // 皿は上から。こちらへ傾けて立てる
  for (const [x, y, z, R, f] of [[61.2, 8.55, 71.5, 1.1, ['apple', 'orange', 'apple']], [52.2, 8.3, 71.3, 0.9, ['pear', 'peach']]]) {
    const plate = meshOf([tint(new THREE.CylinderGeometry(R, R * 0.8, 0.12, 24), '#eef0ee'), at(tint(new THREE.TorusGeometry(R * 0.9, 0.05, 4, 24), '#5a78b0'), [0, 0.07, 0], [Math.PI / 2, 0, 0])], painted());
    plate.position.set(x, y, z); plate.rotation.set(0.42, 0, 0.12); add(plate);
    f.forEach((k, i) => { const o = fruit(k, 0.34 + r() * 0.06, i + 3); const a = i / f.length * TAU; o.position.set(x + Math.cos(a) * R * 0.45, y + 0.35 - Math.sin(a) * 0.1, z + Math.sin(a) * R * 0.45); add(o); });
  }
  // 石膏の天使。玉のほうへ向き直る
  const angel = new THREE.Group(), white = [at(tint(new THREE.CylinderGeometry(0.2, 0.3, 0.7, 8), '#e8e6e0'), [0, 0.35, 0]), at(tint(new THREE.SphereGeometry(0.22, 10, 8), '#f4f2ec'), [0.03, 0.9, 0.03]), at(tint(new THREE.SphereGeometry(0.07, 6, 5), '#2c3a82'), [0.1, 0.93, 0.21]), at(tint(new THREE.SphereGeometry(0.07, 6, 5), '#2c3a82'), [0.2, 0.93, 0.08]),
    ...[-1, 1].map((s) => at(tint(new THREE.ConeGeometry(0.18, 0.7, 4), '#d4d8e8'), [-0.18, 0.68, s * 0.24], [s * 0.9, 0, 0.6], [1, 1, 0.3]))];
  angel.add(outlined(meshOf(white, painted()), 1.06)); angel.position.set(59.6, 8.05, 71.4); add(angel);
  anim.push((t, w) => { angel.rotation.y = Math.atan2(w.ball.x - 59.6, w.ball.z - 71.4) - Math.PI / 4; });

  // 部屋の床
  const rt = roomTex(); rt.wrapS = rt.wrapT = THREE.ClampToEdgeWrapping;
  const planks = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d).rotateX(-Math.PI / 2), phys({ map: rt, roughness: 0.9, emissive: '#ffffff', emissiveMap: rt, emissiveIntensity: 0.08 }));
  planks.position.set(ROOM.x + ROOM.w / 2, GROUND + 0.04, ROOM.z + ROOM.d / 2); planks.receiveShadow = true; planks.renderOrder = -2; add(planks);
  // 白い布。大きな山と小さな折り目、床へ落ちたすそ
  const linenMat = painted('linen').clone(); linenMat.side = THREE.DoubleSide; linenMat.emissiveIntensity = 0.05;
  const heap = (geo) => { const o = new THREE.Mesh(geo, linenMat); o.receiveShadow = true; return add(o); };
  const bed = roomCloth(); heap(bed.geo);
  // 脇の椅子。脚を大きく見せる
  const chair = [];
  for (const [x, z, h] of [[-1.7, -1.7, 9], [1.7, -1.7, 4.8], [-1.7, 1.7, 9], [1.7, 1.7, 4.8]]) chair.push(at(tint(new THREE.CylinderGeometry(0.36, 0.24, h, 8), '#d8883c'), [x * 1.08, GROUND + h / 2, z * 1.08], [z * 0.02, 0, -x * 0.02]));
  chair.push(at(tint(new THREE.BoxGeometry(4.2, 0.45, 4.2), '#e8b050'), [0, GROUND + 4.8, 0]), ...[6.6, 8.2].map((y) => at(tint(new THREE.BoxGeometry(0.3, 0.7, 3.4), '#c86c34'), [-1.78, GROUND + y, 0])));
  for (const y of [1.6]) chair.push(...[-1.75, 1.75].map((z) => at(tint(new THREE.BoxGeometry(3.4, 0.24, 0.24), '#a8582c'), [0, GROUND + y, z])));
  const seat = outlined(meshOf(chair, painted('table')), 1.012); seat.position.set(65.8, 0, 70.5); seat.rotation.y = 0.35; add(seat);

  for (const [x, z, k] of [[35, 69, 'apple'], [47, 65, 'orange'], [35.5, 74, 'pear'], [34.5, 64, 'peach']]) { const o = fruit(k, 0.55, Math.floor(x)); o.position.set(x, bed.top(x, z) + 0.45, z); add(o); }

  // 窓。玉はここから外へ
  const frame = [];
  for (const x of [36.8, 43.2]) frame.push(at(tint(new THREE.BoxGeometry(0.45, 4, 0.45), '#8a5c3c'), [x, 5.9, 58.7], [0, 0, x < 40 ? 0.03 : -0.02]));
  frame.push(at(tint(new THREE.BoxGeometry(7.2, 0.4, 0.5), '#9a6a44'), [40, 8, 58.7], [0, 0, 0.04]), at(tint(new THREE.BoxGeometry(7.2, 0.3, 0.8), '#b8895c'), [40, 3.5, 58.8]));
  for (const x of [34.6, 45.4]) frame.push(at(tint(new THREE.BoxGeometry(3.1, 5.2, 0.3), '#e8dcc8'), [x, 4.6, 58.6], [0, 0, (x - 40) * 0.006]));
  // 外へ開いた窓の戸。ガラスは空の色を塗る
  for (const side of [-1, 1]) {
    const pane = [], glass = ['#bcd8e4', '#a8c4dc', '#d8e8e4', '#9cb4d8'];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) pane.push(at(tint(new THREE.BoxGeometry(0.8, 0.98, 0.06), glass[(i + j * 2) % 4]), [-side * (0.45 + i * 0.86), j * 1.04 - 1.04, 0]));
    for (const u of [0.04, 0.88, 1.74]) pane.push(at(tint(new THREE.BoxGeometry(0.12, 3.3, 0.14), '#f4ecd8'), [-side * u, 0, 0]));
    for (let j = 0; j < 4; j++) pane.push(at(tint(new THREE.BoxGeometry(1.8, 0.12, 0.14), '#f4ecd8'), [-side * 0.89, j * 1.04 - 1.56, 0]));
    const o = meshOf(pane, painted()); o.position.set(40 + side * 3.1, 5.9, 58.5); o.rotation.y = -side * 1.9; add(o);
  }
  // 風にふくらむ白いカーテン
  const curtain = new THREE.PlaneGeometry(1.5, 4.2, 8, 10);
  const veil = new THREE.Mesh(tint(curtain, '#f8f4ec'), painted('cloth').clone()); veil.material.side = THREE.DoubleSide; veil.position.set(43.6, 5.8, 59.1); add(veil);
  anim.push((t) => {
    const p = veil.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = veil.userData.base[i * 3], y = veil.userData.base[i * 3 + 1], k = (2.1 - y) / 4.2; p.setXYZ(i, x + k * k * 0.9, y, Math.sin(t * 2.2 + y * 1.7 + x * 3) * k * 0.55 - k * 1.1); }
    p.needsUpdate = true;
  });
  veil.userData.base = veil.geometry.attributes.position.array.slice();
  add(meshOf(frame, painted('violet'), false));

  const room = [];
  for (const [x0, x1] of [[22, 33.1], [46.9, 62]]) {
    for (let x = x0; x < x1 - 0.1; x += 1.9) { const w = Math.min(1.9, x1 - x); room.push(at(tint(new THREE.BoxGeometry(w, 6.4, 0.3), pick(r, ['#4a5c44', '#56684a', '#40523e'])), [x + w / 2, 6.4 / 2 + GROUND, 58.5])); }
    room.push(at(tint(new THREE.BoxGeometry(x1 - x0, 1.6, 0.4), '#6a4830'), [(x0 + x1) / 2, GROUND + 0.8, 58.6]), at(tint(new THREE.BoxGeometry(x1 - x0, 0.18, 0.5), '#94683e'), [(x0 + x1) / 2, GROUND + 6.4, 58.6]));
  }
  const walls = add(meshOf(room, painted('summit'), false));
  anim.push((t, w) => { walls.visible = w.ball.z > 56; });

  // 松。幹は道の奥側に立ち、枝が額縁になる
  const trunk = [], leaf = [];
  const clump = (x, y, z, s) => { for (let i = 0; i < 5; i++) leaf.push([x + q() * s * 1.5, y + q() * s * 0.5, z + q() * s * 1.5, s * (0.55 + r() * 0.45)]); };
  const pine = (x, z, h, lean) => {
    trunk.push(at(tint(new THREE.CylinderGeometry(0.16, 0.3, h - GROUND, 7), '#7a4a34'), [x + lean * 0.5, (h + GROUND) / 2, z - lean * 0.5], [-lean / h, 0, -lean / h]));
    clump(x + lean, h + 0.3, z - lean, 1.4); clump(x + lean - 1.4, h - 0.6, z - lean + 1, 0.9);
    trunk.push(at(tint(new THREE.CylinderGeometry(0.07, 0.11, 2.4, 6), '#6a3e30'), [x + lean - 0.6, h - 0.7, z - lean + 0.4], [0.3, 0, 1.2]));
  };
  pine(35.2, 46.4, 7.2, 1.4); pine(25.6, 49, 7, -0.6); pine(20.4, 52.6, 6.4, 0.8); pine(44.8, 47, 6.8, -0.8); pine(36, 58, 4.6, 0.4); pine(31.5, 45, 5.4, 0.3);
  for (let i = 0; i < 9; i++) { const x = 16 + i * 3.6 + q() * 2, z = 57.5 + q() * 6; if (x < 34 || x > 47) clump(x, GROUND + 0.3, z, 0.5); }
  for (let i = 0; i < 6; i++) clump(19 + r() * 3, GROUND + 0.3, 41 + i * 3, 0.5);
  add(meshOf(trunk, painted('table')));
  const low = leaf.filter((l) => l[1] < 1), high = leaf.filter((l) => l[1] >= 1);
  const spread = (list, n) => list.flatMap(([x, y, z, k]) => Array.from({ length: n }, () => [x + q() * k, y + q() * k * 0.4, z + q() * k, k * (0.5 + r() * 0.3)]));
  add(tufts(spread(high, 3), ['#2c5a4c', '#3f7248', '#6a8a3c', '#8aa044', '#2e5470']));
  add(tufts(spread(low, 2), ['#4a6a34', '#6a823a', '#35604c']));
  // 蝉。玉が近づくと飛び立つ
  const cicada = meshOf([at(tint(new THREE.SphereGeometry(0.2, 8, 6), '#3c4a30'), [0, 0, 0], null, [1.7, 0.8, 0.9]), ...[-1, 1].map((s) => at(tint(new THREE.SphereGeometry(0.18, 7, 4), '#cfe0e8'), [-0.14, 0.12, s * 0.17], [0, s * 0.3, 0], [2, 0.14, 0.7]))], painted());
  add(cicada); let flew = null;
  anim.push((t, w) => {
    const b = w.ball; if (flew === null && Math.hypot(b.x - 27.5, b.z - 53) < 4) flew = t; if (flew !== null && t < flew) flew = null;
    const k = flew === null ? 0 : Math.min(3, t - flew);
    cicada.position.set(25.9 + k * k * 1.6, 5.4 + k * 2 + (k ? Math.sin(t * 30) * 0.12 : 0), 49.5 + k * k * 0.5); cicada.visible = k < 2.9;
  });

  // 石切り場。赤い土の切り立った壁
  const rock = [];
  const cliff = (x, z, w, d, top, ry) => {
    const h = top - GROUND, base = new THREE.BoxGeometry(w, h, d, 2, 5, 3), p = base.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = Math.sin(X * 7.3 + Y * 3.1 + Z * 5.7 + x) * 43.7, k = n - Math.floor(n) - 0.5;
      p.setXYZ(i, X + k * 0.7, Y + (Y > h / 2 - 0.01 ? k * 0.3 : 0), Z + (Math.abs(Z) > d / 2 - 0.01 ? 0 : k * 0.6));
    }
    const g = base.toNonIndexed(), a = g.attributes.position, cols = new Float32Array(a.count * 3), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), v = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = 0; i < a.count; i += 3) {
      v.forEach((u, j) => u.fromBufferAttribute(a, i + j)); e1.subVectors(v[1], v[0]).cross(e2.subVectors(v[2], v[0])).normalize();
      const band = Math.floor(((v[0].y + v[1].y + v[2].y) / 3 + h / 2) / h * 5) % 2;
      col.set(e1.y > 0.6 ? '#8c8a44' : e1.z > 0.5 ? (band ? '#b8482a' : '#cc6434') : (band ? '#782a32' : '#923a34'));
      for (let j = 0; j < 3; j++) cols.set([col.r, col.g, col.b], (i + j) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    rock.push(at(g, [x, GROUND + h / 2, z], [0, ry, 0]));
  };
  for (let z = 30, i = 0; z < 50; z += 2.4, i++) cliff(16.6 + [0, 0.5, -0.3][i % 3], z, 3.4, 2.5, 5.6 + [0, 0.5, 0.2, 0.7][i % 4], 0);
  for (let x = 16, i = 0; x < 22; x += 2.3, i++) cliff(x, 28.6 - (i % 2) * 0.4, 2.4, 1.8, 4.8, 0);
  for (let z = 34, i = 0; z < 46; z += 2.4, i++) cliff(31.4 + [0.4, -0.2, 0.2][i % 3], z, 3.6, 2.5, 1.4 + [0, 0.5, 0.2][i % 3], 0);
  add(meshOf(rock, painted('rock')));

  // 頂の道は食卓の布。山と食卓が同じ形だったと分かる
  add(meshOf([at(tint(new THREE.BoxGeometry(6.1, 0.03, 5.1), '#f8f6f0'), [8, 7.645, 0.5]), at(tint(new THREE.BoxGeometry(6.1, 0.7, 0.05), '#dfe2ee'), [8, 7.3, 3.03])], painted('cloth')));

  // 村の家。日なたの壁 (+z) は暖かく、日かげの壁 (+x) は青紫
  const house = [];
  const home = (x, z, top, w, ry) => {
    const d = w * 1.25, roofH = w * 0.55, eave = top - roofH * 0.4, h = eave - GROUND, list = [];
    const [lit, shade] = pick(r, [['#f4dca4', '#8a86b4'], ['#fbf0d4', '#98a0c4'], ['#e8c074', '#8c7090']]), [tile, dark] = pick(r, [['#d8522c', '#8c2c30'], ['#e4703a', '#9a3a34'], ['#6a88b0', '#3c4a80']]);
    const flat = (geo, c, p) => list.push(at(tint(geo, c), p));
    flat(new THREE.BoxGeometry(w, h, d), lit, [0, h / 2, 0]);
    flat(new THREE.PlaneGeometry(d, h).rotateY(Math.PI / 2), shade, [w / 2 + 0.006, h / 2, 0]);
    const tri = (pts, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap(([px, py, pz]) => [(px + pz) / 3, py / 3]), 2)); g.computeVertexNormals(); list.push(tint(g, c)); };
    const hw = w / 2 + 0.16, hd = d / 2 + 0.14, A = [-hw, h, -hd], B = [hw, h, -hd], C = [hw, h, hd], D = [-hw, h, hd], E = [0, h + roofH, -hd], F = [0, h + roofH, hd];
    tri([D, C, F], lit); tri([B, A, E], shade);
    tri([C, B, E, C, E, F].reduce((a, p) => [...a, p], []), dark); tri([A, D, F, A, F, E], tile);
    flat(new THREE.BoxGeometry(0.16, 0.5, 0.16), '#7a3a34', [-w * 0.2, h + roofH * 0.85, -d * 0.2]);
    const win = (p, size) => { flat(new THREE.BoxGeometry(...size), '#f8f0dc', p); flat(new THREE.BoxGeometry(...size.map((v) => (v < 0.1 ? v + 0.02 : v * 0.7))), '#2c3470', p); };
    for (let k = 0; k < 2; k++) {
      win([w / 2 + 0.02, h - 0.55, (k - 0.5) * d * 0.5], [0.04, 0.55, 0.42]);
      win([(k - 0.5) * w * 0.5, h - 0.55, d / 2 + 0.02], [0.4, 0.55, 0.04]);
    }
    flat(new THREE.BoxGeometry(0.42, 0.8, 0.06), '#6a3a2c', [0, h - 1.55, d / 2 + 0.02]);
    for (const g of list) house.push(g.rotateY(ry).translate(x, GROUND, z));
  };
  for (const [x, z, t, w, ry] of [[2.6, 27, 6.4, 1.8, 0.1], [2, 30.4, 5, 1.6, -0.2], [2.6, 34.4, 4.2, 2, 0.15], [6.4, 36.6, 2.4, 1.8, -0.1], [9.6, 37, 2.8, 1.6, 0.25], [13.6, 37, 2, 2, 0], [17.6, 37.6, 1.8, 1.6, -0.3], [13, 25.4, 3.6, 1.8, 0.2], [16.6, 25, 4.6, 2, -0.15], [19.6, 23.6, 5.4, 1.6, 0.1], [13.6, 21.4, 2.6, 2.2, -0.2], [2, 23.6, 4.8, 1.7, 0.3], [-1.6, 29, 6.2, 2.2, -0.1], [-1, 34, 3, 1.8, 0.2], [30, 24, 4, 2, 0.2], [30.5, 29, 3, 1.7, -0.15]]) home(x, z, t, w, ry);
  add(meshOf(house, painted('summit')));
  // 村に 3 つだけ、筆あとのないつるつるの積み木
  const smooth3 = [[new THREE.CylinderGeometry(0.45, 0.45, 1.1, 32), '#e2302c', 14.2, 34.2], [new THREE.SphereGeometry(0.55, 32, 20), '#1f62d8', 15.8, 34.6], [new THREE.ConeGeometry(0.55, 1.2, 32), '#f4c418', 17.4, 34.2]];
  for (const [g, c, x, z] of smooth3) { const m = new THREE.Mesh(g, phys({ color: c, roughness: 0.04, clearcoat: 1 })); m.position.set(x, 3.6, z); m.castShadow = true; add(m); add(meshOf([at(tint(new THREE.BoxGeometry(1.2, 3 - GROUND, 1.2), '#e8c87c'), [x, (GROUND + 3) / 2, z])], painted('ochre'))); }

  // 道の下の斜面。面が置かれるたびに、色の面が空から降りて積もる
  const M = world.ringo?.M;
  if (M) {
    const sets = [];
    for (let k = 0; k <= M.n; k++) {
      const top = k === M.n, z = top ? 0.5 : M.z0 - (k + 0.5) * M.len, x = top ? 8 : world.ringo.mx(z), y = (top ? 7.64 : world.ringo.mh(z)) - (top ? 0.5 : 0.9), list = [];
      for (const side of [-1, 1]) for (let j = 0; j < 4; j++) for (let h = 0; h < 2; h++) {
        const d = 2.1 + (j + 0.5) * 1.55, fall = (y - GROUND) / 8.4, px = x + side * (d + q() * 0.8), pz = z + (h - 0.5) * M.len * 0.62 + q() * 0.9 - (top ? 0.6 : 0), py = y - (d - 2.1) * fall + q() * 0.35;
        const cols = [['#4a6fa8', '#5a5a9a', '#6a90bc'], ['#4a7c8c', '#35508c', '#5a9a8c'], ['#4d7f52', '#6e9a52', '#c08434'], ['#8aa84a', '#d6a348', '#2f6a5c']][j];
        list.push(at(tint(new THREE.BoxGeometry(2.3 + r(), 0.16, 2 + r()), pick(r, cols)), [px, py, pz], [q() * 0.25, q() * 0.7, -side * Math.atan(fall) + q() * 0.2]));
      }
      const o = meshOf(list, painted('summit').clone()); o.visible = false; add(o); sets.push(o);
    }
    let done = null;
    anim.push((t, w) => {
      if (!w.done) done = null; else if (done === null) done = t;
      sets.forEach((o, k) => {
        const since = w.ringo.placed[Math.min(k, M.n - 1)], on = since !== null && since !== undefined && (k < M.n || w.ball.z < 6);
        o.visible = on; if (!on) return;
        const a = ease((w.t - since) / 1.6); o.position.y = (1 - a) * 9;
        const white = done === null ? 0 : ease((t - done) / 1.2 - k * 0.12);
        o.material.color.setRGB(1 + white * 0.7, 1 + white * 0.7, 1 + white * 0.55); o.material.emissiveIntensity = 0.14 + white * 0.25;
      });
    });
  }

  let won = null;
  const table = new THREE.Group(), wood = [at(tint(new THREE.BoxGeometry(7.6, 0.4, 4.2), '#8a5630'), [0, -0.2, 0]), at(tint(new THREE.BoxGeometry(7.4, 0.55, 0.2), '#5e3822'), [0, -0.65, 1.95])];
  for (const x of [-3.4, 3.4]) for (const z of [-1.7, 1.7]) wood.push(at(tint(new THREE.CylinderGeometry(0.24, 0.15, 3.6, 9), '#5e3822'), [x, -2.2, z]));
  table.add(meshOf(wood, painted('table')));
  const runner = new THREE.Mesh(tableCloth(), linenMat); runner.receiveShadow = true; table.add(runner);
  [['apple', -2.6, 1.3, 0.42], ['red', 1.2, 1.3, 0.78], ['orange', -1.7, 1.6, 0.36], ['pear', 1.6, 0.4, 0.42], ['apple', 2.6, 1.1, 0.46], ['lemon', 0.6, 1.5, 0.3], ['peach', 2.9, -0.4, 0.36]].forEach(([k, x, z, R], i) => { const f = fruit(k, R, i + 21); f.position.set(x, R * 0.95, z); table.add(f); });
  table.position.set(11.6, 6.1, 5.4); table.rotation.y = Math.PI / 4; table.visible = false; add(table);
  anim.push((t, w) => {
    if (!w.done) won = null; else if (won === null) won = t;
    const k = won === null ? 0 : ease((t - won) / 1.4 - 0.4);
    table.visible = k > 0.001; table.scale.setScalar(Math.max(0.001, k * 1.25));
    sky.material.uniforms.base.value = 0.22 - 0.3 * k;
  });
}

// 通ると穂先に赤い絵の具がつく筆
function check(c, i, kit) {
  const g = new THREE.Group(), handle = meshOf([at(tint(new THREE.CylinderGeometry(0.07, 0.04, 0.9, 7), '#b8743a'), [0, 0.45, 0]), at(tint(new THREE.CylinderGeometry(0.085, 0.075, 0.2, 7), '#c8ccd8'), [0, 0.98, 0])], painted());
  const tip = (hex) => { const m = outlined(new THREE.Mesh(tint(new THREE.ConeGeometry(0.11, 0.42, 8), hex), painted()), 1.1); m.position.y = 1.29; return m; };
  const off = tip('#f4f0e4'), on = tip('#d8382a'); g.add(handle, off, on); g.position.set(c.x + 0.4, c.h, c.z + 0.4); g.rotation.z = 0.12;
  kit.anim.push((t, w) => { const lit = w.checkIndex >= i; on.visible = lit; off.visible = !lit; });
  return g;
}
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, list = [], r = rng(4);
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, R = 1.25 + (i % 2) * 0.28; list.push(at(tint(new THREE.BoxGeometry(0.34, 0.03, 0.1), pick(r, ['#c8382a', '#e06a26', '#eeb83a', '#3c5ca8'])), [cx + Math.cos(a) * R, G.h + 0.03, cz + Math.sin(a) * R], [0, -a + 0.9, 0])); }
  g.add(meshOf(list, painted(), false));
  const leaf = fruit('apple', 0.3, 2); g.add(leaf); kit.anim.push((t, w) => { leaf.position.set(cx - 0.9, G.h + 1.5 + Math.sin(t * 2) * 0.2, cz - 0.9); leaf.rotation.y = t; leaf.visible = !w.done; });
  return g;
}

// 面の下の色。塗り残しを縁に残し、ひだの谷は青くする
const WHITE = '#ffffff';
function paint(s, u, v, p) {
  const k = s.skin || s.mat;
  if (k === 'cloth') {
    // 折り目の斜面。波の傾きで光と影に分ける
    const c = Math.cos(u * 30 + v * 3);
    return v < 0.08 || v > 0.92 ? '#a898d4' : c > 0.35 ? '#fff0bc' : c < -0.7 ? '#86a0dc' : c < -0.35 ? '#a8d0b8' : c < 0 ? '#d4ccec' : '#fff8dc';
  }
  if (k.startsWith('plane')) return v < 0.07 || v > 0.93 ? '#5a62b0' : u < 0.05 ? '#fffdf4' : (u * 3 + v * 2) % 1 < 0.33 ? '#d8d4f0' : WHITE;
  return v < 0.1 || v > 0.9 ? '#e4c8b8' : WHITE;
}

// ───── 空と光
// 朝、昼、蝉の午後、夕方の青。奥へ進むほど日が傾く
const HOURS = [
  { z: 76, haze: '#e8d9b8', sun: '#fff0cc', power: 2.6 },
  { z: 57, haze: '#d4e0e0', sun: '#fffaf0', power: 3.0 },
  { z: 43, haze: '#ecd49c', sun: '#ffd890', power: 3.0 },
  { z: 26, haze: '#d8b8a0', sun: '#ffc080', power: 2.7 },
  { z: 8, haze: '#8ea4cc', sun: '#c8d4ff', power: 2.3 },
];
const h0 = new THREE.Color(), h1 = new THREE.Color();
let wonAt = null, home = null, skyU = null;
function mood(t, w, { sun, haze, camera }) {
  const b = w.ball; let i = 0; while (i < HOURS.length - 2 && b.z < HOURS[i + 1].z) i++;
  const A = HOURS[i], B = HOURS[i + 1], q = ease((A.z - b.z) / (A.z - B.z));
  haze.color.copy(h0.set(A.haze).lerp(h1.set(B.haze), q)); sun.color.copy(h0.set(A.sun).lerp(h1.set(B.sun), q)); sun.intensity = A.power + (B.power - A.power) * q;
  // 布の谷と山では引いて、大きな形を見せる
  const bell = (z, w2) => Math.exp(-(((b.z - z) / w2) ** 2));
  if (!w.done) wonAt = null; else if (wonAt === null) wonAt = t;
  const end = wonAt === null ? 0 : ease((t - wonAt) / 2);
  camera.fov = 30 + 5 * bell(68, 7) + 5 * bell(48, 5) + 6 * bell(14, 10) + 10 * end; camera.updateProjectionMatrix();
  // game.js は面を読み込むたびにカメラを置き直す
  if (end > 0) { home ||= camera.position.clone(); const d = home.length(); camera.position.set(1, 0.98 - 0.64 * end, 1).setLength(d * (1 + 0.05 * end)); } else if (home) { camera.position.copy(home); home = null; }
  camera.lookAt(0, 0.6 * bell(14, 10) + 2.4 * end, 0);
  if (skyU) skyU.cut.value = camera.position.length() + (w.ball.z > 58 ? 10.5 : 10);
}

export default {
  ground: GROUND, dust: [0.1, 0.12, '#fff4d8'],
  floor: { main: [WHITE, '#f4eee4'], table: [WHITE, '#f2e8dc'], lawn: [WHITE, '#f0ecd8'], station: [WHITE, '#f4e4d4'], slide: [WHITE, '#eee0e4'], cloud: [WHITE, '#eef0ff'] },
  rail: { color: '#3a4a92', roughness: 0.7 },
  trim: null,
  skirt: 1.1, thick: 0.28,
  mat: (name) => floorMat(name),
  side: (name) => sideMat(name),
  sheet: (s, kit) => (s.skin?.startsWith('plane') ? sheetMesh(s, floorMat(s.skin), sideMat(s.skin), kit.anim, 0.45, (u, v, p) => paint(s, u, v, p)) : null),
  paint,
  rails(rails) {
    const r = rng(77), o = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial(), rails.length), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a), c = new THREE.Color();
    rails.forEach((q, i) => {
      const soil = q.c[2] > 27 && q.c[2] < 57;
      M.makeBasis(v(q.u).multiplyScalar(q.e[0] * (0.8 + r() * 0.25)), v(q.v).multiplyScalar(soil ? 0.07 : 0.04), v(q.w).multiplyScalar(soil ? 0.07 : 0.04))
        .setPosition(v(q.c).addScaledVector(v(q.v), q.e[1]));
      o.setMatrixAt(i, M); o.setColorAt(i, c.set(soil ? '#6e3c24' : '#2c3a82'));
    });
    return o;
  },
  mover, goal, check, build, mood,
  sky(g, W, H) {
    const r = rng(5); g.save(); g.scale(W, H); g.fillStyle = '#e4e4d8'; g.fillRect(0, 0, 1, 1);
    for (let i = 0; i < 520; i++) { const y = r(); hatch(g, r, r(), y, -0.85 + (r() - 0.5) * 0.4, 0.06 + r() * 0.06, 0.008, pick(r, y < 0.55 ? ['#8fb0c8', '#a8c4d0', '#7a96bc', '#b8cccc', '#9a9ac4'] : ['#d8d4b0', '#b8ccc0', '#e8dcb8']), 6); }
    g.restore();
  },
};
