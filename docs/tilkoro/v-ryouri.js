// 小さな料理店の見た目。朝の市場から、台所を下って、夕暮れの食堂まで
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -2, FACE = Math.PI / 4;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const POT = [22.5, 35.2], DINING = [36, 44.2];
const clock = { value: 0 };

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paint = (g, c, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3), col = new THREE.Color();
  for (let i = 0; i < A.count; i++) col.set(f ? f(A.getX(i), A.getY(i), A.getZ(i)) : c).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.count * 2), 2));
  return q;
};
const V3 = (p) => new THREE.Vector3(...p);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 12, open = false) => new THREE.CylinderGeometry(r0, r1, h, k, 1, open);
const torus = (r, t, a = 5, b = 24, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const lathe = (pts, k = 32) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), k);
const tube = (pts, r, seg = 24, k = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3), closed), seg, r, k, closed);
const made = {};
const once = (k, f) => (made[k] ||= f());
const joined = (list, m, cast = true) => { const o = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m); o.castShadow = cast; o.receiveShadow = true; return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = o.receiveShadow = true; return o;
};

// ───── 絵
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size)), srgb));
const speck = (g, s, r, n, a, b, len = 2, w = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? a : b; g.fillRect(r() * s, r() * s, 1 + r() * len, 1 + r() * w); } };
const P = {
  straw: () => pic('straw', 512, (g, s, r) => {
    g.fillStyle = '#b8823e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(32,55%,${44 + r() * 12}%)`; g.fillRect(0, i * s / 4, s, s / 4 - 5); g.fillStyle = '#4a2c10'; g.fillRect(0, i * s / 4 + s / 4 - 5, s, 5); for (const x of [18, s - 30]) { g.fillStyle = '#3b2510'; g.beginPath(); g.arc(x, i * s / 4 + 30, 5, 0, TAU); g.arc(x, i * s / 4 + s / 4 - 34, 5, 0, TAU); g.fill(); } }
    for (let k = 0; k < 1100; k++) { g.strokeStyle = `rgba(${r() < 0.7 ? '255,220,120' : '150,100,30'},${0.35 + r() * 0.55})`; g.lineWidth = 1.2 + r() * 2; const x = r() * s, y = r() * s, a = r() * TAU; if (r() < 0.6 && Math.hypot(x - s / 2, y - s / 2) < s * 0.28) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); g.stroke(); }
  }),
  board: () => pic('board', 1024, (g, s, r) => {
    g.fillStyle = '#e2b473'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) { g.strokeStyle = `rgba(${r() < 0.6 ? '150,90,35' : '255,230,180'},${0.12 + r() * 0.3})`; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + (r() - 0.5) * 30, s * 0.7, y + (r() - 0.5) * 30, s, y); g.stroke(); }
    for (let k = 0; k < 90; k++) { const x = r() * s, y = r() * s, a = -0.5 + r() * 0.35, l = 30 + r() * 150; g.strokeStyle = 'rgba(105,55,20,.5)'; g.lineWidth = 1.5 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); g.strokeStyle = 'rgba(255,240,205,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + Math.cos(a) * l, y + 3 + Math.sin(a) * l); g.stroke(); }
    for (let k = 0; k < 26; k++) { g.fillStyle = `hsl(${r() < 0.5 ? 100 : 22},70%,55%)`; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 8, 3 + r() * 4, r() * 3, 0, TAU); g.fill(); }
  }),
  dough: () => pic('dough', 512, (g, s, r) => {
    g.fillStyle = '#f6dc93'; g.fillRect(0, 0, s, s); speck(g, s, r, 1800, 'rgba(255,250,225,.75)', 'rgba(205,160,70,.3)', 4, 3);
    for (let y = 0; y < s; y += 64) { g.fillStyle = 'rgba(190,140,50,.4)'; g.fillRect(0, y, s, 7); g.fillStyle = 'rgba(255,248,210,.8)'; g.fillRect(0, y + 8, s, 6); }
    for (const x of [6, s - 16]) for (let y = 0; y < s; y += 22) { g.fillStyle = '#d9b45c'; g.beginPath(); g.arc(x + 5, y, 8, 0, TAU); g.fill(); }
  }),
  tile: () => pic('tile', 1024, (g, s, r) => {
    const n = 8, q = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) & 1 ? `hsl(196,42%,${70 + r() * 8}%)` : `hsl(45,30%,${90 + r() * 5}%)`; g.fillRect(i * q, j * q, q, q); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(i * q + 8, j * q + 8, q * 0.5, 7); if (!((i + j) & 1) && r() < 0.35) { g.strokeStyle = '#2d6fa8'; g.lineWidth = 6; g.beginPath(); g.arc(i * q + q / 2, j * q + q / 2, q * 0.22, 0, TAU); g.stroke(); } }
    g.strokeStyle = '#8f9a9c'; g.lineWidth = 7; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, s); g.moveTo(0, i * q); g.lineTo(s, i * q); g.stroke(); }
  }),
  water: () => pic('water', 512, (g, s, r) => {
    g.fillStyle = '#4fb6d8'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 170; k++) { const x = r() * s, y = r() * s; g.strokeStyle = `rgba(${r() < 0.6 ? '235,255,255' : '16,104,150'},${0.25 + r() * 0.45})`; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y + 20, x, y + 36 + r() * 30); g.stroke(); }
    for (let k = 0; k < 40; k++) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 9, 0, TAU); g.stroke(); }
  }),
  iron: () => pic('iron', 1024, (g, s, r) => {
    g.fillStyle = '#4b4446'; g.fillRect(0, 0, s, s); speck(g, s, r, 5000, 'rgba(255,255,255,.09)', 'rgba(0,0,0,.25)', 4, 4);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + 0.5) * s / 4, y = (j + 0.5) * s / 4; g.strokeStyle = '#1c181a'; g.lineWidth = 18; g.beginPath(); g.arc(x, y, s * 0.085, 0, TAU); g.stroke(); g.strokeStyle = '#8a7f7c'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 3, s * 0.085, 0, TAU); g.stroke(); const q = g.createRadialGradient(x, y, 0, x, y, s * 0.06); q.addColorStop(0, 'rgba(255,150,40,.95)'); q.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s * 0.06, 0, TAU); g.fill(); }
  }),
  copper: () => pic('copper', 512, (g, s, r) => {
    g.fillStyle = '#e08a52'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 420; k++) { const x = r() * s, y = r() * s, q = 8 + r() * 18; const c = g.createRadialGradient(x - q * 0.3, y - q * 0.3, 0, x, y, q); c.addColorStop(0, 'rgba(255,225,185,.65)'); c.addColorStop(0.7, 'rgba(190,100,50,.15)'); c.addColorStop(1, 'rgba(110,45,20,.3)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }
  }),
  china: () => pic('china', 512, (g, s, r) => {
    g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, s, s);
    const flower = (x, y, q, c) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.fillStyle = '#4c8a4a'; for (const a of [0.7, 3.6]) { g.beginPath(); g.ellipse(x + dx + Math.cos(a) * q * 1.5, y + dy + Math.sin(a) * q * 1.5, q * 0.8, q * 0.32, a, 0, TAU); g.fill(); } g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; g.beginPath(); g.arc(x + dx + Math.cos(a) * q * 0.65, y + dy + Math.sin(a) * q * 0.65, q * 0.52, 0, TAU); g.fill(); } g.fillStyle = '#e8b848'; g.beginPath(); g.arc(x + dx, y + dy, q * 0.4, 0, TAU); g.fill(); } };
    flower(90, 100, 34, '#2766a8'); flower(350, 340, 40, '#2766a8'); flower(380, 90, 22, '#5a94cc'); flower(120, 390, 20, '#5a94cc');
    for (let k = 0; k < 90; k++) { g.fillStyle = '#d8a840'; g.beginPath(); g.arc(r() * s, r() * s, 3, 0, TAU); g.fill(); }
  }),
  cloth: () => pic('cloth', 512, (g, s, r) => {
    g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 128) { const q = g.createLinearGradient(x, 0, x + 128, 0); q.addColorStop(0, 'rgba(150,140,190,.3)'); q.addColorStop(0.45, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(150,140,190,.3)'); g.fillStyle = q; g.fillRect(x, 0, 128, s); }
    speck(g, s, r, 2200, 'rgba(255,255,255,.8)', 'rgba(150,130,110,.14)', 5, 1);
    for (const x of [22, s - 34]) { g.fillStyle = '#c23b3b'; g.fillRect(x, 0, 12, s); g.fillStyle = '#e2b04a'; g.fillRect(x + (x < 100 ? 18 : -10), 0, 4, s); }
  }),
  floor: () => pic('kfloor', 1024, (g, s, r) => {
    const n = 8, q = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = `hsl(${20 + r() * 8},${28 + r() * 8}%,${32 + r() * 7 + ((i + j) & 1 ? 6 : 0)}%)`; g.fillRect(i * q, j * q, q, q); }
    speck(g, s, r, 5000, 'rgba(255,230,200,.13)', 'rgba(40,15,0,.18)', 5, 5);
    g.strokeStyle = '#4a2b1a'; g.lineWidth = 6; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, s); g.moveTo(0, i * q); g.lineTo(s, i * q); g.stroke(); }
  }),
};

// ───── 材質
const mat = (k, f) => once('mat-' + k, f);
const solid = () => mat('solid', () => phys({ vertexColors: true, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3, side: THREE.DoubleSide }));
const glossy = () => mat('glossy', () => phys({ vertexColors: true, roughness: 0.12, clearcoat: 1 }));
const metal = () => mat('metal', () => phys({ vertexColors: true, metalness: 0.85, roughness: 0.22, side: THREE.DoubleSide }));
const copperM = () => mat('copper', () => phys({ map: P.copper(), metalness: 0.82, roughness: 0.26, vertexColors: true, side: THREE.DoubleSide }));
const glow = (k, color, v) => mat('glow-' + k, () => new THREE.MeshStandardMaterial({ color: '#2a1608', emissive: lin(color), emissiveIntensity: v }));
const floorOf = {
  straw: () => phys({ map: P.straw(), roughness: 0.8, vertexColors: true }),
  board: () => phys({ map: P.board(), roughness: 0.55, clearcoat: 0.2, vertexColors: true }),
  dough: () => phys({ map: P.dough(), roughness: 0.62, sheen: 0.6, vertexColors: true }),
  tile: () => phys({ map: P.tile(), roughness: 0.14, clearcoat: 1, vertexColors: true }),
  stream: () => phys({ map: P.water(), roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.9, vertexColors: true }),
  iron: () => phys({ map: P.iron(), roughness: 0.4, metalness: 0.5, emissive: lin('#ff6a1a'), emissiveMap: once('glowmap', () => canvasTex(512, (g, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + 0.5) * s / 4, y = (j + 0.5) * s / 4, q = g.createRadialGradient(x, y, 0, x, y, s * 0.06); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s * 0.06, 0, TAU); g.fill(); } })), emissiveIntensity: 1.1, vertexColors: true }),
  copper: () => phys({ map: P.copper(), metalness: 0.75, roughness: 0.3, vertexColors: true }),
  china: () => phys({ map: P.china(), roughness: 0.1, clearcoat: 1, vertexColors: true }),
  cloth: () => phys({ map: P.cloth(), roughness: 0.75, sheen: 0.7, sheenColor: lin('#fff2e0'), vertexColors: true }),
};
const KIND = { straw: 'straw', board: 'board', floor: 'board', dough: 'dough', ice: 'tile', stream: 'stream', chute: 'stream', wall: 'iron', rim: 'copper', lid: 'copper', table: 'china', plate: 'china', last: 'china', tablecloth: 'cloth', cloth: 'cloth' };
const SIDE = { straw: '#8a5424', board: '#a9713a', dough: '#dcb866', tile: '#5b8fa6', stream: '#2b86b0', iron: '#2b2427', copper: '#c46e3a', china: '#e8e2d6', cloth: '#e9e0d0' };

// ───── 生き物と食べ物
// コックや客。0 見上げる 1 両手を上げる 2 指さす 3 かがむ。向きは +z が正面
const person = (pose, coat, hat = true, skin = '#f0c19a') => once(`p-${pose}-${coat}-${hat}`, () => {
  const l = [], add = (g, c) => l.push(paint(g, c));
  for (const s of [-1, 1]) { add(put(pole(0.11, 0.09, 0.55, 6), [s * 0.14, 0.28, 0]), '#3b3f58'); add(put(ball(0.12, 6, 4), [s * 0.14, 0.04, 0.07], null, [1, 0.6, 1.4]), '#241c1c'); }
  add(put(lathe([[0, 0], [0.3, 0.02], [0.27, 0.35], [0.22, 0.62], [0, 0.72]], 9), [0, 0.52, 0]), coat);
  if (hat) for (let k = 0; k < 3; k++) add(put(ball(0.025, 6, 4), [0, 0.7 + k * 0.17, 0.27 - k * 0.02]), '#c23b3b');
  const up = [[0.35, 0.35], [2.7, 2.7], [1.9, 0.2], [0.9, 0.9]][pose];
  [-1, 1].forEach((s, i) => {
    const a = up[i], x = s * 0.27, y = 1.08, len = 0.46, ex = x + s * Math.sin(a) * len, ey = y - Math.cos(a) * len;
    add(tube([[x - s * 0.04, y, 0], [(x + ex) / 2 + s * 0.05, (y + ey) / 2, 0.03], [ex, ey, 0.1]], 0.075, 4, 5), coat); add(put(ball(0.09, 6, 5), [ex, ey, 0.1]), skin);
  });
  const hy = 1.45, tilt = pose === 3 ? 0.1 : -0.55, head = [];
  head.push(paint(ball(0.24, 9, 6), skin));
  for (const s of [-1, 1]) head.push(paint(put(ball(0.03, 6, 4), [s * 0.085, 0.03, 0.22]), '#241c1c'));
  head.push(paint(put(ball(0.045, 6, 4), [0, -0.04, 0.235]), '#e8a07c'), paint(put(torus(0.07, 0.014, 3, 8, Math.PI), [0, -0.09, 0.215], [0, 0, Math.PI]), '#8a3b30'));
  if (hat) { head.push(paint(put(pole(0.19, 0.18, 0.22, 10), [0, 0.27, -0.02]), '#ffffff'), paint(put(ball(0.24, 9, 6), [0, 0.45, -0.02], null, [1.05, 0.72, 1.05]), '#ffffff')); } else head.push(paint(put(ball(0.255, 12, 8), [0, 0.05, -0.04]), '#5a3420'));
  for (const g of head) { g.rotateX(tilt); g.translate(0, hy, 0); l.push(g); }
  return mergeGeometries(l);
});
const folk = (list) => { const g = new THREE.Group(); for (const q of list) { const o = new THREE.Mesh(person(q.pose, q.coat || '#fdfbf5', q.hat !== false), solid()); o.position.set(...q.p); o.rotation.y = q.a ?? FACE; o.scale.setScalar(q.s || 1); o.castShadow = false; g.add(o); } return g; };

let narrow = false; // 縦長の画面
const tint = {}; // 時刻で色を変える壁・床・朝の光
const veg = {
  tomato: () => once('tomato', () => mergeGeometries([paint(put(ball(0.4, 8, 6), [0, 0, 0], null, [1, 0.85, 1]), '#e23b24'), ...[0, 1, 2, 3, 4].map((k) => paint(put(new THREE.ConeGeometry(0.06, 0.3, 4), [Math.cos(k * 1.257) * 0.12, 0.33, Math.sin(k * 1.257) * 0.12], [Math.sin(k * 1.257) * 1.4, 0, -Math.cos(k * 1.257) * 1.4]), '#3f8a2c')), paint(put(pole(0.025, 0.035, 0.18, 6), [0, 0.4, 0]), '#3f8a2c')])),
  onion: () => once('onion', () => mergeGeometries([paint(lathe([[0, -0.34], [0.2, -0.32], [0.4, -0.08], [0.36, 0.18], [0.14, 0.34], [0.04, 0.5], [0, 0.52]], 10), '#f0b040', (x, y, z) => (Math.abs(Math.sin(Math.atan2(z, x) * 9)) < 0.25 ? '#c88420' : '#f4bc4a'))])),
  carrot: () => once('carrot', () => mergeGeometries([paint(put(new THREE.ConeGeometry(0.2, 1.1, 10), [0, 0, 0], [0, 0, Math.PI / 2]), '#f2801f'), ...[0, 1, 2].map((k) => paint(put(new THREE.ConeGeometry(0.07, 0.45, 5), [0.72, (k - 1) * 0.1, 0], [0, 0, -Math.PI / 2 + (k - 1) * 0.35]), '#4c9a30'))])),
  cabbage: () => once('cabbage', () => mergeGeometries([paint(ball(0.45, 8, 6), '#b6d870'), ...[0, 1, 2, 3, 4].map((k) => paint(put(new THREE.SphereGeometry(0.52, 7, 5, 0, 2, 0.7, 1.8), [0, -0.02, 0], [0, k * 1.26, 0]), k % 2 ? '#7fb04a' : '#97c458'))])),
  eggplant: () => once('eggplant', () => mergeGeometries([paint(lathe([[0, -0.4], [0.22, -0.32], [0.26, -0.1], [0.14, 0.28], [0, 0.36]], 9), '#5b2a7a'), paint(put(new THREE.ConeGeometry(0.17, 0.18, 6), [0, 0.34, 0]), '#3f7a2c')])),
};
// 輪切り。皮と身と種が見える
const slice = (r, skin, flesh, seed, h = 0.16) => { const l = [paint(put(pole(r, r, h, 12), [0, h / 2, 0]), skin), paint(put(pole(r * 0.86, r * 0.86, 0.02, 12), [0, h + 0.005, 0]), flesh)]; for (let k = 0; k < 7; k++) l.push(paint(put(ball(r * 0.07, 6, 4), [Math.cos(k * 0.9) * r * 0.42, h + 0.02, Math.sin(k * 0.9) * r * 0.42], null, [1, 0.5, 1.6]), seed)); return mergeGeometries(l); };

// 湯気。丸い薄い板をゆっくり昇らせる
const puffMat = () => mat('puff', () => new THREE.SpriteMaterial({ map: canvasTex(128, (g, s) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,250,240,.75)'); q.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }), transparent: true, depthWrite: false, opacity: 0.4 }));
const steam = (anim, x, y, z, spread, rise, n, size) => {
  const g = new THREE.Group(), r = rng(Math.floor(x * 7 + z * 13));
  const list = Array.from({ length: n }, () => { const o = fx(new THREE.Sprite(puffMat())); g.add(o); return { o, a: r() * TAU, q: Math.sqrt(r()) * spread, p: r(), v: 0.07 + r() * 0.08 }; });
  anim.push((t) => { for (const s of list) { const k = (s.p + t * s.v) % 1; s.o.position.set(x + Math.cos(s.a) * s.q + Math.sin(t * 0.7 + s.a) * 0.3, y + k * rise, z + Math.sin(s.a) * s.q); s.o.scale.setScalar(size * (0.4 + k) * Math.sin(Math.PI * Math.min(0.99, k * 0.9 + 0.05))); } });
  return g;
};
const flames = (anim, list) => {
  const o = fx(new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 0.6, 8).translate(0, 0.3, 0), mat('flame', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.1, 0.25) })), list.length));
  o.frustumCulled = false;
  anim.push((t) => { list.forEach((q, i) => o.setMatrixAt(i, place(q, [Math.sin(t * 5 + i) * 0.18, 0, Math.cos(t * 4 + i * 2) * 0.18], [1, 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + i * 1.7)), 1]))); o.instanceMatrix.needsUpdate = true; });
  return o;
};

// コートと帽子の客。正面は +z
const guest = (coat, hat, scarf, hair) => once(`g-${coat}-${hat}`, () => {
  const l = [], add = (g, c) => l.push(paint(g, c));
  for (const s of [-1, 1]) {
    add(put(pole(0.09, 0.08, 0.5, 7), [s * 0.12, 0.25, 0]), '#2e2c3c'); add(put(ball(0.11, 7, 5), [s * 0.12, 0.04, 0.06], null, [1, 0.6, 1.4]), '#3a2418');
    add(tube([[s * 0.24, 1.22, 0], [s * 0.38, 0.95, 0.03], [s * 0.4, 0.66, 0.08]], 0.085, 6, 6), coat); add(put(ball(0.085, 7, 5), [s * 0.4, 0.62, 0.09]), '#f0c19a');
  }
  add(lathe([[0, 0.4], [0.42, 0.42], [0.31, 0.85], [0.28, 1.2], [0, 1.38]], 12), coat);
  for (let k = 0; k < 3; k++) add(put(ball(0.035, 6, 4), [0, 0.6 + k * 0.22, 0.36 - k * 0.035]), '#f0c868');
  add(put(torus(0.16, 0.07, 6, 12), [0, 1.3, 0], [Math.PI / 2, 0, 0]), scarf); add(put(block(0.13, 0.42, 0.06), [0.1, 1.1, 0.27], [-0.1, 0, 0.1]), scarf);
  add(put(ball(0.23, 10, 8), [0, 1.58, 0]), '#f0c19a'); add(put(ball(0.245, 10, 7), [0, 1.64, -0.05]), hair);
  for (const s of [-1, 1]) add(put(ball(0.028, 6, 4), [s * 0.08, 1.58, 0.215]), '#241c1c');
  add(put(torus(0.065, 0.013, 4, 8, Math.PI), [0, 1.51, 0.21], [0, 0, Math.PI]), '#8a3b30');
  if (hat) { add(put(pole(0.36, 0.36, 0.04, 16), [0, 1.76, 0]), hat); add(put(pole(0.19, 0.24, 0.24, 14), [0, 1.88, 0]), hat); }
  return mergeGeometries(l);
});

// ───── 場所ごとの作り
// 床から天板まで届く戸棚。こちら向きの2面に扉と取っ手
const cabinet = (l, x, z, top, w, d, c, door) => {
  const h = top - GROUND, y = GROUND + h / 2;
  l.push(paint(put(block(w, h - 0.3, d), [x, y - 0.15, z]), c), paint(put(block(w + 0.3, 0.3, d + 0.3), [x, top - 0.15, z]), '#e8c48a'), paint(put(block(w + 0.1, 0.35, d + 0.1), [x, GROUND + 0.17, z]), '#4a2c18'));
  const rows = Math.max(1, Math.round((h - 1) / 2.8)), rh = (h - 0.9) / rows;
  for (let j = 0; j < rows; j++) for (const [a, len, off] of [[0, w, d / 2], [Math.PI / 2, d, w / 2]]) {
    const cols = len > 2.6 ? 2 : 1, cw = len / cols;
    for (let i = 0; i < cols; i++) {
      const u = -len / 2 + (i + 0.5) * cw, yy = GROUND + 0.45 + (j + 0.5) * rh, at = (q, v, dy, out) => put(q, [x + Math.cos(a) * v + Math.sin(a) * (off + out), dy, z - Math.sin(a) * v + Math.cos(a) * (off + out)], [0, a, 0]);
      l.push(paint(at(block(cw - 0.35, rh - 0.3, 0.08), u, yy, 0.02), door), paint(at(block(cw - 0.75, rh - 0.75, 0.05), u, yy, 0.07), c), paint(at(ball(0.11, 6, 4), u + (i ? -1 : 1) * (cw / 2 - 0.42), yy, 0.12), '#f0c868'));
    }
  }
};
const rug = (g, x, z, w, d, a, b, round) => {
  const t = canvasTex(256, (c, s) => { c.fillStyle = a; c.fillRect(0, 0, s, s); c.fillStyle = b; for (let i = 0; i < 8; i += 2) { c.fillRect(i * 32 + 8, 0, 16, s); c.globalAlpha = 0.55; c.fillRect(0, i * 32 + 8, s, 16); c.globalAlpha = 1; } c.strokeStyle = '#f4e4b8'; c.lineWidth = 10; if (round) { c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 8, 0, TAU); c.stroke(); } else c.strokeRect(6, 6, s - 12, s - 12); });
  const geo = round ? new THREE.CircleGeometry(w / 2, 40) : new THREE.PlaneGeometry(w, d);
  const o = new THREE.Mesh(geo.rotateX(-Math.PI / 2), phys({ map: t, roughness: 0.9 })); o.position.set(x, GROUND + 0.02, z); o.receiveShadow = true; g.add(o);
};
function market(g, kit) { // 朝市の木箱
  const wood = [], r = rng(3);
  // 箱を積んだ台。下の箱ほど横にずれる
  const crate = (x, y, z, w, h, d, c) => { wood.push(paint(put(block(w - 0.2, h - 0.15, d - 0.2), [x, y, z]), '#5c3a1c')); for (let k = 0; k < 3; k++) { const yy = y - h / 2 + 0.2 + k * (h - 0.4) / 2; for (const s of [-1, 1]) { wood.push(paint(put(block(w, h / 4.4, 0.08), [x, yy, z + s * d / 2]), c)); wood.push(paint(put(block(0.08, h / 4.4, d), [x + s * w / 2, yy, z]), c)); } } for (const s of [-1, 1]) for (const t of [-1, 1]) wood.push(paint(put(block(0.18, h, 0.18), [x + s * w / 2, y, z + t * d / 2]), '#8a5424')); };
  let y = 11.65; for (const [dx, dz] of [[0, 0], [0.5, -0.4], [-0.4, 0.3], [0.3, 0.5], [-0.3, -0.3], [0.4, 0.2], [0, 0]]) { crate(2 + dx, y - 1, 2 + dz, 3.9, 2, 3.9, y % 4 < 2 ? '#c8904c' : '#b47a3a'); y -= 2; }
  g.add(joined(wood.splice(0), solid(), false));
  const pile = (kind, x, y0, z, n, s = 1) => { const list = []; for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.9; list.push({ p: [x + Math.cos(a) * q, y0 + 0.3 * s + (i > n * 0.6 ? 0.45 * s : 0), z + Math.sin(a) * q], r: [r() * 0.5 - 0.25, r() * TAU, r() * 0.5 - 0.25], s: s * (0.85 + r() * 0.3) }); } const o = many(veg[kind](), solid(), list); o.castShadow = false; g.add(o); };
  // まわりの木箱と野菜の山
  const side = [];
  for (const [x, y0, z, kind, n] of [[-1.7, 11, 2.5, 'tomato', 14], [2, 10.4, -1.8, 'cabbage', 8], [-1.6, 9.6, -1.4, 'eggplant', 12], [-1.8, 8, 6, 'onion', 12], [6, 8.2, -1.6, 'carrot', 10], [2.4, 6.6, 6.2, 'tomato', 12], [9.6, 6, -1.4, 'cabbage', 7]]) {
    for (const s of [-1, 1]) { side.push(paint(put(block(2.4, 0.5, 0.1), [x, y0 - 0.25, z + s * 1.2]), '#c08646')); side.push(paint(put(block(0.1, 0.5, 2.4), [x + s * 1.2, y0 - 0.25, z]), '#c08646')); }
    for (let yy = y0 - 0.55, k = 0; yy > GROUND + 0.5; yy -= 1.9, k++) crate(x + (k % 3 - 1) * 0.22, yy - 0.95, z + (k % 2) * 0.22, 2.4, 1.9, 2.4, k % 2 ? '#b47a3a' : '#c8904c');
    pile(kind, x, y0 - 0.45, z, n, 0.95);
  }
  g.add(joined(side, solid()), joined(wood.splice(0), solid(), false));
  // 天幕。朝市の屋台
  const tent = [];
  for (let k = 0; k < 8; k++) { const x = -2.6 + k * 0.75; tent.push(paint(put(block(0.74, 0.08, 2.2), [x, 15.1, -1.9], [0.42, 0, 0]), k % 2 ? '#fdf6e4' : '#d94a34')); tent.push(paint(put(new THREE.CircleGeometry(0.37, 10, Math.PI, Math.PI), [x, 14.65, -0.9]), k % 2 ? '#fdf6e4' : '#d94a34')); }
  for (const x of [-2.9, 3.4]) tent.push(paint(put(pole(0.07, 0.07, 5.4, 8), [x, 12.6, -2.4]), '#7a4a1c'));
  g.add(joined(tent, solid()));
  rug(g, 1, 3, 13, 13, '#4f7a3a', '#6d9a4a', true);
}
function chopping(g, kit) { // まな板の丘
  const l = [], metalL = [];
  l.push(paint(put(block(9.6, 0.9, 4.6), [8.1, 9.2, 2.2]), '#c99256'), paint(put(block(2.2, 0.9, 5), [11.7, 8.8, 4.4]), '#b98248'), paint(put(torus(0.55, 0.22, 5, 12), [3.2, 9.3, 4.8], [Math.PI / 2, 0, 0]), '#c99256'));
  cabinet(l, 6, 2.2, 8.75, 4.2, 3.6, '#3f7a6a', '#5a9a88'); cabinet(l, 10.6, 2.6, 8.4, 3.4, 3.8, '#3f7a6a', '#5a9a88');
  g.add(joined(l, solid()));
  const r = rng(11), cut = (geo, list) => g.add(many(geo, glossy(), list));
  const at = (cx, y, cz, n, s) => Array.from({ length: n }, (_, i) => ({ p: [cx + r() * 0.9 - 0.45 + (i % 3) * 0.35, y + (i % 2) * 0.1, cz + r() * 0.5 - 0.25], r: [r() * 0.35 - 0.17, r() * TAU, r() * 0.35 - 0.17], s }));
  cut(slice(0.42, '#3f8a30', '#d9f0a0', '#f4f7d0'), at(5.4, 11.35, 4, 7, 1)); cut(slice(0.38, '#e2601c', '#ffa640', '#ffc060'), at(8.8, 10.95, 0.5, 8, 1)); cut(slice(0.5, '#d22c1c', '#f0583c', '#ffe9b0'), at(7.6, 10.4, 4.6, 5, 1));
  for (const [kind, p, a] of [['carrot', [6, 11.9, 0.1], 0.6], ['onion', [10, 11.5, 0.8], 0], ['tomato', [9.4, 10.9, 4.8], 0]]) { const o = new THREE.Mesh(veg[kind](), solid()); o.position.set(...p); o.rotation.y = a; o.scale.setScalar(1.25); o.castShadow = true; g.add(o); }
  // 寝かせた包丁。先は丸く
  metalL.push(paint(put(block(3, 0.07, 0.85), [6.4, 9.72, 4.3], [0, -0.12, 0]), '#d8dee6'), paint(put(pole(0.425, 0.425, 0.07, 16), [7.9, 9.72, 4.48]), '#d8dee6'));
  g.add(joined(metalL, metal()), joined([paint(put(block(1.5, 0.22, 0.4), [4.2, 9.75, 4.05], [0, -0.12, 0]), '#4a2c18')], solid()));
  // こしょう挽き。ときどき首を回す
  const mill = new THREE.Group(); mill.add(joined([paint(lathe([[0, 0], [0.55, 0], [0.6, 0.2], [0.34, 0.8], [0.45, 1.6], [0.42, 1.75], [0, 1.75]], 18), '#8a4a22')], glossy()));
  const head = joined([paint(put(ball(0.42, 16, 10), [0, 0, 0], null, [1, 0.8, 1]), '#a35a2a'), paint(put(block(0.9, 0.1, 0.16), [0.35, 0.42, 0]), '#e0c070'), paint(put(ball(0.14), [0.8, 0.42, 0]), '#e0c070')], glossy()); head.position.y = 2.05; mill.add(head); mill.position.set(3.6, 9.65, 6.4); g.add(mill);
  kit.anim.push((t) => { head.rotation.y = Math.floor(t / 4) * 1.6 + ease(0, 0.3, (t % 4) / 4) * 1.6; });
}
function pasta(g, kit) { // のし機のローラー
  const m = [], base = [];
  const rollers = [];
  for (const [z, y] of [[8.55, 10.05], [13.15, 9.5]]) {
    const o = joined([paint(put(pole(0.38, 0.38, 3.2, 20), [0, 0, 0], [0, 0, Math.PI / 2]), '#dfe5ec'), ...[0, 1, 2, 3, 4, 5].map((k) => paint(put(block(3.1, 0.05, 0.05), [0, Math.cos(k * 1.047) * 0.38, Math.sin(k * 1.047) * 0.38]), '#8d98a6'))], metal()); o.position.set(11.6, y - 0.42, z); g.add(o); rollers.push(o);
    for (const s of [-1, 1]) { m.push(paint(put(block(0.35, 1.5, 1), [11.6 + s * 1.78, y - 0.4, z]), '#c23b3b'), paint(put(pole(0.5, 0.5, 0.2, 16), [11.6 + s * 2.05, y - 0.4, z], [0, 0, Math.PI / 2]), '#e8c070')); base.push(paint(put(block(0.45, y - 1.1 - GROUND, 0.8), [11.6 + s * 1.78, (y - 1.1 + GROUND) / 2, z]), '#8a2a2a')); }
  }
  kit.anim.push((t) => { for (const o of rollers) o.rotation.x = t * 2.6; });
  g.add(joined(m, glossy()), joined(base, solid()));
}
function sinkArea(g, kit) { // 流し
  const tiles = [], under = [], steel = [];
  // 水受けの槽
  const basin = (x, z, w, d, y) => { under.push(paint(put(block(w, 0.4, d), [x, y - 0.2, z]), '#e9eef0')); for (const s of [-1, 1]) { under.push(paint(put(block(w + 0.5, 1.3, 0.25), [x, y + 0.4, z + s * d / 2]), '#f4f6f4'), paint(put(block(0.25, 1.3, d), [x + s * w / 2, y + 0.4, z]), '#f4f6f4')); } cabinet(under, x, z, y - 0.4, w * 0.92, d * 0.92, '#4a7a98', '#6c9cba'); };
  basin(10.6, 18.6, 5.2, 4.6, 6.8); basin(9.5, 26.5, 3.4, 5.6, 7);
  g.add(joined(under, glossy()));
  const water = []; for (const [x, z, w, d, y] of [[10.6, 18.6, 5, 4.4, 7.5], [9.5, 26.5, 3.2, 5.4, 7.8]]) water.push(put(block(w, 0.05, d), [x, y, z]));
  const wm = mat('pool', () => phys({ map: P.water(), roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82 })); g.add(fx(joined(water, wm, false)));
  kit.anim.push((t) => { P.water().offset.y = -t * 0.45; });
  // 蛇口と落ちる水
  steel.push(paint(tube([[14.6, 8, 14.6], [14.6, 12.2, 14.6], [13.8, 13, 15.2], [12.6, 12.6, 16]], 0.32, 24, 12), '#dfe6ee'), paint(put(pole(0.55, 0.7, 0.5, 18), [14.6, 8.2, 14.6]), '#dfe6ee'), paint(put(pole(0.1, 0.1, 1.4, 8), [14.6, 12.6, 14.6], [0, 0, Math.PI / 2]), '#c23b3b'));
  steel.push(paint(put(pole(0.5, 0.5, 8.4 - GROUND, 14), [14.6, (8.4 + GROUND) / 2 - 0.3, 14.6]), '#aab4be'));
  g.add(joined(steel, metal()));
  const fall = fx(new THREE.Mesh(put(pole(0.22, 0.42, 5, 14, true), [12.6, 10, 16]), mat('fall', () => phys({ map: P.water(), roughness: 0.05, transparent: true, opacity: 0.75, side: THREE.DoubleSide })))); g.add(fall);
  // あぶく
  const r = rng(23), foam = fx(new THREE.InstancedMesh(ball(0.2, 8, 6), mat('foam', () => phys({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.7, iridescence: 1, clearcoat: 1 })), 60));
  const spots = Array.from({ length: 60 }, (_, i) => (i < 30 ? [12.6 + (r() - 0.5) * 2, 7.55, 16 + (r() - 0.5) * 2, r()] : [8.2 + r() * 2.6, 7.85, 24 + r() * 5, r()]));
  foam.frustumCulled = false; g.add(foam);
  kit.anim.push((t) => { spots.forEach(([x, y, z, p], i) => foam.setMatrixAt(i, place([x, y + 0.08 * Math.sin(t * 2 + p * 9), z], null, 0.4 + p * 0.9))); foam.instanceMatrix.needsUpdate = true; });
  rug(g, 8, 21, 11, 15, '#3a6ea8', '#dfeef4');
}
function range(g, kit) { // かまど
  const iron = [], brass = [], fire = [], lit = [];
  iron.push(paint(put(block(4.3, 8.2 - GROUND, 4.3), [10, (8.2 + GROUND) / 2, 31]), '#332c30'));
  for (const [x, z, a] of [[12.2, 31, Math.PI / 2], [10, 33.2, 0]]) {
    const face = (q, dy, dz) => put(q, [x + Math.sin(a) * dz, dy, z + Math.cos(a) * dz], [0, a, 0]);
    lit.push(face(new THREE.CircleGeometry(1.1, 24, 0, Math.PI), 4.4, 0.02), face(new THREE.PlaneGeometry(2.2, 1.2), 3.8, 0.02));
    brass.push(paint(face(torus(1.15, 0.12, 8, 30, Math.PI), 4.4, 0.04), '#e6b85a'), paint(face(block(2.6, 0.14, 0.16), 3.2, 0.06), '#e6b85a'), paint(face(pole(0.07, 0.07, 2.8, 8).rotateZ(Math.PI / 2), 6.4, 0.3), '#e6b85a'));
    for (const s of [-0.7, 0, 0.7]) iron.push(paint(put(block(a ? 0.06 : 0.12, 1.9, a ? 0.12 : 0.06), [x + Math.sin(a) * 0.08 + Math.cos(a) * s, 4.2, z + Math.cos(a) * 0.08 - Math.sin(a) * s]), '#1a1618'));
    for (let k = 0; k < 6; k++) fire.push([x + Math.sin(a) * 0.12 + Math.cos(a) * (k - 2.5) * 0.34, 3.2, z + Math.cos(a) * 0.12 - Math.sin(a) * (k - 2.5) * 0.34]);
  }
  for (const [x, y, z] of [[5.6, 9, 31.6], [5.6, 9, 29]]) { iron.push(paint(put(pole(0.34, 0.34, y - GROUND + 5, 14), [x, (y + 5 + GROUND) / 2, z]), '#3a3236')); brass.push(paint(put(torus(0.38, 0.08), [x, y, z], [Math.PI / 2, 0, 0]), '#e6b85a'), paint(put(torus(0.38, 0.08), [x, y + 3, z], [Math.PI / 2, 0, 0]), '#e6b85a')); }
  g.add(joined(iron, mat('range', () => phys({ vertexColors: true, metalness: 0.55, roughness: 0.38 }))), joined(brass, metal()), joined(lit, glow('oven', '#ff8420', 2), false), flames(kit.anim, fire));
  rug(g, 10, 31, 11, 11, '#8a3428', '#b85a34');
  g.add(steam(kit.anim, 10, 9, 29, 1.4, 4, 7, 1.4));
}
function stockpot(g, kit) { // 銅の寸胴。縁の下で金色のスープが煮える
  const [x, z] = POT, TOP = 8.55, body = [];
  body.push(put(lathe([[2.6, GROUND], [3.55, GROUND + 0.8], [3.7, 3], [3.55, TOP - 0.2], [3.95, TOP], [3.75, TOP + 0.14], [3.3, TOP - 0.05], [3.2, 6.6]], 56), [x, 0, z]));
  for (const h of [0.6, 6.2]) body.push(put(torus(3.66, 0.16, 6, 56), [x, h, z], [Math.PI / 2, 0, 0]));
  for (const a of [FACE - 1.7, FACE + 1.7]) body.push(put(torus(1.1, 0.22, 6, 16, Math.PI), [x + Math.sin(a) * 3.75, 5.2, z + Math.cos(a) * 3.75], [Math.PI / 2, 0, -a]));
  g.add(joined(body.map((q) => paint(q, '#ffffff')), copperM()));
  const soupTex = canvasTex(512, (c, s) => { const r = rng(7); const q = c.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s / 2); q.addColorStop(0, '#ffe27a'); q.addColorStop(1, '#e08a18'); c.fillStyle = q; c.fillRect(0, 0, s, s); for (let k = 0; k < 90; k++) { c.fillStyle = 'rgba(255,245,170,.5)'; c.beginPath(); c.arc(r() * s, r() * s, 3 + r() * 14, 0, TAU); c.fill(); } for (let k = 0; k < 26; k++) { c.fillStyle = ['#e2551c', '#5c9a2c', '#f7ead0', '#f2801f'][k % 4]; c.beginPath(); c.ellipse(60 + r() * (s - 120), 60 + r() * (s - 120), 10 + r() * 16, 8 + r() * 8, r() * 3, 0, TAU); c.fill(); } });
  const soup = new THREE.Mesh(new THREE.CircleGeometry(3.28, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: soupTex, emissive: lin('#ffffff'), emissiveMap: soupTex, emissiveIntensity: 0.75, roughness: 0.15 })); soup.position.set(x, 7.55, z); g.add(soup);
  soupTex.center.set(0.5, 0.5);
  const r = rng(41), bub = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 8, 4, 0, TAU, 0, Math.PI / 2), mat('bubble', () => phys({ color: '#ffd96a', emissive: lin('#d88a10'), emissiveIntensity: 0.6, roughness: 0.02, clearcoat: 1 })), 34));
  const list = Array.from({ length: 34 }, () => { const a = r() * TAU, q = Math.sqrt(r()) * 2.9; return [x + Math.cos(a) * q, z + Math.sin(a) * q, r(), 0.4 + r()]; });
  bub.frustumCulled = false; g.add(bub);
  kit.anim.push((t) => { soupTex.rotation = t * 0.08; list.forEach(([a, b, p, v], i) => { const k = (p + t * v * 0.6) % 1; bub.setMatrixAt(i, place([a, 7.56, b], null, Math.sin(k * Math.PI) * (0.6 + p) * (k > 0.93 ? 0 : 1) + 0.001)); }); bub.instanceMatrix.needsUpdate = true; });
  // かき混ぜる大きなおたま
  const ladle = joined([paint(tube([[0, 0, 0], [0.7, 1.3, 0], [1.7, 2.3, 0], [2.4, 2.4, 0]], 0.26, 16, 8), '#8a4a22'), paint(put(new THREE.SphereGeometry(0.7, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0.2, 0]), '#d8dee6')], metal()); ladle.position.set(x - 1.3, 7.4, z - 0.6); g.add(ladle);
  kit.anim.push((t) => { ladle.rotation.y = 2.4 + Math.sin(t * 0.8) * 0.5; ladle.position.x = x - 1 + Math.cos(t * 0.8) * 0.5; });
  g.add(steam(kit.anim, x, 8, z, 2.2, 7, 14, 1.8));
  rug(g, x, z, 15, 15, '#8a5a2a', '#c8903c', true);
  const fire = [], coal = [];
  for (let k = 0; k < 30; k++) { const a = k * TAU / 30; fire.push([x + Math.cos(a) * 3.95, GROUND + 0.15, z + Math.sin(a) * 3.95]); }
  coal.push(put(torus(3.95, 0.28, 6, 40), [x, GROUND + 0.15, z], [Math.PI / 2, 0, 0]));
  const big = flames(kit.anim, fire); big.scale.set(1, 2.6, 1); big.position.y = -(GROUND + 0.15) * 1.6; g.add(big, joined(coal, glow('coal', '#ff5a10', 1.6), false));
}
function tower(g, kit) { // はかりと皿の塔
  const china = [], gold = [];
  [[31.8, 4.8, 28.5], [32.6, 4.2, 31.9], [31, 3.6, 35]].forEach(([x, y, z], i) => {
    china.push(paint(put(lathe([[0, -0.55], [1, -0.55], [2.2, -0.2], [2.16, -0.14]], 24), [x, y, z]), '#f4efe4'));
    for (let h = y - 0.75, k = 0; h > GROUND; h -= 0.36, k++) { const s = 1.05 + 0.3 * Math.sin(k * 0.9 + i * 2), dx = Math.sin(k * 1.7) * 0.1; china.push(paint(put(lathe([[0, -0.12], [s * 0.55, -0.12], [s, 0.12], [s * 0.96, 0.16]], 12), [x + dx, h, z]), k % 5 === 2 ? '#9fc4e4' : k % 5 === 4 ? '#f2c4b4' : '#f4efe4')); gold.push(paint(put(torus(s * 0.98, 0.025, 3, 10), [x + dx, h + 0.14, z], [Math.PI / 2, 0, 0]), '#e2b04a')); }
  });
  g.add(joined(china, solid()), joined(gold, metal(), false));
  // はかりの柱と目盛り盤
  const brass = [paint(put(pole(0.3, 0.45, 11 - GROUND, 14), [28.9, (11 + GROUND) / 2, 26.7]), '#e2b04a'), paint(put(block(0.24, 0.24, 2.2), [28.9, 11, 27.6]), '#e2b04a'), paint(put(ball(0.38), [28.9, 11.4, 26.7]), '#e2b04a')];
  g.add(joined(brass, metal()));
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.MeshStandardMaterial({ map: canvasTex(256, (c, s) => { c.fillStyle = '#fff8e8'; c.fillRect(0, 0, s, s); c.translate(s / 2, s / 2); c.fillStyle = '#3a2a20'; for (let i = 0; i < 24; i++) { c.save(); c.rotate(i * TAU / 24); c.fillRect(-2, -116, 4, i % 4 ? 12 : 24); c.restore(); } }), roughness: 0.3 })); dial.position.set(29.15, 9.3, 26.95); dial.rotation.y = FACE;
  const needle = joined([paint(put(block(0.08, 0.95, 0.04), [0, 0.4, 0]), '#c23b3b'), paint(ball(0.12), '#c23b3b')], glossy()); needle.position.set(29.2, 9.3, 27); needle.rotation.y = FACE; const rim = joined([paint(torus(1.18, 0.11, 8, 40), '#e2b04a')], metal()); rim.position.copy(dial.position); rim.rotation.y = FACE; g.add(dial, rim, needle);
  kit.anim.push((t, w) => { const m = w.movers.find((q) => q.skin === 'scale'); needle.rotation.z = -2.6 * (m?.s || 0) + Math.sin(t * 6) * 0.03; });
}
function dining(g, kit) { // 白い布の食堂。開店でろうそくがともり、客が入る
  const FL = 3;
  const wood = [], wall = [], cloth = [], silver = [], frame = [], room = new THREE.Group(), back = new THREE.Group();
  g.add(room); room.add(back);
  // 食卓の脚と、垂れる布のひだ
  const drape = (cx, cz, r, top, n) => { const geo = pole(1, 1.12, 1.7, n * 4, true), A = geo.attributes.position; for (let i = 0; i < A.count; i++) { const a = Math.atan2(A.getZ(i), A.getX(i)), low = A.getY(i) < 0, k = 1 + (low ? 0.12 : 0.02) * Math.sin(a * n); A.setXYZ(i, A.getX(i) * k * r, A.getY(i) + (low ? 0.1 * Math.cos(a * n) : 0), A.getZ(i) * k * r); } geo.computeVertexNormals(); cloth.push(paint(put(geo, [cx, top - 0.95, cz]), '#fbf6ec')); wood.push(paint(put(pole(0.3, 0.5, top - 1 - GROUND, 12), [cx, (top - 1 + GROUND) / 2, cz]), '#5c3418')); };
  rug(g, 35, 45, 18, 17, '#7a1f2c', '#9a3440');
  drape(36, 44.2, 2.7, 4.6, 14); drape(31.6, 41, 1.7, 4.85, 8);
  // 奥の席。灯りが奥へ連なる
  const SEATS = [[29.6, 49.4], [28.4, 39.8], [33.4, 50.8], [33.6, 37.8]];
  for (const [x, z] of SEATS) { drape(x, z, 1.35, 4.4, 8); silver.push(paint(put(pole(0.5, 0.45, 0.07, 14), [x + 0.55, 4.46, z + 0.3]), '#f8f6f0'), paint(put(pole(0.5, 0.45, 0.07, 14), [x - 0.6, 4.46, z - 0.3]), '#f8f6f0')); }
  const plank = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 16).rotateX(-Math.PI / 2), mat('dfloor', () => phys({ color: '#8a2430', roughness: 0.6, clearcoat: 0.3 }))); plank.position.set(34.8, FL, 45); plank.receiveShadow = true; room.add(plank);
  wood.push(paint(put(block(18.4, FL - GROUND - 0.1, 0.3), [34.8, (FL + GROUND) / 2 - 0.05, 52.9]), '#5c2a22'), paint(put(block(0.3, FL - GROUND - 0.1, 16), [43.9, (FL + GROUND) / 2 - 0.05, 45]), '#5c2a22'));
  g.add(joined(cloth, mat('drape', () => phys({ vertexColors: true, roughness: 0.75, sheen: 0.6, side: THREE.DoubleSide }))));
  // 左奥の壁と、青い夕暮れの窓
  const X = 29.6;
  for (const [y, h, z, d] of [[(GROUND + FL) / 2, FL - GROUND, 45, 16], [(FL + 4) / 2, 4 - FL, 41.1, 3], [10.4, 1.4, 45, 16], [6.35, 6.7, 38.3, 2.6], [6.35, 6.7, 43.3, 1.4], [6.35, 6.7, 53.2, 6]]) wall.push(paint(put(block(0.5, h, d), [X, y, z]), '#8c3f3a'));
  for (const [z, y0, d] of [[41.1, 4, 3], [47.1, FL, 6.2]]) { frame.push(paint(put(block(0.7, 0.3, d + 0.3), [X, y0, z]), '#5c3418'), paint(put(block(0.7, 0.3, d + 0.3), [X, 9.7, z]), '#5c3418')); }
  for (const z of [39.6, 42.6]) frame.push(paint(put(block(0.7, 5.8, 0.24), [X, 6.85, z]), '#5c3418'));
  for (const z of [44, 50.2]) frame.push(paint(put(block(0.7, 6.8, 0.24), [X, 6.35, z]), '#5c3418'));
  // 壁の小さな灯り
  const bulbs = [];
  for (let k = 0; k < 14; k++) bulbs.push(put(ball(0.13, 6, 4), [X + 0.4, 10.25 - 0.35 * Math.abs(Math.sin(k * Math.PI / 3.5)), 38 + k]));
  back.add(joined(bulbs, glow('bulb', '#ffc050', 2.4), false));
  frame.push(paint(put(block(0.3, 5.8, 0.12), [X, 6.85, 41.1]), '#5c3418'), paint(put(block(0.3, 0.12, 3), [X, 7.4, 41.1]), '#5c3418'));
  back.add(joined(wall, solid()), joined(frame, solid()));
  const dusk = canvasTex(512, (c, s) => { const q = c.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#0a1450'); q.addColorStop(0.65, '#2440a0'); q.addColorStop(1, '#5a78d0'); c.fillStyle = q; c.fillRect(0, 0, s, s); const r = rng(9); for (let k = 0; k < 90; k++) { c.fillStyle = '#eef4ff'; c.fillRect(r() * s, r() * s * 0.6, 4, 4); } c.fillStyle = '#101444'; for (let x = 0; x < s; x += 52) { const h = 40 + r() * 80; c.fillRect(x, s - h, 48, h); c.beginPath(); c.moveTo(x, s - h); c.lineTo(x + 24, s - h - 34); c.lineTo(x + 48, s - h); c.fill(); c.fillStyle = '#ffd070'; c.fillRect(x + 16, s - h + 14, 12, 16); c.fillStyle = '#101444'; } const m = c.createRadialGradient(s * 0.5, s * 0.3, 4, s * 0.5, s * 0.3, s * 0.25); m.addColorStop(0, 'rgba(255,220,150,.95)'); m.addColorStop(0.15, 'rgba(255,200,110,.6)'); m.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = m; c.fillRect(0, 0, s, s); });
  const pane = new THREE.MeshBasicMaterial({ map: dusk });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.6), pane); win.position.set(X - 0.1, 6.85, 41.1); win.rotation.y = Math.PI / 2; back.add(win);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(6, 5.6), pane); street.position.set(X - 3.2, 6.35, 46.6); street.rotation.y = Math.PI / 2; street.scale.set(1.5, 1.35, 1); back.add(street);
  // 扉と、コートと帽子の客。扉の横で料理人がおじぎ
  const door = new THREE.Group(); door.add(joined([paint(put(block(0.18, 6.5, 2.9), [0, 0, 1.45]), '#2f7a60'), ...[1.5, -1.5].map((y) => paint(put(block(0.06, 2.3, 2.1), [0.12, y, 1.45]), '#48a084')), paint(put(ball(0.16, 8, 6), [0.22, 0, 2.55]), '#e2b04a')], glossy())); door.position.set(X + 0.2, 6.35, 44.1); back.add(door);
  // [コート, 帽子, 襟巻き, 髪, 横幅, 背丈, 行き先 x, z]
  const GUESTS = [['#c89050', '#5a3a28', '#e8e0d0', '#3a2418', 2.2, 2.35, 29.6, 45], ['#b02c40', '#701828', '#f0c860', '#8a4a20', 2.1, 2, 31.2, 46.2], ['#2f8a80', null, '#e86a40', '#e0a840', 2.5, 1.7, 30.2, 47.5], ['#e0b030', '#2f6a50', '#c23b3b', '#5a3420', 1.35, 1.35, 32.4, 47.6], ['#6a58a8', '#3a2c60', '#f4f0e4', '#c8c4bc', 1.8, 2.2, 32.4, 44.8]];
  const guests = new THREE.Group();
  for (const [coat, hat, scarf, hair, w, h] of GUESTS) { const o = new THREE.Mesh(guest(coat, hat, scarf, hair), mat('guest', () => phys({ vertexColors: true, roughness: 0.6, sheen: 0.8, sheenColor: lin('#ffd090') }))); o.scale.set(w, h, w); guests.add(o); }
  back.add(guests);
  const hosts = folk([{ pose: 3, p: [31, FL, 48.7], s: 1.9 }, { pose: 3, p: [31.9, FL, 50], s: 1.7 }, { pose: 3, p: [33, FL, 49], s: 1.6, coat: '#e8f0fa' }]);
  hosts.children.forEach((c) => { c.rotation.order = 'YXZ'; }); room.add(hosts);
  const gold = new THREE.PointLight('#ffb050', 0, 26, 1.4); gold.position.set(36.5, 8.2, 44); g.add(gold);
  const moon = new THREE.PointLight('#ffd8a0', 0, 12, 1.4); moon.position.set(30, 8.5, 46); back.add(moon);
  // ろうそく
  const candles = [[33.8, 4.6, 45.6], [36.6, 4.6, 46.7], [37.4, 4.6, 41.9], [34.6, 4.6, 42], [30.4, 4.85, 41.6], [32.8, 4.85, 39.6], [29.6, 4.4, 49.4], [28.4, 4.4, 39.8], [33.4, 4.4, 50.8], [33.6, 4.4, 37.8], [35.4, 4.6, 41.9], [34.6, 4.6, 46.4]], wax = [];
  for (const [x, y, z] of candles) { wax.push(paint(put(pole(0.11, 0.11, 0.8, 10), [x, y + 0.5, z]), '#fff2d8')); silver.push(paint(put(lathe([[0, 0], [0.34, 0], [0.3, 0.06], [0.07, 0.12], [0.14, 0.18], [0, 0.18]], 16), [x, y - 0.05, z]), '#e2b04a')); }
  // 皿のまわりの銀の食器
  silver.push(paint(put(block(0.14, 0.06, 1.8), [38.75, 4.66, 44.9], [0, 0.6, 0]), '#e8edf2'), paint(put(ball(0.24), [38.2, 4.66, 45.7], null, [1, 0.25, 1.4]), '#e8edf2'));
  g.add(joined(wood, solid()), joined(wax, solid()), joined(silver, metal()));
  const flame = fx(new THREE.InstancedMesh(ball(0.12, 10, 8), mat('wick', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.5) })), candles.length)), halo = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), mat('halo', () => new THREE.MeshBasicMaterial({ map: canvasTex(128, (c, s) => { const q = c.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, '#7a4a10'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, s, s); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })), candles.length));
  flame.frustumCulled = halo.frustumCulled = false; g.add(flame, halo);
  let open = 0, last = 0, up = 0, side = 0;
  kit.anim.push((t, w) => {
    const b = w.ball, on = w.done || (b.z > 38.2 && b.x > 28 && b.y > 4.4), dt = Math.min(0.05, Math.max(0, t - last)); last = t;
    open = Math.max(0, Math.min(1, open + (on ? dt / 1.8 : -dt * 2)));
    up = Math.max(0, Math.min(1, up + (w.done || (b.x > 27 && b.z > 35 && b.y < 6.5) ? dt / 1.2 : -dt * 1.5))); room.position.y = -13 * (1 - ease(0, 1, up)); room.visible = up > 0.01;
    // クリアしたら奥の壁が下がって、店が広く見える
    side = Math.max(0, Math.min(1, side + (w.done ? dt / 1.2 : -dt * 2))); room.position.x = 0; back.position.x = -2.6 * ease(0, 1, side);
    candles.forEach(([x, y, z], i) => { const k = ease(i * 0.02, i * 0.02 + 0.2, open); flame.setMatrixAt(i, place([x, y + 1.05, z], null, [k + 0.001, k * (1.7 + 0.25 * Math.sin(t * 9 + i)) + 0.001, k + 0.001])); halo.setMatrixAt(i, place([x, y + 0.02, z], null, k + 0.001)); });
    flame.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
    door.rotation.y = 1.72 * ease(0.2, 0.6, open);
    guests.children.forEach((c, i) => { const [, , , , , , gx, gz] = GUESTS[i], k = ease(0.35 + i * 0.07, 0.72 + i * 0.07, open); c.visible = open > 0.3; c.position.set(mix(X - 0.1, gx + (X - 29.6), k), FL + (k > 0 && k < 1 ? Math.abs(Math.sin(t * 7 + i)) * 0.18 : 0), mix(45.2 + (i % 3) * 0.6, gz, k)); c.rotation.y = 1.35 + Math.sin(i * 2.1) * 0.4; });
    hosts.children.forEach((c, i) => { c.rotation.set((0.42 + 0.06 * Math.sin(t * 2 - i * 0.4)) * ease(0.5, 0.9, open), 0.95, 0); });
    gold.intensity = 17 * open; moon.intensity = 14 * open;
  });
  g.add(steam(kit.anim, 36, 4.9, 44.2, 1.2, 2.4, 6, 0.9));
}
function backdrop(g, kit) { // 台所の床と、奥の壁と、吊り鍋
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), mat('kfloor', () => { const m = P.floor(); m.repeat.set(20, 20); return phys({ map: m, roughness: 0.45, clearcoat: 0.3 }); })); floor.position.set(20, GROUND - 0.02, 22); floor.receiveShadow = true; g.add(floor);
  const tiles = once('walltile', () => { const t = P.tile().clone(); t.repeat.set(9, 5); t.needsUpdate = true; return t; }), wm = mat('wall', () => phys({ map: tiles, color: '#d8c8b4', roughness: 0.25 }));
  for (const [x, z, a] of [[-6, 20, Math.PI / 2], [22, -6, 0]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(64, 26), wm); w.position.set(x, 11, z); w.rotation.y = a; w.receiveShadow = true; g.add(w); }
  tint.wall = wm; tint.floor = floor.material;
  const wood = [], cop = [], jars = [], r = rng(31);
  for (const y of [5, 10.5, 16]) {
    wood.push(paint(put(block(0.9, 0.22, 34), [-5.5, y, 29]), '#7c5030'), paint(put(block(34, 0.22, 0.9), [26, y, -5.5]), '#7c5030'));
    for (let k = 0; k < 12; k++) { const h = 0.8 + r() * 1.1, q = 0.3 + r() * 0.35, c = ['#c85a3c', '#e2a53c', '#4a8a6a', '#3f6ea8', '#f0e4cc'][Math.floor(r() * 5)]; for (const p of [[-5.4, y + 0.1 + h / 2, 14 + k * 2.6], [11 + k * 2.6, y + 0.1 + h / 2, -5.4]]) jars.push(paint(put(lathe([[0, 0], [q, 0], [q * 1.1, h * 0.7], [q * 0.6, h * 0.88], [0, h]], 5), [p[0], y + 0.1, p[2]]), c)); }
  }
  for (let k = 0; k < 9; k++) { const x = 9 + k * 3.4, y = 14 - (k % 2) * 0.8, q = 0.8 + (k % 3) * 0.3; cop.push(paint(put(lathe([[0, -0.9 * q], [q * 0.9, -0.8 * q], [q, 0], [q * 1.1, 0.05]], 16), [x, y, -4]), '#ffffff'), paint(put(block(0.14, 1.8, 0.14), [x, y + 1, -4]), '#ffffff'), paint(put(torus(0.18, 0.05, 5, 12), [x, y + 2, -4]), '#ffffff')); }
  g.add(joined(wood, solid(), false), joined(jars, glossy(), false), joined(cop, copperM()));
  // 朝の窓と、斜めに差す白い光
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.75) })); pane.position.set(-5.9, 15, 5); pane.rotation.y = Math.PI / 2; g.add(pane);
  const bars = [];
  for (const d of [-4.5, 0, 4.5]) bars.push(paint(put(block(0.3, 9.4, 0.35), [-5.8, 15, 5 + d]), '#7c5030'));
  for (const d of [-4.5, 0, 4.5]) bars.push(paint(put(block(0.3, 0.35, 9.4), [-5.8, 15 + d, 5]), '#7c5030'));
  g.add(joined(bars, solid(), false));
  const beamTex = canvasTex(128, (c, s) => { const q = c.createLinearGradient(0, 0, s, 0); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); const e = c.createLinearGradient(0, 0, 0, s); e.addColorStop(0, '#000'); e.addColorStop(0.5, 'rgba(0,0,0,0)'); e.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = e; c.fillRect(0, 0, s, s); });
  const bm = mat('beam', () => new THREE.MeshBasicMaterial({ map: beamTex, color: '#fff8ec', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); tint.beam = bm;
  for (const [dz, w] of [[-2.6, 2], [0.4, 1.4], [3, 2.2]]) { const geo = new THREE.BufferGeometry(), z = 5 + dz; geo.setAttribute('position', new THREE.Float32BufferAttribute([-5.7, 17, z - w / 2, -5.7, 14, z + w / 2, 13, 5, z + 6 - w, 13, 2, z + 6 + w], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 0], 2)); geo.setIndex([0, 1, 2, 2, 1, 3]); g.add(fx(new THREE.Mesh(geo, bm))); }
}

// 長くつながった調理台。こちら向きの2面に、引き出しと扉が切れ目なく並ぶ
const counter = (l, x0, x1, z0, z1, top) => {
  const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = top - GROUND;
  l.push(paint(put(block(w - 0.2, h - 0.3, d - 0.2), [x, GROUND + h / 2 - 0.15, z]), '#7a4a2e'), paint(put(block(w + 0.25, 0.32, d + 0.25), [x, top - 0.16, z]), '#e8c48a'), paint(put(block(w, 0.35, d), [x, GROUND + 0.17, z]), '#4a2c18'));
  for (const [len, side] of [[d, 0], [w, 1]]) {
    const n = Math.max(1, Math.round(len / 2.4)), cw = len / n;
    const at = (u, y, out, sx, sy, c) => l.push(paint(put(block(side ? sx : 0.08, sy, side ? 0.08 : sx), side ? [x0 + u, y, z1 - 0.1 + out] : [x1 - 0.1 + out, y, z0 + u]), c));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * cw; at(u, top - 1.15, 0.03, cw - 0.2, 1.1, '#a86a40'); at(u, (top - 1.9 + GROUND + 0.35) / 2, 0.03, cw - 0.2, top - 2.3 - GROUND, '#a86a40'); at(u, top - 1.15, 0.11, 0.7, 0.14, '#f0c868'); at(u + cw * 0.3, top - 2.5, 0.11, 0.14, 0.7, '#f0c868'); }
  }
};
function counters(g, kit) { // 調理台3本と、その上で働く料理人
  const l = [], copper = [], white = [];
  counter(l, 14.4, 17.2, 5, 27, 7.4); counter(l, -4.6, -1.8, 9, 37, 7.4); counter(l, 3, 25.6, 42.6, 45.4, 6.4);
  const dough = (x, y, z) => white.push(paint(put(new THREE.CircleGeometry(1, 16), [x, y + 0.02, z], [-Math.PI / 2, 0, 0]), '#fffaf0'), paint(put(ball(0.45, 10, 7), [x, y + 0.2, z], null, [1.2, 0.55, 1]), '#f4d894'), paint(put(pole(0.13, 0.13, 1.3, 8), [x, y + 0.14, z + 0.8], [0, 0, Math.PI / 2]), '#c88c50'));
  const pot = (x, y, z, q = 1) => copper.push(paint(put(lathe([[0, 0], [0.55, 0], [0.62, 0.75], [0.7, 0.8], [0.55, 0.8]], 14), [x, y, z], null, q), '#ffffff'));
  const sack = (x, y, z) => white.push(paint(put(lathe([[0, 0], [0.55, 0], [0.65, 0.4], [0.5, 1], [0.3, 1.15], [0.45, 1.35]], 10), [x, y, z]), '#e8d8b0'), paint(put(torus(0.34, 0.06, 4, 10), [x, y + 1.15, z], [Math.PI / 2, 0, 0]), '#b0502c'));
  dough(15.8, 7.4, 8); sack(15.4, 7.4, 5.9); sack(16.5, 7.4, 6.3); pot(15.8, 7.4, 24.2, 1.2); dough(-3.2, 7.4, 31.5); pot(-3.2, 7.4, 34.5, 1.4); pot(-3.4, 7.4, 36, 0.8); pot(-3.4, 7.4, 10.3, 1.3); dough(9, 6.4, 44); pot(13.5, 6.4, 44, 1.2);
  for (let k = 0; k < 5; k++) { const x = 3.8 + (k % 3) * 0.8, z = 43.6 + Math.floor(k / 3) * 0.8; white.push(paint(put(ball(0.36, 10, 7), [x, 6.65, z], [0, 0.3 * k, 0], [1, 0.62, 1.5]), '#c87a2c')); }
  for (let k = 0; k < 5; k++) white.push(paint(put(pole(0.95, 0.95, 0.1, 20), [-3.2, 8.3, 13.4 + k * 0.4], [Math.PI / 2, 0, 0]), '#fbf8f0'), paint(put(torus(0.72, 0.06, 4, 20), [-3.2, 8.3, 13.46 + k * 0.4]), '#1f5f9e'));
  g.add(joined(l, solid()), joined(copper, copperM()), joined(white, solid(), false));
  g.add(steam(kit.anim, -3.4, 8.6, 10.3, 0.4, 5, 8, 1.3), steam(kit.anim, 15.8, 8.6, 24.2, 0.3, 2.6, 5, 0.9));
  // 持ち場。味見は手を口元に、こねる人は体を前に倒す
  const who = [
    { pose: 3, p: [15.8, 7.4, 9.3], a: Math.PI, s: 1.7, job: 'knead' }, { pose: 2, p: [15.8, 7.4, 22.7], a: 0, s: 1.7, job: 'taste' },
    { pose: 1, p: [15.8, 7.4, 12], a: 0, s: 1.6, job: 'walk', len: 8 }, { pose: 3, p: [15.8, 7.4, 14], a: 0, s: 1.6, job: 'walk', len: 8 }, { pose: 1, p: [15.8, 7.4, 16], a: 0, s: 1.6, job: 'walk', len: 8 },
    { pose: 3, p: [-3.2, 7.4, 30], a: 0.25, s: 1.7, job: 'knead' }, { pose: 1, p: [-3.2, 7.4, 17], a: 0, s: 1.7, job: 'carry', len: 7 }, { pose: 1, p: [-3.2, 7.4, 20], a: Math.PI, s: 1.7, job: 'carry', len: 7 },
    { pose: 3, p: [9, 6.4, 43], a: 0.2, s: 1.7, job: 'knead' }, { pose: 2, p: [12, 6.4, 44], a: Math.PI / 2, s: 1.7, job: 'taste' },
    { pose: 0, p: [17.5, 6.4, 43.8], a: 2.6, s: 1.8, job: 'look' }, { pose: 1, p: [20.5, 6.4, 43.8], a: 3.1, s: 1.6, job: 'look' }, { pose: 2, p: [23.5, 6.4, 43.8], a: 3.6, s: 1.8, job: 'look' },
  ];
  const chefs = folk(who); g.add(chefs);
  chefs.children.forEach((c) => { c.rotation.order = 'YXZ'; });
  const lid = joined([paint(lathe([[1.25, 0], [1.2, 0.14], [0.6, 0.36], [0, 0.42]], 24), '#ffffff'), paint(put(torus(0.3, 0.09, 6, 14, Math.PI), [0, 0.4, 0]), '#ffffff')], copperM()); g.add(lid);
  kit.anim.push((t, w) => {
    chefs.children.forEach((c, i) => {
      const q = who[i], step = Math.abs(Math.sin(t * 4 + i)) * 0.14;
      let [x, y, z] = q.p, a = q.a, lean = 0;
      if (q.job === 'walk') { const k = (t * 0.7) % (q.len * 2), back = k > q.len; z += back ? q.len * 2 - k : k; a = back ? Math.PI : 0; y += step; }
      else if (q.job === 'carry') { z += Math.sin(t * 0.35) * q.len / 2 + q.len / 2; y += Math.abs(Math.sin(t * 4)) * 0.1; }
      else if (q.job === 'knead') lean = 0.28 + 0.2 * Math.sin(t * 5 + i);
      else if (q.job === 'taste') lean = 0.12 * Math.max(0, Math.sin(t * 1.6 + i));
      else if (w.ball.y > 6 && Math.hypot(w.ball.x - POT[0], w.ball.z - POT[1]) < 9) y += step * 2;
      c.position.set(x, y, z); c.rotation.set(lean, a, 0);
    });
    lid.position.set(-3.2, chefs.children[6].position.y + 2.95, (chefs.children[6].position.z + chefs.children[7].position.z) / 2);
  });
}

// 床の上の蓄え。遠くまで台所が続いて見えるように
function larder(g) {
  const wood = [], iron = [], cloth = [], r = rng(57), food = { tomato: [], cabbage: [], onion: [], eggplant: [] };
  const barrel = (x, z, q) => { wood.push(paint(put(lathe([[0, 0], [1, 0], [1.22, 1.2], [1, 2.4], [0.85, 2.5], [0, 2.4]], 10), [x, GROUND, z], null, q), '#9a6230')); for (const y of [0.5, 1.9]) iron.push(paint(put(torus(1.14 * q, 0.07 * q, 3, 10), [x, GROUND + y * q, z], [Math.PI / 2, 0, 0]), '#3a3236')); };
  const basket = (x, z, kind) => { wood.push(paint(put(pole(1.7, 1.25, 1.2, 10, true), [x, GROUND + 0.6, z]), '#c89a50'), paint(put(torus(1.7, 0.14, 3, 12), [x, GROUND + 1.2, z], [Math.PI / 2, 0, 0]), '#e0b868')); for (let i = 0; i < 8; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 1.2; food[kind].push({ p: [x + Math.cos(a) * q, GROUND + 1.1 + r() * 0.4, z + Math.sin(a) * q], r: [0, r() * TAU, 0], s: 1.2 }); } };
  const sack = (x, z) => cloth.push(paint(put(lathe([[0, 0], [1.1, 0], [1.25, 0.8], [1, 1.9], [0.6, 2.2], [0.85, 2.6]], 8), [x, GROUND, z]), '#d8c498'), paint(put(torus(0.64, 0.1, 3, 8), [x, GROUND + 2.2, z], [Math.PI / 2, 0, 0]), '#a84a2c'));
  // 空いた床に、たる・袋・木箱を低くかためる
  [[21, 6], [24, 18], [9, 37], [6, 14], [37, 17], [42, 32], [22, 51], [4, 50], [34, 8], [43, 52]].forEach(([x, z], i) => {
    barrel(x, z, 1.1); barrel(x + 2.4, z + 0.4, 0.85); sack(x - 0.4, z + 2.4); sack(x + 1.6, z + 2.8);
    wood.push(paint(put(block(2.4, 1.2, 2.4), [x - 2.6, GROUND + 0.6, z + 0.8], [0, i * 0.5, 0]), '#8a5a2c'), paint(put(block(2.5, 0.2, 2.5), [x - 2.6, GROUND + 1.25, z + 0.8], [0, i * 0.5, 0]), '#c08a4a'));
    if (i % 2) basket(x + 3.4, z + 3, ['tomato', 'cabbage', 'onion', 'eggplant'][(i >> 1) % 4]);
  });
  g.add(joined(wood, solid(), false), joined(iron, solid(), false), joined(cloth, solid(), false));
  for (const k in food) { const o = many(veg[k](), solid(), food[k]); o.castShadow = false; g.add(o); }
}

// ───── 動くもの
const MOVER = {
  whisk(m, kit) {
    const o = new THREE.Group(), wire = [], top = [paint(put(pole(m.r, m.r * 0.96, 0.12, 40), [0, -0.061, 0]), '#e8c48a'), paint(put(torus(m.r * 0.93, 0.055, 6, 48), [0, -0.01, 0], [Math.PI / 2, 0, 0]), '#f4f0e4')];
    for (let k = 0; k < 6; k++) { top.push(paint(put(block(m.r * 0.62, 0.02, 0.16), [Math.cos(k * 1.047) * m.r * 0.45, 0.005, -Math.sin(k * 1.047) * m.r * 0.45], [0, k * 1.047, 0]), k % 2 ? '#c23b3b' : '#fdf6e4')); }
    for (let k = 0; k < 8; k++) wire.push(paint(put(torus(1.25, 0.045, 6, 28, Math.PI), [0, -0.15, 0], [Math.PI, k * Math.PI / 8, 0], [1, 1.7, 1]), '#dfe6ee'));
    wire.push(paint(put(pole(0.3, 0.22, 2.4, 14), [0, -3.4, 0]), '#dfe6ee'));
    o.add(joined(top, solid()), joined(wire, metal()), joined([paint(put(pole(0.24, 0.3, 10.4 - 4.6 - GROUND, 12), [0, (-4.6 - (10.4 - GROUND)) / 2, 0]), '#c23b3b')], glossy()));
    o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  },
  pan(m, kit) {
    const o = new THREE.Group(), tip = new THREE.Group();
    tip.add(joined([paint(put(lathe([[0, -0.09], [m.r * 0.86, -0.09], [m.r, 0.02], [m.r * 1.06, 0.16], [m.r * 1.02, 0.17], [m.r * 0.94, 0.03], [0, 0.015]], 40), [0, 0, 0]), '#4a464c'), paint(put(block(1.9, 0.14, 0.28), [-m.r - 0.9, 0.12, 0]), '#2e2a30'), paint(put(torus(0.2, 0.06, 6, 16), [-m.r - 1.9, 0.12, 0], [Math.PI / 2, 0, 0]), '#2e2a30')], mat('panm', () => phys({ vertexColors: true, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }))));
    const mark = fx(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 40).rotateX(-Math.PI / 2), glow('mark', '#ffc040', 2))); mark.position.y = 0.03; tip.add(mark);
    const hand = -m.r - 0.6; tip.position.x = hand; for (const c of tip.children) c.position.x -= hand;
    o.add(tip); o.position.set(m.x, m.y, m.z); o.rotation.y = Math.atan2(-m.dir[1], m.dir[0]);
    kit.anim.push((t, w) => { const a = w.t - m.hit - 0.28; tip.rotation.z = a > -0.28 && a < 0.6 ? (a < 0 ? -0.08 : 0.6 * Math.exp(-a * 7) * Math.min(1, a * 20)) : 0; mark.material.emissiveIntensity = w.near === m ? 3 + Math.sin(t * 10) : 1.2; });
    return o;
  },
  sugar(m, kit) {
    const o = joined([paint(put(block(0.4, 0.4, 0.4), [0, 0.22, 0], [0.12, 0.5, 0.1]), '#ffffff'), paint(put(block(0.24, 0.24, 0.24), [0.18, 0.12, -0.14], [0, 1, 0]), '#f4f4fc')], mat('sugar', () => phys({ vertexColors: true, roughness: 0.35, sheen: 1, emissive: lin('#444450') })));
    o.position.set(m.x, m.y, m.z); kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.scale.set(1 + k, 1 - k, 1 + k); }); return o;
  },
  pepper(m, kit) {
    const o = joined([paint(put(ball(m.r * 1.1, 16, 12), [0, m.r, 0], null, [1, 1, 1]), '#4a3222', (x, y, z) => (Math.sin(x * 40) * Math.sin(y * 37) * Math.sin(z * 43) > 0.15 ? '#2a1a12' : '#6a4a30'))], solid());
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); o.rotation.x = m.px * 3; }); return o;
  },
  spoon(m, kit) {
    const o = new THREE.Group();
    o.add(joined([paint(put(lathe([[0, -0.42], [0.6, -0.34], [0.95, -0.12], [1.12, 0.1], [1.06, 0.11], [0.9, -0.02], [0, -0.04]], 36), [0, 0, 0], null, [0.95, 1, 1]), '#eef2f6'), paint(tube([[1, 0.05, 0], [1.9, 0.3, 0], [2.9, 0.1, 0]], 0.13, 14, 8), '#eef2f6'), paint(put(ball(0.24, 12, 8), [3, 0.1, 0], null, [1.4, 0.5, 1]), '#eef2f6')], metal()));
    kit.anim.push((t) => o.position.set(m.px, m.py + 0.015, m.pz)); return o;
  },
  scale(m, kit) {
    const o = new THREE.Group(), rope = [];
    o.add(joined([paint(put(lathe([[0, -0.3], [0.8, -0.26], [1.15, 0.05], [1.2, 0.12], [1.12, 0.1], [0.9, -0.01], [0, -0.01]], 40), [0, 0, 0]), '#e8b85a')], metal()));
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 3.6; rope.push(paint(tube([[Math.cos(a) * 1.1, 0.1, Math.sin(a) * 1.1], [0, 2.9, 0]], 0.035, 2, 5), '#caa04a')); }
    rope.push(paint(put(pole(0.03, 0.03, 6, 5), [0, 5.9, 0]), '#caa04a'));
    o.add(joined(rope, metal())); kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  dumb(m, kit) {
    const o = new THREE.Group(), l = [paint(put(block(1.9, 0.24, 1.9), [0, -0.121, 0]), '#b07840')], rail = [];
    for (const s of [-1, 1]) { l.push(paint(put(block(0.1, 0.5, 1.9), [s * 0.95, 0.24, 0]), '#8a5424')); for (const t of [-1, 1]) l.push(paint(put(block(0.14, 2.4, 0.14), [s * 0.93, 1.2, t * 0.93]), '#8a5424')); }
    l.push(paint(put(block(2.1, 0.2, 2.1), [0, 2.45, 0]), '#c23b3b'));
    rail.push(paint(put(pole(0.035, 0.035, 5, 6), [0, 5, 0]), '#d8c090'));
    o.add(joined(l, solid()), joined(rail, solid())); kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
    const g = new THREE.Group(); g.add(o, joined([-1, 1].map((s) => paint(put(block(0.24, 10 - GROUND, 0.24), [m.a[0] + s * 1.2, (10 + GROUND) / 2, m.a[2]]), '#7c5030')).concat(paint(put(block(2.7, 0.24, 0.3), [m.a[0], 10, m.a[2]]), '#7c5030')), solid())); return g;
  },
};

// 道のりの点と時刻の段（0 朝、1 昼の湯気、2 夕暮れ）
const ROUTE = [[2, 2, 0], [11.6, 5, 0], [11.5, 13, 0.3], [10, 21, 0.6], [9.5, 27, 0.8], [10, 31, 1], [17, 31, 1], [22.5, 31, 1], [27, 36, 1.1], [22.5, 40, 1.2], [17, 35, 1.3], [28.9, 28.5, 1.45], [32, 32, 1.6], [31, 38, 1.8], [33, 43, 2], [36, 44, 2]];

export default {
  ground: GROUND, dust: [0.06, 0.5, '#fff2d0'],
  floor: { main: ['#ffffff', '#f6f1ea'], straw: ['#ffffff', '#efe4d4'], ice: ['#ffffff', '#f2f6f8'], wall: ['#ffffff', '#f0ecec'], table: ['#ffffff', '#f4f2ee'], cloth: ['#ffffff', '#f4eee6'], chute: ['#ffffff', '#e8f6fa'] },
  trim: { color: '#7a4a24', metalness: 0.3, roughness: 0.35 }, rail: { color: '#e2b04a', metalness: 0.8, roughness: 0.3 },
  mat: (n) => mat('floor-' + (KIND[n] || 'board'), floorOf[KIND[n] || 'board']),
  side: (n) => mat('side-' + (KIND[n] || 'board'), () => (KIND[n] === 'copper' ? phys({ color: SIDE.copper, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }) : phys({ color: SIDE[KIND[n] || 'board'], roughness: 0.45, clearcoat: 0.3, side: THREE.DoubleSide }))),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  rails(list) { // 手すり。場所ごとに、木の板・鋼・銅
    const wood = [], steel = [];
    for (const q of list) {
      const M = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.2)), old = q.c[2] < 13;
      const to = old ? wood : steel, col = old ? '#b87a3c' : q.c[2] < 28 ? '#dfe6ee' : '#d89050', add = (g) => to.push(paint(g.applyMatrix4(M), col));
      if (old) { add(put(block(L, 0.16, 0.12), [0, h - 0.1, 0])); add(put(block(L, 0.1, 0.08), [0, -0.05, 0])); } else add(put(pole(0.07, 0.07, L, 8), [0, h - 0.07, 0], [0, 0, Math.PI / 2]));
      for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; add(put(pole(old ? 0.085 : 0.05, old ? 0.085 : 0.05, h * 2, 6, true), [x, 0, 0])); add(put(ball(old ? 0.1 : 0.09, 6, 4), [x, h, 0])); }
    }
    const g = new THREE.Group(); if (wood.length) g.add(joined(wood, solid())); if (steel.length) g.add(joined(steel, metal())); return g;
  },
  check(c, i, kit) { // 通ると鳴って灯る呼び鈴
    const g = new THREE.Group(), lamp = new THREE.MeshPhysicalMaterial({ color: '#d8a850', metalness: 0.85, roughness: 0.2, emissive: lin('#ffb040'), emissiveIntensity: 0 });
    const bell = new THREE.Mesh(mergeGeometries([lathe([[0.25, 0], [0.24, 0.06], [0.2, 0.2], [0.1, 0.27], [0, 0.29]], 18), put(ball(0.05, 8, 6), [0, 0.32, 0])].map((q) => q.toNonIndexed())), lamp); bell.castShadow = true; g.add(bell);
    g.position.set(c.x + 0.3, c.h + 0.01, c.z + 0.3); let k = 0, hit = -9;
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; if (on && hit < 0) hit = t; if (!on) hit = -9; k += ((on ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = k * 1.4; bell.rotation.z = t - hit < 1 ? Math.sin((t - hit) * 26) * (1 - t + hit) * 0.3 : 0; }); return g;
  },
  goal(G, kit) { // ひと皿。玉の収まる真ん中を、料理が囲む
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, food = [];
    food.push(paint(put(torus(0.82, 0.07, 8, 48), [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 1, 0.4]), '#c2541c'), paint(put(new THREE.RingGeometry(0.42, 0.72, 40), [0, 0.012, 0], [-Math.PI / 2, 0, 0]), '#ffc53a'));
    for (let k = 0; k < 9; k++) { const a = k * TAU / 9 + 0.3, q = 1.25, p = [Math.cos(a) * q, 0.05, Math.sin(a) * q];
      if (k % 3 === 0) food.push(paint(put(new THREE.SphereGeometry(0.27, 14, 8, 0, TAU, 0, Math.PI / 2), p), '#e2371f'), paint(put(new THREE.CircleGeometry(0.25, 14), [p[0], 0.052, p[2]], [-Math.PI / 2, 0, 0]), '#ff7a52'));
      else if (k % 3 === 1) for (let j = 0; j < 4; j++) food.push(paint(put(ball(0.13, 8, 6), [p[0] + Math.cos(j * 2) * 0.14, 0.1, p[2] + Math.sin(j * 2) * 0.14], null, [1.5, 0.45, 0.8]), '#4c9a30'));
      else food.push(paint(put(pole(0.22, 0.24, 0.18, 14), [p[0], 0.13, p[2]]), '#f2801f'), paint(put(pole(0.15, 0.15, 0.02, 14), [p[0], 0.23, p[2]]), '#ffa640')); }
    const dish = joined(food, glossy()); dish.position.set(x, G.h, z); g.add(dish);
    const star = fx(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 48).rotateX(Math.PI / 2), glow('goalring', '#ffd060', 2.2))); star.position.set(x, G.h + 0.05, z); g.add(star);
    kit.anim.push((t, w) => { star.visible = !w.done; star.scale.setScalar(1 + 0.08 * Math.sin(t * 2.6)); }); return g;
  },
  sky(g, W, H, r, glowAt) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#e9dccb'], [0.45, '#c9a98a'], [0.7, '#7a5a48'], [1, '#3a2a28']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 12; k++) glowAt(r() * W, H * (0.05 + r() * 0.4), W * (0.04 + r() * 0.07), '255,240,210', 0.6, 0.4);
  },
  mood: (() => {
    // 0 朝の白い光、1 仕込みの火の橙と暗い壁、2 紺の夜
    const col = (...a) => a.map((c) => lin(c)), HAZE = col('#c4dcfa', '#3a160c', '#0c1448'), SUN = col('#eef4ff', '#ff8c38', '#6c80e8'), WALL = col('#e4ecf4', '#6a3420', '#30386c'), FLOOR = col('#fff8ee', '#8a4c34', '#54508c'), c = new THREE.Color();
    const C = new THREE.Vector3(), P = new THREE.Vector3(), O = new THREE.Vector3(), from = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    let p = 0, wide = 0, fin = 0, near0 = 0;
    return (t, w, { sun, rim, haze, bloom, scene, camera, ball: b, dt }) => {
      const near = 1 - ease(7, 12, Math.hypot(b.position.x - POT[0], b.position.z - POT[1])); wide += (near * ease(6, 8, b.position.y) - wide) * 0.04; narrow = camera.aspect < 1;
      const fov = w.done ? 34 + (narrow ? 14 : 0) : 30 + 9 * wide; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      // クリアしたら、皿の手前の低い所から扉を見る。面はゆっくり回るので、向きを合わせる
      if (w.done) {
        if (!fin) { from.copy(camera.position); near0 = camera.near; }
        fin = Math.min(1, fin + Math.max(0.004, (dt || 0.016) / 2.4));
        const k = ease(0, 1, fin), far = narrow ? 1.3 : 1, at = (v, x, y, z) => v.set(x - b.position.x, y - b.position.y, z - b.position.z).applyAxisAngle(Y, w.yaw);
        at(C, 34 + 12 * far, 4.8 + 4.6 * far, 44.6 + 1.6 * far); at(P, 32, 6, 45);
        camera.position.lerpVectors(from, C, k); camera.near = 1; camera.lookAt(O.set(0, 0, 0).lerp(P, k)); camera.updateProjectionMatrix();
      } else if (fin) { fin = 0; camera.position.copy(from); camera.near = near0; camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); }
      clock.value = t; let best = 1e9, to = 0; for (const [x, z, k] of ROUTE) { const d = (x - b.position.x) ** 2 + (z - b.position.z) ** 2; if (d < best) { best = d; to = k; } }
      p += (to - p) * Math.min(1, Math.max(0.02, (dt || 0.016) * 1.4));
      const i = Math.min(1, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f), tone = (out, a) => out.copy(c.copy(a[i]).lerp(a[i + 1], f));
      tone(haze.color, HAZE); tone(sun.color, SUN); if (tint.wall) { tone(tint.wall.color, WALL); tone(tint.floor.color, FLOOR); tint.beam.opacity = 0.34 * Math.max(0, 1 - p * 1.6); }
      sun.intensity = at([2.7, 2, 1.25]); if (rim) rim.intensity = at([1.6, 0.9, 1.6]); if (scene) scene.environmentIntensity = at([0.8, 0.45, 0.32]); if (bloom) bloom.strength = at([0.2, 0.22, 0.5]);
    };
  })(),
  build(kit) {
    for (const make of [backdrop, larder, market, chopping, pasta, sinkArea, range, stockpot, tower, counters, dining]) { const g = new THREE.Group(); make(g, kit); kit.group.add(g);
      // 影の描画を軽くする。小物の群れと、床の近くに収まる物は影を落とさない
      g.traverse((o) => { if (!o.isMesh || !o.castShadow) return; o.geometry.computeBoundingBox(); if (o.isInstancedMesh || o.position.y + o.geometry.boundingBox.max.y < 8) o.castShadow = false; });
    }
  },
};
