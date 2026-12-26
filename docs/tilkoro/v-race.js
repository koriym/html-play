// 「夜明けまでの大レース」の見た目。模型の町を一周しながら、昼 → 夕立 → 夜 → 霧の森 → 夜明けと移る。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h), V3 = (x, y, z) => new THREE.Vector3(x, y, z), GY = -5;
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const R = rng(2323), rr = (a, b) => a + R() * (b - a), pick = (l) => l[Math.floor(R() * l.length)];
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const smooth = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const fx = (o) => { o.userData.fx = true; return o; };

/* ---- 色を頂点に焼いて 1 つの形にまとめる ---- */
const D = new THREE.Object3D();
const BOX = () => once('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top = 1) => once('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = (d) => once('ball' + d, () => new THREE.IcosahedronGeometry(1, d));
const M0 = () => once('m0', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true }));
const GLOW = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true }));
class Bag {
  constructor() { this.list = []; }
  add(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
    for (let i = 0; i < n; i++) k.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); this.list.push(g); return this;
  }
  box(c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 10, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  taper(c, x, y, z, r, h, top, n = 8) { return this.add(CYL(n, top), c, x, y, z, 0, 0, 0, r, h, r); }
  cone(c, x, y, z, r, h, n = 7) { return this.add(CYL(n, 0.02), c, x, y, z, 0, 0, 0, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, d = 1) { return this.add(BALL(d), c, x, y, z, 0, 0, 0, r, sy, sz); }
  stick(c, a, b, r, n = 5) {
    const v = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize()));
    return this.add(CYL(n), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  roof(c, x, y, z, w, d, h, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    this.add(g, c, x, y, z, 0, ry); g.dispose(); return this;
  }
  mesh(m = M0(), shadow = true) {
    const o = new THREE.Mesh(mergeGeometries(this.list), m); o.castShadow = o.receiveShadow = shadow; this.list.forEach((g) => g.dispose()); return o;
  }
}

/* ---- 道の模様。横（絵の縦）は道の幅いっぱい、縦（絵の横）は 8 マスで 1 周 ---- */
const W = 1024, H = 512;
function roadTex(key, draw, srgb = true) {
  return once('road_' + key, () => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), rng(key.length * 97 + key.charCodeAt(0)));
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
const fill = (g, c, x = 0, y = 0, w = W, h = H) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const speckle = (g, r, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '10,10,20' : '255,250,240'},${a * r()})`; g.fillRect(r() * W, r() * H, 2 + r() * 4, 2 + r() * 4); } };
const kerbs = (g, a, b, n = 64, h = 54) => { for (let i = 0; i < W / n; i++) for (const y of [0, H - h]) fill(g, i % 2 ? a : b, i * n, y, n, h); };
const dashes = (g, c, h = 14) => { for (let x = 20; x < W; x += 256) fill(g, c, x, H / 2 - h / 2, 128, h); };
const ROAD = {
  asphalt(g, r) { fill(g, '#5c6270'); speckle(g, r, 5000, 0.28); kerbs(g, '#e23a30', '#f6f2e8'); fill(g, '#f6f2e8', 0, 62, W, 8); fill(g, '#f6f2e8', 0, H - 70, W, 8); dashes(g, '#f6f2e8'); },
  pit(g, r) {
    for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) fill(g, (i + j) % 2 ? '#cfd3da' : '#aab0bc', i * 64, j * 64, 62, 62);
    fill(g, '#f4c020', 0, 40, W, 22); fill(g, '#f4c020', 0, H - 62, W, 22); for (let x = 0; x < W; x += 48) fill(g, '#2a2c34', x, 40, 24, 22), fill(g, '#2a2c34', x + 24, H - 62, 24, 22);
    speckle(g, r, 1500, 0.2);
  },
  sea(g, r) {
    fill(g, '#e2cfa8'); speckle(g, r, 4000, 0.25);
    for (const y of [0, H - 80]) { fill(g, '#2a86b8', 0, y, W, 80); for (let x = 0; x < W; x += 92) { g.fillStyle = '#f2ece0'; g.beginPath(); g.roundRect(x + 6, y + 10, 78, 60, 20); g.fill(); } }
    g.strokeStyle = '#2a86b8'; g.lineWidth = 12; g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, H / 2 + Math.sin(x / W * TAU * 4) * 26); g.stroke();
  },
  wet(g, r) {
    fill(g, '#242a3a'); speckle(g, r, 3000, 0.2); kerbs(g, '#8a2a36', '#8a93a8', 64, 46); dashes(g, '#9aa6c0');
    for (let i = 0; i < 40; i++) { const y = 60 + r() * (H - 120); g.fillStyle = `rgba(150,190,255,${0.06 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * W, y, 40 + r() * 80, 8 + r() * 16, 0, 0, TAU); g.fill(); }
  },
  // 濡れた面に映る灯り
  wetGlow(g, r) {
    fill(g, '#000');
    for (let i = 0; i < 20; i++) {
      const x = r() * W, y = 70 + r() * (H - 140), l = 140 + r() * 260, hue = i % 2 ? '255,40,40' : '245,240,255';
      for (const dx of [0, -W]) { const q = g.createLinearGradient(x + dx, 0, x + dx + l, 0); q.addColorStop(0, `rgba(${hue},0)`); q.addColorStop(0.2, `rgba(${hue},.9)`); q.addColorStop(1, `rgba(${hue},0)`); g.fillStyle = q; for (let k = 0; k < 6; k++) g.fillRect(x + dx + r() * 30, y + k * 4 - 12, l * (0.5 + r() * 0.5), 2 + r() * 2); }
    }
  },
  stone(g, r) {
    fill(g, '#5a5058');
    for (let j = 0; j < 10; j++) for (let i = -1; i < 18; i++) { const v = 150 + r() * 80 | 0; g.fillStyle = `rgb(${v},${v * 0.9 | 0},${v * 0.82 | 0})`; g.beginPath(); g.roundRect(i * 60 + (j % 2) * 30 + 4, j * 52 + 2, 52, 44, 16); g.fill(); }
    fill(g, '#d8a860', 0, 0, W, 22); fill(g, '#d8a860', 0, H - 22, W, 22);
  },
  night(g, r) { fill(g, '#2c3046'); speckle(g, r, 4000, 0.2); kerbs(g, '#c83a58', '#e8e4f0', 64, 40); dashes(g, '#ffd870'); },
  nightGlow(g) {
    fill(g, '#000'); fill(g, '#2ae0ff', 0, 48, W, 8); fill(g, '#ff9a2a', 0, H - 56, W, 8);
    for (let x = 0; x < W; x += 256) { fill(g, '#ffd860', x + 20, H / 2 - 7, 128, 14); g.fillStyle = 'rgba(120,200,255,.5)'; g.beginPath(); g.moveTo(x + 150, H / 2 - 60); g.lineTo(x + 210, H / 2); g.lineTo(x + 150, H / 2 + 60); g.lineTo(x + 176, H / 2); g.fill(); }
  },
  leaf(g, r) {
    fill(g, '#6a4c34'); speckle(g, r, 3000, 0.3);
    for (let i = 0; i < 700; i++) { const x = r() * W, y = r() * H, edge = Math.abs(y - H / 2) / (H / 2); if (r() > 0.25 + edge * 0.75) continue; g.fillStyle = ['#d8722a', '#e0a830', '#a8442a', '#6a8a3a', '#c89838'][i % 5]; g.beginPath(); g.ellipse(x, y, 8 + r() * 12, 4 + r() * 6, r() * TAU, 0, TAU); g.fill(); }
  },
  dawn(g, r) { fill(g, '#6a5c68'); speckle(g, r, 4000, 0.25); kerbs(g, '#f0b030', '#fff4e0'); dashes(g, '#fff4e0'); for (const y of [90, H - 100]) fill(g, '#ff9a70', 0, y, W, 10); },
};
// 道の縁の柵。[手すりの色, 柱の色, 縁石の色 2 つ, 光るか]
const EDGE = {
  asphalt: ['#d8dce4', '#8a909c', '#e23a30', '#f6f2e8'], pit: ['#f4c020', '#3a3c48', '#f4c020', '#2a2c34'], sea: ['#f6f2e8', '#f6f2e8', '#f2ece0', '#2a86b8'],
  wet: ['#8a93a8', '#4a5064', '#8a2a36', '#8a93a8'], stone: ['#8a5a3a', '#5a3a2a', '#b89878', '#8a6a58'], night: ['#2ae0ff', '#3a4060', '#c83a58', '#e8e4f0', true],
  leaf: ['#8a6440', '#5a4028', '#5a7a34', '#7a5a34'], dawn: ['#ffe0a0', '#c89040', '#f0b030', '#fff4e0'],
};

function roadMat(skin) {
  return once('mat_' + skin, () => {
    const m = skin === 'wet' ? new THREE.MeshPhysicalMaterial({ map: roadTex('wet', ROAD.wet), roughness: 0.46, clearcoat: 0.25, emissive: '#ffffff', emissiveMap: roadTex('wetGlow', ROAD.wetGlow), emissiveIntensity: 0.25 })
      : new THREE.MeshStandardMaterial({ map: roadTex(skin, ROAD[skin] || ROAD.asphalt), roughness: 0.75 });
    if (skin === 'night') { m.emissive = C('#ffffff'); m.emissiveMap = roadTex('nightGlow', ROAD.nightGlow); m.emissiveIntensity = 0.9; }
    else if (skin !== 'wet') { m.emissive = C('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.06; }
    m.side = THREE.DoubleSide; return m;
  });
}

function strip(P, uv, idx, mat) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// 帯の 1 区間。路面、側面、縁石、柵、地面まで届く柱
function roadSheet(s, kit) {
  const skin = s.skin, E = EDGE[skin] || EDGE.asphalt, g = new THREE.Group(), nu = s.nu, nv = 8;
  const rows = [], along = [0];
  for (let i = 0; i <= nu; i++) rows.push(Array.from({ length: nv + 1 }, (_, j) => s.at(i / nu, j / nv)));
  for (let i = 1; i <= nu; i++) { const a = rows[i][nv / 2], b = rows[i - 1][nv / 2]; along.push(along[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
  const P = [], uv = [], idx = [];
  rows.forEach((row, i) => row.forEach((p, j) => { P.push(...p); uv.push(along[i] / 8, j / nv); }));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const top = strip(P, uv, idx, roadMat(skin)); top.receiveShadow = true; g.add(top);
  // 側面の板と縁石、手すり
  const side = new Bag(), lit = new Bag(), bar = E[4] ? lit : side;
  for (const j of [0, nv]) {
    const e = rows.map((r) => r[j]), mid = rows.map((r) => r[nv / 2]);
    const P2 = [], id2 = [];
    e.forEach((p, i) => { P2.push(p[0], p[1], p[2], p[0] * 0.96 + mid[i][0] * 0.04, p[1] - 0.55, p[2] * 0.96 + mid[i][2] * 0.04); if (i < nu) { const a = i * 2; id2.push(a, a + 2, a + 3, a, a + 3, a + 1); } });
    const wall = strip(P2, new Array(P2.length / 3 * 2).fill(0), id2, once('side_' + skin, () => new THREE.MeshStandardMaterial({ color: C(E[1]).multiplyScalar(0.7), side: THREE.DoubleSide, roughness: 0.8 }))); wall.receiveShadow = true; g.add(wall);
    let acc = 0, post = 0, last = e[0];
    for (let i = 1; i <= nu; i++) {
      const a = e[i - 1], b = e[i], len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      side.stick(E[2 + (Math.floor(along[i] / 0.9) % 2)], [a[0], a[1] + 0.05, a[2]], [b[0], b[1] + 0.05, b[2]], 0.09, 4);
      acc += len;
      if (acc > 1.7 || i === nu) {
        bar.stick(E[0], [last[0], last[1] + 0.42, last[2]], [b[0], b[1] + 0.42, b[2]], 0.04, 4);
        side.cyl(E[1], b[0], b[1] + 0.22, b[2], 0.055, 0.45, 5); acc = 0; last = b;
        if (E[4] && post++ % 3 === 0) lit.ball('#fff0b0', b[0], b[1] + 0.52, b[2], 0.09);
      }
    }
  }
  // 支える柱
  for (let i = 3; i < nu; i += 7) {
    const p = rows[i][nv / 2], h = p[1] - 0.5 - GY;
    // 下を道が通る所には立てない
    if (h > 1 && !kit.under(p[0], p[1], p[2])) { side.cyl('#7a7480', p[0], GY + h / 2, p[2], 0.3, h, 8); side.box('#8a8490', p[0], p[1] - 0.65, p[2], 1.3, 0.25, 1.3); }
  }
  g.add(side.mesh()); if (lit.list.length) g.add(lit.mesh(GLOW(), false));
  return g;
}

/* ---- 小さな人と車 ---- */
function person(b, x, y, z, coat, { ry = 0, s = 1, wave = false, hat, seated = false } = {}) {
  const k = (dx, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s];
  if (!seated) for (const q of [-0.08, 0.08]) { const [px, pz] = k(q, 0); b.cyl('#2a3048', px, y + 0.13 * s, pz, 0.06 * s, 0.26 * s, 5); }
  b.taper(coat, x, y + 0.45 * s, z, 0.18 * s, 0.4 * s, 0.7, seated ? 5 : 7);
  for (const q of seated ? (wave ? [0.2] : []) : [-0.2, 0.2]) { const up = wave && q > 0, [px, pz] = k(q, 0.02); b.cyl(coat, px, y + (up ? 0.76 : 0.46) * s, pz, 0.045 * s, 0.3 * s, 4, 0, ry, up ? -0.5 : q > 0 ? 0.3 : -0.3); }
  b.ball(pick(['#f0c098', '#b87c54', '#dca478']), x, y + 0.78 * s, z, 0.15 * s, 0.15 * s, 0.15 * s, 0);
  b.ball(hat || pick(['#f4c23a', '#e8463c', '#3a78c8', '#f6f2e8', '#3a3040']), x, y + 0.9 * s, z, 0.16 * s, 0.09 * s, 0.16 * s, 0);
}
function wheels(b, xs, z, r) { for (const x of xs) for (const s of [-z, z]) { b.cyl('#1c1a24', x, r, s, r, 0.12, 10, Math.PI / 2); b.cyl('#d8d4c8', x, r, s, r * 0.45, 0.14, 8, Math.PI / 2); } }
// 一緒に走る車。前は +x。lamps には灯りだけを足す
const CARS = [
  (b) => { b.ball('#3a9a8a', 0, 0.36, 0, 0.52, 0.28, 0.36, 2); b.ball('#e8f4f0', -0.06, 0.55, 0, 0.27, 0.2, 0.26, 1); wheels(b, [-0.3, 0.32], 0.34, 0.16); },
  (b) => { b.box('#e8a020', 0.05, 0.3, 0, 1.35, 0.2, 0.34); b.ball('#e8a020', 0.7, 0.3, 0, 0.24, 0.12, 0.17); b.box('#2a2c3a', -0.25, 0.46, 0, 0.3, 0.14, 0.24); b.box('#f6f2e8', -0.66, 0.52, 0, 0.12, 0.06, 0.6); b.box('#f6f2e8', -0.66, 0.42, 0, 0.06, 0.2, 0.08); wheels(b, [-0.45, 0.5], 0.3, 0.17); },
  (b) => { b.box('#c8406a', -0.15, 0.4, 0, 0.6, 0.36, 0.5); b.roof('#c8406a', 0.3, 0.28, 0, 0.42, 0.34, 0.32, Math.PI / 2); b.box('#f4e8c8', -0.15, 0.68, 0, 0.66, 0.08, 0.56); b.cyl('#1c1a24', 0.55, 0.15, 0, 0.15, 0.12, 10, Math.PI / 2); wheels(b, [-0.3], 0.3, 0.17); },
  (b) => { b.box('#8a5a30', -0.15, 0.36, 0, 0.8, 0.2, 0.54); for (const z of [-0.27, 0.27]) b.box('#a87040', -0.15, 0.52, z, 0.8, 0.14, 0.06); for (let i = 0; i < 4; i++) b.ball(['#e8d060', '#d86a30', '#7aa840', '#e8d060'][i], -0.4 + i * 0.17, 0.55, (i % 2) * 0.2 - 0.1, 0.13); b.box('#3a6a9a', 0.4, 0.46, 0, 0.26, 0.36, 0.4); wheels(b, [-0.4, 0.4], 0.33, 0.2); },
  (b) => { b.box('#5a58b8', 0, 0.55, 0, 0.7, 0.6, 0.44); b.ball('#5a58b8', 0, 0.86, 0, 0.36, 0.14, 0.23); for (const x of [-0.18, 0.16]) b.box('#ffe8a0', x, 0.66, 0, 0.22, 0.2, 0.46); wheels(b, [-0.26, 0.28], 0.26, 0.19); },
  (b) => { b.box('#e05030', 0, 0.3, 0, 0.9, 0.18, 0.4); b.ball('#e05030', 0.42, 0.34, 0, 0.2, 0.18, 0.2); b.box('#f6f2e8', 0, 0.4, 0, 0.9, 0.03, 0.12); b.ball('#f4c23a', -0.12, 0.52, 0, 0.16); wheels(b, [-0.34, 0.34], 0.27, 0.13); },
];
function car(i) {
  const g = new THREE.Group(), b = new Bag(), l = new Bag();
  CARS[i](b);
  for (const z of [-0.14, 0.14]) { l.ball('#fff6c0', 0.55 + (i === 1 ? 0.35 : 0), 0.34, z, 0.055); l.ball('#ff3040', -0.58, 0.36, z, 0.05); }
  const lamp = l.mesh(GLOW(), false); g.add(b.mesh(), lamp); return g;
}

/* ---- 地面と町 ---- */
const G0 = { x: -90, z: -70, s: 180 }, SEA = 40;
function groundTex(night, line) {
  return canvasTex(2048, (g, n) => {
    const r = rng(77), P = (x) => (x - G0.x) / G0.s * n, Q = (z) => (z - G0.z) / G0.s * n, u = n / G0.s;
    g.fillStyle = night ? '#000' : '#8ab860'; g.fillRect(0, 0, n, n);
    if (!night) {
      // 刈り込みの縞と、道に沿う小道、花の点
      g.save(); g.translate(n / 2, n / 2); g.rotate(Math.PI / 4); g.fillStyle = '#9ac86a';
      for (let k = -n; k < n; k += u * 3.2) g.fillRect(k, -n, u * 1.6, n * 2);
      g.restore();
      g.strokeStyle = '#dcc89a'; g.lineWidth = u * 0.65; g.lineJoin = 'round';
      for (const [side, off] of [[1, 3.9], [-1, 3.8]]) {
        g.beginPath();
        line.forEach(({ p, hw }, i) => { const e = side * (hw + off + Math.sin(i * 0.45) * 0.5), x = P(p[0] - Math.sin(p[6]) * e), y = Q(p[2] + Math.cos(p[6]) * e); if (i && i < line.length && Math.hypot(p[0] - line[i - 1].p[0], p[2] - line[i - 1].p[2]) < 3) g.lineTo(x, y); else g.moveTo(x, y); });
        g.stroke();
      }
      for (let i = 0; i < 7000; i++) { g.fillStyle = ['#f8f4d0', '#f0b0c0', '#f4d860', '#6e9a48'][i % 4]; g.fillRect(r() * n, r() * n, 4, 4); }
    }
    // 町の通りと区画
    if (!night) { g.fillStyle = '#bca890'; g.fillRect(P(-30), Q(-18), 58 * u, 40 * u); for (let i = 0; i < 1800; i++) { g.fillStyle = ['#c8b498', '#a89480', '#b4a494', '#cc9c80'][i % 4]; g.fillRect(P(-30 + r() * 57), Q(-18 + r() * 39), u * 0.9, u * 0.9); } }
    g.lineCap = 'round';
    for (let k = -30; k <= 28; k += 7.3) { g.strokeStyle = night ? 'rgba(255,170,80,.22)' : '#b0a090'; g.lineWidth = u * 1.4; g.beginPath(); g.moveTo(P(k), Q(-18)); g.lineTo(P(k), Q(22)); g.stroke(); }
    for (let k = -18; k <= 22; k += 6.7) { g.beginPath(); g.moveTo(P(-30), Q(k)); g.lineTo(P(28), Q(k)); g.stroke(); }
    if (night) for (let k = -30; k <= 28; k += 3.65) for (let j = -18; j <= 22; j += 3.35) { if (r() < 0.45) continue; const x = P(k), y = Q(j), q = g.createRadialGradient(x, y, 0, x, y, u * 1.3); q.addColorStop(0, 'rgba(255,200,110,.85)'); q.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = q; g.fillRect(x - u * 1.5, y - u * 1.5, u * 3, u * 3); }
    // 海
    g.fillStyle = night ? '#041020' : '#2a88c0'; g.fillRect(P(SEA), 0, n - P(SEA), n);
    if (!night) { g.fillStyle = '#f0dca8'; g.fillRect(P(SEA - 1.6), 0, u * 1.8, n); }
    g.strokeStyle = night ? 'rgba(140,190,255,.35)' : 'rgba(255,255,255,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 900; i++) { const x = P(SEA + 0.5) + r() * (n - P(SEA)), y = r() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 8 + r() * 18); g.stroke(); }
    // 跳び台の下を横切る、光の帯になった道
    g.lineCap = 'butt';
    if (!night) { g.fillStyle = '#4a4e5c'; g.fillRect(P(-9.4), Q(4), u * 6.8, u * 46); }
    for (const [x, col] of [[-7.7, night ? '#ff4838' : '#f6f2e8'], [-4.3, night ? '#ffe8a8' : '#f6f2e8']]) {
      g.strokeStyle = col; g.lineWidth = u * (night ? 0.34 : 0.12);
      for (const e of night ? [-1.3, -0.75, 0.75, 1.3] : [0]) { g.beginPath(); g.moveTo(P(x + e), Q(4)); g.lineTo(P(x + e), Q(50)); g.stroke(); }
    }
    // 霧の森の地面
    if (!night) { g.fillStyle = 'rgba(46,82,48,.75)'; g.beginPath(); g.ellipse(P(-45), Q(16), 17 * u, 24 * u, 0, 0, TAU); g.fill(); }
  });
}

function facade(lit) {
  return canvasTex(256, (g, n) => {
    const r = rng(9);
    g.fillStyle = lit ? '#000' : '#f8f4ec'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      const x = i * 64 + 16, y = j * 85 + 22, on = r() < 0.6;
      g.fillStyle = lit ? (on ? ['#ffd070', '#ffe8b0', '#ff9a50', '#a8d0ff'][(i + j * 3) % 4] : '#000') : '#5a7090';
      g.fillRect(x, y, 30, 44); if (!lit) { g.fillStyle = '#8a6a58'; g.fillRect(x - 4, y + 44, 38, 6); }
    }
  });
}

function build(kit, st) {
  const { group, anim } = kit, K = window.KatamukiRace, COURSE = K.COURSE;
  // 道の中心の点の列。町を道の下に建てないためと、並んで走る車に使う
  const line = [];
  let dist = 0;
  for (const c of COURSE) for (const p of c.pts) { const q = line[line.length - 1]; if (q) dist += Math.hypot(p[0] - q.p[0], p[2] - q.p[2]); line.push({ p, hw: p[3], s: dist, skin: c.skin }); }
  // 道に近いほど低く。視線の手前（x+z が大きい側）は、もっと低くする
  const limit = (cx, cz, half) => {
    let top = 99;
    for (const { p, hw } of line) {
      const dx = cx - p[0], dz = cz - p[2], d = Math.hypot(dx, dz);
      if (d < hw + half + 2.3) return -99;
      const a = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071;
      if (a > 0 && side < hw + half + 1) top = Math.min(top, p[1] + 0.62 * (a - half) - 0.9);
    }
    return top;
  };

  st.ground = new THREE.MeshStandardMaterial({ map: groundTex(false, line), emissive: '#ffffff', emissiveMap: groundTex(true, line), emissiveIntensity: 0, roughness: 0.9 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(G0.s, G0.s), st.ground); floor.rotation.x = -Math.PI / 2; floor.position.set(G0.x + G0.s / 2, GY, G0.z + G0.s / 2); floor.receiveShadow = true; group.add(floor);

  // 家。壁は窓の絵、屋根は色とりどり
  st.walls = new THREE.MeshStandardMaterial({ map: facade(false), emissive: '#ffffff', emissiveMap: facade(true), emissiveIntensity: 0, roughness: 0.8, vertexColors: true });
  const walls = [], roofs = new Bag(), blob = new Bag();
  const house = (x, z, w, d, h, ry) => {
    const g = new THREE.BoxGeometry(w, h, d), col = C(pick(['#f4d8b0', '#e8a890', '#b8d0c8', '#f0e8d8', '#c8b8e0', '#e8c870']));
    g.translate(x, GY + h / 2, z); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    walls.push(g);
    const kind = Math.floor(R() * 3), top = GY + h, rc = pick(['#c8503c', '#3a6a8a', '#8a4a68', '#d88838', '#4a7a5a']);
    if (kind === 0) roofs.roof(rc, x, top, z, w + 0.2, d + 0.2, 0.9);
    else if (kind === 1) { roofs.box(rc, x, top + 0.12, z, w + 0.25, 0.24, d + 0.25); roofs.cyl('#8a8490', x + w * 0.2, top + 0.45, z, 0.25, 0.45, 8); }
    else roofs.cone(rc, x, top + 0.65, z, Math.max(w, d) * 0.72, 1.3, 4);
  };
  for (let x = -28; x < 30; x += 3.6) for (let z = -16; z < 22; z += 3.4) {
    const cx = x + rr(-0.4, 0.4), cz = z + rr(-0.4, 0.4);
    if (Math.hypot(cx + 11, cz + 13) < 3.6 || (cx > -13 && cx < 1.5 && cz > 6)) continue;
    const h = Math.min(rr(1.6, 5), limit(cx, cz, 1.2) - GY - 1);
    if (h > 0.9) house(cx, cz, rr(1.7, 2.5), rr(1.6, 2.3), h);
  }
  for (let i = 0; i < 150; i++) { const x = rr(-60, 34), z = rr(-55, -28), h = Math.min(rr(1.5, 4), limit(x, z, 1.2) - GY - 1); if (h > 0.9) house(x, z, rr(1.6, 2.6), rr(1.6, 2.6), h); }
  const hm = new THREE.Mesh(mergeGeometries(walls), st.walls); hm.castShadow = hm.receiveShadow = true; group.add(hm);
  group.add(roofs.mesh());

  // 木。町は丸い木、森は 3 通りの針葉樹と丸木
  const tree = (x, z, s, kind) => {
    blob.cyl('#5a3c28', x, GY + 0.6 * s, z, 0.16 * s, 1.2 * s, 5);
    if (kind === 0) { blob.ball('#4a8a48', x, GY + 1.6 * s, z, 0.85 * s, 0.75 * s, 0.85 * s); blob.ball('#6aa850', x + 0.3 * s, GY + 2.1 * s, z - 0.2 * s, 0.55 * s); }
    else if (kind === 1) for (let i = 0; i < 3; i++) blob.cone(['#1e4a3a', '#27604a', '#34745a'][i], x, GY + (1.5 + i * 0.75) * s, z, (1.1 - i * 0.28) * s, 1.4 * s);
    else blob.cone('#3a5a34', x, GY + 2.6 * s, z, 0.7 * s, 3.4 * s, 6);
  };
  for (let i = 0; i < 170; i++) { const x = rr(-34, 34), z = rr(-20, 46), s = rr(0.6, 1); if (x < SEA - 3 && !(x > -13 && x < 1.5 && z > 6) && limit(x, z, 0.8) > GY + 3.2 * s) tree(x, z, s, 0); }
  const mist = [new Bag(), new Bag()];
  // 森の道の両側は、木が道の高さより上まで伸びる。視線の手前は低木だけ
  for (let i = 0; i < 900; i++) {
    const x = rr(-64, -28), z = rr(-8, 40), top = limit(x, z, 0.6), s = Math.min(rr(0.9, 2.3), (top - GY) / 3.6);
    if (s <= 0.55) continue;
    let d = 99; for (const { p } of line) d = Math.min(d, Math.hypot(p[0] - x, p[2] - z));
    if (d < 6) tree(x, z, s, 1 + (i % 2));
    else { const far = d > 10, b = far ? mist[1] : mist[0]; for (let k = 0; k < 2; k++) b.cone((far ? ['#6f929a', '#86a6ac'] : ['#2f5a58', '#3d6c68'])[k], x, GY + (1.6 + k * 1.1) * s, z, (1.1 - k * 0.4) * s, 2.2 * s, 6); }
  }
  group.add(blob.mesh());
  st.mist = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const b of mist) group.add(b.mesh(st.mist, false));
  greens(kit, line, limit);
  shafts(kit, st);

  stands(kit, st, limit); clockTower(kit, st); garage(kit, st); seaside(kit, st); jumpShow(kit, st); goalFlags(kit, st); secrets(kit, st); friends(kit, st, line); weather(kit, st);
}

/* ---- コースのまわりの緑: 生け垣、並木、池、テント、寝ころぶ見物人 ---- */
function greens(kit, line, limit) {
  const b = new Bag(), coats = ['#e8463c', '#3a78c8', '#f4c23a', '#c85aa0', '#f6f2e8', '#ff8a40'];
  const gap = (x, z) => line.reduce((m, { p, hw }) => Math.min(m, Math.hypot(p[0] - x, p[2] - z) - hw), 99);
  const green = (x, z, d) => x < SEA - 2.4 && !(x > -31 && x < 29 && z > -18 && z < 22) && !(x > -11 && x < -2 && z > 3) && !(x < -28 && z > -9 && z < 41) && gap(x, z) > d;
  const spot = (q, e) => [q.p[0] - Math.sin(q.p[6]) * e, q.p[2] + Math.cos(q.p[6]) * e];
  const tree = (x, z, s) => { if (limit(x, z, 0.7) < GY + 2.6 * s) return; b.cyl('#6a4830', x, GY + 0.5 * s, z, 0.12 * s, s, 4); b.ball(pick(['#3f8a44', '#5aa04a', '#7ab852']), x, GY + 1.55 * s, z, 0.75 * s, 0.85 * s, 0.75 * s, 0); };
  const tent = (x, z) => { const c = pick(coats); b.cyl('#f4ead0', x, GY + 0.35, z, 0.8, 0.7, 8); b.cone(c, x, GY + 1.2, z, 1.05, 1, 8); b.cone('#f6f2e8', x, GY + 1.65, z, 0.4, 0.45, 8); b.cyl('#5a4a40', x, GY + 2.1, z, 0.03, 0.6, 4); b.box(c, x + 0.22, GY + 2.28, z, 0.4, 0.24, 0.03); };
  const lounger = (x, z) => {
    const a = R() * TAU, cx = Math.cos(a), cz = -Math.sin(a);
    b.box(pick(['#e86a5a', '#f6f2e8', '#5a98d8', '#f4c860']), x, GY + 0.04, z, 1.3, 0.05, 0.95, a);
    b.box(pick(coats), x, GY + 0.2, z, 0.5, 0.2, 0.3, a); b.box('#3a3c58', x - cx * 0.45, GY + 0.16, z - cz * 0.45, 0.45, 0.12, 0.22, a); b.ball('#f0c098', x + cx * 0.42, GY + 0.24, z + cz * 0.42, 0.15, 0.15, 0.15, 0);
  };
  let last = -9, i = 0;
  for (const q of line) {
    if (q.s - last < 1.7 || q.skin === 'leaf') continue;
    last = q.s; i++;
    for (const side of [-1, 1]) {
      let [x, z] = spot(q, side * (q.hw + 2.1 + (i % 3) * 0.35));
      if (i % 4 === 2 && green(x, z, 1.4)) lounger(x, z);
      else if (i % 2 && green(x, z, 1.4)) { b.ball('#4c9a44', x, GY + 0.2, z, 0.42, 0.32, 0.42, 0); b.ball(pick(coats), x + 0.1, GY + 0.5, z, 0.16, 0.12, 0.16, 0); }
      [x, z] = spot(q, side * (q.hw + 2.6));
      if (green(x, z, 2)) b.box(i % 2 ? '#3a7a3c' : '#468a40', x, GY + 0.28, z, 1.7, 0.56, 0.5, -q.p[6]);
      [x, z] = spot(q, side * (q.hw + 5 + rr(-0.3, 0.3)));
      if (green(x, z, 4.4)) { if (i % 9 === 4) tent(x, z); else if (i % 9 === 7 || i % 9 === 1) { lounger(x, z); lounger(x + rr(-0.6, 0.6), z + 1.2); } else tree(x, z, rr(0.75, 1)); }
      [x, z] = spot(q, side * (q.hw + 7.6 + rr(-0.8, 0.8)));
      if (green(x, z, 6.6)) tree(x, z, rr(0.9, 1.25));
    }
  }
  const ponds = [];
  for (let k = 0; k < 500 && ponds.length < 16; k++) {
    const q = pick(line), [x, z] = spot(q, (R() < 0.5 ? -1 : 1) * (q.hw + rr(8.5, 13))), r = rr(1.4, 2.6);
    if (!green(x, z, r + 6.5) || ponds.some(([a, c]) => Math.hypot(a - x, c - z) < 6)) continue;
    ponds.push([x, z]);
    b.cyl('#e8dcb0', x, GY + 0.03, z, r + 0.3, 0.06, 14); b.cyl('#3aa0d0', x, GY + 0.07, z, r, 0.06, 14); b.cyl('#8ad0e8', x - r * 0.25, GY + 0.11, z - r * 0.2, r * 0.4, 0.02, 10);
    for (let d = 0; d < 3; d++) b.ball('#fff8e0', x + rr(-0.5, 0.5) * r, GY + 0.2, z + rr(-0.5, 0.5) * r, 0.16, 0.1, 0.1, 0);
    for (let d = 0; d < 7; d++) { const a = d / 7 * TAU; tree(x + Math.cos(a) * (r + 1.2), z + Math.sin(a) * (r + 1.2), 0.5); }
  }
  g_add(kit, b.mesh());
}

// 上が明るく、下と左右が消える光の帯
const beamTex = () => once('beam', () => canvasTex(128, (g, n) => {
  for (let x = 0; x < n; x++) { const e = Math.sin((x + 0.5) / n * Math.PI) ** 2, q = g.createLinearGradient(0, 0, 0, n); q.addColorStop(0, `rgba(255,255,255,${e})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 1, n); }
}));
const glowMat = (color) => new THREE.MeshBasicMaterial({ map: beamTex(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

/* ---- 霧の森に斜めに差す朝の光 ---- */
function shafts(kit, st) {
  const m = glowMat('#ffe4b0'), list = [];
  for (let i = 0; i < 16; i++) {
    const s = fx(new THREE.Mesh(new THREE.PlaneGeometry(rr(1.2, 3), 18), m));
    s.position.set(rr(-52, -28), 3, rr(0, 36)); s.rotation.set(0, Math.PI / 4, -0.6, 'YXZ'); g_add(kit, s); list.push(s);
  }
  kit.anim.push((t) => {
    const k = clamp01(1 - Math.abs(st.phase - 3) * 0.9);
    m.opacity = k * (0.34 + 0.05 * Math.sin(t * 0.8)); for (const s of list) s.visible = k > 0.02;
    st.mist.color.set('#303c50').lerp(st.tmp2 ||= new THREE.Color('#ffffff'), clamp01(1 - Math.abs(st.phase - 3)));
    st.mist.color.lerp(st.tmp3 ||= new THREE.Color('#d8b8a0'), clamp01(st.phase - 3));
  });
}

/* ---- 観客席、旗、気球 ---- */
function stands(kit, st, limit) {
  const K = window.KatamukiRace, b = new Bag(), flags = [], jumpers = [];
  const crowd = (cx, cy, cz, ry, len) => {
    const ux = Math.cos(ry), uz = -Math.sin(ry), bx = -Math.sin(ry), bz = -Math.cos(ry);
    for (let row = 0; row < 4; row++) {
      const ox = cx + bx * row * 0.8, oz = cz + bz * row * 0.8, y = cy - 0.3 + row * 0.55;
      b.box(row % 2 ? '#d8d4cc' : '#b8b4c0', ox, y - 0.22, oz, len, 0.45, 0.8, ry);
      b.box('#8a8490', ox, (GY + y - 0.4) / 2, oz, 0.3, y - 0.4 - GY, 0.3, ry);
      for (let i = -len / 2 + 0.3; i < len / 2 - 0.2; i += 0.46) if (R() < 0.85) person(b, ox + ux * i, y, oz + uz * i, pick(['#e8463c', '#3a78c8', '#f4c23a', '#4aa86a', '#c85aa0', '#f6f2e8', '#ff8a40', '#6a5ac8']), { ry, s: 0.72, wave: R() < 0.3, seated: true });
    }
    b.box('#f4e8c8', cx + bx * 3.1, cy + 2.6, cz + bz * 3.1, len + 0.4, 0.1, 1.6, ry);
    for (let i = -len / 2; i <= len / 2; i += 1.4) { const x = cx + bx * 3.3 + ux * i, z = cz + bz * 3.3 + uz * i; b.cyl('#6a6470', x, cy + 1.2, z, 0.06, 2.9, 5); flags.push([x, cy + 3.1, z]); b.box(pick(['#e8463c', '#3a78c8', '#f4c23a']), cx + bx * 2.4 + ux * (i + 0.6), cy + 2.45, cz + bz * 2.4 + uz * (i + 0.6), 0.7, 0.34, 0.06, ry); }
  };
  // 観客席は道の奥側（x + z が小さい側）に置く
  crowd(-5.4, 0, -6.5, Math.PI / 2, 14);
  crowd(-23, 0, -0.6, 0, 10); crowd(-11, 0, -0.6, 0, 9);
  crowd(-12, 2.6, 22.6, 0, 9);
  g_add(kit, b.mesh());
  // 旗。色違いの三角が波打つ
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.22, 0, 0, -0.22, 0, 0.75, 0, 0], 3)); tri.computeVertexNormals();
  const fm = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), flags.length);
  flags.forEach((f, i) => fm.setColorAt(i, C(['#e8463c', '#f4c23a', '#3a78c8', '#4aa86a', '#f6f2e8'][i % 5])));
  g_add(kit, fm);
  kit.anim.push((t) => { flags.forEach((f, i) => { D.position.set(...f); D.rotation.set(Math.sin(t * 7 + i) * 0.25, -0.6 + Math.sin(t * 3 + i * 2) * 0.3, 0); D.scale.set(1, 1, 1); D.updateMatrix(); fm.setMatrixAt(i, D.matrix); }); fm.instanceMatrix.needsUpdate = true; });
  // 気球
  const spots = [[-10, 6, -14, 1], [14, 7, -34, 1.3], [-22, 5, -6, 0.9], [-30, 8, 44, 1.2], [-20, 4, -26, 0.8], [46, 5, -4, 1]];
  spots.forEach(([x, y, z, s], i) => {
    const q = new Bag(), c1 = ['#e8463c', '#3a78c8', '#f4a020', '#8a5ac8', '#2aa890', '#e85a90'][i];
    q.ball(c1, 0, 0, 0, 1.2, 1.4, 1.2, 2); q.cyl('#f6f2e8', 0, 0, 0, 1.22, 0.4, 16); q.taper(c1, 0, -1.3, 0, 0.3, 0.6, 2.2); q.box('#8a5a30', 0, -2.1, 0, 0.5, 0.4, 0.5); for (const e of [-0.22, 0.22]) q.stick('#4a3a30', [e, -1.9, 0], [e, -1.5, 0], 0.02);
    const m = q.mesh(); m.position.set(x, y, z); m.scale.setScalar(s); g_add(kit, m);
    kit.anim.push((t) => { m.position.y = y + Math.sin(t * 0.6 + i) * 0.5; m.rotation.y = t * 0.1; });
  });
}
function g_add(kit, ...o) { kit.group.add(...o); }

/* ---- 町の大時計。進むほど針が回る ---- */
function clockTower(kit, st) {
  const b = new Bag(), cx = -11, cz = -13, top = 2.6;
  b.box('#c86a48', cx, (GY + top) / 2, cz, 2.2, top - GY, 2.2); for (let y = GY + 1.5; y < top; y += 1.5) b.box('#f4e0c0', cx, y, cz, 2.35, 0.18, 2.35);
  b.box('#f4e0c0', cx, top + 1.2, cz, 2.8, 2.4, 2.8); b.cone('#3a6a8a', cx, top + 3.6, cz, 2.3, 2.4, 4); b.ball('#f4c23a', cx, top + 5, cz, 0.22);
  g_add(kit, b.mesh());
  const face = canvasTex(256, (g, n) => {
    g.fillStyle = '#fff8e8'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill(); g.strokeStyle = '#3a2a30'; g.lineWidth = 10; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.lineWidth = i % 3 ? 6 : 14; g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); g.stroke(); }
  });
  const fm = new THREE.MeshBasicMaterial({ map: face, color: '#e8e4dc' }), hands = [];
  for (const [dx, dz, ry] of [[1, 0, Math.PI / 2], [0, 1, 0]]) {
    const f = new THREE.Group(); f.position.set(cx + dx * 1.42, top + 1.2, cz + dz * 1.42); f.rotation.y = ry;
    f.add(new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), fm));
    const hand = (len, w) => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.04), new THREE.MeshBasicMaterial({ color: '#2a1a28' })); m.position.y = len / 2 - 0.1; h.add(m); h.position.z = 0.05; f.add(h); return h; };
    hands.push([hand(0.6, 0.12), hand(0.95, 0.07)]); g_add(kit, f);
  }
  let shown = 0;
  kit.anim.push((t, w) => {
    const want = 2 + (w.checkIndex + 1) * 1.9; shown = Math.abs(want - shown) > 6 ? want : shown + (want - shown) * 0.03;
    for (const [h, m] of hands) { h.rotation.z = -(shown / 12) * TAU; m.rotation.z = -(shown % 1) * TAU - t * 0.2; }
  });
}

/* ---- 整備場と四人の整備士 ---- */
function garage(kit, st) {
  const K = window.KatamukiRace, P = K.PIT, b = new Bag(), l = new Bag(), z = P.z - 7.2;
  b.box('#8a909c', P.x, (GY - 0.4) / 2, z + 0.4, 14, -0.4 - GY, 4.4);
  b.box('#e8e4dc', P.x, 1.3, z - 1.4, 13, 3, 0.3); b.box('#e8463c', P.x, 3, z - 0.3, 13.6, 0.35, 2.8); b.box('#f6f2e8', P.x, 2.78, z + 1.1, 13.6, 0.14, 0.14);
  for (let i = -2; i <= 2; i++) {
    b.box('#4a5064', P.x + i * 2.5, 0.9, z - 1.2, 1.9, 2, 0.1); b.box('#6a7084', P.x + i * 2.5 - 1.25, 1.3, z, 0.18, 3, 0.18);
    l.box(['#ffd870', '#8ae0ff'][Math.abs(i) % 2], P.x + i * 2.5, 2.7, z - 0.2, 1.2, 0.08, 0.3);
    for (let k = 0; k < 3; k++) { b.cyl('#1c1a24', P.x + i * 2.5 + 0.6, 0.12 + k * 0.24, z + 0.9, 0.38, 0.2, 12); b.cyl('#c8ccd4', P.x + i * 2.5 + 0.6, 0.12 + k * 0.24, z + 0.9, 0.16, 0.22, 8); }
    b.box(['#3a78c8', '#f4a020', '#4aa86a', '#c84a3a', '#8a5ac8'][i + 2], P.x + i * 2.5 - 0.4, 0.45, z - 0.4, 0.9, 0.9, 0.5);
  }
  // 磨く台。玉が乗る丸い印
  b.cyl('#f4c020', P.x, P.y + 0.012, P.z, 1.5, 0.02, 32); b.cyl('#3a3c48', P.x, P.y + 0.02, P.z, 1.15, 0.02, 32); b.cyl('#e8e4dc', P.x, P.y + 0.028, P.z, 0.5, 0.02, 24);
  g_add(kit, b.mesh(), l.mesh(GLOW(), false));
  // 四人の整備士。玉が台にいる間は、まわりを寄って磨く
  const men = [[-1.7, -2.6], [1.7, -2.6], [-2.4, 2.9], [2.4, 2.9]].map(([dx, dz], i) => {
    const q = new Bag(); person(q, 0, 0, 0, ['#e8463c', '#3a78c8', '#f4c23a', '#4aa86a'][i], { s: 1.15, wave: true, hat: '#f6f2e8' });
    q.box(['#8ae0ff', '#fff0a0', '#ff9ac0', '#b0f0a0'][i], 0.34, 0.6, 0.1, 0.3, 0.2, 0.14);
    const m = q.mesh(); g_add(kit, m); return { m, dx, dz };
  });
  kit.anim.push((t, w) => {
    const busy = w.race?.pitT ? 1 : 0, cheer = w.race?.pitDone && w.t - w.race.pitDone < 3.5 ? 1 : 0;
    men.forEach((q, i) => {
      st.near ||= [0, 0, 0, 0]; st.near[i] += (busy - st.near[i]) * 0.12;
      const k = st.near[i], x = P.x + q.dx * (1 - 0.6 * k), mz = P.z + q.dz * (1 - 0.62 * k);
      q.m.position.set(x + Math.sin(t * 22 + i) * 0.07 * k, P.y + (cheer && !busy ? Math.abs(Math.sin(t * 8 + i)) * 0.35 : Math.abs(Math.sin(t * 2 + i)) * 0.04), mz);
      q.m.rotation.y = Math.atan2(P.x - x, P.z - mz);
    });
  });
}

/* ---- 海辺。灯台、ヨット、トンネルの骨組み ---- */
function seaside(kit, st) {
  const K = window.KatamukiRace, b = new Bag(), l = new Bag();
  // 短いトンネル。玉が隠れないよう屋根は透かし、出口の輪を光らせる
  const wall = [[], []];
  let last = null;
  for (let i = 0; i <= 7; i++) {
    const t = 0.56 + i * 0.035, p = K.at('sea', t), far = K.beside(p, p[3] + 0.35), near = K.beside(p, -p[3] - 0.35), H = 2.5;
    const top = [];
    for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI, m = k / 8; top.push([far[0] + (near[0] - far[0]) * m, p[1] + 0.4 + Math.sin(a) * H, far[2] + (near[2] - far[2]) * m]); }
    if (last) for (let k = 0; k < 8; k++) wall[i % 2].push(...last[k], ...top[k], ...top[k + 1], ...last[k], ...top[k + 1], ...last[k + 1]);
    last = top;
    if (i === 7) for (let k = 0; k < 8; k++) l.stick('#fff0b8', top[k], top[k + 1], 0.16, 5);
    for (let k = 0; k < 8; k++) b.stick(i % 7 ? '#8a7a70' : '#e8a050', top[k], top[k + 1], i % 7 ? 0.09 : 0.2, 5);
    for (const q of [far, near]) b.stick('#8a7a70', [q[0], p[1] - 0.3, q[2]], [q[0], p[1] + 0.45, q[2]], 0.12);
    l.ball('#ffb040', top[4][0], top[4][1] - 0.15, top[4][2], 0.13); l.ball('#ffd890', top[2][0], top[2][1] - 0.1, top[2][2], 0.08);
  }
  wall.forEach((v, i) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    g_add(kit, new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: ['#c8603c', '#f0c070'][i], roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false })));
  });
  // 灯台
  const lx = 46, lz = 24;
  for (let i = 0; i < 6; i++) b.taper(i % 2 ? '#e8463c' : '#f6f2e8', lx, GY + 0.7 + i * 1.3, lz, 1.4 - i * 0.14, 1.3, 0.9, 12);
  b.cyl('#3a3c48', lx, GY + 8.1, lz, 0.8, 0.2, 12); b.cone('#e8463c', lx, GY + 9.6, lz, 0.9, 1.1, 12); l.cyl('#fff4b0', lx, GY + 8.7, lz, 0.55, 0.9, 10);
  b.cyl('#8a8490', lx, GY + 0.2, lz, 2.6, 0.6, 14);
  g_add(kit, b.mesh(), l.mesh(GLOW(), false));
  const beam = fx(new THREE.Mesh(new THREE.ConeGeometry(2.4, 18, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  beam.geometry.translate(0, -9, 0); beam.geometry.rotateZ(Math.PI / 2); beam.position.set(lx, GY + 8.7, lz); g_add(kit, beam);
  const boats = [[44, -10, '#f6f2e8'], [50, 4, '#f4a020'], [45, 14, '#4aa86a'], [55, -18, '#e8463c'], [58, 30, '#8ad0ff']].map(([x, z, col], i) => {
    const q = new Bag(); q.ball('#8a4a30', 0, 0.2, 0, 0.45, 0.3, 1.1); q.stick('#5a3a28', [0, 0.3, 0], [0, 2.4, 0], 0.05); q.cone(col, 0, 1.5, 0.35, 0.55, 1.6, 3); q.cone('#f6f2e8', 0, 1.2, -0.3, 0.35, 1.1, 3);
    const m = q.mesh(); m.position.set(x, GY, z); g_add(kit, m); return { m, z, i };
  });
  kit.anim.push((t, w) => {
    for (const q of boats) { q.m.position.z = q.z + Math.sin(t * 0.14 + q.i * 2) * 3; q.m.rotation.z = Math.sin(t * 1.3 + q.i) * 0.09; }
    beam.rotation.y = t * 0.8; beam.material.opacity = 0.14 * clamp01((st.phase - 1) * 1.2) * clamp01(4 - st.phase);
  });
}

/* ---- 大きな跳び台の下の車の列と観客の灯り ---- */
function jumpShow(kit, st) {
  const K = window.KatamukiRace, L = K.LAUNCH, b = new Bag(), l = new Bag(), z = L.z;
  // 踏み切り板。先が反って、光の矢が走る
  const lip = [];
  for (let i = 0; i < 3; i++) lip.push([L.x - 0.6 - i * 0.55, L.y + 0.04 + i * i * 0.05, z]);
  lip.forEach((p, i) => { for (let j = 0; j < 9; j++) b.box((i + j) % 2 ? '#e8463c' : '#fff4e0', p[0], p[1], p[2] - 2.4 + j * 0.6, 0.56, 0.1, 0.6, 0, 0, -0.1 - i * 0.14); });
  for (const s of [-2.9, 2.9]) { b.cyl('#3a4060', L.x, (GY + L.y) / 2 + 0.6, z + s, 0.16, L.y - GY + 1.2, 8); }
  // 下を横切る道に詰まった車の列
  let n = 0;
  for (let z2 = 8; z2 < 47; z2 += 1.75) for (const [x, ry] of [[-7.7, -Math.PI / 2], [-4.3, Math.PI / 2]]) {
    if (R() < 0.12) continue;
    const bath = n === 12, m = bath ? new THREE.Group() : car(n % CARS.length);
    if (bath) { const q = new Bag(); q.ball('#f6f2e8', 0, 0.4, 0, 0.62, 0.3, 0.4, 2); q.box('#c8e8f8', 0, 0.6, 0, 0.9, 0.04, 0.5); q.ball('#ffd820', -0.1, 0.82, 0, 0.2); q.ball('#ffd820', 0.04, 1, 0, 0.13); q.cone('#ff8a20', 0.2, 0.98, 0, 0.06, 0.14); wheels(q, [-0.35, 0.35], 0.3, 0.15); m.add(q.mesh()); }
    m.position.set(x, GY + 0.02, z2 + (x > -6 ? 0.8 : 0)); m.rotation.y = ry; m.scale.setScalar(1.3); g_add(kit, m); n++;
  }
  // 両わきの観客の灯り
  const pts = [];
  for (let z2 = 8; z2 < 48; z2 += 0.75) for (const [x0, s] of [[-10, -1], [-2, 1]]) for (let k = 0; k < 3; k++) {
    if (R() < 0.3 || Math.abs(z2 - z) < 5.5) continue;
    const q = [x0 + s * k * 0.75 + rr(-0.2, 0.2), GY + 0.35 + k * 0.25, z2 + rr(-0.2, 0.2)];
    person(b, q[0], q[1] - 0.3, q[2], pick(['#e8463c', '#3a78c8', '#f4c23a', '#4aa86a', '#c85aa0']), { s: 0.55, ry: -s * Math.PI / 2, wave: R() < 0.4, seated: true }); pts.push([q[0], q[1] + 0.42, q[2]]);
  }
  g_add(kit, b.mesh(), l.list.length ? l.mesh(GLOW(), false) : new THREE.Group());
  const lamps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial(), pts.length);
  pts.forEach((p, i) => { D.position.set(...p); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); lamps.setMatrixAt(i, D.matrix); lamps.setColorAt(i, C(['#ffe070', '#ff7090', '#70e0ff', '#b0ff90'][i % 4])); });
  g_add(kit, lamps);
  // 踏み切りの矢印の灯りと、跳ぶ玉の光の尾
  const arrows = [0, 1, 2].map((i) => { const a = new Bag(); for (const s of [-1, 1]) a.box('#ffe860', 0, 0, s * 0.5, 0.18, 0.05, 1.2, s * 0.7); const m = a.mesh(GLOW(), false); m.position.set(L.x + 0.6 + i * 1.1, L.y + 0.06, z); g_add(kit, m); return m; });
  // 飛ぶ道すじに光の輪。踏み切ると花火が開く
  const hoops = [0.16, 0.4, 0.64].map((s, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 6, 36), new THREE.MeshBasicMaterial({ color: ['#ff7ab0', '#ffe060', '#70e8ff'][i] }));
    m.position.set(L.x + L.vx * s, L.y + L.vy * s - 8 * s * s, z); m.rotation.y = Math.PI / 2; g_add(kit, m); return m;
  });
  const N = 70, works = [[-3, 6, -9], [4, 8, -7], [-9, 5, -6], [-12, 7, 6], [-1, 9, -12]].map(([x, y, dz], i) => {
    const m = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: ['#ff6a8a', '#ffd040', '#60d8ff', '#90ff90', '#d890ff'][i] }), N));
    const dir = Array.from({ length: N }, () => { const a = R() * TAU, c = R() * 2 - 1, q = Math.sqrt(1 - c * c), v = rr(1.6, 2.6); return [Math.cos(a) * q * v, c * v, Math.sin(a) * q * v]; });
    m.frustumCulled = false; m.visible = false; g_add(kit, m); return { m, dir, at: [x, y, z + dz], wait: i * 0.18 };
  });
  kit.anim.push((t, w) => {
    hoops.forEach((m, i) => { m.visible = st.phase > 1.2 && !(st.end > 0.3); m.scale.setScalar(1 + Math.sin(t * 5 - i * 1.4) * 0.05); });
    const from = w.race?.air || w.race?.flew;
    for (const f of works) {
      const a = from ? w.t - from - f.wait : -1; f.m.visible = a > 0 && a < 1.6; if (!f.m.visible) continue;
      f.dir.forEach(([x, y, zz], i) => { const k = 1 - Math.exp(-3 * a); D.position.set(f.at[0] + x * k, f.at[1] + y * k - a * a * 0.5, f.at[2] + zz * k); D.rotation.set(0, 0, 0); D.scale.setScalar(Math.max(0.01, 1.3 - a * 0.8)); D.updateMatrix(); f.m.setMatrixAt(i, D.matrix); });
      f.m.instanceMatrix.needsUpdate = true;
    }
  });
  kit.anim.push((t) => { arrows.forEach((m, i) => { m.visible = (t * 3 + i) % 3 < 2; }); lamps.visible = st.phase > 1.2; });
}

/* ---- ゴールの門、旗、紙吹雪 ---- */
function goalFlags(kit, st) {
  const K = window.KatamukiRace, g = K.goalP, b = new Bag(), l = new Bag();
  const arch = (x, y, z, hw, ry, check) => {
    const ux = Math.sin(ry), uz = Math.cos(ry);
    for (const s of [-1, 1]) { const px = x + ux * hw * s, pz = z + uz * hw * s; b.cyl('#f6f2e8', px, y + 1.5, pz, 0.16, 3, 10); for (let i = 0; i < 4; i++) b.cyl('#e8463c', px, y + 0.4 + i * 0.7, pz, 0.175, 0.3, 10); l.ball('#ffe070', px, y + 3.1, pz, 0.22); }
    for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { const s = -hw + (i + 0.5) * hw / 7; b.box(check ? ((i + j) % 2 ? '#2a2430' : '#f6f2e8') : ((i + j) % 2 ? '#3a78c8' : '#f4c23a'), x + ux * s, y + 2.75 + j * 0.3, z + uz * s, 0.12, 0.3, hw / 7, ry); }
  };
  arch(0, 0, -12.5, 3.6, Math.PI / 2, false);
  arch(g[0] - 1, g[1], g[2], 3.7, 0, true);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) b.box((i + j) % 2 ? '#2a2430' : '#f6f2e8', g[0] - 3 + i * 0.45 + 0.2, g[1] + 0.012, g[2] - 3 + j * 0.43 + 0.2, 0.43, 0.012, 0.41);
  g_add(kit, b.mesh(), l.mesh(GLOW(), false));
  // 旗の門の向こうに昇る朝日
  const sun = new THREE.Group(), disc = new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, fog: false }), ray = glowMat('#ffb060'), halo = new THREE.SpriteMaterial({ color: '#ff9a50', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: canvasTex(128, (c) => { const q = c.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }) });
  sun.add(new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), disc)); const hs = new THREE.Sprite(halo); hs.scale.setScalar(34); sun.add(hs);
  for (let i = 0; i < 11; i++) { const geo = new THREE.PlaneGeometry(2.4, 26); geo.translate(0, -13, 0); const q = new THREE.Mesh(geo, ray); q.rotation.z = Math.PI / 2 + i / 10 * Math.PI; sun.add(q); }
  sun.position.set(g[0] - 50, 1.5, g[2] - 33); sun.rotation.y = Math.atan2(50, 33); fx(sun); g_add(kit, sun);
  kit.anim.push((t) => { const k = st.end || 0; sun.visible = k > 0.02; disc.opacity = k; halo.opacity = 0.8 * k; ray.opacity = k * (0.3 + 0.05 * Math.sin(t * 2)); });
  const N = 1100, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), seed = [];
  for (let i = 0; i < N; i++) { seed.push([rr(-10, 4), rr(0, 7), i < 500 ? rr(-5, 5) : rr(-19, 2), rr(0.5, 1.4), rr(0, 6)]); m.setColorAt(i, C(['#ff5a5a', '#ffd040', '#5ac8ff', '#8ae070', '#ff8ac8', '#ffffff'][i % 6])); }
  fx(m); m.frustumCulled = false; g_add(kit, m);
  kit.anim.push((t, w) => {
    m.visible = w.checkIndex >= 7; if (!m.visible) return;
    seed.forEach(([x, y, z, v, a], i) => { D.position.set(g[0] + x + Math.sin(t * v + a) * 0.4, g[1] + 0.1 + ((y - t * v * 0.9) % 7 + 7) % 7, g[2] + z); D.rotation.set(t * v * 3 + a, a, t * v); D.scale.setScalar(1); D.updateMatrix(); m.setMatrixAt(i, D.matrix); });
    m.instanceMatrix.needsUpdate = true;
  });
}

/* ---- 隠し ---- */
function secrets(kit, st) {
  for (const [id, x, y, z] of window.KatamukiRace.SECRETS) {
    const b = new Bag(), l = new Bag();
    if (id === 'snail') { b.ball('#d8a060', 0, 0.12, 0, 0.34, 0.12, 0.14); b.ball('#c85a3a', -0.06, 0.34, 0, 0.26); b.ball('#f4c23a', -0.06, 0.34, 0, 0.14, 0.14, 0.28); for (const s of [-0.07, 0.07]) { b.stick('#d8a060', [0.24, 0.16, s], [0.34, 0.42, s], 0.025); l.ball('#ffffff', 0.34, 0.44, s, 0.045); } }
    if (id === 'bottle') { b.cyl('#4ac8a0', 0, 0.16, 0, 0.14, 0.42, 10, 0, 0, Math.PI / 2); b.cyl('#4ac8a0', 0.3, 0.16, 0, 0.06, 0.2, 8, 0, 0, Math.PI / 2); b.cyl('#c88a50', 0.43, 0.16, 0, 0.065, 0.07, 8, 0, 0, Math.PI / 2); l.box('#fff8e0', -0.02, 0.16, 0, 0.22, 0.16, 0.16); }
    if (id === 'mushroom') for (const [dx, dz, s] of [[0, 0, 1], [0.35, 0.2, 0.6], [-0.2, 0.3, 0.45]]) { b.cyl('#f4ecd8', dx, 0.2 * s, dz, 0.08 * s, 0.4 * s, 8); l.ball('#7affd8', dx, 0.44 * s, dz, 0.27 * s, 0.16 * s, 0.27 * s); l.ball('#ffffff', dx + 0.1 * s, 0.57 * s, dz + 0.1 * s, 0.05 * s); }
    const g = new THREE.Group(); g.add(b.mesh()); if (l.list.length) g.add(l.mesh(GLOW(), false)); g.position.set(x, y + 0.02, z); g_add(kit, g);
    kit.anim.push((t, w) => { const at = w.race?.[id], a = at ? w.t - at : 9; g.position.y = y + 0.02 + (a < 1.4 ? Math.abs(Math.sin(a * 7)) * 0.6 * (1 - a / 1.4) : 0); g.rotation.y = a < 1.4 ? a * 9 : -0.6; });
  }
}

/* ---- 一緒に走る車。道の奥側の細い並走路を、玉の前後について走る ---- */
function friends(kit, st, line) {
  // 並走路は道の片側に通す。側を変えると、玉の道を横切る
  const lane = line.map(({ hw }) => -(hw + 0.85));
  const at = (s) => {
    let lo = 0, hi = line.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (line[m].s < s) lo = m; else hi = m; }
    const a = line[lo], b = line[hi], k = clamp01((s - a.s) / (b.s - a.s || 1)), p = a.p.map((v, j) => v + (b.p[j] - v) * k), e = lane[lo] + (lane[hi] - lane[lo]) * k;
    return { x: p[0] - Math.sin(p[6]) * e, y: p[1], z: p[2] + Math.cos(p[6]) * e, th: p[6], p, e };
  };
  const total = line[line.length - 1].s, cars = [];
  const GAP = [[3.2, 0.9, 2.5], [-3.5, 1.3, 2.2], [8, 0.7, 3], [-7, 1.1, 1.8], [13, 0.8, 2.6], [-11, 1, 2]];
  const beam = glowMat('#fff2c0'), cone = new THREE.ConeGeometry(1.5, 8, 12, 1, true); cone.translate(0, -4, 0); cone.rotateZ(Math.PI / 2); cone.scale(1, 0.45, 1);
  GAP.forEach(([off, rate, sway], i) => {
    const m = car(i), light = fx(new THREE.Mesh(cone, beam)); light.position.set(0.6, 0.35, 0); light.rotation.y = -0.2; m.add(light);
    g_add(kit, m); cars.push({ m, light, off, rate, sway, s: off });
  });
  // ゴールの手前で、玉の左右に並ぶ位置 [後ろへ, 横へ]
  const ROW = [[0.3, 1.5], [0.5, -1.5], [1.9, 2.3], [2.2, -2.3], [3.6, 1], [3.9, -1.2]];
  st.line = line;
  let idx = 0;
  kit.anim.push((t, w) => {
    const b = w.ball;
    let best = 1e9, bi = idx;
    for (let i = Math.max(0, idx - 40); i < Math.min(line.length, idx + 40); i++) { const p = line[i].p, d = Math.hypot(p[0] - b.x, p[2] - b.z) + Math.abs(p[1] + 0.3 - b.y) * 2; if (d < best) { best = d; bi = i; } }
    if (best > 9 && !w.race?.air) for (let i = 0; i < line.length; i++) { const p = line[i].p, d = Math.hypot(p[0] - b.x, p[2] - b.z) + Math.abs(p[1] + 0.3 - b.y) * 2; if (d < best) { best = d; bi = i; } }
    idx = bi; st.at = line[bi].s;
    const dt = st.lastCar === undefined || Math.abs(w.t - st.lastCar) > 0.5 ? 99 : w.t - st.lastCar; st.lastCar = w.t;
    beam.opacity = w.ball.x < -22 ? 0.6 * clamp01(1 - Math.abs(st.phase - 2.9) * 0.9) : 0;
    const end = st.end || 0, B = line[bi].p, lat = -(b.x - B[0]) * Math.sin(B[6]) + (b.z - B[2]) * Math.cos(B[6]);
    cars.forEach((c, i) => {
      c.light.visible = beam.opacity > 0.01;
      const want = Math.min(total - 0.5, Math.max(0.5, line[bi].s + c.off + Math.sin(t * 0.35 * c.rate + i) * c.sway));
      c.s += (want - c.s) * (1 - Math.exp(-c.rate * 1.6 * Math.max(0, dt)));
      const q = at(c.s);
      c.m.position.set(q.x, q.y + 0.02 + Math.abs(Math.sin(t * 13 + i)) * 0.025, q.z); c.m.rotation.y = -q.th;
      if (end > 0) {
        const f = at(line[bi].s - ROW[i][0]), e = lat + ROW[i][1];
        c.m.position.lerp(st.tmpV ||= new THREE.Vector3(), 0).lerp(st.tmpV.set(f.p[0] - Math.sin(f.th) * e, c.m.position.y, f.p[2] + Math.cos(f.th) * e), end);
      }
    });
  });
  // 並走路の板
  const P = [], uv = [], idxs = [];
  line.forEach((q, i) => {
    const p = q.p, e = lane[i];
    for (const d of [-0.5, 0.5]) { P.push(p[0] - Math.sin(p[6]) * (e + d), p[1] - 0.06, p[2] + Math.cos(p[6]) * (e + d)); uv.push(q.s / 4, d + 0.5); }
    // 跳び台の間と区間の継ぎ目の飛びは、つながない
    if (i && q.s - line[i - 1].s < 2.5 && Math.abs(p[1] - line[i - 1].p[1]) < 0.7) { const a = (i - 1) * 2; idxs.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  });
  const tex = canvasTex(64, (g) => { g.fillStyle = '#7a7686'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ece8dc'; g.fillRect(0, 0, 64, 4); g.fillRect(0, 60, 64, 4); g.fillRect(8, 30, 26, 4); });
  const lm = strip(P, uv, idxs, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 })); lm.receiveShadow = true; g_add(kit, lm);
  // 玉の後ろに流れる光の線
  const N = 40, tp = new Float32Array(N * 6), tg = new THREE.BufferGeometry(), ti = [], hist = [];
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); for (let i = 0; i < N - 1; i++) { const a = i * 2; ti.push(a, a + 1, a + 3, a, a + 3, a + 2); } tg.setIndex(ti);
  const col = new Float32Array(N * 6); for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const k = (1 - i / N) ** 2; col.set([1 * k, 0.75 * k, 0.35 * k], i * 6 + j * 3); } tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const trail = fx(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); trail.frustumCulled = false; g_add(kit, trail);
  let lt = -9;
  kit.anim.push((t, w) => {
    const b = w.ball;
    if (w.t - lt > 1 / 70 || w.t < lt) {
      if (!hist.length || Math.hypot(b.x - hist[0][0], b.z - hist[0][2]) > 3) { hist.length = 0; for (let i = 0; i < N; i++) hist.push([b.x, b.y, b.z]); }
      hist.unshift([b.x, b.y, b.z]); hist.length = N; lt = w.t;
    }
    const v = Math.hypot(b.vx, b.vz), wd = clamp01((v - 3.5) / 5) * 0.22 + (w.race?.air ? 0.3 : 0), nx = -b.vz / (v || 1), nz = b.vx / (v || 1);
    for (let i = 0; i < N; i++) { const p = hist[i], k = wd * (1 - i / N); tp.set([p[0] + nx * k, p[1] - 0.05, p[2] + nz * k, p[0] - nx * k, p[1] - 0.05, p[2] - nz * k], i * 6); }
    tg.attributes.position.needsUpdate = true;
  });
}

/* ---- 雨と霧 ---- */
function weather(kit, st) {
  const N = 900, p = new Float32Array(N * 6), seed = [];
  for (let i = 0; i < N; i++) seed.push([rr(-14, 14), rr(0, 12), rr(-14, 14), rr(9, 15)]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const rain = fx(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c8dcff', transparent: true, opacity: 0.5, depthWrite: false }))); rain.frustumCulled = false; g_add(kit, rain);
  const puff = canvasTex(128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
  const fm = new THREE.SpriteMaterial({ map: puff, color: '#c8dce8', transparent: true, opacity: 0, depthWrite: false }), fogs = [];
  for (let i = 0; i < 90; i++) { const s = fx(new THREE.Sprite(fm)), q = [rr(-56, -30), rr(-1.8, 0), rr(-2, 36)]; s.scale.set(rr(4, 8), rr(1.4, 2.6), 1); s.position.set(...q); g_add(kit, s); fogs.push([s, q, rr(0, 6)]); }
  const fly = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: '#d8ff80' }), 80), home = [];
  for (let i = 0; i < 80; i++) home.push([rr(-52, -28), rr(-0.4, 2), rr(-2, 34), rr(0, 6)]);
  fx(fly); fly.frustumCulled = false; g_add(kit, fly);
  kit.anim.push((t, w) => {
    fly.visible = st.phase > 2.3 && st.phase < 3.6;
    if (fly.visible) { home.forEach(([x, y, z, a], i) => { D.position.set(x + Math.sin(t * 0.7 + a) * 0.8, y + Math.sin(t * 1.3 + a * 2) * 0.35, z + Math.cos(t * 0.5 + a) * 0.8); D.rotation.set(0, 0, 0); D.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 2.2 + a * 3))); D.updateMatrix(); fly.setMatrixAt(i, D.matrix); }); fly.instanceMatrix.needsUpdate = true; }
    const b = w.ball, wet = clamp01(1 - Math.abs(st.phase - 1) * 1.4);
    rain.visible = wet > 0.02; rain.material.opacity = 0.55 * wet;
    if (rain.visible) { seed.forEach(([x, y, z, v], i) => { const yy = ((y - t * v) % 12 + 12) % 12 - 2; p.set([b.x + x, b.y + yy, b.z + z, b.x + x + 0.07, b.y + yy + 0.55, b.z + z], i * 6); }); g.attributes.position.needsUpdate = true; }
    fm.opacity = 0.75 * clamp01(1 - Math.abs(st.phase - 3) * 1.1);
    for (const [s, q, a] of fogs) { s.visible = fm.opacity > 0.01; s.position.x = q[0] + Math.sin(t * 0.2 + a) * 1.6; }
  });
}

/* ---- 時間の移り変わり: 0 昼 1 夕立 2 夜 3 霧 4 夜明け ---- */
const LOOK = [
  { sun: '#fff0d4', p: 2.7, haze: '#bfdcf0', near: 32, far: 105, up: '#bfe0ff', fill: 0.9, env: 0.6, bloom: 0.3, lamp: 0, road: 0.25 },
  { sun: '#a8b4d0', p: 1.1, haze: '#4a5878', near: 14, far: 70, up: '#8898c0', fill: 0.85, env: 0.55, bloom: 0.55, lamp: 0.55, road: 1.3 },
  { sun: '#7890e0', p: 0.7, haze: '#101838', near: 18, far: 80, up: '#4a5cae', fill: 0.8, env: 0.35, bloom: 0.65, lamp: 1, road: 0.9 },
  { sun: '#a8d0e0', p: 1.0, haze: '#5a7884', near: 12, far: 52, up: '#90b8c0', fill: 0.95, env: 0.45, bloom: 0.5, lamp: 0.5, road: 0.5 },
  { sun: '#ffb070', p: 2.1, haze: '#e89890', near: 26, far: 90, up: '#e8b8d0', fill: 0.75, env: 0.5, bloom: 0.3, lamp: 0.12, road: 0.3 },
];
let ST = null;
export default {
  ground: GY,
  dust: [-0.2, 0.05, '#ffe0b0'],
  rail: { color: '#d8dce4', metalness: 0.5, roughness: 0.4 },
  trim: null,
  skirt: () => 0.5,
  thick: 0.2,
  foe: null,
  mat() { return roadMat('asphalt'); },
  side() { return new THREE.MeshStandardMaterial({ color: '#4b4f5a', side: THREE.DoubleSide }); },
  sheet(s, kit) {
    // 下を道が通るかは、先に並んだ区間も含めて調べる
    kit.under ||= (x, y, z) => kit.lv.sheets.some((q) => q.pts.some((p) => p[1] < y - 1.5 && Math.hypot(p[0] - x, p[2] - z) < 1));
    return roadSheet(s, kit);
  },
  rails() { return new THREE.Group(); },
  mover(m, kit) {
    if (m.type !== 'bump') return null;
    const g = new THREE.Group(), b = new Bag();
    if (m.skin === 'tyres') for (let i = 0; i < 3; i++) { b.cyl('#1c1a24', 0, 0.14 + i * 0.27, 0, m.r, 0.24, 14); b.cyl(i === 1 ? '#f4c23a' : '#c8ccd4', 0, 0.14 + i * 0.27, 0, m.r * 0.45, 0.26, 8); }
    else if (m.skin === 'barrel') { b.cyl('#a86a38', 0, 0.45, 0, m.r, 0.9, 12); for (const y of [0.2, 0.7]) b.cyl('#4a3a30', 0, y, 0, m.r + 0.03, 0.08, 12); }
    else { b.cyl('#8a5a34', 0, 0.35, 0, m.r, 0.7, 10); b.cyl('#e0b880', 0, 0.71, 0, m.r * 0.85, 0.03, 10); b.cyl('#8a5a34', 0, 0.73, 0, m.r * 0.4, 0.03, 8); b.ball('#5a8a3a', m.r * 0.8, 0.1, 0.1, 0.2, 0.1, 0.2); }
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { const a = m.hit ? w.t - m.hit : 9; g.scale.setScalar(a < 0.5 ? 1 + Math.sin(a * 25) * 0.15 * (1 - a * 2) : 1); });
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), b = new Bag(), l = new Bag();
    // 通ると色が変わる道ばたの旗
    const K = window.KatamukiRace, line = K.COURSE.flatMap((q) => q.pts), cx = c.x + c.w / 2, cz = c.z + c.d / 2;
    const p = line.reduce((m, q) => (Math.hypot(q[0] - cx, q[2] - cz) + Math.abs(q[1] - c.h) < Math.hypot(m[0] - cx, m[2] - cz) + Math.abs(m[1] - c.h) ? q : m));
    for (const s of [-1, 1]) { const q = K.beside(p, s * (p[3] + 0.15)); b.cyl('#4a4458', q[0], q[1] + 0.6, q[2], 0.07, 1.2, 8); l.ball('#ffffff', q[0], q[1] + 1.32, q[2], 0.15); }
    const lm = new THREE.MeshBasicMaterial({ color: '#8a4a48' });
    g.add(b.mesh(), l.mesh(lm, false)); kit.anim.push((t, w) => { lm.color.set(w.checkIndex >= i ? '#ffd860' : '#8a4a48'); });
    return g;
  },
  goal() { return new THREE.Group(); },
  sky(g, W2, H2) { const q = g.createLinearGradient(0, 0, 0, H2); q.addColorStop(0, '#4a90d8'); q.addColorStop(0.6, '#bfe0f5'); q.addColorStop(1, '#f6e3c0'); g.fillStyle = q; g.fillRect(0, 0, W2, H2); },
  build(kit) { ST = { phase: 0 }; build(kit, ST); },
  mood(t, w, env) {
    const st = ST; if (!st) return;
    const want = [0, 0, 0.35, 1, 1.6, 2, 2, 3, 4][Math.max(0, Math.min(8, w.checkIndex + 1))];
    const dt = st.last === undefined || Math.abs(w.t - st.last) > 0.5 ? 99 : Math.max(0, w.t - st.last); st.last = w.t;
    st.phase += (want - st.phase) * (1 - Math.exp(-0.8 * dt));
    const p = st.phase, i = Math.min(LOOK.length - 2, Math.floor(p)), f = p - i, A = LOOK[i], B = LOOK[i + 1], num = (k) => A[k] + (B[k] - A[k]) * f;
    st.tmp ||= new THREE.Color();
    const col = (k, out) => out.set(A[k]).lerp(st.tmp.set(B[k]), f);
    col('sun', env.sun.color); env.sun.intensity = num('p'); col('haze', env.haze.color); col('up', env.fill.color); env.fill.groundColor.copy(env.haze.color).multiplyScalar(0.7); env.fill.intensity = num('fill');
    env.scene.environmentIntensity = num('env'); env.bloom.strength = num('bloom');
    env.rim.color.set(p > 3.4 ? '#ffb080' : '#a0b8ff'); env.rim.intensity = 0.8;
    const lamp = num('lamp');
    st.ground.color.set('#ffffff').lerp(st.tmp.set('#55689a'), clamp01(lamp * 1.1 - 0.1));
    st.ground.emissiveIntensity = lamp; st.walls.emissiveIntensity = lamp * 1.2;
    roadMat('wet').emissiveIntensity = num('road') * 0.8;
    const cam = env.camera;
    env.haze.near = num('near'); env.haze.far = num('far');
    if (!cam) return;
    // 跳んでいる間と、ゴール前は引く
    const fly = w.race?.air ? 1 : 0;
    const last = w.checkIndex >= 7 ? smooth(-19, -9, w.ball.x) : 0;
    st.end = st.end === undefined || dt > 1 ? last : st.end + (last - st.end) * (1 - Math.exp(-2.5 * dt));
    const want2 = Math.max(fly, 0.15);
    st.zoom = st.zoom === undefined || dt > 1 ? want2 : st.zoom + (want2 - st.zoom) * (1 - Math.exp(-2.2 * dt));
    const k = st.zoom, base = 25 * Math.max(1, Math.min(1.45, 0.95 / cam.aspect));
    // ゴールは目線を下げ、旗の門と朝日を背にする
    const e = st.end;
    cam.position.set(1, 0.98 - 0.72 * e, 1 - 0.3 * e).setLength(base * (1 + 0.34 * k - (cam.aspect < 1 ? 0.06 : 0.32) * e)); cam.lookAt(0, -3.6 * Math.max(0, k - 0.15) * (1 - e) + (cam.aspect < 1 ? 4.2 : 1.7) * e, 0);
    cam.fov = 30 + 7 * k; cam.far = 420; cam.updateProjectionMatrix();
    env.haze.near += 20 * k + 8 * e; env.haze.far += 45 * k + 40 * e;
  },
  react(e, api) {
    if (e.type === 'ride' && e.skin === 'pit') { const b = api.world.ball; api.burst?.({ x: b.x, y: b.y + 0.5, z: b.z }, 30, 2, ['#ffffff', '#8ae0ff', '#fff0a0'], 1, 0.6, 3); api.sound?.event?.(e); return true; }
    if (e.type !== 'secret') return false;
    const b = api.world.ball; api.burst?.({ x: b.x, y: b.y + 0.8, z: b.z }, 24, 3, ['#ffd84a', '#ff8ab0', '#8ad0ff'], 1, 1.2, 6);
    api.sound?.event?.(e);
    return true;
  },
};
