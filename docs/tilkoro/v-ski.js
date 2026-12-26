// 雪山のスキー場の見た目。場所ごとに雪の表情を変え、玉のいる場所で一日の時刻が進む。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const flats = new Map();
const flat = (color, rough = 0.75, metal = 0) => {
  const k = color + rough + metal;
  if (!flats.has(k)) flats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return flats.get(k);
};
const glowMat = (color, k = 2.4) => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(color), emissiveIntensity: k });
const sh = (g, m) => shade(new THREE.Mesh(g, m));
const at = (o, x, y, z) => (o.position.set(x, y, z), o);
const B = (w, h, d, m) => sh(new THREE.BoxGeometry(w, h, d), m);
const C = (r0, r1, h, m, n = 10) => sh(new THREE.CylinderGeometry(r0, r1, h, n), m);
const Sp = (r, m, n = 6) => sh(new THREE.SphereGeometry(r, n + 3, n), m);
const tmp = new THREE.Object3D(), col = new THREE.Color();

// 動かない形を材質ごとにまとめる
function fuse(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), done = [];
  const walk = (o) => {
    if (o !== root && (o.userData.keep || o.userData.fx)) return;
    if (o.isMesh && !o.isInstancedMesh) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); }
    for (const c of o.children) walk(c);
  };
  walk(root);
  for (const [mat, list] of by) {
    const geos = list.map((o) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); });
    const m = shade(new THREE.Mesh(mergeGeometries(geos), mat)); m.castShadow = list[0].castShadow;
    done.push(m); for (const o of list) o.userData.gone = true;
  }
  const drop = (o) => { for (const c of [...o.children]) { drop(c); if (c.userData.gone && !c.children.length) o.remove(c); } };
  drop(root); root.add(...done);
  return root;
}

// 灯の丸いにじみ
const dot0 = () => canvasTex(64, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });

// ---- 雪と床の絵 ----
const speckle = (g, s, r, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.75 ? `rgba(255,255,255,${a})` : `rgba(170,190,245,${a * 0.3})`; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 2, 0, 7); g.fill(); } };
const prints = (g, s, r, n) => { for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(140,165,230,.24)'; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 5, 10 + r() * 7, r() * 3, 0, 7); g.fill(); } };
const DRAW = {
  // 圧雪車のしま模様
  stripes: (g, s, r) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#dde0f4'; g.fillRect(0, i * s / 8, s, s / 8); for (let y = 3; y < s / 8; y += 7) { g.fillStyle = 'rgba(140,150,200,.22)'; g.fillRect(0, i * s / 8 + y, s, 2); } }
    speckle(g, s, r, 500, 0.5);
  },
  pack: (g, s, r) => {
    g.fillStyle = '#eef0fc'; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, 0.6);
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(125,135,195,.4)'; g.lineWidth = 3; const x = r() * s, y = r() * s; for (const o of [0, 16]) { g.beginPath(); g.moveTo(x + o, y); g.bezierCurveTo(x + o + 60, y + 60, x + o - 60, y + 130, x + o + 20, y + 200); g.stroke(); } }
  },
  trod: (g, s, r) => { g.fillStyle = '#f4f6ff'; g.fillRect(0, 0, s, s); speckle(g, s, r, 700, 0.9); prints(g, s, r, 36); },
  powder: (g, s, r) => { g.fillStyle = '#f7f8ff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, R = 14 + r() * 40, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(160,170,225,.24)'); q.addColorStop(1, 'rgba(160,170,225,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); } speckle(g, s, r, 700, 0.8); },
  // 斜面。青い吹きだまりの影と、二本ずつのシュプール
  field: (g, s, r) => {
    g.fillStyle = '#f8f9ff'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, R = 40 + r() * 80; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, 'rgba(165,185,245,.2)'); q.addColorStop(1, 'rgba(165,185,245,0)'); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } }
    for (let k = 0; k < 3; k++) { const x = (k + 0.3) * s / 3, a = 18 + r() * 34, ph = r() * 7; for (const o of [0, 13]) { g.strokeStyle = 'rgba(125,150,220,.5)'; g.lineWidth = 3.5; g.beginPath(); for (let y = 0; y <= s; y += 8) g.lineTo(x + o + Math.sin(y / s * Math.PI * 4 + ph) * a, y); g.stroke(); } }
    speckle(g, s, r, 800, 0.95);
  },
  ice: (g, s, r) => { g.fillStyle = '#bfe4fb'; g.fillRect(0, 0, s, s); for (let i = 0; i < 50; i++) { g.strokeStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.lineWidth = 1 + r() * 3; const y = r() * s; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + r() * 16 - 8); g.stroke(); } for (const y of [s * 0.3, s * 0.7]) { g.fillStyle = '#6f93e8'; g.fillRect(0, y - 3, s, 6); } },
  roof: (g, s, r) => { g.fillStyle = '#5a2a2c'; g.fillRect(0, 0, s, s); const n = 8, c = s / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { g.fillStyle = `hsl(${4 + r() * 12},${40 + r() * 15}%,${34 + r() * 18}%)`; g.beginPath(); g.roundRect((i + (j % 2) / 2) * c + 2, j * c, c - 4, c * 0.92, [0, 0, c / 2, c / 2]); g.fill(); } for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(245,248,255,.85)'; g.beginPath(); g.ellipse(r() * s, Math.floor(r() * n) * c + 4, 12 + r() * 30, 5 + r() * 7, 0, 0, 7); g.fill(); } },
  plank: (g, s, r) => { for (let i = 0; i < 6; i++) { g.fillStyle = `hsl(${24 + r() * 8},${45 + r() * 15}%,${38 + r() * 16}%)`; g.fillRect(i * s / 6, 0, s / 6 - 3, s); for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(60,30,10,.25)'; g.fillRect(i * s / 6 + r() * s / 7, r() * s, 2, 30 + r() * 80); } for (const y of [20, s - 30]) { g.fillStyle = '#3a2a22'; g.beginPath(); g.arc(i * s / 6 + s / 13, y, 4, 0, 7); g.fill(); } } },
  cobble: (g, s, r) => { g.fillStyle = '#8a8298'; g.fillRect(0, 0, s, s); const n = 11, c = s / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { g.fillStyle = `hsl(${20 + r() * 25},${10 + r() * 14}%,${58 + r() * 22}%)`; g.beginPath(); g.roundRect((i + (j % 2) / 2) * c + 3 + r() * 4, j * c + 3, c - 7, c - 7, c * 0.34); g.fill(); } for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(245,248,255,${0.3 + r() * 0.6})`; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 26, 4 + r() * 12, r() * 3, 0, 7); g.fill(); } },
};
const texes = {};
const map = (name) => (texes[name] ||= canvasTex(512, (g, s) => DRAW[name](g, s, rng(name.length * 77 + 5))));
const MATS = {
  main: ['pack', 0.7], parlor: ['stripes', 0.6], station: ['pack', 0.55], fair: ['stripes', 0.62], slide: ['roof', 0.55], table: ['plank', 0.6], court: ['cobble', 0.7], sweets: ['trod', 0.7],
  slope: ['stripes', 0.5], jump: ['ice', 0.55], powder: ['powder', 0.85], night: ['pack', 0.45],
};
// 雪に朝夕の色を映す材質。mood で一斉に染める
const TINT = [];

// 下の段にいる間、手前の小屋と屋根は透かす
const FADE = [];

// ---- 人・雪だるま・木 ----
function person(coat, hat, pose = 'ski', k = 1) {
  const g = new THREE.Group(), c = flat(coat), skin = flat('#f1c3a0', 0.6), pant = flat('#2e3352'), wood = flat('#c8503a', 0.4), steel = flat('#c7ccd8', 0.3, 0.8);
  const limb = (a, b, r, m) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), o = C(r, r, v.length(), m, 6); o.position.set(...a).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(tmp.up, v.normalize()); g.add(o); };
  const body = (y, lean) => { const t = sh(new THREE.CapsuleGeometry(0.13, 0.16, 2, 7), c); t.rotation.x = lean; g.add(at(t, 0, y, lean * 0.12)); g.add(at(Sp(0.11, skin), 0, y + 0.27, lean * 0.2)); g.add(at(sh(new THREE.SphereGeometry(0.118, 10, 6, 0, 7, 0, 1.5), flat(hat)), 0, y + 0.3, lean * 0.2)); g.add(at(Sp(0.04, flat('#fbf6ea'), 6), 0, y + 0.43, lean * 0.2)); };
  const skis = () => { for (const x of [-0.1, 0.1]) { g.add(at(B(0.07, 0.025, 0.85, wood), x, 0.015, 0.05)); const tip = B(0.07, 0.025, 0.14, wood); tip.rotation.x = -0.6; g.add(at(tip, x, 0.05, 0.53)); } };
  if (pose === 'ski') {
    skis(); body(0.45, 0.45);
    for (const s of [-1, 1]) { limb([s * 0.08, 0.34, -0.03], [s * 0.1, 0.2, 0.14], 0.045, pant); limb([s * 0.1, 0.2, 0.14], [s * 0.1, 0.03, 0.02], 0.04, pant); limb([s * 0.12, 0.55, 0.06], [s * 0.27, 0.38, 0.12], 0.035, c); limb([s * 0.27, 0.38, 0.12], [s * 0.3, 0.02, -0.22], 0.012, steel); }
  } else if (pose === 'wave') {
    body(0.5, 0);
    for (const s of [-1, 1]) limb([s * 0.07, 0.38, 0], [s * 0.1, 0.02, 0.02], 0.048, pant);
    limb([-0.12, 0.6, 0], [-0.26, 0.4, 0.03], 0.035, c); limb([0.12, 0.6, 0], [0.34, 0.86, 0], 0.035, c); g.add(at(Sp(0.045, flat(hat), 6), 0.35, 0.89, 0));
  } else if (pose === 'fallen') {
    // しりもちをついて笑っている
    body(0.2, -0.45);
    for (const s of [-1, 1]) { limb([s * 0.08, 0.1, 0], [s * 0.22, 0.34, 0.28], 0.048, pant); const ski = B(0.06, 0.6, 0.025, wood); ski.rotation.z = s * 0.5; g.add(at(ski, s * 0.26, 0.45, 0.32)); limb([s * 0.12, 0.3, -0.04], [s * 0.34, 0.52, -0.08], 0.035, c); }
    g.add(at(sh(new THREE.TorusGeometry(0.035, 0.012, 4, 10, Math.PI), flat('#7a2a2a')), 0, 0.43, 0.01));
    g.add(at(Sp(0.14, flat('#f4f6ff', 0.9), 6), 0.05, 0.05, 0.1));
  } else if (pose === 'torch') {
    skis(); body(0.47, 0.25);
    for (const s of [-1, 1]) limb([s * 0.08, 0.36, -0.02], [s * 0.1, 0.03, 0.06], 0.045, pant);
    limb([0.12, 0.57, 0.04], [0.28, 0.72, 0.1], 0.035, c); limb([-0.12, 0.57, 0.04], [-0.24, 0.4, 0.1], 0.035, c);
    limb([0.28, 0.68, 0.1], [0.3, 0.9, 0.12], 0.018, flat('#6b4428'));
  }
  g.scale.setScalar(k);
  return fuse(g);
}
// 色を頂点に移して 1 人を 1 つの形にまとめる(たいまつの列の描画回数を抑える)
function bake(g) {
  const P = [], N = [], K = [];
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh) return;
    const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), c = o.material.color, p = q.attributes.position.array, n = q.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); K.push(c.r, c.g, c.b); }
  });
  const geo = new THREE.BufferGeometry();
  for (const [name, a] of [['position', P], ['normal', N], ['color', K]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); m.castShadow = true;
  return new THREE.Group().add(m);
}
const flame = () => { const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 1), glowMat('#ff9a2e', 3.6)); f.scale.y = 1.6; f.userData.fx = true; return f; };
function snowman(scarf) {
  const g = new THREE.Group(), s = flat('#f6f8ff', 0.9);
  g.add(at(Sp(0.27, s), 0, 0.24, 0), at(Sp(0.19, s), 0, 0.6, 0), at(Sp(0.13, s), 0, 0.85, 0));
  const t = sh(new THREE.TorusGeometry(0.13, 0.04, 6, 14), flat(scarf)); t.rotation.x = Math.PI / 2; g.add(at(t, 0, 0.74, 0));
  const nose = sh(new THREE.ConeGeometry(0.03, 0.16, 6), flat('#ff8a2a')); nose.rotation.x = Math.PI / 2; g.add(at(nose, 0, 0.86, 0.17));
  for (const x of [-0.045, 0.045]) g.add(at(Sp(0.018, flat('#22202a'), 4), x, 0.9, 0.115));
  g.add(at(C(0.09, 0.11, 0.1, flat(scarf), 10), 0, 0.99, 0));
  return fuse(g);
}
// 樹氷。雪がかぶさって、うずくまった怪物のような形
function juhyo(seed, eyes) {
  const r = rng(seed), g = new THREE.Group(), snow = flat('#dfe4fb', 0.85);
  const lump = (x, y, z, rad) => { const o = new THREE.IcosahedronGeometry(rad, 1), p = o.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 17 + seed) * Math.sin(v.y * 15) * Math.sin(v.z * 19 + 2)); p.setXYZ(i, v.x, v.y, v.z); } o.computeVertexNormals(); g.add(at(sh(o, snow), x, y, z)); };
  // 風で傾いた背中。片腕を前に垂らし、こぶの出方は 1 本ずつ変える
  const bend = (r() - 0.5) * 0.9, side = r() < 0.5 ? -1 : 1;
  lump(0, 0.33, 0, 0.5); lump(bend * 0.25, 0.8, 0, 0.37); lump(bend * 0.6, 1.14, 0.08, 0.27); lump(bend * 0.95, 1.36, 0.16, 0.19);
  lump(side * 0.36, 0.86, 0.18, 0.2); lump(side * 0.52, 0.66, 0.28, 0.16); lump(side * 0.58, 0.45, 0.34, 0.12); lump(-side * 0.33, 0.55, 0, 0.24);
  if (r() < 0.45) { const tip = sh(new THREE.ConeGeometry(0.08, 0.3, 6), flat('#3d6a5e')); tip.rotation.z = -bend; g.add(at(tip, bend * 1.1, 1.62, 0.16)); }
  else for (const k of [-1, 1]) { const horn = sh(new THREE.ConeGeometry(0.07, 0.26, 6), snow); horn.rotation.z = -k * 0.8; g.add(at(horn, bend * 0.95 + k * 0.15, 1.5, 0.16)); }
  if (eyes) for (const x of [-0.09, 0.09]) g.add(at(Sp(0.05, flat('#232744', 0.3), 6), bend * 0.6 + x, 1.18, 0.34));
  return fuse(g);
}
function firGeo() {
  const parts = [], paint = (g, c) => { const q = new THREE.Color(c), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [q.r, q.g, q.b]).flat(), 3)); return g.index ? g.toNonIndexed() : g; };
  for (let i = 0; i < 3; i++) {
    const r = 0.55 - i * 0.13, y = 0.45 + i * 0.36;
    parts.push(paint(new THREE.ConeGeometry(r, 0.6, 8, 1, true).translate(0, y, 0), '#2f5a58'));
    parts.push(paint(new THREE.ConeGeometry(r * 0.66, 0.38, 8, 1, true).translate(0, y + 0.135, 0), '#eef1ff'));
  }
  parts.push(paint(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 6).translate(0, 0.1, 0), '#5a3a2c'));
  return mergeGeometries(parts);
}
function house(w, h, d, wall, roof) {
  const g = new THREE.Group();
  g.add(at(B(w, h, d, flat(wall)), 0, h / 2, 0));
  const s = new THREE.Shape([[-w / 2 - 0.14, 0], [w / 2 + 0.14, 0], [0, w * 0.55]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.add(at(sh(new THREE.ExtrudeGeometry(s, { depth: d + 0.24, bevelEnabled: false }), flat(roof, 0.6)), 0, h, -d / 2 - 0.12));
  for (const sx of [-1, 1]) { const snow = B(w * 0.56, 0.08, d + 0.28, flat('#eef1ff', 0.9)); snow.rotation.z = -sx * Math.atan(1.1 * w / (w + 0.28)); g.add(at(snow, sx * w * 0.19, h + w * 0.36, 0)); }
  const lamp = WINDOW;
  for (const x of [-w * 0.25, w * 0.25]) { g.add(at(B(w * 0.2, h * 0.3, 0.04, lamp), x, h * 0.55, d / 2 + 0.01)); g.add(at(B(0.04, h * 0.3, d * 0.22, lamp), w / 2 + 0.01, h * 0.55, x * d / w)); }
  return g;
}
const WINDOW = new THREE.MeshStandardMaterial({ color: '#4a3020', emissive: lin('#ffb24a'), emissiveIntensity: 0.3 });

// ---- 地形 ----
// 道のすぐ下まで雪の山を盛る。kit.lv のマスと面から、道の点を拾う
function samples(lv) {
  const out = [];
  for (const c of lv.cells.values()) { if (c.mat === 'slide' || c.mat === 'table') continue; out.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5, c.mat === 'parlor' || c.mat === 'fair' ? -0.48 : 0]); }
  for (const s of lv.sheets) { if (s.skin === 'jump') continue; for (let j = 0; j <= s.nv; j++) for (let i = 0; i <= s.nu; i++) { const p = s.pts[j * (s.nu + 1) + i]; out.push([p[0], p[1], p[2], s.skin === 'powder' ? 0.55 : 0]); } }
  return out;
}
// 雲に乗らずに空を行くところ。地面はここより下げる
const APRON = [[-3, 11, 9, 19, 6, 'parlor'], [18, 15, 29, 23, 12.8, 'fair']];
const AIR = [[3, -3.5, 3, 10.5, 20, 6, 2.2], [9, 20.5, 13, 20.5, 8, 8, 2], [5, 20.5, -6, 20.5, 13, 8, 2], [-7, 20.5, -15, 20.5, 8, 4, 2], [9, 20.5, 19, 20.5, 10, 11, 2]];
function terrain(P) {
  const bins = new Map();
  for (const p of P) { const k = Math.floor(p[0] / 4) + ',' + Math.floor(p[2] / 4); (bins.get(k) || bins.set(k, []).get(k)).push(p); }
  const coarse = []; for (let i = 0; i < P.length; i += 7) coarse.push(P[i]);
  const hills = (x, z) => -2.5 + Math.sin(x * 0.19 + 1) * Math.cos(z * 0.17) * 1.6 + Math.sin(x * 0.07 - z * 0.09) * 2 + Math.max(0, -(x + z) - 40) * 0.04;
  return (x, z) => {
    let h = hills(x, z);
    for (const p of coarse) { const d = Math.hypot(p[0] - x, p[2] - z); h = Math.max(h, p[1] - 1.2 - Math.max(0, d - 1.5) * 1.15); }
    for (const [x0, z0, x1, z1, y] of APRON) { const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); h = Math.max(h, y - 0.07 - Math.max(0, d - 3.5) * 0.75); }
    const bx = Math.floor(x / 4), bz = Math.floor(z / 4);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of bins.get((bx + i) + ',' + (bz + j)) || []) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < 2) h = Math.min(h, p[1] - 0.55 - p[3] + Math.max(0, d - 1.4)); }
    for (const [x0, z0, x1, z1, y0, y1, w] of AIR) { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t); if (d < w + 2) h = Math.min(h, y0 + (y1 - y0) * t - 1.8 + Math.max(0, d - w) * 2); }
    return h;
  };
}

// ---- 時刻 ----
const PHASE = [
  { sky: ['#22357c', '#8d86c4', '#ffc7a0'], sun: '#ffc290', power: 2.6, env: 0.7, snow: '#f2f2ff', haze: '#8a8cc8', bloom: 0.45, lamp: 1.7, star: 0.5, az: [-30, 17, 20] },
  { sky: ['#4a6bc0', '#e79ab0', '#ffd59a'], sun: '#ffdcb8', power: 2.3, env: 0.66, snow: '#f7f6ff', haze: '#c4bce0', bloom: 0.42, lamp: 0.5, star: 0, az: [-30, 20, 22] },
  { sky: ['#2f79d8', '#7db8ee', '#e8f4ff'], sun: '#fff2d6', power: 2.7, env: 0.55, snow: '#fbfdff', haze: '#b9d4f2', bloom: 0.26, lamp: 0.1, star: 0, az: [-16, 34, 22] },
  { sky: ['#3f74c4', '#a8c4e8', '#ffe2b4'], sun: '#ffdca6', power: 2.6, env: 0.52, snow: '#fbf8ff', haze: '#c8cbe8', bloom: 0.3, lamp: 0.3, star: 0, az: [-24, 28, 20] },
  { sky: ['#3b3a86', '#e0688a', '#ffb45a'], sun: '#ffbe86', power: 2.1, env: 0.8, snow: '#eeeaff', haze: '#c5749c', bloom: 0.45, lamp: 1.2, star: 0, az: [-34, 17, 14] },
  { sky: ['#1c2566', '#6b4a8c', '#e98a6a'], sun: '#c99ad0', power: 1.5, env: 0.4, snow: '#c9bfe8', haze: '#4d3d78', bloom: 0.55, lamp: 2.2, star: 0.5, az: [-30, 18, 20] },
  { sky: ['#050a24', '#121c4a', '#2b3566'], sun: '#8fa4ee', power: 0.75, env: 0.22, snow: '#8f9cd8', haze: '#10183e', bloom: 0.75, lamp: 2.8, star: 1, az: [-18, 34, 20] },
];
// 玉のいる場所から時刻を決める
function phaseOf(b) {
  if (b.z > 30.5 && b.y < 6) return 6;
  if (b.z > 24.5 && b.y < 8) return 5;
  if (b.z > 15.5 && b.x < 6 && b.y > 3) return 4;
  if (b.z > 14 && b.x >= 6) return 3;
  if (b.x > 7 || (b.z < -3 && b.y > 18)) return 2;
  return b.y > 9 ? 1 : 0;
}
const now = { sky: PHASE[0].sky.map((c) => new THREE.Color(c)), sun: new THREE.Color(PHASE[0].sun), snow: new THREE.Color(PHASE[0].snow), haze: new THREE.Color(PHASE[0].haze), az: new THREE.Vector3(...PHASE[0].az), power: 2.6, env: 0.7, bloom: 0.45, lamp: 1.7, star: 0.5 };
function paintSky(g, W, H) {
  const q = g.createLinearGradient(0, 0, 0, H); now.sky.forEach((c, i) => q.addColorStop(i / 2, '#' + c.getHexString())); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(41);
  if (now.star > 0.05) for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,250,230,${now.star * (0.3 + r() * 0.7)})`; g.beginPath(); g.arc(r() * W, r() * H * 0.8, 0.6 + r() * r() * 2.6, 0, 7); g.fill(); }
  // 遠い山なみ 3 段
  for (let n = 0; n < 3; n++) {
    const base = H * (0.16 + n * 0.1), c = now.haze.clone().lerp(now.sky[0], 0.55 - n * 0.2);
    g.fillStyle = '#' + c.getHexString(); g.beginPath(); g.moveTo(0, H);
    let x = -60; while (x < W + 120) { g.lineTo(x, base + r() * 40); g.lineTo(x + 60 + r() * 60, base - 60 - r() * 90); x += 170 + r() * 110; }
    g.lineTo(W, H); g.fill();
  }
}

let G = null;
export default {
  trim: null, rail: { color: '#8a5434', roughness: 0.6 }, thick: 0.28, skirt: 0.55,
  floor: { main: ['#ffffff', '#ffffff'], parlor: ['#ffffff', '#ffffff'], station: ['#fffdfa', '#fffdfa'], fair: ['#ffffff', '#ffffff'], slide: ['#ffffff', '#f4ecec'], table: ['#ffffff', '#f2e6da'], court: ['#ffffff', '#ffffff'], sweets: ['#fff4e8', '#fff4e8'] },
  dust: [0.16, 0.13, '#fff4dd'],
  // 当たりのある所に、雪の吹きだまりと赤いロープを置く。屋根とやぐらだけは木の手すり
  rails(list) {
    const g = new THREE.Group(), banks = [], ropes = [], poles = [], flags = [], woods = [], r = rng(31), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
    for (const q of list) {
      const c = v(q.c), u = v(q.u), up = v(q.v), half = q.e[0] - 0.06, hh = q.e[1], base = c.clone().addScaledVector(up, -hh);
      if (c.y > 10 && c.z > 18.5 && c.z < 22.5 && c.x > 4 && c.x < 17.9) { woods.push(q); continue; }
      const n = Math.max(2, Math.round(half * 2 / 0.36));
      // 圧雪の広場では、吹きだまりを外へふくらませて四角い縁を崩す
      const open = APRON.find(([x0, z0, x1, z1, y]) => Math.abs(c.y - y) < 1.5 && c.x > x0 - 0.5 && c.x < x1 + 0.5 && c.z > z0 - 0.5 && c.z < z1 + 0.5);
      const side = v(q.w);
      if (open && side.x * (c.x - (open[0] + open[2]) / 2) + side.z * (c.z - (open[1] + open[3]) / 2) < 0) side.negate();
      for (let i = 0; i <= n; i++) {
        const p = base.clone().addScaledVector(u, -half + i * half * 2 / n), swell = open ? Math.max(0, Math.sin(p.x * 1.9 + p.z * 1.3) + Math.sin(p.x * 0.7 - p.z * 0.9)) : 0;
        banks.push([p.x, p.y + 0.04, p.z, 0.2 + r() * 0.09, 0.13 + r() * 0.12]);
        if (swell > 0.25) { p.addScaledVector(side, 0.25 + swell * 0.28); banks.push([p.x, p.y, p.z, 0.3 + swell * 0.34 + r() * 0.12, 0.16 + swell * 0.17]); }
      }
      const k = Math.max(1, Math.round(half * 2 / 1.4));
      for (let i = 0; i <= k; i++) {
        const p = base.clone().addScaledVector(u, -half + i * half * 2 / k);
        if (open && i % 4 > 1) continue;
        poles.push(p.clone().addScaledVector(up, 0.27));
        if (i < k && !(open && i % 4 === 1)) for (let j = 0; j < 4; j++) { const t0 = j / 4, t1 = (j + 1) / 4, step = half * 2 / k, a = p.clone().addScaledVector(u, t0 * step), b = p.clone().addScaledVector(u, t1 * step); a.y += 0.5 - Math.sin(t0 * Math.PI) * 0.1; b.y += 0.5 - Math.sin(t1 * Math.PI) * 0.1; ropes.push([a, b]); if (j % 2) flags.push([a, i]); }
      }
    }
    const inst = (geo, mat, items, set) => { if (!items.length) return; const m = new THREE.InstancedMesh(geo, mat, items.length); items.forEach((it, i) => { tmp.position.set(0, 0, 0); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); set(it, i, m); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }); m.receiveShadow = true; g.add(m); return m; };
    inst(new THREE.IcosahedronGeometry(1, 0), flat('#f4f6ff', 0.9), banks, ([x, y, z, s, h]) => { tmp.position.set(x, y, z); tmp.scale.set(s, h, s); tmp.rotation.y = r() * 6; });
    inst(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 5), flat('#d8433a'), poles, (p) => tmp.position.copy(p));
    inst(new THREE.CylinderGeometry(0.013, 0.013, 1, 4), flat('#d8433a'), ropes, ([a, b]) => { const d = b.clone().sub(a); tmp.position.copy(a).addScaledVector(d, 0.5); tmp.scale.y = d.length(); tmp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); });
    const cloth = new THREE.BufferGeometry().setFromPoints([[-0.09, 0, 0.09], [0.09, 0, -0.09], [0, -0.17, 0]].map((p) => new THREE.Vector3(...p))); cloth.computeVertexNormals();
    const colors = ['#ffd04a', '#3f6ae0', '#e8564c', '#2f9a7a'];
    inst(cloth, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), flags, ([p, i], n, m) => { tmp.position.copy(p); m.setColorAt(n, col.set(colors[(n + i) % 4])); });
    if (woods.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), flat('#8a5434', 0.71).clone(), woods.length); FADE.push(m.material); woods.forEach((q, i) => { M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(q.e[1]), v(q.w).multiplyScalar(q.e[2])).setPosition(v(q.c)); m.setMatrixAt(i, M); }); m.castShadow = true; g.add(m); }
    return g;
  },
  mat(name) {
    const [t, rough] = MATS[name] || MATS.main, m = phys({ map: map(t), bumpMap: map(t), bumpScale: name === 'powder' ? 2.4 : 1.6, vertexColors: true, roughness: rough, clearcoat: name === 'jump' ? 0 : 0.2, side: name === 'jump' ? THREE.DoubleSide : THREE.FrontSide });
    if (!['slide', 'table', 'court'].includes(name)) TINT.push(m);
    if (name === 'slide' || name === 'table') FADE.push(m);
    return m;
  },
  side(name) {
    if (name === 'slide' || name === 'table') { const w = flat('#7a4a32', 0.7).clone(); FADE.push(w); return w; }
    const m = phys({ color: name === 'court' ? '#8d7f98' : name === 'jump' ? '#7fb6e8' : '#aab4ea', roughness: 0.8, side: THREE.DoubleSide });
    return m;
  },
  paint(s, u, v) {
    const edge = Math.min(v, 1 - v);
    if (s.skin === 'powder' && (Math.abs(u - 0.5) < 0.03 || Math.abs(u - 0.75) < 0.03 || edge < 0.06)) return u < 0.6 ? '#7d9af0' : '#3f6ae0';
    if (s.skin === 'powder') return col.set('#ffffff').lerp(new THREE.Color('#c4c8f4'), 0.5 + 0.5 * Math.sin(u * 19 + v * 7) * Math.sin(v * 13)).getStyle();
    if (s.skin === 'jump') return edge < 0.09 ? '#7d9af0' : '#ffffff';
    return edge < 0.11 ? (s.skin === 'night' ? '#ffd9a0' : '#c3caf5') : '#ffffff';
  },
  goal(Gz) {
    const g = new THREE.Group(), x = Gz.x + Gz.w / 2, z = Gz.z + Gz.d / 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.2, 48), glowMat('#ffc35a', 1.8)); ring.rotation.x = -Math.PI / 2; g.add(at(ring, x, Gz.h + 0.02, z));
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 6), glowMat('#ffe2a0', 1.4)); inner.rotation.x = -Math.PI / 2; g.add(at(inner, x, Gz.h + 0.022, z));
    return g;
  },
  sky(g, W, H) { paintSky(g, W, H); },
  float(f, kit) {
    if (f.skin === 'sky') return null;
    const smoke = f.skin === 'smoke', n = smoke ? 46 : 70, r = rng(f.w * 9 + n);
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: lin(smoke ? '#8a7a8e' : '#ffd9a0'), emissiveIntensity: smoke ? 0.45 : 1.6, transparent: true, opacity: smoke ? 0.42 : 0.75, depthWrite: false }), n);
    m.userData.fx = true; m.frustumCulled = false;
    const seed = Array.from({ length: n }, () => [r(), r(), r()]), top = smoke ? f.y0 - 1 : 15;
    kit.anim.push((t, w) => {
      // 煙は、手前で視界をふさがない所まで来てから
      m.visible = !smoke || w.ball.z > 14;
      seed.forEach(([a, b, c], i) => {
        const k = (b + t * (smoke ? 0.14 : 0.3)) % 1, turn = a * 6.3 + (smoke ? k * 2 : t * 1.4), rad = smoke ? 0.2 + k * 1.3 * c : 0.6 + c * 1.6;
        tmp.position.set(f.x + f.w / 2 + Math.cos(turn) * rad, f.y1 + k * (top - f.y1), f.z + f.d / 2 + Math.sin(turn) * rad * 0.7);
        tmp.scale.setScalar(smoke ? (0.08 + k * 0.26) * (1 - k * k) : 0.035 * (1 - k) + 0.012); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    });
    return m;
  },
  mover(m, kit) {
    const g = new THREE.Group(), s = m.skin || '';
    const follow = (f) => { kit.anim.push((t, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); f?.(t, w); }); return g; };
    const red = flat('#d8433a', 0.35), dark = flat('#2b2d3c', 0.6), steel = flat('#c7ccd8', 0.3, 0.8), wood = flat('#a86a3e', 0.7), snow = flat('#f4f6ff', 0.9);
    if (s === 'chair') {
      // 二人がけのいす。玉は座面に乗り、腕は左の支柱からケーブルへ
      const hw = m.hw, hd = m.hd;
      g.add(at(B(hw * 2, 0.1, hd * 2, wood), 0, -0.06, 0));
      for (const x of [-hw + 0.06, hw - 0.06]) g.add(at(B(0.09, 0.34, hd * 2, red), x, 0.14, 0), at(B(0.14, 0.06, hd * 2 + 0.04, steel), x, 0.33, 0));
      g.add(at(C(0.05, 0.05, 2.5, steel), -hw - 0.04, 1.2, 0), at(B(hw + 0.1, 0.08, 0.08, steel), -hw / 2, 2.43, 0), at(C(0.16, 0.16, 0.1, dark, 14).rotateZ(Math.PI / 2), 0, 2.5, 0));
      g.add(at(B(hw * 1.7, 0.05, 0.3, dark), 0, -0.35, 0.3));
      fuse(g); return follow();
    }
    if (s === 'groomer') {
      for (const x of [-0.62, 0.62]) { const tr = sh(new THREE.CapsuleGeometry(0.19, 0.9, 4, 10).rotateX(Math.PI / 2), dark); g.add(at(tr, 0, 0.2, x * 0.95)); }
      const car = new THREE.Group(); g.add(car); car.rotation.y = Math.PI / 2;
      car.add(at(B(0.9, 0.34, 1.05, red), 0, 0.46, 0), at(B(0.72, 0.5, 0.56, flat('#ffd98a', 0.2)), 0, 0.88, -0.12), at(B(0.82, 0.09, 0.66, red), 0, 1.17, -0.12));
      for (const x of [-0.36, 0.36]) car.add(at(B(0.05, 0.5, 0.05, red), x, 0.88, 0.16));
      car.add(at(Sp(0.12, flat('#f1c3a0')), 0, 0.93, 0.14), at(C(0.13, 0.13, 0.1, flat('#2f7f86')), 0, 1.05, 0.14), at(C(0.05, 0.04, 0.12, flat('#ffffff')), 0.18, 0.82, 0.22));
      car.add(at(B(1.3, 0.3, 0.09, steel), 0, 0.3, 0.72), at(C(0.1, 0.1, 1.2, dark).rotateZ(Math.PI / 2), 0, 0.14, -0.72));
      const beacon = at(Sp(0.08, glowMat('#ffb020', 3)), 0, 1.3, -0.12); beacon.userData.keep = true; car.add(beacon);
      fuse(g); return follow((t) => { beacon.scale.setScalar(0.8 + 0.4 * Math.abs(Math.sin(t * 5))); });
    }
    if (s === 'flag') {
      const k = Math.round(m.z) % 2, c = flat(k ? '#d8433a' : '#2f62c8', 0.5);
      g.add(at(C(0.035, 0.035, 1.25, c), 0, 0.62, 0), at(C(0.035, 0.035, 1.05, c), 0.42, 0.52, -0.42));
      const cloth = B(0.6, 0.34, 0.03, c); cloth.rotation.y = Math.PI / 4; g.add(at(cloth, 0.21, 0.88, -0.21)); g.add(at(Sp(0.2, snow, 6), 0, 0, 0));
      fuse(g); return follow();
    }
    if (s === 'juhyo') { const o = juhyo(Math.round(m.x * 7 + m.z)); o.scale.setScalar(m.r / 0.58); g.add(o); return follow(); }
    if (s === 'chimney') {
      g.add(at(B(0.55, 1.5, 0.55, flat('#b0574a', 0.8)), 0, 0.4, 0));
      for (const y of [0.0, 0.35, 0.7]) g.add(at(B(0.57, 0.04, 0.57, flat('#e8d8c8')), 0, y, 0));
      g.add(at(B(0.68, 0.14, 0.68, flat('#5a4a50')), 0, 1.18, 0), at(B(0.6, 0.08, 0.6, snow), 0, 1.28, 0), at(C(0.13, 0.13, 0.22, dark), 0, 1.42, 0));
      fuse(g); return follow();
    }
    if (s === 'sled') {
      const car = new THREE.Group(); g.add(car);
      car.add(at(B(0.5, 0.18, 0.4, wood), -0.45, 0.24, 0), at(B(0.06, 0.45, 0.4, wood), -0.7, 0.45, 0));
      for (const z of [-0.2, 0.2]) car.add(at(B(0.8, 0.04, 0.05, red), -0.45, 0.04, z));
      for (const [x, z, fur] of [[0.2, -0.18, '#c9955a'], [0.55, 0.16, '#8d8f9c']]) {
        const f = flat(fur, 0.9); car.add(at(sh(new THREE.CapsuleGeometry(0.13, 0.2, 4, 8).rotateZ(Math.PI / 2), f), x, 0.3, z), at(Sp(0.11, f), x + 0.21, 0.46, z), at(Sp(0.05, snow, 6), x + 0.3, 0.43, z), at(Sp(0.022, dark, 4), x + 0.35, 0.45, z));
        for (const e of [-0.06, 0.06]) car.add(at(sh(new THREE.ConeGeometry(0.04, 0.1, 5), f), x + 0.19, 0.58, z + e));
        for (const lx of [-0.1, 0.12]) for (const lz of [-0.07, 0.07]) car.add(at(C(0.03, 0.03, 0.22, f, 5), x + lx, 0.11, z + lz));
        const tail = C(0.035, 0.02, 0.22, f, 5); tail.rotation.z = 0.8; car.add(at(tail, x - 0.25, 0.42, z));
      }
      car.add(at(B(1.0, 0.015, 0.015, dark), 0, 0.3, 0));
      fuse(g); let last = 0;
      return follow(() => { if (Math.abs(m.vx) > 0.2) last = m.vx > 0 ? 0 : Math.PI; car.rotation.y = last; });
    }
    return null;
  },
  build(kit) {
    const { group, anim, lv } = kit, r = rng(17), P = samples(lv), H = terrain(P);
    const stat = new THREE.Group(), snow = flat('#eef1ff', 0.9), wood = flat('#8a5434', 0.75), dark = flat('#3a2c30', 0.7), steel = flat('#9aa2b8', 0.35, 0.7);
    // ---- 雪の山 ----
    {
      const X0 = -58, Z0 = -52, N = 112, S = 1.18, pos = [], uv = [], idx = [], cols = [], ys = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = X0 + i * S, z = Z0 + j * S, y = H(x, z); ys.push(y); pos.push(x, y, z); uv.push(x / 7, z / 7); }
      const L = new THREE.Vector3(-20, 30, 26).normalize(), n = new THREE.Vector3(), Y = (i, j) => ys[Math.max(0, Math.min(N, j)) * (N + 1) + Math.max(0, Math.min(N, i))];
      const lit = new THREE.Color('#fffdf8'), shadow = new THREE.Color('#9db4f2'), rock = new THREE.Color('#6b76a8'), q = new THREE.Color();
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        n.set(Y(i - 1, j) - Y(i + 1, j), 2 * S, Y(i, j - 1) - Y(i, j + 1)).normalize();
        q.copy(shadow).lerp(lit, THREE.MathUtils.smoothstep(n.dot(L), 0.25, 0.85));
        const x = X0 + i * S, z = Z0 + j * S;
        // 急な所には岩がのぞく
        if (n.y < 0.5 && Math.sin(x * 1.3 + z * 0.4) + Math.sin(z * 1.7 - x * 0.6) > 1.1) q.lerp(rock, 0.45);
        cols.push(q.r, q.g, q.b);
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({ map: map('field'), bumpMap: map('field'), bumpScale: 1.2, vertexColors: true, roughness: 0.82, emissive: lin('#5a72d8'), emissiveIntensity: 0.07 }); TINT.push(m);
      const ground = new THREE.Mesh(geo, m); ground.receiveShadow = true; group.add(ground);
      // 圧雪の筋を、床の外まで伸ばす
      const th = (x, z) => { const fx = (x - X0) / S, fz = (z - Z0) / S, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; return u + v < 1 ? Y(i, j) * (1 - u - v) + Y(i + 1, j) * u + Y(i, j + 1) * v : Y(i + 1, j + 1) * (u + v - 1) + Y(i, j + 1) * (1 - u) + Y(i + 1, j) * (1 - v); };
      for (const [x0, z0, x1, z1, y, skin] of APRON) {
        const ap = [], au = [], ac = [], ai = [], D = 0.6, nx = Math.round((x1 - x0 + 16) / D), nz = Math.round((z1 - z0 + 12) / D);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 - 8 + i * (x1 - x0 + 16) / nx, z = z0 - 6 + j * (z1 - z0 + 12) / nz, h = th(x, z); ap.push(x, h + 0.035, z); au.push(x / 4, z / 4);
          const e = Math.hypot((x - (x0 + x1) / 2) / ((x1 - x0) / 2 + 7.5), (z - (z0 + z1) / 2) / ((z1 - z0) / 2 + 5.5)) + 0.08 * Math.sin(x * 1.7 + z * 2.3);
          ac.push(1, 1, 1, THREE.MathUtils.smoothstep(h, y - 2.8, y - 1.2) * (1 - THREE.MathUtils.smoothstep(e, 0.75, 1.05))); }
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
          const a = j * (nx + 1) + i, x = ap[a * 3] + D / 2, z = ap[a * 3 + 2] + D / 2;
          if (x > x0 + 0.3 && x < x1 - 0.3 && z > z0 + 0.3 && z < z1 - 0.3) continue;
          if ([a, a + 1, a + nx + 1, a + nx + 2].every((k) => ac[k * 4 + 3] === 0)) continue;
          ai.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
        }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(au, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(ac, 4)); q.setIndex(ai); q.computeVertexNormals();
        const [t, rough] = MATS[skin], am = phys({ map: map(t), bumpMap: map(t), bumpScale: 1.6, vertexColors: true, roughness: rough, clearcoat: 0.2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); TINT.push(am);
        const o = new THREE.Mesh(q, am); o.receiveShadow = true; group.add(o);
      }
    }
    // 道を手前から隠さない所だけに物を置く
    const clear = (x, y, z, h, w = 1.3) => P.every(([px, py, pz]) => { const dx = x - px, dz = z - pz, t = (dx + dz) / 2; return Math.hypot(dx, dz) > w + 0.6 && !(t > 0 && Math.abs(dx - dz) < w && py + 0.98 * t < y + h); });
    const air = (x, z) => AIR.some(([x0, z0, x1, z1]) => { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < 2.6; });
    const spot = (x, z, h, w) => { const y = H(x, z); return !air(x, z) && clear(x, y, z, h, w) ? y : null; };
    // ---- もみの木 ----
    {
      const list = [];
      for (let k = 0; k < 2600 && list.length < 220; k++) {
        const x = -38 + r() * 78, z = -30 + r() * 80, clump = Math.sin(x * 0.33) * Math.sin(z * 0.29) + Math.sin((x + z) * 0.11);
        if (clump < 0.15) continue;
        const s = 0.6 + r() * 0.9, y = spot(x, z, 1.6 * s, 1.4);
        if (y !== null) list.push([x, y - 0.1, z, s]);
      }
      const m = new THREE.InstancedMesh(firGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), list.length);
      list.forEach(([x, y, z, s], i) => { tmp.position.set(x, y, z); tmp.scale.setScalar(s); tmp.rotation.set(0, r() * 6, 0); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
      m.castShadow = m.receiveShadow = true; group.add(m);
    }
    // ---- 道の縁の雪だまり ----
    {
      const list = [];
      for (const w of lv.walls) if (w.open && !['slide', 'table', 'court', 'parlor', 'fair'].includes(w.cell.mat)) for (const k of [0.25, 0.75]) list.push([0, 1, 2].map((c) => w.a[c] + (w.b[c] - w.a[c]) * k).concat(0.11 + r() * 0.08));
      for (const s of lv.sheets) if (s.skin !== 'jump' && s.skin !== 'powder') for (const j of [0, s.nv]) for (let i = 0; i <= s.nu; i++) { const p = s.pts[j * (s.nu + 1) + i]; list.push([p[0], p[1] - 0.06, p[2], 0.11 + r() * 0.1]); }
      const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), snow, list.length);
      list.forEach(([x, y, z, s], i) => { tmp.position.set(x, y - 0.04, z); tmp.scale.set(s * 1.3, s * 0.75, s * 1.3); tmp.rotation.set(0, r() * 6, 0); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
      m.receiveShadow = true; group.add(m);
    }
    // ---- リフトの柱とケーブル ----
    for (const [z, y] of [[10.4, 6], [3, 14.3], [-4.4, 22]]) {
      const base = Math.min(y - 1, H(1.2, z));
      stat.add(at(C(0.11, 0.17, y + 2.8 - base, steel), 1.25, (y + 2.8 + base) / 2, z), at(B(1.9, 0.14, 0.18, steel), 2.1, y + 2.75, z), at(C(0.16, 0.16, 0.12, dark, 12).rotateZ(Math.PI / 2), 3, y + 2.68, z));
    }
    for (const x of [3, 1.25]) { const a = new THREE.Vector3(x, 8.7, 10.4), b = new THREE.Vector3(x, 24.7, -4.4), v = b.clone().sub(a), o = C(0.025, 0.025, v.length(), dark, 5); o.position.copy(a).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(tmp.up, v.normalize()); stat.add(o); }
    // ---- ふもとの朝 ----
    stat.add(at(house(2.2, 1.3, 1.6, '#b98a62', '#8d3b36'), -5.2, 5.4, 13));
    for (const [x, z, pose, coat, hat, turn] of [[-3.4, 11.6, 'wave', '#e0a03a', '#2f62c8', 0.8], [-3.5, 17.2, 'ski', '#3f8f6a', '#d8433a', 1.9], [9.6, 12, 'ski', '#c2528a', '#ffd04a', 0.3], [10, 16.8, 'wave', '#2f62c8', '#f4ead2', -1.2]]) {
      const p = person(coat, hat, pose); p.rotation.y = turn; stat.add(at(p, x, 5.7, z));
    }
    stat.add(at(snowman('#d8433a'), 9.8, 5.7, 18.4));
    for (const [x, z] of [[-3.2, 14], [-3.2, 19], [9.3, 14]]) { stat.add(at(C(0.04, 0.06, 1.1, dark), x, 6.5, z), at(Sp(0.13, WINDOW), x, 7.1, z)); }
    // ---- 頂上 ----
    stat.add(at(house(1.8, 1.1, 1.3, '#7d93b8', '#3f6a62'), -1.6, 21.6, -10));
    stat.add(at(C(0.04, 0.05, 2.1, dark), 5.6, 23, -10.6), at(B(0.8, 0.45, 0.03, flat('#d8433a')), 6.02, 23.8, -10.6));
    for (const [x, z, turn, coat] of [[1, -10.3, 0.3, '#d8433a'], [4.6, -10.5, -0.4, '#e0a03a']]) { const p = person(coat, '#2b2d3c', 'wave'); p.rotation.y = turn; stat.add(at(p, x, 22, z)); }
    // ---- 旗門のコース: 見物と、ころんだ人 ----
    for (const [x, z, pose, coat, hat, turn] of [[26.4, 1, 'wave', '#e0a03a', '#2f7f86', -1.6], [26.6, 5.5, 'wave', '#c2528a', '#f4ead2', -1.4], [26.2, 8.6, 'fallen', '#2f9a7a', '#d8433a', -0.6], [26.5, 12.5, 'ski', '#6a5ad0', '#ffd04a', -0.2], [20, 1.5, 'ski', '#d8433a', '#2b2d3c', 0.2]]) {
      const p = person(coat, hat, pose, 1.1), y = H(x, z); p.rotation.y = turn; stat.add(at(p, x, y, z));
    }
    // ---- 樹氷の森 ----
    for (let k = 0, n = 0; k < 1800 && n < 58; k++) {
      const x = 13 + r() * 24, z = 8 + r() * 26, s = 0.8 + r() * 0.9, y = spot(x, z, 1.8 * s, 1.5);
      if (y === null || y < 4) continue;
      const o = juhyo(k, n % 9 === 0); o.scale.setScalar(s); o.rotation.y = 0.5 + r(); stat.add(at(o, x, y - 0.1, z)); n++;
    }
    // 床の縁にかぶさる樹氷と吹きだまり。転がる面の外側にだけ置く
    {
      const r = rng(57), spots = [[17.4, 16], [17.3, 19.6], [17.4, 22.4], [19.5, 24], [23, 23.9], [26.8, 23.8], [29.8, 21.5], [29.9, 17.5], [29.6, 14.4], [-4.2, 12.4], [-4.4, 17], [-2, 20.2], [10, 12]];
      const lump = new THREE.IcosahedronGeometry(1, 1), soft = flat('#eef2ff', 0.9);
      spots.forEach(([x, z], i) => {
        const y = H(x, z), o = juhyo(40 + i, false); o.scale.setScalar(x < 0 || x === 10 ? 0.55 : 0.8 + r() * 0.35); o.rotation.y = r() * 6; if (i % 2 === 0) stat.add(at(o, x, y - 0.1, z));
        const d = sh(lump, soft); d.scale.set(0.9 + r() * 0.8, 0.28 + r() * 0.15, 0.8 + r() * 0.7); d.rotation.y = r() * 6; stat.add(at(d, x + (r() - 0.5), y - 0.05, z + (r() - 0.5)));
      });
    }
    // 近づくと手を振る樹氷
    {
      const yeti = juhyo(5, true), arm = new THREE.Group(); arm.add(at(sh(new THREE.CapsuleGeometry(0.11, 0.34, 4, 8), flat('#e9ecfb', 0.85)), 0, 0.28, 0)); arm.position.set(0.42, 0.8, 0.12); yeti.add(arm);
      yeti.position.set(19.4, 12.8, 15.7); yeti.rotation.y = 0.7; yeti.scale.setScalar(0.9); group.add(yeti);
      anim.push((t, w) => { const near = Math.hypot(w.ball.x - 21, w.ball.z - 17) < 4; arm.rotation.z = near ? -0.5 + Math.sin(t * 8) * 0.45 : -2.3; });
    }
    // ---- 山小屋と、ジャンプ台のやぐら ----
    const upper = new THREE.Group(); group.add(upper);
    const up = new THREE.Group();
    anim.push((t, w) => {
      const low = w.ball.y < 9 && w.ball.z < 20 && w.ball.x < 12;
      upper.visible = !low;
      const o = low ? 0.16 : 1;
      for (const m of FADE) { if (m.transparent !== low) { m.transparent = low; m.depthWrite = !low; m.needsUpdate = true; } m.opacity = o; m.visible = !low; }
    });
    for (const [x0, x1, top] of [[9, 13, 11.6], [13, 18, 11.5]]) {
      const y = H((x0 + x1) / 2, 20.5) - 0.3, h = top - y - 0.05;
      up.add(at(B(x1 - x0 - 0.1, h, 2.6, flat('#a9714a', 0.8)), (x0 + x1) / 2, y + h / 2, 20.5));
      for (let k = y + 0.4; k < top - 0.3; k += 0.45) up.add(at(B(x1 - x0 - 0.04, 0.06, 2.66, wood), (x0 + x1) / 2, k, 20.5));
      for (let x = x0 + 0.9; x < x1 - 0.3; x += 1.4) up.add(at(B(0.5, 0.55, 0.06, WINDOW), x, top - 0.8, 21.82), at(B(0.58, 0.06, 0.12, snow), x, top - 1.1, 21.84));
    }
    {
      const leg = (x, z, y1) => { const y0 = H(x, z) - 0.3; if (y1 - y0 > 0.3) up.add(at(C(0.09, 0.11, y1 - y0, wood, 8), x, (y0 + y1) / 2, z)); };
      for (const x of [5.2, 8.8]) for (const z of [19.2, 21.8]) leg(x, z, 15.8);
      for (const [x, y] of [[2, 14.3], [-1.6, 11.9], [-4.6, 10.6], [-6.8, 10.9]]) for (const z of [19.3, 21.7]) { leg(x, z, y); }
      for (const z of [19.2, 21.8]) for (let y = 6; y < 15; y += 2.6) up.add(at(B(3.6, 0.09, 0.09, wood), 7, y, z));
      up.add(at(C(0.04, 0.04, 2, dark), 5.2, 17, 19.1), at(B(0.8, 0.42, 0.03, flat('#ffd04a')), 5.62, 17.75, 19.1));
    }
    fuse(up); upper.add(up);
    // ---- リフトの下の雲の海 ----
    {
      const soft = canvasTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
      const rr = rng(77), seeds = [];
      for (let k = 0; k < 4000 && seeds.length < 260; k++) {
        const x = -40 + rr() * 68, z = -42 + rr() * 56, y = 6.6 + rr() * 1.6;
        if (H(x, z) < y - 0.6 && Math.abs(x - 3) + Math.max(0, z - 6) > 3) seeds.push([x, y, z, 1.4 + rr() * 1.8]);
      }
      seeds.sort((a, b) => a[0] + a[2] - b[0] - b[2]);
      const mat = new THREE.MeshBasicMaterial({ map: soft, color: '#fff0ee', transparent: true, opacity: 0.8, depthWrite: false }), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, seeds.length);
      tmp.position.set(1, 1, 1); tmp.lookAt(0, 0, 0); const face = tmp.quaternion.clone(); face.multiply(new THREE.Quaternion().setFromAxisAngle(tmp.up, Math.PI));
      m.userData.fx = true; m.frustumCulled = false; m.renderOrder = 2; group.add(m);
      anim.push((t, w) => {
        m.visible = w.ball.z > -5 && w.ball.z < 12 && w.ball.x < 9 && w.ball.y > 8 && w.ball.y < 21.5;
        if (!m.visible) return;
        mat.color.copy(now.sky[2]).lerp(col.set('#ffffff'), 0.66);
        seeds.forEach(([x, y, z, k], i) => { tmp.position.set(x + Math.sin(t * 0.12 + i % 9) * 0.8, y, z); tmp.quaternion.copy(face); tmp.scale.set(k * 2.6, k * 1.25, 1); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
        m.instanceMatrix.needsUpdate = true;
      });
    }
    // ---- 出発の先に見える山小屋 ----
    for (const [x, z, turn] of [[12.5, 5.5, -0.3], [15.5, 9.5, 0.4]]) { const o = house(1.6, 1, 1.3, '#b98a62', '#8d3b36'); o.rotation.y = turn; stat.add(at(o, x, H(x, z) - 0.05, z)); }
    // ---- 町の灯と、着地の広場 ----
    {
      const rr = rng(131), pos = [], cl = [], warm = ['#ffc466', '#ffdc9a', '#ff9e54', '#fff0c8'];
      // 眼下の谷に散る窓の灯。ひとかたまりずつ村になる
      for (const [cx, cz, n] of [[-30, 30, 110], [-38, 16, 80], [-34, 2, 50], [-46, 30, 60], [-24, 38, 40], [-52, 8, 40]]) for (let i = 0; i < n; i++) {
        const a = rr() * 7, d = Math.pow(rr(), 0.7) * 6, x = cx + Math.cos(a) * d * 0.8, z = cz + Math.sin(a) * d;
        pos.push(x, H(x, z) + 0.35, z); const c = col.set(warm[i % 4]); cl.push(c.r, c.g, c.b);
      }
      // 着地の斜面をふちどる灯の列
      for (let x = -23; x <= -7.5; x += 0.9) for (const z of [15.4, 25.7]) { const y = Math.max(H(x, z), 4 + (z < 20 ? 1 : 0)) + 0.55; pos.push(x, y, z); const c = col.set(warm[((x * 3) | 0) & 3]); cl.push(c.r, c.g, c.b); }
      for (let z = 16; z <= 25; z += 0.9) { pos.push(-23.7, 5.9, z); const c = col.set(warm[(z | 0) % 4]); cl.push(c.r, c.g, c.b); }
      const dot = dot0();
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
      const mat = new THREE.PointsMaterial({ map: dot, size: 0.62, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), pts = new THREE.Points(geo, mat);
      pts.userData.fx = true; group.add(pts);
      // 広場の見物人。手を振って迎える
      const plaza = new THREE.Group(), coats = ['#d8433a', '#ffd04a', '#3f6ae0', '#2f9a7a', '#c2528a'], folks = coats.map((c, i) => bake(person(c, coats[(i + 2) % 5], 'wave')));
      for (let i = 0; i < 26; i++) {
        const side = i < 18, x = side ? -22.6 + (i % 9) * 1.75 + rr() * 0.6 : -24.6 - rr() * 0.8, z = side ? (i < 9 ? 14.6 - rr() * 0.6 : 26.4 + rr() * 0.6) : 16.5 + (i - 18) * 1.15;
        const o = folks[i % 5].clone(), y = Math.max(H(x, z), 3.9); o.position.set(x, y, z); o.rotation.y = side ? (i < 9 ? 0.2 : Math.PI) : 1.4; o.scale.setScalar(1.25); o.userData.y = y; plaza.add(o);
      }
      plaza.userData.keep = true; group.add(plaza);
      anim.push((t, w) => {
        const on = w.ball.z > 14 && w.ball.x < 8;
        plaza.visible = on; pts.visible = now.lamp > 0.6;
        mat.opacity = Math.min(1, (now.lamp - 0.5) * 1.3); mat.size = 0.62 + Math.sin(t * 2.3) * 0.03;
        if (on) plaza.children.forEach((o, i) => { o.position.y = o.userData.y + Math.max(0, Math.sin(t * 5 + i * 1.9)) * 0.12; });
      });
    }
    // ---- 夜: 町の奥の山と、頂上まで続くたいまつの列 ----
    {
      const peak = new THREE.Group(), C0 = [-27, 11], R = 17, TOP = 8, N = 40, S2 = 24, pos = [], cl = [], idx = [], rr = rng(93);
      const hill = (a, k) => { const rad = R * k * (1 + 0.14 * Math.sin(a * 5 + k * 4) + 0.08 * Math.sin(a * 11)), x = C0[0] + Math.cos(a) * rad, z = C0[1] + Math.sin(a) * rad; return [x, -1 + (TOP + 1) * Math.pow(1 - k, 1.25) + 0.9 * Math.sin(a * 7 + k * 9) * k * (1 - k) * 2, z]; };
      for (let j = 0; j <= S2; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = j / S2; pos.push(...hill(a, k)); const lit = 0.55 + 0.45 * Math.max(0, Math.sin(a * 5 + k * 6 + 1.6)); cl.push(lit * 0.72, lit * 0.8, lit); }
      for (let j = 0; j < S2; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      peak.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, color: '#9aaae6', roughness: 0.9, flatShading: true, side: THREE.DoubleSide, fog: false, emissive: lin('#141c52'), emissiveIntensity: 0.6 })));
      // つづら折りで頂上へ。小さな人と、手に持った炎
      const n = 130, bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.11, 0.26, 2, 6), flat('#1a1d38'), n), fire = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), glowMat('#ffa236', 3.2).clone(), n), glow = [];
      for (let i = 0; i < n; i++) {
        const k = 0.96 - 0.94 * i / (n - 1), a = 0.82 + Math.sin(i / (n - 1) * Math.PI * 7) * 0.9 * (0.25 + k * 0.75), p = hill(a, k);
        glow.push([p[0], p[1] + 0.25, p[2]]);
      }
      fire.material.fog = false; bodies.frustumCulled = fire.frustumCulled = false; peak.add(bodies, fire); peak.userData.fx = true; group.add(peak);
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(glow.flatMap(([x, y, z]) => [x, y + 0.35, z]), 3));
      const halo = new THREE.PointsMaterial({ map: dot0(), size: 2.1, color: '#ff8a2a', transparent: true, opacity: 0.8, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
      peak.add(new THREE.Points(hg, halo));
      anim.push((t, w) => {
        peak.visible = w.ball.z > 30 && w.ball.y < 6;
        if (!peak.visible) return;
        for (let i = 0; i < n; i++) {
          const j = (i + t * 0.6) % (n - 1), q = glow[j | 0], q1 = glow[(j | 0) + 1], f = j % 1, x = q[0] + (q1[0] - q[0]) * f, y = q[1] + (q1[1] - q[1]) * f, z = q[2] + (q1[2] - q[2]) * f;
          tmp.position.set(x, y, z); tmp.quaternion.identity(); tmp.scale.setScalar(1); tmp.updateMatrix(); bodies.setMatrixAt(i, tmp.matrix);
          tmp.position.set(x + 0.12, y + 0.38, z + 0.12); tmp.scale.set(0.11, 0.17 + 0.05 * Math.sin(t * 11 + i * 7), 0.11); tmp.updateMatrix(); fire.setMatrixAt(i, tmp.matrix);
        }
        bodies.instanceMatrix.needsUpdate = fire.instanceMatrix.needsUpdate = true;
      });
    }
    // ---- 遠い山なみ 3 段 ----
    const ridges = [];
    for (let n = 0; n < 3; n++) {
      const d = 34 + n * 17, rr = rng(61 + n), pos = [], top = [], kinds = [];
      // 大きい峰と小さいひだを重ねた尾根。高い所ほど雪が下まで残る
      const ph = [rr() * 9, rr() * 9, rr() * 9], N = 150;
      for (let i = 0; i <= N; i++) {
        const u = -84 + i * 168 / N, x = (-d + u * 0.71) - 4, z = (-d - u * 0.71) + 14;
        const big = Math.pow(1 - Math.abs(Math.sin(u * 0.085 + ph[0])), 1.7), mid = Math.pow(1 - Math.abs(Math.sin(u * 0.21 + ph[1])), 1.4), y = n * 4 + big * (7 + n * 2.5) + mid * 2.6 + Math.sin(u * 0.63 + ph[2]) * 0.35 + rr() * 0.3;
        top.push([x, y, z]);
      }
      // 尾根の一こまごとに、陽の当たる面と影の面を分けて塗る
      for (let i = 0; i < N; i++) {
        const a = top[i], b = top[i + 1], rise = b[1] > a[1], lit = rise ? 0 : 1, rib = (q) => [q[0] + 2.2, q[1] - 4.5, q[2] - 2.2];
        const a1 = rib(a), b1 = rib(b), a2 = [a[0], -12, a[2]], b2 = [b[0], -12, b[2]];
        for (const [p, kind] of [[a, lit], [a1, 2], [b, lit], [b, lit], [a1, 2], [b1, 2], [a1, 2], [a2, 3], [b1, 2], [b1, 2], [a2, 3], [b2, 3]]) { pos.push(...p); kinds.push(kind); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(kinds.length * 3), 3)); geo.computeVertexNormals();
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); o.frustumCulled = false; o.userData.keep = true; group.add(o); ridges.push({ geo, kinds });
    }
    const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false, transparent: true }));
    sunDisc.userData.fx = true; sunDisc.position.set(-70, 12, -34); sunDisc.lookAt(-30, 30, 6); group.add(sunDisc);
    let painted = '';
    anim.push(() => {
      const key = now.haze.getHexString() + now.sun.getHexString() + now.power.toFixed(1);
      if (key !== painted) {
        painted = key;
        const day = Math.min(1, now.power / 2.2), lit = new THREE.Color('#ffffff').lerp(now.sun, 0.55).multiplyScalar(0.25 + 0.7 * day), shade = new THREE.Color('#6f86d8').lerp(now.haze, 0.25).multiplyScalar(0.2 + 0.55 * day), rock = shade.clone().lerp(lit, 0.3);
        ridges.forEach(({ geo, kinds }, n) => {
          const far = now.haze.clone().lerp(now.sky[1], 0.4), a = geo.attributes.color, k = [0.16, 0.4, 0.64][n];
          const set = [lit, shade, rock, far].map((c, j) => c.clone().lerp(far, j === 3 ? 0.7 : k));
          kinds.forEach((j, i) => a.setXYZ(i, set[j].r, set[j].g, set[j].b)); a.needsUpdate = true;
        });
      }
      sunDisc.material.opacity = Math.max(0, Math.min(1, (now.lamp - 0.6) * 2)) * (1 - now.star * 1.6); sunDisc.visible = sunDisc.material.opacity > 0.02;
    });
    // ---- 着地の斜面の旗 ----
    for (const s of lv.sheets) if (s.skin === 'powder') for (const j of [0, s.nv]) for (let i = 2; i <= s.nu; i += 4) {
      const q = s.pts[j * (s.nu + 1) + i], c = flat(i % 8 === 2 ? '#d8433a' : '#2f62c8');
      stat.add(at(C(0.03, 0.03, 1, dark, 5), q[0], q[1] + 0.5, q[2])); stat.add(at(B(0.42, 0.26, 0.03, c), q[0] + 0.21, q[1] + 0.85, q[2]));
    }
    // ---- 大ジャンプの光の尾 ----
    {
      const n = 46, m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), glowMat('#ffe6a8', 2.2), n), live = [];
      m.userData.fx = true; m.frustumCulled = false; group.add(m);
      let head = 0, lastT = 0;
      anim.push((t, w) => {
        const dt = Math.min(0.05, t - lastT); lastT = t; const b = w.ball;
        if (!b.ground && b.x < -6 && b.z > 15 && b.y > 5) live[head++ % n] = { x: b.x, y: b.y, z: b.z, a: 0 };
        for (let i = 0; i < n; i++) { const q = live[i]; if (q) q.a += dt; const k = q ? q.a / 1.1 : 1; if (q && k < 1) { tmp.position.set(q.x + Math.sin(i * 9) * 0.25 * k, q.y - k * 0.3, q.z + Math.cos(i * 7) * 0.25 * k); tmp.scale.setScalar(0.19 * (1 - k)); } else tmp.scale.setScalar(0); tmp.rotation.set(0, i, 0); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); }
        m.instanceMatrix.needsUpdate = true;
      });
    }
    // ---- 町 ----
    {
      const walls = ['#c9735a', '#d9b48a', '#8a9fc0', '#c25a4e', '#a9b79a', '#e0c9a0'], roofs = ['#8d3b36', '#4d5a7c', '#5c4038', '#3f6a62'];
      // 道ぞいの家。手前は低い屋根だけ
      for (const [x, z, w, h, d, turn] of [[-23.2, 26, 1.8, 1.5, 1.6, 0.2], [-23.4, 29.4, 1.6, 1.8, 1.5, -0.1], [-22.6, 22.6, 1.7, 1.2, 1.4, 0], [-9, 26, 1.7, 1.4, 1.5, -0.3], [-8.4, 29.2, 1.5, 1.1, 1.4, 0.2]]) { const o = house(w, h, d, walls[(x * -3 | 0) % 6], roofs[(z | 0) % 4]); o.rotation.y = turn; stat.add(at(o, x, Math.min(4, H(x, z) + 0.3), z)); }
      // 遠くの町は小さく
      let n = 0;
      for (let k = 0; k < 900 && n < 70; k++) {
        const x = -46 + r() * 34, z = 2 + r() * 52, s = 0.55 + r() * 0.35, y = spot(x, z, 1.8 * s, 1.4);
        if (y === null || y > 2.6) continue;
        const o = house(1.2 + r() * 0.5, 0.9 + r() * 0.5, 1.1, walls[k % 6], roofs[k % 4]); o.scale.setScalar(s); o.rotation.y = r() * 0.8 - 0.4; stat.add(at(o, x, y - 0.05, z)); n++;
      }
      const tx = -30, tz = 24, ty = H(tx, tz);
      stat.add(at(B(1.2, 3.6, 1.2, flat('#d9c3a0')), tx, ty + 1.8, tz), at(sh(new THREE.ConeGeometry(1, 1.9, 4).rotateY(Math.PI / 4), flat('#3f6a62')), tx, ty + 4.5, tz), at(C(0.36, 0.36, 0.08, WINDOW, 20).rotateX(Math.PI / 2), tx, ty + 2.9, tz + 0.62));
      stat.add(at(snowman('#2f62c8'), -11.6, 4, 25.6));
      for (const [x, z] of [[-21.3, 25.4], [-21.3, 31.4], [-10.7, 25.4], [-10.7, 31.4]]) stat.add(at(C(0.045, 0.07, 1.4, dark), x, 4.65, z), at(Sp(0.16, WINDOW), x, 5.42, z), at(Sp(0.1, snow, 6), x, 5.6, z));
      for (const [x, z, coat, turn] of [[-12.4, 26, '#d8433a', -0.6], [-20, 26.2, '#3f8f6a', 0.9]]) { const p = person(coat, '#f4ead2', 'wave'); p.rotation.y = turn; stat.add(at(p, x, 4, z)); }
    }
    // ---- 雪に頭から入った人 ----
    { const g = new THREE.Group(); for (const s of [-1, 1]) { const ski = B(0.07, 0.95, 0.025, flat('#2f62c8')); ski.rotation.z = s * 0.24; g.add(at(ski, s * 0.16, 0.62, 0)); const leg = C(0.055, 0.055, 0.4, flat('#d8433a')); leg.rotation.z = s * 0.3; g.add(at(leg, s * 0.09, 0.22, 0)); } g.add(at(Sp(0.3, snow, 8), 0, -0.08, 0)); stat.add(at(g, -23.6 + 2.2, H(-21.4, 15) , 15)); }
    // ---- たいまつの川 ----
    const night = lv.sheets.find((s) => s.skin === 'night'), W = night.nu + 1, mid = night.nv >> 1;
    const line = Array.from({ length: W }, (_, i) => new THREE.Vector3(...night.pts[mid * W + i]));
    const half = (i) => new THREE.Vector3(...night.pts[i]).distanceTo(new THREE.Vector3(...night.pts[night.nv * W + i])) / 2;
    const along = (k, side, out, extra = 0.55) => {
      const f = k * (W - 1), i = Math.min(W - 2, Math.floor(f)), t = f - i, a = line[i], b = line[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, off = (half(i) + extra) * side;
      out.set(a.x + dx * t - dz / l * off, a.y + (b.y - a.y) * t - 0.15, a.z + dz * t + dx / l * off);
      return Math.atan2(dx, dz);
    };
    const bearers = [];
    for (let i = 0; i < 12; i++) {
      const p = bake(person(['#d8433a', '#2f62c8', '#e0a03a', '#3f8f6a'][i % 4], '#f4ead2', 'torch')), f = flame(); f.scale.set(1.4, 2.2, 1.4); f.position.set(0.3, 1.0, 0.12); p.add(f); group.add(p);
      bearers.push({ p, f, side: i % 2 ? 1 : -1, k: (i >> 1) / 6 + (i % 2) * 0.06 });
    }
    // 向こうの山を下りてくる光の列
    const trail = new THREE.CatmullRomCurve3([[8, -13], [-2, -15], [-10, -8], [-5, 0], [-13, 5], [-6, 9], [-12, 14], [-18, 13]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const beads = 90, far = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), glowMat('#ff8a26', 4), beads), q = new THREE.Vector3();
    far.userData.fx = true; far.frustumCulled = false; group.add(far);
    const ty = Array.from({ length: 161 }, (_, i) => { trail.getPoint(i / 160, q); return H(q.x, q.z) + 0.3; });
    let dark01 = 0;
    anim.push((t, w) => {
      const on = w.ball.z > 23 && w.ball.y < 9;
      dark01 += ((on ? 1 : 0) - dark01) * 0.03;
      for (const b of bearers) {
        const k = (b.k + t * 0.018) % 1;
        b.p.rotation.y = along(k, b.side, b.p.position);
        b.p.visible = true; b.f.scale.set((dark01 + 0.001) * 1.6, (dark01 + 0.001) * (2.6 + 0.4 * Math.sin(t * 17 + b.k * 30)), dark01 + 0.001);
      }
      for (let i = 0; i < beads; i++) {
        const k = (i / beads + t * 0.012) % 1; trail.getPoint(k, q);
        tmp.position.set(q.x + Math.sin(i * 7) * 0.25, ty[Math.round(k * 160)], q.z + Math.cos(i * 5) * 0.25); tmp.scale.setScalar(dark01 * (0.17 + 0.05 * Math.sin(t * 9 + i))); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); far.setMatrixAt(i, tmp.matrix);
      }
      far.instanceMatrix.needsUpdate = true;
    });
    // ペンギンも一本たいまつを持つ
    {
      const g = new THREE.Group(); g.add(at(sh(new THREE.CapsuleGeometry(0.17, 0.2, 4, 10), flat('#1f2438', 0.5)), 0, 0.34, 0), at(Sp(0.15, flat('#fbfdff')), 0, 0.29, 0.07), at(sh(new THREE.ConeGeometry(0.05, 0.14, 6).rotateX(Math.PI / 2), flat('#ff8a1f')), 0, 0.52, 0.2));
      for (const x of [-0.07, 0.07]) g.add(at(Sp(0.022, flat('#ffffff'), 4), x, 0.58, 0.15), at(B(0.09, 0.03, 0.55, flat('#d8433a')), x, 0.02, 0.05));
      g.add(at(C(0.015, 0.015, 0.4, wood, 5), 0.24, 0.5, 0.05)); fuse(g);
      const f = flame(); f.position.set(0.24, 0.76, 0.05); g.add(f); g.position.set(9.6, 1, 37.4); g.rotation.y = -2.2; group.add(g);
    }
    // ---- ゴールの広場: たき火と人の輪 ----
    {
      stat.add(at(C(0.55, 0.65, 0.16, flat('#6a6478'), 12), 10.4, 1.06, 33.8));
      for (let i = 0; i < 5; i++) { const log = C(0.07, 0.07, 0.8, dark, 6); log.rotation.set(0.9, i * 1.26, 0, 'YXZ'); stat.add(at(log, 10.4 + Math.sin(i * 1.26) * 0.16, 1.36, 33.8 + Math.cos(i * 1.26) * 0.16)); }
      const fire = [0, 1, 2].map((i) => { const f = flame(); f.scale.set(3 - i * 0.6, 5 - i, 3 - i * 0.6); f.position.set(10.4 + (i - 1) * 0.18, 1.6 + i * 0.1, 33.8); group.add(f); return f; });
      anim.push((t) => fire.forEach((f, i) => { f.scale.y = 5 - i + Math.sin(t * 13 + i * 2) * 1.1; f.rotation.y = t * 2 + i; }));
      for (const [x, z, turn, pose] of [[11.6, 35.6, -1.9, 'wave'], [11.6, 37.2, -2.3, 'torch'], [7, 33.4, 0.2, 'torch'], [9, 33.3, 0.5, 'wave'], [6.4, 37.6, 2.4, 'wave']]) {
        const p = bake(person(['#d8433a', '#e0a03a', '#3f8f6a', '#c2528a', '#2f62c8'][(x + z | 0) % 5], '#f4ead2', pose)); p.rotation.y = turn; group.add(at(p, x, 1, z));
        if (pose === 'torch') { const f = flame(); f.position.set(0.3, 1, 0.12); p.add(f); }
      }
    }
    fuse(stat); group.add(stat);
    // ---- 滑った雪けむりときらめき ----
    {
      const n = 60, puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: lin('#9aa0c8'), emissiveIntensity: 0.4, transparent: true, opacity: 0.7, depthWrite: false }), n), live = [];
      puff.userData.fx = true; puff.frustumCulled = false; group.add(puff);
      let head = 0, lastT = 0, spawn = 0;
      anim.push((t, w) => {
        const dt = Math.min(0.05, t - lastT); lastT = t; const b = w.ball, v = Math.hypot(b.vx, b.vz);
        spawn += dt * Math.max(0, v - 2) * 7;
        while (spawn > 1) { spawn--; if (b.ground && !['slide', 'table', 'court', 'tray'].includes(b.mat)) live[head++ % n] = { x: b.x - b.vx * 0.06 + (r() - 0.5) * 0.3, y: b.y - 0.25, z: b.z - b.vz * 0.06 + (r() - 0.5) * 0.3, a: 0, s: 0.05 + r() * 0.08 }; }
        for (let i = 0; i < n; i++) { const p = live[i]; if (p) p.a += dt; const k = p ? p.a / 0.8 : 1; if (p && k < 1) { tmp.position.set(p.x, p.y + k * 0.45, p.z); tmp.scale.setScalar(p.s * (1 + k * 2) * (1 - k)); } else tmp.scale.setScalar(0); tmp.updateMatrix(); puff.setMatrixAt(i, tmp.matrix); }
        puff.instanceMatrix.needsUpdate = true;
      });
    }
    G = { side: 0, pull: 0, down: 0, lower: 0, painted: '', paintedAt: 0, d0: 1, mine: new THREE.Vector3(), moved: false };
  },
  mood(t, w, env) {
    if (!G) return;
    const dt = Math.min(0.05, env.dt || 0.016), b = w.ball, i = phaseOf(b), P = PHASE[i], k = Math.min(1, dt * 1.5);
    now.sky.forEach((c, n) => c.lerp(col.set(P.sky[n]), k));
    for (const key of ['sun', 'snow', 'haze']) now[key].lerp(col.set(P[key]), k);
    for (const key of ['power', 'env', 'bloom', 'lamp', 'star']) now[key] += (P[key] - now[key]) * k;
    now.az.lerp(tmp.position.set(...P.az), k);
    env.sun.color.copy(now.sun); env.sun.intensity = now.power; env.sun.position.copy(now.az);
    env.scene.environmentIntensity = now.env; env.haze.color.copy(now.haze); env.haze.near = 14; env.haze.far = 75; env.bloom.strength = now.bloom;
    WINDOW.emissiveIntensity = now.lamp;
    for (const m of TINT) m.color.copy(now.snow);
    const bg = env.scene.background?.image;
    if (bg?.width === 1536 && bg.getContext) {
      const key = now.sky.map((c) => c.getHexString()).join() + now.star.toFixed(1);
      if (key !== G.painted && Math.abs(t - G.paintedAt) > 0.12) { paintSky(bg.getContext('2d'), bg.width, bg.height); env.scene.background.needsUpdate = true; G.painted = key; G.paintedAt = t; }
    }
    // 大ジャンプは大きく引いて下を見せ、夜の坂は少し引く
    const jump = b.z > 17 && b.z < 24 && b.x < 1 && b.x > -20 && b.y > 5.5, nightRun = i === 6;
    G.side += ((jump ? 0.55 : 0) - G.side) * Math.min(1, dt * 1.4);
    G.pull += ((jump ? -0.58 : nightRun ? 0.18 : b.y > 18 ? 0.25 : 0) - G.pull) * Math.min(1, dt * 1.8);
    G.lower += ((jump ? 0.62 : nightRun ? 0.6 : 0) - G.lower) * Math.min(1, dt * 1.5);
    G.down += ((jump ? 1.1 : nightRun ? 1.3 : 0) - G.down) * Math.min(1, dt * 1.6);
    if (Math.abs(G.pull) > 0.003 || G.lower > 0.003 || G.moved) {
      const c = env.camera;
      if (c.position.distanceToSquared(G.mine) > 1e-6) G.d0 = c.position.length();
      tmp.position.set(0, G.down, 0);
      c.position.set(1, 0.98 - G.lower, 1 - G.side).setLength(G.d0 * (1 + G.pull)).add(tmp.position); c.lookAt(tmp.position); G.mine.copy(c.position);
      c.far = G.d0 * 2.4 + 110; c.updateProjectionMatrix(); G.moved = Math.abs(G.pull) > 0.003 || G.lower > 0.003;
    }
  },
};
