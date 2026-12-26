// 模様がひらく宮殿の見た目。星の幾何学は canvas で周期どおりに描くので継ぎ目が出ない
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = 2, POOL = 10.36;
const RED = '#b85434', CLAY = '#c97a4a', CREAM = '#f6ecd4', BLUE = '#1f5fa8', TURQ = '#1f9a97', GREEN = '#3f7d4a', OCHRE = '#e0a23a', NIGHT = '#1a2148';
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const clock = { value: 0 };
const state = { p: 0, top: 0, up: 0, bow: 0, base: null, dome: null, far: [], sky: null, ball: new THREE.Vector3(), w: null };

const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color(c);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const block = (w, h, d, c, p, r) => put(paint(new THREE.BoxGeometry(w, h, d), c), p, r);
const pole = (a, b, h, c, p, k = 12, r) => put(paint(new THREE.CylinderGeometry(a, b, h, k), c), p, r);
const ball = (rad, c, p, s, a = 10, b = 7) => put(paint(new THREE.SphereGeometry(rad, a, b), c), p, [0, 0, 0], s);
const solid = (list, m, cast = true) => { const o = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m); o.castShadow = cast; o.receiveShadow = true; return o; };
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = o.receiveShadow = true; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

// ───── 模様
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw) => once('p' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 97 + size))));
const poly = (g, pts, fill, line, w) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
// n 角の星。外の半径 R、内の半径 r
const star = (cx, cy, n, R, r, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
// 正方形 2 枚を 45 度ずらした 8 角の星の、内の半径
const IN8 = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
const wrap = (x, y, s, f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) f(x + dx, y + dy); };
const speckle = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, q = a + r() * b; g.fillStyle = cols[Math.floor(r() * cols.length)]; wrap(x, y, s, (X, Y) => { g.beginPath(); g.ellipse(X, Y, q, q * 0.72, r() * 0.01, 0, TAU); g.fill(); }); } };

// 星と十字のタイル。1 枚に 2×2 の星で、先端どうしがぴったり触れる
const zellige = (name, cross, stars, grout, heart) => pic(name, 1024, (g, s) => {
  g.fillStyle = cross; g.fillRect(0, 0, s, s);
  const P = s / 2, R = P / 2;
  for (let j = 0; j <= 2; j++) for (let i = 0; i <= 2; i++) {
    const x = i * P, y = j * P, c = stars[((i % 2) + (j % 2) * 2) % stars.length];
    poly(g, star(x, y, 8, R, R * IN8), c, grout, 10);
    poly(g, star(x, y, 8, R * 0.66, R * 0.66 * IN8, Math.PI / 8), grout);
    poly(g, star(x, y, 8, R * 0.56, R * 0.56 * IN8, Math.PI / 8), heart);
    poly(g, star(x, y, 8, R * 0.34, R * 0.15), c);
    g.fillStyle = grout; g.beginPath(); g.arc(x, y, R * 0.09, 0, TAU); g.fill();
    const mx = x + R, my = y + R;
    poly(g, star(mx, my, 4, R * 0.36, R * 0.13), stars[(i + j + 1) % stars.length], grout, 5);
    poly(g, star(mx, my, 4, R * 0.18, R * 0.07, Math.PI / 4), heart);
  }
});
// 川の小石を並べて 8 角の星を描いた床
const pebbles = (name, ground, fig) => pic(name, 1024, (g, s, r) => {
  g.fillStyle = '#8d7a62'; g.fillRect(0, 0, s, s);
  const step = 21.3333, P = s / 2;
  const inStar = (x, y) => { const u = ((x % P) + P) % P - P / 2, v = ((y % P) + P) % P - P / 2, q = Math.max(Math.abs(u), Math.abs(v)), t = (Math.abs(u) + Math.abs(v)) / Math.SQRT2, a = Math.min(q, t) , k = Math.max(q, 0), R = P * 0.36; const d = Math.min(q, t); void a; void k; return d < R * 0.707 ? (Math.hypot(u, v) < P * 0.11 ? 2 : 1) : 0; };
  for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) {
    const x = i * step + (j % 2) * step / 2 + (r() - 0.5) * 4, y = j * step + (r() - 0.5) * 4, k = inStar(x, y), cols = k === 0 ? ground : k === 1 ? fig : ['#e7b24e', '#d99a35'];
    const c = cols[Math.floor(r() * cols.length)], a = r() * 3.2;
    wrap(x, y, s, (X, Y) => { if (X < -20 || Y < -20 || X > s + 20 || Y > s + 20) return; g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, 11.5, 8.5, a, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(X - 3, Y - 3, 4.5, 2.6, a, 0, TAU); g.fill(); });
  }
});
// 白い坂。土に小石を埋め、まん中に黒白の小石の菱を連ねる
const slopePic = () => pic('slope', 1024, (g, s, r) => {
  g.fillStyle = '#e4cfa6'; g.fillRect(0, 0, s, s);
  speckle(g, s, r, 1500, ['#f4e7c8', '#d2b586', '#efdcb4', '#bf9c70', '#fbf3e0'], 6, 8);
  for (let i = 0; i < 4; i++) for (const y of [0, s]) {
    const x = i * 256 + 128;
    for (const [R, c] of [[108, '#5d5348'], [84, '#f5efe0'], [56, '#a8492f'], [28, '#f5efe0']]) poly(g, [[x - R * 1.16, y], [x, y - R], [x + R * 1.16, y], [x, y + R]], c);
    for (let k = 0; k < 90; k++) { const a = r() * TAU, q = Math.sqrt(r()); g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.3)' : 'rgba(60,40,25,.25)'; g.beginPath(); g.arc(x + Math.cos(a) * q * 90, y + Math.sin(a) * q * 70, 5, 0, TAU); g.fill(); }
  }
});
// 大理石。池の道の縁に青と緑の小さな三角の帯を象嵌する
const marblePic = () => pic('marble', 1024, (g, s, r) => {
  g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, a = r() * TAU; g.strokeStyle = `rgba(${120 + r() * 40},${125 + r() * 40},${140 + r() * 40},${0.12 + r() * 0.22})`; g.lineWidth = 1 + r() * 4; const pts = [[x, y]]; let ang = a, px = x, py = y; for (let k = 0; k < 7; k++) { ang += (r() - 0.5); px += Math.cos(ang) * 46; py += Math.sin(ang) * 46; pts.push([px, py]); } wrap(0, 0, s, (dx, dy) => { g.beginPath(); pts.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy)); g.stroke(); }); }
  for (const y of [208, s - 208]) {
    g.fillStyle = BLUE; g.fillRect(0, y - 24, s, 48); g.fillStyle = OCHRE; g.fillRect(0, y - 30, s, 6); g.fillRect(0, y + 24, s, 6);
    for (let i = 0; i < 16; i++) { const x = i * 64; poly(g, [[x, y + 22], [x + 32, y - 22], [x + 64, y + 22]], i % 2 ? TURQ : CREAM); }
  }
  for (let i = 0; i < 4; i++) for (const y of [0, s]) { poly(g, star(i * 256 + 128, y, 8, 62, 62 * IN8), 'rgba(31,95,168,.85)', OCHRE, 6); poly(g, star(i * 256 + 128, y, 8, 28, 12), CREAM); }
});
// 月の間の床。透かし窓の影
const moonPic = (glow) => pic('moon' + glow, 1024, (g, s) => {
  g.fillStyle = glow ? '#000' : '#333d72'; g.fillRect(0, 0, s, s);
  const P = s / 2;
  for (let j = 0; j <= 2; j++) for (let i = 0; i <= 2; i++) {
    const x = i * P, y = j * P;
    poly(g, star(x, y, 12, P * 0.48, P * 0.34), glow ? '#9fbcff' : '#d6defa');
    poly(g, star(x, y, 12, P * 0.3, P * 0.19, Math.PI / 12), glow ? '#000' : '#6d769c');
    poly(g, star(x, y, 8, P * 0.17, P * 0.08), glow ? '#e8f0ff' : '#eef2ff');
    poly(g, star(x + P / 2, y + P / 2, 8, P * 0.21, P * 0.21 * IN8), glow ? '#6f8ee0' : '#aab6de');
    poly(g, star(x + P / 2, y + P / 2, 8, P * 0.11, P * 0.05), glow ? '#000' : '#6d769c');
  }
});
// 水のきらめき。横に流す
const ripplePic = () => pic('ripple', 512, (g, s, r) => {
  g.fillStyle = '#2b93a6'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 130; i++) { const x = r() * s, y = r() * s, l = 20 + r() * 70; g.strokeStyle = r() < 0.6 ? 'rgba(200,250,250,.5)' : 'rgba(10,60,90,.45)'; g.lineWidth = 2 + r() * 5; wrap(x, y, s, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + l / 2, Y - 9, X + l, Y); g.stroke(); }); }
});
// 透かし彫りの漆喰。穴は抜く
const jaliPic = () => once('jali', () => { const t = canvasTex(512, (g, s) => {
  g.fillStyle = CREAM; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-out';
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { const x = i * 128, y = j * 128; poly(g, star(x, y, 8, 46, 46 * IN8), '#000'); poly(g, star(x + 64, y + 64, 4, 44, 17), '#000'); }
  g.globalCompositeOperation = 'source-over';
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { poly(g, star(i * 128, j * 128, 8, 22, 10), CREAM); poly(g, star(i * 128, j * 128, 8, 49, 49 * IN8), null, '#e8d4a8', 6); }
}); return t; });
const brickPic = () => pic('brick', 512, (g, s, r) => {
  g.fillStyle = '#d7b08c'; g.fillRect(0, 0, s, s);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const x = i * 64 + (j % 2) * 32, y = j * 32; g.fillStyle = ['#b75a37', '#c56a40', '#a84e30', '#cc7a4a'][Math.floor(r() * 4)]; g.fillRect(x + 2, y + 2, 60, 28); }
  speckle(g, s, r, 500, ['rgba(255,230,200,.25)', 'rgba(70,20,10,.2)'], 2, 5);
});

// ───── 材料
const vc = (o = {}) => phys({ vertexColors: true, roughness: 0.55, ...o });
const M = {
  paint: () => once('paint', () => vc()),
  glaze: () => once('glaze', () => vc({ roughness: 0.18, clearcoat: 1 })),
  gold: () => once('gold', () => phys({ color: '#f2c460', metalness: 1, roughness: 0.22 })),
  brick: () => once('brick', () => phys({ map: brickPic(), roughness: 0.85, side: THREE.DoubleSide })),
  jali: () => once('jali', () => phys({ map: jaliPic(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, emissive: lin('#f6e2b0'), emissiveIntensity: 0.05 })),
  bed: () => once('bed', () => phys({ map: pebbles('court', ['#efe6d0', '#d8ccb0', '#c8b894'], ['#4b4a52', '#63606a', '#3c3b44']), roughness: 0.45, clearcoat: 0.3, vertexColors: true })),
  table: () => once('table', () => phys({ map: zellige('hall', CREAM, [BLUE, TURQ, GREEN, OCHRE], '#fffaf0', '#8a2f22'), roughness: 0.22, clearcoat: 0.8, vertexColors: true })),
  leaf: () => once('leaf', () => phys({ map: moonPic(0), emissiveMap: moonPic(1), emissive: lin('#ffffff'), emissiveIntensity: 0.3, roughness: 0.25, clearcoat: 0.6, vertexColors: true })),
  slope: () => once('slope', () => phys({ map: slopePic(), roughness: 0.75 })),
  marble: () => once('marbleM', () => phys({ map: marblePic(), roughness: 0.2, clearcoat: 0.6 })),
  water: () => once('water', () => phys({ map: ripplePic(), color: '#dff6ff', roughness: 0.12, clearcoat: 1, emissive: lin('#0b4a58'), emissiveIntensity: 0.35 })),
};

// ───── 起き上がるタイル。折り目を軸に 1 枚ずつ立ち上がる
function folding(s, kit) {
  const g = new THREE.Group(), n = s.col.length, tiles = [], stairs = s.skin === 'stairs';
  const tex = stairs ? zellige('stair', '#fbf3dc', [OCHRE, RED, BLUE, TURQ], '#fffdf4', NIGHT) : zellige('fold', '#fbf3dc', [BLUE, TURQ, OCHRE, RED], '#fffdf4', '#153a6e');
  const top = phys({ map: tex, roughness: 0.25, clearcoat: 0.8, emissive: lin('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.05 });
  const edge = M.gold();
  const at = (u) => s.line(u);
  for (let i = 0; i < n - 1; i++) {
    const a = at(i / (n - 1)), b = at((i + 1) / (n - 1)), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), w = (a[3] + b[3]) || 2.6;
    const q = new THREE.BoxGeometry(w, 0.14, len * 1.02), uv = q.attributes.uv, pos = q.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / 4, (pos.getZ(k) + len * (i + 0.5)) / 4);
    q.clearGroups();
    const m = new THREE.Mesh(q, top.clone()); m.castShadow = m.receiveShadow = true;
    m.position.set(0, -0.07, len / 2);
    const rims = new THREE.Mesh(mergeGeometries([-1, 1].map((side) => new THREE.BoxGeometry(0.1, 0.1, len).translate(side * (w / 2 - 0.05), 0.02, len / 2))), edge);
    const hinge = new THREE.Group(); hinge.add(m, rims); hinge.position.set(a[0], a[1], a[2]);
    const yaw = Math.atan2(d.x, d.z), pitch = -Math.asin(d.y / len);
    hinge.rotation.order = 'YXZ'; hinge.rotation.set(pitch, yaw, 0); g.add(hinge);
    tiles.push({ hinge, pitch, y: a[1], mat: m.material, i });
  }
  kit.anim.push(() => {
    for (const t of tiles) {
      const k = s.col[t.i + 1].k || 0;
      t.hinge.rotation.x = t.pitch + (1 - k) * 0.7; t.hinge.position.y = t.y - (1 - k) * 1.3;
      t.hinge.rotation.z = (1 - k) * (t.i % 2 ? 0.5 : -0.5); t.hinge.scale.setScalar(0.45 + 0.55 * k);
      t.mat.emissiveIntensity = 0.05 + Math.sin(Math.PI * k) * 0.9;
    }
  });
  return g;
}

// ───── 獅子。丸い体と頭とたてがみ
const lion = (c) => {
  const list = [ball(0.2, c, [0, 0.19, -0.04], [1, 0.95, 1.25]), block(0.09, 0.14, 0.12, c, [-0.1, 0.07, 0.16]), block(0.09, 0.14, 0.12, c, [0.1, 0.07, 0.16])];
  const head = [ball(0.17, '#d8c8a4', [0, 0, 0], [1, 1, 0.8]), ball(0.12, c, [0, -0.01, 0.1]), ball(0.035, '#4a3a2a', [0, -0.02, 0.22]), ball(0.022, '#2a2018', [-0.055, 0.04, 0.19]), ball(0.022, '#2a2018', [0.055, 0.04, 0.19]), ball(0.05, c, [-0.11, 0.15, 0]), ball(0.05, c, [0.11, 0.15, 0])];
  return { body: solid(list, M.glaze()), head: solid(head, M.glaze()) };
};

function fountain(m, kit) {
  const g = new THREE.Group(), stone = '#f1e8d6', list = [];
  list.push(pole(0.62, 0.7, 0.16, stone, [0, 0.62, 0], 12), pole(0.95, 0.7, 0.28, stone, [0, 0.82, 0], 12), pole(0.14, 0.2, 0.5, stone, [0, 1.15, 0], 12), pole(0.42, 0.16, 0.14, stone, [0, 1.42, 0], 16));
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; list.push(block(0.04, 0.05, 0.3, BLUE, [Math.cos(a) * 0.82, 0.945, Math.sin(a) * 0.82], [0, Math.PI / 2 - a, 0])); }
  g.add(solid(list, M.glaze()));
  const bodies = [], heads = [];
  let yawner;
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12, l = lion('#f3e9d2'), at = [Math.cos(a) * 1.04, 0.02, Math.sin(a) * 1.04], rot = [0, Math.PI / 2 - a, 0], k = 1.75;
    const to = new THREE.Matrix4().copy(place(at, rot, k));
    bodies.push(l.body.geometry.applyMatrix4(to));
    l.head.position.set(0, 0.4, 0.2);
    if (i === 1) { const o = new THREE.Group(); o.add(l.head); o.position.set(...at); o.rotation.y = rot[1]; o.scale.setScalar(k); g.add(o); yawner = l.head; }
    else heads.push(l.head.geometry.translate(0, 0.4, 0.2).applyMatrix4(to));
  }
  for (const list2 of [bodies, heads]) { const o = new THREE.Mesh(mergeGeometries(list2), M.glaze()); o.castShadow = o.receiveShadow = true; g.add(o); }
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.88, 32).rotateX(-Math.PI / 2), M.water()); water.position.y = 0.95; g.add(water);
  const drops = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: '#d8fbff' }), 96)); drops.frustumCulled = false; g.add(drops);
  g.add(mirrored([...list, ...bodies, ...heads], 0, [35 - m.px, 42 - m.px, 35 - m.pz, 43 - m.pz], 0.65));
  g.position.set(m.px, m.py, m.pz);
  kit.anim.push((t, w) => {
    for (let i = 0; i < 96; i++) {
      const u = (t * 0.9 + i * 0.131) % 1, a = (i % 12) * TAU / 12;
      const top = i < 48, r = top ? u * 0.55 : 1.0 + u * 0.75, y = top ? 1.5 + u * (1 - u) * 2.2 - u * 0.5 : 0.36 + u * 0.6 - u * u * 0.95;
      drops.setMatrixAt(i, place([Math.cos(a) * r, y, Math.sin(a) * r], null, 1 - u * 0.5));
    }
    drops.instanceMatrix.needsUpdate = true;
    // 一頭だけが、玉が近づくとこちらを向いてあくびをする
    const near = Math.hypot(w.ball.x - m.px, w.ball.z - m.pz) < 4, l = { head: yawner };
    l.head.rotation.x += ((near ? -0.55 - Math.max(0, Math.sin(t * 2)) * 0.35 : 0) - l.head.rotation.x) * 0.08;
    l.head.scale.y = near ? 1 + Math.max(0, Math.sin(t * 2)) * 0.45 : 1;
  });
  return g;
}

function pot(m) {
  const pts = [[0.02, 0], [0.22, 0.02], [0.34, 0.22], [0.32, 0.4], [0.18, 0.52], [0.24, 0.62], [0.2, 0.64]].map(([x, y]) => new THREE.Vector2(x, y));
  const o = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), phys({ map: zellige('pot', CREAM, [BLUE, TURQ, BLUE, TURQ], '#fff', OCHRE), roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide }));
  o.castShadow = true; o.position.set(m.px, m.py, m.pz); return o;
}

// 水車のつるべ。玉を乗せた籠を大きな輪が引き上げる
function noria(m, kit) {
  const g = new THREE.Group(), car = new THREE.Group(), list = [], wood = '#8a5530';
  list.push(block(1.9, 0.14, 1.9, wood, [0, -0.07, 0]), block(1.6, 0.02, 1.6, '#d9b27a', [0, 0.005, 0]));
  for (const z of [-0.94, 0.94]) { list.push(block(1.9, 0.1, 0.07, wood, [0, 0.45, z])); for (const x of [-0.9, -0.3, 0.3, 0.9]) list.push(block(0.07, 0.5, 0.07, wood, [x, 0.22, z])); }
  for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) list.push(pole(0.02, 0.02, 2.6, '#c9a56a', [x * 0.5, 1.3, z * 0.5], 5, [z * 0.34, 0, -x * 0.34]));
  car.add(solid(list, M.paint()));
  const gate = [-1, 1].map((s) => { const d = solid([block(0.08, 0.42, 1.8, TURQ, [s * 0.94, 0.22, 0])], M.glaze()); car.add(d); return d; });
  g.add(car);
  const wheel = new THREE.Group(), w = [];
  w.push(put(paint(new THREE.TorusGeometry(2.3, 0.12, 8, 48), wood), [0, 0, 0]), put(paint(new THREE.TorusGeometry(1.4, 0.07, 6, 36), wood), [0, 0, 0]));
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; w.push(block(0.09, 4.6, 0.09, wood, [0, 0, 0], [0, 0, a])); w.push(pole(0.2, 0.15, 0.42, i % 2 ? CLAY : BLUE, [Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0.18], 8, [0, 0, a])); }
  wheel.add(solid(w, M.paint())); wheel.position.set(m.a[0], 10.2, m.a[2] - 1.35); g.add(wheel);
  g.add(solid([block(0.35, 9, 0.35, wood, [m.a[0], 6, m.a[2] - 1.65]), block(0.3, 0.3, 1.2, wood, [m.a[0], 10.2, m.a[2] - 1.3])], M.paint()));
  kit.anim.push(() => { car.position.set(m.px, m.py, m.pz); wheel.rotation.z = -(m.s || 0) * TAU * 0.75 - clock.value * 0.05; gate[0].visible = m.s > 0.02; gate[1].visible = m.s < 0.98; });
  return g;
}

// ───── 景色
const cypress = (x, y, z, h, list) => {
  const g = new THREE.ConeGeometry(h * 0.14, h, 9, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const py = p.getY(i) / h + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), k = (0.55 + 1.3 * Math.sin(Math.min(1, py * 1.15) * Math.PI * 0.8)) * (1 + 0.14 * Math.sin(a * 5 + py * 23)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  list.push(put(paint(g, ['#1f4a34', '#285a3a', '#1a3f30'][Math.abs(Math.floor(x * 7 + z * 3)) % 3]), [x, y + h / 2 + 0.3, z]), pole(0.07, 0.1, 0.5, '#6a452c', [x, y + 0.2, z], 6));
};
const orange = (x, y, z, list, r) => {
  list.push(pole(0.09, 0.13, 0.8, '#7a5234', [x, y + 0.4, z], 7), ball(0.62, '#2f7a3c', [x, y + 1.2, z], [1, 0.85, 1], 11, 8));
  for (let i = 0; i < 9; i++) { const a = r() * TAU, e = r() * 1.3; list.push(ball(0.11, '#ff9b1f', [x + Math.cos(a) * Math.cos(e) * 0.62, y + 1.2 + Math.sin(e) * 0.52, z + Math.sin(a) * Math.cos(e) * 0.62], 1, 6, 4)); }
};
const pot2 = (x, y, z, list) => { list.push(pole(0.26, 0.17, 0.36, CLAY, [x, y + 0.18, z], 10), ball(0.22, GREEN, [x, y + 0.45, z])); for (let i = 0; i < 5; i++) list.push(ball(0.07, ['#e8365a', '#ff7aa0', '#fff0f4'][i % 3], [x + Math.cos(i * 2.4) * 0.17, y + 0.58 + (i % 2) * 0.08, z + Math.sin(i * 2.4) * 0.17], 1, 6, 4)); };
const merlons = (list, x0, x1, z0, z1, y, c) => { for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) for (const z of [z0, z1]) list.push(block(0.3, 0.4, 0.3, c, [x, y + 0.2, z]), put(paint(new THREE.ConeGeometry(0.22, 0.24, 4), c), [x, y + 0.52, z], [0, Math.PI / 4, 0])); for (let z = z0 + (z1 - z0) / 4; z < z1 - 0.1; z += (z1 - z0) / 4) for (const x of [x0, x1]) list.push(block(0.3, 0.4, 0.3, c, [x, y + 0.2, z])); };
// 馬蹄形の門。x の向きに開く口を持つ壁
function archWall(w, h, r, th) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-r * 0.86, 0); s.lineTo(-r * 0.86, h * 0.42);
  s.absarc(0, h * 0.42 + r * 0.5, r, Math.PI + Math.PI / 6, -Math.PI / 6, true); s.lineTo(r * 0.86, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -th / 2); return g;
}
const boxUV = (g, k = 0.25) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); u.setXY(i, (side ? p.getZ(i) : p.getX(i)) * k, (Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)) * k); } return g; };

// 池の奥の塔。同じ形を水の下にも逆さに置いて、映り込みにする
function tower(x, z) {
  const g = new THREE.Group(), walls = [], trim = [];
  const q = boxUV(new THREE.BoxGeometry(4.2, 6, 4.2)); q.translate(x, POOL + 3, z); walls.push(q);
  for (const [dx, dz, ry] of [[0, 2.12, 0], [2.12, 0, Math.PI / 2]]) {
    for (const o of [-1.2, 0, 1.2]) { const wx = x + dx + (ry ? 0 : o), wz = z + dz + (ry ? o : 0); trim.push(block(0.62, 1.1, 0.04, NIGHT, [wx, POOL + 4, wz], [0, ry, 0]), put(paint(new THREE.CircleGeometry(0.31, 16, 0, Math.PI), NIGHT), [wx + (ry ? 0.03 : 0), POOL + 4.55, wz + (ry ? 0 : 0.03)], [0, ry, 0]), block(0.78, 0.09, 0.14, CREAM, [wx, POOL + 3.4, wz], [0, ry, 0])); }
    trim.push(block(0.9, 1.5, 0.06, '#2a1a22', [x + dx, POOL + 0.75, z + dz], [0, ry, 0]));
    for (let i = 0; i < 9; i++) trim.push(put(paint(new THREE.CircleGeometry(0.2, 8), i % 2 ? BLUE : OCHRE), [x + dx * 1.01 + (ry ? 0 : -1.8 + i * 0.45), POOL + 5.35, z + dz * 1.01 + (ry ? -1.8 + i * 0.45 : 0)], [0, ry, 0]));
  }
  trim.push(block(4.6, 0.22, 4.6, '#d99060', [x, POOL + 6.1, z]));
  merlons(trim, x - 2.1, x + 2.1, z - 2.1, z + 2.1, POOL + 6.2, '#c2663c');
  g.add(solid(walls, M.brick()), solid(trim, M.paint()));
  return g;
}

function terrain(kit, cells) {
  const { group } = kit, x0 = -40, x1 = 96, z0 = -40, z1 = 98, nx = x1 - x0, nz = z1 - z0;
  const g = new THREE.PlaneGeometry(nx, nz, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, heights = new Map();
  const noise = (x, z) => Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.27 - x * 0.11) + 0.5 * Math.sin(x * 0.83 + z * 0.57);
  const inPool = (x, z) => x > 24.5 && x < 42 && z > 17.5 && z < 35;
  const roof = (x, z) => { let top = 1e9; for (const q of cells) { const d = Math.hypot(q.x - x, q.z - z); if (d < 3.4) top = Math.min(top, q.h - 3.3 + Math.max(0, d - 1.6) * 0.4); } return top; };
  const height = (x, z) => {
    let top = 1e9, near = 1e9, base = 0, wsum = 0;
    for (const q of cells) { const d = Math.hypot(q.x - x, q.z - z); near = Math.min(near, d); if (d < 3.4) top = Math.min(top, q.h - 3.3 + Math.max(0, d - 1.6) * 0.4); const w = 1 / (d * d * d + 2); base += q.h * w; wsum += w; }
    let h = base / wsum - 4.6 - Math.min(6, Math.max(0, near - 5) * 0.35) + noise(x, z) * 0.9;
    h = Math.min(h, top);
    if (inPool(x, z)) h = 2.2;
    return Math.max(GROUND + 0.2, h);
  };
  // 区画ごとに同じ高さの段にする
  const flat = new Map(), terrace = (x, z) => { const i = Math.floor(x / PLOT), j = Math.floor(z / PLOT), k = i + ',' + j; if (!flat.has(k)) flat.set(k, Math.round(height(i * PLOT + 2, j * PLOT + 2) / 1.1) * 1.1); return flat.get(k); };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = inPool(x, z) ? 2.2 : Math.max(GROUND + 0.2, Math.min(terrace(x, z), height(x, z) + 1.4, roof(x, z))); p.setY(i, h); heights.set(x + ',' + z, h);
  }
  g.computeVertexNormals();
  const earth = misted(phys({ roughness: 0.9 })); earth.userData.ground = true;
  const plan = { value: null }, atlas = { value: plotsPic() }, fog = earth.onBeforeCompile;
  earth.onBeforeCompile = (s) => {
    fog(s); s.uniforms.uPlan = plan; s.uniforms.uAtlas = atlas;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = transformed;');
    s.fragmentShader = 'varying vec3 vW;uniform sampler2D uPlan, uAtlas;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec2 id = floor(vW.xz / 5.), l = vW.xz - id * 5.;
    float type = floor(texture2D(uPlan, (id + 8.5) / 32.).r * 255. + .5);
    vec2 cell = vec2(mod(type, 2.), 1. - floor(type / 2.));
    vec3 c = textureGrad(uAtlas, (cell + clamp(l / 4., .004, .996)) * .5, dFdx(vW.xz) / 8., dFdy(vW.xz) / 8.).rgb;
    float grain = fract(sin(dot(floor(vW.xz * 7.), vec2(12.9, 78.2))) * 437.5);
    if (l.x > 4. || l.y > 4.) c = vec3(.66, .54, .33) * (.86 + .2 * grain);
    vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
    if (abs(n.y) < .85) { float row = floor(vW.y * 4.); c = mix(vec3(.36, .09, .045), vec3(.5, .16, .075), fract(sin(row * 7.3 + floor((vW.x + vW.z) * 1.6 + row * .5) * 3.1) * 91.7)); if (fract(vW.y * 4.) < .14) c = vec3(.62, .46, .3); }
    if (vW.y < 2.3 && vW.x > 24. && vW.x < 42. && vW.z > 17. && vW.z < 35.) c = vec3(.004, .016, .033);
    diffuseColor.rgb = c;
  }`);
  };
  const hill = new THREE.Mesh(g, earth); hill.receiveShadow = true; group.add(hill);
  return { at: (x, z) => heights.get(Math.round(x) + ',' + Math.round(z)) ?? GROUND, plan };
}

// ───── 鍾乳石の飾り。尖りアーチの小さな丸天井を段々に重ねる
const arch = (u) => 1 - Math.pow(Math.abs(u), 1.5);
function niche() {
  const NU = 10, NV = 4, p = [], col = [], idx = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const u = i / NU * 2 - 1, v = j / NV, k = Math.cos(v * Math.PI / 2);
    p.push(u * 0.56 * (0.15 + 0.85 * k), arch(u) * k + 0.82 * (1 - k), 0.5 + (0.62 * (1 - Math.abs(u)) - 0.12) * k - Math.sin(v * Math.PI / 2) * 0.85);
    const d = v === 0 ? 1.12 : (i % 2 ? 0.9 : 0.72) - 0.55 * Math.sqrt(v); col.push(d, d, d * 1.04);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return new THREE.Vector3(u * 0.56, arch(u), 0.5 + 0.62 * (1 - Math.abs(u)) - 0.12); }), false, 'catmullrom', 0.1);
  return { shell: g, rim: new THREE.TubeGeometry(curve, 20, 0.04, 4) };
}
const PLASTER = ['#fdf0d4', '#2c62b8', '#f4dcae', '#c0482e', '#fdf0d4', '#178d86', '#f4dcae', '#2c62b8', '#fdf0d4'];

function muqarnas() {
  const g = new THREE.Group(), n0 = niche();
  const tiers = [[8, 1.3, 27.9], [8, 2.15, 27.2], [16, 3.0, 26.5], [16, 3.9, 25.85], [24, 4.8, 25.2], [24, 5.75, 24.55], [32, 6.7, 23.9], [32, 7.65, 23.3], [40, 8.6, 22.7]];
  const mat = phys({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 });
  // 面の色がそのまま灯りになる
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * 0.34;'); };
  const list = [], pend = [];
  tiers.forEach(([n, R, y], k) => {
    const w = TAU * R / n;
    for (let i = 0; i < n; i++) {
      const a = (i + (k % 2) * 0.5) * TAU / n, c = k % 2 && i % 2 ? '#fdf0d4' : PLASTER[k];
      list.push({ p: [Math.cos(a) * R, y - 0.1, Math.sin(a) * R], r: [0, -a - Math.PI / 2, 0], s: [w * 1.04, 1.0, w * 0.85], c });
      const b = a + Math.PI / n;
      pend.push({ p: [Math.cos(b) * (R - 0.12), y - 0.22, Math.sin(b) * (R - 0.12)], r: [Math.PI, 0, 0], s: [0.9, 1, 0.9], c: k % 2 ? '#ffd46a' : '#fdf0d4' });
    }
  });
  g.add(many(n0.shell, mat, list), many(n0.rim, M.gold(), list.map((q) => ({ ...q, c: null }))), many(new THREE.ConeGeometry(0.11, 0.45, 6), phys({ roughness: 0.4, emissive: lin('#806030'), emissiveIntensity: 0.6 }), pend));
  const back = new THREE.Mesh(new THREE.LatheGeometry([[9.7, 22.4], [8, 24.6], [5.6, 26.4], [3.2, 27.9], [1.4, 29]].map(([x, y]) => new THREE.Vector2(x, y)), 48), new THREE.MeshBasicMaterial({ color: '#3b2350', side: THREE.DoubleSide, fog: false })); g.add(back);
  const roof = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffedc0', side: THREE.DoubleSide, fog: false })); roof.position.y = 28.75; g.add(roof);
  const s8 = new THREE.Shape(); star(0, 0, 8, 1.3, 1.3 * IN8).forEach(([x, y], i) => s8[i ? 'lineTo' : 'moveTo'](x, y));
  const heart = new THREE.Mesh(new THREE.ShapeGeometry(s8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1f5fa8', side: THREE.DoubleSide, fog: false })); heart.position.y = 28.68; g.add(heart);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 17, 7, 48, 1, true), phys({ map: zellige('cap', '#1a2a58', ['#24406e', '#3a2440', '#1c4a58', '#4a3a28'], '#7a6a48', NIGHT), side: THREE.DoubleSide, roughness: 0.6, emissive: lin('#0a1030'), emissiveIntensity: 0.6 }));
  cap.material.map.repeat.set(12, 1); cap.position.y = 19.8; g.add(cap);
  g.position.set(52.5, 0, 55.5); g.visible = false; g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; o.userData.fx = true; if (o.isMesh) o.frustumCulled = false; });
  return g;
}

// ───── 星の間の床。玉を中心に星の輪がひろがる
// 透かし窓を抜けた月の光。窓の形の明るみに八角星の格子、外は影
function moonlight() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { n: { value: 0 } },
    vertexShader: 'varying vec2 q;\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.); q = (modelMatrix * vec4(position, 0.)).xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float n; varying vec2 q;
void main() {
  vec2 u = vec2(q.x + q.y * .45, q.y);
  float x = mod(u.x, 2.3) - 1.15, top = 2.6 - x * x * 1.6;
  float win = smoothstep(.86, .8, abs(x)) * smoothstep(top, top - .08, u.y) * smoothstep(-3.6, -3.5, u.y);
  vec2 c = fract(u * 1.25) - .5;
  float star = min(max(abs(c.x), abs(c.y)), (abs(c.x) + abs(c.y)) * .7071);
  float bar = smoothstep(.3, .33, star) * (1. - smoothstep(.39, .42, star)) + 1. - smoothstep(.08, .11, star);
  float lit = win * (1. - bar);
  vec3 col = mix(vec3(.008, .01, .06), vec3(.72, .84, 1.), lit);
  gl_FragColor = vec4(col, n * mix(.66, .72, lit));
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(7, 9).rotateX(-Math.PI / 2), m);
  mesh.position.set(46.5, 21.86, 55.5);
  return mesh;
}
function spread() {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { c: { value: new THREE.Vector2() }, k: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec2 p;void main(){p=vec2(position.x+52.,position.z+40.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform vec2 c;uniform float k,t;
      float line(float d,float w){return 1.-smoothstep(w,w+.035,abs(d));}
      void main(){vec2 q=p-c;float r=length(q),a=atan(q.y,q.x);float R=k*11.;if(r>R||r<.34)discard;
        float s8=max(max(abs(q.x),abs(q.y)),(abs(q.x)+abs(q.y))*.7071);
        float o=0.;
        for(int i=1;i<=9;i++){float fi=float(i),n=mod(fi,3.)<.5?16.:mod(fi,3.)<1.5?8.:12.;
          float tri=abs(fract(a*n/6.28318+mod(fi,2.)*.5)*2.-1.);
          float rr=fi*1.12*(1.+.16*(tri-.5));
          o+=line(r-rr,.05)+.6*line(r-rr-.17*(1.-tri),.018);}
        float ray=abs(fract(a*16./6.28318)-.5)*r*.3927;
        o+=(1.-smoothstep(.018,.05,ray))*step(1.,r)*.7;
        o+=line(s8-.62,.03)+line(s8-.86,.018);
        float wave=.55+.45*sin(r*4.2-t*4.);
        vec3 col=mix(vec3(1.,.8,.3),vec3(.5,.92,1.),.5+.5*sin(r*1.3-t));
        float fade=1.-smoothstep(R*.75,R,r);o=clamp(o,0.,1.);
        float a1=max(.68,o)*fade;
        gl_FragColor=vec4(mix(vec3(.012,.022,.11),col*(.8+.5*wave),o),a1);}`,
  });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(11.96, 10.96).rotateX(-Math.PI / 2), m)); o.position.set(52, 11.995, 40.5); o.renderOrder = 2;
  return o;
}

// ───── 遠くの丘と山。描いた帯を道より先に描くので、手前を隠さない
const strip = (name, draw) => once('far' + name + '0', () => canvasTex(2048, draw));
// lo〜hi は画面の高さ (上端 1)、from〜to は帯の絵の中の縦の位置
function farLayer(lo, hi, from, to, draw, order) {
  const day = strip(order + 'd', (g, s) => draw(g, s, rng(order * 7 + 1000), false)), night = strip(order + 'n', (g, s) => draw(g, s, rng(order * 7 + 1000), true));
  for (const t of [day, night]) t.wrapS = THREE.MirroredRepeatWrapping;
  const m = new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { a: { value: day }, b: { value: night }, k: { value: 0 }, tint: { value: new THREE.Color('#ffffff') }, band: { value: new THREE.Vector4(lo, hi, from / 2048, to / 2048) }, uMist: mist },
    vertexShader: 'varying vec2 v;varying vec2 q;uniform vec4 band;void main(){q=vec2(position.x,mix(band.x,band.y,uv.y));v=vec2(uv.x*1.7,mix(1.-band.w,1.-band.z,uv.y));gl_Position=vec4(position.x,mix(band.x,band.y,uv.y),0.,1.);}',
    fragmentShader: 'varying vec2 v;varying vec2 q;uniform sampler2D a,b;uniform float k;uniform vec3 tint,uMist;void main(){vec4 d=texture2D(a,v),n=texture2D(b,v);if(d.a<.5)discard;gl_FragColor=vec4(mix(d.rgb*tint,n.rgb,k),1.);float wave=.03*sin(q.x*5.3)+.018*sin(q.x*13.1+1.7);gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,1.-smoothstep(.69,.8,q.y-wave));\n#include <colorspace_fragment>\n}' });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); o.renderOrder = order; o.frustumCulled = false;
  return { o, m };
}
const moonMat = () => new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, transparent: false, uniforms: {},
  vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(-.66+position.x*.085*projectionMatrix[0][0]/projectionMatrix[1][1],.86+position.y*.085,0.,1.);}',
  fragmentShader: 'varying vec2 v;void main(){float d=length(v);if(d>1.)discard;float c=.93+.07*sin(v.x*7.+sin(v.y*5.))*sin(v.y*6.);gl_FragColor=vec4(vec3(1.,.96,.84)*c,1.);\n#include <colorspace_fragment>\n}' });
const ridge = (g, s, pts, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, s); pts.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(s, s); g.fill(); };
const line = (s, r, base, amp, n) => { const pts = []; let y = base; for (let i = 0; i <= n; i++) { y += (r() - 0.5) * amp; y += (base - y) * 0.2; pts.push([i / n * s, y]); } return pts; };
const sierra = (g, s, r, night) => {
  const back = line(s, r, 520, 420, 26);
  ridge(g, s, back, night ? '#2c3a78' : '#8aa8d4');
  g.save(); g.beginPath(); g.moveTo(0, s); back.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(s, s); g.clip();
  g.fillStyle = night ? '#c4d4ff' : '#fbfdff'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= s; x += 40) g.lineTo(x, 490 + r() * 130 + (x % 80 ? 60 : 0)); g.lineTo(s, 0); g.fill(); g.restore();
  ridge(g, s, line(s, r, 860, 300, 30), night ? '#1d2a5c' : '#6f8fc0');
};
const town = (g, s, r, night) => {
  const hill = Array.from({ length: 41 }, (_, i) => [i / 40 * s, 640 - Math.sin(i / 40 * Math.PI * 3.3 + 0.6) * 170 + (r() - 0.5) * 30]);
  ridge(g, s, hill, night ? '#161c40' : '#a2946c');
  const hy = (x) => hill[Math.min(40, Math.max(0, Math.round(x / s * 40)))][1];
  for (let i = 0; i < 560; i++) { const x = r() * s, y = hy(x) + 10 + r() * 700; g.fillStyle = night ? '#0e1632' : ['#5a7048', '#6d8050', '#46603f'][i % 3]; g.beginPath(); g.ellipse(x, y, 9 + r() * 8, 14 + r() * 24, 0, 0, TAU); g.fill(); }
  const houses = [];
  for (let i = 0; i < 330; i++) { const cx = [300, 900, 1500, 1850][i % 4] + (r() - 0.5) * 420, y = hy(cx) + 40 + r() * r() * 560; houses.push([cx, y, 26 + r() * 30, 22 + r() * 30, r()]); }
  houses.sort((a, b) => a[1] - b[1]);
  for (const [x, y, w, h, q] of houses) {
    g.fillStyle = night ? ['#39427a', '#2e366a', '#444e8a'][Math.floor(q * 3)] : ['#fdfaf2', '#efe6d4', '#fff6e4'][Math.floor(q * 3)]; g.fillRect(x, y, w, h);
    g.fillStyle = night ? '#232a58' : '#c4683f'; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + w / 2, y - 12); g.lineTo(x + w + 4, y); g.fill();
    g.fillStyle = night ? (q < 0.55 ? '#ffc768' : '#1a2048') : '#6a5a58'; g.fillRect(x + w * 0.2, y + h * 0.3, 6, 9); g.fillRect(x + w * 0.62, y + h * 0.3, 6, 9);
  }
};

const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, n: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,low;uniform float n;
    float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
    void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(low,top,smoothstep(-.56,-.24,y));c=mix(c,top*.45,smoothstep(.2,.9,y));
      vec3 cell=floor(v*150.);vec3 f=fract(v*150.)-.5;float s=step(.985,h(cell))*(1.-smoothstep(.1,.34,length(f)));c+=vec3(.9,.95,1.)*s*n;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });

// ───── 生きもの
// ───── 宮殿のまわり。地面は段々の庭にし、素の土を残さない
const mist = { value: new THREE.Color('#d8e6ee') };
// 画面の上の端は霧に溶かしてから切る。奥の山並みとの境が直線に見えないように
const misted = (m) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uMist = mist;
    s.vertexShader = 'varying float vSky;varying float vAcross;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n  vSky = gl_Position.y / gl_Position.w; vAcross = gl_Position.x / gl_Position.w;');
    s.fragmentShader = 'uniform vec3 uMist;varying float vSky;varying float vAcross;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  float wave = .03 * sin(vAcross * 5.3) + .018 * sin(vAcross * 13.1 + 1.7);\n  if (vSky > .7 + wave) discard;')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uMist, smoothstep(.4, .69, vSky - wave));\n  #include <tonemapping_fragment>');
  };
  m.customProgramCacheKey = () => 'misted' + m.type + !!m.userData.ground;
  return m;
};
const PLOT = 5, PLOTS = 32, SHIFT = 8;
const plotsPic = () => pic('plots', 1024, (g, s, r) => {
  const tile = (i, draw) => { g.save(); g.translate((i % 2) * 512, Math.floor(i / 2) * 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); draw(); g.restore(); };
  const dots = (x, y, w, h, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(x + r() * w, y + r() * h, a + r() * (b - a), 0, TAU); g.fill(); } };
  const lawn = (c) => { g.fillStyle = c; g.fillRect(0, 0, 512, 512); dots(0, 0, 512, 512, 700, ['#4f8a46', '#3d7a3c', '#669a4a'], 2, 7); };
  tile(0, () => { lawn('#4c8440'); g.strokeStyle = '#1f4a2c'; g.lineWidth = 34; g.strokeRect(30, 30, 452, 452); g.fillStyle = '#ead9b0'; g.fillRect(232, 40, 48, 432); g.fillRect(40, 232, 432, 48);
    poly(g, star(256, 256, 8, 190, 190 * IN8), '#ead9b0'); poly(g, star(256, 256, 8, 160, 160 * IN8), '#2f6a34'); dots(150, 150, 212, 212, 130, ['#d8405a', '#f07a8c', '#fff0e0', '#c02c44'], 6, 12); poly(g, star(256, 256, 8, 72, 72 * IN8), '#f6ecd4'); poly(g, star(256, 256, 8, 56, 56 * IN8), '#2b86a8'); });
  tile(1, () => { lawn('#5d8c42'); g.fillStyle = '#2b86a8'; for (const k of [128, 256, 384]) { g.fillRect(k - 8, 0, 16, 512); g.fillRect(0, k - 8, 512, 16); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { poly(g, star(64 + i * 128, 64 + j * 128, 8, 46, 46 * IN8), '#8a5a38'); dots(34 + i * 128, 34 + j * 128, 60, 60, 4, ['#ff9b1f'], 7, 10); } });
  tile(2, () => { lawn('#3f7a44'); for (let j = 0; j < 6; j++) { const y = 46 + j * 84; g.fillStyle = '#24552e'; g.fillRect(24, y - 22, 464, 44); dots(30, y - 18, 450, 36, 90, j % 2 ? ['#d8405a', '#e8607a'] : ['#fff0e8', '#f8a8b8'], 5, 11); if (j < 5) { g.fillStyle = '#e4d0a0'; g.fillRect(24, y + 32, 464, 20); } } });
  tile(3, () => { g.fillStyle = '#c8aa80'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = ['#e6d2aa', '#d9bd8e', '#efe2c4', '#cfa678'][Math.floor(r() * 4)]; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); } dots(0, 0, 512, 512, 40, ['#4f8a46', '#2f6a34'], 10, 26); });
});

const gardenGeo = () => {
  const cone = () => { const g = new THREE.ConeGeometry(0.16, 1, 6, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const py = p.getY(i) + 0.5, k = 0.55 + 1.3 * Math.sin(Math.min(1, py * 1.15) * Math.PI * 0.8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return put(paint(g, '#ffffff'), [0, 0.5, 0]); };
  const bits = (n, c, R, y, rad, k) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + k, e = 0.15 + (i % 3) * 0.4; return put(paint(new THREE.TetrahedronGeometry(rad * 1.25), c), [Math.cos(a) * Math.cos(e) * R, y + Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R]); });
  const merge = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));
  return {
    hedge: put(paint(new THREE.BoxGeometry(1, 1, 1), '#ffffff'), [0, 0.5, 0]),
    cypress: cone(),
    orange: merge([pole(0.08, 0.11, 0.6, '#7a5234', [0, 0.3, 0], 5), put(paint(new THREE.IcosahedronGeometry(0.55, 1), '#2f7a3c'), [0, 0.95, 0], [0, 0, 0], [1, 0.85, 1]), ...bits(6, '#ff9b1f', 0.54, 0.92, 0.11, 0)]),
    rose: merge([put(paint(new THREE.IcosahedronGeometry(0.34, 0), '#2a6434'), [0, 0.22, 0], [0, 0, 0], [1, 0.75, 1]), ...bits(4, '#e0405c', 0.32, 0.24, 0.12, 0), ...bits(3, '#ffc4cc', 0.32, 0.26, 0.1, 1.2)]),
    house: merge([block(1, 1, 1, '#fbf6ec', [0, 0.5, 0]), put(paint(new THREE.ConeGeometry(0.76, 0.42, 4), '#c25a38'), [0, 1.2, 0], [0, Math.PI / 4, 0]), put(paint(new THREE.PlaneGeometry(0.16, 0.28), NIGHT), [0.2, 0.3, 0.51]), put(paint(new THREE.PlaneGeometry(0.14, 0.18), NIGHT), [-0.2, 0.66, 0.51]), put(paint(new THREE.PlaneGeometry(0.14, 0.18), NIGHT), [0.51, 0.66, -0.15], [0, Math.PI / 2, 0])]),
    wall: merge([block(2.05, 2.4, 0.6, RED, [0, 1.2, 0]), block(2.1, 0.14, 0.74, CLAY, [0, 2.45, 0]), block(0.5, 0.42, 0.62, RED, [-0.55, 2.7, 0]), block(0.5, 0.42, 0.62, RED, [0.45, 2.7, 0])]),
    tower: merge([block(2.2, 4.2, 2.2, '#b04e30', [0, 2.1, 0]), block(2.5, 0.2, 2.5, CREAM, [0, 4.3, 0]), put(paint(new THREE.ConeGeometry(1.75, 0.9, 4), CLAY), [0, 4.85, 0], [0, Math.PI / 4, 0]), block(0.34, 0.6, 0.04, NIGHT, [0.2, 3.3, 1.11]), block(0.04, 0.6, 0.34, NIGHT, [1.11, 3.3, -0.2])]),
    basin: merge([pole(0.85, 0.9, 0.24, CREAM, [0, 0.12, 0], 8), pole(0.68, 0.68, 0.04, '#3aa0c0', [0, 0.25, 0], 8), pole(0.08, 0.1, 0.5, CREAM, [0, 0.45, 0], 6), put(paint(new THREE.OctahedronGeometry(0.14), '#d8f8ff'), [0, 0.8, 0], [0, 0, 0], [1, 1.8, 1])]),
  };
};

function gardens(kit, cells, ground, keepOut) {
  const r = rng(57), geo = gardenGeo(), mat = misted(vc({ roughness: 0.7 })), chunks = new Map(), lamps = [];
  const road = (x, z) => { let d = 1e9, lim = 1e9; for (const q of cells) { const e = Math.hypot(q.x - x, q.z - z); d = Math.min(d, e); if (e < 4.5) lim = Math.min(lim, q.h); } return { d, lim: lim + 0.6 }; };
  // 道に近い物は低くし、玉を隠さない
  const add = (kind, x, z, s, tall, ry = 0, c = '#ffffff', sink = 0.05) => {
    if (keepOut(x, z)) return false;
    const q = road(x, z), y = ground(x, z) - sink; if (q.d < 2.5) return false;
    const k = Math.min(1, (q.lim - y) / tall); if (k < 0.3) return false;
    const key = kind + ':' + Math.floor(x / 22) + ':' + Math.floor(z / 22);
    if (!chunks.has(key)) chunks.set(key, { kind, list: [] });
    chunks.get(key).list.push({ p: [x, y, z], r: [0, ry, 0], s: Array.isArray(s) ? [s[0], s[1] * k, s[2]] : s * k, c });
    return true;
  };
  // 赤い城壁と塔
  const ring = [[-3, -4], [22, -4], [42, 12], [63, 27], [66, 66], [38, 70], [30, 50], [12, 42], [-1, 24], [-3, -4]];
  const onRing = [];
  for (let i = 0; i + 1 < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 2), ry = -Math.atan2(bz - az, bx - ax);
    for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u; onRing.push([x, z]); add('wall', x, z, [l / n / 2, 1, 1], 3, ry, '#ffffff', 0.5); }
    add('tower', ax, az, 1, 5.3, ry, '#ffffff', 0.4);
    add('tower', (ax + bx) / 2, (az + bz) / 2, 0.85, 4.5, ry, '#ffffff', 0.4);
  }
  const plan = new Uint8Array(PLOTS * PLOTS);
  const GREENS = ['#2c6a3a', '#3a7a40', '#215a34'], DARK = ['#1f4a34', '#2a5c3a', '#17402e'], WHITE = ['#ffffff', '#fff4dc', '#ffe8d8', '#eef4ff'];
  const pick = (l) => l[Math.floor(r() * l.length)];
  for (let i = -5; i < 17; i++) for (let j = -5; j < 17; j++) {
    const cx = i * PLOT + 2, cz = j * PLOT + 2, near = road(cx, cz).d, h = ground(cx, cz), u = r();
    const type = near > 8 && (h < 4.5 || u < 0.45) ? 3 : u < 0.36 ? 0 : u < 0.66 ? 1 : u < 0.86 ? 4 : 2;
    plan[(j + SHIFT) * PLOTS + i + SHIFT] = [0, 1, 0, 3, 2][type];
    const nearRing = (x, z) => onRing.some(([a, b]) => Math.hypot(a - x, b - z) < 1.2);
    const put1 = (kind, dx, dz, s, tall, ry, c, sink) => !nearRing(cx + dx, cz + dz) && add(kind, cx + dx, cz + dz, s, tall, ry, c, sink);
    if (type === 3) {
      for (const [dx, dz] of [[-1.2, -1.2], [0.4, -1.4], [-1.4, 0.4], [0.2, 0.1], [1.5, -0.2], [-0.2, 1.5], [1.4, 1.4]]) {
        const w = 0.8 + r() * 0.6, hh = 0.7 + r() * 0.9, x = dx + r() * 0.3, z = dz + r() * 0.3;
        if (put1('house', x, z, [w, hh, 0.8 + r() * 0.4], hh * 1.4, r() < 0.5 ? 0 : Math.PI / 2, pick(WHITE)) && r() < 0.6) lamps.push([cx + x + w * 0.55, ground(cx + x, cz + z) + 0.5, cz + z + 0.2]);
      }
      put1('cypress', 1.7, -1.7, 2.4, 2.4, 0, pick(DARK));
    } else {
      // 四辺の刈り込み。角は空けて通り道にする
      for (const [dx, dz, w, d] of [[0, -1.85, 2.9, 0.34], [0, 1.85, 2.9, 0.34], [-1.85, 0, 0.34, 2.9], [1.85, 0, 0.34, 2.9]]) if (r() < 0.8) put1('hedge', dx, dz, [w, 0.45, d], 0.45, 0, pick(GREENS));
      if (type === 0) { if (r() < 0.5) put1('basin', 0, 0, 1, 0.9); else put1('orange', 0, 0, 1.25, 1.9); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put1('rose', a * 1.1, b * 1.1, 1.1, 0.6, r() * TAU); }
      else if (type === 1) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) put1('orange', a * 0.95, b * 0.95, 0.85 + r() * 0.35, 1.8, r() * TAU);
      else if (type === 4) { for (let k = 0; k < 9; k++) put1('rose', (k % 3 - 1) * 1.1, (Math.floor(k / 3) - 1) * 1.1, 1 + r() * 0.3, 0.7, r() * TAU); }
      else for (let k = 0; k < 9; k++) { const hh = 1.9 + r() * 1.7; put1('cypress', (k % 3 - 1) * 1.15 + r() * 0.3, (Math.floor(k / 3) - 1) * 1.15 + r() * 0.3, hh, hh, 0, pick(DARK)); }
    }
  }
  for (const { kind, list } of chunks.values()) { const o = many(geo[kind], mat, list); o.castShadow = false; o.computeBoundingSphere(); kit.group.add(o); }
  const data = new THREE.DataTexture(plan, PLOTS, PLOTS, THREE.RedFormat); data.needsUpdate = true;
  return { plan: data, lamps };
}

// 床に映る像。床の面で裏返した形を、床が見えている画素にだけ重ねる(深さを床の位置にする)
const mirrored = (list, floor, rect, strength) => {
  const g = mergeGeometries(list.map((q) => (q.index ? q.toNonIndexed() : q.clone())));
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, floor * 2 - p.getY(i));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true,
    uniforms: { floorY: { value: floor }, rect: { value: new THREE.Vector4(...rect) }, k: { value: strength }, time: clock },
    vertexShader: 'varying vec3 vP;varying vec3 vC;void main(){vP=position;vC=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float floorY,k,time;uniform vec4 rect;uniform mat4 modelMatrix,projectionMatrix;varying vec3 vP;varying vec3 vC;void main(){vec3 cam=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;float t=(floorY-cam.y)/(vP.y-cam.y);vec3 h=cam+t*(vP-cam);if(h.x<rect.x||h.x>rect.y||h.z<rect.z||h.z>rect.w)discard;vec4 c=projectionMatrix*viewMatrix*modelMatrix*vec4(h,1.);gl_FragDepth=c.z/c.w*.5+.5-.0002;float wave=.82+.18*sin(vP.y*11.+time*2.+sin(h.x*3.+h.z*2.));gl_FragColor=vec4(mix(vC,vec3(.12,.3,.5),.25)*.8,k*wave*smoothstep(3.6,.2,floorY-vP.y));\n#include <colorspace_fragment>\n}' });
  return fx(new THREE.Mesh(g, m));
};

const cat = () => {
  const c = '#d98a3a', g = new THREE.Group(), body = solid([ball(0.28, c, [0, 0.2, 0], [1.35, 0.75, 1]), ball(0.17, c, [0.36, 0.3, 0.06]), put(paint(new THREE.ConeGeometry(0.07, 0.14, 6), c), [0.32, 0.47, -0.02]), put(paint(new THREE.ConeGeometry(0.07, 0.14, 6), c), [0.42, 0.46, 0.14]), ball(0.09, '#fdf3e0', [0.48, 0.25, 0.1])], M.paint());
  const eyes = solid([ball(0.028, '#1a2a18', [0.5, 0.34, 0.04]), ball(0.028, '#1a2a18', [0.47, 0.34, 0.18])], M.glaze());
  const tail = solid([put(paint(new THREE.TorusGeometry(0.3, 0.055, 6, 14, Math.PI * 0.8), c), [0, 0, 0], [-Math.PI / 2, 0, 1.6])], M.paint()); tail.position.set(-0.22, 0.1, 0.05);
  g.add(body, eyes, tail); return { g, eyes, tail };
};
const person = (shirt) => { const g = new THREE.Group(); g.add(solid([pole(0.1, 0.32, 0.8, shirt, [0, 0.4, 0]), ball(0.17, '#e8b48a', [0, 0.97, 0]), pole(0.34, 0.34, 0.04, '#e0c070', [0, 1.09, 0], 16), ball(0.14, '#e0c070', [0, 1.11, 0], [1, 0.8, 1])], M.paint())); const can = solid([pole(0.13, 0.15, 0.24, '#9fb8c8', [0, 0, 0]), pole(0.025, 0.025, 0.3, '#9fb8c8', [0.2, 0.02, 0], 6, [0, 0, -1.1])], M.glaze()); can.position.set(0.32, 0.6, 0.05); g.add(can); return { g, can }; };

export default {
  ground: GROUND, dust: [0.12, 0.5, '#fff0c8'],
  floor: { main: ['#ffffff', '#ffffff'], court: ["#ffffff", "#f2ece0"], table: ['#ffffff', '#ffffff'], leaf: ['#ffffff', '#ffffff'] },
  trim: { color: '#e8c27a', metalness: 0.6, roughness: 0.3 }, rail: { color: '#f6ecd4', roughness: 0.35 }, thick: 0.34,
  skirt: (w) => (w.cell?.mat === 'leaf' ? 8.5 : 1.5),
  mat: (n) => ({ bed: M.bed, table: M.table, leaf: M.leaf, slope: M.slope, marble: M.marble, canal: M.water }[n] || M.slope)(),
  side: () => M.brick(),
  sheet: (s, kit) => (s.col ? folding(s, kit) : null),
  mover(m, kit) {
    if (m.skin === 'bucket') return noria(m, kit);
    if (m.skin === 'fountain') return fountain(m, kit);
    if (m.skin === 'pot') return pot(m);
    return null;
  },
  check(c, i, kit) { // 通ると灯る真鍮の手提げ灯
    const g = new THREE.Group(), x = c.x + 0.12, z = c.z + 0.12;
    g.add(solid([pole(0.04, 0.05, 1.1, '#8a6a30', [x, c.h + 0.55, z], 8), pole(0.14, 0.18, 0.06, '#c89a40', [x, c.h + 1.1, z], 8), put(paint(new THREE.ConeGeometry(0.2, 0.22, 8), '#c89a40'), [x, c.h + 1.62, z])], M.glaze()));
    const lamp = new THREE.MeshStandardMaterial({ color: '#5a4630', emissive: lin('#ffb347'), emissiveIntensity: 0.2 }), glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.36, 8), lamp); glass.position.set(x, c.h + 1.32, z); g.add(glass);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = 0.25 + k * 3.2; glass.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.5); });
    return g;
  },
  goal(G, kit) { // 床に落ちた丸窓の月の影
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: once('goal', () => canvasTex(512, (x, s) => {
      x.clearRect(0, 0, s, s); const c = s / 2;
      for (const [n, R, r, col] of [[16, 250, 210, '#cfe0ff'], [16, 196, 150, '#22386e'], [12, 160, 110, '#eaf2ff'], [8, 100, 100 * IN8, '#3a62b8'], [8, 62, 30, '#ffffff']]) poly(x, star(c, c, n, R, r), col);
    })), transparent: true, depthWrite: false, fog: false });
    const d = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), m)); d.position.set(G.x + G.w / 2, G.h + 0.02, G.z + G.d / 2); g.add(d);
    kit.anim.push((t) => { d.rotation.y = t * 0.15; m.opacity = 0.75 + Math.sin(t * 2) * 0.2; });
    return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#4f8fd0'], [0.45, '#a8cbe8'], [0.7, '#f4e3c0'], [1, '#c98a5c']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const { group, fixed, lv, anim } = kit, r = rng(31), paintList = [], glazeList = [], brickList = [], jaliList = [];
    const cells = [...lv.cells.values()].map((c) => ({ x: c.x + 0.5, z: c.z + 0.5, h: c.h[0] }));
    for (const s of lv.sheets) for (let i = 0; i <= 24; i++) { const p = s.line(i / 24); cells.push({ x: p[0], z: p[2], h: p[1] }); }
    const hills = terrain(kit, cells), ground = hills.at;
    const clear = (x, z, d) => !cells.some((c) => Math.hypot(c.x - x, c.z - z) < d) && !(x > 23 && x < 43 && z > 17 && z < 36);
    const brick = (w, h, d, x, y, z) => { const q = boxUV(new THREE.BoxGeometry(w, h, d)); q.translate(x, y + h / 2, z); brickList.push(q); };
    const jali = (w, h, x, y, z, ry = 0) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 2, u.getY(i) * h / 2); jaliList.push(put(q, [x, y + h / 2, z], [0, ry, 0])); paintList.push(block(w + 0.16, 0.14, 0.2, CREAM, [x, y + h + 0.05, z], [0, ry, 0])); };

    // 1 杉の並木と白い塀
    for (let i = 0; i < 14; i++) {
      const u = i / 13, p = lv.sheets[0].line(u), q = lv.sheets[0].line(Math.min(1, u + 0.02)), a = lv.sheets[0].line(Math.max(0, u - 0.02)), dx = q[0] - a[0], dz = q[2] - a[2], l = Math.hypot(dx, dz) || 1;
      for (const s of [-1, 1]) { const x = p[0] - dz / l * s * (s < 0 ? 2.5 : 3.0), z = p[2] + dx / l * s * (s < 0 ? 2.5 : 3.0); if (clear(x, z, 1.9)) cypress(x, p[1] - (x + z > p[0] + p[2] ? 3.6 : 1.6), z, x + z > p[0] + p[2] ? 3.0 : 3.6 + r() * 1.2, paintList); }
    }
    // 2 赤い城壁の門と見張りの塔
    const gate = boxUV(archWall(5.4, 4.2, 1.75, 0.7)); put(gate, [12, 9.96, 8]); brickList.push(gate);
    merlons(paintList, 9.5, 14.5, 7.8, 8.2, 14.16, CLAY);
    for (const x of [8.4, 15.6]) { brick(1.8, 8.4, 1.8, x, 5.6, 8); merlons(paintList, x - 0.8, x + 0.8, 7.2, 8.8, 14, CLAY); paintList.push(block(0.4, 0.7, 0.05, NIGHT, [x, 12.3, 8.91])); }
    for (let i = 0; i < 13; i++) { const a = -0.5 + i * (Math.PI + 1) / 12; glazeList.push(block(0.3, 0.3, 0.08, i % 2 ? CREAM : BLUE, [12 + Math.cos(a) * 1.96, 9.96 + 4.2 * 0.42 + 0.875 + Math.sin(a) * 1.96, 8.38], [0, 0, a])); }
    glazeList.push(put(paint(new THREE.CircleGeometry(0.3, 8), OCHRE), [12, 13.85, 8.37]));
    for (const [x, len, z] of [[4.5, 6.4, 8], [19, 5.2, 8]]) { brick(len, 2.4, 0.6, x, 8.6, z); for (let k = 0; k < len; k += 0.8) paintList.push(block(0.35, 0.3, 0.6, CLAY, [x - len / 2 + k + 0.3, 11.15, z])); }
    // 4 水の庭。オレンジの木と噴水の器
    for (const [x, z] of [[8.6, 18.4], [8.4, 21], [15.6, 17.8], [16.2, 20.6], [9, 24], [16, 23], [9.6, 27], [18.5, 23.6], [22.5, 30]]) { const y = 9.45 - (z > 22 ? 2.6 : 1.3); brickList.push(boxUV(put(new THREE.BoxGeometry(1.5, 3, 1.5), [x, y - 1.5, z]))); paintList.push(block(1.7, 0.12, 1.7, CREAM, [x, y + 0.03, z])); orange(x, y + 0.08, z, paintList, r); }
    for (const [x, z] of [[10.3, 18.3], [13.7, 18.3], [10.3, 20.7], [13.7, 20.7]]) pot2(x, 9.45, z, paintList);
    // 5 水車の岸
    for (const [x, z] of [[20.3, 25.3], [25.3, 27.7], [27.7, 25.3]]) pot2(x, x < 23 ? 7.98 : 10.98, z, paintList);
    brick(3.4, 7, 0.5, 21.5, 1.4, 23.6);
    // 6 長い池。塔と柱廊を映す
    const tx = 30.5, tz = 20.5, up = tower(tx, tz); group.add(up);
    const down = tower(tx, tz); down.scale.y = -1; down.position.y = POOL * 2; down.traverse((o) => { o.castShadow = false; }); group.add(down);
    const arcade = [];
    for (let i = 0; i < 7; i++) for (const [x, z, ry] of [[34 + i * 1.15, 19, 0], [24.6, 22.5 + i * 1.15, Math.PI / 2]]) {
      if (i === 6) continue;
      const a = archWall(1.15, 2.3, 0.42, 0.26); paint(a, CREAM); arcade.push(put(a.index ? a.toNonIndexed() : a, [x, POOL, z], [0, ry, 0]));
    }
    const am = solid(arcade.map((a) => paint(a, CREAM)), M.paint()); group.add(am);
    const am2 = am.clone(); am2.scale.y = -1; am2.position.y = POOL * 2; am2.castShadow = false; group.add(am2);
    const pool = [];
    for (const [w, d, x, z] of [[17.4, 0.4, 33, 17.9], [17.4, 0.4, 33, 34.8], [0.4, 17.3, 24.3, 26.35], [0.4, 17.3, 41.8, 26.35]]) { pool.push(block(w, 0.34, d, CREAM, [x, POOL, z])); brick(w - 0.06, 6, d - 0.06, x, POOL - 6.15, z); }
    group.add(solid(pool, M.glaze(), false));
    const water = fx(new THREE.Mesh(new THREE.PlaneGeometry(17.2, 16.6).rotateX(-Math.PI / 2), phys({ color: '#2b7fa0', transparent: true, opacity: 0.42, roughness: 0.04, clearcoat: 1, depthWrite: false, normalMap: null }))); water.position.set(33.05, POOL, 26.35); water.receiveShadow = true; group.add(water);
    const shine = fx(new THREE.Mesh(new THREE.PlaneGeometry(17.2, 16.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ripplePic().clone(), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }))); shine.material.map.repeat.set(4, 4); shine.material.map.needsUpdate = true; shine.position.set(33.05, POOL + 0.01, 26.35); group.add(shine);
    for (const [x, z] of [[27, 33], [28.4, 31.6], [35.5, 22.5], [26.6, 29.5]]) glazeList.push(pole(0.42, 0.42, 0.04, GREEN, [x, POOL + 0.03, z], 14), ball(0.1, '#ffd0e0', [x + 0.15, POOL + 0.1, z - 0.1]));
    const ghost = fx(new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 14), new THREE.MeshBasicMaterial({ color: '#3a6fd0', transparent: true, opacity: 0.6 }))); group.add(ghost);
    // かえる。玉が近づくと跳ねる
    const frog = solid([ball(0.19, '#5fae3a', [0, 0.12, 0], [1.2, 0.8, 1]), ball(0.075, '#fdf8d0', [0.12, 0.28, -0.09]), ball(0.075, '#fdf8d0', [0.12, 0.28, 0.09]), ball(0.035, '#14200c', [0.18, 0.29, -0.09]), ball(0.035, '#14200c', [0.18, 0.29, 0.09])], M.glaze()); frog.position.set(36.6, POOL + 0.06, 30.6); group.add(frog);
    glazeList.push(pole(0.55, 0.55, 0.04, '#2f7d4a', [36.6, POOL + 0.03, 30.6], 16));
    // 7 獅子の中庭。奥の二辺を細い柱とアーチの回廊で囲み、濡れた床に映す
    const cloister = [], F = 10.98;
    const column = (x, z, tall = 1.55) => cloister.push(block(0.32, 0.18, 0.32, '#e8dcc0', [x, F + 0.09, z]), pole(0.08, 0.1, tall, '#fffaf0', [x, F + 0.1 + tall / 2, z], 10), pole(0.13, 0.12, 0.08, '#e0ac48', [x, F + tall, z], 10), block(0.36, 0.32, 0.36, '#f4e2b8', [x, F + tall + 0.25, z]));
    // 1 辺は from から len ぶん。along は辺の向き
    const side = (ox, oz, ax, az, n) => {
      const ry = az ? Math.PI / 2 : 0, W = 1.3, at = (u, out = 0) => [ox + ax * u - az * out, oz + az * u - ax * out];
      for (let i = 0; i <= n; i++) { const [x, z] = at(i * W); column(x, z); }
      for (let i = 0; i < n; i++) {
        const [x, z] = at((i + 0.5) * W), arc = archWall(W, 1.15, 0.54, 0.16);
        cloister.push(put(paint(arc, '#fbf1da'), [x, F + 1.75, z], [0, ry, 0]));
        for (let k = 0; k < 4; k++) { const [a, b] = at((i + 0.14 + k * 0.24) * W); cloister.push(block(0.2, 0.2, 0.2, [BLUE, OCHRE, TURQ, OCHRE][k], [a, F + 3.05, b], [0, ry, 0])); }
      }
      const [cx, cz] = at(n * W / 2), long = n * W + 0.4, box = (h, t, c, y) => cloister.push(block(ax ? long : t, h, az ? long : t, c, [cx, y, cz]));
      box(0.1, 0.26, CREAM, F + 2.91); box(0.1, 0.26, CREAM, F + 3.2); box(0.22, 0.6, CLAY, F + 3.35); box(0.18, 0.34, RED, F + 3.53);
    };
    side(34.6, 34.6, 0, 1, 6); side(34.6, 34.6, 1, 0, 6);
    for (let i = 0; i < 4; i++) { jali(1.9, 1.5, 34.05, F, 35.6 + i * 2, Math.PI / 2); jali(1.9, 1.5, 35.6 + i * 2, F, 34.05); }
    for (const [x, z] of [[42.4, 35.3], [35.3, 42.8]]) column(x, z, 1.1);
    group.add(solid(cloister, M.paint()), mirrored(cloister, F, [35, 42, 35, 43], 0.65));
    const film = fx(new THREE.Mesh(new THREE.PlaneGeometry(7, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2a6a9a', transparent: true, opacity: 0.16, depthWrite: false }))); film.position.set(38.5, F + 0.008, 39); group.add(film);
    for (const [w, d, x, z] of [[0.24, 2.6, 37.2, 37], [0.24, 2.1, 37.2, 41.95], [1.2, 0.24, 35.6, 39.6], [2.2, 0.24, 39.9, 39.6]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), M.water()); q.position.set(x, 10.995, z); group.add(q); }
    // 水の吹き上げ口
    glazeList.push(put(paint(new THREE.TorusGeometry(0.62, 0.11, 8, 28), '#e8dcc0'), [40.4, 11.02, 40], [Math.PI / 2, 0, 0]), pole(0.5, 0.5, 0.05, TURQ, [40.4, 11.0, 40], 8));
    const jet = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#c8f6ff', transparent: true, opacity: 0.85 }), 90)); jet.frustumCulled = false; group.add(jet);
    // 8 星の間の透かし壁と 4 つの星
    for (let i = 0; i < 6; i++) { jali(1.9, 2.6, 47 + i * 2, 11.98, 34.9); paintList.push(pole(0.1, 0.1, 2.8, CREAM, [46 + i * 2, 13.38, 34.9], 8), ball(0.16, '#d8a850', [46 + i * 2, 14.9, 34.9])); }
    for (let i = 0; i < 5; i++) { jali(1.9, 1.7, 45.85, 11.98, 36 + i * 2.2, Math.PI / 2); paintList.push(pole(0.1, 0.1, 1.9, CREAM, [45.85, 12.93, 37.1 + i * 2.2], 8)); }
    const flowers = [];
    for (const [x, z] of [[49, 37.5], [55.5, 37.5], [55.5, 43.5], [49, 43.5]]) {
      const petals = [], core = new THREE.MeshStandardMaterial({ color: '#e0a23a', metalness: 0.4, roughness: 0.3, emissive: lin('#ffb030'), emissiveIntensity: 0.25, side: THREE.DoubleSide });
      const base = solid([put(paint(new THREE.RingGeometry(0.88, 1.02, 8), CREAM), [x, 12.0, z], [-Math.PI / 2, 0, Math.PI / 8]), put(paint(new THREE.RingGeometry(1.08, 1.16, 32), OCHRE), [x, 12.0, z], [-Math.PI / 2, 0, 0])], M.glaze(), false); group.add(base);
      const s = new THREE.Shape(); s.moveTo(0.2, 0); s.lineTo(0.52, 0.19); s.lineTo(0.86, 0); s.lineTo(0.52, -0.19);
      for (let i = 0; i < 8; i++) petals.push(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(-0.2, 0, 0).rotateZ(i % 2 ? 0.75 : 0.45).translate(0.2, 0, 0).rotateY(i * TAU / 8));
      const bloomO = new THREE.Mesh(mergeGeometries(petals), core); bloomO.position.set(x, 12.01, z); group.add(bloomO);
      flowers.push({ bloomO, core, k: 0 });
    }
    const floorStars = spread(); group.add(floorStars);
    const moonFloor = moonlight(); group.add(moonFloor); state.moonFloor = moonFloor.material.uniforms.n;
    // 南の口をふさぐ透かし扉
    const door = new THREE.Group(), dq = new THREE.PlaneGeometry(2.8, 1.5), du = dq.attributes.uv; for (let i = 0; i < 4; i++) du.setXY(i, du.getX(i) * 1.4, du.getY(i) * 0.75);
    const dm = new THREE.Mesh(dq, M.jali()); dm.position.y = 0.75; door.add(dm, solid([block(3.0, 0.14, 0.16, '#d8a850', [0, 1.55, 0])], M.glaze())); door.position.set(52.5, 11.98, 46.02); group.add(door);
    for (const x of [51, 54]) paintList.push(pole(0.16, 0.19, 2.4, CREAM, [x, 13.18, 46], 10), ball(0.24, '#d8a850', [x, 14.5, 46]));
    // 9 鍾乳石の塔の間。西の高い壁はタイルの腰と尖りアーチの透かし窓
    {
      const tile = zellige('dado', CREAM, [BLUE, TURQ, GREEN, OCHRE], '#fffaf0', '#8a2f22'); tile.repeat.set(5, 1.5);
      const dado = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.7).rotateY(Math.PI / 2), phys({ map: tile, roughness: 0.2, clearcoat: 0.8 })); dado.position.set(50.02, 15.2, 55.5); group.add(dado);
      const n0 = niche(), rims = [], lights = [];
      const win = new THREE.Shape(); win.moveTo(-0.45, 0); for (let k = 0; k <= 16; k++) { const u = k / 8 - 1; win.lineTo(u * 0.45, 1.6 + arch(u) * 0.8); } win.lineTo(0.45, 0);
      for (let i = 0; i < 6; i++) {
        const z = 51.9 + i * 1.45;
        rims.push({ p: [50.06, 17.1 + 1.6, z], r: [0, Math.PI / 2, 0], s: [1, 0.9, 0.12] });
        lights.push(new THREE.ShapeGeometry(win).rotateY(Math.PI / 2).translate(50.04, 17.1, z));
      }
      state.wall = new THREE.MeshBasicMaterial({ color: '#2a4a8a' });
      group.add(many(n0.rim, M.gold(), rims), new THREE.Mesh(mergeGeometries(lights), state.wall));
      paintList.push(block(0.5, 0.2, 9.2, '#d8a850', [50.1, 16.7, 55.5]), block(0.5, 0.28, 9.2, '#d8a850', [50.1, 21.75, 55.5]), block(0.3, 0.2, 9.2, '#d8a850', [50.05, 13.75, 55.5]));
    }
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; glazeList.push(pole(0.05, 0.05, 0.02, '#ffd46a', [52.5 + Math.cos(a) * 1.35, 13.4, 55.5 + Math.sin(a) * 1.35], 8)); }
    { const s = new THREE.Shape(); star(0, 0, 8, 1.2, 1.2 * IN8).forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); const hole = new THREE.Path(); star(0, 0, 8, 0.8, 0.8 * IN8, Math.PI / 8).forEach(([x, y], i) => hole[i ? 'lineTo' : 'moveTo'](x, y)); s.holes.push(hole); glazeList.push(put(paint(new THREE.ShapeGeometry(s), '#ffd46a'), [52.5, 13.395, 55.5], [-Math.PI / 2, 0, 0])); }
    const lift = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 8), new THREE.MeshStandardMaterial({ color: '#201808', emissive: lin('#ffd46a'), emissiveIntensity: 2.2 })); lift.rotation.x = Math.PI / 2; group.add(lift);
    // 10 月の間。北と西の透かし窓
    for (let i = 0; i < 4; i++) { jali(1.6, i === 1 || i === 2 ? 3.6 : 2.8, 43.8 + i * 1.75, 21.8, 50.9); paintList.push(pole(0.11, 0.11, 3.4, CREAM, [42.95 + i * 1.75, 23.5, 50.9], 8), ball(0.18, '#d8a850', [42.95 + i * 1.75, 25.3, 50.9])); }
    for (let i = 0; i < 5; i++) { jali(1.6, i === 2 ? 3.6 : 2.6, 42.9, 21.8, 51.9 + i * 1.75, Math.PI / 2); paintList.push(pole(0.11, 0.11, 3.2, CREAM, [42.9, 23.4, 51 + i * 1.75], 8), ball(0.18, '#d8a850', [42.9, 25.1, 51 + i * 1.75])); }
    brick(7.6, 7.6, 0.5, 46.5, 13.4, 60.1);
    // 11 月の間の足元。段の城壁と角の塔で箱の角を隠し、南の段の池に映す
    for (const [x0, x1, z0, z1, top] of [[39, 51.5, 60.3, 71, 18.2], [37, 53, 71, 73.5, 14.5], [39, 42.8, 50.8, 60.3, 17.4], [36, 39, 51, 71, 13.6]]) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      brick(x1 - x0, top - 2, z1 - z0, cx, 2, cz);
      paintList.push(block(x1 - x0 + 0.2, 0.16, z1 - z0 + 0.2, CREAM, [cx, top - 0.085, cz]), block(x1 - x0 - 0.3, 0.02, z1 - z0 - 0.3, '#3f7a42', [cx, top - 0.01, cz]));
      for (let x = x0 + 0.3; x < x1; x += 0.9) paintList.push(block(0.4, 0.45, 0.25, CLAY, [x, top + 0.2, z1 - 0.1]));
    }
    for (const [x, z, y] of [[39.8, 61.5, 18.2], [39.8, 64, 18.2], [39.8, 66.5, 18.2], [39.8, 69, 18.2], [41, 52, 17.4], [40.6, 57.4, 17.4], [37.4, 53, 13.6], [37.4, 58, 13.6], [37.4, 63, 13.6], [37.4, 68, 13.6]]) cypress(x, y - 0.1, z, 1.7 + r() * 1.5, paintList);
    for (const [x, z, y] of [[41.4, 54.6, 17.4], [40, 59, 17.4], [44, 72.2, 14.5], [48, 72.2, 14.5], [52, 72.2, 14.5], [39, 72.2, 14.5]]) orange(x, y - 0.15, z, paintList, r);
    const towers = [];
    for (const [x, z, top] of [[42.5, 50.5, 24.6], [42.5, 60.6, 23], [50.5, 60.6, 23]]) {
      brick(1.5, top - 2, 1.5, x, 2, z);
      towers.push(block(1.8, 0.18, 1.8, CREAM, [x, top, z]), put(paint(new THREE.ConeGeometry(1.25, 0.8, 4), CLAY), [x, top + 0.5, z], [0, Math.PI / 4, 0]), ball(0.14, '#f2c460', [x, top + 1.05, z]));
    }
    const P = 18.23, image = [...towers, block(7, 3.6, 0.1, '#b85434', [46.5, P + 1.8, 60.4]), block(7.2, 0.3, 0.12, '#f2c460', [46.5, P + 3.55, 60.42])];
    for (const [x, , top] of [[42.5, 0, 23], [50.5, 0, 23]]) image.push(block(1.5, top - P, 1.5, '#a84a2e', [x, (top + P) / 2, 60.6]));
    const panes = [], arched = new THREE.Shape(); arched.moveTo(-0.34, 0); for (let k = 0; k <= 12; k++) { const u = k / 6 - 1; arched.lineTo(u * 0.34, 1.1 + arch(u) * 0.55); } arched.lineTo(0.34, 0);
    for (let i = 0; i < 5; i++) { const x = 43.9 + i * 1.3; panes.push(new THREE.ShapeGeometry(arched).translate(x, 19.1, 60.47)); image.push(put(paint(new THREE.ShapeGeometry(arched), '#ffd070'), [x, 19.1, 60.47])); }
    for (let i = 0; i < 12; i++) image.push(block(0.12, 2.8, 0.06, '#f6ecd4', [43.3 + i * 0.58, 23.2, 60.3]));
    state.lit = new THREE.MeshBasicMaterial({ color: '#7a5a3a' });
    group.add(new THREE.Mesh(mergeGeometries(panes), state.lit), solid(towers, M.glaze()));
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 10).rotateX(-Math.PI / 2), phys({ color: '#16426a', roughness: 0.06, clearcoat: 1 })); pond.position.set(46.1, P, 65.6); group.add(pond);
    group.add(mirrored(image, P, [41, 51.2, 60.6, 70.6], 0.8));
    const moonIn = fx(new THREE.Mesh(new THREE.CircleGeometry(0.7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c8', transparent: true, opacity: 0, depthWrite: false }))); moonIn.position.set(43, P + 0.02, 67.5); group.add(moonIn); state.moonIn = moonIn.material;
    for (const [x, z] of [[41, 65.6], [51.2, 65.6], [46.1, 60.6], [46.1, 70.6]]) paintList.push(block(x === 46.1 ? 10.5 : 0.25, 0.22, x === 46.1 ? 0.25 : 10.2, CREAM, [x, P + 0.1, z]));

    // 段々の庭、城壁、谷の町
    const yard = gardens(kit, cells, ground, (x, z) => (x > 22.5 && x < 44 && z > 16 && z < 36.5) || (x > 34 && x < 55 && z > 49 && z < 75));
    hills.plan.value = yard.plan;
    // 夜、丘の窓あかり
    const lampsM = new THREE.MeshBasicMaterial({ color: '#ffc466', transparent: true, opacity: 0, depthWrite: false, fog: false }), dots = [];
    yard.lamps.forEach((p) => dots.push({ p, s: 1.4 + r() * 1.1 }));
    const glows = fx(many(new THREE.OctahedronGeometry(0.11), lampsM, dots)); group.add(glows); state.lamps = lampsM;

    // 人と猫とかめ
    const gardener = person('#e8e0cc'); gardener.g.position.set(15.7, 8.2, 19.2); gardener.g.rotation.y = -0.5; group.add(gardener.g);
    paintList.push(block(1.3, 3, 1.3, '#d8c49a', [15.7, 6.7, 19.2]));
    const water2 = person('#8ab0d8'); water2.g.position.set(35.6, 10.98, 41.7); water2.g.rotation.y = 0.9; group.add(water2.g);
    const k1 = cat(); k1.g.position.set(19, 11.0, 8); group.add(k1.g);
    const turtle = new THREE.Group(); turtle.add(solid([put(paint(new THREE.SphereGeometry(0.36, 8, 5, 0, TAU, 0, Math.PI / 2), '#2f7a5c'), [0, 0.08, 0], [0, 0, 0], [1, 0.75, 1]), put(paint(new THREE.CircleGeometry(0.17, 8), OCHRE), [0, 0.36, 0], [-Math.PI / 2, 0, 0]), ball(0.11, '#8fae5a', [0.42, 0.12, 0]), ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => ball(0.08, '#8fae5a', [a * 0.24, 0.05, b * 0.27]))], M.glaze())); group.add(turtle);
    paintList.push(block(1.9, 0.5, 0.5, CREAM, [9.2, 9.2, 19.5]));
    // つばめ
    const swallowG = mergeGeometries([paint(new THREE.ConeGeometry(0.07, 0.42, 6), NIGHT).rotateX(Math.PI / 2), block(0.34, 0.02, 0.13, NIGHT, [-0.19, 0, 0.02], [0, -0.35, 0]), block(0.34, 0.02, 0.13, NIGHT, [0.19, 0, 0.02], [0, 0.35, 0])]);
    const swallows = new THREE.InstancedMesh(swallowG, M.paint(), 9); swallows.frustumCulled = false; group.add(swallows);

    group.add(solid(paintList, M.paint()), solid(glazeList, M.glaze()), solid(brickList, M.brick()), solid(jaliList, M.jali()));

    // 遠景
    const far = new THREE.Group(); fixed.add(far); anim.push(() => far.position.copy(fixed.position).negate()); // 空と山は球についてくる
    const sky = fx(new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), skyMat())); sky.renderOrder = -30; sky.frustumCulled = false; far.add(sky);
    const l1 = farLayer(0.56, 1, 150, 1000, sierra, -22), l2 = farLayer(0.45, 0.84, 450, 1150, town, -20); far.add(l1.o, l2.o);
    const moon = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), moonMat())); moon.renderOrder = -21; moon.frustumCulled = false; far.add(moon);
    state.sky = sky.material; state.far = [l1, l2]; state.farObj = [l1.o, l2.o]; state.moon = moon; state.base = kit.base; state.decor = group; state.trim = kit.base.children.filter((o) => o.isInstancedMesh && o.userData.modern).map((o) => ({ o, n: o.count })); state.dome = muqarnas(); group.add(state.dome); state.p = 0; state.top = 0; state.up = 0; state.hidden = null;
    const spark = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: once('spark', () => canvasTex(256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,240,1)'); q.addColorStop(0.18, 'rgba(255,220,130,.55)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); poly(g, star(128, 128, 8, 126, 9), 'rgba(255,246,210,.8)'); })), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }))); spark.renderOrder = 5; spark.visible = false; group.add(spark); state.spark = spark;

    let t0 = 0;
    anim.push((t, w) => {
      const dt = Math.min(0.1, Math.max(0, t - t0)); t0 = t; clock.value = t; state.w = w;
      const b = w.ball, A = w.al;
      ripplePic().offset.set((t * 0.16) % 1, 0); shine.material.map.offset.set((t * 0.02) % 1, (t * 0.035) % 1);
      const inPool = b.x > 25 && b.x < 41 && b.z > 20 && b.z < 34.5 && b.y > 10.6;
      ghost.visible = inPool; ghost.position.set(b.x, POOL * 2 - b.y, b.z);
      const near = Math.hypot(b.x - 36.6, b.z - 30.6) < 4.2, hop = near ? Math.max(0, Math.sin(t * 4.5)) : 0; frog.position.y = POOL + 0.06 + hop * 0.9; frog.rotation.y = Math.atan2(-(b.z - 30.6), b.x - 36.6);
      const u = (t * 0.035) % 2, v = u < 1 ? u : 2 - u; turtle.position.set(8.4 + v * 1.6, 9.45, 19.5); turtle.rotation.y = u < 1 ? 0 : Math.PI;
      const wake = Math.hypot(b.x - 19, b.z - 8) < 9; k1.eyes.scale.y = wake ? 1 : 0.15; k1.eyes.position.y = wake ? 0 : 0.29; k1.tail.rotation.y = Math.sin(t * (wake ? 7 : 1.3)) * 0.5;
      gardener.can.rotation.z = -0.35 - Math.max(0, Math.sin(t * 1.4)) * 0.4; water2.can.rotation.z = -0.2 + Math.sin(t * 1.1) * 0.25;
      for (let i = 0; i < 9; i++) { const a = t * (0.55 + (i % 3) * 0.08) + i * 0.7, R = 4 + (i % 4) * 1.3, x = 14 + Math.cos(a) * R + (i > 5 ? 22 : 0), z = 21 + Math.sin(a) * R * 0.7 + (i > 5 ? 8 : 0), y = 13 + Math.sin(a * 2 + i) * 1.1 + (i % 3) * 0.6; swallows.setMatrixAt(i, place([x, y, z], [Math.sin(a * 3) * 0.2, -a, Math.sin(t * 9 + i) * 0.4], 1.15)); }
      swallows.instanceMatrix.needsUpdate = true;
      const riding = A?.ride?.name;
      for (let i = 0; i < 90; i++) {
        const q = (i / 90 + t * 0.9) % 1;
        let p;
        if (riding === 'jet' || (A && t - (state.jetAt || -9) < 0.9)) p = [40.4 + 7.1 * q + Math.sin(i * 7.3) * 0.16, 11.1 + q + 16 * q * (1 - q) * 0.92, 40 + Math.cos(i * 5.1) * 0.16];
        else { const a = i * 2.4; p = [40.4 + Math.cos(a) * 0.42 * q, 11.05 + q * (1 - q) * 3.6, 40 + Math.sin(a) * 0.42 * q]; }
        jet.setMatrixAt(i, place(p, null, 1 - q * 0.45));
      }
      if (riding === 'jet') state.jetAt = t;
      jet.instanceMatrix.needsUpdate = true;
      flowers.forEach((f, i) => { const on = A?.lit[i] ? 1 : 0; f.k += (on - f.k) * Math.min(1, dt * 5); f.bloomO.scale.y = 0.05 + f.k * 0.95; f.core.emissiveIntensity = 0.2 + f.k * 1.8 + (on ? 0 : 0.25 * Math.max(0, Math.sin(t * 3 + i * 1.5))); });
      const open = A?.lit.every(Boolean); door.scale.y += ((open ? 0.02 : 1) - door.scale.y) * Math.min(1, dt * 3); door.visible = door.scale.y > 0.05;
      const onHall = b.x > 45.8 && b.x < 58.2 && b.z > 34.8 && b.z < 46.6 && b.y > 11.5 && b.y < 13 && !riding;
      floorStars.material.uniforms.c.value.set(b.x, b.z); floorStars.material.uniforms.t.value = t;
      const u2 = floorStars.material.uniforms.k; u2.value += ((onHall ? 1 : 0) - u2.value) * Math.min(1, dt * 1.2); floorStars.visible = u2.value > 0.02;
      lift.position.set(52.5, 13.5 + ((t * 0.8) % 1) * 1.6, 55.5); lift.scale.setScalar(1 - ((t * 0.8) % 1) * 0.6); lift.visible = !riding;
      state.onHall = onHall; state.ride = riding;
      state.dt = dt;
    });
  },
  mood: (() => {
    const C = (...a) => a.map((c) => lin(c));
    const SUN = C('#fff6e6', '#ffc070', '#9aa6ff', '#b8ccff'), POW = [3.1, 2.8, 1.6, 1.7], ENV = [0.68, 0.6, 0.5, 0.42], TOP = C('#3f86d0', '#5a6ab8', '#252c74', '#0c1440'), LOW = C('#e9f0ee', '#ffc47a', '#b86a8c', '#2c3c7e'), HAZE = C('#d8e6ee', '#f0b47c', '#4a478c', '#1c2a5c'), TINT = C('#ffffff', '#ffc898', '#8a78b8', '#6a70b0'), GLOW = [0.24, 0.34, 0.45, 0.55];
    const SKYWIN = C('#2a4a8a', '#c8783c', '#e8a850', '#ffd890');
    const c = new THREE.Color(), dir = new THREE.Vector3(), HOME = new THREE.Vector3(1, 0.98, 1).normalize(), OVER = new THREE.Vector3(0.11, 1, 0.11).normalize(), UNDER = new THREE.Vector3(0.22, -1, 0.22).normalize(), BOW = new THREE.Vector3(1, 0.5, 1).normalize(), CLOSE = new THREE.Vector3(1, 0.6, 1).normalize(), at = new THREE.Vector3(), look = new THREE.Vector3(), aim = new THREE.Vector3();
    let d0 = 0, dSet = -1, near = 0;
    const lerp = (list, p) => { const i = Math.min(2, Math.floor(p)); return c.copy(list[i]).lerp(list[i + 1], p - i); };
    const num = (list, p) => { const i = Math.min(2, Math.floor(p)); return list[i] + (list[i + 1] - list[i]) * (p - i); };
    return (t, w, { sun, rim, haze, bloom, scene, camera, ball: ballMesh }) => {
      const dt = state.dt || 0.016, i = w.checkIndex ?? -1;
      const want = i < 2 ? 0 : [0.45, 1, 1.45, 2, 2.4, 3][Math.min(5, i - 2)];
      state.p += Math.abs(want - state.p) > 1.2 ? want - state.p : (want - state.p) * Math.min(1, dt * 1.5);
      const p = Math.min(2.999, Math.max(0, state.p)), night = ease(1.3, 2.4, p);
      sun.color.copy(lerp(SUN, p)); sun.intensity = num(POW, p); if (scene) scene.environmentIntensity = num(ENV, p);
      if (rim) rim.intensity = 1.5 + night; haze.color.copy(lerp(HAZE, p)); mist.value.copy(haze.color); if (bloom) bloom.strength = num(GLOW, p);
      if (state.sky) {
        state.sky.uniforms.top.value.copy(lerp(TOP, p)); state.sky.uniforms.low.value.copy(lerp(LOW, p)); state.sky.uniforms.n.value = night;
        for (const f of state.far) { f.m.uniforms.tint.value.copy(lerp(TINT, p)); f.m.uniforms.k.value = night; }
        state.moon.visible = p > 1.6 && state.up < 0.3;
      }
      if (state.lamps) state.lamps.opacity = night;
      if (state.moonFloor) state.moonFloor.value = night;
      if (state.lit) state.lit.color.setRGB(0.18 + night * 0.82, 0.1 + night * 0.52, 0.05 + night * 0.17);
      if (state.moonIn) state.moonIn.opacity = night * 0.75;
      M.jali().emissiveIntensity = 0.05 + night * 0.28; M.leaf().emissiveIntensity = 0.1 + night * 0.55;
      state.up += ((state.ride === 'dome' ? 1 : 0) - state.up) * Math.min(1, dt * (state.ride === 'dome' ? 2.2 : 3));
      state.top += ((state.onHall ? 1 : 0) - state.top) * Math.min(1, dt * 1.4);
      const k = ease(0, 1, state.up), o = ease(0, 1, state.top);
      state.bow += ((w.done ? 1 : 0) - state.bow) * Math.min(1, dt * 1.5);
      const b = ballMesh.position, inCourt = !state.ride && b.x > 34.5 && b.x < 43.5 && b.z > 34.6 && b.z < 43.5 && b.y > 10.8 && b.y < 12.6;
      near += ((inCourt ? 1 : 0) - near) * Math.min(1, dt * 1.6);
      const l = ease(0, 1, near);
      dir.copy(HOME).lerp(CLOSE, l).normalize().lerp(OVER, o).normalize().lerp(UNDER, k).normalize().lerp(BOW, state.bow).normalize();
      state.wall?.color.copy(lerp(SKYWIN, p));
      // 距離は、本体が置き直した値を基にして毎回掛け直す
      const len = camera.position.distanceTo(look); if (Math.abs(len - dSet) > 1e-3) d0 = camera.position.length();
      look.set(0, 0, 0);
      const parent = ballMesh.parent;
      if (parent) {
        parent.updateWorldMatrix(true, false);
        parent.localToWorld(at.copy(b));
        if (l > 0.001) look.add(parent.localToWorld(aim.set(37.4, 12.6, 39)).sub(at).multiplyScalar(0.62 * l));
        if (state.bow > 0.001) look.add(parent.localToWorld(aim.set(47, 19.6, 61)).sub(at).multiplyScalar(0.8 * state.bow));
      }
      dSet = d0 * (1 - 0.49 * l);
      camera.position.copy(dir).multiplyScalar(dSet).add(look); camera.lookAt(look);
      // 見上げる間は、床と丘を隠して丸天井だけにする
      const inside = state.up > 0.32;
      if (inside && !state.hidden) { state.hidden = [...state.base.children.filter((q) => q !== state.decor), ...state.decor.children.filter((q) => q !== state.dome && q !== state.spark)].filter((q) => q.visible); for (const q of state.hidden) q.visible = false; }
      else if (!inside && state.hidden) { for (const q of state.hidden) q.visible = true; state.hidden = null; }
      for (const q of state.trim) q.o.count = inside ? 0 : q.n;
      state.dome.visible = inside; state.spark.visible = inside && state.ride === 'dome';
      for (const q of state.farObj || []) q.visible = !inside;
      if (inside) { state.spark.position.copy(ballMesh.position); state.spark.quaternion.copy(camera.quaternion); state.spark.scale.setScalar(0.8 + 0.25 * Math.sin(t * 8)); }
    };
  })(),
};
