// 砂漠を走る鉱石の長い列車。床は動かず、砂と枕木と車輪が流れて走って見える。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, G = 0.55;
const C = new THREE.Color(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
const noise = (x, z) => Math.sin(x * 0.37 + Math.sin(z * 0.23) * 2) * 0.55 + Math.sin(z * 0.41 + x * 0.13 + 2) * 0.45;
const memo = {};
const once = (k, f) => memo[k] || (memo[k] = f());

// ───── 素材
const speckle = (g, s, r, base, dots, n, size) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[(r() * dots.length) | 0]; const w = 1 + r() * r() * size; g.fillRect(r() * s, r() * s, w, w); }
};
const TEX = {
  // 塗りむら、流れた錆、リベット
  rust: () => canvasTex(512, (g, s) => {
    const r = rng(5); speckle(g, s, r, '#d8b4a4', ['#b87860', '#f0d8c8', '#8a5248', '#c89078'], 2600, 14);
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s * 0.5, h = 30 + r() * 190, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(96,40,24,.55)'); q.addColorStop(1, 'rgba(96,40,24,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 9, h); }
    for (let x = 16; x < s; x += 48) for (const y of [18, 250, 490]) { g.fillStyle = '#6a3a30'; g.beginPath(); g.arc(x + 2, y + 2, 7, 0, TAU); g.fill(); g.fillStyle = '#f8e4d4'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); }
  }),
  ore: () => canvasTex(512, (g, s) => {
    const r = rng(9); speckle(g, s, r, '#a89098', ['#786070', '#c8b0b8', '#584458', '#d8c8d0', '#a87868'], 3400, 22);
    for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,240,255,.7)'; g.fillRect(r() * s, r() * s, 3, 3); }
  }),
  plank: () => canvasTex(512, (g, s) => {
    const r = rng(12); speckle(g, s, r, '#dcc0a0', ['#c09870', '#f0dcc0', '#a87c58'], 2000, 8);
    g.fillStyle = '#6a4632'; for (let x = 0; x < s; x += 64) g.fillRect(x, 0, 4, s);
    for (let x = 32; x < s; x += 64) for (const y of [20, 300]) { g.beginPath(); g.arc(x, y + (x % 128), 4, 0, TAU); g.fill(); }
  }),
  plate: () => canvasTex(512, (g, s) => {
    const r = rng(15); speckle(g, s, r, '#c8b8b4', ['#a89490', '#e4d8d0', '#8a6860'], 1800, 9);
    g.lineCap = 'round'; g.lineWidth = 9;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = x * 64 + 32, cy = y * 64 + 32, k = (x + y) % 2 ? 1 : -1; g.strokeStyle = '#8a7470'; g.beginPath(); g.moveTo(cx - 17, cy - 17 * k + 3); g.lineTo(cx + 17, cy + 17 * k + 3); g.stroke(); g.strokeStyle = '#f4ece4'; g.beginPath(); g.moveTo(cx - 17, cy - 17 * k); g.lineTo(cx + 17, cy + 17 * k); g.stroke(); }
  }),
  sand: () => canvasTex(512, (g, s) => {
    const r = rng(21); speckle(g, s, r, '#f4e8dc', ['#e0cab8', '#ffffff', '#d0b09c'], 2400, 3);
    // 風紋
    for (let y = 0; y < s; y += 32) { for (const [dy, col, w] of [[0, 'rgba(150,100,100,.15)', 8], [-7, 'rgba(255,255,255,.38)', 4]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, y + dy + Math.sin((x / s) * TAU * 2 + y * 0.7) * 9 + Math.sin((x / s) * TAU * 5 + y) * 3); g.stroke(); } }
  }),
};
const tx = (k) => once('t-' + k, TEX[k]);
const M = {
  iron: () => once('iron', () => phys({ map: tx('rust'), bumpMap: tx('rust'), bumpScale: 2, vertexColors: true, roughness: 0.6, metalness: 0.35, side: THREE.DoubleSide })),
  matte: () => once('matte', () => phys({ vertexColors: true, roughness: 0.82 })),
  ore: () => once('oreM', () => phys({ map: tx('ore'), bumpMap: tx('ore'), bumpScale: 4, vertexColors: true, roughness: 0.5, metalness: 0.2, flatShading: true })),
  sand: () => once('sandM', () => phys({ map: tx('sand'), bumpMap: tx('sand'), bumpScale: 3, vertexColors: true, roughness: 0.92 })),
  ground: () => once('groundM', () => phys({ map: tx('sand'), bumpMap: tx('sand'), bumpScale: 2, vertexColors: true, roughness: 0.95 })),
  cliff: () => once('cliffM', () => phys({ map: tx('ore'), vertexColors: true, roughness: 0.8, flatShading: true })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true })),
};

// ───── 形をまとめる
class Kit {
  constructor() { this.bins = {}; }
  add(bin, geom, color, p, r, s) {
    const g = geom.index ? geom.toNonIndexed() : geom;
    if (s) g.scale(...s);
    if (r) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)));
    if (p) g.translate(...p);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    C.set(color); if (bin === 'glow') C.multiplyScalar(1.8);
    for (let i = 0; i < n; i++) C.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.clearGroups();
    (this.bins[bin] ||= []).push(g); return g;
  }
  box(bin, c, w, h, d, p, r) { return this.add(bin, new THREE.BoxGeometry(w, h, d), c, p, r); }
  cyl(bin, c, r0, r1, h, p, r, k = 10) { return this.add(bin, new THREE.CylinderGeometry(r0, r1, h, k), c, p, r); }
  ball(bin, c, rad, p, s) { return this.add(bin, new THREE.SphereGeometry(rad, 9, 6), c, p, null, s); }
  cone(bin, c, rad, h, p, r, k = 8) { return this.add(bin, new THREE.ConeGeometry(rad, h, k), c, p, r); }
  torus(bin, c, rad, t, p, r, k = 16, arc = TAU) { return this.add(bin, new THREE.TorusGeometry(rad, t, 6, k, arc), c, p, r); }
  rock(bin, c, rad, p, s, seed = 1) {
    const g = new THREE.IcosahedronGeometry(rad, 0), r = rng(seed);
    return this.add(bin, g, c, p, [r() * 3, r() * 3, r() * 3], s);
  }
  tube(bin, c, pts, rad, seg = 16, k = 6) { return this.add(bin, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V3(...q))), seg, rad, k), c); }
  geo(bin) { return mergeGeometries(this.bins[bin]); }
  group(cast = true) {
    const o = new THREE.Group();
    for (const k of Object.keys(this.bins)) { const m = new THREE.Mesh(this.geo(k), M[k]()); m.castShadow = cast && k !== 'glow'; m.receiveShadow = k !== 'glow'; o.add(m); }
    return o;
  }
}

// ───── 道に沿った座標
let T = null;
const train = () => (T ||= window.KatamukiStages.find((s) => s.id === 'tetsu').train);
const yawAt = (s) => -s / train().R;
const along = (s, e = 0, y = 0) => { const p = train().P(s, e); return [p[0], y, p[1]]; };
// s, e の位置に、進む向きを x にして置く
const at = (g, s, e, y) => { g.position.set(...along(s, e, y)); g.rotation.y = yawAt(s); return g; };
// 貨車の外で、画面の奥になる側
const back = (s) => (s < 46 ? -1 : 1);
// 道から測った遠さ
const off = (x, z) => {
  let d = Math.abs(Math.hypot(x, z - train().R) - train().R);
  if (x < -40 && z > 50) d = 40;
  d = Math.min(d, Math.max(0, Math.abs(x - 58) - 5) + Math.max(0, 50 - z) + Math.max(0, z - 82));
  return d;
};
// 波打ち際。桟橋のところが湾の奥で、左右の岬が沖へ張り出す
const shore = (x) => 67 + 7.5 * ease(3, 15, Math.abs(x - 58)) + 1.6 * Math.sin(x * 0.33) + 0.5 * Math.sin(x * 0.9);
const ground = (x, z) => {
  const d = off(x, z), k = ease(3.8, 15, d);
  const u = x * 0.8 + z * 0.6, v = -x * 0.6 + z * 0.8;
  // 尾根の鋭い砂丘
  const ridge = (1 - Math.abs(Math.sin(u * 0.085 + Math.sin(v * 0.06) * 1.7 + noise(x * 0.2, z * 0.2)))) ** 2;
  const sea = ease(-2, 3, z - shore(x)) * ease(25, 40, x);
  return G + k * (ridge * (2.2 + 2.4 * clamp(noise(x * 0.13, z * 0.13) + 0.5)) + (z > 55 ? Math.max(0, noise(x * 0.5, z * 0.5)) : noise(x * 0.5, z * 0.5)) * 0.3) * (1 - sea) - sea * 1.2;
};

// ───── 貨車
const COLORS = { ore: '#a4523a', heap: '#8a4438', goat: '#3f7a78', boat: '#c4603c', jolt: '#7a5a78', land: '#b87040', storm: '#8c6a48', rock: '#6a4a58', night: '#54405c', dawn: '#c06a5c' };
function wagonBody(K, kind, s0, s1) {
  const t = train(), col = COLORS[kind], n = Math.ceil((s1 - s0) / 1.2), bot = t.Y - 1.15;
  const edge = (i, side) => {
    const u = i / n, h = t.halfOf(kind, u) + 0.1, s = mix(s0, s1, u);
    return [along(s, side * h, t.Y + t.lift(kind, u, side > 0 ? 1 : 0) - 0.05), along(s, side * h * 0.86, bot), u, s, h];
  };
  const quad = (a, b, c, d, color, uw) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, uw, 1, uw, 0, 0, 1, uw, 0, 0, 0], 2));
    g.computeVertexNormals(); K.add('iron', g, color);
  };
  const r = rng(Math.round(s0 * 7) + 3);
  for (let i = 0; i < n; i++) {
    const shadeCol = '#' + C.set(col).multiplyScalar(0.86 + r() * 0.28).getHexString();
    for (const side of [-1, 1]) {
      const [a, b] = edge(i, side), [c, d, u, s, h] = edge(i + 1, side);
      quad(a, c, d, b, shadeCol, (s1 - s0) / n / 2);
      // 上の縁と、縦の補強
      K.add('iron', new THREE.BoxGeometry(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) + 0.05, 0.09, 0.09), '#d8875c', [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.02, (a[2] + c[2]) / 2], [0, yawAt(s - 0.6), Math.atan2(c[1] - a[1], (s1 - s0) / n)]);
      if (i < n - 1) K.box('iron', '#7a3628', 0.13, c[1] - bot, 0.12, along(s, side * (h * 0.95), (c[1] + bot) / 2), [0, yawAt(s), 0]);
    }
  }
  for (const i of [0, n]) { const [a, b] = edge(i, -1), [c, d] = edge(i, 1); quad(a, c, d, b, col, 1.4); }
  // 台枠と台車
  for (const [s, w] of [[s0 + 0.9, 1.5], [s1 - 0.9, 1.5]]) {
    K.box('iron', '#3a2830', w, 0.22, 2.1, along(s, 0, bot - 0.42), [0, yawAt(s), 0]);
    for (const side of [-1, 1]) K.box('iron', '#4a3038', w + 0.2, 0.18, 0.12, along(s, side * 1.15, bot - 0.62), [0, yawAt(s), 0]);
  }
  K.box('iron', '#4a3038', (s1 - s0) * 0.9, 0.2, 0.5, along((s0 + s1) / 2, 0, bot - 0.12), [0, yawAt((s0 + s1) / 2), 0]);
}
const wheelSpots = (s0, s1) => [s0 + 0.45, s0 + 1.35, s1 - 1.35, s1 - 0.45].flatMap((s) => [[s, -1.02], [s, 1.02]]);

// ───── 乗っている人と生き物
const person = (K, p, coat, veil, yaw) => {
  const [x, y, z] = p;
  K.cone('matte', coat, 0.34, 0.66, [x, y + 0.33, z], null, 10);
  K.ball('matte', '#a86c48', 0.14, [x, y + 0.74, z]);
  // ターバン。目だけを出す
  K.ball('matte', veil, 0.17, [x, y + 0.82, z], [1.06, 0.72, 1.06]);
  K.cyl('matte', veil, 0.15, 0.17, 0.11, [x, y + 0.66, z]);
  for (const q of [-1, 1]) K.ball('matte', '#2a1810', 0.022, [x + Math.cos(yaw) * 0.135 - Math.sin(yaw) * q * 0.05, y + 0.76, z - Math.sin(yaw) * 0.135 - Math.cos(yaw) * q * 0.05]);
};
const goat = (coat, patch = '#f4e8d8') => {
  const K = new Kit();
  K.ball('matte', coat, 0.26, [0, 0.42, 0], [1.35, 0.9, 0.85]); K.ball('matte', patch, 0.14, [-0.1, 0.5, 0], [1.1, 0.8, 1.45]);
  K.ball('matte', coat, 0.15, [0.34, 0.66, 0], [1.1, 1, 0.85]); K.ball('matte', patch, 0.08, [0.48, 0.6, 0]);
  for (const s of [-1, 1]) {
    K.cone('matte', '#e8d0a0', 0.035, 0.2, [0.3, 0.84, s * 0.07], [s * 0.3, 0, 0.5], 6);
    K.ball('matte', coat, 0.08, [0.3, 0.68, s * 0.17], [0.6, 0.35, 1.3]);
    K.ball('matte', '#201410', 0.028, [0.43, 0.71, s * 0.09]);
    for (const x of [-0.2, 0.2]) K.cyl('matte', '#4a3028', 0.045, 0.035, 0.32, [x, 0.16, s * 0.11]);
  }
  K.cone('matte', coat, 0.05, 0.16, [-0.36, 0.56, 0], [0, 0, 0.8]);
  return K.group();
};
const camel = () => {
  const K = new Kit(), c = '#c89464';
  K.ball('matte', c, 0.5, [0, 1.25, 0], [1.5, 0.8, 0.7]); K.ball('matte', c, 0.3, [-0.08, 1.64, 0], [1.1, 1, 0.8]);
  K.tube('matte', c, [[0.55, 1.3, 0], [0.95, 1.35, 0], [1.05, 1.95, 0], [1.2, 2.1, 0]], 0.13);
  K.ball('matte', c, 0.17, [1.3, 2.1, 0], [1.4, 0.85, 0.8]);
  for (const s of [-1, 1]) { K.cone('matte', c, 0.05, 0.13, [1.18, 2.27, s * 0.09]); for (const x of [-0.45, 0.45]) K.cyl('matte', '#a87448', 0.09, 0.06, 1.1, [x, 0.55, s * 0.24]); }
  K.box('matte', '#3a5aa0', 0.5, 0.3, 0.78, [-0.05, 1.55, 0]); K.box('matte', '#c84838', 0.52, 0.08, 0.8, [-0.05, 1.46, 0]);
  return K.group();
};

// ───── 流れるもの
function flow(group, anim, geom, mat, items, span, start, speed, cast = false) {
  const im = new THREE.InstancedMesh(geom, mat, items.length), o = new THREE.Object3D();
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false;
  const set = (t) => {
    items.forEach((q, i) => {
      const s = start + ((((q.s - start + t * speed) % span) + span) % span);
      at(o, s, q.e, q.y); o.rotation.y += q.r || 0; o.scale.set(...q.k); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  set(0); anim.push((t) => set(t)); group.add(im); return im;
}
const plain = (color, rough = 0.85, metal = 0) => phys({ color, roughness: rough, metalness: metal });

// ───── 組み立て
// 先頭の灯と煙。夜にだけ濃くする
const headlight = [];

function build(kit) {
  const { group, anim } = kit, t = train(), Y = t.Y, K = new Kit(), R = rng(77);

  // 砂の地面
  {
    const X0 = -110, X1 = 120, Z0 = -90, Z1 = 84, step = 1.6, nx = Math.round((X1 - X0) / step), nz = Math.round((Z1 - Z0) / step);
    const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz), A = g.attributes.position, col = new Float32Array(A.count * 3), uv = g.attributes.uv;
    for (let i = 0; i < A.count; i++) { const x = A.getX(i) + (X0 + X1) / 2, z = -A.getY(i) + (Z0 + Z1) / 2; A.setXYZ(i, x, ground(x, z), z); uv.setXY(i, (x * 0.8 + z * 0.6) / 10, (-x * 0.6 + z * 0.8) / 10); }
    g.computeVertexNormals();
    const N = g.attributes.normal, c2 = new THREE.Color();
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i), y = A.getY(i), z = A.getZ(i), lee = clamp((N.getX(i) * 0.9 + N.getZ(i) * 0.3) * 2.2);
      C.set('#cc8a68').lerp(c2.set('#e8b898'), ease(-0.6, 0.7, noise(x * 0.22, z * 0.22))).lerp(c2.set('#f8dcac'), ease(1, 3.8, y));
      C.lerp(c2.set('#705c90'), lee * 0.85);
      // 線路のまわりは砕石で色が沈む
      C.lerp(c2.set('#8c6260'), 1 - ease(1.6, 3.4, off(x, z)));
      C.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const o = new THREE.Mesh(g, M.ground()); o.receiveShadow = true; group.add(o);
  }

  // 線路。枕木と砂利と影の帯は後ろへ流れる
  {
    for (const e of [-1.02, 1.02]) for (let s = -90; s < 46; s += 2) K.box('iron', '#b89890', 2.05, 0.12, 0.12, along(s + 1, e, G + 0.22), [0, yawAt(s + 1), 0]);
    for (let s = 46; s < t.END + 30; s += 2) if (s < t.END - 8) for (const e of [-1.02, 1.02]) K.box('iron', '#b89890', 2.05, 0.12, 0.12, along(s + 1, e, G + 0.22), [0, yawAt(s + 1), 0]);
    const sleepers = []; for (let s = 0; s < 176; s += 0.9) sleepers.push({ s, e: 0, y: G + 0.1, k: [1, 1, 1] });
    flow(group, anim, new THREE.BoxGeometry(0.34, 0.12, 2.9), plain('#5a3430'), sleepers, 176, -90, 9);
    const gravel = [], ripple = [], scrub = [], stone = [];
    for (let i = 0; i < 520; i++) gravel.push({ s: R() * 176, e: (R() < 0.5 ? -1 : 1) * (1.5 + R() * R() * 3), y: G + 0.06, r: R() * 6, k: [0.5 + R(), 0.4 + R() * 0.5, 0.5 + R()] });
    for (let i = 0; i < 170; i++) { const e = (R() < 0.5 ? -1 : 1) * (3 + R() * 9); ripple.push({ s: R() * 176, e, y: G + 0.04, r: 0.5 + R() * 0.25, k: [0.6 + R() * 2.4, 1, 0.5 + R()] }); }
    for (let i = 0; i < 60; i++) scrub.push({ s: R() * 176, e: (R() < 0.5 ? -1 : 1) * (3.2 + R() * 5), y: G + 0.12, r: R() * 6, k: [0.6 + R() * 0.8, 0.5 + R(), 0.6 + R() * 0.8] });
    for (let i = 0; i < 36; i++) stone.push({ s: R() * 176, e: (R() < 0.5 ? -1 : 1) * (4 + R() * 6), y: G + 0.1, r: R() * 6, k: [0.5 + R(), 0.4 + R() * 0.6, 0.5 + R()] });
    flow(group, anim, new THREE.TetrahedronGeometry(0.17), plain('#7a4a50', 0.7, 0.2), gravel, 176, -90, 9);
    flow(group, anim, new THREE.BoxGeometry(1.1, 0.02, 0.09), plain('#a85c58'), ripple, 176, -90, 9);
    flow(group, anim, new THREE.ConeGeometry(0.2, 0.34, 5), plain('#8a8a50'), scrub, 176, -90, 9, true);
    flow(group, anim, new THREE.DodecahedronGeometry(0.42), plain('#8a4450'), stone, 176, -90, 9, true);
    // 砂の上を走る筋
    const drift = []; for (let i = 0; i < 90; i++) drift.push({ s: R() * 120, e: (R() - 0.5) * 16, y: G + 0.25 + R() * 0.3, k: [0.5 + R() * 2, 1, 1] });
    const im = flow(group, anim, new THREE.BoxGeometry(1, 0.015, 0.05), new THREE.MeshBasicMaterial({ color: '#ffd8b8', transparent: true, opacity: 0.45, depthWrite: false }), drift, 120, -20, 14);
    im.userData.fx = true;
  }

  // 床のある貨車と、後ろへ続く鉱石の貨車
  for (const [s0, s1, kind] of t.CARS) wagonBody(K, kind, s0, s1);
  const far = [];
  for (let s = -8.2; s > -28; s -= 7.6) far.push([s, s + 6.4]);
  {
    const W = new Kit(), r = rng(41);
    for (const side of [-1, 1]) { W.box('iron', '#9a4a36', 6.4, 1.2, 0.14, [0, -0.55, side * 1.62], [side * 0.1, 0, 0]); W.box('iron', '#d8875c', 6.5, 0.1, 0.1, [0, 0.05, side * 1.68]); for (let x = -2.4; x <= 2.4; x += 1.2) W.box('iron', '#7a3628', 0.13, 1.2, 0.12, [x, -0.55, side * 1.7]); }
    for (const x of [-3.2, 3.2]) W.box('iron', '#8a4030', 0.14, 1.2, 3.3, [x, -0.55, 0]);
    for (let i = 0; i < 46; i++) { const x = -2.7 + r() * 5.4, z = -1.2 + r() * 2.4; W.rock('ore', ['#6a4860', '#8a5460', '#4a3850', '#9a5a48'][i % 4], 0.34 + r() * 0.3, [x, -0.15 + (1 - (z / 1.6) ** 2) * (0.3 + 0.35 * Math.abs(Math.sin(x * 1.5))), z], [1.2, 0.8, 1], i + 2); }
    W.box('iron', '#4a3038', 5.8, 0.2, 0.5, [0, -1.3, 0]); W.box('iron', '#3a2830', 1.6, 0.2, 0.2, [3.6, -1.1, 0]);
    for (const x of [-2.4, 2.4]) W.box('iron', '#3a2830', 1.6, 0.3, 2.2, [x, -1.55, 0]);
    for (const bin of Object.keys(W.bins)) {
      const im = new THREE.InstancedMesh(W.geo(bin), M[bin](), far.length), o = new THREE.Object3D();
      far.forEach(([a, b], i) => { at(o, (a + b) / 2, 0, Y); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; group.add(im);
    }
  }

  // 車輪
  {
    const spots = [...t.CARS.flatMap(([a, b]) => wheelSpots(a, b)), ...far.flatMap(([a, b]) => wheelSpots(a, b))];
    const W = new Kit();
    W.cyl('iron', '#5a3a40', 0.42, 0.42, 0.14, null, [Math.PI / 2, 0, 0], 14);
    W.cyl('iron', '#e0c0b0', 0.12, 0.12, 0.2, null, [Math.PI / 2, 0, 0], 8);
    for (let i = 0; i < 3; i++) W.box('iron', '#c09088', 0.72, 0.07, 0.17, null, [0, 0, i * Math.PI / 3]);
    const im = new THREE.InstancedMesh(W.geo('iron'), M.iron(), spots.length), o = new THREE.Object3D(); im.frustumCulled = false; im.castShadow = true;
    o.rotation.order = 'YXZ';
    const set = (time) => { spots.forEach(([s, e], i) => { o.position.set(...along(s, e, G + 0.68)); o.rotation.set(0, yawAt(s), -time * 21 + i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; };
    set(0); anim.push((time) => set(time)); group.add(im);
    // 車輪の立てる砂煙
    const puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: '#ffc8a0', transparent: true, opacity: 0.2, depthWrite: false }), 260), p = new THREE.Object3D();
    puff.frustumCulled = false; puff.userData.fx = true; group.add(puff);
    const at0 = spots.filter((_, i) => i % 3 === 0);
    anim.push((time) => {
      for (let i = 0; i < 260; i++) { const [s, e] = at0[i % at0.length], k = (time * 1.4 + i * 0.37) % 1; p.position.set(...along(s - (-k * 3.2), e * (1.1 + k * 0.7), G + 0.2 + k * 0.7)); p.scale.setScalar(0.35 + k * 1.3 * (1 - k)); p.updateMatrix(); puff.setMatrixAt(i, p.matrix); }
      puff.instanceMatrix.needsUpdate = true;
    });
  }

  // 機関車。列のいちばん先で前灯を照らす
  {
    const L = new Kit(), s = -33;
    L.box('iron', '#d09048', 7.4, 1.5, 2.3, [0, 0.1, 0]); L.box('iron', '#8a4030', 7.4, 0.4, 2.5, [0, -0.85, 0]);
    L.box('iron', '#e0a860', 2, 1.3, 2.6, [1.2, 1.4, 0]); L.box('iron', '#6a3a40', 2.3, 0.16, 2.8, [1.2, 2.14, 0]);
    for (const z of [-1.32, 1.32]) for (const x of [0.7, 1.7]) L.box('glow', '#ffd890', 0.6, 0.5, 0.04, [x, 1.5, z]);
    for (const x of [-2.4, -1.3]) L.cyl('iron', '#5a3a40', 0.24, 0.32, 0.6, [x, 1.1, 0]);
    L.cyl('glow', '#fff4d0', 0.3, 0.3, 0.1, [-3.75, 0.45, 0], [0, 0, Math.PI / 2], 16);
    for (const x of [-2.4, 2.4]) for (const z of [-1.05, 1.05]) for (const dx of [-0.5, 0.5]) L.cyl('iron', '#3a2830', 0.45, 0.45, 0.16, [x + dx, -1.35, z], [Math.PI / 2, 0, 0], 12);
    const o = L.group(); at(o, s, 0, Y); o.scale.setScalar(1.7); o.position.y += 0.6; group.add(o);
    // 前照灯の光の輪。遠くからでも先頭が分かる
    headlight.length = 0;
    for (const [size, op] of [[3.6, 1], [10, 0.8], [1.6, 1]]) {
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: '#fff0c0', opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
      headlight.push([lamp.material, op]); lamp.userData.fx = true; lamp.scale.setScalar(size / 1.7); lamp.position.set(-4, 0.5, 0); o.add(lamp);
    }
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 18, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe0a0', fog: false, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.userData.fx = true; beam.rotation.z = -Math.PI / 2; beam.position.set(-13.5, 0.45, 0); o.add(beam);
    const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshBasicMaterial({ color: '#d8b8d0', fog: false, transparent: true, opacity: 0.26, depthWrite: false }), 30), p = new THREE.Object3D();
    headlight.smoke = smoke.material; smoke.userData.fx = true; smoke.frustumCulled = false; group.add(smoke);
    anim.push((time) => { for (let i = 0; i < 30; i++) { const k = (time * 0.14 + i / 30) % 1; p.position.set(...along(s - 2 + k * 24, Math.sin(i * 2) * k * 2, Y + 3.2 + Math.sin(k * 2.2) * 4.5)); p.scale.setScalar(0.5 + k * 1.9); p.updateMatrix(); smoke.setMatrixAt(i, p.matrix); } smoke.instanceMatrix.needsUpdate = true; });
  }

  // 赤黒い鉄の山と、積み込みの塔
  {
    const r = rng(19);
    // 段ごとに赤・紫・錆。光の当たる側は頂点の色で明るくしておく
    const sunSide = V3(0.15, 0.55, 0.82).normalize();
    const mine = (x, z, rad, levels, step, seed) => {
      const q = rng(seed), n = 34, pos = [], col = [], uv = [];
      const shape = Array.from({ length: n }, (_, i) => 1 + 0.16 * Math.sin((i / n) * TAU * 3 + seed) + 0.08 * Math.sin((i / n) * TAU * 7 + seed * 2) + (q() - 0.5) * 0.08);
      const pt = (i, r, y) => { const a = (i / n) * TAU; return V3(x + Math.cos(a) * r * shape[i % n], y, z + Math.sin(a) * r * shape[i % n]); };
      const tri = (a, b, c, color) => {
        const nn = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), k = 0.6 + 0.85 * Math.max(0, nn.dot(sunSide));
        C.set(color).multiplyScalar(k);
        for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); col.push(C.r, C.g, C.b); uv.push((v.x + v.z) / 6, v.y / 3); }
      };
      const quad = (a, b, c, d, color) => { tri(a, b, c, color); tri(a, c, d, color); };
      const rAt = (l) => rad * (1 - (l / levels) * 0.72);
      for (let l = 0; l < levels; l++) {
        const y0 = G - 0.3 + l * step, y1 = y0 + step, r0 = rAt(l), r1 = r0 - 0.45, r2 = rAt(l + 1);
        for (let i = 0; i < n; i++) {
          const face = ['#c8402c', '#7c3c7c', '#d87430'][(l + (Math.sin(i * 0.7 + l * 2 + seed) > 0.6 ? 1 : 0)) % 3];
          quad(pt(i, r0, y0), pt(i, r1, y1), pt(i + 1, r1, y1), pt(i + 1, r0, y0), face);
          quad(pt(i, r1, y1), pt(i, r2, y1), pt(i + 1, r2, y1), pt(i + 1, r1, y1), l % 2 ? '#e89868' : '#d8786c');
          if (l === levels - 1) tri(pt(i, r2, y1), V3(x, y1 + 0.8, z), pt(i + 1, r2, y1), '#b84830');
        }
        // 段の上の小さなダンプと灯。山の大きさの物差し
        for (let j = 0; j < 2 && l < levels - 1; j++) {
          const i = Math.floor(q() * n), p = pt(i, (r1 + r2) / 2, y1), yaw = -(i / n) * TAU + Math.PI / 2;
          K.box('matte', '#f0b830', 0.62, 0.26, 0.34, [p.x, y1 + 0.24, p.z], [0, yaw, 0]); K.box('matte', '#2a1c28', 0.6, 0.12, 0.38, [p.x, y1 + 0.08, p.z], [0, yaw, 0]);
          K.box('glow', '#ffc860', 0.14, 0.14, 0.14, [p.x, y1 + 0.5, p.z]);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const o = new THREE.Mesh(g, M.sand()); o.castShadow = o.receiveShadow = true; group.add(o);
    };
    mine(-22, -13, 13, 6, 1.6, 3); mine(-7, -21, 9, 5, 1.4, 8); mine(-42, -10, 9, 4, 1.5, 5); mine(4, -20, 5, 3, 1.3, 6);
    // 出発の足場を支える岩
    for (let i = 0; i < 90; i++) { const x = -12.4 + r() * 5.2, z = -2.3 + r() * 4.6, y = G + r() * 6.2; K.rock('ore', ['#d8503c', '#9a5090', '#e88440'][i % 3], 0.6 + r() * 0.8, [x, y, z], [1, 1, 1], i + 3); }
    for (let i = 0; i < 110; i++) { const a = r() * TAU, d = 2.4 + r() * 4, x = -10 + Math.cos(a) * d * 1.3, z = -3.5 + Math.sin(a) * d * 0.6 - 2; K.rock('ore', ['#c84c38', '#8a4480', '#e07c3c', '#a85070'][i % 4], 0.2 + r() * 0.5, [x, G + 0.2, z], [1, 0.7, 1], i); }
    // 積み込みの塔と、落ちる鉱石
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box('iron', '#8a4a3a', 0.22, 10.5, 0.22, [-3 + dx * 0.9, G + 5.2, -5 + dz * 0.9]);
    K.box('iron', '#a4523a', 2.6, 1.5, 2.6, [-3, G + 10.6, -5]); K.box('iron', '#7a3628', 3, 0.2, 3, [-3, G + 11.45, -5]);
    K.box('iron', '#b86840', 0.9, 0.5, 3.6, [-3, G + 8.4, -3.2], [0.45, 0, 0]);
    K.box('glow', '#ffc060', 0.3, 0.3, 0.05, [-3, G + 10.7, -3.68]);
    const fall = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.2), M.matte(), 60), p = new THREE.Object3D(); fall.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fall.geometry.attributes.position.count * 3).fill(0.12), 3)); fall.frustumCulled = false; group.add(fall);
    anim.push((time) => { for (let i = 0; i < 60; i++) { const k = (time * 0.9 + i / 60) % 1; p.position.set(-3 + Math.sin(i * 7) * 0.28, G + 7.9 - k * k * 6, -1.9 + k * 0.6 + Math.cos(i * 5) * 0.2); p.rotation.set(time * 4 + i, i, 0); p.updateMatrix(); fall.setMatrixAt(i, p.matrix); } fall.instanceMatrix.needsUpdate = true; });
  }

  // 貨車ごとの積み荷と住人
  const oreBits = (s0, s1, kind, n, sizes, outer = true) => {
    const r = rng(Math.round(s0 * 3) + 9);
    for (let i = 0; i < n; i++) {
      const u = r(), side = r() < 0.5 ? -1 : 1, h = t.halfOf(kind, u), s = mix(s0, s1, u), e = side * (h + (outer ? r() * 0.12 : -r() * 0.2));
      K.rock('ore', ['#5a3c58', '#7a4458', '#3c2c44', '#9a5040', '#6a5070'][i % 5], sizes * (0.5 + r()), along(s, e, Y + t.lift(kind, u, side > 0 ? 1 : 0) + 0.02), [1, 0.75, 1], i + 5);
    }
  };
  oreBits(0, 6.5, 'ore', 44, 0.15); oreBits(7.8, 14.5, 'heap', 50, 0.17); oreBits(68.2, 82, 'night', 90, 0.17);
  // 縁の外へ張り出した荷台
  const ledge = (s0, s1, kind, width, col) => {
    const side = back(s0);
    for (let s = s0 + 0.5; s < s1; s += 0.98) {
      const u = (s - s0) / (s1 - s0), h = t.halfOf(kind, u) + 0.14;
      K.box('iron', col, 1.0, 0.1, width, along(s, side * (h + width / 2), Y - 0.45), [0, yawAt(s), 0]);
      K.box('iron', '#5a3430', 0.1, 0.1, width, along(s, side * (h + width / 2), Y - 0.75), [side * 0.4, yawAt(s), 0]);
    }
    return (s, d) => along(s, side * (t.halfOf(kind, (s - s0) / (s1 - s0)) + 0.14 + d), Y - 0.4);
  };
  {
    // ヤギと茶の旅人
    const spot = ledge(16.4, 22.8, 'goat', 1.5, '#c89060');
    const P0 = spot(19.6, 0.75);
    K.box('matte', '#b83848', 2.0, 0.04, 1.3, [P0[0], P0[1] + 0.02, P0[2]], [0, yawAt(19.6), 0]);
    K.box('matte', '#f0c050', 1.5, 0.045, 0.14, [P0[0], P0[1] + 0.025, P0[2]], [0, yawAt(19.6), 0]);
    person(K, spot(19.0, 0.8), '#2860a8', '#1c3460', -Math.PI / 2);
    person(K, spot(20.7, 0.9), '#f4f0e0', '#284878', -Math.PI / 2);
    const brazier = spot(19.85, 0.5);
    K.cyl('iron', '#8a6a60', 0.2, 0.14, 0.18, [brazier[0], brazier[1] + 0.09, brazier[2]]);
    K.cyl('glow', '#ff7020', 0.16, 0.16, 0.03, [brazier[0], brazier[1] + 0.19, brazier[2]]);
    K.ball('iron', '#e8d8c0', 0.16, [brazier[0], brazier[1] + 0.34, brazier[2]], [1, 0.85, 1]);
    K.cyl('iron', '#e8d8c0', 0.02, 0.035, 0.24, [brazier[0] + 0.2, brazier[1] + 0.37, brazier[2]], [0, 0, -0.9]);
    for (const d of [-0.34, 0.34]) K.cyl('glow', '#a8d890', 0.05, 0.04, 0.12, [brazier[0] + d, brazier[1] + 0.09, brazier[2] + 0.2]);
    const steam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: '#fff4e8', transparent: true, opacity: 0.45, depthWrite: false }), 16), p = new THREE.Object3D();
    steam.userData.fx = true; steam.frustumCulled = false; group.add(steam);
    anim.push((time) => { for (let i = 0; i < 16; i++) { const k = (time * 0.5 + i / 16) % 1; p.position.set(brazier[0] + 0.28 + Math.sin(k * 7 + i) * 0.12 + k * 0.6, brazier[1] + 0.45 + k * 1.2, brazier[2]); p.scale.setScalar(0.4 + k * 1.3 * (1 - k)); p.updateMatrix(); steam.setMatrixAt(i, p.matrix); } steam.instanceMatrix.needsUpdate = true; });
    // 小ネタ: 子ヤギが湯気をのぞく
    for (const [s, d, c, yaw, k] of [[17.3, 0.6, '#f4ece0', 0.3, 1], [21.9, 0.8, '#4a3430', 2.6, 0.95], [20.2, 1.15, '#c88a50', 2.2, 0.65]]) { const g = goat(c); g.position.set(...spot(s, d)); g.rotation.y = yawAt(s) + yaw; g.scale.setScalar(k); group.add(g); anim.push((time) => { g.rotation.z = Math.sin(time * 2 + s) * 0.04; }); }
  }
  {
    // 舟を運ぶ車。反った舳先と、目を描いた腹
    const s0 = 24.2, s1 = 31;
    for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
      const u = (i + 0.5) / 12, s = mix(s0, s1, u), h = t.halfOf('boat', u) + 0.24;
      ['#f4ecd8', '#2870b0', '#f0b830', '#c83c30'].forEach((c, j) => K.box('matte', c, 0.62, 0.19, 0.1, along(s, side * (h - j * 0.04), Y - 0.14 - j * 0.2), [0, yawAt(s) - side * Math.cos(u * Math.PI) * 0.17, 0]));
    }
    for (const [s, dir] of [[s0, -1], [s1, 1]]) for (const side of [-1, 1]) {
      const a = along(s, side * 1.35, Y - 0.2), b = along(s + dir * 0.55, side * 0.9, Y + 0.15), c = along(s + dir * 0.9, side * 0.55, Y + 0.85);
      K.tube('matte', '#2870b0', [a, b, c], 0.13, 10, 6); K.ball('matte', '#f0b830', 0.15, c);
    }
    for (const side of [-1, 1]) { const q = along(29.7, side * (t.halfOf('boat', 0.8) + 0.31), Y - 0.35); K.ball('matte', '#fffaf0', 0.24, q, [1.3, 0.75, 1.3]); const q2 = along(29.7, side * (t.halfOf('boat', 0.8) + 0.53), Y - 0.35); K.ball('matte', '#201830', 0.1, q2); }
    const sail = back(s0) * (t.halfOf('boat', 0.5) + 0.6);
    K.cyl('matte', '#8a5a38', 0.05, 0.07, 3.2, along(27.6, sail, Y + 1.1));
    K.add('matte', new THREE.ConeGeometry(0.8, 2.4, 3, 1), '#f0e4cc', along(27.6, sail, Y + 1.5), [0, yawAt(27.6) + 0.5, 0], [1, 1, 0.12]);
    for (const [s, d] of [[25.8, 0.5], [26.5, 0.7]]) { const q = along(s, back(s) * (t.halfOf('boat', (s - s0) / 6.8) + d), Y - 0.1); K.box('matte', '#3a8a88', 0.5, 0.4, 0.5, q, [0, s, 0]); }
  }
  {
    // 跳ぶ車。連結器の鉄の板と、鳴らす鐘
    const p = along(t.JOLT, 0, Y);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 36), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffb040'), emissiveIntensity: 2 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(p[0], Y + 0.03, p[2]); group.add(ring);
    const inner = ring.clone(); inner.material = ring.material; group.add(inner);
    const bellS = 37.4, b = along(bellS, back(bellS) * 2.0, Y);
    K.box('iron', '#8a4a3a', 0.14, 2.2, 0.14, [b[0], Y + 0.5, b[2]]); K.box('iron', '#8a4a3a', 0.5, 0.12, 0.12, [b[0] + 0.2, Y + 1.6, b[2]]);
    const bellM = new Kit(); bellM.cyl('iron', '#ffd070', 0.12, 0.3, 0.4, [0, -0.25, 0], null, 14); bellM.ball('iron', '#ffd070', 0.07, [0, -0.5, 0]);
    const bg = bellM.group(); bg.position.set(b[0] + 0.4, Y + 1.56, b[2]); group.add(bg);
    anim.push((time, w) => {
      const k = (w.t / t.BANG) % 1, since = k * t.BANG;
      bg.rotation.z = Math.sin(since * 16) * Math.exp(-since * 2.5) * 0.7;
      // 次の衝撃が近づくと輪が縮む
      inner.scale.setScalar(1.7 - 0.9 * k); ring.material.emissiveIntensity = 1 + 3 * ease(0.6, 1, k) + 4 * ease(0.2, 0, since);
    });
    // 着地の側の敷物
    const q = along(t.LAND, 0, Y + 0.015);
    for (const [w2, c] of [[2.4, '#b83848'], [1.8, '#f0c050'], [1.2, '#2860a8'], [0.5, '#f4ecd8']]) K.box('matte', c, w2, 0.012 + (2.4 - w2) * 0.004, w2 * 1.2, q, [0, yawAt(t.LAND), 0]);
    // 積んだ樽と木箱
    for (const [s, d, k] of [[33.2, 0.55, 0], [34, 0.6, 1], [35.5, 0.5, 0], [44, 0.6, 1], [47, 0.55, 0], [48.3, 0.65, 1]]) {
      const half = s < 40 ? 1.6 : 2.4, c = along(s, back(s) * (half + d), Y - 0.1);
      if (k) K.box('matte', '#c89860', 0.75, 0.75, 0.75, c, [0, s, 0]); else K.cyl('iron', '#3a7a78', 0.33, 0.33, 0.85, c, null, 12);
    }
  }
  {
    // 砂嵐の車。灯の柱と、はためく布
    for (const s of [43.4, 46.8, 51.6, 54.6, 57.6]) {
      const half = s < 50.5 ? 2.4 : 1.6;
      for (const side of [-1, 1]) {
        const a = along(s, side * (half + 0.22), Y + 0.45);
        K.box('iron', '#6a4a40', 0.08, 1.3, 0.08, a); K.ball('glow', '#ffc860', 0.14, [a[0], a[1] + 0.75, a[2]]); K.cone('iron', '#6a4a40', 0.2, 0.14, [a[0], a[1] + 0.94, a[2]]);
      }
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.45, 8, 1), phys({ color: ['#2860a8', '#b83848', '#f0c050'][Math.round(s) % 3], side: THREE.DoubleSide, roughness: 0.8 }));
      at(flag, s - 0.5, back(s) * (half + 0.22), Y + 1.55); flag.userData.fx = true; group.add(flag);
      const A = flag.geometry.attributes.position, x0 = A.array.slice();
      anim.push((time) => { for (let i = 0; i < A.count; i++) A.setZ(i, Math.sin(time * 9 + x0[i * 3] * 6 + s) * 0.14 * (0.5 - x0[i * 3])); A.needsUpdate = true; });
    }
  }
  {
    // 大きな滑車を支える枠と、一枚岩
    for (const s of [60.4, 66]) for (const side of [-1, 1]) K.box('iron', '#8a4a3a', 0.18, 1.5, 0.18, along(s, side * 2.35, Y - 0.3));
    for (const s of [60.4, 66]) K.cyl('iron', '#d8875c', 0.1, 0.1, 4.7, along(s, 0, Y - 1.05), [Math.PI / 2, yawAt(s), 0]);
    // 一枚岩は地平に丸ごと見える
    const g = new THREE.SphereGeometry(10, 40, 16, 0, TAU, 0, Math.PI / 2), A = g.attributes.position, col = new Float32Array(A.count * 3);
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i), y = A.getY(i), z = A.getZ(i), a = Math.atan2(z, x), k = 1 + 0.08 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 13);
      A.setXYZ(i, x * k * 1.15, Math.pow(Math.max(0, y / 10), 0.3) * (8.6 + 1.1 * Math.sin(a * 2 + 0.6) + 0.4 * Math.sin(a * 7)), z * k * 0.8);
      C.set(['#8c4858', '#6c3858', '#a85850', '#7c3c50'][((Math.floor((y + Math.sin(a * 5) * 0.5) / 1.6) % 4) + 4) % 4]); if (Math.sin(a * 19) > 0.8) C.multiplyScalar(0.72); C.toArray(col, i * 3);
    }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const rock = new THREE.Mesh(g, M.sand()); rock.position.set(19.5, G - 0.3, -29); rock.receiveShadow = true; group.add(rock);
  }
  {
    // 夜の鉱石の山の上の小さな天幕
    const c = along(78.6, 3.1, Y - 0.2);
    K.cone('matte', '#2860a8', 0.9, 1.3, [c[0], c[1] + 0.65, c[2]], [0, 0.6, 0], 4);
    K.box('glow', '#ffb050', 0.34, 0.5, 0.05, [c[0] + 0.45, c[1] + 0.25, c[2] + 0.45], [0, Math.PI / 4, 0]);
    K.box('iron', '#c89060', 2.2, 0.1, 2, [c[0], c[1] - 0.05, c[2]], [0, yawAt(78.6), 0]);
    person(K, along(77.2, 2.7, Y - 0.2), '#f4f0e0', '#1c3460', 0);
    // 朝の車の織物
    for (const [s0, c] of [[84.6, '#2860a8'], [87, '#b83848'], [89.2, '#e8a840']]) for (const [w2, c2, i] of [[1.3, c, 0], [0.95, '#f4ecd8', 1], [0.55, c, 2]]) K.box('matte', c2, w2, 0.012 + i * 0.004, w2 * 1.5, along(s0, 0, Y + 0.008), [0, yawAt(s0), 0]);
    // 朝の車。積まれた塩の板と、寝起きのヤギ
    for (let i = 0; i < 9; i++) K.box('matte', i % 2 ? '#fbeee8' : '#eeded8', 0.8, 0.16, 0.5, along(84.4 + (i % 3) * 0.9, 2.05, Y - 0.3 + Math.floor(i / 3) * 0.17), [0, yawAt(85) + i * 0.04, 0]);
    const g = goat('#f4ece0'); g.position.set(...along(88.6, 2.0, Y - 0.25)); g.rotation.y = 2.4; group.add(g);
    K.box('iron', '#c89060', 6, 0.1, 0.9, along(86.6, 2.1, Y - 0.45), [0, yawAt(86.6), 0]);
  }

  // 反対へ行くラクダの列
  {
    const list = [0, 1, 2, 3, 4].map((i) => { const c = camel(); c.scale.setScalar(i === 4 ? 0.65 : 1); group.add(c); return c; });
    anim.push((time) => list.forEach((c, i) => { const s = ((time * 3.2 + 40 - i * 2.6) % 150) - 30; at(c, s, -7.2, 0); c.position.y = ground(c.position.x, c.position.z) + Math.abs(Math.sin(time * 4 + i)) * 0.08; }));
  }
  // 小ネタ: 砂丘から耳だけ出すフェネック
  for (const [s, e] of [[9, -5.5], [34, -6], [70, 5.5]]) {
    const F = new Kit(), c = '#f4c890';
    F.ball('matte', c, 0.22, [0, 0.2, 0]); for (const q of [-1, 1]) { F.cone('matte', c, 0.12, 0.44, [0, 0.55, q * 0.15], [q * 0.35, 0, 0], 4); F.ball('matte', '#201410', 0.035, [0.2, 0.25, q * 0.08]); }
    F.ball('matte', '#201410', 0.04, [0.23, 0.15, 0]);
    const o = F.group(); at(o, s, e, 0); o.rotation.y = -0.4; const base = ground(o.position.x, o.position.z); group.add(o);
    anim.push((time, w) => { const near = Math.hypot(w.ball.x - o.position.x, w.ball.z - o.position.z) < 6.5; o.position.y += ((near ? base - 0.7 : base - 0.02 + Math.sin(time * 1.3 + s) * 0.05) - o.position.y) * 0.12; });
  }

  // 朝の海と港
  {
    const g = new THREE.PlaneGeometry(240, 136, 60, 68); g.rotateX(-Math.PI / 2);
    const A = g.attributes.position, col = new Float32Array(A.count * 3);
    for (let i = 0; i < A.count; i++) { const x = A.getX(i) + 70, z = A.getZ(i) + 128; A.setXYZ(i, x, G - 0.15, z); C.set('#2a90a8').lerp(new THREE.Color('#1c4c80'), ease(78, 112, z)).lerp(new THREE.Color('#8ad8c8'), 1 - ease(0, 7, z - shore(x))).toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const sea = new THREE.Mesh(g, phys({ vertexColors: true, roughness: 0.18, metalness: 0.2, clearcoat: 1 })); sea.receiveShadow = true; group.add(sea);
    const foam = [];
    for (let i = 0; i < 120; i++) { const x = 30 + R() * 80; foam.push([x, shore(x) + 1.5 + R() * R() * 22, 0.5 + R() * 1.6]); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 0.09), new THREE.MeshBasicMaterial({ color: '#fff0e4' }), foam.length), p = new THREE.Object3D(); im.frustumCulled = false; group.add(im);
    anim.push((time) => { foam.forEach(([x, z, k], i) => { p.position.set(x, G - 0.1, z + Math.sin(time * 1.1 + i) * 0.5); p.scale.set(k * (0.6 + 0.4 * Math.sin(time * 2 + i * 3)), 1, 1); p.updateMatrix(); im.setMatrixAt(i, p.matrix); }); im.instanceMatrix.needsUpdate = true; });
    // 波打ち際。濡れた砂の帯と、寄せて返す泡の筋
    const edge = (x) => { let z = shore(x) - 4; while (z < shore(x) + 4 && ground(x, z) > G - 0.15) z += 0.1; return z; };
    const xs = Array.from({ length: 181 }, (_, i) => 28 + i * 0.45), zs = xs.map(edge);
    const ribbon = (from, to, mat, wob) => {
      const pos = [];
      const v = (i, d) => { const x = xs[i], z = zs[i] + d + Math.sin(x * 1.9) * wob; return [x, Math.max(ground(x, z), G - 0.15) + 0.05, z]; };
      for (let i = 0; i < xs.length - 1; i++) pos.push(...v(i, from), ...v(i, to), ...v(i + 1, to), ...v(i, from), ...v(i + 1, to), ...v(i + 1, from));
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals();
      const m = new THREE.Mesh(q, mat); group.add(m); return m;
    };
    ribbon(-2.2, 0.1, phys({ color: '#8a5a48', roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.6, depthWrite: false }), 0.2);
    const white = (o) => new THREE.MeshBasicMaterial({ color: '#fffaf2', transparent: true, opacity: o, depthWrite: false });
    [[-0.25, 0.45, 0.95, 0], [0.9, 1.25, 0.6, 2], [2.1, 2.3, 0.35, 4]].forEach(([a, b, o, ph]) => { const m = ribbon(a, b, white(o), 0.25); anim.push((time) => { m.position.z = Math.sin(time * 1.2 + ph) * 0.35; }); });
    // 桟橋に干された漁の網と、色の舟
    for (let i = 0; i < 12; i++) K.box('matte', ['#e8a840', '#2a90a8', '#c83c30'][i % 3], 0.3, 0.3, 0.3, [54.4 - (i % 2) * 0.35, 1.25, 66.5 + i * 0.42], [0, i, 0]);
    for (const [bx, bz, c] of [[52, 70, '#c83c30'], [63.8, 74, '#f0b830'], [63.4, 68.6, '#2870b0'], [50.5, 78, '#2a8a68']]) {
      K.ball('matte', c, 0.7, [bx, G + 0.05, bz], [2.1, 0.45, 0.75]); K.ball('matte', '#f4ecd8', 0.55, [bx, G + 0.25, bz], [2.1, 0.25, 0.7]); K.cyl('matte', '#8a5a38', 0.04, 0.05, 1.6, [bx, G + 0.9, bz]); K.cone('matte', '#fff4e0', 0.4, 1, [bx + 0.12, G + 1.2, bz], [0, 0.4, -0.1], 3);
    }
    // 桟橋の脚と欄干の灯
    for (let z = 66; z <= 79; z += 2.2) for (const x of [55.6, 60.4]) { K.cyl('iron', '#6a4438', 0.16, 0.2, 2.2, [x, 0.2, z]); K.box('iron', '#8a5a40', 0.12, 0.5, 0.12, [x, 1.5, z]); }
    for (const z of [68, 72.4]) for (const x of [55.7, 60.3]) K.ball('glow', '#ffd080', 0.13, [x, 1.86, z]);
    for (const [x, z] of [[55.4, 75], [60.6, 75], [55.4, 78.6], [60.6, 78.6]]) K.cyl('iron', '#3a2830', 0.2, 0.26, 0.5, [x, 1.45, z]);
  }

  // かもめ
  {
    const birds = [0, 1, 2, 3, 4, 5].map((i) => { const B = new Kit(); B.ball('matte', '#fffaf4', 0.1, [0, 0, 0], [1.6, 0.8, 0.8]); const g = B.group(false), wings = [-1, 1].map((q) => { const W = new Kit(); W.box('matte', '#fffaf4', 0.14, 0.02, 0.5, [0, 0, q * 0.27]); const w = W.group(false); g.add(w); return w; }); g.userData.wings = wings; group.add(g); return g; });
    anim.push((time) => birds.forEach((b, i) => { const a = time * 0.5 + i * 1.2; b.position.set(54 + Math.cos(a) * (4 + i), 5 + Math.sin(time + i) * 0.6, 76 + Math.sin(a) * 4); b.rotation.y = -a - Math.PI / 2; b.userData.wings.forEach((w, j) => { w.rotation.x = (j ? -1 : 1) * Math.sin(time * 7 + i) * 0.5; }); }));
  }

  group.add(K.group());
}

// ───── 空の色と、場面の移り変わり
const dot = () => {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
};
const SKY = [
  // 夕方の出発
  { sun: '#ffb868', si: 3.4, dir: [-22, 17, 14], fill: '#7890e8', under: '#c87868', fi: 1.7, haze: '#f0a078', near: 20, far: 78, env: 0.55, bloom: 0.3, dust: '#ffc890', land: '#ffffff' },
  // 砂嵐
  { sun: '#ffc080', si: 1.1, dir: [-12, 30, 10], fill: '#e0b890', under: '#8a5a40', fi: 1.9, haze: '#b87c4c', near: 20, far: 33, env: 0.45, bloom: 0.55, dust: '#ffe0b0', land: '#cce8ff' },
  // 星の夜
  { sun: '#b8ccff', si: 2.1, dir: [-24, 16, 18], fill: '#88a0ff', under: '#784070', fi: 1.9, haze: '#202060', near: 22, far: 70, env: 0.36, bloom: 0.6, dust: '#a8c8ff', land: '#5864b8' },
  // 紫の夜明け前。日は地平すれすれ
  { sun: '#ff5c90', si: 3, dir: [24, 5, -12], fill: '#7868e8', under: '#784890', fi: 1.9, haze: '#8c68b8', near: 20, far: 66, env: 0.4, bloom: 0.55, dust: '#ffb0d8', land: '#b0a0f0' },
  // 金色の日の出
  { sun: '#ffd060', si: 3.8, dir: [20, 14, 14], fill: '#a8d0ff', under: '#e8a868', fi: 1.5, haze: '#ffd8a0', near: 24, far: 84, env: 0.7, bloom: 0.34, dust: '#fff0c0', land: '#fff0c8' },
  // 海の朝
  { sun: '#fff0d0', si: 3.2, dir: [18, 30, 6], fill: '#90c8ff', under: '#d0b898', fi: 1.6, haze: '#bce0f4', near: 26, far: 100, env: 0.75, bloom: 0.22, dust: '#fff8e8', land: '#fff4e4' },
];
const sOf = (b) => Math.atan2(b.x, train().R - b.z) * train().R;
const phaseOf = (w) => {
  const b = w.ball, s = sOf(b);
  if (b.z > 63) return 5;
  if (b.z > 56 || s > 86.5) return 4;
  if (s > 82) return 3;
  if (s > 61) return 2;
  return s > 45 ? 1 : 0;
};

export default {
  ground: G,
  dust: [0.2, 0.3, '#ffc890'],
  floor: { main: ['#b06848', '#9a5a44'], mine: ['#a84838', '#8a3830'], chute: ['#c89888', '#b08478'], pier: ['#d8b898', '#c4a080'], ore: ['#8a5a6c', '#7a4c60'], heap: ['#8c5460', '#7c4654'], night: ['#745478', '#664668'] },
  rail: { color: '#c8704a', roughness: 0.45, metalness: 0.55 },
  trim: null,
  thick: 0.06,
  skirt: 0.8,
  mat(k) {
    const map = tx({ mine: 'ore', ore: 'ore', heap: 'ore', night: 'ore', goat: 'plank', boat: 'plank', pier: 'plank', dawn: 'plank', storm: 'plate', rock: 'plate', chute: 'plate', plate: 'plate', jolt: 'plate', land: 'plank' }[k] || 'plate');
    const ore = ['mine', 'ore', 'heap', 'night'].includes(k);
    return once('floor-' + k, () => phys({ map, bumpMap: map, bumpScale: ore ? 3 : 1.6, vertexColors: true, roughness: ore ? 0.45 : 0.62, metalness: ore ? 0.2 : k === 'plate' || k === 'chute' ? 0.12 : 0, side: THREE.DoubleSide }));
  },
  side() { return M.iron(); },
  paint(s, u, v, p) {
    const k = s.skin, e = Math.abs(v * 2 - 1), n = noise(p[0] * 2.3, p[2] * 2.3), pick = {
      ore: ['#94607a', '#a8604c'], heap: ['#8c5468', '#b06848'], goat: ['#d8a474', '#b88058'], boat: ['#d89058', '#b86c44'],
      chute: ['#e8a060', '#c87c48'], jolt: ['#a88098', '#8c6888'], land: ['#d09868', '#b07c54'], storm: ['#c09470', '#a47c60'], rock: ['#a88088', '#8c6874'],
      night: ['#806090', '#946078'], dawn: ['#e0a088', '#c88878'], plate: ['#b89088', '#9a7470'],
    }[k] || ['#b06848', '#9a5a44'];
    C.set(pick[n > 0.15 ? 1 : 0]);
    // 端の帯と、長さの向きの筋
    if (e > 0.8) C.multiplyScalar(0.7);
    else if (e > 0.68 && k !== 'night' && k !== 'ore' && k !== 'heap') C.lerp(new THREE.Color('#ffd098'), 0.45);
    if (u < 0.05 || u > 0.95) C.set('#f0b050');
    C.multiplyScalar(0.92 + 0.14 * noise(p[0] * 0.8, p[2] * 0.8) + (p[1] - train().Y) * 0.25);
    return '#' + C.getHexString();
  },
  mover(m, kit) {
    const K = new Kit();
    if (m.type === 'lift') {
      // 横へ開く連結の踏み板。下に受けの梁がある
      K.box('iron', '#d89058', m.hw * 2, 0.22, m.hd * 2, [0, -0.11, 0]);
      for (const s of [-1, 1]) { K.box('iron', '#ffd070', m.hw * 2, 0.03, 0.14, [0, 0.004, s * (m.hd - 0.1)]); for (const x of [-0.6, 0, 0.6]) K.ball('iron', '#fff0c8', 0.06, [x, 0.01, s * (m.hd - 0.1)]); K.cyl('iron', '#7a4a40', 0.07, 0.07, 0.3, [s * 0.7, -0.35, 0]); }
      const o = K.group(), mid = [(m.a[0] + m.b[0]) / 2, (m.a[2] + m.b[2]) / 2], s = sOf({ x: m.a[0], z: m.a[2] }), B = new Kit();
      o.rotation.y = yawAt(s);
      for (const d of [-0.7, 0.7]) { B.box('iron', '#8a4a3a', 0.16, 0.14, 4.9, along(s + d, -1.35, m.a[1] - 0.55), [0, yawAt(s + d), 0]); B.box('glow', '#ffb040', 0.2, 0.2, 0.05, along(s + d, -3.82, m.a[1] - 0.5), [0, yawAt(s + d), 0]); }
      B.box('iron', '#3a2830', 1.6, 0.12, 0.18, along(s, 0, m.a[1] - 1.05), [0, yawAt(s), 0]);
      kit.base.add(B.group());
      void mid;
      kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
      o.position.set(m.px, m.py, m.pz);
      return o;
    }
    if (m.type === 'slider') {
      const o = new THREE.Group(), g = goat(m.ph ? '#4a3430' : '#f4ece0'); g.scale.setScalar(1.05); o.add(g);
      let last = m.pz, lx = m.px, yaw = 0;
      kit.anim.push((t) => { const dx = m.px - lx, dz = m.pz - last; if (Math.hypot(dx, dz) > 0.005) yaw = Math.atan2(-dz, dx); lx = m.px; last = m.pz; o.position.set(m.px, m.py, m.pz); g.rotation.y = yaw; g.rotation.z = Math.sin(t * 9) * 0.07; });
      return o;
    }
    if (m.type === 'bump') {
      K.ball('matte', '#d8b078', m.r, [0, m.tall * 0.42, 0], [1, 0.95, 1]); K.cyl('matte', '#d8b078', 0.1, 0.2, 0.2, [0, m.tall * 0.86, 0]); K.torus('matte', '#2860a8', 0.12, 0.035, [0, m.tall * 0.84, 0], [Math.PI / 2, 0, 0]); K.torus('matte', '#b83848', m.r * 0.98, 0.03, [0, m.tall * 0.42, 0], [Math.PI / 2, 0, 0], 22);
      const o = K.group();
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
      return o;
    }
    if (m.type === 'disc') {
      const o = new THREE.Group();
      K.cyl('iron', '#8c5448', m.r, m.r, 0.24, [0, -0.125, 0], null, 40);
      K.torus('iron', '#ffd070', m.r - 0.08, 0.07, [0, -0.04, 0], [Math.PI / 2, 0, 0], 48);
      K.torus('iron', '#d8875c', m.r * 0.5, 0.04, [0, -0.02, 0], [Math.PI / 2, 0, 0], 32);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; K.box('iron', i % 2 ? '#3a7a78' : '#e8b060', m.r * 0.78, 0.02, 0.26, [Math.cos(a) * m.r * 0.5, -0.004, -Math.sin(a) * m.r * 0.5], [0, a, 0]); }
      K.cyl('iron', '#ffd070', 0.32, 0.32, 0.05, [0, -0.01, 0], null, 16);
      o.add(K.group()); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; });
      return o;
    }
    return null;
  },
  goal(g) {
    // 積み出しの桟橋の灯の門と、沖の船
    const K = new Kit(), x = g.x + g.w / 2, z = g.z + g.d / 2, y = g.h;
    K.torus('glow', '#ffd070', 1.25, 0.05, [x, y + 0.04, z], [Math.PI / 2, 0, 0], 48);
    for (const s of [-1.9, 1.9]) { K.box('iron', '#a4523a', 0.18, 2.6, 0.18, [x + s, y + 1.3, z + 1.2]); K.ball('glow', '#ffd880', 0.2, [x + s, y + 2.75, z + 1.2]); }
    for (let i = 1; i < 12; i++) K.ball('glow', ['#ff8a60', '#ffd880', '#80d8ff'][i % 3], 0.07, [x - 1.9 + i * 3.8 / 12, y + 2.55 - Math.sin((i / 12) * Math.PI) * 0.45, z + 1.2]);
    const o = K.group(), S = new Kit();
    S.box('iron', '#8a3430', 12, 1.6, 3.4, [0, 0.5, 0]); S.cone('iron', '#8a3430', 1.7, 3, [7.4, 0.5, 0], [0, 0, -Math.PI / 2], 4); S.box('matte', '#f4ece0', 12, 0.3, 3.5, [0, 1.42, 0]);
    S.box('matte', '#f4ece0', 2.6, 2, 2.8, [-4, 2.5, 0]); S.cyl('iron', '#d8875c', 0.45, 0.5, 1.4, [-4.4, 4.1, 0]);
    for (let i = 0; i < 4; i++) S.box('ore', '#6a4860', 1.7, 0.7, 2.6, [-1.6 + i * 2.1, 1.9, 0]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) S.box('glow', '#ffd880', 0.3, 0.3, 0.05, [-4.9 + i * 0.6, 2.8, s * 1.42]);
    S.cyl('iron', '#e8d8c8', 0.06, 0.08, 3.4, [4.8, 3.2, 0]); S.ball('glow', '#fff0c0', 0.3, [4.8, 5, 0]);
    const ship = S.group(); ship.position.set(x - 9.5, G, z - 3.5); ship.rotation.y = 0.2; ship.scale.setScalar(0.62); o.add(ship);
    return o;
  },
  check(c, i, { anim }) {
    const K = new Kit(), x = c.x + c.w - 0.2, z = c.z + 0.2;
    K.box('iron', '#8a5a40', 0.09, 1.1, 0.09, [x, c.h + 0.55, z]);
    const o = K.group(), m = new THREE.MeshStandardMaterial({ color: '#2a1810', emissive: lin('#ffb848'), emissiveIntensity: 0.15 }), lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), m);
    lamp.position.set(x, c.h + 1.3, z); o.add(lamp);
    anim.push((t, w) => { const on = w.checkIndex >= i; m.emissiveIntensity = on ? 3 : 0.25 + 0.15 * Math.sin(t * 3); lamp.rotation.y = on ? t * 1.5 : 0; });
    return o;
  },
  sky(g, W, H, r, glow, disc) {
    disc(W * 0.24, H * 0.2, 66, 'rgba(255,236,190,.95)'); glow(W * 0.24, H * 0.2, 420, '255,200,130', 0.7);
    for (let i = 0; i < 26; i++) glow(r() * W, H * (0.2 + r() * 0.4), 130 + r() * 220, '255,170,140', 0.2, 0.14);
  },
  build(kit) {
    build(kit);
    const { group } = kit;
    // 星。夜だけ見える
    const N = 260, A = new Float32Array(N * 3), r = rng(55);
    for (let i = 0; i < N; i++) { const u = (r() - 0.5) * 60, w = r() * 45; A.set([u * 0.7 - w * 0.7 - 6, 3 + r() * 16, -u * 0.7 - w * 0.7 - 6], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(A, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff4d8', size: 5, map: dot(), alphaTest: 0.05, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    stars.userData.fx = true; stars.frustumCulled = false; group.add(stars); this.stars = stars;
    const shoot = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: '#fff8e8', transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }), 6);
    shoot.userData.fx = true; shoot.frustumCulled = false; group.add(shoot); this.shoot = shoot;
    // 砂嵐の粒
    const grit = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: '#ffd0a0', transparent: true, opacity: 0, depthWrite: false }), 700);
    grit.userData.fx = true; grit.frustumCulled = false; group.add(grit); this.grit = grit;
    this.seeds = Array.from({ length: 700 }, () => [r(), r(), r()]);
    const cloud = canvasTex(256, (g, s) => {
      const q = rng(91);
      g.clearRect(0, 0, s, s);
      for (let i = 0; i < 90; i++) {
        const a = q() * TAU, d = q() * s * 0.3, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, rad = s * (0.07 + q() * 0.12), tone = ['255,226,184', '214,150,96', '168,108,72'][i % 3];
        const f = g.createRadialGradient(x, y, 0, x, y, rad); f.addColorStop(0, `rgba(${tone},.42)`); f.addColorStop(1, `rgba(${tone},0)`);
        g.fillStyle = f; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    });
    this.wall = Array.from({ length: 46 }, (_, i) => {
      const inner = i % 3 === 0, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }));
      m.userData.fx = true; m.renderOrder = 8; group.add(m);
      return { m, a: (i / 46) * TAU * 3 + r() * 0.4, rx: (inner ? 9 : 12.5) + r() * 2, ry: (inner ? 5.6 : 7.6) + r() * 1.2, size: (inner ? 6 : 9) + r() * 3, turn: (inner ? 0.5 : -0.28) * (0.8 + r() * 0.4), op: inner ? 0.6 : 0.95 };
    });
    // 灯の輪。壁の中ではこれだけが道しるべ
    const ringTex = canvasTex(128, (g, s) => {
      g.clearRect(0, 0, s, s);
      const f = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      f.addColorStop(0, 'rgba(255,240,200,1)'); f.addColorStop(0.18, 'rgba(255,190,90,.5)'); f.addColorStop(0.55, 'rgba(255,170,70,.08)'); f.addColorStop(0.72, 'rgba(255,200,110,.75)'); f.addColorStop(0.9, 'rgba(255,170,70,0)');
      g.fillStyle = f; g.fillRect(0, 0, s, s);
    });
    this.halo = [];
    for (const s of [43.4, 46.8, 51.6, 54.6, 57.6]) for (const side of [-1, 1]) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
      m.userData.fx = true; m.renderOrder = 9; m.scale.setScalar(1.4); m.position.set(...along(s, side * ((s < 50.5 ? 2.4 : 1.6) + 0.22), train().Y + 1.2)); group.add(m); this.halo.push(m.material);
    }
    this.o = new THREE.Object3D(); this.reveal = 0; this.camBase = null; this.light = null; this.storm = 0; this.night = 0;
  },
  mood(t, w, e) {
    const to = phaseOf(w), dt = e.dt || 0.016, b = w.ball;
    const st = this.light ||= { sun: new THREE.Color(), haze: new THREE.Color(), dust: new THREE.Color(), fill: new THREE.Color(), under: new THREE.Color(), land: new THREE.Color(), fi: 0, dir: [0, 0, 0], si: 0, near: 0, far: 0, env: 0, bloom: 0, t: -9 };
    // 砂嵐を抜けた瞬間は色を一気に変える
    if (st.to === 1 && to === 2) st.quick = w.t + 0.7;
    st.to = to;
    const A = SKY[to], k = st.t < 0 || w.t < 0.2 ? 1 : 1 - Math.exp(-dt * (w.t < st.quick ? 7 : 1.5)); st.t = w.t;
    for (const c of ['sun', 'haze', 'dust', 'fill', 'under', 'land']) st[c].lerp(C.set(A[c]), k);
    for (const c of ['si', 'fi', 'near', 'far', 'env', 'bloom']) st[c] = mix(st[c], A[c], k);
    st.dir = st.dir.map((v, i) => mix(v, A.dir[i], k));
    this.storm = mix(this.storm, to === 1 ? 1 : 0, Math.min(1, dt * (to === 1 ? 1.4 : 7)));
    this.night = mix(this.night, to === 2 ? 1 : 0, Math.min(1, dt * 1.2));

    // 鉱石の山の上では、引いて列車の全部を見せる
    const s = sOf(b), want = w.ball.dead ? 0 : ease(68.5, 72, s) * ease(79.5, 76, s) * (b.z < 56 ? 1 : 0);
    this.reveal += (want - this.reveal) * Math.min(1, dt * 1.7);
    const R = this.reveal < 0.002 ? 0 : this.reveal, cam = e.camera;
    if (cam) {
      if (R) {
        this.camBase ||= cam.position.clone();
        const fov = this.fov ||= cam.fov, D = this.camBase.length();
        const side = this.camBase.clone().set(1, 0.42, 1).setLength(D * 1.35);
        cam.position.copy(this.camBase).lerp(side, R);
        cam.lookAt(-7 * R, 1.5 * R, -7 * R);
        cam.fov = fov * (1 + 0.22 * R); cam.far = 320; cam.updateProjectionMatrix();
      } else if (this.camBase) {
        cam.position.copy(this.camBase); cam.lookAt(0, 0, 0); cam.fov = this.fov; cam.updateProjectionMatrix(); this.camBase = null;
      }
    }
    e.sun.color.copy(st.sun); e.sun.intensity = st.si; e.sun.position.set(...st.dir);
    if (e.fill) { e.fill.color.copy(st.fill); e.fill.groundColor.copy(st.under); e.fill.intensity = st.fi; }
    if (e.haze) { e.haze.color?.copy(st.haze); e.haze.near = st.near + 24 * R; e.haze.far = st.far + 130 * R; }
    if (e.scene.background?.isColor) e.scene.background.copy(st.haze);
    e.scene.environmentIntensity = st.env; if (e.bloom) e.bloom.strength = st.bloom;
    e.dust?.material.color.copy(st.dust);

    M.ground().color.copy(st.land);

    // 砂の壁。玉のまわりを画面の上で輪に囲み、迫ってくる
    const S = this.storm;
    for (const q of this.wall) {
      q.m.visible = S > 0.02;
      if (!q.m.visible) continue;
      const a = q.a + t * q.turn, close = 1.55 - 0.55 * S, cx = Math.cos(a) * q.rx * close, cy = Math.sin(a) * q.ry * close;
      // 画面の右と上の向き
      q.m.position.set(b.x + cx * 0.707 - cy * 0.41, b.y + cy * 0.82, b.z - cx * 0.707 - cy * 0.41);
      q.m.material.opacity = q.op * S; q.m.material.rotation = t * q.turn * 2 + q.a; q.m.scale.setScalar(q.size * (1 + 0.12 * Math.sin(t * 1.7 + q.a * 3)));
    }
    for (const m of this.halo) m.opacity = S;

    const o = this.o;
    if (this.stars) this.stars.material.opacity = this.night;
    // 先頭の灯と煙は夜にはっきり見せる。夕方は山を隠さない
    for (const [m, op] of headlight) m.opacity = op * (0.15 + 0.85 * this.night);
    if (headlight.smoke) headlight.smoke.opacity = 0.09 + 0.3 * this.night;
    if (this.shoot) {
      this.shoot.material.opacity = this.night;
      this.shoot.position.set(b.x, b.y, b.z);
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.37 + i * 0.23) % 1.6, on = p < 0.5;
        o.position.set(-9 - i * 2.2 + p * 14, 9 - p * 7 + (i % 3), -16 + i * 1.6 - p * 3);
        o.rotation.set(0, Math.PI / 4 - 0.5, -0.45); o.scale.set(on ? 6 * Math.sin(p * Math.PI * 2) + 0.01 : 0, 1, 1); o.updateMatrix(); this.shoot.setMatrixAt(i, o.matrix);
      }
      this.shoot.instanceMatrix.needsUpdate = true;
    }
    if (this.grit) {
      this.grit.material.opacity = 0.32 * this.storm; this.grit.visible = this.storm > 0.02;
      if (this.grit.visible) {
        const yaw = yawAt(s), dx = Math.cos(yaw), dz = -Math.sin(yaw);
        this.seeds.forEach(([u, v, h], i) => {
          const along0 = ((u * 30 + t * (13 + v * 8)) % 30) - 15, across = (v - 0.5) * 22;
          o.position.set(b.x + dx * along0 - dz * across, b.y - 1 + h * 6 + Math.sin(t * 3 + i) * 0.2, b.z + dz * along0 + dx * across);
          o.rotation.set(0, yaw, 0); o.scale.set(0.1 + h * v * 0.45, 1, 1); o.updateMatrix(); this.grit.setMatrixAt(i, o.matrix);
        });
        this.grit.instanceMatrix.needsUpdate = true;
      }
    }
  },
  react(ev, api) {
    const b = api.world.ball, p = { x: b.x, y: b.y, z: b.z };
    if (ev.type === 'strike') { api.burst(p, 50, 4.5, ['#ffd27a', '#ff8a2a', '#ffffff'], 4); api.kick?.(1); return false; }
    if (ev.type === 'goal') api.burst(p, 120, 4, ['#ff7a9a', '#ffd040', '#fff4e0', '#60c8ff'], 2, 1.6, 2.5);
    return false;
  },
};
