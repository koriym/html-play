// 大きな機械の見た目。夜明け前の町に立つ赤と青緑と象牙の機械が、下から順に目を覚まし、最後にふたから朝の太陽を押し出す
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -7, R = 0.3;
const RED = '#cf3a2c', TEAL = '#1f8f8a', IVORY = '#f4ead2', BRASS = '#e8b450', WOOD = '#b06a34', NAVY = '#22335a', STEEL = '#c9d2da', INK = '#241c28', SKIN = '#f0b890';
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
// 目覚める順。灯りの組の番号になる
const WAKE = ['belt', 'screw', 'screwtop', 'domino', 'bridge', 'wave', 'helix', 'hammer', 'strike', 'land', 'goal'];

// ───── 形をまとめる道具
const O = new THREE.Object3D();
const at = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return g.applyMatrix4(O.matrix); };
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cy = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);
const sp = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const tor = (r, t, a = 5, b = 24, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const tube = (pts, r, seg = 40, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, k, false);
const strut = (a, b, r, n = 6) => {
  const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};
const paint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, col = new THREE.Color(c), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const piece = (g, c, p, r, s) => paint(at(g, p, r, s), c);
const gearGeo = (r, t, n, hole = 0.25) => {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? r : r * 0.86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let k = 0; k < 5; k++) {
    const h = new THREE.Path(), a = k / 5 * TAU, b = a + TAU / 5 - 0.35;
    h.absarc(0, 0, r * 0.66, a, b, false); h.absarc(0, 0, r * hole, b, a, true); s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 5 });
  return g.translate(0, 0, -t / 2).rotateX(-Math.PI / 2);
};

// ───── 材質
const made = {};
const mk = (k, f) => (made[k] ||= f());
const enamel = () => mk('enamel', () => phys({ vertexColors: true, roughness: 0.28, clearcoat: 0.9, metalness: 0.05 }));
const metal = () => mk('metal', () => phys({ vertexColors: true, roughness: 0.24, metalness: 0.9 }));
const matte = () => mk('matte', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
// 色ごとに入れ物を分けず、頂点の色で塗り分けて材質ごとに 1 つにまとめる
const bins = () => {
  const m = new Map();
  const add = (mat, ...g) => { if (!m.has(mat)) m.set(mat, []); m.get(mat).push(...g); };
  return {
    e: (...g) => add(enamel(), ...g), m: (...g) => add(metal(), ...g), t: (...g) => add(matte(), ...g), add,
    flush(group, shadow = true) { for (const [mat, gs] of m) { const o = new THREE.Mesh(mergeGeometries(gs), mat); o.castShadow = o.receiveShadow = shadow; group.add(o); } m.clear(); return group; },
  };
};

// ───── 絵
const pic = (k, s, draw) => mk('p' + k, () => canvasTex(s, (g, n) => draw(g, n, rng(k.length * 97 + 11))));
const speckle = (g, s, r, n, dark, light) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? dark : light; g.globalAlpha = 0.08 + r() * 0.2; g.fillRect(r() * s, r() * s, 2 + r() * 8, 1 + r() * 3); } g.globalAlpha = 1; };
const rivet = (g, x, y, k = 8) => { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x + 2, y + 3, k, 0, TAU); g.fill(); g.fillStyle = '#f0c870'; g.beginPath(); g.arc(x, y, k, 0, TAU); g.fill(); g.fillStyle = '#fff4cc'; g.beginPath(); g.arc(x - k * 0.3, y - k * 0.3, k * 0.35, 0, TAU); g.fill(); };
// 塗った鉄板。2×2 の板を市松に並べて鋲を打つ
const plates = (k, a, b, line = BRASS) => pic(k, 512, (g, s, r) => {
  const h = s / 2;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    g.fillStyle = (i + j) & 1 ? b : a; g.fillRect(i * h, j * h, h, h);
    g.strokeStyle = line; g.lineWidth = 7; g.strokeRect(i * h + 16, j * h + 16, h - 32, h - 32);
    for (const [u, v] of [[34, 34], [h - 34, 34], [34, h - 34], [h - 34, h - 34]]) rivet(g, i * h + u, j * h + v);
  }
  speckle(g, s, r, 700, '#402010', '#fff6e0');
});
const planks = (k, hue, li) => pic(k, 512, (g, s, r) => {
  for (let i = 0; i < 6; i++) {
    g.fillStyle = `hsl(${hue + r() * 6},${52 + r() * 10}%,${li + r() * 9}%)`; g.fillRect(0, i * s / 6, s, s / 6);
    for (let j = 0; j < 26; j++) { g.strokeStyle = r() < 0.6 ? 'rgba(70,30,8,.3)' : 'rgba(255,215,150,.25)'; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = i * s / 6 + r() * s / 6; g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + 6, s * 0.7, y - 6, s, y); g.stroke(); }
    g.fillStyle = 'rgba(40,14,0,.7)'; g.fillRect(0, i * s / 6, s, 3); const x = r() * s; g.fillRect(x, i * s / 6, 3, s / 6); rivet(g, x + 16, i * s / 6 + s / 12, 5); rivet(g, x - 16, i * s / 6 + s / 12, 5);
  }
});
// 文字盤
const dialPic = (k, face, ink) => pic('dial' + k, 512, (g, s) => {
  const c = s / 2; g.fillStyle = face; g.fillRect(0, 0, s, s);
  g.strokeStyle = BRASS; g.lineWidth = 30; g.beginPath(); g.arc(c, c, c - 18, 0, TAU); g.stroke();
  g.strokeStyle = ink;
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = i % 5 ? c - 62 : c - 90; g.lineWidth = i % 5 ? 4 : 11; g.beginPath(); g.moveTo(c + Math.cos(a) * (c - 44), c + Math.sin(a) * (c - 44)); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); g.stroke(); }
  g.lineWidth = 16; g.strokeStyle = RED; g.beginPath(); g.arc(c, c, c - 120, Math.PI * 1.6, Math.PI * 1.95); g.stroke();
});
const dialMat = (k, face, ink = INK) => mk('dialm' + k, () => phys({ map: dialPic(k, face, ink), roughness: 0.25, clearcoat: 1, emissiveMap: dialPic(k, face, ink), emissive: lin('#ffd8a0'), emissiveIntensity: 0.15 }));

const floorMat = (map, o = {}) => phys({ map, vertexColors: true, roughness: 0.34, clearcoat: 0.6, ...o });
const MATS = {
  parlor: () => floorMat(plates('parlor', IVORY, '#e2d2ac', TEAL)),
  station: () => floorMat(plates('station', '#b9342a', '#a02a22')),
  court: () => floorMat(plates('court', '#2a9c95', '#1d807c', IVORY)),
  tower: () => floorMat(plates('tower', IVORY, '#d8473a')),
  sweets: () => floorMat(planks('walnut', 22, 38)),
  fair: () => floorMat(plates('fair', '#e9dcb8', '#2a8f8a', BRASS)),
  main: () => floorMat(planks('oak', 30, 52)),
  petal: () => floorMat(plates('petal', '#d4493c', '#b73429', IVORY)),
  bed: () => floorMat(plates('bed', '#6d7a90', '#56627a', '#ffcf6a'), { metalness: 0.5 }),
  wall: () => floorMat(plates('wall', IVORY, '#d24a3a', BRASS)),
  // 布のベルトの滑り台。象牙と赤の縞
  slide: () => floorMat(pic('slide', 512, (g, s, r) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i & 1 ? '#c8382c' : IVORY; g.fillRect(0, i * s / 8, s, s / 8); }
    g.fillStyle = BRASS; for (let x = 0; x < s; x += s / 4) { g.beginPath(); g.moveTo(x + 40, s / 2 - 60); g.lineTo(x + 100, s / 2); g.lineTo(x + 40, s / 2 + 60); g.lineTo(x + 40, s / 2 + 26); g.lineTo(x + 66, s / 2); g.lineTo(x + 40, s / 2 - 26); g.closePath(); g.fill(); }
    speckle(g, s, r, 900, '#402010', '#ffffff');
  }), { side: THREE.DoubleSide }),
  // 波の床。象牙と青緑の板の帯。横の筋が波の形を見せる
  wave: () => floorMat(pic('wave', 512, (g, s) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#f6ecd2', '#2b9d96', '#f6ecd2', '#e2584a'][i % 4]; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = 'rgba(30,20,10,.55)'; g.fillRect(i * s / 8, 0, 6, s); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) rivet(g, i * s / 8 + s / 16, j * s / 4 + s / 8, 6);
  }), { side: THREE.DoubleSide }),
  // 螺旋の滑り。深い青緑の琺瑯に象牙の矢
  helix: () => floorMat(pic('helix', 512, (g, s, r) => {
    g.fillStyle = '#17706e'; g.fillRect(0, 0, s, s);
    speckle(g, s, r, 800, '#002020', '#c0fff0');
    g.strokeStyle = IVORY; g.lineWidth = 20; for (let x = 0; x < s; x += s / 2) { g.beginPath(); g.moveTo(x + 40, s / 2 - 90); g.lineTo(x + 130, s / 2); g.lineTo(x + 40, s / 2 + 90); g.stroke(); }
    g.fillStyle = BRASS; for (const y of [0.12, 0.88]) g.fillRect(0, y * s - 8, s, 16);
    for (let x = 30; x < s; x += 64) for (const y of [0.12, 0.88]) rivet(g, x, y * s, 7);
  }), { side: THREE.DoubleSide }),
};
const SIDE = { parlor: TEAL, station: '#8e241c', court: '#14605c', tower: '#a82c22', sweets: '#6a3416', fair: '#176a68', main: '#7a3e1c', petal: '#8e241c', bed: '#37405a', wall: '#a82c22', slide: '#8e241c', wave: '#a02a22', helix: '#0e4a4a', table: '#6a3416' };

// 灯り。組ごとに材質を分け、その仕掛けが起きると点く
const bulbs = WAKE.map(() => new THREE.MeshStandardMaterial({ color: '#4a3a24', emissive: lin('#ffc766'), emissiveIntensity: 0.15, roughness: 0.3 }));
const glowMat = new THREE.MeshStandardMaterial({ color: '#3a2a10', emissive: lin('#ffd27a'), emissiveIntensity: 2.2 });

// 小さな働き手。背丈は 0.8 ほど
const person = (cap, shirt, legs = NAVY) => {
  const g = new THREE.Group(), b = bins();
  b.t(piece(cy(0.06, 0.07, 0.24, 6), legs, [-0.08, 0.12, 0]), piece(cy(0.06, 0.07, 0.24, 6), legs, [0.08, 0.12, 0]));
  b.t(piece(cy(0.11, 0.17, 0.3, 8), shirt, [0, 0.39, 0]), piece(sp(0.135), SKIN, [0, 0.66, 0]), piece(sp(0.022, 6, 4), INK, [-0.05, 0.68, 0.125]), piece(sp(0.022, 6, 4), INK, [0.05, 0.68, 0.125]));
  b.e(piece(new THREE.SphereGeometry(0.15, 10, 5, 0, TAU, 0, Math.PI / 2), cap, [0, 0.72, 0]), piece(cy(0.2, 0.2, 0.03, 10), cap, [0, 0.72, 0.05]));
  b.flush(g);
  const arm = (side) => {
    const a = new THREE.Group(), q = bins();
    q.t(piece(cy(0.04, 0.045, 0.28, 6), shirt, [0, -0.13, 0]), piece(sp(0.055, 6, 4), SKIN, [0, -0.29, 0]));
    q.flush(a); a.position.set(side * 0.16, 0.5, 0); g.add(a); return a;
  };
  return { g, l: arm(-1), r: arm(1) };
};

// ふきだしの字（居眠りの z）
const zTex = () => pic('zzz', 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#eef4ff'; g.strokeStyle = '#22335a'; g.lineWidth = 8; g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('Z', 64, 68); g.fillText('Z', 64, 68); });
const puffTex = () => pic('puff', 128, (g) => { g.clearRect(0, 0, 128, 128); const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.55, 'rgba(240,240,255,.5)'); q.addColorStop(1, 'rgba(230,230,250,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
const sprite = (map, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity })); s.scale.setScalar(size); return fx(s); };

// ───── 仕掛け
function seesaw(m, { anim }) {
  const g = new THREE.Group(), beam = new THREE.Group(), b = bins();
  const L = m.len, W = m.hw;
  b.e(piece(bx(L * 2, 0.18, W * 2), IVORY, [0, -0.09, 0]));
  for (const s of [-1, 1]) {
    b.e(piece(bx(L * 2, 0.24, 0.12), RED, [0, -0.08, s * (W + 0.04)]));
    b.m(piece(cy(0.34, 0.26, 0.26, 12), BRASS, [s * (L - 0.25), -0.34, 0]), piece(tor(0.12, 0.04, 4, 12), BRASS, [s * (L - 0.25), -0.56, 0]));
  }
  for (let i = -3; i <= 3; i++) b.e(piece(bx(0.07, 0.02, W * 1.6), i % 2 ? TEAL : RED, [i * L / 3.6, 0.005, 0]));
  b.flush(beam); beam.position.set(m.x, m.y, m.z); g.add(beam);
  // 支柱と、傾きを指す大きな計器
  b.m(piece(cy(0.16, 0.16, W * 2 + 0.6, 10), STEEL, [m.x, m.y - 0.32, m.z], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) b.e(piece(cy(0.2, 0.34, m.y - 0.3 - GROUND, 10), TEAL, [m.x, (m.y - 0.3 + GROUND) / 2, m.z + s * (W + 0.3)]));
  b.flush(g);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32), dialMat('ivory', IVORY)); dial.position.set(m.x, m.y + 0.45, m.z - W - 0.75); g.add(dial);
  const needle = new THREE.Mesh(at(bx(0.07, 0.62, 0.04), [0, 0.3, 0]), mk('needle', () => phys({ color: RED, roughness: 0.3, clearcoat: 1 }))); needle.position.set(m.x, m.y + 0.45, m.z - W - 0.71); g.add(needle);
  b.m(piece(tor(0.88, 0.09, 5, 32), BRASS, [m.x, m.y + 0.45, m.z - W - 0.76]));
  b.e(piece(cy(0.1, 0.1, 1.2, 8), TEAL, [m.x, m.y - 0.6, m.z - W - 0.76]));
  b.flush(g);
  anim.push(() => { beam.rotation.z = m.a; needle.rotation.z = m.a * 5; });
  return g;
}

function pendulum(m, { anim }) {
  const g = new THREE.Group(), swing = new THREE.Group(), b = bins();
  b.m(piece(cy(0.055, 0.055, m.len, 8), STEEL, [0, -m.len / 2, 0]), piece(cy(0.16, 0.16, 0.3, 10), BRASS, [0, 0, 0], [Math.PI / 2, 0, 0]));
  b.e(piece(cy(m.r * 1.15, m.r * 1.15, 0.42, 20), RED, [0, -m.len, 0], [Math.PI / 2, 0, 0]));
  b.m(piece(tor(m.r * 1.15, 0.07, 5, 24), BRASS, [0, -m.len, 0.21]), piece(tor(m.r * 1.15, 0.07, 5, 24), BRASS, [0, -m.len, -0.21]), piece(sp(0.17), BRASS, [0, -m.len, 0.24]));
  b.flush(swing); swing.position.set(m.x, m.y, m.z); g.add(swing);
  // 手前を塞がないように、奥側の柱から腕を出して吊る
  b.e(piece(cy(0.08, 0.11, m.y + 0.2 - GROUND, 8), TEAL, [m.x - 2.85, (m.y + 0.2 + GROUND) / 2, m.z]));
  b.m(piece(sp(0.13), BRASS, [m.x - 2.85, m.y + 0.3, m.z]), piece(sp(0.13), BRASS, [m.x + 0.15, m.y + 0.16, m.z]));
  b.e(piece(bx(3, 0.1, 0.1), TEAL, [m.x - 1.35, m.y + 0.16, m.z]));
  b.flush(g);
  anim.push(() => { swing.rotation.z = m.th; });
  return g;
}

// ───── 背景の町と機械の胴
// 町は区画ごとに形を変える。工場・川と橋・時計台の広場・高い建物・丸屋根の公園・家並み
const riverX = (z) => z - 9 - 2.6 * Math.sin(z * 0.17);
const district = (x, z) => {
  if (Math.abs(x - riverX(z)) < 4.2) return 'river';
  if (x + z > 36 || x > 26) return 'factory';
  if (Math.hypot(x + 3, z + 1) < 10) return 'plaza';
  if (x + z < -30) return 'park';
  if (x + z < -5) return 'tall';
  return 'house';
};
const pick = (r, list) => list[Math.floor(r() * list.length)];
function town(group, anim) {
  const r = rng(91), X0 = -50, Z0 = -54, SPAN = 112, AVE = [[16, 'x'], [-8, 'z'], [34, 'z'], [-14, 'x']];
  const ground = pic('city', 2048, (g, s) => {
    const k = s / SPAN, px = (x) => (x - X0) * k, pz = (z) => (z - Z0) * k;
    const tint = { house: '#3e3656', factory: '#4a3434', plaza: '#5a4a50', tall: '#22304e', park: '#24483c', river: '#3a4466' };
    for (let x = X0; x < X0 + SPAN; x += 1) for (let z = Z0; z < Z0 + SPAN; z += 1) { g.fillStyle = tint[district(x + 0.5, z + 0.5)]; g.fillRect(px(x), pz(z), k + 1, k + 1); }
    const road = (w, col) => { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); for (let v = -50; v <= 64; v += 6) { g.moveTo(px(v), 0); g.lineTo(px(v), s); g.moveTo(0, pz(v + 4)); g.lineTo(s, pz(v + 4)); } g.stroke(); };
    road(0.9, '#8a7280');
    for (const [v, axis] of AVE) { g.strokeStyle = '#e0a868'; g.lineWidth = 1.7 * k; g.beginPath(); if (axis === 'x') { g.moveTo(px(v), 0); g.lineTo(px(v), s); } else { g.moveTo(0, pz(v)); g.lineTo(s, pz(v)); } g.stroke(); }
    // 広場の同心円
    for (const [rr, col] of [[9, '#8a6a58'], [7.6, '#c8a878'], [6, '#7a5a5a'], [3.4, '#c8a878']]) { g.fillStyle = col; g.beginPath(); g.arc(px(-3), pz(-1), rr * k, 0, TAU); g.fill(); }
    // 川と石の岸
    const river = (w, col) => { g.strokeStyle = col; g.lineWidth = w * k; g.lineJoin = 'round'; g.beginPath(); for (let z = Z0; z <= Z0 + SPAN; z += 1) g.lineTo(px(riverX(z)), pz(z)); g.stroke(); };
    river(6.4, '#b89c80'); river(5.4, '#14426a'); river(3.6, '#1d5f8a');
    for (let i = 0; i < 420; i++) { const z = Z0 + r() * SPAN, x = riverX(z) + (r() - 0.5) * 4.4; g.fillStyle = r() < 0.6 ? 'rgba(255,196,110,.75)' : 'rgba(160,220,255,.7)'; g.fillRect(px(x), pz(z), (0.4 + r() * 0.8) * k, 0.09 * k); }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN), new THREE.MeshStandardMaterial({ map: ground, roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(X0 + SPAN / 2, GROUND, Z0 + SPAN / 2); floor.receiveShadow = true; group.add(floor);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: '#2a2c4a', roughness: 1 }));
  under.rotation.x = -Math.PI / 2; under.position.set(6, GROUND - 0.1, 2); group.add(under);

  const lists = { box: [], pyr: [], saw: [], pipe: [], dome: [], tree: [], light: [], lamp: [] };
  const add = (k, p, sc, c, ry = 0) => lists[k].push({ p, s: sc, c, ry });
  const windows = (x, z, w, d, y, col, n = 1) => { for (let i = 0; i < n; i++) { const off = (i + 0.5) / n - 0.5; if (r() < 0.8) add('light', [x + w / 2 + 0.02, y, z + off * d], [0.03, 0.34, Math.min(0.3, d / n * 0.5)], col); if (r() < 0.8) add('light', [x + off * w, y, z + d / 2 + 0.02], [Math.min(0.3, w / n * 0.5), 0.34, 0.03], col); } };
  const smoke = [];
  for (let x = -44; x <= 56; x += 6) for (let z = -48; z <= 52; z += 6) {
    // 道は x=10+6i、z=8+6j。建物はその間の区画に置く
    const cx = x + 1, cz = z - 1, kind = district(cx, cz), under0 = cx > -4 && cx < 40 && cz > -6 && cz < 36;
    if (kind === 'factory') {
      const n = 3, w = 4.4, h = 1.1 + r() * 0.5;
      add('box', [cx, GROUND + h / 2, cz], [w, h, 3.6], pick(r, ['#a4604a', '#8a5048', '#b07a54']));
      for (let i = 0; i < n; i++) add('saw', [cx - w / 2 + (i + 0.5) * w / n, GROUND + h, cz], [w / n, 1.5, 3.6], pick(r, ['#c8c0b0', '#8aa0a8']));
      windows(cx, cz, w, 3.6, GROUND + h * 0.5, '#ffa040', 4);
      if (r() < 0.75) {
        const ax = cx + (r() - 0.5) * 3, az = cz - 2.2, ch = 4 + r() * 2.2;
        add('pipe', [ax, GROUND + ch / 2, az], [0.36, ch, 0.36], '#b0503c'); add('pipe', [ax, GROUND + ch, az], [0.46, 0.3, 0.46], '#e8dcc0'); add('pipe', [ax, GROUND + ch * 0.75, az], [0.39, 0.25, 0.39], '#e8dcc0');
        if (!under0 || r() < 0.4) smoke.push([ax, GROUND + ch + 0.3, az]);
      }
    } else if (kind === 'tall') {
      for (const [dx, dz] of [[-1.2, -1], [1.3, 1.1]]) {
        const w = 1.6 + r() * 0.8, h = (under0 ? 2.5 : 4) + r() * 4, c = pick(r, ['#5a78a8', '#44608c', '#8a7cac', '#3e8090']);
        add('box', [cx + dx, GROUND + h / 2, cz + dz], [w, h, w], c); add('box', [cx + dx, GROUND + h + 0.12, cz + dz], [w + 0.25, 0.24, w + 0.25], '#e8d8b8');
        add('box', [cx + dx, GROUND + h + 0.6, cz + dz], [w * 0.5, 0.75, w * 0.5], c); add('pipe', [cx + dx, GROUND + h + 1.6, cz + dz], [0.06, 1.3, 0.06], '#e8c070'); add('lamp', [cx + dx, GROUND + h + 2.3, cz + dz], [0.14, 0.14, 0.14], '#ff6a5a');
        for (let y = 0.8; y < h - 0.3; y += 0.85) windows(cx + dx, cz + dz, w, w, GROUND + y, '#cfe8ff', 2);
      }
    } else if (kind === 'park') {
      if (r() < 0.45) {
        const rr = 1.3 + r() * 0.9, h = 1.2 + r() * 1.4;
        add('pipe', [cx, GROUND + h / 2, cz], [rr, h, rr], '#f0e4cc'); add('dome', [cx, GROUND + h, cz], [rr * 1.08, rr, rr * 1.08], pick(r, ['#2f9a8c', '#d0523a', '#e8b450']));
        add('pipe', [cx, GROUND + h + rr + 0.3, cz], [0.07, 0.8, 0.07], '#f0c060'); windows(cx, cz, rr * 1.7, rr * 1.7, GROUND + h * 0.55, '#ffd27a', 2);
      } else for (let i = 0; i < 6; i++) { const tx = cx + (r() - 0.5) * 4.4, tz = cz + (r() - 0.5) * 4.4, q = 0.55 + r() * 0.5; add('pipe', [tx, GROUND + 0.4, tz], [0.1, 0.8, 0.1], '#8a5a40'); add('dome', [tx, GROUND + 0.7, tz], [q, q * 1.3, q], pick(r, ['#3e8a5a', '#2e7a6a', '#c88a5a'])); }
    } else if (kind === 'house') {
      for (const [dx, dz] of [[-1.4, -1.2], [1.3, -0.7], [-0.2, 1.4]]) {
        const w = 1.2 + r() * 0.9, h = 0.8 + r() * 1.4;
        add('box', [cx + dx, GROUND + h / 2, cz + dz], [w, h, w], pick(r, ['#b8aca8', '#90a8b0', '#b89098', '#98a0bc']));
        add('pyr', [cx + dx, GROUND + h + w * 0.3, cz + dz], [w * 0.8, w * 0.6, w * 0.8], pick(r, ['#a84440', '#2a7680', '#84404c', '#3c5890']), Math.PI / 4);
        windows(cx + dx, cz + dz, w, w, GROUND + h * 0.55, '#ffd27a');
      }
    }
  }
  // 街灯の列。大通りは密に、明るく
  for (let v = -44; v <= 58; v += 6) for (let u = -46; u <= 56; u += 3.2) for (const [x, z] of [[v + 0.55, u], [u, v + 4.55]]) if (district(x, z) !== 'river' && district(x, z) !== 'plaza') add('lamp', [x, GROUND + 0.55, z], [0.07, 0.07, 0.07], '#ffc870');
  for (const [v, axis] of AVE) for (let u = -46; u <= 56; u += 1.5) for (const o of [-0.95, 0.95]) { const x = axis === 'x' ? v + o : u, z = axis === 'x' ? u : v + o; add('lamp', [x, GROUND + 0.7, z], [0.11, 0.11, 0.11], '#ffdc90'); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; add('lamp', [-3 + Math.cos(a) * 7.6, GROUND + 0.5, -1 + Math.sin(a) * 7.6], [0.17, 0.17, 0.17], '#ffe4a0'); }

  // 橋。川をまたぐ赤い太鼓橋
  const b = bins();
  for (const z of [-32, -16, 2, 8, 17, 29, 40]) {
    const cx = riverX(z), arc = (u) => [cx + u * 4, GROUND + 0.25 + 1.3 * (1 - u * u), z];
    for (let i = 0; i < 10; i++) { const u = -1 + (i + 0.5) / 5, q = arc(u); b.e(piece(bx(0.84, 0.18, 1.8), IVORY, q, [0, 0, -Math.atan(2.6 * u / 4)])); }
    for (const sd of [-0.85, 0.85]) {
      b.e(paint(tube(Array.from({ length: 11 }, (_, i) => { const q = arc(-1 + i / 5); return [q[0], q[1] + 0.55, z + sd]; }), 0.12, 20, 5), RED));
      for (let i = 0; i <= 4; i++) { const q = arc(-1 + i / 2); b.e(piece(cy(0.08, 0.08, 0.6, 5), RED, [q[0], q[1] + 0.3, z + sd])); add('lamp', [q[0], q[1] + 0.8, z + sd], [0.14, 0.14, 0.14], '#ffe0a0'); }
    }
  }
  // 時計台。広場の真ん中と、屋上から見える公園の奥
  const faces = [];
  for (const [tx, tz, h] of [[-4.5, -1.5, 8.6], [-20, -18, 7]]) {
    b.e(piece(bx(3, 1.2, 3), IVORY, [tx, GROUND + 0.6, tz]), piece(bx(2, h, 2), '#c8503c', [tx, GROUND + h / 2, tz]), piece(bx(2.5, 2.3, 2.5), IVORY, [tx, GROUND + h + 0.9, tz]), piece(cone(2.1, 2.6, 4), TEAL, [tx, GROUND + h + 3.35, tz], [0, Math.PI / 4, 0]), piece(sp(0.3), BRASS, [tx, GROUND + h + 4.8, tz]));
    for (let y = 2; y < h - 0.5; y += 1.6) windows(tx, tz, 2, 2, GROUND + y, '#ffd27a');
    faces.push([tx + 1.27, GROUND + h + 0.9, tz, Math.PI / 2], [tx, GROUND + h + 0.9, tz + 1.27, 0]);
  }
  for (const [x, y, z, ry] of faces) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), glowMat); f.position.set(x, y, z); f.rotation.y = ry; group.add(f);
    const nx = Math.sin(ry) * 0.04, nz = Math.cos(ry) * 0.04;
    b.t(piece(bx(0.1, 0.7, 0.04), INK, [x + nx, y + 0.28, z + nz], [0, ry, 0]), piece(bx(0.5, 0.1, 0.04), INK, [x + nx + Math.cos(ry) * 0.2, y, z + nz - Math.sin(ry) * 0.2], [0, ry, 0]));
  }
  b.flush(group, false);

  const many = (geo, mat, list) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((q, i) => { o.position.set(...q.p); o.scale.set(...q.s); o.rotation.y = q.ry; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(q.c).multiplyScalar(mat.isMeshBasicMaterial ? 1 : 0.8)); });
    group.add(im); return im;
  };
  const sawShape = new THREE.Shape([[-0.5, 0], [0.5, 0], [-0.5, 0.7]].map((q) => new THREE.Vector2(...q)));
  const wall = new THREE.MeshStandardMaterial({ roughness: 0.75 });
  many(bx(1, 1, 1), wall, lists.box);
  many(new THREE.ConeGeometry(1, 1, 4), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), lists.pyr);
  many(new THREE.ExtrudeGeometry(sawShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.25, flatShading: true }), lists.saw);
  many(cy(1, 1, 1, 10), wall, lists.pipe);
  many(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.2 }), lists.dome);
  const win = new THREE.MeshBasicMaterial(), lamps = new THREE.MeshBasicMaterial();
  many(bx(1, 1, 1), win, lists.light);
  many(new THREE.OctahedronGeometry(1), lamps, lists.lamp);
  const puffs = smoke.slice(0, 14).flatMap((q) => [0, 1, 2].map((i) => { const sm = sprite(puffTex(), 1, 0.4); sm.material.color.set('#c8b0c0'); group.add(sm); return { sm, q, i }; }));
  // 朝になると窓と街灯は薄れる
  anim.push((t, w) => {
    const k = w.done ? Math.max(0.55, 1.15 - (w.t - (w.kk.t.goal ?? w.t)) * 0.25) : 1.15; win.color.setScalar(k); lamps.color.setScalar(k * 1.1);
    for (const p of puffs) { const u = (t * 0.16 + p.i / 3 + p.q[0] * 0.07) % 1; p.sm.position.set(p.q[0] + u * 1.6, p.q[1] + u * 2.6, p.q[2] - u); p.sm.scale.setScalar(0.6 + u * 1.8); p.sm.material.opacity = (1 - u) * 0.55 * clamp01(u * 5); }
  });
}

// 道を支える柱。真ん中の 1 本と、四隅へ開く腕木。手前を細くして玉を隠さない
function legs(b, x, z, w, d, top) {
  const cx = x + w / 2, cz = z + d / 2, h = top - GROUND;
  b.e(piece(cy(0.24, 0.36, h, 10), RED, [cx, GROUND + h / 2, cz]));
  for (const y of [top - 1.5, GROUND + h * 0.45, GROUND + 0.3]) b.m(piece(cy(0.38, 0.38, 0.16, 10), BRASS, [cx, y, cz]));
  for (const [px, pz] of [[x + 0.4, z + 0.4], [x + w - 0.4, z + 0.4], [x + w - 0.4, z + d - 0.4], [x + 0.4, z + d - 0.4]]) b.e(paint(strut([cx, top - 1.5, cz], [px, top, pz], 0.1), TEAL));
}

// 前半の道の下で燃える炉。銅の胴に橙の焚き口、そこから立つガラス管を光の粒が上る
const forgeLights = [];
function forges(group, anim) {
  const b = bins(), fire = new THREE.MeshBasicMaterial(), glass = new THREE.MeshStandardMaterial({ color: '#bfe8f0', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.4, depthWrite: false });
  const haloTex = pic('halo', 128, (g) => { g.clearRect(0, 0, 128, 128); const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,190,90,1)'); q.addColorStop(0.35, 'rgba(255,120,30,.55)'); q.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const halos = [];
  const COPPER = '#d8783c';
  for (const [x, y, z, size] of [[37.2, -0.6, 36.6, 1.25], [31.4, -1.6, 36.4, 1], [27.2, -1.4, 31.6, 1.35], [22.6, -2.4, 33.2, 0.9], [21.5, 1.6, 27.2, 1], [13.5, 2.6, 28.2, 1.1]]) {
    b.m(piece(cy(size, size, size * 2.1, 18), COPPER, [x, y, z], [0, 0, Math.PI / 2]), piece(sp(size, 14, 8), COPPER, [x - size * 1.05, y, z], [0, 0, 0], [0.45, 1, 1]), piece(sp(size, 14, 8), COPPER, [x + size * 1.05, y, z], [0, 0, 0], [0.45, 1, 1]));
    for (const o of [-0.7, 0, 0.7]) b.m(piece(tor(size * 1.03, 0.07, 5, 24), BRASS, [x + o * size, y, z], [0, Math.PI / 2, 0]));
    b.m(piece(cy(0.14, 0.18, y - GROUND, 8), COPPER, [x, (y + GROUND) / 2, z]), piece(tor(size * 0.55, 0.11, 6, 20), BRASS, [x, y - 0.05, z + size * 1.01]));
    b.add(fire, at(new THREE.CircleGeometry(size * 0.55, 20), [x, y - 0.05, z + size * 1.02]));
    for (const o of [-0.28, 0, 0.28]) b.m(piece(bx(0.07, size * 1.05, 0.07), INK, [x + o * size, y - 0.05, z + size * 1.06]));
    const h = sprite(haloTex, size * 3.6); h.material.blending = THREE.AdditiveBlending; h.position.set(x, y, z + size * 1.5); group.add(h); halos.push(h);
  }
  b.flush(group, false);
  const beads = [], bead = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.46, 0.12) });
  // 管は道より低い所か、奥側だけを通す
  for (const pts of [[[37.2, 0.5, 36.6], [36, 0.6, 37.2], [33.6, 0.3, 37], [31.4, -0.7, 36.4]], [[27.2, -0.2, 31.6], [28.2, 0.7, 29.8], [27.6, 1.1, 28], [25.6, 0.8, 27]], [[22.6, -1.6, 33.2], [20.6, 0.6, 30.4], [20.8, 3, 28], [21.4, 4.6, 27.4]], [[13.5, 3.7, 28.2], [16, 5, 28.6], [19, 3.6, 28.2], [21.5, 2.6, 27.2]]]) {
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
    const shell = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.19, 8), glass); group.add(shell);
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 5), bead); group.add(core);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(sp(0.11, 8, 6), bead); group.add(m); beads.push({ m, curve, u: i / 5 }); }
    for (const u of [0, 0.5, 1]) { const q = curve.getPoint(u); const ring = new THREE.Mesh(tor(0.22, 0.06, 5, 14), mk('brassPlain', () => phys({ color: BRASS, metalness: 0.9, roughness: 0.25 }))); ring.position.copy(q); ring.lookAt(q.clone().add(curve.getTangent(u))); group.add(ring); }
  }
  forgeLights.length = 0;
  for (const [x, y, z] of [[36, -2.6, 40], [27, -1.6, 34.5], [19, 1.5, 31]]) { const l = new THREE.PointLight('#ff7a20', 16, 13, 1.6); l.position.set(x, y, z); group.add(l); forgeLights.push(l); }
  anim.push((t) => {
    const fl = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 27) * 0.05, k = 1 - state.dawn * 0.6 - state.fin * 0.4;
    fire.color.setRGB(2.4 * fl, 0.85 * fl, 0.12);
    halos.forEach((h, i) => { h.material.opacity = Math.max(0, k) * (0.3 + 0.06 * Math.sin(t * 9 + i)); });
    for (const l of forgeLights) l.intensity = 16 * fl * Math.max(0.15, k);
    for (const q of beads) q.m.position.copy(q.curve.getPoint((q.u + t * 0.22) % 1));
  });
}

// 大ハンマー。打つ前は影が玉へ落ち、当たると輪と閃光、飛ぶ玉は尾を引く
function impact(group, anim) {
  const hit = [7.2, 4.06, 1.6];
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#120818', transparent: true, depthWrite: false, opacity: 0 }));
  shade.rotation.x = -Math.PI / 2; shade.position.set(hit[0], 4.035, hit[2] + 0.15); group.add(fx(shade));
  const glowing = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 });
  const rings = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), glowing(['#fff2c0', '#ffa040', '#7affe0'][i])); group.add(fx(m)); return m; });
  const dot = pic('dot', 64, (g) => { g.clearRect(0, 0, 64, 64); const q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.4, 'rgba(255,180,70,.7)'); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const glow = (size) => { const m = sprite(dot, size, 0); m.material.blending = THREE.AdditiveBlending; group.add(m); return m; };
  const flash = glow(3), tail = Array.from({ length: 16 }, () => glow(0.8));
  // 打つ前は台に炉の光を敷き、ハンマーの影を台と玉の上半分に落とす
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), glowing('#c86a18')); pool.rotation.x = -Math.PI / 2; pool.position.set(hit[0], 4.028, hit[2] + 0.15); group.add(fx(pool));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshBasicMaterial({ color: '#120818', transparent: true, depthWrite: false, opacity: 0 }));
  group.add(fx(cap));
  anim.push((t, w) => {
    const h = since(w, 'hammer'), s = since(w, 'strike'), ball = w.ball, wait = h >= 0 && s < 0;
    shade.material.opacity = wait ? 0.8 * smooth(h / 1.8) : 0; shade.scale.setScalar(2.6 - 1.5 * smooth(h / 2.2));
    rings.forEach((m, i) => {
      const u = (s - i * 0.07) / 0.6; m.visible = s >= 0 && u > 0 && u < 1;
      // 1 枚目は床を広がり、残りは打った向きに立つ
      m.position.set(hit[0], hit[1] + i * 0.4, hit[2] - i * 0.35); m.rotation.x = i ? -0.62 : -Math.PI / 2; m.scale.setScalar(0.5 + Math.sqrt(clamp01(u)) * (3.4 - i * 0.7)); m.material.opacity = (1 - clamp01(u)) * 0.95;
    });
    flash.position.set(hit[0], hit[1] + 0.05, hit[2]); flash.visible = s >= 0 && s < 0.22; flash.material.opacity = 0.85 * (1 - clamp01(s / 0.22));
    const k = smooth(h / 1.8);
    pool.material.opacity = wait ? 0.55 * k : 0; cap.visible = wait; cap.material.opacity = 0.72 * k;
    cap.position.set(ball.x, ball.y, ball.z); cap.scale.setScalar((phys.R ?? 0.35) * 1.05);
    // 尾は打った場所へ向けて、玉の後ろへ短く伸ばす
    const flying = s >= 0.06 && s < 1.4 && !w.done;
    const dx = hit[0] - ball.x, dy = hit[1] - ball.y, dz = hit[2] - ball.z, d = Math.hypot(dx, dy, dz) || 1;
    tail.forEach((m, i) => {
      const u = (i + 1) * 0.2; m.visible = flying && u < d; if (!m.visible) return;
      m.position.set(ball.x + dx / d * u, ball.y + dy / d * u, ball.z + dz / d * u); m.scale.setScalar(0.85 * (1 - i / 19)); m.material.opacity = 0.85 * (1 - i / 16);
    });
  });
}

// ───── 組み立て
const state = { dawn: 0, fin: 0 };

const since = (w, name) => { const at0 = w.kk?.t[name]; return at0 === undefined ? -1 : w.t - at0; };

export default {
  ground: GROUND,
  dust: [0.18, 0.07, '#ffd89a'],
  floor: Object.fromEntries(['parlor', 'station', 'court', 'tower', 'sweets', 'fair', 'main', 'petal', 'bed', 'wall', 'table'].map((k) => [k, ['#ffffff', '#f4eee4']])),
  rail: { color: '#f0bc54', roughness: 0.2, metalness: 1 },
  trim: null,
  skirt: (w) => (w.cell.mat === 'table' ? 0 : 0.7),
  thick: 0.24,
  mat(name) {
    // 跳ね橋の下の見えない床
    if (name === 'table') return mk('none', () => new THREE.MeshBasicMaterial({ visible: false }));
    return mk('floor' + name, MATS[name] || MATS.main);
  },
  side(name) {
    if (name === 'table') return this.mat('table');
    return mk('side' + name, () => phys({ color: SIDE[name] || SIDE.main, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }));
  },
  mover(m, kit) {
    if (m.type === 'seesaw') return seesaw(m, kit);
    if (m.skin === 'pendulum') return pendulum(m, kit);
    return null;
  },
  check(c, i, { anim }) {
    const g = new THREE.Group(), b = bins(), lamp = new THREE.MeshStandardMaterial({ color: '#24504c', emissive: lin('#7affd8'), emissiveIntensity: 0.3 });
    for (const [a, d] of [[0.14, 0.14], [c.w - 0.14, c.d - 0.14], [c.w - 0.14, 0.14], [0.14, c.d - 0.14]]) {
      b.m(piece(cy(0.045, 0.075, 0.3, 8), BRASS, [c.x + a, c.h + 0.15, c.z + d]));
      b.add(lamp, at(sp(0.11, 10, 8), [c.x + a, c.h + 0.37, c.z + d]));
    }
    b.flush(g);
    anim.push((t, w) => { lamp.emissiveIntensity = w.checkIndex >= i ? 2.6 : 0.3 + 0.2 * Math.sin(t * 3 + i); });
    return g;
  },
  goal(G) {
    const g = new THREE.Group(), b = bins(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, y = G.h + 0.03;
    b.e(piece(new THREE.CircleGeometry(1.0, 40), RED, [cx, y, cz], [-Math.PI / 2, 0, 0]), piece(new THREE.CircleGeometry(0.66, 40), IVORY, [cx, y + 0.006, cz], [-Math.PI / 2, 0, 0]));
    b.add(glowMat, at(tor(1.02, 0.05, 4, 48), [cx, y + 0.03, cz], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 8; i++) { const s = new THREE.Shape([[0.6, -0.12], [0, 0], [0.6, 0.12]].map((p) => new THREE.Vector2(...p))); b.e(piece(new THREE.ShapeGeometry(s), '#ffb428', [cx, y + 0.012, cz], [-Math.PI / 2, 0, i / 8 * TAU])); }
    b.flush(g); return g;
  },
  sky(g, W, H, r, glow, disc) {
    const q = g.createLinearGradient(0, 0, 0, H); ['#101a40', '#27457a', '#5a6a9a', '#d8907a', '#ffc88a'].forEach((c, i) => q.addColorStop(i / 4, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 200; i++) disc(r() * W, r() ** 1.6 * H * 0.55, 0.6 + r() * 1.6, `rgba(255,246,220,${0.3 + r() * 0.6})`);
    glow(W * 0.25, H * 0.95, 600, '255,190,120', 0.6, 0.5);
    for (let i = 0; i < 30; i++) glow(r() * W, H * (0.55 + r() * 0.3), 80 + r() * 200, i % 2 ? '255,170,140' : '150,150,210', 0.18, 0.16);
    // 遠くの町の屋根と煙突
    for (const [base, col] of [[0.86, '#5a4a70'], [0.93, '#3a3458']]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x < W;) { const w = 24 + r() * 46, h = r() * 46; g.lineTo(x, H * base - h); g.lineTo(x + w / 2, H * base - h - 14 - r() * 16); g.lineTo(x + w, H * base - h); if (r() < 0.12) { g.lineTo(x + w, H * base - h - 80); g.lineTo(x + w + 10, H * base - h - 80); g.lineTo(x + w + 10, H * base - h); } x += w + 10; }
      g.lineTo(W, H); g.fill();
      for (let i = 0; i < 150; i++) disc(r() * W, H * base - r() * 24 + 14, 2.2, 'rgba(255,208,120,.85)');
    }
  },
  build({ group, anim, lv, world }) {
    state.dawn = 0; state.fin = 0;
    const b = bins(), r = rng(5);
    const kk = () => world.kk;
    town(group, anim);
    forges(group, anim);
    impact(group, anim);
    const lamp = (n, x, y, z, s = 0.13) => { b.add(bulbs[n], at(sp(s, 8, 6), [x, y, z])); b.m(piece(cy(s * 0.6, s * 0.9, s * 0.8, 8), BRASS, [x, y - s, z])); };

    // 床の縁の真鍮と、縁に並ぶ灯り
    const NEAR = [[40, 34, 0], [34, 34, 0], [24, 33, 1], [24, 25, 2], [14, 24, 3], [14, 20, 4], [14, 14, 4], [14, 10, 5], [1, 10, 6], [6, 1, 7], [7, -8, 9]];
    const nearest = (x, z) => NEAR.reduce((a, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? q : a))[2];
    let k = 0;
    for (const w of lv.walls) {
      if (w.cell.mat === 'table' || !w.open) continue;
      b.m(paint(strut([w.a[0], w.a[1] - 0.02, w.a[2]], [w.b[0], w.b[1] - 0.02, w.b[2]], 0.045), BRASS));
      if (++k % 3 === 0) b.add(bulbs[nearest(w.a[0], w.a[2])], at(sp(0.1, 6, 4), [w.a[0], w.a[1] - 0.4, w.a[2]]));
    }

    // 柱
    for (const [x, z, w, d, h] of [[38, 32, 5, 4, 3], [30, 33, 8, 2, 3], [22, 31, 4, 5, 1.6], [22, 23, 4, 4, 7], [12, 22, 5, 5, 7], [12, 12, 5, 8, 7], [12, 9, 5, 3, 7], [-1, 8, 4, 5, 7], [4, 0, 5, 3, 4], [3, -11, 9, 8, 12]]) legs(b, x, z, w, d, h - 0.6);

    // ─ 投入口。玉が落ちてくる赤と象牙の大じょうご
    for (let i = 0; i < 16; i++) b.e(piece(new THREE.CylinderGeometry(1.9, 0.55, 2.2, 3, 1, true, i / 16 * TAU, TAU / 16), i & 1 ? IVORY : RED, [42.2, 6.2, 34]), piece(new THREE.CylinderGeometry(0.53, 1.86, 2.16, 3, 1, true, i / 16 * TAU, TAU / 16).scale(-1, 1, 1), i & 1 ? '#c8b890' : '#8e241c', [42.2, 6.2, 34]));
    b.m(piece(tor(1.9, 0.12, 6, 40), BRASS, [42.2, 7.3, 34], [Math.PI / 2, 0, 0]), piece(tor(0.55, 0.1, 6, 24), BRASS, [42.2, 5.1, 34], [Math.PI / 2, 0, 0]));
    b.m(paint(tube([[42.2, 5.1, 34], [42.1, 4.4, 34], [41.4, 3.95, 34]], 0.34, 16, 10), BRASS));
    for (const s of [-1, 1]) b.e(paint(strut([42.6, 3, 34 + s * 1.7], [42.4, 6.4, 34 + s * 1.3], 0.12), TEAL));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; lamp(0, 42.2 + Math.cos(a) * 1.9, 7.55, 34 + Math.sin(a) * 1.9); }

    // ─ ベルト。両端の太いローラーと、下を回る車
    const rollers = [];
    for (const x of [30.2, 32.8, 35.4, 37.8]) {
      const m = new THREE.Mesh(mergeGeometries([piece(cy(0.48, 0.48, 2.5, 14), STEEL, [0, 0, 0]), ...[-1.32, 1.32].map((y) => piece(gearGeo(0.72, 0.16, 12), BRASS, [0, y, 0]))]), metal());
      m.rotation.x = Math.PI / 2; m.position.set(x, 2.25, 34); group.add(m); rollers.push(m);
    }
    const band = pic('band', 256, (g, s2) => {
      g.fillStyle = '#2c2a38'; g.fillRect(0, 0, s2, s2);
      g.fillStyle = '#4a4658'; for (let x = 0; x < s2; x += 64) g.fillRect(x, 0, 10, s2);
      g.fillStyle = IVORY; for (let x = 0; x < s2; x += 128) { g.beginPath(); g.moveTo(x + 92, 70); g.lineTo(x + 40, 128); g.lineTo(x + 92, 186); g.lineTo(x + 92, 156); g.lineTo(x + 70, 128); g.lineTo(x + 92, 100); g.fill(); }
      g.fillStyle = BRASS; g.fillRect(0, 0, s2, 16); g.fillRect(0, s2 - 16, s2, 16);
    });
    band.wrapS = band.wrapT = THREE.RepeatWrapping; band.repeat.set(3, 1);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshStandardMaterial({ map: band, roughness: 0.6 }));
    belt.rotation.x = -Math.PI / 2; belt.position.set(34, 3.012, 34); belt.receiveShadow = true; group.add(belt);
    anim.push((t) => { band.offset.x = t * 0.9; for (const m of rollers) m.rotation.y = t * 3; });

    // ─ 滑り台の脇のパイプ
    for (const s of [-1, 1]) b.m(paint(tube([[30.2, 3.55, 34 + s * 1.9], [28.6, 3.3, 34 + s * 1.65], [27, 2.45, 33.8 + s * 1.6], [25.6, 2.15, 33.6 + s * 1.75]], 0.09), BRASS));

    // ─ ねじの昇降機。螺旋の樋と、玉を押し上げる腕
    const SC = { x: 24, z: 29, r: 1.6, y0: 1.6, y1: 7, turns: 3 };
    const sa = (q) => Math.PI / 2 + q * SC.turns * TAU;
    {
      const N = 150, P = [], U = [];
      for (let i = 0; i <= N; i++) {
        const q = i / N, a = sa(q), y = SC.y0 + (SC.y1 - SC.y0) * q - 0.05;
        for (const rr of [SC.r - 0.45, SC.r + 0.45]) { P.push(SC.x + Math.cos(a) * rr, y, SC.z + Math.sin(a) * rr); U.push(i / 8, rr > SC.r ? 1 : 0); }
      }
      const idx = []; for (let i = 0; i < N; i++) { const n = i * 2; idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
      const trough = new THREE.Mesh(g, phys({ color: '#e8d8b0', roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide })); trough.castShadow = trough.receiveShadow = true; group.add(trough);
      for (const rr of [SC.r - 0.45, SC.r + 0.48]) b.e(paint(tube(Array.from({ length: 61 }, (_, i) => { const q = i / 60, a = sa(q); return [SC.x + Math.cos(a) * rr, SC.y0 + 5.4 * q + 0.08, SC.z + Math.sin(a) * rr]; }), 0.09, 150, 5), RED));
    }
    b.m(piece(cy(0.34, 0.34, SC.y1 + 0.9 - GROUND, 12), STEEL, [SC.x, (SC.y1 + 0.9 + GROUND) / 2, SC.z]));
    b.e(piece(cy(1.1, 1.3, 0.5, 20), TEAL, [SC.x, 0.7, SC.z]));
    const axle = new THREE.Group(), auger = [];
    for (let i = 0; i < 90; i++) { const q = i / 90, a = q * 6 * TAU; auger.push(piece(bx(0.62, 0.1, 0.22), RED, [Math.cos(a) * 0.55, 1 + q * 6.2, Math.sin(a) * 0.55], [0, -a, 0])); }
    const spin = new THREE.Mesh(mergeGeometries(auger), enamel()); spin.position.set(SC.x, 0, SC.z); group.add(spin);
    b.m(piece(bx(SC.r - 0.2, 0.14, 0.16), BRASS, [(SC.r - 0.2) / 2, 0, 0]), piece(tor(0.42, 0.07, 5, 16, Math.PI * 1.3), BRASS, [SC.r, 0.3, 0], [Math.PI / 2, 0, -Math.PI * 0.15]));
    b.flush(axle); axle.position.set(SC.x, 1.6, SC.z); group.add(axle);
    const crown = new THREE.Mesh(gearGeo(1.25, 0.26, 18), mk('crown', () => phys({ color: TEAL, roughness: 0.25, clearcoat: 1, metalness: 0.3 }))); crown.position.set(SC.x, 8.55, SC.z); group.add(crown);
    lamp(2, SC.x, 9, SC.z, 0.3);
    let turn = 0, prev = 0;
    anim.push((t, w) => {
      const q = w.kk?.carry, on = since(w, 'screw') >= 0, dt = Math.min(0.1, Math.max(0, t - prev)); prev = t;
      turn += dt * (q ? 4 : on ? 1.4 : 0.15); spin.rotation.y = turn; crown.rotation.y = turn * 0.6;
      // 腕は運んでいる玉の後ろに付いて回る
      if (q) { const age = w.t - q.at; const u = clamp01((age - 0.45) / 11), e = smooth(u) * 0.5 + u * 0.5, a = sa(e) - 0.22; axle.position.y = SC.y0 + 5.4 * e + 0.05; axle.rotation.y = -a; }
      else { axle.position.y = on ? SC.y1 + 0.3 : SC.y0 + 0.05; axle.rotation.y = -(Math.PI / 2 - 0.9) - (on ? turn : 0); }
    });
    // 塔の上の文字盤と、長い針で居眠りする猫
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), dialMat('ivory', IVORY)); clock.position.set(21, 9.3, 22.2); clock.rotation.y = Math.PI / 4; group.add(clock);
    b.m(piece(tor(1.55, 0.14, 6, 40), BRASS, [21, 9.3, 22.2], [0, Math.PI / 4, 0])); b.e(piece(cy(0.2, 0.3, 14.8, 8), TEAL, [20.8, 0.4, 22]));
    const hand = new THREE.Group(), q0 = bins();
    q0.e(piece(bx(1.7, 0.09, 0.08), INK, [0.75, 0, 0.06]));
    q0.t(piece(sp(0.22, 10, 8), '#f0a040', [1.2, 0.2, 0.1], [0, 0, 0], [1.4, 0.8, 1]), piece(sp(0.16, 8, 6), '#f0a040', [1.5, 0.3, 0.14]), piece(cone(0.05, 0.12, 4), '#d87820', [1.43, 0.45, 0.14]), piece(cone(0.05, 0.12, 4), '#d87820', [1.58, 0.45, 0.14]), paint(tube([[0.95, 0.2, 0.1], [0.72, 0.05, 0.16], [0.75, -0.35, 0.16]], 0.05, 10, 5), '#f0a040'));
    q0.flush(hand); hand.position.set(21, 9.3, 22.2); hand.rotation.order = 'YXZ'; hand.rotation.y = Math.PI / 4; group.add(hand);
    anim.push((t) => { hand.rotation.z = 0.12 + Math.sin(t * 0.8) * 0.05; });

    // ─ ドミノの列。台の手前と奥の棚を倒れて走り、鐘を鳴らす
    const spots = [];
    for (let i = 0; i < 12; i++) spots.push([16.6 - i * 0.44, 27.55, Math.PI / 2]);
    for (let i = 0; i < 16; i++) spots.push([11.4, 27.2 - i * 0.44, 0]);
    b.e(piece(bx(6, 0.16, 0.7), WOOD, [14.2, 6.92, 27.55]), piece(bx(0.7, 0.16, 7.6), WOOD, [11.4, 6.92, 23.9]));
    const dom = new THREE.InstancedMesh(mergeGeometries([piece(bx(0.46, 0.85, 0.15), IVORY, [0, 0.425, 0]), piece(bx(0.47, 0.05, 0.16), RED, [0, 0.43, 0]), ...[0.22, 0.64].map((y) => piece(sp(0.055, 6, 4), INK, [0, y, 0.07]))]), enamel(), spots.length);
    dom.castShadow = true; group.add(dom);
    const D = new THREE.Object3D(); D.rotation.order = 'YXZ';
    anim.push((t, w) => {
      const age = since(w, 'domino');
      spots.forEach(([x, z, ry], i) => {
        const f = age < 0 ? 0 : smooth((age - i * 0.085) / 0.28);
        D.position.set(x, 7, z); D.rotation.set(0, ry === 0 ? Math.PI : -Math.PI / 2, 0); D.rotation.x = f * 1.15; D.updateMatrix(); dom.setMatrixAt(i, D.matrix);
      });
      dom.instanceMatrix.needsUpdate = true;
    });
    const bell = new THREE.Group(), q1 = bins();
    q1.m(piece(new THREE.CylinderGeometry(0.22, 0.6, 0.8, 16, 1, true), BRASS, [0, -0.55, 0]), piece(new THREE.SphereGeometry(0.23, 12, 6, 0, TAU, 0, Math.PI / 2), BRASS, [0, -0.15, 0]), piece(tor(0.6, 0.06, 5, 24), BRASS, [0, -0.95, 0], [Math.PI / 2, 0, 0]), piece(sp(0.14), '#8a6020', [0, -0.95, 0]));
    q1.flush(bell); bell.position.set(11.3, 9.2, 19.8); group.add(bell);
    b.e(piece(cy(0.1, 0.12, 9.4 - GROUND, 8), RED, [10.5, (9.4 + GROUND) / 2, 19.8]), piece(bx(1.1, 0.14, 0.14), RED, [11, 9.3, 19.8]));
    anim.push((t, w) => { const a = since(w, 'domino') - 2.4; bell.rotation.z = a > 0 ? Math.sin(a * 11) * 0.55 * Math.exp(-a * 0.8) : 0; });

    // ─ 跳ね橋
    const bridge = new THREE.Group(), q2 = bins();
    for (let i = 0; i < 8; i++) q2.e(piece(bx(5, 0.18, 0.23), i & 1 ? '#c98a48' : WOOD, [0, -0.09, 0.125 + i * 0.25]));
    for (const s of [-1, 1]) { q2.e(piece(bx(0.14, 0.26, 2), RED, [s * 2.45, -0.06, 1])); q2.m(piece(sp(0.14), BRASS, [s * 2.35, 0.08, 1.85])); }
    q2.m(piece(cy(0.14, 0.14, 5.2, 10), BRASS, [0, -0.1, 0], [0, 0, Math.PI / 2]));
    q2.flush(bridge); bridge.position.set(14.5, 7.01, 20); group.add(bridge);
    const chains = [-1, 1].map((s) => { const c = new THREE.Mesh(cy(0.035, 0.035, 1, 5), metal()); paint(c.geometry, STEEL); const m = new THREE.Mesh(paint(cy(0.035, 0.035, 1, 5), STEEL), metal()); group.add(m); b.e(piece(cy(0.12, 0.15, 10.2 - GROUND, 8), TEAL, [14.5 + s * 2.85, (10.2 + GROUND) / 2, 19.6])); lamp(4, 14.5 + s * 2.85, 10.5, 19.6, 0.22); return [m, s]; });
    const up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3();
    anim.push((t, w) => {
      const a = since(w, 'domino'), th = -1.35 * (1 - smooth((a - 1.9) / 1.5));
      bridge.rotation.x = th;
      for (const [m, s] of chains) {
        const A = [14.5 + s * 2.85, 10.2, 19.6], E = [14.5 + s * 2.4, 7.01 - Math.sin(th) * 1.85, 20 + Math.cos(th) * 1.85];
        dv.set(E[0] - A[0], E[1] - A[1], E[2] - A[2]); const n = dv.length();
        m.position.set((A[0] + E[0]) / 2, (A[1] + E[1]) / 2, (A[2] + E[2]) / 2); m.scale.set(1, n, 1); m.quaternion.setFromUnitVectors(up, dv.normalize());
      }
    });
    // 振り子の廊下の灯り
    for (const z of [19, 16.9, 14.8, 12.7]) for (const x of [11.75, 17.25]) lamp(4, x, 7.75, z, 0.14);

    // ─ 波の床。下のカム軸と、床と同じ動きをする突き棒
    const pist = [], cams = [];
    const WX = (u) => 12.2 - 9.4 * u;
    for (let i = 1; i < 12; i++) {
      const u = i / 12, x = WX(u);
      const p = new THREE.Mesh(mergeGeometries([piece(cy(0.13, 0.13, 2.1, 8), STEEL, [0, -1.05, 0]), piece(cy(0.3, 0.3, 0.14, 12), BRASS, [0, -0.07, 0])]), metal()); p.position.set(x, 6.7, 11.6); group.add(p);
      const p2 = p.clone(); p2.position.z = 9.4; group.add(p2); pist.push([p, p2, u]);
      const c = new THREE.Mesh(mergeGeometries([piece(cy(0.5, 0.5, 0.26, 16), i & 1 ? RED : TEAL, [0, 0.16, 0], [0, 0, Math.PI / 2]), piece(cy(0.14, 0.14, 0.34, 8), IVORY, [0, 0.45, 0], [0, 0, Math.PI / 2])]), enamel()); c.position.set(x, 4.2, 11.6); group.add(c); cams.push([c, u]);
      b.e(piece(cy(0.16, 0.16, 4.2 - GROUND, 6), TEAL, [x, (4.2 + GROUND) / 2, 10.5]));
    }
    b.m(piece(cy(0.12, 0.12, 9.8, 8), STEEL, [7.5, 4.2, 11.6], [0, 0, Math.PI / 2]));
    const fly = new THREE.Mesh(gearGeo(1.5, 0.3, 20), mk('crown', () => phys({ color: TEAL }))); fly.rotation.z = Math.PI / 2; fly.position.set(13, 4.2, 11.9); group.add(fly);
    let camT = 0;
    anim.push((t, w) => {
      const amp = w.kk?.wave || 0;
      for (const [p, p2, u] of pist) p.position.y = p2.position.y = 6.72 + amp * clamp01(u * 5) * clamp01((1 - u) * 5) * Math.sin(w.t * 2.2 - u * 9);
      camT = amp > 0.01 ? w.t : camT;
      for (const [c, u] of cams) c.rotation.x = camT * 2.2 - u * 9;
      fly.rotation.x = camT * 2.2;
    });
    // 波の床の奥の蒸気の筒
    for (const [x, h] of [[11, 6], [8.6, 4.6], [6.2, 3.4], [3.8, 5.4]]) {
      b.e(piece(cy(0.6, 0.6, h - GROUND, 14), RED, [x, (h + GROUND) / 2, 7]));
      b.m(piece(cy(0.72, 0.72, 0.22, 14), BRASS, [x, h, 7]), piece(tor(0.62, 0.08, 5, 20), BRASS, [x, h - 1.4, 7], [Math.PI / 2, 0, 0]));
      lamp(5, x, h + 0.35, 7, 0.2);
    }

    // ─ 二重の螺旋。滑り道の下を巻く 2 本の管と芯の柱
    const hc = [0.6, 5];
    b.e(piece(cy(0.5, 0.62, 8 - GROUND, 14), TEAL, [hc[0], (8 + GROUND) / 2, hc[1]]));
    for (const [ph, col] of [[0, RED], [Math.PI, IVORY]]) b.e(paint(tube(Array.from({ length: 81 }, (_, i) => { const q = i / 80, a = ph + q * TAU * 3; return [hc[0] + Math.cos(a) * 1.35, -2 + q * 7.6, hc[1] + Math.sin(a) * 1.35]; }), 0.16, 160, 6), col));
    b.m(piece(sp(0.55, 14, 10), BRASS, [hc[0], 8.3, hc[1]])); lamp(6, hc[0], 9.1, hc[1], 0.32);
    for (const [x, y, z] of [[-0.2, 7.55, 8.6], [-3.1, 6.9, 6.3], [-3.5, 6.2, 3.8], [-2.5, 5.6, 1.6], [-0.3, 5.1, 0.4], [2.2, 4.85, 0.1]]) { lamp(6, x, y, z, 0.15); b.e(piece(cy(0.05, 0.05, y - GROUND, 5), RED, [x, (y + GROUND) / 2 - 0.1, z])); }

    // ─ 金床と大ハンマー。打つ瞬間に玉の後ろ（手前側）から振り下ろす
    b.m(piece(cy(1.05, 1.3, 0.3, 28), '#8a94aa', [7.2, 3.82, 1.6]), piece(tor(1.0, 0.07, 5, 40), BRASS, [7.2, 4.01, 1.6], [Math.PI / 2, 0, 0]), piece(tor(0.55, 0.05, 5, 32), BRASS, [7.2, 4.01, 1.6], [Math.PI / 2, 0, 0]));
    for (const x of [3.6, 10.8]) {
      b.e(piece(cy(0.2, 0.3, 8.6 - GROUND, 10), RED, [x, (8.6 + GROUND) / 2, 3.4]));
      b.m(piece(sp(0.3), BRASS, [x, 8.8, 3.4])); lamp(7, x, 9.3, 3.4, 0.2);
    }
    b.m(piece(cy(0.16, 0.16, 7.2, 10), STEEL, [7.2, 8.5, 3.4], [0, 0, Math.PI / 2]));
    const ham = new THREE.Group(), q3 = bins(), LEN = 4.3;
    q3.e(piece(bx(0.3, LEN - 0.5, 0.26), WOOD, [0, -(LEN - 0.5) / 2, 0]), piece(cy(0.85, 0.85, 1.9, 18), RED, [0, -LEN, 0], [Math.PI / 2, 0, 0]));
    q3.m(piece(cy(0.93, 0.93, 0.2, 18), BRASS, [0, -LEN, -0.8], [Math.PI / 2, 0, 0]), piece(cy(0.93, 0.93, 0.2, 18), BRASS, [0, -LEN, 0.8], [Math.PI / 2, 0, 0]), piece(cy(0.34, 0.34, 0.6, 12), BRASS, [0, 0, 0], [0, 0, Math.PI / 2]));
    q3.flush(ham); ham.position.set(7.2, 8.5, 3.4); group.add(ham);
    const HIT = 0.245;
    anim.push((t, w) => {
      const a = since(w, 'hammer');
      // 待つ間は高く構え、玉が乗ると引いてから打ち抜く
      const th = a < 0 ? -1.4 : a < 1.7 ? -1.4 - 0.45 * smooth(a / 1.7) + Math.sin(t * 40) * 0.012 * smooth(a)
        : a < 2.2 ? -1.85 + (HIT + 1.85) * ((a - 1.7) / 0.5) ** 2 : HIT + 0.6 * Math.sin((a - 2.2) * 5) * Math.exp(-(a - 2.2) * 2.2);
      ham.rotation.x = th;
    });

    // ─ 打ち上げの道の輪。玉が抜けると点く
    for (let i = 1; i <= 3; i++) {
      const u = i * 0.27, y = 4.3 + 17.5 * u - 8 * u * u, z = 1.6 - 8.2 * u / 1.45;
      b.m(piece(tor(1.0, 0.09, 6, 36), BRASS, [7.2, y, z]));
      for (let j = 0; j < 8; j++) { const q = j / 8 * TAU; b.add(bulbs[8], at(sp(0.11, 6, 4), [7.2 + Math.cos(q) * 1.12, y + Math.sin(q) * 1.12, z])); }
      for (const s of [-1, 1]) b.e(piece(cy(0.07, 0.09, y - GROUND, 6), TEAL, [7.2 + s * 1.15, (y + GROUND) / 2, z - 0.1]));
    }

    // ─ 屋上。奥の太陽の塔。ふたが開き、小さな太陽が町の空へ昇る
    const S = [7.5, 12, -13.6];
    b.e(piece(cy(2.3, 2.6, S[1] + 0.9 - GROUND, 28), TEAL, [S[0], (S[1] + 0.9 + GROUND) / 2, S[2]]));
    for (const y of [12.6, 10, 6, 1]) b.m(piece(tor(2.42, 0.14, 6, 48), BRASS, [S[0], y, S[2]], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; lamp(9, S[0] + Math.cos(a) * 2.42, 12.9, S[2] + Math.sin(a) * 2.42, 0.16); b.add(bulbs[9], at(bx(0.3, 0.7, 0.3), [S[0] + Math.cos(a) * 2.34, 11.3, S[2] + Math.sin(a) * 2.34], [0, -a, 0])); }
    const lids = [-1, 1].map((s) => {
      const hinge = new THREE.Group(), q = bins();
      for (let i = 0; i < 5; i++) q.e(piece(new THREE.SphereGeometry(2.35, 4, 7, (s < 0 ? -Math.PI / 2 : Math.PI / 2) + i * Math.PI / 5, Math.PI / 5, 0, Math.PI / 2), i & 1 ? IVORY : RED, [-s * 2.35, 0, 0], [0, 0, 0], [1, 0.62, 1]));
      q.m(piece(sp(0.22), BRASS, [-s * 2.3, 1.46, 0]));
      q.flush(hinge); hinge.position.set(S[0] + s * 2.35, 12.95, S[2]); group.add(hinge); return [hinge, s];
    });
    const sunMat = new THREE.MeshBasicMaterial({ color: '#000000' });
    const sun = new THREE.Mesh(sp(1.5, 32, 20), sunMat), rays = new THREE.Group();
    const rayMat = new THREE.MeshBasicMaterial({ color: '#ffb02a' });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, m = new THREE.Mesh(cone(0.24, i & 1 ? 0.7 : 1.1, 5), rayMat); m.position.set(Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0); m.rotation.z = a - Math.PI / 2; rays.add(m); }
    const halo = sprite(puffTex(), 9, 0); halo.material.blending = THREE.AdditiveBlending; halo.material.color.set('#ffb050');
    group.add(sun, rays, halo);
    anim.push((t, w) => {
      const a = w.done ? since(w, 'goal') : -1, open = smooth(a / 1.1), rise = smooth((a - 0.5) / 3.2);
      for (const [h, s] of lids) h.rotation.z = -s * open * 2.2;
      const y = 11.4 + rise * 3.2;
      sun.visible = rays.visible = halo.visible = a > 0.3;
      sun.position.set(S[0], y, S[2]); sunMat.color.set('#ffd25a').multiplyScalar(1.1 + rise * 1.1);
      rays.position.copy(sun.position); rays.rotation.set(0, Math.PI / 4, t * 0.5); rays.scale.setScalar(0.3 + rise * 0.8);
      halo.position.copy(sun.position); halo.material.opacity = rise * 0.6; halo.scale.setScalar(5 + rise * 7);
    });

    // ─ まわりの大きな歯車。赤・青緑・象牙
    const gears = [[33, 0.6, 38, 2.6, RED, 1], [37.6, 0.2, 29.5, 1.8, IVORY, -1.4], [19, 2.6, 32.5, 3.2, TEAL, 0.7], [27.5, 4, 21, 2.4, RED, -0.9], [20, 3.4, 17.5, 2.9, IVORY, 0.6], [8, 1.5, 19, 3.6, TEAL, -0.5],
      [18.8, 5.6, 6.5, 2.2, RED, 1.1], [-6, 3, 10.5, 2.8, IVORY, 0.8], [-5.5, 1, -2, 3.2, RED, -0.6], [14, 6, -4, 3, TEAL, 0.7], [-1, 8.5, -10, 3.4, IVORY, -0.4], [15.5, 9, -13, 2.6, RED, 0.9]].map(([x, y, z, rr, c, s]) => {
      const m = new THREE.Mesh(paint(gearGeo(rr, 0.4, Math.round(rr * 9)), c), enamel()); m.position.set(x, y, z); m.receiveShadow = true; group.add(m);
      b.m(piece(cy(rr * 0.17, rr * 0.17, 0.66, 12), BRASS, [x, y, z])); b.e(piece(cy(0.24, 0.3, y - GROUND, 8), NAVY, [x, (y + GROUND) / 2, z]));
      return [m, s];
    });
    let gt = 0, gp = 0;
    anim.push((t, w) => { const dt = Math.min(0.1, Math.max(0, t - gp)); gp = t; const n = WAKE.filter((q) => w.kk?.t[q] !== undefined).length; gt += dt * (0.08 + n * 0.07); for (const [m, s] of gears) m.rotation.y = gt * s * 2.4 / m.geometry.boundingSphere?.radius || gt * s; });
    for (const [m] of gears) m.geometry.computeBoundingSphere();

    // ─ 配管
    for (const pts of [[[38, -5, 30], [30, -5, 30], [28, -2, 24], [28, -2, 16], [19, 0, 12]], [[20, -2, 34], [12, -2, 28], [8, 0, 24], [8, 3, 14], [0, 3, 14], [-3, 6, 8]], [[18, 1, 4], [12, 1, -2], [12, 8, -6], [13, 11, -10], [9.6, 11, -13]]]) {
      b.m(paint(tube(pts, 0.2, 60, 8), BRASS)); for (const [x, y, z] of pts.slice(1, -1)) b.e(piece(sp(0.42, 10, 8), RED, [x, y, z]), piece(cy(0.12, 0.12, y - GROUND, 6), NAVY, [x, (y + GROUND) / 2, z]));
    }

    // ─ 働く小さな人たち
    const stand = (x, y, z, rr = 0.6, c = WOOD) => b.e(piece(cy(rr, rr, 0.16, 14), c, [x, y - 0.08, z]), piece(cy(0.08, 0.1, y - GROUND, 6), NAVY, [x, (y + GROUND) / 2, z]));
    // 油さし。天びんの軸に油をさす
    const oil = person('#2a6ad0', '#e8c060'); oil.g.position.set(20.2, 7.05, 27.6); oil.g.rotation.y = Math.PI * 0.95; oil.g.scale.setScalar(1.15); group.add(oil.g); stand(20.2, 7.05, 27.6);
    const can = new THREE.Mesh(mergeGeometries([piece(cy(0.1, 0.12, 0.18, 10), RED, [0, -0.36, 0.04]), piece(cy(0.015, 0.025, 0.36, 5), BRASS, [0, -0.3, 0.26], [1.2, 0, 0])]), metal()); oil.r.add(can);
    anim.push((t) => { oil.r.rotation.x = -0.9 - Math.max(0, Math.sin(t * 2.4)) * 0.5; oil.l.rotation.x = -0.3; });
    // 歯車磨き。布を回して磨く
    const pol = person(RED, '#3aa0a0'); pol.g.position.set(20.3, 3.0, 31.2); pol.g.rotation.y = 0.9; pol.g.scale.setScalar(1.35); group.add(pol.g); stand(20.3, 3, 31.2, 0.6);
    pol.r.add(new THREE.Mesh(piece(bx(0.2, 0.08, 0.2), IVORY, [0, -0.34, 0]), matte()));
    anim.push((t) => { pol.r.rotation.x = -1.4 + Math.sin(t * 7) * 0.35; pol.r.rotation.z = Math.cos(t * 7) * 0.3; pol.g.rotation.z = Math.sin(t * 3.5) * 0.06; });
    // 居眠りする見張り。鐘が鳴ると飛び起きる
    const guard = person(NAVY, '#4a5aa0'); guard.g.scale.setScalar(1.4); group.add(guard.g); stand(10.2, 7.35, 22.2, 0.7, RED);
    b.e(piece(bx(0.7, 0.3, 0.3), WOOD, [10.2, 7.5, 21.85]));
    const zs = [0, 1, 2].map(() => { const s = sprite(zTex(), 0.4); group.add(s); return s; });
    anim.push((t, w) => {
      const a = since(w, 'domino') - 2.4, awake = a > 0;
      const hop = awake && a < 1.4 ? Math.abs(Math.sin(a * 6.7)) * 0.8 * (1 - a / 1.4) : 0;
      guard.g.position.set(10.2, 7.35 + hop, 22.2); guard.g.rotation.set(awake ? 0 : -0.35, 0.7, awake ? 0 : Math.sin(t * 1.3) * 0.07);
      guard.l.rotation.z = awake ? -2.6 : -0.2; guard.r.rotation.z = awake ? 2.6 : 0.2;
      zs.forEach((s, i) => { const q = (t * 0.45 + i / 3) % 1; s.visible = !awake; s.position.set(10.5 + q * 0.6, 8.5 + q * 1.2, 22.2); s.scale.setScalar(0.25 + q * 0.4); s.material.opacity = 1 - q; });
    });
    // 弁当の二人。波が来ると、おにぎりが跳ねる
    stand(1.9, 7.0, 13.6, 1.25, '#2a8f8a');
    const eat = [person('#e8a020', '#d8473a'), person(TEAL, IVORY)];
    eat.forEach((p, i) => { p.g.position.set(i ? 2.7 : 1.0, 7.0, i ? 13.3 : 13.9); p.g.rotation.y = i ? -1.1 : 1.3; p.g.scale.setScalar(1.2); group.add(p.g); });
    b.e(piece(bx(0.8, 0.14, 0.5), RED, [1.85, 7.07, 13.6]), piece(bx(0.7, 0.02, 0.4), INK, [1.85, 7.15, 13.6]));
    const rice = [0, 1, 2].map((i) => { const m = new THREE.Mesh(mergeGeometries([piece(cy(0.15, 0.15, 0.13, 3), '#ffffff', [0, 0, 0], [Math.PI / 2, 0, 0]), piece(bx(0.14, 0.1, 0.15), '#1c3020', [0, -0.05, 0])]), matte()); group.add(m); return m; });
    anim.push((t, w) => {
      const amp = (w.kk?.wave || 0) * 5;
      rice.forEach((m, i) => { const q = Math.abs(Math.sin(w.t * 2.2 - i * 0.9)); m.position.set(1.6 + i * 0.25, 7.27 + q * q * amp * 0.7, 13.6); m.rotation.z = q * amp * (i - 1) * 0.8; });
      eat.forEach((p, i) => { p.r.rotation.x = -1.3 - Math.max(0, Math.sin(t * 1.7 + i * 2.2)) * 0.9; p.g.position.y = 7 + amp * Math.max(0, Math.sin(w.t * 4.4 + i)) * 0.14; });
    });
    // 屋上で待つ技師。太陽が出たら両手を上げる
    const chief = person(RED, IVORY, '#7a3a20'); chief.g.position.set(11, 12, -9.4); chief.g.rotation.y = -0.5; chief.g.scale.setScalar(1.5); group.add(chief.g);
    anim.push((t, w) => {
      const a = w.done ? since(w, 'goal') - 1 : -1;
      chief.l.rotation.z = a > 0 ? -2.5 + Math.sin(t * 8) * 0.3 : -0.15; chief.r.rotation.z = a > 0 ? 2.5 - Math.sin(t * 8) * 0.3 : 0.15;
      chief.g.position.y = 12 + (a > 0 ? Math.abs(Math.sin(a * 5)) * 0.3 : 0);
    });

    // ─ 蒸気。起きた仕掛けのそばから噴く
    const vents = [['belt', 38.6, 4, 31.8], ['screw', 26.2, 2.2, 31], ['screwtop', 22, 8, 27], ['domino', 17.5, 7.4, 28], ['bridge', 17.6, 10.4, 19.6], ['wave', 11, 6.4, 7], ['helix', 0.6, 9.4, 5], ['hammer', 3.6, 9.4, 3.4], ['hammer', 10.8, 9.4, 3.4], ['land', 3.6, 13, -10.5], ['goal', 12, 13, -13]];
    const puffs = vents.flatMap(([ev, x, y, z]) => [0, 1, 2, 3].map((i) => { const s = sprite(puffTex(), 0.6); group.add(s); return { s, ev, x, y, z, i }; }));
    anim.push((t, w) => {
      for (const p of puffs) {
        const on = since(w, p.ev) >= 0, q = (t * 0.55 + p.i / 4 + p.x * 0.13) % 1;
        p.s.visible = on; p.s.position.set(p.x + q * 0.5, p.y + q * 2, p.z); p.s.scale.setScalar(0.35 + q * 1.3); p.s.material.opacity = (1 - q) * 0.6 * clamp01(q * 6);
      }
    });

    b.flush(group);
    // 灯り。起きた順に点き、最後は下から順に明るくなる
    anim.push((t, w) => {
      bulbs.forEach((m, n) => {
        const a = since(w, WAKE[n]), fin = w.done ? smooth((since(w, 'goal') - n * 0.09) / 0.2) : 0;
        m.emissiveIntensity = (a < 0 ? 0.12 : 1.7 + Math.max(0, 1 - a * 1.5) * 3) + fin * 1.6;
      });
    });
  },
  react(e, { burst, sound, world }) {
    if (e.type === 'kk-roll') { sound.play('tick', e.v, e.skin); return true; }
    if (e.type !== 'kk') return false;
    sound.play('float', 1, e.skin);
    const b = world.ball;
    if (e.skin === 'strike') burst({ x: 7.2, y: 4.4, z: 2.1 }, 110, 5.5, ['#ffe27a', '#ff8a3a', '#ffffff'], 2.4, 0.8);
    if (e.skin === 'land') burst(b, 36, 2.6, ['#7affd8', '#ffe27a'], 1.8);
    if (e.skin === 'domino' || e.skin === 'screwtop') burst(b, 18, 2, ['#ffe27a', '#ffffff'], 1.6, 0.6);
    return true;
  },
  mood(t, w, env) {
    const k = w.kk, n = k ? WAKE.filter((q) => k.t[q] !== undefined).length : 0, dt = env.dt || 1 / 60;
    state.dawn += (n / WAKE.length - state.dawn) * (1 - Math.exp(-dt * 1.5));
    state.fin = w.done ? clamp01((w.t - (k.t.goal ?? w.t)) / 3.5) : 0;
    const d = state.dawn, f = state.fin;
    if (env.sun) { env.sun.intensity = 1.15 + d * 1.45 + f * 0.9; env.sun.color.set('#c4d0ff').lerp(new THREE.Color('#ffd9a8'), clamp01(d * 1.2 + f)); }
    if (env.fill) { env.fill.intensity = 0.5 + d * 0.5 + f * 0.3; env.fill.color.set('#9ab4ff').lerp(new THREE.Color('#ffe2c0'), clamp01(d + f)); env.fill.groundColor.set('#8a5a70'); }
    if (env.haze) { env.haze.color.set('#3a528a').lerp(new THREE.Color('#b9837c'), clamp01(d * 0.6 + f)); env.haze.near = 29; env.haze.far = 63; }
    // ねじは寄って低く見上げる。大ハンマーは構えで寄り、当たる瞬間は玉が画面幅の約 1/10、そのあと引く
    const h = since(w, 'hammer'), sk = since(w, 'strike'), cam = env.camera;
    if (!cam) return;
    const climbing = k && k.carry && !w.done;
    // 縦長は幅が狭いので、ゴールでは引いて右へ寄せ、ふたと太陽を入れる
    const wide = cam.aspect < 1 ? state.fin : 0, close = cam.aspect < 1 ? 17 : 8.6;
    let fov = 30, up = 0, along = 0, low = 0;
    if (climbing) { fov = 18.5; up = 1.0; low = 0.62; }
    else if (!w.done && h >= 0 && sk < 0) { const u = smooth((h - 1.3) / 0.7); fov = 24 + (close - 24) * u; up = 1.3 * (1 - u) + 0.15 * u; along = 0.7 * (1 - u); }
    else if (!w.done && sk >= 0 && sk < 0.4) { fov = close; up = 0.15; }
    else if (!w.done && sk >= 0 && sk < 1.6) fov = 39;
    const ease = 1 - Math.exp(-dt * (h >= 0 && sk < 0.6 ? 9 : 2.5)), c = (state.cam ||= { fov: 30, up: 0, along: 0, low: 0 });
    if (!k || k.t.belt === undefined) Object.assign(c, { fov: 30, up: 0, along: 0, low: 0 });
    c.fov += (fov - c.fov) * ease; c.up += (up - c.up) * ease; c.along += (along - c.along) * ease; c.low += (low - c.low) * ease;
    const moved = Math.abs(c.fov - 30) > 0.02 || c.up > 0.002 || c.low > 0.002 || wide > 0;
    if (moved || state.moved) {
      const side = 0.9 * wide, len = cam.position.length();
      cam.position.set(1, 0.98 - (moved ? c.low : 0), 1).setLength(len); cam.lookAt(0, 0, 0);
      cam.fov = (moved ? c.fov : 30) + 9 * wide; cam.updateProjectionMatrix();
      if (moved) cam.lookAt(side, c.up + 0.8 * wide, c.along - side);
      state.moved = moved;
    }
  },
};
