// 「三枚の扉」の見た目。板に描いた油彩の庭と夜
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -1.25;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const V3 = (p) => new THREE.Vector3(...p);

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.count * 2), 2));
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
// 塗ってから置く。色は下ほど濃くして筆の厚みを出す
const C = (g, c, p = [0, 0, 0], r, s) => paintBy(g, () => c).applyMatrix4(place(p, r, s));
const G = (g, lo, hi, p = [0, 0, 0], r, s) => { g.computeBoundingBox(); const b = g.boundingBox, a = new THREE.Color(lo), z = new THREE.Color(hi), m = new THREE.Color(); return paintBy(g, (x, y) => m.copy(a).lerp(z, clamp((y - b.min.y) / (b.max.y - b.min.y || 1), 0, 1))).applyMatrix4(place(p, r, s)); };
const joined = (list, m, shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const ball = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 8) => new THREE.CylinderGeometry(r0, r1, h, k);
const cone = (r, h, k = 8) => new THREE.ConeGeometry(r, h, k);
const torus = (r, t, a = 6, b = 24, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const tube = (pts, r, seg = 16, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k);
const lathe = (pts, k = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), k);

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size)), srgb));
const dot = (g, x, y, a, b = a, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, TAU); g.fill(); };
const speckle = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; dot(g, r() * s, r() * s, a + r() * b); } };
const flower = (g, x, y, R, petal, heart, n = 5, t = 0) => { g.fillStyle = petal; for (let i = 0; i < n; i++) { const a = t + i * TAU / n; dot(g, x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, R * 0.5, R * 0.32, a); } g.fillStyle = heart; dot(g, x, y, R * 0.3); };
const blades = (g, s, r, n, cols, len) => { g.lineWidth = 1.6; for (let i = 0; i < n; i++) { g.strokeStyle = cols[Math.floor(r() * cols.length)]; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * len, y - r() * len); g.stroke(); } };

const P = {
  // 灰色の石の円盤(閉じた扉の世界)
  grey: () => pic('grey', 512, (g, s, r) => {
    g.fillStyle = '#c9c7bb'; g.fillRect(0, 0, s, s); speckle(g, s, r, 2600, ['#aaa89c', '#dcdacf', '#b8b6aa'], 1, 4); blades(g, s, r, 700, ['#8c8a80', '#e8e6da'], 12);
    g.strokeStyle = '#77756c'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(s / 2, s / 2, 60 + k * 52, 0, TAU); g.stroke(); }
  }),
  // 若草の野。小さな花を一面に
  meadow: () => pic('meadow', 512, (g, s, r) => {
    g.fillStyle = '#b7d272'; g.fillRect(0, 0, s, s); speckle(g, s, r, 500, ['#a3c262', '#cce18a', '#93b455', '#d6e39a'], 6, 18); blades(g, s, r, 2600, ['#7a9c3e', '#e2efa0', '#8fb04a'], 14);
    for (let i = 0; i < 90; i++) flower(g, r() * s, r() * s, 4 + r() * 6, ['#fff6ee', '#f6a8b8', '#9fc8ec', '#ffe27a'][i % 4], '#c84a48', 5, r() * 6);
  }),
  // 桃色の敷石と若草の縁
  garden: () => pic('garden', 512, (g, s, r) => {
    g.fillStyle = '#8fb257'; g.fillRect(0, 0, s, s);
    const n = 6, q = s / n;
    for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
      const x = i * q + (j & 1 ? q / 2 : 0) + q / 2, y = j * q + q / 2; g.fillStyle = ['#f3c3c0', '#f7d5c8', '#edb0b6', '#f9dfc6'][Math.floor(r() * 4)]; g.beginPath(); g.roundRect(x - q * 0.43, y - q * 0.43, q * 0.86, q * 0.86, q * 0.3); g.fill();
      g.fillStyle = 'rgba(255,255,250,.5)'; dot(g, x - q * 0.1, y - q * 0.2, q * 0.2, q * 0.09); g.strokeStyle = 'rgba(150,70,80,.45)'; g.lineWidth = 2; g.stroke();
    }
    speckle(g, s, r, 700, ['rgba(140,60,80,.2)', 'rgba(255,255,255,.35)'], 1, 2);
    for (let i = 0; i < 70; i++) flower(g, r() * s, (i % 6) * q + (r() - 0.5) * 6, 5 + r() * 4, ['#fff6ee', '#9fc8ec'][i % 2], '#e86a4a');
  }),
  // 夜の土と藍の石畳。火の色が映る
  night: () => pic('night', 512, (g, s, r) => {
    g.fillStyle = '#2c2f52'; g.fillRect(0, 0, s, s);
    const n = 7, q = s / n;
    for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const x = i * q + (j & 1 ? q / 2 : 0), y = j * q; g.fillStyle = `hsl(${215 + r() * 40},${24 + r() * 20}%,${34 + r() * 18}%)`; g.beginPath(); g.roundRect(x + 4, y + 4, q - 8, q - 8, 14); g.fill(); g.fillStyle = 'rgba(255,170,90,.35)'; g.fillRect(x + 12, y + q - 16, q - 30, 4); }
    speckle(g, s, r, 900, ['#ffb45a55', '#101028', '#9ab0e055'], 1, 2);
    // 金の月と星、魚の模様
    g.strokeStyle = '#e8c070cc'; g.lineWidth = 6; g.beginPath(); g.arc(s / 2, s / 2, s * 0.3, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(s / 2, s / 2, s * 0.25, 0, TAU); g.stroke();
    g.fillStyle = '#f0d890'; dot(g, s / 2, s / 2, s * 0.13); g.fillStyle = '#3a3466'; dot(g, s / 2 + s * 0.06, s / 2 - s * 0.04, s * 0.11);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8, x = s / 2 + Math.cos(a) * s * 0.4, y = s / 2 + Math.sin(a) * s * 0.4; if (i % 2) flower(g, x, y, 16, '#f0d890', '#a84a6a', 5, a); else { g.fillStyle = '#f08a70'; dot(g, x, y, 20, 9, a + Math.PI / 2); g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a + 1.2) * 34, y - Math.sin(a + 1.2) * 34); g.lineTo(x - Math.cos(a + 1.9) * 34, y - Math.sin(a + 1.9) * 34); g.fill(); } }
  }),
  // 竪琴の坂の金色の板
  harp: () => pic('harp', 512, (g, s, r) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${30 + r() * 10},${56 + r() * 14}%,${46 + r() * 12}%)`; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = '#4a2014aa'; g.fillRect(i * s / 8, 0, 3, s); }
    blades(g, s, r, 400, ['#7a3a1a66', '#ffd89066'], 30);
    for (let y = 40; y < s; y += 128) for (let x = 32; x < s; x += 128) flower(g, x, y, 14, '#ffe9b0', '#a83a2a', 6);
  }),
  // 町の寄せ木と音符の石
  town: () => pic('town', 512, (g, s, r) => {
    g.fillStyle = '#5a3a5a'; g.fillRect(0, 0, s, s);
    const n = 4, q = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * q, y = j * q; g.fillStyle = (i + j) & 1 ? '#c8605a' : '#e8b05a'; g.beginPath(); g.moveTo(x + q / 2, y + 6); g.lineTo(x + q - 6, y + q / 2); g.lineTo(x + q / 2, y + q - 6); g.lineTo(x + 6, y + q / 2); g.fill();
      g.fillStyle = '#2a1a38'; dot(g, x + q * 0.4, y + q * 0.6, 11, 8, -0.4); g.fillRect(x + q * 0.4 + 8, y + q * 0.3, 4, q * 0.3);
      g.fillStyle = '#ffe6b0'; dot(g, x, y, 12);
    }
    speckle(g, s, r, 700, ['#00000030', '#ffe0a040'], 1, 3);
  }),
  ice: () => pic('ice', 512, (g, s, r) => {
    g.fillStyle = '#bfe0ee'; g.fillRect(0, 0, s, s); speckle(g, s, r, 200, ['#d8f0f8aa', '#a0c8e088', '#f4fcff99'], 10, 30);
    g.strokeStyle = '#ffffffcc'; g.lineWidth = 2; for (let i = 0; i < 50; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 90 - 45, y + r() * 30 - 15); g.stroke(); }
    g.strokeStyle = '#5a8ab055'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(r() * s, r() * s, 20 + r() * 40, r() * 6, r() * 6 + 1.6); g.stroke(); }
    for (let i = 0; i < 12; i++) { g.fillStyle = '#ff9a4a33'; dot(g, r() * s, r() * s, 8, 34); }
  }),
  // 側面。桃色と青の岩の層、ところどころに丸い窓
  rock: () => pic('rock', 512, (g, s, r) => {
    const cols = ['#e79aa4', '#f2bcb0', '#c98a9e', '#9fb8d8', '#eaaaa8'];
    for (let j = 0; j < 10; j++) { g.fillStyle = cols[j % 5]; g.fillRect(0, j * s / 10, s, s / 10 + 2); g.strokeStyle = 'rgba(100,40,60,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, j * s / 10); for (let x = 0; x <= s; x += 32) g.lineTo(x, j * s / 10 + Math.sin(x * 0.06 + j) * 6 + r() * 5); g.stroke(); }
    blades(g, s, r, 900, ['#fff0e866', '#7a3a5a44'], 16);
    for (let i = 0; i < 10; i++) { const x = r() * s, y = r() * s; g.fillStyle = '#5a2a48'; dot(g, x, y, 12, 16); g.fillStyle = '#ffd9a0'; dot(g, x, y + 3, 7, 10); }
  }),
  nrock: () => pic('nrock', 512, (g, s, r) => {
    g.fillStyle = '#2a2444'; g.fillRect(0, 0, s, s); speckle(g, s, r, 500, ['#1a1430', '#3a3060', '#4a3a58'], 4, 14); blades(g, s, r, 600, ['#8a70a044', '#00000055'], 22);
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s; g.fillStyle = ['#ff8a3a', '#ffc25a', '#ff5a3a'][i % 3]; g.beginPath(); g.roundRect(x, y, 10, 18, [6, 6, 0, 0]); g.fill(); }
  }),
  // 地面。一枚の大きな絵にして、池・道・小さな生き物・火を描き込む
  land: (W) => pic('land', 2048, (g, s, r) => {
    const px = (x) => (x - W.x0) / (W.x1 - W.x0) * s, pz = (z) => (z - W.z0) / (W.z1 - W.z0) * s, U = s / (W.x1 - W.x0);
    const night = (x, z) => (x < 6 + Math.sin(z * 0.4) * 2 && z < 9 + Math.sin(x * 0.5) * 2) || z < -6 + Math.sin(x * 0.3) * 2;
    const rx = () => W.x0 + r() * (W.x1 - W.x0), rz = () => W.z0 + r() * (W.z1 - W.z0);
    g.fillStyle = '#8fb24e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 16000; i++) { const x = rx(), z = rz(), n = night(x, z); g.fillStyle = n ? ['#1c1a38', '#262050', '#17162c', '#33264a'][i % 4] : ['#a4c25a', '#7a9e40', '#b9d06c', '#5f8838', '#d2d880'][i % 5]; dot(g, px(x), pz(z), (0.25 + r() * 0.6) * U, (0.15 + r() * 0.3) * U, r() * 3); }
    // 夜の部分を面で塗る
    for (let x = W.x0; x < W.x1; x += 1.1) for (let z = W.z0; z < W.z1; z += 1.1) if (night(x, z)) { g.fillStyle = ['#1d1b3a', '#242048', '#1a1830', '#2c2448'][Math.floor(r() * 4)]; dot(g, px(x + r() * 0.5), pz(z + r() * 0.5), 1.25 * U); }
    for (let i = 0; i < 12000; i++) { const x = rx(), z = rz(); g.strokeStyle = night(x, z) ? '#4a3a6a' : ['#6f9240', '#e4f0a8'][i % 2]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px(x), pz(z)); g.lineTo(px(x) + r() * 6 - 3, pz(z) - 4 - r() * 7); g.stroke(); }
    // うねる桃色の道
    g.lineCap = 'round';
    for (const [a, b, c, d] of [[30, 26, 8, 6], [26, 6, 40, -8], [14, 24, 6, 34], [34, 16, 22, -6], [10, 14, -20, 30]]) { g.strokeStyle = '#f0c8b8'; g.lineWidth = 1.1 * U; g.beginPath(); g.moveTo(px(a), pz(b)); g.bezierCurveTo(px(a + 6), pz(b - 10), px(c - 8), pz(d + 8), px(c), pz(d)); g.stroke(); g.strokeStyle = '#fbe4d4'; g.lineWidth = 0.4 * U; g.stroke(); }
    // 池
    const pond = (x, z, a, b) => { const n = night(x, z); g.fillStyle = n ? '#3a2a3a' : '#e8c8b0'; dot(g, px(x), pz(z), (a + 0.35) * U, (b + 0.35) * U, 0.4); g.fillStyle = n ? '#141a3a' : '#8cc4e0'; dot(g, px(x), pz(z), a * U, b * U, 0.4); g.fillStyle = n ? '#ff8a3a88' : '#eaf8ff'; for (let k = 0; k < 9; k++) g.fillRect(px(x + (r() - 0.5) * a * 1.4), pz(z + (r() - 0.5) * b * 1.2), (0.4 + r()) * U, 0.12 * U); };
    const PONDS = [[32, 14, 4, 2.6], [8, 24, 3.4, 2.4], [14, 32, 5, 2], [31, -2, 3, 4], [9, 4, 2.2, 2.6], [40, 30, 4, 4], [-20, 4, 4, 3], [-22, -18, 5, 3], [2, -20, 4, 5], [-4, -32, 6, 3], [10, -14, 3, 3]];
    for (const [x, z, a, b] of PONDS) pond(x, z, a, b);
    // 草の濃淡
    for (let i = 0; i < 260; i++) {
      const x = rx(), z = rz(); if (night(x, z)) continue;
      const X = px(x), Y = pz(z), R = (1.2 + r() * 3) * U, q = g.createRadialGradient(X, Y, 0, X, Y, R), c = ['54,104,40', '232,236,140', '38,92,78', '190,176,80'][i % 4];
      q.addColorStop(0, `rgba(${c},.62)`); q.addColorStop(0.6, `rgba(${c},.38)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; dot(g, X, Y, R);
    }
    // 小道と敷石
    for (let i = 0; i < 26; i++) {
      let x = rx(), z = rz(), a = r() * TAU; if (night(x, z)) continue;
      const way = [[x, z]]; for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 0.8; z += Math.sin(a) * 0.8; way.push([x, z]); }
      g.lineJoin = 'round'; g.beginPath(); way.forEach(([u, v], k) => (k ? g.lineTo(px(u), pz(v)) : g.moveTo(px(u), pz(v))));
      g.strokeStyle = '#8a7a40'; g.lineWidth = 0.55 * U; g.stroke(); g.strokeStyle = '#e8cc98'; g.lineWidth = 0.36 * U; g.stroke();
      for (const [u, v] of way) { g.fillStyle = '#b89a68'; dot(g, px(u + r() * 0.2), pz(v + r() * 0.2), 0.08 * U, 0.05 * U, r() * 3); }
    }
    // 花の群れ
    for (let i = 0; i < 230; i++) {
      const x = rx(), z = rz(); if (night(x, z)) continue;
      const c = ['#fffaf0', '#e8485a', '#f8a0b8', '#4a78c8', '#f4c830'][Math.floor(r() * 5)], n0 = 8 + Math.floor(r() * 30), R = 0.4 + r() * 1.1;
      for (let k = 0; k < n0; k++) { const u = x + (r() - 0.5) * R * 2, v = z + (r() - 0.5) * R; g.fillStyle = '#3e6a2c'; dot(g, px(u) + 1, pz(v) + 3, 0.09 * U, 0.05 * U); g.fillStyle = c; dot(g, px(u), pz(v), (0.11 + r() * 0.1) * U); }
    }
    // 池のふち。葦と石
    for (const [x, z, a, b] of PONDS) for (let k = 0; k < 90; k++) {
      const q = r() * TAU, u = x + Math.cos(q) * (a + 0.25) * 0.95 + (r() - 0.5) * 0.4, v = z + Math.sin(q) * (b + 0.25) * 0.95 + (r() - 0.5) * 0.4;
      if (k % 3) { g.strokeStyle = night(u, v) ? '#6a4a6a' : ['#3e6a30', '#7a9a3a', '#c8b860'][k % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(px(u), pz(v)); g.lineTo(px(u) + r() * 6 - 3, pz(v) - (0.25 + r() * 0.35) * U); g.stroke(); }
      else { g.fillStyle = night(u, v) ? '#6a5060' : ['#d8c8b0', '#a89880'][k % 2]; dot(g, px(u), pz(v), (0.08 + r() * 0.14) * U, 0.08 * U, r() * 3); }
    }
    // 行列する小さな動物
    for (let i = 0; i < 46; i++) {
      let x = rx(), z = rz(), a = r() * TAU; const kind = i % 4, c = ['#fffaf0', '#e86a78', '#5a98d0', '#e8a830', '#c8b0a0'][i % 5], n0 = 6 + Math.floor(r() * 9), turn = (r() - 0.5) * 0.3;
      for (let k = 0; k < n0; k++) {
        a += turn; x += Math.cos(a) * 1.0; z += Math.sin(a) * 1.0; if (night(x, z)) continue;
        const X = px(x), Y = pz(z), V = U * 2;
        g.fillStyle = 'rgba(20,35,10,.4)'; dot(g, X + 3, Y + 4, 0.22 * V, 0.09 * V);
        g.fillStyle = c; dot(g, X, Y - 3, 0.17 * V, 0.12 * V); dot(g, X + 0.15 * V, Y - 0.2 * V, 0.08 * V);
        if (kind === 0) { g.fillRect(X + 0.13 * V, Y - 0.42 * V, 3, 0.18 * V); g.fillRect(X + 0.2 * V, Y - 0.4 * V, 2, 0.16 * V); }
        else if (kind === 1) { g.fillStyle = '#d8582a'; g.fillRect(X + 0.2 * V, Y - 0.22 * V, 0.14 * V, 2); }
        else if (kind === 2) { g.fillStyle = '#c83a4a'; g.beginPath(); g.moveTo(X + 0.08 * V, Y - 0.24 * V); g.lineTo(X + 0.15 * V, Y - 0.46 * V); g.lineTo(X + 0.22 * V, Y - 0.24 * V); g.fill(); }
        else { g.fillStyle = '#fff0d8'; dot(g, X - 0.04 * V, Y - 0.2 * V, 0.1 * V, 0.12 * V); }
        g.fillStyle = '#2a2018'; g.fillRect(X - 3, Y, 4, 8); g.fillRect(X + 3, Y, 4, 8);
      }
    }
    // 火の映る赤い水
    for (const [x, z, a, b] of [[-15, -23, 4, 2.6], [-2, -26, 3, 2], [4, -5, 2.6, 3], [-19, -36, 4.5, 3], [-13, -4, 3.5, 2.5], [1, -40, 4, 2.4]]) {
      g.fillStyle = '#5a1a28'; dot(g, px(x), pz(z), (a + 0.3) * U, (b + 0.3) * U, 0.4); g.fillStyle = '#100c24'; dot(g, px(x), pz(z), a * U, b * U, 0.4);
      for (let k = 0; k < 46; k++) { g.fillStyle = ['#ff5a2a', '#ffb040', '#c82a2a'][k % 3]; g.fillRect(px(x + (r() - 0.65) * a * 1.1), pz(z + (r() - 0.5) * b * 1.2), (0.3 + r() * 1.1) * U, 0.14 * U); }
    }
    // 小さな生き物。鹿、鳥、奇妙な丸い子、魚
    for (let i = 0; i < 800; i++) {
      const x = rx(), z = rz(), n = night(x, z), X = px(x), Y = pz(z), k = i % 5, c = n ? ['#e8a05a', '#c85a5a', '#8ab0c0', '#d8c0a0'][i % 4] : ['#fffaf0', '#f28a9a', '#6aa8d8', '#e8c048', '#d84a3a'][i % 5];
      g.fillStyle = 'rgba(20,30,10,.35)'; dot(g, X + 4, Y + 3, 0.34 * U, 0.14 * U);
      g.fillStyle = c;
      if (k === 0) { dot(g, X, Y - 6, 0.28 * U, 0.16 * U); g.fillRect(X - 5, Y - 4, 2, 8); g.fillRect(X + 3, Y - 4, 2, 8); dot(g, X + 8, Y - 13, 4); g.fillRect(X + 6, Y - 20, 2, 8); }
      else if (k === 1) { dot(g, X, Y - 5, 6, 8); dot(g, X + 3, Y - 16, 4); g.fillStyle = '#d8582a'; g.fillRect(X + 6, Y - 17, 10, 2); }
      else if (k === 2) { dot(g, X, Y - 7, 8); g.fillStyle = '#20182a'; dot(g, X + 2, Y - 9, 1.6); dot(g, X - 3, Y - 9, 1.6); g.fillRect(X - 4, Y, 2, 5); g.fillRect(X + 2, Y, 2, 5); }
      else if (k === 3) { flower(g, X, Y, 7 + r() * 6, c, n ? '#ffe080' : '#7a9c3e', 6, r() * 6); }
      else { dot(g, X, Y, 9, 4, r() - 0.5); g.beginPath(); g.moveTo(X - 8, Y); g.lineTo(X - 15, Y - 5); g.lineTo(X - 15, Y + 5); g.fill(); }
    }
    // 夜の火と、黒い町の影
    for (let i = 0; i < 260; i++) {
      const x = rx(), z = rz(); if (!night(x, z)) continue;
      const X = px(x), Y = pz(z), R = (0.7 + r() * 1.8) * U, q = g.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, 'rgba(255,190,90,.85)'); q.addColorStop(0.35, 'rgba(230,80,30,.45)'); q.addColorStop(1, 'rgba(200,40,20,0)'); g.fillStyle = q; dot(g, X, Y, R);
      g.fillStyle = '#0c0a18'; for (let k = 0; k < 4; k++) { const w = 6 + r() * 14, h = 14 + r() * 36; g.fillRect(X - 30 + k * 16, Y - h, w, h); g.beginPath(); g.moveTo(X - 32 + k * 16, Y - h); g.lineTo(X - 30 + k * 16 + w / 2, Y - h - 14); g.lineTo(X - 28 + k * 16 + w, Y - h); g.fill(); }
      g.fillStyle = '#ffc060'; for (let k = 0; k < 7; k++) g.fillRect(X - 28 + r() * 52, Y - 4 - r() * 24, 3, 4);
    }
    // 灰色の丸い世界
    g.save(); g.beginPath(); g.arc(px(23), pz(25.3), 7.4 * U, 0, TAU); g.clip();
    g.fillStyle = '#b4b2a6'; g.fillRect(px(14), pz(17), 18 * U, 18 * U); speckle(g, s, r, 0, ['#000'], 1, 1);
    for (let i = 0; i < 260; i++) { g.fillStyle = ['#9a988e', '#c8c6ba', '#85837a', '#d8d6ca'][i % 4]; dot(g, px(16 + r() * 14), pz(18 + r() * 14), (0.3 + r()) * U, (0.15 + r() * 0.5) * U, r() * 3); }
    g.restore();
  }),
  // 扉の裏の灰色の絵
  wing: () => pic('wing', 512, (g, s, r) => {
    g.fillStyle = '#6a685e'; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, ['#5c5a52', '#7a786e'], 2, 8);
    g.strokeStyle = '#d8d6c8'; g.lineWidth = 9; g.beginPath(); g.arc(0, s * 0.52, s * 0.82, -Math.PI / 2, Math.PI / 2); g.stroke();
    g.fillStyle = '#8a887c'; g.beginPath(); g.moveTo(0, s * 0.6); for (let x = 0; x <= s * 0.8; x += 24) g.lineTo(x, s * 0.6 + Math.sin(x * 0.04) * 16 - (x % 72 ? 0 : 30)); g.lineTo(s * 0.7, s * 0.9); g.lineTo(0, s); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#a8a69a', '#c8c6b8', '#4e4c46'][i % 3]; const x = r() * s * 0.6, y = s * 0.55 + r() * s * 0.3; dot(g, x, y, 8 + r() * 16, 10 + r() * 14); g.fillRect(x - 2, y, 4, 26); }
    g.strokeStyle = '#c8a860'; g.lineWidth = 26; g.strokeRect(10, 10, s - 20, s - 20);
  }),
};

// ───── 遠景。画面の上の方の地面と飾りを、地平線の絵に描き替える。道と足場はその手前に残る
const HZ = { night: { value: 0 }, pan: { value: 0 }, time: { value: 0 } };
const HZ_GLSL = `
uniform float night, pan, time; varying vec4 hzc; varying float hza;
float hzh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hzn(float x){ float i = floor(x), f = fract(x); return mix(hzh(vec2(i, 1.)), hzh(vec2(i + 1., 1.)), f * f * (3. - 2. * f)); }
vec3 hzl(vec3 c){ return pow(c, vec3(2.2)); }
// 丸い柱、ふくらんだ頭、とがった先の奇妙な建物
float hzt(float x, float y, float base, float w, float k, out float glow, out float win){
  float i = floor(x / w), h = hzh(vec2(i, k)), dx = x - (i + .3 + .4 * hzh(vec2(i, k + 3.))) * w;
  float r = w * (.05 + .06 * hzh(vec2(i, k + 5.))), top = base + w * (.18 + .42 * hzh(vec2(i, k + 7.))), o = 0.;
  glow = 0.; win = 0.;
  if (h < .25) return 0.;
  if (abs(dx) < r && y < top) o = 1.;
  if (h > .7) { if (length(vec2(dx, (y - top) * 1.25)) < r * 2.3) o = 1.; }
  else if (h > .45) { if (y >= top && y < top + r * 4. && abs(dx) < r * 1.7 * (1. - (y - top) / (r * 4.))) o = 1.; }
  else { float d = length(vec2(dx, y - top)); if (d < r * 2.6 && d > r * 1.5) o = 1.; }
  if (abs(dx) < r * .3 && y >= top && y < top + r * 6.) o = 1.;
  glow = exp(-length(vec2(dx, (y - top - r * 3.) * .8)) / (w * .16)) * step(.55, hzh(vec2(i, k + 9.)));
  if (o > .5 && y < top) win = step(.72, hzh(floor(vec2(x * 210., y * 150.))));
  return o;
}
vec3 hzpaint(vec3 ground){
  vec2 s = hzc.xy / hzc.w * .5 + .5; float x = s.x * hza, y = s.y;
  if (y < .58) return ground;
  vec3 air = mix(hzl(vec3(.63, .76, .78)), hzl(vec3(.17, .09, .22)), night);
  vec3 col = mix(ground, air, smoothstep(.58, .7, y) * .65);
  float a = x + pan * 1.6, b = x + pan, c = x + pan * .55, g, w;
  float h1 = .695 + .035 * hzn(a * 3.1) + .012 * hzn(a * 11.), h2 = .74 + .05 * hzn(b * 2.3 + 7.) + .012 * hzn(b * 9.), h3 = .785 + .045 * hzn(c * 1.9 + 13.);
  float edge = .67 + .012 * hzn(a * 7.);
  if (y < edge) return col;
  vec3 sky = mix(hzl(vec3(.95, .93, .82)), hzl(vec3(.52, .72, .87)), smoothstep(.79, .97, y));
  sky = mix(sky, hzl(vec3(.99, .98, .95)), smoothstep(.56, .9, hzn(c * 2.5 + 3.) * .6 + hzn(c * 8. + y * 30.) * .4) * smoothstep(.8, .88, y) * .7);
  vec3 nsky = mix(hzl(vec3(.62, .17, .1)), hzl(vec3(.05, .05, .14)), smoothstep(.76, .93, y + .03 * hzn(c * 4. + time * .15)));
  nsky += hzl(vec3(.9, .85, .7)) * step(.996, hzh(floor(vec2(c * 190., y * 190.)))) * smoothstep(.83, .88, y);
  vec3 o = mix(sky, nsky, night);
  // 奥の層ほど青く淡い
  float t3 = hzt(c, y, h3 - .015, .16, 31., g, w);
  o += hzl(vec3(1., .45, .12)) * g * night * (.8 + .25 * sin(time * 7. + c * 40.));
  if (y < h3 || t3 > .5) o = mix(hzl(vec3(.56, .70, .82)), hzl(vec3(.22, .08, .16)), night);
  float t2 = hzt(b, y, h2 - .02, .23, 53., g, w);
  o += hzl(vec3(1., .5, .1)) * g * night * (.9 + .3 * sin(time * 9. + b * 30.));
  if (y < h2 || t2 > .5) {
    vec3 d = mix(hzl(vec3(.42, .60, .70)), hzl(vec3(.50, .66, .66)), smoothstep(.5, .7, hzn(b * 13. + y * 60.)));
    if (t2 > .5 && y > h2 - .012) d = mix(hzl(vec3(.45, .58, .76)), hzl(vec3(.78, .60, .70)), step(.6, hzh(vec2(floor(b / .23), 2.))));
    o = mix(d, hzl(vec3(.11, .05, .12)), night);
    o += hzl(vec3(1., .62, .2)) * w * night;
  }
  float t1 = hzt(a, y, h1 - .03, .34, 71., g, w);
  if (y < h1 || t1 > .5) {
    vec3 d = mix(hzl(vec3(.46, .63, .50)), hzl(vec3(.62, .73, .50)), smoothstep(.35, .7, hzn(a * 17. + y * 90.) * .6 + hzn(a * 47. - y * 210.) * .4));
    d = mix(d, hzl(vec3(.30, .46, .40)), step(.8, hzh(floor(vec2(a * 110., y * 130.)))) * .8);
    if (t1 > .5 && y > h1 - .02) d = mix(hzl(vec3(.80, .50, .55)), hzl(vec3(.36, .53, .72)), step(.55, hzh(vec2(floor(a / .34), 4.))));
    o = mix(d, hzl(vec3(.06, .035, .09)), night);
    o += hzl(vec3(1., .55, .15)) * w * night;
  }
  // 水。昼は空を、夜は赤い火を映す
  float pond = step(y, h1 - .012) * smoothstep(.55, .62, hzn(a * 4.2 + 21.) * .8 + hzn(y * 130.) * .2);
  float line = step(.55, hzh(vec2(floor(a * 55. + 9. * hzn(y * 300.)), floor(y * 260.))));
  vec3 wd = mix(hzl(vec3(.60, .78, .86)), hzl(vec3(.90, .94, .90)), line * .6);
  vec3 wn = hzl(vec3(.07, .04, .14)) + hzl(vec3(1., .33, .08)) * line * (.55 + .45 * sin(time * 5. + y * 700. + a * 20.)) * smoothstep(.35, .7, hzn(a * 6. + 2.));
  o = mix(o, mix(wd, wn, night), max(pond, night * step(y, h1 - .012) * .55));
  return mix(col, o, smoothstep(edge, edge + .012, y));
}
`;
const far = (m) => {
  const q = m.clone();
  q.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, HZ);
    sh.vertexShader = 'varying vec4 hzc; varying float hza;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nhzc = gl_Position; hza = projectionMatrix[1][1] / projectionMatrix[0][0];');
    sh.fragmentShader = HZ_GLSL + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = hzpaint(gl_FragColor.rgb);');
  };
  q.customProgramCacheKey = () => 'tobira-far';
  return q;
};
const std = (k, o) => once('m-' + k, () => new THREE.MeshStandardMaterial(o));
const M = {
  paint: () => std('paint', { vertexColors: true, roughness: 0.72 }),
  gloss: () => once('m-gloss', () => phys({ vertexColors: true, roughness: 0.5, clearcoat: 0.3 })),
  gold: () => std('gold', { vertexColors: true, roughness: 0.3, metalness: 0.7 }),
  glow: () => once('m-glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.35, 1.35, 1.35) })),
  // 夜に沈まないように、色を少しだけ自分で光らせる
  lit: () => once('m-lit', () => new THREE.MeshBasicMaterial({ vertexColors: true })),
  glass: () => once('m-glass', () => phys({ color: '#d8f0ff', roughness: 0.06, transparent: true, opacity: 0.26, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true })),
};
const floorMat = (k, emi) => std('floor-' + k, { map: P[k](), bumpMap: P[k](), bumpScale: 0.8, vertexColors: true, roughness: 0.78, ...(emi ? { emissive: lin('#ffffff'), emissiveMap: P[k](), emissiveIntensity: emi } : {}) });
const glassy = (geo, p, r, s) => { const m = fx(new THREE.Mesh(geo, M.glass())); m.position.set(...p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); return m; };

// ───── 生き物と、ふしぎなもの。list に塗った形を足す
const strawberry = (to, x, y, z, s, tilt = [0, 0, 0]) => {
  const M0 = new THREE.Matrix4().copy(place([x, y, z], tilt, s)), a = [];
  a.push(G(lathe([[0, 0], [0.28, 0.12], [0.62, 0.55], [0.86, 1.05], [0.84, 1.45], [0.6, 1.72], [0.25, 1.82], [0, 1.8]], 14), '#b81e34', '#f2525a'));
  for (let i = 0; i < 18; i++) { const h = 0.3 + (i % 8) * 0.19, R = h < 0.6 ? 0.2 + h * 0.62 : h < 1.05 ? 0.66 + (h - 0.6) * 0.46 : h < 1.45 ? 0.87 : 0.87 - (h - 1.45) * 0.95, q = i * 2.4; a.push(C(cone(0.055, 0.03, 4), '#ffe890', [Math.cos(q) * R, h, Math.sin(q) * R])); }
  for (let i = 0; i < 7; i++) { const q = i * TAU / 7; a.push(C(ball(0.36, 6, 3), i % 2 ? '#5a9a3a' : '#7ab84a', [Math.cos(q) * 0.33, 1.82, Math.sin(q) * 0.33], [0, -q, -0.25], [1.25, 0.18, 0.55])); }
  a.push(C(tube([[0, 1.8, 0], [0.05, 2.05, 0], [0.22, 2.2, 0.05]], 0.06, 8, 5), '#4a7a2a'));
  for (const g of a) to.push(g.applyMatrix4(M0));
};
// 長いくちばしの大きな鳥。向きは +x
const bird = (to, x, y, z, s, yaw, body, belly, legs = 0.9) => {
  const M0 = new THREE.Matrix4().copy(place([x, y, z], [0, yaw, 0], s)), a = [];
  for (const e of [-0.28, 0.28]) { a.push(C(pole(0.05, 0.05, legs, 6), '#c8682a', [0, legs / 2, e])); a.push(C(ball(0.16, 8, 4), '#c8682a', [0.1, 0.03, e], [0, 0, 0], [1.6, 0.3, 0.8])); }
  a.push(G(ball(0.72, 14, 10), belly, body, [0, legs + 0.55, 0], [0, 0, 0.28], [1.2, 0.95, 0.85]));
  a.push(C(cone(0.34, 1.2, 8), body, [-1.1, legs + 0.62, 0], [0, 0, Math.PI / 2 - 0.3]));
  for (const e of [-0.6, 0.6]) for (let k = 0; k < 3; k++) a.push(C(ball(0.3, 8, 5), k % 2 ? '#f6e0d0' : body, [-0.15 - k * 0.3, legs + 0.62 - k * 0.07, e], [0, 0, 0.2], [1.3 - k * 0.2, 0.7, 0.2]));
  a.push(C(tube([[0.45, legs + 0.9, 0], [0.85, legs + 1.35, 0], [0.72, legs + 1.75, 0], [0.9, legs + 2, 0]], 0.2, 14, 8), body));
  a.push(C(ball(0.34, 12, 9), body, [0.95, legs + 2.08, 0]));
  a.push(C(cone(0.13, 0.95, 8), '#f0a832', [1.6, legs + 2.0, 0], [0, 0, -Math.PI / 2 - 0.1]));
  for (const e of [-0.27, 0.27]) { a.push(C(ball(0.1, 8, 6), '#ffffff', [1.1, legs + 2.16, e])); a.push(C(ball(0.05, 6, 5), '#241820', [1.16, legs + 2.16, e * 1.25])); }
  for (let k = -1; k < 2; k++) a.push(C(cone(0.06, 0.45, 5), '#d84a5a', [0.86 - k * 0.12, legs + 2.52, 0], [0, 0, 0.35 + k * 0.3]));
  for (const g of a) to.push(g.applyMatrix4(M0));
};
// ふしぎな形の岩の塔。桃か青の、ふくらみと角と珠
const spire = (to, x, z, h, r, pink) => {
  const base = pink ? ['#d8708a', '#f8b8bc'] : ['#5a86c0', '#b8d8f0'], alt = pink ? ['#7aa0cc', '#cce4f4'] : ['#d87890', '#f8c0c0'];
  const R = 0.5 + r() * 0.35, y0 = GROUND;
  to.push(G(lathe([[R * 2.2, 0], [R * 0.9, h * 0.1], [R * 0.55, h * 0.3], [R * 0.5, h * 0.55], [R * 0.3, h * 0.62], [0, h * 0.62]], 10), ...base, [x, y0, z]));
  to.push(G(ball(R * 1.5, 14, 10), ...alt, [x, y0 + h * 0.66, z], [0, 0, 0], [1, 0.85, 1]));
  to.push(C(torus(R * 1.55, 0.09, 6, 24), '#f4d890', [x, y0 + h * 0.66, z], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + r(); to.push(C(cone(0.12, 1 + r(), 6), base[0], [x + Math.cos(a) * R * 1.7, y0 + h * 0.7, z + Math.sin(a) * R * 1.7], [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1])); to.push(C(ball(0.17, 8, 6), alt[0], [x + Math.cos(a) * R * 2.3, y0 + h * 0.7 + (i % 2) * 0.4, z + Math.sin(a) * R * 2.3])); }
  to.push(G(lathe([[R * 0.5, 0], [R * 0.7, h * 0.07], [R * 0.2, h * 0.14], [R * 0.45, h * 0.2], [R * 0.08, h * 0.26], [0.04, h * 0.34], [0, h * 0.34]], 8), ...base, [x, y0 + h * 0.72, z]));
  to.push(C(torus(R * 0.55, 0.07, 6, 18, Math.PI * 1.4), '#f4d890', [x, y0 + h * 1.1, z], [0, Math.PI / 4, -0.2]));
};
// 貝
const shell = (to, x, y, z, s, yaw, c1, c2) => {
  for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.3; to.push(G(ball(0.5, 8, 6), c1, k % 2 ? c2 : '#fff0e8', [x + Math.sin(a + yaw) * 0.55 * s, y + 0.3 * s + Math.cos(a) * 0.45 * s, z + Math.cos(a + yaw) * 0.12 * s], [0, yaw, -a], [0.3 * s, 1.15 * s, 0.34 * s])); }
  to.push(C(ball(0.2 * s, 10, 8), '#fff8f0', [x, y + 0.2 * s, z + 0.2 * s]));
};
const egg = (to, x, y, z, s, yaw = 0, c = '#f8ecd8') => to.push(G(ball(0.6, 14, 10), '#c8a890', c, [x, y + 0.66 * s, z], [0, yaw, 0.12], [s, s * 1.25, s]));
// 大きな耳
const ear = (to, x, y, z, s, yaw, roll) => {
  const M0 = new THREE.Matrix4().copy(place([x, y, z], [0, yaw, roll], s)), a = [];
  a.push(G(ball(1, 16, 12), '#b86a70', '#f0b4a8', [0, 2.1, 0], [0, 0, 0], [1.25, 1.9, 0.34]));
  a.push(C(torus(1, 0.2, 8, 30, Math.PI * 1.65), '#f6c4b4', [0.02, 2.25, 0.28], [0, 0, -0.9], [0.95, 1.45, 1]));
  a.push(C(torus(0.5, 0.15, 6, 20, Math.PI * 1.3), '#c87878', [-0.1, 1.95, 0.36], [0, 0, -0.4], [1, 1.35, 1]));
  a.push(C(ball(0.34, 10, 8), '#5a2a48', [0.05, 1.6, 0.3], [0, 0, 0], [0.8, 1, 0.5]));
  a.push(C(ball(0.55, 10, 8), '#e8a498', [0, 0.45, 0], [0, 0, 0], [1, 0.8, 0.45]));
  for (const g of a) to.push(g.applyMatrix4(M0));
};
// 大きなリュートと手回し琴、笛
const lute = (to, x, y, z, s, yaw, roll) => {
  const M0 = new THREE.Matrix4().copy(place([x, y, z], [0, yaw, roll], s)), a = [];
  a.push(G(ball(1, 16, 12), '#8a3a20', '#e89a48', [0, 1.2, 0], [0, 0, 0], [1, 1.3, 0.55]));
  a.push(C(pole(0.7, 0.7, 0.05, 24), '#f4cc80', [0, 1.1, 0.53], [Math.PI / 2, 0, 0], [1.1, 1, 1.4]));
  a.push(C(pole(0.22, 0.22, 0.06, 16), '#3a1a20', [0, 1.3, 0.56], [Math.PI / 2, 0, 0]));
  a.push(C(block(0.28, 2.2, 0.16), '#6a3018', [0, 3.3, 0.42]));
  a.push(C(block(0.3, 0.8, 0.16), '#6a3018', [0, 4.6, 0.2], [-0.8, 0, 0]));
  for (let k = -1; k < 2; k++) a.push(C(pole(0.012, 0.012, 3.7, 4), '#fff4d0', [k * 0.07, 2.55, 0.6]));
  for (const g of a) to.push(g.applyMatrix4(M0));
};
const bagpipe = (to, x, y, z, s) => {
  to.push(G(ball(0.9, 14, 10), '#a8485a', '#f0a0a8', [x, y, z], [0, 0, 0.4], [1.2 * s, 0.9 * s, s]));
  for (const [dx, dy, a] of [[-0.3, 1.1, 0.35], [0.45, 1.0, -0.35], [1.2, 0.2, -1.5]]) { to.push(C(pole(0.09, 0.13, 1.4 * s, 8), '#8a5a2a', [x + dx * s, y + dy * s, z], [0, 0, a])); to.push(C(cone(0.3 * s, 0.4 * s, 10), '#e8b860', [x + (dx - Math.sin(a) * 0.8) * s, y + (dy + Math.cos(a) * 0.8) * s, z], [0, 0, a + Math.PI])); }
};

const BLOOM = ['#ffe9a0', '#ff9ab0', '#a8d8ff', '#ffffff', '#ff6a5a'];
const inNight = (p) => p.x < 4.5 && p.z < 9;

export default {
  ground: GROUND, dust: [0.05, 0.5, '#fff0d8'],
  floor: { parlor: ['#ffffff', '#f0f0ec'], fair: ['#ffffff', '#f6ecec'], court: ['#ffffff', '#eef4e0'], tower: ['#ffffff', '#e4e0f4'], station: ['#ffffff', '#f4e4d0'], sweets: ['#ffffff', '#f0e0f0'], ice: ['#ffffff', '#e4f4fc'], table: ['#e8e4ff', '#d8d0f0'] },
  trim: { color: '#f2cc78', metalness: 0.55, roughness: 0.3 },
  skirt: (w) => Math.min(Math.max(w.a[1], w.b[1]) - GROUND + 0.1, 1.5),
  mat: (n) => ({ parlor: () => floorMat('grey'), fair: () => floorMat('garden'), court: () => floorMat('meadow'), tower: () => floorMat('night', 0.22), station: () => floorMat('harp', 0.2), sweets: () => floorMat('town', 0.2), ice: () => floorMat('ice', 0.18), table: () => floorMat('night', 0.3) }[n] || (() => floorMat('meadow')))(),
  side: (n) => {
    const dark = ['tower', 'station', 'sweets', 'table', 'ice'].includes(n), k = dark ? 'nrock' : 'rock';
    return std('side-' + (n === 'parlor' ? 'grey' : k), { map: P[n === 'parlor' ? 'grey' : k](), roughness: 0.85, side: THREE.DoubleSide, ...(dark ? { emissive: lin('#ffffff'), emissiveMap: P.nrock(), emissiveIntensity: 0.35 } : {}) });
  },
  // ガラスの管の道。床は空色の硝子、まわりに金の輪
  sheet(s, kit) {
    const g = new THREE.Group();
    const m = std('pipe', { color: '#bfe4f4', roughness: 0.12, metalness: 0.2, side: THREE.DoubleSide, emissive: lin('#3a6a98'), emissiveIntensity: 0.5 });
    g.add(sheetMesh(s, m, m, kit.anim, 0.04));
    const hoops = [], shells = [];
    for (let k = 0; k <= 8; k++) { const i = Math.round(k / 8 * s.nu), a = s.pts[i], b = s.pts[s.nv * (s.nu + 1) + i], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.3, (a[2] + b[2]) / 2]; hoops.push(C(torus(1.22, 0.05, 6, 24, Math.PI), k % 2 ? '#f4cc70' : '#f090a0', c)); }
    g.add(joined(hoops, M.gold(), false));
    return g;
  },
  rails(list) {
    const g = new THREE.Group(), to = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], [x, y, z] = q.c, add = (geo) => to.push(geo.applyMatrix4(X));
      const n = Math.max(1, Math.round(L / 0.95)), col = z > 21.8 && y < 3 ? ['#9a988c', '#dad8cc'] : inNight({ x, z }) || z < -7 ? ['#8a5a9a', '#ffb45a'] : ['#e8788c', '#fff0c8'];
      add(C(pole(0.055, 0.055, L, 7), col[0], [0, h - 0.04, 0], [0, 0, Math.PI / 2]));
      for (let i = 0; i <= n; i++) { const a = -L / 2 + i * L / n; add(C(pole(0.04, 0.07, h * 2, 6), col[0], [a, 0, 0])); add(C(ball(0.11, 6, 4), col[1], [a, h + 0.07, 0])); }
      for (let i = 0; i < n; i++) add(C(torus(L / n * 0.34, 0.025, 3, 8, Math.PI), col[0], [-L / 2 + (i + 0.5) * L / n, h - 0.06, 0], [Math.PI, 0, 0]));
    }
    if (to.length) g.add(joined(to, M.gloss()));
    return g;
  },
  jelly({ w, h, d }) { // 苺の畑。頭の平らな大きな苺の上を弾む
    const g = new THREE.Group(), a = [], top = h / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
      const x = -w / 2 + (i + 0.5) * w / 2, z = -d / 2 + (j + 0.5) * d / 3, R = w / 4 - 0.02;
      a.push(G(lathe([[0, -3.1], [R * 0.35, -2.9], [R * 0.82, -2.2], [R * 1.1, -1.35], [R * 1.12, -0.65], [R, -0.14], [R * 0.82, 0], [0, 0.0]], 20), '#a81830', '#f4525c', [x, top, z], [0, 0, 0], [1, 1, d / 6 / R]));
      for (let k = 0; k < 34; k++) { const q = k * 2.4, rr = 0.15 + (k % 6) * 0.17 * R / 1.2; a.push(C(ball(0.05, 5, 4), '#ffe890', [x + Math.cos(q) * rr, top + 0.004, z + Math.sin(q) * rr * d / 6 / R], [0, q, 0], [1.5, 0.3, 1])); }
      for (let k = 0; k < 44; k++) { const q = k * 2.4, y = -0.35 - (k % 8) * 0.24, rr = R * (y > -0.65 ? 1.09 : y > -1.35 ? 1.13 : 0.98); a.push(C(new THREE.OctahedronGeometry(0.085), '#ffe070', [x + Math.cos(q) * rr, top + y, z + Math.sin(q) * rr * d / 6 / R], [0, -q, 0], [0.7, 1.4, 0.7])); }
      a.push(C(tube([[0, -3, 0], [(i ? 0.3 : -0.3), -4.6, 0], [0, -6.6, 0.2]], 0.13, 10, 5), '#5a8a34', [x, top, z]));
      for (let k = 0; k < 6; k++) { const q = k * TAU / 6; a.push(C(ball(0.3, 8, 4), '#6aa83e', [x + R * 0.8 + Math.cos(q) * 0.22, top + 0.01, z - d / 12 + Math.sin(q) * 0.22], [0, -q, 0], [1.2, 0.08, 0.45])); }
    }
    g.add(joined(a, M.gloss())); return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), follow = () => kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    const squash = () => kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 30) * Math.exp(-a * 7) * 0.22 : 0; g.scale.set(1 + k, 1 - k, 1 + k); });
    const l = [];
    if (m.type === 'bump') {
      if (m.skin === 'fountain') { // 桃色の噴水
        l.push(G(lathe([[1.3, 0], [1.42, 0.3], [1.15, 0.5], [0.95, 0.36], [0.5, 0.34], [0.45, 1.1], [0.95, 1.45], [1.02, 1.62], [0.3, 1.75], [0.22, 2.6], [0.62, 3], [0.66, 3.14], [0.14, 3.3], [0.09, 4.1], [0, 4.6]], 22), '#d8607c', '#ffc0c8'));
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8; l.push(C(ball(0.13, 8, 6), i % 2 ? '#9cc8f0' : '#ffe8a0', [Math.cos(a) * 1.02, 1.72, Math.sin(a) * 1.02])); l.push(C(cone(0.09, 0.6, 6), '#e87890', [Math.cos(a) * 0.62, 3.4, Math.sin(a) * 0.62], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9])); }
        l.push(C(ball(0.34, 14, 10), '#8ab8e8', [0, 3.55, 0]), C(torus(0.5, 0.05, 6, 24, Math.PI * 1.3), '#f4cc70', [0, 4.55, 0], [0, Math.PI / 4, -0.3]));
        g.add(joined(l, M.gloss()));
        const n = 90, drops = fx(new THREE.InstancedMesh(ball(0.06, 5, 4), new THREE.MeshBasicMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.85 }), n)); drops.frustumCulled = false; g.add(drops);
        kit.anim.push((t) => { for (let i = 0; i < n; i++) { const a = i % 9 * TAU / 9 + 0.2, q = (t * 0.7 + i / n * 9) % 1; drops.setMatrixAt(i, place([Math.cos(a) * (0.2 + q * 0.85), 3.15 + q * 0.9 - q * q * 2.6, Math.sin(a) * (0.2 + q * 0.85)], null, 0.8 + (i % 3) * 0.2)); } drops.instanceMatrix.needsUpdate = true; });
      } else if (m.skin === 'shell') { shell(l, 0, 0, 0, 0.8, 0.7, '#f0909c', '#f8c4b8'); g.add(joined(l, M.gloss())); squash(); }
      else if (m.skin === 'egg') { egg(l, 0, 0, 0, 0.62, 0.3); for (const e of [-0.14, 0.14]) l.push(C(ball(0.05, 6, 5), '#2a1a28', [0.3 + e * 0.6, 0.55, 0.3 - e * 0.6])); l.push(C(cone(0.22, 0.34, 10), '#d8485a', [0, 0.95, 0], [0, 0, 0.15])); g.add(joined(l, M.gloss())); squash(); }
      else { strawberry(l, 0, 0, 0, 0.45); g.add(joined(l, M.gloss())); squash(); }
      g.position.set(m.x, m.y, m.z); return g;
    }
    if (m.type === 'slider') { // 歩くふしぎな生き物
      const fish = m.skin === 'walker';
      for (const e of [-0.14, 0.14]) l.push(C(pole(0.05, 0.05, 0.42, 5), '#d88a30', [e, 0.21, 0]), C(ball(0.11, 6, 4), '#6a3a2a', [e, 0.03, 0.07], [0, 0, 0], [1, 0.5, 1.6]));
      if (fish) { l.push(G(ball(0.34, 12, 9), '#f8d0c0', '#5a9ad0', [0, 0.66, 0], [0, 0, 0], [0.9, 0.9, 1.5]), C(cone(0.26, 0.45, 8), '#e85a5a', [0, 0.7, -0.6], [-Math.PI / 2, 0, 0], [0.3, 1, 1])); l.push(C(cone(0.17, 0.4, 10), '#e8b840', [0, 1.1, 0.05], [0, 0, 0.1])); }
      else l.push(G(ball(0.34, 12, 9), '#f4d0a0', '#e86a78', [0, 0.68, 0], [0, 0, 0], [1, 1.1, 1]), C(cone(0.1, 0.6, 7), '#f0b040', [0, 0.72, 0.56], [Math.PI / 2, 0, 0]), C(cone(0.24, 0.5, 10), '#4a7ac0', [0, 1.22, -0.02], [-0.2, 0, 0]));
      for (const e of [-0.17, 0.17]) l.push(C(ball(0.09, 8, 6), '#ffffff', [e, 0.8, fish ? 0.4 : 0.26]), C(ball(0.045, 6, 5), '#1c1020', [e * 1.1, 0.8, fish ? 0.48 : 0.34]));
      g.add(joined(l, M.gloss()));
      kit.anim.push((t) => { g.position.set(m.px, m.py + Math.abs(Math.sin(t * 7)) * 0.07, m.pz); const d = m.vx || 0; if (Math.abs(d) > 0.05) g.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; g.rotation.z = Math.sin(t * 7) * 0.09; });
      return g;
    }
    if (m.type === 'striker') { // 大鳥。くちばしの先の玉を遠くへはじく
      const body = [], head = [];
      const b0 = [1.9, 0, -2.6];
      body.push(C(pole(0.13, 0.13, 6.3, 6), '#e07a28', [b0[0] - 0.4, -3.1, b0[2]]), C(pole(0.13, 0.13, 6.3, 6), '#e07a28', [b0[0] + 0.5, -3.1, b0[2]]));
      body.push(G(ball(1.25, 18, 12), '#f8ecd0', '#1a8a86', [b0[0], 0.7, b0[2]], [0, -0.5, 0.35], [1.35, 0.95, 0.9]));
      // 扇の尾
      for (let k = 0; k < 7; k++) { const q = (k - 3) * 0.27; body.push(C(cone(0.3, 3, 8), ['#1a8a86', '#f4b838', '#e0485a', '#2a5ab0'][k % 4], [b0[0] + 1.9 + Math.cos(q) * 0.5, 1.5 + Math.sin(q) * 1.3, b0[2] - 0.8 + q * 0.3], [0, -0.45, -Math.PI / 2 + q + 0.25], [1, 1, 0.3])); }
      head.push(C(tube([[1.3, 1.0, -2.2], [1.9, 1.75, -1.4], [2.2, 1.6, -0.7], [2.25, 1.15, -0.1]], 0.36, 14, 8), '#1a8a86'));
      head.push(C(ball(0.66, 16, 12), '#2aa098', [2.2, 1.12, 0]));
      head.push(C(cone(0.36, 2.2, 10), '#f49a20', [0.8, 1.02, 0], [0, 0, Math.PI / 2 + 0.06]), C(cone(0.24, 1.7, 8), '#e07818', [1.05, 0.4, 0], [0, 0, Math.PI / 2 + 0.34]));
      for (const z of [0.5, -0.5]) head.push(C(ball(0.26, 10, 8), '#ffffff', [1.95, 1.4, z]), C(ball(0.13, 8, 6), '#1a1020', [1.8, 1.42, z * 1.34]));
      for (let k = 0; k < 4; k++) head.push(C(cone(0.13, 1.1 - k * 0.14, 7), ['#e0485a', '#f4b838'][k % 2], [2.3 + k * 0.24, 2.05 - k * 0.1, 0], [0, 0, -0.3 - k * 0.3]));
      const h = new THREE.Group(); h.add(joined(head, M.gloss())); g.add(joined(body, M.gloss()), h); g.position.set(m.x, m.y, m.z);
      const wings = [1, -1].map((side) => { const l = []; for (let k = 0; k < 4; k++) l.push(C(ball(0.55, 9, 6), ['#f4b838', '#e0485a', '#f8ecd0', '#2a5ab0'][k], [0.3 + k * 0.55, -k * 0.1, side * (0.35 - k * 0.04)], [0, 0, 0.12 * k], [1.3, 0.55, 0.22])); const wg = joined(l, M.gloss()); wg.position.set(b0[0] - 0.4, 1.15, b0[2] + side * 1.0); g.add(wg); return wg; });
      // 飛んだ跡に舞う羽根
      const N = 36, trail = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ toneMapped: false }), N), born = new Array(N).fill(-9), at = born.map(() => new THREE.Vector3()), O2 = new THREE.Object3D(), col = new THREE.Color();
      for (let i = 0; i < N; i++) { O2.scale.setScalar(0); O2.updateMatrix(); trail.setMatrixAt(i, O2.matrix); trail.setColorAt(i, col.set(['#ffe890', '#ff8a9a', '#8ae0d8', '#ffffff'][i % 4])); }
      trail.frustumCulled = false; g.add(trail); let n = 0, last = 0;
      kit.anim.push((t, w) => {
        const a = w.t - (m.hit || -9), k = a < 0.8 ? Math.sin(Math.min(1, a * 6) * Math.PI / 2) * Math.exp(-Math.max(0, a - 0.16) * 6) : 0; h.position.x = -k * 0.9 + Math.sin(t * 2) * 0.04; h.position.y = k * 0.4;
        wings.forEach((wg, i) => { wg.rotation.x = (i ? -1 : 1) * (a < 2 ? Math.abs(Math.sin(a * 11)) * 0.9 * Math.exp(-a) : 0.08 + Math.sin(t * 2.2) * 0.07); });
        if (a >= 0 && a < 2.2 && w.t - last > 0.045) { last = w.t; born[n] = w.t; at[n].set(w.ball.x - m.x, w.ball.y + 0.3 - m.y, w.ball.z - m.z); n = (n + 1) % N; }
        for (let i = 0; i < N; i++) { const q = w.t - born[i], v = q >= 0 && q < 1.6 ? (1 - q / 1.6) * Math.min(1, q * 5) : 0; O2.position.set(at[i].x + Math.sin(i * 7) * q * 0.5, at[i].y - q * q * 0.35, at[i].z + Math.cos(i * 5) * q * 0.5); O2.rotation.set(q * 4 + i, q * 3, i); O2.scale.set(v * 0.6, v * 1.5, v * 0.3); O2.updateMatrix(); trail.setMatrixAt(i, O2.matrix); }
        trail.instanceMatrix.needsUpdate = true;
      });
      return g;
    }
    if (m.type === 'tray') {
      const hw = m.hw, hd = m.hd;
      if (m.skin === 'bubble') { // 噴水の泡。桃色の珠に運ばれる
        l.push(C(pole(hw * 1.06, hw * 0.8, 0.2, 24), '#f4a0b0', [0, -0.1, 0]), C(torus(hw * 1.06, 0.09, 6, 28), '#ffe0a0', [0, 0, 0], [Math.PI / 2, 0, 0]));
        for (const e of [-hd, hd]) l.push(C(torus(0.75, 0.05, 6, 24, Math.PI), '#f8d080', [0, 0.02, e * 0.98]));
        g.add(joined(l, M.gloss()));
        const s = glassy(ball(1.5, 24, 18), [0, 0.95, 0]); const jet = glassy(pole(0.35, 0.6, 5.2, 14), [0, -2.8, 0]); g.add(s, jet);
        const n = 60, drops = fx(new THREE.InstancedMesh(ball(0.09, 5, 4), new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.8 }), n)); drops.frustumCulled = false; g.add(drops);
        kit.anim.push((t) => { for (let i = 0; i < n; i++) { const q = (t * 0.9 + i * 0.137) % 1, a = i * 2.4; drops.setMatrixAt(i, place([Math.cos(a) * (0.45 + 0.2 * Math.sin(i)), -5 + q * 4.9, Math.sin(a) * (0.45 + 0.2 * Math.sin(i))], null, 1.2 - q * 0.5)); } drops.instanceMatrix.needsUpdate = true; });
      } else if (m.skin === 'gurdy') { // 手回し琴の籠。横の取っ手が回る
        l.push(C(block(hw * 2, 0.24, hd * 2), '#a85a2a', [0, -0.12, 0]), C(block(hw * 2 - 0.3, 0.02, hd * 2 - 0.3), '#e8b060', [0, 0.002, 0]));
        for (const e of [-hd, hd]) { l.push(C(block(hw * 2, 0.1, 0.1), '#f0c060', [0, 0.5, e])); for (let k = -3; k <= 3; k++) l.push(C(pole(0.035, 0.035, 0.5, 5), '#8a3a2a', [k * hw / 3.2, 0.25, e])); }
        for (let k = 0; k < 9; k++) l.push(C(block(0.14, 0.14, 0.3), k % 2 ? '#2a1a28' : '#fff0d8', [-hw + 0.15 + k * 0.21, -0.2, hd + 0.1]));
        l.push(G(ball(0.9, 14, 10), '#7a2a20', '#d88040', [0, -0.75, 0], [0, 0, 0], [1.2, 0.6, 1]));
        g.add(joined(l, M.gloss()));
        const wheel = new THREE.Group(), a = [C(torus(0.85, 0.11, 8, 28), '#f0c060'), C(pole(0.16, 0.16, 0.3, 10), '#8a3a2a', [0, 0, 0], [Math.PI / 2, 0, 0])];
        for (let k = 0; k < 6; k++) a.push(C(pole(0.045, 0.045, 1.6, 5), '#c88040', [0, 0, 0], [0, 0, k * Math.PI / 6]));
        a.push(C(pole(0.07, 0.07, 0.5, 6), '#fff0d0', [0.85, 0, 0.25], [Math.PI / 2, 0, 0]));
        wheel.add(joined(a, M.gold())); wheel.position.set(0, -0.3, -hd - 0.35); g.add(wheel);
        kit.anim.push(() => { wheel.rotation.z = -m.s * 16; });
      } else { // ガラスの管の昇り
        l.push(C(pole(hw * 1.1, hw * 0.9, 0.2, 24), '#7ab8e0', [0, -0.1, 0]), C(torus(hw * 1.1, 0.08, 6, 28), '#f4cc70', [0, 0, 0], [Math.PI / 2, 0, 0]), C(torus(1.15, 0.06, 6, 28), '#f4cc70', [0, 2.1, 0], [Math.PI / 2, 0, 0]));
        for (const e of [-hw, hw]) l.push(C(pole(0.04, 0.04, 2.1, 5), '#f4cc70', [e * 1.08, 1.05, 0]));
        g.add(joined(l, M.gold()), glassy(new THREE.CylinderGeometry(1.15, 1.15, 2.1, 24, 1, true), [0, 1.05, 0]));
      }
      follow(); return g;
    }
    return null;
  },
  goal(Gz, kit) { // 行き着く台。まわりを灰色の球が包み、扉が閉じる
    const g = new THREE.Group(), x = Gz.x + Gz.w / 2, z = Gz.z + Gz.d / 2, h = Gz.h;
    const l = [C(pole(1.9, 1.9, 0.02, 40), '#d8d4c0', [x, h + 0.008, z])];
    for (const [r, c] of [[1.86, '#c8a860'], [1.35, '#e8788c'], [0.8, '#7ab0d8']]) l.push(C(torus(r, 0.05, 5, 48), c, [x, h + 0.03, z], [Math.PI / 2, 0, 0]));
    g.add(joined(l, M.paint(), false));
    const berry = []; strawberry(berry, x + 1.1, h, z - 0.7, 0.75, [0, 0, 0.3]); g.add(joined(berry, M.gloss()));
    const wm = std('wing', { map: P.wing(), roughness: 0.7, side: THREE.DoubleSide, emissive: lin('#ffffff'), emissiveMap: P.wing(), emissiveIntensity: 0.25 });
    const door = (side) => { const o = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(3, 4.6, 0.16), wm); p.position.set(-side * 1.5, 2.3, 0); if (side < 0) p.scale.x = -1; p.castShadow = true; o.add(p); o.position.set(x + side * 3, h, Gz.z - 1.8); g.add(o); return o; };
    const dl = door(-1), dr = door(1);
    const globe = glassy(ball(4.4, 40, 28), [x, h + 0.6, z]); globe.material = M.glass().clone(); g.add(globe);
    kit.anim.push((t, w) => {
      const q = w.tobira; if (q && w.done && q.gt === undefined) q.gt = t;
      const k = q && q.gt !== undefined ? ease(0.1, 2.4, t - q.gt) : 0;
      dl.rotation.y = -(1 - k) * 2.15; dr.rotation.y = (1 - k) * 2.15; globe.visible = k > 0.01; globe.material.opacity = k * 0.3;
    });
    return g;
  },
  check(c, i, kit) { // 通ると灯る桃色のつぼみの灯
    const g = new THREE.Group(), x = c.x + 0.25, z = c.z + 0.25, l = [C(tube([[0, 0, 0], [-0.1, 0.5, 0], [0.04, 0.95, 0]], 0.05, 10, 5), '#5a8a3a'), C(ball(0.2, 8, 5), '#7ab84a', [0.12, 0.3, 0], [0, 0, 0.6], [1.3, 0.25, 0.6]), C(cone(0.05, 0.3, 5), '#d85a70', [0.04, 1.5, 0])];
    const m = new THREE.MeshStandardMaterial({ color: '#f0a0b0', emissive: lin('#ffd080'), emissiveIntensity: 0, roughness: 0.35 }), head = new THREE.Mesh(lathe([[0, 0], [0.22, 0.08], [0.3, 0.26], [0.18, 0.46], [0.05, 0.54], [0, 0.55]], 10), m);
    head.position.set(0.04, 0.9, 0); g.add(joined(l, M.paint()), head); g.position.set(x, c.h, z);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.1; m.emissiveIntensity = k * 1.8; head.scale.setScalar(1 + k * 0.35 + Math.sin(t * 3) * 0.03); head.rotation.y = t; });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#6a9ad0'], [0.45, '#bcd8ec'], [0.6, '#f0e4cc'], [0.7, '#a8c484'], [1, '#6a8a50']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 10; k++) glow(r() * W, H * (0.2 + r() * 0.3), W * (0.04 + r() * 0.06), '255,255,250', 0.6, 0.35);
  },
  post: {
    uniforms: { flood: { value: 0 }, seal: { value: 0 } },
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform float flood, seal; varying vec2 v;
      vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
      float crack(vec2 p){ vec2 i=floor(p), f=fract(p); float a=8., b=8.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); float d=length(o+h2(i+o)-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }
      void main(){
        // 筆のむら。輪郭を少しゆらす
        vec2 q = v / px; vec2 wob = vec2(sin(q.y * .31 + sin(q.x * .17) * 2.), sin(q.x * .27 + sin(q.y * .13) * 2.)) + (h2(floor(q / 3.)) - .5) * 1.4;
        vec2 at = v + wob * px * .4;
        vec3 c = texture2D(tDiffuse, at).rgb * .6 + (texture2D(tDiffuse, at + px * vec2(1.6, .9)).rgb + texture2D(tDiffuse, at - px * vec2(1.6, .9)).rgb) * .2;
        float asp = px.y / px.x, d = length((v - .5) * vec2(asp, 1.)), R = flood * (length(vec2(asp, 1.)) * .5 + .12);
        float in_ = 1. - smoothstep(R - .09, R, d);
        float l = dot(c, vec3(.3, .55, .15));
        vec3 grey = vec3(l * 1.04, l * 1.03, l * .95);
        grey = mix(grey, c, seal * smoothstep(.3, .5, c.r - max(c.g, c.b)) * (1. - smoothstep(.16, .3, d)));
        vec3 rich = clamp(mix(vec3(l), c, 1.16), 0., 1.);
        vec3 o = mix(grey, rich, in_);
        o += vec3(1., .82, .45) * smoothstep(.07, 0., abs(d - R + .045)) * step(.02, flood) * step(flood, .98) * .7;
        // 板絵のひびと、黄みのニス。ひびは縦の木目に沿う
        vec2 p = q / vec2(17., 25.); float k = crack(p + h2(floor(p * .25)) * .3);
        float line = 1. - smoothstep(.0, .07, k);
        o *= 1. - .085 * line; o += .018 * (1. - smoothstep(.07, .16, k)) * (1. - line);
        float stroke = sin(q.x * .55 + sin(q.y * .045) * 4. + h2(floor(q / vec2(23., 9.))).x * 6.);
        o *= 1. + .022 * stroke * sin(q.y * .09 + q.x * .02);
        o += (h2(floor(q / 2.)).x - .5) * .03;
        float ed = smoothstep(.35, .95, length((v - .5) * vec2(1.25, 1.1)) * 1.35);
        o = mix(o, o * vec3(.93, .80, .55), ed * .55);
        o = o * vec3(1.035, 1.0, .90) + vec3(.014, .008, 0.);
        gl_FragColor = vec4(o, 1.);
      }`,
  },
  mood: (() => {
    let n = 0; const c = new THREE.Color();
    return function (t, w, { sun, rim, haze, bloom, scene, ball: b, dt }) {
      const q = w.tobira || {}, u = this.post.uniforms, p = b.position;
      // 色があふれ、最後は引いていく
      let flood = q.open >= 0 ? ease(0.15, 2.6, w.t - q.open) : 0;
      if (!(q.open >= 0) && (p.z < 21 || p.y > 2)) flood = 1;
      if (w.done) { if (q.gt === undefined) q.gt = t; flood = 1 - ease(0.6, 2.8, t - q.gt); }
      u.flood.value = flood; u.seal.value = w.done ? 1 : 0;
      HZ.night.value = n; HZ.pan.value = (p.x - p.z) * 0.006; HZ.time.value = t;
      const to = inNight(p) || (p.z < -4 && p.y < 7.5) ? 1 : p.z < -4 ? 0.55 : p.x < 13 && p.y > 6 ? 0.5 : 0;
      n += (to - n) * Math.min(1, (dt || 0.016) * 1.6);
      haze.color.copy(c.set('#cfe0e4').lerp(new THREE.Color('#2a1e44'), n));
      sun.color.copy(c.set('#fff0da').lerp(new THREE.Color('#9ab0ff'), n)); sun.intensity = 2.5 - n * 1.25; if (rim) { rim.intensity = 0.9 + n * 1.2; rim.color.copy(c.set('#ffd8e0').lerp(new THREE.Color('#ff8a40'), n)); }
      if (scene) scene.environmentIntensity = 0.62 - n * 0.3; if (bloom) bloom.strength = 0.18 + n * 0.36;
    };
  })(),
  react(e, { burst, sound, world }) {
    const b = world.ball, at = { x: b.x, y: b.y, z: b.z };
    if (e.type === 'doors') { sound.play('ride', 1, 'doors'); return true; }
    if (e.type === 'secret') { sound.play('tip', 1, 'secret'); burst(at, 36, 2.6, BLOOM, 1.2); return true; }
    if (e.type === 'pluck') { (world.tobira.hit ||= [])[e.v] = world.t; sound.play('ding', 0.6, 'pluck' + e.v); burst({ x: b.x, y: b.y, z: b.z }, 6, 1.4, ['#fff0b0'], 0.5); return true; }
    if (e.type === 'jelly') { burst(at, 12, 2.4, ['#ff6a6a', '#ffe890'], 0.7); }
  },
  build(kit) {
    const { group, anim, world, lv } = kit, r = rng(57);
    const W = { x0: -84, x1: 64, z0: -116, z1: 58 };
    const still = (o) => { o.traverse((q) => { q.castShadow = false; }); group.add(o); return o; };
    const cells = [...lv.cells.values()].map((c) => [c.x + 0.5, c.h[0], c.z + 0.5]).concat(lv.sheets.flatMap((s) => s.pts), [[-10, 6, -33], [-10, 10, -33], [18, 5, 14], [-6, 5, -12]]);
    // 背の高い飾りが道を隠さないか。カメラは +x +z の上から
    const clear = (x, z, top, rad) => cells.every(([cx, cy, cz]) => { if (Math.hypot(cx - x, cz - z) < rad + 0.9) return false; const s = ((x - cx) + (z - cz)) / 2, side = Math.abs((x - z) - (cx - cz)) / Math.SQRT2; return !(s > 0.4 && side < rad + 0.7 && cy + 0.98 * s < top); });
    const taken = [];
    const spot = (n, rad, top, zone, min = 0, max = 13) => {
      const out = [];
      for (let k = 0; k < 3000 && out.length < n; k++) {
        const x = -30 + r() * 68, z = -56 + r() * 92;
        if (!zone(x, z) || !clear(x, z, GROUND + top, rad) || taken.some(([a, b, c]) => Math.hypot(a - x, b - z) < rad + c)) continue;
        let d = 1e9; for (const [cx, , cz] of cells) d = Math.min(d, Math.hypot(cx - x, cz - z)); if (d < min || d > max) continue;
        out.push([x, z]); taken.push([x, z, rad]);
      }
      return out;
    };
    const night = (x, z) => (x < 5 && z < 9) || z < -7, day = (x, z) => !night(x, z) && Math.hypot(x - 23, z - 25.3) > 7.6;

    // ───── 地面の絵
    const land = new THREE.Mesh(new THREE.PlaneGeometry(W.x1 - W.x0, W.z1 - W.z0).rotateX(-Math.PI / 2).translate((W.x0 + W.x1) / 2, GROUND, (W.z0 + W.z1) / 2), far(std('land', { map: P.land(W), color: '#c2c0b0', fog: false, roughness: 0.95, emissive: lin('#ffffff'), emissiveMap: P.land(W), emissiveIntensity: 0.14 })));
    land.receiveShadow = true; land.renderOrder = -20; group.add(land);

    // ───── 高い足場を支える、ふしぎな岩の茎
    {
      const l = [];
      const under = (x, z, y, R, pink) => { const h = y - 1.4 - GROUND, c = pink ? ['#d06a86', '#f4b0b4'] : ['#5a7ab8', '#b0cce8'];
        l.push(G(lathe([[R * 1.3, 0], [R * 0.55, h * 0.12], [R * 0.36, h * 0.45], [R * 0.5, h * 0.62], [R * 0.34, h * 0.74], [R * 1.25, h * 0.94], [R * 1.5, h], [0, h]], 12), ...c, [x, GROUND, z]));
        l.push(C(torus(R * 0.56, 0.09, 5, 20), '#f4d890', [x, GROUND + h * 0.62, z], [Math.PI / 2, 0, 0])); };
      under(14.5, 13.5, 5, 1.6, true); under(14.5, 2.5, 5, 1.5, false); under(-9, -12, 5, 1.6, false); under(-10, -20, 5, 1.6, true); under(-10, -38, 10, 1.9, true);
      still(joined(l, M.paint(), false));
    }
    // ───── 灰色の球の世界
    {
      const l = [], rr = rng(5);
      for (let i = 0; i < 44; i++) {
        const a = rr() * TAU, d = 4.4 + rr() * 2.4, x = 23 + Math.cos(a) * d, z = 25.3 + Math.sin(a) * d; if (x > 18.7 && x < 27.3 && z < 21.9) continue;
        const k = i % 4, h = (x + z > 50 ? 0.45 : 1) * (0.7 + rr() * 1.6), c = ['#6e6c64', '#9c9a90', '#55534c'][i % 3], y = GROUND;
        if (k === 0) { l.push(C(tube([[0, 0, 0], [0.12, h * 0.6, 0], [-0.1, h, 0.05]], 0.07, 8, 5), c, [x, y, z])); l.push(G(lathe([[0, 0], [0.3, 0.18], [0.22, 0.5], [0.05, 0.85], [0, 0.9]], 8), c, '#e4e2d8', [x - 0.1, y + h, z])); }
        else if (k === 1) for (let j = -2; j <= 2; j++) l.push(C(cone(0.09, h * (1 - Math.abs(j) * 0.18), 5), c, [x + j * 0.14, y + h * 0.4, z - j * 0.14], [0, 0, -j * 0.28]));
        else if (k === 2) { l.push(C(pole(0.05, 0.09, h, 5), c, [x, y + h / 2, z])); l.push(C(torus(0.34, 0.08, 5, 14), '#c4c2b6', [x, y + h + 0.3, z], [0, rr() * 3, 0])); l.push(C(ball(0.14, 7, 5), c, [x, y + h + 0.3, z])); }
        else l.push(C(ball(0.3 + rr() * 0.4, 8, 5), '#b0aea2', [x, y + 0.12, z], [0, 0, 0], [1.3, 0.5, 1.3]));
      }
      still(joined(l, M.paint()));
      still(joined([C(torus(6.95, 0.42, 3, 80), '#8a8c8a', [23, GROUND + 0.02, 25.3], [Math.PI / 2, 0, 0], [1, 1, 0.15])], M.paint()));
      const um = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { a: { value: 1 } },
        vertexShader: 'varying vec3 n,e,o;void main(){vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=-w.xyz;o=position;gl_Position=projectionMatrix*w;}',
        fragmentShader: 'varying vec3 n,e,o;uniform float a;void main(){vec3 N=normalize(n),E=normalize(e);float f=pow(1.-abs(dot(N,E)),2.6);float s=pow(max(dot(N,normalize(vec3(-.45,.65,.6))),0.),60.);gl_FragColor=vec4(vec3(.92,.95,.96),(f*.95+s*.9+.05)*a);}' });
      const globe = fx(new THREE.Mesh(ball(7.4, 48, 32), um)); globe.position.set(23, 0.2, 25.3); globe.renderOrder = 4; group.add(globe);
      const rim = []; rim.push(C(torus(7.4, 0.16, 8, 90), '#c8a860', [23, GROUND + 0.1, 25.3], [Math.PI / 2, 0, 0])); still(joined(rim, M.gold()));
      anim.push((t, w) => { const o = w.tobira?.open ?? -1, k = o >= 0 ? 1 - ease(0.4, 2.4, w.t - o) : w.ball.z < 21 || w.ball.y > 2 ? 0 : 1; um.uniforms.a.value = k; globe.visible = k > 0.01; });
    }
    // ───── はじめの扉
    {
      const wm = new THREE.MeshStandardMaterial({ map: P.wing(), roughness: 0.6, transparent: true, emissive: lin('#ffffff'), emissiveMap: P.wing(), emissiveIntensity: 0.2 });
      const door = (hx, side) => { const o = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.9, 0.14), wm); p.position.set(side * 0.5, 1.45, 0); if (side > 0) p.scale.x = -1; p.castShadow = true; o.add(p); o.position.set(hx, 0, 21.85); group.add(o); return o; };
      const a = door(22, 1), b = door(24, -1), arch = [];
      for (const x of [21.82, 24.18]) arch.push(C(pole(0.16, 0.2, 3.2, 10), '#c8a860', [x, 1.6, 21.85]), C(ball(0.3, 12, 9), '#e8d090', [x, 3.4, 21.85]), C(cone(0.12, 0.7, 8), '#c8a860', [x, 3.95, 21.85]));
      arch.push(C(torus(1.18, 0.11, 8, 32, Math.PI), '#c8a860', [23, 3.2, 21.85]));
      group.add(joined(arch, M.gold()));
      anim.push((t, w) => { const o = w.tobira?.open ?? -1, k = o >= 0 ? ease(0, 1.6, w.t - o) : w.ball.z < 21 || w.ball.y > 2 ? 1 : 0; a.rotation.y = k * -1.75; b.rotation.y = k * 1.75; wm.opacity = w.ball.z < 21.6 && w.ball.y < 2 ? 0.4 : 1; });
    }

    // ───── 昼の庭。塔、大きな苺、鳥、貝、ガラスの管
    const paint = [], gloss = [], distant = [];
    for (const [x, z] of spot(9, 1.6, 7.5, day, 3.5, 24)) spire(gloss, x, z, 4.5 + r() * 2.5, r, r() < 0.6);
    for (const [x, z] of spot(10, 1.7, 10, (x, z) => x + z < 24 && !night(x, z), 6, 30)) spire(distant, x, z, 6 + r() * 4, r, r() < 0.5);
    for (const [x, z] of spot(14, 1, 3.6, day, 1.5, 9)) strawberry(gloss, x, GROUND, z, 0.8 + r() * 0.9, [r() * 0.4 - 0.2, r() * 6, r() * 0.4 - 0.2]);
    for (const [x, z] of spot(8, 1.3, 4, day, 1.6, 9)) bird(gloss, x, GROUND, z, 0.8 + r() * 0.55, r() * TAU, ['#2a7ab0', '#d84a5a', '#e8a830', '#4a9a5a'][Math.floor(r() * 4)], '#f8e8d0', 0.7 + r() * 0.8);
    for (const [x, z] of spot(7, 1, 2.6, day, 1.2, 9)) shell(gloss, x, GROUND, z, 1.3 + r(), r() * 6, '#e8808c', '#a8d0e8');
    for (const [x, z] of spot(6, 1.1, 4.4, day, 1.6, 10)) { const h = 1.6 + r() * 1.6, R = 0.6 + r() * 0.4; paint.push(C(pole(0.08, 0.14, h, 8), '#d87890', [x, GROUND + h / 2, z])); group.add(glassy(ball(R, 18, 14), [x, GROUND + h + R * 0.9, z])); paint.push(C(ball(R * 0.34, 10, 8), BLOOM[Math.floor(r() * 5)], [x, GROUND + h + R * 0.6, z]), C(torus(R, 0.04, 5, 30), '#f4cc70', [x, GROUND + h + R * 0.9, z], [Math.PI / 2, 0, 0])); }
    // 花の茂みと果物
    for (const [x, z] of spot(80, 0.45, 1.4, day, 0.3, 8)) { const h = 0.3 + r() * 0.7, c = ['#ff7a8a', '#fff4e8', '#8ac0f0', '#ffd850'][Math.floor(r() * 4)]; paint.push(C(pole(0.03, 0.04, h, 4), '#5a8a34', [x, GROUND + h / 2, z])); for (let k = 0; k < 5; k++) { const a = k * TAU / 5; paint.push(C(ball(0.16, 6, 4), c, [x + Math.cos(a) * 0.15, GROUND + h, z + Math.sin(a) * 0.15], [0, -a, 0.3], [1, 0.4, 0.7])); } paint.push(C(ball(0.09, 6, 4), '#c8403a', [x, GROUND + h + 0.04, z])); }
    for (const [x, z] of spot(16, 0.6, 1.2, day, 0.5, 8)) paint.push(G(ball(0.42, 12, 9), '#7a2a70', '#e86a90', [x, GROUND + 0.4, z]), C(tube([[0, 0, 0], [0.1, 0.35, 0], [0.3, 0.45, 0]], 0.035, 6, 4), '#4a7a2a', [x, GROUND + 0.8, z]));
    group.add(joined(paint, far(M.paint()), false), joined(gloss, far(M.gloss()), false), still(joined(distant, far(M.paint()), false)));

    // ───── 夜の世界。耳、楽器の町、卵の体の家、火
    const n = [], dim = [], lit = [];
    // 卵の体の家。小舟に乗った木の幹の脚
    {
      const [[x, z]] = spot(1, 3.2, 9, (x, z) => night(x, z) && x + z < -26, 3.5, 20).concat([[-21, -20]]), y = GROUND;
      for (const e of [-1.7, 1.7]) { n.push(G(ball(1, 12, 8), '#24406a', '#5a7ab0', [x + e, y + 0.3, z - e], [0, Math.PI / 4, 0], [1.5, 0.45, 0.8])); n.push(C(tube([[e, 0.5, -e], [e * 1.25, 2, -e * 1.25], [e * 0.45, 3.6, -e * 0.45]], 0.32, 14, 9), '#d8c8b0', [x, y, z])); n.push(C(tube([[e, 1.8, -e], [e * 2, 2.8, -e * 1.5], [e * 2.3, 3.8, -e * 1.6]], 0.1, 8, 5), '#d8c8b0', [x, y, z])); }
      n.push(G(ball(2.3, 24, 18), '#a8988c', '#fff0dc', [x, y + 4.6, z], [0, 0, 0.1], [1.2, 0.95, 1]));
      lit.push(C(ball(1.15, 18, 12), '#ff9a3a', [x + 1.45, y + 4.4, z + 1.45], [0, Math.PI / 4, 0], [1, 1.1, 0.3]), C(torus(1.18, 0.12, 6, 30), '#8a5a3a', [x + 1.6, y + 4.4, z + 1.6], [0, Math.PI / 4, 0], [1, 1.1, 1]));
      for (const e of [-0.4, 0.4]) n.push(C(ball(0.22, 8, 6), '#3a2030', [x + 1.8 + e, y + 4.2, z + 1.8 - e]));
      n.push(C(pole(2.2, 2.2, 0.2, 28), '#d8a0a0', [x, y + 6.9, z]));
      bagpipe(n, x, y + 7.8, z, 0.9);
    }
    for (const [x, z] of spot(2, 1.7, 6.5, (x, z) => night(x, z) && x + z < -10, 2, 14)) ear(n, x, GROUND, z, 1.2 + r() * 0.3, 0.6 + r() * 0.4, r() * 0.5 - 0.25);
    for (const [x, z] of spot(4, 1.5, 6.5, night, 1.8, 14)) lute(n, x, GROUND, z, 0.8 + r() * 0.5, 0.5 + r() * 0.6, r() * 0.7 - 0.35);
    for (const [x, z] of spot(4, 1.2, 4, night, 1.6, 12)) bagpipe(n, x, GROUND + 1.2, z, 0.9);
    for (const [x, z] of spot(8, 0.9, 3, night, 1.2, 12)) { egg(n, x, GROUND, z, 0.7 + r() * 0.6, r() * 3); lit.push(C(ball(0.14, 8, 6), '#ffc060', [x + 0.36, GROUND + 0.6, z + 0.36], [0, Math.PI / 4, 0], [0.9, 1.2, 0.4])); }
    for (const [x, z] of spot(12, 0.8, 3.5, night, 1.2, 14)) bird(dim, x, GROUND, z, 0.5 + r() * 0.4, r() * TAU, ['#8a4a8a', '#c8583a', '#3a8a9a'][Math.floor(r() * 3)], '#e8c8a0', 0.5 + r());
    // 影絵の塔と窓の火
    for (const [x, z] of spot(26, 1.2, 8, (x, z) => night(x, z) && x + z < -8, 5, 34)) {
      const h = 2.5 + r() * 4.5, R = 0.5 + r() * 0.6;
      dim.push(C(pole(R * 0.8, R, h, 8), '#241c40', [x, GROUND + h / 2, z]), C(cone(R * 1.1, R * 2.2, 8), '#3a2450', [x, GROUND + h + R * 1.1, z]));
      for (let k = 0; k < 5; k++) { const a = Math.PI / 4 + (r() - 0.5) * 1.6; lit.push(C(block(0.18, 0.32, 0.18), r() < 0.5 ? '#ffb040' : '#ff6a2a', [x + Math.sin(a) * R * 0.9, GROUND + 0.6 + r() * (h - 1), z + Math.cos(a) * R * 0.9], [0, a, 0])); }
    }
    // 行き着く台のうしろ。大きな耳、楽器、卵の家、塔の町と顔のある月
    {
      ear(n, -27, GROUND, -40, 3.4, 0.7, 0.2); ear(n, -20, GROUND, -52, 2.6, 0.6, -0.2);
      lute(n, -3, GROUND, -53, 2.6, 0.7, -0.25); bagpipe(n, -30, GROUND + 4, -26, 2.6);
      for (const [x, z, k] of [[-34, -56, 1], [-10, -64, 0.8], [8, -52, 0.7]]) { n.push(G(ball(2.4 * k, 18, 14), '#8a6a80', '#f8e0d0', [x, GROUND + 5.2 * k, z], [0, 0, 0.12], [1.2, 1, 1])); n.push(C(tube([[-1.5, 0, 0], [-2 * k, 2.4 * k, 0], [-0.6, 4 * k, 0]], 0.3 * k, 10, 6), '#b8a8a0', [x, GROUND, z])); n.push(C(tube([[1.5, 0, 0], [2 * k, 2.4 * k, 0], [0.6, 4 * k, 0]], 0.3 * k, 10, 6), '#b8a8a0', [x, GROUND, z])); lit.push(C(ball(0.9 * k, 12, 9), '#ff9a3a', [x + 1.6 * k, GROUND + 5 * k, z + 1.6 * k], [0, Math.PI / 4, 0], [1, 1.1, 0.3])); }
      for (let i = 0; i < 30; i++) { const x = -44 + r() * 50, z = -66 + r() * 22 + (i % 3) * 3; if (x + z > -62 && x + z < -30 && Math.abs((x - z) - 28) < 9) continue; const h = 1.5 + r() * 5, R = 0.5 + r() * 0.8; dim.push(C(pole(R * 0.8, R, h, 7), '#2a2048', [x, GROUND + h / 2, z]), C(cone(R * 1.15, R * 2.2, 7), '#4a2a58', [x, GROUND + h + R * 1.1, z])); for (let k = 0; k < 4; k++) lit.push(C(block(0.3, 0.5, 0.3), k % 2 ? '#ffb040' : '#ff6a2a', [x + R * 0.66 + (r() - 0.5) * 0.3, GROUND + 0.6 + r() * (h - 0.8), z + R * 0.66])); }
      lit.push(C(torus(3, 0.9, 8, 36, Math.PI * 1.2), '#e8c870', [-30, 11, -50], [0, Math.PI / 4, 1.3]));
      for (let i = 0; i < 90; i++) lit.push(C(new THREE.OctahedronGeometry(0.07 + r() * 0.1), '#fff0c0', [-50 + r() * 60, 6 + r() * 12, -70 + r() * 30]));
    }
    group.add(joined(n, far(M.gloss()), false), joined(dim, far(M.paint()), false), still(joined(lit, far(M.glow()), false)));
    // ゆれる火
    {
      const spots = spot(36, 0.5, 2, night, 0.8, 16), fm = fx(new THREE.InstancedMesh(cone(0.26, 0.9, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.95, 0.25) }), spots.length)); fm.frustumCulled = false; group.add(fm);
      anim.push((t) => { spots.forEach(([x, z], i) => { const k = 0.7 + 0.3 * Math.sin(t * 9 + i * 2.1) + 0.15 * Math.sin(t * 17 + i); fm.setMatrixAt(i, place([x, GROUND + 0.45 * k, z], [0, 0, Math.sin(t * 5 + i) * 0.12], [1, k, 1])); }); fm.instanceMatrix.needsUpdate = true; });
    }
    // 空を行く、魚の舟と鳥
    {
      const flyers = [[30, 7, 2, '#e86a78'], [2, 9, -36, '#e8b040'], [-24, 8, -2, '#5aa0d0'], [34, 9, -14, '#8ab84a']].map(([x, y, z, c], i) => { const l = [G(ball(0.8, 14, 10), '#fff0d8', c, [0, 0, 0], [0, 0, 0], [1.9, 0.8, 0.75]), C(cone(0.6, 0.9, 8), c, [-1.85, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.3]), C(ball(0.14, 8, 6), '#1a1020', [1.1, 0.25, 0.5]), C(ball(0.34, 10, 8), '#f8d0b0', [0, 0.85, 0]), C(cone(0.3, 0.7, 8), '#d84a5a', [0, 1.4, 0]), C(pole(0.03, 0.03, 1.8, 4), '#8a5a2a', [0.3, 1.2, 0], [0, 0, -0.5])];
        for (const e of [-0.7, 0.7]) l.push(C(ball(0.6, 10, 6), '#ffffff', [0.1, 0.35, e], [e * 0.8, 0, 0.3], [0.9, 0.1, 1])); const o = joined(l, M.gloss(), false); group.add(o); return [o, x, y, z, i]; });
      anim.push((t) => { for (const [o, x, y, z, i] of flyers) { o.position.set(x + Math.sin(t * 0.22 + i * 2) * 3, y + Math.sin(t * 0.9 + i) * 0.4, z + Math.cos(t * 0.22 + i * 2) * 3); o.rotation.y = t * 0.22 + i * 2; } });
    }

    // ───── 道のそばの大きなもの
    {
      const l = [];
      strawberry(l, 9.8, 2.2, 17.8, 1.7, [0.1, 0, 0.15]); strawberry(l, 9.5, GROUND, 8.5, 2.6, [0, 1, -0.1]);
      bird(l, 9.6, GROUND, 2.4, 2.1, -0.3, '#d84a5a', '#f8e8d0', 1.6); bird(l, 20.6, GROUND, 4.5, 1.6, 2.6, '#4a9a5a', '#fff0d0', 1.3);
      shell(l, 30.3, GROUND, 9, 3.4, 0.6, '#f0909c', '#a8d0e8');
      still(joined(l, M.gloss()));
    }

    // ───── 竪琴。坂に張った弦と、奥の大きな枠
    {
      const strings = world.stage.strings, m = strings.map(() => new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: lin('#ffd060'), emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.5 }));
      const o = strings.map((z, i) => { const y = 0.5 + (z + 9) / 8 * 1.5, s = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3, 5).rotateZ(Math.PI / 2), m[i]); s.position.set(-2.5, y + 0.03, z); group.add(s); return [s, y]; });
      anim.push((t, w) => { o.forEach(([s, y], i) => { const a = w.t - (w.tobira?.hit?.[i] ?? -9), k = a < 1.2 ? Math.exp(-a * 4) : 0; s.position.y = y + 0.03 + Math.sin(a * 55) * k * 0.09; m[i].emissiveIntensity = 0.6 + k * 4; }); });
      const f = [C(tube([[-5, 0, -9.3], [-5.2, 4, -8.8], [-5, 6.6, -7], [-5, 5.6, -4.4], [-5, 5.2, -2], [-5, 6, -0.6]], 0.3, 30, 9), '#d89a38'), C(pole(0.26, 0.34, 6.6, 10), '#c88830', [-5, 2.7, -0.7]), C(ball(0.5, 14, 10), '#e85a6a', [-5, 6.5, -0.7]), C(tube([[-5, -0.6, -0.7], [-5, 0.5, -5], [-5, 0, -9.3]], 0.24, 16, 8), '#b87028')];
      for (let i = 0; i < 12; i++) { const z = -8.4 + i * 0.64, top = 5.2 + Math.sin(i * 0.4) * 0.9; f.push(C(pole(0.018, 0.018, top - 0.2, 4), '#fff0c0', [-5, (top + 0.2) / 2, z])); }
      group.add(joined(f, M.gold()));
    }
    // 町の屋台の楽器と太鼓
    {
      const l = [];
      lute(l, -6.6, GROUND, -16.6, 1.15, 0.8, 0.12); lute(l, -0.2, -0.6, -17.6, 0.8, 0.5, -0.5);
      for (const [x, z, s] of [[1.9, -13.5, 1], [2.2, -10.6, 0.7]]) l.push(G(pole(s, s, 1.6 * s, 20), '#8a2a3a', '#e86a5a', [x, GROUND + 0.8 * s, z]), C(pole(s * 1.04, s * 1.04, 0.1, 20), '#f8e8c8', [x, GROUND + 1.62 * s, z]), C(torus(s * 1.05, 0.06, 5, 30), '#f0c060', [x, GROUND + 1.6 * s, z], [Math.PI / 2, 0, 0]));
      still(joined(l, M.gloss()));
    }

    // ───── 小ネタ。玉が近づくと動く
    const at = Object.fromEntries(world.stage.secrets.map(([id, x, y, z]) => [id, [x, y, z]]));
    const found = (w, id) => (w.tobira && w.tobira.found[id] !== undefined ? w.t - w.tobira.found[id] : -1);
    const gag = (id, still0, mover, move) => {
      const [x, y, z] = at[id], g = new THREE.Group(), m = new THREE.Group(); g.position.set(x, y, z);
      if (still0.length) g.add(joined(still0, M.gloss())); m.add(joined(mover, M.gloss())); g.add(m); group.add(g);
      anim.push((t, w) => { const a = found(w, id), k = a < 0 ? 0 : ease(0, 0.6, a); move(m, k, a, t); });
    };
    const eyes = (l, x, y, z, s = 1) => { for (const e of [-1, 1]) l.push(C(ball(0.07 * s, 8, 6), '#fff', [x + e * 0.09 * s, y, z - e * 0.09 * s]), C(ball(0.038 * s, 6, 5), '#181020', [x + e * 0.09 * s + 0.045 * s, y, z - e * 0.09 * s + 0.045 * s])); };
    { // 卵から顔を出すひよこ
      const s = [], m = [], cap = [];
      s.push(C(lathe([[0, 0], [0.3, 0.06], [0.4, 0.28], [0.38, 0.45], [0.33, 0.36], [0.28, 0.46], [0.2, 0.34]], 14), '#f8ecd8'));
      m.push(C(ball(0.24, 12, 9), '#ffd840', [0, 0.3, 0]), C(cone(0.07, 0.18, 6), '#e8702a', [0.17, 0.32, 0.17], [Math.PI / 2, 0, -Math.PI / 4])); eyes(m, 0.13, 0.4, 0.13);
      m.push(C(lathe([[0.3, 0], [0.24, 0.17], [0.1, 0.26], [0, 0.27]], 12), '#f8ecd8', [0, 0.46, 0]));
      gag('chick', s, m, (o, k, a, t) => { o.position.y = -0.14 + k * 0.42 + (a > 0 ? Math.abs(Math.sin(a * 6)) * 0.12 * Math.exp(-a * 0.4) : 0); });
    }
    { // 鳥に乗る魚
      const s = [], m = []; bird(s, 0, 0, 0, 0.42, -Math.PI / 4, '#e8a830', '#fff0d0', 0.4);
      m.push(G(ball(0.24, 12, 9), '#f8d8c8', '#4a90c8', [0, 0, 0], [0, -Math.PI / 4, 0], [1.6, 0.9, 0.8]), C(cone(0.18, 0.3, 7), '#e85a5a', [-0.3, 0, -0.3], [0, -Math.PI / 4, -Math.PI / 2], [1, 1, 0.3]), C(cone(0.13, 0.3, 8), '#d8485a', [0, 0.32, 0])); eyes(m, 0.2, 0.1, 0.2);
      gag('fish', s, m, (o, k, a, t) => { o.position.y = 0.95 + (a > 0 ? Math.abs(Math.sin(a * 4)) * 0.6 * Math.exp(-a * 0.35) : Math.sin(t * 2) * 0.03); o.rotation.y = k * TAU; });
    }
    { // 漏斗の帽子のかえる
      const m = [], h = [];
      m.push(G(ball(0.3, 12, 9), '#4a8a34', '#a8d860', [0, 0.25, 0], [0, 0, 0], [1.2, 0.85, 1.1])); eyes(m, 0.12, 0.52, 0.12, 1.5);
      h.push(C(cone(0.24, 0.42, 12), '#b8c4d0', [0, 0.2, 0]), C(pole(0.045, 0.045, 0.2, 6), '#b8c4d0', [0, 0.48, 0]));
      gag('frog', m, h, (o, k, a) => { o.position.y = 0.55 + (a > 0 ? Math.max(0, Math.sin(Math.min(a, 1.2) * Math.PI / 1.2)) * 0.9 : 0); o.rotation.z = k * 0.3; });
    }
    { // 苺の戸口からかたつむり
      const s = [], m = []; strawberry(s, -0.35, 0, -0.35, 0.62); s.push(C(ball(0.24, 10, 8), '#5a1828', [0.02, 0.45, 0.02], [0, Math.PI / 4, 0], [1, 1.25, 0.45]));
      m.push(C(ball(0.2, 10, 8), '#d8c0a0', [0, 0.1, 0], [0, -Math.PI / 4, 0], [2, 0.55, 0.8]), C(torus(0.17, 0.09, 8, 18), '#c87a3a', [-0.1, 0.34, -0.1], [0, -Math.PI / 4, 0]), C(pole(0.025, 0.025, 0.28, 5), '#d8c0a0', [0.26, 0.3, 0.22]), C(pole(0.025, 0.025, 0.28, 5), '#d8c0a0', [0.22, 0.3, 0.26])); eyes(m, 0.24, 0.46, 0.24, 0.8);
      gag('snail', s, m, (o, k) => { o.position.set(k * 0.5, 0, k * 0.5); });
    }
    { // 硝子の管のふくろう
      const s = [], m = []; s.push(C(torus(0.4, 0.05, 6, 24), '#f4cc70', [0, 0.06, 0], [Math.PI / 2, 0, 0]));
      m.push(G(ball(0.26, 12, 9), '#8a5a34', '#e8c890', [0, 0.36, 0], [0, 0, 0], [1, 1.3, 1]), C(cone(0.07, 0.2, 5), '#8a5a34', [-0.12, 0.74, 0.12]), C(cone(0.07, 0.2, 5), '#8a5a34', [0.12, 0.74, -0.12]), C(cone(0.05, 0.12, 5), '#e8a030', [0.19, 0.46, 0.19], [Math.PI / 2, 0, -Math.PI / 4])); eyes(m, 0.17, 0.55, 0.17, 1.6);
      gag('owl', s, m, (o, k, a, t) => { o.rotation.y = a > 0 && a < 4 ? Math.sin(a * 3) * 1.2 : 0; o.position.y = k * 0.25; });
      const tubeG = glassy(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 18, 1, true), [at.owl[0], at.owl[1] + 0.62, at.owl[2]]); group.add(tubeG);
    }
    { // 貝からのびる兎の耳
      const s = [], m = []; shell(s, 0, 0, 0, 0.75, 0.7, '#8ab8e0', '#f8c4c8');
      for (const e of [-1, 1]) m.push(C(ball(0.13, 8, 8), '#fff8f0', [e * 0.16, 0.45, -e * 0.16], [0, 0, -e * 0.2], [0.8, 3.2, 0.6]), C(ball(0.07, 6, 6), '#f4a0b0', [e * 0.16 + 0.05, 0.45, -e * 0.16 + 0.05], [0, 0, -e * 0.2], [0.8, 4.2, 0.6])); eyes(m, 0.14, 0.2, 0.14);
      gag('ears', s, m, (o, k, a) => { o.position.y = -0.3 + k * 0.85 + (a > 0 ? Math.sin(a * 7) * 0.08 * Math.exp(-a) : 0); });
    }
    { // 弦のそばのねずみと笛
      const m = [];
      m.push(C(ball(0.2, 10, 8), '#c8b8c0', [0, 0.2, 0], [0, 0, 0], [1, 1, 1.35]), C(ball(0.14, 10, 8), '#c8b8c0', [0.08, 0.42, 0.12]), C(ball(0.08, 8, 6), '#f4a0b0', [-0.04, 0.56, 0.14], [0, 0.8, 0], [1, 1, 0.3]), C(ball(0.08, 8, 6), '#f4a0b0', [0.2, 0.56, 0.02], [0, 0.8, 0], [1, 1, 0.3]), C(pole(0.04, 0.09, 0.55, 7), '#e8b040', [0.24, 0.38, 0.3], [1.1, 0, -0.7]), C(tube([[0, 0.1, -0.25], [-0.2, 0.05, -0.55], [0.05, 0.2, -0.75]], 0.02, 8, 4), '#c8909a')); eyes(m, 0.17, 0.46, 0.2, 0.7);
      gag('mouse', [], m, (o, k, a, t) => { o.position.y = a > 0 ? Math.abs(Math.sin(a * 8)) * 0.3 * Math.exp(-a * 0.3) : 0; o.rotation.y = a > 0 ? Math.sin(a * 4) * 0.4 : 0; });
    }
    { // 長靴をはいた鳥が氷を滑る
      const m = []; bird(m, 0, 0, 0, 0.45, -Math.PI / 4, '#3a9a9a', '#fff0d0', 0.5);
      for (const e of [-0.13, 0.13]) m.push(C(block(0.14, 0.22, 0.26), '#8a2a2a', [e * 0.7, 0.11, e * 0.7], [0, -Math.PI / 4, 0]), C(block(0.34, 0.03, 0.05), '#d8e0e8', [e * 0.7, 0.01, e * 0.7], [0, -Math.PI / 4, 0]));
      gag('boot', [], m, (o, k, a, t) => { if (a > 0) { const u = a * 2.2, q = Math.exp(-a * 0.2); o.position.set(Math.sin(u) * 0.8 * q * k, 0, (1 - Math.cos(u)) * 0.8 * q * k); o.rotation.y = u; } });
    }
    { // 三日月が釣りをする
      const s = [], m = []; s.push(C(pole(0.05, 0.08, 2.2, 7), '#8a5a3a', [-0.5, 1.1, -0.5]));
      m.push(C(torus(0.42, 0.14, 8, 24, Math.PI * 1.25), '#ffe080', [0, 0, 0], [0, Math.PI / 4, 1.2]), C(pole(0.012, 0.012, 1.2, 4), '#fff8e0', [0.3, -0.5, 0.3]), G(ball(0.13, 10, 8), '#f8d8c8', '#e85a6a', [0.3, -1.15, 0.3], [0, 0, 0], [1.7, 1, 0.7])); eyes(m, 0.05, 0.3, 0.05);
      gag('moon', s, m, (o, k, a, t) => { o.position.set(-0.3, 2.2 + Math.sin(t * 1.3) * 0.06 + k * 0.45, -0.3); o.rotation.z = a > 0 ? Math.sin(a * 3.2) * 0.3 * Math.exp(-a * 0.25) : 0; });
    }
    // 道の角の小さな花飾り
    {
      const l = [], rr = rng(9);
      for (const c of lv.cells.values()) {
        if (c.mat === 'jelly' || rr() > 0.16 || (c.mat === 'parlor')) continue;
        const open = [[-1, 0, 0.1, rr()], [0, -1, rr(), 0.1]].filter(([dx, dz]) => !lv.cells.has((c.x + dx) + ',' + (c.z + dz)));
        for (const [, , u, v] of open) { const x = c.x + u, z = c.z + v, y = c.h[0], night0 = c.mat !== 'fair' && c.mat !== 'court'; if (night0) { l.push(C(ball(0.1, 6, 5), '#f0d8c0', [x, y + 0.09, z], [0, 0, 0], [1, 1.3, 1]), C(cone(0.05, 0.14, 5), '#ffb040', [x, y + 0.27, z])); } else { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; l.push(C(ball(0.085, 6, 4), c.x & 1 ? '#fff4e8' : '#f46a80', [x + Math.cos(a) * 0.08, y + 0.11, z + Math.sin(a) * 0.08], [0, -a, 0], [1, 0.45, 0.7])); } l.push(C(ball(0.055, 6, 4), '#ffd040', [x, y + 0.14, z]), C(ball(0.12, 6, 4), '#5a9a3a', [x + 0.1, y + 0.03, z + 0.05], [0, 0, 0], [1.4, 0.25, 0.7])); } }
      }
      group.add(joined(l, M.gloss(), false));
    }
  },
};
