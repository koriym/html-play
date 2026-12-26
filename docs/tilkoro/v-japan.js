// 箱庭の日本。夜明けの富士から、町と祭りを抜けて、花火の夜まで
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -3;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
const P = () => globalThis.JapanPlan;

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(p[0], p[1], p[2]); if (r) O.rotation.set(r[0], r[1], r[2]); else O.rotation.set(0, 0, 0); if (Array.isArray(s)) O.scale.set(s[0], s[1], s[2]); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, N = q.attributes.normal, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i), N.getY(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const shaded = (o) => { o.castShadow = o.receiveShadow = true; return o; };
const joined = (list, m) => shaded(new THREE.Mesh(mergeGeometries(list), m));
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  return shaded(o);
};
const V3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const tube = (pts, r, seg = 24, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k, false);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 12) => new THREE.CylinderGeometry(r0, r1, h, k);
// 色つきの部品を作って置くまでを一息で
const part = (list, g, c, p, r, s) => list.push(tint(put(g, p, r, s), c));
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
// 切妻や寄棟の屋根。幅 w、奥行き d、高さ h、むねの長さ ridge
const hip = (w, d, h, ridge = 0) => {
  const x = w / 2, z = d / 2, r = ridge / 2, v = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-r, h, 0], [r, h, 0]];
  const f = [0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(f.flatMap((i) => v[i]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(f.flatMap((i) => [v[i][0], v[i][2]]), 2)); g.computeVertexNormals(); return g;
};

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size)), srgb));
const speck = (g, s, r, n, colors, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(r() * colors.length)]; g.beginPath(); g.arc(r() * s, r() * s, a + r() * b, 0, TAU); g.fill(); } };
const PIC = {
  leaves: () => pic('leaves', 256, (g, s, r) => {
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 520; i++) { const v = Math.floor(120 + r() * 135); g.save(); g.translate(r() * s, r() * s); g.rotate(r() * TAU); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, 9, 4.5, 0, 0, TAU); g.fill(); g.restore(); }
  }),
  snow: () => pic('snow', 512, (g, s, r) => {
    g.fillStyle = '#f4f6fb'; g.fillRect(0, 0, s, s); speck(g, s, r, 900, ['rgba(150,175,225,.14)', 'rgba(255,255,255,.7)', 'rgba(255,205,195,.12)'], 2, 9);
    g.strokeStyle = 'rgba(130,160,215,.2)'; g.lineWidth = 3;
    for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 24, y - 9, x + 30 + r() * 40, y + r() * 8); g.stroke(); }
  }),
  stone: () => pic('stone', 512, (g, s, r) => {
    g.fillStyle = '#8a8076'; g.fillRect(0, 0, s, s);
    const q = s / 4;
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const x = i * q + (j & 1 ? q / 2 : 0), l = 66 + r() * 16; g.fillStyle = `hsl(${28 + r() * 18},${10 + r() * 14}%,${l}%)`; g.fillRect(x + 4, j * q + 4, q - 8, q - 8); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, j * q + 4, q - 8, 3); }
    speck(g, s, r, 1400, ['rgba(60,50,40,.22)', 'rgba(255,250,235,.3)'], 0.6, 2);
  }),
  wood: () => pic('wood', 512, (g, s, r) => {
    g.fillStyle = '#c08a52'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 8; j++) {
      g.fillStyle = `hsl(${26 + r() * 8},${48 + r() * 12}%,${44 + r() * 14}%)`; g.fillRect(0, j * s / 8, s, s / 8);
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,35,12' : '255,220,170'},${0.12 + r() * 0.2})`; g.fillRect(r() * s, j * s / 8 + r() * s / 8, 30 + r() * 180, 1 + r() * 1.6); }
      g.fillStyle = 'rgba(50,22,8,.65)'; g.fillRect(0, j * s / 8, s, 3); g.fillRect((j * 137) % s, j * s / 8, 3, s / 8);
    }
  }),
  kawara: () => pic('kawara', 512, (g, s) => {
    g.fillStyle = '#2b3550'; g.fillRect(0, 0, s, s);
    const n = 10, q = s / n;
    for (let i = 0; i < n; i++) {
      const a = g.createLinearGradient(i * q, 0, (i + 1) * q, 0); a.addColorStop(0, '#1d2540'); a.addColorStop(0.5, '#8797bd'); a.addColorStop(1, '#232c48'); g.fillStyle = a; g.fillRect(i * q + 3, 0, q - 6, s);
      for (let j = 0; j < 8; j++) { g.strokeStyle = 'rgba(10,14,30,.75)'; g.lineWidth = 4; g.beginPath(); g.arc(i * q + q / 2, j * s / 8, q / 2 - 3, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke(); g.strokeStyle = 'rgba(200,215,245,.45)'; g.lineWidth = 2; g.beginPath(); g.arc(i * q + q / 2, j * s / 8 - 5, q / 2 - 4, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    }
  }),
  water: () => pic('water', 512, (g, s, r) => {
    g.fillStyle = '#2f8fa6'; g.fillRect(0, 0, s, s); speck(g, s, r, 120, ['rgba(20,90,130,.25)', 'rgba(120,220,220,.18)'], 14, 30);
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s; g.strokeStyle = `rgba(215,250,255,${0.25 + r() * 0.45})`; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 18, y - 10, x + 30, y + 8, x + 52 + r() * 26, y); g.stroke(); }
  }),
  petal: () => pic('petal', 512, (g, s, r) => {
    g.fillStyle = '#f6a9c0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) { g.save(); g.translate(r() * s, r() * s); g.rotate(r() * TAU); g.fillStyle = ['#ffd9e4', '#fbc2d2', '#f58fb0', '#fff0f4', '#ee7ea3'][Math.floor(r() * 5)]; g.beginPath(); g.moveTo(0, -11); g.bezierCurveTo(9, -8, 8, 7, 0, 11); g.bezierCurveTo(-8, 7, -9, -8, 0, -11); g.fill(); g.restore(); }
  }),
  sand: () => pic('sand', 1024, (g, s, r) => {
    g.fillStyle = '#e6e0d0'; g.fillRect(0, 0, s, s); speck(g, s, r, 6000, ['rgba(120,110,90,.2)', 'rgba(255,255,250,.55)'], 1, 1.6);
    // 熊手の筋
    for (let x = 0; x < s; x += 32) { g.strokeStyle = 'rgba(125,112,88,.38)'; g.lineWidth = 7; g.beginPath(); for (let y = 0; y <= s; y += 16) g.lineTo(x + Math.sin(y / s * TAU * 2) * 10, y); g.stroke(); g.strokeStyle = 'rgba(255,255,248,.75)'; g.lineWidth = 6; g.beginPath(); for (let y = 0; y <= s; y += 16) g.lineTo(x + 9 + Math.sin(y / s * TAU * 2) * 10, y); g.stroke(); }
  }),
  drum: () => pic('drum', 512, (g, s, r) => {
    const c = s / 2; g.fillStyle = '#f0e2bd'; g.fillRect(0, 0, s, s); speck(g, s, r, 500, ['rgba(150,110,60,.12)'], 2, 10);
    g.strokeStyle = '#1b1410'; g.lineWidth = 26; g.beginPath(); g.arc(c, c, c * 0.78, 0, TAU); g.stroke();
    g.fillStyle = '#b5261e';
    for (let i = 0; i < 3; i++) { g.save(); g.translate(c, c); g.rotate(i * TAU / 3); g.beginPath(); g.arc(0, -c * 0.27, c * 0.17, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-c * 0.17, -c * 0.27); g.arc(0, 0, c * 0.44, -Math.PI * 0.64, -0.02, false); g.arc(0, 0, c * 0.3, -0.02, -Math.PI * 0.5, true); g.fill(); g.restore(); }
  }),
  board: () => pic('board', 1024, (g, s, r) => {
    g.fillStyle = '#17705a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,220' : '0,30,20'},.09)`; g.fillRect(r() * s, r() * s, 2 + r() * 20, 2); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 92px serif';
    for (const [x, y, t, c] of [[0.2, 0.3, '当り', '#d8402a'], [0.75, 0.25, '大吉', '#d8a02a'], [0.45, 0.7, '福', '#c22a5a'], [0.82, 0.75, '中吉', '#2a5ac2']]) {
      g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x * s, y * s, 96, 0, TAU); g.fill(); g.strokeStyle = c; g.lineWidth = 18; g.stroke(); g.fillStyle = c; g.fillText(t, x * s, y * s + 4);
    }
    g.strokeStyle = '#f2c558'; g.lineWidth = 16; g.strokeRect(16, 16, s - 32, s - 32);
  }),
  signs: () => pic('signs', 1024, (g, s) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 150px serif';
    [['金魚すくい', '#c22a1e'], ['わたあめ', '#1f56a8'], ['焼きそば', '#8a2a5a'], ['りんご飴', '#1f7a48']].forEach(([t, c], i) => { g.fillStyle = c; g.fillRect(0, i * 256, s, 256); g.strokeStyle = '#fff1cf'; g.lineWidth = 12; g.strokeRect(14, i * 256 + 14, s - 28, 228); g.fillStyle = '#fff8e6'; g.fillText(t, s / 2, i * 256 + 136, s - 80); });
  }),
  station: () => pic('station', 512, (g, s) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 130px serif';
    ['ふもと', 'さと'].forEach((t, i) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, i * 256, s, 256); g.fillStyle = '#1f4fa8'; g.fillRect(0, i * 256 + 200, s, 30); g.fillStyle = '#1c1a20'; g.fillText(t, s / 2, i * 256 + 108); });
  }),
  chochin: () => pic('chochin', 256, (g, s) => {
    g.fillStyle = '#ffd59a'; g.fillRect(0, 0, s, s); g.fillStyle = '#d8402a'; g.fillRect(0, 0, s, 46); g.fillRect(0, s - 46, s, 46);
    g.strokeStyle = 'rgba(120,50,20,.35)'; g.lineWidth = 3; for (let y = 56; y < s - 50; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
    g.fillStyle = '#7a1a10'; g.font = 'bold 110px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [s * 0.25, s * 0.75]) g.fillText('祭', x, s / 2 + 4);
  }),
};

// ───── 材質
const mat = (k, f) => once('mat-' + k, f);
const lit = (k, c, i, o) => mat('lit-' + k, () => new THREE.MeshStandardMaterial({ color: '#2a1a08', emissive: lin(c), emissiveIntensity: i, ...o }));
const M = {
  paint: () => mat('paint', () => phys({ roughness: 0.72, vertexColors: true, side: THREE.DoubleSide })),
  gloss: () => mat('gloss', () => phys({ roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, vertexColors: true, side: THREE.DoubleSide })),
  gold: () => mat('gold', () => phys({ color: '#f2c558', metalness: 0.95, roughness: 0.24 })),
  steel: () => mat('steel', () => phys({ color: '#cfd8e4', metalness: 0.95, roughness: 0.22 })),
  stone: () => mat('stone', () => phys({ map: PIC.stone(), bumpMap: PIC.stone(), bumpScale: 2, roughness: 0.78, vertexColors: true })),
  snow: () => mat('snow', () => phys({ map: PIC.snow(), bumpMap: PIC.snow(), bumpScale: 1.6, roughness: 0.62, sheen: 0.5, vertexColors: true, emissive: lin('#6a78b0'), emissiveIntensity: 0.08 })),
  wood: () => mat('wood', () => phys({ map: PIC.wood(), bumpMap: PIC.wood(), bumpScale: 0.8, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.25, vertexColors: true })),
  kawara: () => mat('kawara', () => phys({ map: PIC.kawara(), bumpMap: PIC.kawara(), bumpScale: 3.2, roughness: 0.3, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.2, vertexColors: true })),
  water: () => mat('water', () => phys({ map: PIC.water(), roughness: 0.14, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, vertexColors: true, emissive: lin('#0d4a60'), emissiveIntensity: 0.25 })),
  petal: () => mat('petal', () => phys({ map: PIC.petal(), bumpMap: PIC.petal(), bumpScale: 2, roughness: 0.6, sheen: 0.6, vertexColors: true, emissive: lin('#c0406a'), emissiveIntensity: 0.12 })),
  sand: () => mat('sand', () => phys({ map: PIC.sand(), bumpMap: PIC.sand(), bumpScale: 3, roughness: 0.9, vertexColors: true })),
};
const lacquer = () => mat('lacquer', () => phys({ color: '#d4361f', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.18 }));
const rockSide = () => mat('side', () => phys({ map: PIC.stone(), color: '#8b7a70', roughness: 0.85, side: THREE.DoubleSide }));

// ───── 時間の移り。道の点と、その場所の時刻（0 夜明け、1 朝、2 昼、3 午後、4 夕焼け、5 宵、6 祭の夜、7 深い夜）
const ROUTE = [[6, 6, 0], [5, 9, 0], [12, 4, 0.6], [20, 4, 1], [36, 4, 1.4], [41, 8, 2], [46, 13, 2], [50, 20, 3], [51, 30, 3.4], [50, 35, 4], [49, 40, 4.4], [56, 42, 4.8], [64, 42, 5], [72, 42, 5.6], [80, 42, 6], [92, 42, 6.4], [98, 46, 6.8], [100, 53, 7]];
const COL = (...a) => a.map((c) => lin(c));
const SKY = {
  sun: COL('#ffb99a', '#fff2dc', '#ffffff', '#ffd9a0', '#ff8c52', '#b79ad8', '#8ea2ff', '#7f9bff'),
  haze: COL('#d99aa8', '#b8d4ee', '#bfe2f0', '#d9a88e', '#a8587a', '#6a4a8c', '#232a66', '#101a48'),
  pow: [2.5, 3.1, 3.2, 2.9, 2.6, 1.8, 1.25, 1], env: [0.62, 0.75, 0.75, 0.66, 0.55, 0.5, 0.42, 0.36], bloom: [0.38, 0.28, 0.25, 0.34, 0.46, 0.55, 0.62, 0.66],
};
// 太鼓が鳴った回数。皮のふるえに使う
let beat = 0;
// 結びの盛り上がり（0 から 1）。花火と空の暗さに使う
let grand = 0;
// 床より下の地面の色。場所で時刻が変わる
const LAND = [[0, 6, '#8d86b8'], [24, 4, '#8fc46a'], [40, 10, '#6aa86a'], [50, 22, '#5f8a48'], [50, 36, '#35604e'], [62, 42, '#3c3458'], [82, 42, '#2c2850'], [99, 48, '#141a3a']];
const landAt = (x, z, out, tmp) => {
  let sum = 0; out.setRGB(0, 0, 0);
  for (const [px, pz, c] of LAND) { const w = 1 / (((x - px) ** 2 + (z - pz) ** 2) ** 2 + 400); tmp.set(c); out.r += tmp.r * w; out.g += tmp.g * w; out.b += tmp.b * w; sum += w; }
  return out.multiplyScalar(1 / sum);
};

// ───── 地面
function land(group, r) {
  const g = new THREE.PlaneGeometry(260, 220, 130, 110).rotateX(-Math.PI / 2); put(g, [45, GROUND, 25]);
  const A = g.attributes.position, a = new Float32Array(A.count * 3), c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < A.count; i++) { landAt(A.getX(i), A.getZ(i), c, t).multiplyScalar(0.78 + r() * 0.44).toArray(a, i * 3); A.setY(i, GROUND + Math.sin(A.getX(i) * 0.31) * Math.cos(A.getZ(i) * 0.27) * 0.7 - 0.7); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat('land', () => phys({ vertexColors: true, roughness: 0.95 }))); o.receiveShadow = true; group.add(o);
}

const groundY = (x, z) => GROUND + Math.sin(x * 0.31) * Math.cos(z * 0.27) * 0.7 - 0.7;
// 下界の里。畑、家、木立、夜の灯を地面じゅうに散らす
function country(group, r) {
  const fields = [], trees = [], walls = [], roofs = [], lamps = [], c = new THREE.Color(), t = new THREE.Color();
  for (let x = -12; x < 122; x += 3.4) for (let z = -26; z < 82; z += 3.4) {
    const px = x + (r() - 0.5) * 2, pz = z + (r() - 0.5) * 2, y = groundY(px, pz), k = r();
    if (px > 68 && px < 106 && pz > 32 && pz < 58) continue;
    landAt(px, pz, c, t);
    if (k < 0.34) fields.push({ p: [px, y + 0.25, pz], r: [0, Math.floor(r() * 3) * 0.2, 0], s: [2.6, 0.35, 2.4], c: c.clone().multiplyScalar(0.7 + r() * 1.1) });
    else if (k < 0.72) for (let i = 0; i < 4; i++) trees.push({ p: [px + (r() - 0.5) * 2.6, y + 0.55, pz + (r() - 0.5) * 2.6], s: [0.5 + r() * 0.5, 0.7 + r() * 0.7, 0.5 + r() * 0.5], c: c.clone().multiplyScalar(0.45 + r() * 0.8) });
    else if (k < 0.86) {
      const a = (r() - 0.5) * 0.8, h = 0.7 + r() * 0.5;
      walls.push({ p: [px, y + h / 2 + 0.3, pz], r: [0, a, 0], s: [1.5, h, 1.1], c: '#f0e2c8' });
      roofs.push({ p: [px, y + h + 0.3, pz], r: [0, a, 0], s: [1, 1, 1], c: ['#3a4670', '#7a3a30', '#4a5a58'][Math.floor(r() * 3)] });
      if (px > 44) lamps.push({ p: [px + 0.3, y + 0.75, pz + 0.66], s: 1 });
    }
    if (px > 58 && r() < 0.5) lamps.push({ p: [px + r(), y + 0.6, pz + r()], s: 0.5 });
  }
  const m = mat('country', () => phys({ roughness: 0.9 }));
  group.add(many(block(1, 1, 1), m, fields), many(new THREE.ConeGeometry(0.8, 1.6, 7), m, trees), many(block(1, 1, 1), m, walls), many(hip(2, 1.6, 0.8, 0.8), mat('countryroof', () => phys({ roughness: 0.6, side: THREE.DoubleSide })), roofs));
  const l = many(block(0.34, 0.3, 0.12), lit('farlamp', '#ffb050', 2.2), lamps); l.castShadow = false; group.add(l);
  const night = lamps.filter((q) => q.p[0] > 62);
  group.add(glows(night.map((q) => ({ p: q.p, s: q.s * 2, c: '#ff9a40', k: 0.5 }))), glows(night.filter((q) => q.s === 1).map((q) => ({ p: [q.p[0], groundY(q.p[0], q.p[2]) + 0.5, q.p[2] + 0.8], s: 5, c: '#ff8a30', k: 0.3 })), true));
}

// 丸い木。幹と、ふくらんだ葉の塊
const clumps = (list, x, y, z, s, colors, r, trunk, wood = '#5a3a2a') => {
  if (trunk) part(trunk, pole(0.11 * s, 0.18 * s, 1.5 * s, 6), wood, [x, y + 0.75 * s, z], [0, 0, (r() - 0.5) * 0.3]);
  for (let i = 0; i < 11; i++) list.push({ p: [x + (r() - 0.5) * 1.7 * s, y + (1.45 + r() * 0.9) * s, z + (r() - 0.5) * 1.7 * s], s: (0.24 + r() * 0.3) * s, r: [r() * 3, r() * 3, 0], c: colors[Math.floor(r() * colors.length)] });
};
const bush = () => once('bush', () => new THREE.IcosahedronGeometry(1, 2));
const foliage = () => mat('foliage', () => phys({ map: PIC.leaves(), bumpMap: PIC.leaves(), bumpScale: 4, roughness: 0.8 }));
const pine = (list, x, y, z, s) => { part(list, pole(0.07 * s, 0.12 * s, 0.7 * s, 5), '#4a3020', [x, y + 0.35 * s, z]); for (let k = 0; k < 3; k++) part(list, new THREE.ConeGeometry((0.75 - k * 0.17) * s, 0.8 * s, 8), ['#1f5a44', '#2a6e4e', '#3a8258'][k], [x, y + (0.85 + k * 0.42) * s, z]); };
// 町の家。白い壁に灯る窓、瓦の屋根
const house = (walls, roofs, windows, x, y, z, w, d, h, a, c) => {
  part(walls, block(w, h, d), c, [x, y + h / 2, z], [0, a, 0]);
  roofs.push(tint(put(hip(w * 1.3, d * 1.35, h * 0.62, w * 0.6), [x, y + h, z], [0, a, 0]), '#c9d4f0'));
  const cs = Math.cos(a), sn = Math.sin(a);
  for (const u of [-0.25, 0.22]) {
    windows.push(put(new THREE.PlaneGeometry(w * 0.2, h * 0.34), [x + u * w * cs + (d / 2 + 0.012) * sn, y + h * 0.45, z - u * w * sn + (d / 2 + 0.012) * cs], [0, a, 0]));
    windows.push(put(new THREE.PlaneGeometry(d * 0.2, h * 0.34), [x + (w / 2 + 0.012) * cs + u * d * sn, y + h * 0.45, z - (w / 2 + 0.012) * sn + u * d * cs], [0, a + Math.PI / 2, 0]));
  }
};

// 画面に正対する、やわらかい雲
const FACE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(1, 0.98, 1), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
// すやり霞。横に長い帯を段違いに重ね、金の縁を引く。板を横長に使うので丸みは縦につぶして描く
const cloudPic = () => pic('kasumi', 512, (g, s) => {
  g.clearRect(0, 0, s, s);
  const band = (x0, x1, y, h, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x0, y, h / 4, h / 2, 0, Math.PI / 2, Math.PI * 1.5); g.ellipse(x1, y, h / 4, h / 2, 0, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill(); };
  for (const [x0, x1, y, h] of [[0.2, 0.68, 0.33, 0.2], [0.06, 0.82, 0.52, 0.22], [0.34, 0.94, 0.71, 0.19]]) {
    band(x0 * s, x1 * s, y * s, h * s, 'rgba(255,214,128,.95)');
    band(x0 * s + 2, x1 * s - 2, y * s + 3, h * s - 16, 'rgba(255,250,240,.88)');
  }
});
function clouds(list, opacity) {
  const o = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudPic(), transparent: true, depthWrite: false, opacity }), list.length)), c = new THREE.Color(), d = new THREE.Object3D();
  list.forEach((q, i) => { d.position.set(...q.p); d.quaternion.copy(FACE); d.scale.set(q.s * 1.7, q.s * 0.4, 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, c.set(q.c)); });
  return o;
}

// 灯りのにじみ。flat は床や屋根に落ちる明かり、それ以外は画面に正対する光の輪
const glowPic = () => pic('glow', 128, (g, s) => { const a = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.4, 'rgba(255,255,255,.45)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, s, s); });
function glows(list, flat) {
  const g = new THREE.PlaneGeometry(1, 1); if (flat) g.rotateX(-Math.PI / 2);
  const o = fx(new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: glowPic(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), list.length)), c = new THREE.Color(), d = new THREE.Object3D();
  list.forEach((q, i) => { d.position.set(...q.p); if (!flat) d.quaternion.copy(FACE); d.scale.set(q.s, flat ? 1 : q.s, q.s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, c.set(q.c).multiplyScalar(q.k ?? 1)); });
  o.frustumCulled = false; return o;
}

// ───── 1 富士山
function fuji(group, r, anim) {
  const { x, z } = P().fuji;
  const prof = [[0.05, 23.75], [1.02, 23.72], [1.7, 23], [2.5, 22.1], [3.25, 21.2], [4.05, 20.1], [5.1, 18.6], [6.6, 16.6], [8.6, 14], [10.6, 11], [13.5, 7], [17, 2.5], [22, GROUND - 1]];
  const cone = new THREE.LatheGeometry(prof.slice(1).flatMap(([a, b], i) => [0, 1, 2, 3, 4].map((k) => new THREE.Vector2(mix(prof[i][0], a, k / 5), mix(prof[i][1], b, k / 5)))).concat([new THREE.Vector2(...prof.at(-1))]).reverse(), 144);
  const A = cone.attributes.position;
  for (let i = 0; i < A.count; i++) {
    const a = Math.atan2(A.getZ(i), A.getX(i)), y = A.getY(i), k = 1 + (Math.sin(a * 11) * 0.025 + Math.sin(a * 23 + y) * 0.018 - 0.02) * ease(23.4, 21, y);
    A.setX(i, A.getX(i) * k); A.setZ(i, A.getZ(i) * k);
  }
  cone.computeVertexNormals(); put(cone, [x, 0, z]);
  const c = new THREE.Color(), rock = new THREE.Color('#2c3c7c'), deep = new THREE.Color('#1a2450'), wood = new THREE.Color('#2f5a58'), snow = new THREE.Color('#f8f8ff'), shade = new THREE.Color('#c4cdf0');
  group.add(shaded(new THREE.Mesh(paintBy(cone, (px, py, pz) => {
    const a = Math.atan2(pz - z, px - x), edge = 19.1 + Math.sin(a * 9) * 1.7 + Math.abs(Math.sin(a * 13 + 1)) * -1.6 + Math.sin(a * 29) * 0.6 + 0.8;
    if (py > edge) return c.copy(snow).lerp(shade, clamp(Math.sin(a * 17 + py * 0.9) * 0.6 + 0.2));
    if (py < 9) return c.copy(wood).lerp(deep, ease(9, 0, py));
    return c.copy(rock).lerp(deep, clamp(Math.sin(a * 13) * 0.3 + Math.sin(py * 1.7 + a * 4) * 0.2 + 0.35)).lerp(shade, ease(edge - 2.5, edge, py) * 0.35);
  }), mat('fuji', () => phys({ vertexColors: true, roughness: 0.7, flatShading: true })))));
  // 雲海。ゆっくり流れる
  const list = [];
  for (let i = 0; i < 60; i++) {
    const a = r() * TAU, d = 11 + r() ** 0.7 * 18, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (px > 14) continue;
    list.push({ p: [px, 10.6 + r() * 1.6 - (d - 10) * 0.07, pz], s: 4 + r() * 5, c: ['#ffffff', '#ffe6c0', '#ffc4b0', '#e0d8f8'][Math.floor(r() * 4)] });
  }
  const sea = clouds(list, 0.72); group.add(sea);
  anim.push((t) => { sea.position.x = Math.sin(t * 0.11) * 0.7; sea.position.z = Math.cos(t * 0.09) * 0.5; });
  // 朝日
  const sun = fx(new THREE.Mesh(ball(1.5, 24, 16), lit('dawn', '#ff8a4a', 1.9))); sun.position.set(x - 9, 17.5, z - 5); group.add(sun);
  // 頂の小さな鳥居と、中腹の松
  const paint = [];
  for (const s of [-1, 1]) part(paint, pole(0.05, 0.06, 0.8, 8), '#d4361f', [x + s * 0.55, 24.4, z - 1.02]);
  part(paint, block(1.5, 0.09, 0.14), '#d4361f', [x, 24.82, z - 1.02]); part(paint, block(1.25, 0.06, 0.1), '#d4361f', [x, 24.62, z - 1.02]);
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 8.8 + r() * 3.6; const py = d < 10.6 ? mix(14, 11, (d - 8.6) / 2) : mix(11, 7, (d - 10.6) / 2.9); pine(paint, x + Math.cos(a) * d, py - 0.15, z + Math.sin(a) * d, 0.55 + r() * 0.45); }
  // 山小屋と、そこを結ぶ登山道の灯り
  const radius = (py) => { const i = prof.findIndex((q) => q[1] < py); return mix(prof[i - 1][0], prof[i][0], (prof[i - 1][1] - py) / (prof[i - 1][1] - prof[i][1])); };
  const lamps = [];
  for (let i = 0; i < 46; i++) { const py = 14 + i * 0.13, a = 0.2 + Math.sin(i * 0.42) * 0.5 + i * 0.012, d = radius(py) + 0.06; part(lamps, ball(0.07, 6, 5), '#ffc060', [x + Math.cos(a) * d, py, z + Math.sin(a) * d]); }
  for (const [py, a] of [[17.6, 0.95], [18.6, 2.2], [16.4, 1.7], [15, 0.5]]) {
    const d = radius(py) + 0.2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    part(paint, block(0.8, 0.5, 0.6), '#e8dcc0', [px, py + 0.2, pz], [0, -a, 0]); part(paint, block(1, 0.14, 0.82), '#8a2a1e', [px, py + 0.52, pz], [0, -a, 0]);
    part(lamps, block(0.84, 0.18, 0.22), '#ffd27a', [px, py + 0.2, pz], [0, -a, 0]);
  }
  group.add(new THREE.Mesh(mergeGeometries(lamps), mat('huts', () => new THREE.MeshBasicMaterial({ vertexColors: true }))));
  cranes(group, anim, x, z);
  group.add(joined(paint, M.gloss()));
}

// 雲海の上を回る鶴の群れ
function cranes(group, anim, x, z) {
  const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.28, 0, 0, -0.18, 0, 0, -0.1, 0, s * 1.1], 3)); g.computeVertexNormals(); return g; };
  const white = mat('crane', () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: lin('#ffd8d0'), emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  const ink = mat('craneink', () => new THREE.MeshStandardMaterial({ color: '#22203a' })), red = mat('cranered', () => new THREE.MeshStandardMaterial({ color: '#d4361f' }));
  const birds = [[0, 0, 0], [-1.3, 0.3, 1.1], [-1.5, -0.2, -1.2], [-2.8, 0.5, 2], [-3.2, 0.1, -2.3]].map(([back, up, side], i) => {
    const o = new THREE.Group(), wings = [1, -1].map((s) => new THREE.Mesh(wing(s), white));
    const body = new THREE.Mesh(ball(0.14, 10, 8), white); body.scale.set(2.4, 0.9, 1);
    const neck = new THREE.Mesh(block(0.6, 0.05, 0.05), ink); neck.position.set(0.55, 0.04, 0);
    const head = new THREE.Mesh(ball(0.08, 8, 6), red); head.position.set(0.86, 0.04, 0);
    const legs = new THREE.Mesh(block(0.55, 0.03, 0.06), ink); legs.position.set(-0.55, -0.04, 0);
    o.add(...wings, body, neck, head, legs); group.add(o);
    return { o, wings, back, up, side, i };
  });
  anim.push((t) => {
    for (const b of birds) {
      const a = t * 0.13 + b.back / 8 + 3.9, d = 7.6 + b.side * 0.7;
      b.o.position.set(x + Math.cos(a) * d, 22.4 + b.up + Math.sin(t * 0.8 + b.i) * 0.2, z + Math.sin(a) * d);
      b.o.rotation.y = -a - Math.PI / 2;
      b.wings.forEach((w, k) => { w.rotation.x = (k ? 1 : -1) * Math.sin(t * 4 + b.i * 0.9) * 0.5; });
    }
  });
}

// ───── 2 駅と列車の里
function railway(group, r, anim) {
  const paint = [], gold = [], walls = [], roofs = [], windows = [], trunk = [], leaves = [];
  // 高架の橋げた
  part(paint, block(18.2, 0.34, 1.2), '#b9b2a8', [26, 19.72, 4]);
  for (let x = 18.5; x <= 34; x += 3.1) { part(paint, block(0.55, 14, 0.8), '#cfc7ba', [x, 12.5, 4]); part(paint, block(0.9, 0.3, 1.5), '#a8a094', [x, 19.45, 4]); }
  for (const dz of [-0.55, 0.55]) part(paint, block(18, 0.09, 0.08), '#dfe6f0', [26, 19.99, 4 + dz]);
  for (let x = 17.3; x < 35; x += 0.55) part(paint, block(0.18, 0.06, 1.4), '#6a4a34', [x, 19.92, 4]);
  // 駅。屋根は奥の側だけ
  for (const [x0, k] of [[14, 0], [35, 1]]) {
    part(paint, block(3.1, 0.3, 0.9), '#e9e2d4', [x0 + 1.5, 19.95, 2.5]);
    for (const u of [0.25, 2.75]) part(paint, pole(0.05, 0.05, 1.5, 8), '#d4361f', [x0 + u, 20.85, 2.35]);
    roofs.push(tint(put(hip(3.6, 1.5, 0.45, 2.6), [x0 + 1.5, 21.58, 2.3]), '#d8e0f4'));
    const s = new THREE.PlaneGeometry(1.5, 0.5), uv = s.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5 + (k ? 0 : 0.5));
    const sign = new THREE.Mesh(put(s, [x0 + 1.5, 21, 2.45]), mat('station', () => phys({ map: PIC.station(), roughness: 0.5, emissiveMap: PIC.station(), emissive: lin('#ffffff'), emissiveIntensity: 0.25 }))); group.add(sign);
  }
  // 田んぼと里
  for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) {
    const x = 15 + i * 2.9, z = -11 + j * 2.9 + (i & 1) * 0.6, y = 9.2 + ((i * 7 + j * 3) % 4) * 0.18;
    const water = (i + j) % 3 === 0;
    part(paint, block(2.7, 8, 2.7), water ? '#8fc8e8' : ['#86c456', '#a5d860', '#6cae4a'][(i * j) % 3], [x, y - 4, z]);
    part(paint, block(2.84, 0.1, 0.14), '#d6c48a', [x, y + 0.03, z + 1.37]);
    if (!water && r() < 0.55) for (let k = -1; k <= 1; k++) part(paint, block(2.3, 0.12, 0.16), '#4c8a36', [x, y + 0.05, z + k * 0.7]);
  }
  for (const [x, z, a] of [[18, 0, 0.3], [23.5, -3.5, -0.2], [29, 0.5, 0.1], [33, -5, 0.5], [21, 8.2, -0.3], [27.5, 9, 0.2], [37, -1, -0.4], [31, 8, 0.4]]) {
    house(walls, roofs, windows, x, 9.7, z, 1.9, 1.3, 1.1, a, '#f4ecdc');
    clumps(leaves, x + 1.6, 9.6, z - 0.6, 0.8, ['#3f8a4a', '#62a84e'], r, trunk);
  }
  for (const [x, z] of [[16, -1], [25, -6], [35, 2], [30, -8], [19, 10]]) clumps(leaves, x, 9.8, z, 1.1, ['#ffc4d8', '#ffa8c8', '#ffe0ea'], r, trunk);
  group.add(joined(paint, M.gloss()), joined(walls, M.paint()), joined(roofs, M.kawara()), joined(trunk, M.paint()), many(bush(), foliage(), leaves), new THREE.Mesh(mergeGeometries(windows), lit('window', '#ffc35a', 1.1)));
  // 奥の線路を走る、長い列車。自由な形
  const car = [], glass = [];
  for (let k = 0; k < 4; k++) {
    const x = -k * 2.5;
    part(car, block(2.4, 0.62, 0.8), '#f8f7f2', [x, 0.42, 0]); part(car, pole(0.4, 0.4, 2.4, 14), '#f8f7f2', [x, 0.73, 0], [0, 0, Math.PI / 2], [0.55, 1, 1]);
    part(car, block(2.42, 0.1, 0.82), '#1f4fa8', [x, 0.34, 0]); part(car, block(2.42, 0.05, 0.83), '#ff7fa4', [x, 0.23, 0]); part(car, block(2.2, 0.14, 0.6), '#3a3f55', [x, 0.04, 0]);
    for (let u = -0.85; u < 0.9; u += 0.34) glass.push(put(block(0.2, 0.19, 0.83), [x + u, 0.57, 0]));
  }
  for (const [s, x] of [[1, 1.2], [-1, -8.7]]) { const g = ball(1, 20, 14); part(car, g, '#f8f7f2', [x, 0.5, 0], null, [s * 1.5, 0.4, 0.4]); part(car, ball(1, 12, 8), '#24304c', [x + s * 0.55, 0.76, 0], [0, 0, -s * 0.3], [0.42, 0.15, 0.27]); }
  const train = new THREE.Group(); train.add(joined(car, M.gloss()), new THREE.Mesh(mergeGeometries(glass), lit('carwin', '#9fe0ff', 0.7)));
  group.add(train);
  const beam = []; part(beam, block(30, 0.3, 1), '#b9b2a8', [27, 18.35, 0.6]); for (let x = 14; x < 42; x += 3.4) part(beam, block(0.45, 12, 0.6), '#cfc7ba', [x, 12.2, 0.6]); group.add(joined(beam, M.paint()));
  anim.push((t) => { const q = (t * 4.6) % 46; train.position.set(9 + q, 18.52, 0.6); train.scale.setScalar(Math.max(0.01, Math.min(1, q / 3, (41 - q) / 3))); });
}

// 反りのある石垣。下ほど広がる
const ishigaki = () => pic('ishigaki', 512, (g, s, r) => {
  g.fillStyle = '#4a463e'; g.fillRect(0, 0, s, s);
  const rows = 8, h = s / rows;
  for (let j = 0; j < rows; j++) for (let x = -r() * 40; x < s;) {
    const w = 52 + r() * 56, v = 135 + r() * 80, y = j * h;
    const stone = (dx) => { g.fillStyle = `rgb(${v + 8},${v},${v - 12})`; g.beginPath(); g.moveTo(x + dx + 6 + r() * 8, y + 4); g.lineTo(x + dx + w - 8, y + 3 + r() * 8); g.lineTo(x + dx + w - 3, y + h - 8); g.lineTo(x + dx + w - 14, y + h - 3); g.lineTo(x + dx + 5, y + h - 4 - r() * 8); g.lineTo(x + dx + 3, y + 12); g.fill(); };
    stone(0); x += w;
  }
  speck(g, s, r, 1400, ['rgba(40,36,30,.2)', 'rgba(255,250,230,.2)', 'rgba(90,120,60,.22)'], 1, 3);
});
const rampart = (list, x, z, w, d, top, batter) => {
  const h = top - GROUND, g = new THREE.BoxGeometry(w, h, d, 1, 6, 1), A = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < A.count; i++) {
    const u = 0.5 - A.getY(i) / h, k = u * u * Math.min(batter, h * 0.2);
    uv.setXY(i, (Math.abs(N.getX(i)) > 0.5 ? A.getZ(i) : A.getX(i)) / 3.4, (A.getY(i) + h / 2) / 3.4);
    A.setX(i, A.getX(i) + Math.sign(A.getX(i)) * k); A.setZ(i, A.getZ(i) + Math.sign(A.getZ(i)) * k);
  }
  g.computeVertexNormals(); put(g, [x, GROUND + h / 2, z]);
  list.push(paintBy(g, (px, py) => (py < GROUND + 4 ? '#8a9a7c' : py > top - 0.2 ? '#d8d0c0' : '#e4d8c8')));
};

// ───── 3 水路の町
function canal(group, r, anim) {
  const paint = [], walls = [], roofs = [], windows = [], trunk = [], leaves = [], gold = [], stones = [], moss = [];
  // 町家の列
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const x = 34 + i * 3.4 + (j & 1) * 1.2, z = -3 + j * 4.6 + (i & 1);
    if (x > 37 && x < 46.5 && z > 1.5 && z < 15) continue;
    const y = 13.2 + r() * 0.9; rampart(stones, x, z, 2.7, 2.4, y, 1.5);
    for (let k = 0; k < 3; k++) moss.push({ p: [x + 1.5 + r() * 0.4, y - 3 - r() * 8, z + (r() - 0.5) * 2.4], s: 0.45 + r() * 0.5, c: ['#4f8a4a', '#6cae4a', '#ff8a3a', '#e8482a'][Math.floor(r() * 4)] });
    house(walls, roofs, windows, x, y, z, 2.1, 1.6, 1.3 + r() * 0.5, (r() - 0.5) * 0.2, ['#f4ecdc', '#e8d8bc', '#c9a87c'][Math.floor(r() * 3)]);
  }
  // 路の下の堀と石垣
  rampart(stones, 41.5, 8.5, 9.8, 13.8, 15.1, 1.8);
  part(paint, block(10, 0.3, 14), '#7d766c', [41.5, 15.2, 8.5]);
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 13.4, 1, 1).rotateX(-Math.PI / 2), mat('pond', () => phys({ map: PIC.water(), color: '#9ff0e8', roughness: 0.1, clearcoat: 1 }))); pond.position.set(41.5, 15.42, 8.5); pond.receiveShadow = true; group.add(pond);
  for (const [dx, dz, w, d] of [[-4.9, 0, 0.4, 14.2], [4.9, 0, 0.4, 14.2], [0, -6.9, 10.2, 0.4], [0, 6.9, 10.2, 0.4]]) part(paint, block(w, 0.55, d), '#b7ac9c', [41.5 + dx, 15.55, 8.5 + dz]);
  for (const [x, z] of [[40.5, 4.4], [41.2, 9], [42.5, 12], [39.8, 4.5]]) part(paint, pole(0.14, 0.18, 4.6, 8), '#8a8074', [x, 17.5, z]);
  // 太鼓橋
  for (let i = 0; i <= 12; i++) { const u = i / 12, z = 2.5 + u * 5, y = 15.7 + Math.sin(u * Math.PI) * 1.2, a = -Math.atan(Math.cos(u * Math.PI) * 0.75); part(paint, block(1.1, 0.14, 0.48), '#c9402a', [37.6, y, z], [a, 0, 0]); for (const s of [-1, 1]) { part(paint, block(0.09, 0.5, 0.09), '#d4361f', [37.6 + s * 0.52, y + 0.3, z]); part(gold, ball(0.09, 8, 6), '#f2c558', [37.6 + s * 0.52, y + 0.6, z]); } }
  // 柳と桜
  for (const [x, z] of [[36.6, 9], [37, 13.5], [46.2, 3], [45.6, 8]]) {
    part(trunk, pole(0.12, 0.2, 2.6, 6), '#5a3a2a', [x, 16.6, z]);
    for (let k = 0; k < 26; k++) { const a = r() * TAU, d = 0.3 + r() * 0.9; part(leaves, block(0.05, 1.2 + r(), 0.05), ['#8cc850', '#b4de68', '#6cae4a'][k % 3], [x + Math.cos(a) * d, 17.4 - r() * 0.3, z + Math.sin(a) * d]); part(leaves, block(0.3, 0.05, 0.09), '#8cc850', [x + Math.cos(a) * d * 0.7, 18.1 + r() * 0.3, z + Math.sin(a) * d * 0.7]); }
  }
  // ししおどしの受け石と支柱
  for (const s of [-1, 1]) part(paint, pole(0.09, 0.11, 2.6, 8), '#8aa04c', [46.5, 18.3, 13 + s * 1.08]);
  part(paint, ball(0.9, 9, 7), '#77766c', [46.5, 15.8, 13], null, [1.5, 0.8, 1.2]);
  // かけい（水の落ち口）
  part(paint, pole(0.13, 0.13, 1.5, 10), '#9cb456', [44.4, 20.5, 11.5], [0.9, 0, -0.9]); part(paint, pole(0.07, 0.07, 2.4, 8), '#8aa04c', [43.8, 19.6, 11]);
  group.add(joined(paint, M.gloss()), joined(walls, M.paint()), joined(roofs, M.kawara()), joined(trunk, M.paint()), joined(leaves, M.paint()), many(new THREE.SphereGeometry(1, 8, 6), M.gold(), [{ p: [0, -99, 0], s: 0.01 }]), new THREE.Mesh(mergeGeometries(windows), lit('window', '#ffc35a', 1.1)));
  group.add(joined(gold, M.gold()), many(bush(), foliage(), moss), joined(stones, mat('ishi', () => phys({ map: ishigaki(), bumpMap: ishigaki(), bumpScale: 6, roughness: 0.85, vertexColors: true }))));
  const jet = fx(new THREE.Mesh(pole(0.06, 0.1, 0.75, 8), mat('jet', () => phys({ color: '#d8fbff', roughness: 0.1, transparent: true, opacity: 0.7, emissive: lin('#7fd8e8'), emissiveIntensity: 0.5 })))); jet.position.set(44.9, 20.05, 12.1); jet.rotation.set(0.6, 0, -0.6); group.add(jet);
  // 泳ぐ鯉
  const koi = []; part(koi, ball(1, 14, 10), '#ffffff', [0, 0, 0], null, [0.42, 0.09, 0.15]); part(koi, new THREE.ConeGeometry(0.16, 0.3, 4), '#ffffff', [-0.5, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.3]); part(koi, ball(1, 8, 6), '#ffffff', [0.05, -0.02, 0], null, [0.1, 0.03, 0.3]);
  const n = 14, fish = new THREE.InstancedMesh(mergeGeometries(koi), mat('koi', () => phys({ vertexColors: true, roughness: 0.3, clearcoat: 1 })), n), c = new THREE.Color(), seeds = [];
  for (let i = 0; i < n; i++) { seeds.push([39 + r() * 5.5, 3.5 + r() * 10, 0.6 + r() * 1.3, 0.3 + r() * 0.5, r() * TAU]); fish.setColorAt(i, c.set(['#ff5a1f', '#ffffff', '#ffb42a', '#e8321e'][i % 4])); }
  fish.frustumCulled = false; group.add(fish);
  anim.push((t) => { for (let i = 0; i < n; i++) { const [x, z, rr, v, ph] = seeds[i], a = t * v + ph; fish.setMatrixAt(i, place([x + Math.cos(a) * rr, 15.52, z + Math.sin(a) * rr], [0, -a - Math.PI / 2 + Math.sin(t * 6 + ph) * 0.15, 0])); } fish.instanceMatrix.needsUpdate = true; });
}

// ───── 4 千本鳥居
function torii(group, r, anim, world) {
  const s = P().torii, paint = [], slope = [], trunk = [], leaves = [], gates = [], lamps = [];
  for (let i = 0; i < 12; i++) {
    const u = 0.04 + i * 0.085, a = s.at(u, 0.5), b = s.at(Math.min(1, u + 0.02), 0.5), L = s.at(u, 0), R = s.at(u, 1);
    gates.push({ x: a[0], y: a[1], z: a[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), w: Math.hypot(L[0] - R[0], L[2] - R[2]) / 2 + 0.22 });
  }
  // 柱は細く、笠木は玉の近くで透ける
  const col = [], top = [], cliff = [];
  for (const sx of [-1, 1]) { part(col, pole(0.075, 0.095, 2.05, 10), '#e2431f', [sx, 0.72, 0]); part(col, pole(0.13, 0.14, 0.2, 10), '#23202a', [sx, -0.2, 0]); }
  part(top, block(2.6, 0.12, 0.2), '#e2431f', [0, 1.73, 0]); part(top, block(2.78, 0.08, 0.26), '#23202a', [0, 1.83, 0]); part(top, block(2.28, 0.09, 0.1), '#e2431f', [0, 1.44, 0]); part(top, block(0.13, 0.22, 0.07), '#23202a', [0, 1.58, 0]);
  const cols = new THREE.InstancedMesh(mergeGeometries(col), M.gloss(), gates.length), solid = new THREE.InstancedMesh(mergeGeometries(top), M.gloss(), gates.length);
  const ghost = fx(new THREE.InstancedMesh(solid.geometry, mat('ghost', () => phys({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false })), gates.length));
  gates.forEach((g, i) => cols.setMatrixAt(i, place([g.x, g.y, g.z], [0, g.yaw, 0], [g.w, 1, 1])));
  cols.castShadow = true; for (const o of [cols, solid, ghost]) o.frustumCulled = false;
  group.add(cols, solid, ghost);
  // 灯籠は、玉が近づくと灯る
  for (let i = 0; i < 8; i++) {
    const u = 0.08 + i * 0.125, side = i & 1 ? 1 : 0, p = s.at(u, side), q = s.at(u, 0.5), dx = p[0] - q[0], dz = p[2] - q[2], d = Math.hypot(dx, dz), x = p[0] + dx / d * 0.75, z = p[2] + dz / d * 0.75, y = p[1] - 0.3;
    part(paint, pole(0.1, 0.16, 1.6, 6), '#a7a294', [x, y - 0.45, z]); part(paint, block(0.5, 0.12, 0.5), '#b9b4a6', [x, y + 0.38, z]);
    part(paint, new THREE.ConeGeometry(0.46, 0.34, 6), '#8f8a7e', [x, y + 0.96, z]); part(paint, ball(0.09, 8, 6), '#8f8a7e', [x, y + 1.18, z]);
    for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) part(paint, block(0.07, 0.36, 0.07), '#8f8a7e', [x + ax * 0.17, y + 0.62, z + az * 0.17]);
    lamps.push({ p: [x, y + 0.62, z], on: 0 });
  }
  const fire = many(block(0.3, 0.3, 0.3), mat('fire', () => new THREE.MeshBasicMaterial({ toneMapped: false })), lamps.map((l) => ({ p: l.p, c: '#40322a' }))); fire.castShadow = false; group.add(fire);
  // 苔の斜面と紅葉
  for (let i = 0; i <= 26; i++) {
    const u = i / 26, p = s.at(u, 0.5);
    for (const sx of [-1, 1]) {
      const x = p[0] + sx * (2.6 + r() * 1.2), z = p[2] + (r() - 0.5) * 1.2, y = p[1] - (sx > 0 ? 3.6 : 1.9) - r();
      for (let k = 0; k < 16; k++) { const a = r() * TAU, h = r() * 2 - 1, q = Math.sqrt(1 - h * h); leaves.push({ p: [x + Math.cos(a) * q * 1.6, y - 1.6 + h * 1.4, z + Math.sin(a) * q * 1.3], s: 0.42 + r() * 0.4, r: [r() * 3, r() * 3, 0], c: ['#3f6a2c', '#5c8634', '#2e5230', '#7d8c30', '#c8641e'][Math.floor(r() * 5)] }); }
      part(cliff, pole(1.1, 1.9, y - GROUND, 7), '#ffffff', [x + (r() - 0.5) * 0.6, (y + GROUND) / 2 - 1.8, z], [0, r() * 3, 0]);
      if (i % 2 === 0) clumps(leaves, x + sx * 0.3, y - 0.4, z, sx > 0 ? 0.85 : 1.25, ['#ff6a1f', '#e83a1e', '#ffa62a', '#c8281e', '#ffc83a'], r, trunk);
    }
  }
  // 石段の下の支え
  for (let i = 0; i < 4; i++) part(slope, block(2.5, 16.4 - 0.3 * i - GROUND, 0.99), '#8b8074', [51, (16.4 - 0.3 * i + GROUND) / 2 - 0.1, 29.5 + i]);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) part(paint, block(0.3, 0.45, 0.3), '#c9c2b2', [51 + sx * 1.3, 16.55 - 0.3 * i, 29.5 + i]);
  group.add(joined(paint, M.paint()), joined(slope, M.paint()), joined(cliff, rockSide()), joined(trunk, M.paint()), many(bush(), foliage(), leaves));
  // 舞い落ちる紅葉
  const fall = drift(group, r, 46, [48, 53, 16, 30, 14.5, 21], ['#ff6a1f', '#e83a1e', '#ffb32a'], 0.7, anim);
  const hot = new THREE.Color(3.4, 1.9, 0.6), cold = lin('#4a382c'), tmp = new THREE.Color();
  anim.push((t, w) => {
    const b = w.ball;
    gates.forEach((g, i) => {
      // 玉より手前にある笠木だけ透かす
      const near = Math.abs(b.y - g.y) < 2.5 && (b.x - g.x) ** 2 + (b.z - g.z) ** 2 < 3.2;
      const m = place([g.x, g.y, g.z], [0, g.yaw, 0], [g.w, 1, 1]);
      solid.setMatrixAt(i, near ? ZERO : m); ghost.setMatrixAt(i, near ? m : ZERO);
    });
    solid.instanceMatrix.needsUpdate = ghost.instanceMatrix.needsUpdate = true;
    lamps.forEach((l, i) => {
      const want = (b.x - l.p[0]) ** 2 + (b.z - l.p[2]) ** 2 < 8 && Math.abs(b.y - l.p[1]) < 3 ? 1 : 0;
      if (want) l.lit = true;
      l.on += ((l.lit ? 1 : 0) - l.on) * 0.06;
      fire.setColorAt(i, tmp.copy(cold).lerp(hot, l.on * (0.92 + 0.08 * Math.sin(t * 11 + i))));
    });
    fire.instanceColor.needsUpdate = true;
  });
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
// ひらひら落ちる葉や花びら。box は [x0,x1,z0,z1,y0,y1]
function drift(group, r, n, box, colors, v, anim) {
  const g = new THREE.CircleGeometry(0.09, 5); g.scale(1, 1.5, 1);
  const o = fx(new THREE.InstancedMesh(g, mat('leaf', () => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, emissive: lin('#301008') })), n)), c = new THREE.Color(), seeds = [];
  for (let i = 0; i < n; i++) { seeds.push([mix(box[0], box[1], r()), mix(box[2], box[3], r()), r(), 0.7 + r() * 0.6, r() * TAU]); o.setColorAt(i, c.set(colors[i % colors.length])); }
  o.frustumCulled = false; group.add(o);
  anim.push((t) => {
    for (let i = 0; i < n; i++) { const [x, z, ph, k, a] = seeds[i], q = (ph + t * v * k / (box[5] - box[4])) % 1; o.setMatrixAt(i, place([x + Math.sin(t * k + a) * 0.6, mix(box[5], box[4], q), z + Math.cos(t * k * 0.8 + a) * 0.6], [t * 2 * k + a, a, t * k])); }
    o.instanceMatrix.needsUpdate = true;
  });
  return o;
}

// ───── 5 五重塔
function pagoda(group, r, anim) {
  const { x: X, z: Z, tiers } = P().pagoda, paint = [], roofs = [], gold = [], lamps = [], bells = [];
  const glow = ['#ffd27a', '#ff9a5a', '#ff7a8a', '#c890ff', '#8ab0ff'];
  for (const { i, y, a, b } of tiers) {
    const core = a - 0.12, floor = y - 2;
    // 塔の身。朱の柱と白い壁
    part(paint, block(core * 2, 1.7, core * 2), '#f6efe0', [X, floor + 0.85, Z]);
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { part(paint, block(0.13, 1.75, 0.13), '#d4361f', [X + k * core * 0.95, floor + 0.87, Z + s * core]); part(paint, block(0.13, 1.75, 0.13), '#d4361f', [X + s * core, floor + 0.87, Z + k * core * 0.95]); }
    for (const h of [0.14, 1.36]) part(paint, block(core * 2 + 0.16, 0.14, core * 2 + 0.16), '#c8321c', [X, floor + h, Z]);
    for (const s of [-1, 1]) {
      lamps.push(tint(put(new THREE.PlaneGeometry(core * 0.55, 0.72), [X + s * core * 0.47, floor + 0.72, Z + core + 0.02]), glow[i]));
      lamps.push(tint(put(new THREE.PlaneGeometry(core * 0.55, 0.72), [X + core + 0.02, floor + 0.72, Z + s * core * 0.47], [0, Math.PI / 2, 0]), glow[i]));
      for (let k = -2; k <= 2; k++) { part(paint, block(0.035, 0.76, 0.035), '#3a2016', [X + s * core * 0.47 + k * core * 0.12, floor + 0.72, Z + core + 0.04]); part(paint, block(0.035, 0.76, 0.035), '#3a2016', [X + core + 0.04, floor + 0.72, Z + s * core * 0.47 + k * core * 0.12]); }
    }
    // 奥の側の屋根は、道の足場と同じ高さから外へ下る
    const o = b + 0.25;
    for (const [dx, dz, ry] of [[0, -1, 0], [-1, 0, Math.PI / 2]]) {
      const g = new THREE.PlaneGeometry(1, 1, 16, 4), A = g.attributes.position;
      for (let k = 0; k < A.count; k++) { const u = A.getX(k) * 2, v = 0.5 - A.getY(k), d = mix(a - 0.15, o + 0.15, v); A.setXYZ(k, u * d, y - 0.04 - v * 0.55 + Math.abs(u) ** 4 * v * 0.55, d * 0.999); }
      g.computeVertexNormals(); put(g, [X, 0, Z], [0, dx ? -Math.PI / 2 : Math.PI, 0]); roofs.push(tint(g, '#d4def8'));
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const near = sx > 0 && sz > 0, d = near ? b + 0.05 : o, px = X + sx * d, pz = Z + sz * d;
      part(gold, ball(0.11, 10, 8), '#f2c558', [px, y - (near ? 0.3 : 0.02), pz]);
      bells.push({ p: [px, y - (near ? 0.45 : 0.2), pz], ph: r() * TAU });
    }
    // 軒の組み物
    for (let k = -a + 0.2; k <= a - 0.1; k += 0.34) { part(paint, block(0.1, 0.1, 0.5), '#e8a02a', [X + k, y - 0.34, Z + core + 0.2]); part(paint, block(0.5, 0.1, 0.1), '#e8a02a', [X + core + 0.2, y - 0.34, Z + k]); }
  }
  // 相輪
  part(gold, pole(0.07, 0.09, 4.2, 10), '#f2c558', [X, 17.6, Z]); part(gold, block(0.8, 0.4, 0.8), '#f2c558', [X, 15.7, Z]);
  for (let k = 0; k < 9; k++) part(gold, new THREE.TorusGeometry(0.42 - k * 0.022, 0.05, 6, 20), '#f2c558', [X, 16.3 + k * 0.27, Z], [Math.PI / 2, 0, 0]);
  part(gold, new THREE.ConeGeometry(0.2, 0.55, 8), '#f2c558', [X, 19.3, Z]); part(gold, ball(0.15), '#f2c558', [X, 19.7, Z]);
  // 台座と、まわりの紅葉と町
  part(paint, block(8, 5.8, 8), '#8b8074', [X - 1, 0.6, Z - 1]); part(paint, block(9, 0.4, 9), '#b7ac9c', [X - 1, 3.6, Z - 1]); part(paint, block(3.6, 3.6, 3.6), '#f6efe0', [X, 5.4, Z]);
  const walls = [], windows = [], trunk = [], leaves = [];
  for (const [x, z] of [[40, 26], [43, 29.5], [38.5, 33], [41, 38], [37, 42], [42, 46], [46, 49], [55, 26], [58, 30], [59.5, 34.5], [44, 24], [52, 49], [39, 50]]) house(walls, roofs, windows, x, GROUND + r() * 1.4, z, 2.6, 1.9, 1.6 + r(), (r() - 0.5) * 0.6, '#f0e4cc');
  for (const [x, z, y] of [[43, 33, 4], [44, 29, 5.5], [42.5, 42, 2.5], [56.5, 28, 5], [58, 33, 3], [45, 47, 1], [55, 49, 0], [41, 23, 8], [58.5, 23, 7]]) { part(paint, pole(1.3, 2.2, y - GROUND, 7), '#5a5230', [x, (y + GROUND) / 2, z]); clumps(leaves, x, y - 0.3, z, 1.5, ['#ff6a1f', '#e83a1e', '#ffa62a', '#c8281e'], r, trunk); }
  group.add(joined(paint, M.gloss()), joined(roofs, M.kawara()), joined(gold, M.gold()), joined(walls, M.paint()), joined(trunk, M.paint()), many(bush(), foliage(), leaves),
    new THREE.Mesh(mergeGeometries(windows), lit('window', '#ffc35a', 1.1)), new THREE.Mesh(mergeGeometries(lamps), mat('tierlamp', () => new THREE.MeshBasicMaterial({ vertexColors: true }))));
  // 風鐸。玉が通るとゆれる
  const bell = []; part(bell, pole(0.09, 0.13, 0.22, 8), '#d8a840', [0, -0.11, 0]); part(bell, block(0.02, 0.2, 0.02), '#8a6a20', [0, -0.3, 0]); part(bell, block(0.12, 0.16, 0.02), '#e86a3a', [0, -0.46, 0]);
  const chimes = new THREE.InstancedMesh(mergeGeometries(bell), mat('chime', () => phys({ vertexColors: true, metalness: 0.6, roughness: 0.3 })), bells.length); chimes.frustumCulled = false; group.add(chimes);
  anim.push((t, w) => {
    bells.forEach((q, i) => { const near = clamp(1 - Math.hypot(w.ball.x - q.p[0], (w.ball.y - q.p[1]) * 1.5, w.ball.z - q.p[2]) / 3); chimes.setMatrixAt(i, place(q.p, [Math.sin(t * 2.1 + q.ph) * 0.08 + Math.sin(t * 13) * near * 0.5, 0, Math.cos(t * 1.7 + q.ph) * 0.08])); });
    chimes.instanceMatrix.needsUpdate = true;
  });
  // 塔をめぐる鳥
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.08, 0.5, 0.06, -0.06, 0, 0, -0.1, 0, 0, 0.08, 0, 0, -0.1, -0.5, 0.06, -0.06], 3)); wing.computeVertexNormals();
  const n = 9, birds = fx(new THREE.InstancedMesh(wing, mat('bird', () => new THREE.MeshBasicMaterial({ color: '#2a1e2e', side: THREE.DoubleSide })), n)); birds.frustumCulled = false; group.add(birds);
  anim.push((t) => { for (let i = 0; i < n; i++) { const a = t * 0.32 + i * 0.22, rr = 6.5 + (i % 3) * 0.5; birds.setMatrixAt(i, place([X - 1 + Math.cos(a) * rr, 13 + (i % 4) * 0.45 + Math.sin(t + i) * 0.2, Z - 1 + Math.sin(a) * rr], [0, -a, 0], [1, 1 + Math.sin(t * 8 + i) * 4, 1])); } birds.instanceMatrix.needsUpdate = true; });
}

// 塔のうしろの景色。重なる山、竹の群れ、山へ上る鳥居、間にたなびく霞
function hills(group, r, anim) {
  const prof = [[1, 0], [0.84, 0.22], [0.62, 0.5], [0.42, 0.73], [0.23, 0.9], [0.08, 0.99], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b));
  const list = [], trees = [], R = [[36, 30, 4.5, 6.5, 0], [33, 38, 5, 8, 0], [38, 22, 4, 5.5, 0], [28, 33, 7, 11, 1], [30, 22, 6, 9, 1], [27, 46, 7, 10, 1], [36, 52, 5, 6, 0], [18, 40, 9, 13.5, 2], [20, 26, 8, 11, 2], [15, 54, 9, 12, 2], [58, 14, 6, 9, 1], [66, 20, 7, 11, 2], [50, 8, 6, 8, 2], [33, -8, 8, 13, 1], [44, -18, 10, 17, 2], [24, -14, 9, 14, 2], [50, -4, 6, 9, 0]];
  for (const [x, z, w, h, far] of R) {
    list.push({ p: [x, GROUND - 1.4, z], s: [w, h, w], c: ['#2f6a58', '#46708a', '#7a7aa8'][far] });
    for (let i = 0; i < (far === 2 ? 30 : 42); i++) { const a = r() * TAU, d = 0.25 + r() * 0.7, y = h * (d > 0.6 ? (1 - d) * 1.1 : 1 - d * 1.15); trees.push({ p: [x + Math.cos(a) * d * w, GROUND - 1.4 + y + 0.3, z + Math.sin(a) * d * w], s: [0.5, 0.8 + r() * 0.5, 0.5], c: far ? '#3a5a78' : ['#1f5a44', '#2a6e4e', '#e8582a', '#f29a2a'][Math.floor(r() * 4)] }); }
  }
  group.add(many(new THREE.LatheGeometry(prof, 20), mat('hill', () => { const map = PIC.leaves().clone(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(7, 3); return phys({ map, roughness: 0.95 }); }), list), many(new THREE.ConeGeometry(0.8, 1.6, 7), mat('hilltree', () => phys({ roughness: 0.9 })), trees));
  const stems = [], blades = [];
  for (const [x, z, n] of [[41, 27, 34], [39, 35.5, 40], [40, 45, 30], [44, 20, 24]]) for (let i = 0; i < n; i++) {
    const px = x + (r() - 0.5) * 3.6, pz = z + (r() - 0.5) * 3.6, h = 3.6 + r() * 2.6, lean = (r() - 0.5) * 0.16;
    stems.push({ p: [px, GROUND - 0.6 + h / 2, pz], r: [lean, 0, lean], s: [1, h, 1], c: ['#a8d05a', '#8abc4a', '#c4dc78'][i % 3] });
    for (let k = 0; k < 9; k++) blades.push({ p: [px + (r() - 0.5) * 1.1, GROUND - 0.6 + h - r() * 1.6, pz + (r() - 0.5) * 1.1], r: [r() * 0.5, r() * TAU, -0.3 - r() * 0.7], s: [0.42, 0.035, 0.09], c: ['#b4de68', '#8cc850', '#6cae4a'][k % 3] });
  }
  group.add(many(pole(0.07, 0.09, 1, 6), mat('take', () => phys({ roughness: 0.45 })), stems), many(once('sasablade', () => new THREE.OctahedronGeometry(1)), mat('sasa', () => phys({ roughness: 0.7, emissive: lin('#203808'), emissiveIntensity: 0.3 })), blades));
  // 手前の山に大きな鳥居を二基。列にすると遠目に梯子に見える
  const red = [], steps = [];
  for (const [x, z, y, k] of [[37.6, 39.4, 1.2, 1.8], [33.6, 33.2, 5.6, 1.3]]) {
    part(steps, pole(1.5 * k, 1.9 * k, y - GROUND, 9), '#6a7a5a', [x, (y + GROUND) / 2, z]);
    for (const s of [-1, 1]) part(red, pole(0.11 * k, 0.13 * k, 2.1 * k, 8), '#e8421e', [x, y + 1.05 * k, z + s * 0.8 * k]);
    part(red, block(0.14 * k, 0.14 * k, 2 * k), '#e8421e', [x, y + 1.6 * k, z]); part(red, block(0.24 * k, 0.16 * k, 2.4 * k), '#e8421e', [x, y + 2.08 * k, z]); part(red, block(0.32 * k, 0.11 * k, 2.66 * k), '#2a1c24', [x, y + 2.22 * k, z]);
  }
  group.add(joined(red, M.gloss()), joined(steps, rockSide()));
  const mist = [];
  for (const [x, z, y, s] of [[34, 34, 1.6, 6], [39, 41, 0.2, 4], [26, 28, 4, 7], [31, 46, 2.6, 6], [42, 22, 1, 5], [24, 41, 7, 7], [56, 18, 3, 6], [37, 26, 3.4, 4]]) mist.push({ p: [x, y, z], s, c: ['#ffd8a0', '#fff0e0', '#ffc8b8'][mist.length % 3] });
  const o = clouds(mist, 0.7); group.add(o);
  anim.push((t) => { o.position.x = Math.sin(t * 0.09) * 0.8; o.position.z = -o.position.x; });
}

// ───── 6 舞台と桜
function sakura(group, r, anim) {
  const wood = [], trunk = [], leaves = [], S = P().sakura;
  // 舞台を支える格子の柱
  for (let x = 46.3; x <= 52; x += 1.4) for (let z = 39.3; z <= 45; z += 1.4) part(wood, block(0.22, 8.6, 0.22), '#a86a3c', [x, 1.4, z]);
  for (let y = -1.5; y < 5.4; y += 1.7) { for (let x = 46.3; x <= 52; x += 1.4) part(wood, block(0.12, 0.14, 5.9), '#8a522c', [x, y, 42.1]); for (let z = 39.3; z <= 45; z += 1.4) part(wood, block(5.9, 0.14, 0.12), '#8a522c', [49.1, y + 0.3, z]); }
  part(wood, block(6.1, 0.16, 6.1), '#c08a52', [49, 5.62, 42]);
  // 花の床の枠
  for (const dz of [-0.14, S.d + 0.14]) part(wood, block(S.w, 0.28, 0.22), '#b0683a', [S.x + S.w / 2, S.y - 0.2, S.z + dz]);
  for (let x = S.x + 0.3; x < S.x + S.w; x += 2.4) for (const dz of [-0.14, S.d + 0.14]) part(wood, block(0.2, S.y - GROUND, 0.2), '#8a522c', [x, (S.y + GROUND) / 2 - 0.3, S.z + dz]);
  const PINK = ['#ffffff', '#ffe8f0', '#fff8fa', '#ffd0e0'];
  for (const [x, z, y, s] of [[55, 37, 1.2, 1.5], [59, 35.5, 2.2, 1.9], [63.5, 35, 2.6, 2.1], [68, 35.5, 2.2, 1.8], [56.5, 47.5, -2.2, 1.6], [62, 48.5, -2.6, 1.7], [68, 48, -2.4, 1.5], [54, 33, 3, 1.4], [72, 36, 1, 1.4], [57, 31, 2, 1.8], [65, 31, 2, 2], [73, 49, -2, 1.3], [46, 49, -1.5, 1.6]]) {
    part(trunk, pole(0.2, 0.34, y - GROUND + 1.2, 7), '#5a3428', [x, (y + GROUND) / 2 + 0.6, z]);
    for (let k = 0; k < 3; k++) clumps(leaves, x + (r() - 0.5) * s * 1.5, y - 0.4 + r() * 0.7, z + (r() - 0.5) * s * 1.2, s * 0.8, PINK, r);
  }
  group.add(joined(wood, M.gloss()), joined(trunk, M.paint()), many(bush(), mat('blossom', () => phys({ map: PIC.petal(), bumpMap: PIC.petal(), bumpScale: 4, roughness: 0.75, emissive: lin('#8a2a4a'), emissiveIntensity: 0.14 })), leaves));
  drift(group, r, 130, [52, 72, 36, 48, 0, 10], ['#ffc4d8', '#ff9fc0', '#ffe4ee'], 0.85, anim);
}

// ───── 7 縁日
function festival(group, r, anim) {
  const paint = [], pave = [], signs = [], glowG = [], wood = [];
  // 参道の石畳と、盤の下の台
  const road = put(new THREE.PlaneGeometry(27, 17, 27, 17).rotateX(-Math.PI / 2), [82.5, -0.55, 41]), uv = road.attributes.uv, A = road.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, A.getX(i) / 4, A.getZ(i) / 4);
  pave.push(paintBy(road, (x, y, z) => (Math.abs(z - 41) < 4 ? '#e6bca0' : '#b29aac')));
  part(paint, block(10, 2.55, 3.9), '#7a3428', [75, 0.9, 42]);
  for (let x = 80.5; x < 90; x += 1.8) for (const z of [40.2, 43.8]) part(wood, block(0.24, 2.45 - 0.105 * (x - 80) + 0.4, 0.24), '#8a522c', [x, (2.45 - 0.105 * (x - 80) - 0.8) / 2, z]);
  for (const z of [39.85, 44.15]) { part(wood, block(10.1, 0.34, 0.22), '#c0602c', [85, 1.75, z], [0, 0, -Math.atan(0.105)]); for (let x = 80.5; x < 90; x += 0.9) glowG.push(tint(put(ball(0.085, 8, 6), [x, 3.1 - 0.105 * (x - 80), z + (z < 42 ? -0.12 : 0.12)]), ['#ffdf6a', '#ff6a5a', '#7ad8ff'][Math.round(x / 0.9) % 3])); }
  // 屋台
  [[72.5, 36.6], [77, 35.8], [81.8, 36.6], [86.6, 35.8]].forEach(([x, z], i) => {
    const c = ['#d4361f', '#1f56a8', '#8a2a5a', '#1f7a48'][i];
    part(paint, block(3, 1.3, 1.1), '#b0683a', [x, 0.1, z]); part(paint, block(3.2, 0.12, 1.3), '#e8c088', [x, 0.8, z]);
    for (const sx of [-1.45, 1.45]) for (const sz of [-0.55, 0.55]) part(paint, block(0.1, 3, 0.1), '#8a522c', [x + sx, 1, z + sz]);
    for (let k = 0; k < 8; k++) part(paint, block(0.425, 0.07, 1.85), k & 1 ? '#fff4dc' : c, [x - 1.49 + k * 0.425, 2.66, z + 0.1], [0.3, 0, 0]);
    const s = new THREE.PlaneGeometry(2.6, 0.62), u = s.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, u.getY(k) * 0.25 + 0.75 - i * 0.25);
    signs.push(put(s, [x, 2.2, z + 1.06]));
    for (let k = 0; k < 9; k++) part(paint, ball(0.15, 8, 6), ['#ff5a3a', '#ffd23d', '#ff9fc0', '#7ad86a'][(k + i) % 4], [x - 1.2 + k * 0.3, 1.02, z + 0.25]);
  });
  // 太鼓の胴と台
  const D = P().drum, body = new THREE.LatheGeometry([[0, -1.5], [1.95, -1.5], [2.45, -0.75], [2.55, 0], [2.45, 0.75], [2.22, 1.32]].map(([a, b]) => new THREE.Vector2(a * D.r / 2.2, b)), 48);
  paint.push(tint(put(body, [D.x, D.y - 1.33, D.z]), '#a8281c'));
  for (const [y, rr] of [[-0.08, 2.3], [-1.33, 2.57]]) part(paint, new THREE.TorusGeometry(rr * D.r / 2.2, 0.07, 8, 56), '#2a1c14', [D.x, D.y + y, D.z], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; part(paint, ball(0.075, 8, 6), '#e8b848', [D.x + Math.cos(a) * 2.32, D.y - 0.16, D.z + Math.sin(a) * 2.32]); }
  // ひとびと。浴衣の色がゆれる
  const body1 = [], n = 46, folk = [];
  part(body1, pole(0.13, 0.25, 0.75, 10), '#ffffff', [0, 0.38, 0]); part(body1, ball(0.16, 10, 8), '#ffe0c4', [0, 0.92, 0]); part(body1, ball(0.175, 10, 8), '#2a1c24', [0, 0.98, -0.03]); part(body1, block(0.34, 0.12, 0.34), '#f2c558', [0, 0.5, 0]);
  for (let i = 0; i < n; i++) { const back = i < 30; folk.push([70.5 + r() * 24, back ? 37.6 + r() * 1.4 : 46.2 + r() * 2.6, r() * TAU, 0.85 + r() * 0.3]); }
  const people = new THREE.InstancedMesh(mergeGeometries(body1), mat('folk', () => phys({ vertexColors: true, roughness: 0.7, emissive: lin('#6a3418'), emissiveIntensity: 0.55 })), n), col = new THREE.Color();
  folk.forEach((q, i) => people.setColorAt(i, col.set(['#8fb0ff', '#ff8a8a', '#ffd27a', '#9fe0b0', '#d0a0ff', '#ffffff'][i % 6]))); people.frustumCulled = false; people.castShadow = true; group.add(people);
  anim.push((t) => { for (let i = 0; i < n; i++) { const [x, z, ph, s] = folk[i]; people.setMatrixAt(i, place([x + Math.sin(t * 0.4 + ph) * 0.35, -0.55 + Math.abs(Math.sin(t * 3 + ph)) * 0.07, z], [0, ph + Math.sin(t * 0.5 + ph), Math.sin(t * 3 + ph) * 0.07], s)); } people.instanceMatrix.needsUpdate = true; });
  // 提灯の列。奥は高く、手前は低く
  const lan = [], cord = [];
  for (const [z, y, x0, x1] of [[37.9, 4.5, 70, 92], [34.6, 5.4, 69, 94], [47.4, 1.5, 69, 93]]) {
    for (let x = x0; x <= x1; x += 1.25) lan.push({ p: [x, y - Math.sin((x - x0) / 5 * Math.PI) ** 2 * 0.35, z], s: [1, 1.25, 1] });
    for (let x = x0; x < x1; x += 5) { cord.push(tint(tube([[x, y + 0.35, z], [x + 2.5, y, z], [x + 5, y + 0.35, z]], 0.025, 10, 4), '#3a2418')); part(cord, pole(0.07, 0.07, y + 1.1, 6), '#8a522c', [x, (y - 0.5) / 2, z]); }
  }
  const lanterns = many(ball(0.26, 14, 10), mat('chochin', () => phys({ map: PIC.chochin(), emissiveMap: PIC.chochin(), emissive: lin('#ff9a4a'), emissiveIntensity: 1.25, roughness: 0.6 })), lan); lanterns.castShadow = false; group.add(lanterns);
  // 提灯のまわりの光の輪と、石畳・屋台の屋根・盤の縁に落ちる明かり
  const pools = [];
  for (const q of lan) if (q.p[0] % 2.5 < 1.25) pools.push({ p: [q.p[0], -0.5, q.p[2] + (q.p[2] < 42 ? 0.6 : -0.6)], s: 4.2, c: '#ff8426', k: 0.42 });
  for (const [x, z] of [[72.5, 36.6], [77, 35.8], [81.8, 36.6], [86.6, 35.8]]) {
    pools.push({ p: [x, -0.48, z + 2], s: 5, c: '#ffb048', k: 0.55 }, { p: [x, 0.88, z + 0.1], s: 3.2, c: '#ffc060', k: 0.5 }, { p: [x, 2.86, z + 0.3], s: 3.4, c: '#ff9a50', k: 0.28 });
  }
  for (let x = 71; x < 95; x += 3.2) pools.push({ p: [x, -0.46, 46], s: 4.5, c: '#ffa040', k: 0.34 });
  group.add(glows(pools, true), glows(lan.map((q) => ({ p: q.p, s: 1.7, c: '#ff7a28', k: 0.42 }))));
  group.add(joined(paint, M.gloss()), joined(wood, M.wood()), joined(cord, M.paint()), joined(pave, mat('road', () => phys({ map: PIC.stone(), bumpMap: PIC.stone(), bumpScale: 2, roughness: 0.6, vertexColors: true, emissiveMap: PIC.stone(), emissive: lin('#8a4a3a'), emissiveIntensity: 0.22 }))),
    new THREE.Mesh(mergeGeometries(signs), mat('signs', () => phys({ map: PIC.signs(), emissiveMap: PIC.signs(), emissive: lin('#ffffff'), emissiveIntensity: 0.55, roughness: 0.6 }))),
    new THREE.Mesh(mergeGeometries(glowG), mat('bulbs', () => new THREE.MeshBasicMaterial({ vertexColors: true }))));
}

// 熊手の筋。石のまわりは輪になる
function raked(group, G, W, D, k) {
  const c = document.createElement('canvas'); c.width = W * k; c.height = D * k;
  const g = c.getContext('2d'), r = rng(88);
  g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, c.width, c.height); speck(g, c.width, r, 5000, ['rgba(80,84,100,.25)', 'rgba(255,255,250,.5)'], 1, 1.6);
  const lines = (draw) => { g.strokeStyle = 'rgba(70,76,100,.55)'; g.lineWidth = 6; draw(0); g.strokeStyle = 'rgba(255,255,248,.8)'; g.lineWidth = 5; draw(6); };
  lines((o) => { for (let x = 8; x < c.width; x += 20) { g.beginPath(); g.moveTo(x + o, 0); g.lineTo(x + o, c.height); g.stroke(); } });
  for (const [x, z, rr] of P().rocks) {
    const px = (x - G.x0) * k, pz = (z - G.z0) * k, R = (rr + 1) * k;
    g.fillStyle = '#b9bcc0'; g.beginPath(); g.arc(px, pz, R, 0, TAU); g.fill();
    lines((o) => { for (let q = rr * k + 10; q < R; q += 17) { g.beginPath(); g.arc(px, pz, q + o, 0, TAU); g.stroke(); } });
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 }));
  o.position.set(G.x0 + W / 2, G.y + 0.006, G.z0 + D / 2); o.receiveShadow = true; group.add(o);
}

// ───── 8 石庭と花火
function garden(group, r, anim, world) {
  const paint = [], moss = [], trunk = [], leaves = [];
  // 縁の石と、土塀、苔、灯籠
  for (const [x, z, w, d] of [[102.25, 47, 0.45, 16.9], [98, 55.25, 8.9, 0.45], [93.75, 50, 0.45, 10.4], [98.2, 38.75, 8.4, 0.45]]) part(paint, block(w, 0.55, d), '#5a5a72', [x, 0.04, z]);
  part(paint, block(11, 3.4, 16.6), '#6a6478', [98, -1.9, 47]);
  for (let z = 45; z <= 55.5; z += 0.34) part(paint, pole(0.07, 0.07, 1.15, 6), '#c8a85a', [93.1, 0.55, z]);
  for (const y of [0.35, 0.95]) part(paint, block(0.07, 0.09, 10.6), '#6a4a2a', [93.2, y, 50.2]);
  for (const [x, z, s] of [[94.8, 53.5, 0.8], [101, 40.2, 0.9], [101.2, 54.2, 0.6], [94.6, 45.8, 0.45]]) part(moss, ball(1, 12, 8), '#4f8a3a', [x, 0.3, z], null, [s, s * 0.34, s * 0.85]);
  for (const [x, z] of [[92.2, 53], [103.4, 42], [103.6, 52.5]]) {
    part(paint, pole(0.14, 0.22, 1.2, 6), '#a7a294', [x, 0.2, z]); part(paint, block(0.62, 0.14, 0.62), '#b9b4a6', [x, 0.86, z]); part(paint, new THREE.ConeGeometry(0.58, 0.42, 6), '#8f8a7e', [x, 1.52, z]);
    const l = new THREE.Mesh(put(block(0.32, 0.32, 0.32), [x, 1.12, z]), lit('toro', '#ffb45a', 2.2)); group.add(l);
    for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) part(paint, block(0.08, 0.36, 0.08), '#8f8a7e', [x + ax * 0.2, 1.12, z + az * 0.2]);
  }
  clumps(leaves, 91.6, -0.6, 50, 1.4, ['#c8281e', '#e85a2a'], r, trunk); clumps(leaves, 104.5, -0.6, 47, 1.3, ['#c8281e', '#8a1e3a'], r, trunk);
  for (let i = 0; i < 26; i++) { const x = 88 + r() * 22, z = 56.5 + r() * 6; pine(paint, x, -1.4, z, 1 + r() * 0.6); }
  group.add(joined(paint, M.paint()), joined(moss, M.paint()), joined(trunk, M.paint()), many(bush(), foliage(), leaves));
  // 砂に残る玉の跡
  const G = P().garden, W = G.x1 - G.x0, D = G.z1 - G.z0, k = 64;
  const c = document.createElement('canvas'); c.width = W * k; c.height = D * k;
  const g = c.getContext('2d'), trail = new THREE.CanvasTexture(c); trail.colorSpace = THREE.SRGBColorSpace; trail.anisotropy = 8;
  const over = fx(new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: trail, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 })));
  over.position.set(G.x0 + W / 2, G.y + 0.012, G.z0 + D / 2); over.receiveShadow = true; group.add(over);
  raked(group, G, W, D, k);
  let last = null;
  const stroke = (a, b, dx, color, width) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(a[0] + dx[0], a[1] + dx[1]); g.lineTo(b[0] + dx[0], b[1] + dx[1]); g.stroke(); };
  anim.push((t, w) => {
    const b = w.ball, on = !b.dead && b.x > G.x0 && b.x < G.x1 && b.z > G.z0 && b.z < G.z1 && Math.abs(b.y - G.y - 0.3) < 0.15;
    if (!on) { last = null; return; }
    const p = [(b.x - G.x0) * k, (b.z - G.z0) * k];
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 4) {
      const d = Math.hypot(p[0] - last[0], p[1] - last[1]), n = [-(p[1] - last[1]) / d, (p[0] - last[0]) / d];
      g.lineCap = 'round';
      stroke(last, p, [0, 0], 'rgba(122,104,78,.55)', 19);
      stroke(last, p, [n[0] * 12, n[1] * 12], 'rgba(255,255,246,.9)', 5);
      stroke(last, p, [-n[0] * 12, -n[1] * 12], 'rgba(96,80,60,.5)', 4);
      last = p; trail.needsUpdate = true;
    } else if (!last) last = p;
    if (w.t < 0.2) { g.clearRect(0, 0, c.width, c.height); trail.needsUpdate = true; }
  });
  fireworks(group, r, anim);
  finale(group, r, anim);
}
function fireworks(group, r, anim) {
  // 画面の右と上の位置。玉を追う画面の中に必ず入るように置く
  const SPOTS = [[-7, 3.6], [6, 4.2], [-1.5, 5], [9, 2.4], [-9.5, 1], [2.5, 3.4]];
  const RIGHT = new THREE.Vector3(1, 0, -1).normalize(), UP = new THREE.Vector3(-1, 2.04, -1).normalize(), at = new THREE.Vector3();
  let eye = null;
  const HUE = [[3.4, 0.7, 0.5], [3, 2, 0.5], [0.6, 2.6, 3.2], [2.8, 0.8, 2.6], [1, 3, 1], [3.2, 3, 2.6]];
  const n = 130, dot = new THREE.OctahedronGeometry(0.075), shells = SPOTS.map((p, i) => {
    const dir = [];
    for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996, v = k % 4 ? 1 : 0.55; dir.push([Math.cos(a) * q * v, y * v, Math.sin(a) * q * v]); }
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }); m.color.setRGB(...HUE[i % HUE.length]);
    const o = fx(new THREE.InstancedMesh(dot, m, n)); o.frustumCulled = false; o.renderOrder = 5; group.add(o); return { p, dir, o, m, ph: i / SPOTS.length };
  });
  anim.push((t, w) => {
    const show = w.ball.x > 89 && grand < 0.05;
    if (!eye || eye.distanceTo(w.ball) > 8) eye = new THREE.Vector3(w.ball.x, w.ball.y, w.ball.z);
    else eye.lerp(at.set(w.ball.x, w.ball.y, w.ball.z), 0.08);
    for (const s of shells) {
      const q = (t / 2.6 + s.ph) % 1, up = q < 0.22, e = up ? 0 : (q - 0.22) / 0.78, R = 2.3 * (1 - Math.pow(Math.max(0, 1 - e), 3));
      s.o.visible = show;
      if (!show) continue;
      s.o.position.copy(eye).addScaledVector(RIGHT, s.p[0]).addScaledVector(UP, s.p[1]);
      for (let k = 0; k < n; k++) {
        const d = s.dir[k];
        if (up) s.o.setMatrixAt(k, place([0, -3.5 * (1 - q / 0.22) - (k % 12) * 0.08, 0], null, k < 12 ? 1 - k * 0.07 : 0));
        else s.o.setMatrixAt(k, place([d[0] * R, d[1] * R - e * e * 1.4, d[2] * R], null, 1.3 - e * 0.8));
      }
      s.m.opacity = up ? 0.9 : Math.max(0, 1 - e * e); s.o.instanceMatrix.needsUpdate = true;
    }
  });
}

// 出発した富士の影。夜空ごと画面の上に掛け、裾は霞に溶かす
const farFuji = () => once('farfuji', () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), r = rng(12);
  const night = g.createLinearGradient(0, 0, 0, 512); night.addColorStop(0, 'rgba(6,8,32,.96)'); night.addColorStop(0.6, 'rgba(30,26,86,.9)'); night.addColorStop(1, 'rgba(60,40,110,0)'); g.fillStyle = night; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(255,246,224,${0.2 + r() * 0.7})`; g.fillRect(r() * 1024, r() * 320, 2, 2); }
  g.save(); g.translate(270, 126); g.scale(0.56, 0.66); g.translate(-512, -126);
  const ridge = () => { g.moveTo(40, 512); g.quadraticCurveTo(330, 390, 450, 130); g.lineTo(478, 142); g.lineTo(505, 126); g.lineTo(540, 144); g.lineTo(574, 130); g.quadraticCurveTo(694, 390, 984, 512); };
  const shape = () => { g.beginPath(); ridge(); g.closePath(); };
  const body = g.createLinearGradient(0, 120, 0, 512); body.addColorStop(0, '#7a6ad8'); body.addColorStop(0.6, '#4c46b0'); body.addColorStop(1, 'rgba(60,52,150,0)'); g.fillStyle = body; shape(); g.fill();
  g.save(); shape(); g.clip();
  // 右の斜面は影。雪は谷すじに沿って裾へ伸びる
  g.fillStyle = 'rgba(20,18,80,.38)'; g.beginPath(); g.moveTo(520, 120); g.lineTo(1024, 512); g.lineTo(600, 512); g.fill();
  const snow = g.createLinearGradient(380, 0, 660, 0); snow.addColorStop(0, '#fff4f0'); snow.addColorStop(0.5, '#f4f2ff'); snow.addColorStop(1, '#a8aef0'); g.fillStyle = snow;
  g.beginPath(); g.moveTo(300, 80); g.lineTo(724, 80); g.lineTo(650, 262);
  for (const [x, y] of [[622, 232], [604, 318], [572, 236], [548, 272], [520, 224], [488, 330], [468, 232], [440, 268], [424, 228], [398, 312], [390, 240], [366, 272]]) g.lineTo(x, y);
  g.closePath(); g.fill(); g.restore();
  const rim = g.createLinearGradient(40, 0, 984, 0); rim.addColorStop(0, 'rgba(255,200,150,0)'); rim.addColorStop(0.3, 'rgba(255,214,170,.9)'); rim.addColorStop(0.7, 'rgba(255,214,170,.9)'); rim.addColorStop(1, 'rgba(255,200,150,0)');
  g.strokeStyle = rim; g.lineWidth = 4; g.beginPath(); ridge(); g.stroke();
  for (let i = 0; i < 30; i++) { const u = i / 29, x = 660 - u * 150 + Math.sin(u * 14) * 22, y = 470 - u * 250; g.fillStyle = '#ffc468'; g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill(); }
  // 裾にすやり霞
  for (const [x0, x1, y, h] of [[60, 300, 392, 14], [130, 390, 412, 18], [600, 800, 372, 12], [690, 960, 394, 18], [330, 610, 456, 16], [520, 720, 476, 14]]) {
    g.fillStyle = 'rgba(255,208,130,.42)'; g.beginPath(); g.ellipse(x0, y, h, h / 2, 0, Math.PI / 2, Math.PI * 1.5); g.ellipse(x1, y, h, h / 2, 0, -Math.PI / 2, Math.PI / 2); g.fill();
  }
  g.restore();
  // 左右と上の端を溶かし、板の角を見せない
  g.globalCompositeOperation = 'destination-out';
  for (const [x0, y0, x1, y1] of [[0, 0, 200, 0], [1024, 0, 824, 0], [0, 0, 0, 90]]) {
    const fade = g.createLinearGradient(x0, y0, x1, y1); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fade; g.fillRect(0, 0, 1024, 512);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
});
// 結び。大輪が画面いっぱいに開き、白砂が花の色に染まる
function finale(group, r, anim) {
  const RIGHT = new THREE.Vector3(1, 0, -1).normalize(), UP = new THREE.Vector3(-1, 2.04, -1).normalize(), FWD = new THREE.Vector3(1, 0.98, 1).normalize();
  // 石庭(床と欄干の高さ)に重なる画素は描かず、夜空が庭の向こうに見えるようにする。
  // 盤は球に合わせて動くので、判定は盤の座標(toBoard)で行う
  const { x0, x1, z0, z1, y: floor } = P().garden, v = (n) => n.toFixed(2);
  const hit = [floor, floor + 0.8].map((y) => `q = c + d * ((${v(y)} - c.y) / d.y); if (q.x > ${v(x0 - 0.3)} && q.x < ${v(x1 + 0.3)} && q.z > ${v(z0 - 0.3)} && q.z < ${v(z1 + 0.3)}) discard;`).join(' ');
  const sky = fx(new THREE.Mesh(new THREE.PlaneGeometry(23, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
    uniforms: { map: { value: farFuji() }, alpha: { value: 0 }, toBoard: { value: new THREE.Matrix4() } },
    vertexShader: 'varying vec2 st;varying vec3 wp;void main(){st=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D map;uniform float alpha;uniform mat4 toBoard;varying vec2 st;varying vec3 wp;void main(){vec3 c=(toBoard*vec4(cameraPosition,1.)).xyz,d=(toBoard*vec4(wp,1.)).xyz-c,q; ${hit} vec4 t=texture2D(map,st);gl_FragColor=vec4(t.rgb,t.a*alpha);}` })));
  sky.quaternion.copy(FACE); sky.renderOrder = 3; group.add(sky);
  // 右と上の位置、半径、色、開く順
  const SPOTS = [[-6, 2.2, 4.4, [2, 1.1, 0.14], 0.42], [6.2, 2.4, 4.6, [2, 0.14, 0.5], 0.58], [-3.1, 4.3, 2.2, [0.14, 1.2, 2], 0.34], [6, -2.4, 3.6, [0.25, 2, 0.6], 0.3], [-5.6, -2.6, 3.8, [1.3, 0.25, 2], 0.72], [3.4, 4.6, 2, [1.9, 1.7, 1.2], 0.9], [0.6, -3.6, 3, [2, 0.6, 0.12], 0.5]];
  const n = 130, tail = 7, dot = new THREE.OctahedronGeometry(0.1), core = new THREE.Color(1.8, 1.4, 0.7);
  const shells = SPOTS.map(([x, y, R, hue, ph]) => {
    const dir = [];
    for (let k = 0; k < n; k++) { const u = 1 - 2 * (k + 0.5) / n, q = Math.sqrt(Math.max(0, 1 - u * u)), a = k * 2.39996, v = k % 3 ? 1 : 0.52; dir.push([Math.cos(a) * q * v, u * v, Math.sin(a) * q * v]); }
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false });
    const o = fx(new THREE.InstancedMesh(dot, m, n * tail)), c = new THREE.Color(...hue); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; group.add(o);
    for (let i = 0; i < n * tail; i++) o.setColorAt(i, Math.floor(i / tail) % 3 ? c : core);
    return { x, y, R, hue, ph, dir, o, m, lum: 0 };
  });
  // 白砂に映る花の色
  const G = P().garden, W = G.x1 - G.x0, D = G.z1 - G.z0;
  const spots = [[0.1, 0.62], [0.9, 0.5], [0.2, 0.35], [0.85, 0.82], [0.15, 0.95], [0.75, 0.25], [0.6, 0.98]];
  const u = { col: { value: spots.map(() => new THREE.Color(0, 0, 0)) }, at: { value: spots.map(([a, b]) => new THREE.Vector2((a - 0.5) * W, (b - 0.5) * D)) } };
  const wash = fx(new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 col[7];uniform vec2 at[7];varying vec2 p;void main(){vec3 c=vec3(0.);float a=0.;for(int i=0;i<7;i++){vec2 d=p-at[i];float k=exp(-dot(d,d)/10.);c+=col[i]*k;a+=max(col[i].r,max(col[i].g,col[i].b))*k;}gl_FragColor=vec4(c/max(a,.001)*.8,min(a*.5,.62));}' })));
  wash.position.set(G.x0 + W / 2, G.y + 0.14, G.z0 + D / 2); wash.renderOrder = 2; group.add(wash);
  let eye = null, from = null;
  anim.push((t, w) => {
    const near = w.done || (w.ball.x > 94 && w.ball.z > 49);
    if (!near) from = null; else if (from === null || t < from) from = t;
    grand = from === null ? 0 : ease(0, 0.7, t - from + 0.15);
    sky.visible = wash.visible = grand > 0;
    if (!grand) { eye = null; for (const s of shells) s.o.visible = false; return; }
    if (!eye) eye = new THREE.Vector3().copy(w.ball); else eye.lerp(w.ball, 0.1);
    sky.position.copy(eye).addScaledVector(UP, 2.7 + (1 - grand) * 0.8).addScaledVector(FWD, 2); sky.material.uniforms.alpha.value = grand; sky.material.uniforms.toBoard.value.copy(group.matrixWorld).invert();
    shells.forEach((s, i) => {
      // 最初の一斉開花のあとは、順に打ち上げ続ける
      const q = (s.ph + (t - from) / 3) % 1, up = q < 0.1, e = up ? 0 : (q - 0.1) / 0.9;
      s.o.visible = true;
      s.o.position.copy(eye).addScaledVector(RIGHT, s.x).addScaledVector(UP, s.y);
      for (let k = 0; k < n; k++) for (let j = 0; j < tail; j++) {
        const at = k * tail + j;
        if (up) { s.o.setMatrixAt(at, place([0, -5 * (1 - q / 0.1) - j * 0.22, 0], null, k < 1 ? 0.7 - j * 0.09 : 0)); continue; }
        const ej = Math.max(0, e - j * 0.025), R = s.R * (1 - Math.pow(1 - ej, 4)), d = s.dir[k];
        s.o.setMatrixAt(at, place([d[0] * R, d[1] * R - ej * ej * 1.6, d[2] * R], null, (1.3 - j * 0.16) * (1 - e * 0.5) * (e > 0.6 && (k + j + Math.floor(t * 14)) % 3 === 0 ? 0.3 : 1)));
      }
      s.lum = up ? 0 : Math.max(0, 1 - e * e) * grand;
      s.m.opacity = up ? 0.9 : Math.max(0, 1 - e * e * e); s.o.instanceMatrix.needsUpdate = true;
      u.col.value[i].setRGB(...s.hue).multiplyScalar(s.lum * 1.1);
    });
  });
}

// 富士の上の薄雲や町の上の雲など、奥をただよう雲
function wisps(group, r, anim) {
  const list = [];
  for (let i = 0; i < 18; i++) { const x = 16 + r() * 36, z = -20 + r() * 10 + (x - 20) * 0.45; list.push({ p: [x, 8 + r() * 4, z], s: 3 + r() * 3, c: ['#ffffff', '#ffe9c4', '#eef2ff'][i % 3] }); }
  const o = clouds(list, 0.55); group.add(o);
  anim.push((t) => { o.position.x = Math.sin(t * 0.07) * 1.4; });
}

export default {
  ground: GROUND,
  dust: [0.05, 0.05, '#fff0e0'],
  floor: {
    main: ['#fff4e6', '#f2e2d0'], snow: ['#ffffff', '#eef0ff'], table: ['#fff2dc', '#f0dcc0'], bed: ['#ffffff', '#f6f1e6'],
    jelly: ['#ffffff', '#ffffff'], fuji: ['#ffffff', '#ffffff'], tier: ['#ffffff', '#ffffff'],
  },
  rail: { color: '#c93a22', roughness: 0.3, clearcoat: 0.8 },
  trim: { color: '#f2c558', roughness: 0.3, metalness: 0.8 },
  skirt: true,
  thick: 0.22,
  mat(name) {
    if (name === 'snow' || name === 'fuji') return M.snow();
    if (name === 'table') return M.wood();
    if (name === 'tier') return M.kawara();
    if (name === 'canal' || name === 'chute') return M.water();
    if (name === 'sakura' || name === 'petal') return M.petal();
    if (name === 'bed') return M.sand();
    return M.stone();
  },
  side(name) {
    if (name === 'fuji') return mat('fujiside', () => phys({ color: '#aab4e0', roughness: 0.7, side: THREE.DoubleSide }));
    if (name === 'tier') return mat('tierside', () => phys({ color: '#d4361f', roughness: 0.4, clearcoat: 0.5, side: THREE.DoubleSide }));
    if (name === 'sakura') return mat('sakuraside', () => phys({ color: '#e87a9c', roughness: 0.7, side: THREE.DoubleSide }));
    return rockSide();
  },
  paint(s, u, v) {
    const edge = Math.abs(v - 0.5) * 2;
    if (s.skin === 'fuji') return edge > 0.78 ? '#5f78d8' : '#ffffff';
    if (s.skin === 'canal') return edge > 0.72 ? '#d8f6ff' : '#ffffff';
    if (s.skin === 'sando') return edge > 0.7 ? '#8a9a6a' : '#fff0e0';
    return '#ffffff';
  },
  sheet(s, kit) {
    if (s.skin === 'tier') {
      const g = new THREE.Group(), o = sheetMesh(s, M.kawara(), this.side('tier'), kit.anim, 0.22);
      g.add(o);
      // 軒先の金の縁
      const pts = [[s.at(1, 0), s.at(1, 1)], [s.at(0, 1), s.at(1, 1)]], i = s.tier;
      const t = P().pagoda.tiers[i], wide = s.at(1, 0)[0] - s.at(0, 0)[0], deep = s.at(0, 1)[2] - s.at(0, 0)[2], p = deep > wide ? pts[0] : pts[1];
      const lip = new THREE.Mesh(tube([p[0], p[1]].map((q) => [q[0], t.y - 0.13, q[2]]), 0.075, 2, 8), M.gold()); g.add(lip);
      return g;
    }
    if (s.skin === 'drum') {
      const D = P().drum, o = new THREE.Mesh(new THREE.CircleGeometry(D.r, 64).rotateX(-Math.PI / 2), mat('drumskin', () => phys({ map: PIC.drum(), roughness: 0.55, emissive: lin('#ffd890'), emissiveIntensity: 0.06 })));
      o.position.set(D.x, D.y + 0.004, D.z); o.receiveShadow = true;
      // 打たれた皮がふるえる
      let seen = beat, at = -9;
      kit.anim.push((t) => { if (beat !== seen) { seen = beat; at = t; } const a = t - at, k = a >= 0 && a < 1 ? Math.sin(a * 34) * Math.exp(-a * 5) * 0.07 : 0; o.position.y = D.y + 0.004 - Math.abs(k); o.scale.set(1 + k * 0.4, 1, 1 + k * 0.4); });
      return o;
    }
    return null;
  },
  mover(m, kit) {
    const g = new THREE.Group();
    if (m.skin === 'train') {
      const paint = [], glass = [];
      part(paint, block(1.9, 0.12, 1.9), '#c89a68', [0, -0.065, 0]); part(paint, block(2.0, 0.22, 2.0), '#3a3f55', [0, -0.24, 0]);
      for (const s of [-1, 1]) {
        part(paint, block(1.96, 0.3, 0.1), '#f8f7f2', [0, 0.15, s * 0.99]); part(paint, block(1.98, 0.09, 0.12), '#1f4fa8', [0, 0.34, s * 0.99]); part(paint, block(1.98, 0.05, 0.13), '#ff7fa4', [0, 0.08, s * 0.99]);
        for (const x of [-0.65, 0, 0.65]) glass.push(put(block(0.32, 0.12, 0.12), [x, 0.2, s * 0.995]));
        for (const x of [-0.6, 0.6]) part(paint, pole(0.2, 0.2, 0.12, 14), '#24242e', [x, -0.36, s * 0.8], [Math.PI / 2, 0, 0]);
      }
      for (const x of [-0.95, 0.95]) for (const z of [-0.99, 0.99]) part(paint, ball(0.09, 10, 8), '#f2c558', [x, 0.46, z]);
      g.add(joined(paint, M.gloss()), new THREE.Mesh(mergeGeometries(glass), lit('carwin', '#9fe0ff', 0.7)));
      kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
      return g;
    }
    if (m.type === 'seesaw') {
      const paint = [];
      part(paint, block(m.len * 2, 0.16, m.hw * 2), '#b8c86a', [0, -0.09, 0]);
      for (const s of [-1, 1]) part(paint, pole(0.14, 0.14, m.len * 2 + 0.1, 12), '#8aa04c', [0, -0.03, s * m.hw], [0, 0, Math.PI / 2]);
      for (let x = -m.len + 0.5; x < m.len; x += 1.1) part(paint, block(0.06, 0.02, m.hw * 2 - 0.2), '#7a8c40', [x, -0.004, 0]);
      part(paint, pole(0.09, 0.09, m.hw * 2 + 0.6, 10), '#6a4a2a', [0, -0.16, 0], [Math.PI / 2, 0, 0]);
      g.add(joined(paint, M.gloss())); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.z = m.a; });
      return g;
    }
    if (m.skin === 'koma') {
      const top = new THREE.LatheGeometry([[0, 0], [0.07, 0.03], [m.r * 1.15, 0.34], [m.r * 1.1, 0.46], [m.r * 0.42, 0.56], [0.08, 0.62], [0.08, 0.86], [0, 0.88]].map(([a, b]) => new THREE.Vector2(a, b)), 32);
      const o = joined([paintBy(top, (x, y, z) => { const a = Math.atan2(z, x), q = Math.hypot(x, z); return y > 0.6 ? '#f2c558' : y > 0.45 ? (Math.sin(a * 6) > 0 ? '#d4361f' : '#fff4dc') : y > 0.36 ? '#1f56a8' : q > 0.2 ? '#f2c558' : '#8a522c'; })], M.gloss());
      g.add(o);
      kit.anim.push((t, w) => { g.position.set(m.px, m.py, m.pz); o.rotation.set(Math.sin(t * 5 + m.px) * 0.06, t * 14, Math.cos(t * 5 + m.px) * 0.06); });
      return g;
    }
    if (m.skin === 'pin') {
      const shaft = shaded(new THREE.Mesh(pole(0.05, 0.06, m.tall, 10), M.steel())), head = shaded(new THREE.Mesh(ball(m.r + 0.045, 14, 10), M.gold()));
      const ring = fx(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(3, 1.8, 0.4) })));
      shaft.position.y = m.tall / 2; head.position.y = m.tall; ring.position.y = 0.05; g.add(shaft, head, ring);
      kit.anim.push((t, w) => {
        const a = w.t - m.hit, on = m.hit && a < 0.45;
        g.position.set(m.px, m.py, m.pz); shaft.rotation.z = on ? Math.sin(a * 50) * (0.45 - a) * 0.3 : 0;
        ring.visible = !!on; if (on) { ring.scale.setScalar(1 + a * 5); ring.material.opacity = 1 - a * 2.2; }
      });
      return g;
    }
    if (m.skin === 'rock') {
      const q = new THREE.IcosahedronGeometry(m.r * 1.12, 1), A = q.attributes.position, k = rng(Math.round(m.px * 7));
      const seen = {};
      for (let i = 0; i < A.count; i++) { const key = [A.getX(i), A.getY(i), A.getZ(i)].map((v) => v.toFixed(2)).join(); const f = (seen[key] ||= 0.82 + k() * 0.34); A.setXYZ(i, A.getX(i) * f, A.getY(i) * f * 0.95, A.getZ(i) * f); }
      q.computeVertexNormals(); put(q, [0, m.tall * 0.34, 0]);
      const o = joined([paintBy(q, (x, y, z, ny) => (ny > 0.55 ? '#5c8a3a' : ny > 0.2 ? '#7a8068' : '#5a5862'))], mat('rock', () => phys({ vertexColors: true, roughness: 0.85, flatShading: true })));
      g.add(o); g.position.set(m.px, m.py, m.pz);
      return g;
    }
    return null;
  },
  float(f, kit) {
    // 舞台から桜の床まで、花びらの流れが玉を運ぶ
    const n = 110, g = new THREE.CircleGeometry(0.1, 5); g.scale(1, 1.5, 1);
    const o = fx(new THREE.InstancedMesh(g, mat('leaf', () => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, emissive: lin('#301008') })), n)), r = rng(61), c = new THREE.Color(), seeds = [], J = P().jump;
    for (let i = 0; i < n; i++) { seeds.push([r(), r(), r(), r() * TAU]); o.setColorAt(i, c.set(['#ffc4d8', '#ff9fc0', '#ffe4ee'][i % 3])); }
    o.frustumCulled = false;
    kit.anim.push((t) => {
      for (let i = 0; i < n; i++) {
        const [u0, v, h, a] = seeds[i], u = (u0 + t * 0.19) % 1;
        o.setMatrixAt(i, place([mix(J.x0, J.x1, u), mix(J.y0, J.y1, u) - 0.6 + h * 1.4 + Math.sin(t * 2 + a) * 0.25, mix(J.z0 + 2, J.z1 - 2, v)], [t * 3 + a, a, t * 2]));
      }
      o.instanceMatrix.needsUpdate = true;
    });
    return o;
  },
  rails(list) {
    // 朱の欄干。下の地覆、上の手すり、束と金の擬宝珠
    const red = [], cap = [], basis = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
    for (const q of list) {
      const axes = [q.u, q.v, q.w].map((a, i) => ({ a: v(a), e: q.e[i] }));
      const up = axes.reduce((m, x) => (Math.abs(x.a.y) > Math.abs(m.a.y) ? x : m)), rest = axes.filter((x) => x !== up), [run, side] = rest[0].e >= rest[1].e ? rest : rest.reverse();
      if (up.a.y < 0) up.a.negate();
      const H = up.e * 2, add = (into, g, along, h) => {
        basis.makeBasis(run.a, up.a, side.a).setPosition(v(q.c).addScaledVector(run.a, along).addScaledVector(up.a, h - up.e));
        if (basis.determinant() < 0) basis.makeBasis(run.a.clone().negate(), up.a, side.a).setPosition(v(q.c).addScaledVector(run.a, along).addScaledVector(up.a, h - up.e));
        into.push(g.applyMatrix4(basis));
      };
      add(red, block(run.e * 2, H * 0.24, side.e * 2), 0, H * 0.12);
      add(red, block(run.e * 2 + 0.04, H * 0.17, side.e * 2.3), 0, H * 0.9);
      const n = Math.max(1, Math.round(run.e * 2 / 0.5));
      for (let i = 0; i <= n; i++) { const a = -run.e + i / n * run.e * 2; add(red, block(0.07, H * 0.8, side.e * 1.5), a, H * 0.5); }
      for (const a of [-run.e, run.e]) add(cap, ball(Math.max(0.055, side.e * 1.1), 8, 6), a, H * 1.05);
    }
    const g = new THREE.Group(); g.add(joined(red, lacquer()), joined(cap, M.gold()));
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 10, 72).rotateX(Math.PI / 2), lit('goal', '#ffd060', 2.4)); ring.position.set(cx, G.h + 0.05, cz);
    const halo = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.6, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(vec3(1.,.7,.25)*pow(max(0.,1.-h),2.)*.6,1.);}' })));
    halo.position.set(cx, G.h + 0.8, cz); g.add(ring, halo);
    kit.anim.push((t) => { ring.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05); });
    return g;
  },
  sky(c, W, H, r) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a2e68'); g.addColorStop(0.45, '#8a6496'); g.addColorStop(1, '#e8a08a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,246,224,${0.3 + r() * 0.6})`; c.beginPath(); c.arc(r() * W, r() * H * 0.4, 0.6 + r() * 1.4, 0, TAU); c.fill(); }
  },
  react(e, api) {
    if (e.type !== 'jelly') return false;
    // 皮の上を転がる間は鳴らさない
    const now = performance.now();
    if (now - (this.struck || 0) < 350) return true;
    this.struck = now; beat++;
    return false;
  },
  build(kit) {
    const { group, anim, world } = kit, r = rng(2025);
    land(group, r); country(group, r);
    fuji(group, r, anim); railway(group, r, anim); canal(group, r, anim); torii(group, r, anim, world);
    hills(group, rng(515), anim); pagoda(group, r, anim); sakura(group, r, anim); festival(group, r, anim); garden(group, r, anim, world); wisps(group, r, anim);
    // 舞台の板張り
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), M.wood()); put(deck.geometry, [49, 5.808, 42]);
    const c = new Float32Array(deck.geometry.attributes.position.count * 3).fill(0.95); deck.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); deck.receiveShadow = true; group.add(deck);
    // 盤面の絵
    const q = new THREE.PlaneGeometry(10, 4, 10, 1).rotateX(-Math.PI / 2), A = q.attributes.position;
    for (let i = 0; i < A.count; i++) A.setXYZ(i, A.getX(i) + 85, 2.45 - 0.105 * (A.getX(i) + 5) + 0.008, A.getZ(i) + 42);
    q.computeVertexNormals();
    const board = new THREE.Mesh(q, mat('boardface', () => phys({ map: PIC.board(), roughness: 0.4, clearcoat: 0.6 }))); board.receiveShadow = true; group.add(board);
  },
  mood: (() => {
    const c = new THREE.Color(); let p = 0;
    return (t, w, { sun, rim, haze, bloom, scene, ball: b, dt }) => {
      let best = 1e9, to = 0;
      for (const [x, z, k] of ROUTE) { const d = (x - b.position.x) ** 2 + (z - b.position.z) ** 2; if (d < best) { best = d; to = k; } }
      p += (to - p) * Math.min(1, Math.max(0.02, (dt || 0.016) * 1.4));
      const i = Math.min(6, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f);
      haze.color.copy(c.copy(SKY.haze[i]).lerp(SKY.haze[i + 1], f)); sun.color.copy(c.copy(SKY.sun[i]).lerp(SKY.sun[i + 1], f)); sun.intensity = at(SKY.pow) * (1 - grand * 0.45);
      if (scene) scene.environmentIntensity = at(SKY.env); if (bloom) bloom.strength = at(SKY.bloom) * (1 - grand * 0.4);
      if (rim) rim.intensity = 1.2 + p * 0.2;
    };
  })(),
};
