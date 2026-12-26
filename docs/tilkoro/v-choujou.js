// 「のろしの長い壁」の見た目。海の春から砂漠の朝まで、長城の上を季節と時刻がめぐる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -8, SEA = -1.3, W = 1536, H = 1024, HOR = 400;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const once = (make) => { let v; return () => (v ||= make()); };
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
const fx = (o) => { o.userData.fx = true; return o; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const BOX = new THREE.BoxGeometry(1, 1, 1);
const box = (w, h, d, m, x, y, z) => { const o = mesh(BOX, m, x, y, z); o.scale.set(w, h, d); return o; };
const lump = (seed, detail = 1) => {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, r = rng(seed), memo = {};
  for (let i = 0; i < p.count; i++) { const v = V3().fromBufferAttribute(p, i), k = memo[v.toArray().map((q) => q.toFixed(3))] ||= 0.82 + r() * 0.36; p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  g.computeVertexNormals(); return g;
};
// 同じ形をたくさん置く。items は { p, s, e, c }
function many(geo, mat, items, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, items.length), o = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((q, i) => {
    o.position.set(...q.p); o.rotation.set(...(q.e || [0, 0, 0])); Array.isArray(q.s) ? o.scale.set(...q.s) : o.scale.setScalar(q.s ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    if (q.c) im.setColorAt(i, c.set(q.c));
  });
  im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; return im;
}
const tube = (pts, r, m, seg = 16) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, 6), m);
const glowTex = once(() => canvasTex(128, (g, s) => { const k = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.35, 'rgba(255,255,255,.4)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); }));
const glow = (color, size, opacity = 1) => {
  const s = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })));
  s.scale.setScalar(size); return s;
};

// ---- 石の肌。色は頂点色で付けるので明るめに描く ----
const speck = (g, s, r, n, cols, rx, ry) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * rx, 1 + r() * ry, r() * 3, 0, TAU); g.fill(); } };
function blocks(g, s, r, rows, cols, gap, joint, tone, round) {
  g.fillStyle = joint; g.fillRect(0, 0, s, s);
  const h = s / rows, w = s / cols;
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
    const l = tone[0] + Math.floor(r() * tone[1]), x = i * w + (j % 2) * w / 2 + gap, y = j * h + gap;
    g.fillStyle = `rgb(${l},${l - 4},${l - 12})`; g.beginPath(); g.roundRect(x, y, w - gap * 2, h - gap * 2, round); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + round, y, w - gap * 2 - round * 2, 3);
    if (x + w > s) { g.fillStyle = `rgb(${l},${l - 4},${l - 12})`; g.beginPath(); g.roundRect(x - s, y, w - gap * 2, h - gap * 2, round); g.fill(); }
  }
}
const paving = (seed, draw) => once(() => canvasTex(512, (g, s) => draw(g, s, rng(seed))));
const TEX = {
  sea: paving(3, (g, s, r) => { blocks(g, s, r, 7, 6, 4, '#5c6a6c', [200, 44], 26); speck(g, s, r, 120, ['rgba(70,140,120,.3)', 'rgba(255,255,255,.45)'], 22, 12); }),
  cut: paving(5, (g, s, r) => { blocks(g, s, r, 6, 4, 3, '#6c665e', [206, 40], 6); speck(g, s, r, 1800, ['rgba(70,60,50,.25)', 'rgba(255,250,235,.4)'], 4, 3); speck(g, s, r, 40, ['rgba(110,140,60,.35)'], 24, 14); }),
  brick: paving(7, (g, s, r) => { blocks(g, s, r, 12, 6, 2.5, '#8a7a6a', [188, 56], 3); speck(g, s, r, 900, ['rgba(80,40,30,.25)', 'rgba(255,240,220,.3)'], 7, 4); }),
  wet: paving(9, (g, s, r) => { blocks(g, s, r, 6, 4, 3, '#3c4c56', [170, 40], 8); speck(g, s, r, 70, ['rgba(255,255,255,.55)', 'rgba(80,130,180,.35)'], 60, 14); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 20, 4 + r() * 10, 0, 0, TAU); g.stroke(); } }),
  root: paving(11, (g, s, r) => { blocks(g, s, r, 6, 4, 5, '#4c4430', [190, 56], 12); speck(g, s, r, 70, ['rgba(96,120,40,.55)', 'rgba(140,130,40,.4)'], 30, 18); speck(g, s, r, 140, ['#c8401c', '#e8781c', '#e8b030'], 9, 6); }),
  snow: paving(13, (g, s, r) => { blocks(g, s, r, 6, 4, 3, '#8c94a8', [218, 30], 8); speck(g, s, r, 130, ['rgba(255,255,255,.95)', 'rgba(236,244,255,.9)'], 46, 24); speck(g, s, r, 500, ['rgba(120,150,210,.25)', '#ffffff'], 3, 3); }),
  earth: paving(15, (g, s, r) => { g.fillStyle = '#e0d0b0'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 28) { g.fillStyle = `rgba(150,100,50,${0.18 + r() * 0.22})`; g.fillRect(0, y, s, 4 + r() * 5); } speck(g, s, r, 2600, ['rgba(120,80,40,.3)', 'rgba(255,240,200,.45)'], 4, 3); speck(g, s, r, 24, ['rgba(120,90,50,.3)'], 26, 10); }),
  wood: paving(17, (g, s, r) => { g.fillStyle = '#d0b890'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 64) { g.fillStyle = 'rgba(70,40,20,.7)'; g.fillRect(x, 0, 5, s); } for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,55,25,.3)' : 'rgba(255,230,190,.3)'; g.fillRect(r() * s, r() * s, 2, 20 + r() * 80); } }),
};

// 床の名前と skin ごとの、色と肌
const LOOK = {
  main: ['#9c9484', 'cut'], tower: ['#aa9e88', 'brick'], station: ['#99958c', 'cut'], parlor: ['#64524e', 'wood'], lawn: ['#b08c64', 'root'], court: ['#a87c4c', 'earth'],
  spring: ['#aca894', 'sea'], wet: ['#7c8a94', 'wet'], snow: ['#b4c0dc', 'snow'], earth: ['#cc9450', 'earth'],
};
const FLOOR = Object.fromEntries(Object.entries(LOOK).map(([k, [c]]) => [k, [c, '#' + new THREE.Color(c).offsetHSL(0, 0, -0.035).getHexString()]]));
const SIDE = { main: ['#9a9284', 'cut'], tower: ['#a89078', 'brick'], station: ['#948e84', 'cut'], parlor: ['#7a6456', 'brick'], lawn: ['#94806a', 'root'], court: ['#d0964e', 'earth'], spring: ['#8c9490', 'sea'], wet: ['#68767e', 'wet'], snow: ['#8c90a8', 'cut'], earth: ['#cc9450', 'earth'] };
// 曲面の床は頂点色が白なので、ここで色を付ける。縁は少し暗くする
const tint = new THREE.Color();
const bed = (s, u, v) => tint.set(LOOK[s.skin || s.mat]?.[0] || LOOK.main[0]).offsetHSL(0, 0, (Math.abs(v - 0.5) > 0.33 ? -0.07 : 0) + (hash(Math.round(u * 60), Math.round(v * 3)) - 0.5) * 0.05);
const mats = {};
const mat = (k) => { const [, t] = LOOK[k] || LOOK.main; return mats[k] ||= std({ map: TEX[t](), bumpMap: TEX[t](), bumpScale: 2, vertexColors: true, roughness: k === 'wet' ? 0.25 : 0.85 }); };
const sides = {};
const side = (k) => { const [c, t] = SIDE[k] || SIDE.main; return sides[k] ||= std({ map: TEX[t](), bumpMap: TEX[t](), bumpScale: 3, color: c, side: THREE.DoubleSide }); };

// ---- 道の芯。地形の高さと季節は、いちばん近い芯から決める ----
const SPRING = 0, HILL = 1, SUMMER = 2, AUTUMN = 3, SNOW = 4, NIGHT = 5, DESERT = 6;
const CHAIN = [[-58, 16, -47], [-55, 15, -60], [-64, 17, -72], [-50, 16, -83], [-60, 19, -96], [-44, 18, -107], [-54, 21, -121], [-37, 20, -133], [-47, 23, -148]];
const SPINE = [];
const spine = (season, off, ...pts) => { for (let i = 1; i < pts.length; i++) SPINE.push({ a: pts[i - 1], b: pts[i], season, off }); };
spine(SPRING, 2.4, [35, 0, 33], [30, 0, 32.5], [25, 0.3, 32.4], [20.6, 1.3, 30]);
spine(HILL, 2.6, [20.6, 1.3, 30], [18, 2.3, 25.6], [18, 3.4, 21], [15.8, 4.4, 17], [11.8, 5, 15.4], [2, 5, 15.5]);
spine(SUMMER, 2.8, [2, 5, 15.5], [-6, 5, 16]);
spine(SUMMER, 3.4, [-6, 11, 15], [-6, 11, 9]);
spine(SUMMER, 7.5, [-6, 11, 9], [-6.1, 10.7, 4.2], [-7.6, 10.2, -0.4], [-11.2, 10, -4], [-15.8, 10.5, -6], [-20, 11, -7]);
spine(AUTUMN, 3, [-20, 11, -7], [-34, 11, -7], [-34, 11, -16]);
spine(AUTUMN, 7, [-34, 11, -16], [-34, 11.5, -21]);
spine(SNOW, 3, [-34, 12, -21], [-34, 12, -25], [-39, 12, -25]);
spine(SNOW, 4.6, [-39, 12, -25], [-43.6, 12.6, -25.8], [-47, 12.4, -29.5], [-46.4, 13.2, -34.5], [-47.2, 13.6, -38.4], [-52, 14, -40]);
spine(NIGHT, 4, [-52, 14, -40], [-58, 14, -41]);
spine(NIGHT, 3.4, [-58, 18, -42], [-58.5, 18, -48]);
spine(DESERT, 4, [-59, 18, -49], [-59.2, 16.6, -54.6], [-61.8, 15.2, -59.8], [-67, 13.8, -62.8], [-73, 12.3, -62.6], [-79, 11, -64.8], [-85, 10.6, -68], [-92, 10.6, -68.5]);
for (let i = 1; i < CHAIN.length; i++) SPINE.push({ a: CHAIN[i - 1], b: CHAIN[i], season: NIGHT, off: 2.2, far: true });

const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
function near(x, z) {
  let best = null, cap = 1e9;
  for (const s of SPINE) {
    const [ax, ay, az] = s.a, [bx, by, bz] = s.b, dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
    const px = ax + dx * k, pz = az + dz * k, py = ay + (by - ay) * k, d = Math.hypot(x - px, z - pz), front = x + z > px + pz;
    // 道の近くと手前側は、道より高くしない
    if (!s.far) cap = Math.min(cap, py - s.off + Math.max(0, d - 2.5) * (front ? 0.05 : 0.75));
    if (!best || d < best.d) best = { d, y: py, season: s.season, off: s.off, front, px, pz };
  }
  best.cap = cap; return best;
}
function height(x, z, n = near(x, z)) {
  const far = Math.max(0, n.d - 2.5), rough = (noise(x * 0.11, z * 0.11) - 0.5) * 5 + (noise(x * 0.31, z * 0.31) - 0.5) * 1.6;
  // 昼の 3 場面は後ろを深く落として、遠い尾根を見せる
  const open = n.season === SUMMER || n.season === AUTUMN || n.season === SNOW;
  let h = n.y - n.off - far * (n.front ? 0.6 : open ? 0.45 : 0.22) + rough * Math.min(1, far / 4);
  h -= Math.pow(1 - Math.abs(noise(x * 0.13 + 3, z * 0.13) * 2 - 1), 5) * 2.6 * smooth((n.d - 4) / 5);
  if (!n.front) h += smooth((n.d - 9) / 12) * Math.pow(noise(x * 0.07 + 9, z * 0.07), 2) * (open ? 6 : 20);
  if (n.season === DESERT) h = n.y - n.off - far * (n.front ? 0.45 : 0.1) + Math.sin(x * 0.45 + noise(x * 0.1, z * 0.1) * 6) * Math.min(1, far / 4) * 0.9 + rough * 0.3;
  h = Math.min(h, n.cap);
  const sea = smooth((x - 17) / 7) * smooth((z - 18) / 7);
  return Math.max(GROUND, h * (1 - sea) + -4 * sea);
}

const LAND = [
  ['#7cae54', '#98c468', '#8a9a78'], ['#5c9a44', '#80b450', '#7c8c6c'], ['#346c3c', '#4c8444', '#5c6c5c'], ['#b8641c', '#d89428', '#8c6448'],
  ['#e8eefc', '#ffffff', '#8c94b0'], ['#38505c', '#486454', '#5c6070'], ['#d8b080', '#ecd0a0', '#b07c58'],
];
let LANDMAT = null;
const NIGHTLAND = new THREE.Color('#566090'), DAYLAND = new THREE.Color('#ffffff');
const GRID = { x0: -140, z0: -175, step: 1.6, nx: 129, nz: 151, h: [] };
// 山肌の面の上の高さ。小物や砂はこれに合わせて置く
function gridH(x, z) {
  const { x0, z0, step, nx, nz, h } = GRID, fi = clamp((x - x0) / step / nx) * nx, fj = clamp((z - z0) / step / nz) * nz;
  const i = Math.min(nx - 1, Math.floor(fi)), j = Math.min(nz - 1, Math.floor(fj)), u = fi - i, v = fj - j, at = (a, b) => h[b * (nx + 1) + a];
  return u + v <= 1 ? at(i, j) + (at(i + 1, j) - at(i, j)) * u + (at(i, j + 1) - at(i, j)) * v : at(i + 1, j + 1) + (at(i, j + 1) - at(i + 1, j + 1)) * (1 - u) + (at(i + 1, j) - at(i + 1, j + 1)) * (1 - v);
}
// 草むら、土のむら、小石。白地に重ねて、面の角を目立たせない
const grain = once(() => {
  const t = canvasTex(256, (g, S) => {
    const q = rng(151); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {
      const x = q() * S, y = q() * S, w = 1.5 + q() * q() * 9, v = q() < 0.3 ? 255 : 150 + Math.floor(q() * 80);
      g.fillStyle = `rgba(${v},${v},${v},.55)`; g.beginPath(); g.ellipse(x, y, w, w * (0.25 + q() * 0.4), q() * 3, 0, TAU); g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});
const ROCK = ['#8c8880', '#7c786c', '#54645c', '#8c6854', '#8c90a8', '#4c5468', '#b07c58'];
function terrain(group) {
  const { x0, z0, step, nx, nz } = GRID;
  const P = [], C = [], U = [], I = [], c = new THREE.Color(), rock = new THREE.Color(), info = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, n = near(x, z), y = height(x, z, n);
    P.push(x, y, z); U.push(x / 9, z / 9); info.push(n); GRID.h.push(y);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; I.push(a, d, b, b, d, e); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
  const nor = G.attributes.normal;
  for (let k = 0; k < info.length; k++) {
    const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
    // 季節の境目はぎざぎざにする
    const season = near(x + (noise(x * 0.2, z * 0.2) - 0.5) * 9, z + (noise(x * 0.2 + 5, z * 0.2) - 0.5) * 9).season, col = LAND[season];
    c.set(col[0]).lerp(rock.set(col[1]), smooth((noise(x * 0.23, z * 0.23) - 0.35) * 3));
    // 急な斜面と、高さで縞になる岩の層。谷の筋は暗い
    const steep = smooth((0.86 - nor.getY(k)) * 5), layer = smooth(Math.sin(y * 2.1 + noise(x * 0.3, z * 0.3) * 4) * 1.6 - 0.5);
    if (season !== DESERT) c.lerp(rock.set(ROCK[season]), Math.max(steep, layer * 0.65) * (season === SNOW ? 0.8 : 1));
    const gully = Math.pow(1 - Math.abs(noise(x * 0.13 + 3, z * 0.13) * 2 - 1), 5);
    c.multiplyScalar(1 - gully * 0.45 + (noise(x * 0.7, z * 0.7) - 0.5) * 0.3);
    if (y < SEA + 0.6 && season <= HILL) c.set('#c8c0a0');
    C.push(c.r, c.g, c.b);
  }
  G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  LANDMAT = std({ vertexColors: true, map: grain() }); const m = mesh(G, LANDMAT); m.castShadow = false; group.add(m);
}

// ---- 房の葉、尾根の背の壁 ----
// 小さな葉を寄せた房。面の向きを外へそろえて、やわらかく光らせる
const tuft = once(() => {
  const P = [], N = [], q = rng(157);
  for (let i = 0; i < 11; i++) {
    const c = V3(q() - 0.5, q() - 0.5, q() - 0.5).normalize().multiplyScalar(0.4 + q() * 0.6);
    for (let k = 0; k < 3; k++) { const v = V3(q() - 0.5, q() - 0.5, q() - 0.5).normalize().multiplyScalar(0.56).add(c); P.push(v.x, v.y, v.z); const n = c.clone().add(V3(0, 0.6, 0)).normalize(); N.push(n.x, n.y, n.z); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
});
const leafMat = once(() => std({ side: THREE.DoubleSide }));
const LIT = V3(0.35, 0.8, 0.45).normalize();
// 頂点の色を持つ四角と箱を足していく。haze を混ぜて陰も焼き込む
function sheaf(haze = null, mix = 0) {
  const P = [], C = [], c = new THREE.Color();
  const tri = (a, b, d, col) => {
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); c.set(col);
    if (haze) c.multiplyScalar(0.62 + Math.max(0, n.dot(LIT)) * 0.55).lerp(haze, mix);
    for (const v of [a, b, d]) { P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
  };
  const quad = (a, b, d, e, col) => { tri(a, b, d, col); tri(a, d, e, col); };
  // 斜面は頂点ごとの色で、面の境目を出さない
  const tone = (col, n) => col.clone().multiplyScalar(0.3 + Math.max(0, n.dot(LIT)) * 0.95).lerp(haze, mix);
  const face = (a, b, d, ca, cb, cd) => { for (const [v, k] of [[a, ca], [b, cb], [d, cd]]) { P.push(v.x, v.y, v.z); C.push(k.r, k.g, k.b); } };
  const tree = (p, r, col) => {
    const top = p.clone().setY(p.y + r * 2.6), at = [0, 1, 2].map((i) => V3(p.x + Math.cos(i * 2.1) * r, p.y + r * 0.3, p.z + Math.sin(i * 2.1) * r));
    for (let i = 0; i < 3; i++) tri(at[(i + 1) % 3], at[i], top, col);
  };
  // 根元の中心 p から、幅 w、奥行 l、高さ h。u は長さの向き
  const block = (p, u, w, l, h, col, top = col) => {
    const s = V3(-u.z, 0, u.x).multiplyScalar(w / 2), t = u.clone().multiplyScalar(l / 2);
    const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => p.clone().addScaledVector(t, a).addScaledVector(s, b));
    const q = v.map((o) => o.clone().setY(o.y + h));
    for (let i = 0; i < 4; i++) quad(v[(i + 1) % 4], v[i], q[i], q[(i + 1) % 4], col);
    quad(q[0], q[3], q[2], q[1], top);
  };
  // 点を結んで登り下りする壁。胸壁と塔つき
  const wall = (pts, w, h, col, cap, every = 9) => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], u = b.clone().sub(a).setY(0).normalize(), s = V3(-u.z, 0, u.x).multiplyScalar(w / 2);
      const [a0, a1, b0, b1] = [a.clone().add(s), a.clone().sub(s), b.clone().add(s), b.clone().sub(s)];
      const up = (v, k) => v.clone().setY(v.y + k);
      for (const [x, y] of [[a0, b0], [b1, a1]]) quad(up(x, -1.2), up(y, -1.2), up(y, h), up(x, h), col);
      quad(up(a0, h), up(b0, h), up(b1, h), up(a1, h), cap);
      for (const o of [s, s.clone().negate()]) block(a.clone().lerp(b, 0.5).add(o).setY((a.y + b.y) / 2 + h), u, w * 0.22, w * 0.7, h * 0.34, col, cap);
      if (i % every === every >> 1) {
        const p = a.clone().setY(a.y - 1); block(p, u, w * 2.1, w * 2.1, h * 2.4 + 1, col, cap);
        block(p.clone().setY(p.y + h * 2.4 + 1), u, w * 2.5, w * 2.5, h * 0.3, col, cap);
        const top = p.clone().setY(p.y + h * 3.8 + 1), k = w * 1.3, base = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => V3(p.x + x * k, p.y + h * 2.7 + 1, p.z + z * k));
        for (let j = 0; j < 4; j++) tri(base[(j + 1) % 4], base[j], top, '#3c5864');
      }
    }
  };
  const geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  return { tri, quad, face, tone, tree, block, wall, geo };
}

// 幾重もの尖った尾根。背を壁が竜のように上り下りする。原点は玉の位置
const FAR = V3(-0.707, 0, -0.707), RSIDE = V3(0.707, 0, -0.707);
const RIDGES = [
  // 奥行、玉から見た背の高さ、霞の段、壁の幅
  [19, -10.5, 0, 0.55], [29, -9.5, 0, 0.6], [42, -8.5, 1, 0.75], [56, -7, 1, 0.9], [74, -5, 2, 1.1],
];
// 断面。背からの横の距離と下がり
const SLOPE = [[-9, -15], [-4, -6], [0, 0], [1.3, -1.4], [2.6, -3.2], [4.2, -5], [6, -8], [9, -15]];
function ridges(z) {
  return RIDGES.map(([dist, base, step, w], k) => {
    const [tint, mix] = z.haze[step], b = sheaf(new THREE.Color(tint), mix), q = rng(163 + k), rows = [], shade = [];
    for (let s = -64, i = 0; s <= 64; s += 1.8, i++) {
      const d = dist + Math.sin(s * 0.17 + k * 2.3) * 4.5 + Math.sin(s * 0.41 + k) * 1.6;
      const peak = Math.pow(1 - Math.abs(noise(s * 0.11 + k * 7.3, k * 3.1) * 2 - 1), 3) * 10 + noise(s * 0.31, k) * 2;
      const c = FAR.clone().multiplyScalar(d).addScaledVector(RSIDE, s).setY(base + peak - 3);
      rows.push(SLOPE.map(([u, v], j) => {
        // 細い谷は裾へ行くほど深く、斜めに下る
        const gully = j > 2 ? Math.pow(Math.abs(Math.sin((s + u * 0.8) * 0.62 + k)), 0.5) - 0.7 : 0;
        const jit = j === 2 || j === 0 || j === 7 ? 0 : gully * 2.2 + (q() - 0.5) * 0.7;
        return c.clone().addScaledVector(FAR, -u - (j === 2 ? 0 : (q() - 0.5) * 0.8)).setY(c.y + v + jit);
      }));
    }
    for (let i = 0; i < rows.length; i++) shade.push(SLOPE.map((_, j) => {
      const p = rows[i][j], along = rows[Math.min(rows.length - 1, i + 1)][j].clone().sub(rows[Math.max(0, i - 1)][j]), down = rows[i][Math.min(7, j + 1)].clone().sub(rows[i][Math.max(0, j - 1)]);
      const lit = along.cross(down).normalize(); if (lit.y < 0) lit.negate();
      const n = noise(p.x * 0.33 + p.y * 0.2, p.z * 0.33), band = Math.sin(p.y * 1.7 + noise(p.x * 0.2, p.z * 0.2) * 5);
      // 背は岩、中ほどは草と紅葉、裾は谷の色。ところどころに岩の層
      const col = new THREE.Color(z.col[j < 3 ? 0 : j < 5 ? 1 : 2]).lerp(new THREE.Color(z.col[j < 3 ? 1 : n < 0.5 ? 3 : 0]), smooth(Math.abs(n - 0.5) * 3));
      if (band > 0.75 && j > 1) col.lerp(new THREE.Color(z.col[0]), 0.6);
      // 尾根すじは明るく、谷は暗い
      if (j > 2) col.multiplyScalar(0.55 + Math.pow(Math.abs(Math.sin((i * 1.8 - 64 + SLOPE[j][0] * 0.8) * 0.62 + k)), 0.5) * 0.65);
      return b.tone(col, lit);
    }));
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < 7; j++) {
      const a = rows[i - 1][j], o = rows[i][j], p = rows[i][j + 1], e = rows[i - 1][j + 1];
      b.face(a, e, o, shade[i - 1][j], shade[i - 1][j + 1], shade[i][j]); b.face(o, e, p, shade[i][j], shade[i - 1][j + 1], shade[i][j + 1]);
    }
    // 斜面の木立
    for (let t = 0; t < 800 && step < 2; t++) {
      const i = 1 + Math.floor(q() * (rows.length - 2)), j = 2 + Math.floor(q() * 4), f = q(), g = q();
      const p = rows[i][j].clone().lerp(rows[i][j + 1], f).lerp(rows[i - 1][j].clone().lerp(rows[i - 1][j + 1], f), g);
      if (noise(p.x * 0.25, p.z * 0.25) < 0.45) continue;
      b.tree(p, 0.17 + q() * 0.2, z.tree[Math.floor(q() * z.tree.length)]);
    }
    b.wall(rows.map((r) => r[2].clone()), w, w * 1.15, z.wall, z.cap, 10);
    const m = new THREE.Mesh(b.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; return fx(m);
  });
}
// col は 背の岩、中ほど、裾、谷。haze は手前から奥へ 3 段の [色, 濃さ]
const VISTAS = [
  { season: SUMMER, at: [-9, -4], haze: [['#54707c', 0.04], ['#6c8498', 0.45], ['#98acbc', 0.76]], col: ['#606c68', '#2c6440', '#245034', '#142c2c'], tree: ['#102c20', '#245840', '#1c4434'], wall: '#8c8c88', cap: '#d0ccbc' },
  { season: AUTUMN, at: [-30, -11], haze: [['#c88c70', 0.02], ['#94789c', 0.46], ['#c4b4d0', 0.76]], col: ['#74584c', '#b85418', '#8c3818', '#34241c'], tree: ['#b8241c', '#e07814', '#e8a820', '#741c14', '#2c442c'], wall: '#9c8470', cap: '#e8cca0' },
  { season: SNOW, at: [-43, -30], haze: [['#a488b0', 0.02], ['#8478a8', 0.45], ['#d4a8b8', 0.72]], col: ['#f0f0ff', '#c4c8ec', '#6c70a0', '#303860'], tree: ['#1c3c48', '#2c4c58'], wall: '#6c5c74', cap: '#f0ecfc' },
];

// ---- 壁の胴と、ひめがき ----
function wallBody(group, sheets) {
  const merlons = [], snow = [], grass = [], rubble = [], foot = [], r = rng(71), q2 = rng(73);
  for (const s of sheets) {
    const k = s.skin || 'main', P = [], U = [], I = [], N = Math.ceil(s.nu);
    for (const sgn of [-1, 1]) {
      const base = P.length / 3; let len = 0, prev = null;
      for (let i = 0; i <= N; i++) {
        const p = s.line(i / N), a = s.line(i / N - 0.004), b = s.line(i / N + 0.004), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
        const nx = -dz / l * sgn, nz = dx / l * sgn, hw = p[3], x = p[0] + nx * (hw + 0.02), z = p[2] + nz * (hw + 0.02), top = p[1] + p[5] * hw * hw, low = Math.max(GROUND, Math.min(top - 1.4, height(p[0] + nx * 3, p[2] + nz * 3) - 0.6));
        if (prev) len += Math.hypot(x - prev[0], z - prev[1]); prev = [x, z];
        P.push(x, top, z, x + nx * 0.25, top - 0.45, z + nz * 0.25, x + nx * 0.7, low, z + nz * 0.7);
        U.push(len / 4, top / 4, len / 4, (top - 0.45) / 4, len / 4, low / 4);
        // 足元は石がくずれて、草や落ち葉に溶ける
        for (let n = 0; n < 2; n++) {
          const out = 0.6 + q2() * q2() * 2.6, along = (q2() - 0.5) * 0.9, px = x + nx * out - nz * along, pz = z + nz * out + nx * along, at = near(px, pz), y = gridH(px, pz);
          if (y < SEA + 0.3 || at.d < hw + 0.5 || y > top - 1 || at.season === DESERT) continue;
          const size = 0.34 * (1 - out / 4) + q2() * 0.12;
          if (n === 0) rubble.push({ p: [px, y + size * 0.3, pz], s: [size * 1.3, size * 0.8, size], e: [q2(), q2() * 6, q2()], c: at.season === SNOW ? '#a4a8bc' : ['#a89c88', '#8c8478', '#b4ac98'][i % 3] });
          foot.push({ p: [px + (q2() - 0.5) * 0.7, y + 0.1, pz + (q2() - 0.5) * 0.7], s: [0.45, 0.24, 0.45], e: [0, q2() * 6, 0], c: at.season === AUTUMN ? ['#e06018', '#c83818', '#e8a020'][i % 3] : at.season === SNOW ? '#e8ecfc' : at.season === SUMMER ? '#3c8444' : '#7cb448' });
        }
        if (i % 2 === 0 && i > 0 && i < N) {
          const front = nx + nz > 0.2, yaw = Math.atan2(-dz, dx), h = front ? 0.13 : 0.46, q = [x + nx * 0.17, top + h / 2 - 0.06, z + nz * 0.17];
          if (k === 'spring' && i < N * 0.3) merlons.push({ p: q, s: [0.34, h * (0.6 + r() * 0.6), 0.34], e: [r(), r() * 3, r()], c: ['#b8b4a4', '#98a09c', '#c8c4b0'][i % 3] });
          else if (k === 'earth') { merlons.push({ p: q, s: [0.6, h * (0.6 + r() * 0.5), 0.34], e: [0, yaw, 0], c: ['#d8a058', '#c89048'][i % 4 / 2] }); if (r() < 0.3) snow.push({ p: [q[0] + nx * 0.2, top - 0.1, q[2] + nz * 0.2], s: [0.5, 0.18, 0.34], e: [0, yaw, 0], c: '#f0cc88' }); }
          else {
            merlons.push({ p: q, s: [0.55, h, 0.3], e: [0, yaw, 0], c: k === 'snow' ? '#b0b4c4' : k === 'wet' ? '#8c989c' : '#bcb4a4' });
            if (k === 'snow') snow.push({ p: [q[0], top + h - 0.02, q[2]], s: [0.66, 0.16, 0.44], e: [0, yaw, 0], c: '#c8d0e4' });
            else if (r() < 0.18) grass.push({ p: [q[0] + nx * 0.15, top - 0.05, q[2] + nz * 0.15], s: 0.16 + r() * 0.14, e: [0, r() * 6, 0], c: k === 'spring' ? '#80b84c' : k === 'wet' ? '#3c7c40' : '#6c9c48' });
          }
        }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = base + i * 3 + j, b = a + 3; I.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
    group.add(mesh(G, side(k)));
  }
  group.add(many(lump(4, 0), std({ flatShading: true }), rubble, false), many(tuft(), leafMat(), foot, false));
  group.add(many(BOX, std({}), merlons), many(lump(9, 1), std({ roughness: 0.6 }), snow), many(lump(4, 0), std({ flatShading: true }), grass, false));
}

// ---- 装置 ----
function mover(m, kit) {
  const g = new THREE.Group(), stone = std({ color: '#b4aa98', map: TEX.cut() }), dark = std({ color: '#5c3c28', map: TEX.wood() }), red = std({ color: '#b83c28' });
  if (m.type === 'slider') {
    // 関所の石の戸。太鼓の石が道を行き来する
    g.add(mesh(new THREE.CylinderGeometry(m.r, m.r * 1.1, m.tall, 14), stone, 0, m.tall / 2, 0), mesh(new THREE.TorusGeometry(m.r * 1.04, 0.07, 6, 24).rotateX(Math.PI / 2), red, 0, m.tall * 0.72, 0),
      mesh(new THREE.ConeGeometry(m.r * 1.3, 0.42, 4).rotateY(Math.PI / 4), std({ color: '#3c5460' }), 0, m.tall + 0.2, 0));
    kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    return g;
  }
  if (m.type === 'seesaw') {
    // 崩れた壁のすき間に倒れた石板
    const o = new THREE.Group();
    o.add(mesh(new THREE.BoxGeometry(m.len * 2, 0.24, m.hw * 2), std({ color: '#c0b09c', map: TEX.root(), bumpMap: TEX.root(), bumpScale: 3 }), 0, -0.12, 0));
    for (const z of [-1, 1]) o.add(tube([[-m.len, -0.05, z * m.hw], [-m.len / 3, 0.06, z * (m.hw + 0.08)], [m.len / 3, -0.02, z * m.hw], [m.len, 0.02, z * (m.hw + 0.05)]], 0.09, dark, 20));
    g.add(o, mesh(lump(31, 1).scale(0.8, 1.2, 1.2), stone, 0, -1.6, 0));
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; });
    return g;
  }
  if (m.type === 'striker') {
    // 曲がった太い根。たわんで、はじく
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r * 0.72, 0.07, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd860', toneMapped: false }))); ring.position.y = 0.04; g.add(ring);
    const arm = new THREE.Group(); arm.position.set(0, 0.2, 1.7);
    arm.add(tube([[1.9, -0.6, 0.3], [1.5, 1.2, 0.2], [0.6, 1.5, 0], [0.1, 0.7, -0.45], [0, 0.15, -0.7]], 0.2, dark, 24), mesh(lump(33), dark, 0, 0.2, -0.75));
    arm.children[1].scale.set(0.55, 0.34, 0.3);
    for (let i = 0; i < 7; i++) arm.add(mesh(tuft(), std({ color: ['#e0481c', '#f09020', '#c82c18'][i % 3], side: THREE.DoubleSide }), 1.5 - i * 0.22, 1.4 + Math.sin(i * 2) * 0.25, 0.3)), arm.children.at(-1).scale.setScalar(0.3);
    g.add(arm);
    g.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => {
      const a = w.t - (m.hit ?? -9);
      arm.rotation.x = a >= 0 && a < 1.4 ? (a < 0.18 ? -0.8 * a / 0.18 : -0.8 * Math.cos((a - 0.18) * 14) * Math.exp(-(a - 0.18) * 3)) : Math.sin(t * 1.4) * 0.04;
      ring.scale.setScalar(1 + Math.sin(t * 4) * 0.07);
    });
    return g;
  }
  if (m.type === 'tray') {
    // 塔の中の木のかご。綱で引き上げる
    g.add(box(m.hw * 2, 0.16, m.hd * 2, dark, 0, -0.09, 0));
    const gates = {};
    for (const [n, x, z] of [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]]) {
      const gate = gates[n] = new THREE.Group();
      for (const h of [0.2, 0.46]) gate.add(box(x ? 0.07 : m.hw * 2, 0.07, x ? m.hd * 2 : 0.07, dark, x * m.hw, h, z * m.hd));
      g.add(gate);
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.11, 0.66, 0.11, red, x * m.hw, 0.3, z * m.hd));
    for (const x of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 6, 5), std({ color: '#d8b878' }), x * m.hw, 3.4, -m.hd));
    const lamp = mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(1, 1.25, 1), std({ color: '#e84028', emissive: lin('#ff5018'), emissiveIntensity: 1.6 }), m.hw, 0.9, -m.hd); g.add(lamp);
    kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const n in gates) gates[n].position.y = m.open === n ? -0.62 : 0; });
    return g;
  }
  if (m.type === 'bump') {
    // 根のこぶと、落ち葉
    g.add(mesh(lump(51), dark, 0, m.tall * 0.45, 0)); g.children[0].scale.set(m.r, m.tall * 0.6, m.r);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + m.x; g.add(tube([[0, 0.3, 0], [Math.cos(a) * 0.5, 0.18, Math.sin(a) * 0.5], [Math.cos(a) * 0.9, 0.01, Math.sin(a) * 0.9]], 0.08, dark, 8)); }
    g.add(mesh(lump(53, 0), std({ color: '#e05c1c', flatShading: true }), 0.1, m.tall, 0)); g.children.at(-1).scale.set(0.3, 0.14, 0.3);
    g.position.set(m.x, m.y, m.z);
    return g;
  }
  return null;
}

// 中間点は道ばたの赤い灯籠。通ると灯る
function check(c, i, kit) {
  const g = new THREE.Group(), post = std({ color: '#5c3424' }), paper = std({ color: '#a8685c', emissive: lin('#ff6020'), emissiveIntensity: 0, roughness: 0.6 });
  const x = c.x + 0.2, z = c.z + 0.2;
  g.add(box(0.1, 1.2, 0.1, post, x, c.h + 0.6, z), box(0.46, 0.06, 0.06, post, x + 0.18, c.h + 1.2, z), mesh(new THREE.SphereGeometry(0.17, 10, 8).scale(1, 1.2, 1), paper, x + 0.38, c.h + 0.92, z));
  kit.anim.push((t, w) => { paper.emissiveIntensity = w.checkIndex >= i ? 2 + Math.sin(t * 5 + i) * 0.3 : 0.05; });
  return g;
}

// 瓦屋根の見張り塔。窓のある箱と反った屋根
function tower(x, y, z, w, h, col = '#b0a490') {
  const g = new THREE.Group(), wall = std({ color: col, map: TEX.brick() }), tile = std({ color: '#3c5864', flatShading: true }), hole = std({ color: '#201814' });
  g.add(box(w, h, w, wall, 0, h / 2, 0), box(w * 1.18, 0.2, w * 1.18, wall, 0, h, 0));
  for (let i = -1; i <= 1; i++) for (const [dx, dz] of [[1, 0], [0, 1]]) g.add(box(dx ? 0.06 : w * 0.16, h * 0.2, dz ? 0.06 : w * 0.16, hole, dx * w / 2 + dz * i * w * 0.28, h * 0.66, dz * w / 2 + dx * i * w * 0.28));
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, -1], [-1, 0], [1, 0], [0, 1]]) g.add(box(w * 0.2, 0.34, w * 0.2, wall, a * w * 0.5, h + 0.27, b * w * 0.5));
  g.add(mesh(new THREE.ConeGeometry(w * 0.52, w * 0.34, 4).rotateY(Math.PI / 4), tile, 0, h + w * 0.42, 0), box(0.12, w * 0.3, 0.12, hole, 0, h + w * 0.2, 0));
  g.position.set(x, y, z); return weld(g);
}

function goal(G) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd060', toneMapped: false }))); ring.position.set(cx, G.h + 0.05, cz); g.add(ring);
  // 朝日の塔は奥に立てて、玉を隠さない
  g.add(tower(G.x - 0.6, G.h - 3.5, G.z - 3.4, 2.8, 5.4, '#d8a468'));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.SphereGeometry(0.15, 8, 6).scale(1, 1.2, 1), std({ color: '#e84028', emissive: lin('#ff5018'), emissiveIntensity: 0.9 }), G.x - 0.6, G.h + 1.2, G.z + 2.8 + i * 0.45));
  const cord = std({ color: '#4c2c1c' });
  g.add(box(0.05, 0.05, 1.9, cord, G.x - 0.6, G.h + 1.38, G.z + 3.48), box(0.1, 1.4, 0.1, cord, G.x - 0.6, G.h + 0.7, G.z + 4.4));
  return g;
}

// ひめがき。手前は低く、奥は高く
function rails(list, kit) {
  const stones = [], caps = [];
  const has = (x, z) => kit.lv.cells.get(Math.floor(x) + ',' + Math.floor(z));
  for (const q of list) {
    const len = Math.hypot(q.u[0], q.u[2]) || 1, ux = q.u[0] / len, uz = q.u[2] / len, yaw = Math.atan2(-uz, ux), n = Math.max(1, Math.round(q.e[0] * 2 / 0.6));
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5) / n * 2 - 1) * q.e[0], x = q.c[0] + q.u[0] * k, z = q.c[2] + q.u[2] * k, y = q.c[1] + q.u[1] * k - q.e[1], cell = has(x - uz * 0.3, z + ux * 0.3) || has(x + uz * 0.3, z - ux * 0.3);
      const m = cell?.mat, c = m === 'court' ? '#d09a54' : m === 'parlor' ? '#8c6450' : m === 'lawn' ? '#a08c70' : y > 11.8 && y < 12.3 ? '#b4b8c8' : '#bcb29e';
      stones.push({ p: [x, y + q.e[1] - 0.05, z], s: [q.e[0] * 2 / n - 0.05, q.e[1] * 2, 0.26], e: [0, yaw, 0], c });
      if (i % 2 === 0) caps.push({ p: [x, y + q.e[1] * 2 + 0.03, z], s: [0.36, 0.2, 0.32], e: [0, yaw, 0], c });
    }
  }
  const g = new THREE.Group(); g.add(many(BOX, std({ map: TEX.cut() }), stones), many(BOX, std({ map: TEX.cut() }), caps)); return g;
}

// ---- 生きもの ----
const ball3 = (r, m, x, y, z, s) => { const o = mesh(new THREE.SphereGeometry(r, 10, 8), m, x, y, z); if (s) o.scale.set(...s); return o; };
// 同じ色の部品を 1 つの形にまとめて、描画の回数を抑える
const weld = (g) => {
  const by = new Map();
  for (const o of g.children) { o.updateMatrix(); (by.get(o.material) || by.set(o.material, []).get(o.material)).push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix)); }
  g.clear();
  for (const [m, list] of by) g.add(mesh(mergeGeometries(list), m));
  return g;
};
function beast(body, dark, muzzle, { ears = 0.14, tail = false } = {}) {
  const g = new THREE.Group(), a = std({ color: body }), b = std({ color: dark }), c = std({ color: muzzle }), k = std({ color: '#181410', roughness: 0.3 });
  g.add(ball3(0.5, a, 0, 0.5, 0, [1.1, 0.95, 1]), ball3(0.34, a, 0.3, 1.12, 0.3), ball3(0.15, c, 0.5, 1.04, 0.5), ball3(0.05, k, 0.62, 1.07, 0.62));
  for (const s of [-1, 1]) g.add(ball3(ears, b, 0.24 - s * 0.24, 1.44, 0.24 + s * 0.24), ball3(0.085, b, 0.53 - s * 0.14, 1.2, 0.53 + s * 0.14), ball3(0.035, k, 0.6 - s * 0.14, 1.22, 0.6 + s * 0.14), ball3(0.17, b, 0.35 - s * 0.34, 0.14, 0.35 + s * 0.34, [1, 0.8, 1]));
  if (tail) g.add(tube([[-0.4, 0.3, -0.3], [-0.75, 0.5, -0.4], [-0.8, 1.05, -0.2]], 0.16, a, 10), ball3(0.18, c, -0.8, 1.1, -0.2));
  return weld(g);
}
function camel(scale) {
  const g = new THREE.Group(), a = std({ color: '#b47c44' }), k = std({ color: '#2c2018' });
  g.add(ball3(0.62, a, 0, 1.25, 0, [1.35, 0.85, 0.85]), ball3(0.3, a, -0.34, 1.75, 0), ball3(0.3, a, 0.28, 1.75, 0), tube([[0.6, 1.3, 0], [1.05, 1.45, 0], [1.1, 2.1, 0]], 0.15, a, 10), ball3(0.22, a, 1.24, 2.18, 0, [1.4, 0.9, 0.9]), ball3(0.04, k, 1.35, 2.26, 0.18), ball3(0.04, k, 1.35, 2.26, -0.18));
  for (const x of [-0.5, 0.45]) for (const z of [-0.3, 0.3]) g.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 1.1, 6), a, x, 0.55, z));
  g.scale.setScalar(scale); return weld(g);
}
function turtle() {
  const g = new THREE.Group(), shell = std({ color: '#4c7438', flatShading: true }), skin = std({ color: '#a8b860' }), k = std({ color: '#181410' });
  g.add(mesh(lump(61, 1).scale(0.85, 0.45, 0.7), shell, 0, 0.3, 0), ball3(0.26, skin, 0.9, 0.42, 0), ball3(0.05, k, 1.06, 0.52, 0.14), ball3(0.05, k, 1.06, 0.52, -0.14));
  for (const x of [-0.55, 0.55]) for (const z of [-0.6, 0.6]) g.add(ball3(0.2, skin, x, 0.12, z, [1.3, 0.5, 1]));
  return weld(g);
}

// ---- 景色 ----
function litter(group) {
  const rocks = [], tufts = [], q = rng(167);
  for (let i = 0; i < 9000 && tufts.length + rocks.length < 1200; i++) {
    const x = -62 + q() * 70, z = -52 + q() * 66, n = near(x, z);
    if (n.season !== SUMMER && n.season !== AUTUMN && n.season !== SNOW) continue;
    if (n.d < 3 || n.d > 17) continue;
    const y = gridH(x, z), patch = noise(x * 0.3, z * 0.3);
    if (i % 3 === 0 || patch < 0.3) { const k = 0.18 + q() * q() * 0.6; rocks.push({ p: [x, y + k * 0.2, z], s: [k * 1.4, k * 0.7, k], e: [q(), q() * 6, q()], c: n.season === SNOW ? '#7c80a0' : n.season === AUTUMN ? '#98786c' : '#788078' }); }
    else tufts.push({ p: [x, y + 0.08, z], s: [0.4 + q() * 0.4, 0.2 + q() * 0.2, 0.4 + q() * 0.4], e: [0, q() * 6, 0], c: n.season === AUTUMN ? ['#d8441c', '#e88018', '#f0b028', '#8c6c30'][i % 4] : n.season === SNOW ? ['#c8ccec', '#b0a078', '#e8ecfc'][i % 3] : ['#3c8040', '#5c9c48', '#2c6438'][i % 3] });
  }
  group.add(many(lump(4, 0), std({ flatShading: true }), rocks, false), many(tuft(), leafMat(), tufts, false));
}
function plants(group) {
  const trunk = [], puff = [], pine = [], cap = [], r = rng(83);
  const busy = (x, z) => near(x, z).d < 3.6;
  for (let i = 0; i < 5200 && trunk.length + pine.length < 1000; i++) {
    const x = -100 + r() * 145, z = -110 + r() * 160, n = near(x, z);
    if (n.d < 3.6 || n.d > 34 || (n.front && n.d > 20) || n.season === DESERT) continue;
    const y = height(x, z, n); if (y < SEA + 0.4 || (noise(x * 0.16, z * 0.16) < 0.45 && r() < 0.8)) continue;
    const s = 0.4 + r() * 0.5;
    if (n.season === SNOW || n.season === NIGHT || (n.season === SUMMER && r() < 0.5)) {
      pine.push({ p: [x, y + s * 1.2, z], s: [s * 0.8, s * 2.2, s * 0.8], c: n.season === NIGHT ? '#1c3c38' : n.season === SNOW ? '#3c6458' : '#245038' });
      if (n.season === SNOW) cap.push({ p: [x, y + s * 1.85, z], s: [s * 0.55, s * 0.95, s * 0.55], c: '#f4f8ff' });
    } else {
      const cols = n.season === SPRING || n.season === HILL ? (r() < 0.45 ? ['#f49ab8', '#ffc0d0', '#ec80a4'] : ['#8cc450', '#a8d860', '#6cac44']) : n.season === AUTUMN ? ['#d8341c', '#ec7418', '#f4ac20', '#a8241c'] : ['#2c7038', '#3c8440', '#1c5c34'];
      const c = cols[Math.floor(r() * cols.length)];
      trunk.push({ p: [x, y + s * 0.5, z], s: [s * 0.16, s, s * 0.16] });
      for (const [dx, dy, dz, k] of [[0, 1.45, 0, 0.62], [0.45, 1.1, 0.2, 0.48], [-0.42, 1.15, 0.05, 0.46], [0, 1.05, -0.45, 0.42], [0.1, 1.2, 0.45, 0.4]]) puff.push({ p: [x + dx * s, y + dy * s, z + dz * s], s: s * k, e: [r() * 3, r() * 6, 0], c: cols[Math.floor(r() * cols.length * (k > 0.6 ? 0.5 : 1))] });
    }
  }
  group.add(many(new THREE.CylinderGeometry(0.7, 1, 1, 5), std({ color: '#5c4030' }), trunk, false), many(tuft(), leafMat(), puff, false),
    many(new THREE.ConeGeometry(1, 1, 6), std({ flatShading: true }), pine), many(new THREE.ConeGeometry(1, 1, 6), std({ flatShading: true }), cap, false));
  return busy;
}

function build(kit) {
  const { group, anim, lv } = kit, r = rng(91);
  terrain(group);
  wallBody(group, lv.sheets);
  plants(group);
  litter(group);
  // 場面ごとの遠い尾根。手前の段ほど少し遅れて付いてきて、奥行きが出る
  const vistas = VISTAS.map((z) => ({ z, layers: ridges(z) }));
  for (const v of vistas) group.add(...v.layers);
  anim.push((t, w) => {
    const b = w.ball, night = w.checkIndex === 7 && b.y > 14.6, season = near(b.x, b.z).season;
    for (const { z, layers } of vistas) {
      const on = z.season === season && !night && !w.done;
      layers.forEach((m, k) => { const f = 0.78 + k * 0.055; m.visible = on; m.position.set(z.at[0] + (b.x - z.at[0]) * f, b.y, z.at[1] + (b.z - z.at[1]) * f); });
    }
  });
  const stone = std({ color: '#a49c8c', map: TEX.cut() }), dark = std({ color: '#4c3426', map: TEX.wood() }), brick = std({ color: '#a08c74', map: TEX.brick() }), hole = std({ color: '#140c08' });

  // ---- 春の海 ----
  const sea = mesh(new THREE.PlaneGeometry(260, 260, 1, 1).rotateX(-Math.PI / 2), std({ color: '#2c8cac', roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.9 }), 110, SEA, 110); sea.castShadow = false; group.add(sea);
  const rocks = [], foam = [];
  for (let i = 0; i < 70; i++) {
    const x = 22 + r() * 26, z = 24 + r() * 24, s = 0.3 + r() * r() * 1.5;
    if (x < 37 && z < 37 && x > 28 && z > 28) continue;
    if (near(x, z).d < 3.2) continue;
    rocks.push({ p: [x, SEA, z], s: [s, s * (0.7 + r()), s], e: [r(), r() * 6, r()], c: ['#8c8478', '#6c7470', '#a09484'][i % 3] });
    foam.push({ p: [x, SEA + 0.04, z], s: [s * 1.5, 0.06, s * 1.5], e: [0, r() * 6, 0], c: '#f0fcff' });
  }
  group.add(many(lump(93, 1), std({ flatShading: true }), rocks), many(lump(95, 1), std({ emissive: lin('#306070'), emissiveIntensity: 0.3 }), foam, false));
  // 壁の頭を支える石積みと、打ち寄せる波
  group.add(box(5.4, 5, 5.4, side('spring'), 32.5, -2.6, 32.5));
  const spray = Array.from({ length: 34 }, (_, i) => { const a = -0.9 + r() * 3.6; return [32.5 + Math.cos(a) * 3.1, 32.5 + Math.sin(a) * 3.1, r(), 0.12 + r() * 0.2]; });
  const drops = many(lump(97, 0), std({ color: '#f4fcff', emissive: lin('#60a8c0'), emissiveIntensity: 0.6 }), spray.map(() => ({ p: [0, -9, 0] })), false); group.add(drops);
  const o = new THREE.Object3D();
  anim.push((t) => { spray.forEach(([x, z, ph, s], i) => { const u = (t * 0.45 + ph * 0.35) % 1; o.position.set(x, SEA + Math.sin(u * Math.PI) * 1.9 * (0.5 + ph), z); o.scale.setScalar(u < 0.9 ? s * (1 - u * 0.6) : 0); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); }); drops.instanceMatrix.needsUpdate = true; });
  // 隠し: 岩の上の亀
  const tu = turtle(); tu.position.set(36.6, SEA + 0.55, 27.6); tu.rotation.y = 2.4; group.add(mesh(lump(99).scale(1.7, 0.9, 1.6), stone, 36.6, SEA, 27.6), tu);
  anim.push((t) => { tu.rotation.z = Math.sin(t * 0.9) * 0.06; });

  // ---- 尾根の花びらと関所 ----
  group.add(tower(3.2, 1, 9.6, 3, 6.2));
  group.add(box(0.5, 2.6, 0.5, dark, 2.4, 6.3, 13.2), box(0.5, 2.6, 0.5, dark, 7.4, 6.3, 13.2), box(6, 0.4, 0.7, dark, 4.9, 7.7, 13.2), mesh(new THREE.ConeGeometry(1, 0.7, 4).rotateY(Math.PI / 4).scale(4.6, 1, 0.9), std({ color: '#3c5864', flatShading: true }), 4.9, 8.2, 13.2));

  // ---- 見張りの塔の中。奥の 2 面だけ立てて、中を見せる ----
  const slit = (x, y, z, along) => {
    group.add(box(along ? 0.26 : 0.1, 1.1, along ? 0.1 : 0.26, std({ color: '#fff0c0', emissive: lin('#ffd880'), emissiveIntensity: 2.4 }), x, y, z));
    const g = new THREE.BufferGeometry(), dx = along ? 0.9 : 3, dz = along ? 3 : 0.9, w = 0.13;
    const top = along ? [[x - w, y + 0.5, z], [x + w, y + 0.5, z]] : [[x, y + 0.5, z - w], [x, y + 0.5, z + w]], low = top.map(([a, , c]) => [a + dx, y - 2.1, c + dz]);
    g.setAttribute('position', new THREE.Float32BufferAttribute([...top[0], ...top[1], ...low[0], ...top[1], ...low[1], ...low[0]], 3));
    group.add(fx(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd078', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))));
  };
  // 下の部屋の奥の壁
  group.add(box(7.4, 5.2, 0.4, brick, -1.5, 7.4, 13.8), box(2.4, 5.2, 0.4, brick, -8.2, 7.4, 13.8), box(0.4, 12, 0.4, dark, -7.2, 8, 16.2), box(0.4, 12, 0.4, dark, -4.8, 8, 13.9));
  for (const x of [-3, -0.6, 1.2]) slit(x, 7.6, 14.02, true);
  // 上の部屋の奥の壁と梁
  group.add(box(0.4, 3.4, 5.4, brick, -9.2, 12.7, 11.5), box(1.4, 3.4, 0.4, brick, -8.4, 12.7, 8.8), box(1.4, 3.4, 0.4, brick, -3.6, 12.7, 8.8), box(6.4, 0.4, 0.5, dark, -6, 14.5, 8.8), box(0.5, 0.4, 5.6, dark, -9.2, 14.5, 11.5));
  for (const z of [10.2, 12.6]) slit(-8.98, 12.6, z, false);
  group.add(mesh(new THREE.ConeGeometry(1, 1.4, 4).rotateY(Math.PI / 4).scale(1.6, 1, 4.4), std({ color: '#3c5864', flatShading: true }), -10.2, 15.4, 11.4), mesh(new THREE.ConeGeometry(1, 1.2, 4).rotateY(Math.PI / 4).scale(5, 1, 1.5), std({ color: '#3c5864', flatShading: true }), -6, 15.3, 8));
  // 隠し: 窓辺の猫
  const cat = beast('#e8943c', '#c06c24', '#fff0dc', { ears: 0.1, tail: true }); cat.scale.setScalar(0.6); cat.position.set(1.3, 5, 14.5); group.add(cat);
  anim.push((t) => { cat.scale.y = 0.6 + Math.sin(t * 2.2) * 0.012; });
  for (const [x, z] of [[-4.4, 17.4], [1.4, 17.3], [0.6, 17.4]]) group.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.7, 10), dark, x, 5.35, z));

  // ---- 夕立。橋の上の雨と、谷の霧 ----
  const RAIN = 420, rain = many(new THREE.BoxGeometry(0.02, 0.6, 0.02), new THREE.MeshBasicMaterial({ color: '#cfe4f4', transparent: true, opacity: 0.55, depthWrite: false }), Array.from({ length: RAIN }, () => ({ p: [0, -20, 0] })), false);
  const seeds = Array.from({ length: RAIN }, () => [-24 + r() * 24, -12 + r() * 24, r()]);
  fx(rain); group.add(rain);
  let wet = 0;
  anim.push((t, w) => {
    wet = w.checkIndex === 2 || w.checkIndex === 3 ? 1 : 0; rain.visible = !!wet; if (!wet) return;
    seeds.forEach(([x, z, ph], i) => { o.position.set(x, 20 - ((t * 1.3 + ph) % 1) * 14, z); o.rotation.set(0.06, 0, 0.12); o.scale.setScalar(1); o.updateMatrix(); rain.setMatrixAt(i, o.matrix); });
    rain.instanceMatrix.needsUpdate = true; o.rotation.set(0, 0, 0);
  });
  const mist = [];
  for (let i = 0; i < 26; i++) mist.push({ p: [-15 + r() * 8, 2.6 + r(), -6 + r() * 7], s: [0.7 + r(), 0.35 + r() * 0.3, 0.7 + r()] });
  group.add(many(lump(103, 1), std({ color: '#e8f4f8', transparent: false, emissive: lin('#8098a8'), emissiveIntensity: 0.35 }), mist, false));
  group.add(mesh(new THREE.CylinderGeometry(5.5, 4.5, 0.3, 18), std({ color: '#3c90a8', roughness: 0.15 }), -10.5, 2, -1));
  // 橋の下をくぐる滝。岩の肩から手前へ落ちる
  const foamTex = canvasTex(256, (g, s) => { const q = rng(101); g.fillStyle = '#4ca0b8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + q() * 0.6})`; const x = q() * s, y = q() * s, h = 20 + q() * 70, w = 2 + q() * 6; g.fillRect(x, y, w, h); g.fillRect(x, y - s, w, h); } });
  foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping; foamTex.repeat.set(2, 3);
  for (const [dx, wide, y1] of [[0, 3.6, 8.9], [3.3, 1.5, 7]]) {
    group.add(box(wide + 0.8, 0.5, 0.5, side('wet'), -12.4 + dx, y1 + 0.1, -0.5 - dx * 0.4));
    const curtain = mesh(new THREE.PlaneGeometry(wide, y1 - 2, 1, 6), new THREE.MeshStandardMaterial({ map: foamTex, emissive: lin('#406878'), emissiveIntensity: 0.6, roughness: 0.3, side: THREE.DoubleSide }), -12.4 + dx, (y1 + 2) / 2, -0.2 - dx * 0.4);
    const p = curtain.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(0.5 - p.getY(i) / (y1 - 2), 2) * 1.8);
    curtain.geometry.computeVertexNormals(); curtain.rotation.y = Math.PI / 12; curtain.castShadow = false; group.add(curtain);
    for (let i = 0; i < 6; i++) { const q = mesh(lump(160 + i), std({ color: '#4c5c58', flatShading: true }), -12.4 + dx + (i - 2.5) * wide / 4, y1 - 1.4 - (i % 3), -1.7 - dx * 0.4); q.scale.set(1, 1.3, 0.9); group.add(q); }
  }
  anim.push((t) => { foamTex.offset.y = t * 1.3 % 1; });
  const splash = [];
  for (let i = 0; i < 14; i++) splash.push({ p: [-11.4 + (r() - 0.5) * 4, 2.3, 1.2 - r() * 1.6], s: 0.3 + r() * 0.5 });
  group.add(many(lump(105, 1), std({ color: '#ffffff', emissive: lin('#90b0c0'), emissiveIntensity: 0.4 }), splash, false));

  // ---- 秋。根と、落ちた石と、舞う葉 ----
  for (const [a, b, c] of [[[-20.6, 8, -3.6], [-23, 11.5, -4], [-25.8, 11.2, -4.1]], [[-36.4, 9, -3.6], [-36.2, 11.8, -5], [-36.1, 11.1, -9.6]], [[-31, 8, -10.6], [-33, 11.6, -10.2], [-36.3, 11.2, -12]], [[-26, 7, -10.6], [-23, 11.4, -10.3], [-20.4, 11, -10.2]], [[-36.4, 8, -18], [-36.3, 11.5, -15], [-36.1, 11.1, -11]]]) group.add(tube([a, b, c], 0.24, dark, 20));
  const fallen = [];
  for (let i = 0; i < 46; i++) fallen.push({ p: [-31.2 + r() * 5, 7 + r() * 1.4, -10.5 + r() * 7], s: [0.5 + r() * 0.5, 0.3 + r() * 0.3, 0.4 + r() * 0.4], e: [r() * 3, r() * 3, r() * 3], c: ['#a89c88', '#8c8070'][i % 2] });
  group.add(many(BOX, std({ map: TEX.cut() }), fallen));
  const crown = [];
  for (const [x, y, z, s] of [[-23, 9, -13, 1.5], [-31, 10, -13.5, 1.2], [-39.5, 9.6, -8, 1.7], [-24.5, 8.6, -0.5, 1.2], [-41, 8, -4, 1.4]]) {
    group.add(mesh(new THREE.CylinderGeometry(s * 0.14, s * 0.24, s * 3, 7), dark, x, y, z));
    for (let i = 0; i < 4; i++) { const an = i * 1.7 + x, top = [x + Math.cos(an) * s * 0.9, y + s * (1.7 + (i % 2) * 0.5), z + Math.sin(an) * s * 0.9]; group.add(tube([[x, y + s * 0.7, z], [(x + top[0]) / 2, (y + s + top[1]) / 2, (z + top[2]) / 2], top], s * 0.07, dark, 6)); }
    for (let i = 0; i < 42; i++) {
      const an = r() * TAU, up = r(), d = Math.sqrt(r()) * s * 1.35 * (1 - up * 0.5);
      crown.push({ p: [x + Math.cos(an) * d, y + s * (1.45 + up * 1.35), z + Math.sin(an) * d], s: s * (0.24 + r() * 0.2), e: [r() * 3, r() * 6, 0], c: ['#c82c1c', '#ec7418', '#f4ac20', '#a8241c', '#f8c838'][(i + Math.floor(up * 3)) % 5] });
    }
  }
  group.add(many(tuft(), leafMat(), crown));
  const leaves = Array.from({ length: 90 }, () => [-40 + r() * 22, -18 + r() * 20, r()]);
  const leafM = many(new THREE.CircleGeometry(0.11, 5), std({ side: THREE.DoubleSide }), leaves.map((_, i) => ({ p: [0, -20, 0], c: ['#e0401c', '#f09020', '#f4c030'][i % 3] })), false); group.add(leafM);
  anim.push((t) => { leaves.forEach(([x, z, ph], i) => { const u = (t * 0.11 + ph) % 1; o.position.set(x + Math.sin(t + ph * 20) * 0.7, 16 - u * 6, z + Math.cos(t * 0.8 + ph * 30) * 0.6); o.rotation.set(t * 2 + ph * 9, ph * 6, t + ph); o.scale.setScalar(1); o.updateMatrix(); leafM.setMatrixAt(i, o.matrix); }); leafM.instanceMatrix.needsUpdate = true; o.rotation.set(0, 0, 0); });
  // 隠し: きつねと栗
  const fox = beast('#e06820', '#3c2418', '#fff4e4', { ears: 0.16, tail: true }); fox.scale.setScalar(0.7); fox.position.set(-37, 11, -5.2); group.add(mesh(lump(121).scale(1.4, 1.6, 1.3), stone, -37, 9.4, -5.2), fox);
  for (const [dx, dz] of [[0.9, 0.5], [0.6, 0.9], [1.1, 0.9]]) group.add(ball3(0.16, std({ color: '#7c3c18', roughness: 0.4 }), -37.6 + dx, 11.1, -5.6 + dz));

  // ---- 雪と雲海 ----
  // 雲海。重ねた 2 枚の薄い層をゆっくり流し、盛り上がりだけを形にする
  [[8.1, 1, '#9096c0', 301], [9.0, 0.75, '#ccc8e4', 302]].forEach(([y, a, col, seed], k) => {
    const tex = canvasTex(512, (g, S) => {
      const q = rng(seed);
      for (let i = 0; i < 900; i++) {
        const an = q() * TAU, d = Math.sqrt(q()) * 0.42 * S, x = S / 2 + Math.cos(an) * d, z = S / 2 + Math.sin(an) * d, w = 10 + q() * 26;
        const hi = i > 500, gr = g.createRadialGradient(x, z, 0, x, z, w);
        gr.addColorStop(0, hi ? 'rgba(255,255,255,.55)' : 'rgba(214,214,232,.5)'); gr.addColorStop(1, 'rgba(214,214,232,0)');
        g.fillStyle = gr; g.fillRect(x - w, z - w, w * 2, w * 2);
      }
    });
    const sheet = fx(new THREE.Mesh(new THREE.PlaneGeometry(46, 46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: col, transparent: true, opacity: a, depthWrite: false })));
    sheet.position.set(-46, y, -31); group.add(sheet);
    anim.push((t) => { sheet.position.x = -46 + Math.sin(t * 0.09 + k * 2) * 1.6; sheet.rotation.y = Math.sin(t * 0.03 + k) * 0.08; });
  });
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU, d = 5 + Math.sqrt(r()) * 14, x = -46 + Math.cos(a) * d, z = -31 + Math.sin(a) * d, n = near(x, z);
    if (n.season !== SNOW || n.d < 4.5) continue;
    for (let k = 0; k < 6; k++) { const s = 0.5 + r() * 0.8; clouds.push({ p: [x + (r() - 0.5) * 3.4, 8.2 + r() * 0.35, z + (r() - 0.5) * 1.6], s: [s * 1.3, s * 0.5, s], c: ['#b8bede', '#c4c2e0', '#d4cce4'][k % 3] }); }
  }
  group.add(many(new THREE.SphereGeometry(1, 12, 8), std({ roughness: 1 }), clouds, false));
  const flakes = Array.from({ length: 260 }, () => [-55 + r() * 26, -44 + r() * 24, r()]);
  const snowM = many(new THREE.OctahedronGeometry(0.045), new THREE.MeshBasicMaterial({ color: '#ffffff' }), flakes.map(() => ({ p: [0, -20, 0] })), false); fx(snowM); group.add(snowM);
  anim.push((t) => { flakes.forEach(([x, z, ph], i) => { o.position.set(x + Math.sin(t * 0.7 + ph * 30) * 0.5, 20 - ((t * 0.08 + ph) % 1) * 10, z); o.scale.setScalar(1); o.updateMatrix(); snowM.setMatrixAt(i, o.matrix); }); snowM.instanceMatrix.needsUpdate = true; });
  // 隠し: 笹を食べるパンダ
  const panda = beast('#f4f4f0', '#1c1c20', '#e8e8e0'); panda.position.set(-42.4, 11.6, -31.4); panda.scale.setScalar(1.15); group.add(mesh(lump(125).scale(2, 2.4, 2), std({ color: '#e8eefc', flatShading: true }), -42.4, 9.4, -31.4), panda);
  for (let i = 0; i < 5; i++) { const x = -43.6 + i * 0.25, z = -32.4 + (i % 2) * 0.3; group.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), std({ color: '#70a840' }), x, 12.6, z), ball3(0.22, std({ color: '#4c9038' }), x, 13.9, z, [1.4, 0.3, 0.7])); }
  anim.push((t) => { panda.rotation.z = Math.sin(t * 3) * 0.035; });

  // ---- のろし台と、山の向こうまで続く火 ----
  group.add(box(0.6, 8, 0.6, dark, -61.6, 14, -41.6), box(0.6, 8, 0.6, dark, -54.4, 14, -41.8));
  const fires = [];
  const beacon = (x, y, z, s) => {
    const g = new THREE.Group();
    const flame = fx(new THREE.Mesh(mergeGeometries([new THREE.ConeGeometry(0.42, 1.3, 7).translate(0, 0.65, 0), new THREE.ConeGeometry(0.24, 0.9, 6).translate(0.26, 0.4, 0.1), new THREE.ConeGeometry(0.22, 0.8, 6).translate(-0.24, 0.36, -0.08)]), new THREE.MeshBasicMaterial({ color: '#ffb020', fog: false, toneMapped: false })));
    const core = fx(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 6).translate(0, 0.44, 0.12), new THREE.MeshBasicMaterial({ color: '#fff4b0', fog: false, toneMapped: false })));
    const halo = glow('#ff8018', 4.6, 0.85); halo.position.y = 0.7;
    const smoke = Array.from({ length: 2 }, (_, i) => { const q = glow('#d8b8c8', 0.9, 0.22); q.material.blending = THREE.NormalBlending; g.add(q); return q; });
    g.add(flame, core, halo, mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.35, 8), hole, 0, -0.1, 0));
    g.position.set(x, y, z); g.scale.setScalar(s); group.add(g);
    fires.push({ flame, core, halo, smoke, ph: fires.length });
  };
  beacon(-61, 20.1, -48.2, 1.1); beacon(-55.8, 20.1, -48.2, 1.1);
  for (const [x, z] of [[-61, -48.2], [-55.8, -48.2]]) group.add(box(1.1, 2, 1.1, brick, x, 19, z));
  CHAIN.slice(1).forEach(([x, y, z], i) => {
    const w = 3.4, base = y - 6; group.add(tower(x, base, z, w, 6, '#8c8894'));
    beacon(x, y + 2.4, z, 2.1 + i * 0.24);
  });
  // 塔をつないで山を渡る壁
  const link = [];
  for (let i = 1; i < CHAIN.length; i++) {
    const [ax, ay, az] = CHAIN[i - 1], [bx, by, bz] = CHAIN[i], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 1.1), yaw = Math.atan2(-(bz - az), bx - ax);
    for (let k = 1; k < n; k++) {
      const u = k / n, x = ax + (bx - ax) * u + Math.sin(u * TAU) * 1.6, z = az + (bz - az) * u, top = ay + (by - ay) * u - 2.2 + Math.sin(u * Math.PI * 3) * 0.6, low = height(x, z) - 1;
      if (z > -52) continue;
      link.push({ p: [x, (top + low) / 2, z], s: [len / n + 0.5, Math.max(0.6, top - low), 1], e: [0, yaw, 0], c: k % 2 ? '#9894a4' : '#8c8898' }, { p: [x, top + 0.2, z], s: [0.5, 0.4, 1.1], e: [0, yaw, 0], c: '#b4b0c0' });
    }
  }
  group.add(many(BOX, std({ map: TEX.cut() }), link, false));
  let lit = null;
  anim.push((t, w) => {
    const on = w.checkIndex >= 8 || (w.checkIndex === 7 && w.ball.y > 14.6);
    if (!on) lit = null; else lit ??= t;
    const age = lit === null ? -1 : w.done ? 99 : t - lit;
    fires.forEach((f) => {
      const k = clamp((age - Math.max(0, f.ph - 1) * 0.55) * 2.5), wob = 1 + Math.sin(t * 11 + f.ph) * 0.12;
      f.flame.visible = f.core.visible = f.halo.visible = k > 0;
      f.flame.scale.set(k * (2 - wob), k * wob, k * (2 - wob)); f.core.scale.setScalar(k * wob); f.halo.material.opacity = 0.75 * k * wob; f.flame.rotation.y = t * 2;
      f.smoke.forEach((q, i) => { const u = (t * 0.25 + i / 2) % 1; q.visible = k > 0; q.position.set(u * 0.9, 1.4 + u * 3.4, -u * 0.4); q.scale.setScalar(0.5 + u * 1.3); q.material.opacity = 0.3 * k * (1 - u); });
    });
  });
  // 隠し: 流れ星
  const star = glow('#fff8e0', 0.8), tail = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 4, 5).translate(0, -2, 0), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.7, fog: false, depthWrite: false })));
  group.add(star, tail); tail.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(-1, -0.25, 1).normalize());
  anim.push((t, w) => { const u = (t * 0.22) % 1, show = w.checkIndex >= 8 && w.ball.z > -58 && u < 0.3; star.visible = tail.visible = show; star.position.set(-58 - u * 26, 30 - u * 6, -82 + u * 26); tail.position.copy(star.position); });

  // ---- 砂漠 ----
  group.add(tower(-70, 8.6, -55.5, 2.6, 3.6, '#c89050'), tower(-80, 6, -72.5, 2.4, 3.2, '#c08848'));
  const mum = camel(1.2), kid = camel(0.7);
  for (const [c, x, z] of [[mum, -68, -69], [kid, -65, -68.4]]) { c.position.set(x, height(x, z) - 0.05, z); c.rotation.y = -0.3; group.add(c); }
  anim.push((t) => { kid.position.y = height(-65, -68.4) + Math.abs(Math.sin(t * 2.4)) * 0.18; });
  // 朝日の砂漠: 風紋の砂丘と長い影、水場のポプラ、らくだの隊列、朝日へ続く壁
  const onSand = desertSand(group, r);
  const oy = onSand(-91, -59) + 0.25;
  group.add(mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.1, 18), std({ color: '#38a0b0', roughness: 0.15, metalness: 0.3 }), -91, oy, -59));
  const poplar = [], trunk = [];
  for (let i = 0; i < 16; i++) { const an = i * 0.41 + 2.2, d = 2.5 + r() * 1.1, x = -91 + Math.cos(an) * d, z = -59 + Math.sin(an) * d, h = 0.7 + r() * 0.7; poplar.push({ p: [x, oy + h, z], s: [0.34, h, 0.34], c: ['#c8b830', '#88a838', '#e0a828'][i % 3] }); trunk.push({ p: [x, oy + 0.1, z], s: [0.12, 0.5, 0.12], c: '#6c4020' }); }
  group.add(many(lump(133, 1), std({ flatShading: true }), poplar), many(BOX, std(), trunk, false));
  const train = [0, 1, 2].map((i) => { const c = camel(0.95 - i * 0.05); c.add(box(0.7, 0.3, 0.9, std({ color: ['#a83424', '#2c6c8c', '#d8a040'][i] }), 0, 1.35, 0)); group.add(c); return c; });
  anim.push((t) => { train.forEach((c, i) => { const x = -95.5 - i * 2.2 + Math.sin(t * 0.05) * 3, z = -63.5 + i * 0.5; c.position.set(x, onSand(x, z), z); c.rotation.y = Math.PI; c.rotation.z = Math.sin(t * 2.4 + i * 1.7) * 0.03; }); });
  // 影は朝日の反対へ長くのびる
  const shade = new THREE.MeshBasicMaterial({ color: '#603850', transparent: true, opacity: 0.32, depthWrite: false });
  for (const c of [mum, kid, ...train]) { const q = fx(new THREE.Mesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(2.6, 1, 0.36), shade)); const inv = c.quaternion.clone().invert(); q.position.set(2.4, 0.12, 0.2).applyQuaternion(inv).divide(c.scale); q.position.y = 0.3; q.quaternion.copy(inv); c.add(q); }
  const sunrise = glow('#ffd070', 24, 0.7), core = glow('#fffbe8', 7, 0.95); sunrise.position.set(-137, 11, -77); core.position.copy(sunrise.position); group.add(sunrise, core);
  const sand = [];
  for (let i = 0; i < 60; i++) { const x = -95 + r() * 40, z = -80 + r() * 32, n = near(x, z); if (n.d < 3.5 || n.season !== DESERT) continue; sand.push({ p: [x, onSand(x, z) + 0.05, z], s: [0.2 + r() * 0.4, 0.2 + r() * 0.3, 0.2 + r() * 0.4], e: [r(), r() * 6, 0], c: i % 3 ? '#b47c48' : '#789048' }); }
  group.add(many(lump(131, 0), std({ flatShading: true }), sand));

  // ---- 谷を渡る鳥 ----
  const birds = [];
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(), m = std({ color: '#f8f4ec' }); for (const s of [-1, 1]) { const wing = box(0.16, 0.03, 0.55, m, 0, 0, s * 0.28); g.add(wing); } g.add(ball3(0.1, m, 0, 0, 0, [2, 1, 1])); group.add(g); birds.push(g); }
  anim.push((t, w) => { birds.forEach((b, i) => { const a = t * 0.22 + i * 0.35, q = w.ball; b.visible = w.checkIndex < 2; b.position.set(27 + Math.cos(a) * (8 + i), 6 + Math.sin(a * 3 + i) * 0.5, 24 + Math.sin(a) * (7 + i * 0.6)); b.rotation.y = -a - Math.PI / 2; b.children[0].rotation.x = Math.sin(t * 7 + i) * 0.6; b.children[1].rotation.x = -b.children[0].rotation.x; }); });
}

// ---- 砂丘と、砂漠の果てへ続く壁 ----
const EAST = [[-93.6, -68.6], [-99, -71], [-105, -67.5], [-111, -68.5], [-117, -73.5], [-123, -73], [-129, -76], [-137, -77]];
const ripple = once(() => {
  const t = canvasTex(256, (g, S) => {
    g.fillStyle = '#fbf6ee'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 16; k++) for (const [dx, col, lw] of [[0, 'rgba(176,128,92,.2)', 3], [3.5, 'rgba(255,255,255,.7)', 3]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      for (let y = 0; y <= S; y += 8) g[y ? 'lineTo' : 'moveTo'](k * 16 + dx + Math.sin(y / S * TAU * 2 + k * 0.4) * 5, y);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});
function desertSand(group, r) {
  const x0 = -140, z0 = -100, nx = 100, nz = 66, step = 0.9;
  const along = (x, z) => { let d = 1e9; for (let i = 1; i < EAST.length; i++) { const [ax, az] = EAST[i - 1], [bx, bz] = EAST[i], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(x - ax - dx * k, z - az - dz * k)); } return d; };
  const H = [], N = [], MASK = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, n = near(x, z), base = gridH(x, z), ext = along(x, z);
    const inside = clamp(Math.min(i, nx - i, j, nz - j) / 8) * (n.season === DESERT || (x < -66 && n.d > 9) ? 1 : 0);
    const w = x * 0.93 + z * 0.37 + noise(x * 0.09, z * 0.09) * 7, p = (w / 9.5 % 1 + 1) % 1;
    const crest = (p < 0.76 ? smooth(p / 0.76) : 1 - (p - 0.76) / 0.24) * (0.8 + noise(x * 0.06 + 4, z * 0.06) * 3.2) * smooth((Math.min(n.d, ext) - 3) / 5);
    // 壁の裾に吹きよせた砂
    const d = Math.min(n.d, ext + 1), drift = smooth(1 - (d - 3) / 3.5) * (0.9 + noise(x * 0.4, z * 0.4) * 1.4);
    let y = base + 0.35 + crest + drift;
    if (n.d < 8) y = Math.min(y, Math.max(base + 0.3, n.y - 1.1));
    if (Math.hypot(x + 91, z + 59) < 4) y = base + 0.12;
    H.push(base - 1 + (y - base + 1) * inside); N.push(n); MASK.push(inside);
  }
  const at = (x, z) => { const fi = clamp((x - x0) / step / nx) * nx, fj = clamp((z - z0) / step / nz) * nz, i = Math.min(nx - 1, Math.floor(fi)), j = Math.min(nz - 1, Math.floor(fj)), u = fi - i, v = fj - j, h = (a, b) => H[b * (nx + 1) + a]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  const top = (x, z) => Math.max(at(x, z), gridH(x, z));
  // 朝日へ向かう壁。先ほど低く、小さくなる
  const pts = [];
  for (let i = 1; i < EAST.length; i++) for (let k = 0; k < 3; k++) {
    const [ax, az] = EAST[i - 1], [bx, bz] = EAST[i], x = ax + (bx - ax) * k / 3, z = az + (bz - az) * k / 3, far = clamp((-93 - x) / 44);
    pts.push(V3(x, Math.max(top(x, z) + 1.5, 10.2 - far * 2.4 + Math.sin(far * 17) * 1.1), z));
  }
  const wall = sheaf();
  wall.wall(pts.slice(0, 11), 1.3, 0.6, '#8c5434', '#e8b070', 16); wall.wall(pts.slice(10), 0.85, 0.45, '#985c48', '#f0bc80', 7);
  group.add(mesh(wall.geo(), std({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })));
  // 低い朝日の影は焼き込む。砂丘の稜と壁と塔が長い影を落とす
  const BLOCK = [...pts.map((p) => [p.x, p.z, 1, p.y + 0.6]), [-93.6, -72, 1.6, 12.6], [-80, -72.5, 1.4, 10.6], [-70, -55.5, 1.5, 13.6]];
  for (const s of SPINE) if (s.season === DESERT) for (let k = 0; k < 4; k++) BLOCK.push([s.a[0] + (s.b[0] - s.a[0]) * k / 4, s.a[2] + (s.b[2] - s.a[2]) * k / 4, 1.8, s.a[1] + (s.b[1] - s.a[1]) * k / 4]);
  const sx = -0.985, sz = -0.17, P = [], C = [], U = [], I = [], c = new THREE.Color(), dim = new THREE.Color('#a07070'), gold = new THREE.Color('#ffdc98');
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) {
    const x = x0 + i * step, z = z0 + j * step, y = H[k];
    let lit = 0;
    // 影の縁をやわらげるため、高さを 2 通りに変えて調べる
    for (const slope of [0.17, 0.27]) {
      let hit = false;
      for (let t = 1; t < 22 && !hit; t += 1) {
        const px = x + sx * t, pz = z + sz * t, ray = y + 0.1 + t * slope;
        hit = at(px, pz) > ray || BLOCK.some(([bx, bz, rad, bt]) => bt > ray && (px - bx) * (px - bx) + (pz - bz) * (pz - bz) < rad * rad);
      }
      if (!hit) lit += 0.5;
    }
    // 金色の光の帯
    const band = smooth(Math.sin((z + noise(x * 0.05, z * 0.05) * 9) * 0.55) * 1.5);
    c.set('#e6b47c').lerp(gold, band * 0.8).lerp(dim, (1 - lit) * 0.92);
    P.push(x, y, z); C.push(c.r, c.g, c.b); U.push((x * 0.93 + z * 0.37) / 11, (z * 0.93 - x * 0.37) / 11);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; if (MASK[a] + MASK[b] + MASK[d] + MASK[e] > 0) I.push(a, d, b, b, d, e); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
  const sand = mesh(G, std({ vertexColors: true, map: ripple() })); sand.castShadow = false; group.add(sand);
  // 遠い砂丘の背を行くらくだの列
  const line = new THREE.Group();
  for (let i = 0; i < 11; i++) { const c2 = camel(1), x = -104 - i * 2.5, z = -57.5 + Math.sin(i * 0.7) * 1.1 - i * 0.35; c2.updateMatrix(); for (const o of c2.children) line.add(mesh(o.geometry.clone().rotateY(Math.PI).scale(0.85, 0.85, 0.85).translate(x, top(x, z) + 0.1, z), std())); }
  const dark = std({ color: '#784830' }); line.children.forEach((o) => { o.material = dark; });
  group.add(weld(line));
  return top;
}

// ---- 空。春の朝・夕立・秋の金色・雪の夕暮れ・夜・砂漠の朝 ----
function paint(g, p, seed) {
  const r = rng(137 + seed);
  const q = g.createLinearGradient(0, 0, 0, H); p.stops.forEach(([y, c]) => q.addColorStop(y, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const soft = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const k = g.createRadialGradient(0, 0, 0, 0, 0, rx); k.addColorStop(0, `rgba(${col},${a})`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  for (let i = 0; i < p.stars; i++) { g.fillStyle = `rgba(255,246,220,${0.3 + r() * 0.7})`; const s = r() < 0.06 ? 3 : 1.6; g.fillRect(r() * W, r() * HOR, s, s); }
  if (p.disc) { const [x, y, rad, col, halo] = p.disc; soft(x, y, rad * 6, rad * 6, halo, 0.8); g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); }
  // 朝焼けの雲は横に長くたなびく
  for (let i = 0; i < (p.streaks || 0); i++) {
    const x = r() * W, y = 40 + r() * r() * -250 + 280, w = 110 + r() * 260;
    soft(x, y, w, 7 + r() * 13, i % 3 ? '255,150,128' : '176,128,184', 0.75);
    soft(x + 20, y + 7, w * 0.7, 4 + r() * 5, '255,226,150', 0.9);
  }
  for (let i = 0; i < p.puffs; i++) { const x = r() * W, y = 30 + r() * (HOR - 120), w = 40 + r() * 90; for (let k = 0; k < 9; k++) soft(x + (r() - 0.5) * w * 2.4, y - r() * w * 0.4, w * (0.5 + r() * 0.5), w * 0.4, p.cloud[k % p.cloud.length], 0.3); }
  // 遠くの山なみと、尾根を渡る壁
  p.ridges.forEach(([y, amp, col, fog], n) => {
    const line = []; let h = y;
    for (let x = 0; x <= W + 24; x += 24) { h += (r() - 0.5) * amp + (y - h) * 0.18; line.push([x, h - Math.abs(Math.sin(x * 0.006 + y)) * amp]); }
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H); line.forEach((p) => g.lineTo(...p)); g.lineTo(W, H); g.fill();
    if (n < 2 && p.wall) {
      g.strokeStyle = p.wall; g.lineWidth = 3 + n * 3; g.beginPath(); line.forEach(([x, v], i) => g[i ? 'lineTo' : 'moveTo'](x, v + 3 + n * 2)); g.stroke();
      g.fillStyle = p.wall; line.forEach(([x, v], i) => { if (i % 6 === n * 3) { g.fillRect(x - 5 - n * 3, v - 7 - n * 5, 10 + n * 6, 12 + n * 8); if (p.fire) { soft(x, v - 10 - n * 5, 22 + n * 10, 22 + n * 10, '255,150,40', 0.95); g.fillStyle = '#ffe090'; g.beginPath(); g.arc(x, v - 10 - n * 5, 2.5 + n, 0, TAU); g.fill(); g.fillStyle = p.wall; } } });
    }
    for (let i = 0; i < 16; i++) soft(r() * W, y + 25 + r() * 40, 90 + r() * 240, 9 + r() * 20, fog, 0.3 + r() * 0.35);
  });
}
const SKIES = [
  { stops: [[0, '#5ca0d8'], [0.3, '#bce0ec'], [0.4, '#ffe4d0'], [0.55, '#90b8c0'], [1, '#2c6478']], stars: 0, disc: [1150, 250, 34, '#fff8e0', '255,220,190'], puffs: 6, cloud: ['255,246,244'], wall: '#8c98a8', ridges: [[HOR, 44, '#98b4c8', '236,242,244'], [HOR + 110, 50, '#6c94a0', '222,236,232'], [HOR + 260, 40, '#487480', '190,218,216']] },
  { stops: [[0, '#26364c'], [0.25, '#54687c'], [0.4, '#b8bca8'], [0.6, '#4c6458'], [1, '#14281c']], stars: 0, disc: [240, 330, 20, '#fff4c0', '255,220,140'], puffs: 24, cloud: ['50,62,84', '130,142,162', '80,94,112'], wall: '#44545c', ridges: [[HOR, 44, '#587078', '170,188,188'], [HOR + 110, 50, '#38584c', '140,166,160'], [HOR + 260, 40, '#203c30', '100,134,122']] },
  { stops: [[0, '#4878b8'], [0.26, '#c8c8c0'], [0.4, '#ffd890'], [0.55, '#c08860'], [1, '#48241c']], stars: 0, disc: [300, 230, 36, '#fff4c8', '255,200,110'], puffs: 8, cloud: ['255,240,214', '232,180,150'], wall: '#8c6458', ridges: [[HOR, 44, '#b08c88', '255,226,184'], [HOR + 110, 50, '#98584c', '240,190,140'], [HOR + 260, 40, '#683028', '190,130,100']] },
  { stops: [[0, '#3c4088'], [0.2, '#8c68a8'], [0.33, '#ff9c80'], [0.4, '#ffd8a0'], [0.55, '#8c7cac'], [1, '#283058']], stars: 30, disc: [360, 370, 44, '#fff0c0', '255,170,110'], puffs: 7, cloud: ['255,166,150', '150,100,160'], wall: '#5c4c78', ridges: [[HOR, 48, '#9c84b0', '255,206,190'], [HOR + 110, 56, '#6c649c', '220,180,206'], [HOR + 260, 40, '#444878', '170,160,200']] },
  { stops: [[0, '#040824'], [0.24, '#14204c'], [0.38, '#3c3c74'], [0.42, '#6c5484'], [0.55, '#181c40'], [1, '#04060e']], stars: 520, disc: [1240, 110, 24, '#fffcec', '170,190,255'], puffs: 2, cloud: ['70,76,130'], wall: '#0c1028', fire: true, ridges: [[HOR, 48, '#2c3260', '96,90,150'], [HOR + 110, 56, '#191e42', '66,66,120'], [HOR + 260, 40, '#0c1028', '40,44,86']] },
  { stops: [[0, '#4890cc'], [0.28, '#c0dce0'], [0.4, '#fff0c4'], [0.55, '#e0b478'], [1, '#8c5430']], stars: 0, disc: [768, 372, 58, '#fffbe0', '255,208,120'], streaks: 26, puffs: 4, cloud: ['255,240,214'], wall: null, ridges: [[HOR, 30, '#d8a888', '255,232,196'], [HOR + 110, 34, '#c88c5c', '255,218,170'], [HOR + 260, 30, '#a86838', '236,188,140']] },
];
const skyCanvas = SKIES.map((p, i) => once(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), p, i); return c; }));

const LIGHT = [
  { sun: '#fff0d8', si: 2.5, sky: '#cce8fc', gnd: '#587060', fi: 1.15, haze: '#c4dce4', near: 30, far: 100, rim: '#ffe0e8' },
  { sun: '#b8c8e0', si: 1.25, sky: '#90a8c4', gnd: '#28383c', fi: 1.2, haze: '#647c8c', near: 26, far: 82, rim: '#a8c8f0' },
  { sun: '#ffd498', si: 2.8, sky: '#c8d0f0', gnd: '#6c3c28', fi: 0.95, haze: '#d8ac88', near: 30, far: 104, rim: '#ffb060' },
  { sun: '#ffac84', si: 1.7, sky: '#a4a0e8', gnd: '#46466c', fi: 1.15, haze: '#a488b0', near: 32, far: 110, rim: '#ff9cc0' },
  { sun: '#8ca0ff', si: 0.95, sky: '#5868b8', gnd: '#181c38', fi: 1.05, haze: '#1c2450', near: 40, far: 150, rim: '#ffa050' },
  { sun: '#ffd8b0', si: 1.6, sky: '#a8d4ff', gnd: '#806048', fi: 1.1, haze: '#e4d0c0', near: 30, far: 108, rim: '#ffd080' },
].map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v])));
let phase = 0, painted = -1, paintedOn = null, last = 0, pull = 0, look = V3(0, 0, 0), pulled = false;
const AIM = V3();

function mood(t, w, env) {
  const dt = Math.min(0.1, env.dt || 0.016), b = w.ball, i0 = w.checkIndex;
  const desert = i0 >= 8 && b.z < -55;
  const target = desert || w.done ? 5 : [0, 0, 0, 0.5, 1, 2, 2, 3, 3.5, 4][Math.max(0, i0 + 1)] ?? 4;
  const beaconing = !desert && !w.done && (i0 >= 8 || (i0 === 7 && b.y > 14.6));
  if (t < last || (Math.abs(target - phase) > 2.2)) phase = target;
  last = t;
  const goalPhase = beaconing ? 4 : target;
  phase += Math.sign(goalPhase - phase) * Math.min(Math.abs(goalPhase - phase), dt * (beaconing ? 1.1 : 0.35));
  const i = Math.min(4, Math.floor(phase)), k = smooth(phase - i), a = LIGHT[i], c = LIGHT[i + 1];
  env.sun.color.copy(a.sun).lerp(c.sun, k); env.sun.intensity = a.si + (c.si - a.si) * k;
  env.fill.color.copy(a.sky).lerp(c.sky, k); env.fill.groundColor.copy(a.gnd).lerp(c.gnd, k); env.fill.intensity = a.fi + (c.fi - a.fi) * k;
  env.rim.color.copy(a.rim).lerp(c.rim, k);
  LANDMAT?.color.copy(DAYLAND).lerp(NIGHTLAND, clamp(1 - Math.abs(phase - 4) * 2));
  env.haze.color.copy(a.haze).lerp(c.haze, k); env.haze.near = a.near + (c.near - a.near) * k; env.haze.far = a.far + (c.far - a.far) * k;
  const bg = env.scene.background;
  if (bg?.isCanvasTexture && bg.image.width === W) {
    const q = Math.round(phase * 20) / 20;
    if (q !== painted || bg !== paintedOn) {
      painted = q; paintedOn = bg;
      const g = bg.image.getContext('2d'), j = Math.min(4, Math.floor(q));
      g.globalAlpha = 1; g.drawImage(skyCanvas[j](), 0, 0);
      if (q > j) { g.globalAlpha = q - j; g.drawImage(skyCanvas[j + 1](), 0, 0); g.globalAlpha = 1; }
      bg.needsUpdate = true;
    }
  }
  // のろしの間は玉の後ろへ引いて、山の向こうまで見せる。谷の橋と雲海も少し引く
  let goal = 0; AIM.set(0, 0, 0);
  if (beaconing) { goal = 1; AIM.set(1, 4, -17); }
  // 昼の 3 場面は少し引いて、遠い尾根まで見せる
  else if (i0 >= 2 && i0 <= 6 && !w.done && !desert) { goal = 0.62; AIM.set(-3.5, 2.6, -7.5); }
  // 縦長は横が狭いので、視線をずらすと玉が画面の外へ出る
  if (env.camera.aspect < 1) AIM.multiplyScalar(0.3);
  pull += (goal - pull) * Math.min(1, dt * 1.4); look.lerp(AIM, Math.min(1, dt * 1.4));
  if (pull < 0.002) pull = 0;
  const fov = 30 + Math.round(pull * 250) / 10;
  if (env.camera.fov !== fov) { env.camera.fov = fov; env.camera.updateProjectionMatrix(); }
  if (pull || pulled) env.camera.lookAt(pull ? look.x : 0, pull ? look.y : 0, pull ? look.z : 0);
  pulled = pull > 0;
  finale(w, env, dt);
}
// 着いたあとは玉の後ろの低い視点。壁が朝日へ消えていく
let home = null, held = 0;
const EYE = V3(), SEE = V3(), UP = V3(0, 1, 0);
function finale(w, env, dt) {
  const cam = env.camera, on = w.done && w.ball.x < -80;
  if (!on) {
    if (home) { cam.position.copy(home.p); cam.near = home.near; cam.far = home.far; cam.fov = 30; cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); home = null; }
    held = 0; return;
  }
  home ||= { p: cam.position.clone(), near: cam.near, far: cam.far };
  held += dt;
  const tall = cam.aspect < 1;
  EYE.set(9 + Math.min(3, held * 0.4), 5.2 + Math.min(1, held * 0.12), 4.6).applyAxisAngle(UP, w.yaw);
  SEE.set(-24, 0.6, -5.5).applyAxisAngle(UP, w.yaw);
  cam.position.copy(EYE); cam.near = 0.5; cam.far = 320; cam.fov = tall ? 58 : 44; cam.updateProjectionMatrix(); cam.lookAt(SEE);
}

export default {
  ground: GROUND, dust: [-0.12, 0.16, '#fff0e8'], floor: FLOOR, trim: null, thick: 0.45,
  skirt: (w) => Math.max(1.2, Math.min(9, w.a[1] - height(w.a[0], w.a[2]) + 0.8)),
  mat, side, paint: bed, mover, rails, check, goal, build, mood,
  sky: (g) => { painted = -1; g.drawImage(skyCanvas[0](), 0, 0); },
};
