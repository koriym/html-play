// 「年に二度の朝日」の見た目。星の夜の大河から岩の神殿の奥まで。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const O = new THREE.Object3D();
const mat4 = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(mat4(p, r, s));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// 小さい丸みは見えないので四角にして三角形を節約
const soft = (w, h, d, r = 0.1) => r <= 0.1 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (r0, r1, h, n = 14) => new THREE.CylinderGeometry(r0, r1, h, n);
const orb = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 12);
const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = lin(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
const joined = (list, m, shadow = true) => mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m, shadow);
const many = (g, m, list, shadow = true) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, mat4(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = o.receiveShadow = shadow; o.frustumCulled = false; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const made = {};
const once = (k, f) => (made[k] ||= f());

// ───── 絵
const speck = (g, s, r, n, a = 0.14) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,240,210,${r() * a})` : `rgba(60,30,10,${r() * a})`; const q = 1 + r() * 4; g.fillRect(r() * s, r() * s, q, q); } };
const slabTex = (k, base, joint, n) => once('slab-' + k, () => canvasTex(512, (g, s) => {
  const r = rng(k.length * 71 + 3), q = s / n; g.fillStyle = joint; g.fillRect(0, 0, s, s);
  for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
    const x = (i + (j % 2) * 0.5) * q, y = j * q;
    g.fillStyle = '#' + new THREE.Color(base).multiplyScalar(0.88 + r() * 0.22).getHexString(); g.beginPath(); g.roundRect(x + 3, y + 3, q - 6, q - 6, 10); g.fill();
    g.fillStyle = 'rgba(255,245,215,.25)'; g.fillRect(x + 8, y + 4, q - 16, 4);
  }
  speck(g, s, r, 2600);
}));
const plankTex = () => once('plank', () => canvasTex(512, (g, s) => {
  const r = rng(19); g.fillStyle = '#3a2410'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 64) { g.fillStyle = `hsl(${30 + r() * 8},${40 + r() * 15}%,${40 + r() * 14}%)`; g.fillRect(0, y + 4, s, 56); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(40,20,6,${0.15 + r() * 0.3})`; g.fillRect(r() * s, y + 6 + r() * 50, 30 + r() * 80, 2); } }
  for (let x = 30; x < s; x += 160) for (let y = 30; y < s; y += 64) { g.fillStyle = '#2a170a'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); }
}));
const bankTex = () => once('bank', () => canvasTex(512, (g, s) => {
  const r = rng(29); g.fillStyle = '#8a7448'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1500; i++) { g.strokeStyle = ['#6f8a3c', '#93a54c', '#b39a58', '#5d7632'][Math.floor(r() * 4)]; g.lineWidth = 3; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 14, y - 6 - r() * 14); g.stroke(); }
  speck(g, s, r, 1800);
}));
const sandTex = () => once('sand', () => canvasTex(512, (g, s) => {
  const r = rng(7); g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, w = 30 + r() * 70; g.strokeStyle = `rgba(120,100,70,${0.08 + r() * 0.1})`; g.lineWidth = 4 + r() * 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6 - r() * 10, x + w, y); g.stroke(); }
  speck(g, s, r, 5000, 0.3);
}));
const strataTex = () => once('strata', () => canvasTex(512, (g, s) => {
  const r = rng(11); let y = 0;
  while (y < s) { const h = 14 + r() * 40; g.fillStyle = ['#b9804c', '#a86c40', '#c99360', '#965c38', '#d2a06a'][Math.floor(r() * 5)]; g.fillRect(0, y, s, h); g.fillStyle = 'rgba(50,24,10,.4)'; g.fillRect(0, y, s, 4); for (let x = r() * 60; x < s; x += 50 + r() * 100) g.fillRect(x, y, 4, h); y += h; }
  speck(g, s, r, 3000);
}));
const reedTex = () => once('reed', () => canvasTex(256, (g, s) => {
  const r = rng(5); g.fillStyle = '#8a6f34'; g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 9) { g.fillStyle = `hsl(${40 + r() * 14},${45 + r() * 20}%,${38 + r() * 24}%)`; g.fillRect(x, 0, 7, s); }
  for (let y = 24; y < s; y += 90) { g.fillStyle = '#4a3216'; g.fillRect(0, y, s, 10); g.fillStyle = '#b4542c'; g.fillRect(0, y + 3, s, 3); }
}));
const stripeTex = () => once('stripe', () => canvasTex(128, (g, s) => { g.fillStyle = '#d9a35c'; g.fillRect(0, 0, s, s); g.fillStyle = '#8d5c34'; for (let y = 0; y < s; y += 20) g.fillRect(0, y, s, 8); speck(g, s, rng(2), 500, 0.2); }));
const halo = () => once('halo', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));

const grainTex = () => once('grain', () => canvasTex(256, (g, s) => { const r = rng(41); g.fillStyle = '#e6d2b0'; g.fillRect(0, 0, s, s); speck(g, s, r, 2600, 0.3); for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(110,70,35,.3)'; g.lineWidth = 2; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 14, y - 4 + r() * 8); g.stroke(); } }));

// 壁の絵。横向きの人と舟と鳥と記号を、この舞台だけの描き方で
const SKIN = '#a4502a', LINEN = '#f6efda', HAIR = '#1c120c', TEAL = '#1f8a8c', RED = '#b8402a', BLUE = '#245c9c', GOLD = '#e2a62c';
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const dot = (g, c, x, y, rx, ry = rx) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
const line = (g, c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
// 足もとが (0,0)、背の高さ 200 の横向きの人。顔は左を向く
const figure = (g, stride, load, dress = LINEN) => {
  const s = stride ? 26 : 10;
  line(g, SKIN, 13, [[2, -84], [-s, -44], [-s - 4, -6], [-s - 18, -4]]); line(g, SKIN, 13, [[10, -84], [s, -44], [s + 6, -6], [s - 8, -4]]);
  poly(g, dress, [[-16, -100], [22, -100], [34, -56], [2, -64], [-24, -54]]); poly(g, GOLD, [[-17, -106], [23, -106], [22, -96], [-16, -96]]);
  poly(g, SKIN, [[-28, -156], [34, -156], [18, -104], [-12, -104]]); line(g, TEAL, 9, [[-22, -154], [2, -140], [28, -154]]);
  dot(g, SKIN, 0, -176, 17, 19); poly(g, SKIN, [[-15, -180], [-24, -170], [-14, -168]]); poly(g, HAIR, [[-12, -196], [10, -198], [24, -184], [26, -152], [8, -152], [8, -176], [-6, -186], [-16, -184]]);
  dot(g, '#fff', -8, -179, 6, 3.5); dot(g, HAIR, -8, -179, 2.6); line(g, HAIR, 2.5, [[-16, -183], [2, -183]]); line(g, RED, 3, [[-20, -163], [-10, -163]]);
  if (load === 'jar') { line(g, SKIN, 10, [[-26, -152], [-44, -134], [-34, -172]]); line(g, SKIN, 10, [[32, -152], [40, -188], [14, -206]]); dot(g, RED, 0, -222, 22, 20); dot(g, RED, 0, -243, 10, 8); line(g, GOLD, 4, [[-20, -222], [20, -222]]); }
  else if (load === 'lotus') { line(g, SKIN, 10, [[-26, -152], [-42, -122], [-62, -146]]); line(g, TEAL, 5, [[-62, -146], [-66, -176]]); poly(g, BLUE, [[-66, -174], [-82, -198], [-68, -192], [-66, -204], [-60, -192], [-50, -198]]); line(g, SKIN, 10, [[32, -152], [36, -120], [30, -96]]); }
  else { line(g, SKIN, 10, [[-26, -152], [-40, -124], [-56, -118]]); line(g, SKIN, 10, [[32, -152], [40, -120], [36, -94]]); line(g, GOLD, 6, [[-58, -196], [-52, 0]]); }
};
const ibisDraw = (g, up) => {
  dot(g, LINEN, 0, -52, 30, 18); poly(g, HAIR, [[20, -60], [52, -38], [18, -44]]); line(g, HAIR, 8, [[-22, -58], [-34, -86], [-30, -100]]); dot(g, HAIR, -30, -103, 9); line(g, HAIR, 5, [[-36, -102], [-58, -92], [-62, -80]]);
  line(g, HAIR, 4, [[-6, -36], [-12, -2], [-22, 0]]); line(g, HAIR, 4, [[8, -36], [12, -2], [2, 0]]); if (up) poly(g, LINEN, [[-10, -58], [30, -108], [22, -56]]);
};
const boatDraw = (g, w) => {
  g.fillStyle = '#9a6a24'; g.beginPath(); g.moveTo(-w / 2, -44); g.quadraticCurveTo(0, 20, w / 2, -44); g.lineTo(w / 2 + 14, -78); g.quadraticCurveTo(w / 2 - 20, -34, 0, -28); g.quadraticCurveTo(-w / 2 + 20, -34, -w / 2 - 14, -78); g.fill();
  line(g, HAIR, 5, [[0, -30], [0, -168]]); poly(g, LINEN, [[6, -164], [70, -150], [62, -74], [6, -66]]); for (let y = -146; y < -74; y += 18) line(g, RED, 3, [[8, y - 4], [64, y]]);
  for (const x of [-w * 0.3, -w * 0.14, w * 0.28]) { dot(g, SKIN, x, -66, 9); poly(g, HAIR, [[x - 8, -74], [x + 10, -74], [x + 10, -60]]); poly(g, SKIN, [[x - 12, -56], [x + 12, -56], [x + 6, -32], [x - 6, -32]]); line(g, '#5a3a14', 5, [[x - 16, -48], [x - 44, 14]]); }
};
// 意味のない、絵の形の記号
const sign = (g, k, x, y) => {
  g.save(); g.translate(x, y);
  if (k === 0) dot(g, RED, 0, 0, 9); else if (k === 1) for (const d of [-6, 6]) line(g, BLUE, 3, [[-12, d], [-6, d - 5], [0, d], [6, d - 5], [12, d]]);
  else if (k === 2) poly(g, TEAL, [[-10, 10], [0, -11], [10, 10]]); else if (k === 3) { dot(g, HAIR, 0, 2, 11, 6); dot(g, HAIR, -9, -6, 5); line(g, HAIR, 2, [[2, 8], [2, 13]]); }
  else if (k === 4) { g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.arc(0, -4, 7, 0, TAU); g.moveTo(0, 3); g.lineTo(0, 14); g.stroke(); } else { line(g, HAIR, 3, [[-9, -10], [-9, 11]]); line(g, RED, 3, [[2, -10], [10, -4], [2, 3], [10, 11]]); }
  g.restore();
};
const PW = 2048, PH = 384;
const mural = (faded) => once('mural-' + faded, () => {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d'), r = rng(23);
  g.fillStyle = '#ecd296'; g.fillRect(0, 0, PW, PH);
  for (let x = 0; x < PW; x += 32) { g.fillStyle = [BLUE, GOLD, RED, TEAL][(x / 32) % 4]; g.fillRect(x + 2, 6, 28, 20); g.fillRect(x + 2, PH - 20, 28, 14); }
  line(g, HAIR, 5, [[0, 32], [PW, 32]]); line(g, HAIR, 5, [[0, PH - 26], [PW, PH - 26]]); line(g, HAIR, 3, [[0, 112], [PW, 112]]);
  for (let x = 20; x < PW; x += 40) { sign(g, Math.floor(r() * 6), x, 56); sign(g, Math.floor(r() * 6), x, 90); }
  for (let x = 250; x < PW; x += 512) { g.fillStyle = 'rgba(160,90,30,.18)'; g.fillRect(x - 40, 34, 80, 76); for (let i = 0; i < 6; i++) sign(g, (i + x) % 6, x - 20 + (i % 2) * 40, 48 + Math.floor(i / 2) * 26); }
  // 舟、パピルス、供え物を運ぶ人
  const at = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); };
  for (const x of [330, 1420]) { for (let y = 344; y <= 354; y += 10) line(g, BLUE, 4, Array.from({ length: 24 }, (_, i) => [x - 190 + i * 16, y + (i % 2) * 7])); at(x, 340, 1.2, () => boatDraw(g, 250)); }
  for (const x of [620, 1700, 1960]) for (let i = 0; i < 7; i++) { const u = x - 54 + i * 18, h = 120 + r() * 80; line(g, '#3d7a3c', 5, [[u, PH - 28], [u + (i - 3) * 5, PH - 28 - h]]); for (let j = -2; j <= 2; j++) line(g, '#5c9a44', 3, [[u + (i - 3) * 5, PH - 28 - h], [u + (i - 3) * 5 + j * 11, PH - 50 - h + Math.abs(j) * 5]]); }
  [['jar', 90], ['lotus', 760], [null, 880], ['jar', 1000], ['lotus', 1140], [null, 1590], ['jar', 1850]].forEach(([load, x], i) => at(x, PH - 30, 1.02, () => figure(g, i % 2, load, i % 3 ? LINEN : '#e8b890')));
  at(640, 210, 0.8, () => ibisDraw(g, true)); at(1760, 190, 0.8, () => ibisDraw(g, true));
  speck(g, PW, r, 9000, 0.12);
  if (faded) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, PW, PH); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8c7458'; g.fillRect(0, 0, PW, PH); g.globalCompositeOperation = 'source-over'; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});
const sheetOf = (k, w, h, draw) => once('sp-' + k, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
const vaultTex = () => sheetOf('vault', 1024, 512, (g) => {
  const r = rng(61), q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#060c38'); q.addColorStop(0.7, '#1c3a8c'); q.addColorStop(1, '#e89038');
  g.save(); g.beginPath(); g.ellipse(512, 512, 500, 500, 0, Math.PI, 0); g.clip(); g.fillStyle = q; g.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) { const x = i * 68 + (j % 2) * 34 + (r() - 0.5) * 12, y = 34 + j * 56 + (r() - 0.5) * 12, a = 7 + r() * 7; g.fillStyle = '#ffd766'; g.beginPath(); for (let k = 0; k < 10; k++) { const t = k / 10 * TAU - Math.PI / 2, d = k % 2 ? a * 0.34 : a; g.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d); } g.fill(); }
  const glow = g.createRadialGradient(512, 330, 20, 512, 330, 300); glow.addColorStop(0, 'rgba(255,220,120,.9)'); glow.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = glow; g.fillRect(0, 0, 1024, 512);
  g.lineWidth = 16; for (const [a, c] of [[486, GOLD], [468, '#2aa8a0'], [452, RED]]) { g.strokeStyle = c; g.beginPath(); g.ellipse(512, 512, a, a, 0, Math.PI, 0); g.stroke(); }
  // 下の端は空に溶かす
  g.globalCompositeOperation = 'destination-out'; const fade = g.createLinearGradient(0, 390, 0, 512); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fade; g.fillRect(0, 380, 1024, 132);
  g.restore();
});
const sunBoatTex = () => sheetOf('sunboat', 1024, 768, (g) => {
  g.save(); g.translate(512, 560); g.scale(2.5, 2.5); boatDraw(g, 250); g.restore();
  dot(g, '#c8381c', 512, 180, 100); dot(g, '#ff9a2c', 512, 180, 84); dot(g, '#ffe27a', 512, 180, 52);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) poly(g, [GOLD, '#2aa8a0', RED][i % 3], [[512 + s * (96 + i * 8), 160 + i * 13], [512 + s * (370 - i * 22), 120 + i * 26], [512 + s * (106 + i * 6), 176 + i * 13]]);
});


// ───── 材質
const std = (k, o) => once('m-' + k, () => new THREE.MeshStandardMaterial(o));
const M = {
  plain: () => std('plain', { roughness: 0.85, vertexColors: true }),
  stone: () => std('stone', { map: strataTex(), roughness: 0.9, vertexColors: true }),
  block: () => std('block', { map: grainTex(), roughness: 0.92, vertexColors: true }),
  statue: () => std('statue', { map: slabTex('statue', '#eab97c', '#c08a54', 3), roughness: 0.82, vertexColors: true }),
  nemes: () => std('nemes', { map: stripeTex(), roughness: 0.8 }),
  reed: () => std('reed', { map: reedTex(), roughness: 0.8, vertexColors: true }),
  wood: () => std('wood', { map: plankTex(), roughness: 0.75, vertexColors: true }),
  leaf: () => std('leaf', { roughness: 0.7, vertexColors: true, side: THREE.DoubleSide }),
  gold: () => std('gold', { color: '#f0bc48', roughness: 0.28, metalness: 0.8, emissive: lin('#7a4a08'), emissiveIntensity: 0.5 }),
  hippo: () => std('hippo', { roughness: 0.55, vertexColors: true }),
};
const glow = (k, color, a) => once('glow-' + k, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
const sprite = (p, size, color, a = 0.8) => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false }))); o.position.set(...p); o.scale.setScalar(size); return o; };

// ───── 地形
const wave = (x, z) => Math.sin(x * 0.37 + z * 0.21) * 0.5 + Math.sin(x * 0.13 - z * 0.44 + 2) * 0.35 + Math.sin(x * 0.9 + z * 0.7) * 0.15;
const height = (x, z) => {
  if (x > 36 && z > 30) return mix(0.3, -0.9, smooth(Math.min(x - 36, z - 30) / 2.5)) + (z > 66 ? smooth((z - 66) / 8) * 3 : 0);
  let h = 0.25 + Math.max(0, wave(x, z)) * 0.35;
  if (x >= 34 && x <= 42.5 && z > 21.5 && z < 29.5) h = 0.2 + clamp((41 - x) / 6) * 1.4;
  // 神殿の下の岩の斜面
  const foot = smooth((30 - x) / 6) * mix(4.3, 0.3, clamp((z - 18.5) / 9));
  const near = z < 24 && x < 37 ? mix(4.2, 0.3, clamp((z - 19) / 8)) * smooth((37 - x) / 4) : 0;
  h = Math.max(h, z > 13 ? Math.max(foot, x < 36 && x > 33 ? Math.min(near, 2.2) : Math.min(near, z > 21 ? 2.4 : 3.6)) : 0);
  if (x > 28 && x < 34.5 && z > 18.5 && z < 23.5) h = Math.min(h, mix(3.6, 2.2, (z - 18.5) / 5));
  if (z <= 13.2 && x < 40) {
    const side = smooth((40 - x) / 5), back = x < 24 ? 7.4 + smooth((12 - z) / 9) * 4 : mix(4.4, 12.5, smooth((10.4 - z) / 1.6));
    h = Math.max(h, back * side + (z < 8 || x < 23 ? wave(x * 1.7, z * 1.7) * 0.8 : 0));
  }
  if (x < 3) h = Math.max(h, z < 24 ? mix(4.4, 12, smooth((3 - x) / 3)) + wave(x * 2, z) * 0.7 : h);
  if (x > 3 && x < 8.5 && z > 13.4 && z < 19) h = Math.min(h, 4.2);
  return h;
};
const ground = (group) => {
  const x0 = -30, x1 = 100, z0 = -26, z1 = 86, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), c = new THREE.Color(), r = rng(8);
  const SILT = lin('#3f4a34'), SAND = lin('#d4bc94'), ROCK = lin('#a07460'), PALE = lin('#bc9878'), GREEN = lin('#6d7a3a'), WHITE = lin('#f4f0e6'), FIELD = [lin('#4f9a30'), lin('#7cba3c'), lin('#356e2c')];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = height(x, z); p.setY(i, h); uv.setXY(i, x / 9, z / 9);
    if (h < 0) c.copy(SILT);
    else { c.copy(SAND).lerp(ROCK, smooth((h - 1.4) / 2.4)).lerp(PALE, h > 3 ? 0.5 + 0.5 * Math.sin(h * 4.2) : 0); if (z > 27 && x > 30) c.lerp(GREEN, smooth((z - 27) / 3) * smooth((x - 30) / 6) * 0.8); }
    const area = (ax, bx, az, bz) => smooth((x - ax) / 2 + 0.5) * smooth((bx - x) / 2 + 0.5) * smooth((z - az) / 2 + 0.5) * smooth((bz - z) / 2 + 0.5);
    if (h >= 0) {
      c.multiplyScalar(1 + 0.13 * Math.sin(x * 0.55 - z * 0.27 + wave(x * 0.4, z * 0.4) * 4) ** 3);
      c.lerp(WHITE, area(36.5, 58, 12, 30));
      c.lerp(FIELD[(Math.floor(x / 2.6) * 2 + Math.floor(z / 2.1) + 90) % 3], area(20, 36.2, 21.5, 36));
    }
    c.multiplyScalar(0.92 + r() * 0.16 + wave(x * 0.6, z * 0.6) * 0.07); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = mesh(g, std('ground', { map: sandTex(), roughness: 0.96, vertexColors: true })); m.castShadow = false; group.add(m);
};

// ───── 部品
// 四角い座に座る像。細かな顔立ちは作らず、静かな形だけにする
const statue = (stone, cloth) => {
  const tone = '#ffffff', dim = '#8d7460', add = (g, p, r, s, c = tone) => stone.push(paint(put(g, p, r, s), c));
  add(soft(2.4, 1.5, 1.7, 0.16), [0, 0.75, -0.35]); add(soft(2.55, 0.22, 1.85, 0.08), [0, 1.52, -0.35]); add(soft(2.0, 5.0, 0.5, 0.2), [0, 2.5, -1.15], null, null, '#d8b898');
  for (const s of [-1, 1]) {
    add(cap(0.29, 1.3), [s * 0.45, 0.95, 0.82]); add(soft(0.56, 0.3, 0.85, 0.14), [s * 0.45, 0.16, 1.05]);
    add(cap(0.33, 0.95), [s * 0.45, 1.82, 0.25], [Math.PI / 2, 0, 0]);
    add(cap(0.22, 0.95), [s * 0.95, 3.1, -0.32], [0, 0, s * 0.07]); add(cap(0.18, 0.9), [s * 0.88, 2.3, 0.1], [1.12, 0, -s * 0.14]); add(soft(0.34, 0.17, 0.5, 0.08), [s * 0.66, 2.1, 0.66]);
  }
  add(soft(1.55, 0.5, 1.0, 0.2), [0, 1.98, -0.3]); add(soft(0.55, 0.9, 0.16, 0.06), [0, 1.5, 0.78], null, null, '#f4dcbc');
  add(lathe([[0.02, 0], [0.56, 0.02], [0.52, 0.45], [0.66, 0.95], [0.8, 1.45], [0.62, 1.66], [0.02, 1.7]]), [0, 2.05, -0.45], null, [1, 1, 0.62]);
  add(cap(0.27, 1.25), [0, 3.55, -0.45], [0, 0, Math.PI / 2]); add(lathe([[0.02, 0], [0.62, 0.03], [0.72, 0.1], [0.02, 0.18]]), [0, 3.62, -0.3], null, [1, 1, 0.75], '#d8b898');
  add(cyl(0.24, 0.27, 0.4), [0, 3.95, -0.32]); add(orb(0.5, 24, 18), [0, 4.45, -0.24], null, [0.92, 1.05, 0.88]);
  add(new THREE.ConeGeometry(0.09, 0.26, 6), [0, 4.42, 0.24], [-0.25, 0, 0]);
  for (const s of [-1, 1]) { add(soft(0.2, 0.035, 0.05, 0.015), [s * 0.18, 4.55, 0.19], null, null, dim); add(orb(0.1, 8, 6), [s * 0.49, 4.42, -0.26], null, [0.4, 1, 0.8]); }
  add(soft(0.24, 0.045, 0.06, 0.02), [0, 4.2, 0.18], null, null, dim);
  add(cyl(0.12, 0.08, 0.5, 8), [0, 3.82, 0.12], [0.12, 0, 0], null, '#d8b898');
  add(cyl(0.36, 0.44, 0.75, 20), [0, 5.32, -0.3]); add(orb(0.3, 16, 10), [0, 5.75, -0.32], null, [1, 1.3, 1]); add(cap(0.05, 0.2), [0, 5.05, 0.2]);
  cloth.push(put(cyl(0.53, 0.95, 1.15, 20), [0, 4.35, -0.5], null, [1, 1, 0.5]), put(orb(0.54, 20, 10), [0, 4.74, -0.28], null, [1, 0.55, 0.95]));
  for (const s of [-1, 1]) cloth.push(put(soft(0.34, 0.9, 0.16, 0.07), [s * 0.46, 3.55, 0.02], [-0.08, 0, s * 0.05]));
};
const statues = (at, k = 1, yaw = 0, tint) => {
  const stone = [], cloth = []; statue(stone, cloth);
  const g = new THREE.Group(), a = joined(stone, tint ? tint[0] : M.statue()), b = joined(cloth.map((q) => q), tint ? tint[1] : M.nemes()); g.add(a, b); g.position.set(...at); g.scale.setScalar(k); g.rotation.y = yaw; return g;
};
// 頭 (0,0.95,0) の小さな働く人。麻の腰布
const worker = (skin = '#a85a32') => {
  const l = [];
  for (const s of [-1, 1]) { l.push(paint(put(cap(0.075, 0.34), [0, 0.26, s * 0.1], [0, 0, s * 0.25]), skin)); l.push(paint(put(cap(0.055, 0.36), [-0.16, 0.66, s * 0.2], [0, 0, 1.15]), skin)); }
  l.push(paint(put(cyl(0.13, 0.22, 0.3, 12), [0, 0.52, 0]), '#f2e8cc'), paint(put(cap(0.15, 0.2), [-0.03, 0.78, 0], [0, 0, 0.18]), skin), paint(put(orb(0.13, 8, 6), [-0.1, 1.06, 0]), skin), paint(put(orb(0.145, 8, 6), [-0.07, 1.09, 0], null, [1, 0.9, 1.05]), '#24160e'));
  return joined(l, M.plain());
};
const palmLeaf = () => once('leafg', () => {
  const v = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a), P = (u, w, y) => v.push(c * u - s * w, y, s * u + c * w); for (const k of [-1, 1]) for (let j = 0; j < 5; j++) { const u0 = j * 0.34, u1 = u0 + 0.34, y = (u) => u * 0.75 - u * u * 0.42, q = (u) => 0.3 * Math.sin(Math.PI * (u / 1.75)) * k + 0.01 * k; P(u0, 0, y(u0)); P(u1, 0, y(u1)); P(u1 + 0.14, q(u1), y(u1) - 0.1); P(u0, 0, y(u0)); P(u1 + 0.14, q(u1), y(u1) - 0.1); P(u0 + 0.14, q(u0), y(u0) - 0.1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(v.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); return paint(g, '#ffffff');
});
const umbel = () => once('umbel', () => {
  const l = [paint(put(cyl(0.022, 0.035, 1, 5), [0, 0.5, 0]), '#7a9a40')];
  for (let i = 0; i < 11; i++) { const a = i * 2.4, t = 0.25 + (i % 4) * 0.24; l.push(paint(put(new THREE.ConeGeometry(0.014, 0.42, 3), [Math.sin(t) * Math.cos(a) * 0.2, 1 + Math.cos(t) * 0.2, Math.sin(t) * Math.sin(a) * 0.2], [Math.sin(a) * t, 0, -Math.cos(a) * t]), i % 3 ? '#b8cc5c' : '#e2d68a')); }
  return mergeGeometries(l.map((g) => g.toNonIndexed()));
});

const STATE = {};
export default {
  ground: -1.2, dust: [0.25, 0.05, '#ffe2a8'],
  floor: { main: ['#e8cf9a', '#dcc08a'], table: ['#f2dcb0', '#dcc090'], lawn: ['#f0e8c8', '#d8d0a8'], bed: ['#8c8494', '#827a8a'], straw: ['#f6dfae', '#e6cc96'], floor: ['#ffe4b4', '#ecc890'], wall: ['#d8a870', '#c0905c'] },
  rail: { color: '#b97a42', roughness: 0.75 }, trim: null, skirt: true, thick: 0.6,
  mat(k) {
    const map = k === 'table' ? plankTex() : k === 'lawn' ? bankTex() : k === 'wall' ? slabTex('hall', '#f2d8a8', '#8a5c34', 4) : k === 'floor' ? slabTex('court', '#f6e2b6', '#9a7044', 3) : slabTex('quarry', '#f0d8a0', '#a07c48', 4);
    return std('f-' + k, { map, roughness: 0.85, vertexColors: true });
  },
  side(k) { return std('s-' + k, { map: k === 'table' ? reedTex() : strataTex(), roughness: 0.92, side: THREE.DoubleSide }); },
  sky(g, W, H) { g.fillStyle = '#0a1030'; g.fillRect(0, 0, W, H); },
  goal(G, kit) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    g.add(joined([paint(put(cyl(1.3, 1.45, 0.12, 40), [x, G.h - 0.035, z]), '#f4d8a0'), paint(put(new THREE.TorusGeometry(1.0, 0.06, 8, 48), [x, G.h + 0.02, z], [Math.PI / 2, 0, 0]), '#1f8a8c'), paint(put(cyl(0.45, 0.45, 0.02, 32), [x, G.h + 0.03, z]), '#e8922c')], M.plain()));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.add(mesh(put(box(0.36, 0.02, 0.07), [x + Math.cos(a) * 0.72, G.h + 0.03, z + Math.sin(a) * 0.72], [0, -a, 0]), M.gold())); }
    return g;
  },
  mover(m, kit) {
    const { anim, base: group } = kit, g = new THREE.Group();
    if (m.type !== 'tray') return null;
    if (m.skin === 'reed') { // 葦の舟
      const hull = [], deck = [];
      for (const s of [-1, 1]) {
        hull.push(paint(put(cap(0.3, 2.5), [0, -0.36, s * 0.8], [0, 0, Math.PI / 2]), '#e8c878'));
        const curve = new THREE.CatmullRomCurve3([[1.45, -0.36], [2.05, -0.14], [2.35, 0.34], [2.22, 0.78]].map(([x, y]) => new THREE.Vector3(x * s, y, 0)));
        hull.push(paint(new THREE.TubeGeometry(curve, 16, 0.25, 10), '#dcb864'), paint(put(orb(0.3), [s * 2.22, 0.84, 0], null, [0.8, 1.1, 0.8]), '#4c8a48'));
        for (const x of [-0.95, 0.95]) hull.push(paint(put(new THREE.TorusGeometry(0.31, 0.04, 6, 20), [x, -0.36, s * 0.8], [0, Math.PI / 2, 0]), '#b4542c'));
        deck.push(paint(put(cap(0.09, 2.0), [0, 0.02, s * 1.02], [0, 0, Math.PI / 2]), '#f4dc94'));
      }
      hull.push(paint(put(soft(3.1, 0.3, 1.5, 0.14), [0, -0.3, 0]), '#c8a458'));
      deck.push(paint(put(soft(1.92, 0.16, 1.92, 0.05), [0, -0.085, 0]), '#e4c47c'));
      deck.push(paint(put(cyl(0.05, 0.07, 3.0, 8), [-0.2, 1.3, -1.12]), '#8a5c30'), paint(put(cyl(0.035, 0.035, 1.6, 6), [-0.2, 2.6, -1.12], [0, 0, Math.PI / 2]), '#8a5c30'));
      g.add(joined(hull, M.reed()), joined(deck, M.reed()));
      const sail = new THREE.PlaneGeometry(1.5, 1.6, 10, 6), sp = sail.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, -0.3 * Math.cos(sp.getX(i) / 1.5 * Math.PI)); sail.computeVertexNormals();
      const sm = mesh(sail, std('sail', { color: '#f6ead0', roughness: 0.9, side: THREE.DoubleSide, map: stripeTex() })); sm.position.set(-0.2, 1.75, -1.0); g.add(sm);
      const lamp = mesh(orb(0.14), std('lamp', { color: '#402008', emissive: lin('#ffb24a'), emissiveIntensity: 3 })); lamp.position.set(-2.2, 1.12, 0); g.add(lamp, sprite([-2.2, 1.12, 0], 2.4, '#ff9a3c', 0.55));
      anim.push((t) => { g.position.set(m.px, m.py + Math.sin(t * 1.7) * 0.025, m.pz); });
    } else if (m.skin === 'sled') { // 丸太に乗せた巨石と、綱を引く人
      const rock = [paint(put(soft(1.9, 0.98, 1.9, 0.09), [0, -0.5, 0]), '#ffe0b0')], wood = [];
      for (const s of [-1, 1]) wood.push(paint(put(soft(2.6, 0.2, 0.24, 0.08), [-0.1, -1.04, s * 0.72]), '#b88858'), paint(put(cap(0.12, 0.3), [-1.45, -0.92, s * 0.72], [0, 0, 0.9]), '#b88858'));
      for (const x of [-0.6, 0.55]) rock.push(paint(put(box(0.08, 1.0, 1.94), [x, -0.51, 0]), '#8a6438'));
      g.add(joined(rock, M.block()), joined(wood, M.wood()));
      const logs = Array.from({ length: 9 }, (_, i) => { const x = 34.6 + i * 0.85, o = mesh(mergeGeometries([paint(put(cyl(0.12, 0.12, 2.7, 10), [0, 0, 0], [Math.PI / 2, 0, 0]), '#a87848'), paint(put(box(0.05, 0.25, 2.72), [0, 0, 0]), '#6a4424')].map((q) => q.toNonIndexed())), M.wood()); o.position.set(x, 0.32 + clamp((41 - x) / 6) * 1.4, 25.5); group.add(o); return o; });
      const rope = [-1, 1].map((s) => { const o = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), std('rope', { color: '#d8b47c', roughness: 1 })); group.add(o); return { o, s }; });
      const men = [];
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const o = worker(i ? '#9a4c28' : '#b4683c'); group.add(o); men.push({ o, s, i }); }
      const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      anim.push((t) => {
        g.position.set(m.px, m.py, m.pz); logs.forEach((o) => { o.rotation.z = -m.px * 8; });
        const go = m.going ? 1 : 0;
        for (const { o, s, i } of men) { const x = m.px - 2 - i * 0.95; o.position.set(x, mix(3, m.py - 1.3, clamp((x - 34) / 1.5)), m.pz + s * 1.35); o.rotation.z = go * (0.22 + Math.sin(t * 5 + i) * 0.1); }
        for (const { o, s } of rope) { const last = men.find((q) => q.s === s && q.i === 1).o.position; a.set(m.px - 1.2, m.py - 0.9, m.pz + s * 0.78); b.set(last.x, last.y + 0.66, last.z); o.position.lerpVectors(a, b, 0.5); o.quaternion.setFromUnitVectors(up, b.sub(a).clone().normalize()); o.scale.y = o.position.distanceTo(a) * 2; }
      });
    } else { // はねつるべ
      const deck = [paint(put(soft(1.9, 0.16, 1.9, 0.05), [0, -0.085, 0]), '#d8a868')];
      for (const x of [-0.95, 0.95]) { deck.push(paint(put(cyl(0.05, 0.05, 0.7, 8), [x, 0.2, 0]), '#8a5c30'), paint(put(cyl(0.025, 0.025, 1.9, 6), [x * 0.52, 1.25, 0], [0, 0, x * 0.5]), '#e0c088')); }
      g.add(joined(deck, M.wood()));
      const post = [paint(put(soft(0.7, 3.4, 0.7, 0.2), [28.9, 3.6, 21]), '#d8a878'), paint(put(soft(1.0, 0.35, 1.0, 0.14), [28.9, 2.1, 21]), '#a87850')];
      group.add(joined(post, M.stone()));
      const beam = new THREE.Group(); beam.position.set(28.9, 6.4, 21); group.add(beam);
      const pole = mesh(put(cyl(0.11, 0.14, 1, 8), [0, 0.5, 0]), std('pole', { color: '#8a5c30', roughness: 0.8 })), weight = mesh(orb(0.62), std('mud', { color: '#8a5a3a', roughness: 1 })), tail = mesh(put(cyl(0.11, 0.11, 1.6, 8), [0, 0.8, 0]), pole.material), line0 = mesh(cyl(0.035, 0.035, 1, 5), std('rope', { color: '#d8b47c', roughness: 1 }));
      beam.add(pole, tail); group.add(weight, line0);
      const tip = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      anim.push(() => {
        g.position.set(m.px, m.py, m.pz);
        tip.set(m.px, m.py + 3.9, m.pz); dir.copy(tip).sub(beam.position); const n = dir.length(); dir.normalize();
        pole.quaternion.setFromUnitVectors(up, dir); pole.scale.y = n; tail.quaternion.setFromUnitVectors(up, dir.clone().negate()); weight.position.copy(beam.position).addScaledVector(dir, -1.7);
        line0.position.set(m.px, m.py + 2.95, m.pz); line0.scale.y = 1.9;
      });
    }
    return g;
  },
  build(kit) {
    const { group, anim } = kit, r = rng(97), add = (...o) => group.add(...o), world = kit.world;
    const front = () => world.st?.front ?? 26;
    ground(group);
    this.courtInlay(kit.group); this.lands(kit); this.farShore(kit); this.dome(kit); this.river(kit); this.hippo(kit); this.quarry(kit); this.temple(kit); this.hall(kit, front); this.sanctuary(kit, front); this.plants(kit, r); this.forecourt(kit.group, r);
    // 小物の影は見分けがつかないので省き、描画回数と三角形を抑える
    group.updateMatrixWorld(true);
    group.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.castShadow) return; o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * o.scale.x < 1.6) o.castShadow = false; });
    // 崖と斜面の岩。面の平らさを割る
    const rock = new THREE.IcosahedronGeometry(1, 0), rp = rock.attributes.position; for (let i = 0; i < rp.count; i++) { const k = 1 + 0.22 * Math.sin(rp.getX(i) * 7 + rp.getY(i) * 5 + rp.getZ(i) * 9); rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k); } rock.computeVertexNormals();
    const list = [];
    const busy = (x, z) => (x > 3 && x < 36 && z > 9.8 && z < 19.6) || (x > 27 && x < 51 && z > 19 && z < 30) || (x > 42 && x < 66 && z > 29 && z < 48);
    for (let i = 0; i < 1400 && list.length < 420; i++) {
      const x = -20 + r() * 90, z = -16 + r() * 62, h = height(x, z); if (busy(x, z) || h < 0 || (x > 36 && z > 30)) continue;
      const k = 0.16 + r() ** 3 * (h > 3 ? 1.1 : 0.5); list.push({ p: [x, h + k * 0.15, z], r: [r() * 3, r() * 3, r() * 3], s: [k * (1 + r() * 0.6), k * 0.7, k], c: ['#ffe0b8', '#d8a878', '#f4c890'][i % 3] });
    }
    add(many(rock, std('rocks', { map: strataTex(), roughness: 0.95 }), list));
    // 暗い所でも玉を見失わないように、縁に細い光
    const rim = fx(new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0.3 } },
      vertexShader: 'varying vec3 n, e; void main(){ n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position,1.0); e = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform float a; varying vec3 n, e; void main(){ float d = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(vec3(1.0,0.86,0.5), smoothstep(0.0, 0.3, d) * pow(1.0 - d, 1.6) * a); }',
    })));
    rim.frustumCulled = false; add(rim); STATE.rim = rim;
  },
  dome(kit) {
    const d = fx(new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: lin('#060a24') }, low: { value: lin('#1c2660') }, star: { value: 1 }, time: { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, low; uniform float star, time; varying vec3 p;
        float h(vec3 q){ return fract(sin(dot(q, vec3(12.98,78.23,37.7))) * 43758.54); }
        void main(){
          vec3 d = normalize(p); vec3 c = mix(low, top, smoothstep(-0.7, 0.2, d.y));
          vec3 q = d * 120.0, i = floor(q); float s = step(0.985, h(i)) * smoothstep(0.45, 0.1, length(fract(q) - 0.5));
          c += vec3(0.9,0.93,1.0) * s * star * (0.6 + 0.4 * sin(time * 3.0 + h(i) * 40.0));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    })));
    d.renderOrder = -10; d.frustumCulled = false; kit.group.add(d); STATE.dome = d;
    STATE.water = kit.base.children.filter((o) => o.material?.uniforms?.shallow);
  },
  river(kit) {
    const { group, anim } = kit, r = rng(5), add = (...o) => group.add(...o);
    // 船着き場の杭と水がめ
    const posts = [], jars = [];
    for (const x of [60.2, 62.5, 64.8]) for (const z of [41.75, 46.25]) posts.push(paint(put(cyl(0.14, 0.17, 2.4, 8), [x, 0, z]), '#c09060'), paint(put(orb(0.18, 8, 6), [x, 1.2, z]), '#e0b878'));
    for (const [x, z, k] of [[65.8, 42.6, 1], [65.6, 43.6, 0.75], [49.4, 41.2, 0.9]]) jars.push(paint(put(lathe([[0.02, 0], [0.16, 0.04], [0.34, 0.5], [0.3, 0.82], [0.13, 1.0], [0.12, 1.12], [0.19, 1.2]]), [x, 0.45, z], null, k), '#d89060'), paint(put(new THREE.TorusGeometry(0.17, 0.035, 6, 16), [x, 0.45 + 1.2 * k, z], [Math.PI / 2, 0, 0], k), '#5a3020'));
    posts.push(paint(put(soft(1.6, 0.5, 3.6, 0.1), [65.8, 0.2, 43.6]), '#a87848'));
    add(joined(posts, M.wood()), joined(jars, M.plain()));
    // 水に映る星。夜が明けると消える
    const star = new THREE.PlaneGeometry(0.13, 0.13); star.rotateX(-Math.PI / 2);
    const sm = new THREE.MeshBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const st = fx(many(star, sm, Array.from({ length: 260 }, () => ({ p: [37 + r() * 46, 0.22, 31 + r() * 34], r: [0, Math.PI / 4, 0], s: 0.3 + r() ** 3 * 1.3 })), false)); st.renderOrder = 2; add(st);
    anim.push((t) => { sm.opacity = (STATE.night ?? 1) * (0.55 + 0.25 * Math.sin(t * 2.3)); st.visible = sm.opacity > 0.02; });
    // 水面の月の道と、対岸の村の灯
    const moon = [];
    for (let i = 0; i < 150; i++) { const u = r(), a = (r() - 0.5) * (0.6 + u * 3), b = (r() - 0.5) * 0.8; moon.push({ p: [50 - u * 3 + a * 0.7 + b * 0.7, 0.225, 50 - u * 13 - a * 0.7 + b * 0.7], r: [0, Math.PI / 4, 0], s: [0.12 + r() * 0.34, 1, 0.07] }); }
    const bar = new THREE.CircleGeometry(0.5, 8); bar.rotateX(-Math.PI / 2);
    const mm = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const path = fx(many(bar, mm, moon, false)); path.renderOrder = 2; add(path, sprite([50.4, 0.4, 50.6], 4.5, '#a8c0ff', 0.45));
    const huts = [], lights = [];
    for (let i = 0; i < 9; i++) { const x = 37 + i * 3.6 + r() * 2, z = 24.6 + r() * 2.6; if (x < 52) continue; huts.push(paint(put(soft(1.1 + r(), 0.8 + r() * 0.5, 1.1, 0.12), [x, height(x, z) + 0.4, z]), '#c8a078')); lights.push(sprite([x, height(x, z) + 0.6, z + 0.75], 1.1, '#ffa840', 0.8)); }
    add(joined(huts, M.stone()), ...lights);
    anim.push((t) => { mm.opacity = (STATE.night ?? 1) * (0.4 + 0.15 * Math.sin(t * 3.1)); path.visible = mm.opacity > 0.02; });

    // 睡蓮の葉と花
    const pads = [], flower = [];
    for (let i = 0; i < 70; i++) {
      const x = 37 + r() * 34, z = 31 + r() * 26; if ((x > 42.4 && x < 66 && z > 40 && z < 48) || (x > 42.6 && x < 48.5 && z < 42)) continue;
      pads.push({ p: [x, 0.23, z], r: [0, r() * 6, 0], s: 0.6 + r() * 0.7, c: ['#3c7a48', '#4a8c44', '#2f6a50'][i % 3] });
      if (i % 4 === 0) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, o = k % 3 === 0 ? 0.09 : 0.17; flower.push(paint(put(new THREE.ConeGeometry(0.06, 0.34, 5), [x + Math.cos(a) * o, 0.36, z + Math.sin(a) * o], [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]), i % 8 ? '#dfe4ff' : '#8ca8ff')); }
    }
    const pad = new THREE.CircleGeometry(0.34, 14, 0.3, TAU - 0.5); pad.rotateX(-Math.PI / 2);
    add(many(pad, std('pad', { roughness: 0.6, side: THREE.DoubleSide }), pads), joined(flower, M.plain()));
    // 遠くを行く帆舟
    const far = [[56, 33], [70, 50], [40, 56]].map(([x, z], i) => {
      const g = new THREE.Group(), hull = paint(put(new THREE.TorusGeometry(1.1, 0.22, 8, 20, Math.PI * 0.8), [0, 1.25, 0], [0, 0, Math.PI * 1.1], [1.3, 1, 1]), '#b88c50'), sail = paint(put(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0.55), new THREE.Vector2(0.95, 0.62), new THREE.Vector2(-0.5, 2.3)])), [0, 0, 0]), '#d8a868'), mast = paint(put(cyl(0.04, 0.04, 1.8, 6), [-0.55, 1.0, 0]), '#6a4828');
      g.add(joined([hull, sail, mast], M.leaf())); g.position.set(x, 0.05, z); g.rotation.y = 0.4; add(g, sprite([x - 1.2, 1, z], 1.8, '#ffb050', 0.6));
      return { g, x, i };
    });
    anim.push((t) => { for (const q of far) { q.g.position.x = q.x - (t * 0.12 + q.i) % 7; q.g.position.y = 0.05 + Math.sin(t + q.i * 2) * 0.05; } });
    // 丸太のふりをしているワニ
    const croc = [];
    croc.push(paint(put(cap(0.34, 1.9), [0, 0, 0], [Math.PI / 2, 0, 0], [1.1, 1, 0.55]), '#5c6a3c'), paint(put(soft(0.5, 0.22, 1.0, 0.1), [0, 0, 1.55]), '#66743e'), paint(put(new THREE.ConeGeometry(0.28, 1.4, 8), [0, -0.02, -1.85], [-Math.PI / 2, 0, 0], [1, 1, 0.5]), '#54623a'));
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) croc.push(paint(put(new THREE.ConeGeometry(0.08, 0.16, 4), [s * 0.13, 0.22, -1.1 + i * 0.25]), '#48522c'));
    for (const s of [-1, 1]) croc.push(paint(put(orb(0.13, 10, 8), [s * 0.17, 0.2, 1.05]), '#66743e'));
    const cg = new THREE.Group(); cg.add(joined(croc, M.plain())); cg.position.set(49.6, 0.22, 36.5); cg.rotation.y = -0.25; add(cg);
    const eyes = [-1, 1].map((s) => { const o = mesh(orb(0.075, 10, 8), std('croceye', { color: '#ffe23c', emissive: lin('#a07800'), emissiveIntensity: 1.2 })); o.position.set(s * 0.17, 0.3, 1.12); cg.add(o); return o; });
    anim.push((t, w) => { const near = Math.hypot(w.ball.x - 47, w.ball.z - 37) < 4; for (const o of eyes) o.scale.y += ((near && Math.sin(t * 2.2) > -0.8 ? 1 : 0.08) - o.scale.y) * 0.2; });
  },
  // 広間の下の参道: 朝日を迎える人たちと池。縦持ちの画面の下半分を受け持つ
  forecourt(group, r) {
    STATE.crowd = [];
    const stone = [], green = [], lotus = [];
    for (let i = 0; i < 16; i++) { const z = 19.4 + i * 0.6, x = 11.5 + i * 0.12; stone.push(paint(put(new THREE.BoxGeometry(2.6, 0.22, 0.56), [x, height(x, z) + 0.06, z]), i % 2 ? '#d8b888' : '#c4a070')); }
    const y = 0.55, cx = 17, cz = 30;
    for (const [w, d, dx, dz] of [[7.6, 0.5, 0, -2.3], [7.6, 0.5, 0, 2.3], [0.5, 4.1, -3.55, 0], [0.5, 4.1, 3.55, 0]]) stone.push(paint(put(new THREE.BoxGeometry(w, 0.6, d), [cx + dx, y, cz + dz]), '#e0c090'));
    stone.push(paint(put(new THREE.BoxGeometry(6.8, 0.1, 4.2), [cx, y + 0.12, cz]), '#2c8c98'));
    for (let i = 0; i < 22; i++) { const x = cx - 3 + r() * 6, z = cz - 1.7 + r() * 3.4; green.push(paint(put(cyl(0.3, 0.3, 0.04, 9), [x, y + 0.2, z]), '#3c8a48')); if (i % 3 === 0) lotus.push(paint(put(new THREE.ConeGeometry(0.18, 0.3, 7), [x, y + 0.38, z], [Math.PI, 0, 0]), i % 2 ? '#f4f0ff' : '#90a8ff')); }
    group.add(joined(stone, M.plain()), joined(green, M.leaf()), joined(lotus, M.plain()));
    for (const [x, z] of [[9, 22.5], [9.2, 24], [14.6, 23.4], [15, 25], [10, 27.6], [23, 29]]) {
      const w = worker(), arms = [-1, 1].map((k) => put(cap(0.055, 0.34), [-0.2, 1.18, k * 0.22], [0, 0, 0.55]));
      w.add(joined(arms.map((a) => paint(a, '#a85a32')), M.plain()));
      w.position.set(x, height(x, z), z); w.rotation.y = -Math.PI / 2 + (r() - 0.5) * 0.4; (STATE.crowd ??= []).push(w); group.add(w);
    }
  },
  plants(kit, r) {
    const { group } = kit, reeds = [], palms = [], trunks = [], tufts = [];
    // パピルス。道の手前側は低くして玉を隠さない
    for (let i = 0; i < 440; i++) {
      let x, z, k;
      if (i < 270) { x = 37 + r() * 6.4; z = 30.5 + r() * 11; k = 1 + r() * 1.3; }
      else if (i < 330) continue;
      else if (i < 400) { x = 47.6 + r() * 3; z = 30.5 + r() * 11; k = 0.35 + r() * 0.3; if (Math.abs(x - 49.6) < 1 && z > 34 && z < 39) continue; }
      else if (i < 460) { x = 43 + r() * 16; z = 39 + r() * 2.6; if (x < 48) continue; k = 0.7 + r() * 0.8; }
      else { x = 62 + r() * 12; z = 33 + r() * 8; k = 0.8 + r() * 1.3; }
      reeds.push({ p: [x, -0.1, z], r: [(r() - 0.5) * 0.2, r() * 6, (r() - 0.5) * 0.2], s: [k * 0.8, k, k * 0.8], c: ['#ffffff', '#d8f0a0', '#fff0b0'][i % 3] });
    }
    group.add(many(umbel(), std('papyrus', { roughness: 0.7, vertexColors: true }), reeds, false));
    for (const [x, z, h] of [[25, 34, 3.4], [34, 34.5, 3], [21, 27, 3.2], [68, 27, 3.6], [72, 33, 4.2], [58, 27.5, 2.8], [45, 12, 5], [40, 8, 4.4], [27, 30, 3], [18, 30, 4], [8, 32, 3.4], [22, 36, 4.4], [7, 23, 2.4], [17, 22.5, 2.2], [24, 25.5, 2.8], [10, 31, 3.6], [24, 31.5, 3.8]]) {
      const y0 = height(x, z), lean = (r() - 0.5) * 0.5;
      for (let j = 0; j < 8; j++) trunks.push(paint(put(cyl(0.17, 0.22, h / 8 + 0.04, 8), [x + lean * (j / 8) ** 2, y0 + (j + 0.5) * h / 8, z]), j % 2 ? '#a87850' : '#8a5c38'));
      palms.push({ p: [x + lean, y0 + h, z], r: [0, r() * 6, 0], s: 1.15, c: '#4f9440' }, { p: [x + lean, y0 + h + 0.2, z], r: [0, r() * 6, 0], s: 0.8, c: '#74b84c' });
    }
    group.add(joined(trunks, M.plain()), many(palmLeaf(), M.leaf(), palms));
    for (let i = 0; i < 900 && tufts.length < 260; i++) {
      const x = 28 + r() * 48, z = 14 + r() * 20, h = height(x, z); if ((x > 36.5 && z < 30) || h < 0.1 || h > 1.2 || (x < 51 && x > 27 && z > 20 && z < 30.5) || (z > 30 && x < 40)) continue;
      tufts.push({ p: [x, h + 0.12, z], r: [0, r() * 6, 0], s: 0.5 + r() * 0.8, c: ['#8a9a48', '#a89c50', '#6c8a3c'][i % 3] });
    }
    group.add(many(new THREE.ConeGeometry(0.22, 0.42, 5), std('tuft', { roughness: 0.9 }), tufts));
  },
  courtInlay(group) {
    const tex = sheetOf('inlay', 1024, 558, (g) => {
      g.strokeStyle = '#2a8c90'; g.lineWidth = 16; g.strokeRect(14, 14, 996, 530); g.strokeStyle = '#a8442c'; g.lineWidth = 8; g.strokeRect(34, 34, 956, 490);
      for (let x = 58; x < 980; x += 44) for (const y of [50, 508]) { dot(g, '#2a8c90', x, y, 8); dot(g, '#f4d070', x + 22, y, 5); }
      for (const s of [-1, 1]) for (let i = 0; i < 13; i++) poly(g, ['#e8b838', '#2a8c90', '#b84830'][i % 3], [[512 + s * (70 + i * 10), 244 + i * 13], [512 + s * (430 - i * 24), 196 + i * 30], [512 + s * (80 + i * 8), 258 + i * 13]]);
      dot(g, '#a8381c', 512, 280, 100); dot(g, '#f0902c', 512, 280, 82); dot(g, '#ffd86a', 512, 280, 52);
    });
    const d = fx(new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5.4), new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0.85, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
    d.rotation.x = -Math.PI / 2; d.position.set(29.5, 4.61, 16); d.receiveShadow = true; group.add(d);
  },
  // 石切り場: 白い切り口の段、石を引く列、砂ぼこり。畑: 水路と苗。床の上の絵は当たりを変えない
  lands(kit) {
    const { group, anim } = kit, r = rng(77), add = (...o) => group.add(...o);
    const top = (k, x, z, w, d, y, draw) => {
      const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: sheetOf(k, 512, 448, draw), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 })));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.006, z); m.receiveShadow = true; add(m);
    };
    top('white', 46, 25.5, 8, 7, 1.6, (g) => {
      g.fillStyle = '#eeeae0'; g.fillRect(0, 0, 512, 448);
      for (let i = 0; i < 1400; i++) dot(g, ['#fffdf6', '#d8d2c4', '#c4bcac'][i % 3], r() * 512, r() * 448, 1 + r() * 2.5);
      g.strokeStyle = '#aaa292'; g.lineWidth = 7;
      for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(0, j * 128 + 40); g.lineTo(512, j * 128 + 40); g.stroke(); for (let i = 0; i < 4; i++) { const x = i * 140 + (j % 2) * 70 + 30; g.beginPath(); g.moveTo(x, j * 128 + 40); g.lineTo(x, j * 128 + 168); g.stroke(); } }
    });
    top('field', 31, 25.5, 6, 5, 3, (g) => {
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#6aa838' : '#4c8a2c'; g.fillRect(0, i * 28, 512, 28); }
      for (let i = 0; i < 900; i++) dot(g, ['#a8d858', '#326824', '#c8e070'][i % 3], r() * 512, Math.floor(r() * 16) * 28 + 8 + r() * 10, 2 + r() * 3);
      for (const y of [140, 308]) { g.fillStyle = '#c8a070'; g.fillRect(0, y - 6, 512, 44); g.fillStyle = '#58c4dc'; g.fillRect(0, y + 2, 512, 28); for (let i = 0; i < 40; i++) dot(g, '#e8fcff', r() * 512, y + 8 + r() * 16, 2.5); }
    });
    const cut = [], seam = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 11 - j; i++) {
      const x = 40.4 + i * 1.55 + j * 0.9, z = 19.6 - j * 1.7, h = 0.95 * (j + 1) + (r() - 0.5) * 0.3, y = height(x, z);
      cut.push(paint(put(new THREE.BoxGeometry(1.47, h, 1.6), [x, y + h / 2 - 0.1, z]), ['#fffaf0', '#f0ece0', '#e2dccc'][(i + j) % 3]));
      seam.push(paint(put(new THREE.BoxGeometry(1.47, 0.07, 0.06), [x, y + h - 0.55, z + 0.82]), '#a89e8c'));
    }
    const sx = 38.6, sz = 23.4, stone = [paint(put(new THREE.BoxGeometry(1.4, 1.1, 1.7), [sx, height(sx, sz) + 0.85, sz]), '#fffaf0')], rope = [];
    for (let i = -1; i <= 1; i++) stone.push(paint(put(cyl(0.13, 0.13, 1.9, 8), [sx, height(sx, sz) + 0.18, sz + i * 0.6], [0, 0, Math.PI / 2]), '#a87848'));
    const men = [];
    for (let i = 0; i < 6; i++) for (const k of [-1, 1]) {
      const x = sx + k * 0.55, z = 17.6 + i * 0.8, o = worker(i % 2 ? '#8c4424' : '#b4683c'); o.position.set(x, height(x, z), z); o.rotation.set(0, -Math.PI / 2, -0.36, 'YXZ'); men.push(o);
    }
    for (const k of [-0.55, 0.55]) { const a = new THREE.Vector3(sx + k, height(sx, sz) + 0.9, sz - 0.8), b = new THREE.Vector3(sx + k, height(sx + k, 17.3) + 0.75, 17.3), d = b.clone().sub(a), g = new THREE.CylinderGeometry(0.04, 0.04, d.length(), 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); rope.push(paint(g, '#c89c58')); }
    const by = new Map(), gang = new THREE.Group();
    for (const o of men) { o.updateMatrixWorld(true); o.traverse((q) => { if (!q.isMesh) return; const g = q.geometry.clone().applyMatrix4(q.matrixWorld); (by.get(q.material) ?? by.set(q.material, []).get(q.material)).push(g.index ? g.toNonIndexed() : g); }); }
    for (const [m, list] of by) gang.add(mesh(mergeGeometries(list), m));
    add(gang);
    for (const k of [0, 1]) { const a = new THREE.Vector3(57, height(57, 23.8) + 0.9, 23.9 + k * 0.5), b = new THREE.Vector3(49.9 + k * 0.6, height(49.9, 29.4) + 0.7, 29.4 + k * 0.75), d = b.clone().sub(a), g = new THREE.CylinderGeometry(0.035, 0.035, d.length(), 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); rope.push(paint(g, '#8a6434')); }
    add(joined(cut, M.block()), joined(seam, M.plain()), joined(stone, M.block()), joined(rope, M.plain()));
    const puffs = [[38.2, 24.4], [39.6, 22.6], [46.5, 21], [50, 20.6]].map(([x, z], i) => { const s = sprite([x, 1, z], 1, '#fff4dc', 0.3); add(s); return { s, x, z, i }; });
    anim.push((t) => {
      const pull = Math.max(0, Math.sin(t * 2.6)) * 0.14; gang.position.set(0, 0, -pull);
      for (const q of puffs) { const k = (t * 0.45 + q.i * 0.37) % 1; q.s.position.set(q.x + k * 0.8, height(q.x, q.z) + 0.4 + k * 1.1, q.z); q.s.scale.setScalar(0.8 + k * 2.2); q.s.material.opacity = 0.34 * Math.sin(k * Math.PI); }
    });
    // 水路
    const water = [], bank = [], crop = [];
    const canal = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.6), yaw = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const x = mix(x0, x1, (i + 0.5) / n), z = mix(z0, z1, (i + 0.5) / n), y = height(x, z), L = Math.hypot(x1 - x0, z1 - z0) / n + 0.05; water.push(put(new THREE.BoxGeometry(L, 0.12, 0.7), [x, y + 0.08, z], [0, yaw, 0])); for (const k of [-0.45, 0.45]) bank.push(paint(put(new THREE.BoxGeometry(L, 0.24, 0.2), [x + Math.sin(yaw) * k, y + 0.1, z + Math.cos(yaw) * k], [0, yaw, 0]), '#b88858')); } };
    canal(20, 28.9, 36.2, 28.9); canal(27.4, 21.8, 27.4, 35); canal(35.4, 22, 35.4, 35.5); canal(20, 32.6, 36, 32.6);
    for (let i = 0; i < 330; i++) { const x = 21 + r() * 14.5, z = 23 + r() * 12; if ((x > 27.6 && x < 34.4 && z < 28.4) || Math.abs(z - 28.9) < 0.6 || Math.abs(z - 32.6) < 0.6 || Math.abs(x - 27.4) < 0.6) continue; crop.push({ p: [Math.round(x * 2) / 2, height(x, z) + 0.16, z], r: [0, r() * 6, 0], s: 0.6 + r() * 0.5, c: ['#8cd048', '#c8d850', '#5cac3c'][i % 3] }); }
    const wm = std('canal', { color: '#58c8e0', roughness: 0.08, metalness: 0.2, emissive: lin('#1c6a88'), emissiveIntensity: 0.7 });
    add(mesh(mergeGeometries(water), wm), joined(bank, M.plain()), many(new THREE.ConeGeometry(0.2, 0.46, 4), std('tuft', { roughness: 0.9 }), crop, false));
    const glint = [[27.4, 25], [31, 28.9], [35.4, 26], [30, 32.6]].map(([x, z], i) => { const s = sprite([x, height(x, z) + 0.2, z], 0.7, '#e8fcff', 0.6); add(s); return { s, i }; });
    anim.push((t) => { for (const q of glint) q.s.material.opacity = 0.75 * Math.max(0, Math.sin(t * 2.4 + q.i * 2.1)); });
  },
  // 始まりの川: 天の川の映り込みと、対岸の砂丘の層、遠い神殿
  farShore(kit) {
    const { group, anim } = kit, r = rng(91), add = (...o) => group.add(...o);
    const band = sheetOf('milky', 256, 1024, (g) => {
      const cloud = (x, y, rad, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
      for (let i = 0; i < 70; i++) { const y = 100 + r() * 824; cloud(128 + (r() - 0.5) * 70 + Math.sin(y / 130) * 30, y, 30 + r() * 50, ['rgba(150,160,255,0.2)', 'rgba(220,170,255,0.16)', 'rgba(255,230,210,0.14)'][i % 3]); }
      for (let i = 0; i < 1300; i++) { const y = 40 + r() * 944; dot(g, ['#ffffff', '#b8c8ff', '#ffe0f0'][i % 3], 128 + (r() - 0.5) * (r() * 230) + Math.sin(y / 130) * 30, y, 0.6 + r() ** 4 * 3.4); }
    });
    const mw = new THREE.MeshBasicMaterial({ map: band, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const milk = fx(new THREE.Mesh(new THREE.PlaneGeometry(9, 40), mw)); milk.rotation.set(-Math.PI / 2, 0, -0.12); milk.position.set(53.5, 0.236, 39); milk.renderOrder = 2; add(milk);
    anim.push(() => { const n = STATE.night ?? 1; mw.opacity = n; milk.visible = n > 0.02; });
    const dune = (x, z, w, h, d, c) => paint(put(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), [x, height(x, z) - 0.15, z], [0, -0.75, 0], [w, h, d]), c);
    // 対岸の中州。石切り場の絵に入ると紺の塊に見えるので、川にいる間だけ出す
    const far = new THREE.Group(), y = 0.9, shrine = []; far.scale.y = 1.35;
    far.add(joined([dune(40.5, 34.5, 4.6, 0.8, 1.6, '#c8a078'), dune(37.5, 33, 5.5, 1.6, 1.8, '#a07c68')], M.plain()));
    for (const k of [-1, 1]) shrine.push(paint(put(cyl(0.6, 0.9, 2.6, 4), [39.8 + k * 0.95, y + 1.3, 33.6 - k * 0.95]), '#e0b488'), paint(put(new THREE.BoxGeometry(1.15, 0.2, 1.15), [39.8 + k * 0.95, y + 2.65, 33.6 - k * 0.95], [0, Math.PI / 4, 0]), '#f4d0a0'));
    shrine.push(paint(put(new THREE.BoxGeometry(1.0, 1.5, 0.8), [39.8, y + 0.75, 33.6], [0, Math.PI / 4, 0]), '#a87c60'));
    for (let i = 0; i < 4; i++) shrine.push(paint(put(cyl(0.12, 0.15, 1.5, 6), [42 + i * 0.5, y + 0.55, 34.6 - i * 0.5]), '#d0a884'));
    far.add(joined(shrine, M.stone(), false), sprite([40.2, y + 0.7, 34.1], 2.2, '#ffb860', 0.8), sprite([42.6, y + 0.4, 35], 1.2, '#ffa840', 0.7));
    add(far);
    anim.push(() => { far.visible = (STATE.p ?? 0) < 1.6; });
  },
  hippo(kit) {
    const { group, anim, world } = kit, G = '#9c845c', D = '#6e5a3c', P = '#d8929c';
    const body = [paint(put(orb(1.5, 28, 20), [45.5, 0.05, 29.9], null, [1.15, 0.82, 1.15]), G), paint(put(orb(0.9, 20, 14), [45.5, 0.45, 31.2], null, [1.2, 0.9, 1]), G)];
    group.add(joined(body, M.hippo()));
    const head = new THREE.Group(), l = [];
    l.push(paint(put(orb(1, 28, 20), [0, -0.12, 0.75], null, [1.42, 0.66, 1.18]), G), paint(put(orb(0.8, 20, 14), [0, 0.18, -0.45], null, [1.15, 0.85, 1]), G), paint(put(orb(0.9, 20, 12), [0, -0.3, 0.9], null, [1.25, 0.5, 1.1]), P));
    for (const s of [-1, 1]) {
      l.push(paint(put(orb(0.27), [s * 0.95, 0.56, -0.35]), G), paint(put(orb(0.17), [s * 1.02, 0.66, -0.2]), '#fff8ec'), paint(put(orb(0.09), [s * 1.07, 0.72, -0.07]), '#181018'));
      l.push(paint(put(orb(0.2), [s * 1.08, 0.3, 1.55]), G), paint(put(orb(0.09), [s * 1.1, 0.44, 1.66]), D), paint(put(cap(0.09, 0.22), [s * 0.8, -0.2, 1.9], [-0.3, 0, 0]), '#fff4dc'));
    }
    head.add(joined(l, M.hippo())); head.position.set(45.5, 0.02, 32.4); group.add(head);
    const ears = [-1, 1].map((s) => { const o = joined([paint(put(cap(0.13, 0.18), [0, 0.2, 0]), G), paint(put(orb(0.08, 8, 6), [0, 0.22, 0.1], null, [1, 1.6, 0.6]), P)], M.hippo()); o.position.set(s * 0.82, 0.68, -0.82); o.rotation.z = -s * 0.5; head.add(o); return { o, s }; });
    const baby = new THREE.Group();
    baby.add(joined([paint(put(orb(0.6, 20, 14), [0, 0, 0], null, [1.1, 0.8, 1]), G), paint(put(orb(0.42, 18, 12), [0, 0.22, 0.62], null, [1.15, 0.8, 1.1]), '#b29a70'), paint(put(orb(0.08, 8, 6), [-0.24, 0.52, 0.55]), '#181018'), paint(put(orb(0.08, 8, 6), [0.24, 0.52, 0.55]), '#181018')], M.hippo()));
    const small = [-1, 1].map((s) => { const o = mesh(paint(put(cap(0.08, 0.1), [0, 0.12, 0]), P), M.hippo()); o.position.set(s * 0.28, 0.55, 0.36); baby.add(o); return { o, s }; });
    baby.position.set(48.9, 0.2, 31.6); baby.rotation.y = -0.5; group.add(baby);
    const splash = [sprite([44, 0.6, 31], 1, '#cfe8ff', 0), sprite([47, 0.6, 31], 1, '#cfe8ff', 0)]; group.add(...splash);
    anim.push((t) => {
      const q = world.st?.toss, up = q ? smooth((q.t - 0.45) / 0.45) * (1 - smooth((q.t - 1.3) / 0.9)) : 0, dip = q ? Math.sin(clamp(q.t / 0.45) * Math.PI) * 0.15 : 0;
      head.position.y = 0.02 + up * 1.2 - dip + Math.sin(t * 1.3) * 0.015; head.rotation.x = -up * 0.28;
      for (const e of ears) e.o.rotation.x = Math.sin(t * 13) * (Math.sin(t * 1.1) > 0.7 ? 0.45 : 0.04) * e.s;
      for (const e of small) e.o.rotation.z = -e.s * 0.4 + Math.sin(t * 17) * (Math.sin(t * 0.9 + 2) > 0.4 ? 0.5 : 0);
      baby.position.y = 0.2 + Math.sin(t * 1.6) * 0.04 + up * 0.3;
      splash.forEach((s, i) => { const k = q ? clamp((q.t - 0.7) / 0.9) : 0; s.material.opacity = k > 0 && k < 1 ? (1 - k) * 0.8 : 0; s.scale.setScalar(1 + k * 3); s.position.y = 0.5 + k * 1.2; });
    });
  },
  quarry(kit) {
    const { group, anim } = kit, r = rng(31), add = (...o) => group.add(...o);
    const blocks = [], wood = [];
    const stack = (x, z, n, m, h) => { for (let k = 0; k < h; k++) for (let i = 0; i < n - k; i++) for (let j = 0; j < m; j++) blocks.push(paint(put(soft(1.2, 0.7, 0.9, 0.07), [x + i * 1.25 + k * 0.6 + (r() - 0.5) * 0.1, height(x, z) + 0.35 + k * 0.71, z + j * 0.95], [0, (r() - 0.5) * 0.12, 0]), ['#ffe4b8', '#f0cc9c', '#e8c490'][(i + j + k) % 3])); };
    stack(43, 19.6, 3, 2, 2); stack(48.5, 20.2, 2, 1, 2); stack(51.3, 23, 1, 3, 2); stack(36, 19, 3, 1, 3); stack(52, 27, 2, 1, 1);
    // 切りかけの石と溝
    for (let i = 0; i < 6; i++) blocks.push(paint(put(soft(1.0, 1.0 + r() * 1.4, 1.1, 0.04), [38.4 + i * 1.12, 0.6, 16.2]), '#f4d4a4'));
    for (const [x, z, a] of [[45.5, 21, 0.3], [50.8, 25, 1.5], [39.5, 21.2, 0]]) { for (const s of [-0.45, 0.45]) wood.push(paint(put(soft(2.4, 0.14, 0.16, 0.05), [x + Math.sin(a) * s, height(x, z) + 0.12, z + Math.cos(a) * s], [0, a, 0]), '#b88858')); for (let i = -1; i <= 1; i++) wood.push(paint(put(cyl(0.1, 0.1, 1.2, 8), [x + Math.cos(a) * i * 0.8, height(x, z) + 0.26, z - Math.sin(a) * i * 0.8], [Math.PI / 2, a, 0, 'YXZ']), '#a87848')); }
    add(joined(blocks, M.block()), joined(wood, M.wood()));
    // 石を刻む人と、水を運ぶ人
    const men = [[46.5, 21.4, 2.2], [42.6, 21.3, 0.9], [51.2, 28, 3.6]].map(([x, z, yaw], i) => { const o = worker(i === 1 ? '#8c4424' : '#ac6034'); o.position.set(x, height(x, z), z); o.rotation.y = yaw; o.scale.setScalar(1.15); add(o); const hammer = mesh(put(soft(0.24, 0.18, 0.18, 0.05), [-0.42, 0.72, 0.24]), M.wood()); o.add(hammer); return { o, i, hammer }; });
    anim.push((t) => { for (const q of men) { const k = Math.max(0, Math.sin(t * 4 + q.i * 2)); q.o.rotation.z = 0.08 + k * 0.16; q.hammer.position.y = (1 - k) * 0.25; } });
    // 石の上で伸びをする猫
    const cat = new THREE.Group(), fur = '#d8883c', dark = '#8a4c20';
    const body = joined([paint(put(cap(0.2, 0.34), [0, 0.2, 0], [0, 0, Math.PI / 2]), fur), paint(put(new THREE.TorusGeometry(0.205, 0.03, 6, 18), [0.05, 0.2, 0], [0, Math.PI / 2, 0]), dark), paint(put(new THREE.TorusGeometry(0.205, 0.03, 6, 18), [-0.12, 0.2, 0], [0, Math.PI / 2, 0]), dark)], M.plain());
    const hd = joined([paint(orb(0.19, 16, 12), fur), paint(put(new THREE.ConeGeometry(0.07, 0.15, 4), [-0.02, 0.19, -0.1]), dark), paint(put(new THREE.ConeGeometry(0.07, 0.15, 4), [-0.02, 0.19, 0.1]), dark), paint(put(orb(0.028, 6, 5), [0.17, 0.03, -0.07]), '#201008'), paint(put(orb(0.028, 6, 5), [0.17, 0.03, 0.07]), '#201008')], M.plain());
    hd.position.set(0.42, 0.3, 0);
    const tail = mesh(paint(put(cap(0.055, 0.45), [0, 0.28, 0]), dark), M.plain()); tail.position.set(-0.36, 0.2, 0);
    cat.add(body, hd, tail); cat.position.set(43.6, height(43, 19.6) + 1.42, 19.9); cat.rotation.y = -0.6; cat.scale.setScalar(1.25); add(cat);
    anim.push((t) => { const k = smooth(Math.sin(t * 0.8) * 3 - 1.6); body.scale.set(1 + k * 0.45, 1 - k * 0.25, 1); hd.position.set(0.42 + k * 0.18, 0.3 - k * 0.1, 0); tail.rotation.z = 0.7 - k * 0.8 + Math.sin(t * 3) * 0.2; });
    // パンをくわえていくトキ
    const basket = [paint(put(lathe([[0.02, 0], [0.3, 0.03], [0.42, 0.26]]), [28.9, 0, 0]), '#b88840')];
    for (const [x, z] of [[-0.14, 0], [0.14, 0.08], [0, -0.14]]) basket.push(paint(put(orb(0.17, 10, 8), [28.9 + x, 0.22, z], null, [1, 0.6, 1]), '#e8a850'));
    const bk = joined(basket, M.leaf()); bk.position.set(0, 3, 22.3); add(bk);
    add(mesh(paint(put(soft(2.2, 0.7, 1.1, 0.1), [28.1, 2.65, 22.3]), '#f0cc9c'), M.stone()));
    const ibis = new THREE.Group(), neck = new THREE.Group();
    ibis.add(joined([paint(put(orb(0.26, 16, 12), [0, 0.6, 0], null, [1.5, 0.9, 0.9]), '#f4f0e4'), paint(put(new THREE.ConeGeometry(0.16, 0.4, 6), [-0.45, 0.62, 0], [0, 0, 1.75]), '#201820'), paint(put(cyl(0.022, 0.022, 0.55, 5), [0, 0.26, -0.09]), '#382c34'), paint(put(cyl(0.022, 0.022, 0.55, 5), [0, 0.26, 0.09]), '#382c34')], M.plain()));
    neck.add(joined([paint(put(cap(0.055, 0.34), [0.08, 0.2, 0], [0, 0, -0.4]), '#201820'), paint(put(orb(0.1, 12, 8), [0.18, 0.43, 0]), '#201820'), paint(put(new THREE.ConeGeometry(0.035, 0.46, 6), [0.4, 0.33, 0], [0, 0, -2.0]), '#383038')], M.plain()));
    const bread = mesh(paint(put(orb(0.09, 8, 6), [0.6, 0.23, 0], null, [1.4, 0.7, 1]), '#f0b860'), M.plain()); neck.add(bread);
    neck.position.set(0.3, 0.68, 0); ibis.add(neck); ibis.position.set(27.9, 3, 22.3); ibis.scale.setScalar(1.25); add(ibis);
    anim.push((t) => { const c = (t * 0.22) % 1, peck = Math.sin(clamp((c - 0.3) / 0.25) * Math.PI); neck.rotation.z = -peck * 1.25; bread.visible = c > 0.43 && c < 0.85; });
  },
  temple(kit) {
    const { group, anim } = kit, add = (...o) => group.add(...o);
    for (const x of [25.2, 28.55, 33.25, 36.6]) add(statues([x, 4.6, 11.6], 1.28));
    const door = [paint(put(new THREE.BoxGeometry(1.9, 4.3, 0.2), [30.9, 6.75, 10.4]), '#f8d8a8'), paint(put(new THREE.BoxGeometry(2.4, 0.4, 0.45), [30.9, 9.1, 10.45]), '#1f8a8c'), paint(put(new THREE.CircleGeometry(0.62, 24), [30.9, 10.2, 10.65]), '#f08830'), paint(put(new THREE.TorusGeometry(0.72, 0.09, 6, 30), [30.9, 10.2, 10.65]), '#f8c848')];
    for (const k of [-1, 1]) door.push(paint(put(new THREE.BoxGeometry(1.5, 0.16, 0.1), [30.9 + k * 1.35, 10.15, 10.65], [0, 0, k * 0.18]), '#f8c848'));
    add(joined(door, M.plain()), mesh(put(new THREE.PlaneGeometry(1.4, 3.8), [30.9, 6.5, 10.52]), std('doorlight', { color: '#402008', emissive: lin('#ffc060'), emissiveIntensity: 1.8 })));
    const flare = sprite([30.9, 6.4, 11.1], 4.2, '#ffc878', 0.7); add(flare);
    const spill = fx(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.6), new THREE.MeshBasicMaterial({ color: '#ffb850', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }))); spill.rotation.x = -Math.PI / 2; spill.position.set(30.9, 4.66, 13.6); add(spill);
    anim.push((t) => { flare.material.opacity = 0.62 + 0.1 * Math.sin(t * 2); });
    const crag = [];
    for (const [x, y, z, k] of [[22.4, 9.5, 9, 2], [22.8, 13, 8.4, 2.2], [23, 16, 7.6, 1.8], [39.4, 5.5, 10, 2.4], [39, 9, 9.2, 2.2], [38.8, 12.4, 8.4, 2.3], [37.6, 15.6, 7.6, 2], [26, 17.2, 7, 2.2], [30.5, 17.8, 6.8, 2.6], [34.8, 17.2, 7, 2.2]]) crag.push(paint(put(new THREE.IcosahedronGeometry(k, 0), [x, y, z], [x, z, y], [1.2, 0.8, 0.6]), ['#c89068', '#b87c58', '#d8a074'][Math.round(x) % 3]));
    add(joined(crag, M.block()));
    // 像の足もとの段と、背の岩壁
    const wall = [], trim = [];
    wall.push(paint(put(soft(11.8, 0.5, 1.2, 0.08), [30, 4.4, 12.4]), '#f0c894'));
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) wall.push(paint(put(new THREE.BoxGeometry(1.44, 1.08, 0.7), [23.9 + i * 1.45 + (j % 2) * 0.4, 4.9 + j * 1.1, 9.95 - j * 0.07]), ['#f4cc98', '#e8bc88', '#dcae7c'][(i * 3 + j) % 3]));
    wall.push(paint(put(soft(13.6, 0.45, 1.1, 0.14), [30.4, 15.8, 9.5]), '#ffdcae'), paint(put(soft(13.2, 0.35, 0.9, 0.1), [30.4, 16.2, 9.4]), '#c8905c'));
    // 広間の入口の塔
    const pylon = (x, z, w, h, d) => { const g = new THREE.CylinderGeometry(0.62, 0.74, h, 4); g.rotateY(Math.PI / 4); g.scale(w, 1, d); wall.push(paint(put(g, [x, 4.6 + h / 2, z]), '#f4cc98')); wall.push(paint(put(soft(w * 1.05, 0.28, d * 1.05, 0.12), [x, 4.6 + h + 0.1, z]), '#ffdcae')); trim.push(paint(put(box(w * 1.0, 0.12, d * 1.0), [x, 4.6 + h - 0.22, z]), '#1f8a8c')); };
    pylon(24.1, 12.9, 1.1, 4.4, 1.9); pylon(24.1, 18.75, 0.9, 0.8, 0.9);
    add(joined(wall, M.block()), joined(trim, M.plain()));
    // 前庭の香炉と、ゆれる煙
    const bowl = [], smoke = [];
    for (const [x, z] of [[24.9, 13.5], [34.6, 13.5], [34.6, 18.5]]) {
      bowl.push(paint(put(lathe([[0.02, 0], [0.22, 0], [0.08, 0.35], [0.3, 0.55], [0.02, 0.5]]), [x, 4.6, z]), '#d8a040'));
      for (let i = 0; i < 4; i++) { const s = sprite([x, 5.3, z], 0.6, '#b8a0c8', 0.3); add(s); smoke.push({ s, x, z, i }); }
    }
    add(joined(bowl, M.leaf()));
    anim.push((t) => { for (const q of smoke) { const k = (t * 0.25 + q.i / 4 + q.x) % 1; q.s.position.set(q.x + Math.sin(k * 6 + q.i) * 0.25, 5.2 + k * 2, q.z); q.s.scale.setScalar(0.4 + k * 0.9); q.s.material.opacity = 0.35 * Math.sin(k * Math.PI); } });
  },
  hall(kit, front) {
    const { group, anim } = kit, add = (...o) => group.add(...o);
    const wall = [], col = [], band = [];
    wall.push(paint(put(box(16, 3.6, 0.5), [16, 6.2, 13.72]), '#e8bc88'), paint(put(soft(16.4, 0.3, 0.8, 0.1), [16, 8.05, 13.75]), '#f8d4a4'), paint(put(box(16.2, 0.16, 0.66), [16, 7.78, 13.76]), '#245c9c'));
    wall.push(paint(put(soft(16.4, 0.45, 0.45, 0.1), [16, 4.45, 18.35]), '#e8bc88'));
    for (const x of [8.2, 12.1, 16, 19.9, 23.7]) {
      col.push(paint(put(cyl(0.27, 0.32, 2.7, 18), [x, 5.95, 14.12]), '#f8d8a8'), paint(put(lathe([[0.27, 0], [0.44, 0.28], [0.42, 0.46], [0.24, 0.72]]), [x, 7.25, 14.12]), '#f8d8a8'), paint(put(soft(0.66, 0.16, 0.66, 0.04), [x, 8.05, 14.12]), '#f0c890'), paint(put(cyl(0.38, 0.42, 0.18, 18), [x, 4.69, 14.12]), '#d8a878'));
      for (const [y, c] of [[7.28, '#245c9c'], [7.16, '#b8402a'], [7.04, '#1f8a8c'], [5.1, '#245c9c']]) band.push(paint(put(cyl(0.305, 0.31, 0.08, 18), [x, y, 14.12]), c));
      col.push(paint(put(cyl(0.3, 0.34, 0.42, 18), [x, 4.86, 18.42]), '#f0cc9c'), paint(put(orb(0.3, 12, 8), [x, 5.05, 18.42], null, [1, 0.35, 1]), '#e0b080'));
    }
    add(joined(wall, M.stone()), joined(col, M.statue()), joined(band, M.plain()));
    // 色を失った絵の上に、光の通った所だけ色が戻る
    const W = 16, H = 3.0, faded = mesh(put(new THREE.PlaneGeometry(W, H), [16, 6.12, 13.985]), new THREE.MeshStandardMaterial({ map: mural(true), roughness: 0.9 })); faded.castShadow = false;
    const vm = new THREE.ShaderMaterial({
      uniforms: { map: { value: mural(false) }, front: { value: 26 } }, transparent: false,
      vertexShader: 'varying vec2 v; varying float x; void main(){ v = uv; x = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform float front; varying vec2 v; varying float x; void main(){ float k = x - front + sin(v.y * 19.0) * 0.12; if (k < 0.0) discard; vec3 c = texture2D(map, v).rgb; c += vec3(1.6,1.1,0.4) * smoothstep(0.55, 0.0, k); gl_FragColor = vec4(c, 1.0); \n#include <colorspace_fragment>\n }',
    });
    const vivid = new THREE.Mesh(put(new THREE.PlaneGeometry(W, H), [16, 6.12, 14.0]), vm); add(faded, vivid);
    // 床の光の帯と、入口から斜めに差す筋
    const fm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { front: { value: 26 }, a: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float front, a, time; varying vec3 p; void main(){ float k = smoothstep(front - 0.1, front + 1.4, p.x); float w = 1.0 - smoothstep(0.55, 1.45, abs(p.z - 16.0)); float e = exp(-pow((p.x - front - 0.35) * 2.2, 2.0)); float m = 0.85 + 0.15 * sin(p.x * 7.0 - time * 3.0) * sin(p.z * 9.0); gl_FragColor = vec4(vec3(1.0,0.66,0.22) * (k * 0.55 * m + e * 0.5) * w, a); }',
    });
    const floor = fx(new THREE.Mesh(put(new THREE.PlaneGeometry(16, 3.6), [16, 4.618, 16], [-Math.PI / 2, 0, 0]), fm)); floor.renderOrder = 3; add(floor);
    const ray = new THREE.BufferGeometry(), pos = new Float32Array(18 * 2), alpha = new Float32Array(12 * 1);
    ray.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ray.setAttribute('a', new THREE.BufferAttribute(alpha, 1));
    const rm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
      vertexShader: 'attribute float a; varying float va; void main(){ va = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float k; varying float va; void main(){ gl_FragColor = vec4(1.0,0.72,0.3, va * k); }',
    });
    const beam = fx(new THREE.Mesh(ray, rm)); beam.frustumCulled = false; add(beam);
    const motes = Array.from({ length: 40 }, (_, i) => { const s = sprite([0, -9, 0], 0.14, '#ffe0a0', 0.8); add(s); return { s, u: (i * 0.618) % 1, v: (i * 0.377) % 1, w: (i * 0.839) % 1 }; });
    // 絵から抜け出して歩く人と、飛ぶ鳥
    const flat = (k, draw, w, h, wp, hp) => {
      const t = sheetOf(k, wp * 2, hp, (g) => { for (const i of [0, 1]) { g.save(); g.translate(wp * (i + 0.5), hp - 6); draw(g, i); g.restore(); } }).clone(); t.needsUpdate = true; t.repeat.set(0.5, 1);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5 })); o.userData.t = t; return o;
    };
    const walkers = [['jar', 21.2, 0], ['lotus', 17.6, 1], [null, 14.2, 0], ['jar', 11.2, 1]].map(([load, x, i]) => { const o = flat('man' + load + i, (g, p) => figure(g, p, load), 1.05, 2.1, 140, 270); o.position.set(x, 5.75, 14.45); add(o); return { o, x, born: 0 }; });
    const birds = [[20.3, 6.9, false], [18.4, 7.2, false], [15.2, 6.8, false], [13, 7.1, false], [10.4, 6.9, true]].map(([x, y, duck], i) => {
      const o = flat(duck ? 'duck' : 'bird', (g, p) => { if (duck) { dot(g, '#2c8c70', 0, -36, 38, 24); dot(g, RED, -34, -60, 16); poly(g, GOLD, [[-46, -62], [-70, -56], [-46, -52]]); dot(g, HAIR, -36, -64, 3.5); poly(g, p ? BLUE : GOLD, p ? [[-10, -40], [26, -100], [34, -40]] : [[-10, -36], [30, -4], [30, -40]]); } else { g.translate(0, p ? 0 : -6); dot(g, BLUE, 0, -48, 34, 13); dot(g, TEAL, -32, -54, 11); poly(g, GOLD, [[-40, -56], [-58, -50], [-40, -48]]); poly(g, TEAL, [[28, -52], [60, -62], [52, -40]]); poly(g, p ? GOLD : RED, p ? [[-12, -52], [14, -104], [20, -52]] : [[-12, -46], [20, -4], [18, -46]]); } }, 0.95, 0.8, 140, 118);
      o.position.set(x, y, 14.3); add(o); return { o, x, y, i, born: 0 };
    });
    let last = 0;
    anim.push((t, w) => {
      const f = front(), dt = Math.min(0.1, Math.max(0, t - last)); last = t;
      vm.uniforms.front.value = f; fm.uniforms.front.value = f; fm.uniforms.time.value = t;
      const on = smooth((25.5 - f) / 2); fm.uniforms.a.value = on; rm.uniforms.k.value = on * (w.done ? 0.5 : 1);
      // 筋は 3 本。入口の高い所から帯の先へ落ちる
      let n = 0;
      for (let i = 0; i < 2; i++) {
        const z = 15.35 + i * 1.3, x1 = Math.max(f + 0.4, 8.2 - (w.done ? 3 : 0));
        const q = [[25, 8.6, z - 0.12, 0.34], [25, 8.6, z + 0.12, 0.34], [x1, 4.66, z + 0.55, 0.1], [25, 8.6, z - 0.12, 0.34], [x1, 4.66, z + 0.55, 0.1], [x1, 4.66, z - 0.55, 0.1]];
        for (const [x, y, zz, a] of q) { pos.set([x, y, zz], n * 3); alpha[n] = a; n++; }
      }
      ray.attributes.position.needsUpdate = ray.attributes.a.needsUpdate = true;
      for (const m of motes) { const u = (m.u + t * 0.03) % 1, x = mix(Math.max(f, 4), 24, u); m.s.position.set(x, 4.8 + ((m.v + Math.sin(t * 0.4 + m.w * 9) * 0.08 + 1) % 1) * (0.6 + u * 2.6), 15 + m.w * 2); m.s.material.opacity = 0.75 * on * (x > f ? 1 : 0); }
      for (const q of walkers) {
        if (f < q.x - 0.3) { if (!q.born) q.born = t; } else q.born = 0;
        q.o.visible = !!q.born; if (!q.born) continue;
        const age = t - q.born, go = Math.min(1.9, Math.max(0, age - 0.4) * 0.55); q.o.position.x = q.x - go; q.o.scale.set(1, smooth(age / 0.45), 1);
        q.o.userData.t.offset.x = go < 1.9 && Math.floor(age * 3.2) % 2 ? 0.5 : 0;
      }
      for (const q of birds) {
        if (f < q.x - 0.3) { if (!q.born) q.born = t; } else q.born = 0;
        q.o.visible = !!q.born; if (!q.born) continue;
        const age = t - q.born, a = Math.max(0, age - 0.3);
        q.o.position.set(q.x - Math.min(a * 1.1, 2.6 + q.i * 0.2) + Math.sin(a * 0.9 + q.i) * 0.3, q.y + Math.min(a * 0.5, 1.3) + Math.sin(a * 2.4 + q.i) * 0.18, 14.3 + Math.min(1, a * 0.3));
        q.o.userData.t.offset.x = Math.floor(age * 6 + q.i) % 2 ? 0.5 : 0; q.o.scale.setScalar(smooth(age / 0.4));
      }
    });
  },
  sanctuary(kit, front) {
    const { group, anim, world } = kit, add = (...o) => group.add(...o);
    const room = [], gold = [];
    room.push(paint(put(soft(5, 1.2, 5.2, 0.12), [5.5, 4.0, 16]), '#d8a878'), paint(put(box(0.6, 3.4, 5.2), [2.7, 6.3, 16]), '#a87858'), paint(put(soft(4.6, 2.6, 0.5, 0.1), [5.3, 5.9, 13.6]), '#c89468'), paint(put(soft(4.6, 0.5, 0.5, 0.1), [5.3, 4.85, 18.35]), '#c89468'));
    room.push(paint(put(soft(0.9, 0.55, 1.5, 0.06), [6.2, 4.86, 16]), '#f0cc9c'));
    for (const [z, c] of [[15.6, '#e8a850'], [16, '#c8663c'], [16.4, '#4c8a48']]) gold.push(paint(put(orb(0.16, 10, 8), [6.2, 5.28, z], null, [1, 0.8, 1]), c));
    add(joined(room, M.stone()), joined(gold, M.plain()));
    // 4 体のうち 3 体に光が届き、端の 1 体は陰に残る
    const warm = [new THREE.MeshStandardMaterial({ map: slabTex('statue', '#eab97c', '#c08a54', 3), roughness: 0.8, vertexColors: true, emissive: lin('#ffac3c'), emissiveIntensity: 0 }), new THREE.MeshStandardMaterial({ map: stripeTex(), roughness: 0.8, emissive: lin('#d08820'), emissiveIntensity: 0 })];
    const shade = [new THREE.MeshStandardMaterial({ color: '#6a5a78', roughness: 0.95, vertexColors: true }), new THREE.MeshStandardMaterial({ color: '#4a3e5c', roughness: 0.95 })];
    [14.45, 15.45, 16.45, 17.45].forEach((z, i) => add(statues([3.75, 4.6, z], 0.4, Math.PI / 2, i === 0 ? shade : warm)));
    // 光が届くと、神殿の奥に星空の天蓋と太陽の舟がせり上がる。向きと位置は mood がカメラに合わせる
    // 山より手前に描く。大きさは mood がカメラの距離に合わせるので、画面の上半分に収まる
    const over = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, ...o });
    const vm = over({ map: vaultTex(), opacity: 0 }), bm = over({ map: sunBoatTex(), opacity: 0 });
    const vault = fx(new THREE.Mesh(new THREE.PlaneGeometry(32, 13), vm)), sky = new THREE.Group(); vault.renderOrder = 20; sky.add(vault); add(sky); STATE.sky = sky;
    const shape = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Math.PI / 2, d = k % 2 ? 0.1 : 0.27; shape[k ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    const r = rng(83), stars = Array.from({ length: 60 }, () => ({ p: [-14 + r() * 28, -2.5 + r() * 9, 0], s: 0.6 + r() * 1.4 }));
    const star = fx(many(new THREE.ShapeGeometry(shape), over({ color: '#ffe08a', side: THREE.DoubleSide }), stars, false)); star.renderOrder = 21; sky.add(star);
    const boat = fx(new THREE.Mesh(new THREE.PlaneGeometry(13, 9.75), bm)); boat.renderOrder = 22; sky.add(boat);
    const lamp = sprite([6.2, 6, 16], 6, '#ffb040', 0); add(lamp);
    let done = 0, last = 0;
    anim.push((t, w) => {
      const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
      const lit = w.st?.lit ? 1 : 0; warm.forEach((m, i) => { m.emissiveIntensity += ((w.done ? 0.3 : lit * 0.22) - m.emissiveIntensity) * 0.06; });
      done = STATE.done ?? (w.done ? Math.min(1, done + dt * 0.42) : 0);
      const k = smooth(done);
      vm.opacity = smooth(done * 1.7); sky.visible = done > 0.01;
      bm.opacity = smooth(done * 2); boat.position.set(0, mix(-4, -0.6, k) + Math.sin(t * 1.4) * 0.15 * k, 0); boat.scale.setScalar(0.45 + k * 0.45);
      star.visible = done > 0.3; star.position.y = (1 - smooth((done - 0.3) / 0.6)) * -1.5;
      lamp.material.opacity = 0.5 * Math.max(k, lit * 0.6);
    });
  },
  mood: (() => {
    // 場面ごとの空と光。川、茂み、石切り場、崖、前庭、広間、朝
    const SUN = ['#8ea6ff', '#8aa8ff', '#90acff', '#ffd0dc', '#ffdcae', '#ffc060', '#ffe0b8'].map(lin);
    const I = [3.0, 2.6, 2.2, 2.2, 2.8, 0.15, 2.2], ENV = [0.3, 0.28, 0.22, 0.3, 0.45, 0.14, 0.5];
    const SKY = ['#5a6ae0', '#6a80e8', '#8098f0', '#98a8ff', '#a8c0ff', '#5060b8', '#8890e0'].map(lin), LOW = ['#18183c', '#202848', '#34344c', '#3c3c68', '#54485c', '#10142c', '#283060'].map(lin);
    const FILL = [2.8, 2.4, 1.5, 1.5, 1.2, 0.55, 0.8];
    const TOP = ['#050920', '#0a1438', '#33508c', '#5c6cb0', '#6a90d0', '#3a4880', '#4c7cc8'].map(lin), HOR = ['#1a2458', '#2c3c78', '#a890b4', '#f0a48c', '#ffc488', '#c07868', '#ffd498'].map(lin);
    const POS = new THREE.Vector3(30, 15, 13), c = new THREE.Color();
    let p = 0, seen = null, look = 0;
    return (t, w, { sun, fill, rim, bloom, scene, ball, camera, dt }) => {
      const b = ball.position, k = dt || 0.016;
      // 場所は玉の位置で決め、戻っても時刻は巻き戻さない
      let zone = b.y < 1.2 && b.z > 40 && b.x > 48 ? 0 : b.y < 1.2 ? 1 : b.y < 2.9 ? 2 : b.y < 4.3 ? 3 : b.x > 23.5 ? 4 : 5;
      if (w.done) zone = 6;
      if (seen !== w) { seen = w; p = zone; }
      look += ((!w.done && b.x > 23.5 && b.z < 22.3 && b.y > 3.2 ? 1 : 0) - look) * Math.min(1, k * 2.2);
      const up = smooth(clamp(look)), far = smooth(clamp(1 - p)) * (1 - up) * 0.76, side = camera.aspect < 1 ? 1.25 : 1, d = camera.position.length();
      camera.position.set(1, 0.98 - 0.68 * up - 0.42 * far, 1).setLength(d); camera.lookAt(-0.6 * up * side - 2.4 * far, 4.3 * up + 1.2 * far, -4.2 * up * side - 2.4 * far); camera.updateMatrixWorld();
      p += (zone - p) * Math.min(1, k * (zone === 5 ? 2.6 : 1.1)); STATE.p = p;
      for (const o of STATE.crowd) o.visible = p > 1.6;
      const i = Math.min(5, Math.floor(p)), f = clamp(p - i), num = (a) => mix(a[i], a[i + 1], f), col = (a, to) => to.copy(a[i]).lerp(a[i + 1], f);
      STATE.night = clamp(1.6 - p);
      for (const o of STATE.water || []) { const u = o.material.uniforms; u.shallow.value.set('#24507c').lerp(c.set('#4cb4b0'), 1 - STATE.night); }
      col(SUN, sun.color); sun.intensity = num(I); sun.position.copy(POS);
      if (fill) { col(SKY, fill.color); col(LOW, fill.groundColor); fill.intensity = num(FILL); }
      if (rim) rim.intensity = 0.7;
      if (scene) scene.environmentIntensity = num(ENV);
      if (bloom) bloom.strength = 0.32 + clamp(1 - Math.abs(p - 5)) * 0.22 + clamp(p - 5) * 0.06;
      if (STATE.dome) { const u = STATE.dome.material.uniforms; col(TOP, u.top.value); col(HOR, u.low.value); u.star.value = STATE.night; u.time.value = t; STATE.dome.position.copy(b); }
      if (STATE.sky) {
        const e = camera.matrixWorld.elements;
        STATE.sky.quaternion.copy(camera.quaternion);
        const q = camera.position.length() / 56, u = (camera.aspect < 1 ? 8.8 : 10.5) * q; // 縦持ちは太陽が上で切れない高さに
        STATE.sky.scale.setScalar(q);
        STATE.sky.position.set(b.x + e[4] * u, b.y + e[5] * u, b.z + e[6] * u);
      }
      if (STATE.rim) { STATE.rim.position.copy(b); STATE.rim.visible = ball.visible; STATE.rim.material.uniforms.a.value = 0.5 + clamp(1 - Math.abs(p - 5)) * 1.3 + STATE.night * 0.4; }
    };
  })(),
  react(e, { burst, kick }) {
    if (e.type === 'spring') { burst?.({ x: 45.5, y: 1.2, z: 31.5 }, 40, 4, ['#bfe0ff', '#ffffff'], 1, 1.4, 1.2); kick?.(0.6); }
  },
};
