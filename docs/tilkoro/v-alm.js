// 秋のアルプス。朝霧の牧場から夕焼けの広場まで、山の斜面をひと続きに作る。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- 値の揺らぎ ----
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const fbm = (x, y) => noise(x, y) * 0.57 + noise(x * 2.1, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3) * 0.14;

// ---- 形と材質 ----
const mats = new Map();
const std = (color, o = {}) => {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
  return mats.get(k);
};
const paintMat = (o = {}) => std('#ffffff', { vertexColors: true, ...o });
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const SPHERE = (w = 16, h = 12) => new THREE.SphereGeometry(1, Math.max(5, Math.round(w * 0.5)), Math.max(3, Math.round(h * 0.46)));
const BOX = () => new THREE.BoxGeometry(1, 1, 1);
const CYL = (a = 1, b = 1, n = 12, open = false) => new THREE.CylinderGeometry(a, b, 1, n, 1, open);
const CONE = (n = 10) => new THREE.ConeGeometry(1, 1, n);
const q = new THREE.Quaternion(), eu = new THREE.Euler(), mm = new THREE.Matrix4(), col = new THREE.Color();

// 部品を置き場所と色を付けて集め、1 つの形にする。color は関数なら部品の元の座標から決める
function part(list, g, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
  g = g.index ? g.toNonIndexed() : g;
  const a = g.attributes.position, c = new Float32Array(a.count * 3);
  mm.compose(V3(...p), q.setFromEuler(eu.set(...r)), V3(...(Array.isArray(s) ? s : [s, s, s])));
  const fixed = typeof color === 'function' ? null : col.set(color).clone();
  for (let i = 0; i < a.count; i++) {
    const k = fixed || col.set(color(a.getX(i), a.getY(i), a.getZ(i)));
    c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.applyMatrix4(mm);
  list.push(g); return g;
}
const join = (list) => mergeGeometries(list, false);
const solid = (list, o, cast = true) => mesh(join(list), paintMat(o), cast);
// 2 点を結ぶ棒
function rod(list, a, b, r, color, n = 6) {
  const d = V3(...b).sub(V3(...a)), len = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
  part(list, CYL(1, 1, n), color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, len, r], [e.x, e.y, e.z]);
}
function instances(g, spots, o, cast = true) {
  const im = new THREE.InstancedMesh(g, paintMat(o), spots.length), d = new THREE.Object3D();
  spots.forEach((s, i) => {
    d.position.set(s[0], s[1], s[2]); d.scale.setScalar(s[3] ?? 1); d.rotation.set(0, s[4] ?? i * 2.4, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    if (s[5]) im.setColorAt(i, col.set(s[5]));
  });
  im.castShadow = cast; im.receiveShadow = true; return im;
}

// ---- 牛 ----
const COATS = {
  brown: { base: '#a08468', patch: '#8b6f56', muzzle: '#e6d8c4', leg: '#8a705a' },
  black: { base: '#3a2b26', patch: '#2a1f1c', muzzle: '#8d776a', leg: '#2f2320' },
  red: { base: '#f3ead9', patch: '#b4572c', muzzle: '#eab9a8', leg: '#f0e6d4' },
  pied: { base: '#f4f1ea', patch: '#2d2a2c', muzzle: '#e8b0a8', leg: '#ece8e0' },
};
const PETALS = ['#e2344f', '#ffd23f', '#ffffff', '#ff7f2a', '#8b5fc7', '#ff8fb0', '#3f7fd8'];
function flower(list, x, y, z, r, color, face = [0, 0, 0]) {
  const n = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(...face));
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, p = V3(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 0).applyEuler(new THREE.Euler(...face));
    part(list, new THREE.IcosahedronGeometry(1, 0), color, [x + p.x, y + p.y, z + p.z], [r * 0.5, r * 0.5, r * 0.3], face);
  }
  part(list, SPHERE(7, 5), color === '#ffd23f' ? '#c8761c' : '#ffd23f', [x + n.x * r * 0.2, y + n.y * r * 0.2, z + n.z * r * 0.2], r * 0.34);
}
function bellShape(list, p, s, gold = '#d6a640') {
  const pts = [[0, 0.62], [0.24, 0.6], [0.36, 0.45], [0.4, 0.15], [0.56, -0.1], [0.52, -0.13]].map(([x, y]) => new THREE.Vector2(x, y));
  part(list, new THREE.LatheGeometry(pts, 11), gold, p, [s, s, s * 0.82]);
  part(list, new THREE.TorusGeometry(0.47, 0.05, 4, 12), '#8a5a1e', [p[0], p[1] - 0.05 * s, p[2]], [s, s * 0.82, s], [Math.PI / 2, 0, 0]);
  part(list, SPHERE(8, 6), '#5a3a14', [p[0], p[1] - 0.14 * s, p[2]], s * 0.13);
}
// +z が前。足の裏が y=0 で、大人は背の高さ 1.45 ほど。頭は首の付け根で動かせるよう別にする
function cow(coatName, { crown = 0, bell = true, seed = 1, calf = false } = {}) {
  const C = COATS[coatName], g = new THREE.Group(), body = [], head = [];
  const patchy = coatName === 'red' || coatName === 'pied';
  const skin = (ox, oy, oz, sx, sy, sz) => (x, y, z) => {
    const X = ox + x * sx, Y = oy + y * sy, Z = oz + z * sz;
    const k = fbm(X * 1.9 + seed * 7 + Y * 0.6, Z * 1.9 + Y * 1.4);
    return patchy ? (k > 0.53 ? C.patch : C.base) : (Y < 0.7 || k > 0.6 ? C.patch : C.base);
  };
  part(body, SPHERE(36, 26), skin(0, 0.92, -0.05, 0.47, 0.46, 0.78), [0, 0.92, -0.05], [0.47, 0.46, 0.78]);
  part(body, SPHERE(24, 18), skin(0, 0.98, 0.42, 0.45, 0.47, 0.42), [0, 0.98, 0.42], [0.45, 0.47, 0.42]);
  part(body, SPHERE(20, 14), skin(0, 1.02, -0.58, 0.43, 0.4, 0.34), [0, 1.02, -0.58], [0.43, 0.4, 0.34]);
  for (const [x, z] of [[-0.26, 0.45], [0.26, 0.45], [-0.26, -0.58], [0.26, -0.58]]) {
    part(body, CYL(1, 0.7, 10), C.leg, [x, 0.48, z], [0.15, 0.62, 0.15]);
    part(body, SPHERE(8, 6), C.leg, [x, 0.2, z], 0.11);
    part(body, CYL(0.85, 1, 10), '#3b312b', [x, 0.07, z + 0.01], [0.13, 0.14, 0.14]);
  }
  part(body, SPHERE(12, 8), '#eab4ab', [0, 0.55, -0.36], [0.2, 0.14, 0.22]);
  rod(body, [0, 1.25, -0.86], [0.04, 0.55, -1.0], 0.028, C.base);
  part(body, SPHERE(8, 6), C.patch, [0.04, 0.48, -1.0], [0.07, 0.15, 0.07]);
  // 首
  part(body, CYL(0.7, 1, 14), skin(0, 1.18, 0.7, 0.3, 0.55, 0.3), [0, 1.14, 0.7], [0.32, 0.55, 0.3], [0.85, 0, 0]);
  part(body, SPHERE(12, 10), C.muzzle === '#8d776a' ? C.base : C.base, [0, 0.86, 0.74], [0.17, 0.3, 0.2]);

  const face = skin(0, 1.4, 1.05, 0.3, 0.3, 0.3);
  part(head, SPHERE(26, 20), face, [0, 0.06, 0.12], [0.27, 0.29, 0.28]);
  part(head, CYL(0.75, 1, 18), face, [0, -0.08, 0.3], [0.23, 0.34, 0.2], [Math.PI / 2 + 0.5, 0, 0]);
  part(head, SPHERE(22, 16), C.muzzle, [0, -0.19, 0.44], [0.21, 0.15, 0.16]);
  if (coatName === 'red' || coatName === 'brown') part(head, SPHERE(14, 12), coatName === 'red' ? '#fbf5ea' : '#cbb49a', [0, 0.05, 0.3], [0.09, 0.24, 0.12]);
  for (const s of [-1, 1]) {
    part(head, SPHERE(8, 6), '#5a3830', [s * 0.09, -0.16, 0.585], [0.035, 0.028, 0.02]);
    part(head, SPHERE(12, 10), '#fbf7f0', [s * 0.165, 0.1, 0.335], [0.078, 0.084, 0.05], [0, s * 0.38, 0]);
    part(head, SPHERE(12, 10), '#241814', [s * 0.172, 0.095, 0.375], [0.052, 0.062, 0.03], [0, s * 0.38, 0]);
    part(head, SPHERE(6, 5), '#ffffff', [s * 0.158, 0.122, 0.405], 0.017);
    // まつ毛の代わりの眉
    part(head, SPHERE(8, 6), C.patch, [s * 0.175, 0.19, 0.34], [0.09, 0.025, 0.035], [0, s * 0.38, -s * 0.25]);
    part(head, SPHERE(12, 10), C.base, [s * 0.35, 0.13, 0.06], [0.15, 0.075, 0.05], [0, 0, s * 0.3]);
    part(head, SPHERE(10, 8), '#e7a99d', [s * 0.36, 0.13, 0.1], [0.1, 0.045, 0.02], [0, 0, s * 0.3]);
    if (!calf) { rod(head, [s * 0.15, 0.27, 0.07], [s * 0.31, 0.37, 0.09], 0.045, '#e9dcc0', 8); part(head, CONE(8), '#8a7458', [s * 0.335, 0.44, 0.09], [0.04, 0.16, 0.04], [0, 0, -s * 0.25]); }
  }
  // 笑った口
  part(head, new THREE.TorusGeometry(0.09, 0.012, 5, 14, Math.PI), '#6a3a32', [0, -0.235, 0.578], [1, 0.7, 1], [0, 0, Math.PI]);
  part(head, SPHERE(10, 8), C.patch, [0, 0.33, 0.14], [0.11, 0.07, 0.1]);
  if (crown) {
    const R = rng(seed * 11 + 3), n = crown > 1 ? 15 : 9;
    for (let i = 0; i < n; i++) {
      const a = -0.25 + i / (n - 1) * (Math.PI + 0.5);
      flower(head, Math.cos(a) * 0.34, 0.14 + Math.sin(a) * 0.3, 0.2, 0.09 + R() * 0.02, PETALS[i % PETALS.length]);
      part(head, SPHERE(7, 5), '#3f7a34', [Math.cos(a + 0.12) * 0.39, 0.14 + Math.sin(a + 0.12) * 0.36, 0.14], [0.09, 0.05, 0.04], [0, 0, a]);
    }
    if (crown > 1) {
      // 頭の上の大きな花束と、扇の枝
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.16 + i * 0.085), top = [Math.cos(a) * 0.55, 0.3 + Math.sin(a) * 0.62, 0.02]; rod(head, [0, 0.34, 0.08], top, 0.018, '#3f7a34'); part(head, CONE(8), '#2f6b3a', top, [0.075, 0.24, 0.05], [0, 0, a - Math.PI / 2]); }
      for (let i = 0; i < 20; i++) { const a = Math.PI * (0.12 + R() * 0.76), d = 0.12 + R() * 0.38; flower(head, Math.cos(a) * d, 0.42 + Math.sin(a) * d, 0.1 + R() * 0.08, 0.075 + R() * 0.035, PETALS[Math.floor(R() * PETALS.length)]); }
      for (const s of [-1, 1]) rod(head, [s * 0.3, 0.12, 0.2], [s * 0.42, -0.26, 0.18], 0.03, s < 0 ? '#d8344a' : '#2f62b8');
    }
  }
  if (bell) {
    const big = crown > 1 ? 1.35 : calf ? 0.7 : 1;
    part(body, new THREE.TorusGeometry(0.27, 0.05, 8, 24), '#5a2f1e', [0, 1.06, 0.79], [1, 1.12, 1], [Math.PI / 2 - 0.75, 0, 0]);
    for (let i = -3; i <= 3; i++) part(body, SPHERE(6, 5), '#e8c060', [i * 0.07, 0.85 - (3 - Math.abs(i)) * 0.012, 1.0 - Math.abs(i) * 0.035], 0.022);
    bellShape(body, [0, 0.68 - (big - 1) * 0.08, 1.0], 0.27 * big);
  }
  const hd = solid(head, { roughness: 0.65 }); hd.position.set(0, 1.4, 0.93);
  g.add(solid(body, { roughness: 0.75 }), hd); g.userData.head = hd;
  return g;
}

// ---- 人 ----
function person(list, x, y, z, yaw, { coat, skirt, hair, hat, wave = 0, s = 1 }) {
  const L = [];
  if (skirt) { part(L, CONE(16), skirt, [0, 0.34, 0], [0.3, 0.68, 0.3]); part(L, BOX(), '#f4f0e6', [0, 0.33, 0.17], [0.2, 0.34, 0.06], [-0.38, 0, 0]); }
  else for (const k of [-1, 1]) { part(L, CYL(1, 0.9, 8), '#4a3a30', [k * 0.09, 0.22, 0], [0.075, 0.44, 0.075]); part(L, BOX(), '#2a2020', [k * 0.09, 0.03, 0.04], [0.14, 0.07, 0.2]); }
  part(L, CYL(0.8, 1, 14), coat, [0, 0.68, 0], [0.19, 0.42, 0.15]);
  part(L, SPHERE(12, 8), '#f4f0e6', [0, 0.87, 0.02], [0.14, 0.07, 0.13]);
  part(L, SPHERE(13, 10), '#f0c29c', [0, 1.09, 0], 0.18);
  for (const k of [-1, 1]) { part(L, SPHERE(6, 5), '#2a1a14', [k * 0.065, 1.11, 0.168], 0.022); part(L, SPHERE(6, 5), '#ee9a88', [k * 0.11, 1.055, 0.14], [0.03, 0.022, 0.015]); }
  part(L, new THREE.TorusGeometry(0.045, 0.009, 4, 10, Math.PI), '#8a3a30', [0, 1.045, 0.175], 1, [0, 0, Math.PI]);
  part(L, new THREE.SphereGeometry(1, 16, 10, 0, 7, 0, 1.5), hair, [0, 1.12, -0.02], 0.195, [-0.35, 0, 0]);
  if (hat) { part(L, CYL(1, 1, 16), hat, [0, 1.24, -0.01], [0.24, 0.035, 0.24]); part(L, CYL(0.8, 1, 16), hat, [0, 1.31, -0.01], [0.15, 0.13, 0.15]); part(L, CONE(6), '#e8e0c8', [0.14, 1.36, 0], [0.025, 0.16, 0.025], [0, 0, -0.4]); }
  else if (skirt) flower(L, 0.13, 1.23, 0.09, 0.055, '#e2344f');
  for (const k of [-1, 1]) {
    const up = wave && (k > 0 || wave > 1), hand = up ? [k * 0.38, 1.18, 0.04] : [k * 0.25, 0.48, 0.05];
    rod(L, [k * 0.17, 0.82, 0], hand, 0.05, coat); part(L, SPHERE(8, 6), '#f0c29c', hand, 0.055);
  }
  mm.compose(V3(x, y, z), q.setFromEuler(eu.set(0, yaw, 0)), V3(s, s, s));
  for (const g of L) { g.applyMatrix4(mm); list.push(g); }
}

// ---- 山小屋 ----
function chalet(list, x, y, z, yaw, w = 3, d = 2.4, h = 1.9, seed = 1) {
  const L = [], R = rng(seed * 17 + 5);
  part(L, BOX(), '#a7a39a', [0, 0.25, 0], [w, 0.5, d]);
  for (let i = 0; i < w * 6; i++) part(L, SPHERE(6, 5), ['#8f8b84', '#b8b4aa', '#9c968c'][i % 3], [-w / 2 + R() * w, 0.1 + R() * 0.32, d / 2], [0.16, 0.11, 0.06]);
  const tone = ['#8a5632', '#9a663c', '#74482a'];
  for (let i = 0; i < 7; i++) part(L, BOX(), tone[i % 3], [0, 0.5 + (i + 0.5) * (h - 0.5) / 7, 0], [w - 0.08 + (i % 2) * 0.04, (h - 0.5) / 7 - 0.012, d - 0.08 + (i % 2) * 0.04]);
  // 切り妻。正面は +z
  const rise = w * 0.27;
  const gable = new THREE.Shape(); gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(0, rise);
  part(L, new THREE.ExtrudeGeometry(gable, { depth: d - 0.1, bevelEnabled: false }), '#9a663c', [0, h, -(d - 0.1) / 2]);
  const slope = Math.atan2(rise, w / 2), len = Math.hypot(rise, w / 2) + 0.42;
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++) part(L, BOX(), i % 2 ? '#6e5848' : '#7d6654', [k * (len * (i + 0.5) / 6) * Math.cos(slope), h + rise + 0.08 - (len * (i + 0.5) / 6) * Math.sin(slope) + i * 0.006, 0], [len / 6 + 0.04, 0.07, d + 0.7], [0, 0, -k * slope]);
    for (let i = 0; i < 4; i++) part(L, SPHERE(7, 5), '#b5b0a4', [k * (0.25 + i * w * 0.13), h + rise + 0.17 - (0.25 + i * w * 0.13) * Math.tan(slope), (R() - 0.5) * d], [0.14, 0.09, 0.13]);
  }
  part(L, BOX(), '#4a2e1e', [-w * 0.22, 0.72, d / 2 + 0.01], [0.5, 0.95, 0.05]);
  const win = (wx, wy) => {
    part(L, BOX(), '#f4efe2', [wx, wy, d / 2 + 0.02], [0.48, 0.46, 0.04]);
    part(L, BOX(), '#5a7890', [wx, wy, d / 2 + 0.045], [0.38, 0.36, 0.02]);
    part(L, BOX(), '#f4efe2', [wx, wy, d / 2 + 0.06], [0.03, 0.36, 0.02]);
    for (const k of [-1, 1]) part(L, BOX(), '#3c6a48', [wx + k * 0.35, wy, d / 2 + 0.04], [0.18, 0.48, 0.04]);
    part(L, BOX(), '#6a4028', [wx, wy - 0.31, d / 2 + 0.12], [0.62, 0.12, 0.2]);
    for (let i = 0; i < 9; i++) { part(L, SPHERE(7, 5), i % 2 ? '#e2344f' : '#ff6f8a', [wx - 0.27 + i * 0.067, wy - 0.21 + R() * 0.05, d / 2 + 0.16 + R() * 0.05], 0.06); part(L, SPHERE(6, 4), '#4a8a3a', [wx - 0.27 + i * 0.067, wy - 0.28, d / 2 + 0.2], 0.05); }
  };
  win(w * 0.22, 0.98); win(-w * 0.2, h - 0.1 + 0.02); if (w > 2.6) win(w * 0.2, h - 0.08);
  part(L, BOX(), '#8f8b84', [w * 0.26, h + rise * 0.6, -d * 0.2], [0.26, 0.6, 0.26]);
  mm.compose(V3(x, y, z), q.setFromEuler(eu.set(0, yaw, 0)), V3(1, 1, 1));
  for (const g of L) { g.applyMatrix4(mm); list.push(g); }
}

// ---- 木と草 ----
// 段ごとに枝先をぎざぎざにした円すい
function conifer(colors, seed) {
  const L = [], R = rng(seed);
  part(L, CYL(0.6, 1, 7), '#6a4a32', [0, 0.4, 0], [0.11, 0.8, 0.11]);
  for (let i = 0; i < 5; i++) {
    const g = new THREE.ConeGeometry(1, 1, 12, 1, true), a = g.attributes.position;
    for (let v = 0; v < a.count; v++) if (a.getY(v) < -0.4) { const k = 1 + 0.32 * (Math.round(Math.atan2(a.getZ(v), a.getX(v)) / (Math.PI / 6)) % 2 ? 1 : -0.6); a.setXYZ(v, a.getX(v) * k, a.getY(v) - (k > 1 ? 0.12 : 0), a.getZ(v) * k); }
    g.computeVertexNormals();
    const c = colors[(i + Math.floor(R() * 2)) % colors.length];
    part(L, g, c, [0, 0.9 + i * 0.42, 0], [0.82 - i * 0.135, 0.76, 0.82 - i * 0.135], [0, R() * 6, 0]);
  }
  return join(L);
}
function tuft(seed) {
  const L = [], R = rng(seed);
  for (let i = 0; i < 6; i++) part(L, new THREE.ConeGeometry(1, 1, 3, 1, true), i % 2 ? '#ffffff' : '#d8d0b8', [(R() - 0.5) * 0.24, 0.13, (R() - 0.5) * 0.24], [0.028, 0.24 + R() * 0.16, 0.028], [(R() - 0.5) * 0.7, 0, (R() - 0.5) * 0.7]);
  return join(L);
}
function rock(seed) {
  const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const k = 0.72 + 0.55 * fbm(a.getX(i) * 1.7 + seed + a.getY(i), a.getZ(i) * 1.7); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k * 0.72, a.getZ(i) * k); }
  g.computeVertexNormals();
  const L = []; part(L, g, (x, y, z) => (y > 0.3 ? '#b9b6a8' : fbm(x * 3 + seed, z * 3 + y * 5) > 0.55 ? '#8c8a86' : '#a09d96')); return join(L);
}

// ---- 床の絵 ----
const draw = {
  lawn(g, s, R) {
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) { const x = R() * s, y = R() * s, v = 150 + R() * 105 | 0; g.strokeStyle = `rgb(${v},${v},${v * 0.92 | 0})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y - 5 - R() * 9); g.stroke(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = ['#ffffff', '#fff2a0', '#d8b8f0'][i % 3]; g.beginPath(); g.arc(R() * s, R() * s, 2.2 + R() * 1.6, 0, 7); g.fill(); }
  },
  rock(g, s, R) {
    g.fillStyle = '#8a8680'; g.fillRect(0, 0, s, s);
    const n = 5, c = s / n;
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
      const x = (i + 0.5 + (hash((i + n) % n, (j + n) % n) - 0.5) * 0.7) * c, y = (j + 0.5 + (hash((j + n) % n, (i + n) % n + 9) - 0.5) * 0.7) * c, v = 190 + hash((i + n) % n + 3, (j + n) % n) * 55;
      g.fillStyle = `rgb(${v | 0},${v * 0.98 | 0},${v * 0.93 | 0})`; g.beginPath();
      for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + hash(i + k, j) * 0.4, r = c * (0.5 + hash((i + n) % n + k, (j + n) % n + 2 * k) * 0.14); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      g.fill();
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(80,90,50,.3)'; g.fillRect(R() * s, R() * s, 3, 3); }
  },
  plank(g, s, R) {
    const n = 12, c = s / n;
    for (let i = 0; i < n; i++) {
      const v = 190 + R() * 55 | 0; g.fillStyle = `rgb(${v},${v * 0.93 | 0},${v * 0.84 | 0})`; g.fillRect(i * c, 0, c, s);
      g.strokeStyle = 'rgba(80,50,30,.25)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const x = i * c + R() * c; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, s * 0.3, x - 6, s * 0.7, x, s); g.stroke(); }
      g.fillStyle = 'rgba(50,28,16,.75)'; g.fillRect(i * c, 0, 4, s);
      for (const y of [s * 0.06, s * 0.56]) { g.beginPath(); g.arc(i * c + c / 2, y, 4, 0, 7); g.fill(); }
    }
  },
  leaf(g, s, R) {
    g.fillStyle = '#c89a52'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const x = R() * s, y = R() * s; g.fillStyle = ['#e8b84a', '#d98a2c', '#f2cf68', '#b8682a', '#c9a23a', '#9a7a3a'][Math.floor(R() * 6)];
      g.save(); g.translate(x, y); g.rotate(R() * 7); g.beginPath(); g.ellipse(0, 0, 7 + R() * 5, 2 + R() * 2.5, 0, 0, 7); g.fill(); g.restore();
    }
  },
  yard(g, s, R) {
    g.fillStyle = '#d6c7a4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${R() > 0.5 ? '120,96,60' : '255,246,214'},${0.15 + R() * 0.3})`; g.beginPath(); g.arc(R() * s, R() * s, 1 + R() * 5, 0, 7); g.fill(); }
    for (let i = 0; i < 260; i++) { const x = R() * s, y = R() * s; g.strokeStyle = 'rgba(220,180,70,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 12); g.stroke(); }
  },
  // 扇形に敷いた石畳
  fan(g, s, R) {
    g.fillStyle = '#7f746a'; g.fillRect(0, 0, s, s);
    const w = s / 2, step = s / 8;
    for (let row = -1; row <= 9; row++) for (let k = -1; k <= 2; k++) {
      const cx = k * w + (row % 4 >= 2 ? w / 2 : 0), cy = row * step;
      for (let ring = 4; ring >= 1; ring--) {
        const r = ring * w / 8.4, n = ring * 3 + 1;
        for (let i = 0; i < n; i++) {
          const a = Math.PI * (1.12 + 0.76 * i / Math.max(1, n - 1)), v = 180 + hash(((row % 8) + 8) % 8 * 31 + ring, ((k % 2) + 2) % 2 * 7 + i) * 65;
          g.fillStyle = `rgb(${v | 0},${v * 0.93 | 0},${v * 0.85 | 0})`; g.beginPath(); g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w / 21, w / 26, a, 0, 7); g.fill();
        }
      }
    }
  },
  log(g, s, R) {
    g.fillStyle = '#d8b98c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { const y = R() * s; g.strokeStyle = `rgba(110,66,32,${0.15 + R() * 0.45})`; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * 12.566 + i) * 5); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(90,50,24,.7)'; g.lineWidth = 3; const x = R() * s, y = R() * s; for (const k of [1, 1.9]) { g.beginPath(); g.ellipse(x, y, 13 * k, 6 * k, 0, 0, 7); g.stroke(); } }
  },
};
const FLOORS = { main: 'rock', lawn: 'lawn', wall: 'plank', straw: 'leaf', bed: 'yard', cloth: 'fan', chute: 'log' };
const TINT = { main: '#cfc8b4', lawn: '#98c05a', wall: '#c99a62', straw: '#f0d29a', bed: '#d8c494', cloth: '#d8c0a8', chute: '#c48a52' };
const floorTex = {};
const floorMat = (name) => {
  const k = FLOORS[name] || 'rock';
  floorTex[k] ||= canvasTex(512, (g, s) => draw[k](g, s, rng(k.length * 71 + 9)));
  return new THREE.MeshStandardMaterial({ map: floorTex[k], bumpMap: floorTex[k], bumpScale: 1.4, vertexColors: true, roughness: 0.82 });
};

// ---- 山の斜面 ----
// 奥（x+z が小さい）ほど高い。[x+z, 高さ]
const SLOPE = [[-130, -8], [-92, 4], [-66, 11.5], [-48, 11], [-30, 8], [-12, 7.6], [2, 4.6], [18, 3], [34, 1], [46, -0.5], [70, -0.8], [90, -6], [140, -16]];
const slopeAt = (s) => { let i = 0; while (i < SLOPE.length - 2 && s > SLOPE[i + 1][0]) i++; const [a, b] = [SLOPE[i], SLOPE[i + 1]]; return lerp(a[1], b[1], smooth(0, 1, (s - a[0]) / (b[0] - a[0]))); };
function makeGround(lv) {
  const cells = [...lv.cells.values()].map((c) => ({ x: c.x, z: c.z, h: Math.min(...c.h), m: (c.h[0] + c.h[1] + c.h[2] + c.h[3]) / 4 }));
  for (const s of lv.sheets) for (const p of s.pts) cells.push({ x: p[0] - 0.5, z: p[2] - 0.5, h: p[1], m: p[1] });
  const gorge = (x, z) => {
    const band = (c, w) => Math.max(0, 1 - ((x - c) / w) ** 4);
    return 6 * band(0, 5) * (1 - smooth(-6, 4, z)) + 6 * band(15, 4.9) * (1 - smooth(14, 24, z)) * smooth(-30, -20, z) + 1.3 * band(25.5, 1.6) * smooth(9, 14, z) * (1 - smooth(31, 37, z));
  };
  const at = (px, pz) => {
    let sum = 0, weight = 0, near = 1e9, cap = 1e9;
    for (const c of cells) {
      const dx = Math.max(c.x - px, 0, px - c.x - 1), dz = Math.max(c.z - pz, 0, pz - c.z - 1), d = Math.hypot(dx, dz);
      if (d < near) near = d;
      if (d < 9) { const w = 1 / (0.2 + d) ** 4; sum += c.m * w; weight += w; }
      if (d < 0.9) cap = Math.min(cap, c.h - 0.24 + Math.max(0, d - 0.5) * 0.3);
    }
    const s = px + pz, free = slopeAt(s) + (fbm(px * 0.11, pz * 0.11) - 0.5) * 2.6 + Math.max(0, Math.abs(px - pz) - 30) * 0.2;
    let y = weight ? lerp(sum / weight - 0.34, free, smooth(0.6, 7, near)) : free;
    y -= gorge(px, pz);
    return { y: Math.min(y, cap), near, gorge: gorge(px, pz) };
  };
  return at;
}
const GRASS = ['#8aa446', '#b9ae4a', '#7c9c42', '#a2a244', '#ae8a40', '#6f9444'].map(lin);
function terrain(at, lv) {
  const N = 84, x0 = -68, step = 136 / N, pos = [], cols = [], idx = [], H = new Float32Array((N + 1) ** 2), info = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + i * step, z = x0 + j * step, a = at(x, z); H[j * (N + 1) + i] = a.y; info.push(a); pos.push(x, a.y, z); }
  const c = new THREE.Color(), trail = [[-31, -30], [-18, -30], [-7, -27], [-7, -19], [7, -19], [7.5, -2], [22, -1], [23, 19], [31.5, 19], [31.5, 36]];
  const trailDist = (x, z) => {
    let best = 1e9;
    for (let i = 1; i < trail.length; i++) { const [ax, az] = trail[i - 1], [bx, bz] = trail[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    return best;
  };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const n = j * (N + 1) + i, x = x0 + i * step, z = x0 + j * step, y = H[n];
    const sx = (H[j * (N + 1) + Math.min(N, i + 1)] - H[j * (N + 1) + Math.max(0, i - 1)]) / (2 * step), sz = (H[Math.min(N, j + 1) * (N + 1) + i] - H[Math.max(0, j - 1) * (N + 1) + i]) / (2 * step), steep = Math.hypot(sx, sz);
    const k = fbm(x * 0.14 + 3, z * 0.14) * GRASS.length * 1.9 - 2.4, a = clamp(Math.floor(k), 0, GRASS.length - 1);
    c.copy(GRASS[a]).lerp(GRASS[Math.min(GRASS.length - 1, a + 1)], clamp(k - a, 0, 1));
    c.multiplyScalar(0.84 + 0.32 * noise(x * 1.3, z * 1.3));
    // 牛の通った道の筋
    const t = trailDist(x + (noise(x * 0.3, z * 0.3) - 0.5) * 3, z + (noise(z * 0.3, x * 0.3) - 0.5) * 3);
    for (const off of [1.9, 3.4]) if (Math.abs(t - off) < 0.34) c.lerp(col.set('#d3b47a'), 0.55);
    const stony = smooth(0.62, 1.1, steep);
    if (stony > 0) { const bare = stony * 0.5; const band = Math.sin(y * 2.4 + fbm(x * 0.22, z * 0.22) * 5);
      c.lerp(col.set(band > 0.3 ? '#cbb89a' : band < -0.45 ? '#5e4e44' : '#8f7a66').multiplyScalar(0.78 + 0.44 * noise(x * 0.9 - z * 0.9, y * 0.25)), bare);
      if (noise(x * 0.8, z * 0.8 + y * 0.6) > 0.66) c.lerp(col.set('#8a8a3a'), 0.6 * bare);
    }
    cols.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, paintMat({ roughness: 0.95 }), false);
}

// ---- 遠くの山。カメラの奥に置き、画面の上に峰と空を必ず入れる ----
// x は画面の半分の高さを 1 とし、y は 0 が山の足もと、1 が画面の上端
function backdrop() {
  const pos = [], kind = [], R = rng(91);
  const tri = (a, b, c, k, tier, al = 1) => { for (const p of [a, b, c]) { pos.push(p[0], p[1], 0); kind.push([k, tier, p[2] ?? al]); } };
  const quad = (a, b, c, d, k, tier) => { tri(a, b, c, k, tier); tri(a, c, d, k, tier); };
  quad([-5, 0], [5, 0], [5, 0.5], [-5, 0.5], 'low', 0); quad([-5, 0.5], [5, 0.5], [5, 1.8], [-5, 1.8], 'high', 0);
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  for (const [tier, gap, lo, hi, snow] of [[0, 0.66, 0.52, 0.9, 0.66], [1, 0.58, 0.3, 0.66, 0.46], [2, 0.5, 0.16, 0.44, 0.24]]) {
    for (let x = -4.2 + tier * 0.21; x < 4.3; x += gap * (0.8 + R() * 0.45)) {
      const h = lerp(lo, hi, R() ** 1.6) + (tier === 0 && R() > 0.72 ? 0.09 : 0), A = [x, h], L = [x - h * (0.55 + R() * 0.3) - 0.06, 0], Q = [x + h * (0.55 + R() * 0.35) + 0.06, 0], M = [x + h * (R() * 0.35 - 0.05), 0];
      tri(L, M, A, 'rock', tier); tri(M, Q, A, 'rockShade', tier);
      // 左肩の小さな峰
      const sh = mix(A, L, 0.45); tri(mix(A, L, 0.62), sh, [sh[0] - 0.01, sh[1] + h * 0.09], 'snow', tier);
      for (const [E, k] of [[L, 'snow'], [Q, 'snowShade']]) {
        const e = mix(A, E, snow), m = mix(A, M, snow * (0.75 + R() * 0.4));
        const q1 = mix(e, m, 0.3), q2 = mix(e, m, 0.55), q3 = mix(e, m, 0.8);
        q1[1] += h * snow * 0.3; q2[1] -= h * snow * 0.22; q3[1] += h * snow * 0.2;
        for (const [a, b] of [[e, q1], [q1, q2], [q2, q3], [q3, m]]) tri(A, a, b, k, tier);
        // 岩の溝に残る雪
        const g = mix(A, E, snow * 1.5); tri(mix(q2, A, 0.2), mix(g, m, 0.55), q2, k, tier);
      }
    }
  }
  // 手前の尾根は針葉樹の林
  for (let x = -4.3; x < 4.3; x += 0.04 + R() * 0.025) {
    const ridge = 0.08 + 0.05 * Math.sin(x * 2.3) + 0.03 * Math.sin(x * 5.7 + 1), t = 0.02 + R() ** 2 * 0.075;
    tri([x - 0.028, ridge], [x + 0.028, ridge], [x, ridge + t], 'fir', 3);
    quad([x - 0.028, 0], [x + 0.045, 0], [x + 0.045, ridge], [x - 0.028, ridge], 'fir', 3);
  }
  for (let i = 0; i < 24; i++) { const x = -4.8 + i * 0.4; quad([x, -0.34, 0], [x + 0.4, -0.34, 0], [x + 0.4, 0, 1], [x, 0, 1], 'fir', 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(kind.length * 4), 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = -1; m.userData = { fx: true, keep: true, kind, base: 0.6, far: 8, dist: 25, slide: 0 };
  const local = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(), turn = new THREE.Quaternion();
  m.onBeforeRender = (renderer, scene, cam) => {
    const u = m.userData, D = u.dist + u.far, half = cam.fov < 60 ? D * Math.tan(cam.fov * Math.PI / 360) / cam.zoom : 0;
    const tall = half * (1 - u.base);
    local.compose(at.set(u.slide * half, u.base * half, -D), turn, size.set(half * Math.sqrt((1 - u.base) / 0.4), tall, 1));
    m.matrixWorld.multiplyMatrices(cam.matrixWorld, local);
    m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld);
  };
  return m;
}
// 地面より奥に置く谷。斜面のすき間から空が白く抜けないように、林の尾根を下へ重ねる
function valley(front) {
  const pos = [], kind = [], R = rng(17);
  const tri = (a, b, c, tier) => { for (const p of [a, b, c]) { pos.push(p[0], p[1], 0); kind.push(['fir', tier, 1]); } };
  for (const [i, top] of [0.04, -0.22, -0.55, -0.95].entries()) {
    const tier = [0, 0, 1, 2][i];
    for (let x = -5; x < 5; x += 0.07 + R() * 0.04) {
      const y = top + 0.07 * Math.sin(x * (1.7 + i * 0.6) + i * 2), t = 0.02 + R() ** 2 * 0.09;
      tri([x - 0.05, y], [x + 0.05, y], [x, y + t], tier); tri([x - 0.05, -3], [x + 0.08, -3], [x + 0.08, y], tier); tri([x - 0.05, -3], [x + 0.08, y], [x - 0.05, y], tier);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(kind.length * 4), 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.userData = { fx: true, keep: true, kind };
  const local = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(), turn = new THREE.Quaternion();
  m.onBeforeRender = (renderer, scene, cam) => {
    const u = front.userData, D = 140, half = cam.fov < 60 ? D * Math.tan(cam.fov * Math.PI / 360) / cam.zoom : 0;
    local.compose(at.set(u.slide * half * 0.5, u.base * half, -D), turn, size.set(half, half, 1));
    m.matrixWorld.multiplyMatrices(cam.matrixWorld, local);
    m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld);
  };
  return m;
}
// 朝、昼、午後、夕焼けの順。雪の日なたと影、岩の日なたと影、手前の林
const PEAK = [
  { snow: '#ffffff', snowShade: '#8fb0e8', rock: '#8592ae', rockShade: '#4f628c', fir: '#3f6a62' },
  { snow: '#ffffff', snowShade: '#739fe8', rock: '#7d86a0', rockShade: '#3f5280', fir: '#2f5a4c' },
  { snow: '#fff4d8', snowShade: '#8098d8', rock: '#9a8478', rockShade: '#4c4a74', fir: '#4f6438' },
  { snow: '#ffa4ac', snowShade: '#9066b4', rock: '#a85e78', rockShade: '#4a3668', fir: '#3a3454' },
];
function paintPeaks(m, now, veil = [0.34, 0.14, 0.02, 0], mist = now.sky[2]) {
  const c = m.geometry.attributes.color, k = new THREE.Color();
  m.userData.kind.forEach(([name, tier, al], i) => {
    if (name === 'low') k.copy(now.sky[2]).lerp(now.sky[1], c.array.length && m.geometry.attributes.position.getY(i) > 0.2 ? 1 : 0);
    else if (name === 'high') k.copy(m.geometry.attributes.position.getY(i) > 1 ? now.sky[0] : now.sky[1]);
    else k.copy(now.peak[name]).lerp(mist, veil[tier]);
    c.setXYZW(i, k.r, k.g, k.b, al);
  });
  c.needsUpdate = true;
}

// ---- 岩の層、土手、脚。道を斜面につなぐ飾りで、当たりはない ----
// zs の順に断面 [x, y, 色] を並べて面を張る。色は次の点の側で決める
function sweep(out, zs, profile, soft = false) {
  const rows = zs.map((z) => profile(z).map((p) => [p[0], p[1], z, p[2]]));
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < rows[i].length; k++) {
    const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k + 1], d = rows[i + 1][k];
    const shade = 0.82 + 0.34 * hash(i * 3 + k, k + i * 7);
    for (const p of [a, b, c, a, c, d]) {
      col.set((soft && p[3]) || b[3]).multiplyScalar(soft ? 0.94 + 0.12 * hash(Math.round(p[2] * 5), Math.round(p[0] * 5)) : shade);
      out.p.push(p[0], p[1], p[2]); out.c.push(col.r, col.g, col.b);
    }
  }
}
const span = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };
function crags(at, group, anim) {
  const out = { p: [], c: [] }, green = [], R = rng(63);
  const ROCK = ['#b8a088', '#8a7462', '#a8927c', '#6c5a54', '#98826e'];
  // x0 から x1 へ下る崖。層ごとに棚を張り出し、棚の上には草が残る
  const face = (z, x0, x1, top) => {
    const bot = at(x1, z).y - 0.3, K = 5, pts = [];
    const d = Math.sign(x1 - x0);
    let x = x0;
    for (let k = 0; k <= K; k++) {
      const y = lerp(top, bot, k / K) + (k && k < K ? (noise(z * 0.45, k * 3) - 0.5) * 1.6 : 0);
      while ((x1 - x) * d > 0 && at(x, z).y > y) x += 0.3 * d;
      const jut = 0.1 + noise(z * 0.9 + k * 5, k) * 1.1 - (hash(Math.round(z * 0.9), 4) > 0.75 ? 0.45 : 0);
      if (k) pts.push([x + jut * 0.6 * d, y + 0.12, ROCK[(k * 2) % 5]]);
      if (k < K) { pts.push([x + jut * d, y - 0.06, noise(z * 0.55, k + 9) > 0.68 ? '#74904a' : '#bca890']); if (noise(z * 1.7, k * 7) > 0.56) green.push([x + jut * 0.8 * d, y, z + R() - 0.5, 1.1 + R(), R() * 6, R() > 0.3 ? '#8fa844' : '#d8b04a']); }
    }
    return pts;
  };
  const pathH = (z) => 9 - 3 * clamp((z + 17) / 14, 0, 1);
  // 谷の向こう側の崖。橋の下と、左の谷
  sweep(out, span(-33, 1, 1.1), (z) => face(z, -5.6, -0.8, at(-5.6, z).y + 0.06));
  // 岩道の下から右の谷へ。道の脇は花の土手
  sweep(out, span(-17, -3, 1), (z) => { const h = pathH(z); return [[9.02, h - 0.12, '#94a648'], [9.7, h - 0.5, '#94a648'], [10.4, h - 1.35, '#a8a44c'], ...face(z, 10.4, 14.4, h - 1.45)]; });
  sweep(out, span(1, 16, 1.2), (z) => face(z, 10.2, 14.4, at(10.2, z).y + 0.06));
  for (const z of span(-16.6, -3.4, 0.42)) { const h = pathH(z); green.push([9.4 + R() * 0.8, h - 0.4 - R() * 0.3, z, 0.9 + R() * 0.7, R() * 6, R() > 0.5 ? '#9ab04a' : '#d8b04a']); }
  sweep(out, span(-24, -3.4, 1.1), (z) => face(z, 20.6, 15.9, at(20.6, z).y + 0.06));
  // 岩道の山側は、刻んだ岩の壁
  sweep(out, span(-17, -3, 0.9), (z) => {
    const h = pathH(z), e = smooth(-17, -15.4, z) * (1 - smooth(-4.6, -3, z)), j = (k) => (noise(z * 0.8, k) - 0.5) * 0.45, up = (v) => h - 0.1 + v * (0.35 + 0.65 * e);
    return [[5.98, h - 0.2], [5.9 + j(1) * 0.3, up(0.55 + j(2)), '#a89078'], [5.55, up(0.62 + j(2)), '#c4ae90'], [5.45 + j(3), up(1.35 + j(4)), '#8a7462'], [5.0 + j(5), up(1.42 + j(4)), '#9a8272'], [4.8 + j(6), up(2.0 + j(7)), '#a89078'], [3.9 + j(8), up(1.8 + j(9)), '#7a9048'], [2.6, at(2.6, z).y, '#6c5a54']];
  });
  const stones = [];
  for (const z of span(-16.2, -3.8, 0.52)) {
    const h = pathH(z);
    for (const [x, y, r] of [[5.5, 0.15, 0.36], [5.05, 0.85, 0.44], [4.5, 1.55, 0.5]]) if (R() > y * 0.22) part(stones, new THREE.IcosahedronGeometry(1, 0), ['#b4a08a', '#8c7666', '#cbb698', '#77655a'][Math.floor(R() * 4)], [x + R() * 0.12, h + y + R() * 0.2, z + R() * 0.3], [r * (0.8 + R() * 0.4), r * (0.7 + R() * 0.5), r * (0.8 + R() * 0.4)], [R(), R() * 6, R()]);
  }
  group.add(solid(stones));
  // 森の道は、落ち葉の土手が両側の地面へ下りる
  const leafH = (z) => (z < 7 ? 4 : z < 17 ? 4 - 2 * (z - 7) / 10 : 2);
  const litter = [];
  for (const [edge, dir, reach] of [[21.02, -1, () => 3.2], [24.98, 1, (z) => (z > 8.5 ? 0.8 : 2.8)]]) {
    const width = (z) => reach(z) * (0.75 + noise(z * 0.8, dir + 2) * 0.55);
    sweep(out, span(1, 21, 0.7), (z) => {
      const h = leafH(z), w = width(z), x = (f) => edge + dir * w * f, low = Math.min(at(x(1), z).y - 0.08, h - 0.3);
      return [[edge, h - 0.06, '#c88c34'], [x(0.3), h - 0.24, '#d09a3c'], [x(0.65), lerp(h - 0.24, low, 0.55), '#b4923a'], [x(1), low, '#8c983c']];
    }, true);
    // 土手に散った葉
    for (let i = 0; i < 90; i++) {
      const z = 1 + R() * 20, f = R() * 0.65, h = leafH(z), x = edge + dir * width(z) * f, low = Math.min(at(edge + dir * width(z), z).y - 0.08, h - 0.3);
      const y = f < 0.3 ? h - 0.06 - f * 0.6 : lerp(h - 0.24, low, (f - 0.3) / 0.35 * 0.55);
      part(litter, new THREE.CircleGeometry(0.13 + R() * 0.1, 5), ['#f2c850', '#e8943a', '#c4602c', '#f4dc78'][i % 4], [x, y + 0.07, z], [1, 0.7, 1], [-Math.PI / 2 + (R() - 0.5) * 0.4, 0, R() * 6]);
    }
  }
  group.add(solid(litter, { side: THREE.DoubleSide }, false));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(out.c, 3)); g.computeVertexNormals();
  group.add(mesh(g, paintMat({ roughness: 0.95, side: THREE.DoubleSide }), false));
  group.add(instances(tuft(5), green, { roughness: 0.95 }, false));

  // 台は太い丸太の脚と石の土台で崖につなぐ
  const legs = [];
  for (const [x0, z0, w, d, h] of [[-9, -21, 4, 4, 9], [5, -21, 4, 4, 9], [5, -3, 5, 4, 6], [20, -3, 5, 4, 4]]) {
    const xs = [x0 + 0.45, x0 + w - 0.45], zs = [z0 + 0.45, z0 + d - 0.45], foot = (x, z) => Math.min(at(x, z).y, h - 1.4);
    for (const x of xs) for (const z of zs) {
      const y = foot(x, z); rod(legs, [x, y - 0.3, z], [x, h - 0.28, z], 0.27, '#8a5c36', 8);
      for (let i = 0; i < 3; i++) part(legs, new THREE.IcosahedronGeometry(1, 0), ['#a8a096', '#8c857c', '#c0b6a6'][i], [x + (i - 1) * 0.36, y + 0.05 + (i === 1 ? 0.12 : 0), z + (i % 2) * 0.3], [0.48, 0.36, 0.45], [0, i * 2, 0]);
    }
    for (const z of zs) { rod(legs, [xs[0], foot(xs[0], z) + 0.2, z], [xs[1], h - 0.45, z], 0.12, '#6e482c', 6); }
    rod(legs, [xs[1], foot(xs[1], zs[0]) + 0.2, zs[0]], [xs[1], h - 0.45, zs[1]], 0.12, '#6e482c', 6);
    for (const z of zs) rod(legs, [x0, h - 0.36, z], [x0 + w, h - 0.36, z], 0.17, '#7a5030', 8);
  }
  group.add(solid(legs));

  // 崖の細い滝
  const fall = std('#cdf0fa', { transparent: true, opacity: 0.85, emissive: '#3a6a80', side: THREE.DoubleSide });
  const white = std('#ffffff', { emissive: '#7898a8' });
  for (const [z, x0, x1, top] of [[-27, -5.6, -0.8], [-11.5, -5.6, -0.8], [-9, 10.4, 14.4, pathH(-9) - 1.45], [7, 10.2, 14.4]]) {
    const path = face(z, x0, x1, top ?? at(x0, z).y + 0.06).map((p) => [p[0] + 0.18, p[1] + 0.05]);
    const v = []; for (let i = 0; i + 1 < path.length; i++) { const w0 = 0.14 + i * 0.022, w1 = w0 + 0.022, [a, b] = [path[i], path[i + 1]]; v.push(a[0], a[1], z - w0, b[0], b[1], z - w1, b[0], b[1], z + w1, a[0], a[1], z - w0, b[0], b[1], z + w1, a[0], a[1], z + w0); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wg.computeVertexNormals();
    const o = new THREE.Mesh(wg, fall); o.userData.fx = true; group.add(o);
    const drops = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), white); m.userData = { fx: true, o: i / 7 }; group.add(m); return m; });
    anim.push((t) => { for (const m of drops) { const u = (m.userData.o + t * 0.55) % 1 * (path.length - 1), i = Math.floor(u), f = u - i; m.position.set(lerp(path[i][0], path[i + 1][0], f) + 0.08, lerp(path[i][1], path[i + 1][1], f), z + Math.sin(m.userData.o * 40) * 0.14); } });
  }
}

// ---- 縁。場所ごとに柵の姿を変える ----
function fences(rails) {
  const L = [], R = rng(31);
  for (const r of rails) {
    const [cx, cy, cz] = r.c, ux = r.u[0] * r.e[0], uy = r.u[1] * r.e[0], uz = r.u[2] * r.e[0], h = r.e[1];
    const a = [cx - ux, cy - uy - h, cz - uz], b = [cx + ux, cy + uy - h, cz + uz], len = r.e[0] * 2;
    const up = (p, dy) => [p[0], p[1] + dy, p[2]], lerp3 = (t) => a.map((v, i) => lerp(v, b[i], t));
    const bridge = cx > -5.1 && cx < 5.1 && cz < -17 && cz > -21, rocky = cx > 5 && cx < 10.5 && cz > -17.5 && cz < -3, village = cx > 25.5 && cz > 15, forest = cx > 19.5 && cz > -3.5 && !village;
    const n = Math.max(1, Math.round(len / (rocky ? 0.55 : village ? 0.5 : 1.4)));
    if (rocky) for (let i = 0; i < n; i++) { const p = lerp3((i + 0.5) / n); part(L, new THREE.IcosahedronGeometry(1, 0), ['#8a857c', '#a49c8c', '#6f6a64', '#938570'][Math.floor(R() * 4)], up(p, 0.02 + R() * 0.08), [0.24 + R() * 0.1, 0.17 + R() * 0.2, 0.22 + R() * 0.08], [R() * 0.5, R() * 6, R() * 0.5]); }
    else if (village) {
      for (let i = 0; i < n; i++) { const p = lerp3((i + 0.5) / n); part(L, BOX(), i % 2 ? '#b0a69a' : '#c2b8aa', up(p, 0.12), [r.u[0] ? len / n - 0.03 : 0.24, 0.24, r.u[0] ? 0.24 : len / n - 0.03]); if (i % 2) { part(L, SPHERE(8, 6), '#4a8a3a', up(p, 0.27), [0.14, 0.09, 0.14]); part(L, SPHERE(8, 6), PETALS[i % 4], up(p, 0.34), 0.07); } }
    } else {
      for (let i = 0; i <= n; i++) {
        const p = lerp3(i / n);
        part(L, CYL(0.8, 1, 8), forest ? '#7a5636' : '#8a6a48', up(p, 0.24), [0.075, 0.5 + (bridge ? 0.14 : 0), 0.075]);
        part(L, SPHERE(8, 5), '#c8a878', up(p, 0.5 + (bridge ? 0.07 : 0)), [0.075, 0.035, 0.075]);
      }
      if (bridge) { for (let i = 0; i < n * 2; i++) { const s0 = i / (n * 2), s1 = (i + 1) / (n * 2), dip = (s) => 0.5 - 0.16 * Math.sin(Math.PI * (s * n % 1)); rod(L, up(lerp3(s0), dip(s0)), up(lerp3(s1), dip(s1)), 0.035, '#d8c89a', 5); } rod(L, up(a, 0.18), up(b, 0.18), 0.03, '#b8a47a', 5); }
      else if (forest) { rod(L, up(a, 0.22), up(b, 0.22), 0.11, '#8a5f3a', 8); rod(L, up(a, 0.42), up(b, 0.4), 0.05, '#9a7048'); }
      else { rod(L, up(a, 0.4), up(b, 0.34), 0.048, '#a88860'); rod(L, up(a, 0.2), up(b, 0.24), 0.048, '#977650'); }
    }
  }
  return L.length ? solid(L) : new THREE.Group();
}

// ---- 時間の移り変わり ----
const PHASE = [
  { sky: ['#5b92d8', '#aed0f0', '#e8f2f8'], sun: '#f6f6ff', power: 2.2, haze: '#cfe2f0', near: 12, far: 70, env: 0.7, bloom: 0.4, at: [-18, 20, 22] },
  { sky: ['#2f78cc', '#86c0f0', '#dcf0fa'], sun: '#fff8ee', power: 2.7, haze: '#c4dcf4', near: 20, far: 130, env: 0.65, bloom: 0.32, at: [-12, 30, 22] },
  { sky: ['#4f8ccc', '#a8ccea', '#fff0c8'], sun: '#ffe4a8', power: 2.8, haze: '#f8e8b4', near: 22, far: 120, env: 0.7, bloom: 0.55, at: [-22, 24, 14] },
  { sky: ['#45548f', '#e58a88', '#ffc98e'], sun: '#ffa478', power: 2.3, haze: '#dc9ca4', near: 18, far: 130, env: 0.6, bloom: 0.5, at: [6, 13, 30] },
];
const phaseOf = (b) => { const s = b.x + b.z; return s < -40 ? 0 : s < 12 ? 1 : s < 42 ? 2 : 3; };
function paintSky(g, W, H, sky) {
  const gr = g.createLinearGradient(0, 0, 0, H); sky.forEach((c, i) => gr.addColorStop(i * 0.3, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const R = rng(5);
  for (let i = 0; i < 90; i++) {
    const x = R() * W, y = H * (0.04 + R() * 0.3), r = 40 + R() * 120, k = g.createRadialGradient(0, 0, 0, 0, 0, r);
    k.addColorStop(0, 'rgba(255,250,240,.22)'); k.addColorStop(1, 'rgba(255,250,240,0)');
    g.save(); g.translate(x, y); g.scale(1, 0.28); g.fillStyle = k; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  }
}
const puffTex = () => canvasTex(128, (g, s) => { const k = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,255,255,.9)'); k.addColorStop(0.5, 'rgba(255,255,255,.45)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); });

let G = null;
const eye = V3(0, 0, 0);
const START = V3(-31, 12, -30.5);

function build(kit) {
  const { lv, anim, group } = kit, R = rng(77), at = makeGround(lv), y = (x, z) => at(x, z).y;
  group.add(terrain(at, lv));
  G.back = backdrop(); G.far = valley(G.back); group.add(G.back, G.far);
  crags(at, group, anim);

  const free = (x, z, gap) => { const a = at(x, z); return a.near > gap && a.gorge < 0.5 ? a : null; };
  const scatter = (n, gap, ok) => { const out = []; for (let k = 0; k < n * 40 && out.length < n; k++) { const x = -56 + R() * 112, z = -56 + R() * 112, a = free(x, z, gap); if (a && (!ok || ok(x, z, a))) out.push([x, a.y, z]); } return out; };
  // 道の手前（x+z が大きい側）には高い木を置かない
  const behind = (x, z, a) => a.near > 4.5 || at(x - 3, z - 3).near > a.near;
  const village = (x, z) => x > 18 && z > 12 && x < 48 && z < 50;
  const larch = scatter(140, 1.8, (x, z, a) => behind(x, z, a) && !village(x, z) && x + z > -12 && x + z < 48 && fbm(x * 0.09, z * 0.09) > 0.38);
  // 森の区画は道の両脇を厚くする
  for (let i = 0; i < 50; i++) { const z = 1 + R() * 17, x = R() < 0.6 ? 20 - R() * 5 : 26.5 + R() * 6, a = at(x, z); if (a.near > 0.6 && a.gorge < 0.5 && (x < 21 || a.near > 1.4)) larch.push([x, a.y, z]); }
  group.add(instances(conifer(['#e8b032', '#f2c440', '#d9962c'], 4), larch.map((p) => [p[0], p[1] - 0.15, p[2], 0.75 + R() * 0.65, R() * 6]), { roughness: 0.9, emissive: '#4a3000' }));
  const firs = scatter(140, 2.6, (x, z, a) => behind(x, z, a) && !village(x, z) && (x + z < -12 || Math.abs(x - z) > 34) && fbm(x * 0.07 + 9, z * 0.07) > 0.52);
  group.add(instances(conifer(['#2f5a48', '#3a6a4e', '#28503f'], 8), firs.map((p) => [p[0], p[1] - 0.15, p[2], 0.8 + R() * 0.8, R() * 6]), { roughness: 0.9 }, false));
  const tufts = scatter(300, 0.25).concat(scatter(420, 0.2, (x, z, a) => a.near < 2.4));
  const TUFT = ['#e2c65a', '#b8b048', '#8fa844', '#7f9c40', '#c89a40'];
  group.add(instances(tuft(3), tufts.map((p, i) => [p[0], p[1] - 0.03, p[2], 0.7 + R() * 0.7, R() * 6, TUFT[Math.floor(fbm(p[0] * 0.2, p[2] * 0.2) * 9 + i % 2) % 5]]), { roughness: 0.95 }, false));
  group.add(instances(rock(2), scatter(80, 0.7).map((p) => [p[0], p[1], p[2], 0.14 + R() ** 3 * 0.9, R() * 6]), { roughness: 0.95 }, false));
  const blooms = [];
  part(blooms, new THREE.CircleGeometry(0.09, 6), '#ffffff', [0, 0.11, 0], 1, [-Math.PI / 2, 0, 0]);
  part(blooms, new THREE.CircleGeometry(0.032, 5), '#ffd23f', [0, 0.115, 0], 1, [-Math.PI / 2, 0, 0]);
  // 谷の外の斜面は近くに大きく映るので、木と岩と草を足す
  const patch = (n, gap) => { const out = []; for (let k = 0; k < n * 30 && out.length < n; k++) { const x = 11.5 + R() * 22, z = -28 + R() * 23.5, a = at(x, z); if (a.near > gap && Math.abs(x - 15) > 1.7) out.push([x, a.y, z]); } return out; };
  group.add(instances(conifer(['#2f5a48', '#3a6a4e', '#4a7a50'], 12), patch(52, 1.6).map((p) => [p[0], p[1] - 0.15, p[2], 0.6 + R() * 0.8, R() * 6]), { roughness: 0.9 }, false));
  group.add(instances(rock(5), patch(26, 0.8).map((p) => [p[0], p[1], p[2], 0.25 + R() ** 2 * 0.9, R() * 6]), { roughness: 0.95 }, false));
  group.add(instances(tuft(3), patch(200, 0.3).map((p, i) => [p[0], p[1] - 0.03, p[2], 0.9 + R() * 0.9, R() * 6, TUFT[i % 5]]), { roughness: 0.95 }, false));
  group.add(instances(join(blooms), scatter(200, 0.3, (x, z, a) => a.near < 3).map((p, i) => [p[0], p[1], p[2], 0.8 + R() * 0.6, R() * 6, PETALS[i % PETALS.length]]), {}, false));

  // ---- 水 ----
  const water = std('#4f9ea8', { transparent: true, opacity: 0.74, roughness: 0.16, metalness: 0.25, emissive: '#082a34' });
  const foam = std('#e8fbff', { transparent: true, opacity: 0.8, emissive: '#406a70' });
  const flecks = [];
  const stream = (x, z0, z1, w, level) => {
    const n = 44, g = new THREE.PlaneGeometry(w, z1 - z0, 4, n), a = g.attributes.position;
    g.rotateX(-Math.PI / 2);
    for (let i = 0; i < a.count; i++) { const zz = a.getZ(i) + (z0 + z1) / 2, wob = Math.sin(zz * 0.45) * 0.5; a.setXYZ(i, a.getX(i) + x + wob, level(zz), zz); }
    g.computeVertexNormals(); const o = new THREE.Mesh(g, water); o.userData.fx = true; o.receiveShadow = true; group.add(o);
    for (let i = 0; i < (z1 - z0) * 1.6; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.5 + R() * 0.6), foam); f.rotation.x = -Math.PI / 2; f.userData = { fx: true, x, z0, len: z1 - z0, off: R() * (z1 - z0), dx: (R() - 0.5) * w * 0.8, level }; group.add(f); flecks.push(f); }
  };
  stream(0, -38, -2, 3.6, (z) => y(Math.sin(z * 0.45) * 0.5, z) + 0.45);
  stream(15, -16, 14, 3.4, (z) => y(15 + Math.sin(z * 0.45) * 0.5, z) + 0.45);
  stream(25.5, 11, 33, 1.7, (z) => y(25.5 + Math.sin(z * 0.45) * 0.5, z) + 0.35);
  anim.push((t) => { for (const f of flecks) { const u = f.userData, zz = u.z0 + (u.off + t * 2.2) % u.len; f.position.set(u.x + u.dx + Math.sin(zz * 0.45) * 0.5, u.level(zz) + 0.03, zz); } });

  // ---- 丸太の水路の水と口 ----
  const trough = lv.sheets.find((s) => s.skin === 'flume');
  if (trough) {
    const line = trough.line, n = 80, P = [], I = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = line(u), a = line(u - 0.01), b = line(u + 0.01), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, w = 0.5; P.push(p[0] - dz / l * w, p[1] + p[5] * w * w + 0.025, p[2] + dx / l * w, p[0] + dz / l * w, p[1] + p[5] * w * w + 0.025, p[2] - dx / l * w); }
    for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const o = new THREE.Mesh(g, std('#8fe0e8', { transparent: true, opacity: 0.5, roughness: 0.1, emissive: '#1a5a66', side: THREE.DoubleSide })); o.userData.fx = true; group.add(o);
    const drops = []; for (let i = 0; i < 46; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.3), foam); d.rotation.x = -Math.PI / 2; d.userData = { fx: true, o: R(), e: (R() - 0.5) * 0.8 }; group.add(d); drops.push(d); }
    anim.push((t) => { for (const d of drops) { const u = (d.userData.o + t * 0.12) % 1, p = line(u), a = line(u + 0.01), dx = a[0] - p[0], dz = a[2] - p[2], l = Math.hypot(dx, dz) || 1, e = d.userData.e; d.position.set(p[0] - dz / l * e, p[1] + p[5] * e * e + 0.05, p[2] + dx / l * e); d.rotation.z = Math.atan2(dx, dz); } });
    // 丸太のふちの丸み
    const rim = [];
    for (const k of [-1, 1]) for (let i = 0; i < 44; i++) {
      const at2 = (u) => { const p = line(u), a = line(u - 0.01), b = line(u + 0.01), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, e = k * p[3]; return [p[0] - dz / l * e, p[1] + p[5] * e * e + 0.02, p[2] + dx / l * e]; };
      rod(rim, at2(i / 44), at2((i + 1) / 44), 0.13, i % 7 === 0 ? '#6a4426' : '#9a6a3e', 8);
    }
    // 水路を支える丸太の脚
    for (let i = 2; i < 12; i += 2) { const p = line(i / 12), gy = y(p[0], p[2]); for (const k of [-0.8, 0.8]) rod(rim, [p[0] + k, gy - 0.3, p[2] - k * 0.3], [p[0] + k * 0.5, p[1] - 0.15, p[2]], 0.11, '#7a5434', 7); }
    group.add(solid(rim, {}, false));
  }

  // ---- 建物 ----
  const town = [];
  chalet(town, -33.5, 12, -36.8, 0.15, 3.6, 2.4, 2, 2);
  chalet(town, -40, y(-40, -27), -27, 0.9, 2.6, 2, 1.7, 3);
  for (const [x, z, yaw, w, s] of [[14.5, 19, 0.5, 2.8, 4], [38.5, 18, -0.9, 3.4, 5], [39, 25.5, -1.5, 3, 6], [23.5, 25, 1.4, 3.2, 7], [22, 33, 1.2, 3, 8], [39.5, 35, -1.3, 3.2, 9], [21, 41, 1.0, 2.6, 10], [42, 29, -1.1, 2.4, 11], [33, 12, 0.1, 2.6, 12], [-30, 30, 0.6, 2.4, 13]]) {
    chalet(town, x, Math.max(y(x, z), -0.5) - 0.05, z, yaw, w, 2.3, 1.9, s);
  }
  group.add(solid(town));

  // ---- 牧場の小物：チーズの棚、たきぎ、水おけ ----
  const props = [];
  const wheel = (x, yy, z, r, flat = true) => { part(props, CYL(1, 1, 20), '#e8b24a', [x, yy, z], [r, r * 0.45, r], flat ? [0, 0, 0] : [Math.PI / 2, 0, 0]); part(props, new THREE.TorusGeometry(1, 0.1, 6, 24), '#c98a2c', [x, yy, z], [r, r, r], flat ? [Math.PI / 2, 0, 0] : [0, 0, 0]); };
  for (const [dx, dy] of [[0, 0], [0, 0.34], [0, 0.68], [1, 0], [1, 0.34], [-0.95, 0]]) wheel(-27.6 + dx * 0.9, 12.18 + dy, -34.4, 0.42);
  for (let i = 0; i < 5; i++) wheel(-23.8 + i * 1.3, 12.55, -33.5, 0.5, false);
  rod(props, [-24.6, 12.02, -33.5], [-18, 12.02, -33.5], 0.09, '#7a5434');
  for (let i = 0; i < 22; i++) rod(props, [-35.6, 12.12 + (i % 4) * 0.19, -33.8 + Math.floor(i / 4) * 0.22], [-34.8, 12.12 + (i % 4) * 0.19, -33.8 + Math.floor(i / 4) * 0.22], 0.095, i % 2 ? '#9a6a42' : '#7a5232', 8);
  part(props, BOX(), '#8a5f3a', [-34, 12.24, -27.2], [1.4, 0.4, 0.55]); part(props, BOX(), '#8fd8e0', [-34, 12.45, -27.2], [1.26, 0.02, 0.42]);
  // 村の広場の花の柱と、ひも飾り
  for (const [x, z] of [[26.6, 31.6], [36.4, 31.6], [26.6, 39.5]]) {
    rod(props, [x, 0, z], [x, 2.6, z], 0.09, '#8a5f3a'); for (let i = 0; i < 12; i++) flower(props, x + Math.cos(i) * 0.2, 2.6 + Math.sin(i * 2) * 0.16, z + Math.sin(i) * 0.2, 0.11, PETALS[i % 6], [-0.5, 0.7, 0]);
  }
  for (const [a, b] of [[[26.6, 2.5, 31.6], [36.4, 2.5, 31.6]], [[26.6, 2.5, 31.6], [26.6, 2.5, 39.5]]]) {
    const pt = (s) => [lerp(a[0], b[0], s), a[1] - Math.sin(Math.PI * s) * 0.45, lerp(a[2], b[2], s)];
    for (let i = 0; i < 18; i++) { rod(props, pt(i / 18), pt((i + 1) / 18), 0.015, '#f0e8d8', 4); part(props, CONE(3), PETALS[i % 7], [pt((i + 0.5) / 18)[0], pt((i + 0.5) / 18)[1] - 0.13, pt((i + 0.5) / 18)[2]], [0.11, 0.22, 0.025], [Math.PI, b[0] === a[0] ? Math.PI / 2 : 0, 0]); }
  }
  // 広場の石のもよう
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; part(props, BOX(), i % 2 ? '#f0e0c0' : '#b0603c', [31.5 + Math.cos(a) * 2.1, 0.012, 37.5 + Math.sin(a) * 2.1], [0.5, 0.01, 0.22], [0, -a + Math.PI / 2, 0]); }
  group.add(solid(props, {}, false));

  // ---- 人びと ----
  const folk = [], R2 = rng(5);
  const dress = ['#c8384a', '#2f62a8', '#3a7a4a', '#7a4a8a', '#c8702c'];
  const people = [[28.2, 22.2, 2.6], [35.2, 22.3, -2.4], [28.3, 26, 1.6], [28.2, 29.4, 1.4], [34.8, 25, -1.6], [34.7, 29.6, -1.4], [25.3, 33, 1.3], [25.2, 35.5, 1.2], [25.4, 38, 1.9], [37.7, 33, -1.5], [37.8, 36, -1.6], [37.6, 39, -2], [28, 30.3, 0.6], [35.6, 30.4, -0.6]];
  people.forEach(([x, z, yaw], i) => {
    const gy = x > 25.9 && x < 37.1 && z > 16 && z < 41 ? 0 : Math.max(y(x, z), 0);
    person(folk, x, gy, z, yaw, { coat: dress[(i + 2) % 5], skirt: i % 2 ? dress[i % 5] : null, hair: ['#5a3820', '#c89048', '#2a2020', '#d8d0c8'][i % 4], hat: i % 2 ? null : ['#3a4a32', '#4a3828'][(i / 2) % 2], wave: i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 0, s: i % 5 === 3 ? 0.72 : 0.95 + R2() * 0.12 });
  });
  group.add(solid(folk, {}, false));

  // ---- 牛の列 ----
  const herd = [];
  const stand = (kind, o, x, yy, z, yaw, s = 1) => { const c = cow(kind, o); c.position.set(x, yy, z); c.rotation.y = yaw; c.scale.setScalar(s); c.traverse((o) => { o.castShadow = false; }); group.add(c); herd.push(c); return c; };
  // 先頭の牛。はじめは玉のすぐ横でこちらを向く
  const lead = stand('brown', { crown: 2, seed: 2 }, -29.6, 12, -32.2, 0.72, 1.15);
  stand('black', { crown: 1, seed: 3 }, -32.6, 12, -32.6, 0.9);
  stand('red', { seed: 5 }, -34, 12, -30.4, 1.4);
  stand('pied', { seed: 8 }, -27, 12, -34, 0.3, 0.95);
  stand('brown', { calf: true, seed: 9 }, -33.6, 12, -28.4, 2.2, 0.66);
  stand('pied', { seed: 4 }, -40, y(-40, -33), -33, 0.4);
  stand('red', { crown: 1, seed: 6 }, -12, y(-12, -34), -34, 1.6);
  stand('black', { seed: 7 }, 3.6 + 6, y(9.6, -23), -23, -1.2);
  stand('brown', { seed: 12 }, -9.5, y(-9.5, -15), -15, 0.4);
  stand('red', { seed: 15 }, 4, y(4, -8) , -8, 0.8);
  stand('black', { crown: 1, seed: 16 }, 18.4, y(18.4, -5), -5, 0.5);
  // 広場で迎えられる牛たち。ゴールすると玉の後ろに集まる。[後ろへ, 右へ] は画面の向き
  G.welcome = [
    [stand('brown', { crown: 2, seed: 2 }, 28.2, 0, 34.2, 0.95, 1.15), 3.0, -0.9],
    [stand('black', { crown: 1, seed: 3 }, 34.6, 0, 33, -0.2), 2.4, 1.9],
    [stand('red', { crown: 1, seed: 21 }, 28, 0, 38.6, 1.5), 1.6, -3.4],
    [stand('pied', { crown: 1, seed: 22 }, 35.4, 0, 36.6, -0.7), 4.6, 1.2],
    [stand('brown', { calf: true, seed: 23 }, 36.2, 0, 40.2, -0.8, 0.66), 1.0, 3.2],
  ].map(([c, back, right]) => ({ c, back, right, home: c.position.clone(), yaw: c.rotation.y }));
  // 橋の向こうの尾根を、列になって下りる牛
  const walkers = [];
  for (let i = 0; i < 4; i++) walkers.push(stand(['brown', 'red', 'black', 'pied'][i], { crown: i === 0 ? 1 : 0, seed: 30 + i }, 0, 0, 0, 0, 0.9));
  const trail = [[-20, -14], [-12, -13], [-8, -8], [-2, -5], [1, 1], [8, 5], [13, 10], [19, 14]];
  const along = (s) => { const i = Math.min(trail.length - 2, Math.floor(s * (trail.length - 1))), k = s * (trail.length - 1) - i; return [lerp(trail[i][0], trail[i + 1][0], k), lerp(trail[i][1], trail[i + 1][1], k)]; };
  anim.push((t) => {
    walkers.forEach((c, i) => {
      const s = (t * 0.012 + i * 0.07) % 0.98, [x, z] = along(s), [nx, nz] = along(Math.min(0.999, s + 0.02));
      c.position.set(x, Math.max(y(x, z), -1) + Math.abs(Math.sin(t * 4 + i)) * 0.05, z); c.rotation.y = Math.atan2(nx - x, nz - z);
    });
    herd.forEach((c, i) => { const h = c.userData.head; h.rotation.x = Math.sin(t * 1.3 + i * 1.7) * 0.07; h.rotation.z = Math.sin(t * 0.8 + i) * 0.06; });
  });
  G.lead = lead;

  // ---- かくれた遊び ----
  // 岩場のマーモット。玉が近づくと立ち上がる
  const marmot = (x, z) => {
    const L = []; part(L, SPHERE(12, 10), '#a87a4a', [0, 0.28, 0], [0.2, 0.3, 0.18]); part(L, SPHERE(12, 10), '#e8cfa0', [0, 0.24, 0.1], [0.12, 0.2, 0.1]); part(L, SPHERE(12, 10), '#a87a4a', [0, 0.62, 0.02], 0.15);
    for (const k of [-1, 1]) { part(L, SPHERE(6, 5), '#a87a4a', [k * 0.11, 0.76, 0], 0.045); part(L, SPHERE(6, 5), '#1a1210', [k * 0.06, 0.65, 0.14], 0.025); rod(L, [k * 0.13, 0.42, 0.06], [k * 0.05, 0.36, 0.18], 0.035, '#8a5f38'); }
    part(L, SPHERE(6, 5), '#3a2418', [0, 0.59, 0.165], 0.028);
    const o = solid(L); o.position.set(x, y(x, z), z); o.rotation.y = 0.8; group.add(o);
    anim.push((t, w) => { const near = Math.hypot(w.ball.x - x, w.ball.z - z) < 5.5; o.scale.y += ((near ? 1.15 : 0.45) - o.scale.y) * 0.12; });
  };
  marmot(10.4, -11); marmot(4.9, -6); marmot(-10.5, -23);
  // 屋根のヤギが花をもぐもぐ、チーズの上の猫、大きなチーズを抱える子
  const gag = [];
  const goat = [];
  part(goat, SPHERE(14, 10), '#f4efe4', [0, 0.42, 0], [0.2, 0.22, 0.34]); for (const [a, b] of [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.2], [0.1, -0.2]]) rod(goat, [a, 0.35, b], [a, 0, b], 0.038, '#d8d0c0');
  const gh = [];
  part(gh, SPHERE(12, 10), '#f4efe4', [0, 0, 0.04], [0.14, 0.14, 0.2]); for (const k of [-1, 1]) { part(gh, SPHERE(6, 5), '#1a1210', [k * 0.09, 0.05, 0.17], 0.028); part(gh, CONE(7), '#a89878', [k * 0.07, 0.19, -0.02], [0.035, 0.2, 0.035], [-0.5, 0, -k * 0.2]); part(gh, SPHERE(8, 5), '#e0d8c8', [k * 0.17, 0.05, 0], [0.09, 0.035, 0.03]); }
  flower(gh, 0.05, -0.08, 0.23, 0.08, '#ff8fb0'); part(gh, CONE(6), '#d8d0c0', [0, -0.17, 0.1], [0.04, 0.12, 0.04], [Math.PI, 0, 0]);
  const gm = solid(goat), ghm = solid(gh); ghm.position.set(0, 0.68, 0.34); gm.add(ghm); gm.position.set(-34.6, 14.62, -36); gm.rotation.y = 0.7; group.add(gm);
  anim.push((t) => { ghm.rotation.x = Math.sin(t * 2) * 0.12; ghm.position.y = 0.68 + Math.abs(Math.sin(t * 7)) * 0.015; });
  part(gag, SPHERE(12, 10), '#e8913a', [-27.6, 13.16, -34.4], [0.3, 0.15, 0.22]); part(gag, SPHERE(12, 10), '#e8913a', [-27.32, 13.22, -34.3], 0.14);
  for (const k of [-1, 1]) part(gag, CONE(4), '#c86a24', [-27.32 + k * 0.08, 13.37, -34.3], [0.055, 0.1, 0.04]);
  for (const k of [-1, 1]) rod(gag, [-27.34 + k * 0.05, 13.24, -34.17], [-27.26 + k * 0.05, 13.22, -34.17], 0.01, '#3a2010', 4);
  rod(gag, [-27.85, 13.12, -34.3], [-27.6, 13.08, -34.05], 0.045, '#e8913a');
  person(gag, 27.9, 0, 32.4, 0.9, { coat: '#3a7a4a', hair: '#c89048', s: 0.75 });
  part(gag, CYL(1, 1, 3), '#f2c04a', [28.18, 0.55, 32.66], [0.34, 0.2, 0.34], [0, 0.9, 0]); // くさび形に切ったチーズ
  for (const [hx, hz] of [[0.02, 0.08], [-0.1, -0.02], [0.1, -0.08]]) part(gag, SPHERE(8, 6), '#c8902a', [28.18 + hx, 0.65, 32.66 + hz], [0.045, 0.015, 0.045]);
  group.add(solid(gag));

  // ---- 朝霧と、からまつの森の霧 ----
  const tex = puffTex();
  const cloud = (n, x0, x1, z0, z1, lift, size, opacity) => {
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity, color: '#f6f8f6' }), list = [];
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(m), x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); s.userData = { fx: true, x, z, y: y(x, z) + lift + R() * 0.8, p: R() * 6 }; s.scale.set(size * (1 + R()), size * (0.45 + R() * 0.3), 1); s.position.set(x, s.userData.y, z); group.add(s); list.push(s); }
    return { m, list, opacity };
  };
  G.morning = cloud(34, -52, -10, -52, -12, -1.4, 6, 0.6);
  G.fog = cloud(30, 19, 28, 2, 16, 0.9, 3.0, 0.4);
  for (const c of [G.morning, G.fog]) anim.push((t) => { for (const s of c.list) s.position.x = s.userData.x + Math.sin(t * 0.22 + s.userData.p) * 1.4; });
  // からまつの森に差す光の筋
  const beam = canvasTex(128, (g, s) => { const k = g.createLinearGradient(0, 0, s, 0); k.addColorStop(0.1, 'rgba(255,255,255,0)'); k.addColorStop(0.5, 'rgba(255,255,255,1)'); k.addColorStop(0.9, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.4, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, s, s); });
  G.shaft = new THREE.SpriteMaterial({ map: beam, color: '#ffe59a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, rotation: -0.55, opacity: 0, fog: false });
  for (const [x, z, w] of [[18, 1, 1.6], [17, 7, 2.4], [20, 10, 1.1], [27, 3, 1.4], [19, 15, 1.8], [28, 9, 1], [16, 20, 2]]) { const sp = new THREE.Sprite(G.shaft); sp.userData.fx = true; sp.position.set(x, 8, z); sp.scale.set(w, 13, 1); group.add(sp); }

  // 長い木の笛を吹く人
  const horn = [];
  person(horn, 18.7, y(18.7, 0.5), 0.5, 1.0, { coat: '#b83a30', hair: '#5a3820', hat: '#3a2a20', s: 1.25 });
  const mouth = [19.0, y(18.7, 0.5) + 1.3, 0.7], bend = [20.1, y(20, 2.6) + 0.14, 2.4], bell = [20.25, bend[1] + 0.34, 2.75];
  rod(horn, mouth, bend, 0.07, '#b07a44', 10); rod(horn, bend, bell, 0.13, '#b07a44', 10);
  part(horn, CYL(1.8, 1, 14, true), '#9a6434', bell, [0.14, 0.2, 0.14], [0.7, 0, -0.2]);
  for (const k of [0.3, 0.6, 0.9]) part(horn, SPHERE(10, 8), '#5a3a20', mouth.map((v, i) => lerp(v, bend[i], k)), 0.095);
  group.add(solid(horn));
  const rings = [];
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40), new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, depthWrite: false })); r.userData.fx = true; r.position.set(bell[0] + 0.2, bell[1] + 0.3, bell[2] + 0.4); r.rotation.y = 0.45; r.visible = false; group.add(r); rings.push(r); }
  anim.push((t, w) => {
    const b = w.ball;
    if (w.checkIndex < 4) G.hornAt = null; else if (G.hornAt === null) G.hornAt = t;
    const age = G.hornAt === null ? -1 : t - G.hornAt;
    rings.forEach((r, i) => { const a = age - i * 0.3; r.visible = a > 0 && a < 1.8; if (r.visible) { r.scale.setScalar(0.3 + a * 2.4); r.material.opacity = 0.9 * (1 - a / 1.8); } });
    const gone = age < 0 ? 0 : smooth(0.3, 2.6, age);
    G.fog.m.opacity = G.fog.opacity * (1 - gone) * smooth(8, 16, b.x);
    for (const s of G.fog.list) { s.visible = G.fog.m.opacity > 0.02; s.position.z = s.userData.z - gone * 5; }
  });
}

function mover(m, kit) {
  const { anim } = kit, g = new THREE.Group(), L = [];
  const follow = (f) => anim.push((t, w) => { g.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); f?.(t, w); });
  if (m.skin === 'cheese') {
    const wheel = [];
    part(wheel, CYL(1, 1, 28), '#f0bc50', [0, 0, 0], [0.5, 0.66, 0.5], [0, 0, Math.PI / 2]);
    for (const k of [-1, 1]) {
      part(wheel, new THREE.TorusGeometry(0.46, 0.055, 8, 32), '#c8862a', [k * 0.33, 0, 0], 1, [0, Math.PI / 2, 0]);
      for (const [a, b, r] of [[0.2, 0.1, 0.08], [-0.18, -0.15, 0.06], [-0.05, 0.25, 0.05], [0.1, -0.25, 0.04]]) part(wheel, SPHERE(8, 6), '#c98f2e', [k * 0.335, a, b], [0.02, r, r]);
    }
    const o = solid(wheel, { roughness: 0.5 }); o.position.y = 0.5; g.add(o); follow(() => { o.rotation.x = m.pz / 0.5; });
    return g;
  }
  if (m.skin === 'calf') {
    const c = cow(['brown', 'pied', 'red'][Math.abs(Math.round(m.z ?? m.a[2])) % 3], { calf: true, seed: Math.abs(Math.round(m.a[2])) + 2 }); c.scale.setScalar(0.62); g.add(c);
    let yaw = Math.sign(m.b[0] - m.a[0]) * Math.PI / 2, last = 0;
    follow((t) => { const dx = m.px - last; last = m.px; if (Math.abs(dx) > 0.004) yaw = Math.sign(dx) * Math.PI / 2; c.rotation.y += (yaw - c.rotation.y) * 0.2; c.position.y = Math.abs(dx) > 0.004 ? Math.abs(Math.sin(t * 11)) * 0.07 : 0; });
    return g;
  }
  if (m.skin === 'stump') {
    part(L, CYL(0.82, 1, 16), '#7a5232', [0, 0.28, 0], [0.34, 0.56, 0.34]); part(L, CYL(1, 1, 16), '#d8b078', [0, 0.565, 0], [0.28, 0.02, 0.28]);
    for (const r of [0.09, 0.19]) part(L, new THREE.TorusGeometry(r, 0.008, 4, 20), '#9a7048', [0, 0.578, 0], 1, [Math.PI / 2, 0, 0]);
    for (const [a, b, s] of [[0.3, 0.14, 1], [0.16, 0.32, 0.7]]) { part(L, CYL(1, 1, 8), '#f4ead8', [a, 0.14 * s, b], [0.045 * s, 0.28 * s, 0.045 * s]); part(L, new THREE.SphereGeometry(1, 12, 8, 0, 7, 0, 1.6), '#d83a2a', [a, 0.27 * s, b], 0.14 * s); for (let i = 0; i < 5; i++) part(L, SPHERE(5, 4), '#ffffff', [a + Math.cos(i * 1.3) * 0.09 * s, 0.36 * s, b + Math.sin(i * 1.3) * 0.09 * s], 0.022 * s); }
    g.add(solid(L)); follow(); return g;
  }
  if (m.type === 'hammer') {
    const swing = new THREE.Group(), S = [];
    rod(S, [0, 0, 0], [0, -m.len + 0.4, 0], 0.06, '#8a3a2a');
    bellShape(S, [0, -m.len - 0.02, 0], 0.72);
    for (let i = 0; i < 10; i++) flower(S, Math.cos(i / 10 * 6.283) * 0.3, -m.len + 0.45, Math.sin(i / 10 * 6.283) * 0.26, 0.11, PETALS[i % 6], [0, -i / 10 * 6.283 + Math.PI / 2, 0]);
    swing.add(solid(S, { roughness: 0.35, metalness: 0.45 })); swing.position.set(m.x, m.y, m.z); g.add(swing);
    const floor = m.y - m.len - 0.4 - 0.05;
    for (const k of [-2.5, 2.5]) { rod(L, [m.x + k, floor - 1.2, m.z], [m.x + k * 0.94, m.y + 0.25, m.z], 0.15, '#7a5232', 9); part(L, CONE(8), '#5a3a24', [m.x + k * 0.94, m.y + 0.42, m.z], [0.2, 0.24, 0.2]); }
    rod(L, [m.x - 2.6, m.y + 0.06, m.z], [m.x + 2.6, m.y + 0.06, m.z], 0.13, '#9a6a42', 9);
    g.add(solid(L)); anim.push(() => { swing.rotation.z = m.th; }); return g;
  }
  if (m.type === 'striker') {
    const swing = new THREE.Group(), S = [];
    rod(S, [0, 0, 0], [0, -1.15, 0], 0.07, '#8a3a2a'); bellShape(S, [0, -1.55, 0], 0.8);
    swing.add(solid(S, { roughness: 0.35, metalness: 0.45 })); swing.position.set(m.x - 1.25, m.y + 2.25, m.z); g.add(swing);
    for (const k of [-1.3, 1.3]) { rod(L, [m.x - 1.25, m.y - 0.3, m.z + k], [m.x - 1.25, m.y + 2.35, m.z + k * 0.9], 0.14, '#7a5232', 9); for (let i = 0; i < 6; i++) flower(L, m.x - 1.25 + 0.16, m.y + 0.6 + i * 0.3, m.z + k * (1 - i * 0.014), 0.1, PETALS[i % 5], [0, Math.PI / 2, 0]); }
    rod(L, [m.x - 1.25, m.y + 2.3, m.z - 1.35], [m.x - 1.25, m.y + 2.3, m.z + 1.35], 0.12, '#9a6a42', 9);
    for (let i = 0; i < 3; i++) part(L, new THREE.ConeGeometry(1, 1, 3), '#ffd23f', [m.x - 0.15 + i * 0.42, m.y + 0.015, m.z], [0.3, 0.02, 0.24], [0, Math.PI / 2, 0]);
    g.add(solid(L));
    anim.push((t, w) => { const a = w.t - m.hit; swing.rotation.z = a < 0 || a > 2 ? Math.sin(t * 1.4) * 0.06 - 0.12 : a < 0.22 ? lerp(-0.12, -0.9, a / 0.22) : a < 0.36 ? lerp(-0.9, 0.95, (a - 0.22) / 0.14) : Math.cos((a - 0.36) * 7) * 0.95 * Math.exp(-(a - 0.36) * 2.4); });
    return g;
  }
  if (m.type === 'tray') {
    const box = [], h = m.hw;
    part(box, BOX(), '#b98652', [0, -0.07, 0], [h * 2, 0.12, h * 2]);
    for (let i = -2; i <= 2; i++) part(box, BOX(), '#8a5f38', [i * 0.38, -0.004, 0], [0.03, 0.01, h * 2]);
    for (const k of [-1, 1]) { part(box, BOX(), '#a0703f', [0, 0.14, k * (h - 0.05)], [h * 2, 0.18, 0.09]); part(box, BOX(), '#c89a62', [0, 0.42, k * (h - 0.05)], [h * 2, 0.12, 0.09]); for (const e of [-1, 1]) rod(box, [e * (h - 0.06), -0.1, k * (h - 0.05)], [e * (h - 0.06), 0.52, k * (h - 0.05)], 0.055, '#6a4426'); }
    for (const k of [-1, 1]) for (const e of [-1, 1]) rod(box, [e * (h - 0.06), 0.5, k * (h - 0.05)], [0, 2.15, 0], 0.025, '#5a5048', 5);
    part(box, new THREE.TorusGeometry(0.17, 0.055, 8, 20), '#c8402c', [0, 2.3, 0], 1, [0, 0, 0]);
    for (let i = 0; i < 7; i++) flower(box, -0.7 + i * 0.23, 0.22, h + 0.02, 0.09, PETALS[i % 6]);
    g.add(solid(box));
    const [a, b] = [m.a, m.b], dir = V3(...b).sub(V3(...a)).normalize();
    const e0 = [a[0] - dir.x * 1.6, a[1] - dir.y * 1.6 + 2.46, a[2]], e1 = [b[0] + dir.x * 1.6, b[1] + dir.y * 1.6 + 2.46, b[2]];
    rod(L, e0, e1, 0.035, '#4a4440', 6);
    for (const [p, base] of [[e0, a], [e1, b]]) { for (const k of [-1.4, 1.4]) rod(L, [p[0], base[1] - 1.6, p[2] + k], [p[0], p[1] + 0.12, p[2] + k * 0.15], 0.13, '#7a5232', 9); part(L, new THREE.TorusGeometry(0.3, 0.07, 8, 24), '#5a5048', p, 1); }
    const fixed = solid(L), all = new THREE.Group(); all.add(fixed, g);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); g.rotation.z = m.going ? Math.sin(t * 3) * 0.025 : 0; });
    return all;
  }
  return null;
}

export default {
  ground: -20,
  dust: [0.12, 0.3, '#ffe9a8'],
  floor: Object.fromEntries(Object.entries(TINT).map(([k, c]) => [k, [c, c]])),
  trim: null,
  skirt: 0.55,
  thick: 0.3,
  mat: (name) => floorMat(name),
  side: (name) => std(name === 'wall' || name === 'chute' ? '#6e4a2c' : name === 'cloth' ? '#8f8478' : '#857360', { side: THREE.DoubleSide, roughness: 0.95 }),
  paint: (s, u, v) => (Math.abs(v - 0.5) < 0.16 ? '#8e6038' : u * 23 % 1 < 0.07 ? '#8a5a32' : '#d29a62'),
  rails: (rails) => fences(rails),
  goal() {
    return new THREE.Group();
  },
  check(c) {
    // 中間点は、足もとの花の輪
    const L = [], x = c.x + c.w / 2, z = c.z + c.d / 2, rad = Math.min(c.w, c.d) * 0.36;
    for (let i = 0; i < 16; i++) flower(L, x + Math.cos(i / 16 * 6.283) * rad, c.h + 0.03, z + Math.sin(i / 16 * 6.283) * rad, 0.085, PETALS[i % PETALS.length], [-Math.PI / 2, 0, 0]);
    const o = solid(L, {}, false); return o;
  },
  sky(g, W, H) { paintSky(g, W, H, PHASE[0].sky); },
  build(kit) { G = { hornAt: null, dist: 1, low: 0, target: V3(0, 0, 0), d0: 25, mine: V3(1e9, 0, 0), painted: '', paintedAt: -9, now: null, eyeY: 0.76 }; build(kit); },
  mover,
  react(e, api) {
    if (e.type === 'goal') { api.burst({ x: api.world.ball.x, y: api.world.ball.y + 1, z: api.world.ball.z }, 90, 4, PETALS, 1.4); return false; }
    return false;
  },
  mood(t, w, env) {
    if (!G) return;
    const dt = Math.min(0.05, env.dt || 0.016), b = w.ball, ph = w.done ? 3 : phaseOf(b), P = PHASE[ph];
    if (!G.now) G.now = { sky: P.sky.map((c) => new THREE.Color(c)), sun: new THREE.Color(P.sun), haze: new THREE.Color(P.haze), at: V3(...P.at), power: P.power, near: P.near, far: P.far, env: P.env, bloom: P.bloom, peak: Object.fromEntries(Object.entries(PEAK[ph]).map(([k, c]) => [k, new THREE.Color(c)])) };
    const n = G.now, k = Math.min(1, dt * 1.2), tmp = new THREE.Color();
    n.sky.forEach((c, i) => c.lerp(tmp.set(P.sky[i]), k)); n.sun.lerp(tmp.set(P.sun), k); n.haze.lerp(tmp.set(P.haze), k); n.at.lerp(V3(...P.at), k);
    for (const key of ['power', 'near', 'far', 'env', 'bloom']) n[key] += (P[key] - n[key]) * k;
    for (const key in n.peak) n.peak[key].lerp(tmp.set(PEAK[ph][key]), k);
    paintPeaks(G.back, n); paintPeaks(G.far, n, [0.62, 0.42, 0.22, 0.1], n.sky[1]);
    G.shaft.opacity += ((ph === 2 ? 0.28 : 0) - G.shaft.opacity) * k;
    env.sun.color.copy(n.sun); env.sun.intensity = n.power; env.sun.position.copy(n.at);
    env.scene.environmentIntensity = n.env; env.bloom.strength = n.bloom; env.haze.color.copy(n.haze);
    const bg = env.scene.background?.image;
    if (bg?.getContext) {
      const key = n.sky.map((c) => c.getHexString()).join();
      if (key !== G.painted && Math.abs(t - G.paintedAt) > 0.15) { paintSky(bg.getContext('2d'), bg.width, bg.height, n.sky.map((c) => '#' + c.getHexString())); env.scene.background.needsUpdate = true; G.painted = key; G.paintedAt = t; }
    }
    G.morning.m.opacity += ((ph === 0 ? G.morning.opacity : 0) - G.morning.m.opacity) * k;
    for (const s of G.morning.list) s.visible = G.morning.m.opacity > 0.02;

    for (const { c, back, right, home, yaw } of G.welcome) {
      const x = w.done ? b.x + (right - back) * 0.707 : home.x, z = w.done ? b.z - (right + back) * 0.707 : home.z, go = w.done ? Math.min(1, dt * 1.6) : 1;
      c.position.x += (x - c.position.x) * go; c.position.z += (z - c.position.z) * go;
      c.rotation.y = w.done ? Math.PI / 4 - right * 0.1 : yaw;
    }

    // 見せ場では低い目の高さへ下りる。向き（方位）は変えないので、傾けの操作はそのまま
    const cam = env.camera;
    if (cam.position.distanceToSquared(G.mine) > 1e-8) G.d0 = cam.position.length();
    G.base ??= G.d0;
    let view = null;
    if (w.done) view = { to: V3(-2.1, 3.5, -2.1), eye: 0.05, far: 0.68 * G.base / G.d0, base: 0.3, back: 17 }; // 勝ちの画面は引くので、距離は固定する
    else if (Math.hypot(b.x - START.x, b.z - START.z) < 1.2 && w.checkIndex < 0) view = cam.aspect < 0.8 ? { to: V3(0.75, 2.1, -1.05), eye: 0.13, far: 0.43, snap: true, base: 0.3, back: 10 } : { to: V3(0.6, 2.0, -0.9), eye: 0.13, far: 0.36, snap: true, base: 0.3, back: 10 };
    else if (b.x > -5 && b.x < 6 && b.z < -16 && b.z > -23) view = { to: V3(0.5, 0, -0.5), eye: 0.55, far: 0.82 };
    else if (b.y > 4.1 && b.x > 10.2 && b.x < 19.8 && b.z < 2) view = { to: V3(0, 0.5, 0), eye: 0.5, far: 0.8 };
    else if (b.z > 30) view = { to: V3(-1, 0.8, -1), eye: 0.5, far: 1 };
    const rate = w.done ? 1 : Math.min(1, dt * (view?.snap && t < 0.6 ? 60 : 1.8));
    G.target.lerp(view ? view.to : V3(0, 0, 0), rate);
    G.dist += ((view ? view.far : 1) - G.dist) * rate;
    G.eyeY += ((view ? view.eye : 0.76) - G.eyeY) * rate;
    const d = G.d0 * G.dist;
    eye.set(1, G.eyeY, 1).normalize();
    cam.position.copy(eye).multiplyScalar(d).add(G.target); cam.lookAt(G.target); G.mine.copy(cam.position);
    cam.far = 420; cam.updateProjectionMatrix();
    const u = G.back.userData;
    u.base += ((view?.base ?? 0.6) - u.base) * rate; u.far += ((view?.back ?? 7) - u.far) * rate; u.dist = d;
    u.slide = -(b.x - b.z) * 0.006;
    env.haze.near = n.near + d - 8; env.haze.far = n.far + d - 8;
  },
};
