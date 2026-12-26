// 「入れ子の国」の見た目。雪の市と、人形の中の 5 つの国
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { const q = clamp(t); return q * q * (3 - 2 * q); };

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const at = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const tint = (g, c, p, r, s) => {
  const q = g.index ? g.toNonIndexed() : g.clone(), n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c);
  for (let i = 0; i < n; i++) k.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return p ? at(q, p, r, s) : q;
};
const many = (g, m, list, shadow = false) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = shadow; o.receiveShadow = true; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 8) => new THREE.CylinderGeometry(r0, r1, h, k);
const cone = (r, h, k = 8) => new THREE.ConeGeometry(r, h, k);
const lathe = (pts, k = 16, a, b) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), k, a, b);
const tube = (pts, r, seg = 12, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, k);

// ───── 絵と材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size))));
const dot = (g, x, y, a, b = a, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, TAU); g.fill(); };
const flower = (g, x, y, R, petal, heart, n = 7, t = 0) => { g.fillStyle = petal; for (let i = 0; i < n; i++) { const a = t + i * TAU / n; dot(g, x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.52, R * 0.3, a); } g.fillStyle = heart; dot(g, x, y, R * 0.32); g.fillStyle = '#fff3c0'; dot(g, x, y, R * 0.12); };
const leaf = (g, x, y, l, t, c) => { g.fillStyle = c; g.save(); g.translate(x, y); g.rotate(t); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); g.fill(); g.restore(); };
// ロシアの草花模様。赤い実と金の葉
const khokh = (g, x, y, R, r) => {
  for (let i = 0; i < 9; i++) leaf(g, x + Math.cos(i * 0.7) * R * 0.3, y + Math.sin(i * 0.7) * R * 0.3, R * 1.1, i * 0.72 + r(), i % 2 ? '#f0b42c' : '#c98a12');
  for (let i = 0; i < 5; i++) { g.fillStyle = '#d8261c'; dot(g, x + Math.cos(i * 1.3) * R * 0.55, y + Math.sin(i * 1.3) * R * 0.55, R * 0.17); g.fillStyle = '#ffb48a'; dot(g, x + Math.cos(i * 1.3) * R * 0.55 - 2, y + Math.sin(i * 1.3) * R * 0.55 - 2, R * 0.05); }
  flower(g, x, y, R * 0.55, '#e83a24', '#f8c030', 6, r() * 2);
};

const P = {
  plank: () => pic('plank', 512, (g, s, r) => {
    for (let i = 0; i < 6; i++) { g.fillStyle = `hsl(${26 + r() * 8},${48 + r() * 8}%,${54 + r() * 10}%)`; g.fillRect(0, i * s / 6, s, s / 6); g.strokeStyle = 'rgba(80,35,15,.3)'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { const y = (i + r()) * s / 6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 8 - 4, s * 0.7, y + r() * 8 - 4, s, y); g.stroke(); } g.fillStyle = 'rgba(50,18,8,.55)'; g.fillRect(0, i * s / 6, s, 3); g.fillRect(r() * s, i * s / 6, 3, s / 6); }
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 500; i++) dot(g, r() * s, r() * s, r() * 2.6);
  }),
  // 町の石畳。絵付けのタイル
  tile: () => pic('tile', 512, (g, s, r) => {
    const n = 4, q = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      g.fillStyle = (i + j) & 1 ? '#f4dca0' : '#eac678'; g.fillRect(i * q, j * q, q, q);
      g.strokeStyle = '#8a3a1a'; g.lineWidth = 5; g.strokeRect(i * q + 3, j * q + 3, q - 6, q - 6);
      if ((i + j) & 1) flower(g, i * q + q / 2, j * q + q / 2, q * 0.32, '#c0282a', '#e8a82c', 8); else { g.fillStyle = '#2f6a5a'; for (let k = 0; k < 4; k++) leaf(g, i * q + q / 2, j * q + q / 2, q * 0.3, k * TAU / 4 + 0.78, '#2f6a5a'); g.fillStyle = '#c0282a'; dot(g, i * q + q / 2, j * q + q / 2, 9); }
    }
  }),
  spoon: () => pic('spoon', 512, (g, s, r) => { g.fillStyle = '#1a1210'; g.fillRect(0, 0, s, s); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) khokh(g, i * s / 4 + s / 8 + (j & 1) * 30, j * s / 4 + s / 8, s / 9, r); }),
  moss: () => pic('moss', 512, (g, s, r) => {
    g.fillStyle = '#86a45c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) { g.fillStyle = ['rgba(160,190,100,.35)', 'rgba(100,130,70,.3)'][i & 1]; dot(g, r() * s, r() * s, 8 + r() * 22, 6 + r() * 12, r() * 3); }
    for (let i = 0; i < 14; i++) flower(g, r() * s, r() * s, 9, '#f8f4e8', '#f4c030', 6);
  }),
  mosaic: () => pic('mosaic', 512, (g, s, r) => {
    g.fillStyle = '#15224a'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = `hsl(${215 + r() * 30},${50 + r() * 25}%,${24 + r() * 18}%)`; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64, y = j * 128 + 64; g.fillStyle = '#e8b848'; for (let k = 0; k < 8; k++) leaf(g, x, y, 34, k * TAU / 8, k & 1 ? '#e8b848' : '#f4d870'); g.fillStyle = '#d8402c'; dot(g, x, y, 9); }
  }),
  dirt: () => pic('dirt', 512, (g, s, r) => {
    g.fillStyle = '#d8b068'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 3000; i++) { g.strokeStyle = ['#f0d080', '#b88a40', '#f8e4a0'][i % 3]; g.lineWidth = 2; const x = r() * s, y = r() * s, a = r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); }
  }),
  rug: () => pic('rug', 512, (g, s, r) => {
    g.fillStyle = '#a82028'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#f0d8a0'; g.lineWidth = 8; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, s); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(s, i * 128); g.stroke(); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64, y = j * 128 + 64; g.fillStyle = (i + j) & 1 ? '#f8e8c0' : '#e8a030'; for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y); g.rotate(k * TAU / 4); g.fillRect(14, -7, 26, 14); g.fillRect(30, -18, 12, 36); g.restore(); } g.fillStyle = '#1e4a3a'; g.fillRect(x - 12, y - 12, 24, 24); }
  }),
  snow: () => pic('snowfloor', 512, (g, s, r) => { g.fillStyle = '#eef2fb'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#ffffff', '#dbe4f4', '#c9d4ec'][i % 3]; dot(g, r() * s, r() * s, 2 + r() * 14, 2 + r() * 8, r() * 3); } }),
  // 漆の箱の側面。黒に赤と金の帯
  lacquer: () => pic('lacquer', 512, (g, s, r) => {
    g.fillStyle = '#17100e'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#b02a20'; g.fillRect(0, 0, s, 74); g.fillStyle = '#e8b030'; g.fillRect(0, 74, s, 12); g.fillRect(0, 0, s, 10);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#ffd860'; dot(g, i * s / 6 + 42, 42, 12); g.fillStyle = '#1e3a2a'; leaf(g, i * s / 6 + 42, 42, 30, 0, '#f0c050'); leaf(g, i * s / 6 + 42, 42, 30, Math.PI, '#f0c050'); }
    for (let i = 0; i < 4; i++) khokh(g, i * s / 4 + 62, 250 + (i & 1) * 60, 58, r);
    g.fillStyle = '#e8b030'; for (let i = 0; i < 16; i++) dot(g, i * 32 + 16, s - 26, 8);
  }),
  // 国々の地面
  g_snow: () => P.snow(),
  g_town: () => pic('gtown', 1024, (g, s, r) => {
    g.fillStyle = '#b08a58'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `hsl(${30 + r() * 12},38%,${48 + r() * 9}%)`; const x = r() * s, y = r() * s; g.beginPath(); g.roundRect(x, y, 24 + r() * 14, 20 + r() * 10, 9); g.fill(); }
  }),
  g_birch: () => pic('gbirch', 1024, (g, s, r) => {
    g.fillStyle = '#5a7048'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) { g.fillStyle = ['rgba(130,150,80,.22)', 'rgba(60,85,55,.25)', 'rgba(200,180,90,.14)'][i % 3]; dot(g, r() * s, r() * s, 30 + r() * 70, 20 + r() * 40, r() * 3); }
  }),
  g_garden: () => pic('ggarden', 1024, (g, s, r) => {
    g.fillStyle = '#10183c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 3000; i++) { g.fillStyle = ['#1c2a58', '#223a5a', '#16304a', '#2a2460'][i & 3]; dot(g, r() * s, r() * s, 4 + r() * 18, 3 + r() * 8, r() * 3); }
    for (let i = 0; i < 150; i++) flower(g, r() * s, r() * s, 14 + r() * 10, ['#c8406a', '#e8a030', '#6a58c8', '#3aa0a0'][i & 3], '#ffe080', 7, r() * 3);
    g.strokeStyle = '#d8b050'; g.lineWidth = 6; for (let i = 0; i < 40; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y - 50, x + 90, y + 30, x + 60, y + 60); g.stroke(); }
  }),
  g_field: () => pic('gfield', 1024, (g, s, r) => {
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#e8b83a', '#d89a28', '#9ab040', '#f0cc50', '#c8842a'][i % 5]; g.fillRect(i * s / 9, 0, s / 9 + 1, s); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = ['#f8dc70', '#b87c20', '#fff0a8'][i % 3]; g.fillRect(r() * s, r() * s, 3, 10); }
    for (let i = 0; i < 90; i++) flower(g, r() * s, r() * s, 14, '#f8c818', '#4a2a10', 12);
    for (let i = 0; i < 60; i++) flower(g, r() * s, r() * s, 7, '#4870e0', '#2a3a80', 6);
  }),
  g_room: () => pic('groom', 1024, (g, s, r) => {
    g.fillStyle = '#7a3416'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) { g.fillStyle = `hsl(${18 + r() * 8},55%,${22 + r() * 14}%)`; g.fillRect(i * s / 12, 0, s / 12 - 3, s); }
    g.save(); g.translate(s / 2, s / 2); for (let k = 0; k < 4; k++) { g.strokeStyle = ['#c8262a', '#f0d8a0', '#1e4a3a', '#e8a030'][k]; g.lineWidth = 30; g.beginPath(); g.arc(0, 0, 380 - k * 40, 0, TAU); g.stroke(); } g.fillStyle = '#a82028'; dot(g, 0, 0, 240); for (let k = 0; k < 8; k++) khokh(g, Math.cos(k * TAU / 8) * 150, Math.sin(k * TAU / 8) * 150, 46, r); khokh(g, 0, 0, 70, r); g.restore();
  }),
  // 国を囲む、割った人形の縁
  wall: (kind) => pic('rim-' + kind, 512, (g, s, r) => {
    const c = { town: ['#a8201c', '#e8a02c'], birch: ['#1e6a48', '#f0d060'], garden: ['#1c2a78', '#e86a30'], field: ['#c8541c', '#f8d048'], room: ['#6a1a3a', '#e8b848'] }[kind];
    g.fillStyle = c[0]; g.fillRect(0, 0, s, s);
    g.fillStyle = c[1]; g.fillRect(0, 0, s, 36); g.fillRect(0, s - 60, s, 14); g.fillStyle = '#17100e'; g.fillRect(0, s - 46, s, 46); g.fillRect(0, 36, s, 16);
    for (let i = 0; i < 2; i++) { khokh(g, i * 256 + 128, 250, 120, r); flower(g, i * 256, 130, 34, c[1], c[0]); flower(g, i * 256, 370, 34, '#f8ecd0', c[0]); }
    g.fillStyle = c[1]; for (let i = 0; i < 16; i++) dot(g, i * 32 + 16, s - 22, 8);
  }),
};

// ───── 木の人形。顔は u=0.5（手前）
const DOLL_COLORS = [['#b8201c', '#1e5a44', '#f8c030'], ['#1c3a8a', '#b8201c', '#f0e0b0'], ['#1e6a48', '#d89018', '#f8e8c0'], ['#d8701c', '#6a1a3a', '#f8d050'], ['#6a2a78', '#c8302a', '#ffd860']];
const dollTex = (i) => pic('doll' + i, 1024, (g, s, r) => {
  const [body, apron, gold] = DOLL_COLORS[i % 5], Y = (v) => (1 - v) * s;
  g.fillStyle = body; g.fillRect(0, 0, s, s);
  g.fillStyle = '#17100e'; g.fillRect(0, Y(0.1), s, s * 0.1); g.fillStyle = gold; g.fillRect(0, Y(0.1) - 8, s, 10); g.fillRect(0, Y(0.04), s, 8);
  // 前掛けと草花
  g.fillStyle = '#f8ecd0'; g.beginPath(); g.ellipse(s / 2, Y(0.34), s * 0.2, s * 0.24, 0, 0, TAU); g.fill(); g.strokeStyle = apron; g.lineWidth = 16; g.stroke();
  khokh(g, s / 2, Y(0.33), s * 0.1, r); for (const [dx, dy] of [[-0.1, 0.1], [0.1, 0.1], [-0.09, -0.11], [0.09, -0.11]]) flower(g, s / 2 + dx * s, Y(0.33) + dy * s, 30, apron, gold);
  for (let k = 0; k < 6; k++) khokh(g, ((k * 0.14 + 0.82) % 1) * s, Y(0.3 + (k & 1) * 0.12), 34, r);
  // 頭巾
  g.fillStyle = apron; g.fillRect(0, 0, s, Y(0.6)); g.fillStyle = gold; g.fillRect(0, Y(0.6) - 6, s, 12);
  for (let k = 0; k < 34; k++) flower(g, r() * s, r() * Y(0.64), 22 + r() * 14, k % 2 ? '#f8ecd0' : gold, body);
  // 顔
  g.fillStyle = gold; dot(g, s / 2, Y(0.76), s * 0.156, s * 0.142);
  g.fillStyle = '#ffe2c4'; dot(g, s / 2, Y(0.76), s * 0.14, s * 0.128);
  g.fillStyle = '#7a3a14'; g.beginPath(); g.ellipse(s / 2, Y(0.815), s * 0.14, s * 0.07, 0, Math.PI, TAU); g.quadraticCurveTo(s / 2 + s * 0.06, Y(0.83), s / 2, Y(0.85)); g.quadraticCurveTo(s / 2 - s * 0.06, Y(0.83), s / 2 - s * 0.14, Y(0.815)); g.fill();
  for (const q of [-1, 1]) { const x = s / 2 + q * s * 0.055; g.fillStyle = '#fff'; dot(g, x, Y(0.765), 24, 16); g.fillStyle = '#2a4a90'; dot(g, x, Y(0.765), 13); g.fillStyle = '#10101c'; dot(g, x, Y(0.765), 7); g.fillStyle = '#fff'; dot(g, x - 4, Y(0.765) - 4, 3); g.strokeStyle = '#3a1808'; g.lineWidth = 6; g.beginPath(); g.arc(x, Y(0.765), 25, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.beginPath(); g.arc(x, Y(0.79), 30, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); g.fillStyle = 'rgba(232,70,70,.6)'; dot(g, s / 2 + q * s * 0.09, Y(0.725), 26, 20); }
  g.fillStyle = '#c8202c'; dot(g, s / 2, Y(0.702), 17, 9); g.strokeStyle = '#8a1820'; g.lineWidth = 3; g.beginPath(); g.moveTo(s / 2 - 17, Y(0.702)); g.lineTo(s / 2 + 17, Y(0.702)); g.stroke();
  g.fillStyle = gold; for (const q of [-1, 1]) leaf(g, s / 2, Y(0.615), 70, q > 0 ? 0.5 : Math.PI - 0.5, gold); dot(g, s / 2, Y(0.615), 18);
});
const PROFILE = [[0, 0], [0.64, 0], [0.82, 0.04], [0.96, 0.13], [1, 0.24], [0.98, 0.36], [0.88, 0.47], [0.72, 0.56], [0.62, 0.62], [0.63, 0.68], [0.68, 0.75], [0.67, 0.82], [0.57, 0.9], [0.4, 0.96], [0.2, 0.99], [0, 1]];
const radiusAt = (v) => { for (let i = 1; i < PROFILE.length; i++) if (v <= PROFILE[i][1] + 1e-6) { const [a, b] = PROFILE[i - 1], [c, d] = PROFILE[i]; return d === b ? c : mix(a, c, (v - b) / (d - b)); } return 0; };
// v0..v1 の輪切り。R は胴の半径、H は背丈
const dollGeo = (R, H, v0 = 0, v1 = 1, seg = 36, rows = 26) => {
  const pts = [], vs = [];
  if (v0 === 0) pts.push([0, 0]), vs.push(0);
  for (let i = 0; i <= rows; i++) { const v = mix(v0, v1, i / rows); pts.push([Math.max(0.001, radiusAt(v) * R), v * H]); vs.push(v); }
  const g = lathe(pts, seg, Math.PI / 4 - Math.PI, TAU), uv = g.attributes.uv, n = pts.length;
  for (let i = 0; i < uv.count; i++) uv.setY(i, vs[i % n]);
  return g;
};
const lacq = (i) => once('lacq' + i, () => phys({ map: dollTex(i), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
const wood = () => once('wood', () => new THREE.MeshStandardMaterial({ color: '#e8bc7a', roughness: 0.7, side: THREE.BackSide }));
const gold = () => once('gold', () => phys({ color: '#f0c050', metalness: 1, roughness: 0.25 }));
const paint = () => once('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }));
const gloss = () => once('gloss', () => phys({ vertexColors: true, roughness: 0.25, clearcoat: 1 }));
const glow = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.7, 1.4) }));
const halo = (c, o, s) => { const m = new THREE.SpriteMaterial({ map: once('blob', () => canvasTex(128, (g, sz) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, sz, sz); })), color: c, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const sp = fx(new THREE.Sprite(m)); sp.scale.setScalar(s); return sp; };

// 下半分と上半分に割れる人形。k=0 で閉じ、1 で開く
function doll(i, R, H, { split = 0.56, seg = 36 } = {}) {
  const g = new THREE.Group(), lo = new THREE.Group(), up = new THREE.Group();
  const add = (to, v0, v1) => { const geo = dollGeo(R, H, v0, v1, seg); const a = new THREE.Mesh(geo, lacq(i)), b = new THREE.Mesh(geo, wood()); a.castShadow = true; to.add(a, b); };
  add(lo, 0, split); add(up, split, 1);
  const rr = radiusAt(split) * R;
  for (const to of [lo, up]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rr, R * 0.035, 6, seg).rotateX(Math.PI / 2), gold()); t.position.y = split * H; to.add(t); }
  g.add(lo, up);
  g.userData.open = (k, lift = H * 0.55, tilt = 0.5) => { up.position.set(-k * R * 0.55, k * lift, -k * R * 0.55); up.rotation.set(-k * tilt * 0.7, 0, k * tilt * 0.7); };
  g.userData.lo = lo; g.userData.up = up;
  return g;
}

// ───── 小物
const to = () => ({ paint: [], gloss: [], glow: [] });
const flush = (list, parent) => { const M = { paint, gloss, glow }; for (const [k, l] of Object.entries(list)) if (l.length) { const o = new THREE.Mesh(mergeGeometries(l), M[k]()); o.castShadow = k !== 'glow'; o.receiveShadow = k !== 'glow'; parent.add(o); } };
const prop = {
  fir(t, x, y, z, h) { t.paint.push(tint(pole(0.08, 0.14, h * 0.25, 6), '#6a4024', [x, y + h * 0.12, z])); for (let k = 0; k < 3; k++) { const s = 1 - k * 0.24, yy = y + h * (0.3 + k * 0.24); t.paint.push(tint(cone(h * 0.3 * s, h * 0.42, 9), '#1e5240', [x, yy, z])); t.paint.push(tint(cone(h * 0.2 * s, h * 0.18, 9), '#eef4ff', [x, yy + h * 0.14, z])); } },
  onion(t, x, y, z, R, h, c, cap) { t.paint.push(tint(pole(R * 0.8, R * 0.9, h, 10), c, [x, y + h / 2, z])); for (let k = 1; k < 3; k++) t.gloss.push(tint(pole(R * 0.93, R * 0.93, 0.09, 10), '#f4e4c0', [x, y + h * k / 3, z]));
    for (let k = 0; k < 4; k++) t.glow.push(tint(block(0.14, 0.26, 0.04), '#ffbe58', [x + Math.sin(k * 1.57 + 0.2) * R * 0.86, y + h * 0.5, z + Math.cos(k * 1.57 + 0.2) * R * 0.86], [0, k * 1.57 + 0.2, 0]));
    t.gloss.push(tint(lathe([[0.01, 0], [R * 0.75, 0], [R * 1.18, R * 0.45], [R * 1.1, R * 0.9], [R * 0.7, R * 1.35], [R * 0.25, R * 1.8], [0.02, R * 2.3]], 14), cap, [x, y + h, z]));
    t.gloss.push(tint(ball(R * 0.14, 8, 6), '#ffd050', [x, y + h + R * 2.36, z]), tint(pole(0.02, 0.02, 0.3, 5), '#ffd050', [x, y + h + R * 2.55, z])); },
  izba(t, x, y, z, w, ry, roof = '#8a2a20') { const X = place([x, y, z], [0, ry, 0]).clone(), add = (bin, g, c, p, r) => bin.push(tint(g, c, p, r).applyMatrix4(X));
    for (let k = 0; k < 5; k++) { add(t.paint, block(w, 0.24, w * 0.8), k & 1 ? '#a8682e' : '#8e5424', [0, 0.12 + k * 0.24, 0]); }
    for (const s of [-1, 1]) add(t.paint, block(w * 0.66, 0.1, w), roof, [s * w * 0.27, 1.45, 0], [0, 0, -s * 0.62]);
    add(t.paint, cone(w * 0.42, 0.55, 4), '#b07838', [0, 1.4, 0], [0, 0.78, 0]);
    for (const s of [-1, 1]) { add(t.gloss, block(0.42, 0.5, 0.06), '#f4f0e0', [s * w * 0.22, 0.66, w * 0.41]); add(t.glow, block(0.26, 0.34, 0.07), '#ffb648', [s * w * 0.22, 0.66, w * 0.42]); add(t.gloss, block(0.5, 0.08, 0.1), '#2a7a78', [s * w * 0.22, 0.96, w * 0.42]); }
  },
  birch(t, x, y, z, h, r) { t.paint.push(tint(pole(0.09, 0.15, h, 7), '#f2efe6', [x, y + h / 2, z])); for (let k = 0; k < 7; k++) { const a = r() * TAU; t.paint.push(tint(block(0.13, 0.05, 0.04), '#2a2420', [x + Math.sin(a) * 0.12, y + 0.3 + r() * h * 0.85, z + Math.cos(a) * 0.12], [0, a, 0])); }
    for (let k = 0; k < 14; k++) t.paint.push(tint(new THREE.IcosahedronGeometry(0.34 + r() * 0.28, 0), ['#c8c040', '#90b040', '#e8c838', '#6a9a3a'][k & 3], [x + (r() - 0.5) * 1.5, y + h - 0.2 + (r() - 0.3) * 1.2, z + (r() - 0.5) * 1.5], [r() * 3, r() * 3, 0], [1, 0.62, 1])); },
  mushroom(t, x, y, z, s) { t.paint.push(tint(pole(0.11 * s, 0.17 * s, 0.4 * s, 8), '#f8ecd8', [x, y + 0.2 * s, z])); t.gloss.push(tint(new THREE.SphereGeometry(0.34 * s, 14, 7, 0, TAU, 0, Math.PI / 2), '#d8261c', [x, y + 0.34 * s, z], [0, 0, 0], [1, 0.8, 1]));
    for (let k = 0; k < 6; k++) { const a = k * 1.05; t.paint.push(tint(ball(0.045 * s, 6, 4), '#fff8ea', [x + Math.cos(a) * 0.23 * s, y + 0.52 * s, z + Math.sin(a) * 0.23 * s])); } },
  sunflower(t, x, y, z, s, h) { t.paint.push(tint(pole(0.04 * s, 0.06 * s, h, 6), '#4a8a30', [x, y + h / 2, z])); for (let k = 0; k < 4; k++) t.paint.push(tint(ball(0.22 * s, 7, 5), '#3f8030', [x + Math.cos(k * 2.3) * 0.22 * s, y + h * (0.25 + k * 0.15), z + Math.sin(k * 2.3) * 0.22 * s], [0, k, 0.5], [1, 0.18, 0.7]));
    const head = place([x, y + h, z], [0.7, 0.78, 0, 'YXZ'].slice(0, 3), 1).clone(); head.compose(new THREE.Vector3(x, y + h, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0.9, 1).normalize()), new THREE.Vector3(1, 1, 1));
    for (let k = 0; k < 14; k++) { const a = k * TAU / 14; t.paint.push(tint(ball(0.16 * s, 7, 4), k & 1 ? '#ffc818' : '#f8a810', [Math.cos(a) * 0.36 * s, Math.sin(a) * 0.36 * s, 0], [0, 0, a], [1.7, 0.55, 0.22]).applyMatrix4(head)); }
    t.paint.push(tint(ball(0.28 * s, 12, 8), '#5a3416', [0, 0, 0.03], null, [1, 1, 0.45]).applyMatrix4(head)); },
  // 台の上の小さな品。奥の国では家ほどになる
  spoon(t, x, y, z, s, ry) { const X = place([x, y, z], [0, ry, 0]).clone(); for (const g of [tint(ball(0.3 * s, 14, 8), '#b8241c', [0, 0.09 * s, 0], null, [1, 0.32, 1.35]), tint(ball(0.22 * s, 12, 6), '#f0b030', [0, 0.14 * s, 0], null, [1, 0.2, 1.35]), tint(block(0.13 * s, 0.07 * s, 0.9 * s), '#1c1412', [0, 0.08 * s, -0.8 * s]), tint(ball(0.1 * s, 8, 6), '#f0b030', [0, 0.08 * s, -1.28 * s])]) t.gloss.push(g.applyMatrix4(X)); },
  thimble(t, x, y, z, s) { t.gloss.push(tint(pole(0.17 * s, 0.23 * s, 0.42 * s, 14), '#c8ccd8', [x, y + 0.21 * s, z]), tint(ball(0.17 * s, 14, 5), '#c8ccd8', [x, y + 0.42 * s, z], null, [1, 0.45, 1])); for (let k = 0; k < 3; k++) t.gloss.push(tint(new THREE.TorusGeometry((0.225 - k * 0.012) * s, 0.012 * s, 5, 14), '#e8b848', [x, y + (0.05 + k * 0.07) * s, z], [Math.PI / 2, 0, 0])); },
  button(t, x, y, z, s, c = '#1c5aa8') { t.gloss.push(tint(pole(0.3 * s, 0.3 * s, 0.09 * s, 18), c, [x, y + 0.045 * s, z]), tint(new THREE.TorusGeometry(0.24 * s, 0.035 * s, 6, 20), '#f4d070', [x, y + 0.09 * s, z], [Math.PI / 2, 0, 0])); for (const q of [-1, 1]) t.paint.push(tint(pole(0.045 * s, 0.045 * s, 0.02, 8), '#1a1010', [x + q * 0.08 * s, y + 0.1 * s, z])); },
  candle(t, x, y, z, s) { t.paint.push(tint(pole(0.14 * s, 0.15 * s, 0.7 * s, 12), '#f8ecd0', [x, y + 0.35 * s, z])); t.paint.push(tint(ball(0.07 * s, 8, 5), '#f8ecd0', [x + 0.12 * s, y + 0.55 * s, z], null, [1, 2, 1])); t.glow.push(tint(cone(0.08 * s, 0.26 * s, 8), '#ffa830', [x, y + 0.86 * s, z])); },
};

const secrets = {
  cat(t, x, y, z) { t.paint.push(tint(ball(0.26, 10, 8), '#e8902c', [x, y + 0.24, z], null, [1, 0.9, 1.1]), tint(ball(0.18, 10, 8), '#e8902c', [x + 0.08, y + 0.54, z + 0.12])); for (const q of [-1, 1]) t.paint.push(tint(cone(0.07, 0.14, 4), '#c86a18', [x + 0.08 + q * 0.1, y + 0.72, z + 0.12])); t.gloss.push(tint(ball(0.035, 6, 4), '#20a860', [x + 0.2, y + 0.57, z + 0.25]), tint(ball(0.035, 6, 4), '#20a860', [x + 0.1, y + 0.57, z + 0.3])); t.paint.push(tint(tube([[x - 0.2, y + 0.1, z - 0.1], [x - 0.45, y + 0.2, z], [x - 0.4, y + 0.55, z + 0.1]], 0.055), '#c86a18')); },
  mouse(t, x, y, z) { t.paint.push(tint(ball(0.18, 10, 8), '#a8a4a8', [x, y + 0.14, z], null, [1.3, 0.8, 1]), tint(ball(0.1, 8, 6), '#f0a8a8', [x + 0.16, y + 0.28, z + 0.06]), tint(ball(0.1, 8, 6), '#f0a8a8', [x + 0.16, y + 0.28, z - 0.1]), tint(tube([[x - 0.2, y + 0.08, z], [x - 0.45, y + 0.04, z + 0.15], [x - 0.6, y + 0.05, z - 0.05]], 0.025), '#f0a8a8')); },
  owl(t, x, y, z) { t.paint.push(tint(ball(0.3, 12, 9), '#8a5a30', [x, y + 0.36, z], null, [0.95, 1.2, 0.9])); for (const q of [-1, 1]) { t.gloss.push(tint(ball(0.12, 10, 7), '#f8e8c0', [x + 0.2 + q * 0.11, y + 0.52, z + 0.2 - q * 0.11]), tint(ball(0.055, 8, 5), '#1a1008', [x + 0.27 + q * 0.11, y + 0.54, z + 0.27 - q * 0.11])); t.paint.push(tint(cone(0.07, 0.18, 4), '#6a4020', [x + q * 0.18, y + 0.75, z - q * 0.18])); } t.gloss.push(tint(cone(0.05, 0.12, 5), '#e8a030', [x + 0.27, y + 0.42, z + 0.27], [2.4, 0.78, 0])); },
  baby(t, x, y, z) { t.gloss.push(tint(lathe(PROFILE.map(([a, b]) => [a * 0.22 + 0.001, b * 0.6]), 14), '#d8301c', [x, y, z]), tint(ball(0.1, 10, 7), '#ffe0c0', [x + 0.08, y + 0.43, z + 0.08])); },
  seed(t, x, y, z) { t.gloss.push(tint(ball(0.16, 10, 8), '#f8c838', [x, y + 0.16, z], null, [1, 1.3, 1])); t.paint.push(tint(ball(0.14, 8, 6), '#50a038', [x + 0.14, y + 0.4, z], [0, 0, 0.7], [1.4, 0.25, 0.7])); },
};

// ───── 国ごとの置き場
const HOME = { market: [6, 2], town: [18, 8], birch: [26, 27], garden: [9.5, 29], field: [13, 44], room: [29, 45], morning: [4, 15] };
const zoneOf = (b) => {
  if (b.y > 17.9) return b.z > 8 ? 'morning' : 'market';
  if (b.y < 6.6 && b.x > 23) return 'room';
  if (b.z > 34) return 'field';
  if (b.x < 18.5 && b.z > 19) return 'garden';
  if (b.z > 17.5) return 'birch';
  return 'town';
};

// 割った人形の下半分。国はこの中に入っている
function skyDome(kind, x, y, z, R, H) {
  const tex = P.wall(kind).clone(); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(Math.round(R * 1.7), 1);
  const g = new THREE.Group();
  const shell = new THREE.Mesh(lathe([[R * 0.93, 0], [R * 1.02, 0.8], [R * 1.08, 2], [R * 1.1, 3.2]], 72), phys({ map: tex, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide }));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 1.11, 0.3, 8, 96).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8bc7a', roughness: 0.6 }));
  lip.position.y = 3.2;
  const edge = new THREE.Mesh(new THREE.TorusGeometry(R * 1.14, 0.09, 6, 96).rotateX(Math.PI / 2), gold()); edge.position.y = 3.35;
  g.add(shell, lip, edge); g.position.set(x, y, z); g.userData.dome = true;
  if (kind !== 'room') g.add(backWall(kind, R));
  return g;
}
const FAR = Math.PI * 1.25;   // カメラと反対の向き
function backWall(kind, R) {
  const c = { town: ['#d8a468', '#a8201c', '#f0c050'], birch: ['#c8a878', '#1e6a48', '#f0d060'], garden: ['#2c2458', '#c85a30', '#e8b848'], field: ['#e0b070', '#c8541c', '#f8d048'] }[kind];
  const map = pic('inner-' + kind, 512, (g, s, r) => {
    g.fillStyle = c[0]; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 9) { g.fillStyle = `rgba(90,45,15,${0.06 + r() * 0.12})`; g.fillRect(0, y, s, 2 + r() * 3); }
    g.fillStyle = c[1]; g.fillRect(0, s - 96, s, 96); g.fillRect(0, 60, s, 26); g.fillStyle = c[2]; g.fillRect(0, s - 104, s, 10); g.fillRect(0, 86, s, 8);
    for (let i = 0; i < 2; i++) khokh(g, i * 256 + 128, s - 48, 44, r);
  });
  map.wrapS = THREE.RepeatWrapping;
  const half = 1.45, pts = [[R * 1.08, 2.4], [R * 1.17, 5], [R * 1.17, 8], [R * 1.1, 10.5], [R * 0.99, 12.4]];
  const m = map.clone(); m.repeat.set(Math.round(R * 0.6), 1); m.needsUpdate = true;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe(pts, 56, FAR - half, half * 2), new THREE.MeshStandardMaterial({ map: m, roughness: 0.55, side: THREE.DoubleSide })));
  for (const [rr, y, th] of [[R * 0.99, 12.4, 0.34], [R * 1.17, 6.5, 0.1]]) {
    const line = Array.from({ length: 25 }, (_, i) => { const a = FAR - half + i * half / 12; return [Math.sin(a) * rr, y, Math.cos(a) * rr]; });
    g.add(new THREE.Mesh(tube(line, th, 64, 8), gold()));
  }
  return g;
}
function land(name, x, y, z, R, color) {
  const g = new THREE.CircleGeometry(R, 56).rotateX(-Math.PI / 2);
  const map = P[name](), o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.92, color: color || '#ffffff' }));
  o.position.set(x, y, z); o.receiveShadow = true; return o;
}

const zones = {};
const ROADS = {
  town: [[12, 0, 18, 4, 14], [15, 4, 18, 12, 14], [15, 12, 25, 15, 14]],
  birch: [[23, 23, 29, 31, 11]], garden: [[6, 25, 13, 32, 13]],
};
// (x,z) に半径 rad の物を立てても道が隠れない、いちばん高い y
const skyline = (zone, x, z, rad) => {
  let top = 99;
  for (const [x0, z0, x1, z1, y] of ROADS[zone]) for (let px = x0; px <= x1; px += 0.5) for (let pz = z0; pz <= z1; pz += 0.5) {
    const dx = x - px, dz = z - pz, lat = Math.abs(dx - dz) / Math.SQRT2;
    if (lat >= rad) continue;
    const near = (dx + dz) / 2, w = Math.sqrt(rad * rad - lat * lat) / Math.SQRT2;
    if (near + w <= 0) continue;
    top = Math.min(top, y + 0.98 * Math.max(0, near - w));
  }
  return top;
};
// 段になった丘
const terrace = (t, x, gy, z, R, levels, side, top) => { for (let k = 0; k < levels; k++) { const rr = R * (1 - k * 0.24), y = gy + k * 0.85; t.paint.push(tint(pole(rr, rr * 1.04, 0.85, 36), side, [x, y + 0.42, z]), tint(pole(rr * 0.97, rr * 0.97, 0.08, 36), top, [x, y + 0.88, z])); t.gloss.push(tint(new THREE.TorusGeometry(rr, 0.07, 5, 40), '#f0c050', [x, y + 0.86, z], [Math.PI / 2, 0, 0])); } return gy + levels * 0.85; };
// 玉ねぎ屋根の館。s=1 でおよそ 8 の高さ
const palace = (t, x, gy, z, s, [wall, a, b]) => {
  const X = place([x, gy, z], [0, Math.PI / 4, 0], s).clone(), u = to();
  u.paint.push(tint(block(4.2, 2.2, 2.2), wall, [0, 1.1, 0]), tint(block(4.5, 0.25, 2.5), '#a8281c', [0, 2.3, 0]), tint(block(2.6, 1.2, 1.8), wall, [0, 2.9, 0]), tint(block(2.9, 0.2, 2.1), '#1e6a48', [0, 3.6, 0]));
  for (let k = -3; k <= 3; k++) { u.gloss.push(tint(pole(0.22, 0.22, 0.08, 14), '#f8f0d8', [k * 0.56, 1.5, 1.12], [Math.PI / 2, 0, 0])); u.glow.push(tint(block(0.24, 0.6, 0.06), '#ffb848', [k * 0.56, 1.15, 1.12])); }
  prop.onion(u, 0, 3.6, 0, 0.82, 2.2, wall, a);
  for (const q of [-1, 1]) { prop.onion(u, q * 2.3, 0, 0.3, 0.55, 3.6, wall, b); prop.onion(u, q * 1.25, 2.3, -0.5, 0.38, 1.9, '#c0342a', q > 0 ? a : '#2a9a78'); }
  for (const k of Object.keys(u)) for (const g of u[k]) t[k].push(g.applyMatrix4(X));
};
function buildZones(kit) {
  const { base, anim, world } = kit, r = rng(77), S = world.stage || {};
  for (const k of Object.keys(HOME)) { zones[k] = new THREE.Group(); base.add(zones[k]); zones[k].visible = false; }
  const sec = Object.fromEntries((S.secrets || []).map(([n, x, y, z]) => [n, [x, y, z]]));
  const secret = (name, zone) => { if (!sec[name]) return; const [x, y, z] = sec[name], g = new THREE.Group(), t = to(); secrets[name](t, 0, 0, 0); flush(t, g); g.position.set(x, y, z); zones[zone].add(g);
    const post = to(); post.paint.push(tint(pole(0.34, 0.4, 0.18, 10), '#8a5428', [x, y - 0.1, z]), tint(pole(0.08, 0.12, 3, 8), '#6a3a1c', [x, y - 1.6, z])); flush(post, zones[zone]);
    let got = -1; anim.push((t2, w) => { const b = w.ball; if (got < 0 && Math.hypot(b.x - x, b.y - y, b.z - z) < 2.3) got = t2; const a = got < 0 ? 9 : t2 - got; g.position.y = y + (a < 1.2 ? Math.abs(Math.sin(a * 8)) * (1.2 - a) * 0.5 : 0); g.rotation.y = a < 1.2 ? a * TAU / 1.2 : 0; }); };

  // ── 雪の市
  {
    const g = zones.market, gy = 17.4;
    g.add(land('g_snow', 6, gy, 4, 30, '#c8d0ec'));
    const t = to();
    for (const [x, z, h] of [[-3, -3, 4.2], [-5, 1, 3.4], [-3.5, 6, 2.4], [13, -5.5, 4.4], [17, -3, 3.2], [-7, -6, 5], [2, -8, 4], [8, -9, 4.8], [-6, 9, 3], [19, 2, 2.6], [20, -8, 4.5]]) prop.fir(t, x, gy, z, h);
    // 台の脚と、品を並べた屋台
    for (const [x, z] of [[0.3, 0.3], [5.7, 0.3], [0.3, 3.7], [5.7, 3.7], [8, 0.3], [11.6, 0.3], [8, 2.7], [11.6, 2.7]]) t.paint.push(tint(block(0.34, 2.2, 0.34), '#7a3a18', [x, 18.7, z]));
    // 屋台（床より奥）。赤と白の屋根
    for (const [x0, w] of [[0, 4.6], [6, 5]]) {
      t.paint.push(tint(block(w, 0.3, 1.5), '#a8642c', [x0 + w / 2, 19.55, -1.4]), tint(block(w, 1.8, 0.2), '#5a1c14', [x0 + w / 2, 18.6, -0.9]));
      for (const q of [0.1, w - 0.1]) t.paint.push(tint(block(0.18, 4.4, 0.18), '#6a3418', [x0 + q, 19.6, -2.2]));
      for (let k = 0; k < 10; k++) { const c = k & 1 ? '#f8f0e0' : '#c0242a', xx = x0 + (k + 0.5) * w / 10; t.paint.push(tint(block(w / 10, 0.07, 1.4), c, [xx, 22, -1.75], [0.42, 0, 0]), tint(cone(w / 20, 0.3, 3), c, [xx, 21.6, -1.1], [Math.PI, 0, 0])); }
    }
    for (let k = 0; k < 4; k++) prop.spoon(t, 0.5 + k * 0.42, 19.7, -1.1, 0.55, 0.2 - k * 0.1);
    for (let k = 0; k < 4; k++) prop.thimble(t, 2.6 + k * 0.45, 19.7, -1.3, 0.7);
    for (let k = 0; k < 3; k++) prop.button(t, 6.5 + k * 0.66, 19.7, -1.2, 0.8, ['#1c5aa8', '#c0282a', '#1e7a50'][k]);
    for (let k = 0; k < 4; k++) prop.candle(t, 8.8 + k * 0.5, 19.7, -1.4, 0.75);
    // 電球の連なり
    for (let k = 0; k <= 36; k++) { const u = k / 36, x = -1 + u * 14, y = 22.9 - Math.sin((u * 3 % 1) * Math.PI) * 0.55; t.glow.push(tint(ball(0.085, 7, 5), ['#ffd060', '#ff6a40', '#60d0ff', '#80ff90'][k & 3], [x, y, -0.55])); }
    // 雪の吹きだまり
    for (let k = 0; k < 22; k++) t.paint.push(tint(ball(0.6 + r() * 1.1, 20, 12), '#d4dcf4', [-4 + r() * 20, gy - 0.12, 6.5 + r() * 9], [0, r() * 3, 0], [1.3, 0.13, 1]));
    { // 店先のそり・樽・かご、雪の上の足あと
      const cols = ['#b02a24', '#1e6a48', '#24408a', '#d88a1c', '#7a2050'];
      for (const [x, z, ry] of [[2.5, 7.6, 0.3], [11.5, 6.4, -0.5], [7, 10.5, 1.2]]) { const c = Math.cos(ry), sn = Math.sin(ry), at2 = (dx, dz) => [x + dx * c + dz * sn, 0, z - dx * sn + dz * c];
        for (const dz of [-0.45, 0.45]) { const p = at2(0, dz); t.gloss.push(tint(block(2, 0.08, 0.1), '#c0282a', [p[0], gy + 0.12, p[2]], [0, ry, 0])); }
        t.paint.push(tint(block(1.5, 0.12, 1), '#9a5a24', [x, gy + 0.45, z], [0, ry, 0]));
        for (let j = 0; j < 3; j++) { const p = at2(-0.45 + j * 0.45, 0); t.gloss.push(tint(lathe([[0.01, 0], [0.2, 0], [0.25, 0.22], [0.15, 0.44], [0.17, 0.55], [0.01, 0.68]], 14), cols[(j + Math.round(x)) % 5], [p[0], gy + 0.5, p[2]])); } }
      for (const [x, z] of [[0, 8.4], [5, 6.6], [5.7, 6.9], [13, 9.4], [9.4, 7.2]]) { t.paint.push(tint(lathe([[0.01, 0], [0.34, 0], [0.45, 0.4], [0.34, 0.8], [0.01, 0.8]], 14), '#8a4a20', [x, gy, z])); for (const y of [0.18, 0.6]) t.gloss.push(tint(new THREE.TorusGeometry(0.41, 0.035, 5, 18), '#e8a82c', [x, gy + y, z], [Math.PI / 2, 0, 0])); for (let j = 0; j < 5; j++) t.gloss.push(tint(ball(0.13, 8, 6), '#c8281c', [x + Math.cos(j * 1.3) * 0.17, gy + 0.84, z + Math.sin(j * 1.3) * 0.17])); }
      for (let k = 0; k < 40; k++) t.paint.push(tint(ball(0.12, 8, 6), '#9aa4cc', [-2 + k * 0.42, gy - 0.02, 9 + Math.sin(k * 0.4) * 2 + (k & 1) * 0.4], null, [1.5, 0.25, 1]));
    }
    flush(t, g); secret('cat', 'market');
    // 大小の人形の列
    [[-1.6, -1.6, 1.15, 3.4, 0], [-2.2, 1.0, 0.9, 2.6, 1], [-2.4, 3.1, 0.66, 1.9, 2], [-2.2, 4.8, 0.46, 1.35, 3], [-1.9, 6.0, 0.3, 0.9, 4]].forEach(([x, z, R, H, i]) => { const d = doll(i, R, H, { seg: 28 }); d.position.set(x, 18.6, z); g.add(d); const s = to(); s.paint.push(tint(pole(R * 1.05, R * 1.15, 1.2, 12), '#7a3a18', [x, 18, z])); flush(s, g); anim.push((tm) => { d.rotation.z = Math.sin(tm * 1.6 + i) * 0.035; }); });
  }
  // ── 一つ目の口。人形の胴に玉が落ちる
  {
    const d = doll(0, 2.3, 6.2, { split: 0.52 }); d.position.set(13.5, 16.6, 1.5); base.add(d);
    let k = 0; anim.push((t, w) => { const b = w.ball, near = b.x > 8.6 && b.y > 14; k += ((near ? 1 : 0) - k) * 0.07; d.userData.open(k, 3.6, 0.55); d.visible = b.y > 16.2 || (b.x < 15.5 && b.z < 3.5 && b.y > 17); });
  }
  // ── 金の町
  {
    const g = zones.town, gy = 11;
    g.add(land('g_town', 18, gy, 8, 15.4), skyDome('town', 18, gy - 0.2, 8, 14, 17));
    const t = to();
    const towers = [[13.4, 7.6, 0.45, 2.6, '#f0e0c0', '#3a68b8'], [19.5, 3, 0.55, 3, '#c0342a', '#2a9a78'], [12.5, 10.5, 0.6, 3, '#f0e0c0', '#d83a2a']];
    // 道の両側の、段の上の大きな館
    for (const [x, z, want, cols] of [[8.2, 4.2, 1.35, ['#f4e8cc', '#d8342a', '#f0b830']], [15.4, -3.4, 1.25, ['#e8b060', '#2a9a78', '#d83a2a']], [23, 4.6, 1.3, ['#f4e8cc', '#2a58b0', '#e8a020']], [9.6, 17, 1.25, ['#d8584a', '#f0b830', '#2a9a78']], [27.6, 10, 1.2, ['#f4e8cc', '#2a9a78', '#d83a2a']]]) {
      const by = terrace(t, x, gy, z, 3.2, 2, '#8a3a24', '#d8b070');
      let sz = want; while (sz > 0.45 && by + 8.2 * sz > skyline('town', x, z, 2.7 * sz)) sz -= 0.05;
      palace(t, x, by, z, sz, cols);
    }
    for (const [x, z, R] of [[7, 9, 2.2], [11, -3, 2.6], [20, -4, 3], [26, 0, 3.2], [7.4, -0.4, 2], [13, 20, 2.4], [22, 19.5, 2]]) { const y = terrace(t, x, gy, z, R, 2, '#8a4a28', '#c89858'); prop.izba(t, x - 0.3, y, z - 0.3, R * 0.6, x, x & 1 ? '#1e6a48' : '#8a2a20'); for (const q of [-1, 1]) prop.fir(t, x + q * R * 0.45, y, z - q * R * 0.45, 1.5); }
    for (const [x, z, R, h, c, cap] of towers) prop.onion(t, x, gy, z, R, h, c, cap);
    for (const [x, z, w, ry] of [[9, 12.6, 1.7, 0.5], [12, 13.6, 1.5, 0.3], [13.2, 4.5, 1.4, 0.9], [20.5, 3, 1.6, 0.2], [21, 8, 1.4, 0.8], [25.5, 14, 1.8, 0.2], [20, -1, 1.6, 0]]) prop.izba(t, x, gy, z, w, ry);
    // 町の人形たち
    for (let k = 0; k < 26; k++) { const x = 10 + r() * 16, z = -2 + r() * 20; if (x > 11.5 && x < 25.5 && z > 11 && z < 16.5) continue; if (x > 11.5 && x < 18.6 && z < 12.6) continue; t.gloss.push(tint(lathe(PROFILE.map(([a, b]) => [a * 0.28 + 0.001, b * 0.8]), 10), ['#c0282a', '#1e6a48', '#e8901c', '#2a4a9a'][k & 3], [x, gy, z]), tint(ball(0.13, 8, 6), '#ffe0c0', [x + 0.09, gy + 0.58, z + 0.09])); }
    // 屋台の小物が塔ほどに
    prop.thimble(t, 12.6, gy, 0.6, 5.2); prop.button(t, 20.6, gy + 0.2, 10, 3.2); prop.spoon(t, 22.5, gy + 0.3, 1.5, 3, 2.4);
    // 匙の橋の先の、椀の形
    t.gloss.push(tint(ball(2.1, 24, 12), '#b8241c', [16.5, 12.4, 4.4], null, [0.82, 0.3, 1]), tint(new THREE.TorusGeometry(1.75, 0.09, 6, 36), '#f0b830', [16.5, 13, 4.4], [Math.PI / 2, 0, 0], [0.98, 1.2, 1]));
    flush(t, g); secret('mouse', 'town');
  }
  // ── 白樺の森
  {
    const g = zones.birch, gy = 8.2;
    g.add(land('g_birch', 26, gy, 26, 12.2), skyDome('birch', 26, gy - 0.2, 26, 11, 16));
    const t = to();
    const wood2 = to(), trunk = (x, z, h) => {
      h = Math.min(h, skyline('birch', x, z, 0.5) - gy); if (h < 1.5) return;
      wood2.paint.push(tint(pole(0.15, 0.23, h, 12), '#f4f2ea', [x, gy + h / 2, z]));
      for (let k = 0; k < h * 1.3; k++) { const a = Math.PI / 4 + (r() - 0.5) * 2.4, y = gy + 0.3 + r() * (h - 0.6); wood2.paint.push(tint(ball(0.1, 8, 5), '#2c2824', [x + Math.sin(a) * 0.19, y, z + Math.cos(a) * 0.19], [0, a, 0], [1.5, 0.35, 0.5])); }
      if (h > 5) for (let k = 0; k < 7; k++) wood2.paint.push(tint(ball(0.3 + r() * 0.25, 10, 7), ['#d8d060', '#a8c858', '#f0d048'][k % 3], [x + (r() - 0.5) * 1.3, gy + h - 0.3 + r() * 1.1, z + (r() - 0.5) * 1.3], null, [1, 0.55, 1]));
    };
    // 奥へ重なる幹の列。画面の横方向にそろえる
    for (let row = 0; row < 4; row++) for (let k = -6; k <= 6; k++) {
      const d = 5 + row * 1.9, u = k * 1.45 + (row & 1) * 0.7 + (r() - 0.5) * 0.6, x = 26 + (u - d) * 0.707, z = 27 + (-u - d) * 0.707;
      if (Math.hypot(x - 26, z - 26) > 11.4 || Math.hypot(x - 28.4, z - 19.4) < 2.6) continue;
      trunk(x, z, 7.5 + r() * 3.5);
    }
    for (const [x, z] of [[20.5, 29], [19.5, 31], [31, 21], [32.5, 24], [18.5, 27], [33.5, 30], [22, 34]]) trunk(x, z, 8);
    const stand = new THREE.Group(); flush(wood2, stand); g.add(stand);
    anim.push((tm, w) => { stand.visible = !w.movers.some((m) => m.skin === 'nest' && m.going); });
    // 鶏の足の大きな小屋
    {
      const hx = 28.4, hz = 19.4, k = 1.8;
      const by = terrace(t, hx, gy, hz, 2.4, 1, '#4a3a20', '#6a8a48');
      const X = place([hx, by, hz], [0, Math.PI / 4, 0], k).clone(), u = to();
      for (const q of [-1, 1]) { u.gloss.push(tint(tube([[q * 0.6, 0.1, 0], [q * 0.75, 0.8, -0.3], [q * 0.45, 1.8, 0]], 0.17, 16, 10), '#e8a028'));
        for (const [dx, dz] of [[-0.45, 0.6], [0, 0.75], [0.45, 0.6], [0, -0.5]]) u.gloss.push(tint(tube([[q * 0.6, 0.16, 0], [q * 0.6 + dx * 0.6, 0.18, dz * 0.6], [q * 0.6 + dx, 0.03, dz]], 0.085, 8, 8), '#d88a18')); }
      for (let i = 0; i < 6; i++) u.paint.push(tint(pole(0.16, 0.16, 2.2, 12), i & 1 ? '#8a5428' : '#a86c34', [0, 1.9 + i * 0.28, 0.68], [0, 0, Math.PI / 2]));
      u.paint.push(tint(block(2, 1.7, 1.3), '#7a4820', [0, 2.6, 0]));
      for (const q of [-1, 1]) u.paint.push(tint(block(1.55, 0.14, 1.9), '#8a2a20', [q * 0.62, 3.95, 0], [0, 0, -q * 0.68]));
      u.paint.push(tint(cone(0.9, 0.9, 3), '#b07838', [0, 3.8, 0.4], null, [1.2, 1, 0.6]));
      for (const q of [-1, 1]) { u.gloss.push(tint(block(0.6, 0.72, 0.08), '#f4f0e0', [q * 0.5, 2.65, 0.82])); u.glow.push(tint(block(0.4, 0.52, 0.1), '#ffb040', [q * 0.5, 2.65, 0.83])); u.gloss.push(tint(block(0.06, 0.52, 0.12), '#f4f0e0', [q * 0.5, 2.65, 0.84]), tint(block(0.72, 0.12, 0.16), '#2a7a78', [q * 0.5, 3.08, 0.84])); }
      for (const key of Object.keys(u)) for (const q of u[key]) t[key].push(q.applyMatrix4(X));
      const h = halo('#ffb040', 0.3, 3.5 * k); h.position.set(hx + 0.7 * k, by + 2.6 * k, hz + 0.7 * k); g.add(h);
    }
    // 霧と木漏れ日
    for (const [d, y, o] of [[5.9, 10.4, 0.16], [8, 11.5, 0.2], [10.5, 13, 0.22]]) for (let u = -8; u <= 8; u += 4) { const h = halo('#cfe0d8', o, 6.5); h.scale.set(7, 2.8, 1); h.position.set(26 + (u - d) * 0.707, y, 27 + (-u - d) * 0.707); g.add(h); }
    {
      const ray = pic('ray', 128, (c, s) => { const q = c.createLinearGradient(0, 0, s, 0); q.addColorStop(0, '#000'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, s, s); const v = c.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); c.fillStyle = v; c.fillRect(0, 0, s, s); });
      const m = new THREE.MeshBasicMaterial({ map: ray, color: '#ffe8a0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      for (const [u, d, w] of [[-6, 6, 1.4], [-2.5, 7.5, 0.8], [1.5, 6.5, 1.8], [5, 8, 1], [7.5, 5, 0.7]]) { const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, 12), m)); q.position.set(26 + (u - d) * 0.707, 13.2, 27 + (-u - d) * 0.707); q.rotation.set(0, Math.PI / 4, -0.42, 'YXZ'); g.add(q); }
    }
    for (let k = 0; k < 22; k++) { const x = 19 + r() * 14, z = 20 + r() * 14; if (x > 22.5 && x < 29.5 && z > 22.5 && z < 31.5) continue; prop.mushroom(t, x, gy, z, 0.5 + r() * 1.3); }
    // 枝の垣と、かぼちゃの灯り
    for (let k = 0; k < 16; k++) { const x = 30.6, z = 22 + k * 0.65; t.paint.push(tint(pole(0.07, 0.09, 1.6, 5), '#7a5a38', [x, gy + 0.8, z], [0, 0, (r() - 0.5) * 0.3])); if (k % 4 === 0) { t.glow.push(tint(ball(0.24, 10, 7), '#ff8a20', [x, gy + 1.75, z], null, [1, 0.82, 1])); } }
    flush(t, g); secret('owl', 'birch');
  }
  // ── 火の鳥の庭
  {
    const g = zones.garden, gy = 10;
    g.add(land('g_garden', 10, gy, 28, 12.2, '#b8b8d8'), skyDome('garden', 10, gy - 0.2, 28, 11, 17));
    const t = to();
    const apple = (x, z, h) => { t.paint.push(tint(pole(0.14, 0.26, h, 7), '#4a2c20', [x, gy + h / 2, z])); for (let k = 0; k < 24; k++) { const a = r() * TAU, d = r() * 1.3; t.paint.push(tint(ball(0.48, 10, 7), k & 1 ? '#1e5a50' : '#2a6a48', [x + Math.cos(a) * d, gy + h + (r() - 0.4) * 1.4, z + Math.sin(a) * d], [r() * 3, r(), 0])); } for (let k = 0; k < 11; k++) { const a = r() * TAU; t.glow.push(tint(ball(0.14, 8, 6), '#e8a818', [x + Math.cos(a) * 1.4, gy + h + (r() - 0.4) * 1.5, z + Math.sin(a) * 1.4])); } };
    apple(3.6, 25.5, 3.4); apple(5.5, 21.5, 4); apple(2.5, 31, 2.8); apple(10, 21, 3); apple(16.6, 23, 2.6);
    for (let k = 0; k < 40; k++) { const x = 1 + r() * 18, z = 20 + r() * 17; if (x > 5 && x < 14 && z > 24 && z < 33) continue; const c = ['#d8406a', '#f0a030', '#8a68e0', '#40b0b0'][k & 3]; t.paint.push(tint(pole(0.03, 0.04, 0.7, 5), '#2a6a40', [x, gy + 0.35, z])); t.glow.push(tint(ball(0.09, 7, 5), c, [x, gy + 0.78, z])); for (let j = 0; j < 5; j++) t.paint.push(tint(ball(0.13, 6, 4), c, [x + Math.cos(j * 1.26) * 0.16, gy + 0.72, z + Math.sin(j * 1.26) * 0.16], [0, -j * 1.26, 0.4], [1.3, 0.35, 0.8])); }
    flush(t, g);
    // 段の庭と、大きく舞う火の鳥
    const hill = to();
    for (const [x, z, R, n] of [[2.5, 22, 2.6, 3], [6, 19.5, 2.2, 2], [1, 27, 2, 2], [12, 19.5, 2, 2]]) terrace(hill, x, gy, z, R, n, '#241c50', '#1e4a58');
    flush(hill, g);
    const bird = new THREE.Group(), body = to(), wings = [];
    body.glow.push(tint(ball(0.55, 16, 12), '#ff8a20', [0, 0, 0], null, [1.8, 0.8, 0.8]), tint(tube([[0.7, 0.1, 0], [1.25, 0.6, 0], [1.55, 1, 0]], 0.17, 10, 8), '#ffa830'), tint(ball(0.3, 12, 9), '#ffc838', [1.62, 1.08, 0]), tint(cone(0.1, 0.42, 8), '#ffe890', [2, 1.02, 0], [0, 0, -Math.PI / 2 - 0.2]));
    for (let k = 0; k < 3; k++) body.glow.push(tint(ball(0.08, 8, 6), '#fff0a0', [1.5 - k * 0.2, 1.46 + k * 0.05, (k - 1) * 0.14], null, [1, 2.4, 1]));
    for (let k = -2; k <= 2; k++) { body.glow.push(tint(tube([[-0.8, 0, k * 0.1], [-2.2, 0.2 - Math.abs(k) * 0.1, k * 0.45], [-3.7, -0.5, k * 0.85]], 0.07, 20, 6), k & 1 ? '#ffb020' : '#ff5a20'), tint(ball(0.26, 10, 8), '#ffd040', [-3.7, -0.5, k * 0.85], [0, k * 0.2, 0.4], [1.6, 0.4, 1])); }
    flush(body, bird);
    for (const q of [-1, 1]) { const w = new THREE.Group(), wt = to(); for (let k = 0; k < 8; k++) { const a = k / 7, len = 2.8 - a * 1.4; wt.glow.push(tint(ball(0.5, 10, 7), ['#ffd848', '#ff9a20', '#ff5420'][k % 3], [-a * 0.9 - len * 0.18, 0, q * (0.4 + len * 0.45)], [0, q * (0.15 + a * 1.1), 0], [0.34, 0.09, len])); } flush(wt, w); bird.add(w); wings.push(w); }
    bird.traverse((o) => { if (o.isMesh) o.castShadow = false; }); bird.scale.setScalar(1.25); g.add(bird);
    const nT = 110, trail = fx(new THREE.InstancedMesh(tint(ball(0.3, 7, 5), '#ffffff'), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }), nT)), tc = new THREE.Color(); trail.frustumCulled = false; g.add(trail);
    for (let i = 0; i < nT; i++) trail.setColorAt(i, tc.set(i % 3 ? '#ff8a20' : '#ffe060').multiplyScalar(1.3 * (1 - i / nT)));
    // 庭の奥の空を、画面の横向きに行き来する
    const flight = (tm) => { const a = tm * 0.75, u = Math.sin(a) * 6, d = 3.6 + Math.cos(a) * 1.2; return [9.5 + (u - d) * 0.707, 15 + Math.sin(a * 2) * 0.9, 28.5 + (-u - d) * 0.707]; };
    anim.push((tm) => { if (!g.visible) return;
      const p = flight(tm), q = flight(tm + 0.05); bird.position.set(...p); bird.rotation.y = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
      wings.forEach((w, k) => { w.rotation.x = (k ? -1 : 1) * Math.sin(tm * 5) * 0.55; });
      for (let i = 0; i < nT; i++) { const b = flight(tm - 0.22 - i * 0.02); O.position.set(b[0] + Math.sin(i * 2.4) * i * 0.006, b[1] - i * 0.008 + Math.cos(i * 1.7) * i * 0.005, b[2]); O.rotation.set(0, 0, 0); O.scale.setScalar(Math.max(0.08, 1 - i / nT) * (1 + (i % 4) * 0.12)); O.updateMatrix(); trail.setMatrixAt(i, O.matrix); }
      trail.instanceMatrix.needsUpdate = true; });
    // 舞う金の羽
    const n = 60, feather = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 6, 4), glow(), n)); const col = new THREE.Color();
    const fg = tint(new THREE.SphereGeometry(0.5, 6, 4), '#ffffff'); feather.geometry = fg;
    const seed = Array.from({ length: n }, (_, i) => ({ x: 2 + r() * 16, z: 22 + r() * 14, p: r(), s: 0.1 + r() * 0.14 })); seed.forEach((q, i) => feather.setColorAt(i, col.set(['#ffb830', '#ff6a30', '#ffe060'][i % 3]))); feather.frustumCulled = false; g.add(feather);
    anim.push((tm) => { if (!g.visible) return; seed.forEach((q, i) => { const u = (tm * 0.1 + q.p) % 1; O.position.set(q.x + Math.sin(tm + i) * 0.5, gy + 7 - u * 6.5, q.z + Math.cos(tm * 0.8 + i) * 0.5); O.rotation.set(tm + i, i, tm * 0.7); O.scale.set(q.s * 2, q.s * 0.18, q.s * 0.7); O.updateMatrix(); feather.setMatrixAt(i, O.matrix); }); feather.instanceMatrix.needsUpdate = true; });
  }
  // ── 麦とひまわり
  {
    const g = zones.field, gy = 5.2;
    g.add(land('g_field', 14, gy, 43, 20), skyDome('field', 14, gy - 0.2, 43, 20, 18));
    const t = to();
    for (let k = 0; k < 90; k++) { const x = -3 + r() * 30, z = 30 + r() * 24; if (x > 3 && x < 24.5 && z > 36.5 && z < 50.5) continue; if (x + z > 66) continue; prop.sunflower(t, x, gy, z, 0.9 + r() * 0.7, 1 + r() * 1.6); }
    for (let k = 0; k < 12; k++) prop.sunflower(t, 5 + k * 1.6, gy, 36.3 - (k & 1) * 0.8, 1.4, 2.6 + (k % 3) * 0.3);
    // わら塚
    for (const [x, z, s] of [[1.5, 40, 1.4], [0, 47, 1.1], [20, 37, 1.6], [25, 40, 1.1]]) { t.paint.push(tint(cone(s, s * 2, 12), '#d89a30', [x, gy + s, z]), tint(cone(s * 0.6, s * 0.8, 12), '#f0c050', [x, gy + s * 1.9, z])); }
    // 風車小屋
    t.paint.push(tint(pole(0.7, 1.1, 5, 8), '#a86a38', [21.7, gy + 2.5, 40.2]), tint(cone(1.1, 1.2, 8), '#c0342a', [21.7, gy + 5.6, 40.2]), tint(block(0.4, 0.7, 0.1), '#3a2010', [21.7, gy + 0.4, 41.35]));
    { // 小川とがちょう、干し草の荷車
      for (let k = 0; k < 34; k++) { const u = k / 33, x = -3 + u * 17, z = 31.5 + Math.sin(u * 7) * 1.3 - u * 1.5; t.gloss.push(tint(pole(0.9, 0.9, 0.04, 18), '#3a78c8', [x, gy + 0.03 + (k & 1) * 0.004, z])); if (k % 4 === 0) t.paint.push(tint(ball(0.26, 8, 6), '#b8b0a0', [x + 0.2, gy + 0.05, z + 1], null, [1.3, 0.7, 1])); if (k % 6 === 2) { t.gloss.push(tint(ball(0.3, 12, 9), '#fbf6ea', [x, gy + 0.3, z], null, [1.35, 0.85, 1]), tint(pole(0.08, 0.1, 0.4, 8), '#fbf6ea', [x + 0.32, gy + 0.55, z], [0, 0, -0.35]), tint(ball(0.14, 10, 8), '#fbf6ea', [x + 0.4, gy + 0.78, z]), tint(cone(0.06, 0.2, 7), '#f08018', [x + 0.57, gy + 0.76, z], [0, 0, -Math.PI / 2])); } }
      for (const [x, z] of [[-1, 37], [1, 53], [27, 33], [6, 54]]) { t.paint.push(tint(block(2.2, 0.35, 1.3), '#9a5a24', [x, gy + 0.8, z]), tint(ball(0.9, 14, 10), '#e8b040', [x, gy + 1.2, z], null, [1.2, 0.8, 0.75])); for (const [dx, dz] of [[-0.7, -0.75], [0.7, -0.75], [-0.7, 0.75], [0.7, 0.75]]) t.gloss.push(tint(new THREE.TorusGeometry(0.42, 0.08, 6, 20), '#c0282a', [x + dx, gy + 0.5, z + dz])); }
      for (let k = 0; k < 160; k++) { const x = -3 + r() * 28, z = 32 + r() * 22; if (x > 3 && x < 24.5 && z > 36.5 && z < 50.5) continue; const c = ['#e8402c', '#f8f4ea', '#4868d8', '#f07ab0'][k % 4]; t.gloss.push(tint(ball(0.13, 7, 5), c, [x, gy + 0.18, z], null, [1.4, 0.6, 1.4]), tint(ball(0.05, 6, 4), '#f8c820', [x, gy + 0.27, z])); }
    }
    prop.button(t, 2.5, gy + 0.05, 50.5, 4, '#c0282a'); prop.spoon(t, 10, gy + 0.1, 33.6, 3.6, 1.9);
    flush(t, g); secret('baby', 'field');
    const sails = new THREE.Group(), st = to();
    for (let k = 0; k < 4; k++) { const X = place([0, 0, 0], [0, 0, k * Math.PI / 2]).clone(); st.paint.push(tint(block(0.14, 2.8, 0.1), '#6a4020', [0, 1.4, 0]).applyMatrix4(X), tint(block(0.62, 2, 0.04), '#f4ecd8', [0.34, 1.7, 0]).applyMatrix4(X)); }
    flush(st, sails); const hub = new THREE.Group(); hub.add(sails); hub.position.set(22.3, gy + 4.4, 40.9); hub.rotation.y = 0.55; g.add(hub); anim.push((tm) => { sails.rotation.z = -tm * 0.9; });
    // 蜂
    const bees = Array.from({ length: 5 }, (_, i) => { const b = new THREE.Group(), bt = to(); bt.gloss.push(tint(ball(0.16, 10, 8), '#f8c020', [0, 0, 0], null, [1.3, 1, 1]), tint(new THREE.TorusGeometry(0.15, 0.045, 5, 12), '#1a1008', [-0.02, 0, 0], [0, Math.PI / 2, 0]), tint(ball(0.09, 8, 6), '#1a1008', [0.2, 0.02, 0])); flush(bt, b); const wm = new THREE.MeshBasicMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }); const wings = [-1, 1].map((q) => { const w = fx(new THREE.Mesh(new THREE.CircleGeometry(0.13, 8).rotateX(-Math.PI / 2), wm)); w.position.set(0, 0.15, q * 0.12); b.add(w); return w; }); g.add(b); return { b, wings, i }; });
    anim.push((tm) => { if (!g.visible) return; for (const { b, wings, i } of bees) { const a = tm * (0.8 + i * 0.13) + i * 1.3, x = 8 + i * 3 + Math.cos(a) * 2.4, z = 39 + Math.sin(a * 1.4) * 1.6 + (i & 1) * 9; b.position.set(x, 9.3 + Math.sin(a * 2.7) * 0.5, z); b.rotation.y = -a - Math.PI / 2; wings.forEach((w, k) => { w.rotation.x = Math.sin(tm * 40 + k) * 0.6; }); } });
  }
  // ── ろうそくの部屋
  {
    const g = zones.room, gy = 1.6;
    g.add(land('g_room', 29, gy, 45.5, 12), skyDome('room', 29, gy - 0.2, 45.5, 12, 13));
    const t = to();
    // 寝台と、眠る豆人形
    t.paint.push(tint(block(2.6, 0.5, 1.6), '#8a4a24', [27, gy + 0.6, 40.6]), tint(block(2.4, 0.35, 1.4), '#f4ecd8', [27, gy + 1, 40.6]), tint(block(1.6, 0.3, 1.46), '#c0282a', [27.4, gy + 1.15, 40.6]), tint(ball(0.45, 10, 7), '#fff8ee', [26.1, gy + 1.25, 40.6], null, [0.9, 0.5, 1.3]), tint(block(0.16, 1.6, 1.7), '#8a4a24', [25.6, gy + 1, 40.6]));
    t.gloss.push(tint(lathe(PROFILE.map(([a, b]) => [a * 0.36 + 0.001, b * 1.1]), 16), '#d8901c', [26.6, gy + 1.35, 40.6], [0, 0, -1.35]), tint(ball(0.22, 12, 8), '#ffe0c0', [26.2, gy + 1.55, 40.6]));
    // 棚
    for (let k = 0; k < 2; k++) t.paint.push(tint(block(5, 0.16, 0.7), '#6a3418', [31.5, gy + 2 + k * 1.3, 40.4]));
    for (const x of [29.1, 33.9]) t.paint.push(tint(block(0.16, 3.6, 0.7), '#6a3418', [x, gy + 1.8, 40.4]));
    for (let k = 0; k < 7; k++) t.gloss.push(tint(lathe(PROFILE.map(([a, b]) => [a * (0.26 - k * 0.02) + 0.001, b * (0.8 - k * 0.07)]), 12), ['#c0282a', '#1e6a48', '#2a4a9a', '#e8901c'][k & 3], [29.6 + k * 0.62, gy + 3.38, 40.4]));
    prop.candle(t, 30.4, gy + 2.08, 40.4, 1); prop.candle(t, 32.8, gy + 2.08, 40.4, 0.8);
    prop.candle(t, 23, gy, 44, 4.4); prop.candle(t, 23.4, gy, 47.6, 3); prop.candle(t, 35.5, gy, 41.5, 3.6);
    prop.thimble(t, 36.4, gy, 48.6, 4.4); prop.spoon(t, 24.5, gy + 0.1, 51, 3.4, 1.2); prop.button(t, 31, gy + 0.05, 50.4, 3, '#1e7a50');
    flush(t, g); secret('seed', 'room');
    for (const [x, y, z, s] of [[30.4, 4.5, 40.4, 2.2], [32.8, 4.3, 40.4, 1.8], [23, 5.4, 44, 4.5], [23.4, 4.2, 47.6, 3.2], [35.5, 4.8, 41.5, 3.6], [30.2, 5.6, 46.9, 3]]) { const h = halo('#ff9a30', 0.38, s); h.position.set(x, y, z); g.add(h); anim.push((tm) => { h.scale.setScalar(s * (1 + 0.07 * Math.sin(tm * 9 + x) + 0.04 * Math.sin(tm * 23 + z))); }); }
  }
  // ── 二つ目の口。いちばん小さい人形
  {
    const d = doll(3, 2.6, 6, { split: 0.54 }); d.position.set(25.5, 4.6, 45); base.add(d);
    let k = 0; anim.push((t, w) => { const b = w.ball; k += ((b.x > 19 && b.y < 11 && b.z > 34 ? 1 : 0) - k) * 0.06; d.userData.open(k, 4.4, 0.6); d.visible = b.z > 34 && b.y > 6.3; });
  }
  // ── 帰りの朝
  {
    const g = zones.morning, gy = 17.4;
    g.add(land('g_snow', 4, gy, 15, 26, '#cfc0d8'));
    { // 帰り道の下に広がる朝の市
      const u = to(), rr = rng(91), cols = ['#b02a24', '#1e6a48', '#24408a', '#d88a1c', '#7a2050'];
      for (let i = 0; i < 46; i++) {
        const x = -6 + rr() * 30, z = 6 + rr() * 26;
        if (Math.hypot(x - 4, z - 15) < 6.5 || Math.hypot(x - 14, z - 22) < 7.5) continue;   // 出口と、籠が地面を抜ける手前は空ける
        const c = cols[i % 5], kind = i % 4;
        if (kind === 0) prop.fir(u, x, gy, z, 1.4 + rr() * 2.2);
        else if (kind === 1) prop.izba(u, x, gy, z, 1.4 + rr() * 0.9, rr() * 3, '#e8eefc');
        else if (kind === 2) { u.paint.push(tint(block(2.2, 0.5, 1.2), '#8a4a20', [x, gy + 0.35, z])); for (const dx of [-1, 1]) u.paint.push(tint(block(0.1, 1.6, 0.1), '#6a3414', [x + dx, gy + 1, z])); for (let j = 0; j < 6; j++) u.gloss.push(tint(block(0.4, 0.12, 1.6), j & 1 ? '#f4ead8' : c, [x - 1 + j * 0.4, gy + 1.85, z], [0.18, 0, 0])); for (let j = 0; j < 4; j++) u.gloss.push(tint(ball(0.18, 10, 8), cols[(i + j) % 5], [x - 0.75 + j * 0.5, gy + 0.78, z])); }
        else for (let j = 0; j < 3; j++) { const rad = 0.42 - j * 0.09, xx = x + j * 0.8; u.gloss.push(tint(lathe([[0.01, 0], [rad * 0.8, 0], [rad, rad * 0.9], [rad * 0.6, rad * 1.8], [rad * 0.66, rad * 2.2], [0.01, rad * 2.7]], 16), c, [xx, gy, z]), tint(ball(rad * 0.4, 10, 8), '#ffd8b0', [xx + rad * 0.3, gy + rad * 2.1, z + rad * 0.3])); }
      }
      for (let i = 0; i < 70; i++) { const a = i / 70; u.paint.push(tint(ball(0.22, 8, 6), '#8890b8', [-2 + a * 18 + Math.sin(a * 14) * 1.6, gy - 0.1, 30 - a * 17 + (i & 1) * 0.6], null, [1, 0.3, 1.4])); }
      flush(u, g);
    }
    const t = to();
    for (const [x, z, h] of [[-4, 10, 4], [-6, 15, 3.4], [-3, 20, 3], [3, 8, 3.6], [9, 9, 3.2], [-8, 8, 5], [13, 14, 3], [-5, 24, 2.6]]) prop.fir(t, x, gy, z, h);
    for (const [x, z] of [[0.3, 12.3], [5.7, 12.3], [0.3, 17.7], [5.7, 17.7]]) t.paint.push(tint(block(0.34, 2.4, 0.34), '#7a3a18', [x, 18.7, z]));
    for (const [x, z, w] of [[-4.6, 3, 2.4], [8.6, 4, 2], [-8, 19, 2.6]]) prop.izba(t, x, gy, z, w, 0.4, '#e8eefc');
    flush(t, g);
    // 出迎える人形たち
    [[-1.3, 12.6, 0.9, 2.9, 0], [-1.3, 14.6, 0.7, 2.2, 1], [-1.3, 16.2, 0.55, 1.7, 2], [-1.2, 17.6, 0.42, 1.25, 3], [1, 10.9, 0.34, 0.95, 4]].forEach(([x, z, R, H, i]) => { const d = doll(i, R, H, { seg: 28 }); d.position.set(x, 19.2, z); g.add(d); const s = to(); s.paint.push(tint(pole(R * 1.1, R * 1.2, 1.9, 12), '#7a3a18', [x, 18.3, z])); flush(s, g); let k = 0; anim.push((tm, w) => { k += ((w.done ? 1 : 0) - k) * 0.05; d.position.y = 19.2 + Math.abs(Math.sin(tm * 6 + i)) * 0.45 * k; d.rotation.z = Math.sin(tm * 1.8 + i) * 0.05; }); });
  }
  // ── 人形の殻。表は薄くできて、内側の木はいつも奥に見える
  const shell = (i, R) => {
    const H = R * 2.5, g = new THREE.Group(), lid = new THREE.Group(), cup = new THREE.Group(), mats = [], inner = [];
    for (const [part, v0, v1] of [[cup, 0.03, 0.52], [lid, 0.52, 1]]) {
      const geo = dollGeo(R, H, v0, v1, 40, 18);
      const skin = lacq(i % 5).clone(), wd = wood().clone(); skin.transparent = wd.transparent = true; wd.color.set(['#c88448', '#b8703c', '#d0904c', '#a86438', '#b87840'][i % 5]); mats.push(skin); inner.push(wd);
      const front = fx(new THREE.Mesh(geo, skin)); front.renderOrder = 3;
      const rim = fx(new THREE.Mesh(new THREE.TorusGeometry(radiusAt(0.52) * R, R * 0.025, 8, 48).rotateX(Math.PI / 2), gold())); rim.position.y = 0.52 * H;
      part.add(fx(new THREE.Mesh(geo, wd)), front, rim); g.add(part);
    }
    const shade = fx(new THREE.Mesh(new THREE.CircleGeometry(R * 1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: once('shade', () => canvasTex(128, (c, s) => { const q = c.createRadialGradient(64, 64, 20, 64, 64, 64); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); })), color: '#000000', transparent: true, depthWrite: false })));
    g.visible = shade.visible = false; base.add(g, shade);
    // drop: ふたが上にある量(1→0)  face: 表の濃さ  all: 全体の濃さ
    const set = (b, drop, face, all) => {
      g.visible = shade.visible = all > 0.01; if (!g.visible) return;
      g.position.set(b.x, b.y - 0.34 * H, b.z); lid.position.y = drop * H * 1.1; cup.position.y = -drop * H * 0.25;
      for (const m of mats) m.opacity = face * all; for (const m of inner) m.opacity = all * (0.3 + 0.7 * face);
      shade.position.set(b.x, b.y - 0.3, b.z); shade.material.opacity = 0.7 * (1 - drop) * all; shade.scale.setScalar(1 + drop * 0.9);
    };
    return { set, g, cup };
  };
  // ── 帰り道。ふたが閉まるたび、一回り大きい人形の中にいる
  {
    const list = [1.7, 2.6, 3.5, 4.6].map((R, i) => shell(i + 1, R));
    let t0 = -1;
    anim.push((t, w) => {
      const b = w.ball, m = w.movers.find((q) => q.skin === 'nest');
      const riding = m && (m.going || (m.s === 1 && b.x > 5.9 && b.y > 19));
      if (riding && t0 < 0) t0 = t; if (!riding && !(m && m.going)) t0 = -1;
      const a = t0 < 0 ? -1 : t - t0;
      list.forEach((q, i) => {
        const u = a - 0.4 - i * 2.0, drop = 1 - ease(u / 0.8);
        const face = 1 - 0.95 * ease((u - 1.8) / 0.35);                 // 閉じきって一拍おき、内側が見える
        const all = u < 0 ? 0 : (i < 3 ? 1 - ease((u - 2.4) / 0.4) : 1 - ease((a - 8.6) / 0.8)) * ease(u / 0.25);
        q.set(b, drop, face, all);
        q.g.scale.setScalar(1 + 0.07 * Math.sin(clamp((u - 0.8) / 0.3) * Math.PI) + (i === 3 ? ease((a - 8.6) / 0.8) : 0));
      });
    });
  }
  // ── 国へ入ると、後ろでふたが閉まる。玉は見えたまま
  {
    const lids = { town: shell(0, 3.6), birch: shell(1, 3.4), garden: shell(2, 3.4), field: shell(3, 3.4), room: shell(4, 3.2) };
    for (const q of Object.values(lids)) q.cup.visible = false;          // ふただけ降りる
    let cur = '', since = 0;
    anim.push((t, w) => {
      const z = zoneOf(w.ball); if (z !== cur) { cur = z; since = t; }
      const a = t - since;
      for (const [k, q] of Object.entries(lids)) {
        if (k !== z) { q.set(w.ball, 1, 0, 0); continue; }
        const grow = ease((a - 1.7) / 0.9);
        const drop = 1 - ease(a / 1.1);
        q.set(w.ball, drop, mix(0.18, 0.96, ease(drop * 3)), ease(a / 0.2) * (1 - grow));
        q.g.scale.setScalar(1 + grow * 1.8);                             // そのまま広がって国の壁になる
      }
    });
  }
  // ── 国を移るたびに、人形の中が違う開き方で現れる
  const domes = {}; for (const [k, g] of Object.entries(zones)) domes[k] = g.children.find((c) => c.userData.dome);
  let cur = '', since = 0;
  anim.push((t, w) => {
    const z = zoneOf(w.ball);
    if (z !== cur) { cur = z; since = t; for (const [k, g] of Object.entries(zones)) g.visible = k === z; }
    const k = ease((t - since) / 1.5), d = domes[z];
    if (!d) return;
    d.visible = !w.movers.some((m) => m.skin === 'nest' && m.going);   // 帰り道は入れ子の殻が主役
    const h = d.userData.home ||= d.position.clone();
    d.position.copy(h); d.scale.setScalar(1); d.rotation.set(0, 0, 0);
    if (z === 'town') d.scale.setScalar(mix(0.28, 1, k));                                  // 自分が縮んで、町が大きくなる
    else if (z === 'birch') { d.rotation.y = (1 - k) * 2.6; d.position.y = h.y - (1 - k) * 12; }   // 胴が回りながらせり上がる
    else if (z === 'garden') { d.position.y = h.y + (1 - k) * 16; d.rotation.y = -(1 - k) * 1.2; } // 上の半分が降りてくる
    else if (z === 'field') d.scale.set(mix(2, 1, k), mix(0.04, 1, k), mix(2, 1, k));           // ふたが持ち上がるように立ち上がる
    else if (z === 'room') d.scale.setScalar(mix(2.2, 1, k));                                     // 包みこむようにすぼまる
  });
  // ── 降る雪
  {
    const n = 420, P3 = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [r() * 26 - 13, r(), r() * 26 - 13]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P3, 3));
    const snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.13, map: once('flake', () => canvasTex(64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 30); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false }));
    snow.frustumCulled = false; base.add(snow);
    anim.push((t, w) => { const b = w.ball; snow.visible = b.y > 17.9; if (!snow.visible) return; seed.forEach(([x, p, z], i) => { const u = (p + t * 0.09) % 1; P3[i * 3] = b.x + x + Math.sin(t * 0.8 + i) * 0.35; P3[i * 3 + 1] = 26 - u * 9; P3[i * 3 + 2] = b.z + z; }); geo.attributes.position.needsUpdate = true; });
  }
}

const floorMat = (k) => once('floor-' + k, () => {
  const name = { main: 'tile', table: 'plank', leaf: 'spoon', lawn: 'moss', court: 'mosaic', parlor: 'dirt', tower: 'rug', station: 'snow' }[k] || 'plank';
  const m = P[name]();
  return phys({ map: m, bumpMap: m, bumpScale: 0.7, vertexColors: true, roughness: k === 'station' || k === 'lawn' || k === 'parlor' || k === 'tower' ? 0.85 : 0.4, clearcoat: k === 'main' || k === 'leaf' || k === 'court' ? 0.6 : 0.15 });
});

export default {
  ground: -2, dust: [0.04, 0.5, '#ffe8c0'],
  floor: { main: ['#ffffff', '#f0dcc0'], table: ['#ffffff', '#e8d0b0'], leaf: ['#ffffff', '#d8c8b8'], lawn: ['#ffffff', '#d8e8c0'], court: ['#d8e0ff', '#a8b8f0'], parlor: ['#ffffff', '#f0e0c0'], tower: ['#ffffff', '#f0d0c0'], station: ['#ffffff', '#e0e8ff'], straw: ['#f8d060', '#e8b840'] },
  trim: { color: '#f0c050', metalness: 1, roughness: 0.28 },
  skirt: () => 0.9,
  mat: (k) => floorMat(k),
  side: () => once('side', () => phys({ map: P.lacquer(), roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })),
  rails(list, kit) {
    // 高い見えない壁（落ちる筒の受け）は描かない
    const show = list.filter((q) => q.e[1] < 1.2), v = (a) => new THREE.Vector3(...a), M = new THREE.Matrix4(), g = new THREE.Group();
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), phys({ color: '#a81c18', roughness: 0.25, clearcoat: 1 }), show.length);
    const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), gold(), show.length), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
    show.forEach((q, i) => { M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(q.e[1]), v(q.w).multiplyScalar(q.e[2])).setPosition(v(q.c)); im.setMatrixAt(i, M); o.position.set(...q.c).addScaledVector(v(q.v), q.e[1]); o.quaternion.setFromUnitVectors(up, v(q.u)); o.scale.set(1, q.e[0] * 2, 1); o.updateMatrix(); cap.setMatrixAt(i, o.matrix); });
    im.castShadow = im.receiveShadow = cap.castShadow = true; g.add(im, cap); return g;
  },
  sheet(s, kit) {
    const straw = once('straw', () => phys({ map: P.dirt(), vertexColors: true, color: '#f0c850', roughness: 0.9 }));
    const g = sheetMesh(s, straw, once('strawside', () => phys({ color: '#8a5a18', roughness: 0.9, side: THREE.DoubleSide })), kit.anim, 0.3);
    // 麦の穂。玉のまわりは倒れる
    const r = rng(9), list = [];
    for (let k = 0; k < 900; k++) { const u = r() * 0.97 + 0.015, v = r() * 0.97 + 0.015; list.push({ x: 4 + u * 11.1, z: 38 + v * 12, h: 0.3 + r() * 0.25, a: r() * TAU }); }
    const stem = new THREE.InstancedMesh(tint(cone(0.035, 1, 4).translate(0, 0.5, 0), '#e8b840'), paint(), list.length), ear = new THREE.InstancedMesh(tint(new THREE.OctahedronGeometry(0.09, 0).scale(0.7, 1.8, 0.7), '#ffd860'), paint(), list.length);
    stem.receiveShadow = true; const Q = new THREE.Object3D();
    const set = (i, q, bend, sag) => { const y = 8 - sag; Q.position.set(q.x, y, q.z); Q.rotation.set(Math.cos(q.a) * bend, 0, Math.sin(q.a) * bend); Q.scale.set(1, q.h, 1); Q.updateMatrix(); stem.setMatrixAt(i, Q.matrix); Q.position.add(new THREE.Vector3(0, q.h, 0).applyEuler(Q.rotation)); Q.scale.set(1, 1, 1); Q.updateMatrix(); ear.setMatrixAt(i, Q.matrix); };
    list.forEach((q, i) => set(i, q, Math.sin(q.a) * 0.2, 0));
    const touched = new Set();
    kit.anim.push((t, w) => {
      const b = w.ball; let dirty = false;
      for (let i = 0; i < list.length; i++) { const q = list[i], d = Math.hypot(q.x - b.x, q.z - b.z); if (d < 1.4 && b.y < 9.2 && b.y > 7) { const k = 1 - d / 1.4; set(i, q, k * 1.3, k * 0.55); touched.add(i); dirty = true; } else if (touched.has(i)) { set(i, q, 0.2, 0); touched.delete(i); dirty = true; } }
      if (dirty) stem.instanceMatrix.needsUpdate = ear.instanceMatrix.needsUpdate = true;
    });
    const o = new THREE.Group(); o.add(g, stem, ear); return o;
  },
  float(f, kit) {
    const g = new THREE.Group(), x = f.x + f.w / 2, z = f.z + f.d / 2, n = 40, r = rng(Math.round(f.y0 * 7));
    const bits = fx(new THREE.InstancedMesh(tint(new THREE.OctahedronGeometry(0.5), '#ffffff'), glow(), n)), c = new THREE.Color(); bits.frustumCulled = false;
    const seed = Array.from({ length: n }, (_, i) => ({ a: r() * TAU, d: 0.3 + r() * 0.9, p: r(), s: 0.08 + r() * 0.1 }));
    seed.forEach((q, i) => bits.setColorAt(i, c.set(['#ffd860', '#ff8a60', '#ffffff'][i % 3]))); g.add(bits);
    kit.anim.push((t) => { seed.forEach((e, i) => { const q = (t * 0.3 + e.p) % 1, a = e.a + t * 1.4 + q * 3; O.position.set(x + Math.cos(a) * e.d * 1.2, mix(f.y0, f.y1 + 0.5, q), z + Math.sin(a) * e.d * 1.2); O.rotation.set(a, a, 0); O.scale.setScalar(e.s * Math.sin(q * Math.PI) * 1.4); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); }); bits.instanceMatrix.needsUpdate = true; });
    return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), t = to(), follow = (f) => kit.anim.push((tm, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); if (f) f(tm, w); });
    const wobble = () => kit.anim.push((tm, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); g.scale.set(1 + k, 1 - k, 1 + k); });
    if (m.skin === 'thimble') { prop.thimble(t, 0, 0, 0, 1.4); flush(t, g); wobble(); return g; }
    if (m.skin === 'peg') { t.gloss.push(tint(lathe(PROFILE.map(([a, b]) => [a * 0.3 + 0.001, b * 0.82]), 16), '#1e6a48'), tint(ball(0.14, 10, 8), '#ffe0c0', [0.09, 0.62, 0.09])); flush(t, g); wobble(); return g; }
    if (m.skin === 'samovar') { t.gloss.push(tint(lathe([[0.01, 0], [0.34, 0], [0.34, 0.08], [0.16, 0.18], [0.42, 0.34], [0.44, 0.68], [0.26, 0.8], [0.3, 0.86], [0.14, 0.94], [0.22, 1.06], [0.01, 1.1]], 20), '#e8a830'), tint(new THREE.TorusGeometry(0.16, 0.035, 6, 14), '#c88018', [0.46, 0.55, -0.3], [0, 0.6, 0]), tint(new THREE.TorusGeometry(0.16, 0.035, 6, 14), '#c88018', [-0.3, 0.55, 0.46], [0, 0.6, 0])); flush(t, g); wobble(); return g; }
    if (m.skin === 'mushroom') { prop.mushroom(t, 0, 0, 0, m.r * 3.4); flush(t, g); wobble(); return g; }
    if (m.skin === 'fountain') { t.gloss.push(tint(lathe([[0.01, 0], [0.55, 0], [0.62, 0.3], [0.5, 0.32], [0.14, 0.18], [0.12, 0.6], [0.28, 0.66], [0.01, 0.72]], 20), '#e8b848')); t.glow.push(tint(pole(0.44, 0.44, 0.03, 20), '#2a80c8', [0, 0.26, 0])); for (let k = 0; k < 8; k++) t.glow.push(tint(ball(0.045, 6, 4), '#a0e0ff', [Math.cos(k * 0.785) * 0.3, 0.72, Math.sin(k * 0.785) * 0.3])); flush(t, g); wobble(); return g; }
    if (m.skin === 'candle') { prop.candle(t, 0, 0, 0, 1.6); t.gloss.push(tint(pole(0.42, 0.48, 0.1, 18), '#e8b848', [0, 0.05, 0])); flush(t, g); wobble(); return g; }
    if (m.skin === 'troika') {
      t.gloss.push(tint(block(0.5, 0.3, 0.55), '#c0282a', [-0.1, 0.27, 0]), tint(block(0.14, 0.5, 0.55), '#c0282a', [-0.32, 0.52, 0]), tint(tube([[0.1, 0.05, 0.3], [0.35, 0.08, 0.3], [0.45, 0.28, 0.3]], 0.03), '#f0b830'), tint(tube([[0.1, 0.05, -0.3], [0.35, 0.08, -0.3], [0.45, 0.28, -0.3]], 0.03), '#f0b830'), tint(block(0.8, 0.05, 0.05), '#f0b830', [-0.1, 0.06, 0.3]), tint(block(0.8, 0.05, 0.05), '#f0b830', [-0.1, 0.06, -0.3]));
      for (const q of [-1, 0, 1]) { const x = 0.42, z = q * 0.2; t.paint.push(tint(ball(0.13, 8, 6), ['#f4f0e8', '#7a4420', '#2a2024'][q + 1], [x, 0.36, z], null, [1.4, 1, 0.8]), tint(ball(0.08, 8, 6), ['#f4f0e8', '#7a4420', '#2a2024'][q + 1], [x + 0.18, 0.55, z], null, [1.3, 1, 0.9])); for (const e of [-0.08, 0.1]) t.paint.push(tint(pole(0.022, 0.03, 0.26, 5), '#3a2414', [x + e, 0.14, z])); }
      t.gloss.push(tint(new THREE.TorusGeometry(0.22, 0.03, 6, 16, Math.PI), '#f0b830', [0.62, 0.55, 0], [0, Math.PI / 2, 0])); t.gloss.push(tint(ball(0.06, 8, 6), '#ffe070', [0.62, 0.72, 0]));
      flush(t, g); let last = 0; follow(() => { const v = m.px - last; last = m.px; if (Math.abs(v) > 0.002) g.rotation.y = v > 0 ? 0 : Math.PI; }); return g;
    }
    if (m.skin === 'hut') {
      const house = new THREE.Group(), legs = [-1, 1].map((q) => { const l = new THREE.Group(), lt = to(); lt.paint.push(tint(pole(0.07, 0.09, 0.62, 7), '#e8a028', [0, -0.3, 0])); for (const a of [-0.6, 0, 0.6]) lt.paint.push(tint(pole(0.03, 0.055, 0.32, 5), '#e8a028', [Math.sin(a) * 0.14, -0.62, Math.cos(a) * 0.14], [Math.PI / 2, a, 0, 'YXZ'].slice(0, 3))); flush(lt, l); l.position.set(q * 0.24, 0.68, 0); g.add(l); return l; });
      prop.izba(t, 0, 0, 0, 1, 0.3, '#4a5a28'); t.paint.push(tint(pole(0.08, 0.1, 0.5, 6), '#8a6a58', [-0.2, 1.75, -0.2])); flush(t, house); house.position.y = 0.6; house.scale.setScalar(0.92); g.add(house);
      follow((tm) => { legs.forEach((l, i) => { l.rotation.x = Math.sin(tm * 6 + i * Math.PI) * 0.45; l.position.y = 0.68 + Math.max(0, Math.sin(tm * 6 + i * Math.PI)) * 0.08; }); house.rotation.z = Math.sin(tm * 6) * 0.07; house.position.y = 0.6 + Math.abs(Math.cos(tm * 6)) * 0.07; }); return g;
    }
    if (m.skin === 'sunflower') {
      const d = new THREE.Group(); t.paint.push(tint(pole(m.r, m.r * 0.92, 0.22, 40), '#6a3c18', [0, -0.11, 0])); for (let k = 0; k < 120; k++) { const q = Math.sqrt(k / 120) * m.r * 0.92, a = k * 2.4; t.paint.push(tint(new THREE.OctahedronGeometry(0.07, 0), k & 1 ? '#8a5420' : '#4a2a10', [Math.cos(a) * q, 0.0, Math.sin(a) * q], null, [1, 0.35, 1])); }
      for (let k = 0; k < 24; k++) { const a = k * TAU / 24; t.paint.push(tint(ball(0.3, 8, 5), k & 1 ? '#ffc818' : '#f8a810', [Math.cos(a) * (m.r + 0.28), -0.14, Math.sin(a) * (m.r + 0.28)], [0, -a, 0], [1.5, 0.14, 0.6])); }
      flush(t, d); g.add(d); const s = to(); s.paint.push(tint(pole(0.24, 0.34, 3, 10), '#3f8030', [m.x, m.y - 1.7, m.z])); flush(s, kit.base); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { d.rotation.y = m.yaw; }); return g;
    }
    if (m.skin === 'windmill') {
      const arm = new THREE.Group(); t.paint.push(tint(block(m.len * 2, 0.3, 0.24), '#c0342a'), tint(pole(0.3, 0.34, 0.6, 12), '#8a5428')); for (const q of [-1, 1]) t.gloss.push(tint(ball(0.2, 10, 8), '#f0b830', [q * m.len, 0, 0])); flush(t, arm); g.add(arm); g.position.set(m.x, m.y + 0.3, m.z); kit.anim.push(() => { arm.rotation.y = m.yaw; }); return g;
    }
    if (m.skin === 'firebird') {
      // 打ち木は赤い尾の板。後ろに火の鳥がとまる
      const pad = to(); pad.gloss.push(tint(pole(m.r, m.r * 1.05, 0.12, 30), '#c0282a', [0, -0.05, 0]), tint(new THREE.TorusGeometry(m.r * 0.92, 0.05, 6, 36), '#f8c030', [0, 0.02, 0], [Math.PI / 2, 0, 0])); for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.22; pad.glow.push(tint(ball(0.1, 8, 5), ['#ff9020', '#ffd040', '#40c0e0'][k % 3], [Math.sin(a) * m.r * 0.55, 0.02, Math.cos(a) * m.r * 0.45], [0, a, 0], [0.9, 0.12, 2])); } flush(pad, g);
      const bird = new THREE.Group(), bt = to(); bt.glow.push(tint(ball(0.34, 14, 10), '#e85010', [0, 0, 0], null, [1, 0.9, 1.3]), tint(tube([[0, 0.1, 0.3], [0, 0.45, 0.42], [0, 0.72, 0.4]], 0.1), '#ff7a18'), tint(ball(0.16, 10, 8), '#ff9a20', [0, 0.8, 0.45]), tint(cone(0.06, 0.2, 6), '#ffe060', [0, 0.78, 0.66], [Math.PI / 2, 0, 0])); for (let k = -1; k <= 1; k++) bt.glow.push(tint(ball(0.05, 6, 4), '#40d8e8', [k * 0.14, 1.06 - Math.abs(k) * 0.05, 0.34]), tint(pole(0.01, 0.01, 0.26, 4), '#ffc040', [k * 0.08, 0.93, 0.38], [0, 0, -k * 0.5]));
      for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.2, L = 1.8 - Math.abs(k - 4) * 0.12, pts = [[0, 0, -0.3], [Math.sin(a) * L * 0.5, 0.35, -0.3 - Math.cos(a) * L * 0.5], [Math.sin(a) * L, 0.1, -0.3 - Math.cos(a) * L]]; bt.glow.push(tint(tube(pts, 0.045), k & 1 ? '#ff6a10' : '#ffb020'), tint(ball(0.13, 8, 6), '#ffd040', pts[2], null, [1, 0.5, 1.4]), tint(ball(0.06, 6, 4), '#20b0d0', [pts[2][0], pts[2][1] + 0.08, pts[2][2]])); }
      flush(bt, bird); const wings = [-1, 1].map((q) => { const w = new THREE.Group(), wt = to(); for (let k = 0; k < 6; k++) wt.glow.push(tint(ball(0.3, 8, 6), ['#ff7a18', '#ffa820', '#ffd848'][k % 3], [q * (0.25 + k * 0.16), 0.05 + k * 0.035, -k * 0.09], [0, q * k * 0.14, q * 0.2], [1.3, 0.13, 0.55 - k * 0.04])); flush(wt, w); w.position.set(q * 0.2, 0.1, 0); bird.add(w); return w; });
      bird.position.set(-1.5, 0.75, -0.6); g.add(bird); const h = halo('#ff8a20', 0.45, 4); h.position.set(-1.5, 1, -0.6); g.add(h);
      const perch = to(); perch.gloss.push(tint(pole(0.16, 0.26, 3.6, 10), '#e8b848', [m.x - 1.5, m.y - 1.45, m.z - 0.6]), tint(pole(0.2, 0.34, 3, 10), '#e8b848', [m.x, m.y - 1.65, m.z])); flush(perch, zones.garden || kit.base);
      g.position.set(m.x, m.y, m.z);
      kit.anim.push((tm, w) => { const a = w.t - (m.hit ?? -9), up = a > 0 && a < 1 ? Math.sin(a * Math.PI) : 0; wings.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * (0.25 + 0.3 * Math.sin(tm * 3) + up * 0.9); }); bird.position.y = 0.75 + Math.sin(tm * 2) * 0.08 + up * 1.4; bird.rotation.y = 0.55; g.visible = w.ball.x < 18 && w.ball.y > 6.5; }); return g;
    }
    if (m.skin === 'cup') {
      // 下半分の人形が舟になる。上の半分は後ろに浮いて待つ
      for (const [s, p] of [['w', [-1, 0]], ['n', [0, -1]]]) void s, p;
      t.gloss.push(tint(pole(1.0, 0.7, 0.5, 28), '#c0282a', [0, -0.37, 0]), tint(pole(1.01, 1.01, 0.09, 28), '#f0b830', [0, -0.15, 0]), tint(ball(0.72, 24, 8), '#17100e', [0, -0.6, 0], null, [1, 0.5, 1]));
      t.paint.push(tint(block(1.9, 0.12, 1.9), '#f0c888', [0, -0.07, 0]));
      for (let k = 0; k < 10; k++) t.gloss.push(tint(ball(0.1, 8, 5), k & 1 ? '#f8ecd0' : '#f0b830', [Math.cos(k * 0.628) * 0.92, -0.36, Math.sin(k * 0.628) * 0.92], [0, -k * 0.628, 0], [0.5, 1, 1]));
      flush(t, g);
      const walls = {}; for (const [side, x, z, w, d] of [['w', -0.98, 0, 0.1, 2], ['e', 0.98, 0, 0.1, 2], ['n', 0, -0.98, 2, 0.1], ['s', 0, 0.98, 2, 0.1]]) { const o = new THREE.Group(), wt = to(); wt.gloss.push(tint(block(w, 0.34, d), '#c0282a', [x, 0.17, z]), tint(block(w * 1.1 || 0.1, 0.07, d), '#f0b830', [x, 0.37, z])); flush(wt, o); g.add(o); walls[side] = o; }
      const lid = new THREE.Group(), geo = dollGeo(1.05, 2.7, 0.56, 1, 32, 14); lid.add(new THREE.Mesh(geo, lacq(1)), new THREE.Mesh(geo, wood())); g.add(lid);
      let k = 0;
      follow((tm, w) => { const open = !m.going && m.sides ? m.sides[m.s] : null; for (const [s, o] of Object.entries(walls)) o.visible = s !== open; const near = Math.hypot(w.ball.x - m.px, w.ball.z - m.pz) < 3.2; k += ((near ? 1 : 0) - k) * 0.05; lid.position.set(-1.2 * k, -1.3 + k * 1.4 + Math.sin(tm * 2) * 0.06, -1.2 * k); lid.rotation.set(-0.35 * k, 0, 0.35 * k); g.visible = w.ball.y > 6.5 && w.ball.y < 17; }); return g;
    }
    if (m.skin === 'mortar' || m.skin === 'nest') {
      const nest = m.skin === 'nest';
      t.paint.push(tint(lathe([[0.01, -1.0], [0.7, -1.0], [0.86, -0.7], [1.04, -0.02], [0.98, 0]], 22), nest ? '#c8862c' : '#7a4a24'), tint(block(1.9, 0.1, 1.9), nest ? '#f0d098' : '#a87040', [0, -0.06, 0]));
      for (const y of [-0.75, -0.2]) t.gloss.push(tint(new THREE.TorusGeometry(y < -0.5 ? 0.86 : 1.02, 0.05, 6, 30), nest ? '#c0282a' : '#2a1c14', [0, y, 0], [Math.PI / 2, 0, 0]));
      flush(t, g);
      const walls = {}; for (const [side, x, z, w, d] of [['w', -0.98, 0, 0.1, 2], ['e', 0.98, 0, 0.1, 2], ['n', 0, -0.98, 2, 0.1], ['s', 0, 0.98, 2, 0.1]]) { const o = new THREE.Group(), wt = to(); wt.paint.push(tint(block(w, 0.34, d), nest ? '#c0282a' : '#8a5a30', [x, 0.17, z])); wt.gloss.push(tint(block(w * 1.1, 0.06, d * 1.0), '#f0b830', [x, 0.37, z])); flush(wt, o); g.add(o); walls[side] = o; }
      if (!nest) { const p = new THREE.Group(), pt = to(); pt.paint.push(tint(pole(0.08, 0.08, 2.4, 8), '#c89050', [0, 0.6, 0]), tint(ball(0.2, 8, 6), '#8a5a30', [0, -0.6, 0], null, [1, 1.6, 1])); flush(pt, p); p.position.set(-1.2, 0.2, -1.2); g.add(p); kit.anim.push((tm) => { p.rotation.z = m.going ? Math.sin(tm * 7) * 0.4 : 0.15; }); }
      follow((tm, w) => { const open = !m.going && m.sides ? m.sides[m.s] : null; for (const [s, o] of Object.entries(walls)) o.visible = s !== open; g.visible = nest ? (w.ball.x > 22 && w.ball.y < 8) || m.going || m.s === 1 : w.ball.y < 17 && w.ball.y > 6.5; }); return g;
    }
    return null;
  },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, t = to();
    t.gloss.push(tint(pole(1.15, 1.15, 0.05, 36), '#c0282a', [x, G.h + 0.02, z]), tint(pole(0.8, 0.8, 0.06, 36), '#f8ecd0', [x, G.h + 0.03, z]));
    for (let k = 0; k < 8; k++) t.gloss.push(tint(ball(0.22, 8, 5), k & 1 ? '#1e6a48' : '#c0282a', [x + Math.cos(k * 0.785) * 0.45, G.h + 0.07, z + Math.sin(k * 0.785) * 0.45], [0, -k * 0.785, 0], [1.4, 0.1, 0.6]));
    t.gloss.push(tint(ball(0.17, 10, 8), '#f8c030', [x, G.h + 0.07, z], null, [1, 0.3, 1]));
    flush(t, g);
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.045, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.5, 0.7) }))); ring.position.set(x, G.h + 0.14, z); g.add(ring);
    const h = halo('#ffd890', 0.45, 3.2); h.position.set(x, G.h + 0.4, z); g.add(h);
    kit.anim.push((tm, w) => { ring.scale.setScalar(1 + 0.05 * Math.sin(tm * 2.6)); g.visible = w.ball.y > 16.6; }); return g;
  },
  check(c, i, kit) {
    // 通ると起きる小さな人形。上の半分がぱかっと開いて灯る
    const g = new THREE.Group(), d = doll(i % 5, 0.24, 0.74, { seg: 20 }), y = c.h;
    d.position.set(c.x + 0.28, y, c.z + 0.28); g.add(d);
    const h = halo('#ffd060', 0.7, 1); h.position.set(c.x + 0.28, y + 0.55, c.z + 0.28); g.add(h);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.07; d.userData.open(k, 0.34, 0.7); h.scale.setScalar(0.001 + k); d.rotation.y = Math.sin(t * 1.5 + i) * 0.12 * (1 - k); });
    return g;
  },
  sky(g, W, H, r, glowAt) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#1c2050'], [0.35, '#3a3a72'], [0.55, '#8a5670'], [0.7, '#4a3a60'], [1, '#141028']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 500; k++) { g.fillStyle = 'rgba(255,255,255,.8)'; dot(g, r() * W, r() * H, r() * 2.4); }
  },
  mood: (() => {
    const M = {
      market: ['#4a4a7a', '#ffc890', 2.4, 0.7, 0.42], town: ['#c89890', '#ffd8a0', 2.7, 0.65, 0.3], birch: ['#90a880', '#fff0c8', 2.8, 0.7, 0.28], garden: ['#1a1c50', '#a8b8ff', 1.9, 0.55, 0.55],
      field: ['#c8e0f8', '#fff4d0', 3.2, 0.85, 0.18], room: ['#4a1c10', '#ffb060', 1.9, 0.5, 0.55], morning: ['#e8d0d8', '#ffd8c0', 2.9, 0.85, 0.26],
    };
    const c = new THREE.Color();
    return (t, w, { sun, haze, bloom, scene, ball: b, dt }) => {
      const [hz, sc, pw, env, bl] = M[zoneOf(b.position)], k = Math.min(1, (dt || 0.016) * 2.5);
      haze.color.lerp(c.set(hz), k); sun.color.lerp(c.set(sc), k); sun.intensity = mix(sun.intensity, pw, k);
      if (scene) scene.environmentIntensity = mix(scene.environmentIntensity ?? env, env, k); if (bloom) bloom.strength = mix(bloom.strength, bl, k);
    };
  })(),
  react(e, { burst, world }) {
    const b = world.ball, p = { x: b.x, y: b.y, z: b.z };
    if (e.type === 'float' || e.type === 'ride') { burst(p, 40, 2.6, ['#ffd860', '#ff6a50', '#ffffff', '#60c090'], 0.9); }
    if (e.type === 'strike') burst(p, 60, 3.4, ['#ffb020', '#ff6a10', '#ffe060'], 1.1);
  },
  build(kit) { buildZones(kit); },
};
