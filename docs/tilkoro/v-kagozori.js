// 花の島の籠ぞりの見た目。山の地形、森、水路、町、港と花火を作る。
import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { RUN, along, smooth, LEVADA } = window.KatamukiKagozori;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1)), mix = (a, b, t) => a + (b - a) * t;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- 形の道具 ----
const tint = (g, c) => {
  const o = g.index ? g.toNonIndexed() : g, col = lin(c), n = o.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
  o.setAttribute('color', new THREE.BufferAttribute(a, 3)); return o;
};
const at = (g, [x, y, z], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => { g.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz))); return g; };
const box = (c, w, h, d, p, r, s) => at(tint(new THREE.BoxGeometry(w, h, d), c), p || [0, 0, 0], r, s);
const cyl = (c, a, b, h, n, p, r, s) => at(tint(new THREE.CylinderGeometry(a, b, h, n), c), p || [0, 0, 0], r, s);
const ico = (c, r, d, p, s) => at(tint(new THREE.IcosahedronGeometry(r, d), c), p, undefined, s);
const cone = (c, r, h, n, p, rot, s) => at(tint(new THREE.ConeGeometry(r, h, n), c), p, rot, s);
const tube = (c, pts, r, n = 16, m = 6) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), n, r, m, false), c);
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.75 }, o));
const merged = (list, mat, shadow = false) => { const m = new THREE.Mesh(mergeGeometries(list), mat || std()); m.castShadow = shadow; m.receiveShadow = true; return m; };
const spread = (geo, mat, list) => {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => {
    o.position.set(...q.p); o.rotation.set(0, q.ry || 0, 0); o.scale.set(...(q.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (q.c) m.setColorAt(i, c.copy(lin(q.c)));
  });
  m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m;
};

// ---- 石畳: 白と黒の小石で模様を描く ----
const pebbles = () => canvasTex(1024, (g, s) => {
  const r = rng(7); g.fillStyle = '#8d877c'; g.fillRect(0, 0, s, s);
  const cell = s / 40;
  for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) {
    const x = (i + 0.5 + (j % 2) * 0.5) * cell, y = (j + 0.5) * cell;
    // 4 マスで 1 つの花形と、間の波の線
    const u = (x % (s / 2)) - s / 4, v = (y % (s / 2)) - s / 4, a = Math.atan2(v, u), d = Math.hypot(u, v);
    const dark = Math.abs(d - (s / 9) * (1 + 0.35 * Math.cos(4 * a))) < cell * 0.7 || d < cell * 1.2 || Math.abs(Math.abs(u) + Math.abs(v) - s / 4) < cell * 0.6;
    const k = dark ? 40 + r() * 26 : 205 + r() * 45;
    g.fillStyle = `rgb(${k | 0},${(k * (dark ? 1 : 0.97)) | 0},${(k * (dark ? 1.08 : 0.9)) | 0})`;
    g.beginPath(); g.ellipse(x % s, y, cell * (0.4 + r() * 0.1), cell * (0.38 + r() * 0.1), r() * 3, 0, Math.PI * 2); g.fill();
  }
});
const ripple = (deep, light) => canvasTex(512, (g, s) => {
  const r = rng(11); g.fillStyle = deep; g.fillRect(0, 0, s, s); g.strokeStyle = light; g.lineCap = 'round';
  for (let k = 0; k < 420; k++) { const x = r() * s, y = r() * s, l = 12 + r() * 46; g.globalAlpha = 0.12 + r() * 0.5; g.lineWidth = 1 + r() * 3; for (const o of [-s, 0, s]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + l / 2, y - 6, x + o + l, y); g.stroke(); } }
});
// 場所ごとの床。1 枚が 4 マス分
const zone = (x, z) => z < 16 && x < 16 ? 'peak' : z < 16 && x < 41.5 ? 'forest' : z < 36 && x < 50 ? 'levada' : z < 45.5 ? 'town' : z >= 87 ? 'carpet' : 'farm';
const paint = (seed, base, draw) => canvasTex(512, (g, s) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, s);
  draw(g, r, s, (fn) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } });
});
// ゆがんだ多角形の石を、ずらした格子に敷く
const stones = (g, r, s, wrap, n, fill, colors) => {
  const c = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.3) * c, y = (j + 0.5 + (r() - 0.5) * 0.3) * c, col = colors[(r() * colors.length) | 0];
    const q = [...Array(7)].map((_, k) => { const a = k / 7 * 6.283 + r() * 0.4, d = c * fill * (0.75 + r() * 0.4); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
    wrap(() => { g.fillStyle = col; g.beginPath(); q.forEach(([a, b], k) => g[k ? 'lineTo' : 'moveTo'](a, b)); g.fill(); g.strokeStyle = 'rgba(255,245,225,0.22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...q[3]); g.lineTo(...q[4]); g.lineTo(...q[5]); g.stroke(); });
  }
};
const dots = (g, r, s, wrap, n, a, b, colors, flat = 1) => {
  for (let k = 0; k < n; k++) { const x = r() * s, y = r() * s, d = a + r() * (b - a), t = r() * 3.14, col = colors[(r() * colors.length) | 0]; wrap(() => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, d, d * flat, t, 0, 6.283); g.fill(); }); }
};
const FLOORS = {
  peak: () => paint(31, '#2e2624', (g, r, s, wrap) => { stones(g, r, s, wrap, 6, 0.6, ['#6b5a55', '#544844', '#7d6a5e', '#4a3f3e', '#8a5a46']); dots(g, r, s, wrap, 900, 1, 3.5, ['#a4543a', '#2a2220', '#a89488'], 0.7); }),
  forest: () => paint(32, '#4a3a22', (g, r, s, wrap) => {
    dots(g, r, s, wrap, 520, 6, 24, ['rgba(70,120,44,0.6)', 'rgba(104,150,52,0.55)', 'rgba(48,88,38,0.65)', 'rgba(138,170,64,0.4)']);
    g.lineCap = 'round';
    for (let k = 0; k < 13; k++) { const x = r() * s, y = r() * s, a = r() * 6.283, pts = [1, 2, 3].map((i) => [x + Math.cos(a) * i * 46 + (r() - 0.5) * 60, y + Math.sin(a) * i * 46 + (r() - 0.5) * 60]); wrap(() => { for (const [w, c, o] of [[15, '#2c2013', 3], [9, '#8a6a42', 0], [3, '#b89864', -2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(pts[0][0], pts[0][1] + o, pts[1][0], pts[1][1] + o); g.lineTo(pts[2][0], pts[2][1] + o); g.stroke(); } }); }
    dots(g, r, s, wrap, 700, 2, 6, ['#9cc060', '#c8a048', '#5c8a34', '#b06a30'], 0.55);
  }),
  levada: () => paint(33, '#3c4034', (g, r, s, wrap) => { stones(g, r, s, wrap, 7, 0.62, ['#a8a294', '#8f8c80', '#bab3a0', '#7e8478']); dots(g, r, s, wrap, 260, 3, 11, ['rgba(80,120,50,0.75)', 'rgba(110,140,60,0.6)']); }),
  farm: () => paint(34, '#96603c', (g, r, s, wrap) => { dots(g, r, s, wrap, 500, 4, 18, ['rgba(176,120,76,0.6)', 'rgba(124,74,46,0.6)']); stones(g, r, s, wrap, 7, 0.42, ['#a8805a', '#8e6a4c', '#b09070']); dots(g, r, s, wrap, 420, 2, 7, ['#d8b45a', '#7a9a3a', '#5e3a26'], 0.35); }),
  carpet: () => paint(35, '#2f6a32', (g, r, s, wrap) => {
    // 花びらで菱形の帯を描く
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
      const x = (i + r() * 0.5) * 8, y = (j + r() * 0.5) * 8, d = Math.abs((x % 256) - 128) + Math.abs((y % 256) - 128), band = Math.abs((y % 512) - 256) < 30;
      const col = band ? (((x / 40) | 0) % 2 ? '#ffffff' : '#7a3aa8') : d < 34 ? '#ffd23f' : d < 66 ? '#e0283c' : d < 92 ? '#fff4f0' : d < 120 ? '#d83a8a' : '#3f8a3a';
      wrap(() => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 5.6, 4, r() * 3, 0, 6.283); g.fill(); });
    }
  }),
  chute: () => paint(36, '#4a4744', (g, r, s, wrap) => stones(g, r, s, wrap, 16, 0.55, ['#8e8a86', '#a5a09a', '#77736f', '#b6b0a6'])),
};
let cache;
const M = () => cache ||= (() => {
  const floor = pebbles(), water = ripple('#2f8c9c', '#e8ffff');
  const of = (k, roughness = 0.85) => { const map = k === 'town' ? floor : FLOORS[k](); return std({ map, bumpMap: map, bumpScale: k === 'carpet' ? 1.5 : 3, roughness }); };
  const zones = { town: of('town', 0.55), peak: of('peak'), forest: of('forest'), levada: of('levada', 0.6), farm: of('farm'), carpet: of('carpet'), chute: of('chute', 0.5) };
  return {
    zones, floor: zones.town, moss: zones.forest, hidden: new THREE.MeshStandardMaterial({ visible: false }),
    water: std({ map: water, roughness: 0.12, metalness: 0.2, emissive: lin('#0e5560'), emissiveIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -3 }),
    side: std({ map: zones.levada.map, color: '#a8988a', roughness: 0.95, side: THREE.DoubleSide }),
    waterTex: water,
  };
})();

// ---- 地形 ----
const SEA = 0;
// 道に沿った高さの目印。[x, z, y]
const ANCHOR = [[2, 2, 24], [8, 2.5, 23], [14, 2, 22.2], [13.5, 8, 21], [14, 12, 20.6], [22, 12, 19.8], [30, 12, 19], [39, 12, 19], [39, 20, 18.2], [38, 26, 17.5], [39, 32, 16.9], [46, 33, 16.9], [53, 33, 16.9], [53.5, 39, 15.8], [54.5, 45, 15.5], ...RUN.slice(1).map(([x, y, z]) => [x, z, y]), [79, 68, 4.5], [79, 80, 3], [79, 91, 1.5], [93, 91, 1.5]];
const noise = (x, z) => Math.sin(x * 0.37 + Math.sin(z * 0.21) * 2) * 0.55 + Math.sin(z * 0.53 + x * 0.11) * 0.3 + Math.sin((x + z) * 1.3) * 0.12;
const seaness = (x, z) => Math.max(ease(14, 24, x - z) * ease(46, 72, x), ease(84, 90, x) * ease(70, 80, z), ease(92, 100, z));
function makeHeight(lv) {
  const floors = [];
  for (const c of lv.cells.values()) floors.push([c.x + 0.5, c.z + 0.5, Math.min(...c.h)]);
  for (const s of lv.sheets) for (const p of s.pts) floors.push([p[0], p[2], p[1]]);
  for (let i = 0; i <= 60; i++) { const p = along(i / 60); floors.push([p[0], p[2], p[1]]); }
  return (x, z) => {
    let sum = 0, weight = 0, near = 1e9, back = 0;
    for (const [ax, az, ay] of ANCHOR) {
      const d = Math.hypot(x - ax, z - az), w = 1 / (d * d * d + 1);
      sum += ay * w; weight += w; if (d < near) { near = d; back = (ax + az) - (x + z); }
    }
    let h = sum / weight - 1.6;
    // 手前は下がり、奥は山が高くなる
    h += back > 0 ? Math.min(7, back * 0.22) * ease(3, 12, near) : Math.max(-9, back * 0.28) * ease(2, 9, near);
    h += noise(x, z) * ease(2, 8, near) * 1.6;
    // 水路の片側は深い谷、反対側は岩の崖
    const valley = ease(40.6, 43, x) * (1 - ease(49, 58, x)) * ease(14, 18, z) * (1 - ease(27, 30.5, z));
    h = mix(h, 6 + noise(z, x) * 2, valley);
    const cliff = ease(36.4, 35, -x + 72) * ease(30, 34, x) * ease(15, 19, z) * (1 - ease(27, 32, z));
    h = mix(h, 21.5 + noise(x * 2, z * 2) * 1.5, cliff);
    // 峰は雲の上に細く立つ
    const summit = 1 - ease(20, 30, x + z);
    h = mix(h, 12.5 + noise(x, z) * 2.5, summit * ease(2.2, 6, near));
    h = mix(h, -1.6, seaness(x, z) * ease(3, 7, near));
    const shore = ease(86, 96, x) * (1 - ease(72, 80, z));
    h = mix(h, 0.5 + (78 - z) * 0.34 + noise(x * 0.6, z * 0.6) * 1.8, shore * ease(3, 7, near));
    // 町から下の斜面は段々畑にする
    const step = ease(42, 50, x) * ease(26, 34, z) * ease(0.6, 1.6, h) * (1 - ease(15, 17, h));
    if (step > 0) { const k = h / 1.7, f = k - Math.floor(k); h = mix(h, (Math.floor(k) + smooth(clamp((f - 0.62) / 0.38, 0, 1))) * 1.7, step); }
    for (const [fx, fz, fy] of floors) { if (Math.abs(x - fx) < 3.2 && Math.abs(z - fz) < 3.2) { const d = Math.hypot(x - fx, z - fz); if (d < 3.2) h = Math.min(h, fy - 1.3 + Math.max(0, d - 2) * 2.5); } }
    return h;
  };
}
function terrain(height) {
  const x0 = -30, z0 = -30, step = 1.25, nx = 144, nz = 128, P = [], C = [], idx = [], c = new THREE.Color(), r = rng(3);
  const col = { rock: lin('#8b8290'), peak: lin('#b9aaa0'), forest: lin('#1f5238'), green: lin('#4f8a3c'), field: lin('#a7a14a'), soil: lin('#9a6a42'), shore: lin('#4a3f45'), wall: lin('#c4b49c') };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, h = height(x, z); P.push(x, h, z);
    const n = noise(x * 1.7, z * 1.7);
    if (h > 19.6) c.copy(col.rock).lerp(col.peak, clamp(n + 0.4, 0, 1));
    else if (h > 14.5) c.copy(col.forest).lerp(col.green, clamp(n * 0.8, 0, 1) + ease(46, 56, x) * 0.5);
    else if (h > 8) c.copy(col.green).lerp(col.field, clamp(n + 0.2, 0, 1));
    else if (h > 0.6) c.copy(Math.floor(h * 1.3) % 2 ? col.field : col.green).lerp(col.soil, clamp(n * 0.7 + 0.2, 0, 1));
    else c.copy(col.shore);
    const terraced = x > 46 && z > 30 && h > 0.8 && h < 16;
    if (terraced) c.copy([col.green, col.field, col.forest, col.soil][((Math.round(h / 1.7) % 4) + 4) % 4]).lerp(col.green, 0.3);
    // 急な所は岩肌を出す
    const steep = Math.abs(height(x + 0.8, z + 0.8) - h);
    c.lerp(terraced ? col.wall : col.rock, clamp((steep - 1) * 0.6, 0, terraced ? 0.5 : 0.8)).multiplyScalar(0.9 + r() * 0.2);
    C.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx);
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  const m = new THREE.Mesh(flat, std({ roughness: 0.95 })); m.receiveShadow = true; return m;
}

// ---- 置き物の形 ----
const pane = (c, w, h, p, ry = 0) => at(tint(new THREE.PlaneGeometry(w, h), c), p, [0, ry, 0]);
const trunk = () => mergeGeometries([
  tube('#6e6448', [[0, 0, 0], [0.18, 0.6, 0.05], [-0.12, 1.3, 0.16], [0.14, 2, -0.05], [0.04, 2.6, 0]], 0.17, 8, 5),
  tube('#5b4a38', [[-0.08, 1.2, 0.14], [-0.6, 1.7, 0.1], [-0.75, 2.3, -0.2]], 0.09, 4, 4),
  tube('#5b4a38', [[0.1, 1.7, 0], [0.6, 2.1, 0.25], [0.95, 2.35, 0.2]], 0.07, 4, 4),
  tube('#4f7a34', [[0.02, 0.1, 0.16], [0.2, 0.7, 0.19], [-0.08, 1.3, 0.32]], 0.06, 6, 3),
]);
const leaves = () => mergeGeometries([[0.05, 2.8, -0.05, 0.6], [-0.74, 2.4, -0.2, 0.42], [0.96, 2.43, 0.2, 0.38]].map(([x, y, z, r], i) => ico(i % 2 ? '#e8f0d0' : '#ffffff', r, 1, [x, y, z], [1.1, 0.48, 1.1])));
const oct = (c, r, p, s) => at(tint(new THREE.OctahedronGeometry(r, 0), c), p, undefined, s);
const beard = () => mergeGeometries([[-0.7, 2.1, -0.18, 0.55], [-0.45, 2.0, 0.05, 0.4], [0.85, 2.15, 0.22, 0.6], [0.55, 2.0, 0.2, 0.35]].map(([x, y, z, h]) => cone('#b9c98a', 0.07, h, 3, [x, y - h / 2, z], [Math.PI, 0, 0])));
const bloom = () => mergeGeometries([...Array(4)].map((_, i) => oct('#ffffff', 0.13, [Math.cos(i * 1.57) * 0.13, 0.1 + (i % 2) * 0.05, Math.sin(i * 1.57) * 0.13])).concat(oct('#4c7d35', 0.22, [0, 0.02, 0], [1, 0.4, 1])));
const palm = () => mergeGeometries([cyl('#8a6a45', 0.07, 0.11, 1.2, 6, [0, 0.6, 0]), ...[...Array(6)].map((_, i) => cone('#5f9a3a', 0.22, 1.1, 4, [Math.cos(i) * 0.45, 1.25, Math.sin(i) * 0.45], [Math.sin(i) * 1.25, 0, -Math.cos(i) * 1.25], [1, 1, 0.25]))]);

// ---- 縁を崩す岩・草・花 ----
const tuft = () => mergeGeometries([0, 1, 2, 3].map((i) => cone('#ffffff', 0.07, 0.42, 3, [Math.cos(i * 1.7) * 0.09, 0.14, Math.sin(i * 1.7) * 0.09], [Math.sin(i * 1.7) * 0.5, 0, -Math.cos(i * 1.7) * 0.5])));
const stone = () => mergeGeometries([tint(new THREE.CylinderGeometry(0.66, 1, 1.3, 5, 1, true), '#ffffff'), at(tint(new THREE.CircleGeometry(0.66, 5, -Math.PI / 2), '#ffffff'), [0, 0.65, 0], [-Math.PI / 2, 0, 0])]);
function edging(r) {
  const bins = { rock: [], tuft: [], bloom: [] };
  const pick = (a) => a[(r() * a.length) | 0];
  const put = (kind, p, s, c) => bins[kind].push({ p, ry: r() * 6, s, c });
  const rock = (p, d, h, c) => put('rock', p, [d * (0.7 + r() * 0.8), h * (0.45 + r() * 0.85), d * (0.7 + r() * 0.8)], c);
  const grass = (p, s, c) => put('tuft', p, [s, s * (0.8 + r() * 0.6), s], c);
  const flower = (p, s, c) => put('bloom', p, [s, s, s], c);
  const meshes = () => [
    spread(at(tint(new THREE.DodecahedronGeometry(1, 0), '#ffffff'), [0, 0, 0], [0.4, 0.3, 0.2]).toNonIndexed(), std({ flatShading: true, roughness: 0.95 }), bins.rock.filter((q) => q.big)),
    spread(stone(), std({ flatShading: true, roughness: 0.95 }), bins.rock.filter((q) => !q.big)),
    spread(tuft(), std(), bins.tuft), spread(bloom(), std(), bins.bloom),
  ];
  // 縁の 1 点。(x, y, z) は縁の上、(ox, oz) は外向き
  const lip = (zn, x, y, z, ox, oz) => {
    const out = (d) => [x + ox * d, z + oz * d], q = (d, dy) => { const [a, b] = out(d); return [a, y + dy, b]; };
    if (zn === 'peak') { rock(q(0.08 + r() * 0.14, -0.1), 0.22, 0.2, pick(['#5a4a46', '#6e5c52', '#463c3e', '#8a5a44'])); if (r() < 0.45) { rock(q(0.25, -0.75), 0.5, 0.75, pick(['#4e4244', '#63524c'])); bins.rock.at(-1).big = true; } if (r() < 0.15) grass(q(0.1, -0.02), 0.6, '#b4a860'); }
    else if (zn === 'forest') { if (r() < 0.55) rock(q(0.12, -0.14), 0.24, 0.17, pick(['#4f6b34', '#668a40', '#3c5630', '#6a5a3a'])); grass(q(0.04 + r() * 0.16, -0.08), 0.75 + r() * 0.5, pick(['#4f8a38', '#77a844', '#35703a'])); }
    else if (zn === 'levada') { rock(q(0.1, -0.12), 0.2, 0.17, pick(['#8f8a7c', '#77776a', '#5f7048'])); if (r() < 0.5) grass(q(0.14, -0.06), 0.7, pick(['#6a9a40', '#4f8440'])); if (r() < 0.14) flower(q(0.2, -0.12), 1, pick(['#6f8ff0', '#9a78e0'])); }
    else if (zn === 'farm') { if (r() < 0.7) rock(q(0.08, -0.14), 0.22, 0.18, pick(['#c2ab88', '#9a8670', '#b09a7c'])); if (r() < 0.5) grass(q(0.14, -0.1), 0.65, pick(['#98a63e', '#6f9a3a'])); if (r() < 0.08) flower(q(0.14, -0.1), 0.9, '#ffb13b'); }
    else if (zn === 'carpet') { flower(q(0.06, -0.08), 0.85 + r() * 0.3, pick(['#e8364a', '#ffffff', '#ffd23f', '#d83a8a'])); if (r() < 0.4) grass(q(0.18, -0.14), 0.6, '#3f7a34'); }
    else { if (r() < 0.45) rock(q(0.05, -0.16), 0.17, 0.14, pick(['#a89c8c', '#8c8072'])); if (r() < 0.3) flower(q(0.12, -0.1), 0.9, pick(['#e8364a', '#ffffff', '#b04ac8', '#ff6fa0'])); }
  };
  return { lip, rock, grass, flower, meshes, pick };
}

// ---- 籠のそりと 2 人 ----
function man(x, z) {
  const g = [];
  for (const s of [-0.11, 0.11]) g.push(cyl('#f6f4ee', 0.08, 0.09, 0.55, 8, [x + s, 0.32, z]), box('#3a2a20', 0.15, 0.09, 0.26, [x + s, 0.05, z + 0.05]));
  g.push(cyl('#ffffff', 0.17, 0.22, 0.55, 10, [x, 0.86, z]), cyl('#c8352b', 0.215, 0.215, 0.07, 10, [x, 0.6, z]), ico('#e2a882', 0.15, 1, [x, 1.3, z]));
  g.push(cyl('#e6c36a', 0.31, 0.31, 0.04, 16, [x, 1.41, z]), cyl('#eccd7c', 0.15, 0.17, 0.14, 14, [x, 1.49, z]), cyl('#2b2b33', 0.175, 0.175, 0.045, 14, [x, 1.45, z]));
  for (const s of [-1, 1]) g.push(tube('#ffffff', [[x + s * 0.18, 1.05, z], [x + s * 0.24, 0.86, z + 0.18], [x + s * 0.13, 0.78, z + 0.34]], 0.05, 6, 5));
  return g;
}
function sled() {
  const g = [], wicker = '#c99552', dark = '#8a5a2c';
  g.push(cyl(dark, 1.02, 0.98, 0.1, 28, [0, -0.11, 0]), cyl(wicker, 0.96, 0.96, 0.03, 28, [0, -0.02, 0]));
  for (let k = 0; k < 4; k++) g.push(at(tint(new THREE.TorusGeometry(1.08, 0.035, 5, 40), k % 2 ? dark : wicker), [0, 0.06 + k * 0.09, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; g.push(cyl(i % 2 ? wicker : dark, 0.03, 0.03, 0.42, 5, [Math.cos(a) * 1.08, 0.17, Math.sin(a) * 1.08])); }
  for (const s of [-0.72, 0.72]) g.push(tube('#6e4526', [[s, -0.3, -1.35], [s, -0.3, 0.9], [s, -0.22, 1.3], [s, 0, 1.45]], 0.07, 20, 6));
  return g;
}

export default {
  ground: -6,
  dust: [0.06, 0.5, '#fff2d0'],
  floor: { main: ['#ffffff', '#ebe4d8'] },
  trim: null,
  skirt: 1.6,
  mat(name) { const m = M(); return name === 'moss' ? m.moss : name === 'levada' ? m.zones.levada : m.hidden; },
  side() { return M().side; },
  rails(list) {
    const r = rng(61), e = edging(r), logs = [];
    for (const q of list) {
      const [x, y, z] = q.c, [ux, uy, uz] = q.u, L = q.e[0], h = q.e[1] * 2, zn = zone(x, z), n = Math.max(1, Math.round(L * 2 / 0.46));
      if (zn === 'town' && h < 0.9) logs.push(box('#b9ad9c', L * 2, h * 0.75, 0.2, [0, -h * 0.12, 0]).applyMatrix4(new THREE.Matrix4().makeBasis(V3(...q.u), V3(...q.v), V3(...q.w)).setPosition(x, y, z)));
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5 + (r() - 0.5) * 0.5) / n * 2 - 1) * L, p = (dy) => [x + ux * t + (r() - 0.5) * 0.08, y + uy * t + dy, z + uz * t + (r() - 0.5) * 0.08], base = -h / 2;
        if (zn === 'peak') e.rock(p(base + h * 0.3), 0.22, h * 0.85, e.pick(['#6a5650', '#4a3e40', '#80685a', '#94604a']));
        else if (zn === 'forest') { e.rock(p(base + h * 0.2), 0.24, h * 0.6, e.pick(['#4f6b34', '#6a8a42', '#5a4c32'])); e.grass(p(base + h * 0.35), 1, e.pick(['#4f8a38', '#77a844'])); }
        else if (zn === 'levada') { e.rock(p(base + h * 0.3), 0.23, h * 0.75, e.pick(['#948e80', '#7a786c', '#a8a08c'])); if (i % 3 === 0) e.grass(p(base + h * 0.6), 0.75, '#5f9440'); }
        else if (zn === 'farm') { e.rock(p(base + h * 0.3), 0.24, h * 0.7, e.pick(['#c2ab88', '#a08c72', '#b49e80'])); if (i % 3 === 1) e.grass(p(base + h * 0.5), 0.8, '#98a63e'); }
        else if (zn === 'carpet') { e.grass(p(base + h * 0.2), 1, '#2f7a38'); e.flower(p(base + h * 0.55), 1.15, e.pick(['#e8364a', '#ffffff', '#ffd23f', '#d83a8a', '#8a4ac0'])); }
        else if (h >= 0.9) e.rock(p(0), 0.25, h * 0.6, e.pick(['#a89c8c', '#8c8072']));
        else if (i % 2 === 0) e.flower(p(h * 0.3), 1, e.pick(['#e8364a', '#ffffff', '#b04ac8']));
      }
    }
    const g = new THREE.Group(); g.add(...e.meshes()); if (logs.length) g.add(merged(logs, std(), true));
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(); g.position.set(c.x + 0.25, c.h, c.z + 0.25);
    g.add(merged([cyl('#6e4526', 0.05, 0.07, 1.2, 8, [0, 0.6, 0]), cyl('#f2e6cf', 0.16, 0.1, 0.12, 10, [0, 1.22, 0])]));
    const lamp = new THREE.MeshStandardMaterial({ color: '#7a6a50', emissive: lin('#ffb347'), emissiveIntensity: 0 }), m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), lamp); m.position.y = 1.42; g.add(m);
    kit.anim.push((t, w) => { lamp.emissiveIntensity += ((w.checkIndex >= i ? 2.4 : 0) - lamp.emissiveIntensity) * 0.08; });
    return g;
  },
  goal(G, kit) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 60), new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: lin('#ffc44d'), emissiveIntensity: 2 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(G.x + G.w / 2, G.h + 0.12, G.z + G.d / 2);
    kit.anim.push((t) => ring.scale.setScalar(1 + 0.06 * Math.sin(t * 3)));
    return ring;
  },
  mover(m, kit) {
    const g = new THREE.Group();
    if (m.type === 'tray' && m.skin === 'sled') {
      const body = merged(sled(), std({ roughness: 0.6 }), true), crew = new THREE.Group();
      // 坂の上の側に立って綱を持つ 2 人
      const men = merged([...man(-0.9, -1.5), ...man(0.9, -1.5), tube('#d8c49a', [[-0.82, 0.8, -1.15], [-0.85, 0.45, -0.85], [-0.8, 0.3, -0.6]], 0.025), tube('#d8c49a', [[0.82, 0.8, -1.15], [0.85, 0.45, -0.85], [0.8, 0.3, -0.6]], 0.025)], std(), true);
      men.scale.set(1.15, 1.2, 1.1); crew.add(body, men); g.add(crew);
      let yaw = 0, pitch = 0;
      crew.rotation.order = 'YXZ';
      kit.anim.push((t, w) => {
        g.position.set(m.px, m.py, m.pz);
        const s = smooth(m.s), a = along(Math.max(0, s - 0.02)), b = along(Math.min(1, s + 0.03)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
        const want = Math.atan2(b[0] - a[0], b[2] - a[2]);
        yaw += (want - yaw) * 0.12; pitch += (Math.atan2(a[1] - b[1], l) * 0.5 - pitch) * 0.1;
        crew.rotation.set(pitch, yaw, m.going ? Math.sin(t * 11) * 0.025 : 0);
      });
      return g;
    }
    if (m.type === 'slider' && m.skin === 'barrel') {
      const roll = new THREE.Group(), wood = [cyl('#9c6230', 0.42, 0.42, 0.9, 16, [0, 0, 0], [Math.PI / 2, 0, 0])];
      wood.push(cyl('#b97a3e', 0.47, 0.47, 0.34, 16, [0, 0, 0], [Math.PI / 2, 0, 0]));
      for (const z of [-0.38, -0.18, 0.18, 0.38]) wood.push(at(tint(new THREE.TorusGeometry(Math.abs(z) < 0.3 ? 0.475 : 0.43, 0.03, 5, 24), '#3b3b42'), [0, 0, z]));
      wood.push(box('#5a3418', 0.62, 0.06, 0.02, [0, 0, 0.46]), box('#5a3418', 0.06, 0.62, 0.02, [0, 0, 0.46]));
      roll.add(merged(wood, std({ roughness: 0.55 }), true)); roll.position.y = 0.46; g.add(roll);
      kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); roll.rotation.z = -m.px / 0.46; });
      return g;
    }
    if (m.type === 'slider' && m.skin === 'float') {
      const r = rng(Math.round(m.x)), p = [cyl('#f0e6d0', 0.55, 0.62, 0.45, 16, [0, 0.35, 0]), cyl('#d2432f', 0.63, 0.63, 0.08, 16, [0, 0.55, 0]), cyl('#6e4526', 0.04, 0.04, 1.3, 6, [0, 1.2, 0])];
      for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = r() * 0.55, y = 0.6 + (0.55 - q) * 1.1 + r() * 0.1; p.push(ico(['#e8364a', '#ffd23f', '#ffffff', '#a056c8', '#ff7ab0'][i % 5], 0.1, 0, [Math.cos(a) * q, y, Math.sin(a) * q])); }
      for (const s of [-0.5, 0.5]) p.push(cyl('#4a3022', 0.16, 0.16, 0.1, 10, [s, 0.16, 0], [0, 0, Math.PI / 2]));
      p.push(cone('#2f7fd0', 0.2, 0.4, 3, [0.14, 1.75, 0], [0, 0, -Math.PI / 2], [1, 1, 0.1]));
      g.add(merged(p, std(), true)); kit.anim.push((t) => { g.position.set(m.px, m.py, m.pz); g.rotation.y = Math.sin(t * 2 + m.x) * 0.3; });
      return g;
    }
    if (m.type === 'bump' && m.skin === 'stone') {
      g.add(merged([at(tint(new THREE.DodecahedronGeometry(0.4, 0), '#9a8f92'), [0, 0.38, 0], [0.2, 1, 0], [0.9, 1.5, 0.9]), at(tint(new THREE.DodecahedronGeometry(0.24, 0), '#b3a7a0'), [0.05, 1.02, 0], [1, 0.4, 0])], std({ flatShading: true }), true));
      g.position.set(m.x, m.y, m.z); return g;
    }
    if (m.type === 'bump' && m.skin === 'pot') {
      const p = [cyl('#c4663c', 0.36, 0.25, 0.48, 14, [0, 0.24, 0]), cyl('#d9794a', 0.4, 0.4, 0.08, 14, [0, 0.5, 0])];
      for (let i = 0; i < 16; i++) p.push(ico(i % 3 ? '#e8364a' : '#ffffff', 0.11, 0, [Math.cos(i * 2.4) * 0.26 * (i / 16 + 0.3), 0.66 + (16 - i) * 0.008, Math.sin(i * 2.4) * 0.26 * (i / 16 + 0.3)]));
      g.add(merged(p, std(), true)); g.position.set(m.x, m.y, m.z); return g;
    }
    if (m.type === 'seesaw') {
      const p = [], L = m.len * 2;
      for (const z of [-0.77, 0, 0.77]) {
        const rad = z ? 0.36 : 0.4, y = z ? -rad - 0.05 : -rad;
        p.push(cyl(z ? '#6a4a30' : '#7d5a3a', rad, rad, L, 12, [0, y, z], [0, 0, Math.PI / 2]));
        for (const e of [-1, 1]) p.push(cyl('#d9b37a', rad * 0.82, rad * 0.82, 0.03, 12, [e * m.len, y, z], [0, 0, Math.PI / 2]), cyl('#8a6238', rad * 0.45, rad * 0.45, 0.04, 12, [e * m.len, y, z], [0, 0, Math.PI / 2]));
      }
      for (let i = 0; i < 26; i++) p.push(ico(i % 2 ? '#7fae4c' : '#5c8a3a', 0.16, 0, [-m.len + (i * 0.37 % 1) * L, -0.14, (i % 2 ? 1 : -1) * (0.38 + (i % 3) * 0.3)], [1.6, 0.45, 1]));
      g.add(merged(p, std(), true)); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.z = m.a; });
      return g;
    }
    if (m.type === 'striker') {
      const p = [cyl('#f2e6cf', 0.95, 1.0, 0.04, 28, [0, 0.02, 0]), at(tint(new THREE.TorusGeometry(0.8, 0.07, 6, 36), '#e8364a'), [0, 0.06, 0], [Math.PI / 2, 0, 0]), box('#6e4526', 0.9, 0.5, 1.1, [-1.25, 0.25, 0]), cyl('#3b3b48', 0.36, 0.42, 1.4, 16, [-1.15, 0.9, 0], [0, 0, -0.55])];
      for (const h of [0.55, 0.95, 1.35]) p.push(at(tint(new THREE.TorusGeometry(0.42, 0.045, 5, 24), '#d9a441'), [-1.15 + (h - 0.9) * 0.61, h, 0], [Math.PI / 2, -0.55, 0]));
      g.add(merged(p, std({ roughness: 0.4 }), true)); g.position.set(m.x, m.y, m.z); return g;
    }
    return null;
  },
  sky(g, W, H, r, glow, disc) {
    const q = g.createLinearGradient(0, 0, 0, H);
    for (const [k, c] of [[0, '#4a6fb4'], [0.3, '#8fb2dc'], [0.55, '#f2d5b0'], [0.72, '#e6c7b4'], [1, '#6f8fb8']]) q.addColorStop(k, c);
    g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 26; k++) glow(r() * W, H * (0.3 + r() * 0.5), W * (0.04 + r() * 0.08), '255,246,232', 0.7, 0.35);
    glow(W * 0.2, H * 0.3, W * 0.2, '255,220,150', 0.8, 0.8);
  },
  build(kit) {
    const { group, lv, anim } = kit, r = rng(21), add = (...o) => group.add(...o), height = makeHeight(lv);
    const land = terrain(height); add(land);
    // 床の上に場所ごとの素材を敷き、縁を崩す
    const beds0 = {}, e = edging(rng(62)), zones = M().zones;
    for (const c of lv.cells.values()) {
      const q = beds0[zone(c.x + 0.5, c.z + 0.5)] ||= { p: [], u: [], i: [] }, n = q.p.length / 3, P = [[c.x, c.h[0], c.z], [c.x + 1, c.h[1], c.z], [c.x + 1, c.h[2], c.z + 1], [c.x, c.h[3], c.z + 1]];
      for (const [x, y, z] of P) { q.p.push(x, y + 0.004, z); q.u.push(x / 4, z / 4); }
      q.i.push(n, n + 3, n + 2, n, n + 2, n + 1);
    }
    for (const [k, q] of Object.entries(beds0)) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(q.p.length).fill(1), 3)); g.setIndex(q.i); g.computeVertexNormals();
      const m = new THREE.Mesh(g, zones[k]); m.receiveShadow = true; add(m);
    }
    for (const w of lv.walls) {
      const { a, b, open, cell } = w; if (!open) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, ox = mx - cell.x - 0.5, oz = mz - cell.z - 0.5, d = Math.hypot(ox, oz) || 1, zn = zone(cell.x + 0.5, cell.z + 0.5);
      for (const f of [0.25, 0.75]) e.lip(zn, mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f), ox / d, oz / d);
    }
    for (const s of lv.sheets) {
      const W = s.nu + 1, step = s.skin === 'levada' ? 1 : 2;
      for (let j = 0; j <= s.nu; j += step) for (const [v, in1] of [[0, 1], [s.nv, s.nv - 1]]) {
        const p = s.pts[v * W + j], q = s.pts[in1 * W + j], ox = p[0] - q[0], oz = p[2] - q[2], d = Math.hypot(ox, oz) || 1;
        e.lip(s.skin === 'levada' ? 'levada' : 'forest', p[0], p[1], p[2], ox / d, oz / d);
      }
    }
    add(...e.meshes());

    // 道に近い所を避けるための点
    const path = [];
    for (const c of lv.cells.values()) path.push([c.x + 0.5, c.z + 0.5, c.h[0]]);
    for (const s of lv.sheets) for (const p of s.pts) path.push([p[0], p[2], p[1]]);
    for (let i = 0; i <= 80; i++) { const p = along(i / 80); path.push([p[0], p[2], p[1]]); }
    const clear = (x, z, d) => path.every(([px, pz]) => Math.abs(px - x) > d || Math.abs(pz - z) > d);
    // 手前に立つ背の高い物が道を隠さないように、すぐ奥側の道を調べる
    const hides = (x, y, z, tall) => path.some(([px, pz, py]) => { const s = ((x - px) + (z - pz)) / 2, q = Math.abs((x - px) - (z - pz)); return s > 0 && s < tall * 1.3 && q < 2.2 && y + tall > py + 0.2 + s * 0.7; });
    const scatter = (n, x0, x1, z0, z1, opt) => {
      const out = [];
      for (let k = 0; k < n * 6 && out.length < n; k++) {
        const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), y = height(x, z);
        if (y < (opt.min ?? 0.3) || y > (opt.max ?? 40) || !clear(x, z, opt.gap) || (opt.tall && hides(x, y, z, opt.tall))) continue;
        out.push([x, y, z]);
      }
      return out;
    };
    const pick = (a) => a[(r() * a.length) | 0];

    const shrub = mergeGeometries([oct('#ffffff', 0.3, [0, 0.12, 0], [1.2, 0.8, 1]), oct('#e8f0d0', 0.2, [0.26, 0.08, 0.1])]);
    add(spread(shrub, std({ flatShading: true }), [...scatter(180, 20, 62, -6, 34, { gap: 1.6, max: 21 }), ...scatter(220, 40, 100, 26, 90, { gap: 1.6, max: 17 })].map(([x, y, z]) => {
      const s = 0.5 + r() * 1.1;
      return { p: [x, y, z], ry: r() * 6, s: [s, s, s], c: pick(y > 14.5 ? ['#1d4a30', '#3a6e3a', '#5a8a3c', '#2c5c46'] : ['#3f6e2c', '#6f9a3a', '#98a63e', '#566f2e']) };
    })));

    // 雲海。上が朝日、下が影の雲を 3 段に重ねる
    const cloudTex = canvasTex(256, (g, s) => {
      const q = rng(41);
      for (let k = 0; k < 90; k++) {
        const t = q(), x = s * (0.2 + t * 0.6), y = s * (0.64 - Math.sin(t * 3.14) * q() * 0.26), d = s * (0.06 + q() * 0.1) * (0.6 + Math.sin(t * 3.14) * 0.6);
        const c = g.createRadialGradient(x, y, 0, x, y, d);
        c.addColorStop(0, 'rgba(255,255,255,0.75)'); c.addColorStop(0.6, 'rgba(255,255,255,0.4)'); c.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = c; g.beginPath(); g.arc(x, y, d, 0, 6.283); g.fill();
      }
      g.globalCompositeOperation = 'source-atop';
      const v = g.createLinearGradient(0, s * 0.3, 0, s * 0.8);
      v.addColorStop(0, '#fff6e4'); v.addColorStop(0.5, '#e8dce8'); v.addColorStop(1, '#8c94c4');
      g.fillStyle = v; g.fillRect(0, 0, s, s);
    });
    const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false });
    cloudMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\nmvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));\ngl_Position = projectionMatrix * mvPosition;'); };
    const puffs = [];
    for (const [layer, n, tone] of [[15.4, 150, '#a4a8d8'], [16.8, 130, '#dcd2e8'], [18, 70, '#ffffff']]) {
      for (let k = 0, got = 0; k < n * 8 && got < n; k++) {
        const x = -30 + r() * 62, z = -30 + r() * 62, w = 7 + r() * 6, y = layer + r() * 0.7 - ease(16, 30, x + z);
        if (x + z > 31 || !clear(x, z, 1.4 + w * 0.22) || hides(x, y - 1, z, 2)) continue;
        puffs.push({ p: [x, y, z], s: [w, w * (0.42 + r() * 0.12), 1], c: tone }); got++;
      }
    }
    puffs.sort((a, b) => a.p[0] + a.p[1] + a.p[2] - (b.p[0] + b.p[1] + b.p[2]));
    const sea = spread(new THREE.PlaneGeometry(1, 1), cloudMat, puffs); sea.receiveShadow = false; sea.userData.fx = true; add(sea); anim.push((t) => { sea.position.x = Math.sin(t * 0.12) * 0.7; sea.position.z = -Math.sin(t * 0.12) * 0.7; });

    // 月桂樹の森
    const woods = [...scatter(58, 10, 40, -4, 28, { gap: 1.7, tall: 1.6, min: 14 }), ...scatter(39, 22, 36, 14, 46, { gap: 1.8, min: 12 }), ...scatter(26, -6, 14, 18, 30, { gap: 2, min: 12 })];
    const trees = woods.map(([x, y, z]) => { const s = 0.7 + r() * 0.6, front = x + z > 36 ? 0.75 : 1; return { p: [x, y - 0.1, z], ry: r() * 6, s: [s, s * front, s] }; });
    add(spread(trunk(), std(), trees), spread(leaves(), std({ roughness: 0.9, flatShading: true }), trees.map((q) => ({ ...q, s: [q.s[0] * 0.9, q.s[1], q.s[2] * 0.9], c: pick(['#2f6b4c', '#3f7a4a', '#1f5248', '#6a8a42']) }))));
    add(spread(beard(), std(), trees));
    // 森の霧
    const fogTex = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    const fog = new THREE.MeshBasicMaterial({ map: fogTex, color: lin('#cfe8dc'), transparent: true, opacity: 0.3, depthWrite: false });
    const mists = [];
    for (let k = 0; k < 22; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, color: fog.color, transparent: true, opacity: 0.26, depthWrite: false })); m.userData.fx = true; m.position.set(14 + r() * 20, 19.4 + r() * 1.6, 2 + r() * 20); m.scale.set(6 + r() * 5, 1.8 + r(), 1); mists.push([m, m.position.x, r() * 6]); add(m); }
    anim.push((t) => { for (const [m, x, ph] of mists) m.position.x = x + Math.sin(t * 0.2 + ph) * 1.5; });
    // しだ
    const fern = mergeGeometries([...Array(7)].map((_, i) => cone('#ffffff', 0.12, 0.7, 3, [Math.cos(i * 0.9) * 0.25, 0.18, Math.sin(i * 0.9) * 0.25], [Math.sin(i * 0.9) * 1.1, 0, -Math.cos(i * 0.9) * 1.1], [1, 1, 0.3])));
    add(spread(fern, std(), scatter(180, 10, 40, 2, 30, { gap: 1.4, min: 13 }).map(([x, y, z]) => ({ p: [x, y, z], ry: r() * 6, c: pick(['#5c9a48', '#78b255', '#3f7f46']) }))));

    // 水路の縁石と紫陽花
    const curve = (z) => { let i = 0; while (i < LEVADA.length - 2 && z > LEVADA[i + 1][2]) i++; const a = LEVADA[i], b = LEVADA[i + 1], f = (z - a[2]) / (b[2] - a[2]); return a.map((v, k) => v + (b[k] - v) * f); };
    const s0 = lv.sheets.find((s) => s.skin === 'levada');
    add(spread(ico('#ffffff', 0.24, 0, [0, 0.14, 0]), std(), [...Array(150)].map(() => { const z = 14 + r() * 16, p = curve(z), x = p[0] - 1.6 - r() * 1.3; return { p: [x, Math.max(height(x, z), p[1] - 0.7) + r() * 0.2, z], s: [1, 0.8, 1].map((v) => v * (0.6 + r() * 0.7)), c: pick(['#6f8ff0', '#9a78e0', '#5fb0f0', '#4f8a3c', '#4f8a3c']) }; })));
    // 山側を流れる水と、道との間の石の縁
    const strip = (f0, f1, lift) => {
      const P = [], UV = [], I = [], W = s0.nu + 1;
      const pt = (j, f) => { const v = f * s0.nv, i = Math.min(s0.nv - 1, Math.floor(v)), a = s0.pts[i * W + j], b = s0.pts[(i + 1) * W + j]; return a.map((q, k) => mix(q, b[k], v - i)); };
      for (let j = 0; j <= s0.nu; j++) { for (const f of [f0, f1]) { const p = pt(j, f); P.push(p[0], p[1] + lift, p[2]); } UV.push(j / 9, 0, j / 9, 0.6); if (j < s0.nu) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I); g.computeVertexNormals();
      return { g, pt };
    };
    const mountain = s0.pts[0][0] < s0.pts[s0.nv * (s0.nu + 1)][0] ? [0.03, 0.42] : [0.58, 0.97];
    const channel = strip(...mountain, 0.015), flow = new THREE.Mesh(channel.g, M().water); flow.material.side = THREE.DoubleSide; flow.receiveShadow = true; add(flow);
    const inner = mountain[0] < 0.5 ? mountain[1] : mountain[0], kerb = [];
    for (let j = 0; j <= s0.nu; j++) { const p = channel.pt(j, inner); kerb.push({ p: [p[0], p[1] + 0.02, p[2]], ry: r() * 6, s: [0.13, 0.06, 0.13], c: pick(['#d8cfba', '#bfb6a2']) }); }
    add(spread(oct('#ffffff', 1, [0, 0, 0]), std({ flatShading: true }), kerb));
    // 水門の板
    add(merged([box('#8a5a30', 0.14, 1.3, 0.14, [38.0, 19, 16]), box('#8a5a30', 0.14, 1.3, 0.14, [40.3, 18.6, 16]), box('#a06c3a', 2.5, 0.16, 0.18, [39.15, 19.6, 16])], std(), true));
    anim.push((t) => { M().waterTex.offset.x = -(t * 0.5) % 1; });

    // 滝
    const fallTex = canvasTex(256, (g, s) => {
      const q = rng(5); g.clearRect(0, 0, s, s); g.fillStyle = 'rgba(190,226,240,0.42)'; g.fillRect(0, 0, s, s);
      for (let k = 0; k < 70; k++) { const x = q() * s, y = q() * s, l = 60 + q() * 150, w = 5 + q() * 20; for (const o of [-s, 0, s]) { const c = g.createLinearGradient(0, y + o, 0, y + o + l); c.addColorStop(0, 'rgba(255,255,255,0)'); c.addColorStop(0.7, `rgba(255,255,255,${0.35 + q() * 0.55})`); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(x, y + o, w, l); if (x + w > s) g.fillRect(x - s, y + o, w, l); } }
    });
    // 落ちる形。上は一つの幅で、下へ行くほど筋に分かれて薄れる
    const mask = canvasTex(256, (g, s) => {
      const q = rng(8); g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.filter = 'blur(5px)';
      for (let k = 0; k < 17; k++) { const x = s * (0.1 + 0.8 * (k + q() * 0.6) / 17), len = s * (0.55 + q() * 0.45), w = s * (0.035 + q() * 0.06); const c = g.createLinearGradient(0, 0, 0, len); c.addColorStop(0, '#fff'); c.addColorStop(0.55, '#ccc'); c.addColorStop(1, '#000'); g.fillStyle = c; g.beginPath(); g.moveTo(x - w, 0); g.lineTo(x + w, 0); g.lineTo(x + (q() - 0.5) * 30 + w * 0.4, len); g.lineTo(x + (q() - 0.5) * 30 - w * 0.4, len); g.fill(); }
    });
    const curtain = (x, y0, y1, z, w0, w1, lean, opacity) => {
      const g = new THREE.PlaneGeometry(1, 1, 6, 8), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), t = 0.5 - p.getY(i); p.setXYZ(i, x + u * mix(w0, w1, t ** 1.5) + Math.sin(t * 5 + u * 9) * 0.14 * t, mix(y0, y1, t), z + Math.sqrt(t) * lean + (0.25 - u * u) * 0.9); }
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: fallTex, alphaMap: mask, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); m.userData.fx = true; m.frustumCulled = false; add(m);
    };
    curtain(47, 20.6, 10.6, 30.4, 1.7, 4.6, 0.9, 0.95); curtain(46.7, 20.3, 12, 30.75, 1, 2.6, 1.3, 0.8); curtain(47.4, 16.4, 9.4, 34.7, 0.9, 2.4, 0.9, 0.85);
    anim.push((t) => { fallTex.offset.y = (t * 0.9) % 1; });
    const spray = [];
    for (let k = 0; k < 18; k++) { const low = k < 13, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, color: lin('#eef8ff'), transparent: true, opacity: low ? 0.42 : 0.5, depthWrite: false })); m.userData.fx = true; const s = low ? 2 + r() * 2.4 : 0.5 + r() * 0.6; m.position.set(47 + (r() - 0.5) * (low ? 4.5 : 1.6), low ? 12.2 + r() * 2.6 : 20 + r() * 0.5, low ? 32 + r() * 0.8 : 30.6); m.scale.set(s, s * 0.6, 1); spray.push([m, m.position.y, r() * 6, s]); add(m); }
    anim.push((t) => { for (const [m, y, ph, s] of spray) { const k = (t * 0.35 + ph) % 1; m.position.y = y + k * 0.6; m.scale.set(s * (0.8 + k * 0.5), s * (0.5 + k * 0.3), 1); m.material.opacity = 0.5 * Math.sin(k * 3.14); } });
    const rocks = [];
    for (let i = 0; i < 22; i++) {
      const x = 42.2 + i * 0.46 + r() * 0.2, top = 19.6 + Math.sin(i * 0.55) * 1.6 + r() * 1.2, low = 12;
      rocks.push({ p: [x, (top + low) / 2, 29.6 + (i % 3) * 0.22], s: [0.55 + r() * 0.3, (top - low) / 1.5, 0.7], ry: r() * 6, c: pick(['#6f6a70', '#837a72', '#5d6660', '#77706c']) });
      rocks.push({ p: [x, top, 29.5 + r() * 0.4], s: [0.8, 0.45, 0.8], ry: r() * 6, c: pick(['#4f6b3c', '#668a45', '#57684e']) });
    }
    add(spread(new THREE.DodecahedronGeometry(0.75, 0), std({ vertexColors: false, flatShading: true }), rocks));
    // 隧道の石のアーチ
    const arch = [];
    for (const x of [42.4, 44.6]) for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; arch.push(box(i % 2 ? '#8d8478' : '#a29888', 0.6, 0.42, 0.34, [x, 17.7 + Math.sin(a) * 1.1, 33 - Math.cos(a) * 1.25], [-a + Math.PI / 2, 0, 0])); }
    for (const x of [42.4, 44.6]) for (const z of [31.75, 34.25]) arch.push(box('#8d8478', 0.55, 0.8, 0.34, [x, 17.3, z]));
    add(merged(arch, std({ flatShading: true }), true));

    // 町の家。そりの坂に沿う家は向きをそろえ、ほかは山の斜面に散らす
    const homes = [];
    const views = [...Array(30)].map((_, i) => {
      const a = along(i / 34), b = along(i / 34 + 0.16), az = Math.atan2(a[0] - b[0], a[2] - b[2]);
      return [a, [a[0] + Math.sin(az) * 11.4, a[1] + 5.2, a[2] + Math.cos(az) * 11.4]];
    });
    const blocks0 = (x, y, z) => views.some(([a, c]) => {
      const dx = c[0] - a[0], dz = c[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz), 0, 1);
      return Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z) < 1.1 && y + 1.5 > mix(a[1], c[1], t) + 0.1;
    });
    const home = (x, y, z, ry, s) => {
      if (blocks0(x, y, z)) return;
      if ((z < 29 && x > 32 && x < 54) || (z < 34 && x > 43 && x < 50.5) || !clear(x, z, 1.45) || hides(x, y, z, 1.5) || homes.some((h) => Math.hypot(h.p[0] - x, h.p[2] - z) < 1.12)) return;
      homes.push({ p: [x, y - 0.15, z], ry, s: [s, s * (0.92 + r() * 0.2), s], type: [0, 1, 2, 3, 0, 1][(r() * 6) | 0], c: pick(['#ffffff', '#ffffff', '#ffffff', '#fff0b8', '#ffd6c8', '#d8ecff']) });
    };
    // 坂の両側は、通りに面して詰めて 2 列
    for (let s = 0.04; s < 0.97; s += 0.028) {
      const a = along(s), b = along(s + 0.02), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l;
      for (const side of [-1, 1]) for (const far of [2.5, 3.75]) {
        const x = a[0] + nx * side * far, z = a[2] + nz * side * far, front = (x + z) > a[0] + a[2] + 0.5;
        home(x, front ? Math.min(height(x, z), a[1] - 2.1) : Math.min(Math.max(height(x, z), a[1] - 0.9), a[1] + 0.1), z, Math.atan2(-nx * side, -nz * side), 0.95 + r() * 0.12);
      }
    }
    // 斜面の町は、短い通りごとにまとめる
    const blocks = [...scatter(34, 41, 66, 20, 50, { gap: 2, min: 8 }), ...scatter(30, 44, 100, 30, 84, { gap: 2.5, min: 0.7, max: 17 }), ...scatter(26, 90, 146, 40, 76, { gap: 2.5, min: 0.6, max: 15 }), ...scatter(8, -6, 24, 36, 70, { gap: 3, min: 1, max: 17 })];
    for (const [bx, , bz] of blocks) {
      const ry = (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.3, ux = Math.cos(ry), uz = -Math.sin(ry), n = 3 + ((r() * 4) | 0);
      for (let i = 0; i < n; i++) for (const row of [0, 1]) { const x = bx + ux * (i - n / 2) * 1.2 - uz * row * 1.45, z = bz + uz * (i - n / 2) * 1.2 + ux * row * 1.45; if (height(x, z) > 0.6 && r() < 0.85) home(x, height(x, z), z, ry, 0.82 + r() * 0.2); }
    }
    const roofed = (w, h, d, x = 0, y = 0, z = 0) => [box('#f7f1e6', w, h, d, [x, y + h / 2, z]), at(tint(new THREE.CylinderGeometry(0.001, 0.72, 0.46, 4, 1), '#c2432c'), [x, y + h + 0.22, z], [0, Math.PI / 4, 0], [w * 1.08, 1, d * 1.08])];
    const gable = (w, h, d) => [box('#f7f1e6', w, h, d, [0, h / 2, 0]), at(tint(new THREE.CylinderGeometry(0.58, 0.58, w + 0.1, 3, 1), '#ad3826'), [0, h + 0.14, 0], [0, 0, Math.PI / 2], [0.8, 1, d * 1.12])];
    const glass = (list, lamp) => list.map(([x, y, z = 0.456]) => pane(lamp ? '#ffcf78' : '#39485c', 0.17, 0.23, [x, y, z + (lamp ? 0.015 : 0)]));
    const KINDS = [
      { body: [...roofed(0.82, 1.3, 0.9), pane('#2f6a54', 0.2, 0.36, [0, 0.19, 0.457]), box('#8a5a34', 0.7, 0.05, 0.14, [0, 0.66, 0.5])], panes: [[-0.2, 0.92], [0.2, 0.92], [-0.24, 0.4]] },
      { body: [...gable(1.3, 0.72, 0.86), pane('#8a3a2a', 0.2, 0.36, [0.34, 0.19, 0.436]), box('#f0e8da', 0.14, 0.42, 0.14, [-0.4, 1.05, 0])], panes: [[-0.4, 0.42, 0.436], [-0.08, 0.42, 0.436]] },
      { body: [...roofed(0.62, 1.08, 0.9, -0.3), ...roofed(0.66, 0.62, 0.7, 0.32, 0, 0.14), pane('#2f6a54', 0.2, 0.34, [0.32, 0.18, 0.497])], panes: [[-0.3, 0.72], [-0.3, 0.34]] },
      { body: [box('#f7f1e6', 1.04, 0.66, 0.92, [0, 0.33, 0]), box('#c9a27a', 1.1, 0.07, 0.98, [0, 0.69, 0]), ...roofed(0.52, 0.42, 0.56, -0.22, 0.72, -0.14), pane('#2f5a7a', 0.2, 0.34, [0.22, 0.18, 0.467]), oct('#4f8a3c', 0.16, [0.3, 0.82, 0.2])], panes: [[-0.24, 0.38, 0.466]] },
    ];
    // 段々畑の石垣を、段の高さの線に沿って積む
    {
      const P = [], C = [], D = 1.1, tone = ['#d8ccb4', '#c2b298', '#e4d8c0'].map((c) => lin(c));
      const quad = (a, b, c, d, k) => { for (const q of [a, b, c, a, c, d]) { P.push(...q); C.push(k.r, k.g, k.b); } };
      for (let z = 28; z < 84; z += D) for (let x = 44; x < 112; x += D) {
        const q = [[x, z], [x + D, z], [x + D, z + D], [x, z + D]], hs = q.map(([a, b]) => height(a, b));
        for (let L = 1.7; L < 15; L += 1.7) {
          const cut = [];
          for (let k = 0; k < 4; k++) { const a = hs[k] - L, b = hs[(k + 1) % 4] - L; if (a * b < 0) { const t = a / (a - b); cut.push([mix(q[k][0], q[(k + 1) % 4][0], t), mix(q[k][1], q[(k + 1) % 4][1], t)]); } }
          if (cut.length !== 2) continue;
          const [[ax, az], [bx, bz]] = cut, mx = (ax + bx) / 2, mz = (az + bz) / 2;
          if (!clear(mx, mz, 1.6) || hides(mx, L - 0.6, mz, 1) || path.some(([px, pz, py]) => Math.hypot(px - mx, pz - mz) < 3 && L > py - 1) || homes.some((h) => Math.hypot(h.p[0] - mx, h.p[2] - mz) < 0.8)) continue;
          const k = pick(tone), top = L + 0.2, low = L - 0.55;
          quad([ax, low, az], [bx, low, bz], [bx, top, bz], [ax, top, az], k);
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, std({ side: THREE.DoubleSide, roughness: 0.95 })); m.receiveShadow = true; add(m);
    }

    const lit = new THREE.MeshStandardMaterial({ color: '#000000', emissive: lin('#ffb95a'), emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
    KINDS.forEach((k, i) => { const list = homes.filter((h) => h.type === i); add(spread(mergeGeometries([...k.body, ...glass(k.panes)]), std(), list), spread(mergeGeometries(glass(k.panes, true)), lit, list)); });
    // 山の上まで続く灯
    const lamps = new THREE.MeshBasicMaterial({ color: lin('#ffc46a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const glim = spread(new THREE.OctahedronGeometry(0.12, 0), lamps, [...scatter(520, -10, 100, -10, 84, { gap: 1.8, min: 0.4, max: 21 }), ...scatter(380, 90, 148, 24, 78, { gap: 1.8, min: 0.4, max: 21 })].map(([x, y, z]) => ({ p: [x, y + 0.45 + r() * 0.4, z], s: [1, 1, 1].map(() => 0.6 + r() * 0.9) }))); glim.userData.fx = true; add(glim);
    // 町と畑の緑と花
    add(spread(palm(), std(), scatter(70, 44, 90, 24, 80, { gap: 1.8, tall: 1.8, min: 0.6 }).map(([x, y, z]) => ({ p: [x, y, z], ry: r() * 6, s: [1, 1, 1].map(() => 0.9) }))));
    const jacaranda = scatter(40, 42, 68, 22, 52, { gap: 1.9, tall: 1.7, min: 8 }).map(([x, y, z]) => ({ p: [x, y - 0.5, z], ry: r() * 6, s: [0.55, 0.55, 0.55] }));
    add(spread(trunk(), std(), jacaranda), spread(leaves(), std(), jacaranda.map((q) => ({ ...q, c: pick(['#a271d6', '#8a5fd0', '#c088e0']) }))));
    const tufts = scatter(46, 44, 64, 22, 48, { gap: 1.1, min: 8 }).flatMap(([x, , z], k) => [...Array(7)].map((_, i) => { const px = x + Math.cos(i * 2.4) * 0.13 * i, pz = z + Math.sin(i * 2.4) * 0.13 * i; return [px, height(px, pz), pz, k]; })).filter(([x, , z]) => clear(x, z, 0.8));
    const hues = ['#e8364a', '#ffffff', '#b04ac8', '#ff6fa0', '#ffb13b'];
    add(spread(bloom(), std(), tufts.map(([x, y, z, k]) => ({ p: [x, y, z], ry: r() * 6, s: [1.2, 1.2, 1.2], c: hues[k % 5] }))));
    const beds = [ ...scatter(160, 62, 86, 50, 74, { gap: 1.2 }), ...scatter(120, -4, 20, -4, 12, { gap: 1.5, min: 16 })];
    add(spread(bloom(), std(), beds.map(([x, y, z]) => ({ p: [x, y, z], ry: r() * 6, c: x < 22 && z < 14 ? pick(['#ffd23f', '#ffffff']) : pick(['#e8364a', '#ffffff', '#b04ac8', '#ff6fa0', '#ffb13b']) }))));
    // 町の道の縁の花鉢
    const rim = [];
    for (let x = 50.3; x < 56; x += 0.45) rim.push([x, 16.95, 29.75]);
    for (let z = 36.2; z < 45; z += 0.45) rim.push([z < 41 ? 51.75 : 50.75, z < 41 ? 16.9 - (z - 36) * 0.28 : 15.5, z], [z < 41 ? 55.25 : 57.25, z < 41 ? 16.9 - (z - 36) * 0.28 : 15.5, z]);
    add(spread(bloom(), std(), rim.map((p) => ({ p, ry: r() * 6, c: pick(['#e8364a', '#ffffff', '#b04ac8']) }))));

    // そりの坂道。白と黒の小石の道と、両側の低い白壁
    const P = [], UV = [], walls = [], N = 110;
    let len = 0, prev = along(0);
    for (let i = 0; i <= N; i++) {
      const s = i / N, p = along(s), a = along(Math.max(0, s - 0.01)), b = along(Math.min(1, s + 0.01)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l;
      len += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p;
      for (const e of [-1.55, 1.55]) { P.push(p[0] + nx * e, p[1] - 0.38, p[2] + nz * e); UV.push(e / 4, len / 4); }
      if (i % 2 === 0 && i > 2 && i < N - 2) for (const e of [-1.62, 1.62]) walls.push({ p: [p[0] + nx * e, p[1] - 0.45, p[2] + nz * e], ry: Math.atan2(b[0] - a[0], b[2] - a[2]) });
    }
    const idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const road = new THREE.BufferGeometry(); road.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); road.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); road.setIndex(idx); road.computeVertexNormals();
    road.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3));
    const way = new THREE.Mesh(road, M().zones.chute.clone()); way.material.side = THREE.DoubleSide; way.receiveShadow = true; add(way);
    add(spread(stone(), std({ flatShading: true }), walls.flatMap((q) => [-0.2, 0.2].map((d) => ({ p: [q.p[0] + Math.sin(q.ry || 0) * d, q.p[1] + 0.1, q.p[2] + Math.cos(q.ry || 0) * d], ry: r() * 6, s: [0.2 + r() * 0.06, 0.2 + r() * 0.14, 0.2 + r() * 0.06], c: pick(['#cfc4b0', '#a89c8c', '#bdb09a']) })))));
    add(spread(bloom(), std(), walls.filter((_, i) => i % 3 === 0).map((q) => ({ p: [q.p[0], q.p[1] + 0.3, q.p[2]], ry: r() * 6, c: pick(['#6f8ff0', '#9a78e0', '#e8364a', '#ffffff']) }))));
    // 坂の下の石積み
    add(spread(box('#ffffff', 2.8, 1, 0.75, [0, -0.5, 0]), std(), [...Array(56)].map((_, i) => { const s = i / 55, p = along(s), q = along(Math.min(1, s + 0.02)); return { p: [p[0], p[1] - 0.95, p[2]], ry: Math.atan2(q[0] - p[0], q[2] - p[2] + 1e-6), s: [1, Math.max(0.3, p[1] - 0.9 - height(p[0], p[2])), 1], c: i % 2 ? '#8b7d6d' : '#99897a' }; })));

    // ぶどう畑の列
    const vine = mergeGeometries([cyl('#6e4526', 0.04, 0.05, 0.5, 5, [0, 0.25, 0]), ico('#ffffff', 0.3, 0, [0, 0.55, 0], [1.3, 0.8, 0.8])]);
    const rows = [];
    for (let z = 66; z < 90; z += 1.3) for (let x = 62; x < 94; x += 0.8) { const y = height(x, z); if (y > 0.5 && y < 7 && clear(x, z, 1.4) && r() < 0.8) rows.push({ p: [x, y, z], ry: r(), c: pick(['#6fa23c', '#8db544', '#c9a23a', '#5b8a34']) }); }
    add(spread(vine, std(), rows));
    const terrace = [];
    for (let z = 66.65; z < 90; z += 2.6) for (let x = 62; x < 96; x += 1.2) { const y = height(x, z); if (y > 0.4 && y < 7 && clear(x, z, 1.6)) terrace.push({ p: [x, y + 0.1, z], c: r() < 0.5 ? '#c9bba4' : '#ab9c88' }); }
    add(spread(box('#ffffff', 1.22, 0.55, 0.22), std(), terrace));
    // 樽の積み置き
    const stack = [];
    for (const [x, y, z] of [[75.9, 3, 77], [75.9, 3, 78.1], [75.9, 3, 77.55], [82.1, 3, 83.5], [75.8, 1.5, 90]]) stack.push(cyl('#9c6230', 0.45, 0.45, 0.85, 12, [x, y + 0.45 + (z === 77.55 ? 0.8 : 0), z]), at(tint(new THREE.TorusGeometry(0.46, 0.03, 5, 16), '#3b3b42'), [x, y + 0.62 + (z === 77.55 ? 0.8 : 0), z], [Math.PI / 2, 0, 0]));
    add(merged(stack, std(), true));

    // 港。桟橋の杭、舟、筏の飾り、灯台
    const pier = [];
    for (const c of lv.cells.values()) if (c.h[0] <= 1.6 && c.x % 2 === 0 && c.z % 2 === 0) pier.push({ p: [c.x + 0.2, -0.6, c.z + 0.2], s: [1, c.h[0] + 0.5, 1] });
    add(spread(cyl('#5c3d26', 0.18, 0.2, 1, 7, [0, 0.5, 0]), std(), pier));
    const hull = mergeGeometries([cyl('#ffffff', 0.55, 0.3, 0.45, 8, [0, 0.2, 0], undefined, [2, 1, 0.8]), cyl('#d8b070', 0.5, 0.5, 0.04, 8, [0, 0.43, 0], undefined, [2, 1, 0.8]), cyl('#6e4526', 0.03, 0.03, 1.4, 5, [0, 1.1, 0]), cone('#fbf3e0', 0.45, 1.1, 3, [0.25, 1.15, 0], undefined, [1, 1, 0.12])]);
    const boats = [];
    for (let k = 0; k < 60; k++) { const x = 66 + r() * 60, z = 80 + r() * 30; if (clear(x, z, 2.6) && height(x, z) < -1 && !hides(x, 0, z, 1.8)) boats.push({ p: [x, 0, z], ry: r() * 6, c: pick(['#e8364a', '#2f7fd0', '#ffd23f', '#f4f0e6']) }); }
    const fleet = spread(hull, std(), boats); add(fleet); anim.push((t) => { fleet.position.y = Math.sin(t * 1.3) * 0.05; });
    // 海に浮かべる灯籠。夜だけ光る
    const floating = [];
    for (let k = 0; k < 190; k++) { const x = 96 + r() * 46, z = 90 + r() * 36; if (clear(x, z, 3) && height(x, z) < -1) floating.push({ p: [x, 0.12, z], ry: r() * 6, s: [1, 0.8, 1].map((v) => v * (0.7 + r() * 0.7)) }); }
    const toro = spread(new THREE.OctahedronGeometry(0.15, 0), lamps, floating); toro.userData.fx = true; add(toro); anim.push((t) => { toro.position.y = Math.sin(t * 1.1) * 0.05; });
    const deco = [];
    for (const [x0, x1, z] of [[101, 112, 86.85], [101, 112, 96.15]]) for (let x = x0 + 0.2; x < x1; x += 0.42) deco.push({ p: [x, 1.05, z] });
    for (let z = 87; z < 96; z += 0.42) deco.push({ p: [100.85, 1.05, z] });
    add(spread(bloom(), std(), deco.map((q) => ({ ...q, ry: r() * 6, c: pick(['#e8364a', '#ffd23f', '#ffffff', '#b04ac8']) }))));
    // 花の絨毯
    add(spread(cyl('#ffffff', 0.16, 0.16, 0.012, 7, [0, 0.008, 0]), std(), [...Array(420)].map((_, i) => { const x = 101.5 + r() * 10, z = 87.5 + r() * 8, d = Math.hypot(x - 106.5, z - 91.5); return { p: [x, 1, z], c: ['#e8364a', '#ffffff', '#ffd23f', '#b04ac8'][Math.floor(d / 0.9) % 4] }; })));
    const light = [cyl('#f6f0e4', 0.6, 0.85, 3.6, 16, [0, 1.8, 0]), cyl('#c8352b', 0.7, 0.72, 0.6, 16, [0, 1.6, 0]), cyl('#3b3b48', 0.72, 0.72, 0.12, 16, [0, 3.65, 0]), cone('#c8352b', 0.62, 0.55, 16, [0, 4.7, 0]), box('#2f6a54', 0.4, 0.7, 0.1, [0, 0.35, 0.82])];
    const tower = merged(light, std(), true); tower.position.set(122.5, 1, 87); add(tower);
    add(merged([box('#8b7d6d', 9, 3, 3.6, [122, -0.55, 87])], std()));
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.65, 12), new THREE.MeshStandardMaterial({ color: '#fff2c0', emissive: lin('#ffd36a'), emissiveIntensity: 1 })); lantern.position.set(122.5, 5.1, 87); add(lantern);

    // 海
    const wave = ripple('#2b77a8', '#e8f8ff'); wave.repeat.set(60, 60);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: wave, roughness: 0.3, metalness: 0.2, fog: false }));
    water.position.set(60, SEA, 50); water.receiveShadow = true; add(water);
    anim.push((t) => wave.offset.set(t * 0.012, t * 0.007));
    // 沖の大きな帆船と、その後ろの白い航跡
    const ship = [cyl('#7a3b28', 1, 0.6, 0.8, 8, [0, 0.4, 0], undefined, [2.6, 1, 0.8]), cyl('#d8b070', 0.95, 0.95, 0.06, 8, [0, 0.82, 0], undefined, [2.6, 1, 0.8]), cyl('#f4efe4', 1.02, 1.02, 0.1, 8, [0, 0.72, 0], undefined, [2.6, 1, 0.8])];
    for (const [x, h] of [[-1.3, 3.2], [0.2, 4], [1.6, 2.8]]) ship.push(cyl('#5c3d26', 0.05, 0.07, h, 6, [x, 0.8 + h / 2, 0]), box('#fbf3e0', 0.12, h * 0.34, 1.7, [x + 0.14, 0.8 + h * 0.72, 0]), box('#fbf3e0', 0.12, h * 0.3, 2, [x + 0.14, 0.8 + h * 0.36, 0]), box('#c8352b', 0.14, 0.34, 0.34, [x + 0.14, 0.8 + h * 0.72, 0]));
    const wake = [...Array(14)].map((_, i) => box('#dff2ff', 0.5, 0.02, 0.16 + i * 0.11, [-3 - i * 0.75, 0.04, 0]));
    const galleon = merged(ship.concat(wake), std(), true); add(galleon);
    anim.push((t, w) => { const n = this.night ? this.night.v : 0, far = n > 0.3; galleon.position.set(far ? 122 : 86 + Math.sin(t * 0.03) * 3, Math.sin(t) * 0.06, far ? 81 : 55 - Math.sin(t * 0.03) * 3); galleon.rotation.y = -Math.PI * 0.6; });
    const glint = [];
    for (let k = 0; k < 420; k++) { const x = 60 + r() * 70, z = 30 + r() * 80; if (height(x, z) < -1 && clear(x, z, 1.4)) glint.push({ p: [x, 0.03, z], ry: Math.PI / 4, s: [0.5 + r() * 1.4, 1, 1] }); }
    const shine = new THREE.MeshBasicMaterial({ color: lin('#cfeeff'), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const sparkle = spread(new THREE.PlaneGeometry(0.7, 0.07).rotateX(-Math.PI / 2), shine, glint); sparkle.userData.fx = true; add(sparkle);
    anim.push((t) => { shine.opacity = (0.32 + Math.sin(t * 2.2) * 0.16) * (1 - 0.85 * night.v); });

    // 小ネタ: 峰で新聞を読むとかげ
    const liz = [box('#c8352b', 0.7, 0.05, 0.45, [0, 0.3, 0], [0, 0, 0.12]), box('#c8352b', 0.05, 0.55, 0.45, [-0.42, 0.55, 0], [0, 0, 0.45]), box('#f4efe4', 0.71, 0.052, 0.12, [0, 0.3, 0], [0, 0, 0.12])];
    for (const [x, z] of [[-0.3, -0.2], [-0.3, 0.2], [0.3, -0.2], [0.3, 0.2]]) liz.push(cyl('#6e4526', 0.03, 0.03, 0.34, 5, [x, 0.15, z]));
    liz.push(tube('#5f8a3a', [[-0.35, 0.72, 0], [-0.15, 0.45, 0], [0.2, 0.42, 0], [0.55, 0.3, 0.1], [0.85, 0.12, 0.3], [0.9, 0.02, 0.55]], 0.11, 18, 7), ico('#6a9a40', 0.17, 1, [-0.33, 0.82, 0], [1.3, 0.9, 0.9]), ico('#111111', 0.035, 0, [-0.22, 0.9, 0.13]), box('#f8f5ea', 0.04, 0.34, 0.46, [0.02, 0.72, 0], [0, 0, -0.25]));
    const lizard = merged(liz, std(), true); lizard.position.set(1.2, 24, 4.9); lizard.scale.setScalar(1.15); add(lizard, merged([at(tint(new THREE.DodecahedronGeometry(1.3, 0), '#9a909c'), [1.2, 22.95, 4.9], [0, 0.6, 0], [1.1, 0.8, 0.9])], std({ flatShading: true })));
    // 小ネタ: 岩の上の海鳥の巣
    const nest = [at(tint(new THREE.TorusGeometry(0.35, 0.13, 6, 16), '#a08250'), [0, 0.1, 0], [Math.PI / 2, 0, 0]), ico('#ffffff', 0.22, 1, [0, 0.28, 0], [1.3, 0.9, 1]), ico('#6f7480', 0.13, 1, [0.22, 0.5, 0]), cone('#222222', 0.05, 0.18, 5, [0.38, 0.5, 0], [0, 0, -Math.PI / 2]), box('#6f7480', 0.5, 0.06, 0.2, [-0.18, 0.38, 0.14], [0.2, 0, 0.3])];
    const bird = merged(nest, std(), true); bird.position.set(17.4, 22.25, 0.6); add(bird, merged([at(tint(new THREE.DodecahedronGeometry(0.8, 0), '#7c7480'), [17.4, 21.5, 0.6], [0, 0.4, 0], [1, 1.1, 1])], std({ flatShading: true })));
    // 小ネタ: 屋根の上の猫
    const cat = [ico('#f0a04a', 0.24, 1, [0, 0.2, 0], [1.4, 0.9, 1]), ico('#f0a04a', 0.16, 1, [0.32, 0.4, 0]), cone('#f0a04a', 0.06, 0.12, 4, [0.3, 0.56, 0.08]), cone('#f0a04a', 0.06, 0.12, 4, [0.3, 0.56, -0.08]), tube('#f0a04a', [[-0.3, 0.2, 0], [-0.55, 0.25, 0.1], [-0.6, 0.55, 0.05]], 0.05)];
    const neko = merged([...cat, box('#f7f1e6', 1.4, 1.1, 1.1, [0, -0.65, 0]), box('#c2432c', 1.6, 0.14, 1.3, [0, -0.05, 0])], std(), true); neko.position.set(48.6, 17.9, 29.4); add(neko);
    // 小ネタ: 家より大きいバナナ
    const banana = merged([tube('#ffd83a', [[-1.1, 0.5, 0], [-0.4, 0.12, 0], [0.5, 0.15, 0], [1.15, 0.75, 0]], 0.3, 20, 6), ico('#5a4020', 0.14, 0, [1.18, 0.8, 0]), ico('#7a9a30', 0.2, 0, [-1.13, 0.55, 0])], std({ flatShading: true, roughness: 0.4 }), true);
    banana.position.set(84.2, Math.max(height(84.2, 80), 1.6), 80); banana.scale.setScalar(1.3); banana.rotation.y = 0.9; add(banana);

    // 星
    const stars = []; for (let k = 0; k < 340; k++) stars.push(-40 + r() * 170, 8 + r() * 40, -50 + r() * 60);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    const starMat = new THREE.PointsMaterial({ color: '#dfe8ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
    const sky = new THREE.Points(sg, starMat); sky.userData.fx = true; sky.frustumCulled = false; add(sky);

    // 花火。玉のいる場所の奥の空に開く。3 発に 1 発は特別な形
    const SPARK = 130, SHELLS = 9;
    const dot = canvasTex(64, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });
    const sledShape = [];
    for (let i = 0; i < 40; i++) { const a = i / 39; sledShape.push([mix(-1, 1, a), -0.2 - Math.sin(a * Math.PI) * 0.45]); }
    for (let i = 0; i < 24; i++) sledShape.push([mix(-1, 1, i / 23), -0.2]);
    for (const x of [-0.45, 0.45]) { for (let i = 0; i < 10; i++) sledShape.push([x, -0.1 + i * 0.07]); for (let i = 0; i < 14; i++) sledShape.push([x - 0.3 + i * 0.046, 0.62]); for (let i = 0; i < 9; i++) sledShape.push([x - 0.14 + i * 0.035, 0.76]); }
    const shells = [...Array(SHELLS)].map((_, n) => {
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(SPARK * 3), col = new Float32Array(SPARK * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({ map: dot, size: 9, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const p = new THREE.Points(geo, mat); p.userData.fx = true; p.frustumCulled = false; p.visible = false; add(p);
      return { p, pos, col, mat, born: -n * 0.45, dir: [] };
    });
    // 海に映る光の帯
    const streaks = shells.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dot, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.y = Math.PI / 4; m.userData.fx = true; add(m); return m; });
    const fire = (s, n, b) => {
      s.count = (s.count || 0) + 1;
      const special = n === 0 && s.count % 2 === 1, hue = ['#ff4a5a', '#ffd25a', '#5ad0ff', '#c77bff', '#6dff9a', '#ffffff'][(r() * 6) | 0], a = lin(special ? '#ffe7a0' : hue), c = lin(special ? '#ff7a5a' : '#ffffff');
      // 画面の右向きと奥向き
      const off = -8 + r() * 14, back = 6 + r() * 7;
      s.at = special ? [b.x - 7, b.y + 4.5, b.z - 9] : [b.x + off * 0.71 - back * 0.71, b.y + 1.6 + r() * 3.4, b.z - off * 0.71 - back * 0.71];
      s.r = special ? 3.4 : 2 + r() * 1.8;
      for (let i = 0; i < SPARK; i++) {
        if (special) { const [u, v] = sledShape[i % sledShape.length]; s.dir[i] = [u * 0.71, v, -u * 0.71]; }
        else { const y = r() * 2 - 1, q = Math.sqrt(1 - y * y), t = r() * 6.28, k = i % 3 === 0 ? 0.55 : 1; s.dir[i] = [Math.cos(t) * q * k, y * k, Math.sin(t) * q * k]; }
        const m = i % 3 === 0 ? c : a; s.col.set([m.r, m.g, m.b], i * 3);
      }
      s.p.geometry.attributes.color.needsUpdate = true; streaks[n].material.color.copy(a); streaks[n].position.set(s.at[0] + 3, SEA + 0.05, s.at[2] + 3);
    };
    const night = { v: 0 };
    anim.push((t, w) => {
      const n = night.v;
      lit.emissiveIntensity = n * 2.2; lamps.opacity = n; starMat.opacity = ease(0.7, 1, n); lamps.visible = n > 0.01; 
      shells.forEach((s, i) => {
        const age = t - s.born;
        if (n < 0.8) { s.p.visible = false; streaks[i].material.opacity = 0; return; }
        if (age > 2.6 || !s.at) { if (age > 0) { s.born = t + r() * 0.5; fire(s, i, w.ball); } return; }
        s.p.visible = age >= 0;
        const grow = 1 - Math.exp(-age * 3.2), drop = age * age * 0.14, fade = clamp(1 - (age - 1.1) / 1.4, 0, 1);
        for (let k = 0; k < SPARK; k++) { const d = s.dir[k]; s.pos.set([s.at[0] + d[0] * s.r * grow, s.at[1] + d[1] * s.r * grow - drop, s.at[2] + d[2] * s.r * grow], k * 3); }
        s.p.geometry.attributes.position.needsUpdate = true; s.mat.opacity = fade; streaks[i].material.opacity = fade * 0.45;
      });
    });
    night.sea = water.material; night.land = land.material; night.cloud = cloudMat;
    this.night = night;
  },
  mood: (() => {
    // 時刻の順: 夜明け、朝の霧、昼前、昼、そりの午後、夕方、港の暮れ、大みそかの夜
    const c = (...a) => a.map((q) => lin(q));
    const SUN = c('#ffc890', '#d8f0e0', '#fff1d8', '#fff6e8', '#ffe2b0', '#ffaa62', '#c88ad0', '#8aa0ff'), HAZE = c('#d8a890', '#6f9e8e', '#8fb8c8', '#a8cce4', '#d8c4b0', '#d88a70', '#5a4a86', '#0e1640');
    const POW = [2.3, 1.9, 2.7, 2.9, 2.9, 2.5, 1.2, 0.45], ENV = [0.65, 0.55, 0.7, 0.75, 0.7, 0.55, 0.32, 0.12], SKY = [1, 0.8, 1, 1.05, 1, 0.75, 0.4, 0.09], NIGHT = [0, 0, 0, 0, 0, 0.12, 0.55, 1], BLOOM = [0.16, 0.22, 0.2, 0.2, 0.22, 0.3, 0.38, 0.42];
    const phase = (b) => b.x > 91 || (b.x > 87 && b.z > 86) ? 7 : b.z > 86 ? 6 : b.z > 64 ? (b.z > 70 ? 5 : 4.4) : b.z > 44.5 ? 4 : b.x > 41 ? 3 : b.z > 13.5 ? 2 : b.x > 14.5 || b.z > 9 ? 1 : 0;
    let p = null, wide = 0, rise = 0, chase = 0, back = null;
    const color = new THREE.Color(), dusk = lin('#38467e');
    return function (t, w, { sun, rim, haze, bloom, scene, camera, dt }) {
      const k = Math.min(1, (dt || 0.016) * 0.9), to = phase(w.ball);
      p = p === null || Math.abs(to - p) > 3 ? to : p + (to - p) * k;
      const i = Math.min(6, Math.floor(p)), f = p - i, n = (a) => mix(a[i], a[i + 1], f);
      sun.color.copy(color.copy(SUN[i]).lerp(SUN[i + 1], f)); sun.intensity = n(POW);
      if (haze) haze.color.copy(color.copy(HAZE[i]).lerp(HAZE[i + 1], f));
      if (rim) rim.intensity = mix(1, 0.7, n(NIGHT));
      if (this.night) { this.night.sea.color.copy(color.set('#ffffff').lerp(dusk, n(NIGHT))); this.night.land.color.copy(color.set('#ffffff').lerp(dusk, n(NIGHT) * 0.8)); }
      if (scene) { scene.environmentIntensity = n(ENV); scene.backgroundIntensity = n(SKY); }
      if (bloom) bloom.strength = n(BLOOM);
      if (this.night) { this.night.v = n(NIGHT); this.night.cloud.color.copy(color.set('#ffffff').lerp(dusk, n(NIGHT))); }
      // そりでは後ろの低い所へ回り込み、港の花火では引いて遠くまで見せる
      const sled = w.movers.find((m) => m.skin === 'sled');
      const riding = !!sled && sled.going && sled.s > 0.02 && sled.s < 0.87 && Math.hypot(w.ball.x - sled.px, w.ball.z - sled.pz) < 1.8;
      const way = Math.min(1, (dt || 0.016) * 1.2);
      const want = to === 7 ? 0.8 : 0;
      wide += (want - wide) * way; rise += ((to === 7 ? 1 : 0) - rise) * way;
      chase = clamp(chase + (riding ? 1 : -1.4) * (dt || 0.016) * 0.75, 0, 1);
      if (riding) {
        const a = along(sled.s), b = along(Math.min(1, sled.s + 0.16)), az = Math.atan2(a[0] - b[0], a[2] - b[2]);
        back = back === null ? az : back + Math.atan2(Math.sin(az - back), Math.cos(az - back)) * Math.min(1, (dt || 0.016) * 2.5);
      } else if (chase === 0) back = null;
      const e = smooth(chase), d = camera.position.length(), tall = camera.aspect < 1;
      const turnTo = back === null ? 0 : Math.atan2(Math.sin(back - Math.PI / 4), Math.cos(back - Math.PI / 4));
      const az = Math.PI / 4 + turnTo * e, el = mix(Math.atan2(0.98 - wide * 0.36, Math.SQRT2), tall ? 0.47 : 0.43, e), far = mix(d, 12.5, e);
      camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(far);
      const side = wide * 2.4 * (1 - rise), ahead = 6 * e;
      camera.lookAt(side - rise * 2 - Math.sin(az) * ahead, rise * 0.8 + e * 0.2, -side - rise * 2 - Math.cos(az) * ahead);
      camera.fov = 30 + wide * (tall ? 21 : 13) + e * (tall ? 28 : 14); camera.updateProjectionMatrix();
      if (haze) haze.far = mix(26, 85, e);
    };
  })(),
};
