// 遺跡の冒険の見た目。架空の文明の石と苔と灯り。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const O = new THREE.Object3D();
const mat4 = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(mat4(p, r, s));
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 12) => new THREE.CylinderGeometry(r0, r1, h, k);
const orb = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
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
const stoneTex = (k, base, line, moss, n = 4) => once('stone-' + k, () => canvasTex(512, (g, s) => {
  const r = rng(k.length * 97 + 5); g.fillStyle = line; g.fillRect(0, 0, s, s);
  const q = s / n;
  for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
    const x = (i + (j % 2) * 0.5) * q, y = j * q, l = 0.86 + r() * 0.28;
    const c = new THREE.Color(base).multiplyScalar(l);
    g.fillStyle = '#' + c.getHexString(); g.fillRect(x + 4, y + 4, q - 8, q - 8);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 4, y + 4, q - 8, 5);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + 4, y + q - 9, q - 8, 5);
    g.strokeStyle = 'rgba(30,24,18,.45)'; g.lineWidth = 2;
    for (let k2 = 0; k2 < 2; k2++) { let px = x + r() * q, py = y + r() * q; g.beginPath(); g.moveTo(px, py); for (let m = 0; m < 4; m++) { px += (r() - 0.5) * 30; py += (r() - 0.5) * 30; g.lineTo(px, py); } g.stroke(); }
  }
  for (let k2 = 0; k2 < 700; k2++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.12)'; g.fillRect(r() * s, r() * s, 3, 3); }
  if (moss) for (let k2 = 0; k2 < 46; k2++) {
    const x = r() * s, y = r() * s;
    for (let m = 0; m < 22; m++) { g.fillStyle = moss[Math.floor(r() * moss.length)]; g.beginPath(); g.arc(x + (r() - 0.5) * 46, y + (r() - 0.5) * 46, 2 + r() * 5, 0, TAU); g.fill(); }
  }
}));
// 架空の記号 8 種(渦・段丘・目・水・鳥・階段・日輪・魚)。どの文字にも見えないよう、絵の形と塗りで描く
const glyphTex = () => once('glyph', () => canvasTex(512, (g, s) => {
  g.clearRect(0, 0, s, s); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round';
  const path = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (fill) { g.closePath(); g.fill(); } else g.stroke(); };
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const SIGNS = [
    () => path(Array.from({ length: 60 }, (_, i) => { const a = i * 0.25, q = 4 + i * 0.6; return [Math.cos(a) * q, Math.sin(a) * q]; })),
    () => path([[-42, 34], [-42, 14], [-26, 14], [-26, -6], [-10, -6], [-10, -30], [10, -30], [10, -6], [26, -6], [26, 14], [42, 14], [42, 34]], true),
    () => { g.beginPath(); g.moveTo(-42, 0); g.quadraticCurveTo(0, -40, 42, 0); g.quadraticCurveTo(0, 40, -42, 0); g.stroke(); dot(0, 0, 13); for (const x of [-20, 0, 20]) dot(x, 34, 5); },
    () => { for (const y of [-22, 2, 26]) path(Array.from({ length: 25 }, (_, i) => [-40 + i * 80 / 24, y + Math.sin(i / 24 * TAU * 2) * 9])); },
    () => { g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(-22, -36, -46, -14); g.quadraticCurveTo(-20, -16, -8, 14); g.lineTo(-14, 38); g.lineTo(0, 24); g.lineTo(14, 38); g.lineTo(8, 14); g.quadraticCurveTo(20, -16, 46, -14); g.quadraticCurveTo(22, -36, 0, -4); g.fill(); dot(0, -20, 9); },
    () => { path([[-38, 36], [-38, 14], [-14, 14], [-14, -10], [10, -10], [10, -34], [38, -34], [38, 36]], true); g.save(); g.globalCompositeOperation = 'destination-out'; dot(20, 14, 10); g.restore(); },
    () => { dot(0, 0, 15); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), n = Math.sin(a); path([[c * 25 - n * 7, n * 25 + c * 7], [c * 44, n * 44], [c * 25 + n * 7, n * 25 - c * 7]], true); } },
    () => { g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(6, -34, 42, 0); g.quadraticCurveTo(6, 34, -28, 0); g.fill(); path([[-24, 0], [-44, -22], [-36, 0], [-44, 22]], true); g.save(); g.globalCompositeOperation = 'destination-out'; dot(22, -4, 7); g.restore(); },
  ];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 128 + 64, j * 128 + 64); SIGNS[(i + j * 5) % 8](); g.restore(); }
}));
const tileTex = (k, cols) => once('tile-' + k, () => canvasTex(512, (g, s) => {
  const r = rng(k.length * 31), n = 8, q = s / n; g.fillStyle = '#0c0f18'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cols[(i + j * 3 + Math.floor(r() * 2)) % cols.length]; g.fillRect(i * q + 3, j * q + 3, q - 6, q - 6); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(i * q + 6, j * q + 6, q - 24, 5); }
  g.strokeStyle = '#d9b25a'; g.lineWidth = 8; g.beginPath(); g.arc(s / 2, s / 2, s * 0.36, 0, TAU); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(s / 2, s / 2, s * 0.22, 0, TAU); g.stroke();
}));
const plankTex = () => once('plank', () => canvasTex(512, (g, s) => {
  const r = rng(19); g.fillStyle = '#2b1a10'; g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 64) { g.fillStyle = `hsl(${26 + r() * 10},${45 + r() * 15}%,${34 + r() * 14}%)`; g.fillRect(x + 6, 0, 52, s); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(30,16,6,${0.15 + r() * 0.3})`; g.fillRect(x + 8 + r() * 46, r() * s, 2, 20 + r() * 90); } }
  for (let y = 40; y < s; y += 256) { g.fillStyle = '#6d8b3a'; g.fillRect(0, y, s, 14); }
}));

// 朝の低い日差しでは影が伸びるので、影を写す範囲を広げる
let SUNREF = null;
const wide = (sun, n) => { const c = sun.shadow.camera; if (c.right === n) return; Object.assign(c, { left: -n, right: n, top: n, bottom: -n }); c.updateProjectionMatrix(); };

// ───── 材質
const std = (k, o) => once('m-' + k, () => new THREE.MeshStandardMaterial(o));
const M = {
  paving: () => std('paving', { map: stoneTex('paving', '#c9c0a4', '#4a4534', ['#5d7a35', '#769548', '#44602a']), roughness: 0.86, vertexColors: true }),
  rock: () => std('rock', { map: stoneTex('rock', '#7d786a', '#26241e', ['#3f5c2c', '#56743a'], 3), roughness: 0.95, vertexColors: true }),
  sand: () => std('sand', { map: stoneTex('sand', '#c9885a', '#5a3522', null, 4), roughness: 0.8, vertexColors: true }),
  plank: () => std('plank', { map: plankTex(), roughness: 0.75, vertexColors: true }),
  moss: () => std('moss', { map: stoneTex('moss', '#8ca06a', '#2f3b22', ['#4f7a2c', '#81a947', '#a8c35e'], 3), roughness: 0.95, vertexColors: true }),
  tileBlue: () => std('tileb', { map: tileTex('blue', ['#1e4f9a', '#2b74b4', '#38a0b8', '#173a72']), roughness: 0.3, metalness: 0.2, vertexColors: true }),
  tileViolet: () => std('tilev', { map: tileTex('violet', ['#3b2a6e', '#5a3f94', '#2a2158', '#6a4a9a']), roughness: 0.2, metalness: 0.35, vertexColors: true }),
  gold: () => std('gold', { map: stoneTex('gold', '#e0b85a', '#6a4a16', null, 5), roughness: 0.35, metalness: 0.65, vertexColors: true }),
  plain: () => std('plain', { roughness: 0.85, vertexColors: true }),
  wood: () => std('wood', { color: '#7a4a2a', roughness: 0.7 }),
  bronze: () => std('bronze', { color: '#9a7440', roughness: 0.38, metalness: 0.75 }),
  leaf: () => std('leaf', { roughness: 0.6, vertexColors: true, side: THREE.DoubleSide }),
  mirror: () => std('mirror', { color: '#dff6ff', roughness: 0.04, metalness: 1, emissive: lin('#335566'), emissiveIntensity: 0.5 }),
};
// 灯る文様。場所ごとに別の材質にし、通った順に明かりを戻す
const glyphs = Array.from({ length: 7 }, (_, k) => std('gl' + k, { color: '#1a2628', emissive: lin(['#3fe0c8', '#7fe06a', '#ffa040', '#b48cff', '#ff7a50', '#ffd060', '#ffe9a0'][k]), emissiveIntensity: 0.15, emissiveMap: glyphTex(), roughness: 0.8 }));
const flameMat = () => std('flame', { color: '#402008', emissive: lin('#ffb24a'), emissiveIntensity: 3 });
const crystalMat = () => std('crystal', { color: '#0c4a52', emissive: lin('#2fe0d8'), emissiveIntensity: 1.2, roughness: 0.2 });
const glow = (k, color, a, side = THREE.DoubleSide) => once('glow-' + k, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, side }));
const halo = () => once('halo', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const sprite = (p, size, color, a = 0.8) => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false }))); o.position.set(...p); o.scale.setScalar(size); return o; };
const waterTex = () => once('water', () => canvasTex(512, (g, s) => {
  const r = rng(3); g.clearRect(0, 0, s, s);
  for (let k = 0; k < 260; k++) { g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.5})`; g.lineWidth = 1 + r() * 4; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 6, y + 30, x - 6, y + 60, x + 2, y + 40 + r() * 80); g.stroke(); }
}));

// ───── 部品
// 石を積んだ柱。上の端の高さ h まで地面から立てる
const pillar = (list, x, z, h, w, c, r) => {
  for (let y = GROUND; y < h - 0.05; y += 0.9) { const t = Math.min(0.9, h - y); list.push(paint(put(block(w, t - 0.05, w), [x + (r() - 0.5) * 0.08, y + t / 2, z + (r() - 0.5) * 0.08], [0, (r() - 0.5) * 0.12, 0]), c)); }
  list.push(paint(put(block(w + 0.2, 0.18, w + 0.2), [x, h - 0.09, z]), c));
};
const frond = () => once('frond', () => { const v = []; for (const [a, l] of [[0, 1], [0.9, 0.85], [-0.9, 0.85], [2.1, 0.7], [-2.1, 0.7], [3.14, 0.8]]) { const c = Math.cos(a), s = Math.sin(a), P = (u, w, y) => [c * u - s * w, y, s * u + c * w]; v.push(...P(0, 0, 0), ...P(l * 0.55, 0.17, 0.34), ...P(l, 0, 0.14), ...P(0, 0, 0), ...P(l, 0, 0.14), ...P(l * 0.55, -0.17, 0.34)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(v.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); return paint(g, '#ffffff'); });
const bigHead = (scale, blank) => { // 架空の神像の頭。大きな丸い額、閉じた口、二つの円い目の座
  const stone = [], dark = [], x = Math.SQRT1_2;
  const face = (u, v, out) => [(out + u) * x, v, (out - u) * x]; // u=右、v=上、out=正面
  stone.push(paint(put(orb(2.6, 28, 20), [0, 0, 0], [0, 0, 0], [1, 1.12, 1]), '#8d8a74'));
  stone.push(paint(put(new THREE.TorusGeometry(2.55, 0.24, 8, 40), [0, 1.55, 0], [Math.PI / 2, 0, 0], [0.92, 0.92, 1]), '#a59a6a'));
  for (const s of [-1, 1]) {
    stone.push(paint(put(block(1.45, 0.3, 0.5), face(s * 0.98, 0.95, 2.42), [0, Math.PI / 4, -s * 0.12]), '#76735f'));
    stone.push(paint(put(new THREE.TorusGeometry(0.52, 0.15, 8, 28), face(s * 0.98, 0.3, 2.38), [0, Math.PI / 4, 0]), '#a9a282'));
    dark.push(paint(put(orb(0.46, 18, 12), face(s * 0.98, 0.3, 2.14), [0, Math.PI / 4, 0], [1, 1, 0.6]), '#15130f'));
    stone.push(paint(put(pole(0.34, 0.5, 1.5, 10), face(s * 2.6, -0.1, 0.1), [0, 0, 0]), '#7f7b66'));
  }
  stone.push(paint(put(new THREE.ConeGeometry(0.42, 1.25, 4), face(0, -0.3, 2.7), [0, Math.PI / 4, 0]), '#9a957c'));
  stone.push(paint(put(block(1.5, 0.22, 0.5), face(0, -1.35, 2.28), [0, Math.PI / 4, 0]), '#6a6654'), paint(put(block(1.2, 0.16, 0.5), face(0, -1.65, 2.14), [0, Math.PI / 4, 0]), '#85806a'));
  const g = new THREE.Group(); g.add(joined(stone, M.plain()), joined(dark, M.plain())); g.scale.setScalar(scale); g.userData.face = face;
  return g;
};
const eyeball = (r) => { const g = new THREE.Group(), white = mesh(orb(r, 20, 14), std('eyew', { color: '#f4f1e4', roughness: 0.1 })), iris = mesh(orb(r * 0.55, 16, 12), std('eyei', { color: '#19d3c5', emissive: lin('#19d3c5'), emissiveIntensity: 1.2 })); iris.position.set(r * 0.4, 0.02, r * 0.4); g.add(white, iris); return g; };

const SPOTS = [[34.8, 20.6], [34.8, 17.2]];

export default {
  ground: GROUND, dust: [0.12, 0.05, '#c8ffe8'],
  floor: { main: ['#ffffff', '#d9d4c4'], floor: ['#ffffff', '#d9d4c4'], vine: ['#ffffff', '#d8c8a8'], wall: ['#b8b098', '#a8a088'] },
  rail: { color: '#8d8468', roughness: 0.75 }, trim: null, skirt: 1.6, thick: 0.35,
  mat(name) { return name === 'vine' ? M.plank() : name === 'wall' ? M.rock() : M.paving(); },
  side(name) { return name === 'vine' ? std('vside', { color: '#3a2616', roughness: 0.9, side: THREE.DoubleSide }) : std('side', { map: stoneTex('side', '#77705a', '#24211a', ['#3f5c2c'], 3), roughness: 0.95, side: THREE.DoubleSide }); },
  rails(list) { // 低い石の欄干と丸い頭の柱
    const stone = [], cap = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.2));
      stone.push(paint(block(L, h * 2, q.e[2] * 2), '#a89e80').applyMatrix4(X), paint(put(block(L + 0.02, 0.08, q.e[2] * 2 + 0.08), [0, h, 0]), '#c2b790').applyMatrix4(X));
      for (let i = 0; i <= n; i++) cap.push(paint(put(orb(0.1, 8, 6), [-L / 2 + i * L / n, h + 0.1, 0]), '#d2b060').applyMatrix4(X));
    }
    const g = new THREE.Group(); g.add(joined(stone, M.plain()), joined(cap, M.plain())); return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), r = rng(Math.round(m.x * 13 + m.z * 7) + 1);
    if (m.skin === 'gear') {
      const s = new THREE.Shape(), n = 14 * 4; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = i % 4 < 2 ? m.r + 0.3 : m.r - 0.02; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
      const body = new THREE.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: false }); body.rotateX(Math.PI / 2); body.translate(0, -0.02, 0);
      const top = []; top.push(paint(put(new THREE.TorusGeometry(m.r * 0.72, 0.035, 6, 48), [0, 0.012, 0], [Math.PI / 2, 0, 0]), '#e8c878'), paint(put(pole(0.32, 0.32, 0.04, 20), [0, 0.02, 0]), '#e8c878'));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; top.push(paint(put(block(m.r * 0.6, 0.02, 0.14), [Math.cos(a) * m.r * 0.4, 0.012, -Math.sin(a) * m.r * 0.4], [0, a, 0]), '#e8c878'), paint(put(pole(0.14, 0.14, 0.03, 12), [Math.cos(a + 0.5) * m.r * 0.72, 0.02, -Math.sin(a + 0.5) * m.r * 0.72]), '#3a2c18')); }
      g.add(mesh(body, std('gearbody', { color: '#c89050', roughness: 0.38, metalness: 0.65, emissive: lin('#3a2408') })), joined(top, M.plain()), joined([paint(put(pole(0.4, 0.55, m.y - 0.45 - GROUND, 10), [0, (GROUND - m.y - 0.45) / 2, 0]), '#5a5446')], M.plain()));
      g.position.set(m.x, m.y, m.z); kit.anim.push((t, w) => { g.rotation.y = m.w * w.t + (m.ph || 0); });
      return g;
    }
    if (m.skin === 'gate') {
      g.add(joined([paint(put(block(0.62, 1.5, 0.74), [0, 0.75, 0]), '#8d86a8'), paint(put(block(0.72, 0.2, 0.78), [0, 1.5, 0]), '#c7b270'), paint(put(block(0.66, 0.1, 0.77), [0, 0.5, 0]), '#5c5678')], M.plain()));
      const face = mesh(put(new THREE.PlaneGeometry(0.5, 0.5), [0.32, 1.0, 0], [0, Math.PI / 2, 0]), glyphs[3], false); g.add(face);
    } else if (m.skin === 'brick') {
      g.add(joined([paint(block(0.8, 0.46, 0.86), ['#b9774c', '#a86a44', '#c98a5a'][Math.floor(r() * 3)]).translate(0, 0.23, 0), paint(block(0.76, 0.46, 0.86), ['#b9774c', '#a86a44', '#c98a5a'][Math.floor(r() * 3)]).translate(0, 0.71, 0)], M.plain()));
    } else if (m.skin === 'boulder') {
      const geo = new THREE.IcosahedronGeometry(1.2, 2), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.06 * Math.sin(v.x * 7) * Math.sin(v.y * 6 + 1) * Math.sin(v.z * 8); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
      geo.computeVertexNormals();
      const rock = new THREE.Group(); rock.add(mesh(paint(geo, '#b8a488'), M.plain()));
      rock.add(mesh(new THREE.TorusGeometry(1.22, 0.06, 6, 48), std('rockline', { color: '#5a3f24', roughness: 0.7 })));
      rock.add(mesh(new THREE.PlaneGeometry(0.85, 0.85).translate(0, 0, 1.25), glyphs[4], false));
      // 大岩の上を後ろ向きに走るとかげ
      const lizard = new THREE.Group(), lm = std('lizard', { color: '#5fd04a', roughness: 0.5 });
      const body = mesh(orb(0.14, 12, 8), lm); body.scale.set(2, 0.7, 0.9); const head = mesh(orb(0.1, 10, 8), lm); head.position.set(0.32, 0.04, 0); const tail = mesh(new THREE.ConeGeometry(0.07, 0.45, 8).rotateZ(Math.PI / 2), lm); tail.position.x = -0.45;
      lizard.add(body, head, tail); const legs = [];
      for (const [x, z] of [[0.18, 0.14], [0.18, -0.14], [-0.18, 0.14], [-0.18, -0.14]]) { const l = mesh(block(0.06, 0.03, 0.2), lm); l.position.set(x, -0.05, z); lizard.add(l); legs.push(l); }
      for (const s of [-1, 1]) { const e = mesh(orb(0.03, 6, 4), std('lzeye', { color: '#111' })); e.position.set(0.38, 0.09, s * 0.05); lizard.add(e); }
      lizard.position.y = 1.34;
      g.add(rock, lizard);
      let last = m.x;
      kit.anim.push((t, w) => {
        const dx = m.x - last; last = m.x; rock.rotation.z -= dx / 1.2;
        lizard.rotation.y = w.st.roll === 1 ? 0 : Math.sin(t * 0.7) * 0.4; // 転がる向き(-x)へは尻を向けて走る
        lizard.position.y = 1.34 + (w.st.roll === 1 ? Math.abs(Math.sin(t * 22)) * 0.08 : 0);
        legs.forEach((l, i) => { l.rotation.y = w.st.roll === 1 ? Math.sin(t * 24 + i * 2) * 0.7 : 0; });
      });
    } else if (m.skin === 'frog') {
      const fm = std('frog', { color: '#6fa06a', roughness: 0.75 }), body = new THREE.Group();
      const b = mesh(orb(0.3, 16, 12), fm); b.scale.set(1.1, 0.8, 1.1); b.position.y = 0.24; body.add(b);
      for (const s of [-1, 1]) { const e = mesh(orb(0.11, 10, 8), fm); e.position.set(0.14 + s * 0.14, 0.48, 0.14 - s * 0.14); const i = mesh(orb(0.055, 8, 6), std('frogeye', { color: '#ffe060', emissive: lin('#ffc020'), emissiveIntensity: 0.6 })); i.position.set(e.position.x + 0.07, 0.5, e.position.z + 0.07); const leg = mesh(orb(0.14, 10, 8), fm); leg.scale.set(1.4, 0.5, 0.8); leg.position.set(s * 0.28, 0.08, -s * 0.28); body.add(e, i, leg); }
      const mouth = mesh(block(0.02, 0.025, 0.3), std('frogmouth', { color: '#2b3a22' })); mouth.position.set(0.23, 0.26, 0.23); mouth.rotation.y = Math.PI / 4; body.add(mouth);
      g.add(body); g.position.set(m.x, m.y, m.z); let jump = 0;
      kit.anim.push((t, w) => { const near = Math.hypot(w.ball.x - m.x, w.ball.z - m.z) < 1.4; if (near && jump <= 0) jump = 1; jump = Math.max(-1.5, jump - 0.022); body.position.y = jump > 0 ? Math.sin(jump * Math.PI) * 0.8 : 0; body.scale.y = 1 + 0.05 * Math.sin(t * 5); });
      return g;
    } else if (m.skin === 'raft') {
      const slab = [paint(put(pole(1.05, 0.8, 0.26, 24), [0, -0.13, 0]), '#d9cfae')];
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; slab.push(paint(put(orb(0.34, 10, 6), [Math.cos(a) * 1.05, -0.12, Math.sin(a) * 1.05], [0, -a, 0.25], [1.3, 0.22, 0.75]), i % 2 ? '#ff9ec4' : '#ffc3da')); }
      g.add(joined(slab, M.plain()));
      // 下から押し上げる水の柱
      const water = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#63e4ff', map: waterTex(), transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
      const foam = sprite([0, -0.3, 0], 2.4, '#aef4ff', 0.5); g.add(water, foam);
      let sink = 0; // 着いた後は沈んで神像の顔を見せる
      kit.anim.push((t, w) => { sink = w.done ? Math.min(3.5, sink + 0.04) : 0; g.visible = sink < 3.4; g.position.set(m.px, m.py - sink, m.pz); const h = Math.max(0.2, m.py - sink - 0.26 - GROUND); water.scale.y = h; water.position.y = -0.26 - h / 2; water.material.map.offset.y = t * 0.9; });
      return g;
    } else return null;
    kit.anim.push(() => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); });
    return g;
  },
  check(c, i, kit) { // 通ると炎がともる石の灯明
    const g = new THREE.Group(), x = c.x + 0.3, z = c.z + 0.3;
    g.add(joined([paint(put(pole(0.2, 0.28, 0.16, 8), [0, 0.08, 0]), '#8d8468'), paint(put(pole(0.09, 0.13, 0.8, 8), [0, 0.54, 0]), '#a89e80'), paint(put(pole(0.27, 0.12, 0.2, 8), [0, 1.03, 0]), '#c7b270')], M.plain()));
    const fm = flameMat().clone(), flame = mesh(put(orb(0.15, 10, 8), [0, 0, 0], [0, 0, 0], [0.9, 1.7, 0.9]), fm, false), h = sprite([0, 1.3, 0], 2, '#ff9a30', 0.7); flame.position.y = 1.3; g.add(flame, h); g.position.set(x, c.h, z);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; fm.emissiveIntensity = k * 3; flame.scale.setScalar(0.25 + 0.75 * k); flame.scale.y *= 1 + 0.2 * Math.sin(t * 11 + i * 2); h.material.opacity = k * 0.6; });
    return g;
  },
  goal(G, kit) { // 額の目の座
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    g.add(joined([paint(put(new THREE.TorusGeometry(0.85, 0.16, 10, 48), [x, G.h + 0.1, z], [Math.PI / 2, 0, 0]), '#e0b85a'), paint(put(new THREE.TorusGeometry(1.12, 0.07, 8, 48), [x, G.h + 0.04, z], [Math.PI / 2, 0, 0]), '#19d3c5')], M.plain()));
    const beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 6, 28, 1, true), glow('goal', '#ffd070', 0.14))); beam.position.set(x, G.h + 3, z); g.add(beam);
    kit.anim.push((t, w) => { beam.scale.x = beam.scale.z = w.done ? 1.3 : 1 + 0.04 * Math.sin(t * 3); beam.visible = !w.done; });
    return g;
  },
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#040a18'], [0.45, '#0c2434'], [0.7, '#163e44'], [1, '#08191c']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(200,240,255,${r() * 0.7})`; g.fillRect(r() * W, r() * H * 0.6, 1.5, 1.5); }
  },
  mood: (() => {
    const HAZE = ['#0e3440', '#14402e', '#3a2a1a', '#221c4a', '#4a2418', '#10304e', '#3a3050'].map(lin), SUN = ['#a8d8ff', '#c8ffd0', '#ffc080', '#b0a0ff', '#ffa070', '#a0d0ff', '#ffd9a0'].map(lin), DAWN = lin('#ffbc60'), HDAWN = lin('#eaa6ae'), HFLY = lin('#123e4a'), c = new THREE.Color();
    const LOW = new THREE.Vector3(-24, 12.5, 20), base = new THREE.Vector3(); // 朝日は画面の左から低く差し、長い影を引く
    let p = 0, dawn = 0, low = false;
    let air = 0; // 打ち上げ中は遺跡を見渡せるよう明るくする
    return (t, w, { sun, rim, haze, bloom, scene, ball, dt }) => {
      SUNREF = sun;
      const b = ball.position, k = dt || 0.016;
      // 場所は玉の位置で決める
      const zone = b.y > 12.5 && b.z > 40 ? 0 : b.z > 31 ? (b.x > 15 ? 1 : 0) : b.x > 29.6 ? (b.z > 22.5 ? 2 : 3) : b.z > 13.2 && b.x > 10 ? 4 : b.z > 6.5 ? 5 : 6;
      p += (zone - p) * Math.min(1, k * 2);
      const i = Math.min(5, Math.floor(p)), f = clamp(p - i);
      dawn = w.done ? Math.min(1, dawn + k * 0.45) : w.t < 0.5 ? 0 : Math.max(0, dawn - k);
      // 額に光が届いてから、少し遅れて谷が明ける
      const day = clamp((dawn - 0.2) / 0.8);
      if (dawn > 0) { if (!low) base.copy(sun.position); low = true; sun.position.lerpVectors(base, LOW, clamp(dawn * 2)); }
      else if (low) { sun.position.copy(base); low = false; }
      wide(sun, dawn > 0 ? 36 : 17);
      // 灯りは中間点を通るごとに少しずつ戻る
      const lit = clamp((w.checkIndex + 1) / 6);
      haze.near = mix(5, 34, day); haze.far = mix(26, 125, day);
      haze.color.copy(c.copy(HAZE[i]).lerp(HAZE[i + 1], f)).lerp(HDAWN, day);
      sun.color.copy(c.copy(SUN[i]).lerp(SUN[i + 1], f)).lerp(DAWN, dawn); sun.intensity = mix(2.5 + lit * 0.6, 8.5, dawn);
      if (rim) rim.intensity = mix(1.6, 1.1, day);
      if (scene) scene.environmentIntensity = mix(0.56 + lit * 0.2, 0.85, day);
      air += ((w.st?.fly ? 1 : 0) - air) * Math.min(1, k * 3);
      haze.color.lerp(HFLY, air * 0.85);
      sun.intensity += air * 1.6; haze.far += air * 30; if (scene) scene.environmentIntensity += air * 0.5;
      if (bloom) bloom.strength = mix(0.55, 0.42, dawn);
      glyphs.forEach((m, n) => {
        const on = n <= w.checkIndex + 1 ? 1 : 0;
        const wave = w.done ? clamp(dawn * 3 - (6 - n) * 0.3) * 3 : 0; // 額から順に光が走る
        m.emissiveIntensity += (0.18 + on * 1.35 + wave + (on ? 0.25 * Math.sin(t * 2 + n) : 0) - m.emissiveIntensity) * 0.1;
      });
      DAWNS.forEach((f2) => f2(dawn, t, b, day, air));
    };
  })(),
  build(kit) {
    const { group, anim, low } = kit, r = rng(41), add = (...o) => group.add(...o);
    DAWNS.length = 0;
    group.addEventListener('removed', () => { if (SUNREF) wide(SUNREF, 17); }); // 影の範囲はほかの面と共有なので戻す
    // 打ち上げの見せ場。飛ぶ道に金の輪を浮かべ、玉は光の尾を引く
    const hoops = [[16.84, 10.95], [14.28, 15], [12.16, 12.2]].map(([z, y], i) => {
      const o = fx(new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.09, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffd060', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
      o.position.set(6.8, y, z); o.lookAt(6.8, y + [7, 0, -6][i] * 0.3, z - 1); add(o); return { o, z, k: 0 };
    });
    const trail = Array.from({ length: 56 }, () => { const o = sprite([0, -9, 0], 1, '#ffdc80', 0); o.material.fog = false; add(o); return { o }; });
    // 尾は l-ruins.js の打ち上げの弧と同じ式で過去の位置を出すので、描画の速さによらず途切れない
    let arc = null;
    const along = (o, a) => {
      const k = a.t / 2.3, up = 15 - a.y, down = 15 - 6.6, m = Math.sqrt(up) / (Math.sqrt(up) + Math.sqrt(down));
      o.set(a.x + (6.8 - a.x) * k, k < m ? 15 - up * (1 - k / m) ** 2 : 15 - down * ((k - m) / (1 - m)) ** 2, a.z + (10.6 - a.z) * k);
    };
    anim.push((t, w) => {
      const b = w.ball, f = w.st.fly, flying = !!f;
      if (flying) arc = { x: f.x, y: f.y, z: f.z, t0: w.t - f.t };
      else if (!w.st.landed) arc = null;
      trail.forEach((q, i) => {
        const tau = arc ? w.t - arc.t0 - (i + 4) * 0.017 : -1, a = 1 - i / trail.length;
        q.o.visible = tau > 0 && tau < 2.3;
        if (!q.o.visible) return;
        along(q.o.position, { x: arc.x, y: arc.y, z: arc.z, t: tau });
        q.o.material.opacity = 0.75 * a; q.o.scale.setScalar(0.25 + 1.4 * a * a);
      });
      for (const q of hoops) { if (flying && Math.abs(b.z - q.z) < 0.6) q.k = 1; q.k = Math.max(0, q.k - 0.012); q.o.scale.setScalar(1 + 0.5 * q.k); q.o.material.opacity = 0.3 + 0.7 * q.k + 0.08 * Math.sin(t * 4 + q.z); q.o.visible = !w.done; }
    });
    // 朝。神像の足元から光の輪と筋が地面を走る
    const runs = [];
    const runner = (g, x, z, delay) => { const o = fx(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffcf70', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }))); o.position.set(x, GROUND + 0.45, z); add(o); runs.push({ o, delay }); };
    for (let i = 0; i < 7; i++) runner(new THREE.RingGeometry(5 + i * 5.5, 5.35 + i * 5.5, 96).rotateX(-Math.PI / 2), 4, 6, i * 0.09);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; runner(new THREE.PlaneGeometry(36, 0.18).rotateX(-Math.PI / 2).translate(23, 0, 0).rotateY(a), 4, 6, 0.1 + (i % 4) * 0.08); }
    DAWNS.push((d, t) => { runs.forEach((q, i) => { const k = clamp((d - q.delay) * 4); q.o.visible = k > 0.01; q.o.material.opacity = k * (0.17 + 0.1 * Math.sin(t * 3 - i)); }); });

    // 神像の周りの花畑と水路。朝の光で色が出る
    const meadow = [], bloomList = [], trees = [];
    for (let k = 0; k < 800; k++) { const a = r() * TAU, q = 5 + r() * 24; meadow.push({ p: [4 + Math.cos(a) * q, GROUND + 0.03, 6 + Math.sin(a) * q], r: [0, r() * TAU, 0], s: 0.5 + r(), c: ['#3f9a4a', '#6ab83c', '#2a8a5a', '#98c848'][Math.floor(r() * 4)] }); }
    for (let k = 0; k < 500; k++) { const a = r() * TAU, q = 5 + r() * 22; bloomList.push({ p: [4 + Math.cos(a) * q, GROUND + 0.3, 6 + Math.sin(a) * q], s: 0.6 + r(), c: ['#ff8ab0', '#ffd860', '#ffffff', '#ff7a50'][Math.floor(r() * 4)] }); }
    // 密林の木立。葉を重ねた冠を幹にのせる
    const stems = [];
    for (let k = 0; k < 110; k++) {
      const a = r() * TAU, q = 12 + r() * 30, x = 4 + Math.cos(a) * q, z = 2 + Math.sin(a) * q, h = 1 + r() * 2.4, c = ['#2f8a44', '#5aa83c', '#1f7a56', '#86b840'][Math.floor(r() * 4)];
      if ((x > 0 && x < 40 && z > 8 && z < 52) || Math.hypot(x + 9, z + 27) < 8) continue; // 道と二体目の神像は空ける
      stems.push(paint(put(pole(0.14, 0.22, h, 6), [x, GROUND + h / 2, z]), '#6a5034'));
      for (let j = 0; j < 9; j++) trees.push({ p: [x + (r() - 0.5) * 1.4, GROUND + h - 0.3 + r() * 0.7, z + (r() - 0.5) * 1.4], r: [(r() - 0.5) * 0.6, r() * TAU, (r() - 0.5) * 0.6], s: 0.8 + r() * 0.8, c });
    }
    add(many(frond(), M.leaf(), meadow, false), many(new THREE.OctahedronGeometry(0.11), std('petal', { roughness: 0.6 }), bloomList, false), many(frond(), M.leaf(), trees), joined(stems, M.plain()));
    // 立石。低い朝日で花畑に長い影を落とす
    const posts = [];
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU + r() * 0.2, q = 8 + (k % 3) * 4 + r() * 2, h = 1.6 + r() * 2.4, x = 4 + Math.cos(a) * q, z = 5 + Math.sin(a) * q; posts.push(paint(put(block(0.55, h, 0.55), [x, GROUND + h / 2, z], [0, r() * 3, 0]), '#a89e80'), paint(put(block(0.85, 0.22, 0.85), [x, GROUND + h + 0.1, z], [0, r() * 3, 0]), '#c2b48c')); }
    add(joined(posts, M.plain()));
    // 打ち上げ中に下の森の葉先が光る
    const tips = [];
    for (const q of meadow.concat(trees)) if (r() < 0.6) { const a = q.r[1]; tips.push(q.p[0] + Math.cos(a) * q.s, q.p[1] + 0.16 * q.s, q.p[2] - Math.sin(a) * q.s); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tips, 3));
    const glint = fx(new THREE.Points(tg, new THREE.PointsMaterial({ map: halo(), color: '#a8ffb8', size: 0.55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); glint.frustumCulled = false; add(glint);
    DAWNS.push((d, t, b, day, air) => { glint.visible = air > 0.02; glint.material.opacity = air * 0.8; M.leaf().emissive.setRGB(0.012 * air + 0.03 * day, 0.075 * air + 0.022 * day, 0.035 * air); });
    // 朝もやの向こうの峰。手前の列は桃色、奥の列は水色に明ける
    const rows = [['#4f6a70', '#e6a8ac', '#5a3448', 41, 1.8], ['#62787a', '#b4daf8', '#4478a8', 48, 5]].map(([night, morn, glowc, far, tall], n) => {
      const list = [];
      for (let k = 0; k < 14; k++) { const u = -46 + k * 7 + r() * 3 + n * 3, f2 = far + r() * 6, h = tall + r() * (n ? 4 : 2.4); list.push(paint(put(new THREE.ConeGeometry(5 + r() * 4, h, 6), [4 - f2 * 0.707 + u * 0.707, GROUND + h / 2 - 0.5, 4 - f2 * 0.707 - u * 0.707]), '#ffffff')); }
      const m = std('hill' + n, { vertexColors: true, roughness: 0.9, fog: false }); add(joined(list, m, false));
      return { m, a: lin(night).multiplyScalar(0.3), b: lin(morn), e: lin(glowc) };
    });
    const mist = Array.from({ length: 18 }, (_, k) => {
      const u = -30 + (k % 9) * 7.5 + r() * 4, f2 = k < 9 ? 24 + r() * 6 : 36 + r() * 3;
      const o = sprite([4 - f2 * 0.707 + u * 0.707, GROUND + 1.4, 4 - f2 * 0.707 - u * 0.707], 1, k < 9 ? '#ffd8c0' : '#f0b8d0', 0); o.scale.set(17, 3.6, 1); o.material.fog = false; add(o); return o;
    });
    DAWNS.push((d, t, b, day) => {
      for (const q of rows) { q.m.color.copy(q.a).lerp(q.b, day); q.m.emissive.copy(q.e).multiplyScalar(day * 0.8); }
      mist.forEach((o, i) => { o.visible = day > 0; o.material.opacity = day * (0.34 + 0.06 * Math.sin(t * 0.6 + i)); o.position.y = GROUND + 1.4 + 0.2 * Math.sin(t * 0.4 + i * 2); });
    });
    // 最初の朝日。谷より先に、額と玉へ斜めの光の筋が届く
    const ray = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.55, 20, 24, 1, true).translate(0, 10, 0), new THREE.MeshBasicMaterial({ color: '#ffc870', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
    ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-24, 12.5, 20).normalize()); add(ray);
    const kiss = sprite([0, -9, 0], 4.5, '#ffb860', 0); kiss.material.fog = false; add(kiss);
    DAWNS.push((d, t, b) => { ray.visible = kiss.visible = d > 0; ray.position.copy(b); kiss.position.set(b.x, b.y + 0.2, b.z); ray.material.opacity = clamp(d * 4) * (0.2 - 0.09 * d); kiss.material.opacity = clamp(d * 4) * (0.6 - 0.35 * d); });
    const canal = std('canal', { color: '#2a7a98', emissive: lin('#0c3a50'), roughness: 0.08, metalness: 0.4 });
    for (const [x, z, w, d] of [[-9, 8, 18, 2], [18, 2, 18, 2], [4, -9, 2, 20]]) { const o = mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), canal, false); o.position.set(x, GROUND + 0.04, z); add(o); }
    const wing = () => { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.1, -0.5, 0.16, -0.12, 0, 0, -0.1, 0, 0, 0.1, 0, 0, -0.1, 0.5, 0.16, -0.12], 3)); g2.computeVertexNormals(); return g2; };
    const bird = new THREE.MeshBasicMaterial({ color: '#fff6e8', side: THREE.DoubleSide, fog: false }), flock = [];
    for (let i = 0; i < 16; i++) { const o = new THREE.Mesh(wing(), bird); o.visible = false; add(o); flock.push(o); }
    let born = 0;
    DAWNS.push((d, t) => { born = d > 0.2 ? born || t : 0; flock.forEach((o, i) => { o.visible = born > 0; if (!born) return; const k = (t - born) * 0.9 + i * 0.13, a = k * 0.45 + i * 0.09; o.position.set(4 + Math.cos(a) * (6 + i % 5), 10 + Math.min(8, (t - born) * 2.2) + (i % 4) * 0.6, 4 + Math.sin(a) * (6 + i % 3)); o.rotation.y = -a; o.scale.set(1, Math.sin(t * 11 + i) * 2.2, 1); }); });

    // ───── 地面: 暗い水と、苔の岩と、しだ
    const floorTex = stoneTex('earth', '#2c4438', '#0b1612', ['#1f4a30', '#2f6a3c', '#13302a'], 3).clone(); floorTex.repeat.set(30, 30); floorTex.needsUpdate = true;
    const land = mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), std('land', { map: floorTex, roughness: 0.95 })); land.position.set(18, GROUND, 24); land.castShadow = false; add(land);
    DAWNS.push((d, t, b, day, air) => { land.material.color.setRGB(1 + 4.6 * day, 1 + 2.5 * day + 1.3 * air, 1 + 0.4 * day + 1.2 * air); });
    // 道の下と手前を避けずに置ける低い物だけを撒く。玉より低い物は玉を隠さない
    const rocks = [], ferns = [], caps = [], shards = [];
    for (let k = 0; k < 900; k++) {
      const x = -12 + r() * 60, z = -10 + r() * 68, q = r();
      if (q < 0.34) rocks.push({ p: [x, GROUND + 0.15, z], r: [r(), r() * 3, r()], s: [0.3 + r() * 1.1, 0.2 + r() * 0.8, 0.3 + r()], c: ['#56685a', '#425548', '#6a705c'][Math.floor(r() * 3)] });
      else if (q < 0.9) ferns.push({ p: [x, GROUND + 0.02, z], r: [0, r() * TAU, 0], s: 0.6 + r() * 1.4, c: ['#2f8a4a', '#1f6a46', '#58a83c', '#1a7a6a'][Math.floor(r() * 4)] });
      else if (q < 0.95) caps.push({ p: [x, GROUND + 0.35, z], r: [0, r() * 3, 0], s: 0.5 + r() * 0.9 });
      else shards.push({ p: [x, GROUND + 0.4, z], r: [(r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7], s: [0.5 + r() * 0.5, 0.8 + r() * 1.4, 0.5 + r() * 0.5] });
    }
    add(many(paint(new THREE.IcosahedronGeometry(1, 0), '#ffffff'), M.plain(), rocks), many(frond(), M.leaf(), ferns, false));
    add(many(new THREE.SphereGeometry(0.34, 10, 6, 0, TAU, 0, Math.PI / 2), crystalMat(), caps, false), many(new THREE.OctahedronGeometry(0.36), crystalMat(), shards, false));
    // 倒れた柱と折れた柱
    const ruin = [];
    for (const [x, z, h] of [[2, 26, 5], [6, 30, 3], [10, 26, 4], [19, 24, 3.4], [25, 26, 5.5], [15, 5, 6], [22, 6, 4], [29, 9, 6.5], [38, 12, 5], [20, 44, 3], [28, 42, 4.2], [36, 40, 3], [41, 30, 2.5], [9, 37, 3.6], [-3, 20, 7], [12, -3, 8], [24, -2, 6]]) {
      for (let y = 0; y < h; y += 0.8) ruin.push(paint(put(pole(0.65, 0.7, 0.74, 10), [x, GROUND + y + 0.4, z], [0, r() * 3, (r() - 0.5) * 0.04]), r() < 0.5 ? '#8d8a74' : '#76745f'));
      ruin.push(paint(put(block(1.7, 0.3, 1.7), [x, GROUND + h + 0.1, z], [0, r(), (r() - 0.5) * 0.3]), '#a09a7e'));
      ruin.push(paint(put(pole(0.6, 0.6, 2.4, 10), [x + 1.8, GROUND + 0.5, z + 0.8], [0, r() * 3, Math.PI / 2]), '#7a7862'));
    }
    add(joined(ruin, M.plain()));

    // ───── 足場を支える石の柱と、足場ごとの床の敷き方
    const sup = [];
    const slab = (x, z, w, d, h, m, gk, ring = true) => {
      const g = new THREE.PlaneGeometry(w - 0.12, d - 0.12).rotateX(-Math.PI / 2), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4);
      paint(g, '#ffffff'); const o = mesh(g, m); o.castShadow = false; o.position.set(x + w / 2, h + 0.008, z + d / 2); add(o);
      for (const [px, pz] of [[x + 0.55, z + 0.55], [x + w - 0.55, z + 0.55], [x + 0.55, z + d - 0.55], [x + w - 0.55, z + d - 0.55]]) if (h < 13) pillar(sup, px, pz, h - 1.5, 0.8, '#77725c', r); // 額の足場は神像の頭が支える
      if (h < 13) sup.push(paint(put(block(w - 0.1, 0.35, d - 0.1), [x + w / 2, h - 1.72, z + d / 2]), '#8d8468'));
      if (ring) { // 側面の灯る文様の帯
        for (const [bx, bz, len, rot] of [[x + w / 2, z + d + 0.011, w, 0], [x + w + 0.011, z + d / 2, d, Math.PI / 2]]) {
          const q = new THREE.PlaneGeometry(len - 0.3, 0.55), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (len - 0.3) / 2.2, u.getY(i) * 0.25);
          const p2 = mesh(q, glyphs[gk], false); p2.position.set(bx, h - 0.62, bz); p2.rotation.y = rot; add(p2);
        }
      }
    };
    slab(4, 46, 4, 4, 13, M.moss(), 0); slab(12, 32, 4, 4, 9.5, M.moss(), 0); slab(31, 32, 4, 4, 8.2, M.moss(), 1); slab(22, 32, 3, 4, 8.7, M.moss(), 1);
    slab(30, 16, 7, 6, 7.8, M.tileViolet(), 3); slab(5, 14, 5, 6, 4.2, M.plank(), 5); slab(2, 8, 6, 5, 6, M.tileBlue(), 5); slab(2, 2, 4, 4, 14, M.gold(), 6);
    // 坂。赤い砂岩の敷石と、奥の彫り壁
    {
      const g = new THREE.PlaneGeometry(1, 1, 40, 4), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { const x = 10 + (P.getX(i) + 0.5) * 20, z = 14 + (0.5 - P.getY(i)) * 6; P.setXYZ(i, x, 4.2 + 3.6 * (x - 10) / 20 + 0.01, z); uv.setXY(i, x / 4, z / 4); }
      g.computeVertexNormals(); paint(g, '#ffffff'); const o = mesh(g, M.sand()); o.castShadow = false; add(o);
      const wall = [], lamps = [];
      for (let x = 10; x < 30; x += 1) {
        const h = 4.2 + 3.6 * (x + 0.5 - 10) / 20;
        wall.push(paint(put(block(0.98, h - GROUND + 2.4, 0.7), [x + 0.5, (h + 2.4 + GROUND) / 2, 13.4]), x % 4 < 2 ? '#a8674a' : '#96593f'));
        wall.push(paint(put(block(1.02, 0.3, 0.95), [x + 0.5, h + 2.55, 13.4]), '#d09a68'));
        if (x % 4 === 1) { wall.push(paint(put(block(0.5, 2.4, 0.3), [x + 0.5, h + 1.2, 13.85]), '#c98a5a')); lamps.push([x + 0.5, h + 2.35, 14.1]); }
        if (x % 4 === 3) { const q = mesh(new THREE.PlaneGeometry(1.3, 1.3), glyphs[4], false); const u = q.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.25 + (x % 3) * 0.25, u.getY(i) * 0.25); q.position.set(x + 0.5, h + 1.15, 13.77); add(q); }
        pillar(sup, x + 0.5, 19.3, h - 1.6, 0.7, '#8a5640', r);
      }
      add(joined(wall, M.plain()));
      for (const [x, y, z] of lamps) { const f = mesh(put(orb(0.16, 10, 8), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), flameMat(), false); f.position.set(x, y, z); const s = sprite([x, y, z], 2.2, '#ff7a30', 0.55); add(f, s); anim.push((t, w) => { const k = w.checkIndex >= 2 ? 1 : 0.15; f.scale.setScalar(k * (1 + 0.15 * Math.sin(t * 9 + x))); s.material.opacity = 0.55 * k; }); }
    }
    // 樋の下の柱
    for (const [x, z, h] of [[9.5, 48, 11.9], [13.4, 46.2, 10.6], [14, 42, 9.7], [14, 38, 9.2]]) pillar(sup, x, z, h, 0.9, '#6f7a5c', r);
    add(joined(sup, M.plain()));

    // ───── 1 滝と岩壁と入口
    {
      const cliff = [];
      for (let z = 40; z < 56; z += 1.5) for (let y = GROUND; y < 17; y += 1.6) cliff.push(paint(put(new THREE.IcosahedronGeometry(1.25, 0), [0.4 + r() * 0.5 - (y > 13 ? (y - 13) * 0.3 : 0), y, z + r()], [r() * 3, r() * 3, r()]), r() < 0.3 ? '#34503e' : '#2c3c3c'));
      add(joined(cliff, M.plain()));
      // 彫り込まれた入口
      const arch = [paint(put(block(0.5, 2.8, 0.55), [2.6, 14.4, 46.6]), '#a89e80'), paint(put(block(0.5, 2.8, 0.55), [2.6, 14.4, 49.4]), '#a89e80'), paint(put(new THREE.TorusGeometry(1.4, 0.3, 8, 20, Math.PI), [2.6, 15.8, 48], [0, Math.PI / 2, 0]), '#c2b790'), paint(put(block(1.2, 0.35, 3.8), [3.4, 12.8, 48]), '#8d8468')];
      add(joined(arch, M.plain()));
      const hole = mesh(new THREE.PlaneGeometry(2.4, 3.2), std('hole', { color: '#02060a', roughness: 1 }), false); hole.position.set(2.45, 14.5, 48); hole.rotation.y = Math.PI / 2; add(hole);
      const falls = (x, z, w, h, y, op, speed) => {
        const tx = waterTex().clone(); tx.repeat.set(w / 3, h / 5); tx.needsUpdate = true;
        const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, color: '#8fe8f4', transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
        o.position.set(x, y, z); o.rotation.y = Math.PI / 2; add(o); anim.push((t) => { tx.offset.y = t * speed; });
      };
      falls(2.1, 43.4, 4.6, 19, 7.5, 0.75, 0.8); falls(2.0, 52.6, 4.6, 19, 7.5, 0.75, 0.9); falls(1.6, 48, 6, 6, 19, 0.6, 0.7);
      for (let k = 0; k < 16; k++) { const s = sprite([2.6 + r(), GROUND + 0.6 + r(), 41 + r() * 14], 2 + r() * 2.4, '#8fd8e8', 0.22); add(s); anim.push((t) => { s.position.y = GROUND + 0.7 + 0.4 * Math.sin(t * 2 + k); }); }
    }
    // ───── 2 つたの橋
    {
      const rope = std('rope', { color: '#8a9a4a', roughness: 0.9 }), sheets = kit.lv.sheets.filter((s) => s.skin === 'vine');
      for (const s of sheets) {
        const W = s.nu + 1, seg = many(new THREE.CylinderGeometry(0.055, 0.055, 1, 6), rope, Array.from({ length: s.nu * 2 }, () => ({ p: [0, 0, 0] })), false), hang = many(new THREE.CylinderGeometry(0.02, 0.01, 1, 5), rope, Array.from({ length: (s.nu >> 1) * 2 }, () => ({ p: [0, 0, 0] })), false);
        add(seg, hang);
        const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
        let done = false;
        anim.push(() => {
          if (done && !s.awake) return; done = true;
          [0, s.nv].forEach((j, e) => {
            for (let i = 0; i < s.nu; i++) {
              a.fromArray(s.pts[j * W + i]); b.fromArray(s.pts[j * W + i + 1]); a.y += 0.06; b.y += 0.06; d.subVectors(b, a);
              O.position.copy(a).addScaledVector(d, 0.5); O.quaternion.setFromUnitVectors(up, d.clone().normalize()); O.scale.set(1, d.length() * 1.05, 1); O.updateMatrix(); seg.setMatrixAt(e * s.nu + i, O.matrix);
              if (i % 2 === 0) { const L = 0.7 + ((i * 7 + e * 3) % 5) * 0.28; O.position.copy(a); O.position.y -= L / 2 + 0.3; O.quaternion.identity(); O.scale.set(1, L, 1); O.updateMatrix(); hang.setMatrixAt(e * (s.nu >> 1) + (i >> 1), O.matrix); }
            }
          });
          seg.instanceMatrix.needsUpdate = hang.instanceMatrix.needsUpdate = true;
        });
      }
      // 奥にそびえる大木と葉の天蓋
      const trunks = [], leaves = [];
      for (const [x, z, h] of [[18, 27.5, 6.6], [27.5, 28, 9.2]]) {
        for (let y = GROUND; y < h; y += 1.4) trunks.push(paint(put(pole(0.55, 0.7, 1.45, 9), [x + Math.sin(y * 0.7) * 0.25, y + 0.7, z]), '#5a4630'));
        for (let k = 0; k < 90; k++) { const a = r() * TAU, q = r() * 3; leaves.push({ p: [x + Math.cos(a) * q, h - 1.5 + r() * 2.2, z + Math.sin(a) * q * 0.8], r: [(r() - 0.5) * 0.8, r() * TAU, (r() - 0.5) * 0.8], s: 0.8 + r() * 0.9, c: ['#2f8a4a', '#1f6a46', '#58a83c', '#8ac040'][Math.floor(r() * 4)] }); }
      }
      add(joined(trunks, M.plain()), many(frond(), M.leaf(), leaves, false));
      for (let k = 0; k < 60; k++) { const s = sprite([14 + r() * 24, 9 + r() * 5, 27 + r() * 10], 0.16 + r() * 0.14, '#d8ff70', 0.9); add(s); const y = s.position.y, x = s.position.x; anim.push((t) => { s.position.y = y + Math.sin(t * 0.9 + k) * 0.4; s.position.x = x + Math.sin(t * 0.5 + k * 3) * 0.4; s.material.opacity = 0.5 + 0.45 * Math.sin(t * 2.3 + k); }); }
      // 寝ている猿が、近づくと起きて手を振る（架空の生き物）
      const fur = std('fur', { color: '#c08a50', roughness: 0.9 }), skin = std('monk', { color: '#f0d0a0', roughness: 0.8 }), ink = std('ink', { color: '#181210' });
      const mk = new THREE.Group(), head = new THREE.Group(), arm = new THREE.Group(), eyes = [];
      const body = mesh(orb(0.34, 14, 10), fur); body.scale.set(1, 1.15, 1); body.position.y = 0.36; mk.add(body);
      head.position.y = 0.95; const hb = mesh(orb(0.27, 16, 12), fur), mz = mesh(orb(0.16, 12, 8), skin); mz.position.set(0.14, -0.06, 0.14); head.add(hb, mz);
      for (const s of [-1, 1]) { const ear = mesh(orb(0.1, 8, 6), skin); ear.position.set(s * 0.24, 0.1, -s * 0.24); const e = mesh(orb(0.035, 8, 6), ink); e.position.set(0.19 + s * 0.08, 0.05, 0.19 - s * 0.08); head.add(ear, e); eyes.push(e); }
      arm.position.set(0.28, 0.6, -0.12); const al = mesh(pole(0.07, 0.06, 0.55, 8).translate(0, -0.27, 0), fur), hand = mesh(orb(0.09, 8, 6), skin); hand.position.y = -0.56; arm.add(al, hand);
      const tail = mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 20, Math.PI * 1.4), fur); tail.position.set(-0.3, 0.2, -0.2); mk.add(head, arm, tail); mk.position.set(23.5, 8.7, 31.55); add(mk);
      const zz = [0, 1, 2].map((i) => { const s = sprite([0, 0, 0], 0.18 + i * 0.07, '#bfe8ff', 0.8); add(s); return s; });
      let awake = 0;
      anim.push((t, w) => {
        const near = Math.hypot(w.ball.x - 23.5, w.ball.z - 33.8) < 4;
        awake += ((near ? 1 : 0) - awake) * 0.06;
        head.rotation.z = (1 - awake) * 0.5; head.position.y = 0.95 - (1 - awake) * 0.1;
        eyes.forEach((e) => { e.scale.y = 0.2 + awake * 0.8; });
        arm.rotation.z = awake * (2.5 + Math.sin(t * 8) * 0.5);
        zz.forEach((s, i) => { const k = (t * 0.4 + i / 3) % 1; s.position.set(23.6 + k * 0.5, 9.9 + k * 1.3, 31.4); s.material.opacity = (1 - awake) * 0.8 * (1 - k); });
      });
    }
    // ───── 3 歯車の間。奥に大きな歯車と松明
    {
      const wall = [];
      for (let z = 22.5; z < 31; z += 1.1) for (let y = 3; y < 12; y += 1.1) wall.push(paint(put(block(0.8, 1.05, 1.05), [29 - (r() < 0.15 ? 0.3 : 0), y, z]), r() < 0.5 ? '#5c4632' : '#6c5238'));
      add(joined(wall, M.plain()));
      for (const [y, z, R, s, c] of [[10, 29.5, 1.7, 0.5, '#b88840'], [7.6, 27, 1.2, -0.8, '#8a6434'], [10.6, 25.2, 2, 0.35, '#a87a3a'], [6.5, 23.8, 1.4, -0.6, '#c89a50']]) {
        const sh = new THREE.Shape(), n = 12 * 4; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = i % 4 < 2 ? R : R * 0.84; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
        const hole = new THREE.Path(); hole.absarc(0, 0, R * 0.5, 0, TAU, true); sh.holes.push(hole);
        const parts = [paint(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), c)];
        for (let i = 0; i < 4; i++) parts.push(paint(put(block(R * 1.1, 0.18, 0.2), [0, 0, 0.15], [0, 0, i * Math.PI / 4]), c));
        const o = joined(parts, std('gwall', { roughness: 0.4, metalness: 0.6, vertexColors: true })); o.position.set(29.45, y, z); o.rotation.y = Math.PI / 2; add(o); anim.push((t) => { o.rotation.z = t * s; });
      }
      for (const [y, z] of [[11.4, 31.2], [11.4, 22.6]]) { const f = mesh(put(orb(0.22, 10, 8), [0, 0, 0], [0, 0, 0], [1, 1.7, 1]), flameMat(), false); f.position.set(29.6, y, z); const s = sprite([29.8, y, z], 4, '#ff8a30', 0.55); add(f, s); anim.push((t) => { f.scale.y = 1 + 0.2 * Math.sin(t * 12 + z); s.material.opacity = 0.45 + 0.1 * Math.sin(t * 7 + z); }); }
    }
    // ───── 4 鏡の間。天井から落ちる光と、二枚の鏡
    {
      const shaft = (p, rad, h, a) => { const o = fx(new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.5, rad, h, 28, 1, true), glow('shaft', '#cfe0ff', a))); o.position.set(p[0], p[1] + h / 2, p[2]); add(o); return o; };
      const spots = SPOTS.map(([x, z]) => {
        const col = shaft([x, 7.82, z], 1.05, 8, 0.12);
        const ring = mesh(new THREE.TorusGeometry(0.95, 0.07, 8, 40).rotateX(Math.PI / 2), std('spot' + z, { color: '#241c40', emissive: lin('#c8b0ff'), emissiveIntensity: 1 }), false); ring.position.set(x, 7.85, z); add(ring);
        return { col, ring };
      });
      const mirrors = [[31.1, 22.1], [31.1, 15.9]].map(([x, z], i) => {
        add(joined([paint(put(pole(0.2, 0.3, 1.2, 8), [x, 8.4, z]), '#8d86a8'), paint(put(new THREE.TorusGeometry(0.55, 0.1, 8, 28), [x, 9.45, z], [0, Math.PI / 4, 0]), '#e0b85a')], M.plain()));
        const d = mesh(put(pole(0.52, 0.52, 0.07, 28), [0, 0, 0], [Math.PI / 2, 0, 0]), M.mirror()); d.position.set(x, 9.45, z); d.rotation.y = Math.PI / 4; add(d);
        const beam = (from, to) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), v = b.clone().sub(a), o = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, v.length(), 8, 1, true), glow('beam', '#fff0b0', 0.9))); o.position.copy(a).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); add(o); return o; };
        const s = sprite([x + 0.15, 9.45, z + 0.15], 2.4, '#fff0b0', 0.8); add(s);
        return { a: beam([SPOTS[i][0], 8.15, SPOTS[i][1]], [x, 9.45, z]), b: beam([x, 9.45, z], [30.45, 8.8, 18 + i * 0.9]), s };
      });
      anim.push((t, w) => {
        spots.forEach((q, i) => { const done = w.st.mirrors > i, next = w.st.mirrors === i; q.ring.material.emissiveIntensity = done ? 2.6 : next ? 1.2 + 0.8 * Math.sin(t * 5) : 0.3; q.col.visible = next; });
        mirrors.forEach((q, i) => { q.a.visible = q.b.visible = q.s.visible = w.st.mirrors > i && w.st.gate < 1.01 && w.st.roll < 2; });
      });
      // 奥の壁と紫の水晶
      const wall = [], cr = [];
      for (let x = 30; x < 37; x += 1) wall.push(paint(put(block(0.98, 3 + (x % 2), 0.6), [x + 0.5, 7.8 + (3 + (x % 2)) / 2 - 1.6, 14.6 - 1.4]), '#4a4270'));
      add(joined(wall, M.plain()));
      for (let k = 0; k < 24; k++) cr.push({ p: [29.6 + r() * 8, 7.2 + r() * 1.6, 12.6 + r() * 1.4], r: [(r() - 0.5), r() * 3, (r() - 0.5)], s: [0.5, 1 + r() * 1.6, 0.5] });
      add(many(new THREE.OctahedronGeometry(0.34), std('vcr', { color: '#2a1a60', emissive: lin('#a070ff'), emissiveIntensity: 1.3 }), cr, false));
    }
    // ───── 6 梃子。支点と板
    {
      const beam = new THREE.Group();
      beam.add(mesh(block(1.5, 0.26, 4.4), M.wood()), joined([paint(put(block(1.6, 0.32, 0.18), [0, 0, -1.5]), '#c7a050'), paint(put(block(1.6, 0.32, 0.18), [0, 0, 1.5]), '#c7a050')], M.plain()));
      beam.position.set(6.8, 4.0, 16.9); add(beam);
      add(mesh(put(pole(0.4, 0.4, 2.2, 14), [6.8, 3.8, 16.9], [0, 0, Math.PI / 2]), M.bronze()));
      const pad = mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 40).rotateX(Math.PI / 2), std('pad', { color: '#40280c', emissive: lin('#ffc050'), emissiveIntensity: 0.4 }), false); pad.position.set(6.8, 4.24, 18.4); add(pad);
      let kick = 0;
      anim.push((t, w) => {
        const rolled = w.st.roll === 2;
        if (w.st.fly || w.st.landed) kick = Math.min(1, kick + 0.12); else kick = 0;
        beam.rotation.x = rolled ? mix(-0.05, 0.09, kick) : -0.02; // 大岩が乗ると奥が沈み、手前が跳ねる
        pad.material.emissiveIntensity = rolled && !w.st.landed ? 1.6 + 1.2 * Math.sin(t * 7) : 0.35;
      });
    }
    // ───── 7 水の井戸と、神像
    {
      const pool = mesh(new THREE.CircleGeometry(3.2, 40).rotateX(-Math.PI / 2), std('pool', { color: '#0a5a78', emissive: lin('#1fb8d8'), emissiveIntensity: 0.55, roughness: 0.1 }), false); pool.position.set(4, GROUND + 0.05, 7.1); add(pool);
      const rim = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; rim.push(paint(put(block(0.95, 0.7, 0.6), [4 + Math.cos(a) * 3.4, GROUND + 0.35, 7.1 + Math.sin(a) * 3.4], [0, -a + Math.PI / 2, 0]), '#8d8468')); }
      add(joined(rim, M.plain()));
      for (let k = 0; k < 30; k++) { const s = sprite([0, 0, 0], 0.18, '#aef4ff', 0.7); add(s); const x = 4 + (r() - 0.5) * 3, z = 7.1 + (r() - 0.5) * 2; anim.push((t) => { const q = (t * 0.25 + k / 30) % 1; s.position.set(x, GROUND + q * 13, z); s.material.opacity = 0.7 * (1 - q); }); }
      const head = bigHead(1.18); head.position.set(3.5, 9.6, 3.5); add(head);
      const neck = [paint(put(pole(1.9, 2.4, 8, 14), [3.2, 3, 3.2]), '#77745f'), paint(put(block(8, 2.6, 4), [3, -0.7, 2.6], [0, Math.PI / 4, 0]), '#6a6854')]; add(joined(neck, M.plain()));
      // 左の目には初めから石の目がある。右の目の座は空で、玉が額に帰ると灯る
      const f = head.userData.face, mine = eyeball(0.4), other = eyeball(0.4), lid = mesh(orb(0.47, 16, 12), M.plain());
      paint(lid.geometry, '#8d8a74');
      mine.position.set(...f(-0.98, 0.3, 2.3)); other.position.set(...f(0.98, 0.3, 2.3)); lid.position.copy(mine.position); head.add(mine, other, lid);
      const eyes = [sprite([0, 0, 0], 3, '#60ffe8', 0), sprite([0, 0, 0], 3, '#60ffe8', 0)];
      eyes[0].position.set(...f(-0.98, 0.3, 2.9)); eyes[1].position.set(...f(0.98, 0.3, 2.9)); head.add(...eyes);
      let wink = 0;
      lid.scale.setScalar(0.001);
      DAWNS.push((d, t) => {
        other.visible = d > 0.25; eyes.forEach((e) => { e.material.opacity = clamp(d * 2 - 0.6) * 0.8; });
        wink = d >= 1 ? wink + 0.016 : 0;
        const shut = wink > 1.2 && wink % 3 < 0.35 ? 1 : 0.001; lid.scale.set(shut, shut, shut); eyes[0].visible = shut < 0.5;
      });
      // 霧の向こうの二体目。片目はまだ空
      const far = bigHead(2); far.position.set(-9, 2.5, -27); add(far);
      const fe = eyeball(0.42); fe.position.set(...far.userData.face(-0.98, 0.3, 2.3)); far.add(fe);
      const stem = mesh(paint(put(pole(4.2, 5.4, 5, 14), [-9.4, -1.6, -27.4]), '#66705e'), M.plain()); add(stem);
    }
    // 遠くの段々の神殿の影
    const far = [];
    for (const [x, z, n, w] of [[-14, 26, 6, 9], [-6, -4, 7, 10], [44, -6, 5, 11], [12, -20, 5, 8], [-20, 44, 5, 9]]) for (let i = 0; i < n; i++) far.push(paint(put(block(w - i * 1.3, 1.8, w - i * 1.3), [x, GROUND + 0.9 + i * 1.8, z]), i % 2 ? '#4a5a4e' : '#56665a'));
    add(joined(far, M.plain()));
  },
  react(e, { burst, world }) {
    if (e.type === 'strike') burst?.([world.ball.x, world.ball.y, world.ball.z], '#ffd070', 40);
    return false;
  },
};
const DAWNS = [];
