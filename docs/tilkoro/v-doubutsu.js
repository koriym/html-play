// 眠った動物園の見た目。丸い木のおもちゃと絵本の間の形で、場所ごとに色と手ざわりを変える
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, PI = Math.PI, GROUND = 0.6;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const lerp = (a, b, t) => a + (b - a) * t;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ───── 絵
const tex = {};
const pic = (k, size, draw, srgb = true) => (tex[k] ||= canvasTex(size, (g, s) => draw(g, s, rng(k.length * 97 + 11)), srgb));
const speckle = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, a + r() * b * 0.5, r() * TAU, 0, TAU); g.fill(); } };
const strokes = (g, s, r, n, col, len, w, dir = () => r() * TAU) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, a = dir(), l = len * (0.5 + r()); g.lineWidth = w * (0.5 + r()); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
const P = {
  cobble: () => pic('cobble', 512, (g, s, r) => { g.fillStyle = '#8c8aa0'; g.fillRect(0, 0, s, s); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const q = s / 9, l = 200 + r() * 55; g.fillStyle = `rgb(${l},${l - 4},${l})`; g.beginPath(); g.roundRect(i * q + (j & 1) * q / 2 + 3 - q / 4, j * q + 3, q - 6, q - 6, q * 0.34); g.fill(); } speckle(g, s, r, 500, ['rgba(70,60,100,.18)', 'rgba(255,255,255,.2)'], 1, 4); }),
  grass: () => pic('grass', 512, (g, s, r) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, s, s); strokes(g, s, r, 2600, 'rgba(70,70,80,.3)', 12, 2.6, () => -PI / 2 + (r() - 0.5)); strokes(g, s, r, 1200, 'rgba(255,255,255,.5)', 10, 2, () => -PI / 2 + (r() - 0.5)); }),
  wrinkle: () => pic('wrinkle', 512, (g, s, r) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s); speckle(g, s, r, 700, ['rgba(120,110,120,.14)', 'rgba(255,255,255,.2)'], 4, 12); strokes(g, s, r, 420, 'rgba(60,50,60,.2)', 34, 2.4, () => PI / 2 + (r() - 0.5) * 0.9); strokes(g, s, r, 260, 'rgba(60,50,60,.12)', 20, 1.4); }),
  moss: () => pic('moss', 512, (g, s, r) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, s, s); speckle(g, s, r, 1800, ['rgba(40,60,30,.35)', 'rgba(255,255,220,.45)', 'rgba(90,110,60,.3)'], 2, 7); }),
  bark: () => pic('bark', 512, (g, s, r) => { g.fillStyle = '#d0c4b8'; g.fillRect(0, 0, s, s); strokes(g, s, r, 700, 'rgba(60,34,20,.4)', 70, 5, () => (r() - 0.5) * 0.2); strokes(g, s, r, 300, 'rgba(255,240,220,.45)', 40, 3, () => (r() - 0.5) * 0.2); }),
  ice: () => pic('ice', 512, (g, s, r) => { g.fillStyle = '#eaf6ff'; g.fillRect(0, 0, s, s); speckle(g, s, r, 140, ['rgba(120,190,240,.22)', 'rgba(255,255,255,.7)'], 8, 34); strokes(g, s, r, 70, 'rgba(100,160,220,.45)', 70, 1.6); }),
  straw: () => pic('straw', 512, (g, s, r) => { g.fillStyle = '#e8bc5c'; g.fillRect(0, 0, s, s); strokes(g, s, r, 700, 'rgba(120,72,18,.55)', 50, 4); strokes(g, s, r, 700, 'rgba(255,236,160,.9)', 46, 3.4); }),
  // キリンの網目模様。丸いしみの間に明るい筋が残る
  patch: () => pic('patch', 512, (g, s, r) => {
    g.fillStyle = '#f7dfa8'; g.fillRect(0, 0, s, s);
    const n = 6, q = s / n;
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
      const cx = (i + 0.5 + (((j % n) + n) % 2) * 0.5) * q, cy = (j + 0.5) * q, h = rng(((i + n) % n) * 7 + ((j + n) % n) * 31 + 3);
      g.fillStyle = `hsl(${24 + h() * 10},${58 + h() * 12}%,${36 + h() * 9}%)`; g.beginPath();
      for (let k = 0; k <= 7; k++) { const a = k / 7 * TAU, d = q * (0.36 + 0.12 * (k % 7 === 0 ? 0.5 : h())); g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
      g.fill();
    }
  }),
  wood: () => pic('wood', 512, (g, s, r) => { g.fillStyle = '#e2c9a4'; g.fillRect(0, 0, s, s); strokes(g, s, r, 500, 'rgba(120,70,30,.3)', 90, 3, () => (r() - 0.5) * 0.08); for (let i = 0; i <= 6; i++) { g.fillStyle = 'rgba(80,44,20,.55)'; g.fillRect(0, i * s / 6, s, 4); } }),
  fur: () => pic('fur', 512, (g, s, r) => { g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); strokes(g, s, r, 5000, 'rgba(255,255,255,.35)', 16, 2, () => PI / 2 + (r() - 0.5) * 0.8); strokes(g, s, r, 5000, 'rgba(0,0,0,.3)', 16, 2, () => PI / 2 + (r() - 0.5) * 0.8); }, false),
};

// ───── 材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const M = {
  // 布のおもちゃのような、ふかっとした肌
  soft: () => once('soft', () => phys({ vertexColors: true, roughness: 0.82, sheen: 0.45, sheenRoughness: 0.5, sheenColor: lin('#b9b4e8') })),
  fur: () => once('fur', () => phys({ vertexColors: true, roughness: 0.9, bumpMap: P.fur(), bumpScale: 3, sheen: 0.8, sheenRoughness: 0.4, sheenColor: lin('#ffe6c0') })),
  skin: () => once('skin', () => phys({ vertexColors: true, roughness: 0.88, map: P.wrinkle(), bumpMap: P.wrinkle(), bumpScale: 3, sheen: 0.5, sheenColor: lin('#aab4ff') })),
  gloss: () => once('gloss', () => phys({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.25 })),
  patch: () => once('patchm', () => phys({ vertexColors: true, map: P.patch(), roughness: 0.8, sheen: 0.6, sheenColor: lin('#ffd9a0') })),
  wood: () => once('woodm', () => phys({ vertexColors: true, map: P.wood(), roughness: 0.55, clearcoat: 0.3 })),
  straw: () => once('strawm', () => phys({ vertexColors: true, map: P.straw(), bumpMap: P.straw(), bumpScale: 2.5, roughness: 0.85 })),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
  ice: () => once('icem', () => phys({ vertexColors: true, map: P.ice(), roughness: 0.18, clearcoat: 1, emissive: lin('#1c4a8a'), emissiveIntensity: 0.25 })),
  leaf: () => once('leafm', () => phys({ vertexColors: true, map: P.moss(), roughness: 0.75, side: THREE.DoubleSide })),
  stone: () => once('stonem', () => phys({ vertexColors: true, map: P.cobble(), bumpMap: P.cobble(), bumpScale: 4, roughness: 0.85, side: THREE.DoubleSide })),
};

// ───── 形。色は頂点に持たせ、同じ材質のものは 1 つにまとめる
const tint = (g, c, m) => {
  const q = g.index ? g.toNonIndexed() : g;
  if (m) q.applyMatrix4(m);
  const n = q.attributes.position.count, col = lin(c), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return q;
};
const O = new THREE.Object3D();
const mtx = (p, r, s) => { O.position.set(...p); O.quaternion.identity(); O.rotation.set(...(r || [0, 0, 0])); O.scale.set(...(s || [1, 1, 1])); O.updateMatrix(); return O.matrix; };
const ell = (c, p, s, r, a = 10, b = 7) => tint(new THREE.SphereGeometry(1, a, b), c, mtx(p, r, s));
const box = (c, p, s, r) => tint(new THREE.BoxGeometry(1, 1, 1), c, mtx(p, r, s));
const cyl = (c, p, r0, r1, h, r, k = 12) => tint(new THREE.CylinderGeometry(r0, r1, h, k), c, mtx(p, r));
const cone = (c, p, r0, h, r, k = 8) => tint(new THREE.ConeGeometry(r0, h, k), c, mtx(p, r));
const torus = (c, p, R, t, arc, r, a = 5, b = 14) => tint(new THREE.TorusGeometry(R, t, a, b, arc), c, mtx(p, r));
// 2 点の間の、先の丸い手足
const limb = (c, a, b, r0, r1, k = 7) => {
  const d = V3(...b).sub(V3(...a)), l = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, l, k, 1, true);
  O.position.set(...a).addScaledVector(d, 0.5 / 1); O.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); O.scale.set(1, 1, 1); O.updateMatrix();
  return [tint(g, c, O.matrix), ell(c, a, [r0, r0, r0], null, k, 7), ell(c, b, [r1, r1, r1], null, k, 7)];
};
// 曲がった太さの変わる管。鼻、尾、首
const hose = (c, pts, r0, r1, seg = 18, k = 9) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, k, false), A = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i <= seg; i++) { const at = curve.getPointAt(i / seg), rr = lerp(r0, r1, i / seg); for (let j = 0; j <= k; j++) { const n = i * (k + 1) + j; A.setXYZ(n, at.x + N.getX(n) * rr, at.y + N.getY(n) * rr, at.z + N.getZ(n) * rr); } }
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * curve.getLength() / 3, u.getY(i) * 2);
  return [tint(g, c), ell(c, pts[pts.length - 1], [r1, r1, r1], null, k, 8), ell(c, pts[0], [r0, r0, r0], null, k, 8)];
};
const join = (list, m, cast = true) => {
  const o = new THREE.Mesh(mergeGeometries(list.flat(Infinity)), m); o.castShadow = cast; o.receiveShadow = true; return o;
};
const group = (...list) => { const g = new THREE.Group(); g.add(...list.filter(Boolean)); return g; };
const at = (o, x, y, z, yaw = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = yaw; o.scale.setScalar(s); return o; };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
// 閉じた目。下に弧を描くまつげ
const lid = (x, y, z, s, c = '#2a1c30', yaw = 0) => torus(c, [x, y, z], s, s * 0.17, PI, [0, yaw, PI]);

// 丸い光
const haloTex = () => pic('halo', 128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
const halo = (c, size, a = 1) => { const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: c, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))); o.scale.setScalar(size); return o; };

// ───── 動物
// 眠るゾウの頭。+z が顔の向き。鼻は trunk を渡すとそこへ伸びる
function elephantHead(c, inner, trunk = true) {
  const s = [ell(c, [0, 0, 0], [1.05, 1.0, 0.95], null, 24, 18), ell(c, [0, 0.5, 0.12], [0.62, 0.55, 0.62])];
  for (const k of [-1, 1]) {
    s.push(ell(c, [k * 1.12, 0.05, -0.18], [0.66, 0.9, 0.14], [0.12, k * 0.42, k * -0.22], 18, 12), ell(inner, [k * 1.13, 0.0, -0.07], [0.47, 0.67, 0.08], [0.12, k * 0.42, k * -0.22], 18, 12));
    s.push(lid(k * 0.5, 0.12, 0.89, 0.2, '#241830', k * 0.45), ell('#d98a9a', [k * 0.66, -0.22, 0.74], [0.17, 0.1, 0.07], [0, k * 0.6, 0]));
  }
  if (trunk) s.push(hose(c, [[0, -0.1, 0.8], [0, -0.75, 1.15], [0.12, -1.25, 1.2], [0.55, -1.42, 1.3], [0.82, -1.18, 1.42]], 0.34, 0.14, 28, 14));
  return s;
}
function babyElephant(c, inner) {
  const s = [ell(c, [0, 0.55, -0.55], [0.82, 0.62, 1.0], null, 20, 14), elephantHead(c, inner).flat(Infinity).map((g) => g.applyMatrix4(mtx([0, 0.66, 0.5], [0.16, 0, 0.1], [0.58, 0.58, 0.58])))];
  for (const k of [-1, 1]) s.push(limb(c, [k * 0.5, 0.35, -0.2], [k * 0.72, 0.16, 0.55], 0.24, 0.2), limb(c, [k * 0.55, 0.4, -1.1], [k * 0.95, 0.18, -0.6], 0.3, 0.2));
  return s;
}
// 飼育員。木の人形。face はランタンを持つ側
function keeper() {
  const coat = '#3f7a5c', s = [
    cyl(coat, [0, 0.62, 0], 0.24, 0.42, 0.76), ell(coat, [0, 1.0, 0], [0.26, 0.16, 0.26]),
    ell('#f4c9a0', [0, 1.34, 0.02], [0.3, 0.3, 0.29]), ell('#f4c9a0', [0, 1.31, 0.31], [0.05, 0.045, 0.05]),
    ell('#2f4f8a', [0, 1.54, 0], [0.34, 0.16, 0.34]), ell('#2f4f8a', [0, 1.5, 0.24], [0.22, 0.04, 0.2]), ell('#e8b640', [0, 1.57, 0.31], [0.06, 0.06, 0.03]),
    ell('#2a1c14', [-0.11, 1.37, 0.28], [0.035, 0.045, 0.02]), ell('#2a1c14', [0.11, 1.37, 0.28], [0.035, 0.045, 0.02]), ell('#e58a7a', [-0.18, 1.27, 0.24], [0.06, 0.04, 0.02]), ell('#e58a7a', [0.18, 1.27, 0.24], [0.06, 0.04, 0.02]),
    limb('#46382a', [-0.16, 0.3, 0], [-0.17, 0.06, 0.05], 0.1, 0.11), limb('#46382a', [0.16, 0.3, 0], [0.17, 0.06, 0.05], 0.1, 0.11),
    limb(coat, [-0.3, 0.9, 0], [-0.42, 0.55, 0.1], 0.1, 0.08), limb(coat, [0.3, 0.9, 0], [0.55, 0.76, 0.22], 0.1, 0.08),
    cyl('#5a4a38', [0.62, 0.73, 0.26], 0.03, 0.03, 0.12), cyl('#6a5232', [0.62, 0.66, 0.26], 0.05, 0.15, 0.08), cyl('#6a5232', [0.62, 0.35, 0.26], 0.14, 0.14, 0.05),
  ];
  const o = group(join(s, M.gloss()), join([ell('#ffdc8a', [0.62, 0.5, 0.26], [0.11, 0.14, 0.11])], M.glow(), false));
  const h = halo('#ffb850', 2.6, 0.85); h.position.set(0.62, 0.5, 0.26); o.add(h);
  return o;
}
// 光る目を持つ夜の動物。目は別の材質にして、まばたきさせる
function owl(body, chest) {
  const s = [ell(body, [0, 0.55, 0], [0.5, 0.62, 0.45], null, 18, 14), ell(chest, [0, 0.42, 0.26], [0.33, 0.42, 0.24]), cone('#e8a23c', [0, 0.78, 0.47], 0.07, 0.18, [2.5, 0, 0])];
  for (const k of [-1, 1]) s.push(ell(chest, [k * 0.19, 0.86, 0.34], [0.22, 0.22, 0.12]), cone(body, [k * 0.3, 1.18, 0], 0.13, 0.3, [0, 0, -k * 0.5]), ell(body, [k * 0.46, 0.5, -0.02], [0.14, 0.45, 0.3], [0, 0, k * 0.14]), limb('#e8a23c', [k * 0.14, 0.02, 0.2], [k * 0.14, 0.0, 0.34], 0.06, 0.04));
  const eyes = []; for (const k of [-1, 1]) eyes.push(ell('#ffd23a', [k * 0.19, 0.87, 0.45], [0.12, 0.12, 0.05]), ell('#1a1008', [k * 0.19, 0.87, 0.5], [0.055, 0.065, 0.02]), ell('#ffffff', [k * 0.19 + 0.03, 0.9, 0.52], [0.02, 0.02, 0.008], null, 6, 4));
  const e = join(eyes, M.glow(), false), o = group(join(s, M.fur()), e);
  o.userData.eyes = e; e.userData.y = 0.87;
  return o;
}
function lemur() {
  const g = '#8d8894', w = '#efe8e0', d = '#2b2430', s = [ell(g, [0, 0.42, 0], [0.3, 0.42, 0.3]), ell(w, [0, 0.36, 0.18], [0.19, 0.3, 0.16]), ell(w, [0, 0.98, 0.04], [0.32, 0.29, 0.28], null, 18, 12), ell(g, [0, 1.12, -0.04], [0.26, 0.18, 0.24]), ell(w, [0, 0.89, 0.29], [0.13, 0.11, 0.13]), ell(d, [0, 0.92, 0.42], [0.05, 0.04, 0.03])];
  for (const k of [-1, 1]) s.push(cone(g, [k * 0.25, 1.27, 0], 0.11, 0.24, [0, 0, -k * 0.55]), ell(d, [k * 0.14, 1.02, 0.25], [0.11, 0.12, 0.06], [0, k * 0.3, k * -0.35]), limb(g, [k * 0.2, 0.62, 0.1], [k * 0.18, 0.1, 0.34], 0.08, 0.07), limb(g, [k * 0.24, 0.3, 0], [k * 0.4, 0.06, 0.22], 0.12, 0.07));
  // しましまの尾
  const c = new THREE.CatmullRomCurve3([V3(0, 0.15, -0.25), V3(0.55, 0.05, -0.3), V3(0.75, 0.3, 0.1), V3(0.6, 0.75, 0.2)]);
  for (let i = 0; i < 16; i++) { const p = c.getPoint(i / 15); s.push(ell(i & 1 ? d : w, [p.x, p.y, p.z], [0.115, 0.115, 0.115], null, 8, 6)); }
  const eyes = []; for (const k of [-1, 1]) eyes.push(ell('#ffc21a', [k * 0.14, 1.02, 0.31], [0.065, 0.07, 0.03]), ell('#1a1008', [k * 0.14, 1.02, 0.34], [0.025, 0.04, 0.012], null, 8, 6));
  const e = join(eyes, M.glow(), false), o = group(join(s, M.fur()), e); o.userData.eyes = e; return o;
}
// ぶら下がって翼をたたんだオオコウモリ。原点は足
function bat() {
  const s = [ell('#3a2a44', [0, -0.55, 0], [0.24, 0.42, 0.2]), ell('#c9793a', [0, -0.98, 0.04], [0.19, 0.19, 0.18]), ell('#2a1c30', [0, -1.1, 0.19], [0.08, 0.08, 0.1])];
  for (const k of [-1, 1]) s.push(ell('#4d3358', [k * 0.14, -0.6, 0.08], [0.17, 0.48, 0.14], [0, k * 0.4, k * -0.14]), cone('#3a2a44', [k * 0.14, -1.14, 0], 0.07, 0.18, [PI, 0, k * 0.4]), lid(k * 0.08, -0.96, 0.22, 0.04, '#140c14'), limb('#2a1c30', [k * 0.08, -0.2, 0], [k * 0.06, 0, 0], 0.035, 0.03));
  return join(s, M.fur());
}
// 寝ぼけたペンギン
function penguinDoll() {
  const b = '#26345c', s = [ell(b, [0, 0.5, 0], [0.34, 0.5, 0.31], null, 18, 14), ell('#f4f6fa', [0, 0.45, 0.12], [0.26, 0.41, 0.23], null, 18, 14), ell(b, [0, 0.98, 0.02], [0.27, 0.25, 0.25], null, 18, 12), ell('#f4f6fa', [0, 0.96, 0.14], [0.19, 0.17, 0.14]), cone('#ff9a2e', [0, 0.93, 0.33], 0.07, 0.17, [PI / 2, 0, 0]), ell('#ffd04a', [-0.2, 1.06, 0.1], [0.08, 0.05, 0.12]), ell('#ffd04a', [0.2, 1.06, 0.1], [0.08, 0.05, 0.12])];
  for (const k of [-1, 1]) s.push(lid(k * 0.09, 1.02, 0.255, 0.05, '#141828'), ell(b, [k * 0.35, 0.52, 0], [0.07, 0.34, 0.15], [0, 0, k * 0.3]), ell('#ff9a2e', [k * 0.14, 0.04, 0.16], [0.11, 0.05, 0.17]), ell('#e8a0a8', [k * 0.17, 0.93, 0.21], [0.045, 0.03, 0.02]));
  return join(s, M.gloss());
}
// アシカ。頭は別の群にして、玉をはね上げる
function sealion() {
  const c = '#7a5a4e', d = '#4c342e';
  const body = [ell(c, [0, -0.55, -0.6], [0.55, 0.6, 1.05], [0.35, 0, 0], 20, 14), ell(c, [0, -0.2, 0.0], [0.46, 0.55, 0.45]), ell(d, [-0.6, -0.95, -0.2], [0.42, 0.09, 0.24], [0, 0.5, 0.5]), ell(d, [0.6, -0.95, -0.2], [0.42, 0.09, 0.24], [0, -0.5, -0.5]), ell(d, [0, -1.0, -1.65], [0.55, 0.08, 0.28])];
  const head = [ell(c, [0, 0.12, 0.05], [0.36, 0.38, 0.36], null, 18, 14), ell('#a5826e', [0, 0.3, 0.33], [0.21, 0.19, 0.27], [-0.5, 0, 0]), ell('#1c1210', [0, 0.47, 0.51], [0.09, 0.07, 0.07])];
  for (const k of [-1, 1]) {
    head.push(lid(k * 0.19, 0.27, 0.33, 0.07, '#1c1210', k * 0.5), ell(d, [k * 0.34, 0.2, -0.05], [0.05, 0.09, 0.05]));
    for (let i = 0; i < 3; i++) head.push(limb('#f3e8da', [k * 0.12, 0.3 - i * 0.03, 0.5], [k * (0.5 + i * 0.03), 0.34 - i * 0.14, 0.5], 0.012, 0.006, 5));
  }
  const h = join(head, M.gloss()), o = group(join(body, M.gloss()), h); o.userData.head = h; return o;
}
// キリンの頭。+z が鼻先。首は別に作る
function giraffeHead(baby = false, open = false) {
  const c = '#f2c062', m = '#fbe6bc', d = '#7a431c';
  const skin = [ell(c, [0, 0, 0], [0.56, 0.54, 0.56], null, 18, 13), ell(c, [0, -0.14, 0.45], [0.38, 0.34, 0.55], [0.22, 0, 0], 18, 14)];
  const s = [ell(m, [0, -0.3, 0.84], [0.31, 0.25, 0.27], null, 18, 14), ell(d, [-0.13, -0.19, 1.07], [0.045, 0.03, 0.025]), ell(d, [0.13, -0.19, 1.07], [0.045, 0.03, 0.025]), torus(d, [0, -0.37, 1.085], 0.1, 0.016, PI * 0.8, [0.2, 0, PI * 1.1])];
  for (const k of [-1, 1]) {
    skin.push(ell(c, [k * 0.68, 0.18, -0.14], [0.34, 0.14, 0.09], [0, k * 0.3, k * 0.35]));
    s.push(ell('#e89a8a', [k * 0.7, 0.19, -0.075], [0.24, 0.08, 0.04], [0, k * 0.3, k * 0.35]), limb(c, [k * 0.2, 0.42, -0.08], [k * 0.25, baby ? 0.66 : 0.86, -0.12], 0.075, 0.06), ell(d, [k * 0.25, baby ? 0.69 : 0.9, -0.12], [0.11, 0.1, 0.11]), ell('#e89080', [k * 0.38, -0.22, 0.42], [0.1, 0.07, 0.04], [0, k * 1.0, 0]));
    if (open) s.push(ell('#1c120c', [k * 0.38, 0.06, 0.39], [0.11, 0.135, 0.09], [0, k * 0.7, 0]), ell('#ffffff', [k * 0.4, 0.11, 0.475], [0.035, 0.04, 0.02], null, 8, 6));
    else s.push(lid(k * 0.37, 0.06, 0.45, 0.14, '#3a2010', k * 0.7));
    for (let i = 0; i < 3; i++) s.push(limb('#3a2010', [k * (0.34 + i * 0.06), 0.15 - i * 0.012, 0.46 - i * 0.05], [k * (0.42 + i * 0.09), 0.24 - i * 0.03, 0.54 - i * 0.07], 0.016, 0.006, 5));
  }
  return group(join(skin, M.patch()), join(s, M.soft()));
}
function sloth() {
  const c = '#9a8468', m = '#e8d8ba', d = '#4a3626';
  const s = [ell(c, [0, -0.2, 0], [0.62, 0.78, 0.55], null, 20, 14), ell(c, [0, 0.66, 0.2], [0.46, 0.4, 0.4], null, 18, 14), ell(m, [0, 0.63, 0.45], [0.33, 0.29, 0.18]), ell(d, [0, 0.58, 0.63], [0.09, 0.065, 0.05]), torus(d, [0, 0.48, 0.6], 0.09, 0.016, PI, [0, 0, PI])];
  for (const k of [-1, 1]) s.push(ell(d, [k * 0.19, 0.68, 0.57], [0.15, 0.08, 0.05], [0, k * 0.25, k * -0.4]), lid(k * 0.17, 0.69, 0.63, 0.065, m, k * 0.25), limb(c, [k * 0.35, -0.65, 0.1], [k * 0.55, -1.2, 0.35], 0.2, 0.14));
  s.push(limb(c, [-0.4, 0.2, 0], [-0.75, 1.3, -0.1], 0.2, 0.13), torus('#e8d8ba', [-0.75, 1.42, -0.1], 0.14, 0.035, PI * 1.3, [0, 0, -0.3]));
  return join(s, M.fur());
}
// 回る台の下の木馬
function horse(c) {
  return [ell(c, [0, 0, 0], [0.18, 0.2, 0.34]), limb(c, [0, 0.08, 0.22], [0, 0.42, 0.38], 0.12, 0.09), ell(c, [0, 0.44, 0.46], [0.09, 0.1, 0.17]), ...[-1, 1].flatMap((k) => [limb(c, [k * 0.1, -0.1, 0.2], [k * 0.1, -0.4, 0.36], 0.055, 0.04, 6), limb(c, [k * 0.1, -0.1, -0.2], [k * 0.1, -0.4, -0.34], 0.055, 0.04, 6), cone(c, [k * 0.05, 0.58, 0.4], 0.035, 0.11)]), ell('#f7e9c8', [0, 0.3, 0.2], [0.05, 0.22, 0.08], [0.6, 0, 0]), ell('#d8485a', [0, 0.19, -0.03], [0.2, 0.05, 0.18]), ell('#f7e9c8', [0, 0, -0.38], [0.07, 0.2, 0.08], [0.6, 0, 0])];
}

// ───── 帯の下の土台。帯の両脇から下へ、外へ広げる。丘、幹、氷山、首
function loft(line, o) {
  const n = o.n || 40, rings = o.rings || 5, pos = [], uv = [], col = [], idx = [], r = rng(o.seed || 5);
  const cols = o.colors.map(lin);
  for (let i = 0; i <= n; i++) {
    const u = lerp(o.u0 || 0, o.u1 ?? 1, i / n), p = line(u), a = line(Math.max(0, u - 0.01)), b = line(Math.min(1, u + 0.01));
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    const cap = o.cap ? Math.sin(PI * (0.04 + 0.92 * i / n)) ** 0.35 : 1;
    for (const side of [-1, 1]) for (let k = 0; k <= rings; k++) {
      const q = k / rings, bottom = o.bottom ?? p[1] - o.drop, y = lerp(p[1] - (o.top ?? 0.06), bottom, o.dome ? q * q : q);
      const w = p[3] * 0.97 + (o.flare || 0) * Math.sin(q * PI * (o.round ?? 0.5)) * cap + (k && k < rings ? (r() - 0.5) * (o.rough || 0) : 0) - (o.pinch || 0) * q * p[3];
      pos.push(p[0] + nx * side * w, y, p[2] + nz * side * w); uv.push(u * l * 50 / 4 + q * 0.2, y / 4);
      const c = cols[(k + (i & 1) * (o.stripe || 0)) % cols.length]; col.push(c.r, c.g, c.b);
    }
  }
  const W = (rings + 1) * 2, id = (i, s, k) => i * W + s * (rings + 1) + k;
  for (let i = 0; i < n; i++) {
    for (let s = 0; s < 2; s++) for (let k = 0; k < rings; k++) { const a = id(i, s, k), b = id(i + 1, s, k), c = id(i + 1, s, k + 1), d = id(i, s, k + 1); s ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); }
    idx.push(id(i, 0, 0), id(i + 1, 0, 0), id(i + 1, 1, 0), id(i, 0, 0), id(i + 1, 1, 0), id(i, 1, 0));
  }
  for (const i of [0, n]) {
    const first = pos.length / 3;
    for (let s = 0; s < 2; s++) for (let k = 0; k <= rings; k++) {
      const v = id(i, s, k) * 3; pos.push(pos[v], pos[v + 1], pos[v + 2]); col.push(col[v], col[v + 1], col[v + 2]);
      uv.push((s ? 1 : -1) * Math.hypot(pos[v] - pos[id(i, 1 - s, k) * 3], pos[v + 2] - pos[id(i, 1 - s, k) * 3 + 2]) / 8, pos[v + 1] / 4);
    }
    for (let k = 0; k < rings; k++) { const a = first + k, b = first + rings + 1 + k; idx.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = o.mat.clone(); m.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = false; return mesh;
}
const straight = (a, b, w) => (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), w];
// 角の丸い四角を外へ広げた斜面。steps は [外への幅, 高さ, 色]
function mound(cx, cz, hx, hz, steps, mat, rough = 0) {
  const n = 72, pos = [], uv = [], col = [], idx = [], r = rng(17), cols = steps.map((q) => lin(q[2]));
  steps.forEach(([d, y], j) => {
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, c = Math.cos(a), sn = Math.sin(a), e = d + (d > 1.5 && i < n ? (r() - 0.5) * rough : 0);
      pos.push(cx + Math.sign(c) * Math.sqrt(Math.abs(c)) * (hx + e), y, cz + Math.sign(sn) * Math.sqrt(Math.abs(sn)) * (hz + e));
      uv.push(i / n * 14, (y + d) / 4); col.push(cols[j].r, cols[j].g, cols[j].b);
    }
  });
  for (let j = 0; j < steps.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const top = pos.length / 3; pos.push(cx, steps[0][1], cz); uv.push(0, 0); col.push(cols[0].r, cols[0].g, cols[0].b);
  for (let i = 0; i < n; i++) idx.push(top, i + 1, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = mat.clone(); m.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

// ───── 場所の色。0 門、1 ゾウ、2 森、3 氷、4 キリン
const zoneOf = (x, z) => (x > 30.5 ? 4 : z > 31 && x > 4 ? 3 : z > 21.5 ? 2 : z > 7 ? 1 : 0);
const LIGHT = [
  { sun: '#bcc8ff', s: 2.0, fill: '#34509c', rim: '#ff9c50' },
  { sun: '#c4d2ff', s: 2.3, fill: '#4a5ab0', rim: '#c8d4ff' },
  { sun: '#a8ffd8', s: 1.7, fill: '#1e6a58', rim: '#ffd860' },
  { sun: '#a8e4ff', s: 2.3, fill: '#2a7ac8', rim: '#d8f4ff' },
  { sun: '#ffd8a0', s: 2.4, fill: '#a86a30', rim: '#ffe4a8' },
];
const DAWN = { sun: '#ffd0b0', s: 3.0, fill: '#d890a8', rim: '#fff0c0' };

const FLOOR = {
  plaza: ['#a09098', '#908290'], hill: ['#6cb09a', '#60a28e'], mom: ['#ada0c0', '#a497b8'], moss: ['#3f7a5a', '#376e50'], branch: ['#d09a6c', '#be8a5e'],
  lawn: ['#6cb09a', '#60a28e'], leaf: ['#3f7a5a', '#376e50'], ice: ['#cfe8ff', '#bcdcfa'], floe: ['#e8f6ff', '#d8ecff'], neck: ['#ffffff', '#ffffff'], straw: ['#e8b450', '#dca642'], main: ['#7c6aa8', '#6e5e9a'],
};

export default {
  ground: GROUND, dust: [0.05, -0.12, '#cdd8ff'], trim: null, thick: 0.3, floor: FLOOR,
  skirt: 0.45,
  mat(name) {
    if (name === 'lawn') name = 'hill'; if (name === 'leaf') name = 'moss';
    return once('floor-' + name, () => {
      const o = { vertexColors: true, roughness: 0.82 };
      if (name === 'plaza' || name === 'main') return phys({ ...o, map: P.cobble(), bumpMap: P.cobble(), bumpScale: 3 });
      if (name === 'hill') return phys({ ...o, map: P.grass(), bumpMap: P.grass(), bumpScale: 3, sheen: 0.4, sheenColor: lin('#c0d0ff') });
      if (name === 'mom') return M.skin();
      if (name === 'moss') return phys({ ...o, map: P.moss(), bumpMap: P.moss(), bumpScale: 4, emissive: lin('#06221a'), emissiveIntensity: 1 });
      if (name === 'branch') return phys({ ...o, map: P.bark(), bumpMap: P.bark(), bumpScale: 4, roughness: 0.75 });
      if (name === 'ice' || name === 'floe') return M.ice();
      if (name === 'neck') return M.patch();
      if (name === 'straw') return M.straw();
      return phys(o);
    });
  },
  side(name) {
    const c = { plaza: '#574a86', hill: '#3c5070', lawn: '#3c5070', leaf: '#24503c', mom: '#7a6e90', moss: '#24503c', branch: '#5e3c2a', ice: '#5a9ad8', floe: '#5a9ad8', neck: '#c89048', straw: '#b07c30' }[name] || '#574a86';
    return once('side-' + name, () => phys({ color: c, roughness: 0.7, side: THREE.DoubleSide }));
  },
  // 帯は頂点色が白なので、場所の色をここで塗る
  paint(s, u) {
    if (s.skin === 'mom') return (u * 17) % 1 < 0.2 ? '#85799e' : FLOOR.mom[0]; // 背中のしわ
    return (FLOOR[s.skin || s.mat] || FLOOR.main)[Math.floor(u * 12) & 1];
  },
  // 柵は丸い低い縁。場所の色にする
  rails(rails) {
    const g = new THREE.CapsuleGeometry(1, 1, 2, 6), m = phys({ roughness: 0.6, clearcoat: 0.3 }), im = new THREE.InstancedMesh(g, m, rails.length), o = new THREE.Object3D(), c = new THREE.Color();
    const cols = ['#b59ad8', '#8fa0c8', '#8a5c3c', '#dff2ff', '#d89a48'];
    rails.forEach((q, i) => {
      const u = V3(...q.u), r = Math.min(0.15, q.e[1] * 0.6);
      o.position.set(q.c[0], q.c[1] + q.e[1] - r, q.c[2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), u); o.scale.set(r, q.e[0] * 2 / 3 * 0.98, r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(lin(cols[zoneOf(q.c[0], q.c[2])])));
    });
    im.receiveShadow = true; return im;
  },
  goal(G) {
    const o = new THREE.Group(), r = rng(31), s = [], cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, q = 1.35 + r() * 0.2; s.push(limb(i % 3 ? '#f4cc68' : '#c8902c', [Math.cos(a) * q, 0.04 + r() * 0.12, Math.sin(a) * q], [Math.cos(a + 0.5) * q, 0.06 + r() * 0.14, Math.sin(a + 0.5) * q], 0.035, 0.02, 4)); }
    o.add(join(s, M.soft())); const h = halo('#ffd890', 4, 0.45); h.position.y = 0.5; o.add(h); o.position.set(cx, G.h, cz); return o;
  },
  // 通った場所には、足もとのランタンがともる
  check(c, i, kit) {
    const o = new THREE.Group(); if (c.w === 3.8) return o;
    o.add(join([cyl('#4a3a58', [0, 0.25, 0], 0.035, 0.05, 0.5, null, 6), cyl('#4a3a58', [0, 0.82, 0], 0.03, 0.2, 0.14, null, 8)], M.gloss()));
    const bulb = join([ell('#ffd27a', [0, 0.62, 0], [0.13, 0.16, 0.13])], M.glow(), false), h = halo('#ffb050', 1.6, 0.7); h.position.y = 0.62; o.add(bulb, h);
    o.position.set(c.x + 0.22, c.h, c.z + 0.22);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; bulb.scale.setScalar(on ? 1 : 0.55); h.visible = on; });
    return o;
  },
  mover(m, kit) {
    const o = new THREE.Group(), anim = kit.anim;
    if (m.skin === 'merry') {
      // 回る台。板は星の模様、縁から木馬が下がる
      const top = [cyl('#c8606e', [0, -0.15, 0], m.r, m.r, 0.3, null, 48)];
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; top.push(box(i & 1 ? '#f4dca8' : '#8a62c0', [Math.cos(a) * m.r * 0.55, 0.0, -Math.sin(a) * m.r * 0.55], [m.r * 0.66, 0.012, 0.16], [0, a, 0])); }
      top.push(torus('#e8b84a', [0, -0.02, 0], m.r - 0.06, 0.06, TAU, [PI / 2, 0, 0], 8, 64), cyl('#e8b84a', [0, 0.004, 0], 0.4, 0.4, 0.012, null, 24));
      o.add(join(top, M.gloss()));
      const hs = [], lamps = [], cols = ['#f7e9d8', '#e8a8c0', '#a8c8f0', '#f4d070', '#b8e0b0', '#d0b0e8'];
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU, p = [Math.cos(a) * (m.r - 0.1), -1.15, Math.sin(a) * (m.r - 0.1)];
        hs.push(horse(cols[i]).flat(Infinity).map((g) => g.applyMatrix4(mtx(p, [0, -a, 0], [1, 1, 1]))), cyl('#e8b84a', [p[0], -0.75, p[2]], 0.025, 0.025, 1.0, null, 6));
        lamps.push(ell('#ffd890', [Math.cos(a + 0.52) * (m.r + 0.04), -0.32, Math.sin(a + 0.52) * (m.r + 0.04)], [0.08, 0.08, 0.08], null, 8, 6));
      }
      hs.push(cyl('#6a4a90', [0, -1.75, 0], m.r - 0.2, m.r, 0.22, null, 40), cyl('#4a3670', [0, -6, 0], 0.5, 0.7, 9, null, 16));
      o.add(join(hs, M.gloss()), join(lamps, M.glow(), false));
      o.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; }); return o;
    }
    if (m.skin === 'trunk' || m.skin === 'sloth' || m.skin === 'feed') {
      const tray = new THREE.Group(), e = m.hw, skin = m.skin;
      const floor = skin === 'trunk' ? [ell('#9a8fae', [0, -0.2, 0], [e * 1.12, 0.2, e * 1.12], null, 24, 10), cyl('#a89cbc', [0, -0.03, 0], e, e, 0.06, null, 32)]
        : skin === 'sloth' ? [box('#8a5c40', [0, -0.1, 0], [e * 2, 0.18, e * 2])] : [box('#d8a860', [0, -0.1, 0], [e * 2, 0.18, e * 2])];
      tray.add(join(floor, skin === 'trunk' ? M.skin() : M.wood()));
      const walls = {};
      for (const [k, dx, dz] of [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]]) {
        const p = [dx * e, 0.18, dz * e], w = dx ? [0.09, 0.09, e] : [e, 0.09, 0.09];
        const g = skin === 'trunk' ? [ell('#9a8fae', p, w.map((v) => v * 1.3))]
          : skin === 'sloth' ? [ell('#b08050', p, w), ell('#6a9a50', [p[0], 0.28, p[2]], [0.17, 0.05, 0.17])]
          : [box('#c08a48', p, w.map((v, i) => i === 1 ? 0.12 : v * 2)), box('#c08a48', [p[0], 0.42, p[2]], w.map((v, i) => i === 1 ? 0.1 : v * 2)), ell('#f0cc60', [dx * (e + 0.05), 0.1, dz * (e + 0.05)], dx ? [0.14, 0.2, e * 0.8] : [e * 0.8, 0.2, 0.14])];
        walls[k] = join(g, skin === 'trunk' ? M.skin() : M.wood()); tray.add(walls[k]);
      }
      o.add(tray);
      // 台を支えるもの。ゾウの鼻、ナマケモノの腕、綱
      let arm, a0;
      if (skin === 'trunk' || skin === 'sloth') {
        const n = 34, im = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(1, 10, 7), skin === 'trunk' ? '#9a8fae' : '#9a8468'), skin === 'trunk' ? M.skin() : M.fur(), n);
        im.frustumCulled = false; im.castShadow = true; o.add(im); arm = im;
        a0 = skin === 'trunk' ? V3(22.8, 11.7, 11.6) : V3(6.2, 11.0, 23.5);
      } else {
        const rope = join([-1, 1].flatMap((k) => [cyl('#8a6a40', [k * e, 3.6, 0], 0.035, 0.035, 7.2, null, 6)]), M.soft(), false); tray.add(rope);
      }
      const d = new THREE.Object3D();
      anim.push(() => {
        tray.position.set(m.px, m.py, m.pz);
        for (const k in walls) walls[k].visible = !(m.open || '').includes(k);
        if (!arm) return;
        const end = V3(m.px, m.py - 0.34, m.pz - (skin === 'sloth' ? 0.75 : 0)), mid = a0.clone().add(end).multiplyScalar(0.5);
        if (skin === 'trunk') mid.y -= 2.0; else mid.y -= 1.4, mid.z -= 0.5;
        const c = new THREE.QuadraticBezierCurve3(a0, mid, end), n = arm.count;
        for (let i = 0; i < n; i++) { const u = i / (n - 1); c.getPoint(u, d.position); d.scale.setScalar(skin === 'trunk' ? lerp(0.52, 0.27, u) : lerp(0.3, 0.2, u)); d.updateMatrix(); arm.setMatrixAt(i, d.matrix); }
        arm.instanceMatrix.needsUpdate = true;
      });
      return o;
    }
    if (m.skin === 'mush') {
      const s = [cyl('#f4e8d8', [0, 0.2, 0], 0.1, 0.15, 0.42, null, 10)];
      o.add(join(s, M.soft()), join([ell('#7ae8c8', [0, 0.45, 0], [0.3, 0.19, 0.3]), ell('#f4fff8', [0.1, 0.61, 0.08], [0.06, 0.03, 0.06]), ell('#f4fff8', [-0.14, 0.57, -0.02], [0.05, 0.03, 0.05])], M.glow(), false));
      const h = halo('#50ffc0', 1.4, 0.45); h.position.y = 0.5; o.add(h);
      o.position.set(m.x, m.y, m.z); anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.scale.set(1 + k, 1 - k, 1 + k); }); return o;
    }
    if (m.skin === 'penguin') {
      const p = penguinDoll(); o.add(p);
      let face = 0;
      anim.push((t) => { o.position.set(m.px, m.py, m.pz); if (Math.abs(m.vz || 0) > 0.1) face = m.vz > 0 ? 0 : PI; p.rotation.y += (face - p.rotation.y) * 0.1; p.rotation.z = Math.sin(t * 7 + m.ph * 9) * 0.14; });
      return o;
    }
    if (m.skin === 'sealion') {
      const s = sealion(), head = s.userData.head;
      s.position.set(-0.25, -0.35, 0); s.rotation.order = 'YXZ'; s.rotation.y = PI / 2; s.scale.setScalar(1.05); o.add(s);
      o.add(join([torus('#ffe8a0', [0, 0.015, 0], m.r * 0.86, 0.035, TAU, [PI / 2, 0, 0], 6, 40)], M.glow(), false));
      o.position.set(m.x, m.y, m.z);
      const rr = rng(31), drops = Array.from({ length: 90 }, () => { const a = rr() * TAU, q = 0.5 + rr() * 2.2; return [Math.cos(a) * q, 2.2 + rr() * 6, Math.sin(a) * q, 0.5 + rr(), rr() < 0.5 ? 0 : 1]; });
      const water = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.13, 6, 4), '#d8f6ff'), M.glow(), drops.length), d = new THREE.Object3D();
      water.frustumCulled = false; water.visible = false; fx(water); o.add(water);
      const face = canvasTex(128, (g, s) => { const h = s / 2; g.fillStyle = 'rgba(255,252,232,1)'; g.beginPath(); g.arc(h, h, h - 4, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,172,206,.75)'; for (const [a, b, c] of [[-0.3, -0.2, 0.24], [0.25, 0.3, 0.17], [0.35, -0.35, 0.1]]) { g.beginPath(); g.arc(h + a * h, h + b * h, c * h, 0, TAU); g.fill(); } });
      const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: face, transparent: true, depthWrite: false, toneMapped: false })), glow = halo('#bfe0ff', 1.6, 0.55);
      moon.scale.setScalar(0.27); moon.visible = glow.visible = false; o.add(fx(moon), glow);
      anim.push((t, w) => {
        const a = w.t - m.hit, on = m.hit > 0 && a < 1.5;
        water.visible = moon.visible = glow.visible = on;
        if (!on) return;
        drops.forEach(([x, y, z, q, side], i) => { d.position.set(x * a + side * 0.2, 0.3 + y * a - 7 * a * a - side * 0.4, z * a + side * a); d.scale.set(q, q * 1.6, q).multiplyScalar(Math.max(0, 1 - a / 1.5)); d.updateMatrix(); water.setMatrixAt(i, d.matrix); });
        water.instanceMatrix.needsUpdate = true;
        const b = w.ball; glow.position.set(b.x - m.x, b.y - m.y, b.z - m.z);
        moon.position.set(glow.position.x + 0.12, glow.position.y + 0.24, glow.position.z + 0.3);
      });
      anim.push((t, w) => { const a = w.t - m.hit, k = m.hit > 0 && a < 1.2 ? Math.sin(Math.min(1, a * 5) * PI / 2) * Math.exp(-a * 1.6) : 0; head.position.y = k * 0.55; head.rotation.x = -k * 0.8 + Math.sin(t * 1.4) * 0.05;
        // はね上げるときは水面から胸まで伸び上がる
        const up = m.hit > 0 && a < 1.5 ? Math.min(1, a * 6) * Math.min(1, (1.5 - a) * 2) : 0; s.position.y = -0.35 + up * 1.15; s.rotation.x = -up * 0.6; s.scale.setScalar(1.05 + up * 0.45); });
      return o;
    }
    return null;
  },
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0d0f30'); q.addColorStop(0.45, '#27265e'); q.addColorStop(0.8, '#4a3a78'); q.addColorStop(1, '#8a5c84'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,250,230,${0.2 + r() * 0.7})`; g.beginPath(); g.arc(r() * W, r() * H * 0.8, r() * r() * H * 0.004 + 0.6, 0, TAU); g.fill(); }
    const x = W * 0.8, y = H * 0.15, R = H * 0.07, h = g.createRadialGradient(x, y, R * 0.6, x, y, R * 4); h.addColorStop(0, 'rgba(220,230,255,.4)'); h.addColorStop(1, 'rgba(220,230,255,0)'); g.fillStyle = h; g.fillRect(x - R * 4, y - R * 4, R * 8, R * 8);
    g.fillStyle = '#f4f2e4'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    g.fillStyle = 'rgba(160,170,200,.35)'; for (const [a, b, c] of [[-0.3, -0.2, 0.24], [0.25, 0.3, 0.17], [0.35, -0.35, 0.1]]) { g.beginPath(); g.arc(x + a * R, y + b * R, c * R, 0, TAU); g.fill(); }
  },
  build(kit) {
    const { base, group: decor, anim, lv, r } = kit;
    const add = (o) => (base.add(o), o);
    const sheet = (skin) => lv.sheets.filter((s) => s.skin === skin);
    const [hill] = sheet('hill'), [mom] = sheet('mom'), [b1, b2] = sheet('branch'), [ice] = sheet('floe').filter((s) => !s.round), [floe] = sheet('floe').filter((s) => s.round), [neck] = sheet('neck');

    // 地面。場所ごとに色を変え、ゆるくうねらせる
    {
      const g = new THREE.PlaneGeometry(130, 130, 90, 90); g.rotateX(-PI / 2); g.translate(18, 0, 20);
      const A = g.attributes.position, col = new Float32Array(A.count * 3), cs = ['#1e3a62', '#2a3a70', '#12483c', '#14366e', '#6a4428'].map(lin), c = new THREE.Color();
      for (let i = 0; i < A.count; i++) {
        const x = A.getX(i), z = A.getZ(i), wx = x + Math.sin(z * 0.4) * 2, wz = z + Math.sin(x * 0.35) * 2;
        A.setY(i, GROUND + Math.sin(x * 0.31) * Math.cos(z * 0.27) * 0.5);
        c.copy(cs[zoneOf(wx, wz)]).multiplyScalar(0.85 + 0.3 * r()); col.set([c.r, c.g, c.b], i * 3);
        A.setX(i, x); g.attributes.uv.setXY(i, x / 5, z / 5);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, phys({ vertexColors: true, map: P.grass(), roughness: 0.95 })); m.receiveShadow = true; add(m);
    }
    // ── 1 閉園の門と広場
    // 低い石畳の丘。上の段は石段、その下は草の斜面と植えこみ
    add(mound(6.5, 1.5, 7.6, 4.3, [[0, 12.86, '#9a8a90'], [0.12, 12.45, '#c8b0a0'], [0.75, 12.4, '#86788c'], [0.8, 11.95, '#c0a898'], [1.45, 11.9, '#7a7088'], [1.5, 11.45, '#a89490']], M.stone()));
    add(mound(6.5, 1.5, 7.6, 4.3, [[1.45, 11.5, '#2f6a52'], [2.3, 10.5, '#34705a'], [3.6, 8.2, '#265a50'], [5.4, 4.6, '#1e4a4c'], [7.6, GROUND, '#1c3a50']], M.leaf(), 0.7));
    {
      const bush = [], bloom = [];
      for (let i = 0; i < 70; i++) {
        const a = r() * TAU, d = 1.7 + r() * 2.2, c = Math.cos(a), sn = Math.sin(a), x = 6.5 + Math.sign(c) * Math.sqrt(Math.abs(c)) * (7.6 + d), z = 1.5 + Math.sign(sn) * Math.sqrt(Math.abs(sn)) * (4.3 + d);
        const y = d < 2.3 ? lerp(11.5, 10.5, (d - 1.45) / 0.85) : lerp(10.5, 8.2, (d - 2.3) / 1.3), q = 0.3 + r() * 0.4;
        // ゾウの丘へ下りる道はあける
        if (z > 4 && x > 9 && x < 17) continue;
        bush.push(ell(['#2e7450', '#3c8a5c', '#24604c'][i % 3], [x, y + q * 0.4, z], [q, q * 0.8, q], null, 7, 5));
        if (i % 3 === 0) for (let k = 0; k < 3; k++) bloom.push(ell(['#ffb068', '#ffe0a0', '#ff8a7a'][k], [x + (r() - 0.5) * q, y + q * 1.1, z + (r() - 0.5) * q], [0.07, 0.07, 0.07], null, 6, 4));
      }
      add(join(bush, M.leaf(), false)); add(join(bloom, M.glow(), false));
    }
    {
      // 門。丸い柱と、月の形の看板
      const s = [], lamps = [];
      for (const z of [0.4, 4.6]) s.push(cyl('#8a5c48', [-0.35, 14.4, z], 0.26, 0.3, 3.2), ell('#e8b84a', [-0.35, 16.1, z], [0.34, 0.34, 0.34]));
      s.push(torus('#a8705a', [-0.35, 15.2, 2.5], 2.1, 0.2, PI, [0, PI / 2, 0], 10, 32), cyl('#f4dca8', [-0.35, 17.45, 2.5], 0.62, 0.62, 0.14, [0, 0, PI / 2], 28), ell('#8a62c0', [-0.26, 17.5, 2.72], [0.04, 0.42, 0.42]));
      for (let i = 0; i < 9; i++) s.push(cyl('#6a4a78', [-0.3, 13.55, -0.2 - i * 0.42], 0.09, 0.09, 1.1, null, 6), cyl('#6a4a78', [-0.3, 13.55, 5.2 + i * 0.42], 0.09, 0.09, 1.1, null, 6));
      // 動物の形の鉄かざり。門の上に横顔を並べる
      const E = (z, y, a, b, t = 0, c = '#e8b060') => ell(c, [-0.35, y, z], [0.07, b, a], [t, 0, 0], 10, 8);
      s.push(E(1.3, 17.15, 0.5, 0.36), E(0.8, 17.4, 0.28, 0.27), E(0.52, 17.1, 0.07, 0.36, 0.3), E(0.95, 17.38, 0.14, 0.24, 0, '#c8904c'), E(1.05, 16.75, 0.1, 0.24), E(1.55, 16.75, 0.1, 0.24));
      s.push(E(3.6, 17.1, 0.42, 0.28), E(3.95, 17.7, 0.11, 0.62, 0.35), E(4.25, 18.3, 0.27, 0.15, 0.3), E(4.14, 18.52, 0.04, 0.16), E(3.4, 16.72, 0.06, 0.32), E(3.78, 16.72, 0.06, 0.32));
      s.push(E(2.5, 18.15, 0.2, 0.28), E(2.5, 18.52, 0.16, 0.16), E(2.36, 18.68, 0.05, 0.1, -0.4), E(2.64, 18.68, 0.05, 0.1, 0.4));
      for (let i = 0; i < 13; i++) { const z = 0.75 + i * 0.29; if (Math.abs(z - 2.5) > 0.9) s.push(cyl('#4a3a5c', [-0.35, 13.7, z], 0.04, 0.04, 1.4, null, 5), cone('#e8b060', [-0.35, 14.5, z], 0.08, 0.22, null, 5)); }
      for (const z of [0.4, 4.6]) { const h = add(halo('#ffaa50', 2.2, 0.75)); h.position.set(-0.35, 16.1, z); }
      add(join(s, M.gloss(), false));
      // 足もとの灯りだまり
      const pool = new THREE.MeshBasicMaterial({ map: haloTex(), color: '#ff9a3a', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
      const puddle = (x, z, w) => { const p = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, w), pool)); p.rotation.x = -PI / 2; p.position.set(x, 13.012, z); return add(p); };
      puddle(0.6, 0.9, 2.4); puddle(0.6, 4.1, 2.4);
      // 灯りは、玉が先へ進むとひとつずつ消える
      const spots = [[0.4, 4.6], [2.6, 0.35], [4.6, 0.35], [9.6, 0.35], [12.6, 0.35], [12.6, 4.4]];
      spots.forEach(([x, z], i) => {
        add(join([cyl('#3c3060', [x, 14.0, z], 0.045, 0.07, 2, null, 8), cyl('#3c3060', [x, 15.35, z], 0.04, 0.24, 0.18, null, 8)], M.gloss()));
        const pl = puddle(Math.min(12.1, Math.max(0.9, x)), Math.min(4.1, Math.max(0.9, z)), 2.6);
        const b = add(join([ell('#ffd27a', [0, 0, 0], [0.17, 0.2, 0.17])], M.glow(), false)), h = add(halo('#ffaa50', 2.6, 0.8)); b.position.set(x, 15.12, z); h.position.copy(b.position);
        anim.push((t, w) => { const off = w.t > 3 + i * 2.6; h.visible = pl.visible = !off; b.scale.setScalar(off ? 0.4 : 1); });
      });
      // 客の忘れた風船と、店じまいした売店。しまの日よけと、たたんだ椅子
      const stall = [box('#8a5a48', [2.6, 13.35, -1.7], [2.6, 1.0, 1.1]), box('#c89060', [2.6, 13.9, -1.7], [2.8, 0.12, 1.3]), box('#4a3450', [2.6, 14.4, -2.3], [2.4, 1.1, 0.12])];
      for (const x of [1.3, 3.9]) stall.push(cyl('#6a4a50', [x, 13.9, -1.15], 0.05, 0.05, 2.1, null, 6));
      for (let i = 0; i < 9; i++) { const x = 1.24 + i * 0.34, c = i & 1 ? '#fff0d0' : '#e0604c'; stall.push(box(c, [x, 15.1, -1.5], [0.34, 0.07, 1.45], [0.34, 0, 0]), ell(c, [x, 14.82, -0.82], [0.17, 0.16, 0.05], null, 8, 6)); }
      for (let i = 0; i < 4; i++) { const x = 5.2 + i * 0.3, z = -1.6 - i * 0.06; for (const k of [-1, 1]) stall.push(limb('#b87a48', [x, 13.0, z + k * 0.28], [x + 0.34, 14.0, z - k * 0.05], 0.035, 0.035, 5)); stall.push(box(i & 1 ? '#e0a060' : '#c8704c', [x + 0.27, 13.85, z], [0.07, 0.55, 0.6], [0, 0, -0.33])); }
      add(join(stall, M.gloss(), false));
      for (const x of [1.7, 3.5]) { add(join([ell('#ffd27a', [x, 14.55, -1.1], [0.12, 0.15, 0.12])], M.glow(), false)); const h = add(halo('#ffa040', 2.0, 0.7)); h.position.set(x, 14.55, -1.1); }
      puddle(2.8, 0.6, 3.0);
      const bl = [['#ff8a9a', 3.6, 16.2, -1.6], ['#8ac8ff', 4.3, 16.8, -1.2], ['#ffd86a', 3.9, 17.3, -2.0]].map(([c, x, y, z]) => { const q = add(group(join([ell(c, [0, 0, 0], [0.34, 0.42, 0.34]), cyl('#d8d0e8', [0, -1.0, 0], 0.008, 0.008, 1.2, null, 4)], M.gloss()))); q.position.set(x, y, z); return q; });
      anim.push((t) => bl.forEach((q, i) => { q.position.x += Math.sin(t * 0.8 + i * 2) * 0.002; q.rotation.z = Math.sin(t * 0.9 + i) * 0.1; }));
    }
    // ── 2 ゾウの丘
    add(loft(hill.line, { mat: M.stone(), colors: ['#5a7096', '#465a80', '#6a82a4'], bottom: GROUND, flare: 1.1, rough: 0.35, stripe: 1, n: 34 }));
    add(loft(straight([14.9, 11.45, 11.5], [18.05, 11.45, 11.5], 1.5), { mat: M.stone(), colors: ['#5a7096', '#465a80'], bottom: GROUND, flare: 0.7, rough: 0.3, stripe: 1, n: 8 }));
    {
      // 横になって眠る母ゾウ。背中が道。寝息で胴がふくらむ
      const body = add(loft(mom.line, { mat: M.skin(), colors: ['#988cae', '#8a7ea2', '#7a6e92'], bottom: 7.4, flare: 2.5, round: 0.8, dome: 1, pinch: 0.2, cap: 1, n: 48, rings: 10, top: 0.2, rough: 0.05 }));
      // 背中を回りこむしわ
      const creases = [0.22, 0.34, 0.47, 0.6, 0.73].flatMap((u) => {
        const p = mom.line(u), a = mom.line(u - 0.01), b = mom.line(u + 0.01), l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, cap = Math.sin(PI * (0.04 + 0.92 * u)) ** 0.35;
        return [-1, 1].map((side) => hose('#62567a', [0.08, 0.25, 0.42, 0.6, 0.75].map((q, i) => { const w = p[3] * (0.97 - 0.2 * q) + 2.5 * Math.sin(q * PI * 0.8) * cap + 0.03, z = (i - 2) * (i - 2) * 0.07; return [p[0] + nx * side * w + z * nz, lerp(p[1] - 0.2, 7.4, q * q), p[2] + nz * side * w - z * nx]; }), 0.07, 0.03, 12, 5));
      });
      const lines = add(join(creases, M.skin(), false));
      // 肩、おなか、おしり。道の下から両わきへ丸くはり出す
      const big = add(join([ell('#8c80a4', [19.4, 10.0, 14.9], [3.7, 2.35, 2.5], null, 24, 14), ell('#958aac', [19.3, 9.65, 17.8], [4.2, 2.45, 2.6], null, 24, 14), ell('#877a9e', [18.3, 8.9, 20.8], [3.6, 2.4, 2.6], [0, -0.3, 0], 24, 14)], M.skin(), false));
      anim.push((t, w) => { const k = Math.sin(TAU * w.t / 4.2); body.position.y = big.position.y = lines.position.y = 0.12 * k; });
      const fold = [], knee = '#968aac';
      for (const [a, b, c] of [[[21.6, 9.6, 14.0], [24.8, 8.0, 14.4], [22.8, 7.6, 16.6]], [[20.8, 8.8, 20.2], [23.6, 7.2, 21.2], [21.2, 6.8, 23.2]]]) {
        fold.push(limb(knee, a, b, 1.25, 0.85, 16), limb(knee, b, c, 0.8, 0.7, 16), ell(knee, c, [0.78, 0.62, 0.78], null, 16, 12));
        for (let k = -1; k <= 1; k++) fold.push(ell('#eee0d2', [c[0] + 0.42 + Math.abs(k) * -0.08, c[1] - 0.12, c[2] + k * 0.38], [0.2, 0.2, 0.17]));
      }
      for (const [x, y, z, rr] of [[22.6, 10.3, 16.4, 2.0], [22.1, 9.7, 19.4, 1.8], [22.4, 10.6, 13.4, 1.6]]) for (let k = 0; k < 2; k++) fold.push(hose('#6a5e82', [[x - 0.5, y + rr * 0.55, z + k * 0.3], [x + 0.35, y, z + k * 0.34], [x + 0.2, y - rr * 0.7, z + k * 0.3]], 0.05, 0.03, 12, 5));
      fold.push(hose('#8e83a4', [[17.3, 9.8, 22.8], [16.6, 9.2, 23.8], [17.6, 7.6, 23.6]], 0.3, 0.1));
      add(join(fold, M.skin(), false));
      add(join([ell('#2c6450', [20.6, 3.4, 17.4], [6.6, 4.4, 7.6], null, 28, 16), ell('#347058', [24.2, 5.6, 17.6], [3.2, 2.8, 3.2], null, 20, 14)], M.leaf(), false));
      const head = add(join(elephantHead('#9a8fae', '#c890b0', false), M.skin())); at(head, 21.8, 12.1, 10.4, 0.7, 2.05); head.rotation.z = -0.12;
      anim.push((t, w) => { head.position.y = 12.1 + 0.09 * Math.sin(TAU * w.t / 4.2); });
      // 子ゾウは、母の鼻に抱かれて手前で眠る
      add(join([hose('#978bad', [[22.9, 11.5, 11.8], [25.8, 10.2, 13.6], [27.2, 9.0, 17.0], [26.6, 8.6, 19.4], [24.6, 8.8, 20.4], [23.3, 9.8, 19.8]], 0.8, 0.26, 36, 12)], M.skin()));
      const calf = add(join(babyElephant('#bcaed0', '#eaa8c0'), M.skin())); at(calf, 24.5, 8.5, 17.8, 0.75, 2.35);
      anim.push((t, w) => { calf.scale.y = 2.35 * (1 + 0.035 * Math.sin(TAU * w.t / 2.9)); });
      const zs = []; for (let i = 0; i < 3; i++) { const z = add(join([box('#e8f0ff', [0, 0.16, 0], [0.34, 0.06, 0.04]), box('#e8f0ff', [0, 0, 0], [0.42, 0.06, 0.04], [0, 0, 0.72]), box('#e8f0ff', [0, -0.16, 0], [0.34, 0.06, 0.04])], M.glow(), false)); z.rotation.y = PI / 4; fx(z); zs.push(z); }
      anim.push((t) => zs.forEach((z, i) => { const k = (t / 4.2 + i / 3) % 1; z.position.set(24.6 + k * 1.2 + Math.sin(k * 7) * 0.2, 12.2 + k * 2.4, 17.8 - k * 0.6); z.scale.setScalar(Math.sin(k * PI) * (0.5 + k)); }));
    }
    // ── 3 夜の森
    add(loft(b1.line, { mat: M.leaf(), colors: ['#7a5238', '#5c3c2a'], drop: 1.1, pinch: 0.55, flare: 0.1, n: 24, rough: 0.15 }));
    add(loft(b2.line, { mat: M.leaf(), colors: ['#7a5238', '#5c3c2a'], drop: 1.2, pinch: 0.55, flare: 0.1, n: 36, rough: 0.15 }));
    add(loft(straight([14.9, 10.4, 24.5], [19, 10.4, 24.5], 1.55), { mat: M.leaf(), colors: ['#2c6448', '#6a4630', '#4a3020'], bottom: GROUND, flare: 2.2, round: 0.55, rings: 7, rough: 0.6, n: 10 }));
    add(loft(straight([-0.05, 9.3, 25.5], [3, 9.3, 25.5], 1.55), { mat: M.leaf(), colors: ['#2c6448', '#6a4630', '#4a3020'], bottom: GROUND, flare: 2.2, round: 0.55, rings: 7, rough: 0.6, n: 8 }));
    add(loft(straight([4.9, 6.35, 35.5], [9, 6.35, 35.5], 1.5), { mat: M.ice(), colors: ['#d8f0ff', '#8ac0f0', '#5a90d8'], bottom: GROUND, flare: 0.7, rough: 0.6, stripe: 1, n: 8 }));
    {
      // 丸い葉の大きな木。道より奥に置く
      const trunks = [], leaves = [], greens = ['#1c5a44', '#256e4e', '#17483c', '#338058'];
      const tree = (x, z, top, s) => {
        trunks.push(limb('#4a3424', [x, GROUND, z], [x + 0.2, top, z], 0.55 * s, 0.3 * s), limb('#4a3424', [x, top - 1.6, z], [x + 1.3 * s, top - 0.6, z + 0.3], 0.2 * s, 0.12 * s));
        for (let i = 0; i < 7; i++) leaves.push(ell(greens[i % 4], [x + (r() - 0.5) * 2.8 * s, top + 0.4 + (r() - 0.3) * 1.8 * s, z + (r() - 0.5) * 2.8 * s], [1.1 * s, 0.8 * s, 1.1 * s], null, 10, 7));
      };
      for (const [x, z, h, s] of [[11, 19.5, 12.4, 1.1], [6.5, 21, 12.8, 1.3], [1.5, 20, 11.8, 1.2], [-3, 24, 11.6, 1.3], [-4, 30, 10.4, 1.2], [-3.5, 36, 9.2, 1.1], [14, 18, 11, 0.8], [1, 41, 6.6, 0.9]]) tree(x, z, h, s);
      add(join(trunks, M.fur(), false)); add(join(leaves, M.leaf(), false));
      // ナマケモノは腕の先の台を持つ。上の枝にぶら下がる
      add(join([limb('#4a3424', [1.5, 12.3, 20], [7.5, 12.5, 23.3], 0.34, 0.18)], M.fur()));
      const sl = add(sloth()); at(sl, 6.4, 11.05, 23.55, 0.45, 1.25);
      anim.push((t) => { sl.rotation.z = Math.sin(t * 0.7) * 0.05; });
      const blink = [];
      const eyed = (o, x, y, z, yaw, s, ph) => { at(o, x, y, z, yaw, s); add(o); blink.push([o.userData.eyes, ph]); return o; };
      // 木の台と枝の上の夜の動物
      add(join([limb('#4a3424', [-0.5, 9.6, 27], [-1.6, 10.3, 28.2], 0.3, 0.22), limb('#4a3424', [-2.5, 6.5, 33], [0.4, 7.6, 30.2], 0.3, 0.16), limb('#4a3424', [13.2, 10.2, 22.4], [15.4, 10.3, 23.2], 0.26, 0.18), cyl('#4a3424', [-1.3, 4.5, 31.5], 0.3, 0.45, 8, null, 10)], M.fur()));
      eyed(owl('#8a6440', '#e8d0a8'), 0.45, 9.46, 24.35, 0.7, 1.0, 0);
      eyed(owl('#b0a8c0', '#f4f0f8'), -0.3, 7.5, 30.0, 1.1, 1.15, 2.1);
      eyed(lemur(), 14.1, 10.45, 22.75, 0.4, 1.15, 1.1);
      eyed(lemur(), -0.9, 10.0, 27.55, 0.9, 1.1, 3.4);
      eyed(owl('#7a5a8a', '#d8c8e8'), 17.9, 10.56, 23.35, 0.5, 0.8, 4.0);
      anim.push((t) => blink.forEach(([e, ph]) => { const k = (t + ph) % 4.3; e.visible = k > 0.16; }));
      for (const [x, y, z, s] of [[8.2, 12.25, 23.1, 1.2], [3.5, 12.1, 21.4, 1.0], [0.2, 10.0, 28.5, 0.85]]) { const b = add(bat()); at(b, x, y, z, 0.8, s); anim.push((t) => { b.rotation.z = Math.sin(t * 0.9 + x) * 0.07; }); }
      // ホタルと、葉の間の月の光
      const fly = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.055, 6, 4), '#d8ff70'), M.glow(), 70), spots = Array.from({ length: 70 }, () => [-2 + r() * 18, 6 + r() * 6, 22 + r() * 13, r() * 9]), d = new THREE.Object3D();
      fly.frustumCulled = false; fx(fly); add(fly);
      anim.push((t) => { spots.forEach(([x, y, z, p], i) => { d.position.set(x + Math.sin(t * 0.6 + p) * 0.5, y + Math.sin(t * 0.9 + p * 2) * 0.35, z + Math.cos(t * 0.5 + p) * 0.5); d.scale.setScalar(0.5 + 0.8 * Math.max(0, Math.sin(t * 2.2 + p * 5))); d.updateMatrix(); fly.setMatrixAt(i, d.matrix); }); fly.instanceMatrix.needsUpdate = true; });
      const beamTex = pic('beam', 128, (g, s) => { const q = g.createLinearGradient(0, 0, s, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,.1)'); v.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, s, s); });
      const beam = new THREE.MeshBasicMaterial({ map: beamTex, color: '#b8ffe0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      for (const [x, z, w] of [[12, 22.5, 1.6], [6, 24, 2.2], [1, 29, 1.8], [3, 34, 1.3]]) { const p = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, 12), beam)); p.position.set(x, 11, z); p.rotation.set(0, PI / 4, -0.35); add(p); }
    }
    // ── 4 ペンギンの氷とアシカのプール
    add(loft(ice.line, { mat: M.ice(), colors: ['#d8f0ff', '#8ac0f0', '#5a90d8'], bottom: 3.0, pinch: -0.0, flare: 0.8, rough: 0.7, stripe: 1, n: 26 }));
    add(loft(straight([16.9, 5.6, 35.5], [20, 5.6, 35.5], 1.55), { mat: M.ice(), colors: ['#d8f0ff', '#8ac0f0', '#5a90d8'], bottom: 2.6, flare: 0.5, rough: 0.6, stripe: 1, n: 8 }));
    {
      const berg = new THREE.CylinderGeometry(3.45, 2.6, 2.6, 11, 3); const A = berg.attributes.position; for (let i = 0; i < A.count; i++) if (A.getY(i) < 1) A.setXYZ(i, A.getX(i) * (1 + Math.sin(i * 7.3) * 0.12), A.getY(i), A.getZ(i) * (1 + Math.cos(i * 5.1) * 0.12));
      berg.computeVertexNormals();
      add(join([tint(berg, '#a8d4f8', mtx([28.4, 3.6, 35.5]))], M.ice()));
      // 水。下から青く光り、岸へ行くほど深い色。月のゆらぐ映りを置く
      const wg = new THREE.RingGeometry(0.001, 1, 48, 10), wp = wg.attributes.position, wc = new Float32Array(wp.count * 3), deep = lin('#0a2458'), shine = lin('#3aa8e8'), c = new THREE.Color();
      for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), y = wp.getY(i), d = Math.hypot(x, y), k = Math.min(1, Math.max(0, d * d + Math.sin(x * 23 + y * 9) * Math.sin(y * 17) * 0.14)); c.copy(shine).lerp(deep, k).toArray(wc, i * 3); }
      wg.setAttribute('color', new THREE.BufferAttribute(wc, 3));
      const water = new THREE.Mesh(wg, phys({ vertexColors: true, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.86, emissive: lin('#08306a'), emissiveIntensity: 0.5 }));
      water.rotation.x = -PI / 2; water.scale.set(14, 8, 1); water.position.set(20, 3.3, 36); fx(water); add(water);
      const gleams = []; for (let i = 0; i < 12; i++) gleams.push(fx(add(join([ell('#bfe8ff', [0, 0, 0], [1, 0.01, 0.06], null, 10, 4)], M.glow(), false))));
      anim.push((t) => gleams.forEach((g, i) => { g.position.set(27.5 + Math.sin(t * 0.8 + i * 2.1) * 0.5, 3.33, 39.2 + i * 0.3); g.scale.x = (1.5 - Math.abs(i - 6) * 0.17) * (0.7 + Math.sin(t * 2 + i * 1.7) * 0.3); g.rotation.y = PI / 4; }));
      const rings = []; for (let i = 0; i < 9; i++) { const q = fx(add(join([torus('#8ae0ff', [0, 0, 0], 1, 0.025, TAU, [PI / 2, 0, 0], 4, 40)], M.glow(), false))); rings.push([q, 9 + r() * 22, 30.5 + r() * 11, r()]); }
      anim.push((t) => rings.forEach(([q, x, z, p]) => { const k = (t * 0.22 + p) % 1; q.position.set(x, 3.34, z); q.scale.set(0.2 + k * 1.4, 1, 0.2 + k * 1.4); q.visible = k < 0.8; }));
      const bubbles = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.07, 6, 4), '#c8f4ff'), M.glow(), 50), bs = Array.from({ length: 50 }, () => [20 + r() * 6, r(), 33 + r() * 6]), d = new THREE.Object3D();
      bubbles.frustumCulled = false; fx(bubbles); add(bubbles);
      anim.push((t) => { bs.forEach(([x, p, z], i) => { const k = (t * 0.3 + p) % 1; d.position.set(x + Math.sin(t + p * 9) * 0.15, 3.3 + k * 2.4, z); d.scale.setScalar(1 - k); d.updateMatrix(); bubbles.setMatrixAt(i, d.matrix); }); bubbles.instanceMatrix.needsUpdate = true; });
      // 水の中を泳ぐ 2 頭と、氷の上の寝ぼけた列
      const swim = [0, 1].map((i) => { const s = add(sealion()); s.scale.setScalar(1.1); return s; });
      anim.push((t) => swim.forEach((s, i) => { const a = t * 0.45 + i * PI; s.position.set(23 + Math.cos(a) * 2.6, 3.5 + Math.max(0, Math.sin(a * 3)) * 0.35, 39.6 + Math.sin(a) * 1.4); s.rotation.y = Math.atan2(-Math.sin(a) * 2.6, Math.cos(a) * 1.4); }));
      add(loft(straight([8, 5.3, 32.2], [17, 5.0, 32.2], 0.8), { mat: M.ice(), colors: ['#e8f8ff', '#8ac0f0'], bottom: 2.8, flare: 0.4, rough: 0.4, n: 14 }));
      const line = [];
      for (let i = 0; i < 7; i++) { const p = add(penguinDoll()); at(p, 9 + i * 1.15, 5.3 - i * 0.04, 32.3 + (i % 2) * 0.2, i === 4 ? -PI / 2 + 0.2 : PI / 2 - 0.5, i === 6 ? 0.75 : 1.1); line.push(p); }
      anim.push((t) => line.forEach((p, i) => { p.rotation.z = Math.sin(t * 2 - i * 0.7) * 0.1; }));
    }
    for (const [x, z, w, d, y] of [[5, 34, 4, 3, 6.48], [17, 34, 3, 3, 5.68]]) {
      const top = fx(new THREE.Mesh(tint(new THREE.PlaneGeometry(w, d), '#dcefff'), M.ice())); top.rotation.x = -PI / 2; top.position.set(x + w / 2, y + 0.006, z + d / 2); top.receiveShadow = true; add(top);
    }
    // ── 5 キリンの家
    add(loft(neck.line, { mat: M.patch(), colors: ['#ffffff'], drop: 0.9, pinch: 0.45, flare: 0.25, round: 1, n: 60, rings: 5, top: 0.3 }));
    add(loft(straight([28.9, 4.35, 39.5], [37.1, 4.35, 39.5], 2.6), { mat: M.straw(), colors: ['#e8bc58', '#b88430', '#f4d070'], bottom: GROUND, flare: 0.8, rough: 0.5, stripe: 1, n: 16 }));
    add(loft(straight([32.9, 4.36, 37], [37.1, 4.36, 37], 1.1), { mat: M.straw(), colors: ['#e8bc58', '#b88430'], bottom: GROUND, flare: 0.6, rough: 0.4, n: 8 }));
    {
      // 長い首のすべり台の上で、眠る頭
      const head = add(giraffeHead(false, false)); at(head, 31.5, 11.9, 33.4, 0.7, 1.45);
      add(join([hose('#ffffff', [[32.7, 10.4, 34.2], [31.8, 10.8, 33.5], [31.5, 11.5, 33.3]], 0.75, 0.5)], M.patch()));
      anim.push((t) => { head.rotation.x = 0.12 + Math.sin(t * 1.2) * 0.04; });
      // 家の骨組みと、暖かい電球
      const s = [], glow = [];
      for (const [x, z, h] of [[28.6, 36.6, 8.8], [28.6, 42.4, 7.8], [37.6, 35.4, 9.2]]) s.push(cyl('#9a6438', [x, (GROUND + h) / 2, z], 0.22, 0.26, h - GROUND, null, 10), ell('#c89048', [x, h + 0.1, z], [0.3, 0.2, 0.3]));
      for (let i = 0; i < 9; i++) s.push(box(i & 1 ? '#b87a44' : '#a86c3a', [28.45, 5.9, 36.9 + i * 0.66], [0.16, 2.6 - (i % 3) * 0.12, 0.6]));
      s.push(limb('#9a6438', [28.6, 8.5, 36.6], [37.6, 9.0, 35.4], 0.14, 0.14), limb('#9a6438', [28.6, 8.5, 36.6], [28.6, 7.6, 42.4], 0.14, 0.14));
      add(join(s, M.wood()));
      for (const [x, y, z] of [[29.4, 7.4, 37.2], [32.5, 7.7, 35.9], [28.9, 6.6, 40.5]]) {
        add(join([cyl('#6a4a30', [x, y + 0.55, z], 0.012, 0.012, 1.0, null, 4), cyl('#6a4a30', [x, y + 0.2, z], 0.08, 0.14, 0.14, null, 10)], M.wood(), false));
        add(join([ell('#ffd68a', [x, y, z], [0.16, 0.2, 0.16])], M.glow(), false)); const h = add(halo('#ffb048', 3.6, 0.8)); h.position.set(x, y, z);
      }
      const bales = [];
      for (const [x, y, z, a] of [[28.0, 4.6, 43, 0.4], [30, 4.4, 43.4, -0.2], [37.8, 4.8, 39.5, 1.4], [38.2, 4.6, 41.5, 1.1], [31.6, 4.3, 35.4, 0.1]]) bales.push(cyl('#f0c860', [x, y, z], 0.62, 0.62, 1.2, [PI / 2, 0, a], 16), torus('#a07028', [x, y, z], 0.64, 0.04, TAU, [0, a, 0], 4, 20));
      add(join(bales, M.straw()));
    }
    // ── 遠景。奥へうねる園内の道、動物の家の窓明かり、枝のある木
    {
      const trees = [], houses = [], lights = [], ways = [
        [[4, -6], [-2, -8], [-2, -13], [-9, -15], [-9, -21], [-17, -23], [-18, -31]],
        [[-4, 2], [-10, 3], [-11, 11], [-18, 13], [-17, 21], [-24, 26], [-23, 36]],
        [[4, -6], [12, -8], [17, -4], [24, -6], [28, 1], [36, 3]],
      ], near = [], glows = [];
      const Y = GROUND + 0.58, road = new THREE.MeshBasicMaterial({ color: '#8a7088' });
      for (const way of ways) {
        const c = new THREE.CatmullRomCurve3(way.map(([x, z]) => V3(x, Y, z))), pos = [], idx = [];
        for (let i = 0; i <= 60; i++) {
          const p = c.getPoint(i / 60), t = c.getTangent(i / 60); near.push(p);
          pos.push(p.x - t.z * 0.65, Y, p.z + t.x * 0.65, p.x + t.z * 0.65, Y, p.z - t.x * 0.65);
          if (i < 60) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
          if (i % 9 === 4) { const x = p.x - t.z * 1.1, z = p.z + t.x * 1.1; houses.push(cyl('#3a3458', [x, Y + 0.8, z], 0.05, 0.08, 1.6, null, 5)); lights.push(ell('#ffc468', [x, Y + 1.7, z], [0.2, 0.22, 0.2], null, 6, 5)); glows.push([x, z, 3.6]); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
        road.side = THREE.DoubleSide; add(fx(new THREE.Mesh(g, road)));
      }
      const homes = [[-6, -9, '#a85860'], [-5, -18, '#5878b0'], [-13, -27, '#a87848'], [-7, 7, '#688a68'], [-14, 17, '#8a62a0'], [-20, 31, '#a85860'], [15, -11, '#5878b0'], [27, -10, '#a87848'], [-15, -16, '#688a68']];
      for (const [x, z, c] of homes) {
        houses.push(box('#54486a', [x, GROUND + 1.3, z], [3, 1.8, 2.4]), cone(c, [x, GROUND + 3.0, z], 2.5, 1.6, [0, PI / 4, 0], 4));
        for (const k of [-0.7, 0.7]) lights.push(box('#ffcc70', [x + 1.51, GROUND + 1.4, z + k * 0.8], [0.04, 0.62, 0.5]), box('#ffcc70', [x + k, GROUND + 1.4, z + 1.21], [0.5, 0.62, 0.04]));
        glows.push([x + 2, z + 1.8, 5.5]);
      }
      const inCourse = [[2.5, 2.5], [8, 2.5], [11, 5], [13, 10], [17, 11.5], [19, 15], [18, 20], [17, 24], [11, 25], [3, 25], [2, 31], [5, 35], [11, 35], [18, 35], [24, 36], [28, 36], [33, 34], [38, 31], [34, 39], [31, 40], [23, 12], [23, 17]];
      for (let i = 0; i < 100; i++) {
        const x = -24 + r() * 68, z = -26 + r() * 74;
        if (inCourse.some(([a, b]) => Math.hypot(x - a, z - b) < 6.5 || (x + z > a + b && Math.hypot(x - a - 4, z - b - 4) < 7))) continue;
        if (near.some((p) => Math.hypot(x - p.x, z - p.z) < 2) || homes.some(([a, b]) => Math.hypot(x - a, z - b) < 3.5)) continue;
        const c = ['#24605a', '#2c5a78', '#2a6a50', '#3a5a6a'][i % 4], h = 1.8 + r() * 1.8, y = GROUND + h, wood = '#6a4a48';
        trees.push(limb(wood, [x, GROUND, z], [x, y, z], 0.24, 0.13, 5)[0]);
        for (const [dx, dy, dz] of [[0.9, 0.7, 0.1], [-0.6, 0.9, 0.5], [-0.1, 1.5, -0.5]]) trees.push(limb(wood, [x, y - 0.6, z], [x + dx, y + dy, z + dz], 0.1, 0.05, 4)[0], ell(c, [x + dx, y + dy + 0.2, z + dz], [0.68, 0.5, 0.68], null, 7, 5));
      }
      // 道と家の前の灯りだまりは、まとめて 1 回で描く
      const spill = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: haloTex(), color: '#ff9a3a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), glows.length);
      glows.forEach(([x, z, w], i) => spill.setMatrixAt(i, mtx([x, Y + 0.05, z], null, [w, 1, w])));
      spill.frustumCulled = false; add(fx(spill));
      add(join(trees, M.soft(), false)); add(join(houses, M.soft(), false)); add(join(lights, M.glow(), false));
    }
    // ── 見回りの飼育員。いつも少し先を歩いている
    {
      const k = add(keeper()), way = [[4.3, 13, 0.9], [11.9, 13, 3.4], [16.7, 11.48, 10.5], [15.8, 10.56, 23.8], [0.8, 9.46, 26.4], [7.9, 6.48, 34.7], [28.8, 5.35, 33.7], [30.4, 4.45, 41]];
      at(k, ...way[0], 0.8, 0.95);
      anim.push((t, w) => {
        const p = way[Math.min(way.length - 1, w.checkIndex + 1)];
        const dx = p[0] - k.position.x, dz = p[2] - k.position.z, d = Math.hypot(dx, dz);
        if (d > 7 || w.t < 0.5) k.position.set(...p);
        else if (d > 0.05) { const s = Math.min(d, 0.04); k.position.x += dx / d * s; k.position.z += dz / d * s; k.position.y += (p[1] - k.position.y) * 0.1; }
        k.rotation.y = d > 0.1 ? Math.atan2(dx, dz) : 0.8; k.rotation.z = d > 0.1 ? Math.sin(t * 9) * 0.08 : 0;
      });
    }
    this.finale(kit);
    // 夜の影は薄いので、重い形は影を落とさない（三角形の予算）
    for (const g of [base, decor]) g.traverse((o) => { if (o.isMesh && o.castShadow && o.geometry.attributes.position.count > 2800) o.castShadow = false; });
  },

  // 夜明けの場面。コースとは別の舞台を原点に組み、クリアしたら入れ替える
  finale(kit) {
    const { fixed, base, anim, r } = kit, stage = new THREE.Group(); stage.visible = false; fixed.add(stage);
    const add = (o) => (stage.add(o), o);
    // 画面の右と手前の向き。カメラは (1, 0, 1) の側にいる
    const R = (sx, y, d = 0) => [0.7071 * (sx + d), y, 0.7071 * (d - sx)];
    const sky = canvasTex(1024, (g, s) => {
      const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#5a5aa8'); q.addColorStop(0.35, '#c87ab0'); q.addColorStop(0.62, '#ff9e8a'); q.addColorStop(0.74, '#ffd8a0'); q.addColorStop(1, '#fff0c8'); g.fillStyle = q; g.fillRect(0, 0, s, s);
      const h = g.createRadialGradient(s * 0.3, s * 0.7, 10, s * 0.3, s * 0.7, s * 0.34); h.addColorStop(0, 'rgba(255,250,220,1)'); h.addColorStop(0.18, 'rgba(255,230,150,.9)'); h.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = h; g.fillRect(0, 0, s, s);
      const rr = rng(9); g.fillStyle = 'rgba(255,205,220,.55)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rr() * s, s * (0.2 + rr() * 0.34), 30 + rr() * 80, 7 + rr() * 10, 0, 0, TAU); g.fill(); }
    });
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(52, 34), new THREE.MeshBasicMaterial({ map: sky, fog: false, toneMapped: false })));
    back.position.set(...R(0, 4, -14)); back.rotation.y = PI / 4;
    // 朝日の丘に並ぶ、園じゅうの動物の影
    const flat = (color) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }), far = [], mid = [], rimF = [], rimM = [];
    far.push(ell('#ffffff', R(0, -4.5, -11.6), [16, 7.2, 1], [0, PI / 4, 0], 48, 16));
    mid.push(ell('#ffffff', R(-1.5, -6.2, -10.4), [13, 6.9, 1], [0, PI / 4, 0], 48, 16));
    rimM.push(ell('#ffffff', R(-1.53, -6.12, -10.55), [13, 6.9, 1], [0, PI / 4, 0], 48, 16));
    rimF.push(ell('#ffffff', R(-0.03, -4.42, -11.75), [16, 7.2, 1], [0, PI / 4, 0], 48, 16));
    // 手前の影は濃く、奥の影はかすむ。右上の縁に朝日が当たる
    let n = 0;
    const sil = (sx, y, s, parts) => {
      const front = n++ % 2 === 0, d = front ? -9.2 : -10.9, body = front ? mid : far, rim = front ? rimM : rimF, q = parts.flat(Infinity);
      for (const g of q) { rim.push(g.clone().applyMatrix4(mtx(R(sx - 0.07, y + 0.07, d - 0.12), [0, PI / 4, 0], [s, s, s]))); body.push(g.applyMatrix4(mtx(R(sx, y, d), [0, PI / 4, 0], [s, s, s]))); }
    };
    const E = (x, y, a, b, t = 0) => ell('#ffffff', [x, y, 0], [a, b, 0.1], [0, 0, t], 12, 8);
    sil(-6.2, 1.5, 0.85, [E(0, 0.8, 1.2, 0.85), E(1.2, 1.25, 0.65, 0.62), E(0.9, 1.25, 0.42, 0.56), E(1.85, 0.55, 0.16, 0.7, -0.25), E(-0.6, 0.15, 0.22, 0.5), E(0.6, 0.15, 0.22, 0.5)]);
    sil(-4.2, 1.9, 0.5, [E(0, 0.8, 1.2, 0.85), E(1.2, 1.25, 0.65, 0.62), E(1.85, 0.55, 0.16, 0.7, -0.25), E(-0.6, 0.15, 0.22, 0.5), E(0.6, 0.15, 0.22, 0.5)]);
    for (const [x, s] of [[-2.9, 0.75], [-2.3, 0.65], [-1.75, 0.55]]) sil(x, 2.1, s, [E(0, 0.55, 0.36, 0.56), E(0, 1.2, 0.27, 0.27), E(0.3, 1.16, 0.2, 0.07), E(-0.38, 0.6, 0.08, 0.36, -0.4), E(0.38, 0.6, 0.08, 0.36, 0.4)]);
    sil(3.2, 2.0, 0.8, [E(0, 0.55, 0.55, 0.65), E(0, 1.35, 0.45, 0.4), E(-0.34, 1.75, 0.1, 0.2, 0.4), E(0.34, 1.75, 0.1, 0.2, -0.4)]);
    sil(4.7, 1.7, 0.7, [E(0, 0.6, 0.5, 0.65), E(0, 1.45, 0.34, 0.3), E(-0.28, 1.78, 0.1, 0.22, 0.5), E(0.28, 1.78, 0.1, 0.22, -0.5), E(0.75, 0.5, 0.14, 0.7, -0.7), E(1.1, 1.05, 0.13, 0.4, 0.4)]);
    sil(6.6, 1.3, 1.0, [E(0, 1.4, 0.8, 0.55, 0.3), E(0.72, 2.5, 0.2, 1.15, -0.28), E(1.15, 3.6, 0.45, 0.24, -0.2), E(1.0, 3.95, 0.05, 0.22), E(-0.4, 0.4, 0.11, 0.8), E(0.35, 0.4, 0.11, 0.8)]);
    add(join(rimF, flat('#ffcf9a'), false)); add(join(far, flat('#a8628c'), false));
    add(join(rimM, flat('#ffe8b0'), false)); add(join(mid, flat('#562a5a'), false));
    // 近くのわらの丘
    const ground = [ell('#d8a448', R(0, -3.3, 0), [8.5, 3.3, 6], [0, PI / 4, 0], 40, 16)];
    for (let i = 0; i < 320; i++) { const a = r() * TAU, q = Math.sqrt(r()), x = Math.cos(a) * q * 6, z = Math.sin(a) * q * 4.5, y = -3.3 + 3.3 * Math.sqrt(Math.max(0, 1 - (x / 8.5) ** 2 - (z / 6) ** 2)); ground.push(limb(i % 3 ? '#f6d070' : '#c88c30', R(x, y + 0.02, z), R(x + (r() - 0.5) * 0.8, y + 0.02 + r() * 0.22, z + (r() - 0.5) * 0.8), 0.03, 0.012, 4)); }
    add(join(ground, M.soft()));

    // 赤ちゃんキリン。ふるえる脚で立ち上がる
    const baby = add(new THREE.Group()), coat = '#ffffff';
    const legs = [[-0.45, 0.45], [0.45, 0.45], [-0.45, -0.5], [0.45, -0.5]].map(([x, z]) => {
      const up = join([limb(coat, [0, 0, 0], [0, -0.75, 0], 0.2, 0.13)], M.patch()), low = group(join([limb('#f4c870', [0, 0, 0], [0, -0.72, 0], 0.13, 0.095), ell('#6a3c1c', [0, -0.8, 0.03], [0.15, 0.1, 0.17])], M.soft()));
      low.position.y = -0.75; const hip = group(up, low); hip.position.set(x, 0, z); baby.add(hip); return { hip, low, x, z };
    });
    const torso = group(join([ell(coat, [0, 0.12, 0], [0.68, 0.55, 0.9], null, 24, 16), hose(coat, [[0, 0.3, 0.55], [0, 1.1, 0.95], [0, 1.85, 0.95]], 0.36, 0.27, 20, 16)], M.patch()), join([...[0, 1, 2, 3, 4].map((i) => ell('#a0581c', [0, 0.82 + i * 0.25, 0.48 + Math.min(i, 2) * 0.16], [0.08, 0.17, 0.11])), hose('#f4c870', [[0, 0.25, -0.85], [0, -0.1, -1.1], [0, -0.45, -1.1]], 0.07, 0.05), ell('#6a3c1c', [0, -0.55, -1.1], [0.11, 0.18, 0.11])], M.soft()));
    const bh = giraffeHead(true, true); bh.position.set(0, 2.12, 1.05); bh.scale.setScalar(1.08); torso.add(bh); baby.add(torso);
    // 母キリン。画面の上から首を下ろして、鼻先でささえる
    const mom = add(new THREE.Group()), mh = giraffeHead(false, false); mom.add(mh);
    const neckN = 26, neck = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(1, 20, 14), '#ffffff'), M.patch(), neckN); neck.frustumCulled = false; neck.castShadow = true; add(neck);
    const mane = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(1, 8, 6), '#a0581c'), M.soft(), neckN); mane.frustumCulled = false; add(mane);
    // 飼育員と、拾った鈴
    const kp = add(keeper()); kp.position.set(...R(2.75, -0.45, 1.0)); kp.rotation.y = 0.2; kp.scale.setScalar(1.45);
    const bell = group(join([ell('#e0ac48', [0, 0, 0], [0.19, 0.19, 0.19]), torus('#8a5c18', [0, 0, 0], 0.19, 0.022, TAU, [PI / 2, 0, 0], 6, 24), torus('#e0ac48', [0, 0.22, 0], 0.06, 0.02, TAU, null, 6, 14)], new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.22 })));
    bell.position.set(...R(1.95, 0.75, 1.5)); add(bell);
    const gleam = add(halo('#ffe8a0', 1.4, 0.8)); gleam.position.copy(bell.position);
    const pet = []; for (let i = 0; i < 46; i++) pet.push([R((r() - 0.5) * 11, 0, (r() - 0.3) * 5), r()]);
    const fall = new THREE.InstancedMesh(tint(new THREE.SphereGeometry(0.06, 6, 4), '#ffe0b0'), M.glow(), pet.length); fall.frustumCulled = false; fx(fall); add(fall);

    let since = -1, last = 0;
    const d = new THREE.Object3D();
    anim.push((t, w) => {
      stage.visible = w.done; base.visible = !w.done;
      // 縦持ちは横がせまいので、母は高く、飼育員は手前に寄せる
      const tall = innerWidth < innerHeight * 0.8;
      kp.position.set(...(tall ? R(1.2, -0.6, 2.2) : R(2.75, -0.45, 1.0)));
      bell.position.set(...(tall ? R(0.75, 0.45, 2.7) : R(1.95, 0.75, 1.5))); gleam.position.copy(bell.position);
      stage.position.copy(fixed.position).negate();
      if (!w.done) { since = -1; return; }
      since = since < 0 ? 0 : since + Math.min(0.05, Math.max(0, t - last)); last = t;
      // 立ち上がり。うしろ脚から伸びる
      const hind = ease(-0.6, 2.2, since), front = ease(0.4, 3.4, since), shake = Math.sin(since * 19) * 0.05 * (1 - ease(3, 5.5, since));
      const hy = lerp(0.55, 1.5, hind), fy = lerp(0.55, 1.5, front);
      for (const l of legs) {
        const k = l.z > 0 ? front : hind, y = l.z > 0 ? fy : hy;
        l.hip.position.set(l.x, y + (l.x > 0 ? 0.01 : 0), l.z);
        const bend = Math.acos(Math.min(1, y / 1.55)) + Math.abs(shake) * 0.6;
        l.hip.rotation.x = l.z > 0 ? -bend : bend * 0.8; l.low.rotation.x = l.z > 0 ? bend * 1.9 : -bend * 1.7;
        l.hip.rotation.z = l.x * (0.16 + shake);
      }
      torso.position.y = (hy + fy) / 2 + 0.12; torso.rotation.x = (hy - fy) * 0.38; torso.rotation.z = shake * 0.7;
      baby.position.set(...R(tall ? 0.25 : 0.55, -0.05, 0.9)); baby.rotation.y = 0.42; baby.scale.setScalar(1.0);
      bh.rotation.set(-0.22 + Math.sin(since * 1.7) * 0.04, -0.12, 0.1);
      // 母の頭と首
      const down = ease(-1.6, 2.6, since), head = V3(...R(lerp(-3.0, tall ? -1.2 : -1.75, down), lerp(6.6, tall ? 5.0 : 4.75, down) + Math.sin(since * 1.3) * 0.05, 1.0));
      mom.position.copy(head); mom.rotation.set(0.28, 1.45, -0.05); mh.scale.setScalar(1.75);
      const c = new THREE.CubicBezierCurve3(V3(...R(-6.6, 9.5, -1.5)), V3(...R(-5.0, 6.6, -0.4)), V3(...R(-3.4, head.y + 1.1, 0.7)), head.clone().add(V3(...R(-0.62, 0.22, -0.2))));
      for (let i = 0; i < neckN; i++) {
        const u = i / (neckN - 1), rr = lerp(1.05, 0.56, u);
        c.getPoint(u, d.position); d.scale.setScalar(rr); d.rotation.set(0, 0, 0); d.updateMatrix(); neck.setMatrixAt(i, d.matrix);
        const tg = c.getTangent(u); d.position.add(V3(tg.y, -tg.x, tg.z).normalize().multiplyScalar(0)); d.position.y += rr * 0.96; d.scale.set(0.16, 0.3, 0.16); d.updateMatrix(); mane.setMatrixAt(i, d.matrix);
      }
      neck.instanceMatrix.needsUpdate = mane.instanceMatrix.needsUpdate = true;
      bell.rotation.z = Math.sin(t * 2.4) * 0.2; gleam.material.opacity = 0.5 + 0.3 * Math.sin(t * 3.1);
      pet.forEach(([p, q], i) => { const k = (t * 0.07 + q) % 1; d.position.set(p[0] + Math.sin(t + q * 9) * 0.3, 6 - k * 6, p[2]); d.scale.setScalar(Math.sin(k * PI)); d.updateMatrix(); fall.setMatrixAt(i, d.matrix); });
      fall.instanceMatrix.needsUpdate = true;
    });
  },

  mood(t, w, env) {
    const { camera, sun, fill, rim, haze, ball } = env, b = w.ball, dt = Math.min(0.05, env.dt || 0.016);
    const L = w.done ? DAWN : LIGHT[zoneOf(b.x, b.z)], k = w.done ? 1 : 1 - Math.exp(-2.2 * dt);
    this.col ||= new THREE.Color();
    for (const [lamp, c] of [[sun, L.sun], [fill, L.fill], [rim, L.rim]]) if (lamp?.color) lamp.color.lerp(this.col.set(c), k);
    if (sun) sun.intensity += (L.s - sun.intensity) * k;
    haze?.color.lerp(this.col.set(w.done ? '#c88a9a' : '#1c2c58'), k);
    if (ball) { ball.visible = !w.done && !b.smashed; ball.scale.setScalar(w.done ? 0.001 : 1); const side = ball.parent?.children, ghost = side?.[side.indexOf(ball) + 1]; ghost?.scale.setScalar(w.done ? 0.001 : 1); }
    if (w.done) {
      const aspect = camera.aspect;
      camera.fov = aspect < 0.8 ? 44 : 30; camera.updateProjectionMatrix();
      camera.near = 1; camera.updateProjectionMatrix();
      camera.position.set(8.9, 1.1, 8.9); camera.lookAt(0, 3.05, 0);
      return;
    }
    // ゾウと氷では少し低くから見上げる
    const zone = zoneOf(b.x, b.z), st = w.movers.find((m) => m.skin === 'sealion'), toss = st && st.hit > 0 && w.t - st.hit < 1.5;
    const low = toss ? 0.66 : zone === 1 ? (b.z > 12 ? 0.48 : 0.26) : zone === 4 ? 0.1 : zone === 3 ? 0.08 : zone === 0 ? 0.34 : 0;
    this.near = (this.near || 0) + ((toss ? 1 : 0) - (this.near || 0)) * (1 - Math.exp(-(toss ? 6 : 2) * dt));
    this.low = (this.low || 0) + (low - (this.low || 0)) * (1 - Math.exp(-(toss ? 5 : 1.6) * dt));
    const d = camera.position.length();
    camera.position.set(1 - 0.6 * this.near, 0.98 - this.low, 1).setLength(d);
    const n = this.near;
    camera.fov = lerp(30 + this.low * 18, 22, n); camera.updateProjectionMatrix();
    // 母子の場面は視線を下げて、手前の子ゾウまで入れる
    this.drop = (this.drop || 0) + ((zone === 1 && b.z > 12 ? 1 : 0) - (this.drop || 0)) * (1 - Math.exp(-1.6 * dt));
    const back = -this.low * 2.2 * (1 - this.drop) * (1 - n);
    camera.lookAt(back, lerp(lerp(this.low * 3.4, -1.5, this.drop), 0.2, n), back);
  },
};
