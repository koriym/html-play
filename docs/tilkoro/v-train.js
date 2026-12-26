// 面「蒸気機関車の旅」の見た目。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng, shade, box, cyl } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// 子供部屋で遊ぶ鉄道のおもちゃの色
const C = { red: '#c0392b', dred: '#7a241c', green: '#2f7d5b', dgreen: '#1d4d3d', blue: '#2d5f9e', yellow: '#f0b429', cream: '#f4e8cc', wood: '#b9793f', dwood: '#6f4526', iron: '#2c2f38', steel: '#8b94a3', gold: '#e0a63c', brick: '#b0553a', white: '#f4f7ff', coal: '#16161c', rock: '#5b5560', leaf: '#4f9a4a', dleaf: '#2e6b4c', straw: '#e3b84e' };

// ───── まとめ描き。色ちがいの部品を材質ごとに 1 回の描画にする
function paintGeo(g, c) {
  const col = lin(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const MATS = {};
const mat = (k) => MATS[k] || (MATS[k] = {
  paint: () => phys({ vertexColors: true, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
  iron: () => phys({ vertexColors: true, roughness: 0.34, metalness: 0.75 }),
  soft: () => phys({ vertexColors: true, roughness: 0.92 }),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.4, 2.4, 2.4) }),
  glass: () => phys({ vertexColors: true, roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false }),
}[k]());
const place = (g, p, r, s) => {
  if (s) g.scale(...(typeof s === 'number' ? [s, s, s] : s));
  if (r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)));
  g.translate(...p); return g;
};
class Batch {
  constructor() { this.q = {}; }
  add(g, c, k = 'paint') { if (g.index) g = g.toNonIndexed(); (this.q[k] ||= []).push(paintGeo(g, c)); return this; }
  box(w, h, d, p, c, k, r) { return this.add(place(new THREE.BoxGeometry(w, h, d), p, r), c, k); }
  cyl(r0, r1, h, p, c, k, r, n = 12, open = false) { return this.add(place(new THREE.CylinderGeometry(r0, r1, h, n, 1, open), p, r), c, k); }
  cone(r, h, p, c, k, n = 8, r2) { return this.add(place(new THREE.ConeGeometry(r, h, n), p, r2), c, k); }
  ball(r, p, c, k, s, n = 8) { return this.add(place(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), p, null, s), c, k); }
  torus(r, t, p, c, k, rot, arc = TAU, n = 20) { return this.add(place(new THREE.TorusGeometry(r, t, 6, n, arc), p, rot), c, k); }
  beam(a, b, t, c, k = 'iron') {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.BoxGeometry(t, d.length(), t);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return this.add(g, c, k);
  }
  mesh(cast = true) {
    const o = new THREE.Group();
    for (const [k, list] of Object.entries(this.q)) {
      const m = new THREE.Mesh(mergeGeometries(list), mat(k)); m.receiveShadow = true; m.castShadow = cast && k !== 'glass' && k !== 'glow';
      if (k === 'glass') m.userData.fx = true;
      o.add(m);
    }
    return o;
  }
}
const batch = () => new Batch();
// 同じ形をたくさん置く
function many(b, list, cast = false) {
  const o = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const part of b.mesh(cast).children) {
    const im = new THREE.InstancedMesh(part.geometry, part.material, list.length); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false;
    list.forEach((it, i) => { q.setFromEuler(e.set(0, it.ry || 0, 0)); s.setScalar(it.s || 1); im.setMatrixAt(i, M.compose(p.set(...it.p), q, s)); });
    o.add(im);
  }
  return o;
}

// ───── 床の絵。色は絵に描き、頂点の色は白に近づけておく
const pic = {};
const paint = (name, draw, size = 512) => pic[name] || (pic[name] = canvasTex(size, (g, s) => draw(g, s, rng(name.length * 733 + 11))));
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const q = a + r() * b; g.fillRect(r() * s, r() * s, q, q); } };
const planks = (base, line, grain) => (g, s, r) => {
  const h = s / 8;
  for (let j = 0; j < 8; j++) {
    g.fillStyle = base[j % base.length]; g.fillRect(0, j * h, s, h);
    for (let k = 0; k < 26; k++) { g.strokeStyle = grain; g.lineWidth = 1 + r() * 2; const x = r() * s, y = j * h + r() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y + 4, x + 60, y - 4, x + 100 + r() * 60, y); g.stroke(); }
    g.fillStyle = line; g.fillRect(0, j * h, s, 4); const x = r() * s; g.fillRect(x, j * h, 4, h);
    for (const dx of [-12, 16]) { g.beginPath(); g.arc((x + dx + s) % s, j * h + h / 2, 3, 0, TAU); g.fill(); }
  }
};
const tiles = (cols, line, n) => (g, s, r) => {
  const h = s / n;
  g.fillStyle = line; g.fillRect(0, 0, s, s);
  for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.roundRect((i + (j & 1) / 2) * h + 3, j * h + 3, h - 6, h - 6, 9); g.fill(); }
  speck(g, s, r, 900, ['rgba(255,255,255,.18)', 'rgba(60,40,30,.14)'], 2, 3);
};
const PIC = {
  station: tiles(['#e7d3ad', '#d9be93', '#efe0bf', '#cfa984'], '#8d6f55', 8),
  wall: (g, s, r) => { planks(['#9c6a40', '#8a5a36'], '#3d2718', 'rgba(60,30,10,.35)')(g, s, r); g.fillStyle = '#d9a03c'; for (let x = 0; x < s; x += s / 4) g.fillRect(x, 0, 8, s); },
  straw: (g, s, r) => { planks(['#c4874a', '#b77a40'], '#6a4222', 'rgba(90,50,20,.3)')(g, s, r); for (let i = 0; i < 1100; i++) { const x = r() * s, y = r() * s, a = r() * TAU, l = 8 + r() * 24; g.strokeStyle = ['#ffe27a', '#e9b93d', '#fff0a8'][i % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } },
  table: (g, s) => {
    const h = s / 4;
    for (let j = 0; j < 4; j++) {
      const q = g.createLinearGradient(0, j * h, 0, (j + 1) * h); for (const [k, c] of [[0, '#4a2a14'], [0.25, '#a86a34'], [0.5, '#d99a57'], [0.75, '#a86a34'], [1, '#3c200e']]) q.addColorStop(k, c);
      g.fillStyle = q; g.fillRect(0, j * h, s, h); g.strokeStyle = 'rgba(70,36,14,.55)'; g.lineWidth = 3;
      for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(k * 61 + j * 23, j * h + 22 + (k * 37) % 70); g.lineTo(k * 61 + j * 23 + 44, j * h + 24 + (k * 37) % 70); g.stroke(); }
    }
    g.fillStyle = '#e8e2d4'; g.fillRect(s * 0.12, 0, 12, s); g.fillRect(s * 0.86, 0, 12, s);
  },
  lawn: (g, s, r) => { planks(['#4f9a6a', '#3f8a5c'], '#1c4a32', 'rgba(10,60,30,.3)')(g, s, r); speck(g, s, r, 34, ['#e2483d', '#ffb02e', '#ffe35a'], 7, 8); },
  parlor: (g, s, r) => { planks(['#b9473a', '#a63c31'], '#531810', 'rgba(70,10,0,.3)')(g, s, r); for (let k = 0; k < 7; k++) { g.save(); g.translate(r() * s, r() * s); g.rotate(r() * TAU); g.fillStyle = '#fdf4dc'; g.fillRect(-26, -17, 52, 34); g.strokeStyle = '#b88a50'; g.lineWidth = 2; g.beginPath(); g.moveTo(-26, -17); g.lineTo(0, 4); g.lineTo(26, -17); g.stroke(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(0, 3, 6, 0, TAU); g.fill(); g.restore(); } },
  court: tiles(['#b9624a', '#a85540', '#c67258'], '#5e342a', 6),
  tower: planks(['#c89a62', '#b98850', '#d4a86e'], '#4e3218', 'rgba(80,40,10,.3)'),
  chute: (g, s, r) => { planks(['#6f8f8a', '#5f8180'], '#274446', 'rgba(20,50,50,.35)')(g, s, r); speck(g, s, r, 260, ['rgba(190,235,255,.55)'], 2, 6); },
  sweets: (g, s, r) => { g.fillStyle = '#4a4550'; g.fillRect(0, 0, s, s); speck(g, s, r, 2600, ['#6b6572', '#37333d', '#7d7480', '#59505a'], 4, 9); g.fillStyle = '#6a4a30'; for (let y = 10; y < s; y += 64) g.fillRect(40, y, s - 80, 22); g.fillStyle = '#aab2c0'; g.fillRect(100, 0, 12, s); g.fillRect(s - 112, 0, 12, s); },
  snow: (g, s, r) => { g.fillStyle = '#c9d6f4'; g.fillRect(0, 0, s, s); speck(g, s, r, 2600, ['#b4c4ec', '#e8efff', '#a9bae6'], 2, 7); for (let k = 0; k < 9; k++) { const x = r() * s, y = r() * s; g.fillStyle = '#c3d1ef'; for (const d of [0, 1]) { g.beginPath(); g.ellipse(x + d * 14, y + d * 22, 5, 8, 0.5, 0, TAU); g.fill(); } } },
  bed: (g, s, r) => { tiles(['#8f8a96', '#a29aa4', '#7d7886'], '#565064', 8)(g, s, r); for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(240,246,255,${0.25 + r() * 0.5})`; g.beginPath(); g.arc(r() * s, r() * s, 6 + r() * 22, 0, TAU); g.fill(); } },
};
const FLOOR = { main: 'station' };
const floorMat = (name) => {
  const n = PIC[FLOOR[name] || name] ? FLOOR[name] || name : 'station', map = paint(n, PIC[n]);
  return MATS['f:' + n] || (MATS['f:' + n] = phys({ map, bumpMap: map, bumpScale: 1.4, vertexColors: true, roughness: n === 'snow' ? 0.75 : n === 'chute' ? 0.18 : 0.55, clearcoat: n === 'chute' ? 1 : 0.2, sheen: n === 'snow' ? 0.6 : 0 }));
};

// ───── 車体や石積みの側面
const sideMat = (name) => {
  if (name === 'snow' || name === 'bed') return MATS.sSnow || (MATS.sSnow = phys({ map: paint('sSnow', tiles(['#c7d3ee', '#b7c4e4', '#d8e2f6'], '#8390b8', 6)), roughness: 0.7, side: THREE.DoubleSide }));
  if (name === 'court') return MATS.sStone || (MATS.sStone = phys({ map: paint('sStone', tiles(['#8d93a3', '#7b8193', '#a3a7b2', '#848a86'], '#4a4c5c', 4)), roughness: 0.85, side: THREE.DoubleSide }));
  if (name === 'tower') return MATS.sTimber || (MATS.sTimber = phys({ map: paint('sTimber', planks(['#8a5a30', '#734722'], 'rgba(30,14,4,.8)', 'rgba(255,225,180,.25)')), roughness: 0.7, side: THREE.DoubleSide }));
  if (name === 'station') return MATS.sBrick || (MATS.sBrick = phys({ map: paint('sBrick', tiles(['#b0553a', '#9c4630', '#c2684a', '#a4503a'], '#e9d9b8', 8)), roughness: 0.75, side: THREE.DoubleSide }));
  if (name === 'sweets') return MATS.sRock || (MATS.sRock = phys({ map: paint('sweets', PIC.sweets), roughness: 0.9, side: THREE.DoubleSide }));
  const c = { straw: ['#e0a02c', '#c98a1c'], table: ['#2f6f9e', '#275d86'], lawn: ['#2f7d5b', '#276a4c'], parlor: ['#a9342a', '#942b23'] }[name] || ['#6f4526', '#5d381f'];
  const k = 's:' + name;
  return MATS[k] || (MATS[k] = phys({ map: paint(k, (g, s, r) => { planks(c, 'rgba(20,10,5,.7)', 'rgba(255,230,190,.18)')(g, s, r); g.fillStyle = '#e0a63c'; g.fillRect(0, 0, s, 14); g.fillRect(0, s / 2, s, 8); }), roughness: 0.5, clearcoat: 0.4, side: THREE.DoubleSide }));
};

// ───── 仕掛け
const squash = (m, w) => { const a = w.t - m.hit; return m.hit && a >= 0 && a < 0.6 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; };
const WALLS = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
function tray(m, kit) {
  const g = new THREE.Group(), base = batch(), hw = m.hw, hd = m.hd, walls = {};
  const look = { crane: [C.dred, C.gold, C.cream], handcar: [C.dgreen, C.gold, C.wood], tank: [C.blue, C.steel, C.tower || C.wood] }[m.skin];
  base.box(hw * 2, 0.14, hd * 2, [0, -0.07, 0], look[2]);
  for (const s of [-1, 1]) { base.box(hw * 2 + 0.12, 0.2, 0.12, [0, -0.14, s * hd], look[0]); base.box(0.12, 0.2, hd * 2, [s * hw, -0.14, 0], look[0]); }
  if (m.skin === 'crane') for (let i = -2; i <= 2; i++) base.box(hw * 2 - 0.2, 0.012, 0.05, [0, 0.006, i * 0.36], C.gold, 'iron');
  g.add(base.mesh());
  for (const [k, [x, z]] of Object.entries(WALLS)) {
    const b = batch(), along = x ? 'z' : 'x', len = (x ? hd : hw) * 2;
    for (let i = 0; i <= 5; i++) { const t = -len / 2 + i * len / 5; b.box(0.07, 0.5, 0.07, along === 'x' ? [t, 0.25, z * hd] : [x * hw, 0.25, t], look[1], 'iron'); }
    b.box(along === 'x' ? len : 0.1, 0.09, along === 'x' ? 0.1 : len, [x * hw, 0.52, z * hd], look[0]);
    walls[k] = b.mesh(); g.add(walls[k]);
  }
  if (m.skin === 'crane') {
    // 吊り綱と、荷を運ぶ腕
    const top = batch();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) top.beam([sx * hw, 0.5, sz * hd], [0, 3, 0], 0.045, C.steel);
    top.torus(0.18, 0.05, [0, 3.14, 0], C.gold, 'iron'); top.box(0.5, 0.3, 0.5, [0, 3.45, 0], C.yellow); top.beam([0, 3.4, 0], [0, 4.3, 0], 0.07, C.iron);
    g.add(top.mesh());
    const jib = batch();
    jib.beam([5.5, 0, -10.2], [5.5, 18.6, -10.2], 0.5, C.yellow, 'paint').box(2.2, 0.6, 2.2, [5.5, 0.3, -10.2], C.iron, 'iron').box(1.2, 1.1, 1.2, [5.5, 18.8, -10.2], C.red);
    for (let y = 1; y < 18; y += 1.4) jib.beam([5.2, y, -10.2], [5.8, y + 1.2, -10.2], 0.08, C.iron);
    jib.beam([5.5, 19.2, -10.2], [-7, 18.4, -7.2], 0.26, C.yellow, 'paint').beam([5.5, 20.8, -10.2], [-7, 18.6, -7.2], 0.06, C.iron).beam([5.5, 18.8, -10.2], [5.5, 20.8, -10.2], 0.3, C.yellow, 'paint');
    kit.base.add(jib.mesh());
  } else if (m.skin === 'handcar') {
    const under = batch(), lever = batch(), o = new THREE.Group();
    for (const sx of [-0.65, 0.65]) for (const sz of [-1.06, 1.06]) under.torus(0.34, 0.07, [sx, -0.42, sz], C.red).cyl(0.07, 0.07, 0.16, [sx, -0.42, sz], C.gold, 'iron', [Math.PI / 2, 0, 0]);
    under.box(0.14, 1.1, 0.14, [0, 0.4, -1.25], C.iron, 'iron').box(0.3, 0.12, 0.3, [0, -0.1, -1.25], C.iron, 'iron');
    lever.box(1.5, 0.09, 0.09, [0, 0, 0], C.gold, 'iron').box(0.1, 0.1, 0.45, [-0.75, 0, 0], C.dwood).box(0.1, 0.1, 0.45, [0.75, 0, 0], C.dwood);
    o.add(lever.mesh()); o.position.set(0, 0.95, -1.25); g.add(under.mesh(), o);
    kit.anim.push(() => { o.rotation.z = Math.sin(m.s * TAU * 5) * 0.4; });
  } else {
    const under = batch();
    under.cyl(0.22, 0.28, 5.4, [0, -2.9, 0], C.steel, 'iron'); for (let y = -5; y < 0; y += 1.1) under.torus(0.3, 0.05, [0, y, 0], C.gold, 'iron', [Math.PI / 2, 0, 0]);
    g.add(under.mesh());
  }
  kit.anim.push((t, w) => { g.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].visible = !m.open.includes(k); });
  g.position.set(m.px, m.py, m.pz); return g;
}
function turntable(m, kit) {
  const g = new THREE.Group(), o = new THREE.Group(), b = batch(), r = m.r;
  b.cyl(r, r, 0.14, [0, -0.072, 0], '#8a6238', 'paint', null, 48);
  b.box(r * 2, 0.02, 1.7, [0, -0.006, 0], C.wood);
  for (let x = -r + 0.2; x < r; x += 0.42) b.box(0.18, 0.02, 1.62, [x, 0.0, 0], C.dwood);
  for (const z of [-0.55, 0.55]) b.box(r * 2 - 0.1, 0.035, 0.1, [0, 0.015, z], C.steel, 'iron');
  b.torus(r - 0.05, 0.07, [0, -0.02, 0], C.gold, 'iron', [Math.PI / 2, 0, 0], TAU, 64);
  for (const s of [-1, 1]) b.box(0.3, 0.1, 0.5, [s * (r - 0.25), 0.04, 0], C.red).cyl(0.1, 0.1, 0.3, [s * (r - 0.25), 0.2, 0.85], C.iron, 'iron').ball(0.13, [s * (r - 0.25), 0.42, 0.85], s > 0 ? '#ff5a3c' : '#6dff9c', 'glow');
  b.box(r * 2 - 0.3, 0.55, 1.5, [0, -0.45, 0], C.iron, 'iron').cyl(0.5, 0.7, 2, [0, -1.6, 0], C.iron, 'iron');
  o.add(b.mesh()); g.add(o); g.position.set(m.x, m.y, m.z);
  const pit = batch();
  pit.torus(r + 0.32, 0.18, [0, -0.62, 0], '#8c8494', 'paint', [Math.PI / 2, 0, 0], TAU, 64);
  pit.cyl(r + 0.45, r + 0.45, 8.4, [0, -4.8, 0], '#6d6272', 'soft', null, 48, true).cyl(r + 0.4, r + 0.4, 0.2, [0, -1.25, 0], '#453c48', 'soft', null, 48);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; pit.box(0.16, 0.08, 0.6, [Math.cos(a) * (r - 0.15), -1.1, Math.sin(a) * (r - 0.15)], C.dwood, 'paint', [0, Math.PI / 2 - a, 0]); }
  g.add(pit.mesh(false));
  kit.anim.push(() => { o.rotation.y = m.yaw; }); return g;
}
// ラッセル車。回る羽根で玉を峠の向こうへ打ち出す
function plow(m, kit) {
  const g = new THREE.Group(), pad = batch(), car = batch(), fan = batch(), move = new THREE.Group(), rotor = new THREE.Group();
  pad.cyl(m.r, m.r, 0.03, [0, 0.016, 0], C.iron, 'iron', null, 40).torus(m.r * 0.92, 0.05, [0, 0.04, 0], C.yellow, 'glow', [Math.PI / 2, 0, 0]).torus(m.r * 0.55, 0.03, [0, 0.04, 0], '#ff7a2a', 'glow', [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) pad.box(0.42, 0.02, 0.1, [-0.45 + i * 0.36, 0.045, s * 0.14], '#ffd23d', 'glow', [0, s * 0.7, 0]);
  car.box(2.2, 1.5, 1.9, [2.5, 0.85, 0], C.red).box(2.4, 0.18, 2.1, [2.5, 1.68, 0], C.white, 'soft').box(0.5, 0.45, 1.6, [1.75, 2.0, 0], C.iron, 'iron').cyl(0.2, 0.26, 0.7, [2.8, 2.1, 0], C.iron, 'iron');
  for (const z of [-0.6, 0, 0.6]) car.box(0.04, 0.42, 0.36, [1.38, 1.15, z], '#ffd070', 'glow');
  for (const x of [1.8, 2.5, 3.2]) for (const z of [-1, 1]) car.torus(0.3, 0.08, [x, 0.22, z], C.iron, 'iron');
  car.cyl(0.62, 0.62, 1.3, [1.95, 1.02, 0], C.dgreen, 'paint', [0, 0, Math.PI / 2], 24).torus(0.64, 0.06, [1.65, 1.02, 0], C.gold, 'iron', [0, Math.PI / 2, 0]).torus(0.64, 0.06, [2.3, 1.02, 0], C.gold, 'iron', [0, Math.PI / 2, 0]);
  car.box(1.2, 1.1, 2, [3.15, 2.1, 0], C.red).box(1.45, 0.16, 2.3, [3.15, 2.72, 0], C.dgreen).box(1.3, 0.14, 2.1, [3.15, 2.86, 0], C.white, 'soft').ball(0.2, [2.5, 2.35, 0], '#fff0b0', 'glow');
  for (const z of [-0.55, 0.05]) car.box(0.04, 0.55, 0.4, [2.53, 2.12, z + 0.25], '#ffd070', 'glow');
  for (const z of [-1.02, 1.02]) car.box(0.7, 0.55, 0.04, [3.15, 2.15, z], '#ffd070', 'glow').box(3.4, 0.12, 0.06, [2.55, 0.62, z * 0.96], C.gold, 'iron').box(1.3, 0.5, 0.1, [1.35, 0.3, z * 1.12], C.yellow, 'paint', [0, z > 0 ? -0.45 : 0.45, 0]);
  // 打ち出す雪かき板
  car.box(0.16, 0.55, 1.5, [1.15, 0.35, 0], C.yellow, 'paint', [0, 0, 0.35]);
  for (let i = 0; i < 8; i++) fan.box(0.1, 0.6, 0.22, [0, Math.cos(i / 8 * TAU) * 0.42, Math.sin(i / 8 * TAU) * 0.42], i & 1 ? C.yellow : C.cream, 'paint', [i / 8 * TAU, 0, 0]);
  fan.torus(0.78, 0.09, [0, 0, 0], C.iron, 'iron', [0, Math.PI / 2, 0]).ball(0.17, [-0.08, 0, 0], C.gold, 'iron');
  rotor.add(fan.mesh()); rotor.position.set(1.26, 1.02, 0); move.add(car.mesh(), rotor);
  g.add(pad.mesh(false), move); g.position.set(m.x, m.y, m.z);
  let spin = 0;
  move.scale.setScalar(1.45);
  kit.anim.push((t, w) => { const a = w.t - m.hit, on = m.hit && a < 1.4; spin += on ? 0.55 : 0.02; rotor.rotation.x = spin; move.position.x = -0.6 - (on ? Math.sin(clamp(a / 0.5, 0, 1) * Math.PI) * 0.75 : 0); });
  return g;
}
const FIGURE = {
  trunk(b, r, h) { b.box(r * 1.9, h * 0.62, r * 1.5, [0, h * 0.31, 0], C.wood).box(r * 1.5, h * 0.4, r * 1.2, [0.04, h * 0.82, 0], C.dred).torus(0.1, 0.025, [0.04, h * 1.04, 0], C.gold, 'iron', null, Math.PI); for (const s of [-1, 1]) b.box(0.07, h * 0.64, r * 1.54, [s * r * 0.6, h * 0.32, 0], C.gold, 'iron'); },
  hay(b, r, h) { b.cyl(r, r, h, [0, h / 2, 0], C.straw, 'soft').torus(r * 1.01, 0.035, [0, h * 0.28, 0], C.dred, 'paint', [Math.PI / 2, 0, 0]).torus(r * 1.01, 0.035, [0, h * 0.72, 0], C.dred, 'paint', [Math.PI / 2, 0, 0]); for (let i = 0; i < 14; i++) { const a = i * 2.4; b.beam([Math.cos(a) * r * 0.6, h, Math.sin(a) * r * 0.6], [Math.cos(a) * r * 0.9, h + 0.14, Math.sin(a) * r * 0.9], 0.03, '#ffe27a', 'soft'); } },
  fruit(b, r, h) { b.ball(r * 1.15, [0, r * 1.1, 0], r > 0.31 ? '#e2483d' : '#ffa62b', 'paint', [1, 0.94, 1], 18).cyl(0.03, 0.04, 0.18, [0, r * 2.2, 0], C.dwood).ball(0.13, [0.12, r * 2.2, 0], C.leaf, 'paint', [1.2, 0.25, 0.7]); },
  sack(b, r, h) { b.ball(r * 1.1, [0, r, 0], '#d8c08a', 'soft', [1, 1.05, 1], 16).cyl(r * 0.3, r * 0.55, 0.22, [0, r * 2.05, 0], '#d8c08a', 'soft').torus(r * 0.34, 0.04, [0, r * 2.0, 0], C.red, 'paint', [Math.PI / 2, 0, 0]).box(0.34, 0.24, 0.03, [0, r, r * 1.12], C.cream).box(0.1, 0.1, 0.04, [0, r, r * 1.13], C.red); },
  crate(b, r, h) { b.box(r * 1.7, h, r * 1.7, [0, h / 2, 0], C.wood); for (const s of [-1, 1]) { b.box(r * 1.76, 0.08, 0.08, [0, h - 0.04, s * r * 0.85], C.dwood).box(0.08, 0.08, r * 1.76, [s * r * 0.85, h - 0.04, 0], C.dwood); b.beam([-r * 0.8, 0.05, s * r * 0.87], [r * 0.8, h - 0.05, s * r * 0.87], 0.07, C.dwood, 'paint'); } b.ball(0.14, [0.08, h + 0.08, 0.05], '#e2483d').ball(0.13, [-0.14, h + 0.07, -0.08], '#ffd23d'); },
  coal(b, r, h) { b.box(r * 2, h * 0.55, r * 1.5, [0, h * 0.45, 0], C.iron, 'iron').box(r * 2.1, 0.08, r * 1.6, [0, h * 0.74, 0], C.gold, 'iron'); for (let i = 0; i < 9; i++) b.add(place(new THREE.DodecahedronGeometry(0.15), [((i % 3) - 1) * 0.24, h * 0.8 + (i & 1) * 0.08, (Math.floor(i / 3) - 1) * 0.18], [i, i * 2, 0]), C.coal, 'iron'); for (const x of [-r * 0.6, r * 0.6]) for (const z of [-r * 0.8, r * 0.8]) b.torus(0.13, 0.05, [x, 0.14, z], C.steel, 'iron'); b.ball(0.08, [0, h * 0.5, r * 0.8], '#ffb347', 'glow'); },
  snowman(b, r, h) { b.ball(r, [0, r * 0.9, 0], C.white, 'soft', null, 18).ball(r * 0.66, [0, r * 2.15, 0], C.white, 'soft', null, 16).cyl(r * 0.5, r * 0.5, 0.2, [0, r * 2.75, 0], C.red).cyl(r * 0.72, r * 0.72, 0.05, [0, r * 2.63, 0], C.red).box(0.2, 0.12, 0.02, [0.05, r * 2.78, r * 0.5], C.cream).torus(r * 0.6, 0.07, [0, r * 1.62, 0], C.green, 'soft', [Math.PI / 2, 0, 0]).cone(0.06, 0.26, [0.06, r * 2.16, r * 0.72], '#ff8a2a', 'paint', 8, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) b.ball(0.04, [s * 0.11, r * 2.34, r * 0.6], C.coal); },
};
function figure(m, kit) {
  const b = batch(); FIGURE[m.skin](b, m.r, m.tall); const o = b.mesh();
  kit.anim.push((t, w) => { const k = squash(m, w); o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  o.position.set(m.px, m.py, m.pz); return o;
}

// ───── 地面。場所ごとに色を塗り分ける
const GX = -100, GZ = -110, GS = 170;
function groundTex() {
  return paint('ground', (g, s, r) => {
    const P = (x, z) => [(x - GX) / GS * s, (z - GZ) / GS * s], L = (v) => v / GS * s;
    const blob = (x, z, rad, col) => { const [px, pz] = P(x, z), q = g.createRadialGradient(px, pz, 0, px, pz, L(rad)); q.addColorStop(0, col); q.addColorStop(0.6, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(px - L(rad), pz - L(rad), L(rad) * 2, L(rad) * 2); };
    g.fillStyle = '#7fae52'; g.fillRect(0, 0, s, s);
    // 畑のつぎはぎ
    for (let j = 0; j < 26; j++) for (let i = 0; i < 20; i++) { g.fillStyle = ['#8fbc58', '#a9c95c', '#e0c45a', '#6f9f4a', '#c99a54', '#9dbb6a'][Math.floor(r() * 6)]; const [px, pz] = P(-50 + i * 4.6 + r(), -20 + j * 3.4); g.fillRect(px, pz, L(4.3), L(3.1)); g.strokeStyle = 'rgba(60,90,30,.28)'; g.lineWidth = 2; for (let k = 4; k < L(3.1); k += 9) { g.beginPath(); g.moveTo(px, pz + k); g.lineTo(px + L(4.3), pz + k); g.stroke(); } }
    // 朝の町の石畳
    for (let k = 0; k < 40; k++) blob(-8 + r() * 26, 36 + r() * 12, 6, 'rgba(190,160,130,.9)');
    for (let i = 0; i < 1600; i++) { const [px, pz] = P(-12 + r() * 34, 31 + r() * 20); g.fillStyle = r() < 0.5 ? '#a98d72' : '#d8c3a0'; g.fillRect(px, pz, L(0.7), L(0.45)); }
    // 転車台の石炭がら
    for (let k = 0; k < 26; k++) blob(-16 + r() * 16, -20 + r() * 14, 4.5, 'rgba(104,90,92,.95)');
    // 夕方の谷と川
    for (let k = 0; k < 90; k++) blob(-34 + r() * 16, -45 + r() * 75, 4, r() < 0.5 ? 'rgba(160,120,70,.8)' : 'rgba(120,124,60,.8)');
    for (const [w, c] of [[8.4, '#d9bd84'], [6.6, '#3f7fa8'], [4, '#2f6a98']]) { g.strokeStyle = c; g.lineWidth = L(w); g.lineCap = 'round'; g.beginPath(); g.moveTo(...P(-22, 50)); g.bezierCurveTo(...P(-30, 10), ...P(-20, -20), ...P(-27, -62)); g.stroke(); }
    // 岩山のふもとと、雪の野原
    for (let k = 0; k < 60; k++) blob(-52 + r() * 18, -38 + r() * 24, 5, 'rgba(100,92,106,.92)');
    for (let k = 0; k < 340; k++) blob(-100 + r() * 70, -110 + r() * 72, 7, 'rgba(214,226,250,.95)');
    for (let k = 0; k < 120; k++) blob(-38 + r() * 34, -104 + r() * 62, 6, 'rgba(214,226,250,.95)');
    for (let k = 0; k < 110; k++) blob(-60 + r() * 22, -40 + r() * 8, 3, 'rgba(206,218,244,.8)');
    speck(g, s, r, 14000, ['rgba(255,255,255,.13)', 'rgba(30,30,40,.12)'], 2, 3);
  }, 2048);
}

// ───── 景色
function station(put) {
  const b = batch(), clockHands = new THREE.Group();
  // 駅舎は奥 (-x) に。窓あかりと時計塔
  b.box(4, 9, 9, [-3.2, 4.5, 33.5], '#c2684a').box(4.4, 0.35, 9.4, [-3.2, 9.15, 33.5], C.cream).cone(3.4, 2.2, [-3.2, 10.4, 31.2], C.dgreen, 'paint', 4, [0, Math.PI / 4, 0]).cone(3.4, 2.2, [-3.2, 10.4, 35.8], C.dgreen, 'paint', 4, [0, Math.PI / 4, 0]);
  for (let z = 30; z <= 37; z += 1.75) for (const y of [2.4, 5, 7.6]) b.box(0.06, 1.4, 0.9, [-1.18, y, z], '#ffd58a', 'glow').box(0.1, 0.16, 1.1, [-1.16, y + 0.8, z], C.cream).box(0.08, 1.4, 0.07, [-1.14, y, z], C.dgreen);
  b.box(2.6, 13, 2.6, [-3.6, 6.5, 27.6], '#b0553a').box(3, 0.3, 3, [-3.6, 13.1, 27.6], C.cream).cone(2.3, 2.8, [-3.6, 14.6, 27.6], C.dgreen, 'paint', 4, [0, Math.PI / 4, 0]).ball(0.22, [-3.6, 16.2, 27.6], C.gold, 'iron');
  for (const [p, ry] of [[[-2.27, 10.9, 27.6], Math.PI / 2], [[-3.6, 10.9, 28.93], 0]]) b.cyl(0.95, 0.95, 0.06, p, C.cream, 'paint', [Math.PI / 2, 0, -ry], 32).torus(0.95, 0.08, p, C.gold, 'iron', [0, ry, 0]);
  // ガラス屋根の骨組み。玉が隠れないよう奥の半分だけ
  const R = 4.6;
  for (let z = 29.8; z <= 37.4; z += 1.5) {
    b.beam([-0.9, 0, z], [-0.9, 8.4, z], 0.16, C.dgreen);
    let p = [-0.9, 8.4, z];
    for (let i = 1; i <= 8; i++) { const a = i / 8 * 1.25, q = [-0.9 + (1 - Math.cos(a)) * R, 8.4 + Math.sin(a) * 2.6, z]; b.beam(p, q, 0.09, C.dgreen); if (i <= 6 && z < 36.5) b.beam([p[0], p[1], p[2] + 0.75], [q[0], q[1], q[2] + 0.75], 0.04, C.dgreen); p = q; }
    b.torus(0.45, 0.04, [-0.4, 7.9, z], C.gold, 'iron', null, TAU, 20);
    if (z < 36) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 8 * 1.25; b.box(0.72, 0.03, 1.4, [-0.9 + (1 - Math.cos(a)) * R, 8.4 + Math.sin(a) * 2.6, z + 0.75], '#bfe6ff', 'glass', [0, 0, Math.atan2(2.6 * Math.cos(a), R * Math.sin(a))]); }
  }
  // ホームの灯り、長いす、荷物の列、旗
  for (const [x, z] of [[0.3, 30.4], [0.3, 36.6], [8.7, 36.6]]) b.cyl(0.06, 0.09, 2.6, [x, 7.3, z], C.iron, 'iron').ball(0.2, [x, 8.75, z], '#ffe6a8', 'glow').cone(0.28, 0.2, [x, 9.0, z], C.dgreen);
  b.box(0.5, 0.1, 2, [0.5, 6.4, 33.5], C.wood).box(0.1, 0.5, 2, [0.25, 6.7, 33.5], C.wood).box(0.1, 0.4, 0.1, [0.5, 6.2, 32.7], C.iron, 'iron').box(0.1, 0.4, 0.1, [0.5, 6.2, 34.3], C.iron, 'iron');
  const r = rng(91);
  for (let i = 0; i < 26; i++) { const x = 9.5 + (i % 2) * 0.9 + r() * 0.2, z = 30.4 + Math.floor(i / 2) * 0.55, y = 5.4, c = [C.dred, C.blue, C.green, C.wood, C.yellow, '#d8c08a'][i % 6]; if (i % 5 === 2) b.ball(0.42, [x, y, z], '#d8c08a', 'soft'); else b.box(0.75, 0.5 + r() * 0.5, 0.5, [x, y, z], c); }
  b.box(2.2, 0.25, 7.6, [9.9, 4.9, 33.4], C.dwood);
  for (let z = 30; z < 37; z += 1.2) b.beam([10.8, 0, z], [10.8, 4.9, z], 0.18, C.dwood, 'paint');
  // 屋根から下がる旗
  for (let i = 0; i < 9; i++) b.cone(0.16, 0.34, [-0.55, 7.5 - Math.sin(i / 8 * Math.PI) * 0.35, 30.2 + i * 0.85], [C.red, C.yellow, C.blue, C.green][i % 4], 'paint', 3, [Math.PI, 0, 0]);
  put.add(b.mesh());
  // 針が逆に回る時計
  for (const [p, ry] of [[[-2.2, 10.9, 27.6], Math.PI / 2], [[-3.6, 10.9, 29], 0]]) {
    const o = new THREE.Group(), h = batch().box(0.07, 0.5, 0.03, [0, 0.24, 0], C.coal).mesh(false), mm = batch().box(0.045, 0.78, 0.03, [0, 0.36, 0.02], C.red).mesh(false);
    o.add(h, mm); o.position.set(...p); o.rotation.y = ry; put.add(o); clockHands.userData.list = [...(clockHands.userData.list || []), [h, mm]];
  }
  return clockHands.userData.list;
}
// 貨車の下の台車と、脇に積んだ荷
function wagons(put, anim, speed) {
  const b = batch(), wheel = batch(), wheels = [], r = rng(17);
  wheel.torus(0.52, 0.11, [0, 0, 0], C.iron, 'iron', [0, Math.PI / 2, 0]).cyl(0.14, 0.14, 0.26, [0, 0, 0], C.red, 'paint', [0, 0, Math.PI / 2]);
  for (let i = 0; i < 4; i++) wheel.box(0.06, 0.95, 0.07, [0, 0, 0], C.red, 'paint', [i * Math.PI / 4, 0, 0]);
  const cars = [[22, 30], [12, 20], [2, 10], [-6, 0]];
  for (const [z0, z1] of cars) {
    const len = z1 - z0, mid = (z0 + z1) / 2;
    b.box(4.6, 0.35, len - 0.3, [4.5, 4.62, mid], C.iron, 'iron');
    for (const x of [2.15, 6.85]) { for (const z of [z0 + 1, z0 + 2.3, z1 - 2.3, z1 - 1]) wheels.push([x, 4.33, z]); b.box(0.16, 0.2, 2.1, [x, 4.55, z0 + 1.65], C.gold, 'iron').box(0.16, 0.2, 2.1, [x, 4.55, z1 - 1.65], C.gold, 'iron'); }
    for (let z = z0 + 0.4; z < z1; z += 1.45) for (const x of [1.93, 7.07]) b.box(0.14, 1.15, 0.14, [x, 5.42, z], C.gold, 'iron');
    b.box(0.2, 0.16, 2.3, [4.5, 4.7, z0 - 1], C.iron, 'iron');
  }
  // 牧草
  for (let z = 22.6; z < 30; z += 1.15) for (const x of [1.35, 7.65]) { b.box(1.05, 0.75, 1.0, [x, 5.85, z], r() < 0.5 ? C.straw : '#d3a63e', 'soft', [0, (r() - 0.5) * 0.3, 0]); if (r() < 0.45) b.box(0.9, 0.65, 0.9, [x, 6.5, z], '#efc860', 'soft', [0, r(), 0]); b.box(1.07, 0.06, 0.1, [x, 6.0, z + 0.2], C.dred); }
  // 材木
  for (const x of [1.3, 7.7]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) { const X = x + (i - (2 - j) / 2) * 0.48, y = 5.4 + j * 0.42; b.cyl(0.24, 0.24, 7.4 - j * 0.3, [X, y, 16], j & 1 ? '#9a6434' : '#b97c44', 'paint', [Math.PI / 2, 0, 0], 12); for (const e of [-1, 1]) b.cyl(0.19, 0.19, 0.03, [X, y, 16 + e * (3.72 - j * 0.15)], '#f0cd93', 'paint', [Math.PI / 2, 0, 0], 12); }
  // 果物の木箱
  for (let z = 2.7; z < 10; z += 1.3) for (const x of [1.3, 7.7]) { b.box(1, 0.7, 1.15, [x, 5.55, z], C.wood).box(1.04, 0.08, 1.19, [x, 5.85, z], C.dwood); const c = ['#e2483d', '#ffa62b', '#ffd23d', '#8a5cc8'][Math.floor(r() * 4)]; for (let k = 0; k < 9; k++) b.ball(0.18, [x + ((k % 3) - 1) * 0.3, 6.0 + r() * 0.1, z + (Math.floor(k / 3) - 1) * 0.34], c, 'paint', null, 8); }
  // 郵便袋
  for (let i = 0; i < 24; i++) { const x = (i & 1 ? 7.65 : 1.35) + (r() - 0.5) * 0.3, z = -5.4 + Math.floor(i / 2) * 0.45; b.ball(0.45, [x, 5.6 + (i % 3) * 0.22, z], r() < 0.7 ? '#d8c08a' : '#8d6a9e', 'soft', [1, 1.15, 0.9], 10).cyl(0.07, 0.14, 0.18, [x, 6.1 + (i % 3) * 0.22, z], '#c4a870', 'soft'); }
  put.add(b.mesh());
  const list = many(wheel, wheels.map((p) => ({ p }))); put.add(list);
  const M = new THREE.Matrix4(); let a = 0;
  anim.push(() => { a += speed.v * speed.dt / 0.6; for (const im of list.children) { wheels.forEach((p, i) => { M.makeRotationX(a).setPosition(...p); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; } });
}
function locomotive(put, anim, speed) {
  const b = batch(), Z = -8.6;
  b.box(4.2, 0.4, 9, [4.5, 4.6, Z - 4.3], C.iron, 'iron');
  // 炭水車
  b.box(3.8, 1.7, 2.2, [4.5, 5.6, Z - 0.9], C.dgreen).box(3.9, 0.14, 2.3, [4.5, 6.5, Z - 0.9], C.gold, 'iron'); const r = rng(5);
  for (let i = 0; i < 40; i++) b.add(place(new THREE.DodecahedronGeometry(0.34), [3.1 + r() * 2.8, 6.45 + r() * 0.35, Z - 1.8 + r() * 1.8], [r() * 3, r() * 3, 0]), C.coal, 'iron');
  // 運転室と缶
  b.box(3.4, 2.7, 2.1, [4.5, 6.15, Z - 3.2], C.red).box(3.9, 0.22, 2.6, [4.5, 7.6, Z - 3.2], C.iron, 'iron');
  for (const x of [2.77, 6.23]) b.box(0.06, 0.9, 1.2, [x, 6.7, Z - 3.2], '#ffc060', 'glow').box(0.1, 0.1, 1.4, [x, 7.2, Z - 3.2], C.gold, 'iron').box(0.1, 1, 0.09, [x, 6.7, Z - 3.2], C.gold, 'iron');
  b.cyl(1.25, 1.25, 4.2, [4.5, 5.95, Z - 6.3], C.dgreen, 'paint', [Math.PI / 2, 0, 0], 32);
  for (const z of [-4.4, -5.6, -6.8, -8.3]) b.torus(1.27, 0.07, [4.5, 5.95, Z + z], C.gold, 'iron');
  b.cyl(1.15, 1.15, 0.3, [4.5, 5.95, Z - 8.55], C.iron, 'iron', [Math.PI / 2, 0, 0], 32).torus(0.5, 0.06, [4.5, 5.95, Z - 8.72], C.gold, 'iron').ball(0.34, [4.5, 7.25, Z - 8.2], '#fff0b8', 'glow').cyl(0.42, 0.42, 0.35, [4.5, 7.25, Z - 8], C.gold, 'iron', [Math.PI / 2, 0, 0]);
  b.cyl(0.55, 0.32, 1.5, [4.5, 7.75, Z - 7.4], C.iron, 'iron', null, 20).torus(0.55, 0.09, [4.5, 8.5, Z - 7.4], C.gold, 'iron', [Math.PI / 2, 0, 0]);
  b.ball(0.55, [4.5, 7.2, Z - 5.9], C.gold, 'iron', [1, 1.2, 1]).ball(0.34, [4.5, 7.2, Z - 4.8], C.gold, 'iron', [1, 1.1, 1]).cyl(0.08, 0.14, 0.35, [4.5, 7.65, Z - 4.8], C.gold, 'iron');
  for (let i = -4; i <= 4; i++) b.beam([4.5 + i * 0.2, 5.0, Z - 8.7], [4.5 + i * 0.48, 3.95, Z - 9.7], 0.09, C.red, 'paint');
  put.add(b.mesh());
  const wheel = batch();
  wheel.torus(0.82, 0.14, [0, 0, 0], C.iron, 'iron', [0, Math.PI / 2, 0]).cyl(0.2, 0.2, 0.34, [0, 0, 0], C.gold, 'iron', [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) wheel.box(0.07, 1.55, 0.08, [0, 0, 0], C.red, 'paint', [i * Math.PI / 6, 0, 0]);
  const at = [];
  for (const x of [2.45, 6.55]) for (const z of [-4.2, -6.0, -7.8]) at.push([x, 4.65, Z + z]);
  const list = many(wheel, at.map((p) => ({ p }))), rods = [-1, 1].map((s) => { const o = batch().box(0.12, 0.16, 3.9, [0, 0, 0], C.steel, 'iron').mesh(); o.position.x = 4.5 + s * 2.27; put.add(o); return o; });
  put.add(list);
  const M = new THREE.Matrix4(); let a = 0;
  anim.push(() => {
    a += speed.v * speed.dt / 0.9;
    for (const im of list.children) { at.forEach((p, i) => { M.makeRotationX(-a).setPosition(...p); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; }
    for (const o of rods) { o.position.y = 4.65 + Math.cos(a) * 0.42; o.position.z = Z - 6 - Math.sin(a) * 0.42; }
  });
}
// 打たれて飛ぶ玉の尾と光の輪。過去の位置は速度と重力から逆算する
function trail(put, anim) {
  const n = 18, mk = (g, c, o) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false }); const im = new THREE.InstancedMesh(g, m, n); im.userData.fx = true; im.frustumCulled = false; put.add(im); return im; };
  const tail = mk(new THREE.SphereGeometry(1, 8, 6), '#ff6a1e', 0.75), halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 32), new THREE.MeshBasicMaterial({ color: '#ff9a20', toneMapped: false }));
  halo.userData.fx = true; put.add(halo);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), eye = new THREE.Vector3(1, 0.98, 1).normalize();
  anim.push((t, w) => {
    const plow = w.movers.find((m) => m.skin === 'plow'), b = w.ball, a = plow && plow.hit ? w.t - plow.hit : 9, on = a < 1.8 && !b.ground;
    halo.visible = on; halo.position.set(b.x, b.y, b.z); halo.quaternion.setFromUnitVectors(s.set(0, 0, 1), eye);
    for (let i = 0; i < n; i++) { const d = Math.min(a, (i + 1) * 0.035); p.set(b.x - b.vx * d, b.y - b.vy * d - 0.5 * w.g * d * d, b.z - b.vz * d); s.setScalar(on ? 0.3 * (1 - i / n) : 0); tail.setMatrixAt(i, M.compose(p, q, s)); }
    tail.instanceMatrix.needsUpdate = true;
  });
}
// ふわふわの煙と湯気
function puffs(put, anim, list, color, opacity) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity, depthWrite: false, emissive: lin(color), emissiveIntensity: 0.18 }), list.length);
  im.userData.fx = true; im.frustumCulled = false; put.add(im);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  anim.push((t, w) => {
    list.forEach((e, i) => { const f = (t * e.rate + e.ph) % 1, on = !e.on || e.on(w); p.set(e.p[0] + e.v[0] * f + Math.sin(t * 2 + i) * 0.15 * f, e.p[1] + e.v[1] * f, e.p[2] + e.v[2] * f); s.setScalar(on ? e.r * (0.35 + f * 1.2) * Math.min(1, (1 - f) * 3) : 0); im.setMatrixAt(i, M.compose(p, q, s)); });
    im.instanceMatrix.needsUpdate = true;
  });
}
// 走る景色。手前から奥へ送り、端まで行ったら戻す
const SPAN = 84, Z0 = -34, TIES = 45;
function moving(put, anim, speed, ground) {
  const r = rng(33), y = ground, items = [];
  const scroll = (make, list, w) => { const o = many(make, list.map((e) => ({ ...e, p: [...e.p] }))); put.add(o); items.push({ o, list, w }); };
  const wrap = (z, off) => ((z + off - Z0) % SPAN + SPAN) % SPAN + Z0;
  // 右の野原は全体、左の野原は転車台より手前だけ
  const spot = (n, x0, x1) => Array.from({ length: n }, (_, i) => ({ p: [x0 + r() * (x1 - x0), y, Z0 + (i + r() * 0.6) / n * SPAN], ry: r() * TAU, s: 0.8 + r() * 0.5 }));
  const pole = batch().beam([0, 0, 0], [0, 6.2, 0], 0.16, C.dwood, 'paint').box(1.1, 0.1, 0.1, [0, 5.9, 0], C.dwood).box(0.8, 0.08, 0.08, [0, 5.4, 0], C.dwood);
  for (const x of [-0.45, 0.45]) pole.ball(0.09, [x, 6.02, 0], C.white);
  scroll(pole, Array.from({ length: 14 }, (_, i) => ({ p: [-6.8, y - 0.8, Z0 + i * SPAN / 14] })));
  const tree = () => batch().cyl(0.14, 0.2, 1, [0, 0.5, 0], C.dwood).ball(0.85, [0, 1.6, 0], C.leaf, 'soft', [1, 1.15, 1], 8).ball(0.55, [0.45, 2.2, 0.1], '#68b055', 'soft', null, 8);
  const fir = () => batch().cyl(0.12, 0.16, 0.6, [0, 0.3, 0], C.dwood).cone(0.9, 1.4, [0, 1.2, 0], C.dleaf, 'soft').cone(0.68, 1.1, [0, 2, 0], '#3d8560', 'soft').cone(0.45, 0.8, [0, 2.65, 0], C.dleaf, 'soft');
  scroll(tree(), spot(20, 11, 24)); scroll(fir(), spot(16, 13, 30)); scroll(tree(), spot(9, -13, -4)); scroll(fir(), spot(7, -15, -6));
  const house = (wall, roof) => batch().box(2, 1.4, 1.6, [0, 0.7, 0], wall).cone(1.65, 1.1, [0, 1.95, 0], roof, 'paint', 4, [0, Math.PI / 4, 0]).box(0.5, 0.8, 0.06, [-0.4, 0.4, 0.82], C.dwood).box(0.42, 0.42, 0.06, [0.45, 0.8, 0.82], '#ffe0a0', 'glow').box(0.3, 0.7, 0.3, [0.6, 2.1, 0], C.brick);
  scroll(house(C.cream, C.red), spot(5, 12, 22)); scroll(house('#f0c9a0', C.blue), spot(3, -12, -5));
  const cow = batch().box(1, 0.55, 0.55, [0, 0.62, 0], C.white).box(0.4, 0.3, 0.57, [-0.15, 0.7, 0], C.coal).box(0.36, 0.4, 0.4, [0.66, 0.86, 0], C.white).box(0.14, 0.2, 0.3, [0.88, 0.76, 0], '#f0a8a0');
  for (const x of [-0.36, 0.36]) for (const z of [-0.18, 0.18]) cow.box(0.14, 0.4, 0.14, [x, 0.2, z], C.coal);
  scroll(cow, spot(7, 10.5, 16));
  const sheep = batch().ball(0.4, [0, 0.55, 0], C.white, 'soft', [1.25, 1, 1], 8).ball(0.2, [0.55, 0.72, 0], C.iron, 'soft', null, 8); for (const x of [-0.25, 0.25]) for (const z of [-0.16, 0.16]) sheep.box(0.09, 0.3, 0.09, [x, 0.15, z], C.iron);
  scroll(sheep, spot(8, -10, -4));
  const stack = batch().cyl(0.7, 0.8, 0.9, [0, 0.45, 0], C.straw, 'soft').cone(0.82, 0.8, [0, 1.3, 0], '#d3a63e', 'soft', 12);
  scroll(stack, spot(9, 10, 26));
  // 線路の枕木と、土手の草むら
  const tie = batch().box(7.2, 0.16, 0.38, [0, 0, 0], C.dwood);
  scroll(tie, Array.from({ length: 38 }, (_, i) => ({ p: [4.5, 3.78, -16 + i * TIES / 38] })), (z, off) => ((z + off + 16) % TIES) - 16);
  const tuft = batch().cone(0.22, 0.5, [0, 0.22, 0], '#5c9c46', 'soft', 5).cone(0.16, 0.38, [0.22, 0.16, 0.08], '#77b455', 'soft', 5).ball(0.07, [-0.14, 0.34, 0.1], '#fff2a0', 'paint', null, 6);
  scroll(tuft, Array.from({ length: 56 }, (_, i) => ({ p: [i & 1 ? 9.5 + r() * 1.2 : -0.5 - r() * 1.2, 2.2, Z0 + r() * SPAN], ry: r() * 6 })));
  // 風車
  const mills = [[15, 2.5], [21, 40], [-10, 24]].map(([x, z]) => {
    const g = new THREE.Group(), rot = new THREE.Group(), s = batch();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; s.beam([0, 0, 0], [Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0], 0.09, C.dwood, 'paint').box(1.3, 0.55, 0.05, [Math.cos(a) * 1.4 - Math.sin(a) * 0.28, Math.sin(a) * 1.4 + Math.cos(a) * 0.28, 0], C.cream, 'paint', [0, 0, a]); }
    rot.add(s.mesh()); rot.position.set(0, 4, 1.05); g.add(batch().cyl(0.65, 1.1, 4.2, [0, 2.1, 0], C.cream).cone(0.95, 1, [0, 4.7, 0], C.red, 'paint', 12).box(0.5, 0.9, 0.1, [0, 0.45, 1.06], C.dwood).mesh(), rot); g.position.set(x, y, z); put.add(g);
    return { g, rot, z };
  });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); let off = 0;
  anim.push((t) => {
    off += speed.v * speed.dt;
    for (const it of items) for (const im of it.o.children) { it.list.forEach((v, i) => { q.setFromEuler(e.set(0, v.ry || 0, 0)); s.setScalar(v.s || 1); im.setMatrixAt(i, M.compose(p.set(v.p[0], v.p[1], (it.w || wrap)(v.p[2], off)), q, s)); }); im.instanceMatrix.needsUpdate = true; }
    for (const m of mills) { m.g.position.z = wrap(m.z, off); m.rot.rotation.z = t * 1.4; }
  });
}
// 型破りの 1 両。隣の線路を、海を積んだ貨車がついてくる
function seaCar(put, anim, speed) {
  const g = new THREE.Group(), b = batch(), fish = [];
  b.box(2.6, 0.3, 5, [0, 3.0, 0], C.iron, 'iron').box(2.5, 0.25, 4.8, [0, 3.28, 0], C.blue);
  for (const x of [-1.2, 1.2]) for (const z of [-1.9, -0.8, 0.8, 1.9]) b.torus(0.4, 0.09, [x, 2.85, z], C.iron, 'iron', [0, Math.PI / 2, 0]);
  for (const x of [-1.2, 1.2]) for (const z of [-2.35, 0, 2.35]) b.box(0.12, 2.4, 0.12, [x, 4.6, z], C.gold, 'iron');
  for (const x of [-1.2, 1.2]) b.box(0.14, 0.14, 4.8, [x, 5.8, 0], C.gold, 'iron');
  for (const z of [-2.35, 2.35]) b.box(2.5, 0.14, 0.14, [0, 5.8, z], C.gold, 'iron');
  b.box(2.3, 2, 4.6, [0, 4.45, 0], '#5fd0ff', 'glass');
  for (let i = 0; i < 5; i++) b.cone(0.12, 0.8 + (i % 3) * 0.3, [-0.8 + i * 0.4, 3.8, (i % 3) - 1], '#3aa86a', 'soft', 5);
  b.beam([0, 0, -2], [0, 2.9, -2], 0.2, C.iron).beam([0, 0, 2], [0, 2.9, 2], 0.2, C.iron);
  g.add(b.mesh());
  // 小さなクジラと金魚
  const whale = batch().ball(0.55, [0, 0, 0], '#5a7fd0', 'paint', [0.8, 0.75, 1.5], 16).ball(0.5, [0, -0.12, 0.05], C.cream, 'paint', [0.7, 0.6, 1.4], 14).box(0.7, 0.06, 0.3, [0, 0.05, -0.95], '#5a7fd0').ball(0.07, [0.4, 0.1, 0.5], C.coal).ball(0.07, [-0.4, 0.1, 0.5], C.coal).mesh();
  g.add(whale);
  for (let i = 0; i < 7; i++) { const f = batch().ball(0.18, [0, 0, 0], '#ff8a2a', 'paint', [0.7, 0.8, 1.4], 8).cone(0.14, 0.24, [0, 0, -0.34], '#ffb050', 'paint', 4, [Math.PI / 2, 0, 0]).mesh(false); g.add(f); fish.push(f); }
  g.position.set(-4.6, 0, 16); put.add(g);
  anim.push((t) => {
    g.position.z = 15 + Math.sin(t * 0.23) * 5; g.position.y = Math.abs(Math.sin(t * 9)) * 0.03 * Math.min(1, speed.v);
    whale.position.set(Math.sin(t * 0.5) * 0.35, 4.6 + Math.sin(t * 0.9) * 0.3, Math.sin(t * 0.33) * 1); whale.rotation.y = Math.cos(t * 0.33) > 0 ? 0 : Math.PI;
    fish.forEach((f, i) => { const a = t * (0.6 + i * 0.07) + i * 2; f.position.set(Math.sin(a) * 0.75, 3.9 + (i % 4) * 0.36, Math.cos(a) * 1.8); f.rotation.y = a + Math.PI / 2; });
  });
}
function embankment(put, ground) {
  const b = batch(), g = ground, top = 3.7;
  const shape = new THREE.Shape([[-1.8, g], [0.4, top], [8.6, top], [10.8, g]].map(([x, y]) => new THREE.Vector2(x, y)));
  const bank = new THREE.ExtrudeGeometry(shape, { depth: 46, bevelEnabled: false }); bank.translate(0, 0, -16);
  b.add(bank, '#8a7a5a', 'soft').box(7.6, 0.14, 46, [4.5, top + 0.03, 7], '#7d7480', 'soft');
  for (const x of [2.15, 6.85]) b.box(0.14, 0.14, 46, [x, 3.9, 7], C.steel, 'iron');
  // 土手の手前の斜面: 砂利、草むら、花、石積みの水路
  const r = rng(31), on = (f, z, lift) => [10.8 - 2.2 * f + lift, g + f * (top - g) + lift * 0.4, z];
  for (let i = 0; i < 240; i++) b.ball(0.08 + r() * 0.14, on(0.78 + r() * 0.22, -16 + r() * 46, 0), ['#a59a92', '#8b8290', '#c2b6a4'][i % 3], 'soft', [1, 0.6, 1], 5);
  for (let i = 0; i < 140; i++) { const f = r() * 0.74, z = -16 + r() * 46, h = 0.25 + r() * 0.4; b.cone(0.16 + r() * 0.2, h, on(f, z, h * 0.3), ['#5f9a42', '#7ab84e', '#4d8240'][i % 3], 'soft', 6); if (i % 4 === 0) b.ball(0.09, on(f, z + 0.35, 0.1), ['#fff0d0', '#ff8a7a', '#ffd24a'][i % 3], 'soft', null, 5); }
  for (const z of [-9, 9, 24]) { b.box(0.5, 1.5, 2, on(0.16, z, 0), '#9a8f98', 'soft').torus(0.62, 0.14, on(0.18, z, 0.3), C.cream, 'paint', [0, Math.PI / 2, 0], Math.PI, 16).cyl(0.55, 0.55, 0.1, on(0.17, z, 0.24), '#2a2438', 'soft', [0, 0, Math.PI / 2], 18); }
  put.add(b.mesh(false));
}
function yard(put, anim, ground) {
  const b = batch(), g = ground;
  // 扇形の車庫。奥に 4 つの口
  for (let i = 0; i < 4; i++) {
    const a = -0.5 + i * 0.5, cx = -9.8 - Math.sin(a) * 2, x = cx - 4.6 + i * 3.1, z = -20.4 + Math.abs(i - 1.5) * 0.5;
    b.box(2.9, 11, 2.4, [x, 5.5 + g, z], C.brick).box(1.9, 2.6, 0.1, [x, 10.0, z + 1.23], '#241c26').torus(0.95, 0.14, [x, 11.3, z + 1.22], C.cream, 'paint', null, Math.PI).cyl(0.95, 0.95, 0.08, [x, 11.3, z + 1.21], '#241c26', 'paint', [Math.PI / 2, 0, 0]);
    b.cyl(1.55, 1.55, 3, [x, 11.2 + g, z - 0.3], C.dgreen, 'paint', [Math.PI / 2, 0, 0], 20).box(0.4, 1.4, 0.4, [x + 0.6, 13, z - 0.6], C.iron, 'iron');
    if (i !== 2) b.cyl(0.55, 0.55, 0.7, [x, 9.9, z + 1.2], i & 1 ? C.dgreen : C.blue, 'paint', [Math.PI / 2, 0, 0]).torus(0.56, 0.05, [x, 9.9, z + 1.55], C.gold, 'iron').ball(0.14, [x, 9.9, z + 1.62], '#ffe0a0', 'glow');
    else { // 車庫で眠る猫
      b.ball(0.42, [x, 9.25, z + 1.4], '#e8963c', 'soft', [1.3, 0.75, 1]).ball(0.26, [x + 0.45, 9.35, z + 1.5], '#e8963c', 'soft').cone(0.09, 0.18, [x + 0.34, 9.62, z + 1.5], '#c97a28', 'soft', 4).cone(0.09, 0.18, [x + 0.58, 9.62, z + 1.5], '#c97a28', 'soft', 4).torus(0.4, 0.08, [x - 0.15, 9.1, z + 1.45], '#e8963c', 'soft', [Math.PI / 2, 0, 0], 3.6);
    }
  }
  // 信号と、転車台のまわりの灯り
  for (const [x, z] of [[-13.6, -9], [-13.6, -17.4], [-5.6, -11]]) b.beam([x, g, z], [x, 11.4, z], 0.14, C.iron).box(0.4, 0.8, 0.3, [x, 11.6, z], C.iron, 'iron').ball(0.13, [x, 11.8, z + 0.18], '#ff5a3c', 'glow').ball(0.13, [x, 11.4, z + 0.18], '#6dff9c', 'glow');
  put.add(b.mesh());
}
function valley(put, anim, ground) {
  const b = batch(), g = ground, r = rng(8);
  // 大鉄橋。橋脚と筋交いと、下の弓形
  for (const z of [-16.1, -12.9]) {
    b.box(22, 0.3, 0.24, [-24, 8.72, z], C.red).box(22, 0.2, 0.2, [-24, 6.7, z], C.red);
    for (let x = -35; x < -13; x += 2) b.beam([x, 6.7, z], [x + 2, 8.7, z], 0.13, C.red, 'paint').beam([x + 2, 6.7, z], [x, 8.7, z], 0.13, C.red, 'paint');
    let p = [-33, g, z];
    for (let i = 1; i <= 16; i++) { const k = i / 16, q = [mix(-33, -16, k), g + Math.sin(k * Math.PI) * 5.8, z]; b.beam(p, q, 0.26, C.red, 'paint'); if (i < 16 && i % 2 === 0) b.beam(q, [q[0], 6.7, z], 0.13, C.red, 'paint'); p = q; }
  }
  for (const x of [-35, -13]) b.box(1.3, 8.4 - g, 4.2, [x, (8.4 + g) / 2, -14.5], '#a08468', 'soft').box(1.7, 0.4, 4.6, [x, 8.3, -14.5], C.cream);
  // 谷の両側の崖と森
  for (let i = 0; i < 90; i++) {
    const side = i & 1, x = side ? -15.5 - r() * 2.5 : -34 - r() * 2.5, z = -34 + r() * 58; if (z > -19 && z < -10) continue;
    if (x > -20 && z > -8) { b.add(place(new THREE.DodecahedronGeometry(0.8 + r()), [x - 0.5, g + 0.4, z], [r(), r(), r()]), r() < 0.5 ? '#9a7a66' : '#b0906e', 'soft'); continue; }
    b.cyl(0.1, 0.14, 0.6, [x, g + 0.3, z], C.dwood).cone(0.7 + r() * 0.4, 1.6 + r(), [x, g + 1.5, z], ['#c9622e', '#e09a32', '#3d7a50', '#a84428'][i % 4], 'soft');
  }
  // 川辺の水車小屋
  b.box(2.2, 2, 2.2, [-20.5, g + 1, -4], C.cream).cone(1.9, 1.3, [-20.5, g + 2.65, -4], C.dred, 'paint', 4, [0, Math.PI / 4, 0]).box(0.5, 0.5, 0.06, [-20.3, g + 1.2, -2.88], '#ffc870', 'glow');
  put.add(b.mesh());
  const wheel = batch(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; wheel.beam([0, 0, 0], [0, Math.sin(a) * 1.4, Math.cos(a) * 1.4], 0.09, C.dwood, 'paint').box(0.7, 0.08, 0.45, [0, Math.sin(a) * 1.4, Math.cos(a) * 1.4], C.wood, 'paint', [-a, 0, 0]); }
  wheel.torus(1.3, 0.07, [0, 0, 0], C.dwood, 'paint', [0, Math.PI / 2, 0]);
  const w = wheel.mesh(); w.position.set(-22, g + 1.3, -4); put.add(w);
  // 舟と川の光
  const boats = [0, 1].map((i) => { const o = batch().box(0.8, 0.3, 1.9, [0, 0, 0], i ? C.blue : C.red).cone(0.4, 0.6, [0, 0, -1.2], i ? C.blue : C.red, 'paint', 4, [-Math.PI / 2, 0, 0]).beam([0, 0, 0], [0, 1.6, 0], 0.07, C.dwood, 'paint').box(0.05, 1, 0.8, [0, 1.05, 0.42], C.cream).ball(0.1, [0, 1.7, 0], '#ffcf6a', 'glow').mesh(); put.add(o); return o; });
  const glint = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, 0.8), transparent: true, opacity: 0.55, depthWrite: false }), 90); glint.userData.fx = true; glint.frustumCulled = false; put.add(glint);
  const river = (z) => -25 + Math.sin((z + 20) * 0.07) * 2.6, M = new THREE.Matrix4(), seeds = Array.from({ length: 90 }, () => [r() * 2.4 - 1.2, r() * 60, r()]);
  anim.push((t) => {
    w.rotation.x = t * 0.9;
    boats.forEach((o, i) => { const z = -34 + ((t * (1.2 + i * 0.4) + i * 27) % 56); o.position.set(river(z) + (i ? 0.8 : -0.8), g + 0.18 + Math.sin(t * 2 + i) * 0.04, z); });
    seeds.forEach(([dx, z0, ph], i) => { const z = -38 + ((z0 + t * 1.8) % 60), k = Math.max(0, Math.sin(t * 2 + ph * 9)); M.makeScale(k, 1, k).setPosition(river(z) + dx, g + 0.05, z); glint.setMatrixAt(i, M); }); glint.instanceMatrix.needsUpdate = true;
  });
}
function waterTower(put, anim, ground) {
  const b = batch(), g = ground, x = -30, z = -24;
  for (const dx of [-1.6, 1.6]) for (const dz of [-1.6, 1.6]) b.beam([x + dx * 1.3, g, z + dz * 1.3], [x + dx, 9, z + dz], 0.24, C.dwood, 'paint');
  for (let y = 1.5; y < 8; y += 3) for (const s of [-1.8, 1.8]) b.beam([x - 1.8, y, z + s], [x + 1.8, y + 2.4, z + s], 0.09, C.iron).beam([x + s, y, z - 1.8], [x + s, y + 2.4, z + 1.8], 0.09, C.iron);
  b.cyl(2.2, 2.2, 3, [x, 10.6, z], C.wood, 'paint', null, 28);
  for (const y of [9.3, 10.6, 11.9]) b.torus(2.23, 0.08, [x, y, z], C.iron, 'iron', [Math.PI / 2, 0, 0], TAU, 40);
  b.cone(2.6, 1.4, [x, 12.8, z], C.dred, 'paint', 20).ball(0.25, [x, 13.6, z], C.gold, 'iron').beam([x - 1.6, 10, z + 1.4], [-37, 11.2, -18.8], 0.3, C.steel).beam([-33.5, g, -21.2], [-33.5, 10.6, -21.2], 0.16, C.dwood, 'paint').box(0.5, 0.3, 0.5, [-37, 11.2, -18.7], C.iron, 'iron');
  put.add(b.mesh());
}
// 樋の水と、その足場
function flume(put, anim, ground) {
  const h = (x, z) => 10 + (z + 30) / 3 + 0.13 * (x + 45) ** 2, b = batch();
  for (let z = -30; z < -18; z += 1) for (const x of [-47.1, -42.9]) b.beam([x, h(x, z) + 0.25, z], [x, h(x, z + 1) + 0.25, z + 1], 0.22, C.dwood, 'paint');
  for (let z = -29; z < -18; z += 2.6) for (const x of [-46.8, -43.2]) b.beam([x, ground, z], [x, h(x, z) - 0.2, z], 0.2, C.dwood, 'paint');
  put.add(b.mesh());
  const map = canvasTex(256, (g, s) => { const r = rng(4); g.clearRect(0, 0, s, s); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(215,245,255,${0.35 + r() * 0.6})`; g.lineWidth = 2 + r() * 5; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 20 + r() * 50); g.stroke(); } });
  const geo = new THREE.PlaneGeometry(2.6, 12, 12, 24).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) - 45, Z = p.getZ(i) - 24; p.setXYZ(i, X, h(X, Z) + 0.025, Z); }
  geo.computeVertexNormals();
  const water = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.75, depthWrite: false, color: '#bfe8ff' })); water.userData.fx = true; put.add(water);
  map.repeat.set(1, 3); anim.push((t) => { map.offset.y = (t * 1.3) % 1; });
}
const tint = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(clamp(parseInt(hex.slice(i, i + 2), 16) * (1 + k), 0, 255)).toString(16).padStart(2, '0')).join('');
// 色ごとに三角形をためて、まとめて batch に移す
const soup = () => {
  const m = new Map();
  return {
    tri(a, b, c, col) { let p = m.get(col); if (!p) m.set(col, p = []); p.push(...a, ...b, ...c); },
    into(batch) { for (const [col, p] of m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); batch.add(g, col, 'soft'); } },
  };
};
// ひと続きの岩壁。rows は下から [y, 張り出し, 面の色]、x(z, y, dx) が面の位置
function rockFace(t, r, { z0, z1, nz, rows, x, y }) {
  const jit = rows.map(() => Array.from({ length: nz + 1 }, () => [(r() - 0.5) * 0.55, (r() - 0.5) * 0.28, (r() - 0.5) * 0.3]));
  // 同じ高さの段差 (岩棚) は、上下の列で同じゆらぎを使い、すきまを作らない
  const at = (i, j) => { const z = mix(z0, z1, i / nz), [v, dx] = rows[j], [jx, jy, jz] = jit[j][i], h = y(z, v); return [x(z, v, dx) + jx, h + (v > 0 ? jy : 0), z + (i && i < nz ? jz : 0)]; };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nz; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1), col = rows[j + 1][2];
    const paint = () => (col === '#eef3ff' ? (r() < 0.3 ? '#8b86a4' : col) : tint(col, (Math.floor(r() * 3) - 1) * 0.07));
    const c1 = paint();
    t.tri(a, c, b, c1); t.tri(b, c, d, paint());
  }
  return at;
}
// 地層の帯: 下がえぐれて上が張り出し、その上に雪の残る棚
function strata(y0, y1, n, back, step, r) {
  const rows = [], rock = ['#85707a', '#62586c', '#9a8278', '#6e6278', '#8a7a86'], h = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const y = y0 + k * h, o = back - k * step + (r() - 0.5) * 0.3, c = rock[k % rock.length];
    rows.push([y, o - 0.25, tint(c, -0.3)], [y + h * 0.3, o, tint(c, -0.12)], [y + h * 0.75, o + 0.4, c], [y + h, o + 0.55, tint(c, 0.14)], [y + h, o - step - 0.3, r() < 0.75 ? '#eef3ff' : '#9aa2c8']);
  }
  return rows;
}
const CLIFF = [[-46, 13.6], [-40, 16.8], [-35, 18.2], [-30, 16.4], [-25, 12.4]];
const cliffTop = (z) => { let i = 0; while (i < CLIFF.length - 2 && z > CLIFF[i + 1][0]) i++; const [a, ha] = CLIFF[i], [c, hc] = CLIFF[i + 1]; return mix(ha, hc, clamp((z - a) / (c - a), 0, 1)) + Math.sin(z * 2.1) * 0.35; };
function gorge(b, d, r, g) {
  const t = soup(), Y = 9.4;
  // 線路の棚より下は道の下まで、上は削って奥へ引く。v は棚より上では 0..1 の高さ
  const low = strata(g, Y, 3, 0, -0.05, r), up = strata(0, 1, 3, 0, 0.55, r).map(([v, dx, c]) => [Y + 0.05 + v * 10, dx, c]);
  const butt = (z) => Math.sin(z * 0.62 + 1) * 1.1 + Math.abs(Math.sin(z * 1.25)) * 0.8 - 0.4;
  const x = (z, v, dx) => (v > Y ? Math.min(-49.4 + dx + butt(z), -48.75) : Math.min(-46.8 + dx + butt(z) * 0.7, -45.3));
  const wave = (z, v) => Math.sin(z * 0.34 + 2) * 0.9 * clamp((v - g) / 4, 0, 1);
  const y = (z, v) => (v > Y ? Y + 0.05 + (v - Y - 0.05) / 10 * (cliffTop(z) - Y) + wave(z, v) * clamp((19 - v) / 8, 0, 1) : v + wave(z, v) * clamp((Y - v) / 3, 0, 1));
  // 峠の向こうの村には張り出さないよう、z = -42 より先は奥へ下げる
  const xx = (z, v, dx) => x(z, v, dx) - smooth(-42, -46, z) * 4.5;
  const rows = [...low, ...up];
  const face = rockFace(t, r, { z0: -46, z1: -24.5, nz: 34, rows, x: xx, y });
  // 頂の雪原と背中側、両端の切り口
  const top = rows.length - 1;
  for (let i = 0; i < 34; i++) {
    const a = face(i, top), c = face(i + 1, top), back = (p, k, h) => [p[0] - k, h, p[2]];
    const a1 = back(a, 2.6, a[1] - 0.4), c1 = back(c, 2.6, c[1] - 0.4), a2 = back(a, 7, g), c2 = back(c, 7, g);
    t.tri(a, a1, c, '#e4ebfc'); t.tri(c, a1, c1, '#d4def6'); t.tri(a1, a2, c1, tint('#62586c', (i % 3) * 0.08)); t.tri(c1, a2, c2, '#6e6278');
  }
  for (const [i, s] of [[0, 0], [34, 1]]) for (let j = 0; j < top; j++) { const a = face(i, j), c = face(i, j + 1), a1 = [-55, a[1], a[2]], c1 = [-55, c[1], c[2]]; if (s) { t.tri(a, c, a1, '#5d5468'); t.tri(a1, c, c1, '#6e6278'); } else { t.tri(a, a1, c, '#5d5468'); t.tri(a1, c1, c, '#6e6278'); } }
  // 手前の低い岩棚
  const ledge = strata(g, 2.8, 2, 0, 0.35, r);
  const lx = (z, v, dx) => -35.9 + dx + butt(z * 1.3) * 0.8, lz = rockFace(t, r, { z0: -45, z1: -24, nz: 28, rows: ledge, x: lx, y: (z, v) => v * (1 + Math.sin(z * 0.8) * 0.18) });
  for (let i = 0; i < 28; i++) { const a = lz(i, ledge.length - 1), c = lz(i + 1, ledge.length - 1), a1 = [-38.3 + Math.sin(a[2]) * 0.4, a[1] - 0.2, a[2]], c1 = [-38.3 + Math.sin(c[2]) * 0.4, c[1] - 0.2, c[2]]; t.tri(a, a1, c, '#e4ebfc'); t.tri(c, a1, c1, '#d4def6'); t.tri(a1, [a1[0] - 0.4, g, a1[2]], c1, '#6e6278'); t.tri(c1, [a1[0] - 0.4, g, a1[2]], [c1[0] - 0.4, g, c1[2]], '#62586c'); }
  t.into(b);
  // 縦の割れ目と、張り出しの下のつらら
  for (let m = 0; m < 9; m++) {
    let z = -43 + m * 2.1 + r(), v = m & 1 ? 9 : 19.4, p = null;
    for (let k = 0; k < 9; k++) {
      const q = [xx(z, v, v > Y ? -0.15 - (v - Y) * 0.13 : 0.25) + 0.3, y(z, v), z];
      if (p) d.beam(p, q, 0.13 - k * 0.011, '#2a2536', 'soft');
      p = q; v -= 0.75 + r() * 0.4; z += (r() - 0.5) * 0.9; if (v < 0.4 || (m & 1) === 0 && v < Y) break;
    }
  }
  for (const [v, dx] of rows.filter((_, j) => j % 5 === 3 && j > 4)) for (let k = 0; k < 22; k++) {
    const z = -44 + r() * 19, len = 0.25 + r() * r() * 1.1;
    d.cone(0.09, len, [xx(z, v, dx) + 0.12, y(z, v) - len / 2 - 0.05, z], k % 3 ? '#cfe4ff' : '#eef3ff', 'soft', 5, [Math.PI, 0, 0]);
  }
  for (let i = 0; i < 16; i++) { const z = -44 + r() * 18, s = 0.6 + r() * 0.6, h = cliffTop(z) - 0.2, px = -51.4 - r() * 2.4 - smooth(-42, -46, z) * 4.5; d.cone(0.6 * s, 1.1 * s, [px, h + 0.5 * s, z], '#2f5f56', 'soft', 6).cone(0.42 * s, 0.8 * s, [px, h + 1.15 * s, z], '#dfe8fc', 'soft', 6); }
  // 谷底の細い川と、雪の岸の石
  const river = (z) => -39.9 + Math.sin(z * 0.45) * 0.7, w = soup();
  for (let z = -46; z < -23; z += 0.8) { const a = river(z), c = river(z + 0.8), Z = z + 0.8; w.tri([a - 0.75, 0.06, z], [c - 0.75, 0.06, Z], [a + 0.75, 0.06, z], '#3f78b8'); w.tri([a + 0.75, 0.06, z], [c - 0.75, 0.06, Z], [c + 0.75, 0.06, Z], '#4a86c4'); }
  w.into(d);
  for (let i = 0; i < 70; i++) { const z = -46 + r() * 23, side = i & 1 ? 1 : -1, s = 0.14 + r() * r() * 0.5; d.add(place(new THREE.OctahedronGeometry(1, 0), [river(z) + side * (0.85 + r() * 0.5), s * 0.4, z], [r() * 3, r() * 3, r() * 3], [s, s * 0.7, s]), i % 3 ? '#8a8092' : '#eef3ff', 'soft'); }
  for (let i = 0; i < 40; i++) d.box(0.08, 0.02, 0.3 + r() * 0.5, [river(-46 + i * 0.57) + (r() - 0.5) * 1.1, 0.09, -46 + i * 0.57], '#bfe0ff', 'glow');
  // 谷側を支える石積みのアーチ
  const shape = new THREE.Shape([[-42, g], [-30, g], [-30, 9.5], [-42, 9.5]].map(([u, v]) => new THREE.Vector2(u, v)));
  for (const c of [-40, -36, -32]) { const hole = new THREE.Path(); hole.moveTo(c - 1.5, g + 0.01); hole.lineTo(c - 1.5, 6.4); hole.absarc(c, 6.4, 1.5, Math.PI, 0, true); hole.lineTo(c + 1.5, g + 0.01); shape.holes.push(hole); }
  const wall = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: false, curveSegments: 10 }); wall.rotateY(-Math.PI / 2).translate(-42.05, 0, 0);
  b.add(wall, '#8d8288', 'soft');
  d.box(0.2, 7.8, 11.4, [-44, 3.9, -36], '#1d2040', 'soft');
  const stone = () => ['#b4aca4', '#9c969a', '#c2b7a6', '#8b8690'][Math.floor(r() * 4)];
  for (const c of [-40, -36, -32]) for (let k = 0; k <= 13; k++) { const a = k / 13 * Math.PI; d.box(0.3, 0.6, 0.37, [-42.0, 6.4 + Math.sin(a) * 1.78, c - Math.cos(a) * 1.78], k & 1 ? '#efe2c4' : '#d2c2a2', 'soft', [Math.PI / 2 - a, 0, 0]); }
  for (const c of [-42, -38, -34, -30]) { const z = clamp(c, -41.55, -30.45); b.box(0.5, 6.4, 0.9, [-41.95, 3.2, z], '#7d747c', 'soft'); for (let v = 0.3, k = 0; v < 6.2; v += 0.52, k++) d.box(0.16, 0.44, (k & 1 ? 0.96 : 0.72), [-41.68, v, z], stone(), 'soft'); d.box(0.8, 0.26, 1.1, [-41.95, 6.5, z], '#d8cfbc', 'soft').box(0.75, 0.14, 1.04, [-41.95, 6.7, z], '#eef3ff', 'soft'); }
  for (let z = -41.6; z < -30; z += 0.8) d.box(0.34, 0.3, 0.74, [-42, 9.3, z], stone(), 'soft');
  for (let i = 0; i < 70; i++) { const z = -41.6 + r() * 11.2, v = 7.2 + r() * 1.8; if ([-40, -36, -32].some((c) => Math.hypot(z - c, v - 6.4) < 2.1)) continue; d.box(0.12, 0.3, 0.45 + r() * 0.4, [-42.03, v, z], stone(), 'soft'); }
}
// 谷の霧と、遠い峰を 2 段、その間の淡い雲と月明かり
function farSide(put, anim, ground) {
  const b = batch(), t = soup(), r = rng(51), g = ground;
  const peak = (cx, cz, rad, h, far) => {
    const n = 11, rings = [[1, 0], [0.66, 0.3], [0.4, 0.58], [0.2, 0.8], [0, 1]], skew = Array.from({ length: n }, () => 0.7 + r() * 0.6), lift = rings.map(() => Array.from({ length: n }, () => (r() - 0.5) * 0.12));
    const at = (j, i) => { const [k, v] = rings[j], a = i / n * TAU, q = rad * k * skew[i % n]; return [cx + Math.cos(a) * q, g + h * (v + (k && v ? lift[j][i % n] : 0)), cz + Math.sin(a) * q]; };
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
      // 月は画面の左上。そちらを向く面を明るくする
      const a = (i + 0.5) / n * TAU, lit = -Math.cos(a) * 0.3 + Math.sin(a) * 0.95 > 0.15 ? 1 : 0, snow = j >= (i % 3 ? 2 : 1);
      const col = far ? (snow ? ['#8e9fd8', '#dbe6ff'] : ['#56679e', '#7688c0'])[lit] : (snow ? ['#93a6de', '#f4f8ff'] : ['#2c3766', '#55699e'])[lit];
      t.tri(at(j, i), at(j + 1, i), at(j, i + 1), col); if (j < 3) t.tri(at(j, i + 1), at(j + 1, i), at(j + 1, i + 1), col);
    }
  };
  // 画面の奥は x + z の小さい側。u は画面の横
  const spot = (sum, u) => [(sum + u * 1.41) / 2, (sum - u * 1.41) / 2];
  for (let i = 0; i < 9; i++) peak(...spot(-141 + r() * 3, -28 + i * 7 + r() * 2), 3.6 + r() * 1.2, 4.2 + r() * 2.6, false);
  for (let i = 0; i < 9; i++) peak(...spot(-155 + r() * 3, -25 + i * 7 + r() * 2), 5 + r() * 1.5, 6 + r() * 2.5, true);
  t.into(b); put.add(b.mesh(false));
  const haze = (list, color, opacity, glow) => {
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), list.length);
    im.userData.fx = true; im.frustumCulled = false; put.add(im);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    anim.push((time) => { list.forEach(([x, y, z, a, h, c], i) => im.setMatrixAt(i, M.compose(p.set(x + Math.sin(time * 0.12 + i) * glow, y, z - Math.sin(time * 0.12 + i) * glow), q.setFromAxisAngle(s.set(0, 1, 0), Math.PI / 4), new THREE.Vector3(a, h, c)))); im.instanceMatrix.needsUpdate = true; });
  };
  const clouds = [];
  for (let i = 0; i < 9; i++) { const [x, z] = spot(-147 + r() * 5, -26 + i * 6.6 + r() * 4), y = 2.4 + r() * 2.4; for (let k = -1; k <= 1; k++) clouds.push([x + k * 1.7, y - Math.abs(k) * 0.15, z - k * 1.7, 2.6 - Math.abs(k), 0.35, 1]); }
  haze(clouds, '#c3d2ff', 0.2, 1.2);
  haze(Array.from({ length: 30 }, (_, i) => [-40 + Math.sin(i * 1.7) * 1.6, 0.6 + (i % 3) * 0.55, -46 + i * 0.78, 1.5, 0.3, 1.1]), '#aebfee', 0.13, 0.35);
  // 月の映る凍った池
  const pond = batch(), [px, pz] = spot(-131, -13);
  pond.cyl(3.4, 3.4, 0.04, [px, g + 0.62, pz], '#5f7fc4', 'iron', null, 28);
  for (let i = 0; i < 16; i++) { const w = 0.3 + (1 - Math.abs(i - 7.5) / 8) * 1.3; pond.box(w, 0.02, 0.12, [px - 1.7 + i * 0.22 + (r() - 0.5) * 0.3, g + 0.66, pz - 1.7 + i * 0.22], '#e6eeff', 'glow', [0, Math.PI / 4, 0]); }
  put.add(pond.mesh(false));
}
// 玉の道より下につける駅の正面。ひさし、大時計、待つ人と荷物
function stationFront(b, d, axis, f, a0, a1, clock, r) {
  const at = (a, y, o) => (axis === 'x' ? [f + o, y, a] : [a, y, f + o]), dim = (w, h, t) => (axis === 'x' ? [t, h, w] : [w, h, t]), rot = (tilt) => (axis === 'x' ? [0, 0, -tilt] : [tilt, 0, 0]);
  const mid = (a0 + a1) / 2, len = a1 - a0;
  b.box(...dim(len + 0.2, 0.3, 0.3), at(mid, 5.55, 0.08), C.cream).box(...dim(len, 0.14, 0.2), at(mid, 3.75, 0.06), '#e9d9b8');
  for (let i = 0; i <= 4; i++) { const a = a0 + 0.2 + i / 4 * (len - 0.4); b.box(...dim(0.4, 5.6, 0.2), at(a, 2.8, 0.06), '#d8b48a'); d.box(...dim(0.54, 0.2, 0.3), at(a, 5.25, 0.1), C.cream); }
  for (let i = 0; i < 4; i++) { const a = a0 + 0.2 + (i + 0.5) / 4 * (len - 0.4); b.box(...dim(1.1, 1.9, 0.08), at(a, 1.65, 0.04), '#ffcb6e', 'glow'); d.torus(0.6, 0.12, at(a, 2.6, 0.1), C.cream, 'paint', axis === 'x' ? [0, Math.PI / 2, 0] : null, Math.PI, 10).box(...dim(0.08, 1.9, 0.06), at(a, 1.65, 0.11), C.dgreen).box(...dim(1.1, 0.08, 0.06), at(a, 2.1, 0.11), C.dgreen); }
  if (clock !== undefined) {
    const face = axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], turn = axis === 'x' ? [0, Math.PI / 2, 0] : null, y = 4.45;
    b.cyl(1.3, 1.3, 0.2, at(clock, y, 0.2), '#fff6da', 'glow', face, 32).torus(1.34, 0.17, at(clock, y, 0.32), C.gold, 'iron', turn).torus(1.58, 0.07, at(clock, y, 0.22), C.dgreen, 'paint', turn);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 3 ? 0.14 : 0.3; b.box(...dim(0.08, q, 0.03), at(clock + Math.sin(a) * (1.08 - q / 2), y + Math.cos(a) * (1.08 - q / 2), 0.31), C.coal, 'paint', axis === 'x' ? [a, 0, 0] : [0, 0, -a]); }
    b.box(...dim(0.13, 0.66, 0.04), at(clock - 0.24, y + 0.19, 0.34), C.coal, 'paint', axis === 'x' ? [-0.9, 0, 0] : [0, 0, 0.9]).box(...dim(0.09, 0.96, 0.04), at(clock + 0.28, y + 0.29, 0.36), C.coal, 'paint', axis === 'x' ? [0.76, 0, 0] : [0, 0, -0.76]).ball(0.1, at(clock, y, 0.38), C.gold, 'iron');
  }
  // 低いホームと黄色い線
  b.box(...dim(len + 0.6, 0.6, 2.9), at(mid, 0.3, 1.45), '#b8a590').box(...dim(len + 0.6, 0.03, 0.16), at(mid, 0.62, 2.72), C.yellow);
  // ひさし: 鉄の腕木と母屋、ガラス、波形の縁飾り
  const n = Math.round(len / 1.15), slope = Math.atan2(0.45, 1.9);
  for (let i = 0; i <= n; i++) {
    const a = a0 + i / n * len;
    b.beam(at(a, 3.35, 0.1), at(a, 2.9, 2.0), 0.11, C.dgreen).beam(at(a, 2.5, 0.1), at(a, 2.98, 1.6), 0.07, C.dgreen);
    d.torus(0.24, 0.035, at(a, 2.82, 0.45), C.dgreen, 'iron', axis === 'x' ? null : [0, Math.PI / 2, 0], TAU, 10);
  }
  for (const [o, y] of [[0.15, 3.38], [1.05, 3.17], [2.0, 2.96]]) b.box(...dim(len + 0.1, 0.09, 0.09), at(mid, y, o), C.dgreen, 'iron');
  d.box(...dim(len, 0.03, 1.92), at(mid, 3.14, 1.06), '#bfe6ff', 'glass', rot(slope));
  for (let a = a0 + 0.15; a < a1; a += 0.3) d.cone(0.15, 0.28, at(a, 2.78, 2.02), Math.round((a - a0) / 0.3) & 1 ? C.cream : C.red, 'paint', 4, [Math.PI, 0, 0]);
  // 待つ人と荷物
  const coat = [C.red, C.blue, C.green, C.yellow, '#8a5cc8', '#c86a3a'];
  for (let i = 0; i < Math.round(len / 1.25); i++) {
    const a = a0 + 0.5 + i * 1.25 + r() * 0.3, o = 2.0 + r() * 0.55, s = i % 3 === 2 ? 0.7 : 1, y = 0.6, c = coat[Math.floor(r() * coat.length)];
    b.cyl(0.14 * s, 0.32 * s, 0.9 * s, at(a, y + 0.5 * s, o), c, 'paint', null, 8).ball(0.21 * s, at(a, y + 1.15 * s, o), '#f2c9a0', 'soft', null, 7).cyl(0.14 * s, 0.17 * s, 0.22 * s, at(a, y + 1.4 * s, o), i & 1 ? C.coal : C.dred, 'paint', null, 8).cyl(0.28 * s, 0.28 * s, 0.04, at(a, y + 1.3 * s, o), i & 1 ? C.coal : C.dred, 'paint', null, 8);
    if (i % 2 === 0) { b.box(...dim(0.5, 0.36, 0.24), at(a + 0.48, y + 0.18, o + 0.1), [C.wood, C.dred, '#d8c08a'][i % 3]); d.box(...dim(0.18, 0.08, 0.06), at(a + 0.48, y + 0.4, o + 0.1), C.coal); if (i % 4 === 0) b.box(...dim(0.38, 0.28, 0.22), at(a + 0.48, y + 0.52, o + 0.1), C.green); }
  }
}
// 雪の広場の石垣。下に一段張り出した雪の棚と、上へのぼる階段
function townWall(b, d, axis, f, a0, a1, out, r, stair, g) {
  const at = (a, y, o) => (axis === 'x' ? [f + o, y, a] : [a, y, f + o]), dim = (w, h, t) => (axis === 'x' ? [t, h, w] : [w, h, t]);
  const stone = () => ['#a69c98', '#8f8a98', '#b8a996', '#7f7d8e'][Math.floor(r() * 4)], mid = (a0 + a1) / 2, len = a1 - a0, T = 4.4;
  const courses = (y0, y1, o) => {
    for (let y = y0; y < y1 - 0.2; y += 0.62) for (let a = a0; a < a1 - 0.1;) { const w = Math.min(a1 - a, 0.75 + r() * 0.8); d.box(...dim(w - 0.09, Math.min(0.54, y1 - y), 0.16 + r() * 0.1), at(a + w / 2, y + 0.28, o), stone(), 'soft'); a += w; }
  };
  courses(T, 8.6, 0.02); courses(g, T - 0.2, out);
  b.box(...dim(len + 0.1, T - 0.1, out), at(mid, (T - 0.1) / 2, out / 2), '#6c6880', 'soft').box(...dim(len + 0.2, 0.22, out + 0.3), at(mid, T, out / 2 + 0.05), '#d9d0c0', 'soft').box(...dim(len + 0.1, 0.22, 0.34), at(mid, 8.7, 0.1), '#d9d0c0', 'soft');
  // 積もった雪は石ごとに盛り上がる
  for (let a = a0 + 0.3; a < a1; a += 0.62) { d.ball(0.36 + r() * 0.12, at(a, T + 0.14, out - 0.05 + r() * 0.1), '#eef3ff', 'soft', [1.2, 0.5, 1], 6); d.ball(0.34 + r() * 0.1, at(a, 8.84, 0.22), '#eef3ff', 'soft', [1.2, 0.5, 1], 6); }
  for (let k = 0; k < len * 1.3; k++) { const h = 0.2 + r() * 0.5; d.cone(0.07, h, at(a0 + r() * len, T - 0.1 - h / 2, out + 0.16), '#cfe4ff', 'soft', 4, [Math.PI, 0, 0]); }
  if (stair !== undefined) for (let i = 0; i < 12; i++) { const a = stair + i * 0.42, y = T + 0.1 + (i + 1) * 0.34; b.box(...dim(0.44, y - T, out - 0.25), at(a, (y + T) / 2, (out - 0.25) / 2), i & 1 ? '#a69c98' : '#b8aea6', 'soft'); d.box(...dim(0.42, 0.09, out - 0.3), at(a, y + 0.04, (out - 0.25) / 2), '#eef3ff', 'soft'); d.box(...dim(0.07, 0.6, 0.07), at(a, y + 0.3, out - 0.2), C.dwood); }
  // 棚の上の小さなもみと灯り
  for (let a = a0 + 0.8, i = 0; a < a1 - 0.4; a += 1.9, i++) {
    if (stair !== undefined && a > stair - 0.5 && a < stair + 5.3) continue;
    if (i % 2) { d.cyl(0.05, 0.07, 1.2, at(a, T + 0.7, out * 0.6), C.iron, 'iron', null, 6).ball(0.19, at(a, T + 1.45, out * 0.6), '#ffd98a', 'glow', null, 7).cone(0.27, 0.18, at(a, T + 1.7, out * 0.6), C.iron, 'iron', 6); }
    else d.cone(0.55, 1.1, at(a, T + 0.7, out * 0.5), '#2f5f56', 'soft', 7).cone(0.4, 0.85, at(a, T + 1.35, out * 0.5), '#3d7468', 'soft', 7).cone(0.2, 0.4, at(a, T + 1.85, out * 0.5), '#eef3ff', 'soft', 7);
  }
  // 町へくぐる灯りの通り口と、軒の飾り灯
  for (let a = a0 + 1.6; a < a1 - 1; a += 3.6) { b.box(...dim(1.1, 1.5, 0.1), at(a, 0.75, out + 0.12), '#ffc66a', 'glow'); d.torus(0.62, 0.16, at(a, 1.5, out + 0.16), '#d9d0c0', 'soft', axis === 'x' ? [0, Math.PI / 2, 0] : null, Math.PI, 10); }
  for (let a = a0 + 0.3, i = 0; a < a1; a += 0.55, i++) d.ball(0.09, at(a, 8.42 - Math.abs(Math.sin(a * 2)) * 0.25, 0.24), ['#ffd070', '#ff6a5a', '#7affc0'][i % 3], 'glow', null, 5);
}
function tunnel(put, anim, ground) {
  const b = batch(), g = ground, r = rng(12);
  const rock = batch(), trim = batch();
  gorge(rock, trim, r, g);
  put.add(rock.mesh(), trim.mesh(false));
  // 出入り口の石の門。玉が後ろに来たら透ける
  for (const z of [-30, -42]) {
    const gate = batch();
    // 石積みの口。大きさと色を少しずつ変えた切り石を積む
    const stone = () => ['#a7a29a', '#8f8b88', '#bcb3a2', '#7f7d80'][Math.floor(r() * 4)];
    for (const x of [-48.3, -41.7]) for (let y = 9.7, k = 0; y < 12.8; k++) { const h = 0.34 + r() * 0.18; gate.box((k & 1 ? 0.95 : 0.75) + r() * 0.1, h - 0.05, 0.86 + r() * 0.12, [x, y + h / 2, z], stone(), 'soft'); y += h; }
    for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI, c = Math.cos(a), q = Math.sin(a), big = k === 8; gate.box(big ? 0.95 : 0.7 + r() * 0.2, big ? 0.66 : 0.56, big ? 1.04 : 0.82 + r() * 0.12, [-45 + c * 3.3, 12.9 + q * 1.65, z], big ? '#d8cfb8' : stone(), 'soft', [0, 0, Math.atan2(q * 3.3, c * 1.65) - Math.PI / 2]); }
    gate.ball(0.2, [-45, 15.15, z], '#ffb84a', 'glow');
    const o = gate.mesh(), m = o.children[0].material.clone(); m.transparent = true; o.children[0].material = m; put.add(o);
    anim.push((t, w) => { const b = w.ball, hide = b.x < -40 && b.z < z + 0.6 && b.z > z - 7; m.opacity += ((hide ? 0.22 : 1) - m.opacity) * 0.12; m.depthWrite = m.opacity > 0.9; });
  }
  // 灯り、光るきのこ、眠る猫のかわりの光る目
  for (let z = -33; z >= -40; z -= 3.5) b.beam([-48.2, 10, z], [-48.2, 11.7, z], 0.1, C.iron).box(0.3, 0.4, 0.3, [-48.1, 11.9, z], '#ffb84a', 'glow').cone(0.3, 0.2, [-48.1, 12.2, z], C.iron, 'iron', 6);
  for (let i = 0; i < 26; i++) { const x = i % 3 ? -48.35 - r() * 0.5 : -41.6 + r() * 0.3, z = -41.5 + r() * 11, s = 0.1 + r() * 0.16; b.cyl(s * 0.3, s * 0.4, s * 1.6, [x, 10 + s * 0.8, z], C.cream).ball(s, [x, 10 + s * 1.7, z], i & 1 ? '#3fe8d0' : '#b06aff', 'glow', [1, 0.6, 1], 6); }
  for (const [x, y, z] of [[-48.6, 13, -33], [-48.8, 10.6, -38.6]]) for (const dz of [0, 0.34]) b.ball(0.08, [x + 0.4, y, z + dz], '#ffe85a', 'glow');
  put.add(b.mesh());
  const bats = Array.from({ length: 5 }, (_, i) => { const o = new THREE.Group(), wings = [-1, 1].map((s) => { const w = batch().cone(0.22, 0.6, [s * 0.3, 0, 0], '#6a4a86', 'soft', 3, [0, 0, -s * Math.PI / 2]).mesh(false); o.add(w); return w; }); o.add(batch().ball(0.13, [0, 0, 0], '#4a3064', 'soft').mesh(false)); put.add(o); return { o, wings }; });
  anim.push((t) => bats.forEach(({ o, wings }, i) => { const a = t * 0.9 + i * 1.3; o.position.set(-46.5 + Math.sin(a) * 2.2, 13.4 + Math.sin(a * 2.3) * 0.5, -36 + Math.cos(a * 0.7) * 5); o.rotation.y = a; wings.forEach((w, j) => { w.rotation.z = (j ? 1 : -1) * Math.sin(t * 14 + i) * 0.6; }); }));
}
function village(put, anim, ground) {
  const b = batch(), g = ground, r = rng(64);
  const house = (x, z, y, w, h, d, wall) => {
    b.box(w, y + h - g, d, [x, (y + h + g) / 2, z], wall);
    b.add(place(new THREE.CylinderGeometry(0, 1, 1, 4), [x, y + h + 0.7, z], [0, Math.PI / 4, 0], [w * 0.82, 1.4, d * 0.82]), '#8a3a34', 'paint');
    b.add(place(new THREE.CylinderGeometry(0, 1, 1, 4), [x, y + h + 1.05, z], [0, Math.PI / 4, 0], [w * 0.6, 0.75, d * 0.6]), C.white, 'soft');
    b.box(0.3, 0.9, 0.3, [x + w * 0.2, y + h + 1, z], C.brick).box(0.42, 0.12, 0.42, [x + w * 0.2, y + h + 1.5, z], C.white, 'soft');
    for (const dx of [-w * 0.24, w * 0.24]) b.box(0.45, 0.55, 0.06, [x + dx, y + h * 0.55, z + d / 2 + 0.02], '#ffc860', 'glow').box(0.07, 0.55, 0.08, [x + dx, y + h * 0.55, z + d / 2 + 0.03], C.dwood);
    b.box(0.06, 0.55, 0.45, [x + w / 2 + 0.02, y + h * 0.55, z], '#ffc860', 'glow');
    for (let yy = y + h * 0.55 - 1.7, k = 0; yy > g + 1; yy -= 1.7, k++) {
      b.box(w + 0.06, 0.1, d + 0.06, [x, yy + 0.8, z], C.cream);
      for (const dx of [-w * 0.24, w * 0.24]) { const c = (k + (dx > 0 ? 1 : 0)) % 3 ? '#39406a' : '#ffc860'; b.box(0.45, 0.6, 0.06, [x + dx, yy, z + d / 2 + 0.02], c, c === '#39406a' ? 'iron' : 'glow').box(0.6, 0.09, 0.14, [x + dx, yy - 0.34, z + d / 2 + 0.04], C.white, 'soft'); }
      b.box(0.06, 0.6, 0.45, [x + w / 2 + 0.02, yy, z], k % 2 ? '#ffc860' : '#39406a', k % 2 ? 'glow' : 'iron');
    }
  };
  // 道の両脇の家。手前 (+x) は低く
  for (let i = 0; i < 5; i++) { house(-64.6, -57 - i * 2.8, 8, 2, 2 + r(), 2, ['#f0d7a8', '#d98a6a', '#a8bcd8', '#e8c890'][i % 4]); if (i !== 2) house(-53.2, -57.5 - i * 3, 3.8, 2.1, 2 + r() * 0.8, 2, ['#c9a0c0', '#f0d7a8', '#90b8a0'][i % 3]); }
  for (let i = 0; i < 16; i++) if ((i % 4) * 5 + Math.floor(i / 4) * 9 < 28) house(-68 - (i % 4) * 5 - r() * 2, -36 - Math.floor(i / 4) * 9 - r() * 4, g + 0.5 + (i % 4) * 1.2, 2.4, 2 + r(), 2.2, ['#f0d7a8', '#d98a6a', '#a8bcd8', '#e8c890'][i % 4]);
  // 広場から家並みへ下りる石の階段
  for (let i = 0; i < 14; i++) {
    const x = -54.7 + i * 0.42, y = 9 - i * 0.36;
    b.box(0.44, y - g, 2.2, [x, (y + g) / 2, -63.5], i & 1 ? '#a69c98' : '#beb4ac', 'soft').box(0.42, 0.1, 1.5, [x, y + 0.05, -63.5], '#eef3ff', 'soft');
    for (const z of [-62.4, -64.6]) b.box(0.44, 0.5, 0.24, [x, y + 0.2, z], '#8f8a98', 'soft').box(0.46, 0.16, 0.34, [x, y + 0.52, z], C.white, 'soft');
  }
  // 広場の下の雪原: 灯りのともる小屋と、もみの林と雪の吹きだまり
  for (let i = 0; i < 70; i++) {
    const x = -52 + (i % 7) * 3.6 + r() * 2.4, z = -86 + Math.floor(i / 7) * 3.8 + r() * 2.6, s = 0.9 + r() * 0.8;
    if (x > -53 && z > -72 && x < -49) continue;
    if (i % 8 === 3) { house(x, z, g + 0.5, 2.2, 1.6 + r(), 2, ['#f0d7a8', '#d98a6a', '#a8bcd8'][i % 3]); b.ball(0.16, [x + 1.6, g + 1.5, z + 1.2], '#ffd98a', 'glow').cyl(0.05, 0.05, 1.4, [x + 1.6, g + 0.7, z + 1.2], C.iron, 'iron', null, 6); }
    else if (i % 3 === 0) b.add(place(new THREE.SphereGeometry(1, 10, 6), [x, g - 0.2, z], [0, r() * 3, 0], [s * 2.4, s * 0.8, s * 1.4]), i & 1 ? '#dfe8fc' : '#c6d4f6', 'soft');
    else b.cone(0.95 * s, 1.5 * s, [x, g + 1 * s, z], '#2f5f56', 'soft', 7).cone(0.66 * s, 1.1 * s, [x, g + 1.85 * s, z], '#3d7468', 'soft', 7).cone(0.36 * s, 0.6 * s, [x, g + 2.55 * s, z], C.white, 'soft', 7);
  }
  // 駅の鐘楼と時計
  for (const x of [-61.3, -55.7]) b.beam([x, 9, -68.6], [x, 12.1, -68.6], 0.45, C.dwood, 'paint').box(0.8, 0.4, 0.8, [x, 9.2, -68.6], '#8390b8');
  b.box(6.4, 0.35, 0.7, [-58.5, 12.1, -68.6], C.dwood).add(place(new THREE.CylinderGeometry(0, 1, 1, 4), [-58.5, 12.9, -68.6], [0, Math.PI / 4, 0], [5, 1.2, 1.6]), C.dred, 'paint').add(place(new THREE.CylinderGeometry(0, 1, 1, 4), [-58.5, 13.25, -68.6], [0, Math.PI / 4, 0], [3.4, 0.7, 1.1]), C.white, 'soft');
  b.cyl(0.7, 0.7, 0.14, [-58.5, 13, -67.6], C.cream, 'glow', [Math.PI / 2, 0, 0], 24).torus(0.72, 0.09, [-58.5, 13, -67.5], C.gold, 'iron').box(0.07, 0.5, 0.04, [-58.5, 13.22, -67.48], C.coal).box(0.4, 0.07, 0.04, [-58.32, 13, -67.48], C.coal);
  // 駅の名札 (文字はなく、郵便のしるしだけ)
  b.box(1.8, 0.9, 0.1, [-63, 10.9, -68], C.cream).box(1.2, 0.6, 0.04, [-63, 10.9, -67.93], '#fdf4dc').beam([-63.6, 11.2, -67.9], [-63, 10.85, -67.9], 0.04, C.red, 'paint').beam([-62.4, 11.2, -67.9], [-63, 10.85, -67.9], 0.04, C.red, 'paint').beam([-63, 9, -68], [-63, 10.5, -68], 0.12, C.iron);
  // 街灯と、赤い郵便受け
  for (const [x, z] of [[-62.4, -55.6], [-54.6, -55.6], [-62.4, -63], [-54.6, -63], [-64.4, -43], [-52.6, -54.2]]) b.cyl(0.07, 0.1, 2.4, [x, 10.2, z], C.iron, 'iron').ball(0.24, [x, 11.55, z], '#ffd98a', 'glow').cone(0.34, 0.22, [x, 11.84, z], C.iron, 'iron', 6).cyl(0.14, 0.14, 8, [x, 5, z], C.iron, 'iron');
  b.cyl(0.42, 0.42, 1, [-54.6, 9.5, -66.5], C.red).ball(0.42, [-54.6, 10, -66.5], C.red, 'paint', [1, 0.6, 1]).box(0.4, 0.07, 0.04, [-54.6, 9.75, -66.07], C.coal).cyl(0.2, 0.2, 9 - g, [-54.6, (9 + g) / 2, -66.5], C.iron, 'iron');
  // もみの木と雪山
  for (let i = 0; i < 150; i++) {
    const x = -96 + r() * 62, z = -104 + r() * 74;
    if ((x > -67 && x < -38 && z > -72 && z < -28) || (x > -54 && z > -38)) continue;
    const s = 0.8 + r() * 0.9;
    b.cyl(0.12, 0.16, 0.7 * s, [x, g + 0.35 * s, z], C.dwood).cone(0.95 * s, 1.5 * s, [x, g + 1.3 * s, z], '#2f5f56', 'soft', 7).cone(0.66 * s, 1.1 * s, [x, g + 2.15 * s, z], '#3d7468', 'soft', 7).cone(0.36 * s, 0.6 * s, [x, g + 2.85 * s, z], C.white, 'soft', 7);
  }
  for (let i = 0; i < 46; i++) { const x = -90 + r() * 52, z = -92 + r() * 54; if (x > -68 && z > -74) continue; const s = 2 + r() * 3; b.add(place(new THREE.SphereGeometry(1, 12, 8), [x, g - 0.3, z], null, [s * 1.6, s * 0.5, s * 1.6]), '#dfe8fc', 'soft'); }
  // 峠の雪の壁と、村の灯りの道しるべ
  for (let z = -52; z <= -42; z += 1.1) b.ball(0.7 + r() * 0.4, [-40.2 + r() * 0.3, 10, z], C.white, 'soft', [1, 0.6, 1], 8);
  for (let x = -50; x <= -40; x += 1.2) b.ball(0.8 + r() * 0.5, [x, 10, -52.6], C.white, 'soft', [1, 0.7, 1], 8);
  for (let x = -49; x <= -41; x += 2) b.ball(0.12, [x, 11.2, -52.2], x % 4 ? '#ffd070' : '#ff6a5a', 'glow');
  b.box(9.4, 10 - g - 0.3, 9.4, [-45.3, (10 + g - 0.3) / 2, -47.3], '#62586c', 'soft');
  // 峠の崖: 岩の層、雪の棚、つらら
  const face = soup(), flip = { tri: (p, q, u, col) => face.tri([p[2], p[1], p[0]], [u[2], u[1], u[0]], [q[2], q[1], q[0]], col) }, rows = strata(g, 9.75, 4, 0, 0.04, r);
  const bulge = (base) => (z, v, dx) => base + dx * 0.6 + Math.sin(z * 0.8) * 0.3 + Math.abs(Math.sin(z * 1.7)) * 0.3 - 0.45;
  rockFace(face, r, { z0: -52, z1: -42, nz: 12, rows, x: bulge(-40), y: (z, v) => v });
  rockFace(flip, r, { z0: -50, z1: -40, nz: 12, rows, x: bulge(-42), y: (z, v) => v });
  face.into(b);
  for (let k = 0; k < 30; k++) { const len = 0.3 + r() * 0.8, u = r() * 9.6; b.cone(0.09, len, k & 1 ? [-49.8 + u, 9.7 - len / 2, -41.7] : [-39.7, 9.7 - len / 2, -51.8 + u], '#cfe4ff', 'glass', 5, [Math.PI, 0, 0]); }
  put.add(b.mesh());
  // 鐘。着くと揺れる
  const bell = new THREE.Group();
  bell.add(batch().add(place(new THREE.LatheGeometry([[0.02, 0], [0.3, -0.05], [0.42, -0.3], [0.5, -0.75], [0.75, -1.05]].map(([x, y]) => new THREE.Vector2(x, y)), 24), [0, 0, 0]), C.gold, 'iron').torus(0.73, 0.07, [0, -1.04, 0], C.gold, 'iron', [Math.PI / 2, 0, 0]).ball(0.16, [0, -1.1, 0], C.iron, 'iron').mesh());
  bell.children[0].traverse((o) => { if (o.isMesh) o.material.side = THREE.DoubleSide; });
  bell.position.set(-58.5, 11.95, -68.6); bell.scale.setScalar(1.15); put.add(bell);
  // 雪
  const n = 420, flakes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.45, 1.6) }), n), seeds = Array.from({ length: n }, () => [-72 + r() * 34, r() * 14, -74 + r() * 40, r() * 6]), M = new THREE.Matrix4();
  flakes.frustumCulled = false; flakes.userData.fx = true; put.add(flakes);
  let rung = null;
  anim.push((t, w) => {
    seeds.forEach(([x, y, z, ph], i) => { M.makeTranslation(x + Math.sin(t * 0.8 + ph) * 0.4, 7 + ((y - t * 0.9) % 14 + 14) % 14, z); flakes.setMatrixAt(i, M); }); flakes.instanceMatrix.needsUpdate = true;
    if (w.done && rung === null) rung = t; if (!w.done) rung = null;
    bell.rotation.z = rung === null ? Math.sin(t * 0.9) * 0.04 : Math.sin((t - rung) * 5) * 0.55 * Math.max(0.25, Math.exp(-(t - rung) * 0.35));
  });
  // 着いたあと、汽車の形の煙が星へのぼる
  const star = batch();
  for (let i = 0; i < 90; i++) star.add(place(new THREE.OctahedronGeometry(0.06 + r() * 0.08), [-74 + r() * 26, 17 + r() * 10, -88 + r() * 20]), r() < 0.2 ? '#ffd890' : '#dbe6ff', 'glow');
  put.add(star.mesh(false));
}

// 石積みの手前の面に窓と扉。f は面の位置、a0..a1 は横の範囲、top は床の高さ
function facade(b, axis, f, a0, a1, top, low, night) {
  const at = (a, y, d) => (axis === 'x' ? [f + d, y, a] : [a, y, f + d]), dim = (w, h, d) => (axis === 'x' ? [d, h, w] : [w, h, d]), turn = axis === 'x' ? [0, Math.PI / 2, 0] : null;
  b.box(...dim(a1 - a0 + 0.1, 0.22, 0.16), at((a0 + a1) / 2, top - 0.42, 0.04), C.cream);
  const n = Math.max(1, Math.floor((a1 - a0) / 1.7)), step = (a1 - a0) / n;
  for (let y = top - 1.7; y > low + 1.4; y -= 2.3) {
    b.box(...dim(a1 - a0 + 0.06, 0.12, 0.1), at((a0 + a1) / 2, y - 0.85, 0.02), '#e9d9b8');
    for (let i = 0; i < n; i++) {
      const a = a0 + step * (i + 0.5), lit = night || (i + Math.round(y)) % 3 === 0;
      b.box(...dim(0.72, 0.9, 0.05), at(a, y - 0.1, 0.02), lit ? '#ffc66a' : '#2c3350', lit ? 'glow' : 'iron').torus(0.36, 0.09, at(a, y + 0.35, 0.05), C.cream, 'paint', turn, Math.PI, 14);
      b.box(...dim(0.07, 1.15, 0.05), at(a, y + 0.1, 0.06), C.dgreen).box(...dim(0.9, 0.12, 0.22), at(a, y - 0.6, 0.08), C.cream);
      if ((i + Math.round(y)) % 2) for (let k = -1; k <= 1; k++) b.ball(0.11, at(a + k * 0.22, y - 0.47, 0.14), k ? C.leaf : '#e2483d', 'soft', null, 6);
    }
  }
}
function facades(put, ground) {
  const b = batch(), r = rng(29);
  const trim = batch();
  stationFront(b, trim, 'z', 37, 0, 9, 4.5, r); stationFront(b, trim, 'x', 9, 30, 37, undefined, r);
  facade(b, 'z', -9, -13, -6, 9, ground); facade(b, 'x', -6, -17, -9, 9, ground);
  facade(b, 'z', -11, -40, -35, 9, ground); facade(b, 'x', -35, -18, -16.6, 9, ground);
  // 終点の村は雪の積もった石垣で囲み、家並みへつなげる
  townWall(b, trim, 'z', -55, -55, -52, 0.7, r, undefined, ground); townWall(b, trim, 'x', -55, -68, -55, 0.55, r, undefined, ground);
  townWall(b, trim, 'x', -52, -55, -42, 1.5, r, -51.5, ground); townWall(b, trim, 'z', -42, -65, -52, 1.6, r, -62, ground);
  // 峠の雪の上。着地の的、そりの跡、うさぎの足あと、柵の提灯
  for (const [r0, c] of [[2.3, '#ff7a5a'], [1.5, '#4a78d0'], [0.7, '#ff7a5a']]) b.torus(r0, 0.07, [-57.2, 9.008, -47.5], c, 'paint', [Math.PI / 2, 0, 0], TAU, 48);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.box(0.7, 0.012, 0.16, [-57.2 + Math.cos(a) * 1.1, 9.008, -47.5 + Math.sin(a) * 1.1], '#ffc23c', 'paint', [0, -a, 0]); }
  for (const dx of [-0.35, 0.35]) for (let i = 0; i < 26; i++) b.box(0.09, 0.01, 0.56, [-58.5 + dx + Math.sin(i * 0.35) * 0.8, 9.006, -50.6 - i * 0.17], '#93a8dc', 'soft', [0, -Math.cos(i * 0.35) * 0.9, 0]);
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) b.ball(0.1, [-64 + i * 0.5 + (s > 0 ? 0.12 : 0), 9.006, -44.2 - Math.sin(i * 0.4) * 1.2 + s * 0.14], '#8fa3d8', 'soft', [1.2, 0.08, 0.8], 6);
  // 吹きだまりの濃淡ときらめき（平らなので玉の邪魔をしない）
  for (let i = 0; i < 34; i++) { const x = -64.2 + r() * 11.4, z = -54.2 + r() * 11.4, d = 0.35 + r() * 0.8; b.ball(d, [x, 9.001, z], ['#d6e1f9', '#c0cef1', '#cfdbf6'][i % 3], 'soft', [1.5, 0.008 / d, 0.7], 10); }
  for (let i = 0; i < 90; i++) b.ball(0.035, [-64.6 + r() * 12.2, 9.02, -54.6 + r() * 12.2], '#cfe4ff', 'glow', null, 4);
  for (let i = 0; i <= 8; i++) { const x = -64.8 + i * 1.6; b.beam([x, 9, -41.9], [x, 9.9, -41.9], 0.1, C.dwood, 'paint').ball(0.16, [x, 10.05, -41.9], i & 1 ? '#ff7a5a' : '#ffd070', 'glow'); }
  for (let i = 0; i <= 7; i++) { const z = -54.6 + i * 1.75; b.beam([-65.1, 9, z], [-65.1, 9.9, z], 0.1, C.dwood, 'paint').ball(0.16, [-65.1, 10.05, z], i & 1 ? '#ffd070' : '#7affc0', 'glow'); }
  // 高い水槽の台は木組み
  for (const x of [-47.6, -45, -42.4]) for (const z of [-17.6, -12.4]) b.beam([x, ground, z], [x, 13.4, z], 0.3, C.dwood, 'paint');
  for (let y = 1; y < 12; y += 3) { for (const z of [-17.6, -12.4]) b.beam([-47.6, y, z], [-42.4, y + 2.6, z], 0.12, C.wood, 'paint').beam([-42.4, y, z], [-47.6, y + 2.6, z], 0.12, C.wood, 'paint').box(5.6, 0.18, 0.18, [-45, y, z], C.dwood); for (const x of [-47.6, -42.4]) b.beam([x, y, -17.6], [x, y + 2.6, -12.4], 0.12, C.wood, 'paint'); }
  // 転車台の石組み
  for (let k = -1; k < 8; k++) { const y = -2.0 + 8.8 - k * 0.95; for (let i = 0; i < 18; i++) { const a = (i + (k & 1) / 2) / 18 * TAU; b.box(1.05, 0.8, 0.22, [-9.8 + Math.sin(a) * 3.26, y, -7.02 + Math.cos(a) * 3.26], ['#a298a8', '#8a8090', '#b3a2a0'][Math.floor(r() * 3)], 'soft', [0, a, 0]); } }
  // 空き地の林と岩、干し草
  const spot = (x0, x1, z0, z1, n, cols) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = 0.7 + r() * 0.8, c = cols[Math.floor(r() * cols.length)];
    if (i % 7 === 3) b.add(place(new THREE.DodecahedronGeometry(s * 0.8), [x, ground + 0.3, z], [r(), r(), r()]), '#9a8c90', 'soft');
    else if (i % 11 === 5) b.cyl(0.7, 0.8, 0.9, [x, ground + 0.45, z], C.straw, 'soft').cone(0.82, 0.8, [x, ground + 1.3, z], '#d3a63e', 'soft', 12);
    else b.cyl(0.12, 0.16, 0.7 * s, [x, ground + 0.35 * s, z], C.dwood).cone(0.95 * s, 1.6 * s, [x, ground + 1.35 * s, z], c, 'soft', 7).cone(0.62 * s, 1.1 * s, [x, ground + 2.25 * s, z], c, 'soft', 7); } };
  spot(-66, -37, -9, 24, 130, ['#c9622e', '#e09a32', '#3d7a50', '#a84428']); spot(-66, -50, -28, -9, 46, ['#3d7a50', '#2e6b4c', '#a84428']); spot(-58, -48.5, -30, -9, 56, ['#3d7a50', '#c9622e', '#e09a32']); spot(-49, -37, -11, -7, 9, ['#c9622e', '#e09a32']);
  spot(-62, -20, 26, 46, 70, ['#4f9a4a', '#2e6b4c', '#68b055']); spot(-4, 30, 48, 62, 50, ['#4f9a4a', '#2e6b4c', '#68b055']);
  put.add(b.mesh(), trim.mesh(false));
}

// ───── 時刻。玉の居場所で光の色が移る
const HOURS = [
  { sun: '#ffd8a0', si: 3.1, sky: '#cfe4ff', floor: '#a07a5a', fi: 0.95, haze: '#e8c8a0', rim: '#ffb070', bloom: 0.3 },   // 朝
  { sun: '#fff2d8', si: 3.4, sky: '#dcecff', floor: '#8a9a60', fi: 1.05, haze: '#a8d0e8', rim: '#bfe0ff', bloom: 0.24 },  // 昼
  { sun: '#ff9a52', si: 3.2, sky: '#ffc4a0', floor: '#6a4a68', fi: 0.8, haze: '#c8707a', rim: '#ff6a5a', bloom: 0.36 },   // 夕
  { sun: '#8aa0ff', si: 1.2, sky: '#6a78c8', floor: '#2a2440', fi: 0.55, haze: '#1a1c3a', rim: '#4ad0ff', bloom: 0.55 },  // 闇
  { sun: '#b8ccff', si: 1.6, sky: '#8ea4f0', floor: '#4a4a80', fi: 0.72, haze: '#35467e', rim: '#ffc070', bloom: 0.3 },  // 雪の夜
];
const hourAt = (b) => {
  if (b.z < -43 || b.x < -52) return 4;
  if (b.x < -38) return b.z < -23 ? mix(2.3, 3, smooth(-23, -30, b.z)) : 2.2;
  if (b.x < -12) return mix(1.6, 2, smooth(-13, -20, b.x));
  if (b.z > 29) return 0;
  return b.z > 18 ? mix(0, 1, smooth(29, 18, b.z)) : mix(1, 1.6, smooth(0, -16, b.z));
};
const A = new THREE.Color(), B = new THREE.Color();
let hour = 0;

export default {
  ground: 0, dust: [0.12, 0.3, '#fff0d0'],
  floor: Object.fromEntries(['main', 'station', 'wall', 'straw', 'table', 'lawn', 'parlor', 'court', 'tower', 'chute', 'sweets', 'snow', 'bed'].map((k) => [k, ['#ffffff', '#f4efe6']])),
  trim: { color: '#d9a03c', metalness: 0.8, roughness: 0.3 }, rail: { color: '#c8922e', metalness: 0.7, roughness: 0.3 },
  skirt: (w) => { const { x, z } = w.cell; if (x >= -50 && x < -40 && z >= -52 && z < -42) return 0.5; if (x >= 2 && x < 7 && z >= -6 && z < 30) return 1.1; if (x >= -48 && x < -42 && z >= -18 && z < -12) return 0.6; if (x >= -48 && x < -42 && z >= -42 && z < -30) return 0.5; if (x >= -36 && x < -13 && z >= -16 && z < -13) return 0.5; if (x >= -47 && x < -43 && z >= -30 && z < -18) return 0.5; return 30; },
  mat: (n) => floorMat(n),
  side: (n) => sideMat(n),
  mover: (m, kit) => (m.type === 'tray' ? tray(m, kit) : m.skin === 'turntable' ? turntable(m, kit) : m.skin === 'plow' ? plow(m, kit) : FIGURE[m.skin] ? figure(m, kit) : null),
  check(c, i, kit) { // 通ると青に変わる腕木の信号
    const g = new THREE.Group(), x = c.x + 0.12, z = c.z + 0.12, arm = new THREE.Group();
    g.add(batch().cyl(0.05, 0.08, 1.7, [0, 0.85, 0], C.steel, 'iron').box(0.3, 0.1, 0.3, [0, 0.05, 0], C.iron, 'iron').ball(0.09, [0, 1.75, 0], C.gold, 'iron').mesh());
    arm.add(batch().box(0.75, 0.18, 0.05, [0.38, 0, 0], C.red).box(0.12, 0.19, 0.06, [0.55, 0, 0], C.white).mesh()); arm.position.set(0, 1.5, 0); g.add(arm);
    const m = new THREE.MeshStandardMaterial({ color: '#111', emissive: lin('#ff4a2a'), emissiveIntensity: 2.4 }), lamp = shade(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), m)); lamp.position.set(0, 1.22, 0.06); g.add(lamp);
    g.position.set(x, c.h, z); let k = 0;
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; k += ((on ? 1 : 0) - k) * 0.1; arm.rotation.z = k * 0.85; m.emissive.set(on ? '#3aff8a' : '#ff4a2a'); });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), b = batch(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    b.box(G.w - 0.2, 0.02, G.d - 0.2, [0, 0.006, 0], C.dred);
    for (let i = 0; i < 2; i++) b.torus(1.15 - i * 0.35, 0.05, [0, 0.035, 0], '#ffd070', 'glow', [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.box(0.5, 0.02, 0.07, [Math.cos(a) * 1.55, 0.025, Math.sin(a) * 1.55], '#ffd070', 'glow', [0, -a, 0]); }
    g.add(b.mesh(false)); g.position.set(cx, G.h, cz); return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#31406e'], [0.55, '#7f8fc0'], [1, '#d9a890']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build({ lv, world, group, base, anim, ground, put }) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(GS, GS).rotateX(-Math.PI / 2), phys({ map: groundTex(), roughness: 0.95 }));
    floor.position.set(GX + GS / 2, ground, GZ + GS / 2); floor.receiveShadow = true; base.add(floor);
    const speed = { v: 0, dt: 0 }; let last = null;
    // 駅を離れると汽車が走りだす
    anim.push((t, w) => { speed.dt = last === null ? 0 : clamp(t - last, 0, 0.05); last = t; const want = w.ball.z < 29.6 || w.ball.x < 0 ? 7 : 0.6; speed.v += (want - speed.v) * (1 - Math.exp(-0.7 * speed.dt)); });
    const clocks = station(base);
    anim.push((t) => clocks.forEach(([h, m]) => { m.rotation.z = t * 0.8; h.rotation.z = t * 0.8 / 12 + 2; }));
    embankment(base, ground);
    wagons(base, anim, speed);
    locomotive(base, anim, speed);
    moving(group, anim, speed, ground);
    seaCar(group, anim, speed);
    yard(base, anim, ground);
    valley(base, anim, ground);
    waterTower(base, anim, ground);
    flume(base, anim, ground);
    tunnel(base, anim, ground);
    village(base, anim, ground);
    facades(base, ground);
    farSide(base, anim, ground);
    // 煙突の煙は後ろへたなびく。駅の足もとの湯気と、給水塔の水しぶき
    const r = rng(2), e = [];
    for (let i = 0; i < 40; i++) e.push({ p: [4.5 + (r() - 0.5) * 0.6, 8.9, -16], v: [6 + r() * 2, 1.6 + r() * 1.4, 7 + r() * 2], r: 0.8 + r() * 0.35, rate: 0.22, ph: i / 40 });
    for (let i = 0; i < 8; i++) e.push({ p: [i & 1 ? 1.6 : 7.4, 4.4, -12 - (i % 4) * 1.4], v: [i & 1 ? -2 : 2, 1.2, 1], r: 0.5, rate: 0.6, ph: r() });
    for (let i = 0; i < 10; i++) e.push({ p: [-41 + (r() - 0.5), 8.7, -14.5 + (i & 1 ? 1.2 : -1.2)], v: [0, 2 + r() * 2, 0], r: 0.4, rate: 0.5, ph: r() });
    for (let i = 0; i < 6; i++) e.push({ p: [-37, 10.9, -18.6], v: [0, -3, 0.3], r: 0.22, rate: 1.1, ph: i / 6 });
    for (let i = 0; i < 44; i++) e.push({ p: [-45.6 + r(), 10.2, -47.5 + (i & 1 ? 1.5 : -1.5)], v: [-3 + r() * 4, 3 + r() * 6, (i & 1 ? 1 : -1) * (2 + r() * 5)], r: 0.2 + r() * 0.3, rate: 0.9, ph: r(), on: (w) => w.movers.some((m) => m.skin === 'plow' && m.hit && w.t - m.hit < 1.6) });
    for (let i = 0; i < 26; i++) e.push({ p: [-58.5, 17, -72], v: [-3 + Math.sin(i) * 2, 11, -6], r: 0.75 - i * 0.015, rate: 0.12, ph: i / 26, on: (w) => w.done });
    puffs(base, anim, e, '#f4eee6', 0.62);
    trail(base, anim);
  },
  mood(t, w, { sun, fill, rim, haze, bloom, dt }) {
    const k = 1 - Math.exp(-3.5 * (dt || 0.016));
    hour += (hourAt(w.ball) - hour) * k;
    const i = Math.min(3, Math.floor(hour)), f = hour - i, a = HOURS[i], c = HOURS[i + 1];
    const col = (key, out) => out.set(a[key]).lerp(B.set(c[key]), f);
    sun.color.copy(col('sun', A)); sun.intensity = mix(a.si, c.si, f);
    fill.color.copy(col('sky', A)); fill.groundColor.copy(col('floor', A)); fill.intensity = mix(a.fi, c.fi, f);
    rim.color.copy(col('rim', A)); haze.color.copy(col('haze', A)); bloom.strength = mix(a.bloom, c.bloom, f);
  },
};
