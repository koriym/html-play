// 旅の一座の見た目。朝から夜へ、そして大砲で翌朝の野原へ。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade, box } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, G0 = -0.75;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mats = {};
const std = (key, o) => (mats[key] ||= phys(o));
const state = { p: 0, t: 0, wt: 0, tent: 0, gone: false, open: 0, fly: 0, shot: 0, done: 0 };
const fx = (o) => { o.userData.fx = true; return o; };

// ── 形の道具。色は頂点色にしてまとめ、描画回数を抑える ──
const obj = new THREE.Object3D();
const put = (g, p, rot, s) => { obj.position.set(...p); obj.rotation.set(...(rot || [0, 0, 0])); obj.scale.set(...(s || [1, 1, 1])); obj.updateMatrix(); return g.applyMatrix4(obj.matrix); };
const paint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3));
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k);
  return n;
};
const bx = (w, h, d, x, y, z, c, rot) => paint(put(new THREE.BoxGeometry(w, h, d), [x, y, z], rot), c);
const cy = (a, b, h, x, y, z, c, n = 8, rot, open) => paint(put(new THREE.CylinderGeometry(a, b, h, n, 1, open), [x, y, z], rot), c);
const ob = (r, x, y, z, c, s, rot) => paint(put(new THREE.SphereGeometry(r, 10, 7), [x, y, z], rot, s), c);
const cone = (r, h, x, y, z, c, n = 8, rot) => paint(put(new THREE.ConeGeometry(r, h, n), [x, y, z], rot), c);
const tor = (r, t, x, y, z, c, rot, a = 5, b = 24) => paint(put(new THREE.TorusGeometry(r, t, a, b), [x, y, z], rot), c);
const rod = (a, b, r, c, n = 5) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return paint(g, c);
};
const tri = (a, b, c, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return paint(g, col); };
const vmat = () => std('vcol', { vertexColors: true, roughness: 0.62, clearcoat: 0.25 });
const vmat2 = () => std('vcol2', { vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
const joined = (list, m = vmat()) => shade(new THREE.Mesh(mergeGeometries(list), m));

const COLS = ['#d0413c', '#e8a02c', '#2f8c86', '#3d62b8', '#8c4a9e', '#4c9a4a'];
const CREAM = '#f4e6c4', WOOD = '#8a5a34', DARK = '#3c2a20';

// ── 床の模様 ──
const speck = (g, s, r, cols, n, size, a) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * size, 0, TAU); g.fill(); } g.globalAlpha = 1; };
const wrap = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function grassTex(seed, base, blades, dew) {
  return wrap(canvasTex(512, (g, s) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    speck(g, s, r, ['#33602f', '#a9c46a'], 500, 14, 0.14);
    g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) { const x = r() * s, y = r() * s; g.strokeStyle = blades[i % blades.length]; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 4 - r() * 9); g.stroke(); }
    if (dew) speck(g, s, r, ['#ffffff', '#dff6ff'], 240, 1.6, 0.8);
  }));
}
const FLOOR = {
  lawn: () => ({ map: grassTex(3, '#6f9547', ['#8db455', '#5c8440', '#b7c96c'], true), roughness: 0.7 }),
  // 荷台と稽古場の板。長さの違う板を釘で留める
  court: () => ({ map: wrap(canvasTex(512, (g, s) => {
    const r = rng(9);
    for (let i = 0; i < 8; i++) {
      const y = i * s / 8; g.fillStyle = ['#c08a52', '#b47e48', '#c8955c', '#a9743f'][i % 4]; g.fillRect(0, y, s, s / 8);
      g.strokeStyle = 'rgba(90,50,20,.35)'; for (let k = 0; k < 6; k++) { g.beginPath(); const yy = y + 6 + r() * 50; g.moveTo(0, yy); g.bezierCurveTo(s / 3, yy + 8 * r(), s * 0.6, yy - 8 * r(), s, yy); g.stroke(); }
      g.fillStyle = 'rgba(40,20,8,.75)'; g.fillRect(0, y, s, 4); const cut = r() * s; g.fillRect(cut, y, 4, s / 8);
      for (const d of [-12, 14]) { g.beginPath(); g.arc(cut + d, y + 14, 4, 0, TAU); g.arc(cut + d, y + s / 8 - 12, 4, 0, TAU); g.fill(); }
    }
  })), roughness: 0.55 }),
  straw: () => ({ map: wrap(canvasTex(512, (g, s) => {
    const r = rng(5); g.fillStyle = '#c9a24e'; g.fillRect(0, 0, s, s); g.lineWidth = 3;
    for (let i = 0; i < 1500; i++) { const x = r() * s, y = r() * s, a = r() * TAU; g.strokeStyle = ['#f0d27a', '#a67c34', '#e4bc5e'][i % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); g.stroke(); }
  })), roughness: 0.85 }),
  // 高い台は帆布。縫い目としわ
  cloth: () => ({ map: wrap(canvasTex(512, (g, s) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c23f3a' : '#f1e2bd'; g.fillRect(i * s / 8, 0, s / 8, s); const q = g.createLinearGradient(i * s / 8, 0, (i + 1) * s / 8, 0); q.addColorStop(0, 'rgba(60,20,10,.35)'); q.addColorStop(0.3, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(60,20,10,.1)'); g.fillStyle = q; g.fillRect(i * s / 8, 0, s / 8, s); }
    g.strokeStyle = 'rgba(70,40,20,.6)'; g.setLineDash([9, 7]); g.lineWidth = 2;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * s / 8 + 7, 0); g.lineTo(i * s / 8 + 7, s); g.stroke(); }
  })), roughness: 0.9 }),
  roof: () => ({ map: wrap(canvasTex(512, (g, s) => {
    const r = rng(8); g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s); speck(g, s, r, ['#c8b090', '#ffffff'], 1600, 3, 0.35);
    g.strokeStyle = 'rgba(70,40,20,.55)'; g.lineWidth = 3; g.setLineDash([10, 7]);
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * s / 4 + 4); g.lineTo(s, i * s / 4 + 4); g.stroke(); }
  })), roughness: 0.85 }),
  rope: () => ({ map: wrap(canvasTex(512, (g, s) => {
    g.clearRect(0, 0, s, s); g.fillStyle = '#2a170c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#d7a866' : '#c49252'; g.fillRect(i * s / 8 + 5, 0, s / 8 - 10, s); g.strokeStyle = '#7a4a22'; g.lineWidth = 2; g.strokeRect(i * s / 8 + 5, 0, s / 8 - 10, s); }
    g.fillStyle = '#efe0b8'; for (const y of [s * 0.12, s * 0.62]) g.fillRect(0, y, s, 9);
  })), roughness: 0.6 }),
  // 舞台のおがくず
  ring: () => ({ map: wrap(canvasTex(512, (g, s) => {
    const r = rng(12); g.fillStyle = '#d2a063'; g.fillRect(0, 0, s, s);
    speck(g, s, r, ['#f2cf94', '#a8733c', '#e8bc7c', '#8c5c30'], 5200, 3.4, 0.9);
    g.strokeStyle = 'rgba(120,70,30,.25)'; g.lineWidth = 9; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * s, r() * s, 20 + r() * 50, r() * TAU, r() * TAU + 2); g.stroke(); }
  })), roughness: 0.9 }),
};
const floorMat = (name) => (mats['floor_' + name] ||= phys({ ...(FLOOR[name] || FLOOR.lawn)(), vertexColors: true, side: THREE.DoubleSide }));

function drawSky(c, p) {
  const g = c.getContext('2d'), W = c.width, H = c.height;
  const tone = (list) => mix(list, p);
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#' + tone(['#4a5a9a', '#4a8ad8', '#3a3470', '#0c1038', '#7aa8d8']).getHexString(THREE.SRGBColorSpace));
  q.addColorStop(0.55, '#' + tone(['#e6a6a0', '#9fd0f0', '#c0607a', '#232a62', '#c8dce4']).getHexString(THREE.SRGBColorSpace));
  q.addColorStop(1, '#' + tone(['#ffd9a0', '#eaf6e8', '#ffaa5a', '#3a3a70', '#f6ecd6']).getHexString(THREE.SRGBColorSpace));
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  const night = S(2.3, 3, p) * (1 - S(3.2, 3.8, p));
  if (night > 0) { const r = rng(21); g.fillStyle = '#fff4d8'; for (let i = 0; i < 260; i++) { g.globalAlpha = night * (0.3 + r() * 0.7); g.fillRect(r() * W, r() * H, 2, 2); } g.globalAlpha = 1; }
}
// p: 0 夜明け 1 昼 2 日暮れ 3 夜 4 翌朝
function mix(list, p) {
  const i = clamp(Math.floor(p), 0, list.length - 2), k = clamp(p - i, 0, 1);
  return new THREE.Color(list[i]).lerp(new THREE.Color(list[i + 1]), k);
}

// ── 電球。まとめて 2 回で描き、明るさは時間帯で変える ──
const haloTex = () => (mats.halo ||= canvasTex(128, (g, s) => {
  const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s);
}));
const bulbs = [];
function lamps(list, parent) {
  const o = new THREE.Object3D(), mat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), hm = new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 1), mat, list.length), h = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), hm, list.length), c = new THREE.Color();
  list.forEach((b, i) => {
    o.position.set(b[0], b[1], b[2]); o.rotation.set(0, 0, 0); o.scale.setScalar(b[4] || 0.08); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(b[3]));
    o.lookAt(o.position.x + 1, o.position.y + 0.98, o.position.z + 1); o.scale.setScalar((b[4] || 0.08) * 8); o.updateMatrix(); h.setMatrixAt(i, o.matrix); h.setColorAt(i, c.set(b[3]));
  });
  m.frustumCulled = h.frustumCulled = false; fx(m); fx(h); h.renderOrder = 3; parent.add(m, h); bulbs.push({ mat, hm });
}
const strand = (out, wires, a, b, sag, n) => {
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const k = i / n, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k];
    wires.push(rod(prev, p, 0.015, DARK, 3)); if (i < n) out.push([p[0], p[1] - 0.09, p[2], ['#ffd27a', '#ff8a6a', '#ffe8b0', '#8ad8ff'][i % 4], 0.07]); prev = p;
  }
};
// 三角旗の綱
const bunting = (list, a, b, sag, n, odd = -1) => {
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const k = i / n, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k];
    list.push(rod(prev, p, 0.018, DARK, 3));
    const m = prev.map((v, j) => (v + p[j]) / 2), tip = [m[0], m[1] - 0.42, m[2]], c = i === odd ? CREAM : COLS[i % COLS.length];
    list.push(tri(prev, p, tip, c));
    // 一枚だけ水玉
    if (i === odd) for (const [dx, dy] of [[-0.3, -0.07], [0.25, -0.08], [0, -0.2], [0, -0.05]]) list.push(ob(0.045, m[0] + (p[0] - prev[0]) * dx + 0.02, m[1] + dy + 0.02, m[2] + (p[2] - prev[2]) * dx + 0.02, '#d0413c'));
    prev = p;
  }
};

// ── 荷車。幌つきで車輪がある ──
function wagon(list, x, z, col, hood, ang = 0) {
  const part = [];
  part.push(bx(2.2, 0.5, 1.15, 0, 0.75, 0, col), bx(2.3, 0.1, 1.25, 0, 1.02, 0, CREAM), bx(2.3, 0.1, 1.25, 0, 0.48, 0, DARK));
  if (hood) {
    for (let i = 0; i < 4; i++) part.push(paint(put(new THREE.CylinderGeometry(0.62, 0.62, 0.48, 14, 1, true, -Math.PI / 2, Math.PI), [-0.74 + i * 0.495, 1.05, 0], [0, 0, Math.PI / 2], [1.2, 1, 1]), i % 2 ? hood : CREAM));
    part.push(paint(put(new THREE.CircleGeometry(0.6, 14, 0, Math.PI), [-0.98, 1.05, 0], [0, Math.PI / 2, 0], [1, 1.2, 1]), DARK));
  } else for (let i = 0; i < 3; i++) part.push(bx(0.5, 0.45, 0.6, -0.6 + i * 0.6, 1.25, (i % 2) * 0.2 - 0.1, COLS[(i + 2) % 6], [0, i, 0]));
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.65, 0.65]) {
    part.push(tor(0.42, 0.06, sx, 0.42, sz, '#e8b84c', null, 5, 18), ob(0.1, sx, 0.42, sz, '#d0413c'));
    for (let a = 0; a < 6; a++) part.push(rod([sx, 0.42, sz], [sx + Math.cos(a) * 0.4, 0.42 + Math.sin(a) * 0.4, sz], 0.03, WOOD, 4));
  }
  part.push(rod([1.1, 0.6, 0.3], [1.9, 0.2, 0.3], 0.05, WOOD), rod([1.1, 0.6, -0.3], [1.9, 0.2, -0.3], 0.05, WOOD));
  for (const g of part) { put(g, [x, G0, z], [0, ang, 0]); list.push(g); }
}

// ── 大テント。布は縫い目の間がたわむ ──
function tentGeo(r, wall, top, seg, cols) {
  const out = [];
  const rows = [[r, 0], [r * 1.02, wall * 0.5], [r, wall], [r * 0.68, wall + (top - wall) * 0.2], [r * 0.36, wall + (top - wall) * 0.52], [0.14, top]];
  const at = (i, j) => { const a = (i / (seg * 4)) * TAU, sag = 1 - 0.07 * Math.sin((i % 4) / 4 * Math.PI) * (j > 0 && j < rows.length - 1 ? 1 : 0); return [Math.cos(a) * rows[j][0] * sag, rows[j][1], Math.sin(a) * rows[j][0] * sag]; };
  for (let i = 0; i < seg * 4; i++) for (let j = 0; j < rows.length - 1; j++) {
    const c = cols[Math.floor(i / 4) % cols.length];
    out.push(tri(at(i, j), at(i, j + 1), at(i + 1, j), c), tri(at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), c));
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rows.length - 1; j++) out.push(rod(at(i * 4, j), at(i * 4, j + 1), 0.04, '#e8c060', 4));
  // 軒のひらひら
  for (let i = 0; i < seg * 2; i++) { const a = i / (seg * 2) * TAU, b = (i + 1) / (seg * 2) * TAU, m = (a + b) / 2, q = (t, y) => [Math.cos(t) * r * 1.04, y, Math.sin(t) * r * 1.04]; out.push(tri(q(a, wall), q(m, wall - 0.5), q(b, wall), i % 2 ? '#e8b84c' : cols[0])); }
  return mergeGeometries(out);
}

function meadow(all, r) {
  const t = grassTex(31, '#5e8440', ['#7da04c', '#4c7236', '#9ab45c'], false); t.repeat.set(30, 30);
  const pg = new THREE.PlaneGeometry(240, 240, 110, 110), pp = pg.attributes.position, tint = new Float32Array(pp.count * 3);
  // 踏まれて土の出た所(道ぎわ)と、草の濃い所
  const worn = [[6, -3, 4], [23, -4, 3], [25, -12, 3.5], [26, -22, 3], [21, -31, 8], [3, -37, 5], [-10, -37, 4], [13, -37, 4]];
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i) + 5, z = -pp.getY(i) - 18, n = Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.sin(z * 0.27 + Math.sin(x * 0.19) * 2);
    let d = 0; for (const [wx, wz, wr] of worn) d = Math.max(d, S(wr, wr * 0.35, Math.hypot(x - wx, z - wz) + Math.sin(x * 1.3) * Math.sin(z * 1.1)));
    tint.set([1 + 0.22 * n + 0.55 * d, 1 + 0.12 * n - 0.06 * d, 1 - 0.1 * n + 0.25 * d], i * 3);
  }
  pg.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  const g = shade(new THREE.Mesh(pg, phys({ map: t, roughness: 0.95, vertexColors: true }))); g.rotation.x = -Math.PI / 2; g.position.set(5, G0, -18); g.castShadow = false; all.add(g);
  const list = [];
  // 露にぬれた草の株と花
  for (let i = 0; i < 700; i++) {
    const x = -30 + r() * 72, z = -48 + r() * 58;
    if ((x > -1 && x < 33 && z > -1 && z < 5) || (x > 27 && x < 33 && z > -30 && z < 1) || (x > -20 && x < -4 && z > -19 && z < -7) || Math.hypot(x - 21, z + 31) < 10) continue;
    const c = ['#7fa64a', '#98bc58', '#5f8a3c'][i % 3];
    for (let k = 0; k < 3; k++) list.push(cone(0.035, 0.22 + r() * 0.2, x + (r() - 0.5) * 0.3, G0 + 0.12, z + (r() - 0.5) * 0.3, c, 3, [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5]));
    if (i % 5 === 0) list.push(ob(0.07, x, G0 + 0.3, z, ['#fff4e0', '#ffd23d', '#f08ab0'][i % 3], [1, 0.6, 1]));
  }
  all.add(joined(list));
  // 遠くの丘と木
  const far = [];
  for (let i = 0; i < 34; i++) { const k = i / 34, x = -52 + 100 * k + r() * 5, z = -54 - r() * 14 + (k < 0.3 ? (0.3 - k) * 60 : 0); far.push(ob(3 + r() * 3, x, G0 - 1, z, ['#4a7048', '#5a8050', '#3e6244'][i % 3], [1.6, 0.7, 1])); if (i % 2) far.push(cone(0.8, 2.6, x + 2, G0 + 2.4, z + 3, '#2f5438', 7)); }
  const hills = joined(far, std('matte', { vertexColors: true, roughness: 1 }));
  all.add(hills);
  // 手前の野原の干し草と牛乳缶と車輪
  const near = [];
  for (const [x, z, a] of [[1, 6.3, 0.2], [2, 6.1, -0.4], [1.5, 6.2, 1.2], [15, 6.6, 0.8], [33.8, -4.4, 0.3], [34.2, -24.5, 1], [34, -31, 0.2]]) near.push(cy(0.42, 0.42, 0.75, x, G0 + 0.42 + (x === 1.5 ? 0.66 : 0), z, '#d8b050', 12, [0, a, Math.PI / 2]), tor(0.43, 0.025, x, G0 + 0.42 + (x === 1.5 ? 0.66 : 0), z, '#8a5a34', [0, a + Math.PI / 2, 0], 4, 14));
  for (const [x, z] of [[9.4, 6.4], [10, 6.7], [33.6, -15], [34.1, -15.5]]) near.push(cy(0.26, 0.19, 0.42, x, G0 + 0.21, z, '#3d62b8', 12), tor(0.26, 0.025, x, G0 + 0.42, z, '#e8b84c', [Math.PI / 2, 0, 0], 4, 14), tor(0.25, 0.018, x, G0 + 0.45, z, DARK, [0, 0.8, 0], 4, 16));
  for (const [x, z] of [[20.5, 6.3], [34.5, -10]]) { near.push(tor(0.75, 0.09, x, G0 + 0.12, z, '#e8b84c', [Math.PI / 2, 0, 0], 6, 24), ob(0.16, x, G0 + 0.12, z, '#d0413c')); for (let a = 0; a < 6; a++) near.push(rod([x, G0 + 0.12, z], [x + Math.cos(a) * 0.72, G0 + 0.12, z + Math.sin(a) * 0.72], 0.04, WOOD)); }
  all.add(joined(near));
  return hills;
}

// 1. 着いた荷車の列。犬とアヒルは荷台で居眠り
function arrival(g, anim) {
  const list = [];
  [[0.5, -3.2, 0, '#d0413c'], [3.9, -3.6, 1, '#3d62b8'], [7.3, -3.1, 2, null], [10.9, -3.7, 3, '#2f8c86'], [14.6, -3.2, 4, '#8c4a9e'], [-3.2, -1.6, 5, '#e8a02c']].forEach(([x, z, i, hood]) => wagon(list, x, z, COLS[(i + 1) % 6], hood, (i % 3 - 1) * 0.12));
  // わだち
  for (const dz of [-0.6, 0.6]) list.push(bx(22, 0.02, 0.22, 5, G0 + 0.015, -3.4 + dz, '#7a6440'));
  bunting(list, [-2, 2.2, -2.2], [6, 2.4, -4.4], 0.5, 14, 9); bunting(list, [6, 2.4, -4.4], [16, 2.2, -4.4], 0.6, 16);
  for (const [x, z] of [[-2, -2.2], [6, -4.4], [16, -4.4]]) list.push(cy(0.07, 0.09, 3.3, x, G0 + 1.6, z, WOOD), ob(0.13, x, 2.6, z, '#e8b84c'));
  g.add(joined(list, vmat2()));
  // 犬(丸くなって眠る)。7.3 の荷台の上
  const dog = joined([ob(0.3, 0, 0.18, 0, '#c8904c', [1.3, 0.7, 1]), ob(0.17, 0.34, 0.2, 0.18, '#d8a864'), ob(0.07, 0.48, 0.17, 0.25, '#3c2a20'), ob(0.09, 0.3, 0.34, 0.08, '#8a5a34', [0.7, 1.2, 0.5]), ob(0.09, 0.42, 0.33, 0.22, '#8a5a34', [0.7, 1.2, 0.5]),
    rod([-0.36, 0.15, 0], [-0.1, 0.14, 0.34], 0.07, '#c8904c'), bx(0.07, 0.015, 0.02, 0.4, 0.25, 0.33, DARK)]);
  dog.position.set(6.8, G0 + 1.08, -2.95); dog.scale.setScalar(1.25); g.add(dog);
  const duck = new THREE.Group(), head = joined([ob(0.12, 0, 0, 0, '#fff6e0'), cone(0.05, 0.16, 0.14, -0.02, 0, '#e8a02c', 6, [0, 0, -Math.PI / 2]), ob(0.022, 0.07, 0.03, 0.09, DARK)]);
  duck.add(joined([ob(0.22, 0, 0.14, 0, '#fff6e0', [1.3, 0.8, 1]), cone(0.1, 0.2, -0.3, 0.2, 0, '#fff6e0', 6, [0, 0, 1.1])]), head);
  duck.position.set(8.0, G0 + 1.08, -2.85); duck.scale.setScalar(1.2); g.add(duck);
  anim.push((t, w) => {
    dog.scale.y = 1.25 * (1 + Math.sin(t * 1.7) * 0.04);
    const awake = S(4.5, 2.5, Math.hypot(w.ball.x - 8, w.ball.z + 1));
    head.position.set(0.2 + awake * 0.06, 0.2 + awake * 0.24, 0); head.rotation.z = -0.5 * (1 - awake) + awake * Math.sin(t * 8) * 0.15;
  });
}

// 2. 綱を引いてテントが立つ
function bigTent(g, anim, r) {
  const C = [19, G0, -11.5], R = 6.2, WALL = 2.6, TOP = 9;
  const cloth = shade(new THREE.Mesh(tentGeo(R, WALL, TOP, 14, ['#d0413c', '#f1e2bd']), vmat2())); cloth.position.set(...C); g.add(cloth);
  const flag = joined([cy(0.05, 0.05, 1.4, 0, 0.7, 0, WOOD), tri([0, 1.4, 0], [0, 0.9, 0], [1, 1.15, -0.4], '#e8b84c')], vmat2()); g.add(flag);
  const door = joined([tri([0, 0, 0], [0, 2.4, 0], [1.3, 0, -0.2], '#3c1c20'), tri([0, 0, 0], [0, 2.4, 0], [-1.3, 0, 0.2], '#3c1c20')], vmat2()); door.position.set(C[0] + R * 0.6, G0, C[2] + R * 0.83); door.rotation.y = 0.63; g.add(door);
  // 綱と、引く人たち
  const ropes = [], pull = [];
  for (let i = 0; i < 6; i++) {
    const x = 18.6 + i * 1.8, m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), std('hemp', { color: '#d8bc80', roughness: 0.9 }));
    m.castShadow = true; g.add(m); ropes.push({ m, end: [x, 0.1, -1.6], k: i });
    const who = joined([rod([-0.12, 0, 0], [0, 0.45, 0.02], 0.08, DARK), rod([0.12, 0, 0.1], [0, 0.45, 0.02], 0.08, DARK), rod([0, 0.45, 0], [0, 0.95, 0.18], 0.17, COLS[i], 8), ob(0.16, 0, 1.16, 0.24, '#e8b48c'), cone(0.17, 0.18, 0, 1.33, 0.24, COLS[(i + 3) % 6], 8), rod([0.14, 0.86, 0.14], [0, 0.72, -0.3], 0.05, COLS[i]), rod([-0.14, 0.86, 0.14], [0, 0.72, -0.3], 0.05, COLS[i])]);
    who.position.set(x, G0, -1.7 - (i % 2) * 0.25); g.add(who); pull.push(who);
  }
  const up = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3();
  anim.push((t, w) => {
    const k = state.tent, h = 0.16 + 0.84 * S(0, 1, k), wob = k > 0 && k < 1 ? Math.sin(t * 7) * 0.03 : 0;
    cloth.scale.set(1.06 - 0.06 * h, h + wob, 1.06 - 0.06 * h);
    flag.position.set(C[0], G0 + TOP * (h + wob), C[2]); flag.rotation.y = Math.sin(t * 2) * 0.2;
    door.scale.y = clamp((h - 0.4) * 1.7, 0.02, 1);
    for (const o of ropes) {
      A.set(C[0] + (o.k - 2.5) * 0.25, G0 + TOP * h * 0.95, C[2] + 0.3); B.set(o.end[0], o.end[1] - 0.15, o.end[2] - 0.5);
      const d = B.clone().sub(A), L = d.length(); o.m.position.copy(A).add(B).multiplyScalar(0.5); o.m.scale.y = L; o.m.quaternion.setFromUnitVectors(up, d.divideScalar(L));
    }
    pull.forEach((p, i) => { p.rotation.x = k > 0 && k < 1 ? 0.35 + Math.sin(t * 5 + i) * 0.18 : -0.05; });
  });
  // まわりの小屋と樽
  const list = [];
  for (let i = 0; i < 16; i++) { const x = 25.4 + r() * 1.6, z = -5 - i * 1.3; if (i % 2) list.push(cy(0.35, 0.35, 0.8, x, G0 + 0.4, z, COLS[i % 6], 10), tor(0.36, 0.03, x, G0 + 0.6, z, DARK, [Math.PI / 2, 0, 0], 4, 12)); else list.push(bx(0.8, 0.6, 0.7, x, G0 + 0.3, z, WOOD, [0, r() * 2, 0]), bx(0.84, 0.08, 0.74, x, G0 + 0.62, z, '#e8b84c', [0, r() * 2, 0])); }
  g.add(joined(list));
}

// 3. 昼の稽古場
function practice(g, anim) {
  const list = [];
  // 道の両わきの柱と旗
  for (let i = 0; i < 4; i++) { const z = -2 - i * 8; list.push(cy(0.09, 0.11, 3.6, 27.3, G0 + 1.8, z, i % 2 ? '#d0413c' : CREAM), ob(0.15, 27.3, G0 + 3.7, z, '#e8b84c')); if (i < 3) bunting(list, [27.3, G0 + 3.5, z], [27.3, G0 + 3.5, z - 8], 0.6, 13); }
  // 輪くぐりの輪。紙のひらひらがつく
  const hz = -23.6;
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; list.push(paint(put(new THREE.TorusGeometry(2.05, 0.11, 6, 4, TAU / 20), [30, 0.75, hz], [0, 0, a]), i % 2 ? '#d0413c' : '#ffd23d')); list.push(tri([30 + Math.cos(a) * 2.1, 0.75 + Math.sin(a) * 2.1, hz], [30 + Math.cos(a + 0.2) * 2.1, 0.75 + Math.sin(a + 0.2) * 2.1, hz], [30 + Math.cos(a + 0.1) * 2.55, 0.75 + Math.sin(a + 0.1) * 2.55, hz], COLS[i % 6])); }
  for (const s of [-1, 1]) list.push(cy(0.1, 0.16, 1.6, 30 + s * 2.15, G0 + 0.8, hz, WOOD));
  // 稽古の道具。こん棒、玉、たらい
  for (let i = 0; i < 7; i++) { const x = 33.1 + (i % 3) * 0.35, z = -10.5 - i * 0.55; list.push(cy(0.05, 0.13, 0.55, x, G0 + 0.14, z, COLS[i % 6], 8, [Math.PI / 2, 0, i]), cy(0.04, 0.04, 0.25, x, G0 + 0.14, z - 0.36, CREAM, 6, [Math.PI / 2, 0, i])); }
  for (let i = 0; i < 9; i++) list.push(ob(0.2, 33 + (i % 3) * 0.45, G0 + 0.2, -19 - Math.floor(i / 3) * 0.45, COLS[i % 6]));
  g.add(joined(list, vmat2()));
}

// 4. 円い舞台と客席。手前は低く
function arena(g, anim, r) {
  const C = [21, -31], list = [], lit = [], wires = [];
  for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * TAU; if (Math.cos(a) > 0.9) continue; const x = C[0] + Math.cos(a) * 5.85, z = C[1] + Math.sin(a) * 5.85; list.push(bx(0.72, 0.5, 0.34, x, -0.05, z, i % 2 ? '#d0413c' : CREAM, [0, -a + Math.PI / 2, 0]), bx(0.74, 0.08, 0.42, x, 0.22, z, '#e8b84c', [0, -a + Math.PI / 2, 0])); if (i % 2) lit.push([x, 0.36, z, '#ffd27a', 0.06]); }
  list.push(cy(5.85, 6.0, 0.6, C[0], G0 + 0.2, C[1], '#8c2e3a', 48, null, true));
  // 舞台の真ん中の星
  const star = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = (i + 1) / 10 * TAU, q = (t, n) => [C[0] + Math.cos(t) * (n % 2 ? 0.85 : 2), 0.012, C[1] + Math.sin(t) * (n % 2 ? 0.85 : 2)]; star.push(tri([C[0], 0.012, C[1]], q(b, i + 1), q(a, i), i % 2 ? '#d0413c' : '#e8a02c')); }
  const sm = new THREE.Mesh(mergeGeometries(star), vmat2()); sm.receiveShadow = true; g.add(sm);
  // 客。近い 2 列は手を振る
  const seats = [];
  for (let row = 0; row < 5; row++) {
    const rr = 7 + row * 1.05, n = Math.floor(rr * TAU / 0.72);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), front = c + s > 0.35;
      if (front && row > 1) continue;
      if (c > 0.86 || (c > -0.2 && s < -0.75 && row > 3)) continue;
      const y = front ? G0 + row * 0.18 : G0 + 0.25 + row * 0.55;
      seats.push({ x: C[0] + c * rr, y, z: C[1] + s * rr, a, row, i, k: r() });
    }
    // 段
    for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * TAU, c = Math.cos(a), s = Math.sin(a); if (c > 0.86 || (c + s > 0.35 && row > 1)) continue; const h = c + s > 0.35 ? 0.18 * row + 0.1 : 0.55 * row + 0.25; list.push(bx(rr * TAU / 40 + 0.06, h, 1.04, C[0] + c * rr, G0 + h / 2 - 0.02, C[1] + s * rr, row % 2 ? '#5a3a58' : '#6e4866', [0, -a + Math.PI / 2, 0])); }
  }
  g.add(joined(list, vmat2()));
  const n = seats.length, white = () => std('crowd', { color: '#ffffff', roughness: 0.75 });
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.24, 0.55, 8), white(), n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 9, 7), white(), n), hat = new THREE.InstancedMesh(new THREE.ConeGeometry(0.19, 0.18, 8), white(), n), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.42, 0.075).translate(0, 0.19, 0), white(), n * 2);
  const c = new THREE.Color(), o = new THREE.Object3D(), skin = ['#f0c8a0', '#d8a078', '#a87050', '#f4d8b8'], wear = ['#d86a5a', '#e8b860', '#5aa8a0', '#6a86c8', '#a878b8', '#78b070', '#e8dcc0', '#8a5a6a'];
  seats.forEach((s, i) => {
    const col = wear[Math.floor(s.k * 7919) % wear.length];
    body.setColorAt(i, c.set(col)); arm.setColorAt(i * 2, c); arm.setColorAt(i * 2 + 1, c); head.setColorAt(i, c.set(skin[Math.floor(s.k * 997) % 4])); hat.setColorAt(i, c.set(wear[Math.floor(s.k * 431) % wear.length]));
  });
  const set = (mesh, i, x, y, z, ry, rz, sc = 1) => { o.position.set(x, y, z); o.rotation.set(0, ry, rz, 'YXZ'); o.scale.setScalar(sc); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); };
  const pose = (t, cheer) => seats.forEach((s, i) => {
    const face = Math.atan2(C[0] - s.x, C[1] - s.z), live = s.row < 2 || s.k < cheer * 0.5;
    const jump = cheer * Math.max(0, Math.sin(t * 7 + s.k * 20)) * 0.12, sx = Math.cos(face), sz = -Math.sin(face), y = s.y + jump;
    set(body, i, s.x, y + 0.3, s.z, face, 0); set(head, i, s.x, y + 0.72, s.z, face, 0); set(hat, i, s.x, y + 0.9, s.z, face, 0, s.k < 0.55 ? 1 : 0.001);
    for (const d of [-1, 1]) {
      const wave = !live ? 0 : cheer > 0.3 ? 1 : (s.i % 7 === 0 && d > 0 ? 0.9 : s.i % 3 === 0 ? 0.45 + 0.4 * Math.sin(t * 9 + i) : 0);
      const lift = wave > 0 ? -d * (0.35 + (1 - wave) * 1.2 + Math.sin(t * 6 + i * 2) * 0.2) : -d * 2.75;
      set(arm, i * 2 + (d > 0 ? 1 : 0), s.x + sx * d * 0.18, y + 0.45, s.z + sz * d * 0.18, face, lift);
    }
  });
  pose(0, 0);
  for (const m of [body, head, hat, arm]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; g.add(m); }
  anim.push((t, w) => { const d = Math.hypot(w.ball.x - C[0], w.ball.z - C[1]); if (d < 14) pose(t, state.fly > 0.3 || state.done ? 1 : 0); });
  // 柱と提灯の綱。奥だけ高く立てる
  const posts = [];
  const P = [[-0.95, 12.4, 10], [-0.55, 12.4, 12], [-0.15, 12.4, 10], [0.25, 12.6, 6], [0.6, 12.6, 6]].map(([a, d, h]) => { const q = Math.PI * (1 + a * 0.62 + 0.22); return [C[0] + Math.cos(q) * d, G0 + h, C[1] + Math.sin(q) * d]; });
  for (const p of P) posts.push(cy(0.14, 0.2, p[1] - G0, p[0], (p[1] + G0) / 2, p[2], '#3d62b8'), ob(0.26, p[0], p[1] + 0.2, p[2], '#e8b84c'), tri([p[0], p[1] + 1.4, p[2]], [p[0], p[1] + 0.7, p[2]], [p[0] + 1, p[1] + 1.05, p[2] - 0.6], '#d0413c'));
  for (let i = 0; i < P.length - 1; i++) { strand(lit, wires, P[i], P[i + 1], 1.4, 16); strand(lit, wires, [P[i][0], P[i][1] * 0.6, P[i][2]], [P[i + 1][0], P[i + 1][1] * 0.6, P[i + 1][2]], 0.8, 14); }
  g.add(joined([...posts, ...wires], vmat2())); lamps(lit, g);
  // 提灯を持って集まる客の列
  const walk = [], flame = [];
  for (let i = 0; i < 26; i++) {
    const k = i / 26, x = 36 + Math.sin(k * 9) * 0.8 + (i % 2) * 0.7, z = -8 - k * 34;
    walk.push(cy(0.1, 0.2, 0.5, x, G0 + 0.25, z, COLS[i % 6]), ob(0.13, x, G0 + 0.62, z, '#e8b48c'), rod([x, G0 + 0.4, z], [x - 0.3, G0 + 0.75, z + 0.05], 0.02, WOOD, 3));
    flame.push([x - 0.3, G0 + 0.7, z + 0.05, i % 3 ? '#ffd27a' : '#ff9a6a', 0.09]);
  }
  const guests = new THREE.Group(); guests.add(joined(walk)); lamps(flame, guests); g.add(guests);
  anim.push(() => { guests.visible = state.p > 1.7 && state.p < 3.5; });
  // 光の筋
  const beam = wrap(canvasTex(128, (q, s) => { const gr = q.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, s, s); }));
  const beams = [];
  P.forEach((p, i) => {
    const m = new THREE.MeshBasicMaterial({ map: beam, color: ['#ffd890', '#ffb0a0', '#fff0c8', '#ffd890', '#ffc0d8'][i], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    const cg = new THREE.ConeGeometry(1.9, 1, 24, 1, true); cg.translate(0, -0.5, 0);
    const b = fx(new THREE.Mesh(cg, m)); b.position.set(p[0], p[1], p[2]); g.add(b); beams.push({ b, m, p, i });
  });
  const down = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3();
  anim.push((t) => {
    const night = S(2.2, 3, state.p) * (state.p < 3.5 ? 1 : 0);
    for (const q of beams) { v.set(C[0] + Math.sin(t * 0.6 + q.i * 2.1) * 3, 0, C[1] + Math.cos(t * 0.47 + q.i) * 3).sub(q.b.position); q.b.scale.y = v.length(); q.b.quaternion.setFromUnitVectors(down, v.normalize()); q.m.opacity = 0.2 * night; q.b.visible = night > 0.02; }
  });
}

// 舞台の光の輪と、飛んでいる玉を追う明かり
function spotlight(g, anim) {
  const mk = (size, color, flat) => {
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: haloTex(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    if (flat) m.rotation.x = -Math.PI / 2; g.add(m); return m;
  };
  const pool = mk(15, '#ffc070', true), spot = mk(4.5, '#fff0c0', true), halo = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: '#ffe8a8', transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  halo.scale.setScalar(3.2); g.add(halo);
  const N = 36, trail = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), N)), o = new THREE.Object3D();
  trail.frustumCulled = false; g.add(trail);
  pool.position.set(21, 0.06, -31); halo.renderOrder = 9;
  anim.push((t, w) => {
    const night = S(2.2, 3, state.p) * (state.p < 3.5 ? 1 : 0), b = w.ball, on = w.ride?.q.id === 'trapeze';
    pool.material.opacity = 0.42 * night;
    spot.position.set(clamp(b.x, 16, 26), 0.09, clamp(b.z, -36, -26)); spot.material.opacity = on ? 0.85 * night : 0;
    const close = state.camRide || 0;
    halo.position.set(b.x, b.y, b.z); halo.material.opacity = on ? 0.6 - 0.35 * close : 0; halo.scale.setScalar(3.2 - 2.1 * close);
    // 尾は飛んだ道をさかのぼって置く。コマ送りや撮影でも同じ形になる
    const r = w.ride;
    trail.visible = !!r && r.d > 0.4;
    for (let i = 0; trail.visible && i < N; i++) {
      const d = r.d - i * 0.22, k = d > 0 ? 1 - i / N : 0, tr = r.q.tr, j = Math.max(1, tr.len.findIndex((v) => v >= Math.max(0, d)));
      const q = tr.list[j];
      o.position.set(q[0] + Math.sin(i * 2.4) * 0.2 * (i / 8), q[1] - 0.04 * i / 6 + Math.sin(t * 9 + i) * 0.06, q[2] + Math.cos(i * 1.7) * 0.2 * (i / 8));
      o.rotation.set(t * 3 + i, i, 0); o.scale.setScalar(close > 0.5 && i < 4 ? 0 : 0.15 * k * (i % 3 ? 0.65 : 1.25) * (1 - 0.6 * close)); o.updateMatrix(); trail.setMatrixAt(i, o.matrix);
    }
    trail.instanceMatrix.needsUpdate = true;
    halo.visible = on; spot.visible = on && night > 0.02;
  });
}

// 空中ぶらんこ。待つ 3 本と、玉を運ぶ 1 本
function trapeze(g, anim, track) {
  const hang = (x, y, z, c) => {
    const o = new THREE.Group();
    o.add(joined([rod([-0.55, 0, 0.55], [-0.12, 6, 0.12], 0.045, CREAM, 4), rod([0.55, 0, -0.55], [0.12, 6, -0.12], 0.045, CREAM, 4), rod([-0.6, 0, 0.6], [0.6, 0, -0.6], 0.11, c, 8), ob(0.12, -0.62, 0, 0.62, '#e8b84c'), ob(0.12, 0.62, 0, -0.62, '#e8b84c')]));
    o.position.set(x, y, z); g.add(o); return o;
  };
  const idle = [[22.5, 4, -34.6, '#3d62b8'], [19.5, 6, -35, '#2f8c86'], [16, 7.6, -34.8, '#8c4a9e']].map(([x, y, z, c], i) => ({ o: hang(x, y, z, c), x, y, z, i }));
  const ride = hang(track.list[0][0], 0.1, track.list[0][2], '#d0413c');
  ['#f4c43c', '#2fb0a0', '#e8607a'].forEach((c, i) => idle[i].o.add(performer(c, i === 1)));
  // 天井の梁
  g.add(joined([rod([26, 12.5, -33], [20, 13.6, -37.5], 0.12, '#3d62b8'), rod([20, 13.6, -37.5], [11.5, 13, -38.5], 0.12, '#3d62b8'), cy(0.16, 0.22, 14, 11.5, 6, -38.8, '#3d62b8'), cy(0.16, 0.22, 14.2, 26.4, 6.1, -38, '#3d62b8'), rod([26.4, 13.2, -38], [20, 13.6, -37.5], 0.1, '#3d62b8')]));
  anim.push((t, w) => {
    for (const q of idle) { const a = Math.sin(t * 1.6 + q.i * 2) * 0.22; q.o.position.set(q.x + Math.sin(a) * 6, q.y + (1 - Math.cos(a)) * 6, q.z); q.o.rotation.z = a; }
    const on = w.ride?.q.id === 'trapeze', b = w.ball;
    if (on) ride.position.set(b.x, b.y - 0.38, b.z);
    else if (w.done_?.trapeze) ride.position.set(13.5, 7, -38.6);
    else ride.position.set(18.5, -0.1, -31);
  });
}

// 5,6. 高い台の足場、しまの屋根の下の小テント、綱渡りと安全網
function highway(g, anim, r) {
  const list = [];
  const pole = (x, z, c) => list.push(cy(0.14, 0.18, 8 - G0 - 0.1, x, (8 + G0) / 2 - 0.05, z, c), ob(0.2, x, G0 + 0.15, z, '#e8b84c'));
  for (const x of [9.3, 14.7]) for (const z of [-38.7, -35.3]) pole(x, z, '#d0413c');
  for (const x of [-4.8, -2.2]) for (const z of [-38.7, -35.3]) pole(x, z, '#3d62b8');
  for (const x of [-15.7, -12.3]) for (const z of [-38.7, -35.3]) pole(x, z, '#2f8c86');
  for (const [a, b] of [[9.3, 14.7], [-15.7, -12.3]]) list.push(rod([a, 1, -35.3], [b, 7.6, -35.3], 0.05, WOOD), rod([b, 1, -35.3], [a, 7.6, -35.3], 0.05, WOOD));
  // 旗のついた手すり
  bunting(list, [15, 9, -39], [9, 9, -39], 0.3, 10); bunting(list, [-12, 9, -39], [-16, 9, -39], 0.2, 7);
  // 屋根の下: 両側へ下る帆布と壁
  const N = 24, top = (i) => 7.45 - 0.4 * Math.sin(i / N * Math.PI * 4) ** 2, X = (i) => -2 + 11 * i / N;
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const c = Math.floor(i / 2) % 2 ? '#2f8c86' : '#f1e2bd', sag = (k) => (k % 2) * 0.16;
    const rows = (k) => [[X(k), top(k), -37 + s * 1.4], [X(k), 5.6 - sag(k), -37 + s * 2.8], [X(k), 4.2 - sag(k), -37 + s * 4.3], [X(k), G0, -37 + s * 4]];
    const a = rows(i), b = rows(i + 1);
    for (let j = 0; j < 3; j++) { const col = j === 2 ? (Math.floor(i / 2) % 2 ? '#d0413c' : '#e8d8b0') : c; list.push(tri(a[j], a[j + 1], b[j], col), tri(b[j], a[j + 1], b[j + 1], col)); }
    list.push(tri(a[2], [(X(i) + X(i + 1)) / 2, 3.7 - sag(i), -37 + s * 4.36], b[2], '#e8b84c'));
    if (i % 2 === 0) list.push(rod(a[0], a[1], 0.045, '#e8c060', 4), rod(a[1], a[2], 0.045, '#e8c060', 4));
  }
  for (const x of [-2, 9]) for (const s of [-1, 1]) list.push(tri([x, 7.4, -37], [x, 7.4, -37 + s * 1.4], [x, G0, -37 + s * 4], '#c8b490'), tri([x, 7.4, -37], [x, G0, -37 + s * 4], [x, G0, -37], '#c8b490'));
  // 綱の道の太綱
  for (const dz of [-1.0, 1.0]) { let prev = [-4.6, 8.3, -37 + dz * 1.5]; for (let i = 1; i <= 16; i++) { const k = i / 16, p = [-4.6 - 7.8 * k, 8.3 - Math.sin(k * Math.PI) * 0.35, -37 + dz * (1.5 - Math.sin(k * Math.PI) * 0.45)]; list.push(rod(prev, p, 0.05, '#d8bc80'), rod([p[0], p[1], p[2]], [p[0], 7.75, -37 + dz * 0.9], 0.02, '#d8bc80', 3)); prev = p; } }
  g.add(joined(list, vmat2()));
  // 安全網。落ちても大丈夫と見える
  const pts = [];
  const ny = (x, z) => 3.2 - 0.9 * Math.sin((x + 12.5) / 8.4 * Math.PI) * Math.sin((z + 40) / 6 * Math.PI);
  for (let i = 0; i <= 14; i++) for (let j = 0; j <= 10; j++) { const x = -12.5 + i * 0.6, z = -40 + j * 0.6; if (i < 14) pts.push(x, ny(x, z), z, x + 0.6, ny(x + 0.6, z), z); if (j < 10) pts.push(x, ny(x, z), z, x, ny(x, z + 0.6), z + 0.6); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(fx(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#efe4c8', transparent: true, opacity: 0.6 }))));
  // 道の下は楽屋のテントと屋台と荷車。灯の下で大きさがわかる
  const camp = [], glow = [];
  for (const [x, z, rr, col] of [[14, -44, 1.8, '#3d62b8'], [6, -45, 2.3, '#d0413c'], [-8, -45, 2, '#8c4a9e'], [-19, -42, 1.7, '#e8a02c'], [-8, -30, 1.5, '#2f8c86'], [3, -29, 1.3, '#d0413c']]) {
    const m = new THREE.Mesh(tentGeo(rr, rr * 0.7, rr * 2, 8, [col, '#f1e2bd']), vmat2()); m.position.set(x, G0, z); shade(m); g.add(m);
    camp.push(tri([x + rr * 0.55, G0, z + rr * 0.86], [x + rr * 0.55, G0 + rr * 0.75, z + rr * 0.86], [x + rr * 0.95, G0, z + rr * 0.55], '#ffd880'));
    glow.push([x + rr * 0.9, G0 + rr * 0.9, z + rr * 0.9, '#ffd27a', 0.1]);
  }
  wagon(camp, 0.5, -42.5, '#2f8c86', '#d0413c', 0.3); wagon(camp, -13, -43, '#d0413c', '#3d62b8', -0.2); wagon(camp, -1, -31.5, '#8c4a9e', null, 1.2);
  for (const [x, z] of [[10, -31], [-2, -44], [-17, -33], [-11, -32]]) { camp.push(cy(0.06, 0.09, 2.4, x, G0 + 1.2, z, WOOD), bx(0.3, 0.36, 0.3, x, G0 + 2.5, z, '#ffe0a0'), cone(0.28, 0.2, x, G0 + 2.78, z, '#d0413c', 4)); glow.push([x + 0.2, G0 + 2.5, z + 0.2, '#ffc860', 0.13]); }
  g.add(joined(camp, vmat2())); lamps(glow, g);
  // 引っかかった風船
  const bal = joined([ob(0.38, 0, 0, 0, '#ff6a7a', [1, 1.18, 1]), cone(0.07, 0.1, 0, -0.48, 0, '#ff6a7a', 6), rod([0, -0.5, 0], [0.1, -1, 0.05], 0.012, CREAM, 3), rod([0.1, -1, 0.05], [-0.2, -1.5, 0], 0.012, CREAM, 3)]);
  g.add(bal); anim.push((t) => { bal.position.set(-1.7 + Math.sin(t * 1.1) * 0.12, 8.5 + Math.sin(t * 1.7) * 0.08, -34.9); bal.rotation.z = Math.sin(t * 1.1) * 0.15; });
  const lit = [], wires = [];
  strand(lit, wires, [15, 9.6, -39.2], [-2, 9.4, -39.4], 1, 30); strand(lit, wires, [-2, 9.4, -39.4], [-16, 9.8, -39.2], 1, 26);
  for (const x of [15, -2, -16]) wires.push(cy(0.07, 0.07, 2, x, 8.8, -39.3, WOOD));
  g.add(joined(wires)); lamps(lit, g);
}

// 大砲と星の幕
function cannon(g, anim, all, track) {
  const at = [-14.5, 8, -37], dir = new THREE.Vector3(-0.22, 1, 0.55).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), e = new THREE.Euler().setFromQuaternion(q);
  const list = [], along = (d) => [at[0] - 0.7 + dir.x * d, at[1] + 0.35 + dir.y * d, at[2] - 0.55 + dir.z * d];
  const R = [e.x, e.y, e.z];
  list.push(cy(0.5, 0.66, 1.9, ...along(0.5), '#3d62b8', 18, R), tor(0.53, 0.1, ...along(1.45), '#e8b84c', null, 6, 24), ob(0.66, ...along(-0.45), '#3d62b8'));
  list[1] = paint(new THREE.TorusGeometry(0.53, 0.1, 6, 24).rotateX(Math.PI / 2).applyQuaternion(q).translate(...along(1.45)), '#e8b84c');
  for (let i = 0; i < 3; i++) list.push(paint(new THREE.TorusGeometry(0.64 - i * 0.05, 0.05, 5, 24).rotateX(Math.PI / 2).applyQuaternion(q).translate(...along(0.1 + i * 0.45)), i % 2 ? '#d0413c' : CREAM));
  for (const s of [-1, 1]) { const w = [at[0] - 0.7 + s * 0.8, at[1] + 0.45, at[2] - 0.8]; list.push(tor(0.45, 0.08, ...w, '#e8b84c', [0, Math.PI / 2, 0])); for (let a = 0; a < 6; a++) list.push(rod(w, [w[0], w[1] + Math.sin(a) * 0.43, w[2] + Math.cos(a) * 0.43], 0.035, '#d0413c', 4)); }
  g.add(joined(list));
  // 星の幕。撃つと左右に開く。道の上だけに現れる
  const tx = canvasTex(512, (c, s) => {
    const r = rng(77), gr = c.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#10163c'); gr.addColorStop(1, '#2a2a6a'); c.fillStyle = gr; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(i * s / 8, 0, 14, s); }
    for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, rr = 4 + r() * 14; c.fillStyle = ['#ffd35a', '#fff4d0', '#ffb04a'][i % 3]; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, d = k % 2 ? rr * 0.42 : rr; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.fill(); }
    c.fillStyle = '#e8b84c'; c.fillRect(0, s - 22, s, 22);
  });
  const mat = phys({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
  const halves = [-1, 1].map((s) => {
    const gm = new THREE.PlaneGeometry(4.5, 8.5, 20, 8), p = gm.attributes.position, uv = gm.attributes.uv;
    for (let i = 0; i < p.count; i++) { p.setZ(i, Math.sin(p.getX(i) * 4.5) * 0.22); uv.setX(i, uv.getX(i) * 0.5 + (s > 0 ? 0.5 : 0)); }
    gm.computeVertexNormals(); const m = new THREE.Mesh(gm, mat); all.add(m); return { m, s };
  });
  const rail = joined([rod([-20, 18.4, -26.5], [-10.4, 18.4, -26.5], 0.1, '#e8b84c')]); all.add(rail);
  // 砲煙と紙吹雪
  const smoke = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#f4ecec', transparent: true, opacity: 0.7, depthWrite: false }), 14)); smoke.frustumCulled = false; all.add(smoke);
  const o = new THREE.Object3D(); let fired = -9;
  anim.push((t, w) => {
    const on = w.ride?.q.id === 'cannon', done = w.done_?.cannon;
    if (on && w.ride.fired && fired < 0) fired = w.t; if (w.t < 0.5) fired = -9;
    const k = fired > 0 ? S(0, 0.45, w.t - fired) : 0;
    for (const h of halves) { h.m.position.set(-15.2 + h.s * (2.25 + k * 2.6), 14, -26.5); h.m.scale.x = 1 - k * 0.6; h.m.visible = on || (w.ball.y > 6 && w.ball.x < -10); }
    rail.visible = halves[0].m.visible && !done;
    if (done) for (const h of halves) h.m.visible = false;
    const a = fired > 0 ? w.t - fired : 9;
    smoke.visible = a < 1.6;
    if (smoke.visible) { for (let i = 0; i < 14; i++) { const d = i * 2.4; o.position.set(-15.2 + Math.cos(d) * a * 1.4, 9.6 + Math.sin(d * 1.7) * a + a, -35.8 + Math.sin(d) * a * 1.4); o.scale.setScalar((0.25 + (i % 4) * 0.08) * (1 + a * 1.5) * (1 - a / 1.6)); o.updateMatrix(); smoke.setMatrixAt(i, o.matrix); } smoke.instanceMatrix.needsUpdate = true; }
  });
}

// 7. 翌朝の野原。丸い草の跡と紙吹雪、去っていく荷車
function morning(g, anim, r) {
  const C = [-12, -13];
  const tx = canvasTex(1024, (c, s) => {
    const q = rng(61), m = s / 2; c.clearRect(0, 0, s, s);
    c.fillStyle = 'rgba(210,190,120,.55)'; c.beginPath(); c.arc(m, m, s * 0.4, 0, TAU); c.fill();
    c.lineWidth = s * 0.05; c.strokeStyle = 'rgba(150,108,60,.75)'; c.beginPath(); c.arc(m, m, s * 0.43, 0, TAU); c.stroke();
    c.lineWidth = 3; for (let i = 0; i < 2600; i++) { const a = q() * TAU, d = Math.sqrt(q()) * s * 0.39, x = m + Math.cos(a) * d, y = m + Math.sin(a) * d; c.strokeStyle = q() < 0.5 ? 'rgba(236,222,150,.7)' : 'rgba(120,130,60,.6)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.sin(a) * 14, y + Math.cos(a) * 14); c.stroke(); }
    // 杭の穴
    c.fillStyle = 'rgba(80,55,35,.85)'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.beginPath(); c.arc(m + Math.cos(a) * s * 0.475, m + Math.sin(a) * s * 0.475, 9, 0, TAU); c.fill(); }
  });
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4), phys({ map: tx, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 })); mark.rotation.x = -Math.PI / 2; mark.position.set(C[0], 0.012, C[1]); mark.receiveShadow = true; g.add(mark);
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.14, 0.09).rotateX(-Math.PI / 2), std('conf', { color: '#ffffff', side: THREE.DoubleSide, roughness: 0.5 }), 520), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 520; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 6.5, x = C[0] + Math.cos(a) * d * 1.05, z = C[1] + Math.sin(a) * d * 0.8;
    o.position.set(x, (x > -19 && x < -5 && z > -18 && z < -8 ? 0 : G0) + 0.02 + (i % 7) * 0.002, z); o.rotation.set(0, r() * TAU, 0); o.updateMatrix(); conf.setMatrixAt(i, o.matrix); conf.setColorAt(i, c.set(['#ff5a6a', '#ffd23d', '#3ac0b0', '#5a80e8', '#ffffff', '#c070d0'][i % 6]));
  }
  conf.frustumCulled = false; g.add(conf);
  const list = [];
  // 忘れ物の靴が一足
  for (const [x, z, a] of [[-14.2, -9.6, 0.5], [-13.75, -9.45, 0.75]]) list.push(ob(0.17, x, 0.09, z, '#d0413c', [1.6, 0.65, 0.95], [0, a, 0]), ob(0.11, x - 0.14 * Math.cos(a), 0.17, z + 0.14 * Math.sin(a), '#d0413c'), bx(0.5, 0.05, 0.3, x, 0.025, z, '#f4e6c4', [0, a, 0]), tor(0.05, 0.015, x, 0.2, z, '#fff6e0', [Math.PI / 2, 0, 0], 4, 8));
  // 遠くの道
  list.push(bx(60, 0.04, 2.6, -18, G0 + 0.02, -23.5, '#c8a878'), bx(60, 0.05, 0.25, -18, G0 + 0.03, -23.5, '#9c8458'));
  for (let i = 0; i < 22; i++) list.push(cy(0.05, 0.05, 0.6, 2 - i * 1.8, G0 + 0.3, -21.6, '#e8dcc0', 6));
  list.push(bx(40, 0.07, 0.08, -17, G0 + 0.5, -21.6, '#e8dcc0'), cy(0.08, 0.08, 1.8, -8, G0 + 0.9, -21.4, WOOD), bx(0.9, 0.35, 0.08, -8.3, G0 + 1.6, -21.4, CREAM, [0, 0.2, 0]));
  g.add(joined(list));
  // 道ばたの木と、朝の鳥
  const trees = [];
  for (const [x, z, k] of [[-25, -16, 1.3], [-23.5, -17.5, 0.8], [-3, -27, 1.1], [-19, -29, 1.5], [-28, -27, 0.9], [-1, -19.5, 0.7]]) {
    trees.push(cy(0.18 * k, 0.28 * k, 1.8 * k, x, G0 + 0.9 * k, z, '#7a5434', 7));
    for (const [dx, dy, dz, rr] of [[0, 2.5, 0, 1.15], [0.7, 2, 0.2, 0.75], [-0.6, 2.1, -0.2, 0.8], [0.1, 3.3, 0.1, 0.7]]) trees.push(ob(rr * k, x + dx * k, G0 + dy * k, z + dz * k, dy > 2.4 ? '#8aa858' : '#6f9050'));
  }
  g.add(joined(trees, std('matte', { vertexColors: true, roughness: 1 })));
  knoll(g, r);
  const birds = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Group(), wing = (d) => { const w = joined([tri([0.12, 0, 0], [-0.12, 0, 0], [0, 0, d * 0.45], '#fff8ec')], vmat2()); w.castShadow = false; m.add(w); return w; }; const a = wing(1), b = wing(-1); g.add(m); birds.push({ m, a, b, i }); }
  anim.push((t) => { if (!g.visible) return; for (const q of birds) { q.m.position.set(-22 + ((t * 0.9 + q.i * 1.3) % 20), 3.2 + Math.sin(t + q.i) * 0.3 + q.i * 0.25, -22 - q.i * 0.8 + Math.sin(q.i * 4)); const f = Math.sin(t * 6 + q.i) * 0.6; q.a.rotation.x = -f; q.b.rotation.x = f; } });
  depart(g, anim, r);
}

// ── 人と馬。向き ang は +z が正面 ──
const moved = (list, part, x, y, z, ang, s = 1) => { for (const g of part) list.push(put(g, [x, y, z], [0, ang, 0], [s, s, s])); };
const gem = (r, x, y, z, c) => paint(put(new THREE.OctahedronGeometry(r, 0), [x, y, z]), c);
const ball8 = (r, x, y, z, c, s) => paint(put(new THREE.SphereGeometry(r, 6, 5), [x, y, z], null, s), c);
function person(list, x, z, ang, k, wave, y = G0, s = 1) {
  const col = COLS[k % 6], skin = ['#f0c8a0', '#d8a078', '#a87050'][k % 3];
  const part = [rod([-0.11, 0, 0], [-0.08, 0.45, 0], 0.07, DARK), rod([0.11, 0, 0], [0.08, 0.45, 0], 0.07, DARK), cy(0.13, 0.25, 0.55, 0, 0.7, 0, col), ball8(0.17, 0, 1.13, 0, skin),
    rod([-0.15, 0.9, 0], [-0.3, 0.52, 0.06], 0.05, col), rod([0.15, 0.9, 0], wave ? [0.45, 1.35, 0] : [0.3, 0.52, 0.06], 0.05, col), ball8(0.065, wave ? 0.47 : 0.31, wave ? 1.42 : 0.5, wave ? 0 : 0.06, skin)];
  if (k % 2) part.push(cy(0.23, 0.23, 0.03, 0, 1.26, 0, COLS[(k + 3) % 6], 10), cy(0.11, 0.13, 0.14, 0, 1.33, 0, COLS[(k + 3) % 6]));
  else part.push(ball8(0.18, 0, 1.18, -0.04, ['#3c2a20', '#8a5a34', '#c89040'][k % 3], [1, 0.9, 1]));
  moved(list, part, x, y, z, ang, s);
}
// 頭を +x に向けた馬
function horse(col) {
  const part = [ob(0.34, 0, 0.82, 0, col, [1.7, 1, 0.95]), rod([0.42, 0.95, 0], [0.72, 1.42, 0], 0.15, col, 7), ob(0.16, 0.86, 1.43, 0, col, [1.7, 0.95, 0.85]), rod([0.4, 1.12, 0], [0.68, 1.56, 0], 0.07, DARK),
    cone(0.05, 0.16, 0.74, 1.62, 0.09, col, 5), cone(0.05, 0.16, 0.74, 1.62, -0.09, col, 5), rod([-0.55, 0.95, 0], [-0.82, 0.45, 0], 0.08, DARK), tor(0.3, 0.035, 0.12, 0.84, 0, '#d0413c', [0, Math.PI / 2, 0], 4, 14)];
  for (const x of [-0.38, 0.38]) for (const z of [-0.18, 0.18]) part.push(rod([x, 0.7, z], [x + (x > 0 ? 0.06 : -0.04), 0.05, z], 0.07, col), cy(0.08, 0.09, 0.1, x + (x > 0 ? 0.06 : -0.04), 0.05, z, DARK, 6));
  return part;
}
function drawn(list, x, z, col, hood, ang, k = 0, y = G0) {
  const part = [];
  wagon(part, 0, 0, col, hood);
  for (const g of horse(['#a8683a', '#6a4430', '#d8b890'][k % 3])) part.push(put(g, [2.05, G0, 0]));
  for (const g of part) list.push(put(put(g, [0, -G0, 0]), [x, y, z], [0, ang, 0]));
}

// 昼の野原。踏み固めた道、屋台と並ぶ人、馬車、風船売り、洗濯物
function daytime(all, anim, r) {
  const g = new THREE.Group(); all.add(g);
  const X0 = -12, Z0 = -30, W = 58, D = 52;
  const tx = canvasTex(1024, (c, s) => {
    const q = rng(44), px = (x, z) => [(x - X0) / W * s, (z - Z0) / D * s];
    const paths = [[[-10, 11.6], [4, 11], [14, 11.4], [25, 10.8], [34, 11.2], [39.4, 6], [39.8, -6], [39.2, -18], [39.6, -28]], [[5, 11], [3, 16], [6, 21]], [[26, 11], [29, 16], [27, 21]], [[18, -1.6], [23, -3.6], [26, -9], [26, -18]], [[34, 11], [45, 14]]];
    const stroke = (pts, width, col) => { c.strokeStyle = col; c.lineWidth = width / W * s; c.beginPath(); pts.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](...px(x, z))); c.stroke(); };
    c.lineCap = c.lineJoin = 'round';
    for (const p of paths) { stroke(p, 3.6, 'rgba(150,120,66,.3)'); stroke(p, 2.8, 'rgba(170,132,80,.6)'); stroke(p, 2, '#b48c58'); }
    // 屋台の前の踏まれた土
    for (const [x, z] of [[0, 8.8], [6, 8.8], [14, 8.8], [21, 8.8], [28, 8.8], [36.6, -4], [36.6, -11], [36.6, -18]]) { const [a, b] = px(x, z), gr = c.createRadialGradient(a, b, 4, a, b, 56); gr.addColorStop(0, 'rgba(178,140,86,.95)'); gr.addColorStop(1, 'rgba(178,140,86,0)'); c.fillStyle = gr; c.fillRect(a - 60, b - 60, 120, 120); }
    for (const p of paths) for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 140; k++) {
      const t = q(), x = p[i][0] + (p[i + 1][0] - p[i][0]) * t + (q() - 0.5) * 2.2, z = p[i][1] + (p[i + 1][1] - p[i][1]) * t + (q() - 0.5) * 2.2, [a, b] = px(x, z);
      if (k % 3) { c.strokeStyle = ['#ecd486', '#d8b860', '#8a6434'][k % 3]; c.lineWidth = 1.6; const h = q() * TAU; c.beginPath(); c.moveTo(a, b); c.lineTo(a + Math.cos(h) * 8, b + Math.sin(h) * 8); c.stroke(); }
      else { c.fillStyle = 'rgba(90,62,34,.4)'; c.beginPath(); c.ellipse(a, b, 2.5, 4.5, q() * 3, 0, TAU); c.fill(); }
    }
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, D), phys({ map: tx, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(X0 + W / 2, G0 + 0.012, Z0 + D / 2); ground.receiveShadow = true; g.add(ground);

  const list = [];
  const stall = (x, z, ang, k) => {
    const col = COLS[k % 6], part = [bx(1.9, 0.75, 0.7, 0, 0.37, 0, WOOD), bx(2.05, 0.09, 0.85, 0, 0.78, 0, CREAM), bx(1.9, 0.3, 0.04, 0, 0.45, 0.37, col)];
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.55, 0.4]) part.push(cy(0.04, 0.05, sz < 0 ? 2.1 : 1.75, sx, sz < 0 ? 1.05 : 0.87, sz, WOOD, 6));
    for (let i = 0; i < 8; i++) {
      const x0 = -1.12 + i * 0.28, x1 = x0 + 0.28, c = i % 2 ? CREAM : col;
      part.push(tri([x0, 2.2, -0.65], [x0, 1.75, 0.65], [x1, 2.2, -0.65], c), tri([x1, 2.2, -0.65], [x0, 1.75, 0.65], [x1, 1.75, 0.65], c), tri([x0, 1.75, 0.65], [x0 + 0.14, 1.52, 0.67], [x1, 1.75, 0.65], c));
    }
    for (let i = 0; i < 9; i++) part.push(ball8(0.11, -0.75 + i * 0.19, 0.91, (i % 2) * 0.18 - 0.05, [['#e8a02c', '#ffd23d', '#f08ab0'], ['#d0413c', '#8ac040', '#e8a02c'], ['#c89050', '#e8c888', '#a86c38']][k % 3][i % 3]));
    moved(list, part, x, G0, z, ang);
  };
  // 手前の列(道の側を向く)と右の列。客は店の前に一列
  [[0, 7.3], [6, 7.4], [14, 7.2], [21, 7.3], [28, 7.4]].forEach(([x, z], i) => {
    stall(x, z, 0, i + 1); person(list, x - 0.2, z - 0.45, 0, i + 2, false);
    for (let j = 0; j < 4; j++) person(list, x + j * 0.5 - 0.2, z + 1.05 + j * 0.42, Math.PI + 0.45 + (j % 2) * 0.3, i * 4 + j, j === 3 && i % 2 === 0, G0, j === 2 ? 0.72 : 1);
  });
  [[35.6, -4], [35.5, -11], [35.7, -18]].forEach(([x, z], i) => {
    stall(x, z, Math.PI / 2, i + 3);
    for (let j = 0; j < 3; j++) person(list, x + 1.1 + j * 0.45, z - 0.2 + j * 0.55, -Math.PI / 2 - 0.5, i * 3 + j + 1, false, G0, j === 1 ? 0.72 : 1);
  });
  // 道を歩く人
  [[-5, 11.4, 1.4], [9.5, 11.5, -1.5], [10.4, 11.7, -1.5], [18, 11.2, 1.5], [32, 11.3, 1.7], [39.6, -1, 0.1], [39.4, -14, 3.1], [3.6, 15.5, 2.7], [27.6, 15, 0.4]].forEach(([x, z, a], i) => person(list, x, z, a, i + 4, i % 4 === 0));
  drawn(list, 9.5, 14.2, '#3d62b8', '#d0413c', 0.12, 0); drawn(list, 20.5, 14, '#d0413c', '#2f8c86', Math.PI - 0.1, 1); drawn(list, 42.3, -9, '#2f8c86', '#e8a02c', Math.PI / 2, 2); drawn(list, -5.5, 8, '#8c4a9e', '#3d62b8', -0.3, 1);
  // 風船売り
  for (const [x, z] of [[10.2, 8.6], [34.4, -7.6], [31.5, 9]]) {
    person(list, x, z, 0.6, 1, false);
    for (let i = 0; i < 9; i++) { const at = [x + 0.35 + Math.cos(i * 2.4) * (0.12 + i * 0.045), G0 + 1.9 + (i % 4) * 0.22, z + Math.sin(i * 2.4) * (0.12 + i * 0.045)]; list.push(rod([x + 0.3, G0 + 0.55, z + 0.05], at, 0.008, CREAM, 3), ball8(0.2, ...at, ['#ff6a7a', '#ffd23d', '#3ac0b0', '#6a90f0', '#c070d0'][i % 5], [1, 1.2, 1])); }
  }
  // 洗濯物
  const line = (a, b) => {
    for (const p of [a, b]) list.push(cy(0.05, 0.07, 1.8, p[0], G0 + 0.9, p[1], WOOD));
    const at = (k) => [a[0] + (b[0] - a[0]) * k, G0 + 1.75 - Math.sin(k * Math.PI) * 0.25, a[1] + (b[1] - a[1]) * k];
    for (let i = 0; i < 8; i++) list.push(rod(at(i / 8), at((i + 1) / 8), 0.015, DARK, 3));
    for (let i = 0; i < 6; i++) { const p = at((i + 0.2) / 6), q = at((i + 0.8) / 6), h = [0.8, 0.55, 0.95, 0.5, 0.7, 0.6][i], c = ['#f4f0e0', '#d0413c', '#5a80e8', '#ffd23d', '#f4f0e0', '#3ac0b0'][i], p2 = [p[0], p[1] - h, p[2] + 0.08], q2 = [q[0], q[1] - h, q[2] + 0.08]; list.push(tri(p, p2, q, c), tri(q, p2, q2, c)); }
  };
  line([0.5, 14], [5, 14.6]); line([13.5, 15.5], [17.5, 14.4]); line([42, 1], [42.6, -3.8]); line([23.5, 17], [26, 18]);
  // わら束と木箱と樽
  for (const [x, z] of [[3, 7.8], [3.5, 7.3], [17.4, 8], [24.6, 6.9], [34, 8.5], [37, 1.5], [11.8, 6.8], [-3, 14]]) list.push(bx(0.75, 0.42, 0.5, x, G0 + 0.21, z, '#e0bc58', [0, x * 2, 0]), bx(0.06, 0.45, 0.53, x, G0 + 0.21, z, '#8a5a34', [0, x * 2, 0]), cy(0.26, 0.26, 0.55, x + 0.8, G0 + 0.27, z + 0.3, COLS[Math.abs(Math.round(x)) % 6], 10));
  for (let i = 0; i < 650; i++) {
    const near = i % 2, x = near ? -4 + r() * 38 : 33 + r() * 8, z = near ? 6 + r() * 6 : -24 + r() * 30, a = r() * TAU, l = 0.25 + r() * 0.2;
    list.push(tri([x, G0 + 0.03, z], [x + Math.cos(a) * l, G0 + 0.09, z + Math.sin(a) * l], [x + 0.045, G0 + 0.03, z + 0.045], ['#f0d478', '#d8b458', '#ecc868'][i % 3]));
  }
  g.add(joined(list, vmat2()));
  anim.push(() => { g.visible = state.p < 2.55 || state.p > 3.45; });
}

// 体の形が分かる大きさのぶらんこ乗り。座って手を振るか、膝でさがって手を差し出す
function performer(col, hanging) {
  const skin = '#f0c098', part = [], limb = (a, b, r, c) => part.push(rod(a, b, r, c, 7), ball8(r * 1.05, ...b, c));
  const head = (x, y, z) => part.push(ball8(0.22, x, y, z, skin), ball8(0.23, x, y + 0.05, z - 0.06, '#3c2a20'), ball8(0.1, x, y + 0.27, z - 0.06, '#3c2a20'), ball8(0.03, x - 0.08, y, z + 0.2, DARK), ball8(0.03, x + 0.08, y, z + 0.2, DARK));
  for (const s of [-1, 1]) {
    if (hanging) {
      limb([s * 0.14, -0.42, -0.06], [s * 0.2, 0.08, 0.14], 0.12, col); limb([s * 0.2, 0.08, 0.14], [s * 0.22, -0.34, -0.36], 0.09, col); part.push(ball8(0.11, s * 0.22, -0.38, -0.38, '#f4e6c4'));
      limb([s * 0.24, -1.02, 0.02], [s * 0.42, -1.36, 0.24], 0.09, skin); limb([s * 0.42, -1.36, 0.24], [s * 0.34, -1.82, 0.52], 0.075, skin);
    } else {
      limb([s * 0.13, 0.18, 0], [s * 0.19, 0.18, 0.52], 0.13, col); limb([s * 0.19, 0.18, 0.52], [s * 0.2, -0.45, 0.5], 0.095, col); part.push(ball8(0.11, s * 0.2, -0.5, 0.56, '#f4e6c4', [1, 0.8, 1.6]));
      const elbow = s > 0 ? [0.56, 1.02, 0.04] : [-0.44, 0.62, 0.02], hand = s > 0 ? [0.82, 1.45, 0.08] : [-0.58, 0.9, 0];
      limb([s * 0.24, 0.92, 0], elbow, 0.095, skin); limb(elbow, hand, 0.075, skin);
    }
  }
  if (hanging) { limb([0, -0.42, -0.06], [0, -1.02, 0.02], 0.2, col); part.push(tor(0.2, 0.05, 0, -0.52, -0.05, '#fff0b0', [Math.PI / 2, 0, 0], 5, 16)); head(0, -1.34, 0.04); }
  else { limb([0, 0.22, 0], [0, 0.9, 0], 0.21, col); part.push(tor(0.22, 0.05, 0, 0.38, 0, '#fff0b0', [Math.PI / 2, 0, 0], 5, 16)); head(0, 1.24, 0.02); }
  const m = joined(part); m.rotation.y = Math.PI / 4; m.scale.setScalar(1.3); m.position.y = 0.05; return m;
}

// 夜は天幕の中。内側の面だけを描くので、手前の布は絵をさえぎらない
function bigtop(all, anim, r, hills) {
  const C = [3, -34], APEX = [-10, -12], R = 34, g = new THREE.Group(); all.add(g);
  const prof = [[R, G0], [R * 0.99, 3], [R, 6], [R * 1.02, 10], [R * 0.82, 12.5], [R * 0.6, 17], [R * 0.38, 22], [R * 0.18, 27], [0.3, 31]];
  const lathe = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(...p)), 80).toNonIndexed(), pos = lathe.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) {
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3, stripe = Math.floor((Math.atan2(x, z) + Math.PI) / TAU * 40 + 1e-3) % 2;
    for (let k = 0; k < 3; k++) {
      const y = pos.getY(i + k), lit = 0.2 + 0.7 * S(-1, 14, y) - 0.25 * S(18, 31, y), c = lin(stripe ? '#d8483c' : '#f4dcae');
      col.set([c.r * lit, c.g * lit * 0.95, c.b * lit], (i + k) * 3);
    }
  }
  const lean = (x, y, z) => { const k = S(8, 31, y); return [x + (APEX[0] - C[0]) * k, y, z + (APEX[1] - C[1]) * k]; };
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...lean(pos.getX(i), pos.getY(i), pos.getZ(i)));
  lathe.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tent = new THREE.Mesh(lathe, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })); tent.position.set(C[0], 0, C[1]); g.add(tent);
  const saw = FLOOR.ring().map.clone(); saw.repeat.set(9, 9); saw.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), phys({ map: saw, color: '#a88468', roughness: 0.95 })); floor.position.set(C[0], G0 + 0.02, C[1]); floor.receiveShadow = true; g.add(floor);
  // 客の顔の輪。壁ぎわの段と、大砲の飛ぶ下の円
  const seats = [], steps = [];
  for (let row = 0; row < 3; row++) {
    const rr = 27 + row * 1.6, n = Math.floor(rr * TAU / 1.7);
    for (let i = 0; i < n; i++) {
      const a = (i + row * 0.5) / n * TAU, c = Math.cos(a), s = Math.sin(a), near = c * 0.707 + s * 0.707 > 0.35;
      if (near && !(c < 0.45 && row < 2)) continue;
      const y = G0 + 0.3 + row * 1.25, x = C[0] + c * rr, z = C[1] + s * rr;
      seats.push({ x, y, z, k: r() });
      steps.push(bx(1.75, y - G0, 1.5, x, (y + G0) / 2, z, row % 2 ? '#4a2c48' : '#5c3850', [0, -a + Math.PI / 2, 0]));
    }
  }
  const O = [-14, -24];
  for (let row = 0; row < 2; row++) {
    const rr = 7.5 + row * 1.4, n = Math.floor(rr * TAU / 1.15);
    for (let i = 0; i < n; i++) {
      const a = (i + row * 0.5) / n * TAU, x = O[0] + Math.cos(a) * rr, z = O[1] + Math.sin(a) * rr;
      if (z < -33.5) continue;
      seats.push({ x, y: G0 + row * 0.45, z, k: r() });
    }
  }
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; steps.push(bx(1.02, 0.28, 0.4, O[0] + Math.cos(a) * 6.4, G0 + 0.14, O[1] + Math.sin(a) * 6.4, i % 2 ? '#d0413c' : CREAM, [0, -a + Math.PI / 2, 0])); }
  g.add(joined(steps, vmat2()));
  const n = seats.length, eye = (x, y) => paint(put(new THREE.OctahedronGeometry(0.06, 0), [x, y, 0.3]), '#24140c');
  const faceGeo = mergeGeometries([paint(new THREE.IcosahedronGeometry(0.32, 1), '#ffffff'), eye(-0.11, 0.05), eye(0.11, 0.05), paint(put(new THREE.OctahedronGeometry(0.06, 0), [0, -0.12, 0.29], null, [1.8, 0.8, 0.8]), '#90302c')]);
  const face = new THREE.InstancedMesh(faceGeo, std('face', { vertexColors: true, roughness: 0.8, emissive: '#3a1c10' }), n), body = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 0.8, 7), std('coat', { color: '#ffffff', roughness: 0.8 }), n);
  const o = new THREE.Object3D(), c = new THREE.Color();
  seats.forEach((s, i) => {
    o.position.set(s.x, s.y + 0.4, s.z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); body.setMatrixAt(i, o.matrix);
    body.setColorAt(i, c.set(COLS[Math.floor(s.k * 997) % 6])); face.setColorAt(i, c.set(['#ffd8b0', '#e8b088', '#c08860', '#ffe4c8'][Math.floor(s.k * 7919) % 4]));
  });
  for (const m of [face, body]) { m.frustumCulled = false; g.add(m); }
  // 壁の電球と星
  const lit = [];
  for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; lit.push([C[0] + Math.cos(a) * (R - 0.6), 8.2 - Math.abs(Math.sin(a * 20)) * 1.3, C[1] + Math.sin(a) * (R - 0.6), ['#ffd27a', '#ffe8b0', '#ff9a6a'][i % 3], 0.14]); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; for (let j = 1; j < 6; j++) { const k = j / 6; const at = lean(Math.cos(a) * R * (0.94 - 0.8 * k), 11 + 17 * k, Math.sin(a) * R * (0.94 - 0.8 * k)); lit.push([C[0] + at[0], at[1], C[1] + at[2], '#ffe8b0', 0.09]); } }
  lamps(lit, g);
  // 大砲の先で手を振るぶらんこ乗り
  for (const [x, y, z, col2] of [[-9.6, 10.5, -28, '#2fb0a0'], [-19.4, 11.5, -26, '#f4c43c']]) {
    const sw = new THREE.Group(); sw.position.set(x, y, z);
    sw.add(joined([rod([-0.7, 0, 0.7], [-0.15, 12, 0.15], 0.04, CREAM, 4), rod([0.7, 0, -0.7], [0.15, 12, -0.15], 0.04, CREAM, 4), rod([-0.75, 0, 0.75], [0.75, 0, -0.75], 0.11, '#d0413c', 8)]), performer(col2, false));
    g.add(sw); anim.push((t) => { sw.rotation.z = Math.sin(t * 1.3 + x) * 0.06; });
  }
  // 玉を追う光の筋
  const beamTex = canvasTex(128, (q, s) => { const gr = q.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,.15)'); q.fillStyle = gr; q.fillRect(0, 0, s, s); });
  const down = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3();
  const beams = [[-22, 17, -20], [6, 19, -14], [-24, 16, -46], [12, 17, -46]].map((p, i) => {
    const cg = new THREE.ConeGeometry(1.5, 1, 20, 1, true); cg.translate(0, -0.5, 0);
    const b = fx(new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: beamTex, color: ['#ffd890', '#ffb0b8', '#fff0c8', '#b8d0ff'][i], transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false })));
    b.position.set(...p); g.add(b); return b;
  });
  anim.push((t, w) => {
    const night = state.p > 2.55 && state.p < 3.45 && !w.done_?.cannon, b = w.ball, up = night && (b.x < 18 || w.checkIndex >= 4);
    g.visible = night; hills.visible = !night;
    face.visible = body.visible = up;
    for (const q of beams) { v.set(b.x, b.y - 0.3, b.z).sub(q.position); q.scale.y = v.length(); q.quaternion.setFromUnitVectors(down, v.normalize()); q.visible = up; }
    if (!up) return;
    seats.forEach((s, i) => { o.position.set(s.x, s.y + 1, s.z); o.scale.setScalar(1); o.lookAt(b.x, b.y, b.z); o.updateMatrix(); face.setMatrixAt(i, o.matrix); });
    face.instanceMatrix.needsUpdate = true;
  });
}

// 旅立ち。朝日へ向かって象と馬車と汽車が丘を越え、一座が手を振る
function depart(g, anim, r) {
  const HILL = [-52, -14], top = (x, z) => G0 + 3.2 * Math.sqrt(Math.max(0, 1 - ((x - HILL[0]) / 10) ** 2 - ((z - HILL[1]) / 15) ** 2));
  const land = [paint(put(new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, Math.PI / 2), [HILL[0], G0, HILL[1]], null, [10, 3.2, 15]), '#86a452')];
  for (const [x, z, a, h, b] of [[-68, -46, 12, 4, 14], [-72, 8, 11, 4.5, 16], [-64, 26, 12, 3.5, 12], [-84, -22, 14, 3, 18]]) land.push(paint(put(new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI / 2), [x, G0, z], null, [a, h, b]), '#6c8a62'));
  g.add(joined(land, std('matte', { vertexColors: true, roughness: 1 })));
  // 朝日
  const glow = (size, color, op) => { const s = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false }))); s.position.set(-80, 5.5, -34); s.scale.setScalar(size); g.add(s); };
  glow(44, '#ffb060', 0.75); glow(17, '#ffe0a0', 0.9);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false, toneMapped: false })); sun.position.set(-80, 5.5, -34); g.add(sun);
  const floorAt = (x, z) => x > -19.6 && x < -4.4 && z > -18.6 && z < -7.4 ? 0 : G0;
  // 長い影は、形を地面へ朝日と反対向きにつぶして作る
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#7a8448', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  const cast = (m, x, z) => {
    const geo = m.geometry.clone(), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const h = Math.max(0, p.getY(i)); const sx = p.getX(i) + x + h * 1.9, sz = p.getZ(i) + z + h * 0.6; p.setXYZ(i, sx, floorAt(sx, sz) + 0.025 + (i % 3) * 1e-4, sz); }
    const sh = new THREE.Mesh(geo, shadowMat); g.add(sh); return sh;
  };
  const place = (part, x, z, ang, s = 1) => { const list = []; moved(list, part, 0, 0, 0, ang, s); const m = joined(list, vmat2()); m.position.set(x, floorAt(x, z), z); g.add(m); return m; };
  // 象。耳と鼻と、背にしまの掛け布
  const grey = '#8c8a98', el = [ob(1, 0, 1.75, 0, grey, [1.45, 1.05, 0.95]), ob(0.68, 1.45, 2.3, 0, grey, [0.95, 1.05, 0.9]), rod([-1.35, 2, 0], [-1.65, 0.9, 0], 0.07, grey), ball8(0.13, -1.66, 0.82, 0, DARK)];
  for (const s of [-1, 1]) el.push(ob(0.62, 1.22, 2.35, s * 0.72, '#9c96a6', [0.35, 1.15, 0.85], [0, s * 0.5, 0]), ball8(0.06, 2.02, 2.45, s * 0.34, DARK), rod([0.8, 1.4, s * 0.5], [0.88, 0.05, s * 0.5], 0.27, grey, 9), rod([-0.8, 1.4, s * 0.5], [-0.86, 0.05, s * 0.5], 0.28, grey, 9));
  const trunk = [[1.95, 2.2, 0], [2.3, 1.7, 0], [2.4, 1.1, 0], [2.55, 0.65, 0], [2.85, 0.6, 0]];
  trunk.slice(1).forEach((p, i) => el.push(rod(trunk[i], p, 0.24 - i * 0.045, grey, 8), ball8(0.23 - i * 0.045, ...p, grey)));
  for (let i = 0; i < 5; i++) el.push(paint(put(new THREE.CylinderGeometry(1.01, 1.01, 0.3, 16, 1, true, -1.25, 2.5), [-0.6 + i * 0.3, 1.78, 0], [0, 0, Math.PI / 2], [1.09, 1, 0.99]), i % 2 ? '#ffd23d' : '#d0413c'));
  const elephant = place(el, -19, -17, Math.PI - 0.18, 1.15), elShadow = cast(elephant, -19, -17);
  // 手を振る一座
  const crew = [[-15, -10.8], [-16.8, -12], [-19.5, -12.8], [-22, -14.5], [-23, -20], [-16, -20.5], [-26, -17], [-14.4, -8.4], [-27, -21.5]].map(([x, z], i) => {
    const m = place((() => { const l = []; person(l, 0, 0, 0, i + 1, false, 0, i === 3 ? 0.75 : 1); return l; })(), x, z, 1.3, 1.25);
    cast(m, x, z);
    const arm = joined([rod([0, 0, 0], [0, 0.62, 0], 0.07, COLS[(i + 1) % 6]), ball8(0.1, 0, 0.7, 0, '#f0c8a0')]);
    arm.position.set(x, floorAt(x, z) + 1.15 * (i === 3 ? 0.75 : 1), z); g.add(arm); return { arm, i };
  });
  // 座って見送る犬
  const extra = [];
  extra.push(ob(0.24, -17.8, 0 + 0.42, -9.8, '#c8904c', [1.5, 0.9, 0.8]), ob(0.15, -18.2, 0 + 0.68, -9.8, '#d8a864'), rod([-17.5, 0 + 0.45, -9.8], [-17.25, 0 + 0.8, -9.8], 0.05, '#c8904c'));
  for (const dx of [-0.22, 0.22]) for (const dz of [-0.12, 0.12]) extra.push(rod([-17.8 + dx, 0 + 0.35, -9.8 + dz], [-17.8 + dx, 0, -9.8 + dz], 0.045, '#c8904c'));
  g.add(joined(extra));
  // 馬車の列。道から丘を越えて消える
  const road = [[-2, -23.5], [-24, -23.5], [-38, -21], [-48, -15], [-58, -13], [-70, -14]];
  const len = road.slice(1).reduce((a, p, i) => [...a, a[i] + Math.hypot(p[0] - road[i][0], p[1] - road[i][1])], [0]);
  const where = (d) => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1]), a = road[i - 1], b = road[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(a[1] - b[1], b[0] - a[0])]; };
  const dirt = [];
  for (let d = 0; d < len[len.length - 1]; d += 1.4) { const [x, z, a] = where(d); if (x < -30) dirt.push(bx(1.5, 0.06, 2.4, x, top(x, z) + 0.02, z, '#d8b884', [0, a, 0])); }
  g.add(joined(dirt));
  const carts = [];
  for (let i = 0; i < 7; i++) { const part = []; drawn(part, 0, 0, COLS[(i + 2) % 6], COLS[i % 6], 0, i, 0); const m = joined(part, vmat2()); g.add(m); carts.push({ m, d: 12 + i * 7.2 }); }
  // 汽車
  const Z = -31.5, train = new THREE.Group(), part = [cy(0.62, 0.62, 2.1, -0.3, 1.15, 0, '#2a3450', 16, [0, 0, Math.PI / 2]), cy(0.66, 0.66, 0.12, -1.35, 1.15, 0, '#e8b84c', 16, [0, 0, Math.PI / 2]), cy(0.3, 0.2, 0.8, -0.9, 2.1, 0, '#d0413c', 10), bx(1.1, 1.6, 1.3, 1.2, 1.45, 0, '#d0413c'), bx(1.35, 0.14, 1.5, 1.2, 2.32, 0, '#e8b84c'), bx(3.2, 0.24, 1.2, 0.1, 0.55, 0, DARK), cone(0.55, 0.8, -1.75, 0.55, 0, '#e8b84c', 4, [0, 0, Math.PI / 2])];
  for (let c = 0; c < 6; c++) { const x = 3.6 + c * 3, col = COLS[(c + 1) % 6]; part.push(bx(2.6, 1.15, 1.15, x, 1.2, 0, col), bx(2.75, 0.22, 1.3, x, 1.86, 0, CREAM), bx(0.5, 0.14, 0.2, x - 1.5, 0.6, 0, DARK)); for (let k = 0; k < 4; k++) part.push(bx(0.34, 0.45, 1.18, x - 0.9 + k * 0.6, 1.38, 0, '#ffe8a8')); }
  for (const x of [-0.9, 0.2, 1.3, 2.8, 4.4, 5.8, 7.4, 8.8, 10.4, 11.8, 13.4, 14.8, 16.4, 17.8, 19.4]) for (const z of [-0.6, 0.6]) part.push(cy(0.34, 0.34, 0.12, x, 0.34, z, '#3c2a20', 12, [Math.PI / 2, 0, 0]), cy(0.1, 0.1, 0.14, x, 0.34, z, '#e8b84c', 6, [Math.PI / 2, 0, 0]));
  train.add(joined(part, vmat2())); g.add(train);
  const rail = [];
  for (const z of [-0.55, 0.55]) rail.push(bx(80, 0.07, 0.09, -40, G0 + 0.06, Z + z, '#6a5a50'));
  for (let x = -78; x < 0; x += 1.2) rail.push(bx(0.3, 0.05, 1.7, x, G0 + 0.03, Z, WOOD));
  g.add(joined(rail));
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std('steam', { color: '#fff4ec', roughness: 1, emissive: '#806860' }), 14), o = new THREE.Object3D(); smoke.frustumCulled = false; g.add(smoke);
  let since = -1;
  anim.push((t, w) => {
    if (!w.done_?.cannon) since = -1; else if (since < 0) since = w.t;
    const k = since < 0 ? 0 : w.t - since;
    carts.forEach((q, i) => { const [x, z, a] = where(q.d + k * 0.45); q.m.position.set(x, top(x, z) + Math.abs(Math.sin(t * 5 + i)) * 0.04, z); q.m.rotation.y = a; });
    train.position.set(-32 - k * 0.6, G0, Z);
    for (let i = 0; i < 14; i++) { const a = (t * 0.5 + i / 14) % 1; o.position.set(train.position.x - 0.9 + a * 11, G0 + 2.7 + a * 2.2 + Math.sin(i * 3) * a * 0.5, Z + Math.sin(i * 1.7) * a); o.scale.setScalar(0.25 + a * 0.75 - a * a * a * 0.6); o.updateMatrix(); smoke.setMatrixAt(i, o.matrix); }
    smoke.instanceMatrix.needsUpdate = true;
    for (const q of crew) q.arm.rotation.set(Math.sin(t * 6 + q.i * 1.7) * 0.15, 1.3, -0.45 + Math.sin(t * 7 + q.i * 2) * 0.4, 'YXZ');
    const step = Math.abs(Math.sin(t * 2.4)) * 0.05, ex = -19 - k * 0.3; elephant.position.set(ex, G0 + step, -17); elShadow.position.x = ex + 19;
  });
}

// ── 見せ場のカメラ。座標はコースのものを使い、傾きや回転ごと画面の座標へ直す ──
const V = () => new THREE.Vector3();
const cam = { pos: V(), look: V(), p: V(), l: V(), dir: V(), last: V(), d: 25 };
function direct(w, { camera, ball, dt = 0.016 }) {
  const b = w.ball, ride = w.ride, id = ride?.q.id, prog = ride ? ride.d / ride.q.tr.total : 0, reset = w.t < 0.5;
  const ease = (key, want, rate) => (state[key] = reset ? 0 : (state[key] || 0) + (want - (state[key] || 0)) * (1 - Math.exp(-rate * dt)));
  const R = ease('camRide', id === 'cannon' ? (ride.fired ? 1 : 0.35) : id === 'trapeze' ? S(0.05, 0.25, prog) * (1 - S(0.85, 1, prog)) : 0, 4);
  const N = ease('camNear', !ride && b.y > 7 && b.x < -3 ? 1 : 0, 2);
  const E = ease('camEnd', w.done ? 1 : w.done_?.cannon ? 0.9 * S(4, 1.2, Math.hypot(b.x + 7.5, b.z + 10.5)) : 0, w.done ? 4 : 2.5);
  if (R + N + E < 0.003 || !ball.parent) {
    if (state.moved) { camera.position.set(1, 0.98, 1).setLength(cam.d); camera.lookAt(0, 0, 0); camera.fov = 30; camera.updateProjectionMatrix(); state.moved = false; }
    return;
  }
  // 引きが変わると本体がカメラを置き直すので、そのたびに距離を取り直す
  if (!state.moved || !camera.position.equals(cam.last)) cam.d = camera.position.length();
  state.moved = true;
  const dev = ball.parent, P = ball.position;
  dev.worldToLocal(cam.pos.set(1, 0.98, 1).setLength(cam.d)); dev.worldToLocal(cam.look.set(0, 0, 0));
  cam.pos.lerp(cam.p.set(1, 0.75, 1).setLength(cam.d * 0.56).add(P), N); cam.look.lerp(cam.l.copy(P), N);
  const shot = id === 'cannon' || b.z > -30;
  cam.dir.set(...(shot ? [0.07, 0, 1] : [-1, 0, -0.15])).normalize();
  cam.pos.lerp(cam.p.copy(P).addScaledVector(cam.dir, -4.8).setY(P.y + 1), R);
  cam.look.lerp(cam.l.copy(P).addScaledVector(cam.dir, 4).setY(P.y + (shot ? 1.8 - 3.2 * S(0.2, 0.5, prog) : -0.8)), R);
  cam.pos.lerp(cam.p.set(5, 5.4, -6.5), E); cam.look.lerp(cam.l.set(-20, 1.4, -16), E);
  dev.localToWorld(cam.pos); dev.localToWorld(cam.look);
  camera.position.copy(cam.pos); cam.last.copy(cam.pos); camera.lookAt(cam.look);
  camera.fov = 30 + 10 * R; camera.updateProjectionMatrix();
}

// 手すりは場所で変える。朝の野原は杭と細い綱だけにして、四角い枠に見せない
function rails(list) {
  const out = [], v = new THREE.Vector3(), u = new THREE.Vector3();
  list.forEach((q, i) => {
    const c = q.c, len = q.e[0];
    u.set(...q.u).multiplyScalar(len);
    const a = [c[0] - u.x, c[1] - u.y, c[2] - u.z], b = [c[0] + u.x, c[1] + u.y, c[2] + u.z], hh = q.e[1];
    const up = (p, d) => [p[0] + q.v[0] * d, p[1] + q.v[1] * d, p[2] + q.v[2] * d];
    if (c[0] < -4 && c[2] > -19 && c[2] < -7) {
      out.push(rod(up(a, hh), up(b, hh), 0.016, '#c8c898', 4));
      const n = Math.max(1, Math.round(len * 2 / 1.5));
      for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[2] + (b[2] - a[2]) * k / n; out.push(cy(0.045, 0.06, hh * 2 + 0.06, x, c[1] + 0.02, z, '#8a5a34', 6)); }
      return;
    }
    if (c[1] > 4) {
      const g = new THREE.BoxGeometry(len * 2, hh * 2, q.e[2] * 2), M = new THREE.Matrix4().makeBasis(v.set(...q.u).clone(), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(c[0], c[1], c[2]);
      out.push(paint(g.applyMatrix4(M), i % 2 ? '#d0413c' : '#e8b84c'), rod(up(a, hh), up(b, hh), 0.085, '#f4e6c4', 8));
      return;
    }
    const along = (k, y, d = 0) => [a[0] + (b[0] - a[0]) * k + q.v[0] * y + q.w[0] * d, a[1] + (b[1] - a[1]) * k + q.v[1] * y + q.w[1] * d, a[2] + (b[2] - a[2]) * k + q.v[2] * y + q.w[2] * d];
    const quad = (p0, p1, p2, p3, col) => out.push(tri(p0, p1, p2, col), tri(p0, p2, p3, col));
    if (c[2] > -1 && c[2] < 5 && (c[0] < 9.1 || c[0] > 17.9)) { // 露の野原はロープと杭
      const n = Math.max(1, Math.round(len * 2 / 1.3));
      for (let k = 0; k <= n; k++) { const at = along(k / n, 0); out.push(cy(0.055, 0.075, hh * 2 + 0.16, at[0], at[1] + 0.07, at[2], WOOD, 6), gem(0.1, at[0], at[1] + hh + 0.19, at[2], k % 2 ? '#d0413c' : '#ffd23d')); }
      for (let k = 0; k < n; k++) {
        const m = along((k + 0.5) / n, hh - 0.09);
        out.push(rod(along(k / n, hh + 0.04), m, 0.04, '#f0e0b0'), rod(m, along((k + 1) / n, hh + 0.04), 0.04, '#f0e0b0'), tri(along((k + 0.3) / n, hh - 0.04), along((k + 0.7) / n, hh - 0.04), along((k + 0.5) / n, -hh), COLS[(i + k) % 6]));
      }
      return;
    }
    if (c[0] > 27 && c[2] < -0.5 && c[2] > -29) { // 稽古場は星の飾り板
      const n = Math.max(1, Math.round(len * 2 / 0.85));
      for (let k = 0; k < n; k++) {
        const col = ['#3d62b8', '#d0413c', '#2f8c86'][(i + k) % 3], k0 = (k + 0.06) / n, k1 = (k + 0.94) / n, mid = (k + 0.5) / n;
        for (const d of [-0.05, 0.05]) {
          quad(along(k0, -hh, d), along(k1, -hh, d), along(k1, hh - 0.08, d), along(k0, hh - 0.08, d), col);
          out.push(tri(along(k0, hh - 0.08, d), along(k1, hh - 0.08, d), along(mid, hh + 0.14, d), col));
          const o = along(mid, 0, d * 1.3), U = q.u.map((x) => x / Math.hypot(...q.u));
          const st = (t, r) => o.map((x, j) => x + U[j] * Math.sin(t) * r + q.v[j] * Math.cos(t) * r);
          for (let t = 0; t < 5; t++) { const a0 = t / 5 * TAU; out.push(tri(st(a0, 0.24), st(a0 + 0.63, 0.1), st(a0 - 0.63, 0.1), '#ffd23d'), tri(o, st(a0 - 0.63, 0.1), st(a0 + 0.63, 0.1), '#ffd23d')); }
        }
        const top = along(mid, hh + 0.14); out.push(gem(0.07, top[0], top[1], top[2], '#e8b84c'));
      }
      return;
    }
    // ほかは縞の幕
    const n = Math.max(1, Math.round(len * 2 / 0.4));
    for (let k = 0; k < n; k++) {
      const col = k % 2 ? '#f4e6c4' : '#c8383c';
      quad(along(k / n, -hh), along((k + 1) / n, -hh), along((k + 1) / n, hh), along(k / n, hh), col);
      out.push(tri(along(k / n, hh, 0.06), along((k + 0.5) / n, hh - 0.2, 0.06), along((k + 1) / n, hh, 0.06), '#e8b84c'));
    }
    out.push(rod(up(a, hh), up(b, hh), 0.05, '#e8b84c', 6));
    for (const k of [0, 1]) { const at = along(k, hh + 0.06); out.push(gem(0.09, at[0], at[1], at[2], '#e8b84c')); }
  });
  return joined(out, vmat2());
}

// 朝の野原はなだらかな丘の上。縁を丸くして草地へ下る
function knoll(g, r) {
  const t = grassTex(3, '#6f9547', ['#8db455', '#5c8440', '#b7c96c'], true);
  const x0 = -19, x1 = -5, z0 = -18, z1 = -8, pos = [], uv = [], N = 96, ring = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, ca = Math.cos(a), sa = Math.sin(a), k = Math.min(7.02 / Math.abs(ca || 1e-6), 5.02 / Math.abs(sa || 1e-6));
    const ix = -12 + ca * k, iz = -13 + sa * k, w = 2.3 + Math.sin(a * 5) * 0.5 + Math.sin(a * 9 + 1) * 0.3;
    ring.push([[ix, -0.02, iz], [ix + ca * w * 0.45, -0.2, iz + sa * w * 0.45], [ix + ca * w, G0 + 0.005, iz + sa * w]]);
  }
  const push = (p) => { pos.push(...p); uv.push(p[0] / 8, p[2] / 8); };
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = ring[i][j], b = ring[(i + 1) % N][j], c = ring[i][j + 1], d = ring[(i + 1) % N][j + 1]; [a, b, c, b, d, c].forEach(push); }
  const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gm.computeVertexNormals();
  t.repeat.set(2, 2);
  const m = new THREE.Mesh(gm, phys({ map: t, roughness: 0.85, side: THREE.DoubleSide })); m.receiveShadow = true; g.add(m);
  const list = [];
  for (let i = 0; i < 240; i++) {
    const q = ring[Math.floor(r() * N)], k = r(), x = q[0][0] + (q[2][0] - q[0][0]) * (0.1 + k), z = q[0][2] + (q[2][2] - q[0][2]) * (0.1 + k), y = k < 0.5 ? -0.02 - 0.55 * k : G0 + 0.05;
    for (let j = 0; j < 3; j++) list.push(cone(0.035, 0.24, x + (r() - 0.5) * 0.3, y + 0.08, z + (r() - 0.5) * 0.3, ['#7fa64a', '#98bc58', '#5f8a3c'][j], 3, [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5]));
    if (i % 3 === 0) list.push(ob(0.075, x, y + 0.2, z, ['#fff8ec', '#ffd23d', '#f08ab0', '#a8b8ff'][i % 4], [1, 0.6, 1]));
  }
  g.add(joined(list));
}

// ── 仕掛け ──
function mover(m, kit) {
  const o = new THREE.Group();
  if (m.skin === 'barrel') {
    const roll = new THREE.Group(), list = [cy(0.3, 0.3, 0.7, 0, 0, 0, '#a86c38', 16, [0, 0, Math.PI / 2])];
    for (const x of [-0.3, -0.12, 0.12, 0.3]) list.push(tor(Math.abs(x) > 0.2 ? 0.305 : 0.335, 0.028, x, 0, 0, '#3c3438', [0, Math.PI / 2, 0], 4, 20));
    for (let i = 0; i < 4; i++) list.push(bx(0.02, 0.07, 0.42, 0.36, 0, 0, i % 2 ? '#d0413c' : CREAM, [i * Math.PI / 4, 0, 0]));
    roll.add(joined(list)); roll.position.y = 0.3; o.add(roll);
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); roll.rotation.x = m.pz / 0.3; });
  } else if (m.skin === 'globe') {
    const roll = new THREE.Group(), gm = new THREE.SphereGeometry(0.66, 32, 20).toNonIndexed(), p = gm.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) { const a = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2)), y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, c = lin(Math.abs(y) < 0.13 ? '#ffd23d' : Math.floor((a + Math.PI) / TAU * 8) % 2 ? '#d0413c' : '#f4e6c4'); for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3); }
    gm.setAttribute('color', new THREE.BufferAttribute(col, 3)); gm.deleteAttribute('uv');
    const stars = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; stars.push(ob(0.075, Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66, '#3d62b8')); }
    roll.add(shade(new THREE.Mesh(gm, vmat())), joined(stars)); roll.position.y = 0.66; o.add(roll);
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); roll.rotation.z = -m.px / 0.66; });
  } else if (m.skin === 'peg') {
    o.add(joined([cy(0.1, 0.13, 0.55, 0, 0.27, 0, '#a86c38', 10), cy(0.15, 0.15, 0.1, 0, 0.56, 0, '#d0413c', 10), tor(0.17, 0.045, 0, 0.3, 0, '#d8bc80', [Math.PI / 2, 0, 0], 5, 16), tor(0.17, 0.045, 0, 0.21, 0, '#d8bc80', [Math.PI / 2, 0, 0], 5, 16), rod([0, 0.3, 0], [-0.1, 0.02, -0.7], 0.035, '#d8bc80')]));
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
  } else if (m.skin === 'plate') {
    const spin = new THREE.Group(), list = [];
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, q = (t, d, y) => [Math.cos(t) * d, y, -Math.sin(t) * d]; for (const [d0, d1, c] of [[0, 0.9, i % 2 ? '#f4e6c4' : '#3d62b8'], [0.9, 1.9, i % 2 ? '#d0413c' : '#f4e6c4'], [1.9, m.r, i % 2 ? '#ffd23d' : '#2f8c86']]) list.push(tri(q(a, d0, 0), q(a, d1, 0), q(b, d1, 0), c), tri(q(a, d0, 0), q(b, d1, 0), q(b, d0, 0), c)); }
    list.push(cy(m.r, m.r * 0.92, 0.25, 0, -0.13, 0, '#8a5a34', 48, null, true), tor(m.r, 0.05, 0, 0, 0, '#e8b84c', [Math.PI / 2, 0, 0], 5, 64), ob(0.16, 0, 0, 0, '#e8b84c', [1, 0.3, 1]));
    spin.add(joined(list, vmat2())); o.add(spin);
    // まわりで皿を回す竿
    const plates = [], stick = [cy(0.3, 0.4, 0.7, 0, -0.45, 0, '#8a5a34', 16)];
    for (const [a, h] of [[2.6, 2], [3.14, 1.5], [3.7, 2.3], [0.45, 1.1], [-0.4, 1.3]]) {
      const x = Math.cos(a) * (m.r + 0.75), z = Math.sin(a) * (m.r + 0.75);
      stick.push(cy(0.03, 0.04, h - G0, x, (h + G0) / 2, z, '#d8bc80', 6));
      const pl = joined([cy(0.45, 0.2, 0.08, 0, 0, 0, '#fff6e0', 20), tor(0.4, 0.035, 0, 0.04, 0, COLS[plates.length % 6], [Math.PI / 2, 0, 0], 4, 20), ob(0.09, 0.22, 0.05, 0, COLS[plates.length % 6], [1, 0.3, 1])]); pl.position.set(x, h + 0.04, z); o.add(pl); plates.push(pl);
    }
    o.add(joined(stick)); o.position.set(m.x, m.y, m.z);
    kit.anim.push((t) => { spin.rotation.y = m.yaw; plates.forEach((p, i) => { p.rotation.set(Math.sin(t * 2.3 + i) * 0.14, t * 9 + i, Math.cos(t * 2.3 + i) * 0.14, 'XZY'); }); });
  } else return null;
  return o;
}

// 時間帯の色。夜は暗く青く(灯と玉の明るい所は残す)、朝は色がうすく靄がかかる
const POST = {
  uniforms: { night: { value: 0 }, dawn: { value: 0 }, morn: { value: 0 } },
  fragmentShader: `uniform sampler2D tDiffuse; uniform float night, dawn, morn; varying vec2 v;
void main(){
  vec3 c = texture2D(tDiffuse, v).rgb;
  float l = dot(c, vec3(.299, .587, .114)), vg = smoothstep(.85, .25, length(v - .5));
  float dim = night * (1. - smoothstep(.62, .95, max(l, c.r * .9)));
  c *= mix(vec3(1.), vec3(.6, .6, .92) * (.7 + .5 * vg), dim);
  c = mix(c, c * vec3(1.02, .93, 1.08) + vec3(.07, .06, .15) * smoothstep(.15, 1., v.y), dawn);
  c = mix(c, vec3(l) * vec3(1.08, 1., .94), .28 * morn);
  c = mix(c, vec3(.95, .84, .8), morn * (.04 + .4 * smoothstep(.55, 1.05, v.y)));
  gl_FragColor = vec4(c, 1.);
}`,
};

export default {
  post: POST,
  ground: G0, dust: [0.08, 0.04, '#fff0c0'],
  floor: Object.fromEntries(['main', 'lawn', 'court', 'straw', 'cloth', 'ring', 'roof', 'rope'].map((k) => [k, ['#ffffff', '#f0ece4']])),
  rails, trim: null, thick: 0.25,
  skirt: 0.75,
  mat(name) { return floorMat(name); },
  side(name) {
    const col = { lawn: ['#2f8c86', '#f1e2bd'], court: ['#d0413c', '#f4e6c4'], straw: ['#c9a24e', '#a8803a'], cloth: ['#c23f3a', '#f1e2bd'], roof: ['#2f8c86', '#f1e2bd'], rope: ['#8a5a34', '#6a4224'], ring: ['#8c2e3a', '#e8b84c'] }[name] || ['#6a4a2c', '#5a3c24'];
    return std('side_' + name, { map: (mats['sidet_' + name] ||= wrap(canvasTex(256, (g, s) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = col[i % 2]; g.fillRect(i * s / 8, 0, s / 8, s); }
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, s * 0.8, s, s * 0.2); g.fillStyle = '#e8b84c'; g.fillRect(0, 0, s, 12);
      for (let i = 0; i < 8; i++) { g.fillStyle = col[0]; g.beginPath(); g.arc((i + 0.5) * s / 8, 12, s / 16, 0, Math.PI); g.fill(); }
    }))), roughness: 0.75, side: THREE.DoubleSide });
  },
  // 屋根はしま、舞台は輪の色
  paint(s, u, v, p) {
    if (s.skin === 'roof') return Math.floor((p[0] + 20) / 1.1) % 2 ? '#c8443e' : '#f4e2bc';
    if (s.skin === 'ring') { const d = Math.hypot(p[0] - 21, p[2] + 31); return d > 4.6 ? '#d8a0a0' : d > 4.2 ? '#fff4d0' : '#ffffff'; }
    return '#ffffff';
  },
  mover,
  goal(G) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, list = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; list.push(cy(0.05, 0.07, 0.4, cx + Math.cos(a) * 1.35, G.h + 0.2, cz + Math.sin(a) * 1.35, '#a86c38'), tri([cx + Math.cos(a) * 1.35, G.h + 0.4, cz + Math.sin(a) * 1.35], [cx + Math.cos(a) * 1.35, G.h + 0.2, cz + Math.sin(a) * 1.35], [cx + Math.cos(a) * 1.35 + 0.34, G.h + 0.3, cz + Math.sin(a) * 1.35 - 0.2], COLS[i % 6])); }
    list.push(cy(0.04, 0.05, 1.8, cx - 1.2, G.h + 0.9, cz - 1.2, WOOD), tri([cx - 1.2, G.h + 1.8, cz - 1.2], [cx - 1.2, G.h + 1.25, cz - 1.2], [cx - 0.4, G.h + 1.5, cz - 1.7], '#d0413c'));
    o.add(joined(list, vmat2()));
    return o;
  },
  check(c, i) {
    // 通ると旗がするりと上がる
    const o = new THREE.Group(), flags = [];
    const corners = [[c.x + 0.08, c.z + 0.08], [c.x + c.w - 0.08, c.z + c.d - 0.08]];
    for (const [x, z] of corners) {
      o.add(joined([cy(0.035, 0.045, 1.1, x, c.h + 0.55, z, WOOD), ob(0.07, x, c.h + 1.12, z, '#e8b84c')]));
      const f = joined([tri([0, 0.16, 0], [0, -0.16, 0], [0.5, 0, -0.3], COLS[i % 6])], vmat2()); f.position.set(x, c.h + 0.3, z); o.add(f); flags.push(f);
    }
    o.userData.flags = flags; o.userData.i = i;
    let y = 0.3;
    o.children[0].onBeforeRender = () => { y += ((state.check >= i ? 0.92 : 0.3) - y) * 0.06; for (const f of flags) f.position.y = c.h + y; };
    return o;
  },
  sky(g) { drawSky(g.canvas, 0); },
  build(kit) {
    const all = new THREE.Group(), show = new THREE.Group(), after = new THREE.Group(), r = rng(2029), anim = kit.anim, stage = kit.world.stage;
    bulbs.length = 0;
    const hills = meadow(all, r);
    daytime(show, anim, r); bigtop(all, anim, r, hills);
    arrival(show, anim); bigTent(show, anim, r); practice(show, anim); arena(show, anim, r); spotlight(show, anim); trapeze(show, anim, stage.fly); highway(show, anim, r); cannon(show, anim, all, stage.shot);
    morning(after, anim, r);
    all.add(show, after); kit.base.add(all);
    anim.push((t, w) => {
      const dt = clamp(t - state.t, 0, 0.1), jumped = Math.abs(w.t - state.wt) > 0.5; state.t = t; state.wt = w.t;
      const b = w.ball, reset = w.t < 0.5;
      // 時間帯は先へ進むだけ
      let want = 0;
      if (b.x > 17 && b.z > -3) want = 0.6;
      if (b.z < -3 && b.x > 27) want = 1;
      if (b.z < -21 && b.x > 27) want = 2;
      if (w.checkIndex >= 4 || (b.x < 26.5 && b.z < -25) || w.ride?.q.id === 'trapeze') want = 3;
      const morningNow = w.done_?.cannon || (w.ride?.q.id === 'cannon' && w.ride.d > w.ride.q.tr.total * 0.55);
      if (morningNow) want = 4;
      state.want = reset ? want : Math.max(state.want || 0, want);
      state.p = reset || jumped ? state.want : state.p + (state.want - state.p) * (1 - Math.exp(-(state.want === 4 ? 4 : 1.3) * dt));
      const tent = w.checkIndex >= 1 || (b.z < -3 && b.x > 27) ? 1 : b.z > -3 ? clamp((b.x - 18.5) / 8.5, 0, 1) : 0;
      const goalTent = reset ? tent : Math.max(state.goalTent || 0, tent); state.goalTent = goalTent;
      state.tent = reset || jumped ? goalTent : state.tent + (goalTent - state.tent) * (1 - Math.exp(-2.5 * dt));
      state.check = w.checkIndex;
      state.fly = w.ride?.q.id === 'trapeze' ? 1 : 0; state.done = w.done_?.trapeze && b.x > 8 ? 1 : 0;
      show.visible = !morningNow;
      const glow = state.p < 3.5 ? S(1.3, 2.6, state.p) : 0;
      for (const q of bulbs) { q.mat.color.setScalar(0.25 + glow * 1.7); q.hm.color.setScalar(glow * 0.45); }
    });
  },
  react(e, api) {
    if (e.type === 'ding') api.sound?.voice?.('glock', 1320, 0, 0.8, 0.5);
    return false;
  },
  mood(t, w, env) {
    const p = state.p, { sun, fill, rim, haze, bloom, dust, scene, camera } = env;
    sun.color.copy(mix(['#ffc8a8', '#fff0d0', '#ffc88a', '#b8c4ff', '#ffdcb0'], p)); sun.intensity = [1.5, 2.3, 1.5, 1.1, 1.7][Math.round(p)];
    fill.color.copy(mix(['#b0b8ff', '#d8ecff', '#d888a8', '#8a80e0', '#dcecff'], p)); fill.groundColor.copy(mix(['#b08868', '#a8b080', '#9a5a50', '#7a5a70', '#b8b090'], p)); fill.intensity = p > 2.4 && p < 3.6 ? 1.15 : 1.5;
    rim.color.copy(mix(['#ff9a8a', '#ffe8c0', '#d87ac0', '#ffb060', '#ffc8a0'], p));
    haze.color.copy(mix(['#d8a8b0', '#c8e4ec', '#a05a78', '#1c2050', '#dce0da'], p));
    const mist = Math.max(1 - S(0, 0.8, p), S(3.2, 4, p));
    const open = state.camEnd || 0;
    haze.near = 24 - 6 * mist + 12 * open; haze.far = 80 - 20 * mist + 70 * open;
    POST.uniforms.dawn.value = 1 - S(0, 0.9, p); POST.uniforms.night.value = S(1.8, 3, p) * (1 - S(3.1, 3.7, p)); POST.uniforms.morn.value = S(3.3, 4, p);
    if (bloom) bloom.strength = 0.22 + 0.42 * S(1.4, 3, p) * (p < 3.5 ? 1 : 0);
    dust.material.opacity = 0.6;
    const sky = scene.background?.image;
    if (sky?.getContext) { const q = Math.round(p * 25); if (sky.hour !== q) { sky.hour = q; drawSky(sky, q / 25); scene.background.needsUpdate = true; } }
    direct(w, env);
  },
};
