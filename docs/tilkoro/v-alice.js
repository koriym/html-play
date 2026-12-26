// 面「不思議の国のアリス」の見た目。1865年の挿絵に色を差した夢を、場所ごとに主役の色を 1 つにしてつなぐ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3, GROUND = 5;
const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;

// ---- 線画の下地。白っぽく描いて、色は頂点と材質で差す ----
const cache = new Map(), memo = (k, make) => cache.get(k) || cache.set(k, make()).get(k);
const ink = (a) => `rgba(48,30,44,${a})`;
function hatch(g, r, x, y, w, h, gap, ang, alpha, width = 1.2) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = ink(alpha); g.lineWidth = width;
  const d = Math.hypot(w, h), c = Math.cos(ang), s = Math.sin(ang), cx = x + w / 2, cy = y + h / 2;
  for (let k = -d / 2; k < d / 2; k += gap) {
    g.beginPath(); g.moveTo(cx - c * d / 2 - s * k, cy - s * d / 2 + c * k);
    g.quadraticCurveTo(cx - s * (k + r() * 3 - 1.5), cy + c * (k + r() * 3 - 1.5), cx + c * d / 2 - s * k, cy + s * d / 2 + c * k); g.stroke();
  }
  g.restore();
}
const paper = (name, size, draw) => memo('tex' + name, () => canvasTex(size, (g, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); draw(g, n, rng(name.length * 977 + n)); }));
const TEX = {
  grain: () => paper('grain', 256, (g, n, r) => {
    for (let i = 0; i < 1500; i++) { const x = r() * n, y = r() * n; g.strokeStyle = ink(0.08 + r() * 0.16); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y - 5 - r() * 4); g.stroke(); }
  }),
  // 芝。短い線の束と小さな花
  turf: () => paper('turf', 512, (g, n, r) => {
    for (let i = 0; i < 1100; i++) {
      const x = r() * n, y = r() * n; g.strokeStyle = ink(0.16 + r() * 0.3); g.lineWidth = 1.4;
      for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(x + k * 3, y); g.quadraticCurveTo(x + k * 4, y - 6, x + k * 7, y - 9 - r() * 5); g.stroke(); }
    }
    for (let i = 0; i < 46; i++) {
      const x = 8 + r() * (n - 16), y = 8 + r() * (n - 16); g.fillStyle = '#fffef4';
      for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k) * 4, y + Math.sin(k) * 4, 4, 2, k, 0, TAU); g.fill(); g.strokeStyle = ink(0.35); g.lineWidth = 0.7; g.stroke(); }
      g.fillStyle = '#f2c230'; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill();
    }
  }),
  // 市松の大理石。4 マスで 1 枚
  tile: () => paper('tile', 512, (g, n, r) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const s = n / 4, x = i * s, y = j * s, dark = (i + j) % 2;
      g.fillStyle = dark ? '#e6e0ea' : '#fff'; g.fillRect(x, y, s, s);
      hatch(g, r, x, y, s, s, dark ? 9 : 14, dark ? 0.78 : -0.78, dark ? 0.22 : 0.1);
      g.strokeStyle = dark ? 'rgba(255,240,200,.55)' : ink(0.4); g.lineWidth = 2; g.strokeRect(x + 5, y + 5, s - 10, s - 10);
      g.strokeStyle = ink(0.8); g.lineWidth = 3; g.strokeRect(x, y, s, s);
    }
  }),
  // テーブルかけ。縁取りの格子とレース
  cloth: () => paper('cloth', 512, (g, n, r) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const s = n / 4, x = i * s, y = j * s;
      if ((i + j) % 2) hatch(g, r, x, y, s, s, 7, 0, 0.14, 2.2);
      g.strokeStyle = 'rgba(216,70,110,.7)'; g.lineWidth = 7; g.strokeRect(x, y, s, s); g.strokeStyle = ink(0.3); g.lineWidth = 1; g.strokeRect(x + 7, y + 7, s - 14, s - 14);
      g.fillStyle = 'rgba(232,160,40,.6)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + s / 2 + Math.cos(k * TAU / 4) * 9, y + s / 2 + Math.sin(k * TAU / 4) * 9, 8, 4, k * TAU / 4, 0, TAU); g.fill(); }
    }
  }),
  // 土の断面。地層の線と石と根
  earth: () => paper('earth', 512, (g, n, r) => {
    g.fillStyle = '#d9c2a4'; g.fillRect(0, 0, n, n);
    for (let y = 30; y < n; y += 46) { g.strokeStyle = ink(0.55); g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x <= n; x += 32) g.lineTo(x, y + Math.sin(x / n * TAU * 2 + y) * 9); g.stroke(); hatch(g, r, 0, y, n, 20, 7, 1.2, 0.28); }
    for (let i = 0; i < 40; i++) { const x = r() * n, y = r() * n; g.fillStyle = '#f4e7cc'; g.beginPath(); g.ellipse(x, y, 8 + r() * 12, 5 + r() * 7, r(), 0, TAU); g.fill(); g.strokeStyle = ink(0.7); g.lineWidth = 2; g.stroke(); }
    for (let i = 0; i < 12; i++) { let x = r() * n, y = 0; g.strokeStyle = ink(0.6); g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += r() * 30 - 15; y += 12 + r() * 14; g.lineTo(x, y); g.lineWidth = 2; } g.stroke(); }
  }),
  // 羽目板。扉と柱
  panel: () => paper('panel', 512, (g, n, r) => {
    for (let i = 0; i < 4; i++) {
      const s = n / 4, x = i * s;
      for (const [y, h] of [[18, 150], [186, 130], [334, 160]]) {
        g.strokeStyle = ink(0.8); g.lineWidth = 3; g.strokeRect(x + 16, y, s - 32, h); g.lineWidth = 1.5; g.strokeRect(x + 26, y + 10, s - 52, h - 20); hatch(g, r, x + 26, y + 10, s - 52, h - 20, 6, 1.57, 0.2);
      }
      g.fillStyle = '#e2a83c'; g.beginPath(); g.arc(x + s - 34, 260, 7, 0, TAU); g.fill(); g.strokeStyle = ink(0.9); g.lineWidth = 2; g.stroke(); g.fillStyle = ink(0.8); g.fillRect(x, 0, 5, n);
    }
  }),
  // 煉瓦とハート
  brick: () => paper('brick', 512, (g, n, r) => {
    for (let y = 0, j = 0; y < n; y += 64, j++) for (let x = -64; x < n; x += 128) {
      const bx = x + (j % 2) * 64; hatch(g, r, bx, y, 128, 64, 9, 0.6 + r() * 0.2, 0.22); g.strokeStyle = 'rgba(255,238,214,.95)'; g.lineWidth = 6; g.strokeRect(bx, y, 128, 64);
      if (j % 4 === 1 && x % 256 === 0) { g.fillStyle = '#fff1dc'; heart(g, bx + 64, y + 34, 22); g.fill(); g.strokeStyle = ink(0.8); g.lineWidth = 2; g.stroke(); }
    }
  }),
  drape: () => paper('drape', 512, (g, n, r) => {
    for (let x = 0; x < n; x += 64) { const q = g.createLinearGradient(x, 0, x + 64, 0); q.addColorStop(0, '#b9a9b4'); q.addColorStop(0.45, '#fff'); q.addColorStop(1, '#b9a9b4'); g.fillStyle = q; g.fillRect(x, 0, 64, n); hatch(g, r, x + 44, 0, 20, n, 6, 1.57, 0.3); }
    g.strokeStyle = 'rgba(214,66,104,.85)'; g.lineWidth = 12; for (const y of [40, 66]) { g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); g.lineWidth = 4; }
    g.fillStyle = 'rgba(232,160,40,.8)'; for (let x = 32; x < n; x += 64) { g.beginPath(); g.arc(x, 100, 8, 0, TAU); g.fill(); }
  }),
  shelf: () => paper('shelf', 512, (g, n, r) => {
    for (let x = 0; x < n; x += 128) { hatch(g, r, x, 0, 128, n, 8, 1.57 + r() * 0.04, 0.35); g.fillStyle = ink(0.7); g.fillRect(x, 0, 4, n); }
    for (let i = 0; i < 14; i++) { g.strokeStyle = ink(0.5); g.lineWidth = 2; const x = r() * n, y = r() * n; for (let k = 3; k < 18; k += 5) { g.beginPath(); g.ellipse(x, y, k * 0.6, k * 1.5, 0, 0, TAU); g.stroke(); } }
  }),
};
function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.4); g.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); }

// ---- 材質 ----
const std = (name, o) => memo(name, () => phys({ vertexColors: true, ...o }));
const matte = () => std('matte', { roughness: 0.8, map: TEX.grain() });
const gloss = () => std('gloss', { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
const gold = () => std('gold', { roughness: 0.25, metalness: 1 });
const glow = () => memo('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
// 灯りを足さずに、暗い所でも自分の色で読めるようにする
const lit = (name, o) => memo('lit' + name, () => {
  const m = phys({ vertexColors: true, ...o });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .42;'); };
  m.customProgramCacheKey = () => 'alicelit';
  return m;
});
const relit = (p) => { const to = new Map([[matte(), lit('matte', { roughness: 0.8 })], [gloss(), lit('gloss', { roughness: 0.25, clearcoat: 1 })]]); p.m = new Map([...p.m].map(([m, l]) => [to.get(m) || m, l])); };
// 高い所から見下ろす遠景は、もやを薄くしないと一色に沈む
const clearAir = (name, o) => memo('air' + name, () => {
  const m = phys({ vertexColors: true, ...o });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * .38);\n#endif'); };
  m.customProgramCacheKey = () => 'aliceair';
  return m;
});
const halo = () => memo('halo', () => new THREE.MeshBasicMaterial({ map: canvasTex(128, (g, n) => { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, n, n); }), vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
const inked = (name, o) => std('ink' + name, { roughness: 0.8, map: TEX[name](), ...o });

// 床と壁の色は、同じ材質名でも場所で変える。zone は位置から色を返す GLSL
function zoned(m, zone, key) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vZ;').replace('#include <project_vertex>', '#include <project_vertex>\nvZ = transformed; // 傾きや追従を含まない、面の座標');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vZ;').replace('#include <color_fragment>', `#include <color_fragment>\n{ float cell = mod(floor(vZ.x + 1e-3) + floor(vZ.z + 1e-3), 2.); vec3 c; ${zone}\n diffuseColor.rgb *= c; }`);
  };
  m.customProgramCacheKey = () => 'alice' + key;
  return m;
}
const v3 = (hex) => { const c = col(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
const pick = (a, b) => `mix(${v3(a)}, ${v3(b)}, cell)`;
// 芝: 入口は若草、きのこの森は青紫がかった苔、球技場は深い緑の縞
const LAWN = `if (vZ.y > 23.) c = ${pick('#a9cf5c', '#8fbc48')}; else if (vZ.z < 17.01) c = ${pick('#7d8fb8', '#6b7aa8')}; else c = mix(${v3('#4f9a58')}, ${v3('#2f7a48')}, step(1., mod(vZ.z, 2.)));`;
// 石畳: 扉の広間は藍と生成り、裁判の庭は赤と白
const MAIN = `if (vZ.z < 12.01) c = ${pick('#eef0f6', '#5274c4')}; else c = ${pick('#fff0d8', '#c81e3a')};`;
const CLOTH = `c = ${pick('#fff1c8', '#ffd9c8')};`;
const LAWNSIDE = `c = vZ.y > 23. ? ${v3('#a9764a')} : vZ.z < 17.01 ? ${v3('#6a5a86')} : ${v3('#7c5a3c')}; c = mix(c * .35, c, clamp(fract(vZ.y * .001) + 1., 0., 1.)); float top = vZ.y > 23. ? 26. : vZ.z < 17.01 ? 19. : 18.2; if (vZ.y > top - .22 - .1 * abs(sin((vZ.x + vZ.z) * 9.))) c = vZ.y > 23. ? ${v3('#7fae3c')} : vZ.z < 17.01 ? ${v3('#5f76a8')} : ${v3('#2f7a48')};`;
const MAINSIDE = `c = vZ.z < 12.01 ? ${v3('#3f5a9a')} : ${v3('#cdbcc8')};`;

// ---- 形をまとめる道具 ----
const tidy = (g) => { if (g.index) g = g.toNonIndexed(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); return g; };
const dye = (g, c) => {
  g = tidy(g); const n = g.attributes.position.count, a = new Float32Array(n * 3), q = col(c);
  for (let i = 0; i < n; i++) q.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler();
const matrix = (x, y, z, r = 0, s = 1) => new THREE.Matrix4().compose(new V3(x, y, z), QT.setFromEuler(EU.set(...(Array.isArray(r) ? r : [0, r, 0]))), Array.isArray(s) ? new V3(...s) : new V3(s, s, s));
const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
function byPlace(list, limit, size = 48) {
  if (list.reduce((n, g) => n + triCount(g), 0) < limit) return [list];
  const cells = new Map();
  for (const g of list) {
    g.computeBoundingBox(); const b = g.boundingBox, k = Math.floor((b.min.x + b.max.x) / 2 / size) + ',' + Math.floor((b.min.z + b.max.z) / 2 / size);
    if (!cells.has(k)) cells.set(k, []); cells.get(k).push(g);
  }
  return [...cells.values()];
}
class Pile {
  constructor() { this.m = new Map(); }
  push(mat, g) { if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this; }
  add(mat, g, c, x = 0, y = 0, z = 0, r = 0, s = 1) { return this.push(mat, dye(g, c).applyMatrix4(matrix(x, y, z, r, s))); }
  put(make, x, y, z, r = 0, s = 1) {
    const p = new Pile(); make(p); const k = matrix(x, y, z, r, s);
    for (const [m, l] of p.m) for (const g of l) this.push(m, g.applyMatrix4(k));
    return this;
  }
  pour(to, shadow = true) {
    for (const [mat, all] of this.m) for (const l of byPlace(all, shadow ? 110000 : 50000)) { const m = new THREE.Mesh(mergeGeometries(l), mat); m.castShadow = shadow && !mat.isMeshBasicMaterial && l.reduce((n, g) => n + triCount(g), 0) > 60000; // 小さな束の影は省いて描画回数を抑える
      m.receiveShadow = true; if (mat.transparent) m.userData.fx = m.userData.modern = true; to.add(m); }
    return to;
  }
}
// 遠景を組む間だけ細かさを落とす（小さくしか映らず、三角形の数に効く）
let D = 1;
const seg = (n, min) => Math.max(min, Math.round(n * D));
// 小さい球や棒は画面で数ピクセルなので、大きさに合わせて面を減らす
const fine = (r) => (r < 0.1 ? 0.55 : r < 0.35 ? 0.66 : 0.75) * D;
const cut = (n, k, min) => Math.max(min, Math.round(n * k));
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cy = (a, b, h, n = 12, open) => new THREE.CylinderGeometry(a, b, h, cut(n, fine(Math.max(a, b)), 4), 1, open), sp = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, cut(a, fine(r), 5), cut(b, fine(r), 3)), tr = (R, r, a = 6, b = 24, k = TAU) => new THREE.TorusGeometry(R, r, cut(a, fine(r), 3), cut(b, fine(R), 6), k), cn = (r, h, n = 12) => new THREE.ConeGeometry(r, h, cut(n, fine(r), 4));
const petal = (r) => new THREE.OctahedronGeometry(r);
const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), cut(n, 0.7 * D, 8));
const tube = (pts, r, n = 14, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), cut(n, 0.75 * D, 4), r, cut(m, fine(r), 3));
const flatHeart = (s, d = 0.08) => { const h = new THREE.Shape(); h.moveTo(0, -s * 0.9); h.bezierCurveTo(-s * 1.5, s * 0.1, -s * 0.7, s * 1.2, 0, s * 0.4); h.bezierCurveTo(s * 0.7, s * 1.2, s * 1.5, s * 0.1, 0, -s * 0.9); return new THREE.ExtrudeGeometry(h, { depth: d, bevelEnabled: false, curveSegments: 8 }); };

// ---- 文字の札 ----
const sign = (text, w, h, bg = '#fff4dc', fg = '#3a2430') => {
  const t = canvasTex(256, (g, n) => {
    g.fillStyle = bg; g.fillRect(0, 0, n, n); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, n - 20, n - 20);
    const L = text.split('\n'), px = Math.min((n - 40) / Math.max(...L.map((s) => s.length)) * (h / w), 160 / L.length, 70);
    g.save(); g.translate(n / 2, n / 2); g.scale(Math.min(1, h / w), Math.min(1, w / h)); const k = 1 / Math.min(h / w, 1);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${px * k}px serif`; L.forEach((s, i) => g.fillText(s, 0, (i - (L.length - 1) / 2) * px * k * 1.2)); g.restore();
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }));
};

// ---- 小物 ----
const INK = '#2c1c2a';
const daisy = (p, c = '#fffaf0') => { p.add(matte(), cy(0.02, 0.02, 0.3, 4), '#3f7a34', 0, 0.15); for (let k = 0; k < 7; k++) p.add(matte(), petal(0.07), c, Math.cos(k * 0.9) * 0.09, 0.31, Math.sin(k * 0.9) * 0.09, [0, -k * 0.9, 0], [1.3, 0.4, 0.7]); p.add(gloss(), sp(0.05, 6, 4), '#f2b820', 0, 0.33, 0); };
const rose = (p, c, x, y, z, s = 1) => { p.add(gloss(), sp(0.16, 8, 6), c, x, y, z, 0, [s, s * 0.8, s]); p.add(gloss(), tr(0.1, 0.035, 5, 10), c, x, y + 0.08 * s, z, [1.3, 0, 0.4], s); };
const bush = (p, r, c = '#2f6e44', roses) => {
  for (let k = 0; k < 7; k++) { const a = k * 2.4, d = k ? 0.55 : 0; p.add(matte(), sp(0.62 - (k % 3) * 0.08, 10, 8), c, Math.cos(a) * d, 0.5 + (k % 2) * 0.28, Math.sin(a) * d); }
  if (roses) for (let k = 0; k < 14; k++) { const a = k * 2.39, v = r() * 0.9; rose(p, roses, Math.cos(a) * (1 - v * 0.4), 0.45 + v, Math.sin(a) * (1 - v * 0.4), 0.9); }
};
const tree = (p, r, leaf, roses) => {
  p.add(matte(), cy(0.14, 0.24, 1.8, 8), '#6a4630', 0, 0.9);
  for (let k = 0; k < 6; k++) p.add(matte(), sp(k ? 0.7 : 1.05, 12, 9), leaf, k ? Math.cos(k * 1.26) * 0.8 : 0, 2.35 + (k ? (k % 2) * 0.35 - 0.1 : 0.15), k ? Math.sin(k * 1.26) * 0.8 : 0);
  if (roses) for (let k = 0; k < 16; k++) { const a = k * 2.39, v = -0.5 + r() * 1.3, R = 1.45 - Math.abs(v) * 0.5; rose(p, roses, Math.cos(a) * R, 2.45 + v, Math.sin(a) * R, 1.2); }
};
const mushroom = (p, h, R, cap, spot = '#f6ecd8') => {
  p.add(matte(), tube([[0, 0, 0], [0.12 * R, h * 0.35, 0], [-0.08 * R, h * 0.7, 0.05], [0, h, 0]], R * 0.2, 10, 8), '#e8dcc4');
  p.add(matte(), lathe([[0.01, -0.05 * R], [R * 0.96, -0.02 * R], [R * 0.7, 0.05 * R], [0.01, 0.12 * R]]), '#c9b496', 0, h);
  for (let k = 0; k < 18; k++) p.add(matte(), bx(R * 0.72, 0.03, 0.04), '#8a7260', Math.cos(k * TAU / 18) * R * 0.52, h + 0.01, Math.sin(k * TAU / 18) * R * 0.52, -k * TAU / 18);
  p.add(matte(), lathe([[R, 0], [R * 1.02, 0.08 * R], [R * 0.88, 0.3 * R], [R * 0.55, 0.48 * R], [0.01, 0.56 * R]], 24), cap, 0, h);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, v = 0.25 + (k % 4) * 0.17, y = v > 0.6 ? 0.45 : 0.56 - v * 0.45; p.add(gloss(), sp(R * (0.17 - (k % 3) * 0.035), 7, 5), spot, Math.cos(a) * R * v, h + y * R * 0.98, Math.sin(a) * R * v, 0, [1, 0.45, 1]); }
};
const teacup = (p, c, band = '#e2a83c') => {
  p.add(gloss(), lathe([[0.01, 0], [0.62, 0.02], [0.72, 0.1], [0.64, 0.1], [0.01, 0.07]]), '#fffaf2');
  p.add(gloss(), lathe([[0.01, 0.1], [0.24, 0.1], [0.3, 0.2], [0.46, 0.34], [0.52, 0.62], [0.47, 0.62], [0.42, 0.36], [0.01, 0.26]]), c);
  p.add(gold(), tr(0.5, 0.022, 4, 24), band, 0, 0.62, 0, [1.57, 0, 0]); p.add(gloss(), tr(0.17, 0.045, 5, 12), c, 0.56, 0.42, 0);
  p.add(gloss(), cy(0.43, 0.43, 0.02, 20), '#b5652a', 0, 0.52);
};
const teapot = (p, c) => {
  p.add(gloss(), lathe([[0.01, 0], [0.4, 0.02], [0.68, 0.3], [0.72, 0.55], [0.55, 0.9], [0.3, 1.0], [0.01, 1.0]]), c);
  p.add(gloss(), tube([[0.6, 0.4, 0], [1.0, 0.55, 0], [1.12, 0.92, 0], [1.3, 1.02, 0]], 0.09), c); p.add(gloss(), tr(0.32, 0.07, 6, 16), c, -0.76, 0.55, 0);
  p.add(gold(), sp(0.12, 8, 6), '#e2a83c', 0, 1.1); p.add(gold(), tr(0.56, 0.028, 4, 24), '#e2a83c', 0, 0.89, 0, [1.57, 0, 0]);
  for (let k = 0; k < 10; k++) p.add(gloss(), sp(0.07, 6, 4), '#fff6e0', Math.cos(k * 0.628) * 0.71, 0.48, Math.sin(k * 0.628) * 0.71);
};
const chair = (p, c, seat) => {
  for (const [x, z] of [[-0.42, -0.4], [0.42, -0.4], [-0.42, 0.4], [0.42, 0.4]]) p.add(gloss(), cy(0.06, 0.04, 1, 6), c, x, 0.5, z);
  p.add(gloss(), bx(1.04, 0.14, 1), c, 0, 1.05); p.add(matte(), bx(0.82, 0.14, 0.8), seat, 0, 1.14);
  for (const x of [-0.44, 0.44]) p.add(gloss(), cy(0.06, 0.06, 1.7, 8), c, x, 1.95, -0.44);
  for (const x of [-0.18, 0, 0.18]) p.add(gloss(), cy(0.035, 0.035, 1.2, 6), c, x, 1.8, -0.44);
  p.add(gloss(), tr(0.44, 0.08, 6, 18, Math.PI), c, 0, 2.75, -0.44); p.add(gold(), sp(0.09, 8, 6), '#e2a83c', 0, 3.25, -0.44);
};
// 時計。針は別に回せるよう、盤だけを組む
const dial = (p, R) => {
  p.add(gold(), cy(R, R, 0.2, 28), '#e2a83c', 0, 0, 0, [1.57, 0, 0]); p.add(matte(), cy(R * 0.86, R * 0.86, 0.22, 28), '#fff4d8', 0, 0, 0.005, [1.57, 0, 0]);
  for (let k = 0; k < 12; k++) { const a = k * TAU / 12; p.add(matte(), bx(R * 0.05, R * (k % 3 ? 0.1 : 0.18), 0.03), INK, Math.sin(a) * R * 0.7, Math.cos(a) * R * 0.7, 0.13, [0, 0, -a]); }
  p.add(matte(), bx(R * 0.08, R * 0.48, 0.04), INK, R * 0.14, R * 0.15, 0.15, [0, 0, -0.75]); p.add(matte(), bx(R * 0.05, R * 0.68, 0.04), INK, -R * 0.2, -R * 0.2, 0.17, [0, 0, 2.36]);
  p.add(gold(), sp(R * 0.08, 8, 6), '#e2a83c', 0, 0, 0.17); p.add(gold(), tr(R * 0.2, R * 0.05, 5, 12), '#e2a83c', 0, R * 1.16, 0);
};
const books = (p, r, w, hues) => { for (let x = -w / 2; x < w / 2 - 0.12;) { const t = 0.14 + r() * 0.16, h = 0.55 + r() * 0.34, c = hues[r() * hues.length | 0], lean = r() < 0.08 ? 0.22 : 0; p.add(matte(), bx(t, h, 0.5), c, x + t / 2, h / 2, 0, [0, 0, lean]); p.add(gold(), bx(t * 0.9, 0.04, 0.51), '#c89040', x + t / 2, h * 0.78, 0, [0, 0, lean]); x += t + 0.02 + lean; } };
const jar = (p, c, lid = '#c89040') => { p.add(gloss(), lathe([[0.01, 0], [0.24, 0.02], [0.27, 0.4], [0.16, 0.52], [0.14, 0.6], [0.01, 0.6]], 14), c); p.add(gold(), cy(0.17, 0.17, 0.1, 12), lid, 0, 0.62); p.add(matte(), cy(0.275, 0.275, 0.18, 14, true), '#f6ecd0', 0, 0.26); };
const flame = (p, x, y, z, s = 1) => { p.add(glow(), sp(0.13 * s, 8, 6), '#fff0b8', x, y, z, 0, [0.8, 1.5, 0.8]); p.add(gold(), cy(0.14 * s, 0.05 * s, 0.14 * s, 8), '#c89040', x, y - 0.24 * s, z); };
// トランプ 1 枚の体を持つ人。顔と手足と帽子
const cardman = (p, c, suitColor, o = {}) => {
  p.add(gloss(), bx(1.0, 1.5, 0.12), '#fffaf0', 0, 1.35); p.add(matte(), bx(0.86, 1.36, 0.13), '#f4e6d2', 0, 1.35);
  if (suitColor === 'club') for (const [x, y] of [[0, 0.2], [-0.18, -0.08], [0.18, -0.08]]) p.add(gloss(), cy(0.14, 0.14, 0.16, 12), c, x, 1.35 + y, 0, [1.57, 0, 0]);
  else p.add(gloss(), flatHeart(0.3, 0.16), c, 0, 1.35, -0.08);
  p.add(matte(), sp(0.34, 12, 10), '#f7d3b4', 0, 2.42); for (const x of [-0.12, 0.12]) p.add(matte(), sp(0.045, 6, 4), INK, x, 2.47, 0.31); p.add(matte(), sp(0.07, 6, 4), '#e89880', 0, 2.36, 0.34);
  p.add(gloss(), cn(0.3, 0.45, 10), o.hat || c, 0, 2.9); p.add(gold(), sp(0.07, 6, 4), '#e2a83c', 0, 3.15);
  for (const s of [-1, 1]) { p.add(matte(), tube([[s * 0.48, 1.8, 0], [s * 0.8, 1.6, 0.1], [s * 0.86, o.up && s > 0 ? 2.1 : 1.1, 0.25]], 0.055, 8, 5), INK); p.add(matte(), cy(0.07, 0.07, 0.6, 6), INK, s * 0.24, 0.34); p.add(gloss(), bx(0.18, 0.12, 0.32), c, s * 0.26, 0.06, 0.07); }
};

// ---- 登場人物（本の挿絵の姿に寄せた、この面だけの形） ----
const rabbit = (p) => {
  for (const s of [-1, 1]) { p.add(matte(), sp(0.24, 10, 8), '#f6f0e6', s * 0.24, 0.14, 0.18, 0, [0.8, 0.55, 1.6]); p.add(matte(), sp(0.34, 10, 8), '#f6f0e6', s * 0.28, 0.5, -0.05, 0, [0.8, 1.2, 0.9]); }
  p.add(matte(), sp(0.55, 16, 12), '#f6f0e6', 0, 1.2, 0, 0, [0.85, 1.15, 0.8]);
  p.add(matte(), sp(0.57, 16, 10), '#b83a44', 0, 1.22, 0, 0, [0.86, 0.82, 0.82]); for (let k = 0; k < 3; k++) p.add(gold(), sp(0.045, 6, 4), '#e2a83c', 0, 1.45 - k * 0.22, 0.49 - k * 0.005);
  p.add(gloss(), tr(0.3, 0.07, 5, 16), '#fffaf0', 0, 1.74, 0, [1.57, 0, 0]);
  p.add(matte(), sp(0.4, 16, 12), '#fbf6ee', 0, 2.1, 0.04); p.add(matte(), sp(0.2, 10, 8), '#fbf6ee', 0, 1.98, 0.34, 0, [1.2, 0.8, 1]); p.add(gloss(), sp(0.06, 6, 4), '#d86878', 0, 2.05, 0.55);
  for (const s of [-1, 1]) {
    p.add(gloss(), sp(0.07, 8, 6), '#8c2030', s * 0.19, 2.2, 0.35);
    p.add(matte(), sp(0.15, 10, 8), '#f6f0e6', s * 0.2, 2.82, -0.05, [0, 0, -s * 0.16], [0.75, 3.2, 0.5]); p.add(matte(), sp(0.08, 8, 6), '#eaa8a8', s * 0.2, 2.84, 0.03, [0, 0, -s * 0.16], [0.7, 4, 0.3]);
    for (let k = 0; k < 2; k++) p.add(matte(), bx(0.34, 0.012, 0.012), INK, s * 0.34, 1.96 - k * 0.07, 0.46, [0, 0, s * (0.12 - k * 0.22)]);
  }
  p.add(matte(), tube([[-0.45, 1.5, 0], [-0.62, 1.2, 0.3], [-0.35, 1.25, 0.55]], 0.1, 8, 6), '#f6f0e6'); p.add(matte(), tube([[0.45, 1.5, 0], [0.75, 1.55, 0.25], [0.62, 1.95, 0.45]], 0.1, 8, 6), '#f6f0e6');
  p.put((q) => dial(q, 0.34), 0.66, 2.2, 0.52, -0.2);
  p.add(gold(), tube([[0.66, 2.55, 0.5], [0.4, 1.2, 0.56], [0.05, 1.35, 0.5]], 0.015, 14, 4), '#e2a83c');
};
const hatter = (p) => {
  p.add(matte(), lathe([[0.01, 0], [0.55, 0], [0.42, 0.8], [0.5, 1.25], [0.2, 1.5], [0.01, 1.5]]), '#3f7a6a');
  p.add(gloss(), sp(0.16, 8, 6), '#e0a030', -0.13, 1.42, 0.38, 0, [1.3, 0.8, 0.6]); p.add(gloss(), sp(0.16, 8, 6), '#e0a030', 0.13, 1.42, 0.38, 0, [1.3, 0.8, 0.6]);
  p.add(matte(), sp(0.42, 14, 12), '#f4ccae', 0, 1.88, 0, 0, [0.95, 1.1, 0.95]); p.add(matte(), cn(0.12, 0.34, 8), '#eeb496', 0, 1.88, 0.45, [1.9, 0, 0]);
  for (const s of [-1, 1]) { p.add(matte(), sp(0.05, 6, 4), INK, s * 0.15, 1.98, 0.38); for (let k = 0; k < 5; k++) p.add(matte(), sp(0.14, 8, 6), '#c4782c', s * (0.4 + (k % 2) * 0.08), 2.05 - k * 0.14, -0.05); p.add(matte(), tube([[s * 0.4, 1.35, 0], [s * 0.75, 1.0, 0.3], [s * 0.42, 1.15, 0.7]], 0.11, 8, 6), '#3f7a6a'); }
  p.add(gloss(), cy(0.68, 0.68, 0.07, 20), '#4a2a48', 0, 2.25); p.add(gloss(), cy(0.52, 0.4, 1.0, 20), '#5c3a62', 0, 2.76); p.add(gold(), cy(0.43, 0.42, 0.14, 20), '#e2a83c', 0, 2.36); p.add(matte(), bx(0.36, 0.26, 0.02), '#fff4dc', 0.2, 2.74, 0.45, [0, 0.4, -0.15]);
};
const hare = (p) => {
  p.add(matte(), sp(0.5, 14, 10), '#b98c5c', 0, 0.75, 0, 0, [0.9, 1.4, 0.8]); p.add(matte(), sp(0.4, 14, 10), '#c69a68', 0, 1.7, 0.05); p.add(matte(), sp(0.2, 10, 8), '#e8d0a8', 0, 1.58, 0.36, 0, [1.2, 0.8, 1]); p.add(gloss(), sp(0.06, 6, 4), INK, 0, 1.66, 0.56);
  for (const s of [-1, 1]) { p.add(gloss(), sp(0.085, 8, 6), '#fff4dc', s * 0.19, 1.82, 0.34); p.add(matte(), sp(0.04, 6, 4), INK, s * 0.19, 1.82, 0.42); p.add(matte(), sp(0.14, 10, 8), '#b98c5c', s * (s > 0 ? 0.35 : 0.2), s > 0 ? 2.2 : 2.42, -0.05, [0, 0, -s * (s > 0 ? 0.9 : 0.2)], [0.75, 3, 0.5]); p.add(matte(), tube([[s * 0.4, 1.1, 0], [s * 0.6, 0.85, 0.4], [s * 0.3, 1.0, 0.65]], 0.09, 8, 6), '#b98c5c'); }
  for (let k = 0; k < 14; k++) p.add(matte(), cy(0.012, 0.012, 0.5, 3), '#e8c85a', Math.sin(k * 2.4) * 0.28, 2.1, Math.cos(k * 2.4) * 0.25, [Math.cos(k * 2.4) * 0.8, 0, -Math.sin(k * 2.4) * 0.8]);
};
const dodo = (p) => {
  p.add(matte(), sp(0.8, 16, 12), '#8c7a9a', 0, 1.2, 0, 0, [1, 0.95, 1.2]); p.add(matte(), tube([[0, 1.5, 0.5], [0, 2.0, 0.85], [0, 2.5, 0.75]], 0.24, 10, 8), '#9c8aaa'); p.add(matte(), sp(0.36, 12, 10), '#9c8aaa', 0, 2.6, 0.75);
  p.add(gloss(), tube([[0, 2.6, 1.0], [0, 2.55, 1.45], [0, 2.25, 1.55]], 0.14, 10, 8), '#e8b84a'); for (const s of [-1, 1]) { p.add(gloss(), sp(0.06, 6, 4), INK, s * 0.27, 2.7, 0.95); p.add(gloss(), cy(0.07, 0.07, 0.6, 6), '#e8a83a', s * 0.3, 0.32, 0); p.add(matte(), sp(0.4, 10, 8), '#776588', s * 0.72, 1.3, -0.1, 0, [0.35, 0.8, 1.1]); }
  for (let k = 0; k < 4; k++) p.add(matte(), sp(0.2, 8, 6), '#efe6f0', (k - 1.5) * 0.12, 1.55 + (k % 2) * 0.2, -0.95, 0, [0.6, 1.4, 0.7]);
  p.add(gold(), cy(0.035, 0.035, 1.7, 6), '#8a5a28', 1.0, 0.85, 0.5);
};
// 芋虫。胴は節を連ね、水ぎせるを構える
const caterpillar = (p) => {
  const path = [[-1.3, 0.2, -0.4], [-0.85, 0.3, -0.45], [-0.4, 0.3, -0.2], [0, 0.35, 0], [0.15, 0.75, 0.1], [0.2, 1.2, 0.2], [0.25, 1.65, 0.3]];
  path.forEach(([x, y, z], i) => { p.add(gloss(), sp(0.34 + (i === 6 ? 0.06 : 0), 14, 10), i % 2 ? '#3f9aa8' : '#57b4b4', x, y, z); if (i < 6) for (const s of [-1, 1]) p.add(matte(), sp(0.09, 6, 4), '#2c5a6a', x + s * 0.08, y - 0.26, z + s * 0.24); });
  for (const s of [-1, 1]) { p.add(matte(), tr(0.11, 0.022, 5, 14), INK, 0.25 + s * 0.14, 1.74, 0.66); p.add(matte(), sp(0.04, 6, 4), INK, 0.25 + s * 0.14, 1.74, 0.64); p.add(matte(), tube([[0.25 + s * 0.15, 1.95, 0.3], [0.25 + s * 0.35, 2.3, 0.35]], 0.025, 4, 4), INK); p.add(gloss(), sp(0.07, 6, 4), '#e2a83c', 0.25 + s * 0.35, 2.32, 0.35); }
  p.add(gold(), lathe([[0.01, 0], [0.38, 0.02], [0.3, 0.25], [0.42, 0.5], [0.16, 0.75], [0.1, 1.15], [0.2, 1.25], [0.01, 1.25]]), '#c8782c', 1.35, 0, 0.3);
  p.add(matte(), tube([[1.35, 0.7, 0.55], [1.2, 0.2, 1.0], [0.7, 0.55, 0.9], [0.55, 1.3, 0.75], [0.3, 1.52, 0.66]], 0.045, 30, 5), '#8c2f4a');
};
const royal = (p, robe, crown, female) => {
  p.add(matte(), lathe([[0.01, 0], [female ? 1.25 : 0.8, 0], [female ? 0.8 : 0.66, 0.8], [0.5, 1.7], [0.3, 2.1], [0.01, 2.1]]), robe);
  p.add(matte(), tr(female ? 1.2 : 0.78, 0.12, 6, 28), '#fbf4e8', 0, 0.1, 0, [1.57, 0, 0]); p.add(matte(), tr(0.45, 0.14, 6, 18), '#fbf4e8', 0, 1.95, 0, [1.57, 0, 0]);
  p.add(gloss(), flatHeart(0.3), '#fbe8c0', 0, 1.3, female ? 0.66 : 0.6, [-0.28, 0, 0]);
  p.add(matte(), sp(0.46, 14, 12), '#f4c8b0', 0, 2.5, 0); for (const s of [-1, 1]) { p.add(matte(), sp(0.05, 6, 4), INK, s * 0.16, 2.58, 0.43); p.add(matte(), bx(0.2, 0.04, 0.03), INK, s * 0.17, 2.72, 0.43, [0, 0, female ? s * 0.4 : -s * 0.15]); p.add(matte(), tube([[s * 0.45, 1.8, 0], [s * 0.95, female && s > 0 ? 2.2 : 1.4, 0.3], [s * (female && s > 0 ? 1.35 : 0.5), female && s > 0 ? 2.75 : 1.3, 0.75]], 0.13, 10, 6), robe); }
  if (female) { p.add(matte(), sp(0.12, 8, 6), '#c83048', 0, 2.34, 0.43, 0, [1.4, 1, 0.6]); for (const s of [-1, 1]) p.add(matte(), sp(0.28, 10, 8), INK, s * 0.4, 2.55, -0.12); } else for (let k = 0; k < 9; k++) p.add(matte(), sp(0.13, 8, 6), '#f2eee6', Math.cos(k * 0.39 + 0.1) * 0.34, 2.25, Math.sin(k * 0.39 + 0.1) * 0.34);
  p.add(gold(), cy(0.34, 0.3, 0.3, 14, true), crown, 0, 3.0); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; p.add(gold(), cn(0.08, 0.3, 6), crown, Math.cos(a) * 0.32, 3.27, Math.sin(a) * 0.32); p.add(gloss(), sp(0.05, 6, 4), '#d8304c', Math.cos(a) * 0.33, 3.02, Math.sin(a) * 0.33); }
};

// ---- 飛ぶ物。1 つずつまとめて、ゆっくり漂わせる ----
function drift(group, anim, make, x, y, z, { r = 0, bob = 0.25, spin = 0, sway = 0.08, sp: w = 0.6, ph = 0, glows = false } = {}) {
  const p = new Pile(), o = new THREE.Group(); make(p); if (glows) relit(p); p.pour(o, false); o.position.set(x, y, z); o.rotation.y = r; group.add(o);
  anim.push((t) => { o.position.y = y + Math.sin(t * w + ph) * bob; o.rotation.y = r + t * spin; o.rotation.z = Math.sin(t * w * 0.7 + ph) * sway; });
  return o;
}
function swarm(group, anim, geo, mat, list, move) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), O = new THREE.Object3D();
  list.forEach((c, i) => m.setColorAt(i, col(c))); group.add(m);
  const step = (t) => { for (let i = 0; i < list.length; i++) { O.scale.setScalar(1); move(O, t, i); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true; };
  // 画面の外では描かないように、漂う幅の分だけ広げた範囲を持たせる
  step(0); m.computeBoundingSphere(); m.boundingSphere.radius += 4; anim.push(step);
}
// トランプの絵札。表と裏で 1 枚の図にする
const cardTex = (i) => memo('card' + i, () => canvasTex(256, (g, n) => {
  const red = i % 2 === 0; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, n, n); g.strokeStyle = red ? '#c22a44' : '#2c2440'; g.fillStyle = g.strokeStyle; g.lineWidth = 12; g.strokeRect(14, 14, n - 28, n - 28);
  g.save(); g.translate(n / 2, n / 2); g.scale(1.5, 1);
  if (i === 0) { heart(g, 0, 4, 50); g.fill(); } else if (i === 2) { g.beginPath(); g.moveTo(0, -66); g.lineTo(40, 0); g.lineTo(0, 66); g.lineTo(-40, 0); g.fill(); }
  else if (i === 1) { g.scale(1, -1); heart(g, 0, 6, 46); g.fill(); g.scale(1, -1); g.fillRect(-7, 20, 14, 44); } else { for (const [x, y] of [[0, -30], [-26, 14], [26, 14]]) { g.beginPath(); g.arc(x, y, 25, 0, TAU); g.fill(); } g.fillRect(-7, 10, 14, 54); }
  g.restore(); g.font = 'bold 44px serif'; g.fillText(['A', 'K', 'Q', 'J'][i], 30, 62);
}));
// 裁判の札が渦を巻いて空へ舞い上がる。ゴールした瞬間に数も高さも広がる
const QUEEN = [-17.7, 30.4];
function flurry(group, anim, cx, cz) {
  const N = 300, geo = new THREE.PlaneGeometry(0.7, 1.05), O = new THREE.Object3D(), r = rng(52), P = Array.from({ length: N * 2 }, () => [r(), r() * TAU, r() * TAU, 0.6 + r() * 0.8]);
  const meshes = [0, 1].map((i) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: cardTex(i), emissive: col('#fff0d8', 0.1), side: THREE.DoubleSide, roughness: 0.6 }), N); m.frustumCulled = false; group.add(m); return m; });
  let burst = 0;
  anim.push((t, w) => {
    burst += ((w.done ? 1 : 0) - burst) * 0.12;
    const b = w.ball, many = 0.3 + burst * 0.7;
    // (x,y,z) の札が p の手前に重なるなら 0 に近づける
    const open = (x, y, z, px, py, pz, R) => { const vx = x - px, vy = y - py, vz = z - pz, d = (vx + vy * 0.98 + vz) / 1.72; return d > 0 ? clamp(Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - d * d)) - R) : 1; };
    for (let i = 0; i < N * 2; i++) {
      const [a, ph, c, s] = P[i], h = (a + t * 0.035 * s) % 1, R = mix(2 + h * 7, 2.5 + (c / TAU) * 11, burst) + s * 1.5, ang = ph + t * (0.55 - h * 0.3) + h * 7;
      const x = mix(cx, b.x, burst) + Math.cos(ang) * R, z = mix(cz, b.z, burst) + Math.sin(ang) * R, y = mix(19.5, 17, burst) + h * mix(10, 13, burst) + h * h * 4;
      O.position.set(x, y, z); O.rotation.set(t * s * 1.7 + c, ang + t * s, c + t * 0.8 * s);
      // 玉と女王の顔は隠さない。カメラのすぐ前の大写しも消す
      const near = 1 - clamp(((x - b.x + (y - b.y) * 0.98 + z - b.z) / 1.72 - mix(9, 10, burst)) / 4);
      const clear = near * open(x, y, z, b.x, b.y, b.z, 3) * open(x, y, z, QUEEN[0], 21.6, QUEEN[1], 2.6) * open(x, y, z, QUEEN[0], 19.4, QUEEN[1], 2.6);
      O.scale.setScalar(i < N * 2 * many ? clear * Math.min(1, h * 8, (1 - h) * 6) * (0.85 + s * 0.45) * (1 + burst * 0.25) : 0); O.updateMatrix(); meshes[i & 1].setMatrixAt(i >> 1, O.matrix);
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  });
}

// ---- 出だしに見える遠景。手前から畑、川と橋、屋敷、丘の重なり ----
const riverAt = (u) => -31 + Math.sin(u * 0.19) * 3.2 + Math.sin(u * 0.47) * 1.2; // u = x - z、戻り値は x + z
const MANOR = [-28, -17];
const scenic = (x, z) => Math.abs(x + z - riverAt(x - z)) < 4.5 || Math.hypot(x - MANOR[0], z - MANOR[1]) < 8;
function vista(p, r) {
  // 川。明るい縁を付けて、緑の中で道筋が読めるように
  const ribbon = (w, y, c) => {
    const at = [], n = 90;
    for (let i = 0; i < n; i++) { const q = (k) => { const u = -52 + k * 1.3, m = riverAt(u), e = w / 2; return [[(m - e + u) / 2, (m - e - u) / 2], [(m + e + u) / 2, (m + e - u) / 2]]; }, [a, b] = q(i), [c2, d] = q(i + 1); for (const v of [a, b, d, a, d, c2]) at.push(v[0], y, v[1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.computeVertexNormals();
    const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
    p.add(lit('matte', { roughness: 0.8 }), g, c);
  };
  ribbon(6.4, GROUND + 0.06, '#e8d8a0'); ribbon(4.6, GROUND + 0.12, '#3c86d8'); 
  for (let i = 0; i < 46; i++) { const u = -46 + r() * 100, m = riverAt(u) + (r() - 0.5) * 3; p.add(glow(), bx(1.1 + r(), 0.04, 0.14), '#d8f0ff', (m + u) / 2, GROUND + 0.17, (m - u) / 2, Math.PI / 4); }
  // 石の橋と小舟
  for (const u of [-10, 17]) { const m = riverAt(u), x = (m + u) / 2, z = (m - u) / 2; p.put((q) => { q.add(matte(), bx(8, 0.5, 2), '#d8c0a8', 0, 1.0); for (const s of [-1, 1]) { q.add(matte(), bx(8, 0.6, 0.25), '#b89880', 0, 1.55, s * 0.95); q.add(matte(), tr(1.5, 0.4, 6, 14, Math.PI), '#b89880', s * 1.9, 0, 0, 0, [1, 0.65, 2]); } }, x, GROUND, z, -Math.PI / 4); }
  for (const u of [3, -24, 30]) { const m = riverAt(u), x = (m + u) / 2, z = (m - u) / 2; p.add(gloss(), sp(0.7, 10, 8), '#a8483c', x, GROUND + 0.3, z, Math.PI / 4, [1.6, 0.5, 0.7]); p.add(matte(), cn(0.8, 1.6, 3), '#fff4e0', x, GROUND + 1.5, z, 0.4, [1, 1, 0.15]); }
  // 遠くの屋敷。赤い屋根と灯る窓
  const house = (q, w, h, d, wall, roof) => {
    q.add(matte(), bx(w, h, d), wall, 0, h / 2);
    const g = cy(0.02, 0.72, 1, 4); g.rotateY(Math.PI / 4); q.add(matte(), g, roof, 0, h + h * 0.28, 0, 0, [w * 1.05, h * 0.56, d * 1.1]);
    for (let y = 0.9; y < h - 0.4; y += 1.5) { for (let x = -w / 2 + 0.7; x < w / 2 - 0.4; x += 1.25) q.add(glow(), bx(0.45, 0.75, 0.08), '#ffd878', x, y, d / 2 + 0.02); for (let z = -d / 2 + 0.7; z < d / 2 - 0.4; z += 1.25) q.add(glow(), bx(0.08, 0.75, 0.45), '#ffd878', w / 2 + 0.02, y, z); }
  };
  p.put((q) => {
    house(q, 7, 4.6, 4.6, '#f4e0c4', '#b83c48');
    for (const x of [-5, 5]) q.put((s) => house(s, 2.8, 6.2, 2.8, '#f0d4b8', '#8c2f58'), x, 0, 0.6);
    for (const x of [-2.4, 2.4]) q.add(matte(), bx(0.6, 2, 0.6), '#a86050', x, 7, -0.6);
    for (let x = -9; x <= 9; x += 1.5) q.add(matte(), sp(0.75, 8, 6), '#2c6a40', x, 0.5, 5.4);
    q.add(matte(), bx(2, 0.08, 9), '#e8d0a0', 0, 0.08, 7);
  }, MANOR[0], GROUND, MANOR[1], Math.PI / 4, 1.1);
  // 川ぞいの村
  for (const [x, z, k] of [[-13, -30, 0], [-9, -33, 1], [-39, -3, 2], [-42, -8, 0], [-19, -27, 2]]) p.put((q) => house(q, 2.6, 2.2, 2.2, ['#fff0d8', '#e8c8d0', '#d8e0f0'][k], ['#c8603c', '#5a5aa8', '#b83c48'][k]), x, GROUND, z, Math.PI / 4 + k * 0.2);
  // 丘。遠いほど青く、重ねて奥行きを出す
  const hill = (x, z, R, H, c) => p.add(matte(), sp(1, 20, 12), c, x, GROUND - H * 0.15, z, Math.PI / 4, [R * 1.5, H, R]);
  for (const [x, z, R, H] of [[-40, -16, 6, 5], [-17, -38, 6, 5.5], [-35, -27, 5, 4]]) { hill(x, z, R, H, '#4c9460'); for (let i = 0; i < 9; i++) p.add(matte(), cn(0.6, 2, 7), '#2c5c48', x + Math.cos(i * 2.4) * R * 0.55, GROUND + H * 0.72, z + Math.sin(i * 2.4) * R * 0.55); }
  for (const [x, z, R, H] of [[-50, -20, 8, 9], [-42, -32, 9, 7], [-28, -42, 8, 10], [-58, -6, 9, 8], [-10, -46, 9, 8]]) hill(x, z, R, H, '#4a7090');
  for (const [x, z, R, H] of [[-56, -30, 10, 13], [-44, -44, 11, 11], [-62, -16, 10, 12], [-30, -54, 11, 13], [-66, 4, 10, 10], [4, -52, 10, 10]]) hill(x, z, R, H, '#655c98');
}

// ---- 地面。場所ごとに畑の色を変えた、継ぎはぎの国 ----
function country(group, anim) {
  const r = rng(1865), size = 2.6, pos = [], color = [], uv = [], base = new Pile(), q = new THREE.Color();
  D = 0.5;
  const region = (x, z) => (x > 6 && z < 16 ? 'pool' : x + z < -24 && z < 0 ? 'dawn' : x < -5 && z < 17 ? 'wood' : z < 6 ? 'dawn' : x > -5 && z < 34 ? 'tea' : z < 25.5 ? 'rose' : 'court');
  const FIELD = { pool: ['#2f4f88', '#27447a'], dawn: ['#98bc48', '#d8c060'], tea: ['#d8a840', '#c08830'], wood: ['#4a3a72', '#3c2e62'], rose: ['#3f7a48', '#2f6038'], court: ['#7c9474', '#d8ccb8'] };
  for (let i = -24; i < 18; i++) for (let j = -18; j < 24; j++) {
    const x = i * size, z = j * size, at = region(x + 1, z + 1), c = FIELD[at][(i + j) & 1];
    q.set(c).multiplyScalar(0.9 + r() * 0.2);
    for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(x + a * size, GROUND, z + b * size); color.push(q.r, q.g, q.b); uv.push((i + a) * 0.5, (j + b) * 0.5); }
    if (at === 'pool') continue;
    // 畑の境の生垣と、場所ごとの植え込み
    if (at !== 'court') { if ((i + j * 3) % 4 === 0) for (let k = 0; k < 4; k++) base.add(matte(), sp(0.42, 6, 5), at === 'wood' ? '#2e2450' : '#355c34', x + k * 0.65, GROUND + 0.25, z); }
    const roll = r(), px = x + 0.5 + r() * 1.6, pz = z + 0.5 + r() * 1.6;
    if (at === 'dawn' && (scenic(px, pz) || x < -48 || z < -34)) continue;
    if (at === 'wood') { if (roll < 0.42) base.put((p) => mushroom(p, 0.8 + r() * 2.6, 0.6 + r() * 0.9, ['#8c5ac0', '#5a78c8', '#c05a9a'][r() * 3 | 0]), px, GROUND, pz); }
    else if (at === 'court') { if (roll < 0.14) base.put((p) => cardman(p, r() < 0.5 ? '#c22a44' : '#2c2440', roll < 0.07 ? 'club' : 'heart'), px, GROUND, pz, r() * 1.2, 0.8); else if (roll < 0.3) base.put((p) => bush(p, r, '#2f6e44', '#d8304c'), px, GROUND, pz, 0, 0.8); }
    else if (roll < 0.2) base.put((p) => tree(p, r, at === 'tea' ? '#c87a38' : at === 'rose' ? '#2f7444' : '#5c9440', at === 'rose' ? (r() < 0.5 ? '#d8304c' : '#fff6ee') : null), px, GROUND, pz, r() * 6, 0.6 + r() * 0.35);
    else if (roll < 0.34) base.put((p) => bush(p, r, at === 'tea' ? '#8c7030' : '#47783a'), px, GROUND, pz, 0, 0.7);
    else if (roll < 0.5) for (let k = 0; k < 4; k++) base.put((p) => daisy(p), px + r() - 0.5, GROUND, pz + r() - 0.5, 0, 1.4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const land = new THREE.Mesh(g, clearAir('land', { roughness: 0.9, map: TEX.turf() })); land.receiveShadow = true; group.add(land);
  vista(base, r);
  forestFloor(base);
  teaGround(base);
  const air = new Map([[matte(), clearAir('matte', { roughness: 0.8 })], [gloss(), clearAir('gloss', { roughness: 0.25, clearcoat: 1 })]]);
  base.m = [...base.m].reduce((to, [m, l]) => { const k = air.get(m) || (m.customProgramCacheKey() === 'alicelit' ? air.get(matte()) : m); return to.set(k, [...(to.get(k) || []), ...l]); }, new Map());
  base.pour(group, false);
  // 涙の池。波紋が流れる
  const wave = canvasTex(256, (c, n) => {
    c.fillStyle = '#3f74c0'; c.fillRect(0, 0, n, n); const k = rng(7);
    for (let i = 0; i < 130; i++) { const x = k() * n, y = k() * n, w = 8 + k() * 22; c.strokeStyle = k() < 0.7 ? 'rgba(20,30,70,.55)' : 'rgba(220,240,255,.8)'; c.lineWidth = 1.5 + k() * 1.5; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 6, x + w, y); c.stroke(); }
  });
  wave.repeat.set(10, 12);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(52, 66).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: wave, roughness: 0.15, metalness: 0.2, emissive: col('#1c3c80', 0.35) }));
  water.position.set(33, GROUND + 0.12, -18); water.receiveShadow = true; group.add(water);
  anim.push((t) => { wave.offset.set(t * 0.012, Math.sin(t * 0.4) * 0.02); });
  const shore = new Pile();
  for (let i = 0; i < 60; i++) { const a = i / 60, onX = i < 32, x = onX ? 7 + a * 60 : 7, z = onX ? 15 : 15 - (i - 32) * 1.1; shore.add(matte(), sp(0.5 + r() * 0.4, 8, 6), i % 3 ? '#9a90a8' : '#6c6484', x + r() - 0.5, GROUND + 0.1, z + r() - 0.5, r(), [1, 0.6, 1]); }
  for (let i = 0; i < 70; i++) { const x = 9 + r() * 22, z = -9 + r() * 23; if (r() < 0.5) { shore.add(gloss(), cy(0.55, 0.55, 0.05, 12), '#4a8a58', x, GROUND + 0.18, z, r() * 6, 0.5 + r()); if (r() < 0.3) rose(shore, '#f0c8e0', x, GROUND + 0.35, z, 1.6); } else shore.add(gloss(), sp(0.16, 8, 6), '#cfe8ff', x, GROUND + 0.14, z, 0, [1, 0.35, 1]); }
  for (let i = 0; i < 70; i++) { const x = 8 + r() * 38, z = -46 + r() * 36; if (i % 3) { shore.add(gloss(), cy(0.7, 0.7, 0.06, 12), i % 2 ? '#4a8a58' : '#5aa060', x, GROUND + 0.18, z, r() * 6, 0.6 + r()); if (i % 5 === 1) rose(shore, '#f0c8e0', x, GROUND + 0.4, z, 2); } else shore.add(glow(), sp(0.12, 7, 5), '#ffd890', x, GROUND + 0.3 + r() * 0.5, z); }
  for (let i = 0; i < 9; i++) { const x = 12 + r() * 30, z = -40 + r() * 28, R = 1 + r() * 1.6; shore.add(matte(), cy(R * 0.9, R * 1.1, 0.5, 12), '#6c6484', x, GROUND + 0.3, z); shore.add(matte(), cy(R * 0.8, R * 0.85, 0.2, 12), '#5c9440', x, GROUND + 0.6, z); shore.put((p) => (i % 2 ? tree(p, r, '#c87a38') : mushroom(p, 1.6, 0.9, '#c05a9a')), x, GROUND + 0.6, z, i, 0.9); }
  shore.pour(group, false);
  D = 0.72;
}

// ---- 場所ごとの飾り ----
// お茶会の庭の地面。敷き物、角砂糖、焼き菓子、大きな匙、花の溜まり
function teaGround(p) {
  const r = rng(58), y = GROUND, X = () => -4.5 + r() * 23, Z = () => 13.5 + r() * 19;
  for (let i = 0; i < 16; i++) {
    const x = X(), z = Z(), R = 1 + r() * 1.1, c = ['#c8405c', '#3f8c84', '#7a4c98'][i % 3];
    p.add(matte(), cy(R * 1.12, R * 1.12, 0.05, 16), '#fbeede', x, y + 0.06 + i * 0.002, z); p.add(matte(), cy(R * 0.86, R * 0.86, 0.06, 16), c, x, y + 0.08 + i * 0.002, z);
    for (let k = 0; k < 10; k++) p.add(matte(), cy(R * 0.13, R * 0.13, 0.05, 8), '#fbeede', x + Math.cos(k * TAU / 10) * R * 1.12, y + 0.06 + i * 0.002, z + Math.sin(k * TAU / 10) * R * 1.12);
    if (i % 2) p.put((q) => teapot(q, ['#f0b838', '#f08aa0', '#7ab8a8'][i % 3]), x, y + 0.1, z, r() * 6, 0.85);
    else for (let k = 0; k < 3; k++) p.put((q) => teacup(q, ['#f08aa0', '#f4c848', '#5a78c8'][k]), x + Math.cos(k * 2.1) * R * 0.45, y + 0.1, z + Math.sin(k * 2.1) * R * 0.45, k * 2, 0.6);
  }
  for (let i = 0; i < 26; i++) { const x = X(), z = Z(); for (let k = 0; k < 3; k++) p.add(gloss(), bx(0.34, 0.34, 0.34), '#fffaf4', x + (k % 2) * 0.36, y + 0.17 + (k === 2 ? 0.34 : 0), z + (k === 2 ? 0.1 : 0), r()); }
  for (let i = 0; i < 26; i++) { const x = X(), z = Z(), c = ['#ff9ab0', '#a8e0c0', '#ffe070', '#c8a0f0'][i % 4]; for (const h of [0.14, 0.4]) p.add(gloss(), cy(0.34, 0.34, 0.18, 12), c, x, y + h, z); p.add(matte(), cy(0.3, 0.3, 0.1, 12), '#fff4e4', x, y + 0.27, z); }
  for (let i = 0; i < 6; i++) { const x = X(), z = Z(), a = r() * 6; p.add(gold(), bx(2.4, 0.08, 0.16), '#e8e0e8', x, y + 0.14, z, a); p.add(gold(), sp(0.42, 10, 8), '#e8e0e8', x + Math.cos(a) * 1.5, y + 0.16, z - Math.sin(a) * 1.5, a, [1.2, 0.3, 0.85]); }
  for (let i = 0; i < 220; i++) p.add(matte(), sp(0.1, 6, 4), ['#fff8f0', '#ff8ab0', '#fff0a0'][i % 3], X(), y + 0.1, Z(), 0, [1.3, 0.5, 1.3]);
}
// きのこの森の地面。苔の斑、蛇行する石の小道、しだ、小さなきのこの輪、光る胞子の溜まり
function forestFloor(p) {
  const r = rng(77), y = GROUND, X = () => -34 + r() * 28.5, Z = () => -16 + r() * 32;
  const disc = (c, x, z, R, h = 0.04, mat = matte()) => p.add(mat, cy(R, R, h, 13), c, x, y + h / 2, z, r() * 6, [1, 1, 0.55 + r() * 0.45]);
  for (let i = 0; i < 110; i++) disc(['#2f5a68', '#5a3c84', '#2c4a5c', '#6a4a8a', '#3a6a5a'][i % 5], X(), Z(), 0.7 + r() * 1.7, 0.03 + i * 0.0006);
  // 小道は 2 本。石を不揃いに並べる
  for (const [x0, z0, dx, dz, ph] of [[-6, 14, -0.95, -0.7, 0], [-7, -2, -0.9, 0.45, 2]]) for (let i = 0; i < 34; i++) {
    const t = i * 0.85, w = Math.sin(t * 0.33 + ph) * 2.4, x = x0 + dx * t + w * 0.4, z = z0 + dz * t + w;
    if (x > -5.5 || x < -36) continue;
    for (const s of [-0.45, 0.4]) disc(['#d8c8e8', '#b8a8d0', '#e8d8d0'][(i + (s > 0)) % 3], x + s * 0.5 + r() * 0.2, z - s * 0.6 + r() * 0.2, 0.34 + r() * 0.2, 0.12, gloss());
  }
  for (let i = 0; i < 90; i++) { const x = X(), z = Z(), c = i % 3 ? '#3f9a80' : '#6a70c0'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; p.add(matte(), cn(0.13, 1.1 + (k % 2) * 0.4, 4), c, x + Math.cos(a) * 0.36, y + 0.4, z + Math.sin(a) * 0.36, [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8], [1, 1, 0.3]); } }
  for (let i = 0; i < 9; i++) { const x = X(), z = Z(), n = 9, R = 0.8 + r() * 0.5; disc('#8ae0d8', x, z, R * 0.6, 0.11, glow()); for (let k = 0; k < n; k++) { const a = k * TAU / n, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; p.add(matte(), cy(0.05, 0.07, 0.34, 6), '#f0e4d0', px, y + 0.17, pz); p.add(gloss(), sp(0.19, 10, 6), i % 2 ? '#f4f0ff' : '#ff9ac8', px, y + 0.34, pz, 0, [1, 0.6, 1]); } }
  for (let i = 0; i < 160; i++) p.add(glow(), sp(0.07 + r() * 0.07, 7, 5), i % 3 ? '#a8f0ff' : '#ffc0f0', X(), y + 0.15 + r() * 0.5, Z());
}
// 1. うさぎ穴の入口。若草と、白うさぎ
function entrance(p, group, anim, r) {
  p.put(rabbit, 9.2, 26, -1.2, 0.5, 1.15);
  p.add(matte(), cy(1.5, 1.7, 0.9, 18), '#8a6a44', 9.2, 25.5, -1.3); p.add(matte(), cy(1.55, 1.55, 0.14, 18), '#7fae3c', 9.2, 25.98, -1.3);
  for (const [x, z, s] of [[-2.6, 0.6, 1.3], [-2.4, 4.2, 1.1], [1.2, -2.6, 1.5], [5.4, -2.8, 1.0], [13.6, -2.6, 1.35]]) {
    p.add(matte(), cy(1.3 * s, 0.4 * s, 3.4, 10), '#7a5636', x, 24.1, z); p.add(matte(), cy(1.45 * s, 1.35 * s, 0.3, 14), '#8fbc48', x, 25.7, z);
    p.put((q) => tree(q, r, s > 1.2 ? '#6aa844' : '#8ac050'), x, 25.8, z, r() * 6, s * 0.85);
    for (let k = 0; k < 6; k++) { const a = k * 1.1, u = x + Math.cos(a) * s, v = z + Math.sin(a) * s; p.add(matte(), tube([[u, 25.6, v], [u + 0.2, 23.6, v - 0.1], [x + Math.cos(a) * 0.5, 21 - r() * 3, z + Math.sin(a) * 0.5]], 0.06, 8, 4), '#6a4a30'); }
  }
  for (let i = 0; i < 44; i++) { const x = r() * 17, z = -0.25 - r() * 0.5; p.put((q) => daisy(q, i % 5 ? '#fffaf0' : '#ffb8c8'), x, 25.7, z, r() * 6, 0.8 + r() * 0.5); }
  for (let x = 0; x < 16.6; x += 0.7) p.add(matte(), sp(0.34, 8, 6), x % 1.4 < 0.7 ? '#4c8438' : '#5e9a40', x, 25.72, -0.55);
  const s = sign('うさぎの穴\nはこちら', 1.7, 0.9); s.position.set(13.3, 27.2, -0.7); s.rotation.y = 0.45; group.add(s); p.add(matte(), cy(0.07, 0.09, 1.6, 6), '#7a5636', 13.3, 26.4, -0.75);
  // 巣穴の口
  p.add(matte(), tr(1.25, 0.34, 8, 24, Math.PI), '#6a4a30', 16.3, 25.9, -0.75); p.add(matte(), cy(1.1, 1.1, 0.1, 20), '#140c14', 16.3, 25.9, -0.98, [1.57, 0, 0]);
  for (let i = 0; i < 3; i++) drift(group, anim, (q) => { for (const s of [-1, 1]) q.add(gloss(), sp(0.22, 8, 6), ['#f8c030', '#ff8aa8', '#fff6e0'][i], s * 0.2, 0, 0, [0, 0, s * 0.4], [1, 0.12, 0.7]); q.add(matte(), sp(0.05, 6, 4), INK, 0, 0, 0, 0, [1, 1, 3.4]); }, 3 + i * 4.6, 27.6, 0.2, { bob: 0.5, sp: 3 + i, sway: 0.7, spin: 0.6 + i * 0.2 });
}
// 2. 落ちていく穴。灯りのともる本棚と、浮かぶ家具
function burrow(p, group, anim, r) {
  const HUES = ['#8c2f4a', '#2f5a7a', '#3f6e44', '#a8742c', '#5a3a72', '#d8c49a'];
  const wall = (x, z, turn, w) => {
    const q = new Pile();
    q.add(inked('shelf'), bx(w, 13.6, 0.4), '#6e4430', 0, 6.8, -0.45);
    for (let y = 0.4, k = 0; y < 13; y += 1.5, k++) {
      q.add(gloss(), bx(w, 0.14, 0.75), '#8a5a34', 0, y, 0.05); q.add(gold(), bx(w, 0.05, 0.04), '#c89040', 0, y, 0.44);
      let u = -w / 2 + 0.2;
      while (u < w / 2 - 0.3) {
        const what = r(), room = w / 2 - 0.2 - u;
        if (what < 0.55) { const n = Math.min(room, 0.8 + r() * 1.4); q.put((s) => books(s, r, n, HUES), u + n / 2, y + 0.07, 0); u += n + 0.12; }
        else if (what < 0.72) { q.put((s) => jar(s, ['#e8902c', '#c84860', '#8ac0b0'][r() * 3 | 0]), u + 0.3, y + 0.07, 0.05); u += 0.68; }
        else if (what < 0.82) { q.put((s) => dial(s, 0.36), u + 0.42, y + 0.5, 0); u += 0.95; }
        else if (what < 0.92) { q.put((s) => teacup(s, '#e8c8d0'), u + 0.45, y + 0.07, 0, 0, 0.62); u += 0.95; }
        else { flame(q, u + 0.3, y + 0.62, 0.15, 1.1); q.add(matte(), cy(0.06, 0.06, 0.36, 8), '#f8ecd0', u + 0.3, y + 0.22, 0.15); u += 0.62; }
      }
    }
    for (const u of [-w / 2, 0, w / 2]) { q.add(gloss(), cy(0.17, 0.17, 13.6, 10), '#8a5a34', u, 6.8, 0.42); for (const y of [3.4, 7.9, 12.4]) flame(q, u, y, 0.85, 1.3); }
    p.put((s) => { for (const [m, l] of q.m) for (const g of l) s.push(m, g); }, x, 12.4, z, turn);
  };
  wall(12.55, 5.7, Math.PI / 2, 7.4); wall(16.6, 1.6, 0, 7.6);
  for (let i = 0; i < 26; i++) { const up = i % 2, x = up ? 13 + r() * 7.6 : 12.7, z = up ? 1.7 : 2.4 + r() * 6.6; p.add(matte(), sp(0.34 + r() * 0.3, 8, 6), i % 3 ? '#5e8a38' : '#7a5636', x, 26 - r() * 0.3, z); p.add(matte(), tube([[x, 26, z + 0.2], [x + 0.2, 25, z + 0.3], [x - 0.1, 24 - r() * 1.6, z + 0.35]], 0.045, 8, 4), '#4c7030'); }
  const s = sign('オレンジ\nママレード', 1.2, 0.8, '#fbe8b8', '#8a3a10'); s.position.set(12.9, 20.5, 7.4); s.rotation.y = Math.PI / 2; group.add(s);
  const m = sign('緯度と経度\nの地図', 1.8, 1.3, '#e8d4a4', '#4a3020'); m.position.set(17.8, 17.9, 2.15); group.add(m);
  const FLY = [(q) => dial(q, 0.75), (q) => q.put((s) => chair(s, '#8c3a50', '#e2a83c'), 0, -1.2, 0, 0, 0.8), (q) => { teapot(q, '#d8607c'); }, (q) => books(q, r, 0.9, HUES), (q) => q.put((s) => teacup(s, '#f0d060'), 0, 0, 0, 0, 0.9), (q) => { q.add(gold(), tube([[0, -0.5, 0], [0, 0.35, 0]], 0.07), '#e2a83c'); q.add(gold(), tr(0.24, 0.07, 6, 16), '#e2a83c', 0, 0.55, 0); q.add(gold(), bx(0.3, 0.09, 0.09), '#e2a83c', 0.15, -0.4, 0); }, (q) => dial(q, 0.55), (q) => { q.add(matte(), bx(0.9, 1.1, 0.1), '#8a5a34'); q.add(matte(), bx(0.7, 0.9, 0.12), '#f4e4c4'); q.add(gloss(), flatHeart(0.22), '#c22a44', 0, 0, 0.05); }];
  // 琥珀色のランプと、そのまわりのにじみ
  const lamp = (x, y, z, turn, s = 1) => {
    p.add(glow(), sp(0.34 * s, 10, 8), '#ffc050', x, y, z, 0, [1, 1.25, 1]); p.add(gold(), cn(0.36 * s, 0.26 * s, 10), '#e2a83c', x, y + 0.46 * s, z); p.add(gold(), cy(0.16 * s, 0.1 * s, 0.16 * s, 8), '#e2a83c', x, y - 0.46 * s, z); p.add(gold(), cy(0.02, 0.02, 0.6, 4), '#c89040', x, y + 0.85 * s, z);
    const n = turn ? [0.12, 0] : [0, 0.12];
    p.add(halo(), new THREE.PlaneGeometry(3.6 * s, 3.6 * s), '#a05c18', x - (turn ? 0.25 : 0) + n[0], y, z - (turn ? 0 : 0.25) + n[1], turn);
  };
  for (const [y, z] of [[14.9, 3.2], [14.6, 7.4], [17.6, 5.3], [20.6, 8.2]]) lamp(13.55, y, z, Math.PI / 2);
  for (const [x, y] of [[14.6, 15.4], [18.6, 15.6], [16.6, 18.4], [20.2, 17.4]]) lamp(x, y, 2.45, 0);
  // 広間の床に落ちる灯り
  for (const [x, z, R] of [[15.2, 4.2, 4.2], [18.4, 3.6, 3.6], [14.6, 7.2, 3.6]]) p.add(halo(), new THREE.PlaneGeometry(R, R), '#5a3408', x, 13.03, z, [-Math.PI / 2, 0, 0]);
  FLY.forEach((make, i) => { const a = i * 2.4, R = 2.3 + (i % 3) * 0.5; drift(group, anim, make, clamp(16.4 + Math.cos(a) * R, 13.4, 19), 15.2 + i * 1.25, clamp(5.6 + Math.sin(a) * R, 3, 8.8), { r: a, spin: (i % 2 ? 0.4 : -0.3), bob: 0.4, sway: 0.3, ph: i, glows: true }); });
}
// 3. 扉の広間。大小の扉と、涙の池の住人
function hall(p, group, anim, r) {
  const door = (x, z, turn, w, h, c) => p.put((q) => {
    q.add(gold(), bx(w + 0.24, h + 0.12, 0.14), '#c89040', 0, h / 2 + 0.04, -0.05); q.add(gloss(), bx(w, h, 0.16), c, 0, h / 2, 0);
    for (const y of [h * 0.28, h * 0.72]) q.add(matte(), bx(w * 0.68, h * 0.3, 0.19), col(c, 0.72), 0, y, 0);
    q.add(gold(), sp(Math.min(0.1, w * 0.09), 8, 6), '#e2a83c', w * 0.3, h * 0.5, 0.14);
    q.add(gold(), tr(w / 2 + 0.06, 0.07, 6, 20, Math.PI), '#c89040', 0, h, 0); flame(q, 0, h + w / 2 + 0.45, 0.1);
  }, x, 13, z, turn);
  [[14.0, 1.2, 1.9, '#2f5a8a'], [16.1, 0.8, 1.2, '#8c3a58'], [17.7, 1.4, 2.4, '#3f6e64'], [19.5, 0.7, 0.9, '#a8742c']].forEach(([x, w, h, c]) => door(x, 1.55, 0, w, h, c));
  [[3.4, 1.3, 2.2, '#5a3a72'], [5.4, 0.8, 1.3, '#2f5a8a'], [7.6, 1.5, 2.6, '#8c3a58']].forEach(([z, w, h, c]) => door(12.55, z, Math.PI / 2, w, h, c));
  // ガラスの小卓と、金の鍵と小瓶
  p.add(gloss(), cy(0.75, 0.75, 0.08, 20), '#bfe4f0', 20.9, 13.2, 3.4); p.add(gold(), cy(0.07, 0.12, 4, 8), '#c89040', 20.9, 11.2, 3.4);
  p.put((q) => jar(q, '#7a4ab0'), 20.75, 13.24, 3.5, 0, 1.25); p.add(gold(), tr(0.13, 0.04, 5, 12), '#f0c050', 21.2, 13.3, 3.1, [1.57, 0, 0]); p.add(gold(), bx(0.42, 0.06, 0.07), '#f0c050', 21.45, 13.28, 3.1);
  const s = sign('わたしを\nお飲み', 0.95, 0.6); s.position.set(20.8, 14.45, 3.5); s.rotation.y = 0.75; group.add(s);
  // 池の小島と住人。床より低く置いて、道を隠さない
  for (const [x, z, R, h] of [[24.5, 3, 1.8, 5.6], [22, 9.8, 1.4, 4.4], [26, -3, 1.3, 5]]) { p.add(matte(), cy(R, R * 0.55, h, 12), '#6c6484', x, GROUND + h / 2 - 0.1, z); p.add(matte(), cy(R * 1.06, R, 0.3, 14), '#6a9a54', x, GROUND + h, z); for (let i = 0; i < 9; i++) p.put((q) => daisy(q, '#cfe8ff'), x + Math.cos(i * 2.4) * R * 0.8, GROUND + h + 0.1, z + Math.sin(i * 2.4) * R * 0.8); }
  p.put(dodo, 24.5, 10.8, 3, -0.9, 1.1);
  drift(group, anim, (q) => { q.add(matte(), sp(0.5, 12, 10), '#8a6a58', 0, 0, 0, 0, [1.4, 0.8, 1]); q.add(matte(), sp(0.32, 10, 8), '#96766a', 0.75, 0.25, 0); q.add(gloss(), sp(0.07, 6, 4), INK, 1.0, 0.38, 0.18); for (const s of [-1, 1]) q.add(matte(), sp(0.16, 8, 6), '#e0a0a0', 0.65, 0.58, s * 0.2, 0, [0.4, 1, 1]); q.add(matte(), tube([[-0.6, 0, 0], [-1.2, -0.1, 0.3], [-1.8, 0, -0.1]], 0.05), '#e0a0a0'); }, 19.5, GROUND + 0.45, 9, { r: 2.4, bob: 0.08, sp: 1.6 });
  drift(group, anim, (q) => { q.put((s) => teacup(s, '#7ab0e0'), 0, -0.3, 0, 0, 1.7); q.add(matte(), cy(0.04, 0.04, 1.7, 5), '#8a5a34', 0, 1.3); q.add(matte(), bx(0.04, 0.8, 0.8), '#fff4dc', 0, 1.6, 0.4); }, 28, GROUND + 0.4, 7, { bob: 0.12, spin: 0.15, sp: 1.2 });
  drift(group, anim, (q) => { q.add(matte(), bx(1.6, 0.2, 1.1), '#f4e4c4'); q.add(matte(), bx(0.9, 0.04, 0.6), '#c22a44', 0, 0.13); }, 16, GROUND + 0.3, 11, { r: 0.5, bob: 0.06, sp: 2 });
  swarm(group, anim, mergeGeometries([tidy(sp(0.13, 8, 6).scale(1, 1.5, 1)), tidy(cn(0.11, 0.24, 8).translate(0, 0.24, 0))]), new THREE.MeshBasicMaterial({ fog: false }), Array(6).fill('#bfe8ff'), (o, t, i) => o.position.set(21 + (i * 2.9) % 9, 9 + (i % 3) * 2.2 + Math.sin(t * (0.8 + i * 0.13) + i * 2) * 1.4, -1 + (i * 3.7) % 13));
}
// 4. 終わらないお茶会。黄の灯りと桃色
function teaparty(p, group, anim, r) {
  // 奥の席は卓より一段低い台に置く
  p.add(inked('drape'), bx(10.6, 0.5, 2.5), '#e88aa0', 9.6, 11.3, 10.55); p.add(gold(), bx(10.7, 0.08, 2.6), '#e2a83c', 9.6, 11.58, 10.55);
  for (const x of [4.9, 7.0, 9.1, 11.2, 13.3]) p.put((q) => chair(q, x % 4 < 2 ? '#8c3a58' : '#3f6e64', '#f0c050'), x, 11.6, 10.1, 0, 0.85);
  p.put(hatter, 7.0, 12.55, 10.35, 0.35, 1.05); p.put(hare, 11.2, 12.5, 10.3, -0.1, 1.05);
  p.put((q) => teapot(q, '#f0b838'), 9.1, 12.6, 10.3, 0.4, 1.3);
  p.add(matte(), sp(0.26, 10, 8), '#c8945c', 9.1, 14.05, 10.3, 0, [1.2, 0.8, 1]); p.add(matte(), sp(0.17, 10, 8), '#d4a470', 9.35, 14.12, 10.42); for (const s of [-1, 1]) p.add(matte(), sp(0.07, 6, 4), '#e8b0a0', 9.36 + s * 0.12, 14.3, 10.42); p.add(matte(), bx(0.08, 0.015, 0.02), INK, 9.44, 14.15, 10.59);
  // 積み重なった茶碗の塔
  [[3.4, 10.4, 8], [14.2, 10.3, 5]].forEach(([x, z, n], k) => { for (let i = 0; i < n; i++) p.put((q) => teacup(q, ['#f08aa0', '#f4c848', '#7ab8a8', '#fff4e0'][(i + k) % 4]), x + Math.sin(i * 1.7) * 0.14, 11.6 + i * 0.52, z + Math.cos(i * 2.3) * 0.1, i * 2.1, 0.9); });
  p.add(matte(), cy(0.09, 0.13, 6, 8), '#5a3a2c', 2.6, 12.5, 10); p.put((q) => dial(q, 1.25), 2.6, 16.6, 10, 0.6);
  const s = sign('いつでも\nお茶の時間', 2.1, 1); s.position.set(11.9, 15.6, 9.4); s.rotation.y = 0.15; group.add(s); p.add(matte(), cy(0.06, 0.06, 4.4, 6), '#5a3a2c', 11.9, 13.4, 9.35);
  // 灯りの綱
  for (const [a, b] of [[[2.6, 17.4, 10], [8, 17.2, 9]], [[8, 17.2, 9], [14.6, 16.4, 9.4]]]) {
    const at = (k) => [mix(a[0], b[0], k), mix(a[1], b[1], k) - Math.sin(k * Math.PI) * 1.1, mix(a[2], b[2], k)];
    p.add(matte(), tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.025, 20, 4), '#3a2430');
    for (let i = 1; i < 9; i++) { const [x, y, z] = at(i / 9); p.add(glow(), sp(0.19, 8, 6), ['#ffd870', '#ff9ab0', '#fff0c0'][i % 3], x, y - 0.24, z, 0, [1, 1.25, 1]); p.add(gold(), cy(0.08, 0.1, 0.1, 8), '#c89040', x, y - 0.02, z); }
  }
  p.add(matte(), cy(0.09, 0.13, 6, 8), '#5a3a2c', 14.6, 13.4, 9.4);
  swarm(group, anim, sp(0.2, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), Array(5).fill('#fff8f0'), (o, t, i) => o.position.set(7 + i * 0.1 + (i % 2) * 2.1, 15 + i * 0.35 + Math.sin(t * (1.2 + i * 0.2) + i) * 0.35, 10.3));
}
// 5. 札の階段の奥は、赤いばらの生垣
function stairway(p, group, anim, r) {
  for (let x = -5.6; x <= 2.2; x += 1.15) { const top = 13.2 + clamp((3 - x) / 8.6, 0, 1) * 5.2; p.add(matte(), bx(1.3, top - GROUND, 0.9), '#24502e', x, (top + GROUND) / 2, 10.1); for (let i = 0; i < 16; i++) p.add(matte(), sp(0.26 + r() * 0.18, 7, 5), r() < 0.5 ? '#2f6e3c' : '#3c8048', x + r() * 1.1 - 0.55, top - r() * 3.6, 10.5 + r() * 0.2); for (let i = 0; i < 4; i++) rose(p, '#e0283c', x + r() - 0.5, top - r() * 3, 10.85, 1.3); }
  for (const [x, y] of [[-5.4, 19.4], [-2, 17.4], [1.6, 15.2]]) { p.add(matte(), cy(0.06, 0.06, 1.2, 6), '#3a2430', x, y - 0.5, 10.1); flame(p, x, y + 0.45, 10.1, 1.7); }
  // 札の塔
  for (const [x, z, n] of [[-1.6, 18.6, 3], [1.8, 17.8, 2]]) for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) {
    const u = x + (i - (n - j - 1) / 2) * 1.25, y = GROUND + j * 1.55;
    const c = ['#b8203c', '#3c3478', '#2f7a58'][(i + j) % 3];
    for (const s of [-1, 1]) { p.add(gloss(), bx(0.08, 1.65, 1.1), '#fff6e6', u + s * 0.3, y + 0.77, z, [0, 0, s * 0.37]); p.add(gloss(), bx(0.11, 1.42, 0.9), c, u + s * 0.3, y + 0.77, z, [0, 0, s * 0.37]); }
    if (i < n - j - 1) p.add(gloss(), bx(1.3, 0.08, 1.1), '#e0b8b8', u + 0.62, y + 1.55, z);
    p.add(gold(), flatHeart(0.26, 0.04), '#f0c050', u + 0.37, y + 0.82, z, [0, Math.PI / 2, 0]); p.add(gloss(), flatHeart(0.18, 0.02), '#c22a44', u + 0.36, y + 0.8, z + 0.56, [0, 0, 0.37]);
  }
}
// 6. きのこの森。青紫の中で光る胞子と、芋虫
function forest(p, group, anim, r) {
  const HUE = ['#8c4ab8', '#4a68c0', '#b04a94', '#6a4ac0'];
  [[-15.8, 9.2, 15.2, 2.4], [-18.4, 13.6, 16.6, 2.0], [-12.6, 7.6, 12.8, 2.0], [-17.2, 17.4, 14, 1.6], [-20.5, 8, 17.6, 3], [-7.8, 7.4, 11, 1.7], [-21, 17, 12, 2.2]].forEach(([x, z, h, R], i) => p.put((q) => mushroom(q, h, R, HUE[i % 4]), x, GROUND, z, i));
  // 芋虫の座るきのこは、床より少し高く
  p.put((q) => mushroom(q, 14.2, 2.1, '#c86aa8'), -9.6, GROUND, 8.6); p.put(caterpillar, -9.8, 20.3, 8.7, 0.25, 1.15);
  for (let i = 0; i < 20; i++) p.put((q) => mushroom(q, 0.35 + r() * 0.8, 0.22 + r() * 0.3, HUE[i % 4]), -14.45 - r() * 0.6 + (i % 2 ? r() * 7.6 : 0), 18.7, i % 2 ? 10.6 - r() * 0.4 : 11 + r() * 6);
  const SP = Array.from({ length: 26 }, () => [-19 + r() * 13, 17.5 + r() * 6, 6 + r() * 4.4, 0.5 + r()]);
  swarm(group, anim, sp(0.09, 6, 4), new THREE.MeshBasicMaterial({ fog: false }), SP.map((_, i) => (i % 3 ? '#b8f0ff' : '#ffc8f0')), (o, t, i) => { const [x, y, z, w] = SP[i]; o.position.set(x, y + Math.sin(t * w + i) * 0.6, z); });
  swarm(group, anim, tr(0.34, 0.08, 6, 18).rotateX(1.57), new THREE.MeshStandardMaterial({ roughness: 0.8 }), Array(4).fill('#e8e4f4'), (o, t, i) => { const k = (t * 0.16 + i / 4) % 1; o.position.set(-8.6 + k * 1.4, 22.4 + k * 3.4, 9.4); o.scale.setScalar((0.3 + k * 1.8) * Math.min(1, (1 - k) * 4)); });
  const s = sign('お食べ', 0.9, 0.5); s.position.set(-7.4, 20.5, 10.4); s.rotation.y = 0.5; group.add(s); p.add(matte(), cy(0.05, 0.05, 1.8, 5), '#5a3a2c', -7.4, 19.4, 10.35); p.put((q) => mushroom(q, 0.5, 0.4, '#e04858'), -7.4, 18.7, 10.6);
}
// 7. 女王の球技場。白ばらを赤に塗る庭師
function croquet(p, group, anim, r) {
  p.add(inked('brick'), bx(4.4, 13, 9), '#8c5a48', -17.4, 11.3, 21.2); p.add(matte(), bx(4.5, 0.25, 9.1), '#2f7a48', -17.4, 17.85, 21.2);
  // 門の手前と顔の前は空けて、奥と端にだけ植える
  for (const [x, z, red] of [[-18.8, 17.4, '#e0283c'], [-19.2, 20.4, '#fff8f0']]) p.put((q) => tree(q, r, '#2a6a3c', red), x, 17.9, z, z, 0.95);
  p.put((q) => tree(q, r, '#2a6a3c', '#fff8f0'), -19, 17.9, 19.8, 2, 0.8);
  p.put((q) => cardman(q, '#2c2440', 'club', { up: true }), -15.6, 18, 20.3, 1.1, 0.9); p.put((q) => cardman(q, '#2c2440', 'club', { up: true }), -15.7, 18, 22.8, 1.9, 0.9);
  p.add(gloss(), cy(0.34, 0.28, 0.55, 14), '#d8d0d8', -15.3, 18.25, 21.6); p.add(gloss(), cy(0.31, 0.31, 0.05, 14), '#d81c34', -15.3, 18.53, 21.6); p.add(matte(), cy(0.7, 0.7, 0.04, 16), '#d81c34', -15.2, 17.99, 22.1, 0, [1, 1, 0.6]);
  p.add(matte(), cy(0.035, 0.035, 1.1, 5), '#8a5a34', -15.25, 19.5, 20.9, [0.5, 0, -0.6]); p.add(gloss(), sp(0.14, 8, 6), '#d81c34', -15.55, 19.95, 21.15);
  // 兵が体を折った大きな門。札を弓なりに連ね、片端に足、片端に顔。カメラへ正面を向ける
  p.put((q) => {
    const R = 2.7, n = 8, red = '#d81c34';
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI, x = Math.cos(a) * R, y = Math.sin(a) * R * 1.25, lean = -Math.atan2(Math.cos(a) * 1.25, Math.sin(a)), w = R * Math.PI / n;
      q.add(gloss(), bx(w * 1.14, 1.4, 0.5), red, x, y, 0, [0, 0, lean]);
      q.add(gloss(), bx(w * 0.94, 1.2, 0.5), '#fffaf0', x, y, 0.12, [0, 0, lean]);
      q.add(gloss(), flatHeart(0.38, 0.08), red, x, y, 0.42, [0, 0, lean]);
    }
    for (const d of [-0.3, 0.3]) q.add(gloss(), bx(0.34, 0.28, 0.9), '#2c2440', R + d, 0.14, 0.15);
    q.add(matte(), sp(0.75, 14, 12), '#f7d3b4', -R, 0.75, 0.2); for (const d of [-0.25, 0.25]) q.add(matte(), sp(0.11, 8, 6), INK, -R + d, 0.85, 0.9);
    q.add(gloss(), cn(0.66, 1, 12), red, -R, 1.85, 0.2); q.add(gold(), sp(0.17, 8, 6), '#e2a83c', -R, 2.4, 0.2);
  }, -17, 17.95, 21, Math.PI / 4);
  // 看板は門の内側につるして、門の名前として読ませる
  const s = sign('女王の\nクロケー場', 2.5, 1.35); s.position.set(-17, 20.35, 21); s.rotation.y = Math.PI / 4; group.add(s);
  // 打つ番を待つ桃色のフラミンゴ
  for (const [z, k] of [[17, 0.95]]) p.put((q) => {
    for (const x of [-0.14, 0.14]) q.add(matte(), cy(0.035, 0.035, 1.3, 5), '#e86888', x, 0.65);
    q.add(gloss(), sp(0.5, 12, 10), '#ff7aa8', 0, 1.55, -0.1, 0, [0.8, 0.8, 1.3]); q.add(gloss(), tube([[0, 1.7, 0.35], [0, 2.3, 0.8], [0, 2.8, 0.35], [0, 3.15, 0.6]], 0.11, 14, 7), '#ff8ab2');
    q.add(gloss(), sp(0.22, 10, 8), '#ff8ab2', 0, 3.15, 0.65); q.add(gloss(), cn(0.11, 0.5, 8), '#2c1c2a', 0, 2.98, 0.95, [2.4, 0, 0]); for (const x of [-0.17, 0.17]) q.add(gloss(), sp(0.04, 6, 4), INK, x, 3.22, 0.75);
  }, -15.3, 17.95, z, 0.9, k * 1.15);
  for (const [x, z] of [[-15.2, 18.6], [-16, 24.8]]) p.put((q) => { q.add(matte(), sp(0.34, 10, 8), '#8a6a4c'); for (let i = 0; i < 40; i++) { const a = i * 2.4, v = 1 - i / 22, s = Math.sqrt(Math.max(0, 1 - v * v)); q.add(matte(), cn(0.05, 0.22, 4), '#4a3428', Math.cos(a) * s * 0.36, v * 0.36, Math.sin(a) * s * 0.36, [Math.sin(a) * s * 1.57, 0, -Math.cos(a) * s * 1.57]); } q.add(matte(), cn(0.12, 0.26, 8), '#c8a478', 0.38, -0.04, 0, [0, 0, -1.57]); q.add(matte(), sp(0.05, 6, 4), INK, 0.52, -0.04, 0); }, x, 18.3, z, x);
  for (let z = 17.2; z < 25; z += 0.6) p.add(matte(), sp(0.34, 8, 6), '#2a6a3c', -19.4, 18.1, z);
}
// 8. 裁判の庭。玉座と旗と城。札が空へ舞う
function court(p, group, anim, r) {
  p.add(inked('brick'), bx(4.6, 12.4, 9.4), '#6c4c8c', -18.9, 11.2, 29.4);
  // 壇の正面に垂れ幕と金の帯
  for (const y of [17.15, 13.6]) p.add(gold(), bx(4.75, 0.22, 9.55), '#e2a83c', -18.9, y, 29.4);
  for (const z of [26.4, 29.4, 32.4]) {
    p.add(matte(), bx(0.1, 2.9, 1.7), '#b81834', -16.56, 15.6, z); p.add(matte(), cn(0.86, 0.8, 4), '#b81834', -16.56, 13.85, z, [Math.PI, 0, 0], [0.08, 1, 1]);
    p.add(gold(), bx(0.12, 0.14, 1.9), '#f0c050', -16.55, 17, z); p.add(gold(), flatHeart(0.46, 0.08), '#f0c050', -16.52, 15.7, z, Math.PI / 2);
  }
  p.add(gloss(), bx(4.6, 0.3, 9.4), '#fbf0dc', -18.9, 17.5, 29.4); p.add(matte(), bx(3.2, 0.5, 6.4), '#5a4a88', -19, 17.9, 29.4); p.add(gold(), bx(3.3, 0.08, 6.5), '#e2a83c', -19, 18.18, 29.4);
  // 女王は主役。大きく、こちらを向く。王は脇で小さく
  for (const [z, female, k] of [[QUEEN[1], true, 1.1], [27, false, 0.85]]) {
    p.add(gold(), bx(0.35, 3.2 * k, 1.9 * k), '#d89c3c', -20.6, 18.15 + 1.6 * k, z); p.add(matte(), bx(0.4, 2.7 * k, 1.45 * k), '#f4ead8', -20.55, 18.15 + 1.45 * k, z); p.add(gold(), flatHeart(0.5 * k, 0.2), '#e2a83c', -20.6, 18.15 + 3.6 * k, z, Math.PI / 2);
    p.put((q) => royal(q, female ? '#e81c38' : '#5a3a88', '#f0c050', female), female ? QUEEN[0] : -18.2, 18.15, z, female ? Math.PI * 0.3 : Math.PI * 0.36, k);
  }
  for (const z of [25.2, 34.4]) {
    p.add(gold(), cy(0.07, 0.07, 6.4, 8), '#c89040', -20.9, 20.8, z); p.add(gold(), sp(0.18, 8, 6), '#e2a83c', -20.9, 24.1, z);
    p.put((q) => { q.add(matte(), bx(0.06, 2.1, 1.25), '#c8203c', 0, -1.05, 0.66); q.add(matte(), bx(0.08, 0.16, 1.25), '#f0c050', 0, -2.1, 0.66); q.add(gloss(), flatHeart(0.38), '#fbf0dc', 0.03, -0.9, 0.66, Math.PI / 2); }, -20.9, 23.9, z);
  }
  // 城。赤い屋根の塔
  [[-24.5, 24.6, 17, 1.5], [-26.5, 29.6, 20.5, 1.9], [-24, 35.4, 16, 1.4], [-30, 22, 13, 1.7], [-30, 37, 14, 1.8]].forEach(([x, z, h, R]) => {
    p.add(inked('brick'), cy(R, R * 1.12, h, 16), R > 1.6 ? '#c87c94' : '#d8b4a0', x, GROUND + h / 2, z);
    for (let y = GROUND + h - 0.5, k = 0; y > GROUND + 2; y -= 2.6, k++) p.add(gloss(), cy(R * 1.14 - (y - GROUND) / h * R * 0.1, R * 1.14 - (y - GROUND) / h * R * 0.1, 0.3, 16), k % 2 ? '#f6e4c0' : '#a8243c', x, y, z);
    // 玉の側へ掛けた旗
    { const a = 0.75, rr = R * 1.14, bx0 = x + Math.cos(a) * rr, bz0 = z + Math.sin(a) * rr, y = GROUND + h - 2.6;
      p.add(matte(), bx(0.1, 3.2, R * 0.9), '#c0182e', bx0, y, bz0, -a); p.add(gold(), flatHeart(R * 0.24, 0.1), '#f0c050', bx0 + Math.cos(a) * 0.06, y + 0.3, bz0 + Math.sin(a) * 0.06, Math.PI / 2 - a); p.add(gold(), bx(0.16, 0.14, R * 1.05), '#f0c050', bx0, y + 1.65, bz0, -a); }
    p.add(gloss(), cn(R * 1.3, R * 2.4, 16), '#5a5aa0', x, GROUND + h + R * 1.2, z); p.add(gold(), sp(0.24, 8, 6), '#e2a83c', x, GROUND + h + R * 2.5, z);
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; p.add(inked('brick'), bx(0.45, 0.6, 0.45), '#e8cfae', x + Math.cos(a) * R * 1.05, GROUND + h + 0.1, z + Math.sin(a) * R * 1.05, -a); }
    for (let y = GROUND + h - 1.6; y > GROUND + h - 8; y -= 2.6) for (const a of [0.2, 1.1]) p.add(glow(), bx(0.12, 0.9, 0.46), '#ffd070', x + Math.cos(a) * R * 1.02, y, z + Math.sin(a) * R * 1.02, -a);
  });
  p.add(inked('brick'), bx(1.2, 10, 11), '#d8b89a', -25.4, 10, 29.8);
  // 手前側の庭は床より低く
  for (let i = 0; i < 6; i++) p.put((q) => cardman(q, i % 2 ? '#c22a44' : '#2c2440', i % 2 ? 'heart' : 'club'), -15.5 + i * 1.6, 13.6, 36.2, -0.2 + (i % 3) * 0.2, 0.9);
  p.add(inked('brick'), bx(11, 8.6, 1.8), '#8a5c94', -11.5, 9.3, 36.2);
  for (let i = 0; i < 6; i++) p.add(gold(), flatHeart(0.5, 0.1), i % 2 ? '#f0c050' : '#f4e0e4', -15.6 + i * 1.66, 12.3, 37.1); p.add(gloss(), bx(11.2, 0.2, 2), '#fbf0dc', -11.5, 13.6, 36.2); p.add(matte(), bx(10.8, 0.05, 1.3), '#b81834', -11.5, 13.72, 36.2);
  for (const z of [35.5, 36.9]) p.add(gold(), bx(10.8, 0.08, 0.1), '#e2a83c', -11.5, 13.73, z);
  flurry(group, anim, -20, 31);
  // 被告の卓と、盗まれたパイ
  p.add(gloss(), cy(1.0, 1.0, 0.14, 20), '#fbf0dc', -6.2, 17.1, 27); p.add(matte(), cy(0.24, 0.5, 12, 8), '#8a5a34', -6.2, 11, 27);
  for (let i = 0; i < 5; i++) { const x = -6.2 + (i ? Math.cos(i * 1.57) * 0.55 : 0), z = 27 + (i ? Math.sin(i * 1.57) * 0.55 : 0); p.add(matte(), cy(0.26, 0.2, 0.14, 12), '#d89038', x, 17.24, z); p.add(gloss(), sp(0.15, 8, 6), '#c81c38', x, 17.32, z, 0, [1, 0.5, 1]); }
}
// 足場を支える根と柱。宙に浮いた床を地面につなぐ
function pillars(p, r) {
  const root = (x, y, z, R, c) => { p.add(matte(), tube([[x, y, z], [x - 0.6, (y + GROUND) / 2 + 1.5, z - 0.4], [x + 0.4, (y + GROUND) / 2 - 2, z - 0.2], [x - 0.2, GROUND, z - 0.6]], R, 16, 7), c); for (let k = 0; k < 4; k++) p.add(matte(), tube([[x - 0.2, GROUND + 1.5, z - 0.6], [x + Math.cos(k * 1.7) * 1.5, GROUND, z + Math.sin(k * 1.7) * 1.5 - 0.6]], R * 0.45, 6, 5), c); };
  for (const [x, z] of [[1.6, 1.6], [6, 2.6], [12, 1.6]]) root(x, 23.9, z, 0.7, '#7a5636');
  for (const [x, z] of [[-12.6, 12.6], [-8.6, 15], [-12, 20], [-12, 23.4]]) root(x, z > 16 ? 16 : 17, z, 0.55, z > 16 ? '#6a4a34' : '#5a4a70');
  for (const [x, z] of [[4.4, 13], [9.4, 13], [14, 13]]) { p.add(gloss(), lathe([[0.9, 0], [0.45, 0.5], [0.3, 2.4], [0.6, 3.6], [0.3, 4.6], [0.7, 6.4], [1.1, 6.5]], 14), '#8a4a38', x, GROUND, z); }
  for (const [x, z] of [[15, 3.4], [18.6, 7], [16, 7]]) p.add(inked('panel'), cy(0.6, 0.7, 7, 10), '#7a94c8', x, 8.5, z);
  for (const [x, z] of [[-14, 27], [-10, 27], [-10, 32], [-14, 32]]) {
    p.add(gloss(), cy(0.9, 1.05, 11.4, 16), '#f4e6dc', x, 10.7, z);
    p.add(gloss(), tube(Array.from({ length: 25 }, (_, i) => { const a = i * Math.PI / 4, k = 1.04 - i / 24 * 0.14; return [x + Math.cos(a) * k, 5.2 + i * 0.45, z + Math.sin(a) * k]; }), 0.2, 72, 5), '#c4203c');
    for (const [y, R] of [[16.3, 1.15], [15.9, 1], [5.6, 1.25]]) p.add(gold(), cy(R, R, 0.26, 16), '#e2a83c', x, y, z);
  }
}

// ---- 光。玉のいる場所で移り変わる ----
//            日の色     日の強さ  縁の色     縁   霞の色     周り  にじみ
const LIGHT = {
  dawn: ['#fff0cc', 3.4, '#cfe8ff', 1.3, '#a8b8c0', 0.55, 0.22],
  hole: ['#ffc078', 3.4, '#ffa040', 2.2, '#4c2a24', 0.6, 0.55],
  pool: ['#ffdcb0', 3.2, '#ffac58', 2.0, '#4c4a80', 0.6, 0.45],
  tea: ['#ffd890', 3.2, '#ff9ab0', 1.5, '#d89068', 0.5, 0.35],
  wood: ['#b8b0ff', 2.0, '#6ae0e8', 2.4, '#342866', 0.34, 0.55],
  rose: ['#fff6e8', 3.5, '#ffc0c0', 1.2, '#a8c8a0', 0.55, 0.22],
  court: ['#ffe0b0', 3.3, '#c060ff', 1.6, '#3a1c58', 0.42, 0.45],
};
const where = (b) => (b.y > 24.4 ? 'dawn' : b.x > 12.5 && b.z < 9.5 && b.y > 14.5 ? 'hole' : b.z < 12 && b.x > 12 ? 'pool' : b.y < 14 || b.x > -5 && b.y < 17.5 ? 'tea' : b.z < 17.5 ? 'wood' : b.z < 25 ? 'rose' : 'court');

const view = {
  retro: true,
  ground: GROUND,
  floor: { main: ['#ffffff', '#ffffff'], lawn: ['#ffffff', '#f2f2f2'], cloth: ['#ffffff', '#ffffff'] },
  trim: { color: '#f6d898', roughness: 0.3, metalness: 0.4, emissive: '#ffc860', emissiveIntensity: 0.18 },
  rail: { color: '#fbf0dc', roughness: 0.3, clearcoat: 1 },
  skirt: (w) => ((w.cell.mat === 'lawn') ? 2.1 : w.cell.mat === 'cloth' ? 1.4 : 1.1),
  dust: [0.08, 0.5, '#ffe8c0'],
  mat(k) {
    if (k === 'lawn') return zoned(phys({ vertexColors: true, map: TEX.turf(), bumpMap: TEX.turf(), bumpScale: 1.2, roughness: 0.85 }), LAWN, 'lawn');
    if (k === 'cloth') return zoned(phys({ vertexColors: true, map: TEX.cloth(), bumpMap: TEX.cloth(), bumpScale: 0.6, roughness: 0.7 }), CLOTH, 'cloth');
    return zoned(phys({ vertexColors: true, map: TEX.tile(), bumpMap: TEX.tile(), bumpScale: 0.8, roughness: 0.3, clearcoat: 0.5 }), MAIN, 'main');
  },
  side(k) {
    if (k === 'lawn') return zoned(phys({ map: TEX.earth(), bumpMap: TEX.earth(), bumpScale: 2, roughness: 0.9, side: THREE.DoubleSide }), LAWNSIDE, 'lawnside');
    if (k === 'cloth') return phys({ color: '#f4a0b0', map: TEX.drape(), roughness: 0.75, side: THREE.DoubleSide });
    return zoned(phys({ map: TEX.panel(), bumpMap: TEX.panel(), bumpScale: 1.5, roughness: 0.5, clearcoat: 0.4, side: THREE.DoubleSide }), MAINSIDE, 'mainside');
  },
  sky(g, W, H, r, glowAt) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#fbe6b0'], [0.3, '#e8a890'], [0.55, '#7a5a98'], [0.8, '#35285e'], [1, '#1c1438']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    // 版画の線で描いた雲
    for (let k = 0; k < 14; k++) {
      const x = r() * W, y = H * (0.04 + r() * 0.36), w = 80 + r() * 150;
      glowAt(x, y, w, '255,244,220', 0.55, 0.4);
      g.strokeStyle = 'rgba(90,50,90,.45)'; g.lineWidth = 2;
      for (let i = 0; i < 9; i++) { const u = w * (1 - Math.abs(i - 3) / 7); g.beginPath(); g.moveTo(x - u * (0.6 + r() * 0.3), y + i * 6); g.quadraticCurveTo(x, y + i * 6 - 5, x + u * (0.6 + r() * 0.3), y + i * 6); g.stroke(); }
    }
    // 遠い丘と木
    for (let l = 0; l < 3; l++) {
      const y0 = H * (0.46 + l * 0.14), c = ['#9a78a8', '#62508a', '#3a3064'][l];
      g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 + Math.sin(x / W * TAU * (3 + l) + l * 2) * 34 + Math.sin(x / 37) * 5); g.lineTo(W, H); g.fill();
      g.strokeStyle = 'rgba(30,16,50,.4)'; g.lineWidth = 2;
      for (let i = 0; i < 90; i++) { const x = r() * W, y = y0 + 30 + r() * H * 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 12); g.stroke(); }
      for (let i = 0; i < 16; i++) { const x = r() * W, y = y0 + Math.sin(x / W * TAU * (3 + l) + l * 2) * 34; g.fillStyle = c; g.beginPath(); g.arc(x, y - 30, 16 + r() * 14, 0, TAU); g.fill(); g.fillRect(x - 3, y - 30, 6, 40); }
    }
  },
  mood: (() => {
    let cur = null;
    const set = (k) => { const [a, b, c, d, e, f, h] = LIGHT[k]; return [col(a), b, col(c), d, col(e), f, h]; };
    const T = {}; for (const k in LIGHT) T[k] = set(k);
    return (t, w, { sun, rim, haze, bloom, scene, ball: b, dt }) => {
      const here = where(b.position), to = T[here];
      cur ||= to.map((v) => (v.isColor ? v.clone() : v));
      const k = 1 - Math.exp(-(dt || 0.016) * 2.2);
      to.forEach((v, i) => { if (v.isColor) cur[i].lerp(v, k); else cur[i] += (v - cur[i]) * k; });
      sun.color.copy(cur[0]); sun.intensity = cur[1]; if (rim) { rim.color.copy(cur[2]); rim.intensity = cur[3]; } if (scene?.fog) haze.color.copy(cur[4]); if (scene) scene.environmentIntensity = cur[5]; if (bloom) bloom.strength = cur[6];
    };
  })(),
  goal(G) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, R = Math.min(G.w, G.d) * 0.42;
    const star = new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, k = R * (i % 2 ? 0.34 : 0.78); return new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k); })));
    const mark = new THREE.Mesh(mergeGeometries([tidy(new THREE.TorusGeometry(R, 0.06, 6, 48)), tidy(star)]).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffc830', emissive: col('#a86800', 0.7), roughness: 0.4 })); mark.position.set(cx, G.h + 0.04, cz); o.add(mark);
    // 光は左右の角に立てて、玉に重ねない
    const post = () => new THREE.CylinderGeometry(0.1, 0.1, 5, 8, 1, true);
    const beam = new THREE.Mesh(mergeGeometries([post().translate(G.x + 0.25, G.h + 2.5, G.z + G.d - 0.25), post().translate(G.x + G.w - 0.25, G.h + 2.5, G.z + 0.25)]), new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); beam.userData.fx = beam.userData.modern = true; o.add(beam);
    return o;
  },
  build({ group, anim }) {
    const p = new Pile(), r = rng(20261226);
    country(group, anim);
    pillars(p, r);
    entrance(p, group, anim, r);
    burrow(p, group, anim, r);
    hall(p, group, anim, r);
    teaparty(p, group, anim, r);
    stairway(p, group, anim, r);
    forest(p, group, anim, r);
    croquet(p, group, anim, r);
    court(p, group, anim, r);
    p.pour(group);
  },
};
export default view;
