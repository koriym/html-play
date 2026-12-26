// 白樺の家、いちばん長い日。白い紙に明るい水彩をにじませ、細い墨の線で描く。
import * as THREE from 'three';
import { canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
const GROUND = 1.0, INK = '#43343c', RED = '#c93a2c', GREEN = '#4f8f45', BLUE = '#3f78b8', WHITE = '#fbf7ee', YELLOW = '#f2c53d', PINK = '#e9829a', OCHRE = '#d8a85c', SKIN = '#f3c8a4';
const made = {}, once = (k, f) => (made[k] ||= f());

// ── 水彩の筆と墨の線 ──
function blob(g, x, y, r, rn, rough = 0.28) {
  const n = 18, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (1 - rough + rn() * rough * 2); pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); }
  g.beginPath(); g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  g.closePath();
}
// にじみ一滴。ふちに絵の具がたまる
function wash(g, x, y, r, color, a, rn) {
  g.fillStyle = g.strokeStyle = color;
  blob(g, x, y, r, rn); g.globalAlpha = a; g.fill(); g.globalAlpha = Math.min(1, a * 1.1); g.lineWidth = Math.max(1, r * 0.035); g.stroke();
  blob(g, x + r * 0.1, y - r * 0.08, r * 0.6, rn); g.globalAlpha = a * 0.5; g.fill();
  g.globalAlpha = 1;
}
function ink(g, pts, w, rn, color = INK) {
  g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14));
    let p = a;
    for (let k = 1; k <= n; k++) {
      const q = [a[0] + (b[0] - a[0]) * k / n + (rn() - 0.5) * w, a[1] + (b[1] - a[1]) * k / n + (rn() - 0.5) * w];
      g.lineWidth = w * (0.45 + rn()); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); p = q;
    }
  }
}
// 上下左右がつながる下地
function tile(name, size, base, draw) {
  return once('t-' + name, () => {
    const t = canvasTex(size, (g, s) => {
      const rn = rng([...name].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 9973);
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      const wrap = (x, y, r, f) => { const seed = rn() * 1e6 | 0; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) if (x + dx > -r * 1.4 && x + dx < s + r * 1.4 && y + dy > -r * 1.4 && y + dy < s + r * 1.4) f(x + dx, y + dy, rng(seed)); };
      draw(g, s, rn, wrap);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  });
}
const paperTex = () => tile('paper', 256, '#ffffff', (g, s, rn, wrap) => { for (let i = 0; i < 40; i++) wrap(rn() * s, rn() * s, 20 + rn() * 30, (x, y, r) => wash(g, x, y, 14 + r() * 30, r() < 0.5 ? '#b9b4d6' : '#ffffff', 0.12, r)); });
const grassTex = (name, hues) => tile(name, 512, '#e9f0c4', (g, s, rn, wrap) => {
  for (let i = 0; i < 90; i++) wrap(rn() * s, rn() * s, 60, (x, y, r) => wash(g, x, y, 22 + r() * 40, hues[r() * hues.length | 0], 0.34, r));
  for (let i = 0; i < 150; i++) wrap(rn() * s, rn() * s, 16, (x, y, r) => { for (let k = 0; k < 3; k++) ink(g, [[x + k * 5, y], [x + k * 5 + (k - 1) * 5 + r() * 4, y - 9 - r() * 8]], 1.3, r, '#3f6a3a'); });
  for (let i = 0; i < 46; i++) wrap(rn() * s, rn() * s, 8, (x, y, r) => { g.fillStyle = [WHITE, WHITE, YELLOW, PINK, '#8fa8e0'][r() * 5 | 0]; blob(g, x, y, 4 + r() * 3, r); g.fill(); g.fillStyle = '#c8802a'; g.fillRect(x - 1, y - 1, 2.5, 2.5); });
});
const boardTex = (name, base, hues, n, dir) => tile(name, 512, base, (g, s, rn) => {
  const w = s / n;
  for (let i = 0; i < n; i++) {
    g.save(); if (dir) { g.translate(s, 0); g.rotate(Math.PI / 2); }
    g.globalAlpha = 0.5; g.fillStyle = hues[i % hues.length]; g.fillRect(0, i * w + 3, s, w - 7); g.globalAlpha = 1;
    for (let k = 0; k < 6; k++) wash(g, 40 + rn() * (s - 80), i * w + w / 2, w * 0.32, hues[k % hues.length], 0.22, rn);
    ink(g, [[0, i * w], [s, i * w]], 2.6, rn);
    const x = rn() * s; ink(g, [[x, i * w], [x + 2, (i + 1) * w]], 2, rn);
    for (let k = 0; k < 3; k++) { const y = i * w + 8 + rn() * (w - 16), x0 = rn() * s * 0.7; ink(g, [[x0, y], [x0 + 50 + rn() * 80, y + (rn() - 0.5) * 6]], 1, rn, '#9a6a44'); }
    g.restore();
  }
});
const floorTex = {
  parlor: () => boardTex('parlor', '#fbe6bd', ['#e7b464', '#d99c52', '#efc47a'], 8),
  table: () => boardTex('pier', '#e8e4da', ['#a9b0bc', '#c2b49c', '#98a8bc'], 9, true),
  court: () => tile('court', 512, '#fbefc6', (g, s, rn, wrap) => { for (let i = 0; i < 70; i++) wrap(rn() * s, rn() * s, 50, (x, y, r) => wash(g, x, y, 18 + r() * 32, ['#e8c65a', '#a9c46a', '#e6a77c'][r() * 3 | 0], 0.3, r)); for (let i = 0; i < 90; i++) wrap(rn() * s, rn() * s, 10, (x, y, r) => wash(g, x, y, 5 + r() * 5, [RED, BLUE, WHITE, PINK, GREEN][r() * 5 | 0], 0.8, r)); }),
  gutter: () => tile('gutter', 512, '#dceef6', (g, s, rn, wrap) => { for (let i = 0; i < 50; i++) wrap(rn() * s, rn() * s, 60, (x, y, r) => wash(g, x, y, 20 + r() * 36, ['#6fb0dc', '#8fcbe6', '#4f8fc8'][r() * 3 | 0], 0.3, r)); for (let i = 0; i < 40; i++) wrap(rn() * s, rn() * s, 70, (x, y, r) => ink(g, [[x, y], [x + 30, y + r() * 6], [x + 66, y]], 3, r, '#ffffff')); }),
  lawn: () => grassTex('lawn', ['#8fbe4e', '#6fa84a', '#c3d65c', '#7db488']),
  meadow: () => grassTex('meadow', ['#b7cc52', '#d6c34c', '#86b04a', '#e0a860']),
};
const lambert = (o) => new THREE.MeshLambertMaterial(o);
const vmat = () => once('vmat', () => lambert({ map: paperTex(), vertexColors: true, side: THREE.DoubleSide }));
const texFor = (name) => (floorTex[name === 'stones' || name === 'garden' || name === 'pumpyard' || name === 'main' || name === 'lawn' ? 'lawn' : name === 'chute' ? 'gutter' : name] || floorTex.lawn)();
const sideTex = (name) => once('side-' + name, () => {
  if (name === 'parlor') { const t = boardTex('falu', '#c4463a', ['#b23529', '#cc5140', '#a83028'], 10, true); return t; }
  if (name === 'table' || name === 'chute' || name === 'gutter') return boardTex('woodside', '#d9bd94', ['#b98a5c', '#a97c56'], 7);
  return tile('earth-' + name, 256, '#e4d4ae', (g, s, rn, wrap) => { for (let i = 0; i < 34; i++) wrap(rn() * s, rn() * s, 50, (x, y, r) => wash(g, x, y, 16 + r() * 30, ['#b9925e', '#94a860', '#a88a9c', '#cdaa70'][r() * 4 | 0], 0.3, r)); });
});

// ── 形をまとめる。色を頂点に入れ、1 枚の網にする ──
function bag() {
  const parts = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const add = (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(M.compose(V3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V3(sx, sy, sz)));
    const p = g.attributes.position, c = C(color), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 5.1 + p.getZ(i) * 3.7) * Math.sin(p.getY(i) * 4.3 + p.getX(i) * 2.2) * 0.07; col.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  };
  const box = (w, h, d, color, x, y, z, ry = 0, rx = 0, rz = 0) => add(once('box', () => new THREE.BoxGeometry(1, 1, 1)), color, x, y, z, rx, ry, rz, w, h, d);
  const cyl = (rt, rb, h, color, x, y, z, seg = 10, rx = 0, ry = 0, rz = 0) => add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, rx, ry, rz);
  const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => add(r < 0.1 ? once('bead', () => new THREE.SphereGeometry(1, 5, 3)) : once('ball', () => new THREE.SphereGeometry(1, 9, 6)), color, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz);
  const rock = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => add(once('rock', () => new THREE.IcosahedronGeometry(1, 0)), color, x, y, z, x * 3, z * 5, y, r * sx, r * sy, r * sz);
  const rod = (a, b, r, color, seg = 6) => { const d = V3(...b).sub(V3(...a)), n = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); add(new THREE.CylinderGeometry(r, r, n, seg), color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z); };
  const mesh = () => { const m = new THREE.Mesh(mergeGeometries(parts), vmat()); m.castShadow = m.receiveShadow = true; return m; };
  return { add, box, cyl, ball, rock, rod, mesh };
}
const leafGeo = () => once('leaf', () => { const s = new THREE.Shape(); s.moveTo(0, -1); s.quadraticCurveTo(0.8, -0.1, 0, 1); s.quadraticCurveTo(-0.8, -0.1, 0, -1); return new THREE.ShapeGeometry(s, 3); });
const flowerGeo = () => once('flower', () => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 0.55 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; });
// 葉や花をまとめて置く。list は [x,y,z,大きさ,色,rx,ry,rz]
function many(geo, list) {
  const m = new THREE.InstancedMesh(geo, once('manymat', () => lambert({ side: THREE.DoubleSide, emissive: '#fff', emissiveIntensity: 0.16 })), list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, k, color, rx = 0, ry = 0, rz = 0], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C(color)); });
  return m;
}

// 白樺。白い幹に墨の横すじ、しだれる明るい葉
function birch(b, leaves, r, x, y, z, h, lean = 0) {
  const top = [x + lean, y + h, z - lean];
  b.rod([x, y, z], top, 0.13, '#f7f4ec', 8);
  for (let i = 0; i < h * 3; i++) { const t = r(), a = r() * TAU; b.box(0.17 + r() * 0.1, 0.035 + r() * 0.04, 0.06, INK, x + lean * t + Math.cos(a) * 0.11, y + h * t, z - lean * t + Math.sin(a) * 0.11, -a + Math.PI / 2); }
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU, t = 0.55 + r() * 0.45, p = [x + lean * t, y + h * t, z - lean * t], q = [p[0] + Math.cos(a) * (0.6 + r()), p[1] + 0.3 + r() * 0.5, p[2] + Math.sin(a) * (0.6 + r())];
    b.rod(p, q, 0.03, '#8a7a74', 4);
    for (let s = 0; s < 4; s++) { const bx = q[0] + (r() - 0.5) * 0.9, bz = q[2] + (r() - 0.5) * 0.9, len = 4 + r() * 6 | 0; for (let k = 0; k < len; k++) leaves.push([bx + (r() - 0.5) * 0.25, q[1] + 0.25 - k * 0.19, bz + (r() - 0.5) * 0.25, 0.12 + r() * 0.06, ['#a6d85a', '#8cc63f', '#cbe66a', '#7fbc6a'][r() * 4 | 0], r() - 0.5, r() * TAU, r() - 0.5]); }
  }
}
function person(b, x, y, z, ry, dress, k = 1, hair = '#d9a04c') {
  const s = Math.sin(ry), c = Math.cos(ry), at = (dx, dz) => [x + (dx * c + dz * s) * k, z + (-dx * s + dz * c) * k];
  b.cyl(0.11 * k, 0.34 * k, 0.66 * k, dress, x, y + 0.38 * k, z, 9);
  { const [px, pz] = at(0, 0.17); b.box(0.22 * k, 0.4 * k, 0.04, WHITE, px, y + 0.36 * k, pz, ry); }
  b.cyl(0.12 * k, 0.12 * k, 0.3 * k, WHITE, x, y + 0.84 * k, z, 8);
  b.ball(0.15 * k, SKIN, x, y + 1.14 * k, z);
  b.ball(0.16 * k, hair, x, y + 1.19 * k, z, 1, 0.8, 1);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.ball(0.045 * k, [YELLOW, WHITE, RED, BLUE][i % 4], x + Math.cos(a) * 0.14 * k, y + 1.29 * k, z + Math.sin(a) * 0.14 * k); }
  for (const e of [-1, 1]) { const [ax, az] = at(e * 0.13, 0), [bx, bz] = at(e * 0.48, 0.02); b.rod([ax, y + 0.93 * k, az], [bx, y + 0.72 * k, bz], 0.04 * k, WHITE); }
}

// ── 台所 ──
function kitchen(b, group, r, leaves, flowers) {
  const Y = 12;
  // 奥の 2 面の壁。下は緑の腰板、上は白
  for (let i = 0; i < 16; i++) b.box(0.48, 1.3, 0.2, i % 2 ? '#4f9a5c' : '#5aa866', 0.25 + i * 0.5, Y + 0.65, -0.12);
  for (let i = 0; i < 12; i++) b.box(0.2, 1.3, 0.48, i % 2 ? '#4f9a5c' : '#5aa866', -0.12, Y + 0.65, 0.25 + i * 0.5);
  b.box(8, 2, 0.16, '#fdf6e4', 4, Y + 2.3, -0.14); b.box(0.16, 2, 6, '#fdf6e4', -0.14, Y + 2.3, 3);
  b.box(8.3, 0.14, 0.3, RED, 4, Y + 1.36, -0.08); b.box(0.3, 0.14, 6.3, RED, -0.08, Y + 1.36, 3); b.box(8.4, 0.18, 0.34, RED, 4, Y + 3.34, -0.08); b.box(0.34, 0.18, 6.4, RED, -0.08, Y + 3.34, 3);
  const window_ = (x, z, turn) => { const P = (dx, w, h, d, c, dy, dz) => (turn ? b.box(d, h, w, c, x + dz, Y + dy, z + dx) : b.box(w, h, d, c, x + dx, Y + dy, z + dz)); P(0, 1.5, 1.3, 0.04, '#a8d4ee', 2.35, 0.02); for (const e of [-0.78, 0, 0.78]) P(e, 0.1, 1.5, 0.1, RED, 2.35, 0.06); for (const e of [-0.7, 0, 0.7]) P(0, 1.66, 0.1, 0.1, RED, 2.35 + e, 0.06); for (const e of [-0.64, 0.64]) P(e, 0.34, 1.2, 0.06, WHITE, 2.4, 0.12); P(0, 0.3, 0.26, 0.24, '#c86a3c', 1.75, 0.2); for (let i = 0; i < 9; i++) { const dx = (r() - 0.5) * 0.6, dy = 2.0 + r() * 0.25; flowers.push(turn ? [x + 0.2, Y + dy, z + dx, 0.09, i % 3 ? RED : PINK, 0, 0, -1.3] : [x + dx, Y + dy, z + 0.2, 0.09, i % 3 ? RED : PINK, 1.3, 0, 0]); } };
  window_(2, 0, false); window_(5.8, 0, false); window_(0, 3.4, true);
  // 白い壁をめぐる花の帯
  for (let i = 0; i < 70; i++) {
    const u = i * 0.2, y = Y + 1.66 + Math.sin(u * 4.2) * 0.1, at = (dy) => (u < 8 ? [u, y + dy, -0.04] : [-0.04, y + dy, u - 8]);
    b.ball(0.075, i % 2 ? GREEN : '#7cc040', ...at(0), 1.5, 0.6, 1.5);
    if (i % 3 === 0) b.ball(0.12, [RED, BLUE, YELLOW, PINK][(i / 3) % 4], ...at(0.06), 1, 1, 1);
  }
  // 棚の皿と、つるした銅なべ
  b.box(1.6, 0.08, 0.3, '#3f6f4a', 3.9, Y + 2.3, 0.05); for (let i = 0; i < 4; i++) b.cyl(0.2, 0.2, 0.04, i % 2 ? BLUE : WHITE, 3.35 + i * 0.37, Y + 2.55, 0, 14, Math.PI / 2);
  for (let i = 0; i < 3; i++) { b.cyl(0.2 - i * 0.03, 0.16 - i * 0.03, 0.22, '#c8703c', 0.14, Y + 2.5 - i * 0.05, 0.9 + i * 0.6, 12); b.rod([0.14, Y + 2.6, 0.9 + i * 0.6], [0.02, Y + 3.2, 0.9 + i * 0.6], 0.012, INK); }
  // 長い食卓と長椅子
  b.box(1.16, 0.09, 3.0, '#fdfaf0', 3.9, Y + 0.72, 2.5); b.box(0.34, 0.02, 3.04, RED, 3.9, Y + 0.775, 2.5); b.box(1.18, 0.2, 0.02, RED, 3.9, Y + 0.6, 4.01);
  for (const [x, z] of [[3.45, 1.2], [4.35, 1.2], [3.45, 3.8], [4.35, 3.8]]) b.box(0.13, 0.72, 0.13, GREEN, x, Y + 0.36, z);
  for (const x of [3.05, 4.75]) { b.box(0.34, 0.09, 2.8, GREEN, x, Y + 0.45, 2.5); for (const z of [1.3, 3.7]) b.box(0.28, 0.45, 0.09, GREEN, x, Y + 0.22, z); }
  b.ball(0.24, '#d99a4c', 3.9, Y + 0.9, 1.6, 1.3, 0.6, 1); b.cyl(0.13, 0.2, 0.36, BLUE, 3.9, Y + 0.95, 2.5, 12); b.rod([4.05, Y + 0.96, 2.5], [4.25, Y + 1.14, 2.5], 0.03, BLUE);
  for (const z of [1.9, 2.95, 3.35]) for (const x of [3.6, 4.2]) { b.cyl(0.15, 0.1, 0.03, WHITE, x, Y + 0.8, z, 12); b.cyl(0.07, 0.05, 0.1, z > 3 ? BLUE : RED, x, Y + 0.86, z, 8); }
  b.cyl(0.11, 0.09, 0.28, '#8fc0e0', 3.9, Y + 0.92, 3.35, 9); for (let i = 0; i < 18; i++) flowers.push([3.9 + (r() - 0.5) * 0.45, Y + 1.12 + r() * 0.3, 3.35 + (r() - 0.5) * 0.45, 0.08, [YELLOW, WHITE, BLUE, PINK][i % 4], r() - 0.5, 0, r() - 0.5]);
  // 織りの敷物
  const rag = (x, z, w, d, main) => { const n = Math.round(d / 0.14); for (let i = 0; i < n; i++) b.box(w, 0.015, d / n * 0.96, i % 5 === 0 ? WHITE : i % 7 === 3 ? BLUE : i % 2 ? main : OCHRE, x, Y + 0.012, z - d / 2 + (i + 0.5) * d / n); };
  rag(2, 4.9, 3.2, 1.4, RED); rag(6.3, 3, 1.5, 3.4, GREEN);
  // 赤い窓わく。玉はここから庭へ出る
  for (const z of [1.72, 4.28]) { b.box(0.22, 3.2, 0.2, RED, 8, Y + 1.6, z); b.box(0.06, 2.7, 0.5, WHITE, 7.96, Y + 1.9, z + (z < 3 ? 0.3 : -0.3)); b.box(0.1, 0.1, 0.6, BLUE, 7.95, Y + 1.5, z + (z < 3 ? 0.3 : -0.3)); }
  b.box(0.24, 0.22, 2.76, RED, 8, Y + 3.2, 3); b.box(0.24, 0.06, 2.4, RED, 8.02, Y + 0.02, 3);
  house(b, r, flowers);
}

// 横に長い赤い木の家と納屋。台所はその 2 階を切り開いた形
function house(b, r, flowers) {
  const Y = 8.8;
  // 縦の板を張った壁。along は x 方向（z が固定）か z 方向
  const boards = (along, fixed, from, to, y0, y1) => { const n = Math.round((to - from) / 0.42), w = (to - from) / n; for (let i = 0; i < n; i++) { const t = from + (i + 0.5) * w, c = i % 2 ? '#b83a2e' : '#cc4a38'; along ? b.box(w * 0.94, y1 - y0, 0.14, c, t, (y0 + y1) / 2, fixed) : b.box(0.14, y1 - y0, w * 0.94, c, fixed, (y0 + y1) / 2, t); } };
  const pane = (along, x, y, z, w = 0.95, h = 1.25) => {
    const P = (u, v, a, c, d, col) => (along ? b.box(a, c, d, col, x + u, y + v, z) : b.box(d, c, a, col, x, y + v, z + u));
    P(0, 0, w, h, 0.1, '#8fbfe0');
    for (const e of [-w / 2, 0, w / 2]) P(e, 0, e ? 0.14 : 0.07, h + 0.14, 0.16, WHITE);
    for (const e of [-h / 2, h * 0.12, h / 2]) P(0, e, w + 0.14, e === h * 0.12 ? 0.07 : 0.14, 0.16, WHITE);
    b.box(along ? w + 0.3 : 0.3, 0.12, along ? 0.3 : w + 0.3, WHITE, x, y - h / 2 - 0.12, z);
    for (let i = 0; i < 7; i++) flowers.push([x + (along ? (r() - 0.5) * w : 0.16), y - h / 2 + r() * 0.15, z + (along ? 0.16 : (r() - 0.5) * w), 0.1, i % 3 ? RED : PINK, along ? 1.2 : 0, 0, along ? 0 : -1.2]);
  };
  boards(true, 5.96, 0, 8, Y, 11.95); boards(false, 7.96, 0, 6, Y, 11.95);
  for (const x of [1.4, 4, 6.6]) pane(true, x, 10.4, 6.08);
  for (const z of [1.4, 4.6]) pane(false, 8.08, 10.4, z);
  for (const [x, z] of [[0, 6], [8, 6], [8, 0]]) b.box(0.24, 3.2, 0.24, WHITE, x, Y + 1.55, z);
  b.box(8.2, 0.16, 0.2, WHITE, 4, 11.88, 6.06); b.box(0.2, 0.16, 6.2, WHITE, 8.06, 11.88, 3);
  // 台所の奥の壁にのる軒
  b.box(8.8, 0.14, 1.2, '#6c6a80', 4, 15.62, -0.55, 0, -0.55); b.box(1.2, 0.14, 6.6, '#6c6a80', -0.55, 15.62, 3, 0, 0, 0.55);
  // 西へのびる翼。片側が見える三角屋根
  const E = 13.3, R = 16.1;
  boards(true, 5.96, -11.5, -0.2, Y, E); boards(true, 0.04, -11.5, -0.2, Y, E); boards(false, -11.46, 0, 6, Y, E);
  for (const x of [-10.2, -8, -3.4, -1.3]) { pane(true, x, 11.9, 6.08); pane(true, x, 9.9, 6.08, 0.95, 0.9); }
  pane(true, -5.7, 11.9, 6.08);
  for (const x of [-11.5, -0.2]) for (const z of [0, 6]) b.box(0.24, E - Y, 0.24, WHITE, x, (E + Y) / 2, z);
  const half = 3.7, a = Math.atan2(R - E, 3), len = half / Math.cos(a);
  for (const e of [-1, 1]) {
    const z = 3 + e * half / 2, y = R - Math.tan(a) * half / 2;
    b.box(11.9, 0.16, len, '#75728a', -5.85, y, z, 0, e * a);
    for (const x of [-11.85, 0.15]) b.box(0.16, 0.24, len + 0.05, WHITE, x, y + 0.04, z, 0, e * a);
    for (let k = 1; k < 9; k++) b.box(11.9, 0.04, 0.06, '#5c5a74', -5.85, R - Math.tan(a) * half * k / 9 + 0.11, 3 + e * half * k / 9);
  }
  const gable = new THREE.ShapeGeometry(new THREE.Shape([[-3, 0], [3, 0], [0, R - E]].map(([u, v]) => new THREE.Vector2(u, v))));
  for (const x of [-11.46, -0.24]) b.add(gable, '#c24232', x, E, 3, 0, Math.PI / 2, 0);
  b.box(11.9, 0.2, 0.3, WHITE, -5.85, R + 0.08, 3);
  b.box(0.7, 1.5, 0.7, '#f4efe2', -8.5, 15.9, 2.2); b.box(0.86, 0.14, 0.86, RED, -8.5, 16.7, 2.2);
  // 玄関。ひさしと 3 段の階段
  b.box(1.1, 2, 0.12, GREEN, -5.7, Y + 1.2, 6.08); b.ball(0.07, YELLOW, -5.35, Y + 1.2, 6.18);
  for (const e of [-0.65, 0.65]) { b.box(0.16, 2.2, 0.16, WHITE, -5.7 + e, Y + 1.3, 6.1); b.box(0.12, 2.3, 0.12, WHITE, -5.7 + e * 1.5, Y + 1.15, 7.2); }
  b.box(2.4, 0.12, 1.5, '#75728a', -5.7, Y + 2.5, 6.75, 0, 0.3);
  for (let k = 0; k < 3; k++) b.box(2.2 + k * 0.3, 0.14, 0.45, '#e8e0d0', -5.7, Y + 0.36 - k * 0.13, 6.45 + k * 0.45);
  // 赤い板の納屋
  boards(true, 10.9, -13.8, -9.4, Y, Y + 2.3); boards(false, -9.4, 8.2, 10.9, Y, Y + 2.3);
  for (const e of [-1, 1]) { b.box(4.9, 0.14, 1.95, '#6c6a80', -11.6, Y + 2.85, 9.55 + e * 0.8, 0, e * 0.6); b.box(0.12, 0.18, 1.95, WHITE, -9.15, Y + 2.88, 9.55 + e * 0.8, 0, e * 0.6); }
  b.add(gable, '#b83a2e', -9.4, Y + 2.3, 9.55, 0, Math.PI / 2, 0, 0.45, 0.38);
  b.box(1.6, 1.8, 0.1, '#6a3a34', -11.6, Y + 0.9, 10.99); b.rod([-12.4, Y, 11.06], [-10.8, Y + 1.8, 11.06], 0.05, WHITE); b.rod([-10.8, Y, 11.06], [-12.4, Y + 1.8, 11.06], 0.05, WHITE);
  // 地面につなぐ白い柵と庭木
  const fence = [[-15, 12], [-4, 12.4], [8, 11.9]];
  for (let q = 1; q < 3; q++) { const [x0, z0] = fence[q - 1], [x1, z1] = fence[q]; for (let i = 0; i < 24; i++) { const x = x0 + (x1 - x0) * i / 24, z = z0 + (z1 - z0) * i / 24; b.box(0.1, 0.8, 0.08, WHITE, x, Y + 0.45, z); } for (const h of [0.35, 0.68]) b.rod([x0, Y + h, z0], [x1, Y + h, z1], 0.035, WHITE); }
  for (const [x, z, k] of [[-13.4, 3.5, 1.3], [-2.4, 9.6, 0.8], [2.5, 9.2, 0.9], [5.8, 9.8, 0.7]]) { b.rod([x, Y, z], [x, Y + 1.5 * k, z], 0.12 * k, '#8a6a58'); for (const [dx, dy, dz] of [[0, 2.1, 0], [0.55, 1.75, 0.2], [-0.5, 1.8, 0.3], [0.1, 1.8, -0.5]]) b.rock(0.75 * k, ['#8cbc4a', '#a6d060', '#6fa84a'][(dx * 10 | 0) + 5 & 1], x + dx * k, Y + dy * k, z + dz * k, 1, 0.85, 1); for (let i = 0; i < 40; i++) flowers.push([x + (r() - 0.5) * 2 * k, Y + (1.5 + r() * 1.3) * k, z + (r() - 0.5) * 2 * k, 0.1, i % 5 ? RED : WHITE, 0.8, r() * TAU, 0.5]); }
  for (let i = 0; i < 140; i++) { const x = -15 + r() * 23.5, z = 6.6 + r() * 5; if (Math.abs(x + 5.7) < 1.6 || x < -9 && z > 8) continue; flowers.push([x, Y + 0.1 + r() * 0.2, z, 0.1 + r() * 0.08, [WHITE, YELLOW, BLUE, PINK, RED][r() * 5 | 0], (r() - 0.5) * 0.6, r() * TAU, 0]); }
}

// ── 地面。紙の白を残して、野と湖を一枚に描く ──
function land() {
  const t = canvasTex(1024, (g, s) => {
    const rn = rng(11), k = s / 90, P = (x, z) => [(x + 16) * k, (z + 18) * k];
    g.fillStyle = '#f7f3e4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) wash(g, rn() * s, rn() * s, 14 + rn() * 42, ['#a8c85c', '#8cb860', '#d2d46a', '#9cc49c', '#e4cc70'][rn() * 5 | 0], 0.24, rn);
    // 湖と小川
    const lake = [[24, 14], [30, 10], [40, 11], [38, -6], [53, -10], [55, 12], [51, 21], [42, 22], [34, 25], [33, 28], [26, 34], [18, 34], [14, 29], [18, 24], [22.5, 22], [22.5, 17]];
    g.beginPath(); lake.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p))); g.closePath(); g.fillStyle = '#bfe0f0'; g.fill();
    g.save(); g.clip(); for (let i = 0; i < 260; i++) { const [x, y] = P(12 + rn() * 40, 8 + rn() * 28); wash(g, x, y, 12 + rn() * 30, ['#5f9fd4', '#7fbbe2', '#8fb4d8', '#ffffff'][rn() * 4 | 0], 0.3, rn); }
    for (let i = 0; i < 150; i++) { const [x, y] = P(14 + rn() * 36, 10 + rn() * 24), L = 8 + rn() * 26; ink(g, [[x, y], [x + L, y - L]], 1.6, rn, rn() < 0.6 ? '#ffffff' : '#356a9c'); } g.restore();
    ink(g, [...lake, lake[0]].map((p) => P(...p)), 2.2, rn);
    for (const w of [9, 5]) ink(g, [[-4, 24], [6, 19], [13, 14.2], [20, 11], [30, 10]].map((p) => P(...p)), w, rn, '#6fb0dc');
    for (let i = 0; i < 2600; i++) { const x = rn() * s, y = rn() * s; if (rn() < 0.6) ink(g, [[x, y], [x + (rn() - 0.5) * 5, y - 5 - rn() * 6]], 1, rn, '#5a7a4a'); else { g.fillStyle = [WHITE, YELLOW, PINK, '#8fa8e0', RED][rn() * 5 | 0]; blob(g, x, y, 2 + rn() * 2.5, rn); g.fill(); } }
    // 地面の果ては、まだらに紙へ抜く
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.55)';
    for (let i = 0; i < 520; i++) { const t = rn() * s, d = rn() * rn() * s * 0.09, side = i % 4; blob(g, side < 2 ? t : side === 2 ? d : s - d, side > 1 ? t : side === 0 ? d : s - d, 18 + rn() * 40, rn); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), lambert({ map: t, transparent: true }));
  m.rotation.x = -Math.PI / 2; m.position.set(29, GROUND, 27); m.receiveShadow = true; return m;
}

// 面の下の土手。gentle(角度) が 1 の側はなだらかな草の斜面、0 の側は岩・根・石垣・しだで隠す
function hill(s, r, shrubs, flowers, b) {
  const nu = s.nu, nv = s.nv, at = (i, j) => s.pts[j * (nu + 1) + i];
  let loop = s.loop;
  if (!loop) {
    if (s.round) loop = Array.from({ length: nu + 1 }, (_, i) => at(i, nv));
    else {
      loop = [];
      for (let i = 0; i <= nu; i++) loop.push(at(i, 0));
      for (let j = 1; j <= nv; j++) loop.push(at(nu, j));
      for (let i = nu - 1; i >= 0; i--) loop.push(at(i, nv));
      for (let j = nv - 1; j >= 0; j--) loop.push(at(0, j));
    }
  }
  const n = loop.length, cx = loop.reduce((a, p) => a + p[0], 0) / n, cz = loop.reduce((a, p) => a + p[2], 0) / n;
  const T = [0, 0.05, 0.2, 0.38, 0.58, 0.8, 1], tone = ['#8fc24e', '#9cc854', '#aed060', '#a2c468', '#b8d274', '#c8dc90', '#eef0c8'].map(C);
  const soft = loop.map((p) => (s.gentle ? s.gentle(Math.atan2(p[2] - cz, p[0] - cx) * 180 / Math.PI) : 0));
  const ring = T.map((t, k) => loop.map((p, i) => {
    const dx = p[0] - cx, dz = p[2] - cz, d = Math.hypot(dx, dz) || 1, H = Math.max(0, p[1] - GROUND);
    const wave = Math.sin(i % (n - 1) * 0.83 + k) * 0.5 + Math.sin(i % (n - 1) * 0.31) * 0.5;
    const steep = 0.16 + H * 0.3 * t * t, slope = H * (1.5 * t + 0.3 * t * t);
    const out = k === 0 ? 0 : (k === 1 ? 0.2 : steep + (slope - steep) * soft[i]) * (1 + wave * 0.3);
    let x = p[0] + dx / d * out; const z = p[2] + dz / d * out;
    if (s.minX && z < 33.5) x = Math.max(x, s.minX);
    return [x, k === 0 ? p[1] - 0.05 : p[1] - 0.05 - (H - 0.05) * t, z];
  }));
  const P = [], U = [], K = [];
  for (let k = 1; k < T.length; k++) for (let i = 1; i < n; i++) {
    const q = [[ring[k - 1], i - 1, k - 1], [ring[k - 1], i, k - 1], [ring[k], i, k], [ring[k - 1], i - 1, k - 1], [ring[k], i, k], [ring[k], i - 1, k]];
    for (const [rg, j, lv] of q) { const v = rg[j], c = tone[lv]; P.push(...v); U.push(j * 0.11, v[1] / 4); K.push(c.r, c.g, c.b); }
  }
  let run = 0;
  for (let i = 1; i < n; i++) {
    const p = loop[i], H = p[1] - GROUND;
    run += Math.hypot(p[0] - loop[i - 1][0], p[2] - loop[i - 1][2]);
    if (H < 2) continue;
    const front = (p[0] - cx) + (p[2] - cz) > -2;
    if (soft[i] < 0.75 && front) {
      if (run < 0.95) continue;
      run = 0;
      // 岩、しだ、木の根、裾の石垣
      for (const k of [2, 3, 4, 5]) if (r() < 0.4) { const q = ring[k][i], R = 0.22 + r() * 0.42; b.rock(R, ['#f6e6c8', '#e4e0c4', '#fbf0da', '#d0dcae'][r() * 4 | 0], q[0], Math.min(q[1], p[1] - 0.5 - R * 0.6), q[2], 1, 0.65, 1); b.rock(R * 0.6, '#86b64a', q[0], Math.min(q[1], p[1] - 0.5 - R * 0.6) + R * 0.4, q[2], 1, 0.35, 1); }
      for (let m = 0; m < 2; m++) { const q = ring[1 + (r() * 4 | 0)][i]; for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; shrubs.push([q[0] + Math.cos(a) * 0.32, q[1] + 0.1, q[2] + Math.sin(a) * 0.32, 0.36, ['#5f9a3c', '#8cc63f', '#4f8a4a'][j % 3], 0.5, -a + Math.PI / 2, 0]); } }
      if (r() < 0.3) { let a = ring[1][i]; for (const k of [2, 3, 4]) { const c = ring[k][i], m = [c[0] + (r() - 0.5) * 0.8, c[1], c[2] + (r() - 0.5) * 0.8]; b.rod(a, m, 0.14 - k * 0.022, '#a8948c', 5); a = m; } }
      for (let m = 0; m < 3; m++) { const q = ring[6][i]; b.rock(0.34, ['#e8e0d0', '#d4d0c0', '#f0eadc'][(i + m) % 3], q[0] + (r() - 0.5) * 0.3, 1.2 + m * 0.34, q[2] + (r() - 0.5) * 0.3, 1.25, 0.7, 1.25); }
    } else {
      const k = 1 + (r() * 5 | 0), q = ring[k][i], m = ring[1 + (r() * 5 | 0)][i - 1];
      { const k2 = 1 + (r() * 5 | 0), f = ring[k2][i], g = ring[k2][i - 1], u = r(); flowers.push([g[0] + (f[0] - g[0]) * u, g[1] + (f[1] - g[1]) * u + 0.12, g[2] + (f[2] - g[2]) * u, 0.16 + r() * 0.08, [WHITE, YELLOW, PINK, WHITE, BLUE][r() * 5 | 0], -1.2, r() * TAU, 0]); }
      if (i % 3 === 0) for (let j = 0; j < 6; j++) shrubs.push([q[0] + (r() - 0.5) * 0.6, q[1] + r() * 0.3, q[2] + (r() - 0.5) * 0.6, 0.14 + r() * 0.1, ['#8cc63f', '#6fae3c', '#b7d84a', '#5a9a50'][r() * 4 | 0], r() * 3, r() * 3, r() * 3]);
      for (const v of [q, m, ring[1 + (r() * 5 | 0)][i]]) flowers.push([v[0] + (r() - 0.5), v[1] + 0.18, v[2] + (r() - 0.5), 0.1 + r() * 0.09, [WHITE, WHITE, YELLOW, BLUE, PINK, RED][r() * 6 | 0], (r() - 0.5), r() * TAU, (r() - 0.5)]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, vmat()); m.receiveShadow = true; return m;
}
// 角度が lo..hi（度）の中なら 1。端は 20 度でなじませる
const within = (a, lo, hi) => Math.max(0, Math.min(1, Math.min(((a - lo + 540) % 360 - 180) / 20, ((hi - a + 540) % 360 - 180) / 20) + 0.5));
// 外周の点を細かく打ち、上を草でふさぐ
function plateau(corners, h, b) {
  const loop = [];
  corners.forEach(([x, z], i) => { const [u, v] = corners[(i + 1) % corners.length], n = Math.ceil(Math.hypot(u - x, v - z) / 0.6); for (let k = 0; k < n; k++) loop.push([x + (u - x) * k / n, h, z + (v - z) * k / n]); });
  loop.push(loop[0]);
  b.add(new THREE.ShapeGeometry(new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, z)))), '#a6c85a', 0, h - 0.2, 0, Math.PI / 2);
  return loop;
}

const state = { pole: 0, tod: 0, low: 0 };
const POLE = [43.5, 6, 31];

// 締めの画角の右手にひらく湖と、そこに映る花の柱。画面の上が根もと
function reflection(anim) {
  const t = canvasTex(512, (g, s) => {
    const rn = rng(23), X = s / 2;
    for (let i = 0; i < 420; i++) { const a = rn() * TAU, q = Math.sqrt(rn()); wash(g, X + Math.cos(a) * q * s * 0.38, s / 2 + Math.sin(a) * q * s * 0.42, 14 + rn() * 34, ['#4f9fd8', '#72b8e8', '#9ccbe8', '#c8c0e8', '#f4c4cc'][rn() * 5 | 0], 0.5, rn); }
    const streak = (x, y, w, h, c) => { g.globalAlpha = 0.95; g.fillStyle = c; g.beginPath(); g.ellipse(x + (rn() - 0.5) * 16, y, w, h, 0, 0, TAU); g.fill(); g.globalAlpha = 1; };
    for (let i = 0; i < 60; i++) streak(rn() * s * 0.7 + s * 0.15, rn() * s * 0.8 + s * 0.1, 14 + rn() * 30, 1.5, '#ffffff');
    for (let y = s * 0.14; y < s * 0.86; y += 6) { streak(X, y, 34 + rn() * 16, 4, ['#3f8a3f', '#5fa838', '#2f6a48'][rn() * 3 | 0]); if (rn() < 0.5) streak(X + (rn() - 0.5) * 60, y, 10, 4, ['#ffffff', '#ffd83c', RED, BLUE, PINK][rn() * 5 | 0]); }
    for (let y = s * 0.62; y < s * 0.67; y += 5) streak(X, y, s * 0.27, 4, '#3f8a3f');
    for (const e of [-1, 1]) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; streak(X + e * s * 0.22 + Math.cos(a) * 38, s * 0.54 + Math.sin(a) * 40, 12, 5, i % 3 ? '#3f8a3f' : RED); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 20), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  m.rotation.set(-Math.PI / 2, 0, 0.41); m.position.set(47, 4.4, 19);
  let k = 0;
  anim.push((time, w) => { k += ((w.done ? 1 : 0) - k) * 0.05; m.material.opacity = k; m.visible = k > 0.02; m.position.x = 47 + Math.sin(time * 1.3) * 0.06; });
  return m;
}

function build(kit) {
  const { group, anim, lv } = kit, r = rng(5), b = bag(), leaves = [], flowers = [];
  group.add(land());
  for (const s of lv.sheets) {
    const [x, y] = s.pts[0];
    // 台所と踊りの広場は下の 2 つの大地が受ける
    if (s.skin === 'gutter' || y > 11.5 || (Math.abs(y - 6) < 0.1 && x > 36.5)) continue;
    if (s.round && y > 8.5) s.gentle = (a) => within(a, -110, 40);
    group.add(hill(s, r, leaves, flowers, b));
  }
  group.add(hill({ loop: plateau([[37, 29], [40.2, 29], [42, 27.6], [43.5, 27.3], [45.6, 27.8], [47, 29.3], [47.3, 31.2], [47, 32.6], [49, 33], [49, 37], [45, 37], [43, 36], [40.5, 34.5], [37, 33]], 5.95, b), minX: 37.1, gentle: (a) => within(a, -90, 165) }, r, leaves, flowers, b));
  group.add(hill({ loop: plateau([[-15, -3], [9, -3], [9, 7], [8, 12], [-4, 12.5], [-15, 12]], 8.85, b), gentle: (a) => Math.max(0.45 * within(a, 60, 120), within(a, 110, 270)) }, r, leaves, flowers, b));
  kitchen(b, group, r, leaves, flowers);
  // 白樺の林。道の手前は低く、奥は高く
  for (const [x, y, z, h, l] of [[9.6, 8.9, 0.6, 5, 0.3], [12, 8.9, -0.4, 6, -0.2], [15.6, 8.9, 0.8, 5.4, 0.4], [17.2, 8.9, 3.4, 4.6, 0.2], [9.6, 8.9, 6.4, 4, -0.5], [10.3, 1, 14.3, 13, 0.5], [9, 1, 19, 9, 0.3], [11, 8, 21.6, 4, -0.3], [24, 1, 9, 7, 0.2], [27, 1, 7, 8, -0.3], [57, 1, 36, 9, 0.3], [21, 1, 42, 6, 0.4], [6, 1, 12, 8, 0.2], [18, 1, 40, 7, -0.2], [57, 1, 20, 7, 0.3], [36, 1, 41, 8, 0.2], [-14, 8.8, 11, 5, -0.3], [7.4, 8.8, 10.6, 4, 0.3], [-14, 8.8, -2, 6, 0.2]]) birch(b, leaves, r, x, y, z, h, l);
  for (const [cx, cz] of [[20, 4], [34, 4], [46, 6], [15, 33], [6, 38], [22, 47], [30, 52], [58, 14], [62, 28], [2, 20], [38, 6]]) {
    birch(b, leaves, r, cx + (r() - 0.5) * 5, 1, cz + (r() - 0.5) * 5, 4 + r() * 3, (r() - 0.5));
    for (let i = 0; i < 40; i++) flowers.push([cx + (r() - 0.5) * 8, 1.15, cz + (r() - 0.5) * 8, 0.18 + r() * 0.12, [WHITE, WHITE, YELLOW, BLUE, PINK, RED][r() * 6 | 0], (r() - 0.5) * 0.6, r() * TAU, 0]);
  }
  // ブランコの枝
  b.rod([10.6, 14.2, 14], [13.2, 14.6, 14.2], 0.14, '#f1ede4'); b.rod([13.2, 14.6, 14.2], [15.4, 15, 14.2], 0.08, '#f1ede4');
  // 洗濯のひもと、かごと、赤いくい
  for (const [x, z] of [[11.7, 5.7], [14.9, 5.3], [14.2, 1.3]]) { for (const e of [-0.85, 0.85]) { b.rod([x + e * 0.7, 8.9, z - e * 0.7], [x + e * 0.7, 10.65, z - e * 0.7], 0.05, OCHRE); } b.rod([x - 0.6, 10.5, z + 0.6], [x + 0.6, 10.5, z - 0.6], 0.012, INK); }
  b.cyl(0.35, 0.28, 0.34, '#c9954c', 10.4, 9.1, 5.2, 12); b.ball(0.2, WHITE, 10.35, 9.3, 5.15, 1.3, 0.7, 1.3); b.ball(0.15, BLUE, 10.55, 9.3, 5.3, 1.2, 0.6, 1);
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.62 + i / 26 * 1.3), x = 13.2 + Math.cos(a) * 4.5, z = 3.6 + Math.sin(a) * 4.5; b.box(0.09, 0.75, 0.09, RED, x, 9.5, z, -a); b.ball(0.07, WHITE, x, 9.93, z); }
  // 飛び石
  for (let i = 0; i < 7; i++) b.cyl(0.36 + r() * 0.1, 0.4, 0.05, ['#c9c4cc', '#b9bccc', '#d8d0c4'][i % 3], 13 + (i % 2 ? 0.35 : -0.3), 8.93 - i * 0.14 - (i > 5 ? 0 : 0), 7.3 + i * 0.6, 9);
  // 井戸と手押しポンプ
  b.cyl(0.75, 0.8, 0.6, '#b9b4c4', 14.3, 8.25, 17.9, 14); b.cyl(0.56, 0.56, 0.02, '#6fb0dc', 14.3, 8.56, 17.9, 14);
  b.cyl(0.16, 0.18, 1.5, GREEN, 14.3, 9.2, 17.9, 10); b.rod([14.3, 9.7, 17.9], [14.55, 9.45, 18.9], 0.08, GREEN); b.rod([14.3, 9.95, 17.9], [13.6, 10.45, 17.3], 0.05, INK); b.ball(0.2, GREEN, 14.3, 10, 17.9);
  for (let i = 0; i < 8; i++) b.ball(0.07 - i * 0.004, '#8fcbe6', 14.57 + i * 0.03, 9.3 - i * 0.14, 18.95 + i * 0.03);
  b.cyl(0.3, 0.24, 0.42, OCHRE, 11.6, 8.2, 20.6, 12);
  // 桟橋のくいと、岸の葦
  for (const x of [23.2, 26.8]) for (const z of [17.2, 21.8, 28.2, 32.8]) b.cyl(0.14, 0.14, 1.6, '#8a7a84', x, 1.6, z, 8);
  for (let i = 0; i < 300; i++) { const [cx, cz] = [[23, 24.5], [33, 27], [30, 13], [20, 31], [40, 20]][i % 5], x = cx + (r() - 0.5) * 2.4, z = cz + (r() - 0.5) * 2.4, h = 0.5 + r() * 1; b.rod([x, 1, z], [x + (r() - 0.5) * 0.3, 1 + h, z + (r() - 0.5) * 0.3], 0.018, i % 3 ? '#6f9a48' : '#a8a848', 3); if (i % 4 === 0) b.ball(0.05, '#9a5a3c', x, 1 + h, z, 1, 2.4, 1); }
  // 花の野。道のまわりに背の高い花
  for (let i = 0; i < 380; i++) {
    const x = 24 + r() * 14, z = 27 + r() * 13;
    if (Math.abs(x - 29.6) < 4.8 && Math.abs(z - 33) < 3.4 || x < 27.5 && z < 33.5 || Math.abs(x - 36) < 1.6 && Math.abs(z - 31) < 1.8) continue;
    const h = 0.35 + r() * 0.75; b.rod([x, 1, z], [x, 1 + h, z], 0.01, '#8ab85a', 3); for (let k = 0; k < 2; k++) leaves.push([x + (r() - 0.5) * 0.2, 1.1 + r() * h * 0.5, z + (r() - 0.5) * 0.2, 0.14, '#8cc63f', r() - 0.5, r() * TAU, r() - 0.5]); flowers.push([x, 1.02 + h, z, 0.12 + r() * 0.1, [WHITE, YELLOW, BLUE, PINK, RED, '#8a6ac8'][r() * 6 | 0], (r() - 0.3) * 0.8, r() * TAU, 0]);
  }
  for (const s of lv.sheets) if (s.skin === 'meadow' || s.skin === 'garden' || s.skin === 'pumpyard') for (let i = 0; i < 170; i++) {
    const u = r(), j = s.round ? s.nv - (r() < 0.5 ? 1 : 0) : r() < 0.5 ? 0 : s.nv, p = s.pts[j * (s.nu + 1) + Math.round(u * s.nu)], q = s.pts[(s.round ? 0 : Math.round(s.nv / 2)) * (s.nu + 1) + Math.round(u * s.nu)];
    const dx = p[0] - q[0], dz = p[2] - q[2], d = Math.hypot(dx, dz) || 1, out = 0.15 + r() * 0.3, x = p[0] + dx / d * out, z = p[2] + dz / d * out;
    flowers.push([x, p[1] + 0.05 + r() * 0.2, z, 0.07 + r() * 0.07, [WHITE, YELLOW, BLUE, PINK, RED][r() * 5 | 0], (r() - 0.5) * 0.7, r() * TAU, 0]);
    if (i % 2) b.rod([x, p[1] - 0.3, z], [x, p[1] + 0.12, z], 0.014, '#5a8a40', 3);
  }
  // 赤い家と納屋を遠くに
  for (const [x, z, ry, k] of [[47, 13, 0.3, 1.4], [2, 27, -0.4, 1.2], [30, 46, 0.6, 1.1], [56, 33, 0, 1.3]]) {
    b.box(2.4 * k, 1.5 * k, 1.6 * k, RED, x, 1 + 0.75 * k, z, ry);
    for (const e of [-1, 1]) b.box(2.7 * k, 0.12, 1.25 * k, '#6a6878', x + Math.sin(ry) * e * 0.48 * k, 1 + 1.95 * k, z + Math.cos(ry) * e * 0.48 * k, ry, e * 0.7);
    for (const e of [-0.6, 0.6]) b.box(0.4 * k, 0.5 * k, 0.06, WHITE, x + Math.cos(ry) * e * k + Math.sin(ry) * 0.82 * k, 1 + 0.8 * k, z - Math.sin(ry) * e * k + Math.cos(ry) * 0.82 * k, ry);
  }
  // 野に立つ隣人と、卓の焼き菓子
  person(b, 38.2, 1, 37.5, 0.8, BLUE, 1.2); person(b, 39.4, 1, 38.3, -0.4, RED, 1.1, '#8a5a34'); person(b, 26, 2, 20.9, -1.6, '#8a6ac8', 0.75);
  group.add(b.mesh(), many(leafGeo(), leaves), many(flowerGeo(), flowers));

  group.add(reflection(anim));
  pole(group, anim, r);
  dancers(group, anim, r);
  eggs(group, anim);
}

// 花と葉で飾った高い柱。引き上げ台が動くと、綱に引かれて立ち上がる
function pole(group, anim, r) {
  const b = bag(), leaves = [], flowers = [], H = 8.2;
  const deck = (p, n, spread) => { for (let i = 0; i < n; i++) { const x = p[0] + (r() - 0.5) * spread, y = p[1] + (r() - 0.5) * spread, z = p[2] + (r() - 0.5) * spread; leaves.push([x, y, z, 0.12 + r() * 0.08, ['#5f9a3c', '#8cc63f', '#3f7a48'][i % 3], r() * 3, r() * 3, r() * 3]); if (i % 5 === 0) flowers.push([x, y + 0.1, z, 0.12, [WHITE, YELLOW, RED, BLUE, PINK][r() * 5 | 0], 1, r() * TAU, 0.6]); } };
  b.cyl(0.16, 0.24, H, '#5f9a3c', 0, H / 2, 0, 10);
  const arm = [[-1.7, H * 0.74, 1.7], [1.7, H * 0.74, -1.7]];
  b.rod(arm[0], arm[1], 0.1, '#5f9a3c');
  for (let i = 0; i <= 26; i++) deck([0, 0.5 + i / 26 * (H - 0.6), 0], 34, 0.8);
  for (let i = 0; i <= 18; i++) deck([-1.7 + 3.4 * i / 18, H * 0.74, 1.7 - 3.4 * i / 18], 24, 0.55);
  for (const [x, , z] of arm) {
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; deck([x * 0.93 + Math.cos(a) * 0.45, H * 0.74 - 0.85 + Math.sin(a) * 0.6, z * 0.93 - Math.cos(a) * 0.45], 9, 0.24); }
    b.rod([x * 0.93, H * 0.74, z * 0.93], [x * 0.93, H * 0.74 - 0.25, z * 0.93], 0.02, INK);
    b.rod([x, H * 0.74, z], [0, H - 0.2, 0], 0.03, YELLOW);
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const a = k / 3 * TAU + i * 0.5, y = H * 0.7 - i * 0.28; b.box(0.09, 0.3, 0.02, [YELLOW, BLUE, RED][k], Math.cos(a) * (0.35 + i * 0.012), y, Math.sin(a) * (0.35 + i * 0.012), -a); }
  b.rod([0, H, 0], [0, H + 0.8, 0], 0.03, OCHRE); b.box(0.75, 0.46, 0.03, BLUE, 0.3, H + 0.55, -0.3, Math.PI / 4); b.box(0.77, 0.1, 0.05, YELLOW, 0.3, H + 0.55, -0.3, Math.PI / 4); b.box(0.1, 0.48, 0.05, YELLOW, 0.2, H + 0.55, -0.2, Math.PI / 4);
  const o = new THREE.Group(); o.add(b.mesh(), many(leafGeo(), leaves), many(flowerGeo(), flowers)); o.position.set(...POLE); group.add(o);
  // 引き上げの綱
  const ropes = new THREE.Group(), tip = V3(0, 0, 0), from = V3(0, 0, 0), mk = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), lambert({ color: '#b98a4c' })); ropes.add(m); return m; }, rs = [mk(), mk()];
  group.add(ropes);
  const tie = (m, a, c) => { const d = c.clone().sub(a); m.scale.y = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); };
  let k = 0, goal = 0;
  anim.push((t, w) => {
    const hoist = w.movers.find((m) => m.skin === 'hoist');
    goal = w.done || w.checkIndex >= 4 ? Math.max(goal, Math.min(1, (hoist.s || 0))) : 0;
    if (w.ball.x > 37.3 && w.checkIndex >= 4 || w.done) goal = 1;
    k += (goal - k) * 0.06; state.pole = k;
    o.rotation.set(-(1 - k) * 0.93, 0, -(1 - k) * 0.93);
    o.scale.set(1 - 0.6 * liftK, 1, 1 - 0.6 * liftK);
    tip.set(0, H * 0.9, 0).applyEuler(o.rotation).add(o.position);
    from.set(36, 9.8, 29.9); tie(rs[0], tip, from); from.set(36, 9.8, 32.1); tie(rs[1], tip, from);
    ropes.visible = k < 0.98;
  });
}

// 踊り手。前は +z。丸い頬と目と口、花の冠、広がるスカート、となりと結ぶ手
function dancer(b, dress, hair) {
  const SKIN = '#ffe0c8';
  b.add(new THREE.CylinderGeometry(0.13, 0.47, 0.62, 14, 1, true), dress, 0, 0.47, 0);
  b.add(new THREE.CylinderGeometry(0.452, 0.482, 0.06, 14, 1, true), WHITE, 0, 0.19, 0);
  b.box(0.26, 0.46, 0.03, WHITE, 0, 0.47, 0.3, 0, -0.5);
  for (const e of [-1, 1]) { b.cyl(0.05, 0.05, 0.24, SKIN, e * 0.14, 0.11, 0, 6); b.ball(0.075, INK, e * 0.14, 0.01, 0.04, 1, 0.6, 1.5); }
  b.cyl(0.11, 0.14, 0.3, WHITE, 0, 0.9, 0, 10); b.cyl(0.135, 0.145, 0.1, dress, 0, 0.8, 0, 10);
  b.ball(0.23, SKIN, 0, 1.27, 0);
  b.ball(0.245, hair, 0, 1.31, -0.055, 1.02, 0.98, 0.95); for (const e of [-1, 1]) b.ball(0.085, hair, e * 0.2, 1.17, -0.04, 0.9, 1.7, 0.9);
  for (const e of [-1, 1]) { b.ball(0.033, INK, e * 0.082, 1.29, 0.212, 1, 1.25, 0.7); b.ball(0.055, '#f08a86', e * 0.13, 1.21, 0.182, 1, 0.8, 0.5); }
  for (let i = -2; i <= 2; i++) b.ball(0.019, '#b8342c', i * 0.027, 1.162 + i * i * 0.008, 0.222 - i * i * 0.003);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.ball(i % 2 ? 0.062 : 0.05, i % 2 ? [YELLOW, WHITE, RED, BLUE, PINK, WHITE][i >> 1] : GREEN, Math.cos(a) * 0.2, 1.47 + Math.sin(a) * 0.012, Math.sin(a) * 0.2 - 0.03); }
  for (const e of [-1, 1]) { const sh = [e * 0.13, 0.99, 0], el = [e * 0.34, 0.83, 0.02], hand = [e * 0.52, 0.78, 0]; b.ball(0.085, WHITE, e * 0.16, 0.97, 0); b.rod(sh, el, 0.05, WHITE); b.rod(el, hand, 0.032, SKIN); b.ball(0.055, SKIN, ...hand); }
}
// 柱を囲む家族と近所の人。玉の通る側は輪がひらき、ゴールのあとは閉じる
function dancers(group, anim, r) {
  const N = 18, list = [];
  for (let i = 0; i < N; i++) {
    const b = bag();
    dancer(b, [RED, BLUE, '#f4e9d0', GREEN, '#8a6ac8', '#e8934c'][i % 6], ['#d9a04c', '#8a5a34', '#e8c878', '#b8603c'][i % 4]);
    const m = b.mesh(); m.material = once('skinmat', () => lambert({ map: paperTex(), vertexColors: true, side: THREE.DoubleSide, emissive: '#806258' })); m.receiveShadow = false; m.userData.size = i % 4 === 2 ? 1.2 : 1.45 + r() * 0.15; group.add(m); list.push(m);
  }
  anim.push((t, w) => {
    const near = w.ball.x > 34, ba = Math.atan2(w.ball.z - POLE[2], w.ball.x - POLE[0]);
    list.forEach((m, i) => {
      const a = i / (w.done ? 13 : N) * TAU + (w.done ? Math.sin(t * 0.8) * 0.12 : t * 0.34), R = 4.35, diff = (p) => Math.abs(Math.atan2(Math.sin(a - p), Math.cos(a - p)));
      const open = near && !w.done && (diff(Math.PI / 4) < 1.05 || diff(ba) < 0.5);
      m.userData.k = (m.userData.k ?? 1) + ((open ? 0.01 : 1) - (m.userData.k ?? 1)) * 0.14;
      m.visible = !w.done || i < 13;
      m.scale.setScalar(m.userData.k * m.userData.size * (w.done ? 1.5 : 1));
      const R2 = w.done ? 4.8 : R;
      m.position.set(POLE[0] + Math.cos(a) * R2, 5.95 + Math.abs(Math.sin(t * 5 + i * 1.6)) * 0.14, POLE[2] + Math.sin(a) * R2);
      // 手前の人は外を、奥の人は内を向き、どちらも顔が見える
      const out = Math.cos(a - Math.PI / 4) > 0.15;
      m.rotation.set(0, -a + (out ? Math.PI / 2 : -Math.PI / 2), Math.sin(t * 5 + i) * 0.07);
    });
  });
}

// かくれたもの。台所の猫、湖のかえる、花の野の木の馬、柱のそばのはりねずみ
function eggs(group, anim) {
  const make = (draw) => { const b = bag(); draw(b); const o = new THREE.Group(); o.add(b.mesh()); group.add(o); return o; };
  const cat = make((b) => { b.ball(0.26, '#e8a04c', 0, 0.16, 0, 1.3, 0.65, 1); b.rod([-0.3, 0.1, 0], [-0.2, 0.08, 0.32], 0.05, '#e8a04c'); });
  cat.position.set(3.9, 12, 4.75);
  const head = make((b) => { b.ball(0.15, '#f0ae58', 0, 0, 0); for (const e of [-1, 1]) { b.cyl(0, 0.06, 0.12, '#e8a04c', 0, 0.15, e * 0.08, 4); b.ball(0.022, INK, 0.14, 0.03, e * 0.06); } });
  head.position.set(4.25, 12.14, 4.75);
  const frog = make((b) => { b.cyl(0.55, 0.55, 0.03, '#5aa050', 0, 0, 0, 14); b.ball(0.18, '#7cc040', 0, 0.14, 0, 1, 0.7, 1.2); for (const e of [-1, 1]) { b.ball(0.06, '#7cc040', 0.08, 0.27, e * 0.09); b.ball(0.03, INK, 0.13, 0.28, e * 0.09); } });
  const horse = make((b) => { b.box(0.62, 0.34, 0.22, RED, 0, 0.5, 0); b.box(0.2, 0.42, 0.2, RED, 0.3, 0.78, 0, 0, 0, -0.35); b.box(0.3, 0.16, 0.18, RED, 0.46, 0.98, 0); for (const x of [-0.24, 0.22]) for (const z of [-0.07, 0.07]) b.box(0.11, 0.36, 0.09, RED, x, 0.18, z); b.box(0.2, 0.06, 0.24, WHITE, -0.05, 0.68, 0); b.box(0.22, 0.14, 0.235, BLUE, -0.05, 0.56, 0); b.box(0.06, 0.3, 0.06, GREEN, 0.2, 0.93, 0, 0, 0, -0.35); });
  horse.position.set(30.4, 2, 31.2); horse.scale.setScalar(0.9);
  const hog = make((b) => { b.ball(0.24, '#9a7458', 0, 0.16, 0, 1.2, 0.85, 1); for (let i = 0; i < 40; i++) { const a = i * 2.4, q = (i % 8) / 8 * 1.3; b.cyl(0, 0.03, 0.14, '#6a5048', Math.cos(a) * Math.sin(q) * 0.3, 0.18 + Math.cos(q) * 0.2, Math.sin(a) * Math.sin(q) * 0.25, 4, Math.sin(a) * q, 0, -Math.cos(a) * q); } b.ball(0.11, '#e8c8a0', 0.27, 0.12, 0); b.ball(0.035, INK, 0.38, 0.12, 0); });
  hog.position.set(48.3, 6, 33.6);
  let jump = 0;
  anim.push((t, w) => {
    const p = w.ball, near = (x, z, d) => Math.hypot(p.x - x, p.z - z) < d;
    head.position.y = 12.14 + (near(4, 4.8, 2.6) ? 0.24 : 0); head.rotation.y = Math.atan2(-(p.z - 4.75), p.x - 4.25);
    jump += ((near(29.3, 24, 3) ? 1 : 0) - jump) * 0.05;
    frog.position.set(29.6 + jump * 1.4, 1.15 + Math.sin(jump * Math.PI) * 1.4, 23.6 + jump * 0.6);
    horse.rotation.y = near(30.4, 31.2, 4) ? Math.sin(t * 4) * 0.5 - 0.6 : -0.6; horse.position.y = 2 + (near(30.4, 31.2, 4) ? Math.abs(Math.sin(t * 6)) * 0.2 : 0);
    hog.position.z = 33.6 + Math.sin(t * 0.6) * 0.5; hog.rotation.y = Math.cos(t * 0.6) > 0 ? -Math.PI / 2 : Math.PI / 2;
  });
}

function mover(m, kit) {
  const { anim } = kit, o = new THREE.Group(), b = bag(), pos = () => o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z);
  if (m.skin === 'wash') {
    const cloth = new THREE.PlaneGeometry(1.9, 1.7, 10, 8), p = cloth.attributes.position, base = Float32Array.from(p.array);
    const mt = once('clothmat', () => lambert({ map: tile('cloth', 256, '#ffffff', (g, s, rn) => { for (let i = 0; i < 6; i++) wash(g, rn() * s, rn() * s, 30 + rn() * 40, '#b8b8e0', 0.2, rn); g.fillStyle = '#d8584a'; g.fillRect(0, s * 0.8, s, s * 0.05); g.fillStyle = '#4f80c0'; g.fillRect(0, s * 0.88, s, s * 0.03); for (const x of [s * 0.2, s * 0.55, s * 0.8]) ink(g, [[x, 0], [x + 8, s * 0.5], [x - 4, s]], 1.6, rn, '#9a98b8'); }), side: THREE.DoubleSide, emissive: '#fff', emissiveIntensity: 0.18 }));
    const s = new THREE.Mesh(cloth, mt); s.position.y = 0.95; s.material = [mt, mt.clone(), mt.clone()][Math.round(m.z) % 3]; if (Math.round(m.z) % 3) s.material.color.set(Math.round(m.z) % 3 === 1 ? '#ffc4b4' : '#c4dcff'); s.rotation.y = Math.PI / 4; s.castShadow = true; o.add(s);
    // 綱と柱、綱に下げた小さな服
    for (const e of [-1, 1]) { b.box(0.09, 2.15, 0.09, WHITE, e * 0.82, 1.07, -e * 0.82); b.ball(0.09, RED, e * 0.82, 2.18, -e * 0.82); }
    for (let i = -8; i <= 8; i++) b.ball(0.035, OCHRE, i * 0.1, 1.82 + i * i * 0.0036, -i * 0.1);
    for (const e of [-0.45, 0.45]) b.box(0.07, 0.16, 0.07, OCHRE, e, 1.82, -e);
    o.add(b.mesh());
    anim.push((t, w) => {
      pos(); const a = w.t - m.hit, kick = m.hit && a < 1 ? Math.sin(a * 14) * Math.exp(-a * 4) * 0.55 : 0;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], low = (0.85 - y) / 1.7; p.setZ(i, (Math.sin(t * 2.2 + x * 3 + m.x) * 0.2 + 0.22 - kick) * low + Math.sin(x * 9) * 0.03); p.setY(i, y + Math.sin(t * 2.2 + x * 4) * 0.04 * low); }
      p.needsUpdate = true; cloth.computeVertexNormals();
    });
    return o;
  }
  if (m.skin === 'swing') {
    for (let i = 0; i < 6; i++) b.box(m.hw * 2, 0.14, m.hd * 2 / 6 - 0.05, i % 2 ? '#d9584a' : '#e8704c', 0, -0.07, -m.hd + (i + 0.5) * m.hd / 3);
    // 左右の手すりに花を巻く
    for (const e of [-1, 1]) { b.box(0.08, 0.08, m.hd * 2, '#f4efe0', e * 0.94, 0.46, 0); for (const f of [-1, 0, 1]) b.box(0.08, 0.5, 0.08, '#f4efe0', e * 0.94, 0.22, f * 0.9); for (let i = 0; i < 9; i++) b.ball(0.085, [GREEN, WHITE, GREEN, YELLOW, BLUE][i % 5], e * 0.94, 0.52, -0.85 + i * 0.21); }
    o.add(b.mesh());
    const ropes = new THREE.Group(), mt = lambert({ color: '#b98a4c' }), rs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([ex, ez]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 5), mt); ropes.add(c); return [c, ex, ez]; });
    kit.base.add(ropes);
    anim.push(() => { pos(); for (const [c, ex, ez] of rs) { const a = V3(m.px + ex * (m.hw - 0.08), m.py, m.pz + ez * (m.hd - 0.08)), d = V3(13 + ex * 1.2, 14.7, 14.2 + ez * 0.5).sub(a); c.scale.y = d.length(); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); } });
    return o;
  }
  if (m.skin === 'rowboat') {
    for (let i = -3; i <= 3; i++) b.box(0.27, 0.1, 1.9, i % 2 ? '#c9854c' : '#d99a5c', i * 0.27, -0.06, 0);
    for (const e of [-1, 1]) {
      // 船の胴は横。舳先は進む向き(+z)
      b.box(0.14, 0.55, 2.2, BLUE, e * 1.04, 0.06, 0, 0, 0, -e * 0.18); b.box(0.18, 0.1, 2.3, WHITE, e * 1.1, 0.36, 0);
      for (const f of [-1, 1]) b.box(1.3, 0.5, 0.14, BLUE, e * 0.5, 0.03, f * (1.33 - 0.02), e * f * 0.42);
      b.rod([e * 1.05, 0.34, -0.1], [e * 2.3, -0.35, -0.6], 0.04, OCHRE); b.box(0.5, 0.05, 0.22, OCHRE, e * 2.4, -0.4, -0.64, e * 0.4);
    }
    o.add(b.mesh()); anim.push((t) => { pos(); o.rotation.z = Math.sin(t * 1.7) * 0.025; }); return o;
  }
  if (m.skin === 'hoist') {
    b.cyl(1.05, 0.85, 0.24, '#b98a4c', 0, -0.12, 0, 20);
    const fl = [];
    const r = rng(9);
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, q = 1.06 + (r() - 0.5) * 0.18; if (Math.abs(Math.sin(a)) < 0.6) continue; fl.push([Math.cos(a) * q, 0.05 + r() * 0.3, Math.sin(a) * q, 0.11 + r() * 0.07, [WHITE, YELLOW, RED, BLUE, PINK, GREEN][i % 6], (r() - 0.5), r() * TAU, 0]); }
    for (const ez of [-1, 1]) for (const ex of [-1, 1]) b.rod([ex * 0.7, 0, ez * 0.72], [0, 3.2, ez * 1.05], 0.025, '#b98a4c');
    o.add(b.mesh(), many(flowerGeo(), fl));
    const f = bag(); for (const ez of [-1.25, 1.25]) f.rod([36, 1, 31 + ez], [36, 10, 31 + ez], 0.11, '#f1ede4'); f.rod([36, 10, 29.75], [36, 10, 32.25], 0.11, RED); kit.base.add(f.mesh());
    anim.push(() => pos()); return o;
  }
  if (m.skin === 'ring') {
    const t = once('ringtex', () => canvasTex(1024, (g, s) => {
      const rn = rng(31), c = s / 2;
      g.fillStyle = '#fbeec4'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 180; i++) wash(g, rn() * s, rn() * s, 24 + rn() * 50, ['#e8c65a', '#a9c46a', '#e6a77c', '#c3d65c'][rn() * 4 | 0], 0.25, rn);
      for (const [R, col] of [[c * 0.93, GREEN], [c * 0.55, GREEN]]) for (let i = 0; i < R / 3; i++) { const a = i / (R / 3) * TAU; wash(g, c + Math.cos(a) * R, c + Math.sin(a) * R, 16 + rn() * 10, col, 0.6, rn); wash(g, c + Math.cos(a + 0.03) * R, c + Math.sin(a + 0.03) * R, 7 + rn() * 7, [RED, BLUE, WHITE, YELLOW, PINK][i % 5], 0.95, rn); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ink(g, [[c + Math.cos(a) * c * 0.18, c + Math.sin(a) * c * 0.18], [c + Math.cos(a) * c * 0.86, c + Math.sin(a) * c * 0.86]], 5, rn, i % 2 ? RED : BLUE); }
      for (const R of [c * 0.995, c * 0.86]) ink(g, Array.from({ length: 73 }, (_, i) => [c + Math.cos(i / 72 * TAU) * R, c + Math.sin(i / 72 * TAU) * R]), 5, rn);
    }));
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 56), lambert({ map: t })); top.rotation.x = -Math.PI / 2; top.position.y = 0.004; top.receiveShadow = true; o.add(top);
    b.cyl(m.r, m.r, 0.4, '#c9854c', 0, -0.202, 0, 48); o.add(b.mesh()); o.position.set(m.x, m.y, m.z);
    anim.push(() => { o.rotation.y = m.yaw; }); return o;
  }
  // 柱の根元は pole() が描く
  if (m.skin === 'pole') { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.ball(0.15, ['#a9a4b8', '#c0b8b0'][i % 2], Math.cos(a) * 0.34, 0.08, Math.sin(a) * 0.34); } o.add(b.mesh()); o.position.set(m.x, m.y, m.z); return o; }
  return null;
}

// 板の柵。台所は赤、桟橋は白木
function rails(list) {
  const b = bag();
  for (const q of list) {
    const u = V3(...q.u), c = V3(...q.c), [len, h] = q.e, y = c.y, tall = h * 2, base = y - h;
    if (Math.abs(base - 12) < 0.2 && c.x > 2.5 && c.x < 5.5 && c.z > 0.9 && c.z < 4.1) continue;
    const red = base > 11, color = red ? RED : WHITE, a = c.clone().addScaledVector(u, -len), z = c.clone().addScaledVector(u, len);
    b.rod([a.x, base + tall * 0.85, a.z], [z.x, base + tall * 0.85, z.z], 0.05, color);
    const n = Math.max(1, Math.round(len * 2 / 0.7));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(z, i / n); b.box(0.09, tall, 0.09, color, p.x, base + tall / 2, p.z); b.ball(0.065, red ? WHITE : BLUE, p.x, base + tall + 0.03, p.z); }
  }
  return b.mesh();
}

// 目じるしは、青と黄のリボンを結んだ小枝
function check(c, i, kit) {
  const o = new THREE.Group(), b = bag(), flags = [];
  for (const [x, z] of [[c.x + 0.15, c.z + c.d - 0.15], [c.x + c.w - 0.15, c.z + 0.15]]) {
    b.rod([x, c.h, z], [x, c.h + 1.1, z], 0.035, OCHRE);
    for (let k = 0; k < 10; k++) b.ball(0.06, k % 3 ? GREEN : WHITE, x + Math.cos(k * 2.4) * 0.09, c.h + 1.1 + Math.sin(k) * 0.07, z + Math.sin(k * 2.4) * 0.09);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), lambert({ color: WHITE, side: THREE.DoubleSide })); f.position.set(x, c.h + 0.92, z); o.add(f); flags.push(f);
  }
  o.add(b.mesh());
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; flags.forEach((f, k) => { f.material.color.set(on ? (k ? YELLOW : BLUE) : WHITE); f.rotation.y = Math.PI / 4 + Math.sin(t * (on ? 6 : 2) + k) * 0.5; }); });
  return o;
}
// ゴールは、床に置いた花の冠
function goal(G, kit) {
  const o = new THREE.Group(), r = rng(3), leaves = [], flowers = [], cx = G.x + G.w / 2, cz = G.z + G.d / 2, R = Math.min(G.w, G.d) * 0.46;
  for (let i = 0; i < 220; i++) { const a = i / 220 * TAU, q = R + (r() - 0.5) * 0.26; leaves.push([cx + Math.cos(a) * q, G.h + 0.03 + r() * 0.1, cz + Math.sin(a) * q, 0.14, ['#5f9a3c', '#8cc63f'][i % 2], -1.4, r() * TAU, r() * 3]); if (i % 4 === 0) flowers.push([cx + Math.cos(a) * q, G.h + 0.18, cz + Math.sin(a) * q, 0.16, [WHITE, YELLOW, RED, BLUE, PINK][(i / 4) % 5], r() - 0.5, r() * TAU, 0]); }
  o.add(many(leafGeo(), leaves), many(flowerGeo(), flowers));
  return o;
}

function sky(g, W, H, r) {
  const rn = rng(17);
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) wash(g, rn() * W, rn() * H * 0.6, H * (0.04 + rn() * 0.09), ['#8fbfe6', '#a8d0ec', '#c4c0e8'][rn() * 3 | 0], 0.16 + rn() * 0.08, rn);
  for (let i = 0; i < 16; i++) wash(g, rn() * W, rn() * H * 0.5, H * (0.03 + rn() * 0.05), '#ffffff', 0.7, rn);
  // 対岸の森と湖
  for (let i = 0; i < 120; i++) wash(g, rn() * W, H * (0.66 + rn() * 0.06), H * (0.02 + rn() * 0.035), ['#8fb0b8', '#9cbc90', '#a8a8cc'][rn() * 3 | 0], 0.3, rn);
  for (let i = 0; i < 70; i++) wash(g, rn() * W, H * (0.77 + rn() * 0.08), H * (0.02 + rn() * 0.04), '#9ccbe6', 0.3, rn);
  for (let i = 0; i < 150; i++) wash(g, rn() * W, H * (0.88 + rn() * 0.14), H * (0.03 + rn() * 0.05), ['#b9d06a', '#9cc070', '#e0d078'][rn() * 3 | 0], 0.35, rn);
  for (let i = 0; i < 24; i++) { const x = rn() * W, y = H * (0.68 + rn() * 0.04), h = H * (0.05 + rn() * 0.1); ink(g, [[x, y], [x + (rn() - 0.5) * 6, y - h]], W * 0.0022, rn, '#8a8290'); for (let k = 0; k < 6; k++) wash(g, x + (rn() - 0.5) * H * 0.05, y - h * (0.5 + rn() * 0.6), H * 0.013, '#a0c470', 0.4, rn); }
}

// 朝 0、昼 1、夕方 2、白い夜 3
const uniforms = { tod: { value: 0 } };
let winK = 0, liftK = 0, startK = 1, doneK = 0, lowK = 0;
function mood(t, w, { sun, camera, dt }) {
  const b = w.ball, step = dt || 1 / 60;
  const goal = w.done || w.checkIndex >= 5 ? 3 : w.checkIndex >= 3 ? 2 : w.checkIndex >= 1 ? 1 : 0;
  uniforms.tod.value += (goal - uniforms.tod.value) * Math.min(1, step * 0.6);
  const d = uniforms.tod.value;
  sun.color.set('#fff0cc').lerp(C('#ffffff'), Math.min(1, d)).lerp(C('#ffe0b4'), Math.max(0, Math.min(1, d - 1))).lerp(C('#ffe4dc'), Math.max(0, d - 2));
  if (!camera) return;
  const ease = (from, to, rate) => from + ((to ? 1 : 0) - from) * Math.min(1, step * rate);
  // 輪おどりの庭では、草の高さから柱を見上げる
  lowK = ease(lowK, w.done || (b.x > 37.5 && b.y > 5), 1.4);
  // ゴールのあとは踊る人のそばまで寄る
  doneK = ease(doneK, w.done, 1.6);
  // 始まりは台所の中が見えるところまで寄る
  startK = ease(startK, b.x < 4.5 && b.y > 11 && b.y < 13, 1.2);
  // 赤い窓をとび出すあいだは、庭の側へ下りて迎える
  winK = ease(winK, b.x > 5.6 && b.x < 12.5 && b.y > 9.2 && b.z < 7, 2);
  // 花の台は丘の陰を上るので、そのあいだは真上寄りから見る
  liftK = ease(liftK, b.x > 34.6 && b.x < 37.2 && b.y < 6.2 && b.z < 32.5 && b.z > 29.5 && w.checkIndex >= 4, 2);
  // ゲームが置き直した距離を覚え、そこから寄り引きする（毎回かけ合わせない）
  const u = camera.userData, now = camera.position.length(), tall = camera.aspect < 1;
  if (u.set === undefined || Math.abs(now - u.set) > 1e-6) u.base = now;
  let L = u.base + ((tall ? u.base : Math.max(u.base, 18.5)) - u.base) * lowK;
  L *= 1 - (tall ? 0.3 : 0.45) * startK;
  L += ((tall ? 17 : 9.4) - L) * doneK;
  camera.position.set(1, 0.98 - (tall ? 0.76 : 0.68) * lowK - 0.5 * winK + 2.2 * liftK - 0.06 * doneK, 1 - 0.55 * winK).setLength(L);
  u.set = camera.position.length();
  const k = lowK * (tall ? 0.45 : 1) * (1 - doneK);
  camera.lookAt(-1.5 * k - 1.7 * doneK + 1.4 * startK, 2.5 * k + 0.9 * winK + (tall ? 3.2 : 1.9) * doneK + 0.4 * startK, -1.5 * k - 1.7 * doneK - 0.2 * startK);
}

const post = {
  uniforms,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform float tod; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      vec2 p = v / px;
      vec2 j = vec2(n(p / 11.0) - 0.5, n(p / 11.0 + 17.3) - 0.5);
      vec2 u = v + j * px * 3.0;
      vec3 c = texture2D(tDiffuse, u).rgb;
      float w = 0.7 + n(p / 37.0) * 1.3;
      vec3 a = texture2D(tDiffuse, u + vec2(px.x * w, 0.0)).rgb, b = texture2D(tDiffuse, u - vec2(px.x * w, 0.0)).rgb;
      vec3 d = texture2D(tDiffuse, u + vec2(0.0, px.y * w)).rgb, e = texture2D(tDiffuse, u - vec2(0.0, px.y * w)).rgb;
      float edge = length(a - b) + length(d - e);
      // にじみ。となりの色を少し吸う
      c = mix(c, (a + b + d + e) * 0.25, 0.35);
      float l = dot(c, vec3(0.3, 0.55, 0.15));
      // 影は青紫
      c = mix(c, c * vec3(0.82, 0.8, 1.06) + vec3(0.13, 0.13, 0.24), smoothstep(0.66, 0.18, l) * 0.75);
      l = dot(c, vec3(0.3, 0.55, 0.15));
      c = mix(vec3(l), c, 1.22);
      // 紙の白を残す
      c = mix(c, vec3(0.99, 0.975, 0.94), smoothstep(0.55, 0.96, l) * 0.5);
      c = 1.0 - (1.0 - c) * 0.9;
      c *= 1.0 + (n(p / 23.0) - 0.5) * 0.09 + (n(p / 2.3) - 0.5) * 0.06;
      // 墨の線
      float ik = smoothstep(0.2, 0.55, edge) * smoothstep(0.18, 0.62, n(p / 29.0) + 0.12);
      c = mix(c, vec3(0.25, 0.18, 0.22), ik * 0.78);
      vec3 tint = vec3(1.03, 1.0, 0.93);
      tint = mix(tint, vec3(1.0, 1.0, 1.01), clamp(tod, 0.0, 1.0));
      tint = mix(tint, vec3(1.04, 0.975, 0.93), clamp(tod - 1.0, 0.0, 1.0));
      float night = clamp(tod - 2.0, 0.0, 1.0);
      tint = mix(tint, vec3(1.0, 0.95, 0.96), night);
      c *= tint;
      // 白い夜の空。明るく色の薄いところだけを、下はうす金、上は桃色に染める
      vec3 raw = texture2D(tDiffuse, u).rgb;
      float sky = smoothstep(0.6, 0.8, dot(raw, vec3(0.3, 0.55, 0.15))) * smoothstep(0.3, 0.12, max(raw.r, max(raw.g, raw.b)) - min(raw.r, min(raw.g, raw.b))) * smoothstep(0.35, 0.55, v.y);
      vec3 glow = mix(vec3(1.0, 0.89, 0.63), vec3(0.98, 0.72, 0.77), smoothstep(0.55, 0.9, v.y + (n(p / 90.0) - 0.5) * 0.18));
      c = mix(c, glow * (0.9 + 0.12 * dot(c, vec3(0.3, 0.55, 0.15))), sky * night * 0.85);
      // 絵のまわりは塗り残し
      float m = min(min(v.x, 1.0 - v.x) * px.y / px.x, min(v.y, 1.0 - v.y)) + (n(p / 46.0) - 0.5) * 0.045;
      c = mix(vec3(0.975, 0.96, 0.925), c, smoothstep(0.004, 0.03, m));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export default {
  ground: GROUND, dust: [0.1, 0.1, '#ffffff'],
  floor: { main: ['#ffffff', '#ffffff'], parlor: ['#ffffff', '#ffffff'], table: ['#ffffff', '#ffffff'], court: ['#ffffff', '#ffffff'] },
  trim: null,
  rail: { color: WHITE, roughness: 0.8 },
  skirt: (w) => (w.cell.mat === 'chute' ? Infinity : 0.35),
  thick: 0.35,
  mat(name) { return once('m-' + name, () => { const t = texFor(name); return lambert({ map: t, vertexColors: true, side: THREE.DoubleSide }); }); },
  side(name) { return once('s-' + name, () => lambert({ map: sideTex(name === 'main' || name === 'court' || name === 'stones' || name === 'garden' || name === 'pumpyard' || name === 'meadow' ? 'hill' : name), side: THREE.DoubleSide })); },
  paint: () => '#ffffff',
  mover, rails, check, goal, build, mood, sky, post,
};
