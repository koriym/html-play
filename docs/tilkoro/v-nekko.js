// 古い紙にペンと薄い水彩で描いた絵の中を、朝つゆが樫の根元からてっぺんまで旅する。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, C = (c) => new THREE.Color(c), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const INK = '#3d2a1c', BARK = '#8a6c4c', BARKD = '#5e4632', OCHRE = '#c79c52', SAGE = '#8f9c68', MOSS = '#6f7f4c', DULL = '#6c8c9c', VERM = '#c8563a', PAPER = '#eadfc4', CREAM = '#f0e6cc', SKIN = '#ecc9a4';
const ROADS = () => window.KatamukiStages.find((s) => s.id === 'nekko').ROADS;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

// ---- 紙に塗った水彩の下地 ----
function paper(kind, seed = 1) {
  const t = canvasTex(512, (g, s) => {
    const r = rng(seed * 97 + 11);
    g.fillStyle = '#f4eee0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const x = r() * s, y = r() * s, w = 20 + r() * 80, a = 0.05 + r() * 0.1;
      for (const [ox, oy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) {
        const k = g.createRadialGradient(x + ox, y + oy, w * 0.2, x + ox, y + oy, w); k.addColorStop(0, `rgba(110,90,60,${a * 0.5})`); k.addColorStop(0.85, `rgba(110,90,60,${a})`); k.addColorStop(1, 'rgba(110,90,60,0)');
        g.fillStyle = k; g.fillRect(x + ox - w, y + oy - w, w * 2, w * 2);
      }
    }
    g.strokeStyle = 'rgba(70,45,28,.5)'; g.lineCap = 'round';
    const line = (pts, w) => { g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    if (kind === 'bark') {
      const crack = (x, y, l, w) => { const pts = [...Array(10)].map((_, k) => [x + k * l / 9, y + Math.sin(k * 1.1 + x) * 5 + r() * 7]); g.strokeStyle = 'rgba(255,248,225,.75)'; line(pts.map(([a, b]) => [a, b + w * 1.3]), w * 0.9); g.strokeStyle = `rgba(55,34,20,${0.5 + r() * 0.35})`; for (let k = 0; k < 9; k++) line([pts[k], pts[k + 1]], 0.4 + w * Math.sin((k + 0.5) / 9 * Math.PI)); };
      for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, w = 30 + r() * 60; const k = g.createRadialGradient(x, y, 4, x, y, w); k.addColorStop(0, 'rgba(92,128,52,.5)'); k.addColorStop(0.7, 'rgba(92,128,52,.3)'); k.addColorStop(1, 'rgba(92,128,52,0)'); g.fillStyle = k; g.fillRect(x - w, y - w, w * 2, w * 2); for (let j = 0; j < 40; j++) { g.fillStyle = 'rgba(62,96,36,.45)'; g.beginPath(); g.arc(x + (r() - 0.5) * w, y + (r() - 0.5) * w * 0.7, 1 + r() * 2.2, 0, TAU); g.fill(); } }
      for (let i = 0; i < 34; i++) crack(r() * s, r() * s, 60 + r() * 190, 2 + r() * 3.4);
      for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s; g.strokeStyle = 'rgba(60,40,24,.5)'; for (let j = 0; j < 9; j++) line([[x + j * 5, y], [x + j * 5 - 9, y + 20 + r() * 8]], 0.9); }
      for (let i = 0; i < 5; i++) { const x = 40 + r() * (s - 80), y = 30 + r() * (s - 60); for (let j = 4; j > 0; j--) { g.strokeStyle = 'rgba(58,36,20,.7)'; g.lineWidth = 0.8 + j * 0.4; g.beginPath(); g.ellipse(x, y, j * 9 + r() * 3, j * 4.5, 0.1, r(), TAU - r()); g.stroke(); } g.fillStyle = 'rgba(60,38,22,.55)'; g.beginPath(); g.ellipse(x, y, 7, 4, 0.1, 0, TAU); g.fill(); }
    }
    else if (kind === 'vein') { line([[0, s / 2], [s * 0.3, s / 2 + 6], [s * 0.6, s / 2 - 5], [s, s / 2]], 4); for (let i = 0; i < 8; i++) for (const d of [-1, 1]) { const x = i * 64 + r() * 20; line([...Array(7)].map((_, k) => [x + k * 22 + k * k * 2, s / 2 + d * (k * 36 - k * k * 1.2)]), 1.6); } for (let i = 0; i < 300; i++) { const x = r() * s, y = r() * s; line([[x, y], [x + r() * 12 - 6, y + r() * 12 - 6]], 0.7); } }
    else if (kind === 'feather') { for (let j = 0; j < 4; j++) { const y = j * 128 + 40; line([[0, y], [s, y]], 3); for (let x = 0; x < s; x += 9) for (const d of [-1, 1]) line([[x, y], [x + 26, y + d * 30], [x + 44 + r() * 8, y + d * 58]], 0.8); } }
    else for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, l = 6 + r() * 18; line([[x, y], [x + l, y - l * 0.5 + r() * 4]], 0.7 + r()); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const texes = {}, T = (k) => (texes[k] ||= paper(k, k.length));
const mats = {}, M = (k, o) => (mats[k] ||= new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, vertexColors: true, map: T(k), ...o }));
const bark = () => M('bark', { side: THREE.DoubleSide }), leafM = () => M('vein', { side: THREE.DoubleSide }), soft = () => M('soft');

// ---- 形を頂点色ごと 1 つにまとめる ----
function tint(g, col, k = 0.12, f = 1.7) {
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), a = C(col);
  for (let i = 0; i < n; i++) { const q = 1 - k + noise(p.getX(i) * f + p.getZ(i) * f * 0.7, p.getY(i) * f - p.getZ(i) * f) * k * 2; c.set([a.r * q, a.g * q, a.b * q], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
// 樹皮の上を向いた面に、こけがまだらに乗る
function moss(g) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, m = C('#66803a');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = noise(x * 1.1 + y * 0.6, z * 1.1 - y * 0.4), a = Math.max(0, Math.min(1, (q - 0.48) * 4)) * Math.max(0, Math.min(1, (n.getY(i) - 0.15) * 2)) * 0.8;
    c.setXYZ(i, c.getX(i) + (m.r - c.getX(i)) * a, c.getY(i) + (m.g - c.getY(i)) * a, c.getZ(i) + (m.b - c.getZ(i)) * a);
  }
}
class Bag {
  constructor() { this.m = new Map(); }
  add(g, col, at = [0, 0, 0], rot, scale, mat = soft(), k) {
    if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
    if (scale) g.scale(...scale);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    g.translate(...at); tint(g, col, k);
    if (mat === mats.bark && !this.bare) moss(g);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    (this.m.get(mat) || this.m.set(mat, []).get(mat)).push(g); return this;
  }
  into(group, cast = true) { for (const [mat, list] of this.m) { const o = new THREE.Mesh(mergeGeometries(list), mat); o.castShadow = cast; o.receiveShadow = true; group.add(o); list.forEach((g) => g.dispose()); } return group; }
}
const sph = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const cylG = (r0, r1, h, n = 10, open) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
// 先へ行くほど細る、ねじれた枝や根
function limb(pts, r0, r1, seg = 24, rad = 8, gnarl = 0.18) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, rad), p = g.attributes.position, c = V3(0, 0, 0), v = V3(0, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const u = i / seg; curve.getPointAt(u, c); const r = r0 + (r1 - r0) * u;
    for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r * (1 + gnarl * (noise(u * 9, (j % rad) * 1.7) - 0.5) * 2)); p.setXYZ(n, c.x + v.x, c.y + v.y, c.z + v.z); }
  }
  const uv = g.attributes.uv, len = curve.getLength(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 4, uv.getY(i)); g.computeVertexNormals(); return g;
}
function quill(len) {
  const sh = new THREE.Shape(), pts = [[0.04, -0.5], [0.15, -0.3], [0.19, 0], [0.11, 0.04], [0.18, 0.09], [0.14, 0.32], [0.01, 0.5], [-0.1, 0.36], [-0.15, 0.14], [-0.08, 0.11], [-0.15, 0.05], [-0.13, -0.24]];
  sh.moveTo(0, -0.5); for (const [x, y] of pts) sh.lineTo(x, y);
  const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(p.getX(i)) * 0.16);
  g.scale(1.55, 1, len); const n = g.index.array; for (let i = 0; i < n.length; i += 3) { const t = n[i + 1]; n[i + 1] = n[i + 2]; n[i + 2] = t; } g.computeVertexNormals(); return g;
}
function oakLeaf(s = 1) {
  const sh = new THREE.Shape(), side = [[0.1, 0.12], [0.3, 0.18], [0.2, 0.3], [0.42, 0.45], [0.24, 0.55], [0.34, 0.74], [0.14, 0.8], [0.08, 0.96]];
  sh.moveTo(0, 0); for (const [x, y] of side) sh.lineTo(x, y); sh.lineTo(0, 1.04); for (const [x, y] of [...side].reverse()) sh.lineTo(-x, y);
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 0.7 + Math.sin(p.getY(i) * 3) * 0.06);
  g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2); g.scale(s, s, s); g.computeVertexNormals(); return g;
}

// 根の国の小さな人。どんぐり・根こぶ・きのこ・木の実・ばあさま・とんがり頭巾・くりの 7 種。顔はこちら(+z)向き
const lathe = (pts, n = 12) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
function person(seed, o = {}) {
  const r = rng(seed * 31 + 5), g = new THREE.Group(), body = new Bag(), h = new Bag(), pick = (a) => a[Math.floor(r() * a.length)];
  const type = o.type ?? (o.hat === 2 ? 4 : o.hat === 3 ? 3 : Math.floor(r() * 7));
  const coat = o.coat || pick([[SAGE, OCHRE], ['#7a5c3c', '#8c7448'], ['#b7a58a', CREAM], [VERM, OCHRE], ['#94708a', '#a5764e'], [DULL, '#4f7468'], ['#8a4c34', MOSS]][type]);
  const skin = ['#e8c095', '#c9a076', '#f0dcc0', '#f2c4a4', '#dcb08c', '#e6c8a4', '#d8a878'][type], line = '#4a2c1c';
  const tall = [0.6, 0.52, 0.72, 0.42, 0.55, 0.7, 0.68][type], wide = [0.27, 0.34, 0.19, 0.25, 0.37, 0.24, 0.3][type];
  const neck = tall + 0.02, sh = tall * 0.8;
  // 胴と足
  body.add(lathe([[wide, 0], [wide * 0.86, tall * 0.25], [wide * 0.6, tall * 0.7], [wide * 0.34, tall * 0.96], [0.03, tall]], 14), coat, [0, 0.04, 0]);
  body.add(new THREE.TorusGeometry(wide * 0.68, 0.028, 4, 16), '#5a3a22', [0, tall * 0.56, 0], [Math.PI / 2, 0, 0]);
  if (type === 4) body.add(lathe([[wide * 1.03, 0.02], [wide * 0.72, tall * 0.5]], 8), '#e4d6b4', [0, 0.05, 0.015]);
  if (type === 0 || type === 3) for (let i = 0; i < 6; i++) body.add(oakLeaf(0.27), i % 2 ? coat : SAGE, [Math.sin(i * 1.05) * wide * 0.7, 0.14, Math.cos(i * 1.05) * wide * 0.7], [0.95, i * 1.05, 0]);
  if (type === 5) body.add(new THREE.ConeGeometry(wide * 1.25, tall, 10, 1, true, Math.PI * 0.6, Math.PI * 0.8), '#5c6c3c', [0, tall * 0.55, -0.04]);
  for (const s of [-1, 1]) { body.add(cylG(0.055, 0.045, 0.2, 6), '#6b4c34', [s * 0.1, 0.04, 0]); body.add(sph(0.08, 8, 5), '#4e3220', [s * 0.11, -0.03, 0.07], [0, s * 0.3, 0], [1, 0.55, 1.6]); }
  // しぐさ。手の行き先(右, 左)
  const up = [0.36, tall + 0.42, 0.08], down = [wide + 0.04, tall * 0.34, 0.1], hip = [wide * 0.66, tall * 0.55, 0.12], clasp = [0.05, tall * 0.55, wide * 0.85], fwd = [0.2, tall * 0.8, 0.42];
  const pose = o.wave ? [up, hip] : [[fwd, down], [fwd, hip], [clasp, clasp], [up, up], [clasp, clasp], [[0.42, tall + 0.3, 0.2], hip], [down, up]][type];
  [1, -1].forEach((s, i) => {
    const [x, y, z] = pose[i], hand = [x * s, y, z], elbow = [s * (wide * 0.75 + 0.14), (sh + y) / 2 - 0.06, z * 0.4];
    body.add(limb([[s * wide * 0.4, sh, 0], elbow, hand], 0.07, 0.038, 6, 4, 0.1), coat);
    body.add(new THREE.TorusGeometry(0.047, 0.017, 3, 7), CREAM, hand, [Math.PI / 2, 0, 0]);
    body.add(sph(0.048, 7, 5), skin, hand);
    for (let k = -1; k < 2; k++) body.add(cylG(0.007, 0.016, 0.075, 4), skin, [hand[0] + k * 0.028, hand[1] + (y > sh ? 0.06 : -0.055), hand[2] + 0.015], [y > sh ? 0 : Math.PI, 0, k * (y > sh ? -0.45 : 0.45)]);
  });
  if (type === 1) { body.add(limb([[0.42, 0, 0.3], [0.2, tall * 0.8, 0.42], [0.24, tall + 0.2, 0.4], [0.32, tall + 0.24, 0.4]], 0.035, 0.03, 12, 5, 0.6), BARKD); }
  if (type === 0 && !o.wave) { body.add(cylG(0.012, 0.012, 0.3, 4), BARKD, [0.24, tall * 0.8 + 0.14, 0.43]); body.add(sph(0.09, 7, 5), '#ffd27a', [0.24, tall * 0.8 + 0.33, 0.43], null, [1, 1.2, 1]); }
  // 頭。原点は首
  const eye = (x, y, z, q = 1) => { h.add(sph(0.038 * q, 7, 5), '#2a1a12', [x, y, z], null, [1, 1.25, 0.6]); h.add(sph(0.011 * q, 4, 3), '#ffffff', [x + 0.012, y + 0.018, z + 0.028 * q]); };
  const shut = (x, y, z, laugh) => h.add(new THREE.TorusGeometry(0.046, 0.011, 4, 8, Math.PI), line, [x, y, z], laugh ? null : [0, 0, Math.PI]);
  const smile = (y, z, q = 1) => h.add(new THREE.TorusGeometry(0.058 * q, 0.011, 4, 10, Math.PI), '#7a3a2a', [0, y, z], [0, 0, Math.PI]);
  const open = (y, z) => { h.add(sph(0.04, 7, 5), '#5a2418', [0, y, z], null, [1, 1.2, 0.45]); };
  const cheek = (x, y, z) => { for (const s of [-1, 1]) h.add(sph(0.043, 6, 4), '#d88470', [s * x, y, z], null, [1.1, 0.7, 0.35]); };
  const wrinkle = (x, y, z) => { for (const s of [-1, 1]) for (let k = 0; k < 2; k++) h.add(new THREE.TorusGeometry(0.06 + k * 0.03, 0.006, 3, 7, 1.3), '#7a5034', [s * x, y - k * 0.025, z - k * 0.012], [0, s * 0.45, s > 0 ? -1.1 - k * 0.2 : Math.PI - 0.2 + k * 0.2]); };
  if (type === 0) { // どんぐり
    h.add(lathe([[0.01, -0.02], [0.1, 0.03], [0.2, 0.15], [0.245, 0.32], [0.23, 0.45], [0.12, 0.55], [0.01, 0.56]]), skin);
    h.add(lathe([[0.3, 0], [0.3, 0.05], [0.24, 0.15], [0.12, 0.22], [0.01, 0.24]]), '#8a6236', [0, 0.39, -0.015], [-0.12, 0, 0.1], null, bark());
    h.add(limb([[0, 0.61, 0], [0.01, 0.74, 0], [0.1, 0.8, 0]], 0.03, 0.015, 6, 4, 0.2), BARKD);
    for (const s of [-1, 1]) eye(s * 0.09, 0.3, 0.225);
    h.add(sph(0.032, 6, 5), '#c8906a', [0, 0.23, 0.25]); open(0.14, 0.205); cheek(0.15, 0.2, 0.18);
  } else if (type === 1) { // 根こぶのじいさま
    h.add(burl(0.28, seed % 13), skin, [0, 0.23, 0], null, [1.05, 0.98, 0.95]);
    h.add(burl(0.095, 2), '#c08660', [0, 0.2, 0.29], null, [1, 1.1, 1]);
    for (const s of [-1, 1]) { shut(s * 0.11, 0.29, 0.262, false); h.add(limb([[s * 0.03, 0.35, 0.29], [s * 0.13, 0.39, 0.28], [s * 0.26, 0.31, 0.18]], 0.035, 0.008, 8, 4, 0.5), '#e8e0cc'); h.add(limb([[s * 0.02, 0.14, 0.31], [s * 0.15, 0.09, 0.29], [s * 0.27, 0.14, 0.17]], 0.045, 0.008, 8, 4, 0.3), '#e8e0cc'); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.055; h.add(limb([[x, 0.11 + Math.abs(x) * 0.3, 0.26 - Math.abs(x) * 0.3], [x * 1.2, -0.08, 0.31], [x * 0.7 + (r() - 0.5) * 0.08, -0.26 - (0.25 - Math.abs(x)) * r(), 0.27]], 0.042, 0.004, 8, 4, 0.2), i % 2 ? '#e8e0cc' : '#cfc4ac'); }
    for (let i = 0; i < 4; i++) h.add(limb([[(i - 1.5) * 0.09, 0.44, 0], [(i - 1.5) * 0.17, 0.6 + r() * 0.08, -0.02], [(i - 1.5) * 0.3, 0.62 + r() * 0.16, 0.03]], 0.04, 0.006, 6, 4, 0.6), BARKD);
    h.add(oakLeaf(0.2), SAGE, [0.2, 0.68, 0.04], [0.4, 1, 0.3]); wrinkle(0.14, 0.22, 0.25);
  } else if (type === 2) { // きのこ
    h.add(sph(0.2, 12, 9), skin, [0, 0.18, 0], null, [0.95, 1.05, 0.95]);
    const cap = pick([VERM, '#c98a50', '#b0703c']);
    h.add(lathe([[0.47, 0], [0.45, 0.07], [0.36, 0.19], [0.2, 0.28], [0.01, 0.31]], 20), cap, [0, 0.3, -0.02], [-0.14, 0, -0.12]);
    h.add(new THREE.CircleGeometry(0.47, 20).rotateX(Math.PI / 2), '#e0cca0', [0, 0.3, -0.02], [-0.14, 0, -0.12]);
    for (let i = 0; i < 6; i++) { const a = i * 1.1; h.add(sph(0.045, 6, 4), CREAM, [Math.cos(a) * 0.29, 0.52 - (i % 2) * 0.02, Math.sin(a) * 0.24], null, [1, 0.45, 1]); }
    for (const s of [-1, 1]) eye(s * 0.075, 0.2, 0.18, 0.85);
    h.add(sph(0.022, 6, 4), '#d8a488', [0, 0.14, 0.2]); smile(0.1, 0.182, 0.55); cheek(0.12, 0.13, 0.155);
  } else if (type === 3) { // 木の実の子
    h.add(sph(0.24, 12, 9), skin, [0, 0.21, 0], null, [1.08, 0.95, 1]);
    for (let i = 0; i < 9; i++) { const a = i * 0.72; h.add(sph(0.085 - (i % 3) * 0.012, 7, 5), i % 2 ? '#b0402c' : '#cc6040', [Math.sin(a) * 0.17, 0.4 + (i % 3) * 0.045, Math.cos(a) * 0.13 - 0.05]); }
    h.add(oakLeaf(0.3), MOSS, [0.14, 0.56, 0], [0.3, 0.8, 0.5]);
    for (const s of [-1, 1]) { h.add(limb([[s * 0.2, 0.3, 0], [s * 0.36, 0.2, 0.02], [s * 0.33, 0.04, 0.06]], 0.055, 0.008, 6, 4, 0.3), '#8a4a24'); eye(s * 0.095, 0.23, 0.23, 1.15); }
    h.add(sph(0.026, 6, 4), '#dc9c80', [0, 0.16, 0.245]); open(0.09, 0.22); cheek(0.16, 0.14, 0.175);
  } else if (type === 4) { // ばあさま
    h.add(sph(0.25, 12, 9), skin, [0, 0.21, 0], null, [1.12, 0.92, 1]);
    const scarf = o.coat ? DULL : pick(['#8c5a7c', '#5c7c8c', '#a85c40']);
    h.add(new THREE.SphereGeometry(0.29, 16, 9, 0, TAU, 0, 1.45), scarf, [0, 0.23, -0.02], [-0.6, 0, 0], [1.12, 1, 1]);
    h.add(sph(0.09, 7, 5), scarf, [0.02, -0.01, 0.23], null, [1.5, 0.7, 0.7]);
    for (const s of [-1, 1]) { h.add(new THREE.ConeGeometry(0.05, 0.2, 5), scarf, [s * 0.1, -0.08, 0.24], [0.2, 0, s * 2.5]); shut(s * 0.1, 0.24, 0.245, true); h.add(sph(0.07, 7, 5), '#d8d4c8', [s * 0.14, 0.37, 0.16], null, [1.3, 0.6, 0.8]); }
    h.add(sph(0.055, 7, 5), '#c89070', [0, 0.17, 0.26]); smile(0.09, 0.238, 0.9); wrinkle(0.13, 0.15, 0.24); cheek(0.18, 0.15, 0.19);
  } else if (type === 5) { // とんがり頭巾
    h.add(lathe([[0.01, -0.06], [0.07, 0.01], [0.19, 0.14], [0.21, 0.26], [0.17, 0.38], [0.01, 0.42]]), skin);
    h.add(limb([[0, 0.3, -0.05], [0, 0.52, -0.08], [-0.08, 0.72, -0.12], [-0.27, 0.74, -0.1]], 0.245, 0.012, 14, 12, 0.06), '#5c6c3c');
    h.add(new THREE.TorusGeometry(0.225, 0.035, 4, 14), '#7c8c4c', [0, 0.33, -0.02], [Math.PI / 2 - 0.25, 0, 0]);
    h.add(limb([[0, 0.24, 0.18], [0.01, 0.2, 0.3], [0.03, 0.17, 0.42]], 0.05, 0.012, 8, 6, 0), '#d89c74');
    for (const s of [-1, 1]) { eye(s * 0.08, 0.26, 0.19, 0.85); h.add(new THREE.ConeGeometry(0.06, 0.22, 6), skin, [s * 0.25, 0.24, 0], [0, 0, -s * 1.15], [1, 1, 0.45]); }
    smile(0.1, 0.165); h.add(new THREE.ConeGeometry(0.04, 0.17, 5), '#c8b48c', [0, -0.07, 0.1], [Math.PI - 0.4, 0, 0]);
  } else { // くりのおじさん
    h.add(lathe([[0.01, 0], [0.2, 0.01], [0.28, 0.1], [0.28, 0.22], [0.2, 0.36], [0.07, 0.45], [0.01, 0.47]]), skin);
    h.add(new THREE.SphereGeometry(0.29, 18, 9, 0, TAU, 0, 1.3), '#7a3e22', [0, 0.19, -0.04], [-0.55, 0, 0]);
    for (let i = 0; i < 13; i++) { const a = (i - 6) * 0.25; h.add(new THREE.ConeGeometry(0.045, 0.2, 5), i % 2 ? '#7a3e22' : '#9a6030', [Math.sin(a) * 0.29, 0.21 + Math.cos(a) * 0.29, -0.07 - (i % 3) * 0.05], [-0.15, 0, -a]); }
    for (const s of [-1, 1]) { eye(s * 0.095, 0.23, 0.26); h.add(limb([[s * 0.04, 0.31, 0.27], [s * 0.16, 0.32, 0.24]], 0.022, 0.01, 4, 4, 0.3), '#5a2e18'); h.add(limb([[0, 0.14, 0.3], [s * 0.1, 0.09, 0.3], [s * 0.23, 0.15, 0.22]], 0.05, 0.006, 6, 4, 0.2), '#8a4c28'); }
    h.add(sph(0.055, 7, 5), '#c88660', [0, 0.17, 0.3]); smile(0.07, 0.27, 0.7); cheek(0.2, 0.15, 0.22);
  }
  body.into(g);
  const head = h.into(new THREE.Group(), false); head.position.y = neck; head.rotation.set((r() - 0.7) * 0.22, (r() - 0.5) * 0.5, (r() - 0.5) * 0.3); g.add(head);
  g.scale.setScalar((o.s || 1.15) * 1.1 * (type === 3 ? 0.86 : 1)); g.rotation.y = o.yaw ?? Math.PI / 4 + (r() - 0.5) * 0.9; return g;
}

// oakLeaf と同じ向きで、切れ込みの丸い葉
function roundLeaf(s) {
  const sh = new THREE.Shape(), side = [[0.2, 0.08, 0.14, 0.2], [0.44, 0.24, 0.2, 0.38], [0.52, 0.52, 0.22, 0.58], [0.44, 0.78, 0.16, 0.8], [0.22, 1.04, 0, 1.04]];
  sh.moveTo(0, 0); for (const [cx, cy, x, y] of side) sh.quadraticCurveTo(cx, cy, x, y);
  for (let i = side.length - 1; i >= 0; i--) { const [cx, cy] = side[i], [, , x, y] = i ? side[i - 1] : [0, 0, 0, 0]; sh.quadraticCurveTo(-cx, cy, -x, y); }
  const g = new THREE.ShapeGeometry(sh, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 0.7);
  g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2); g.scale(s, s, s); g.computeVertexNormals(); return g;
}

function mushroom(b, x, y, z, s, col = '#c98a50') {
  b.add(limb([[0, 0, 0], [0.03, 0.4, 0.02], [0, 0.8, 0]], 0.17, 0.12, 6, 8, 0.1), CREAM, [x, y, z], null, [s, s, s]);
  b.add(new THREE.SphereGeometry(0.55, 16, 8, 0, TAU, 0, 1.5), col, [x, y + 0.68 * s, z], null, [s, 0.75 * s, s]);
  b.add(new THREE.CircleGeometry(0.54, 16).rotateX(Math.PI / 2), '#e8d8b4', [x, y + 0.71 * s, z], null, [s, 1, s]);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, q = 0.3 + (i % 3) * 0.08; b.add(sph(0.05, 6, 4), CREAM, [x + Math.cos(a) * q * s, y + (0.68 + Math.sqrt(0.3 - q * q) * 0.75) * s, z + Math.sin(a) * q * s], null, [s, s * 0.4, s]); }
}

// ペンで描いた遠くの木。薄い版ほど線が細く淡い
function treeTex(seed, pale) {
  return canvasTex(512, (g, s) => {
    const r = rng(seed * 53 + 7), q = rng(seed * 17 + 3);
    const leaves = (x, y) => {
      const R = pale ? 17 : 19;
      g.save(); g.fillStyle = pale ? 'rgba(116,136,116,.1)' : 'rgba(104,122,66,.2)'; g.strokeStyle = pale ? 'rgba(96,116,104,.22)' : 'rgba(80,96,48,.4)'; g.lineWidth = 1.5;
      g.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU, d = R * (0.8 + q() * 0.4), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); g.stroke();
      for (let i = 0; i < (pale ? 5 : 7); i++) {
        const a = q() * TAU, l = (pale ? 13 : 16) + q() * 5, px = x + Math.cos(a) * R * 0.35, py = y + Math.sin(a) * R * 0.3, ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l, nx = -Math.sin(a) * l * 0.4, ny = Math.cos(a) * l * 0.4;
        g.fillStyle = pale ? 'rgba(128,148,124,.32)' : ['rgba(116,138,62,.95)', 'rgba(92,116,56,.95)', 'rgba(148,148,70,.95)'][i % 3]; g.strokeStyle = pale ? 'rgba(92,104,96,.26)' : 'rgba(46,42,22,.8)'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo((px + ex) / 2 + nx, (py + ey) / 2 + ny, ex, ey); g.quadraticCurveTo((px + ex) / 2 - nx, (py + ey) / 2 - ny, px, py); g.fill(); g.stroke();
      }
      g.restore();
    };
    const branch = (x, y, a, len, w, d) => {
      const mx = x + Math.cos(a) * len * 0.5 + (r() - 0.5) * len * 0.3, my = y - Math.sin(a) * len * 0.5, ex = x + Math.cos(a) * len, ey = y - Math.sin(a) * len;
      g.strokeStyle = pale ? 'rgba(112,116,112,.3)' : 'rgba(70,48,32,.85)'; g.lineWidth = pale ? w * 0.6 : w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      if (d > 0) { for (let i = 0; i < 2 + (r() < (pale ? 0 : 0.4)); i++) branch(ex, ey, a + (r() - 0.5) * 1.8, len * (0.6 + r() * 0.18), w * 0.62, d - 1); }
      else leaves(ex, ey);
    };
    g.lineCap = 'round';
    const trunk = g.createLinearGradient(s * 0.42, 0, s * 0.58, 0); trunk.addColorStop(0, pale ? 'rgba(124,128,124,.22)' : 'rgba(128,100,70,.95)'); trunk.addColorStop(1, pale ? 'rgba(124,128,124,.08)' : 'rgba(70,52,38,.9)');
    g.fillStyle = trunk; g.beginPath(); g.moveTo(s * 0.37, s); g.quadraticCurveTo(s * 0.485, s * 0.86, s * 0.478, s * 0.48); g.lineTo(s * 0.522, s * 0.48); g.quadraticCurveTo(s * 0.515, s * 0.86, s * 0.63, s); g.fill(); if (!pale) { g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
    if (!pale) for (let i = 0; i < 7; i++) { g.beginPath(); const x = s * (0.465 + r() * 0.07); g.moveTo(x, s * (0.52 + r() * 0.2)); g.quadraticCurveTo(x + (r() - 0.5) * 12, s * 0.8, x + (x - s / 2) * 1.6, s * (0.85 + r() * 0.14)); g.lineWidth = 1 + r() * 2; g.stroke(); }
    for (let i = 0; i < 4; i++) branch(s * (0.47 + i * 0.02), s * 0.5, 0.45 + i * 0.75 + (r() - 0.5) * 0.3, s * (pale ? 0.2 : 0.17), 9, pale ? 2 : 3);
  });
}
function glowTex(col) { return canvasTex(128, (g, s) => { const k = g.createRadialGradient(64, 64, 2, 64, 64, 64); k.addColorStop(0, `rgba(${col},1)`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(0, 0, s, s); }); }
const sprite = (map, size, o) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, ...o })); q.scale.setScalar(size); q.userData.fx = true; return q; };

// ---- 場所ごとの紙の色と光 ----
const ZONES = [
  { back: '#d8bd93', haze: '#dcc6a0', sun: '#ffdcae', p: 2.0, sky: '#f4e2c4', gnd: '#8a6a48' }, // 夕ぐれの落ち葉
  { back: '#6e5366', haze: '#80607a', sun: '#ffc27c', p: 1.7, sky: '#d8b08c', gnd: '#6a4830' }, // 根の台所
  { back: '#a5b7b6', haze: '#b4c2bc', sun: '#e4f0ee', p: 1.8, sky: '#d8ecee', gnd: '#667860' }, // 地下の小川
  { back: '#59677f', haze: '#6c7890', sun: '#c4d4ff', p: 1.6, sky: '#aebcdc', gnd: '#454a5c' }, // 月夜の手のひら
  { back: '#c9c5b4', haze: '#c6c2b2', sun: '#dde2e6', p: 1.4, sky: '#e8e8e0', gnd: '#74746c' }, // 嵐の枝
  { back: '#eda894', haze: '#f6d2b8', sun: '#ffc890', p: 2.4, sky: '#ffe8d8', gnd: '#a08a68' }, // 夜明けのこずえ
];
const zoneOf = (b) => (b.y > 17.5 || b.z < -16.5 ? 5 : b.y > 14.5 && b.x > -16 && b.z < -0.5 || b.z < -8 ? 4 : b.y > 4.5 || b.x < -12 ? 3 : b.x < 11.5 ? 2 : b.x < 23 ? 1 : 0);

const S = {};
const TRUNK = { x: -21, z: -3 };

function roadRoots(g) {
  const R = ROADS(), low = new Bag(), leaves = [], r = rng(8);
  const under = { leaf: BARK, kitchen: BARK, bank: '#7a6c50', feather: null, finger: BARK, branch: BARKD, wing: null, crown: '#8c9448' };
  for (const [name, rows] of Object.entries(R)) {
    if (!under[name]) continue;
    const high = rows[0][1] > 10, pts = rows.map((q) => [q[0], q[1] - (high ? 0.75 : 0.62), q[2]]);
    low.add(limb(pts, name === 'crown' ? 0.24 : high ? 0.62 : 0.48, name === 'crown' ? 0.2 : high ? 0.45 : 0.4, 48, 9, 0.25), under[name], [0, 0, 0], null, null, bark());
    for (let i = 0; i < rows.length - 1; i++) {
      const [x, y, z] = rows[i], [x1, y1, z1] = rows[i + 1], len = Math.hypot(x1 - x, z1 - z), nx = -(z1 - z) / len, nz = (x1 - x) / len;
      for (let k = 0; k < len; k += high ? 1.3 : 1.1) {
        const u = k / len, px = x + (x1 - x) * u, py = y + (y1 - y) * u, pz = z + (z1 - z) * u, d = r() < 0.5 ? -1 : 1;
        if (!high) { // ひげ根が地面へもぐる
          const out = 0.7 + r() * 1.6; low.add(limb([[px, py - 0.6, pz], [px + nx * d * out * 0.7, py - 1.1, pz + nz * d * out * 0.7], [px + nx * d * out + r() - 0.5, py - 2.6, pz + nz * d * out + r() - 0.5]], 0.16 + r() * 0.1, 0.02, 6, 4, 0.3), under[name], [0, 0, 0], null, null, bark());
        } else if (r() < 0.7) low.add(limb([[px, py - 0.7, pz], [px + nx * d * 1.3, py - 1.2 - r(), pz + nz * d * 1.3], [px + nx * d * (2 + r()), py - 0.7 - r() * 1.6, pz + nz * d * (2 + r())]], 0.14, 0.02, 6, 4, 0.3), BARKD, [0, 0, 0], null, null, bark());
      }
      const w = rows[i][3];
      for (let k = 0; k < len; k += 0.42) { const u = k / len; for (const d of [-1, 1]) if (r() < 0.55) leaves.push([x + (x1 - x) * u + nx * d * (w + 0.12), y + (y1 - y) * u - 0.14 - r() * 0.2, z + (z1 - z) * u + nz * d * (w + 0.12), high]); }
    }
  }
  low.into(g, false);
  roadTrim(g, R);
  const cols = [['#c99a48', '#b06a3c', '#a58a4e', '#d8b46a', '#8c7448'], ['#8f9c68', '#a9ae72', '#6f7f4c', '#c2b878']];
  const im = new THREE.InstancedMesh(tint(oakLeaf(1), '#ffffff', 0.1, 6), leafM(), leaves.length), o = new THREE.Object3D();
  leaves.forEach(([x, y, z, high], i) => { o.position.set(x, y, z); o.rotation.set((r() - 0.5) * 0.7, r() * 6.3, (r() - 0.5) * 0.7); o.scale.setScalar(0.5 + r() * 0.45); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const c = cols[high ? 1 : 0]; im.setColorAt(i, C(c[Math.floor(r() * c.length)])); });
  im.receiveShadow = true; g.add(im);
}

// 道の縁の反った葉の耳。葉の道には葉脈と虫くい、羽の橋には軸と羽枝
function roadTrim(g, R) {
  const b = new Bag(), r = rng(61), rim = { leaf: '#6a4020', kitchen: '#4e321c', bank: '#56682c', feather: '#173c52', finger: '#4e321c', branch: '#452c1a', crown: '#6c7a2a' };
  for (const [name, col] of Object.entries(rim)) {
    const curve = new THREE.CatmullRomCurve3(R[name].map((q) => V3(q[0], q[1], q[2])), false, 'centripetal'), len = curve.getLength(), n = Math.max(8, Math.round(len * 2.5));
    const at = (u, side, lift = 0) => { const c = curve.getPointAt(u), t = curve.getTangentAt(u), f = u * (R[name].length - 1), i = Math.min(R[name].length - 2, Math.floor(f)), w = R[name][i][3] + (R[name][i + 1][3] - R[name][i][3]) * (f - i), l = Math.hypot(t.x, t.z) || 1; return [c.x - (t.z / l) * w * side, c.y + lift + R[name][i][5] * side * side, c.z + (t.x / l) * w * side]; };
    for (const d of [-1, 1]) b.add(limb([...Array(n + 1)].map((_, k) => at(k / n, d * 0.99, 0.015)), 0.07, 0.07, n, 4, 0.45), col, [0, 0, 0], null, null, soft());
    if (name === 'bank' || name === 'crown' || name === 'leaf') {
      const vein = name === 'leaf' ? '#94602c' : '#d8d890';
      b.add(limb([...Array(n + 1)].map((_, k) => at(k / n, Math.sin(k * 0.5) * 0.05, 0.012)), 0.04, 0.02, n * 2, 4, 0.2), vein);
      for (let k = 1; k < len * 1.1; k++) for (const d of [-1, 1]) { const u = k / (len * 1.1 + 0.6), v = Math.min(1, u + 0.5 / len); b.add(limb([at(u, 0, 0.01), at((u + v) / 2, d * 0.45, 0.012), at(v + (1 - v) * 0.02, d * 0.82, 0.012)], 0.022, 0.005, 8, 3, 0), vein); }
      for (let k = 0; k < len * 0.45; k++) { const u = 0.05 + r() * 0.9, q = at(u, (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.5), 0.012), s = 0.07 + r() * 0.1; b.add(new THREE.CircleGeometry(s * 1.5, 9).rotateX(-Math.PI / 2), '#a07c34', q, [0, r() * 6, 0], [1, 1, 0.65]); b.add(new THREE.CircleGeometry(s, 7).rotateX(-Math.PI / 2), '#453018', [q[0], q[1] + 0.006, q[2]], [0, r() * 6, 0], [1, 1, 0.6]); }
    }
    if (name === 'feather') {
      b.add(limb([...Array(n + 1)].map((_, k) => at(k / n, 0, 0.02)), 0.09, 0.035, n * 2, 5, 0), '#f0e2c0');
      for (let k = 0; k < len * 3.2; k++) for (const d of [-1, 1]) { const u = k / (len * 3.2), v = Math.min(1, u + 0.75 / len), o = 1.05 + r() * 0.28; b.add(limb([at(u, 0, 0.008), at((u + v) / 2, d * 0.55, 0.008), at(v, d * 0.9, 0.008)], 0.016, 0.004, 5, 3, 0), k % 3 ? '#1f4f6c' : '#8cc4d0'); if (k % 2 === 0) b.add(limb([at(u, d * 0.95), at(v, d * o, -0.08)], 0.05, 0.004, 3, 3, 0), k % 4 ? '#2e6486' : '#c87a3c'); }
    }
  }
  b.into(g, false);
}

// 先の細った短い波。長さ 2
function dash() {
  const n = 8, p = [], idx = [];
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = 0.045 * (1 - u * u), z = (u * u - 0.4) * 0.16; p.push(u, 0, z - w, u, 0, z + w); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
}
// 水彩の小川。深みの藍、岸のぬれた暗がり、空と木の映り
function water_(g) {
  const W = 512, H = 1536, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), r = rng(41);
  const blot = (x, y, rx, ry, rgb, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const k = c.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, `rgba(${rgb},${a * 0.55})`); k.addColorStop(0.82, `rgba(${rgb},${a})`); k.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = k; c.fillRect(-1, -1, 2, 2); c.restore(); };
  c.fillStyle = '#7fa6a6'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) blot(W / 2 + (r() - 0.5) * 230, r() * H, 45 + r() * 110, 30 + r() * 90, ['42,86,108', '58,104,112', '70,96,128', '84,124,100'][i % 4], 0.2 + r() * 0.25);
  for (let i = 0; i < 34; i++) blot(r() * W, r() * H, 25 + r() * 80, 14 + r() * 36, i % 3 ? '222,232,214' : '240,222,186', 0.25 + r() * 0.3);
  // 岸の木の映り。ゆれて途切れる縦の影
  for (let i = 0; i < 30; i++) { const x = i % 2 ? r() * 170 : W - r() * 170, y = r() * H, l = 80 + r() * 240, w = 5 + r() * 16; for (let k = 0; k < l; k += 9) { c.fillStyle = `rgba(44,52,40,${0.34 * (1 - k / l)})`; c.fillRect(x + Math.sin(k * 0.09 + i) * 7 - w / 2 + (x < W / 2 ? k * 0.3 : -k * 0.3), y + k * 0.7, w * (0.5 + r()), 6); } }
  for (const side of [0, W]) for (let y = 0; y < H; y += 14) { blot(side, y + r() * 14, 62 + r() * 60, 20 + r() * 24, '38,46,30', 0.6); if (r() < 0.6) blot(side ? W - 70 - r() * 30 : 70 + r() * 30, y, 6 + r() * 14, 3 + r() * 4, '226,236,218', 0.5); }
  // ペンの波
  c.lineCap = 'round';
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, l = 10 + r() * 40; c.strokeStyle = i % 3 ? 'rgba(30,54,66,.45)' : 'rgba(238,244,228,.6)'; c.lineWidth = 1 + r() * 2.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.5, y - l * 0.42, x + l, y - l * 0.6); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(1, 36, 12, 72).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 16; p.setXYZ(i, 1 + Math.sin(z * 0.3) * 1.5 + p.getX(i) * (10.6 + noise(z * 0.7, p.getX(i) * 9) * 1.2), -2.4, z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })); m.receiveShadow = true; g.add(m);
}

function groundAndForest(g) {
  const R = ROADS(), all = Object.values(R).flat(), low = all.filter((p) => p[1] < 5), r = rng(12);
  const near = (x, z, list = all) => list.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[2] - z)), 1e9);
  // 地面
  const geo = new THREE.PlaneGeometry(150, 130, 72, 62); geo.rotateX(-Math.PI / 2); geo.translate(8, 0, 4);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const water = (x, z) => Math.abs(x - 1 - Math.sin(z * 0.3) * 1.5) < 4.6 && z > -2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), n = noise(x * 0.23, z * 0.23);
    let y = -2.4 + n * 1.3 + noise(x * 0.8, z * 0.8) * 0.3;
    if (water(x, z)) y = -3.2;
    p.setY(i, y);
    const base = x > 23 ? ['#d8c090', '#b89a68'] : x > 11 ? ['#8e6e7e', '#5e485a'] : x > -12 ? ['#a4bcbc', '#6c8a94'] : ['#8a8a86', '#66707a'];
    const c = C(base[0]).lerp(C(base[1]), noise(x * 0.11 + 9, z * 0.11)); if (water(x, z)) c.set('#35505c'); else if (z > -3) { const q = Math.abs(x - 1 - Math.sin(z * 0.3) * 1.5) - 4.6; if (q < 2.2) c.lerp(C('#4a4a34'), 0.75 * (1 - Math.max(0, q) / 2.2)); }
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const gt = canvasTex(1024, (c) => {
    const q = rng(19), tile = paper('soft', 5).image;
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) c.drawImage(tile, x * 128, y * 128, 128, 128);
    c.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 620; i++) { const x = q() * 1024, y = q() * 1024, w = 8 + q() * q() * 55, rgb = ['150,172,168', '176,150,112', '138,160,118', '168,146,160'][i % 4], k = c.createRadialGradient(x, y, 0, x, y, w); k.addColorStop(0, `rgba(${rgb},.25)`); k.addColorStop(0.85, `rgba(${rgb},.55)`); k.addColorStop(1, `rgba(${rgb},0)`); c.save(); c.translate(x, y); c.scale(1, 0.5 + q() * 0.5); c.translate(-x, -y); c.fillStyle = k; c.fillRect(x - w, y - w, w * 2, w * 2); c.restore(); }
    c.strokeStyle = 'rgba(70,56,40,.55)'; c.lineWidth = 1.3; c.lineCap = 'round';
    for (let i = 0; i < 900; i++) { const x = q() * 1024, y = q() * 1024; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4, y - 8, x + 2 + q() * 8, y - 10 - q() * 8); c.stroke(); }
  });
  const floor = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: gt, roughness: 1 })); floor.receiveShadow = true; g.add(floor);
  water_(g, r);
  // 落ち葉
  const lv = [];
  for (let i = 0; i < 2600 && lv.length < 700; i++) { const x = -8 + r() * 62, z = 4 + r() * 46; if (!water(x, z) && !(x > 11.5 && x < 27) && near(x, z, low) < 11) lv.push([x, -2.4 + noise(x * 0.23, z * 0.23) * 1.3 + 0.36, z]); }
  const im = new THREE.InstancedMesh(tint(oakLeaf(1), '#ffffff', 0.1, 6), leafM(), lv.length), o = new THREE.Object3D(), cols = ['#c99a48', '#b06a3c', '#9a8250', '#d8b46a', '#8c6c44', '#a8a06c'];
  lv.forEach(([x, y, z], i) => { o.position.set(x, y + r() * 0.3, z); o.rotation.set((r() - 0.5) * 0.8, r() * 6.3, (r() - 0.5) * 0.8); o.scale.setScalar(0.7 + r() * 0.9); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(x < 11 ? ['#9ab0a4', '#7e9a9c', '#b4bc9c'][i % 3] : cols[Math.floor(r() * cols.length)])); }); g.add(im);
  // 遠くの木。濃い手前の列と、淡い奥の列
  const dark = [1, 2, 3].map((i) => treeTex(i, false)), pale = [4, 5].map((i) => treeTex(i, true));
  const trees = (map, list, opacity) => { const m = new THREE.MeshBasicMaterial({ map, opacity, transparent: true, depthWrite: false, alphaTest: 0.02, side: THREE.DoubleSide }); for (const [x, y, z, s] of list) { const q = new THREE.Mesh(new THREE.PlaneGeometry(s, s), m); q.position.set(x, y + s / 2, z); q.rotation.y = Math.PI / 4; q.userData.fx = true; g.add(q); } };
  const spots = [[[], [], []], [[], []]];
  for (let i = 0; i < 900; i++) {
    const x = -55 + r() * 110, z = -55 + r() * 100, d = near(x, z);
    // 道より手前(画面の下側)には立てない
    if (d < 6 || d > 30 || all.some((q) => x + z > q[0] + q[2] - 4 && Math.abs(x - z - q[0] + q[2]) < 9 && Math.hypot(q[0] - x, q[2] - z) < 24) || Math.hypot(x - TRUNK.x, z - TRUNK.z) < 9 || (x > 9 && x < 29)) continue;
    const far = d > 13 ? 1 : 0, k = Math.floor(r() * (far ? 2 : 3)), list = spots[far][k];
    if (spots[0].flat().concat(spots[1].flat()).some((q) => Math.hypot(q[0] - x, q[2] - z) < 4.5)) continue;
    list.push([x, -3, z, far ? 13 + r() * 9 : 9 + r() * 6]);
  }
  spots[0].forEach((l, k) => trees(dark[k], l, 0.95)); spots[1].forEach((l, k) => trees(pale[k], l, 0.72));
  // 地平の淡い森の影。手前ほど濃い二重の帯
  for (const [seed, d, y, a] of [[3, 44, -2, 0.55], [8, 36, -4, 0.75]]) {
    const map = canvasTex(1024, (c) => {
      const q = rng(seed); c.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        const x = q() * 1024, top = 520 + q() * 230 + Math.sin(x * 0.011 + seed) * 70, w = 22 + q() * 36;
        c.strokeStyle = 'rgba(58,66,74,.55)'; c.lineWidth = 3 + q() * 4; c.beginPath(); c.moveTo(x, 1024); c.lineTo(x + (q() - 0.5) * 20, top + w); c.stroke();
        for (let k = 0; k < 9; k++) { c.fillStyle = ['rgba(62,86,80,.4)', 'rgba(70,80,104,.4)', 'rgba(96,108,80,.35)'][k % 3]; c.beginPath(); c.ellipse(x + (q() - 0.5) * w * 2, top + q() * w * 2, w * 0.7, w * 0.5, q() * 3, 0, TAU); c.fill(); }
      }
      const k = c.createLinearGradient(0, 700, 0, 920); k.addColorStop(0, 'rgba(62,76,90,0)'); k.addColorStop(1, 'rgba(62,76,90,.85)'); c.fillStyle = k; c.fillRect(0, 700, 1024, 324);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 16), new THREE.MeshBasicMaterial({ map, opacity: a, transparent: true, depthWrite: false, fog: false }));
    m.position.set(TRUNK.x - d * Math.SQRT1_2, y + 8, TRUNK.z - d * Math.SQRT1_2); m.rotation.y = Math.PI / 4; m.userData.fx = true; g.add(m);
  }
  // こずえより下に広がる夜の森の丸い梢
  const crowns = [];
  for (let i = 0; i < 2000 && crowns.length < 170; i++) { const x = -48 + r() * 40, z = -40 + r() * 46; if (Math.hypot(x - TRUNK.x, z - TRUNK.z) > 8 && !crowns.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.6)) crowns.push([x, z]); }
  const clump = canvasTex(256, (g) => {
    const q = rng(77);
    for (let i = 0; i < 260; i++) {
      const a = q() * TAU, d = Math.sqrt(q()) * 100, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, w = 9 + q() * 13;
      g.fillStyle = `hsl(0,0%,${66 + q() * 32}%)`; g.beginPath(); g.ellipse(x, y, w, w * 0.6, q() * TAU, 0, TAU); g.fill();
      if (i % 3 === 0) { g.strokeStyle = 'rgba(70,48,32,.55)'; g.lineWidth = 1.6; g.stroke(); }
    }
  });
  const cm = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: clump, alphaTest: 0.5, side: THREE.DoubleSide }), crowns.length * 2);
  crowns.forEach(([x, z], i) => { const y = -1.4 + r() * 2, c = C(['#8d9c76', '#aaa878', '#7e9490', '#bca876'][Math.floor(r() * 4)]); for (let k = 0; k < 2; k++) { const s = (1.7 + r() * 1.8) * (1 - k * 0.35); o.position.set(x - k * 0.3, y + k * 0.7, z - k * 0.3); o.rotation.set(0.12, r() * 6, 0.12); o.scale.set(s, 1, s); o.updateMatrix(); cm.setMatrixAt(i * 2 + k, o.matrix); cm.setColorAt(i * 2 + k, k ? c.clone().multiplyScalar(1.12) : c); } }); cm.userData.fx = true; g.add(cm);
}

// 樹皮のこぶ
function burl(r, seed) {
  const g = new THREE.SphereGeometry(r, 11, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, q = 1 + (noise(x * 2.6 + seed * 7 + z, y * 2.6 - z) - 0.5) * 0.34; p.setXYZ(i, x * r * q, y * r * q, z * r * q); }
  g.computeVertexNormals(); return g;
}

// 大きな樫。幹の正面(+x,+z の向き)に、おだやかな顔
function oak(g, anim) {
  const b = new Bag(), { x: tx, z: tz } = TRUNK, r = rng(21);
  const rad = (y) => (y < 0 ? 6.4 - y * 0.2 : y < 5 ? 6.4 - y * 0.36 : y < 14 ? 4.6 : 4.6 - (y - 14) * 0.8);
  const tg = new THREE.CylinderGeometry(1, 1, 22, 72, 44, true), p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 8, a = Math.atan2(p.getX(i), p.getZ(i)), front = Math.max(0, Math.cos(a - Math.PI / 4));
    const k = rad(y) * (1 + (Math.abs(Math.sin(a * 9 + Math.sin(y * 0.7) * 1.6)) - 0.6) * 0.14 * (1 - front ** 6 * 0.8) + (noise(a * 4, y * 0.6) - 0.5) * 0.1);
    p.setXYZ(i, Math.sin(a) * k, y, Math.cos(a) * k);
  }
  tg.computeVertexNormals(); const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 6, uv.getX(i) * 8);
  b.add(tg, '#bc9a70', [tx, 0, tz], null, null, bark(), 0.22);
  // 根と、左右に分かれる大枝
  for (let i = 0; i < 9; i++) { const a = -1.6 + i * 0.62 + r() * 0.2, s = Math.sin(a), c = Math.cos(a); b.add(limb([[s * 4.5, 3.5, c * 4.5], [s * 7, 0, c * 7], [s * 9, -1.4, c * 9 + r()], [s * 12 + r() * 2, -2.4, c * 12]], 1.3, 0.12, 24, 9, 0.3), BARK, [tx, 0, tz], null, null, bark()); }
  const boughs = [
    [[-2, 9, -2], [-7, 12, -7], [-10, 14, -14], [-16, 16, -18]], [[-4, 12, 1], [-9, 17, 3], [-13, 22, 2], [-16, 26, 1]], [[-3, 11, -1], [-9, 12, -2], [-13, 15, -3], [-17, 19, -6]],
    [[0, 14, -1], [1, 19, -2], [-1, 23, -1], [-4, 27, -1]],
  ];
  for (let i = 0; i < 90; i++) { // 幹に浮き出た樹皮の筋と、こぶ
    const a = Math.PI / 4 + (r() - 0.5) * 3.2, y = -1 + r() * 17, da = (r() - 0.5) * 0.16, l = 1.2 + r() * 2.4, at = (a, y, o) => [Math.sin(a) * (rad(y) + o), y, Math.cos(a) * (rad(y) + o)];
    if (Math.abs(a - Math.PI / 4) < 0.75 && y > 4 && y < 13.5) continue;
    b.add(limb([at(a, y + l, 0.02), at(a + da, y + l / 2, 0.26), at(a + da * 0.4, y, 0.05)], 0.04, 0.17, 7, 4, 0.4), i % 3 ? '#8c6a48' : '#5e4430', [tx, 0, tz], null, null, bark());
    if (i % 6 === 0) { const q = at(a + 0.1, y, 0.02); b.add(burl(0.28 + r() * 0.3, i), '#a8845c', [tx + q[0], q[1], tz + q[2]], null, null, bark()); b.add(new THREE.TorusGeometry(0.2, 0.05, 4, 12), '#4a2e1c', [tx + q[0] * 1.08, q[1], tz + q[2] * 1.08], [0, a, 0]); }
  }
  for (const q of boughs) b.add(limb(q, 1.7, 0.25, 28, 10, 0.3), '#8a6a4a', [tx, 0, tz], null, null, bark());
  // 顔。原点を幹の表面に置き、+z が正面
  const face = new THREE.Group(); face.position.set(tx + Math.SQRT1_2 * 4.55, 9.4, tz + Math.SQRT1_2 * 4.55); face.rotation.y = Math.PI / 4;
  const f = new Bag(); f.bare = true;
  const ridge = (pts, r0, r1, col = '#b28c60') => f.add(limb(pts, r0, r1, r0 < 0.1 ? 8 : 14, r0 < 0.1 ? 4 : 7, 0.18), col, [0, 0, 0], null, null, bark());
  for (const s of [-1, 1]) {
    ridge([[s * 0.3, 1.5, 0.5], [s * 1.3, 2.05, 0.75], [s * 2.4, 1.85, 0.4], [s * 3.2, 1.1, -0.4]], 0.45, 0.1);
    ridge([[s * 0.6, 0.25, 0.3], [s * 1.5, -0.05, 0.62], [s * 2.3, 0.3, 0.3]], 0.2, 0.08);
    for (let i = 0; i < 3; i++) ridge([[s * (2.3 + i * 0.15), 0.8 - i * 0.2, 0.25], [s * (2.9 + i * 0.2), 0.8 - i * 0.55, 0.05], [s * (3.3 + i * 0.1), 0.55 - i * 0.8, -0.4]], 0.1, 0.02, BARKD);
    // 頬は樹皮の寄り集まったこぶ。下側にひびの笑いじわ
    for (const [x, y, q, k] of [[1.9, -0.8, 0.7, 1], [1.45, -0.55, 0.42, 2], [2.4, -0.6, 0.4, 3], [2.25, -1.2, 0.33, 4]]) f.add(burl(q, s + k * 3), k % 2 ? '#d29c74' : '#bc8a62', [s * x, y, 0], null, [1.1, 0.85, 0.52], bark());
    for (let j = 0; j < 3; j++) ridge([[s * (0.95 + j * 0.2), -1.05 - j * 0.3, 0.45 - j * 0.04], [s * (1.8 + j * 0.15), -1.5 - j * 0.27, 0.42 - j * 0.05], [s * (2.65 + j * 0.1), -1.05 - j * 0.35, 0.16]], 0.042, 0.006, '#7a5438');
    for (let j = 0; j < 7; j++) { const x = s * (2.2 + r() * 0.9), y = 1.9 - r() * 3.2; f.add(burl(0.1 + r() * 0.17, j), '#8c6a48', [x, y, 0.3 - Math.abs(x) * 0.12], null, [1, 0.85, 0.7], bark()); }
    for (let j = 0; j < 4; j++) { const x = s * (0.55 + j * 0.62), y = 2.05 - (j - 1.5) ** 2 * 0.14; f.add(burl(0.24 - j * 0.02, j + 8), '#a07c56', [x, y, 0.82 - j * j * 0.08], null, [1.3, 0.8, 0.8], bark()); }
    // 口ひげのように垂れる根
    for (let i = 0; i < 9; i++) ridge([[s * (0.2 + i * 0.12), -1.15 - i * 0.04, 1.0 - i * 0.07], [s * (1.1 + i * 0.28), -1.9 - i * 0.14, 1.1 - i * 0.05], [s * (1.5 + i * 0.33), -3.4 - i * 0.2, 0.9], [s * (1.2 + i * 0.5 + r()), -5 - r() * 2.4, 0.9 - r() * 0.6]], 0.19 - i * 0.008, 0.015, i % 2 ? '#c2a880' : '#a98c64');
  }
  ridge([[0, 1.55, 0.35], [-0.08, 0.6, 0.8], [0.06, -0.3, 1.25], [0, -0.75, 1.1]], 0.3, 0.55);
  f.add(sph(0.62, 18, 14), '#b88a62', [0, -0.75, 0.95], null, [1.15, 0.85, 0.9], bark());
  ridge([[-1.3, -1.75, 0.45], [-0.6, -2.2, 0.75], [0.6, -2.2, 0.75], [1.3, -1.75, 0.45]], 0.14, 0.14, '#4a2e1e');
  ridge([[-0.9, -2.45, 0.45], [0, -2.75, 0.75], [0.9, -2.45, 0.45]], 0.2, 0.2);
  // 額のしわは、途切れて枝分かれするひび
  for (let i = 0; i < 3; i++) for (const [x0, x1] of [[-1.9 + i * 0.3, -0.25 + i * 0.2], [0.05 + i * 0.15, 1.85 - i * 0.35]]) { const pts = [...Array(5)].map((_, k) => { const x = x0 + (x1 - x0) * k / 4; return [x, 2.72 + i * 0.5 - x * x * 0.07 + (noise(x * 3, i * 5) - 0.5) * 0.42, 0.44 - Math.abs(x) * 0.1]; }); ridge(pts, 0.075, 0.01, '#55381f'); ridge(pts.map(([x, y, z]) => [x, y - 0.13, z - 0.02]), 0.05, 0.02, '#b8966c'); ridge([pts[2], [pts[2][0] + 0.2, pts[2][1] + 0.28, 0.3]], 0.04, 0.006, '#55381f'); }
  // 樹皮の縦の割れ目と、ふし
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = s * (1 + r() * 2.9), y = x * x < 7 ? (r() < 0.5 ? 3.3 + r() * 2 : -4.8 - r() * 2) : 3 - r() * 8, z = 0.35 - x * x * 0.085; ridge([[x, y, z], [x + (r() - 0.5) * 0.4, y - 0.7, z + 0.1], [x + (r() - 0.5) * 0.7, y - 1.3 - r(), z - 0.05]], 0.06 + r() * 0.06, 0.008, i % 3 ? '#66462c' : '#b09068'); }
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, u = (i % 23) / 23; f.add(oakLeaf(0.5 + r() * 0.35), i % 3 ? SAGE : OCHRE, [s * (0.5 + u * 2.8), 2.2 - (u - 0.4) ** 2 * 3 + r() * 0.3, 0.75 - u * 0.8 + r() * 0.2], [0.9 + r() * 0.6, 0, s * (1.2 + r())], null, leafM()); }
  f.into(face, false);
  const eyes = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.set(s * 1.25, 0.85, 0.34); e.scale.setScalar(1.12);
    const k = new Bag();
    k.add(sph(0.58, 20, 14), '#f4ead4', [0, 0, 0], null, [1.1, 0.82, 0.5]);
    k.add(sph(0.33, 18, 12), '#8a6430', [-s * 0.08, -0.04, 0.24], null, [1, 1, 0.45]);
    k.add(sph(0.18, 14, 10), '#2e1c10', [-s * 0.08, -0.04, 0.37], null, [1, 1, 0.35]);
    k.into(e, false);
    const hi = new THREE.Mesh(sph(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#fffaf0' })); hi.position.set(-s * 0.08 + 0.11, 0.08, 0.44); e.add(hi);
    const rim = new Bag(); rim.add(new THREE.TorusGeometry(0.62, 0.075, 6, 28, Math.PI), '#4a3020', [0, -0.02, 0.2], [0, 0, Math.PI], [1.06, 0.8, 1], bark()); rim.into(e, false);
    const lid = new THREE.Group(), lb = new Bag();
    lb.add(new THREE.SphereGeometry(0.66, 22, 10, 0, TAU, 0, Math.PI / 2), '#a98660', [0, 0, 0], null, [1.1, 0.9, 0.72], bark());
    lb.add(new THREE.TorusGeometry(0.66, 0.065, 6, 24, Math.PI), '#4a3020', [0, 0, 0], [Math.PI / 2, 0, 0], [1.1, 1, 0.72], bark());
    lb.into(lid, false); e.add(lid); face.add(e); return lid;
  });
  g.add(face); b.into(g);
  // 閉じた目は、下まぶたの線まで下りた丸いまぶた
  S.lids = eyes; S.open = 0; S.face = face;
  anim.push((t) => { const blink = Math.max(0, Math.sin(t * 0.9) - 0.985) * 60, k = Math.max(0, S.open - blink); for (const l of eyes) l.rotation.x = 1.55 - k * 2.5; });
}

// こずえの後ろの森の奥。淡い幹、重なる枝と葉の影、差しこむ光
function canopy(g) {
  const paint = (seed, near) => {
    const W = 1536, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), r = rng(seed);
    const blot = (x, y, w, rgb, a) => { const k = c.createRadialGradient(x, y, 0, x, y, w); k.addColorStop(0, `rgba(${rgb},${a})`); k.addColorStop(0.6, `rgba(${rgb},${a * 0.8})`); k.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = k; c.fillRect(x - w, y - w, w * 2, w * 2); };
    c.lineCap = 'round';
    const branch = (x, y, a, len, w, d, col) => { const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + (r() - 0.5) * len * 0.4, (y + ey) / 2 + (r() - 0.5) * len * 0.4, ex, ey); c.stroke(); if (d > 0) for (let i = 0; i < 2; i++) branch(ex, ey, a + (i ? 1 : -1) * (0.25 + r() * 0.6), len * (0.62 + r() * 0.2), w * 0.6, d - 1, col); else for (let i = 0; i < (near ? 16 : 11); i++) { c.fillStyle = `rgba(${near ? ['82,104,52', '128,132,62', '60,86,62'][i % 3] : ['104,130,112', '146,152,108', '92,116,132'][i % 3]},${near ? 0.55 : 0.28})`; const x = ex + (r() - 0.5) * 100, y = ey + (r() - 0.5) * 75, a = r() * 6.3, l = 12 + r() * 16; c.beginPath(); c.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); c.quadraticCurveTo(x - Math.sin(a) * l * 0.9, y + Math.cos(a) * l * 0.9, x + Math.cos(a) * l, y + Math.sin(a) * l); c.quadraticCurveTo(x + Math.sin(a) * l * 0.9, y - Math.cos(a) * l * 0.9, x - Math.cos(a) * l, y - Math.sin(a) * l); c.fill(); } };
    if (!near) {
      for (let i = 0; i < 120; i++) { const x = r() * W, y = r() * H; blot(x, y, 70 + r() * 150, y > H * 0.6 ? ['70,104,96', '84,100,120', '108,122,80'][i % 3] : ['120,150,140', '150,160,110', '188,160,118'][i % 3], 0.16 + r() * 0.16); }
      for (let i = 0; i < 17; i++) { const x = i * 95 + r() * 60, w = 16 + r() * 34, far = r(); c.fillStyle = `rgba(92,90,92,${0.16 + far * 0.2})`; c.beginPath(); c.moveTo(x - w * 0.5, 80 + r() * 200); c.quadraticCurveTo(x - w * 0.3, H * 0.7, x - w, H); c.lineTo(x + w, H); c.quadraticCurveTo(x + w * 0.3, H * 0.7, x + w * 0.3, 120); c.fill(); for (let k = 0; k < 3; k++) branch(x, 220 + r() * 420, -Math.PI / 2 + (r() - 0.5) * 2.4, 60 + r() * 80, w * 0.28, 2, `rgba(88,80,78,${0.24 + far * 0.2})`); }
      // 左上から差しこむ光の筋
      c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 7; i++) { c.save(); c.translate(120 + i * 70 + r() * 60, -80); c.rotate(-0.55 - i * 0.07); const w = 26 + r() * 70, k = c.createLinearGradient(-w, 0, w, 0); k.addColorStop(0, 'rgba(255,238,188,0)'); k.addColorStop(0.5, `rgba(255,238,188,${0.4 + r() * 0.3})`); k.addColorStop(1, 'rgba(255,238,188,0)'); c.fillStyle = k; c.fillRect(-w, 0, w * 2, 1500); c.restore(); }
      blot(160, 60, 520, '255,232,180', 0.55);
      for (let i = 0; i < 260; i++) blot(r() * W, r() * H * 0.8, 2 + r() * 5, '255,246,214', 0.8);
    } else {
      for (const [x, y, a] of [[0, 90, 0.25], [0, 330, -0.1], [W, 120, Math.PI - 0.3], [W, 420, Math.PI + 0.1], [300, 0, 1.2], [1180, 0, 2], [0, 900, -0.35], [W, 920, Math.PI + 0.3]]) branch(x, y, a, 130 + r() * 40, 30, 3, 'rgba(66,46,32,.82)');
    }
    // ふちは消える
    c.globalCompositeOperation = 'destination-out';
    for (const [x0, y0, x1, y1] of [[0, 0, 180, 0], [W, 0, W - 180, 0], [0, 0, 0, 120], [0, H, 0, H - 150]]) { const k = c.createLinearGradient(x0, y0, x1, y1); k.addColorStop(0, 'rgba(0,0,0,1)'); k.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = k; c.fillRect(0, 0, W, H); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  S.canopy = [[paint(5, false), -16, 54, 36], [paint(9, true), -7, 36, 24]].map(([map, d, w, h]) => {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }));
    q.position.set(-30.5 + d * Math.SQRT1_2, 23.6, -24 + d * Math.SQRT1_2); q.rotation.y = Math.PI / 4; q.userData.fx = true; q.visible = false; g.add(q); return q;
  });
}

function scenery(g, anim) {
  const b = new Bag(), r = rng(31);
  // ① 落ち葉の小道。きのこと霧、どんぐりを運ぶ人
  for (const [x, z, y, s, c] of [[43, 30, -1.6, 3.4, '#c98a50'], [38.5, 25.5, -1.8, 4.6, VERM], [31, 23.5, -1.8, 3, '#b89060'], [44.5, 38, -2, 1.8, '#c98a50'], [29.5, 33, -2, 1.6, CREAM], [35, 34.5, -2, 1.2, '#c98a50'], [25, 31.5, -2, 2.4, OCHRE], [47, 31, -2, 2.2, '#b89060'], [33, 21, -2, 2.2, CREAM]]) mushroom(b, x, y, z, s, c);
  const acorn = (x, y, z, s) => { b.add(sph(0.4, 12, 10), '#c08a48', [x, y, z], null, [s, s * 1.25, s]); b.add(new THREE.SphereGeometry(0.44, 12, 8, 0, TAU, 0, 1.35), '#8a6a40', [x, y + 0.18 * s, z], null, [s, s, s], bark()); b.add(cylG(0.04, 0.05, 0.24, 6), BARKD, [x, y + 0.66 * s, z], null, [s, s, s]); };
  acorn(40.5, -0.9, 37.4, 1.3); acorn(33, -1, 32.6, 1); acorn(30, -1.1, 25, 1.4);
  const people = (list) => list.forEach(([x, y, z, o], i) => { const q = person(Math.round(x * 7 + z * 3 + i), o); q.position.set(x, y, z); g.add(q); const a = x + z; anim.push((t) => { q.position.y = y + Math.max(0, Math.sin(t * 2.2 + a)) * 0.05; q.rotation.z = Math.sin(t * 1.3 + a) * 0.05; }); });
  mushroom(b, 42.6, -1.6, 36, 1.7, OCHRE); mushroom(b, 36, -1.7, 26.3, 1.4, '#c98a50');
  people([[42.6, -0.25, 36.1, { wave: true, s: 1.3 }], [33.5, -0.9, 31.2, { s: 1.3 }], [29.2, -0.9, 31, { wave: true, s: 1.2 }]]);
  // ② 根のすき間の台所と仕立て屋。根のアーチ、くるみの食卓、針と糸、ろうそく
  for (const [x, z, h, w] of [[22, 21, 6, 4], [15, 20, 5.2, 3], [27, 20.5, 5, 3]]) { b.add(limb([[x - w, -2.4, z + 1], [x - w * 0.7, h * 0.7, z - 0.5], [x, h, z - 1], [x + w * 0.8, h * 0.55, z - 0.8], [x + w, -2.4, z]], 0.7, 0.5, 40, 9, 0.35), BARK, [0, 0, 0], null, null, bark()); for (let i = 0; i < 7; i++) b.add(limb([[x - w * 0.6 + i * w * 0.2, h * 0.9, z - 1], [x - w * 0.6 + i * w * 0.2 + r() - 0.5, h * 0.9 - 0.8 - r() * 1.6, z - 0.9]], 0.06, 0.01, 6, 4, 0.3), BARKD); }
  for (const [x, z, h, w] of [[22, 21, 6, 4], [15, 20, 5.2, 3], [27, 20.5, 5, 3]]) {
    const arch = new THREE.CatmullRomCurve3([[x - w, -2.4, z + 1], [x - w * 0.7, h * 0.7, z - 0.5], [x, h, z - 1], [x + w * 0.8, h * 0.55, z - 0.8], [x + w, -2.4, z]].map((q) => V3(...q)));
    for (let i = 0; i < 13; i++) { const q = arch.getPointAt(r()), d = r() - 0.5; // 細い根が枝分かれして地面へ
      b.add(limb([[q.x, q.y, q.z + 0.45], [q.x + d, q.y - 0.7, q.z + 0.75], [q.x + d * 2.2, q.y - 1.5 - r(), q.z + 0.5 + r() * 0.5]], 0.1, 0.008, 5, 3, 0.4), BARKD, [0, 0, 0], null, null, bark()); }
    for (let i = 0; i < 7; i++) { const u = 0.08 + i * 0.13, q = arch.getPointAt(u), t = arch.getTangentAt(u); b.add(burl(0.24 + r() * 0.2, i), '#9a7650', [q.x, q.y, q.z + 0.48], null, [1, 1, 0.65], bark()); b.add(new THREE.TorusGeometry(0.72 - 0.2 * u, 0.055, 3, 12), '#4e341f', [q.x, q.y, q.z], [0, Math.PI / 2, Math.atan2(t.y, t.x)]); }
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.add(limb([[x + e * w, -0.8, z + 0.3], [x + e * (w + 0.3 + i * 0.35), -1.9, z + 0.6 + (i - 1.5) * 0.7], [x + e * (w + 0.9 + i * 0.5), -2.6, z + 1 + (i - 1.5) * 1.3]], 0.28, 0.02, 7, 5, 0.4), BARK, [0, 0, 0], null, null, bark());
  }
  const shelf = (x, y, z, w) => { b.add(limb([[x - w / 2, y, z + 0.3], [x, y - 0.1, z], [x + w / 2, y, z - 0.3]], 0.22, 0.2, 12, 7, 0.3), BARKD, [0, 0, 0], null, null, bark()); for (let i = 0; i < 4; i++) { const u = -w / 2 + 0.4 + i * (w - 0.8) / 3; b.add(sph(0.26, 12, 9), ['#a86848', DULL, CREAM, SAGE][i], [x + u, y + 0.4, z - u * 0.6 / w], null, [1, 1.1, 1]); b.add(cylG(0.13, 0.15, 0.14, 10), BARKD, [x + u, y + 0.72, z - u * 0.6 / w]); } };
  shelf(22, 2.2, 22, 4); shelf(18, 3.4, 21, 3);
  const nut = (x, y, z, s) => { b.add(new THREE.SphereGeometry(0.8, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), '#9c7446', [x, y + 0.8 * s, z], null, [s * 1.3, s, s], bark()); b.add(new THREE.CircleGeometry(0.78, 24).rotateX(-Math.PI / 2), '#e8d4a8', [x, y + 0.78 * s, z], null, [s * 1.3, 1, s]); };
  nut(22.8, -0.9, 30.2, 1.6); nut(18.5, -1.2, 23.6, 1.2);
  for (let i = 0; i < 3; i++) { b.add(sph(0.2, 10, 8), [VERM, OCHRE, SAGE][i], [22.3 + i * 0.5, 0.55, 30 + (i % 2) * 0.4]); }
  const candle = (x, y, z, h) => { b.add(cylG(0.26, 0.3, h, 12), CREAM, [x, y + h / 2, z]); b.add(sph(0.3, 10, 6), CREAM, [x + 0.1, y + h * 0.7, z + 0.2], null, [0.3, 1, 0.3]); b.add(cylG(0.45, 0.55, 0.2, 14), '#8a6a40', [x, y, z]); const fl = sprite(glowTex('255,214,140'), 4, { blending: THREE.AdditiveBlending, opacity: 0.55 }), core = sprite(glowTex('255,250,210'), 0.8, {}); fl.position.set(x, y + h + 0.3, z); core.position.copy(fl.position); core.scale.set(0.45, 0.8, 1); g.add(fl, core); anim.push((t) => { fl.scale.setScalar(3.8 + Math.sin(t * 9 + x) * 0.25); core.scale.y = 0.8 + Math.sin(t * 13 + x) * 0.08; }); };
  candle(24.4, -0.4, 23.6, 1.8); candle(17.2, -0.6, 29.6, 1.3); candle(15.2, -0.4, 23, 2);
  // 台所の土間。編んだ敷物と、奥をふさぐ根の壁
  for (const [x, z, rad, c] of [[24, 31, 2.6, '#3f6d80'], [17.5, 31.5, 2, '#a8503c'], [20.5, 21.5, 2.4, '#c49a4c'], [14, 22.5, 1.6, '#3f6d80']]) for (let i = 0; i < 4; i++) b.add(new THREE.CircleGeometry(rad * (1 - i * 0.23), 28).rotateX(-Math.PI / 2), i % 2 ? CREAM : c, [x, -0.98 + i * 0.015, z]);
  for (let i = 0; i < 22; i++) { const x = 11 + i * 0.85, h = 4.5 + r() * 3.5; b.add(limb([[x + r() - 0.5, -2.6, 18.6], [x + (r() - 0.5) * 2, h * 0.4, 18 + r()], [x + (r() - 0.5) * 2.5, h, 17]], 0.6, 0.12, 14, 6, 0.35), i % 3 ? '#6a4a44' : BARKD, [0, 0, 0], null, null, bark()); }
  // 大きな針と、くぐる糸
  b.add(cylG(0.02, 0.13, 6, 8), '#d8d4cc', [19.6, 1.4, 23.2], [0, 0, 0.35]); b.add(new THREE.TorusGeometry(0.22, 0.07, 6, 16), '#d8d4cc', [18.4, 4.35, 23.2], [0, 0, 0.35], [0.55, 1.4, 1]);
  b.add(limb([[18.4, 4.4, 23.2], [20, 3, 24], [21.5, 0.8, 23], [23, -0.6, 25], [21.6, -1, 31], [19, -0.8, 30.5]], 0.05, 0.05, 60, 5, 0), VERM);
  // 仕立て中の葉の服
  b.add(new THREE.ConeGeometry(0.6, 1.4, 12, 1, true), '#a9ae72', [20.6, 0.4, 30.6], null, null, leafM()); for (let i = 0; i < 9; i++) b.add(oakLeaf(0.55), i % 2 ? SAGE : OCHRE, [20.6 + Math.sin(i * 0.7) * 0.5, -0.1 + (i % 3) * 0.3, 30.6 + Math.cos(i * 0.7) * 0.5], [1.2, i * 0.7, 0], null, leafM());
  nut(25.2, -1.8, 30.4, 1); people([[25.2, -0.9, 30.4, { s: 1.3, hat: 2, coat: DULL }], [19.2, -0.9, 30.9, { s: 1.4, hat: 2, coat: '#a5764e' }], [21.4, -0.9, 22.9, { s: 1.25, wave: true, hat: 3, coat: SAGE }], [15.6, -1, 29.4, { s: 1.2 }]]);
  // ④ 手のひらを照らす月。持ち上げられている間だけ見せる
  const moon = [sprite(glowTex('255,244,200'), 9, { opacity: 0.7, fog: false }), sprite(canvasTex(128, (c) => { c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(64, 64, 58, 0, TAU); c.fill(); for (const [x, y, q] of [[44, 46, 17], [80, 74, 22], [52, 88, 11], [86, 40, 9]]) { c.fillStyle = 'rgba(176,150,100,.3)'; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); } c.beginPath(); c.arc(64, 64, 58, 0, TAU); c.strokeStyle = 'rgba(110,86,62,.7)'; c.lineWidth = 2.5; c.stroke(); }), 3.4, { fog: false })];
  for (const m of moon) { m.position.set(-18, 14.2, -12.5); g.add(m); }
  anim.push(() => { for (const m of moon) m.visible = (S.hand || 0) > 0.25 || (S.look || 0) > 0; });
  // ③ 地下の小川。葦と水紋、かわせみ
  for (let i = 0; i < 90; i++) { const z = 2 + r() * 30, side = r() < 0.5 ? -1 : 1, x = 1 + Math.sin(z * 0.3) * 1.5 + side * (4.3 + r() * 1.3); if (Math.abs(z - 16) < 2.4) continue; const h = 1.6 + r() * 2.6; b.add(limb([[x, -2.4, z], [x + (r() - 0.5) * 0.5, -2.4 + h * 0.6, z], [x + (r() - 0.5) * 1.6, -2.4 + h, z + r() - 0.5]], 0.07, 0.01, 8, 4, 0), i % 3 ? MOSS : OCHRE); if (i % 6 === 0) b.add(sph(0.12, 8, 6), '#7a5030', [x, -2.4 + h * 0.85, z], null, [1, 3, 1]); }
  const ripple = new THREE.MeshBasicMaterial({ color: '#d8eae0', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const rings = [...Array(70)].map(() => { const z = -1 + r() * 34; return [(r() - 0.5) * 7.4, z, 0.3 + r() * 0.75, r()]; });
  const im = new THREE.InstancedMesh(dash(), ripple, rings.length), d = new THREE.Object3D(); im.userData.fx = true; im.frustumCulled = false; g.add(im);
  anim.push((t) => { rings.forEach(([x, z, s, a], i) => { const zz = ((z + t * 0.45 + 3) % 34) - 2; d.position.set(1 + Math.sin(zz * 0.3) * 1.5 + x, -2.33, zz); d.rotation.set(0, -Math.PI / 4 + (a - 0.5) * 0.25, 0); d.scale.set(s * (0.55 + 0.45 * Math.sin(t * 0.9 + a * 20)), 1, s > 0.7 ? 1.3 : 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; });
  const bird = new THREE.Group(), k = new Bag();
  k.add(sph(0.6, 20, 14), '#3f86a4', [0, 0.6, 0], null, [0.9, 1.1, 1]); k.add(sph(0.45, 16, 12), '#d88a48', [0, 0.5, 0.28], null, [0.85, 1, 0.8]); k.add(sph(0.42, 18, 12), '#356f90', [0, 1.3, 0.15]); k.add(new THREE.ConeGeometry(0.11, 0.9, 8), '#3a2c24', [0.1, 1.27, 0.9], [Math.PI / 2, 0, -0.1]);
  for (const s of [-1, 1]) { k.add(sph(0.07, 8, 6), '#1c120c', [s * 0.24, 1.38, 0.46]); k.add(sph(0.02, 5, 4), '#ffffff', [s * 0.25, 1.4, 0.52]); k.add(sph(0.4, 12, 8), '#2f6480', [s * 0.45, 0.65, -0.1], [0.5, 0, 0], [0.35, 1, 1.2]); k.add(sph(0.13, 8, 6), CREAM, [s * 0.3, 1.15, 0.36], null, [1, 0.6, 0.5]); }
  k.add(cylG(0.02, 0.18, 0.8, 8), '#2f6480', [0, 0.2, -0.6], [-1.1, 0, 0]); k.into(bird); bird.position.set(-8.2, 1.4, 9.4); bird.rotation.y = 0.9; bird.scale.setScalar(1.2); g.add(bird);
  anim.push((t) => { bird.rotation.x = Math.max(0, Math.sin(t * 1.1) - 0.8) * 1.2; });
  b.add(limb([[-9.6, -2.4, 8], [-8.8, 0.2, 9], [-8.2, 1.3, 9.4], [-6.8, 1.6, 10]], 0.35, 0.12, 20, 7, 0.3), BARK, [0, 0, 0], null, null, bark());
  people([[6.8, 1.2, 13.9, { s: 1.25, wave: true }], [-5, 1.3, 18.2, { s: 1.25 }], [-12.6, 1.4, 15, { s: 1.2 }]]);
  for (const [x, y, z] of [[6.8, 1.2, 13.9], [-5, 1.3, 18.2], [-12.6, 1.4, 15]]) b.add(limb([[x, -2.4, z], [x + 0.3, y - 1.5, z], [x, y - 0.02, z]], 0.7, 0.55, 8, 10, 0.3), BARK, [0, 0, 0], null, null, bark());
  // 根の指。順に閉じて玉を送る
  const fingers = [[-12.9, 12.5, 1.9], [-14.4, 11.4, 0.9], [-15.1, 9.7, 0], [-15, 7.9, 0]].map(([x, z, a], i) => {
    const q = new THREE.Group(), fb = new Bag();
    for (const s of [-1, 1]) fb.add(limb([[s * 2.3, -3.6, 0], [s * 2.1, 0.2, 0.1], [s * 1.55, 1.25, 0], [s * 0.7, 1.55, -0.1]], 0.45, 0.07, 24, 8, 0.3), BARK, [0, 0, 0], null, null, bark());
    const halves = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.x = s * 2.1; const one = new Bag(); one.add(limb([[0, -3.6, 0], [0, 0.4, 0.1], [-s * 0.55, 1.35, 0], [-s * 1.45, 1.6, -0.1]], 0.42, 0.06, 24, 8, 0.3), '#9a7a56', [0, 0, 0], null, null, bark()); one.into(h); q.add(h); return h; });
    q.position.set(x, 2.3 - i * 0.1, z); q.rotation.y = a; g.add(q); return [halves, x, z];
  });
  anim.push((t, w) => { for (const [halves, x, z] of fingers) { const near = Math.hypot(w.ball.x - x, w.ball.z - z) < 2.2 && w.ball.y < 4 ? 1 : 0; halves.forEach((h, j) => { const s = j ? 1 : -1; h.rotation.z += (s * (near ? 0 : 0.5) - h.rotation.z) * 0.12; }); } });
  // ⑤ 嵐の枝。ふくろうの顔
  const owl = new THREE.Group(), o = new Bag();
  o.add(sph(1.5, 28, 20), '#a48a68', [0, -0.9, -0.3], null, [1.1, 1.25, 0.9], leafM()); o.add(sph(1.3, 24, 16), '#b09270', [0, 1, 0], null, [1.15, 1, 0.95]);
  for (const s of [-1, 1]) { o.add(sph(0.62, 20, 14), '#ecdfc2', [s * 0.52, 1.05, 0.98], null, [1, 1.08, 0.35]); o.add(sph(0.27, 16, 12), '#c88a2c', [s * 0.48, 1.08, 1.2], null, [1, 1, 0.5]); o.add(sph(0.16, 12, 10), '#24160c', [s * 0.48, 1.08, 1.31], null, [1, 1, 0.4]); o.add(sph(0.045, 6, 5), '#ffffff', [s * 0.48 + 0.07, 1.16, 1.39]); o.add(new THREE.ConeGeometry(0.28, 0.8, 8), '#8a7050', [s * 0.95, 2.15, 0], [0, 0, -s * 0.5]); }
  o.add(new THREE.ConeGeometry(0.16, 0.5, 8), '#7a5c34', [0, 0.72, 1.28], [Math.PI, 0, 0]);
  for (let i = 0; i < 30; i++) o.add(oakLeaf(0.4), i % 2 ? '#c8b08a' : '#8a7254', [((i % 6) - 2.5) * 0.42, -0.2 - Math.floor(i / 6) * 0.42, 1.0 - Math.abs((i % 6) - 2.5) * 0.12], [1.35, 0, 0], null, leafM());
  { const f = new Bag(), q = rng(41), Z = V3(0, 0, 1);
    const surf = (x, y) => { let u = x / 1.5, v = (y - 1) / 1.3; const d = Math.hypot(u, v); if (d > 0.97) { u *= 0.97 / d; v *= 0.97 / d; } const w = Math.sqrt(1 - u * u - v * v); return [V3(u * 1.5, 1 + v * 1.3, w * 1.235), V3(u / 1.5, v / 1.3, w / 1.235).normalize()]; };
    const feather = (x, y, dx, dy, len, wid, col, lift = 0.04) => {
      const [p, n] = surf(x, y), g = quill(len); g.scale(wid, 1, 1); g.rotateX(Math.PI / 2); g.rotateZ(Math.atan2(dx, -dy));
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Z, n)); p.addScaledVector(n, lift); f.add(g, col, [p.x, p.y, p.z], null, null, leafM(), 0.12);
    };
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) feather((i - (8 - row) / 2) * 0.24 + (q() - 0.5) * 0.08, 1.82 + row * 0.19, (q() - 0.5) * 0.3, -1, 0.34, 0.5, ['#8a6c4c', '#c4a880', '#a48660'][(i + row) % 3], 0.03 + row * 0.01);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.25 + (row % 2) * 0.12; feather(x, 0.48 - row * 0.2, x * 0.35, -1, 0.34, 0.45, ['#d8c29a', '#8e7050', '#b89870'][(i + row) % 3]); }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU, c = Math.cos(a), d = Math.sin(a), x = s * 0.52 + c * 0.76, y = 1.05 + d * 0.78;
        if (x * s < 0.08) continue;
        feather(x, y, c, d, 0.36, 0.32, i % 2 ? '#e8d8b4' : '#c2a276', 0.06);
        feather(s * 0.52 + c * 0.98, 1.05 + d * 0.98, -d, c, 0.27, 0.24, '#6a4c32', 0.08);
      }
      for (let i = 0; i < 6; i++) { const u = i / 5, g = quill(0.42 - u * 0.08); g.scale(0.36, 1, 1); g.rotateX(Math.PI / 2); g.rotateZ(Math.atan2(s, -0.25 - u * 0.5));
        f.add(g, i % 2 ? '#f2e6c8' : '#a8865c', [s * (0.2 + u * 0.82), 1.7 + u * 0.3, 1.25 - u * u * 0.5], null, null, leafM(), 0.1); }
      for (let i = 0; i < 4; i++) { const g = quill(0.62 + (i % 2) * 0.14); g.scale(0.22, 1, 1); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI - s * (0.5 + (i - 1.5) * 0.09));
        f.add(g, i % 2 ? '#d4bc90' : '#4e3824', [s * (0.98 + (i - 1.5) * 0.085), 2.24 + (i % 2) * 0.08, 0.27 - Math.abs(i - 1.5) * 0.04], null, null, leafM(), 0.1); }
    }
    f.into(owl, false); }
  o.into(owl); owl.position.set(-12.9, 15.2, -15.2); owl.rotation.y = Math.PI / 4; g.add(owl); S.owl = owl;
  { const W0 = ROADS().wing;
    for (let i = 0; i < W0.length - 1; i++) {
      const [x, y, z, w] = W0[i], [x1, y1, z1] = W0[i + 1], len = Math.hypot(x1 - x, z1 - z), nx = -(z1 - z) / len, nz = (x1 - x) / len;
      for (let k = 0, n = 0; k < len; k += 0.56, n++) for (const d of [-1, 1]) {
        const u = k / len, l = 2.1 + r() * 0.7, a = Math.atan2(nx * d, nz * d) - 0.68 * d, out = w + 0.55;
        const px = x + (x1 - x) * u + nx * d * out, py = y + (y1 - y) * u - 0.3 - (n % 3) * 0.04, pz = z + (z1 - z) * u + nz * d * out;
        b.add(quill(l), n % 2 ? '#d8c49c' : '#a88a62', [px, py, pz], [0, a + (r() - 0.5) * 0.18, 0], null, leafM(), 0.16);
        b.add(limb([[px - Math.sin(a) * l * 0.45, py + 0.02, pz - Math.cos(a) * l * 0.45], [px, py + 0.025, pz], [px + Math.sin(a) * l * 0.46, py + 0.02, pz + Math.cos(a) * l * 0.46]], 0.022, 0.004, 3, 3, 0), '#f0e4c4');
        b.add(quill(l * 0.3), '#5e432e', [px + Math.sin(a) * l * 0.34, py + 0.03, pz + Math.cos(a) * l * 0.34], [0, a, 0], [0.55, 1, 1], leafM(), 0.1);
      }
    }
  }
  anim.push((t) => { owl.rotation.z = Math.sin(t * 0.6) * 0.06; });
  people([[-10.4, 17, 1.2, { s: 1.2 }], [-4.4, 15.6, -8, { s: 1.25, wave: true }]]);
  for (const [x, y, z] of [[-10.4, 17, 1.2], [-4.4, 15.6, -8]]) b.add(limb([[x - 3, y - 2.5, z - 1], [x - 1, y - 0.6, z], [x + 0.6, y - 0.12, z]], 0.5, 0.2, 14, 8, 0.3), BARKD, [0, 0, 0], null, null, bark());
  // ⑥ こずえ。若葉の枝に小さな人たちが並んで見上げる
  const crowd = [];
  for (const [x0, y0, z0, x1, y1, z1, n] of [[-36, 21.6, -19, -28, 22.2, -29, 8], [-38, 25.2, -23, -30, 24.6, -31, 7], [-31, 23.8, -32, -22, 23, -29, 6], [-26, 19.6, -17.5, -33, 20.2, -17.5, 4]]) {
    b.add(limb([[x0 - 2, y0 - 0.9, z0], [x0, y0 - 0.22, z0], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.3, (z0 + z1) / 2], [x1, y1 - 0.22, z1], [x1 + 2, y1 - 1, z1 - 1]], 0.34, 0.14, 36, 8, 0.25), BARK, [0, 0, 0], null, null, bark());
    for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1), k = crowd.length; crowd.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 0.1 - Math.sin(u * Math.PI) * 0.1, z0 + (z1 - z0) * u, { type: (k * 3 + (k / 7 | 0)) % 7, s: 1.12 + r() * 0.4, yaw: Math.PI / 4 + (r() - 0.5) * 1.3 }]); }
    for (let i = 0; i < 46; i++) { const u = r(); b.add(oakLeaf(0.6 + r() * 0.6), i % 3 ? '#a9b670' : '#c8c480', [x0 + (x1 - x0) * u + (r() - 0.5) * 2, y0 + (y1 - y0) * u - 0.7 - r() * 0.8, z0 + (z1 - z0) * u - r() * 1.6], [r() - 0.5, r() * 6, r() - 0.5], null, leafM()); }
  }
  people(crowd);
  canopy(g);
  // かくれもの: 眠るやまね、どんぐりの中の手紙、かたつむり
  const extra = (x, y, z, f) => { const q = new THREE.Group(), e = new Bag(); f(e); e.into(q); q.position.set(x, y, z); g.add(q); return q; };
  const mouse = extra(12.8, 6.2, 17.2, (e) => { e.add(sph(0.5, 16, 12), '#c89660', [0, 0, 0], null, [1.2, 0.9, 1]); e.add(sph(0.3, 14, 10), '#d4a874', [0.5, 0.05, 0.25]); for (const s of [-1, 1]) e.add(sph(0.12, 8, 6), '#b07850', [0.55 + s * 0.16, 0.35, 0.22], null, [1, 1, 0.4]); e.add(new THREE.TorusGeometry(0.55, 0.11, 8, 24, 4), '#b88450', [-0.05, -0.2, 0.15], [Math.PI / 2, 0, 0]); e.add(new THREE.TorusGeometry(0.07, 0.014, 4, 10, Math.PI), INK, [0.62, 0.08, 0.53], [0, 0, Math.PI]); });
  anim.push((t) => { mouse.scale.setScalar(1 + Math.sin(t * 1.4) * 0.03); });
  b.add(limb([[9.6, -2.4, 16.6], [10.8, 4, 16.4], [12.2, 5.6, 17], [14, 5.6, 17.4]], 0.45, 0.14, 24, 8, 0.3), BARK, [0, 0, 0], null, null, bark());
  const snail = extra(-2, -1.9, 24, (e) => { e.add(limb([[-0.8, 0.1, 0], [0, 0.15, 0], [0.7, 0.4, 0], [0.85, 0.8, 0]], 0.14, 0.2, 14, 8, 0), '#d8c090'); for (let i = 0; i < 3; i++) e.add(new THREE.TorusGeometry(0.42 - i * 0.12, 0.19 - i * 0.03, 10, 24), i % 2 ? CREAM : '#a86c40', [-0.1, 0.55, 0.02 + i * 0.06]); for (const s of [-1, 1]) { e.add(cylG(0.02, 0.03, 0.4, 5), '#d8c090', [0.95, 1.1, s * 0.12], [0, 0, -0.3]); e.add(sph(0.06, 8, 6), INK, [1.01, 1.3, s * 0.12]); } });
  anim.push((t) => { snail.position.x = -2.6 + Math.sin(t * 0.08) * 1.5; });
  b.into(g);
  // 落ち葉の道の霧
  const fog = glowTex('240,232,210');
  for (let i = 0; i < 16; i++) { const q = sprite(fog, 7 + r() * 6, { opacity: 0.28 }), x = 24 + r() * 26, z = 20 + r() * 20; q.scale.y *= 0.3; q.position.set(x, -1.3 + r() * 0.7, z); g.add(q); anim.push((t) => { q.position.x = x + Math.sin(t * 0.2 + i) * 1.5; }); }
  // 雨
  const n = 700, seeds = [...Array(n)].map(() => [-20 + r() * 24, r() * 12, -18 + r() * 20]), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#34424e', transparent: true, opacity: 0.85 })); rain.userData.fx = true; rain.frustumCulled = false; g.add(rain); S.rain = rain;
  anim.push((t) => { if (!rain.visible) return; const p = rg.attributes.position; seeds.forEach(([x, y, z], i) => { const yy = 22 - ((y + t * 11) % 12), dx = x - (22 - yy) * 0.25; p.setXYZ(i * 2, dx, yy, z); p.setXYZ(i * 2 + 1, dx - 0.22, yy - 0.95, z); }); p.needsUpdate = true; });
}

export default {
  ground: -6, skirt: 0.3, thick: 0.22, trim: null, rail: { color: '#7a5a3c', roughness: 0.9 },
  floor: { main: ['#a9a870', '#a4a26a'] },
  dust: [-0.12, 0.3, '#fff2cc'],
  mat(name) {
    const look = { leaf: 'vein', crown: 'vein', bank: 'soft', feather: 'feather', wing: 'feather', finger: 'bark', branch: 'bark', kitchen: 'bark' }[name] || 'vein';
    return M(`road_${name}`, { map: T(look), side: THREE.DoubleSide });
  },
  side() { return new THREE.MeshStandardMaterial({ color: '#6a4c32', roughness: 1, side: THREE.DoubleSide, map: T('bark') }); },
  paint(s, u, v, p) {
    const n = noise(p[0] * 0.9, p[2] * 0.9), m = noise(p[0] * 0.33 + 4, p[2] * 0.33), e = Math.abs(v - 0.5) * 2;
    const pick = { leaf: ['#e6c57c', '#c89056'], kitchen: ['#c0986a', '#9a7650'], bank: ['#a8ac78', '#7c8c5c'], feather: ['#4a92b0', '#2e6486'], finger: ['#b08c62', '#8a6a48'], branch: ['#a88a68', '#7c6450'], wing: ['#cdb48c', '#9a805c'], crown: ['#c4cc74', '#9cae5c'] }[s.skin] || ['#c0b080', '#a09060'];
    const c = C(pick[0]).lerp(C(pick[1]), Math.min(1, Math.max(0, m * 1.6 - 0.3)));
    if (s.skin === 'wing') { const q = (u * 16 - Math.abs(Math.sin(v * Math.PI * 4)) * 0.6 + 8) % 1; if (q > 0.66) c.lerp(C('#5e4630'), 0.6); else if (q < 0.25) c.lerp(C('#efe2c2'), 0.5); }
    if (s.skin === 'feather') { if (e > 0.6) c.lerp(C('#d88a48'), 0.7); const q = (u * 26 + e * 3.2) % 1; if (e > 0.08) { if (q < 0.3) c.lerp(C('#10283c'), 0.55); else if (q > 0.8) c.lerp(C('#b4e0e0'), 0.45); } }
    if (e > 0.55 && e <= 0.82 && s.skin !== 'wing' && s.skin !== 'feather') c.lerp(C('#fff0c4'), 0.22);
    if (e > 0.82) c.lerp(C(INK), 0.68); else if (s.skin !== 'feather' && e < 0.07) c.lerp(C(INK), 0.25);
    return c.multiplyScalar(0.92 + n * 0.18);
  },
  rails(rails) {
    const g = new THREE.Group(), b = new Bag();
    for (const q of rails) {
      const [ux, , uz] = q.u, L = q.e[0], h = Math.min(q.e[1] * 2, 0.6), y0 = q.c[1] - q.e[1], y = y0 + h;
      b.add(limb([[q.c[0] - ux * L, y - 0.08, q.c[2] - uz * L], [q.c[0], y + 0.02, q.c[2]], [q.c[0] + ux * L, y - 0.08, q.c[2] + uz * L]], 0.13, 0.1, 10, 7, 0.3), BARK, [0, 0, 0], null, null, bark());
      for (const s of [-1, 0, 1]) b.add(cylG(0.07, 0.1, h, 6), BARKD, [q.c[0] + ux * L * s, y0 + h / 2, q.c[2] + uz * L * s]);
    }
    return b.into(g);
  },
  mover(m, kit) {
    const { anim } = kit, o = new THREE.Group(), b = new Bag(), follow = () => anim.push(() => o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z));
    const squash = (k = 0.25) => anim.push((t, w) => { const a = w.t - m.hit, q = m.hit && a < 0.6 ? Math.sin(a * 26) * Math.exp(-a * 7) * k : 0; o.scale.set(1 + q, 1 - q, 1 + q); });
    if (m.skin === 'mush') { mushroom(b, 0, 0, 0, m.tall * 1.1, VERM); b.into(o); follow(); squash(); return o; }
    if (m.skin === 'spool') {
      for (const y of [0.04, m.tall]) b.add(cylG(m.r * 1.15, m.r * 1.15, 0.12, 20), '#b08450', [0, y, 0], null, null, bark());
      b.add(cylG(m.r * 0.85, m.r * 0.85, m.tall - 0.1, 20), VERM, [0, m.tall / 2, 0]); for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(m.r * 0.86, 0.025, 4, 24), '#a03c28', [0, 0.12 + i * 0.08, 0], [Math.PI / 2 + 0.06, 0, 0]);
      b.into(o); follow(); squash(); return o;
    }
    if (m.skin === 'twig') { // しなる若枝の輪
      for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(m.r * (1 - i * 0.24), 0.07, 8, 32), i % 2 ? SAGE : BARK, [0, 0.03 + i * 0.012, 0], [Math.PI / 2, 0, 0], null, bark());
      for (let i = 0; i < 7; i++) b.add(oakLeaf(0.6), '#a9b670', [Math.cos(i * 0.9) * m.r * 1.15, 0.05, Math.sin(i * 0.9) * m.r * 1.15], [0, -i * 0.9 - Math.PI / 2, 0], null, leafM());
      b.into(o); o.position.set(m.x, m.y, m.z); squash(0.5); return o;
    }
    if (m.type !== 'tray') return null;
    const hw = m.hw, hd = m.hd;
    if (m.skin === 'walnut') {
      b.add(new THREE.SphereGeometry(1.3, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), '#a87c4a', [0, -0.03, 0], null, [1.05, 0.8, 1.05], bark());
      b.add(new THREE.CircleGeometry(1.33, 32).rotateX(-Math.PI / 2), '#ead4a4', [0, -0.02, 0]);
      b.add(new THREE.TorusGeometry(1.34, 0.11, 8, 40), '#7a5430', [0, -0.02, 0], [Math.PI / 2, 0, 0], null, bark());
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1]]) b.add(limb([[x * hw, 0, z * hd], [x * hw * 0.6, 2.4, z * hd * 0.6], [0, 4.2, 0]], 0.03, 0.03, 10, 4, 0), VERM);
      b.into(o);
      const top = new THREE.Mesh(tint(cylG(0.05, 0.05, 1, 6), VERM), soft()), sp = new THREE.Group(), k = new Bag();
      for (const s of [-0.5, 0.5]) k.add(cylG(0.8, 0.8, 0.16, 24), '#b08450', [s, 0, 0], [0, 0, Math.PI / 2], null, bark());
      k.add(cylG(0.55, 0.55, 0.9, 20), VERM, [0, 0, 0], [0, 0, Math.PI / 2]); k.add(limb([[-3, 0.5, -1], [0, 0, 0], [3, 0.6, 1]], 0.16, 0.14, 14, 7, 0.3), BARKD, [0, 0, 0], null, null, bark()); k.into(sp);
      sp.scale.setScalar(0.62); kit.base.add(top, sp);
      anim.push((t, w) => { const y = 9.6; sp.visible = top.visible = Math.hypot(w.ball.x - 13, w.ball.z - 22) < 8 && w.ball.y < 6; top.position.set(m.px, (m.py + 4.2 + y) / 2, m.pz); top.scale.y = y - m.py - 4.2; sp.position.set(m.px, y + 0.4, m.pz); sp.rotation.x = m.pz * 1.4; });
      follow(); o.position.set(m.px, m.py, m.pz); return o;
    }
    if (m.skin === 'boat') {
      const g = new THREE.SphereGeometry(1, 36, 14, 0, TAU, Math.PI / 2, Math.PI / 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), end = Math.abs(x) ** 5; p.setXYZ(i, x * 2, y * 0.55 + end * 0.75, z * 1.25 * (1 - end * 0.7)); }
      g.computeVertexNormals(); b.add(g, '#a9ae66', [0, -0.03, 0], null, null, leafM());
      b.add(new THREE.PlaneGeometry(hw * 2, hd * 2).rotateX(-Math.PI / 2), '#c4bc74', [0, -0.015, 0], null, null, leafM());
      for (const s of [-1, 1]) b.add(limb([[-2, 0.72, 0], [-0.9, 0.06, s * 1.12], [0.9, 0.06, s * 1.12], [2, 0.72, 0]], 0.07, 0.07, 32, 6, 0.1), '#6f7f4c');
      b.add(limb([[2, 0.7, 0], [2.3, 1.3, 0.1], [2.0, 1.7, 0.2]], 0.1, 0.02, 10, 6, 0), BARK);
      b.into(o); follow(); o.position.set(m.px, m.py, m.pz); return o;
    }
    // 根の手のひら。開いた側は低く、閉じた側は指が高く反る
    const palm = (x, z, h) => b.add(limb([[x * 0.2, -0.75, z * 0.2], [x * 0.9, -0.45, z * 0.9], [x * 1.25, 0.05, z * 1.25], [x * 1.22, h, z * 1.22]], 0.36, 0.06, 20, 8, 0.3), '#b89268', [0, 0, 0], null, null, bark());
    for (const k of [-0.7, 0, 0.7]) { palm(-hw, hd * k, 1.7 - Math.abs(k) * 0.4); palm(hw * k, -hd, 1.7 - Math.abs(k) * 0.4); }
    for (const k of [-0.95, 0.95]) { palm(hw, hd * k, 0.55); palm(hw * k, hd, 0.55); }
    b.add(cylG(hw * 1.3, hw * 0.7, 0.55, 24), '#a8845c', [0, -0.3, 0], null, null, bark()); b.add(new THREE.CircleGeometry(hw * 1.28, 32).rotateX(-Math.PI / 2), '#cfae80', [0, -0.015, 0], null, null, bark());
    for (let i = 1; i < 4; i++) b.add(new THREE.TorusGeometry(i * 0.33, 0.018, 4, 28, 4.6), BARKD, [0.1, -0.005, -0.1], [Math.PI / 2, 0, i * 2]);
    b.into(o);
    const arm = [...Array(16)].map((_, i) => { const q = new THREE.Mesh(tint(cylG(0.5, 0.62, 1, 10, true), BARK, 0.25, 3), bark()); q.castShadow = true; kit.base.add(q); return q; });
    const from = V3(-17.2, -1, 2.6), up = V3(0, 1, 0), a = V3(0, 0, 0), c = V3(0, 0, 0), mid = V3(0, 0, 0), end = V3(0, 0, 0);
    const at = (u, v) => v.copy(from).multiplyScalar((1 - u) ** 2).addScaledVector(mid, 2 * u * (1 - u)).addScaledVector(end, u * u);
    anim.push(() => {
      end.set(m.px, m.py - 0.55, m.pz); mid.set(-19, m.py * 0.45, (m.pz + from.z) / 2 + 1.5);
      arm.forEach((q, i) => { at(i / 16, a); at((i + 1) / 16, c); q.position.copy(a).add(c).multiplyScalar(0.5); c.sub(a); q.scale.set(1.3 - i * 0.04, c.length() * 1.12, 1.3 - i * 0.04); q.quaternion.setFromUnitVectors(up, c.normalize()); });
    });
    follow(); o.position.set(m.px, m.py, m.pz); return o;
  },
  float(f, kit) {
    const o = new THREE.Group(), r = rng(9), cx = f.x + f.w / 2, cz = f.z + f.d / 2;
    const seed = (s) => { const b = new Bag(); b.add(sph(0.06, 6, 5), BARK, [0, 0, 0], null, [1, 2, 1]); b.add(cylG(0.008, 0.008, 0.5, 4), CREAM, [0, 0.3, 0]); for (let i = 0; i < 11; i++) { const a = i * TAU / 11; b.add(cylG(0.006, 0.006, 0.42, 3), '#fffaf0', [Math.cos(a) * 0.18, 0.62, Math.sin(a) * 0.18], [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15]); b.add(sph(0.025, 4, 3), '#fffaf0', [Math.cos(a) * 0.37, 0.71, Math.sin(a) * 0.37]); } const q = b.into(new THREE.Group(), false); q.scale.setScalar(s); return q; };
    const drift = [...Array(26)].map(() => { const q = seed(0.5 + r() * 0.5), p = [cx + (r() - 0.5) * 4, r() * 9, cz + (r() - 0.5) * 4]; o.add(q); return [q, p]; });
    const chute = seed(2.6); chute.visible = false; o.add(chute);
    kit.anim.push((t, w) => {
      for (const [q, p] of drift) { q.position.set(p[0] + Math.sin(t + p[1]) * 0.3, f.y1 + ((p[1] + t * 0.9) % 9), p[2]); q.rotation.z = Math.sin(t * 1.3 + p[1]) * 0.25; }
      const b = w.ball, on = w.floating && b.y > f.y1 && Math.abs(b.x - cx) < f.w / 2 && Math.abs(b.z - cz) < f.d / 2;
      chute.visible = !!on; if (on) chute.position.set(b.x, b.y + 0.35, b.z);
    });
    return o;
  },
  check(c, i, kit) {
    const o = new THREE.Group(), x = c.x + 0.25, z = c.z + 0.2, q = person(i * 13 + 2, { s: 0.95 }), b = new Bag();
    q.position.set(x, c.h, z); o.add(q);
    b.add(cylG(0.025, 0.035, 1.35, 6), BARKD, [x + 0.42, c.h + 0.66, z + 0.05]); b.into(o);
    const lamp = new THREE.Mesh(sph(0.17, 14, 10), new THREE.MeshStandardMaterial({ color: '#d8c49a', emissive: C('#ffb454'), emissiveIntensity: 0 })); lamp.position.set(x + 0.42, c.h + 1.45, z + 0.05); o.add(lamp);
    const halo = sprite(glowTex('255,200,120'), 1.8, { blending: THREE.AdditiveBlending, opacity: 0 }); halo.position.copy(lamp.position); o.add(halo);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; lamp.material.emissiveIntensity = on ? 1.6 : 0.05; halo.material.opacity = on ? 0.7 + Math.sin(t * 3 + i) * 0.1 : 0; });
    return o;
  },
  goal(G, kit) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, b = new Bag();
    const lg = oakLeaf(4.6), p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.15); lg.computeVertexNormals();
    b.add(lg, '#c8d478', [cx, G.h + 0.015, cz], [0, Math.PI / 4, 0], null, leafM(), 0.08);
    b.add(limb([[-1.7, 0.03, -1.7], [0, 0.035, 0], [1.6, 0.03, 1.6]], 0.02, 0.09, 16, 5, 0), '#8a9a48', [cx, G.h, cz]);
    b.add(limb([[cx - 6, G.h - 2.4, cz - 3], [cx - 2.6, G.h - 0.7, cz - 2], [cx - 1.6, G.h - 0.1, cz - 1.6]], 0.4, 0.1, 20, 8, 0.25), BARK, [0, 0, 0], null, null, bark());
    for (const [dx, dz, s, rz, col] of [[-2.2, -0.6, 3.2, -0.5, '#d4e07c'], [-0.6, -2.2, 3.4, 0.45, '#c0d468'], [-2.1, -2.1, 4, 0, '#e2e890']]) {
      const q = roundLeaf(s); q.rotateX(Math.PI / 2); q.rotateZ(rz); q.translate(0, s * 0.48, 0); b.add(q, col, [cx + dx, G.h - 0.1, cz + dz], [0, Math.PI / 4, 0], null, leafM(), 0.06);
    }
    b.into(o);
    const dew = [[-2.6, 2.6, -0.4], [0.3, 2.4, -2.8], [-2.8, 3.8, -2.6]].map(([x, y, z]) => { const q = sprite(glowTex('255,255,246'), 0.5, {}); q.position.set(cx + x, G.h + y, cz + z); o.add(q); return q; });
    const ray = canvasTex(128, (c) => { const k = c.createLinearGradient(0, 0, 128, 0); k.addColorStop(0, '#000'); k.addColorStop(0.5, '#fff'); k.addColorStop(1, '#000'); c.fillStyle = k; c.fillRect(0, 0, 128, 128); const v = c.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, '#000'); v.addColorStop(0.75, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, 128, 128); });
    const rays = [...Array(5)].map((_, i) => { const m = new THREE.MeshBasicMaterial({ map: ray, color: '#ffd990', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), q = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + i * 0.22, 18), m); q.geometry.translate(0, 9, 0); q.position.set(cx - 2.2, G.h + 0.2, cz - 2.2); q.rotation.set(0, Math.PI / 4, -0.9 + i * 0.3, 'YXZ'); q.userData.fx = true; o.add(q); return m; });
    const sun = sprite(glowTex('255,226,170'), 11, { opacity: 0 }); sun.position.set(cx - 6, G.h + 3.5, cz - 6); o.add(sun);
    kit.anim.push((t, w) => { const k = w.done ? Math.min(1, S.done / 2) : 0; rays.forEach((m, i) => (m.opacity = k * (0.22 + Math.sin(t * 0.8 + i * 2) * 0.05))); sun.material.opacity = 0.25 + k * 0.3; dew.forEach((q, i) => q.scale.setScalar(0.45 + Math.max(0, Math.sin(t * 2 + i * 2.1)) * 0.3)); });
    return o;
  },
  build(kit) {
    const g = kit.group, anim = kit.anim;
    groundAndForest(g); roadRoots(g); oak(g, anim); scenery(g, anim);
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(128, (c) => { const k = c.createRadialGradient(64, 64, 8, 64, 64, 62); k.addColorStop(0, 'rgba(40,22,10,.85)'); k.addColorStop(0.5, 'rgba(40,22,10,.6)'); k.addColorStop(1, 'rgba(40,22,10,0)'); c.fillStyle = k; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }));
    ring.userData.fx = true; g.add(ring);
    anim.push((t, w) => { ring.visible = !!w.ball.ground; ring.position.set(w.ball.x + 0.05, w.ball.y - 0.265, w.ball.z + 0.05); });
  },
  mood(t, w, env) {
    const { sun, fill, camera, ball, haze, scene, dt = 0.016 } = env, b = w.ball;
    const cut = S.t === undefined || t < S.t || t - S.t > 0.5 || w.t < 0.2; S.t = t;
    const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
    const z = w.done ? 5 : zoneOf(b), Z = ZONES[z], k = ease(1.4), tmp = S.tmp ||= new THREE.Color();
    const col = (name) => (S['c' + name] ||= C(Z[name])).lerp(tmp.set(Z[name]), k);
    scene.background = col('back'); haze.color.copy(col('haze')); haze.near = 5; haze.far = 30;
    sun.color.copy(col('sun')); S.p = (S.p ?? Z.p) + (Z.p - (S.p ?? Z.p)) * k; sun.intensity = S.p;
    fill.color.copy(col('sky')); fill.groundColor.copy(col('gnd')); fill.intensity = 1.05;
    if (S.rain) S.rain.visible = z === 4;
    if (S.canopy) for (const q of S.canopy) q.visible = z === 5;
    // 顔は近づくと目をひらく
    const look = b.x < -8 && b.z < 12 ? 1 : 0; S.open += (look - S.open) * ease(look ? 0.9 : 0.5);
    S.done = w.done ? Math.min(8, (S.done || 0) + dt) : 0;
    if (!camera) return;
    const P = ball?.parent; if (!P) return;
    // 手のひらでは木の顔を見上げ、締めではこずえを見上げる
    const hand = b.x < -10.5 && b.z < 7.5 && b.z > -0.8 && b.y > 2.8 && b.y < 17 ? Math.sin(Math.min(1, (b.y - 2.8) / 13) * Math.PI) ** 0.5 : 0;
    S.hand = (S.hand || 0) + (hand - (S.hand || 0)) * ease(1.6);
    const e0 = Math.min(1, S.done / 2.6), e = e0 * e0 * (3 - 2 * e0), h = S.hand;
    const base = 25 * Math.max(1, Math.min(1.45, 0.95 / camera.aspect));
    const elev = 0.78 + (0.3 - 0.78) * h + (-0.06 - 0.78) * e;
    P.updateWorldMatrix(true, false);
    const at = P.localToWorld(V3(b.x, b.y, b.z));
    const aim = at.clone().multiplyScalar(1);
    if (h > 0.001) aim.lerp(P.localToWorld(V3(-17, 10.5, 0.4)), h * 0.62);
    aim.lerp(P.localToWorld(V3(-30.5, 23.6, -24)), e * 0.85);
    const d = base * (1 + h * 0.12 - e * 0.22);
    camera.position.set(1, elev, 1).setLength(d).add(aim); camera.lookAt(aim);
    camera.far = d + 140; camera.updateProjectionMatrix();
  },
  post: {
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px;varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float l(vec2 q){return dot(texture2D(tDiffuse,q).rgb,vec3(.3,.59,.11));}
      void main(){
        vec2 q=v/px,w=vec2(n(q/23.)-.5,n(q/23.+7.)-.5)*px*2.6;vec2 u=v+w;
        vec3 c=texture2D(tDiffuse,u).rgb;
        float s=.7+1.7*smoothstep(.2,.8,n(q/31.+11.));
        float gx=l(u+px*vec2(s,-s))+2.*l(u+px*vec2(s,0))+l(u+px*vec2(s,s))-l(u+px*vec2(-s,-s))-2.*l(u+px*vec2(-s,0))-l(u+px*vec2(-s,s));
        float gy=l(u+px*vec2(-s,s))+2.*l(u+px*vec2(0,s))+l(u+px*vec2(s,s))-l(u+px*vec2(-s,-s))-2.*l(u+px*vec2(0,-s))-l(u+px*vec2(s,-s));
        float lum=dot(c,vec3(.3,.59,.11));
        float e=smoothstep(.2,.7,length(vec2(gx,gy)))*(.55+.45*n(q/9.));
        c=mix(vec3(lum),c,.88);
        c*=.9+.2*n(q/90.)*n(q/37.+3.)+.05;
        c=mix(c,c*vec3(.3,.2,.13),e*.85);
        c=1.-(1.-c)*.92;c=mix(c,vec3(.94,.9,.8),.03);c=clamp((c-.47)*1.09+.485,0.,1.);
        float g=n(q/2.2)*.6+n(q/5.)*.4;c*=.93+.13*g;
        // 絵の具の塗り残し: ぎざぎざの縁の内側に、顔料がたまる。外は紙としみ
        vec2 d=min(v,1.-v)/px;float in_=min(d.x,d.y)+(n(q/55.)-.5)*28.+(n(q/17.+5.)-.5)*9.-16.;
        c*=1.-.22*smoothstep(10.,1.,in_)*step(0.,in_);
        vec3 sheet=vec3(.92,.87,.74)*(.93+.13*g)*(1.-.16*smoothstep(.58,.8,n(q/27.+19.)));
        c=mix(c,sheet,smoothstep(2.,-2.5,in_)*.96);
        gl_FragColor=vec4(c,1.);
      }`,
  },
};
