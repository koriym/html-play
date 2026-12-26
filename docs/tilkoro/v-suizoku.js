// 水族館、閉館のあとで。館の中は青い夜、屋上は月、最後は朝の海
import * as THREE from 'three';
import { phys, lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, G = -0.6;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const BALL = V3(0, 0, 0);
// くらげのらせんと同じ中心
const SPIRAL = { x: 23, z: 11.2 };

/* ---------- 絵 ---------- */
const paint = (size, fn, srgb = true) => { const t = canvasTex(size, (g, s) => fn(g, s, rng(77)), srgb); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const w = a + r() * b; g.beginPath(); g.ellipse(r() * s, r() * s, w, w * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill(); } };
const PAINT = {
  hall: (g, s, r) => {
    g.fillStyle = '#c7b391'; g.fillRect(0, 0, s, s); speck(g, s, r, 2600, ['#8a7358', '#e6d8bd', '#a88c68', '#6e8a8c', '#b0725a'], 2, 7);
    g.strokeStyle = '#c99a44'; g.lineWidth = 7;
    for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) for (const k of [0.34, 0.5]) { g.beginPath(); g.arc(x, y, s * k, 0, TAU); g.stroke(); }
    g.lineWidth = 3; g.beginPath(); g.arc(s / 2, s / 2, s * 0.2, 0, TAU); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.fillStyle = i % 2 ? '#3d6a78' : '#b5653f'; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(a - 0.22) * s * 0.08, s / 2 + Math.sin(a - 0.22) * s * 0.08); g.lineTo(s / 2 + Math.cos(a) * s * 0.19, s / 2 + Math.sin(a) * s * 0.19); g.lineTo(s / 2 + Math.cos(a + 0.22) * s * 0.08, s / 2 + Math.sin(a + 0.22) * s * 0.08); g.fill(); }
  },
  rim: (g, s, r) => {
    g.fillStyle = '#4d5d5c'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = (i + (j % 2) * 0.5 + r() * 0.2) * s / 6, y = (j + r() * 0.2) * s / 7, w = s / 13 * (0.8 + r() * 0.3), c = ['#8d9b90', '#76877f', '#a3a695', '#6c7f86'][Math.floor(r() * 4)]; for (const o of [0, -s]) { g.fillStyle = c; g.beginPath(); g.ellipse(x + o, y, w, w * 0.78, r() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x + o - w * 0.3, y - w * 0.3, w * 0.35, w * 0.16, -0.6, 0, TAU); g.fill(); } }
    speck(g, s, r, 500, ['rgba(180,220,220,.4)', 'rgba(30,60,60,.35)', '#7fa06a'], 1, 3);
  },
  ice: (g, s, r) => {
    g.fillStyle = '#cfe8f6'; g.fillRect(0, 0, s, s); for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, q = g.createRadialGradient(x, y, 0, x, y, 40 + r() * 90); q.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,.75)' : 'rgba(90,170,215,.4)'); q.addColorStop(1, 'rgba(200,230,245,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }
    g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = r() * s, y = r() * s, a = r() * TAU; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (r() - 0.5); x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); } g.stroke(); }
    speck(g, s, r, 900, ['#ffffff', '#b9dcf0'], 1, 2.5);
  },
  mirror: (g, s, r) => {
    g.fillStyle = '#060b18'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { const y = r() * s, x = r() * s; g.strokeStyle = `rgba(70,${140 + r() * 80},${190 + r() * 60},${0.06 + r() * 0.16})`; g.lineWidth = 3 + r() * 10; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y - 20, x + 80, y + 20, x + 130 + r() * 60, y); g.stroke(); }
    g.fillStyle = '#c99a44'; g.fillRect(0, s * 0.5 - 2, s, 4); for (let i = 0; i < 4; i++) g.fillRect(i * s / 4, 0, 3, s);
    speck(g, s, r, 160, ['rgba(180,220,255,.6)'], 0.6, 1.4);
  },
  roof: (g, s, r) => {
    g.fillStyle = '#39406a'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 12; j++) for (let i = -1; i < 9; i++) { const x = (i + (j % 2) * 0.5) * s / 8, y = j * s / 12, c = ['#59628f', '#4b557f', '#6a6f9e', '#414a72', '#5d5a86'][Math.floor(r() * 5)]; g.fillStyle = c; g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + s / 8 - 2, y); g.lineTo(x + s / 8 - 2, y + s / 14); g.quadraticCurveTo(x + s / 16, y + s / 9, x + 2, y + s / 14); g.fill(); g.fillStyle = 'rgba(190,205,255,.25)'; g.fillRect(x + 4, y + 1, s / 8 - 8, 3); }
  },
  wood: (g, s, r) => {
    g.fillStyle = '#7a4a28'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#b57a45', '#a56c3b', '#c48a52', '#9a6234'][Math.floor(r() * 4)]; g.fillRect(i * s / 8 + 2, 0, s / 8 - 4, s); for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(70,35,15,.35)'; g.lineWidth = 1 + r() * 2; const x = i * s / 8 + 6 + r() * (s / 8 - 12); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8 * r(), s * 0.3, x - 8 * r(), s * 0.6, x, s); g.stroke(); } g.fillStyle = '#3d2412'; g.beginPath(); g.arc(i * s / 8 + s / 16, r() * s, 4, 0, TAU); g.fill(); }
  },
  grate: (g, s) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.strokeStyle = '#fff'; g.lineWidth = 9;
    for (let i = -12; i <= 24; i++) { g.beginPath(); g.moveTo(i * s / 12, 0); g.lineTo(i * s / 12 + s, s); g.stroke(); g.beginPath(); g.moveTo(i * s / 12, 0); g.lineTo(i * s / 12 - s, s); g.stroke(); }
    g.lineWidth = 26; for (const y of [0, s]) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
  },
  glass: (g, s, r) => {
    g.fillStyle = '#6fd0e8'; g.fillRect(0, 0, s, s); speck(g, s, r, 220, ['rgba(255,255,255,.55)', 'rgba(150,110,240,.35)'], 1, 4);
    g.strokeStyle = '#e8b65a'; g.lineWidth = 10; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * s / 4 + 20, s * 0.2); g.lineTo(i * s / 4 + 60, s * 0.8); g.stroke(); }
  },
  // 壁は内側から光る水そうの窓（4×4 の 1 枚に、枠と水と海藻と魚）
  wall: (g, size, r) => {
    const s = size / 2;
    for (let v = 0; v < 4; v++) {
    g.save(); g.translate((v % 2) * s, Math.floor(v / 2) * s);
    g.fillStyle = '#1c2236'; g.fillRect(0, 0, s, s);
    const q = g.createLinearGradient(0, s * 0.1, 0, s * 0.86); q.addColorStop(0, '#8ff0ff'); q.addColorStop(0.35, '#2a9ad0'); q.addColorStop(1, '#0a3a78');
    g.fillStyle = q; g.fillRect(s * 0.06, s * 0.1, s * 0.88, s * 0.76);
    g.fillStyle = '#d8b878'; g.beginPath(); g.ellipse(s * 0.5, s * 0.87, s * 0.44, s * 0.06, 0, Math.PI, TAU); g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const x = s * (0.09 + r() * 0.82), h = s * (0.14 + r() * 0.34); g.strokeStyle = ['#0e7a58', '#2fb070', '#186a70', '#b0507a'][i % 4]; g.lineWidth = 6 + r() * 9; g.beginPath(); g.moveTo(x, s * 0.85); g.bezierCurveTo(x - 24, s * 0.85 - h * 0.35, x + 26, s * 0.85 - h * 0.65, x - 6, s * 0.85 - h); g.stroke(); }
    for (let i = 0; i < [9, 2, 22, 0][v]; i++) { const x = s * (0.14 + r() * 0.72), y = s * (0.18 + r() * 0.44), w = s * [0.05, 0.1, 0.022, 0][v] * (0.7 + r() * 0.6), d = i % 3 ? 1 : -1; g.fillStyle = ['#ffb040', '#ff7a6a', '#f4f4ff', '#ffe060'][i % 4]; g.beginPath(); g.ellipse(x, y, w, w * 0.55, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - d * w * 0.8, y); g.lineTo(x - d * w * 1.7, y - w * 0.6); g.lineTo(x - d * w * 1.7, y + w * 0.6); g.fill(); }
    if (v === 1) { g.fillStyle = '#123458'; g.beginPath(); g.moveTo(s * 0.18, s * 0.4); g.quadraticCurveTo(s * 0.5, s * 0.14, s * 0.82, s * 0.4); g.quadraticCurveTo(s * 0.5, s * 0.34, s * 0.18, s * 0.4); g.fill(); g.lineWidth = 5; g.strokeStyle = '#123458'; g.beginPath(); g.moveTo(s * 0.5, s * 0.34); g.lineTo(s * 0.44, s * 0.62); g.stroke(); }
    if (v === 3) for (let i = 0; i < 6; i++) { const x = s * (0.18 + r() * 0.64), y = s * (0.2 + r() * 0.4), w = s * (0.04 + r() * 0.06); g.fillStyle = ['rgba(255,190,240,.85)', 'rgba(230,220,255,.85)'][i % 2]; g.beginPath(); g.arc(x, y, w, Math.PI, TAU); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * w * 0.35, y); g.quadraticCurveTo(x + k * w * 0.6, y + w, x + k * w * 0.3, y + w * 1.9); g.stroke(); } }
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 16; g.beginPath(); g.moveTo(s * 0.14, s * 0.56); g.lineTo(s * 0.4, s * 0.14); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(s * 0.24, s * 0.6); g.lineTo(s * 0.48, s * 0.21); g.stroke();
    g.strokeStyle = '#c99a44'; g.lineWidth = 12; g.strokeRect(s * 0.06, s * 0.1, s * 0.88, s * 0.76);
    g.fillStyle = '#c99a44'; g.fillRect(0, s * 0.02, s, 9);
    g.restore();
    }
  },
  stone: (g, s, r) => { g.fillStyle = '#5d6a78'; g.fillRect(0, 0, s, s); speck(g, s, r, 1400, ['#76828c', '#46525e', '#8a9096', '#566a66'], 3, 12); },
  cliff: (g, s, r) => {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#cfeaff'); q.addColorStop(0.3, '#5a9ec8'); q.addColorStop(1, '#173a68'); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) { const x = r() * s, w = 6 + r() * 20, h = s * (0.1 + r() * 0.45); g.fillStyle = i % 3 ? 'rgba(230,248,255,.75)' : 'rgba(40,100,160,.5)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w / 2, h); g.fill(); }
  },
  snow: (g, s, r) => { g.fillStyle = '#dcebf5'; g.fillRect(0, 0, s, s); speck(g, s, r, 700, ['#ffffff', '#b8d4e8', '#cfe2f0'], 5, 18); },
  floor: (g, s, r) => {
    g.fillStyle = '#16233c'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = ['#1c2b48', '#1a2743', '#213050'][Math.floor(r() * 3)]; g.save(); g.translate((i + 0.5) * s / 4, (j + 0.5) * s / 4); g.rotate(Math.PI / 4); g.fillRect(-s / 12, -s / 12, s / 6, s / 6); g.restore(); }
    g.strokeStyle = 'rgba(200,155,70,.45)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
  },
  caustic: (g, s, r) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter'; const pts = Array.from({ length: 46 }, () => [r() * s, r() * s]);
    const img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let a = 1e9, b = 1e9; for (const [px, py] of pts) { let dx = Math.abs(x - px), dy = Math.abs(y - py); if (dx > s / 2) dx = s - dx; if (dy > s / 2) dy = s - dy; const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } const k = Math.max(0, 1 - (Math.sqrt(b) - Math.sqrt(a)) / 9) ** 3 * 255, n = (y * s + x) * 4; img.data[n] = k * 0.5; img.data[n + 1] = k * 0.85; img.data[n + 2] = k; img.data[n + 3] = 255; }
    g.putImageData(img, 0, 0);
  },
};
const texCache = {};
const T = (name, size = 512) => { if (!texCache[name]) { texCache[name] = paint(name === 'wall' ? 1024 : size, PAINT[name], name !== 'grate'); if (name === 'wall') texCache[name].repeat.set(0.5, 0.5); } return texCache[name]; };

/* ---------- 素材 ---------- */
const MATS = {};
const mat = (k, o) => MATS[k] || (MATS[k] = phys(o));
const tankSide = () => mat('wall', { map: T('wall'), roughness: 0.2, clearcoat: 1, emissive: lin('#ffffff'), emissiveMap: T('wall'), emissiveIntensity: 0.4, side: THREE.DoubleSide });
// 円柱の水そう。窓が 4 の幅と高さで並ぶように uv をくり返す
const tankCyl = (rt, rb, h, seg) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, true), u = g.attributes.uv, n = Math.max(2, Math.round(rt * TAU / 3.4)); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * n, 1 - (1 - u.getY(i)) * h / 4); return g; };
const FLOOR = {
  hall: () => ({ map: T('hall'), bumpMap: T('hall'), bumpScale: 0.6, roughness: 0.22, clearcoat: 0.7 }),
  rim: () => ({ map: T('rim'), bumpMap: T('rim'), bumpScale: 4, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06 }),
  ice: () => ({ map: T('ice'), bumpMap: T('ice'), bumpScale: 1, roughness: 0.06, clearcoat: 1, emissive: lin('#1d6f9c'), emissiveIntensity: 0.12 }),
  glass: () => ({ map: T('glass'), roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false, emissive: lin('#3fb6e0'), emissiveMap: T('glass'), emissiveIntensity: 0.25 }),
  mirror: () => ({ map: T('mirror'), roughness: 0.03, metalness: 0.55, clearcoat: 1, emissive: lin('#ffffff'), emissiveMap: T('mirror'), emissiveIntensity: 0.3 }),
  grate: () => ({ color: '#c8a868', alphaMap: T('grate'), alphaTest: 0.5, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }),
  roof: () => ({ map: T('roof'), bumpMap: T('roof'), bumpScale: 3, roughness: 0.3, clearcoat: 0.6 }),
  slate: () => ({ map: T('roof'), bumpMap: T('roof'), bumpScale: 3, roughness: 0.3, clearcoat: 0.6 }),
  pier: () => ({ map: T('wood'), bumpMap: T('wood'), bumpScale: 3, roughness: 0.42, clearcoat: 0.4 }),
};
const floorMat = (k) => mat('f:' + k, { vertexColors: true, ...(FLOOR[k] || FLOOR.hall)() });
const brass = () => mat('brass', { color: '#e0ad52', metalness: 1, roughness: 0.22 });
const lamp = () => mat('lamp', { color: '#3a2408', emissive: lin('#ffb24a'), emissiveIntensity: 3.2 });
const white = () => mat('white', { color: '#f5f7fb', roughness: 0.4, clearcoat: 0.6 });
const dark = () => mat('dark', { color: '#121c2a', roughness: 0.35, clearcoat: 0.7 });
const orange = () => mat('orange', { color: '#f28a2e', roughness: 0.4, clearcoat: 0.6 });
const red = () => mat('red', { color: '#d8443a', roughness: 0.35, clearcoat: 0.8 });
const yellow = () => mat('yellow', { color: '#f4c231', roughness: 0.25, clearcoat: 1 });
const teal = () => mat('teal', { color: '#2f9d94', roughness: 0.35, clearcoat: 0.6 });
const vc = () => mat('vc', { vertexColors: true, roughness: 0.45, clearcoat: 0.5 });
const glow = (c, i = 1.6) => mat('g' + c + i, { color: '#000000', emissive: lin(c), emissiveIntensity: i });

// 同じ素材の形はまとめて 1 回で描く
function batch(group) {
  const parts = new Map();
  return {
    add(geo, m, p, r, s) {
      const o = new THREE.Object3D(); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.updateMatrix();
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(o.matrix);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g);
    },
    flush(cast = true, fx = false) {
      for (const [m, list] of parts) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = cast; o.receiveShadow = !fx; if (fx) o.userData.fx = true; group.add(o); }
      parts.clear();
    },
  };
}
const GEO = {
  ball: (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl: (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n),
  cone: (r, h, n = 10) => new THREE.ConeGeometry(r, h, n),
  torus: (r, t, a = 10, b = 48, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc),
};

/* ---------- 生き物 ---------- */
// ひれ。平たい三角の板
function fin(a, b, c, th = 0.04) {
  const s = new THREE.Shape(); s.moveTo(...a); s.quadraticCurveTo((a[0] + b[0]) / 2 + 0.1, (a[1] + b[1]) / 2 + 0.1, ...b); s.lineTo(...c); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }).translate(0, 0, -th / 2);
}
// 頭が +x の魚の形。全長は約 2
function sharkGeo() {
  const body = new THREE.LatheGeometry([[0.001, -1], [0.07, -0.85], [0.17, -0.45], [0.3, 0.1], [0.3, 0.5], [0.2, 0.8], [0.001, 1.02]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
  body.rotateZ(-Math.PI / 2); body.scale(1, 1, 0.78);
  const parts = [body, fin([0.25, 0.25], [-0.28, 0.75], [-0.2, 0.25]), fin([-0.85, 0], [-1.35, 0.62], [-1.08, 0]), fin([-0.85, 0], [-1.2, -0.34], [-1.02, 0]), fin([0.35, -0.2], [-0.18, -0.62], [-0.05, -0.2])];
  const side = fin([0.3, 0], [-0.3, 0.6], [-0.15, 0]); side.rotateX(Math.PI / 2); side.translate(0, -0.12, 0.15); const other = side.clone(); other.scale(1, 1, -1);
  const eyes = [-1, 1].map((s) => GEO.ball(0.035, 8, 6).translate(0.72, 0.05, s * 0.19));
  return mergeGeometries([...parts, side, other, ...eyes].map((g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); const p = n.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.set(p.getY(i) < -0.06 ? '#dfeaf2' : '#54708c'); if (Math.hypot(p.getX(i) - 0.72, p.getY(i) - 0.05) < 0.06) c.set('#06101c'); col.set([c.r, c.g, c.b], i * 3); } n.setAttribute('color', new THREE.BufferAttribute(col, 3)); n.deleteAttribute('uv'); return n; }));
}
const fishMat = () => mat('fish', { vertexColors: true, roughness: 0.4, clearcoat: 0.6, emissive: lin('#2c5a8a'), emissiveIntensity: 0.28, side: THREE.DoubleSide });
function shark(scale) { const m = new THREE.Mesh(sharkGeo(), fishMat()); m.scale.setScalar(scale); return m; }
// エイ。後ろへ反った翼、二本の角、長い尾
function ray(scale) {
  const g = new THREE.PlaneGeometry(2, 2, 10, 16); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, base = [], col = [];
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) + 1) / 2, v = p.getZ(i), a = Math.min(1, Math.abs(v));
    const front = 0.75 * (1 - a ** 1.5) - 0.5 * a, back = -0.75 * (1 - a) ** 2.2 - 0.52 * a, x = back + (front - back) * u, z = v * 1.6;
    const y = 0.2 * Math.max(0, 1 - a * 3.2) * Math.sin(u * Math.PI);
    p.setXYZ(i, x, y, z); base.push(x, y, z);
    const c = lin(a > 0.12 && a < 0.45 && u > 0.55 && u < 0.85 ? '#d8ecff' : '#14304e'); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const skin = mat('ray-skin', { vertexColors: true, roughness: 0.45, clearcoat: 0.7, emissive: lin('#0c2a4a'), emissiveIntensity: 0.25, side: THREE.DoubleSide }), dk = mat('ray-tail', { color: '#14304e' });
  const o = new THREE.Group(), m = new THREE.Mesh(g, skin); m.frustumCulled = false; o.add(m);
  o.add(new THREE.Mesh(GEO.cone(0.045, 1.9, 6).rotateZ(Math.PI / 2).translate(-1.65, 0.02, 0), dk));
  for (const k of [-1, 1]) o.add(new THREE.Mesh(GEO.cone(0.07, 0.4, 6).rotateZ(-Math.PI / 2).translate(0.85, 0, 0.17 * k), dk));
  o.scale.setScalar(scale);
  o.userData.flap = (t) => { for (let i = 0; i < p.count; i++) { const k = Math.abs(base[i * 3 + 2]) / 1.6; p.setY(i, base[i * 3 + 1] + Math.sin(t * 2.4 - k * 2) * 0.55 * k * k); } p.needsUpdate = true; g.computeVertexNormals(); };
  return o;
}
// くらげ 1 匹。かさと足を 1 つの形にする
function jellyGeo() {
  const cap = new THREE.SphereGeometry(0.5, 12, 6, 0, TAU, 0, Math.PI * 0.55); const lip = GEO.torus(0.49, 0.035, 4, 16).rotateX(Math.PI / 2).translate(0, -0.08, 0);
  const parts = [cap, lip];
  for (let i = 0; i < 7; i++) { const a = i * TAU / 7, pts = []; for (let k = 0; k <= 5; k++) pts.push(V3(Math.cos(a) * (0.33 - k * 0.02) + Math.sin(k * 1.7 + i) * 0.07, -0.08 - k * 0.22, Math.sin(a) * (0.33 - k * 0.02) + Math.cos(k * 1.5 + i) * 0.07)); parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.018, 3)); }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}
function penguinBig(b, x, y, z, s, ry, scarf) {
  const at = (px, py, pz) => { const c = Math.cos(ry), n = Math.sin(ry); return [x + (px * c + pz * n) * s, y + py * s, z + (-px * n + pz * c) * s]; };
  b.add(GEO.ball(0.36), dark(), at(0, 0.46, 0), [0, ry, 0], [s, s * 1.3, s]);
  b.add(GEO.ball(0.31), white(), at(0, 0.42, 0.14), [0, ry, 0], [s * 0.85, s * 1.15, s * 0.7]);
  b.add(GEO.ball(0.24), dark(), at(0, 0.98, 0), null, s);
  b.add(GEO.cone(0.07, 0.2), orange(), at(0, 0.94, 0.28), [Math.PI / 2, 0, -ry], s);
  for (const k of [-1, 1]) { b.add(GEO.ball(0.05, 8, 6), white(), at(k * 0.09, 1.04, 0.2), null, s); b.add(GEO.ball(0.028, 8, 6), dark(), at(k * 0.09, 1.04, 0.245), null, s); b.add(GEO.ball(0.2), dark(), at(k * 0.36, 0.52, 0), [0, ry, k * 0.35], [s * 0.3, s * 1.2, s * 0.6]); b.add(GEO.ball(0.1), orange(), at(k * 0.15, 0.03, 0.14), [0, ry, 0], [s, s * 0.4, s * 1.4]); }
  if (scarf) { b.add(GEO.torus(0.22, 0.06, 8, 24), red(), at(0, 0.76, 0), [Math.PI / 2, 0, 0], s); b.add(GEO.box(0.1, 0.34, 0.06), red(), at(0.12, 0.6, 0.27), [0.1, ry, 0.15], s); }
}
// 館内の案内板。暖かい色の明かり
function sign(icon, bg) {
  const t = canvasTex(256, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s); g.strokeStyle = '#fff3d0'; g.lineWidth = 12; g.strokeRect(10, 10, s - 20, s - 20); g.fillStyle = '#fff3d0';
    if (icon === 'fish') { g.beginPath(); g.ellipse(110, 120, 58, 34, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(155, 120); g.lineTo(205, 80); g.lineTo(205, 160); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(80, 110, 8, 0, TAU); g.fill(); }
    else if (icon === 'jelly') { g.beginPath(); g.arc(128, 100, 60, Math.PI, TAU); g.fill(); g.lineWidth = 9; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(88 + i * 27, 100); g.quadraticCurveTo(70 + i * 27, 140, 92 + i * 27, 180); g.stroke(); } }
    else if (icon === 'penguin') { g.beginPath(); g.ellipse(128, 130, 46, 70, 0, 0, TAU); g.fill(); g.fillStyle = bg; g.beginPath(); g.ellipse(128, 145, 22, 42, 0, 0, TAU); g.fill(); g.fillStyle = '#ffb040'; g.beginPath(); g.moveTo(112, 84); g.lineTo(144, 84); g.lineTo(128, 104); g.fill(); }
    else { g.lineWidth = 26; g.beginPath(); g.moveTo(60, 128); g.lineTo(190, 128); g.stroke(); g.beginPath(); g.moveTo(150, 70); g.lineTo(215, 128); g.lineTo(150, 186); g.fill(); }
    g.fillStyle = '#fff3d0'; g.fillRect(60, 212, 136, 10);
  });
  return phys({ map: t, emissive: lin('#ffffff'), emissiveMap: t, emissiveIntensity: 0.7, roughness: 0.3 });
}

/* ---------- 床と、下の壁 ---------- */
function underWall(s, group, low) {
  const nu = s.nu, W = nu + 1, P = [], U = [], I = [], round = !!s.round;
  for (const j of round ? [s.nv] : [0, s.nv]) {
    let len = 0;
    const base = P.length / 3;
    for (let i = 0; i <= nu; i++) {
      const p = s.pts[j * W + i]; if (i) { const q = s.pts[j * W + i - 1]; len += Math.hypot(p[0] - q[0], p[2] - q[2]); }
      P.push(p[0], p[1] - 0.06, p[2], p[0], Math.min(low, p[1] - 0.6), p[2]); U.push(len / 4, 1, len / 4, 1 - (p[1] - low) / 4);
      if (i) { const a = base + (i - 1) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
function sheet(s, kit) {
  const k = s.skin, m = floorMat(k), edge = k === 'glass' ? mat('glass-under', { color: '#7fd8f0', transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }) : k === 'ice' ? mat('ice-side', { color: '#9fd4ee', roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide }) : k === 'grate' ? brass() : mat('edge', { color: '#8a6e48', metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide });
  const o = new THREE.Group(), sm = sheetMesh(s, m, edge, kit.anim, k === 'ice' ? 0.35 : k === 'grate' ? 0.08 : 0.18);
  // 床の裏は下の壁で隠れる。影も壁が落とすので、床そのものは影を作らない
  sm.children.forEach((c, i) => { if (i && k !== 'glass') c.visible = false; c.castShadow = false; if (k === 'glass') { c.userData.fx = true; c.renderOrder = 2; } });
  o.add(sm);
  // 縁の手すり代わりの帯。道の輪郭を読ませる
  const W = s.nu + 1, rimMat = k === 'glass' ? glow('#ffd27a', 1.5) : k === 'mirror' ? glow('#5fd8ff', 1.3) : k === 'ice' ? mat('snowcap', { color: '#ffffff', roughness: 0.7 }) : brass();
  const rows = s.round ? [s.nv] : [0, s.nv], tube = [];
  for (const j of rows) {
    const pts = []; for (let i = 0; i <= s.nu; i += 1) { const p = s.pts[j * W + i]; pts.push(V3(p[0], p[1] + 0.03, p[2])); }
    if (s.round) { // 皿は、低い切れ目（出入口）を残して縁を引く
      let run = [];
      const top = Math.max(...pts.map((p) => p.y));
      for (const p of [...pts, null]) { if (p && p.y > top - 0.1) run.push(p); else { if (run.length > 2) tube.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), run.length * 2, 0.07, 6)); run = []; } }
    } else tube.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), s.nu, k === 'ice' ? 0.13 : 0.06, 6));
  }
  if (tube.length) { const r = new THREE.Mesh(mergeGeometries(tube), rimMat); r.castShadow = k !== 'glass'; o.add(r); }
  if (k !== 'glass') {
    const w = new THREE.Mesh(underWall(s, o, k === 'grate' ? 7.2 : G), k === 'grate' ? mat('beam', { color: '#6c5530', metalness: 0.7, roughness: 0.45, side: THREE.DoubleSide, transparent: true, opacity: 0.0, depthWrite: false }) : k === 'ice' ? mat('cliff', { map: T('cliff'), roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide }) : k === 'rim' ? mat('rock', { map: T('stone'), roughness: 0.55, clearcoat: 0.3, side: THREE.DoubleSide }) : tankSide());
    w.castShadow = w.receiveShadow = true; if (k !== 'grate') o.add(w);
  }
  return o;
}

/* ---------- 動くもの ---------- */
function mover(m, kit) {
  if (m.type === 'tray' && m.skin === 'gondola') {
    const o = new THREE.Group(), walls = {};
    const floor = box(1.9, 0.12, 1.9, mat('gfloor', { map: T('wood'), roughness: 0.4, clearcoat: 0.6 })); floor.position.y = -0.06; o.add(floor);
    const rim = new THREE.Mesh(GEO.torus(1.25, 0.08, 8, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).translate(0, -0.1, 0).scale(1.08, 1, 1.08), brass()); o.add(rim);
    for (const [k, x, z, w, d] of [['n', 0, -0.93, 1.9, 0.07], ['s', 0, 0.93, 1.9, 0.07], ['e', 0.93, 0, 0.07, 1.9], ['w', -0.93, 0, 0.07, 1.9]]) {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const top = box(w, 0.07, d, brass()); top.position.y = 0.5; g.add(top);
      for (let i = -2; i <= 2; i++) { const p = cyl(0.03, 0.03, 0.5, brass(), 6); p.position.set(w > d ? i * 0.45 : 0, 0.25, w > d ? 0 : i * 0.45); g.add(p); }
      walls[k] = g; o.add(g);
    }
    // 吊り索とクレーンの腕
    for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) { const len = Math.hypot(a, b, 3), c = cyl(0.018, 0.018, len, dark(), 5); c.position.set(a / 2, 2, b / 2); c.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(-a, 3, -b).normalize()); c.castShadow = false; o.add(c); }
    const l = new THREE.Mesh(GEO.ball(0.14), lamp()); l.position.set(-0.85, 0.75, -0.85); o.add(l);
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].scale.y = m.open.includes(k) ? 0.12 : 1; });
    return o;
  }
  return null;
}

/* ---------- 景色 ---------- */
function build(kit) {
  const { group, anim } = kit, r = rng(31);
  const zone = {}; for (const k of ['hall', 'jelly', 'tank', 'top', 'roof']) { zone[k] = new THREE.Group(); group.add(zone[k]); }
  const caustics = [];
  let outSea;
  const caustic = (w, h, parent, p, rot, op, rep = 3) => {
    const t = T('caustic', 256).clone(); t.needsUpdate = true; t.repeat.set(w / 8 * rep / 1, h / 8 * rep / 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, opacity: op, depthWrite: false }));
    m.position.set(...p); m.rotation.set(...rot); m.userData.fx = true; parent.add(m); caustics.push(t); return m;
  };
  anim.push((t) => { caustics.forEach((c, i) => { c.offset.set(Math.sin(t * 0.23 + i) * 0.12 + t * 0.012, Math.cos(t * 0.19 + i) * 0.12); }); });
  const soft = canvasTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, '#fff'); q.addColorStop(0.5, '#999'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
  const add = (parent, geo, o, p, ry = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o })); m.position.set(...p); m.rotation.y = ry; m.userData.fx = true; parent.add(m); return m; };
  const flatP = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const ripple = (parent, x, z, d, color, op, y = G + 0.03) => { const t = T('caustic', 256).clone(); t.needsUpdate = true; t.repeat.set(d / 7, d / 7); caustics.push(t); return add(parent, flatP(d, d), { map: t, alphaMap: soft, color, opacity: op }, [x, y, z]); };
  [[-4, -5, 11, '#3affa8'], [8, -1, 11, '#3a9aff'], [-1, 8, 11, '#ff6ac8'], [12, 13, 11, '#3affa8'], [17, 3, 10, '#3a9aff'], [23, 11, 14, '#ff6ac8'], [31, 20, 12, '#3affa8'], [17, 33, 13, '#3a9aff'], [28, 30, 11, '#ff6ac8'], [-4, 31, 13, '#3affa8'], [13, 26, 10, '#ff6ac8'], [3, 18, 12, '#3a9aff'], [-6, 20, 10, '#ff6ac8']].forEach(([x, z, d, c]) => ripple(group, x, z, d, c, 0.55));
  // 非常灯の緑
  const exitT = canvasTex(128, (g, n) => { g.fillStyle = '#19b86a'; g.fillRect(0, 0, n, n); g.fillStyle = '#eafff2'; g.fillRect(14, 22, 44, 84); g.fillStyle = '#19b86a'; g.strokeStyle = '#19b86a'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(40, 40, 8, 0, TAU); g.fill(); g.beginPath(); g.moveTo(40, 52); g.lineTo(34, 72); g.lineTo(46, 96); g.moveTo(34, 72); g.lineTo(22, 94); g.moveTo(24, 66); g.lineTo(38, 56); g.lineTo(52, 68); g.stroke(); g.fillStyle = '#eafff2'; g.beginPath(); g.moveTo(68, 54); g.lineTo(96, 54); g.lineTo(96, 40); g.lineTo(118, 64); g.lineTo(96, 88); g.lineTo(96, 74); g.lineTo(68, 74); g.fill(); });
  const exitM = () => new THREE.MeshBasicMaterial({ map: exitT });
  // 館の内壁。大きな窓の水そう、付け柱、非常灯、ガラスの映り込み、ぬれた床の光の帯。along は壁の伸びる軸
  const indoor = (parent, along, at, from, to, top) => {
    const b = batch(parent), len = to - from, mid = (from + to) / 2, P = (u, y, off = 0) => along === 'z' ? [at + off, y, u] : [u, y, at + off], ry = along === 'z' ? Math.PI / 2 : 0;
    const stone = mat('inwall', { color: '#2c3a5c', roughness: 0.3, clearcoat: 0.8 });
    b.add(along === 'z' ? GEO.box(0.4, top - G, len) : GEO.box(len, top - G, 0.4), stone, P(mid, (top + G) / 2, -0.25));
    const n = Math.round(len / 5);
    for (let i = 0; i <= n; i++) { const u = from + i * len / n; b.add(GEO.cyl(0.3, 0.36, top - G + 0.6, 12), mat('col', {}), P(u, (top + G) / 2 + 0.3, 0.2)); b.add(GEO.ball(0.2), lamp(), P(u, top - 1.2, 0.6)); }
    b.add(along === 'z' ? GEO.box(0.3, 0.18, len) : GEO.box(len, 0.18, 0.3), brass(), P(mid, top + 0.2, 0.1));
    b.flush(false);
    for (let i = 0; i < n; i++) {
      const u = from + (i + 0.5) * len / n;
      for (const y of [top - 2.8, top - 7]) { const g = new THREE.PlaneGeometry(4, 4), uv = g.attributes.uv, v = (i + (y > top - 5 ? 0 : 2)) % 4; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) + v % 2, uv.getY(j) + (v > 1 ? 1 : 0)); const m = new THREE.Mesh(g, tankSide()); m.position.set(...P(u, y)); m.rotation.y = ry; parent.add(m); }
      add(parent, new THREE.PlaneGeometry(0.5, 6), { map: soft, color: '#cfefff', opacity: 0.22 }, P(u - 0.8, top - 4.5, 0.08), ry).rotation.z = 0.5;
      add(parent, along === 'z' ? flatP(9, 1.3) : flatP(1.3, 9), { map: soft, color: i % 2 ? '#4ac8ff' : '#5affb8', opacity: 0.5 }, P(u, G + 0.05, 4.8));
      if (i % 2) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), exitM()); e.position.set(...P(u + len / n / 2, top - 4.9, 0.6)); e.rotation.y = ry; parent.add(e); add(parent, flatP(3, 3), { map: soft, color: '#2aff80', opacity: 0.45 }, P(u + len / n / 2, G + 0.06, 1.8)); }
    }
  };
  // イルカ。屋上の水そうと朝の海で使う
  const dolphin = () => {      const body = new THREE.Group(), skin = mat('dolphin', { color: '#8fb4d8', roughness: 0.15, clearcoat: 1, emissive: lin('#2a4a6a'), emissiveIntensity: 0.3 });
      const shape = new THREE.LatheGeometry([[0.001, -1.05], [0.07, -0.85], [0.2, -0.45], [0.33, 0.05], [0.31, 0.45], [0.19, 0.75], [0.08, 0.86], [0.06, 1.12], [0.001, 1.17]].map(([r, y]) => new THREE.Vector2(r, y)), 18).rotateZ(-Math.PI / 2);
      const p = shape.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - x * x * 0.2); } shape.computeVertexNormals(); body.add(new THREE.Mesh(shape, skin));
      const part = (g, x, y, z) => { const m = new THREE.Mesh(g, skin); m.position.set(x, y, z); body.add(m); return m; };
      part(fin([0.3, 0], [-0.32, 0.56], [-0.18, 0]), 0, 0.26, 0);
      for (const k of [-1, 1]) { part(fin([0.12, 0], [-0.42, 0.4 * k], [-0.16, 0]).rotateX(Math.PI / 2), -1, -0.2, 0); part(fin([0.14, 0], [-0.28, 0.45 * k], [-0.12, 0]).rotateX(Math.PI / 2 - 0.4 * k), 0.3, -0.18, 0.24 * k); part(GEO.ball(0.04, 8, 6), 0.7, -0.02, 0.19 * k).material = dark(); }
      body.scale.setScalar(1.6); return body;
  };
  // 館の床
  { const t = T('floor').clone(); t.needsUpdate = true; t.repeat.set(44, 44); const fl = shade(new THREE.Mesh(new THREE.PlaneGeometry(220, 220), phys({ map: t, roughness: 0.18, metalness: 0.2, clearcoat: 0.8 }))); fl.rotation.x = -Math.PI / 2; fl.position.set(8, G - 0.02, 8); fl.castShadow = false; group.add(fl); caustic(90, 90, group, [8, G, 8], [-Math.PI / 2, 0, 0], 0.06, 2); }
  { const pool = canvasTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, n, n); }); for (const [x, z, d, c] of [[0, -1, 14, '#c87830'], [8, 6, 12, '#2a8a90'], [16, 7, 14, '#4a9ac8'], [23, 11, 18, '#6a3ac8'], [27, 22, 12, '#1a6ab8'], [18, 29, 12, '#c87830'], [3, 28, 20, '#1a70a8'], [-7, 8, 16, '#4a4a90']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(d, d), new THREE.MeshBasicMaterial({ map: pool, color: c, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, G + 0.02, z); m.userData.fx = true; group.add(m); } }

  /* 1 入口の大広間と磯 */
  {
    const b = batch(zone.hall);
    // 太い柱と半円アーチ（奥側）
    const colM = mat('col', { map: T('stone'), color: '#cdbfa8', roughness: 0.4, clearcoat: 0.5 });
    const cols = [[-5, 3], [-5, -2], [-1, -5], [4, -4.5], [9.5, -3.5]];
    for (const [x, z] of cols) { b.add(GEO.cyl(0.55, 0.65, 13, 18), colM, [x, G + 6.5, z]); b.add(GEO.cyl(0.85, 0.85, 0.4, 18), brass(), [x, G + 13, z]); b.add(GEO.cyl(0.85, 0.95, 0.6, 18), colM, [x, G + 0.3, z]); b.add(GEO.ball(0.26), lamp(), [x + 0.55, 11.2, z + 0.55]); b.add(GEO.cyl(0.4, 0.15, 0.25, 12), brass(), [x + 0.55, 10.9, z + 0.55]); }
    for (let i = 0; i < cols.length - 1; i++) { const [a, c] = [cols[i], cols[i + 1]], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, d = Math.hypot(c[0] - a[0], c[1] - a[1]); b.add(GEO.torus(d / 2, 0.2, 8, 40, Math.PI), brass(), [mx, 13, mz], [0, -Math.atan2(c[1] - a[1], c[0] - a[0]), 0], [1, 0.6, 1]); }
    indoor(zone.hall, 'z', -8.5, -9, 16, 12.5); indoor(zone.hall, 'x', -9, -8.5, 14, 12.5);
    for (const [x, z] of [[-5, -2], [4, -4.5]]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), exitM()); e.position.set(x + 0.55, 9.6, z + 0.55); e.rotation.y = Math.PI / 4; zone.hall.add(e); }
    // こぼれたバケツと水たまり、小魚のえさ
    const bk = [-2.9, 9.35, -0.9];
    b.add(new THREE.CylinderGeometry(0.62, 0.48, 1, 24, 1, true), mat('bucket', { color: '#f4c231', roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }), bk, [0.35, 0, -1.45]);
    b.add(GEO.torus(0.62, 0.05, 8, 32), brass(), [bk[0] + 0.5, 9.42, bk[2] - 0.02], [0, Math.PI / 2, 0]);
    b.add(GEO.torus(0.55, 0.03, 6, 32, Math.PI), dark(), [bk[0] - 0.1, 9.55, bk[2]], [-0.9, Math.PI / 2, 0]);
    for (let i = 0; i < 14; i++) b.add(GEO.ball(0.09, 8, 6), mat('feed', { color: '#c8d8e8', metalness: 0.7, roughness: 0.2 }), [-2.2 + r() * 1.2, 9.05, -1.4 + r()], [0, r() * 3, 0], [2, 0.7, 0.8]);
    // 飼育員の長ぐつとブラシ
    for (const k of [0, 1]) { b.add(GEO.cyl(0.19, 0.2, 0.75, 14), teal(), [-2.6 + k * 0.45, 9.4, 1.7 - k * 0.1]); b.add(GEO.ball(0.24), teal(), [-2.45 + k * 0.45, 9.1, 1.85 - k * 0.1], [0, 0.7, 0], [1.3, 0.6, 1]); }
    b.add(GEO.cyl(0.05, 0.05, 2.1, 8), mat('stick', { color: '#c08a50', roughness: 0.5 }), [-1.7, 9.95, -2.55], [0.4, 0, 0.55]); b.add(GEO.box(0.6, 0.22, 0.28), red(), [-1.15, 9.15, -2.95], [0, 0.5, 0]);
    // 案内板
    const post = (x, y, z, m, ry = Math.PI / 4) => { b.add(GEO.cyl(0.07, 0.09, 1.5, 10), brass(), [x, y + 0.75, z]); b.add(GEO.box(1.1, 0.95, 0.12), m, [x, y + 1.85, z], [0, ry, 0]); };
    post(1.2, 9, -3.0, sign('fish', '#c8643a'));
    b.flush();
    // 磯の水そう。浅い池と、ひとで、いそぎんちゃく
    const p = batch(zone.hall), cx = 4.6, cz = 4.8;
    p.add(tankCyl(3.1, 3.1, 8.6, 48), tankSide(), [cx, G + 4.3, cz]);
    p.add(new THREE.CircleGeometry(3.1, 48).rotateX(-Math.PI / 2), mat('sand', { map: T('rim'), color: '#f0dcae', roughness: 0.5 }), [cx, 7.3, cz]);
    p.add(GEO.torus(3.1, 0.2, 10, 72), brass(), [cx, 8.1, cz], [Math.PI / 2, 0, 0]);
    const star = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, q = i % 2 ? 0.14 : 0.42; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).rotateX(-Math.PI / 2); };
    [[-1.3, -0.4, orange()], [1.0, 1.3, red()], [0.6, -1.7, yellow()], [-0.3, 1.9, orange()]].forEach(([x, z, m], i) => p.add(star(), m, [cx + x, 7.35, cz + z], [0, i * 1.3, 0]));
    for (const [x, z, c] of [[-1.8, 1.1, '#e86a8a'], [1.7, -0.6, '#8a6ae8'], [0.2, 0.4, '#ff9a5a'], [-0.7, -2, '#5ad0a0']]) { const m = mat('an' + c, { color: c, roughness: 0.3, emissive: lin(c), emissiveIntensity: 0.25 }); p.add(GEO.cyl(0.2, 0.3, 0.35, 10), m, [cx + x, 7.5, cz + z]); for (let i = 0; i < 14; i++) { const a = i * 2.4, q = 0.05 + (i % 4) * 0.07; p.add(GEO.cyl(0.02, 0.05, 0.5, 6), m, [cx + x + Math.cos(a) * q * 1.6, 7.85, cz + z + Math.sin(a) * q * 1.6], [Math.sin(a) * q * 2.4, 0, -Math.cos(a) * q * 2.4]); } }
    for (let i = 0; i < 22; i++) { const a = r() * TAU, q = 1.4 + r() * 1.5; p.add(GEO.ball(0.18 + r() * 0.28, 9, 7), mat('pebble', { map: T('stone'), color: '#b0a89a', roughness: 0.3 }), [cx + Math.cos(a) * q, 7.35, cz + Math.sin(a) * q], [r(), r(), r()], [1, 0.6, 1]); }
    // ひみつ 1。石の上の小さなカニが、飼育員の鍵を持つ
    const kx = cx - 2.1, kz = cz - 0.9; p.add(GEO.ball(0.2), red(), [kx, 7.95, kz], null, [1.4, 0.7, 1]); for (const k of [-1, 1]) { p.add(GEO.ball(0.11), red(), [kx + k * 0.33, 8.08, kz + 0.14]); p.add(GEO.ball(0.05, 8, 6), white(), [kx + k * 0.1, 8.15, kz + 0.14]); p.add(GEO.ball(0.025, 6, 5), dark(), [kx + k * 0.1, 8.16, kz + 0.19]); }
    p.add(GEO.torus(0.12, 0.03, 6, 20), brass(), [kx + 0.34, 8.3, kz + 0.14]); p.add(GEO.box(0.06, 0.34, 0.05), brass(), [kx + 0.34, 8.55, kz + 0.14]);
    p.flush();
    const water = new THREE.Mesh(new THREE.CircleGeometry(3.08, 48).rotateX(-Math.PI / 2), phys({ color: '#7fe0e8', transparent: true, opacity: 0.3, roughness: 0.02, clearcoat: 1, depthWrite: false })); water.position.set(cx, 8.0, cz); water.userData.fx = true; zone.hall.add(water);
    caustic(5.6, 5.6, zone.hall, [cx, 7.42, cz], [-Math.PI / 2, 0, 0], 0.5, 1.6);
  }

  /* 3 ペンギンの氷の丘 */
  {
    const b = batch(zone.hall), ice = mat('berg', { color: '#cfeeff', roughness: 0.12, clearcoat: 1, flatShading: true, emissive: lin('#1c5f8a'), emissiveIntensity: 0.18 }), snow = mat('snow', { map: T('snow'), roughness: 0.6, side: THREE.DoubleSide });
    const berg = (x, z, y, s, k) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3().fromBufferAttribute(p, i), n = 1 + 0.3 * Math.sin(v.x * 7 + v.y * 5 + k) * Math.cos(v.z * 6 - k); p.setXYZ(i, v.x * n, v.y * n, v.z * n); } g.computeVertexNormals(); b.add(g, ice, [x, y, z], [0, k, 0], s); b.add(GEO.ball(0.7, 12, 8), snow, [x, y + s[1] * 0.85, z], null, [s[0], s[1] * 0.25, s[2]]); };
    // 奥の氷山。道より低く、手前ほど小さく
    [[11.5, 2.6, 2.3, 5.6], [14, 2.2, 1.7, 7.2], [17, 2.6, 2, 6], [20, 3, 1.6, 4.8], [15.5, 0.6, 2.2, 8], [22.5, 2.2, 1.4, 4]].forEach(([x, z, s, h], i) => berg(x, z, G + h * 0.45, [s, h * 0.55, s], i));
    [[11.5, 11.2, 0.9, 6.4], [14.5, 11.6, 1.1, 5.4], [18, 11, 0.8, 4.4]].forEach(([x, z, s, h], i) => berg(x, z, G + h * 0.45, [s, h * 0.55, s], i + 9));
    // 丘で眠るペンギンたち
    penguinBig(b, 12.2, 7.9, 3.7, 1, 0.7); penguinBig(b, 13.6, 8.6, 3, 0.85, 1.1); penguinBig(b, 17.6, 7.8, 3.4, 1, 0.4); penguinBig(b, 18.6, 7.3, 3.9, 0.55, 0.9);
    penguinBig(b, 14.6, 6.9, 11.5, 0.9, 2.4, true);   // ひみつ 2。赤いえりまきの 1 羽
    post: { b.add(GEO.cyl(0.07, 0.09, 1.5, 10), brass(), [10.4, 8.7, 4]); b.add(GEO.box(1.1, 0.95, 0.12), sign('penguin', '#2f7aa0'), [10.4, 9.8, 4], [0, Math.PI / 4, 0]); }
    b.flush();
    // 降る雪
    const n = 160, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) P.set([10 + r() * 13, 6 + r() * 6, 1 + r() * 11], i * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const snowfall = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.85 })); snowfall.userData.fx = true; zone.hall.add(snowfall);
    anim.push((t, w) => { for (let i = 0; i < n; i++) { let y = P[i * 3 + 1] - 0.008; if (y < 6) y = 12; P[i * 3 + 1] = y; } g.attributes.position.needsUpdate = true; });
  }

  /* 4 くらげの部屋 */
  {
    const J = zone.jelly, cx = SPIRAL.x, cz = SPIRAL.z, b = batch(J);
    // 円い部屋の奥の壁と柱
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 13, 64, 1, true, Math.PI * 0.75, Math.PI), phys({ color: '#171a52', roughness: 0.25, clearcoat: 0.8, side: THREE.BackSide, emissive: lin('#241a6a'), emissiveIntensity: 0.35 })); wall.position.set(cx, G + 6.5, cz); J.add(wall);
    for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.75 + i * Math.PI / 8, x = cx + Math.sin(a) * 7.25, z = cz + Math.cos(a) * 7.25; b.add(GEO.cyl(0.16, 0.16, 13, 10), brass(), [x, G + 6.5, z]); b.add(GEO.ball(0.3), glow('#a88aff', 2.4), [x, 2.4, z]); }
    for (const y of [2, 6.4, 11]) b.add(GEO.torus(7.25, 0.09, 8, 96, Math.PI), brass(), [cx, y, cz], [Math.PI / 2, 0, Math.PI * 0.75 + 0]);
    // まん中の光の柱
    b.add(GEO.cyl(0.5, 0.7, 1, 24), brass(), [cx, G + 0.5, cz]); b.add(GEO.torus(1.5, 0.08, 8, 48), brass(), [cx, G + 0.1, cz], [Math.PI / 2, 0, 0]);
    b.add(GEO.cyl(0.07, 0.09, 1.5, 10), brass(), [28.6, 6, 7]); b.add(GEO.box(1.1, 0.95, 0.12), sign('jelly', '#8a5ac8'), [28.6, 7.1, 7], [0, Math.PI / 4, 0]);
    b.flush();
    const geo = jellyGeo(), jm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const list = [];
    for (let i = 0; i < 74; i++) {
      const inner = i < 20, a = inner ? r() * TAU : Math.PI * (1.02 + r() * 0.96) - Math.PI / 4 * (r() - 0.5), q = inner ? r() * 2.6 : 5.2 + r() * 1.8;
      const x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, y = inner ? 0.5 + r() * 6 : 0.5 + r() * 9, s = inner ? 0.45 + r() * 0.75 : 0.35 + r() * 0.55;
      list.push({ x, y, z, s, k: r() * TAU, c: ['#6ae4ff', '#c58aff', '#ff8ad0', '#8ab4ff', '#ffe0a0'][i === 33 ? 4 : i % 4] });
    }
    const im = new THREE.InstancedMesh(geo, jm, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((q, i) => { c.set(q.c).multiplyScalar(0.75); im.setColorAt(i, c); }); im.userData.fx = true; im.frustumCulled = false; J.add(im);
    // ひみつ 3。まん中の大きな 1 匹は、かさが星の形に光る
    const big = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#c89a60', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); big.userData.fx = true; J.add(big);
    anim.push((t) => {
      list.forEach((q, i) => { const beat = Math.sin(t * 1.7 + q.k); o.position.set(q.x + Math.sin(t * 0.3 + q.k) * 0.25, q.y + Math.sin(t * 0.55 + q.k * 2) * 0.35 + beat * 0.06, q.z + Math.cos(t * 0.26 + q.k) * 0.25); o.scale.set(q.s * (1 - beat * 0.12), q.s * (1 + beat * 0.14), q.s * (1 - beat * 0.12)); o.rotation.set(Math.sin(q.k) * 0.3, q.k, Math.cos(q.k * 1.7) * 0.3); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.instanceMatrix.needsUpdate = true;
      const bt = Math.sin(t * 1.2); big.position.set(cx, 2.6 + Math.sin(t * 0.4) * 0.5, cz); big.scale.set(2.1 - bt * 0.15, 2 + bt * 0.2, 2.1 - bt * 0.15);
    });
  }

  /* 5 大水そう。横へ長いガラスの向こうに、サメとエイ */
  {
    const Tk = zone.tank;
    // u は画面の右、n は手前向き
    const u = V3(1, 0, -1).normalize(), n = V3(1, 0, 1).normalize(), C = V3(20.4, 0, 22.1);
    const frame = new THREE.Group(); frame.position.copy(C); frame.rotation.y = Math.PI / 4; Tk.add(frame);   // 局所の x が画面の右、z が手前
    const back = new THREE.Mesh(new THREE.PlaneGeometry(23, 16), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(512, (g, s) => {
      const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#2f9fd8'); q.addColorStop(0.45, '#0d4f8c'); q.addColorStop(1, '#041228'); g.fillStyle = q; g.fillRect(0, 0, s, s);
      g.globalCompositeOperation = 'lighter'; const k = rng(9); for (let i = 0; i < 9; i++) { const x = k() * s; const l = g.createLinearGradient(0, 0, 0, s * 0.8); l.addColorStop(0, 'rgba(120,220,255,.3)'); l.addColorStop(1, 'rgba(120,220,255,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x - 20 + k() * 60, s); g.lineTo(x - 90, s); g.fill(); }
    }) })); back.position.set(0, 6.9, -6.2); frame.add(back);
    const b = batch(frame);
    // 底の砂、岩、海そう、さんご
    b.add(GEO.box(20, 0.6, 6), mat('tsand', { color: '#31597a', roughness: 0.9 }), [0, 0.1, -3.2]);
    const rock = mat('trock', { map: T('stone'), color: '#3f6a8a', roughness: 0.8, flatShading: true });
    [[-9, 1.6, -4], [-6, 1, -5], [-1, 0.7, -5.4], [5, 1.3, -4.6], [8.6, 2.4, -3.6], [10.5, 1.2, -2]].forEach(([x, s, z], i) => { const g = new THREE.IcosahedronGeometry(1, 1); b.add(g, rock, [x, 0.3 + s * 0.5, z], [i, i * 2, 0], [s * 1.3, s, s]); });
    for (let i = 0; i < 40; i++) { const x = (i % 2 ? -1 : 1) * (3 + r() * 8), z = -2 - r() * 3.5, h = 1 + r() * 3.2, pts = []; for (let k = 0; k <= 4; k++) pts.push(V3(Math.sin(k * 1.7 + i) * 0.22, k * h / 4, 0)); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.07, 5), mat('weed' + (i % 3), { color: ['#1f8a6a', '#2aa07a', '#3a7a50'][i % 3], emissive: lin('#0c4030'), emissiveIntensity: 0.5 }), [x, 0.3, z]); }
    for (let i = 0; i < 26; i++) { const x = -10 + r() * 20, z = -1 - r() * 3, c = ['#d85a7a', '#e8925a', '#a86ad8'][i % 3], m = mat('coral' + c, { color: c, emissive: lin(c), emissiveIntensity: 0.22 }); for (let k = 0; k < 4; k++) b.add(GEO.cyl(0.05, 0.1, 0.5 + r() * 0.5, 6), m, [x + k * 0.14 - 0.2, 0.6, z], [0, 0, (k - 1.5) * 0.42]); }
    // ひみつ。沈んだ宝箱
    b.add(GEO.box(1, 0.55, 0.7), mat('chest', { map: T('wood'), color: '#c08a50', roughness: 0.6 }), [-4.2, 0.75, -1.6]); b.add(GEO.cyl(0.35, 0.35, 1, 16), mat('chest', {}), [-4.2, 1.02, -1.6], [0, 0, Math.PI / 2]); for (const k of [-0.34, 0.34]) b.add(GEO.torus(0.37, 0.04, 6, 24), brass(), [-4.2 + k, 1, -1.6], [0, Math.PI / 2, 0]); b.add(GEO.ball(0.1), glow('#ffd060', 3), [-4.2, 0.95, -1.2]);
    b.flush(false);
    // 枠。太い下の台と、細い縦の桟、上の梁
    const f = batch(frame), frameM = mat('tframe', { color: '#b88a42', metalness: 1, roughness: 0.28 });
    f.add(GEO.box(20, 0.9, 0.55), frameM, [0, 0.45, 0]); f.add(GEO.box(20, 0.08, 0.65), glow('#ffb860', 1.2), [0, 0.95, 0.02]);
    for (const x of [-9.8, -3.3, 3.3, 9.8]) { const end = Math.abs(x) > 9; f.add(GEO.box(end ? 0.7 : 0.14, 12, end ? 0.7 : 0.14), frameM, [x, 6.4, 0]); if (end) f.add(GEO.ball(0.45), lamp(), [x, 12.8, 0]); }
    f.add(GEO.box(20.3, 0.7, 0.7), frameM, [0, 12.3, 0]);
    for (let i = -9; i <= 9; i += 1) f.add(GEO.ball(0.09, 8, 6), brass(), [i, 12.3, 0.4]);
    f.flush();
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 11.4), phys({ color: '#8fe0ff', transparent: true, opacity: 0.07, roughness: 0.02, clearcoat: 1, depthWrite: false })); glass.position.set(0, 6.5, 0.02); glass.userData.fx = true; frame.add(glass);
    caustic(20, 11, frame, [0, 6.5, -5.9], [0, 0, 0], 0.07, 2);
    // 光の筋
    const shaftT = canvasTex(64, (g, s) => { const q = g.createLinearGradient(0, 0, s, 0); q.addColorStop(0, '#000'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, s, s); const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, s, s); });
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + (i % 3) * 0.5, 11), new THREE.MeshBasicMaterial({ map: shaftT, color: '#5ac8ff', blending: THREE.AdditiveBlending, transparent: true, opacity: 0.22, depthWrite: false })); m.position.set(-6.5 + i * 3.5, 6.6, -3 - (i % 2)); m.rotation.z = -0.22; m.userData.fx = true; frame.add(m); }
    // 群れ
    const fg = mergeGeometries([GEO.ball(0.12, 8, 6).scale(2.1, 1, 0.55).toNonIndexed(), GEO.cone(0.13, 0.22, 4).rotateZ(-Math.PI / 2).translate(-0.33, 0, 0).toNonIndexed()]);
    const school = new THREE.InstancedMesh(fg, mat('school', { color: '#d8f0ff', metalness: 0.6, roughness: 0.25, emissive: lin('#3a80b0'), emissiveIntensity: 0.6 }), 130), o = new THREE.Object3D(), seeds = Array.from({ length: 130 }, () => [r() * TAU, r(), r(), r()]);
    school.frustumCulled = false; frame.add(school);
    // サメとエイ
    const sharks = [[3.4, 8.7, 0], [1.7, 10.4, 2.6], [1.3, 6.6, 4.4]].map(([s, y, ph]) => { const m = shark(s); frame.add(m); return { m, y, ph, s }; });
    const rays = [[2.3, 5.4, -1, 0], [1.6, 3.9, 4.8, 1.7], [1.3, 7, -5.5, 3.1]].map(([s, y, x, ph]) => { const m = ray(s); frame.add(m); return { m, x, y, ph }; });
    let near = 0;
    anim.push((t, w) => {
      if (!Tk.visible) return;
      // 玉が水そうの前を進むほど、群れが奥から寄ってくる
      const along = V3().copy(BALL).sub(C).dot(u), k = ease(9, -3, along);
      near += (k - near) * 0.03;
      seeds.forEach(([a, p, q, s], i) => { const th = a * 0.35 + t * 0.35, x = Math.cos(th) * (4.5 + p * 2.5) + Math.sin(a * 3) * 1.2, y = 6.6 + Math.sin(th * 2 + p) * 1.6 + (q - 0.5) * 2.2, z = -3.4 + Math.sin(th) * 1.6 + (s - 0.5); o.position.set(x, y, z); o.rotation.set(0, Math.atan2(-Math.cos(th) * 1.6, -Math.sin(th) * 6), 0); o.scale.setScalar(0.6 + s * 0.7); o.updateMatrix(); school.setMatrixAt(i, o.matrix); });
      school.instanceMatrix.needsUpdate = true;
      sharks.forEach((q, i) => { const th = t * 0.22 + q.ph, x = Math.cos(th) * 6.6, z = -3.2 + Math.sin(th) * 2 + (i ? 0 : near * 0.6); q.m.position.set(x, q.y + Math.sin(th * 2) * 0.35, z); q.m.rotation.y = Math.atan2(-Math.cos(th) * 2, -Math.sin(th) * 6.6); q.m.children; q.m.rotation.x = Math.sin(t * 3 + i) * 0.04; });
      rays.forEach((q, i) => { const z = -5 + near * (3.6 - i * 0.5); q.m.position.set(q.x + Math.sin(t * 0.35 + q.ph) * 0.9, q.y + Math.sin(t * 0.6 + q.ph) * 0.4 - (1 - near) * 0.6, z); q.m.rotation.set(0.95, -0.55 + Math.sin(t * 0.3 + i) * 0.25, 0.12 * Math.sin(t + i)); q.m.userData.flap(t + q.ph); });
    });
    // 海中トンネルの輪。道をまたぐ真ちゅうの肋
    const tn = batch(Tk);
    for (const [x, z, ry] of [[27.2, 12.8, 0], [27.15, 15, 0], [26.6, 17.4, -0.32], [25.3, 19.8, -0.62]]) { tn.add(GEO.torus(1.75, 0.1, 8, 40, Math.PI), brass(), [x, 1.3, z], [0, ry, 0], [1, 1.35, 1]); for (const k of [-1, 1]) tn.add(GEO.ball(0.14), glow('#7fe8ff', 2.4), [x + Math.cos(ry) * 1.75 * k, 1.75, z - Math.sin(ry) * 1.75 * k]); }
    // 鏡の床の手前の、低い灯りと案内板
    for (const [x, z] of [[27.3, 22.6], [24.9, 25.8], [22.4, 28.8]]) { tn.add(GEO.cyl(0.09, 0.13, 0.8, 10), brass(), [x, G + 2.2, z]); tn.add(GEO.ball(0.2), lamp(), [x, G + 2.75, z]); }
    tn.add(GEO.cyl(0.07, 0.09, 2.4, 10), brass(), [21, G + 1.2, 30.8]); tn.add(GEO.box(1.1, 0.95, 0.12), sign('arrow', '#c8643a'), [21, G + 2.7, 30.8], [0, Math.PI / 4, 0]);
    // 大水そうの脇の、背の低い円柱の水そうと腰かけ。忘れもののぬいぐるみが座る
    const pillar = new THREE.MeshPhysicalMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.3, emissive: lin('#1a70b0'), emissiveIntensity: 0.5, roughness: 0.03, clearcoat: 1, depthWrite: false });
    const minnow = sharkGeo(), minnows = [];
    for (const [x, z, rad, h, c, fc] of [[13.6, 34.6, 1.4, 3.4, '#2a9ad8', '#ffb04a'], [8.6, 34.2, 1.0, 2.6, '#7a58d8', '#8ff0d8'], [4.6, 37.5, 1.7, 2.9, '#1fa89a', '#ffe070']]) {
      tn.add(GEO.cyl(rad * 1.12, rad * 1.2, 0.5, 32), brass(), [x, G + 0.25, z]); tn.add(GEO.cyl(rad * 1.12, rad * 1.12, 0.22, 32), brass(), [x, G + 0.6 + h, z]); tn.add(GEO.cyl(rad * 0.62, rad * 0.62, 0.04, 32), glow(c, 2), [x, G + 0.73 + h, z]); tn.add(GEO.torus(rad * 0.85, 0.05, 6, 40), glow('#ffd890', 1.8), [x, G + 0.73 + h, z], [Math.PI / 2, 0, 0]);
      tn.add(GEO.cyl(rad * 0.95, rad * 0.95, 0.08, 32), glow(c, 1.6), [x, G + 0.54, z]);
      for (let i = 0; i < 6; i++) tn.add(GEO.ball(0.11 + r() * 0.12, 8, 6), mat('pebble' + c, { color: c, roughness: 0.6 }), [x + (r() - 0.5) * rad, G + 0.65, z + (r() - 0.5) * rad]);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 32, 1, true), pillar); gl.position.set(x, G + 0.5 + h / 2, z); gl.userData.fx = true; Tk.add(gl);
      for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(minnow, mat('minnow' + fc, { color: fc, emissive: lin(fc), emissiveIntensity: 0.7 })); f.scale.setScalar(0.22 + r() * 0.12); Tk.add(f); minnows.push({ f, x, z, rad: rad * (0.35 + r() * 0.3), y: G + 1 + r() * (h - 0.9), ph: r() * TAU }); }
    }
    anim.push((t) => { if (Tk.visible) for (const q of minnows) { const a = t * 0.8 + q.ph; q.f.position.set(q.x + Math.cos(a) * q.rad, q.y + Math.sin(a * 2) * 0.12, q.z - Math.sin(a) * q.rad); q.f.rotation.y = a + Math.PI / 2; } });
    for (const [x, z] of [[17.6, 34.8], [11.2, 37.6]]) { tn.add(GEO.box(2.6, 0.22, 0.8), mat('bench', { color: '#c8763a', roughness: 0.5, emissive: lin('#3a1c08') }), [x, G + 0.8, z], [0, Math.PI / 4, 0]); for (const k of [-1, 1]) tn.add(GEO.box(0.16, 0.7, 0.7), brass(), [x + k * 0.75, G + 0.35, z - k * 0.75], [0, Math.PI / 4, 0]); }
    { const at = [17.6, G + 1.3, 34.8]; tn.add(GEO.ball(0.42), mat('toy', { color: '#f08aa0', roughness: 0.8 }), at); tn.add(GEO.ball(0.3), mat('toy', {}), [at[0], at[1] + 0.55, at[2]]); for (const k of [-1, 1]) { tn.add(GEO.ball(0.13), mat('toy', {}), [at[0] + k * 0.18, at[1] + 0.84, at[2] - k * 0.18]); tn.add(GEO.ball(0.05, 8, 6), mat('toyeye', { color: '#10141c' }), [at[0] + 0.21 + k * 0.08, at[1] + 0.6, at[2] + 0.21 - k * 0.08]); } }
    tn.flush();
    const arch = new THREE.MeshPhysicalMaterial({ color: '#9fe4ff', transparent: true, opacity: 0.1, roughness: 0.02, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 5, 32, 1, true, -Math.PI / 2, Math.PI), arch); tube.rotation.x = -Math.PI / 2; tube.scale.set(1, 1, 1.35); tube.position.set(27.2, 1.3, 14); tube.userData.fx = true; Tk.add(tube);
  }

  /* 7 大水そうの上。水面の下に影が回る */
  {
    const Tp = zone.top, b = batch(Tp), wallM = tankSide();
    const x0 = -4.6, x1 = 11.4, z0 = 23.4, z1 = 31.6, y = 7.6;
    // 水面を囲う丸い縁と壁
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ax = (x1 - x0) / 2 + 0.6, az = (z1 - z0) / 2 + 0.4;
    const oval = Array.from({ length: 64 }, (_, i) => { const a = i * TAU / 64, c = Math.cos(a), n = Math.sin(a); return [cx + Math.sign(c) * Math.abs(c) ** 0.7 * ax, cz + Math.sign(n) * Math.abs(n) ** 0.7 * az]; });
    const shape = new THREE.Shape(oval.map(([x, z]) => new THREE.Vector2(x - cx, z - cz)));
    const flat = () => new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(oval.map(([x, z]) => V3(x, y + 0.25, z)), true), 128, 0.28, 8, true), brass());
    { const P = [], U = [], I = []; for (let i = 0; i <= 64; i++) { const [x, z] = oval[i % 64]; P.push(x, y + 0.1, z, x, G, z); U.push(i * 12 / 64, 1, i * 12 / 64, 1 - (y - G) / 4); if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); b.add(g, wallM); }
    const under = new THREE.Mesh(flat(), mat('deep', { color: '#0e4a80', emissive: lin('#0c3c70'), emissiveIntensity: 0.6, roughness: 0.9, side: THREE.DoubleSide })); under.position.set(cx, 2.4, cz); Tp.add(under);
    // 作業道具：えさ箱、浮き輪、巻いたホース、あみ
    b.add(GEO.box(1.1, 0.7, 0.8), teal(), [10.6, 8.4, 31]); b.add(GEO.box(1.2, 0.14, 0.9), white(), [10.6, 8.82, 31]);
    b.add(GEO.torus(0.55, 0.18, 10, 32), orange(), [4.4, 8.35, 31.6], [1.2, 0, 0]);
    for (let i = 0; i < 3; i++) b.add(GEO.torus(0.5 - i * 0.05, 0.07, 8, 40), yellow(), [-3.6, 8.15 + i * 0.12, 30.6], [Math.PI / 2, 0, 0]);
    b.add(GEO.cyl(0.05, 0.05, 2.8, 8), mat('stick', {}), [1.4, 8.4, 31.8], [0, 0, 1.5]); b.add(GEO.torus(0.45, 0.04, 6, 28), dark(), [-0.2, 8.45, 31.8], [1.3, 0, 0]);
    for (const x of [-2.5, 3.5, 9.5]) { b.add(GEO.cyl(0.08, 0.08, 3.4, 8), dark(), [x, 9.3, 23.4]); b.add(GEO.cone(0.55, 0.45, 20), teal(), [x, 11, 23.8]); b.add(GEO.ball(0.2), lamp(), [x, 10.75, 23.8]); }
    b.flush();
    const water = new THREE.Mesh(flat(), phys({ color: '#2a8ac8', transparent: true, opacity: 0.32, roughness: 0.02, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); water.position.set(cx, y, cz); water.userData.fx = true; Tp.add(water);
    caustic(x1 - x0, z1 - z0, Tp, [(x0 + x1) / 2, y + 0.01, (z0 + z1) / 2], [-Math.PI / 2, 0, 0], 0.25, 1.4);
    const shaftT = canvasTex(64, (g, n) => { const q = g.createLinearGradient(0, 0, 0, n); q.addColorStop(0, '#000'); q.addColorStop(0.75, '#fff'); q.addColorStop(1, '#666'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
    for (const [x, z, q] of [[-1.5, 26, 0.9], [2.5, 28.5, 1.3], [7, 26.5, 1.1], [9, 29.5, 0.7], [0.5, 30, 0.6]]) add(Tp, new THREE.CylinderGeometry(q * 0.35, q * 1.3, 7, 20, 1, true), { map: shaftT, color: '#9ae8ff', opacity: 0.2 }, [x - 0.4, y + 3.4, z - 0.4]);
    const big = [shark(3), shark(2.1), shark(1.5)].map((m) => {
      m.material = mat('backlit', { color: '#8fc4ee', roughness: 0.25, emissive: lin('#3a78b0'), emissiveIntensity: 0.7, side: THREE.DoubleSide });
      const rim = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: '#d8f8ff', side: THREE.BackSide })); rim.scale.set(1.06, 1.3, 1.16); m.add(rim); Tp.add(m); return m;
    }), mr = ray(1.3); Tp.add(mr);
    anim.push((t) => {
      if (!Tp.visible) return;
      big.forEach((m, i) => { const th = t * (0.3 + i * 0.05) + i * 2.2, rx = 5.6 - i, rz = 2.6 - i * 0.4; m.position.set(3.4 + Math.cos(th) * rx, 7.15 - i * 0.2, 27.5 + Math.sin(th) * rz); m.rotation.set(0, Math.atan2(-Math.cos(th) * rz, -Math.sin(th) * rx), 0); });
      const th = -t * 0.22; mr.position.set(3 + Math.cos(th) * 3, 5, 27.5 + Math.sin(th) * 2); mr.rotation.y = Math.atan2(Math.cos(th) * 2, Math.sin(th) * 3) ; mr.userData.flap(t);
    });
    // 噴水の輪と、跳ねるイルカ
    const hoops = [[-2, 10.3, 24.6, '#7fe8ff'], [-2, 12, 23.2, '#ffd27a'], [-2, 13.4, 21.8, '#ff9ac8']].map(([x, y2, z, c]) => { const m = new THREE.Mesh(GEO.torus(1.15, 0.11, 10, 48), mat('hoop' + c, { color: c, emissive: lin(c), emissiveIntensity: 0.9, roughness: 0.2, clearcoat: 1 })); m.position.set(x, y2, z); m.rotation.x = 0.55; group.add(m); return m; });
    anim.push((t) => { hoops.forEach((m, i) => { m.visible = zone.top.visible || zone.roof.visible; m.scale.setScalar(1 + Math.sin(t * 3 - i) * 0.04); }); });
    const ds = [dolphin(), dolphin()]; ds.forEach((d) => Tp.add(d));
    anim.push((t) => { ds.forEach((d, i) => { const k = (t * 0.28 + i * 0.5) % 1, x = (i ? 1.8 : -5.6) , z = 26.5 - k * 6, y2 = 7 + Math.sin(k * Math.PI) * 6.2; d.position.set(x, y2, z); d.rotation.set(0, Math.PI / 2, Math.cos(k * Math.PI) * 1.1, 'YXZ'); }); });
    // 噴き上がる泡
    const n = 90, bg = new THREE.InstancedMesh(GEO.ball(0.08, 6, 5), mat('bubble', { color: '#bff0ff', transparent: true, opacity: 0.6, emissive: lin('#6ac8f0'), emissiveIntensity: 0.8 }), n), o = new THREE.Object3D();
    bg.userData.fx = true; bg.frustumCulled = false; Tp.add(bg);
    anim.push((t) => { for (let i = 0; i < n; i++) { const k = (i * 0.618 + t * 0.55) % 1, a = i * 2.4 + t * 2, q = 0.4 + (i % 7) * 0.14; o.position.set(-2 + Math.cos(a) * q, 7.6 + k * 6, 25 - k * 3.4 + Math.sin(a) * q); o.scale.setScalar(0.5 + (i % 5) * 0.25); o.updateMatrix(); bg.setMatrixAt(i, o.matrix); } bg.instanceMatrix.needsUpdate = true; });
  }

  const atrium = new THREE.Group(); group.add(atrium);
  indoor(atrium, 'z', -10.5, 12, 37, 16); indoor(atrium, 'x', 37, -10.5, -5, 16);
  for (const [x, z, d, c] of [[-6, 22, 9, '#3affa8'], [4, 19, 9, '#ff6ac8'], [-5, 16, 8, '#3a9aff'], [8, 17, 9, '#3affa8']]) ripple(atrium, x, z, d, c, 0.6);
  for (let i = 0; i < 6; i++) add(atrium, flatP(1.1, 10), { map: soft, color: ['#4ac8ff', '#ffb860', '#5affb8'][i % 3], opacity: 0.45 }, [-7 + i * 2.6, G + 0.07, 18 - i * 1.3], Math.PI / 4);

  /* 9 屋上と朝の海 */
  {
    const R = zone.roof, b = batch(R), glassM = glow('#ffc870', 1.3);
    // 天窓の丸屋根、換気塔、望遠鏡、植木
    for (const [x, z, s, y] of [[-7.5, 14.5, 2.2, 8.6], [-11, 6.5, 2.6, 7.4], [-2.4, 5.6, 1.4, 8.2], [-13.5, 1.5, 1.8, 6]]) {
      b.add(tankCyl(s, s * 1.05, y - G, 24), tankSide(), [x, (y + G) / 2, z]); b.add(new THREE.SphereGeometry(s * 0.92, 24, 8, 0, TAU, 0, Math.PI / 2), mat('dome', { color: '#4a7a9a', metalness: 0.5, roughness: 0.15, clearcoat: 1, emissive: lin('#1c4a6a'), emissiveIntensity: 0.5 }), [x, y, z], null, [1, 0.8, 1]);
      for (let i = 0; i < 4; i++) b.add(GEO.torus(s * 0.93, 0.05, 6, 32, Math.PI), brass(), [x, y, z], [0, i * Math.PI / 4, 0], [1, 0.8, 1]);
      b.add(GEO.torus(s, 0.12, 8, 40), brass(), [x, y, z], [Math.PI / 2, 0, 0]); b.add(GEO.ball(0.18), lamp(), [x, y + s * 0.82, z]);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3; b.add(GEO.box(0.35, 0.6, 0.1), glassM, [x + Math.cos(a) * s * 1.02, y - 0.9, z + Math.sin(a) * s * 1.02], [0, -a + Math.PI / 2, 0]); }
    }
    b.add(GEO.cyl(0.05, 0.05, 1, 8), dark(), [0.4, 12.9, 16.6], [0.2, 0, 0.3]); b.add(GEO.cyl(0.14, 0.2, 1.3, 14), brass(), [0.3, 13.6, 16.5], [0, 0, 1]);
    // ひみつ。月を見ているねこ
    const cat = mat('cat', { color: '#2a2438', roughness: 0.7 }); b.add(GEO.ball(0.3), cat, [-4.6, 12.55, 8.4], null, [1, 1.1, 1]); b.add(GEO.ball(0.2), cat, [-4.62, 13.05, 8.35]); for (const k of [-1, 1]) { b.add(GEO.cone(0.08, 0.16, 4), cat, [-4.62 + k * 0.1, 13.25, 8.35 - k * 0.08]); b.add(GEO.ball(0.028, 6, 5), glow('#c8ff70', 3), [-4.5 + k * 0.06, 13.08, 8.53 - k * 0.06]); } b.add(GEO.torus(0.3, 0.05, 6, 20, Math.PI * 1.3), cat, [-4.6, 12.35, 8.4], [Math.PI / 2, 0, 0]); b.add(GEO.cyl(0.42, 0.42, 12, 14), mat('col', {}), [-4.6, 6.2, 8.4]);
    b.flush();
    // 月と星
    const moon = new THREE.Mesh(GEO.ball(1.5, 24, 16), glow('#fff2c8', 1.5)); moon.position.set(-20, 12, -3); moon.userData.fx = true; R.add(moon);
    const n = 220, sg = new THREE.BufferGeometry(), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) P.set([-34 + r() * 36, 2 + r() * 20, -34 + r() * 36], i * 3); sg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff0d0', size: 0.11, fog: false, transparent: true })); stars.userData.fx = true; R.add(stars);
    // 朝の海と、昇る日
    const seaT = canvasTex(512, (g, s) => { g.fillStyle = '#2a7a9a'; g.fillRect(0, 0, s, s); const k = rng(12); for (let i = 0; i < 700; i++) { const x = k() * s, y = k() * s; g.strokeStyle = ['rgba(255,200,140,.7)', 'rgba(140,220,230,.6)', 'rgba(20,70,110,.6)'][i % 3]; g.lineWidth = 2 + k() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 6, x + 24 + k() * 14, y); g.stroke(); } });
    seaT.wrapS = seaT.wrapT = THREE.RepeatWrapping; seaT.repeat.set(32, 32);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), phys({ map: seaT, roughness: 0.12, metalness: 0.3, clearcoat: 1, emissive: lin('#ffffff'), emissiveMap: seaT, emissiveIntensity: 0.1 })); sea.position.set(-20, 4.4, -18); sea.receiveShadow = true; R.add(sea);
    const sunball = new THREE.Mesh(GEO.ball(3.6, 32, 20), new THREE.MeshBasicMaterial({ color: '#ffe0a0', fog: false })); sunball.userData.fx = true; R.add(sunball);
    // 太陽の下の金の道
    const goldT = canvasTex(256, (g, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); const k = rng(5); for (let i = 0; i < 420; i++) { const x = s / 2 + (k() - 0.5) * (k() + 0.15) * s * 0.85, w = 5 + k() * 22; g.fillStyle = ['#ffd060', '#ffe8a0', '#ff9a50'][i % 3]; g.fillRect(x - w / 2, k() * s, w, 1.5 + k() * 2.5); } });
    const gold = add(R, flatP(13, 66), { map: goldT, opacity: 0, fog: false }, [-36, 4.47, -30], Math.PI / 4);
    // 岸の泡の帯
    const foam = batch(R), foamM = mat('foam', { color: '#ffffff', emissive: lin('#ffd8d0'), emissiveIntensity: 0.45, roughness: 0.6 });
    const surf = (x, z, q, k) => { const pts = Array.from({ length: 40 }, (_, i) => { const a = i * TAU / 40, w = q * (1 + 0.09 * Math.sin(a * 5 + k) + 0.05 * Math.sin(a * 11)); return V3(x + Math.cos(a) * w, 4.46, z + Math.sin(a) * w); }); foam.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, 0.09 + q * 0.008, 4, true), foamM); };
    surf(-22, -10, 2.7, 1); surf(-22, -10, 3.5, 3); for (const [x, z] of [[-11, -3.6], [-15.4, -5], [-12.2, -8.6], [-15, -8]]) surf(x, z, 0.55, x);
    // 奥の岬と町の灯
    const capeM = new THREE.MeshBasicMaterial({ color: '#6a3a70', fog: false }), townM = new THREE.MeshBasicMaterial({ color: '#ffd070', fog: false });
    const hills = [[-34, -66, 8, 3.4], [-28, -70, 6, 5], [-42, -68, 9, 2.6], [-22, -72, 7, 2.6], [-66, -30, 9, 3], [-70, -22, 7, 4.6]];
    hills.forEach(([x, z, q, h], i) => { foam.add(new THREE.IcosahedronGeometry(1, 1), capeM, [x, 4.2, z], [0, i, 0], [q, h, q]); surf(x, z, q * 1.02, i); });
    const k2 = rng(9); for (let i = 0; i < 46; i++) { const [x, z, q, h] = hills[i % hills.length], a = Math.PI / 4 + (k2() - 0.5) * 1.6, u = 0.78 + k2() * 0.16; foam.add(GEO.box(0.3, 0.3, 0.3), townM, [x + Math.sin(a) * q * u, 4.7 + k2() * h * 0.45, z + Math.cos(a) * q * u]); }
    foam.flush(false);
    // 夜明けの空。水平線が桃色、上が紫
    const skyT = canvasTex(256, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); for (const [k, c] of [[0, '#1c2058'], [0.3, '#4a3684'], [0.4, '#a0559c'], [0.46, '#f08a98'], [0.5, '#ffc0a0'], [1, '#ffc0a0']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    const skyM = new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, transparent: true, depthWrite: false }), dome = new THREE.Mesh(new THREE.SphereGeometry(105, 32, 24), skyM);
    dome.position.set(-13, 4, -6); dome.userData.fx = true; dome.renderOrder = -1; R.add(dome);
    // 跳ねるイルカと水しぶき
    const leap = dolphin(); R.add(leap); leap.scale.setScalar(1.5);
    const splash = add(R, new THREE.TorusGeometry(1.4, 0.12, 6, 32).rotateX(Math.PI / 2), { color: '#dff4ff', opacity: 0.6 }, [-9, 4.5, -13]);
    const pl = batch(R);
    for (const [x, z] of [[-11, -3.6], [-15.4, -5], [-12.2, -8.6], [-15, -8]]) { pl.add(GEO.cyl(0.24, 0.24, 4, 10), mat('pile', { map: T('wood'), roughness: 0.6 }), [x, 7, z]); pl.add(GEO.ball(0.26), white(), [x, 9.05, z], null, [1, 0.5, 1]); }
    pl.add(GEO.torus(0.45, 0.14, 8, 28), red(), [-15.2, 9.5, -6.2], [0, 0.8, 0]);
    // 灯台
    for (let i = 0; i < 5; i++) pl.add(GEO.cyl(0.55 - i * 0.05, 0.6 - i * 0.05, 1, 16), i % 2 ? red() : white(), [-22, 6.7 + i, -10]);
    pl.add(GEO.ball(0.4), lamp(), [-22, 11.9, -10]); pl.add(GEO.cone(0.55, 0.6, 16), red(), [-22, 12.6, -10]); pl.add(new THREE.IcosahedronGeometry(1.6, 1), mat('isle', { color: '#3a5a5a', flatShading: true, roughness: 0.8 }), [-22, 6, -10], null, [1.4, 0.6, 1.4]);
    pl.flush();
    // かもめ
    const gull = () => { const o = new THREE.Group(), body = new THREE.Mesh(GEO.ball(0.14), white()); body.scale.set(2, 0.8, 0.8); o.add(body); const wings = [-1, 1].map((k) => { const w = new THREE.Group(), m = new THREE.Mesh(fin([0.16, 0], [-0.3, 0.95 * k], [-0.16, 0]).rotateX(Math.PI / 2), white()); m.position.z = k * 0.08; w.add(m); o.add(w); return w; }); o.userData.wings = wings; return o; };
    const gulls = [0, 1, 2, 3].map(() => { const g2 = gull(); R.add(g2); return g2; });
    const haloT = canvasTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(0.3, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
    const halos = ['#ffe8b8', '#ff8a50'].map((c) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); sp.userData.fx = true; R.add(sp); return sp; });
    const halo = (m, sn, d) => { halos[0].position.copy(m.position); halos[0].scale.setScalar(9);  halos[0].material.opacity = Math.max(0, 1 - d * 2); halos[1].position.copy(sn.position); halos[1].scale.setScalar(30); halos[1].material.opacity = d >= 0.45 ? d : 0; };
    outSea = sea;
    let dawn = 0;
    anim.push((t) => {
      if (!R.visible) return;
      dawn = ease(2, -10, BALL.x + BALL.z * 0.35);
      stars.material.opacity = 1 - dawn; moon.position.y = 12 - dawn * 5; moon.visible = dawn < 0.45; sunball.visible = dawn >= 0.45; halo(moon, sunball, dawn);
      sunball.position.set(-58, 3 + dawn * 4.6, -52); gold.material.opacity = Math.max(0, dawn - 0.3) * 1.3; goldT.offset.y = t * 0.04;
      { const k = Math.sin(t * 1.3); leap.visible = splash.visible = dawn > 0.5; leap.position.set(-9 + k * 1.6, 7.6 + (1 - k * k) * 2.4, -13 - k * 1.6); skyM.opacity = Math.max(0, dawn - 0.4) * 1.67; leap.rotation.set(0, Math.PI * 0.25, k * -0.7 + 0.25, 'YXZ'); splash.scale.setScalar(1 + 0.3 * Math.sin(t * 3)); }
      gulls.forEach((g2, i) => { const a = t * 0.35 + i * 1.6; g2.position.set(-15 + Math.cos(a) * (4 + i), 11.5 + i * 0.5 + Math.sin(a * 2) * 0.3, -8 + Math.sin(a) * (3 + i * 0.6)); g2.rotation.y = -a - Math.PI / 2; g2.userData.wings.forEach((w, k) => { w.rotation.x = (k ? 1 : -1) * Math.sin(t * 6 + i) * 0.5; }); });
      seaT.offset.set(t * 0.008, t * 0.005);
    });
  }

  // いまいる場所の景色だけを出す
  anim.push(() => {
    const { x, y, z } = BALL;
    const at = y > 11.2 || (x < -1 && z < 20) ? 'roof' : z > 20.5 && x < 13 && y > 3 ? 'top' : (z > 12.5 && y < 3.6) || (z > 24 && y < 4) ? 'tank' : x > 18.5 && y < 6.3 && z < 17 ? 'jelly' : 'hall';
    zone.hall.visible = at === 'hall'; zone.jelly.visible = at === 'jelly' || (at === 'hall' && x > 16);
    zone.tank.visible = at === 'tank'; zone.top.visible = at === 'top' || (at === 'roof' && z > 14);
    zone.roof.visible = at === 'roof';
    atrium.visible = at === 'top' || (at === 'roof' && z > 17);
    outSea.visible = !atrium.visible;
  });
}

/* ---------- 光と視点 ---------- */
const col = (a) => a.map((c) => lin(c));
// 入口（夕方）、氷、くらげ、大水そう、水そうの上、月の屋上、朝
const SUN = col(['#ffc890', '#cfe8ff', '#8a9aff', '#7ac8ff', '#a8dcff', '#b8c4ff', '#ffc8c0']);
const HAZE = col(['#4a2e44', '#123a5e', '#130c34', '#04162e', '#08243e', '#141a42', '#f29aa4']);
const POW = [2.3, 2.2, 1.1, 1.3, 1.8, 1.8, 2.8], ENV = [0.55, 0.55, 0.3, 0.32, 0.45, 0.4, 0.65], GLOW = [0.3, 0.3, 0.62, 0.42, 0.35, 0.45, 0.3];
const FOV = [31, 31, 34, 36, 35, 34, 36];
const LOOK = [[0, 0, 0], [0, 0.2, 0], [0, -0.4, 0], [-2.2, 3, -2.2], [0, -0.4, 0], [-0.6, 0.6, -0.6], [-2, 1.2, -2]];
const PURPLE = lin('#7a3a9a');
let zi = 0, low = 0;
function mood(t, w, { sun, haze, bloom, scene, ball, camera, dt }) {
  BALL.copy(ball.position);
  const { x, y, z } = BALL;
  const to = y > 11.2 || (x < -1 && z < 20) ? (x + z * 0.35 < -4 || w.done ? 6 : 5) : z > 20.5 && x < 13 && y > 3 ? 4 : (z > 16.5 && y < 3.6) ? 3 : x > 18.5 && y < 6.3 ? 2 : x > 10.5 ? 1 : 0;
  zi += (to - zi) * Math.min(1, (dt || 0.016) * 1.4);
  const i = Math.min(5, Math.floor(zi)), f = zi - i, mix = (a) => a[i] + (a[i + 1] - a[i]) * f;
  sun.color.copy(SUN[i]).lerp(SUN[i + 1], f); sun.intensity = mix(POW); if (i === 5) haze.color.copy(f < 0.5 ? HAZE[5] : PURPLE).lerp(f < 0.5 ? PURPLE : HAZE[6], (f * 2) % 1 || (f >= 1 ? 1 : 0)); else haze.color.copy(HAZE[i]).lerp(HAZE[i + 1], f);
  if (scene) scene.environmentIntensity = mix(ENV); if (bloom) bloom.strength = mix(GLOW);
  const tall = camera.aspect < 1 ? 8 : 0;
  camera.fov = mix(FOV) + tall; camera.updateProjectionMatrix();
  low += ((Math.hypot(x + 13, z + 6) < 5.5 && y > 8 ? 1 : 0) - low) * Math.min(1, (dt || 0.016) * 2);
  camera.position.y = camera.position.x * (0.98 - 0.6 * low);
  const at = [0, 1, 2].map((k) => LOOK[i][k] + (LOOK[i + 1][k] - LOOK[i][k]) * f);
  camera.lookAt(at[0] - 2.5 * low, at[1] + 0.8 * low, at[2] - 2.5 * low);
}

function sky(g, W, H, r, glowAt, disc) {
  const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#0b1a40'], [0.4, '#173a66'], [0.62, '#3a6a8a'], [0.75, '#d88a6a'], [1, '#2a2038']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 500; i++) disc(r() * W, r() * H * 0.55, 0.5 + r() * 1.6, `rgba(255,245,220,${0.2 + r() * 0.6})`);
  glowAt(W * 0.7, H * 0.66, W * 0.25, '255,180,120', 0.6, 0.4);
}

export default {
  ground: G, dust: [0.12, 0.035, '#bfe8ff'],
  floor: { main: ['#ffffff', '#ffffff'] },
  trim: null,
  mat: (n) => floorMat(FLOOR[n] ? n : n === 'ice' ? 'ice' : 'hall'),
  side: () => tankSide(),
  sheet,
  mover,
  float: () => new THREE.Group(),
  sky,
  build,
  mood,
  goal(Gl, kit) {
    const g = new THREE.Group(), x = Gl.x + Gl.w / 2, z = Gl.z + Gl.d / 2;
    const ring = new THREE.Mesh(GEO.torus(1.15, 0.12, 10, 48), orange()); ring.rotation.x = Math.PI / 2; ring.position.set(x, Gl.h + 0.1, z); g.add(ring);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, s = new THREE.Mesh(GEO.torus(1.15, 0.14, 10, 8, 0.45), white()); s.rotation.set(Math.PI / 2, 0, a); s.position.copy(ring.position); g.add(s); }
    const halo = new THREE.Mesh(GEO.torus(0.9, 0.05, 8, 48), glow('#ffd27a', 3)); halo.rotation.x = Math.PI / 2; g.add(halo);
    kit.anim.push((t) => { halo.position.set(x, Gl.h + 0.45 + Math.sin(t * 2) * 0.25, z); });
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.x + 0.2, z = c.z + 0.2;
    const pole = cyl(0.04, 0.07, 0.75, brass(), 10); pole.position.set(x, c.h + 0.37, z); g.add(pole);
    const m = new THREE.MeshStandardMaterial({ color: '#4a3a22', emissive: lin('#ffb030'), emissiveIntensity: 0.15, roughness: 0.3 });
    const l = shade(new THREE.Mesh(GEO.ball(0.16), m)); l.position.set(x, c.h + 0.85, z); g.add(l);
    kit.anim.push((t, w) => { m.emissiveIntensity = w.checkIndex >= i ? 2.8 : 0.15; });
    return g;
  },
};
