// 「湖がふくらむ村」の見た目。水面の高さは、いかだの位置で決まる
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const P = () => window.KatamukiMizumura;
const BED = -1.25, LOW = -1.65, HIGH = 7.72;

// 時間の段: 0 乾いた昼 / 1 雨 / 2 晴れた朝 / 3 昼の市場 / 4 夕暮れ / 5 灯
const KEY = {
  sun: ['#fff0cc', '#c4d4e8', '#ffe9b8', '#fff4dc', '#ffb454', '#8c94e0'],
  power: [2.7, 2.2, 2.6, 2.5, 2.4, 0.9],
  env: [0.7, 0.9, 0.7, 0.75, 0.7, 0.45],
  water: ['#8a6a44', '#b0804c', '#2c8884', '#1c8486', '#3c5890', '#16306c'],
  haze: ['#e8d8b4', '#b4c4c8', '#b4d8c4', '#bfe0e4', '#f4bc80', '#40589c'],
  top: ['#4c90d0', '#647890', '#5ca0d4', '#3c8cd8', '#3c4c98', '#10163c'],
  mid: ['#b8d4e4', '#9cb0bc', '#c4e4dc', '#c8e8f0', '#f0a870', '#34509c'],
  low: ['#f4e2b4', '#c8d0c8', '#f0f0cc', '#f4f4dc', '#ffd060', '#ffb050'],
  bloom: [0.3, 0.25, 0.3, 0.3, 0.55, 0.9],
};
const mixC = (list, ph, out = new THREE.Color()) => { const i = clamp(Math.floor(ph), 0, list.length - 2); return out.set(list[i]).lerp(lin(list[i + 1]), clamp(ph - i)); };
const mixN = (list, ph) => { const i = clamp(Math.floor(ph), 0, list.length - 2), k = clamp(ph - i); return list[i] * (1 - k) + list[i + 1] * k; };

// ───── 絵
const pics = {};
const pic = (key, draw, rep, size = 512) => {
  if (!pics[key]) { const t = canvasTex(size, (g, s) => draw(g, s, rng(key.length * 131 + 7))); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); pics[key] = t; }
  return pics[key];
};
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const w = a + r() * (b - a); g.beginPath(); g.ellipse(r() * s, r() * s, w, w * (0.45 + r() * 0.5), r() * TAU, 0, TAU); g.fill(); } };
const planks = (key, base, cols, gap) => pic(key, (g, s, r) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 64) {
    g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(0, y + gap, s, 64 - gap * 2);
    g.strokeStyle = 'rgba(80,45,20,0.28)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { const q = y + 10 + r() * 44, x = r() * s; g.beginPath(); g.moveTo(x, q); g.bezierCurveTo(x + 40, q + 5, x + 90, q - 5, x + 150, q); g.stroke(); }
    g.fillStyle = 'rgba(60,35,15,0.5)'; const x = r() * s; g.fillRect(x, y, 4, 64); for (const d of [-14, 16]) { g.beginPath(); g.arc(x + d, y + 32, 3, 0, TAU); g.fill(); }
  }
});
const weave = () => pic('weave', (g, s, r) => {
  g.fillStyle = '#c99c52'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 32) for (let x = 0; x < s; x += 32) {
    const v = ((x + y) / 32) % 2; g.fillStyle = ['#ecc878', '#d8ac5c', '#f4d690', '#c49448'][Math.floor(r() * 4)];
    if (v) g.fillRect(x + 2, y + 6, 28, 20); else g.fillRect(x + 6, y + 2, 20, 28);
  }
});
const hide = () => pic('hide', (g, s, r) => { g.fillStyle = '#968a84'; g.fillRect(0, 0, s, s); speck(g, s, r, 500, ['#847a74', '#a89e96', '#746a64'], 3, 14); g.strokeStyle = 'rgba(30,24,20,0.6)'; g.lineWidth = 9; for (let x = 0; x <= s; x += 128) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 30, s / 2, x, s); g.stroke(); } });
const leaves = () => pic('pads', (g, s, r) => { g.fillStyle = '#3c6c30'; g.fillRect(0, 0, s, s); speck(g, s, r, 700, ['#5c9c3c', '#7cb848', '#4c8834', '#98c858'], 8, 26); speck(g, s, r, 24, ['#d8b4f0', '#f4e0ff'], 4, 8); });
const mudTex = () => pic('mud', (g, s, r) => {
  g.fillStyle = '#b89468'; g.fillRect(0, 0, s, s); speck(g, s, r, 400, ['#a88458', '#c8a87c', '#98784c'], 3, 30);
  g.strokeStyle = 'rgba(80,55,30,0.55)'; g.lineWidth = 3;
  const pts = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) pts.push([(i + 0.2 + r() * 0.6) * s / 9, (j + 0.2 + r() * 0.6) * s / 9]);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const a = pts[i * 9 + j]; for (const b of [i < 8 && pts[(i + 1) * 9 + j], j < 8 && pts[i * 9 + j + 1]]) if (b) { g.beginPath(); g.moveTo(...a); g.lineTo((a[0] + b[0]) / 2 + r() * 20 - 10, (a[1] + b[1]) / 2 + r() * 20 - 10); g.lineTo(...b); g.stroke(); } }
}, 26, 1024);
// 水面の細かい波の法線
const ripple = () => pic('ripple', (g, s, r) => {
  // 整数の周期なら継ぎ目が出ない
  const waves = Array.from({ length: 22 }, () => { const fx = Math.floor(r() * 17) - 8, fy = Math.floor(r() * 17) - 8 || 3; return [fx, fy, r() * TAU, 1 / Math.hypot(fx, fy)]; });
  const img = g.createImageData(s, s), h = (x, y) => waves.reduce((v, [fx, fy, p, a]) => v + Math.sin((x * fx + y * fy) / s * TAU + p) * a, 0);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * 5, dy = (h(x, y + 1) - h(x, y - 1)) * 5, l = Math.hypot(dx, dy, 1), i = (y * s + x) * 4;
    img.data[i] = 128 - dx / l * 127; img.data[i + 1] = 128 + dy / l * 127; img.data[i + 2] = 128 + 127 / l; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}, 9, 256);
function sky(g, W, H, ph) {
  const r = rng(11), q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#' + mixC(KEY.top, ph).getHexString()); q.addColorStop(0.5, '#' + mixC(KEY.mid, ph).getHexString()); q.addColorStop(1, '#' + mixC(KEY.low, ph).getHexString());
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  const cloud = ph < 0.5 ? 'rgba(255,255,255,0.35)' : ph < 1.6 ? 'rgba(60,70,84,0.55)' : ph < 3.5 ? 'rgba(255,255,255,0.6)' : ph < 4.5 ? 'rgba(255,190,150,0.55)' : 'rgba(150,130,200,0.3)';
  g.fillStyle = cloud;
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H * 0.62, w = W * (0.04 + r() * 0.1); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + (k - 2.5) * w * 0.32, y - Math.sin(k * 0.7) * w * 0.12, w * 0.3, w * (0.08 + r() * 0.08), 0, 0, TAU); g.fill(); } }
  if (ph > 3.4) { const k = clamp(ph - 3.4); const x = W * 0.3, y = H * 0.6, a = g.createRadialGradient(x, y, 0, x, y, H * 0.35); a.addColorStop(0, `rgba(255,240,190,${k})`); a.addColorStop(0.18, `rgba(255,190,90,${0.8 * k})`); a.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = a; g.fillRect(0, 0, W, H); }
}

// ───── 形
const dummy = new THREE.Object3D();
const tint = (g, hex) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.deleteAttribute('uv'); return q; };
const put = (g, p, rot, sc) => { dummy.position.set(...p); dummy.rotation.set(...(rot || [0, 0, 0])); dummy.scale.set(...(sc || [1, 1, 1])); dummy.updateMatrix(); return g.applyMatrix4(dummy.matrix); };
const ball = (hex, p, sc, rot, a = 8, b = 6) => put(tint(new THREE.SphereGeometry(1, a, b), hex), p, rot, sc);
const rock = (hex, p, sc, rot, d = 0) => put(tint(new THREE.IcosahedronGeometry(1, d), hex), p, rot, sc);
const pole = (hex, p, r0, r1, h, rot, n = 7) => put(tint(new THREE.CylinderGeometry(r0, r1, h, n), hex), p, rot);
const block = (hex, p, s, rot) => put(tint(new THREE.BoxGeometry(...s), hex), p, rot);
// 2 点を結ぶ棒
const bar = (hex, a, b, r, n = 6) => { const d = V3(...b).sub(V3(...a)), g = tint(new THREE.CylinderGeometry(r, r, d.length(), n), hex); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
const mesh = (list, m = vmat(), shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
function many(geo, m, list, shadow = false) {
  const o = new THREE.InstancedMesh(geo, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { dummy.position.set(...q.p); dummy.rotation.set(...(q.r || [0, 0, 0])); if (Array.isArray(q.s)) dummy.scale.set(...q.s); else dummy.scale.setScalar(q.s ?? 1); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; return o;
}
function chunks(geo, m, list, shadow = false) {
  const cells = new Map();
  for (const q of list) { const k = Math.floor(q.p[0] / 26) + ',' + Math.floor(q.p[2] / 26); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); }
  const g = new THREE.Group();
  for (const part of cells.values()) { const o = many(geo, m, part, shadow); o.computeBoundingSphere(); o.boundingSphere.radius += 9; o.frustumCulled = true; g.add(o); }
  return g;
}
const set = (o, i, p, r, s) => { dummy.position.set(...p); dummy.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) dummy.scale.set(...s); else dummy.scale.setScalar(s ?? 1); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); };

// 切妻の屋根。棟は x 方向
function roof(hex, w, d, h, y, edge) {
  const hw = w / 2, hd = d / 2, g = new THREE.BufferGeometry(), q = (a, b, c, e) => [...a, ...b, ...c, ...a, ...c, ...e];
  const pos = [...q([-hw, y, hd], [hw, y, hd], [hw, y + h, 0], [-hw, y + h, 0]), ...q([hw, y, -hd], [-hw, y, -hd], [-hw, y + h, 0], [hw, y + h, 0])];
  for (const s of [-1, 1]) pos.push(s * hw * 0.86, y, s * hd * 0.86, s * hw * 0.86, y, -s * hd * 0.86, s * hw * 0.86, y + h * 0.86, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const out = [tint(g, hex), bar(edge, [-hw, y + h + 0.02, 0], [hw, y + h + 0.02, 0], 0.06)];
  for (let i = 0; i <= 6; i++) { const x = -hw + i * w / 6; for (const s of [-1, 1]) out.push(bar(edge, [x, y + 0.03, s * hd], [x, y + h + 0.03, 0], 0.025, 4)); }
  return out;
}
// 家の本体。y = 0 が床。front は +z
function house(wall, top, trim, r) {
  const out = [block('#9c7048', [0, 0.06, 0], [3.2, 0.14, 2.6]), block(wall, [0, 0.8, -0.25], [2.5, 1.35, 1.7])];
  for (let i = -5; i <= 5; i++) out.push(block(trim, [i * 0.22, 0.8, 0.61], [0.03, 1.35, 0.02]));
  out.push(block('#4a2c1c', [-0.55, 0.62, 0.62], [0.55, 1.0, 0.03]), block('#2c3c48', [0.55, 0.9, 0.62], [0.6, 0.5, 0.03]), block(trim, [0.55, 1.18, 0.66], [0.72, 0.07, 0.08]), block(trim, [0.55, 0.62, 0.66], [0.72, 0.07, 0.08]));
  out.push(block('#2c3c48', [1.26, 0.9, -0.25], [0.03, 0.5, 0.6]), block(trim, [1.3, 1.18, -0.25], [0.06, 0.07, 0.72]));
  out.push(...roof(top, 3.3, 2.7, 0.95, 1.48, trim));
  for (let i = 0; i <= 6; i++) { const x = -1.5 + i * 0.5; if (i !== 3) out.push(pole(trim, [x, 0.4, 1.22], 0.025, 0.025, 0.55, null, 4)); }
  out.push(bar(trim, [-1.55, 0.68, 1.22], [-0.2, 0.68, 1.22], 0.035), bar(trim, [0.2, 0.68, 1.22], [1.55, 0.68, 1.22], 0.035));
  // 干した布と鉢
  for (let i = 0; i < 4; i++) out.push(block(['#e84c3c', '#f4c430', '#2c9cb4', '#f4f0e8', '#8c4cb0'][Math.floor(r() * 5)], [-1.2 + i * 0.3 + (i > 1 ? 1.3 : 0), 0.48, 1.27], [0.24, 0.36, 0.02]));
  for (const x of [-1.35, 1.35]) out.push(pole('#b85c34', [x, 0.28, 0.85], 0.16, 0.11, 0.3, null, 8), rock('#4c9c3c', [x, 0.56, 0.85], [0.22, 0.24, 0.22], [r(), r(), 0]));
  return out;
}
const WALLS = ['#c48c54', '#3c8ca4', '#d8b878', '#5c9c74', '#b45c48'], ROOFS = ['#c8bc94', '#a8583c', '#d0b470', '#6c8c9c', '#b4744c'], TRIMS = ['#6c4428', '#f0e4c8', '#7c4c2c', '#e8d8a8', '#f4ecd8'];
function stiltHouse(i) {
  const r = rng(40 + i), out = house(WALLS[i], ROOFS[i], TRIMS[i], r).map((g) => g.translate(0, 7.8, 0));
  for (const x of [-1.4, 0, 1.4]) for (const z of [-1.1, 1.1]) out.push(pole('#8c6440', [x, (7.8 + BED) / 2, z], 0.09, 0.13, 7.8 - BED, null, 5));
  for (const y of [1.2, 4.4]) for (const z of [-1.1, 1.1]) out.push(bar('#7c5434', [-1.4, y, z], [0, y + 2.6, z], 0.05, 4), bar('#7c5434', [0, y + 2.6, z], [1.4, y, z], 0.05, 4), bar('#7c5434', [-1.4, y + 2.6, z], [1.4, y + 2.6, z], 0.05, 4));
  // はしごと水位の古い跡
  for (const x of [-0.28, 0.28]) out.push(bar('#a87c50', [x, BED, 2.9], [x, 7.8, 1.3], 0.05, 5));
  for (let k = 1; k < 12; k++) { const q = k / 12; out.push(bar('#a87c50', [-0.28, BED + (7.8 - BED) * q, 2.9 - 1.6 * q], [0.28, BED + (7.8 - BED) * q, 2.9 - 1.6 * q], 0.04, 3)); }
  return mergeGeometries(out);
}
// 浮き家。y = 0 が水面
function raftHouse(i) {
  const r = rng(70 + i), out = house(WALLS[i], ROOFS[i], TRIMS[i], r).map((g) => g.translate(0, 0.35, 0));
  for (let k = 0; k < 6; k++) for (const z of [-1.05, 1.05]) out.push(pole(k % 3 ? '#2c74c0' : '#d8a030', [-1.35 + k * 0.54, 0.05, z], 0.26, 0.26, 0.6, [Math.PI / 2, 0, 0], 7));
  for (const z of [-1.4, 1.4]) out.push(bar('#c8a868', [-1.8, 0.3, z], [1.8, 0.3, z], 0.09));
  return mergeGeometries(out);
}
// 両面で描くひし形の葉 1 枚
function leaf(hex, p, rot, len) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([1, 0, 0, 0, 0, -0.55, -1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0.55], 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
  return put(tint(g, hex), p, rot, [len, len, len]);
}
function sunkTree(i, near) {
  const r = rng(90 + i), h = 9.6 + i * 0.45, out = [], greens = [['#3c7c38', '#5c9c3c', '#2c6434'], ['#4c8c34', '#84b444', '#3c7430'], ['#2c6c48', '#3c8c54', '#1c5438'], ['#6c9c34', '#a0bc48', '#4c8034']][i];
  out.push(pole('#6c5440', [0, (h + BED) / 2 - 0.4, 0], 0.12, 0.3, h - BED - 0.8, null, 7));
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + r(); out.push(bar('#6c5440', [0, h - 3 + k * 0.3, 0], [Math.cos(a) * 1.3, h - 1.4 + r() * 0.8, Math.sin(a) * 1.3], 0.07, 5), bar('#5c4634', [0, 1.6, 0], [Math.cos(a) * 1.1, BED, Math.sin(a) * 1.1], 0.09, 5)); }
  const clump = (hex, p, q) => put(tint(new THREE.IcosahedronGeometry(1, 0), hex), p, [r(), r() * 6, r()], [q, q * 0.68, q]);
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4, q = k < 3 ? 0.3 : 0.7 + r() * 0.8, c = [Math.cos(a) * q, h - 1.3 + r() * 1.3, Math.sin(a) * q], size = 0.62 + r() * 0.35;
    if (!near) { if (k < 7) out.push(clump(greens[k % 3], c, size * 1.12)); continue; }
    out.push(clump(greens[2], c, size * 0.6));
    for (let n = 0; n < 16; n++) {
      const u = r() * TAU, y = r() * 1.7 - 0.7, w = Math.sqrt(Math.max(0, 1 - y * y)), d = size * (0.8 + r() * 0.35);
      out.push(leaf(greens[y > 0.35 ? 1 : n % 3 ? 0 : 2], [c[0] + Math.cos(u) * w * d, c[1] + y * d * 0.7, c[2] + Math.sin(u) * w * d], [(r() - 0.5) * 1.1, r() * 6, (r() - 0.5) * 1.1], 0.25 + r() * 0.11));
    }
  }
  if (near) for (let k = 0; k < 10; k++) { const a = r() * TAU, q = 0.6 + r(); out.push(bar(greens[1], [Math.cos(a) * q, h - 1.3, Math.sin(a) * q], [Math.cos(a) * q * 1.05, h - 2.4 - r(), Math.sin(a) * q * 1.05], 0.025, 3)); }
  return mergeGeometries(out);
}
// 小舟。前は +x
function boat(hull, load, r) {
  const out = [block(hull, [0, 0.1, 0], [1.7, 0.18, 0.7]), block('#e8d0a0', [0, 0.22, 0.36], [1.7, 0.14, 0.07]), block('#e8d0a0', [0, 0.22, -0.36], [1.7, 0.14, 0.07])];
  for (const s of [-1, 1]) out.push(put(tint(new THREE.ConeGeometry(0.4, 0.8, 4), hull), [s * 1.2, 0.17, 0], [0, 0, -s * Math.PI / 2], [0.35, 1, 0.9]));
  if (load) for (let k = 0; k < 16; k++) out.push(ball(load[Math.floor(r() * load.length)], [-0.6 + (k % 6) * 0.24, 0.3 + (k > 11 ? 0.18 : 0), -0.18 + (k % 3) * 0.18], [0.13, 0.12, 0.13], null, 6, 4));
  return mergeGeometries(out);
}
// 木のおもちゃの人。帽子は円すい
function person(shirt, hat, seat) {
  const out = [pole(shirt, [0, seat ? 0.25 : 0.38, 0], 0.1, 0.2, 0.46, null, 9), ball('#d89c6c', [0, seat ? 0.62 : 0.75, 0], [0.16, 0.16, 0.16]), ball('#201410', [-0.05, seat ? 0.62 : 0.75, 0.0], [0.018, 0.02, 0.018])];
  for (const s of [-1, 1]) out.push(ball('#201410', [s * 0.06, seat ? 0.64 : 0.77, 0.145], [0.022, 0.028, 0.022], null, 5, 4), bar('#d89c6c', [s * 0.13, seat ? 0.4 : 0.54, 0], [s * 0.34, seat ? 0.5 : 0.66, 0.08], 0.04, 5));
  if (hat) out.push(put(tint(new THREE.ConeGeometry(0.3, 0.18, 12), hat), [0, seat ? 0.79 : 0.92, 0]));
  else out.push(ball('#181010', [0, seat ? 0.68 : 0.81, -0.03], [0.17, 0.13, 0.17]));
  return mergeGeometries(out);
}
const fish = () => mergeGeometries([ball('#dce8f0', [0, 0, 0], [0.2, 0.09, 0.05], null, 8, 5), put(tint(new THREE.ConeGeometry(0.09, 0.14, 3), '#a8c0d4'), [-0.24, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.3]), ball('#14202c', [0.13, 0.02, 0.045], [0.018, 0.018, 0.012], null, 5, 4)]);
function bird() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.12, 0, 0, -0.06, 0.16, -0.42, -0.1, 0, 0, 0.12, 0, 0, -0.1, 0, 0, -0.06, 0.16, 0.42], 3)); g.computeVertexNormals(); return g;
}
function duck(body, head) {
  return mergeGeometries([ball(body, [0, 0.14, 0], [0.2, 0.13, 0.14]), put(tint(new THREE.ConeGeometry(0.08, 0.16, 6), body), [-0.22, 0.2, 0], [0, 0, 1.1]), ball(head, [0.16, 0.32, 0], [0.09, 0.09, 0.085]), put(tint(new THREE.ConeGeometry(0.045, 0.11, 6), '#f4a020'), [0.27, 0.31, 0], [0, 0, -Math.PI / 2]), ...[-1, 1].map((s) => ball('#101010', [0.2, 0.35, s * 0.07], [0.014, 0.018, 0.014], null, 5, 4))]);
}
function buffalo() {
  const out = [ball('#57504c', [0, 0, 0], [0.34, 0.3, 0.3], null, 14, 10), ball('#8c7c74', [0, -0.1, 0.3], [0.2, 0.15, 0.14])];
  for (const s of [-1, 1]) {
    out.push(ball('#140c08', [s * 0.14, 0.08, 0.27], [0.035, 0.04, 0.03], null, 7, 5), ball('#140c08', [s * 0.08, -0.08, 0.43], [0.025, 0.02, 0.02], null, 6, 4));
    out.push(put(tint(new THREE.TorusGeometry(0.28, 0.05, 6, 12, 2.0), '#e4d8c0'), [s * 0.36, 0.34, 0], [0, s > 0 ? 0 : Math.PI, Math.PI * 1.05]), ball('#57504c', [s * 0.4, 0.06, 0], [0.17, 0.07, 0.07], [0, 0, s * -0.3]));
  }
  return mergeGeometries(out);
}
function croc() {
  const g = '#4c7c34', out = [ball(g, [0, 0, 0], [0.75, 0.17, 0.27], null, 12, 8), put(tint(new THREE.ConeGeometry(0.19, 1.0, 7), g), [-1.15, 0, 0], [0, 0, Math.PI / 2], [0.7, 1, 1]), ball(g, [0.82, 0.04, 0], [0.26, 0.14, 0.2])];
  out.push(block('#c8c474', [1.18, -0.05, 0], [0.55, 0.07, 0.24]));
  for (let i = 0; i < 9; i++) out.push(put(tint(new THREE.ConeGeometry(0.05, 0.13, 4), '#3c6428'), [0.45 - i * 0.16, 0.18 - (i > 5 ? (i - 5) * 0.03 : 0), 0]));
  for (const s of [-1, 1]) { out.push(ball('#f4e040', [0.86, 0.17, s * 0.12], [0.07, 0.07, 0.06]), ball('#101008', [0.91, 0.18, s * 0.14], [0.025, 0.045, 0.02], null, 6, 4), ball(g, [0.3, -0.06, s * 0.3], [0.16, 0.07, 0.11]), ball(g, [-0.4, -0.06, s * 0.28], [0.16, 0.07, 0.11])); }
  return mergeGeometries(out);
}
const crocJaw = () => mergeGeometries([block('#4c7c34', [0.3, 0.02, 0], [0.6, 0.09, 0.26]), ball('#4c7c34', [0.58, 0.05, 0], [0.09, 0.07, 0.12]), ...[0.12, 0.26, 0.4, 0.52].flatMap((x) => [-1, 1].map((s) => put(tint(new THREE.ConeGeometry(0.028, 0.08, 4), '#fffcec'), [x, -0.05, s * 0.11], [Math.PI, 0, 0])))]);
function pig(k = 1) {
  const p = '#f0a0a0', out = [ball(p, [0, 0.28, 0], [0.3, 0.26, 0.34], null, 12, 9), ball(p, [0, 0.42, 0.26], [0.2, 0.19, 0.18]), pole('#e88484', [0, 0.4, 0.45], 0.09, 0.09, 0.08, [Math.PI / 2, 0, 0], 9)];
  for (const s of [-1, 1]) out.push(put(tint(new THREE.ConeGeometry(0.08, 0.15, 5), p), [s * 0.13, 0.62, 0.24], [0.3, 0, s * -0.4]), ball('#241410', [s * 0.08, 0.48, 0.42], [0.026, 0.03, 0.02], null, 6, 4), ball('#a85c5c', [s * 0.035, 0.4, 0.495], [0.018, 0.025, 0.012], null, 5, 4), pole(p, [s * 0.16, 0.08, 0.14], 0.07, 0.06, 0.18, null, 7));
  return mergeGeometries(out).scale(k, k, k);
}

let S = null;
const state = (kit) => (S?.anim === kit.anim ? S : (S = { anim: kit.anim, level: LOW, floors: [] }));
const raftOf = (w) => w.movers.find((m) => m.type === 'tray' && m.skin === 'raft');
const levelOf = (w) => LOW + (HIGH - LOW) * ease(0.02, 1, raftOf(w)?.s ?? 0);

// ───── 動く物
function deck(kit, m, style) {
  const g = new THREE.Group(), walls = {}, out = [];
  if (style === 'net') {
    for (let i = 0; i < 9; i++) out.push(block(i % 2 ? '#e8c474' : '#cc9c4c', [-0.84 + i * 0.21, -0.05, 0], [0.19, 0.1, 1.9]));
    for (const s of [-1, 1]) out.push(bar('#8c5c30', [-1, 0, s * 0.96], [1, 0, s * 0.96], 0.09), bar('#8c5c30', [s * 0.96, 0, -1], [s * 0.96, 0, 1], 0.09));
  } else {
    for (let i = 0; i < 7; i++) out.push(block(i % 2 ? '#e0b878' : '#c89858', [-0.81 + i * 0.27, -0.06, 0], [0.25, 0.12, 1.9]));
    for (let i = 0; i < 4; i++) for (const z of [-0.6, 0.6]) out.push(pole(style === 'ferry' ? '#d8483c' : '#2c74c0', [-0.72 + i * 0.48, -0.36, z], 0.23, 0.23, 0.7, [Math.PI / 2, 0, 0], 10));
    for (const x of [-0.96, 0.96]) out.push(bar('#8c5c30', [x, -0.14, -1], [x, -0.14, 1], 0.09));
  }
  g.add(mesh(out));
  const SIDE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  for (const [k, [sx, sz]] of Object.entries(SIDE)) {
    const list = [], at = (u, y) => [sx ? sx * 0.93 : u, y, sz ? sz * 0.93 : u];
    for (const u of [-0.85, -0.28, 0.28, 0.85]) list.push(bar('#b88c48', at(u, 0), at(u, 0.5), 0.045));
    list.push(bar('#f0d488', at(-0.93, 0.5), at(0.93, 0.5), 0.065), bar('#d8b064', at(-0.93, 0.26), at(0.93, 0.26), 0.04));
    walls[k] = mesh(list); g.add(walls[k]);
  }
  kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].visible = !m.open.includes(k); });
  return g;
}
// 高い足場の脇に立つ、竹のてこの大きなすくい網
function dipNet(kit, m) {
  const g = deck(kit, m, 'net'), root = new THREE.Group(), pivot = V3(-31, 16.5, -15.5), r = rng(17);
  const legs = [];
  for (const [dx, dz] of [[-1.8, -1], [1.6, -0.6], [0, 1]]) legs.push(bar('#c89c50', [pivot.x + dx, BED, pivot.z + dz], [pivot.x, pivot.y + 0.4, pivot.z], 0.17, 8));
  for (const y of [8.2, 11, 14]) legs.push(put(tint(new THREE.TorusGeometry(0.25 + (17 - y) * 0.09, 0.07, 5, 12), '#8c5c30'), [pivot.x, y, pivot.z], [Math.PI / 2, 0, 0]));
  root.add(mesh(legs));
  const beam = mesh([pole('#d8b060', [0, 0.5, 0], 0.11, 0.2, 1, null, 9)]), stone = mesh([rock('#8c8478', [0, 0, 0], [0.9, 1.1, 0.9], [0.4, 0.2, 0], 1), put(tint(new THREE.TorusGeometry(0.95, 0.07, 5, 14), '#c8a868'), [0, 0, 0], [Math.PI / 2, 0, 0])]);
  const tail = beam.clone(), ropes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4), new THREE.MeshStandardMaterial({ color: '#f0dcae' }), 9); ropes.frustumCulled = false;
  root.add(beam, tail, stone, ropes);
  // 網の袋と銀の魚。袋は玉の台の下にさがる
  const bag = new THREE.Group(), pos = [], N = 16, rim = (a, q, y) => [Math.cos(a) * q, y, Math.sin(a) * q];
  for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) {
    const a = i / N * TAU, b = (i + 1) / N * TAU, q = (j) => 1.55 * Math.cos(j / 5 * 1.45), y = (j) => -0.15 - 1.6 * Math.sin(j / 5 * 1.45);
    pos.push(...rim(a, q(k), y(k)), ...rim(b, q(k + 1), y(k + 1)), ...rim(b, q(k), y(k)), ...rim(a, q(k + 1), y(k + 1)), ...rim(a, q(k), y(k)), ...rim(b, q(k), y(k)));
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#e8dcb4' })); bag.add(lines);
  const hoop = mesh([put(tint(new THREE.TorusGeometry(1.55, 0.08, 6, 32), '#b8843c'), [0, -0.15, 0], [Math.PI / 2, 0, 0])]); bag.add(hoop);
  const list = Array.from({ length: 150 }, () => ({ a: r() * TAU, q: Math.sqrt(r()) * 1.15, h: r(), w: r() * TAU, v: 2 + r() * 5 }));
  const fm = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.65, roughness: 0.22, emissive: lin('#304050'), emissiveIntensity: 0.5 });
  const fishes = many(fish(), fm, list.map(() => ({ p: [0, 0, 0] })));
  const jumpers = many(fish(), fm, Array.from({ length: 36 }, () => ({ p: [0, -99, 0] })));
  bag.add(fishes); root.add(bag, jumpers);
  const up = V3(0, 1, 0), span = (o, a, b) => { const d = b.clone().sub(a); o.position.copy(a); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(up, d.normalize()); };
  kit.anim.push((t, w) => {
    const c = V3(m.px, m.py, m.pz), tip = V3(m.px, m.py + 4.4, m.pz), back = pivot.clone().sub(tip).multiplyScalar(0.35).add(pivot);
    span(beam, pivot, tip); span(tail, pivot, back); stone.position.copy(back).y -= 1.2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16, e = V3(m.px + Math.cos(a) * 1.55, m.py - 0.15, m.pz + Math.sin(a) * 1.55), d = e.clone().sub(tip); dummy.position.copy(tip).addScaledVector(d, 0.5); dummy.scale.set(1, d.length(), 1); dummy.quaternion.setFromUnitVectors(up, d.normalize()); dummy.updateMatrix(); ropes.setMatrixAt(i, dummy.matrix); }
    dummy.position.copy(back); dummy.scale.set(1.6, 1.2, 1.6); dummy.quaternion.identity(); dummy.updateMatrix(); ropes.setMatrixAt(8, dummy.matrix); ropes.instanceMatrix.needsUpdate = true;
    bag.position.copy(c);
    const lively = m.going ? 1 : 0.35;
    list.forEach((f, i) => { const a = f.a + Math.sin(t * f.v * 0.3 + f.w) * 0.2 * lively, y = -1.55 + f.h * 1.15 + Math.abs(Math.sin(t * f.v + f.w)) * 0.3 * lively * f.h; set(fishes, i, [Math.cos(a) * f.q, y, Math.sin(a) * f.q], [Math.sin(t * f.v + f.w) * 0.5 * lively, -a + f.w, Math.sin(t * f.v * 1.3 + f.w) * 0.6 * lively], 2.1); });
    fishes.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 36; i++) { const f = list[i], u = (t * 0.8 + f.h) % 1, on = m.going !== 0 || (m.s > 0.02 && m.s < 0.98); set(jumpers, i, on ? [m.px + Math.cos(f.a) * (1.4 + u * 1.6), m.py - 0.4 + Math.sin(u * Math.PI) * 1.4 - u * 2.2, m.pz + Math.sin(f.a) * (1.4 + u * 1.6)] : [0, -99, 0], [f.w, -f.a, 1.2 - u * 2.4], 2.4); }
    jumpers.instanceMatrix.needsUpdate = true;
  });
  // ゴールの絵の手前を横切らないようにしまう
  kit.anim.push((t, w) => { root.visible = !w.done; });
  const all = new THREE.Group(); all.add(g, root); return all;
}
const moverMesh = {
  tray: (m, kit) => (m.skin === 'net' ? dipNet(kit, m) : deck(kit, m, m.skin)),
  bump: (m, kit) => {
    const o = new THREE.Group(), inner = new THREE.Group(); o.add(inner);
    if (m.skin === 'trap') {
      const list = [put(tint(new THREE.ConeGeometry(0.34, 0.75, 10, 1, true), '#c89c54'), [0, 0.37, 0])];
      for (let i = 0; i < 4; i++) list.push(put(tint(new THREE.TorusGeometry(0.32 - i * 0.075, 0.025, 5, 14), '#7c5428'), [0, 0.06 + i * 0.17, 0], [Math.PI / 2, 0, 0]));
      inner.add(mesh(list, vmat({ side: THREE.DoubleSide })));
    } else if (m.skin === 'heron') {
      const list = [ball('#eef2f4', [0, 0.55, 0], [0.24, 0.2, 0.34]), bar('#eef2f4', [0, 0.6, 0.2], [0, 1.02, 0.34], 0.05), ball('#eef2f4', [0, 1.05, 0.36], [0.09, 0.09, 0.11]), put(tint(new THREE.ConeGeometry(0.035, 0.34, 6), '#f4a020'), [0, 1.04, 0.6], [Math.PI / 2, 0, 0])];
      for (const s of [-1, 1]) list.push(bar('#e89830', [s * 0.09, 0, 0], [s * 0.07, 0.45, 0], 0.025), ball('#181818', [s * 0.07, 1.09, 0.41], [0.018, 0.022, 0.018], null, 5, 4));
      inner.add(mesh(list)); kit.anim.push((t) => { o.rotation.y = 0.6 + Math.sin(t * 0.7) * 0.6; });
    } else if (m.skin === 'melon') {
      const list = [ball('#3c8c34', [0, 0.27, 0], [0.34, 0.3, 0.34], null, 14, 10)];
      for (let i = 0; i < 7; i++) list.push(put(tint(new THREE.TorusGeometry(0.31, 0.022, 4, 20), '#a8d050'), [0, 0.27, 0], [0, i * Math.PI / 7, 0], [1.04, 0.93, 1]));
      list.push(ball('#f49020', [0.22, 0.12, 0.3], [0.14, 0.11, 0.14]), ball('#f4c430', [-0.26, 0.1, 0.24], [0.11, 0.1, 0.11]));
      inner.add(mesh(list, vmat({ roughness: 0.4 })));
    } else { inner.add(mesh([pig(1.15)])); kit.anim.push((t) => { o.rotation.y = 0.7 + Math.sin(t * 0.9 + m.x) * 0.8; }); }
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); inner.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  },
  slider: (m, kit) => {
    const o = new THREE.Group(), inner = new THREE.Group(); o.add(inner);
    if (m.skin === 'kidball') {
      const list = [rock('#c8943c', [0, 0, 0], [0.29, 0.29, 0.29], null, 1)];
      for (let i = 0; i < 4; i++) list.push(put(tint(new THREE.TorusGeometry(0.29, 0.03, 5, 20), i % 2 ? '#d8483c' : '#f4e4b0'), [0, 0, 0], [i * 0.8, i * 1.4, 0]));
      inner.add(mesh(list)); kit.anim.push(() => { inner.position.y = 0.3; inner.rotation.x = m.pz / 0.3; });
    } else {
      // 果物の手押し車と牛車
      const cart = m.skin === 'cart', list = [block(cart ? '#b4743c' : '#2c94a4', [0, 0.3, 0], [0.5, 0.2, 0.5])], r = rng(Math.round(m.a[0] * 7 + 90));
      for (const s of [-1, 1]) { list.push(put(tint(new THREE.TorusGeometry(0.2, 0.045, 6, 16), '#5c3418'), [s * 0.31, 0.22, 0], [0, Math.PI / 2, 0])); for (let k = 0; k < 4; k++) list.push(bar('#8c5c30', [s * 0.31, 0.22 - Math.sin(k * 0.79) * 0.2, -Math.cos(k * 0.79) * 0.2], [s * 0.31, 0.22 + Math.sin(k * 0.79) * 0.2, Math.cos(k * 0.79) * 0.2], 0.018, 4)); }
      for (let k = 0; k < 9; k++) list.push(cart ? ball(['#e8c468', '#d8ac4c'][k % 2], [-0.14 + (k % 3) * 0.14, 0.46 + (k > 5 ? 0.1 : 0), -0.12 + Math.floor(k / 3) * 0.1], [0.12, 0.09, 0.1]) : ball(['#f4c430', '#e84c3c', '#8cc840', '#c850a0'][Math.floor(r() * 4)], [-0.15 + (k % 3) * 0.15, 0.46, -0.15 + Math.floor(k / 3) * 0.15], [0.09, 0.09, 0.09]));
      inner.add(mesh(list));
    }
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; o.position.set(m.px, m.py, m.pz); inner.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  },
  seesaw: (m, kit) => {
    const o = new THREE.Group(), list = [], n = 10;
    for (let i = 0; i < n; i++) list.push(block(i % 2 ? '#d8a860' : '#c08c48', [-m.len + (i + 0.5) * m.len * 2 / n, -0.09, 0], [m.len * 2 / n - 0.04, 0.18, m.hw * 2]));
    for (const s of [-1, 1]) list.push(bar('#8c5c30', [-m.len, -0.14, s * m.hw], [m.len, -0.14, s * m.hw], 0.08));
    o.add(mesh(list)); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; });
    const g = new THREE.Group(); g.add(o, mesh([bar('#7c4c28', [m.x, BED, m.z - m.hw - 0.2], [m.x, m.y - 0.15, m.z - m.hw - 0.2], 0.16), bar('#7c4c28', [m.x, BED, m.z + m.hw + 0.2], [m.x, m.y - 0.15, m.z + m.hw + 0.2], 0.16), bar('#5c3418', [m.x, m.y - 0.16, m.z - m.hw - 0.2], [m.x, m.y - 0.16, m.z + m.hw + 0.2], 0.12)])); return g;
  },
};

// ───── 景色
function build(kit) {
  const s = state(kit), { group, anim, lv } = kit, r = rng(5), plan = P();
  const cells = [...lv.cells.values()].map((c) => [c.x + 0.5, c.z + 0.5, c.h[0]]);
  for (const q of lv.sheets) for (let i = 0; i < q.pts.length; i += 5) cells.push([q.pts[i][0], q.pts[i][2], 8]);
  for (const m of [plan.raft, plan.ferry, plan.net]) for (let k = 0; k <= 4; k++) cells.push([0, 2, 1].map((j) => m.a[j] + (m.b[j] - m.a[j]) * k / 4));
  for (let x = -18; x <= -13; x++) cells.push([x, -4, 8]);
  // 道に重ならず、玉を隠さない場所か。玉は (+k,+k,+k) の向きから見られる
  const clear = (x, z, bottom, top, rad) => !cells.some(([cx, cz, h]) => {
    if (Math.hypot(cx - x, cz - z) < rad + 0.9) return true;
    const k = clamp((x - cx + z - cz) / 2, Math.max(0, bottom - h), Math.max(0, top - h));
    return top > h + 0.6 && Math.hypot(cx + k - x, cz + k - z) < rad + 0.5;
  });
  const placed = [], free = (x, z, rad) => !placed.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad);
  const scatter = (n, box, bottom, top, rad, gap, fn) => { let c = 0; for (let k = 0; k < n * 40 && c < n; k++) { const x = box[0] + r() * (box[1] - box[0]), z = box[2] + r() * (box[3] - box[2]); if (!free(x, z, gap) || !clear(x, z, bottom, top, rad)) continue; placed.push([x, z, gap]); fn(x, z, c++); } return c; };

  s.stilts = [];
  // 乾いた底の草と石は、水が覆ったら描かない
  const dryG = new THREE.Group(); group.add(dryG);
  // 湖の底
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: mudTex(), roughness: 0.95 })); bed.position.set(-10, BED, 6); bed.receiveShadow = true; group.add(bed);
  // 水面
  const wm = new THREE.MeshStandardMaterial({ color: '#7a6448', roughness: 0.55, metalness: 0.1, normalMap: ripple(), normalScale: new THREE.Vector2(0.16, 0.16), transparent: true, opacity: 0.8, depthWrite: false });
  // 水が深くなるほど柱は見えなくなる
  const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), wm); water.position.set(-10, LOW, 6); water.userData.fx = true; water.receiveShadow = true; water.renderOrder = 1; group.add(water);
  s.water = water;

  // 高床の家。水が上がると床すれすれになる
  const stilts = [[], [], [], [], []], ringAt = [];
  const addStilt = (x, z, k, ry) => { stilts[k].push({ p: [x, 0, z], r: [0, ry, 0] }); for (const [dx, dz] of [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1], [0, 1.1]]) { const c = Math.cos(ry), n = Math.sin(ry); ringAt.push([x + dx * c + dz * n, z - dx * n + dz * c]); } };
  // 始まりと、いかだのまわりに見せる家
  for (const [x, z, k, ry] of [[29.5, 26.5, 0, 0.3], [24.5, 24, 1, 0.2], [13.5, 22.5, 2, 0.55], [13, 14.5, 4, 0.8], [33, 22, 3, 0.1]]) if (clear(x, z, BED, 11, 1.5)) { placed.push([x, z, 2.4]); addStilt(x, z, k, ry); }
  scatter(16, [4, 46, 4, 30], BED, 11, 1.7, 2.5, (x, z, i) => addStilt(x, z, i % 5, r() * 0.9));
  for (let k = 0; k < 5; k++) if (stilts[k].length) { const c = chunks(stiltHouse(k), vmat(), stilts[k], true); group.add(c); s.stilts.push(...c.children); }
  // 屋根の上の犬
  const dogHome = stilts[1][0]?.p || [24.5, 0, 24];
  const dog = mesh([ball('#d8a460', [0, 0.2, 0], [0.3, 0.19, 0.18]), ball('#d8a460', [0.28, 0.42, 0], [0.17, 0.16, 0.15]), ball('#f4e4c4', [0.42, 0.37, 0], [0.09, 0.07, 0.08]), ball('#140c08', [0.51, 0.39, 0], [0.03, 0.028, 0.035]), ...[-1, 1].flatMap((q) => [ball('#140c08', [0.4, 0.49, q * 0.075], [0.022, 0.028, 0.022], null, 5, 4), ball('#8c5c30', [0.24, 0.55, q * 0.12], [0.07, 0.13, 0.04], [q * 0.4, 0, 0]), bar('#d8a460', [0.18, 0, q * 0.1], [0.14, 0.2, q * 0.1], 0.05)]), bar('#d8a460', [-0.27, 0.25, 0], [-0.46, 0.5, 0], 0.035)]);
  dog.position.set(dogHome[0], 10.25, dogHome[2]); dog.rotation.y = -0.9; group.add(dog);
  anim.push((t) => { dog.scale.y = 1 + Math.sin(t * 7) * 0.02; });

  // 浮き家。始めは湖の底にあり、水と一緒に上がる
  const floatG = new THREE.Group(), mirror = new THREE.Group(), homes = [[], [], [], [], []], lamps = [];
  group.add(floatG);
  const addHome = (x, z, k, ry) => { homes[k].push({ p: [x, 0, z], r: [0, ry, 0] }); const c = Math.cos(ry), n = Math.sin(ry); for (const dx of [-1.2, 1.3]) lamps.push([x + dx * c + 1.35 * n, 1.55, z - dx * n + 1.35 * c]); };
  const fixedHomes = [[13.6, 0.5, 1, 0.5], [-9, -13, 0, 0.3], [-2, -14, 3, 0.7], [7, -9, 2, 0.6], [-19, -14, 4, 0.4], [-51, -23, 0, 0.5], [-60, -17, 1, 0.9], [-45, -21, 2, 0.2], [-66, -24, 3, 0.6], [-38, -20, 4, 0.5]];
  for (const [x, z, k, ry] of fixedHomes) if (clear(x, z, HIGH, 10.6, 1.6)) { placed.push([x, z, 2.5]); addHome(x, z, k, ry); }
  scatter(8, [6, 30, 8, 22], HIGH, 10.6, 1.8, 2.6, (x, z, i) => addHome(x, z, (i + 2) % 5, r() * 1.1));
  scatter(24, [-44, 18, -34, 4], HIGH, 10.6, 1.8, 2.8, (x, z, i) => addHome(x, z, i % 5, r() * 1.1));
  scatter(20, [-84, -34, -44, 4], HIGH - 1, 11, 1.8, 3, (x, z, i) => addHome(x, z, i % 5, r() * 1.1));
  const rm2 = vmat({ side: THREE.DoubleSide, roughness: 1 }); rm2.color.set('#8c8c94');
  for (let k = 0; k < 5; k++) if (homes[k].length) { const g = raftHouse(k); floatG.add(chunks(g, vmat(), homes[k])); const near = homes[k].filter((q) => q.p[0] < -36); if (near.length) mirror.add(chunks(g, rm2, near)); }
  mirror.scale.y = -1; floatG.add(mirror); s.mirror = mirror;
  const lampMat = new THREE.MeshStandardMaterial({ color: '#f4e4c0', emissive: lin('#ffb040'), emissiveIntensity: 0 });
  floatG.add(many(new THREE.SphereGeometry(0.15, 6, 4), lampMat, lamps.map((p) => ({ p }))));
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffa030', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glows = many(new THREE.CircleGeometry(0.22, 8).rotateX(-Math.PI / 2), glowMat, lamps.map((p) => ({ p: [p[0] + 0.25, 0.05, p[2] + 0.45], s: [1, 1, 3.2], r: [0, Math.PI / 4, 0] }))); glows.userData.fx = true; glows.renderOrder = 2; floatG.add(glows);
  s.lamp = lampMat; s.glow = glowMat; s.floatG = floatG;

  // 沈む森
  const trees = [[], [], [], []];
  const addTree = (x, z) => { const k = Math.floor(r() * 4); trees[k].push({ p: [x, 0, z], r: [0, r() * 6, 0], s: [0.85 + r() * 0.45, 1, 0.85 + r() * 0.45] }); ringAt.push([x, z]); };
  scatter(46, [-8, 22, -2, 26], BED, 11.4, 1.7, 1.25, (x, z) => addTree(x, z));
  scatter(24, [-20, 40, 34, 46], BED, 9.4, 1.0, 1.7, (x, z) => addTree(x, z));
  scatter(22, [-50, -8, -8, 14], BED, 11.4, 1.7, 1.8, (x, z) => addTree(x, z));
  scatter(16, [30, 52, 4, 30], BED, 11.4, 1.6, 1.8, (x, z) => addTree(x, z));
  const roadCells = [...lv.cells.values()], byRoad = (q) => roadCells.some((c) => Math.hypot(c.x - q.p[0], c.z - q.p[2]) < 13);
  for (let k = 0; k < 4; k++) for (const near of [true, false]) { const list = trees[k].filter((q) => byRoad(q) === near); if (list.length) group.add(chunks(sunkTree(k, near), vmat({ roughness: 0.9, side: THREE.DoubleSide }), list)); }
  // 水が柱に当たる白い輪
  const ringMat = new THREE.MeshBasicMaterial({ color: '#f4f0e0', transparent: true, opacity: 0, depthWrite: false });
  const rings = many(new THREE.RingGeometry(0.16, 0.3, 12).rotateX(-Math.PI / 2), ringMat, ringAt.map(([x, z]) => ({ p: [x, 0, z] }))); rings.userData.fx = true; rings.renderOrder = 2; group.add(rings);

  // 水に浮く草と小舟
  const weeds = [], flowers = [];
  for (let i = 0; i < 320; i++) { const x = -70 + r() * 115, z = -40 + r() * 82, a = r() < 0.5 ? 1 : 0.6; if (!clear(x, z, HIGH - 0.4, HIGH + 0.2, 0.5)) continue; for (let k = 0; k < 4; k++) weeds.push({ p: [x + r() * 1.2, 0.05, z + r() * 1.2], r: [r() * 0.4, r() * 6, r() * 0.4], s: a * (0.6 + r() * 0.6), c: ['#5c9c3c', '#7cb444', '#3c7c34'][k % 3] }); if (i % 6 === 0) flowers.push({ p: [x + 0.3, 0.3, z + 0.3], s: 0.8 + r() * 0.5 }); }
  const drift = new THREE.Group(); group.add(drift); s.drift = drift;
  drift.add(chunks(new THREE.CircleGeometry(0.28, 7).rotateX(-Math.PI / 2).scale(1, 1, 0.75), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), weeds));
  drift.add(chunks(mergeGeometries([0, 1, 2, 3, 4].map((i) => ball('#d8a8f4', [Math.cos(i * 1.26) * 0.09, 0, Math.sin(i * 1.26) * 0.09], [0.08, 0.04, 0.06], [0, -i * 1.26, 0.4], 6, 4))), vmat({ emissive: lin('#402060') }), flowers));
  const loads = [['#f4c430', '#e8a020'], ['#e84c3c', '#c82c3c'], ['#8cc840', '#4c9c34'], ['#dce8f0', '#a8c0d4'], null];
  const boats = [];
  const floats = new THREE.Group(); group.add(floats); s.boats = floats;
  const addBoat = (x, z, k, ry) => { const o = new THREE.Group(), list = [boat(['#2c84b4', '#c85434', '#3c8c5c', '#d89c34'][k % 4], loads[k % 5], r)]; o.add(mesh(list)); const man = new THREE.Mesh(person(['#e84c6c', '#f4a430', '#4c6cd0', '#8c4cb0'][k % 4], '#f4dc98', true), vmat()); man.position.set(-0.8, 0.2, 0); man.rotation.y = Math.PI / 2; man.castShadow = true; o.add(man); o.position.set(x, 0, z); o.rotation.y = ry; floats.add(o); boats.push({ o, x, z, ry, k }); };
  for (const [x, z, k, ry] of [[-6.5, -1.5, 0, 0.3], [-6, 1.5, 1, 2.5], [6.5, -3, 2, 1.2], [6, 1.5, 3, -0.7], [8.5, -5.5, 0, 0.9], [-7.5, -9, 1, -0.3], [1.5, -10, 2, 0.5], [-16, -10, 4, 0.2], [-27, 1.5, 3, 0.8], [-33, -5, 2, -0.5], [-55, -5, 0, 0.6], [-61, -10, 4, -0.8], [15, 17, 1, 1.9], [23, 8, 4, 0.4]]) if (clear(x, z, HIGH - 0.4, 9, 1.1)) addBoat(x, z, k, ry);
  anim.push((t) => { for (const b of boats) { b.o.position.y = Math.sin(t * 1.4 + b.x) * 0.05; b.o.position.x = b.x + Math.sin(t * 0.3 + b.k) * 0.3; b.o.rotation.x = Math.sin(t * 1.1 + b.z) * 0.04; } });

  // 浮かぶ学校(子どもが球を投げ合う)と、水に浮く菜園、たらいの猫
  const school = [block('#2c84c4', [0, 1.0, 0], [6.4, 1.7, 1.9]), ...roof('#e8a040', 7.2, 2.8, 1.1, 1.85, '#f4ecd8'), block('#a87c50', [0, 0.1, 0.3], [7, 0.16, 3])];
  for (let i = 0; i < 5; i++) school.push(block('#183040', [-2.4 + i * 1.2, 1.15, 0.96], [0.66, 0.66, 0.04]), block('#f4ecd8', [-2.4 + i * 1.2, 0.76, 1.0], [0.8, 0.08, 0.1]));
  for (let i = 0; i < 12; i++) school.push(pole('#2c74c0', [-3.2 + i * 0.58, -0.1, 1.5], 0.24, 0.24, 0.6, [Math.PI / 2, 0, 0], 9));
  const sch = mesh(school, vmat({ side: THREE.DoubleSide })); sch.position.set(-9, 0, -8.6); floatG.add(sch);
  const kids = [[-11.5, -6.7], [-10.4, -6.6], [-7.2, -6.7], [-6, -6.6]].map(([x, z], i) => { const k = mesh([person(['#f4f4f4', '#e84c3c', '#f4c430', '#4cb4a4'][i], null)]); k.scale.setScalar(0.8); k.position.set(x, 8.1, z); group.add(k); return k; });
  group.add(mesh([block('#a87c50', [-9, 7.98, -6.75], [7, 0.14, 1.4])]));
  const toss = mesh([ball('#e84c3c', [0, 0, 0], [0.18, 0.18, 0.18])]); group.add(toss);
  anim.push((t) => { kids.forEach((k, i) => { k.position.y = 8.05 + Math.abs(Math.sin(t * 4 + i * 1.7)) * 0.22; k.rotation.y = i < 2 ? Math.PI / 2 : -Math.PI / 2; }); const u = Math.sin(t * 1.5) * 0.5 + 0.5; toss.position.set(-11.2 + u * 5, 8.9 + Math.sin(u * Math.PI) * 1.5, -6.6); });
  const garden = [block('#7c5434', [0, 0.05, 0], [3, 0.2, 2])];
  for (let i = 0; i < 24; i++) garden.push(rock(['#5cb444', '#8cd04c', '#3c9434'][i % 3], [-1.2 + (i % 6) * 0.48, 0.3, -0.7 + Math.floor(i / 6) * 0.46], [0.2, 0.2, 0.2], [r(), r(), 0], 1), ...(i % 3 ? [] : [ball('#e84030', [-1.1 + (i % 6) * 0.48, 0.42, -0.62 + Math.floor(i / 6) * 0.46], [0.07, 0.07, 0.07])]));
  for (const [x, z] of [[-7, -0.5], [-23, 0.5]]) { const g = mesh(garden.map((q) => q.clone())); g.position.set(x, 0, z); floats.add(g); }
  const cat = mesh([put(tint(new THREE.CylinderGeometry(0.6, 0.45, 0.3, 16, 1, true), '#d8a030'), [0, 0.1, 0]), ball('#d89c6c', [0, 0.05, 0], [0.45, 0.04, 0.45]), ball('#e89438', [-0.05, 0.22, 0], [0.33, 0.17, 0.28]), ball('#e89438', [0.25, 0.28, 0.14], [0.17, 0.15, 0.15]), ...[-1, 1].map((q) => put(tint(new THREE.ConeGeometry(0.06, 0.12, 4), '#e89438'), [0.28 + q * 0.08, 0.43, 0.14])), ...[-1, 1].map((q) => block('#2c1408', [0.28 + q * 0.06, 0.3, 0.29], [0.07, 0.015, 0.01])), put(tint(new THREE.TorusGeometry(0.3, 0.05, 6, 14, 3.4), '#c87824'), [-0.05, 0.14, 0.02], [Math.PI / 2, 0, 0])], vmat({ side: THREE.DoubleSide }));
  floats.add(cat); anim.push((t) => { cat.position.set(5.6 + Math.sin(t * 0.25) * 0.4, Math.sin(t * 1.3) * 0.04, -0.6); cat.rotation.y = t * 0.12; });

  // ワニと豚の浮かぶ小屋
  const crocs = [[-14.6, -1.2, 0.4], [-16.6, -7.3, 2.8], [-13, -7.8, 1.2], [-17, -0.3, -0.5]].map(([x, z, ry], i) => { const o = new THREE.Group(), body = mesh([croc()]), jaw = new THREE.Mesh(crocJaw(), vmat()); jaw.position.set(0.92, 0.07, 0); o.add(body, jaw); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(i === 0 ? 1.2 : 0.95); floats.add(o); return { o, jaw, x, z, i }; });
  anim.push((t) => { for (const c of crocs) { const u = (t * 0.22 + c.i * 0.27) % 1; c.jaw.rotation.z = u < 0.35 ? Math.sin(u / 0.35 * Math.PI) * 0.75 : 0; c.o.position.y = 0.08 + Math.sin(t + c.i) * 0.03; } });
  const fenceAt = (x0, z0, w, d, top) => { const list = []; for (let x = x0; x <= x0 + w + 0.01; x += 0.55) for (const z of [z0, z0 + d]) list.push(bar('#c8a060', [x, HIGH - 0.6, z], [x, top, z], 0.06, 5)); for (let z = z0 + 0.55; z < z0 + d; z += 0.55) for (const x of [x0, x0 + w]) list.push(bar('#c8a060', [x, HIGH - 0.6, z], [x, top, z], 0.06, 5)); for (const z of [z0, z0 + d]) list.push(bar('#8c5c30', [x0, top - 0.15, z], [x0 + w, top - 0.15, z], 0.07)); for (const x of [x0, x0 + w]) list.push(bar('#8c5c30', [x, top - 0.15, z0], [x, top - 0.15, z0 + d], 0.07)); group.add(mesh(list)); };
  fenceAt(-18, -9, 6, 2.6, 8.25); fenceAt(-24, -9.2, 4.4, 2.6, 8.7);
  group.add(mesh([block('#c89c54', [-21.8, 7.62, -7.9], [4.2, 0.2, 2.4]), ...[[-23, -8], [-21.6, -7.4], [-20.4, -8.3]].map(([x, z], i) => put(pig(0.95), [x, 7.72, z], [0, 0.5 + i * 0.6, 0])), ...roof('#c8a860', 2.4, 2.6, 0.7, 8.9, '#7c5434').map((q) => q.translate(-22.8, 0, -7.9)), bar('#7c5434', [-23.9, 7.6, -9], [-23.9, 9, -9], 0.07), bar('#7c5434', [-21.7, 7.6, -9], [-21.7, 9, -9], 0.07), bar('#7c5434', [-23.9, 7.6, -6.8], [-23.9, 9, -6.8], 0.07), bar('#7c5434', [-21.7, 7.6, -6.8], [-21.7, 9, -6.8], 0.07)], vmat({ side: THREE.DoubleSide })));

  // 市場: 舟の並びと、甲板の上の屋台と人
  const stall = [];
  for (const [x, z, c] of [[-3.4, -7.4, '#e84c3c'], [0.4, -7.5, '#f4c430'], [3.6, -7.6, '#2c9cb4'], [-4.6, -4.8, '#8c4cb0'], [-4.6, -1.0, '#4cb46c']]) {
    stall.push(block('#a87c50', [x, 7.9, z], [1.7, 0.16, 1.1]), block('#8c5c30', [x, 8.25, z], [1.3, 0.5, 0.6]));
    for (const dx of [-0.75, 0.75]) stall.push(bar('#8c5c30', [x + dx, 8, z - 0.4], [x + dx, 9.7, z - 0.4], 0.05));
    for (let i = 0; i < 6; i++) stall.push(block(i % 2 ? '#f4ecd8' : c, [x - 0.7 + i * 0.28, 9.7, z - 0.2], [0.28, 0.05, 0.9], [0.35, 0, 0]));
    for (let i = 0; i < 12; i++) stall.push(ball(['#f4c430', '#e84c3c', '#8cc840', '#f49020'][(i + Math.round(x)) & 3], [x - 0.5 + (i % 6) * 0.2, 8.58, z - 0.12 + Math.floor(i / 6) * 0.22], [0.1, 0.09, 0.1], null, 6, 4));
    stall.push(person(c, '#f4dc98').translate(x + 0.1, 7.95, z - 0.45));
  }
  group.add(mesh(stall));

  // 水牛の頭。丸太の橋は水牛の背
  const heads = [[16.3, 12.5, 0.2], [13.2, 12.8, -0.3], [11.9, 8.9, 2.9]].map(([x, z, ry], i) => { const o = mesh([buffalo()]); o.position.set(x, 7.85, z); o.rotation.y = ry; o.scale.setScalar(1.7); group.add(o); return { o, x, z, ry, i }; });
  anim.push((t, w) => { for (const h of heads) { const near = Math.max(0, 1 - Math.hypot(w.ball.x - h.x, w.ball.z - h.z) / 3); h.o.position.y = 7.9 + Math.sin(t * 1.2 + h.i * 2) * 0.05 + near * 0.3; h.o.rotation.z = near * Math.sin(t * 9) * 0.12; h.o.visible = s.level > 6; } });
  const rumps = mesh([ball('#57504c', [14.5, 7.45, 9.7], [1.3, 0.45, 0.6]), ball('#4c4440', [13, 7.4, 12.2], [1.1, 0.42, 0.55]), ball('#57504c', [15.8, 7.4, 12.3], [1.0, 0.4, 0.5])]); group.add(rumps); anim.push(() => { rumps.visible = s.level > 6; });

  // 木道と甲板を支える柱と樽
  const posts = [], barrels = [];
  for (const c of lv.cells.values()) if (((c.x + c.z) & 1) === 0) { if (c.h[0] < 1) posts.push({ p: [c.x + 0.5, (c.h[0] + BED) / 2 - 0.1, c.z + 0.5] }); else barrels.push({ p: [c.x + 0.5, Math.min(...c.h) - 0.5, c.z + 0.5], r: [Math.PI / 2, 0, (c.x % 3) * 0.2], c: ['#2c74c0', '#2c74c0', '#d8a030', '#c84c34'][(c.x * 3 + c.z + 400) % 4] }); }
  group.add(many(new THREE.CylinderGeometry(0.11, 0.14, -BED, 7), new THREE.MeshStandardMaterial({ color: '#8c6440' }), posts, true));
  group.add(many(new THREE.CylinderGeometry(0.34, 0.34, 0.8, 12), new THREE.MeshStandardMaterial({ roughness: 0.45 }), barrels, true));

  // 乾いた湖底: 草むら、置き去りの舟、壺
  const tufts = [], stones = [];
  for (let i = 0; i < 220; i++) { const x = 0 + r() * 52, z = 6 + r() * 42; if (!clear(x, z, BED, BED + 0.6, 0.3)) continue; tufts.push({ p: [x, BED + 0.14, z], r: [r() * 0.3, r() * 6, r() * 0.3], s: 0.5 + r(), c: ['#b8a04c', '#8c8c3c', '#d8bc68'][i % 3] }); if (i % 3 === 0) stones.push({ p: [x + r() * 2, BED + 0.05, z + r() * 2], s: 0.08 + r() * 0.16, r: [r(), r(), r()] }); }
  dryG.add(chunks(mergeGeometries([0, 1, 2, 3, 4].map((i) => put(new THREE.ConeGeometry(0.05, 0.5, 4), [Math.cos(i * 1.3) * 0.12, 0.05, Math.sin(i * 1.3) * 0.12], [Math.sin(i * 1.3) * 0.5, 0, -Math.cos(i * 1.3) * 0.5]))), new THREE.MeshStandardMaterial(), tufts));
  dryG.add(chunks(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#a08864', flatShading: true }), stones));
  const dry = [];
  for (const [x, z, ry] of [[33.5, 36, 0.4], [24, 36.5, 2.1], [15, 31, -0.4], [26.5, 28, 0.9], [15, 20, 1.3]]) if (clear(x, z, BED, BED + 0.8, 1)) { dry.push(put(boat('#8c6440', null, r), [x, BED + 0.1, z], [0.12, ry, 0])); for (let i = 0; i < 4; i++) dry.push(pole('#b8643c', [x + 1.5 + r(), BED + 0.25, z + r()], 0.2, 0.14, 0.45, null, 9), ball('#b8643c', [x + 1.5 + r(), BED + 0.2, z - r()], [0.26, 0.22, 0.26])); }
  for (const [x, z] of [[25, 28.5], [31, 37.5], [15.5, 26]]) if (clear(x, z, BED, 1.4, 1)) { for (let i = 0; i < 4; i++) dry.push(bar('#8c6440', [x + (i % 2) * 2.2, BED, z + Math.floor(i / 2) * 0.2], [x + (i % 2) * 2.2, 0.5, z + Math.floor(i / 2) * 0.2], 0.06)); for (let i = 0; i < 14; i++) dry.push(put(fish(), [x + 0.15 + i * 0.15, 0.25, z], [0, 0, -Math.PI / 2])); dry.push(bar('#8c6440', [x, 0.45, z], [x + 2.2, 0.45, z], 0.04)); }
  if (dry.length) group.add(mesh(dry));

  // あひるは湖底を歩く玉の後をついてくる
  const trail = [], ducks = many(duck('#f4ecd0', '#f4ecd0'), vmat(), Array.from({ length: 5 }, () => ({ p: [0, -99, 0] })), true); group.add(ducks);
  anim.push((t, w) => {
    const b = w.ball;
    if (b.ground && b.y < 0.6 && b.z > 20 && (!trail.length || Math.hypot(b.x - trail[0][0], b.z - trail[0][1]) > 0.12)) { trail.unshift([b.x, b.z]); trail.length = Math.min(trail.length, 70); }
    for (let i = 0; i < 5; i++) {
      const k = 9 + i * 8, p = trail[k], q = trail[k - 3];
      if (p && s.level < BED) set(ducks, i, [p[0] + 0.5, 0.02 + Math.abs(Math.sin(t * 9 + i)) * 0.05, p[1] + 0.35], [Math.sin(t * 9 + i) * 0.15, -Math.atan2(q[1] - p[1], q[0] - p[0]), 0], 1);
      else if (s.level > 6) set(ducks, i, [-48 - i * 0.8 + Math.sin(t * 0.3) * 1.5, s.level, -6.6 - (i % 2) * 0.5], [0, Math.sin(t * 0.3) > 0 ? 0 : Math.PI, 0], 1.1);
      else set(ducks, i, [17.6 - i * 0.7, Math.max(BED, s.level), 29.6 + (i % 2) * 0.5], [0, i, 0], 1);
    }
    ducks.instanceMatrix.needsUpdate = true;
  });

  // ホテイアオイの花は、玉の重みで一緒に沈む
  const sheet = lv.sheets[0];
  if (sheet) {
    const pts = [], n = sheet.pts.length;
    for (let i = 0; i < n; i += 2) pts.push({ i, dx: (r() - 0.5) * 0.25, dz: (r() - 0.5) * 0.25, a: r() * 6, bloom: r() < 0.07 });
    const leafs = many(new THREE.SphereGeometry(0.2, 7, 4, 0, TAU, 0, Math.PI / 2).scale(1, 0.4, 0.75), new THREE.MeshStandardMaterial({ roughness: 0.55 }), pts.map((p, k) => ({ p: [0, 0, 0], c: ['#6cac40', '#8cc44c', '#4c8c34'][k % 3] })));
    const tops = pts.filter((p) => p.bloom), bl = many(mergeGeometries([0, 1, 2, 3, 4].map((i) => ball('#d8a8f4', [Math.cos(i * 1.26) * 0.07, 0.16 + (i % 2) * 0.05, Math.sin(i * 1.26) * 0.07], [0.07, 0.06, 0.07], null, 6, 4))), vmat({ emissive: lin('#382058') }), tops.map(() => ({ p: [0, 0, 0] })));
    group.add(leafs, bl);
    anim.push(() => {
      pts.forEach((p, k) => { const q = sheet.pts[p.i]; set(leafs, k, [q[0] + p.dx, q[1] - 0.01, q[2] + p.dz], [0, p.a, 0], 1); });
      tops.forEach((p, k) => { const q = sheet.pts[p.i]; set(bl, k, [q[0] + p.dx, q[1], q[2] + p.dz], [0, p.a, 0], 1); });
      leafs.instanceMatrix.needsUpdate = bl.instanceMatrix.needsUpdate = true;
      leafs.visible = bl.visible = s.level > 6;
    });
  }

  // 雨
  const rain = []; for (let i = 0; i < 700; i++) { const x = (r() - 0.5) * 30, y = r() * 16, z = (r() - 0.5) * 30; rain.push(x, y, z, x + 0.06, y - 0.55, z); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rain, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#dceaf8', transparent: true, opacity: 0, depthWrite: false });
  const drops = [0, 1].map(() => { const o = new THREE.LineSegments(rg, rainMat); o.userData.fx = true; o.frustumCulled = false; group.add(o); return o; });
  s.rain = { mat: rainMat, drops };

  // 水鳥の群れ。ゴールが近づくといっせいに飛び立つ
  const flocks = Array.from({ length: 16 }, (_, i) => ({ x: -96 + r() * 56, z: -46 + r() * 36, d: i * 0.12 + r() * 0.3, v: 2 + r() * 1.6, a: -2.4 + (r() - 0.5) * 1.2, h: 3 + r() * 7 }));
  // 1 羽の先頭から左右に開く並び
  const flock = Array.from({ length: 640 }, (_, i) => { const f = flocks[i % 16], n = Math.floor(i / 16), side = n % 2 ? 1 : -1, row = Math.ceil(n / 2) * 0.24; return { ...f, x: f.x + row * 1.6 * -Math.cos(f.a) + row * side * 0.8 * Math.sin(f.a) + (r() - 0.5) * 1.6, z: f.z + row * 1.6 * Math.sin(f.a) + row * side * 0.8 * Math.cos(f.a) + (r() - 0.5) * 1.6, d: f.d + row * 0.08, h: f.h + (r() - 0.5) * 1.4, w: r() * TAU, k: 1.2 + r() * 0.7 }; });
  const birds = many(bird(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flock.map((b, i) => ({ p: [0, -99, 0], c: i % 7 ? '#fff4ec' : '#ffc890' }))); group.add(birds);
  s.flock = { birds, list: flock, t0: null };
  anim.push((t, w) => {
    const f = s.flock, go = w.done || (w.ball.x < -41 && w.checkIndex >= 6);
    if (!go) f.t0 = null; else if (f.t0 === null) f.t0 = w.t;
    // 撮影の道具(window.K)はゴールで時間を止めるので、そのときは飛び立ったあとを見せる
    const age = f.t0 === null ? -1 : w.done && window.K ? 6 : w.t - f.t0;
    f.list.forEach((b, i) => {
      const u = age - b.d, flap = Math.sin(t * 11 * (u > 0 ? 1 : 0) + b.w);
      if (u <= 0) set(birds, i, [0, -99, 0], null, 0);
      else { const q = 1 - Math.exp(-u * 0.45); set(birds, i, [b.x + Math.cos(b.a) * b.v * u * 0.6, s.level + q * b.h + Math.sin(t * 2 + b.w) * 0.2, b.z - Math.sin(b.a) * b.v * u * 0.3], [0, b.a, 0], [b.k, b.k * (0.3 + flap * 1.3), b.k]); }
    });
    birds.instanceMatrix.needsUpdate = true;
    birds.visible = s.level > 6;
  });

  // 水が満ちてからの水面: 家の映り込み、睡蓮、魚の影
  const surface = new THREE.Group(); surface.visible = false; group.add(surface);
  const flat = (geo, m, list, order) => { const o = many(geo, m, list); o.userData.fx = true; o.renderOrder = order; surface.add(o); return o; };
  const toViewer = [0.62, 0.78], across = [0.78, -0.62], turn = Math.atan2(-across[1], across[0]);
  const glints = [];
  [...stilts, ...homes].forEach((list, n) => { const k = n % 5; for (const q of list) for (let i = 0; i < 7; i++) { const d = 1.7 + i * 0.62, j = (r() - 0.5) * 0.5, w = i < 3 ? 2.3 - i * 0.12 : 3 - (i - 3) * 0.66; glints.push({ p: [q.p[0] + toViewer[0] * d + across[0] * j, 0, q.p[2] + toViewer[1] * d + across[1] * j], r: [0, turn, 0], s: [w, 1, 1 - i * 0.09], c: i < 3 ? WALLS[k] : ROOFS[k] }); } });
  flat(new THREE.PlaneGeometry(1, 0.36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.42, depthWrite: false, roughness: 1 }), glints, 2);
  const pads = [], lotus = [];
  const front = [[24, 27], [27, 32.5], [33, 27], [19, 30], [26, 37], [35, 33]];
  for (let n = 0, i = 0; i < 600 && n < 34; i++) {
    const [x, z] = i < front.length ? front[i] : [2 + r() * 44, 13 + r() * 33];
    if (i >= front.length && (!free(x, z, 0.3) || !clear(x, z, HIGH - 0.4, HIGH + 0.3, 1.2))) continue;
    n++;
    for (let k = 0; k < 11; k++) { const px = x + (r() - 0.5) * 2.8, pz = z + (r() - 0.5) * 2.8; pads.push({ p: [px, 0.02 + k * 0.002, pz], r: [0, r() * 6, 0], s: 0.6 + r() * 0.8, c: ['#4c9c44', '#74b848', '#389048'][k % 3] }); if (k < 2) lotus.push({ p: [px, 0.2, pz], s: 0.8 + r() * 0.5, c: k ? '#fff0f4' : '#f488b0' }); }
  }
  flat(new THREE.CircleGeometry(0.42, 9, 0.35, TAU - 0.7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.6 }), pads, 2);
  surface.add(many(new THREE.ConeGeometry(0.2, 0.26, 7, 1, true).rotateX(Math.PI), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), lotus));
  const shadow = new THREE.BufferGeometry();
  shadow.setAttribute('position', new THREE.Float32BufferAttribute([0.5, 0, 0, 0.15, 0, -0.14, -0.3, 0, 0, 0.5, 0, 0, -0.3, 0, 0, 0.15, 0, 0.14, -0.3, 0, 0, -0.55, 0, -0.13, -0.55, 0, 0.13], 3));
  const schools = Array.from({ length: 11 }, (_, i) => ({ x: 8 + (i % 4) * 9 + r() * 6, z: 16 + Math.floor(i / 4) * 9 + r() * 6, R: 1.6 + r() * 1.6, v: (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.25) }));
  const swim = Array.from({ length: 242 }, (_, i) => ({ h: schools[i % 11], a: (i % 22) / 22 * 2.4 + r() * 0.3, q: (r() - 0.5) * 1.3, k: 1 + r() * 0.8 }));
  const shade = flat(shadow, new THREE.MeshBasicMaterial({ color: '#032c30', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), swim.map(() => ({ p: [0, 0, 0] })), 3);
  anim.push((t) => {
    surface.visible = s.level > 7.4; if (!surface.visible) return;
    surface.position.y = s.level + 0.04;
    swim.forEach((f, i) => { const a = f.a + t * f.h.v, R = f.h.R + f.q; set(shade, i, [f.h.x + Math.cos(a) * R, 0.01, f.h.z + Math.sin(a) * R], [0, -a - Math.sign(f.h.v) * Math.PI / 2, 0], f.k); });
    shade.instanceMatrix.needsUpdate = true;
  });
  // 引きの絵の手前に浮かべる小舟(下の道は水の中)
  for (const [x, z, k, ry] of [[20.5, 25.5, 1, 0.5], [30.5, 23, 2, -0.9], [22.5, 34, 0, -0.5], [29.5, 29, 3, 2.6], [32, 36, 4, -0.6]]) { addBoat(x, z, k, ry); const o = boats[boats.length - 1].o; o.scale.setScalar(1.5); surface.add(o); }

  // ゴールの近くを横切る、形の分かる数羽
  const wing = (side) => {
    const g = new THREE.BufferGeometry(), z = side;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0.28, 0, 0, -0.3, 0, 0, 0.16, 0, z * 0.95, -0.3, 0, 0, -0.26, 0, z * 0.9, 0.16, 0, z * 0.95], 3));
    g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
    const tip = g.clone(); tip.setAttribute('position', new THREE.Float32BufferAttribute([0.16, 0, z * 0.95, -0.26, 0, z * 0.9, -0.2, 0, z * 1.6, 0.16, 0, z * 0.95, -0.2, 0, z * 1.6, 0.02, 0, z * 1.5], 3));
    return mergeGeometries([tint(g, '#fffaf2'), tint(tip, '#3c3848')]);
  };
  const birdMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const trunk = mergeGeometries([ball('#fffaf2', [0, 0, 0], [0.45, 0.17, 0.19]), bar('#fffaf2', [0.3, 0.02, 0], [0.72, 0.22, 0], 0.055, 5), ball('#fffaf2', [0.76, 0.24, 0], [0.12, 0.09, 0.09]), put(tint(new THREE.ConeGeometry(0.05, 0.4, 5), '#f4a020'), [1.02, 0.22, 0], [0, 0, -Math.PI / 2]), ball('#181818', [0.8, 0.27, 0.085], [0.022, 0.022, 0.015], null, 5, 4), bar('#f4a020', [-0.35, -0.08, 0], [-0.85, -0.14, 0], 0.025, 3)]);
  // [画面の右へ, 画面の奥へ, 水面からの高さ]
  const close = [[-8, 1, 4.6], [-5.6, 3.2, 6], [-3.4, 0.6, 5.2], [3.6, 2.4, 4.4], [6, 0, 5.6], [8.4, 3.4, 6.4], [1, 5.5, 6.6]].map(([right, back, up], i) => {
    const o = new THREE.Group(), L = new THREE.Mesh(wing(-1), birdMat), R = new THREE.Mesh(wing(1), birdMat);
    o.add(new THREE.Mesh(trunk, birdMat), L, R); o.scale.setScalar(1.05 + (i % 3) * 0.15); o.visible = false; group.add(o);
    return { o, L, R, right, back, up, i };
  });
  anim.push((t, w) => {
    const f = s.flock, age = f.t0 === null ? -1 : w.done && window.K ? 6 : w.t - f.t0;
    for (const q of close) {
      q.o.visible = age > 0.4 && s.level > 6; if (!q.o.visible) continue;
      const rise = 1 - Math.exp(-age * 0.8), drift = Math.sin(t * 0.25 + q.i) * 1.2, x = q.right + drift, b = w.ball;
      q.o.position.set(b.x + 0.71 * x - 0.71 * q.back, s.level + q.up * rise + Math.sin(t * 2 + q.i) * 0.15, b.z - 0.71 * x - 0.71 * q.back);
      q.o.rotation.y = Math.PI / 4 + (q.i % 2) * 0.25;
      const flap = Math.sin(t * 6 + q.i * 1.7) * 0.6 + 0.12; q.L.rotation.x = flap; q.R.rotation.x = -flap;
    }
  });

  anim.push((t, w) => {
    s.level = levelOf(w);
    const high = clamp((s.level - BED) / 0.6);
    water.visible = s.level > BED - 0.02; water.position.y = s.level; wm.opacity = 0.74 + 0.22 * ease(2, 6.8, s.level);
    wm.normalMap.offset.set(t * 0.006, t * 0.011);
    floatG.position.y = floats.position.y = drift.position.y = Math.max(BED, s.level);
    mirror.visible = s.level > 6;
    dryG.visible = s.level < 4;
    // 水が覆ったあとの影は見えないので落とさない
    for (const o of s.stilts) o.castShadow = s.level < 3;
    drift.visible = high > 0.9;
    rings.visible = high > 0.5; rings.position.y = s.level + 0.02; ringMat.opacity = 0.5 + Math.sin(t * 2.4) * 0.12;
  });
}

export default {
  ground: BED, dust: [0.12, 0.5, '#fff0c8'],
  floor: { main: ['#e8c088', '#dcb078'], straw: ['#e8c474', '#dcb864'], vine: ['#c4b4ac', '#b0a29a'], leaf: ['#70a848', '#649c40'], wall: ['#a87c50', '#9c7048'] },
  rail: null, trim: null, skirt: () => 0.35, thick: 0.22,
  mat(k) {
    const map = k === 'straw' ? weave() : k === 'vine' ? hide() : k === 'leaf' ? leaves() : planks('deck', '#7c5434', ['#f0cc94', '#dcb478', '#e8c088', '#c89c64'], 3);
    return new THREE.MeshStandardMaterial({ map, vertexColors: k !== 'leaf', roughness: k === 'vine' ? 0.5 : 0.75, side: THREE.DoubleSide });
  },
  side(k) { return new THREE.MeshStandardMaterial({ color: k === 'vine' ? '#4c4440' : k === 'leaf' ? '#3c6c30' : '#7c5030', roughness: 0.85 }); },
  sky: (g, W, H) => sky(g, W, H, 0),
  rails(rails) {
    const rod = [], post = [], knot = [], o = new THREE.Object3D(), up = V3(0, 1, 0);
    for (const q of rails) {
      const u = V3(...q.u), v = V3(...q.v), c = V3(...q.c), len = q.e[0] * 2, top = c.clone().addScaledVector(v, q.e[1]), quat = new THREE.Quaternion().setFromUnitVectors(up, u);
      rod.push({ p: top, q: quat, s: [1, len, 1] }, { p: top.clone().addScaledVector(v, -q.e[1] * 0.9), q: quat, s: [0.65, len, 0.65] });
      const n = Math.max(1, Math.round(len / 1.1));
      for (let i = 0; i <= n; i++) { const at = c.clone().addScaledVector(u, -q.e[0] + len * i / n); post.push({ p: at, q: new THREE.Quaternion(), s: [1, q.e[1] * 2 + 0.12, 1] }); knot.push({ p: at.clone().addScaledVector(v, q.e[1]), q: quat, s: [1, 1, 1] }); }
    }
    const g = new THREE.Group(), add = (geo, color, list) => { const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.45 }), list.length); list.forEach((q, i) => { o.position.copy(q.p); o.quaternion.copy(q.q); o.scale.set(...q.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; g.add(im); };
    if (rails.length) { add(new THREE.CylinderGeometry(0.075, 0.075, 1, 7), '#f0d080', rod); add(new THREE.CylinderGeometry(0.06, 0.07, 1, 7), '#c89c4c', post); add(new THREE.CylinderGeometry(0.095, 0.095, 0.09, 7), '#8c5c28', knot); }
    return g;
  },
  mover: (m, kit) => { state(kit); return moverMesh[m.type]?.(m, kit) || null; },
  // 通過点は竹の先の旗。通ると橙に染まって立ち上がる
  check(c, i, kit) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#d8d0c0', side: THREE.DoubleSide, roughness: 0.6 }), flags = [];
    for (const [a, b] of [[0, 0], [1, 1]]) {
      const x = c.x + 0.15 + a * (c.w - 0.3), z = c.z + 0.15 + b * (c.d - 0.3);
      const stick = mesh([bar('#c89c4c', [x, c.h, z], [x, c.h + 1.25, z], 0.035)]); g.add(stick);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.18, 0, 0, -0.18, 0, 0.62, 0, 0], 3)); geo.computeVertexNormals();
      const f = new THREE.Mesh(geo, m); f.position.set(x, c.h + 1.05, z); g.add(f); flags.push(f);
    }
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.color.set(on ? '#ff8c20' : '#e8e0d0'); m.emissive.set(on ? '#803000' : '#000000'); flags.forEach((f, k) => { f.rotation.y = -0.8 + Math.sin(t * 3 + k * 2 + i) * 0.3; }); });
    return g;
  },
  // ゴールは、花を浮かべた船着き場と灯のともる柱
  goal(G, kit) {
    const g = new THREE.Group(), list = [], r = rng(3), lm = new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: lin('#ffa830'), emissiveIntensity: 1.8 });
    const cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; list.push(ball(['#ffd050', '#ff8c5c', '#f4ecd8', '#d8a8f4'][i % 4], [cx + Math.cos(a) * 2.05, G.h + 0.06, cz + Math.sin(a) * 2.05], [0.16 + r() * 0.05, 0.08, 0.16], [0, r() * 6, 0])); }
    for (const [x, z] of [[G.x + 0.2, G.z + 0.2], [G.x + G.w - 0.2, G.z + 0.2], [G.x + 0.2, G.z + G.d - 0.2]]) {
      list.push(bar('#c89c4c', [x, G.h, z], [x, G.h + 1.9, z], 0.07));
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 9), lm); lamp.position.set(x, G.h + 2.0, z); g.add(lamp);
      list.push(put(tint(new THREE.ConeGeometry(0.34, 0.2, 10), '#a8583c'), [x, G.h + 2.3, z]));
    }
    // 迎える家族。灯の輪の外で手を振る
    const folk = [['#e84c6c', 1.0, -1.9, -1.0], ['#4c6cd0', 1.15, -2.2, 0.2], ['#f4c430', 0.75, -1.5, -2.2]].map(([c, k, dx, dz]) => { const p = mesh([person(c, k > 0.9 ? '#f4dc98' : null)]); p.scale.setScalar(k); p.position.set(cx + dx, G.h, cz + dz); p.rotation.y = 0.9; g.add(p); return p; });
    kit.anim.push((t, w) => { folk.forEach((p, i) => { p.position.y = G.h + (w.done ? Math.abs(Math.sin(t * 6 + i)) * 0.35 : 0); p.rotation.z = Math.sin(t * 3 + i * 2) * 0.07; }); });
    g.add(mesh(list)); return g;
  },
  build,
  mood(t, w, e) {
    if (!S) return;
    const b = w.ball, dt = e.dt ?? 0.016, raft = raftOf(w);
    let target;
    if (w.checkIndex < 1) { const up = raft?.s ?? 0; target = up < 0.45 ? up * 2.2 : 1 + ease(0.45, 0.8, up); }
    else if (w.done) target = 4.2;
    else if (b.x > -2) target = 2 + ease(9, 1, b.z) * 0.9;
    else if (b.x > -23) target = 3;
    else if (b.x > -34) target = 3 + ease(-23, -30, b.x);
    else target = 4 + ease(-38, -50, b.x) * 0.2;
    if (S.ph === undefined || Math.abs(target - S.ph) > 1.2) S.ph = target; else S.ph += (target - S.ph) * Math.min(1, dt * 2.5);
    const ph = S.ph;
    mixC(KEY.sun, ph, e.sun.color); e.sun.intensity = mixN(KEY.power, ph);
    e.scene.environmentIntensity = mixN(KEY.env, ph);
    if (e.bloom) e.bloom.strength = mixN(KEY.bloom, ph);
    if (e.haze) { mixC(KEY.haze, ph, e.haze.color); const wet = ease(0.3, 1, ph) * (1 - ease(1.4, 2, ph)); e.haze.near = 34 - wet * 6; e.haze.far = e.haze.near + 62 - wet * 10; }
    if (S.water) mixC(KEY.water, ph, S.water.material.color);
    const night = ease(3.2, 4.2, ph);
    if (S.lamp) { S.lamp.emissiveIntensity = night * 3; S.glow.opacity = night * 0.45 * (S.level > 6 ? 1 : 0); }
    if (S.rain) { const k = ease(0.15, 0.7, ph) * (1 - ease(1.4, 1.95, ph)); S.rain.mat.opacity = k * 0.85; S.rain.drops.forEach((o, i) => { o.visible = k > 0.01; o.position.set(b.x, b.y - 6 + 16 * (i - ((t * 1.3) % 1)), b.z); }); }
    const bg = e.scene.background, step = Math.round(ph * 10);
    if (bg?.image?.getContext && bg.userData.step !== step) { bg.userData.step = step; sky(bg.image.getContext('2d'), bg.image.width, bg.image.height, step / 10); bg.needsUpdate = true; }

    // 引き: 水が柱を登るところ、すくい網、ゴール
    const cam = e.camera;
    if (!this.set || cam.position.distanceTo(this.set) > 1e-3) this.dist = cam.position.length();
    const rising = w.checkIndex < 1 && raft && raft.s > 0.01 ? ease(0.05, 0.6, raft.s) : 0;
    const arrived = w.checkIndex >= 1 && b.z < 14 && b.x > 17 ? ease(12.6, 14, b.z) : 0;
    const net = w.movers.find((m) => m.skin === 'net');
    const lift = net && w.checkIndex >= 5 && !w.done && b.x < -23 && b.x > -30 ? ease(0, 0.35, net.s) : 0;
    const end = w.done ? 1 : 0;
    const open = w.checkIndex < 1 ? (1 - (raft?.s ?? 0)) * ease(19, 27, b.z) : 0;
    const k = window.K ? 1 : Math.min(1, dt * 1.6);
    this.o = (this.o || 0) + (open - (this.o || 0)) * k;
    this.a = (this.a || 0) + (Math.max(rising, arrived) - (this.a || 0)) * k;
    this.n = (this.n || 0) + (lift - (this.n || 0)) * k;
    this.g = end ? (window.K ? 1 : Math.min(1, (this.g || 0) + dt / 2)) : 0;
    const A = this.a, N = this.n, O = this.o, g = ease(0, 1, this.g);
    const dir = V3(1, 0.98, 1).lerp(V3(1, 0.66, 1), O).lerp(V3(0.9, 0.48, 1.25), A).lerp(V3(1.2, 0.66, 0.8), N).lerp(V3(1.1, 0.44, 0.55), g).normalize();
    cam.position.copy(dir.multiplyScalar(this.dist * (1 + 0.45 * O + 0.85 * A + 0.35 * N + 0.55 * g)));
    this.set = (this.set || V3()).copy(cam.position);
    const look = V3(-9 * A - 2.5 * O, -2.6 * A + 3 * O, -7 * A - 2.5 * O).lerp(V3(-1.5, 0.6, 0), N).lerp(V3(-5.5, 1.2, -3.5), g);
    cam.lookAt(look);
    cam.far = cam.position.length() + 140; cam.updateProjectionMatrix();
  },
  react(e, { burst, world, sound }) {
    const b = world.ball;
    if (e.type === 'ride' && e.skin === 'raft') burst({ x: b.x, y: b.y - 0.3, z: b.z }, 40, 4, ['#e8f4ff', '#a8d8f0'], 1.0, 1);
    if (e.type === 'ding') burst({ x: b.x, y: b.y + 0.6, z: b.z }, 46, 4.5, ['#ffffff', '#ffe890', '#a8e0f0'], 1.0, 1);
    return false;
  },
};
