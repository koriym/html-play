// 「ばら色の岩の都」の見た目。砂漠の夜明けから岩の裂け目、正面、鉄砲水、夕焼けの崖、ろうそくの夜まで。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const bump = (s, a, b, c, d) => smooth((s - a) / (b - a)) * (1 - smooth((s - c) / (d - c)));
const O = new THREE.Object3D();
const mat4 = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(mat4(p, r, s));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, n = 12, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const orb = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 10);
const lathe = (pts, n = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = lin(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
const joined = (list, m, shadow = true) => mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m, shadow);
const many = (g, m, list, shadow = false) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, mat4(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = shadow; o.receiveShadow = shadow; o.frustumCulled = false; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const made = {};
const once = (k, f) => (made[k] ||= f());

// ───── 絵
const speck = (g, s, r, n, a = 0.14) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,240,215,${r() * a})` : `rgba(70,28,18,${r() * a})`; const q = 1 + r() * 3; g.fillRect(r() * s, r() * s, q, q); } };
// 岩肌の細かい筋。色は頂点で付けるので灰色で描く
const grain = () => once('grain', () => canvasTex(512, (g, s) => {
  const r = rng(5); g.fillStyle = '#e4ded8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 120; i++) { const y = r() * s, p = r() * TAU; g.strokeStyle = r() < 0.55 ? `rgba(90,60,50,${0.08 + r() * 0.22})` : `rgba(255,250,240,${0.1 + r() * 0.3})`; g.lineWidth = 1 + r() * 4; g.beginPath(); for (let x = 0; x <= s; x += 16) { const v = y + Math.sin(x / s * TAU * 2 + p) * 9 + Math.sin(x / s * TAU * 5 + p * 2) * 3; x ? g.lineTo(x, v) : g.moveTo(x, v); } g.stroke(); }
  speck(g, s, r, 5200, 0.3);
}));
const sandTex = () => once('sand', () => canvasTex(512, (g, s) => {
  const r = rng(7); g.fillStyle = '#e8dcd0'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 22) { g.strokeStyle = 'rgba(120,80,60,.2)'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= s; x += 8) { const v = y + Math.sin(x / s * TAU * 3 + y) * 6; x ? g.lineTo(x, v) : g.moveTo(x, v); } g.stroke(); }
  speck(g, s, r, 6000, 0.3);
}));
const paveTex = () => once('pave', () => canvasTex(512, (g, s) => {
  const r = rng(13); g.fillStyle = '#8a6a5c'; g.fillRect(0, 0, s, s);
  const q = s / 4;
  for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) {
    const x = (i + (j % 2) * 0.5) * q, y = j * q, v = 205 + Math.floor(r() * 45);
    g.fillStyle = `rgb(${v},${v - 14},${v - 24})`; g.beginPath(); g.roundRect(x + 3, y + 3, q - 6, q - 6, 14); g.fill();
    g.strokeStyle = 'rgba(120,70,55,.35)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { const v0 = y + 12 + r() * (q - 24); g.beginPath(); g.moveTo(x + 6, v0); g.quadraticCurveTo(x + q / 2, v0 + (r() - 0.5) * 30, x + q - 6, v0 + (r() - 0.5) * 16); g.stroke(); }
  }
  speck(g, s, r, 4000, 0.22);
}));
const rugTex = () => once('rug', () => canvasTex(512, (g, s) => {
  const r = rng(17), cols = ['#a8321e', '#e8c890', '#1f4a5c', '#c8602a', '#5a1c1c', '#d8a040'];
  let x = 0, i = 0; while (x < s) { const w = 16 + (i % 3) * 14; g.fillStyle = cols[i % cols.length]; g.fillRect(x, 0, w, s); x += w; i++; }
  for (let k = 0; k < 4; k++) { const y = 40 + k * 128; g.fillStyle = '#f0dcb0'; for (let u = 0; u < s; u += 32) { g.beginPath(); g.moveTo(u, y + 16); g.lineTo(u + 16, y); g.lineTo(u + 32, y + 16); g.lineTo(u + 16, y + 32); g.fill(); g.fillStyle = k % 2 ? '#f0dcb0' : '#2a6a70'; } }
  for (let y = 0; y < s; y += 6) { g.fillStyle = 'rgba(40,10,5,.22)'; g.fillRect(0, y, s, 2); }
  speck(g, s, r, 3000);
}));
const plankTex = () => once('plank', () => canvasTex(512, (g, s) => {
  const r = rng(19); g.fillStyle = '#3a2214'; g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 64) { g.fillStyle = `hsl(${24 + r() * 10},${40 + r() * 15}%,${36 + r() * 16}%)`; g.fillRect(x + 4, 0, 56, s); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(40,16,6,${r() * 0.3})`; g.fillRect(x + 6 + r() * 50, r() * s, 2, 30 + r() * 120); } g.fillStyle = '#c8a870'; g.fillRect(x + 8, 40, 48, 10); g.fillRect(x + 8, s - 56, 48, 10); }
}));
const waterTex = () => once('water', () => canvasTex(256, (g, s) => {
  const r = rng(23); g.fillStyle = '#8a6a50'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 160; i++) { const x = r() * s, y = r() * s, w = 10 + r() * 40; g.strokeStyle = r() < 0.6 ? `rgba(255,240,220,${0.25 + r() * 0.55})` : `rgba(60,40,40,${r() * 0.4})`; g.lineWidth = 1 + r() * 4; for (const dx of [-s, 0, s]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + w / 2, y - 5, x + dx + w, y); g.stroke(); } }
}));
const halo = () => once('halo', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const beamTex = () => once('beam', () => canvasTex(128, (g, s) => { const r = rng(3); for (let x = 0; x < s; x++) { const a = Math.sin(x / s * Math.PI) ** 2 * (0.6 + 0.4 * r()); const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.75, `rgba(255,255,255,${a * 0.55})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 1, s); } }));

// ───── 材質
const std = (k, o) => once('m-' + k, () => new THREE.MeshStandardMaterial(o));
const M = {
  rock: () => std('rock', { map: grain(), bumpMap: grain(), bumpScale: 2.2, roughness: 0.93, vertexColors: true, side: THREE.DoubleSide }),
  carve: () => std('carve', { map: grain(), bumpMap: grain(), bumpScale: 1.2, roughness: 0.82, vertexColors: true }),
  plain: () => std('plain', { roughness: 0.8, vertexColors: true }),
  cloth: () => std('clothm', { map: rugTex(), roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }),
  brass: () => std('brass', { color: '#d8a040', metalness: 0.85, roughness: 0.3, emissive: lin('#4a2a04') }),
};
// 発光に石の色を掛けて、明かりの当たった石に見せる
const lit = (k) => once('m-' + k, () => {
  const m = new THREE.MeshStandardMaterial({ map: grain(), bumpMap: grain(), bumpScale: 1.2, roughness: 0.82, vertexColors: true, emissive: '#000000' });
  m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); };
  return m;
});
const basic = (k, o) => once('b-' + k, () => new THREE.MeshBasicMaterial(o));
const glow = (k, color, a, map) => once('g-' + k, () => new THREE.MeshBasicMaterial({ color, map: map || null, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
const sprite = (p, size, color, a) => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); o.position.set(...p); o.scale.setScalar(size); return o; };

// ───── 岩の色。高さと奥行きで曲がって流れる縞
const BANDS = ['#b4503c', '#d67c4c', '#9a4a58', '#e8c4a0', '#c25c46', '#7a3c54', '#e69a60', '#a84438', '#f2d6b8', '#c46a50', '#8c4a68', '#d88858'].map(lin);
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j), h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g); };
const tmp = new THREE.Color();
const strata = (x, y, z, tint, k = 1) => {
  const u = (y * 1.15 + Math.sin(x * 0.33 + z * 0.24) * 1.1 + Math.sin((x - z) * 0.13 + y * 0.45) * 1.7 + vn(x * 0.7 + z * 0.5, y * 0.6) * 1.3) * 1.45 + 400;
  const i = Math.floor(u), f = smooth((u - i - 0.7) / 0.3);
  tmp.copy(BANDS[(i * 7) % 12]).lerp(BANDS[((i + 1) * 7) % 12], f);
  if (tint) tmp.lerp(tint[0], tint[1]);
  return tmp.multiplyScalar(k);
};
const colorize = (g, tint, shade) => {
  const p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = strata(p.getX(i), p.getY(i), p.getZ(i), tint, shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1); a.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
const gridGeo = (nu, nv, at) => {
  const P = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), I = [];
  for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, n++) { const q = at(i, j); P[n * 3] = q[0]; P[n * 3 + 1] = q[1]; P[n * 3 + 2] = q[2]; uv.set([q[3] ?? i / 8, q[1] / 4], n * 2); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
};
// 棚と割れ目のある岩の出っ張り
const rough = (s, y) => (vn(s * 0.55, y * 0.3) - 0.5) * 1.3 + (vn(s * 1.6 + 9, y * 1.2) - 0.5) * 0.5 + (vn(y * 1.7, s * 0.12) > 0.55 ? 0.28 : 0) - (vn(s * 2.4, y * 0.15) > 0.74 ? 0.4 : 0);

// 岩の壁。pts は足もとの折れ線、side は面の向き。top は高さ (数か (x, z, 長さ) の関数)
const wallGeo = (pts, side, top, o) => {
  const { base = -0.3, cap: capW = 1.6, step = 0.34, rise = 0.34, amp = 1, from = 0, to = 1e9, tint, shade } = o;
  const seg = [], len = [0];
  for (let i = 1; i < pts.length; i++) { len[i] = len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); }
  const L = len[len.length - 1], a = from, b = Math.min(to, L), n = Math.max(1, Math.round((b - a) / step));
  for (let k = 0; k <= n; k++) {
    const s = a + (b - a) * k / n; let i = 1; while (i < pts.length - 1 && len[i] < s) i++;
    const p = pts[i - 1], q = pts[i], t = (s - len[i - 1]) / (len[i] - len[i - 1] || 1);
    // 折れ目で面が裂けないよう、向きは少し先と後ろの点から取る
    const at = (v) => { let j = 1; while (j < pts.length - 1 && len[j] < v) j++; const c = pts[j - 1], d = pts[j], u = (v - len[j - 1]) / (len[j] - len[j - 1] || 1); return [mix(c[0], d[0], u), mix(c[1], d[1], u)]; };
    const c = at(clamp(s - 1, 0, L)), d = at(clamp(s + 1, 0, L)), dx = d[0] - c[0], dz = d[1] - c[1], l = Math.hypot(dx, dz) || 1;
    const x = mix(p[0], q[0], t), z = mix(p[1], q[1], t);
    seg.push({ x, z, nx: -dz / l * side, nz: dx / l * side, s, h: typeof top === 'function' ? top(x, z, s) : top });
  }
  const hmax = Math.max(...seg.map((q) => q.h)), nv = Math.max(2, Math.round((hmax - base) / rise));
  const face = gridGeo(n, nv + 3, (i, j) => {
    const q = seg[i], h = q.h + (vn(q.s * 0.9, 3) - 0.5) * Math.min(1.6, q.h - base) * 0.5;
    if (j <= nv) { const y = mix(base, h, j / nv), d = rough(q.s, y) * amp; return [q.x + q.nx * d, y, q.z + q.nz * d, q.s / 4]; }
    // 頂は奥へ丸く落ちる
    const e = (j - nv) / 3, d = rough(q.s, h) * amp - e * capW, y = h + Math.sin(e * 2.2) * 0.5 - e * e * capW * 0.4 + (vn(q.s * 2, j) - 0.5) * 0.35;
    return [q.x + q.nx * d, y, q.z + q.nz * d, q.s / 4];
  });
  return colorize(face, tint, shade);
};
// 岩の柱。段ごとに太さが変わる
const butte = (x, z, r, h, o = {}) => {
  const { base = -0.3, na = 22, rise = 0.4, tint, shade, flat = false } = o;
  const nv = Math.max(3, Math.round((h - base) / rise));
  const g = gridGeo(na, nv + 2, (i, j) => {
    const a = i / na * TAU, k = i % na;
    if (j > nv) { const e = (j - nv) / 2, rr = r * (1 - e) * 0.72; return [x + Math.cos(a) * rr, h + (flat ? 0 : e * r * 0.25 + (vn(k, j) - 0.5) * 0.3 * (1 - e)), z + Math.sin(a) * rr, i / 4]; }
    const y = mix(base, h, j / nv), rr = r * (1.16 - 0.34 * (j / nv) ** 2 + (vn(k * 0.7 + x, y * 0.35) - 0.5) * 0.5 + (vn(y * 1.5 + z, k * 0.2) - 0.5) * 0.22 + (vn(k * 2.3, x) > 0.72 ? -0.14 : 0));
    return [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, i / 4];
  });
  return colorize(g, tint, shade);
};
const rockGeo = (list) => { const g = mergeGeometries(list); return g; };

// ───── 地面
const dune = (x, z) => Math.sin(x * 0.27 + z * 0.13) * 0.5 + Math.sin(x * 0.11 - z * 0.31 + 2) * 0.4 + Math.sin(x * 0.6 + z * 0.5) * 0.12;
const groundY = (x, z) => {
  const d = smooth((x + z - 36) / 12);
  const trail = smooth((Math.abs(z - 24.5) - 2.5) / 3 + (x < 14 || x > 44 ? 1 : 0));
  let h = -0.18 + Math.max(0, dune(x, z) + 0.35) * 1.5 * d * trail;
  h += smooth((-x - z - 6) / 14) * (1.4 + dune(x * 1.6, z * 1.6) * 1.4) + smooth((-x - 8) / 8) * 1.5;
  return h;
};
const terrain = (group) => {
  const x0 = -44, x1 = 78, z0 = -46, z1 = 66, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 122, 112);
  g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), c = new THREE.Color(), r = rng(8);
  const SAND = lin('#d89a6c'), PALE = lin('#e8b890'), ROSE = lin('#b86a58'), DUSK = lin('#8a5058');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = groundY(x, z); p.setY(i, h); uv.setXY(i, x / 6, z / 6);
    c.copy(SAND).lerp(ROSE, smooth((34 - x - z) / 12)).lerp(PALE, clamp(h * 0.45)).lerp(DUSK, smooth((-x - z) / 30));
    c.multiplyScalar(0.9 + r() * 0.14 + 0.16 * Math.sin(x * 0.5 - z * 0.3 + dune(x * 0.5, z * 0.5) * 4) ** 3);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = mesh(g, std('ground', { map: sandTex(), bumpMap: sandTex(), bumpScale: 1.5, roughness: 0.96, vertexColors: true })); m.castShadow = false; group.add(m);
};

// ───── 生きもの
const HIDE = '#b87c48', HIDE2 = '#8c5a36', DARK = '#3a2418';
const tube = (pts, r, n = 14, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, m, false);
// らくだ。-x を向き、荷の板が y=top に載る。首は奥 (-z) へ曲げる
const camelBody = (c = HIDE) => {
  const l = [];
  l.push(paint(put(orb(1, 18, 12), [0, 0, 0], null, [1.45, 0.72, 0.8]), c), paint(put(orb(0.62), [0.15, 0.45, 0], null, [1.2, 0.95, 0.9]), c), paint(put(orb(0.55), [-0.95, -0.05, 0], null, [1, 1.05, 1]), c));
  l.push(paint(tube([[-1.15, -0.05, -0.2], [-1.95, -0.3, -0.9], [-2.3, 0.35, -1.45], [-2.4, 1.2, -1.6]], 0.25), c));
  const head = l.length;
  l.push(paint(put(orb(0.3), [-2.32, 1.27, -1.33], null, [1.25, 0.95, 0.85]), c), paint(put(cap(0.17, 0.52), [-2.8, 1.12, -1.35], [0, 0, Math.PI / 2 + 0.25]), c), paint(put(orb(0.15), [-3.14, 1.02, -1.35], null, [1, 0.9, 1]), HIDE2), paint(put(orb(0.05, 6, 4), [-3.22, 1.08, -1.24]), DARK), paint(put(orb(0.05, 6, 4), [-3.22, 1.08, -1.46]), DARK));
  for (const s of [-1, 1]) l.push(paint(put(new THREE.ConeGeometry(0.07, 0.18, 6), [-2.18, 1.55, -1.33 + s * 0.17], [s * 0.4, 0, -0.3]), HIDE2), paint(put(orb(0.05, 6, 4), [-2.5, 1.33, -1.33 + s * 0.23]), DARK));
  for (let i = head; i < l.length; i++) l[i].translate(2.32, -1.27, 1.33).scale(1.15, 1.15, 1.15).translate(-2.45, 1.27, -1.6);
  l.push(paint(tube([[1.35, 0.15, 0], [1.75, -0.2, 0.05], [1.72, -0.85, 0.08]], 0.07, 8, 6), HIDE2), paint(put(orb(0.14, 8, 6), [1.72, -0.95, 0.08], null, [0.8, 1.4, 0.8]), DARK));
  return l;
};
const camelLeg = (len, c = HIDE) => [paint(put(cyl(0.2, 0.12, len * 0.55, 8), [0, -len * 0.27, 0]), c), paint(put(orb(0.15, 8, 6), [0, -len * 0.55, 0]), HIDE2), paint(put(cyl(0.11, 0.1, len * 0.45, 8), [0, -len * 0.76, 0]), c), paint(put(orb(0.17, 8, 6), [0, -len + 0.06, 0], null, [1.15, 0.55, 1.1]), HIDE2)];
const LEGS = [[-0.85, 0.42], [-0.95, -0.42], [0.95, 0.42], [0.85, -0.42]];
// top は荷の板の裏の高さ、ground は足もと
const camel = (top, ground, o = {}) => {
  const g = new THREE.Group(), body = joined(camelBody(o.c), M.plain()), by = top - 0.78;
  body.position.y = by; g.add(body);
  const legs = LEGS.map(([x, z], i) => { const m = joined(camelLeg(by - 0.35 - ground, o.c), M.plain()); m.position.set(x, by - 0.35, z); m.rotation.z = (i % 2 ? 0.1 : -0.1); g.add(m); return m; });
  // 鞍かけの敷物と房
  const cloth = [];
  for (const s of [-1, 1]) {
    cloth.push(paint(put(box(1.9, 0.75, 0.08), [0.1, by + 0.18, s * 0.84], [s * -0.16, 0, 0]), '#ffffff'));
  }
  cloth.push(paint(put(box(1.9, 0.3, 1.5), [0.1, top - 0.2, 0]), '#ffffff'));
  g.add(joined(cloth, M.cloth()));
  const tassel = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) tassel.push(paint(put(new THREE.ConeGeometry(0.07, 0.22, 6), [-0.75 + i * 0.34, by - 0.3, s * 0.92]), ['#c8381c', '#e8b040', '#1f7a80'][i % 3]));
  tassel.push(paint(put(cap(0.26, 0.4), [0.75, by - 0.05, 1], [0, 0, Math.PI / 2 - 0.2]), '#6a4a30'), paint(put(orb(0.24), [-0.6, by - 0.15, 0.98], null, [1, 1.2, 0.7]), '#8a5a34'));
  g.add(joined(tassel, M.plain()));
  return { g, body, legs, by };
};
const fennec = () => {
  const l = [paint(put(orb(0.26), [0, 0.22, 0], null, [1.1, 0.9, 0.9]), '#e8c08c'), paint(put(orb(0.2), [0.12, 0.52, 0.06]), '#eccca0'), paint(put(new THREE.ConeGeometry(0.08, 0.2, 8), [0.27, 0.47, 0.13], [0.5, 0, -1.2]), '#f4dcb8'), paint(put(orb(0.035, 6, 4), [0.36, 0.45, 0.17]), DARK)];
  for (const s of [-1, 1]) l.push(paint(put(orb(0.03, 6, 4), [0.27, 0.57, 0.08 + s * 0.09]), DARK));
  l.push(paint(tube([[-0.2, 0.15, 0], [-0.45, 0.08, 0.15], [-0.45, 0.2, 0.4]], 0.09, 8, 6), '#dcae78'));
  const g = new THREE.Group(); g.add(joined(l, M.plain()));
  const ears = [-1, 1].map((s) => { const e = joined([paint(put(new THREE.ConeGeometry(0.13, 0.46, 4), [0, 0.2, 0], null, [1, 1, 0.35]), '#e8c08c'), paint(put(new THREE.ConeGeometry(0.075, 0.32, 4), [0.02, 0.17, 0.03], null, [1, 1, 0.3]), '#d87a6a')], M.plain()); e.position.set(0.08, 0.66, 0.05 + s * 0.12); e.rotation.set(s * 0.45, 0.6, 0); g.add(e); return e; });
  return { g, ears };
};
const ibex = (s = 1) => {
  const l = [paint(put(orb(0.42), [0, 0.62, 0], null, [1.25, 0.82, 0.72]), '#8a5c40'), paint(tube([[0.35, 0.7, 0], [0.62, 1.02, 0]], 0.14, 6, 8), '#8a5c40'), paint(put(orb(0.17), [0.68, 1.1, 0], [0, 0, -0.4], [1.35, 0.9, 0.85]), '#a07050'), paint(put(new THREE.ConeGeometry(0.05, 0.2, 6), [0.7, 0.9, 0], [0, 0, Math.PI]), DARK)];
  for (const k of [-1, 1]) {
    l.push(paint(tube([[0.62, 1.2, k * 0.07], [0.52, 1.6, k * 0.14], [0.18, 1.72, k * 0.2], [-0.08, 1.45, k * 0.22]], 0.045, 12, 6), '#e0c8a0'));
    for (const x of [-0.32, 0.32]) l.push(paint(put(cyl(0.07, 0.045, 0.55, 6), [x, 0.27, k * 0.18]), '#6a4430'));
  }
  const m = joined(l, M.plain()); m.scale.setScalar(s); return m;
};

// ───── 正面。手前が +z、幅 10、高さ 13
const stone = (list, c = '#e8987c') => list.map((g) => {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), base = lin(c), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const s = strata(p.getX(i) * 0.8, p.getY(i) * 0.75, p.getZ(i)); k.copy(base).lerp(s, 0.42); a.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
});
// 縞が出るように縦に細かく割る
const slab = (w, h, d, p) => { const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.ceil(w / 0.7)), Math.max(1, Math.ceil(h / 0.3)), 1); return g.translate(...p); };
const column = (x, y, z, h, r) => [
  slab(r * 2.9, 0.22, r * 2.9, [x, y + 0.11, z]),
  new THREE.LatheGeometry([[r * 1.3, 0.2], [r * 1.05, 0.34], [r, 0.45], [r * 1.06, h * 0.3], [r * 0.86, h - 0.6], [r * 0.9, h - 0.52]].map(([a, b]) => new THREE.Vector2(a, b)), 14).translate(x, y, z),
  // 柱の頭の飾り
  lathe([[r * 0.9, 0], [r * 1.0, 0.1], [r * 1.5, 0.34], [r * 1.25, 0.36], [r * 1.65, 0.46]], 10).translate(x, y + h - 0.54, z),
  slab(r * 3.4, 0.16, r * 3.2, [x, y + h - 0.02, z]),
];
const gable = (w, h, d, p, hole) => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(([a, b]) => new THREE.Vector2(a, b))); if (hole) s.holes.push(new THREE.Path([[-w / 2 + 0.55, 0.22], [0, h - 0.34], [w / 2 - 0.55, 0.22]].map(([a, b]) => new THREE.Vector2(a, b)))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(...p); };
const urn = (x, y, z, s) => lathe([[0.01, 0], [0.3, 0.05], [0.18, 0.2], [0.22, 0.34], [0.5, 0.62], [0.52, 0.86], [0.2, 1.1], [0.14, 1.28], [0.28, 1.36], [0.08, 1.46], [0.1, 1.62], [0.01, 1.7]], 14).scale(s, s, s).translate(x, y, z);
const facade = () => {
  const g = new THREE.Group(), front = [], back = [], dark = [];
  // 基壇と階段
  for (let i = 0; i < 3; i++) front.push(slab(10.4 - i * 0.5, 0.22, 2.3 - i * 0.45, [0, 0.11 + i * 0.22, 0.45 - i * 0.22]));
  const Y = 0.66;
  // 下の段。6 本の柱と破風
  for (const x of [-4.55, -2.7, -1.15, 1.15, 2.7, 4.55]) front.push(...column(x, Y, 0.45, 4.9, 0.33));
  front.push(slab(10.2, 0.34, 1.35, [0, Y + 5.02, 0.05]), slab(9.8, 0.36, 1.15, [0, Y + 5.36, 0]), slab(10.4, 0.16, 1.5, [0, Y + 5.62, 0.08]));
  for (let i = -15; i <= 15; i++) front.push(slab(0.16, 0.2, 0.14, [i * 0.32, Y + 5.36, 0.66]));
  front.push(gable(6.2, 1.25, 0.55, [0, Y + 5.7, -0.05]), gable(6.5, 1.5, 0.2, [0, Y + 5.68, 0.5], true));
  for (const [x, s] of [[0, 0.62], [-3.2, 0.34], [3.2, 0.34]]) front.push(urn(x, Y + 5.7 + (x ? 0 : 0.34), 0.66, s));
  // 上の段。左右の欠けた破風と、まん中の丸い堂
  const U = Y + 7.25;
  front.push(slab(10, 0.3, 1.1, [0, U - 0.15, -0.1]));
  for (const k of [-1, 1]) {
    for (const x of [2.45, 4.55]) front.push(...column(k * x, U, 0.2, 3.2, 0.24));
    front.push(slab(2.9, 0.42, 1, [k * 3.5, U + 3.3, -0.05]), slab(3.1, 0.14, 1.2, [k * 3.5, U + 3.58, 0]));
    const half = new THREE.Shape([[0, 0], [2.9, 0], [0, 1.25]].map(([a, b]) => new THREE.Vector2(a * -k, b)));
    front.push(new THREE.ExtrudeGeometry(half, { depth: 0.7, bevelEnabled: false }).translate(k * 4.95, U + 3.64, -0.3));
    back.push(slab(1.5, 3, 0.5, [k * 3.5, U + 1.6, -0.75]));
    // 壁がんの像の台と、ぼんやりした浮き彫り
    front.push(slab(0.7, 0.3, 0.5, [k * 3.5, U + 0.55, -0.3]), lathe([[0.22, 0], [0.3, 0.3], [0.16, 1.1], [0.24, 1.35], [0.02, 1.45]], 8).translate(k * 3.5, U + 0.7, -0.45), new THREE.SphereGeometry(0.17, 8, 6).translate(k * 3.5, U + 2.28, -0.45));
    front.push(urn(k * 5.05, U + 3.64, 0.1, 0.42));
  }
  back.push(new THREE.CylinderGeometry(1.05, 1.05, 3.1, 20, 10).translate(0, U + 1.55, -0.2));
  for (let i = -2; i <= 2; i++) { const a = i * 0.56; front.push(...column(Math.sin(a) * 1.45, U, -0.2 + Math.cos(a) * 1.45, 3.1, 0.17)); }
  front.push(new THREE.CylinderGeometry(1.75, 1.75, 0.34, 20).translate(0, U + 3.27, -0.2), new THREE.CylinderGeometry(1.9, 1.9, 0.14, 20).translate(0, U + 3.5, -0.2));
  front.push(lathe([[1.75, 0], [1.2, 0.34], [0.6, 0.78], [0.25, 1.1], [0.4, 1.2], [0.2, 1.3]], 20).translate(0, U + 3.55, -0.2), urn(0, U + 4.8, -0.2, 0.8));
  // 奥の壁。戸口を空けて、左右と上に分ける
  back.push(slab(3.4, 5.6, 0.6, [-3.3, Y + 2.8, -0.75]), slab(3.4, 5.6, 0.6, [3.3, Y + 2.8, -0.75]), slab(3.2, 2.2, 0.6, [0, Y + 4.5, -0.75]), slab(10.4, 1.6, 0.5, [0, Y + 6.5, -0.85]));
  for (const x of [-3.5, 3.5]) { front.push(slab(1, 2.1, 0.12, [x, Y + 1.05, -0.4]), gable(1.4, 0.4, 0.2, [x, Y + 2.2, -0.45])); dark.push(box(0.7, 1.7, 0.1).translate(x, Y + 0.9, -0.33)); }
  for (const k of [-1, 1]) front.push(slab(0.24, 3.4, 0.4, [k * 1.0, Y + 1.7, -0.38]));
  front.push(slab(2.4, 0.3, 0.45, [0, Y + 3.5, -0.38]), gable(2.6, 0.7, 0.25, [0, Y + 3.66, -0.5]));
  const faceM = lit('face'), inM = lit('facein');
  g.add(joined(stone(front, '#f0a688'), faceM), joined(stone(back, '#b86860'), inM));
  g.add(mesh(mergeGeometries(dark), basic('void', { color: '#1c0a0c' }), false));
  // 内側の明かり。夜にだけ灯る
  const lampM = new THREE.MeshBasicMaterial({ color: '#000000', fog: false });
  const door = mesh(new THREE.PlaneGeometry(1.76, 3.4), lampM, false); door.position.set(0, Y + 1.7, -0.62); g.add(door);
  const wins = []; for (const x of [-3.5, 3.5]) wins.push(new THREE.PlaneGeometry(0.66, 1.66).translate(x, Y + 0.9, -0.27));
  for (const x of [-1.9, 1.9]) wins.push(new THREE.PlaneGeometry(0.5, 1.5).translate(x, U + 1.3, -0.44));
  g.add(mesh(mergeGeometries(wins), lampM, false));
  const spill = [];
  for (const [x, y, s, w] of [[0, Y + 1.6, 5.5, 1], [-3.5, Y + 1, 2.6, 0.7], [3.5, Y + 1, 2.6, 0.7], [0, U + 1.6, 4.2, 0.6]]) { const o = sprite([x, y, 0.8], s, '#ffa040', 0); spill.push([o, w]); g.add(o); }
  return { g, lampM, spill, faceM, inM };
};

// ───── 空
const skyDome = () => {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, star: { value: 0 }, cloud: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, mid, low; uniform float star, cloud, t; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(vec3(i, 0.)), h(vec3(i + vec2(1, 0), 0.)), f.x), mix(h(vec3(i + vec2(0, 1), 0.)), h(vec3(i + 1.0, 0.)), f.x), f.y); }
      void main(){
        float y = d.y;
        vec3 c = y < 0.06 ? mix(low, mid, smoothstep(-0.12, 0.06, y)) : mix(mid, top, smoothstep(0.06, 0.4, y));
        vec2 q = vec2(atan(d.z, d.x) * 5.0 + t * 0.02, y * 18.0);
        float k = n(q) * 0.6 + n(q * 2.7) * 0.4;
        c = mix(c, c * 0.45 + low * 0.1, cloud * smoothstep(0.35, 0.75, k));
        vec3 g = floor(d * 130.0);
        c += star * step(0.9925, h(g)) * (0.4 + 0.6 * h(g + 3.0)) * (0.75 + 0.25 * sin(t * 2.0 + h(g + 7.0) * 30.0)) * smoothstep(-0.05, 0.1, y);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = fx(new THREE.Mesh(new THREE.SphereGeometry(95, 32, 24), m)); o.renderOrder = -10; o.frustumCulled = false; return o;
};

// 時の流れ。[道のりの目印, ずれ, 空の上, 中, 下, 日の色, 日の強さ, 霞, 環境光, 星, 雲]
const TIMES = [
  ['', 0, '#0e1a46', '#46407c', '#ff9a78', '#ffc0b0', 2.6, '#4c4a8c', 0.26, 1, 0, '#9894e4'],
  ['siq', -9, '#20366c', '#7a6aa0', '#ffa884', '#ffc0b0', 1.9, '#80688c', 0.34, 0.4, 0, '#c4b4f0'],
  ['siq', 4, '#3a68b0', '#90b0d8', '#f0d0b0', '#ffd0a0', 2.0, '#4a2038', 0.36, 0, 0, '#f4d8e0'],
  ['exit', 0, '#3f86d8', '#a8ccf0', '#fbe4cc', '#fff4e4', 3.2, '#e8c4bc', 0.7, 0, 0, '#fff4f0'],
  ['water', -8, '#3f7cc8', '#a8c0e0', '#f0d8c8', '#fff0e0', 2.8, '#d8b8b0', 0.62, 0, 0.3, '#ffe8e0'],
  ['water', 1, '#1c2234', '#48506a', '#8a8088', '#c4d4ff', 2.6, '#3c4868', 0.55, 0, 1, '#8ca0c8'],
  ['top', -1, '#28304c', '#62607c', '#b89088', '#d0d8f8', 2.4, '#5c5c80', 0.52, 0, 0.8, '#a8acd0'],
  ['top', 6, '#3a2a6a', '#c8586a', '#ffb058', '#ffc060', 3.0, '#c87860', 0.5, 0, 0.2, '#ffe8c8'],
  ['peak', 2, '#241c58', '#a04470', '#ff8a48', '#ff8448', 2.5, '#5a3c84', 0.4, 0.25, 0, '#f0c4d0'],
  ['chute', 14, '#060a24', '#1a2050', '#6a3a60', '#a0b4ff', 1.6, '#181a40', 0.28, 1, 0, '#8088d0'],
  ['end', 0, '#03051a', '#10163c', '#3a2448', '#8c9cf0', 0.75, '#100e2c', 0.2, 1, 0, '#6c72c0'],
];
// 時刻で色をかける材質
const TINTED = ['ground', 'rock', 'carve', 'f-main', 'f-wall', 'f-chute', 'f-straw', 's-main', 's-wall', 's-chute', 'rail'];

export default {
  ground: -0.6, dust: [0.22, 0.045, '#ffd8a8'],
  floor: { main: ['#eeb896', '#e2a888'], cloth: ['#ffffff', '#e8d8d0'], table: ['#f0d0a8', '#d8b890'], straw: ['#f0c090', '#e8b484'], wall: ['#c87860', '#b86c58'], chute: ['#f0c4a0', '#e4b090'] },
  rail: { color: '#a86450', roughness: 0.8 }, trim: null, thick: 0.45,
  skirt: (w) => (w.cell.mat === 'cloth' || w.cell.mat === 'table' ? 0.24 : w.cell.mat === 'straw' ? Infinity : 0.7),
  mat(k) {
    const map = k === 'cloth' ? rugTex() : k === 'table' ? plankTex() : k === 'straw' ? sandTex() : paveTex();
    return std('f-' + k, { map, bumpMap: map, bumpScale: 1.4, roughness: 0.82, vertexColors: true });
  },
  side(k) { return std('s-' + k, { map: k === 'cloth' ? rugTex() : k === 'table' ? plankTex() : grain(), color: k === 'cloth' || k === 'table' ? '#ffffff' : '#a85c4a', roughness: 0.92, side: THREE.DoubleSide }); },
  paint(s, u, v, [x, y, z]) {
    const edge = Math.abs(v - 0.5) * 2, c = strata(x * 1.4, y + edge * 0.7, z * 1.4).lerp(lin('#f2c4a0'), 0.4 - edge * 0.25);
    return '#' + c.multiplyScalar(1.04 - edge * edge * 0.25).getHexString();
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#1a2350'); q.addColorStop(1, '#e8a07a'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  rails(rails) {
    const low = rails.filter((q) => q.e[1] < 1), m = std('rail', { map: grain(), roughness: 0.85 });
    const o = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2, 3, 1, 1), m, low.length), mm = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a), c = new THREE.Color(), r = rng(31);
    low.forEach((q, i) => {
      // らくだの上は綱、ほかは低い石の縁
      const rope = q.c[2] > 22 && q.c[0] > 22;
      mm.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(rope ? 0.05 : q.e[1] * 0.62), v(q.w).multiplyScalar(rope ? 0.05 : 0.11)).setPosition(q.c[0], q.c[1] + q.e[1] * (rope ? 0.55 : -0.36), q.c[2]);
      o.setMatrixAt(i, mm); o.setColorAt(i, c.set(rope ? '#8a5a2c' : ['#c87860', '#b4685c', '#d89070', '#a86468'][Math.floor(r() * 4)]));
    });
    o.receiveShadow = true; o.frustumCulled = false;
    const g = new THREE.Group(); g.add(o);
    // 綱を張る杭
    const post = [];
    for (const q of low) if (q.c[2] > 22 && q.c[0] > 22) for (const k of [-1, 1]) post.push({ p: [q.c[0] + q.u[0] * q.e[0] * k, q.c[1] + 0.02, q.c[2] + q.u[2] * q.e[0] * k], s: 1 });
    if (post.length) g.add(many(cyl(0.06, 0.08, 0.55, 6), std('post', { color: '#6a3c20', roughness: 0.8 }), post));
    return g;
  },
  float(f, kit) {
    const n = 90, r = rng(61), o = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.07), basic('leaf', { color: '#ffd8a0', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }), n), list = [];
    for (let i = 0; i < n; i++) list.push([r(), r() * TAU, 0.3 + r() * 1.7, 0.5 + r()]);
    fx(o); o.frustumCulled = false;
    const cx = f.x + f.w / 2, cz = f.z + f.d / 2;
    const g = new THREE.Group(); g.add(o);
    const swirl = [];
    for (let i = 0; i < 5; i++) { const q = fx(mesh(new THREE.TorusGeometry(1.1 + (i % 2) * 0.3, 0.012, 4, 40, 3), glow('wind', '#ffd8b0', 0.2), false)); q.rotation.x = Math.PI / 2; q.position.set(cx, 0, cz); g.add(q); swirl.push(q); }
    kit.anim.push((t) => {
      list.forEach(([p, a, rr, v], i) => { const k = (p + t * 0.22 * v) % 1, an = a + t * 1.6 * v + k * 5; o.setMatrixAt(i, mat4([cx + Math.cos(an) * rr, mix(4.5, 11.8, k), cz + Math.sin(an) * rr * 0.75], [an, an * 1.3, k * 9], 1)); });
      o.instanceMatrix.needsUpdate = true;
      swirl.forEach((q, i) => { const k = (i / 5 + t * 0.3) % 1; q.position.y = mix(5, 11.3, k); q.rotation.z = -t * 3 - i * 2; q.scale.setScalar(0.6 + k * 0.7); });
    });
    return g;
  },
  mover(m, kit) {
    const { anim } = kit;
    if (m.type === 'seesaw') {
      const g = new THREE.Group(), o = new THREE.Group();
      const deck = mesh(paint(new THREE.BoxGeometry(m.len * 2, 0.16, m.hw * 2), '#ffffff'), std('deck', { map: plankTex(), roughness: 0.8 })); deck.position.y = -0.1; o.add(deck);
      const trim = [];
      for (const e of [-1, 1]) trim.push(paint(put(cyl(0.07, 0.07, m.len * 2, 8), [0, 0.05, e * m.hw], [0, 0, Math.PI / 2]), '#8a5a2c'));
      for (const e of [-1, 1]) for (const k of [-1, 0, 1]) trim.push(paint(put(cyl(0.1, 0.1, 0.34, 8), [k * m.len * 0.92, 0.02, e * m.hw]), '#c8382a'));
      o.add(joined(trim, M.plain())); o.position.set(m.x, m.y, m.z);
      anim.push(() => { o.rotation.z = m.a; }); g.add(o);
      // 荷を受ける柱と壺
      const stand = [paint(put(cyl(0.14, 0.2, m.y - 0.2, 8), [m.x, (m.y - 0.2) / 2, m.z]), '#7a4a28'), paint(put(box(0.5, 0.16, 2.4), [m.x, m.y - 0.3, m.z]), '#8a5a2c')];
      for (const [x, z, s] of [[-0.8, 1.9, 1], [0.1, 2.2, 0.75], [0.8, -1.7, 0.85]]) stand.push(paint(urn(m.x + x, -0.15, m.z + z, s * 0.75), '#b0603c'));
      g.add(joined(stand, M.plain()));
      return g;
    }
    if (m.type === 'slider') {
      const g = ibex(0.95), o = new THREE.Group(); g.rotation.y = -Math.PI / 2; o.add(g);
      let last = m.pz;
      anim.push((t) => { o.position.set(m.px, m.py, m.pz); if (Math.abs(m.pz - last) > 0.001) g.rotation.y = m.pz > last ? -Math.PI / 2 : Math.PI / 2; last = m.pz; g.position.y = Math.abs(Math.sin(t * 9)) * 0.04; });
      return o;
    }
    if (m.type !== 'tray') return null;
    const g = new THREE.Group();
    if (m.skin === 'kneel') {
      const c = camel(m.a[1] - 0.24, -0.16, { c: '#c89060' });
      const board = mesh(new THREE.BoxGeometry(m.hw * 2, 0.2, m.hd * 2), std('kneelrug', { map: rugTex(), roughness: 0.9 })); board.position.y = -0.1;
      const top = new THREE.Group(); top.add(board); g.add(c.g, top); anim.push((t, w) => { c.g.visible = m.a[0] + m.a[2] - w.ball.x - w.ball.z < 17; }); c.g.position.set(m.a[0], 0, m.a[2]);
      const len = c.by - 0.35 + 0.16;
      anim.push(() => {
        top.position.set(m.px, m.py, m.pz);
        const d = m.py - m.a[1]; c.g.position.y = d;
        // 膝を折るぶん脚を縮める
        c.legs.forEach((l) => { l.scale.y = Math.max(0.25, (len + d) / len); });
      });
      return g;
    }
    // 貯水池。水かさが玉を押し上げる
    const stoneG = [];
    stoneG.push(slab(0.35, 7.6, 2.5, [m.a[0] - m.hw - 0.3, 3.6, m.a[2]]), slab(0.3, 2.5, 2.3, [m.a[0] + m.hw + 0.25, 1.1, m.a[2]]));
    for (let i = 0; i < 5; i++) stoneG.push(slab(0.3, 0.45, 0.34, [m.a[0] - m.hw - 0.3, 7.6, m.a[2] - 1 + i * 0.5]));
    g.add(joined(stone(stoneG, '#c07060'), M.carve()));
    const wm = std('pool', { map: waterTex(), color: '#7ab0c0', roughness: 0.18, metalness: 0.2, emissive: lin('#0a2430') });
    const body = mesh(new THREE.BoxGeometry(m.hw * 2, 1, m.hd * 2), std('poolside', { map: waterTex(), color: '#5a90a0', roughness: 0.2, transparent: true, opacity: 0.75 }), false); fx(body); body.position.set(m.a[0], 2, m.a[2]);
    const surf = mesh(new THREE.BoxGeometry(m.hw * 2, 0.1, m.hd * 2), wm, false); surf.receiveShadow = true;
    const rings = [0, 1, 2].map(() => { const q = fx(mesh(new THREE.TorusGeometry(0.5, 0.025, 4, 32), glow('ripple', '#d8f4ff', 0.6), false)); q.rotation.x = Math.PI / 2; g.add(q); return q; });
    g.add(body, surf);
    anim.push((t) => {
      surf.position.set(m.px, m.py - 0.05, m.pz);
      const h = m.py - 0.1; body.scale.y = Math.max(0.05, h); body.position.y = h / 2;
      rings.forEach((q, i) => { const k = (t * 0.8 + i / 3) % 1; q.position.set(m.px, m.py + 0.015, m.pz); q.scale.setScalar(0.6 + k * 1.5); q.visible = m.going !== 0; });
    });
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.at[0], z = c.at[1], y = c.h;
    const spots = c.w > 2.5 ? [[c.x + 0.3, c.z + 0.3], [c.x + c.w - 0.3, c.z + 0.3]] : [[x - 0.9, z - 0.9], [x + 0.9, z - 0.9]];
    const lamp = [];
    for (const [u, v] of spots) lamp.push(lathe([[0.01, 0], [0.14, 0.02], [0.1, 0.1], [0.2, 0.2], [0.2, 0.26], [0.06, 0.28]], 10).translate(u, y, v));
    g.add(joined(lamp.map((q) => paint(q, '#b4603c')), M.plain()));
    const flames = spots.map(([u, v]) => { const q = sprite([u, y + 0.42, v], 0.8, '#ffb040', 0); g.add(q); return q; });
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; flames.forEach((q, k) => { q.material.opacity = on ? 0.95 : 0; q.scale.setScalar(on ? 0.75 + 0.08 * Math.sin(t * 11 + k * 3) : 0.1); }); });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    g.add(joined([paint(put(cyl(1.15, 1.3, 0.1, 40), [x, G.h - 0.03, z]), '#e8b488'), paint(put(new THREE.TorusGeometry(0.98, 0.05, 8, 48), [x, G.h + 0.03, z], [Math.PI / 2, 0, 0]), '#d89c40'), paint(put(new THREE.TorusGeometry(0.55, 0.035, 8, 36), [x, G.h + 0.03, z], [Math.PI / 2, 0, 0]), '#2a8c8a')], M.plain()));
    const petal = [];
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; petal.push(paint(put(orb(0.12, 8, 5), [x + Math.cos(a) * 0.76, G.h + 0.025, z + Math.sin(a) * 0.76], [0, -a, 0], [1.6, 0.18, 0.7]), i % 2 ? '#c84a50' : '#f0c090')); }
    g.add(joined(petal, M.plain()));
    // 着いたら香りの煙が立つ
    const smoke = Array.from({ length: 14 }, () => { const q = sprite([x, G.h, z], 1, '#ffd8c0', 0); g.add(q); return q; });
    let t0 = -1;
    kit.anim.push((t, w) => {
      if (!w.done) { t0 = -1; smoke.forEach((q) => { q.material.opacity = 0; }); return; }
      if (t0 < 0) t0 = t;
      smoke.forEach((q, i) => { const k = (t - t0) * 0.28 - i / 14, f = ((k % 1) + 1) % 1; q.position.set(x + Math.sin(f * 7 + i) * (0.2 + f * 0.9), G.h + 0.4 + f * 4.5, z + Math.cos(f * 6 + i) * 0.4); q.scale.setScalar(0.5 + f * 1.8); q.material.opacity = k < 0 ? 0 : 0.4 * Math.sin(f * Math.PI); });
    });
    return g;
  },

  build(kit) {
    const { group, anim, world } = kit, r = rng(97), add = (...o) => group.add(...o);
    const marks = world.stage.marks, path = world.stage.path;
    const S = () => world.st?.s ?? 0;
    this.kit = kit; this.marks = marks;
    terrain(group);

    // 玉の手前に来る岩は低くする
    const veil = [];
    const veiled = (geo, x, z, base, o = {}) => { geo.computeBoundingBox(); const h = geo.boundingBox.max.y - base; geo.translate(0, -base, 0); const m = mesh(geo, M.rock(), false); m.receiveShadow = true; m.position.y = base; add(m); veil.push({ m, x, z, h, y0: base, ...o }); return m; };
    anim.push((t, w) => {
      const b = w.ball;
      for (const v of veil) {
        const depth = (v.x + v.z - b.x - b.z) / Math.SQRT2, side = Math.abs(v.x - v.z - b.x + b.z) / Math.SQRT2;
        const k = smooth((depth - (v.near ?? 0.3)) / 2) * smooth(((v.wide ?? 3.6) - side) / 1.4);
        if (v.sink !== false) v.m.position.y = v.y0 - k * Math.max(0, v.y0 + v.h - b.y + 0.2);
        else v.m.scale.y = mix(1, clamp((b.y - 0.6 - v.m.position.y) / v.h, 0.01, 1), k);
        v.m.visible = !v.until || (w.st?.s ?? 0) < v.until;
      }
    });
    this.siq(kit, veiled); this.front(kit, veiled); this.cliffs(kit, veiled); this.desert(kit); this.water(kit); this.candles(kit); this.far(kit);
    // 小石と低い草。道のまわりの手ざわり
    const busy = (x, z) => { for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i], dx = path[i + 1][0] - ax, dz = path[i + 1][1] - az, l = dx * dx + dz * dz || 1, u = clamp(((x - ax) * dx + (z - az) * dz) / l); if (Math.hypot(x - ax - dx * u, z - az - dz * u) < 2.3) return true; } return x > -1 && x < 11 && z > -1 && z < 11; };
    const pebbles = [], tufts = [];
    for (let i = 0; i < 2600 && pebbles.length < 520; i++) {
      const x = -12 + r() * 62, z = -10 + r() * 46; if (busy(x, z)) continue;
      const k = 0.07 + r() ** 3 * 0.5; pebbles.push({ p: [x, groundY(x, z) + k * 0.25, z], r: [r() * 0.6, r() * 3, r() * 0.6], s: [k * (1 + r() * 0.8), k * 0.65, k], c: ['#b86a50', '#d88c68', '#8c4c50', '#e8b090'][Math.floor(r() * 4)] });
    }
    for (let i = 0; i < 1400 && tufts.length < 130; i++) {
      const x = -6 + r() * 52, z = -4 + r() * 40; if (busy(x, z)) continue;
      tufts.push({ p: [x, groundY(x, z), z], r: [0, r() * 3, 0], s: 0.5 + r() * 0.8, c: ['#8a8a4c', '#a89050', '#6c7848'][Math.floor(r() * 3)] });
    }
    add(many(new THREE.DodecahedronGeometry(1, 0), std('pebble', { map: grain(), roughness: 0.95 }), pebbles));
    const blade = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; blade.push(put(new THREE.ConeGeometry(0.035, 0.55, 3), [Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6])); }
    add(many(mergeGeometries(blade), std('tuft', { roughness: 0.9 }), tufts));

    // 空
    const dome = skyDome(); add(dome);
    anim.push((t, w) => { dome.position.set(w.ball.x, 0, w.ball.z); dome.material.uniforms.t.value = t; });
    this.dome = dome;
  },

  // 裂け目。両側に画面の外まで届く縞の岩
  siq(kit, veiled) {
    const { group, anim, world } = kit, S = () => world.st?.s ?? 0, marks = this.marks;
    const P = [[19, 22.4], [17.3, 19.4], [17.6, 17.2], [15.8, 15.7], [13.6, 15.3], [12.5, 13.2], [12.6, 11], [11.2, 10]];
    const len = [0]; for (let i = 1; i < P.length; i++) len[i] = len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const L = len[len.length - 1];
    for (const k of [1, -1]) {
      // k=1 は画面の右の壁
      const pts = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
        const e = 2.15 + (i === 0 || i === P.length - 1 ? 0.5 : 0);
        return [p[0] - dz / l * e * k, p[1] + dx / l * e * k];
      });
      const total = pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      for (let s = 0; s < total - 0.1; s += 1.6) {
        const g = wallGeo(pts, -k, (x, z) => 15 + Math.sin(x * 0.7 + z) * 2 - smooth((x + z - 36) / 5) * 6, { from: s, to: s + 1.62, cap: 2.6, amp: 0.85, step: 0.26, rise: 0.26, shade: (x, y) => 0.55 + 0.55 * smooth((y - 0.5) / 8) });
        g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3());
        veiled(g, c.x, c.z, -0.3, { near: 0.5, wide: 3.4, until: marks.plaza + 12, sink: true });
      }
    }
    // 壁の外側を埋める岩山。玉の手前にあるものは、玉より低く沈んで岩棚になる
    {
      const path = world.stage.path, q = rng(33), spots = [], far = (x, z) => { let d = 1e9; for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i], dx = path[i + 1][0] - ax, dz = path[i + 1][1] - az, l = dx * dx + dz * dz || 1, u = clamp(((x - ax) * dx + (z - az) * dz) / l); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u)); } return d; };
      for (let z = 3; z < 25; z += 2) for (let x = 2; x < 30; x += 2) {
        const px = x + (q() - 0.5) * 1.3, pz = z + (q() - 0.5) * 1.3, d = far(px, pz);
        if (d < 4 || d > 9.5 || px < 12 && pz < 12 || px > 15 && pz > 20.5) continue;
        spots.push({ x: px, z: pz, r: 1.35 + q() * 0.6, h: 7 + q() * 9, a: q() * TAU, w: 0.75 + q() * 0.9, t: (q() - 0.5) * 0.22 });
      }
      const rock = butte(0, 0, 1, 12, { base: 0, na: 14, rise: 0.6 });
      const mass = new THREE.InstancedMesh(rock, M.rock(), spots.length); mass.frustumCulled = false; mass.receiveShadow = true; group.add(mass);
      anim.push((t, w) => {
        const s = S(), grow = smooth((s - (marks.siq - 7)) / 5) * (1 - smooth((s - (marks.exit - 4)) / 4)), b = w.ball;
        mass.visible = grow > 0.01; if (!mass.visible) return;
        spots.forEach((v, i) => {
          const depth = (v.x + v.z - b.x - b.z) / Math.SQRT2, side = Math.abs(v.x - v.z - b.x + b.z) / Math.SQRT2;
          const k = smooth((depth + 0.5) / 2) * smooth((5.5 - side) / 2);
          const h = mix(v.h, Math.max(0.3, b.y - 0.3), k) * grow;
          mass.setMatrixAt(i, mat4([v.x, -0.3 - (v.h - h), v.z], [v.t, v.a, v.t * (1 - 2 * (i % 2))], [v.r * v.w, v.h / 12, v.r / v.w]));
        });
        mass.instanceMatrix.needsUpdate = true;
      });
    }
    // 上から落ちる光の帯
    const beam = new THREE.Group();
    for (let i = 0; i < 3; i++) { const q = fx(mesh(new THREE.PlaneGeometry(1.5 - i * 0.35, 13), glow('beam' + i, '#ffd8a0', 0.3, beamTex()), false)); q.position.set((i - 1) * 0.45, 6.2, -(i - 1) * 0.45); q.rotation.set(0, Math.PI / 4 + (i - 1) * 0.25, 0.2, 'YXZ'); beam.add(q); }
    beam.position.set(13.2, 0, 14.3); group.add(beam);
    const pool = fx(mesh(new THREE.PlaneGeometry(3.4, 3.4), glow('pool', '#ffc080', 0.55, halo()), false)); pool.rotation.x = -Math.PI / 2; pool.position.set(13.9, 1.05, 15.1); group.add(pool);
    const motes = Array.from({ length: 40 }, (_, i) => ({ x: (Math.sin(i * 12.9) * 0.5) * 1.6, y: (i * 0.73) % 8, z: (Math.sin(i * 7.7) * 0.5) * 1.6, v: 0.1 + (i % 5) * 0.05 }));
    const dust = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.025), glow('mote', '#ffe8c0', 0.9), motes.length)); dust.frustumCulled = false; group.add(dust);
    anim.push((t) => {
      const on = bump(S(), marks.siq - 6, marks.siq - 1, marks.exit - 2, marks.exit + 3);
      beam.visible = pool.visible = dust.visible = on > 0.02;
      beam.children.forEach((q, i) => { q.material.opacity = on * (0.42 + 0.1 * Math.sin(t * 0.7 + i * 2)); }); pool.material.opacity = on * 0.8;
      motes.forEach((m, i) => { dust.setMatrixAt(i, mat4([13.6 + m.x + Math.sin(t * 0.5 + i) * 0.2, 9 - ((m.y + t * m.v * 2) % 8), 14.6 + m.z], null, 1)); }); dust.instanceMatrix.needsUpdate = true;
    });
    // 壁の浮き彫り: 水路と、らくだを引く列。玉が通ると歩きだす
    const relief = new THREE.Group(), walkers = [];
    for (let i = 0; i < 3; i++) {
      const body = [...camelBody('#f0b890'), ...LEGS.flatMap(([x, z], n) => camelLeg(1.25, '#e8a880').map((q) => put(q, [x + (n % 2 ? 0.14 : -0.14), -0.35, z * 0.4])))];
      const c = joined(body, M.plain()); c.scale.set(0.34, 0.34, 0.08); c.position.set(i * 1.25, 0, 0); relief.add(c); walkers.push(c);
    }
    const sill = joined(stone([slab(4.6, 0.14, 0.34, [1, -0.62, 0]), slab(4.6, 0.12, 0.3, [1, 0.72, 0]), slab(0.14, 1.4, 0.26, [-1.3, 0.05, 0]), slab(0.14, 1.4, 0.26, [3.3, 0.05, 0])], '#d88c70'), M.carve());
    const back = joined(stone([slab(4.6, 1.3, 0.12, [1, 0.04, -0.14])], '#a85c58'), M.carve());
    relief.add(sill, back); relief.position.set(14.9, 2.3, 13.0); relief.rotation.y = Math.PI / 4; group.add(relief);
    anim.push((t) => {
      const on = bump(S(), marks.siq + 1, marks.siq + 3, marks.siq + 10, marks.siq + 12);
      relief.visible = S() < marks.plaza && world.ball.x + world.ball.z > 25;
      walkers.forEach((c, i) => { c.position.y = Math.abs(Math.sin(t * 5 + i * 1.7)) * 0.09 * on; c.rotation.z = Math.sin(t * 5 + i * 1.7) * 0.07 * on; c.position.x = i * 1.25 - ((t * 0.35) % 0.4) * on; });
    });
  },

  // 正面と、まわりの大きな崖
  front(kit, veiled) {
    const { group, anim, world } = kit, S = () => world.st?.s ?? 0, marks = this.marks;
    const f = facade(); f.g.position.set(-1.7, -0.18, -1.7); f.g.rotation.y = Math.PI / 4; f.g.scale.set(1, 1, 1); group.add(f.g);
    const tint = new THREE.Color(), dusk = new THREE.Color('#b0a8e0');
    anim.push((t, w) => {
      const k = w.done ? 1 : smooth((S() - (marks.home - 6)) / 10);
      f.lampM.color.set('#ffb850').multiplyScalar(k * (1.25 + 0.1 * Math.sin(t * 5)));
      if (k < 0.01) f.lampM.color.set('#1c0a0c');
      f.g.visible = S() > marks.siq - 9;
      f.faceM.emissive.set('#c86020').multiplyScalar(k * 0.5);
      f.inM.emissive.set('#ffa030').multiplyScalar(k * 2.2);
      const night = smooth((S() - marks.chute) / 14);
      f.faceM.color.copy(tint.set('#ffffff').lerp(dusk, night)); f.inM.color.copy(f.faceM.color);
      f.spill.forEach(([o, a], i) => { o.material.opacity = k * a * (0.5 + 0.05 * Math.sin(t * 6 + i)); });
    });
    // 正面を彫り込んだ崖。左右は正面より高い
    const wall = (pts, side, top, o) => { const m = mesh(wallGeo(pts, side, top, o), M.rock(), false); m.receiveShadow = true; group.add(m); };
    wall([[-5.3, 2.1], [-4.6, 3.6], [-6.5, 7], [-7, 12], [-10, 17], [-10, 26]], -1, (x, z) => 14 - smooth((z - 4) / 16) * 9, { cap: 3, step: 0.4, rise: 0.36 });
    wall([[-5.9, 2.9], [-4.3, -0.1], [-0.1, -4.3], [2.9, -5.9]], -1, 16.5, { cap: 4, amp: 0.35, step: 0.4, rise: 0.34, shade: (x, y) => 0.7 + 0.2 * smooth(y / 10) });
    wall([[2.1, -5.3], [4.5, -5.6], [8, -8.2], [13, -8.6], [16.4, -8.2]], -1, (x) => 13.5 - smooth((x - 4) / 10) * 6.6, { cap: 3.5, step: 0.4, rise: 0.36 });
    // 裂け目の出口で、手前の左右に立つ岩。正面を額縁のように切り取る
    for (const [x, z, rr, h] of [[5.2, 13.2, 1.35, 11], [3.6, 15.6, 1.1, 8], [13.6, 4.9, 1.0, 10]]) veiled(butte(x, z, rr, h, { tint: [lin('#5a2430'), 0.35] }), x, z, -0.3, { near: -1.5, wide: 4.6, until: marks.plaza + 8 });
    // 広場のまわりの落ちた柱と壺
    const bits = [];
    for (const [x, z, a] of [[-1.3, 7.6, 0.4], [-2.2, 9.4, -0.3], [7.8, -1.5, 1.2]]) bits.push(put(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 12, 4), [x, 0.2, z], [Math.PI / 2, 0, a]));
    for (const [x, z, s] of [[-0.7, 10.7, 0.9], [-1.5, 6.2, 0.6], [10.7, -0.7, 0.8], [6.4, -1.9, 0.55]]) bits.push(urn(x, -0.18, z, s));
    group.add(joined(stone(bits, '#e09478'), M.carve()));
  },

  // 崖の棚、峰、樋の橋脚
  cliffs(kit, veiled) {
    const { group, world } = kit, r = rng(53);
    const wall = (pts, side, top, o) => { const m = mesh(wallGeo(pts, side, top, o), M.rock(), false); m.receiveShadow = true; group.add(m); };
    // 棚の下の切り立った面 (手前向き)
    wall([[16.7, -7.95], [21.1, -7.95]], 1, 6.75, { cap: 0.5, amp: 0.45, base: -0.3 });
    wall([[21, -7.95], [21.05, -9.8], [33.2, -9.8]], 1, (x) => (x < 29 ? 6.75 : 6.8 + (x - 29) / 4 * 0.9), { cap: 0.4, amp: 0.45 });
    wall([[36.8, -9.8], [42.4, -9.8], [42.6, -13.5]], 1, 9.75, { cap: 0.4, amp: 0.45 });
    wall([[16.7, -8], [16.7, -13.2]], 1, 6.8, { cap: 0.4, amp: 0.3 });
    // 谷の底と奥の壁
    wall([[32.6, -12.6], [35, -14.4], [37.4, -12.6]], 1, 5.5, { cap: 0.8, amp: 0.5 });
    // 棚の奥にそびえる峰
    wall([[10, -13], [15.5, -15], [22, -14.6], [28, -15.6], [33, -14.6], [38, -15.8], [45, -14.4], [50, -10]], 1, (x) => 7.6 + Math.sin(x * 0.31) * 1.6 + smooth((x - 26) / 14) * 2, { cap: 4, step: 0.45, rise: 0.4, amp: 1.5 });
    for (const [x, z, rr, h] of [[13, -12, 2.6, 9.5], [45.5, -6, 2.4, 11], [49, 1, 2, 7], [44, -16, 3, 16], [25, -22, 3, 13], [6, -13, 3.6, 18], [-9, -7, 4, 17], [-12, 1, 3, 12]]) veiled(butte(x, z, rr, h, { na: 28 }), x, z, -0.3, { near: 0, wide: rr + 4 });
    // 樋を支える岩の橋脚
    const chute = world.level.sheets.find((s) => s.skin === 'chute');
    for (let i = 2; i < 30; i += 2) {
      const [x, y, z] = chute.at(i / 31, 0.5); if (y < 1.2) continue;
      veiled(butte(x, z, 0.55 + y * 0.035, y - 0.35, { na: 12, rise: 0.4, flat: true }), x, z, -0.3, { near: 1.5, wide: 1.6 });
    }
    // 棚の段と、手すりのかわりの古い石柱
    const bits = [];
    for (let i = 0; i < 5; i++) bits.push(slab(0.18, 0.14, 3, [29.4 + i * 0.85, 7.02 + i * 0.19, -11.5]));
    for (let x = 17.5; x <= 28.5; x += 2.2) bits.push(new THREE.CylinderGeometry(0.15, 0.2, 0.9, 8, 3).translate(x, 7.4, -13.25), new THREE.SphereGeometry(0.19, 8, 6).translate(x, 7.95, -13.25));
    bits.push(...column(41.4, 10, -12.6, 2.6, 0.22), ...column(38, 10, -12.8, 1.7, 0.22));
    group.add(joined(stone(bits, '#eaa080'), M.carve()));
    // 岩に彫った家々。玉が下りてくると窓に灯がともる
    const house = [], holes = [], halos = [], win = new THREE.MeshBasicMaterial({ color: '#1c0a0c', fog: false });
    const carve = (x, y, z, turn, k = 1) => {
      const front = [slab(1.9, 0.14, 0.36, [0, 0.07, 0.1]), slab(2, 0.16, 0.4, [0, 1.74, 0.06]), gable(1.7, 0.52, 0.22, [0, 1.82, -0.05]), ...column(-0.72, 0.14, 0.1, 1.52, 0.1), ...column(0.72, 0.14, 0.1, 1.52, 0.1), slab(2.2, 2.7, 0.5, [0, 1.2, -0.42])];
      for (const g of stone(front, '#e89478')) house.push(put(g.index ? g.toNonIndexed() : g, [x, y, z], [0, turn, 0], k));
      for (const [u, w, h, v] of [[0, 0.5, 1.05, 0.66], [-0.42, 0.14, 0.3, 1.2], [0.42, 0.14, 0.3, 1.2]]) holes.push(put(new THREE.PlaneGeometry(w, h).translate(u, v, -0.15), [x, y, z], [0, turn, 0], k));
      const q = sprite([x + Math.sin(turn) * 0.5, y + 0.6 * k, z + Math.cos(turn) * 0.5], 2.2 * k, '#ff9a30', 0); group.add(q); halos.push(q);
    };
    for (const [x, k] of [[23.2, 1.3], [26.6, 1], [30.4, 1.5]]) carve(x, 0, -7.55, 0, k);
    carve(34, 3.6, -13.1, 0, 1); carve(18.4, 9, -13.6, 0, 1.2);
    for (const [x, z, k] of [[31, -2.4, 1.2], [36.6, -0.4, 1.5], [26.4, -0.6, 0.9], [41.6, 1.2, 1.3], [33.4, -6.4, 1.1]]) { carve(x, -0.2, z, 0.5, k); veiled(butte(x - 0.55 * k, z - 1.05 * k, 0.85 * k, 2.7 * k, { na: 14 }), x, z, -0.3, { near: 1, wide: 2.4 }); }
    group.add(joined(house, M.carve()), mesh(mergeGeometries(holes), win, false));
    kit.anim.push((t, w) => {
      const s = w.st?.s ?? 0, on = w.done ? 1 : smooth((s - this.marks.peak - 4) / 8);
      win.color.set('#1c0a0c').lerp(tmp.set('#ffb850'), on);
      halos.forEach((q, i) => { q.material.opacity = on * (0.4 + 0.07 * Math.sin(t * 7 + i * 2)); });
    });
    // びゃくしんの木
    const trunk = [], crown = [];
    for (const [x, y, z, s] of [[19, 7, -13.3, 0.9], [27.4, 7, -13.4, 0.75], [41.8, 10, -13.5, 1.1], [13.4, 9.5, -11.6, 1.2], [45, 11, -5.4, 1]]) {
      trunk.push(paint(tube([[x, y, z], [x + 0.2 * s, y + 0.7 * s, z - 0.1], [x - 0.1 * s, y + 1.4 * s, z + 0.1]], 0.12 * s, 8, 6), '#6a3c28'));
      for (let i = 0; i < 16; i++) { const a = r() * TAU, q = r() * 0.85 * s; crown.push({ p: [x + Math.cos(a) * q, y + (1.3 + r() * 0.8 - q * 0.3) * s, z + Math.sin(a) * q], r: [r() * 3, r() * 3, r() * 3], s: [0.4 * s, 0.22 * s, 0.4 * s], c: ['#4c6c40', '#607c48', '#3c5838'][Math.floor(r() * 3)] }); }
    }
    group.add(joined(trunk, M.plain()), many(new THREE.IcosahedronGeometry(1, 1), std('crown', { roughness: 0.9, flatShading: true }), crown, true));
    // 峰のやぎと、岩のとかげ
    const far1 = ibex(1.5), far2 = ibex(1.1); far1.position.set(25.2, 17.2, -20); far1.rotation.y = 0.5; far2.position.set(12.8, 9.7, -11.4); far2.rotation.y = -0.9; group.add(far1, far2);
    const liz = []; liz.push(paint(put(cap(0.07, 0.3), [0, 0, 0], [0, 0, Math.PI / 2]), '#3a7ac0'), paint(tube([[-0.2, 0, 0], [-0.45, 0, 0.08], [-0.7, 0, -0.04]], 0.03, 8, 5), '#3a7ac0'), paint(put(orb(0.08, 8, 6), [0.26, 0.02, 0]), '#4a90d8'));
    for (const [x, z] of [[0.12, 0.12], [0.12, -0.12], [-0.12, 0.12], [-0.12, -0.12]]) liz.push(paint(put(box(0.05, 0.03, 0.14), [x, -0.03, z]), '#2a5a98'));
    const lizard = joined(liz, M.plain()); lizard.scale.setScalar(1.3); group.add(lizard);
    kit.anim.push((t, w) => {
      const d = Math.hypot(w.ball.x - 23.5, w.ball.z + 12.5), run = smooth((3.5 - d) / 2);
      lizard.position.set(23.5 + run * 3, 7.12, -13.15 + Math.sin(run * 20) * 0.1); lizard.rotation.y = Math.sin(t * 12) * 0.25 * (run > 0 && run < 1 ? 1 : 0.1);
      far1.rotation.y = 0.5 + Math.sin(t * 0.4) * 0.5;
    });
  },

  // 砂漠。らくだの列と野営
  desert(kit) {
    const { group, anim } = kit, r = rng(71), herd = [];
    anim.push((t, w) => { for (const o of herd) o.g.visible = o.x + o.z - w.ball.x - w.ball.z < 17; });
    for (const [x, z, top, c] of [[37.5, 24.5, 2.56, '#b87c48'], [31.5, 24.5, 2.56, '#b88050'], [24.5, 24.5, 2.16, '#d0a070']]) {
      const q = camel(top, groundY(x, z) - 0.02, { c }); q.g.position.set(x, 0, z); group.add(q.g); herd.push({ g: q.g, x, z });
      anim.push((t) => { q.body.rotation.z = Math.sin(t * 0.9 + x) * 0.012; q.body.scale.y = 1 + Math.sin(t * 1.6 + x) * 0.015; });
      // 引き綱
      group.add(joined([paint(tube([[x - 2.95, top + 0.2, z - 1.35], [x - 3.8, top - 0.9, z - 1.5], [x - 4.6, top - 0.6, z - 1.2]], 0.03, 16, 5), '#5a3418')], M.plain()));
    }
    // 列はさらに先へ続く
    for (const [x, z, s] of [[45, 25.5, 1], [50.5, 27, 1], [43, 13, 0.8], [39, 10, 0.8], [35, 7, 0.75]]) {
      const q = camel(2.4, groundY(x, z) / s, { c: '#a87850' }); q.g.position.set(x, groundY(x, z) * 0, z); q.g.scale.setScalar(s); group.add(q.g);
    }
    // 野営: 黒い毛の天幕、火、水袋、敷物
    const tent = [], gear = [];
    const cloth = (x, z, w, d, h) => { const g = new THREE.PlaneGeometry(w, d, 10, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getY(i) / d * 2; p.setXYZ(i, x + u * w / 2, h - Math.abs(v) * h * 0.55 - Math.abs(Math.sin(u * Math.PI)) * 0.16, z + v * d / 2); } g.computeVertexNormals(); return g; };
    for (const [x, z] of [[29, 31], [20, 33.5]]) {
      tent.push(paint(cloth(x, z, 4.4, 3.2, 1.9), '#4a2c24'));
      for (const u of [-2.1, 0, 2.1]) for (const v of [-1.55, 0, 1.55]) gear.push(paint(put(cyl(0.05, 0.05, v ? 0.9 : 1.8, 6), [x + u, v ? 0.45 : 0.9, z + v]), '#7a5030'));
      for (let i = 0; i < 4; i++) gear.push(paint(put(cap(0.2, 0.35), [x - 1.4 + i * 0.8, 0.28, z - 0.9], [0, r(), Math.PI / 2]), ['#8a5434', '#a86c40'][i % 2]));
    }
    group.add(joined(tent, std('tent', { map: rugTex(), color: '#a89088', roughness: 0.95, side: THREE.DoubleSide, vertexColors: true })));
    const fire = [26.2, 29.4];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; gear.push(paint(put(new THREE.DodecahedronGeometry(0.16), [fire[0] + Math.cos(a) * 0.45, 0.05, fire[1] + Math.sin(a) * 0.45]), '#6a4440')); }
    for (let i = 0; i < 3; i++) gear.push(paint(put(cyl(0.06, 0.06, 0.7, 6), [fire[0], 0.12, fire[1]], [Math.PI / 2, i * 1.05, 0]), '#3a1c10'));
    // 長い口の珈琲ポット
    gear.push(paint(lathe([[0.01, 0], [0.2, 0.04], [0.24, 0.2], [0.12, 0.4], [0.16, 0.5], [0.04, 0.66], [0.01, 0.74]], 12).translate(fire[0] + 0.55, 0.05, fire[1] - 0.2), '#d8a850'), paint(tube([[fire[0] + 0.72, 0.22, fire[1] - 0.2], [fire[0] + 0.92, 0.36, fire[1] - 0.2], [fire[0] + 0.98, 0.56, fire[1] - 0.2]], 0.035, 8, 5), '#d8a850'));
    group.add(joined(gear, M.plain()));
    const rug = mesh(new THREE.PlaneGeometry(2.4, 1.6), std('floorrug', { map: rugTex(), roughness: 0.95 }), false); rug.rotation.x = -Math.PI / 2; rug.position.set(27.6, groundY(27.6, 28) + 0.06, 28.2); group.add(rug);
    const flames = [sprite([fire[0], 0.35, fire[1]], 1, '#ff9a30', 0.9), sprite([fire[0], 0.55, fire[1]], 0.6, '#ffe080', 0.9), sprite([fire[0], 0.2, fire[1]], 3.6, '#ff6020', 0.3)];
    group.add(...flames);
    anim.push((t) => flames.forEach((o, i) => { const k = 0.85 + 0.15 * Math.sin(t * (9 + i * 4) + i); o.scale.setScalar([1, 0.6, 3.6][i] * k); }));
    // 砂丘の上の耳の大きなきつね。近づくと伏せる
    const fx1 = fennec(); fx1.g.position.set(34.6, 1.0, 20.4); fx1.g.rotation.y = -0.7; fx1.g.scale.setScalar(1.15); group.add(fx1.g);
    group.add(joined(stone([new THREE.DodecahedronGeometry(1.1, 0).scale(1.2, 0.8, 1).translate(34.4, 0.2, 20.1)], '#c87860'), M.carve()));
    anim.push((t, w) => {
      const d = Math.hypot(w.ball.x - 34.6, w.ball.z - 24), hide = smooth((2.6 - d) / 1.5);
      fx1.g.position.y = 1.02 - hide * 0.45;
      fx1.ears.forEach((e, i) => { e.rotation.z = Math.max(0, Math.sin(t * 2.3 + i * 2.6)) ** 8 * 0.4 * (i ? 1 : -1); });
    });
  },

  // 鉄砲水と雨
  water(kit) {
    const { group, anim, world } = kit, S = () => world.st?.s ?? 0, marks = this.marks;
    const sheet = world.level.sheets.find((s) => s.skin === 'channel');
    const tex = waterTex().clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const g = gridGeo(48, 4, (i, j) => { const u = i / 48, v = 0.1 + j / 4 * 0.8, p = sheet.at(u, v); return [p[0], p[1] + 0.09 - Math.abs(v - 0.5) * 0.05, p[2], i / 6]; });
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 49) / 6, Math.floor(i / 49) / 4);
    const wm = new THREE.MeshStandardMaterial({ map: tex, color: '#9ce0e8', roughness: 0.16, metalness: 0.15, transparent: true, opacity: 0, emissive: lin('#14404a'), depthWrite: false, side: THREE.DoubleSide });
    const flood = fx(mesh(g, wm, false)); group.add(flood);
    const foam = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), basic('foam', { color: '#fff4e8', transparent: true, opacity: 0.85 }), 120)); foam.frustumCulled = false; group.add(foam);
    anim.push((t, w) => {
      const f = w.st?.flood, k = f === null || f === undefined ? 0 : clamp((w.t - f) / 0.9) * (1 - 0.7 * smooth((S() - marks.top - 8) / 8));
      flood.visible = foam.visible = k > 0.01; if (!flood.visible) return;
      wm.opacity = 0.82 * k; tex.offset.x = -t * 1.9;
      const head = f === null ? 0 : clamp((w.t - f) / 1.4);
      for (let i = 0; i < 120; i++) {
        const u = ((i * 0.618) % 1 + t * 0.55) % 1, v = 0.1 + ((i * 0.371) % 1) * 0.8, p = sheet.at(u, v);
        foam.setMatrixAt(i, mat4([p[0], p[1] + 0.12 + Math.abs(Math.sin(t * 9 + i)) * 0.14, p[2]], [i, t * 4, 0], u > head ? 0 : (i % 7 ? 0.35 : 0.8) * k));
      }
      foam.instanceMatrix.needsUpdate = true;
    });
    // 波がしら。玉の後ろを追って走る
    const crest = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), basic('crest', { color: '#e8faff', transparent: true, opacity: 0.6 }), 110)); crest.frustumCulled = false; group.add(crest);
    // 崖から落ちる滝
    const fallTex = waterTex().clone(); fallTex.needsUpdate = true; fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping; fallTex.center.set(0.5, 0.5); fallTex.rotation = Math.PI / 2; fallTex.repeat.set(2, 1);
    const fallM = new THREE.MeshBasicMaterial({ map: fallTex, color: '#bfeaff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const falls = [[19.8, 7, -7.3, 1.1], [24.5, 6.7, -9.2, 0.7], [27.6, 6.7, -9.2, 1.3], [13.6, 8.2, -7.9, 1]].map(([x, y, z, wide]) => {
      const q = fx(mesh(new THREE.PlaneGeometry(wide, y, 1, 8), fallM, false)), p = q.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, ((0.5 - p.getY(i) / y)) ** 2 * 1.2);
      q.position.set(x, y / 2, z); group.add(q);
      const spray = sprite([x, 0.3, z + 1.3], 2.6 * wide, '#cfefff', 0); group.add(spray);
      return { q, spray };
    });
    const puddle = fx(many(new THREE.CircleGeometry(1, 20), new THREE.MeshStandardMaterial({ color: '#8090b0', roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0, depthWrite: false, emissive: lin('#101830') }), Array.from({ length: 34 }, (_, i) => { const x = 8 + ((i * 0.754877) % 1) * 14, z = -5 + ((i * 0.569840) % 1) * 15; return { p: [x, x < 10.2 && z > -0.2 ? 0.02 : groundY(x, z) + 0.03, z], r: [-Math.PI / 2, 0, i], s: [0.3 + ((i * 0.362) % 1) * 0.7, 0.2 + ((i * 0.618) % 1) * 0.4, 1] }; }))); group.add(puddle);
    anim.push((t, w) => {
      const s = S(), k = bump(s, marks.water - 1, marks.water + 3, marks.top - 3, marks.top + 6);
      fallM.opacity = 0.7 * k; fallTex.offset.x = -t * 1.7;
      puddle.material.opacity = 0.26 * bump(s, marks.water - 6, marks.water + 2, marks.peak - 10, marks.peak);
      falls.forEach(({ q, spray }, i) => { q.visible = k > 0.02; spray.material.opacity = k * (0.35 + 0.12 * Math.sin(t * 8 + i * 2)); });
      const f = w.st?.flood, head = f === null || f === undefined ? -1 : (w.t - f) / 2.6;
      crest.visible = head >= 0 && head < 1.3 && flood.visible; if (!crest.visible) return;
      for (let i = 0; i < 110; i++) {
        const u = clamp(Math.min(head, 1) - ((i * 0.618) % 1) * 0.16), v = 0.08 + ((i * 0.381) % 1) * 0.84, p = sheet.at(u, v), up = Math.abs(Math.sin(t * 11 + i * 2.3));
        crest.setMatrixAt(i, mat4([p[0], p[1] + 0.1 + up * 0.35 * (i % 3), p[2]], [t * 5 + i, i, 0], [(1.2 + up) * (1.3 - head), (0.5 + up * 0.6) * (1.3 - head), (0.8 + up * 0.5) * (1.3 - head)]));
      }
      crest.instanceMatrix.needsUpdate = true;
    });
    // 上流の水の門。古い石の溝と、落ちてくる水
    const gate = [slab(0.4, 3.2, 0.5, [20.3, 1.4, -6.1]), slab(0.4, 3.2, 0.5, [16.4, 1.4, -7.6]), slab(2.6, 0.3, 0.5, [9.4, 1.5, 1.6])];
    group.add(joined(stone(gate, '#c87c68'), M.carve()));
    // 雨
    const drops = Array.from({ length: 260 }, (_, i) => [((i * 0.754877) % 1) * 18 - 9, (i * 0.569840) % 1, ((i * 0.362271) % 1) * 18 - 9]);
    const rain = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), basic('rain', { color: '#cfe0ff', transparent: true, opacity: 0.55 }), drops.length)); rain.frustumCulled = false; group.add(rain);
    const flash = sprite([14, 12, -14], 40, '#c8d8ff', 0); group.add(flash);
    anim.push((t, w) => {
      const k = bump(S(), marks.water - 5, marks.water, marks.top - 2, marks.top + 4);
      rain.visible = k > 0.03;
      flash.material.opacity = k * Math.max(0, Math.sin(t * 1.7) ** 60) * 0.8;
      if (!rain.visible) return;
      drops.forEach(([x, p, z], i) => { const f = (p + t * 1.3) % 1; rain.setMatrixAt(i, mat4([w.ball.x + x, w.ball.y + 8 - f * 10, w.ball.z + z], [0, 0, 0.14], i < drops.length * k ? 1 : 0)); });
      rain.instanceMatrix.needsUpdate = true;
    });
  },

  // ろうそく。夜、玉の通った順に灯る
  candles(kit) {
    const { group, anim, world } = kit, marks = this.marks, path = world.stage.path, r = rng(131);
    const cum = [0]; for (let i = 1; i < path.length; i++) cum[i] = cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    const tail = (x, z) => { let best = 1e9, s = 0; for (let i = 0; i < path.length - 1; i++) { if (cum[i] < marks.peak) continue; const [ax, az] = path[i], dx = path[i + 1][0] - ax, dz = path[i + 1][1] - az, l = dx * dx + dz * dz || 1, u = clamp(((x - ax) * dx + (z - az) * dz) / l), d = Math.hypot(x - ax - dx * u, z - az - dz * u); if (d < best) { best = d; s = cum[i] + u * Math.sqrt(l); } } return { d: best, s }; };
    const list = [];
    const push = (x, y, z, s, k = 1) => list.push({ x, y, z, s, h: (0.12 + r() * 0.2) * k, p: r() * TAU });
    // 樋の両縁
    const chute = world.level.sheets.find((q) => q.skin === 'chute');
    for (let i = 0; i <= 90; i++) for (const v of [0.01, 0.99]) { const [x, y, z] = chute.at(i / 90 * 0.97, v); push(x, y + 0.34, z, tail(x, z).s, 0.8); }
    for (let i = 0; i < 260; i++) {
      const u = r() * 0.95, [x, y, z] = chute.at(u, 0.5), a = r() * TAU, d = 1 + r() ** 2 * 4;
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      push(px, groundY(px, pz), pz, tail(x, z).s, 1.6);
    }
    // 広場: ゴールまでの道と、まわりの列
    for (let i = 0; i < 900 && list.length < 1050; i++) {
      const x = 0.3 + r() * 9.4, z = 0.3 + r() * 9.4, q = tail(x, z);
      if (q.d < 0.95 || Math.hypot(x - 4, z - 4) < 1.5) continue;
      push(x, 0, z, q.s);
    }
    // 広場の外の砂の上と、正面の階段
    for (let i = 0; i < 600 && list.length < 1250; i++) {
      const x = -4 + r() * 18, z = -4 + r() * 18; if ((x > -0.2 && x < 10.2 && z > -0.2 && z < 10.2) || x + z < -0.6 || (x > 9 && z < 4.6) || (x > 9 && z > 5.6 && z < 8.4) || (x + z > 17 && x > 7)) continue;
      push(x, -0.16, z, tail(x, z).s);
    }
    for (let i = -10; i <= 10; i++) for (let j = 0; j < 2; j++) { const u = i * 0.46, v = 1.45 - j * 0.45, x = -1.7 + (u + v) / Math.SQRT2, z = -1.7 + (v - u) / Math.SQRT2; push(x, 0.04 + j * 0.22, z, marks.end - 3, 0.9); }
    const wax = many(cyl(0.055, 0.06, 1, 6, true).translate(0, 0.5, 0), std('wax', { color: '#a87860', roughness: 0.6, emissive: lin('#140804') }), list.map((c) => ({ p: [c.x, c.y, c.z], s: [1, c.h, 1] })));
    const flame = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.055, 0), basic('flame', { color: '#ffd070', fog: false }), list.length));
    const glowQ = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.62), glow('cglow', '#ff8a30', 0.5, halo()), list.length));
    flame.frustumCulled = glowQ.frustumCulled = false; group.add(wax, flame, glowQ);
    const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.6, Math.PI / 4, 0, 'YXZ')), m = new THREE.Matrix4(), P = new THREE.Vector3(), K = new THREE.Vector3();
    anim.push((t, w) => {
      const s = w.st?.s ?? 0, night = s > marks.peak + 1;
      flame.visible = glowQ.visible = night; wax.visible = s > marks.peak - 10 || s < marks.siq ? s > marks.peak - 10 : false;
      if (!night) return;
      list.forEach((c, i) => {
        const on = w.done ? 1 : clamp((s + 2.2 - c.s) / 1.2), f = on * (1 + 0.16 * Math.sin(t * 9 + c.p)), y = c.y + c.h + 0.07;
        flame.setMatrixAt(i, mat4([c.x, y, c.z], null, [f * 0.8, f * 1.7, f * 0.8]));
        glowQ.setMatrixAt(i, m.compose(P.set(c.x, y + 0.02, c.z), face, K.setScalar(f)));
      });
      flame.instanceMatrix.needsUpdate = glowQ.instanceMatrix.needsUpdate = true;
    });
    // 流れ星。着いたら一筋
    const star = fx(mesh(new THREE.PlaneGeometry(5, 0.08), glow('shoot', '#e8f0ff', 0, halo()), false)); group.add(star);
    let t0 = -1;
    anim.push((t, w) => {
      if (!w.done) { t0 = -1; star.material.opacity = 0; return; }
      if (t0 < 0) t0 = t;
      const k = ((t - t0 - 0.6) % 4) / 0.9;
      star.material.opacity = k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
      star.position.set(-9 + k * 8, 17 - k * 3, 3 - k * 8); star.rotation.set(0, Math.PI / 4, -0.36, 'YXZ');
    });
  },

  // 遠くに重なる岩山
  far(kit) {
    const { group } = kit;
    const ridge = (pts, h, color, seed) => {
      const g = wallGeo(pts, 1, (x, z, s) => h + (vn(s * 0.16, seed) - 0.5) * h * 0.9 + (vn(s * 0.5, seed + 3) - 0.5) * 3, { cap: 3, amp: 2.6, step: 1.1, rise: 0.9, base: -1, tint: [lin(color), 0.74] });
      const m = mesh(g, M.rock(), false); group.add(m);
    };
    ridge([[-22, 40], [-22, 6], [-18, -14], [0, -26], [24, -30], [60, -28]], 14, '#6c4c80', 1);
    ridge([[-36, 50], [-36, 0], [-28, -30], [0, -40], [40, -44], [76, -36]], 20, '#54589c', 2);
    ridge([[60, -26], [66, -4], [70, 20]], 9, '#8a4c68', 4);
  },

  mood(t, w, env) {
    const tint = new THREE.Color();
    const { sun, fill, rim, haze, bloom, scene, camera } = env, marks = this.marks, s = w.st?.s ?? 0;
    let i = 0; const at = (k) => (TIMES[k][0] ? marks[TIMES[k][0]] : 0) + TIMES[k][1];
    while (i < TIMES.length - 2 && s > at(i + 1)) i++;
    const A = TIMES[i], B = TIMES[i + 1], k = smooth((s - at(i)) / (at(i + 1) - at(i)));
    const col = (n, out) => out.set(A[n]).lerp(tmp.set(B[n]), k);
    const num = (n) => mix(A[n], B[n], k);
    const u = this.dome.material.uniforms;
    col(2, u.top.value); col(3, u.mid.value); col(4, u.low.value); u.star.value = num(9); u.cloud.value = num(10);
    col(5, sun.color); sun.intensity = num(6);
    col(7, haze.color); scene.environmentIntensity = num(8);
    col(11, tint);
    for (const k of TINTED) { const m = made['m-' + k]; if (m) m.color.copy(m.userData.base ||= m.color.clone()).multiply(tint); }
    const night = smooth((s - marks.chute) / 14);
    const siq = bump(s, marks.siq - 2, marks.siq + 2, marks.exit - 5, marks.exit - 2.5);
    const reveal = bump(s, marks.exit - 5, marks.exit - 0.5, marks.plaza + 9, marks.plaza + 16);
    const home = smooth((s - (marks.home - 5)) / 8);
    const vista = bump(s, marks.top + 1, marks.top + 5, marks.chute + 2, marks.chute + 10);
    const pool = bump(s, marks.water + 4, marks.water + 9, marks.top - 1, marks.top + 3);
    rim.color.set('#ffb090').lerp(tmp.set('#7080ff'), night); rim.intensity = 0.7 + siq * 0.6 + night * 0.5;
    const dawn = 1 - smooth((s - (marks.siq - 14)) / 12);
    fill.color.set('#ff9a60').lerp(tmp.set('#4a64d0'), Math.max(dawn, night)); fill.groundColor.set('#60303c'); fill.intensity = siq * 0.35 + night * 0.25 + dawn * 0.9;
    bloom.strength = 0.42 + night * 0.28;
    haze.near = mix(mix(mix(20, 14, siq), 30, Math.max(reveal, home)), 17, vista); haze.far = mix(mix(62, 48, siq), 92, Math.max(reveal, home, vista)); haze.far = mix(haze.far, 72, vista);
    const open = 1 - smooth((s - 2) / 10);
    const elev = 0.98 - 0.5 * open - 0.28 * siq - 0.46 * reveal - 0.4 * home - 0.48 * vista - 0.1 * pool;
    const d = camera.position.length();
    camera.position.set(1, elev, 1).setLength(d);
    camera.fov = 30 - 4 * siq + 17 * reveal + 11 * home + 9 * vista + 4 * pool + 9 * open; camera.updateProjectionMatrix();
    camera.lookAt(0, 0.6 * siq + 4.3 * reveal + 5.2 * home + 0.5 * pool + 2.2 * vista + 2.6 * open, 0);
  },
  react() {},
};
