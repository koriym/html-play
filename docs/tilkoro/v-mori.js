// けものたちの行進の見た目。動物はどれも木と布の人形
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, FACE = Math.PI / 4, G0 = 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const beat = (t, k = 1) => Math.abs(Math.sin(t * Math.PI * 100 / 60 * k));

// ───── 絵
const made = {};
const pic = (k, size, draw) => (made[k] ||= canvasTex(size, (g, s) => draw(g, s, rng(k.length * 977 + size))));
const fleck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.3 + r() * 0.5; g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, (a + r() * b) * 0.6, r() * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; };
const P = {
  // 布地。細かい織り目と毛羽
  felt: () => pic('felt', 512, (g, s, r) => {
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, s, s); g.lineWidth = 1.5;
    for (let i = 0; i < 5200; i++) { const x = r() * s, y = r() * s, a = r() * TAU, c = 190 + r() * 65; g.strokeStyle = `rgb(${c},${c},${c})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); }
  }),
  grain: () => pic('grain', 512, (g, s, r) => {
    g.fillStyle = '#e4d8c4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { const x = r() * s; g.strokeStyle = ['#b89a70', '#cdb48c', '#fff4de'][Math.floor(r() * 3)]; g.lineWidth = 1 + r() * 5; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= s; y += 32) g.lineTo(x + Math.sin(y / s * TAU + i) * 8, y); g.stroke(); }
  }),
  grass: () => pic('grass', 512, (g, s, r) => { g.fillStyle = '#e4ecd0'; g.fillRect(0, 0, s, s); fleck(g, s, r, 1600, ['#b4cc88', '#f8ffd8', '#98b870', '#fff0b0'], 2, 7); }),
  earth: () => pic('earth', 512, (g, s, r) => {
    g.fillStyle = '#d8c4a0'; g.fillRect(0, 0, s, s); fleck(g, s, r, 700, ['#a88860', '#f4e4c0', '#8a6e4c'], 3, 10);
    for (let y = 70; y < s; y += 130) { g.strokeStyle = 'rgba(100,74,48,.55)'; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + y) * 14); g.stroke(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#b8b0a0', '#8c847a', '#d0c8b8'][i % 3]; g.beginPath(); g.ellipse(r() * s, r() * s, 10 + r() * 20, 8 + r() * 12, r() * 3, 0, TAU); g.fill(); }
  }),
  mane: () => pic('mane', 1024, (g, s, r) => {
    g.fillStyle = '#e89a34'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {
      const a = r() * TAU, q = 90 + r() * 420, l = 30 + r() * 90, sw = 0.16 + r() * 0.1;
      g.strokeStyle = ['#c86a1c', '#ffc050', '#f0a838', '#a85418', '#ffd878'][Math.floor(r() * 5)]; g.lineWidth = 4 + r() * 9;
      g.beginPath(); g.moveTo(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q); g.quadraticCurveTo(s / 2 + Math.cos(a + sw * 0.4) * (q + l * 0.5), s / 2 + Math.sin(a + sw * 0.4) * (q + l * 0.5), s / 2 + Math.cos(a + sw) * (q + l), s / 2 + Math.sin(a + sw) * (q + l)); g.stroke();
    }
    g.strokeStyle = '#fff0c0'; g.lineWidth = 6; g.setLineDash([22, 20]); g.beginPath(); g.arc(s / 2, s / 2, s * 0.47, 0, TAU); g.stroke();
  }),
  shell: () => pic('shell', 512, (g, s, r) => {
    g.fillStyle = '#b8c878'; g.fillRect(0, 0, s, s);
    const q = 64;
    for (let j = -1; j < 10; j++) for (let i = -1; i < 7; i++) {
      const x = i * q * 1.5, y = j * q * 1.154 + (i & 1) * q * 0.577;
      for (const [k, c] of [[0.97, '#5c6c34'], [0.82, '#98b056'], [0.56, '#c0d078'], [0.28, '#e0e8a0']]) { g.fillStyle = c; g.beginPath(); for (let n = 0; n < 6; n++) g.lineTo(x + Math.cos(n * TAU / 6) * q * k, y + Math.sin(n * TAU / 6) * q * k); g.fill(); }
    }
    fleck(g, s, r, 300, ['#e8f0b0', '#788c48'], 1, 4);
  }),
};

// ───── 形
const O = new THREE.Object3D();
const put = (g, p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return g.applyMatrix4(O.matrix); };
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color(c);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); return q;
};
const shade = (o) => { o.castShadow = o.receiveShadow = true; return o; };
let feltM, woodM, glossM;
const felt = () => (feltM ||= phys({ vertexColors: true, map: P.felt(), bumpMap: P.felt(), bumpScale: 1.6, roughness: 0.88, sheen: 0.7, sheenColor: lin('#fff0d8') }));
const wood = () => (woodM ||= phys({ vertexColors: true, map: P.grain(), roughness: 0.45, clearcoat: 0.4 }));
const gloss = () => (glossM ||= phys({ vertexColors: true, roughness: 0.2, clearcoat: 1 }));
const mesh = (list, m = felt()) => shade(new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m));
const blob = (c, p, s, r, a = 11, b = 8) => tint(put(new THREE.SphereGeometry(1, a, b), p, r, s), c);
const pole = (c, p, r0, r1, h, r, k = 12) => tint(put(new THREE.CylinderGeometry(r0, r1, h, k), p, r), c);
const cone = (c, p, rad, h, r, k = 10) => tint(put(new THREE.ConeGeometry(rad, h, k), p, r), c);
const slab = (c, p, s, r) => tint(put(new THREE.BoxGeometry(...s), p, r), c);
const ring = (c, p, R, t, r, k = 28, arc = TAU) => tint(put(new THREE.TorusGeometry(R, t, 8, k, arc), p, r), c);
// 画面の外を描かずに済むよう、場所ごとに分ける
const spread = (g, m, list, cast = true) => {
  const cells = {};
  for (const q of list) (cells[Math.floor(q.p[0] / 14) + ':' + Math.floor(q.p[2] / 14)] ||= []).push(q);
  return group(...Object.values(cells).map((l) => { const o = many(g, m, l); o.castShadow = cast; o.computeBoundingSphere(); return o; }));
};
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { O.position.set(...q.p); O.rotation.set(...(q.r || [0, 0, 0])); if (Array.isArray(q.s)) O.scale.set(...q.s); else O.scale.setScalar(q.s ?? 1); O.updateMatrix(); o.setMatrixAt(i, O.matrix); if (q.c) o.setColorAt(i, c.set(q.c)); });
  return shade(o);
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };

// 先細りの管。set で曲げ直す
function tube(n, k, color) {
  const W = k + 1, pos = new Float32Array((n + 1) * W * 3), uv = new Float32Array((n + 1) * W * 2), col = new Float32Array((n + 1) * W * 3), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * W + j, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const c = new THREE.Color();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const v = i * W + j; uv.set([i / n * 3, j / k * 2], v * 2); c.set(color(i / n)).toArray(col, v * 3); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const T = V3(), S = V3(), U = V3(), up = V3(0, 1, 0);
  g.set = (pts, radius) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)));
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = curve.getPoint(t), r = radius(t); curve.getTangent(t, T);
      S.crossVectors(T, up); if (S.lengthSq() < 1e-4) S.set(1, 0, 0); S.normalize(); U.crossVectors(S, T);
      for (let j = 0; j <= k; j++) { const a = j / k * TAU, x = Math.sin(a) * r, y = -Math.cos(a) * r; pos.set([p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y, p.z + S.z * x + U.z * y], (i * W + j) * 3); }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  };
  return g;
}
const hose = (pts, r0, r1, c, n = 20, k = 10) => tube(n, k, () => c).set(pts, (t) => r0 + (r1 - r0) * t);

// 顔。+z が前。目は黒いボタンに白い光、ほおは桃色
const face = (list, y, z, gap, r, cheek = true) => {
  for (const s of [-1, 1]) {
    list.push(blob('#201408', [s * gap, y, z], [r, r * 1.15, r * 0.7], null, 12, 10), blob('#ffffff', [s * gap - r * 0.25, y + r * 0.4, z + r * 0.62], [r * 0.3, r * 0.3, r * 0.15], null, 8, 6));
    if (cheek) list.push(blob('#f08a80', [s * gap * 1.55, y - r * 1.9, z - r * 0.35], [r * 1.05, r * 0.7, r * 0.4], [0, s * 0.45, 0], 10, 8));
  }
};
// 縫い目。楕円に沿って短い糸を並べる
const stitch = (list, c, p, rx, ry, n, r = [0, 0, 0]) => {
  const e = new THREE.Euler(...r);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, v = V3(Math.cos(a) * rx, Math.sin(a) * ry, 0).applyEuler(e), g = new THREE.BoxGeometry(0.11, 0.028, 0.028); g.rotateZ(a + Math.PI / 2); g.applyQuaternion(new THREE.Quaternion().setFromEuler(e)); g.translate(p[0] + v.x, p[1] + v.y, p[2] + v.z); list.push(tint(g, c)); }
};

// ───── 動物。どれも原点が足もと(または頭の中心)で、前は +z
function lionHead() {
  const soft = [], hard = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; soft.push(blob(i & 1 ? '#c8641c' : '#e8862a', [Math.cos(a) * 0.78, Math.sin(a) * 0.78, -0.18 - (i & 1) * 0.08], [0.34, 0.34, 0.24], null, 12, 8)); }
  for (const s of [-1, 1]) soft.push(blob('#f4b848', [s * 0.55, 0.62, 0.02], [0.23, 0.23, 0.14]), blob('#d8705c', [s * 0.55, 0.62, 0.13], [0.12, 0.12, 0.06]));
  soft.push(blob('#f8c250', [0, 0, 0], [0.74, 0.7, 0.52], null, 24, 18), blob('#fff0d0', [-0.17, -0.24, 0.45], [0.24, 0.2, 0.2]), blob('#fff0d0', [0.17, -0.24, 0.45], [0.24, 0.2, 0.2]), blob('#fff0d0', [0, -0.42, 0.38], [0.2, 0.12, 0.16]));
  hard.push(blob('#6a3418', [0, -0.09, 0.66], [0.15, 0.1, 0.09]), slab('#6a3418', [0, -0.24, 0.66], [0.03, 0.16, 0.03]));
  face(hard, 0.14, 0.48, 0.25, 0.085);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) hard.push(slab('#fff8e8', [s * 0.5, -0.2 - i * 0.07, 0.55], [0.34, 0.015, 0.015], [0, -s * 0.35, s * (0.12 - i * 0.14)]));
  stitch(hard, '#a86a20', [0, 0.02, 0.5], 0.56, 0.54, 26);
  return group(mesh(soft), mesh(hard, gloss()));
}
function hen(body = '#fff4e0', wing = '#e8c090', cock = false) {
  const soft = [], hard = [];
  soft.push(blob(body, [0, 0.36, -0.04], [0.34, 0.32, 0.4]), blob(body, [0, 0.72, 0.18], [0.24, 0.24, 0.23]));
  for (const s of [-1, 1]) soft.push(blob(wing, [s * 0.31, 0.38, -0.08], [0.1, 0.19, 0.27], [0.25, 0, 0]));
  const tails = cock ? ['#2a8a6a', '#2c5cb0', '#c8402c', '#e8a020'] : [wing, body];
  tails.forEach((c, i) => soft.push(blob(c, [(i - tails.length / 2 + 0.5) * 0.09, 0.56 + (cock ? 0.14 : 0), -0.42 - (cock ? 0.06 : 0)], [0.07, cock ? 0.42 : 0.2, 0.12], [-0.7 - i * 0.12, 0, 0])));
  for (let i = 0; i < 3; i++) soft.push(blob('#d8342c', [0, 0.96 + (i === 1 ? 0.04 : 0) + (cock ? 0.03 : 0), 0.28 - i * 0.1], [0.045, cock ? 0.14 : 0.09, 0.075]));
  soft.push(blob('#d8342c', [0, 0.57, 0.38], [0.05, 0.1, 0.05]));
  hard.push(cone('#f0a020', [0, 0.69, 0.44], 0.075, 0.18, [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) hard.push(pole('#e89018', [s * 0.13, 0.06, 0], 0.03, 0.03, 0.14), blob('#e89018', [s * 0.13, 0.02, 0.07], [0.08, 0.025, 0.11]));
  face(hard, 0.77, 0.38, 0.11, 0.045, false);
  stitch(hard, '#b88858', [0, 0.36, 0.34], 0.2, 0.18, 14);
  return group(mesh(soft), mesh(hard, gloss()));
}
function mouse() {
  const soft = [], hard = [];
  soft.push(blob('#c8bcc8', [0, 0.22, 0], [0.2, 0.22, 0.2]), blob('#d8ccd8', [0, 0.5, 0.05], [0.18, 0.17, 0.18]), hose([[0, 0.12, -0.16], [0.18, 0.04, -0.36], [0.4, 0.14, -0.34], [0.46, 0.34, -0.22]], 0.035, 0.012, '#e8a0a0', 14, 6));
  for (const s of [-1, 1]) soft.push(blob('#c8bcc8', [s * 0.17, 0.68, 0], [0.13, 0.13, 0.05]), blob('#f4a8a8', [s * 0.17, 0.68, 0.04], [0.08, 0.08, 0.025]), blob('#f0c0b8', [s * 0.11, 0.04, 0.12], [0.07, 0.04, 0.1]));
  hard.push(blob('#d86a70', [0, 0.47, 0.23], [0.045, 0.04, 0.04])); face(hard, 0.55, 0.18, 0.08, 0.035);
  return group(mesh(soft), mesh(hard, gloss()));
}
function elephantHead(c = '#8fa8d8') {
  const soft = [], hard = [];
  soft.push(blob(c, [0, 0, 0], [1.15, 1.25, 1.0], null, 26, 20));
  for (const s of [-1, 1]) {
    soft.push(blob(c, [s * 1.45, 0.05, -0.35], [0.85, 1.15, 0.2], [0, s * 0.35, -s * 0.12]), blob('#f0a8b0', [s * 1.47, 0.03, -0.18], [0.6, 0.86, 0.1], [0, s * 0.35, -s * 0.12]));
    stitch(hard, '#f8f0e0', [s * 1.45, 0.05, -0.06], 0.72, 1.0, 34, [0, s * 0.35, -s * 0.12]);
    hard.push(hose([[s * 0.45, -0.55, 0.78], [s * 0.62, -0.95, 1.15], [s * 0.66, -0.9, 1.5]], 0.13, 0.035, '#fff4d8', 12, 8));
  }
  face(hard, 0.2, 0.93, 0.48, 0.14);
  stitch(hard, '#f8f0e0', [0, 0.82, 0.68], 0.4, 0.14, 18, [-0.7, 0, 0]);
  soft.push(blob('#e85a3c', [0, 1.22, 0], [0.42, 0.22, 0.42]), blob('#ffd050', [0, 1.46, 0], [0.13, 0.13, 0.13]));
  return group(mesh(soft), mesh(hard, gloss()));
}
function kangaroo(c = '#d8904c') {
  const soft = [], hard = [], head = [], eyes = [], belly = '#f8dcb0';
  soft.push(blob(c, [0, 1.35, 0], [0.8, 1.25, 0.68], [0.12, 0, 0]), blob(belly, [0, 1.15, 0.36], [0.55, 0.85, 0.4], [0.12, 0, 0]));
  for (const s of [-1, 1]) soft.push(blob(c, [s * 0.66, 0.55, 0], [0.36, 0.55, 0.5]), blob(c, [s * 0.68, 0.14, 0.45], [0.22, 0.14, 0.62]), hose([[s * 0.55, 1.95, 0.3], [s * 0.66, 1.45, 0.75], [s * 0.4, 1.25, 1.05]], 0.17, 0.13, c, 12, 9), blob(belly, [s * 0.4, 1.25, 1.07], [0.14, 0.13, 0.13]));
  soft.push(hose([[0, 0.5, -0.5], [0.1, 0.14, -1.3], [0.55, 0.16, -1.9], [1.2, 0.34, -1.9]], 0.3, 0.1, c, 18, 10), ring('#b86a30', [0, 1.04, 0.68], 0.4, 0.085, [0.25, 0, Math.PI], 20, Math.PI));
  stitch(hard, '#fff4d8', [0, 1.15, 0.73], 0.42, 0.66, 26, [0.12, 0, 0]);
  head.push(blob(c, [0, 0, 0], [0.52, 0.5, 0.46]), blob(belly, [0, -0.17, 0.38], [0.29, 0.22, 0.28]));
  for (const s of [-1, 1]) head.push(blob(c, [s * 0.3, 0.68, -0.08], [0.16, 0.48, 0.11], [0, 0, -s * 0.24]), blob('#f4a098', [s * 0.31, 0.68, 0.02], [0.08, 0.34, 0.05], [0, 0, -s * 0.24]));
  eyes.push(blob('#4a2414', [0, -0.09, 0.66], [0.11, 0.075, 0.07])); face(eyes, 0.1, 0.42, 0.2, 0.07);
  const g = group(mesh(soft), mesh(hard, gloss())), h = group(mesh(head), mesh(eyes, gloss())); h.position.set(0, 2.82, 0.22); g.add(h); g.head = h; return g;
}
function tortoiseHead() {
  const soft = [], hard = [], c = '#c8d870';
  soft.push(blob(c, [0, 0, 0], [0.95, 0.85, 0.85], null, 24, 18), blob('#e8eaa8', [0, -0.3, 0.48], [0.62, 0.4, 0.44]), blob('#e85a3c', [0, 0.78, -0.05], [0.55, 0.22, 0.55]), blob('#e85a3c', [0, 0.72, 0.42], [0.36, 0.07, 0.3]), blob('#fff4e0', [0, 1.02, -0.05], [0.11, 0.11, 0.11]));
  face(hard, 0.12, 0.79, 0.34, 0.12);
  for (const s of [-1, 1]) hard.push(ring('#f4f0e0', [s * 0.34, 0.12, 0.88], 0.21, 0.028, null, 20), blob('#4a6a20', [s * 0.1, -0.16, 0.9], [0.035, 0.028, 0.02]));
  hard.push(slab('#f4f0e0', [0, 0.14, 0.9], [0.27, 0.028, 0.028]), ring('#5a7a28', [0, -0.3, 0.9], 0.22, 0.025, [0.2, 0, Math.PI], 16, Math.PI));
  return group(mesh(soft), mesh(hard, gloss()));
}
function swanNeck() {
  const soft = [], hard = [], c = '#fbf8f2';
  soft.push(hose([[0, 0, 0], [0, 0.45, 0.45], [0, 1.15, 0.28], [0, 1.85, 0.12], [0, 2.2, 0.38]], 0.34, 0.19, c, 26, 14), blob(c, [0, 2.26, 0.46], [0.36, 0.34, 0.4]));
  hard.push(cone('#f49020', [0, 2.16, 0.98], 0.16, 0.46, [Math.PI / 2 + 0.12, 0, 0]), blob('#2a2018', [0, 2.3, 0.8], [0.15, 0.11, 0.09]), cone('#ffc840', [0, 2.68, 0.4], 0.14, 0.24, null, 6));
  face(hard, 2.36, 0.77, 0.2, 0.065);
  return group(mesh(soft), mesh(hard, gloss()));
}
function cuckooBird(c = '#4a90d8') {
  const soft = [], hard = [];
  soft.push(blob(c, [0, 0.34, 0], [0.3, 0.33, 0.32]), blob('#fff0d0', [0, 0.27, 0.15], [0.22, 0.24, 0.2]), blob(c, [0, 0.62, 0.06], [0.23, 0.21, 0.22]), blob(c, [0, 0.34, -0.38], [0.09, 0.05, 0.3], [0.5, 0, 0]));
  for (const s of [-1, 1]) soft.push(blob('#2c5c98', [s * 0.28, 0.34, -0.06], [0.07, 0.16, 0.24], [0.4, 0, 0]));
  for (let i = -1; i <= 1; i++) soft.push(blob('#ffd040', [i * 0.08, 0.86, 0.02], [0.035, 0.11, 0.035], [0, 0, -i * 0.5]));
  hard.push(cone('#f8a018', [0, 0.58, 0.33], 0.08, 0.19, [Math.PI / 2, 0, 0])); face(hard, 0.67, 0.24, 0.1, 0.045);
  return group(mesh(soft), mesh(hard, gloss()));
}
function fish(c) {
  return [blob(c, [0, 0, 0], [0.34, 0.22, 0.13], null, 12, 8), cone(c, [-0.42, 0, 0], 0.17, 0.24, [0, 0, -Math.PI / 2], 4), blob('#ffffff', [0.18, 0.05, 0.1], [0.07, 0.07, 0.04], null, 8, 6), blob('#101018', [0.2, 0.05, 0.135], [0.035, 0.035, 0.02], null, 6, 5), blob('#fff4e0', [-0.02, 0, 0.005], [0.045, 0.215, 0.135], null, 8, 6)];
}
function toadstool() {
  const soft = [blob('#f8ecd0', [0, 0.22, 0], [0.2, 0.3, 0.2]), tint(put(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), [0, 0.34, 0], null, [0.46, 0.38, 0.46]), '#e8483c'), tint(put(new THREE.CircleGeometry(0.46, 20), [0, 0.345, 0], [Math.PI / 2, 0, 0]), '#f4d8b0')];
  for (let i = 0; i < 7; i++) { const a = i * 2.4, b = 0.45 + (i % 3) * 0.3; soft.push(blob('#fff8e8', [Math.cos(a) * Math.sin(b) * 0.45, 0.34 + Math.cos(b) * 0.37, Math.sin(a) * Math.sin(b) * 0.45], [0.07, 0.035, 0.07], null, 8, 6)); }
  const hard = []; face(hard, 0.24, 0.19, 0.08, 0.035);
  return group(mesh(soft), mesh(hard, gloss()));
}
function drum() {
  const list = [pole('#d8402c', [0, 0.33, 0], 0.4, 0.4, 0.5, null, 24), pole('#fff0d0', [0, 0.62, 0], 0.39, 0.39, 0.06, null, 24), ring('#f0c040', [0, 0.59, 0], 0.4, 0.045, [Math.PI / 2, 0, 0]), ring('#f0c040', [0, 0.09, 0], 0.4, 0.045, [Math.PI / 2, 0, 0])];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; list.push(slab('#fff0d0', [Math.cos(a) * 0.41, 0.34, Math.sin(a) * 0.41], [0.03, 0.54, 0.03], [(i & 1 ? 1 : -1) * 0.45 * Math.sin(a), 0, (i & 1 ? -1 : 1) * 0.45 * Math.cos(a)])); }
  return group(mesh(list, wood()));
}

// ───── 時間。0 朝、1 昼、2 雨、3 夕方の湖、4 祭りの夜
const ROUTE = [[1, 22, 0], [8, 23, 0.2], [15, 21, 0.6], [16, 16, 1], [16, 6, 1], [15, 0.5, 1.4], [8, 0.5, 2], [-4, 0.5, 2], [-8, -0.4, 2.15], [-8, -10, 3], [-18, -10, 3.1], [-23, -10, 3.4], [-28, -10.5, 4]];
const SKY = {
  haze: ['#ffdcc0', '#bfe8ff', '#8ea4b8', '#ff9a68', '#1c2458'], sun: ['#ffdcae', '#fff6e0', '#c8d8ec', '#ffa050', '#93a8ff'], power: [2.9, 3.3, 1.9, 3.1, 1.5],
  env: [0.8, 0.85, 0.75, 0.6, 0.45], near: [6, 8, 2, 6, 6], far: [30, 40, 24, 36, 40], bloom: [0.28, 0.22, 0.3, 0.45, 0.65],
  back: ['#ffd8b8', '#9fdcff', '#7c90a4', '#ff9868', '#0c1238'],
  grass: ['#f4ecc8', '#ffffff', '#a8c4c0', '#f4ccb4', '#6878b8'],
};
const at5 = (list, p) => { const i = Math.min(3, Math.floor(p)); return [list[i], list[i + 1], p - i]; };
const cA = new THREE.Color(), cB = new THREE.Color();
const mixCol = (list, p) => { const [a, b, t] = at5(list, p); return cA.set(a).lerp(cB.set(b), t); };
const mixNum = (list, p) => { const [a, b, t] = at5(list, p); return a + (b - a) * t; };
const sky = (c, p) => {
  const g = c.getContext('2d'), W = c.width, H = c.height, r = rng(5), night = ease(3.4, 4, p);
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#' + mixCol(SKY.back, p).getHexString()); q.addColorStop(1, '#' + mixCol(SKY.haze, p).getHexString());
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  if (night > 0.05) { g.fillStyle = '#fff8d8'; for (let i = 0; i < 130; i++) { g.globalAlpha = night * (0.3 + r() * 0.7); g.beginPath(); g.arc(r() * W, r() * H * 0.7, 0.6 + r() * W / 700, 0, TAU); g.fill(); } g.globalAlpha = 1; }
};
const U = { phase: 0, night: 0, rain: 0, glow: 0 };
const tinted = [], ridges = [];
let soil = null;

// 地面の起伏
const hill = (x, z) => G0 + Math.sin(x * 0.27 + z * 0.13) * 0.7 + Math.sin(x * 0.09 - z * 0.23 + 2) * 0.8 + Math.sin(x * 0.7 + z * 0.6) * 0.14 + ease(8, 24, -14 - z + Math.max(0, -x - 8) * 0.3) * 5;
// 道と仕掛けの占める所。ここには木を生やさない
const KEEP = [[-1, 18, 6, 25], [4, 17, 20, 27], [8, 9, 22, 22], [9, -3, 20, 12], [3, -5, 13, 8], [-6, -4, 5, 5], [-17, -5, -3, 7], [-14, -18, -3, -4], [-27, -15, -12, -3], [-36, -19, -23, -5]];
const clear = (x, z, m = 0) => !KEEP.some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m);

// 場所の色。草原(朝)、赤土(かめとカンガルー)、雨の森、それ以外
const biome = (x, z) => {
  const q = z + Math.sin(x * 0.45) * 1.3, sav = Math.max(ease(17.5, 20.5, q), ease(4, 0, x) * ease(8, 12, q));
  const wet = ease(-17, -12, x) * ease(8, 4, x + Math.sin(z * 0.6)) * ease(6.5, 3, q) * ease(-19, -14, z);
  const red = ease(-1, 3, x + Math.sin(z * 0.5)) * (1 - sav) * (1 - wet);
  return { sav, red, wet };
};
const LAND = {
  plain: ['#88bc50', '#bcd860', '#4f8a4a', '#e8cc90'], sav: ['#d8a838', '#f4d060', '#b47c28', '#fbe8b0'],
  red: ['#aa5434', '#c8784c', '#843820', '#e4ac78'], wet: ['#1c5a5c', '#2c7a6c', '#123c4c', '#6c9488'],
};
// dry は雨が降る前。雨の森の所もまだ赤土
const ground = (c, x, z, y, dry) => {
  const b = biome(x, z);
  if (dry) { b.wet = 0; b.red = ease(-14, -8, x + Math.sin(z * 0.5)) * (1 - b.sav); }
  const hi = ease(G0 - 0.6, G0 + 1.6, y), sh = ease(0.2, 1, Math.sin(x * 0.23) * Math.sin(z * 0.19)), path = 1 - ease(0.7, 1.5, Math.abs(z - 14 - Math.sin(x * 0.2) * 6));
  const of = (k) => { const [lo, up, dark, road] = LAND[k]; return new THREE.Color(lo).lerp(cB.set(up), hi).lerp(cB.set(dark), sh).lerp(cB.set(road), path); };
  c.copy(of('plain'));
  for (const k of ['red', 'wet', 'sav']) if (b[k] > 0) c.lerp(of(k), b[k]);
  return c;
};

const FLOORS = { main: ['#c4e080', '#b0d26c'], parlor: ['#f4d890', '#e8c678'], station: ['#eaa86c', '#de9a60'], fair: ['#f8ecc0', '#ecdcaa'], sweets: ['#62c4cc', '#50b0c0'], slide: ['#5a8a68', '#4c7a5a'], court: ['#d8b0d8', '#caa0cc'], tower: ['#a8d868', '#98ca5c'], cloth: ['#e86858', '#f4e0b8'] };
const SIDES = { main: '#8a6038', parlor: '#a8783c', shell: '#e8dca0', station: '#a85c34', fair: '#c0a070', sweets: '#4a8c98', slide: '#4a5c38', court: '#806088', tower: '#6a8a3c', cloth: '#9c3830' };

// けものの顔の前では、近づいて低い目線にする。[顔の位置, 距離の倍率, 目の高さ, 顔へ寄せる割合]
const closeUp = (b) => {
  const q = (x, y, z, d, el, lean) => ({ x, y, z, d, el, lean });
  if (b.y > 11.5 && b.x > -12.5 && b.x < -5 && b.z < 0 && b.z > -10) return q(b.x, b.y, b.z, 0.64, 0.46, 0);
  if (Math.hypot(b.x - 8, b.z - 22) < 6.2 && b.y < 9) return q(8, 8.3, 22, 0.72, 0.46, 0.72);
  if (Math.hypot(b.x - 16, b.z - 15.8) < 4.6 && b.y < 9) return q(11.4, 7.8, 17.2, 0.74, 0.46, 0.6);
  if (b.x > 12.5 && b.x < 19.5 && b.z > -0.5 && b.z < 11.5) { const low = b.z > 6; return q(12.1, low ? 9.3 : 11.6, low ? 9.5 : 4.5, 0.72, 0.46, 0.62); }
  if (b.x > -11.5 && b.x < -4 && b.z > -2.5 && b.z < 3.5 && b.y > 10) return q(-13, 14, 0.9, 0.76, 0.44, 0.62);
  return null;
};

export default {
  ground: G0 - 1.5,
  dust: [0.22, 0.05, '#fff6cc'],
  floor: FLOORS,
  rail: { color: '#b8763c', roughness: 0.55, clearcoat: 0.4 },
  trim: null,
  skirt: 0.9,
  thick: 0.3,
  mat(name) {
    const map = name === 'shell' ? P.shell() : name === 'main' || name === 'tower' || name === 'slide' ? P.grass() : name === 'court' || name === 'cloth' || name === 'station' ? P.felt() : P.grain();
    const m = phys({ vertexColors: true, map, bumpMap: map, bumpScale: name === 'shell' ? 5 : 2.2, roughness: name === 'shell' ? 0.42 : 0.82, clearcoat: name === 'shell' ? 0.6 : 0 });
    m.side = THREE.DoubleSide; return m;
  },
  side(name) { const map = name === 'court' || name === 'cloth' || name === 'station' ? P.felt() : P.earth(); return phys({ color: SIDES[name] || '#8a6038', map, bumpMap: map, bumpScale: 3, roughness: 0.9, side: THREE.DoubleSide }); },
  paint(s, u, v) {
    const rim = Math.abs(v - 0.5) * 2, c = new THREE.Color(s.skin === 'shell' ? '#ffffff' : '#c4e080');
    if (s.skin === 'shell' && v > 0.9) c.set('#fff0a0');
    return '#' + c.getHexString();
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#8fd0ff'); q.addColorStop(1, '#fbeccc'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  checks: [],
  check(c, i) {
    // 中継点は肉球の足あと
    const m = phys({ color: '#8a5c34', emissive: lin('#ffd36a'), emissiveIntensity: 0, roughness: 0.8 }), parts = [];
    parts.push(put(new THREE.SphereGeometry(1, 12, 6), [0, 0, 0.08], null, [0.24, 0.015, 0.2]));
    for (let k = 0; k < 4; k++) { const a = -1.05 + k * 0.7; parts.push(put(new THREE.SphereGeometry(1, 10, 5), [Math.sin(a) * 0.34, 0, 0.08 - Math.cos(a) * 0.34], null, [0.09, 0.015, 0.11])); }
    const o = new THREE.Mesh(mergeGeometries(parts), m); o.position.set(c.x + c.w / 2, c.h + 0.02, c.z + c.d / 2); o.rotation.y = FACE; o.receiveShadow = true;
    this.checks[i] = m; return o;
  },
  goal(G) {
    // 星の敷物
    const s = new THREE.Shape();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i & 1 ? 0.95 : 1.42; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const star = tint(put(new THREE.ShapeGeometry(s), [0, 0.014, 0], [-Math.PI / 2, 0, 0]), '#ffd050');
    const list = [star, tint(put(new THREE.CircleGeometry(0.72, 32), [0, 0.022, 0], [-Math.PI / 2, 0, 0]), '#fff4d8'), ring('#e85a3c', [0, 0.03, 0], 0.72, 0.035, [Math.PI / 2, 0, 0], 40)];
    for (const [x, z, c] of [[0, -0.24, '#8a5c34'], [-0.24, 0.06, '#8a5c34'], [0.24, 0.06, '#8a5c34'], [0, 0.25, '#8a5c34']]) list.push(blob(c, [x, 0.03, z], [0.13, 0.015, 0.13]));
    const o = mesh(list); o.position.set(G.x + G.w / 2, G.h, G.z + G.d / 2); return o;
  },
  rails(rails) {
    // 丸太の柵。上に丸い玉
    const log = new THREE.CylinderGeometry(1, 1, 1, 10).rotateZ(Math.PI / 2), bar = [], post = [], knob = [];
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), X = V3(1, 0, 0);
    for (const r of rails) {
      const c = V3(...r.c), u = V3(...r.u), v = V3(...r.v), len = r.e[0] * 2, h = r.e[1];
      q.setFromUnitVectors(X, u);
      for (const k of [0.75, -0.2]) bar.push({ p: c.clone().addScaledVector(v, h * k), q: q.clone(), s: [len + 0.08, 0.075, 0.075] });
      for (const s of [-0.5, 0.5]) { const p = c.clone().addScaledVector(u, len * s); post.push({ p: p.clone(), s: [0.11, h * 2, 0.11] }); knob.push({ p: p.clone().addScaledVector(v, h), s: 0.15 }); }
    }
    const inst = (g, m, list) => { const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((e, i) => o.setMatrixAt(i, M.compose(e.p, e.q || new THREE.Quaternion(), Array.isArray(e.s) ? V3(...e.s) : V3(e.s, e.s, e.s)))); return shade(o); };
    const m = phys({ color: '#c88a48', map: P.grain(), roughness: 0.55, clearcoat: 0.4 });
    return group(inst(log, m, bar), inst(new THREE.CylinderGeometry(1, 1.15, 1, 10), m, post), inst(new THREE.SphereGeometry(1, 12, 9), phys({ color: '#e8603c', roughness: 0.4, clearcoat: 0.8 }), knob));
  },
  mover(m, kit) { anim = kit.anim; return mover[m.skin]?.(m, kit) || null; },
  build(kit) { build(kit, this); },
  mood(t, w, e) {
    const b = w.ball; let best = 1e9, p = U.phase;
    for (let i = 0; i + 1 < ROUTE.length; i++) {
      const [ax, az, a] = ROUTE[i], [bx, bz, c] = ROUTE[i + 1], vx = bx - ax, vz = bz - az, q = clamp(((b.x - ax) * vx + (b.z - az) * vz) / (vx * vx + vz * vz), 0, 1), d = Math.hypot(b.x - ax - vx * q, b.z - az - vz * q);
      if (d < best) { best = d; p = a + (c - a) * q; }
    }
    const dt = e.dt ?? 0.016, jump = Math.abs(p - U.phase) > 0.35;
    U.phase = jump ? p : U.phase + (p - U.phase) * Math.min(1, dt * 2);
    const ph = U.phase;
    U.night = ease(3.4, 4, ph); U.rain = ease(1.4, 2, ph) * (1 - ease(2.15, 2.45, ph));
    U.glow = w.done ? Math.min(1, U.glow + dt / 1.6) : 0;
    this.checks.forEach((m, i) => { m.emissiveIntensity = i < w.checkIndex ? 1.6 : 0; });
    if (e.haze) { e.haze.color?.copy(mixCol(SKY.haze, ph)); e.haze.near = mixNum(SKY.near, ph); e.haze.far = e.haze.near + mixNum(SKY.far, ph); }
    // 空は時間ごとに塗り直す(背景は描くたびに差し替わるので、絵そのものを変える)
    const bg = e.scene.background, step = Math.round(ph * 12);
    if (bg?.image?.getContext && bg.userData.step !== step) { bg.userData.step = step; sky(bg.image, step / 12); bg.needsUpdate = true; }
    e.sun.color.copy(mixCol(SKY.sun, ph)); e.sun.intensity = mixNum(SKY.power, ph);
    e.scene.environmentIntensity = mixNum(SKY.env, ph);
    if (e.bloom) e.bloom.strength = mixNum(SKY.bloom, ph);
    for (const m of tinted) m.color.copy(mixCol(SKY.grass, ph));
    soil?.(ph);
    for (const m of ridges) m.color.copy(m.userData.base).multiply(mixCol(SKY.grass, ph)).lerp(mixCol(SKY.haze, ph), m.userData.pale);
    // ゴールでは目線を下げて、大ちょうちんと仲間を見せる
    const cam = e.camera;
    if (!this.cine && (!this.set || cam.position.distanceTo(this.set) > 1e-3)) this.dist = cam.position.length();
    this.cine = w.done ? Math.min(1, (this.cine || 0) + dt / 1.6) : 0;
    const k = ease(0, 1, this.cine || 0);
    const fly = b.y > 12 && b.x > -12 && b.x < -6 && b.z < -1 && b.z > -10 && !w.done ? 1 : 0;
    this.fly = (this.fly || 0) + (fly - (this.fly || 0)) * Math.min(1, dt * 3);
    const Z = w.done ? null : closeUp(b), cut = !this.last || Math.hypot(b.x - this.last.x, b.z - this.last.z) > 1.5;
    this.last = { x: b.x, z: b.z };
    const rate = cut ? 1 : Math.min(1, dt * 1.8);
    this.near = (this.near || 0) + ((Z ? 1 : 0) - (this.near || 0)) * rate;
    if (Z) {
      if (cut || !this.look || this.near < 0.05) this.look = { ...Z };
      else for (const key in Z) this.look[key] += (Z[key] - this.look[key]) * Math.min(1, dt * 3);
    }
    const n = this.look ? ease(0, 1, this.near) : 0, f = this.look;
    if (k > 0) {
      const eye = e.ball.getWorldPosition(V3()).multiplyScalar(k);
      cam.position.set(1, 0.98 - 0.44 * k, 1).setLength(this.dist * (1 + 0.06 * k)).add(eye); cam.lookAt(eye.x, eye.y + 3.4 * k, eye.z); this.moved = true;
    } else if (n > 0.002) {
      const a = n * f.lean, to = V3((f.x - b.x) * a, (f.y - b.y) * a, (f.z - b.z) * a);
      cam.position.set(1, 0.98 - (0.98 - f.el) * n, 1).setLength(this.dist * (1 - (1 - f.d) * n)).add(to); cam.lookAt(to.x, to.y, to.z); this.moved = true;
    } else if (this.moved) { cam.position.set(1, 0.98, 1).setLength(this.dist); cam.lookAt(0, 0, 0); this.moved = false; }
    this.set = cam.position.clone();
    const fov = 30 + 4 * this.fly + 8 * k;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  },
};

// ───── 動く物
let anim = [];
const mover = {
  mane(m, kit) {
    const g = new THREE.Group(), top = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(m.r, 72), phys({ map: P.mane(), bumpMap: P.mane(), bumpScale: 3, roughness: 0.8, sheen: 0.6, sheenColor: lin('#ffd890') }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.004; disc.receiveShadow = true; top.add(disc);
    const tufts = [];
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, L = i & 1 ? 0.55 : 0.4; tufts.push(blob(['#e8862a', '#c8641c', '#f4a838'][i % 3], [Math.cos(a) * (m.r + 0.02), -0.3 - (i & 1) * 0.12, Math.sin(a) * (m.r + 0.02)], [0.36, 0.26, L * 0.6], [0, -a, 0], 10, 8)); }
    tufts.push(pole('#c8701c', [0, -0.42, 0], m.r, m.r * 0.72, 0.8, null, 48));
    top.add(mesh(tufts)); g.add(top);
    g.position.set(m.x, m.y, m.z);
    anim.push(() => { top.rotation.y = m.yaw; });
    return g;
  },
  lion(m) {
    const g = new THREE.Group(), h = lionHead(); h.rotation.order = 'YXZ'; g.add(h, mesh([pole('#f0b448', [0, 0.6, 0], 0.62, 0.8, 1.2, null, 24), ring('#c8641c', [0, 1.02, 0], 0.68, 0.17, [Math.PI / 2, 0, 0], 28)]));
    anim.push((t, w) => {
      const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 24) * Math.exp(-a * 6) * 0.2 : 0, b = beat(t, 0.5);
      g.position.set(m.px, m.py, m.pz); h.position.y = 2.2 + b * 0.1; h.rotation.set(-0.24, FACE + Math.sin(t * 1.3) * 0.16, Math.sin(t * Math.PI * 100 / 60 / 2) * 0.07); h.scale.setScalar(1.75 + k);
    });
    return g;
  },
  hen(m) {
    const g = new THREE.Group(), o = hen(); o.scale.setScalar(1.4); g.add(o);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); o.rotation.set(Math.max(0, Math.sin(t * 10.5 + m.a[0])) * 0.22, m.vz < 0 ? 2.2 : 0.55, Math.sin(t * 9 + m.a[0]) * 0.09, 'YXZ'); o.position.y = beat(t, 2) * 0.05; });
    return g;
  },
  rooster(m) {
    const g = new THREE.Group(), o = hen('#f08838', '#a83c20', true); o.scale.setScalar(1.5); o.rotation.order = 'YXZ'; g.add(o);
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.8 ? Math.sin(a * 4) : 0, c = Math.max(0, Math.sin(t * 1.3) - 0.8) * 2; g.position.set(m.px, m.py, m.pz); o.rotation.set(-k * 0.5 - c, FACE - 0.2, 0); });
    return g;
  },
  cuckoo(m) {
    const g = new THREE.Group(), o = cuckooBird(m.a[0] > 1 ? '#4a90d8' : '#e87840'); o.scale.setScalar(1.15);
    const cart = [pole('#a8703c', [0, 0.02, 0], 0.4, 0.4, 0.16, null, 20), ring('#e8c488', [0, 0.11, 0], 0.26, 0.025, [Math.PI / 2, 0, 0])];
    g.add(mesh(cart, wood()), o);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); o.position.y = 0.1 + beat(t) * 0.12; o.rotation.y = FACE + Math.sin(t * 3) * 0.3; });
    return g;
  },
  toadstool(m) {
    const o = toadstool(); o.scale.setScalar(1.15);
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1.15 + k, 1.15 - k, 1.15 + k); o.rotation.y = FACE; });
    return o;
  },
  drum(m) {
    const o = drum();
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k + (w.done ? beat(t, 2) * 0.14 : 0), 1 + k); });
    return o;
  },
  pouch(m) {
    // 袋の口が玉を受け、後ろのカンガルーが跳ねて放り上げる
    const small = m.z < 6, s = small ? 1.4 : 1.6, ky = m.y - 2.2, kx = m.x - 3.9, g = new THREE.Group();
    const rim = [ring('#c87834', [0, 0.07, 0], m.r * 0.98, 0.13, [Math.PI / 2, 0, 0], 36), ring('#f8dcb0', [0, 0.17, 0], m.r * 0.9, 0.05, [Math.PI / 2, 0, 0], 36), tint(put(new THREE.CircleGeometry(m.r * 0.9, 36), [0, 0.012, 0], [-Math.PI / 2, 0, 0]), '#e8a460')];
    const thread = []; stitch(thread, '#fff4d8', [0, 0.03, 0], m.r * 0.66, m.r * 0.66, 26, [Math.PI / 2, 0, 0]);
    const pad = group(mesh(rim), mesh(thread, gloss())); pad.position.set(m.x, m.y, m.z); g.add(pad);
    const k = kangaroo(small ? '#e8a460' : '#c87c3c'); at(k, kx, ky, m.z + 0.15, 0.95, s); g.add(k); k.head.scale.setScalar(1.55); k.head.position.y = 3.05;
    g.add(mesh([pole('#a85430', [kx, ky / 2, m.z + 0.15], 1.25, 0.7, ky, null, 14), pole('#c86c38', [kx, ky - 0.1, m.z + 0.15], 1.45, 1.3, 0.3, null, 18)]));
    anim.push((t, w) => {
      const a = w.t - m.hit, jump = m.hit && a < 0.9 ? Math.sin(Math.min(1, a / 0.9) * Math.PI) : 0;
      pad.position.y = m.y + jump * 0.5; k.position.y = ky + jump * 1.3 + beat(t, small ? 1 : 0.5) * 0.22;
      k.head.rotation.set(-0.1, -0.15 + Math.sin(t * 1.6 + m.z) * 0.2, Math.sin(t * Math.PI * 100 / 60) * 0.08);
    });
    return g;
  },
  trunk(m) {
    // ゾウ。鼻先が玉の下へ伸び、合図で高く放り上げる
    const g = new THREE.Group(), c = '#8fa8d8', ex = -13.4, ey = 14.3, ez = 0.8;
    const head = elephantHead(c); at(head, ex, ey, ez, 1.0, 1.95); head.rotation.order = 'YXZ'; g.add(head);
    const soft = [blob(c, [-14.2, 10.9, -0.2], [1.9, 2.1, 1.7], [0, 1.05, 0], 24, 18), ring('#ffd050', [-13.55, 11.9, 0.3], 1.28, 0.13, [1.3, 0.55, 0])];
    for (const [x, z] of [[-13, 1.2], [-13.9, 2], [-15.2, -1.2], [-14.6, -1.8]]) { soft.push(pole(c, [x, 9.6, z], 0.68, 0.8, 2.4, null, 16), ring('#f8f0e0', [x, 9.3, z], 0.76, 0.09, [Math.PI / 2, 0, 0])); for (let i = -1; i <= 1; i++) soft.push(blob('#fff4d8', [x + 0.52 + i * 0.3, 8.55, z + 0.52 - i * 0.3], [0.2, 0.18, 0.2])); }
    soft.push(hose([[-15.6, 11.5, -1.2], [-16.6, 10.4, -1.9], [-16.7, 9.2, -2]], 0.16, 0.09, c, 12, 8), blob('#5a6c98', [-16.7, 9, -2], [0.2, 0.34, 0.2]));
    g.add(mesh(soft), mesh([pole('#8c6c48', [-14.1, 4.2, 0], 2.1, 2.7, 8, null, 18), pole('#a8885c', [-14.1, 8.3, 0], 2.55, 2.25, 0.4, null, 20)], wood()));
    const tg = tube(36, 16, (q) => (Math.floor(q * 14) % 2 ? '#8fa8d8' : '#a4bce8')), trunk = shade(new THREE.Mesh(tg, felt())); g.add(trunk);
    const tip = group(mesh([ring('#f0a8b0', [0, 0, 0], 0.34, 0.1, [Math.PI / 2, 0, 0], 20)])); g.add(tip);
    const mo = mouse(); at(mo, m.x + 1.7, m.y, m.z + 1.5, -0.9, 1); g.add(mo);
    anim.push((t, w) => {
      g.visible = !w.done; // 象は祭りの広場に来ている
      const a = w.t - m.hit, on = m.hit > 0 && a < 2.4, up = on ? ease(0.02, 0.22, a) * (1 - ease(1.4, 2.4, a)) : 0, sway = Math.sin(t * Math.PI * 100 / 60 / 3 * 2);
      const tx = m.x - 0.15, ty = m.y + 0.36 + up * 4.5, tz = m.z + 0.75 - up * 1.4;
      tg.set([[ex + 1.4, ey - 0.6, ez + 0.9], [-10.9, 11.6 + up * 1.4 + sway * 0.15, 1.6], [-9.3, 10.75 + up * 3.2, 1.25 + sway * 0.1], [tx, ty, tz]], (q) => 0.82 - q * 0.42);
      tip.position.set(tx, ty - 0.3, tz);
      head.position.y = ey + beat(t, 2 / 3) * 0.22 + up * 0.5; head.rotation.set(-up * 0.35, 1.05, sway * 0.06);
      const near = w.near === m;
      mo.position.y = m.y + (near || (on && a < 1) ? Math.abs(Math.sin(t * 14)) * 0.35 : beat(t, 2) * 0.06);
    });
    return g;
  },
  swan(m) {
    const g = new THREE.Group(), c = '#fbf8f2';
    const soft = [blob(c, [0, -0.66, 0], [1.3, 0.6, 1.18], null, 26, 18), tint(put(new THREE.BoxGeometry(m.hw * 2, 0.14, m.hd * 2), [0, -0.08, 0]), '#f4ecdc')];
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) soft.push(blob(i & 1 ? '#f0ece4' : c, [-0.75 + i * 0.3, 0.02 + i * 0.075, s * (m.hd + 0.1)], [0.42, 0.24, 0.13], [0, 0, 0.45 + i * 0.05]));
    for (let i = 0; i < 5; i++) soft.push(blob(c, [1.3 + i * 0.05, -0.3 + i * 0.13, (i - 2) * 0.2], [0.55, 0.11, 0.14], [0, -(i - 2) * 0.2, 0.55]));
    const thread = []; for (const s of [-1, 1]) stitch(thread, '#d8b878', [0, -0.45, s * 1.2], 0.7, 0.24, 20);
    g.add(mesh(soft), mesh(thread, gloss()));
    const neck = swanNeck(); neck.position.set(-1.15, -0.55, -0.55); neck.scale.setScalar(1.05); g.add(neck);
    const gates = ['e', 'w'].map((k) => { const s = k === 'e' ? 1 : -1, o = mesh([slab('#f0c858', [s * m.hw, 0.22, 0], [0.08, 0.08, m.hd * 2]), slab('#f0c858', [s * m.hw, 0.1, -0.5], [0.08, 0.22, 0.08]), slab('#f0c858', [s * m.hw, 0.1, 0.5], [0.08, 0.22, 0.08])], wood()); g.add(o); return [k, o]; });
    const wake = fx(many(new THREE.TorusGeometry(1, 0.02, 4, 36), new THREE.MeshBasicMaterial({ color: '#fff4e0', transparent: true, opacity: 0.45, depthWrite: false }), [{ p: [0, 0, 0] }, { p: [0, 0, 0] }, { p: [0, 0, 0] }])); g.add(wake);
    anim.push((t) => {
      g.position.set(m.px, m.py, m.pz);
      neck.rotation.set(0, FACE - 1.0 + Math.sin(t * 0.9) * 0.2, Math.sin(t * Math.PI * 100 / 60 / 3) * 0.06);
      for (const [k, o] of gates) o.visible = !String(m.open || '').includes(k);
      for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3) % 1; O.position.set(0, 10.55 - m.py, 0); O.rotation.set(Math.PI / 2, 0, 0); O.scale.set(1.3 + q * 1.8, 1.2 + q * 1.5, 1); O.updateMatrix(); wake.setMatrixAt(i, O.matrix); }
      wake.instanceMatrix.needsUpdate = true;
    });
    return g;
  },
};

// ───── 景色
function build(kit, V) {
  anim = kit.anim;
  tinted.length = 0; ridges.length = 0;
  const G = kit.base, r = rng(91);

  // 起伏のある地面。場所ごとに色が変わる
  {
    const nx = 94, nz = 78, x0 = -62, x1 = 48, z0 = -46, z1 = 48, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), dry = col.slice(), wetted = col.slice();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), lake = ease(0, 2.5, Math.min(x + 27.5, -11 - x, z + 17, -2 - z)), y = hill(x, z) - lake * 3;
      p.setY(i, y);
      ground(c, x, z, y, true).toArray(dry, i * 3); ground(c, x, z, y).toArray(wetted, i * 3);
    }
    col.set(dry);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    let soak = 0;
    soil = (ph) => { const k = ease(1.2, 1.9, ph); if (Math.abs(k - soak) < 0.02 && (k !== 0 && k !== 1 || k === soak)) return; soak = k; for (let i = 0; i < col.length; i++) col[i] = dry[i] + (wetted[i] - dry[i]) * k; g.attributes.color.needsUpdate = true; };
    const tex = P.grass().clone(); tex.repeat.set(16, 13); tex.needsUpdate = true;
    const m = phys({ vertexColors: true, map: tex, roughness: 0.92 }); tinted.push(m);
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; G.add(o);
  }

  // 木。草原はアカシア、赤土は低い茂みと壺の木、雨の森はもみと大きな葉の木とシダ
  {
    const stem = (pts, r0, r1, c = '#8a5c34') => hose(pts, r0, r1, c, 5, 6);
    // 葉のかたまり。でこぼこで、上が明るく下が暗い
    const leaf = (hex, p, sc, a = 8, b = 5) => {
      const g = new THREE.SphereGeometry(1, a, b), q = g.attributes.position, c = new THREE.Color(), col = new Float32Array(q.count * 3);
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + Math.sin(x * 7 + p[0] * 3) * Math.sin(z * 6 + p[2] * 5) * 0.16 + Math.sin(y * 8 + x * 4) * 0.08;
        q.setXYZ(i, x * k, y * k, z * k);
        c.set(hex).offsetHSL(0, 0, y * 0.11).toArray(col, i * 3);
      }
      g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return put(g, p, null, sc);
    };
    const fern = [], bush = [], fir = [trunkOf()];
    function trunkOf() { return pole('#7a5434', [0, 0.45, 0], 0.13, 0.2, 0.9, null, 7); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a), z = Math.sin(a); for (const [r0, y, w, c] of [[0.3, 0.4, 0.18, '#2c8464'], [0.82, 0.42, 0.11, '#5cc08c']]) fern.push(blob(c, [x * r0, y, z * r0], [0.36, 0.04, w], [0, -a, (0.55 - r0) * 0.9], 5, 3)); }
    bush.push(leaf('#8c9448', [0, 0.32, 0], [0.62, 0.42, 0.62]), leaf('#a8a454', [0.5, 0.24, 0.2], [0.4, 0.32, 0.4], 8, 5), leaf('#6c7c3c', [-0.46, 0.22, 0.12], [0.38, 0.3, 0.38], 8, 5), stem([[0, 0, 0], [-0.1, 0.5, -0.1], [-0.3, 0.86, -0.2]], 0.05, 0.02), stem([[0, 0, 0], [0.16, 0.5, 0], [0.34, 0.78, 0.2]], 0.05, 0.02), leaf('#c4b860', [-0.3, 0.88, -0.2], [0.18, 0.14, 0.18], 6, 4), leaf('#c4b860', [0.34, 0.8, 0.2], [0.16, 0.12, 0.16], 6, 4));
    for (const [y, rad, h, c] of [[1.15, 0.92, 1.05, '#1c5a4c'], [1.75, 0.72, 0.95, '#2a7460'], [2.3, 0.52, 0.85, '#3c9074'], [2.78, 0.3, 0.6, '#60ac88']]) {
      fir.push(cone(c, [0, y, 0], rad, h, [0, y * 2, 0], 9));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + y; fir.push(cone(c, [Math.cos(a) * rad * 0.86, y - h * 0.46, Math.sin(a) * rad * 0.86], rad * 0.2, rad * 0.55, [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], 4)); }
    }
    const kinds = [
      // 0 まるい広葉樹。枝の先に明暗のある葉のかたまり
      [stem([[0, 0, 0], [0.05, 0.6, 0], [-0.04, 1.3, 0]], 0.22, 0.13), stem([[0, 0.8, 0], [0.4, 1.2, 0.15], [0.62, 1.55, 0.25]], 0.1, 0.05), stem([[0, 0.9, 0], [-0.35, 1.25, 0], [-0.58, 1.45, -0.1]], 0.09, 0.05), leaf('#64a444', [-0.05, 1.82, 0], [0.7, 0.6, 0.7]), leaf('#90c450', [0.62, 1.72, 0.3], [0.5, 0.42, 0.5]), leaf('#48883c', [-0.64, 1.56, -0.08], [0.48, 0.4, 0.48]), leaf('#a8d45c', [0.1, 2.3, 0.1], [0.42, 0.34, 0.42], 8, 5), leaf('#54943c', [0.1, 1.5, -0.55], [0.42, 0.36, 0.42], 8, 5)],
      fir,
      // 2 アカシア。二股の幹に、平たい傘
      [stem([[0, 0, 0], [0.12, 0.8, 0], [0.55, 1.7, 0.1]], 0.2, 0.1, '#7c5030'), stem([[0.08, 0.65, 0], [-0.3, 1.3, 0], [-0.75, 1.95, -0.1]], 0.13, 0.07, '#7c5030'), stem([[0.3, 1.2, 0.05], [0.95, 1.55, 0.3], [1.25, 1.85, 0.45]], 0.08, 0.04, '#7c5030'), leaf('#8c9a38', [0.45, 1.9, 0.1], [1.05, 0.22, 0.95], 12, 6), leaf('#a8ac40', [-0.75, 2.14, -0.1], [0.9, 0.2, 0.8], 12, 6), leaf('#748430', [1.3, 1.96, 0.45], [0.6, 0.16, 0.55]), leaf('#c4c050', [-0.3, 2.34, 0], [0.55, 0.15, 0.5])],
      bush,
      // 4 壺の木
      [pole('#b47c58', [0, 0.75, 0], 0.24, 0.48, 1.5, null, 10), pole('#b47c58', [0, 1.62, 0], 0.15, 0.24, 0.3, null, 8), stem([[0, 1.6, 0], [0.4, 1.95, 0.1], [0.7, 2.1, 0.1]], 0.1, 0.05, '#a06c4c'), stem([[0, 1.6, 0], [-0.35, 2, 0], [-0.55, 2.3, -0.2]], 0.1, 0.05, '#a06c4c'), stem([[0, 1.7, 0], [0.05, 2.15, 0.2], [0, 2.4, 0.35]], 0.08, 0.04, '#a06c4c'), leaf('#8ca040', [0.74, 2.18, 0.1], [0.36, 0.24, 0.36], 8, 5), leaf('#a4b048', [-0.58, 2.38, -0.2], [0.4, 0.26, 0.4], 8, 5), leaf('#748c38', [0, 2.5, 0.38], [0.34, 0.24, 0.34], 8, 5)],
      fern,
      // 6 雨の森の大きな葉の木
      [stem([[0, 0, 0], [0.2, 1.1, 0], [0.05, 2.3, 0.1]], 0.2, 0.09, '#5c4434'), leaf('#246c58', [0.05, 2.5, 0.1], [0.55, 0.35, 0.55]), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * TAU; return blob(i & 1 ? '#2e8c68' : '#48a878', [0.05 + Math.cos(a) * 0.85, 2.25 - (i & 1) * 0.15, 0.1 + Math.sin(a) * 0.85], [0.75, 0.07, 0.3], [0, -a, -0.38], 8, 5); })],
    ];
    const lists = kinds.map(() => []);
    const plant = (x, z, k, s) => lists[k].push({ p: [x, hill(x, z) - 0.12, z], r: [0, r() * TAU, 0], s });
    for (let i = 0; i < 215; i++) {
      const x = -58 + r() * 100, z = -42 + r() * 84; if (!clear(x, z, 1.2)) continue;
      const b = biome(x, z), q = r();
      if (b.sav > 0.5) { if (q < 0.34) plant(x, z, 2, 1 + r() * 0.8); else if (q < 0.42) plant(x, z, 3, 0.6 + r() * 0.5); }
      else if (b.red > 0.5) { if (q < 0.62) plant(x, z, 3, 0.7 + r() * 0.9); else if (q < 0.72) plant(x, z, 4, 0.8 + r() * 0.7); }
      else if (b.wet > 0.5) { if (q < 0.45) plant(x, z, 1, 0.9 + r() * 0.8); else if (q < 0.75) plant(x, z, 6, 0.8 + r() * 0.8); }
      else plant(x, z, q < 0.62 ? 0 : q < 0.9 ? 1 : 3, 0.7 + r() * 0.8);
    }
    for (let i = 0; i < 70; i++) { const x = -15 + r() * 29, z = -18 + r() * 26; if (biome(x, z).wet > 0.5 && clear(x, z, 0.2)) plant(x, z, 5, 0.7 + r() * 0.8); }
    // かっこうの深い森は、背の高いもみが囲む
    for (let i = 0; i < 34; i++) { const x = -8 + r() * 14, z = -16 + r() * 11; lists[1].push({ p: [x, hill(x, z), z], s: [1.4 + r(), 2.4 + r() * 1.6, 1.4 + r()] }); }
    // 道から遠い木は影を落とさない
    const near = (q) => clear(q.p[0], q.p[2], -5) === false;
    kinds.forEach((k, i) => {
      const geo = mergeGeometries(k.map((g) => (g.index ? g.toNonIndexed() : g)));
      for (const c of [true, false]) { const l = lists[i].filter((q) => near(q) === c); if (l.length) G.add(spread(geo, felt(), l, c && i !== 5)); }
    });
  }

  // 奥の丘を三層。奥ほど高く、淡い
  {
    const corners = KEEP.flatMap(([a, b, c, d]) => [[a, b], [c, b], [a, d], [c, d]]).map(([x, z]) => [(x - z) / Math.SQRT2, (x + z) / Math.SQRT2]);
    const back = (v) => Math.min(...corners.map(([cv, cu]) => cu + Math.max(0, Math.abs(cv - v) - 5) * 0.55));
    const xz = (v, u) => [(u + v) / Math.SQRT2, (u - v) / Math.SQRT2];
    const LAYER = [[7, 3.6, '#4c8c58', 0.18], [15, 6, '#5c9c70', 0.45], [24, 9, '#78aa90', 0.7]];
    LAYER.forEach(([off, high, col, pale], k) => {
      const pos = [], idx = [], N = 70, crest = (v) => high + Math.sin(v * 0.19 + k * 2) * 1.5 + Math.sin(v * 0.47 + k * 5) * 0.6;
      const prof = [[5.5, -3], [3.2, 0.55], [1.4, 0.9], [0, 1], [-4, 0.5]];
      for (let i = 0; i <= N; i++) {
        const v = -56 + i / N * 112, u = back(v) - off;
        for (const [du, h] of prof) { const [x, z] = xz(v, u + du); pos.push(x, h < 0 ? 0 : hill(x, z) - 1 + crest(v) * h, z); }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j + 1 < prof.length; j++) { const a = i * prof.length + j, b = a + prof.length; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const lumps = [g.toNonIndexed()];
      for (let i = 0; i < 32; i++) { const v = -52 + r() * 104, [x, z] = xz(v, back(v) - off + r() * 1.2), y = hill(x, z) - 1 + crest(v), sc = 0.7 + r() * 0.8; const t = k < 2 && r() < 0.5 ? new THREE.ConeGeometry(0.6, 2, 6).translate(0, 0.7, 0) : new THREE.SphereGeometry(0.85, 7, 5).translate(0, 0.35, 0); lumps.push(t.scale(sc, sc, sc).translate(x, y, z).toNonIndexed()); }
      for (const q of lumps) q.deleteAttribute('uv');
      const m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, vertexColors: true }); m.userData = { base: new THREE.Color(col), pale };
      // 丘も手前の場所の色になる(赤土は赤茶)
      const geo = mergeGeometries(lumps), p = geo.attributes.position, tone = new Float32Array(p.count * 3), base = new THREE.Color(col), to = new THREE.Color('#b05c3c').lerp(new THREE.Color('#a89888'), pale * 0.6);
      for (let i = 0; i < p.count; i++) { const red = biome(p.getX(i), p.getZ(i)).red; tone.set([1 + (to.r / base.r - 1) * red, 1 + (to.g / base.g - 1) * red, 1 + (to.b / base.b - 1) * red], i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(tone, 3));
      ridges.push(m); G.add(new THREE.Mesh(geo, m));
    });
  }

  // 朝もや
  {
    const tex = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    const m = new THREE.MeshBasicMaterial({ color: '#fff0dc', map: tex, transparent: true, depthWrite: false, opacity: 0.5 });
    const list = []; for (let i = 0; i < 46; i++) { const x = -16 + r() * 52, z = 9 + r() * 34; if (biome(x, z).sav < 0.5) continue; list.push({ p: [x, hill(x, z) + 0.7 + r() * 0.9, z], r: [0, FACE, 0], s: [5 + r() * 6, 1, 2.2 + r() * 2] }); }
    const mist = fx(many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, list)); G.add(mist);
    anim.push((t) => { m.opacity = 0.55 * (1 - ease(0.3, 1.1, U.phase)); mist.visible = m.opacity > 0.02; mist.position.x = Math.sin(t * 0.2) * 1.2; });
  }

  // 水たまり。雨の波紋つき
  {
    const water = phys({ color: '#7ca8c4', roughness: 0.04, metalness: 0.55, clearcoat: 1 }), parts = [], spots = [];
    for (let i = 0; i < 400 && spots.length < 34; i++) {
      const x = -15 + r() * 28, z = -17 + r() * 25; if (biome(x, z).wet < 0.7 || !clear(x, z, -0.6)) continue;
      const rad = 0.7 + r() * 1.1, g = new THREE.CircleGeometry(rad, 18).rotateX(-Math.PI / 2), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) { const a = Math.atan2(p.getZ(j), p.getX(j)), k = 1 + Math.sin(a * 3 + i) * 0.22, px = x + p.getX(j) * k, pz = z + p.getZ(j) * k * 0.7; p.setXYZ(j, px, hill(px, pz) + 0.09, pz); }
      g.computeVertexNormals(); parts.push(g); spots.push([x, z, rad]);
    }
    if (parts.length) {
      const o = new THREE.Mesh(mergeGeometries(parts), water); o.receiveShadow = true; G.add(o);
      const rip = fx(many(new THREE.TorusGeometry(1, 0.035, 3, 18).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.6, depthWrite: false }), spots.map(() => ({ p: [0, 0, 0] })))); rip.frustumCulled = false; G.add(rip);
      const M = new THREE.Matrix4();
      anim.push((t) => { rip.visible = U.rain > 0.1; spots.forEach(([x, z, rad], i) => { const q = (t * 1.3 + i * 0.37) % 1, k = (0.1 + q * 0.5) * rad * (1 - q * q); rip.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, hill(x, z) + 0.13, z)); }); rip.instanceMatrix.needsUpdate = true; });
    }
  }
  // 象に放り上げられた玉は、星の尾を引いて飛ぶ
  {
    const N = 26, star = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N)), o = new THREE.Object3D();
    const COL = ['#fff4a0', '#ffb0d0', '#a0e8ff'];
    for (let i = 0; i < N; i++) { star.setColorAt(i, new THREE.Color(COL[i % 3]).multiplyScalar(1.4)); o.scale.setScalar(0); o.updateMatrix(); star.setMatrixAt(i, o.matrix); }
    star.frustumCulled = false; G.add(star);
    anim.push((t, w) => {
      const b = w.ball, on = b.y > 12.4 && b.x > -13 && b.x < -5 && b.z < 0 && b.z > -11 && !b.dead;
      // 尾は速度から来た道をさかのぼって置く
      for (let i = 0; i < N; i++) {
        const u = 0.06 + i * 0.028, y = b.y - b.vy * u - 8 * u * u;
        if (on && y > 11 && Math.hypot(b.vx * u, b.y - y, b.vz * u) > 0.8) { o.position.set(b.x - b.vx * u + Math.sin(i * 7) * 0.3, y + Math.cos(i * 5) * 0.3, b.z - b.vz * u + Math.sin(i * 3) * 0.3); o.rotation.set(t * 5 + i, t * 3, 0); o.scale.setScalar(0.6 * (1 - i / N) + 0.14); } else o.scale.setScalar(0);
        o.updateMatrix(); star.setMatrixAt(i, o.matrix);
      }
      star.instanceMatrix.needsUpdate = true;
    });
  }
  // 花と石と草むら
  {
    const petals = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; petals.push(blob('#ffffff', [Math.cos(a) * 0.12, 0.26, Math.sin(a) * 0.12], [0.1, 0.035, 0.07], [0, -a, 0], 4, 3)); }
    petals.push(blob('#ffcc30', [0, 0.29, 0], [0.065, 0.05, 0.065], null, 5, 3), pole('#4c8c38', [0, 0.12, 0], 0.02, 0.02, 0.26, null, 4));
    const flowers = [], rocks = [], tufts = [];
    for (let i = 0; i < 140; i++) { const x = -40 + r() * 68, z = -26 + r() * 58, b = biome(x, z); if ((!clear(x, z, -1.5) && r() < 0.6) || b.red > 0.3 || b.wet > 0.3 || (b.sav > 0.3 && r() < 0.8)) continue; flowers.push({ p: [x, hill(x, z), z], s: 0.7 + r() * 0.8, c: ['#ffffff', '#ffd0dc', '#ffe890', '#c8d8ff', '#ffb090'][Math.floor(r() * 5)] }); }
    for (let i = 0; i < 120; i++) { const x = -44 + r() * 76, z = -30 + r() * 64, b = biome(x, z); rocks.push({ p: [x, hill(x, z), z], r: [r() * 3, r() * 3, 0], s: [0.2 + r() * 0.5, 0.15 + r() * 0.3, 0.2 + r() * 0.5], c: b.red > 0.5 ? '#b85c38' : b.wet > 0.5 ? '#54707c' : b.sav > 0.5 ? '#d8b878' : '#b8ac98' }); }
    for (let i = 0; i < 480; i++) { const x = -20 + r() * 52, z = -22 + r() * 58, b = biome(x, z), dry = b.sav > 0.5; if (!dry && i > 240) continue; tufts.push({ p: [x, hill(x, z) + (dry ? 0.24 : 0.12), z], r: [(r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4], s: dry ? [0.9 + r(), 1.2 + r() * 1.3, 0.9 + r()] : 0.6 + r(), c: dry ? (i & 1 ? '#f4cc58' : '#d89c34') : b.red > 0.5 ? '#c8a048' : b.wet > 0.5 ? '#2c8c6c' : '#6ca444' }); }
    G.add(spread(mergeGeometries(petals), felt(), flowers, false), spread(new THREE.DodecahedronGeometry(1, 0), phys({ color: '#ffffff', roughness: 0.9, flatShading: true }), rocks), spread(new THREE.ConeGeometry(0.16, 0.42, 4), phys({ color: '#ffffff', roughness: 0.9 }), tufts, false));
  }

  // 足場を支える切り株。下へ行くほど細く、地層と根がある
  {
    const rects = [[0, 20, 5, 4, 6], [11, 19, 8, 6, 6], [13, 8, 6, 5, 6], [13, 3, 6, 5, 8.5], [12, -2, 7, 5, 11], [-4, -2, 9, 5, 11], [-11, -2, 7, 5, 11], [-12, -15, 8, 9, 14], [-32, -15, 8, 9, 12.4]];
    const soil = [], bark = [];
    for (const [x, z, w, d, h] of rects) {
      const cx = x + w / 2, cz = z + d / 2, top = h - 0.85, bot = hill(cx, cz) - 0.4, H = top - bot;
      const g = new THREE.CylinderGeometry(0.68, 0.34, H, 14, 6); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + Math.sin(a * 5 + y * 2.1) * 0.08 + Math.sin(a * 3 - y * 1.3) * 0.07; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); }
      g.computeVertexNormals(); g.scale(w * 0.9, 1, d * 0.9); g.translate(cx, bot + H / 2, cz);
      soil.push(tint(g, '#a87c50'));
      for (let i = 0; i < 5; i++) { const a = i * 1.35 + x, ex = Math.cos(a), ez = Math.sin(a); bark.push(hose([[cx + ex * w * 0.5, top - 0.1, cz + ez * d * 0.5], [cx + ex * w * 0.36, top - H * 0.4, cz + ez * d * 0.36], [cx + ex * w * 0.42, bot + 0.6, cz + ez * d * 0.42], [cx + ex * w * 0.62, bot + 0.1, cz + ez * d * 0.62]], 0.24, 0.09, i & 1 ? '#6a4224' : '#7e5430', 14, 7)); }
      for (let i = 0; i < 10; i++) { const s = i / 10, a = r() * TAU, k = 0.62 - s * 0.24; bark.push(blob(['#c8bca8', '#9c9084', '#dcd0bc'][i % 3], [cx + Math.cos(a) * w * k, top - H * s * 0.8 - 0.3, cz + Math.sin(a) * d * k], [0.3 + r() * 0.3, 0.2 + r() * 0.2, 0.3], [0, a, 0], 8, 6)); }
    }
    const e = P.earth(); G.add(mesh(soil, phys({ vertexColors: true, map: e, bumpMap: e, bumpScale: 3, roughness: 0.9 })), mesh(bark, wood()));
  }

  // ライオンの体。たてがみの下に座り、前足をそろえる
  {
    const list = [blob('#f0b448', [8, 3.6, 22], [1.9, 2.4, 1.9], null, 24, 18), blob('#fff0d0', [8.9, 3.4, 22.9], [1.1, 1.6, 1.1])];
    for (const [x, z] of [[10.1, 22.7], [8.7, 24.1]]) { list.push(pole('#f0b448', [x, 2.9, z], 0.46, 0.5, 2.4), blob('#f8c250', [x + 0.25, 1.95, z + 0.25], [0.68, 0.46, 0.68])); for (let i = -1; i <= 1; i++) list.push(blob('#fff0d0', [x + 0.68 + i * 0.22, 1.9, z + 0.68 - i * 0.22], [0.15, 0.14, 0.15])); }
    list.push(hose([[6.6, 2.5, 22.6], [5, 2.2, 24.5], [5.4, 2.4, 26], [6.8, 3.4, 26.2]], 0.24, 0.18, '#e8a440'), blob('#c8641c', [7, 3.6, 26.2], [0.45, 0.55, 0.45]));
    G.add(mesh(list));
  }

  // 亀の甲羅の下。甲羅の道は静かで、地面のほうが走る
  {
    const c = '#b8cc64', list = [pole('#a8b858', [16, 5.45, 15.8], 3.72, 3.1, 0.55, null, 48), ring('#fff0a8', [16, 5.74, 15.8], 3.66, 0.17, [Math.PI / 2, 0, 0], 64), pole('#f0e4a8', [16, 4.95, 15.8], 3.1, 2.2, 0.5, null, 40)];
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; list.push(blob('#788c38', [16 + Math.cos(a) * 3.55, 5.45, 15.8 + Math.sin(a) * 3.55], [0.34, 0.26, 0.34], null, 8, 6)); }
    list.push(hose([[13.6, 5.2, 16.6], [12, 5.5, 17], [11.2, 6.6, 17.2]], 1.05, 0.9, c, 14, 14), hose([[18.8, 5.1, 14], [20, 4.9, 13.4], [20.6, 5.3, 13]], 0.34, 0.08, c, 10, 8));
    G.add(mesh(list));
    const head = tortoiseHead(); at(head, 11.2, 7.5, 17.2, 0.72, 2.15); head.rotation.order = 'YXZ'; G.add(head);
    const legs = [[13.2, 13.4, -1], [13.6, 18.6, 1], [18.8, 18.2, -1], [18.6, 13.2, 1]].map(([x, z, s]) => {
      const leg = [hose([[0, 0, 0], [0, -0.9, 0], [0, -1.7, 0.25]], 0.62, 0.5, c, 12, 12), blob('#e85a3c', [0, -1.86, 0.48], [0.55, 0.3, 0.82]), blob('#fff4e0', [0, -2.08, 0.48], [0.6, 0.12, 0.88]), ring('#fff4e0', [0, -1.66, 0.28], 0.48, 0.08, [Math.PI / 2, 0, 0])];
      for (let i = 0; i < 3; i++) leg.push(slab('#fff4e0', [0, -1.6 + i * 0.01, 0.62 + i * 0.17], [0.42, 0.05, 0.06]));
      const o = mesh(leg); o.position.set(x, 4.9, z); G.add(o); return [o, s];
    });
    anim.push((t) => { for (const [o, s] of legs) o.rotation.x = Math.sin(t * 9) * 0.5 * s; head.position.y = 7.5 + beat(t, 0.5) * 0.2; head.rotation.set(0, 0.72 + Math.sin(t * 0.8) * 0.1, Math.sin(t * 1.7) * 0.05); });
    // 流れる景色。道ばたの木と標と花が後ろへ飛んでいく
    const post = [pole('#f8f0e0', [0, 0.5, 0], 0.09, 0.09, 1, null, 6), blob('#e8483c', [0, 1.1, 0], [0.22, 0.22, 0.22], null, 8, 6)], tree = [pole('#8a5c34', [0, 0.45, 0], 0.11, 0.14, 0.9, null, 6), blob('#ffb03c', [0, 1.25, 0], [0.55, 0.65, 0.55], null, 10, 8)];
    const dash = [slab('#fff4d0', [0, 0.05, 0], [0.3, 0.1, 1.4])];
    const rows = [[post, [10.4, 21.8], 2.6], [tree, [9.2, 23.4], 3.2], [dash, [12.2, 19.8], 2.6]].map(([geo, xs, gap]) => {
      const list = []; for (const x of xs) for (let z = 0; z < 14; z += gap) list.push([x, z + (x % 2)]);
      const o = many(mergeGeometries(geo.map((g) => (g.index ? g.toNonIndexed() : g))), felt(), list.map(([x, z]) => ({ p: [x, 3, z + 9] }))); G.add(o); o.frustumCulled = false; return [o, list];
    });
    const M = new THREE.Matrix4();
    anim.push((t) => { for (const [o, list] of rows) { list.forEach(([x, z], i) => { const zz = 9 + ((z + t * 7) % 14), k = Math.min(1, (zz - 9) / 1.5, (23 - zz) / 1.5); o.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, hill(x, zz), zz)); }); o.instanceMatrix.needsUpdate = true; } });
  }

  // 水族館。池の手前にガラスの水そうがあり、魚の楽隊が泳ぐ
  {
    const list = [slab('#e8cc90', [8.5, 8.55, 4], [6.6, 0.3, 1.7]), slab('#b8763c', [8.5, 8.2, 4], [7, 0.45, 2])];
    for (const x of [5.15, 11.85]) for (const z of [3.2, 4.8]) list.push(pole('#d8a048', [x, 9.8, z], 0.12, 0.12, 2.6), blob('#e8603c', [x, 11.15, z], [0.19, 0.19, 0.19]));
    for (const z of [3.2, 4.8]) list.push(slab('#d8a048', [8.5, 10.95, z], [6.7, 0.12, 0.14]));
    for (let i = 0; i < 9; i++) { const x = 5.6 + i * 0.72, h = 0.5 + r() * 1; list.push(hose([[x, 8.6, 3.5], [x + 0.15, 8.6 + h * 0.5, 3.45], [x - 0.08, 8.6 + h, 3.55]], 0.09, 0.03, i % 3 ? '#3ca86c' : '#e86888', 10, 6)); }
    G.add(mesh(list, wood()));
    for (const x of [5.6, 11.4]) for (const z of [3.6, 4.4]) G.add(mesh([pole('#8a5c34', [x, 5, z], 0.2, 0.26, 6.2)], wood()));
    const glass = fx(new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.2, 1.6), new THREE.MeshPhysicalMaterial({ color: '#6cd8f0', transparent: true, opacity: 0.24, roughness: 0.05, depthWrite: false }))); glass.position.set(8.5, 9.8, 4); G.add(glass);
    const swim = ['#ff8a3c', '#ffd040', '#f05c80', '#5cd0c0', '#8c7cf0', '#ff6448', '#60a8ff'].map((c, i) => { const o = mesh(fish(c), gloss()); G.add(o); return [o, i]; });
    anim.push((t) => { for (const [o, i] of swim) { const a = t * (0.5 + i * 0.04) + i * 0.9, back = Math.cos(a) < 0; o.position.set(8.5 + Math.sin(a) * 2.8, 9.25 + (i % 4) * 0.42 + beat(t + i * 0.1) * 0.1, 3.55 + (i % 3) * 0.42); o.rotation.y = back ? Math.PI : 0; o.rotation.z = Math.sin(t * 8 + i) * 0.08; } });
    const pads = []; for (const [x, z, s] of [[6, -1.3, 0.5], [6.8, -1.6, 0.34], [10.6, -1.3, 0.55], [11.2, 2.2, 0.4], [5.8, 2.3, 0.46]]) { pads.push(blob('#4ca050', [x, 11.11, z], [s, 0.025, s], null, 14, 6)); if (s > 0.45) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pads.push(blob('#ffc0d0', [x + Math.cos(a) * 0.13, 11.22, z + Math.sin(a) * 0.13], [0.13, 0.1, 0.08], [0, -a, 0.5], 8, 6)); } }
    G.add(mesh(pads));
  }

  // 雨。池から象の広場まで。雲の切れ間から光が一すじ
  {
    const N = 700, drop = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.55, 0.018), new THREE.MeshBasicMaterial({ color: '#dceaff', transparent: true, opacity: 0.5, depthWrite: false }), N), seed = Array.from({ length: N }, () => [(r() - 0.5) * 22, r() * 12, (r() - 0.5) * 18]);
    fx(drop); drop.frustumCulled = false; G.add(drop);
    const shaft = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.6, 13, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }))); shaft.position.set(-9.5, 16, -3); shaft.rotation.z = -0.22; G.add(shaft);
    const M = new THREE.Matrix4();
    anim.push((t, w) => {
      drop.visible = U.rain > 0.03; shaft.material.opacity = U.rain * 0.13;
      if (!drop.visible) return;
      drop.material.opacity = U.rain * 0.4;
      seed.forEach(([x, y, z], i) => { drop.setMatrixAt(i, M.makeTranslation(w.ball.x + x, w.ball.y + 8 - ((y + t * 11) % 12), w.ball.z + z)); });
      drop.instanceMatrix.needsUpdate = true;
    });
  }

  // 深い森の床の落ち葉と苔
  {
    const leaves = [];
    for (let i = 0; i < 90; i++) { const x = -3.8 + r() * 8.6, z = -1.8 + r() * 4.6; leaves.push({ p: [x, 11.012, z], r: [0, r() * 6, 0], s: [0.12 + r() * 0.1, 0.008, 0.07 + r() * 0.05], c: ['#e8a040', '#c86830', '#e8cc58', '#88b868'][i % 4] }); }
    const o = many(new THREE.SphereGeometry(1, 6, 3), felt().clone(), leaves); o.material.vertexColors = false; o.castShadow = false; G.add(o);
  }

  // かっこう時計の大木。拍ごとに穴から顔を出す
  {
    const list = [pole('#7a4e2c', [0.5, 8, -4.6], 1.1, 1.6, 12, null, 14), blob('#2f6c48', [0.5, 15.2, -5], [2.4, 1.8, 2.2]), blob('#3c8458', [1.8, 14.4, -4.4], [1.4, 1.1, 1.4]), blob('#276040', [-1, 14.2, -4.8], [1.5, 1.2, 1.4])];
    list.push(ring('#e8c488', [1.25, 12.8, -3.55], 0.62, 0.17, [0, FACE, 0]), tint(put(new THREE.CircleGeometry(0.62, 24), [1.2, 12.8, -3.6], [0, FACE, 0]), '#2a1608'));
    G.add(mesh(list, felt()));
    const bird = cuckooBird('#58b070'); G.add(bird);
    anim.push((t) => { const q = (t * 100 / 60) % 8, k = ease(0, 0.3, q) * (1 - ease(2.6, 3, q)); bird.position.set(1.05 + k * 0.65, 12.25 + (q > 1 && q < 2 ? 0.12 : 0), -3.75 + k * 0.65); bird.rotation.y = FACE; bird.scale.setScalar(0.5 + k * 0.9); });
    // 化石の骨の木琴を、ねずみがたたく
    const bones = [slab('#8a5c34', [-3.2, 11.06, -1.55], [2, 0.08, 0.1]), slab('#8a5c34', [-3.2, 11.06, -0.95], [2, 0.08, 0.1])];
    for (let i = 0; i < 6; i++) { const x = -4 + i * 0.32, L = 1.1 - i * 0.09; bones.push(pole('#f4ecd8', [x, 11.14, -1.25], 0.075, 0.075, L, [Math.PI / 2, 0, 0], 8)); for (const s of [-1, 1]) bones.push(blob('#f4ecd8', [x, 11.14, -1.25 + s * L / 2], [0.11, 0.1, 0.1], null, 8, 6)); }
    G.add(mesh(bones, wood()));
    const player = mouse(); at(player, -3, 11.02, -1.85, 0.1, 0.9); G.add(player);
    anim.push((t) => { player.position.x = -3.6 + (Math.floor(t * 100 / 60 * 2) % 6) * 0.24; player.position.y = 11.02 + beat(t, 2) * 0.12; });
  }

  // 虹。象が放る瞬間から濃くなる
  {
    const cols = ['#ff6a60', '#ffa448', '#ffe060', '#78d870', '#60b8ff', '#9c88f0'], bow = new THREE.Group();
    cols.forEach((c, i) => { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(6.4 - i * 0.34, 0.18, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false }))); bow.add(o); });
    bow.position.set(-10.6, 10.2, -5.5); bow.rotation.y = Math.PI / 2; G.add(bow);
    anim.push((t, w) => { const k = ease(1.9, 2.3, U.phase) * (1 - ease(3, 3.35, U.phase)) * (w.ball.z < -0.8 || w.ball.y > 11.8 ? 1 : 0.15); for (const o of bow.children) o.material.opacity = k * 0.92; });
  }

  // 夕方の湖。葦と睡蓮、沈む日
  {
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(16, 15), phys({ color: '#4898c8', roughness: 0.12, metalness: 0.1, clearcoat: 1 }));
    lake.rotation.x = -Math.PI / 2; lake.position.set(-19.2, 10.5, -9.6); lake.receiveShadow = true; G.add(lake);
    const bed = [];
    for (let x = -27; x <= -11.4; x += 1.3) for (const z of [-17.1, -2.1]) bed.push(blob('#b8ac94', [x + r() * 0.4, 10.3, z + r() * 0.3], [0.9, 0.55 + r() * 0.3, 0.7], [0, r() * 3, 0], 9, 7));
    for (let z = -16; z <= -3; z += 1.3) bed.push(blob('#b8ac94', [-27.3, 10.2, z], [0.7, 0.55 + r() * 0.3, 0.9], [0, r() * 3, 0], 9, 7));
    G.add(mesh(bed));
    const reed = [], pad = [];
    for (let i = 0; i < 110; i++) { const x = -26.6 + r() * 14, z = r() < 0.5 ? -16.4 + r() * 1.6 : -3.4 + r() * 1.2; reed.push({ p: [x, 11.2, z], r: [(r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25], s: 0.7 + r() * 0.8 }); }
    for (let i = 0; i < 40; i++) { const x = -26 + r() * 13, z = -15 + r() * 11.5; if (Math.abs(z + 10) < 1.9) continue; pad.push({ p: [x, 10.53, z], r: [0, r() * 6, 0], s: 0.25 + r() * 0.4 }); }
    G.add(many(mergeGeometries([pole('#5c8c3c', [0, 0, 0], 0.035, 0.05, 1.8, null, 5), pole('#8a5028', [0, 0.82, 0], 0.11, 0.11, 0.4, null, 8)]), felt(), reed), many(new THREE.CylinderGeometry(1, 1, 0.04, 16, 1, false, 0.4, TAU - 0.8), phys({ color: '#58a858', roughness: 0.6 }), pad));
    const glint = fx(many(new THREE.PlaneGeometry(1, 0.07).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff9c50', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }), Array.from({ length: 80 }, () => ({ p: [-26 + r() * 13.5, 10.54, -15.5 + r() * 12], r: [0, FACE, 0], s: 0.2 + r() * 0.5 })))); G.add(glint);
    anim.push((t) => { glint.material.opacity = 0.25 + 0.3 * ease(2.6, 3.2, U.phase) + Math.sin(t * 2) * 0.08; });
  }

  // 虹の丘の上の花と蝶
  {
    const petals = [];
    for (let i = 0; i < 46; i++) {
      const x = -11.6 + r() * 7.2, z = -14.6 + r() * 8.2; if (Math.abs(x + 8) < 1.6 && Math.abs(z + 10) < 1.8) continue;
      const c = ['#ffffff', '#ffd0e0', '#ffe070'][i % 3];
      for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; petals.push(blob(c, [x + Math.cos(a) * 0.13, 14.015, z + Math.sin(a) * 0.13], [0.11, 0.012, 0.07], [0, -a, 0], 6, 3)); }
      petals.push(blob('#f8a020', [x, 14.025, z], [0.07, 0.02, 0.07], null, 6, 3));
    }
    const o = mesh(petals); o.castShadow = false; G.add(o);
    const wing = new THREE.CircleGeometry(0.17, 10).translate(0.15, 0, 0).rotateX(-Math.PI / 2);
    const flies = ['#ff90c0', '#ffd040', '#90c0ff', '#ffffff', '#ffa060'].map((c, i) => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), b = group(new THREE.Mesh(wing, m), new THREE.Mesh(wing, m)); G.add(b); return [b, i]; });
    anim.push((t) => { for (const [b, i] of flies) { const a = t * 0.5 + i * 1.7; b.position.set(-8 + Math.cos(a) * (2 + i * 0.4), 14.8 + Math.sin(t * 2 + i) * 0.35, -10.5 + Math.sin(a * 1.3) * 3); const f = Math.sin(t * 14 + i) * 0.9; b.children[0].rotation.z = f; b.children[1].rotation.set(0, 0, Math.PI - f); } });
  }

  // 祭りの広場。仲間が奥に勢ぞろいして、ホタルが大ちょうちんに灯をともす
  {
    const Y = 12.4, deck = [slab('#b8763c', [-33.7, Y - 0.45, -11.5], [3.4, 0.6, 11]), slab('#b8763c', [-28.5, Y - 0.45, -16.6], [13.8, 0.6, 3.2])];
    for (const [x, z] of [[-35, -6.5], [-35, -11.5], [-35, -17.6], [-32, -17.8], [-27, -17.8], [-22.5, -17.8]]) deck.push(pole('#8a5c34', [x, 6.8, z], 0.3, 0.45, 10.4));
    G.add(mesh(deck, wood()));
    const crew = [];
    const join = (o, x, z, s, y = Y - 0.14) => { at(o, x, y, z, FACE, s); G.add(o); crew.push([o, y, crew.length]); return o; };
    join(lionHead(), -33.4, -8, 1.05, Y + 0.85);
    join(tortoiseHead(), -33.5, -10.4, 0.9, Y + 0.75);
    join(kangaroo(), -33.9, -13.2, 0.82);
    join(elephantHead(), -32.4, -17, 1.0, Y + 1.5);
    join(hen(), -29.4, -16, 1.5); join(hen('#f08838', '#a83c20', true), -28.2, -16.2, 1.8);
    join(swanNeck(), -26.4, -16.2, 1.0, Y - 0.2);
    join(cuckooBird(), -25, -16, 1.6); join(mouse(), -24, -15.6, 1.4);
    const bowl = [blob('#e8c488', [0, 0.1, 0], [0.6, 0.16, 0.6]), ...fish('#ff8a3c').map((g) => put(g, [0, 0.66, 0.2]))];
    join(group(mesh(bowl, gloss()), fx(new THREE.Mesh(new THREE.SphereGeometry(0.66, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#a8e8ff', transparent: true, opacity: 0.25, depthWrite: false })))), -23.2, -16.4, 1.1).children[1].position.y = 0.7;
    anim.push((t, w) => { for (const [o, y, i] of crew) { o.position.y = y + beat(t + i * 0.3, w.done ? 1 : 0.5) * (w.done ? 0.5 : 0.1); o.rotation.z = Math.sin(t * Math.PI * 100 / 60 + i) * (w.done ? 0.14 : 0.03); } });
    // 大ちょうちん
    const LX = -33, LZ = -16, paper = new THREE.MeshStandardMaterial({ color: '#f4a060', emissive: lin('#ff9030'), emissiveIntensity: 0, roughness: 0.7 });
    const prof = [[0.5, -1.9], [1.4, -1.5], [1.95, -0.7], [2.1, 0], [1.95, 0.7], [1.4, 1.5], [0.5, 1.9]].map(([x, y]) => new THREE.Vector2(x, y));
    const lamp = shade(new THREE.Mesh(new THREE.LatheGeometry(prof, 36), paper)); lamp.position.set(LX, Y + 4.6, LZ); G.add(lamp);
    const ribs = [pole('#3c2414', [LX, Y + 6.65, LZ], 0.62, 0.62, 0.3, null, 24), pole('#3c2414', [LX, Y + 2.55, LZ], 0.62, 0.62, 0.3, null, 24), pole('#8a5c34', [LX, Y + 0.6, LZ], 0.22, 0.34, 6, null, 10), pole('#e8c040', [LX, Y + 2, LZ], 0.06, 0.16, 0.9)];
    for (const [x, y] of [[1.4, -1.5], [1.95, -0.7], [2.1, 0], [1.95, 0.7], [1.4, 1.5]]) ribs.push(ring('#c8602c', [LX, Y + 4.6 + y, LZ], x + 0.01, 0.035, [Math.PI / 2, 0, 0], 40));
    G.add(mesh(ribs, wood()));
    // 吊りちょうちんの綱
    const small = [], cord = [];
    const posts = [[-35, -6.5], [-35, -12], [-35, -17.8], [-29, -17.9], [-23, -17.6]];
    for (let i = 0; i + 1 < posts.length; i++) {
      const [ax, az] = posts[i], [bx, bz] = posts[i + 1], pts = [0, 0.25, 0.5, 0.75, 1].map((q) => [ax + (bx - ax) * q, Y + 3.6 - Math.sin(q * Math.PI) * 0.9, az + (bz - az) * q]);
      cord.push(hose(pts, 0.035, 0.035, '#4a3020', 16, 5));
      for (let j = 1; j < 6; j++) { const q = j / 6; small.push({ p: [ax + (bx - ax) * q, Y + 3.25 - Math.sin(q * Math.PI) * 0.9, az + (bz - az) * q], s: [0.26, 0.34, 0.26], c: ['#ff7050', '#ffd050', '#70d0a0', '#ff90b0', '#80b0ff'][j % 5] }); }
    }
    for (const [x, z] of posts) cord.push(pole('#8a5c34', [x, Y + 1.7, z], 0.1, 0.13, 4));
    G.add(mesh(cord, wood()));
    const bulbs = many(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshBasicMaterial({ color: '#ffffff' }), small); bulbs.castShadow = false; G.add(bulbs);
    // ホタル。ふだんは漂い、ゴールで大ちょうちんへ集まる
    const N = 90, flies = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: '#e8ff90' }), N), seed = Array.from({ length: N }, () => [-34 + r() * 14, Y + 0.6 + r() * 4, -17 + r() * 13, r() * TAU, r()]);
    fx(flies); flies.frustumCulled = false; G.add(flies);
    const halo = fx(new THREE.Mesh(new THREE.SphereGeometry(2.9, 24, 18), new THREE.MeshBasicMaterial({ color: '#ffb060', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide }))); halo.position.copy(lamp.position); G.add(halo);
    const M = new THREE.Matrix4();
    anim.push((t) => {
      const k = U.glow;
      flies.visible = U.phase > 2.8;
      seed.forEach(([x, y, z, a, q], i) => {
        const go = ease(q * 0.5, q * 0.5 + 0.5, k), an = t * 2 + a, rad = 2.35 + q * 0.8;
        const px = x + Math.sin(t * 0.7 + a) * 0.7, py = y + Math.sin(t * 1.3 + a * 2) * 0.4, pz = z + Math.cos(t * 0.6 + a) * 0.7;
        const s = 0.7 + Math.sin(t * 4 + a) * 0.3;
        flies.setMatrixAt(i, M.makeScale(s, s, s).setPosition(px + (LX + Math.cos(an) * rad - px) * go, py + (Y + 4.6 + Math.sin(a * 3) * 1.8 - py) * go, pz + (LZ + Math.sin(an) * rad - pz) * go));
      });
      flies.instanceMatrix.needsUpdate = true;
      paper.emissiveIntensity = 0.12 * U.night + ease(0.35, 1, k) * 1.5; halo.material.opacity = ease(0.5, 1, k) * 0.35;
      bulbs.material.color.setScalar(0.45 + U.night * 1.1);
    });
  }
}
