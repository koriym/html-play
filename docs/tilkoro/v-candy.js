// お菓子工場。砂糖の倉から箱詰めまで、機械の並ぶ夜の工場を下っていく。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const { PI, sin, cos, abs, max, min, hypot, floor, round } = Math, TAU = PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color();
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const GROUND = -5;

const G = {
  box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 10, 6), bead: new THREE.SphereGeometry(1, 6, 4),
  rod: new THREE.CylinderGeometry(1, 1, 1, 10), thin: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), cone: new THREE.ConeGeometry(1, 1, 12),
  dome: new THREE.SphereGeometry(1, 14, 5, 0, TAU, 0, PI / 2), ring: new THREE.TorusGeometry(1, 0.07, 4, 16), fat: new THREE.TorusGeometry(1, 0.22, 6, 14),
};
const lathe = (p, n = 20) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

// 小さい物と道から遠い物に使う粗い形。[少し粗い, ずっと粗い]
const LOD = new Map([
  [G.ball, [new THREE.SphereGeometry(1, 8, 5), G.bead]],
  [G.bead, [G.bead, new THREE.SphereGeometry(1, 5, 3)]],
  [G.rod, [new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.CylinderGeometry(1, 1, 1, 6)]],
  [G.cone, [new THREE.ConeGeometry(1, 1, 8), new THREE.ConeGeometry(1, 1, 6)]],
  [G.dome, [new THREE.SphereGeometry(1, 10, 4, 0, TAU, 0, PI / 2), new THREE.SphereGeometry(1, 8, 3, 0, TAU, 0, PI / 2)]],
  [G.fat, [new THREE.TorusGeometry(1, 0.22, 4, 11), new THREE.TorusGeometry(1, 0.22, 3, 8)]],
  [G.ring, [new THREE.TorusGeometry(1, 0.07, 3, 9), new THREE.TorusGeometry(1, 0.07, 3, 7)]],
]);
const lod = (g, p, s) => {
  const v = LOD.get(g); if (!v) return g;
  const w = Array.isArray(s) ? max(s[0], s[2]) : s, far = p[0] < -6 || p[0] > 45 || p[2] < -6 || p[2] > 49;
  return w < (far ? 1.2 : 0.5) ? v[1] : far || w < 1.3 ? v[0] : g;
};

// 材質ごとに 1 つの網へまとめる。色は頂点色
class Bag {
  constructor() { this.m = new Map(); }
  add(mat, g0, p = [0, 0, 0], col = '#fff', s = 1, r = [0, 0, 0]) {
    const lit = mat.lit; if (lit) mat = M.glow;
    const g = lod(g0, p, s).clone().applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V3(...s) : V3(s, s, s)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    if (!g.index) g.setIndex([...Array(n).keys()]);
    if (lit) C.copy(lit); else C.set(col); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (this.m.get(mat) || this.m.set(mat, []).get(mat)).push(g); return this;
  }
  push(mat, g) { (this.m.get(mat) || this.m.set(mat, []).get(mat)).push(g); }
  // 2 点を結ぶ丸棒
  rod(mat, a, b, r, col) {
    const d = V3(...b).sub(V3(...a)), len = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
    return this.add(mat, G.thin, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], col, [r, len, r], [e.x, e.y, e.z]);
  }
  // 折れ線の管。曲がり目は玉、節は輪
  pipe(mat, pts, r, col) {
    pts.forEach((p, i) => {
      this.add(mat, G.bead, p, col, r * 1.25);
      if (i) { const a = pts[i - 1]; this.rod(mat, a, p, r, col); const n = max(1, floor(V3(...p).distanceTo(V3(...a)) / 3)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; this.rod(mat, a.map((v, j) => v + (p[j] - v) * (t - 0.008)), a.map((v, j) => v + (p[j] - v) * (t + 0.008)), r * 1.45, col); } }
    });
    return this;
  }
  into(group) {
    const keep = group.userData.collect;
    if (keep) {
      // 高い物は影を落とし、床の上の低い物は落とさない。画面の外を省けるように場所で分ける
      for (const [mat, list] of this.m) for (const g of list) {
        g.computeBoundingBox(); const b = g.boundingBox, x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2;
        const low = b.max.y < GROUND + 3.6, n = low ? 18 : 16, key = `${low ? 'lo' : 'hi'}${floor(x / n)},${floor(z / n)}`;
        (keep.get(key) || keep.set(key, new Bag()).get(key)).push(mat, g);
      }
      this.m.clear(); return group;
    }
    for (const [mat, list] of this.m) { const o = new THREE.Mesh(mergeGeometries(list), mat); if (mat.transparent) fx(o); else { o.castShadow = !group.userData.flat; o.receiveShadow = true; } group.add(o); }
    this.m.clear(); return group;
  }
}

// 材質は面を組むたびに作り直す
let M;
function mats() {
  const vc = (o) => phys({ vertexColors: true, ...o });
  const lit = (c, k) => ({ lit: lin(c).multiplyScalar(k) });
  const metal = vc({ metalness: 0.85, roughness: 0.34 });
  return {
    paint: vc({ roughness: 0.55, clearcoat: 0.3 }), gloss: vc({ roughness: 0.14, clearcoat: 1 }), metal, iron: metal,
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    warm: lit('#ffc266', 2.2), hot: lit('#ff6a1f', 3), cool: lit('#7ff5e2', 1.8), white: lit('#fff1d8', 1.6), pinkL: lit('#ff6fae', 2), violetL: lit('#a77bff', 2), candy: lit('#ff2f55', 1.3),
    steam: new THREE.MeshStandardMaterial({ color: '#fff', emissive: lin('#ffe8e0'), emissiveIntensity: 0.18, transparent: true, opacity: 0.11, depthWrite: false }),
  };
}

// 場所の色。[道の上の中心, 背景に見える床の中心, 床の色, かすみの色, 空からの光]
const ZONES = [
  [[2, 2], [-17, -17], '#c4dcff', '#7894c8', '#d4e8ff'],
  [[12, 2], [-3, -21], '#d01c50', '#8a1438', '#ffa8c0'],
  [[14, 9], [-7, -1], '#c08418', '#7e4c10', '#ffd890'],
  [[14, 19], [3, 22], '#66d8e8', '#1c6a7a', '#c0f4ff'],
  [[18, 23], [12, 12], '#8a3c08', '#6e2c04', '#ffb060'],
  [[32, 23], [26, 13], '#8a3c08', '#6e2c04', '#ffb060'],
  [[34, 30], [26, 24], '#ee6ea2', '#9a3e70', '#ffd0e4'],
  [[34, 40], [32, 36], '#4a2ea8', '#2c1c60', '#c8b0ff'],
];

/* ---------- 絵 ---------- */
// 4×4 マスの床。each は 1 マスの飾り
const tiles = (a, b, line, each) => canvasTex(512, (g, s) => {
  const r = rng(7), c = s / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * c, y = j * c, odd = (i + j) & 1;
    g.fillStyle = odd ? b : a; g.fillRect(x, y, c, c);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, y + 4, c - 8, 6); g.fillRect(x + 4, y + 4, 6, c - 8);
    g.fillStyle = 'rgba(60,20,10,.18)'; g.fillRect(x + 4, y + c - 10, c - 8, 6); g.fillRect(x + c - 10, y + 4, 6, c - 8);
    each?.(g, x, y, c, odd, r);
    g.strokeStyle = line; g.lineWidth = 5; g.strokeRect(x, y, c, c);
  }
});
const disc = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const FLOORS = {
  sugar: () => tiles('#dbe8fb', '#8fbbe8', '#4f74ac', (g, x, y, c, odd, r) => { for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? '#fff' : 'rgba(90,140,200,.3)'; g.fillRect(x + 10 + r() * (c - 20), y + 10 + r() * (c - 20), 4, 4); } }),
  kettle: () => tiles('#ffcf5a', '#e8503f', '#8c2a18', (g, x, y, c, odd) => { g.strokeStyle = odd ? '#ffd873' : '#c43b26'; g.lineWidth = 8; g.beginPath(); for (let a = 0; a < 14; a += 0.2) g.lineTo(x + c / 2 + cos(a) * a * 3, y + c / 2 + sin(a) * a * 3); g.stroke(); }),
  waffle: () => tiles('#f6c25c', '#eeb04a', '#8a4d16', (g, x, y, c) => { for (const i of [0, 1]) for (const j of [0, 1]) { const a = x + 14 + i * 56, b = y + 14 + j * 56; g.fillStyle = '#c9812a'; g.fillRect(a, b, 44, 44); g.fillStyle = '#e8a544'; g.fillRect(a + 7, b + 9, 37, 35); } }),
  cool: () => tiles('#8fe0c4', '#ac90e8', '#3c6684', (g, x, y, c, odd) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; for (let k = 0; k < 3; k++) { const a = k * PI / 3; g.beginPath(); g.moveTo(x + c / 2 - cos(a) * 28, y + c / 2 - sin(a) * 28); g.lineTo(x + c / 2 + cos(a) * 28, y + c / 2 + sin(a) * 28); g.stroke(); } }),
  oven: () => tiles('#ffb45e', '#e8813a', '#6e2b10', (g, x, y, c) => { for (const i of [0.28, 0.72]) for (const j of [0.28, 0.72]) disc(g, x + i * c, y + j * c, 9, 'rgba(120,48,12,.5)'); disc(g, x + c / 2, y + c / 2, 22, '#ffd08a'); }),
  cream: () => tiles('#ffc3d8', '#fff0b8', '#b85a7a', (g, x, y, c, odd) => { for (let k = 0; k < 8; k++) disc(g, x + c / 2 + cos(k * TAU / 8) * 26, y + c / 2 + sin(k * TAU / 8) * 26, 13, odd ? '#fff8d8' : '#ffe0ec'); disc(g, x + c / 2, y + c / 2, 14, '#ff5f86'); }),
  box: () => tiles('#ffd25a', '#fbe6a8', '#8a5a12', (g, x, y, c, odd) => { g.fillStyle = '#e0304e'; g.fillRect(x + c / 2 - 9, y, 18, c); g.fillRect(x, y + c / 2 - 9, c, 18); disc(g, x + c / 2, y + c / 2, 17, '#ff5c76'); disc(g, x + c / 2, y + c / 2, 7, '#ffd25a'); }),
};
// 切り口はケーキの層
const layers = () => canvasTex(512, (g, s) => {
  const r = rng(3), u = s / 4;
  for (let k = 0; k < 4; k++) {
    const y = k * u;
    g.fillStyle = k & 1 ? '#c9793c' : '#e3a052'; g.fillRect(0, y, s, u);
    for (let i = 0; i < 260; i++) disc(g, r() * s, y + r() * u, 1 + r() * 3.5, r() < 0.5 ? 'rgba(110,50,20,.3)' : 'rgba(255,226,160,.35)');
    g.fillStyle = k & 1 ? '#fff0e0' : '#e9446a'; g.fillRect(0, y + u * 0.55, s, u * 0.17);
    g.fillStyle = '#4a2012'; g.fillRect(0, y, s, u * 0.14); for (let i = 0; i < 9; i++) disc(g, i * s / 9 + 20, y + u * 0.14, 9 + (i * 5) % 9, '#4a2012');
  }
});
const groundPic = () => canvasTex(1024, (g, s) => {
  const r = rng(21), c = s / 4; g.fillStyle = '#6c6c70'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * c, y = j * c;
    g.fillStyle = ['#a8a8ac', '#94949a', '#b8b8bc', '#9c9ca2'][floor(r() * 4)]; g.fillRect(x + 4, y + 4, c - 8, c - 8);
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 6; if ((i + j) % 3 === 0) for (let k = -c; k < c; k += 36) { g.beginPath(); g.moveTo(x + max(10, k), y + max(10, -k)); g.lineTo(x + min(c - 10, k + c), y + min(c - 10, c - k)); g.stroke(); }
    for (const a of [20, c - 20]) for (const b of [20, c - 20]) { disc(g, x + a, y + b, 8, '#3c3c42'); disc(g, x + a - 2, y + b - 2, 4, '#e0e0e4'); }
  }
});
// 床の灯り。通路の点の列と格子の明かり
const glowPic = () => canvasTex(1024, (g, s) => {
  const r = rng(58), c = s / 4; g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * c, y = j * c, k = r();
    if (k < 0.2) { g.fillStyle = k < 0.1 ? '#c9761f' : '#1f9a8a'; for (let n = 0; n < 5; n++) g.fillRect(x + 50, y + 60 + n * 30, c - 100, 10); }
    else if (k < 0.5) for (let n = 0; n < 5; n++) disc(g, x + 20 + n * (c - 40) / 4, y + 4, 7, '#ffbe5a');
  }
});
// とろけたチョコ。太い帯がなめらかに明暗する
const chocoPic = () => canvasTex(512, (g, s) => {
  const r = rng(12); g.fillStyle = '#66290d'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 18; i++) {
    const x = r() * s, w = 18 + r() * 46, c = i % 6 === 5 ? '240,176,112' : r() < 0.6 ? '196,100,42' : '40,13,2';
    for (const dx of [-s, 0, s]) { const q = g.createLinearGradient(x + dx - w, 0, x + dx + w, 0); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(0.5, `rgba(${c},.8)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + dx - w, 0, w * 2, s); }
  }
});
const shinePic = () => canvasTex(512, (g, s) => {
  const r = rng(31); g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const x = r() * s, y = r() * s, len = 90 + r() * 170, w = 4 + r() * 6;
    for (const dy of [0, -s]) { const q = g.createLinearGradient(0, y + dy, 0, y + dy + len); q.addColorStop(0, '#000'); q.addColorStop(0.7, r() < 0.4 ? '#ffd090' : '#a85a1e'); q.addColorStop(1, '#000'); g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(x, y + dy); g.lineTo(x, y + dy + len); g.stroke(); }
  }
});
const signPic = (text, bg) => canvasTex(512, (g, s) => drawSign(g, s, text, bg));
const drawSign = (g, s, text, bg) => {
  g.fillStyle = '#d9a441'; g.beginPath(); g.roundRect(0, 128, s, 256, 60); g.fill();
  g.fillStyle = bg; g.beginPath(); g.roundRect(18, 146, s - 36, 220, 46); g.fill();
  g.fillStyle = '#fff6dc'; g.font = `bold ${min(150, 430 / text.length)}px "Hiragino Maru Gothic ProN", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, s / 2, s / 2 + 6);
  for (let i = 0; i < 12; i++) disc(g, 45 + i * 38.4, 168, 7, '#ffe9a8'), disc(g, 45 + i * 38.4, 344, 7, '#ffe9a8');
};
const softPic = () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.5, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); });

function gearGeo(r, h, teeth) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = i % 4 < 2 ? r : r * 0.84; s[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); }
  for (let k = 0; k < 5; k++) { const p = new THREE.Path(), a = k * TAU / 5; p.absarc(cos(a) * r * 0.45, sin(a) * r * 0.45, r * 0.18, 0, TAU, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -h / 2); return g;
}

/* ---------- 景色 ---------- */
function build({ lv, group, anim, low }) {
  M = mats();
  const r = rng(99), cells = [...lv.cells.values()].map((c) => ({ x: c.x + 0.5, z: c.z + 0.5, h: max(...c.h), lo: min(...c.h), mat: c.mat, c }));
  // 半径 rad・上の高さ top の物が、道とぶつかるか手前に重なるなら false
  const clear = (x, z, top, rad) => cells.every((c) => {
    const k = max(0, (top - c.h) * 1.02), t = max(0, min(k, ((x - c.x) + (z - c.z)) / 2));
    if (abs(x - c.x) < rad + 0.5 && abs(z - c.z) < rad + 0.5) return top < c.lo - 1.6;
    return k === 0 || hypot(x - t - c.x, z - t - c.z) > rad * 0.8 + 0.6;
  });
  // 道の点 a から見て、画面の右へ sx・上へ sy、高さを dy ずらした場所
  const at = (a, sx, sy, dy) => { const s = 2.04 * dy - 2.48 * sy, d = 1.414 * sx; return [a[0] + (s + d) / 2, a[1] + dy, a[2] + (s - d) / 2]; };
  // 道に重なるときは、画面の同じ所のまま奥へ沈める
  const taken = [];
  const spot = (a, sx, sy, dy, rad, tall) => {
    for (let k = 0; k < 24; k++) { const p = at(a, sx, sy, dy - k * 0.5); if (clear(p[0], p[2], p[1] + tall, rad)) { taken.push([p[0], p[2], rad]); return p; } }
    return null;
  };
  const flame = [], steams = [], bubbles = [], gears = [], belts = new Map(), signs = [], stirs = [], fans = [], cakes = [], arms2 = [], collect = new Map();
  group.userData.collect = collect;

  // 台座: 床から立つ鉄の塔
  const stand = (b, x, y, z, w) => {
    const h = y - GROUND; if (h < 0.3) return;
    b.add(M.iron, G.box, [x, y - 0.2, z], '#5d7488', [w * 2.1, 0.4, w * 2.1]);
    b.add(M.metal, G.box, [x, y - 0.02, z], '#c99a4a', [w * 2.2, 0.08, w * 2.2]);
    const s = w * 0.75, n = max(1, round(h / 2.6));
    for (const i of [-s, s]) for (const j of [-s, s]) b.rod(M.iron, [x + i, GROUND, z + j], [x + i, y - 0.3, z + j], 0.11, '#46596c');
    for (let k = 0; k < n; k++) {
      const y0 = GROUND + k * (y - 0.3 - GROUND) / n, y1 = GROUND + (k + 1) * (y - 0.3 - GROUND) / n;
      b.rod(M.iron, [x + s, y0, z - s], [x + s, y1, z + s], 0.055, '#54697c'); b.rod(M.iron, [x - s, y0, z + s], [x + s, y1, z + s], 0.055, '#54697c');
      b.rod(M.iron, [x - s, y1, z + s], [x + s, y1, z + s], 0.07, '#54697c'); b.rod(M.iron, [x + s, y1, z - s], [x + s, y1, z + s], 0.07, '#54697c');
    }
  };
  // 回る歯車。face は軸の向き
  const gear = (x, y, z, rad, speed, face = 'z', col = '#d9a14a') => gears.push({ p: [x, y, z], rad, speed, face, col });
  const lamp = (b, x, y, z, mat = M.warm) => { b.add(M.metal, G.cone, [x, y + 0.16, z], '#c99a4a', [0.24, 0.2, 0.24]); b.add(mat, G.bead, [x, y, z], '#fff', 0.14); };
  const sign = (q, text, bg, w = 3.4, lift = 0) => {
    if (!q) return;
    const p = [q[0], q[1] + lift, q[2]];
    signs.push({ p: [p[0], p[1] + w * 0.3, p[2]], text, bg, w });
    const b = new Bag(); for (const s of [-1, 1]) b.rod(M.metal, [p[0] + s * w * 0.28, p[1] - 3 - lift, p[2] - s * w * 0.28], [p[0] + s * w * 0.28, p[1] + w * 0.3, p[2] - s * w * 0.28], 0.07, '#8a6a3a'); b.into(group);
  };
  // 物を運ぶベルト。items は 1 個の形 (Bag に原点で組む)
  const belt = (p0, p1, w, make, speed = 0.7, gap = 1.3) => {
    const d = V3(...p1).sub(V3(...p0)), len = d.length(), yaw = Math.atan2(-d.z, d.x), pitch = Math.asin(d.y / len), b = new Bag(), mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
    const side = [sin(yaw), 0, cos(yaw)];
    b.add(M.iron, G.box, [mid[0], mid[1] - 0.16, mid[2]], '#2b333f', [len, 0.2, w], [0, yaw, pitch]);
    for (const s of [-1, 1]) b.rod(M.metal, p0.map((v, i) => v + side[i] * s * w * 0.55), p1.map((v, i) => v + side[i] * s * w * 0.55), 0.09, '#d0a050');
    for (let k = 0; k <= len; k += 0.8) b.rod(M.metal, p0.map((v, i) => v + d.getComponent(i) * k / len + side[i] * w * 0.5 - (i === 1 ? 0.14 : 0)), p0.map((v, i) => v + d.getComponent(i) * k / len - side[i] * w * 0.5 - (i === 1 ? 0.14 : 0)), 0.1, '#9aa8b4');
    for (const [p, k] of [[p0, 0.2], [p1, 0.2], [mid, 0]]) if (p[1] - GROUND > 0.6) b.rod(M.iron, [p[0], GROUND, p[2]], [p[0], p[1] - 0.2, p[2]], 0.13, '#46596c');
    b.into(group);
    const key = String(make) + speed, e = belts.get(key) || belts.set(key, { make, speed, list: [] }).get(key);
    e.list.push({ p0, d, yaw, gap, n: max(1, floor(len / gap)) });
  };
  // ぜんまい仕掛けの働き人形。腕で木槌を振る
  const dolls = [];
  const doll = (b, x, y, z, yaw, shirt = '#2f8f9a', cap = '#e0453a') => {
    const c = cos(yaw), s = sin(yaw), P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    for (const k of [-0.12, 0.12]) b.add(M.paint, G.rod, P(0, 0.16, k), '#33405a', [0.09, 0.32, 0.09]);
    b.add(M.gloss, G.rod, P(0, 0.55, 0), shirt, [0.23, 0.48, 0.23]); b.add(M.gloss, G.ball, P(0, 0.99, 0), '#f6c9a0', 0.22);
    b.add(M.gloss, G.dome, P(0, 1.06, 0), cap, [0.25, 0.2, 0.25]); b.add(M.gloss, G.box, P(0.2, 1.07, 0), cap, [0.2, 0.05, 0.22], [0, yaw, 0]);
    for (const k of [-0.08, 0.08]) b.add(M.paint, G.bead, P(0.2, 1.0, k), '#22160f', 0.035);
    b.add(M.metal, G.ring, P(-0.26, 0.6, 0), '#e0b050', 0.12, [0, yaw + PI / 2, 0]);
    dolls.push({ p: P(0.05, 0.72, 0.26), yaw, ph: r() * TAU });
  };
  const steam = (x, y, z, s = 1) => steams.push({ x, y, z, s });

  /* ----- 1 砂糖の倉 ----- */
  const silo = (p, col) => {
    if (!p) return; const [x, y, z] = p, b = new Bag(); stand(b, x, y, z, 1.25);
    b.add(M.gloss, G.rod, [x, y + 1.5, z], '#f5f8ff', [1.15, 3, 1.15]);
    for (const h of [0.25, 1.1, 2.75]) b.add(M.gloss, G.rod, [x, y + h, z], col, [1.19, 0.22, 1.19]);
    b.add(M.gloss, G.cone, [x, y + 3.6, z], col, [1.35, 1.2, 1.35]); b.add(M.metal, G.ball, [x, y + 4.3, z], '#f0c060', 0.2);
    for (const [dx, dz] of [[1.16, 0], [0, 1.16]]) { b.add(M.warm, G.rod, [x + dx, y + 1.9, z + dz], '#fff', [0.3, 0.08, 0.3], [dz ? PI / 2 : 0, 0, dx ? PI / 2 : 0]); b.add(M.metal, G.ring, [x + dx * 1.04, y + 1.9, z + dz * 1.04], '#c99a4a', 0.34, [0, dx ? PI / 2 : 0, 0]); }
    b.pipe(M.metal, [[x + 0.8, y + 0.8, z + 0.8], [x + 1.6, y + 0.4, z + 1.6], [x + 1.6, y - 1.6, z + 1.6]], 0.2, '#b8c4d0');
    b.into(group);
  };
  const sugar = (b, p, rad, n) => { if (!p) return; const [x, y, z] = p; stand(b, x, y, z, rad); for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() ** 0.7 * rad, h = (1 - d / rad) * rad; b.add(M.paint, G.box, [x + cos(a) * d, y + 0.14 + h * 0.8 * r(), z + sin(a) * d], r() < 0.7 ? '#fbfdff' : '#cfe4fa', 0.26 + r() * 0.12, [r(), r(), r()]); } };
  const sack = (b, x, y, z) => { b.add(M.paint, G.ball, [x, y + 0.45, z], '#e9dcc0', [0.42, 0.52, 0.42]); b.add(M.paint, G.cone, [x, y + 1.05, z], '#e9dcc0', [0.22, 0.34, 0.22], [PI, 0, 0]); b.add(M.paint, G.ring, [x, y + 0.92, z], '#c04a3a', 0.13, [PI / 2, 0, 0]); b.add(M.gloss, G.box, [x + 0.3, y + 0.45, z + 0.3], '#5a9ad8', [0.3, 0.3, 0.04], [0, PI / 4, 0]); };
  {
    const a = [3, 16, 2];
    silo(spot(a, -4.6, 1.4, -5, 1.4, 4.4), '#4fa6e0'); silo(spot(a, -1.2, 3.2, -6, 1.4, 4.4), '#7cc4ee'); silo(spot(a, -7.6, -0.8, -5.5, 1.4, 4.4), '#8fb0e8');
    const b = new Bag(), pile = spot(a, -5.2, -3.2, -4, 1.3, 1.6); sugar(b, pile, 1.3, 90);
    const q = spot(a, 3.6, 3.6, -5, 1.6, 1.4);
    if (q) { stand(b, ...q, 1.6); for (let i = 0; i < 5; i++) sack(b, q[0] - 1 + (i % 3) * 0.9, q[1], q[2] - 0.7 + floor(i / 3) * 1.1); doll(b, q[0] + 1.2, q[1], q[2] + 0.9, -PI / 4, '#3f7fd0', '#fff'); }
    b.into(group);
    const c0 = spot(a, -3.6, -4.6, -5, 0.7, 0.8), c1 = spot(a, 4.8, -0.8, -5, 0.7, 0.8);
    if (c0 && c1) belt(c0, [c1[0], c0[1], c1[2]], 1, (p) => { p.add(M.paint, G.box, [0, 0.2, 0], '#fbfdff', 0.42); p.add(M.paint, G.box, [0.1, 0.52, 0.05], '#d8ecff', 0.24, [0, 0.6, 0]); });
    sign(spot(a, -5.6, 4.4, -2, 1, 2), 'さとう倉', '#3a7fc4', 3.4, 0.8);
  }

  /* ----- 2 飴の釜 ----- */
  const kettle = (p, rad, col) => {
    if (!p) return; const [x, y, z] = p, b = new Bag(); stand(b, x, y, z, rad * 0.9);
    b.add(M.metal, lathe([[0.3, 0], [0.82, 0.25], [1.02, 0.75], [1.05, 1.3], [1.12, 1.36], [1.0, 1.42], [0.93, 1.25], [0.2, 0.9]]), [x, y + 0.35, z], '#e58a52', rad);
    b.add(M.metal, G.ring, [x, y + 0.35 + rad * 1.36, z], '#ffd07a', rad * 1.08, [PI / 2, 0, 0]);
    b.add(M.gloss, G.rod, [x, y + 0.35 + rad * 1.12, z], col, [rad * 0.97, 0.1, rad * 0.97]);
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14; b.add(M.metal, G.bead, [x + cos(a) * rad * 1.05, y + 0.35 + rad * 0.95, z + sin(a) * rad * 1.05], '#ffe0a0', 0.09); }
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7; flame.push({ x: x + cos(a) * rad * 0.75, y: y + 0.3, z: z + sin(a) * rad * 0.75, ph: i }); }
    for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * rad * 0.8; bubbles.push({ x: x + cos(a) * d, y: y + 0.35 + rad * 1.17, z: z + sin(a) * d, s: 0.1 + r() * 0.14, ph: r() * 6, col }); }
    b.into(group);
    stirs.push({ p: [x, y + 0.35 + rad * 1.2, z], rad });
    steam(x, y + 0.6 + rad * 1.3, z, rad * 0.8);
  };
  {
    const a = [9, 16, 2];
    const k1 = spot(a, -1.6, 3.4, -5, 2, 3.4), k2 = spot(a, 4.4, 3.0, -6, 1.6, 3), k3 = spot(a, -6.4, -4.2, -6, 1.6, 3);
    kettle(k1, 1.9, '#e8233f'); kettle(k2, 1.4, '#ffb020'); kettle(k3, 1.3, '#e8233f');
    if (k1 && k2) { const b = new Bag(); b.pipe(M.metal, [[k1[0], k1[1] + 5, k1[2]], [k1[0], k1[1] + 6, k1[2]], [k2[0], k1[1] + 6, k2[2]], [k2[0], k2[1] + 3.8, k2[2]]], 0.24, '#d98a58'); b.into(group); gear(k1[0] + 1.6, k1[1] + 0.4, k1[2] + 1.9, 1.1, 0.7); gear(k1[0] + 3.0, k1[1] - 0.2, k1[2] + 1.9, 0.7, -1.1, 'z', '#c2ccd8'); }
    const c0 = spot(a, -2.5, -5, -5, 0.7, 0.8), c1 = spot(a, 6.5, -1.6, -5, 0.7, 0.8);
    if (c0 && c1) belt(c0, [c1[0], c0[1], c1[2]], 1, (p) => { p.add(M.gloss, G.ball, [0, 0.3, 0], '#e8233f', 0.3); p.add(M.paint, G.thin, [0, 0.7, 0], '#fff4e0', [0.04, 0.5, 0.04]); });
    sign(spot(a, 1.6, 4.6, -4, 1, 2), 'あめの釜', '#c22c2c', 3.4, 1.9);
  }

  /* ----- 3 チョコの滝(見せ場) ----- */
  {
    const tex = chocoPic(), shine = shinePic(); tex.repeat.set(1, 1.6); shine.repeat.set(1, 1.6);
    const mat = phys({ map: tex, emissiveMap: shine, emissive: lin('#ffd9a0'), emissiveIntensity: 1.25, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3 });
    const X = 6.2, z0 = 7, z1 = 17.5, top = 15.2, bot = GROUND + 0.6, W = z1 - z0;
    const wet = [], lay = (g, rx, p, sc = [1, 1, 1]) => { g.rotateX(rx); g.scale(...sc); g.translate(...p); wet.push(g); };
    // 上で丸く越えて落ちる幕。手前にふくらむ
    const curtain = (dx, a, b, out) => {
      const g = new THREE.PlaneGeometry(b - a, 1, 64, 24), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) {
        const z = (a + b) / 2 - P.getX(i), v = 0.5 - P.getY(i), lip = min(1, v / 0.1), y = v < 0.1 ? top + sin(lip * PI) * 0.25 : top - (v - 0.1) / 0.9 * (top - bot);
        const x = X + dx + (v < 0.1 ? -1.1 + sin(lip * PI / 2) * 1.1 : out * ((v - 0.1) / 0.9) ** 0.5) + (v < 0.1 ? 0.15 : 0.55) * abs(sin(z * 1.45 + 0.4 * sin(z * 0.7))) + 0.12 * sin(z * 3.7 + v * 5);
        P.setXYZ(i, x, y, z); uv.setXY(i, (z - z0) / 5, -(y + x) / 8);
      }
      g.computeVertexNormals(); wet.push(g);
    };
    curtain(0, z0, z1, 1.6);
    anim.push((t) => { tex.offset.y = (t * 0.32) % 1; shine.offset.y = (t * 0.55) % 1; });
    const b = new Bag();
    // 上の槽と、流し口
    b.add(M.iron, G.box, [X - 2.4, top - 0.9, (z0 + z1) / 2], '#7a5a48', [2.4, 1.6, W + 0.8]);
    lay(new THREE.PlaneGeometry(2.1, W + 0.4), -PI / 2, [X - 2.3, top + 0.03, (z0 + z1) / 2]);
    for (let z = z0 + 2; z < 12; z += 3.2) { gear(X - 2.3, top + 0.75, z, 0.75, 1.1, 'x', '#e8c070'); b.rod(M.metal, [X - 3.65, top + 0.75, z], [X - 1.05, top + 0.75, z], 0.08, '#e8c070'); }
    for (const x of [X - 3.65, X - 1.05]) b.rod(M.metal, [x, top + 0.14, z0 - 0.5], [x, top + 0.14, z1 + 0.5], 0.2, '#e8b45a');
    for (let z = z0; z <= z1; z += 1.5) { b.add(M.metal, G.bead, [X - 1.02, top - 0.75, z], '#ffd590', 0.14); }
    for (const z of [z0 - 0.7, z1 + 0.7]) {
      b.add(M.metal, G.rod, [X - 1, (top + GROUND) / 2 + 0.6, z], '#c99a4a', [0.42, top - GROUND + 1.2, 0.42]);
      for (let y = GROUND + 2; y < top; y += 3.2) b.add(M.metal, G.rod, [X - 1, y, z], '#f0c878', [0.55, 0.28, 0.55]);
      b.add(M.warm, G.ball, [X - 1, top + 1.5, z], '#fff', 0.38);
    }
    b.pipe(M.metal, [[X - 2.4, top, z0 + 1], [X - 2.4, top + 1.3, z0 + 1], [X - 5, top + 1.3, z0 + 1], [X - 5, GROUND, z0 + 1]], 0.36, '#d98a58');
    // 下の池
    const px = X + 2.2, pz = (z0 + z1) / 2;
    b.add(M.metal, G.fat, [px, bot - 0.25, pz], '#c99a4a', [4.4, W * 0.66, 1.6], [PI / 2, 0, 0]);
    b.add(M.iron, G.rod, [px, (GROUND + bot - 0.4) / 2, pz], '#6a4a3a', [4.4, bot - 0.4 - GROUND, W * 0.66]);
    b.into(group);
    lay(new THREE.CircleGeometry(1, 48), -PI / 2, [px, bot - 0.2, pz], [4.4, 1, W * 0.66]);
    // 中ほどの滝つぼ。銅の受け皿にチョコが跳ねる
    const by = 4.6, bx = 8.5, bw = 2.7, t = new Bag();
    t.add(M.metal, G.box, [bx, by - 0.55, pz], '#c87a40', [bw, 0.6, W + 0.6]);
    for (const [ax, az, bx2, bz2] of [[bx + bw / 2, z0 - 0.3, bx + bw / 2, z1 + 0.3], [bx - bw / 2, z0 - 0.3, bx + bw / 2, z0 - 0.3], [bx - bw / 2, z1 + 0.3, bx + bw / 2, z1 + 0.3]]) t.rod(M.metal, [ax, by, az], [bx2, by, bz2], 0.22, '#ffc060');
    for (let z = z0; z <= z1; z += 1.4) { t.add(M.warm, G.bead, [bx + bw / 2 + 0.12, by - 0.55, z], '#fff', 0.13); t.add(M.metal, G.bead, [bx + bw / 2 + 0.05, by - 0.15, z + 0.7], '#ffe0a0', 0.11); }
    for (const z of [z0, pz, z1]) t.rod(M.iron, [bx + 0.9, GROUND, z], [bx + 0.9, by - 0.8, z], 0.16, '#6a4a3a');
    for (let i = 0; i < 46; i++) t.add(M.gloss, G.ball, [bx - 0.55 + r() * 0.75, by - 0.2 + r() * 0.2, z0 + r() * W], i % 4 ? '#b06a34' : '#f0c492', [0.2 + r() * 0.34, 0.16 + r() * 0.24, 0.2 + r() * 0.34]);
    t.into(group);
    lay(new THREE.PlaneGeometry(bw - 0.1, W + 0.4), -PI / 2, [bx, by - 0.2, pz]);
    const choco = new THREE.Mesh(mergeGeometries(wet), mat); mat.side = THREE.DoubleSide; choco.receiveShadow = true; choco.frustumCulled = false; group.add(choco);
    const foam = new Bag(); for (let i = 0; i < 40; i++) foam.add(M.gloss, G.ball, [X + 1.7 + r() * 0.7, bot - 0.1 + r() * 0.3, z0 + i * W / 40], i % 3 ? '#a5622f' : '#d9a374', 0.25 + r() * 0.35); foam.into(group);
    for (let i = 0; i < 34; i++) bubbles.push({ x: X + 1.6 + r() * 0.9, y: bot - 0.15, z: z0 + r() * W, s: 0.18 + r() * 0.3, ph: r() * 6, col: i % 3 ? '#b9713a' : '#e8b880' });
    gear(X - 1.1, 11, z1 + 1.9, 1.8, 0.45, 'x'); gear(X - 1.1, 8.6, z1 + 3.2, 1.1, -0.75, 'x', '#c2ccd8');
    for (let z = z0 + 0.5; z < z1; z += 1.6) b.add(M.warm, G.bead, [px + 4.4 * cos((z - pz) / W), bot - 0.1, z], '#fff', 0.14);
    // 傾いた大鍋が滝へ注ぐ
    const pot = new Bag();
    for (const [z, s] of [[14.6, 1.35]]) {
      const c = [X - 2.5, top + 1.6 + s * 0.3, z], tilt = -0.55, e = new THREE.Euler(0, 0, tilt), P = (lx, ly, lz = 0) => V3(lx * s, ly * s, lz * s).applyEuler(e).add(V3(...c)).toArray();
      pot.add(M.metal, lathe([[0.01, -0.75], [0.62, -0.7], [0.98, -0.3], [1.05, 0.3], [1.15, 0.38], [1.04, 0.46], [0.94, 0.36]]), c, '#f09a58', s, [0, 0, tilt]);
      pot.add(M.gloss, G.rod, P(0, 0.12), '#7a3410', [s * 0.92, 0.06, s * 0.92], [0, 0, tilt]);
      for (let i = 0; i < 16; i++) { const u = i * 0.8, d = 0.08 + i * 0.048; pot.add(M.gloss, G.ball, P(cos(u) * d, 0.17, sin(u) * d), '#d88848', s * (0.05 + i * 0.006)); }
      pot.add(M.metal, G.ring, P(0, 0.4), '#ffd880', s * 1.1, [PI / 2, 0, tilt, 'ZYX']);
      for (const k of [-1, 1]) pot.rod(M.metal, P(0, -0.1, k * 1.05), [c[0], top, z + k * (s * 1.05)], 0.12, '#e8b45a'), pot.add(M.warm, G.ball, P(0, -0.1, k * 1.2), '#fff', 0.18);
      const a = P(1.0, 0.36), m = [a[0] + 0.55, a[1] - 0.25, z], f = [X - 0.9, top + 0.1, z];
      pot.pipe(M.gloss, [a, m, [f[0] + 0.1, (m[1] + f[1]) / 2, z], f], 0.26 * s, '#a04c1c');
      for (let i = 0; i < 12; i++) bubbles.push({ x: f[0] + (r() - 0.5) * 1.1, y: top + 0.05, z: z + (r() - 0.5) * 1.3, s: 0.2 + r() * 0.3, ph: r() * 6, col: '#c87838' });
      steam(c[0] - 0.4, c[1] + s, z, 1.1);
    }
    pot.into(group);
    for (let z = z0 + 0.4; z < z1; z += 0.8) b.add(M.warm, G.bead, [X - 0.55, top + 0.34, z], '#fff', 0.09);
    b.into(group);
    const d = new Bag(); doll(d, X - 1.4, top - 0.1, z1 + 0.1, 0, '#c96a30', '#fff6dc'); doll(d, X - 1.4, top - 0.1, z0 - 0.1, 0, '#c96a30', '#fff6dc'); d.into(group);
    sign([8.9, 12.4, 18.9], 'チョコの滝', '#6b2f14', 3.6);
  }

  /* ----- 4 ゼリーの冷やし部屋 ----- */
  const fridge = (p) => {
    if (!p) return; const [x, y, z] = p, b = new Bag(); stand(b, x, y, z, 1.4);
    b.add(M.gloss, G.box, [x, y + 1.4, z], '#8fe0cc', [2.5, 2.8, 2.5]); b.add(M.gloss, G.box, [x, y + 2.95, z], '#8a68d0', [2.8, 0.34, 2.8]);
    for (let i = 0; i < 12; i++) { b.add(M.paint, G.cone, [x + 1.34, y + 2.78 - 0.18, z - 1.2 + i * 0.22], '#eefcff', [0.09, 0.2 + r() * 0.35, 0.09], [PI, 0, 0]); b.add(M.paint, G.cone, [x - 1.2 + i * 0.22, y + 2.78 - 0.18, z + 1.34], '#eefcff', [0.09, 0.2 + r() * 0.35, 0.09], [PI, 0, 0]); }
    b.add(M.cool, G.box, [x + 1.27, y + 1.2, z], '#fff', [0.04, 1.5, 1.6]); b.add(M.violetL, G.box, [x, y + 0.25, z + 1.27], '#fff', [1.8, 0.16, 0.04]);
    for (let k = -2; k <= 2; k++) b.add(M.iron, G.box, [x + 1.31, y + 1.2, z + k * 0.38], '#5a4a8a', [0.04, 1.56, 0.07]);
    b.add(M.metal, G.ring, [x, y + 1.35, z + 1.29], '#d8e4ee', 0.82);
    b.pipe(M.metal, [[x - 0.6, y + 3, z - 0.6], [x - 0.6, y + 4.2, z - 0.6], [x - 2.4, y + 4.2, z - 0.6]], 0.2, '#c8e8f0');
    b.into(group);
    fans.push([x, y + 1.35, z + 1.33]);
    steam(x + 1.5, y + 0.3, z + 0.6, 0.8);
  };
  const jellies = [];
  const mould = lathe([[0, 0], [0.62, 0], [0.56, 0.18], [0.5, 0.2], [0.46, 0.42], [0.36, 0.52], [0.3, 0.72], [0.14, 0.82], [0, 0.84]], 18);
  const jellyTable = (p) => {
    if (!p) return; const [x, y, z] = p, b = new Bag(); stand(b, x, y, z, 1.3);
    let i = 0;
    for (const dx of [-0.75, 0.75]) for (const dz of [-0.75, 0.75]) { b.add(M.metal, G.rod, [x + dx, y + 0.05, z + dz], '#e8f0f8', [0.7, 0.08, 0.7]); jellies.push({ x: x + dx, y: y + 0.1, z: z + dz, col: ['#ff3d7f', '#3fe0a8', '#9a5cff', '#ffc02f'][i], ph: i++ * 1.7 }); }
    b.into(group);
  };
  {
    const a = [14, 8, 17];
    fridge(spot(a, -5, 1.4, -4, 1.5, 3.2)); fridge(spot(a, -2.4, 4.4, -4.5, 1.5, 3.2)); fridge(spot(a, 6.4, 2.6, -5, 1.5, 3.2));
    jellyTable(spot(a, -4.6, -2.8, -3, 1.4, 1)); jellyTable(spot(a, 5.2, -2.4, -4, 1.4, 1)); jellyTable(spot(a, 2.8, 4.4, -5, 1.4, 1));
    const b = new Bag(); const q = spot(a, -1.8, -4.4, -4, 0.9, 1.5); if (q) { stand(b, ...q, 0.8); doll(b, q[0], q[1], q[2], -PI / 4, '#8a68d0', '#8fe0cc'); } b.into(group);
    sign([8.4, 11.4, 23.4], 'ひやし室', '#2f8a86', 3.6);
  }

  /* ----- 5 オーブン ----- */
  const oven = (p) => {
    if (!p) return; const [x, y, z] = p, b = new Bag(); stand(b, x, y, z, 1.6);
    b.add(M.paint, G.box, [x, y + 1.1, z], '#b4512e', [3, 2.2, 2.4]);
    for (let k = 0; k < 7; k++) { const h = y + 0.3 + k * 0.3; b.add(M.paint, G.box, [x, h, z + 1.21], '#7d2f1c', [3.02, 0.045, 0.02]); for (let i = 0; i < 6; i++) b.add(M.paint, G.box, [x - 1.3 + i * 0.5 + (k % 2) * 0.25, h + 0.15, z + 1.21], '#7d2f1c', [0.045, 0.3, 0.02]); }
    b.add(M.paint, G.rod, [x, y + 2.2, z], '#cf6a3a', [1.2, 2.96, 0.95], [0, 0, PI / 2]);
    b.add(M.hot, G.rod, [x, y + 0.85, z + 1.23], '#fff', [0.75, 0.04, 0.75], [PI / 2, 0, 0]); b.add(M.hot, G.box, [x, y + 0.45, z + 1.23], '#fff', [1.5, 0.8, 0.04]);
    b.add(M.iron, G.ring, [x, y + 0.85, z + 1.27], '#3a3a44', 0.82); for (let k = -2; k <= 2; k++) b.add(M.iron, G.box, [x + k * 0.27, y + 0.75, z + 1.28], '#2c2c36', [0.06, 1.35, 0.05]);
    b.add(M.iron, G.rod, [x - 0.9, y + 3.7, z - 0.5], '#4a4a58', [0.36, 2.2, 0.36]); b.add(M.metal, G.rod, [x - 0.9, y + 4.85, z - 0.5], '#c99a4a', [0.48, 0.22, 0.48]);
    for (let k = 0; k < 3; k++) { b.add(M.metal, G.rod, [x + 0.3 + k * 0.45, y + 3.35, z + 0.9], '#e8d0a0', [0.18, 0.1, 0.18], [PI / 2, 0, 0]); b.add(M.candy, G.bead, [x + 0.3 + k * 0.45, y + 3.35, z + 0.97], '#fff', 0.07); }
    b.into(group); steam(x - 0.9, y + 5, z - 0.5, 1.2);
  };
  const cookie = (p) => { p.add(M.iron, G.box, [0, 0.05, 0], '#8a949e', [0.9, 0.08, 0.9]); for (const [dx, dz] of [[-0.2, -0.2], [0.22, 0.18]]) { p.add(M.paint, G.rod, [dx, 0.16, dz], '#d8903c', [0.22, 0.12, 0.22]); p.add(M.gloss, G.bead, [dx, 0.24, dz], '#d63050', 0.07); } };
  {
    const a = [22, 7, 23];
    const o1 = spot(a, -3.6, 3.2, -4, 1.8, 3.6), o2 = spot(a, 2.6, 4.0, -5, 1.8, 3.6), o3 = spot(a, -7.4, -1.6, -4, 1.8, 3.6);
    oven(o1); oven(o2); oven(o3);
    oven(spot([34, 5, 23], 5.4, 2.6, -3, 1.8, 3.6)); oven(spot([34, 5, 23], 5, -3.4, -4, 1.8, 3.6)); oven(spot([27, 8, 23], 1.4, -5, -3, 1.8, 3.6)); oven(spot([34, 5, 24], -2, 5.4, -3, 1.8, 3.6));
    for (const [o, len] of [[o1, 5], [o2, 4.5]]) if (o) { let n = len; while (n > 1.5 && !clear(o[0], o[2] + 1.3 + n, o[1] + 0.5, 0.6)) n -= 0.5; belt([o[0], o[1] + 0.1, o[2] + 1.2], [o[0], o[1] + 0.1, o[2] + 1.2 + n], 1.1, cookie, 0.6, 1.2); }
    const b = new Bag(); for (const [sx, sy] of [[-2, -4.4], [5.8, 0.6]]) { const q = spot(a, sx, sy, -4, 0.9, 1.5); if (q) { stand(b, ...q, 0.8); doll(b, q[0], q[1], q[2], -PI / 4, '#fff1dc', '#ffffff'); } } b.into(group);
    sign(spot(a, -0.4, 5.2, -3, 1, 2), 'オーブン', '#c2581c');
  }

  /* ----- 6 クリームの飾りつけ ----- */
  const swirl = (() => { const g = new THREE.ConeGeometry(1, 1.4, 21, 4), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.2 * cos(Math.atan2(z, x) * 7 + y * 7); P.setXYZ(i, x * k, y + 0.7, z * k); } g.computeVertexNormals(); return g; })();
  { const make = (n, m) => { const g = new THREE.ConeGeometry(1, 1.4, n, m), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.2 * cos(Math.atan2(z, x) * 7 + y * 7); P.setXYZ(i, x * k, y + 0.7, z * k); } g.computeVertexNormals(); return g; };
    LOD.set(swirl, [make(14, 3), make(12, 2)]); }
  const cakeStand = (p, col, dir) => {
    if (!p) return; const [x, y, z] = p, b = new Bag(); stand(b, x, y, z, 1.5);
    b.add(M.metal, G.rod, [x, y + 0.35, z], '#e8c070', [0.3, 0.7, 0.3]); b.into(group);
    cakes.push({ p: [x, y + 0.75, z], dir });
    // 絞り袋の腕
    const e = new Bag(); e.pipe(M.metal, [[x - 2, y - 0.2, z - 0.4], [x - 2, y + 4.4, z - 0.4], [x, y + 4.4, z]], 0.2, '#e8a0b8'); e.into(group);
    arms2.push({ p: [x, y + 3.35, z], dir });
  };
  {
    const a = [34, 4, 28];
    cakeStand(spot(a, -5.2, 1.6, -3, 1.6, 4.6), '#ff9ac0', 1); cakeStand(spot(a, -2.2, 4.6, -3.5, 1.6, 4.6), '#ffc85a', -1); cakeStand(spot(a, 5.4, 0.8, -4, 1.6, 4.6), '#ffb3d0', -1); cakeStand(spot(a, -6.8, -3.4, -4, 1.6, 4.6), '#ffd873', 1);
    const c0 = spot(a, 3.4, 5.2, -4, 0.7, 1), c1 = spot(a, 8, -3, -5, 0.7, 1);
    if (c0 && c1) belt(c0, [c1[0], c0[1], c1[2]], 1.1, (p) => { p.add(M.gloss, G.rod, [0, 0.25, 0], '#ffe6a8', [0.34, 0.4, 0.34]); p.add(M.gloss, swirl, [0, 0.44, 0], '#ff9ac0', 0.3); p.add(M.gloss, G.bead, [0, 0.92, 0], '#e8203f', 0.11); });
    const b = new Bag(); const q = spot(a, -1.6, -4.6, -3, 0.9, 1.5); if (q) { stand(b, ...q, 0.8); doll(b, q[0], q[1], q[2], -PI / 4, '#ff6f9c', '#fff6dc'); } b.into(group);
    sign(spot(a, -8.8, 3.6, -2, 1, 2), 'クリーム', '#d0447a', 3.4, 3.2);
  }

  /* ----- 7 箱詰めとショーウィンドウ ----- */
  const gift = (b, x, y, z, s, col, rib = '#ffd25a') => { b.add(M.gloss, G.box, [x, y + s / 2, z], col, s); b.add(M.gloss, G.box, [x, y + s / 2, z], rib, [s * 1.03, s * 1.03, s * 0.18]); b.add(M.gloss, G.box, [x, y + s / 2, z], rib, [s * 0.18, s * 1.03, s * 1.03]); for (const k of [-1, 1]) b.add(M.gloss, G.fat, [x + k * s * 0.17, y + s * 1.13, z - k * s * 0.17], rib, s * 0.16, [0, PI / 4, k * 0.5]); };
  const BOX = ['#e8405c', '#3fb8c8', '#8a5cd0', '#58c078', '#ff8a3c'];
  {
    const a = [34, 0, 40], b = new Bag();
    // 飾り棚。ガラスの奥に灯りと箱
    for (const [sx, sy] of [[-5.6, 1.8], [-2.4, 4.6], [6.4, 2.4]]) {
      const p = spot(a, sx, sy, -1, 1.7, 3.4); if (!p) continue; const [x, y, z] = p; stand(b, x, y, z, 1.6);
      b.add(M.paint, G.box, [x - 1.2, y + 1.6, z - 1.2], '#8a2440', [0.4, 3.2, 0.4]);
      for (const [dx, dz] of [[1.3, -1.2], [-1.2, 1.3], [1.3, 1.3]]) b.rod(M.metal, [x + dx, y, z + dz], [x + dx, y + 3, z + dz], 0.09, '#f0c060');
      b.add(M.paint, G.box, [x - 1.3, y + 1.5, z], '#a83250', [0.12, 3, 2.6]); b.add(M.paint, G.box, [x, y + 1.5, z - 1.3], '#a83250', [2.6, 3, 0.12]);
      for (const h of [0.1, 1.5]) b.add(M.metal, G.box, [x, y + h, z], '#f0d090', [2.6, 0.1, 2.6]);
      for (let i = 0; i < 4; i++) gift(b, x - 0.6 + (i % 2) * 1.2, y + 0.15 + floor(i / 2) * 1.4, z + (i % 2) * 0.3 - 0.1, 0.62, BOX[(i + floor(abs(sx))) % 5]);
      for (let i = 0; i <= 8; i++) { b.add(M.white, G.bead, [x + 1.34, y + 3.05, z - 1.3 + i * 0.325], '#fff', 0.09); b.add(M.white, G.bead, [x - 1.3 + i * 0.325, y + 3.05, z + 1.34], '#fff', 0.09); }
      for (let i = 0; i < 9; i++) { const u = -1.2 + i * 0.3; b.add(M.gloss, G.box, [x + u, y + 3.4, z + 1.2], i % 2 ? '#fff6e8' : '#e8405c', [0.3, 0.09, 0.8], [0.6, 0, 0]); b.add(M.gloss, G.box, [x + 1.2, y + 3.4, z + u], i % 2 ? '#fff6e8' : '#e8405c', [0.8, 0.09, 0.3], [0, 0, -0.6]); }
      b.add(M.gloss, G.box, [x - 0.1, y + 3.62, z - 0.1], '#8a2440', [2.3, 0.2, 2.3]);
    }
    for (const [sx, sy, n] of [[-3.8, -3.4, 6], [4.6, -3.2, 7], [2.6, 5.4, 6], [7.6, -0.6, 5], [-8, -1, 5]]) {
      const p = spot(a, sx, sy, -2, 1.3, 2.2); if (!p) continue; const [x, y, z] = p; stand(b, x, y, z, 1.2);
      for (let i = 0; i < n; i++) gift(b, x - 0.7 + (i % 3) * 0.7 + r() * 0.1, y + floor(i / 4) * 0.7, z - 0.4 + (floor(i / 3) % 2) * 0.8, 0.55 + r() * 0.15, BOX[floor(r() * 5)]);
    }
    const q = spot(a, -1.2, -5, -2, 0.9, 1.5); if (q) { stand(b, ...q, 0.8); doll(b, q[0], q[1], q[2], -PI / 4, '#e8405c', '#ffd25a'); }
    b.into(group);
    const c0 = spot(a, -6, -4.4, -3, 0.8, 1.4), c1 = spot(a, 5, -5.6, -3, 0.8, 1.4);
    if (c0 && c1) belt(c0, [c1[0], c0[1], c1[2]], 1.2, (p) => gift(p, 0, 0, 0, 0.66, '#e8405c'), 0.6, 1.4);
    sign(spot(a, -6.6, 4, 0, 1, 2), 'はこづめ', '#8a2a5a');
  }

  /* ----- 中ほどの高さの機械。高い道の右下を埋める ----- */
  {
    const tank = (p, col) => {
      if (!p) return; const [x, y, z] = p, b = new Bag(); stand(b, x, y, z, 1.3);
      b.add(M.metal, G.rod, [x, y + 1.3, z], col, [1.2, 2.6, 1.2]); b.add(M.metal, G.dome, [x, y + 2.6, z], col, [1.2, 0.8, 1.2]);
      for (const h of [0.2, 1.3, 2.5]) b.add(M.metal, G.rod, [x, y + h, z], '#f0cc80', [1.27, 0.14, 1.27]);
      b.add(M.warm, G.box, [x + 1.2, y + 1.6, z], '#fff', [0.06, 0.9, 0.34]); b.add(M.warm, G.box, [x, y + 1.6, z + 1.2], '#fff', [0.34, 0.9, 0.06]); lamp(b, x, y + 3.65, z);
      b.pipe(M.metal, [[x, y + 3, z - 0.6], [x, y + 3, z - 2.6], [x, GROUND, z - 2.6]], 0.22, '#b8c4d0'); b.into(group); steam(x + 0.3, y + 3.6, z, 1);
    };
    const line = (p0, p1, make) => { if (p0 && p1) belt(p0, [p1[0], p0[1], p1[2]], 1.2, make, 0.8, 1.4); };
    tank(spot([9, 16, 2], 7.4, -0.6, -9, 1.5, 4), '#d98a58'); tank(spot([13, 15, 7], 8.6, -1.4, -10, 1.5, 4), '#6fb8b0'); tank(spot([14, 14, 10], 7.2, -5.4, -8, 1.5, 4), '#c8a050');
    tank(spot([3, 16, 2], 8, 3, -9, 1.5, 4), '#9ab0d8'); tank(spot([14, 13, 14], 9, 0.5, -9, 1.5, 4), '#d98a58');
    line(spot([9, 16, 2], 4.6, -3.6, -8, 0.8, 1), spot([9, 16, 2], 10, 2.6, -8, 0.8, 1), (p) => gift(p, 0, 0, 0, 0.7, '#3fb8c8'));
    line(spot([14, 15, 8], 4, -6, -9, 0.8, 1), spot([14, 15, 8], 10, 0, -9, 0.8, 1), cookie);
    const b = new Bag(); for (const [a, sx, sy] of [[[9, 16, 2], 5.4, 1], [[13, 15, 8], 6, -3.6], [[14, 14, 12], 5.4, 1.4]]) { const q = spot(a, sx, sy, -7, 1.2, 2); if (!q) continue; stand(b, ...q, 1.2); gear(q[0], q[1] + 1.2, q[2], 1.1, 0.6, 'z'); gear(q[0] + 1.9, q[1] + 0.7, q[2], 0.8, -0.9, 'z', '#c2ccd8'); doll(b, q[0] - 0.6, q[1], q[2] + 0.8, -PI / 4); } b.into(group);
  }

  /* ----- ゴールを囲むお祝いケーキと花火 ----- */
  for (const [spots, k] of [[[[-6.6, -1.4], [-7.4, -2.6], [-7, 0], [-8.4, -0.6]], 0.88], [[[6, -2.6], [7, -1.4], [5, -3.8], [7.8, -3.2]], 0.66], [[[-7, 2.6], [-8.8, 1.8], [-5.4, 4]], 0.7]]) {
    const g = new Bag(), o = spots.map(([sx, sy]) => at([34, 0.3, 41], sx, sy, -5.3)).find((p) => clear(p[0], p[2], GROUND + 9 * k, 2.6 * k));
    if (!o) continue;
    const [x, , z] = o; taken.push([x, z, 2.8 * k]);
    let y = GROUND;
    for (const [rad, h, col, rim] of [[2.6, 2, '#ff5a96', '#fff4ea'], [2, 1.8, '#ffe2b0', '#e8304e'], [1.45, 1.6, '#60e0c8', '#fff4ea'], [0.9, 1.3, '#c090ff', '#ffd25a']].map(([a, b, c, d]) => [a * k, b * k, c, d])) {
      g.add(M.gloss, G.rod, [x, y + h / 2, z], col, [rad, h, rad]);
      for (let i = 0; i < 16; i++) { const q = (i / 16) * TAU, c = cos(q) * rad, d = sin(q) * rad; g.add(M.gloss, G.ball, [x + c, y + h, z + d], rim, rad * 0.15); g.add(M.warm, G.bead, [x + c * 1.02, y + h * 0.45, z + d * 1.02], '#fff', 0.12); }
      y += h;
    }
    for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU, c = x + cos(q) * 0.45 * k, d = z + sin(q) * 0.45 * k; g.add(M.gloss, G.rod, [c, y + 0.4, d], i % 2 ? '#fff6ee' : '#ff5070', [0.09, 0.8, 0.09]); flame.push({ x: c, y: y + 0.95, z: d, ph: i }); }
    g.into(group);
  }

  /* ----- 画面の空いた所に、灯りのある小さな台を足す ----- */
  {
    const f = new Bag(); let n = 0;
    for (const a of [[3, 16, 2], [9, 16, 2], [13.5, 15.8, 5], [14, 14.4, 10], [14, 13.6, 14]]) for (const [sx, sy] of [[7.5, 3.5], [3.5, 5.5], [9, 0.5], [6.5, -3], [-8, 3], [-3, 6], [2, -6], [-8.5, -3], [10, 5], [-9.5, 7], [-11.5, 1], [-6, 8], [-1, 9.5], [-12, 5]]) {
      const p = at(a, sx + r() - 0.5, sy + r() - 0.5, -7 - r() * 3);
      if (p[1] < GROUND + 1.5 || taken.some((q) => hypot(q[0] - p[0], q[1] - p[2]) < q[2] + 1.6) || !clear(p[0], p[2], p[1] + 3, 1.4)) continue;
      taken.push([p[0], p[2], 1.3]); const [x, y, z] = p, k = n++ % 4;
      stand(f, x, y, z, 1.1);
      if (k === 0) { f.add(M.metal, G.rod, [x, y + 1, z], '#d98a58', [1, 2, 1]); f.add(M.metal, G.dome, [x, y + 2, z], '#f0b878', [1, 0.7, 1]); for (const h of [0.2, 1.8]) f.add(M.metal, G.rod, [x, y + h, z], '#f0d090', [1.06, 0.14, 1.06]); f.add(M.warm, G.box, [x + 1, y + 1.1, z], '#fff', [0.06, 0.8, 0.4]); f.add(M.warm, G.box, [x, y + 1.1, z + 1], '#fff', [0.4, 0.8, 0.06]); steam(x, y + 2.8, z, 0.9); }
      else if (k === 1) { gear(x, y + 1.3, z, 1.3, 0.5, 'z'); gear(x + 2, y + 0.7, z, 0.8, -0.8, 'z', '#c2ccd8'); lamp(f, x - 1, y + 1.6, z + 1); }
      else if (k === 2) { for (let i = 0; i < 5; i++) gift(f, x - 0.6 + (i % 3) * 0.6, y + (i > 2 ? 0.65 : 0), z + (i % 2) * 0.4, 0.62, ['#e8405c', '#3fb8c8', '#ffb020', '#58c078', '#8a5cd0'][i]); doll(f, x + 0.9, y, z + 0.9, -PI / 4); lamp(f, x - 0.9, y + 1.8, z - 0.6); }
      else { f.add(M.paint, G.box, [x, y + 0.9, z], '#3a8f96', [1.8, 1.8, 1.8]); f.add(M.metal, G.box, [x, y + 1.85, z], '#e8c070', [2, 0.14, 2]); for (let i = 0; i < 3; i++) { f.add(M.warm, G.box, [x + 0.92, y + 1.1, z - 0.55 + i * 0.55], '#fff', [0.04, 0.5, 0.34]); f.add(M.warm, G.box, [x - 0.55 + i * 0.55, y + 1.1, z + 0.92], '#fff', [0.34, 0.5, 0.04]); } f.add(M.metal, G.rod, [x, y + 2.4, z], '#c87a4a', [0.34, 1, 0.34]); steam(x, y + 3, z, 0.8); }
    }
    f.into(group);
  }


  /* ----- 場所ごとの大きな目印 ----- */
  const whirls = [];
  {
    const b = new Bag();
    // 画面の右へ sx・上へ sy に見える所のうち、道を隠さない所を高い順に探す
    const mark = (a, sx, sy, dy, rad, tall) => spot(a, sx, sy, dy, rad, tall);
    // 1 砂糖: 大きな氷砂糖の結晶の柱
    const prism = new THREE.CylinderGeometry(1, 1, 1, 6), tip = new THREE.ConeGeometry(1, 1, 6);
    const crystal = (x, y, z, h, rad, col, rx, rz) => { const u = V3(0, 1, 0).applyEuler(new THREE.Euler(rx, 0, rz)); b.add(M.gloss, prism, [x + u.x * h / 2, y + u.y * h / 2, z + u.z * h / 2], col, [rad, h, rad], [rx, 0, rz]); b.add(M.gloss, tip, [x + u.x * (h + rad * 0.7), y + u.y * (h + rad * 0.7), z + u.z * (h + rad * 0.7)], col, [rad, rad * 1.4, rad], [rx, 0, rz]); };
    const cluster = (p, s, cols, core) => {
      if (!p) return; const [x, y, z] = p; stand(b, x, y, z, s);
      crystal(x, y, z, s * 2.8, s * 0.42, cols[0], 0, 0);
      for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + r(); crystal(x + cos(q) * s * 0.55, y, z + sin(q) * s * 0.55, s * (0.8 + r() * 1.3), s * (0.18 + r() * 0.14), cols[1 + (i % (cols.length - 1))], sin(q) * 0.42, -cos(q) * 0.42); }
      for (let i = 0; i < 8; i++) { const q = i * TAU / 8; b.add(core, G.bead, [x + cos(q) * s * 1.05, y + 0.15, z + sin(q) * s * 1.05], '#fff', 0.14); }
    };
    for (const [sx, sy, dy, s] of [[-8.6, 3.4, -7, 1.7], [-10.5, -0.5, -8, 1.4], [-6.2, 5.6, -8, 1.3]]) cluster(mark([2, 16, 2], sx, sy, dy, s, s * 3.6), s, ['#eef8ff', '#a8d8ff', '#d8ecff', '#ffd8ee'], M.white);
    // 2 あめ: 回る大きな渦巻き飴
    for (const [a, sx, sy, dy, s, k] of [[[14, 16, 2], 7.2, 0.4, -5, 2.3, 0], [[14, 16, 2], 9.6, -3.2, -6, 1.7, 1], [[14, 16, 2], 5.4, 3.8, -6, 1.6, 2], [[14, 16, 3], 10.6, 2.6, -8, 2, 3], [[13, 15, 7], 8.8, -4.4, -7, 1.5, 2], [[14, 16, 2], 3, 5.6, -7, 1.4, 1]]) {
      const p = mark(a, sx, sy, dy, s, s * 1.2); if (!p) continue;
      b.rod(M.paint, [p[0], GROUND, p[2]], [p[0], p[1], p[2]], 0.22, '#fff6ea'); b.add(M.gloss, G.fat, [p[0], p[1] - s - 0.1, p[2]], '#ff4f8a', 0.36, [0, 0.8, 0]);
      whirls.push({ p, s, k, dir: k & 1 ? -1 : 1 });
    }
    // 4 冷やし: 氷の柱の群れ
    for (const [a, sx, sy, dy, s] of [[[13, 8.3, 19], -7.4, -0.6, -6, 1.8], [[13, 8.3, 19], -5, 4, -7, 1.4], [[14, 7.3, 24], -8.4, -3.4, -6, 1.6], [[14, 8.3, 19], -10, 2.6, -8, 1.7], [[13, 7.3, 24], -3.6, -6, -6, 1.2]]) cluster(mark(a, sx, sy, dy, s, s * 3.6), s, ['#c8fff6', '#58d8ff', '#8ff0e0', '#b8a8ff'], M.cool);
    // 5 オーブン: れんがの大窯と、焼けた大きなクッキー
    const arch = new THREE.CircleGeometry(1, 20, 0, PI);
    const great = (p) => {
      if (!p) return; const [x, y, z] = p, yaw = 0.78, c = cos(yaw), sn = sin(yaw), Q = (lx, ly, lz) => [x + lx * c + lz * sn, y + ly, z - lx * sn + lz * c];
      stand(b, x, y, z, 2.3);
      const box = (m, col, at2, sc, rz = 0) => b.add(m, G.box, Q(...at2), col, sc, [0, yaw, rz]);
      box(M.paint, '#a8401e', [0, 1.4, -0.4], [4.8, 2.8, 2.4]);
      for (let k = 0; k < 9; k++) for (let i = 0; i < 8; i++) box(M.paint, (i + k) % 3 ? '#d8683a' : '#f08a4a', [-2.1 + i * 0.6 + (k % 2) * 0.28 - 0.14, 0.18 + k * 0.31, 0.82], [0.5, 0.23, 0.08]);
      b.add(M.paint, G.dome, Q(0, 2.8, -0.4), '#c85428', [2.4, 1.9, 1.3], [0, yaw, 0]);
      b.add(M.iron, arch, Q(0, 0.5, 0.88), '#2a1008', [1.55, 1.9, 1], [0, yaw, 0]);
      b.add(M.hot, arch, Q(0, 0.5, 0.9), '#fff', [1.28, 1.6, 1], [0, yaw, 0]);
      for (let i = -3; i <= 3; i++) box(M.iron, '#31140c', [i * 0.38, 0.9, 0.95], [0.07, 0.9, 0.05]);
      for (let i = 0; i <= 14; i++) { const q = i * PI / 14; b.add(M.metal, G.ball, Q(cos(q) * 1.68, 0.5 + sin(q) * 2.05, 0.92), '#ffd070', 0.17); }
      box(M.metal, '#e8b860', [0, 0.36, 1.05], [4.2, 0.18, 0.7]);
      for (const k of [-1.6, 1.6]) { for (let n = 0; n < 6; n++) b.add(M.paint, G.rod, Q(k, 3 + n * 0.5, -0.8), n % 2 ? '#fff0dc' : '#c8341c', [0.38, 0.5, 0.38]); b.add(M.metal, G.rod, Q(k, 5.95, -0.8), '#ffd070', [0.52, 0.2, 0.52]); const q = Q(k, 6.3, -0.8); steam(q[0], q[1], q[2], 1.7); }
      for (let i = 0; i < 5; i++) flame.push({ x: Q(-0.8 + i * 0.4, 0.55, 1.05)[0], y: y + 0.55, z: Q(-0.8 + i * 0.4, 0.55, 1.05)[2], ph: i * 1.3 });
    };
    great(mark([22, 7, 23], 2.4, 4.4, -5, 2.6, 5.5));
    great(mark([30, 7, 23], 7, 2, -7, 2.6, 5.5));
    const face = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(0.45, 0.78, 0.43).normalize()));
    const biscuit = (p, s) => {
      if (!p) return; const [x, y, z] = p; stand(b, x, y - 0.4, z, s * 0.6);
      const q = new THREE.Quaternion().setFromEuler(face), P = (lx, ly, lz) => V3(lx, ly, lz).applyQuaternion(q).add(V3(x, y, z)).toArray();
      b.add(M.paint, G.rod, P(0, 0, 0), '#e8a040', [s, 0.34, s], [face.x, face.y, face.z]);
      for (let i = 0; i < 16; i++) { const u = i * TAU / 16; b.add(M.paint, G.ball, P(cos(u) * s * 0.94, 0.04, sin(u) * s * 0.94), '#d88830', [s * 0.16, 0.18, s * 0.16]); }
      for (let i = 0; i < 9; i++) { const u = i * 2.4, d = Math.sqrt((i + 0.5) / 10) * s * 0.75; b.add(M.gloss, G.ball, P(cos(u) * d, 0.2, sin(u) * d), '#4a1c08', 0.13 + s * 0.06); }
    };
    biscuit(mark([22, 7, 23], -5.4, -3, -4, 1.4, 1.6), 1.5); biscuit(mark([22, 7, 23], 7.6, 1.4, -6, 1.6, 2), 1.7); biscuit(mark([30, 7, 23], 2, 5.4, -6, 1.3, 1.6), 1.3); biscuit(mark([22, 7, 23], -7.6, 2.4, -8, 1.3, 1.6), 1.4);
    // 6 クリーム: 高く絞ったクリームの塔と、いちご
    const rosette = (p, s, col) => {
      if (!p) return; const [x, y, z] = p; stand(b, x, y, z, s);
      b.add(M.metal, G.rod, [x, y + 0.2, z], '#f0d090', [s * 1.35, 0.4, s * 1.35]);
      for (let k = 0, h = y + 0.3; k < 4; k++) { const w = s * (1.25 - k * 0.27); b.add(M.gloss, swirl, [x, h, z], k % 2 ? '#fff8f4' : col, [w, w * 0.85, w], [0, k * 0.6, 0]); h += w * 0.62; if (k === 3) { b.add(M.gloss, G.cone, [x, h + s * 0.95, z], '#e81c3c', [s * 0.4, s * 0.7, s * 0.4], [PI, 0, 0]); b.add(M.gloss, G.dome, [x, h + s * 1.28, z], '#e81c3c', [s * 0.4, s * 0.25, s * 0.4]); b.add(M.gloss, G.cone, [x, h + s * 1.62, z], '#48b848', [s * 0.36, s * 0.24, s * 0.36]); } }
    };
    for (const [a, sx, sy, dy, s, col] of [[[34, 5, 26], -7.6, -0.4, -5, 1.6, '#ff84b4'], [[34, 3, 30], -9.6, 3, -6, 1.7, '#ffd070'], [[34, 3, 33], -6.4, -3.8, -5, 1.2, '#ff84b4'], [[34, 3, 33], 7.4, 2.6, -6, 1.3, '#b890ff'], [[34, 5, 26], -5, 4.6, -7, 1.3, '#90e0c8']]) rosette(mark(a, sx, sy, dy, s, s * 4), s, col);
    b.into(group);
  }

  /* ----- 遠くの工場の庭。平らな床を残さない ----- */
  {
    const b = new Bag(), y = GROUND, SYRUP = ['#eaf4ff', '#ff4a6a', '#a85018', '#48e8c8', '#ff9a20', '#ffb030', '#ff90c0', '#9868ff'];
    let i = 0;
    for (let gx = -34; gx <= 66; gx += 6.4) for (let gz = -46; gz <= 66; gz += 6.4) {
      const x = gx + (r() - 0.5) * 2.6, z = gz + (r() - 0.5) * 2.6;
      const d = min(...ZONES.map((q) => hypot(x - q[1][0], z - q[1][1]))), dp = min(...ZONES.map((q) => hypot(x - q[0][0], z - q[0][1])));
      if (min(d, dp) < 7 || dp < 12) continue;
      let j = 0, best = 1e9; ZONES.forEach((q, k) => { const e = hypot(x - q[1][0], z - q[1][1]); if (e < best) best = e, j = k; });
      const col = SYRUP[j], k = (i++ * 3 + floor(r() * 2)) % 5, s = 1.5 + r() * 0.9;
      if (k < 2) {
        // 煮つめ皿
        b.add(M.metal, G.rod, [x, y + 0.35, z], '#c88a50', [s, 0.7, s]); b.add(M.gloss, G.rod, [x, y + 0.72, z], col, [s * 0.86, 0.06, s * 0.86]);
        b.add(M.metal, G.fat, [x, y + 0.72, z], '#ffd080', s * 0.92, [PI / 2, 0, 0]); b.add(M.gloss, G.dome, [x + s * 0.2, y + 0.7, z], col, [s * 0.3, s * 0.22, s * 0.3]);
        b.add(M.warm, G.bead, [x + s, y + 1, z + s * 0.4], '#fff', 0.16);
      } else if (k === 2) {
        const w = s * 2.4; b.rod(M.metal, [x - w, y + 0.6, z], [x + w, y + 0.6, z], 0.32, '#b06a40'); b.rod(M.metal, [x + w, y + 0.6, z], [x + w, y + 0.6, z + w], 0.32, '#b06a40');
        for (const [a, c] of [[x - w, z], [x, z], [x + w, z], [x + w, z + w]]) b.add(M.metal, G.rod, [a, y + 0.6, c], '#ffd080', [0.5, 0.34, 0.5]);
      } else if (k === 3) {
        b.add(M.paint, G.rod, [x, y + s * 0.7, z], '#f0e0d0', [s * 0.7, s * 1.4, s * 0.7]); b.add(M.gloss, G.dome, [x, y + s * 1.4, z], col, [s * 0.75, s * 0.55, s * 0.75]); b.add(M.gloss, G.rod, [x, y + s * 0.7, z], col, [s * 0.73, s * 0.3, s * 0.73]); b.add(M.warm, G.bead, [x, y + s * 2, z], '#fff', 0.2);
      } else {
        for (let n = 0; n < 7; n++) { const u = r() * TAU, e = r() * s, w = 0.45 + r() * 0.35; b.add(M.gloss, n % 2 ? G.ball : G.box, [x + cos(u) * e, y + w * 0.6, z + sin(u) * e], n % 3 ? col : '#fff0d8', n % 2 ? w * 0.7 : [w, w, w], [0, u, 0]); }
      }
    }
    b.into(group);
  }

  /* ----- ひやし室の大きな氷の門 ----- */
  {
    const b = new Bag(), p = spot([13, 7.5, 21], -6.6, -0.6, -6, 2.4, 6) || spot([13, 7.5, 21], -8, 1, -6, 2.4, 6);
    if (p) {
      const [x, y, z] = p, yaw = 0.78, c = cos(yaw), sn = sin(yaw), Q = (lx, ly) => [x + lx * c, y + ly, z - lx * sn];
      stand(b, x, y, z, 2.4);
      for (let i = 0; i <= 18; i++) {
        const u = i * PI / 18, q = Q(cos(u) * 2.9, 1.6 + sin(u) * 3.2);
        b.add(M.gloss, G.box, q, i % 2 ? '#e8ffff' : '#78d8f0', [0.82, 0.82, 0.9], [0, yaw, u]);
        if (i > 2 && i < 16) b.add(M.gloss, G.cone, [q[0], q[1] - 0.8 - (i % 3) * 0.2, q[2]], '#d8fbff', [0.17, 0.9 + (i % 3) * 0.4, 0.17], [PI, 0, 0]);
        if (i % 3 === 0) b.add(M.cool, G.bead, [q[0] + sn * 0.5, q[1], q[2] + c * 0.5], '#fff', 0.2);
      }
      for (const k of [-2.9, 2.9]) for (let n = 0; n < 2; n++) b.add(M.gloss, G.box, Q(k, 0.4 + n * 0.8), n ? '#78d8f0' : '#e8ffff', [0.85, 0.78, 0.95], [0, yaw, 0]);
      // 中で回る大きな雪の結晶
      for (let i = 0; i < 6; i++) { const u = i * PI / 3; b.rod(M.cool, Q(0, 2.6), Q(cos(u) * 1.7, 2.6 + sin(u) * 1.7), 0.1, '#fff'); for (const v of [-0.7, 0.7]) b.rod(M.cool, Q(cos(u) * 1.1, 2.6 + sin(u) * 1.1), Q(cos(u) * 1.1 + cos(u + v) * 0.55, 2.6 + sin(u) * 1.1 + sin(u + v) * 0.55), 0.07, '#fff'); }
      b.into(group);
    }
  }

  /* ----- クリームを絞る大きな機械とケーキ ----- */
  for (const [a, sx, sy] of [[[34, 5, 26], -7, -0.4], [[34, 3, 31], 6.4, 0.4]]) {
    const p = spot(a, sx, sy, -4.5, 2.2, 6.5) || spot(a, sx * 1.3, sy, -5, 2.2, 6.5); if (!p) continue;
    const b = new Bag(), [x, y, z] = p; stand(b, x, y, z, 2.2);
    b.add(M.gloss, G.rod, [x, y + 0.7, z], '#ff6fa4', [2.3, 1.4, 2.3]); b.add(M.gloss, G.rod, [x, y + 2, z], '#fff0d0', [1.6, 1.2, 1.6]);
    for (const [rad, h] of [[2.3, 1.4], [1.6, 2.6]]) for (let i = 0; i < 14; i++) { const q = i * TAU / 14; b.add(M.gloss, G.ball, [x + cos(q) * rad, y + h, z + sin(q) * rad], '#ffffff', rad * 0.17); b.add(M.gloss, G.ball, [x + cos(q + 0.22) * rad * 0.72, y + h + 0.1, z + sin(q + 0.22) * rad * 0.72], '#e81c3c', rad * 0.11); }
    b.add(M.gloss, swirl, [x, y + 2.6, z], '#ff9cc4', [1, 1.1, 1]);
    // しま模様の絞り袋と金の口
    for (let k = 0; k < 5; k++) b.add(M.gloss, G.rod, [x, y + 5.3 + k * 0.36, z], k % 2 ? '#ffffff' : '#e83a78', [0.45 + k * 0.22, 0.36, 0.45 + k * 0.22]);
    b.add(M.metal, G.cone, [x, y + 4.75, z], '#ffd070', [0.45, 0.8, 0.45], [PI, 0, 0]);
    b.add(M.gloss, G.thin, [x, y + 3.95, z], '#ff9cc4', [0.17, 1, 0.17]);
    b.add(M.metal, G.ring, [x, y + 7.05, z], '#ffd070', 1.45, [PI / 2, 0, 0]);
    b.add(M.gloss, G.dome, [x, y + 6.92, z], '#e83a78', [1.33, 0.8, 1.33]); b.add(M.gloss, swirl, [x, y + 7.5, z], '#ffffff', [0.75, 0.9, 0.75]);
    b.rod(M.metal, [x - 1.45, y + 7.05, z], [x - 3, y + 7.05, z], 0.2, '#c2ccd8'); b.rod(M.metal, [x - 3, y + 7.05, z], [x - 3, GROUND, z], 0.24, '#c2ccd8');
    b.into(group);
  }

  /* ----- 道を支える鉄骨と、切り口の下の梁 ----- */
  {
    const b = new Bag();
    for (const w of lv.walls) {
      if (!w.open) continue; const { a, b: q } = w;
      const d = SKIRT;
      b.rod(M.iron, [a[0], a[1] - d - 0.08, a[2]], [q[0], q[1] - d - 0.08, q[2]], 0.13, '#617b92');
      b.add(M.metal, G.bead, [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2 - d - 0.08, (a[2] + q[2]) / 2], '#e8c070', 0.09);
      // 電球の列
      if ((floor(a[0] + a[2] + q[0] + q[2]) & 3) === 0) b.add(M.warm, G.bead, [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2 - d - 0.3, (a[2] + q[2]) / 2], '#fff', 0.1);
    }
    for (const [x, z, h] of [[0.5, 0.5, 16], [0.5, 3.5, 16], [8, 2, 16], [16.5, 0.5, 16], [16.5, 3.5, 16], [12, 12.5, 13.6], [15.5, 14.5, 13.6], [11.5, 20.5, 7], [16.5, 26.5, 7], [11.5, 26.5, 7], [21, 23.5, 7], [30.5, 26.5, 5], [38.5, 20.5, 5], [30.5, 20.5, 5], [30.5, 33, 2.4], [37.5, 37.5, 2.4], [30.5, 42.5, 0], [37.5, 42.5, 0], [30.5, 38.5, 0]]) {
      const top = h - SKIRT;
      // 下の段の道を貫かない柱だけ立てる
      if (cells.some((c) => c.h < top - 0.5 && abs(c.x - x) < 1.2 && abs(c.z - z) < 1.2)) continue;
      b.rod(M.iron, [x, GROUND, z], [x, top, z], 0.24, '#3f5368');
      for (let y = GROUND + 0.3; y < top; y += 3) b.add(M.metal, G.rod, [x, y, z], '#b8904a', [0.34, 0.18, 0.34]);
    }
    // ベルトの軸の歯車
    b.into(group);
    for (const [x, h, z, s] of [[5, 16, 4, 1], [11, 16, 4, -1], [31.5, 2.4, 37, 1], [36.5, 2.4, 37, -1]]) gear(x, h - SKIRT - 0.5, z + 0.25, 0.85, s * 1.4);
  }

  /* ----- 工場の床 ----- */
  {
    const t = groundPic(), lights = glowPic(); t.repeat.set(20, 20); lights.repeat.set(20, 20);
    const pg = new THREE.PlaneGeometry(240, 240, 60, 60); pg.rotateX(-PI / 2); pg.translate(10, GROUND - 0.02, 10);
    const P = pg.attributes.position, col = new Float32Array(P.count * 3), tones = ZONES.map((q) => new THREE.Color(q[2])), sum = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      let all = 0; sum.setRGB(0, 0, 0);
      ZONES.forEach((q, j) => { const d2 = (P.getX(i) - q[1][0]) ** 2 + (P.getZ(i) - q[1][1]) ** 2, w = 1 / (d2 * d2 * d2 + 4000); all += w; sum.r += tones[j].r * w; sum.g += tones[j].g * w; sum.b += tones[j].b * w; });
      col.set([sum.r / all, sum.g / all, sum.b / all], i * 3);
    }
    pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const g = new THREE.Mesh(pg, phys({ map: t, vertexColors: true, bumpMap: t, bumpScale: 2, roughness: 0.6, metalness: 0.2, emissiveMap: lights, emissive: lin('#fff'), emissiveIntensity: 0.9 }));
    g.receiveShadow = true; group.add(g);
    const b = new Bag();
    const free = (x, z, rad) => clear(x, z, GROUND + 1.6, rad);
    // 床を走る太い管と、並ぶ小物
    for (let k = -30; k <= 54; k += 14) {
      b.pipe(M.metal, [[k, GROUND + 0.45, -34], [k, GROUND + 0.45, k * 0.4 + 6], [k + 5, GROUND + 0.45, k * 0.4 + 11], [k + 5, GROUND + 0.45, 62]], 0.4, ['#c87a4a', '#5f9a96', '#a0904a'][abs(k / 14 | 0) % 3]);
    }
    for (let x = -28; x <= 56; x += 4.4) for (let z = -28; z <= 56; z += 4.4) {
      const px = x + r() * 1.6, pz = z + r() * 1.6, k = r();
      if (!free(px, pz, 1.6)) continue;
      if (k < 0.2) gear(px, GROUND + 0.2, pz, 1.2 + r() * 1.4, (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.3), 'y', ['#b8863c', '#8a9aac', '#b8683c'][floor(r() * 3)]);
      else if (k < 0.34) { b.add(M.metal, G.rod, [px, GROUND + 1.1, pz], '#c87a4a', [0.95, 2.2, 0.95]); b.add(M.metal, G.dome, [px, GROUND + 2.2, pz], '#e8a060', [0.95, 0.6, 0.95]); b.add(M.warm, G.bead, [px, GROUND + 2.85, pz], '#fff', 0.16); for (const h of [0.4, 1.7]) b.add(M.metal, G.rod, [px, GROUND + h, pz], '#f0d090', [1, 0.12, 1]); steam(px, GROUND + 3, pz, 0.8); }
      else if (k < 0.5) for (let i = 0; i < 4; i++) gift(b, px + (i % 2) * 0.9, GROUND + (i === 3 ? 0.75 : 0), pz + floor(i / 2) * 0.9 * (i < 3), 0.75, BOX[floor(r() * 5)]);
      else if (k < 0.62) for (let i = 0; i < 3; i++) sack(b, px + i * 0.8, GROUND, pz + (i % 2) * 0.6);
      else if (k < 0.78) { b.rod(M.iron, [px, GROUND, pz], [px, GROUND + 2.2, pz], 0.08, '#5a7086'); lamp(b, px, GROUND + 2.3, pz); b.add(M.paint, G.rod, [px, GROUND + 0.02, pz], '#5a5242', [1.3, 0.03, 1.3]); }
      else if (k < 0.88) doll(b, px, GROUND, pz, r() * TAU, ['#2f8f9a', '#c96a30', '#8a68d0'][floor(r() * 3)]);
      else { b.add(M.iron, G.box, [px, GROUND + 0.7, pz], '#40566c', [2.2, 1.4, 1.6]); for (let i = 0; i < 3; i++) b.add(i % 2 ? M.cool : M.warm, G.box, [px - 0.6 + i * 0.6, GROUND + 1.42, pz], '#fff', [0.36, 0.06, 0.9]); b.add(M.warm, G.box, [px, GROUND + 0.8, pz + 0.82], '#fff', [1.6, 0.3, 0.04]); }
    }
    b.into(group);
  }

  /* ----- 場所ごとの床の飾り ----- */
  {
    const b = new Bag(), y = GROUND;
    const scatter = (j, n, rad, each) => { const [cx, cz] = ZONES[j][1]; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * rad; each(cx + cos(a) * d, cz + sin(a) * d, i); } };
    const shard = new THREE.OctahedronGeometry(1);
    // 粉砂糖の山と結晶
    scatter(0, 46, 11, (x, z, i) => { const s = 0.5 + r() * 1.3; b.add(M.paint, G.dome, [x, y, z], '#f4f8ff', [s, s * 0.5, s]); if (i % 3 === 0) b.add(M.gloss, shard, [x + s, y + 0.5, z], '#d8ecff', [0.22, 0.55, 0.22], [r() * 0.4, r() * 3, r() * 0.4]); });
    // 倉のまわりの砂糖の山と袋
    for (const [cx, cz] of [[-8, 4], [-4, -9], [4, -13], [-13, -6]]) for (let i = 0; i < 9; i++) { const x = cx + (r() - 0.5) * 7, z = cz + (r() - 0.5) * 7, s = 0.7 + r() * 1.4; if (!clear(x, z, y + s * 2.2, s)) continue; b.add(M.paint, G.dome, [x, y, z], '#eef4ff', [s, s * 0.9, s]); b.add(M.paint, G.dome, [x, y + s * 0.62, z], '#ffffff', [s * 0.5, s * 0.6, s * 0.5]); if (i % 3 === 0) { b.add(M.gloss, G.rod, [x + s + 0.4, y + 0.6, z], '#3f7fd8', [0.5, 1.2, 0.5]); b.add(M.paint, G.dome, [x + s + 0.4, y + 1.2, z], '#ffffff', [0.48, 0.3, 0.48]); } }
    // 釜の下の焚き口
    scatter(1, 18, 10, (x, z) => { b.add(M.iron, G.rod, [x, y + 0.12, z], '#5a3020', [0.95, 0.22, 0.95]); b.add(M.hot, G.rod, [x, y + 0.25, z], '#fff', [0.55, 0.04, 0.55]); for (const k of [-0.3, 0, 0.3]) b.add(M.iron, G.box, [x + k, y + 0.3, z], '#3a2018', [0.09, 0.06, 1.2]); });
    // こぼれたチョコと金の硬貨チョコ
    scatter(2, 40, 8.5, (x, z, i) => { if (i % 3) b.add(M.metal, G.rod, [x, y + 0.1 + r() * 0.1, z], '#ffd060', [0.36, 0.14, 0.36]); else b.add(M.gloss, G.dome, [x, y, z], '#6a3012', [0.9 + r(), 0.22, 0.7 + r()]); });
    // 霜と氷の柱
    scatter(3, 54, 9, (x, z, i) => { if (i % 3 === 0) b.add(M.gloss, G.dome, [x, y, z], '#c8fff0', [0.8 + r(), 0.12, 0.8 + r()]); else b.add(M.gloss, shard, [x, y + 0.4, z], i % 2 ? '#e8ffff' : '#8ff0d8', [0.2, 0.5 + r() * 0.9, 0.2], [r() * 0.5 - 0.25, r() * 3, r() * 0.5 - 0.25]); });
    // ひやし部屋の大きなゼリーと氷の塊
    [[6.5, 25.5], [2, 20.5], [8, 31], [1.5, 28.5], [10.5, 27], [4.5, 16.5], [-2.5, 24], [5, 35.5], [-3, 17], [11, 34.5]].forEach(([x, z], i) => {
      if (!clear(x, z, y + 3, 1.6)) return;
      const c = ['#ff3a6e', '#ffc21a', '#8a4cff', '#4ed048', '#ff7a18'][i % 5], s = 1.15 + (i % 3) * 0.22;
      b.add(M.metal, G.rod, [x, y + 0.15, z], '#e8f4ff', [s * 1.45, 0.3, s * 1.45]);
      b.add(M.gloss, G.rod, [x, y + 0.55, z], c, [s, 0.55, s]); b.add(M.gloss, G.dome, [x, y + 0.82, z], c, [s * 0.92, s * 0.95, s * 0.92]);
      for (let k = 0; k < 10; k++) { const a = k * TAU / 10; b.add(M.gloss, G.ball, [x + cos(a) * s * 0.88, y + 0.55, z + sin(a) * s * 0.88], c, [s * 0.24, 0.42, s * 0.24]); }
      b.add(M.gloss, swirl, [x, y + 0.82 + s * 0.85, z], '#ffffff', 0.45); b.add(M.gloss, G.ball, [x, y + 1.35 + s * 0.95, z], '#e8203f', 0.2);
    });
    [[4, 22.5], [9, 23], [0, 25.5], [6.5, 29], [3, 33], [-1, 21], [8.5, 18]].forEach(([x, z], i) => {
      if (!clear(x, z, y + 2.4, 0.9)) return;
      b.add(M.gloss, G.box, [x, y + 0.5, z], '#d4f8ff', [1.3, 1, 1.3], [0, i * 0.7, 0]); b.add(M.gloss, G.box, [x + 0.15, y + 1.38, z], '#a8e8ff', [0.8, 0.75, 0.8], [0, i * 1.3, 0]); b.add(M.white, G.bead, [x - 0.4, y + 1.1, z + 0.4], '#fff', 0.1);
    });
    // オーブンの火の格子
    for (const j of [4, 5]) scatter(j, 16, 8, (x, z) => { b.add(M.iron, G.box, [x, y + 0.1, z], '#40241a', [2, 0.2, 1.5]); for (let k = 0; k < 4; k++) b.add(M.hot, G.box, [x - 0.66 + k * 0.44, y + 0.22, z], '#fff', [0.14, 0.04, 1.1]); });
    // クリームの絞り跡
    scatter(6, 48, 8.5, (x, z, i) => { const s = 0.4 + r() * 0.5; b.add(M.gloss, swirl, [x, y, z], ['#fff6fa', '#ff9cc2', '#fff0b8'][i % 3], [s, s * 0.8, s]); if (i % 4 === 0) b.add(M.gloss, G.ball, [x, y + s * 1.2, z], '#e8203f', 0.18); });
    // 箱詰め: 贈り物の山と、床に渡るリボン
    scatter(7, 34, 10, (x, z, i) => { if (clear(x, z, y + 1.6, 1)) gift(b, x, y, z, 0.6 + r() * 0.5, BOX[i % 5]); });
    for (let k = 0; k < 5; k++) { const [cx, cz] = ZONES[7][1]; let q; for (let i = 0; i <= 40; i++) { const u = i / 40, p = [cx - 13 + u * 24, y + 0.3 + abs(sin(u * 9 + k)) * 0.5, cz - 10 + k * 4.4 + sin(u * 7 + k * 2) * 1.6]; if (q) b.rod(M.gloss, q, p, 0.16, k % 2 ? '#ff4670' : '#ffd25a'); q = p; } }
    b.into(group);
  }
  // 箱詰めの電飾: 柱から柱へ渡した電球の列
  const bulbs = [];
  {
    const b = new Bag(), o = [34, 0.3, 40];
    const posts = [[-9.5, -1, -3], [-8, 4.6, -3], [-1.5, 7, -3], [6.5, 5.4, -3], [9.6, -0.6, -3]].map(([sx, sy, dy]) => spot(o, sx, sy, dy, 0.4, 3.4)).filter(Boolean);
    posts.forEach((p, k) => {
      b.rod(M.metal, [p[0], GROUND, p[2]], [p[0], p[1] + 3.2, p[2]], 0.13, '#e8b860'); b.add(M.gloss, G.ball, [p[0], p[1] + 3.4, p[2]], '#ff4670', 0.3);
      if (!k) return; const a = posts[k - 1]; let prev;
      for (let i = 0; i <= 14; i++) { const u = i / 14, q = [a[0] + (p[0] - a[0]) * u, a[1] + (p[1] - a[1]) * u + 3.2 - sin(u * PI) * 1.1, a[2] + (p[2] - a[2]) * u]; if (prev) b.rod(M.iron, prev, q, 0.025, '#3a2a50'); prev = q; bulbs.push({ p: [q[0], q[1] - 0.16, q[2]], k: bulbs.length }); }
    });
    b.into(group);
  }

  /* ----- 動くもの ----- */
  const inst = (geo, mat, n) => { const o = new THREE.InstancedMesh(geo, mat, n); o.frustumCulled = false; group.add(o); return o; };
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const set = (o, i, p, s, e) => { o.setMatrixAt(i, Mx.compose(V3(...p), Q.setFromEuler(E.set(...(e || [0, 0, 0]))), Array.isArray(s) ? V3(...s) : V3(s, s, s))); };
  const fl = inst(G.cone, new THREE.MeshBasicMaterial({ color: lin('#ff6a1f').multiplyScalar(3) }), flame.length), bu = inst(LOD.get(G.ball)[0], phys({ roughness: 0.12, clearcoat: 1 }), bubbles.length), st = fx(inst(G.bead, M.steam, steams.length * 6));
  bubbles.forEach((q, i) => bu.setColorAt(i, C.set(q.col).lerp(new THREE.Color('#fff'), 0.12)));
  const jm = inst(mould, phys({ roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82, emissive: lin('#401030'), emissiveIntensity: 0.6 }), jellies.length); fx(jm);
  jellies.forEach((q, i) => jm.setColorAt(i, C.set(q.col)));
  const gm = inst(gearGeo(1, 0.22, 9), phys({ metalness: 0.95, roughness: 0.3 }), gears.length); gm.receiveShadow = true;
  const turn = new THREE.Quaternion(), Z = V3(0, 0, 1), axis = { x: new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), PI / 2), y: new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -PI / 2), z: new THREE.Quaternion() };
  const gp = V3(0, 0, 0), gs = V3(1, 1, 1);
  gears.forEach((q, i) => gm.setColorAt(i, C.set(q.col)));
  const armBag = new Bag();
  armBag.add(M.gloss, G.box, [0.2, 0, 0], '#f6c9a0', [0.42, 0.1, 0.1]); armBag.add(M.gloss, G.box, [0.42, 0.14, 0], '#a86a30', [0.08, 0.36, 0.08]); armBag.add(M.gloss, G.box, [0.42, 0.34, 0], '#c2ccd8', [0.32, 0.18, 0.2]);
  const arms = [...armBag.m.get(M.gloss)], am = new THREE.InstancedMesh(mergeGeometries(arms), M.gloss, dolls.length); am.frustumCulled = false; am.castShadow = true; group.add(am);
  // 1 つの形にまとめた群れ
  const proto = (build2) => { const q = new Bag(); build2(q); const all = []; for (const [mat, list] of q.m) all.push(...list); return mergeGeometries(all); };
  const herd = (geo, n, mat = M.gloss) => { const o = inst(geo, mat, n); o.castShadow = o.receiveShadow = true; return o; };
  const carried = [...belts.values()].map((e) => ({ ...e, o: herd(proto(e.make), e.list.reduce((a, q) => a + q.n, 0)) }));
  const paddles = herd(proto((p) => { p.rod(M.metal, [0, 0, 0], [0.55, 1.1, 0], 0.07, '#d9b070'); p.add(M.paint, G.box, [0.05, 0, 0], '#c9874a', [0.09, 0.4, 0.32]); }), stirs.length);
  const blades = herd(proto((p) => { for (let k = 0; k < 4; k++) p.add(M.metal, G.box, [cos(k * PI / 2) * 0.36, sin(k * PI / 2) * 0.36, 0], '#e8f4ff', [0.66, 0.26, 0.05], [0.3, 0, k * PI / 2]); p.add(M.metal, G.ball, [0, 0, 0], '#c99a4a', 0.14); }), fans.length);
  const tops = [['#ff9ac0', 1], ['#ffc85a', -1]].map(([col, dir]) => { const list = cakes.filter((q) => q.dir === dir); return { list, o: herd(proto((c) => {
    c.add(M.metal, G.rod, [0, 0, 0], '#f4e4c0', [1.55, 0.12, 1.55]);
    c.add(M.gloss, G.rod, [0, 0.5, 0], col, [1.3, 0.9, 1.3]); c.add(M.gloss, G.rod, [0, 0.98, 0], '#fff8f0', [1.34, 0.14, 1.34]);
    c.add(M.gloss, G.rod, [0, 1.4, 0], '#fff0b8', [0.85, 0.7, 0.85]); c.add(M.gloss, G.rod, [0, 1.78, 0], col, [0.89, 0.12, 0.89]);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.add(M.gloss, swirl, [cos(a) * 1.12, 1.04, sin(a) * 1.12], '#fffaf4', 0.2); c.add(M.gloss, G.bead, [cos(a) * 1.3, 0.55, sin(a) * 1.3], '#ff4f78', 0.13); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.add(M.gloss, G.ball, [cos(a) * 0.62, 2.0, sin(a) * 0.62], '#e8203f', 0.18); }
    c.add(M.gloss, swirl, [0, 1.82, 0], '#ffd0e0', 0.45);
  }), list.length) }; });
  const bags = herd(proto((a) => {
    a.add(M.gloss, G.cone, [0, 0.5, 0], '#ffdbe8', [0.55, 1.2, 0.55], [PI, 0, 0]); a.add(M.metal, G.cone, [0, -0.22, 0], '#e8c070', [0.16, 0.34, 0.16], [PI, 0, 0]); a.add(M.gloss, G.ball, [0, 1.1, 0], '#ff7fa8', [0.55, 0.32, 0.55]);
    a.rod(M.metal, [0, 1.2, 0], [0, 3, 0], 0.09, '#e8c070'); a.rod(M.gloss, [0, -0.3, 0], [0, -0.85, 0], 0.07, '#fffaf4');
  }), arms2.length);

  // 渦巻き飴の群れ。色の組ごとに 1 つ
  const spiral = (c1, c2) => { const g = new THREE.RingGeometry(0.001, 1, 36, 7).toNonIndexed(), P = g.attributes.position, a = new Float32Array(P.count * 3), tone = [new THREE.Color(c1), new THREE.Color(c2)];
    for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, c = tone[floor((Math.atan2(y, x) / TAU + 1) * 6 + hypot(x, y) * 4) & 1]; for (let k = 0; k < 3; k++) a.set([c.r, c.g, c.b], (i + k) * 3); }
    for (let i = 0; i < P.count; i++) P.setZ(i, 0.16 * (1 - (P.getX(i) ** 2 + P.getY(i) ** 2)) + 0.02);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); g.setIndex([...Array(P.count).keys()]); return g; };
  const facing = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(0.62, 0.4, 0.59).normalize()), spin = new THREE.Quaternion();
  const LOLLY = [['#f01c48', '#fff6f0'], ['#ff9a10', '#fff0b0'], ['#9a48e8', '#ffd8f0'], ['#10b8a0', '#f0fff8']].map((c, k) => { const list = whirls.filter((q) => q.k === k), edge = new Bag(); edge.add(M.gloss, G.fat.clone(), [0, 0, 0], c[0], [1, 1, 0.8]); const disk = spiral(...c); return { list, o: herd(mergeGeometries([disk, ...edge.m.get(M.gloss)]), list.length) }; });

  /* 空気: ぼんやりした光の玉と、舞う粒。どちらも 1 つの群れ */
  const glows = [], motes = [];
  const flat = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -PI / 2), face = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(0.62, 0.52, 0.59).normalize());
  const glowAt = (p, s, col, k, q = face, pulse = 0) => glows.push({ p, s, c: lin(col).multiplyScalar(k), q, pulse, ph: r() * TAU });
  const air = (kind, c, rad, lo, hi, n, cols, k, size) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * rad; motes.push({ kind, x: c[0] + cos(a) * d, z: c[1] + sin(a) * d, lo, hi, ph: r(), s: size * (0.6 + r() * 0.8), c: lin(cols[i % cols.length]).multiplyScalar(k) }); } };
  const near = (j, k) => [(ZONES[j][0][0] + ZONES[j][1][0] * k) / (1 + k), (ZONES[j][0][1] + ZONES[j][1][1] * k) / (1 + k)];
  // 床の照り返し
  const POOL = ['#9cc4ff', '#ff5a1a', '#ffb020', '#30ffc8', '#ff6a10', '#ff6a10', '#ff70b0', '#8a60ff'];
  ZONES.forEach((q, j) => { const [cx, cz] = q[1]; for (let i = 0; i < 5; i++) glowAt([cx + (r() - 0.5) * 13, GROUND + 0.6 + i * 0.03, cz + (r() - 0.5) * 13], 7 + r() * 7, POOL[j], j === 0 ? 0.16 : 0.34, flat, j === 1 || j === 4 || j === 5 ? 0.45 : 0.1); });
  // 漂うもや
  [[0, '#dcebff', 0.11], [1, '#ff6a30', 0.2], [2, '#ffb040', 0.14], [3, '#80ffe0', 0.14], [4, '#ff7020', 0.16], [5, '#ff7020', 0.14], [6, '#ff90c0', 0.14], [7, '#9070ff', 0.12]].forEach(([j, col, k]) => { const [cx, cz] = near(j, 2); for (let i = 0; i < 6; i++) glowAt([cx + (r() - 0.5) * 12, GROUND + 1 + r() * 4, cz + (r() - 0.5) * 12], 3 + r() * 4, col, k, face, 0.3); });
  // 滝つぼのしぶきと金茶の照り返し
  for (let z = 7.8; z < 17.5; z += 1.5) { glowAt([9.2, 5.2, z], 3.2, '#ffa020', 0.2, face, 0.25); glowAt([11.2, GROUND + 1, z], 6, '#ffa820', 0.3, flat, 0.15); }
  for (let i = 0; i < 150; i++) motes.push({ kind: 'spray', x: 7.8 + r() * 1.3, z: 7.4 + r() * 9.8, lo: 4.5, hi: 0.6 + r() * 1.5, ph: r(), s: 0.05 + r() * 0.1, c: lin(['#ffcf80', '#c97830', '#fff0d0'][i % 3]).multiplyScalar(1.3) });
  // 滝の金色のしぶきと、流れ落ちるきらめき
  for (let z = 7.6; z < 17.5; z += 1.1) { glowAt([6.9, 15.1, z], 1.6, '#ffc868', 0.42, face, 0.35); glowAt([8.2, GROUND + 1.8, z], 2.6, '#ffd898', 0.3, face, 0.4); }
  for (let i = 0; i < 90; i++) motes.push({ kind: 'fall', x: 6.9 + r() * 0.7, z: 7.3 + r() * 10, lo: GROUND + 1, hi: 15.2, ph: r(), s: 0.07 + r() * 0.08, c: lin(i % 3 ? '#ffc060' : '#fff0c8').multiplyScalar(2.4) });
  for (let i = 0; i < 130; i++) { const u = r() * TAU, d = 3.5 + r() * 6; motes.push({ kind: 'rise', x: 34 + cos(u) * d, z: 41 + sin(u) * d, lo: GROUND, hi: 6, ph: r(), s: 0.06 + r() * 0.08, c: lin(['#ffd860', '#ff7ab0', '#80f0e0', '#ffffff'][i % 4]).multiplyScalar(2.4) }); }
  air('snow', near(0, 1), 11, -4, 17, 230, ['#ffffff', '#cfe4ff'], 1.5, 0.07);
  air('rise', near(1, 1), 10, -4, 15, 90, ['#ffb060', '#ff5a20'], 2.2, 0.08);
  air('twinkle', near(2, 1), 7, -2, 13, 60, ['#ffd860', '#fff0b0'], 2.2, 0.08);
  air('snow', near(3, 1), 9, -4, 9, 190, ['#e8ffff', '#90ffe0'], 1.6, 0.08);
  air('rise', near(4, 1), 9, -4, 8, 90, ['#ffb040', '#ff5010'], 2.6, 0.09);
  air('rise', near(5, 1), 9, -4, 7, 70, ['#ffb040', '#ff5010'], 2.6, 0.09);
  air('twinkle', near(6, 1), 8, -3, 5, 90, ['#ffffff', '#ff8ac0', '#ffe890'], 1.6, 0.09);
  air('fall', near(7, 0.6), 10, -4, 7, 230, ['#ff4670', '#ffd25a', '#40e0d0', '#a080ff', '#ffffff'], 1.3, 0.11);
  // 冷やし部屋の霜の冷気
  { const [cx, cz] = near(3, 1); for (let i = 0; i < 14; i++) glowAt([cx + (r() - 0.5) * 16, GROUND + 1.2 + r(), cz + (r() - 0.5) * 16], 4 + r() * 3, '#c0fff0', 0.13, flat, 0.2); }
  const gl = fx(inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softPic(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), glows.length));
  const mo = fx(inst(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial(), motes.length + bulbs.length));
  motes.forEach((q, i) => mo.setColorAt(i, q.c));
  const BULB = ['#ff5070', '#ffd040', '#40f0c0', '#b080ff'].map((c) => lin(c).multiplyScalar(2.6));

  const tick = (t) => {
    flame.forEach((q, i) => { const k = 0.8 + 0.3 * sin(t * 13 + q.ph * 2); set(fl, i, [q.x, q.y + 0.18 * k, q.z], [0.2, 0.55 * k, 0.2]); });
    bubbles.forEach((q, i) => { const u = (t * 0.8 + q.ph) % 1; set(bu, i, [q.x, q.y + u * q.s * 0.5, q.z], q.s * sin(u * PI)); });
    steams.forEach((q, j) => { for (let k = 0; k < 6; k++) { const h = (j * 7 + k) * 2.4, u = (t * 0.2 + k / 6 + j * 0.37 + 0.06 * sin(h)) % 1, sp = 0.15 + u * 0.55, sz = q.s * (0.1 + u * 0.36) * (1 + 0.45 * sin(h * 1.7)) * min(1, (1 - u) * 3); set(st, j * 6 + k, [q.x + sin(h + u * 5) * sp + u * 0.8, q.y + u * 2.8 * q.s + 0.2 * sin(h * 3), q.z + cos(h * 1.3 + u * 4) * sp - u * 0.5], [sz * 1.25, sz * 0.8, sz * 1.25]); } });
    jellies.forEach((q, i) => { const k = 0.07 * sin(t * 4 + q.ph); set(jm, i, [q.x, q.y, q.z], [1 + k, 1 - k, 1 + k]); });
    dolls.forEach((q, i) => { const k = sin(t * 4 + q.ph); set(am, i, q.p, 1, [0, q.yaw, k > 0 ? k * 1.2 : k * 0.15]); });
    gears.forEach((q, i) => { turn.setFromAxisAngle(Z, t * q.speed).premultiply(axis[q.face]); gm.setMatrixAt(i, Mx.compose(gp.set(...q.p), turn, gs.setScalar(q.rad))); });
    for (const e of carried) { let i = 0; for (const q of e.list) for (let k = 0; k < q.n; k++, i++) { const u = ((k + t * e.speed / q.gap) % q.n) / q.n; e.o.setMatrixAt(i, Mx.makeRotationY(q.yaw).setPosition(q.p0[0] + q.d.x * u, q.p0[1] + q.d.y * u, q.p0[2] + q.d.z * u)); } e.o.instanceMatrix.needsUpdate = true; }
    for (const e of LOLLY) { e.list.forEach((q, i) => { spin.setFromAxisAngle(Z, t * 0.9 * q.dir).premultiply(facing); e.o.setMatrixAt(i, Mx.compose(gp.set(...q.p), spin, gs.setScalar(q.s))); }); e.o.instanceMatrix.needsUpdate = true; }
    stirs.forEach((q, i) => set(paddles, i, q.p, q.rad, [0, t * 1.6, 0]));
    fans.forEach((p, i) => set(blades, i, p, 1, [0, 0, t * 5]));
    for (const e of tops) { e.list.forEach((q, i) => set(e.o, i, q.p, 1, [0, t * 0.5 * q.dir, 0])); e.o.instanceMatrix.needsUpdate = true; }
    arms2.forEach((q, i) => set(bags, i, [q.p[0], q.p[1] + 0.18 * sin(t * 3 * q.dir), q.p[2]], 1));
    glows.forEach((q, i) => { const k = 1 + q.pulse * sin(t * 2.3 + q.ph) * 0.5 + (q.pulse > 0.4 ? 0.12 * sin(t * 11 + q.ph * 3) : 0); gl.setMatrixAt(i, Mx.compose(gp.set(...q.p), q.q, gs.setScalar(q.s))); gl.setColorAt(i, C.copy(q.c).multiplyScalar(k)); });
    motes.forEach((q, i) => {
      const h = q.ph * 40, span = q.hi - q.lo; let x = q.x, y = q.lo, z = q.z, s = q.s;
      if (q.kind === 'spray') { const u = (t * 1.5 + q.ph) % 1; x += u * u * 0.9 + sin(h) * u * 0.3; y += sin(u * PI) * q.hi; z += cos(h * 3) * u * 0.5; s *= 1 - u * 0.4; }
      else if (q.kind === 'snow') { const u = (q.ph + t * 0.035) % 1; x += sin(t * 0.7 + h) * 0.6; y += (1 - u) * span; }
      else if (q.kind === 'rise') { const u = (q.ph + t * 0.09) % 1; x += sin(t * 1.4 + h) * 0.5; y += u * span; s *= 1 - u * 0.7; }
      else if (q.kind === 'fall') { const u = (q.ph + t * 0.06) % 1; x += sin(t * 0.9 + h) * 0.8; y += (1 - u) * span; }
      else { y += span * ((h * 0.37) % 1); s *= max(0.15, sin(t * 2.4 + h)); }
      set(mo, i, [x, y, z], q.kind === 'fall' ? [s, s * 0.35, s * 0.7] : s, q.kind === 'fall' ? [t * 3 + h, h, t * 2] : undefined);
    });
    bulbs.forEach((q, i) => { const n = motes.length + i, on = (q.k + floor(t * 3)) % 3; set(mo, n, q.p, on ? 0.15 : 0.19); mo.setColorAt(n, C.copy(BULB[q.k % 4]).multiplyScalar(on ? 0.8 : 1.3)); });
    for (const o of [fl, bu, st, jm, am, gm, paddles, blades, bags, gl, mo]) o.instanceMatrix.needsUpdate = true;
    gl.instanceColor.needsUpdate = mo.instanceColor.needsUpdate = true;
  };
  tick(0); anim.push(tick);

  /* ----- 道の床: 場所ごとの柄 ----- */
  const zone = (c) => c.z < 4 ? (c.x < 4 ? 'sugar' : c.x < 12 ? 'kettle' : 'kettle') : c.z < 12 ? 'waffle' : c.z < 20 ? 'cool' : c.x < 17.5 && c.z < 30 ? 'cool' : c.x < 27.5 ? 'oven' : c.z < 27 ? 'oven' : c.z < 37 ? 'cream' : 'box';
  const KINDS = Object.keys(FLOORS), atlas = canvasTex(2048, (g) => KINDS.forEach((k, i) => g.drawImage(FLOORS[k]().image, (i % 4) * 512, floor(i / 4) * 512)));
  const p = { p: [], u: [], i: [] };
  for (const q of cells) {
    const c = q.c; if (!['floor', 'wall', undefined].includes(c.mat)) continue;
    const k = KINDS.indexOf(zone(c)), n = p.p.length / 3, { x, z, h } = c, U = (k % 4) / 4 + (x % 4) / 16, V = 1 - floor(k / 4) / 4 - (z % 4) / 16, e = 0.0007, d = 1 / 16;
    p.p.push(x, h[0] + 0.004, z, x + 1, h[1] + 0.004, z, x + 1, h[2] + 0.004, z + 1, x, h[3] + 0.004, z + 1);
    p.u.push(U + e, V - e, U + d - e, V - e, U + d - e, V - d + e, U + e, V - d + e);
    p.i.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.u, 2)); g.setIndex(p.i); g.computeVertexNormals();
    const o = new THREE.Mesh(g, phys({ map: atlas, bumpMap: atlas, bumpScale: 1.5, color: '#c9c4c4', roughness: 0.55, clearcoat: 0.25 })); o.receiveShadow = true; group.add(o);
  }
  // 端の金色の縁
  const e = new Bag();
  for (const w of lv.walls) if (w.open && w.cell.mat !== 'jelly') e.rod(M.metal, [w.a[0], w.a[1] - 0.02, w.a[2]], [w.b[0], w.b[1] - 0.02, w.b[2]], 0.065, '#ffd27a');
  e.into(group);
  group.userData.collect = null;
  for (const [key, bag] of collect) { group.userData.flat = key[0] === 'l'; bag.into(group); }
  // 道から遠い物は影を落とさない
  for (const o of group.children) if (o.isMesh && o.castShadow && !o.isInstancedMesh) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.min.x > 45 || b.max.x < -6 || b.min.z > 49 || b.max.z < -6) o.castShadow = false; }
  group.userData.flat = false;
  // 看板はまとめて 1 つの網
  {
    const tex = canvasTex(1024, (g) => signs.forEach((q, i) => { const o = document.createElement('canvas'); o.width = o.height = 512; drawSign(o.getContext('2d'), 512, q.text, q.bg); g.drawImage(o, 0, 128, 512, 256, (i % 2) * 512, floor(i / 2) * 256, 512, 256); }));
    const list = signs.map((q, i) => { const g = new THREE.PlaneGeometry(q.w, q.w / 2), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % 2) + uv.getX(k)) / 2, 1 - (floor(i / 2) + 1 - uv.getY(k)) / 4); g.rotateY(PI / 4); g.translate(...q.p); return g; });
    const o = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: lin('#fff'), emissiveIntensity: 0.45, alphaTest: 0.5, side: THREE.DoubleSide })); group.add(o);
  }
}

const SKIRT = 1.1;
let sideTex, TONE;
export default {
  retro: true,
  ground: GROUND,
  skirt: SKIRT,
  dust: [-0.12, 0.32, '#ffe8c0'],
  trim: null,
  rail: { color: '#fff3e8', roughness: 0.2, clearcoat: 1 },
  floor: { main: ['#f1c67d', '#e6b566'], wall: ['#fff1f2', '#ffd9de'] },
  // 床の絵は build が場所ごとに重ねる。ここは 1984 年風に差し替える土台
  mat() { return new THREE.MeshBasicMaterial({ vertexColors: true, visible: false }); },
  side() { sideTex = layers(); return phys({ map: sideTex, bumpMap: sideTex, bumpScale: 2, roughness: 0.5, clearcoat: 0.35, side: THREE.DoubleSide }); },
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2a2450'); q.addColorStop(0.55, '#4a3560'); q.addColorStop(1, '#1d2a3a'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) disc(g, r() * W, r() * H, 2 + r() * 12, 'rgba(255,200,130,.18)');
  },
  // 玉で光る飴の柱
  mover(m, { anim }) {
    if (m.skin !== 'lolly') return null;
    M ||= mats();
    const o = new THREE.Group(), b = new Bag(), col = ['#e8305a', '#19a896', '#8a5cd0'][floor(abs(m.px * 3 + m.pz)) % 3];
    b.add(M.gloss, G.rod, [0, 0.09, 0], '#e8b860', [m.r * 1.25, 0.18, m.r * 1.25]);
    b.add(M.gloss, G.rod, [0, 0.45, 0], '#fff6ee', [m.r * 0.8, 0.55, m.r * 0.8]);
    for (let k = 0; k < 3; k++) b.add(M.gloss, G.ring, [0, 0.28 + k * 0.17, 0], col, m.r * 0.82, [PI / 2 + 0.22, 0, 0]);
    b.add(M.gloss, G.ball, [0, m.tall - 0.18, 0], col, m.r * 1.08); b.add(M.gloss, G.ring, [0, m.tall - 0.18, 0], '#fff6ee', m.r * 1.09, [PI / 2 - 0.3, 0.2, 0]);
    b.into(o);
    anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  },
  // ふるえるゼリー。丸いふちの中に果物とあぶく。原点は真ん中
  jelly({ w, h, d }) {
    M ||= mats();
    const o = new THREE.Group(), r = rng(17), inner = new Bag(), foam = [];
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, 0.36), phys({ color: '#ff2a6a', roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.5, depthWrite: false, emissive: lin('#c4083c'), emissiveIntensity: 0.3, envMapIntensity: 1.6 }));
    body.userData.fx = true; body.receiveShadow = false; body.renderOrder = 2;
    // 果物
    const half = new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, PI / 2);
    for (let i = 0; i < 17; i++) {
      const x = ((i % 4) / 3 - 0.5) * (w - 1) + (r() - 0.5) * 0.45, z = (floor(i / 4) / 4 - 0.5) * (d - 1) + (r() - 0.5) * 0.4, y = -0.06 + r() * 0.14, a = r() * TAU, k = i % 4;
      if (k === 0) { inner.add(M.gloss, G.cone, [x, y, z], '#ff1a30', [0.27, 0.48, 0.27], [PI / 2 + 0.5, 0, a]); inner.add(M.gloss, G.ball, [x - sin(a) * 0.1, y + 0.12, z - 0.18], '#35b84a', [0.15, 0.06, 0.15]); }
      else if (k === 1) { inner.add(M.gloss, G.rod, [x, y, z], '#ffa018', [0.38, 0.1, 0.38], [0.2, a, 0]); inner.add(M.gloss, G.rod, [x, y + 0.02, z], '#ffd870', [0.3, 0.1, 0.3], [0.2, a, 0]); for (let n = 0; n < 6; n++) inner.add(M.gloss, G.box, [x, y + 0.08, z], '#ffa018', [0.58, 0.02, 0.035], [0.2, a + n * PI / 6, 0]); }
      else if (k === 2) { inner.add(M.gloss, G.rod, [x, y, z], '#58c030', [0.34, 0.1, 0.34], [-0.2, a, 0]); inner.add(M.gloss, G.rod, [x, y + 0.02, z], '#f0ffc0', [0.11, 0.1, 0.11], [-0.2, a, 0]); for (let n = 0; n < 8; n++) inner.add(M.gloss, G.bead, [x + cos(n * PI / 4) * 0.18, y + 0.07, z + sin(n * PI / 4) * 0.18], '#20300c', 0.025); }
      else { inner.add(M.gloss, half, [x, y - 0.08, z], '#ffe060', [0.26, 0.3, 0.26]); inner.add(M.gloss, G.ball, [x + 0.34, y, z + 0.2], '#8a1448', 0.17); }
    }
    inner.into(o);
    for (let i = 0; i < 90; i++) { const g = G.bead.clone(), s = 0.018 + r() ** 2 * 0.06; g.scale(s, s, s); g.translate((r() - 0.5) * (w - 0.4), (r() - 0.35) * (h - 0.25), (r() - 0.5) * (d - 0.4)); foam.push(g); }
    // 上の面の照りと、ふちの光
    const shine = (x, z, sx, sz) => { const g = G.bead.clone(); g.scale(sx, 0.008, sz); g.translate(x, h / 2 + 0.004, z); foam.push(g); };
    shine(-w * 0.3, -d * 0.12, 0.08, d * 0.26); shine(-w * 0.3, d * 0.27, 0.08, 0.14); shine(-w * 0.06, -d * 0.38, w * 0.18, 0.06);
    const bits = fx(new THREE.Mesh(mergeGeometries(foam), new THREE.MeshBasicMaterial({ color: lin('#ffd8e8'), transparent: true, opacity: 0.75, depthWrite: false }))); bits.renderOrder = 3;
    const rim = [], R = 0.34, corner = (cx, cz, a) => { for (let i = 0; i <= 6; i++) rim.push(V3(cx + cos(a + i * PI / 12) * R, 0, cz + sin(a + i * PI / 12) * R)); };
    corner(w / 2 - R - 0.06, d / 2 - R - 0.06, 0); corner(-w / 2 + R + 0.06, d / 2 - R - 0.06, PI / 2); corner(-w / 2 + R + 0.06, -d / 2 + R + 0.06, PI); corner(w / 2 - R - 0.06, -d / 2 + R + 0.06, PI * 1.5);
    const curve = new THREE.CatmullRomCurve3(rim, true, 'catmullrom', 0.1), lip = new Bag();
    for (const y of [h / 2 - 0.07, -h / 2 + 0.08]) { const g = new THREE.TubeGeometry(curve, 96, 0.065, 8, true); g.translate(0, y, 0); lip.add(M.gloss, g, [0, 0, 0], '#ff7aa8'); g.dispose(); }
    lip.into(o);
    o.add(body, bits);
    return o;
  },
  mood(t, w, { sun, fill, haze }) {
    const b = w.ball; let all = 0; const fog = [0, 0, 0], sky = [0, 0, 0];
    TONE ||= ZONES.map((q) => [new THREE.Color(q[3]), new THREE.Color(q[4]), new THREE.Color(q[2])]);
    ZONES.forEach((q, j) => { const d2 = (b.x - q[0][0]) ** 2 + (b.z - q[0][1]) ** 2, k = 1 / (d2 * d2 + 300); all += k; TONE[j][0].toArray().forEach((v, i) => fog[i] += v * k); TONE[j][1].toArray().forEach((v, i) => sky[i] += v * k); });
    haze.color.setRGB(...fog.map((v) => v / all));
    fill.color.setRGB(...sky.map((v) => v / all)); fill.groundColor.copy(haze.color); fill.intensity = 0.55;
    sun.color.set('#ffeeda').lerp(fill.color, 0.3);
  },
  goal(Gl, kit) {
    M ||= mats();
    const o = new THREE.Group(), b = new Bag(), { x, z, w, d, h } = Gl, cx = x + w / 2, cz = z + d / 2;
    // 奥のリボンの門
    for (const s of [0, 1]) {
      const px = x - 0.55, pz = s ? z + d - 0.4 : z + 0.4;
      b.add(M.gloss, G.rod, [px, h + 1.5, pz], '#fff6ee', [0.2, 3, 0.2]);
      for (let k = 0; k < 8; k++) b.add(M.gloss, G.ring, [px, h + 0.3 + k * 0.36, pz], '#e8304e', 0.22, [PI / 2 + 0.3, 0, 0]);
      b.add(M.warm, G.ball, [px, h + 3.2, pz], '#fff', 0.26);
    }
    for (let i = 0; i <= 16; i++) { const u = i / 16, pz = z + 0.4 + u * (d - 0.8); b.add(M.gloss, G.ball, [x - 0.55, h + 3 + sin(u * PI) * 1.1, pz], i % 2 ? '#fff6ee' : '#e8304e', 0.24); if (i % 2) b.add(M.white, G.bead, [x - 0.35, h + 2.7 + sin(u * PI) * 1.1, pz], '#fff', 0.1); }
    for (let i = 0; i <= 12; i++) for (const pz of [z - 0.55, z + d + 0.55]) { const px = x + (i / 12) * w; b.add(M.warm, G.bead, [px, h - 0.35, pz], '#fff', 0.1); }
    for (let i = 0; i <= 10; i++) b.add(M.warm, G.bead, [x + w + 0.55, h - 0.35, z + (i / 10) * d], '#fff', 0.1);
    b.into(o);
    const tex = signPic('できあがり', '#c22c5c'), board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: lin('#fff'), emissiveIntensity: 0.55, alphaTest: 0.5, side: THREE.DoubleSide }));
    board.position.set(x - 0.6, h + 5.15, cz); board.rotation.y = PI / 4; o.add(board);

    // 贈り物の箱。平らに開いて待ち、玉が来ると側面が起き、ふたが閉まり、リボンが結ばれる
    const S2 = 2.2, H = 1.3, box = new THREE.Group(); o.add(box);
    const piece = (build2, parent) => { const g = new THREE.Group(), q = new Bag(); build2(q); q.into(g); parent.add(g); return g; };
    piece((q) => { q.add(M.gloss, G.box, [0, 0.012, 0], '#c22c5c', [S2, 0.02, S2]); q.add(M.metal, G.box, [0, 0.026, 0], '#ffd25a', [S2, 0.01, 0.3]); q.add(M.metal, G.box, [0, 0.028, 0], '#ffd25a', [0.3, 0.01, S2]); }, box);
    const flaps = [0, 1, 2, 3].map((i) => {
      const arm = new THREE.Group(); arm.rotation.y = i * PI / 2; box.add(arm);
      const hinge = piece((q) => {
        q.add(M.gloss, G.box, [0, H / 2, 0], '#ff4670', [0.09, H, S2 - 0.02]);
        q.add(M.metal, G.box, [0.055, H / 2, 0], '#ffd25a', [0.03, H, 0.3]);
        for (const [y, k] of [[0.3, -0.7], [0.75, 0.68], [0.4, 0.3], [0.95, -0.28]]) q.add(M.gloss, G.bead, [0.05, y, k], '#fff6ee', 0.09);
        q.add(M.metal, G.box, [0, H - 0.02, 0], '#ffe9a8', [0.13, 0.08, S2 + 0.04]);
      }, arm);
      hinge.position.x = S2 / 2; return hinge;
    });
    const lid = piece((q) => {
      q.add(M.gloss, G.box, [0, 0, 0], '#ff5c80', [S2 + 0.22, 0.34, S2 + 0.22]);
      q.add(M.metal, G.box, [0, 0.02, 0], '#ffe9a8', [S2 + 0.25, 0.07, S2 + 0.25]);
    }, box);
    const band = (ax) => piece((q) => { const L2 = S2 + 0.3, side = ax ? [0.34, 1, 0] : [0, 1, 0.34];
      q.add(M.metal, G.box, [0, 0.19, 0], '#ffd25a', ax ? [0.36, 0.05, L2] : [L2, 0.05, 0.36]);
      for (const s of [-1, 1]) q.add(M.metal, G.box, ax ? [0, -H / 2, s * (L2 / 2)] : [s * (L2 / 2), -H / 2, 0], '#ffd25a', ax ? [0.36, H + 0.4, 0.05] : [0.05, H + 0.4, 0.36]); }, lid);
    const bands = [band(true), band(false)];
    const bow = piece((q) => {
      for (const k of [-1, 1]) { q.add(M.gloss, G.fat, [k * 0.46, 0.34, -k * 0.46], '#ffd25a', [0.52, 0.34, 0.5], [0, PI / 4, k * 0.45]); q.rod(M.gloss, [0, 0.1, 0], [k * 0.3 + 0.5, -0.02, -k * 0.3 + 0.5], 0.09, '#ffd25a'); }
      q.add(M.gloss, G.ball, [0, 0.3, 0], '#fff0b0', 0.27);
    }, lid);
    bow.position.y = 0.22;
    // 舞うお菓子
    const sweet = (() => { const q = new Bag(); q.add(M.gloss, G.ball, [0, 0, 0], '#fff', 0.2); for (const k of [-1, 1]) q.add(M.gloss, G.cone, [k * 0.28, 0, 0], '#fff', [0.14, 0.18, 0.14], [0, 0, k * PI / 2]); return mergeGeometries([...q.m.values()].flat()); })();
    const N = 56, dance = new THREE.InstancedMesh(sweet, M.gloss, N); dance.frustumCulled = false; dance.castShadow = true; o.add(dance);
    ['#ff4670', '#ffd25a', '#30d8c0', '#9a6cff', '#ff8a30', '#7ad850', '#ffffff'].forEach((c, j) => { for (let i = j; i < N; i += 7) dance.setColorAt(i, C.set(c)); });
    // 背中の光の筋
    const rays = canvasTex(512, (g, s) => { g.translate(s / 2, s / 2); for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); const q = g.createRadialGradient(0, 0, 0, 0, 0, s / 2); q.addColorStop(0, 'rgba(255,240,180,.9)'); q.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s / 2, -0.11, 0.11); g.fill(); } });
    const fan = fx(new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: rays, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); fan.rotation.x = -PI / 2; o.add(fan);
    const ring = fx(new THREE.Mesh(new THREE.RingGeometry(1.75, 1.95, 56), new THREE.MeshBasicMaterial({ color: '#fff2a8', transparent: true, opacity: 0.8, depthWrite: false })));
    ring.rotation.x = -PI / 2; ring.position.set(cx, h + 0.03, cz); o.add(ring);

    const back = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2), sat = (u) => max(0, min(1, u));
    const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V3(0, 0, 0), K = V3(1, 1, 1);
    let since = 0;
    const tick = (t, world) => {
      const done = !!world?.done; if (!done) since = 0; else since ||= world.t;
      const a = done ? world.t - since : -1;
      // 箱は玉を追って抱える
      const bx = done ? max(31.3, min(36.7, world.ball.x)) : cx, bz = done ? max(39.3, min(41.7, world.ball.z)) : cz;
      box.position.set(bx, h, bz);
      const up = done ? back(sat(a / 0.28)) : 0;
      for (const f of flaps) f.rotation.z = -PI / 2 * (1 - up);
      const drop = done ? sat((a - 0.22) / 0.3) : 0, land = done && a > 0.52 ? Math.sin((a - 0.52) * 24) * Math.exp(-(a - 0.52) * 7) : 0;
      lid.position.y = done ? H + 0.12 + (1 - drop * drop) * 1.5 : H + 1.1 + sin(t * 2) * 0.14;
      lid.rotation.y = done ? (1 - drop) * 1.6 : sin(t * 0.8) * 0.35;
      box.scale.set(1.4 * (1 + land * 0.08), 1.4 * (1 - land * 0.1), 1.4 * (1 + land * 0.08));
      bands.forEach((q, i) => { const k = done ? sat((a - 0.55 - i * 0.12) / 0.16) : 1; q.visible = k > 0; q.scale.set(i ? k : 1, 1, i ? 1 : k); });
      const tie = done ? back(sat((a - 0.82) / 0.28)) : 1; bow.visible = tie > 0.01; bow.scale.setScalar(max(0.01, tie) * (done && a > 1.1 ? 1 + 0.06 * sin(a * 9) : 1));
      // お菓子は箱のまわりから吹き上がって、輪になって舞う
      const out = done ? sat((a - 0.8) / 0.7) : 0; dance.visible = out > 0;
      if (out > 0) for (let i = 0; i < N; i++) {
        const tier = i % 3, ang = i * 2.399 + a * (tier === 1 ? -1.6 : 1.4), rad = (2.3 + tier * 0.95) * (1 - (1 - out) ** 3), y = h + 0.8 + tier * 1.1 + sin(a * 3.1 + i) * 0.55 + sin(out * PI) * 2.2;
        dance.setMatrixAt(i, Mx.compose(P.set(bx + cos(ang) * rad, y, bz + sin(ang) * rad), Q.setFromEuler(E.set(a * 3 + i, i, a * 2)), K.setScalar(out * (1.15 + (i % 4) * 0.2))));
      }
      dance.instanceMatrix.needsUpdate = true;
      const glow = done ? sat((a - 0.8) / 0.5) : 0; fan.visible = glow > 0; fan.position.set(bx, h + 0.05, bz); fan.rotation.z = a * 0.6; fan.scale.setScalar(0.5 + glow * 1.3); fan.material.opacity = glow;
      ring.visible = !done; const s = 1 + 0.1 * sin(t * 4); ring.scale.set(s, s, 1);
    };
    tick(0); kit.anim.push(tick);
    return o;
  },
  build,
};
