// 木の上の秘密基地。幹と枝で支えた小屋を、昼から夕立・夕焼け・星の夜まで回る
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TRUNK = [-23, -31];
const cache = {}, once = (k, f) => (cache[k] ||= f());

// ---------- 模様(色は頂点色で付けるので明暗だけ) ----------
const PAINT = {
  planks(g, s, r) {
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s;) {
      const h = s * (0.07 + r() * 0.06); let x = -r() * s * 0.4;
      while (x < s) {
        const w = s * (0.25 + r() * 0.4), v = 190 + r() * 65 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w - 4, h - 4);
        g.strokeStyle = 'rgba(70,45,20,.3)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const q = y + r() * h; g.beginPath(); g.moveTo(x, q); g.bezierCurveTo(x + w * 0.3, q + r() * 10 - 5, x + w * 0.6, q + r() * 10 - 5, x + w - 4, q); g.stroke(); }
        g.fillStyle = '#555'; for (const q of [x + 12, x + w - 18]) { g.beginPath(); g.arc(q, y + h / 2, 4, 0, 7); g.fill(); }
        x += w;
      }
      g.fillStyle = '#4a3a2a'; g.fillRect(0, y + h - 4, s, 4); y += h;
    }
  },
  bark(g, s, r) {
    g.fillStyle = '#c0c0c0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 520; i++) { const x = r() * s, y = r() * s, h = 40 + r() * 180, v = r() < 0.55 ? 60 + r() * 60 | 0 : 190 + r() * 65 | 0; g.strokeStyle = `rgba(${v},${v},${v},.75)`; g.lineWidth = 3 + r() * 9; for (const o of [-s, 0]) { g.beginPath(); g.moveTo(x, y + o); g.bezierCurveTo(x + r() * 24 - 12, y + o + h * 0.3, x + r() * 24 - 12, y + o + h * 0.7, x + r() * 16 - 8, y + o + h); g.stroke(); } }
  },
  lawn(g, s, r) {
    g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4200; i++) { const x = r() * s, y = r() * s, v = 140 + r() * 115 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 10 - 5, y - 8 - r() * 16); g.stroke(); }
  },
  straw(g, s, r) { // 太い縄で編んだ敷物
    g.fillStyle = '#a4a4a4'; g.fillRect(0, 0, s, s); const n = 14, w = s / n;
    g.lineCap = 'round';
    for (let j = 0; j < n; j++) for (let x = -w; x < s + w; x += w * 0.5) {
      const y = (j + 0.5) * w, v = 190 + r() * 55 | 0;
      g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = w * 0.46; g.beginPath(); g.moveTo(x, y - w * 0.18); g.lineTo(x + w * 0.4, y + w * 0.18); g.stroke();
    }
  },
  rungs(g, s, r) { // 縄ばしごの横木
    g.fillStyle = '#6a5a44'; g.fillRect(0, 0, s, s); g.strokeStyle = '#b8a070'; g.lineWidth = 9;
    for (let i = -8; i < 16; i++) for (const d of [1, -1]) { g.beginPath(); g.moveTo(i * s / 8, 0); g.lineTo(i * s / 8 + d * s, s); g.stroke(); }
    for (let i = 0; i < 9; i++) { const x = i * s / 8 + 8, v = 200 + r() * 55 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, s / 14, s); g.fillStyle = '#7a6a50'; g.fillRect(x + s / 14, 0, 6, s); }
  },
  slats(g, s, r) { // つり橋の板。すき間は濃く
    g.fillStyle = '#3a2c1c'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s;) { const w = s * (0.09 + r() * 0.04), v = 180 + r() * 75 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, r() * 26, w - 14, s - r() * 26); g.fillStyle = '#665038'; for (const y of [s * 0.2, s * 0.8]) g.fillRect(x + w * 0.3, y, 10, 10); x += w; }
  },
  tin(g, s, r) { // 波板
    for (let x = 0; x < s; x++) { const v = 172 + Math.sin(x / s * TAU * 14) * 78 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, s); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(120,60,30,${0.15 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 30, 4 + r() * 12, r(), 0, 7); g.fill(); }
    g.fillStyle = '#444'; for (let i = 0; i < 14; i++) for (const y of [8, s / 2]) g.fillRect((i + 0.25) * s / 14 - 5, y, 10, 10);
  },
  water(g, s, r) {
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 300; i++) { g.strokeStyle = r() < 0.6 ? 'rgba(255,255,255,.75)' : 'rgba(90,110,130,.5)'; g.lineWidth = 2 + r() * 6; const x = r() * s, y = r() * s, w = 30 + r() * 110; for (const o of [-s, 0]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + w / 2, y + r() * 16 - 8, x + o + w, y); g.stroke(); } }
  },
  rings(g, s, r) { // 丸太の輪切り。1 マス=1 枚の 1/4
    g.fillStyle = '#4a3624'; g.fillRect(0, 0, s, s); const n = 3, w = s / n;
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) {
      const x = (i + 0.5) * w + (j & 1) * w * 0.5, y = (j + 0.5) * w, R = w * 0.5;
      g.fillStyle = '#8a7058'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = '#e8e8e8'; g.beginPath(); g.arc(x, y, R * 0.86, 0, 7); g.fill();
      g.strokeStyle = '#9a8266'; g.lineWidth = 4; for (let k = 1; k < 7; k++) { g.beginPath(); g.ellipse(x + r() * 6, y + r() * 6, R * k * 0.12, R * k * 0.115, r() * 3, 0, 7); g.stroke(); }
      g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R * 0.8 * Math.cos(r() * 7), y + R * 0.8 * Math.sin(r() * 7)); g.stroke();
    }
  },
};
PAINT.stump = (g, s, r) => { // 大きな切り株を真上から
  const h = s / 2; g.fillStyle = '#8a7058'; g.fillRect(0, 0, s, s); g.fillStyle = '#ececec'; g.beginPath(); g.arc(h, h, h * 0.93, 0, 7); g.fill();
  g.strokeStyle = '#a88c6c'; for (let k = 1; k < 17; k++) { g.lineWidth = 3 + r() * 5; g.beginPath(); g.ellipse(h + r() * 14 - 7, h + r() * 14 - 7, h * k * 0.054, h * k * 0.052, r() * 3, 0, 7); g.stroke(); }
  g.lineWidth = 6; for (let k = 0; k < 7; k++) { const a = r() * 7; g.beginPath(); g.moveTo(h + Math.cos(a) * h * 0.4 * r(), h + Math.sin(a) * h * 0.4 * r()); g.lineTo(h + Math.cos(a) * h * 0.92, h + Math.sin(a) * h * 0.92); g.stroke(); }
};
const pic = (n) => once('pic_' + n, () => canvasTex(1024, (g, s) => PAINT[n](g, s, rng(n.length * 977 + n.charCodeAt(0)))));
const std = (o) => new THREE.MeshStandardMaterial(o);
const floorMat = (k, name, o) => once('floor_' + k, () => std({ vertexColors: true, map: pic(name), bumpMap: pic(name), bumpScale: 2.5, roughness: 0.8, ...o }));
// 頂点色で自分の光を持つ面
const lit = (k) => once(k, () => { const m = std({ vertexColors: true, color: '#201810', emissive: lin('#ffffff'), emissiveIntensity: 0.2, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor;'); }; return m; });
const M = {
  town: () => once('town', () => std({ vertexColors: true, roughness: 0.9 })),
  paint: () => once('paint', () => std({ vertexColors: true, roughness: 0.82 })),
  soft: () => once('soft', () => std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })),
  wood: () => once('wood', () => std({ vertexColors: true, map: pic('planks'), bumpMap: pic('planks'), bumpScale: 2, roughness: 0.82, side: THREE.DoubleSide })),
  bark: () => once('bark', () => std({ vertexColors: true, map: pic('bark'), bumpMap: pic('bark'), bumpScale: 6, roughness: 0.9 })),
  tin: () => once('tinm', () => std({ vertexColors: true, map: pic('tin'), bumpMap: pic('tin'), bumpScale: 4, roughness: 0.4, metalness: 0.45, side: THREE.DoubleSide })),
  thin: () => M.paint(),
  skin: () => M.paint(),
  win: () => lit('win'), lamp: () => lit('lamp'),
  stump: () => once('stumpm', () => std({ vertexColors: true, map: pic('stump'), roughness: 0.85 })),
};

// ---------- 部品 ----------
function at(geo, color, pos = [0, 0, 0], rot, sc) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (sc !== undefined) Array.isArray(sc) ? g.scale(...sc) : g.scale(sc, sc, sc);
  if (rot) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
  g.translate(...pos);
  const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d), BALL = (r, a = 9, b = 7) => new THREE.SphereGeometry(r, a, b), CYL = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
function bar(a, b, r, color, n = 7, r1 = r) {
  const A = V3(...a), d = V3(...b).sub(A), L = d.length() || 0.001, g = new THREE.CylinderGeometry(r1, r, L, n, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate(...A.addScaledVector(d, L / 2).toArray());
  return at(g, color);
}
// 先へ細る、うねった枝
function limb(pts, r0, r1, color, radial = 10, seg = 14) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), F = c.computeFrenetFrames(seg, false), P = [], U = [], I = [], len = c.getLength();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = c.getPointAt(t), rr = mix(r0, r1, t ** 0.8);
    for (let j = 0; j <= radial; j++) { const a = j / radial * TAU, q = rr * (1 + 0.09 * Math.sin(a * 5 + t * 9)); P.push(p.x + (F.normals[i].x * Math.cos(a) + F.binormals[i].x * Math.sin(a)) * q, p.y + (F.normals[i].y * Math.cos(a) + F.binormals[i].y * Math.sin(a)) * q, p.z + (F.normals[i].z * Math.cos(a) + F.binormals[i].z * Math.sin(a)) * q); U.push(j / radial * Math.max(1, Math.round(r0 * 2)) / 2, t * len / 4); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return at(g, color);
}
class Bag {
  constructor() { this.b = {}; }
  add(k, ...g) { (this.b[k] ||= []).push(...g); }
  flush(group, cast = true) {
    for (const [k, l] of Object.entries(this.b)) { const m = new THREE.Mesh(mergeGeometries(l), M[k]()); m.castShadow = cast && k !== 'thin' && k !== 'paint' && k !== 'win' && k !== 'lamp'; m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
    this.b = {};
  }
}

// ---------- 人と犬 ----------
// 立つ/座る子ども。向き yaw は顔の方向(0 が +z)
function kid(B, x, y, z, yaw, o = {}) {
  const { shirt = '#e8604a', hair = '#3a2418', pants = '#35608a', sit = false, s = 1, hat } = o, L = [], put = (k, g) => L.push([k, g]);
  const hip = sit ? 0.2 : 0.55;
  for (const k of [-1, 1]) {
    if (sit) { put('paint', bar([k * 0.11, hip, 0], [k * 0.14, hip + 0.02, 0.36], 0.085, pants)); put('paint', bar([k * 0.14, hip + 0.02, 0.36], [k * 0.15, -0.08, 0.46], 0.07, '#f0c29a')); put('paint', at(BALL(0.08), '#c8452c', [k * 0.15, -0.1, 0.5], null, [1, 0.7, 1.4])); }
    else { put('paint', bar([k * 0.11, hip, 0], [k * 0.13, 0.05, 0], 0.085, pants)); put('paint', at(BALL(0.09), '#f4f0e4', [k * 0.13, 0.05, 0.05], null, [1, 0.6, 1.5])); }
    put('paint', bar([k * 0.19, hip + 0.42, 0], [k * 0.34, hip + 0.14, o.wave === k ? -0.02 : 0.1], 0.062, shirt));
    put('paint', at(BALL(0.065, 8, 6), '#f0c29a', [k * 0.36, hip + 0.1, 0.11]));
  }
  put('paint', at(CYL(0.16, 0.22, 0.48, 12), shirt, [0, hip + 0.24, 0]));
  const hy = hip + 0.76;
  put('paint', at(BALL(0.29, 18, 14), '#f4c8a0', [0, hy, 0]));
  put('paint', at(new THREE.SphereGeometry(0.31, 18, 10, 0, TAU, 0, Math.PI * 0.52), hair, [0, hy + 0.015, -0.02], [-0.38, 0, 0]));
  for (let i = -2; i <= 2; i++) put('paint', at(BALL(0.07, 8, 6), hair, [i * 0.085, hy + 0.2 - Math.abs(i) * 0.012, 0.2 - Math.abs(i) * 0.025], null, [1, 0.8, 0.9]));
  if (o.pig) for (const k of [-1, 1]) put('paint', at(BALL(0.12), hair, [k * 0.31, hy - 0.04, -0.08], null, [0.8, 1.2, 0.8]));
  for (const k of [-1, 1]) {
    put('paint', at(BALL(0.052, 10, 8), '#fffdf6', [k * 0.1, hy + 0.01, 0.255], null, [1, 1.15, 0.55]));
    put('paint', at(BALL(0.034, 8, 6), '#241408', [k * 0.098, hy + 0.005, 0.283], null, [1, 1.15, 0.55]));
    put('win', at(BALL(0.012, 6, 5), '#ffffff', [k * 0.098 + 0.012, hy + 0.025, 0.305]));
    put('paint', bar([k * 0.05, hy + 0.105, 0.272], [k * 0.155, hy + 0.092, 0.248], 0.011, hair, 5));
    put('paint', at(BALL(0.05, 8, 6), '#f09080', [k * 0.17, hy - 0.08, 0.218], null, [1, 0.6, 0.35]));
    put('paint', at(BALL(0.06, 8, 6), '#eab48c', [k * 0.285, hy - 0.02, 0], null, [0.5, 1, 0.8]));
  }
  put('paint', at(BALL(0.028, 8, 6), '#e8b088', [0, hy - 0.055, 0.285]));
  put('paint', at(new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI), '#8a2e24', [0, hy - 0.105, 0.265], [0, 0, Math.PI]));
  if (hat) { put('paint', at(CYL(0.42, 0.44, 0.04, 18), hat, [0, hy + 0.2, -0.02])); put('paint', at(new THREE.SphereGeometry(0.25, 14, 8, 0, TAU, 0, Math.PI / 2), hat, [0, hy + 0.2, -0.02])); }
  const q = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), yaw), V3(s, s, s));
  for (const [k, g] of L) { g.applyMatrix4(q); B.add(k === 'paint' ? 'skin' : k, g); }
}
function dog(B, x, y, z, yaw) {
  const L = [], c = '#d89a50', d = '#8a5426', w = '#f6ead4';
  L.push(at(BALL(0.3, 14, 10), c, [0, 0.28, -0.08], null, [0.9, 0.9, 1.35]), at(BALL(0.2), w, [0, 0.27, 0.22], null, [0.9, 1.1, 0.8]), at(BALL(0.23, 16, 12), c, [0, 0.66, 0.28]), at(BALL(0.12), w, [0, 0.6, 0.47], null, [1, 0.8, 1.2]), at(BALL(0.04, 8, 6), '#241408', [0, 0.64, 0.61]),
    bar([0.05, 0.3, -0.45], [0.2, 0.68, -0.6], 0.07, c, 6, 0.04), bar([0, 0.4, 0.12], [0, 0.6, 0.26], 0.15, c, 8));
  for (const k of [-1, 1]) L.push(at(BALL(0.09, 8, 6), d, [k * 0.2, 0.78, 0.22], [0, 0, k * 0.5], [0.6, 1.5, 0.8]), at(BALL(0.035, 8, 6), '#241408', [k * 0.09, 0.71, 0.48]), bar([k * 0.15, 0.3, 0.18], [k * 0.15, 0.03, 0.3], 0.07, c), at(BALL(0.085, 8, 6), w, [k * 0.15, 0.05, 0.34], null, [1, 0.6, 1.3]), at(BALL(0.17, 10, 8), c, [k * 0.21, 0.18, -0.18], null, [0.7, 1, 1.2]));
  for (const g of L) { g.rotateY(yaw); g.translate(x, y, z); B.add('skin', g); }
}

// ---------- 小屋 ----------
// 箱の小屋。見える 2 面(+x, +z)に窓と戸、屋根は種類を変える
function hut(B, x, y, z, o) {
  const { w = 2.4, d = 2.2, h = 1.7, wall = '#b87a48', roof = 'gable', rc = '#c8503c', kind = 'planks', shadow } = o;
  // 床と支えの梁
  B.add('wood', at(BOX(w + 0.5, 0.16, d + 0.5), '#9a6a40', [x, y - 0.08, z]));
  for (const k of [-1, 1]) B.add('bark', bar([x - w / 2 - 0.3, y - 0.3, z + k * d * 0.4], [x + w / 2 + 0.3, y - 0.3, z + k * d * 0.4], 0.15, '#8a6444'));
  if (kind === 'barrel') {
    const R = w / 2;
    const n = 22; for (let i = 0; i < n; i++) { const a = i / n * TAU; B.add('wood', at(BOX(R * TAU / n + 0.02, h, 0.14), ['#b06a34', '#9a5a2c', '#c07c40'][i % 3], [x + Math.sin(a) * R * (1 + 0.02), y + h / 2, z + Math.cos(a) * R], [0, a, 0])); }
    for (const q of [0.18, 0.82]) B.add('paint', at(new THREE.TorusGeometry(R + 0.09, 0.05, 6, 28), '#4a4a50', [x, y + h * q, z], [Math.PI / 2, 0, 0]));
  } else {
    for (const [dx, dz, ww, dd] of [[0, -d / 2, w, 0.12], [-w / 2, 0, 0.12, d], [w / 2, 0, 0.12, d], [0, d / 2, w, 0.12]]) B.add(kind === 'tin' ? 'tin' : 'wood', at(BOX(ww, h, dd), wall, [x + dx, y + h / 2, z + dz]));
    for (const k of [-1, 1]) for (const j of [-1, 1]) B.add('paint', at(BOX(0.16, h + 0.06, 0.16), '#6a4428', [x + k * w / 2, y + h / 2, z + j * d / 2]));
  }
  // 屋根
  const top = y + h;
  if (roof === 'gable') {
    for (const k of [-1, 1]) B.add(o.rk || 'tin', at(BOX(w + 0.6, 0.09, d * 0.68), rc, [x, top + d * 0.2, z + k * d * 0.29], [k * 0.62, 0, 0]));
    for (const k of [-1, 1]) { const s = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, d * 0.4]].map((p) => new THREE.Vector2(...p))); B.add('wood', at(new THREE.ShapeGeometry(s), wall, [x + k * w / 2, top, z], [0, Math.PI / 2, 0])); }
    B.add('thin', bar([x - w / 2 - 0.35, top + d * 0.41, z], [x + w / 2 + 0.35, top + d * 0.41, z], 0.08, '#6a4428'));
  } else if (roof === 'cloth') { // 縞の布
    const n = 9; for (let i = 0; i < n; i++) { const p = new THREE.PlaneGeometry((w + 0.6) / n, d + 0.6, 1, 6).rotateX(-Math.PI / 2), P = p.attributes.position; for (let v = 0; v < P.count; v++) { const q = P.getZ(v) / (d + 0.6) * 2; P.setY(v, (1 - q * q) * 0.55 + (i % 2 ? 0.02 : 0)); } p.computeVertexNormals(); B.add('soft', at(p, i % 2 ? '#fff0d8' : rc, [x - (w + 0.6) / 2 + (i + 0.5) * (w + 0.6) / n, top + 0.02, z])); }
  } else if (roof === 'cone') {
    B.add('wood', at(new THREE.ConeGeometry(w * 0.72, 1.2, 14, 1, true), rc, [x, top + 0.6, z])); B.add('paint', at(BALL(0.14), '#ffc450', [x, top + 1.25, z]));
  } else { // 片流れ
    B.add(o.rk || 'tin', at(BOX(w + 0.7, 0.1, d + 0.7), rc, [x, top + 0.3, z], [0.24, 0, 0]));
  }
  // 窓: +z 面と +x 面
  const win = (px, py, pz, ry, round) => {
    const q = new THREE.Matrix4().compose(V3(px, py, pz), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(1, 1, 1)), L = [];
    if (round) L.push(['win', at(new THREE.CircleGeometry(0.34, 20), '#ffd878')], ['paint', at(new THREE.TorusGeometry(0.37, 0.07, 8, 22), '#c89a40')]);
    else L.push(['win', at(new THREE.PlaneGeometry(0.66, 0.66), '#ffd070')], ...[[0, 0.37, 0.82, 0.09], [0, -0.37, 0.82, 0.12], [-0.37, 0, 0.09, 0.75], [0.37, 0, 0.09, 0.75]].map(([a, b, s, t]) => ['paint', at(BOX(s, t, 0.1), '#f0e4c8', [a, b, 0])]));
    L.push(['paint', at(BOX(0.04, 0.66, 0.03), '#8a6a48', [0, 0, 0.02])]);
    if (shadow) { L.push(['paint', at(new THREE.CircleGeometry(0.13, 12), '#4a2c20', [0.11, 0.01, 0.012])], ['paint', at(new THREE.CircleGeometry(0.2, 12, 0, Math.PI), '#4a2c20', [0.11, -0.3, 0.012])]); if (shadow > 1) L.push(['paint', at(new THREE.CircleGeometry(0.1, 10), '#4a2c20', [-0.16, -0.06, 0.012])], ['paint', at(new THREE.CircleGeometry(0.15, 10, 0, Math.PI), '#4a2c20', [-0.16, -0.3, 0.012])]); }
    for (const [k, g] of L) { g.applyMatrix4(q); B.add(k, g); }
  };
  const off = kind === 'barrel' ? 0.14 : 0.075;
  win(x - w * 0.2, y + h * 0.55, z + d / 2 + off, 0, kind === 'ship' || kind === 'barrel');
  win(x + w / 2 + off, y + h * 0.55, z + (kind === 'barrel' ? 0 : -d * 0.12), Math.PI / 2, kind === 'ship' || kind === 'barrel');
  // 古い戸
  const dx = x + w * 0.24, dz = z + d / 2 + off + 0.02;
  if (kind !== 'barrel') { B.add('wood', at(BOX(0.62, 1.15, 0.08), o.door || '#4a8a7a', [dx, y + 0.58, dz])); for (const q of [0.35, 0.85]) B.add('paint', at(BOX(0.64, 0.07, 0.1), '#2e5a50', [dx, y + q, dz])); B.add('paint', at(BALL(0.045), '#ffc450', [dx + 0.2, y + 0.56, dz + 0.07])); }
}

// ---------- 灯り ----------
const GLOW = [];   // 灯りの位置。にじみをまとめて描く
function lantern(B, x, y, z, color, s = 1) {
  GLOW.push(x, y, z);
  B.add('lamp', at(BALL(0.17 * s, 7, 6), color, [x, y, z], null, [1, 1.2, 1]));
  B.add('paint', at(CYL(0.08 * s, 0.08 * s, 0.07 * s, 5), '#5a3a24', [x, y + 0.22 * s, z]), at(CYL(0.08 * s, 0.08 * s, 0.07 * s, 5), '#5a3a24', [x, y - 0.22 * s, z]));
}
function glow(group, anim) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,235,180,1)'); gr.addColorStop(0.3, 'rgba(255,170,60,.55)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(GLOW, 3));
  const m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const o = new THREE.Points(g, m); o.userData.fx = true; o.frustumCulled = false; group.add(o);
  anim.push((t) => { const k = smooth(1.2, 3, mood.p); o.visible = k > 0; m.opacity = k * (0.8 + 0.1 * Math.sin(t * 2.3)); m.size = 2 + mood.far * 0.8; });
}
function string(B, a, b, sag, n) {   // B は影なしで flush する Bag
  const A = V3(...a), Bv = V3(...b), pts = [];
  for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), p = A.clone().lerp(Bv, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p.toArray()); }
  for (let i = 0; i < n * 2; i++) B.add('thin', bar(pts[i], pts[i + 1], 0.018, '#4a3420', 4));
  for (let i = 1; i < n * 2; i += 2) lantern(B, pts[i][0], pts[i][1] - 0.22, pts[i][2], ['#ffb030', '#ff6840', '#ffe070', '#ff90a8'][(i >> 1) % 4], 0.8);
}

// ---------- 幹 ----------
function trunk(y0 = -1.5, y1 = 28.5, spread = 1, shrink = 0, NY = 50) {
  const NA = 90, P = [], C = [], U = [], I = [], col = new THREE.Color(), moss = lin('#5a8a34'), dark = lin('#3a2618'), mid = lin('#8a6444'), hi = lin('#b08a60');
  for (let j = 0; j <= NY; j++) {
    const y = y0 + j / NY * (y1 - y0), t = clamp((y + 1.5) / 30);
    for (let i = 0; i <= NA; i++) {
      const a = i / NA * TAU, groove = Math.sin(a * 17 + Math.sin(y * 0.42 + a * 3) * 2.2), fine = Math.sin(a * 41 - y * 0.3 + Math.sin(y * 1.1) * 1.5);
      const flare = Math.min(1, Math.max(0, 1 - (y + 1.5) / 7)) ** 2 * 4.5 * spread * (0.55 + 0.45 * Math.sin(a * 6 + 1));
      const r = mix(6.2, 3.1, t) + flare + groove * 0.34 + fine * 0.1 + Math.sin(a * 3 + y * 0.2) * 0.35 - shrink;
      P.push(TRUNK[0] + Math.cos(a) * r, y, TRUNK[1] + Math.sin(a) * r); U.push(i / NA * 7, y / 5);
      col.copy(mid).lerp(dark, smooth(0.1, -0.8, groove)).lerp(hi, smooth(0.5, 1, groove) * 0.7);
      col.lerp(moss, smooth(0.15, 0.85, Math.sin(a * 5 + y * 0.55) * Math.sin(y * 0.33 - a * 2) + (1 - t) * 0.45 - 0.15));
      C.push(col.r, col.g, col.b);
    }
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
const onTrunk = (a, y, out = 0) => { const r = mix(6.2, 3.1, clamp((y + 1.5) / 30)) + 0.35 + out; return [TRUNK[0] + Math.cos(a) * r, y, TRUNK[1] + Math.sin(a) * r]; };

// ---------- 葉 ----------
function leafGeo() { // 1 枚の葉。中央で少し折れる
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.quadraticCurveTo(0.42, -0.18, 0, 0.55); s.quadraticCurveTo(-0.42, -0.18, 0, -0.5);
  const g = new THREE.ShapeGeometry(s, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.abs(P.getX(i)) * 0.45); g.computeVertexNormals(); g.rotateX(-Math.PI / 2); return g;
}
function foliage(group, clumps, anim) {
  const r = rng(71), core = new THREE.IcosahedronGeometry(1, 1), P = core.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.2 * Math.sin(x * 7 + y * 3) * Math.sin(z * 6 - y * 4); P.setXYZ(i, x * k, y * k, z * k); }
  core.computeVertexNormals();
  const cm = std({ roughness: 1 }), per = 23, ci = new THREE.InstancedMesh(core, cm, clumps.length), lg = leafGeo(), lm = std({ roughness: 0.85, side: THREE.DoubleSide }), li = new THREE.InstancedMesh(lg, lm, clumps.length * per);
  const o = new THREE.Object3D(), c = new THREE.Color(), tones = ['#3c7a2c', '#4e9030', '#68a838', '#2f6a32', '#86b840'];
  let n = 0;
  clumps.forEach(([x, y, z, s], i) => {
    o.position.set(x, y, z); o.scale.set(s * 0.74, s * 0.5, s * 0.74); o.rotation.set(0, r() * 6, 0); o.updateMatrix(); ci.setMatrixAt(i, o.matrix); ci.setColorAt(i, c.set(tones[(r() * 4) | 0]).multiplyScalar(0.82));
    for (let k = 0; k < per; k++, n++) {
      const a = r() * TAU, b = Math.acos(r() * 1.8 - 0.8), q = s * (0.66 + r() * 0.5);
      o.position.set(x + Math.sin(b) * Math.cos(a) * q, y + Math.cos(b) * q * 0.7, z + Math.sin(b) * Math.sin(a) * q); o.scale.setScalar(0.55 + r() * 0.6); o.rotation.set(r() * 1 - 0.3, -a + Math.PI / 2, r() * 0.8 - 0.4); o.updateMatrix(); li.setMatrixAt(n, o.matrix); li.setColorAt(n, c.set(tones[(r() * 5) | 0]));
    }
  });
  ci.castShadow = false; ci.receiveShadow = true; li.castShadow = false; li.receiveShadow = true; ci.frustumCulled = li.frustumCulled = false; group.add(ci, li);
}

// ---------- 地面と遠景 ----------
const streamX = (z) => 14 + Math.sin(z * 0.13) * 5 + z * 0.15;
const PATHS = [[[9, 28], [15, 18], [8, 6], [-4, -1], [-20, 2], [-40, -6], [-70, -4]], [[-4, -1], [2, -16], [18, -28], [22, -50], [10, -80]], [[-40, -6], [-46, -28], [-44, -58], [-60, -80]], [[22, -50], [44, -40], [60, -20]]];
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const pathD = (x, z) => Math.min(...PATHS.flatMap((l) => l.slice(1).map((b, i) => segD(x, z, l[i], b))));
// 庭(根もと)は平らで、離れるほど丘になる
const hill = (x, z) => -1.2 + smooth(20, 34, Math.hypot(x, z - 10)) * (Math.sin(x * 0.11 + 1) * Math.sin(z * 0.13) * 2.6 + Math.sin(x * 0.047 - z * 0.06) * 1.6) + Math.sin(x * 0.19) * Math.sin(z * 0.23) * 0.3 + smooth(-90, -140, x + z) * 7;
const WOODS = (() => { const r = rng(91), l = []; while (l.length < 110) { const x = -78 + r() * 130, z = -80 + r() * 125; if (Math.hypot(x, z - 12) < 27 || Math.abs(x - streamX(z)) < 4 || pathD(x, z) < 3 || Math.hypot(x - TRUNK[0], z - TRUNK[1]) < 12) continue; l.push([x, z, 0.9 + r() * 1.5]); } return l; })();
function land(group, anim) {
  const g = new THREE.PlaneGeometry(190, 190, 80, 80).rotateX(-Math.PI / 2); g.translate(-14, 0, -14);
  const P = g.attributes.position, C = [], c = new THREE.Color(), r = rng(5);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), sx = streamX(z), near = Math.abs(x - sx), path = pathD(x, z);
    P.setY(i, hill(x, z) + (near < 2.6 ? -0.8 * smooth(2.6, 1, near) : 0));
    // 畑の区画
    const u = x * 0.87 + z * 0.5, v = z * 0.87 - x * 0.5, id = Math.abs(Math.floor(u / 13) * 7 + Math.floor(v / 10) * 3), far = Math.hypot(x, z - 12) > 24;
    c.set(far ? ['#5e9a3a', '#7ab23c', '#3f7c38', '#c4b450', '#5e9a3a', '#98bc48', '#4c8a44', '#a8844c'][id % 8] : ['#5e9a3a', '#6aa840', '#528c34', '#76ac44'][(r() * 4) | 0]);
    if (far && id % 8 === 7 && Math.floor(v / 1.7) % 2) c.lerp(lin('#6a4a2c'), 0.6);
    const band = Math.sin(x * 0.16 + Math.sin(z * 0.11) * 2.4 - z * 0.05);
    if (band > 0.93 && r() < 0.8) c.set(['#f4e04c', '#f08cb0', '#f4f0e0', '#a890e8'][Math.abs(Math.floor(x / 23) + Math.floor(z / 31) * 2) % 4]);
    c.lerp(lin('#d8bc84'), smooth(1.9, 0.9, path));
    if (near < 2.8) c.lerp(lin('#d8d0a8'), smooth(2.8, 1.6, near));
    let shade = smooth(19, 9, Math.hypot(x - TRUNK[0] + 4, z - TRUNK[1] - 3) + Math.sin(x * 0.9) * Math.sin(z * 1.1) * 4);
    for (const [wx, wz, s] of WOODS) shade = Math.max(shade, smooth(s * 1.7, s * 0.9, Math.hypot(x - wx + s, z - wz - s * 0.5)));
    c.lerp(lin('#17402c'), shade * 0.72);
    C.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, std({ vertexColors: true, map: pic('lawn'), roughness: 1 })); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, P.getX(i) / 6, P.getZ(i) / 6); m.receiveShadow = true; group.add(m);
  // 小川
  const W = [], Wu = [], I = [];
  for (let j = 0; j <= 80; j++) { const z = -100 + j * 1.8, x = streamX(z); W.push(x - 1.5, -1.55, z, x + 1.5, -1.55, z); Wu.push(z / 5, 0, z / 5, 0.8); if (j < 80) { const a = j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(Wu, 2)); wg.setIndex(I); wg.computeVertexNormals();
  const wt = pic('water').clone(); wt.needsUpdate = true;
  group.add(new THREE.Mesh(wg, std({ map: wt, color: '#5aa8d8', roughness: 0.12, metalness: 0.25 }))); anim.push((t) => { wt.offset.x = -t * 0.12; });
}
function scenery(B) {
  const r = rng(19);
  // 草むらと花、石
  for (let i = 0; i < 260; i++) {
    const x = -30 + r() * 58, z = -30 + r() * 62; if (Math.abs(x - streamX(z)) < 2.4) continue;
    if (i % 3) { for (let k = 0; k < 3; k++) B.add('soft', at(new THREE.ConeGeometry(0.06, 0.5 + r() * 0.35, 3, 1, true), ['#4a8a30', '#70a83c', '#8cb848'][k], [x + r() * 0.4 - 0.2, -0.95, z + r() * 0.4 - 0.2], [r() * 0.5 - 0.25, 0, r() * 0.5 - 0.25])); }
    else B.add('soft', at(new THREE.CircleGeometry(0.13, 6).rotateX(-Math.PI / 2), ['#fff6e0', '#ffd23d', '#ff7a8a', '#9ab8ff'][(r() * 4) | 0], [x, -0.72, z]));
  }
  for (let i = 0; i < 70; i++) { const z = -34 + r() * 70, x = streamX(z) + (r() < 0.5 ? -1 : 1) * (1.5 + r()); B.add('paint', at(new THREE.DodecahedronGeometry(0.25 + r() * 0.35), ['#a8a498', '#8a8a80', '#bcb4a4'][i % 3], [x, -1.35, z], [r(), r(), r()], [1, 0.6, 1])); }
  // 小川の板橋
  for (let i = 0; i < 9; i++) B.add('wood', at(BOX(0.42, 0.1, 1.5), '#a8763c', [streamX(16) - 1.9 + i * 0.47, -0.85 + Math.sin(i / 8 * Math.PI) * 0.3, 16]));
  // 丘の木立と、ふもとの家
  WOODS.forEach(([x, z, s], i) => B.add('paint', at(new THREE.IcosahedronGeometry(s, 0), ['#2f6a32', '#4a8a34', '#6aa03a', '#3a7a44'][i % 4], [x, hill(x, z) + s * 1.1, z], [0, i, 0], [1, 1.15, 1]), at(CYL(0.12, 0.18, s, 5), '#6a4a30', [x, hill(x, z) + s * 0.4, z])));
  const hr = rng(63);
  for (const [vx, vz, n] of [[-46, -12, 9], [-10, -52, 8], [14, -34, 6], [-52, 22, 7], [52, -28, 6], [-32, 34, 5], [58, 0, 5]]) for (let i = 0; i < n; i++) {
    const x = vx + hr() * 16 - 8, z = vz + hr() * 16 - 8; if (Math.abs(x - streamX(z)) < 3) continue;
    const y = hill(x, z), ry = (hr() < 0.5 ? 0 : Math.PI / 2) + hr() * 0.3, w = 2 + hr() * 1.2;
    B.add('town', at(BOX(w, 1.3, 1.7), ['#f4ecdc', '#e8d0b0', '#d8dce4'][i % 3], [x, y + 0.65, z], [0, ry, 0]), at(new THREE.CylinderGeometry(1.2, 1.2, w + 0.3, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), ['#d8503c', '#3f6aa8', '#c8743c', '#4a8a74'][(i + n) % 4], [x, y + 1.85, z], [0, ry, 0], [1, 0.8, 1]));
  }
  // 遠い町
  for (let i = 0; i < 180; i++) {
    const u = -70 + r() * 140, d = -92 - r() * 34, x = d / 2 + u / 2, z = d / 2 - u / 2, h = 1.1 + r() * 1.6, y = -1.2 + smooth(-90, -140, d) * 7;
    B.add('town', at(BOX(1.7, h, 1.5), ['#f0e8d8', '#e8d0b0', '#d8dce4', '#f4d8c0'][i % 4], [x, y + h / 2, z]), at(new THREE.ConeGeometry(1.45, 1, 4), ['#c8583c', '#4a6a9a', '#7a5a4a', '#a84838'][i % 4], [x, y + h + 0.5, z], [0, Math.PI / 4, 0]));
    if (i % 2) B.add('win', at(new THREE.PlaneGeometry(0.4, 0.4), '#ffd070', [x + 0.55, y + h * 0.5, z + 0.56 * 1.4], [0, Math.PI / 4, 0]));
  }
  // 遠い森
  for (let i = 0; i < 160; i++) { const u = -75 + r() * 150, d = -68 - r() * 24, x = d / 2 + u / 2, z = d / 2 - u / 2, s = 1.2 + r() * 1.6; B.add('paint', at(new THREE.IcosahedronGeometry(s, 0), ['#3a6a34', '#4a7a38', '#2e5a34'][i % 3], [x, -1 + s * 0.6, z], [0, r() * 6, 0], [1, 1.25, 1])); }
}

// ---------- 空 ----------
const SKY = { k: { value: new THREE.Vector4(0, 0, 0, 0) }, t: { value: 0 } };
function sky() {
  const m = new THREE.ShaderMaterial({ uniforms: SKY, depthWrite: false,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,.99999,1.);}',
    fragmentShader: `varying vec2 p;uniform vec4 k;uniform float t;
    float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
    float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fb(vec2 q){return n(q)*.5+n(q*2.1)*.25+n(q*4.3)*.125+n(q*8.7)*.0625;}
    void main(){float v=p.y*.5+.5;
      vec3 c=mix(vec3(.62,.75,.82),vec3(.13,.34,.66),v);
      c=mix(c,vec3(.92,.93,.9),smoothstep(.5,.8,fb(p*vec2(2.,3.5)+t*.01)));
      c=mix(c,mix(vec3(.3,.35,.42),vec3(.07,.09,.14),v)+smoothstep(.35,.75,fb(p*vec2(2.2,4.5)+t*.03))*.22,k.x);
      vec3 e=mix(vec3(1.,.62,.36),vec3(.93,.4,.6),smoothstep(.5,.72,v));e=mix(e,vec3(.27,.17,.55),smoothstep(.72,.98,v));e=mix(e,vec3(1.,.66,.72),smoothstep(.52,.78,fb(p*vec2(2.,5.)+t*.008))*.8);
      c=mix(c,e,k.y);
      float gap=smoothstep(.55,.1,length((p-vec2(-.25,.85))*vec2(.8,1.6))+fb(p*4.+t*.02)*.45-.2);
      c=mix(c,vec3(.36,.6,.86),k.w*smoothstep(.45,.75,fb(p*vec2(2.4,4.)+1.7))*.8);
      c=mix(c,vec3(1.,.93,.66),k.w*gap);
      vec3 nt=mix(vec3(.04,.08,.2),vec3(.006,.012,.05),v);
      float band=(p.y-.55-p.x*.38)*2.6, mw=exp(-band*band)*(.35+fb(p*5.)*1.1)*(1.-.55*smoothstep(.45,.75,fb(p*9.+3.)));
      nt+=vec3(.2,.2,.36)*mw+vec3(.2,.1,.08)*mw*fb(p*3.+7.);
      for(int i=0;i<3;i++){float s=float(i)==0.?55.:float(i)==1.?100.:190.;vec2 q=p*s,id=floor(q),f=fract(q)-.5;float a=h(id+float(i)*17.);
        float on=step(i==2?.93-mw*.25:.965,a);nt+=on*smoothstep(.32,.0,length(f))*(1.3-float(i)*.35)*(.7+.3*sin(t*2.+a*40.))*mix(vec3(.75,.85,1.),vec3(1.,.9,.7),h(id+3.));}
      c=mix(c,nt,k.z);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = -100; o.userData.fx = true; return o;
}

// ---------- 道の下の支え ----------
function roadSide(B, road, o = {}) {
  const c = new THREE.CatmullRomCurve3(road.map((p) => V3(p[0], p[1], p[2]))), n = 22, pts = [];
  for (let i = 0; i <= n; i++) pts.push(c.getPoint(i / n));
  const half = (i) => road[Math.round(i / n * (road.length - 1))][3];
  const edge = (i, k) => { const p = pts[i], d = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), h = half(i) + 0.06; return [p.x - d.z * h * k, p.y, p.z + d.x * h * k]; };
  if (o.under) B.add('bark', limb(pts.filter((_, i) => i % 2 === 0).map((p) => [p.x, p.y - o.drop, p.z]), o.under, o.under * 0.8, o.color || '#8a6444', 10, 30));
  return { pts, edge, n };
}

const mood = { p: 0, far: 0, rain: 0, clear: 0, drop: 0, cam: null, gnd: null, hero: null };

export default {
  ground: -1.2,
  dust: [0.12, 0.3, '#fff2c0'],
  floor: { main: ['#c89458', '#c29056'], lawn: ['#74ac3e', '#72a83c'], straw: ['#c8b478', '#c2ae72'], parlor: ['#e8c490', '#e2bc86'], station: ['#8a5058', '#844a52'], court: ['#d88c4c', '#c87c40'] },
  rail: { color: '#8a5c34', roughness: 0.8 }, trim: null, skirt: (w) => (w.cell.mat === 'lawn' ? 1.3 : 0.3), foe: 'iron',
  mat(name) {
    if (name === 'lawn') return floorMat('lawn', 'lawn');
    if (name === 'straw') return floorMat('straw', 'straw');
    if (name === 'parlor') return floorMat('parlor', 'rings');
    if (name === 'root') return floorMat('root', 'bark', { bumpScale: 4 });
    if (name === 'ladder') return floorMat('ladder', 'rungs');
    if (name === 'bridge') return floorMat('bridge', 'slats');
    if (name === 'tin') return floorMat('tin', 'tin', { metalness: 0.5, roughness: 0.34, bumpScale: 5 });
    if (name === 'gutter') return floorMat('gutter', 'water', { roughness: 0.08, metalness: 0.3, bumpScale: 1, map: once('flow', () => { const t = pic('water').clone(); t.needsUpdate = true; return t; }) });
    if (name === 'logs') return floorMat('logs', 'rings');
    return floorMat('main', 'planks');
  },
  side(name) { return name === 'parlor' ? once('sidebark', () => std({ color: '#a8805a', map: pic('bark'), bumpMap: pic('bark'), bumpScale: 4, roughness: 1, side: THREE.DoubleSide })) : name === 'lawn' ? once('sidelawn', () => std({ color: '#7a5a34', map: pic('bark'), roughness: 1, side: THREE.DoubleSide })) : once('side', () => std({ color: '#9a6c42', map: pic('planks'), roughness: 0.9, side: THREE.DoubleSide })); },
  paint(s, u, v, p) {
    const k = s.skin, e = Math.abs(v - 0.5) * 2, c = new THREE.Color();
    if (k === 'root') return c.set('#c08a58').lerp(lin('#5a8a34'), smooth(0.55, 1, e + Math.sin(u * 31) * 0.18));
    if (k === 'ladder') return c.set(e > 0.8 ? '#e0c078' : '#c89858');
    if (k === 'bridge') return c.set(e > 0.82 ? '#8a5c30' : '#cc9a60');
    if (k === 'tin') return c.set(['#d85a44', '#4a9aa8', '#e8b848'][Math.min(2, (u * 3) | 0)]);
    if (k === 'gutter') return c.set(e > 0.62 ? '#8a98a0' : '#6ac0f0');
    return c.set(e > 0.85 ? '#a8784a' : '#e0b478');
  },
  sky(g, W, H) { g.fillStyle = '#8ab4d0'; g.fillRect(0, 0, W, H); },
  rails(rails) {
    const g = new THREE.Group(), B = new Bag(), r = rng(12);
    for (const q of rails) {
      const u = V3(...q.u), c = V3(...q.c), L = q.e[0] - 0.04, hh = q.e[1], a = c.clone().addScaledVector(u, -L), b = c.clone().addScaledVector(u, L), n = Math.max(1, Math.round(L * 2 / 1.1));
      const up = (p, y) => [p.x, p.y + y, p.z], lawn = c.y < 0.9 && c.z > 15;
      const kind = c.y > 17 ? 'flag' : c.y > 9.5 && c.y < 10.8 && c.x > 2.5 && c.z > -10 ? 'can' : c.y > 9.5 && c.y < 10.8 && c.x < -7.5 ? 'branch' : 'rope';
      for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); B.add('bark', bar(up(p, -hh - 0.1), up(p, hh + 0.08 + r() * 0.1), kind === 'flag' ? 0.1 : 0.075, lawn ? '#c8a878' : '#b48a60', 6, 0.06)); }
      for (let i = 0; i < n; i++) {
        const p = a.clone().lerp(b, i / n), s = a.clone().lerp(b, (i + 1) / n), mid = p.clone().lerp(s, 0.5);
        if (kind === 'branch') { B.add('bark', bar(up(p, hh), up(mid, hh - 0.2), 0.07, '#9a7048', 5), bar(up(mid, hh - 0.2), up(s, hh), 0.07, '#9a7048', 5), bar(up(p, -0.1), up(s, 0.12), 0.05, '#8a6040', 5)); B.add('soft', at(leafGeo(), '#70a838', up(mid, hh - 0.1), [0.4, r() * 6, 0], 0.4)); continue; }
        for (const [y, sag, rr, col] of [[hh - 0.04, 0.07, 0.035, '#e0c080'], [0, 0.05, 0.028, '#c8a468']]) B.add('thin', bar(up(p, y), up(mid, y - sag), rr, col, 5), bar(up(mid, y - sag), up(s, y), rr, col, 5));
        if (kind === 'can') for (const t of [0.3, 0.7]) { const e = p.clone().lerp(s, t); B.add('tin', at(CYL(0.13, 0.13, 0.28, 10), '#d8dce0', up(e, hh - 0.27), [r() * 0.5 - 0.25, 0, r() * 0.5 - 0.25])); B.add('paint', at(CYL(0.135, 0.135, 0.11, 10), ['#d8503c', '#3a70b0', '#e8a820'][(r() * 3) | 0], up(e, hh - 0.27))); }
        if (kind === 'flag') for (const t of [0.25, 0.75]) { const e = p.clone().lerp(s, t), d = u.clone().multiplyScalar(0.2); B.add('soft', at(new THREE.BufferGeometry().setFromPoints([V3(-d.x, 0, -d.z), V3(d.x, 0, d.z), V3(0, -0.42, 0)]), ['#d8503c', '#3a70b0', '#e8a820', '#3f8a50', '#f4f0e4'][(r() * 5) | 0], up(e, hh - 0.1))); }
      }
    }
    B.flush(g, false); return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), B = new Bag();
    if (m.type === 'tray') {
      const hw = m.hw, can = m.skin === 'can';
      if (can) { // 大きな空き缶を寝かせた舟
        B.add('tin', at(CYL(hw, hw, 0.14, 28), '#d8dce0', [0, -0.08, 0]));
        B.add('tin', at(new THREE.CylinderGeometry(hw + 0.04, hw * 0.92, 0.6, 28, 1, true), '#d8503c', [0, -0.42, 0]));
        B.add('paint', at(new THREE.CylinderGeometry(hw * 0.985 + 0.03, hw * 0.955 + 0.03, 0.22, 28, 1, true), '#fff0d0', [0, -0.42, 0]));
      } else { // つるべの桶
        B.add('wood', at(BOX(hw * 2, 0.14, hw * 2), '#c08a50', [0, -0.08, 0]));
        B.add('wood', at(new THREE.CylinderGeometry(hw * 1.3, hw * 1.05, 0.66, 14, 1, true), '#a86c38', [0, -0.46, 0]));
        for (const y of [-0.2, -0.66]) B.add('paint', at(new THREE.TorusGeometry(y > -0.4 ? hw * 1.29 : hw * 1.1, 0.045, 6, 28), '#565660', [0, y, 0], [Math.PI / 2, 0, 0]));
      }
      B.flush(g);
      // 閉じた辺だけ柵を出す
      const walls = {};
      for (const [k, x, z, sx, sz] of [['n', 0, -hw, 1, 0], ['s', 0, hw, 1, 0], ['w', -hw, 0, 0, 1], ['e', hw, 0, 0, 1]]) {
        const W = new Bag(), o = new THREE.Group();
        for (let i = -2; i <= 2; i++) W.add('thin', bar([x + sx * i * hw / 2, 0, z + sz * i * hw / 2], [x + sx * i * hw / 2, 0.46, z + sz * i * hw / 2], 0.04, can ? '#c8ccd0' : '#8a5a30', 5));
        W.add('thin', bar([x - sx * hw, 0.46, z - sz * hw], [x + sx * hw, 0.46, z + sz * hw], 0.055, can ? '#e8c060' : '#d8a860', 6));
        W.flush(o); walls[k] = o; g.add(o);
      }
      // つり索
      const ropes = new Bag(), top = can ? 2.2 : 9;
      for (const k of [-1, 1]) for (const j of [-1, 1]) ropes.add('thin', bar([k * hw, 0.3, j * hw], [0, 2.2, 0], 0.028, '#e0c488', 4));
      ropes.add('thin', bar([0, 2.2, 0], [0, top, 0], 0.035, '#e0c488', 4), at(new THREE.TorusGeometry(0.2, 0.06, 6, 14), '#565660', [0, 2.3, 0], can ? [0, Math.atan2(m.b[0] - m.a[0], m.b[2] - m.a[2]) + Math.PI / 2, 0] : null));
      ropes.flush(g);
      kit.anim.push((t) => { g.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].visible = !m.open.includes(k); });
      return g;
    }
    if (m.type === 'striker') { // しなる枝の板ばね
      const base = new Bag(), flex = new THREE.Group(), F = new Bag();
      base.add('bark', limb([[m.x - 1.4, m.y - 0.7, m.z + 2.2], [m.x - 0.3, m.y - 0.25, m.z + 1.1], [m.x, m.y - 0.14, m.z + 0.1]], 0.4, 0.2, '#8a6444'));
      F.add('wood', at(BOX(1.5, 0.08, 1.4), '#e0a848', [0, 0.02, 0]));
      for (let i = 0; i < 3; i++) F.add('paint', at(new THREE.ConeGeometry(0.24, 0.02, 3), '#fff2b0', [0, 0.075, 0.36 - i * 0.36], [0, Math.PI, 0]));
      for (const k of [-1, 1]) { F.add('soft', at(leafGeo(), '#70b040', [k * 0.95, 0.02, 0.1], [0, k * 1.2, 0], 1.3)); F.add('thin', bar([k * 0.7, 0, -0.6], [k * 0.7, 0, 0.7], 0.08, '#8a5c34')); }
      base.flush(g); F.flush(flex); flex.position.set(m.x, m.y, m.z); g.add(flex);
      kit.anim.push((t, w) => { const a = w.t - m.hit; flex.rotation.x = !m.hit || a < 0 || a > 1.6 ? Math.sin(t * 2) * 0.015 : a < 0.14 ? -0.5 * a / 0.14 : a < 0.24 ? mix(-0.5, 0.65, (a - 0.14) / 0.1) : 0.65 * Math.cos((a - 0.24) * 14) * Math.exp(-(a - 0.24) * 3.5); });
      return g;
    }
    if (m.type === 'slider') { // 鍋の間を行き来するねこ
      const c = '#e89a40', L = [at(BALL(0.34, 14, 10), c, [0, 0.34, 0], null, [0.95, 1, 1.25]), at(BALL(0.26, 14, 10), c, [0, 0.72, 0.28]), at(BALL(0.14), '#fff0d8', [0, 0.65, 0.48], null, [1.2, 0.8, 0.8]), at(BALL(0.035, 8, 6), '#c85060', [0, 0.69, 0.6]),
        bar([0, 0.35, -0.38], [0.1, 0.85, -0.55], 0.075, c, 7, 0.05), at(BALL(0.08, 8, 6), '#fff0d8', [0.1, 0.87, -0.56])];
      for (const k of [-1, 1]) L.push(at(new THREE.ConeGeometry(0.11, 0.22, 4), c, [k * 0.16, 0.99, 0.26], [0, 0, -k * 0.25]), at(BALL(0.045, 8, 6), '#2a5a30', [k * 0.1, 0.76, 0.51], null, [1, 1.2, 0.6]), at(BALL(0.1, 8, 6), '#fff0d8', [k * 0.17, 0.08, 0.3], null, [1, 0.7, 1.3]), at(new THREE.TorusGeometry(0.31, 0.03, 4, 14, 2.2), '#b86a20', [0, 0.36, k * 0.16], [0, 0, 0.45]));
      B.add('paint', ...L); B.flush(g);
      let yaw = 0, last = 0; kit.anim.push(() => { const dz = m.pz - last; last = m.pz; if (Math.abs(dz) > 0.003) yaw = dz > 0 ? 0 : Math.PI; g.position.set(m.px, m.py, m.pz); g.rotation.y += (yaw - g.rotation.y) * 0.15; });
      return g;
    }
    return null;
  },
  goal(G, kit) { // 星を見る望遠鏡
    const g = new THREE.Group(), B = new Bag(), x = G.x + G.w / 2, z = G.z + G.d / 2, h = G.h;
    for (const k of [0, 1, 2]) { const a = k / 3 * TAU; B.add('thin', bar([x - 1.6 + Math.cos(a) * 0.4, h, z - 0.8 + Math.sin(a) * 0.4], [x - 1.6, h + 1, z - 0.8], 0.05, '#5a3a24')); }
    B.add('thin', bar([x - 1.25, h + 0.8, z - 0.55], [x - 2.3, h + 1.7, z - 1.4], 0.16, '#d8a040', 12, 0.24), at(BALL(0.1), '#3a2418', [x - 1.2, h + 0.77, z - 0.5]));
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; B.add(i % 2 ? 'lamp' : 'paint', i % 2 ? at(BALL(0.08, 8, 6), '#ffd070', [x + Math.cos(a) * 1.25, h + 0.1, z + Math.sin(a) * 1.25]) : at(new THREE.DodecahedronGeometry(0.11), '#c8c0b0', [x + Math.cos(a) * 1.25, h + 0.06, z + Math.sin(a) * 1.25])); }
    B.add('lamp', at(new THREE.TorusGeometry(1.0, 0.035, 6, 48), '#ffc040', [x, h + 0.04, z], [Math.PI / 2, 0, 0]));
    B.flush(g); return g;
  },
  check(c, i) {
    const g = new THREE.Group(), B = new Bag(), [x, z] = c.at || [c.x + c.w / 2, c.z + c.d / 2], h = c.h ?? c.y ?? 0;
    B.add('thin', bar([x - 0.9, h, z - 0.9], [x - 0.9, h + 1.5, z - 0.9], 0.05, '#8a5c34'));
    B.flush(g); const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45).translate(0.37, 0, 0), std({ color: '#c8c0b0', side: THREE.DoubleSide, roughness: 0.8, emissive: '#000' })); flag.position.set(x - 0.9, h + 1.25, z - 0.9); g.add(flag);
    return null;
  },
  build(kit) {
    const { anim } = kit, g = new THREE.Group(), B = new Bag(), R = globalThis.KatamukiStages.find((s) => s.id === "kinoie").ROADS, r = rng(33);
    g.add(sky()); const gnd = new THREE.Group(); g.add(gnd); mood.gnd = gnd; land(gnd, anim); scenery(B); B.flush(gnd, false);
    anim.push((t) => { once('flow').offset.x = -t * 0.7; SKY.t.value = t; });

    // 幹
    for (const [geo, to] of [[trunk(-36, 28.5, 0, 0.1, 12), g], [trunk(-1.5, 6, 1, 0, 14), gnd]]) { const tm = new THREE.Mesh(geo, M.bark()); tm.castShadow = false; tm.receiveShadow = true; tm.frustumCulled = false; to.add(tm); }
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.42, p = onTrunk(a, 1.5, -0.4), q = onTrunk(a + 0.15, -0.6, 4.5), e = onTrunk(a + 0.05, -1.5, 8 + r() * 3); B.add('bark', limb([p, q, e], 1.1, 0.25, '#7a583c', 9, 10)); }
    const low = new Bag(); // 地面と一緒に下がる小物
    // うろとふくろう
    { const a = 0.78, p = onTrunk(a, 14.6, 0.06), q = [0, Math.PI / 2 - a, 0];
      B.add('paint', at(new THREE.CircleGeometry(1.15, 24), '#160c06', p, q, [0.8, 1.2, 1]), at(new THREE.TorusGeometry(1.15, 0.26, 8, 30), '#8a6444', p, q, [0.8, 1.2, 1]));
      const o = onTrunk(a, 14.2, 0.45); B.add('paint', at(BALL(0.5, 14, 10), '#a87c50', o, null, [1, 1.2, 0.8]), at(BALL(0.32), '#e8d4b0', [o[0] + 0.24, o[1] - 0.2, o[2] + 0.24], null, [0.8, 1, 0.8]));
      for (const k of [-1, 1]) { const e = [o[0] + 0.3 - k * 0.19, o[1] + 0.27, o[2] + 0.3 + k * 0.19]; B.add('lamp', at(BALL(0.13, 10, 8), '#ffd860', e)); B.add('paint', at(BALL(0.06, 8, 6), '#160c06', [e[0] + 0.08, e[1], e[2] + 0.08]), at(new THREE.ConeGeometry(0.12, 0.3, 4), '#8a6038', [o[0] - k * 0.26, o[1] + 0.66, o[2] + k * 0.26])); }
    }
    // きのこの段
    for (let i = 0; i < 34; i++) { const a = -0.3 + (i % 3) * 0.75 + r() * 0.2, y = 1 + i * 0.55 + r(), p = onTrunk(a, y, 0.1), s = 0.3 + r() * 0.35; B.add('paint', at(new THREE.SphereGeometry(s, 12, 6, 0, TAU, 0, Math.PI / 2), ['#d87840', '#e8a860', '#c85a38'][i % 3], p, null, [1.2, 0.45, 1.2]), at(new THREE.CircleGeometry(s * 1.2, 12).rotateX(Math.PI / 2), '#f4e4c4', p)); }

    // 道の下の枝と縄
    roadSide(B, R.root, { under: 0.75, drop: 0.95 });
    { const L = roadSide(B, R.ladder, {}); for (const k of [-1, 1]) for (let i = 0; i < L.n; i++) { const a = L.edge(i, k), b = L.edge(i + 1, k); B.add('thin', bar([a[0], a[1] + 0.55, a[2]], [b[0], b[1] + 0.55, b[2]], 0.05, '#e0c488', 5)); if (i % 3 === 0) B.add('thin', bar([a[0], a[1] - 0.2, a[2]], [a[0], a[1] + 0.6, a[2]], 0.045, '#d8b878', 5)); } B.add('bark', limb([onTrunk(1.6, 0.5), [-7, -0.3, 2], [3, 0.3, 6.5], [8, 0.9, 6.7]], 1.3, 0.4, '#8a6444', 10, 24)); }
    { const L = roadSide(B, R.bridge, {}); for (const k of [-1, 1]) { const y = (i) => 10 + 0.85 - Math.sin(i / L.n * Math.PI) * 0.35; for (let i = 0; i < L.n; i++) { const a = L.edge(i, k), b = L.edge(i + 1, k); B.add('thin', bar([a[0], y(i), a[2]], [b[0], y(i + 1), b[2]], 0.055, '#e8cc90', 5)); if (i % 2 === 0) B.add('thin', bar([a[0], a[1] - 0.25, a[2]], [a[0], y(i), a[2]], 0.025, '#d8b878', 4)); } for (const i of [0, L.n]) { const a = L.edge(i, k * 1.08); B.add('bark', bar([a[0], 9, a[2]], [a[0], 11.4, a[2]], 0.16, '#a07850')); B.add('paint', at(BALL(0.18), '#d8503c', [a[0], 11.45, a[2]])); lantern(B, a[0], 11.8, a[2], '#ffb030', 0.9); } } }
    roadSide(B, R.tin, { under: 0.42, drop: 0.72 });
    { const L = roadSide(B, R.gutter, { under: 0.3, drop: 0.62 }); for (const k of [-1, 1]) for (let i = 0; i < L.n; i++) { const a = L.edge(i, k * 0.98), b = L.edge(i + 1, k * 0.98); B.add('tin', bar([a[0], a[1] + 0.32, a[2]], [b[0], b[1] + 0.32, b[2]], 0.11, '#98b8c0', 8)); } }
    roadSide(B, R.logs, { under: 0.5, drop: 0.8 });

    // 踊り場の下の梁と、幹から伸びる枝
    const DECKS = [[15, -2, 6, 5, 0.8], [-7, 11, 5, 4, 4], [-10, 7, 4, 4, 8.5], [3, -9, 7, 6, 10], [-13, -10, 5, 5, 10], [0, -21, 6, 6, 11], [0, -31, 8, 7, 13.5], [-20, -23, 8, 7, 18]];
    DECKS.forEach(([x, z, w, d, h], i) => {
      const cx = x + w / 2, cz = z + d / 2;
      for (const k of [0.15, 0.5, 0.85]) B.add('bark', bar([x - 0.35, h - 0.5, z + d * k], [x + w + 0.35, h - 0.5, z + d * k], 0.2, '#b08860'));
      for (const k of [0.1, 0.9]) B.add('bark', bar([x + w * k, h - 0.74, z - 0.25], [x + w * k, h - 0.74, z + d + 0.25], 0.18, '#a07850'));
      const a = Math.atan2(cz - TRUNK[1], cx - TRUNK[0]), from = onTrunk(a, Math.max(0.2, h - 6), -0.8), far = Math.hypot(cx - from[0], cz - from[2]);
      const mid = [mix(from[0], cx, 0.55) + Math.sin(i * 2.3) * 1.5, mix(from[1], h - 1.6, 0.35) - 0.6, mix(from[2], cz, 0.55) - Math.cos(i * 1.7) * 1.2];
      B.add('bark', limb([from, mid, [cx, h - 1.25, cz], [cx + (cx - from[0]) / far * 2.6, h - 0.8, cz + (cz - from[2]) / far * 2.6]], Math.min(1.6, 0.6 + far * 0.028), 0.22, '#8a6444', 11, 26));
      for (const [kx, kz] of [[0.1, 0.9], [0.9, 0.9], [0.9, 0.1], [0.1, 0.1]]) B.add('bark', limb([[cx, h - 3.2, cz], [mix(cx, x + w * kx, 0.55), h - 2, mix(cz, z + d * kz, 0.55)], [x + w * kx, h - 0.6, z + d * kz]], 0.3, 0.16, '#9a7450', 7, 6));
      B.add('bark', limb([mid, [cx, h - 2.6, cz], [cx, h - 3.2, cz]], 0.35, 0.3, '#8a6444', 8, 6));
    });
    // バケツと缶のやぐら
    { const x = -7.95, z = 11.95;
      B.add('bark', limb([onTrunk(1.9, 6), [-17, 10, 2], [-11.5, 13.2, 9], [x, 13.1, z]], 1.2, 0.28, '#8a6444', 10, 28));
      B.add('paint', at(new THREE.TorusGeometry(0.55, 0.13, 8, 22), '#8a5c30', [x, 12.9, z], [0, Math.PI / 4, 0]), bar([x + 0.45, 13, z + 0.3], [x + 1.35, 6.4, z + 1.3], 0.035, '#e0c488', 4));
      B.add('wood', at(new THREE.CylinderGeometry(0.4, 0.34, 0.75, 14), '#8a5830', [x + 1.35, 6, z + 1.3])); for (let i = 0; i < 6; i++) B.add('paint', at(new THREE.DodecahedronGeometry(0.19), '#a8a498', [x + 1.35 + Math.cos(i) * 0.2, 6.42, z + 1.3 + Math.sin(i) * 0.2]));
      for (const [a, b] of [[[-6.4, 9.6], [-5.6, 11.4]], [[1.2, -6.6], [3.2, -5]]]) { const px = (a[0] + b[0]) / 2, pz = (a[1] + b[1]) / 2; void px; void pz; }
      // 糸電話の線
      const A = [-5.6, 11, 9.3], Z = [2.6, 12.4, -6]; for (let i = 0; i < 16; i++) { const p = (t) => [mix(A[0], Z[0], t), mix(A[1], Z[1], t) - Math.sin(t * Math.PI) * 0.12, mix(A[2], Z[2], t)]; B.add('thin', bar(p(i / 16), p((i + 1) / 16), 0.03, '#fff4dc', 4)); }
      for (const [p, dir] of [[A, -1], [Z, 1]]) { B.add('tin', at(CYL(0.28, 0.28, 0.5, 16), '#d8dce0', p, [dir * 1.1, -0.45, 0])); B.add('paint', at(CYL(0.29, 0.29, 0.18, 16), '#d8503c', p, [dir * 1.1, -0.45, 0])); B.add('bark', bar([p[0] + dir * 0.2, p[1] - 4, p[2] + dir * 0.6], [p[0], p[1] - 0.2, p[2]], 0.14, '#9a7450')); }
    }

    // 合言葉の扉(根もとの門)
    { const y = 0, z = 16.8;
      for (const k of [-1, 1]) { B.add('bark', limb([[5.5 + k * 3, -1.2, z + 0.4], [5.5 + k * 2.1, 1.4, z], [5.5 + k * 1.5, 2.8, z], [5.5, 3.25, z]], 0.55, 0.3, '#8a6444', 9, 14)); lantern(B, 5.5 + k * 1.55, 1.7, z + 0.5, '#ffb030'); }
      B.add('wood', at(BOX(1.35, 2.2, 0.14), '#3f8a78', [3.45, 1.15, z + 0.85], [0, -1.15, 0])); for (const q of [0.55, 1.75]) B.add('paint', at(BOX(1.38, 0.13, 0.17), '#c89a40', [3.45, q, z + 0.85], [0, -1.15, 0]));
      B.add('wood', at(BOX(2.1, 0.62, 0.1), '#e8c890', [5.5, 3.3, z + 0.35])); for (let i = 0; i < 4; i++) B.add('paint', at(new THREE.CircleGeometry(0.16, i + 3), ['#d8503c', '#3a70b0', '#e8a820', '#3f8a50'][i], [4.82 + i * 0.45, 3.3, z + 0.42]));
      for (const [x, zz, s] of [[2.6, 18.6, 1], [3.1, 19.5, 0.65], [8.4, 17.8, 0.85], [8.1, 23, 0.7]]) B.add('paint', at(CYL(0.1 * s, 0.14 * s, 0.55 * s), '#f4ead0', [x, y + 0.27 * s, zz]), at(new THREE.SphereGeometry(0.38 * s, 16, 8, 0, TAU, 0, Math.PI / 2), '#d8403a', [x, y + 0.5 * s, zz]), ...[0, 1, 2, 3].map((i) => at(BALL(0.06 * s, 8, 6), '#fff6e8', [x + Math.cos(i * 1.7) * 0.24 * s, y + 0.78 * s, zz + Math.sin(i * 1.7) * 0.24 * s])));
      kid(B, 2.8, 0, 22.4, 1.2, { shirt: '#f0b030', hat: '#e8d090', wave: 1 });
    }
    // バケツ乗り場の樽の小屋
    hut(B, -3.6, 4, 9.2, { w: 2.2, d: 2.2, h: 1.6, kind: 'barrel', roof: 'cone', rc: '#3f8a78', shadow: 1 });
    kid(B, -3.1, 4, 14.4, 2.6, { shirt: '#4a90d0', pig: true, hair: '#5a3018' });
    // 船の窓の小屋
    hut(B, -12, 8.5, 7.4, { w: 2.6, d: 2.4, kind: 'ship', wall: '#3a78a8', roof: 'shed', rc: '#e8e0d0', door: '#e8a830', shadow: 1 });
    B.add('paint', at(new THREE.TorusGeometry(0.42, 0.11, 8, 20), '#e8503c', [-10.6, 9.4, 8.2], [0, Math.PI / 2, 0]));
    // 布屋根の台所
    hut(B, 8.4, 10, -10.7, { w: 2.8, d: 2.0, h: 1.5, wall: '#e0b070', roof: 'cloth', rc: '#d8503c', door: '#7a5030', shadow: 2 });
    for (const [x, z, s, c] of [[9.2, -3.6, 1, '#c86838'], [9.4, -8.6, 0.8, '#b8c0c8'], [5.4, -8.6, 0.6, '#3a6a9a']]) B.add('paint', at(CYL(0.42 * s, 0.34 * s, 0.55 * s, 16), c, [x, 10 + 0.28 * s, z]), at(new THREE.TorusGeometry(0.42 * s, 0.05 * s, 6, 18), '#e8e0d0', [x, 10 + 0.56 * s, z], [Math.PI / 2, 0, 0]), at(BALL(0.1 * s), '#3a2418', [x, 10 + 0.66 * s, z]));
    // 帆布の屋根の下で肩を寄せる子ども二人と犬
    { const y = 10;
      B.add('wood', at(BOX(3.8, 0.14, 2.0), '#a87848', [4.3, y - 0.08, -9.9]));
      for (const [x, z, h] of [[2.45, -10.8, 1.75], [6.15, -10.8, 1.75], [2.45, -8.9, 2.25], [6.15, -8.9, 2.25]]) B.add('bark', bar([x, y - 0.4, z], [x, y + h, z], 0.08, '#9a7450'));
      const n = 8; for (let i = 0; i < n; i++) { const c = new THREE.PlaneGeometry(3.9 / n, 2.3, 1, 6).rotateX(-Math.PI / 2), P = c.attributes.position; for (let v = 0; v < P.count; v++) { const q = P.getZ(v) / 1.15; P.setY(v, q * 0.28 + (1 - q * q) * 0.22); } c.computeVertexNormals(); B.add('soft', at(c, i % 2 ? '#f0e0b8' : '#e0b868', [2.4 + (i + 0.5) * 3.9 / n, y + 1.98, -9.85])); }
      kid(B, 3.55, y, -9.55, 0.6, { shirt: '#f0c030', sit: true, s: 1.4 }); kid(B, 4.45, y, -9.75, 0.75, { shirt: '#f4f0e4', hair: '#241408', pants: '#8a4a30', pig: true, sit: true, s: 1.3 }); dog(B, 5.35, y, -9.4, 0.55);
      lantern(B, 2.7, y + 1.55, -9.2, '#ffd070');
    }
    // 丸い切り株の床と色布の敷物
    { const cx = 6.7, cz = -6, R = 4.5;
      B.add('stump', at(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), '#e8c088', [cx, 9.95, cz]));
      B.add('bark', at(new THREE.CylinderGeometry(R, R * 0.86, 1.1, 40, 1, true), '#9a7450', [cx, 9.4, cz]));
      [['#d8503c', 1.7], ['#f4e8d0', 1.42], ['#3a78a8', 1.14], ['#f0c040', 0.84], ['#d8503c', 0.52], ['#4a8a68', 0.24]].forEach(([c, q], i) => B.add('paint', at(new THREE.CircleGeometry(q, 32).rotateX(-Math.PI / 2), c, [6.2, 10.012 + i * 0.004, -5.6])));
    }
    // 見張り台は樽の底
    { const cx = -16, cz = -19.5, R = 5.3;
      B.add('stump', at(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), '#c87c40', [cx, 18.006, cz]));
      for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; B.add('wood', bar([cx + Math.sin(a) * R, 18, cz + Math.cos(a) * R], [cx + Math.sin(a) * R * 0.82, 15.6, cz + Math.cos(a) * R * 0.82], 0.46, ['#b8743c', '#a0602c', '#c88448'][i % 3], 5)); }
      for (const [y, q] of [[17.6, 0.975], [16.2, 0.875]]) B.add('paint', at(new THREE.TorusGeometry(R * q + 0.42, 0.11, 6, 48), '#50505a', [cx, y, cz], [Math.PI / 2, 0, 0]));
    }
    // 本の小屋: 屋根裏の三角屋根、本棚、毛布
    { const y = 10, x = -12.1;
      for (const k of [-1, 1]) B.add('wood', at(BOX(2.1, 0.1, 3.4), k < 0 ? '#3a5a78' : '#4a708c', [x + k * 0.82, y + 2.65, -8.9], [0, 0, -k * 0.66]));
      B.add('wood', at(new THREE.ShapeGeometry(new THREE.Shape([[-1.6, 0], [1.6, 0], [0, 1.25]].map((q) => new THREE.Vector2(...q)))), '#a86a58', [x, y + 2.0, -10.5]));
      for (const k of [-1, 1]) for (const z of [-10.4, -7.3]) B.add('bark', bar([x + k * 1.6, y, z], [x + k * 1.6, y + 2.05, z], 0.09, '#8a6444'));
      for (const k of [-1, 1]) B.add('thin', bar([x + k * 1.7, y + 2.0, -7.2], [x, y + 3.3, -7.2], 0.07, '#d8a860'));
      B.add('wood', at(BOX(2.7, 2.0, 0.16), '#6a4028', [x, y + 1.0, -10.55]));
      for (let j = 0; j < 3; j++) { B.add('wood', at(BOX(2.6, 0.08, 0.36), '#c89050', [x, y + 0.18 + j * 0.62, -10.32])); for (let i = 0; i < 14; i++) B.add('paint', at(BOX(0.13, 0.34 + (i * 7 + j) % 3 * 0.07, 0.26), ['#d8503c', '#3a70b0', '#e8a820', '#3f8a50', '#f4ead0'][(i + j * 2) % 5], [x - 1.17 + i * 0.18, y + 0.42 + j * 0.62, -10.28], [0, 0, i % 6 === 5 ? 0.3 : 0])); }
      for (const [bx, bz, w, d, c, ry] of [[-12.0, -6.3, 1.7, 1.5, '#d8503c', 0.25], [-11.8, -9.0, 1.3, 1.2, '#e8b040', -0.2], [-9.3, -5.7, 1.4, 1.1, '#4a8a9a', 0.5]]) { B.add('paint', at(BOX(w, 0.035, d), c, [bx, y + 0.025, bz], [0, ry, 0])); for (const k of [-1, 0, 1]) B.add('paint', at(BOX(w + 0.02, 0.04, 0.1), '#f4ead0', [bx + Math.sin(ry) * k * d * 0.3, y + 0.028, bz + Math.cos(ry) * k * d * 0.3], [0, ry, 0])); }
      B.add('soft', at(BALL(0.42, 12, 8), '#f4ead0', [-12.4, y + 0.14, -7], null, [1, 0.35, 0.7])); lantern(B, -10.7, y + 2.0, -7.3, '#ffd070');
    }
    // 根もとの台は大きな切り株
    B.add('bark', at(new THREE.CylinderGeometry(3.25, 4.6, 36, 22, 6, true), '#8a6848', [5.5, -18.2, 20.5]));
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.4; low.add('bark', limb([[5.5 + Math.cos(a) * 3, 0, 20.5 + Math.sin(a) * 3], [5.5 + Math.cos(a) * 5, -0.8, 20.5 + Math.sin(a) * 5], [5.5 + Math.cos(a + 0.3) * 8, -1.5, 20.5 + Math.sin(a + 0.3) * 8]], 1.0, 0.1, '#80603e', 8, 10)); }
    // シダ
    { const fr = rng(52); for (const [x, y, z, s, to] of [[0.6, -1.2, 19, 1.3, low], [0.4, -1.2, 23.5, 1, low], [11, -1.2, 21, 1.4, low], [11.5, -1.2, 16.5, 1.1, low], [8, -1.2, 27, 1, low], [1, -1.2, 9, 1.2, low], [19, -1.2, 12, 1.3, low], [20, -1.2, 1, 1.1, low], [2.5, 0, 17.6, 0.45, B], [8.5, 0, 17.6, 0.55, B], [2.5, 0, 23.4, 0.5, B]]) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + fr(), pt = (t) => [x + Math.cos(a) * t * 1.7 * s, y + Math.sin(t * 2.4) * 1.1 * s, z + Math.sin(a) * t * 1.7 * s];
        for (let i = 0; i < 6; i++) { const q = pt(i / 6), e = pt((i + 1) / 6); to.add('thin', bar(q, e, 0.025 * s, '#4a7a2a', 3)); for (const k2 of [-1, 1]) to.add('soft', at(leafGeo(), k % 2 ? '#5aa838' : '#3f8a34', [q[0] - Math.sin(a) * k2 * 0.2 * s, q[1], q[2] + Math.cos(a) * k2 * 0.2 * s], [0, -a + k2 * 1.2, 0], (0.55 - i * 0.06) * s)); } } }
    // 切り株の腰かけ
    for (const [x, z, s] of [[8.4, 19.6, 1], [2.7, 21.2, 0.8]]) B.add('bark', at(CYL(0.45 * s, 0.6 * s, 0.6 * s, 12), '#8a6444', [x, 0.3 * s, z])), B.add('stump', at(new THREE.CircleGeometry(0.45 * s, 14).rotateX(-Math.PI / 2), '#e8c088', [x, 0.61 * s, z]));
    // 幹をらせんに巻く階段
    for (let i = 0; i < 84; i++) { const a = -2.2 + i * 0.19, y = -1 + i * 0.24, q = onTrunk(a, y, 0.9); B.add('wood', at(BOX(2.0, 0.16, 0.8), i % 2 ? '#e8bc78' : '#d0a060', q, [0, -a, 0]));
      if (i % 2 === 0) { const e = onTrunk(a, y, 1.8), n = onTrunk(a + 0.38, y + 0.48, 1.8); B.add('thin', bar(e, [e[0], y + 1, e[2]], 0.06, '#c89858', 4), bar([e[0], y + 1, e[2]], [n[0], y + 1.48, n[2]], 0.05, '#f0d8a0', 4)); } }
    { const H = new Bag(), sapling = new THREE.Group(); mood.hero = sapling; g.add(sapling);
      H.add('bark', limb([[-2.6, -2, 5], [-3, 8, 4.6], [-2.2, 20, 4], [-4, 40, 1]], 3.1, 1.9, '#8a6444', 18, 14));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; H.add('bark', limb([[-2.6 + Math.cos(a) * 1.5, 3.2, 5 + Math.sin(a) * 1.5], [-2.6 + Math.cos(a) * 4, -0.4, 5 + Math.sin(a) * 4], [-2.6 + Math.cos(a + 0.35) * 7, -1.6, 5 + Math.sin(a + 0.35) * 7]], 1.2, 0.12, '#80603e', 7, 8)); }
      for (let i = 0; i < 40; i++) { const y = -1 + i * 0.22, a = i * 2.4; H.add('soft', at(leafGeo(), i % 2 ? '#4a8a34' : '#68a838', [-2.6 + Math.cos(a * 0.3) * 0.6 + 2.5 + Math.sin(i) * 0.3, y, 5 + Math.sin(a * 0.3) * 0.6 + 2.4], [1.2, 0.8 + Math.sin(a), 0], 0.55)); }
      H.flush(sapling, false); }
    // 支え柱をらせんに昇る道
    { const cx = -11.5, cz = 15; B.add('bark', at(CYL(0.8, 1.0, 42, 12), '#8a6444', [cx, -14, cz]));
      for (let i = 0; i < 90; i++) { const a = -0.6 - i * 0.24, y = 5.6 - i * 0.34, q = [cx + Math.cos(a) * 1.9, y, cz + Math.sin(a) * 1.9];
        B.add('wood', at(BOX(2.1, 0.16, 0.66), i % 2 ? '#f0c884' : '#d4a466', q, [0, -a, 0]));
        const e = [cx + Math.cos(a) * 2.9, y, cz + Math.sin(a) * 2.9], n = [cx + Math.cos(a - 0.48) * 2.9, y - 0.68, cz + Math.sin(a - 0.48) * 2.9];
        if (i % 2 === 0) B.add('thin', bar(e, [e[0], y + 0.9, e[2]], 0.07, '#c89858', 4), bar([e[0], y + 0.9, e[2]], [n[0], n[1] + 0.9, n[2]], 0.06, '#f4dca0', 4)); }
      B.add('wood', at(new THREE.ConeGeometry(1.7, 1.3, 9), '#4a8a74', [cx, 7.8, cz]));
      B.add('thin', bar([cx, 8.3, cz], [cx, 10, cz], 0.06, '#8a6444', 4)); B.add('paint', at(BOX(0.8, 0.45, 0.04), '#d8503c', [cx + 0.42, 9.7, cz]));
      B.add('wood', bar([-9.6, 5.3, 13.9], [-7, 4, 12.6], 0.35, '#d4a466', 6)); }
    // バケツの踊り場から地面まで垂れる縄ばしご
    { const x = -3.9, z = 15.35; for (const k of [-1, 1]) B.add('thin', bar([x + k * 0.55, 4.3, z - 0.3], [x + k * 0.55, -34, z + 0.6], 0.06, '#f0d498', 5)); for (let i = 0; i < 70; i++) { const y = 3.8 - i * 0.52; B.add('wood', at(BOX(1.35, 0.11, 0.2), i % 2 ? '#d8a060' : '#c08848', [x, y, z - 0.3 + (4.3 - y) / 38.3 * 0.9])); } }
    // 本の小屋とハンモック
    hut(B, -14.8, 10, -9.2, { w: 2.6, d: 2.6, h: 1.9, wall: '#8a4a5a', rc: '#3a5a78', door: '#c89050', shadow: 1 });
    for (let i = 0; i < 16; i++) B.add('paint', at(BOX(0.5 - (i % 3) * 0.05, 0.13, 0.38), ['#d8503c', '#3a70b0', '#e8a820', '#3f8a50'][i % 4], [-12.55 + (i > 7 ? 0.62 : 0), 10.08 + (i % 8) * 0.135, -5.5], [0, r() * 0.5 - 0.25, 0]));
    { const a = [-13.4, 11.7, -5.6], b = [-13.4, 11.7, -2.2];
      const hg = new THREE.PlaneGeometry(1.1, 3.4, 4, 12).rotateX(-Math.PI / 2), P = hg.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getZ(i) / 1.7; P.setY(i, t * t * 0.9 + (P.getX(i) / 0.55) ** 2 * 0.22); } hg.computeVertexNormals();
      B.add('soft', at(hg, '#e8a030', [-13.4, 10.8, -3.9]));
      for (const e of [a, b]) B.add('bark', bar([e[0], 9, e[2]], [e[0], 11.9, e[2]], 0.13, '#9a7450'));
      B.add('paint', at(BALL(0.27, 16, 12), '#f4c8a0', [-13.4, 11.12, -4.8]), at(BALL(0.29, 14, 8), '#3a2418', [-13.4, 11.16, -4.92], null, [1, 0.9, 0.9]), at(BALL(0.4, 14, 10), '#6aa0d8', [-13.4, 10.98, -3.8], null, [0.9, 0.6, 2]));
      for (const k of [-1, 1]) B.add('paint', at(new THREE.TorusGeometry(0.05, 0.012, 4, 8, Math.PI), '#3a2418', [-13.4 + k * 0.1, 11.33, -4.64], [-0.7, 0, Math.PI]));
    }
    // トタンの軒下。子どもと犬が雨宿り
    { const x = -5.2, y = 10.7, z = -20.6;
      B.add('wood', at(BOX(3.6, 0.16, 2.4), '#8a5c38', [x, y - 0.08, z])); B.add('wood', at(BOX(3.6, 2.1, 0.12), '#7a6a58', [x, y + 1.05, z - 1.15]));
      for (const k of [-1, 1]) B.add('bark', bar([x + k * 1.7, y, z - 0.7], [x + k * 1.7, y + 2.1, z - 0.9], 0.1, '#8a6444'));
      B.add('tin', at(BOX(4, 0.09, 1.9), '#c85a44', [x, y + 2.22, z - 0.55], [0.2, 0, 0]));
      B.add('paint', at(new THREE.ConeGeometry(0.5, 1.1, 10), '#f0c030', [x - 0.3, y + 1.15, z - 0.95]), at(BALL(0.26), '#f0c030', [x - 0.3, y + 1.75, z - 0.95]));
      for (const k of [0.45, 0.85]) B.add('paint', at(CYL(0.14, 0.14, 0.45, 10), '#d8403a', [x + k, y + 0.23, z - 0.5]), at(BALL(0.17), '#d8403a', [x + k, y + 0.08, z - 0.36], null, [1, 0.6, 1.3]));
      lantern(B, x - 1.35, y + 1.6, z - 0.5, '#ffd070');
      for (const k of [-1, 1]) B.add('bark', limb([onTrunk(1.0, 6), [x - 4, y - 2.6, z - 1], [x + k, y - 0.3, z]], 0.6, 0.18, '#8a6444'));
      // たる(雨水)と、といの出口
      B.add('wood', at(new THREE.CylinderGeometry(0.55, 0.48, 1.2, 16), '#9a6434', [1.7, 10.2, -20.6])); B.add('paint', at(new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2), '#5ab0e8', [1.7, 10.82, -20.6]), bar([0.3, 11.4, -18.9], [1.7, 11.1, -20.4], 0.12, '#98b8c0'));
    }
    // ばねの枝の脇のてるてる坊主
    for (let i = 0; i < 4; i++) { const x = 5.5, z = -18.2 + i * 0.7; B.add('thin', bar([x, 13, z], [x, 12.55, z], 0.015, '#4a3420', 4), at(BALL(0.17), '#fbf8f0', [x, 12.42, z]), at(new THREE.ConeGeometry(0.22, 0.4, 10), '#fbf8f0', [x, 12.12, z]), at(BALL(0.025, 6, 5), '#241408', [x + 0.15, 12.46, z + 0.06]), at(BALL(0.025, 6, 5), '#241408', [x + 0.06, 12.46, z + 0.15])); }
    B.add('thin', bar([5.5, 13, -19], [5.5, 13, -15.2], 0.03, '#e0c488', 4)); B.add('bark', bar([5.5, 10.6, -19], [5.5, 13.1, -19], 0.1, '#8a6444'));
    // 天幕の小屋
    { const x = 5.6, y = 13.5, z = -33;
      B.add('wood', at(BOX(3, 0.16, 2.6), '#9a6a40', [x, y - 0.08, z])); B.add('soft', at(new THREE.ConeGeometry(1.7, 2.3, 7, 1, true), '#e8d8b0', [x, y + 1.15, z])); B.add('win', at(new THREE.CircleGeometry(0.55, 3), '#ffc060', [x + 0.9, y + 0.55, z + 0.9], [-0.62, Math.PI / 4, 0])); B.add('paint', at(BALL(0.12), '#d8503c', [x, y + 2.35, z]));
      kid(B, 2.2, y, -30.3, 0.2, { shirt: '#60b060', hair: '#5a3018', sit: true }); kid(B, 3.2, y, -30.4, -0.1, { shirt: '#e870a0', pig: true, sit: true });
      B.add('bark', limb([onTrunk(0.4, 8), [x - 3, y - 3, z], [x, y - 0.3, z]], 0.8, 0.25, '#8a6444'));
    }
    // 見張り台: 子ども二人と旗
    kid(B, -18.8, 18, -18, 0.9, { shirt: '#e8604a' }); kid(B, -17.9, 18, -17.1, 0.6, { shirt: '#4a90d0', pig: true, wave: 1, s: 0.9 });
    B.add('bark', bar([-19.6, 18, -22.6], [-19.6, 22.6, -22.6], 0.1, '#8a6444')); { const s = new THREE.Shape([[0, 0], [1.6, -0.45], [0, -0.9]].map((p) => new THREE.Vector2(...p))); B.add('soft', at(new THREE.ShapeGeometry(s), '#d8403a', [-19.55, 22.5, -22.6], [0, -0.6, 0])); }
    { const x = -13.8, z = -18.4;
      for (let i = 0; i < 6; i++) B.add('soft', at(new THREE.PlaneGeometry(0.34, 1.7).rotateX(-Math.PI / 2), i % 2 ? '#d8503c' : '#f4ead0', [x - 0.85 + i * 0.34, 18.02, z]));
      for (const [dx, dz, c] of [[-0.4, -0.2, '#e8a860'], [0.1, 0.3, '#f4c070'], [0.5, -0.3, '#d87840']]) B.add('paint', at(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12), c, [x + dx, 18.08, z + dz]));
      B.add('lamp', at(CYL(0.16, 0.16, 0.36), '#ffe890', [x + 0.75, 18.2, z + 0.4])); B.add('paint', at(CYL(0.18, 0.18, 0.08), '#8a5c30', [x + 0.75, 18.42, z + 0.4])); GLOW.push(x + 0.75, 18.25, z + 0.4);
    }
    // 飾りの小屋(高い枝の上)
    const far = new Bag();
    for (const [x, y, z, o] of [[-24, 9, -13, { kind: 'planks', wall: '#c8a048', rc: '#4a7a4a', shadow: 1 }], [-9, 21, -38, { kind: 'ship', wall: '#b8584a', roof: 'cone', rc: '#e0b860', shadow: 1 }], [-35, 17, -16, { kind: 'barrel', roof: 'cloth', rc: '#3a78a8', shadow: 2 }], [-27, 25, -20, { w: 2, d: 2, wall: '#7a9a6a', rc: '#c8583c', shadow: 1 }], [-12, 6, -30, { wall: '#d0c0a0', roof: 'shed', rc: '#6a8a9a', shadow: 2 }]]) {
      hut(far, x, y, z, o);
      B.add('bark', limb([onTrunk(Math.atan2(z - TRUNK[1], x - TRUNK[0]), y - 6, -0.8), [mix(TRUNK[0], x, 0.6), y - 2.5, mix(TRUNK[1], z, 0.6)], [x, y - 0.55, z], [x + (x - TRUNK[0]) * 0.18, y + 0.2, z + (z - TRUNK[1]) * 0.18]], 1.1, 0.2, '#8a6444', 10, 20));
      string(far, [x, y + 1.9, z], onTrunk(Math.atan2(z - TRUNK[1], x - TRUNK[0]) + 0.6, y + 3.4), 1.2, 6);
    }
    far.flush(g, false);
    // 道沿いのランタン
    const lights = new Bag();
    string(lights, [21.3, 2.6, -2], [21.3, 2.6, 3], 0.5, 4); string(lights, [-2, 5.8, 15.4], [-7, 5.6, 15.4], 0.5, 4); string(lights, [10, 12, -9.3], [3, 12.4, -9.3], 0.7, 5);
    string(lights, [0.2, 13, -21.4], [6, 13, -21.4], 0.6, 5); string(lights, [-13, 12.2, -10.3], [-8, 12.2, -10.3], 0.5, 4); string(lights, [8.4, 15.6, -31], [0, 15.8, -31.4], 0.8, 6); string(lights, [-20.3, 20.3, -23], [-12, 20.3, -23], 0.7, 6);
    lights.flush(g, false);
    for (const [x, y, z] of [[21.2, 0.8, -2], [-2, 4, 15.4], [-7, 4, 15.4], [6, 11, -21.4], [8.4, 13.5, -31], [-20.3, 18, -23], [-12, 18, -23]]) B.add('bark', bar([x, y - 0.5, z], [x, y + (x === 21.2 ? 1.9 : 2.3), z], 0.09, '#9a7450'));
    B.flush(g);

    // 葉の固まり。道の手前をふさがないよう、幹の側と下に置く
    const clumps = [], cr = rng(8);
    for (let i = 0; i < 150; i++) {
      const a = cr() * TAU, q = Math.sqrt(cr()), x = TRUNK[0] + Math.cos(a) * q * 17, z = TRUNK[1] + Math.sin(a) * q * 17, y = 25 + cr() * 9 - q * q * 8, s = 1.6 + cr() * 2;
      if (x > -22 && z > -25 && y < 27) continue;
      clumps.push([x, y, z, s]);
    }
    for (const [x, y, z, s] of [[-31, 12, -18, 2.6], [-33, 15, -12, 2], [-16, 13, -40, 2.8], [-6, 17, -41, 2.4], [-35, 22, -30, 3.2], [-18, 8, -44, 3], [2, 19, -40, 2], [-30, 6, -6, 2.4], [-24, 4, 2, 2], [-38, 9, -24, 2.8], [-2, 9, -38, 2.6], [12, 11, -36, 2.2],
      [-15, 1.5, 5, 1.6], [-17, 2, -2, 2], [-4, 1, -2, 1.4], [8, 6, -16, 1.5], [12, 5.5, -13, 1.2], [-9, 5, -17, 1.8]]) clumps.push([x, y, z, s], [x + s, y - 0.4, z - s * 0.6, s * 0.7]);
    { const mr = rng(61); for (const [dx, dz, h] of [[18, 0.5, 0.8], [-4.5, 13, 4], [-8, 9, 8.5], [6, -6, 10], [-10.5, -7.5, 10], [3, -18, 11], [4, -28, 13.5], [-16, -19, 18]]) for (let i = 0; i < 6; i++) { const y = h - 5 - mr() * 11, x = dx + mr() * 20 - 8, z = dz + mr() * 20 - 8; if (y > -0.5) clumps.push([x, y, z, 1.1 + mr() * 1.3]); else clumps.push([x - 8, -0.5 + mr() * 3, z - 8, 1.2]); } }
    const floor = [...[...kit.lv.cells.values()].map((c) => [c.x + 0.5, c.h[0], c.z + 0.5]), ...kit.lv.sheets.flatMap((s) => s.pts)];
    const views = [V3(1, 0.98, 1).normalize(), V3(1, 0.42, 1).normalize()];
    const hides = ([x, y, z, s]) => floor.some((p) => views.some((view) => { const d = V3(x - p[0], y - p[1] - 0.4, z - p[2]), along = d.dot(view); return along > 0 && d.addScaledVector(view, -along).length() < s + 0.8; }));
    const leaves = clumps.filter((c) => !hides(c));
    foliage(g, leaves, anim);
    { const lamps = new Bag(), lr = rng(27), front = leaves.filter(([x, , z]) => x + z > TRUNK[0] + TRUNK[1] - 4);
      for (let i = 0; i < 55; i++) { const [x, y, z, s] = front[(lr() * front.length) | 0]; lantern(lamps, x + s * 0.55, y - s * (0.2 + lr() * 0.4), z + s * 0.55, ['#ffb030', '#ff8840', '#ffe070'][i % 3], 0.9); }
      lamps.flush(g, false);
    }
    // 手前の大きな葉。低い所は草むら、高い所は幹から伸びる枝先
    { const big = new Bag(), tuft = new Bag(), lr = rng(4);
      for (const [x, y, z, s] of [[12.5, -0.5, 20, 1.5], [20.5, -0.4, 7, 1.7], [-11, 5.2, 17, 1.7], [-13, 9.8, 11, 1.5], [12.5, 11.4, -2, 1.4], [-16.5, 11.8, -1, 1.5], [9.5, 12.6, -19, 1.3], [10, 15, -26, 1.3], [-3, -0.6, 22, 1.4], [11, -0.6, 26, 1.8], [-1, -0.6, 10, 1.3], [19, -0.6, 17, 1.5]]) {
        for (let i = 0; i < 18; i++) { const a = i / 18 * TAU * 2 + lr(), q = 0.3 + lr() * 0.9; (y > 1 ? big : tuft).add('soft', at(leafGeo(), ['#4e9030', '#68a838', '#3c7a2c', '#86b840'][i % 4], [x + Math.cos(a) * q, y + (1.3 - q) * 0.7 + lr() * 0.3, z + Math.sin(a) * q], [lr() * 0.5 - 0.25, -a + Math.PI / 2, lr() * 0.5 - 0.25], s * (0.55 + lr() * 0.45))); }
        if (y > 1) big.add('bark', limb([onTrunk(Math.atan2(z - TRUNK[1], x - TRUNK[0]), Math.max(0.2, y - 11), -0.8), [mix(TRUNK[0], x, 0.55), y - 8, mix(TRUNK[1], z, 0.55)], [mix(TRUNK[0], x, 0.92), y - 4, mix(TRUNK[1], z, 0.92)], [x, y - 0.1, z]], 0.7, 0.07, '#8a6444', 7, 14));
      }
      big.flush(g, false); tuft.flush(gnd, false);
    }
    // 地をはう太い根と、合言葉の広場の小物
    { const root = new Bag(), rr = rng(12);
      for (const [pts, w] of [[[[-19, 0.4, -24], [-10, -0.6, -6], [-6, -0.9, 8], [-1, -1.1, 17], [-3, -1.7, 27]], 1.5], [[[-18, 0.2, -28], [-3, -0.7, -14], [9, -0.9, -4], [11, -1.1, 6], [9, -1.7, 14]], 1.3], [[[-21, 0, -25], [-18, -0.7, -8], [-19, -0.9, 6], [-15, -1.1, 18], [-18, -1.7, 27]], 1.4], [[[-6, -0.9, 8], [1, -0.9, 13], [3, -0.6, 18], [4, -1.5, 25]], 0.7], [[[9, -0.9, -4], [8, -1, 9], [10, -0.7, 19], [15, -1.6, 24]], 0.6]]) low.add('bark', limb(pts, w, 0.12, '#80603e', 9, 24));
      for (const [x, z] of [[2, 17], [9, 17], [2, 24], [9, 24]]) { const ox = x < 5 ? -1 : 1, oz = z < 20 ? -1 : 1; root.add('bark', limb([[x - ox * 1.2, -0.45, z - oz * 1.2], [x + ox * 0.2, -0.3, z + oz * 0.2], [x + ox * 1.6, -1.1, z + oz * 1.1], [x + ox * 3.2, -1.6, z + oz * 1.7]], 0.55, 0.12, '#8a6444', 8, 10)); }
      for (let i = 0; i < 9; i++) { const x = 5.6 + Math.sin(i * 1.9) * 1.3, z = 23 - i * 0.65; root.add('bark', at(CYL(0.42 - rr() * 0.12, 0.44, 0.07, 12), '#d8a868', [x, 0.02, z]), at(new THREE.TorusGeometry(0.2, 0.02, 4, 14), '#8a6034', [x, 0.065, z], [Math.PI / 2, 0, 0])); }
      root.add('wood', at(BOX(0.8, 0.7, 0.8), '#b88450', [8, 0.35, 22.6], [0, 0.4, 0]), at(BOX(0.6, 0.5, 0.6), '#a87440', [8.1, 0.95, 22.7], [0, -0.2, 0]));
      for (let i = 0; i < 100; i++) { const x = -8 + rr() * 26, z = 6 + rr() * 24; if (x > 1 && x < 10 && z > 15 && z < 25) continue; const h = 0.4 + rr() * 0.6; low.add('soft', at(CYL(0.02, 0.02, h, 3), '#4a8a30', [x, -1.1 + h / 2, z]), at(BALL(0.12, 6, 4), ['#fff6e0', '#ffd23d', '#ff7a8a', '#b08aff'][i % 4], [x, -1.1 + h, z], null, [1, 0.6, 1])); }
      // 草原の庭: 畑、ひまわり、洗濯物、タイヤのぶらんこ、赤い荷車、犬小屋
      const G0 = -1.0;
      for (let j = 0; j < 4; j++) { const z = 3.2 + j * 0.9; low.add('paint', at(BOX(4.6, 0.16, 0.55), '#7a5030', [-7.5, G0, z])); for (let i = 0; i < 9; i++) low.add('paint', at(BALL(0.2, 7, 5), j % 2 ? '#e8503c' : '#98c848', [-9.6 + i * 0.52, G0 + 0.22, z], null, [1, 0.9, 1])); }
      for (let i = 0; i < 11; i++) { const x = 9.5 + (i % 4) * 0.9 + rr() * 0.4, z = 4 + i * 0.55, h = 1.5 + rr() * 0.8; low.add('paint', at(CYL(0.05, 0.05, h, 4), '#4a7a2a', [x, G0 + h / 2 - 0.2, z])); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; low.add('soft', at(new THREE.CircleGeometry(0.14, 5).rotateX(-0.9), '#ffc820', [x + Math.cos(a) * 0.3, G0 + h - 0.2 + Math.sin(a) * 0.18, z + Math.sin(a) * 0.2])); } low.add('paint', at(BALL(0.18, 8, 6), '#6a3a18', [x, G0 + h - 0.2, z + 0.05])); }
      for (const x of [-4.5, 2.5]) low.add('wood', at(CYL(0.09, 0.11, 2.6, 6), '#a87850', [x, G0 + 1.1, -1.5]));
      low.add('thin', bar([-4.5, G0 + 2.3, -1.5], [2.5, G0 + 2.3, -1.5], 0.025, '#f4ead8', 4));
      ['#e8604a', '#4a90d0', '#f4f0e4', '#f0c030', '#60b060'].forEach((c, i) => { const x = -3.7 + i * 1.3; low.add('soft', at(new THREE.PlaneGeometry(0.85, i % 2 ? 1.1 : 0.8), c, [x, G0 + 2.3 - (i % 2 ? 0.56 : 0.41), -1.5], [0.12, 0, 0])); for (const k of [-1, 1]) if (!(i % 2)) low.add('soft', at(new THREE.PlaneGeometry(0.3, 0.55), c, [x + k * 0.55, G0 + 2.0, -1.5], [0, 0, k * 0.7])); });
      low.add('paint', at(new THREE.TorusGeometry(0.75, 0.3, 8, 20), '#2a2a30', [11.5, G0 + 1.1, 14], [0, 0.8, 0]), bar([11.5, G0 + 1.8, 14], [11.5, G0 + 6, 14], 0.04, '#e0c488', 4));
      low.add('bark', limb([[5, -1.2, 9], [8, 3.5, 11], [10, 5.2, 13], [12.4, 5, 14.6]], 0.55, 0.12, '#8a6444', 8, 14));
      low.add('paint', at(BOX(1.9, 0.6, 1.1), '#d8403a', [1, G0 + 0.55, 15], [0, 0.5, 0])); for (const [x, z] of [[0.1, 14.9], [1.3, 14.2], [0.7, 15.9], [1.9, 15.2]]) low.add('paint', at(new THREE.TorusGeometry(0.24, 0.1, 6, 12), '#2a2a30', [x, G0 + 0.3, z], [0, 0.5, 0]));
      low.add('wood', at(BOX(1.6, 1.1, 1.4), '#c88850', [-11, G0 + 0.55, 15], [0, 0.3, 0]), at(new THREE.ConeGeometry(1.35, 0.8, 4), '#3f8a78', [-11, G0 + 1.5, 15], [0, Math.PI / 4 + 0.3, 0])); low.add('paint', at(new THREE.CircleGeometry(0.36, 14), '#2a1a10', [-10.77, G0 + 0.45, 15.72], [0, 0.3, 0]));
      low.flush(gnd, false);
      root.flush(g, false);
    }
    // 雨と水はね
    const RN = 500, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.6, 0.012), new THREE.MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.55, depthWrite: false }), RN), o = new THREE.Object3D();
    const drops = Array.from({ length: RN }, () => [r() * 26 - 13, r() * 14, r() * 26 - 13]); rain.userData.fx = true; rain.frustumCulled = false; g.add(rain);
    const SN = 90, splash = new THREE.InstancedMesh(new THREE.TorusGeometry(0.1, 0.012, 4, 10).rotateX(Math.PI / 2), rain.material, SN); splash.userData.fx = true; splash.frustumCulled = false; g.add(splash);
    anim.push((t, w) => {
      const k = mood.rain, b = w.ball; rain.visible = splash.visible = k > 0.02; if (!rain.visible) return;
      for (let i = 0; i < RN; i++) { const [x, y, z] = drops[i]; o.position.set(b.x + x + y * 0.06, b.y - 4 + ((y - t * 15) % 14 + 14) % 14, b.z + z); o.rotation.set(0, 0, -0.08); o.scale.setScalar(i < RN * k ? 1 : 0); o.updateMatrix(); rain.setMatrixAt(i, o.matrix); }
      for (let i = 0; i < SN; i++) { const q = (t * 2.6 + i * 0.137) % 1, n = Math.floor(t * 2.6 + i * 0.137), x = b.x + ((i * 7.31 + n * 3.7) % 9) - 4.5, z = b.z + ((i * 3.17 + n * 5.3) % 9) - 4.5, h = w.below(x, b.y + 1.5, z); o.position.set(x, Number.isFinite(h) ? h + 0.04 : -99, z); o.rotation.set(0, 0, 0); o.scale.setScalar((0.3 + q * 1.6) * (1 - q) * 1.6 * k); o.updateMatrix(); splash.setMatrixAt(i, o.matrix); }
      rain.instanceMatrix.needsUpdate = splash.instanceMatrix.needsUpdate = true;
    });
    // 木もれ日の柱
    { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const q = c.getContext('2d');
      const gx = q.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, '#000'); gx.addColorStop(0.5, '#fff'); gx.addColorStop(1, '#000'); q.fillStyle = gx; q.fillRect(0, 0, 64, 256);
      const gy = q.createLinearGradient(0, 0, 0, 256); gy.addColorStop(0, '#000'); gy.addColorStop(0.35, 'rgba(0,0,0,0)'); gy.addColorStop(0.7, 'rgba(0,0,0,.3)'); gy.addColorStop(1, '#000'); q.fillStyle = gy; q.fillRect(0, 0, 64, 256);
      const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#ffe8a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
      const beams = new THREE.Group(); beams.userData.fx = true;
      [[-11, -3, 2.6], [-6, -11, 1.4], [-15, 4, 1.8], [3, -15, 2.2], [-2, -6, 0.9]].forEach(([x, z, w]) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, 40), m); b.position.set(x, -4, z); b.rotation.set(0, Math.PI / 4, -0.38, 'YXZ'); b.userData.fx = true; beams.add(b); });
      g.add(beams);
      anim.push((t, w) => { const day = 1 - smooth(1.3, 2.2, mood.p), k = Math.max(day * (1 - mood.rain) * 0.2, mood.clear * 0.5) * (1 - mood.far); beams.visible = k > 0.01; m.opacity = k * (0.9 + 0.1 * Math.sin(t)); beams.position.set(w.ball.x, w.ball.y, w.ball.z); });
    }
    // 下を飛ぶ鳥
    { const wing = new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0.22), V3(1, 0.1, -0.12), V3(0, 0, -0.14)]), m = new THREE.MeshBasicMaterial({ color: '#fbfaf4', side: THREE.DoubleSide });
      const flock = new THREE.Group(), birds = Array.from({ length: 9 }, (_, i) => { const b = new THREE.Group(); for (const k of [-1, 1]) { const q = new THREE.Mesh(wing, m); q.scale.set(k, 1, 1); q.userData.fx = true; b.add(q); } flock.add(b); return b; });
      flock.userData.fx = true; g.add(flock);
      anim.push((t, w) => { const b = w.ball; flock.visible = b.y > 3 && mood.p < 2.4 && mood.rain < 0.5; if (!flock.visible) return; flock.position.set(b.x - 5, b.y - 7, b.z - 3);
        birds.forEach((q, i) => { const a = t * 0.35 + i * 0.22 + (i % 3) * 0.1; q.position.set(Math.cos(a) * 9 + (i % 3) * 1.1, Math.sin(t * 0.8 + i) * 0.5 - (i % 4) * 0.5, Math.sin(a) * 7 - (i % 2) * 1.4); q.rotation.y = -a; q.scale.setScalar(0.7); q.children.forEach((c, j) => { c.rotation.z = (j ? 1 : -1) * Math.sin(t * 7 + i) * 0.6; }); }); });
    }
    // 帆布の縁から落ちる雨だれ
    { const N = 64, veil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.012, 0.3, 4), new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.55, depthWrite: false }), N), o = new THREE.Object3D(); veil.userData.fx = true; veil.frustumCulled = false; g.add(veil);
      anim.push((t) => { veil.visible = mood.rain > 0.3; if (!veil.visible) return; for (let i = 0; i < N; i++) { const q = (t * 1.3 + (i * 0.381) % 1) % 1; o.position.set(i < 48 ? (i % 2 ? 2.4 + (i % 8) * 0.07 : 6.2 - (i % 8) * 0.07) : 2.9 + (i - 48) * 0.2, 11.68 - q * q * 1.65, -8.68); o.scale.set(1, 0.5 + q, 1); o.updateMatrix(); veil.setMatrixAt(i, o.matrix); } veil.instanceMatrix.needsUpdate = true; });
    }
    // といを玉と一緒に走る水しぶきと、雨上がりの虹
    { const N = 130, sp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 5, 4), new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.85, depthWrite: false }), N), o = new THREE.Object3D(); sp.userData.fx = true; sp.frustumCulled = false; g.add(sp);
      const bow = new THREE.Group(); bow.userData.fx = true;
      ['#ff5a5a', '#ffb040', '#ffee60', '#60d870', '#50a8ff', '#9a70e0'].forEach((c, i) => { const a = new THREE.Mesh(new THREE.TorusGeometry(9 - i * 0.28, 0.14, 4, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.32, depthWrite: false, fog: false })); a.userData.fx = true; bow.add(a); });
      bow.rotation.y = Math.PI / 4; g.add(bow);
      anim.push((t, w) => { const b = w.ball, k = mood.clear; sp.visible = bow.visible = k > 0.05; if (!sp.visible) return; bow.position.set(b.x - 11, b.y - 5, b.z - 11);
        const v = Math.hypot(b.vx, b.vz) || 1, ux = b.vx / v, uz = b.vz / v;
        for (let i = 0; i < N; i++) { const q = (t * 2.2 + i * 0.173) % 1, side = i % 2 ? 1 : -1, back = q * (1.2 + (i % 7) * 0.3), out = side * (0.3 + q * (0.4 + (i % 5) * 0.14)); o.position.set(b.x - ux * back - uz * out, b.y - 0.3 + Math.sin(q * Math.PI) * (0.5 + (i % 4) * 0.28), b.z - uz * back + ux * out); o.scale.setScalar(k * (1.5 - q)); o.updateMatrix(); sp.setMatrixAt(i, o.matrix); } sp.instanceMatrix.needsUpdate = true; });
    }
    // ほたると星くず
    const FN = 70, fly = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: lin('#e8ff80').multiplyScalar(2.5) }), FN), seeds = Array.from({ length: FN }, () => [r() * 24 - 12, r() * 8 - 2, r() * 24 - 12, r() * 6]); fly.userData.fx = true; fly.frustumCulled = false; g.add(fly);
    anim.push((t, w) => { const k = smooth(1.6, 2.6, mood.p); fly.visible = k > 0; if (!k) return; for (let i = 0; i < FN; i++) { const [x, y, z, s] = seeds[i]; o.position.set(w.ball.x + x + Math.sin(t * 0.7 + s) * 0.8, w.ball.y + y + Math.sin(t * 1.1 + s * 2) * 0.5, w.ball.z + z + Math.cos(t * 0.6 + s) * 0.8); o.rotation.set(0, 0, 0); o.scale.setScalar(k * (0.5 + 0.5 * Math.sin(t * 3 + s * 5))); o.updateMatrix(); fly.setMatrixAt(i, o.matrix); } fly.instanceMatrix.needsUpdate = true; });
    glow(g, anim);
    kit.group.add(g);
  },
  // 0 昼 / 1 夕立 / 2 夕焼け / 3 星
  mood(t, w, env) {
    const b = w.ball, dt = env.dt || 0.016;
    if (w.t < 1.5) mood.p = 0;
    const want = w.done || b.y > 16.8 ? 3 : b.y > 12.6 ? 2 : b.y > 9.3 || (b.y > 8 && b.x > -7) ? 1 : 0;
    const target = Math.max(want, Math.floor(mood.p + 0.02));
    mood.p += clamp(target - mood.p, -dt * 0.45, dt * 0.45);
    const snap = w.t < 1.5, ease = (cur, to, rate) => (snap ? to : cur + (to - cur) * Math.min(1, dt * rate));
    mood.clear = ease(mood.clear, b.z < -14.5 && b.y > 10.3 && b.y < 12.8 ? 1 : 0, 2);
    const p = mood.p, wet = smooth(0.1, 0.9, p) * (1 - smooth(1.1, 1.8, p)), rainK = wet * (1 - 0.8 * mood.clear), eve = smooth(1.1, 1.9, p) * (1 - smooth(2.2, 3, p)), night = smooth(2.15, 3, p);
    mood.rain = rainK; SKY.k.value.set(rainK, eve, night, wet * mood.clear);
    const C = (a, b1, c, d) => lin(a).lerp(lin(b1), rainK).lerp(lin(c), eve).lerp(lin(d), night);
    env.sun.color.copy(C('#ffedc8', '#a8bcd8', '#ff9a78', '#a8bcff')); env.sun.intensity = mix(mix(mix(2.6, 1.0, rainK), 2.1, eve), 1.3, night) + mood.clear * wet * 0.7;
    if (env.fill) { env.fill.color.copy(C('#a8d0f0', '#8aa0c0', '#7890ff', '#3a50a0')); env.fill.groundColor.copy(C('#7a8a50', '#4a5460', '#60407a', '#2a2440')); env.fill.intensity = mix(mix(mix(0.5, 0.8, rainK), 1.3, eve), 1.6, night); }
    env.scene.environmentIntensity = mix(mix(mix(0.9, 0.65, rainK), 0.55, eve), 0.45, night);
    env.haze.color.copy(C('#d8ecf0', '#5a6878', '#c890b8', '#101838')); env.haze.near = mix(22, 14, rainK); env.haze.far = mix(130, 70, rainK) + mood.far * 260;
    if (env.rim) env.rim.color.copy(C('#c8e4ff', '#8ab0ff', '#ff98b0', '#6a80ff'));
    const goal = w.done ? 1 : 0;
    lit('win').emissiveIntensity = 0.15 + rainK * 0.7 + eve * 0.9 + night * 1.7;
    M.town().color.setScalar(1 - night * 0.8);
    lit('lamp').emissiveIntensity = 0.3 + rainK * 0.5 + eve * 1.0 + night * (1.3 + mood.far * 1.6);
    if (env.bloom) env.bloom.strength = 0.3 + eve * 0.2 + night * 0.35;
    // ゴールしたら、離れた低い所から木の全体を見上げる
    mood.far += clamp(goal - mood.far, -dt * 2, dt * 0.45);
    const f = smooth(0, 1, mood.far), cam = env.camera;
    // 登るほど地面を遠くする
    mood.drop = ease(mood.drop, clamp((b.y - 0.9) * 5, 0, 24), 1.5);
    if (mood.hero) { mood.hero.position.y = -mood.drop * 4; mood.hero.visible = f === 0 && mood.drop < 14; }
    if (mood.gnd) { mood.gnd.position.y = -mood.drop * (1 - f); mood.gnd.children[0].material.color.set('#ffffff').lerp(lin('#8890e8'), eve * 0.8); }
    // 場所ごとの見上げ方。向きは変えず、高さと寄りだけ変える: [仰角, 寄り, 注視点]
    let [el, zoom, lx, ly, lz] = [34.7, 1, 0, 0, 0];
    if (b.y < 0.5 && b.z > 8) [el, zoom, ly] = [8, 1.12, 4.8];
    else if (b.y < 8.7 && !w.done) [el, ly] = [20, 1.2];
    else if (b.y < 10.6 && b.x > 0.8 && b.x < 5.4 && b.z < -3.5 && b.z > -9) [el, zoom, lx, ly, lz] = [11, 0.36, (4.3 - b.x) * 0.75, 1.3, (-9.4 - b.z) * 0.75];
    else if (mood.clear > 0.5) [el, ly] = [18, 3.4];
    else if (b.y > 13.3 && b.y < 17.8) [el, ly] = [23, 2.4];
    if (cam.aspect < 1) zoom = Math.max(zoom, 0.65); // 縦画面で玉が外れない距離
    if (!mood.cam || Math.abs(cam.position.length() - mood.cam.len) > 1e-3) mood.cam = { d: cam.position.length(), len: 0, v: mood.cam?.v || [34.7, 1, 0, 0, 0] };
    const m = mood.cam, v = (m.v = [el, zoom, lx, ly, lz].map((to, i) => ease(m.v[i], to, 2.2)));
    const e = v[0] * Math.PI / 180, pos = V3(Math.cos(e) * Math.SQRT1_2, Math.sin(e), Math.cos(e) * Math.SQRT1_2).multiplyScalar(m.d * v[1]);
    pos.lerp(V3(1, 0.34, 1.02).setLength(Math.max(62, m.d)), f);
    cam.position.copy(pos); m.len = pos.length(); cam.fov = 30 + 10 * f; cam.far = 340; cam.near = 1; cam.updateProjectionMatrix();
    cam.lookAt(mix(v[2], -8, f), mix(v[3], -4, f), mix(v[4], -10, f));
  },
};
