// 広重の旅の見た目。藍のぼかしと墨の輪郭、和紙の目。場所ごとに時刻と天気が変わる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const AI = '#2b4a7a', AI2 = '#5c7fa8', AI3 = '#a9c2cc', BENI = '#ae7460', KI = '#d6bc80', SUMI = '#2c2833', KAMI = '#efe5cb', SHIRO = '#f6f1e3', MATSU = '#5f7a66', TAKE = '#97a282', KIJI = '#b09676', KOGE = '#6f5d50', HADA = '#e6c4a2', MOMO = '#e8c3be';
const TAU = Math.PI * 2, YAW = Math.PI / 4, G = 5;   // G は下の地面の高さ
const made = {};
const once = (k, f) => made[k] || (made[k] = f());
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const toon = (o) => new THREE.MeshBasicMaterial(o);
const paint = () => once('paint', () => toon({ vertexColors: true }));
const paint2 = () => once('paint2', () => toon({ vertexColors: true, side: THREE.DoubleSide }));
const lit = () => once('lit', () => new THREE.MeshBasicMaterial({ vertexColors: true }));   // 灯り。夜も明るい
const tx = (k, size, draw) => once('tx' + k, () => { const t = canvasTex(size, (g, s) => draw(g, s, rng(k.length * 331 + 17))); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });

// 和紙の繊維と刷りむら
function grain(g, s, r, n = 700, a = 0.07) {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = r() < 0.5 ? `rgba(255,250,232,${a * 2.2})` : `rgba(70,48,28,${a})`; g.lineWidth = 0.6 + r() * 1.6;
    const x = r() * s, y = r() * s, q = r() * TAU, l = 3 + r() * 14; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(q) * l, y + Math.sin(q) * l * 0.5, x + Math.cos(q) * l * 1.6, y + Math.sin(q + 1) * l); g.stroke();
  }
}

/* ---- 色を頂点に焼いて、まとめて1つの形にする ---- */
const DUMMY = new THREE.Object3D(), COL = new THREE.Color();
function piece(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  DUMMY.position.set(x, y, z); DUMMY.rotation.set(rx, ry, rz); DUMMY.scale.set(sx, sy, sz); DUMMY.updateMatrix(); g.applyMatrix4(DUMMY.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3); COL.set(color);
  for (let i = 0; i < n; i++) { c[i * 3] = COL.r; c[i * 3 + 1] = COL.g; c[i * 3 + 2] = COL.b; }
  const N = g.attributes.normal;
  if (N) for (let i = 0; i < n; i++) { const k = N.getY(i) > 0.35 ? 1 : N.getX(i) > N.getZ(i) ? 0.87 : 0.94; for (let j = 0; j < 3; j++) c[i * 3 + j] *= k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const prim = (k, f) => once('prim' + k, f);
const BOX = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n = 10, top = 1) => prim('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const CONE = (n = 8) => prim('cone' + n, () => new THREE.ConeGeometry(1, 1, n));
const BALL = () => prim('ball', () => new THREE.IcosahedronGeometry(1, 1));
const HALF = () => prim('half', () => new THREE.SphereGeometry(1, 14, 5, 0, TAU, 0, Math.PI / 2));

class Bag {
  constructor() { this.list = []; }
  add(...a) { this.list.push(piece(...a)); return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  cone(c, x, y, z, r, h, n = 8, rx, ry, rz) { return this.add(CONE(n), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r) { return this.add(BALL(), c, x, y, z, 0, 0, 0, r, sy, sz); }
  half(c, x, y, z, r, h) { return this.add(HALF(), c, x, y, z, 0, 0, 0, r, h, r); }
  // 2点を結ぶ丸棒
  stick(c, a, b, r, n = 6, top = 1) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), e = new THREE.Euler().setFromQuaternion(q);
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  mesh(mat = paint(), cast = true) { const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
}

// 旅人・町人。笠と着物。向きは ry
function person(bag, x, y, z, kimono, o = {}) {
  const k = o.k || 1, ry = o.ry || 0, at = (dx, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * k, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * k];
  for (const s of [-1, 1]) { const [a, b] = at(s * 0.07, 0); bag.cyl(SUMI, a, y + 0.11 * k, b, 0.045 * k, 0.22 * k, 5); }
  bag.add(CYL(8, 0.55), kimono, x, y + 0.45 * k, z, 0, ry, 0, 0.2 * k, 0.5 * k, 0.17 * k);
  bag.cyl(o.obi || SUMI, x, y + 0.45 * k, z, 0.155 * k, 0.09 * k, 8);
  bag.ball(HADA, x, y + 0.82 * k, z, 0.12 * k);
  if (o.hat === 'kasa') bag.cone(o.hatColor || KI, x, y + 0.95 * k, z, 0.27 * k, 0.14 * k, 12);
  else bag.ball(SUMI, x, y + 0.9 * k, z, 0.1 * k, 0.08 * k, 0.1 * k);
}
const tree = {
  pine(bag, x, y, z, h, r) {
    bag.stick(KOGE, [x, y, z], [x + 0.25 * h / 3, y + h * 0.75, z], 0.1 * h / 3, 6, 0.6);
    for (let i = 0; i < 4; i++) { const q = i * 2.4 + r() * 2, d = 0.25 + r() * 0.45; bag.add(HALF(), i & 1 ? MATSU : '#4d7a52', x + 0.2 + Math.cos(q) * d * h / 3, y + h * (0.55 + i * 0.14), z + Math.sin(q) * d * h / 3, 0, 0, 0, h * 0.27, h * 0.11, h * 0.27); }
  },
  cedar(bag, x, y, z, h) { bag.cyl(KOGE, x, y + h * 0.1, z, h * 0.04, h * 0.2, 5); for (let i = 0; i < 3; i++) bag.cone(i & 1 ? '#5c7a70' : '#4b6668', x, y + h * (0.33 + i * 0.22), z, h * (0.23 - i * 0.045), h * 0.36, 7); },
  bloom(bag, x, y, z, h, r, c) {
    bag.stick(KOGE, [x, y, z], [x, y + h * 0.55, z], h * 0.07, 6, 0.6);
    for (let i = 0; i < 9; i++) bag.ball(i % 3 ? c : SHIRO, x + (r() - 0.5) * h * 0.8, y + h * (0.6 + r() * 0.35), z + (r() - 0.5) * h * 0.8, h * (0.12 + r() * 0.1));
  },
};
// 瓦屋根の家。snow は屋根に雪、warm は窓の灯り
function house(bag, glow, x, y, z, w, d, h, o = {}) {
  bag.box(o.wall || SHIRO, x, y + h / 2, z, w, h, d);
  bag.box(KOGE, x, y + h * 0.18, z, w + 0.04, h * 0.36, d + 0.04);
  const rh = h * 0.55, a = Math.atan2(rh, d / 2 + 0.15), l = Math.hypot(rh, d / 2 + 0.15);
  for (const s of [-1, 1]) {
    bag.box(o.roof || '#5d7196', x, y + h + rh / 2, z + s * (d / 4 + 0.07), w + 0.3, 0.09, l, s * a, 0, 0);
    if (!o.snow) for (let i = -w / 2; i <= w / 2; i += 0.3) bag.box('#2f3d5e', x + i, y + h + rh / 2 + 0.06, z + s * (d / 4 + 0.07), 0.05, 0.04, l, s * a, 0, 0);
  }
  if (o.snow) {
    // 軒からこんもり丸く積もった雪
    const roof = (t) => y + h + 0.07 + (rh + 0.16) * (1 - Math.pow(Math.abs(t), 1.6)), zz = (t) => z + t * (d / 2 + 0.24), end = (u) => x + (u - 0.5) * (w + 0.42);
    wash(bag, 1, 12, (u, v) => [end(u), roof(v * 2 - 1), zz(v * 2 - 1)], () => SHIRO, () => 0, SHIRO);
    for (const u of [0, 1]) wash(bag, 12, 1, (t, v) => [end(u), v ? y + h + 0.02 : roof(t * 2 - 1), zz(t * 2 - 1)], () => '#d9d9da', () => 0, SHIRO);
  } else bag.box(SUMI, x, y + h + rh + 0.03, z, w + 0.36, 0.12, 0.16);
  for (const s of [-1, 1]) bag.add(prim('gable', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 0, 1, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 1, 0], 3)); g.computeVertexNormals(); return g; }), o.wall || SHIRO, x + s * w / 2, y + h, z, 0, 0, 0, 1, rh, d);
  const win = o.warm ? glow : bag, c = o.warm ? '#ffc768' : '#54402f';
  for (let i = -w / 2 + 0.4; i < w / 2 - 0.2; i += 0.75) { win.box(c, x + i, y + h * 0.56, z + d / 2 + 0.02, 0.34, h * 0.26, 0.02); bag.box(KOGE, x + i, y + h * 0.56, z + d / 2 + 0.04, 0.03, h * 0.28, 0.01); }
  win.box(c, x + w / 2 + 0.02, y + h * 0.56, z, 0.02, h * 0.26, 0.4);
}

/* ---- 床と曲面の絵 ---- */
const floorTex = {
  main: (g, s, r) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(120,95,65,.14)'; g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * 3, 0.8 + r(), r() * 3, 0, TAU); g.fill(); } grain(g, s, r, 500, 0.05); },
  table: (g, s, r) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 16; i++) { const x = i * s / 16; g.fillStyle = `rgba(110,90,70,${r() * 0.07})`; g.fillRect(x, 0, s / 16, s); g.fillStyle = 'rgba(52,42,45,.6)'; g.fillRect(x, 0, 2, s); const y = r() * s; g.fillRect(x, y, s / 16, 1.6); } grain(g, s, r, 400, 0.05); },
  snow: (g, s, r) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 220; i++) { const x = r() * s, y = r() * s, q = 8 + r() * 30, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, 'rgba(110,110,120,.10)'); gr.addColorStop(1, 'rgba(110,110,120,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); } grain(g, s, r, 300, 0.03); },
  ice: (g, s, r) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(40,90,150,.35)'; g.lineWidth = 2; for (let i = 0; i < 34; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 7; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 70, y - 70); g.stroke(); } },
  // 雨の道。薄い轍と水たまり
  shono: (g, s, r) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 200; i++) { g.strokeStyle = 'rgba(70,76,66,.2)'; g.lineWidth = 1.5; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + r() * 14, y + (r() - 0.5) * 5); g.stroke(); } for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(96,120,136,.16)'; g.beginPath(); g.ellipse(r() * s, r() * s, 14 + r() * 30, 5 + r() * 9, 0, 0, TAU); g.fill(); } grain(g, s, r, 300, 0.04); },
  // 下り坂。流れの向きの筋
  kudari: (g, s, r) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += s / 8) { g.fillStyle = 'rgba(100,80,60,.2)'; g.fillRect(0, y, s, 4); } grain(g, s, r, 400, 0.05); },
  // 峠の石畳
  hakone: (g, s, r) => { g.fillStyle = '#b9b09e'; g.fillRect(0, 0, s, s); const n = 7, q = s / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const x = i * q + (j & 1) * q / 2 + 3, y = j * q + 3; const v = 232 + r() * 22 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 22})`; g.beginPath(); g.roundRect(x + r() * 4, y + r() * 4, q - 9, q - 9, 14 + r() * 10); g.fill(); } grain(g, s, r); },
};
const texOf = (n) => (n === 'bridge' || n === 'sanjo' || n === 'table' ? 'table' : n === 'yukimichi' || n === 'snow' ? 'snow' : floorTex[n] ? n : 'main');
const flat2 = (c) => [c, c];
const TINT = { main: flat2('#e6d9ba'), table: flat2('#d2bb98'), hakone: flat2('#e3d9bd'), kudari: flat2('#dcc39c'), shono: flat2('#cbc7a8'), yukimichi: flat2('#f4f2ec'), snow: flat2('#fbf9f2'), ice: flat2('#c3c6c8') };
const SIDEC = { main: '#a9957c', table: '#98806a', hakone: '#a3967e', kudari: '#a78d6e', shono: '#878979', yukimichi: '#8c8c92', snow: '#7c7c84', ice: '#6c7076' };

/* ---- 空の代わりの下の景色 ---- */
// x に沿った土地の色
const LAND = [[-12, '#d6c9ab'], [14, '#d2c8a8'], [26, '#bcc0a0'], [38, '#aab89c'], [49, '#e2d5ae'], [62, '#e4d8b4'], [76, '#c4bda2'], [83, '#d3bd8e'], [97, '#c6b287'], [103, '#94949a'], [134, '#909096'], [142, '#d2d2b0'], [180, '#d6d3b2']];
function landColor(x, c) {
  let i = 0; while (i < LAND.length - 2 && x > LAND[i + 1][0]) i++;
  const [a, ca] = LAND[i], [b, cb] = LAND[i + 1]; return c.set(ca).lerp(COL.set(cb), smooth(a, b, x));
}

let route = null;
// 道順からの水平の距離
function clear(x, z) {
  let best = 1e9;
  for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1], [bx, bz] = route[i], vx = bx - ax, vz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
    best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return best;
}
// 道の奥（負）か手前（正）か。カメラは (+x,+z) 側にある
function roadZ(x) { let i = 1; while (i < route.length - 1 && route[i][0] < x) i++; const [ax, az] = route[i - 1], [bx, bz] = route[i]; return az + (bz - az) * Math.min(1, Math.max(0, (x - ax) / (bx - ax || 1))); }

function land(group) {
  const geo = new THREE.PlaneGeometry(220, 96, 220, 96); geo.rotateX(-Math.PI / 2); geo.translate(78, G, -8);
  const P = geo.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color(), r = rng(31);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), k = 0.99 + r() * 0.02;
    landColor(x, c).multiplyScalar(k); col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const map = tx('land', 512, (g, s, q) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (let i = 0; i < 110; i++) { g.strokeStyle = 'rgba(70,70,55,.3)'; g.lineWidth = 2; const x = q() * s, y = q() * s; g.beginPath(); g.moveTo(x - 6, y - 7); g.lineTo(x, y); g.lineTo(x + 6, y - 8); g.stroke(); } grain(g, s, q, 900); });
  map.repeat.set(30, 13);
  const m = new THREE.Mesh(geo, toon({ map, vertexColors: true })); m.receiveShadow = true; m.renderOrder = -20; group.add(m);
}

// 流れる水。岸ぎわの濃い藍から沖の紙の色へぼかし、波線は岸のそばに細く少しだけ
function water(group, anim, x0, z0, x1, z1, y, speed = 0.05, mud) {
  const w = x1 - x0, d = z1 - z0, across = w <= d;   // 岸は長い辺
  const make = (key, draw) => tx(key, 1024, (g, s, r) => { if (!across) { g.translate(0, s); g.rotate(-Math.PI / 2); } draw(g, s, r); });
  const base = make('water' + (mud ? 'm' : '') + across, (g, s, r) => {
    const q = g.createLinearGradient(0, 0, s, 0), C = mud ? ['#6c8496', '#a9b8bc', '#dcdccb'] : ['#27497c', '#7b9fbe', '#dbe0d4'];
    for (const [a, c] of [[0, C[0]], [0.09, C[0]], [0.22, C[1]], [0.42, C[2]], [0.58, C[2]], [0.78, C[1]], [0.91, C[0]], [1, C[0]]]) q.addColorStop(a, c);
    g.fillStyle = q; g.fillRect(0, 0, s, s); grain(g, s, r, 500, 0.04);
  });
  const lines = make('ripple' + (mud ? 'm' : '') + across, (g, s, r) => {
    g.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const u = (r() < 0.5 ? 0.02 + r() * 0.2 : 0.78 + r() * 0.2) * s, v = r() * s, l = 30 + r() * 80;
      g.strokeStyle = u > s * 0.14 && u < s * 0.86 ? 'rgba(46,76,122,.75)' : 'rgba(238,238,226,.85)'; g.lineWidth = 1.5 + r() * 2.5;
      g.beginPath(); for (const e of [-s, 0, s]) { g.moveTo(u, v + e); g.quadraticCurveTo(u + 7, v + e + l / 2, u, v + e + l); } g.stroke();
    }
  });
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, toon({ map: base })); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); group.add(m);
  const map = lines.clone(); map.needsUpdate = true; map.repeat.set(across ? 1 : w / 14, across ? d / 14 : 1);
  const top = new THREE.Mesh(geo, toon({ map, transparent: true, depthWrite: false })); top.position.y = 0.012; m.add(top); m.userData.lines = top;
  anim.push((time) => { map.offset[across ? 'y' : 'x'] = time * speed * 0.6; });
  return m;
}

// 箱根の岩山。丸く急な岩を、藍・緑・黄土・茶の斜めの色の継ぎはぎと墨の皴で組む
function iwa(bag, x, z, rad, top, r, shift = 0) {
  const big = shift >= 0, IWA = big ? ['#3f5b88', '#6c8b74', '#ccab5c', '#6c8b74', '#97705a', '#c9bb93'] : ['#526b6c', '#526b6c', '#526b6c', '#6d7f6c'];
  const n = 13, h = top - G, prof = [[1.05, 0], [0.96, 0.2], [0.82, 0.42], [0.7, 0.62], [0.52, 0.8], [0.3, 0.93]], lean = (r() - 0.5) * rad * 0.6;
  const rings = prof.map(([q, y], k) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, m = rad * q * (0.86 + r() * 0.28); return [x + Math.cos(a) * m + lean * y, G + h * (y + (k ? (r() - 0.5) * 0.09 : 0)), z + Math.sin(a) * m]; }));
  const peak = [x + lean, top, z];
  const tri = (a, b, c) => {
    const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
    const band = Math.floor((cy * 0.6 + (cx - cz) * 0.42 + Math.sin(cx * 0.5 + cz * 0.3) * 0.5) / 1.9) + Math.abs(shift);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b], 3)); g.computeVertexNormals(); bag.add(g, IWA[((band % IWA.length) + IWA.length) % IWA.length]);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < rings.length - 1; k++) { tri(rings[k][i], rings[k][j], rings[k + 1][i]); tri(rings[k][j], rings[k + 1][j], rings[k + 1][i]); }
    tri(rings.at(-1)[i], rings.at(-1)[j], peak);
    // 皴。稜から下へ引く墨の筆
    const k = 1 + (r() * 3 | 0), a = rings[k + 2][i], b = rings[k][i];
    if (r() < 0.45 && Math.cos(i / n * TAU) + Math.sin(i / n * TAU) > -0.4) { const out = (p) => [x + (p[0] - x) * 1.03, p[1], z + (p[2] - z) * 1.03]; const len = 0.6 + r() * 0.4; bag.stick(SUMI, out(a), out(a.map((v, m) => v + (b[m] - v) * len)), 0.07, 4, 0.1); }
  }
}

// 面を貼り合わせた山
function mount(bag, x, z, rad, top, colors, r, snowcap) {
  if (!snowcap) {
    const g = new THREE.LatheGeometry([[1.05, 0], [0.82, 0.25], [0.66, 0.45], [0.46, 0.68], [0.26, 0.88], [0.09, 0.98], [0, 1]].map(([a, b]) => new THREE.Vector2(a * rad, b * (top - G))), 28);
    const P = g.attributes.position, k = r() * TAU;
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), q = 1 + 0.12 * Math.sin(a * 3 + k) + 0.06 * Math.sin(a * 7 + k); P.setXYZ(i, P.getX(i) * q, P.getY(i), P.getZ(i) * q); }
    const flat = g.toNonIndexed(), N = flat.attributes.normal, F = flat.attributes.position;
    for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
    for (const [lo, hi, c] of [[-1, 0.45, colors[2]], [0.45, 2, colors[0]]]) {
      const pos = [], nor = [];
      for (let i = 0; i < F.count; i += 3) { const y = (F.getY(i) + F.getY(i + 1) + F.getY(i + 2)) / 3 / (top - G); if (y < lo || y >= hi) continue; for (let j = i; j < i + 3; j++) { pos.push(F.getX(j), F.getY(j), F.getZ(j)); nor.push(0, 1, 0); } }
      const part = new THREE.BufferGeometry(); part.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); part.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bag.add(part, c, x, G, z);
    }
    return;
  }
  const n = 7, pts = [], h = top - G;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.4, q = rad * (0.85 + r() * 0.35); pts.push([x + Math.cos(a) * q, G, z + Math.sin(a) * q]); }
  const mid = pts.map((p) => { const k = 0.45 + r() * 0.2; return [x + (p[0] - x) * (1 - k), G + h * (k + (r() - 0.5) * 0.15), z + (p[2] - z) * (1 - k)]; });
  const peak = [x + (r() - 0.5) * rad * 0.3, top, z + (r() - 0.5) * rad * 0.3];
  const tri = (a, b, c, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b], 3)); g.computeVertexNormals(); bag.add(g, col); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, c = colors[(i * 2 + (r() * 2 | 0)) % colors.length];
    tri(pts[i], pts[j], mid[i], c); tri(pts[j], mid[j], mid[i], colors[(i + 1) % colors.length]);
    tri(mid[i], mid[j], peak, snowcap ? (i & 1 ? SHIRO : '#d8d6cf') : colors[(i + 2) % colors.length]);
  }
}

// 道の下の岩。上の面が床の形に合うので、床が崖の上に乗って見える
function cliff(bag, x0, z0, x1, z1, top, colors, r, cap) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 - 0.35, hz = (z1 - z0) / 2 - 0.35, n = 9;
  const ring = (k, y, jit) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + 0.2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)), m = k * (1 + (r() - 0.5) * jit); return [cx + c * q * 0.92 * hx * m, y + (jit ? (r() - 0.5) * 0.6 * Math.min(1, jit * 3) : 0), cz + s * q * 0.92 * hz * m]; });
  const h = top - G, j = cap ? 1 : 0.3, rings = [ring(1.35, G, 0.3 * j), ring(0.78, G + h * 0.4, 0.35 * j), ring(0.95, G + h * 0.75, 0.25 * j), ring(1, top, 0)];
  const tri = (a, b, c, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b], 3)); g.computeVertexNormals(); bag.add(g, col); };
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = rings[k], B = rings[k + 1], col = k === 2 && cap ? cap : cap ? colors[(i + k * 2) % colors.length] : colors[k === 0 ? 2 : 0];
    tri(A[i], A[j], B[i], col); tri(A[j], B[j], B[i], k === 2 && cap ? cap : cap ? colors[(i + k + 1) % colors.length] : col);
  }
}

// なだらかな面を1枚ずつ色面に塗り、下は霞へぼかす。field(u, v) は色、fade(u, v) は霞の量
function wash(bag, nu, nv, at, field, fade, haze) {
  const pos = [], col = [], nor = [], hz = new THREE.Color(haze), c = new THREE.Color();
  const put = (u, v, base) => { pos.push(...at(u, v)); nor.push(0, 1, 0); c.set(base).lerp(hz, fade(u, v)); col.push(c.r, c.g, c.b); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv, base = field((u0 + u1) / 2, (v0 + v1) / 2);
    for (const [u, v] of [[u0, v0], [u1, v0], [u0, v1], [u1, v0], [u1, v1], [u0, v1]]) put(u, v, base);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
  bag.list.push(g);
}
// 丸い峰。u は周り、v は頂から裾
function peak(bag, x, z, rad, top, r, field, haze, dome = 0.08, from = 0.3, cap) {
  const h = top - G, k = r() * TAU, lean = (r() - 0.5) * rad * 0.7, shear = (r() < 0.5 ? -1 : 1) * 0.22;
  const line = (u) => cap ? cap.at(u * TAU) : 0.5, V = (u, w) => !cap ? w : w < 0.5 ? w * 2 * line(u) : line(u) + (w - 0.5) * 2 * (1 - line(u));
  wash(bag, 40, 12, (u, w) => {
    const v = V(u, w), a = (u + (cap ? 0 : shear * v)) * TAU, m = rad * (dome + (1.1 - dome) * Math.pow(v, 0.85)) * Math.min(1, v * 7) * (1 + v * (0.13 * Math.sin(a * 3 + k) + 0.07 * Math.sin(a * 5 + k * 2)));
    return [x + Math.cos(a) * m + lean * (1 - v), top - h * Math.pow(v, 1.35), z + Math.sin(a) * m];
  }, (u, w) => cap ? (w < 0.5 ? cap.top : field) : field(u), (u, w) => smooth(from, 0.92, V(u, w) + 0.1 * Math.sin(u * TAU * 2 + k)), haze);
}
// 道や地面の下の崖。角の丸い輪郭をひと続きに回し、裾は波打ちながら霞へ消える
function scarp(bag, x0, x1, zc, half, top, round, field, haze, flare = 1.3) {
  const cr = Math.min(round, half, (x1 - x0) / 2), sx = x1 - x0 - cr * 2, sz = half * 2 - cr * 2, arc = Math.PI / 2 * cr, len = 2 * sx + 2 * sz + 4 * arc;
  const at = (u) => {
    let d = ((u % 1) + 1) % 1 * len;
    const corner = (cx, side, a0) => { const a = a0 - d / cr; return [cx + Math.cos(a) * cr, side * (half - cr), Math.cos(a), Math.sin(a)]; };
    if (d < sx) return [x0 + cr + d, half, 0, 1]; d -= sx;
    if (d < arc) return corner(x1 - cr, 1, Math.PI / 2); d -= arc;
    if (d < sz) return [x1, half - cr - d, 1, 0]; d -= sz;
    if (d < arc) return corner(x1 - cr, -1, 0); d -= arc;
    if (d < sx) return [x1 - cr - d, -half, 0, -1]; d -= sx;
    if (d < arc) return corner(x0 + cr, -1, -Math.PI / 2); d -= arc;
    if (d < sz) return [x0, -half + cr + d, -1, 0]; d -= sz;
    return corner(x0 + cr, 1, -Math.PI);
  };
  const n = Math.ceil(len * 2.5);
  // 色面の境目の高さ。格子の線をこの高さに合わせる
  const V = (u, w) => { const [x, dz] = at(u), [a, b] = field.cuts(x, dz), t = w * 3; return t < 1 ? a * t : t < 2 ? a + (b - a) * (t - 1) : b + (1 - b) * (t - 2); };
  const skin = (u, w) => {
    const [x, dz, nx, nz] = at(u), v = V(u, w), f = flare * v * v + 0.3 * v * Math.sin(x * 1.3 + dz * 0.9);
    return [x + nx * f, top(x) - (top(x) - G) * v, zc(x) + dz + nz * f];
  };
  wash(bag, n, 12, skin, (u, w) => field.colors[w * 3 | 0], (u, w) => { const [x, dz] = at(u); return smooth(0.22, 0.86, V(u, w) + 0.13 * Math.sin((x + dz) * 1.1) + 0.05 * Math.sin((x - dz) * 2.6)); }, haze);
  // 上の蓋
  wash(bag, n, 1, (u, v) => { const [x, dz] = at(u); return [x, top(x) - 0.004, zc(x) + dz * (1 - v)]; }, () => field.colors[0], () => 0, haze);
}

/* ---- 画面に摺る遠景。地面の上、ほかの物の下に描くので、道と玉は隠れない ---- */
const BW = 1600, BH = 980, BA = (BW / BH).toFixed(4);
const line = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); };
// 上から下へのぼかし
const bokashi = (g, y0, y1, stops) => { const q = g.createLinearGradient(0, y0, 0, y1); for (const [a, c] of stops) q.addColorStop(a, c); return q; };
function backdrop(group, anim, key, draw, order, [a, b, c, d], move) {
  const map = once('back' + key, () => {
    const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; draw(cv.getContext('2d'), rng(17 + order * 5));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const sway = { value: 0 }, shift = { value: 0 };
  const mat = new THREE.MeshBasicMaterial({ map, fog: false, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSway = sway; sh.uniforms.uShift = shift;
    sh.vertexShader = 'uniform float uSway, uShift;\n' + sh.vertexShader.replace('#include <project_vertex>', `float asp = projectionMatrix[1][1] / projectionMatrix[0][0];
      vec4 mvPosition = vec4(position, 1.0); gl_Position = vec4(position.xy, 0.0, 1.0);
      vMapUv = vec2((uv.x - .5) * min(1., asp / ${BA}) * .94 + .5 + uShift - uSway * uv.y * uv.y, (uv.y - .5) * min(1., ${BA} / asp) + .5);`);
  };
  mat.customProgramCacheKey = () => 'hiroshige-backdrop';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.userData.fx = true; m.frustumCulled = false; m.renderOrder = order - 10; group.add(m);
  anim.push((t, w) => {
    const x = w.ball.x, k = smooth(a, b, x) * (1 - smooth(c, d, x)); m.visible = k > 0.01; mat.opacity = k;
    shift.value = ((x - (b + c) / 2) / (c - b)) * 0.035; if (move) sway.value = move(t, w);
  });
}

// 箱根 湖水図。面ごとに色のちがう険しい山、左に静かな湖、奥に小さな白い富士
function hakoneView(g, r) {
  g.fillStyle = bokashi(g, 0, BH, [[0, '#c9d3d2'], [0.16, '#efe6cc'], [1, '#e3d9bd']]); g.fillRect(0, 0, BW, BH);
  g.lineJoin = g.lineCap = 'round';
  // 富士
  g.fillStyle = '#fbfaf4'; g.strokeStyle = '#4a6488'; g.lineWidth = 4;
  line(g, [[1215, 250], [1295, 186], [1347, 118], [1363, 126], [1377, 115], [1395, 122], [1445, 180], [1545, 236]]); g.fill(); g.stroke();
  // 向こう岸の山
  g.fillStyle = bokashi(g, 190, 330, [[0, '#6f8fa8'], [1, '#d9d8c4']]);
  line(g, [[0, 250], [90, 196], [190, 232], [300, 188], [420, 228], [560, 196], [760, 250], [1000, 215], [1230, 265], [1390, 232], [1600, 262], [1600, 340], [0, 340]]); g.fill(); g.stroke();
  // 湖。岸は濃い藍、沖は紙の色
  g.fillStyle = bokashi(g, 270, BH, [[0, '#2c5488'], [0.1, '#7fa3bd'], [0.34, '#d3ddd3'], [0.62, '#7fa3bd'], [1, '#1f3f72']]);
  line(g, [[0, 270], [760, 270], [900, BH], [0, BH]]); g.fill();
  g.strokeStyle = 'rgba(38,66,112,.5)'; g.lineWidth = 4;
  for (let i = 0; i < 34; i++) { const x = r() * 640, y = 330 + r() * 620; line(g, [[x, y], [x + 40 + r() * 90, y]]); g.stroke(); }
  // 山。頂から下りる稜線の間を、横の割れ目で面に分ける
  const top = [1085, 96];
  const spine = [
    [top, [1035, 215], [985, 205], [900, 300], [835, 300], [770, 450], [700, 505], [650, 660], [560, 760], [470, BH + 20]],
    [top, [1055, 235], [990, 320], [985, 390], [900, 500], [890, 620], [800, 720], [770, 860], [720, BH + 20]],
    [top, [1095, 260], [1065, 340], [1100, 420], [1040, 540], [1060, 660], [990, 760], [1000, 880], [960, BH + 20]],
    [top, [1135, 235], [1175, 310], [1160, 400], [1235, 500], [1200, 640], [1270, 740], [1240, 870], [1265, BH + 20]],
    [top, [1150, 205], [1190, 195], [1250, 320], [1330, 330], [1385, 420], [1470, 470], [1520, 620], [BW + 20, 700], [BW + 20, BH + 20]],
  ];
  // 肩を張らせて、どっしりした山にする
  for (const sp of spine) for (let i = 1; i < sp.length; i++) if (sp[i][1] < 500) sp[i] = [1085 + (sp[i][0] - 1085) * 1.45 + (i & 1 ? 12 : -12), sp[i][1] - 26];
  const at = (s, y) => { let i = 1; while (i < s.length - 1 && s[i][1] < y) i++; const [p, q] = [s[i - 1], s[i]]; return [p[0] + (q[0] - p[0]) * Math.min(1, Math.max(0, (y - p[1]) / (q[1] - p[1] || 1))), y]; };
  const INK = '#232a30';
  const COLORS = [['#2b4a7a', '#1d3155'], ['#4f7a5c', '#2f4f42'], ['#c79a45', '#96692f'], ['#8d9491', '#5d676b'], ['#9a5c45', '#6c3b30'], ['#3d6a78', '#24434f'], ['#8aa06a', '#566d46']];
  const whole = [...spine[0], ...spine[4].slice().reverse()];
  g.fillStyle = '#4f7a5c'; line(g, whole); g.fill();
  let n = 0;
  for (let s = 0; s < 4; s++) {
    const A = spine[s], B = spine[s + 1], cuts = [96];
    for (let y = 225 + r() * 60; y < BH - 60; y += 100 + r() * 90) cuts.push(y);
    cuts.push(BH + 20);
    let tilt = [0, 0];
    for (let k = 0; k < cuts.length - 1; k++) {
      const y0 = cuts[k], y1 = cuts[k + 1], next = y1 > BH ? [0, 0] : [(r() - 0.5) * 90, (r() - 0.5) * 90];
      const side = (S, a, b) => [at(S, a), ...S.filter(([, y]) => y > a && y < b), at(S, b)];
      const L = side(A, y0 + tilt[0], y1 + next[0]), R = side(B, y0 + tilt[1], y1 + next[1]);
      const mid = [(L.at(-1)[0] + R.at(-1)[0]) / 2 + (r() - 0.5) * 40, (L.at(-1)[1] + R.at(-1)[1]) / 2 + (r() - 0.5) * 60];
      const [light, dark] = COLORS[(n += 2 + (r() * 2 | 0)) % COLORS.length];
      g.fillStyle = bokashi(g, y0 - 20, y1 + 30, [[0, light], [0.45, light], [1, dark]]);
      line(g, [...L, mid, ...R.reverse()]); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
      // 皴
      g.strokeStyle = 'rgba(28,34,40,.7)'; g.lineWidth = 3;
      for (let j = 0; j < 3; j++) { const u = 0.2 + r() * 0.6, y = y0 + 20 + r() * (y1 - y0) * 0.5, x = at(A, y)[0] * (1 - u) + at(B, y)[0] * u, l = 24 + r() * 46; line(g, [[x, y], [x - l * 0.2, y + l * 0.5], [x - l * 0.55, y + l]]); g.stroke(); }
      tilt = next;
    }
  }
  g.strokeStyle = INK; g.lineWidth = 7; line(g, spine[0]); g.stroke(); line(g, spine[4]); g.stroke();
  // 裾の杉木立と、たなびく霞
  const sugi = (x, y, h, c) => { g.fillStyle = c; line(g, [[x, y - h], [x + h * 0.22, y - h * 0.45], [x + h * 0.1, y - h * 0.45], [x + h * 0.3, y], [x - h * 0.3, y], [x - h * 0.1, y - h * 0.45], [x - h * 0.22, y - h * 0.45]]); g.fill(); };
  for (let i = 0; i < 26; i++) { const x = 500 + i * 34 + r() * 20, y = 990 - Math.sin(i * 0.5) * 40 - r() * 30; sugi(x, y, 80 + r() * 70, i % 3 ? '#1f3a38' : '#2e5244'); }
  for (let i = 0; i < 9; i++) sugi(40 + i * 30, 560 + Math.sin(i) * 14, 50 + r() * 34, '#2b4a48');
}

// 庄野 白雨。風にしなる竹やぶの影。奥ほど高く薄く、上へ行くほど淡い
function shonoView(n) {
  return (g, r) => {
    if (!n) { g.fillStyle = bokashi(g, 0, BH, [[0, '#aeb3ae'], [0.25, '#e4e1cf'], [0.7, '#ddd3ad'], [1, '#c4ae78']]); g.fillRect(0, 0, BW, BH); }
    const L = document.createElement('canvas'); L.width = BW; L.height = BH; const c = L.getContext('2d');
    c.fillStyle = '#000';
    const [base, rise, count, size] = [[360, 320, 6, 1.2], [530, 410, 5, 1.2], [880, 420, 4, 1.1]][n];
    for (let i = 0; i < count; i++) {
      const x = (i + 0.15 + r() * 0.5) * (BW + 200) / count - 160, h = rise * (0.7 + r() * 0.35), bend = (170 + r() * 90) * size, w = (88 + r() * 46) * size;
      // 根元から右へ大きくしなる、ひとかたまりの穂
      c.beginPath(); c.moveTo(x - w, base + 40);
      c.bezierCurveTo(x - w * 0.9, base - h * 0.55, x - w * 0.2, base - h * 1.06, x + bend, base - h * 0.86);
      c.bezierCurveTo(x + bend * 0.75, base - h * 0.74, x + w * 0.9, base - h * 0.55, x + w * 0.8, base + 40); c.fill();
      for (let k = 0; k < 110; k++) {
        const t = r(), u = 1 - t, edge = r() < 0.75;
        const px = u * u * u * (x - w) + 3 * u * u * t * (x - w * 0.9) + 3 * u * t * t * (x - w * 0.2) + t * t * t * (x + bend), py = u * u * u * (base + 40) + 3 * u * u * t * (base - h * 0.55) + 3 * u * t * t * (base - h * 1.06) + t * t * t * (base - h * 0.86);
        const l = (20 + r() * 34) * size;
        c.beginPath(); c.ellipse(edge ? px + (r() - 0.35) * 40 : x + (r() - 0.3) * w * 2, edge ? py + (r() - 0.45) * 36 : base - r() * h * 0.6, l, l * 0.2, 0.25 + t * 0.5 + (r() - 0.5) * 0.4, 0, TAU); c.fill();
      }
    }
    c.fillRect(0, base, BW, BH - base);
    c.globalCompositeOperation = 'source-in';
    const top = base - rise;
    c.fillStyle = bokashi(c, top, base + 60, [['#848e8a', '#a3aaa4'], ['#525d5c', '#7a8481'], ['#353f42', '#4a5553']][n].map((v, i) => [i, v])); c.fillRect(0, 0, BW, BH);
    g.drawImage(L, 0, 0);
  };
}

// 蒲原 夜之雪。灰の空に白い稜線
function kanbaraView(g, r) {
  g.fillStyle = bokashi(g, 0, BH, [[0, '#4c4e57'], [0.2, '#63656e'], [0.55, '#7d7f87'], [1, '#c9cacd']]); g.fillRect(0, 0, BW, BH);
  const range = (pts, foot, low) => {
    const path = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts.at(-1)); };
    g.fillStyle = bokashi(g, Math.min(...pts.map((p) => p[1])), foot, [[0, '#fdfcf8'], [0.45, '#eeeeec'], [1, low]]);
    path(); g.lineTo(BW, BH); g.lineTo(0, BH); g.fill();
    path(); g.strokeStyle = '#2c2d36'; g.lineWidth = 5; g.stroke();
  };
  range([[0, 330], [130, 250], [290, 90], [350, 110], [520, 300], [700, 230], [860, 150], [930, 170], [1080, 310], [1240, 140], [1310, 130], [1450, 270], [BW, 220]], 540, '#8a8c94');
  range([[0, 560], [180, 470], [330, 380], [460, 440], [640, 590], [850, 500], [1000, 390], [1090, 400], [1260, 560], [1430, 500], [BW, 540]], 800, '#999ba3');
  range([[0, 800], [260, 720], [520, 830], [820, 760], [1120, 860], [1380, 740], [BW, 780]], 990, '#a9abb4');
}

// 京。なだらかな山影を3段のぼかしで重ね、裾は霞に消える
function kyoView(g) {
  g.fillStyle = bokashi(g, 0, BH, [[0, '#d8d3c0'], [0.2, '#efe5c8'], [0.5, '#e9e4cf'], [0.72, '#a9c0c6'], [1, '#3f6a92']]); g.fillRect(0, 0, BW, BH);
  const hill = (pts, y0, y1, c, mist) => {
    g.beginPath(); g.moveTo(0, BH); g.lineTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], m = (a[0] + b[0]) / 2; g.bezierCurveTo(m, a[1], m, b[1], ...b); }
    g.lineTo(BW, BH);
    g.fillStyle = bokashi(g, y0, y1, [[0, c], [0.45, c], [1, mist]]); g.fill();
  };
  hill([[0, 190], [260, 90], [520, 200], [800, 100], [1090, 70], [1330, 190], [BW, 120]], 60, 330, '#9fb6cb', 'rgba(233,228,207,0)');
  hill([[0, 270], [200, 240], [430, 160], [700, 280], [960, 170], [1200, 250], [1430, 150], [BW, 240]], 150, 420, '#5d80a6', 'rgba(233,228,207,0)');
  hill([[0, 360], [320, 290], [640, 390], [880, 300], [1150, 370], [1380, 280], [BW, 320]], 280, 520, '#557a68', 'rgba(233,228,207,0)');
}

// 遠くの富士
function fuji(bag, x, z, rad, top) {
  const g = new THREE.LatheGeometry([[1, 0], [0.62, 0.22], [0.34, 0.55], [0.245, 0.72], [0.14, 0.92], [0.06, 1], [0, 0.97]].map(([a, b]) => new THREE.Vector2(a * rad, b * (top - G))), 24);
  const pg = piece(g, '#4a6a9c', x, G, z), P = pg.attributes.position, C = pg.attributes.color, snow = new THREE.Color(SHIRO);
  const base = new THREE.Color('#6d88ac');
  for (let i = 0; i < P.count; i += 3) {
    const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, col = y > G + (top - G) * 0.72 ? snow : base;
    for (let k = 0; k < 3; k++) C.setXYZ(i + k, col.r, col.g, col.b);
  }
  bag.list.push(pg);
}

/* ---- 手前の大きなもの（江戸百景の構図）。玉に近いと透ける ---- */
const framers = [];
function framer(group, mesh, points) {
  mesh.material = mesh.material.clone(); mesh.material.transparent = true; mesh.userData.fx = true; mesh.castShadow = false;
  group.add(mesh); framers.push({ mesh, points: points.map((p) => new THREE.Vector3(...p)) });
}
const V3 = new THREE.Vector3(), P3 = new THREE.Vector3();

function scenery({ group, anim, L, world }) {
  route = world.stage.path.map(([x, z]) => [x, typeof z === 'number' ? z : 0]);
  framers.length = 0;
  const r = rng(77);
  land(group);
  const bags = {}, glow = new Bag();
  const bag = (x) => (bags[Math.floor(x / 28)] ||= new Bag());
  // 置ける場所を散らす。back は道の奥、front は手前
  const scatter = (x0, x1, n, lo, hi, side, f) => {
    for (let i = 0, k = 0; k < n && i < n * 8; i++) {
      const x = x0 + r() * (x1 - x0), z = roadZ(x) + side * (lo + r() * (hi - lo));
      if (clear(x, z) < lo) continue; f(x, z); k++;
    }
  };

  /* 旅の下に立つ支え。道が宙に浮いて見えないようにする */
  const pillar = (x, z, top, c, w) => { const b = bag(x); b.cyl(c, x, (top + G) / 2, z, w, top - G, 7); b.cyl(SUMI, x, G + 0.12, z, w * 1.15, 0.24, 7); };
  const ROCK = ['#bcae96', '#bcae96', '#b1a28a', '#c3b69e'];
  cliff(bag(2), 0, 0, 6, 5, 11.6, ROCK, r);
  for (const x of [7.5, 11, 14.5]) { for (const z of [1.3, 3.7]) pillar(x, z, x === 11 ? 12.4 : 12.1, '#7a6a5e', 0.17); bag(x).box('#7a6a5e', x, 10.2, 2.5, 0.2, 0.2, 2.6); }
  cliff(bag(20), 16, -2, 24, 7, 11.6, ['#bab3a3', '#bab3a3', '#aea797', '#c2bbab'], r);

  /* 1 日本橋 */
  water(group, anim, 4, -40, 15.5, 36, G + 0.25, 0.06);
  for (const x of [3.7, 15.8]) for (let z = -38; z < 34; z += 2) bag(x).box(r() < 0.5 ? '#8d8474' : '#a39a88', x, G + 0.35, z, 0.7, 0.7, 1.9);
  scatter(-14, 2.5, 16, 4.6, 16, -1, (x, z) => (x > -7 && x < 2 && z > -12) || house(bag(x), glow, x, G, z, 2 + r() * 1.4, 1.8, 1.3 + r() * 1.4, { roof: r() < 0.5 ? '#5d7196' : '#7d8494' }));
  scatter(16.5, 25, 14, 6, 18, -1, (x, z) => x < 20 && house(bag(x), glow, x, G, z, 2 + r() * 1.2, 1.8, 1.5 + r() * 1.6));
  scatter(-10, 2.5, 8, 5, 12, 1, (x, z) => house(bag(x), glow, x, G, z, 2.2, 1.8, 1.2 + r()));
  scatter(16.5, 24, 6, 7, 13, 1, (x, z) => house(bag(x), glow, x, G, z, 2.2, 1.8, 1.2));
  // 猪牙舟と荷舟
  const boatShape = (b, x, y, z, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry), q = (d) => [x + c * d, z - s * d];
    b.box(KIJI, x, y + 0.2, z, 1.8, 0.3, 0.7, 0, ry, 0);
    for (const e of [-1, 1]) { const [a, d] = q(e * 1.15); b.add(CONE(4), KIJI, a, y + 0.22, d, 0, ry, -e * Math.PI / 2, 0.26, 0.6, 0.42); }
    person(b, x, y + 0.32, z, AI, { hat: 'kasa', k: 0.8 });
  };
  boatShape(bag(9), 8, G + 0.25, -5, 1.3); boatShape(bag(9), 12, G + 0.25, 10, 1.8); boatShape(bag(9), 10, G + 0.25, -12, 1.5);
  // 橋の擬宝珠と、橋の上の魚売り（玉の道の外の欄干の上には置かない）
  for (const x of [6, 11, 16]) for (const z of [0.82, 4.18]) { const y = 12 + 0.7 * Math.sin(Math.PI * (x - 6) / 10); bag(x).cyl(SUMI, x, y + 0.3, z, 0.13, 0.65, 8); bag(x).ball(KI, x, y + 0.73, z, 0.15, 0.19, 0.15); }
  // 朝の日本橋の行列（道の奥の土手を歩く）
  for (let i = 0; i < 9; i++) { const x = 17.2 + i * 0.85; bag(x).box('#8a7b68', x, 10.4, -3.6, 0.9, 0.3, 1.4); person(bag(x), x, 10.55, -3.6, i % 3 ? AI : BENI, { hat: 'kasa', hatColor: SUMI, ry: -1.57 }); if (i % 3 === 1) { bag(x).stick(SUMI, [x, 10.8, -3.4], [x, 12.7, -3.4], 0.03); bag(x).ball(SUMI, x, 12.85, -3.4, 0.16, 0.3, 0.16); } }
  for (let x = 17; x < 25; x += 2) pillar(x, -3.6, 10.3, '#8a7b68', 0.25);
  fuji(bag(2), -2.5, -8.5, 4.2, 10.6);
  fuji(bag(2), 7, -23, 5.2, 15.4);
  // 魚河岸。縞の日よけと盤台、天秤棒の魚売り
  for (const [x, z] of [[-3.5, 3.5], [-4.5, 7.5], [-1, 9], [-7, 1], [1.8, 11], [-2, -2.5]]) {
    const b = bag(x); b.box(KOGE, x, G + 0.35, z, 1.8, 0.14, 1);
    for (let i = 0; i < 6; i++) b.box(i & 1 ? SHIRO : '#8496ac', x - 0.84 + i * 0.335, G + 1.75, z - 0.2, 0.33, 0.07, 1.5, 0.28, 0, 0);
    for (const e of [-0.9, 0.9]) b.cyl(KOGE, x + e, G + 0.95, z - 0.7, 0.05, 1.9, 5);
    for (let i = 0; i < 5; i++) b.ball(i & 1 ? '#c8d6e0' : BENI, x - 0.6 + i * 0.3, G + 0.5, z + (i & 1) * 0.3 - 0.1, 0.19, 0.08, 0.09);
    person(b, x + 0.2, G, z - 0.8, r() < 0.5 ? AI : KOGE, { k: 1.2, obi: SHIRO });
  }
  for (const [x, z] of [[0, 5.5], [-2.5, 11], [-5.5, 4.5], [0.5, -1.5], [2, 7.5]]) {
    const b = bag(x); person(b, x, G, z, AI2, { k: 1.3, hat: 'kasa' }); b.stick(KOGE, [x - 0.8, G + 1.05, z + 0.5], [x + 0.8, G + 1.05, z - 0.5], 0.04);
    for (const e of [-1, 1]) { b.stick(SUMI, [x + e * 0.75, G + 1.05, z - e * 0.47], [x + e * 0.75, G + 0.55, z - e * 0.47], 0.015); b.cyl('#bfa47e', x + e * 0.75, G + 0.45, z - e * 0.47, 0.28, 0.2, 10); b.ball('#c8d6e0', x + e * 0.75, G + 0.6, z - e * 0.47, 0.22, 0.08, 0.1); }
  }

  /* 2 箱根 */
  const R = rng(5);
  const PEAK = [['#93a68c', '#c6c29a', '#7e9684', '#c9b183'], ['#7d97a2', '#94aa9c', '#6c85a0', '#aabca8'], ['#8c9a96', '#a9b4a4', '#7a8a92', '#b7b9a2']];
  backdrop(group, anim, 'hakone', hakoneView, 0, [22.5, 25.5, 47, 51]);
  scatter(24, 48, 40, 3.4, 12, 1, (x, z) => tree.cedar(bag(x), x, G, z, 1.4 + r() * 1.6));
  // 関所
  { const b = bag(39); for (const z of [-8.35, -3.65]) { b.cyl(SUMI, 38.6, 15.4, z, 0.14, 1.9, 8); } b.box(SUMI, 38.6, 16.35, -6, 0.24, 0.2, 5.2); b.box(KOGE, 38.6, 16.6, -6, 0.5, 0.1, 5.6);
    person(b, 38, 14.46, -8.55, AI, { k: 1.1 }); person(b, 39.6, 14.46, -8.55, KOGE, { k: 1.1 }); }

  /* 3 大井川 */
  const river = water(group, anim, 50.5, -44, 78, 30, G + 3.9, 0.11);
  const ooi = new Bag();   // 庄野に入ると川の景色は消える
  for (const x of [50.2, 78.4]) for (let z = -40; z < 26; z += 1.7) { if (Math.abs(z + 7) < 3.2) continue; ooi.ball(r() < 0.5 ? '#b3a78c' : '#93896f', x + (r() - 0.5), G + 3.9, z, 0.7 + r() * 0.5, 0.4 + r() * 0.3, 0.9); }
  for (const x of [52.5, 65, 77]) for (const z of [-9, -5]) pillar(x, z, 10.4, '#7d715b', 0.55);
  // 紙の色の砂洲。嶋田の河原
  for (const [x, z, a, b, ry] of [[68, -20, 6.5, 2.2, 0.75], [58, -27, 8, 2.6, 0.8], [72, -33, 7, 2, 0.7], [57, 7, 5.5, 2.4, 0.8], [70, 13, 6, 2, 0.75]]) { ooi.add(CYL(26), '#8fa3ae', x, G + 3.9, z, 0, ry, 0, a + 0.25, 0.06, b + 0.25); ooi.add(CYL(26), '#e8ddc0', x, G + 3.93, z, 0, ry, 0, a, 0.06, b); }
  // 中州の蛇籠と、川を歩く人足
  for (let i = 0; i < 6; i++) ooi.cyl(i & 1 ? '#b09a68' : '#9b8654', 63.4 + i * 0.66, 10.2, -10.7, 0.3, 1.5, 8, Math.PI / 2);
  for (const [x, z] of [[57, -13], [60, -16], [68, -12], [71, 0], [58, 1], [70, -18], [62, -22]]) {
    const b = ooi, y = G + 3.3; person(b, x, y, z, '#f0e4c6', { k: 1.25, obi: AI });
    if (r() < 0.6) { b.box(KOGE, x, y + 1.28, z, 1.2, 0.08, 0.7); person(b, x, y + 1.32, z, r() < 0.5 ? BENI : AI, { hat: 'kasa', k: 0.85 }); person(b, x + 0.55, y, z, HADA, { obi: SHIRO, k: 1.2 }); }
  }
  for (const [x, z, rad, top, k] of [[56, -30, 8, 13, 1], [70, -32, 9, 14.5, 1], [63, -36, 6, 15.5, 2]]) mount(ooi, x, z, rad, top, PEAK[k], R);
  scatter(50, 78, 10, 12, 20, -1, (x, z) => boatShape(ooi, x, G + 3.9, z, r() * 3));
  { const m = ooi.mesh(paint2().clone()); group.add(m);
    const parts = [river, m]; for (const p of parts) p.material.transparent = true;
    anim.push((time, w) => { const k = 1 - smooth(76.5, 80.5, w.ball.x); for (const p of parts) { p.visible = k > 0.01; p.material.opacity = k; p.material.depthWrite = k > 0.9; } }); }
  // 雨で濁った細い流れ
  water(group, anim, 62, -44, 66, 30, G + 0.12, 0.2, true);

  /* 4 庄野 */
  for (let n = 0; n < 3; n++) backdrop(group, anim, 'shono' + n, shonoView(n), n, [77.5, 81, 99, 103], (t, w) => (globalThis.HiroshigeGust?.(w.t + 0.7 - n * 0.2) || 0) * (0.012 + n * 0.012) + Math.sin(t * 1.3 + n) * 0.003);
  scatter(79, 98, 6, 6, 12, -1, (x, z) => house(bag(x), glow, x, G + 0.2, z, 2.2, 1.6, 1.1, { wall: '#c9b98e', roof: '#8a7444' }));
  const gake = { colors: ['#5f767c', '#8e9c86', '#b4a983'], cuts: (x, dz) => [0.14 + 0.04 * Math.sin(x * 0.9), 0.36 + 0.11 * Math.sin(x * 0.55 + dz)] };
  scarp(bag(90), 79.7, 98.8, roadZ, 1.05, (x) => 10.35 + (x - 79) * 0.055, 1.05, gake, '#d9d0b0');
  scarp(bag(100), 98.4, 101.6, () => -10, 1.6, () => 11.6, 1.6, gake, '#d9d0b0');
  // 大はしと、にわか雨の人たち（ゴッホが模写した一枚）
  { const zc = -19, y0 = 9.2;
    water(group, anim, 79, -20.5, 99, -17.5, G + 0.35, -0.12, true);
    const b = bag(88); for (let i = 0; i < 16; i++) { const x = 80 + i * 1.15, y = y0 + 1.1 * Math.sin(Math.PI * i / 15); b.box('#c3aa86', x, y, zc, 1.2, 0.22, 1.5); for (const s of [-0.7, 0.7]) { b.box('#8a735c', x, y + 0.55, zc + s, 0.09, 0.9, 0.09); b.box('#c3aa86', x, y + 0.95, zc + s, 1.22, 0.1, 0.1); } if (i % 3 === 1) for (const s of [-0.5, 0.5]) pillar(x, zc + s, y, '#86705c', 0.14); }
    for (const [i, c] of [[3, AI], [6, KI], [7, AI2], [11, BENI], [12, KOGE]]) { const x = 80 + i * 1.15, y = y0 + 1.1 * Math.sin(Math.PI * i / 15) + 0.11; person(b, x, y, zc, c, { ry: 1.2 }); b.cone(i & 1 ? KI : '#d8c38a', x + 0.06, y + 1.12, zc, 0.55, 0.26, 12, 0.1, 0, -0.35); }
    b.box(KOGE, 95, G + 0.55, -23, 3.4, 0.25, 0.7, 0, 0.3, 0); person(b, 94.4, G + 0.65, -22.8, SUMI, { hat: 'kasa' }); b.stick(KI, [94.6, G + 1.3, -22.6], [96.6, G + 0.4, -21.4], 0.035);
  }

  /* 5 蒲原の雪の夜 */
  backdrop(group, anim, 'kanbara', kanbaraView, 0, [99.5, 103, 133, 137]);
  scatter(101, 134, 22, 6.2, 15, -1, (x, z) => house(bag(x), glow, x, G + r() * 4.5, z, 2.2 + r() * 1.2, 1.9, 1.3 + r(), { snow: true, warm: r() < 0.7, wall: '#6c6a6e' }));
  scatter(101, 132, 9, 7, 13, 1, (x, z) => house(bag(x), glow, x, G, z, 2.4, 1.9, 1.3, { snow: true, warm: true, wall: '#57555a' }));
  scatter(100, 136, 50, 3.4, 12, -1, (x, z) => { const h = 1.6 + r() * 3; tree.cedar(bag(x), x, G, z, h); for (let i = 0; i < 3; i++) bag(x).cone(SHIRO, x, G + h * (0.42 + i * 0.22), z, h * (0.16 - i * 0.035), h * 0.18, 7); });
  scatter(100, 136, 26, 4, 14, 1, (x, z) => tree.cedar(bag(x), x, G, z, 1.2 + r() * 1.4));
  for (const [x0, z0, x1, z1, top] of [[102, -15, 112, -5, 14], [113.6, -13.2, 119.6, -9.4, 12.6], [121, -16, 129, -8, 12.05], [129, -15, 134, -9, 12.05]])
    scarp(bag(x0 + 5), x0 + 0.35, x1 - 0.35, () => (z0 + z1) / 2, (z1 - z0) / 2 - 0.35, () => top - 0.01, 2.2, { colors: ['#fbfaf6', '#8a8a92', '#a9a9ae'], cuts: (x, dz) => [0.13 + 0.05 * Math.sin(x * 1.1 + dz), 0.45 + 0.1 * Math.sin(x * 0.7)] }, '#cfcfd0', 0.9);
  // 床の縁に積もった雪
  for (const [x0, x1, z, y] of [[102, 112, -15, 14.4], [129, 134, -15, 12.46]]) for (let x = x0 + 0.4; x < x1; x += 0.65) bag(x).ball(SHIRO, x, y, z + 0.1, 0.34 + r() * 0.12, 0.12 + r() * 0.08, 0.3);
  for (let z = -14.6; z < -5; z += 0.65) bag(102).ball(SHIRO, 102.1, 14.4, z, 0.3, 0.12 + r() * 0.08, 0.36);
  // 道ばたの雪の灯籠、蓑笠の旅人、雪の犬
  for (const [x, y, z] of [[102.6, 14.4, -14.4], [111.4, 14.4, -14.4], [102.6, 14.4, -5.6], [111.4, 14.4, -5.6], [128.4, 12.47, -15.5], [133.4, 12.46, -14.4], [133.4, 12.46, -9.6], [121.6, 12.47, -15.4]]) {
    const b = bag(x); b.box('#8a90a6', x, y + 0.45, z, 0.14, 0.9, 0.14); glow.box('#ffd27a', x, y + 1.04, z, 0.3, 0.3, 0.3); b.cone('#4a5270', x, y + 1.33, z, 0.34, 0.26, 4); b.ball(SHIRO, x, y + 1.45, z, 0.24, 0.1, 0.24);
    // 雪に落ちる灯り
    glow.cyl('#e9d3a8', x, y + 0.008, z, 0.42, 0.01, 20);
  }
  for (const [x, c, hat] of [[108.1, '#8d7a52', '#d9a441'], [109.55, '#a0493a', '#3f6aa0']]) {
    const b = bag(x); person(b, x, 14.4, -14.1, c, { hat: 'kasa', hatColor: hat, k: 1.55 });
    b.add(CYL(9, 0.45), '#c9a24e', x, 15.2, -14.1, 0, 0, 0, 0.46, 0.62, 0.4);
  }
  // すぼめ気味の番傘
  { const b = bag(108); b.stick(SUMI, [108.55, 15.1, -13.9], [108.3, 16.5, -13.95], 0.03); b.cone('#c0503c', 108.33, 16.33, -13.95, 0.62, 0.42, 14, 0, 0, 0.18); b.cone(SHIRO, 108.29, 16.55, -13.95, 0.2, 0.12, 14, 0, 0, 0.18); }
  { const b = bag(132), x = 131.2, z = -14.3, y = 12.46; b.ball(SHIRO, x, y + 0.26, z, 0.42, 0.28, 0.3); b.ball(SHIRO, x + 0.4, y + 0.6, z + 0.1, 0.22); for (const s of [-0.12, 0.12]) b.cone('#c9d3ea', x + 0.4 + s, y + 0.84, z + 0.1, 0.07, 0.16, 6); b.ball(SUMI, x + 0.56, y + 0.64, z + 0.28, 0.04); for (const s of [-0.09, 0.13]) b.ball(SUMI, x + 0.46 + s, y + 0.7, z + 0.29 - s * 0.3, 0.025); }
  // 笠地蔵。雪の中に六つ並び、五つは笠、一つは手ぬぐい
  for (let i = 0; i < 6; i++) { const b = bag(104), x = 103.7 + i * 0.62, z = -14.75, y = 14.4; b.cyl('#9aa0b4', x, y + 0.24, z, 0.17, 0.48, 8); b.ball('#b4b8c8', x, y + 0.62, z, 0.17); for (const e of [-0.05, 0.08]) b.ball(SUMI, x + e, y + 0.64, z + 0.15, 0.022); b.box(BENI, x, y + 0.45, z + 0.14, 0.2, 0.16, 0.04); if (i < 5) { b.cone('#c9a45c', x, y + 0.86, z, 0.31, 0.2, 10); b.ball(SHIRO, x, y + 0.94, z, 0.14, 0.07, 0.14); } else b.box(SHIRO, x, y + 0.73, z, 0.38, 0.12, 0.38); }
  // 先を行った旅人の足あと
  { const step = (x0, z0, x1, z1, y, n) => { for (let i = 0; i < n; i++) { const t = i / n, side = i & 1 ? 0.14 : -0.14, d = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / d, nz = (x1 - x0) / d, x = x0 + (x1 - x0) * t + nx * side + Math.sin(t * 7) * 0.25, z = z0 + (z1 - z0) * t + nz * side; bag(x).cyl('#8d8c90', x, y + 0.006, z, 0.085, 0.008, 8); } };
    step(103, -6.4, 108.2, -13.6, 14.4, 30); step(129.4, -10, 133.6, -13.6, 12.46, 18); }
  // 雪の吹きだまり
  for (const [x, y, z, k] of [[102.5, 14.4, -10.5, 0.8], [102.5, 14.4, -9.4, 0.5], [110.4, 14.4, -14.6, 0.6], [129.4, 12.46, -14.6, 0.7], [121.5, 12.47, -8.5, 0.6]]) bag(x).half(SHIRO, x, y, z, k, k * 0.45);
  // 凍った松。雪をのせた枝
  for (const [x, z] of [[114, -16], [126, -5.5], [119, -6]]) { const b = bag(x); b.stick('#2a2638', [x, G, z], [x + 0.3, 11.5, z], 0.28, 7, 0.5); for (const [dx, y, dz, k] of [[-0.9, 9.6, 0.3, 1.2], [1, 10.4, -0.2, 1.1], [0.2, 11.6, 0.1, 0.9]]) { b.half('#2f4a5c', x + dx, y, z + dz, k, k * 0.45); b.half(SHIRO, x + dx, y + k * 0.22, z + dz, k * 0.8, k * 0.36); b.stick('#2a2638', [x + 0.2, y - 0.3, z], [x + dx, y, z + dz], 0.09, 5); } }
  // 月は空の同じ所に浮かぶように、玉について動く
  { const moon = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshBasicMaterial({ color: '#fff0bc', fog: false })), halo = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.9, 48), new THREE.MeshBasicMaterial({ color: '#e8e6de', transparent: true, opacity: 0.2, fog: false, depthWrite: false }));
    disc.userData.fx = halo.userData.fx = true; moon.add(disc, halo); moon.rotation.order = 'YXZ'; moon.rotation.set(-Math.atan(0.69), YAW, 0); group.add(moon);
    anim.push((t, w) => { const b = w.ball; moon.visible = b.x > 103 && b.x < 135; moon.position.set(b.x - 9 + 3.6 - 2.2, b.y - 8.8 + 4.6, b.z - 9 - 3.6 - 2.2); }); }

  /* 6 京 */
  water(group, anim, 140.5, -24, 159.5, 24, G + 0.4, 0.05);
  backdrop(group, anim, 'kyo', kyoView, 0, [136, 141, 999, 1000]);
  // 鴨川の白い砂洲
  for (const [x, z, a, b] of [[149, -5, 2.6, 7], [146, 9, 2.2, 6]]) { bag(x).add(CYL(26), '#8ba6b6', x, G + 0.42, z, 0, 0.5, 0, a + 0.22, 0.05, b + 0.22); bag(x).add(CYL(26), '#ebe1c6', x, G + 0.45, z, 0, 0.5, 0, a, 0.05, b); }
  for (const x of [149.5, 153, 156.5]) for (const z of [-17.4, -14.6]) pillar(x, z, 17 + 0.8 * Math.sin(Math.PI * (x - 147) / 12) - 0.3, '#b9ad95', 0.24);
  const ISHI = ['#a99d86', '#918672', '#bbae94', '#807765'];
  cliff(bag(145), 143, -18, 147, -14, 16.6, ISHI, R);
  cliff(bag(162), 159, -20, 166, -12, 16.6, ISHI, R);
  for (const [x, z, c] of [[159.7, -19.3, AI], [161, -19.4, BENI], [165.2, -19, MATSU], [165.3, -13, MOMO]]) person(bag(x), x, 17, z, c, { k: 1.15, hat: x > 164 ? 'kasa' : '' });
  for (let i = 0; i < 60; i++) bag(162).cyl(i % 3 ? MOMO : SHIRO, 159.4 + r() * 6.2, 17.012, -19.6 + r() * 7.2, 0.07, 0.008, 5);
  for (const x of [147, 151, 155, 159]) for (const z of [-18.2, -13.8]) { const y = 17 + 0.8 * Math.sin(Math.PI * (x - 147) / 12); bag(x).cyl('#5a3d2a', x, y + 0.3, z, 0.13, 0.65, 8); bag(x).ball('#3f6f62', x, y + 0.73, z, 0.15, 0.19, 0.15); }
  scatter(137, 176, 34, 5.5, 15, -1, (x, z) => (x < 139 || x > 161) && z > -28 && tree.bloom(bag(x), x, G + r() * 3, z, 2 + r() * 2, r, r() < 0.6 ? MOMO : '#f4c9c4'));
  scatter(137, 176, 20, 6, 13, 1, (x, z) => (x < 139 || x > 161) && tree.bloom(bag(x), x, G, z, 2 + r(), r, MOMO));
  scatter(136, 140, 6, 6, 16, -1, (x, z) => house(bag(x), glow, x, G, z, 2.4, 1.8, 1.4 + r()));
  scatter(160, 176, 10, 7, 15, -1, (x, z) => house(bag(x), glow, x, G, z, 2.4, 1.8, 1.4 + r()));
  // 五重の塔
  { const b = bag(160), x = 157, z = -27; for (let i = 0; i < 5; i++) { const s = 2.6 - i * 0.32, y = G + 1.2 + i * 2.3; b.box('#9c7b68', x, y + 4, z, s * 0.6, 1.8, s * 0.6); b.add(CONE(4), '#3b4a66', x, y + 5.3, z, 0, Math.PI / 4, 0, s * 0.95, 0.8, s * 0.95); } b.box('#8a7b68', x, G + 2.3, z, 2, 4.6, 2); b.cyl(KI, x, G + 17.3, z, 0.08, 1.8, 6); }
  // 三条大橋の上の行き交う人（欄干の奥を歩く舞台）
  for (let i = 0; i < 7; i++) { const x = 148 + i * 1.7; bag(x).box('#9a7248', x, 14.6, -20.4, 1.75, 0.2, 1.2); person(bag(x), x, 14.7, -20.4, [BENI, AI, KI, MATSU, MOMO][i % 5], { hat: i & 1 ? 'kasa' : '', ry: 1.57 }); pillar(x, -20.4, 14.6, '#8a7b68', 0.18); }

  for (const k in bags) group.add(bags[k].mesh(paint2()));
  group.add(glow.mesh(lit(), false));

  /* 手前の構図 */
  { // 川べりの柳。弓なりの枝から糸が垂れる
    const b = new Bag(), q = rng(12), x = 77.2, z = 0.2;
    b.stick('#4a3d2c', [x + 0.7, G, z], [x - 0.1, 10.6, z + 0.2], 0.5, 8, 0.7); b.stick('#4a3d2c', [x - 0.1, 10.6, z + 0.2], [x + 0.2, 13.6, z], 0.34, 8, 0.6);
    for (let i = 0; i < 22; i++) {
      const a = i * TAU / 22 + q() * 0.3, d = 1 + q() * 1.9, hang = 4.5 + q() * 3;
      let p = [x + 0.2, 13.4, z];
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, n = [x + 0.2 + Math.cos(a) * d * Math.sqrt(t), 13.4 + 2.6 * t - hang * t * t, z + Math.sin(a) * d * Math.sqrt(t)];
        b.stick(k < 2 ? '#4a3d2c' : '#8fae5c', p, n, 0.028, 4); p = n;
        if (k > 1) for (const e of [-1, 1]) b.ball(k & 1 ? '#8fae5c' : '#b4c878', n[0] + e * 0.08, n[1] - 0.14, n[2], 0.05, 0.19, 0.05);
      }
    }
    framer(group, b.mesh(paint().clone()), [[x, 14, z], [x, 12.4, z], [x, 10.5, z]]);
  }
}

/* ---- 天気。雨、雪、花びら、雪の足あと、狐火 ---- */
function weather({ group, anim, world }) {
  const r = rng(3), D = new THREE.Object3D();
  const rain = (() => {
    // 路面の波紋
    const ripples = new THREE.InstancedMesh(new THREE.TorusGeometry(0.2, 0.014, 3, 16).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eef6ea', transparent: true, opacity: 0.7, depthWrite: false }), 50);
    ripples.userData.fx = true; ripples.frustumCulled = false; group.add(ripples);
    return { ripples };
  })();
  const flakes = (n, x0, x1, z0, z1, color, size, speed, flat = 1) => {
    const seed = [];
    for (let i = 0; i < n; i++) seed.push([x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), r() * 10, 0.6 + r() * 0.8]);
    const geo = new THREE.OctahedronGeometry(size, 0); geo.scale(1, flat, 1);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color, fog: false }), n); m.userData.fx = true; m.frustumCulled = false; group.add(m);
    return { m, seed, speed };
  };
  const snow = flakes(800, 98, 138, -26, 4, '#ffffff', 0.062, 0.9), petal = flakes(220, 138, 172, -26, -6, '#f3a9b8', 0.11, 0.6, 0.35), plum = flakes(60, 20, 34, -2, 9, '#fbe9ea', 0.09, 0.5, 0.35);
  const fall = (f, t, top, h, drift) => {
    if (!f.m.visible) return;
    f.seed.forEach(([x, z, p, k], i) => { const y = (p - t * f.speed * k) % h; D.position.set(x + Math.sin(t * k + p) * drift, top - h + (y < 0 ? y + h : y), z + Math.cos(t * 0.7 * k + p) * drift); D.rotation.set(t * k + p, p, 0); D.scale.setScalar(k); D.updateMatrix(); f.m.setMatrixAt(i, D.matrix); });
    f.m.instanceMatrix.needsUpdate = true;
  };
  anim.push((t, w) => {
    const bx = w.ball.x, g = globalThis.HiroshigeGust?.(w.t) || 0;
    rain.ripples.visible = bx > 72 && bx < 101;
    if (rain.ripples.visible) {
      for (let i = 0; i < 50; i++) {
        const a = t * 2.2 + i * 0.37, k = a % 1, c = Math.floor(a), x = 79 + ((i * 7.31 + c * 3.7) % 19), z = roadZ(x) + ((i * 0.618 + c * 0.41) % 1 - 0.5) * 2.2, y = 10.93 + (x - 79) * 0.057;
        D.position.set(x, y + 0.03, z); D.rotation.set(0, 0, 0); D.scale.setScalar(0.2 + k); D.updateMatrix(); rain.ripples.setMatrixAt(i, D.matrix);
      }
      rain.ripples.instanceMatrix.needsUpdate = true;
    }
    snow.m.visible = bx > 90 && bx < 146; petal.m.visible = bx > 128; plum.m.visible = false;
    fall(snow, t, 21, 10, 0.35); fall(petal, t, 22, 9, 0.8); fall(plum, t, 16, 7, 0.6);
  });

  // 雪に残る玉の跡
  const N = 420, track = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 10), new THREE.MeshBasicMaterial({ color: '#8f8e92', transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), N);
  track.userData.fx = true; track.frustumCulled = false; track.count = 0; group.add(track);
  let head = 0, lx = 0, lz = 0, prev = 0;
  anim.push((t, w) => {
    const b = w.ball;
    if (w.t < prev) { head = 0; track.count = 0; } prev = w.t;
    if (!b.ground || b.dead || (b.mat !== 'snow') || Math.hypot(b.x - lx, b.z - lz) < 0.19) return;
    lx = b.x; lz = b.z;
    const nx = b.nx || 0, nz = b.nz || 0, ny = b.ny || 1;
    D.position.set(b.x - nx * 0.29, b.y - ny * 0.29, b.z - nz * 0.29); D.lookAt(D.position.x + nx, D.position.y + ny, D.position.z + nz); D.updateMatrix();
    track.setMatrixAt(head % N, D.matrix); head++; track.count = Math.min(head, N); track.instanceMatrix.needsUpdate = true;
  });

  // 王子の狐火。雪の中で立ち止まると、奥の榎の下に灯る
  const tree0 = new Bag(), ex = 117, ez = -18.5;
  tree0.stick('#2a2638', [ex, G, ez], [ex, 13.4, ez], 0.55, 8, 0.6);
  for (const [a, b, c] of [[-1.8, 15, 0.6], [1.6, 15.4, -0.4], [0.2, 16.4, 0.8], [-0.8, 15.8, -1], [2.4, 14.4, 0.8]]) { tree0.stick('#2a2638', [ex, 13, ez], [ex + a, b, ez + c], 0.18, 6, 0.3); tree0.ball('#e9effc', ex + a, b + 0.06, ez + c, 0.55, 0.13, 0.4); }
  group.add(tree0.mesh());
  const fox = new THREE.Group(), ember = new THREE.MeshBasicMaterial({ color: '#ffb23c', transparent: true, fog: false });
  for (let i = 0; i < 22; i++) {
    const o = new THREE.Group(), body = new Bag(), a = i * 2.39, d = 0.7 + (i % 5) * 0.55;
    body.ball('#e8a050', 0, 0.16, 0, 0.22, 0.14, 0.13); body.ball('#f4e2c0', 0.22, 0.3, 0, 0.1); for (const s of [-0.05, 0.05]) body.cone('#e8a050', 0.22, 0.42, s, 0.035, 0.11, 4); body.stick('#e8a050', [-0.18, 0.18, 0], [-0.42, 0.34, 0], 0.07, 6, 0.3);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), ember); flame.position.set(0.25, 0.85, 0); flame.userData.fx = true;
    o.add(body.mesh(lit(), false), flame); o.position.set(ex + Math.cos(a) * d * 1.3, 11.4, ez + 1 + Math.sin(a) * d); o.rotation.y = a; fox.add(o);
  }
  { const b = new Bag(); b.cyl('#c9c8c4', ex, 8, ez + 1, 3.6, 6.7, 14); group.add(b.mesh()); }
  group.add(fox);
  let calm = 0;
  anim.push((t, w) => {
    const b = w.ball, near = b.x > 103 && b.x < 134 && !b.dead && Math.hypot(b.vx, b.vz) < 0.5;
    calm = Math.min(1, Math.max(0, calm + (near ? 0.01 : -0.004)));
    fox.visible = calm > 0.25;
    if (!fox.visible) return;
    ember.opacity = smooth(0.25, 0.8, calm);
    fox.children.forEach((o, i) => { o.position.y = 11.4 + Math.abs(Math.sin(t * 2 + i)) * 0.08; o.children[1].position.y = 0.85 + Math.sin(t * 5 + i * 1.7) * 0.12; o.children[1].scale.setScalar(0.8 + 0.3 * Math.sin(t * 11 + i * 3)); });
  });

  // 近づくと灯る道の提灯
  const lamps = [];
  for (const [x, y, z] of [[105, 14.4, -15.2], [108, 14.4, -5], [113.5, 14, -13], [117, 13.2, -10], [120, 12.6, -14.2], [123, 12.5, -16], [127, 12.5, -16], [131, 12.5, -9]]) {
    const b = new Bag(); b.cyl(SUMI, x, y + 0.5, z, 0.04, 1.4, 6); group.add(b.mesh());
    const m = new THREE.MeshBasicMaterial({ color: '#c4b49a' }), l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), m); l.scale.y = 1.35; l.position.set(x, y + 1.3, z); group.add(l);
    lamps.push({ l, m, on: 0 });
  }
  const off = new THREE.Color('#c4b49a'), on = new THREE.Color('#ffab3d');
  anim.push((t, w) => { for (const q of lamps) { if (Math.hypot(w.ball.x - q.l.position.x, w.ball.z - q.l.position.z) < 5) q.on = Math.min(1, q.on + 0.03); else if (w.t < 0.1) q.on = 0; q.m.color.copy(off).lerp(on, q.on).multiplyScalar(1 + q.on * 0.25 * Math.sin(t * 7 + q.l.position.x)); } });

  // 坂を駆ける人。傘をすぼめ、笠を押さえて走る
  const slope = new Bag(), runners = [];
  const bank = (x) => 10.7 + (x - 79) * 0.055;
  const lanes = [[-3.4, -0.6], [3.3, -2.4]];   // 道の奥の土手と、手前の一段低い土手
  for (const [dz, dy] of lanes) scarp(slope, 81, 98, (x) => roadZ(x) + dz, 0.6, (x) => bank(x) + dy - 0.15, 0.6, { colors: ['#7d7a5c', '#a99c74', '#a99c74'], cuts: () => [0.12, 0.5] }, '#d9d0b0', 0.6);
  group.add(slope.mesh(paint2()));
  for (const [i, c] of [AI, '#f0e4c6', KOGE, BENI, AI2, '#8d7a52'].entries()) {
    const b = new Bag(), k = 2.5, s = k / 2.1; person(b, 0, 0.16 * k, 0, c, { k, hat: '' });
    for (const e of [-1, 1]) b.stick(HADA, [0, 0.36 * k, e * 0.06 * k], [e * 0.24 * k, 0, e * 0.1 * k], 0.045 * k);
    if (i % 3 !== 2) b.cone(KI, 0.04 * k, 1.16 * k, 0, 0.2 * k, 0.11 * k, 12);
    if (i & 1) b.cone('#d8c38a', -0.25 * s, 1.35 * s, 0, 0.62 * s, 0.34 * s, 12, 0, 0, 0.6); else if (i % 3 === 2) { b.cone(KI, -0.2 * s, 1.4 * s, 0, 0.55 * s, 0.45 * s, 12, 0, 0, 0.7); b.stick(SUMI, [0.1 * s, 0.7 * s, 0], [-0.2 * s, 1.4 * s, 0], 0.035); }
    const m = b.mesh(); m.rotation.z = -0.32; group.add(m); runners.push(m);
  }
  anim.push((t) => { runners.forEach((m, i) => { const [dz, dy] = lanes[i < 4 ? 0 : 1], n = i < 4 ? i / 4 : (i - 4) / 2 + 0.2, x = 82 + ((t * (1.6 + (i % 3) * 0.2) + n * 15) % 15); m.position.set(x, bank(x) + dy - 0.15 + Math.abs(Math.sin(t * 9 + i)) * 0.14, roadZ(x) + dz); }); });
}

/* ---- 版画の下ごしらえ ---- */
let mainCamera = null;
function print({ group, anim, world }) {
  // 面の影は落とさないので、玉の真下の影だけを自分で置く
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.29, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2c2833', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  shade.renderOrder = 3; group.add(shade);
  const UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3();
  anim.push((t, w) => {
    const b = w.ball, h = world.below(b.x, b.y, b.z);
    shade.visible = !b.dead && !b.smashed && Number.isFinite(h) && b.y > h - 0.3;
    if (!shade.visible) return;
    if (b.ground) { N.set(b.nx || 0, b.ny || 1, b.nz || 0).normalize(); shade.position.set(b.x - N.x * 0.27, b.y - N.y * 0.27, b.z - N.z * 0.27); shade.quaternion.setFromUnitVectors(UP, N); shade.scale.setScalar(1); }
    else { shade.position.set(b.x, h + 0.02, b.z); shade.quaternion.identity(); shade.scale.setScalar(Math.max(0.6, 1 - (b.y - h) * 0.08)); }
  });
  // 本体を描いた先の絵を覚える。OutputPass がここへ書くので、後段では周辺のぼけと暗がりが入る前の絵が読める
  const probe = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false }));
  probe.frustumCulled = false;
  probe.onBeforeRender = (renderer, scene, camera, geo, material) => { const rt = renderer.getRenderTarget(); if (rt && camera === mainCamera && material === probe.material) uniforms.tPre.value = rt.texture; };
  group.add(probe);
  // 隅の影を作らせない
  let done = false;
  anim.push(() => { if (done) return; done = true; group.traverse((o) => { o.userData.fx = true; }); });
}

/* ---- 仕掛けの姿 ---- */
function mover(m, kit) {
  const o = new THREE.Group(), b = new Bag(), { anim } = kit;
  const follow = () => { o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z); anim.push(() => o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z)); };
  if (m.skin === 'yari') {
    // 毛槍を担いだ奴。当たる高さは体、毛は上で揺れる
    person(b, 0, 0, 0, AI, { k: 1.35, obi: SHIRO });
    b.stick(SUMI, [0.2, 0.4, 0], [0.2, 2.5, 0], 0.035);
    const tuft = new Bag(); tuft.ball(SUMI, 0, 0.18, 0, 0.2, 0.34, 0.2); tuft.ball(BENI, 0, -0.14, 0, 0.11); tuft.cone(SHIRO, 0, 0.56, 0, 0.08, 0.24, 6);
    const t2 = tuft.mesh(); t2.position.set(0.2, 2.5, 0); o.add(b.mesh(), t2); follow();
    anim.push((t) => { t2.rotation.z = Math.sin(t * 5 + m.a[0]) * 0.22; });
  } else if (m.skin === 'kasabito') {
    person(b, 0, 0, 0, KOGE, { k: 1.1 }); b.cone(KI, 0.08, 1.16, 0.08, 0.56, 0.26, 14, 0.15, 0, -0.2); b.stick(SUMI, [0.05, 0.6, 0.05], [0.09, 1.1, 0.09], 0.02);
    o.add(b.mesh()); follow(); anim.push((t) => { o.rotation.z = (globalThis.HiroshigeGust?.(t) || 0) * 0.18; });
  } else if (m.skin === 'fish') {
    // 魚を盛った盥
    b.add(CYL(16, 1.15), '#bfa47e', 0, 0.16, 0, 0, 0, 0, m.r * 0.85, 0.32, m.r * 0.85);
    for (const y of [0.08, 0.27]) b.add(prim('hoop', () => new THREE.TorusGeometry(1, 0.06, 6, 24)), SUMI, 0, y, 0, Math.PI / 2, 0, 0, m.r * 0.93, m.r * 0.93, m.r * 0.6);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; b.ball(i & 1 ? '#5c88b0' : '#c8d6e0', Math.cos(a) * 0.14, 0.4, Math.sin(a) * 0.14, 0.2, 0.07, 0.08); }
    b.ball(BENI, 0, 0.47, 0, 0.19, 0.08, 0.1); b.cone(BENI, -0.2, 0.47, 0, 0.09, 0.14, 4, 0, 0, Math.PI / 2);
    o.add(b.mesh()); o.position.set(m.x, m.y, m.z);
  } else if (m.skin === 'toro') {
    b.cyl('#8d93a8', 0, 0.12, 0, m.r, 0.24, 8); b.cyl('#a2a8bc', 0, 0.45, 0, m.r * 0.5, 0.5, 8); b.box('#a2a8bc', 0, 0.74, 0, m.r * 1.5, 0.1, m.r * 1.5);
    b.cone('#6d7390', 0, 1.2, 0, m.r * 1.3, 0.3, 4, 0, YAW, 0); b.ball(SHIRO, 0, 1.33, 0, 0.24, 0.1, 0.24);
    const l = new Bag(); l.box('#ffcf72', 0, 0.93, 0, m.r * 1.05, 0.27, m.r * 1.05);
    o.add(b.mesh(), l.mesh(lit(), false)); o.position.set(m.x, m.y, m.z);
  } else if (m.type === 'spring') {
    // 大きな番傘。乗ると沈んで跳ね上げる
    const top = new THREE.Group();
    b.cone('#647ea4', 0, -0.1, 0, m.r * 1.15, 0.24, 24);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; b.stick(SUMI, [0, 0.03, 0], [Math.cos(a) * m.r * 1.15, -0.2, Math.sin(a) * m.r * 1.15], 0.012, 4); }
    b.add(prim('ring', () => new THREE.TorusGeometry(1, 0.05, 6, 32)), SHIRO, 0, -0.09, 0, Math.PI / 2, 0, 0, m.r * 0.6, m.r * 0.6, 0.3);
    top.add(b.mesh()); const s = new Bag(); s.cyl(KI, 0, -0.6, 0, 0.07, 1.1, 6); o.add(top, s.mesh()); o.position.set(m.x, m.y + 0.24, m.z);
    anim.push((t, w) => { const a = w.t - m.hit, k = a >= 0 && a < 0.8 ? Math.sin(a * 16) * Math.exp(-a * 5) : 0; top.position.y = k * 0.7; top.rotation.y = a >= 0 && a < 1.5 ? (1.5 - a) ** 2 * 5 : t * 0.5; });
  } else if (m.type === 'tray') {
    const koi = m.skin === 'koi';
    b.box(koi ? '#9a7868' : '#c0a580', 0, -m.th / 2 - 0.005, 0, m.hw * 2, m.th, m.hd * 2);
    for (let i = -m.hw + 0.3; i < m.hw; i += 0.45) b.box(koi ? '#b89a86' : '#6f5d50', i, 0.004, 0, 0.05, 0.008, m.hd * 2 - 0.1);
    // 奥と左右の柵。開く側は床の印だけ
    for (const s of [-1, 1]) b.box(koi ? KI : KOGE, 0, 0.45, s * (m.hd - 0.05), m.hw * 2, 0.1, 0.1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(koi ? KI : KOGE, sx * (m.hw - 0.06), 0.25, sz * (m.hd - 0.06), 0.11, 0.5, 0.11);
    const gates = ['w', 'e'].map((k) => { const gb = new Bag(); gb.box(koi ? KI : KOGE, 0, 0.45, 0, 0.1, 0.1, m.hd * 2); gb.box(koi ? KI : KOGE, 0, 0.23, 0, 0.07, 0.07, m.hd * 2); const g = gb.mesh(); g.position.x = (k === 'w' ? -1 : 1) * (m.hw - 0.05); o.add(g); return [k, g]; });
    anim.push(() => { for (const [k, g] of gates) g.position.y += ((m.open.includes(k) ? -0.55 : 0) - g.position.y) * 0.2; });
    if (koi) {
      // 大きな緋鯉が台を背負って空を泳ぐ
      const fish = new Bag(), len = 4.4;
      for (let i = 0; i < 11; i++) { const t = i / 11, x = -len / 2 + t * len, q = Math.sin(Math.PI * (0.16 + t * 0.8)) * 0.95; fish.add(CYL(14), i < 3 ? (i === 2 ? KI : '#d9503a') : i & 1 ? BENI : '#e8ddc0', x, -1, 0, 0, 0, -Math.PI / 2, q * 0.75, len / 11 + 0.01, q); }
      for (const s of [-1, 1]) { fish.ball(SHIRO, -len / 2 + 0.5, -0.82, s * 0.66, 0.24, 0.24, 0.1); fish.ball(SUMI, -len / 2 + 0.46, -0.82, s * 0.74, 0.13, 0.13, 0.07); fish.cone(AI2, 0, -1.45, s * 0.85, 0.3, 0.8, 4, s * 1.9, 0, -0.8); }
      const tail = new Bag(); for (const s of [-1, 1]) tail.cone(BENI, 0.55, s * 0.36, 0, 0.3, 1.2, 4, 0, 0, -Math.PI / 2 + s * 0.6);
      const tm = tail.mesh(); tm.position.set(len / 2, -1, 0); o.add(fish.mesh(), tm);
      anim.push((t) => { tm.rotation.y = Math.sin(t * 4) * 0.35; });
    } else {
      // 輿の下に4人の人足。かけ声で上下する
      const men = new Bag();
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (m.hw - 0.2), z = sz * (m.hd + 0.12); person(men, x, -1.35, z, HADA, { k: 1.45, obi: SHIRO }); men.ball(SHIRO, x, -0.04, z, 0.12, 0.06, 0.12); }
      for (const sz of [-1, 1]) men.box(KOGE, 0, -0.17, sz * (m.hd + 0.05), m.hw * 2 + 1, 0.12, 0.14);
      const mm = men.mesh(); o.add(mm);
      anim.push((t) => { mm.position.y = m.going ? Math.abs(Math.sin(t * 7)) * -0.09 : 0; });
    }
    o.add(b.mesh()); follow();
  } else return null;
  return o;
}

// 欄干。橋は朱と木、峠と街道は木の柵、庄野は竹、雪の上は雪をかぶる
function rails(list) {
  const b = new Bag(), v = new THREE.Vector3(), M = new THREE.Matrix4(), unit = prim('unit', () => new THREE.BoxGeometry(2, 2, 2));
  for (const q of list) {
    const [x, y, z] = q.c, col = x < 16 || x > 146 ? '#8b715c' : x > 78 && x < 98 ? '#8b9078' : x > 100 && x < 136 ? '#6c6b74' : '#8b715c';
    const g = piece(unit, col);
    M.makeBasis(v.clone().set(...q.u).multiplyScalar(q.e[0]), v.clone().set(...q.v).multiplyScalar(q.e[1]), v.clone().set(...q.w).multiplyScalar(q.e[2])).setPosition(x, y, z);
    g.applyMatrix4(M); b.list.push(g);
    if (x > 100 && x < 136) { const s = piece(unit, SHIRO); M.makeBasis(v.clone().set(...q.u).multiplyScalar(q.e[0]), v.clone().set(...q.v).multiplyScalar(q.e[1] * 0.16), v.clone().set(...q.w).multiplyScalar(q.e[2] * 1.35)).setPosition(x + q.v[0] * q.e[1], y + q.v[1] * q.e[1], z + q.v[2] * q.e[1]); s.applyMatrix4(M); b.list.push(s); }
  }
  return b.mesh();
}

// 中間点は一里塚の灯籠。通ると灯る
function check(c, i, { anim }) {
  const g = new THREE.Group(), b = new Bag(), x = c.x + 0.2, z = c.z + 0.2, y = c.h;
  b.box('#8d877c', x, y + 0.1, z, 0.34, 0.2, 0.34); b.box('#a7a193', x, y + 0.45, z, 0.16, 0.55, 0.16); b.cone(SUMI, x, y + 1.14, z, 0.3, 0.2, 4, 0, YAW, 0);
  const m = new THREE.MeshBasicMaterial({ color: '#5a5148' }), l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.28), m); l.position.set(x, y + 0.88, z); g.add(b.mesh(), l);
  // 道を横切る白い線
  const lm = new THREE.MeshBasicMaterial({ color: '#f7f3ea', transparent: true, opacity: 0.5, depthWrite: false }), line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, c.d - 0.5), lm);
  line.rotation.x = -Math.PI / 2; line.position.set(c.x + c.w / 2, y + 0.02, c.z + c.d / 2); line.userData.fx = true; g.add(line);
  const off = new THREE.Color('#5a5148'), on = new THREE.Color('#ffc050');
  anim.push((t, w) => { const k = w.checkIndex >= i; m.color.copy(k ? on : off); lm.color.copy(k ? on : off); lm.opacity = k ? 0.8 : 0.45; });
  return g;
}

function goal(G0, { anim }) {
  const g = new THREE.Group(), b = new Bag(), x = G0.x + G0.w / 2, z = G0.z + G0.d / 2, y = G0.h;
  for (const [r, c, h] of [[1.05, SHIRO, 0.012], [0.86, '#5c7298', 0.018], [0.6, SHIRO, 0.024], [0.34, BENI, 0.03]]) b.cyl(c, x, y + h / 2, z, r, h, 32);
  for (const s of [-1, 1]) { b.cyl('#8b715c', x + s * 1.1, y + 1.3, z - s * 1.1, 0.13, 2.6, 10); }
  b.stick('#8b715c', [x - 1.45, y + 2.55, z + 1.45], [x + 1.45, y + 2.55, z - 1.45], 0.13); b.stick(SUMI, [x - 1.7, y + 2.85, z + 1.7], [x + 1.7, y + 2.85, z - 1.7], 0.11);
  g.add(b.mesh());
  const l = new Bag(); for (const k of [-0.6, 0, 0.6]) l.ball('#ffd9a0', x + k, y + 2.1, z - k, 0.2, 0.27, 0.2);
  const lm = l.mesh(lit(), false); g.add(lm);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffd36a' })); ring.rotation.x = Math.PI / 2; g.add(ring);
  anim.push((t) => { ring.position.set(x, y + 0.2 + (t * 0.6 % 1) * 1.1, z); ring.scale.setScalar(1 - (t * 0.6 % 1) * 0.4); });
  return g;
}

/* ---- 光と刷り ---- */
// x, 一文字ぼかし, 地平の紅, 夜, 太陽の色, 太陽の強さ, 霞の色
const HOURS = [
  [0, '#2e5c98', '#e08a6a', 0, '#ffd9b8', 2.0, '#e7b9a4'], [14, '#35659c', '#e3a076', 0, '#ffe6c4', 2.2, '#e6c7aa'], [34, '#2f67a4', '#d8d0a8', 0, '#fff6e2', 2.4, '#b9cfd2'],
  [62, '#1d5a96', '#cfe0dc', 0, '#fff8ec', 2.4, '#a9c8d8'], [84, '#6e777c', '#b4b8b4', 0, '#d6d8d4', 1.5, '#8d9292'], [99, '#4c4e56', '#98969a', 0.2, '#c9c4e0', 1.3, '#77809c'],
  [106, '#020203', '#6c6c70', 1, '#f6f3ea', 1.25, '#8b8c92'], [133, '#020203', '#74747a', 1, '#f6f3ea', 1.25, '#8b8c92'], [144, '#b8705c', '#d9b49a', 0, '#ffe2cc', 2.1, '#f0c4c0'], [170, '#b8705c', '#dcc0a4', 0, '#fff0da', 2.3, '#eed2c8'],
];
const uniforms = { uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uNight: { value: 0 }, tPre: { value: null }, tTitle: { value: null }, uInk: { value: 1 }, uRain: { value: 0 }, uFall: { value: 0 }, uGust: { value: 0 } };
// 画面の隅の題の札。墨の枠の紙に場面の名と、文字のない小さな朱の印
const PLACES = [[23.8, '日本橋'], [50, '箱根'], [78, '大井川'], [101, '庄野'], [135, '蒲原'], [1e9, '京']];
const title = (text) => once('title' + text, () => Object.assign(canvasTex(256, (g, s) => {
  g.fillStyle = '#2c2833'; g.fillRect(0, 0, s, s); g.fillStyle = '#efe5cb'; g.fillRect(9, 4, s - 18, s - 8);
  g.save(); g.scale(3, 1); g.fillStyle = '#2c2833'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 54px "Hiragino Mincho ProN", "Yu Mincho", serif';
  [...text].forEach((ch, i) => g.fillText(ch, s / 6, 42 + i * 58)); g.restore(); g.fillStyle = '#b5523f'; g.fillRect(84, 208, 88, 30);
}), { colorSpace: THREE.NoColorSpace }));
const c0 = new THREE.Color(), c1 = new THREE.Color();
let hourX = null;
function mood(t, w, env) {
  const x = w.ball.x;
  mainCamera = env.camera; env.bloom.strength = 0;
  uniforms.uInk.value = x > 79 && x < 100 ? 0.3 : 1;
  uniforms.uRain.value = smooth(76, 81, x) * (1 - smooth(98, 102, x)); uniforms.uFall.value = (w.t * 1100) % 10000; uniforms.uGust.value = globalThis.HiroshigeGust?.(w.t) || 0;
  uniforms.tTitle.value = title(PLACES.find((p) => x < p[0])[1]);
  hourX = hourX === null || Math.abs(x - hourX) > 8 ? x : hourX + (x - hourX) * Math.min(1, env.dt * 3);
  let i = 0; while (i < HOURS.length - 2 && hourX > HOURS[i + 1][0]) i++;
  const a = HOURS[i], b = HOURS[i + 1], k = smooth(a[0], b[0], hourX);
  const mix = (j, out) => out.set(a[j]).lerp(c1.set(b[j]), k);
  mix(1, uniforms.uTop.value); mix(2, uniforms.uLow.value); uniforms.uNight.value = a[3] + (b[3] - a[3]) * k;
  mix(4, env.sun.color); env.sun.intensity = a[5] + (b[5] - a[5]) * k; mix(6, env.haze.color);
  env.haze.near = 24; env.haze.far = 66;
  // トゥーンは映り込みを使わないので、影の側は空の照り返しで起こす
  const night = uniforms.uNight.value;
  env.fill.intensity = 1.75 - night * 0.2;
  env.fill.color.set('#fff8ee').lerp(c1.set('#fbfaf6'), night);
  env.fill.groundColor.set('#b9a58c').lerp(c1.set('#8b8b90'), night);
  // 手前の大きなものは、玉に重なりそうになったら薄くする
  P3.set(w.ball.x, w.ball.y, w.ball.z).project(env.camera);
  for (const f of framers) {
    let near = 9;
    for (const p of f.points) { V3.copy(p).project(env.camera); near = Math.min(near, Math.hypot((V3.x - P3.x) * env.camera.aspect, V3.y - P3.y)); }
    const want = 0.16 + 0.84 * smooth(0.22, 0.62, near);
    f.mesh.material.opacity += (want - f.mesh.material.opacity) * 0.15;
    f.mesh.material.depthWrite = f.mesh.material.opacity > 0.9;
  }
}

const post = {
  uniforms,
  fragmentShader: `uniform sampler2D tDiffuse, tPre, tTitle; uniform vec2 px; uniform vec3 uTop, uLow; uniform float uNight, uInk, uRain, uFall, uGust; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float rain(vec2 q, float slant, float gap, float len, float seed){
      vec2 r = vec2(q.x - q.y * slant, q.y + uFall);
      float c = floor(r.x / gap), x = (fract(r.x / gap) - .2 - .6 * h(vec2(c, seed))) * gap, y = fract(r.y / len + h(vec2(c, seed + 3.)));
      return (1. - smoothstep(.25, 1.05, abs(x))) * smoothstep(.0, .12, y) * (1. - smoothstep(.62, .8, y));
    }
    float sharp;
    vec3 src(vec2 p){ return sharp > .5 ? texture2D(tPre, p).rgb : texture2D(tDiffuse, p).rgb; }
    void main(){
      // 刷る前の絵が読めているかを、ぼけも暗がりもかからない画面の中央で確かめる
      vec3 a = texture2D(tPre, vec2(.5)).rgb; a = mix(vec3(dot(a, vec3(.3,.59,.11))), a, 1.1); a = mix(a, a*a*(3.-2.*a), .22);
      sharp = step(distance(a, texture2D(tDiffuse, vec2(.5)).rgb), .05);
      float unit = max(1., 1. / px.y / 760.);
      vec2 q = v / px / unit;
      // 手で彫った線のゆらぎと、版のわずかなずれ
      vec2 jit = (vec2(n(q * .09), n(q * .09 + 17.)) - .5) * px * unit * 1.7;
      vec3 c = src(v + jit + px * unit * vec2(.8, -.5));
      vec2 d = px * unit * (.55 + .9 * n(q * .035 + 5.)) * mix(1.45, .6, smoothstep(.15, .85, v.y));
      vec3 gx = src(v+jit+vec2(d.x,0.)) - src(v+jit-vec2(d.x,0.)), gy = src(v+jit+vec2(0.,d.y)) - src(v+jit-vec2(0.,d.y));
      float e = length(abs(gx) + abs(gy));
      // 淡い刷り。黒を浮かせ、彩度を少し落として、生成りの紙に乗せる
      float L = dot(c, vec3(.3,.55,.15));
      vec3 day = mix(vec3(L), c, .9);
      day = 1. - (1. - day) * .9;
      day *= vec3(.975,.945,.87);
      // 夜は墨の濃淡と紙の白にし、赤と黄だけ残す
      float lamp = smoothstep(.10,.34, c.r - c.b);
      vec3 night = mix(c, mix(vec3(.085,.085,.1), vec3(.97,.955,.915), smoothstep(.05,.86,L)), .9 * (1. - lamp));
      c = mix(day, night, uNight);
      c = mix(c, vec3(.13,.11,.16), smoothstep(.07,.30,e) * mix(.8,.6,uNight) * uInk);
      float wet = max(rain(q, .24 + uGust * .3, 11., 330., 1.), rain(q, .52 + uGust * .45, 17., 250., 9.) * .85);
      c = mix(c, vec3(.14,.17,.22), wet * uRain * (.52 + uGust * .25));
      float wob = (n(q * vec2(.006,.03)) - .5) * .04;
      // 上の一文字ぼかしと、その下の紙の空、地平の紅
      float band = smoothstep(.64,.78, v.y + wob) * (1. - smoothstep(.80,.93, v.y + wob));
      c = mix(c, uLow, band * .26 * (1. - uNight));
      float sky = smoothstep(.77,.93, v.y + wob);
      c = mix(c, vec3(.94,.91,.82), sky * .55 * (1. - uNight));
      c = mix(c, uTop, smoothstep(mix(.885,.83,uNight), mix(.99,.975,uNight), v.y + wob) * mix(.95,1.,uNight));
      // ばれんの跡、紙の繊維、空にだけ薄く板の木目
      vec2 cell = q / 130., f = fract(cell) - .5 - (vec2(h(floor(cell)), h(floor(cell) + 3.)) - .5) * .4;
      float ring = sin(length(f) * 90. + n(q * .02) * 6.) * smoothstep(.6,.15, length(f));
      c *= 1. + ring * .012 * n(q * .006);
      c *= .965 + .045 * n(q * .55) + .03 * n(q * vec2(.07,.8)) - .008;
      c = mix(c, c * .9, smoothstep(.55,.8, n(q * vec2(.004,.16) + n(q * .012) * 2.)) * smoothstep(.72,.9, v.y) * .7);
      float fib = smoothstep(.83,.9, n(q * vec2(.5,.06) + 31.)) + smoothstep(.83,.9, n(q * vec2(.06,.5) + 77.));
      c = mix(c, vec3(.97,.94,.86), fib * .045);
      // 版面の外の紙の余白と、墨の枠
      vec2 edge = min(v, 1. - v) / px / unit;
      float m = min(edge.x, edge.y);
      c = mix(c, vec3(.13,.11,.16), 1. - smoothstep(.5, 1.6, abs(m - 9.)));
      c = mix(vec3(.93,.89,.78) * (.97 + .05 * n(q * .4)), c, step(8., m));
      // 題の札
      vec2 size = vec2(46., 138.), o = vec2(1. / px.x / unit - size.x - 26., 1. / px.y / unit - size.y - 92.), t = (q - o) / size;
      if (all(greaterThan(t, vec2(0.))) && all(lessThan(t, vec2(1.)))) c = texture2D(tTitle, t).rgb * (.95 + .06 * n(q * .5));
      gl_FragColor = vec4(c, 1.);
    }`,
};

export default {
  ground: G, dust: [0.05, 0.025, '#fff4dc'], skirt: (w) => (w.cell.mat === 'table' ? 0.35 : 1.1), thick: 0.4,
  floor: TINT, trim: { color: '#262029', roughness: 1 },
  mat(name) { return toon({ map: tx('f' + texOf(name), 512, floorTex[texOf(name)]), vertexColors: true }); },
  side(name) { return toon({ color: SIDEC[name] || SIDEC.main, side: THREE.DoubleSide }); },
  paint(s, u, v, p) {
    const t = TINT[s.skin] || TINT.main, c = new THREE.Color(t[0]);
    // 道の端を濃くして、縁がわかるようにする
    const edge = Math.abs(v - 0.5) * 2;
    if (edge > 0.86) c.multiplyScalar(0.62);
    return c;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#1d3a6e'); q.addColorStop(0.5, '#8fb0c8'); q.addColorStop(1, '#f0c3a0'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  rails, mover, check, goal, mood, post,
  build(kit) { hourX = null; scenery(kit); weather(kit); print(kit); },
};
