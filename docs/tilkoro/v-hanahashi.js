// だいだい色の花の道の見た目。花と蝶と紙の旗で、朝から夜明け前まで
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, FACE = Math.PI / 4;
const ORANGE = ['#ff8a12', '#ffa21f', '#f26a0a', '#ffb52c', '#e85a08'];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const pick = (r, l) => l[Math.floor(r() * l.length)];
const V3 = (p) => new THREE.Vector3(...p);

// 道の点と時の段（0 朝、1 昼、2 夕焼け、3 森の暮れ、4 ろうそくの夜、5 夜明け前）
const ROUTE = [[2.5, 22, 2.5, 0], [5, 22, 2.5, 0], [7.5, 21.3, 2, 0], [10, 20.8, 3.4, 0], [13, 20.4, 3, 0.2], [16, 19.9, 3, 0.3], [16, 19.9, 8, 0.6], [16, 19.9, 13.5, 0.8], [16, 20.3, 18, 1], [19.5, 20.3, 18.5, 1], [24, 19.4, 18.5, 1.2], [31, 18.3, 19, 1.4], [31, 17.3, 25.5, 1.6], [30.5, 16.3, 32, 1.8], [25.4, 15.7, 32.4, 2], [22.6, 15.2, 34.4, 2], [19.6, 14.7, 34, 2.2], [16.6, 14.3, 35.5, 2.6], [13, 14.3, 36, 3], [12.5, 13, 43, 3], [13, 13, 45, 3], [12, 19, 47.5, 3.2], [19, 19, 43, 3.4], [21.8, 19, 43.5, 3.7], [25, 18.2, 43.6, 4], [28, 17.5, 42, 4], [31.2, 16.8, 43.2, 4], [32.2, 16, 46.6, 4], [30.2, 15.2, 49.6, 4], [30.6, 14.4, 53, 4], [33.8, 13.7, 55.4, 4.2], [36.6, 13.2, 56.2, 4.6], [40, 13.2, 57, 5]];
const nearest = (x, z, y) => { let best = 1e9, q = ROUTE[0]; for (const p of ROUTE) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2 + (y === undefined ? 0 : 0.6 * (p[1] - y) ** 2); if (d < best) { best = d; q = p; } } return [q, Math.sqrt(best)]; };
const away = (x, z) => { let best = 1e9; for (let i = 1; i < ROUTE.length; i++) { const [ax, , az] = ROUTE[i - 1], [bx, , bz] = ROUTE[i], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1); best = Math.min(best, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return best; };
// 地面の高さ。道のそばは道より下げる
const noise = (x, z) => Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.27) + 0.4 * Math.sin(x * 0.83 + z * 0.61);
const heightAt = (x, z) => {
  let sum = 0, weight = 0, top = 1e9;
  for (const [px, py, pz] of ROUTE) { const d = Math.hypot(px - x, pz - z), k = 1 / (d * d * d + 1); sum += (py - 2.4) * k; weight += k; top = Math.min(top, py - 1.5 + Math.max(0, d - 4.2) * 0.7); }
  return Math.min(top, sum / weight + noise(x, z) * 0.55 * ease(2, 7, away(x, z)));
};

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.count * 2), 2));
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const block = (w, h, d, p, c, r) => tint(put(new THREE.BoxGeometry(w, h, d), p || [0, 0, 0], r), c || '#ffffff');
const pole = (r0, r1, h, p, c, k = 8, r) => tint(put(new THREE.CylinderGeometry(r0, r1, h, k), p, r), c);
const ball = (r, p, c, s, a = 10, b = 7) => tint(put(new THREE.SphereGeometry(r, a, b), p, null, s), c);
const cone = (r, h, p, c, k = 10) => tint(put(new THREE.ConeGeometry(r, h, k), p), c);
const joined = (list, m, shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
// 画面の区画ごとに分けて、見えない区画を描かない
const cellOf = (x, z) => Math.floor(0.7071 * (x - z) / 13) + ',' + Math.floor(0.4025 * (x + z) / 10);
const split = (list, m, shadow) => { const cell = {}; for (const g of list) { g.computeBoundingSphere(); const c = g.boundingSphere.center; (cell[cellOf(c.x, c.z)] ??= []).push(g); } return Object.values(cell).map((l) => joined(l, m, shadow)); };
const many = (g, m, list, live = false) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  if (live) o.frustumCulled = false; else o.computeBoundingSphere(); o.castShadow = false; o.receiveShadow = true; return o;
};
const spread = (g, m, list) => { const cell = {}; for (const q of list) (cell[cellOf(q.p[0], q.p[2])] ??= []).push(q); return Object.values(cell).map((l) => many(g, m, l)); };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// ───── 絵と材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size))));
const dot = (g, x, y, rx, ry, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
// 端で切れずにつながるように、まわりへも描く
const strew = (g, s, r, n, f) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, k = f.bind(null, r); for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) if (Math.abs(x + dx - s / 2) < s * 0.6 && Math.abs(y + dy - s / 2) < s * 0.6) k(x + dx, y + dy, i); } };
const fill = (g, s, c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
const flecks = (g, s, r, n, colors, rx, ry) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, a = r() * TAU, c = pick(r, colors); for (const dx of [0, x < 30 ? s : x > s - 30 ? -s : 0]) for (const dy of [0, y < 30 ? s : y > s - 30 ? -s : 0]) dot(g, x + dx, y + dy, rx, ry, a, c); } };
const TEX = {
  tiles: () => pic('tiles', 512, (g, s, r) => {
    fill(g, s, '#e9cfa8'); const n = 6, w = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = pick(r, ['#c96a3d', '#b95b34', '#d37c48', '#a94e30']); g.fillRect(i * w + 3, j * w + 3, w - 6, w - 6);
      if ((i + j) % 3 === 0) { const x = i * w + w / 2, y = j * w + w / 2; for (let k = 0; k < 8; k++) dot(g, x + Math.cos(k * TAU / 8) * 17, y + Math.sin(k * TAU / 8) * 17, 13, 6, k * TAU / 8, k & 1 ? '#f6e3bd' : '#2f8fa0'); dot(g, x, y, 9, 9, 0, '#ffb52c'); }
    }
  }),
  soil: () => pic('soil', 512, (g, s, r) => { fill(g, s, '#6e4a2c'); flecks(g, s, r, 700, ['#5a3a22', '#835a36', '#4a3020'], 8, 6); flecks(g, s, r, 420, ['#4f8a34', '#6ba83f', '#3c7030'], 17, 6); flecks(g, s, r, 260, ORANGE, 8, 5); }),
  cobble: () => pic('cobble', 512, (g, s, r) => { fill(g, s, '#6c5648'); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = (i + (j & 1) / 2) * s / 9, y = j * s / 9, c = pick(r, ['#d9b896', '#c8a07e', '#e4c9a4', '#b99478']); for (const dx of [0, s]) dot(g, x + dx + 4, y + 8, 25 + r() * 3, 23 + r() * 3, r(), c); } flecks(g, s, r, 120, ORANGE, 8, 4); }),
  petals: () => pic('petals', 512, (g, s, r) => { fill(g, s, '#d4560a'); for (let k = 0; k < 2600; k++) { const x = r() * s, y = r() * s, a = r() * TAU, c = pick(r, ORANGE); for (const dx of [0, x < 16 ? s : x > s - 16 ? -s : 0]) for (const dy of [0, y < 16 ? s : y > s - 16 ? -s : 0]) { dot(g, x + dx + 2, y + dy + 3, 13, 6.5, a, 'rgba(110,30,0,.45)'); dot(g, x + dx, y + dy, 13, 6, a, c); g.strokeStyle = 'rgba(255,225,130,.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + dx - Math.cos(a) * 9, y + dy - Math.sin(a) * 9); g.lineTo(x + dx + Math.cos(a) * 9, y + dy + Math.sin(a) * 9); g.stroke(); } } }),
  needles: () => pic('needles', 512, (g, s, r) => { fill(g, s, '#5a3d2a'); g.lineWidth = 2.2; for (let k = 0; k < 2400; k++) { const x = r() * s, y = r() * s, a = r() * TAU; g.strokeStyle = pick(r, ['#8a5f38', '#a5743f', '#3f4f2a', '#6e4a2c', '#b88a52']); for (const dx of [0, x < 24 ? s : x > s - 24 ? -s : 0]) for (const dy of [0, y < 24 ? s : y > s - 24 ? -s : 0]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * 20, y + dy + Math.sin(a) * 20); g.stroke(); } } flecks(g, s, r, 70, ORANGE, 7, 4); }),
  mat: () => pic('mat', 512, (g, s) => { const w = s / 16; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = (i + j) & 1; g.fillStyle = v ? '#d9b266' : '#c49a52'; g.fillRect(i * w, j * w, w, w); g.fillStyle = 'rgba(90,55,20,.35)'; for (let k = 1; k < 4; k++) g.fillRect(i * w + (v ? k * w / 4 : 0), j * w + (v ? 0 : k * w / 4), v ? 1.5 : w, v ? w : 1.5); } g.fillStyle = '#b3364f'; g.fillRect(0, s * 0.47, s, s * 0.06); }),
  plaster: () => pic('plaster', 256, (g, s, r) => { fill(g, s, '#ffffff'); flecks(g, s, r, 500, ['#efe6dc', '#e2d6ca', '#fffaf4'], 7, 5); }),
  wood: () => pic('wood', 256, (g, s, r) => { for (let i = 0; i < 6; i++) { g.fillStyle = pick(r, ['#b9844c', '#a8743f', '#c49258']); g.fillRect(0, i * s / 6, s, s / 6); g.fillStyle = '#5c3b1e'; g.fillRect(0, i * s / 6, s, 3); } g.strokeStyle = 'rgba(80,45,20,.4)'; for (let k = 0; k < 60; k++) { const y = r() * s, x = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + r() * 60, y + (r() - 0.5) * 4); g.stroke(); } }),
  turf: () => pic('turf', 256, (g, s, r) => { fill(g, s, '#d8d8d8'); flecks(g, s, r, 900, ['#ffffff', '#b4b4b4', '#f0f0f0', '#9c9c9c'], 6, 2.5); }),
  wing: () => pic('wing', 256, (g, s) => {
    // 右の羽。左端が胴の付け根
    g.clearRect(0, 0, s, s);
    const shape = () => { g.beginPath(); g.moveTo(2, 108); g.bezierCurveTo(50, 20, 170, -6, 250, 18); g.bezierCurveTo(262, 70, 200, 120, 140, 130); g.bezierCurveTo(222, 140, 214, 232, 140, 246); g.bezierCurveTo(72, 256, 24, 190, 2, 138); g.closePath(); };
    g.fillStyle = '#1a0c06'; shape(); g.fill();
    g.save(); shape(); g.clip();
    g.fillStyle = '#ff7a0a'; for (const [x, y, rx, ry, a] of [[70, 80, 58, 26, -0.5], [128, 54, 62, 20, -0.25], [150, 96, 46, 14, -0.1], [66, 165, 46, 26, 0.5], [120, 190, 46, 22, 0.35], [105, 148, 52, 13, 0.1]]) dot(g, x, y, rx, ry, a, '#ff7a0a');
    g.strokeStyle = '#1a0c06'; g.lineWidth = 6; for (const [x, y] of [[235, 25], [215, 80], [160, 125], [200, 190], [140, 235], [80, 225], [40, 190]]) { g.beginPath(); g.moveTo(4, 122); g.quadraticCurveTo(x * 0.45, y * 0.6 + 40, x, y); g.stroke(); }
    g.lineWidth = 22; shape(); g.stroke(); g.restore();
    for (const [x, y] of [[238, 26], [243, 50], [225, 76], [198, 100], [168, 118], [210, 17], [178, 11], [193, 178], [188, 206], [166, 232], [132, 241], [100, 238], [68, 218], [43, 190]]) dot(g, x, y, 4.5, 4.5, 0, '#fff6e0');
  }),
  glow: () => pic('glow', 128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#ffffff'); q.addColorStop(0.25, '#777777'); q.addColorStop(1, '#000000'); fill(g, s, q); }),
  flag: () => pic('flag', 256, (g, s) => {
    g.clearRect(0, 0, s, s); g.fillStyle = '#ffffff'; g.fillRect(6, 4, s - 12, s - 36);
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(26 + i * 41, s - 32, 20.5, 0, Math.PI); g.fill(); }
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 8; k++) dot(g, 128 + Math.cos(k * TAU / 8) * 52, 112 + Math.sin(k * TAU / 8) * 52, 26, 11, k * TAU / 8, '#000');
    dot(g, 128, 112, 20, 20, 0, '#000'); for (let i = 0; i < 9; i++) { dot(g, 24 + i * 26, 22, 9, 9, 0, '#000'); dot(g, 24 + i * 26, 198, 9, 9, 0, '#000'); }
    for (let i = 1; i < 6; i++) { dot(g, 24, 22 + i * 30, 9, 9, 0, '#000'); dot(g, 232, 22 + i * 30, 9, 9, 0, '#000'); } g.globalCompositeOperation = 'source-over';
  }),
};
const std = (k, o) => once('m-' + k, () => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.85 }, typeof o === 'function' ? o() : o)));
const M = {
  floor: () => std('floor', () => ({ map: TEX.tiles(), roughness: 0.55 })),
  lawn: () => std('lawn', () => ({ map: TEX.soil(), roughness: 0.95 })),
  table: () => std('table', () => ({ map: TEX.cobble(), roughness: 0.8 })),
  petal: () => std('petal', () => ({ map: TEX.petals(), bumpMap: TEX.petals(), bumpScale: 2.5, roughness: 0.7, emissive: lin('#ff6a10'), emissiveMap: TEX.petals(), emissiveIntensity: 0.06 })),
  straw: () => std('straw', () => ({ map: TEX.needles(), roughness: 0.95 })),
  bed: () => std('bed', () => ({ map: TEX.mat(), roughness: 0.75 })),
  side: () => std('side', () => ({ map: TEX.plaster(), color: '#a4663c', vertexColors: false, side: THREE.DoubleSide })),
  paint: () => std('paint', { roughness: 0.7 }),
  wood: () => std('wood', () => ({ map: TEX.wood(), roughness: 0.6 })),
  wall: () => std('wall', () => ({ map: TEX.plaster(), roughness: 0.85 })),
  turf: () => std('turf', () => ({ map: TEX.turf(), roughness: 1 })),
  flower: () => std('flower', { vertexColors: false, roughness: 0.65, emissive: lin('#c4480a'), emissiveIntensity: 0.22, flatShading: true }),
  petalBit: () => std('bit', { vertexColors: false, roughness: 0.6, side: THREE.DoubleSide, emissive: lin('#d85408'), emissiveIntensity: 0.18 }),
  nightBit: () => std('night', { vertexColors: false, roughness: 0.6, side: THREE.DoubleSide, emissive: lin('#ff6a08'), emissiveIntensity: 0.2 }),
  window: () => once('window', () => new THREE.MeshStandardMaterial({ color: '#3b2a40', emissive: lin('#ffb54a'), emissiveIntensity: 0.15, roughness: 0.3 })),
  water: () => once('water', () => new THREE.MeshStandardMaterial({ color: '#2f8f98', roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.93 })),
};

// ───── 花と花びら
const marigold = () => once('marigold', () => mergeGeometries([[0.13, 0.55, 0, 0], [0.085, 0.8, 0.055, 0.5]].map(([r, h, y, a]) => { const g = new THREE.IcosahedronGeometry(r, 0), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), Y = A.getY(i), z = A.getZ(i), k = 1 + 0.28 * Math.sin(x * 71) * Math.sin(z * 67 + Y * 53); A.setXYZ(i, x * k, Y * h * k, z * k); } g.rotateY(a); g.translate(0, y, 0); return g; })));
const bud = () => once('bud', () => new THREE.IcosahedronGeometry(0.13, 0).scale(1, 0.6, 1));
const petalGeo = () => once('petalGeo', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.11, 0.05, 0.025, 0, 0, 0.008, 0.11, 0, 0, -0.11, 0, 0.008, 0.11, -0.05, 0.02, 0], 3)); g.computeVertexNormals(); return g; });
const bloomAt = (list, r, x, y, z, s = 1, c) => list.push({ p: [x, y, z], r: [(r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5], s: s * (0.75 + r() * 0.5), c: c || pick(r, ORANGE) });
const bitAt = (list, r, x, y, z, s = 1) => list.push({ p: [x, y, z], r: [(r() - 0.5) * 0.7, r() * TAU, (r() - 0.5) * 0.7], s: s * (0.7 + r() * 0.6), c: pick(r, ORANGE) });

// ───── 蝶。羽ばたきは頂点で、居場所は行列で動かす
const clock = { value: 0 };
// 森で飛び立つ間、低い位置から見上げる度合い
const view = { low: 0, was: 0 };
const butterflyGeo = () => {
  const g = new THREE.BufferGeometry(), p = [], uv = [];
  for (const s of [-1, 1]) for (const [x, z, u, v] of [[0, -0.5, 0, 1], [1, -0.5, 1, 1], [1, 0.5, 1, 0], [0, -0.5, 0, 1], [1, 0.5, 1, 0], [0, 0.5, 0, 0]]) { p.push(s * x * 0.5, 0, z * 0.62); uv.push(u, v); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(12).fill([0, 1, 0]).flat(), 3)); return g;
};
const wingMat = () => once('wingMat', () => {
  const m = new THREE.MeshStandardMaterial({ map: TEX.wing(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, emissive: lin('#ffffff'), emissiveMap: TEX.wing(), emissiveIntensity: 0.7 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock;
    s.vertexShader = 'attribute vec3 flap;uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fa=flap.x+flap.y*sin(uT*flap.z+float(gl_InstanceID)*2.4);transformed.y+=abs(transformed.x)*sin(fa);transformed.x*=cos(fa);');
  };
  return m;
});
const swarm = (n) => {
  const g = butterflyGeo().clone(), f = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('flap', f);
  const o = new THREE.InstancedMesh(g, wingMat(), n); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; return o;
};
const flapOf = (o, i, base, amp, rate) => o.geometry.attributes.flap.setXYZ(i, base, amp, rate);

// ───── 小物
const person = (x, y, z, shirt, a = 0) => [cone(0.34, 0.8, [0, 0.4, 0], shirt, 9), ball(0.17, [0, 0.93, 0], '#c98a62'), pole(0.36, 0.36, 0.03, [0, 1.06, 0], '#e8c77a', 12), cone(0.18, 0.2, [0, 1.17, 0], '#e8c77a', 10), block(0.2, 0.18, 0.2, [0.3, 0.5, 0.12], '#a8743f')].map((g) => put(g, [x, y, z], [0, a, 0]));
const house = (walls, glass, x, y, z, w, h, d, color, flat, roof = '#c4532f') => {
  walls.push(block(w, h + 1.2, d, [x, y + (h - 1.2) / 2, z], color), block(w + 0.04, 0.3, d + 0.04, [x, y + 0.15, z], '#8a4a4a'));
  if (flat) walls.push(block(w + 0.22, 0.2, d + 0.22, [x, y + h + 0.1, z], '#f2e2c4'));
  else for (const s of [-1, 1]) walls.push(block(w + 0.3, 0.12, d * 0.66, [x, y + h + d * 0.17, z + s * d * 0.24], roof, [s * 0.6, 0, 0]));
  // 手前の 2 面に戸と窓
  walls.push(block(0.5, 0.9, 0.06, [x - w * 0.2, y + 0.45, z + d / 2 + 0.02], '#4a2a1c'), block(0.7, 0.1, 0.12, [x + w * 0.22, y + h * 0.4, z + d / 2 + 0.04], '#f2e2c4'));
  glass.push(block(0.46, 0.46, 0.05, [x + w * 0.22, y + h * 0.62, z + d / 2 + 0.02]), block(0.05, 0.46, 0.46, [x + w / 2 + 0.02, y + h * 0.6, z - d * 0.15]));
};
const fir = (green, x, y, z, h, r) => {
  green.push(pole(0.09, 0.2, h * 0.6, [x, y + h * 0.3, z], '#6a4330', 7));
  for (let k = 0; k < 5; k++) { const q = k / 5; green.push(cone(h * 0.23 * (1 - q * 0.72), h * 0.3, [x + (r() - 0.5) * 0.08, y + h * (0.3 + q * 0.68), z], pick(r, ['#3a7258', '#4a8a5c', '#2c5e50']), 9)); }
};
const picado = (flags, lines, a, b, n, sag, r) => {
  const pts = []; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2); pts.push([mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t), mix(a[2], b[2], t)]); }
  lines.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), n * 3, 0.018, 4), '#f4ead0'));
  const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) { const p = pts[i * 2 + 1]; flags.push({ p: [p[0], p[1] - 0.29, p[2]], yaw, c: pick(r, ['#ff5fa2', '#35c7d0', '#ffd23d', '#8a5cff', '#ff7a1a', '#58c95a']) }); }
  for (const q of [a, b]) lines.push(pole(0.05, 0.07, 6, [q[0], q[1] - 2.9, q[2]], '#8a5c34', 7));
};

// 町の石畳。地面に沿わせ、ふちは不ぞろいに
const paving = (add, floors) => {
  const g = new THREE.PlaneGeometry(34, 30, 46, 40).rotateX(-Math.PI / 2).translate(25, 0, 23.5), A = g.attributes.position, col = new Float32Array(A.count * 3), c = new THREE.Color(), r = rng(17);
  for (let i = 0; i < A.count; i++) {
    const x = A.getX(i), z = A.getZ(i), edge = Math.min(x - 8, 42 - x, z - 8.5, 38.5 - z, (x + 2 * z - 32) * 0.5) + noise(x * 2.1, z * 2.1) * 1.6, under = floors.some(([a, b, c2, d]) => x > a && x < c2 && z > b && z < d);
    A.setY(i, heightAt(x, z) + (edge > 0.6 && !under ? 0.07 : -0.5));
    c.set(pick(r, ['#c8b8d8', '#b8b4d0', '#d8c0b0', '#a8b0d0'])).toArray(col, i * 3); g.attributes.uv.setXY(i, x / 3.2, z / 3.2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, std('pave', { map: TEX.cobble(), roughness: 0.85 })); o.receiveShadow = true; add(o);
};

const MOVER = {
  boat(m, kit) {
    const g = new THREE.Group(), wood = [], r = rng(31), fl = [];
    wood.push(block(2.2, 0.16, 2.2, [0, -0.08, 0]), block(2.3, 0.34, 2.02, [0, -0.33, 0], '#c23b4e'), block(1.9, 0.2, 1.7, [0, -0.55, 0], '#2f8fa0'));
    for (const x of [-1.16, 1.16]) wood.push(block(0.12, 0.16, 2.34, [x, -0.2, 0], '#ffd23d'));
    g.add(joined(wood, M.wood()));
    for (const [n, [x, z]] of Object.entries({ n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] })) {
      const wall = new THREE.Group(), list = []; let k = 1;
      for (let i = -2; i <= 2; i++) list.push(block(0.08, 0.42, 0.08, [x ? 0 : i * 0.5, 0.21, x ? i * 0.5 : 0], '#f4e2b8'));
      list.push(block(x ? 0.1 : 2.2, 0.08, x ? 2.2 : 0.1, [0, 0.44, 0], '#ff7a1a'));
      wall.add(joined(list, M.paint())); wall.position.set(x * 1.06, 0, z * 1.06); g.add(wall);
      kit.anim.push(() => { k += ((m.open.includes(n) ? 0.04 : 1) - k) * 0.25; wall.scale.y = k; });
    }
    for (let i = 0; i < 90; i++) { const sx = r() < 0.5 ? -1 : 1, sz = r() < 0.5 ? -1 : 1; bloomAt(fl, r, sx * (0.95 + r() * 0.35), 0.02 + r() * 0.22, sz * (0.95 + r() * 0.35), 1.1); }
    g.add(many(marigold(), M.flower(), fl));
    kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); });
    return g;
  },
  bread(m, kit) { // 貝の模様の甘いパンを積んだ籠
    const list = [pole(0.36, 0.28, 0.24, [0, 0.12, 0], '#b07a3a', 14)];
    for (const [x, y, z, s] of [[0, 0.33, 0, 1], [0.16, 0.26, 0.14, 0.7], [-0.17, 0.26, -0.1, 0.7]]) { const g = new THREE.SphereGeometry(0.24 * s, 16, 9); put(g, [x, y, z], null, [1, 0.66, 1]); list.push(paintBy(g, (a, b) => (b > y + 0.04 && Math.sin((Math.atan2(a - x, 1e-3 + b - y) * 7)) > 0.2 ? '#f8d9a0' : '#c8803c'))); }
    return bumpOf(m, kit, list);
  },
  jar(m, kit) {
    const list = [ball(0.32, [0, 0.3, 0], '#b85c34', [1, 0.95, 1], 14, 10), pole(0.19, 0.16, 0.14, [0, 0.58, 0], '#a04a28', 12)], o = bumpOf(m, kit, list), r = rng(5), fl = [];
    for (let i = 0; i < 22; i++) bloomAt(fl, r, (r() - 0.5) * 0.36, 0.66 + r() * 0.14, (r() - 0.5) * 0.36);
    o.add(many(marigold(), M.flower(), fl)); return o;
  },
  cart(m, kit) {
    const list = [block(0.56, 0.2, 0.56, [0, 0.26, 0], '#a8743f')]; for (const x of [-0.32, 0.32]) list.push(tint(put(new THREE.TorusGeometry(0.15, 0.04, 6, 16), [x, 0.16, 0], [0, Math.PI / 2, 0]), '#3c2414'));
    const o = bumpOf(m, kit, list), r = rng(9), fl = [];
    for (let i = 0; i < 30; i++) bloomAt(fl, r, (r() - 0.5) * 0.46, 0.4 + r() * 0.18, (r() - 0.5) * 0.46);
    o.add(many(marigold(), M.flower(), fl)); return o;
  },
};
const bumpOf = (m, kit, list) => {
  const o = new THREE.Group(); o.add(joined(list, M.paint()));
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  return o;
};

export default {
  ground: 7, dust: [0.12, 0.7, '#ffd08a'], skirt: 1.1,
  floor: { main: ['#ffffff', '#f6ead8'], lawn: ['#ffffff', '#e2d2c0'], table: ['#ffffff', '#f2e4d2'], petal: ['#e8d0c0', '#d0b0a0'], straw: ['#a8c488', '#8ca874'], bed: ['#ffffff', '#f4e6cc'] },
  trim: null, rail: { color: '#8a5c34', roughness: 0.6 },
  mat: (n) => (M[{ main: 'floor', road: 'petal', night: 'petal', furrow: 'lawn' }[n] || n] || M.floor)(),
  side: () => M.side(),
  paint(s, u, v) {
    const e = Math.abs(v - 0.5) * 2;
    if (s.skin === 'furrow') return Math.sin(v * Math.PI * 9) > 0.55 ? '#8a6a58' : e > 0.82 ? '#ffc27a' : '#ffffff';
    return e > 0.72 ? '#e8924a' : Math.sin(u * 37 + v * 9) * Math.sin(u * 13 - v * 21) > 0.5 ? '#ffd9a0' : '#ffffff';
  },
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  rails(list) { // 低い木の柵に花の首飾り
    const wood = [], fl = [], r = rng(17), g = new THREE.Group();
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.1));
      for (let i = 0; i <= n; i++) wood.push(pole(0.07, 0.085, h * 2.1, [-L / 2 + i * L / n, 0, 0], '#8a5c34', 7).applyMatrix4(X));
      wood.push(block(L, 0.07, 0.07, [0, h * 0.55, 0], '#a8743f').applyMatrix4(X));
      for (let x = -L / 2; x <= L / 2; x += 0.17) { const k = ((x + L / 2) / (L / n)) % 1, p = V3([x, h - 0.02 - Math.sin(k * Math.PI) * 0.14, 0]).applyMatrix4(X); bloomAt(fl, r, p.x, p.y, p.z, 0.72); }
    }
    if (!wood.length) return g;
    g.add(...split(wood, M.paint(), true), ...spread(bud(), M.flower(), fl)); return g;
  },
  float(f, kit) { // 蝶の風。柱の中を羽が回りながら昇る
    const n = 260, o = swarm(n), r = rng(61), seed = Array.from({ length: n }, () => [r() * TAU, r(), 0.5 + r() * 2.9, 0.16 + r() * 0.3, 0.6 + r() * 0.8]), h = f.y0 - f.y1, cx = f.x + f.w / 2, cz = f.z + f.d / 2, c = new THREE.Color();
    seed.forEach((q, i) => { o.setColorAt(i, c.set(pick(r, ['#ffffff', '#ffe0b0', '#ffc890']))); flapOf(o, i, 0.45, 0.75, 14 + q[4] * 6); });
    kit.anim.push((t) => {
      seed.forEach(([a, k, q, v, s], i) => { const up = (k + t * v * 0.6) % 1, A = a + t * (0.6 + v), R = q * (0.55 + 0.45 * up); O.position.set(cx + Math.cos(A) * R, f.y1 + up * h, cz + Math.sin(A) * R); O.rotation.set(-0.35, -A, 0.2 * Math.sin(t + i)); O.scale.setScalar(0.62 * s * ease(0, 0.12, up) * ease(1, 0.85, up) + 0.001); O.updateMatrix(); o.setMatrixAt(i, O.matrix); });
      o.instanceMatrix.needsUpdate = true;
    });
    return o;
  },
  check(c, i, kit) { // 通ると灯るろうそくと花
    const g = new THREE.Group(), r = rng(i + 3), fl = [], x = c.x + 0.3, z = c.z + 0.3, y = c.h;
    g.add(joined([pole(0.2, 0.15, 0.3, [x, y + 0.15, z], '#b85c34', 12), pole(0.09, 0.09, 0.5, [x, y + 0.52, z], '#fff2d8', 10)], M.paint()));
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; bloomAt(fl, r, x + Math.cos(a) * 0.22, y + 0.3, z + Math.sin(a) * 0.22, 0.9); }
    g.add(many(marigold(), M.flower(), fl));
    const lit = new THREE.MeshBasicMaterial({ color: '#000' }), halo = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#000', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }))), flame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 8), lit);
    flame.position.set(x, y + 0.94, z); halo.position.copy(flame.position); halo.quaternion.copy(FACING); g.add(flame, halo);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lit.color.setRGB(4 * k + 0.05, 2.2 * k + 0.03, 0.6 * k); halo.material.color.setRGB(0.9 * k, 0.45 * k, 0.1 * k); flame.scale.y = 1 + 0.15 * Math.sin(t * 9 + i); });
    return g;
  },
  goal(G, kit) { // 花と灯の食卓と、家族の人形の後ろ姿。灯がともり、蝶が 1 匹とまる
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, y = G.h, wood = [], paint = [], fl = [], trim = [], r = rng(23);
    const tx = x + 0.1, tz = z - 2.55, top = y + 1.02;
    wood.push(block(3.8, 0.16, 1.7, [tx, top - 0.1, tz]));
    for (const [a, b] of [[-1.7, -0.7], [1.7, -0.7], [-1.7, 0.7], [1.7, 0.7]]) wood.push(block(0.18, 0.86, 0.18, [tx + a, y + 0.43, tz + b]));
    wood.push(block(2.8, 0.5, 0.6, [tx, top + 0.25, tz - 0.5]));
    paint.push(block(3.5, 0.03, 1.75, [tx, top, tz], '#d8486a'), block(3.5, 0.5, 0.03, [tx, top - 0.24, tz + 0.88], '#d8486a'), block(0.9, 0.035, 1.77, [tx, top + 0.003, tz], '#2f8fa0'), block(0.9, 0.5, 0.035, [tx, top - 0.24, tz + 0.882], '#2f8fa0'), block(2.85, 0.04, 0.65, [tx, top + 0.52, tz - 0.5], '#f6efe0'));
    // 甘いパンと果物
    for (const [a, b] of [[-0.95, 0.4], [0.05, 0.5], [1.1, 0.35]]) { paint.push(pole(0.42, 0.34, 0.07, [tx + a, top + 0.05, tz + b], '#f6efe0', 16)); for (const [da, db, s2] of [[-0.14, 0, 0.24], [0.18, 0.05, 0.2], [0.02, -0.18, 0.18]]) { paint.push(ball(s2, [tx + a + da, top + 0.16, tz + b + db], '#d8883a', [1, 0.62, 1], 12, 7)); paint.push(ball(s2 * 0.4, [tx + a + da, top + 0.16 + s2 * 0.55, tz + b + db], '#ffe2a8', [1, 0.4, 1], 8, 4)); } }
    for (const [a, b] of [[-1.5, -0.05], [1.55, 0]]) { for (const [da, dy, db] of [[-0.14, 0, 0], [0.14, 0, 0.05], [0, 0, -0.18], [0, 0.2, -0.02]]) paint.push(ball(0.15, [tx + a + da, top + 0.16 + dy, tz + b + db], '#ff8a1a', null, 10, 6)); for (let k = 0; k < 3; k++) paint.push(tint(put(new THREE.TorusGeometry(0.22, 0.065, 6, 10, 2), [tx + a + 0.05, top + 0.1, tz + b + 0.22 + k * 0.09], [-Math.PI / 2, 0, 0.6]), '#ffd23d')); }
    for (const a of [-0.55, 0.6]) paint.push(pole(0.12, 0.1, 0.34, [tx + a, top + 0.19, tz - 0.05], '#3a6ab0', 10));
    // 花の輪と花束
    for (let i = 0; i < 230; i++) { const a = i / 230 * TAU * 3; bloomAt(fl, r, tx + Math.cos(a) * 1.15 + (r() - 0.5) * 0.2, y + 2.65 + Math.sin(a) * 1.05 + (r() - 0.5) * 0.2, tz - 0.8 + (i % 3) * 0.08, 1.35, i % 11 ? undefined : '#fff0c8'); }
    for (const a of [-1.25, 1.25]) { paint.push(pole(0.2, 0.14, 0.45, [tx + a, top + 0.75, tz - 0.5], '#b85c34', 12)); for (let i = 0; i < 30; i++) bloomAt(fl, r, tx + a + (r() - 0.5) * 0.6, top + 1.1 + r() * 0.35, tz - 0.5 + (r() - 0.5) * 0.4, 1.3); }
    for (let i = 0; i < 90; i++) bloomAt(trim, r, tx - 2 + r() * 4, y + 0.08, tz + 0.95 + r() * 0.4, 1.1);
    // ろうそく
    const wicks = [];
    for (const [a, h, b] of [[-0.75, 0.5, -0.5], [-0.35, 0.34, -0.5], [0.4, 0.4, -0.5], [0.8, 0.55, -0.5], [-1.15, 0.36, 0.6], [-0.45, 0.46, 0.15], [0.5, 0.3, 0.2], [1.6, 0.42, 0.55]]) { const base = top + (b < -0.3 ? 0.54 : 0.02); paint.push(pole(0.075, 0.085, h, [tx + a, base + h / 2, tz + b], '#fff2d8', 8)); wicks.push([tx + a, base + h + 0.11, tz + b]); }
    for (const [a, b] of [[-2.2, 0.4], [-2.35, 1.3], [2.25, 0.3], [2.4, 1.2]]) { paint.push(pole(0.14, 0.11, 0.24, [tx + a, y + 0.12, tz + b], '#b85c34', 10), pole(0.07, 0.07, 0.5, [tx + a, y + 0.45, tz + b], '#fff2d8', 8)); wicks.push([tx + a, y + 0.82, tz + b]); }
    const flame = many(new THREE.ConeGeometry(0.065, 0.22, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1) }), wicks.map((p) => ({ p })));
    const halos = fx(many(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#6a380c', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), wicks.map((p) => ({ p: [0, 0, 0] }))));
    wicks.forEach((p, i) => { O.position.set(...p); O.quaternion.copy(FACING); O.scale.setScalar(1); O.updateMatrix(); halos.setMatrixAt(i, O.matrix); }); O.rotation.set(0, 0, 0);
    // 家族の人形。食卓を向いて座り、こちらには背中
    for (const [dx, dz, s2, shawl, hair] of [[-1.75, 1.45, 1.15, '#3f5cb0', '#2a1a14'], [-0.95, 1.55, 0.8, '#f2b42c', '#3a2418'], [1.7, 1.45, 1.1, '#c86ab0', '#c8c0bc']]) {
      const px = tx + dx, pz = tz + dz;
      paint.push(pole(0.42 * s2, 0.46 * s2, 0.12, [px, y + 0.06, pz], '#8a5c34', 12), cone(0.46 * s2, 0.95 * s2, [px, y + 0.55 * s2, pz], shawl, 14), cone(0.33 * s2, 0.34 * s2, [px, y + 0.8 * s2, pz + 0.01], '#fbf0dc', 14), ball(0.26 * s2, [px, y + 1.15 * s2, pz], hair, null, 12, 8), ball(0.13 * s2, [px, y + 1.05 * s2, pz + 0.24 * s2], hair, [0.8, 1.6, 0.8], 8, 6));
    }
    // 壁。戸口は道の来る側
    const wx = G.x - 0.2;
    for (const [a, b, h] of [[53, 54.3, 2.5], [58.7, 60.2, 0.7]]) paint.push(block(0.3, h, b - a, [wx, y + h / 2, (a + b) / 2], '#e8a43c'), block(0.34, 0.4, b - a, [wx, y + 0.2, (a + b) / 2], '#4aa8d8'), block(0.4, 0.14, b - a, [wx, y + h + 0.06, (a + b) / 2], '#c4532f'));
    for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI; for (let k = 0; k < 3; k++) bloomAt(trim, r, wx + (r() - 0.5) * 0.25, y + 1.5 + Math.sin(a) * 1.5 + (r() - 0.5) * 0.15, 56.5 - Math.cos(a) * 2.25 + (r() - 0.5) * 0.2, 1.1); }
    for (const s2 of [-1, 1]) for (let i = 0; i < 24; i++) bloomAt(trim, r, wx + (r() - 0.5) * 0.2, y + r() * 1.5, 56.5 + s2 * 2.25 + (r() - 0.5) * 0.18, 1.1);
    const spill = fx(new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#9a5a1c', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }))); spill.position.set(wx - 0.4, y + 0.1, 56.5);
    const light = new THREE.PointLight('#ffb060', 22, 11, 1.6); light.position.set(tx + 0.5, y + 3, tz + 1.7);
    g.add(joined(wood, M.wood()), joined(paint, M.paint()), many(marigold(), M.flower(), fl), many(bud(), M.flower(), trim.map((q) => ({ ...q, s: q.s * 1.35 }))), flame, halos, spill, light);
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.5, 0.3) }))); ring.position.set(x, y + 0.06, z); g.add(ring);
    const one = swarm(1); one.setColorAt(0, new THREE.Color('#ffffff')); g.add(one);
    let k = 0;
    kit.anim.push((t, w) => {
      const near = w.cleared || Math.hypot(w.ball.x - x, w.ball.z - z) < 3.5; k = clamp(k + (near ? 0.006 : -0.05), 0, 1);
      const q = ease(0, 1, k), a = (1 - q) * 9;
      O.position.set(tx + 0.75 - (1 - q) * 3 + Math.cos(a) * (1 - q), top + 0.42 + (1 - q) * 3.2, tz + 0.65 + Math.sin(a) * (1 - q)); O.rotation.set(0, FACE + a, 0); O.scale.setScalar(1.15); O.updateMatrix(); one.setMatrixAt(0, O.matrix); one.instanceMatrix.needsUpdate = true;
      flapOf(one, 0, q > 0.98 ? 0.55 : 0.45, q > 0.98 ? 0.45 : 0.8, q > 0.98 ? 2 : 15); one.geometry.attributes.flap.needsUpdate = true;
      flame.scale.y = 1; ring.scale.setScalar(1 + 0.05 * Math.sin(t * 2.4)); light.intensity = 22 + 2 * Math.sin(t * 7);
    });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#ffe2b0'], [0.3, '#ffb878'], [0.5, '#e8785c'], [0.66, '#8a4a7c'], [1, '#1f1a52']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 12; k++) glow(r() * W, H * (0.1 + r() * 0.4), W * (0.04 + r() * 0.1), '255,236,208', 0.7, 0.5);
  },
  mood: (() => {
    const col = (...a) => a.map((c) => lin(c));
    const HAZE = col('#d4e2e0', '#c8dfe8', '#b8748c', '#5a6488', '#181648', '#322e6c'), SUN = col('#fff0d8', '#fff4e4', '#ffd4b4', '#fff0e4', '#8c9cff', '#b4b0ff'), LAND = col('#e8f6ff', '#ffffff', '#c8a8b8', '#b8c8d0', '#46509c', '#6668ac');
    const POW = [3, 3.2, 2.7, 3.1, 1.05, 1.3], ENV = [0.7, 0.75, 0.6, 0.75, 0.32, 0.42], GLOW = [0.2, 0.18, 0.24, 0.22, 0.55, 0.45], c = new THREE.Color();
    let p = 0;
    return (t, w, { sun, fill, haze, bloom, scene, camera, ball: b, dt }) => {
      clock.value = t; const to = nearest(b.position.x, b.position.z, b.position.y)[0][3];
      p += (to - p) * clamp((dt || 0.016) * 1.5, 0.02, 1);
      const i = Math.min(4, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f), two = (a, o) => o.copy(a[i]).lerp(a[i + 1], f);
      two(HAZE, haze.color); two(SUN, sun.color); sun.intensity = at(POW); if (scene) scene.environmentIntensity = at(ENV); if (bloom) bloom.strength = at(GLOW);
      M.turf().color.copy(two(LAND, c)); M.wall().color.copy(c).lerp(lin('#ffffff'), 0.25);
      const night = ease(3.2, 4, p) * ease(5.6, 4.2, p);
      M.window().emissiveIntensity = 0.15 + 2.4 * ease(2, 3.8, p); M.nightBit().emissiveIntensity = 0.2 + 1.5 * night; M.petal().emissiveIntensity = 0.03 + 0.22 * ease(3, 4, p);
      // 町は青紫の影
      if (fill) { fill.color.set('#5a78ff'); fill.intensity = 1.5 * ease(0.6, 1, p) * ease(2.6, 1.9, p); }
      // ろうそくの丘では引いて、道の先の灯りまで見せる。家では寄る
      const home = ease(7, 3, Math.hypot(b.position.x - 39.5, b.position.z - 56.5));
      const wide = mix(30 + 13 * ease(3.6, 4, p) * ease(4.45, 4.05, p) - 9 * ease(4.15, 4.6, p) + 4 * view.low, 18, home);
      if (view.low > 0.001 || view.was > 0.001) { const d = camera.position.length(); camera.position.set(1, 0.98 + 0.55 * view.low, 1).setLength(d); camera.lookAt(0, 0, 0); view.was = view.low; }
      if (Math.abs(camera.fov - wide) > 0.01) { camera.fov += (wide - camera.fov) * 0.04; camera.updateProjectionMatrix(); }
    };
  })(),
  build(kit) {
    const { group, anim } = kit, r = rng(91);
    const add = (...o) => group.add(...o), walls = [], glass = [], paint = [], woods = [], green = [], flowers = [], bits = [], night = [], flags = [], lines = [], clear = (x, z, d) => away(x, z) > d;
    const inBox = (x, z, a, b, c, d) => x > a && x < c && z > b && z < d;
    const floors = [[0, 0, 5, 5], [12, 1, 19, 16], [13, 15, 20, 21], [20, 17, 33, 20], [29, 17, 33, 30], [28, 30, 33, 35], [9, 32, 17, 40], [9, 40, 16, 49], [16, 40, 22, 46], [36, 53, 43, 60]];
    const free = (x, z, d) => clear(x, z, d) && !floors.some(([a, b, c, e]) => inBox(x, z, a - 0.6, b - 0.6, c + 0.6, e + 0.6));
    // 地面
    const G = new THREE.PlaneGeometry(128, 148, 56, 64).rotateX(-Math.PI / 2).translate(12, 0, 34), A = G.attributes.position, col = new Float32Array(A.count * 3), c = new THREE.Color(), LANDS = ['#8aa640', '#c29a5c', '#8c7456', '#3c5440', '#40604c', '#586a50'];
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i), z = A.getZ(i); A.setY(i, Math.max(7.2, heightAt(x, z)));
      const p = nearest(x, z)[0][3], k = Math.min(4, Math.floor(p)); c.set(LANDS[k]).lerp(lin(LANDS[k + 1]), p - k);
      const n = noise(x * 2.3, z * 2.3); if (n > 0.5) c.lerp(lin('#e8922c'), (n - 0.5) * (p < 0.7 ? 1.4 : 0.45)); else if (n < -0.4) c.multiplyScalar(0.82);
      c.toArray(col, i * 3); G.attributes.uv.setXY(i, x / 3.5, z / 3.5);
    }
    G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.computeVertexNormals();
    const land = new THREE.Mesh(G, M.turf()); land.receiveShadow = true; add(land);
    // 草むらと野の花を地面じゅうに
    const tufts = [], wild = [];
    for (let i = 0; i < 2600; i++) { const x = -12 + r() * 64, z = -12 + r() * 84; if (!free(x, z, 2.1) || inBox(x, z, 9, 9, 41, 37)) continue; const y = heightAt(x, z), p = nearest(x, z)[0][3]; tufts.push({ p: [x, y + 0.1, z], r: [0, r() * 3, 0], s: 0.5 + r() * 0.8, c: pick(r, p < 2.5 ? ['#6f9a34', '#94b23e', '#c4a84a'] : ['#2f5038', '#44603a', '#5a6a40']) }); if (i % 3 === 0) for (let k = 0; k < 3; k++) bloomAt(wild, r, x + (r() - 0.5) * 0.8, y + 0.12, z + (r() - 0.5) * 0.8, 0.8); }
    add(...spread(once('tuft', () => mergeGeometries([0, 1, 2].map((k) => new THREE.ConeGeometry(0.1, 0.42, 4).rotateZ(0.35).rotateY(k * 2.1).translate(Math.cos(k * 2.1) * 0.1, 0.06, -Math.sin(k * 2.1) * 0.1)))), std('tuft', { vertexColors: false, flatShading: true }), tufts), ...spread(bud(), M.flower(), wild));
    // 1 花畑。畝に花が並び、摘む人がいる
    const rows = [];
    for (let z = -5; z < 13; z += 0.85) for (let x = -7; x < 13; x += 0.3) { if (inBox(x, z, -0.3, -0.3, 5.4, 5.3) || !clear(x, z, 1.9)) continue; const y = heightAt(x, z); bloomAt(rows, r, x + (r() - 0.5) * 0.12, y + 0.36 + r() * 0.08, z + (r() - 0.5) * 0.22, 1.15); }
    add(...spread(bud(), M.flower(), rows), ...spread(once('stem', () => new THREE.ConeGeometry(0.11, 0.44, 4).translate(0, -0.18, 0)), std('stem', { vertexColors: false, color: '#4f8a34', flatShading: true }), rows.map((q) => ({ p: q.p, r: [0, q.r[1], 0], s: 1 }))));
    for (const [x, z, s, a] of [[7.5, -1.5, '#e8486a', 0.4], [-2.5, 6, '#2f8fa0', 1.8], [9.5, 6.8, '#f2b42c', -0.7], [2.5, 7.8, '#8a5cc0', 2.6]]) paint.push(...person(x, heightAt(x, z) + 0.05, z, s, a));
    for (let i = 0; i < 60; i++) bloomAt(flowers, r, r() * 5, 22.03, r() < 0.5 ? r() * 0.6 : 4.4 + r() * 0.6, 0.7);
    // 2 水路と岸
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 18, 8, 36).rotateX(-Math.PI / 2), M.water()); water.position.set(16.1, 19.72, 7); water.receiveShadow = true; add(water);
    anim.push((t) => { const P = water.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, 0.035 * Math.sin(P.getX(i) * 3 + t * 1.7) + 0.035 * Math.sin(P.getZ(i) * 2.2 - t * 2)); P.needsUpdate = true; water.geometry.computeVertexNormals(); });
    for (const x of [13.8, 18.4]) for (let z = -2; z < 15.6; z += 0.8) { if (x < 15 && z > 0.4 && z < 5.4) continue; paint.push(block(0.55 + r() * 0.1, 1.5, 0.76, [x, 19.2, z], pick(r, ['#b9a088', '#a08874', '#cbb498']))); for (let k = 0; k < 4; k++) bloomAt(flowers, r, x + (r() - 0.5) * 0.5, 20.03, z + (r() - 0.5) * 0.7, 0.9); }
    for (let i = 0; i < 130; i++) bitAt(bits, r, 14.4 + r() * 3.4, 19.77, -1.5 + r() * 16.5, 1.1);
    for (const [x, z] of [[19.9, 4], [20.6, 9.5], [19.4, 12.6], [11.4, 9], [11, 14]]) { paint.push(pole(0.14, 0.24, 1.7, [x, heightAt(x, z) + 0.8, z], '#7a5434')); for (let k = 0; k < 7; k++) green.push(ball(0.7, [x + (r() - 0.5) * 1.1, heightAt(x, z) + 1.9 + r() * 0.7, z + (r() - 0.5) * 1.1], pick(r, ['#5c9a3c', '#79ae44', '#44823a']), [1, 0.8, 1], 8, 6)); }
    // 3 市場。切り紙の旗、屋台、売り手
    picado(flags, lines, [12.4, 22.9, 14.6], [21, 22.9, 14.6], 14, 0.45, r);
    picado(flags, lines, [12.4, 22.8, 14.6], [12.4, 22.8, 21.4], 11, 0.4, r);
    picado(flags, lines, [11, 24, 11.5], [23, 23.6, 13], 18, 0.8, r);
    picado(flags, lines, [21, 23, 14.6], [27, 22.2, 15.4], 9, 0.4, r);
    for (const [x, z, a] of [[14.3, 13.4, '#d8486a'], [20, 13.6, '#2f8fa0'], [11.5, 17, '#f2b42c'], [11.3, 20.4, '#8a5cc0']]) {
      const y = 20.3; woods.push(block(1.5, 0.12, 0.9, [x, y + 0.5, z]), block(1.4, 1.6, 0.1, [x, y - 0.3, z + 0.35]), block(1.4, 1.6, 0.1, [x, y - 0.3, z - 0.35]));
      for (const dx of [-0.72, 0.72]) woods.push(block(0.08, 1.7, 0.08, [x + dx, y + 0.85, z - 0.4]));
      for (let k = 0; k < 6; k++) paint.push(block(0.28, 0.07, 1.25, [x - 0.7 + k * 0.28, y + 1.72, z - 0.05], k & 1 ? '#fbf0dc' : a, [0.16, 0, 0]));
      for (let k = 0; k < 14; k++) paint.push(ball(0.13, [x - 0.6 + r() * 1.2, y + 0.65, z - 0.25 + r() * 0.5], pick(r, ['#f2b42c', '#e8486a', '#8cc04a', '#d8904a', '#ff7a1a']), null, 7, 5));
      paint.push(...person(x - 1.1, y, z - 0.2, pick(r, ['#e8486a', '#2f8fa0', '#fbf0dc']), r() * 6));
    }
    for (const [x, z] of [[13.4, 15.4], [19.6, 15.3], [13.4, 20.5]]) { paint.push(pole(0.3, 0.2, 0.34, [x, 20.55, z], '#b07a3a', 12)); for (let k = 0; k < 20; k++) bloomAt(flowers, r, x + (r() - 0.5) * 0.45, 20.78 + r() * 0.12, z + (r() - 0.5) * 0.45); }
    // 4 石段の町。石畳の上に、軒を寄せた色の家が坂の両側に続く
    const WALLS = ['#f27a9a', '#4aa8d8', '#e8a43c', '#3f78c8', '#58b8a0', '#c86ab0', '#f4e0b0', '#7a68c8'];
    paving(add, floors);
    // 夜は町の小物を隠し、家は影を落とさない
    const twalls = [], props = [], posies = [];
    const pot = (x, y, z, k = 1) => { props.push(pole(0.17 * k, 0.11 * k, 0.26 * k, [x, y + 0.13 * k, z], pick(r, ['#c4643a', '#2f8fa0', '#3f5cb0']), 6), ball(0.2 * k, [x, y + 0.34 * k, z], '#3f8044', [1, 0.8, 1], 5, 3)); for (let i = 0; i < 2; i++) bloomAt(posies, r, x + (r() - 0.5) * 0.3 * k, y + 0.48 * k, z + (r() - 0.5) * 0.3 * k, 1.1 * k, pick(r, ['#ff5fa2', '#ff8a12', '#ffd23d', '#e8486a'])); };
    const dwell = (x, z, w, h, d, top) => {
      const y = heightAt(x, z); if (top !== undefined) h = clamp(top - y, 0.9, 3.6);
      const f = r() < 0.4; house(twalls, glass, x, y, z, w, h, d, pick(r, WALLS), f, pick(r, ['#c4532f', '#3f6fc0', '#7a5ab0', '#2f8f98', '#c4532f']));
      pot(x - w * 0.42, y, z + d / 2 + 0.25); if (r() < 0.4) pot(x + w / 2 + 0.25, y, z + d * 0.3, 0.9);
      if (f) for (let k = 0; k < 1; k++) pot(x - w * 0.25 + k * w * 0.5, y + h + 0.2, z, 0.8);
    };
    // 坂の奥の側は高く、手前の側は道より低く
    for (let k = 0, x = 22.3; x < 34; x += 2.12, k++) dwell(x, 15.4 - (k & 1) * 0.25, 2.05, 2, 2.2, 21.6 - (x - 20) * 0.19 + (k % 3) * 0.45);
    for (let k = 0, x = 22.8; x < 38; x += 2.35, k++) dwell(x, 12.6, 2.25, 2, 2.4, 22.8 - (x - 20) * 0.17 + (k & 1) * 0.6);
    for (let k = 0, z = 22.2; z < 29.6; z += 2.12, k++) { dwell(27.35, z, 1.9, 2, 2.05, 18.9 - (z - 21) * 0.2 + (k & 1) * 0.4); dwell(24.9, z + 0.6, 2.3, 2, 2.05, 18.3 - (z - 21) * 0.2); }
    for (const [x, z] of [[20.8, 22.4], [22.6, 22.2], [20.6, 25], [22.4, 24.8], [22.2, 27.6], [24.6, 29.6], [27, 29.4]]) dwell(x, z, 1.8, 1.4, 2, heightAt(x, z) + 1.3 + r() * 0.5);
    for (let k = 0, z = 16.4; z < 36; z += 2.3, k++) { dwell(34.6, z, 2.1, 1.4, 2.2, (z < 21 ? 18.5 : 18.4 - (z - 21) * 0.21)); dwell(37.2, z + 1, 2.3, 2, 2.3, 18.9 - Math.max(0, z - 21) * 0.2); dwell(39.9, z, 2.2, 2, 2.3, 18.6 - Math.max(0, z - 21) * 0.18); }
    for (const x of [30, 32.4, 34.8]) dwell(x, 37.3, 2.2, 1.2, 2, heightAt(x, 37.3) + 1.2);
    // 路地の石段
    for (const [x, z, dx, dz, top] of [[24.6, 20.4, 0, 1, 19], [33.4, 25.5, 1, 0, 17], [33.4, 32, 1, 0, 16], [21.2, 16.6, -1, 0, 19.8], [28.6, 35.4, 0, 1, 15.8]]) for (let k = 0; k < 7; k++) { const sx = x + dx * k * 0.34, sz = z + dz * k * 0.34, y = top - k * 0.3, g = heightAt(sx, sz) - 0.4; if (y > g) paint.push(block(dx ? 0.34 : 1.1, y - g, dz ? 0.34 : 1.1, [sx, (y + g) / 2, sz], k & 1 ? '#8c86b8' : '#c8c0d8')); }
    // 坂のふちの鉢植え
    for (let x = 21; x < 29; x += 1.4) pot(x, 20.3 - (x - 20) * 0.223, 16.75, 0.85);
    for (let z = 21.5; z < 30; z += 1.4) pot(28.72, 18.3 - (z - 21) * 0.22, z, 0.85);
    // 布を広げた屋台と、かご
    for (const [x, z] of [[11.6, 14.6], [11.2, 18.8], [13.6, 23], [16.4, 23.4], [19, 22.8], [22, 19.2 + 2.2], [10.4, 22], [21.4, 13.2], [9.8, 16.6], [35.4, 14]]) {
      const y = heightAt(x, z) + 0.1, c = pick(r, ['#d8486a', '#2f8fa0', '#3f5cb0', '#c86ab0', '#f2b42c']), a = r() - 0.5;
      props.push(block(1.8, 0.06, 1.3, [x, y, z], c, [0, a, 0]), block(1.82, 0.065, 0.2, [x, y, z], '#fbf0dc', [0, a, 0]));
      for (let k = 0; k < 10; k++) props.push(ball(0.14, [x + (r() - 0.5) * 1.4, y + 0.14, z + (r() - 0.5) * 0.9], pick(r, ['#f2b42c', '#e8486a', '#8cc04a', '#d8904a', '#7a68c8']), null, 5, 3));
      pot(x + 1.1, y, z, 1.2); props.push(...person(x - 1.15, y, z + 0.1, pick(r, ['#3f5cb0', '#2f8fa0', '#fbf0dc', '#c86ab0']), r() * 6));
    }
    // 坂をまたぐ切り紙の旗
    for (const [ax, az, bx, bz, y] of [[23.5, 16.6, 23.5, 20.9, 22.4], [27.2, 16.6, 27.2, 21.2, 21.6], [28.6, 24, 33.6, 24, 20.3], [28.6, 28, 33.6, 28, 19.5], [12.6, 22.2, 20.4, 22.2, 22.6]]) picado(flags, lines, [ax, y, az], [bx, y - 0.2, bz], 10, 0.35, r);
    const townWalls = split(twalls, M.wall(), true), town = new THREE.Group();
    town.add(joined(props, M.paint(), false), ...spread(bud(), M.flower(), posies)); add(town, ...townWalls);
    anim.push((t, w) => { const far = w.ball.z > 40 && w.ball.x > 16; town.visible = !far; for (const o of townWalls) o.castShadow = !far; });
    for (let i = 0; i < 90; i++) { const along = r() < 0.5; const x = along ? 21 + r() * 8 : (r() < 0.5 ? 29.15 : 32.85), z = along ? (r() < 0.5 ? 17.15 : 19.85) : 21 + r() * 9, y = along ? 20.36 - (x - 20) * 0.227 : 18.3 - (z - 21) * 0.22; bitAt(bits, r, x, y + 0.03, z); }
    picado(flags, lines, [27.6, 21.6, 21], [34.6, 21.2, 21], 11, 0.5, r);
    const stair = (x0, z0, y0, y1, len, alongX) => { const tilt = Math.atan2(y1 - y0, len); for (let d = 0.35, k = 0; d < len - 0.1; d += 0.62, k++) { const c = ['#2f8fa0', '#f6e3bd', '#d8486a', '#ffc23a'][k % 4], y = y0 + (y1 - y0) * d / len + 0.012; paint.push(alongX ? block(0.14, 0.03, 2.8, [x0 + d, y, z0], c, [0, 0, tilt]) : block(3.8, 0.03, 0.14, [x0, y, z0 + d], c, [-tilt, 0, 0])); } };
    stair(20, 18.5, 20.36, 18.32, 9, true); stair(31, 21, 18.3, 16.32, 9, false);
    // 5 花びらの道。縁がほどける
    for (const s of kit.lv.sheets) {
      const isNight = s.skin === 'night', road = isNight || s.skin === 'road', list = isNight ? night : bits, n = isNight ? 1800 : road ? 1300 : 500;
      for (let i = 0; i < n; i++) {
        const u = r(), side = r() < 0.5 ? 0 : 1, o = Math.pow(r(), 2.2), p = s.at(u, side), m = s.at(u, 0.5), dx = p[0] - m[0], dz = p[2] - m[2], L = Math.hypot(dx, dz) || 1;
        const out = i % 3 ? o * 0.9 - 0.12 : -r() * L * 1.9; bitAt(list, r, p[0] + dx / L * out, p[1] + 0.045 - Math.max(0, out) * 0.35 + r() * 0.04, p[2] + dz / L * out, 1.15);
      }
      if (road) for (let i = 0; i < (isNight ? 260 : 150); i++) { const side = i & 1, p = s.at(r(), side), m = s.at(0.5, 0.5); bloomAt(flowers, r, p[0] + (r() - 0.5) * 0.25, p[1] + 0.02, p[2] + (r() - 0.5) * 0.25, 0.85); }
    }
    // 6 蝶の森
    const trunks = [[7.4, 30.6, 6.5], [10.2, 29.2, 5.2], [13.4, 29.6, 4.4], [6.4, 34.2, 7], [7.2, 38, 6], [5.4, 41.6, 7.4], [6.8, 45.8, 6.4], [3.6, 31.4, 7.6], [2.8, 37.4, 6.2], [2, 44, 7], [4.4, 27, 5.6], [9, 25.8, 5], [-0.5, 33, 6.4], [7, 50.5, 5.6], [18.4, 38.4, 2.6], [19, 29, 3.2], [1, 50, 6], [-1, 40, 7]];
    for (const [x, z, h] of trunks) fir(green, x, heightAt(x, z) - 0.2, z, x > 15 ? h : h + 1.2, r);
    for (let i = 0; i < 70; i++) { const x = -8 + r() * 20, z = 20 + r() * 36; if (free(x, z, 4.5) && !(x > 8 && z < 29)) fir(green, x, heightAt(x, z) - 0.2, z, 3 + r() * 3, r); }
    for (const [x, z, a] of [[8.4, 33.6, 1.5], [8.3, 38.4, 1.7], [11.5, 31.3, 0.1], [17.7, 37.5, 1.3], [8.2, 46.5, 1.6], [13.5, 50, 0.2], [23, 40.6, 0.3]]) {
      paint.push(pole(0.26, 0.32, 2.2, [x, 14.05 + (z > 40 ? 4.6 : 0), z], '#6e4a30', 9, [Math.PI / 2, 0, a]));
      for (let k = 0; k < 5; k++) paint.push(ball(0.2 + r() * 0.2, [x + (r() - 0.5) * 2, 13.9 + (z > 40 ? 4.6 : 0), z + (r() - 0.5) * 2], pick(r, ['#8a8478', '#5c7a40', '#767066']), [1, 0.6, 1], 6, 4));
    }
    for (const [x, z] of [[9.6, 41.2], [11.8, 42.6], [14.4, 41], [10.4, 44.6], [13.6, 44.2], [15.4, 43.4], [8.6, 43.2]]) fir(green, x + (r() - 0.5), heightAt(x, z) - 0.2, z, 2.4 + r() * 1.4, r);
    const near = [[8.1, 31, 6.4], [8, 35.6, 5.6], [11.2, 30.6, 5.8], [14.6, 30.4, 4.6], [7.9, 40.4, 6], [8, 45.2, 5]];
    for (const [x, z, h] of near) fir(green, x, 13.7, z, h, r);
    const bunch = [];
    for (const [list, base, per] of [[near, () => 13.7, 9], [trunks.slice(0, 9), (x, z) => heightAt(x, z) - 0.2, 7]]) for (const [x, z, h] of list) for (let k = 0; k < per; k++) {
      const q = 0.12 + (k + r() * 0.6) / per * 0.8, a = FACE + (r() - 0.5) * 3, R = q < 0.3 ? 0.25 : h * 0.22 * (1 - (q - 0.3) * 0.95), c = [x + Math.sin(a) * R, base(x, z) + h * q, z + Math.cos(a) * R];
      bunch.push({ c, a });
      if (q < 0.45) paint.push(pole(0.05, 0.09, R + 0.5, [(x + c[0]) / 2, c[1] + 0.32, (z + c[2]) / 2], '#5c3c28', 5, [Math.cos(a) * 1.4, 0, -Math.sin(a) * 1.4]));
    }
    // 森の床。苔、根、羊歯、こぼれた葉。風の下の窪みも苔の地面にする
    paint.push(block(7.4, 5, 6.4, [12.6, 11.5, 43], '#2c3f28'));
    const floorTop = (x, z) => (x > 9 && x < 16.2 && z > 40 && z < 46 ? 14.04 : 14.29);
    for (let i = 0; i < 110; i++) {
      const edge = i % 2, x = edge ? (r() < 0.5 ? 9 + r() * 0.7 : 16.3 + r() * 0.8) : 9 + r() * 8, z = 32 + r() * 14, s2 = 0.2 + r() * 0.55;
      green.push(ball(s2, [x, floorTop(x, z) - 0.02, z], pick(r, ['#4c7a34', '#62903c', '#35602c', '#6c8a3c']), [1, 0.22 + r() * 0.14, 0.8], 6, 3));
      if (i % 3 === 0) for (let k = 0; k < 5; k++) green.push(put(tint(new THREE.ConeGeometry(0.08, 0.75, 4), '#56904a'), [x + Math.cos(k * 1.26) * 0.18, floorTop(x, z) + 0.14, z + Math.sin(k * 1.26) * 0.18], [Math.sin(k * 1.26) * 1, 0, -Math.cos(k * 1.26) * 1]));
    }
    for (const [x, z] of near) for (let k = 0; k < 5; k++) { const a = -0.5 + k * 0.55 + r() * 0.3, L = 1.2 + r() * 1.3; paint.push(pole(0.03, 0.16, L, [x + Math.sin(a) * L / 2, 14.3, z + Math.cos(a) * L / 2], '#6a4830', 5, [Math.PI / 2, a, 0])); }
    // 差しこむ光の筋
    const beam = new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#6a5020', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    for (const [x, z, wide] of [[9.5, 33, 1.6], [11.8, 31.6, 0.9], [9, 39, 2.2], [13.5, 41, 1.2], [15.5, 33.5, 0.7]]) { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(wide, 13), beam)); m.position.set(x, 18.6, z); m.quaternion.copy(FACING); m.rotation.setFromQuaternion(m.quaternion); m.rotateZ(-0.45); add(m); }
    const N = 2600, flock = swarm(N), home = [], hue = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const { c, a } = bunch[i % bunch.length], u = r() * r(), ang = r() * TAU, R = 0.34 * (1 - u * 0.7) * Math.sqrt(r());
      const p = [c[0] + Math.cos(ang) * R, c[1] + 0.3 - u * 1.25 + (r() - 0.5) * 0.15, c[2] + Math.sin(ang) * R], yaw = a + Math.PI + (r() - 0.5) * 1.1, tip = 1 + r() * 0.45;
      home.push({ p, yaw, tip, d: r(), a: r() * TAU, s: 0.3 + r() * 0.16, k: r(), h: r() });
      flock.setColorAt(i, hue.set(pick(r, ['#ffffff', '#ffffff', '#ffd9a8', '#ffc080'])));
    }
    add(flock);
    let burst = -1, last = -1;
    const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
    const still = (i) => { const q = home[i]; O.position.set(...q.p); O.rotation.set(0, q.yaw, 0); O.rotateX(q.tip); O.scale.setScalar(q.s); O.updateMatrix(); flock.setMatrixAt(i, O.matrix); flapOf(flock, i, 0.85, 0.2, 1.2 + q.k * 2); };
    const rest = () => { for (let i = 0; i < N; i++) still(i); flock.instanceMatrix.needsUpdate = true; flock.geometry.attributes.flap.needsUpdate = true; };
    rest();
    anim.push((t, w) => {
      const b = w.ball, inWood = b.x < 18.5 && b.z > 31 && b.z < 50 && b.y < 23;
      if (w.t < last) { burst = -1; view.low = 0; rest(); }
      last = w.t;
      flock.visible = !(b.z > 40 && b.x > 24);
      if (burst < 0 && inWood && b.x < 15.6 && b.z < 42) { burst = t; }
      const age = burst < 0 ? 0 : t - burst;
      // 下の森では高く構える。低いと、上の尾根の台が玉を隠す
      view.low += ((b.x < 19.5 && b.z > 31 && b.z < 42 && b.y < 17 ? 1 : 0) - view.low) * 0.09;
      if (burst < 0) return;
      const eye = tmp2.set(1, 0.98 + 0.55 * view.low, 1).normalize();
      if (age > 40 && !inWood) return;
      for (let i = 0; i < N; i++) {
        const q = home[i], tau = age - Math.hypot(q.p[0] - 13, q.p[2] - 36) * 0.07 - q.d * 0.5;
        if (tau <= 0) continue;
        // 木を離れて、玉のまわりの大きな渦になる
        const k = ease(0, 2.2, tau), A = q.a + tau * (0.5 + q.k * 0.7), R = 1.5 + q.h * 9, lift = q.k * q.k;
        O.position.set(mix(q.p[0], 13 + Math.cos(A) * R, k), mix(q.p[1], 15.5 + lift * 11 + Math.sin(tau * 1.7 + i) * 0.45, k) + Math.sin(k * Math.PI) * 1.2, mix(q.p[2], 36.5 + Math.sin(A) * R * 0.8, k));
        // 数匹は手前を大きく横切る
        const big = i % 200 === 7;
        if (big) { const j = (i - 7) / 200, side = (j % 2 ? 1 : -1) * (2.2 + (j % 5) * 0.55) + Math.sin(tau * 0.8 + j) * 0.5, up = ((j * 3) % 7 - 2) * 0.8 + Math.sin(tau * 1.3 + j) * 0.3, d = 4 + (j % 4) * 1.4; O.position.lerp(tmp.set(b.x + d * eye.x + side * 0.71, b.y + d * eye.y + 1 + up, b.z + d * eye.z - side * 0.71), ease(0.3, 1.8, tau) * ease(9, 6.5, age)); }
        // 玉の手前は空ける
        const px = O.position.x - b.x, py = O.position.y - b.y, pz = O.position.z - b.z, along = px * eye.x + py * eye.y + pz * eye.z;
        if (along > -0.5) { const ex = px - along * eye.x, ey = py - along * eye.y, ez = pz - along * eye.z, off = Math.hypot(ex, ey, ez) || 0.01, room = big ? 2.3 : 1.5; if (off < room) { const g = (room - off) / off; O.position.x += ex * g; O.position.y += ey * g; O.position.z += ez * g; } }
        O.rotation.set(-0.3 * k, mix(q.yaw, -A, k), Math.sin(tau * 2 + i) * 0.3); O.scale.setScalar(big ? mix(q.s, 1.5, k * ease(9, 6.5, age)) : q.s * (1 - (q.h > 0.5 ? 0.45 : 0) * k)); O.updateMatrix(); flock.setMatrixAt(i, O.matrix);
        flapOf(flock, i, 0.45, 0.85, 13 + q.k * 8);
      }
      flock.instanceMatrix.needsUpdate = true; flock.geometry.attributes.flap.needsUpdate = true;
    });
    // 旅の道連れの小さな群れと、遠い空の帯
    const M2 = 300, stream = swarm(M2), seeds = Array.from({ length: M2 }, () => [r(), r(), r(), r()]);
    seeds.forEach((q, i) => { stream.setColorAt(i, hue.set('#ffffff')); flapOf(stream, i, 0.4, 0.8, 12 + q[3] * 7); });
    const lead = new THREE.Vector3(2, 23, 3); add(stream);
    anim.push((t, w) => {
      lead.lerp(V3([w.ball.x, w.ball.y, w.ball.z]), 0.03);
      for (let i = 0; i < M2; i++) {
        const [a, b, c2, d] = seeds[i];
        if (i < 26) { const A = t * (0.5 + d * 0.6) + a * TAU, R = 1.3 + b * 2.4; O.position.set(lead.x + Math.cos(A) * R, lead.y + 0.7 + c2 * 1.6 + Math.sin(t * 2 + i) * 0.2, lead.z + Math.sin(A) * R); O.rotation.set(0, -A, 0); O.scale.setScalar(0.3 + d * 0.14); }
        else { // 山へ向かう長い帯
          const u = (a + t * 0.012) % 1, x = 30 - u * 34 + Math.sin(u * 9 + c2) * 3 + (b - 0.5) * 3, z = -4 + u * 40 + (c2 - 0.5) * 3; O.position.set(x - 6, 24.5 - u * 2 + d * 2.2 + Math.sin(t * 1.5 + i) * 0.3, z - 6); O.rotation.set(0, -0.7, 0); O.scale.setScalar(0.26 + d * 0.12);
        }
        O.updateMatrix(); stream.setMatrixAt(i, O.matrix);
      }
      stream.instanceMatrix.needsUpdate = true;
    });
    // 7 ろうそくの丘
    const candles = [], nightSheet = kit.lv.sheets.find((s) => s.skin === 'night');
    for (let i = 0; i < 110; i++) { const u = (i >> 1) / 55, p = nightSheet.at(u, i & 1), m = nightSheet.at(u, 0.5), dx = p[0] - m[0], dz = p[2] - m[2], L = Math.hypot(dx, dz) || 1, o = 0.25 + r() * 0.5; candles.push({ p: [p[0] + dx / L * o, p[1] - o * 0.3, p[2] + dz / L * o], u, h: 0.16 + r() * 0.28 }); }
    for (let i = 0; i < 130; i++) { const x = 20 + r() * 26, z = 37 + r() * 24; if (!free(x, z, 2.4)) continue; candles.push({ p: [x, heightAt(x, z), z], u: clamp((x + z - 66) / 28, 0, 1), h: 0.2 + r() * 0.3 }); for (let k = 0; k < 2; k++) bloomAt(flowers, r, x + (r() - 0.5) * 0.7, heightAt(x, z) + 0.08, z + (r() - 0.5) * 0.7, 0.9); }
    const wax = many(once('wax', () => new THREE.CylinderGeometry(0.055, 0.065, 1, 7).translate(0, 0.5, 0)), std('wax', { vertexColors: false, color: '#fff0d0', emissive: lin('#a86a20'), emissiveIntensity: 0.3 }), candles.map((q) => ({ p: q.p, s: [1, q.h, 1] })));
    const flame = many(new THREE.ConeGeometry(0.06, 0.2, 6), once('flame', () => new THREE.MeshBasicMaterial()), candles.map((q) => ({ p: [q.p[0], q.p[1] + q.h + 0.1, q.p[2]], c: '#000000' })), true);
    const halos = fx(many(new THREE.PlaneGeometry(1.25, 1.25), once('halos', () => new THREE.MeshBasicMaterial({ map: TEX.glow(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })), candles.map((q) => ({ p: [0, 0, 0], c: '#000000' })), true));
    candles.forEach((q, i) => { O.position.set(q.p[0], q.p[1] + q.h + 0.12, q.p[2]); O.quaternion.copy(FACING); O.scale.setScalar(1); O.updateMatrix(); halos.setMatrixAt(i, O.matrix); });
    O.rotation.set(0, 0, 0); add(wax, flame, halos);
    let lit = 0;
    anim.push((t, w) => {
      const b = w.ball, on = b.z > 40 && b.x > 16 && b.y < 20.6 ? clamp((b.x + b.z - 62) / 26 + 0.62, 0, 1.3) : 0;
      lit = w.t < 1 ? 0 : Math.max(lit, on);
      candles.forEach((q, i) => { const k = ease(q.u - 0.06, q.u + 0.02, lit) * (0.85 + 0.15 * Math.sin(t * 7 + i)); flame.setColorAt(i, hue.setRGB(5 * k + 0.9, 3 * k + 0.55, 0.6 * k + 0.2)); halos.setColorAt(i, hue.setRGB(0.55 * k, 0.26 * k, 0.05 * k)); });
      flame.instanceColor.needsUpdate = true; halos.instanceColor.needsUpdate = true;
    });
    // 8 村の家。道の先の戸口と食卓
    for (const [x, z, w, h, d, f] of [[41, 50, 3.2, 2.4, 2.6, 0], [46, 55, 2.6, 2.2, 2.6, 1], [45.6, 61.6, 2.8, 1.8, 2.4, 0], [39, 64, 3, 1.6, 2.4, 1], [34, 62.6, 2.4, 1.5, 2.2, 0], [27, 58, 2.6, 2, 2.4, 0], [23.6, 52, 2.4, 2.4, 2.4, 1], [48, 48, 2.8, 2.6, 2.6, 0], [24, 63, 2.6, 1.8, 2.4, 1], [44, 44, 2.4, 2.2, 2.4, 1], [30, 68, 2.6, 2, 2.4, 0], [50, 66, 3, 2.2, 2.6, 0]]) house(walls, glass, x, Math.max(heightAt(x, z), 11) + 0.3, z, w, h, d, pick(r, WALLS), f, pick(r, ['#c4532f', '#3f6fc0', '#7a5ab0', '#2f8f98', '#c4532f']));
    for (const [x, z, w, d] of [[39.5, 52.8, 7, 0.3]]) walls.push(block(w, 2.3, d, [x, 14.2, z], '#e8a43c'), block(w + 0.1, 0.18, d + 0.1, [x, 15.42, z], '#c4532f'), block(w + 0.04, 0.55, d + 0.04, [x, 13.45, z], '#4aa8d8'));
    for (const [x, z] of [[37.1, 53.02], [42.5, 53.02]]) glass.push(block(0.8, 0.8, 0.06, [x, 14.4, z]));
    picado(flags, lines, [36.2, 16.4, 53.1], [43, 16.4, 53.1], 10, 0.35, r);
    for (let i = 0; i < 260; i++) bitAt(night, r, 36.1 + r() * r() * 5, 13.25, 56.5 + (r() - 0.5) * 2.4);
    // 隠れた楽しみ。眠る犬、白い蝶、蝶の形の旗
    const dog = [ball(0.3, [0, 0.22, 0], '#6e4022', [1.6, 0.75, 1.1]), ball(0.2, [0.46, 0.22, 0.18], '#7a4a28'), ball(0.1, [0.62, 0.17, 0.26], '#9a6a40', [1.3, 0.8, 0.9]), ball(0.04, [0.74, 0.18, 0.31], '#20140c'), ball(0.09, [0.38, 0.34, 0.06], '#3c2010', [0.7, 1.6, 0.9]), ball(0.09, [0.52, 0.34, 0.34], '#3c2010', [0.7, 1.6, 0.9]), ball(0.09, [-0.45, 0.12, 0.24], '#7a4a28', [2.2, 0.7, 0.7]), ball(0.07, [-0.2, 0.12, 0.36], '#6e4022', [2.4, 0.8, 0.8])].map((g) => put(g, [34.3, 18.36, 21.8], [0, -0.4, 0]));
    paint.push(...dog, block(1.4, 4, 1.2, [34.4, 16.3, 21.8], '#b9a088'), block(1.3, 0.05, 1.05, [34.4, 18.33, 21.8], '#2f8fa0'), block(1.3, 0.06, 0.18, [34.4, 18.34, 21.8], '#ffc23a'));
    // 花畑の向こうの農家、木立、花を積んだ荷車
    for (const [x, z, w, c] of [[-7, -5, 2.6, '#f2d8b4'], [-3.5, -8.5, 2, '#e8a0a8'], [-10, -1, 1.8, '#8fc4cc']]) { const y = heightAt(x, z); paint.push(block(w, 1.7, 1.9, [x, y + 0.8, z], c), block(0.45, 0.9, 0.06, [x, y + 0.45, z + 0.97], '#5c3b1e'), block(w + 0.4, 0.14, 1.3, [x, y + 1.95, z - 0.55], '#c4502c', [-0.45, 0, 0]), block(w + 0.4, 0.14, 1.3, [x, y + 1.95, z + 0.55], '#b4421f', [0.45, 0, 0])); }
    for (const [x, z] of [[-9, -7], [-5.5, -10], [0, -9.5], [3, -8], [-11, 3], [7, -9], [-9.5, -3.5], [11, -7]]) { const y = heightAt(x, z); paint.push(pole(0.12, 0.2, 1.4, [x, y + 0.6, z], '#7a5434')); for (let k = 0; k < 4; k++) green.push(ball(0.65, [x + (r() - 0.5), y + 1.6 + r() * 0.6, z + (r() - 0.5)], pick(r, ['#5a9040', '#77a844', '#4a7c3c']), null, 7, 5)); }
    { const x = -2.2, z = -1.6, y = heightAt(x, z) + 0.3; paint.push(block(1.7, 0.16, 1, [x, y + 0.35, z], '#a8743f'), block(1.7, 0.4, 0.08, [x, y + 0.6, z - 0.5], '#8a5c34'), block(1.7, 0.4, 0.08, [x, y + 0.6, z + 0.5], '#8a5c34'), block(1.1, 0.08, 0.08, [x + 1.3, y + 0.35, z], '#8a5c34')); for (const e of [-0.62, 0.62]) paint.push(tint(put(new THREE.TorusGeometry(0.34, 0.07, 6, 14), [x, y + 0.14, z + e]), '#5c3b1e')); for (let i = 0; i < 70; i++) bloomAt(flowers, r, x + (r() - 0.5) * 1.5, y + 0.55 + r() * 0.35, z + (r() - 0.5) * 0.8, 1.2); }
    // 朝の収穫かご
    for (const [x, y, z, k] of [[0.45, 22, 0.45, 1], [0.45, 22, 4.55, 1], [4.55, 22, 0.45, 1], [-1.4, 0, 2, 1.8], [-1.6, 0, 3.6, 1.6], [6.4, 0, 1.2, 1.7], [3.2, 0, 6.3, 1.5]]) { const h = y || heightAt(x, z) + 0.35; paint.push(pole(0.3 * k, 0.21 * k, 0.34 * k, [x, h + 0.17 * k, z], '#b88a48', 12), pole(0.32 * k, 0.32 * k, 0.05 * k, [x, h + 0.34 * k, z], '#8a5c2c', 12)); for (let i = 0; i < 22; i++) bloomAt(flowers, r, x + (r() - 0.5) * 0.4 * k, h + 0.37 * k + r() * 0.12 * k, z + (r() - 0.5) * 0.4 * k, k); }
    const white = swarm(1); white.setColorAt(0, hue.setRGB(2.2, 2.6, 3)); flapOf(white, 0, 0.45, 0.7, 7); add(white);
    anim.push((t) => { O.position.set(3.4 + Math.sin(t * 0.5) * 1.3, 23 + Math.sin(t * 1.3) * 0.25, 8.6 + Math.cos(t * 0.5) * 1.1); O.rotation.set(0, -t * 0.5, 0); O.scale.setScalar(0.5); O.updateMatrix(); white.setMatrixAt(0, O.matrix); white.instanceMatrix.needsUpdate = true; });
    const kite = swarm(1); kite.setColorAt(0, hue.set('#ffffff')); flapOf(kite, 0, 0.15, 0.12, 2); O.position.set(18.2, 22.45, 14.6); O.quaternion.copy(FACING); O.rotateX(Math.PI / 2); O.scale.setScalar(1.1); O.updateMatrix(); kite.setMatrixAt(0, O.matrix); O.rotation.set(0, 0, 0); add(kite);
    // まとめて置く
    const flagMesh = many(new THREE.PlaneGeometry(0.5, 0.56), once('flagMat', () => new THREE.MeshStandardMaterial({ map: TEX.flag(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, emissive: lin('#ffffff'), emissiveMap: TEX.flag(), emissiveIntensity: 0.06 })), flags.map((q) => ({ p: q.p, r: [0, q.yaw, 0], c: q.c })), true);
    add(flagMesh);
    anim.push((t) => { flags.forEach((q, i) => { const a = 0.32 * Math.sin(t * 2.3 + q.p[0] * 1.1 + q.p[2] * 0.8), ry = q.yaw; O.position.set(q.p[0], q.p[1] + 0.29, q.p[2]); O.rotation.set(0, ry, 0); O.rotateX(a); O.translateY(-0.29); O.scale.setScalar(1); O.updateMatrix(); flagMesh.setMatrixAt(i, O.matrix); }); flagMesh.instanceMatrix.needsUpdate = true; });
    add(...split(walls, M.wall(), true), ...split(glass, M.window(), false), ...split(woods, M.wood(), true), ...split(lines, M.paint(), false));
    // 夜の丘では、昼の町と森の小物の影を省く
    const day = [...split(paint.splice(0), M.paint(), true), ...split(green, std('green', { roughness: 0.9, flatShading: true }), true)]; add(...day);
    anim.push((t, w) => { const far = w.ball.z > 40 && w.ball.x > 24; for (const o of day) o.castShadow = !far; });
    add(...spread(bud(), M.flower(), flowers), ...spread(petalGeo(), M.petalBit(), bits), ...spread(petalGeo(), M.nightBit(), night));
  },
};
