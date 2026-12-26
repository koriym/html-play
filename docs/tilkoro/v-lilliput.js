// 小人の国の見た目: 眠る巨人、朝の海と砂、赤い瓦の都、数百人の小人。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V3(0, 1, 0);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, step = (a, b, x) => smooth((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
const G = () => globalThis.KatamukiStages.find((s) => s.id === 'lilliput').giant;
const uBreath = { value: 0 }, uTime = { value: 0 }, uBall = { value: V3(0, 0, 0) }, uCheer = { value: 0 };
let twitch = 0, sneeze = -9, clock = 0;

// 高さの表（道の高さに体の表面を合わせる）
const line = (rows, x) => { // 体に沿う道の高さ。x は減る向き
  for (let i = 0; i < rows.length - 1; i++) { const a = rows[i], b = rows[i + 1]; if (x <= a[0] && x >= b[0]) return mix(b[1], a[1], smooth((x - b[0]) / (a[0] - b[0]))); }
  return x > rows[0][0] ? rows[0][1] : rows[rows.length - 1][1];
};
const dome = (d, p = 2.4) => (Math.abs(d) >= 1 ? 0 : (1 - Math.abs(d) ** p) ** (1 / p));
const land = (x, z) => { // 砂浜・波打ち際・奥の草地
  const shore = x > 56 ? 31.5 + 1.3 * Math.sin(x * 0.42) : x > 28 ? 37.6 : 24.4;
  let d = shore - z; d = Math.min(d, 84.5 + Math.sin(z * 0.35) * 1.2 - x);
  if (x < 6) d = Math.min(d, x < 2 ? 21 - z + x * 0.5 : 24 - z);
  const beach = d > 0 ? 0.42 * smooth(d / 5) : Math.max(-2.4, d * 0.2);
  const back = smooth((6 - z) / 9), hill = back * (0.8 + 0.9 * Math.sin(x * 0.21 + 1) * Math.sin(z * 0.23) + 0.5 * Math.sin(x * 0.5 + z * 0.3));
  return beach + hill + 0.05 * Math.sin(x * 2.1 + Math.sin(z * 0.7) * 2) * smooth(d / 3);
};

function field(x0, x1, z0, z1, nx, nz, h, col, uvs = 0.25) {
  const p = [], u = [], c = [], idx = [], k = new THREE.Color();
  nx = Math.round(nx * 0.58); nz = Math.round(nz * 0.58);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = mix(x0, x1, i / nx), z = mix(z0, z1, j / nz), y = h(x, z); p.push(x, y === null ? -4 : y, z); u.push(x * uvs, z * uvs);
    const q = col ? col(x, z, y) : '#ffffff'; if (q.isColor) k.copy(q); else k.set(q); c.push(k.r, k.g, k.b);
  }
  const run = (count, len, at, k) => { for (let m = 0; m < count; m++) { let s = 0; const L = [0]; for (let i = 1; i <= len; i++) { const a = at(m, i) * 3, b = at(m, i - 1) * 3; s += Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]) * uvs; L.push(s); } const h = len >> 1, o = u[at(m, h) * 2 + k] - L[h]; for (let i = 0; i <= len; i++) u[at(m, i) * 2 + k] = o + L[i]; } };
  run(nz + 1, nx, (m, i) => m * (nx + 1) + i, 0); run(nx + 1, nz, (m, i) => i * (nx + 1) + m, 1);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1, n = (q) => p[q * 3 + 1] <= -3.9;
    if (n(a) && n(b) && n(d) && n(e)) continue; idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
  // 影は 2 つおきの粗い格子で足りる
  const lite = g.userData.lite = [], even = (n) => [...Array(Math.ceil(n / 3)).keys()].map((i) => i * 3).concat(n), I = even(nx), J = even(nz);
  for (let j = 1; j < J.length; j++) for (let i = 1; i < I.length; i++) {
    const a = J[j - 1] * (nx + 1) + I[i - 1], b = J[j - 1] * (nx + 1) + I[i], d = J[j] * (nx + 1) + I[i - 1], e = J[j] * (nx + 1) + I[i];
    if (![a, b, d, e].some((q) => p[q * 3 + 1] <= -3.9)) lite.push(a, d, b, b, d, e);
  }
  return g;
}
const paintGeo = (g, col) => { const c = lin(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
// 細い物・小さい物の影と、奥の背景どうしの影は画面でほとんど見分けられない
const casts = (g) => { g.computeBoundingBox(); const { min, max } = g.boundingBox, d = [max.x - min.x, max.y - min.y, max.z - min.z].sort((a, b) => a - b); return d[1] >= 1.2 && max.z > -2; };
// 画面で数十画素の丸みは、分割を減らしても変わらない
const fewer = (n, min, k = 0.5) => Math.min(n, Math.max(min, Math.round(n * k)));
class Ball extends THREE.SphereGeometry { constructor(r = 1, w = 32, h = 16, ...a) { super(r, fewer(w, 8), fewer(h, 5), ...a); } }
class Drum extends THREE.CylinderGeometry { constructor(a = 1, b = 1, h = 1, n = 32, ...rest) { super(a, b, h, fewer(n, 6), ...rest); } }
class Hoop extends THREE.TorusGeometry { constructor(r = 1, q = 0.4, m = 12, n = 48, ...a) { super(r, q, fewer(m, 4), fewer(n, 12), ...a); } }
class Pipe extends THREE.TubeGeometry { constructor(c, seg = 64, r = 1, n = 8, closed) { super(c, fewer(seg, 1), r, fewer(n, 4), closed); } }
// 材質ごとに貯めて 1 つの形にまとめる
class Pile {
  constructor() { this.by = new Map(); }
  add(mat, g, pos, rot, scale, col = '#ffffff') {
    if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
    if (rot) { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)); if (scale) g.scale(...(Array.isArray(scale) ? scale : [scale, scale, scale])); g.applyMatrix4(e); } else if (scale) g.scale(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
    if (pos) g.translate(...pos); if (!g.attributes.color) paintGeo(g, col);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push(g); return this;
  }
  build(group, live) {
    for (const [m, list] of this.by) {
      // 索引の後ろに影だけの三角形を足し、影の描画ではそちらを描く
      const g = mergeGeometries(list), n = g.index.count, cast = [];
      let base = 0; for (const q of list) { if (casts(q)) for (const k of q.userData.lite || q.index.array) cast.push(base + k); base += q.attributes.position.count; }
      g.setIndex([...g.index.array, ...cast]); g.setDrawRange(0, n);
      const mesh = shade(new THREE.Mesh(g, m));
      mesh.onBeforeShadow = () => g.setDrawRange(n, cast.length); mesh.onAfterShadow = () => g.setDrawRange(0, n);
      if (live) breathe(g); group.add(mesh);
    }
  }
}
const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); u.setXY(i, u.getX(i) * (nx > 0.5 ? d : w) / 4, u.getY(i) * (ny > 0.5 ? d : h) / 4); } return g; };
const tube = (pts, r, seg = 24, n = 6) => new Pipe(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, n);
// 呼吸: 頂点ごとの重みぶん持ち上がる
const lungs = [];
// 床（z=14±3.5）の外だけの持ち上がり。当たりのある胸の道は swell のまま動かす
const flap = (x, z) => 0.8 * smooth((Math.abs(z - 14) - 4.8) / 1.9) * smooth((x - 27) / 3) * smooth((44 - x) / 4);
function breathe(g) { const p = g.attributes.position, S = G().swell, at = [], w = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = S(x, z) + flap(x, z); if (k > 0.004) { at.push(i * 3 + 1); w.push(k); } } if (at.length) { p.setUsage(THREE.DynamicDrawUsage); lungs.push({ p, at, w, y: at.map((i) => p.array[i]) }); } return g; }
const inhale = (b) => { for (const { p, at, w, y } of lungs) { for (let i = 0; i < at.length; i++) p.array[at[i]] = y[i] + w[i] * b; p.needsUpdate = true; } };
const living = (m) => m;

// ---- 絵 ----
const speck = (g, s, r, n, cols, a, w = 2) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * r(); g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(r() * s, r() * s, 0.6 + r() * w, 0.6 + r() * w); } g.globalAlpha = 1; };
const LIT = [[0, 0.14], [2, 0.62], [1, 0.62], [3, 0.14]];
const PIC = {
  sand: (g, s) => { const r = rng(3); g.fillStyle = '#e3c58c'; g.fillRect(0, 0, s, s); for (let i = -1; i <= 23; i++) { const y = i * s / 22, a = i / 22 * TAU; for (const [o, c, w] of [[0, 'rgba(176,132,72,.2)', 13], [15, 'rgba(255,250,228,.4)', 11]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, y + o + Math.sin(x / s * TAU * 3 + a * 2) * 13 + Math.sin(x / s * TAU * 7 + a * 5) * 6); g.stroke(); } } speck(g, s, r, 9000, ['#8a6a3c', '#fffbe8', '#caa468'], 0.5); },
  weave: (g, s) => { const r = rng(5); g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); const n = 22, k = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const o = (i + j) % 2, t = 0.8 + r() * 0.12; g.fillStyle = `rgba(${40 + o * 30},${34 + o * 26},${30 + o * 20},${0.09 + 0.09 * r()})`; if (o) g.fillRect(i * k, j * k + k * 0.72, k, k * 0.28); else g.fillRect(i * k + k * 0.72, j * k, k * 0.28, k); g.fillStyle = `rgba(255,255,255,${0.12 * t})`; g.fillRect(i * k + k * 0.15, j * k + k * 0.15, k * 0.35, k * 0.35); } },
  wool: (g, s) => { // 4マス四方の杉綾織り。畝を太くして巨人の服の大きさを出す
    const r = rng(17), k = s / 8; g.fillStyle = '#f4f0ee'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { g.save(); g.beginPath(); g.rect(i * k, 0, k, s); g.clip(); for (let y = -s; y < s * 2; y += s / 16) { g.lineWidth = s / 46; g.strokeStyle = 'rgba(48,20,30,.42)'; const d = i % 2 ? k : -k; g.beginPath(); g.moveTo(i * k, y); g.lineTo(i * k + k, y + d); g.stroke(); g.lineWidth = s / 90; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(i * k, y + s / 36); g.lineTo(i * k + k, y + s / 36 + d); g.stroke(); } g.restore(); g.fillStyle = 'rgba(40,16,24,.28)'; g.fillRect(i * k, 0, 3, s); }
    speck(g, s, r, 7000, ['#ffffff', '#3a1620', '#f6d8b0'], 0.5, 3); },
  cord: (g, s) => { // コール天の太い畝。脚の長さ方向に走る
    const r = rng(19), n = 10, k = s / n; for (let i = 0; i < n; i++) { const q = g.createLinearGradient(0, i * k, 0, (i + 1) * k); q.addColorStop(0, '#6e6660'); q.addColorStop(0.3, '#ffffff'); q.addColorStop(0.6, '#e4ded6'); q.addColorStop(1, '#6e6660'); g.fillStyle = q; g.fillRect(0, i * k, s, k + 1); } speck(g, s, r, 8000, ['#ffffff', '#4a3418'], 0.45, 3); },
  plaid: (g, s) => { const r = rng(18); g.fillStyle = '#4f8f96'; g.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) { const p = i * s / 4; for (const [o, w, c] of [[0, 34, 'rgba(20,44,70,.5)'], [52, 10, 'rgba(255,240,200,.6)'], [72, 5, 'rgba(216,88,62,.8)']]) { g.fillStyle = c; g.fillRect(p + o, 0, w, s); g.fillRect(0, p + o, s, w); } } speck(g, s, r, 6000, ['#ffffff', '#12303a'], 0.4, 3); },
  knit: (g, s) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); const n = 12, k = s / n; g.lineCap = 'round'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.strokeStyle = 'rgba(120,96,64,.26)'; g.lineWidth = k * 0.2; g.beginPath(); g.moveTo(i * k + k * 0.1, j * k); g.lineTo(i * k + k * 0.5, j * k + k * 0.85); g.lineTo(i * k + k * 0.9, j * k); g.stroke(); } },
  quilt: (g, s) => { // 道の格子を兼ねた菱形の刺し子と金の刺繍
    g.fillStyle = '#bcd6a2'; g.fillRect(0, 0, s, s); const n = 4, k = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * k, y = j * k; if ((i + j) % 2) { g.fillStyle = '#74a47e'; g.fillRect(x, y, k, k); }
      const q = g.createRadialGradient(x + k * 0.42, y + k * 0.4, k * 0.05, x + k / 2, y + k / 2, k * 0.72); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(0.6, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(70,84,50,.34)'); g.fillStyle = q; g.fillRect(x, y, k, k);
      g.save(); g.translate(x + k / 2, y + k / 2); g.strokeStyle = '#c08a2a'; g.fillStyle = '#d9a440'; g.lineWidth = s * 0.006; for (let a = 0; a < 4; a++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(k * 0.13, 0, k * 0.1, k * 0.045, 0, 0, TAU); (i + j) % 2 ? g.stroke() : g.fill(); } g.beginPath(); g.arc(0, 0, k * 0.035, 0, TAU); g.fill(); g.restore(); }
    g.setLineDash([s * 0.012, s * 0.009]); g.strokeStyle = 'rgba(120,92,40,.85)'; g.lineWidth = s * 0.0045; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * k, 0); g.lineTo(i * k, s); g.moveTo(0, i * k); g.lineTo(s, i * k); g.stroke(); } },
  tape: (g, s) => { // 16マスで1枚。目盛りと数字の巻き尺
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#f7dc92'); q.addColorStop(1, '#e8bc62'); g.fillStyle = q; g.fillRect(0, 0, s, s); const k = s / 16, r = rng(8);
    for (let i = 0; i < 16; i++) { if (i % 2) { g.fillStyle = 'rgba(214,150,60,.28)'; g.fillRect(i * k, 0, k, s); } for (let j = 0; j < 8; j++) { const big = j === 0, y = big ? 1 : j === 4 ? 0.3 : 0.16; g.fillStyle = big ? '#a8321f' : '#5b3a22'; g.fillRect((i + j / 8) * k - (big ? 2 : 1), 0, big ? 4 : 2, s * (big ? 1 : y * 0.24)); if (!big) g.fillRect((i + j / 8) * k - 1, s * (1 - y * 0.24), 2, s * y * 0.24); } }
    speck(g, s, r, 2600, ['#b98a4a', '#ffffff'], 0.3); },
  hair: (g, s) => { const r = rng(6); g.fillStyle = '#efe6da'; g.fillRect(0, 0, s, s); for (let i = 0; i < 700; i++) { const y = r() * s; g.strokeStyle = ['#8a6a48', '#ffffff', '#c9b08e'][r() * 3 | 0]; g.globalAlpha = 0.12 + r() * 0.22; g.lineWidth = 0.6 + r() * 1.3; for (const o of [-s, 0, s]) { g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + o + Math.sin(x / s * TAU + i) * 3); g.stroke(); } } g.globalAlpha = 1; },
  braid: (g, s) => { // 三つ編みの道。山形の筋で傾きが読める
    g.fillStyle = '#e9bb76'; g.fillRect(0, 0, s, s); const r = rng(9), n = 8, k = s / n; for (let i = -1; i <= n; i++) for (const side of [0, 1]) { g.save(); g.beginPath(); const x = i * k, m = s / 2; if (side) { g.moveTo(x, s); g.lineTo(x + k, s); g.lineTo(x + k * 2.2, m); g.lineTo(x + k * 1.2, m); } else { g.moveTo(x + k / 2, 0); g.lineTo(x + k * 1.5, 0); g.lineTo(x + k * 2.7, m); g.lineTo(x + k * 1.7, m); } g.closePath(); g.fillStyle = i % 2 ? '#f6d49a' : '#d99a50'; g.fill(); g.clip(); for (let q = 0; q < 26; q++) { const t = r() * k * 1.2; g.strokeStyle = r() < 0.5 ? 'rgba(120,64,22,.5)' : 'rgba(255,240,200,.6)'; g.lineWidth = 1 + r() * 2.4; g.beginPath(); if (side) { g.moveTo(x + t, s); g.lineTo(x + t + k * 1.2, m); } else { g.moveTo(x + k / 2 + t, 0); g.lineTo(x + k / 2 + t + k * 1.2, m); } g.stroke(); } g.restore(); g.strokeStyle = 'rgba(84,40,12,.7)'; g.lineWidth = 3; g.beginPath(); if (side) { g.moveTo(x, s); g.lineTo(x + k * 1.2, m); } else { g.moveTo(x + k / 2, 0); g.lineTo(x + k * 1.7, m); } g.stroke(); } },
  leather: (g, s) => { const r = rng(7); g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const x = r() * s, y = r() * s, w = 3 + r() * 9; g.strokeStyle = `rgba(30,16,8,${0.1 + r() * 0.22})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, w, w * 0.6, r() * 3, 0, TAU); g.stroke(); } },
  wood: (g, s) => { const r = rng(10), n = 8, k = s / n; for (let i = 0; i < n; i++) { const c = ['#c89458', '#b98246', '#d6a469', '#ad7840'][r() * 4 | 0]; g.fillStyle = c; g.fillRect(0, i * k, s, k); for (let j = 0; j < 40; j++) { g.strokeStyle = r() < 0.7 ? 'rgba(80,44,16,.28)' : 'rgba(255,230,180,.3)'; g.lineWidth = 0.6 + r() * 2; const y = i * k + r() * k; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + j) * 2); g.stroke(); } g.fillStyle = 'rgba(46,24,8,.8)'; g.fillRect(0, i * k, s, 3); const e = r() * s; g.fillRect(e, i * k, 3, k); g.beginPath(); g.arc(e + 14, i * k + k * 0.3, 3, 0, 7); g.arc(e + 14, i * k + k * 0.7, 3, 0, 7); g.fill(); } },
  skin: (g, s) => { const r = rng(11); g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { g.fillStyle = ['rgba(190,80,50,.14)', 'rgba(255,236,214,.3)', 'rgba(130,60,40,.13)'][r() * 3 | 0]; g.beginPath(); g.arc(r() * s, r() * s, 0.8 + r() * 3, 0, 7); g.fill(); } },
  roof: (g, s) => { const r = rng(12), n = 8, k = s / n; g.fillStyle = '#8c2f1c'; g.fillRect(0, 0, s, s); for (let j = 0; j <= n; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2) / 2) * k, y = j * k, c = ['#e06a45', '#d2593a', '#ec8058', '#c84e32', '#f0956a'][(i * 7 + j * 3 + 40) % 5]; const q = g.createLinearGradient(x, 0, x + k, 0); q.addColorStop(0, 'rgba(80,16,6,.55)'); q.addColorStop(0.25, 'rgba(255,220,180,.35)'); q.addColorStop(1, 'rgba(80,16,6,.4)'); for (const f of [c, q]) { g.fillStyle = f; g.beginPath(); g.moveTo(x + 2, y - k * 0.2); g.lineTo(x + k - 2, y - k * 0.2); g.lineTo(x + k - 2, y + k * 0.62); g.arc(x + k / 2, y + k * 0.62, k / 2 - 2, 0, Math.PI); g.closePath(); g.fill(); } } speck(g, s, r, 1500, ['#fff', '#401008'], 0.2); },
  cobble: (g, s) => { const r = rng(13), n = 12, k = s / n; g.fillStyle = '#a08d6c'; g.fillRect(0, 0, s, s); for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const x = (i + (j % 2) / 2) * k, y = j * k, t = 215 + r() * 34; g.fillStyle = `rgb(${t},${t - 10},${t - 32})`; g.beginPath(); g.roundRect(x + 3, y + 3, k - 6, k - 6, k * 0.26); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.roundRect(x + 7, y + 6, k * 0.5, k * 0.2, 6); g.fill(); } speck(g, s, r, 3000, ['#5a4a30', '#fff'], 0.24); },
  wall: (g, s) => { // 4マス四方の漆喰: 窓は2段
    const r = rng(14); g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, s, s); speck(g, s, r, 5000, ['#c9b48a', '#ffffff', '#b09a70'], 0.4, 5); g.fillStyle = '#7a4a28'; for (const y of [0, 0.5]) { g.fillRect(0, y * s, s, s * 0.022); } for (let i = 0; i < 4; i++) { g.fillStyle = '#7a4a28'; g.fillRect(i * s / 4 - s * 0.009, 0, s * 0.018, s); for (const y of [0.14, 0.62]) { const x = i * s / 4 + s * 0.07, w = s * 0.11, h = s * 0.2; g.fillStyle = '#5b3a20'; g.fillRect(x - 5, y * s - 5, w + 10, h + 10); const q = g.createLinearGradient(x, y * s, x + w, y * s + h); q.addColorStop(0, '#bfe6f2'); q.addColorStop(0.5, '#4f8fb0'); q.addColorStop(1, '#234a66'); g.fillStyle = q; g.fillRect(x, y * s, w, h); g.fillStyle = '#fff6df'; g.fillRect(x + w / 2 - 2, y * s, 4, h); g.fillRect(x, y * s + h / 2 - 2, w, 4); g.fillStyle = i % 2 ? '#2f7f8f' : '#c04a34'; g.fillRect(x - w * 0.42, y * s - 3, w * 0.36, h + 6); g.fillRect(x + w * 1.06, y * s - 3, w * 0.36, h + 6); g.fillStyle = ['#e2506a', '#f4b73c', '#ffffff'][i % 3]; for (let q2 = 0; q2 < 7; q2++) { g.beginPath(); g.arc(x + q2 * w / 6, y * s + h + 7, 5, 0, 7); g.fill(); } } } },
  glow: (g, s) => { g.fillStyle = '#000000'; g.fillRect(0, 0, s, s); for (const [i, y] of LIT) { const x = i * s / 4 + s * 0.07, w = s * 0.11, h = s * 0.2; g.fillStyle = '#ffffff'; g.fillRect(x, y * s, w, h); g.fillStyle = '#4a2a10'; g.fillRect(x + w / 2 - 3, y * s, 6, h); g.fillRect(x, y * s + h * 0.45, w, 6); } },
  canvas: (g, s) => { const r = rng(16); g.fillStyle = '#fdf3dc'; g.fillRect(0, 0, s, s);
    // 縦の帆布: 一枚ごとのふくらみと縫い目
    for (let i = 0; i < 7; i++) { const x = i * s / 7, q = g.createLinearGradient(x, 0, x + s / 7, 0); q.addColorStop(0, 'rgba(150,104,56,.38)'); q.addColorStop(0.45, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(150,104,56,.14)'); g.fillStyle = q; g.fillRect(x, 0, s / 7, s); g.fillStyle = 'rgba(110,74,36,.55)'; g.fillRect(x, 0, 3, s); }
    // 帯、日輪の紋、当て布、縮帆の結び紐
    g.fillStyle = 'rgba(196,72,56,.85)'; g.fillRect(0, s * 0.74, s, s * 0.1); g.fillStyle = 'rgba(226,160,58,.85)'; g.fillRect(0, s * 0.865, s, s * 0.035);
    g.fillStyle = 'rgba(214,132,44,.9)'; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, d = s * (i % 2 ? 0.1 : 0.17); g.lineTo(s / 2 + Math.cos(a) * d, s * 0.45 + Math.sin(a) * d); } g.fill(); g.fillStyle = '#fbe6b0'; g.beginPath(); g.arc(s / 2, s * 0.45, s * 0.055, 0, TAU); g.fill();
    for (const [x, y, w, h] of [[0.08, 0.5, 0.16, 0.13], [0.74, 0.14, 0.14, 0.17]]) { g.fillStyle = '#e4cfa2'; g.fillRect(x * s, y * s, w * s, h * s); g.strokeStyle = '#7a5430'; g.lineWidth = 3; g.setLineDash([9, 7]); g.strokeRect(x * s + 5, y * s + 5, w * s - 10, h * s - 10); g.setLineDash([]); }
    for (const y of [0.22, 0.62]) { g.fillStyle = 'rgba(110,74,36,.5)'; g.fillRect(0, y * s, s, 3); for (let i = 0; i < 24; i++) g.fillRect((i + 0.5) * s / 24, y * s, 4, s * 0.045); }
    g.strokeStyle = '#a8773f'; g.lineWidth = 14; g.strokeRect(0, 0, s, s); speck(g, s, r, 1800, ['#cbb487', '#fff'], 0.4, 4); },
  sail: (g, s) => { const r = rng(15); g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(150,120,70,.35)'; g.fillRect(i * s / 8, 0, 3, s); } for (let j = 1; j < 4; j++) { g.fillStyle = 'rgba(120,90,50,.4)'; g.fillRect(0, j * s / 4, s, 4); for (let i = 0; i < 32; i++) g.fillRect(i * s / 32, j * s / 4, 3, s * 0.05); } speck(g, s, r, 2500, ['#cbb487', '#fff'], 0.4, 4); },
  net: (g, s) => { g.fillStyle = '#f7f1df'; g.fillRect(0, 0, s, s); const n = 8, k = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) { g.fillStyle = '#bfe0e6'; g.fillRect(i * k, j * k, k, k); } g.strokeStyle = '#b07a3a'; g.lineWidth = s * 0.012; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * k, 0); g.lineTo(i * k, s); g.moveTo(0, i * k); g.lineTo(s, i * k); g.stroke(); } g.fillStyle = '#7d4f20'; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { g.beginPath(); g.arc(i * k, j * k, s * 0.013, 0, 7); g.fill(); } },
  watch: (g, s) => { // 13.6マスの円に対する文字盤
    const c = s / 2, R = s / 2; g.fillStyle = '#fdfaf0'; g.fillRect(0, 0, s, s); const q = g.createRadialGradient(c, c, 0, c, c, R); q.addColorStop(0, '#ffffff'); q.addColorStop(0.7, '#f4efe0'); q.addColorStop(1, '#d9cfb4'); g.fillStyle = q; g.fillRect(0, 0, s, s); g.strokeStyle = '#26304e'; for (const [r, w] of [[0.86, 4], [0.8, 2], [0.5, 2]]) { g.lineWidth = w; g.beginPath(); g.arc(c, c, R * r, 0, TAU); g.stroke(); } for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.lineWidth = i % 5 ? 2 : 7; g.beginPath(); g.moveTo(c + Math.cos(a) * R * 0.8, c + Math.sin(a) * R * 0.8); g.lineTo(c + Math.cos(a) * R * 0.86, c + Math.sin(a) * R * 0.86); g.stroke(); } g.fillStyle = '#1c2748'; g.font = `700 ${s * 0.085}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * TAU - Math.PI * 0.75; g.save(); g.translate(c + Math.cos(a) * R * 0.66, c + Math.sin(a) * R * 0.66); g.rotate(a + Math.PI / 2); g.fillText(n, 0, 0); g.restore(); }); g.strokeStyle = 'rgba(178,120,30,.55)'; g.lineWidth = 3; for (let i = 0; i < 24; i++) { g.save(); g.translate(c, c); g.rotate(i / 24 * TAU); g.beginPath(); g.ellipse(R * 0.3, 0, R * 0.17, R * 0.05, 0, 0, TAU); g.stroke(); g.restore(); } },
  // 吊り橋の踏み板。横が橋の長さ、縦が幅
  bridge: (g, s) => {
    g.fillStyle = '#3a2012'; g.fillRect(0, 0, s, s); const n = 11, w = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = ['#c99a5c', '#b98548', '#d8ac6c', '#a97840'][(i * 3) % 4]; g.fillRect(i * w + 4, s * 0.04, w - 8, s * 0.92);
      g.strokeStyle = 'rgba(90,50,20,.45)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(i * w + 4 + k * (w - 8) / 4, s * 0.06); g.bezierCurveTo(i * w + k * w / 4 + 7, s * 0.35, i * w + k * w / 4 - 5, s * 0.65, i * w + 4 + k * (w - 8) / 4, s * 0.94); g.stroke(); }
    }
    for (const y of [s * 0.1, s * 0.9]) {
      g.fillStyle = '#f2dcaa'; g.fillRect(0, y - s * 0.045, s, s * 0.09);
      g.strokeStyle = '#9a7440'; g.lineWidth = 6; for (let x = -s * 0.1; x < s * 1.1; x += s / 22) { g.beginPath(); g.moveTo(x, y - s * 0.045); g.lineTo(x + s * 0.04, y + s * 0.045); g.stroke(); }
      g.strokeStyle = '#8a2a22'; g.lineWidth = 7; for (let i = 0; i < n; i++) for (const k of [-7, 7]) { g.beginPath(); g.moveTo(i * w + w / 2 + k, y - s * 0.065); g.lineTo(i * w + w / 2 - k, y + s * 0.065); g.stroke(); }
    }
  },
  rope: (g, s) => { g.fillStyle = '#d9b679'; g.fillRect(0, 0, s, s); const n = 12; for (let i = -n; i < n * 2; i++) { const x = i * s / n; g.fillStyle = 'rgba(110,70,26,.7)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + s / n * 0.28, 0); g.lineTo(x + s / 2 + s / n * 0.28, s); g.lineTo(x + s / 2, s); g.fill(); g.fillStyle = 'rgba(255,240,204,.5)'; g.beginPath(); g.moveTo(x + s / n * 0.45, 0); g.lineTo(x + s / n * 0.7, 0); g.lineTo(x + s / 2 + s / n * 0.7, s); g.lineTo(x + s / 2 + s / n * 0.45, s); g.fill(); } },
  ripple: (g, s) => { const r = rng(16), im = g.createImageData(s, s), H = new Float32Array(s * s), W = Array.from({ length: 22 }, () => [Math.round((r() - 0.5) * 16), Math.round((r() - 0.5) * 16) || 1, r() * 6, 0.3 + r()]); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let h = 0; for (const [a, b, p, k] of W) h += Math.sin((a * x + b * y) / s * TAU + p) * k / Math.hypot(a, b); H[y * s + x] = h; } for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = y * s + x, dx = H[y * s + (x + 1) % s] - H[i], dy = H[((y + 1) % s) * s + x] - H[i], k = 9; im.data.set([128 - dx * k * 127, 128 - dy * k * 127, 235, 255], i * 4); } g.putImageData(im, 0, 0); },
};
const pics = {}, base = {}, pic = (n, size = 512, sx = 1, sy = 1, srgb = true) => { const k = n + sx + '_' + sy; if (!pics[k]) { const b = base[n] ||= canvasTex(size, PIC[n], srgb), q = pics[k] = sx === 1 && sy === 1 ? b : b.clone(); q.repeat.set(sx, sy); q.anisotropy = 16; if (q !== b) q.needsUpdate = true; } return pics[k]; };
const cloth = (col, map = 'weave', o = {}) => phys({ color: col, map: pic(map), bumpMap: pic(map), bumpScale: 0.9, roughness: 0.86, sheen: 0.6, sheenRoughness: 0.5, sheenColor: lin(col).lerp(lin('#ffffff'), 0.5), vertexColors: true, ...o });

// ---- 巨人 ----
// 靴底とかかとの面の絵。形の座標（横 ±2.25、高さ 0..9.5）をそのまま画布へ写す
const soleArt = (shape, heel) => canvasTex(1024, (g, s) => {
  const r = rng(heel ? 88 : 87), X = (x) => (x + 2.25) / 4.5 * s, Y = (y) => (1 - y / (heel ? 2.9 : 9.5)) * s, u = s / 4.5, v = s / (heel ? 2.9 : 9.5);
  const oval = (x, y, a, b, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(X(x), Y(y), a * u, b * v, 0, 0, TAU); g.fill(); };
  const path = (pts, col, w, dash) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash(dash || []); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); g.setLineDash([]); };
  g.fillStyle = heel ? '#9a6236' : '#d8a86c'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) oval(r() * 4.5 - 2.25, r() * 9.5, 0.1 + r() * 0.4, 0.08 + r() * 0.3, r() < 0.5 ? 'rgba(110,62,26,.2)' : 'rgba(255,224,170,.2)');
  for (let i = 0; i < 1500; i++) { const x = r() * 4.5 - 2.25, y = r() * 9.5, a = -0.5 + r(), l = 0.04 + r() * 0.3; path([[x, y], [x + Math.sin(a) * l, y + Math.cos(a) * l]], r() < 0.55 ? 'rgba(70,36,14,.4)' : 'rgba(255,236,196,.45)', 1 + r() * 2.5); }
  // 縁は黒ずみ、内側に二列の縫い目
  const edge = shape.getSpacedPoints(120).map((p) => [p.x, p.y]), inner = (k) => edge.map(([x, y]) => [x * k, (heel ? 1.45 + (y - 1.45) * k : 4.7 + (y - 4.7) * (k + (1 - k) * 0.55))]);
  path(edge, 'rgba(60,28,10,.55)', 74); path(edge, 'rgba(40,18,6,.7)', 30);
  for (const k of heel ? [0.84] : [0.86, 0.76]) { path(inner(k), 'rgba(60,30,12,.6)', 16); path(inner(k), '#fff0c4', 8, [20, 16]); }
  if (heel) {
    for (let i = 1; i < 5; i++) path(inner(0.84 - i * 0.14), i % 2 ? 'rgba(60,28,10,.45)' : 'rgba(255,220,160,.35)', 7);
    for (let i = 0; i < 15; i++) { const a = Math.PI * (i / 14), x = -Math.cos(a) * 1.35, y = 2.1 - Math.sin(a) * 1.55; oval(x + 0.03, y - 0.03, 0.1, 0.1, 'rgba(30,14,4,.6)'); oval(x, y, 0.085, 0.085, '#8d8a86'); oval(x - 0.025, y + 0.025, 0.03, 0.03, '#f4f0e8'); }
  } else {
    // 踏みつけた所は白くすれ、土踏まずは濃い
    for (const [x, y, a, b, c] of [[-0.2, 6.6, 1.3, 1.5, 'rgba(255,232,188,.55)'], [-0.35, 6.75, 0.7, 0.85, 'rgba(255,244,214,.55)'], [0.9, 4.2, 0.9, 1.3, 'rgba(96,50,20,.45)'], [0.1, 8.8, 1, 0.55, 'rgba(255,236,196,.5)']]) oval(x, y, a, b, c);
    for (let i = 0; i < 7; i++) path(Array.from({ length: 9 }, (_, k) => [-1.5 + k * 0.36, 4.3 + i * 0.17 + 0.16 * Math.sin(k * 0.8 + i)]), 'rgba(80,40,16,.38)', 4 + (i % 3) * 2);
    // 当て革
    const patch = [[-0.95, 5.3], [0.55, 5.15], [0.85, 6.5], [-0.75, 6.75], [-0.95, 5.3]]; g.fillStyle = '#a8673a'; g.beginPath(); patch.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.fill(); path(patch, 'rgba(50,22,6,.7)', 10); path(patch.map(([x, y]) => [-0.1 + (x + 0.1) * 0.82, 5.92 + (y - 5.92) * 0.8]), '#fff0c4', 8, [18, 14]);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = Math.cos(a) * 1.3, y = 8 + Math.sin(a) * 1.0; if (y > 7.4) { oval(x, y, 0.07, 0.07, '#4a3226'); oval(x - 0.02, y + 0.02, 0.028, 0.028, '#e8dcc8'); } }
    // くっついた砂と草
    for (let i = 0; i < 420; i++) { const cx = [-1, 1.1, 0.2][i % 3], cy = [7.7, 7, 3.6][i % 3]; oval(cx + (r() - 0.5) * (r() * 1.4), cy + (r() - 0.5) * (r() * 1.4), 0.028, 0.028, r() < 0.5 ? '#fbe8b8' : '#c39a5c'); }
    for (const [x, y] of [[-1.2, 7.4], [1.3, 6.6]]) for (let k = -2; k <= 2; k++) path([[x, y], [x + k * 0.09, y + 0.34 - Math.abs(k) * 0.05]], '#5c8a30', 6);
  }
});

function giant(kit, root) {
  const g = G(), pile = new Pile(), still = new Pile(), r = rng(21), wave = (x) => 0.11 * Math.sin((x - 43.5) * TAU / 2.5) * smooth((x - 43.5) / 1.2) * smooth((51 - x) / 1.2);
  const M = { coat: living(cloth('#8c3140', 'wool', { bumpScale: 2.6 })), patch: cloth('#ffffff', 'plaid'), thread: phys({ color: '#ffffff', roughness: 0.55, vertexColors: true }), breech: living(cloth('#b77f36', 'cord', { bumpScale: 2.6 })), sock: cloth('#e9dcbc', 'knit', { bumpScale: 2.4 }), shoe: phys({ color: '#9a5a34', map: pic('leather'), bumpMap: pic('leather'), bumpScale: 1.5, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.25, vertexColors: true }), linen: living(cloth('#eee2c8')), gold: living(phys({ color: '#e9b04a', metalness: 1, roughness: 0.24, vertexColors: true })), sole: phys({ color: '#ffffff', map: pic('leather'), roughness: 0.62, vertexColors: true, emissive: '#6a4426', emissiveIntensity: 0.45 }), hole: new THREE.MeshBasicMaterial({ color: '#2c0d09' }), soleArt: phys({ color: '#ffffff', roughness: 0.6, vertexColors: true, emissive: '#3a2414', emissiveIntensity: 0.4 }), heelArt: phys({ color: '#ffffff', roughness: 0.5, vertexColors: true, emissive: '#2a180c', emissiveIntensity: 0.4 }), skin: phys({ color: '#eab08a', map: pic('skin'), roughness: 0.55, sheen: 0.4, sheenColor: lin('#ffb59a'), vertexColors: true }), hair: phys({ color: '#ffffff', map: pic('hair'), bumpMap: pic('hair'), bumpScale: 1.2, roughness: 0.42, sheen: 0.6, sheenColor: lin('#ffdca8'), side: THREE.DoubleSide, vertexColors: true }), rope: living(phys({ color: '#f0d29a', map: pic('rope', 256, 6, 1), roughness: 0.8, vertexColors: true })) };
  const top = (x) => line(g.TAPE, x) - 0.34;
  { const S = new THREE.Shape(); S.moveTo(-1.95, 0); S.lineTo(1.95, 0); S.quadraticCurveTo(2.25, 5, 1.9, 7.6); S.quadraticCurveTo(1.2, 9.5, 0, 9.5); S.quadraticCurveTo(-1.2, 9.5, -1.9, 7.6); S.quadraticCurveTo(-2.25, 5, -1.95, 0); const H = new THREE.Shape(); H.moveTo(-1.85, 0); H.lineTo(1.85, 0); H.quadraticCurveTo(2.08, 1.5, 1.95, 2.9); H.quadraticCurveTo(0, 2.3, -1.95, 2.9); H.quadraticCurveTo(-2.08, 1.5, -1.85, 0); M.soleArt.map = soleArt(S, false); M.heelArt.map = soleArt(H, true); }
  // 脚（ズボン→靴下→靴）
  const legW = (x) => 1.75 + 1.25 * step(52, 44, x) + 0.55 * Math.exp(-(((x - 58.6) / 2.4) ** 2)) + 0.4 * Math.exp(-(((x - 53.6) / 1.6) ** 2)) + 0.2;
  for (const c of [17.6, 10.4]) {
    const near = c > 14, cz = (x) => (near ? c - 1.7 * smooth((49.2 - x) / 8) : c + 1.2 * smooth((49.2 - x) / 8)), leg = (x, z) => { const d = (z - cz(x)) / legW(x), y = (top(x) + wave(x)) * dome(d, 2.5); return Math.abs(d) >= 1 ? null : y; };
    pile.add(M.breech, field(42.2, 52.6, c - 5, c + 5, 52, 60, leg, (x, z) => (Math.abs((z - cz(x)) / legW(x) - 0.55) < 0.03 ? '#6e4a20' : x > 51.9 ? '#b98c4c' : '#ffffff')));
    still.add(M.sock, field(52.2, 64.4, c - 3, c + 3, 70, 44, leg, (x, z) => { const q = (x - 52.6) % 2.3; return q < 0.95 ? lin('#3f7d8c') : q < 1.2 ? lin('#d8684a') : lin('#ffffff'); }));
    // 脚の脇の縫い目と、膝の当て革
    for (const k of [-0.34, 0.34]) for (let x = 42.8; x < 52; x += 0.5) { const z = cz(x) + k * legW(x), y = leg(x, z); if (y !== null) still.add(M.thread, new THREE.BoxGeometry(0.3, 0.06, 0.09), [x, y + 0.14, z], null, null, '#ffe3ad'); }
    if (near) { still.add(M.patch, field(46, 49.2, c - 0.5, c + 1.5, 16, 12, (x, z) => { const y = leg(x, z); return y === null ? null : y + 0.18; }, () => '#ffd9b0')); for (let x = 46; x <= 49.3; x += 0.46) for (const z of [c - 0.5, c + 1.5]) still.add(M.thread, new THREE.BoxGeometry(0.09, 0.07, 0.42), [x, (leg(x, z) ?? 2) + 0.24, z], null, null, '#fff2cc'); }
    // 膝の留め具と、靴
    for (let i = 0; i < 4; i++) { const z = c + 1.4 + i * 0.32, y = leg(52.4, z) || 2; still.add(M.gold, new Ball(0.19, 12, 8), [52.4 - i * 0.02, y + 0.05, z]); }
    const shoe = (x, z) => { const d = (z - c) / (1.75 + 0.35 * step(66, 69, x)), t = line(g.TAPE, Math.min(x, 69.6)) - 0.3; return Math.abs(d) >= 1 ? null : t * dome(d, 3.4); }, sx = near ? 68.7 : 69.4;
    const vamp = (x, z) => 64.7 + 0.14 * (z - c) ** 2 + 0.12 * Math.sin((z - c) * 3.3), crease = (x, z) => { const q = x - vamp(x, z); return Math.abs(q) > 0.95 ? 0 : Math.sin(q * 10) * (1 - Math.abs(q) / 0.95) * smooth((1.7 - Math.abs(z - c)) / 0.8); };
    still.add(M.shoe, field(63.1, sx + 0.1, c - 2.3, c + 2.3, 76, 56, (x, z) => { const y = shoe(x, z); return y === null ? null : y + 0.07 * crease(x, z); }, (x, z) => {
      const d = Math.abs(z - c), k = crease(x, z), tip = x - 66.6 - 0.12 * (z - c) ** 2;
      const col = lin('#ffffff').lerp(lin('#3a1c0c'), clamp(Math.max(0, -k) * 0.9 + 0.5 * step(1.35, 1.9, d))).lerp(lin('#ffd9a0'), clamp(Math.max(0, k) * 0.75));
      if (tip > 0) col.lerp(lin('#6a3418'), 0.45).lerp(lin('#ffe6bc'), 0.8 * Math.exp(-(((x - 67.9) / 0.5) ** 2) - (((z - c - 0.5) / 0.55) ** 2)));
      return col.lerp(lin('#d9a268'), 0.5 * Math.exp(-(((x - 63.5) / 0.3) ** 2)));
    }));
    for (const seam of [(k) => [mix(63.4, 66.5, k), c - 1.5], (k) => [mix(63.4, 66.5, k), c + 1.5], (k) => [66.6 + 0.12 * (3 * k - 1.5) ** 2, c + 3 * k - 1.5]]) for (let i = 0; i < 18; i++) { const [x, z] = seam((i + 0.5) / 18), [nx, nz] = seam((i + 0.9) / 18), y = shoe(x, z); if (y !== null) still.add(M.thread, new THREE.BoxGeometry(0.15, 0.05, 0.055), [x, y + 0.09, z], [0, -Math.atan2(nz - z, nx - x), 0], null, '#ffe8b8'); }
    // 靴底: 縁の革・生成りの底・縫い糸・重ね革のかかと
    const S = new THREE.Shape(); S.moveTo(-1.95, 0); S.lineTo(1.95, 0); S.quadraticCurveTo(2.25, 5, 1.9, 7.6); S.quadraticCurveTo(1.2, 9.5, 0, 9.5); S.quadraticCurveTo(-1.2, 9.5, -1.9, 7.6); S.quadraticCurveTo(-2.25, 5, -1.95, 0);
    const slab = (shape, x, d, k, y, col) => still.add(M.sole, new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 1, curveSegments: 9 }), [x, y, c], [0, Math.PI / 2, 0], [k, 0.95 * k, 1], col);
    slab(S, sx, 0.16, 1.07, -0.3, '#6b3a1e'); slab(S, sx + 0.18, 0.2, 1.01, -0.16, '#f2cf98');
    const rimPts = S.getSpacedPoints(80); rimPts.forEach((p, i) => { const q = rimPts[(i + 1) % rimPts.length]; if (p.y < 3.2) return; const Y = (y) => 4.4 + (y - 4.4) * 0.91 * 0.95, Z = (v) => c - v * 0.86; still.add(M.sole, new THREE.BoxGeometry(0.06, 0.25, 0.085), [sx + 0.44, Y(p.y), Z(p.x)], [Math.atan2(Z(q.x) - Z(p.x), Y(q.y) - Y(p.y)), 0, 0], null, '#a4622e'); });
    const heel = new THREE.Shape(); heel.moveTo(-1.85, 0); heel.lineTo(1.85, 0); heel.quadraticCurveTo(2.08, 1.5, 1.95, 2.9); heel.quadraticCurveTo(0, 2.3, -1.95, 2.9); heel.quadraticCurveTo(-2.08, 1.5, -1.85, 0);
    const nl = near ? 2 : 4, lt = near ? 0.1 : 0.2; for (let i = 0; i < nl; i++) slab(heel, sx + 0.46 + i * (lt + 0.08), lt, 1.03 - i * 0.012, -0.1, i % 2 ? '#8a5230' : '#e0a868');
    // 底とかかとの表に絵を貼る
    const face = (mat, shape, x, k, y, h) => { const q = new THREE.ShapeGeometry(shape, 14), p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 2.25) / 4.5, p.getY(i) / h); still.add(mat, q, [x, y, c], [0, Math.PI / 2, 0], [k, 0.95 * k, 1], '#ffffff'); };
    face(M.soleArt, S, sx + 0.427, 1.0, -0.14, 9.5); face(M.heelArt, heel, sx + 0.46 + nl * (lt + 0.08) - 0.032, 1.03 - (nl - 1) * 0.012 - 0.03, -0.08, 2.9);
    for (let i = 0; i < 13; i++) { const a = i / 12, z = i < 4 || i > 8 ? (i < 4 ? -1.6 : 1.6) : mix(-1.6, 1.6, (i - 3) / 6), y = i < 4 ? 2.3 - i * 0.62 : i > 8 ? 2.3 - (12 - i) * 0.62 : 0.4; still.add(M.gold, new Ball(0.1, 8, 6), [sx + 0.46 + nl * (lt + 0.08) - 0.02, y + 0 * a, c + z], null, [0.5, 1, 1], '#ffe2a0'); }
    // 靴の留め金（四角い銀の輪）
    const buckle = new Hoop(1.05, 0.2, 8, 4); still.add(M.gold, buckle, [65.4, near ? 5.55 : 6.7, c + (near ? 1.95 : 0)], near ? [0.9, 0, Math.PI / 4] : [Math.PI / 2, -0.75, Math.PI / 4, 'YXZ'], [1.15, 0.9, 1], '#f4f0e6');
  }
  // 胴: 上着・衿・チョッキの脇
  const half = (x) => 6.1 + 1.9 * step(38, 26, x) - 3.2 * step(23.4, 20.8, x), under = (x) => g.spine(x);
  const fold = (x, z) => { const gather = Math.exp(-(((x - 24.6) / 1.8) ** 2)) + Math.exp(-(((x - 34.4) / 2.4) ** 2)) + Math.exp(-(((x - 42.6) / 2.2) ** 2)); return gather * Math.sin(x * 3.1 + 2.2 * Math.sin(z * 0.9) + z * 0.8); };
  const torso = (x, z) => { const d = Math.abs(z - 14), w = half(x), t = under(x); if (d > w) return null; return d < 3.3 ? g.chest(x, z) - 0.42 : (t + 0.86 - (z > 14 ? 1.7 * smooth((x - 24.2) / 0.6) * smooth((27.8 - x) / 0.6) : 0)) * dome((d - 3.3) / (w - 3.3), 2.6) + 0.24 * fold(x, z) * smooth((d - 4.6) / 0.6) * smooth((w - d) / 0.7); };
  pile.add(M.coat, field(20.8, 45.4, 5.6, 22.4, 88, 84, torso, (x, z) => { const d = Math.abs(z - 14); const sh = 1 + 0.4 * fold(x, z) * smooth((d - 4.6) / 0.6), under = Math.hypot(((x - 28.8 + 0.95) % 1.9) - 0.95 - 0.18, d - 4.15 + 0.14) < 0.5 && x > 28 && x < 41.2; return d < 3.62 ? '#f2c46a' : under ? lin('#5a3038') : d < 4.5 + 0.5 * step(30, 24, x) ? '#c9707a' : Math.abs(d - 4.62 - 0.5 * step(30, 24, x)) < 0.09 ? '#ffd98a' : lin('#ffffff').multiplyScalar(sh); }));
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = 28.8 + i * 1.9, z = 14 + s * 4.15; if (s > 0 && x < 28.4) continue; pile.add(M.gold, new Ball(0.34, 12, 7), [x, torso(x, z) + 0.05, z], null, [1, 0.6, 1]); }
  const onCoat = (x, z, h = 0) => [x, (torso(x, z) ?? 0) + h, z];
  const stitch = (path, col = '#f4cf8e', h = 0.05, pitch = 0.42) => { // [x, z] の折れ線を縫い目にする
    for (let k = 1; k < path.length; k++) { const [ax, az] = path[k - 1], [bx, bz] = path[k], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / pitch)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = mix(ax, bx, t), z = mix(az, bz, t); pile.add(M.thread, new THREE.BoxGeometry(L / n * 0.62, 0.05, 0.085), onCoat(x, z, h), [0, -Math.atan2(bz - az, bx - ax), 0], null, col); } } };
  for (const s of [-1, 1]) { stitch(Array.from({ length: 23 }, (_, i) => [22 + i, 14 + s * (half(22 + i) - 0.75)]), '#f4cf8e', 0.08); stitch(Array.from({ length: 23 }, (_, i) => [22 + i, 14 + s * (half(22 + i) - 1.05)]), '#3a1018', 0.08); stitch([[23.4, 14 + s * 3.9], [22.6, 14 + s * 6.6]]); }
  // 飾り紐: ボタンごとの金の輪
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = 28.8 + i * 1.9; if (s > 0 && x < 28.4) continue; pile.add(M.gold, tube(Array.from({ length: 17 }, (_, j) => { const a = j / 16 * TAU; return onCoat(x + 0.3 * Math.sin(a), 14 + s * (4.2 + 0.62 * (1 - Math.cos(a))), 0.08); }), 0.075, 28, 5), null, null, null, '#f6c060'); }
  const panel = (mat, x0, x1, z0, z1, lift, col, edge = () => 0) => { pile.add(mat, field(x0, x1, z0, z1, 20, 16, (x, z) => (torso(x, z) ?? 0) + lift + edge(x, z), col)); };
  // ポケットのふた（手前と奥）
  for (const [x0, z0, z1] of [[36.6, 18.3, 20.2], [31, 7.7, 9.6]]) { const x1 = x0 + 3.6; panel(M.coat, x0, x1, z0, z1, 0.2, () => '#e07c86'); stitch([[x0 + 0.18, z0 + 0.18], [x1 - 0.18, z0 + 0.18], [x1 - 0.18, z1 - 0.18], [x0 + 0.18, z1 - 0.18], [x0 + 0.18, z0 + 0.18]], '#ffd98a', 0.27, 0.34);
    for (let i = 0; i < 3; i++) { const x = x0 + 0.65 + i * 1.15, z = (z0 + z1) / 2; pile.add(M.gold, new Ball(0.36, 14, 8), onCoat(x, z, 0.26), null, [1, 0.55, 1]); pile.add(M.thread, new Hoop(0.42, 0.05, 6, 20), onCoat(x, z, 0.23), [Math.PI / 2, 0, 0], null, '#4a1420'); } }
  // 格子の当て布と、かがり縫い
  const PA = [28.6, 32.4, 18, 20.4];
  panel(M.patch, ...PA, 0.16, () => '#ffffff');
  for (let x = PA[0]; x <= PA[1] + 0.01; x += 0.47) for (const z of [PA[2], PA[3]]) stitch([[x - 0.14, z - 0.22], [x + 0.14, z + 0.22]], '#fff2cc', 0.24, 1);
  for (let z = PA[2] + 0.4; z < PA[3]; z += 0.47) for (const x of [PA[0], PA[1]]) stitch([[x - 0.22, z - 0.14], [x + 0.22, z + 0.14]], '#fff2cc', 0.24, 1);
  // 当て布を縫う大きな針と糸
  pile.add(M.gold, new Drum(0.03, 0.11, 3.4, 8), onCoat(33.2, 19.2, 0.75), [0.25, 0, 1.15], null, '#f2f6ff');
  pile.add(M.gold, new Hoop(0.17, 0.05, 6, 14), [31.7, (torso(33.2, 19.2) ?? 0) + 1.45, 18.82], [0.25, 0, 1.15], [0.7, 1.4, 1], '#f2f6ff');
  pile.add(M.thread, tube([[31.7, (torso(33.2, 19.2) ?? 0) + 1.45, 18.82], [31, (torso(31, 19) ?? 0) + 2.2, 19.4], [30.4, (torso(30.4, 20) ?? 0) + 0.6, 20], onCoat(31.6, 20.4, 0.2)], 0.05, 30, 5), null, null, null, '#ffe2a0');

  tugs(kit, root, (x, z) => torso(x, z) ?? 0);

  // チョッキのボタン（玉が乗り越える丸い島）
  for (const [bx, bz] of g.BUTTONS) {
    const on = (q, a, h) => { const x = bx + Math.cos(a) * q, z = bz + Math.sin(a) * q; return [x, g.chest(x, z) + h, z]; }, nq = 12, na = 40, p = [], u = [], ix = [];
    for (let i = 0; i <= nq; i++) for (let j = 0; j <= na; j++) { p.push(...on(i / nq * 1.14 + 1e-3, j / na * TAU, i === nq ? -0.1 : 0.06)); u.push(j / na, i / nq); }
    for (let i = 0; i < nq; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, d = a + na + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); }
    const cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cap.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); cap.setIndex(ix); cap.computeVertexNormals(); pile.add(M.gold, cap);
    const hoop = (q, h, rr, col) => pile.add(M.gold, tube(Array.from({ length: 33 }, (_, j) => on(q, j / 32 * TAU, h)), rr, 40, 5), null, null, null, col);
    hoop(1.12, 0.03, 0.13, '#ffe0a0'); hoop(0.72, 0.07, 0.04, '#a86a1c');
    for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) pile.add(M.gold, new Ball(0.08, 6, 4), [bx + a, g.chest(bx + a, bz + b) + 0.07, bz + b], null, null, '#6a3c10');
  }
  // 首巻き（ひだの重なる白い布）
  for (let i = 0; i < 9; i++) { const x = 22.4 - i * 0.44, w = 3.6 - i * 0.12, h = 5.6 + 0.6 * Math.sin(i * 1.3) + (i < 3 ? 0.6 : 0) - Math.max(0, i - 4) * 0.35; pile.add(M.linen, tube(Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI; return [x + 0.25 * Math.sin(k * 1.1 + i), Math.max(0.2, Math.sin(a) ** 0.75 * h), 14 + Math.cos(a) * w]; }), 0.42, 26, 7)); }
  // 腕と袖口
  const armTop = (x) => (x < 30 ? 5.95 : mix(5.95, 3.1, step(30, 43, x))), armW = (x) => 3 - 0.75 * step(31, 43, x);
  const arm = (cz) => (x, z) => { const d = (z - cz) / armW(x), e = x < 23 ? dome((23 - x) / 2.2) : 1; return Math.abs(d) >= 1 ? null : (armTop(x) + 0.16 * Math.sin(x * 2.3 + z * 0.8) * smooth((x - 30) / 2) + 0.28 * Math.sin(x * 3.4 + (z - cz) * 1.6) * Math.exp(-(((x - 31.5) / 2.2) ** 2))) * dome(d, 2.4) * e; };
  still.add(M.coat, field(21, 42.4, 20.4, 26.6, 72, 48, arm(23.5), (x, z) => (Math.abs(z - 23.5 - armW(x) * 0.5) < 0.07 || Math.abs(z - 23.5 + armW(x) * 0.5) < 0.07 ? '#f0b0a0' : lin('#ffffff').multiplyScalar(1 + 0.3 * Math.sin(x * 3.4 + (z - 23.5) * 1.6) * Math.exp(-(((x - 31.5) / 2.2) ** 2))))));
  still.add(M.coat, field(22, 42.4, 1.2, 7.6, 60, 30, arm(4.4)));
  for (const cz of [23.5, 4.4]) { const cuff = (x, z) => { const d = (z - cz) / 2.75; return Math.abs(d) >= 1 ? null : 3.75 * dome(d, 2.4); }; still.add(M.coat, field(40.2, 43.4, cz - 3, cz + 3, 20, 40, cuff, (x) => (x > 43.1 || x < 40.5 ? '#ffe0a0' : '#c25a66')));
    still.add(M.linen, field(43.2, 44.7, cz - 2.6, cz + 2.6, 16, 60, (x, z) => { const d = (z - cz) / (2.35 + 0.1 * Math.sin(x * 9)); return Math.abs(d) >= 1 ? null : (2.75 + 0.22 * Math.sin(z * 7)) * dome(d, 2.4); }));
    for (let i = 0; i < 4; i++) still.add(M.gold, new Ball(0.3, 14, 10), [41.8, cuff(41.8, cz + 0.4 + i * 0.62) + 0.06, cz + 0.4 + i * 0.62], null, [1, 0.7, 1]); }
  still.add(M.skin, field(43.9, 48.2, 20.7, 26.4, 44, 50, (x, z) => { const d = (z - 23.5) / (2 + 0.45 * step(44, 46.6, x)); return Math.abs(d) >= 1 ? null : (2.35 + 0.18 * Math.cos(z * 4.2) * step(45.5, 47.6, x)) * dome(d, 2.8) * dome((x - 44.4) / 4.1, 5); }, (x, z) => lin('#ffffff').lerp(lin('#f2a184'), 0.35 * step(46.6, 47.8, x) * (0.5 + 0.5 * Math.cos(z * 4.2)))));
  pile.build(root, true); 
  // 頭: 高い枕で眠り、顔をこちらへ少し向ける。局所の軸は x=あご, y=顔の正面, z=手前の頬
  const H = new THREE.Group(), C = V3(11.13, 4.41, 11.8); H.position.copy(C); H.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0.78, -0.625, 0), V3(0.6, 0.75, 0.28), V3(-0.175, -0.218, 0.96))).normalize(); root.add(H);
  const bump = (x, z, a, b, w, d) => Math.exp(-(((x - a) / w) ** 2) - ((z - b) / d) ** 2), two = (x, z, a, b, w, d) => bump(x, z, a, b, w, d) + bump(x, z, a, -b, w, d), grin = (x, z) => x + 0.3 * (z / 1.5) ** 2;
  const skull = (x, z) => { const d = z / (4.75 - 1.35 * step(1, 5.6, x) - 0.4 * step(-2.5, -6, x)), e = x / (x > 0 ? 5.95 : 6.5); return Math.abs(d) >= 1 || Math.abs(e) >= 1 ? null : 5.05 * dome(d, 2.3) * dome(e, 2.7); };
  const face = (x, z) => { const y = skull(x, z); if (y === null) return null; const n = clamp((x + 1.7) / 2.9), X = grin(x, z);
    return y + smooth(y / 2.5) * (0.32 * two(x, z, -2, 1.75, 0.55, 1.5) - 0.8 * two(x, z, -0.7, 1.9, 0.9, 1.1) + 0.5 * two(x, z, 1.5, 2.75, 1.2, 1.1) + (0.25 + 1.5 * n ** 1.2) * step(-2.1, -1.4, x) * step(1.95, 1.4, x) * Math.exp(-((z / (0.5 + 0.35 * n)) ** 2))
      + 0.4 * bump(X, z, 3.45, 0, 0.3, 1.35) - 0.45 * bump(X, z, 3.8, 0, 0.13, 1.6) + 0.5 * bump(X, z, 4.17, 0, 0.36, 1.15) - 0.25 * bump(x, z, 4.78, 0, 0.3, 1.3) + 0.6 * bump(x, z, 5.2, 0, 0.6, 1.15)); };
  const blush = (x, z) => { const c = lin('#ffffff'), X = grin(x, z); c.lerp(lin('#ee7a62'), 0.5 * clamp(two(x, z, 1.1, 2.8, 1.15, 1.1))); c.lerp(lin('#f09a80'), 0.35 * bump(x, z, 1.2, 0, 0.9, 0.8)); c.lerp(lin('#c98a74'), 0.45 * clamp(two(x, z, -0.7, 1.9, 1.15, 1.45) - 0.35)); c.lerp(lin('#cf5a54'), 0.85 * clamp(1.5 * (bump(X, z, 3.47, 0, 0.26, 1.2) + bump(X, z, 4.15, 0, 0.3, 1.05)) - 0.25)); c.lerp(lin('#5a1c16'), 0.9 * bump(X, z, 3.8, 0, 0.1, 1.5)); return c; };
  const mesh3 = (p, u, ix, c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (c) q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; };
  const lock = (pts, w, h = w * 0.6, seg = 14, n = 5) => { // 両端の細い房
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), p = [], u = [], ix = [], up = V3(0, 1, 0), T = V3(), A = V3(), N = V3(), o = V3();
    for (let i = 0; i <= seg; i++) { const t = i / seg, f = Math.max(0.02, Math.min(1, 0.35 + t * 3) * Math.min(1, (1 - t) * 1.7) ** 0.8); cv.getPoint(t, o); cv.getTangent(t, T); A.crossVectors(T, up).normalize(); N.crossVectors(A, T).normalize();
      for (let j = 0; j <= n; j++) { const a = j / n * TAU, q = Math.cos(a) * w * f, e = Math.sin(a) * h * f; p.push(o.x + A.x * q + N.x * e, o.y + A.y * q + N.y * e, o.z + A.z * q + N.z * e); u.push(t * 2, j / n * 0.1); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, d = a + n + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); } return mesh3(p, u, ix); };
  const HC = ['#c98b48', '#b5763a', '#d9a560', '#a5682f', '#c48040', '#e2b574'], honey = HC.map((q) => lin(q));
  const comb = (P, na, nt, locks, len, seed) => { // P(s, t, 山) を櫛目の髪にする。s は房の並び、t は毛の流れ
    nt = Math.round(nt * 0.6);
    const q = rng(seed), tint = Array.from({ length: locks + 2 }, () => honey[q() * honey.length | 0]), p = [], u = [], c = [], ix = [], k = new THREE.Color();
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nt; j++) { const s = i / na, t = j / nt, w = Math.max(0, s * locks + 0.35 * Math.sin(t * 5 + s * 23)), n = Math.min(locks, Math.floor(w)), f = clamp(w - n), ridge = Math.sin(f * Math.PI) ** 0.7; p.push(...P(s, t, ridge)); u.push(t * len, s * locks * 0.07); k.copy(tint[n]).lerp(tint[Math.min(locks + 1, n + 1)], smooth((f - 0.75) * 4)).multiplyScalar(0.5 + 0.6 * ridge); c.push(k.r, k.g, k.b); }
    for (let i = 0; i < na; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + 1, d = a + nt + 1; ix.push(a, b, d, b, d + 1, d); } return mesh3(p, u, ix, c); };
  const HP = new Pile(), on = (x, z, h) => [x, (face(x, z) ?? 3) + h, z]; const head = field(-6.45, 5.9, -4.7, 4.7, 96, 80, face, blush, 0.3), hp = head.attributes.position; const hc = head.attributes.color; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i); if (x > -4) continue; const k = Math.min(1, (-4 - x) / 1.2); hc.setXYZ(i, 0.3, 0.15, 0.06); hp.setXYZ(i, -4 - 0.5 * k, Math.max(-1, hp.getY(i)) - 1.2 * k, hp.getZ(i) * (1 - 0.35 * k)); } head.computeVertexNormals(); HP.add(M.skin, head);
  HP.add(M.skin, new Hoop(0.82, 0.27, 10, 22), [-0.35, 1.2, 4.72], [0, 0.25, 0], [0.8, 1.15, 0.9], '#ffc4ae'); HP.add(M.skin, new Ball(0.7, 14, 10), [-0.35, 1.2, 4.6], null, [0.8, 1.1, 0.35], '#e08c74');
  HP.add(M.hair, tube(Array.from({ length: 13 }, (_, i) => { const z = (i / 6 - 1) * 1.5; return on(3.8 - 0.3 * (z / 1.5) ** 2, z, 0.03); }), 0.055, 24, 5), null, null, null, '#5a1c14');
  for (let i = 0; i < 9; i++) { const k = i / 8; HP.add(M.hair, lock([on(2.05 + 0.5 * k, -0.15 - i * 0.05, 0.12), on(2.2 + 0.5 * k, -1 - 0.2 * k, 0.34), on(2 + 0.5 * k, -1.9 - 0.3 * k, 0.32), on(1.5 + 0.4 * k, -2.5 - 0.3 * k, 0.4)], 0.17, 0.13, 9), null, null, null, HC[i % 4]); } // 小さなひげ
  const brim = (a) => 0.5 + 0.47 * (Math.abs(a) / 1.571) ** 1.4; // 生えぎわ
  HP.add(M.hair, comb((s, t, k) => { const a = (s - 0.5) * 4, th = mix(brim(a), 2.05, t), q = Math.sin(th), g0 = smooth(t / 0.14), x = -Math.cos(a) * q * 6.95, z = Math.sin(a) * q * 5.15, b = skull(x, z), o = 1 + (0.02 + 0.05 * k) * g0; let y = Math.cos(th) * 5.45; if (b !== null && th < 1.5) y = Math.max(y, b); return [x * o, y * o + 0.05 + 0.1 * g0, z * o]; }, 156, 14, 30, 2, 3));
  for (let i = 0; i < 9; i++) { const z0 = -3 + i * 0.72, d = 0.5 + 0.5 * Math.sin(i * 2.1), q = (x, z, h) => [x, (skull(x, z) ?? 2.5) + h, z]; HP.add(M.hair, lock([q(-4.9, z0 * 0.8, 0.35), q(-3.9, z0 * 0.95 + 0.1, 0.55), q(-3.1 + 0.3 * d, z0 * 1.05 + 0.35, 0.42), q(-2.6 + 0.5 * d, z0 * 1.1 + 0.8, 0.16)], 0.3, 0.2, 10), null, null, null, HC[i % 6]); }
  HP.build(H, false);
  // 動く鼻・まぶた・眉
  const nose = new THREE.Group(), np = new Pile(), lids = [], brows = [], irises = [];
  const white = phys({ color: '#fbf6ee', roughness: 0.15, clearcoat: 1, emissive: '#6a5a50', emissiveIntensity: 0.3 }), blue = phys({ color: '#2a6f98', roughness: 0.1, clearcoat: 1, emissive: '#123f5c', emissiveIntensity: 0.3 }), black = phys({ color: '#0c0a12', roughness: 0.05, clearcoat: 1 }); nose.position.set(1.15, 5, 0); np.add(M.skin, new Ball(1, 22, 16), [0, 1.25, 0], null, [0.82, 0.84, 0.8], '#ffd0c0');
  for (const s of [-1, 1]) { np.add(M.skin, new Ball(1, 16, 12), [0.22, 0.7, s * 0.72], null, [0.62, 0.62, 0.5], '#ffd8c8'); np.add(M.hole, new Ball(1, 12, 8), [0.53, 1.45, s * 0.35], null, [0.25, 0.24, 0.2]);
    const L = new THREE.Group(), lp = new Pile(), rim = (a) => { const x = 0.62 - 0.55 * a * a, z = a * 1.22; return [x, 0.85 * Math.sqrt(Math.max(0, 1 - (x / 1.02) ** 2 - (z / 1.32) ** 2)) + 0.02, z]; }; L.position.set(-0.7, 3.95, s * 1.92);
    lp.add(M.skin, new Ball(1, 26, 12, 0, TAU, 0, Math.PI / 2), null, null, [1.02, 0.85, 1.32], '#ffd0bc'); lp.add(M.hair, tube(Array.from({ length: 11 }, (_, i) => rim(i / 5 - 1)), 0.085, 24, 6), null, null, null, '#4a2410');
    for (let i = 0; i <= 10; i++) { const a = i / 5 - 1, b = rim(a); lp.add(M.hair, lock([b, [b[0] + 0.22, b[1] + 0.02, b[2] + 0.1 * a], [b[0] + 0.5, b[1] + 0.14, b[2] + 0.28 * a]], 0.06, 0.06, 4), null, null, null, '#4a2410'); } lp.build(L, false); H.add(L); lids.push(L);
    const eye = new THREE.Group(), iris = new THREE.Group(); eye.position.copy(L.position); eye.add(shade(new THREE.Mesh(new Ball(1, 24, 10, 0, TAU, 0, Math.PI / 2), white))); eye.children[0].scale.set(0.96, 0.78, 1.24);
    for (const [r, y, mat] of [[0.54, 0, blue], [0.29, 0.08, black], [0.11, 0.16, white]]) { const d = new THREE.Mesh(new Ball(r, 18, 8), mat); d.scale.y = 0.2; d.position.set(r < 0.2 ? -0.14 : 0, y, r < 0.2 ? 0.14 : 0); iris.add(d); } eye.add(iris); H.add(eye); irises.push(iris);
    const E = new THREE.Group(), bp = new Pile(); for (let i = 0; i < 16; i++) { const a = i / 15, z = s * (0.75 + a * 2.55), x = -1.95 - 0.55 * Math.sin(a * 2.5), y = face(x, z) ?? 4; bp.add(M.hair, lock([[x + 0.3, y - 0.05, z - s * 0.25], [x + 0.02, y + 0.26, z + s * 0.1], [x - 0.3, y + 0.22, z + s * 0.5], [x - 0.35, y + 0.05, z + s * 0.85]], 0.2, 0.15, 7), null, null, null, ['#6b3b1a', '#7d4a22', '#5a3014'][i % 3]); } bp.build(E, false); H.add(E); brows.push(E); }
  np.build(nose, false); H.add(nose);
  // 玉が顔に近づくと薄目を開けて目で追う。遠いときもときどき片目を開ける
  let sniff = 0, bang = 0, was = '', open = 0, peek = 0, last = 0; const look = V3();
  kit.anim.push((t, w) => { const b = w.ball, near = b.x < 27 && b.z < 25 && b.y > 4 && w.nose?.mode !== 'inhale' && w.nose?.mode !== 'fly', dt = clamp(t - last, 0, 0.1); last = t;
    const blink = smooth(1 - Math.abs((t % 3.7) - 0.14) / 0.14); open += ((near ? 1 : 0) - open) * Math.min(1, dt * 2.2); peek = near ? 0 : smooth(Math.sin(t * 0.7) * 5 - 3.6) * 0.62;
    H.updateMatrixWorld(); H.worldToLocal(look.set(b.x, b.y, b.z));
    lids.forEach((L, i) => { const o = Math.max(open, i ? peek : 0) * (1 - blink) * (1 - Math.min(1, sniff * 1.5)), s = i ? 1 : -1; L.position.x = -0.7 - 0.86 * o; L.userData.o = o;
      const dx = look.x + 0.7, dz = look.z - s * 1.92, k = 0.42 / Math.max(1.5, Math.hypot(dx, look.y - 3.95, dz)), x = clamp(dx * k, -0.3, 0.34), z = clamp(dz * k, -0.55, 0.55); irises[i].position.set(x + 0.12, 0.78 * Math.sqrt(Math.max(0.2, 1 - ((x + 0.12) / 0.96) ** 2 - (z / 1.24) ** 2)), z); irises[i].visible = o > 0.12; }); });
  kit.anim.push((t, w) => { const mode = w.nose?.mode; if (mode === 'fly' && was !== 'fly') bang = 1; was = mode; sniff += ((mode === 'inhale' ? 1 : 0) - sniff) * 0.14; bang *= 0.95; const q = 0.3 * sniff * (1 + 0.12 * Math.sin(t * 30)) + 0.2 * bang + 0.012 * Math.sin(t * 1.9); nose.scale.set(1 + q * 0.5, 1 + q, 1 + q); lids.forEach((L, i) => { L.scale.set((1 - 0.25 * bang) * (1 - 0.8 * (L.userData.o || 0)), 1 + 0.06 * sniff * Math.sin(t * 34 + i), 1); L.rotation.z = 0.1 * sniff * Math.sin(t * 27 + i * 2); }); for (const E of brows) E.position.set(-0.5 * sniff + 0.45 * bang, 0.1 * sniff, 0); });
  // 首と、手前・奥へ流れる髪
  still.add(M.skin, tube([[13.6, 2.7, 12.3], [17, 2.8, 12.9], [21.6, 3.4, 13.8]], 2.45, 10, 16), null, null, null, '#e6b89c');
  const bank = (x, z) => 6.05 * dome(clamp(z < 14 ? (8.6 - z) / 5.4 : (z - 17) / 9.6), 3.6) * dome(clamp((x - 13.8) / 10.4, -1, 1), 3.4);
  still.add(M.hair, comb((s, t, k) => { const x0 = mix(3.6, 22.4, s), x = x0 + (x0 - 13) * 0.2 * t * t + 0.45 * Math.sin(t * 6 + s * 11) * t, z = mix(15.6 + 2.6 * step(11, 15, x0), 26.6 + 0.5 * Math.sin(s * 47), t); return [x, Math.max(-0.1, Math.min(bank(x, z), 5.6) * mix(0.35 + 0.4 * step(11, 8, x0), 1, smooth(t / 0.22))) + 0.34 * k - 0.16, z]; }, 176, 18, 44, 2.4, 5));
  still.add(M.hair, comb((s, t, k) => { const x0 = mix(18, 4, s), z = mix(9.2, 3.2 + 0.4 * Math.sin(s * 31), t); return [x0 + (x0 - 12) * 0.15 * t, Math.max(-0.1, Math.min(bank(x0, z), 5)) + 0.3 * k - 0.16, z]; }, 84, 10, 16, 1.6, 9));
  for (let i = 0; i < 34; i++) { const x0 = 4.6 + r() * 17, ph = r() * 7, z0 = 17.4 + 1.6 * step(11, 15, x0) + r() * 3, z1 = 25.6 + r() * 1.6, pts = []; for (let k = 0; k <= 7; k++) { const t = k / 7, x = x0 + (x0 - 13) * 0.22 * t * t + 0.7 * Math.sin(t * 5 + ph) * t, z = mix(z0, z1, t); pts.push([x, Math.max(0.15, Math.min(bank(x, z), 5.4)) + 0.22, z]); } still.add(M.hair, lock(pts, 0.3 + r() * 0.2, 0.24, 14), null, null, null, HC[r() * 6 | 0]); }
  const headY = (x, z) => { const q = H.quaternion.clone().invert(), a = V3(x - C.x, -C.y, z - C.z).applyQuaternion(q), b = V3(0, 1, 0).applyQuaternion(q), A = [[a.x / 6.3, b.x / 6.3], [a.y / 5.1, b.y / 5.1], [a.z / 4.7, b.z / 4.7]], qa = A.reduce((s, v) => s + v[1] ** 2, 0), qb = A.reduce((s, v) => s + 2 * v[0] * v[1], 0), qc = A.reduce((s, v) => s + v[0] ** 2, -1), D = qb * qb - 4 * qa * qc; return D < 0 ? 0 : (-qb + Math.sqrt(D)) / (2 * qa); };
  // 体を渡る縄・結び目・杭
  const surf = (x, z) => Math.max(torso(x, z) || 0, headY(x, z), x > 42.4 ? [17.6, 10.4].reduce((m, c) => { const w = legW(x), cz = c > 14 ? c - 1.7 * smooth((49.2 - x) / 8) : c + 1.2 * smooth((49.2 - x) / 8), d = (z - cz) / w; return Math.max(m, Math.abs(d) < 1 ? top(x) * dome(d, 2.5) : 0); }, 0) : 0, land(x, z));
  const wood = phys({ color: '#b98a54', map: pic('wood'), roughness: 0.75, vertexColors: true });
  const lash = (x0, x1, z0 = 4.6, z1 = 23.4) => { const n = 46, raw = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = mix(x0, x1, t) + 0.12 * Math.sin(i), z = mix(z0, z1, t); return [x, surf(x, z), z]; }), pts = raw.map((p, i) => [p[0], Math.max(p[1], ...[1, 2, 3].map((k) => Math.max((raw[i - k]?.[1] ?? 0), (raw[i + k]?.[1] ?? 0)) - k * 0.75)) + 0.11, p[2]]);
    ropes.add(M.rope, tube(pts, 0.13, 70, 5)); for (const p of [pts[0], pts[n]]) { still.add(wood, new Drum(0.16, 0.24, 1.5, 9), [p[0], p[1] + 0.35, p[2]], [0.15, 0, 0.1]); for (let k = 0; k < 3; k++) ropes.add(M.rope, new Hoop(0.27, 0.1, 5, 11), [p[0], p[1] + 0.2 + k * 0.17, p[2]], [Math.PI / 2 + 0.1, 0.1 * k, 0]); }
    ropes.add(M.rope, new THREE.TorusKnotGeometry(0.24, 0.1, 28, 5), [pts[34][0], pts[34][1] + 0.14, pts[34][2]], [Math.PI / 2, 0, r() * 3]); };
  const ropes = new Pile(); [[44.6, 45.4], [48.2, 47.6], [50.6, 51.6], [55.4, 54.8], [58, 58.9], [61.6, 61]].forEach(([a, b]) => lash(a, b)); lash(23.2, 22.6, 4, 20.2); lash(20.2, 20.4, 7, 19);
  ropes.build(root, true);
  still.build(root, false);
  // 指（ときどき動く）
  const nail = phys({ color: '#ffd9c6', roughness: 0.25, clearcoat: 0.8 });
  [[22, 1.75, 1.02], [23.15, 2, 1.08], [24.3, 1.85, 1.04], [25.35, 1.45, 0.92]].forEach(([z, len, w], i) => {
    const hold = new THREE.Group(); hold.position.set(47.6, 1.72, z); let at = hold, parts = [];
    for (const [l, k] of [[len, 1], [len * 0.68, 0.92], [len * 0.52, 0.84]]) { const j = new THREE.Group(), m = shade(new THREE.Mesh(new THREE.CapsuleGeometry(0.6 * w * k, l, 5, 14), M.skin)); paintGeo(m.geometry, '#ffffff'); m.rotation.z = Math.PI / 2; m.position.x = l / 2; j.add(m); at.add(j); parts.push(j); const nx = new THREE.Group(); nx.position.x = l; j.add(nx); at = nx; if (k === 0.84) { const q = shade(new THREE.Mesh(new Ball(0.42, 16, 10), nail)); q.scale.set(1, 0.34, 0.78); q.position.set(l * 0.75, 0.46 * w, 0); j.add(q); } }
    root.add(hold); hold.rotation.y = -0.05 + i * 0.03;
    kit.anim.push((t) => { const k = Math.max(0, Math.sin(t * 9 - i * 0.7)) * Math.max(0, Math.sin(t * 0.55 + (i > 1 ? 2.2 : 0)) - 0.72) * 3.2 + twitch; parts[0].rotation.z = 0.2 + 0.4 * k; parts[1].rotation.z = -0.32 - 0.25 * k; parts[2].rotation.z = -0.26 - 0.2 * k; });
  });
  const th = shade(new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 2.4, 5, 14), M.skin)); paintGeo(th.geometry, '#ffffff'); th.position.set(46.4, 1, 21.1); th.rotation.set(0, 0.5, Math.PI / 2 - 0.12); root.add(th);
  return { surf, land, M, wood };
}

// ---- 荷を運んで行き来する小人 ----
function walkers(root, floor) {
  const part = (g, col, coat = 0) => { paintGeo(g, col); g.setAttribute('aCoat', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(coat), 1)); return g.index ? g.toNonIndexed() : g; };
  const shapes = [part(new Drum(0.08, 0.16, 0.32, 6).translate(0, 0.34, 0), '#ffffff', 1), part(new THREE.SphereGeometry(0.095, 6, 4).translate(0, 0.58, 0), '#ffd2ae'), part(new Drum(0.16, 0.16, 0.025, 8).translate(0, 0.65, 0), '#2c2430'), part(new Drum(0.075, 0.095, 0.12, 6).translate(0, 0.71, 0), '#2c2430')], torso = shapes[0].attributes.position.count, geo = mergeGeometries(shapes);
  const leg = part(new THREE.BoxGeometry(0.07, 0.24, 0.08).translate(0, -0.12, 0), '#4a3426');
  const load = mergeGeometries([part(new Drum(0.13, 0.13, 0.3, 8).rotateZ(Math.PI / 2).translate(0, 0.88, 0), '#c98a4a'), part(new Hoop(0.135, 0.018, 4, 10).rotateY(Math.PI / 2).translate(0.09, 0.88, 0), '#4a4a55')]);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCoat;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = mix(color.rgb, instanceColor.rgb, aCoat);'); };
  m.customProgramCacheKey = () => 'lilliput-walk';
  // [x0, z0, x1, z1, 人数]
  const paths = [[29, 36.6, 45, 36.6, 12], [46, 36.8, 55, 36.8, 6], [48, 22.4, 67, 22.4, 12], [50, 25.4, 68, 24.6, 10], [70, 13, 82, 19, 7], [29, 9.2, 41, 9.2, 10], [29, 18.8, 41, 18.8, 9], [46, 15.6, 66, 15.6, 9], [46, 19.6, 66, 19.6, 9], [14.6, 26.6, 18.6, 26.4, 4], [28.5, 30, 45, 30, 7]];
  const L = [], r = rng(88), coats = ['#d8423a', '#2f6fb8', '#f0b32e', '#3f9a5a', '#8a4fa0', '#f3ead8'];
  for (const [x0, z0, x1, z1, n] of paths) { const H = Array.from({ length: 49 }, (_, i) => floor(mix(x0, x1, i / 48), mix(z0, z1, i / 48))), len = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) L.push({ x0, z0, x1, z1, H, len, k: (i + r() * 0.5) / n * 2, v: 0.75 + r() * 0.12, side: r() * 0.4 - 0.2, col: coats[r() * coats.length | 0] }); }
  const n = L.length, mk = (g, count) => { const q = new THREE.InstancedMesh(g, m, count); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; for (let i = 0; i < count; i++) q.setColorAt(i, lin('#ffffff')); root.add(q); return q; };
  const men = mk(geo, n), legs = mk(leg, n * 2), loads = mk(load, Math.ceil(n / 3));
  L.forEach((w, i) => men.setColorAt(i, lin(w.col)));
  // 影は胴だけ
  legs.castShadow = loads.castShadow = false; men.onBeforeShadow = () => geo.setDrawRange(0, torso); men.onAfterShadow = () => geo.setDrawRange(0, Infinity);
  const o = new THREE.Object3D(), Q = new THREE.Object3D(); o.scale.setScalar(1.05);
  const step = (t) => { for (let i = 0; i < n; i++) { const w = L[i], c = (w.k + t * w.v / w.len) % 2, u = c < 1 ? c : 2 - c, j = u * 48, a = j | 0, h = w.H[a] + (w.H[Math.min(48, a + 1)] - w.H[a]) * (j - a), gait = t * 9 + i, dx = w.x1 - w.x0, dz = w.z1 - w.z0;
    o.position.set(w.x0 + dx * u - dz / w.len * w.side, h + 0.03 * Math.abs(Math.sin(gait)), w.z0 + dz * u + dx / w.len * w.side); o.rotation.set(0, Math.atan2(dx, dz) + (c < 1 ? 0 : Math.PI), 0); o.updateMatrix(); men.setMatrixAt(i, o.matrix); if (i % 3 === 0) loads.setMatrixAt(i / 3, o.matrix);
    for (const s of [0, 1]) { Q.position.set(s ? 0.06 : -0.06, 0.23, 0); Q.rotation.x = (s ? 0.6 : -0.6) * Math.sin(gait); Q.updateMatrix(); Q.matrix.premultiply(o.matrix); legs.setMatrixAt(i * 2 + s, Q.matrix); } }
    men.instanceMatrix.needsUpdate = legs.instanceMatrix.needsUpdate = loads.instanceMatrix.needsUpdate = true; };
  step(0); return step;
}

// ---- 小人の群れ ----
function crowd(kit, list) {
  const part = (g, col, k, coat = 0) => { paintGeo(g, col); const n = g.attributes.position.count; g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); g.setAttribute('aCoat', new THREE.BufferAttribute(new Float32Array(n).fill(coat), 1)); return g.index ? g.toNonIndexed() : g; };
  const body = () => [
    part(new Drum(0.1, 0.1, 0.2, 4, 1, true).rotateY(Math.PI / 4).scale(1.1, 1, 0.55).translate(0, 0.1, 0), '#4a3426', 0), part(new Drum(0.075, 0.155, 0.3, 6, 1, true).translate(0, 0.32, 0), '#ffffff', 0, 1), part(new Drum(0.133, 0.133, 0.035, 6, 1, true).translate(0, 0.27, 0), '#f3d27a', 0),
    part(new Ball(0.09, 6, 3).translate(0, 0.545, 0), '#ffd2ae', 0), part(new THREE.CircleGeometry(0.155, 7).rotateX(-Math.PI / 2).translate(0, 0.605, 0), '#2c2430', 0), part(new Drum(0.07, 0.092, 0.11, 5, 1, true).translate(0, 0.66, 0), '#2c2430', 0), part(new THREE.CircleGeometry(0.07, 5).rotateX(-Math.PI / 2).translate(0, 0.715, 0), '#2c2430', 0),
    part(new Drum(0.036, 0.042, 0.26, 3, 1, true).translate(-0.12, 0.33, 0), '#ffffff', 1, 1), part(new Drum(0.036, 0.042, 0.26, 3, 1, true).translate(0.12, 0.33, 0), '#ffffff', 2, 1),
    part(new THREE.TetrahedronGeometry(0.055, 0).translate(-0.12, 0.19, 0), '#ffd2ae', 1), part(new THREE.TetrahedronGeometry(0.055, 0).translate(0.12, 0.19, 0), '#ffd2ae', 2)];
  const sizes = body().map((q) => q.attributes.position.count), skip = sizes[0], shape = sizes[1] + sizes[2] + sizes[3];
  const plain = mergeGeometries(body()), waver = mergeGeometries([...body(), part(new Drum(0.014, 0.014, 0.78, 3, 1, true).translate(0.14, 0.72, 0.03), '#8a5a2c', 3), part(new THREE.PlaneGeometry(0.42, 0.27, 3, 1).translate(0.36, 0.96, 0.03), '#ffffff', 4, 1)]);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true, side: THREE.DoubleSide }), o = new THREE.Object3D(), r = rng(77), coats = ['#d8423a', '#2f6fb8', '#f0b32e', '#3f9a5a', '#8a4fa0', '#f3ead8', '#e27a3a', '#2aa3a8'], blocks = {};
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime, uBall, uCheer });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart, aCoat; uniform float uTime, uCheer; uniform vec3 uBall;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = mix(color.rgb, instanceColor.rgb, aCoat);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 seat = instanceMatrix[3].xyz; float ph = fract(sin(dot(seat.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.283;
        float ex = max(smoothstep(8.5, 2.5, distance(seat, uBall)), uCheer);
        if (aPart > .5) { float sd = aPart < 1.5 ? -1. : 1.; vec3 pv = vec3(sd * .1, .43, 0.); float a = sd * (.2 + ex * (2.3 + .45 * sin(uTime * 9. + ph)));
          if (aPart > 2.5) { a = -.12 + .35 * ex * sin(uTime * 6. + ph); pv = vec3(.14, .4, 0.); if (aPart > 3.5) transformed.z += .06 * sin(uTime * 7. + ph - transformed.x * 9.) * (transformed.x - .14) * 4.; }
          vec3 q = transformed - pv; float c = cos(a), n = sin(a); transformed = pv + vec3(c * q.x - n * q.y, n * q.x + c * q.y, q.z); }
        transformed.y += abs(sin(uTime * (5.5 + ph * .25) + ph)) * .3 * ex;`);
  };
  m.customProgramCacheKey = () => 'lilliput-crowd2';
  for (const [x, y, z, look] of list) (blocks[`${Math.floor(x / 14)}_${z > 27 ? 1 : 0}_${r() < 0.3 ? 1 : 0}`] ||= []).push([x, y, z, look ?? r() * TAU, 0.92 + r() * 0.3, coats[r() * coats.length | 0]]);
  for (const [k, set] of Object.entries(blocks)) {
    const im = new THREE.InstancedMesh(k.endsWith('1') ? waver : plain, m, set.length); set.forEach(([x, y, z, a, s, c], i) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, lin(c)); });
    im.computeBoundingSphere(); im.boundingSphere.radius += 1;
    // 影は胴と頭の形だけ
    const all = im.geometry; im.onBeforeShadow = () => all.setDrawRange(skip, shape); im.onAfterShadow = () => all.setDrawRange(0, Infinity);
    im.castShadow = im.receiveShadow = true; im.userData.fx = true; kit.base.add(im);
  }
}

// ---- 船 ----
function ship(root, M, pile, { x0, x1, z0, z1, y, bow = 3.2, mast = 6.5, sail = '#fff6e2', hull = '#9a5f34', band = '#2f6fb8', sails = 2 }) {
  const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2 + 0.16, n = 26, m = 9, p = [], u = [], c = [], idx = [];
  for (let i = 0; i <= n; i++) { const t = i / n, z = mix(z1 + 0.35, z0 - bow, t), k = z > z0 ? 1 : Math.sqrt(Math.max(0, 1 - ((z0 - z) / bow) ** 1.8)), lift = 1.1 * Math.max(0, (z0 - z) / bow) ** 1.6 + 0.35 * step(z1 - 1, z1 + 0.4, z);
    for (const s of [-1, 1]) for (let j = 0; j <= m; j++) { const q = j / m, h = mix(y + 0.02 + lift, -1.2, q), w = hw * k * (1 - 0.5 * q ** 2.4) + 0.1 * Math.sin(q * 3); p.push(cx + s * w, h, z - 0.4 * (1 - q) * (t > 0.99 ? 1 : 0)); u.push(z / 4, h / 4); const col = lin(q < 0.13 ? '#f0c25a' : q < 0.32 ? band : hull); c.push(col.r, col.g, col.b); } }
  const W = (m + 1) * 2; for (let i = 0; i < n; i++) for (const s of [0, m + 1]) for (let j = 0; j < m; j++) { const a = i * W + s + j, b = a + 1, d = a + W, e = d + 1; s ? idx.push(a, b, d, b, e, d) : idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); pile.add(M.hull, g);
  pile.add(M.hull, box(hw * 2, y + 1.1, 0.2), [cx, (y - 0.9) / 2 + 0.1, z1 + 0.32], null, null, hull);
  const S = new THREE.Shape(); S.moveTo(-hw * 0.97, 0); for (let i = 0; i <= 12; i++) { const t = i / 12; S.lineTo(-hw * 0.97 * Math.sqrt(Math.max(0, 1 - t ** 1.8)), t * bow); } for (let i = 12; i >= 0; i--) { const t = i / 12; S.lineTo(hw * 0.97 * Math.sqrt(Math.max(0, 1 - t ** 1.8)), t * bow); }
  const fore = new THREE.ShapeGeometry(S); pile.add(M.hull, fore, [cx, y + 0.12, z0], [-Math.PI / 2, 0, 0], null, '#e0b27a');
  pile.add(M.hull, new Drum(0.06, 0.13, 2.8, 8), [cx, y + 1.5, z0 - bow - 0.9], [-1.15, 0, 0], null, '#8a5a34');
  const mz = z0 - 0.75; pile.add(M.hull, new Drum(0.11, 0.2, mast + 1.6, 10), [cx, y + mast / 2 + 0.8, mz], null, null, '#a8713c');
  for (let i = 0; i < sails; i++) { const w = hw * (1.55 - i * 0.45), h = mast * (sails > 1 ? (i ? 0.33 : 0.5) : 0.7), yy = y + (i ? mast * 0.86 : mast * 0.4), q = new THREE.PlaneGeometry(w * 2, h, 14, 8), a = q.attributes.position; for (let k = 0; k < a.count; k++) { const X = a.getX(k) / w, Y = a.getY(k) / h; a.setXYZ(k, a.getX(k) * (1 - 0.12 * Math.max(0, Y)), a.getY(k) + 0.14 * X * X * (Y < 0 ? 1.6 : 0), 0.55 * (1 - X * X) * (1 - (Y * 2) ** 2 * 0.7)); } q.computeVertexNormals(); pile.add(M.canvas || M.sail, q, [cx, yy, mz + 0.12], null, null, sail); pile.add(M.hull, new Drum(0.06, 0.06, w * 2.1, 8), [cx, yy + h / 2, mz + 0.1], [0, 0, Math.PI / 2], null, '#8a5a34'); }
  for (const s of [-1, 1]) for (const e of [0.6, -0.9]) pile.add(M.hull, tube([[cx, y + mast, mz], [cx + s * hw * 0.55, y + mast * 0.48, mz - e * 0.5], [cx + s * hw * 0.98, y + 0.3, mz - e]], 0.022, 6, 4), null, null, null, '#5a4024');
  return { flag: [cx, y + mast + 1.5, mz], col: band };
}

const flags = (kit, list) => { // 風にはためく旗。[x, y, z, 色, 幅]
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.55, 10, 2).translate(0.5, 0, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, c, w = 1], i) => { o.position.set(x, y, z); o.rotation.y = -0.5; o.scale.set(w, w, w); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, lin(c)); });
  im.material.onBeforeCompile = (s) => { s.uniforms.uTime = uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fw = sin(uTime * 6. - position.x * 7. + instanceMatrix[3].x) * .16 * position.x; transformed.z += fw; transformed.y += fw * .3;'); };
  im.material.customProgramCacheKey = () => 'lilliput-flag'; im.castShadow = true; kit.base.add(im); };

const mats = {}, wood = () => (mats.wood ||= phys({ color: '#ffffff', map: pic('wood'), bumpMap: pic('wood'), bumpScale: 1.2, roughness: 0.6, vertexColors: true }));
const plaster = () => (mats.wall ||= phys({ color: '#ffffff', map: pic('wall', 1024), emissive: '#ffab3d', emissiveMap: pic('glow', 1024), emissiveIntensity: 1.5, roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }));
const tiles = () => (mats.tiles ||= phys({ color: '#ffffff', map: pic('roof', 1024), bumpMap: pic('roof', 1024), bumpScale: 2, roughness: 0.6, vertexColors: true, side: THREE.DoubleSide }));

// ---- 時刻 ----
// 0 朝の浜、1 昼の服の上、2 夕焼けの港、3 日暮れの都
const HOURS = [
  { sun: '#ffc08a', power: 3.9, at: [-18, 19, 24], rim: '#ff9ec0', rimP: 2.1, fill: '#b8b4f0', floor: '#a87490', fillP: 0.3, haze: '#e4a8bc', env: 0.34, bloom: 0.17, top: '#86aede', low: '#ffb0a0', sky: 0.8 },
  { sun: '#ffedc8', power: 3.9, at: [-24, 34, 20], rim: '#cfeaf2', rimP: 1.5, fill: '#cfeaf2', floor: '#7fc3d8', fillP: 0.25, haze: '#57a7c4', env: 0.62, bloom: 0.14, top: '#2f8fd0', low: '#8fd0ea', sky: 0 },
  { sun: '#ff9440', power: 3.5, at: [-32, 15, 22], rim: '#b07ad8', rimP: 2, fill: '#ffb890', floor: '#7a4a78', fillP: 0.45, haze: '#d87868', env: 0.42, bloom: 0.2, top: '#5a4a9a', low: '#ff8a3c', sky: 0.92 },
  { sun: '#e0707c', power: 1.05, at: [-32, 13, 20], rim: '#5a70e0', rimP: 2.6, fill: '#7486e8', floor: '#4c3450', fillP: 0.85, haze: '#2c2860', env: 0.2, bloom: 0.34, top: '#101640', low: '#a84a70', sky: 0.96 },
];
const KEYS = ['sun', 'rim', 'fill', 'floor', 'haze', 'top', 'low'];
for (const h of HOURS) for (const k of KEYS) h[k] = new THREE.Color(h[k]);
let hour = 0, night = 0, chest = 0, seen = null;
const sky = { uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uA: { value: 0 }, uNight: { value: 0 } }, glows = [], last = V3(), setTo = { x: NaN, y: NaN }, camBase = { x: 0, y: 0 };
const hourAt = (b) => (b.z >= 26.5 && b.x < 62 ? 2 + step(17, 50, b.x) : b.x >= 42 ? mix(0.15, 1, step(72, 52, b.x)) : 1 + 0.5 * step(30, 14, b.x));
function daylight(env, b) {
  // 復帰やワープで玉が飛んだら、その場の時刻にすぐ合わせる
  const jump = seen !== env.scene || Math.hypot(b.x - last.x, b.z - last.z) > 6; seen = env.scene; last.set(b.x, b.y, b.z);
  const want = hourAt(b); hour = jump ? want : hour + (want - hour) * Math.min(1, env.dt * 1.1); night = step(1.6, 3, hour);
  const i = Math.min(2, Math.floor(hour)), k = hour - i, A = HOURS[i], B = HOURS[i + 1], n = (key) => mix(A[key], B[key], k), c = (out, key) => out.copy(A[key]).lerp(B[key], k);
  c(sky.uTop.value, 'top'); c(sky.uLow.value, 'low'); sky.uA.value = n('sky'); sky.uNight.value = night;
  mats.wall && (mats.wall.emissiveIntensity = mix(0.5, 3, night)); mats.lamp && (mats.lamp.emissiveIntensity = mix(0.7, 3.4, night));
  if (!env.scene.fog) return jump; // 1984年の描画では光を触らない
  c(env.sun.color, 'sun'); env.sun.intensity = n('power'); env.sun.position.set(mix(A.at[0], B.at[0], k), mix(A.at[1], B.at[1], k), mix(A.at[2], B.at[2], k));
  c(env.rim.color, 'rim'); env.rim.intensity = n('rimP'); c(env.fill.color, 'fill'); c(env.fill.groundColor, 'floor'); env.fill.intensity = n('fillP');
  c(env.haze.color, 'haze'); env.haze.near = mix(16, 12, night); env.haze.far = mix(62, 56, night);
  env.scene.environmentIntensity = n('env'); env.bloom.strength = n('bloom');
  return jump;
}
// 胸を渡る間は視野を左上へ寄せ、ガリバーの両目と口まで画面に入れる
function peekFace(env, b, jump) {
  const on = b.x > 21 && b.x < 40 && b.z < 19.5 && b.y > 4 ? 1 : 0, cam = env.camera, v = cam.view;
  chest += (on - chest) * Math.min(1, env.dt * 1.6); if (jump || !env.dt) chest = on;
  if (!v) return;
  if (v.offsetX !== setTo.x || v.offsetY !== setTo.y) { camBase.x = v.offsetX; camBase.y = v.offsetY; }
  const k = chest < 0.002 ? 0 : chest; setTo.x = camBase.x - 0.075 * v.fullWidth * k; setTo.y = camBase.y - 0.14 * v.fullHeight * k;
  if (v.offsetX !== setTo.x || v.offsetY !== setTo.y) cam.setViewOffset(v.fullWidth, v.fullHeight, setTo.x, setTo.y, v.width, v.height);
}
const soft = () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
// 夕空・ちょうちん・かがり火・灯りのにじみ
function evening(kit, root, B) {
  // 夕空: 玉の向こう遠くに置いた幕。物のない所だけに見える
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(130, 90), new THREE.ShaderMaterial({ uniforms: sky, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uTop, uLow; uniform float uA, uNight; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec3 c = mix(uLow, uTop, smoothstep(.5, .74, vU.y)); vec2 p = vU * vec2(260., 180.), f = fract(p) - .5; c += uNight * step(.985, h(floor(p))) * smoothstep(.22, .05, length(f)) * smoothstep(.55, .7, vU.y); gl_FragColor = vec4(c, uA);
      #include <colorspace_fragment>
      }` }));
  const dir = V3(1, 0.98, 1).normalize(); dome.lookAt(dir); dome.userData.fx = true; dome.renderOrder = -1; dome.frustumCulled = false; root.add(dome);
  const tex = soft(), P = new Pile(), iron = phys({ color: '#ffffff', roughness: 0.55, metalness: 0.5, vertexColors: true }), stone = phys({ color: '#ffffff', roughness: 0.9, vertexColors: true });
  const ground = (x, z) => Math.max(B.surf(x, z) || -9, 0.9);
  // ちょうちんの列: 都の広場と港の奥
  const paper = [];
  for (const [x0, x1, z, y, n] of [[42, 58, 27.3, 4.3, 17], [14, 26.5, 26.7, 5.2, 13], [28, 40, 27.2, 4.4, 11]]) {
    for (let i = 0; i <= 3; i++) { const x = mix(x0, x1, i / 3); P.add(iron, new Drum(0.05, 0.08, y - 0.6, 6), [x, (y + 0.6) / 2, z], null, null, '#5a3420'); }
    const hang = (u) => y - 0.34 * Math.abs(Math.sin(u * Math.PI * 3));
    P.add(iron, tube(Array.from({ length: 25 }, (_, i) => [mix(x0, x1, i / 24), hang(i / 24), z]), 0.025, 72, 4), null, null, null, '#3a2418');
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; paper.push([mix(x0, x1, u), hang(u) - 0.33, z]); }
  }
  const body = new Pile(), shell = new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.3 });
  shell.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); };
  body.add(shell, new Ball(0.24, 10, 8), null, null, [1, 1.2, 1]); body.add(shell, new Drum(0.13, 0.13, 0.09, 8), [0, 0.29, 0], null, null, '#301810'); body.add(shell, new Drum(0.13, 0.13, 0.09, 8), [0, -0.29, 0], null, null, '#301810');
  const lamps = new THREE.InstancedMesh(mergeGeometries([...body.by.values()][0]), shell, paper.length), o = new THREE.Object3D();
  paper.forEach(([x, y, z], i) => lamps.setColorAt(i, lin(['#ff4a30', '#ffd27a', '#ff8a3a'][i % 3]))); lamps.userData.fx = true; lamps.frustumCulled = false; root.add(lamps);
  // かがり火: 台と薪
  const fires = [[43.6, 27.1], [54.9, 27.2], [57.2, 30.2], [57.2, 34.8], [45, 37], [33.5, 26.6], [19, 33.4], [27.3, 27]].map(([x, z]) => [x, ground(x, z), z]);
  for (const [x, y, z] of fires) {
    P.add(stone, new Drum(0.36, 0.46, 0.22, 9), [x, y + 0.11, z], null, null, '#8a8490');
    for (let i = 0; i < 3; i++) { const a = i * 2.094; P.add(iron, new Drum(0.035, 0.035, 1.15, 5), [x + 0.17 * Math.cos(a), y + 0.7, z + 0.17 * Math.sin(a)], [-0.24 * Math.sin(a), 0, 0.24 * Math.cos(a)], null, '#2c2630'); }
    P.add(iron, new Drum(0.42, 0.2, 0.3, 10, 1, true), [x, y + 1.3, z], null, null, '#3a3040'); P.add(iron, new Hoop(0.42, 0.04, 5, 14).rotateX(Math.PI / 2), [x, y + 1.45, z], null, null, '#c8a058');
  }
  P.build(root, false);
  const flame = new THREE.InstancedMesh(new THREE.ConeGeometry(0.23, 0.85, 7, 1, true).translate(0, 0.42, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), fires.length * 3);
  for (let i = 0; i < flame.count; i++) flame.setColorAt(i, lin(['#e02a00', '#ff6200', '#ffa818'][i % 3]));
  flame.userData.fx = true; flame.frustumCulled = false; root.add(flame);
  const points = (list, size, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); const m = new THREE.PointsMaterial({ map: tex, color: col, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const q = new THREE.Points(g, m); q.userData.fx = true; q.frustumCulled = false; root.add(q); return m; };
  const small = points([...glows, ...paper], 1.9, '#ff9a40'), big = points(fires.map(([x, y, z]) => [x, y + 1.8, z]), 5.5, '#ff7a28');
  // 足もとの明かり溜まり
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: '#ff9438', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), fires.length + 9);
  [...fires.map(([x, y, z]) => [x, y, z, 5]), ...[31, 35, 39, 43, 47, 51].map((x) => [x, 0.9, 35.4, 3]), [47, 0.9, 28.8, 3], [53, 0.9, 28.8, 3], [49.5, 0.9, 31.5, 6]].forEach(([x, y, z, s], i) => { o.position.set(x, y + 0.05, z); o.scale.setScalar(s); o.updateMatrix(); pool.setMatrixAt(i, o.matrix); });
  pool.userData.fx = true; root.add(pool);
  kit.anim.push((t, w) => {
    const b = w.ball, lit = step(1.2, 2.6, hour);
    dome.position.set(b.x - dir.x * 62, b.y - dir.y * 62, b.z - dir.z * 62); dome.visible = sky.uA.value > 0.01;
    paper.forEach(([x, y, z], i) => { const a = 0.09 * Math.sin(t * 1.7 + i * 1.3); o.position.set(x + a * 0.3, y, z + a * 0.3); o.rotation.set(a, 0, a); o.scale.setScalar(1); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); }); lamps.instanceMatrix.needsUpdate = true;
    shell.emissiveIntensity = 0.15 + 1.5 * night;
    for (let i = 0; i < flame.count; i++) { const [x, y, z] = fires[i / 3 | 0], k = i % 3, q = lit * (1 + 0.22 * Math.sin(t * 13 + i * 2.1) + 0.13 * Math.sin(t * 23 + i)); o.position.set(x + (k - 1) * 0.09, y + 1.36, z + (k === 1 ? 0.08 : -0.04)); o.rotation.set(0.12 * Math.sin(t * 7 + i), 0, 0.14 * Math.sin(t * 9 + i * 3)); o.scale.set((1.25 - k * 0.3) * lit, (0.75 + k * 0.28) * q, (1.25 - k * 0.3) * lit); o.updateMatrix(); flame.setMatrixAt(i, o.matrix); }
    flame.instanceMatrix.needsUpdate = true;
    small.opacity = 0.75 * night; big.opacity = lit * (0.3 + 0.5 * night) * (0.92 + 0.08 * Math.sin(t * 11)); pool.material.opacity = 0.55 * night;
  });
}
// 難破船の甲板と浜: 当たりの床に貼る絵。割れた板・ロープ・潮だまり・吹きよせた砂
// クレーンの床と砂のすき間に玉が挟まっている間だけ、抜ける向きに光が走る
function wayOut(kit, root, top) {
  const shape = new THREE.Shape(); [[0.24, 0], [-0.15, 0.21], [-0.05, 0], [-0.15, -0.21]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const geo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), arrows = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const mat = new THREE.MeshBasicMaterial({ color: '#ff3a00', toneMapped: false, fog: false, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), a = new THREE.Mesh(geo, mat), x = 70.65 + s * (0.55 + i * 0.5), z = 19.25 + i * 0.5; a.position.set(x, top(x, Math.max(19.01, z)) + 0.15, z); a.rotation.y = s > 0 ? -Math.PI / 4 : -Math.PI * 3 / 4; a.scale.setScalar(1.15); a.userData.fx = true; a.visible = false; a.renderOrder = 3; a.userData.i = i; root.add(a); arrows.push(a); }
  let since = -1, k = 0, prev = 0;
  kit.anim.push((t, w) => {
    const b = w.ball, stuck = b.x > 69.6 && b.x < 71.7 && b.z > 18.55 && b.z < 19.2 && b.y < 1.5 && Math.hypot(b.vx, b.vz) < 0.35, dt = Math.min(0.1, Math.max(0, t - prev)); prev = t;
    since = stuck ? (since < 0 || since > t ? t : since) : -1; k = clamp(k + (since >= 0 && t - since > 0.6 ? dt : -dt) * 2.5);
    for (const a of arrows) { a.visible = k > 0; a.material.opacity = k * (0.45 + 0.55 * Math.max(0, Math.sin(t * 6 - a.userData.i * 1.3))); }
  });
}
function wreckDeck(kit, root, B) {
  const X0 = 69, Z0 = 19, W = 13, D = 10.2;
  const on = (x, z) => (x >= 77 && z >= 24 && z <= 29) || (x >= 74 && x < 77 && z >= 25 && z <= 28) || (x >= 69 && x < 74 && z >= 25 && z <= 28) || (x >= 69 && x <= 73 && z >= 19 && z < 25);
  const tex = canvasTex(1024, (g, s) => {
    const r = rng(63), X = (x) => (x - X0) / W * s, Z = (z) => (z - Z0) / D * s, u = s / W, v = s / D;
    const blob = (x, z, rx, rz, col, n = 11) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, k = 0.72 + 0.4 * r(), px = X(x) + Math.cos(a) * rx * u * k, pz = Z(z) + Math.sin(a) * rz * v * k; i ? g.quadraticCurveTo(px + (r() - 0.5) * 22, pz + (r() - 0.5) * 22, px, pz) : g.moveTo(px, pz); } g.closePath(); g.fill(); };
    const line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
    // 甲板の板: 中ほどは日にさらされて白く、縁は潮で黒ずむ
    const deck = 73.6, tone = ['#b98a58', '#a87848', '#c49a66', '#9a6c40', '#b08456'];
    for (let j = 0, z = 24; z < 29; j++, z += 0.62) for (let x = deck - (j % 3) * 0.9; x < 82;) {
      const len = 1.8 + r() * 2.2, a = Math.max(deck + 0.4 * r(), x), e = Math.min(82, x + len); x += len; if (e - a < 0.2) continue;
      g.fillStyle = tone[r() * tone.length | 0]; g.fillRect(X(a), Z(z), X(e) - X(a), 0.62 * v);
      for (let i = 0; i < 7; i++) { const zz = z + 0.08 + r() * 0.48; line([[a + 0.05, zz], [mix(a, e, 0.5), zz + (r() - 0.5) * 0.07], [e - 0.05, zz]], r() < 0.6 ? 'rgba(70,40,18,.35)' : 'rgba(255,230,190,.3)', 1.5 + r() * 2); }
      line([[a, z + 0.03], [e, z + 0.03]], 'rgba(255,235,200,.55)', 4); line([[a, z + 0.62], [e, z + 0.62]], '#2e1a0c', 8); line([[e, z], [e, z + 0.62]], '#2e1a0c', 6);
      for (const nx of [a + 0.16, e - 0.16]) { g.fillStyle = '#2a2024'; g.beginPath(); g.arc(X(nx), Z(z + 0.3), 6, 0, TAU); g.fill(); g.fillStyle = 'rgba(190,90,40,.45)'; g.fillRect(X(nx) - 4, Z(z + 0.33), 8, 18); }
    }
    // 割れて抜けた穴と、ささくれ
    for (const [x, z, l, w] of [[80.6, 25, 1.7, 0.42], [78.1, 28, 1.9, 0.46], [75.3, 25.5, 1.1, 0.3], [81, 28.3, 1.2, 0.36], [77.6, 24.4, 1.3, 0.3]]) {
      const top = Array.from({ length: 9 }, (_, i) => [x - l / 2 + l * i / 8, z - (i % 8 ? w / 2 * (0.3 + r()) : 0)]), bot = Array.from({ length: 9 }, (_, i) => [x + l / 2 - l * i / 8, z + (i % 8 ? w / 2 * (0.3 + r()) : 0)]);
      g.fillStyle = '#1c100a'; g.beginPath(); [...top, ...bot].forEach(([a, b], i) => (i ? g.lineTo(X(a), Z(b)) : g.moveTo(X(a), Z(b)))); g.closePath(); g.fill(); line(bot, '#e8c088', 5); line(top, '#6a4422', 7);
      for (let i = 0; i < 4; i++) { const a = x - l / 2 + r() * l; line([[a, z + (i % 2 ? w : -w) * 0.3], [a + 0.25 * (r() - 0.5), z + (i % 2 ? -w : w) * 0.3]], '#d8ac74', 5); }
    }
    // 両舷の影
    for (const [z0, z1] of [[24, 25.1], [29, 27.9]]) { const q = g.createLinearGradient(0, Z(z0), 0, Z(z1)); q.addColorStop(0, 'rgba(30,14,6,.66)'); q.addColorStop(1, 'rgba(30,14,6,0)'); g.fillStyle = q; g.fillRect(X(77), Math.min(Z(z0), Z(z1)), X(82) - X(77), Math.abs(Z(z1) - Z(z0))); }
    // 吹きよせた砂
    const sandy = (x, z, rx, rz) => { blob(x + 0.08, z + 0.1, rx * 1.05, rz * 1.1, 'rgba(80,48,20,.35)', 14); blob(x, z, rx, rz, '#f1dca8', 14); blob(x - rx * 0.2, z - rz * 0.2, rx * 0.55, rz * 0.5, '#fdeec4'); for (let i = 0; i < 220; i++) { const a = r() * TAU, d = r() ** 0.5 * 1.25; g.fillStyle = r() < 0.5 ? 'rgba(160,115,60,.7)' : 'rgba(255,244,212,.9)'; g.fillRect(X(x + Math.cos(a) * d * rx), Z(z + Math.sin(a) * d * rz), 4, 4); } };
    sandy(74.3, 25.6, 1.2, 0.55); sandy(74.6, 27.7, 1.5, 0.45); sandy(81.6, 24.4, 0.9, 0.6); sandy(78.9, 28.8, 1.3, 0.35); sandy(76.6, 24.8, 0.7, 0.4);
    // 砂浜の道: 濡れた砂の色むら、波紋、半分埋まった板
    for (let i = 0; i < 70; i++) { const z = 19 + r() * 10, x = z < 25 ? 69 + r() * 4 : 69 + r() * 4.8; blob(x, z, 0.35 + r() * 0.6, 0.25 + r() * 0.35, r() < 0.55 ? 'rgba(150,100,50,.24)' : 'rgba(255,240,200,.28)'); }
    for (let z = 19.2; z < 29; z += 0.34) { const pts = Array.from({ length: 24 }, (_, i) => { const x = 69 + i * 0.2; return [x, z + 0.09 * Math.sin(x * 4 + z * 3) + 0.04 * Math.sin(x * 11)]; }); line(pts, 'rgba(140,95,45,.42)', 6); line(pts.map(([x, q]) => [x, q + 0.07]), 'rgba(255,240,200,.55)', 4); }
    for (const [x, z, a, l] of [[69.9, 22.1, 0.5, 1.7], [72.1, 23.3, -0.9, 1.5], [70.6, 25.9, 0.2, 2], [73.1, 26.9, 1.2, 1.3], [69.7, 27.8, -0.4, 1.4], [71.9, 21.9, 1.4, 1.1], [72.6, 25.4, -0.25, 1.2]]) {
      const c = Math.cos(a) * l / 2, d = Math.sin(a) * l / 2, w = 0.34 * v;
      line([[x - c + 0.1, z - d + 0.14], [x + c + 0.1, z + d + 0.14]], 'rgba(50,28,10,.4)', w); line([[x - c, z - d], [x + c, z + d]], '#7a4c26', w); line([[x - c, z - d - 0.05], [x + c, z + d - 0.05]], '#b48450', w * 0.55);
      for (const k of [-0.8, 0.8]) { g.fillStyle = '#2a2024'; g.beginPath(); g.arc(X(x + c * k), Z(z + d * k), 6, 0, TAU); g.fill(); }
      blob(x + c, z + d, 0.34, 0.22, '#efd7a0'); blob(x + c * 0.8, z + d * 0.8 + 0.12, 0.22, 0.12, '#f7e6b8');
    }
    // 砂の道の濡れた縁
    for (let i = 0; i < 46; i++) { const z = 19 + r() * 9, x = z < 25 ? (r() < 0.5 ? 69.1 : 72.9) + (r() - 0.5) * 0.3 : 69 + r() * 4.6; blob(x, z < 25 ? z : (r() < 0.5 ? 25.15 : 27.85), 0.34, 0.26, 'rgba(120,80,38,.4)'); }
    // 潮だまり: 濃い水と、白い縁、光のすじ
    for (const [x, z, rx, rz] of [[72.3, 21.2, 0.6, 0.9], [69.8, 23.6, 0.65, 0.75], [71.7, 27.3, 0.95, 0.5], [79.6, 27.9, 0.75, 0.42], [76, 27.4, 0.55, 0.36], [81.2, 26.4, 0.45, 0.5]]) {
      const seed = r() * 1e6 | 0, again = (k, col) => { const q = rng(seed); g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, m = (0.78 + 0.35 * q()) * k; const px = X(x) + Math.cos(a) * rx * u * m, pz = Z(z) + Math.sin(a) * rz * v * m; i ? g.lineTo(px, pz) : g.moveTo(px, pz); } g.fill(); };
      again(1.3, 'rgba(90,56,26,.5)'); again(1.08, '#e9fbf6'); again(0.96, '#2c7f8c'); again(0.66, '#1b5a70');
      line([[x - rx * 0.5, z - rz * 0.2], [x - rx * 0.1, z - rz * 0.45], [x + rx * 0.3, z - rz * 0.35]], 'rgba(235,255,255,.95)', 7); line([[x, z + rz * 0.35], [x + rx * 0.45, z + rz * 0.2]], 'rgba(190,240,240,.7)', 5);
    }
    // ロープ: 影、縄、より目
    for (const path of [[[81.9, 24.7], [80.2, 25.6], [79.6, 24.6], [78.4, 24.5], [77.2, 25.2], [75.4, 24.95]], [[82, 27.6], [80.6, 28.5], [78.6, 27.6], [77, 28.6], [75.2, 27.6], [73.4, 27.9], [72.4, 26.8]], [[69.2, 19.4], [70, 21], [69.3, 22.4]]]) {
      const c = new THREE.CatmullRomCurve3(path.map(([x, z]) => V3(x, 0, z))).getSpacedPoints(90).map((p) => [p.x, p.z]);
      line(c.map(([x, z]) => [x + 0.07, z + 0.1]), 'rgba(30,14,4,.45)', 17); line(c, '#6e4a22', 17); line(c, '#e3bc7a', 11);
      for (let i = 1; i < c.length - 1; i++) { const [ax, az] = c[i - 1], [bx, bz] = c[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * 0.06, nz = (bx - ax) / l * 0.06; line([[c[i][0] - nx - 0.03, c[i][1] - nz], [c[i][0] + nx + 0.03, c[i][1] + nz]], '#8a6030', 3); }
    }
    for (let k = 0; k < 4; k++) { g.strokeStyle = k % 2 ? '#e3bc7a' : '#8a6030'; g.lineWidth = 10; g.beginPath(); g.ellipse(X(81.1), Z(24.75), (0.55 - k * 0.11) * u, (0.55 - k * 0.11) * v, 0, 0, TAU); g.stroke(); }
    // 貝と海草
    for (let i = 0; i < 90; i++) { const x = 69 + r() * 13, z = 19 + r() * 10; if (!on(x, z)) continue; if (i % 3) { g.fillStyle = ['#fff4ea', '#f2a898', '#c8b8d8'][i % 3 === 1 ? 0 : (i % 2) + 1]; g.beginPath(); g.arc(X(x), Z(z), 5 + r() * 7, Math.PI, TAU); g.fill(); } else line([[x, z], [x + 0.2 * r(), z + 0.12], [x + 0.15 + 0.3 * r(), z + 0.05 * r()]], '#4c7a34', 6); }
    // クレーンの前から南の斜めへ、小人の足跡が二筋
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const d = 0.34 + i * 0.38, side = (i % 2 ? 0.14 : -0.14), x = 70.65 + s * (d + side) * 0.707, z = 19.02 + (d - side) * 0.707;
      for (const [o, rad] of [[0, 0.13], [0.19, 0.095]]) { g.fillStyle = 'rgba(255,240,200,.7)'; g.beginPath(); g.ellipse(X(x + s * o * 0.707) - 3, Z(z + o * 0.707) - 3, rad * u, rad * v, 0, 0, TAU); g.fill(); g.fillStyle = '#6a3a18'; g.beginPath(); g.ellipse(X(x + s * o * 0.707), Z(z + o * 0.707), rad * u * 0.85, rad * v * 0.85, 0, 0, TAU); g.fill(); }
    }
  });
  // 床の高さ。l-lilliput.js の甲板・坂・砂浜と同じ形（B.surf は床の下の景色の高さ）
  const sand = (i, j) => 0.5 + 0.06 * Math.sin(i * 1.5 + j * 0.8) * Math.sin((i - 69) / 5 * Math.PI) * Math.sin((j - 19) / 9 * Math.PI) ** 2;
  const top = (x, z) => { if (x >= 77) return 1.2; if (x >= 74) return mix(0.5, 1.2, (x - 74) / 3); const i = Math.min(73, Math.floor(x)), j = Math.min(27, Math.floor(z)), u = x - i, v = z - j; return mix(mix(sand(i, j), sand(i + 1, j), u), mix(sand(i, j + 1), sand(i + 1, j + 1), u), v); };
  const m = field(X0, X0 + W, Z0, Z0 + D, 104, 102, (x, z) => (on(x, z) ? top(x, z) + 0.016 : null)), p = m.attributes.position, uv = new Float32Array(p.count * 2), keep = [], ix = m.index.array;
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - X0) / W; uv[i * 2 + 1] = 1 - (p.getZ(i) - Z0) / D; }
  // 床の外へ落とした頂点を含む面は捨てる
  for (let i = 0; i < ix.length; i += 3) if (p.getY(ix[i]) > -3 && p.getY(ix[i + 1]) > -3 && p.getY(ix[i + 2]) > -3) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  wayOut(kit, root, top);
  m.setIndex(keep); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.deleteAttribute('color'); m.computeVertexNormals();
  const floor = new THREE.Mesh(m, phys({ map: tex, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); floor.receiveShadow = true; floor.userData.fx = true; root.add(floor);
}
// 上着の引き綱: 息で前身ごろが上がると張り、下がるとたるむ
function tugs(kit, root, torso) {
  const skin = new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true }), rope = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMapIntensity: 0.3, vertexColors: true });
  const man = (coat) => { const q = new Pile(); q.add(skin, new Drum(0.1, 0.19, 0.42, 7), [0, 0.42, 0], null, null, coat); for (const k of [-0.09, 0.09]) q.add(skin, new Drum(0.05, 0.05, 0.24, 5), [k, 0.12, 0], null, null, '#3a281c'); q.add(skin, new Ball(0.12, 8, 6), [0, 0.74, 0], null, null, '#ffd2ae'); q.add(skin, new Drum(0.09, 0.12, 0.13, 7), [0, 0.86, 0], null, null, '#2c2430'); for (const k of [-0.12, 0.12]) q.add(skin, new Drum(0.035, 0.035, 0.32, 5), [k, 0.52, 0.14], [1.2, 0, 0], null, coat); return mergeGeometries([...q.by.values()][0]); };
  const men = ['#f0b32e', '#2f6fb8', '#f3ead8', '#3f9a5a'].map(man), N = 40, S = 6, list = [], peg = new Pile(), brass = phys({ color: '#f0b94a', metalness: 1, roughness: 0.3, vertexColors: true });
  // 縄は床の縁に沿わせる。縁の外は幅が狭く、横向きに張ると人の陰に隠れる
  [[28.2, -1], [33, -1], [37.8, -1], [29.4, 1], [36.6, 1]].forEach(([x, s], n) => {
    const z = 14 + s * 5.25, xa = x + 2.7, ya = torso(xa, z) + 1.15, lift = flap(xa, z) + G().swell(xa, z), hx = x + 0.45, hy = torso(x, z) + 0.95;
    const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array((N + 1) * S * 3), 3), ix = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
    // 縄の断面は向きが変わらないので、法線は作るときに決める
    const nor = Float32Array.from({ length: pos.array.length }, (_, i) => { const q = (i / 3 | 0) % S / S * TAU; return i % 3 === 0 ? 0 : i % 3 === 1 ? Math.cos(q) : Math.sin(q); });
    pos.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
    // 斜めの縞で撚り縄に見せる
    const twist = [lin('#fff6dc'), lin('#a07c48')], col = new Float32Array(pos.array.length); for (let i = 0; i < pos.count; i++) { const c = twist[((i / S | 0) + (i % S)) % 3 ? 0 : 1]; col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const line = new THREE.Mesh(g, rope); line.frustumCulled = false; line.castShadow = true; root.add(line);
    const knob = new THREE.Mesh(new Hoop(0.24, 0.09, 6, 14), brass); paintGeo(knob.geometry, '#ffffff'); knob.rotation.x = -Math.PI / 2; root.add(knob);
    const post = shade(new THREE.Mesh(new Drum(0.1, 0.14, 1.4, 7).translate(0, -0.7, 0), skin)); paintGeo(post.geometry, '#8a5a30'); root.add(post);
    const team = [0, 1].map((k) => { const m = shade(new THREE.Mesh(men[(n + k) % 4], skin)); m.scale.setScalar(1.45); m.rotation.order = 'ZYX'; m.rotation.y = Math.PI / 2; root.add(m); return m; });
    list.push({ x, z, xa, ya, lift, hx, hy, pos, knob, post, team });
  });
  kit.anim.push((t, w) => { const k = G().breath(w.t ?? t);
    for (const { x, z, xa, ya, lift, hx, hy, pos, knob, post, team } of list) {
      const y = ya + lift * k, sag = 0.85 * (1 - smooth(k * 1.25)), lean = 0.1 + 0.38 * k, a = pos.array; knob.position.set(xa, y, z); post.position.set(xa, y, z);
      for (let i = 0, o = 0; i <= N; i++) { const u = i / N, px = mix(hx, xa, u), py = Math.max(mix(hy, y, u) - sag * 4 * u * (1 - u), torso(px, z) + 0.12 + lift * k * u); for (let j = 0; j < S; j++) { const q = j / S * TAU; a[o++] = px; a[o++] = py + 0.1 * Math.cos(q); a[o++] = z + 0.1 * Math.sin(q); } }
      pos.needsUpdate = true;
      // 二人目は半歩うしろ。綱と反対へ体を倒して引く
      team.forEach((m, i) => { const mx = x - i * 0.5 - 0.14 * k; m.position.set(mx, torso(mx, z) + 0.02 * Math.abs(Math.sin(t * 6 + x + i)), z + (i ? 0.16 : -0.08)); m.rotation.z = lean; });
    }
  });
}

// 吊り橋の手綱。踏み板より外を通し、息に合わせて橋と一緒に上下する
function slings(kit, root) {
  const g = G(), deck = [[17.2, 7.62], [18.4, 7.3], [19.5, 6.95], [20.7, 6.72]];
  const height = (z) => { const i = Math.max(0, deck.findIndex((p, n) => n === deck.length - 2 || z <= deck[n + 1][0])), [a, b] = [deck[i], deck[i + 1]]; return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0])) + 0.17; };
  const parts = [];
  for (const x of [25.2, 26.8]) {
    const at = (u) => { const z = mix(17.2, 20.7, u); return V3(x, height(z) + 0.6 - 0.5 * 4 * u * (1 - u), z); };
    parts.push(new Pipe(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => at(i / 12))), 48, 0.07, 6));
    for (let i = 1; i < 8; i++) { const top = at(i / 8), foot = V3(x + (x < 26 ? 0.17 : -0.17), height(top.z) - 0.05, top.z); parts.push(new Pipe(new THREE.LineCurve3(top, foot), 1, 0.035, 5)); }
    for (const u of [0, 1]) { const p = at(u); parts.push(new Drum(0.11, 0.14, 1.1, 7).translate(p.x, p.y - 0.45, p.z), new Hoop(0.15, 0.06, 5, 10).rotateX(Math.PI / 2).translate(p.x, p.y, p.z)); }
  }
  const geo = mergeGeometries(parts), pos = geo.attributes.position, rest = pos.array.slice(), lift = Float32Array.from({ length: pos.count }, (_, i) => g.swell(rest[i * 3], rest[i * 3 + 2]));
  const mesh = shade(new THREE.Mesh(geo, phys({ color: '#f6dfae', map: pic('rope', 256, 6, 1), roughness: 0.85 }))); mesh.frustumCulled = false; root.add(mesh);
  pos.setUsage(THREE.DynamicDrawUsage);
  kit.anim.push((t, w) => { const k = g.breath(w.t ?? t); for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 1] = rest[i * 3 + 1] + lift[i] * k; pos.needsUpdate = true; });
}

export default {
  ground: 0, dust: [0.12, 0.035, '#fff3cf'], thick: 0.24, skirt: (w) => (w.cell.mat === 'petal' ? Infinity : w.cell.mat === 'table' ? 0.34 : 0.9), trim: null,
  floor: { main: ['#fff6e0', '#e8d3a8'], table: ['#ffffff', '#ecd2a8'], lawn: ['#fff4d8', '#f0d8a6'], petal: ['#ffffff', '#ffe0cc'] },
  mat: (n) => ({
    main: () => phys({ map: pic('cobble', 1024), bumpMap: pic('cobble', 1024), bumpScale: 1.4, roughness: 0.75, vertexColors: true }), table: wood, petal: tiles,
    lawn: () => phys({ map: pic('sand', 1024), bumpMap: pic('sand', 1024), bumpScale: 1.6, roughness: 0.95, vertexColors: true }),
    tape: () => { const t = canvasTex(1024, PIC.tape); t.repeat.set(0.25, 1.35); t.offset.set(0, 0.5); return phys({ map: t, roughness: 0.62, clearcoat: 0.25, vertexColors: true, side: THREE.DoubleSide }); },
    vest: () => phys({ map: pic('quilt', 1024), bumpMap: pic('quilt', 1024), bumpScale: 2.2, roughness: 0.7, sheen: 0.7, sheenColor: lin('#fff8d8'), vertexColors: true }),
    rope: () => { const t = canvasTex(512, PIC.bridge); t.repeat.set(4 / 3.5, 4 / 1.24); t.offset.set(0, 0.5); t.anisotropy = 16; return phys({ map: t, bumpMap: t, bumpScale: 3, roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }); },
    hair: () => { const t = canvasTex(1024, PIC.braid); t.repeat.set(0.6, 1.8); t.offset.set(0, 0.5); return phys({ map: t, bumpMap: t, bumpScale: 2, roughness: 0.42, sheen: 0.8, sheenColor: lin('#ffe2a8'), vertexColors: true, side: THREE.DoubleSide }); },
    net: () => phys({ map: pic('net', 512), roughness: 0.8, vertexColors: true, side: THREE.DoubleSide }),
    awning: () => { const t = canvasTex(512, (g, s) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff8ea' : '#2f8fae'; g.fillRect(0, i * s / 8, s, s / 8 + 1); } PIC.weave === 0 || speck(g, s, rng(4), 3000, ['#ffffff', '#24485a'], 0.25); }); return phys({ map: t, roughness: 0.8, sheen: 0.6, vertexColors: true, side: THREE.DoubleSide }); },
    watch: () => { const t = canvasTex(1024, PIC.watch), [cx, cz, R] = G().WATCH, k = 4 / (R * 2); t.repeat.set(k, -k); t.offset.set(0.5 - cx / (R * 2), 0.5 + cz / (R * 2)); return phys({ map: t, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true, side: THREE.DoubleSide }); },
  }[n] || (() => wood()))(),
  side: (n) => (n === 'petal' ? plaster() : n === 'main' ? (mats.quay ||= phys({ color: '#e6d6b4', map: pic('cobble', 1024), roughness: 0.9, side: THREE.DoubleSide })) : n === 'lawn' ? (mats.dune ||= phys({ color: '#d9bb80', roughness: 1, side: THREE.DoubleSide })) : n === 'watch' ? phys({ name: 'rim', color: '#e8b04a', metalness: 1, roughness: 0.2, side: THREE.DoubleSide }) : ['vest', 'tape', 'awning', 'net'].includes(n) ? phys({ name: 'rim', color: { vest: '#8fa878', tape: '#c99a4c', awning: '#2f7f9a', net: '#a87a40' }[n], roughness: 0.8, side: THREE.DoubleSide }) : phys({ color: n === 'hair' ? '#8a5528' : '#a9793f', map: pic(n === 'hair' ? 'hair' : 'wood'), roughness: 0.7, side: THREE.DoubleSide })),
  rails(rails, kit) {
    const o = new THREE.Group(), M = new THREE.Matrix4(), v = (a) => V3(...a), by = {}; for (const q of rails) (by[q.skin || 'hull'] ||= []).push(q);
    for (const [k, list] of Object.entries(by)) {
      if (k === 'buoy') { // 紅白の浮き玉を綱でつなぐ
        const at = []; for (const q of list) { const n = Math.max(2, Math.round(q.e[0] * 2 / 0.85)); for (let i = 0; i <= n; i++) at.push(v(q.c).addScaledVector(v(q.u), (i / n * 2 - 1) * q.e[0])); }
        const balls = new THREE.InstancedMesh(new Ball(0.21, 8, 5), phys({ color: '#ffffff', roughness: 0.3, clearcoat: 1 }), at.length); at.forEach((p, i) => { M.makeScale(1, 0.92, 1).setPosition(p); balls.setMatrixAt(i, M); balls.setColorAt(i, lin(i % 2 ? '#fff6e8' : '#e8503c')); });
        const cord = new THREE.InstancedMesh(new Drum(0.045, 0.045, 2, 6).rotateZ(Math.PI / 2), phys({ color: '#d9b679', roughness: 0.8 }), list.length); list.forEach((q, i) => { M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v), v(q.w)).setPosition(v(q.c)); cord.setMatrixAt(i, M); }); balls.castShadow = balls.receiveShadow = cord.castShadow = true; o.add(balls, cord); continue;
      }
      const round = k === 'drift' || k === 'buoy', m = k === 'stone' ? phys({ color: '#fbf1da', map: pic('sand', 1024), roughness: 0.7 }) : k === 'buoy' ? phys({ color: '#ff6a4a', roughness: 0.25, clearcoat: 1 }) : phys({ color: k === 'drift' ? '#d9b98c' : '#c98a4a', map: pic('wood'), roughness: 0.6 });
      const im = new THREE.InstancedMesh(round ? new Drum(1, 1, 2, 14).rotateZ(Math.PI / 2) : new THREE.BoxGeometry(2, 2, 2), m, list.length);
      list.forEach((q, i) => { const h = q.e[1]; M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(h), v(q.w).multiplyScalar(round ? Math.min(h, 0.2) : q.e[2])).setPosition(v(q.c)); im.setMatrixAt(i, M); }); im.castShadow = im.receiveShadow = true; o.add(im);
      if (!round) { const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 0.09, 0.34), phys({ color: k === 'stone' ? '#e0644a' : '#f0c25a', roughness: 0.4, clearcoat: 0.6 }), list.length); list.forEach((q, i) => { M.makeBasis(v(q.u).multiplyScalar(q.e[0] + 0.04), v(q.v), v(q.w)).setPosition(v(q.c).addScaledVector(v(q.v), q.e[1])); cap.setMatrixAt(i, M); }); cap.castShadow = cap.receiveShadow = true; o.add(cap); }
    } return o;
  },
  mover(m, kit) {
    if (m.skin === 'hand') { const o = new THREE.Group(), gold = phys({ color: '#25407a', metalness: 0.7, roughness: 0.25, clearcoat: 1 }), S = new THREE.Shape(); S.moveTo(-m.len, 0); S.lineTo(-m.len * 0.5, 0.24); S.lineTo(0, 0.12); S.lineTo(m.len * 0.6, 0.24); S.lineTo(m.len, 0); S.lineTo(m.len * 0.6, -0.24); S.lineTo(0, -0.12); S.lineTo(-m.len * 0.5, -0.24); const h = shade(new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: 0.26, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), gold)); h.rotation.x = -Math.PI / 2; h.position.y = 0.06; const hub = shade(new THREE.Mesh(new Drum(0.34, 0.42, 0.55, 32), kit.brass)); hub.position.y = 0.24; o.add(h, hub); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o; }
    if (m.skin === 'crane') {
      const o = new THREE.Group(), W = wood(), P = new Pile(), hw = m.hw || 0.95; P.add(W, box(hw * 2, 0.16, hw * 2), [0, -0.09, 0], null, null, '#ffe2b0'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.add(W, new Drum(0.06, 0.06, 0.75, 8), [a * hw, 0.3, b * hw], null, null, '#b9793f'); P.add(W, tube([[a * hw, 0.6, b * hw], [0, 2.9, 0]], 0.03, 2, 5), null, null, null, '#e8cf9a'); }
      for (const y of [0.2, 0.46]) { P.add(W, box(hw * 2, 0.12, 0.07), [0, y, -hw], null, null, '#e0564a'); P.add(W, box(0.07, 0.12, hw * 2), [hw, y, 0], null, null, '#e0564a'); } P.add(kit.brass, new Hoop(0.17, 0.05, 8, 20), [0, 3, 0]); P.build(o);
      const bar = (w, d, x, z) => { const q = shade(new THREE.Mesh(box(w, 0.1, d), kit.brass)); q.position.set(x, 0.36, z); o.add(q); return q; }, gs = bar(hw * 2, 0.06, 0, hw), gw = bar(0.06, hw * 2, -hw, 0), top = new THREE.Group(), T = new Pile(), H = 14.2, tx = 73.4, tz = 15.2; let lo = 1e9, hi = -1e9;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.add(W, new Drum(0.14, 0.18, H, 8), [tx + a * 0.75, H / 2, tz + b * 0.75], null, null, '#c98a4a'); for (let i = 0; i < 6; i++) { const y = 0.6 + i * 2.35; for (const s of [-1, 1]) { T.add(W, box(1.7, 0.14, 0.14), [tx, y, tz + s * 0.75], null, null, '#e0a860'); T.add(W, box(0.14, 0.14, 1.7), [tx + s * 0.75, y, tz], null, null, '#e0a860'); T.add(W, box(2.6, 0.1, 0.1), [tx, y + 1.15, tz + s * 0.75], [0, 0, 0.95 * (i % 2 ? 1 : -1)], null, '#b9793f'); T.add(W, box(0.1, 0.1, 2.6), [tx + s * 0.75, y + 1.15, tz], [0.95 * (i % 2 ? 1 : -1), 0, 0], null, '#b9793f'); } }
      const dx = m.px - tx, dz = m.pz - tz, L = Math.hypot(dx, dz), ya = Math.atan2(-dz, dx); T.add(W, box(L + 3.4, 0.34, 0.34), [tx + dx * 0.5 - dx / L * 0.8, H + 0.1, tz + dz * 0.5 - dz / L * 0.8], [0, ya, 0], null, '#d9984e'); T.add(W, box(1.5, 1.2, 1.2), [tx - dx / L * 2.1, H - 0.4, tz - dz / L * 2.1], [0, ya, 0], null, '#8a6a50'); T.add(kit.brass, new Hoop(0.42, 0.1, 10, 28), [m.px, H - 0.35, m.pz], [0, ya, 0]); T.build(top);
      const rope = shade(new THREE.Mesh(new Drum(0.045, 0.045, 1, 6), phys({ color: '#e8cf9a', roughness: 0.8 }))), wheel = shade(new THREE.Mesh(new Hoop(1.05, 0.12, 8, 28), kit.copper)); wheel.position.set(tx + 0.95, 1.7, tz); wheel.rotation.y = Math.PI / 2; const spoke = shade(new THREE.Mesh(box(2.1, 0.1, 0.1), kit.copper)), sp2 = spoke.clone(); sp2.rotation.z = Math.PI / 2; wheel.add(spoke, sp2); top.add(rope, wheel);
      const all = new THREE.Group(); all.add(o, top); kit.anim.push(() => { const y = m.py; lo = Math.min(lo, y); hi = Math.max(hi, y, 9.2); o.position.set(m.px, y, m.pz); gs.visible = y > lo + 0.06; gw.visible = y < hi - 0.06; const a = y + 3.1, b = H - 0.3; rope.position.set(m.px, (a + b) / 2, m.pz); rope.scale.y = b - a; wheel.rotation.x = y * 1.6; }); return all;
    }
    if (m.skin === 'cannon') {
      const o = new THREE.Group(), iron = phys({ color: '#3a4250', metalness: 0.9, roughness: 0.3, clearcoat: 0.5 }), P = new Pile(), pts = [[0.001, -1.0], [0.3, -0.98], [0.52, -0.8], [0.54, -0.2], [0.46, 0.3], [0.4, 1.0], [0.5, 1.06], [0.5, 1.2], [0.34, 1.2], [0.32, 0.4]].map((q) => new THREE.Vector2(...q)); P.add(iron, new THREE.LatheGeometry(pts, 32), [0, 0, 0], [0, 0, -Math.PI / 2 + 0.5]); P.add(kit.brass, new Hoop(0.52, 0.06, 8, 30), [-0.18, -0.1, 0], [0, Math.PI / 2, 0.5, 'ZYX']); for (const s of [-1, 1]) { P.add(wood(), new Drum(0.46, 0.46, 0.13, 22), [-0.25, -0.42, s * 0.62], [Math.PI / 2, 0, 0], null, '#d8483a'); P.add(kit.brass, new Drum(0.12, 0.12, 0.18, 12), [-0.25, -0.42, s * 0.64], [Math.PI / 2, 0, 0]); } P.build(o);
      const ring = new THREE.Mesh(new THREE.RingGeometry(m.r - 0.12, m.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, opacity: 0.85 })); ring.userData.fx = true; ring.position.set(m.x, m.y + 0.03, m.z); const all = new THREE.Group(); all.add(o, ring); kit.anim.push((t, w) => { const a = w.t - m.hit, k = a >= 0 && a < 0.8 ? Math.exp(-a * 6) : 0; o.position.set(m.x - 1.75 - 0.5 * k, m.y + 0.9, m.z); ring.scale.setScalar(1 + 0.05 * Math.sin(t * 5)); }); return all;
    }
    return null;
  },
  goal(L, kit) { return null; },
  sky(g, W, H, r, glow, disc) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2f8fd0'); q.addColorStop(0.45, '#8fd0ea'); q.addColorStop(0.62, '#f6ecd0'); q.addColorStop(0.7, '#8fd6d8'); q.addColorStop(1, '#1f86a3'); g.fillStyle = q; g.fillRect(0, 0, W, H); glow(W * 0.3, H * 0.3, H * 0.5, '255,240,200', 0.8);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = H * (0.2 + r() * 0.38); for (let k = 0; k < 9; k++) glow(x + (r() - 0.5) * 190, y + (r() - 0.5) * 30, 40 + r() * 60, '255,255,255', 0.35, 0.5); }
  },
  build(kit) {
    lungs.length = 0; glows.length = 0; seen = null; const root = kit.base, r = rng(41), B = giant(kit, root), P = new Pile(), W = wood(), wall = plaster(), roof = tiles();
    // 砂浜
    const sand = phys({ map: pic('sand', 1024, 0.7, 0.7), bumpMap: pic('sand', 1024, 0.7, 0.7), bumpScale: 2, roughness: 0.92, vertexColors: true }), shore = field(-16, 100, -16, 48, 124, 70, land, (x, z, y) => { const wet = 1 - step(0.26, 0.42, y), c = lin('#ffffff').lerp(lin('#b58a55'), 0.62 * wet); if (y < 0) c.lerp(lin('#3aa6a6'), clamp(-y * 0.7)); return c; });
    // 奥の草地は、段ごとにずれた畑のつぎはぎ。境は hedge() の生け垣と同じ式
    sand.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vP; float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
        float ge = 3.9 + .9 * sin(vP.x * .5) + 1.1 * n2(vP * 1.3), gk = smoothstep(ge + .3, ge - .3, vP.y);
        if (gk > 0.) {
          vec2 p = vP + vec2(.7 * sin(vP.y * .4), .9 * sin(vP.x * .23)), q = p / vec2(5.2, 3.9); q.x += floor(q.y) * .41; vec2 id = floor(q), f = fract(q); float k = h2(id + 3.);
          vec3 c = k < .2 ? vec3(.62, .40, .07) : k < .4 ? vec3(.17, .33, .05) : k < .55 ? vec3(.30, .19, .46) : k < .72 ? vec3(.34, .44, .07) : k < .87 ? vec3(.08, .22, .04) : vec3(.24, .12, .055);
          float a = floor(h2(id + 9.) * 4.) * .785 + .2, s = sin(dot(p, vec2(cos(a), sin(a))) * (7. + 5. * h2(id + 5.)));
          c *= (.72 + .4 * smoothstep(-.5, .6, s)) * (.8 + .4 * n2(vP * 3.)); float e = min(min(f.x, 1. - f.x) * 5.2, min(f.y, 1. - f.y) * 3.9);
          c = mix(vec3(.05, .13, .025), c, smoothstep(.16, .34, e)); c = mix(vec3(.21, .35, .06) * (.7 + .6 * n2(vP * 2.2)), c, smoothstep(ge - .7, ge - 1.9, vP.y));
          c = mix(vec3(.56, .42, .22) * (.85 + .3 * n2(vP * 5.)), c, smoothstep(.26, .4, abs(vP.y + 4.6 + 1.6 * sin(vP.x * .17) + .6 * sin(vP.x * .43))));
          diffuseColor.rgb = mix(diffuseColor.rgb, c, gk);
        }`); };
    sand.customProgramCacheKey = () => 'lilliput-land';
    const beach = new THREE.Mesh(shore, sand); beach.receiveShadow = true; root.add(beach);
    // 海: 浅い所ほど透け、縁に泡が立つ
    // 道と水面は組み立てのあとにそろう。水面は自前の海に替え、縁の影は上の面の影に任せる
    let ready = false; kit.anim.push(() => { if (ready) return; ready = true; let top = kit.group; while (top.parent) top = top.parent;
      // 奥の背景だけの形は影を作らない
      const bb = new THREE.Box3(), at = V3(0, 0, 0); root.updateWorldMatrix(true, true); root.traverse((o) => { if (o.castShadow && o.isMesh && bb.setFromObject(o).max.z - root.getWorldPosition(at).z < 3) o.castShadow = false; }); top.traverse((o) => { if (o.userData.plain && o.renderOrder === 1) o.geometry.setDrawRange(0, 0); if (o.material?.name === 'rim') o.castShadow = false;
        // 体に貼り付いた布の道(長ズボンのテープと胴着)の影は見えない
        if (o.isMesh && o.castShadow && o.parent.children.some((c) => c.material?.name === 'rim')) { const q = (o.geometry.computeBoundingBox(), o.geometry.boundingBox); if (q.min.x >= 40.5 || (q.max.x <= 23.5 && q.min.y >= 5.5)) o.castShadow = false; } }); });
    const TW = 232, TH = 128, lt = new Uint16Array(TW * TH); for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) lt[j * TW + i] = THREE.DataUtils.toHalfFloat(land(-16 + (i + 0.5) / 2, -16 + (j + 0.5) / 2));
    const lay = new THREE.DataTexture(lt, TW, TH, THREE.RedFormat, THREE.HalfFloatType); lay.minFilter = lay.magFilter = THREE.LinearFilter; lay.needsUpdate = true;
    const sg = field(-30, 112, -16, 66, 56, 32, () => 0.24, null, 0.09); sg.deleteAttribute('color');
    const nt = canvasTex(256, PIC.ripple, false), sea = phys({ color: '#ffffff', normalMap: nt, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.1, metalness: 0, clearcoat: 0.6, transparent: true, envMapIntensity: 1.1 });
    const uWet = { value: new THREE.Vector3() }; kit.anim.push((t, w) => { const b = w.ball; uWet.value.set(b.x, b.z, b.pool && b.wet > 0 && !b.dead ? 1 : 0); });
    sea.onBeforeCompile = (s) => { s.uniforms.uTime = uTime; s.uniforms.uLand = { value: lay }; s.uniforms.uWet = uWet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vH; varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw = .055 * sin(uTime * .9 + position.x * .16) + .02 * sin(uTime * 1.7 + position.x * .5); transformed.y += sw; vH = transformed.y; vW = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform sampler2D uLand; uniform vec3 uWet; varying float vH; varying vec2 vW;').replace('#include <color_fragment>', `#include <color_fragment>
        float vD = vH - texture2D(uLand, (vW + 16.) / vec2(116., 64.)).r;
        float nz = sin(vW.x * 3.1 + sin(vW.y * 2.3 + uTime) * 1.6) * sin(vW.y * 3.7 - uTime * .7 + sin(vW.x * 1.9)) * .5 + .5; float d = max(vD, 0.);
        vec3 wc = mix(vec3(.16, .66, .66), vec3(.018, .27, .48), smoothstep(.08, 1.05, d)); wc = mix(wc, vec3(.008, .11, .33), smoothstep(.95, 2.2, d));
        float sw1 = sin(vW.x * .9 + vW.y * 2.1 - uTime * 1.1 + 2.4 * sin(vW.x * .55 - vW.y * .3) + 1.5 * sin(vW.x * .23 + vW.y * .71 + uTime * .2)); float sw2 = .5 + .5 * sin(vW.x * .47 + 1.7 * sin(vW.y * .39)) * sin(vW.y * .61 - uTime * .25 + sin(vW.x * .31));
        wc *= 1. + .26 * sw1 * sw2 * smoothstep(.15, .8, d) + .18 * (sw2 - .5); wc += vec3(.05, .2, .22) * smoothstep(.8, 1., sw1) * smoothstep(.45, .95, sw2) * smoothstep(.2, .9, d); float al = mix(.3, .93, smoothstep(0., 1.1, d));
        float foam = smoothstep(.075, .02, d) + smoothstep(.05, 0., abs(d - .2 - .05 * nz)) * step(.42, nz) * .8;
        float rb = length(vW - uWet.xy); foam += uWet.z * (smoothstep(.14, 0., abs(rb - .55)) * .8 + smoothstep(.36, .5, abs(fract(rb * .9 - uTime * .8) - .5)) * smoothstep(2.8, .7, rb) * .55);
        diffuseColor.rgb = mix(wc, vec3(1.), clamp(foam, 0., 1.)); diffuseColor.a = max(al, clamp(foam, 0., 1.) * .95); if (vD < 0.) discard;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // 朝日のきらめき
        vec2 gc = vW * 2.6 + vec2(uTime * .25, 0.); vec2 gi = floor(gc); float gh = fract(sin(dot(gi, vec2(41.3, 289.1))) * 43758.5453); vec2 gf = fract(gc) - .5 - (vec2(gh, fract(gh * 17.)) - .5) * .5;
        float star = max(smoothstep(.05, .0, abs(gf.x)) * smoothstep(.22, .0, abs(gf.y)), smoothstep(.05, .0, abs(gf.y)) * smoothstep(.22, .0, abs(gf.x)));
        totalEmissiveRadiance += vec3(1., .9, .7) * star * step(.72, gh) * pow(max(0., sin(uTime * 2.4 + gh * 60.)), 6.) * smoothstep(.2, .7, d) * 2.6;`); };
    sea.customProgramCacheKey = () => 'lilliput-sea5'; const water = new THREE.Mesh(sg, sea); water.receiveShadow = true; water.userData.fx = true; root.add(water); kit.anim.push((t) => { nt.offset.set(t * 0.011, t * 0.017); });

    // 難破船: 肋材・折れた帆柱・樽と木箱
    for (let i = 0; i < 7; i++) { const x = 76.6 + i * 1.05, h = 3.6 + Math.sin(i * 1.7) * 0.9; P.add(W, tube([[x, -0.4, 24.4], [x - 0.1, 1.1, 23.1], [x, h * 0.75, 22.7], [x + 0.2, h + 0.7, 23.1]], 0.2, 16, 7), null, null, null, i % 2 ? '#a87848' : '#8a5c34'); if (i < 6) for (const y of [0.5, 1.3, 2.1]) if ((i + y * 10) % 4 > 0.6) P.add(W, box(1.06, 0.6, 0.12), [x + 0.52, y, 22.82 + y * -0.04], [0.06, 0, 0.02 * i], null, '#c99a62'); }
    for (let i = 0; i < 5; i++) P.add(W, tube([[82.4, 1, 24.6 + i * 1.1], [83.1, 1.1, 24.6 + i * 1.1], [83.3, 2 + (i % 2) * 0.4, 24.6 + i * 1.1]], 0.17, 8, 6), null, null, null, '#8a5c34');
    P.add(W, new Drum(0.22, 0.36, 9.5, 12), [79.4, 3.4, 20.4], [0.1, 0.2, 1.05], null, '#b98a54'); { const q = new THREE.PlaneGeometry(5, 3.6, 16, 10), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, 0.35 * Math.sin(a.getX(i) * 1.6) + 0.2 * Math.sin(a.getY(i) * 2.3)); q.computeVertexNormals(); P.add(mats.sail ||= phys({ color: '#ffffff', map: pic('sail'), roughness: 0.9, side: THREE.DoubleSide, vertexColors: true }), q, [78.2, 1.9, 19.7], [-0.75, 0.15, 0.5], null, '#f6ead0'); }
    const barrel = (x, y, z, a = 0) => { P.add(W, new THREE.LatheGeometry([[0.001, 0], [0.28, 0], [0.37, 0.45], [0.28, 0.9], [0.001, 0.9]].map((q) => new THREE.Vector2(...q)), 14), [x, y, z], [a, 0.4, 0], null, '#c98a4a'); for (const h of [0.18, 0.72]) P.add(kit.steel, new Hoop(0.335, 0.028, 5, 20), a ? [x, y + 0.02, z + h] : [x, y + h, z], [a ? 0 : Math.PI / 2, 0, 0]); }, crate = (x, y, z, s = 0.8, a = 0.2) => { P.add(W, box(s, s, s), [x, y + s / 2, z], [0, a, 0], null, '#e2b878'); };
    barrel(74.6, 0.4, 23.4); barrel(75.4, 0.4, 23.9); barrel(73.9, 0.72, 23.1, Math.PI / 2); crate(72.6, 0.4, 29.6); crate(73.5, 0.4, 29.4, 0.6, 0.7); crate(76, 0.4, 22.3, 1); crate(76.1, 1.4, 22.2, 0.6, 0.5); barrel(66.4, 0.38, 20.6); crate(65.4, 0.36, 21.2, 0.7); crate(64.6, 0.36, 21.9, 0.5, 0.9);
    // 貝とひとで
    const shell = phys({ color: '#ffffff', roughness: 0.4, clearcoat: 0.6, vertexColors: true }); for (let i = 0; i < 90; i++) { const x = 57 + r() * 27, z = 19.5 + r() * 11, y = land(x, z); if (y < 0.12 || (x > 68 && x < 83 && z > 18.4 && z < 29.6)) continue; const s = 0.1 + r() * 0.16, c = ['#ffd9c2', '#fff4e4', '#f29a7e', '#e8b46a'][r() * 4 | 0]; if (i % 5) P.add(shell, new Ball(s, 8, 5, 0, TAU, 0, Math.PI / 2), [x, y, z], [0, r() * 6, 0], [1, 0.6, 0.8], c); else { const S = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, q = k % 2 ? 0.1 : 0.28; S[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } P.add(shell, new THREE.ExtrudeGeometry(S, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), [x, y + 0.02, z], [-Math.PI / 2, 0, r() * 6], null, '#ef7048'); } }

    // 巨人に掛けたはしごと足場、天幕
    const ladder = (x, z0, z1, h) => { for (const s of [-0.3, 0.3]) P.add(W, tube([[x + s, 0.1, z0], [x + s, h, z1]], 0.055, 2, 6), null, null, null, '#e2b070'); for (let i = 1; i < h * 2.2; i++) { const t = i / (h * 2.2); P.add(W, box(0.6, 0.06, 0.06), [x, 0.1 + (h - 0.1) * t, mix(z0, z1, t)], null, null, '#f0c888'); } };
    ladder(63.6, 22.6, 19.7, 5); ladder(57.4, 22.8, 20.2, 4.6); ladder(50.2, 22.6, 20, 5.2);
    const tent = (x, z, c, s = 1) => { P.add(mats.sail, new THREE.ConeGeometry(1.15 * s, 1.3 * s, 10, 1, true), [x, 1.5 * s + 0.3, z], null, null, c); P.add(mats.sail, new Drum(1.0 * s, 1.05 * s, 0.9 * s, 10, 1, true), [x, 0.45 * s + 0.3, z], null, null, '#fff6e4'); P.add(W, new Drum(0.03, 0.03, 1, 6), [x, 2.5 * s + 0.3, z], null, null, '#8a5a34'); banners.push([x, 2.8 * s + 0.4, z, c, 0.7]); }, banners = [];
    tent(60.4, 25, '#e0564a'); tent(63.4, 26.6, '#2f7fb0', 0.9); tent(57, 26, '#f0b63c', 0.85); tent(74.4, 11.4, '#e0564a', 1.1); tent(77.4, 14, '#2f7fb0'); tent(80.4, 16.4, '#3f9a5a', 0.9); tent(66.2, 24.2, '#8a4fa0', 0.8);

    // 時計の金の胴・竜頭・鎖
    const [wx, wz, wr, wy] = kit.world.stage.giant.WATCH, rim = kit.world.stage.giant.watch(1, 0.7), gold = B.M.gold; P.add(gold, new Hoop(wr + 0.1, 0.2, 12, 60, Math.PI * 1.36), [wx, (Number.isFinite(rim) ? rim : wy + 1) + 0.02, wz], [Math.PI / 2, 0, Math.PI * 1.57]); P.add(gold, new Drum(wr * 0.98, wr * 0.55, 1.1, 48, 1, true), [wx, wy - 0.42, wz], null, null, '#d99a3a');
    { const a = Math.PI * 0.25, ux = Math.cos(a), uz = Math.sin(a); P.add(gold, new Drum(0.42, 0.42, 0.7, 18), [wx + ux * (wr + 0.55), wy + 0.75, wz + uz * (wr + 0.55)], [Math.PI / 2, 0, -Math.PI / 4]); for (let i = 0; i < 9; i++) P.add(gold, new Hoop(0.4, 0.1, 8, 16), [wx + ux * (wr + 1.1) + i * 0.5, Math.max(0.6, wy + 0.4 - i * i * 0.07), wz + uz * (wr + 1.1) - i * 0.1], [i % 2 ? Math.PI / 2 : 0.3, 0.2, 0], [1.2, 1, 1]); }

    // 艦隊
    const S = { hull: phys({ color: '#ffffff', map: pic('wood'), roughness: 0.5, clearcoat: 0.3, vertexColors: true, side: THREE.DoubleSide }), sail: mats.sail, canvas: phys({ color: '#ffffff', map: pic('canvas'), roughness: 0.85, side: THREE.DoubleSide, vertexColors: true }) };
    for (const a of [{ x0: 14, x1: 19, z0: 28, z1: 32, y: 2.4, band: '#2f6fb8' }, { x0: 22, x1: 26, z0: 28, z1: 33, y: 2.4, band: '#c8433a', bow: 2.6, mast: 5.6 }]) { const f = ship(root, S, P, a); banners.push([...f.flag, f.col, 1.3]); }
    [[-1.5, 22, 1], [-6, 29, 1.15], [1, 35.5, 0.9], [-4, 39, 1.1], [9, 42.5, 0.85], [20, 43, 0.9], [36, 45.5, 1], [50, 44, 0.85], [-9, 20, 1], [-11, 36, 1.2], [60, 40, 0.9], [72, 40, 0.8]].forEach(([x, z, k], i) => { const o = new THREE.Group(), q = new Pile(), f = ship(o, S, q, { x0: -1.5, x1: 1.5, z0: -1.3, z1: 1.8, y: 1.3, bow: 2.2, mast: 4.6, band: ['#2f6fb8', '#c8433a', '#3f9a5a', '#e0a030'][i % 4], sail: ['#fff6e2', '#ffe9c4', '#ffffff'][i % 3], sails: 2 }); q.add(S.hull, box(2.9, 0.12, 3.4), [0, 1.2, 0.25], null, null, '#e0b27a'); q.build(o); o.position.set(x, 0, z); o.scale.setScalar(k); o.rotation.y = 0.5 + (i % 3) * 0.35; root.add(o); kit.anim.push((t) => { o.rotation.z = 0.05 * Math.sin(t * 0.8 + i); o.rotation.x = 0.035 * Math.sin(t * 0.63 + i * 2); o.position.y = 0.08 * Math.sin(t * 0.9 + i); }); banners.push([x, 1.3 * k + 6 * k, z, f.col, 0.9 * k]); });

    // 都: 波止場・家並み・塔・市場・王宮
    const stone = phys({ color: '#ffffff', map: pic('cobble', 1024), roughness: 0.85, vertexColors: true }), top = 0.8; P.add(stone, box(28.6, 2.6, 11.4), [42.35, top - 1.3, 31.7], null, null, '#efdfbe'); for (let i = 0; i < 28; i++) P.add(W, new Drum(0.13, 0.13, 1.8, 8), [28.6 + i, 0.4, 37.5], null, null, '#8a5c34');
    const house = (x, z, w, d, h, c = '#ffffff', turn = 0) => { P.add(wall, box(w, h, d), [x, top + h / 2, z], null, null, c); const S2 = new THREE.Shape(); const a = turn ? d : w, l = turn ? w : d; S2.moveTo(-a / 2 - 0.22, 0); S2.lineTo(0, a * 0.62); S2.lineTo(a / 2 + 0.22, 0); const q = new THREE.ExtrudeGeometry(S2, { depth: l + 0.3, bevelEnabled: false }); const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 3, u.getY(i) / 3); P.add(roof, q, turn ? [x - l / 2 - 0.15, top + h, z] : [x, top + h, z - l / 2 - 0.15], turn ? [0, Math.PI / 2, 0] : null, null, ['#ffffff', '#ffd8c4', '#f0b8a0'][Math.abs(Math.round(x * 3)) % 3]); P.add(wall, box(0.3, 0.8, 0.3), [x + w * 0.24, top + h + a * 0.42, z], null, null, '#f0dcc0'); };
    [[29.4, 27, 2.2, 2, 2.6], [31.8, 27.1, 2, 1.8, 3.4], [34, 27, 1.9, 1.8, 4.4], [36.2, 27.1, 2, 1.8, 5], [38.5, 27, 2.1, 1.9, 4.2], [40.8, 27.1, 2, 1.8, 5.2], [43, 27, 1.9, 1.8, 3.6], [45, 27.1, 1.7, 1.7, 2.8]].forEach(([x, z, w, d, h], i) => house(x, z, w, d, h, ['#ffffff', '#ffe6c4', '#dff0ee', '#ffdcd0'][i % 4], i % 3 === 1));
    const tower = (x, z, q, h, c = '#ffffff', cap = '#ffffff') => { P.add(wall, new Drum(q, q * 1.08, h, 14), [x, top + h / 2, z], null, null, c); P.add(roof, new THREE.ConeGeometry(q * 1.35, q * 2.6, 14), [x, top + h + q * 1.3, z], null, null, cap); P.add(stone, new Drum(q * 1.25, q * 1.05, 0.3, 14), [x, top + h - 0.05, z], null, null, '#fff0d0'); P.add(W, new Drum(0.03, 0.03, 1.4, 5), [x, top + h + q * 2.6 + 0.6, z], null, null, '#8a5a34'); banners.push([x, top + h + q * 2.6 + 1, z, ['#2f6fb8', '#e0564a', '#f0b63c'][Math.round(x + z) % 3], 1]); };
    tower(30.2, 25.7, 0.8, 6.2); tower(42, 25.9, 0.7, 6.6, '#ffe6c4');
    // 王宮
    const px = 54.6, pz = 25; P.add(wall, box(5.2, 4.6, 3), [px, top + 2.3, pz], null, null, '#fffaf0'); P.add(stone, box(5.5, 0.34, 3.3), [px, top + 4.7, pz], null, null, '#ffe0a0'); for (let i = 0; i < 12; i++) P.add(stone, box(0.26, 0.4, 0.26), [px - 2.55 + i * 0.465, top + 5.05, pz + 1.5], null, null, '#fff4da'); for (const s of [-1, 1]) { tower(px + s * 2.75, pz + 1.4, 0.72, 6, '#fffaf0', '#8ec4e8'); tower(px + s * 2.75, pz - 1.4, 0.66, 7.2, '#fffaf0', '#8ec4e8'); }
    P.add(gold, new Ball(1.35, 28, 16, 0, TAU, 0, Math.PI / 2), [px, top + 4.9, pz - 0.1], null, [1, 1.15, 1], '#ffd070'); P.add(gold, new Ball(0.2, 12, 10), [px, top + 6.7, pz - 0.1]); const gate = new THREE.Shape(); gate.moveTo(-0.8, 0); gate.lineTo(-0.8, 1.5); gate.absarc(0, 1.5, 0.8, Math.PI, 0, true); gate.lineTo(0.8, 0); P.add(W, new THREE.ExtrudeGeometry(gate, { depth: 0.12, bevelEnabled: false }), [px, top, pz + 1.5], null, null, '#5a3a78'); for (let i = 0; i < 6; i++) P.add(stone, new Drum(0.11, 0.13, 2.4, 10), [px - 2 + i * 0.8, top + 1.2, pz + 1.95], null, null, '#ffffff'); P.add(stone, box(4.7, 0.3, 0.8), [px, top + 2.5, pz + 1.85], null, null, '#ffe9c0');
    // 市場の屋台と花飾りの綱
    [[36.4, 36.4, '#e0564a'], [39.4, 36.5, '#2f8fae'], [42.4, 36.4, '#f0b63c'], [33.4, 36.5, '#3f9a5a']].forEach(([x, z, c]) => { for (const [a, b] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.45], [0.8, 0.45]]) P.add(W, new Drum(0.04, 0.04, 1.1, 6), [x + a, top + 0.55, z + b], null, null, '#8a5a34'); for (let k = 0; k < 6; k++) P.add(mats.sail, box(0.3, 0.05, 1.2), [x - 0.75 + k * 0.3, top + 1.15, z + 0.05], [0.22, 0, 0], null, k % 2 ? '#fff8ea' : c); for (let k = 0; k < 9; k++) P.add(shell, new Ball(0.09, 7, 5), [x - 0.6 + (k % 5) * 0.3, top + 0.62, z + (k > 4 ? 0.15 : -0.08)], null, null, ['#e2503a', '#f3b53a', '#7ab64a'][k % 3]); P.add(W, box(1.7, 0.5, 0.6), [x, top + 0.3, z], null, null, '#e2b878'); });
    for (const [a, b] of [[[34, 6.2, 26.2], [40.8, 6.4, 26.2]], [[45.6, 4.2, 27.6], [52, 6.4, 26.4]], [[52, 6.2, 26.6], [57.2, 6.2, 26.6]]]) for (let i = 1; i < 14; i++) { const t = i / 14, y = mix(a[1], b[1], t) - Math.sin(t * Math.PI) * 0.9; P.add(shell, new THREE.ConeGeometry(0.13, 0.3, 4), [mix(a[0], b[0], t), y, mix(a[2], b[2], t)], [Math.PI, 0, 0], null, ['#e0564a', '#f0b63c', '#2f8fae', '#ffffff'][i % 4]); }
    // 生け垣・風車・藁屋根の家・羊
    const track = (x, z) => Math.abs(z + 4.6 + 1.6 * Math.sin(x * 0.17) + 0.6 * Math.sin(x * 0.43)), hedges = Array.from({ length: 5 }, () => []);
    const hedge = (x, z) => { if (x < -12 || x > 97 || z > 2.2 || z < -15.4 || track(x, z) < 0.7 || r() < 0.16) return; const q = 0.17 + r() * 0.13; hedges[Math.min(4, Math.floor((x + 12) / 21.8))].push([x + (r() - 0.5) * 0.12, land(x, z) + q * 0.55, z + (r() - 0.5) * 0.12, q]); };
    for (let n = -4; n <= 0; n++) for (let x = -12; x < 97; x += 0.44) hedge(x, n * 3.9 - 0.9 * Math.sin(x * 0.23));
    for (let n = -5; n <= 0; n++) for (let m = -6; m < 24; m++) for (let k = 0; k < 9; k++) { const y = (n + k / 9) * 3.9; let x = 5.2 * (m - n * 0.41), z = y; for (let i = 0; i < 3; i++) { z = y - 0.9 * Math.sin(x * 0.23); x = 5.2 * (m - n * 0.41) - 0.7 * Math.sin(z * 0.4); } hedge(x, z); }
    { const g = new THREE.SphereGeometry(1.08, 6, 2), m = phys({ color: '#ffffff', roughness: 0.95, flatShading: true }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
      for (const L of hedges) { const h = new THREE.InstancedMesh(g, m, L.length); L.forEach(([x, y, z, q], i) => { h.setMatrixAt(i, M.compose(V3(x, y, z), Q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, 0)), V3(q * 1.25, q * (0.95 + r() * 0.4), q * 1.25))); h.setColorAt(i, c.set(['#3f7a2c', '#4f8c34', '#2f6426', '#5f9a3a'][r() * 4 | 0])); }); h.receiveShadow = true; root.add(h); } }
    const hut = (x, z, a, s = 1, c = '#d9a648') => { const y = land(x, z), R = new THREE.Shape(); R.moveTo(-0.62, 0); R.lineTo(0, 0.62); R.lineTo(0.62, 0); P.add(wall, box(1.5 * s, 0.7 * s, 0.95 * s), [x, y + 0.3 * s, z], [0, a, 0], null, '#fffaf0'); P.add(shell, new THREE.ExtrudeGeometry(R, { depth: 1.7, bevelEnabled: false }).translate(0, 0, -0.85).rotateY(Math.PI / 2), [x, y + 0.6 * s, z], [0, a, 0], [s, s, s], c); P.add(W, box(0.24 * s, 0.42 * s, 1.0 * s), [x, y + 0.2 * s, z], [0, a, 0], null, '#6a4326'); };
    for (const [x, z, a, c] of [[10.6, -1.6, 0.3], [13.2, -2.4, -0.4, '#c8553a'], [23.6, -1.4, 0.2, '#c8553a'], [26, -2.6, 0.8], [38, -1.5, -0.2, '#c8553a'], [41, -2.4, 0.5], [43.4, -1.2, 0.1], [57, -2.2, 0.4], [60, -1.4, -0.3, '#c8553a'], [76, -2, 0.2], [79, -2.8, 0.7, '#c8553a']]) hut(x, z, a, 1, c);
    const vane = mergeGeometries([0, 1, 2, 3].flatMap((i) => [box(0.09, 1.9, 0.07).translate(0, 0.98, 0).rotateZ(i * Math.PI / 2), box(0.44, 1.45, 0.03).translate(0.25, 1.15, 0).rotateZ(i * Math.PI / 2)])), sheet = phys({ color: '#fff4dc', roughness: 0.85 });
    for (const [x, z, s] of [[19.4, -3.2, 1.25], [32.6, -3, 1.1], [48.6, -3.4, 1.2], [67.4, -3.2, 1.3], [5.4, -2.2, 1]]) { const y = land(x, z); P.add(wall, new Drum(0.5 * s, 0.82 * s, 2.7 * s, 14), [x, y + 1.3 * s, z], null, null, '#fff8ec'); P.add(shell, new THREE.ConeGeometry(0.66 * s, 0.8 * s, 14), [x, y + 3 * s, z], null, null, '#b8472f'); P.add(W, box(0.4 * s, 0.7 * s, 0.1), [x + 0.5 * s, y + 0.4 * s, z + 0.5 * s], [0, Math.PI / 4, 0], null, '#5a3a24'); const o = shade(new THREE.Mesh(vane, sheet)); o.position.set(x + 0.52 * s, y + 2.45 * s, z + 0.52 * s); o.rotation.y = Math.PI / 4; o.scale.setScalar(s); root.add(o); const w = 0.5 + r() * 0.4; kit.anim.push((t) => { o.rotation.z = t * w; }); }
    for (let i = 0; i < 54; i++) { const f = [[16, -7], [29, -1.2], [45, -5.6], [62, -6], [8, -6.4], [72, -1.4]][i % 6], x = f[0] + (r() - 0.5) * 4, z = f[1] + (r() - 0.5) * 2, y = land(x, z), a = r() * 6.3; if (track(x, z) < 0.6) continue; P.add(shell, new THREE.IcosahedronGeometry(0.17, 1), [x, y + 0.2, z], [0, a, 0], [1.35, 0.95, 1], '#fffdf6'); P.add(shell, new THREE.IcosahedronGeometry(0.085, 0), [x + Math.cos(a) * 0.24, y + 0.28, z - Math.sin(a) * 0.24], null, null, '#3a322e'); }
    // 広場まで続く祭りの敷物。通りの床にじかに敷く
    { const rug = canvasTex(1024, (g, s) => { g.fillStyle = '#c23a34'; g.fillRect(0, 0, s, s); for (const y of [0, s - 92]) { g.fillStyle = '#f2c25a'; g.fillRect(0, y, s, 92); g.fillStyle = '#2b6f8c'; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 64 + 4, y + 76); g.lineTo(i * 64 + 32, y + 16); g.lineTo(i * 64 + 60, y + 76); g.fill(); } } for (let i = 0; i < 4; i++) { const x = i * 256 + 128, y = s / 2; g.fillStyle = i % 2 ? '#f2c25a' : '#fff2d8'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, q = k % 2 ? 52 : 118; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 2.2); } g.fill(); g.fillStyle = '#2b6f8c'; g.beginPath(); g.ellipse(x, y, 30, 66, 0, 0, TAU); g.fill(); } for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(255,230,190,.07)' : 'rgba(60,10,10,.09)'; g.fillRect((i * 7919) % s, (i * 104729) % s, 5, 2); } });
      const round = canvasTex(1024, (g, s) => { g.translate(s / 2, s / 2); const ring = (q, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fill(); }; ring(512, '#f2c25a'); ring(478, '#c23a34'); for (let k = 0; k < 36; k++) { g.save(); g.rotate(k / 36 * TAU); g.fillStyle = k % 2 ? '#fff2d8' : '#2b6f8c'; g.beginPath(); g.moveTo(-34, -440); g.lineTo(34, -440); g.lineTo(0, -372); g.fill(); g.restore(); } ring(352, '#fff2d8'); ring(330, '#2b6f8c'); for (const [n, q, c] of [[16, 312, '#8ec4cf'], [8, 300, '#fff2d8'], [8, 240, '#f2c25a']]) for (let k = 0; k < n; k++) { g.save(); g.rotate((k + (c === '#f2c25a' ? 0.5 : 0)) / n * TAU); g.fillStyle = c; g.beginPath(); g.moveTo(0, -q); g.lineTo(34, -80); g.lineTo(-34, -80); g.fill(); g.restore(); } ring(96, '#c23a34'); ring(62, '#f2c25a'); });
      const lay = (g, map, x, z, o) => { const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), phys({ map, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o })); m.position.set(x, 0.9 + o * 0.008, z); m.receiveShadow = true; root.add(m); }, run = (n, L) => { const g = new THREE.PlaneGeometry(L, 1.9), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u.getX(i) * n); return g; };
      lay(run(3, 13.4), rug, 38.6, 34, 1); lay(run(1, 4.6).rotateZ(Math.PI / 2), rug, 31, 30.4, 1); lay(new THREE.CircleGeometry(1.75, 56), round, 31, 34, 2); }
    // 松と草
    const leaf = phys({ color: '#ffffff', roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }); for (let i = 0; i < 300; i++) { const x = r() * 96 - 6, z = 3.6 - r() * 13, y = land(x, z); P.add(leaf, new THREE.ConeGeometry(0.12 + r() * 0.12, 0.5 + r() * 0.7, 4, 1, true), [x, y + 0.25, z], [(r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6], null, ['#7fa848', '#a3c25e', '#5f8c3c'][r() * 3 | 0]); if (i % 9 === 0 && z < -1) { const h = 1.1 + r() * 0.8; P.add(W, new Drum(0.1, 0.15, h, 7), [x, y + h / 2, z], null, null, '#8a5c34'); for (let k = 0; k < 4; k++) P.add(leaf, new THREE.IcosahedronGeometry(0.55 + r() * 0.4, 1), [x + (r() - 0.5), y + h + r() * 0.8, z + (r() - 0.5)], null, [1, 0.8, 1], ['#6f9f45', '#8fb85a', '#4f8238'][k % 3]); } }
    const C = [], put = (x, y, z, look) => C.push([x, y, z, look]);
    // 灯り: 波止場と船の手すりのランタン
    const lamp = mats.lamp ||= phys({ color: '#fff0c0', emissive: '#ffa52a', emissiveIntensity: 2.4, roughness: 0.4 });
    const lantern = (x, y, z, h = 0.9) => { glows.push([x, y + h + 0.13, z]); P.add(W, new Drum(0.035, 0.05, h, 6), [x, y + h / 2, z], null, null, '#4a3020'); P.add(lamp, new THREE.OctahedronGeometry(0.15, 0), [x, y + h + 0.13, z], null, [1, 1.3, 1]); P.add(W, new THREE.ConeGeometry(0.17, 0.12, 4), [x, y + h + 0.38, z], null, null, '#2c2430'); };
    for (let x = 29; x <= 56; x += 3.4) lantern(x, top, 37.2);
    for (const x of [14.3, 18.7, 22.3, 25.7]) lantern(x, 2.5, 28.2, 0.6);
    // 満艦飾: 帆柱の先から甲板の四隅へ小旗の綱
    for (const [mx, my, mz, ends] of [[16.5, 7.2, 30, [[14.1, 2.8, 28.2], [18.9, 2.8, 28.2], [16.5, 3.4, 33.2]]], [24, 8, 30.5, [[22.1, 2.8, 28.2], [25.9, 2.8, 28.2], [24, 3.6, 34.4]]]]) for (const [ex, ey, ez] of ends) { P.add(W, tube([[mx, my, mz], [mix(mx, ex, 0.5), mix(my, ey, 0.5) - 0.35, mix(mz, ez, 0.5)], [ex, ey, ez]], 0.018, 8, 4), null, null, null, '#e8d0a0'); for (let i = 1; i < 11; i++) { const t = i / 11; P.add(shell, new THREE.ConeGeometry(0.15, 0.36, 3), [mix(mx, ex, t), mix(my, ey, t) - Math.sin(t * Math.PI) * 0.35 - 0.18, mix(mz, ez, t)], [Math.PI, 0.8, 0], null, ['#e0564a', '#ffd04a', '#2f8fae', '#ffffff'][i % 4]); } }
    // 体の奥側に組んだ足場と、つるした樽
    const hoists = [];
    for (const x of [27.5, 37, 50, 61]) {
      let z = -2; while (z < 15 && !(B.surf(x, z) > land(x, z) + 0.6)) z += 0.25; z -= 0.9;
      const y0 = land(x, z), h = clamp(B.surf(x, z + 2.4) - y0 + 0.8, 3, 9);
      for (const [a, c] of [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]]) P.add(W, new Drum(0.06, 0.08, h, 6), [x + a, y0 + h / 2, z + c], null, null, '#d9a868');
      for (let y = 1.3; y <= h; y += 1.3) { P.add(W, box(2.2, 0.1, 1.3), [x, y0 + y, z], null, null, '#f0c888'); for (const k of [-1, 1]) P.add(W, box(2.1, 0.07, 0.07), [x, y0 + y - 0.65, z + 0.52], [0, 0, k * 0.55], null, '#b98446'); put(x - 0.5, y0 + y + 0.05, z, 0.3); put(x + 0.45, y0 + y + 0.05, z + 0.2, -0.4); }
      P.add(W, box(0.14, 0.14, 3), [x, y0 + h + 0.3, z - 0.4], null, null, '#8a5a34'); banners.push([x - 0.9, y0 + h + 1.2, z - 0.5, '#e0564a', 0.8]); P.add(W, new Drum(0.03, 0.03, 1.4, 5), [x - 0.9, y0 + h + 0.6, z - 0.5], null, null, '#8a5a34');
      const g = new THREE.Group(), q = new Pile(); q.add(W, new THREE.LatheGeometry([[0.001, 0], [0.34, 0], [0.46, 0.45], [0.34, 0.9], [0.001, 0.9]].map((v) => new THREE.Vector2(...v)), 10), null, null, null, '#c98a4a'); q.add(W, new Drum(0.025, 0.025, h, 4), [0, 0.9 + h / 2, 0], null, null, '#e8d0a0'); q.build(g); g.position.set(x, y0, z - 1.6); root.add(g); hoists.push([g, y0, h, x]);
    }
    kit.anim.push((t) => { for (const [g, y0, h, x] of hoists) g.position.y = y0 + (h - 1.2) * (0.5 - 0.5 * Math.cos(t * 0.45 + x)); });

    // 港をこぎ回る小舟と、かもめ
    { const boats = []; for (const [cx, cz, rx, rz, v] of [[9.5, 33.5, 3, 4, 0.22], [20, 37.5, 5, 1.6, -0.18], [32, 41, 6, 2, 0.15], [5, 24, 2.5, 3, -0.2], [46, 40.5, 5, 1.5, -0.14]]) {
        const g = new THREE.Group(), q = new Pile(), oars = [];
        q.add(W, new Ball(1, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0.62, 0], null, [0.55, 0.42, 1.2], '#b0743e'); q.add(W, new Hoop(1, 0.07, 5, 24).rotateX(Math.PI / 2), [0, 0.63, 0], null, [0.55, 1, 1.2], '#f2c25a'); q.add(W, box(0.9, 0.05, 1.9), [0, 0.5, 0], null, null, '#e2b878');
        for (let i = 0; i < 3; i++) { const z = -0.6 + i * 0.6; q.add(shell, new Drum(0.08, 0.15, 0.3, 6), [0, 0.7, z], null, null, ['#d8423a', '#2f6fb8', '#f0b32e'][i]); q.add(shell, new Ball(0.1, 7, 5), [0, 0.95, z], null, null, '#ffd2ae'); q.add(shell, new Drum(0.16, 0.16, 0.03, 8), [0, 1.03, z], null, null, '#2c2430'); }
        q.add(W, new Drum(0.02, 0.02, 1, 4), [0, 1.1, -1.1], null, null, '#8a5a34'); q.add(shell, box(0.02, 0.24, 0.4), [0, 1.48, -0.9], null, null, '#e0564a'); q.build(g);
        for (const k of [-1, 1]) { const o = shade(new THREE.Mesh(mergeGeometries([box(1.1, 0.05, 0.07).translate(k * 0.55, 0, 0), box(0.34, 0.04, 0.2).translate(k * 1.2, 0, 0)]), mats.oar ||= phys({ color: '#f0c888', roughness: 0.6 }))); o.position.set(k * 0.45, 0.66, 0); g.add(o); oars.push([o, k]); }
        root.add(g); boats.push({ g, oars, cx, cz, rx, rz, v }); }
      // かもめ: 翼はへの字で、先が黒い。縦の拡大を往復させて羽ばたく
      const bird = [], tri = (pts, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); paintGeo(g, col); bird.push(g); };
      for (const k of [-1, 1]) { tri([[0, 0, 0.18], [k * 0.45, 0.16, 0.06], [0, 0, -0.1]], '#ffffff'); tri([[0, 0, -0.1], [k * 0.45, 0.16, 0.06], [k * 0.45, 0.16, -0.12]], '#ffffff'); tri([[k * 0.45, 0.16, 0.06], [k * 0.9, 0.05, -0.16], [k * 0.45, 0.16, -0.12]], '#3c434e'); tri([[0, 0.02, 0.34], [k * 0.07, 0.02, 0], [0, 0.02, -0.34]], '#f4f4f4'); }
      const gulls = new THREE.InstancedMesh(mergeGeometries(bird), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#50565e', roughness: 0.8, side: THREE.DoubleSide }), 7), o = new THREE.Object3D(); gulls.frustumCulled = false; root.add(gulls);
      kit.anim.push((t) => { for (const b of boats) { const a = t * b.v + b.cx; b.g.position.set(b.cx + Math.cos(a) * b.rx, 0.05 * Math.sin(t * 2 + b.cz), b.cz + Math.sin(a) * b.rz); b.g.rotation.y = Math.atan2(-Math.sin(a) * b.rx * b.v, Math.cos(a) * b.rz * b.v); for (const [o2, k] of b.oars) { o2.rotation.y = 0.55 * Math.sin(t * 3.4) * k; o2.rotation.z = -k * (0.12 + 0.2 * Math.max(0, Math.cos(t * 3.4))); } }
        for (let i = 0; i < 7; i++) { const a = t * (0.35 + 0.03 * i) + i * 2.1, cx = [8, 34, 84][i % 3], cz = [36, 43, 24][i % 3], R = 3 + i % 4; o.position.set(cx + Math.cos(a) * R, 7 + (i % 3) + 0.5 * Math.sin(t + i), cz + Math.sin(a) * R * 0.6); o.rotation.set(0, Math.atan2(-Math.sin(a), 0.6 * Math.cos(a)), 0); o.scale.set(0.8, 0.4 + 1.6 * Math.sin(t * 6 + i * 2), 0.8); o.updateMatrix(); gulls.setMatrixAt(i, o.matrix); } gulls.instanceMatrix.needsUpdate = true; }); }
    // 浜のかにと、波に揺れる難破船の積み荷
    { const q = new Pile(), shellM = phys({ color: '#ffffff', roughness: 0.35, clearcoat: 0.8, vertexColors: true });
      q.add(shellM, new Ball(0.19, 10, 6), [0, 0.13, 0], null, [1.3, 0.55, 1], '#e2553a');
      for (const k of [-1, 1]) { q.add(shellM, new Ball(0.09, 7, 5), [k * 0.26, 0.14, 0.17], null, [1, 0.7, 1.2], '#ef7650'); q.add(shellM, new Ball(0.035, 5, 4), [k * 0.07, 0.25, 0.14], null, null, '#1c1418'); for (let i = 0; i < 3; i++) q.add(shellM, box(0.22, 0.035, 0.035), [k * 0.29, 0.07, -0.13 + i * 0.1], [0, k * (i - 1) * 0.35, -k * 0.4], null, '#c9402c'); }
      const list = [...q.by.values()][0], crab = new THREE.InstancedMesh(mergeGeometries(list), shellM, 14), o = new THREE.Object3D(), c = rng(51), home = [];
      for (let i = 0; i < 4000 && home.length < 14; i++) { const x = 52 + c() * 40, z = 16 + c() * 24, y = land(x, z); if (y > 0.12 && y < 0.6 && !(x < 83 && z > 18 && z < 30) && home.every((h) => Math.hypot(h[0] - x, h[2] - z) > 1.8)) home.push([x, y, z, c() * 6]); }
      crab.castShadow = true; crab.frustumCulled = false; root.add(crab);
      kit.anim.push((t) => { home.forEach(([x, , z, a], i) => { const d = Math.sin(t * 0.8 + a) * 0.7, x1 = x + d * Math.cos(a), z1 = z + d * Math.sin(a); o.position.set(x1, land(x1, z1) + 0.02 * Math.abs(Math.sin(t * 14 + i)), z1); o.rotation.y = -a + Math.PI / 2 + Math.PI / 2; o.updateMatrix(); crab.setMatrixAt(i, o.matrix); }); crab.instanceMatrix.needsUpdate = true; });
      const floats = [[80, 31.5], [85.5, 26], [74, 33], [88, 20.5], [69, 34.5]].map(([x, z], i) => { const g = new THREE.Group(), p = new Pile(); if (i % 2) { p.add(W, new Drum(0.34, 0.34, 0.9, 10).rotateZ(Math.PI / 2), null, null, null, '#c98a4a'); for (const h of [-0.28, 0.28]) p.add(kit.steel, new Hoop(0.35, 0.03, 4, 14).rotateY(Math.PI / 2), [h, 0, 0]); } else for (let k = 0; k < 3; k++) p.add(W, box(1.5 - k * 0.2, 0.1, 0.26), [k * 0.1, 0, (k - 1) * 0.3], [0, k * 0.08, 0], null, '#c99a62'); p.build(g); g.position.set(x, 0.3, z); g.rotation.y = i * 1.3; root.add(g); return g; });
      kit.anim.push((t) => floats.forEach((g, i) => { g.position.y = 0.3 + 0.08 * Math.sin(t * 1.4 + i * 2); g.rotation.z = 0.14 * Math.sin(t * 1.1 + i); })); }
    // 寝息: 鼻先からふわりとのぼる白い息
    { const soft = canvasTex(128, (g, s2) => { const q = g.createRadialGradient(s2 / 2, s2 / 2, 0, s2 / 2, s2 / 2, s2 / 2); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.5, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s2, s2); });
      const puff = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: 0.4, depthWrite: false }), 10), o = new THREE.Object3D(); o.lookAt(1, 0.98, 1); puff.userData.fx = true; puff.frustumCulled = false; root.add(puff);
      kit.anim.push((t) => { for (let i = 0; i < 10; i++) { const k = (t * 0.24 + i / 10) % 1, side = i % 2 ? 0.55 : -0.55; o.position.set(17.4 + k * 1.6 + 0.2 * Math.sin(i * 7), 7.3 + k * 2.6, 14 + side * (1 + k * 1.4)); o.scale.setScalar(Math.sin(k * Math.PI) * (0.22 + 0.55 * k)); o.updateMatrix(); puff.setMatrixAt(i, o.matrix); } puff.instanceMatrix.needsUpdate = true; }); }

    P.build(root); flags(kit, banners);
    kit.anim.push(walkers(root, (x, z) => Math.max(land(x, z), B.surf(x, z) || -9)));

    // 小人たち
    for (let i = 0; i < 170; i++) { const x = 47 + r() * 24, z = 20.6 + r() * 5.6, y = land(x, z); if (B.surf(x, z) > y + 0.1 || (x > 68.2 && z > 18.4)) continue; put(x, y, z, Math.PI + (r() - 0.5)); }
    for (let i = 0; i < 46; i++) { const x = 72 + r() * 9, z = 14 + r() * 7.6, y = land(x, z); put(x, y, z, r() * 1.2 - 0.6); } for (let i = 0; i < 26; i++) put(69.5 + r() * 12, land(74, 29.9), 29.7 + r() * 0.9, Math.PI + r() - 0.5);
    for (let i = 0; i < 40; i++) { const x = 28 + r() * 13.4, z = 14 + (r() < 0.6 ? -1 : 1) * (4.5 + r() * 0.9), y = B.surf(x, z); if (z > 14 && x < 29.5) continue; if (y > 5) put(x, y - 0.03, z, z < 14 ? r() - 0.5 : Math.PI + r() - 0.5); }
    for (let i = 0; i < 26; i++) { const x = 45 + r() * 23, s = r() < 0.7 ? -1 : 1, z = 17.6 + s * (1.62 + r() * 0.3), y = B.surf(x, z); if (y > 3) put(x, y - 0.05, z, s < 0 ? 0 : Math.PI); }
    for (let i = 0; i < 40; i++) { const x = 14.3 + r() * 4.4, z = 27.4 - r() * 1.7; put(x, 2.52, z, r() - 0.5); } for (let i = 0; i < 22; i++) put(22.4 + r() * 3.2, 2.52, 27.4 - r() * 1.3, r() - 0.5);
    for (let i = 0; i < 60; i++) put(29 + r() * 16, top, 36.2 + r() * 1.1, Math.PI + r() - 0.5); for (let i = 0; i < 70; i++) { const a = r(); a < 0.55 ? put(46 + r() * 9, top, 26.9 + r() * 0.9, (r() - 0.5)) : a < 0.85 ? put(54.5 + r() * 1.6, top, 28 + r() * 8.5, -Math.PI / 2 + r() - 0.5) : put(46 + r() * 9, top, 36.3 + r() * 0.9, Math.PI + r() - 0.5); }
    for (let i = 0; i < 24; i++) put(52.4 + r() * 4.6, top + 4.85, 25.8 + r() * 0.5, r() - 0.5);
    // 広場の祭り: 石の花もよう・旗の影・花びら・花の鉢・音楽隊
    { const Z = { x0: 40.4, x1: 53.7, z0: 28.3, z1: 35.7, y: 0.9 }, q = rng(91), gay = ['#e8503c', '#f4c542', '#3f9ad0', '#5fb36a', '#f08ab0', '#fff6e8'], O = new THREE.Object3D();
      const inst = (geo, mat, n, put, cast) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.setScalar(1); const c = put(i); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (c) m.setColorAt(i, lin(c)); } m.castShadow = !!cast; m.receiveShadow = true; root.add(m); return m; };
      const rose = canvasTex(1024, (g, s) => { const h = s / 2; g.translate(h, h);
        const stoneOf = (path, col) => { g.beginPath(); path(); g.closePath(); g.fillStyle = col; g.fill(); g.fillStyle = `rgba(70,40,14,${0.16 * q()})`; g.fill(); g.strokeStyle = 'rgba(92,64,30,.6)'; g.lineWidth = 3; g.stroke(); };
        const ring = (a, b, n, cols) => { for (let i = 0; i < n; i++) { const u = i / n * TAU, v = (i + 1) / n * TAU; stoneOf(() => { g.arc(0, 0, b * h, u, v); g.arc(0, 0, a * h, v, u, true); }, cols[i % cols.length]); } };
        ring(0.9, 0.995, 48, ['#c8674a', '#f6ead0']); ring(0.84, 0.9, 72, ['#5b8ea6']); ring(0.6, 0.84, 40, ['#f3e4c0', '#ecd8ac']); ring(0.36, 0.6, 28, ['#e8cf9c', '#f3e4c0']); ring(0, 0.36, 14, ['#f3e4c0']);
        const ray = (n, off, far, near, A, B) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU, w = Math.PI / n, at = (t, d) => [Math.cos(t) * d * h, Math.sin(t) * d * h]; for (const [e, c] of [[-1, A], [1, B]]) stoneOf(() => { g.moveTo(0, 0); g.lineTo(...at(a, far)); g.lineTo(...at(a + e * w, near)); }, c); } };
        ray(8, 0.5, 0.74, 0.4, '#e0a93f', '#c98a2c'); ray(8, 0, 0.87, 0.42, '#d9775a', '#4f86a2'); });
      const mosaic = new THREE.Mesh(new THREE.CircleGeometry(3.4, 56).rotateX(-Math.PI / 2), phys({ map: rose, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.4, polygonOffset: true, polygonOffsetFactor: -1 })); mosaic.position.set(50.5, Z.y + 0.006, 31.5); mosaic.receiveShadow = true; root.add(mosaic);
      const tri = []; for (let k = 0; k < 6; k++) for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13, a = 0.32, x = mix(Z.x0, Z.x1 + 1.4, k / 5) - 1.9 * u + 0.7 * (1 - (u * 2 - 1) ** 2), z = mix(Z.z0, Z.z1, u); if (x > Z.x0 && x < Z.x1 - a) tri.push(x, 0, z - 0.2, x + 0.05, 0, z + 0.2, x + 0.52, 0, z - 0.06, x - 0.02, 0, z - 0.3, x - 0.02, 0, z + 0.3, x + 0.02, 0, z + 0.3); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); const gobo = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: '#3a2412', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); gobo.position.y = Z.y + 0.02; gobo.renderOrder = 2; gobo.userData.fx = true; root.add(gobo);
      kit.anim.push((t) => gobo.position.set(0.09 * Math.sin(t * 1.3), Z.y + 0.02, 0.06 * Math.sin(t * 1.7 + 1)));
      const leaf = new THREE.PlaneGeometry(0.19, 0.13), paper = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), N = 120, seeds = Array.from({ length: N }, () => [q(), q(), q(), q()]);
      inst(leaf.clone().rotateX(-Math.PI / 2), paper, 260, (i) => { const e = q() ** 2 * 1.3, u = q(), k = i % 5; O.position.set(k < 2 ? mix(46.4, Z.x1, u) : k === 2 ? Z.x1 - e : mix(Z.x0, Z.x1, u), Z.y + 0.022 + q() * 0.03, k === 0 ? Z.z0 + e : k === 1 ? Z.z1 - e : mix(k > 2 ? 28.4 : Z.z0, Z.z1, q())); O.rotation.set((q() - 0.5) * 0.5, q() * 7, 0); return gay[q() * 6 | 0]; });
      const fall = inst(leaf, paper, N, (i) => gay[i % 6]); fall.frustumCulled = false; fall.userData.fx = true;
      kit.anim.push((t) => { for (let i = 0; i < N; i++) { const [a, b, c, d] = seeds[i], k = (d + t * (0.07 + 0.05 * a)) % 1; O.position.set(mix(Z.x0 + 3, Z.x1 + 1, a) + 0.5 * Math.sin(t * 1.1 + c * 9), Z.y + 6.5 * (1 - k), mix(Z.z0 - 0.6, Z.z1, b) + 0.4 * Math.cos(t * 0.9 + d * 9)); O.rotation.set(t * (1 + a * 2) + c * 6, t * (1 + b), 0); O.scale.setScalar(uCheer.value > 0.5 ? 1.25 : 0.85); O.updateMatrix(); fall.setMatrixAt(i, O.matrix); } fall.instanceMatrix.needsUpdate = true; });
      const rim = [...[46.9, 48.6, 50.3, 52, 53.5].map((x) => [x, 28]), ...[29.8, 31.6, 33.4, 35.1].map((z) => [54, z]), ...[42, 45, 48, 51].map((x) => [x, 36])], py = 1.5;
      inst(new Drum(0.24, 0.17, 0.3, 10), phys({ color: '#3f86b4', roughness: 0.4, clearcoat: 0.7 }), rim.length, (i) => { O.position.set(rim[i][0], py + 0.15, rim[i][1]); }, true);
      inst(new THREE.IcosahedronGeometry(0.31, 1), phys({ color: '#4f9a4a', roughness: 0.9 }), rim.length, (i) => { O.position.set(rim[i][0], py + 0.45, rim[i][1]); }, true);
      inst(new Ball(0.095, 5, 4), phys({ color: '#ffffff', roughness: 0.6 }), rim.length * 9, (i) => { const [x, z] = rim[i / 9 | 0], a = i * 2.4, h = 0.1 + 0.9 * ((i % 9) / 8), w = Math.sqrt(1 - h * h) * 0.32; O.position.set(x + Math.cos(a) * w, py + 0.45 + h * 0.32, z + Math.sin(a) * w); return gay[[0, 4, 1, 5][(i / 9 | 0) % 4]]; });
      // 舞台は広場の外。客は手前の縁へ移る
      for (const c of C) if (c[0] > 54.2 && c[2] > 29.9 && c[2] < 35.9 && c[1] < 1) { c[0] = 46 + q() * 9; c[2] = 36.4 + q() * 0.7; c[3] = Math.PI + q() - 0.5; }
      const bm = phys({ color: '#ffffff', roughness: 0.6, vertexColors: true }), gm = phys({ color: '#f0b94a', metalness: 1, roughness: 0.25, side: THREE.DoubleSide, vertexColors: true }), dais = new Pile(), men = [];
      dais.add(bm, box(2, 0.32, 5), [55.5, 0.96, 32.9], null, null, '#a8713c'); dais.add(bm, box(2.12, 0.07, 5.12), [55.5, 1.14, 32.9], null, null, '#f6d27a');
      for (let i = 0; i < 10; i++) dais.add(bm, new Drum(0.25, 0.25, 0.05, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), [56.55, 1.1, 30.65 + i * 0.5], [0, Math.PI / 2, 0], [1, 1, 1], i % 2 ? '#fff6e8' : '#d8423a'); for (let i = 0; i < 4; i++) dais.add(bm, new Drum(0.25, 0.25, 0.05, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), [54.75 + i * 0.5, 1.1, 35.45], null, null, i % 2 ? '#fff6e8' : '#d8423a');
      dais.add(bm, box(1.84, 0.02, 4.84), [55.5, 1.185, 32.9], null, null, '#fff6e8'); dais.add(bm, box(1.7, 0.02, 4.7), [55.5, 1.192, 32.9], null, null, '#c2413a'); for (let i = 0; i < 5; i++) dais.add(bm, box(0.42, 0.02, 0.42), [55.5, 1.2, 31.1 + i * 0.9], [0, Math.PI / 4, 0], null, '#f0c25a');
      dais.build(root, false);
      [['#d8423a', 0], ['#2f6fb8', 1], ['#f4f0e4', 2], ['#8a4fa0', 0], ['#e27a3a', 1], ['#3f9a5a', 0]].forEach(([c, k], i) => { const a = new THREE.Group(), b = new Pile(); b.add(bm, new Drum(0.1, 0.2, 0.42, 9), [0, 0.42, 0], null, null, c); b.add(bm, box(0.2, 0.24, 0.12), [0, 0.12, 0], null, null, '#4a3426'); b.add(bm, new Ball(0.13, 10, 7), [0, 0.76, 0], null, null, '#ffd2ae'); b.add(bm, new Drum(0.22, 0.22, 0.03, 10), [0, 0.85, 0], null, null, '#2c2430'); b.add(bm, new Drum(0.1, 0.13, 0.15, 8), [0, 0.93, 0], null, null, '#2c2430'); b.add(bm, new Ball(0.06, 6, 4), [0.12, 0.98, 0], null, null, '#f4c542');
        if (k === 0) b.add(gm, new Drum(0.19, 0.03, 0.6, 12, 1, true), [0, 0.82, 0.4], [1.25, 0, 0]); else if (k === 1) { b.add(bm, new Drum(0.25, 0.25, 0.24, 12), [0, 0.42, 0.32], null, null, '#fff6e8'); b.add(gm, new Hoop(0.25, 0.03, 5, 14), [0, 0.54, 0.32], [Math.PI / 2, 0, 0]); } else b.add(gm, new Drum(0.03, 0.03, 0.5, 6), [0.16, 0.74, 0.15], [0, 0, Math.PI / 2]);
        b.build(a, false); a.scale.setScalar(1.15); a.position.set(55.5 + (i % 2 ? 0.45 : -0.4), 1.17, 30.95 + i * 0.78); a.rotation.y = 0.5; root.add(a); men.push(a); });
      kit.anim.push((t) => men.forEach((a, i) => { a.position.y = 1.17 + 0.09 * Math.abs(Math.sin(t * 5.5 + i * 1.3)); a.rotation.z = 0.08 * Math.sin(t * 5.5 + i); }));
    }
    crowd(kit, C);
    wreckDeck(kit, root, B);
    evening(kit, root, B); slings(kit, root);
    kit.anim.push((t, w) => { uTime.value = t; const b = w.ball; uBall.value.set(b.x, b.y, b.z); const k = G().breath(w.t ?? t); inhale(k); uCheer.value = w.state === 'goal' || w.done ? 1 : Math.max(0, uCheer.value - 0.01); twitch *= 0.94; });
  },
  mood(t, w, env) {
    clock = t; env.haze.near = 16; env.haze.far = 62; const fly = w.nose?.mode === 'fly', b = w.ball, close = b.x < 19 && b.z < 22 && b.y > 5.5, to = fly ? 46 : close ? 36 : 30 + 4 * chest, f = env.camera.fov + (to - env.camera.fov) * Math.min(1, env.dt * (fly ? 2.6 : 1.7)); if (Math.abs(f - env.camera.fov) > 0.01) { env.camera.fov = f; env.camera.updateProjectionMatrix(); }
    peekFace(env, b, daylight(env, b));
  },
  react(e, { burst }) {
    const type = e.type || e.name || e, at = e.at || e.pos || [e.x ?? 16.7, e.y ?? 7.6, e.z ?? 14];
    if (type === 'achoo') { twitch = 1.3; uCheer.value = 1.6; sneeze = clock; try { burst(V3(...(Array.isArray(at) ? at : [16.7, 7.6, 14])), 30, 7, ['#ffffff', '#dff4ff', '#ffe9b8'], 0.6); } catch { /* 効果だけなので無くてもよい */ } }
    if (type === 'goal') uCheer.value = 3; return false;
  },
};
