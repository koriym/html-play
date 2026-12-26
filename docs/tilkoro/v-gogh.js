// ゴッホの絵の世界の見た目。すべて短い筆あとを重ねて描き、場所ごとに色の組を変える
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, FACE = Math.PI / 4, GROUND = -1.2;
const clamp = (q) => Math.min(1, Math.max(0, q));
const made = {};
const once = (k, f) => (made[k] ||= f());

// ───── 筆
// 一筆。下に影、上に盛り上がりの明るい線を引く。座標は呼ぶ側の単位
const dab = (g, x, y, a, len, w, col) => {
  const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2, bx = -dy * 0.22, by = dx * 0.22;
  const line = (ox, oy, lw, c, al) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x - dx + ox, y - dy + oy); g.quadraticCurveTo(x + bx + ox, y + by + oy, x + dx + ox, y + dy + oy); g.stroke(); };
  g.lineCap = 'round';
  line(w * 0.28, w * 0.38, w * 1.05, '#08102a', 0.45);
  line(0, 0, w, col, 1);
  line(-w * 0.18, -w * 0.22, w * 0.26, '#fff6d0', 0.34);
  g.globalAlpha = 1;
};
const pick = (r, a) => a[Math.floor(r() * a.length)];
// 継ぎ目の出ない筆あと模様。flow(x,y) は向き（0〜1 の座標）
const strokes = (name, base, cols, flow, { n = 900, len = 0.085, w = 0.022, size = 512, extra } = {}) => once('tex-' + name, () => canvasTex(size, (g, s) => {
  const r = rng(name.length * 977 + name.charCodeAt(0));
  g.scale(s, s); g.fillStyle = base; g.fillRect(0, 0, 1, 1);
  for (let i = 0; i < n; i++) {
    const x = r(), y = r(), a = flow(x, y) + (r() - 0.5) * 0.35, L = len * (0.6 + r() * 0.8), c = pick(r, cols), ww = w * (0.7 + r() * 0.6);
    for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) if (Math.abs(x + ox - 0.5) < 0.5 + L && Math.abs(y + oy - 0.5) < 0.5 + L) dab(g, x + ox, y + oy, a, L, ww, c);
  }
  extra?.(g, r);
}));
const wavy = (base, amp, k = 2) => (x, y) => base + amp * Math.sin(TAU * (x * k + Math.sin(TAU * y) * 0.3));

const PAL = {
  room: ['#e2a232', '#c8801e', '#f2c34e', '#8f7a2c', '#d99230', '#6f8a4a'],
  petal: ['#ffd21e', '#f7b510', '#ffe46a', '#e58a0c', '#f9c81a', '#3d9a8a'],
  straw: ['#f6c21c', '#e9a012', '#ffdc55', '#c87a0c', '#ffe98a', '#4f6fd0'],
  cobble: ['#e98a2e', '#c8543a', '#f2b04a', '#5a58b8', '#38409a', '#d9708a', '#f6c860'],
  quay: ['#1e3f9a', '#2f62b8', '#15276e', '#4a86c8', '#142a80', '#f0a030'],
  night: ['#1a3aa0', '#2c5cc8', '#5a94e0', '#112270', '#88c0ea', '#e8d040'],
  moon: ['#ffe24a', '#ffd01a', '#fff29a', '#f4ae10', '#fffbe0', '#8fc0e8'],
};
const TEX = {
  table: () => strokes('room', '#b9791e', PAL.room, (x) => Math.PI / 2 + 0.12 * Math.sin(TAU * x * 3), { n: 1100, len: 0.11, w: 0.02, extra: (g) => { g.fillStyle = 'rgba(46,60,30,.85)'; for (let i = 0; i < 6; i++) { g.fillRect(i / 6, 0, 0.007, 1); g.fillRect(i / 6 + 0.02, (i * 0.37) % 1, 0.14, 0.007); } } }),
  petal: () => strokes('petal', '#e7a312', PAL.petal, wavy(0.8, 0.9, 1), { n: 1000 }),
  straw: () => strokes('straw', '#d9920e', PAL.straw, wavy(-1.25, 0.5, 3), { n: 1200, len: 0.12, w: 0.017 }),
  wheat: () => strokes('wheat', '#dc930c', PAL.straw, (x, y) => 0.25 * Math.sin(TAU * (x * 2 + y * 2)), { n: 1100, len: 0.17, w: 0.02 }),
  parlor: () => strokes('cobble', '#2c2a68', PAL.cobble, (x, y) => 0.9 * Math.sin(TAU * x * 2) * Math.cos(TAU * y * 2), { n: 850, len: 0.055, w: 0.033 }),
  station: () => strokes('quay', '#14286c', PAL.quay, wavy(0, 0.35, 2), { n: 900, len: 0.1 }),
  cloud: () => strokes('night', '#14307e', PAL.night, wavy(0, 1.4, 1), { n: 1000 }),
  moon: () => strokes('moonf', '#f8c218', PAL.moon, (x, y) => Math.atan2(y - 0.5, x - 0.5) + Math.PI / 2, { n: 1100 }),
  wallRoom: () => strokes('wallRoom', '#4d62b8', ['#5f76c8', '#4356ac', '#7c90d8', '#6a5cb0', '#8aa6dc'], wavy(Math.PI / 2, 0.2, 4), { n: 1000 }),
  wallWheat: () => strokes('wallWheat', '#9a6010', ['#c8821a', '#8a520c', '#e0a428', '#2e4aa0'], () => Math.PI / 2, { n: 600, len: 0.15 }),
  wallTeal: () => strokes('wallTeal', '#1f6a62', ['#2f8a7a', '#3fa08a', '#185550', '#e0b020', '#64b8a0'], () => Math.PI / 2, { n: 700, len: 0.13 }),
  wallNight: () => strokes('wallNight', '#122060', ['#1c3690', '#0e1a58', '#3a62b0', '#2a2070', '#e09028'], () => Math.PI / 2, { n: 700, len: 0.13 }),
};
const paintMat = (map, extra = {}) => phys({ map, bumpMap: map, bumpScale: 2.6, roughness: 0.56, clearcoat: 0.25, clearcoatRoughness: 0.45, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.2, ...extra });
const floorMat = (k) => once('floor-' + k, () => paintMat((TEX[k] || TEX.table)(), { vertexColors: true }));
const WALL = { table: 'wallRoom', main: 'wallRoom', petal: 'wallTeal', straw: 'wallWheat', wheat: 'wallWheat', parlor: 'wallNight', station: 'wallNight', cloud: 'wallNight', moon: 'wallWheat' };
const wallMat = (k) => once('wall-' + k, () => paintMat(TEX[WALL[k] || 'wallNight'](), { side: THREE.DoubleSide }));

// 単色の絵の具
const oil = (c, e = 0.18, rough = 0.5) => once('oil-' + c + e, () => phys({ color: c, roughness: rough, clearcoat: 0.3, emissive: c, emissiveIntensity: e }));
const glow = (c, k = 2) => once('glow-' + c + k, () => new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), toneMapped: false }));
const painted = () => once('painted', () => phys({ roughness: 0.55, clearcoat: 0.3, vertexColors: true, emissive: '#000' }));

// ───── 形
const O = new THREE.Object3D();
const place = (p, rot, s) => { O.position.set(...p); O.rotation.set(...(rot || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const col = new THREE.Color();
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3); col.set(c);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const part = (g, c, p = [0, 0, 0], rot, s) => tint(g, c).applyMatrix4(place(p, rot, s));
const joined = (list, m = painted()) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; return o; };
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
const orb = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
const many = (g, m, list, live = false) => {
  const o = new THREE.InstancedMesh(g, m, list.length);
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, col.set(q.c)); });
  o.frustumCulled = !live; o.castShadow = o.receiveShadow = true; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = (() => { const b = new THREE.Vector3(1, 0.98, 1).normalize(), x = new THREE.Vector3(1, 0, -1).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// 盛り上がった一筆。稜線の片側を明るく、反対を暗くする。R を与えると半径 R の弧になる
const ridge = (len, wid, h, { R = 0, rise = 0, n = 5 } = {}) => {
  const P = [], C = [], rows = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, k = Math.sin(Math.PI * (0.07 + 0.86 * u)) ** 0.55, a = R ? (u - 0.5) * len / R : 0;
    const c = R ? [Math.cos(a) * R, (u - 0.5) * rise, Math.sin(a) * R] : [(u - 0.5) * len, 0, 0], o = R ? [Math.cos(a), 0, Math.sin(a)] : [0, 0, 1];
    rows.push([[c[0] - o[0] * wid * k / 2, c[1], c[2] - o[2] * wid * k / 2], [c[0], c[1] + h * k, c[2]], [c[0] + o[0] * wid * k / 2, c[1], c[2] + o[2] * wid * k / 2]]);
  }
  for (let i = 0; i < n; i++) for (const [j, v] of [[0, 1.18], [1, 0.66]]) {
    const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j], d = rows[i + 1][j + 1];
    for (const q of [a, b, c, c, b, d]) { P.push(...q); C.push(v, v, v); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
};
const impasto = () => once('impasto', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
// 紡錘の一筆(8 三角)。葉や花に数を使う
const spindle = (w, len) => new THREE.OctahedronGeometry(1).scale(w, len, w);

// 渦を巻く星の光。透けた縁を持つ円
const starTex = (name, core, rings) => once('star-' + name, () => canvasTex(256, (g, s) => {
  const r = rng(name.length * 31 + 7); g.scale(s, s);
  for (let k = 0; k < rings.length; k++) {
    const R = 0.46 - k * (0.46 / rings.length);
    const n = Math.round(R * 90);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.2 + k; dab(g, 0.5 + Math.cos(a) * R, 0.5 + Math.sin(a) * R, a + Math.PI / 2 + 0.25, 0.09, 0.028, rings[k]); }
  }
  g.fillStyle = core; g.beginPath(); g.arc(0.5, 0.5, 0.09, 0, TAU); g.fill();
}));
const starMat = (name, core, rings, k = 1.5) => once('starm-' + name, () => new THREE.MeshBasicMaterial({ map: starTex(name, core, rings), color: new THREE.Color(k, k, k), transparent: true, alphaTest: 0.05, depthWrite: false, toneMapped: false }));
const YSTAR = () => starMat('y', '#ffffff', ['#4a86d8', '#9fd0ee', '#f8e060', '#ffd21a', '#fff6b0'], 1.25);
const LAMP = () => starMat('lamp', '#fffbe0', ['#c8641a', '#f09020', '#ffc030', '#ffe890'], 1.4);
const disc = (m, size, p) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(size, size), m)); o.quaternion.copy(FACING); o.position.set(...p); return o; };

// ───── 立てた絵。座標は世界の単位で、下の端が y=0
const canvasPanel = (name, W, H, draw) => once('panel-' + name, () => {
  const t = canvasTex(1024, (g, s) => { g.scale(s / W, s / H); draw(g, rng(name.length * 53 + 11), W, H); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
});
// 領域を筆で埋める
const fill = (g, r, x0, y0, w, h, cols, flow, len, wid, density = 1.5) => {
  const n = Math.round(w * h / (len * wid) * density);
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.fillStyle = cols[0]; g.fillRect(x0, y0, w, h);
  for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h; dab(g, x, y, flow(x, y) + (r() - 0.5) * 0.3, len * (0.6 + r() * 0.8), wid * (0.7 + r() * 0.6), pick(r, cols)); }
  g.restore();
};
const circleFill = (g, r, cx, cy, R, cols, len, wid) => {
  g.fillStyle = cols[0]; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  for (let q = R; q > wid; q -= wid * 1.05) for (let a = r(); a < TAU; a += len * 0.8 / q) dab(g, cx + Math.cos(a) * q, cy + Math.sin(a) * q, a + Math.PI / 2, len, wid, pick(r, cols));
};
// 星月夜の空。渦と星を、流れに沿う筆で描く
const nightSky = (g, r, W, H, { moon = true, stars = 9 } = {}) => {
  const eyes = [[W * 0.36, H * 0.36, H * 0.24, 1], [W * 0.66, H * 0.46, H * 0.2, -1]];
  const flow = (x, y) => {
    let vx = 1, vy = 0.35 * Math.sin(x * 0.7);
    for (const [ex, ey, R, d] of eyes) { const dx = x - ex, dy = y - ey, q = Math.hypot(dx, dy) || 1, k = Math.exp(-((q / R) ** 2)) * 5; vx += -dy / q * d * k; vy += dx / q * d * k; }
    return Math.atan2(vy, vx);
  };
  fill(g, r, 0, 0, W, H, ['#173590', '#2450b4', '#1b3c9c', '#3a70cc', '#10236c', '#5e9ade'], flow, 0.55, 0.12, 1.5);
  for (const [ex, ey, R, d] of eyes) for (let q = R * 0.95; q > 0.2; q -= 0.14) for (let a = 0; a < TAU * 0.86; a += 0.42 / q) {
    const rr = q * (0.55 + 0.45 * a / TAU), b = a * d + q * 2.4;
    dab(g, ex + Math.cos(b) * rr, ey + Math.sin(b) * rr, b + Math.PI / 2, 0.45, 0.11, pick(r, q < R * 0.4 ? ['#eaf4c8', '#bfe4ec', '#ffffff'] : ['#7ab4e8', '#aedaee', '#3c74d0', '#e8ecb0']));
  }
  for (let i = 0; i < stars; i++) { const x = W * (0.04 + 0.92 * r()), y = H * (0.05 + 0.5 * r()), R = 0.32 + r() * 0.35; circleFill(g, r, x, y, R * 1.7, ['#4a82d4', '#8ec8ea', '#cfe8d8'], 0.3, 0.09); circleFill(g, r, x, y, R, ['#ffd21a', '#ffe860', '#fff8b0'], 0.22, 0.08); }
  if (moon) { const x = W * 0.87, y = H * 0.17; circleFill(g, r, x, y, 1.9, ['#c8c060', '#e8c830', '#f8e070'], 0.4, 0.13); circleFill(g, r, x, y, 1.1, ['#ffb808', '#ffd21a'], 0.34, 0.14); g.fillStyle = '#d8a428'; g.beginPath(); g.arc(x - 0.45, y - 0.3, 0.75, 0, TAU); g.fill(); circleFill(g, r, x - 0.45, y - 0.3, 0.6, ['#e8b828', '#f4cc40'], 0.25, 0.09); }
  // 下の端の青い丘
  const hill = (x) => H * (0.82 + 0.05 * Math.sin(x * 0.55) + 0.03 * Math.sin(x * 1.3));
  g.save(); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 0.3) g.lineTo(x, hill(x)); g.lineTo(W, H); g.clip();
  fill(g, r, 0, H * 0.7, W, H * 0.3, ['#12265e', '#1d3c7a', '#2c5c8a', '#0d1c48', '#2a4a50'], (x) => Math.atan(0.3 * Math.cos(x * 0.55)), 0.4, 0.1); g.restore();
};

const PANEL = {
  room: () => canvasPanel('room', 8.4, 6, (g, r, W, H) => {
    fill(g, r, 0, 0, W, H, ['#5a70c4', '#4a5eb4', '#7288d4', '#6a62b4', '#90aee0'], (x) => Math.PI / 2 + 0.15 * Math.sin(x * 3), 0.34, 0.08);
    // 窓
    g.fillStyle = '#3c5a20'; g.fillRect(3.2, 0.7, 2.1, 2.5);
    fill(g, r, 3.38, 0.88, 1.74, 2.14, ['#8ec858', '#b8dc70', '#5a9c48', '#e8e890', '#6cb0b0'], () => 1.2, 0.22, 0.07);
    g.fillStyle = '#d88a18'; g.fillRect(4.19, 0.8, 0.13, 2.3); g.fillRect(3.3, 1.9, 1.9, 0.13);
    for (const [x, y, w, h, cols] of [[0.5, 0.9, 1.0, 1.25, ['#e8a040', '#c86030', '#8a4020']], [1.8, 0.9, 1.0, 1.25, ['#48a878', '#88c890', '#2a6a60']], [6.1, 0.7, 1.5, 1.1, ['#88b848', '#d8c848', '#58883a']], [6.3, 2.2, 1.1, 0.9, ['#e87858', '#f0c090', '#a84838']]]) {
      g.fillStyle = '#2a1c10'; g.fillRect(x - 0.02, y + 0.08, w + 0.16, h + 0.12); g.fillStyle = '#e8a820'; g.fillRect(x - 0.1, y - 0.1, w + 0.2, h + 0.2);
      fill(g, r, x, y, w, h, cols, () => r() * 3, 0.2, 0.07);
    }
  }),
  door: () => canvasPanel('door', 6.4, 6, (g, r, W, H) => {
    fill(g, r, 0, 0, W, H, ['#6076c8', '#4c60b4', '#788cd4', '#5a9ab0'], () => Math.PI / 2, 0.34, 0.08);
    g.fillStyle = '#25306a'; g.fillRect(0.6, 0.8, 2.0, 5.2); fill(g, r, 0.75, 0.95, 1.7, 5.05, ['#3e78a8', '#5a96b8', '#2e5c90', '#78b0b8'], () => Math.PI / 2, 0.45, 0.1);
    g.fillStyle = '#e8b830'; g.beginPath(); g.arc(2.15, 3.5, 0.12, 0, TAU); g.fill();
    g.fillStyle = '#c87818'; g.fillRect(3.3, 1.2, 2.6, 0.16);
    for (const [x, c] of [[3.6, ['#f0e8c8', '#d8d0a8']], [4.45, ['#c8402a', '#e86838']], [5.3, ['#48883a', '#70a848']]]) fill(g, r, x, 1.36, 0.6, 1.7, c, () => 1.5, 0.3, 0.09);
  }),
  sunfield: () => canvasPanel('sunfield', 13, 7, (g, r, W, H) => {
    fill(g, r, 0, 0, W, H, ['#2f9a92', '#46b4a4', '#247a80', '#6ac4b0', '#1f6878'], (x, y) => 0.6 * Math.sin(x * 0.9 + y), 0.45, 0.11);
    fill(g, r, 0, H * 0.82, W, H * 0.18, ['#d89018', '#f0b020', '#b87010'], () => 0.05, 0.6, 0.12);
    for (let i = 0; i < 15; i++) {
      const x = (i + 0.3 + r() * 0.5) * W / 15, y = H * (0.3 + r() * 0.45), R = 0.42 + r() * 0.28;
      for (let k = 0; k < 14; k++) dab(g, x + (r() - 0.5) * 0.1, y + (H - y) * k / 14, Math.PI / 2 + 0.2 * Math.sin(k), 0.45, 0.11, pick(r, ['#4a7a20', '#6a9a28', '#365c18']));
      for (let k = 0; k < 4; k++) dab(g, x + (k & 1 ? 0.35 : -0.35), y + 0.9 + k * 0.45, (k & 1 ? -0.5 : 3.6), 0.6, 0.22, '#58902a');
      for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 18; k++) { const a = k / 18 * TAU + ring * 0.17, q = R * (1.25 - ring * 0.25); dab(g, x + Math.cos(a) * q, y + Math.sin(a) * q, a, R * 0.8, R * 0.22, pick(r, ['#ffd414', '#ffb808', '#ffe458', '#f09008'])); }
      circleFill(g, r, x, y, R * 0.75, i % 3 ? ['#8a4a10', '#b06a14', '#5a2c08', '#d89020'] : ['#4a6a20', '#7a8a28', '#c8a820'], 0.16, 0.07);
    }
  }),
  cafe: () => canvasPanel('cafe', 10, 8, (g, r, W, H) => {
    // 右上は星空、左は黄色い灯の店
    fill(g, r, 0, 0, W, H, ['#14277a', '#1f3c9c', '#0e1c5c', '#2c52ac'], (x, y) => 0.7 * Math.sin(x + y * 1.3), 0.45, 0.11);
    for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * H * 0.34, R = 0.08 + r() * 0.12; circleFill(g, r, x, y, R * 2.2, ['#5a8ad0', '#9ac0e0'], 0.12, 0.05); circleFill(g, r, x, y, R, ['#fff4b0', '#ffffff'], 0.08, 0.05); }
    fill(g, r, 0, H * 0.36, W * 0.72, H * 0.64, ['#f8b018', '#ffce30', '#e88c0c', '#ffe468', '#c8d040'], (x) => Math.PI / 2 + 0.1 * Math.sin(x * 4), 0.42, 0.1);
    // 張り出した日よけ
    g.save(); g.beginPath(); g.moveTo(0, H * 0.3); g.lineTo(W * 0.66, H * 0.3); g.lineTo(W * 0.78, H * 0.47); g.lineTo(0, H * 0.47); g.clip();
    fill(g, r, 0, H * 0.28, W * 0.8, H * 0.22, ['#ffd828', '#ffb810', '#fff070', '#e8900c'], () => 1.1, 0.5, 0.11); g.restore();
    for (const [x, w] of [[0.6, 1.3], [2.7, 1.1], [4.6, 1.4]]) {
      g.fillStyle = '#3a2a60'; g.fillRect(x - 0.12, H * 0.55, w + 0.24, H * 0.45);
      fill(g, r, x, H * 0.57, w, H * 0.43, ['#ff9818', '#ffc040', '#d85810', '#ffe080'], () => Math.PI / 2, 0.35, 0.09);
      g.fillStyle = '#4a2c50'; g.fillRect(x + w / 2 - 0.05, H * 0.57, 0.1, H * 0.43); g.fillRect(x, H * 0.72, w, 0.09);
    }
    fill(g, r, W * 0.72, H * 0.45, W * 0.28, H * 0.55, ['#1c2a70', '#2a3c8a', '#101a48', '#3a2a68'], () => Math.PI / 2, 0.4, 0.11);
    for (let y = H * 0.56; y < H * 0.92; y += 0.8) for (let x = W * 0.76; x < W - 0.3; x += 0.75) { g.fillStyle = r() < 0.6 ? '#ffc030' : '#6ab0c0'; g.fillRect(x, y, 0.28, 0.38); }
  }),
  rhone: () => canvasPanel('rhone', 16, 7, (g, r, W, H) => {
    fill(g, r, 0, 0, W, H * 0.62, ['#12246c', '#1d3890', '#0c1850', '#284ca0', '#1c5a80'], (x, y) => 0.25 * Math.sin(x * 0.6 + y), 0.6, 0.14);
    // 北斗の七つ星
    for (const [x, y] of [[2.2, 1.4], [3.8, 1.0], [5.2, 1.5], [6.6, 2.0], [8.4, 1.7], [9.2, 2.9], [7.4, 3.1], [12.5, 0.9], [14.4, 2.3]]) { circleFill(g, r, x, y, 0.45, ['#4a78b8', '#88c0c8'], 0.2, 0.07); circleFill(g, r, x, y, 0.18, ['#fff088', '#ffffff'], 0.12, 0.07); }
    fill(g, r, 0, H * 0.6, W, H * 0.08, ['#2a2c70', '#4a3c80', '#182058'], () => 0, 0.5, 0.09);
    fill(g, r, 0, H * 0.68, W, H * 0.32, ['#1a3688', '#102268', '#2a58a0', '#0a1650'], () => 0, 0.55, 0.09);
    for (let x = 0.5; x < W; x += 1.15) {
      circleFill(g, r, x, H * 0.62, 0.2, ['#ffb020', '#ffe070'], 0.12, 0.07);
      for (let y = H * 0.68; y < H; y += 0.15) dab(g, x + 0.14 * Math.sin(y * 9 + x), y, 0, 0.55 * (1 - (y - H * 0.68) / H), 0.09, pick(r, ['#ffb828', '#f89818', '#ffe068']));
    }
  }),
  starryL: () => canvasPanel('starryL', 20, 17, (g, r, W, H) => nightSky(g, r, W, H, { moon: false, stars: 8 })),
  starryR: () => canvasPanel('starryR', 22, 17, (g, r, W, H) => nightSky(g, r, W, H, { moon: true, stars: 10 })),
};
// 額に入れて立てた一枚
const board = (tex, w, h, p, ry, framed = true) => {
  const g = new THREE.Group(), m = once('board-' + tex.uuid, () => new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.96, 0.96, 0.96), side: THREE.DoubleSide }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); face.position.y = h / 2; g.add(face);
  if (framed) { const list = [], t = 0.22; for (const [x, y, a, b] of [[0, -t / 2, w + t * 2, t], [0, h + t / 2, w + t * 2, t], [-w / 2 - t / 2, h / 2, t, h], [w / 2 + t / 2, h / 2, t, h]]) list.push(part(block(a, b, 0.3), '#d89418', [x, y, 0]), part(block(a * 0.96 + 0.01, b * 0.45, 0.34), '#ffd860', [x, y, 0])); g.add(joined(list)); }
  g.position.set(...p); g.rotation.y = ry; return g;
};
// くぐる額。中の道幅 w、高さ h。向きは道に直角
const gate = (w, h) => once('gate-' + w + h, () => {
  const list = [], t = 0.34;
  for (const s of [-1, 1]) { list.push(part(block(t, h + t, t), '#c8860c', [0, h / 2, s * (w / 2 + t / 2)]), part(block(t * 0.5, h, t * 1.15), '#ffd040', [0, h / 2, s * (w / 2 + t / 2)])); }
  list.push(part(block(t, t, w + t * 2), '#c8860c', [0, h + t / 2, 0]), part(block(t * 1.15, t * 0.5, w + t * 2), '#ffd040', [0, h + t / 2, 0]));
  for (let z = -w / 2; z <= w / 2 + 0.01; z += w / 10) list.push(part(orb(0.11, 8, 6), '#ffe890', [0, h + t * 1.1, z]));
  for (const s of [-1, 1]) { for (let y = 0.4; y < h; y += 0.45) list.push(part(orb(0.09, 8, 6), '#ffe890', [0, y, s * (w / 2 + t * 1.05)])); list.push(part(orb(0.3, 10, 8), '#ffd040', [0, h + t / 2, s * (w / 2 + t / 2)])); }
  return mergeGeometries(list);
});

// ───── ひまわり
const flowerTex = () => once('flower', () => canvasTex(512, (g, s) => {
  const r = rng(5); g.scale(s, s);
  for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 30; k++) { const a = k / 30 * TAU + ring * 0.1, q = 0.4 - ring * 0.055; dab(g, 0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q, a, 0.16, 0.042, pick(r, ['#ffd414', '#ffb808', '#ffe458', '#f08c04'])); }
  circleFill(g, r, 0.5, 0.5, 0.27, ['#8a4a10', '#b06a14', '#5a2c08', '#d89020', '#6a7a20'], 0.055, 0.022);
  circleFill(g, r, 0.5, 0.5, 0.1, ['#4a5a18', '#c8a820', '#3a2004'], 0.04, 0.018);
}));
const petalGeo = () => once('petal', () => { const q = new THREE.ConeGeometry(0.16, 0.62, 6); q.scale(1, 1, 0.3); q.rotateZ(-Math.PI / 2); q.translate(0.31, 0, 0); return tint(q, '#ffffff'); });
const sunflower = (R, y0) => {
  const g = new THREE.Group(), face = new THREE.Mesh(new THREE.CircleGeometry(R, 56).rotateX(-Math.PI / 2), once('flowerM', () => paintMat(flowerTex(), { side: THREE.DoubleSide })));
  face.position.y = 0.006; face.receiveShadow = true;
  const n = Math.round(R * 14), list = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; list.push({ p: [Math.cos(a) * R * 0.9, -0.09 - (i & 1) * 0.07, -Math.sin(a) * R * 0.9], r: [0, a, -0.06], s: 0.8 + (i % 3) * 0.14, c: ['#ffcf10', '#ffa808', '#ffe040'][i % 3] }); }
  const body = joined([part(pole(R * 0.96, R * 0.55, 0.34, 32), '#b86c0c', [0, -0.175, 0]), part(pole(0.16, 0.24, y0, 8), '#4a7a1c', [0, -y0 / 2 - 0.3, 0]), ...[0, 1, 2, 3].map((k) => part(orb(1, 10, 6), '#5c9428', [Math.cos(k * 1.7) * 0.75, -1.1 - k * 0.6, Math.sin(k * 1.7) * 0.75], [0, -k * 1.7, 0.35], [0.8, 0.09, 0.4]))]);
  g.add(face, many(petalGeo(), painted(), list), body); return g;
};
// 花びんに挿した大きな束
const vase = (to, p, s) => {
  const X = place(p, [0, 0, 0], s).clone(), add = (g, c, q, rot, k) => to.push(part(g, c, q, rot, k).applyMatrix4(X));
  add(pole(0.7, 0.5, 1.3, 16), '#e8a820', [0, 0.65, 0]); add(pole(0.55, 0.72, 0.5, 16), '#f8d860', [0, 1.55, 0]); add(new THREE.TorusGeometry(0.71, 0.08, 6, 20), '#2858b0', [0, 1.3, 0], [Math.PI / 2, 0, 0]);
  const r = rng(8);
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4, q = k ? 0.6 + (k % 3) * 0.35 : 0, x = Math.cos(a) * q, z = Math.sin(a) * q * 0.7, y = 3.3 - q * 0.6 + r() * 0.5;
    add(pole(0.06, 0.06, y - 1.6, 6), '#4a7a20', [x * 0.5, (y + 1.6) / 2, z * 0.5], [z * 0.2, 0, -x * 0.2]);
    const face = new THREE.Vector3(1, 0.7, 1).normalize(), qt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), face), e = new THREE.Euler().setFromQuaternion(qt);
    add(orb(0.3, 12, 8), k % 3 ? '#7a3c08' : '#5a7a1c', [x, y, z], [e.x, e.y, e.z], [1, 0.5, 1]);
    for (let i = 0; i < 13; i++) { const b = i / 13 * TAU, v = new THREE.Vector3(Math.cos(b), 0, Math.sin(b)).applyQuaternion(qt); const eq = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); add(new THREE.ConeGeometry(0.11, 0.42, 5), ['#ffcf10', '#ffa808', '#ffe040'][(i + k) % 3], [x + v.x * 0.42, y + v.y * 0.42, z + v.z * 0.42], [eq.x, eq.y, eq.z]); }
  }
};

// ───── 動くもの
const MOVER = {
  chair: (m) => {
    const list = [], seat = 0.62, c = '#f0a818', d = '#b86c08';
    for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) list.push(part(pole(0.055, 0.045, seat, 8), d, [x, seat / 2, z]));
    list.push(part(block(0.76, 0.1, 0.76), '#c8c040', [0, seat, 0]));
    for (const z of [-0.3, 0.3]) list.push(part(pole(0.055, 0.055, 0.85, 8), c, [-0.32, seat + 0.42, z]));
    for (let k = 0; k < 3; k++) list.push(part(block(0.07, 0.11, 0.62), c, [-0.32, seat + 0.22 + k * 0.27, 0]));
    return joined(list);
  },
  stool: (m) => joined([part(pole(m.r, m.r * 0.9, 0.14, 18), '#f0a818', [0, m.tall - 0.1, 0]), ...[0, 1, 2].map((k) => part(pole(0.06, 0.08, m.tall - 0.1, 8), '#b86c08', [Math.cos(k * 2.1) * m.r * 0.6, m.tall / 2 - 0.05, Math.sin(k * 2.1) * m.r * 0.6])), part(orb(0.2, 12, 8), '#c83820', [0, m.tall + 0.1, 0], null, [1, 0.6, 1])]),
  pitcher: (m) => joined([part(new THREE.LatheGeometry([[0.01, 0], [0.26, 0.02], [0.36, 0.22], [0.25, 0.46], [0.19, 0.56], [0.27, 0.66]].map((q) => new THREE.Vector2(...q)), 18), '#3c78d0'), part(new THREE.TorusGeometry(0.17, 0.045, 6, 14), '#88c8e8', [0.34, 0.38, 0]), part(new THREE.TorusGeometry(0.3, 0.035, 6, 20), '#f0f4e0', [0, 0.22, 0], [Math.PI / 2, 0, 0], 1.18)]),
  cafetable: (m) => joined([part(pole(m.r, m.r, 0.1, 22), '#e8f0d8', [0, m.tall, 0]), part(new THREE.TorusGeometry(m.r, 0.05, 6, 26), '#2a9a78', [0, m.tall, 0], [Math.PI / 2, 0, 0]), part(pole(0.07, 0.07, m.tall, 8), '#2a2450', [0, m.tall / 2, 0]), part(pole(0.3, 0.34, 0.08, 14), '#2a2450', [0, 0.04, 0]), part(pole(0.11, 0.08, 0.2, 10), '#f8c030', [0.14, m.tall + 0.15, 0.08]), part(pole(0.07, 0.11, 0.34, 8), '#c83828', [-0.16, m.tall + 0.22, -0.1])]),
};
const crowGeo = () => once('crow', () => ({
  body: mergeGeometries([part(orb(0.2, 10, 8), '#0c1030', [0, 0, 0], null, [0.8, 0.75, 1.5]), part(orb(0.13, 10, 8), '#141c48', [0, 0.1, 0.3]), part(new THREE.ConeGeometry(0.05, 0.18, 6), '#e8a010', [0, 0.1, 0.47], [Math.PI / 2, 0, 0]), part(new THREE.ConeGeometry(0.14, 0.34, 4), '#0c1030', [0, 0.02, -0.4], [-Math.PI / 2, 0, 0], [1, 1, 0.3])]),
  wing: (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, s * 0.8, 0.03, -0.1, 0, 0, -0.26], 3)); g.computeVertexNormals(); return tint(g, '#2c48a8'); },
}));
const crowOne = (scale) => {
  const C = crowGeo(), g = new THREE.Group(), body = new THREE.Mesh(C.body, painted());
  const m = once('wingM', () => phys({ roughness: 0.5, vertexColors: true, side: THREE.DoubleSide }));
  const wings = [-1, 1].map((s) => new THREE.Mesh(C.wing(s), m)); g.add(body, ...wings); g.scale.setScalar(scale); g.userData.wings = wings; body.castShadow = true; return g;
};
const flap = (g, a) => g.userData.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * a; });

function mover(m, kit) {
  const o = new THREE.Group();
  if (m.type === 'disc') {
    const f = sunflower(m.r, m.y - GROUND - 0.3); o.add(f); o.position.set(m.x, m.y, m.z);
    kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  }
  if (m.type === 'arm') {
    // 盆を持って回る給仕。盆が道を払う
    const list = [part(block(m.len * 2, 0.16, 0.3), '#c8d0d8', [0, 0, 0]), part(block(m.len * 2, 0.05, 0.34), '#f8d040', [0, 0.1, 0]), part(pole(0.24, 0.38, 0.9, 14), '#1c1c48', [0, -0.05, 0]), part(pole(0.17, 0.23, 0.55, 14), '#f4f4e4', [0, 0.55, 0]), part(orb(0.2, 14, 10), '#f0b880', [0, 1.02, 0]), part(orb(0.21, 12, 8), '#5a2c10', [-0.04, 1.1, 0], null, [1, 0.7, 1])];
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) list.push(part(pole(0.1, 0.07, 0.2, 10), k ? '#e84828' : '#48a868', [s * (m.len - 0.15 - k * 0.45), 0.24, 0]));
    o.add(joined(list)); o.position.set(m.x, m.y + 0.3, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  }
  if (m.type === 'tray') {
    // 帆掛け舟。反り上がった舳先と艫は、岸に着くと低くなる
    const hull = [part(block(m.hw * 2, m.th, m.hd * 2), '#e09418', [0, -m.th / 2, 0])], W2 = m.hd + 0.14;
    for (let k = 0; k < 6; k++) hull.push(part(block(m.hw * 2 - 0.1, 0.02, 0.05), '#a85c08', [0, 0.005, -m.hd + 0.15 + k * (m.hd * 2 - 0.3) / 5]));
    for (const s of [-1, 1]) hull.push(part(block(m.hw * 2, m.wall, 0.14), s < 0 ? '#2a8a68' : '#d83c1c', [0, m.wall / 2 - 0.12, s * W2]), part(block(m.hw * 2, 0.1, 0.22), '#ffe060', [0, m.wall - 0.1, s * W2]), part(block(m.hw * 2, 0.09, 0.17), '#f8f4e0', [0, m.wall / 2 - 0.2, s * (W2 + 0.01)]), part(block(m.hw * 2, 0.34, 0.2), '#1c3c90', [0, -0.34, s * (W2 - 0.08)]));
    // 端の形。根元は胴の幅、先は一点。上の縁は反り上がる
    const end = (dir) => {
      const P = [], C = [], n = 7, L = 1.35, at = (i) => { const u = i / n, w = W2 * Math.cos(u * Math.PI / 2) ** 0.7 + 0.015; return { x: dir * u * L, w, top: m.wall - 0.06 + 0.75 * u * u, low: -0.5 + 0.55 * u * u }; };
      const quad = (a, b, c, d, hex) => { col.set(hex); for (const q of [a, b, c, c, b, d]) { P.push(...q); C.push(col.r, col.g, col.b); } };
      for (let i = 0; i < n; i++) {
        const a = at(i), b = at(i + 1);
        for (const s of [-1, 1]) {
          const main = s < 0 ? '#2a8a68' : '#d83c1c', y = (e, f) => e.low + (e.top - e.low) * f;
          for (const [f0, f1, hex] of [[0, 0.3, '#1c3c90'], [0.3, 0.45, '#f8f4e0'], [0.45, 0.87, main], [0.87, 1, '#ffe060']]) quad([a.x, y(a, f0), s * a.w], [b.x, y(b, f0), s * b.w], [a.x, y(a, f1), s * a.w], [b.x, y(b, f1), s * b.w], hex);
        }
        quad([a.x, Math.min(0, a.top), -a.w], [b.x, Math.min(0.1 * i / n, b.top), -b.w], [a.x, Math.min(0, a.top), a.w], [b.x, Math.min(0.1 * i / n, b.top), b.w], '#c87810');
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const tip = new THREE.Mesh(g, once('hullM', () => phys({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, emissive: '#1a0c00' }))); tip.position.x = dir * m.hw; tip.castShadow = true; return tip;
    };
    const tips = [end(-1), end(1)]; o.add(...tips);
    const mz = -m.hd - 0.18;
    hull.push(part(pole(0.07, 0.1, 3.7, 8), '#8a4c10', [-0.15, 1.7, mz]), part(block(2.3, 0.08, 0.08), '#8a4c10', [0.75, 0.82, mz]));
    const cloth = (pts, hex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return tint(g, hex); };
    const sails = [], at = (u, v) => [-0.08 + u * 1.95 * (1 - v) + 0.04, 0.9 + v * 2.55, mz + 0.34 * Math.sin(Math.PI * u) * (1 - v)];
    for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) { const [u0, u1, v0, v1] = [j / 4, (j + 1) / 4, k / 6, (k + 1) / 6]; sails.push(cloth([at(u0, v0), at(u1, v0), at(u0, v1), at(u0, v1), at(u1, v0), at(u1, v1)], ['#fff0c0', '#ffd878', '#fff8dc', '#ffb848', '#fff0c0'][(k * 2 + j) % 5])); }
    for (const [u, v] of [[-0.2, 0], [-1.15, 0.05]]) sails.push(cloth([[u, 0.95 + v, mz], [-0.2, 0.95, mz], [-0.2, 2.9, mz]], '#e83c1c'));
    sails.push(cloth([[-0.15, 3.55, mz], [0.6, 3.4, mz], [-0.15, 3.25, mz]], '#ffd414'));
    const canvas = new THREE.Mesh(mergeGeometries(sails), once('sailM', () => phys({ vertexColors: true, side: THREE.DoubleSide, emissive: '#5a3000', roughness: 0.65 }))); canvas.castShadow = true; o.add(canvas);
    const lamp = disc(LAMP(), 1.4, [-m.hw - 0.1, 1.2, m.hd]);
    o.add(joined(hull), lamp); kit.anim.push((t) => {
      const far = clamp(Math.min(m.px - m.b[0], m.a[0] - m.px) / 1.4);
      o.position.set(m.px, m.py + 0.015 * Math.sin(t * 2.4), m.pz); for (const q of tips) q.scale.set(0.35 + 0.65 * far, 0.25 + 0.75 * far, 1); lamp.scale.setScalar(1 + 0.08 * Math.sin(t * 5));
    }); return o;
  }
  if (m.skin === 'crow') {
    const c = crowOne(1.5); o.add(c);
    let px = m.px, pz = m.pz;
    kit.anim.push((t) => { o.position.set(m.px, m.py + 0.45 + 0.08 * Math.sin(t * 9), m.pz); const dx = m.px - px, dz = m.pz - pz; if (Math.hypot(dx, dz) > 0.002) o.rotation.y = Math.atan2(dx, dz); px = m.px; pz = m.pz; flap(c, 0.6 * Math.sin(t * 11)); });
    return o;
  }
  const f = MOVER[m.skin]; if (!f) return null;
  o.add(f(m));
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
}

// ───── 面の道具
// 通過点は画架。通ると絵が明るくなる
function check(c, i, kit) {
  const g = new THREE.Group(), list = [];
  for (const [x, z, a] of [[-0.3, 0, 0.14], [0.3, 0, -0.14]]) list.push(part(pole(0.04, 0.05, 1.7, 6), '#c87c10', [x, 0.82, z], [0, 0, a]));
  list.push(part(pole(0.04, 0.05, 1.6, 6), '#a86008', [0, 0.76, -0.25], [0.3, 0, 0]), part(block(0.8, 0.08, 0.12), '#e8a020', [0, 0.62, 0.08]));
  const tex = [TEX.petal, TEX.straw, TEX.parlor, TEX.station, TEX.cloud][i % 5]();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.62), new THREE.MeshBasicMaterial({ map: tex })); face.position.set(0, 1.0, 0.09);
  g.add(joined(list), face);
  // 道の脇の奥の角に置く
  g.position.set(c.x + 0.45, c.h, c.z + 0.45); g.rotation.y = FACE;
  const star = disc(YSTAR(), 1.2, [c.x + 0.45, c.h + 2.1, c.z + 0.45]);
  const all = new THREE.Group(); all.add(g, star);
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; face.material.color.setScalar(on ? 1.5 : 0.55); star.visible = on; star.scale.setScalar(1 + 0.1 * Math.sin(t * 4)); });
  return all;
}
// 月の上の終点。大きな三日月と、光の筆の輪
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, mc = [cx - 2.1, G.h + 3.0, cz - 2.1];
  const shape = new THREE.Shape(); shape.absarc(0, 0, 1.5, -1.9, 1.9, false); shape.absarc(-0.62, 0, 1.3, 1.62, -1.62, true);
  const moon = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, curveSegments: 28 }), glow('#ffb808', 1.1));
  moon.position.set(...mc); moon.quaternion.copy(FACING); moon.scale.setScalar(1.75);
  const halo = disc(starMat('halo', '#ffd860', ['#3c74d0', '#8ec8ea', '#f8d848', '#ffb808'], 1), 10.5, [mc[0] - 0.4, mc[1] - 0.4, mc[2] - 0.4]);
  // 月を囲む光の輪。外ほど青い
  const rings = [[3.4, 30, ['#fff6b0', '#ffd414']], [4.5, 40, ['#ffe870', '#f8f8e0', '#ffb818']], [5.7, 48, ['#8ec8ea', '#fff2a0', '#3c74d0']]].map(([R, n, cs], k) => {
    const o = new THREE.InstancedMesh(ridge(R * TAU / n * 0.9, 0.24, 0.1, { R }).rotateX(Math.PI / 2), impasto(), n); o.frustumCulled = false;
    for (let i = 0; i < n; i++) { o.setMatrixAt(i, place([0, 0, 0], [0, 0, i / n * TAU], 1)); o.setColorAt(i, col.set(cs[i % cs.length])); }
    o.position.set(mc[0] - 0.2 - k * 0.1, mc[1] - 0.2, mc[2] - 0.2 - k * 0.1); return o;
  });
  const spin = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40).rotateX(-Math.PI / 2), starMat('pad', '#fff6b0', ['#3c74d0', '#f8e060', '#ffffff', '#ffc818'], 1.3)); spin.position.set(cx, G.h + 0.05, cz); fx(spin);
  g.add(moon, halo, ...rings, spin);
  const q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  kit.anim.push((t) => { spin.rotation.y = t * 0.8; moon.position.y = mc[1] + 0.15 * Math.sin(t * 1.4); halo.quaternion.copy(FACING).multiply(q.setFromAxisAngle(Z, t * 0.35)); rings.forEach((o, k) => { o.quaternion.copy(FACING).multiply(q.setFromAxisAngle(Z, t * (0.3 - k * 0.08) * (k & 1 ? -1 : 1))); o.scale.setScalar(1 + 0.03 * Math.sin(t * 2.2 - k * 1.4)); }); });
  return g;
}
// 麦の道は筆あとを進む向きへ流す
const SHEET = {
  wheat: (s, kit) => {
    const m = once('wheatM', () => paintMat(TEX.wheat().clone(), { vertexColors: true }));
    m.map.needsUpdate = true;
    const g = sheetMesh(s, m, wallMat('straw'), kit.anim, 0.3, (u, v) => (Math.abs(v - 0.5) > 0.42 ? '#c87428' : Math.abs(v - 0.5) < 0.1 ? '#fff0c0' : '#ffffff'));
    kit.anim.push((t) => { m.map.offset.x = -(t * 0.42 % 1); });
    return g;
  },
};

// ───── 飾り
// 地面。場所ごとの色の組で、流れの向きに筆を置いた一枚
const ZONES = [
  { at: [3, 27], cols: ['#6a4ca8', '#8a5cb0', '#4a5ab8', '#b07a90', '#3c3c88'], a: () => 0 },
  { at: [17, 27], cols: ['#1f8a80', '#2fa890', '#17606c', '#c8a020', '#56b89c'], a: (x, z) => Math.atan2(z - 25, x - 17) + Math.PI / 2 },
  { at: [32, 21], cols: ['#e8a814', '#c8820c', '#ffd438', '#a86a08', '#6a8a28'], a: (x, z) => -1.2 + 0.8 * Math.sin(x * 0.5 + z * 0.3) },
  { at: [27, 6], cols: ['#232a78', '#3a3a98', '#4a2c70', '#c86828', '#1a2060'], a: (x, z) => Math.atan2(z - 2, x - 29) + Math.PI / 2 },
  { at: [12, 8], cols: ['#10246a', '#1a3c90', '#0a1648', '#2a5a9a', '#d88a20'], a: () => 0.05 },
  { at: [1, 5], cols: ['#122a78', '#1e4aa8', '#0c1a50', '#2e7090', '#5a90c0'], a: (x, z) => Math.atan2(z - 2, x + 1) + Math.PI / 2 + 0.3 * Math.sin(Math.hypot(x + 1, z - 2) * 1.1) },
];
const EDDY = [[1, 20, 4, 1], [-3, 33, 4.5, -1], [10, 20, 3.5, -1], [12, 33, 4, 1], [20, 18, 3.5, 1], [3, 37, 3, 1], [34, 30, 4, -1], [17, -4, 4, 1], [35, 6, 4, -1]];
const groundTex = () => once('ground', () => {
  const X0 = -28, W = 84;
  return canvasTex(2048, (g, s) => {
    const r = rng(21); g.scale(s / W, s / W); g.translate(-X0, -X0);
    const zone = (x, z) => { let k = 0, d = 1e9; ZONES.forEach((q, i) => { const e = Math.hypot(x - q.at[0], z - q.at[1]); if (e < d) { d = e; k = i; } }); return ZONES[k]; };
    for (let x = X0; x < X0 + W; x += 1) for (let z = X0; z < X0 + W; z += 1) { g.fillStyle = zone(x + 0.5, z + 0.5).cols[0]; g.fillRect(x, z, 1.04, 1.04); }
    for (let i = 0; i < 26000; i++) {
      const x = X0 + r() * W, z = X0 + r() * W, q = zone(x + (r() - 0.5) * 2.4, z + (r() - 0.5) * 2.4);
      let a = q.a(x, z);
      for (const [ex, ez, R, d] of EDDY) { const k = Math.exp(-(((x - ex) ** 2 + (z - ez) ** 2) / (R * R))); if (k > 0.05) a = Math.atan2(Math.sin(a) * (1 - k) + (x - ex) * d * k / R * 2, Math.cos(a) * (1 - k) - (z - ez) * d * k / R * 2); }
      dab(g, x, z, a + (r() - 0.5) * 0.3, 0.6 + r() * 0.8, 0.14 + r() * 0.12, pick(r, q.cols));
    }
  });
});

function build(kit) {
  const { group, anim, world, x0, z0 } = kit, r = rng(12), add = (...o) => group.add(...o);
  const stage = world.stage || window.KatamukiStages.find((s) => s.id === 'gogh'), { vortex: V, spiral, wheat: WHEAT, land: LAND } = stage;

  const gm = paintMat(groundTex(), { clearcoat: 0.1, roughness: 0.8, emissiveIntensity: 0.3, bumpScale: 4 }); gm.map.wrapS = gm.map.wrapT = THREE.ClampToEdgeWrapping;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(84, 84).rotateX(-Math.PI / 2), gm); floor.position.set(14, GROUND, 14); floor.receiveShadow = true; add(floor);

  // 1 寝室。奥と左に青紫の壁、寝台の頭板と赤い掛け布
  add(board(PANEL.room(), 8.4, 6, [4.1, 4.4, 23.75], 0, false), board(PANEL.door(), 6.4, 6, [-0.25, 4.6, 27], Math.PI / 2, false));
  // 床は x が増すほど下がる(1/8)ので、寝具も同じ勾配で置く
  const slope = (x) => 7 - x / 8, tilt = [0, 0, -Math.atan(1 / 8)], bed = [];
  for (const z of [25.15, 28.85]) {
    for (const [x, h] of [[8.24, 1.35], [6.3, 1.25]]) bed.push(part(pole(0.17, 0.2, h, 12), '#f8ac14', [x, slope(x) + h / 2 - 0.3, z]), part(orb(0.27, 12, 8), '#ffd848', [x, slope(x) + h - 0.2, z]));
    // 掛け布は枠の外へ垂らす
    for (let k = 0; k < 10; k++) { const x = 6.4 + k * 0.155; bed.push(part(block(0.16, 0.62, 0.1), ['#e0241c', '#b81420', '#f04a1c'][k % 3], [x, slope(x) - 0.2 - (k & 1) * 0.04, z + (z < 27 ? -0.06 : 0.06)], tilt)); }
  }
  // 頭板。手前にあるので低くして、まくらを隠さない
  bed.push(part(block(0.14, 0.16, 3.75), '#ffd040', [8.24, slope(8.24) + 0.5, 27]));
  for (let k = 0; k < 7; k++) bed.push(part(block(0.1, 0.4, 0.1), '#e89010', [8.24, slope(8.24) + 0.24, 25.65 + k * 0.45]));
  bed.push(part(block(0.14, 0.4, 3.5), '#e89010', [6.3, slope(6.3) - 0.2, 27]));
  // 赤い掛け布。縫い目の市松で厚い布に見せる
  for (let k = 0; k < 6; k++) for (let j = 0; j < 8; j++) { const x = 6.42 + k * 0.125, z = 25.35 + j * 0.47; bed.push(part(orb(1, 7, 5), ['#d8201c', '#f0481c', '#b81028', '#e8301c'][(k + j * 3) % 4], [x, slope(x) + 0.015, z], tilt, [0.085, 0.055, 0.26])); }
  // 折り返した白い敷布
  bed.push(part(new THREE.CylinderGeometry(0.11, 0.11, 3.55, 10), '#f8f8ec', [7.17, slope(7.17) + 0.02, 27], [Math.PI / 2, 0, 0]), part(block(0.09, 0.1, 3.57), '#8ab0e8', [7.29, slope(7.29) + 0.03, 27], tilt));
  // まくら二つ。角の丸い四角で、まん中がへこむ
  const cushion = () => { const g = new THREE.BoxGeometry(2, 2, 2, 8, 4, 10), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), edge = (1 - x ** 4 * 0.85) * (1 - z ** 4 * 0.85), dent = 1 - 0.4 * Math.exp(-(x * x + z * z) * 3); q.setXYZ(i, x * (1 - 0.12 * z * z), y * Math.max(0.12, edge) * dent, z * (1 - 0.12 * x * x)); } g.computeVertexNormals(); return g; };
  for (const [z, ry] of [[26.12, 0.07], [27.88, -0.07]]) {
    bed.push(part(cushion(), '#fffdf0', [7.66, slope(7.66) + 0.3, z], [0, ry, tilt[2]], [0.5, 0.36, 0.8]));
    for (const u of [-0.42, 0.42]) bed.push(part(block(0.82, 0.04, 0.09), '#3c6cd8', [7.66, slope(7.66) + 0.57, z + u], tilt));
  }
  // 寝室の外側にも家具を置く: 洗面台、もう一脚の椅子、画架
  const washer = [part(block(1.5, 0.14, 1.1), '#e8a018', [0, 2.2, 0])];
  for (const x of [-0.65, 0.65]) for (const z of [-0.45, 0.45]) washer.push(part(pole(0.07, 0.07, 2.2, 8), '#b86808', [x, 1.1, z]));
  washer.push(part(pole(0.42, 0.24, 0.26, 16), '#88c8e8', [-0.2, 2.4, 0]), part(new THREE.TorusGeometry(0.42, 0.05, 6, 20), '#f8f4d8', [-0.2, 2.53, 0], [Math.PI / 2, 0, 0]), part(pole(0.12, 0.2, 0.6, 10), '#3868c8', [0.45, 2.57, -0.1]));
  for (const [x, z] of [[3.5, 31.2]]) add(Object.assign(joined(washer.map((g) => g.clone())), {}).translateX(x).translateY(GROUND).translateZ(z));
  for (const [x, z, ry] of [[6.2, 31.6, 2.4], [1.3, 32.4, 1]]) { const c = MOVER.chair({}); c.position.set(x, GROUND, z); c.scale.setScalar(2.1); c.rotation.y = ry; add(c); }
  add(joined(bed));
  // 寝室の手前は画家の机。大きなパレットと、絵の具の管と筆
  const kitList = [], Y = GROUND, blob = ['#ffd414', '#e8301c', '#2858d8', '#30a060', '#ff8c14', '#f8f4e0', '#12205c'];
  const pal = new THREE.Shape(); pal.absellipse(0, 0, 3.1, 2.1, 0, TAU); const hole = new THREE.Path(); hole.absellipse(1.9, -0.5, 0.45, 0.36, 0, TAU); pal.holes.push(hole);
  kitList.push(part(new THREE.ExtrudeGeometry(pal, { depth: 0.22, bevelEnabled: false, curveSegments: 32 }), '#c8781c', [0.4, Y + 0.3, 32.6], [-Math.PI / 2, 0, 0.25]));
  blob.forEach((c, i) => {
    const a = 0.55 + i * 0.75, x = 0.4 + Math.cos(a) * 2.25, z = 32.6 - Math.sin(a) * 1.45;
    for (let k = 0; k < 9; k++) kitList.push(part(new THREE.CapsuleGeometry(0.11, 0.3, 3, 8), c, [x + (r() - 0.5) * 0.6, Y + 0.58 + r() * 0.14, z + (r() - 0.5) * 0.5], [Math.PI / 2, 0, r() * 3], 0.9 + r() * 0.5));
  });
  for (const [x, z, ry, c] of [[-2.2, 29.2, 0.5, '#2858d8'], [5.6, 34.6, -0.9, '#ffd414'], [-1.4, 25, 1.9, '#e8301c'], [8.6, 32.6, 0.2, '#30a060'], [10.6, 30.2, 1.2, '#ff8c14']]) {
    const X = place([x, Y + 0.4, z], [0, ry, 0], 1).clone(), add1 = (g, col1, q, rot, k) => kitList.push(part(g, col1, q, rot, k).applyMatrix4(X));
    add1(pole(0.4, 0.4, 1.7, 16), '#dce0e8', [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.8]); add1(pole(0.415, 0.415, 0.75, 16), c, [0.1, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.8]);
    add1(block(0.16, 0.1, 0.8), '#b8c0cc', [-0.9, 0, 0]); add1(pole(0.17, 0.17, 0.32, 10), '#1c1c40', [1.02, 0, 0], [0, 0, Math.PI / 2]);
    for (let k = 0; k < 7; k++) add1(orb(0.2 - k * 0.012, 10, 6), c, [1.3 + k * 0.2, -0.3, Math.sin(k * 1.1) * 0.22], null, [1.4, 0.45, 1]);
  }
  for (const [x, z, ry, c] of [[-3, 33, 1.15, '#2858d8'], [-2.2, 36.4, 0.4, '#e8301c']]) {
    const X = place([x, Y + 0.2, z], [0, ry, 0], 1).clone(), add1 = (g, col1, q, rot) => kitList.push(part(g, col1, q, rot).applyMatrix4(X));
    add1(pole(0.09, 0.14, 3.6, 8), '#e8a418', [0, 0, 0], [0, 0, Math.PI / 2]); add1(pole(0.14, 0.14, 0.45, 8), '#c8d0dc', [2, 0, 0], [0, 0, Math.PI / 2]); add1(new THREE.ConeGeometry(0.2, 0.7, 8), c, [2.55, 0, 0], [0, 0, -Math.PI / 2]);
  }
  add(joined(kitList));
  // これから入る絵を画架に立てる
  for (const [x, z, tex, w, h] of [[-3.3, 29.8, PANEL.sunfield(), 4.6, 2.9], [-3.6, 23.6, PANEL.starryL(), 3.8, 3.2], [-2, 36, PANEL.cafe(), 3, 2.5]]) {
    const legs = [], X = place([x, Y, z], [0, FACE, 0], 1).clone();
    for (const [u, lean] of [[-w * 0.36, 0.07], [w * 0.36, -0.07]]) legs.push(part(pole(0.08, 0.11, h + 2.4, 8), '#e8a418', [u, (h + 2.4) / 2 - 0.1, -0.22], [0, 0, lean]).applyMatrix4(X));
    legs.push(part(pole(0.08, 0.11, h + 2, 8), '#b87010', [0, (h + 2) / 2 - 0.1, -1], [0.38, 0, 0]).applyMatrix4(X), part(block(w + 0.7, 0.14, 0.36), '#c8800c', [0, 1.05, 0]).applyMatrix4(X));
    add(joined(legs), board(tex, w, h, [x, Y + 1.25, z], FACE));
  }
  // 寝室の窓の外は花の咲くアーモンドの枝。紫の地面に白と桃色をぶつける
  const tree = [];
  for (const [x, z, k] of [[-5.6, 26.6, 1.15], [-6.8, 31.5, 1], [-4.8, 19.8, 0.85], [-9.5, 28.5, 1.3], [-2.6, 33.6, 0.8]]) {
    tree.push(part(pole(0.16, 0.34, 4.4, 8), '#4a3018', [x, GROUND + 2.2 * k, z], [0, 0, 0.1], k));
    for (let b = 0; b < 6; b++) {
      const a = b * 1.05 + x, tip = [x + Math.cos(a) * 1.3 * k, GROUND + (4.6 + (b % 3) * 0.55) * k, z + Math.sin(a) * 1.3 * k];
      tree.push(part(pole(0.05, 0.11, 2, 6), '#5a3c1c', [(x + tip[0]) / 2, tip[1] - 0.6 * k, (z + tip[2]) / 2], [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8], k));
      for (let i = 0; i < 34; i++) tree.push(part(spindle(0.11, 0.17), ['#f8f4e0', '#ffc8d8', '#f8f4e0', '#8ce0c8', '#f890b0'][i % 5], [tip[0] + (r() - 0.5) * 1.4 * k, tip[1] + (r() - 0.5) * 1.0 * k, tip[2] + (r() - 0.5) * 1.4 * k], [r() * 3, r() * 3, r() * 3]));
    }
  }
  add(joined(tree));
  // 跳ぶ道に沿って舞う絵の具の輪
  const arc = []; for (let i = 1; i < 16; i++) { const q = i / 16, x = 7.35 + (LAND[0] - 7.35) * q, y = 6.3 + (LAND[1] - 6) * q + 4 * 5 * q * (1 - q), z = 27 + (LAND[2] - 27) * q; for (const s of [-1, 1]) arc.push({ p: [x, y - 0.55, z + s * 0.75], r: [0, 0, Math.atan((LAND[0] - 7.35 > 0 ? 1 : -1) * 20 * (1 - 2 * q) / 6.6)], s: [1, 1, 1], c: ['#ffd414', '#ff7a18', '#7ab4ff'][i % 3] }); }
  const trail = many(tint(new THREE.CapsuleGeometry(0.07, 0.34, 3, 8).rotateZ(Math.PI / 2), '#ffffff'), glow('#ffffff', 1.3), arc); trail.castShadow = false; add(trail);

  // くぐる額。[場所, 道の向き]
  for (const [p, ry, w, h] of [[[11, 7.2, 26.3], 0, 3.6, 5.2], [[23, 5.6, 23.8], 0, 3.2, 3.2], [[25.6, 3.3, 12], Math.PI / 2, 3.0, 3.0], [[20.05, 3.3, 7.4], 0, 3.2, 2.9], [[10.1, 3.3, 7], 0, 2.6, 2.9]]) {
    const o = new THREE.Mesh(gate(w, h), painted()); o.position.set(...p); o.rotation.y = ry; o.castShadow = true; add(o);
  }

  // 2 ひまわり。奥に大きな束と花畑の絵
  add(board(PANEL.sunfield(), 13, 7, [17.5, 1.5, 21.6], 0));
  const vs = []; vase(vs, [13.2, 6, 22.4], 1.1); vs.push(part(block(2.5, 0.2, 1.4), '#f8c030', [13.2, 5.95, 22.4])); add(joined(vs));
  const stand = new THREE.Mesh(block(2.2, 7.2, 1.1), wallMat('straw')); stand.position.set(13.2, 2.4, 22.4); add(stand);
  const heads = [], stems = [], up = new THREE.Euler().setFromQuaternion(FACING);
  for (let i = 0; i < 90; i++) {
    const x = 11 + r() * 13, z = 28.8 + r() * 4.5, y = 0.2 + r() * 2.2; if (x < 12 && z < 30.5) continue;
    stems.push({ p: [x, (GROUND + y) / 2, z], s: [1, (y - GROUND), 1] }); heads.push({ p: [x, y, z], r: [up.x + (r() - 0.5) * 0.5, up.y + (r() - 0.5) * 0.5, up.z], s: 0.55 + r() * 0.4 });
  }
  const head = once('head', () => { const list = [part(orb(0.34, 10, 8), '#7a3c08', [0, 0, 0], null, [1, 1, 0.45])]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; list.push(part(new THREE.ConeGeometry(0.13, 0.46, 5), i & 1 ? '#ffc808' : '#ffe038', [Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0], [0, 0, a - Math.PI / 2], [1, 1, 0.35])); } return mergeGeometries(list); });
  add(many(head, painted(), heads), many(tint(pole(0.06, 0.08, 1, 6), '#4a8020'), painted(), stems));

  // 3 麦畑。道の下の金の丘、穂、積みわら、烏の群れ
  const near = (x, z) => { let d = 1e9, h = 0; for (let i = 0; i < WHEAT.length - 1; i++) { const a = WHEAT[i], b = WHEAT[i + 1], vx = b[0] - a[0], vz = b[2] - a[2], q = clamp(((x - a[0]) * vx + (z - a[2]) * vz) / (vx * vx + vz * vz)), e = Math.hypot(x - a[0] - vx * q, z - a[2] - vz * q); if (e < d) { d = e; h = a[1] + (b[1] - a[1]) * q; } } return [d, h]; };
  const ears = [];
  for (let i = 0; i < 5200 && ears.length < 1500; i++) {
    const x = 21 + r() * 12, z = 11 + r() * 17, [d, h] = near(x, z); if (d < 1.9 || (x < 27.5 && z > 21.5 && z < 27) || (x < 29.5 && z < 12.6)) continue;
    const top = Math.min(h - 0.5, 1 + 2.2 * clamp((7 - d) / 5) + r() * 0.5), lean = 0.3 + 0.25 * Math.sin(x * 1.3 + z);
    ears.push({ p: [x, top - 1.1, z], r: [lean * 0.5, r() * 0.6, -lean], s: [1, 1 + r() * 0.5, 1], c: ['#ffc814', '#eca00c', '#ffe050', '#c88008', '#ffd830'][i % 5] });
  }
  const ear = once('ear', () => mergeGeometries([part(new THREE.CylinderGeometry(0.03, 0.05, 2.2, 3, 1, true), '#c8901c', [0, 0, 0]), part(spindle(0.13, 0.34), '#ffffff', [0.03, 1.18, 0], [0, 0, -0.2])]));
  const field = many(ear, painted(), ears); field.castShadow = false; add(field);
  const hay = [];
  for (const [x, z, k] of [[31, 24, 1.3], [30.8, 13, 1], [22.4, 17.5, 1.1], [31.5, 16.5, 0.8]]) {
    hay.push(part(pole(1, 1.25, 1.6, 18), '#e8a414', [x, GROUND + 0.8 * k, z], null, k), part(new THREE.ConeGeometry(1.35, 1.7, 18), '#ffcc2c', [x, GROUND + 2.45 * k, z], null, k), part(new THREE.TorusGeometry(1.06, 0.1, 6, 22), '#a86008', [x, GROUND + 1.45 * k, z], [Math.PI / 2, 0, 0], k));
  }
  add(joined(hay));
  const flock = Array.from({ length: 30 }, (_, i) => { const c = crowOne(0.8 + r() * 0.5); add(c); return { c, x: 24 + r() * 7.5, z: 13 + r() * 8, y: 2.6 + r() * 0.8, v: [(r() - 0.6) * 5, 2 + r() * 3, -1 - r() * 4], ph: r() * 6, at: r() * 0.7 }; });
  let burst = -1;
  anim.push((t, w) => {
    const b = w.ball;
    if (burst < 0 && b.x > 22.5 && b.z < 22.6 && b.z > 12) burst = w.t;
    if (burst > w.t || b.x < 10) burst = -1;
    for (const f of flock) {
      const a = burst < 0 ? 0 : Math.max(0, w.t - burst - f.at), k = Math.min(a, 6);
      f.c.visible = a < 6;
      f.c.position.set(f.x + f.v[0] * k + Math.sin(k * 2 + f.ph) * Math.min(1, k), f.y + f.v[1] * k, f.z + f.v[2] * k);
      f.c.rotation.y = a ? Math.atan2(f.v[0], f.v[2]) : f.ph; flap(f.c, a ? Math.sin(t * 14 + f.ph) * 0.8 : 0.45 + 0.1 * Math.sin(t * 3 + f.ph));
    }
  });

  // 4 夜のカフェテラス。黄色い店と日よけ、近づくと灯るガス灯
  add(board(PANEL.cafe(), 10, 8, [24.4, 1.2, 3.2], 0));
  const awn = []; for (let k = 0; k < 16; k++) awn.push(part(block(0.4, 0.09, 1.5), k & 1 ? '#ffb810' : '#ffe050', [20.3 + k * 0.4, 6.35, 3.95], [0.28, 0, 0]));
  for (let k = 0; k < 17; k++) awn.push(part(orb(0.13, 8, 6), '#ffd020', [20.1 + k * 0.4, 6.1, 4.66]));
  add(joined(awn));
  const lamps = [[29.3, 4.2], [29.3, 8], [20.2, 3.9], [20.2, 11.7], [29.2, 11.8], [24.8, 3.7]].map(([x, z]) => {
    add(joined([part(pole(0.06, 0.1, 2.5, 8), '#1c2450', [x, 4.5, z]), part(pole(0.24, 0.14, 0.34, 6), '#2a3460', [x, 5.9, z]), part(new THREE.ConeGeometry(0.34, 0.24, 6), '#1c2450', [x, 6.2, z]), part(pole(0.2, 0.24, 7, 8), '#14204c', [x, -0.2, z])]));
    const bulb = new THREE.Mesh(orb(0.19), new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false })); bulb.position.set(x, 5.9, z); add(bulb);
    const halo = disc(LAMP(), 2.6, [x + 0.3, 6.2, z + 0.3]); add(halo); return { x, z, bulb, halo, k: 0 };
  });
  anim.push((t, w) => { for (const l of lamps) { const want = Math.hypot(w.ball.x - l.x, w.ball.z - l.z) < 5.5 && w.ball.y < 6 ? 1 : 0; l.k += (want - l.k) * 0.06; l.bulb.material.color.setRGB(0.3 + 2.4 * l.k, 0.2 + 1.7 * l.k, 0.05 + 0.5 * l.k); l.halo.scale.setScalar(0.15 + 0.85 * l.k + 0.03 * Math.sin(t * 7 + l.x)); l.halo.visible = l.k > 0.05; } });

  // 道の右の石畳にも客席を置き、空き地にしない。手前側なので背を低くする
  const table = MOVER.cafetable({ r: 0.6, tall: 0.7 }).geometry, chair = MOVER.chair().geometry, seats = [], tables = [];
  for (const [i, [x, z]] of [[31.4, 4.6], [32.8, 8.4], [31, 11.6], [33.6, 14.6], [31.8, 19]].entries()) {
    tables.push(table.clone().applyMatrix4(place([x, GROUND, z], [0, 0, 0], 1.3)));
    for (const [dx, dz, a] of [[-1.3, 0.2, 0], [1.2, -0.3, Math.PI]]) seats.push(chair.clone().applyMatrix4(place([x + dx, GROUND, z + dz], [0, a + i * 0.4, 0], 1.2)));
    const halo = disc(LAMP(), 1.5, [x + 0.3, GROUND + 1.8, z + 0.3]); add(halo); anim.push((t) => { halo.scale.setScalar(0.9 + 0.08 * Math.sin(t * 5 + i * 2)); });
  }
  add(joined([...tables, ...seats]));

  // 5 ローヌ川。向こう岸の灯と、水に落ちる橙の筆
  add(board(PANEL.rhone(), 11.6, 6.4, [15.6, 1.4, 0.2], 0));
  const wt = strokes('water', '#0c1c58', ['#12287a', '#1c4496', '#0a1648', '#2a6ab0', '#146078'], wavy(0, 0.12, 2), { n: 520, len: 0.22, w: 0.04 }).clone();
  wt.needsUpdate = true; wt.repeat.set(1.5, 2.4);
  const skin = fx(new THREE.Mesh(new THREE.PlaneGeometry(8.4, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: wt, transparent: true, opacity: 0.93, depthWrite: false })));
  skin.position.set(13.8, 2.56, 7.5); add(skin);
  anim.push((t) => { wt.offset.set(t * 0.03, 0.012 * Math.sin(t * 0.8)); });
  // 灯の映り込み。向こう岸から手前へ、横の厚い筆を重ねて長い光の柱にする
  const dabs = [], lampX = [10.35, 12.05, 13.7, 15.4, 17.05];
  lampX.forEach((x, i) => {
    const L = 11.2 + (i * 5 % 3) * 0.6;
    for (let j = 0; j * 0.17 < L; j++) {
      if (j > 30 && r() < 0.07) continue;
      const q = j * 0.17 / L, c = q < 0.12 ? '#fff6b0' : q < 0.45 ? ['#ffd21e', '#ffb414', '#ffe468'][j % 3] : q < 0.75 ? ['#ff9a10', '#ffc02c', '#e86c10'][j % 3] : ['#e8700c', '#b85820'][j & 1];
      dabs.push({ x: x + (r() - 0.5) * 0.16, z: 0.45 + j * 0.17, y: 2.6 + r() * 0.02, len: (1.4 - 0.75 * q) * (0.7 + r() * 0.55), th: 1, ph: i * 1.7, c });
      if (j % 4 === 1 && q < 0.6) dabs.push({ x: x + (r() - 0.5) * 0.3, z: 0.5 + j * 0.17, y: 2.69, len: 0.35 * (1 - q), th: 0.55, ph: i * 1.7, c: '#fffbe0' });
    }
  });
  [11.2, 12.9, 14.55, 16.25].forEach((x, i) => { for (let j = 0; j < 26; j++) { const q = j / 26; dabs.push({ x, z: 0.5 + j * 0.27 + i * 0.1, y: 2.59, len: (0.62 - 0.4 * q) * (0.6 + r() * 0.8), th: 0.8, ph: 3 + i * 2.1, c: ['#3c8ad8', '#58b8c0', '#8ad0e8', '#2a68c0'][(j + i) % 4] }); } });
  const calm = dabs.length;
  for (let k = 0; k < 420; k++) { const x = 9.8 + r() * 8, z = 0.6 + r() * 12.8; dabs.push({ x, z, y: 2.575, len: 0.45 + r() * 0.7, th: 0.75, ph: r() * 6, c: ['#1c3c94', '#2858a8', '#10246c', '#1c6488', '#3a3a8c'][k % 5] }); }
  const shine = new THREE.InstancedMesh(ridge(1, 0.19, 0.09), impasto(), dabs.length); shine.frustumCulled = false; dabs.forEach((f, i) => shine.setColorAt(i, col.set(f.c))); add(shine);
  anim.push((t) => { dabs.forEach((f, i) => { const sway = i < calm ? 0.2 * Math.sin(f.z * 2.3 - t * 2.1 + f.ph) + 0.08 * Math.sin(f.z * 6.1 + t * 3 + f.ph) : 0.05 * Math.sin(t + f.ph); shine.setMatrixAt(i, place([f.x + sway, f.y, f.z], null, [f.len * (1 + 0.14 * Math.sin(t * 3.3 + f.ph + f.z * 3)), f.th, f.th])); }); shine.instanceMatrix.needsUpdate = true; });
  // 川へ下りる二人（水際の石段）
  const pair = []; for (const [x, z, c, h] of [[18.6, 11.4, '#1c2c78', 1], [19.2, 11.6, '#e8a828', 0.88]]) pair.push(part(new THREE.ConeGeometry(0.34, 0.95, 10), c, [x, 3.3 + 0.47 * h, z], null, h), part(orb(0.16, 10, 8), '#f0b880', [x, 3.3 + 1.05 * h, z]), part(orb(0.2, 10, 6), '#d89010', [x, 3.3 + 1.18 * h, z], null, [1, 0.4, 1]));
  add(joined(pair));

  // 6 星月夜。二枚の大きな空、糸杉、村、星、渦
  const skies = [board(PANEL.starryR(), 22, 17, [7.6, GROUND, -2.6], 0, false), board(PANEL.starryL(), 20, 17, [-3.4, GROUND, 7.4], Math.PI / 2, false)], skyMats = skies.map((o) => o.children[0].material);
  add(...skies);
  const cyp = [];
  for (const [x, z, h, w] of [[-1.6, 13.4, 13, 1.3], [-0.6, 14.6, 9, 0.9], [-2.4, 12, 8, 0.8], [-8.5, 21.5, 11, 1.1], [-10, 23.5, 8, 0.9]]) {
    cyp.push(part(new THREE.ConeGeometry(w * 0.62, h * 0.96, 10), '#08201c', [x, GROUND + h * 0.48, z]));
    for (let k = 0; k < 330; k++) {
      const q = Math.pow(r(), 1.1), a = r() * TAU, R = w * Math.sin(Math.PI * (0.14 + 0.82 * q)) * (1 - q * 0.35) * (0.75 + r() * 0.3), lick = 0.34 * Math.sin(q * 19 + a);
      cyp.push(part(spindle(0.11, 0.34 + r() * 0.28), ['#12402c', '#1e5c34', '#3c7c2c', '#0c2440', '#8a5418', '#2a6a54'][k % 6], [x + Math.cos(a) * R, GROUND + 0.4 + q * h, z + Math.sin(a) * R], [Math.sin(a) * 0.1 + lick * Math.cos(a), 0, -Math.cos(a) * 0.1 + lick * Math.sin(a)]));
    }
  }
  add(joined(cyp));
  const houses = [], lights = [];
  const house = (x, z, w, h, c, roofc, ry) => {
    houses.push(part(block(w, h, w * 0.8), c, [x, GROUND + h / 2, z], [0, ry, 0]), part(new THREE.ConeGeometry(w * 0.78, w * 0.6, 4), roofc, [x, GROUND + h + w * 0.29, z], [0, ry + FACE, 0], [1, 1, 0.82]));
    for (const u of [-0.22, 0.22]) { lights.push({ p: [x + Math.sin(ry) * (w * 0.41) + Math.cos(ry) * u * w, GROUND + h * 0.5, z + Math.cos(ry) * (w * 0.41) - Math.sin(ry) * u * w], r: [0, ry, 0] }, { p: [x + Math.cos(ry) * (w * 0.51), GROUND + h * 0.55, z - Math.sin(ry) * (w * 0.51) + u * w], r: [0, ry + Math.PI / 2, 0] }); }
  };
  for (let i = 0, k = 0; i < 300 && k < 26; i++) {
    const x = -2 + r() * 10, z = -0.5 + r() * 14; if (x > 5.4 && z > 3.4 && z < 10.6) continue;
    if (Math.hypot(x + 1.6, z - 13.4) < 2) continue;
    k++; house(x, z, 0.75 + r() * 0.55, 0.8 + r() * 1.1, ['#2c4484', '#3a5a90', '#243670', '#4a5a8a'][k % 4], ['#101c48', '#8a3428', '#1c3060'][k % 3], (r() - 0.5) * 0.7);
  }
  houses.push(part(block(0.9, 2.2, 0.9), '#22346c', [2.6, GROUND + 1.1, 11.6]), part(new THREE.ConeGeometry(0.55, 3.2, 6), '#101c50', [2.6, GROUND + 3.8, 11.6]));
  add(joined(houses), many(new THREE.PlaneGeometry(0.2, 0.26), glow('#ffc028', 1.8), lights));
  // 空に浮く大きな星
  const sky = [[-2.6, 13, 2, 3.2], [2, 15.5, -1.6, 2.2], [9, 12.5, -1.8, 2.8], [14, 9, -1.6, 2], [-2.8, 8, 9.5, 2.4], [-2.8, 11.5, 14, 1.8], [-2.2, 16, 6.5, 1.6], [6, 8, -2, 1.6]].map(([x, y, z, s], i) => { const o = disc(YSTAR(), s, [x, y, z]); add(o); return { o, i, s }; });
  const q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  anim.push((t) => { for (const { o, i, s } of sky) { o.quaternion.copy(FACING).multiply(q.setFromAxisAngle(Z, t * (0.3 + (i % 3) * 0.14) * (i & 1 ? 1 : -1))); o.scale.setScalar(1 + 0.07 * Math.sin(t * 2.4 + i * 2)); } });

  // 渦。下は川の青と灯り、中は大きな星、上は月の黄色と雲。筆はどれも渦の円に沿う弧
  const TONES = [['#1a3c98', '#2c66c8', '#3c94c8', '#10286c', '#ffa820'], ['#2c62d8', '#58a0f0', '#a8dcf8', '#1c3cb0', '#eef8ff'], ['#ffc408', '#ffdc30', '#ffee90', '#f09a08', '#4c80d8']].map((a) => a.map(lin));
  const tone = (u, k) => TONES[u < 0.36 ? 0 : u < 0.72 ? 1 : 2][k % 5];
  const along = (u) => [V.a[0] + (V.b[0] - V.a[0]) * u, V.y0 - 0.4 + (V.y1 - V.y0 + 0.8) * u, V.a[1] + (V.b[1] - V.a[1]) * u];
  const radius = (u) => V.r * (1 - 0.25 * u + 0.35 * Math.sin(Math.PI * u));
  const path = []; for (let i = 0; i < 190; i++) { const s = i / 190, p = spiral(s), n = spiral(s + 0.002), dx = n[0] - p[0], dz = n[2] - p[2], dy = n[1] - p[1]; path.push({ p: [p[0], p[1] - 0.52, p[2]], r: [0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))], c: ['#ff9c14', '#ffd414', '#fff4b0'][Math.min(2, s * 3 | 0)] }); }
  const road = many(ridge(0.5, 0.2, 0.08), impasto(), path); road.castShadow = false; add(road);
  const R0 = 2.6, N = 340, swirl = Array.from({ length: N }, (_, i) => ({ s: (i + r()) / N, a: r() * TAU, q: i % 3 ? 0.8 + r() * 0.9 : -0.85 - r() * 0.4, v: 0.75 + r() * 0.35, l: 0.75 + r() * 0.45, k: i % 5 }));
  const wind = new THREE.InstancedMesh(ridge(1.5, 0.19, 0.1, { R: R0, rise: 0.22, n: 7 }), impasto(), N); wind.frustumCulled = false; swirl.forEach((p, i) => wind.setColorAt(i, tone(p.s, p.k))); add(wind);
  const bright = (o, v) => { o.children ? o.children.forEach((c) => bright(c, v)) : 0; return o; };
  // 下の灯り、中の大きな星、上の雲
  const lamps2 = Array.from({ length: 9 }, (_, i) => { const o = disc(LAMP(), 1.15, [0, 0, 0]); add(o); return { o, u: 0.02 + i * 0.033, a: i * 2.4 }; });
  const stars2 = [[0.4, 0], [0.5, 2.1], [0.6, 4.2], [0.68, 1]].map(([u, a], i) => { const o = disc(YSTAR(), 3.5, [0, 0, 0]); add(o); return { o, u, a, i }; });
  const puffs = []; for (let k = 0; k < 8; k++) for (let j = 0; j < 11; j++) puffs.push({ a: k / 8 * TAU + (r() - 0.5) * 0.45, u: 0.87 + (k & 1) * 0.07 + (r() - 0.5) * 0.04, d: 1.25 + r() * 0.9, y: (r() - 0.5) * 0.5, s: 0.6 + r() * 0.8, ph: r() * TAU, k: j });
  const cloud = new THREE.InstancedMesh(ridge(1.5, 0.2, 0.11, { R: 0.42, n: 9 }), impasto(), puffs.length); cloud.frustumCulled = false; puffs.forEach((p, i) => cloud.setColorAt(i, col.set(['#ffe878', '#ffd030', '#fff4c0', '#88a8e8'][p.k % 4]))); add(cloud);
  const tilted = new THREE.Quaternion().copy(FACING).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)), Y1 = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), dummy = new THREE.Object3D();
  // 玉より手前に来るものは小さくする
  const clearOf = (px, py, pz, b, wide) => { const dx = px - b.x, dy = py - b.y, dz = pz - b.z, ahead = (dx + 0.98 * dy + dz) / 1.72, off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - ahead * ahead)); return ahead > -0.5 ? clamp((off - wide) / 1.1) : 1; };
  const sq = new THREE.Quaternion(), sz = new THREE.Vector3(0, 0, 1);
  let power = 0;
  anim.push((t, w) => {
    const b = w.ball, riding = w.gogh?.kind === 'vortex';
    power += ((riding ? 1 : 0) - power) * 0.04;
    swirl.forEach((p, i) => {
      const s = (p.s + t * 0.006 * (1 + 2.5 * power)) % 1, R = Math.max(0.45, radius(s) + p.q), a = p.a + t * (0.55 + 1.1 * power) * p.v + s * 11;
      const [cx, py, cz] = along(s), k = Math.min(1, s * 9, (1 - s) * 9), px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R, j = k * clearOf(px, py, pz, b, 0.45);
      wind.setMatrixAt(i, place([cx, py, cz], [0, -a, 0], [R / R0 * (j > 0.02 ? 1 : 0), j * p.l, R / R0 * (j > 0.02 ? 1 : 0)])); wind.setColorAt(i, tone(s, p.k));
    });
    wind.instanceMatrix.needsUpdate = true; wind.instanceColor.needsUpdate = true;
    for (const l of lamps2) { const [cx, py, cz] = along(l.u), a = l.a + t * 0.5, R = radius(l.u) + 1.1, px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R; l.o.position.set(px, py, pz); l.o.scale.setScalar((0.85 + 0.12 * Math.sin(t * 4 + l.a)) * clearOf(px, py, pz, b, 0.8)); }
    const bu = clamp((b.y - V.y0) / (V.y1 - V.y0));
    for (const st of stars2) {
      const near = riding ? Math.exp(-(((bu - st.u) / 0.11) ** 2)) : 0, [cx, py, cz] = along(st.u), a = st.a + t * 0.35, R = radius(st.u) + 2.9 - 1.1 * near, px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R;
      st.o.position.set(px, py, pz); st.o.quaternion.copy(FACING).multiply(sq.setFromAxisAngle(sz, t * (0.8 + st.i * 0.15) * (st.i & 1 ? 1 : -1))); st.o.scale.setScalar((0.85 + 0.55 * near) * clearOf(px, py, pz, b, 1.1));
    }
    puffs.forEach((p, i) => {
      const [cx, py, cz] = along(p.u), a = p.a + t * 0.22, R = radius(p.u) + p.d, px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R, j = p.s * clearOf(px, py + p.y, pz, b, 0.55) * clamp((bu - 0.66) / 0.14); // 雲は上まで登ると湧く
      dummy.position.set(px, py + p.y, pz); dummy.quaternion.copy(tilted).premultiply(qa.setFromAxisAngle(new THREE.Vector3(1, 0.98, 1).normalize(), p.ph + t * 0.9)); dummy.scale.setScalar(j); dummy.updateMatrix(); cloud.setMatrixAt(i, dummy.matrix);
    });
    cloud.instanceMatrix.needsUpdate = true;
    // 後ろの空は、登るほど月の色に染まる
    const lift = b.x < 11 && b.z < 13 ? bu : 0;
    for (const m of skyMats) m.color.setRGB(0.72 + 0.55 * lift, 0.86 + 0.22 * lift, 1.02 - 0.3 * lift);
  });
  const ring = disc(starMat('ride', 'rgba(0,0,0,0)', ['#fff6b0', '#ffffff'], 1.2), 2.1, [0, 0, 0]), rq = new THREE.Quaternion(), rz = new THREE.Vector3(0, 0, 1); add(ring);
  anim.push((t, w) => { ring.visible = !!w.gogh?.kind; ring.position.set(w.ball.x, w.ball.y, w.ball.z); ring.quaternion.copy(FACING).multiply(rq.setFromAxisAngle(rz, t * 3)); });
  // 黄色い麦の上でも玉を見失わないよう、足もとに群青の影と白い縁を置く
  const footTex = once('foot', () => canvasTex(256, (g, s) => {
    const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (const [at, c] of [[0, 'rgba(12,16,72,.95)'], [0.55, 'rgba(22,30,110,.85)'], [0.66, 'rgba(22,30,110,.2)'], [0.72, 'rgba(255,255,240,.95)'], [0.82, 'rgba(255,255,240,.9)'], [0.9, 'rgba(22,30,110,.7)'], [1, 'rgba(22,30,110,0)']]) q.addColorStop(at, c);
    g.fillStyle = q; g.fillRect(0, 0, s, s);
  }));
  const foot = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: footTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))), n3 = new THREE.Vector3(), UP3 = new THREE.Vector3(0, 1, 0); add(foot);
  anim.push((t, w) => {
    const b = w.ball, wheat = b.x > 22.6 && b.x < 31 && b.z > 11.6 && b.z < 26.4;
    foot.visible = !b.dead && wheat;
    if (foot.visible) { n3.set(b.ground ? b.nx : 0, b.ground ? b.ny : 1, b.ground ? b.nz : 0); foot.position.set(b.x - n3.x * 0.13, b.y - n3.y * 0.13, b.z - n3.z * 0.13); foot.quaternion.setFromUnitVectors(UP3, n3); }
  });

  // ゴール。転がってきた世界をまるごと描き取り、金の額に入れて掲げる
  const route = new THREE.CatmullRomCurve3([[1.2, 7.2, 27], [4, 6.8, 27], [6.9, 6.5, 27], [8.6, 9.6, 26.6], [10.6, 11, 26], [12.6, 9.4, 25.6], [14, 6.4, 25.4], [15.6, 6.4, 25.4], [17.8, 6.4, 25.9], [19.6, 6.2, 24.7], [21.1, 6, 23.6], [23.6, 5.5, 23.9], ...WHEAT.map((p) => [p[0], p[1] + 0.45, p[2]]), [27.2, 3.7, 10.6], [23.5, 3.7, 9.8], [21.2, 3.7, 8], [19.2, 3.7, 7], [14, 3.7, 7], [9.4, 3.7, 7], ...Array.from({ length: 34 }, (_, i) => spiral(i / 33)), [3.6, 14, 4], [2.6, 12.5, 2.6]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const marks = route.getSpacedPoints(330), gilt = new THREE.InstancedMesh(ridge(0.72, 0.56, 0.26), impasto(), marks.length);
  marks.forEach((p, i) => { const n = marks[Math.min(marks.length - 1, i + 1)], m = marks[Math.max(0, i - 1)], dx = n.x - m.x, dy = n.y - m.y, dz = n.z - m.z; gilt.setMatrixAt(i, place([p.x, p.y, p.z], [0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))], 1)); gilt.setColorAt(i, col.set(['#fffbe0', '#ff3c1c', '#fffbe0', '#ffd414'][i % 4])); });
  gilt.frustumCulled = false; gilt.visible = false; add(gilt);
  let renderer = null; floor.onBeforeRender = (rr) => { renderer = rr; };
  finale = painting(group, () => renderer, gilt, [ring, foot]);

  const eye = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40).rotateX(-Math.PI / 2), YSTAR()); eye.position.set(V.in[0], 3.32, V.in[1]); fx(eye); add(eye);
  anim.push((t) => { eye.rotation.y = -t * 2; });
}

// ───── ゴールの一枚
let finale = null;
function painting(world, renderer, trail, hide) {
  let rt = null, frame = null, age = 0;
  const cam = new THREE.OrthographicCamera(-25, 25, 17.4, -17.4, 1, 260), c = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const PW = 10, PH = PW * 34.8 / 50;
  const make = () => {
    const g = new THREE.Group();
    rt = new THREE.WebGLRenderTarget(1500, 1044, { type: THREE.HalfFloatType, samples: 4 });
    const weave = canvasTex(512, (x, s) => { const r = rng(3); x.scale(s, s); for (let i = 0; i < 2600; i++) dab(x, r(), r(), Math.sin(r() * 6) * 2, 0.025, 0.007, r() < 0.5 ? '#fff6d0' : '#101850'); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: rt.texture, fog: false }));
    const grain = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: weave, transparent: true, opacity: 0.16, depthWrite: false, fog: false })); grain.position.z = 0.01;
    // 額。内から外へ、細い金、暗い溝、太い金の彫り
    const list = [], bar = (o, w, z, h) => { for (const [x, y, lx, ly] of [[0, PH / 2 + o, PW + o * 2 + w, w], [0, -PH / 2 - o, PW + o * 2 + w, w], [PW / 2 + o, 0, w, PH + o * 2 - w], [-PW / 2 - o, 0, w, PH + o * 2 - w]]) list.push(part(block(lx, ly, 0.1), h, [x, y, z])); };
    bar(0.05, 0.1, 0.02, '#fff0a0'); bar(0.16, 0.12, 0, '#7a4808'); bar(0.44, 0.44, 0.02, '#e8a818'); bar(0.7, 0.1, 0.05, '#ffe068'); bar(0.82, 0.14, 0.02, '#a86c08');
    for (const [w, h, x, y, turn] of [[PW + 0.9, 0, 0, PH / 2 + 0.44, 0], [PW + 0.9, 0, 0, -PH / 2 - 0.44, 0], [PH + 0.9, 0, PW / 2 + 0.44, 0, 1], [PH + 0.9, 0, -PW / 2 - 0.44, 0, 1]]) {
      const n = Math.round(w / 0.34); for (let i = 0; i <= n; i++) { const u = -w / 2 + i * w / n; list.push(part(spindle(0.1, 0.24), i & 1 ? '#fff2a0' : '#ffc828', turn ? [x, u, 0.16] : [u, y, 0.16], [0, 0, (turn ? 0 : Math.PI / 2) + (i & 1 ? 0.7 : -0.7)])); }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) { list.push(part(orb(0.34, 12, 8), '#ffd848', [x * (PW / 2 + 0.44), y * (PH / 2 + 0.44), 0.1], null, [1, 1, 0.5])); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; list.push(part(spindle(0.12, 0.3), '#fff0a0', [x * (PW / 2 + 0.44) + Math.cos(t) * 0.44, y * (PH / 2 + 0.44) + Math.sin(t) * 0.44, 0.1], [0, 0, t - Math.PI / 2])); } }
    const gold = new THREE.Mesh(mergeGeometries(list), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    for (const [m, o] of [[face, 50], [grain, 51], [gold, 52]]) { m.material.transparent = true; m.renderOrder = o; }
    g.add(face, grain, gold); g.userData.fx = true; return g;
  };
  // 面全体を斜め上から一枚に描く
  const paint = (scene) => {
    const r = renderer(), fog = scene.fog, far = fog && [fog.near, fog.far], old = r.getRenderTarget();
    world.updateWorldMatrix(true, false); world.getWorldQuaternion(q);
    c.set(15, 6.3, 15); world.localToWorld(c); d.set(1, 0.98, 1).normalize(); up.set(0, 1, 0);
    cam.position.copy(c).addScaledVector(d, 100); cam.up.copy(up); cam.lookAt(c); cam.updateMatrixWorld();
    const seen = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); trail.visible = true;
    if (fog) { fog.near = 1e5; fog.far = 2e5; }
    r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(old);
    if (fog) [fog.near, fog.far] = far;
    hide.forEach((o, i) => { o.visible = seen[i]; }); trail.visible = false;
  };
  return (w, camera, scene, dt) => {
    if (!w.done) { age = 0; if (frame) frame.visible = false; return; }
    if (!renderer()) return;
    if (!frame) { frame = make(); frame.visible = false; world.add(frame); }
    if (!age) { frame.visible = false; paint(scene); }
    age += Math.min(0.05, dt || 1 / 60);
    // 幕の内側、結果の文字の上に収める
    const k = 1 - (1 - clamp(age / 1.5)) ** 3, wide = Math.min(0.56, 0.5 * 1.3 / camera.aspect) * (1 + 0.9 * (1 - k)), D = camera.near + 4;
    camera.updateMatrixWorld();
    const at = (x, y, out) => { out.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(camera.position).normalize(); camera.getWorldDirection(d); return out.multiplyScalar(D / out.dot(d)).add(camera.position); };
    at(0.5 - wide / 2, 0.395, a); at(0.5 + wide / 2, 0.395, b); const size = a.distanceTo(b) / (PW + 1.8);
    at(0.5, 0.395 + 0.1 * (1 - k), c); world.updateWorldMatrix(true, false); world.worldToLocal(c); frame.position.copy(c);
    world.getWorldQuaternion(q).invert(); frame.quaternion.copy(q).multiply(camera.quaternion);
    frame.scale.setScalar(size); frame.visible = true;
  };
}

// 場所ごとの空気の色。球の位置で混ぜる
const AIR = [['#8a7ad0', '#fff0d0', 3.0, 0.3], ['#58b0a0', '#fff6c8', 3.3, 0.3], ['#c89030', '#ffe090', 3.1, 0.3], ['#2a2c80', '#ffc880', 2.2, 0.42], ['#122a70', '#a8c0ff', 2.0, 0.48], ['#16307c', '#ffe4a0', 2.2, 0.34]]
  .map(([haze, sun, power, bloom]) => ({ haze: lin(haze), sun: lin(sun), power, bloom }));
const mood = (() => {
  const h = new THREE.Color(), s = new THREE.Color(), weights = [0, 0, 0, 0, 0, 0];
  let cur = null;
  return (t, w, { sun, haze, bloom, ball: b, camera, scene, dt }) => {
    finale?.(w, camera, scene, dt);
    const p = b.position; let sum = 0;
    ZONES.forEach((z, i) => { const d = (p.x - z.at[0]) ** 2 + (p.z - z.at[1]) ** 2; weights[i] = 1 / (d * d + 30); sum += weights[i]; });
    let power = 0, glowK = 0; h.setRGB(0, 0, 0); s.setRGB(0, 0, 0);
    AIR.forEach((a, i) => { const k = weights[i] / sum; h.r += a.haze.r * k; h.g += a.haze.g * k; h.b += a.haze.b * k; s.r += a.sun.r * k; s.g += a.sun.g * k; s.b += a.sun.b * k; power += a.power * k; glowK += a.bloom * k; });
    cur = h;
    haze.color.copy(h); sun.color.copy(s); sun.intensity = power; if (bloom) bloom.strength = glowK;
  };
})();

export default {
  ground: GROUND, dust: [0.12, 0.05, '#ffe890'],
  floor: { main: ['#ffffff', '#e8e0d0'], table: ['#ffffff', '#e6dccb'], petal: ['#ffffff', '#ecdcc0'], straw: ['#ffffff', '#ead9b4'], parlor: ['#ffffff', '#c8c4ee'], station: ['#ffffff', '#c4d4f4'], cloud: ['#ffffff', '#d0dcf8'] },
  rail: { color: '#e06a12', roughness: 0.45, clearcoat: 0.5 },
  trim: { color: '#ffd028', roughness: 0.3, metalness: 0.4, emissive: '#6a4400' },
  skirt: 0.8, thick: 0.3,
  mat: (name) => floorMat(name === 'main' ? 'table' : name),
  side: (name) => wallMat(name),
  sheet: (s, kit) => SHEET[s.skin]?.(s, kit) || null,
  mover, goal, check,
  sky(g, W, H, r) { g.save(); g.scale(W / 24, H / 16); nightSky(g, r, 24, 16, { moon: false, stars: 12 }); g.restore(); },
  build, mood,
};
