// 海辺のホテルの見た目。朝の大広間、地下の洗濯場、大階段の吹き抜け、客室の廊下、夕立の日よけ、夜の屋上。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { kiji } from 'tilkoro/kiji.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const LOW = -4, HALL = 14, BALC = 17.5, AWN = 13, ROOF = 22, SEA = -16;
const TEAL = '#2f7f86', CREAM = '#f4ecda', GOLD = '#d8a848', NAVY = '#24486a', CORAL = '#e8704a', WHITE = '#fbf8f0', WOOD = '#9a6236', SKIN = ['#f2c8a0', '#d99a70', '#a86c48', '#f6d4b4'];

// ---- 絵(模様) ----
const texes = {};
const T = (name, draw, size = 512) => (texes[name] ||= canvasTex(size, draw));
// 石の脈。細い折れ線を少しずつ向きを変えて引く
function veins(g, s, n, color, seed, w = 2) {
  const r = rng(seed);
  g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let x = r() * s, y = r() * s, a = r() * TAU;
    for (let k = 0; k < 14; k++) { g.lineWidth = w * (1 - k / 15) * (0.4 + r()); g.beginPath(); g.moveTo(x, y); a += (r() - 0.5) * 1.1; x += Math.cos(a) * s / 46; y += Math.sin(a) * s / 46; g.lineTo(x, y); g.stroke(); }
  }
}
// 帳場の床。大理石の目地に、波の象嵌を真ちゅうの細い線で縁どる
const parquet = () => T('parquet', (g, s) => {
  const u = s / 4, r = rng(12);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#efe6d0', '#e6dac0', '#f4ecda', '#e9dfc8'][r() * 4 | 0]; g.fillRect(i * u, j * u, u, u); }
  veins(g, s, 90, 'rgba(150,120,90,.3)', 13, 4); veins(g, s, 50, 'rgba(255,255,255,.7)', 14, 5);
  const wave = (y, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let x = -8; x <= s + 8; x += 8) g.lineTo(x, y + Math.sin(x / s * TAU * 2) * s * 0.047); g.stroke(); };
  for (let j = -1; j < 5; j++) { const y = j * u + u / 2; wave(y, '#8a6420', 62); wave(y, '#e8c468', 52); wave(y, j % 2 ? '#a85c34' : '#24707a', 36); wave(y - 9, 'rgba(255,255,255,.22)', 5); }
  g.strokeStyle = 'rgba(90,60,30,.55)'; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * u, 0); g.lineTo(i * u, s); g.stroke(); }
}, 1024);
const tiles = () => T('tiles', (g, s) => {
  g.fillStyle = '#dfe9ea'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#f8fbfa' : '#5f93b8'; g.beginPath(); g.roundRect(i * 64 + 3, j * 64 + 3, 58, 58, 8); g.fill(); }
});
// 毛足の粒。明暗の短い毛を散らし、じゅうたんの絵と凹凸に使う
function fibers(g, s, n, len, dark, light, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, a = r() * TAU; g.strokeStyle = r() < 0.5 ? dark : light; g.lineWidth = 1.6 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); }
}
const carpet = () => T('carpet', (g, s) => {
  g.fillStyle = '#9c2030'; g.fillRect(0, 0, s, s);
  const h = s / 4, leaf = (x, y, a, L, w, color) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = color; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -w, L, 0); g.quadraticCurveTo(L * 0.5, w, 0, 0); g.fill(); g.restore(); };
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const x = i * h, y = j * h;
    // 斜めの格子と、交点の小花
    g.strokeStyle = '#c4763c'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + h * 0.62, y + h * 0.38, x + h, y + h); g.moveTo(x + h, y); g.quadraticCurveTo(x + h * 0.38, y + h * 0.38, x, y + h); g.stroke();
    for (let k = 0; k < 6; k++) leaf(x, y, k / 6 * TAU, 25, 10, '#e2ae54');
    g.fillStyle = '#1f3a58'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
    // ます目の中の花飾り
    const cx = x + h / 2, cy = y + h / 2;
    for (let k = 0; k < 8; k++) leaf(cx, cy, k / 8 * TAU, k % 2 ? 30 : 47, k % 2 ? 11 : 14, k % 2 ? '#1f3a58' : '#d89a48');
    for (let k = 0; k < 8; k++) leaf(cx, cy, k / 8 * TAU + TAU / 16, 24, 8, '#f0d494');
    g.fillStyle = '#7a1424'; g.beginPath(); g.arc(cx, cy, 10, 0, TAU); g.fill(); g.fillStyle = '#f0d494'; g.beginPath(); g.arc(cx, cy, 4, 0, TAU); g.fill();
  }
  fibers(g, s, 17000, 5, 'rgba(40,0,8,.34)', 'rgba(255,190,150,.2)', 31);
}, 1024);
const pile = () => T('pile', (g, s) => { g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); fibers(g, s, 9000, 5, 'rgba(0,0,0,.55)', 'rgba(255,255,255,.55)', 32); });
const planks = () => T('planks', (g, s) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = ['#c08a52', '#b47c48', '#c89460', '#a87040'][i % 4]; g.fillRect(i * 64, 0, 64, s); g.fillStyle = '#5a3a20'; g.fillRect(i * 64, 0, 3, s); g.fillRect(i * 64, (i * 190) % s, 64, 3); }
});
const grass = () => T('grass', (g, s) => {
  const r = rng(9); g.fillStyle = '#4f8a54'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) { g.fillStyle = ['#5f9c5a', '#3f7848', '#74ac62'][i % 3]; g.fillRect(r() * s, r() * s, 3, 9); }
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#fff4d0' : '#f0d060'; g.beginPath(); g.arc(r() * s, r() * s, 4, 0, TAU); g.fill(); }
});
const linen = () => T('linen', (g, s) => {
  g.fillStyle = '#f6f8f8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) { g.fillStyle = '#6a9ec4'; g.fillRect(i * 128 + 20, 0, 14, s); g.fillRect(i * 128 + 44, 0, 5, s); }
});
const cloth = () => T('cloth', (g, s) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(80,100,120,.14)'; g.lineWidth = 2; for (let i = 0; i < s; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
});

const mats = {};
const M = (key, o) => (mats[key] ||= phys(o));
const glowM = () => (mats.glow ||= new THREE.MeshBasicMaterial({ vertexColors: true }));

// ---- 材質。色は頂点に持たせ、手ざわりごとに材質を分ける ----
const K = (key, make) => (mats[key] ||= make());
const VC = { vertexColors: true };
const MAT = {
  wood: () => K('wood', () => kiji.wood('#ffffff', { ...VC, scale: 0.6, tone: 0.42, bump: 0.55, wear: 0.8, dirt: '#2a1206' })),
  lacquer: () => K('lacquer', () => kiji.wood('#ffffff', { ...VC, scale: 0.5, tone: 0.16, bump: 0.3, roughness: 0.34, wear: 0.7, dirt: '#102428', up: true })),
  brass: () => K('brass', () => kiji.brass('#ffffff', { ...VC, scale: 0.7, tone: 0.24, rough: 0.6, bump: 0.45, roughness: 0.24, metalness: 1, dirt: '#5a3c14', envMapIntensity: 1.25 })),
  plaster: () => K('plaster', () => kiji.plaster('#ffffff', { ...VC, scale: 0.45, tone: 0.26, bump: 0.55 })),
  marble: () => K('marble', () => kiji.marble('#ffffff', { ...VC, scale: 0.32, tone: 0.34, roughness: 0.2 })),
  velvet: () => K('velvet', () => kiji.velvet('#ffffff', { ...VC, scale: 0.8, tone: 0.3, bump: 0.55, roughness: 0.93, sheen: 0.55, sheenColor: new THREE.Color('#ffd8c0'), sheenRoughness: 0.45, dirt: '#1c0808', side: THREE.DoubleSide })),
  cloth: () => K('cloth', () => kiji.cloth('#ffffff', { ...VC, scale: 0.9, tone: 0.3, bump: 0.45, sheen: 0.25, dirt: '#3a3028', side: THREE.DoubleSide })),
  skin: () => K('skin', () => kiji.glaze('#ffffff', { ...VC, scale: 0.28, tone: 0.07, rough: 0.25, bump: 0.2, roughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.35, dirt: '#b86850' })),
  gloss: () => K('gloss', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04 })),
};
const paintM = () => MAT.lacquer();
const goldM = () => MAT.brass();

// ---- まとめて 1 枚にする道具。動かない物は色ごと頂点に持たせて描く回数を減らす ----
const unit = {};
const geo = (key, make) => (unit[key] ||= make());
class Bake {
  constructor() { this.list = []; }
  add(g, color, p = [0, 0, 0], rot = [0, 0, 0], s = [1, 1, 1]) {
    const q = g.index ? g.toNonIndexed() : g.clone();
    q.applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), V3(...s)));
    const n = q.attributes.position.count;
    if (color !== null) {
      const c = lin(color), a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      q.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!q.attributes.kEdge) q.setAttribute('kEdge', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    this.list.push(q); return this;
  }
  box(w, h, d, color, p, rot) { return this.add(kiji.edge(new THREE.BoxGeometry(w, h, d)), color, p, rot); }
  // 角の丸い箱。近くに映る家具と扉だけに使う
  rbox(w, h, d, color, p, rot, r = 0.06) { return this.add(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, Math.min(w, h, d) * 0.45)), color, p, rot); }
  cyl(r, h, color, p, rot, top = 1, seg = 8) { return this.add(geo(`c${top}_${seg}`, () => new THREE.CylinderGeometry(top, 1, 1, seg)), color, p, rot, [r, h, r]); }
  ball(r, color, p, s = [1, 1, 1], rot, seg = 10) { return this.add(geo(`s${seg}`, () => new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.7))), color, p, rot, [r * s[0], r * s[1], r * s[2]]); }
  dome(r, color, p, s = [1, 1, 1], rot, seg = 16) { return this.add(geo(`h${seg}`, () => new THREE.SphereGeometry(1, seg, Math.ceil(seg / 3), 0, TAU, 0, Math.PI / 2)), color, p, rot, [r * s[0], r * s[1], r * s[2]]); }
  torus(r, t, color, p, rot, arc = TAU, seg = 20, rad = 5) { return this.add(new THREE.TorusGeometry(r, t, rad, seg, arc), color, p, rot); }
  lathe(profile, color, p, rot, seg = 18, s) { return this.add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg), color, p, rot, s); }
  tube(pts, rad, color, n = 9, m = 5) { return this.add(tubeGeo(pts, rad, n, m), color); }
  mesh(m = paintM(), cast = true) { const o = new THREE.Mesh(mergeGeometries(this.list), m); o.castShadow = cast; o.receiveShadow = true; return o; }
  into(g, m, cast) { if (this.list.length) g.add(this.mesh(m, cast)); }
}
// 材質ごとの束。S.wood.box(…) のように足して、最後に S.into(group)
function sets() {
  const all = {};
  const into = (g, cast = true) => {
    const out = {};
    for (const n in all) { if (!all[n].list.length) continue; out[n] = all[n].mesh(n === 'lit' ? glowM() : MAT[n === 'leaf' ? 'cloth' : n](), cast && n !== 'lit' && n !== 'gloss' && n !== 'leaf'); if (n === 'lit' || n === 'gloss' || n === 'leaf') out[n].userData.fx = true; g.add(out[n]); }
    return out;
  };
  return new Proxy(all, { get: (o, k) => (k === 'into' ? into : (o[k] ||= new Bake())) });
}
// 太さの変わる管。両端は丸く閉じる。指・髪・腕・ひも
function tubeGeo(pts, rad, n = 12, m = 8) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => (q.isVector3 ? q : V3(...q))), false, 'centripetal');
  const F = curve.computeFrenetFrames(n, false), R = typeof rad === 'function' ? rad : () => rad, rings = [];
  const ring = (c, r, i) => { const a = []; for (let j = 0; j < m; j++) { const t = j / m * TAU; a.push(c.clone().addScaledVector(F.normals[i], Math.cos(t) * r).addScaledVector(F.binormals[i], Math.sin(t) * r)); } rings.push(a); };
  const cap = (i, t, sign) => {
    const c = curve.getPointAt(t), r = R(t), list = [0.5, 1.05, 1.45].map((a) => [c.clone().addScaledVector(F.tangents[i], sign * Math.sin(a) * r), Math.cos(a) * r]);
    for (const [p, q] of sign < 0 ? list.reverse() : list) ring(p, q, i);
  };
  cap(0, 0, -1);
  for (let i = 0; i <= n; i++) ring(curve.getPointAt(i / n), R(i / n), i);
  cap(n, 1, 1);
  const pos = [], idx = [];
  for (const a of rings) for (const v of a) pos.push(v.x, v.y, v.z);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// 頂点ごとに色を塗る。f(x, y, z) → THREE.Color
function tint(g, f) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = f(p.getX(i), p.getY(i), p.getZ(i)); a.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

// ---- 灯りの溜まりと、足もとの影 ----
const radial = (name, stops) => T(name, (g, s) => { g.clearRect(0, 0, s, s); const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (const [k, c] of stops) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, s, s); }, 128);
const poolM = () => K('pool', () => new THREE.MeshBasicMaterial({ map: radial('pool', [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
const blobM = () => K('blob', () => new THREE.MeshBasicMaterial({ map: radial('blob', [[0, 'rgba(20,6,4,.62)'], [0.55, 'rgba(20,6,4,.34)'], [1, 'rgba(20,6,4,0)']]), transparent: true, depthWrite: false }));
// ---- 動く光。太陽や影には触れず、足し算の板だけでゆっくり揺らす ----
const GLOW = [];
// 水の照り返しの網目。つなぎ目なしで繰り返せる
const causticTex = () => T('caustic', (c, s) => {
  const n = 5, q = rng(21), pts = [], img = c.createImageData(s, s), cell = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + q()) * cell, (j + q()) * cell]);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    let a = 1e9, b = 1e9;
    for (const [px, py] of pts) { const dx = Math.min(Math.abs(x - px), s - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), s - Math.abs(y - py)), d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const v = 255 * Math.pow(Math.max(0, 1 - (b - a) / (cell * 0.34)), 1.8), k = (y * s + x) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}, 256);
// アーチ窓の形の光
const archMask = () => T('march', (c, s) => {
  c.fillStyle = '#000'; c.fillRect(0, 0, s, s); c.filter = `blur(${s / 100}px)`;
  const sun = c.createLinearGradient(0, s, 0, 0); sun.addColorStop(0, '#fff'); sun.addColorStop(1, '#999'); c.fillStyle = sun; c.beginPath(); c.moveTo(s * 0.14, s * 0.95); c.lineTo(s * 0.14, s * 0.36); c.arc(s * 0.5, s * 0.36, s * 0.36, Math.PI, 0); c.lineTo(s * 0.86, s * 0.95); c.fill();
  c.fillStyle = '#000'; c.fillRect(s * 0.475, 0, s * 0.05, s); c.fillRect(0, s * 0.36, s, s * 0.04);
  c.filter = 'none';
}, 256);
const lightM = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, ...o });
const lightMesh = (g, geo, m) => { const o = new THREE.Mesh(geo, m); o.userData.fx = true; o.renderOrder = 2; g.add(o); return o; };
// fade(v) は下 0 から上 1 までの濃さ。白い面にも出るよう、足し算ではなく色を重ねる
function ripple(g, w, h, p, rot, color, opacity, fade, unit = 3.2) {
  const map = causticTex().clone(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(w / unit, h / unit); map.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(w, h, 6, 6), P = geo.attributes.position, C = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) C.set([1, 1, 1, fade(P.getX(i) / w * 2, P.getY(i) / h + 0.5)], i * 4);
  geo.setAttribute('color', new THREE.BufferAttribute(C, 4));
  const o = lightMesh(g, geo, lightM({ alphaMap: map, color, opacity, vertexColors: true, blending: THREE.NormalBlending }));
  o.position.set(...p); o.rotation.set(...rot, 'YXZ');
  GLOW.push((t) => map.offset.set(t * 0.018 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.45) * 0.06));
}
// 床に落ちる窓の形。yaw は窓から遠ざかる向き
function windowLight(g, w, len, p, yaw, color, opacity, blending = THREE.AdditiveBlending) {
  const m = lightM({ alphaMap: archMask(), color, opacity, blending }), o = lightMesh(g, new THREE.PlaneGeometry(w, len), m);
  o.position.set(...p); o.rotation.set(-Math.PI / 2, yaw + Math.PI, 0, 'YXZ');
  const at = p[0] + p[2]; GLOW.push((t) => { m.opacity = opacity * (1 + Math.sin(t * 0.9 + at) * 0.08); });
}

// 板をまとめて貼る。pool は床の灯り、wall は縦の面の灯り、blob は足もとの影
function decals() {
  const pools = new Bake(), blobs = new Bake(), plane = () => geo('plane', () => new THREE.PlaneGeometry(1, 1));
  const col = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  return {
    pool(x, y, z, w, d, color = '#ffb860', k = 0.5) { pools.add(plane(), col(color, k), [x, y, z], [-Math.PI / 2, 0, 0], [w, d, 1]); },
    wall(x, y, z, ry, w, h, color = '#ffb860', k = 0.5) { pools.add(plane(), col(color, k), [x, y, z], [0, ry, 0], [w, h, 1]); },
    blob(x, y, z, w, d, ry = 0) { blobs.add(plane(), '#ffffff', [x, y, z], [-Math.PI / 2, ry, 0], [w, d, 1]); },
    into(g) {
      for (const [b, m] of [[pools, poolM()], [blobs, blobM()]]) if (b.list.length) { const o = new THREE.Mesh(mergeGeometries(b.list), m); o.userData.fx = true; o.renderOrder = 1; g.add(o); }
    },
  };
}
// 玉の近くの灯りだけを本物にする。影なしの点光源 4 つを近い順に使い回す
const spots = [], lights = [];
const lamp = (x, y, z, color = '#ffb860', power = 8, dist = 9) => spots.push({ p: V3(x, y, z), color: new THREE.Color(color), power, dist });
function relight(ball) {
  const by = spots.map((s) => [s.p.distanceTo(ball), s]).sort((a, b) => a[0] - b[0]);
  const edge = by[4] ? by[4][0] : 30;
  lights.forEach((l, i) => {
    const q = by[i];
    if (!q) { l.intensity = 0; return; }
    const [d, s] = q; l.position.copy(s.p); l.color.copy(s.color); l.distance = s.dist;
    l.intensity = s.power * clamp((edge - d) / 2.5) * clamp((18 - d) / 4);
  });
}

const G = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.CylinderGeometry(0.55, 1, 1, 8),
  ball: new THREE.SphereGeometry(1, 10, 7), ring: new THREE.TorusGeometry(1, 0.06, 4, 28), thin: new THREE.TorusGeometry(1, 0.14, 3, 9, Math.PI * 1.6),
  smile: new THREE.TorusGeometry(1, 0.16, 3, 10, Math.PI * 0.8), arch: new THREE.TorusGeometry(1, 0.1, 4, 14, Math.PI), half: new THREE.SphereGeometry(1, 12, 5, 0, TAU, 0, Math.PI / 2),
};

// 顔のある人。足元が原点で +z を向く。背は h
function person(o = {}) {
  const { h = 1.7, coat = TEAL, leg = NAVY, skin = SKIN[0], hair = '#4a2c1c', hat, apron, child } = o;
  const b = new Bake(), k = h / 1.7, hr = child ? 0.33 : 0.27;
  for (const s of [-1, 1]) { b.cyl(0.09, 0.55, leg, [s * 0.13, 0.28, 0]); b.ball(0.11, '#2a1c14', [s * 0.13, 0.06, 0.05], [1, 0.6, 1.5]); }
  b.cyl(0.3, 0.62, coat, [0, 0.84, 0], [0, 0, 0], 0.55);
  if (apron) { b.box(0.34, 0.46, 0.05, apron, [0, 0.74, 0.25], [-0.12, 0, 0]); b.box(0.04, 0.3, 0.04, apron, [-0.1, 1.05, 0.2]); b.box(0.04, 0.3, 0.04, apron, [0.1, 1.05, 0.2]); }
  b.ball(hr, skin, [0, 1.4, 0]);
  b.add(G.half, hair, [0, 1.43, -0.025], [-0.35, 0, 0], [hr * 1.08, hr * 1.08, hr * 1.08]);
  for (const s of [-1, 1]) { b.ball(0.035, '#22140c', [s * 0.1, 1.42, hr * 0.94]); b.ball(0.05, '#f08878', [s * 0.17, 1.34, hr * 0.8], [1, 0.7, 0.5]); b.ball(0.06, skin, [s * hr, 1.4, 0]); }
  b.add(G.smile, '#8a3028', [0, 1.35, hr * 0.95], [0, 0, Math.PI * 1.1], [0.08, 0.08, 0.08]);
  if (hat) { b.cyl(hr * 0.86, 0.16, hat, [0, 1.4 + hr * 0.98, 0]); b.ball(0.05, GOLD, [0, 1.5 + hr * 0.98, 0]); }
  const m = b.mesh(MAT.skin(), false); m.scale.setScalar(k);
  for (const s of [-1, 1]) {
    const a = new Bake().cyl(0.07, 0.5, coat, [0, -0.25, 0]).ball(0.085, skin, [0, -0.54, 0]).mesh(MAT.skin(), false);
    a.position.set(s * 0.33, 1.1, 0); a.rotation.z = s * 0.35; m.add(a); m.userData[s < 0 ? 'l' : 'r'] = a;
  }
  return m;
}
// 立たせて、手を振ったり働いたりさせる
function stand(g, anim, p, face, o, act = 'wave') {
  const m = person(o); m.position.set(...p); m.rotation.y = face; g.add(m);
  const ph = p[0] * 1.7 + p[2], { l, r } = m.userData;
  anim.push((t) => {
    const s = Math.sin(t * 5 + ph);
    if (act === 'wave') { r.rotation.z = 2.5 + s * 0.35; l.rotation.z = -0.35; m.position.y = p[1] + Math.abs(Math.sin(t * 2.5 + ph)) * 0.05; }
    else if (act === 'work') { l.rotation.x = r.rotation.x = -1.2 + s * 0.35; m.position.y = p[1] + Math.max(0, s) * 0.06; }
    else if (act === 'hold') { l.rotation.x = r.rotation.x = -1.35 + s * 0.08; }
    else if (act === 'play') { l.rotation.x = -1.5; r.rotation.x = -1.2 + Math.sin(t * 9) * 0.3; m.rotation.z = Math.sin(t * 2.2) * 0.08; }
  });
  return m;
}
// 旅行かばん。革の胴に帯と角の金具
function trunk(S, x, y, z, w, h, d, color, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (a, up, e) => [x + a * c + e * s, y + up, z - a * s + e * c];
  S.wood.rbox(w, h, d, color, at(0, h / 2, 0), [0, ry, 0], 0.08);
  for (const a of [-0.3, 0.3]) S.wood.box(0.08, h + 0.02, d + 0.025, '#4a2814', at(a * w, h / 2, 0), [0, ry, 0]);
  for (const a of [-1, 1]) for (const e of [-1, 1]) S.brass.ball(0.045, '#d8a848', at(a * (w / 2 - 0.035), h - 0.035, e * (d / 2 - 0.035)), [1, 1, 1], undefined, 8);
  S.brass.torus(w * 0.11, 0.025, '#d8a848', at(0, h, 0), [0, ry, 0], Math.PI, 12, 5);
  S.brass.box(0.09, 0.09, 0.03, '#d8a848', at(0, h * 0.66, d / 2 + 0.012), [0, ry, 0]);
}
// 表と裏のある三角の葉
function leaflet(a, b, c) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); g.computeVertexNormals(); return g;
}
// 鉢植えのやし。反った軸に細い小葉を並べる
function palm(b, x, y, z, k, r) {
  b.lathe([[0.001, 0], [0.34, 0], [0.4, 0.08], [0.56, 0.44], [0.6, 0.56], [0.52, 0.6], [0.001, 0.56]].map(([a, h]) => [a * k, h * k]), TEAL, [x, y, z], undefined, 20);
  for (let i = 0; i < 7; i++) b.cyl((0.11 - i * 0.006) * k, 0.2 * k, i % 2 ? '#8a6a40' : '#a07c4c', [x, y + (0.66 + i * 0.18) * k, z], [0, 0, 0], 0.8, 8);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + r() * 0.5, c = Math.cos(a), sn = Math.sin(a), lift = 0.3 + r() * 0.5;
    const at = (t, side = 0) => [x + (c * t * 1.5 - sn * side) * k, y + (1.88 + Math.sin(t * 2.3) * lift - t * t * 0.55) * k, z + (sn * t * 1.5 + c * side) * k];
    b.tube([at(0), at(0.35), at(0.7), at(1)], (t) => 0.035 * k * (1 - t * 0.7), '#5c7c34', 8, 4);
    for (let j = 1; j < 10; j++) for (const d of [-1, 1]) { const t = j / 10; b.add(leaflet(at(t - 0.03), at(t + 0.05), at(t + 0.17, d * 0.36 * (1 - t * 0.5))), i % 2 ? '#3f8a48' : '#5aa452'); }
  }
}

// ---- 手すり ----
function rails(list) {
  const g = new THREE.Group(), iron = new Bake(), top = new Bake();
  for (const q of list) {
    const u = V3(...q.u), L = q.e[0] * 2, H = q.e[1] * 2, mid = V3(...q.c), yaw = Math.atan2(-u.z, u.x);
    if (H > 0.8) continue;
    const at = (k, up) => mid.clone().addScaledVector(u, k).add(V3(0, up, 0)).toArray();
    const y = mid.y, deep = y < -1, roof = y > 21;
    top.add(G.cyl, deep ? '#c0784a' : roof ? WHITE : GOLD, at(0, H / 2), [0, yaw, Math.atan2(u.y, Math.hypot(u.x, u.z)) - Math.PI / 2], [0.055, L, 0.055]);
    for (let k = -L / 2 + 0.25; k < L / 2; k += 0.5) {
      iron.cyl(0.028, H, deep ? '#a86438' : roof ? WHITE : '#2c5c60', at(k, 0));
      if (!deep && !roof) iron.add(G.thin, '#2c5c60', at(k + 0.13 * Math.sign(k || 1), -0.04), [0, yaw, k * 3], [0.12, 0.12, 0.12]);
    }
  }
  top.into(g, M('railtop', { vertexColors: true, metalness: 0.7, roughness: 0.3 }), false); iron.into(g, M('railiron', { vertexColors: true, metalness: 0.4, roughness: 0.45 }), false);
  return g;
}

// ---- 動く物 ----
function mover(m, kit) {
  const o = new THREE.Group(), b = new Bake(), gold = new Bake(), follow = () => o.position.set(m.px, m.py, m.pz);
  const floor = (color) => b.box(m.hw * 2, 0.24, m.hd * 2, color, [0, -0.12, 0]);
  const doors = [];
  const door = (side, color, h) => {
    const d = new Bake(), ew = side === 'e' || side === 'w', s = side === 'e' || side === 's' ? 1 : -1;
    for (let k = -0.8; k <= 0.81; k += 0.4) d.cyl(0.03, h, color, ew ? [s * m.hw, h / 2, k] : [k, h / 2, s * m.hd]);
    d.box(ew ? 0.07 : m.hw * 1.8, 0.07, ew ? m.hd * 1.8 : 0.07, color, ew ? [s * m.hw, h, 0] : [0, h, s * m.hd]);
    const x = d.mesh(goldM(), false); o.add(x); doors.push([side, x]);
  };
  const post = (h, color, r = 0.05) => { for (const x of [-1, 1]) for (const z of [-1, 1]) gold.cyl(r, h, color, [x * m.hw, h / 2, z * m.hd]); };
  if (m.skin === 'cart') {
    floor('#a82c2a'); gold.box(m.hw * 2.1, 0.1, m.hd * 2.1, GOLD, [0, -0.2, 0]);
    for (const x of [-0.7, 0.7]) for (const z of [-1, 1]) b.cyl(0.24, 0.14, '#2a2a30', [x, -0.48, z * 0.85], [Math.PI / 2, 0, 0]);
    for (const z of [-1, 1]) { gold.cyl(0.05, 1.7, GOLD, [-0.95, 0.85, z * 0.95]); gold.cyl(0.05, 1.7, GOLD, [0.95, 0.85, z * 0.95]); }
    gold.add(G.thin, GOLD, [0, 1.6, -0.95], [0, 0, -0.3 * Math.PI], [0.98, 0.7, 0.98]);
    for (const s of ['n', 's']) door(s, GOLD, 0.5);
    door('e', GOLD, 0.5); door('w', GOLD, 0.5);
    const p = stand(o, kit.anim, [-0.3, -0.6, -1.55], 0, { coat: '#c8a050', hat: TEAL, h: 1.9 }, 'hold'); p.userData.keep = true;
  } else if (m.skin === 'birdcage') {
    floor('#7a2430'); for (const r of [1.36, 1.25]) gold.add(G.ring, GOLD, [0, r > 1.3 ? -0.05 : -0.3, 0], [Math.PI / 2, 0, 0], [r, r, r]);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + 0.2, x = Math.cos(a) * 1.34, z = Math.sin(a) * 1.34;
      if (Math.max(x, z) < 0.6) gold.cyl(0.028, 2.3, GOLD, [x, 1.15, z]);
      else gold.cyl(0.028, 0.6, GOLD, [x, 2, z]);
      gold.add(G.thin, GOLD, [x * 0.99, 2.3, z * 0.99], [0, -a + Math.PI / 2, 0], [0.22, 0.22, 0.22]);
    }
    for (const y of [1.75, 2.3]) gold.add(G.ring, GOLD, [0, y, 0], [Math.PI / 2, 0, 0], [1.34, 1.34, 1.34]);
    for (let i = 0; i < 8; i++) gold.add(G.ring, GOLD, [0, 2.3, 0], [0, i / 8 * Math.PI, 0], [1.34, 0.85, 1.34]);
    gold.ball(0.2, GOLD, [0, 3.45, 0]);
    for (const s of ['s', 'w', 'n', 'e']) door(s, GOLD, 0.5);
    b.cyl(0.035, 30, '#e8d8a8', [0, 18.4, 0]);
  } else if (m.skin === 'dumb') {
    floor(WOOD); post(1.6, GOLD); gold.box(2, 0.08, 2, GOLD, [0, 1.6, 0]);
    b.cyl(0.02, 8, '#e8d8a8', [0, 5.6, 0]);
    for (const [x, z] of [[-0.7, -0.75], [0.6, -0.75]]) { b.cyl(0.24, 0.04, WHITE, [x, 0.03, z]); b.add(G.half, '#d8dde2', [x, 0.05, z], [0, 0, 0], [0.2, 0.16, 0.2]); }
    for (const s of ['s', 'w', 'n', 'e']) door(s, GOLD, 0.5);
  } else if (m.skin === 'gondola') {
    floor('#c08a52'); post(0.7, WHITE, 0.06);
    for (const z of [-1, 1]) { b.cyl(0.03, 9, '#d8c8a0', [0, 5.2, z * 0.95]); b.box(2.1, 0.12, 0.12, TEAL, [0, 0.7, z * 0.95]); }
    for (const s of ['e', 'w', 'n', 's']) door(s, WHITE, 0.55);
    b.cyl(0.26, 0.4, '#3a78a8', [0.6, 0.2, -0.65]);
  } else if (m.skin === 'trolley') {
    b.box(0.7, 0.1, 0.7, GOLD, [0, 0.75, 0]); b.box(0.7, 0.08, 0.7, WHITE, [0, 0.35, 0]);
    for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) { b.cyl(0.03, 0.75, GOLD, [x, 0.4, z]); b.ball(0.08, '#222228', [x, 0.08, z]); }
    b.add(G.half, '#d8dde2', [0, 0.8, 0], [0, 0, 0], [0.3, 0.3, 0.3]); b.ball(0.05, GOLD, [0, 1.12, 0]); b.ball(0.13, CORAL, [0.1, 0.5, 0.15]);
    stand(o, kit.anim, [0, 0, -0.75], 0, { coat: WHITE, apron: TEAL, hair: '#1c1410', skin: SKIN[2], h: 1.45 }, 'hold');
  } else if (m.skin === 'trunk') {
    const T3 = sets(); trunk(T3, 0, 0, 0, 0.8, 0.36, 0.6, '#b8743a', 0.3); trunk(T3, 0, 0.36, 0, 0.64, 0.3, 0.5, TEAL, -0.2); trunk(T3, 0, 0.66, 0, 0.45, 0.24, 0.36, '#d8b070', 0.5); T3.into(o);
  } else return null;
  b.into(o); gold.into(o, goldM());
  kit.anim.push(() => {
    follow();
    for (const [side, x] of doors) x.position.y += ((m.open?.includes(side) ? -0.55 : 0) - x.position.y) * 0.2;
  });
  return o;
}

// ---- 町と海と建物 ----
function scenery(g, anim, r) {
  const sea = new Bake();
  const water = T('sea', (c, s) => {
    c.fillStyle = '#2f8aa0'; c.fillRect(0, 0, s, s); const q = rng(4);
    const soft = (x, y, rx, ry, rgb, a) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { if (x + ox + rx < 0 || x + ox - rx > s || y + oy + ry < 0 || y + oy - ry > s) continue; c.save(); c.translate(x + ox, y + oy); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } };
    for (let i = 0; i < 160; i++) soft(q() * s, q() * s, 30 + q() * 90, 8 + q() * 18, i % 2 ? '110,200,200' : '8,60,100', 0.45);
    c.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const x = q() * (s - 40) + 20, y = q() * (s - 20) + 10, w = 6 + q() * 14; c.strokeStyle = `rgba(230,250,245,${0.2 + q() * 0.45})`; c.lineWidth = 1 + q() * 2; c.beginPath(); c.moveTo(x - w, y + 3); c.quadraticCurveTo(x, y - 3, x + w, y + 3); c.stroke(); }
  });
  const seaM = new THREE.MeshStandardMaterial({ map: water, bumpMap: water, bumpScale: 1.2, roughness: 0.18, metalness: 0.15 }); water.repeat.set(14, 14);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), seaM); plane.rotation.x = -Math.PI / 2; plane.position.y = SEA; g.add(plane);
  anim.push((t) => { water.offset.set(t * 0.004, Math.sin(t * 0.3) * 0.004); });
  // 岬の町と灯台
  for (let i = 0; i < 90; i++) {
    const a = r() * 30 - 15, d = r() * 16, x = -62 - d + a * 1.3, z = 4 - d - a * 1.3, h = 1.5 + r() * 2.4, y = SEA + (d * 0.25), w = 1.6 + r() * 1.4;
    sea.box(w, h, w, [CREAM, WHITE, '#c8e0e0', '#f0dca0'][i % 4], [x, y + h / 2, z], [0, r(), 0]);
    sea.add(geo('farroof', () => new THREE.CylinderGeometry(0.55, 1, 1, 5)), ['#b85c3c', TEAL, '#7a5a4a'][i % 3], [x, y + h + 0.5, z], [0, r(), 0], [w * 0.8, 1, w * 0.8]);
  }
  for (let i = 0; i < 12; i++) sea.ball(7 + r() * 6, i % 2 ? '#5a9468' : '#74a870', [-78 - i * 2 + r() * 12, SEA - 2, 26 - i * 6 + r() * 4], [1.4, 0.5, 1.4], undefined, 8);
  const beam = new THREE.CylinderGeometry(3.6, 0.35, 46, 14, 1, true).translate(0, 23, 0).rotateX(Math.PI / 2);
  tint(beam, (x, y, z) => new THREE.Color('#ffe6a8').multiplyScalar(Math.pow(1 - clamp(z / 46), 1.4)));
  const sweep = new THREE.Group(); sweep.position.set(-30, SEA + 11.6, -68); g.add(sweep);
  for (const a of [0, Math.PI]) lightMesh(sweep, beam, lightM({ vertexColors: true, opacity: 0.34, side: THREE.DoubleSide, fog: false })).rotation.y = a;
  lightMesh(sweep, new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff2c0' }));
  GLOW.push((t) => { sweep.rotation.y = 0.6 + t * TAU / 11; });
  sea.cyl(1.4, 10, WHITE, [-30, SEA + 5, -68], [0, 0, 0], 0.55); sea.cyl(1, 1.4, CORAL, [-30, SEA + 10.6, -68]);
  for (let i = 0; i < 7; i++) { const x = -20 - r() * 45, z = -25 - r() * 40; sea.box(2.6, 0.6, 1, WHITE, [x, SEA + 0.3, z], [0, 0.6, 0]); sea.add(G.cone, i % 2 ? WHITE : CORAL, [x, SEA + 2.4, z], [0, 0.6, 0], [0.9, 3.6, 0.12]); }
  sea.into(g, paintM(), false);
  // かもめ
  const gulls = [];
  for (let i = 0; i < 12; i++) {
    const q = new Bake().ball(0.18, WHITE, [0, 0, 0], [0.8, 0.8, 2]).ball(0.1, WHITE, [0, 0.1, 0.36]).add(G.cone, '#f0a830', [0, 0.08, 0.5], [Math.PI / 2, 0, 0], [0.04, 0.14, 0.04]).mesh();
    for (const s of [-1, 1]) { const w = new Bake().box(0.75, 0.04, 0.26, WHITE, [s * 0.4, 0, 0]).box(0.2, 0.045, 0.27, '#4a5868', [s * 0.82, 0, 0]).mesh(); q.add(w); q.userData[s] = w; }
    g.add(q); gulls.push([q, r() * TAU, 6 + r() * 9, 8 + r() * 20]);
  }
  anim.push((t) => {
    for (const [q, a, R, y] of gulls) { const k = a + t * 0.25; q.position.set(-12 + Math.cos(k) * R, y + Math.sin(t + a) * 0.5, -2 + Math.sin(k) * R); q.rotation.y = -k; const f = Math.sin(t * 7 + a) * 0.45; q.userData[1].rotation.z = f; q.userData[-1].rotation.z = -f; }
  });
}

// 大階段。鳥かごのまわりを 4 回巻いてのぼる。手前半分は大広間と昇降機から見るときだけ出す
function stair(g, anim, lv) {
  const cx = 16, cz = 20, R = 7, N = 220, back = new Bake(), backG = new Bake(), front = new Bake(), frontG = new Bake();
  const covers = (x, y, z) => lv.some(([px, py, pz]) => { const k = (y - py) / 0.98; return k > -0.6 && Math.hypot(x - k - px, z - k - pz) < 1.3; });
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU * 4, y = LOW - 4 + i / N * 40, c = Math.cos(a), s = Math.sin(a), x = cx + c * R, z = cz + s * R;
    if (a % TAU < 0.001) continue;
    const near = c + s > -0.25, b = near ? front : back, m = near ? frontG : backG;
    if (!near && covers(x, y, z)) continue;
    const yaw = -a;
    b.box(3, 0.18, 0.8, CREAM, [x, y, z], [0, yaw, 0]); b.box(1.8, 0.04, 0.82, '#a82c2a', [x, y + 0.1, z], [0, yaw, 0]); b.box(3, 0.2, 0.5, TEAL, [cx + c * (R + 0.02), y - 0.16, cz + s * (R + 0.02)], [0, yaw, 0]);
    for (const rr of [R - 1.45, R + 1.45]) {
      const px = cx + c * rr, pz = cz + s * rr;
      m.cyl(0.035, 1, GOLD, [px, y + 0.55, pz], [0, 0, 0], 1, 6);
      m.box(0.09, 0.09, rr * TAU * 4 / N * 1.1, GOLD, [px, y + 1.08, pz], [-Math.atan(40 / N / (rr * TAU * 4 / N)), yaw, 0]);
      // 貝がらと海草の鉄細工
      if (i % 3 === 0) for (let k = 0; k < 5; k++) m.cyl(0.025, 0.5, '#e8c060', [px, y + 0.45, pz], [0, yaw, -1 + k * 0.5], 1, 4);
      else m.add(G.thin, GOLD, [px, y + 0.5 + (i % 3) * 0.12, pz], [0, yaw + Math.PI / 2, i * 1.9], [0.24, 0.24, 0.24]);
    }
  }
  back.into(g, paintM(), false); backG.into(g, goldM(), false);
  const fg = new THREE.Group(); front.into(fg, paintM(), false); frontG.into(fg, goldM(), false); g.add(fg);
  return fg;
}

// ---- 建物の中 ----
// 海の見えるアーチ窓。縦長の板に貼ると上が丸くなる
const WIN_AR = 2.8;
const windowTex = () => T('window', (g, s) => {
  const ry = s / 2 / WIN_AR, H = s * 0.62;
  // 縦長に引き伸ばされるので、丸い物は縦を縮めて描く
  const puff = (x, y, rr, rgb, a) => { g.save(); g.translate(x, y); g.scale(1, 1 / WIN_AR); const q = g.createRadialGradient(0, 0, 0, 0, 0, rr); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(-rr, -rr, rr * 2, rr * 2); g.restore(); };
  g.clearRect(0, 0, s, s); g.save(); g.beginPath(); g.moveTo(0, s); g.lineTo(0, ry); g.ellipse(s / 2, ry, s / 2, ry, 0, Math.PI, TAU); g.lineTo(s, s); g.closePath(); g.clip();
  const sky = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#2f7cc0'], [0.45, '#6cb4e4'], [0.8, '#f4d8c0'], [1, '#ffeab0']]) sky.addColorStop(k, c); g.fillStyle = sky; g.fillRect(0, 0, s, s);
  puff(s * 0.72, s * 0.48, 210, '255,236,170', 0.9); puff(s * 0.72, s * 0.48, 46, '255,255,236', 1);
  const r = rng(3);
  for (const [cx, cy, n] of [[0.3, 0.2, 14], [0.74, 0.3, 10], [0.2, 0.42, 9]]) for (let i = 0; i < n; i++) { const dx = (r() - 0.5) * 240; puff(s * cx + dx, s * cy - (120 - Math.abs(dx)) * r() * 0.12 + 8, 40 + r() * 40, '190,170,200', 0.5); puff(s * cx + dx, s * cy - (120 - Math.abs(dx)) * r() * 0.13, 34 + r() * 36, '255,250,238', 0.85); }
  const sea = g.createLinearGradient(0, H, 0, s); for (const [k, c] of [[0, '#8fc0c4'], [0.12, '#3c92a8'], [0.55, '#17688a'], [1, '#0e4464']]) sea.addColorStop(k, c); g.fillStyle = sea; g.fillRect(0, H, s, s - H);
  // 対岸の岬と灯台
  g.fillStyle = '#6c8c94'; g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(s * 0.12, H - 30, s * 0.34, H); g.fill();
  g.fillStyle = '#f4ece0'; g.fillRect(s * 0.1, H - 52, 9, 36); g.fillStyle = '#c85040'; g.fillRect(s * 0.1 - 2, H - 58, 13, 7);
  for (let i = 0; i < 500; i++) { const q = r(), y = H + 3 + q * q * (s - H - 6), w = 4 + q * 34; g.fillStyle = r() < 0.6 ? `rgba(200,240,240,${0.15 + r() * 0.35})` : 'rgba(6,30,54,.4)'; g.beginPath(); g.ellipse(r() * s, y, w / 2, 0.7 + q * 1.8, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < 90; i++) { const q = r(), y = H + 4 + q * (s - H) * 0.8; g.fillStyle = `rgba(255,240,180,${0.8 - q * 0.6})`; g.beginPath(); g.ellipse(s * 0.72 + (r() - 0.5) * (30 + q * 150), y, 3 + q * 14, 1.2, 0, 0, TAU); g.fill(); }
  // 帆かけ舟と映り
  const bx = s * 0.34, by = s * 0.7;
  g.fillStyle = '#fbf8f0'; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - 74); g.quadraticCurveTo(bx + 54, by - 30, bx + 56, by); g.fill(); g.fillStyle = '#d8d4dc'; g.beginPath(); g.moveTo(bx - 6, by); g.lineTo(bx - 6, by - 56); g.quadraticCurveTo(bx - 30, by - 24, bx - 36, by); g.fill();
  g.fillStyle = '#8a3c30'; g.beginPath(); g.moveTo(bx - 44, by + 2); g.lineTo(bx + 62, by + 2); g.lineTo(bx + 46, by + 12); g.lineTo(bx - 32, by + 12); g.fill();
  for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(250,248,240,${0.5 - i * 0.06})`; g.fillRect(bx - 20 + r() * 20, by + 15 + i * 6, 40 - i * 3, 2); }
  // ガラスの斜めの映り
  g.fillStyle = 'rgba(255,255,255,.13)'; for (const [x, w] of [[0.1, 46], [0.56, 20], [0.66, 70]]) { g.beginPath(); g.moveTo(s * x, s); g.lineTo(s * x + w, s); g.lineTo(s * x + w + 170, 0); g.lineTo(s * x + 170, 0); g.fill(); }
  g.restore();
  g.strokeStyle = '#a87c28'; g.lineWidth = 12; g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); for (const y of [ry, s * 0.5, s * 0.78]) { g.moveTo(0, y); g.lineTo(s, y); } g.stroke();
  g.strokeStyle = '#ffe8a8'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = '#c89838'; g.lineWidth = 30; g.beginPath(); g.moveTo(8, s); g.lineTo(8, ry); g.ellipse(s / 2, ry, s / 2 - 8, ry - 3, 0, Math.PI, TAU); g.lineTo(s - 8, s); g.stroke();
});
const litRoomM = () => (mats.litRoom ||= new THREE.MeshBasicMaterial({ map: roomTex(false), color: '#ffe4b0' }));
const paneM = () => K('pane', () => new THREE.MeshPhysicalMaterial({ map: T('pane', (g, s) => { const q = g.createLinearGradient(0, 0, s, s); for (const [k, c] of [[0, '#8cb4cc'], [0.35, '#33586e'], [0.5, '#a8ccdc'], [0.6, '#2a4a62'], [1, '#182c40']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, s, s); }, 128), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
const winM = () => (mats.win ||= new THREE.MeshBasicMaterial({ map: windowTex(), alphaTest: 0.5, color: '#f4f4f4' }));
const pane = (w, h, x, y, z, ry = 0) => new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z);

// 大広間の大理石。x 2..62, z 4..64。波もよう、窓の光、大階段の影を描きこむ
const FLOOR_Y = -2.6;
const paintMarble = (g, s, hall) => {
  const k = s / 60, X = (x) => (x - 2) * k, Z = (z) => (z - 4) * k;
  g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, s, s);
  const q = rng(21);
  for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { g.fillStyle = (i + j) % 2 ? ['#9fb8b4', '#aac0ba', '#94afae'][q() * 3 | 0] : ['#efe7d4', '#e8ddc6', '#f4eede'][q() * 3 | 0]; g.fillRect(X(2 + i * 4), Z(4 + j * 4), 4 * k + 1, 4 * k + 1); }
  if (hall) stones(g, k, X, Z);
  else {
    veins(g, s, 340, 'rgba(70,90,96,.2)', 22, 3); veins(g, s, 260, 'rgba(255,255,255,.55)', 23, 5);
    g.strokeStyle = 'rgba(80,62,40,.6)'; g.lineWidth = 3;
    for (let i = 0; i <= 15; i++) { g.beginPath(); g.moveTo(X(2 + i * 4), 0); g.lineTo(X(2 + i * 4), s); g.moveTo(0, Z(4 + i * 4)); g.lineTo(s, Z(4 + i * 4)); g.stroke(); }
  }
  for (let n = 1; n < 17; n++) {
    g.strokeStyle = ['#2f7f86', '#b88a48', '#88b8b4'][n % 3]; g.lineWidth = n % 3 ? 7 : 16; g.beginPath();
    for (let a = 0; a <= TAU + 0.02; a += 0.02) { const R = n * 3.4 + Math.sin(a * 18) * 0.55; const x = X(16 + Math.cos(a) * R), z = Z(20 + Math.sin(a) * R); a ? g.lineTo(x, z) : g.moveTo(x, z); }
    g.stroke(); const w = g.lineWidth; g.lineWidth = 2.5; g.strokeStyle = '#8a6424'; g.save(); g.translate(X(16), Z(20)); g.scale(1 + w / 2 / (n * 3.4 * k), 1 + w / 2 / (n * 3.4 * k)); g.translate(-X(16), -Z(20)); g.stroke(); g.restore();
  }
  // 窓から差す朝の光
  g.fillStyle = 'rgba(255,224,150,.34)';
  if (!hall) for (let i = 0; i < 6; i++) {
    const c = 10 + i * 8.5;
    g.beginPath(); g.moveTo(X(6), Z(c - 2)); g.lineTo(X(19), Z(c + 3)); g.lineTo(X(19), Z(c + 6.5)); g.lineTo(X(6), Z(c + 1.5)); g.fill();
    g.beginPath(); g.moveTo(X(c - 2), Z(8)); g.lineTo(X(c + 3), Z(21)); g.lineTo(X(c + 6.5), Z(21)); g.lineTo(X(c + 1.5), Z(8)); g.fill();
  }
  // 大階段の影: うずの帯と段の筋、手すりの柱
  const cx = 28, cz = 19;
  g.strokeStyle = 'rgba(20,52,72,.66)';
  for (const [R, w, a0, a1] of [[7, 3.4, -1.6, 4.6], [11.5, 2, -1.4, 3.4]]) {
    g.lineWidth = w * k; g.setLineDash([0.75 * k, 0.22 * k]); g.beginPath(); g.arc(X(cx), Z(cz), R * k, a0, a1); g.stroke(); g.setLineDash([]);
    for (const e of [-w / 2 - 0.3, w / 2 + 0.3]) { g.lineWidth = 0.22 * k; g.beginPath(); g.arc(X(cx), Z(cz), (R + e) * k, a0, a1); g.stroke(); }
  }
  g.lineWidth = 0.9 * k; g.beginPath(); g.moveTo(X(25), Z(30)); g.lineTo(X(12), Z(46)); g.stroke();
  g.fillStyle = '#4fa0b0'; g.beginPath(); g.arc(X(25), Z(36), 3.4 * k, 0, TAU); g.fill(); g.strokeStyle = '#c89838'; g.lineWidth = 0.4 * k; g.stroke();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, R = i % 2 ? 2 : 3.1; g.fillStyle = i % 2 ? '#e8c468' : '#f4ecda'; g.beginPath(); g.moveTo(X(25), Z(36)); g.lineTo(X(25 + Math.cos(a - 0.2) * R * 0.5), Z(36 + Math.sin(a - 0.2) * R * 0.5)); g.lineTo(X(25 + Math.cos(a) * R), Z(36 + Math.sin(a) * R)); g.lineTo(X(25 + Math.cos(a + 0.2) * R * 0.5), Z(36 + Math.sin(a + 0.2) * R * 0.5)); g.fill(); }
  if (hall) mirrored(g, k, X, Z);
};
const marbleFloor = () => T('marble', (g, s) => paintMarble(g, s), 2048);
const hallFloor = () => T('marblehall', (g, s) => paintMarble(g, s, true), 2048);
// 一枚ずつ色と筋の向きがちがう石。目地は暗い溝と、その手前の明るい角
const stones = (g, k, X, Z) => {
  const q = rng(33), w = 4 * k;
  for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) {
    const x = X(2 + i * 4), y = Z(4 + j * 4), dark = (i + j) % 2;
    g.save(); g.beginPath(); g.rect(x, y, w, w); g.clip();
    g.fillStyle = `hsl(${dark ? 166 + q() * 34 : 32 + q() * 16},${dark ? 18 + q() * 12 : 28 + q() * 22}%,${dark ? 52 + q() * 12 : 74 + q() * 10}%)`; g.fillRect(x, y, w, w);
    for (let n = 0; n < 4; n++) {
      const cx = x + q() * w, cy = y + q() * w, r = w * (0.2 + q() * 0.4), c = q() < 0.5 ? '255,252,240' : dark ? '40,86,92' : '176,146,108', f = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      f.addColorStop(0, `rgba(${c},.28)`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x, y, w, w);
    }
    const lean = q() * TAU, ux = Math.cos(lean), uy = Math.sin(lean);
    for (let n = 0; n < 5; n++) {
      let px = x + w / 2 - ux * w * 0.75 - uy * (q() - 0.5) * w, py = y + w / 2 - uy * w * 0.75 + ux * (q() - 0.5) * w;
      g.strokeStyle = n % 2 ? `rgba(255,255,255,${0.35 + q() * 0.4})` : dark ? `rgba(34,72,80,${0.2 + q() * 0.25})` : `rgba(150,118,84,${0.18 + q() * 0.25})`;
      g.lineWidth = 0.7 + q() * q() * 4; g.beginPath(); g.moveTo(px, py);
      for (let m = 0; m < 14; m++) { px += ux * w * 0.11 + (q() - 0.5) * w * 0.09; py += uy * w * 0.11 + (q() - 0.5) * w * 0.09; g.lineTo(px, py); }
      g.stroke();
    }
    g.restore();
    g.fillStyle = 'rgba(78,62,46,.7)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, w);
    g.fillStyle = 'rgba(255,253,244,.8)'; g.fillRect(x + 2, y + 2, w - 2, 1.5); g.fillRect(x + 2, y + 2, 1.5, w - 2);
  }
};
// みがいた床に、窓の明るさと柱が見る側へぼんやり伸びて映る
const mirrored = (g, k, X, Z) => {
  const streak = (x, z, width, len, rgb, a, stops) => {
    // 映りは大広間のカメラの足もと (45, 48) へ向かって伸びる
    g.save(); g.translate(X(x), Z(z)); g.rotate(Math.atan2(48 - z, 45 - x)); g.filter = `blur(${0.14 * k}px)`;
    const f = g.createLinearGradient(0, 0, len * k, 0);
    for (const [at, c, v] of stops || [[0, rgb, a], [0.55, rgb, a * 0.55], [1, rgb, 0]]) f.addColorStop(at, `rgba(${c},${v})`);
    g.fillStyle = f; g.fillRect(0, -width * k / 2, len * k, width * k); g.restore();
  };
  for (const side of [0, 1]) {
    const at = (c, e) => (side ? [c, 4 + e] : [2 + e, c]);
    // 壁ぎわは腰板の色が映って沈む
    g.save(); g.filter = `blur(${0.4 * k}px)`; g.fillStyle = 'rgba(40,96,100,.3)'; side ? g.fillRect(X(2), Z(3), 60 * k, 3.4 * k) : g.fillRect(X(1), Z(4), 3.4 * k, 60 * k); g.restore();
    // 窓は近い方から海の青、空の明るさの順に映る
    const view = [[0, '34,112,164', 0], [0.06, '34,112,164', 0.92], [0.32, '70,156,198', 0.85], [0.42, '255,214,128', 0.92], [0.62, '255,255,244', 1], [1, '255,250,230', 0]];
    for (let i = 0; i < 6; i++) { const c = 10 + i * 8.5; for (const d of [-1.15, 1.15]) streak(...at(c + d, 0.4), 1.5, 19, '', 0, view); }
    for (let i = 0; i <= 6; i++) { const c = 5.75 + i * 8.5; streak(...at(c, 0.8), 1.5, 17, '80,80,70', 0.55); streak(...at(c, 1.0), 0.45, 18, '255,246,224', 0.95); }
  }
  g.filter = 'none';
};
const marbleM = () => M('marblefloor', { map: marbleFloor(), roughness: 0.2, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.08 });
const hallM = () => M('hallfloor', { map: hallFloor(), roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 });
const floorPlane = (y, mat = marbleM()) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2).translate(32, y, 34), mat); m.receiveShadow = true; return m; };

// なめらかな漆喰。ごく低い起伏だけ
const hallWallM = () => K('hallwall', () => {
  const soft = T('plaster-soft', (g, s) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
    const r = rng(77); g.filter = 'blur(14px)';
    for (let i = 0; i < 160; i++) { const c = r() < 0.5 ? 96 : 160; g.fillStyle = `rgba(${c},${c},${c},.5)`; g.beginPath(); g.arc(30 + r() * (s - 60), 30 + r() * (s - 60), 12 + r() * 30, 0, 7); g.fill(); }
    g.filter = 'none';
  }, 256);
  soft.wrapS = soft.wrapT = THREE.RepeatWrapping; soft.repeat.set(8, 6);
  return new THREE.MeshStandardMaterial({ ...VC, bumpMap: soft, bumpScale: 0.35, roughness: 0.7 });
});
// 細い光の網を何枚かまとめて 1 回で描く
const causticLines = () => T('caustic-thin', (c, s) => {
  const n = 5, q = rng(27), pts = [], img = c.createImageData(s, s), cell = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + q()) * cell, (j + q()) * cell]);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    let a = 1e9, b = 1e9;
    for (const [px, py] of pts) { const dx = Math.min(Math.abs(x - px), s - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), s - Math.abs(y - py)), d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const v = 255 * Math.pow(Math.max(0, 1 - (b - a) / (cell * 0.13)), 1.3), k = (y * s + x) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}, 256);
function glint(g, list, color, opacity, unit) {
  const parts = list.map(({ w, h, p, rot, fade }) => {
    const geo = new THREE.PlaneGeometry(w, h, Math.max(2, Math.round(w / 9)), 3), P = geo.attributes.position, U = geo.attributes.uv, C = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { C.set([1, 1, 1, fade(P.getX(i) / w * 2, P.getY(i) / h + 0.5)], i * 4); U.setXY(i, (P.getX(i) + p[0] + p[2]) / unit, P.getY(i) / unit); }
    geo.setAttribute('color', new THREE.BufferAttribute(C, 4));
    return geo.applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), V3(1, 1, 1)));
  });
  const map = causticLines().clone(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true;
  lightMesh(g, mergeGeometries(parts), lightM({ alphaMap: map, color, opacity, vertexColors: true, blending: THREE.NormalBlending }));
  GLOW.push((t) => map.offset.set(t * 0.014 + Math.sin(t * 0.7) * 0.025, Math.sin(t * 0.45) * 0.05));
}

// 朝の大広間。しっくいの壁に背の高いアーチ窓と大理石の柱が並び、光のすじが斜めに落ちる
function grandHall(g) {
  const S = sets(), dec = decals(), wins = [], beam = [], uv = [];
  const walls = new Bake(), shade = (w, h, d, p) => walls.add(tint(new THREE.BoxGeometry(w, h, d, 1, 4, 1), (x, y) => warm.copy(lin('#ecd8b2')).lerp(lin('#6a6488'), clamp((y + h / 2) / h * 1.9 - 0.2))), null, p);
  shade(0.4, 46, 62, [1.6, 20, 33]); shade(62, 46, 0.4, [31, 20, 3.6]);
  walls.into(g, hallWallM(), false);
  // 窓ぎわの床と柱の根もとで、海の照り返しの細い網がゆっくりゆれる
  const glints = [];
  for (const side of [0, 1]) {
    const yaw = side ? 0 : Math.PI / 2;
    glints.push({ w: 54, h: 3.8, p: side ? [31, FLOOR_Y + 0.05, 6.1] : [4.1, FLOOR_Y + 0.05, 33], rot: [-Math.PI / 2, yaw, 0], fade: (x, v) => clamp(v * 1.5) * clamp(4 - Math.abs(x) * 4) });
    for (let i = 0; i <= 6; i++) { const c = 5.75 + i * 8.5; glints.push({ w: 1.7, h: 1.4, p: side ? [c, -1.9, 5.04] : [3.04, -1.9, c], rot: [0, yaw, 0], fade: (x, v) => clamp(1.15 - v) * clamp(2.4 - Math.abs(x) * 2.4) }); }
  }
  glint(g, glints, '#fffdea', 0.8, 3.6);
  for (const side of [0, 1]) {
    // side 0 は x=2 の壁、side 1 は z=4 の壁
    const at = (k, y, e) => (side ? [k, y, 4 + e] : [2 + e, y, k]), yaw = side ? 0 : Math.PI / 2, rot = [0, yaw, 0];
    for (let i = 0; i < 6; i++) {
      const c = 10 + i * 8.5;
      wins.push(pane(5, 5 * WIN_AR, ...at(c, 7, 0.05), yaw), pane(5, 8.5, ...at(c, 23.5, 0.05), yaw));
      // 立体の窓枠、桟、かなめ石、窓台
      for (const d of [-2.6, 2.6]) S.marble.box(0.36, 14, 0.4, '#f0e8d8', at(c + d, 4.5, 0.2), rot).box(0.34, 6.8, 0.36, '#f0e8d8', at(c + d, 22.8, 0.2), rot);
      S.marble.add(new THREE.TorusGeometry(2.6, 0.24, 5, 16, Math.PI), '#f4ecdc', at(c, 11.5, 0.22), rot);
      S.brass.add(new THREE.TorusGeometry(2.38, 0.07, 4, 16, Math.PI), GOLD, at(c, 11.5, 0.3), rot);
      S.marble.add(new THREE.TorusGeometry(2.6, 0.22, 4, 12, Math.PI), '#f4ecdc', at(c, 26.2, 0.22), rot, [1, 0.62, 1]);
      S.brass.rbox(0.5, 0.8, 0.5, GOLD, at(c, 14.2, 0.3), rot).rbox(0.4, 0.6, 0.4, GOLD, at(c, 27.9, 0.3), rot);
      S.marble.rbox(5.8, 0.34, 0.8, '#e8dcc4', at(c, -0.1, 0.35), rot, 0.1).rbox(5.8, 0.3, 0.7, '#e8dcc4', at(c, 19.1, 0.3), rot, 0.1);
      S.lacquer.box(0.14, 13.8, 0.14, WHITE, at(c, 6.9, 0.14), rot).box(0.14, 8, 0.14, WHITE, at(c, 23.3, 0.14), rot);
      for (const y of [3.4, 7.6, 11.5, 23, 26.2]) S.lacquer.box(5, 0.14, 0.14, WHITE, at(c, y, 0.14), rot);
      // たばねた緋色のカーテンと金のふさ
      for (const d of [-1, 1]) {
        for (let n = 0; n < 2; n++) S.velvet.tube([at(c + d * (2.3 - n * 0.5), 13.3 - n * 0.2, 0.5), at(c + d * (2.45 - n * 0.2), 9, 0.62 + (n % 2) * 0.12), at(c + d * (2.62 - n * 0.06), 4.2, 0.62), at(c + d * (2.3 - n * 0.3), -0.1, 0.6)], (t) => 0.27 - 0.13 * Math.exp(-((t - 0.68) ** 2) / 0.01), n % 2 ? '#c8453c' : '#b0303a', 8, 6);
        S.brass.rbox(0.9, 0.22, 0.5, '#f0bc54', at(c + d * 2.45, 3.9, 0.66), rot, 0.08);
      }
    }
    // 柱。溝のある胴に、台座と柱頭。灯りを一つずつ
    for (let i = 0; i <= 6; i++) {
      const c = 5.75 + i * 8.5;
      S.marble.rbox(1.7, 1.4, 1.1, '#9ec0ba', at(c, -1.9, 0.45), rot, 0.08).cyl(0.62, 17, '#efe4cc', at(c, 7.4, 0.35), [0, 0, 0], 0.86, 14).cyl(0.5, 8, '#efe4cc', at(c, 23.6, 0.3), [0, 0, 0], 0.86, 10);
      for (let n = -2; n <= 2; n++) { const a = n * 0.42; S.marble.box(0.07, 15.6, 0.07, '#cdbfa2', at(c + Math.sin(a) * 0.59, 7.4, 0.35 + Math.cos(a) * 0.59), rot); }
      for (const [y, rr] of [[-0.95, 0.82], [-0.6, 0.7], [15.7, 0.66], [19.6, 0.66]]) S.brass.add(new THREE.TorusGeometry(rr, 0.13, 4, 12), GOLD, at(c, y, 0.35), [Math.PI / 2, 0, 0]);
      S.brass.cyl(0.95, 0.8, '#f0bc54', at(c, 16.4, 0.35), [0, 0, 0], 0.55, 12).rbox(1.9, 0.3, 1.3, GOLD, at(c, 16.95, 0.45), rot, 0.06);
      for (let n = -1; n <= 1; n++) S.brass.ball(0.22, GOLD, at(c + n * 0.62, 16.5, 1.05), [0.7, 1.3, 0.5], undefined, 8);
      const p = at(c, 4.6, 1.5);
      S.brass.rbox(0.3, 0.9, 0.12, '#e8b450', at(c, 3.7, 1.0), rot).tube([at(c, 3.6, 1.05), at(c, 3.4, 1.4), p], 0.07, '#e0ac48', 8, 6);
      S.lit.add(shadeGeo(0.24, 0.48, 0.6), null, [p[0], p[1] + 0.35, p[2]]);
      dec.wall(...at(c, 5.2, 1.04), yaw, 5.5, 7.5, '#ffb050', 0.55); dec.pool(...at(c, FLOOR_Y + 0.03, 2.6), 6, 6, '#ffc070', 0.34);
      dec.blob(...at(c, FLOOR_Y + 0.02, 0.7), 2.8, 2.8);
    }
    for (let i = 0; i < 6; i++) {
      const c = 10 + i * 8.5;
      const top = at(c - 2.3, 13, 0.2), top2 = at(c + 2.3, 13, 0.2), d = side ? [6, -15.5, 12] : [12, -15.5, 6];
      const low = [top[0] + d[0], top[1] + d[1], top[2] + d[2]], low2 = [top2[0] + d[0], top2[1] + d[1], top2[2] + d[2]];
      beam.push(...top, ...low, ...top2, ...top2, ...low, ...low2); uv.push(0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0);
    }
    for (const [y, h, col] of [[-1.5, 2.2, TEAL], [18.4, 1.1, TEAL], [29.4, 1.4, TEAL]]) S.marble.box(62, h, 0.36, col, at(33, y, 0.1), rot);
    S.brass.box(62, 0.18, 0.6, GOLD, at(33, -0.4, 0.2), rot).box(62, 0.14, 0.5, GOLD, at(33, -2.45, 0.2), rot).box(62, 0.16, 0.16, GOLD, at(33, 20.1, 0.9), rot);
    for (let k = 3; k < 62; k += 0.9) S.brass.cyl(0.05, 1.1, GOLD, at(k, 19.5, 0.9), [0, 0, 0], 1, 5);
  }
  // 床より一段高い帳場のテラスと、壁につく回廊
  for (const [x0, x1, z0, z1] of [[28, 38, 33, 39], [18, 22, 33, 40]]) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    S.marble.box(x1 - x0 - 0.2, -0.4 - FLOOR_Y, z1 - z0 - 0.2, '#efe6d0', [cx, (FLOOR_Y - 0.4) / 2, cz]).rbox(x1 - x0, 0.5, z1 - z0, '#7aa8a4', [cx, FLOOR_Y + 0.25, cz], undefined, 0.08);
    S.brass.box(x1 - x0, 0.14, z1 - z0, GOLD, [cx, -0.52, cz]);
    for (let x = x0 + 0.5; x < x1 - 1; x += 1.6) S.brass.box(1.1, 0.06, 0.04, '#d8a848', [x + 0.55, -0.9, z1 - 0.09]).box(1.1, 0.06, 0.04, '#d8a848', [x + 0.55, -1.8, z1 - 0.09]).box(0.06, 0.96, 0.04, '#d8a848', [x, -1.35, z1 - 0.09]).box(0.06, 0.96, 0.04, '#d8a848', [x + 1.1, -1.35, z1 - 0.09]);
    dec.blob(cx, FLOOR_Y + 0.02, cz, x1 - x0 + 2.4, z1 - z0 + 2.4);
  }
  S.marble.box(2.2, 0.5, 16, CREAM, [3, HALL - 0.6, 14]).box(7, 0.5, 2.4, CREAM, [11, HALL - 0.6, 20]);
  for (let z = 8; z <= 20; z += 4) S.brass.add(G.cone, GOLD, [3, HALL - 1.7, z], [Math.PI, 0, 0], [1, 1.8, 0.5]);
  S.into(g, false); dec.into(g);
  g.add(new THREE.Mesh(mergeGeometries(wins), winM()));
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(beam, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const fade = T('beam', (c, s) => { c.clearRect(0, 0, s, s); for (let x = 0; x < s; x += 4) { const q = c.createLinearGradient(0, 0, 0, s), a = Math.sin(x / s * Math.PI); q.addColorStop(0, `rgba(255,240,190,${a * 0.8})`); q.addColorStop(1, `rgba(255,240,190,${a * 0.3})`); c.fillStyle = q; c.fillRect(x, 0, 4, s); } }, 256);
  const light = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: fade, transparent: true, opacity: 0.24, color: new THREE.Color(3, 2.1, 0.7), depthWrite: false, side: THREE.DoubleSide })); light.onBeforeRender = (renderer, scene, camera, geometry) => geometry.setDrawRange(0, scene.overrideMaterial ? 0 : Infinity); light.userData.fx = true; g.add(light); // AO の下ごしらえに描くと黒い影になる
  const floor = floorPlane(FLOOR_Y, hallM()); g.add(floor);
  return floor;
}

// 昇降機と廊下をかこむ吹きぬけ。下の階の廊下が何階も続く
function well(g) {
  const wallM = paperM('well', '#3a8482', '#4a9690', '#e0c078'), Yb = -4.5;
  g.add(new THREE.Mesh(mergeGeometries([sheet(52, 48, [2, 19, 28], Math.PI / 2, 2.2), sheet(52, 48, [26, 19, 2], 0, 2.2)]), wallM));
  const S = sets(), dec = decals(), under = [];
  for (let n = 1; n <= 11; n++) {
    const y = Yb + n * 3.7;
    for (const side of [0, 1]) {
      const at = (k, up, e) => (side ? [k, y + up, 2 + e] : [2 + e, y + up, k]), yaw = side ? 0 : Math.PI / 2, rot = [0, yaw, 0];
      S.plaster.box(48, 0.3, 2.2, CREAM, at(26, -0.15, 1.1), rot).box(48, 0.12, 0.18, CREAM, at(26, -0.66, 2.16), rot);
      S.velvet.box(48, 0.04, 1.2, '#b02a34', at(26, 0.02, 1.1), rot); for (const e of [0.58, 1.62]) S.brass.box(48, 0.012, 0.045, '#e8b450', at(26, 0.046, e), rot);
      S.plaster.box(48, 0.55, 0.12, TEAL, at(26, -0.35, 2.2), rot); S.brass.box(48, 0.04, 0.04, '#e8b450', at(26, -0.12, 2.27), rot).box(48, 0.04, 0.04, '#e8b450', at(26, -0.58, 2.27), rot);
      // 腰板と回り縁
      S.wood.box(48, 0.9, 0.08, '#7a4626', at(26, 0.45, 0.04), rot).box(48, 0.1, 0.14, '#5c2e16', at(26, 0.94, 0.07), rot);
      S.brass.box(48, 0.09, 0.15, '#f0bc54', at(26, 1.06, 2.15), rot);
      for (let k = 2.4; k < 50; k += 1.75) S.brass.add(geo('post', () => new THREE.CylinderGeometry(1, 1, 1, 4, 1, true)), '#e0ac48', at(k, 0.52, 2.15), [0, 0, 0], [0.05, 1, 0.05]);
      under.push(new THREE.PlaneGeometry(48, 1.6).rotateY(yaw).translate(...at(26, -1.25, 0.03)));
      for (let k = 5; k < 48; k += 5) {
        for (const d of [-0.82, 0.82]) S.wood.box(0.16, 2.4, 0.2, '#5c2e16', at(k + d, 1.2, 0.1), rot);
        S.wood.box(1.5, 2.3, 0.12, '#94542c', at(k, 1.15, 0.08), rot).box(1.1, 0.9, 0.06, '#b07040', at(k, 1.66, 0.15), rot).box(1.1, 0.66, 0.06, '#b07040', at(k, 0.6, 0.15), rot);
        S.brass.add(new THREE.TorusGeometry(0.85, 0.075, 2, 7, Math.PI), '#e8b450', at(k, 2.36, 0.14), rot, [1, 0.7, 1]); S.brass.box(0.1, 0.1, 0.1, '#f8d070', at(k + 0.5, 1.12, 0.22), rot).box(0.34, 0.14, 0.02, '#f0bc54', at(k, 2.2, 0.16), rot);
        // 扉の間の灯りと、壁にひろがる光
        S.lit.cyl(0.24, 0.3, '#ffdc90', at(k + 2.5, 2.3, 0.34), [0, 0, 0], 0.55, 5); S.brass.box(0.07, 0.07, 0.34, '#e8b450', at(k + 2.5, 2.1, 0.17), rot).box(0.16, 0.4, 0.05, '#e8b450', at(k + 2.5, 2.05, 0.03), rot);
        dec.wall(...at(k + 2.5, 2.1, 0.1), yaw, 3.4, 3.8, '#ffa848', 0.6); dec.pool(...at(k + 2.5, 0.05, 1.1), 2.6, 2.2, '#ffb860', 0.45);
        S.lit.box(0.3, 0.08, 0.3, '#fff0c0', at(k + 2.5, -0.64, 1.4));
      }
    }
  }
  S.plaster.box(2.4, 48, 2.4, CREAM, [1.1, 19, 3.1]);
  for (let y = 0; y < 42; y += 3.7) S.brass.box(2.56, 0.14, 2.56, '#e0ac48', [1.1, y - 0.6, 3.1]);
  S.into(g, false); dec.into(g);
  const sh = new THREE.Mesh(mergeGeometries(under), K('under', () => new THREE.MeshBasicMaterial({ map: T('under', (c, s) => { c.clearRect(0, 0, s, s); const q = c.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(8,4,10,.7)'); q.addColorStop(1, 'rgba(8,4,10,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); }, 128), transparent: true, depthWrite: false })));
  sh.userData.fx = true; g.add(sh);
  g.add(floorPlane(Yb));
}

// ホテルが建つ石の台地。海に浮いて見えないように
function base(g) {
  const S = sets(), dec = decals(), wins = [[], []], tone = rng(8);
  const top = LOW - 1.1, h = top - SEA;
  const block = (x0, x1, z0, z1) => {
    const w = x1 - x0, d = z1 - z0, cx = x0 + w / 2, cz = z0 + d / 2;
    S.marble.box(w, 0.4, d, '#e4d8bc', [cx, LOW - 0.9, cz]).box(w - 0.6, h, d - 0.6, '#c8b898', [cx, (top + SEA) / 2, cz]);
    S.marble.box(w - 0.2, 0.22, d - 0.2, '#efe6d2', [cx, LOW - 1.75, cz]).box(w - 0.1, 0.7, d - 0.1, '#8c8478', [cx, SEA + 0.35, cz]);
    // 手前の 2 面だけに石を積み、窓を開ける
    for (const [from, len, ry, at] of [[x0 + 0.3, w - 0.6, 0, (a, y, e) => [a, y, z1 - 0.3 + e]], [z0 + 0.3, d - 0.6, Math.PI / 2, (a, y, e) => [x1 - 0.3 + e, y, a]]]) {
      for (let j = 0, y = SEA + 0.95; y < LOW - 2.1; j++, y += 0.56) for (let a = from + (j % 2) * 0.55; a + 1 < from + len; a += 1.12) S.plaster.box(1.06, 0.5, 0.08, ['#efe4cc', '#e6d8bc', '#f4ead6', '#dccdae'][tone() * 4 | 0], at(a + 0.53, y, 0.03), [0, ry, 0]);
      for (let a = from + 1.3, i = 0; a < from + len - 0.8; a += 2.6, i++) {
        const y = LOW - 3.1;
        wins[tone() < 0.6 ? 0 : 1].push(pane(1.0, 1.7, ...at(a, y, 0.1), ry));
        for (const k of [-0.56, 0.56]) S.marble.box(0.13, 1.7, 0.2, '#fbf4e4', at(a + k, y, 0.1), [0, ry, 0]);
        S.marble.box(1.5, 0.14, 0.32, '#fbf4e4', at(a, y - 0.92, 0.14), [0, ry, 0]).torus(0.56, 0.09, '#fbf4e4', at(a, y + 0.85, 0.1), [0, ry, 0], Math.PI, 10, 4).box(0.2, 0.3, 0.2, '#e8c878', at(a, y + 1.44, 0.1), [0, ry, 0]);
        S.lacquer.box(0.05, 1.7, 0.05, '#2f7f86', at(a, y, 0.13), [0, ry, 0]).box(1.0, 0.05, 0.05, '#2f7f86', at(a, y + 0.1, 0.13), [0, ry, 0]);
        dec.wall(...at(a, y, 0.13), ry, 2.2, 2.8, '#ffa850', 0.22);
      }
    }
  };
  block(12, 35, 17, 36); block(31, 42, 31, 43);
  const up = LOW - 2.4 - SEA, mid = SEA + 0.7 + up / 2;
  ripple(g, 22.4, up, [23.5, mid, 35.86], [0, 0, 0], '#3cccd4', 0.75, (x, v) => clamp(1.15 - v * 0.45), 3.6);
  ripple(g, 18.4, up, [34.86, mid, 26.5], [0, Math.PI / 2, 0], '#3cccd4', 0.75, (x, v) => clamp(1.15 - v * 0.45), 3.6);
  for (const [i, list] of wins.entries()) if (list.length) { const o = new THREE.Mesh(mergeGeometries(list), i ? paneM() : litRoomM()); o.userData.fx = true; g.add(o); }
  S.into(g, false); dec.into(g);
}

function lobby(g, anim, r) {
  const b = new Bake(), gold = new Bake(), cases = sets();
  palm(b, 38.8, 0, 33, 1.5, r); palm(b, 28.6, 0, 40, 1.2, r);
  // トランクの山
  for (const [x, z] of [[38.8, 35], [38.7, 38], [29, 39.7], [34, 32.3]]) { let y = 0; for (let i = 0; i < 4; i++) { const h = 0.5 - i * 0.07; trunk(cases, x + r() * 0.2, y, z + r() * 0.2, 1.3 - i * 0.22, h, 0.9 - i * 0.14, ['#b8743a', TEAL, '#d8b070', '#8a4a34'][(i + (x | 0)) % 4], r() - 0.5); y += h; } }
  // 帳場
  cases.wood.box(3.6, 1.1, 0.8, '#8a4c24', [34.5, 0.55, 32.6]).box(3.72, 0.14, 0.9, '#54280f', [34.5, 0.07, 32.6]); cases.marble.rbox(3.84, 0.12, 0.98, '#e8e0d0', [34.5, 1.16, 32.6], undefined, 0.05); for (let k = 0; k < 4; k++) { const x = 33.15 + k * 0.9; cases.wood.rbox(0.66, 0.66, 0.06, '#a8642c', [x, 0.6, 33.02], undefined, 0.03); cases.brass.box(0.74, 0.03, 0.02, GOLD, [x, 0.98, 33.01]).box(0.74, 0.03, 0.02, GOLD, [x, 0.22, 33.01]); } gold.box(3.86, 0.05, 1.0, GOLD, [34.5, 1.08, 32.6]); gold.ball(0.16, GOLD, [35.4, 1.34, 32.8], [1, 0.8, 1]);
  stand(g, anim, [34, 0.15, 32], 0, { coat: NAVY, hair: '#8a8a90', skin: SKIN[1], h: 1.8 }, 'wave');
  stand(g, anim, [31.6, 0, 32.6], 0.5, { coat: '#c8a050', hat: TEAL, h: 1.75 }, 'hold');
  trunk(cases, 31.8, 0.75, 33, 0.8, 0.45, 0.5, '#8a4a34', 0.5);
  stand(g, anim, [39, 0, 36.6], -1.3, { coat: CORAL, hat: WHITE, hair: '#c88838', h: 1.8 }, 'wave');
  stand(g, anim, [30.5, 0, 40.2], 2.6, { coat: '#88b8d8', child: true, hair: '#6a3a1c', h: 1.2 }, 'wave');
  // 荷車が渡る、大きな貝がらの噴水
  const cx = 25, cz = 36;
  b.cyl(0.5, 14, CREAM, [cx, -9.5, cz]);
  for (let i = -7; i <= 7; i++) { const a = i / 7 * 1.9 + Math.PI / 4, len = 3.6; b.ball(1, i % 2 ? '#f6ecd8' : '#dce8e0', [cx + Math.cos(a) * len / 2, -2.3, cz + Math.sin(a) * len / 2], [0.55 + 0, 0.28, 0.55]); gold.ball(0.2, GOLD, [cx + Math.cos(a) * 2.3, -1.95, cz + Math.sin(a) * 2.3]); }
  b.cyl(2.5, 0.2, '#6ac0c8', [cx, -2.1, cz]); b.cyl(0.18, 1.6, CREAM, [cx - 1.4, -1.3, cz - 1.4]); b.ball(0.45, '#f6ecd8', [cx - 1.4, -0.5, cz - 1.4], [1, 0.7, 1]);
  cases.into(g); b.into(g); gold.into(g, goldM(), false);
  const n = 90, drops = new THREE.InstancedMesh(G.ball, new THREE.MeshBasicMaterial({ color: '#d8f8ff' }), n), o = new THREE.Object3D(); drops.frustumCulled = false; g.add(drops);
  anim.push((t) => { for (let i = 0; i < n; i++) { const k = (t * 0.7 + i / n) % 1, a = i * 2.4; o.position.set(cx - 1.4 + Math.cos(a) * k * 1.6, -0.4 + k * 2 - k * k * 3.4, cz - 1.4 + Math.sin(a) * k * 1.6); o.scale.setScalar(0.06); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; });
}

function laundry(g, anim, r) {
  const b = new Bake(), gold = new Bake();
  const S = sets(), dec = decals(), tileCol = rng(12), wall = new Bake(), floor = new Bake();
  // 奥の壁。うわぐすりの掛かったタイル張りに、紺の帯と真ちゅうの笠の灯り
  wall.box(17, 6.3, 0.2, '#6a7c80', [25, LOW + 1.05, 19.28]);
  for (let j = 0; j < 14; j++) for (let k = 0; k < 29; k++) {
    const x = 16.8 + k * 0.6 - (j % 2) * 0.3, y = LOW - 1.95 + j * 0.45;
    const c = j === 6 || j === 13 ? '#2c5c84' : j < 6 ? (tileCol() < 0.5 ? '#7fb4bc' : '#8cc0c4') : ['#eef2ea', '#e4ece6', '#f4f0e4', '#dce8e8'][tileCol() * 4 | 0];
    if (x > 16.6 && x < 33.4) wall.box(0.565, 0.415, 0.06, c, [x, y, 19.41]);
  }
  for (const [x, i] of [[19.9, 0], [25.6, 1], [31.3, 2]]) {
    const y = LOW + 4.1;
    S.brass.tube([[x, y + 0.6, 19.45], [x, y + 0.8, 19.9], [x, y + 0.45, 20.15]], 0.04, '#d8a848', 10, 6).cyl(0.34, 0.22, '#c89038', [x, y + 0.34, 20.15], [0, 0, 0], 0.35, 14);
    S.lit.ball(0.15, '#fff4d0', [x, y + 0.18, 20.15], [1, 1, 1], undefined, 10);
    dec.wall(x, y - 0.5, 19.47, 0, 4, 4.2, '#ffb450', 0.6); dec.pool(x, LOW - 0.66, 21, 3.6, 3, '#ffb860', 0.45);
    lamp(x, y - 0.2, 20.7, '#ffb460', 7, 8);
  }
  // 配管。継ぎ手と赤いバルブ
  for (const y of [LOW + 2.6, LOW + 3.15]) { S.brass.cyl(0.11, 17, '#c87448', [25, y, 19.62], [0, 0, Math.PI / 2], 1, 10); for (let x = 18.2; x < 33; x += 2.9) S.brass.cyl(0.15, 0.18, '#d8a050', [x, y, 19.62], [0, 0, Math.PI / 2], 1, 10); }
  for (const x of [22.6, 28.4]) { S.brass.cyl(0.05, 0.3, '#a87838', [x, LOW + 3.15, 19.8], [Math.PI / 2, 0, 0]); S.lacquer.torus(0.2, 0.04, '#c84838', [x, LOW + 3.15, 19.96], [0, 0, 0], TAU, 14, 5).box(0.38, 0.04, 0.04, '#c84838', [x, LOW + 3.15, 19.96]).box(0.04, 0.38, 0.04, '#c84838', [x, LOW + 3.15, 19.96]); }
  // 素焼きの敷石。水で濡れてつやがある
  for (let x = 12.6; x < 34; x += 0.9) for (let z = 19.9; z < 32; z += 0.9) floor.box(0.86, 0.1, 0.86, ['#b8704c', '#a8603c', '#c07c54', '#9c5c40'][tileCol() * 4 | 0], [x, LOW - 0.72, z]);
  // 干し綱と洗濯ばさみ
  S.cloth.tube([[17.6, LOW + 3.6, 20.2], [25, LOW + 3.45, 20.3], [34, LOW + 3.6, 20.2]], 0.025, '#d8c8a0', 24, 5);
  // しぼり機。ベルトの両脇に立ち、上のローラーがまわる
  const rollers = [];
  for (const x of [24.4, 26.6]) {
    for (const z of [24.75, 28.25]) { b.box(0.35, 2.1, 0.35, TEAL, [x, LOW + 1.05, z]); gold.ball(0.22, GOLD, [x, LOW + 2.2, z]); }
    for (const y of [1.25, 1.9]) { const q = new Bake().cyl(0.3, 3.3, y > 1.5 ? WHITE : '#d8c8a8', [0, 0, 0], [Math.PI / 2, 0, 0]); for (let k = -1.2; k <= 1.2; k += 0.6) q.box(0.62, 0.05, 0.14, '#6a9ec4', [0, 0, k]); const m = q.mesh(); m.position.set(x, LOW + y, 26.5); g.add(m); rollers.push([m, y > 1.5 ? 1 : -1]); }
  }
  anim.push((t) => { for (const [m, s] of rollers) m.rotation.z = t * 3 * s; });
  // たらいと湯気
  const tubs = [[30.2, 29.2], [24, 29.6], [19.8, 24], [32.2, 24]];
  for (const [x, z] of tubs) ripple(g, 6.4, 6.4, [x, LOW - 0.6, z], [-Math.PI / 2, 0, 0], '#f0ffff', 0.85, (x, v) => clamp(1.35 - Math.hypot(x, v * 2 - 1) * 1.35), 3.4);
  ripple(g, 15, 4.6, [24.5, LOW + 1.4, 19.56], [0, 0, 0], '#e8ffff', 0.7, (x, v) => clamp(1.2 - v) * clamp(1.4 - Math.abs(x) * 1.4), 2.8);
  for (const [x, z] of tubs) {
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; S.wood.box(0.22, 1.08, 0.1, ['#a86830', '#945824', '#b87838'][k % 3], [x + Math.sin(a) * 0.75, LOW + 0.54, z + Math.cos(a) * 0.75], [0, a, 0]); }
    for (const [y, rr] of [[0.18, 0.775], [0.82, 0.825]]) S.brass.torus(rr, 0.04, '#b88848', [x, LOW + y, z], [Math.PI / 2, 0, 0], TAU, 28, 5);
    S.gloss.cyl(0.72, 0.06, '#8cd4e0', [x, LOW + 0.96, z], [0, 0, 0], 1, 24); dec.blob(x, LOW - 0.65, z, 2.4, 2.4); for (let i = 0; i < 9; i++) b.ball(0.12 + r() * 0.1, WHITE, [x + r() - 0.5, LOW + 1.05, z + r() - 0.5]); }
  stand(g, anim, [30.2, LOW, 30.4], Math.PI, { coat: '#3a78a8', apron: WHITE, hat: WHITE, skin: SKIN[2] }, 'work');
  stand(g, anim, [24.2, LOW, 30.8], Math.PI, { coat: '#e8b848', apron: WHITE, hair: '#b85828' }, 'work');
  stand(g, anim, [32.2, LOW, 22.8], 0, { coat: '#3a78a8', apron: WHITE, skin: SKIN[1] }, 'work');
  // 敷布を引っぱる人
  for (const [x, face, z] of [[27.5, 0, 20.2], [23, 0, 20.2], [18.5, 0, 20.2], [25.3, Math.PI, 24.55], [20.6, Math.PI, 24.55]]) stand(g, anim, [x, LOW, z], face, { coat: '#3a78a8', apron: WHITE, hat: WHITE, skin: SKIN[(x | 0) % 4], h: 1.6 }, 'hold');
  // 干した白い布
  const sheets = [];
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.PlaneGeometry(2.4, 2.6, 24, 6), m = new THREE.Mesh(geo, M('hang', { color: '#ccd6de', map: linen(), roughness: 0.8, side: THREE.DoubleSide }));
    m.position.set(19 + i * 2.8, LOW + 2.2 + (i % 2) * 0.4, 20.2 + (i % 2) * 0.3); g.add(m); sheets.push([geo, i]);
    for (const e of [-0.9, 0.9]) S.wood.box(0.1, 0.24, 0.12, '#d8a860', [m.position.x + e, m.position.y + 1.28, m.position.z + 0.03]);
  }
  anim.push((t) => { for (const [geo, i] of sheets) { const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 2.4 + t * 2 + i) * 0.16 * (1.3 - p.getY(k)) * 0.6 + Math.sin(p.getX(k) * 7 + i) * 0.07); p.needsUpdate = true; geo.computeVertexNormals(); } });
  b.into(g); gold.into(g, goldM()); S.into(g); dec.into(g); wall.into(g, MAT.gloss(), false); floor.into(g, MAT.gloss(), false);
  const puff = T('puff', (c, s) => {
    c.clearRect(0, 0, s, s); const q = rng(61);
    const dab = (x, y, r, a) => { const f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(255,255,255,${a})`); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2); };
    for (let i = 0; i < 70; i++) { const a = q() * TAU, d = Math.sqrt(q()) * s * 0.3; dab(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, s * (0.05 + q() * 0.13), 0.1 + q() * 0.16); }
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) dab(q() * s, q() * s, s * (0.05 + q() * 0.1), 0.6);
    c.globalCompositeOperation = 'destination-in'; dab(s / 2, s / 2, s / 2, 1); c.globalCompositeOperation = 'source-over';
  }, 128);
  const steam = Array.from({ length: 36 }, () => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0, depthWrite: false })); o.userData.fx = true; g.add(o); return o; });
  anim.push((t, w) => steam.forEach((o, i) => {
    const [x, z] = tubs[i % 4], k = (t * 0.16 + i * 0.137) % 1, size = 0.9 + k * 2;
    o.position.set(x + Math.sin(i * 3 + t * 0.6) * (0.2 + k * 0.5), LOW + 1.5 + k * 3.2, z + Math.cos(i * 5) * 0.4); o.scale.set(size, size * 1.15, 1);
    o.material.rotation = i * 2.4 + t * 0.15 * (i % 2 ? 1 : -1);
    // 玉 (と玉の乗る昇降機) に近いほど薄い
    const b = w?.ball, near = b ? clamp((Math.hypot(o.position.x - b.x, o.position.z - b.z) - 1.4) / 3) : 1;
    o.material.opacity = 0.75 * Math.sin(k * Math.PI) * near;
  }));
}

// 廊下の客室。玉が近づくと扉が奥へ開き、寝台と海の窓と灯りのある部屋が見える
// ---- 廊下と吹きぬけの内装 ----
// 古い壁紙。縞と唐草、紙の継ぎ目、日に焼けた濃淡
const paperTex = (name, base, band, ink) => T('paper-' + name, (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) { g.fillStyle = band; g.fillRect(i * 128 + 14, 0, 100, s); g.fillStyle = ink; g.globalAlpha = 0.8; g.fillRect(i * 128 + 6, 0, 4, s); g.fillRect(i * 128 + 118, 0, 4, s); g.globalAlpha = 1; }
  const petal = (x, y, a, L, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.45, -w, L, 0); g.quadraticCurveTo(L * 0.45, w, 0, 0); g.fill(); g.restore(); };
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 3;
  for (let i = 0; i < 4; i++) for (let j = -1; j < 5; j++) {
    const x = i * 128 + 64, y = j * 128 + (i % 2) * 64 + 40; g.globalAlpha = 0.75;
    for (const d of [-1, 1]) { petal(x, y, -Math.PI / 2 + d * 0.75, 34, 11); petal(x, y + 2, -Math.PI / 2 + d * 1.7, 30, 9); petal(x, y + 30, Math.PI / 2 + d * 0.9, 26, 8); g.beginPath(); g.moveTo(x, y + 8); g.bezierCurveTo(x + d * 34, y + 16, x + d * 36, y + 46, x + d * 16, y + 46); g.stroke(); }
    petal(x, y, -Math.PI / 2, 46, 13); g.beginPath(); g.arc(x, y + 8, 6, 0, TAU); g.fill(); g.beginPath(); g.arc(x, y + 62, 5, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  const r = rng(41);
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,20,0,.07)' : 'rgba(255,250,230,.08)'; g.fillRect(r() * s, r() * s, 2, 3 + r() * 6); }
  g.fillStyle = 'rgba(30,16,4,.3)'; g.fillRect(0, 0, 2, s); g.fillStyle = 'rgba(255,248,220,.35)'; g.fillRect(2, 0, 2, s);
});
const paperM = (name, ...c) => K('paperM-' + name, () => new THREE.MeshStandardMaterial({ map: paperTex(name, ...c), bumpMap: paperTex(name, ...c), bumpScale: 0.6, roughness: 0.9 }));
// 壁に貼る紙。模様の大きさが壁の寸法で変わらないように uv を寸法に合わせる
function sheet(w, h, p, ry, unit = 1.7) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / unit, uv.getY(i) * h / unit);
  return g.rotateY(ry).translate(...p);
}
// 部屋番号の真ちゅう札
const numTex = () => T('nums', (g, s) => {
  for (let i = 0; i < 8; i++) {
    const y = i * s / 8, q = g.createLinearGradient(0, y, s, y + s / 8); q.addColorStop(0, '#9a7028'); q.addColorStop(0.45, '#ffe8a8'); q.addColorStop(1, '#a87c30'); g.fillStyle = q; g.fillRect(0, y, s, s / 8);
    g.strokeStyle = '#5a3c10'; g.lineWidth = 6; g.strokeRect(8, y + 6, s - 16, s / 8 - 12);
    g.fillStyle = '#2a1606'; g.font = 'bold 50px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(501 + i), s / 2, y + s / 16 + 2);
  }
}, 512);
function numberPlate(i, p, ry, w = 0.46) {
  const g = new THREE.PlaneGeometry(w, w / 3.2), uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), 1 - (i + 1 - uv.getY(k)) / 8);
  return g.rotateY(ry).translate(...p);
}
const numM = () => K('numM', () => new THREE.MeshStandardMaterial({ map: numTex(), metalness: 0.55, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }));
// 扉の板。x0 から dir の向きへ幅 w。鏡板、取っ手、鍵穴、蝶番
function doorLeaf(S, x0, dir, w) {
  const x = (k) => x0 + dir * w * k;
  S.lacquer.rbox(w - 0.02, 2.5, 0.09, '#2c7078', [x(0.5), 1.25, 0], undefined, 0.02);
  const field = (cx, cy, pw, ph, z) => {
    for (const d of [-1, 1]) S.lacquer.rbox(pw, 0.07, 0.05, '#5aa4a6', [cx, cy + d * ph / 2, z], undefined, 0.025).rbox(0.07, ph, 0.05, '#4a9498', [cx + d * pw / 2, cy, z], undefined, 0.025);
    S.lacquer.rbox(pw - 0.2, ph - 0.2, 0.05, '#35808a', [cx, cy, z * 0.9], undefined, 0.025);
  };
  for (const e of [-1, 1]) {
    field(x(0.5), 1.78, w * 0.68, 0.96, e * 0.052); field(x(0.5), 0.62, w * 0.68, 0.78, e * 0.052);
    const kx = x(1) - dir * 0.14;
    S.brass.rbox(0.09, 0.32, 0.03, '#e0ac48', [kx, 1.12, e * 0.055]).ball(0.062, '#f0c468', [kx, 1.2, e * 0.13], [1, 1, 0.8]).cyl(0.02, 0.09, '#d8a848', [kx, 1.2, e * 0.08], [Math.PI / 2, 0, 0]);
    S.lacquer.cyl(0.018, 0.012, '#140c08', [kx, 1.05, e * 0.072], [Math.PI / 2, 0, 0]).box(0.014, 0.05, 0.012, '#140c08', [kx, 1.02, e * 0.072]);
  }
  for (const y of [0.35, 1.25, 2.2]) S.brass.cyl(0.035, 0.2, '#d8a848', [x0 + dir * 0.02, y, 0.05], [0, 0, 0], 1, 8).ball(0.035, '#e8bc58', [x0 + dir * 0.02, y + 0.12, 0.05], [1, 1, 1], undefined, 8);
}
const warm = new THREE.Color(), lampHot = lin('#fff2c0'), lampLow = lin('#f0a048');
const shadeGeo = (r0, r1, h) => tint(new THREE.CylinderGeometry(r0, r1, h, 12, 3, true), (x, y) => warm.copy(lampHot).lerp(lampLow, clamp(Math.abs(y / h + 0.1) * 1.4)));
// 壁の灯り。真ちゅうの腕と布の笠。光の溜まりを壁と床に置く
function sconce(S, dec, p, ry, floorY) {
  const n = [Math.sin(ry), 0, Math.cos(ry)], at = (e, y) => [p[0] + n[0] * e, p[1] + y, p[2] + n[2] * e];
  S.brass.rbox(0.14, 0.34, 0.05, '#e0ac48', at(0.02, -0.14), [0, ry, 0]).tube([at(0.04, -0.2), at(0.16, -0.24), at(0.21, -0.1)], 0.022, '#d8a848', 8, 6).cyl(0.06, 0.03, '#e8b850', at(0.21, -0.09));
  S.lit.add(shadeGeo(0.09, 0.17, 0.22), null, at(0.21, 0.04));
  S.lit.ball(0.05, '#fff8dc', at(0.21, 0.02), [1, 1, 1], undefined, 8);
  dec.wall(...at(0.045, 0.05), ry, 1.9, 2.3, '#ffb050', 0.62);
  if (floorY !== undefined) dec.pool(p[0] + n[0] * 0.8, floorY, p[2] + n[2] * 0.8, 2.6, 2.6, '#ffb860', 0.42);
}

function corridor(g, anim, r, ball) {
  const S = sets(), dec = decals(), wins = [], Y = HALL, doors = [], nums = [];
  // [扉の中心 x, z, 向き]。向きは廊下を向く回転。先の 3 つだけが開く
  const AT = [[12, 17.9, 0], [8.9, 17.9, 0], [3.9, 12.4, Math.PI / 2], [3.9, 16, Math.PI / 2], [3.9, 8.4, Math.PI / 2]];
  // [掛け布の色, 中の人, 壁紙の地・縞・模様]
  const ROOMS = [['#c84838', 'violin', ['#e8b85c', '#f4cc78', '#a8641c']], ['#2f7f86', 'balloons', ['#e0909c', '#eeaab2', '#963c58']], ['#2c5a8c', 'dog', ['#7ca8c8', '#96bcd6', '#2c5478']]];
  AT.forEach(([x, z, ry], i) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, y, e) => [x + a * c + e * s, Y + y, z - a * s + e * c], rot = [0, ry, 0];
    const open = i < ROOMS.length;
    // 扉の枠。濃い木の柱に真ちゅうの輪、上はアーチ
    for (const a of [-1.12, 1.12]) {
      S.wood.rbox(0.18, 2.7, 0.22, '#7a4626', at(a, 1.35, 0), rot, 0.05).rbox(0.26, 0.24, 0.3, '#5c2e16', at(a, 0.12, 0), rot);
      for (const y of [0.28, 2.5, 2.66]) S.brass.rbox(0.23, 0.06, 0.27, '#e8b450', at(a, y, 0), rot, 0.02);
      for (const d of [-0.04, 0.04]) S.brass.box(0.018, 2.1, 0.012, '#e0ac48', at(a + d, 1.4, 0.115), rot);
    }
    S.brass.add(new THREE.TorusGeometry(1.12, 0.085, 7, 28, Math.PI), '#f0bc54', at(0, 2.69, 0), rot);
    S.wood.add(new THREE.TorusGeometry(0.98, 0.07, 5, 24, Math.PI), '#7a4626', at(0, 2.69, 0), rot);
    for (let k = 1; k < 8; k++) S.brass.ball(0.035, '#ffd070', at(Math.cos(k / 8 * Math.PI) * 1.05, 2.69 + Math.sin(k / 8 * Math.PI) * 1.05, 0.06), [1, 1, 1], undefined, 8);
    S.brass.rbox(0.2, 0.3, 0.24, '#f0bc54', at(0, 3.8, 0), rot);
    if (open) S.wood.rbox(0.66, 0.24, 0.08, '#5c2e16', at(0, 3.5, 0), rot);
    nums.push(numberPlate(i, open ? at(0, 3.5, 0.06) : at(0.5, 2.3, 0.1), ry, open ? 0.56 : 0.4));
    sconce(S, dec, at(1.12, 2.0, 0.11), ry, Y + 0.02);
    lamp(...at(1.0, 2.0, 0.85), '#ffac50', 7, 7);
    if (open) {
      const [quilt, kind, [base, band, ink]] = ROOMS[i];
      windowLight(g, 1.7, 3.6, at(0.3, 0.05, 2.0), ry, '#ffd088', 0.42);
      // カメラ側の壁は低くして中をのぞけるようにする
      const near = ry ? -1 : 1;
      S.wood.box(2.7, 0.16, 2.7, '#b47c44', at(0, -0.05, -1.35), rot);
      for (let a = -1.08; a < 1.2; a += 0.27) S.wood.box(0.012, 0.004, 2.65, '#4a2810', at(a, 0.032, -1.35), rot);
      S.velvet.rbox(1.6, 0.05, 1.6, quilt, at(0.3 * near, 0.05, -1.1), rot, 0.02);
      for (const [w, d, a, e] of [[1.4, 0.05, 0, -0.68], [1.4, 0.05, 0, 0.68], [0.05, 1.4, -0.68, 0], [0.05, 1.4, 0.68, 0]]) S.cloth.box(w, 0.012, d, '#f0d494', at(0.3 * near + a, 0.076, -1.1 + e), rot);
      S.plaster.box(2.7, 3, 0.14, band, at(0, 1.5, -2.7), rot).box(0.14, 3, 2.7, band, at(-1.35 * near, 1.5, -1.35), rot).box(0.14, 0.55, 2.7, band, at(1.35 * near, 0.27, -1.35), rot);
      const list = [sheet(2.56, 3, at(0, 1.5, -2.625), ry), sheet(2.62, 3, at(-1.276 * near, 1.5, -1.31), ry + near * Math.PI / 2)];
      g.add(new THREE.Mesh(mergeGeometries(list), paperM('room' + i, base, band, ink)));
      // 腰板、回り縁、壁の上の笠木、切り口を隠す柱
      S.wood.box(2.6, 0.9, 0.05, '#8a5028', at(0, 0.45, -2.6), rot).rbox(2.62, 0.08, 0.1, '#5c2e16', at(0, 0.93, -2.58), rot, 0.02).box(0.05, 0.9, 2.62, '#8a5028', at(-1.255 * near, 0.45, -1.31), rot).rbox(0.1, 0.08, 2.62, '#5c2e16', at(-1.235 * near, 0.93, -1.31), rot, 0.02);
      for (let k = 0; k < 4; k++) S.wood.rbox(0.5, 0.56, 0.03, '#a46434', at(-0.93 + k * 0.62, 0.45, -2.57), rot, 0.012).rbox(0.03, 0.56, 0.5, '#a46434', at(-1.225 * near, 0.45, -2.25 + k * 0.62), rot, 0.012);
      S.plaster.rbox(2.64, 0.16, 0.16, CREAM, at(0, 2.9, -2.57), rot, 0.05).rbox(0.16, 0.16, 2.64, CREAM, at(-1.22 * near, 2.9, -1.31), rot, 0.05);
      S.wood.rbox(2.86, 0.09, 0.24, '#7a4626', at(0, 3.03, -2.7), rot).rbox(0.24, 0.09, 2.76, '#7a4626', at(-1.35 * near, 3.03, -1.35), rot).rbox(0.24, 0.09, 2.76, '#7a4626', at(1.35 * near, 0.58, -1.35), rot);
      S.wood.rbox(0.25, 3.08, 0.22, '#7a4626', at(-1.35 * near, 1.54, -0.04), rot, 0.05).rbox(0.25, 0.64, 0.22, '#7a4626', at(1.35 * near, 0.32, -0.04), rot, 0.05);
      S.brass.ball(0.1, '#f0bc54', at(-1.35 * near, 3.14, -0.04), [1, 0.9, 1]).ball(0.08, '#f0bc54', at(1.35 * near, 0.69, -0.04), [1, 0.9, 1]);
      // 海の見える窓。白い枠と桟、ひだのあるカーテン
      wins.push(pane(1.1, 2.1, ...at(0.55 * near, 1.75, -2.6), ry));
      for (const d of [-0.58, 0.58]) S.lacquer.rbox(0.09, 2.1, 0.09, WHITE, at(0.55 * near + d, 1.72, -2.56), rot, 0.02);
      S.lacquer.rbox(1.34, 0.09, 0.2, WHITE, at(0.55 * near, 0.68, -2.54), rot, 0.02).box(1.1, 0.035, 0.03, WHITE, at(0.55 * near, 1.5, -2.58), rot).box(0.035, 1.9, 0.03, WHITE, at(0.55 * near, 1.66, -2.58), rot);
      S.brass.cyl(0.022, 1.66, '#f0bc54', at(0.55 * near, 2.84, -2.45), [0, ry, Math.PI / 2], 1, 8);
      for (const d of [-1, 1]) {
        for (let k = 0; k < 3; k++) { const a = 0.55 * near + d * (0.56 + k * 0.1), tie = a + d * 0.1; S.velvet.tube([at(a, 2.82, -2.46), at(a - d * 0.06, 1.9, -2.44 + (k % 2) * 0.04), at(tie - d * k * 0.07, 1.38, -2.45), at(a + d * 0.02, 0.72, -2.45)], (t) => 0.075 - 0.025 * Math.exp(-((t - 0.66) ** 2) / 0.012), quilt, 20, 8); }
        S.brass.rbox(0.3, 0.07, 0.12, '#f8c860', at(0.55 * near + d * 0.68, 1.38, -2.43), rot, 0.03);
      }
      // 寝台。真ちゅうの枠と、ふくらんだ布団
      const bx = -0.22 * near;
      S.wood.rbox(1.14, 0.3, 1.94, '#7a4626', at(bx, 0.22, -1.6), rot, 0.06);
      S.cloth.rbox(1.06, 0.24, 1.82, WHITE, at(bx, 0.48, -1.6), rot, 0.1).rbox(0.5, 0.17, 0.34, WHITE, at(bx - 0.27, 0.68, -2.24), [0, ry + 0.12, 0], 0.08).rbox(0.5, 0.17, 0.34, '#fff4e4', at(bx + 0.26, 0.68, -2.24), [0, ry - 0.08, 0], 0.08).rbox(1.14, 0.06, 0.2, WHITE, at(bx, 0.73, -1.76), rot, 0.03);
      S.velvet.rbox(1.16, 0.2, 1.14, quilt, at(bx, 0.62, -1.22), rot, 0.09);
      for (let k = 0; k < 9; k++) S.brass.cyl(0.018, k % 4 ? 0.74 : 1.02, '#f0bc54', at(bx - 0.56 + k * 0.14, k % 4 ? 0.8 : 0.86, -2.52), [0, 0, 0], 1, 8);
      S.brass.tube([at(bx - 0.56, 1.14, -2.52), at(bx, 1.4, -2.52), at(bx + 0.56, 1.14, -2.52)], 0.032, '#f8c860', 16, 8);
      for (const d of [-0.56, 0, 0.56]) S.brass.ball(0.065, '#f8c860', at(bx + d, d ? 1.4 : 1.45, -2.52), [1, 1, 1], undefined, 12);
      // 枕もとの灯り
      const lx = 0.82 * near;
      S.wood.rbox(0.4, 0.6, 0.4, '#8a5028', at(lx, 0.3, -2.36), rot, 0.05).box(0.3, 0.012, 0.01, '#3a1c0c', at(lx, 0.34, -2.155), rot); S.brass.ball(0.03, '#f8c860', at(lx, 0.45, -2.15), [1, 1, 1], undefined, 8);
      S.brass.lathe([[0.001, 0], [0.13, 0.01], [0.05, 0.08], [0.028, 0.2], [0.06, 0.3], [0.02, 0.5]], '#f0bc54', at(lx, 0.6, -2.36), undefined, 16);
      S.lit.add(shadeGeo(0.14, 0.27, 0.32), null, at(lx, 1.17, -2.36));
      dec.wall(...at(lx, 1.2, -2.55), ry, 1.7, 1.9, '#ffb050', 0.55); dec.pool(...at(lx - 0.2 * near, 0.085, -1.9), 1.8, 1.8, '#ffb860', 0.4);
      // 壁の小さな額
      S.brass.rbox(0.56, 0.44, 0.04, '#e8b450', at(-0.55 * near, 2.05, -2.59), rot, 0.02); S.cloth.box(0.44, 0.32, 0.01, '#a8d4e0', at(-0.55 * near, 2.05, -2.565), rot).box(0.44, 0.13, 0.012, '#2f7f86', at(-0.55 * near, 1.955, -2.564), rot);
      dec.blob(...at(bx, 0.09, -1.55), 1.7, 2.4, ry); dec.blob(...at(lx, 0.09, -2.3), 0.8, 0.8);
      if (kind === 'violin') {
        stand(g, anim, at(0.55 * near, 0, -0.9), ry, { coat: NAVY, child: true, h: 1.45 }, 'play'); dec.blob(...at(0.55 * near, 0.09, -0.9), 0.9, 0.9);
        S.lacquer.ball(0.18, '#b8642c', at(0.55 * near - 0.2, 1.05, -0.55), [1, 0.55, 1.5], undefined, 24).cyl(0.02, 0.8, '#4a2c1c', at(0.55 * near + 0.1, 1.1, -0.5), [0, ry, 1.25]);
        for (let k = 0; k < 3; k++) { const n = new Bake().ball(0.09, NAVY, [0, 0, 0], [1.3, 1, 1]).box(0.03, 0.3, 0.03, NAVY, [0.1, 0.15, 0]).mesh(MAT.gloss(), false); g.add(n); anim.push((t) => { const q = (t * 0.4 + k / 3) % 1; n.position.set(...at(-0.4 + k * 0.4 + Math.sin(q * 6) * 0.2, 1.4 + q * 1.3, -1.4)); n.scale.setScalar(Math.sin(q * Math.PI)); }); }
      } else if (kind === 'balloons') {
        for (let k = 0; k < 5; k++) { const q = new Bake().ball(0.22, ['#e84850', '#ffd040', '#48a0e0', '#60c070', '#ffffff'][k], [0, 0, 0], [1, 1.2, 1], undefined, 20).ball(0.035, '#888888', [0, -0.27, 0]).cyl(0.006, 0.7, '#666666', [0, -0.6, 0]).mesh(MAT.gloss(), false); g.add(q); const base2 = at(-0.8 * near + (k % 3) * 0.4 * near, 1.9 + (k % 2) * 0.45, -1.9 + (k % 3) * 0.2); anim.push((t) => { q.position.set(base2[0], base2[1] + Math.sin(t * 1.6 + k) * 0.1, base2[2]); }); }
        stand(g, anim, at(0.55 * near, 0, -1.0), ry, { coat: '#60c070', child: true, h: 1.2, hair: '#c88838' }, 'wave'); dec.blob(...at(0.55 * near, 0.09, -1.0), 0.8, 0.8);
      } else {
        const dog = new Bake().ball(0.3, '#c8884c', [0, 0, 0], [1.4, 0.8, 1], undefined, 24).ball(0.22, '#c8884c', [0.42, 0.04, 0.08], [1, 1, 1], undefined, 20).ball(0.1, WHITE, [0.6, -0.02, 0.16]).ball(0.045, '#201810', [0.69, 0.01, 0.18]).ball(0.11, '#8a5428', [0.36, 0.14, 0.24], [0.8, 1.6, 0.5]).ball(0.1, '#8a5428', [-0.46, 0, 0.12], [1.6, 0.7, 0.7]).box(0.1, 0.02, 0.02, '#201810', [0.52, 0.09, 0.27]).mesh(MAT.velvet(), false);
        dog.position.set(...at(bx, 0.98, -1.2)); dog.rotation.y = ry; g.add(dog); anim.push((t) => { dog.scale.set(1, 1 + Math.sin(t * 2) * 0.07, 1); });
      }
    }
    for (const side of open ? [ry ? 1 : -1] : [-1, 1]) {
      const L = sets(), m = new THREE.Group(); m.rotation.y = ry;
      if (!open) { doorLeaf(L, side, -side, 1.0); m.position.set(...at(0, 0, -0.03)); }
      else { doorLeaf(L, 0, -side, 2.0); m.position.set(...at(side * 1.0, 0, -0.05)); doors.push([m, ry, side, x, z, { k: 0 }]); }
      L.into(m, false); g.add(m);
    }
  });
  anim.push((t, w) => { for (const [h, ry, side, x, z, st] of doors) { const near = Math.hypot(w.ball.x - x, w.ball.z - z) < 6.5 && Math.abs(w.ball.y - Y) < 3 ? 1 : 0; st.k += (near - st.k) * 0.06; h.rotation.y = ry - side * st.k * 1.57; } });
  // 廊下の床下の飾り。刳り形と真ちゅうの持ち送り
  for (let x = 4; x < 15; x++) { S.plaster.rbox(0.9, 0.5, 4, CREAM, [x + 0.5, Y - 0.6, 20]).rbox(1.02, 0.12, 4.1, CREAM, [x + 0.5, Y - 0.34, 20], undefined, 0.04); S.brass.dome(0.4, '#e0ac48', [x + 0.5, Y - 0.85, 22], [1, 1, 0.38], [Math.PI, 0, 0]); }
  for (let z = 6; z < 18; z++) { S.plaster.rbox(4, 0.5, 0.9, CREAM, [6, Y - 0.6, z + 0.5]).rbox(4.1, 0.12, 1.02, CREAM, [6, Y - 0.34, z + 0.5], undefined, 0.04); S.brass.dome(0.4, '#e0ac48', [8, Y - 0.85, z + 0.5], [0.38, 1, 1], [Math.PI, 0, 0]); }
  S.into(g); dec.into(g);
  g.add(new THREE.Mesh(mergeGeometries(wins), winM()), new THREE.Mesh(mergeGeometries(nums), numM()));
}

// 海側の外壁。縞の日よけの下の窓と、夕立
function facade(g, anim, r) {
  const b = new Bake(), gold = new Bake(), S = sets(), dec = decals(), wins = [[], []], tone = rng(9);
  for (let y = 6; y < 17; y += 3.4) {
    let i = 0;
    for (let z = -7.4; z < 3; z += 2.6, i++) {
      const on = (z + y) % 3 < 1.5, wy = y + 1.2;
      wins[on ? 0 : 1].push(pane(1.3, 1.95, -0.66, wy, z, Math.PI / 2));
      if (on) dec.wall(-0.4, wy, z, Math.PI / 2, 2.8, 3.2, '#ffa448', 0.3);
      for (const k of [-0.7, 0.7]) S.marble.box(0.34, 2.05, 0.14, '#f4eedc', [-0.55, wy, z + k]);
      S.lacquer.box(0.1, 1.95, 0.07, '#efe8d8', [-0.6, wy, z]).box(0.1, 0.07, 1.3, '#efe8d8', [-0.6, wy + 0.3, z]);
      S.marble.box(0.62, 0.16, 1.75, '#fbf4e4', [-0.4, y + 0.15, z]).box(0.34, 0.2, 1.75, '#fbf4e4', [-0.55, y + 2.3, z]).box(0.4, 0.36, 0.22, '#e8d8b4', [-0.48, y + 2.5, z]);
      S.lacquer.box(0.5, 0.12, 1.6, TEAL, [-0.3, y + 0.02, z]);
      gold.add(new THREE.TorusGeometry(0.72, 0.05, 4, 12, Math.PI), GOLD, [-0.44, y + 2.42, z], [0, Math.PI / 2, 0], [1, 0.45, 1]);
      // 鉄の手すりと花の箱
      if ((i + (y | 0)) % 2) { gold.box(0.05, 0.05, 1.6, GOLD, [-0.12, y + 0.72, z]); for (let k = -0.75; k <= 0.76; k += 0.25) S.lacquer.box(0.035, 0.6, 0.035, '#28464c', [-0.12, y + 0.42, z + k]); }
      else { S.wood.box(0.24, 0.22, 1.2, '#8a4a28', [-0.2, y + 0.35, z]); for (let k = -0.5; k <= 0.5; k += 0.2) S.leaf.ball(0.13, tone() < 0.5 ? '#c84850' : '#4a8c4c', [-0.18, y + 0.52, z + k], [1, 0.8, 1], undefined, 6); }
    }
    S.lacquer.box(0.5, 0.2, 12.6, TEAL, [-0.55, y - 0.4, -2.5]); S.marble.box(0.62, 0.12, 12.7, '#fbf4e4', [-0.53, y - 0.22, -2.5]);
  }
  for (let z = -8.7; z <= 3.7; z += 2.6) { S.marble.box(0.6, 13.6, 0.46, '#e8dcc0', [-0.75, 12, z]); for (const y of [5.6, 9, 12.4, 15.8]) S.marble.box(0.72, 0.3, 0.62, '#fbf4e4', [-0.72, y, z]); }
  S.plaster.add(tint(new THREE.BoxGeometry(0.4, 14, 12.4, 1, 6, 1), (x, y) => warm.copy(lin('#e8e2d0')).lerp(lin('#7c8894'), clamp(0.5 - y / 14))), null, [-0.9, 12, -2.5]);
  // 銅の雨どい
  S.brass.cyl(0.11, 14, '#b06844', [-0.4, 12, 3.9], [0, 0, 0], 1, 8);
  for (const [i, list] of wins.entries()) { const o = new THREE.Mesh(mergeGeometries(list), i ? paneM() : litRoomM()); o.userData.fx = true; g.add(o); }
  stand(g, anim, [0.1, BALC - 0.1, 2], Math.PI / 2, { coat: NAVY, apron: WHITE, h: 1.5 }, 'wave');
  stand(g, anim, [5.6, AWN - 0.4, -11], -Math.PI / 2, { coat: '#e8c030', hat: '#e8c030', skin: SKIN[2], h: 1.5 }, 'wave');
  b.box(1.4, 0.3, 1.8, WOOD, [5.8, AWN - 0.55, -11]);
  for (const [z0, z1, h0, h1] of [[-1.2, 3.2, 16.5, BALC], [-5.2, -0.8, 15, 15.8], [-9.2, -4.6, AWN, 14.3]]) {
    for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9, z = z0 + k * (z1 - z0), y = h0 + k * (h1 - h0) - 0.12; const c = i % 2 ? '#fbf6e8' : TEAL; b.box(0.05, 0.3, (z1 - z0) / 9, c, [5.03, y - 0.1, z]); b.add(G.half, c, [5.03, y - 0.25, z], [0, 0, Math.PI], [0.05, (z1 - z0) / 18, (z1 - z0) / 18]); }
  }
  b.into(g); gold.into(g, goldM(), false); S.into(g); dec.into(g);
  const n = 500, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.6, 0.012), new THREE.MeshBasicMaterial({ color: '#d8ecf8', transparent: true, opacity: 0.55, depthWrite: false }), n), o = new THREE.Object3D(); rain.userData.fx = true; rain.frustumCulled = false; g.add(rain);
  const p = Array.from({ length: n }, () => [r() * 24 - 8, r(), r() * 26 - 16]);
  anim.push((t, w) => { rain.visible = w.ball.y > 11 && w.ball.y < 21 && w.ball.z < 6 && w.ball.x < 9; if (!rain.visible) return; p.forEach(([x, k, z], i) => { o.position.set(x - (k + t * 1.1) % 1, 26 - ((k + t * 1.1) % 1) * 18, z); o.rotation.z = -0.12; o.updateMatrix(); rain.setMatrixAt(i, o.matrix); }); rain.instanceMatrix.needsUpdate = true; });
}

// 窓の中の絵。明かりの下がった部屋とカーテン。人影のある部屋と無い部屋
const roomTex = (who) => T('room' + who, (g, s) => {
  const q = g.createRadialGradient(s * 0.5, s * 0.36, s * 0.04, s * 0.5, s * 0.5, s * 0.75); q.addColorStop(0, '#ffffff'); q.addColorStop(0.4, '#e4d2b4'); q.addColorStop(1, '#7a5c48'); g.fillStyle = q; g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(90,50,40,.55)'; g.fillRect(0, s * 0.72, s, s * 0.28);
  g.strokeStyle = '#6a4a38'; g.lineWidth = 3; g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s * 0.24); g.stroke();
  g.fillStyle = '#fff8d8'; g.beginPath(); g.arc(s / 2, s * 0.3, s * 0.09, Math.PI, 0); g.fill();
  if (who) { g.fillStyle = '#4a302c'; g.beginPath(); g.arc(s * 0.62, s * 0.56, s * 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(s * 0.62, s * 0.84, s * 0.17, s * 0.2, 0, 0, 7); g.fill(); }
  for (const [x, dir] of [[0, 1], [s, -1]]) for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#c8745c' : '#a85448'; g.beginPath(); g.moveTo(x + dir * i * s * 0.055, 0); g.quadraticCurveTo(x + dir * (i + 1.4) * s * 0.075, s * 0.45, x + dir * (i + 0.4) * s * 0.05, s); g.lineTo(x + dir * i * s * 0.03, s); g.fill(); }
}, 256);
// 縦に色が移る壁
function shaded(w, h, d, low, high) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 24, 1), a = lin(low), b = lin(high), c = new THREE.Color();
  return tint(kiji.edge(g), (x, y) => c.copy(a).lerp(b, smooth(h / 2 - 22, h / 2, y)));
}
// 屋上の庭と、背後のホテルの棟。着くと窓が下の段から灯る
function rooftop(g, anim, r) {
  const S = sets(), dec = decals(), deck = V3(-6.5, ROOF, -10.5);
  S.plaster.box(11.2, 1, 9.2, CREAM, [-6.5, ROOF - 0.56, -10.5]).box(11.4, 0.3, 9.4, TEAL, [-6.5, ROOF - 1.2, -10.5]).add(shaded(10, 18, 8, '#8c8ca8', '#e8dcc8'), null, [-7, ROOF - 10.3, -11]);
  for (let x = -11.6; x <= -1.4; x += 0.6) S.plaster.box(0.26, 0.3, 0.3, CREAM, [x, ROOF - 1.5, -6]);
  for (let z = -14.8; z <= -6.2; z += 0.6) S.plaster.box(0.3, 0.3, 0.26, CREAM, [-1.1, ROOF - 1.5, z]);
  // 屋上の下の塔。窓と胴蛇腹
  const tw = [[], []];
  for (let j = 0; j < 5; j++) {
    const y = ROOF - 3.9 - j * 3.2;
    S.marble.box(10.3, 0.2, 8.3, '#efe4cc', [-7, y - 1.35, -11]);
    for (let i = 0; i < 5; i++) {
      const face = i < 3 ? [-10 + i * 3, -6.96, 0] : [-1.96, -13 + (i - 3) * 3.4, Math.PI / 2], [x, z, ry] = face;
      tw[(i * 2 + j * 3) % 5 < 2 ? 0 : 1].push(pane(1.1, 1.7, x, y, z, ry));
      const fr = (w, h, a, dy) => S.marble.box(w, h, 0.16, '#fbf4e4', [x + Math.cos(ry) * a, y + dy, z - Math.sin(ry) * a], [0, ry, 0]);
      fr(1.5, 0.18, 0, -0.94); fr(1.36, 0.14, 0, 0.92); fr(0.12, 1.8, -0.61, 0); fr(0.12, 1.8, 0.61, 0); fr(0.06, 1.7, 0, 0);
    }
  }
  for (const [i, list] of tw.entries()) { const m = new THREE.Mesh(mergeGeometries(list), i ? paneM() : litRoomM()); m.userData.fx = true; g.add(m); }
  // 植え込み。木の箱に、葉の重なりと花
  const leaf = geo('leaf', () => new THREE.IcosahedronGeometry(1, 0));
  for (const [x, z] of [[-3, -14.2], [-6, -14.4], [-11.2, -7], [-8.6, -6.6], [-11.4, -13.6]]) {
    S.wood.rbox(1.34, 0.46, 0.62, '#b86a44', [x, ROOF + 0.23, z]).rbox(1.46, 0.09, 0.74, '#d8925c', [x, ROOF + 0.48, z]);
    for (const a of [-0.55, 0, 0.55]) S.brass.box(0.07, 0.4, 0.03, '#d8a848', [x + a, ROOF + 0.22, z + 0.32]);
    for (let i = 0; i < 110; i++) { const a = r() * TAU, k = Math.sqrt(r()), y = 0.55 + (1 - k * k) * 0.34 * r(); S.leaf.add(leaf, ['#3f7a48', '#58a060', '#2f6440', '#74b068'][i % 4], [x + Math.cos(a) * k * 0.66, ROOF + y, z + Math.sin(a) * k * 0.32], [r() * 3, r() * 3, r() * 3], [0.13, 0.03, 0.075]); }
    for (let i = 0; i < 11; i++) {
      const fx = x - 0.56 + i * 0.112 + (r() - 0.5) * 0.08, fy = ROOF + 0.72 + r() * 0.24, fz = z + r() * 0.4 - 0.2, col = ['#ff6a8a', '#fbf4ea', '#ffc840', '#f07848'][(i * 3 + (x | 0) & 3) % 4];
      for (let p = 0; p < 6; p++) S.leaf.add(leaf, col, [fx + Math.cos(p / 6 * TAU) * 0.065, fy, fz + Math.sin(p / 6 * TAU) * 0.065], [0, -p / 6 * TAU, 0.3], [0.065, 0.022, 0.042]);
      S.skin.ball(0.035, '#ffd860', [fx, fy + 0.015, fz], [1, 0.7, 1], undefined, 6);
    }
    dec.blob(x, ROOF + 0.012, z, 2.1, 1.3);
  }
  palm(S.wood, -11.3, ROOF, -13.8, 1.3, r); palm(S.wood, -1.8, ROOF, -14.3, 1.1, r);
  // 提灯の綱。両端の柱から垂らした綱に、紙の提灯を下げる
  const rope = (k) => V3(-1.3 - k * 10.4, ROOF + 3.1 - Math.sin(k * Math.PI) * 0.7, -14.5 - Math.sin(k * 2) * 0.4);
  S.cloth.tube(Array.from({ length: 13 }, (_, i) => rope(i / 12)), 0.02, '#3a2a28', 48, 5);
  for (const k of [0, 1]) { const q = rope(k); S.brass.cyl(0.06, q.y - ROOF, '#d8a848', [q.x, (q.y + ROOF) / 2, q.z]).ball(0.13, '#e8b850', [q.x, q.y + 0.08, q.z]).cyl(0.2, 0.1, '#d8a848', [q.x, ROOF + 0.05, q.z]); }
  const paper = [[0.05, -0.27], [0.15, -0.23], [0.22, -0.11], [0.235, 0], [0.22, 0.11], [0.15, 0.23], [0.05, 0.27]];
  for (let i = 0; i < 11; i++) {
    const q = rope((i + 0.6) / 11.2), y = q.y - 0.42, col = ['#ffc860', '#ff7a58', '#8ad8d0'][i % 3];
    S.cloth.cyl(0.008, 0.16, '#3a2a28', [q.x, q.y - 0.08, q.z], [0, 0, 0], 1, 4);
    const body = new THREE.LatheGeometry(paper.map(([a, b]) => new THREE.Vector2(a, b)), 20);
    const c0 = lin(col), hot = lin('#fff4cc'), c = new THREE.Color();
    S.lit.add(tint(body, (x, yy, z) => c.copy(hot).lerp(c0, clamp(Math.abs(yy) * 5 + 0.15)).multiplyScalar(1 - 0.18 * (Math.sin(Math.atan2(z, x) * 10) > 0.6))), null, [q.x, y, q.z]);
    for (const h of [-0.29, 0.29]) S.lacquer.cyl(0.1, 0.06, '#2a1c1c', [q.x, y + h, q.z], [0, 0, 0], 1, 14);
    S.brass.cyl(0.015, 0.2, '#ffd070', [q.x, y - 0.42, q.z], [0, 0, 0], 2.4, 6);
    dec.wall(q.x + 0.15, y, q.z + 0.15, Math.PI / 4, 1.7, 1.7, col, 0.55);
    if (i % 2) dec.pool(q.x, ROOF + 0.02, q.z + 0.9, 2.6, 2.6, col, 0.3);
  }
  // 屋上を温める灯り
  lamp(-3.6, ROOF + 2.6, -12.6, '#ffb060', 14, 10); lamp(-10.4, ROOF + 2.6, -12.6, '#ff9860', 9, 9);
  lamp(-6.4, ROOF + 3.4, -8.2, '#ffc888', 16, 11); lamp(-11, ROOF + 4, -12.8, '#80a0ff', 14, 9);
  S.into(g);
  // 芝の葉。道の外まではみ出さない
  const blade = new THREE.ConeGeometry(0.016, 0.13, 3, 1, true).translate(0, 0.065, 0), grassM = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const n = 3600, tuft = new THREE.InstancedMesh(blade, grassM, n), o = new THREE.Object3D(), gc = new THREE.Color();
  for (let i = 0; i < n; i++) { o.position.set(-11.9 + r() * 10.8, ROOF, -14.9 + r() * 8.8); o.rotation.set((r() - 0.5) * 0.9, r() * TAU, (r() - 0.5) * 0.9); o.scale.setScalar(0.6 + r() * 0.7); o.updateMatrix(); tuft.setMatrixAt(i, o.matrix); tuft.setColorAt(i, gc.set(['#5aa850', '#468c42', '#78b858', '#3c7c44'][(r() * 4) | 0])); }
  tuft.userData.fx = true; tuft.receiveShadow = true; g.add(tuft);

  // ---- 背後の棟。軒と付け柱のある壁に、奥まった窓 ----
  const wins = [], wall = sets(), frame = new Bake(), halo = decals(), turn = Math.PI / 4;
  frame.box(1.08, 0.13, 0.22, '#f0e4cc', [0, 0.82, 0.06]).box(1.2, 0.12, 0.34, '#f0e4cc', [0, -0.8, 0.1]).box(0.11, 1.52, 0.18, '#f0e4cc', [-0.485, 0, 0.05]).box(0.11, 1.52, 0.18, '#f0e4cc', [0.485, 0, 0.05])
    .box(0.05, 1.5, 0.05, '#c8b498', [0, 0, 0.04]).box(0.9, 0.05, 0.05, '#c8b498', [0, 0.26, 0.04]).add(new THREE.TorusGeometry(0.48, 0.07, 4, 12, Math.PI), '#e8d8b8', [0, 0.9, 0.07], [0, 0, 0], [1, 0.55, 1]);
  const wing = (x, z, w, top, low, high) => {
    const at = (a, y, e = 0) => [x + a * 0.707 + e * 0.707, y, z - a * 0.707 + e * 0.707], rot = [0, turn, 0];
    wall.plaster.add(shaded(w, top - SEA, 1.2, low, high), null, at(0, (top + SEA) / 2), rot);
    for (const a of [-w / 2 + 0.16, w / 2 - 0.16]) wall.plaster.box(0.34, top - 6, 0.28, high, at(a, (top + 6) / 2, 0.6), rot);
    for (let y = top - 0.5; y > 1; y -= 4.8) wall.plaster.box(w + 0.3, 0.24, 0.55, '#f0e4cc', at(0, y, 0.6), rot).box(w + 0.1, 0.1, 0.4, '#b89878', at(0, y - 0.18, 0.6), rot);
    wall.plaster.box(w + 0.7, 0.4, 1.9, '#f4e8d0', at(0, top + 0.1), rot);
    for (let a = -w / 2 + 0.3; a <= w / 2 - 0.2; a += 0.42) wall.plaster.cyl(0.08, 0.5, '#e8dcc4', at(a, top + 0.55, 0.85), rot, 0.7, 6);
    wall.plaster.box(w + 0.5, 0.12, 0.3, '#f4e8d0', at(0, top + 0.86, 0.85), rot);
    wall.lacquer.add(new THREE.SphereGeometry(1, 20, 7, 0, TAU, 0, Math.PI / 2), TEAL, at(0, top + 0.3), rot, [w * 0.22, 2.6, 1.6]);
    for (let i = 0; i < 4; i++) wall.brass.add(new THREE.TorusGeometry(1, 0.025, 3, 14, Math.PI), '#d8a848', at(0, top + 0.3), [0, turn + i * Math.PI / 4, 0], [i === 0 ? w * 0.222 : i === 2 ? 1.62 : w * 0.17, 2.62, 1]);
    wall.brass.cyl(0.06, 1, GOLD, at(0, top + 3.3)).ball(0.3, GOLD, at(0, top + 3)).ball(0.14, GOLD, at(0, top + 3.8));
    for (let y = top - 2.2; y > 2; y -= 2.4) for (let a = -w / 2 + 1; a <= w / 2 - 1; a += 1.7) wins.push(at(a, y, 0.62));
    halo.wall(...at(0, ROOF - 2, 0.66), turn, w * 1.5, 12, '#ff9860', 0.28);
  };
  wing(-30, -18, 9, 30, '#54587c', '#d8c4b4'); wing(-23, -26, 7, 37, '#4c5478', '#b8bcd0'); wing(-16, -32, 9, 29, '#50547c', '#dcc8a8'); wing(-37, -9, 8, 25, '#545478', '#c8b0b4');
  wall.into(g, false); halo.into(g); dec.into(g);
  wins.sort((p, q) => p[1] - q[1]);
  const frames = new THREE.InstancedMesh(mergeGeometries(frame.list), MAT.plaster(), wins.length);
  const off = [], on = [], panes = [0, 1].map((who) => new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 1.56), new THREE.MeshBasicMaterial({ map: roomTex(who) }), wins.length));
  const slot = [];
  let c0 = 0, c1 = 0;
  wins.forEach((p, i) => {
    o.position.set(...p); o.rotation.set(0, turn, 0); o.scale.setScalar(1); o.updateMatrix(); frames.setMatrixAt(i, o.matrix);
    const who = r() < 0.12 ? 1 : 0, at = who ? c1++ : c0++, k = r();
    panes[who].setMatrixAt(at, o.matrix);
    off.push(lin(['#34486c', '#26365a', '#465a7c'][(r() * 3) | 0]));
    // 寝ている部屋は、着いても暗いまま
    on.push(k < 0.16 ? off[i] : lin(['#ffd878', '#ffc068', '#ffe8b0', '#ffb0a0', '#d8f0e8'][(r() * r() * 5) | 0]).multiplyScalar(0.8 + r() * 0.75));
    slot.push([panes[who], at]); panes[who].setColorAt(at, off[i]);
  });
  panes[0].count = c0; panes[1].count = c1; frames.userData.fx = panes[0].userData.fx = panes[1].userData.fx = true; g.add(frames, ...panes);
  const paint = (i, c) => { const [m, at] = slot[i]; m.setColorAt(at, c); m.instanceColor.needsUpdate = true; };
  const glint = new THREE.MeshBasicMaterial({ color: '#ffcc60', transparent: true, opacity: 0, depthWrite: false }), shine = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 0.22).rotateX(-Math.PI / 2), glint, 90), q = rng(5);
  for (let i = 0; i < 90; i++) { const far = q() * 14; o.position.set(-31 + q() * 26 + far * 0.7, SEA + 0.12, -30 + q() * 24 + far * 0.7); o.rotation.set(0, turn, 0); o.scale.set(0.4 + q(), 1, 1); o.updateMatrix(); shine.setMatrixAt(i, o.matrix); }
  g.add(shine);
  let since = -1, shown = 0;
  anim.push((t, w) => {
    glint.opacity = w.done ? Math.min(0.85, (t - Math.max(since, 0)) / 3) * (0.8 + Math.sin(t * 3) * 0.2) : 0;
    if (!w.done) { while (shown) { shown--; paint(shown, off[shown]); } since = -1; return; }
    if (since < 0) since = t;
    const n = Math.min(wins.length, Math.floor((t - since) / 2.6 * wins.length) + 8);
    for (; shown < n; shown++) paint(shown, on[shown]);
  });
}

// ---- 屋上の大きなボーイ。磁器の人形で、青いビロードの制服に真ちゅうのボタン ----
const ramp = (v, a, b) => smooth(a, b, v);
const HR = 1.55;
// 単位の向き → 頭の表面。ほおとあごを出し、目のくぼみを付ける
function headAt(x, y, z, lift = 0) {
  const n = V3(x, y, z).normalize(), bump = (px, py, pz, w) => Math.exp(-n.distanceToSquared(V3(px, py, pz).normalize()) / w);
  const low = ramp(-n.y, 0, 1);
  const r = 1 + 0.085 * (bump(0.6, -0.34, 0.72, 0.075) + bump(-0.6, -0.34, 0.72, 0.075)) + 0.05 * bump(0, -0.82, 0.62, 0.05) - 0.06 * (bump(0.36, 0.08, 0.93, 0.022) + bump(-0.36, 0.08, 0.93, 0.022)) + lift / HR;
  return V3(n.x * (1 - 0.17 * low * low), n.y * (n.y < 0 ? 0.96 : 1), n.z * (1 - 0.05 * low) * 0.97).multiplyScalar(r * HR);
}
const onFace = (x, y, lift = 0) => headAt(x, y, Math.sqrt(Math.max(0.04, 1 - x * x - y * y)), lift);
function headGeo() {
  const g = new THREE.SphereGeometry(1, 60, 44), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...headAt(p.getX(i), p.getY(i), p.getZ(i)).toArray());
  g.computeVertexNormals();
  const skin = lin('#f2c29c'), pink = lin('#ee7670'), deep = lin('#c98a70'), c = new THREE.Color();
  return tint(g, (x, y, z) => {
    const n = V3(x, y, z).normalize(), near = (px, py, pz, w) => Math.exp(-n.distanceToSquared(V3(px, py, pz).normalize()) / w);
    c.copy(skin).lerp(pink, Math.min(0.85, 0.85 * (near(0.6, -0.23, 0.76, 0.03) + near(-0.6, -0.23, 0.76, 0.03))) + 0.2 * near(0, -0.14, 1, 0.012));
    return c.lerp(deep, 0.45 * ramp(-n.y, 0.7, 1));
  });
}
// 頭。顔の中心が原点
function giantHead() {
  const face = new THREE.Group(), S = sets(), HAIR = ['#6a3a1c', '#9a5c28', '#4a2412'];
  S.skin.add(headGeo(), null);
  S.skin.ball(0.17, '#efb08e', onFace(0, -0.13, 0.02).toArray(), [1.05, 0.85, 0.95], undefined, 24);
  for (const s of [-1, 1]) {
    // つぶらな黒い目と光
    const e = onFace(s * 0.355, 0.075, 0);
    S.gloss.ball(0.235, '#2a180c', [e.x, e.y, e.z - 0.03], [1, 1.2, 0.55], undefined, 32);
    S.lit.ball(0.072, '#ffffff', [e.x + 0.08, e.y + 0.11, e.z + 0.095], [1, 1, 0.5]);
    // 耳
    const ear = headAt(s, -0.04, -0.02, 0.02).toArray();
    S.skin.torus(0.23, 0.095, '#f0b894', ear, [0, s * 1.22, 0], TAU, 32, 12);
    S.skin.ball(0.21, '#d89474', ear, [0.3, 1, 0.9], undefined, 20).ball(0.085, '#e8a684', [ear[0] + s * 0.05, ear[1] - 0.2, ear[2] + 0.03], [0.8, 1, 1]);
  }
  // 口。にっこりの弧ひとつ
  const smile = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.12 + i * 0.076); smile.push(onFace(0.5 * Math.cos(a) / HR, (-0.35 + 0.45 * Math.sin(a)) / HR, 0.025)); }
  S.skin.tube(smile, (t) => 0.035 + 0.04 * Math.sin(t * Math.PI), '#a84038', 40, 10);
  // 髪。下地の上に、流れる束を 1 本ずつ
  const hairline = (z) => (z > 0 ? -0.05 + 0.66 * clamp(z * 1.5) : -0.05 + 0.5 * z);
  const cap = new THREE.SphereGeometry(1, 40, 28), p = cap.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), under = y < hairline(z); p.setXYZ(i, ...headAt(x, under ? hairline(z) : y, z, under ? -0.12 : 0.07).toArray()); }
  cap.computeVertexNormals(); S.cloth.add(cap, '#5a2f18');
  const r = rng(21);
  const lock = (from, to, lift, w, color, sway) => {
    const a = V3(...from).normalize(), b = V3(...to).normalize(), pts = [];
    for (let k = 0; k <= 4; k++) { const t = k / 4, d = a.clone().lerp(b, t).normalize(); d.x += Math.sin(t * Math.PI) * sway; pts.push(headAt(d.x, d.y, d.z, 0.08 + lift * Math.sin(t * Math.PI * 0.85) + (k === 4 ? lift * 0.3 : 0))); }
    S.cloth.tube(pts, (t) => w * (0.6 + 0.55 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.75)) * (1 - 0.88 * t * t * t), color, 16, 8);
  };
  // 前髪は右から左へ流す。細い束を重ね、色を少しずつ変える
  const SH = ['#5a3018', '#6c3c1c', '#7e4a22', '#643618'];
  for (let i = 0; i < 24; i++) { const x = -0.72 + i * 0.062 + (r() - 0.5) * 0.04; lock([0.3 + x * 0.25, 0.93, 0.12 + (i % 3) * 0.06], [x - 0.1, 0.57 - Math.abs(x) * 0.16 + r() * 0.07, 0.78], 0.085 + (i % 3) * 0.025, 0.07 + r() * 0.02, SH[i % 4], 0.09); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) lock([s * 0.3, 0.95, -0.02 - i * 0.022], [s * 0.93, 0.2 - i * 0.04 + (i < 2 ? 0.12 : 0), 0.38 - i * 0.092], 0.09 + (i % 3) * 0.025, 0.095, SH[(i + 1) % 4], s * 0.07);
    for (let i = 0; i < 9; i++) lock([s * 0.1, 0.96, -0.2], [s * (0.08 + i * 0.105), -0.36 + i * 0.028, -0.92 + i * 0.045], 0.08 + (i % 3) * 0.025, 0.12, SH[i % 4], s * 0.08);
  }
  // ボーイの帽子。丸い筒に金の縁取りと記章、あごひも
  const tilt = [0.02, 0, -0.2], at = V3(0.14, 1.36, -0.16), e = new THREE.Euler(...tilt), on = (x, y, z) => V3(x, y, z).applyEuler(e).add(at);
  S.velvet.lathe([[0.8, -0.04], [0.79, 0.04], [0.76, 0.56], [0.72, 0.64], [0.6, 0.68], [0.001, 0.72]], '#c42c30', at.toArray(), tilt, 56);
  for (const [y, rr, t] of [[0.6, 0.755, 0.028], [0.04, 0.8, 0.04], [0.2, 0.79, 0.022]]) S.brass.torus(rr, t, '#f0c060', on(0, y, 0).toArray(), [Math.PI / 2 + tilt[0], 0, tilt[2]], TAU, 64, 8);
  S.cloth.lathe([[0.795, 0.06], [0.787, 0.18]], '#1c2038', at.toArray(), tilt, 56);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? 0.075 : 0.17; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  S.brass.add(new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 }), '#ffd878', on(0, 0.38, 0.775).toArray(), tilt);
  S.brass.torus(0.2, 0.022, '#e8b850', on(0, 0.38, 0.775).toArray(), tilt, TAU, 32, 8);
  S.brass.dome(0.09, '#f0c060', on(0, 0.71, 0).toArray(), [1, 0.8, 1], tilt);
  for (const s of [-1, 1]) {
    S.brass.dome(0.075, '#f0c060', on(s * 0.78, 0.04, 0.14).toArray(), [1, 0.6, 1], [0, 0, s * -1.4]);
  }
  const out = S.into(face); out.lit.castShadow = false;
  return face;
}
// 手。手のひらを上に向け、指は内へ伸びて先が反る。s は左右
function giantHand(s) {
  const root = new THREE.Group(), S = sets(), skin = '#f0bc96', deep = lin('#e59682'), base = lin(skin);
  const flush = (g, k) => tint(g, (x, y, z) => base.clone().lerp(deep, k(x, y, z)));
  const palm = new THREE.SphereGeometry(1, 30, 22), p = palm.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 0.6, z = p.getZ(i) * 0.66, rr = p.getX(i) ** 2 + p.getZ(i) ** 2;
    let y = p.getY(i) * 0.25;
    if (y > 0) y -= 0.11 * Math.max(0, 1 - rr * 1.5);
    y += 0.09 * Math.exp(-((x + s * 0.1) ** 2 + (z - 0.42) ** 2) / 0.05) * (p.getY(i) > 0 ? 1 : 0);
    p.setXYZ(i, x, y, z);
  }
  palm.computeVertexNormals(); S.skin.add(flush(palm, (x, y) => (y > 0 ? 0.3 * clamp(1 - Math.abs(x) * 2) : 0)), null);
  const finger = (pts, r0, r1) => {
    const g = tubeGeo(pts, (t) => (r0 + (r1 - r0) * t) * (1 + 0.1 * Math.max(0, Math.sin(t * Math.PI * 3 - 1.2)) - 0.06 * Math.max(0, -Math.sin(t * Math.PI * 3 - 1.2))), 24, 14);
    const tip = V3(...pts[pts.length - 1]);
    S.skin.add(flush(g, (x, y, z) => 0.55 * clamp(1 - tip.distanceTo(V3(x, y, z)) / 0.34)), null);
  };
  for (let i = 0; i < 4; i++) {
    const z = 0.44 - i * 0.29, k = [0.94, 1.06, 1, 0.8][i], X = (d) => -s * (0.32 + d * k);
    finger([[X(0), -0.02, z], [X(0.34), 0.01, z * 1.04], [X(0.62), 0.11, z * 1.08], [X(0.78), 0.37, z * 1.1]], 0.138, 0.098);
    // 爪は指の背の側
    S.gloss.ball(0.075, '#f8d4c8', [X(0.84), 0.33, z * 1.1], [0.55, 1.25, 0.95], [0, 0, s * 0.45]);
  }
  finger([[s * 0.12, -0.02, 0.4], [-s * 0.18, 0.05, 0.76], [-s * 0.45, 0.2, 0.9], [-s * 0.62, 0.44, 0.88]], 0.19, 0.115);
  S.gloss.ball(0.085, '#f8d4c8', [-s * 0.6, 0.42, 0.985], [1, 1.2, 0.45]);
  // 袖。手首からひじ、肩へ。ひじにしわ
  const arm = [[s * 0.36, 0, -0.42], [s * 0.6, 0.1, -1.15], [s * 0.42, 0.38, -1.7], [-s * 0.8, 0.92, -2.2]];
  S.velvet.tube(arm, (t) => 0.36 + 0.1 * t + 0.028 * Math.sin(t * 62) * Math.exp(-((t - 0.45) ** 2) / 0.012) + 0.012 * Math.sin(t * 23), '#4a80c8', 56, 24);
  S.skin.tube([[s * 0.1, -0.02, -0.12], [s * 0.4, 0, -0.55]], 0.27, skin, 8, 20);
  // 折り返しの袖口。金の線とボタン
  const c = V3(...arm[0]), dir = V3(...arm[1]).sub(c).normalize();
  const turn = (from) => { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(from, dir), 'YXZ'); return [q.x, q.y, q.z]; };
  const along = (d) => c.clone().addScaledVector(dir, d).toArray();
  S.cloth.lathe([[0.33, -0.1], [0.43, -0.1], [0.455, -0.06], [0.455, 0.36], [0.43, 0.4], [0.39, 0.4]], '#f6f1e6', along(0), turn(V3(0, 1, 0)), 40);
  for (const d of [-0.04, 0.3]) S.brass.torus(0.462, 0.022, '#f0c060', along(d), turn(V3(0, 0, 1)), TAU, 48, 8);
  const side = V3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  for (const d of [0.07, 0.2]) S.brass.dome(0.065, '#ffd070', V3(...along(d)).addScaledVector(side, 0.45).toArray(), [1, 0.6, 1]);
  S.into(root);
  return root;
}
function giantBody() {
  const root = new THREE.Group(), S = sets(), BLUE = '#4a80c8';
  const prof = [[0.001, -0.3], [1.42, -0.28], [1.5, -0.16], [1.36, 0.5], [1.18, 1.2], [1.08, 1.72], [0.84, 2.04], [0.46, 2.2], [0.001, 2.24]];
  const radius = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * clamp((y - y0) / (y1 - y0 || 1)); } return 0.4; };
  const front = (a, y, lift = 0) => [Math.sin(a) * (radius(y) + lift), y, Math.cos(a) * (radius(y) + lift) * 0.84];
  const torso = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 52), p = torso.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.028 * Math.sin(a * 9 + y * 2) * clamp(1.1 - y) + 0.012 * Math.sin(y * 14 + a * 3) * clamp(1 - Math.abs(y - 0.5) * 2); p.setXYZ(i, x * k, y, z * k * 0.84); }
  torso.computeVertexNormals(); S.velvet.add(torso, BLUE);
  const seam = (a, y0, y1, r, color, lift, mat) => { const pts = []; for (let k = 0; k <= 10; k++) pts.push(front(a, y0 + (y1 - y0) * k / 10, lift)); mat.tube(pts, r, color, 32, 8); };
  seam(0, -0.2, 2.05, 0.02, '#2a4a80', 0.012, S.cloth);
  for (const s of [-1, 1]) {
    seam(s * 0.5, -0.2, 1.9, 0.035, '#f0c060', 0.02, S.brass);
    for (const y of [0.3, 0.82, 1.34, 1.78]) {
      const a = s * 0.3, at = front(a, y, 0.02);
      S.brass.dome(0.14, '#ffd070', at, [1, 0.65, 1], [Math.PI / 2, a, 0], 24);
      S.brass.torus(0.15, 0.022, '#d8a040', at, [-0.06, a, 0], TAU, 32, 8);
      // ボタンからボタンへ渡す金の組みひも
      if (s < 0) S.brass.tube([front(-0.27, y, 0.06), front(-0.1, y - 0.07, 0.05), front(0.1, y - 0.07, 0.05), front(0.27, y, 0.06)], 0.028, '#e8b850', 20, 8);
    }
    // 肩章と房
    S.brass.ball(0.42, '#e8b448', [s * 0.98, 1.86, 0.06], [1, 0.3, 0.86], [0, 0, -s * 0.62], 28);
    S.brass.torus(0.34, 0.035, '#ffd878', [s * 1.01, 1.95, 0.06], [Math.PI / 2, 0, -s * 0.62], TAU, 36, 8);
    for (let i = 0; i < 13; i++) { const a = -1.35 + i / 12 * 2.7, x = s * (0.98 + Math.cos(a) * 0.34), z = 0.06 + Math.sin(a) * 0.36, y = 1.86 - Math.cos(a) * 0.23; S.brass.tube([[x, y, z], [x + s * 0.07, y - 0.14, z * 1.04], [x + s * 0.09, y - 0.32, z * 1.06]], 0.032, i % 2 ? '#e8b448' : '#f8cc68', 6, 6); }
  }
  // すその縫い目
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; S.cloth.box(0.075, 0.018, 0.018, '#f6e0a8', front(a, -0.06, 0.035), [0, a, 0]); }
  S.brass.add(new THREE.TorusGeometry(1.45, 0.05, 5, 56), '#e8b448', [0, -0.18, 0], [Math.PI / 2, 0, 0], [1, 0.84, 1]);
  // 立ち襟と白いシャツ、赤い蝶ネクタイ
  S.cloth.lathe([[0.64, 2.04], [0.58, 2.3], [0.52, 2.34], [0.46, 2.18]], '#f8f4ea', [0, 0, 0], [0, 0, 0], 48, [1, 1, 0.9]);
  S.brass.torus(0.59, 0.026, '#f0c060', [0, 2.3, 0], [Math.PI / 2, 0, 0], TAU, 48, 8);
  for (const s of [-1, 1]) S.velvet.ball(0.22, '#c42c30', [s * 0.24, 2.05, 0.74], [1.15, 0.72, 0.42], [0, 0, s * 0.2], 24);
  S.velvet.ball(0.1, '#98181f', [0, 2.05, 0.8], [1, 1.1, 0.9]);
  S.brass.rbox(0.42, 0.2, 0.05, '#ffd878', front(0.82, 1.3, 0.05), [0, 0.82, 0], 0.03);
  S.into(root);
  return root;
}
function guest(g, anim, goal) {
  const cx = goal.x + goal.w / 2, cz = goal.z + goal.d / 2, root = new THREE.Group(); root.position.set(cx, goal.h, cz); root.rotation.y = Math.PI / 4; g.add(root);
  const body = giantBody(); body.position.set(0, 0.05, -3); root.add(body);
  const face = giantHead(); face.position.set(0, 3.55, -2.55); root.add(face);
  const hands = [-1, 1].map((s) => { const m = giantHand(s); m.scale.setScalar(1.35); root.add(m); return [m, s]; });
  // 大きさがわかるように、小さな物をそばに置く。ティーテーブル、かばん、肩の小鳥
  const S = sets(), dec = decals();
  const tx = -2.5, tz = -1.9;
  S.lacquer.cyl(0.36, 0.06, '#f6efe0', [tx, 0.6, tz], [0, 0, 0], 1, 32);
  S.brass.cyl(0.035, 0.58, '#e8b850', [tx, 0.3, tz]).cyl(0.2, 0.04, '#e8b850', [tx, 0.03, tz], [0, 0, 0], 1, 24);
  S.skin.lathe([[0.001, 0], [0.09, 0.01], [0.12, 0.13], [0.11, 0.14]], '#fbf8f0', [tx + 0.08, 0.64, tz], [0, 0, 0], 20); S.skin.torus(0.05, 0.015, '#fbf8f0', [tx + 0.21, 0.71, tz]);
  S.skin.ball(0.12, '#2f7f86', [tx - 0.14, 0.73, tz - 0.05], [1, 0.85, 1]);
  dec.blob(tx, 0.02, tz, 1.1, 1.1);
  trunk(S, 2.55, 0, -1.7, 0.8, 0.42, 0.5, '#8a4a34', -0.4); trunk(S, 2.55, 0.42, -1.7, 0.55, 0.3, 0.38, '#2f7f86', 0.1); dec.blob(2.55, 0.02, -1.7, 1.3, 1);
  S.into(root); dec.into(root);
  const bird = new THREE.Group(), B = sets();
  B.cloth.ball(0.17, '#c86838', [0, 0.16, 0], [1, 0.95, 1.25]).ball(0.12, '#6a4a3a', [0, 0.3, 0.14]).ball(0.12, '#6a4a3a', [0, 0.2, -0.16], [0.8, 0.35, 1.9], [0.4, 0, 0]);
  for (const s of [-1, 1]) { B.cloth.ball(0.11, '#7a5644', [s * 0.14, 0.18, -0.03], [0.35, 0.8, 1.4]); B.gloss.ball(0.022, '#100804', [s * 0.07, 0.33, 0.235]); B.brass.cyl(0.012, 0.09, '#c89040', [s * 0.06, 0.03, 0.02]); }
  B.brass.cyl(0.04, 0.1, '#ffb040', [0, 0.29, 0.29], [Math.PI / 2, 0, 0], 0.05);
  B.into(bird, false); bird.position.set(-1.22, 2.02, -2.55); bird.rotation.y = 0.7; root.add(bird);
  anim.push((t, w) => {
    const near = Math.hypot(w.ball.x - cx, w.ball.z - cz) < 5 && w.ball.y > 20, lift = w.done ? 1 : 0;
    root.visible = w.done || w.ball.y > goal.h - 9;   // 下の階からは見えない
    for (const [m, s] of hands) { m.position.set(s * (w.done ? 1.95 : near ? 2.2 : 2.6), 0.36 + lift * 0.34, 0); m.rotation.z = s * (w.done ? 0.22 : 0.08); }
    face.rotation.z = Math.sin(t * 1.5) * (w.done ? 0.09 : 0.035); face.rotation.x = 0.06; face.position.y = 3.55 + Math.sin(t * 2) * 0.05;
    bird.position.y = 2.02 + Math.max(0, Math.sin(t * 6)) * 0.07 * (Math.sin(t * 0.8) > 0.6 ? 1 : 0); bird.rotation.y = 0.7 + Math.sin(t * 1.1) * 0.4;
  });
  return root;
}

// ---- 場面ごとの色と眺め ----
const SCENES = {
  lobby: { back: '#d0fff8', haze: '#eef0dc', near: 20, far: 110, sun: '#fff0d0', si: 2.3, fill: '#e8f4f8', fi: 0.9 },
  laundry: { back: '#4a7890', haze: '#80aabc', near: 10, far: 48, sun: '#e8f4ff', si: 1.4, fill: '#b8dcf0', fi: 0.6 },
  lift: { back: '#3c6a68', haze: '#b8a888', near: 34, far: 140, sun: '#ffe8b8', si: 2.5, fill: '#fff0d8', fi: 0.85 },
  hall: { back: '#3c6a68', haze: '#8a7a68', near: 30, far: 110, sun: '#ffcc88', si: 1.85, fill: '#e4d8e8', fi: 0.66 },
  rain: { back: '#3c5064', haze: '#4c6278', near: 4, far: 52, sun: '#a8c0d8', si: 0.95, fill: '#98b8d0', fi: 0.8 },
  night: { back: '#14244a', haze: '#1c3058', near: 20, far: 140, sun: '#a8c0f0', si: 1.3, fill: '#6878b0', fi: 0.95 },
};
const sceneAt = (b) => (b.y > 20 || (b.y > 14 && b.x < 0.2) ? 'night' : b.z < 3.5 && b.x < 6 && b.y > 9 ? 'rain' : b.y > 13 && b.x < 15.2 ? 'hall' : b.x < 17.5 && b.z < 21.2 && b.x > 14.5 ? 'lift' : b.y < -0.6 ? 'laundry' : 'lobby');

const now = { back: new THREE.Color(), haze: new THREE.Color(), sun: new THREE.Color(), fill: new THREE.Color(), near: 10, far: 60, si: 2, fi: 1 };
const W = { lobby: 0, laundry: 0, lift: 0, corr: 0, rain: 0, end: 0 };
const tmp = new THREE.Color(), pos = V3(0, 0, 0), aim = V3(0, 0, 0), mine = V3(1e9, 0, 0);
let last = 1e9, dist = 20, dome = null, stars = null, hall = null, parts = null, front = null, marble = null, doneAt = -1;

// 画面の奥の空は場面の色で塗る。ゲーム側の一枚絵は描くたびに戻るので、球を置く
function firmament(g) {
  const geo = new THREE.SphereGeometry(120, 20, 24), p = geo.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { const u = smooth(-30, 55, p.getY(i)), h = Math.exp(-(((p.getY(i) - 4) / 26) ** 2)); c.push(1 - 0.55 * u + h * 1.1, 1 - 0.55 * u + h * 0.55, 1 - 0.4 * u + h * 0.3); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  dome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true, fog: false, depthWrite: false }));
  const r = rng(11), at = [];
  for (let i = 0; i < 360; i++) { const a = r() * 6.28, y = r() * 1.3 - 0.45, q = Math.sqrt(1 - y * y); at.push(Math.cos(a) * q * 110, y * 110, Math.sin(a) * q * 110); }
  stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), new THREE.PointsMaterial({ color: '#fff4d0', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  dome.renderOrder = -2; stars.renderOrder = -1; dome.userData.fx = stars.userData.fx = true; dome.frustumCulled = stars.frustumCulled = false; g.add(dome, stars);
}

function mood(t, w, env) {
  for (const f of GLOW) f(t);
  relight(w.ball);
  const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || t - last > 0.5 || w.t < 0.2; last = t;
  const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
  const S = SCENES[w.done ? 'night' : sceneAt(b)], k = ease(1.6);
  for (const n of ['back', 'haze', 'sun', 'fill']) now[n].lerp(tmp.set(S[n]), k);
  for (const n of ['near', 'far', 'si', 'fi']) now[n] += (S[n] - now[n]) * k;
  env.scene.background = now.back; env.haze.color.copy(now.haze); env.haze.near = now.near; env.haze.far = now.far;
  env.sun.color.copy(now.sun); env.sun.intensity = now.si; env.fill.color.copy(now.fill); env.fill.intensity = now.fi; env.fill.groundColor.set('#70604c');
  env.rim.intensity = 0.8;
  if (stars) stars.material.opacity += ((S === SCENES.night ? 1 : 0) - stars.material.opacity) * k;
  if (env.ball.material !== marble) env.ball.material = marble ||= dots();

  // 眺め。pos は目の位置、aim は見る先(どちらも玉からの相対)
  const want = {
    lobby: b.z > 31 && b.y > -0.5 && b.y < 2 ? smooth(30, 35, b.x) : 0,
    laundry: b.y < -1.5 && b.z < 30 && !(b.x < 17.5 && b.z < 21.2) ? 1 : 0,
    lift: sceneAt(b) === 'lift' && b.z > 18.5 ? 1 : 0,
    rain: b.z < 3.5 && b.x < 6 && b.x > 0.9 && b.y > 9 && b.y < 20 ? 1 : 0,
    corr: sceneAt(b) === 'hall' && !(b.x > 14.5 && b.z > 18.5) ? 1 : 0,
    end: w.done ? 1 : 0,
  };
  for (const n in W) W[n] = cut ? want[n] : W[n] + (want[n] - W[n]) * ease(n === 'end' ? 2.4 : 1.4);
  if (front) front.visible = (W.lobby > 0.4 || W.lift > 0.5) && b.y < 12;
  if (hall) hall.visible = !want.laundry;
  if (parts) {
    const { grand, floor, shaft, lobbyP, corrP, facadeP, roofP, baseP, laundryP } = parts;
    
    grand.visible = !w.done && W.lobby > 0.4; floor.visible = b.y > -0.5;
    shaft.visible = !w.done && !want.rain && W.lift + W.corr > 0.5;
    laundryP.visible = !want.rain && !w.done && !shaft.visible; baseP.visible = laundryP.visible && !grand.visible;
    lobbyP.visible = !shaft.visible && !want.rain && !w.done; corrP.visible = !grand.visible && !want.rain && !w.done;
    { const sh = !(W.lift > 0.5); corrP.traverse((o) => { if (o.isMesh) { o.userData.cs ??= o.castShadow; o.castShadow = o.userData.cs && sh; } }); } facadeP.visible = roofP.visible = !grand.visible && !shaft.visible;
  }
  if (!env.camera.position.equals(mine)) dist = env.camera.position.length();
  const P = V3(1, 0.98, 1).normalize().multiplyScalar(dist), A = V3(0, 0, 0);
  let fov = 30;
  const view = (q, p, a, f) => { if (q > 0.001) { P.lerp(pos.set(...p), q); A.lerp(aim.set(...a), q); fov += (f - fov) * q; } };
  view(W.lobby, [15, 5.2, 13.5], [-13, 6.4, -11.5], 37);
  view(W.laundry, [12, 9, 12], [0, 0.6, -0.8], 30);
  view(W.lift, [11, -0.6, 11], [-0.5, 2.6, -0.5], 46);
  view(W.rain, [17, 3.2, 6], [-1, -0.2, -1.2], 32);
  view(W.corr, [6, 9, 11.5], [0, 0.4, -1.2], 34);
  const tall = clamp(1 / env.camera.aspect - 0.8, 0, 1.2);
  // 締め: 低くから、お客さんの顔と両手を見上げる
  view(W.end, [8 + tall * 3.5, 2.1 + tall * 1.2, 8 + tall * 5], [-1.4 - tall * 0.9, 2.55 + tall * 0.4, -1.4 + tall * 0.9], 33);
  P.multiplyScalar(1 + tall * 0.1);
  env.camera.position.copy(P); mine.copy(P);
  if (dome) { dome.position.copy(P); stars.position.copy(P); dome.material.color.copy(now.back); }
  env.camera.fov = fov; env.camera.far = dist + 320; env.camera.near = Math.max(0.5, Math.min(dist - 45, 4)); env.camera.updateProjectionMatrix(); env.camera.lookAt(A); env.camera.updateMatrixWorld();
}
// 青い水玉のガラス玉
function dots() {
  const map = canvasTex(512, (g, s) => { g.fillStyle = '#1f6fd0'; g.fillRect(0, 0, s, s); g.fillStyle = '#f4fbff'; for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse((i + (j % 2) / 2) * 64 + 20, 80 + j * 90, 17, 26, 0, 0, TAU); g.fill(); } });
  return new THREE.MeshPhysicalMaterial({ map, roughness: 0.05, clearcoat: 1, emissive: lin('#1a5ab0'), emissiveIntensity: 0.22 });
}

const FLOOR = { parlor: parquet, station: tiles, fair: carpet, tower: planks, lawn: grass, linen, bedsheet: cloth, awning: cloth };
export default {
  ground: SEA, dust: [0.01, 0.014, '#fff0c8'], trim: null, thick: 0.16,
  skirt: (w) => (w.cell.mat === 'lawn' ? 0.4 : 0.34),
  floor: { main: ['#ffffff', '#f6f0e2'], parlor: ['#ffffff', '#f8f2e4'], station: ['#ffffff', '#f0f6f8'], fair: ['#ffffff', '#f2e8e8'], tower: ['#ffffff', '#f2eadc'], lawn: ['#ffffff', '#e8f0e0'] },
  mat(name) {
    const map = (FLOOR[name] || parquet)();
    return K('floor-' + name, () => {
      const hard = name === 'parlor' || name === 'station', soft = name === 'fair' || name === 'lawn';
      const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, map, roughness: hard ? 0.2 : soft ? 0.96 : 0.55, clearcoat: hard ? 0.7 : 0, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
      if (soft) { Object.assign(m, { bumpMap: pile(), bumpScale: 2.4, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(name === 'fair' ? '#ff9c80' : '#d8ffb0') }); return m; }
      return kiji.on(m, hard ? 'marble' : 'wood', { scale: 0.45, tone: 0.06, bump: 0.2, wear: 0 });
    });
  },
  side(name) {
    const m = M('side-' + name, { color: name === 'fair' ? GOLD : name === 'linen' || name === 'bedsheet' ? '#dfe8ee' : name === 'awning' ? '#d8e4e0' : TEAL, roughness: 0.5, side: THREE.DoubleSide });
    // 廊下と下の乗り場が重なる 1 マスは切り口が下まで伸びて柱に見えるので、床の厚みより下を描かない
    if (name === 'fair') m.onBeforeCompile = (q) => {
      q.vertexShader = 'varying float vH;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
      q.fragmentShader = 'varying float vH;\n' + q.fragmentShader.replace('void main() {', `void main() {\n if (vH < ${(HALL - 0.6).toFixed(1)}) discard;`);
    };
    return m;
  },
  paint(s, u, v) {
    if (s.skin === 'awning') return lin(Math.floor(v * 7) % 2 ? '#fbf6e8' : '#1f7f8c').lerp(lin('#d8a848'), u > 0.94 ? 1 : 0);
    if (s.skin === 'linen') return lin('#ffffff');
    return lin(Math.abs(v - 0.5) > 0.36 && Math.abs(v - 0.5) < 0.43 ? '#4f86c0' : '#ffffff');
  },
  rails, mover,
  check(c, i, kit) {
    const o = new THREE.Group(), lamp = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: lin('#ffc860'), emissiveIntensity: 0.1 });
    for (const [x, z] of [[c.x + 0.28, c.z + 0.28], [c.x + c.w - 0.28, c.z + 0.28]]) {
      const post = new Bake().cyl(0.05, 0.6, GOLD, [x, c.h + 0.3, z]).cyl(0.16, 0.06, GOLD, [x, c.h + 0.03, z]).mesh(goldM()); o.add(post);
      const l = new THREE.Mesh(G.ball, lamp); l.scale.setScalar(0.14); l.position.set(x, c.h + 0.7, z); o.add(l);
    }
    kit.anim.push((t, w) => { lamp.emissiveIntensity = w.checkIndex >= i ? 1.8 + Math.sin(t * 3) * 0.3 : 0.1; });
    return o;
  },
  goal(Gl, kit) { const o = new THREE.Group(); guest(o, kit.anim, Gl); return o; },
  sky(g, W2, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#9fd4de'); q.addColorStop(1, '#f4ecd8'); g.fillStyle = q; g.fillRect(0, 0, W2, H); },
  build(kit) {
    firmament(kit.group);
    spots.length = 0; lights.length = 0;
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ffb860', 0, 9, 1.5); kit.group.add(l); lights.push(l); }
    GLOW.length = 0;
    kit.anim.push(() => kiji.follow(kit.group));
    const { lv, anim } = kit, g = kit.group, r = rng(58);
    const path = [...lv.cells.values()].map((c) => [c.x + 0.5, c.h[0], c.z + 0.5]).concat(lv.sheets.flatMap((s) => s.pts.filter((_, i) => i % 5 === 0)));
    const part = () => { const p = new THREE.Group(); g.add(p); return p; };
    const baseP = part(), laundryP = part(); scenery(part(), anim, r); base(baseP);
    front = stair(part(), anim, path);
    hall = part();
    const lobbyP = new THREE.Group(), corrP = part(), facadeP = part(), roofP = part(), grand = part(), shaft = part();
    hall.add(lobbyP);
    lobby(lobbyP, anim, r); laundry(laundryP, anim, r); corridor(corrP, anim, r); facade(facadeP, anim, r); rooftop(roofP, anim, r);
    parts = { grand, floor: grandHall(grand), shaft, lobbyP, corrP, facadeP, roofP, baseP, laundryP }; well(shaft);
  },
  hikari: { kind: 'heya', amb: 0.78, gain: 1.3 },
  mood,
};
