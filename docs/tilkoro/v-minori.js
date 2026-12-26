// 果物と花と枝でできた四人の横顔と、宴の食卓。顔は U（向いている側）と V（頭の上）の平面に起こす。
import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const def = () => globalThis.KatamukiStages.find((s) => s.id === 'minori');
const Q = Math.SQRT1_2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (q) => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- 絵の具の手ざわり ----
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
// 白地に油の筆あと。色は材質と頂点色で乗せる
function daubs(key, o) {
  return once('t' + key, () => canvasTex(o.size || 256, (g, s) => {
    const r = rng(key.length * 97 + key.charCodeAt(0));
    g.fillStyle = o.base; g.fillRect(0, 0, s, s);
    const wrap = (x, y, f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) f(x + dx, y + dy); };
    for (let i = 0; i < (o.n || 700); i++) {
      const x = r() * s, y = r() * s, col = o.cols[Math.floor(r() * o.cols.length)], w = o.w * (0.5 + r()), l = o.l * (0.5 + r()), a = o.dir === undefined ? r() * 7 : o.dir + (r() - 0.5) * (o.spread ?? 0.4);
      g.globalAlpha = o.a ?? 0.35; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
      wrap(x, y, (px, py) => { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l / 2 + 2, py + Math.sin(a) * l / 2 - 2, px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); });
    }
    for (let i = 0; i < (o.dots || 0); i++) { g.globalAlpha = 0.5; g.fillStyle = o.dot; g.beginPath(); g.arc(r() * s, r() * s, 0.6 + r() * (o.dr || 1.6), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }));
}
const skinTex = () => daubs('skin', { base: '#d9d4cc', cols: ['#ffffff', '#bfb6a8', '#f2e6d0', '#a89a88'], w: 5, l: 20, a: 0.4, dots: 500, dot: '#8c7a66' });
const roadTex = () => daubs('road', { base: '#cfc8bc', cols: ['#ffffff', '#a2968a', '#efe2cc', '#8a7a6c'], w: 9, l: 34, dir: 0.5, spread: 1.4, a: 0.42, n: 900, size: 512, dots: 900, dot: '#fff6e0' });
const barkTex = () => daubs('bark', { base: '#8a8078', cols: ['#2e241c', '#c9bfb0', '#54453a'], w: 4, l: 46, dir: 1.57, spread: 0.25, a: 0.55, n: 600 });
const grainTex = () => daubs('wood', { base: '#9a6a3c', cols: ['#4a2c14', '#c89458', '#6e431f'], w: 5, l: 70, dir: 0, spread: 0.12, a: 0.55, n: 500 });

// 縁がほんのり光る材質。葡萄の透けた光と桃の産毛
function glow(mat, color, power, k) {
  const c = lin(color);
  mat.onBeforeCompile = (s) => {
    s.uniforms.rimC = { value: c }; s.uniforms.rimP = { value: power }; s.uniforms.rimK = { value: k };
    s.fragmentShader = 'uniform vec3 rimC;uniform float rimP,rimK;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=rimC*diffuseColor.rgb*rimK*pow(1.-abs(dot(normal,normalize(vViewPosition))),rimP);');
  };
  mat.customProgramCacheKey = () => 'rim' + color + power + k;
  return mat;
}
const std = (o) => new THREE.MeshStandardMaterial(o);
const phy = (o) => new THREE.MeshPhysicalMaterial(o);
const MATS = {
  fruit: () => std({ map: skinTex(), roughness: 0.46 }),
  peach: () => glow(std({ map: skinTex(), roughness: 0.8 }), '#ffd9c0', 2.2, 1.1),
  cherry: () => glow(phy({ roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04 }), '#ff5040', 3, 0.9),
  grape: () => glow(phy({ map: skinTex(), roughness: 0.2, clearcoat: 1, emissive: lin('#14020c') }), '#e8a0ff', 1.6, 2.4),
  petal: () => std({ map: skinTex(), roughness: 0.75, side: THREE.DoubleSide, emissive: lin('#3a1812') }),
  leaf: () => std({ map: skinTex(), roughness: 0.6, side: THREE.DoubleSide }),
  bark: () => std({ map: barkTex(), bumpMap: barkTex(), bumpScale: 4, roughness: 0.82, color: new THREE.Color(1.75, 1.72, 1.7) }),
  wheat: () => std({ map: skinTex(), roughness: 0.55, emissive: lin('#2a1a02') }),
  eye: () => phy({ color: '#140a06', roughness: 0.04, clearcoat: 1 }),
  pale: () => std({ color: '#f4ead6', roughness: 0.35, emissive: lin('#2a2418') }),
  gold: () => std({ color: '#d9a94a', metalness: 1, roughness: 0.28 }),
};
const M = (k) => once('m' + k, MATS[k]);

// ---- 形（半径 1 に揃える） ----
function paintVerts(g, f) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { f(col, p.getX(i), p.getY(i), p.getZ(i)); c.set([col.r, col.g, col.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const white = (g) => paintVerts(g, (c) => c.setRGB(1, 1, 1));
const shadeY = (g, lo = 0.55) => paintVerts(g, (c, x, y) => c.setScalar(lo + (1 - lo) * clamp(y * 0.7 + 0.6, 0, 1)));
function bent(g, f) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); } g.computeVertexNormals(); return g; }
function petalRing(n, len, wide, lift, y, tip = 0.82) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(1, 1, 2, 2).rotateX(-Math.PI / 2), a = i / n * Math.PI * 2;
    bent(g, (x, _, z) => { const t = z + 0.5, w = wide * Math.sin(Math.PI * clamp(t * tip + 0.12, 0, 1)); return [x * w, y + lift * t * t + x * x * 0.3, 0.1 + t * len]; });
    g.rotateY(a); list.push(g);
  }
  return mergeGeometries(list);
}
const GEO = {
  ball: (hi) => shadeY(new THREE.SphereGeometry(1, hi ? 11 : 8, hi ? 7 : 6), 0.6),
  apple: (hi) => bent(shadeY(new THREE.SphereGeometry(1, hi ? 10 : 8, hi ? 7 : 6)), (x, y, z) => { const d = Math.exp(-(x * x + z * z) * 7) * Math.sign(y) * 0.26; return [x * (1 + 0.04 * y), (y - d) * 0.94, z]; }),
  peach: () => bent(paintVerts(new THREE.SphereGeometry(1, 30, 20), (c, x, y, z) => { const k = clamp(0.5 + x * 0.55 + z * 0.35 + 0.15 * Math.sin(x * 5 + z * 7), 0, 1); c.set('#ffc25a').lerp(new THREE.Color('#d93a3a'), k); }), (x, y, z) => { const s = 1 - 0.1 * Math.exp(-((x + 0.15) ** 2) * 60) * (y > 0 ? 1 : 0.3); return [x * s, y * s, z * s]; }),
  pear: (hi) => shadeY(new THREE.LatheGeometry([[0, -1], [0.55, -0.93], [0.86, -0.62], [0.9, -0.2], [0.7, 0.18], [0.47, 0.5], [0.42, 0.8], [0.25, 1], [0, 1.03]].map((p) => new THREE.Vector2(p[0], p[1])), hi ? 11 : 8)),
  gourd: (hi) => bent(shadeY(new THREE.SphereGeometry(1, hi ? 24 : 12, hi ? 12 : 7)), (x, y, z) => { const k = 1 + 0.11 * Math.abs(Math.sin(Math.atan2(z, x) * 5)); return [x * k, y * 0.72, z * k]; }),
  grape: (hi) => white(new THREE.SphereGeometry(1, hi ? 8 : 7, hi ? 6 : 5)),
  // 花びらが巻いた丸い薔薇。段の渦を色と凹凸で出す
  rose: (hi) => {
    const g = new THREE.SphereGeometry(1, hi ? 13 : 10, hi ? 8 : 6, 0, Math.PI * 2, 0, Math.PI * 0.62), p = g.attributes.position;
    const step = (x, y, z) => { const t = Math.acos(clamp(y, -1, 1)) / 1.95, a = Math.atan2(z, x) / (Math.PI * 2); return ((t * 3.2 - a * (1 + Math.floor(t * 3.2) % 2 * 2)) % 1 + 1) % 1; };
    paintVerts(g, (c, x, y, z) => c.setScalar(0.62 + 0.62 * step(x, y, z)));
    return bent(g, (x, y, z) => { const k = 0.9 + 0.22 * step(x, y, z); return [x * k, y * k * 0.85, z * k]; });
  },
  blossom: (hi) => mergeGeometries([paintVerts(petalRing(5, 0.95, 0.85, 0.22, 0), (c, x, y, z) => c.setScalar(0.65 + 0.35 * clamp(Math.hypot(x, z), 0, 1))), paintVerts(new THREE.SphereGeometry(0.24, 7, 5).translate(0, 0.08, 0), (c) => c.setRGB(1, 0.62, 0.05))]),
  leaf: () => shadeY(bent(new THREE.PlaneGeometry(2, 2, 3, 4).rotateX(-Math.PI / 2), (x, _, z) => { const w = 0.55 * Math.pow(Math.max(0, 1 - z * z), 0.75); return [x * w, 0.28 * Math.abs(x) - 0.22 * z * z + 0.08, z]; }), 0.8),
  grain: () => white(new THREE.SphereGeometry(1, 7, 5).scale(0.34, 0.34, 1)),
  lump: () => shadeY(bent(new THREE.IcosahedronGeometry(1, 1), (x, y, z) => { const k = 1 + 0.22 * Math.sin(x * 7 + y * 3) * Math.sin(z * 5 - y * 4); return [x * k, y * k * 0.8, z * k]; }), 0.5),
  cap: (hi) => paintVerts(new THREE.LatheGeometry([[0, 0.55], [0.45, 0.5], [0.8, 0.32], [1, 0.02], [0.92, -0.06], [0.4, 0.04], [0, 0.04]].map((p) => new THREE.Vector2(p[0], p[1])).reverse(), hi ? 13 : 9), (c, x, y) => c.setScalar(y > 0.03 ? 0.75 + y * 0.45 : 1.5)),
};
const G = (k, hi = true) => once('g' + k + hi, () => GEO[k](hi));

// ---- 横顔の割りつけ ----
const OUTLINE = [[-2.5, -9.8], [2.6, -9.8], [2.3, -8], [3.8, -6.9], [3.0, -5.5], [4.3, -4.5], [3.4, -3.65], [4.5, -2.8], [3.5, -2.0], [4.4, -1.4], [7.9, -0.1], [7.4, 1.4], [5.2, 2.5], [3.8, 3.7], [4.2, 5.2], [3.5, 7.4], [1.5, 9.2], [-1.5, 10], [-4.5, 8.8], [-6.4, 6], [-6.8, 2.5], [-5.9, -0.5], [-4.1, -3], [-3.7, -6], [-4.6, -8], [-6.8, -9.8]];
const inside = (u, v) => { let q = false; for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) { const a = OUTLINE[i], b = OUTLINE[j]; if (a[1] > v !== b[1] > v && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) q = !q; } return q; };
const segD = (u, v, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [Math.hypot(u - a[0] - dx * t, v - a[1] - dy * t), t]; };
const edgeD = (u, v) => { let d = 9; OUTLINE.forEach((p, i) => { d = Math.min(d, segD(u, v, p, OUTLINE[(i + 1) % OUTLINE.length])[0]); }); return d; };
const EYES = [[1.7, 4.0], [2.6, 3.5], [2.2, 2.7], [2.3, 2.5]];
const NOSE = [[2.9, 2.2], [7.0, 0.4]];
const LIPS = [[3.55, -2.95, 1.25, 0.55], [3.2, -4.4, 1.2, 0.6]];
const CHEEK = [0.9, -1.2], EAR = [-2.3, -0.3];
function region(u, v, k) {
  if (Math.hypot(u - EYES[k][0], v - EYES[k][1]) < 1.05) return 'eye';
  const [nd, nt] = segD(u, v, NOSE[0], NOSE[1]); if (nd < 0.55 + nt * 0.55) return 'nose';
  if (LIPS.some((l) => ((u - l[0]) / l[2]) ** 2 + ((v - l[1]) / l[3]) ** 2 < 1)) return 'lip';
  if (Math.hypot(u - EYES[k][0] - 0.2, (v - EYES[k][1] - 1.35) * 2.6) < 1.9) return 'brow';
  if (Math.hypot(u - EAR[0], (v - EAR[1]) * 0.75) < 1.35) return 'ear';
  if (Math.hypot(u - CHEEK[0], v - CHEEK[1]) < 2.1) return 'cheek';
  if (v < -7.3) return 'collar';
  if (v > 5.6 || (u < -3.6 && v > -2.6) || (u < -1.6 && v > 3.8)) return 'hair';
  return 'skin';
}
// 季節ごとの色（肌・頬・唇・鼻・髪・眉・襟・耳・まぶた）と、肌と髪を埋める実
const HEADS = [
  { skin: ['#f6b49c', '#fbd0ae', '#f29a96', '#ffdcc0'], cheek: ['#ee5a70', '#f47c88'], lip: ['#c80f2c', '#a50a28'], nose: ['#f8e6d6'], hair: ['#f7b8c8', '#fdf1ea', '#e9688c', '#fff0b8', '#b7a5e0'], brow: ['#5f8a3a'], collar: ['#4f7c34', '#7da544', '#2f5a2c'], ear: ['#f2a6b4'], lid: '#eaa79c', base: '#7a4438',
    fill: { skin: ['rose', 0.62, 'petal'], hair: ['blossom', 0.66, 'petal'], collar: ['leaf', 1.0, 'leaf'], cheek: ['rose', 0.7, 'petal'], ear: ['rose', 0.62, 'petal'] } },
  { skin: ['#f0a640', '#e8c254', '#e06a34', '#f3b26a', '#d8b44a'], cheek: ['#d8402c', '#e8602c'], lip: ['#c01620', '#8f0d1c'], nose: ['#6d9a34'], hair: ['#e8b54a', '#d99a30', '#f2cf70', '#b97a26'], brow: ['#f0c45a'], collar: ['#caa055', '#a8803a', '#dfc078'], ear: ['#8d2f56'], lid: '#d98a44', base: '#6e3c14',
    fill: { skin: ['apple', 0.55, 'fruit'], hair: ['grain', 0.75, 'wheat'], collar: ['grain', 0.8, 'wheat'], cheek: ['apple', 0.6, 'peach'], ear: ['apple', 0.6, 'fruit'] } },
  { skin: ['#f0c04c', '#d8782c', '#d0cc58', '#c04c30', '#f0a840'], cheek: ['#b02a1e', '#c8481e'], lip: ['#8c0820', '#b4142c'], nose: ['#cdae3a'], hair: ['#5a1a58', '#7a2a70', '#3a1248', '#8c9a3c', '#642060'], brow: ['#8a5a1c'], collar: ['#8a4a20'], ear: ['#d9b48a'], lid: '#b86a2a', base: '#4a220c',
    fill: { skin: ['pear', 0.6, 'fruit'], hair: ['grape', 0.36, 'grape'], collar: ['leaf', 0.9, 'leaf'], cheek: ['apple', 0.62, 'peach'], ear: ['cap', 0.7, 'fruit'] } },
  { skin: ['#cbb8a6', '#e2d6c6', '#b39a86', '#efe8de', '#c2ab94'], cheek: ['#c89a86', '#d8b09a'], lip: ['#b8604c', '#d08a6c'], nose: ['#c4aa92'], hair: ['#9a8a7c', '#c8c0b8', '#e8eef4', '#786658'], brow: ['#ffffff'], collar: ['#8a7260', '#a89078'], ear: ['#f0dcc0'], lid: '#b8a294', base: '#6a5a4e',
    fill: { skin: ['lump', 0.56, 'bark'], hair: ['leaf', 0.5, 'leaf'], collar: ['lump', 0.8, 'bark'], cheek: ['lump', 0.7, 'bark'], ear: ['cap', 0.7, 'bark'] } },
];
const colorAt = (k, u, v) => {
  const reg = region(u, v, k), H = HEADS[k];
  const list = H[reg === 'eye' ? 'skin' : reg] || H.skin;
  const n = Math.abs(Math.sin(Math.floor(u * 1.9 + Math.sin(v * 2.3)) * 12.9898 + Math.floor(v * 1.9 + Math.sin(u * 2.1)) * 78.233) * 43758.5) % 1;
  return new THREE.Color(list[Math.floor(n * list.length)]);
};

// 道の床。花びら・麦わら・葉・樹皮を敷きつめる(1 枚で 4 単位四方)
const FLOOR = ['petal', 'straw', 'leaf', 'bark'];
const floorTex = (k) => daubs('floor' + k, { base: ['#a89890', '#8a7c60', '#84786a', '#6a605a'][k], cols: ['#d8ccc0'], w: 3, l: 12, n: 200, size: 512 });
const laid = (k) => once('laid' + k, () => canvasTex(512, (g) => {
  const r = rng(600 + k), S = 512;
  g.drawImage(floorTex(k).image, 0, 0);
  const tone = (v) => `rgb(${v},${v - 4},${v - 10})`;
  const put = (x, y, a, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (x + dx < -90 || x + dx > S + 90 || y + dy < -90 || y + dy > S + 90) continue; g.save(); g.translate(x + dx, y + dy); g.rotate(a); f(); g.restore(); } };
  const shape = (len, wid, tip) => { g.beginPath(); g.moveTo(-len / 2, 0); g.bezierCurveTo(-len * 0.3, -wid, len * 0.3, -wid * tip, len / 2, 0); g.bezierCurveTo(len * 0.3, wid * tip, -len * 0.3, wid, -len / 2, 0); g.fill(); };
  const count = [230, 330, 150, 300][k];
  for (let i = 0; i < count; i++) {
    const x = r() * S, y = r() * S, v = 190 + Math.floor(r() * 65);
    const a = k === 1 || k === 3 ? (r() - 0.5) * (k === 1 ? 0.7 : 0.25) : r() * 6.3;
    const len = k === 0 ? 46 + r() * 22 : k === 1 ? 90 + r() * 80 : k === 2 ? 70 + r() * 40 : 50 + r() * 110, wid = k === 0 ? 22 : k === 1 ? 5 : k === 2 ? 30 : 7;
    put(x, y, a, () => {
      g.fillStyle = 'rgba(30,14,6,.38)'; g.translate(3, 5); shape(len, wid, k === 0 ? 1.5 : 1); g.translate(-3, -5);
      const q = g.createLinearGradient(-len / 2, -wid / 2, len / 2, wid / 2); q.addColorStop(0, tone(v - 46)); q.addColorStop(1, tone(Math.min(255, v + 12))); g.fillStyle = q; shape(len, wid, k === 0 ? 1.5 : 1);
      g.strokeStyle = k === 3 ? 'rgba(20,10,4,.6)' : 'rgba(90,60,40,.45)'; g.lineWidth = k === 3 ? 3 : 1.6; g.beginPath(); g.moveTo(-len * 0.42, 0); g.quadraticCurveTo(0, 3, len * 0.42, 0); g.stroke();
      if (k === 2) for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(j * len * 0.13, 0); g.lineTo(j * len * 0.13 + 9, -13); g.moveTo(j * len * 0.13, 0); g.lineTo(j * len * 0.13 + 9, 13); g.stroke(); }
      if (k === 1 && i % 6 === 0) for (let j = 0; j < 5; j++) { g.fillStyle = tone(Math.min(255, v + 8)); g.save(); g.translate(len / 2 - j * 11, j & 1 ? 6 : -6); g.rotate(j & 1 ? 0.5 : -0.5); shape(20, 7, 1); g.restore(); }
    });
  }
}));

// ---- 季節ごとの部屋の外 ----
// 0 春の朝の庭 / 1 夏の麦畑 / 2 秋の酒蔵 / 3 冬の雪明かり / 4 宴の広間
function scenery(n) {
  return once('scene' + n, () => {
    const W = 1536, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), r = rng(900 + n);
    const sky = (...stops) => { const q = g.createLinearGradient(0, 0, 0, H); stops.forEach(([t, col]) => q.addColorStop(t, col)); g.fillStyle = q; g.fillRect(0, 0, W, H); };
    const glow = (x, y, w, rgb, a) => { const q = g.createRadialGradient(x, y, 0, x, y, w); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2); };
    const blob = (x, y, w, h, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, w, h, r() * 3, 0, 7); g.fill(); };
    const line = (x, y, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); };
    if (n === 0) {
      sky([0, '#cfe4c8'], [0.45, '#a9cc9c'], [1, '#5f8a58']);
      for (let i = 0; i < 420; i++) blob(r() * W, H * 0.3 + r() * H * 0.75, 20 + r() * 60, 14 + r() * 36, `rgba(${60 + r() * 90},${120 + r() * 80},${60 + r() * 50},.3)`);
      for (const x of [0.06, 0.2, 0.8, 0.94]) { line(x * W, H, x * W, H * 0.22, 16, 'rgba(236,240,228,.7)'); g.strokeStyle = 'rgba(236,240,228,.7)'; g.lineWidth = 12; g.beginPath(); g.arc(x * W, H * 0.22, W * 0.07, Math.PI, 0); g.stroke(); }
      for (let i = 0; i < 520; i++) { const left = r() < 0.5, x = (left ? r() * 0.3 : 0.7 + r() * 0.3) * W, y = r() * H; blob(x, y, 7 + r() * 10, 5 + r() * 7, ['rgba(255,214,224,.85)', 'rgba(255,246,236,.85)', 'rgba(240,150,175,.8)'][i % 3]); }
      glow(W * 0.14, 0, 900, '255,250,220', 0.75);
    } else if (n === 1) {
      sky([0, '#1f67b8'], [0.3, '#7fb8e4'], [0.44, '#fbe9b0'], [0.45, '#d9a32c'], [1, '#8a5a10']);
      for (let i = 0; i < 70; i++) { const x = r() * W, y = H * (0.06 + r() * 0.24); blob(x, y, 40 + r() * 90, 18 + r() * 26, 'rgba(255,252,240,.3)'); }
      for (let i = 0; i < 3800; i++) { const t = r() ** 0.7, x = r() * W, y = H * (0.45 + t * 0.55), h = 8 + t * 80, col = ['#f7d463', '#c8881c', '#ffe9a0', '#a86a10'][i % 4]; line(x, y, x + (r() - 0.5) * h * 0.5, y - h, 1 + t * 3, col); if (t > 0.25) blob(x, y - h, 2 + t * 4, 5 + t * 11, col); }
      glow(W * 0.86, H * 0.04, 700, '255,246,190', 0.95); glow(W * 0.86, H * 0.04, 130, '255,255,240', 1);
    } else if (n === 2) {
      sky([0, '#3a1a06'], [0.55, '#8a4a10'], [1, '#4a2206']);
      for (let y = 0; y < H; y += 46) for (let x = (y / 46 % 2) * 50 - 50; x < W; x += 104) { g.fillStyle = `rgba(${150 + r() * 70},${70 + r() * 40},${20},.34)`; g.fillRect(x + 4, y + 4, 96, 38); }
      for (const x of [0.08, 0.5, 0.92]) { g.strokeStyle = '#c07828'; g.lineWidth = 34; g.beginPath(); g.arc(x * W, H * 0.46, W * 0.19, Math.PI, 0); g.stroke(); }
      for (const [x, y, w] of [[0.1, 0.82, 150], [0.9, 0.82, 150], [0.06, 0.42, 110], [0.94, 0.42, 110], [0.27, 0.9, 130], [0.73, 0.9, 130]]) {
        blob(x * W + 12, y * H + 16, w * 1.08, w * 1.08, 'rgba(20,6,0,.55)');
        const q = g.createRadialGradient(x * W - w * 0.3, y * H - w * 0.3, 10, x * W, y * H, w); q.addColorStop(0, '#d89048'); q.addColorStop(1, '#5a2a0a'); g.fillStyle = q; g.beginPath(); g.arc(x * W, y * H, w, 0, 7); g.fill();
        for (let j = -3; j <= 3; j++) line(x * W + j * w / 4, y * H - w * Math.sqrt(1 - (j / 4) ** 2), x * W + j * w / 4, y * H + w * Math.sqrt(1 - (j / 4) ** 2), 4, 'rgba(40,14,0,.5)');
        for (const k of [0.98, 0.7]) { g.strokeStyle = '#2a140a'; g.lineWidth = 12; g.beginPath(); g.arc(x * W, y * H, w * k, 0, 7); g.stroke(); }
      }
      for (const x of [0.22, 0.78]) { glow(x * W, H * 0.2, 420, '255,170,50', 0.7); glow(x * W, H * 0.2, 46, '255,240,190', 1); }
    } else if (n === 3) {
      sky([0, '#16345e'], [0.42, '#6f9ccc'], [0.55, '#dcecf8'], [1, '#8fb0d4']);
      glow(W * 0.18, H * 0.12, 520, '220,240,255', 0.7); glow(W * 0.18, H * 0.12, 70, '255,255,255', 1);
      const branch = (x, y, a, l, w) => { if (l < 18) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; line(x, y, x2, y2, w, '#2c3a58'); line(x, y - w * 0.4, x2, y2 - w * 0.4, w * 0.3, '#eef6ff'); branch(x2, y2, a - 0.3 - r() * 0.5, l * 0.72, w * 0.62); branch(x2, y2, a + 0.3 + r() * 0.5, l * 0.7, w * 0.6); };
      for (const [x, l] of [[0.04, 190], [0.17, 110], [0.84, 120], [0.96, 200]]) branch(x * W, H * 0.9, -1.57 + (r() - 0.5) * 0.2, l, l * 0.14);
      for (let i = 0; i < 40; i++) blob(r() * W, H * (0.86 + r() * 0.16), 120 + r() * 200, 30 + r() * 40, 'rgba(232,244,255,.7)');
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.beginPath(); g.arc(r() * W, r() * H, 1 + r() ** 3 * 6, 0, 7); g.fill(); }
    } else {
      sky([0, '#120804'], [0.55, '#3a1c0c'], [1, '#180a05']);
      for (let x = 0; x < W; x += 18) { const k = 0.5 + 0.5 * Math.sin(x / 55) * Math.sin(x / 23 + 2); g.fillStyle = `rgba(${100 + 60 * k},${18 + 12 * k},14,${0.14 + 0.24 * k})`; g.fillRect(x, 0, 20, H); }
      for (const x of [0.08, 0.3, 0.7, 0.92]) { const q = g.createLinearGradient(x * W - 40, 0, x * W + 40, 0); q.addColorStop(0, '#0e0804'); q.addColorStop(0.35, '#6a4a24'); q.addColorStop(1, '#0a0503'); g.fillStyle = q; g.fillRect(x * W - 38, 0, 76, H); }
      for (let i = 0; i < 90; i++) { const x = r() * W, y = H * (0.05 + r() * 0.9), s = 16 + r() * 34; glow(x, y, s * 2, '255,170,70', 0.45); glow(x, y, s * 0.3, '255,236,190', 0.9); }
    }
    for (let i = 0; i < 6000; i++) { const x = r() * W, y = r() * H; line(x, y, x + 3 + r() * 10, y + (r() - 0.5) * 6, 2, `rgba(${r() < 0.5 ? '0,0,0' : '255,240,210'},.07)`); }
    return c;
  });
}

// 道の下に来る実は、道のすぐ下の高さに合わせる
function roadUnder(k, u, v) {
  const S = def(), lines = [S.ROUTES[k]];
  if (k === 2) lines.push([S.EAR.concat(1.9), ...S.AUTUMN2], S.BARREL);
  let best = null, bd = 9;
  for (const r of lines) for (let i = 1; i < r.length; i++) {
    const [d, t] = segD(u, v, r[i - 1], r[i]), h = r[i - 1][2] + (r[i][2] - r[i - 1][2]) * t;
    if (d < 1.95 && d < bd) { bd = d; best = h; }
  }
  return best;
}

// 1 つの頭。局所の座標は x = U（向きで反転）、y = 高さ、z = -V
function makeHead(k, dir, hi) {
  const H = HEADS[k], g = new THREE.Group(), r = rng(311 + k * 57), lists = {};
  const add = (geo, mat, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) => (lists[geo + '|' + mat] ||= []).push({ p: V3(x * dir, y, z), s: V3(sx, sy, sz), c: color, e: new THREE.Euler(rx, ry * dir, rz * dir, 'YXZ') });
  const pick = (l) => new THREE.Color(l[Math.floor(r() * l.length)]).offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.08);
  const at = (u, v, top) => (hi ? roadUnder(k, u, v) : null) ?? top;
  const dome = (u, v) => 0.25 + 1.35 * Math.sqrt(clamp(edgeD(u, v) / 2.6, 0, 1));
  const under = (u, v, top) => { const h = hi ? roadUnder(k, u, v) : null; return h === null ? top : h - 0.1; };

  // 下塗り。実のすき間からのぞく、暗い肌の色
  const shape = new THREE.Shape(OUTLINE.map((p) => new THREE.Vector2(p[0] * dir, p[1])));
  const plate = new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.2, bevelSegments: 1, curveSegments: 2 }).rotateX(-Math.PI / 2).translate(0, -0.75, 0);
  const base = new THREE.Mesh(plate, once('base' + k, () => std({ color: H.base, map: roadTex(), roughness: 0.8 }))); base.receiveShadow = true; g.add(base);
  // 輪郭を一本の光で縁どる
  const rimPts = OUTLINE.map((p) => V3(p[0] * dir * 1.02, -0.12, -p[1] * 1.01));
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true, 'catmullrom', 0.15), hi ? 160 : 80, hi ? 0.07 : 0.12, 5), once('rim' + k, () => std({ color: '#000', emissive: lin(['#ffb89a', '#ffc860', '#ff9a40', '#b8d4ff'][k]), emissiveIntensity: 0.28 })));
  g.add(rim);

  // 肌・髪・襟を、重ならない程度の乱れた格子で埋める
  const fill = (reg, step) => {
    const [geo, size, mat] = H.fill[reg];
    let row = 0;
    for (let v = -9.6; v < 10; v += step * 0.86, row++) for (let u = -6.6 + (row & 1) * step / 2; u < 8; u += step) {
      const pu = u + (r() - 0.5) * step * 0.4, pv = v + (r() - 0.5) * step * 0.4;
      if (!inside(pu, pv) || region(pu, pv, k) !== reg) continue;
      const s = size * (0.82 + r() * 0.36) * (hi ? 1 : 1.35) * (edgeD(pu, pv) < 0.6 ? 0.75 : 1);
      const flat = geo === 'blossom' || geo === 'leaf' || geo === 'cap';
      const top = under(pu, pv, dome(pu, pv) + (reg === 'cheek' ? 0.45 : 0) + r() * 0.2);
      const tilt = flat ? 0.25 : 0.7;
      if (geo === 'grain') { add('grain', mat, pu, top - 0.2, -pv, s * 0.9, s * 0.9, s * 1.15, pick(H[reg] || H.skin), (r() - 0.5) * 0.4, reg === 'hair' ? Math.atan2(pu + 1, -(pv - 2)) + (r() - 0.5) * 0.5 : r() * 0.7 - 0.35); continue; }
      add(geo, mat, pu, top - (flat ? 0.25 : s * 0.85), -pv, s, flat ? s * 1.1 : s, s, pick(H[reg] || H.skin), (r() - 0.5) * tilt, r() * 6.3, (r() - 0.5) * tilt);
    }
  };
  const loose = hi ? 1 : 1.45;
  fill('skin', (k === 0 ? 0.92 : k === 3 ? 0.78 : 0.85) * loose);
  fill('hair', (k === 2 ? 0.62 : k === 1 ? 0.66 : k === 3 ? 0.62 : 0.95) * loose);
  fill('collar', (k === 1 ? 0.7 : 0.95) * loose);
  fill('ear', 0.8 * loose);
  if (k === 2) {
    // 葡萄の房は二段に重ねて、垂れ下がる
    for (let i = 0; i < (hi ? 190 : 60); i++) {
      const u = -6.4 + r() * 10, v = -2 + r() * 12; if (!inside(u, v) || region(u, v, k) !== 'hair') continue;
      add('grape', 'grape', u, under(u, v, dome(u, v) + 0.35) - 0.3, -v, hi ? 0.3 : 0.45, hi ? 0.34 : 0.5, hi ? 0.3 : 0.45, pick(H.hair));
    }
    for (let i = 0; i < 16; i++) { const u = -5.6 + r() * 8, v = 4.5 + r() * 5; if (inside(u, v)) add('leaf', 'leaf', u, under(u, v, dome(u, v) + 0.55) - 0.1, -v, 0.8, 0.8, 0.9, pick(['#7c8a2c', '#a8641c', '#5a6a20']), 0.1, r() * 6, 0.1); }
  }
  if (k === 0) for (let i = 0; i < (hi ? 70 : 20); i++) { const u = -6 + r() * 9, v = 1 + r() * 9; if (inside(u, v) && region(u, v, k) === 'hair') add('leaf', 'leaf', u, under(u, v, dome(u, v) + 0.2) - 0.3, -v, 0.55, 0.6, 0.75, pick(H.brow), 0.2, r() * 6, 0.2); }

  // 頬。春は薔薇のまま、ほかは大きな実を一つ
  if (k !== 3) {
    const [u, v] = CHEEK, top = under(u, v, 2.05);
    add('peach', 'peach', u, top - 1.25, -v, 2.0, 1.25, 2.0, new THREE.Color(['#ffc0b8', '#ffffff', '#e89070'][k]), 0, -0.5);
  } else for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 0.32 * Math.sqrt(i), u = CHEEK[0] + Math.cos(a) * d, v = CHEEK[1] + Math.sin(a) * d; add('cap', 'bark', u, under(u, v, 1.95 - d * 0.2) - 0.45, -v, 0.55, 0.55, 0.55, pick(['#a8826a', '#8a6450', '#c09a80']), 0, a); }
  // 唇。さくらんぼ（冬は茸の笠）
  for (const [li, l] of LIPS.entries()) {
    const n = 5 + li;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) * 2 - 1, u = l[0] + t * l[2] * 0.8, v = l[1] + (li ? t * t * 0.25 : -Math.abs(t) * 0.15 - t * 0.15);
      const s = 0.5 * (1 - 0.35 * t * t), top = under(u, v, 1.85);
      if (k === 3) add('cap', 'bark', u, top - 0.35, -v, s * 1.3, s, s, pick(H.lip), 0, r());
      else add('apple', 'cherry', u, top - s * 0.85, -v, s, s * 0.95, s, pick(H.lip), (r() - 0.5) * 0.5, r() * 6);
    }
  }
  // 眉
  {
    const [eu, ev] = EYES[k];
    for (let i = 0; i < 11; i++) {
      const t = i / 10 * 2 - 1, u = eu + 0.2 + t * 1.7, v = ev + 1.45 - t * t * 0.45, top = under(u, v, dome(u, v) + 0.55);
      const col = pick(H.brow);
      if (k === 1) { add('grain', 'wheat', u, top - 0.2, -v, 0.55, 0.55, 0.85, col, 0, dir * 0 + Math.PI / 2 + 0.5); add('grain', 'wheat', u - 0.1, top - 0.1, -v - 0.25, 0.4, 0.4, 0.7, col, 0, Math.PI / 2 - 0.2); }
      else if (k === 3) add('leaf', 'petal', u, top - 0.1, -v, 0.3, 0.6, 0.85, col, 0, Math.PI / 2 + t * 0.4);
      else add('leaf', 'leaf', u, top - 0.15, -v, 0.62, 0.8, 0.8, col, 0.1, Math.PI / 2 + t * 0.5);
    }
  }
  // 襟の葉は大きく重ねる
  if (k === 0 || k === 2) for (let i = 0; i < 15; i++) { const t = i / 14, u = -5.6 + t * 8.4, v = -8.4 + Math.sin(t * 7) * 0.4; add('leaf', 'leaf', u, under(u, v, 0.9) - 0.35, -v, 1.3, 1.3, 1.9, pick(H.collar), 0.15, Math.PI + (t - 0.5) * 1.8); }

  // 実をまとめて 1 つの描画に
  const o = new THREE.Object3D();
  for (const key in lists) {
    const [geo, mat] = key.split('|'), list = lists[key];
    const m0 = once('v' + mat, () => { const m = M(mat).clone(); m.vertexColors = true; m.onBeforeCompile = M(mat).onBeforeCompile; m.customProgramCacheKey = M(mat).customProgramCacheKey; return m; });
    const im = new THREE.InstancedMesh(G(geo, hi), m0, list.length);
    list.forEach((q, i) => { o.position.copy(q.p); o.scale.copy(q.s); o.rotation.copy(q.e); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, q.c); });
    im.castShadow = hi && geo !== 'grape'; im.receiveShadow = true; g.add(im);
  }

  // 鼻。春は花のつぼみ、夏はきゅうり、秋は洋梨、冬は節くれた枝
  const nose = new THREE.Group();
  {
    const a = V3(NOSE[0][0] * dir, 0, -NOSE[0][1]), b = V3(NOSE[1][0] * dir, 0, -NOSE[1][1]);
    const yTip = under(NOSE[1][0] - 0.3, NOSE[1][1], 2.1), mid = under(4.8, 1.3, 2.3);
    const curve = new THREE.CatmullRomCurve3([V3(a.x, mid - 0.9, a.z), V3((a.x + b.x) / 2, mid - 0.62, (a.z + b.z) / 2 - 0.15), V3(b.x, yTip - 0.82, b.z)]);
    const N = hi ? 28 : 12, R = 12, pos = [], col = [], uv = [], idx = [];
    const tone = new THREE.Color(H.nose[0]), dark = tone.clone().multiplyScalar(0.55), c = new THREE.Color();
    const frames = curve.computeFrenetFrames(N, false);
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = curve.getPointAt(t), rad = (0.42 + 0.34 * t) * Math.sqrt(Math.max(0.02, 1 - Math.pow(t, 8))) * (k === 3 ? 0.85 + 0.2 * Math.sin(t * 17) : 1);
      for (let j = 0; j <= R; j++) {
        const an = j / R * Math.PI * 2, bump = k === 1 ? 1 + 0.07 * Math.max(0, Math.sin(an * 6) * Math.sin(t * 26)) : 1;
        const n = frames.normals[i].clone().multiplyScalar(Math.cos(an)).addScaledVector(frames.binormals[i], Math.sin(an));
        pos.push(p.x + n.x * rad * bump, p.y + n.y * rad * bump, p.z + n.z * rad * bump);
        c.copy(tone).lerp(dark, k === 1 ? Math.max(0, Math.sin(an * 8)) * 0.8 : k === 0 ? (1 - t) * 0.4 : 0.2 * Math.sin(an * 3 + t * 9) + 0.2);
        col.push(c.r, c.g, c.b); uv.push(j / R * 2, t * 2);
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const q = i * (R + 1) + j; idx.push(q, q + 1, q + R + 1, q + 1, q + R + 2, q + R + 1); }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ng.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ng.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ng.setIndex(idx); ng.computeVertexNormals();
    const nm = new THREE.Mesh(ng, once('nose' + k, () => std({ vertexColors: true, map: k === 3 ? barkTex() : skinTex(), roughness: k === 1 ? 0.28 : k === 3 ? 0.9 : 0.55, side: THREE.DoubleSide }))); nm.castShadow = nm.receiveShadow = true; nose.add(nm);
    // 小鼻
    const wing = new THREE.Mesh(k === 0 ? G('rose', hi) : G('ball', hi), once('wing' + k, () => std({ color: H.nose[0], vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }))); wing.position.set(b.x - 1.0 * dir, yTip - 0.85, b.z + 0.75); wing.scale.setScalar(0.55); nose.add(wing);
  }
  g.add(nose);

  // 目。白い花びらの中の黒い実と、実の皮のまぶた
  const eye = new THREE.Group(), shut = new THREE.Group(), lids = [];
  let gaze;
  {
    const [eu, ev] = EYES[k], top = under(eu, ev, dome(eu, ev) + 0.55);
    eye.position.set(eu * dir, top - 0.55, -ev);
    const white = new THREE.Mesh(G('ball', hi), M('pale')); white.scale.set(1.0, 0.42, 0.66); white.material = once('eyew', () => std({ color: '#f6ecd8', roughness: 0.3, emissive: lin('#3a3224') }));
    const iris = new THREE.Mesh(G('grape', hi), M('eye')); iris.position.set(0.22 * dir, 0.3, 0); iris.scale.set(0.45, 0.3, 0.45);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.07, 8, 24).rotateX(Math.PI / 2), once('iris' + k, () => std({ color: ['#6a8a3a', '#b87a1c', '#8a3a10', '#7a96b8'][k], roughness: 0.3, emissive: lin('#140c02') }))); ring.position.set(0.22 * dir, 0.45, 0);
    const spark = new THREE.Mesh(G('grape', false), once('spark', () => std({ color: '#000', emissive: lin('#fff6e0'), emissiveIntensity: 2.2 }))); spark.position.set(0.05 * dir, 0.62, -0.15); spark.scale.setScalar(0.09);
    gaze = new THREE.Group(); gaze.add(ring, iris, spark); eye.add(white, gaze);
    const lidMat = once('lid' + k, () => std({ color: H.lid, map: k === 3 ? barkTex() : skinTex(), roughness: 0.6, side: THREE.DoubleSide }));
    // 閉じた目の線とまつ毛
    const arc = (x) => 0.62 * Math.sqrt(Math.max(0, 1 - (x / 1.1) ** 2)) + 0.03;
    const ink = once('lash', () => std({ color: '#24120a', roughness: 0.7 }));
    shut.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1.05, -0.6, 0, 0.6, 1.05].map((x) => V3(x, arc(x), 0.22 * (1 - (x / 1.1) ** 2)))), 16, 0.075, 5), ink));
    for (const x of [-0.6, -0.25, 0.1, 0.45, 0.75]) { const z = 0.22 * (1 - (x / 1.1) ** 2); shut.add(twig([V3(x, arc(x), z), V3(x * 1.14, arc(x) - 0.06, z + 0.3)], 0.035, ink)); }
    eye.add(shut);
    // 上下のまぶた
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      const lg = new THREE.SphereGeometry(1, hi ? 20 : 10, hi ? 8 : 5, 0, Math.PI * 2, 0, Math.PI / 2);
      const lid = new THREE.Mesh(lg, lidMat); lid.scale.set(1.1, 0.62, 0.74); lid.castShadow = hi; pivot.add(lid);
      const lash = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 6, 32, Math.PI).rotateX(Math.PI / 2), ink); lash.scale.set(1.1, 1, 0.74); if (side > 0) lash.rotation.y = 0; else lash.rotation.y = Math.PI; pivot.add(lash);
      eye.add(pivot); lids.push({ pivot, lid, lash, side });
    }
    const brim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.13, 6, 28).rotateX(Math.PI / 2), lidMat); brim.scale.set(1.08, 1, 0.76); eye.add(brim);
  }
  g.add(eye);
  // open: 0 で閉じ、1 で開く
  const setEye = (open) => {
    for (const l of lids) {
      const gap = open * 0.92;
      l.lid.scale.z = 0.74 * (1 - gap) + 0.02; l.lid.position.z = l.side * (0.74 * gap);
      l.lid.scale.y = 0.62 - 0.2 * open; l.lid.position.y = 0.02;
      l.lid.visible = open < 0.97; l.lash.visible = open > 0.15;
      l.lash.position.set(0, 0.5 * open + 0.08 * (1 - open), l.side * 0.6 * open); l.lash.scale.z = 0.74 * open + 0.001 + (l.side > 0 ? 0.26 * (1 - open) : 0);
      l.lid.rotation.y = 0;
    }
    shut.visible = open <= 0.15;
  };
  setEye(0);
  return { g, nose, eye, setEye, gaze };
}

// ---- 肖像画の地と額、肩の衣 ----
function portrait(g, k, dir) {
  const ground = once('ground' + k, () => std({ roughness: 0.85, map: canvasTex(512, (c, s) => {
    const [glowC, midC, farC] = [['#b4cc9c', '#64865a', '#33502e'], ['#8cc0e8', '#3f74a8', '#1f3c64'], ['#b4701c', '#6a3408', '#2e1402'], ['#a8c8ec', '#5478ac', '#26385c']][k];
    const q = c.createRadialGradient(s * 0.5, s * 0.45, 20, s * 0.5, s * 0.5, s * 0.62); q.addColorStop(0, glowC); q.addColorStop(0.62, midC); q.addColorStop(1, farC); c.fillStyle = q; c.fillRect(0, 0, s, s);
    const r = rng(40 + k);
    for (let i = 0; i < 2600; i++) { c.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(190,130,80,.07)'; c.lineWidth = 2 + r() * 5; const x = r() * s, y = r() * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 26 - 6, y - 4 - r() * 18); c.stroke(); }
    c.fillStyle = 'rgba(255,230,190,.05)'; for (let i = 0; i < s; i += 4) { c.fillRect(i, 0, 1, s); c.fillRect(0, i, s, 1); }
  }) }));
  const W = 19, H = 25, cu = 0.6, cv = -1.0;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), ground); plane.position.set(cu * dir, -1.45, -cv); plane.receiveShadow = true; g.add(plane);
  const gold = once('frame', () => std({ color: '#b8862e', metalness: 0.85, roughness: 0.36, map: daubs('gilt', { base: '#d8c8a0', cols: ['#fff6d0', '#6a4a18', '#ffe090'], w: 4, l: 9, a: 0.55 }), emissive: lin('#1c1202') }));
  const bar = (w, d, x, z, y, hh) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), gold); m.position.set(cu * dir + x, y, -cv + z); m.castShadow = m.receiveShadow = true; g.add(m); };
  for (const s of [-1, 1]) {
    bar(W + 1.4, 0.7, 0, s * (H / 2 + 0.3), -1.15, 0.6); bar(0.7, H, s * (W / 2 + 0.3), 0, -1.15, 0.6);
    bar(W - 0.1, 0.16, 0, s * (H / 2 - 0.32), -1.3, 0.26); bar(0.16, H - 0.6, s * (W / 2 - 0.32), 0, -1.3, 0.26);
    for (const t of [-1, 1]) { const knob = new THREE.Mesh(G('rose', false), gold); knob.position.set(cu * dir + s * (W / 2 + 0.3), -0.7, -cv + t * (H / 2 + 0.3)); knob.scale.setScalar(0.85); g.add(knob); }
  }
  // 肩の衣。首もとから額の下辺へ広がる
  const pts = [[-4.4, -8.6], [1.4, -9.3], [3.6, -10.2], [6.8, -11.4], [7.6, -13.3], [-8.4, -13.3], [-8.2, -10.6], [-6.4, -9.2]];
  const robe = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0] * dir, p[1]))), { depth: 0.3, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.35, bevelSegments: 3 }).rotateX(-Math.PI / 2);
  const cloth = once('robe' + k, () => std({ color: ['#3c6a34', '#b07a24', '#8a2a14', '#3a4258'][k], roughness: 0.75, map: once('brocade', () => canvasTex(256, (c, s) => {
    // 唐草の織り
    c.fillStyle = '#8a847c'; c.fillRect(0, 0, s, s); c.lineCap = 'round';
    const curl = (x, y, d) => { c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.28 * d, q = 34 - i * 1.2; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke(); };
    for (const [col, w, off] of [['#3a342e', 9, 3], ['#f4ecdc', 5, 0]]) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { curl(i * 128 + off, j * 128 + off, 1); curl(i * 128 - 64 + off, j * 128 - 64 + off, -1); } }
    const r = rng(5); for (let i = 0; i < 1500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.18)'; c.fillRect(r() * s, r() * s, 2, 2 + r() * 7); }
  })) }));
  cloth.map.repeat.set(0.3, 0.3);
  const m = new THREE.Mesh(robe, cloth); m.position.y = -0.9; m.receiveShadow = m.castShadow = true; g.add(m);
  // 衣のひだ
  const fold = once('fold' + k, () => std({ color: ['#3f7030', '#a87820', '#7a2410', '#404a66'][k], roughness: 0.7 }));
  for (let i = 0; i < 9; i++) {
    const t = i / 8, u = -7.2 + t * 13, top = -9.5 - Math.abs(t - 0.45) * 0.8 - (t > 0.75 ? (t - 0.75) * 7 : 0);
    const f = twig([V3((-2.6 + (u + 2.6) * 0.45) * dir, -0.75, -top), V3((u + Math.sin(i * 2) * 0.5) * dir, -0.5, -(top - 13.3) / 2), V3((u * 1.08 - Math.sin(i) * 0.4) * dir, -0.72, 13.2)], 0.2 + 0.08 * (i % 3), fold); g.add(f);
  }
  const hem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-7.8, -10.4], [-5.6, -9.2], [-3.6, -9.1], [0.6, -9.8], [3.2, -10.8], [6.6, -12]].map((p) => V3(p[0] * dir, -0.18, -p[1]))), 60, 0.14, 6), gold); g.add(hem);
}

// ---- 冬の枝とレモン、秋の樽 ----
function twig(pts, rad, mat) {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, rad, 6), mat); m.castShadow = true; return m;
}
function winterTree(g, dir) {
  const r = rng(91), mat = once('twig', () => std({ color: '#857264', map: barkTex(), bumpMap: barkTex(), bumpScale: 3, roughness: 0.9, emissive: lin('#0c0806') }));
  const P = (u, v, y) => V3(u * dir, y, -v);
  for (const [u, v, du, dv] of [[-3, 6, -3.4, 3.2], [-4, 4, -4, 1.6], [-1, 8.5, -0.6, 3.4], [1.5, 8.4, 2.4, 2.6], [-4.5, 1.5, -3.6, -0.4], [-2, 7.5, -3.6, 3.6], [-5, -1, -2.8, -2.2]]) {
    const top = 1.4 + r();
    const a = P(u, v, 0.6), b = P(u + du * 0.55, v + dv * 0.45, top), c = P(u + du, v + dv, top + 0.6 + r());
    g.add(twig([a, b, c], 0.2, mat));
    for (let i = 0; i < 3; i++) { const t = 0.4 + i * 0.25, q = a.clone().lerp(c, t), e = q.clone().add(V3((r() - 0.5) * 2.6, 0.5 + r(), (r() - 0.5) * 2.6)); g.add(twig([q, q.clone().lerp(e, 0.5).add(V3(0, 0.25, 0)), e], 0.07, mat)); }
  }
}

export default {
  ground: -5, dust: [0.12, 0.5, '#ffdca8'],
  floor: { main: ['#ffffff', '#ffffff'] }, trim: null, skirt: 0.22, thick: 0.22,
  mat(name) {
    if (name === 'plate') return once('plate', () => std({ map: skinTex(), vertexColors: true, roughness: 0.16, metalness: 0.1, emissive: lin('#1a1610') }));
    const k = +name.slice(-1) || 0;
    return once('road' + k, () => std({ map: laid(k), bumpMap: laid(k), bumpScale: 4, color: '#fff8ee', vertexColors: true, roughness: k === 0 ? 0.55 : k === 1 ? 0.45 : 0.68, polygonOffset: true, polygonOffsetFactor: -1 }));
  },
  side(name) { const k = +name.slice(-1) || 0; return once('side' + k, () => std({ color: ['#8a4a44', '#8a6018', '#4a2430', '#5a4a40'][k], map: laid(k), roughness: 0.8, side: THREE.DoubleSide })); },
  paint(s, u, v, p) {
    const S = def();
    if (s.head === 4) { const d = Math.hypot(p[0] - S.DISH[0], p[2] - S.DISH[2]); return new THREE.Color(d > 2.9 ? '#d8a030' : d > 2.55 ? '#27448c' : d > 2.3 ? '#f4f4f0' : d > 2.12 ? '#27448c' : '#fbf8f0'); }
    const h = S.HEADS[s.head], x = (p[0] - p[2]) * Q, d = (p[0] + p[2]) * Q, U = (x - h.sx) * h.dir, Vv = h.sd - d;
    const c = colorAt(s.head, U, Vv);
    // 道の縁は少し暗くして、走れる幅を見せる
    const edge = s.round ? v : Math.abs(v * 2 - 1);
    if (edge > 0.9) c.multiplyScalar(s.round ? 0.86 : 0.72);
    c.multiplyScalar(1.12);
    return c;
  },
  mover(m, kit) {
    const o = new THREE.Group();
    if (m.skin === 'cherry' || m.skin === 'knot' || m.skin === 'bee') {
      if (m.skin === 'cherry') {
        const b = new THREE.Mesh(G('apple'), once('mc', () => { const x = M('cherry').clone(); x.vertexColors = true; x.color.set('#c0102a'); x.onBeforeCompile = M('cherry').onBeforeCompile; return x; })); b.scale.setScalar(0.34); b.position.y = 0.3; b.castShadow = true; o.add(b);
        const s = twig([V3(0, 0.55, 0), V3(0.05, 0.85, 0.02), V3(0.22, 1.0, 0.05)], 0.035, once('stem', () => std({ color: '#5a7a2a' }))); o.add(s);
      } else if (m.skin === 'knot') {
        const b = new THREE.Mesh(G('lump'), once('mk', () => std({ color: '#a89484', map: barkTex(), vertexColors: true, roughness: 0.9 }))); b.scale.set(0.3, 0.42, 0.3); b.position.y = 0.3; b.castShadow = true; o.add(b);
      } else {
        const body = new THREE.Mesh(G('ball'), once('bee', () => std({ map: canvasTex(128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2a1808' : '#f2b01c'; g.fillRect(0, i * 16, 128, 16); } }), vertexColors: true, roughness: 0.7 }))); body.scale.set(0.34, 0.3, 0.46); body.rotation.x = Math.PI / 2; body.position.y = 0.38; body.castShadow = true;
        const head = new THREE.Mesh(G('ball'), M('eye')); head.scale.setScalar(0.19); head.position.set(0, 0.4, 0.45);
        const wm = once('wing', () => std({ color: '#f4f0ff', transparent: true, opacity: 0.55, emissive: lin('#404058'), side: THREE.DoubleSide, depthWrite: false }));
        const wings = [-1, 1].map((s) => { const w = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16).rotateX(-Math.PI / 2).scale(1, 1, 0.55), wm); w.position.set(s * 0.34, 0.66, 0); o.add(w); return w; });
        o.add(body, head); kit.anim.push((t) => wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.2 + 0.5 * Math.abs(Math.sin(t * 38))); }));
      }
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
      return o;
    }
    if (m.skin === 'ear') {
      // 回る大きな茸の笠
      const cap = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.5], [0.7, -0.36], [1.55, -0.22], [m.r + 0.02, -0.12], [m.r, -0.01], [0, 0.0]].map((p) => new THREE.Vector2(p[0], p[1])), 56), once('earcap', () => std({ map: daubs('ear', { base: '#c89468', cols: ['#e8c8a0', '#8a5230', '#f4dcc0'], w: 6, l: 30, a: 0.45 }), roughness: 0.6, side: THREE.DoubleSide })));
      const swirl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => { const a = i * 0.45, d = 0.25 + i * 0.052; return V3(Math.cos(a) * d, 0, Math.sin(a) * d); })), 100, 0.045, 5), once('swirl', () => std({ color: '#6a3418', roughness: 0.5 })));
      swirl.position.y = -0.028; cap.receiveShadow = true; o.add(cap, swirl); o.position.set(m.x, m.y - 0.004, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
      return o;
    }
    return null;
  },
  goal(Gl, kit) {
    const o = new THREE.Group(), cx = Gl.x + Gl.w / 2, cz = Gl.z + Gl.d / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 8, 64).rotateX(Math.PI / 2), std({ color: '#3a2400', emissive: lin('#ffc050'), emissiveIntensity: 1.4 })); ring.position.set(cx, Gl.h - 0.04, cz); o.add(ring);
    kit.anim.push((t) => { ring.material.emissiveIntensity = 1.1 + 0.5 * Math.sin(t * 3); });
    return o;
  },
  check(c, i) {
    // 道の脇に灯る小さな燭台
    const o = new THREE.Group(), x = c.x + c.w / 2, z = c.z + c.d / 2;
    const fm = std({ color: '#201004', emissive: lin('#ffb040'), emissiveIntensity: 0.2 });
    for (const s of [-1, 1]) {
      const px = x + s * 1.15, pz = z - s * 1.15;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.5, 8), M('gold')); stick.position.set(px, c.h + 0.3, pz);
      const flame = new THREE.Mesh(G('ball', false), fm); flame.scale.set(0.09, 0.18, 0.09); flame.position.set(px, c.h + 0.72, pz);
      o.add(stick, flame);
    }
    o.userData.anim = (t, w) => { fm.emissiveIntensity = w.checkIndex >= i ? 3 + Math.sin(t * 17 + i) * 0.4 : 0.15; };
    this.flames.push(o.userData.anim);
    return o;
  },
  flames: [],
  sky(g) { g.drawImage(scenery(0), 0, 0); },
  build(kit) {
    const { anim, group, lv } = kit, S = def(), flames = this.flames.splice(0);
    anim.push((t, w) => flames.forEach((f) => f(t, w)));
    const heads = S.HEADS.map((h, k) => {
      const head = makeHead(k, h.dir, true), p = S.place(h, 0, 0);
      head.g.position.set(p[0], p[1], p[2]); head.g.rotation.y = Math.PI / 4; group.add(head.g);
      head.centre = V3(...S.place(h, 0.5, -0.8, 1.2)); head.k = k;
      portrait(head.g, k, h.dir);
      if (k === 3) winterTree(head.g, h.dir);
      return head;
    });

    // 樽の胴。秋の王の体
    {
      const h = S.HEADS[2], g = new THREE.Group(), wood = std({ map: grainTex(), bumpMap: grainTex(), bumpScale: 3, color: '#d8a870', roughness: 0.5 });
      const prof = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return new THREE.Vector2(1.25 + 0.42 * Math.sin(Math.PI * t), t * 7.4 - 3.7); });
      const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), wood); body.rotation.z = Math.PI / 2; body.castShadow = body.receiveShadow = true; g.add(body);
      for (const x of [-2.9, -1.5, 1.5, 2.9]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.29 + 0.42 * Math.cos(x / 7.4 * Math.PI), 0.09, 8, 40), M('gold')); hoop.rotation.y = Math.PI / 2; hoop.position.x = x; g.add(hoop); }
      const P = S.place(h, 2.0, -10.15, S.BARREL[2][2] - 1.86); g.position.set(P[0], P[1], P[2]); g.rotation.y = Math.PI / 4; group.add(g);
    }

    // ---- 隠れたもの ----
    const local = (k, u, v, y) => V3(...S.place(S.HEADS[k], u, v, y));
    const green = std({ color: '#8fbc3a', roughness: 0.5 }), red = std({ color: '#d8201a', roughness: 0.3 }), black = std({ color: '#140a06', roughness: 0.4 });
    const ball = (mat, s, p, to = group) => { const m = new THREE.Mesh(G('grape'), mat === black ? M('eye') : once('egg' + mat.color.getHexString(), () => { const x = mat.clone(); x.vertexColors = true; return x; })); m.scale.setScalar(s); m.position.copy(p); m.castShadow = true; to.add(m); return m; };
    {
      // 襟の葉の芋虫
      const segs = Array.from({ length: 7 }, (_, i) => ball(green, 0.2 - i * 0.008, V3())), base = local(0, -5.0, -7.4, 1.35);
      ball(black, 0.05, V3(), group); const eyeDot = group.children[group.children.length - 1];
      anim.push((t) => { segs.forEach((m, i) => m.position.set(base.x - i * 0.2 * Q + Math.sin(t * 0.3) * 0.5, base.y + Math.max(0, Math.sin(t * 4 - i * 0.9)) * 0.14, base.z + i * 0.2 * Q - Math.sin(t * 0.3) * 0.5)); eyeDot.position.copy(segs[0].position).add(V3(0.14, 0.12, 0.02)); });
    }
    {
      // 麦の上のてんとう虫の行列
      const bugs = Array.from({ length: 5 }, () => { const o = new THREE.Group(); ball(red, 0.17, V3(), o); ball(black, 0.09, V3(0.13, 0.02, 0.04), o); ball(black, 0.04, V3(-0.02, 0.16, 0.03), o); group.add(o); return o; });
      anim.push((t) => bugs.forEach((o, i) => { const a = t * 0.25 - i * 0.18; o.position.copy(local(1, -4.2 + Math.cos(a) * 1.2, 7.2 + Math.sin(a) * 1.2, 2.1)); o.rotation.y = a + Math.PI / 2; }));
    }
    {
      // 葡萄の中の懐中時計。ここだけ機械
      const o = new THREE.Group(), face = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40).rotateX(-Math.PI / 2), std({ map: canvasTex(256, (g) => { g.fillStyle = '#f6ecd4'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#2a1808'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.lineWidth = 9; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); g.stroke(); } }), emissive: lin('#2a2414') }));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.11, 10, 40).rotateX(Math.PI / 2), M('gold'));
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.46).translate(0, 0.04, -0.2), black), short = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.3).translate(0, 0.03, -0.12), black);
      o.add(face, rim, hand, short); o.position.copy(local(2, -5.4, 6.6, 2.5)); o.rotation.set(0.45, 0.785, 0, 'YXZ'); group.add(o);
      anim.push((t) => { hand.rotation.y = -t * 1.2; short.rotation.y = -t * 0.1; });
    }
    {
      // 樽のかたつむり
      const o = new THREE.Group(), shell = std({ color: '#c88a4a', roughness: 0.35 }), body = std({ color: '#d8c8a0', roughness: 0.25 });
      for (let i = 0; i < 9; i++) { const a = i * 0.8, d = 0.26 - i * 0.026; ball(shell, 0.3 - i * 0.026, V3(Math.cos(a) * d, 0.3 + Math.sin(a) * d, i * 0.02), o); }
      for (let i = 0; i < 5; i++) ball(body, 0.13 - Math.abs(i - 3) * 0.01, V3(0.2 + i * 0.13, 0.05 + (i > 3 ? 0.1 : 0), 0), o);
      for (const s of [-1, 1]) ball(black, 0.055, V3(0.8, 0.38, s * 0.08), o);
      group.add(o); anim.push((t) => { o.position.copy(local(2, -1.2 + (t * 0.05 % 2), -11.3, 0.5)); o.rotation.y = 0.785; });
    }
    {
      // 冬の節穴のねずみ
      const o = new THREE.Group(), fur = std({ color: '#b8a898', roughness: 0.9 }), pink = std({ color: '#e89a90', roughness: 0.6 });
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2), std({ color: '#050302', roughness: 1 })); o.add(hole);
      const m = new THREE.Group(); ball(fur, 0.34, V3(0, 0, 0), m); ball(fur, 0.24, V3(0.28, 0.1, 0), m); ball(pink, 0.07, V3(0.52, 0.1, 0), m);
      for (const s of [-1, 1]) { ball(pink, 0.13, V3(0.2, 0.34, s * 0.18), m); ball(black, 0.045, V3(0.45, 0.2, s * 0.11), m); }
      o.add(m); o.position.copy(local(3, -4.6, -4.6, 1.5)); o.rotation.y = 0.785; group.add(o);
      anim.push((t) => { m.position.y = -0.25 + 0.45 * Math.max(0, Math.sin(t * 0.9)) ** 0.5; });
    }

    // ---- 冬のレモン ----
    const lemon = new THREE.Group();
    {
      const skin = std({ map: skinTex(), bumpMap: skinTex(), bumpScale: 5, color: '#ffd81c', roughness: 0.34, emissive: lin('#6a4a00') });
      const body = new THREE.Mesh(bent(new THREE.SphereGeometry(1, 32, 22), (x, y, z) => { const k = 1 + 0.2 * Math.pow(Math.abs(y), 8); return [x * 0.72, y * 0.98 * k, z * 0.72]; }), skin); body.position.y = -3.0; body.castShadow = true;
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 5), black); string.position.y = -1.05;
      const leaf = new THREE.Mesh(G('leaf'), once('lleaf', () => std({ color: '#5a8a2a', vertexColors: true, side: THREE.DoubleSide }))); leaf.position.set(0.35, -2.0, 0); leaf.scale.set(0.5, 0.6, 0.7); leaf.rotation.set(0.2, 1.2, -0.5);
      lemon.add(body, string, leaf); lemon.position.copy(local(3, -4.6, 2.6, 7.4)); group.add(lemon);
      const arm = twig([local(3, -7.2, 1.2, 3.6), local(3, -6.4, 2.4, 7.0), local(3, -4.6, 2.6, 7.5)], 0.17, once('twig', () => std({ color: '#857264', map: barkTex() }))); group.add(arm);
      anim.push((t) => { lemon.rotation.z = Math.sin(t * 1.1) * 0.09; lemon.rotation.x = Math.cos(t * 1.1) * 0.05; });
    }

    // ---- 宴の食卓 ----
    const feast = new THREE.Group(), D = V3(...S.DISH); group.add(feast);
    const at = (sx, sd, y) => V3((sx + sd) * Q, y, (sd - sx) * Q).add(D);
    const guests = this.guests = [];
    {
      // 象牙色の織りの布。縁へ向かうひだと、金の縫い取り
      const damask = once('damask', () => canvasTex(1024, (g, S) => {
        const r = rng(61), C = S / 2;
        g.fillStyle = '#b9ab90'; g.fillRect(0, 0, S, S);
        for (let y = 0; y < S; y += 64) for (let x = (y / 64 % 2) * 32; x < S; x += 64) { g.fillStyle = 'rgba(255,248,225,.3)'; for (let p = 0; p < 6; p++) { g.beginPath(); g.ellipse(x + Math.cos(p * 1.047) * 11, y + Math.sin(p * 1.047) * 11, 11, 4.5, p * 1.047, 0, 7); g.fill(); } }
        for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * 0.1; for (const [off, col] of [[-0.035, 'rgba(70,45,30,.34)'], [0.035, 'rgba(255,250,232,.34)']]) { g.fillStyle = col; g.beginPath(); g.moveTo(C + Math.cos(a) * S * 0.24, C + Math.sin(a) * S * 0.24); g.lineTo(C + Math.cos(a + off * 3) * C, C + Math.sin(a + off * 3) * C); g.lineTo(C + Math.cos(a) * C, C + Math.sin(a) * C); g.fill(); } }
        for (const [rad, w, col] of [[0.47, 16, '#8a1c22'], [0.455, 4, '#d8a840'], [0.485, 4, '#d8a840']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(C, C, S * rad, 0, 7); g.stroke(); }
      }));
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 16.4, 1.2, 64), std({ map: damask, bumpMap: damask, bumpScale: 2, roughness: 0.72 }));
      cloth.position.copy(D).y -= 0.95; cloth.receiveShadow = true; feast.add(cloth);
      const runner = new THREE.Mesh(new THREE.RingGeometry(3.6, 5.2, 72).rotateX(-Math.PI / 2), std({ map: daubs('runner', { base: '#7a1420', cols: ['#a82a30', '#4a060c', '#d8a040'], w: 4, l: 16, a: 0.5 }), roughness: 0.6 })); runner.position.copy(D).y -= 0.33; runner.receiveShadow = true; feast.add(runner);
      // 銀の大皿
      const silver = once('silver', () => std({ color: '#d4d8e0', metalness: 0.92, roughness: 0.24, envMapIntensity: 1.6, side: THREE.DoubleSide }));
      const tray = new THREE.LatheGeometry([[0, 0.03], [0.74, 0.04], [0.82, 0.1], [0.95, 0.16], [1, 0.13], [0.9, 0.05], [0.5, 0]].map((p) => new THREE.Vector2(p[0], p[1])), 40);
      for (const [sx, sd] of [[-4.4, 0.4], [4.5, -0.4], [-2.8, 4.2], [3.2, 3.8], [0.3, -4.6], [-7.6, 4.6], [7.6, 4.6], [0, 6.6]]) { const m = new THREE.Mesh(tray, silver); m.position.copy(at(sx, sd, -0.33)); m.scale.set(1.45, 1.6, 1.45); m.receiveShadow = true; feast.add(m); }
      // ろうそくの照り返し
      const spot = once('spot', () => canvasTex(128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.3, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
      const shine = once('shine', () => new THREE.MeshBasicMaterial({ map: spot, color: lin('#ff9a30'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      const pool = (sx, sd, size) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), shine); m.position.copy(at(sx, sd, -0.3)); m.userData.fx = true; feast.add(m); };
      const r = rng(77), fr = once('table', () => { const x = M('fruit').clone(); x.vertexColors = true; return x; });
      const items = { apple: [], pear: [], grape: [], gourd: [] };
      const heap = (sx, sd) => { for (let i = 0; i < 9; i++) { const g = ['apple', 'pear', 'grape', 'apple', 'gourd'][Math.floor(r() * 5)], s = g === 'grape' ? 0.24 : 0.38 + r() * 0.2; items[g].push({ p: at(sx + (r() - 0.5) * 1.3, sd + (r() - 0.5) * 1.3, -0.25 + s * 0.6 + (i > 6 ? 0.5 : 0)), s, c: new THREE.Color(['#c8301c', '#e8a020', '#8a9a2a', '#6a1a50', '#e06a1c'][Math.floor(r() * 5)]) }); } };
      for (const [sx, sd] of [[-4.4, 0.4], [4.5, -0.4], [-2.8, 4.2], [3.2, 3.8], [0.3, -4.6], [-7.6, 4.6], [7.6, 4.6], [0, 6.6]]) heap(sx, sd);
      const o = new THREE.Object3D();
      for (const g in items) { const im = new THREE.InstancedMesh(G(g, false), fr, items[g].length); items[g].forEach((q, i) => { o.position.copy(q.p); o.scale.setScalar(q.s); o.rotation.set(r() * 0.6, r() * 6, r() * 0.6); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, q.c); }); im.castShadow = true; feast.add(im); }
      // 皿を飾る葉と小さな実
      const leaf = once('garnl', () => std({ color: '#4c7a2a', vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }));
      const berry = once('garnb', () => std({ color: '#c01830', vertexColors: true, roughness: 0.2 }));
      for (let i = 0; i < 30; i++) {
        const a = i / 30 * Math.PI * 2, y = S.DISH[1] + 0.55 * (3.05 / 3.4) ** 2 - D.y;
        const l = new THREE.Mesh(G('leaf'), leaf); l.position.copy(D).add(V3(Math.cos(a) * 3.15, y + 0.03, Math.sin(a) * 3.15)); l.rotation.y = -a + (i % 2 ? 0.35 : -0.35); l.scale.set(0.38, 0.4, 0.42); feast.add(l);
        if (i % 3 === 0) for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(G('grape'), berry); b.position.copy(D).add(V3(Math.cos(a + j * 0.05) * (3.12 + (j % 2) * 0.18), y + 0.14, Math.sin(a + j * 0.05) * (3.12 + (j % 2) * 0.18))); b.scale.setScalar(0.12); feast.add(b); }
      }
      const gold = M('gold'), flame = std({ color: '#201004', emissive: lin('#ffb040'), emissiveIntensity: 3 }), wax = std({ color: '#f0e4c8', roughness: 0.4, emissive: lin('#2a1c08') });
      const cup = new THREE.LatheGeometry([[0, 0], [0.42, 0.02], [0.38, 0.08], [0.09, 0.14], [0.08, 0.6], [0.2, 0.7], [0.46, 1.1], [0.48, 1.35], [0.42, 1.34]].map((p) => new THREE.Vector2(p[0], p[1])), 24);
      for (const [sx, sd] of [[-3.6, -2.6], [3.7, -2.4], [-5.2, 3], [5.4, 2.6]]) { const c = new THREE.Mesh(cup, gold); c.position.copy(at(sx, sd, -0.32)); c.castShadow = true; feast.add(c); }
      const fl = [];
      for (const [sx, sd, h] of [[-5.6, -1.4, 2.2], [5.8, -1.6, 2.2], [-1.9, -4.8, 1.7], [2.4, -4.6, 1.9], [-6.6, 4.4, 1.3], [6.8, 4.2, 1.3]]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, h, 10), wax); c.position.copy(at(sx, sd, -0.3 + h / 2)); feast.add(c);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 0.25, 12), gold); base.position.copy(at(sx, sd, -0.2)); feast.add(base);
        const f = new THREE.Mesh(G('ball', false), flame); f.position.copy(at(sx, sd, -0.3 + h + 0.3)); f.scale.set(0.13, 0.3, 0.13); feast.add(f); fl.push(f); pool(sx, sd, 4.6);
      }
      anim.push((t) => fl.forEach((f, i) => { f.scale.y = 0.28 + Math.sin(t * 13 + i * 2) * 0.05; }));
      // 皿の縁の小さな五人目
      const pea = std({ color: '#7aa82c', roughness: 0.3 }), five = new THREE.Group();
      for (const [x, z, s] of [[0, 0, 0.15], [0.17, -0.06, 0.11], [0.3, 0.02, 0.07], [-0.14, -0.17, 0.1], [0.02, -0.24, 0.09], [-0.2, 0.06, 0.09], [-0.02, 0.19, 0.08]]) ball(pea, s, V3(x, 0, z), five);
      ball(black, 0.035, V3(0.07, 0.15, -0.05), five); ball(red, 0.05, V3(0.16, 0.08, 0.09), five);
      five.position.copy(at(-2.3, 1.9, 0.5)); five.rotation.y = 0.785; feast.add(five);
      // 四人が食卓を囲む
      [[0, 1, -5.0, -6.4], [1, -1, 5.0, -6.4], [2, 1, -10.6, 1.2], [3, -1, 10.6, 1.2]].forEach(([k, dir, sx, sd]) => {
        const g = makeHead(k, dir, false);
        g.wide = [at(sx, sd, k < 2 ? 3.8 : 3.8), k < 2 ? 0.56 : 0.64]; g.tall = [at(dir * -3.3, k < 2 ? -8 : 7.6, k < 2 ? 3.6 : 3.0), k < 2 ? 0.47 : 0.4];
        g.g.position.copy(g.wide[0]); g.g.rotation.set(0.95, 0.785, 0, 'YXZ'); g.g.scale.setScalar(0.4); feast.add(g.g); g.k = k; guests.push(g);
      });
    }

    // ---- くしゃみで舞うもの ----
    const N = 90, bits = new THREE.InstancedMesh(G('leaf'), once('bits', () => std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, emissive: lin('#201008') })), N);
    bits.frustumCulled = false; group.add(bits);
    const rr = rng(9), seeds = Array.from({ length: N }, () => [rr(), rr(), rr(), rr()]), o = new THREE.Object3D();
    const BITS = [['#ffb8c8', '#fff0e8', '#e86a8a'], ['#f2c04a', '#e88a2a', '#fff0a0'], ['#b84a1c', '#8a1a50', '#d8a020'], ['#ffffff', '#c8e0ff', '#a8c0e0']];
    for (let i = 0; i < N; i++) bits.setColorAt(i, new THREE.Color('#fff'));
    let lastHead = -1;
    anim.push((t, w) => {
      const f = w.mino, on = f && f.phase === 'fly' && f.t < 2.2;
      bits.visible = !!on;
      if (on) {
        const h = S.HEADS[f.k], from = S.place(h, 7.4, 0.3, 1.8), fwd = [h.dir * Q, -h.dir * Q];
        if (lastHead !== f.k) { lastHead = f.k; for (let i = 0; i < N; i++) bits.setColorAt(i, new THREE.Color(BITS[f.k][i % 3])); bits.instanceColor.needsUpdate = true; }
        seeds.forEach((s, i) => {
          const q = 1 - Math.exp(-f.t * 2.4), sp = 2 + s[0] * 7, side = (s[1] - 0.5) * 6;
          o.position.set(from[0] + (fwd[0] * sp + Q * side) * q, from[1] + (s[2] * 4.5 - 0.5) * q - f.t * f.t * 0.6, from[2] + (fwd[1] * sp + Q * side) * q);
          o.rotation.set(f.t * (3 + s[1] * 5), s[3] * 6, f.t * 4 * s[2]); o.scale.setScalar((0.16 + s[3] * 0.22) * clamp((2.2 - f.t) * 1.5, 0, 1)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
        });
        bits.instanceMatrix.needsUpdate = true;
      }
    });

    // ---- 目覚め ----
    anim.push((t, w) => {
      const f = w.mino;
      for (const h of heads) {
        const me = f && f.k === h.k;
        let open = w.minoN > h.k ? 1 : 0;
        if (me) open = f.phase === 'show' ? ease((f.t - 0.9) / 0.5) : 1;
        // 季節に入る引きの場面では、次の王が薄目を開ける
        if (h.k === this.enter) open = Math.max(open, this.peek);
        h.gaze.position.set(Math.sin(t * 2.3 + h.k) * 0.3, 0, Math.sin(t * 1.4) * 0.12);
        // ときどきまばたき
        const blink = (t * 0.6 + h.k * 0.37) % 3 < 0.1 ? 0 : 1;
        h.setEye(open * (open >= 1 ? blink : 1));
        // 鼻がむずむず
        const itch = me && f.phase === 'show' ? ease((f.t - 1.6) / 0.6) : 0;
        h.nose.position.set(Math.sin(t * 34) * 0.12 * itch, Math.abs(Math.sin(t * 17)) * 0.18 * itch, 0);
        h.nose.scale.setScalar(1 + 0.04 * itch * Math.sin(t * 23));
      }
      const b = w.ball;
      for (const h of heads) h.g.visible = Math.hypot(h.centre.x - b.x, h.centre.z - b.z) < (h.k === this.enter ? 48 : 34);
      feast.visible = Math.hypot(D.x - b.x, D.z - b.z) < 40;
      for (const g of guests) g.setEye(w.minoN > 3 ? ((t * 0.7 + g.k * 0.8) % 3.3 < 0.12 ? 0 : 1) : 0);
    });
    this.heads = heads;
  },
  mood(t, w, env) {
    const S = def(), b = w.ball, f = w.mino, cam = env.camera;
    // 季節の光と、部屋の外の景色
    const flying = f && f.phase === 'fly';
    const season = Math.min(4, f ? f.k + (flying && f.t > 0.5 ? 1 : 0) : w.minoN || 0);
    const SUN = ['#fff0dc', '#ffeeb0', '#ffb458', '#d0e4ff', '#ffc878'], RIM = ['#ffc0b0', '#fff0b0', '#ff8020', '#70a8ff', '#ff9040'];
    const SKY = ['#e4f4d8', '#b0d4ff', '#ffcc80', '#c4dcff', '#ffc890'], EARTH = ['#7a9a58', '#c8982c', '#6a3008', '#8098c0', '#3a1808'];
    const HAZE = ['#9cbc90', '#c89830', '#5a2a08', '#90b0d4', '#1c0c06'], DUST = ['#ffc8d8', '#ffe070', '#ffb050', '#ffffff', '#ffdca8'];
    env.sun.color.lerp(lin(SUN[season]), 0.06); env.rim.color.lerp(lin(RIM[season]), 0.06);
    env.fill.color.lerp(lin(SKY[season]), 0.06); env.fill.groundColor.lerp(lin(EARTH[season]), 0.06);
    env.haze.color.lerp(lin(HAZE[season]), 0.06); env.dust?.material.color.lerp(lin(DUST[season]), 0.06);
    env.sun.intensity = [3.6, 4.8, 4.2, 3.6, 3.4][season]; env.rim.intensity = 1.8;
    env.fill.intensity = [0.75, 0.6, 0.55, 0.9, 0.35][season]; env.haze.near = 34; env.haze.far = 80;
    const back2 = env.scene.background;
    if (back2?.isCanvasTexture && back2.image?.width === 1536 && !document.body.classList.contains('retro')) {
      const u = back2.userData;
      if (u.season !== season) { u.left = u.season === undefined ? 1 : 24; u.season = season; }
      if (u.left > 0) { const c = back2.image.getContext('2d'); c.globalAlpha = u.left === 1 ? 1 : 0.16; c.drawImage(scenery(season), 0, 0); c.globalAlpha = 1; u.left--; back2.needsUpdate = true; }
    }
    // 顔を見せる間、カメラは上へ回って引き、頭の真ん中を見る。
    // 季節に入る時(始まりと、次の顔へ飛ぶ間)と、出る時(鼻先に着いた所)
    let q = 0, to = null, lift = 1, feast = w.minoN > 3 && !f ? 1 : 0;
    this.enter = -1; this.peek = 0;
    if (flying) this.landing = true;
    else { if (this.landing && !f) this.landed = w.t; this.landing = false; }
    if (!w.minoN || w.t < this.landed) this.landed = undefined;
    if (f && !flying) { q = ease((f.t - 0.1) / 1.2); to = this.heads[f.k].centre; }
    else if (f && f.k < 3) {
      const T = S.FLY[f.k];
      to = this.heads[f.k].centre.clone().lerp(this.heads[f.k + 1].centre, ease((f.t - 0.1) / (T * 0.5)));
      q = 1 - 0.25 * ease((f.t - T + 0.4) / 0.4);
      this.enter = f.k + 1; this.peek = ease((f.t - 0.7) / 0.5);
    } else if (f) { q = 1 - ease(f.t / 1.3); to = this.heads[f.k].centre; }
    else if (!w.minoN && w.t < 3.2) { q = 1 - ease((w.t - 1.8) / 1.4); to = this.heads[0].centre; this.enter = 0; this.peek = ease((w.t - 0.4) / 0.6) * q; }
    else if (w.minoN < 4 && this.landed !== undefined && w.t - this.landed < 1.4) {
      q = 0.75 * (1 - ease((w.t - this.landed) / 1.4)); to = this.heads[w.minoN].centre; this.enter = w.minoN; this.peek = q / 0.75;
    }
    // 最後のくしゃみで飛ぶ間に、顔から食卓へ視線を移す(着くと世界の時間が止まる)
    if (f && f.k === 3 && f.phase === 'fly') feast = ease(f.t / 2.4);
    if (feast) {
      const table = V3(S.DISH[0] - 2.5, S.DISH[1] + 1.6, S.DISH[2] - 2.5);
      q = 1; to = f ? to.clone().lerp(table, feast) : table; lift = 1 - 0.75 * feast;
    }
    // 食卓では、見終えた肖像を消して(食卓では 3 枚とも)三角形を抑える
    for (let k = 0; k < 3; k++) this.heads[k].g.visible = feast < 0.3 && k >= (f ? f.k : w.minoN || 0) - 1;
    // 顔を見せる間は道が薄れて、下の実が透ける
    const fade = [0, 1, 2, 3].flatMap((k) => [this.mat('road' + k), this.side('road' + k)]), thin = feast ? 1 : 1 - 0.68 * q;
    for (const m of fade) { if (m.transparent !== thin < 0.999) { m.transparent = thin < 0.999; m.needsUpdate = true; } m.opacity = thin; }
    if (q <= 0.001) { this.len = cam.position.length(); if (this.on) { this.on = false; cam.position.set(1, 0.98, 1).setLength(this.len0 || this.len); cam.lookAt(0, 0, 0); cam.fov = 30; cam.updateProjectionMatrix(); } this.len0 = cam.position.length(); return; }
    this.on = true;
    env.sun.intensity += 1.3 * q; env.fill.intensity += 0.35 * q;
    const dir = V3(1, 0.98, 1).normalize().lerp(V3(0.42, 1.9, 0.42).normalize(), q * lift).normalize();
    const off = V3(to.x - b.x, to.y - b.y, to.z - b.z).multiplyScalar(q);
    // 縦画面の宴は少し引き、客を皿の奥に重ねて座らせる
    for (const g of this.guests) { const [a, b] = cam.aspect < 1 ? g.tall : g.wide; g.g.position.copy(a); g.g.scale.setScalar(b); }
    const back = cam.aspect < 1 ? 1 + 0.22 * feast : 1;
    cam.position.copy(off).addScaledVector(dir, (this.len0 || 25) * back); cam.lookAt(off);
    cam.fov = 30 + (cam.aspect < 1 ? 31 + 2 * feast : 23 - 1 * feast) * q; cam.updateProjectionMatrix();
  },
};
