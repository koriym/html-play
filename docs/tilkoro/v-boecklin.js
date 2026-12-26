// 深い緑の黒、象牙色の岩、鉛色のなめらかな海、低い光。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const PI = Math.PI, TAU = PI * 2, K = Math.SQRT1_2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// l は画面の右、d は奥へ進んだ距離
const at = (l, y, d) => V3((l - d) * K, y, (-l - d) * K);
const depth = (x, z) => -(x + z) * K;
const SEA = 0.5;
const noise = (x, y, z) => Math.sin(x * 1.7 + Math.sin(z * 1.3) * 1.9) * 0.5 + Math.sin(y * 2.3 + x * 0.7) * 0.3 + Math.sin(z * 3.1 - y * 1.1) * 0.2;
const col = (h) => new THREE.Color(h);

/* ---------- 絵の具の質感 ---------- */
const paintTex = (name, draw, size = 512) => TEX[name] ||= (() => {
  const t = canvasTex(size, (g, s) => draw(g, s || size, rng(name.length * 977 + 13)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const TEX = {};
// 筆あと。向き ang のまわりに短い線を厚く重ねる
const strokes = (g, s, r, n, ang, spread, len, w, lo, hi) => {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, a = ang + (r() - 0.5) * spread, l = len * (0.4 + r()), v = lo + r() * (hi - lo) | 0;
    g.strokeStyle = `rgba(${v},${v},${v},0.75)`; g.lineWidth = w * (0.4 + r());
    for (const [ox, oy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
  }
};
const base = (g, s, v) => { g.fillStyle = v; g.fillRect(0, 0, s, s); };
const DRAW = {
  brush: (g, s, r) => { base(g, s, '#d2d2d2'); strokes(g, s, r, 900, 0.5, 1.4, 34, 11, 170, 255); },
  cliff: (g, s, r) => { base(g, s, '#dcdcdc'); strokes(g, s, r, 420, PI / 2, 0.3, 64, 15, 196, 246); },
  strata: (g, s, r) => { base(g, s, '#d0d0d0'); strokes(g, s, r, 260, 0, 0.14, 70, 7, 170, 240); strokes(g, s, r, 40, 0.1, 0.3, 30, 2, 236, 255); },
  soil: (g, s, r) => { base(g, s, '#c8c8c8'); strokes(g, s, r, 900, 0, 6.3, 9, 9, 165, 245); },
  scale: (g, s, r) => {
    base(g, s, '#b4b4b4');
    for (let y = 0; y < 17; y++) for (let x = 0; x < 16; x++) {
      const cx = (x + (y & 1) * 0.5) * s / 16, cy = y * s / 16;
      g.fillStyle = `rgb(${[0, 0, 0].fill(165 + r() * 80 | 0)})`; g.beginPath(); g.arc(cx, cy, s / 30, 0, PI); g.fill();
      g.strokeStyle = '#777'; g.lineWidth = 3; g.stroke();
    }
    strokes(g, s, r, 160, 0, 0.6, 30, 6, 190, 255);
  },
  // 大きさのそろわない丸い敷石
  stones: (g, s, r) => {
    base(g, s, '#6e6e6e');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cx = (x + (y & 1) * 0.5 + (r() - 0.5) * 0.4) * s / 8, cy = (y + (r() - 0.5) * 0.4) * s / 8, rad = s / 16 * (0.75 + r() * 0.45), v = 170 + r() * 80 | 0;
      g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath();
      for (let k = 0; k <= 9; k++) { const a = k / 9 * TAU, q = rad * (0.85 + r() * 0.3); g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q * 1.15, cy + Math.sin(a) * q); }
      g.fill();
    }
    strokes(g, s, r, 220, 0.4, 1, 24, 5, 180, 255);
  },
  bark: (g, s, r) => { base(g, s, '#b8b8b8'); strokes(g, s, r, 520, 0, 0.18, 90, 8, 90, 255); },
  grass: (g, s, r) => { base(g, s, '#c4c4c4'); strokes(g, s, r, 1800, -PI / 2, 1.1, 20, 4, 130, 255); },
  sea: (g, s, r) => { base(g, s, '#c0c0c0'); strokes(g, s, r, 620, 0, 0.06, 70, 5, 135, 255); },
};
const tx = (n) => paintTex(n, DRAW[n]);
const MATS = {};
const std = (key, map, o = {}) => MATS[key] ||= new THREE.MeshStandardMaterial({ vertexColors: true, map: map ? tx(map) : null, bumpMap: map ? tx(map) : null, bumpScale: 1.6, roughness: 0.78, ...o });
const BIN = {
  rock: () => std('rock', 'cliff', { flatShading: true, roughness: 0.86 }),
  wet: () => std('wet', 'strata', { flatShading: true, roughness: 0.34, metalness: 0.1 }),
  soil: () => std('soil', 'soil', { flatShading: true, roughness: 0.95 }),
  dawn: () => std('dawn', 'cliff', { flatShading: true, roughness: 0.7, emissive: '#48202c' }),
  rim: () => MATS.rim ||= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  soft: () => std('soft', 'brush', { roughness: 0.7 }),
  leaf: () => std('leafb', 'grass', { roughness: 0.9, flatShading: true }),
  skin: () => std('skinb', null, { roughness: 0.6 }),
  scale: () => std('scaleb', 'scale', { roughness: 0.32, metalness: 0.25 }),
  glow: () => MATS.glow ||= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
const SKIN = {
  cape: ['cliff', { roughness: 0.42 }], whale: ['scale', { roughness: 0.3, metalness: 0.2 }], tide: ['stones', { roughness: 0.25 }], steps: ['cliff'],
  earth: ['brush'], branch: ['bark'], meadow: ['grass'], garden: ['stones'], basin: ['brush', { roughness: 0.3 }],
};
const PAL = {
  cape: ['#e8e2d2', '#8c96a0'], whale: ['#7e98a4', '#3c5662'], tide: ['#c8d4bc', '#547468'], steps: ['#eadfc0', '#b39c78'],
  earth: ['#8a5c3c', '#48402a'], branch: ['#8a6c48', '#3e4a2c'], meadow: ['#8cbc3c', '#d8c850'], garden: ['#e0d4b4', '#7c9460'], basin: ['#fbf2dc', '#d8c090'],
};

/* ---------- 形をまとめる ---------- */
let bins;
const A = new THREE.Vector3(), Bv = new THREE.Vector3(), Cv = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3();
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
const tf = (p, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(p, Q.setFromEuler(E.set(rx, ry, rz)), V3(sx, sy, sz));
const put = (bin, g, color, m, shadow = true) => {
  let q = g.index ? g.toNonIndexed() : g; if (q === g) q = g.clone();
  if (m) q.applyMatrix4(m);
  if (!q.attributes.normal) q.computeVertexNormals();
  const p = q.attributes.position, n = p.count, c = new Float32Array(n * 3), uv = new Float32Array(n * 2), fixed = typeof color !== 'function' && C.set(color);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = fixed || color(x, y, z);
    c.set([k.r, k.g, k.b], i * 3); uv.set([(x - z) / 5, (y + (x + z) * 0.35) / 5], i * 2);
  }
  q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (const name of Object.keys(q.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(name)) q.deleteAttribute(name);
  if (bin === 'rock' || bin === 'wet' || bin === 'soil' || bin === 'dawn') for (let i = 0; i + 2 < n; i += 3) {
    A.fromBufferAttribute(p, i); Bv.fromBufferAttribute(p, i + 1); Cv.fromBufferAttribute(p, i + 2);
    N.subVectors(Cv, Bv).cross(T.subVectors(A, Bv)).normalize();
    const flat = Math.abs(N.y) > 0.75; T.set(-N.z, 0, N.x).normalize();
    for (let k = 0; k < 3; k++) { A.fromBufferAttribute(p, i + k); uv.set(flat ? [A.x / 6, A.z / 6] : [A.dot(T) / 6, A.y / 6], (i + k) * 2); }
  }
  const x = p.getX(0), z = p.getZ(0), key = bin + '|' + (shadow ? 1 : 0) + '|' + Math.floor(depth(x, z) / 40);
  (bins.get(key) || bins.set(key, []).get(key)).push(q);
};
const flush = (group) => {
  for (const [key, list] of bins) {
    const [bin, shadow] = key.split('|'), m = new THREE.Mesh(mergeGeometries(list), BIN[bin]());
    m.castShadow = shadow === '1'; m.receiveShadow = true; group.add(m);
  }
  bins = new Map();
};
const bake = (fn) => { const prev = bins; bins = new Map(); const g = new THREE.Group(); fn(); flush(g); bins = prev; return g; };
const tube = (pts, r, sides = 7, seg = 20) => {
  const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, seg, 1, sides), p = g.attributes.position, rad = typeof r === 'function' ? r : () => r;
  for (let i = 0; i <= seg; i++) { const c = curve.getPointAt(i / seg), k = rad(i / seg); for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k); } }
  g.computeVertexNormals(); return g;
};
const lump = (det, amp, seed) => {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * noise(x * 2 + seed, y * 2, z * 2 - seed); p.setXYZ(i, x * k, y * k, z * k); }
  return g;
};
const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
const rockCol = (top, mid, low, band = 0.12) => { const a = col(top), b = col(mid), c = col(low); return (x, y, z) => {
  const n = noise(x * 0.45, y * 0.5, z * 0.45);
  C.copy(b).lerp(a, smooth(0, 0.7, n + (y - 3) * 0.12)).lerp(c, smooth(1.7, 0.4, y - SEA + n * 0.5));
  return C.multiplyScalar(1 + band * noise(x * 0.3, y * 2.6, z * 0.3));
}; };
const boulder = (p, s, color, seed, sy = 0.8, bin = 'rock') => put(bin, lump(s < 1.25 ? 0 : 1, 0.34, seed), color, tf(p, 0, seed * 2.4, 0, s, s * sy, s));
// 六角の柱を束ねた岩
const columns = (p, rad, h, color, seed, bin) => {
  const r = rng(seed * 53 + 3);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, q = i ? rad * (0.35 + 0.65 * Math.sqrt(i / 9)) : 0, k = h * (1 - 0.6 * q / rad) * (0.7 + r() * 0.4), w = rad * (0.3 + r() * 0.14);
    put(bin, new THREE.CylinderGeometry(w * 0.86, w, k, 6), color, tf(V3(p.x + Math.cos(a) * q, p.y + k / 2 - 0.4, p.z + Math.sin(a) * q), (r() - 0.5) * 0.12, r() * 2, (r() - 0.5) * 0.12));
  }
};

// 糸杉。枝葉のかたまりを炎の形に重ねる
const cypress = (p, h, w, seed, det = 0) => {
  const r = rng(seed * 71 + 5), n = 8 + (r() * 4 | 0), lean = (r() - 0.5) * 0.14, tw = r() * 9;
  const dark = col(['#0e2a22', '#14321f', '#0a2226', '#1a3a20'][seed & 3]), lit = col(['#6c8c3c', '#4c7c4c', '#8c8c40', '#5c7c30'][seed & 3]);
  put('soft', new THREE.CylinderGeometry(w * 0.12, w * 0.2, h * 0.3, 6), '#3a2a1c', tf(V3(p.x, p.y + h * 0.1, p.z)), false);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), q = w * (0.45 + 0.6 * Math.sin(PI * (0.12 + t * 0.72))) * (1 - 0.72 * t * t) * (0.82 + r() * 0.36);
    for (let k = 0; k < (i < n - 2 ? 2 : 1); k++) {
      const a = tw + i * 2.4 + k * 3, o = q * 0.34;
      put('leaf', lump(det, 0.3, seed + i + k * 9), (x, y) => C.copy(dark).lerp(lit, clamp((x - p.x) / w * 0.5 + 0.12 + noise(x * 3, y * 3, 0) * 0.3)),
        tf(V3(p.x + Math.cos(a) * o + lean * t * h, p.y + h * (0.16 + 0.8 * t), p.z + Math.sin(a) * o), 0, a, lean, q * (det ? 0.82 : 0.95), h / n * 1.35, q * (det ? 0.82 : 0.95)), false);
    }
  }
};

// 道の下をひとつながりの岩にする
const shelf = (s, colors, spread, foot, bin = 'rock') => {
  const W = s.nu + 1, levels = [[0, -0.12], [0.3, -0.55], [0.55, -1.5], [1.25, -2.6], [1.1, -3.8], [1.8, foot]];
  for (const j of [0, s.nv]) {
    const pos = [], rows = [];
    for (let i = 0; i <= s.nu; i++) {
      const e = s.pts[j * W + i], m = s.pts[(s.nv >> 1) * W + i], dx = e[0] - m[0], dz = e[2] - m[2], l = Math.hypot(dx, dz) || 1;
      rows.push(levels.map(([o, dy], k) => {
        const y = k === levels.length - 1 ? foot : Math.max(foot, e[1] + dy), bump = k ? noise(e[0] * 1.6 + k * 2.1, y * 1.9, e[2] * 1.6) * 0.55 : 0;
        const q = o * spread + bump; return [e[0] + dx / l * q, y, e[2] + dz / l * q];
      }));
    }
    for (let i = 0; i < s.nu; i++) for (let k = 0; k < levels.length - 1; k++) {
      const a = rows[i][k], b = rows[i + 1][k], c = rows[i + 1][k + 1], d = rows[i][k + 1];
      for (const t of j ? [a, d, c, a, c, b] : [a, c, d, a, b, c]) pos.push(...t);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    put(bin, g, colors);
    for (let i = 1; i < s.nu; i += 3) { const p = rows[i][1 + (i % 3)]; boulder(V3(p[0], p[1] - 0.2, p[2]), 0.3 + 0.25 * Math.abs(noise(i, p[1], 1)), colors, i, 1, bin); }
  }
};

// 谷の両側にそびえる岩壁。side は -1 が左、1 が右。表、頂、裏を一続きにして両端を閉じる
const cliff = (side, d0, d1, l0, height, colors, seed, trees = 1, bin = 'rock') => {
  const nu = Math.round((d1 - d0) * 1.2), front = 11, P = [], pos = [];
  for (let i = 0; i <= nu; i++) {
    const t = i / nu, d = mix(d0, d1, t), end = Math.min(1, 0.25 + Math.sin(PI * t) * 2.4), top = height * end * (0.76 + 0.26 * noise(d * 0.23 + seed, 0, seed) + 0.34 * Math.abs(noise(d * 0.8 + seed * 2, 1, seed)));
    const row = [], push = (l, v) => row.push(at(side * l, SEA - 0.9 + v * top, d));
    // 木のない低い岸は、波がけずった段々の岩だな
    if (!trees) for (let k = 0; k < 6; k++) {
      const wob = noise(d * 0.9 + k * 3.1, k, seed) * 1.1, l = l0 - 1.6 + k * 0.7 + wob + (1 - end) * 3, v = 0.22 + k * 0.16 + noise(d * 0.35, k * 2, seed) * 0.08;
      push(l, v - 0.2); push(l - 0.12, v);
      if (i) { const q = P[i - 1][k * 2 + 1], w = row[row.length - 1]; if (noise(i * 2.3, k * 3, seed) > 0.22) put('glow', tube([q.clone().lerp(w, 0.15), q.clone().lerp(w, 0.3 + 0.5 * Math.abs(noise(i, k, 3)))], 0.022, 3, 1), k < 3 ? '#6890c0' : '#9080a8'); }
    } else for (let j = 0; j <= front; j++) {
      const v = j / front, ridge = Math.abs(noise(d * 0.6 + seed, v * 1.6, seed * 3)) * 2 + noise(d * 1.7, v * 7, seed) * 0.4;
      push(l0 - (j ? ridge : ridge + 0.8) + v * v * 2.4 + (1 - end) * 3, v);
    }
    push(l0 + 5, trees ? 1.04 : 1.14); push(l0 + 7.5, 0.82 + 0.1 * noise(d, 1, seed)); push(l0 + 9.5, 0.5); push(l0 + 10.5, 0);
    P.push(row);
  }
  const tri = (a, b, c) => { for (const q of side > 0 ? [a, c, b] : [a, b, c]) pos.push(q.x, q.y, q.z); };
  const m = P[0].length;
  for (let i = 0; i < nu; i++) for (let j = 0; j < m - 1; j++) { const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1]; tri(a, b, c); tri(a, c, d); }
  for (let j = 1; j < m - 1; j++) { tri(P[0][0], P[0][j], P[0][j + 1]); tri(P[nu][0], P[nu][j + 1], P[nu][j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  put(bin, g, colors, null, false);
  const r = rng(seed * 31);
  for (let i = 0; i < trees * (d1 - d0) / 2.4; i++) {
    const d = d0 + 2 + r() * (d1 - d0 - 4), y = SEA - 0.9 + height * (0.82 + 0.28 * noise(d * 0.23 + seed, 0, seed)), l = side * (l0 + 3.6 + r() * 4);
    cypress(at(l, y - 0.6, d), 2.6 + r() * 3.4, 0.55 + r() * 0.35, seed + i);
  }
  for (let i = 0; i < 9; i++) boulder(at(side * (l0 - 0.6 + r()), SEA - 0.2 + r() * 0.5, d0 + r() * (d1 - d0)), 0.6 + r() * 1.1, colors, seed + i, 0.8, bin);
};

// 入り江の一枚岩の壁。深い割れ目と洞、苔と蔦
const wall = (side, d0, d1, l0, height, colors, seed) => {
  const r = rng(seed * 47), nu = Math.round((d1 - d0) * 2.2), front = 9, P = [], pos = [];
  const cracks = [0.2, 0.47, 0.73].map((t) => mix(d0, d1, t + (r() - 0.5) * 0.1));
  const top = (d) => height * Math.min(1, 0.3 + Math.sin(PI * clamp((d - d0) / (d1 - d0))) * 3) * (0.9 + 0.12 * noise(d * 0.16 + seed, 0, seed));
  const face = (d, v) => {
    let l = l0 + v * v * 1.6 - 0.7 * noise(d * 0.2 + seed, v * 0.9, seed) - (v ? 0 : 0.8);
    for (const c of cracks) l += 2.4 * Math.max(0, 1 - Math.abs(d - c - v * 1.6 + 0.8) / 0.9);
    return l;
  };
  const point = (d, v, off = 0) => at(side * (face(d, v) - off), SEA - 0.9 + v * top(d), d);
  for (let i = 0; i <= nu; i++) {
    const d = mix(d0, d1, i / nu), row = [];
    for (let j = 0; j <= front; j++) row.push(point(d, j / front));
    for (const [dl, v] of [[4, 1.03], [7, 0.86], [10, 0]]) row.push(at(side * (l0 + dl), SEA - 0.9 + v * top(d), d));
    P.push(row);
  }
  const tri = (a, b, c) => { for (const q of side > 0 ? [a, c, b] : [a, b, c]) pos.push(q.x, q.y, q.z); };
  const m = P[0].length;
  for (let i = 0; i < nu; i++) for (let j = 0; j < m - 1; j++) { const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1]; tri(a, b, c); tri(a, c, d); }
  for (let j = 1; j < m - 1; j++) { tri(P[0][0], P[0][j], P[0][j + 1]); tri(P[nu][0], P[nu][j + 1], P[nu][j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  put('rock', g, colors, null, false);
  // 洞
  for (const [t, v, w, h] of [[0.34, 0.3, 1.5, 2.2], [0.6, 0.56, 1, 1.4], [0.86, 0.24, 1.2, 1.7]]) {
    const d = mix(d0, d1, t);
    put('glow', ball(1, 14, 10), (x, y) => C.set('#1c160e').lerp(col('#5c4c30'), clamp(0.5 - (y - (SEA - 0.9 + v * top(d))) / h)), tf(point(d, v, -0.05), 0, PI / 4, 0, 0.5, h, w), false);
    for (let k = 0; k <= 8; k++) { const a = k / 8 * PI; boulder(point(d - Math.cos(a) * w * 1.05, v + Math.sin(a) * h * 1.02 / top(d), 0.1), 0.36, colors, k, 0.7); }
  }
  // 苔の棚と、垂れる蔦
  for (let i = 0; i < 26; i++) { const d = mix(d0 + 2, d1 - 2, r()), v = 0.12 + r() * 0.9; put('leaf', lump(1, 0.45, i), i % 3 ? '#5c7c2c' : '#8c9c38', tf(point(d, v, 0.02), 0, PI / 4, 0, 0.2, 0.3 + r() * 0.8, 0.5 + r() * 0.9), false); }
  for (let i = 0; i < 20; i++) {
    const d = mix(d0 + 2, d1 - 2, (i + r()) / 20), v0 = 0.95 - r() * 0.2, len = 0.2 + r() * 0.45, pts = [...Array(6)].map((_, k) => point(d + 0.3 * Math.sin(k * 1.7 + i), v0 - len * k / 5, 0.22));
    put('leaf', tube(pts, 0.04, 3, 10), '#3c4c1c', null, false);
    for (let k = 0; k < 20; k++) { const q = pts[Math.min(5, k >> 2)].clone().lerp(pts[Math.min(5, (k >> 2) + 1)], (k % 4) / 4); put('leaf', new THREE.OctahedronGeometry(0.2), ['#3c6424', '#587c2c', '#2c4c20'][k % 3], tf(q, r() - 0.5, PI / 4 + (r() - 0.5), r() * 3, 0.4, 1, 0.7), false); }
  }
  for (let i = 0; i < 4; i++) { const d = mix(d0 + 3, d1 - 3, r()); cypress(at(side * (l0 + 3 + r() * 3), SEA - 1.6 + top(d), d), 2.6 + r() * 3, 0.5 + r() * 0.35, seed + i); }
};
// 朝日の前に立つ糸杉。細かな葉の房を重ね、輪郭の房が金色に光る
const grand = (p, h, w, seed) => {
  const r = rng(seed * 97 + 11), count = Math.round((110 + h * 8) * 2.3);
  put('soft', new THREE.CylinderGeometry(w * 0.12, w * 0.24, h * 0.3, 7), '#2c2014', tf(V3(p.x, p.y + h * 0.1, p.z)), false);
  const width = (t) => w * (0.5 + 0.55 * Math.sin(PI * (0.1 + t * 0.7))) * (1 - 0.8 * t * t * t);
  for (let i = 0; i < 9; i++) { const t = i / 9, q = width(t) * 0.7; put('leaf', lump(0, 0.3, seed + i), '#0c2016', tf(V3(p.x, p.y + h * (0.16 + 0.78 * t), p.z), 0, i, 0, q, h / 12, q), false); }
  for (let i = 0; i < count; i++) {
    const t = (i + r()) / count, a = i * 2.4, q = width(t) * (0.72 + r() * 0.4), y = p.y + h * (0.13 + 0.86 * t), c = V3(p.x + Math.cos(a) * q, y, p.z + Math.sin(a) * q);
    const lateral = Math.abs(Math.cos(a) - Math.sin(a)) * K, s = 0.15 + width(t) * 0.12;
    put('leaf', new THREE.OctahedronGeometry(1), ['#102a1a', '#1c3c20', '#2c4c24', '#163422'][i & 3], tf(c, (r() - 0.5) * 0.9, -a + r(), (r() - 0.5) * 0.9, s * 1.2, s * 2.4, s * 1.2), false);
    if (lateral > 0.86 && i % 2) for (let k = 0; k < 3; k++) { const o = s * (0.75 + r() * 0.35); put('rim', new THREE.OctahedronGeometry(s * (0.1 + r() * 0.12)), k & 1 ? '#c89040' : '#f4cc70', tf(V3(c.x + Math.cos(a) * o, y + (r() - 0.4) * s * 2.6, c.z + Math.sin(a) * o), r(), -a, r() - 0.5, 0.6, 1.7, 0.6), false); }
  }
};

/* ---------- 生きもの ---------- */
// 子どものトリトン。腰から下は魚で、海草の胴着を着る
const triton = (hair) => bake(() => {
  put('scale', tube([V3(0, 0.3, 0), V3(0, -0.15, 0.1), V3(0.1, -0.3, -0.5), V3(0.45, -0.05, -0.95), V3(0.6, 0.45, -1.05)], (t) => 0.27 * (1 - 0.75 * t), 9, 22), '#4aa090');
  for (const s of [-1, 1]) put('scale', ball(0.22, 8, 6), '#72c4ae', tf(V3(0.6 + s * 0.17, 0.66, -1.05), 0, 0, -s * 0.8, 0.45, 1.3, 0.14));
  put('soft', new THREE.CylinderGeometry(0.17, 0.27, 0.5, 9), '#4c7a3a', tf(V3(0, 0.52, 0)));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; put('soft', ball(0.09, 6, 4), i % 2 ? '#6a9440' : '#38642e', tf(V3(Math.cos(a) * 0.24, 0.3, Math.sin(a) * 0.24), 0, -a, 0, 0.55, 2, 1)); }
  put('skin', ball(0.22, 12, 10), '#e8b894', tf(V3(0, 0.98, 0)));
  put('soft', lump(2, 0.18, 3), hair, tf(V3(0, 1.07, -0.05), 0, 0, 0, 0.26, 0.2, 0.26));
  for (const s of [-1, 1]) put('skin', ball(0.028, 6, 4), '#1c2420', tf(V3(s * 0.075, 1.0, 0.205)));
  put('skin', tube([V3(-0.15, 0.68, 0), V3(-0.34, 0.45, 0.14), V3(-0.24, 0.36, 0.34)], 0.055, 6, 8), '#e8b894');
  put('skin', tube([V3(0.15, 0.68, 0), V3(0.4, 0.78, 0.08), V3(0.46, 1.1, 0.1)], 0.055, 6, 8), '#e8b894');
});
// うろこの尾を持つ海の馬。背の上が乗り台になる
const seahorse = (hw) => bake(() => {
  const body = '#7cc0b4', belly = '#f0ecd0', mane = '#f4d488';
  put('scale', new THREE.CylinderGeometry(hw * 1.08, hw * 0.8, 0.5, 20), body, tf(V3(0, -0.28, 0)));
  put('soft', new THREE.TorusGeometry(hw * 1.08, 0.09, 7, 28), mane, tf(V3(0, -0.05, 0), PI / 2));
  // f は画面の左への長さ、y は高さ、c は手前への長さ
  const n = (f, y, c = 0) => V3((-f + c) * K, y, (f + c) * K);
  put('scale', tube([n(0.7, -0.6), n(1.7, -0.2), n(1.85, 0.8), n(1.75, 1.65)], (t) => 0.6 - 0.32 * t, 11, 18), body);
  put('scale', tube([n(1.55, 1.75), n(2.15, 1.85), n(2.75, 1.3)], (t) => 0.38 - 0.19 * t, 11, 12), body);
  put('skin', ball(0.2, 10, 8), belly, tf(n(2.76, 1.29)));
  put('skin', ball(0.19, 12, 10), '#fffaf0', tf(n(2.04, 1.93, 0.25)));
  put('glow', ball(0.12, 10, 8), '#0c181c', tf(n(2.09, 1.93, 0.37)));
  put('glow', ball(0.04, 6, 4), '#ffffff', tf(n(2.13, 1.98, 0.47)));
  put('soft', tube([n(1.84, 2.08, 0.34), n(2.08, 2.17, 0.4), n(2.3, 2.02, 0.36)], 0.045, 5, 8), belly);
  put('glow', ball(0.045, 6, 4), '#1c3430', tf(n(2.82, 1.38, 0.17)));
  put('soft', tube([n(2.8, 1.18, 0.16), n(2.55, 1.2, 0.24), n(2.38, 1.3, 0.24)], 0.028, 4, 8), '#2c5c54');
  for (const c of [-1, 1]) {
    put('scale', new THREE.ConeGeometry(0.13, 0.5, 7), belly, tf(n(1.6, 2.22, c * 0.16), -c * 0.12, 0, -c * 0.12));
    put('scale', tube([n(1.0, -0.35, c * 0.7), n(1.8, -0.05, c * 0.8), n(2.25, -0.75, c * 0.8)], (t) => 0.22 - 0.1 * t, 7, 12), body);
    put('soft', ball(0.3, 8, 6), belly, tf(n(2.3, -0.8, c * 0.8), 0, PI / 4, 0, 1, 0.32, 0.8));
  }
  for (let i = 0; i < 12; i++) { const t = i / 11; put('soft', ball(0.24, 7, 5), i % 2 ? mane : '#e8a860', tf(n(1.0 + 0.5 * t, 0.15 + 2.0 * t, Math.sin(i * 2) * 0.1), 0, PI / 4, -0.6, 1.3 - 0.35 * t, 0.55, 0.35)); }
  put('scale', tube([n(-0.7, -0.45), n(-1.6, -0.7), n(-2.5, -0.2), n(-2.8, 0.8), n(-2.3, 1.3), n(-1.9, 0.95), n(-2.15, 0.75)], (t) => 0.55 * (1 - 0.8 * t), 10, 36), body);
  for (const c of [-1, 1]) put('soft', ball(0.45, 9, 7), '#b8e0c8', tf(n(-2.05 + c * 0.2, 0.72 - c * 0.05), 0, PI / 4, c * 0.7, 0.34, 1.2, 0.2));
});
// 昼寝する牧神の子。ヤギの足と小さな角、腹の上に葦笛
const faun = () => bake(() => {
  const skin = '#e2a878', fur = '#8a5630';
  put('skin', tube([V3(-0.55, 0.42, 0), V3(-0.1, 0.34, 0), V3(0.2, 0.3, 0)], (t) => 0.27 - 0.05 * t, 10, 8), skin);
  put('soft', lump(2, 0.14, 5), fur, tf(V3(0.32, 0.29, 0), 0, 0, 0, 0.36, 0.3, 0.33));
  for (const s of [-1, 1]) {
    put('soft', tube([V3(0.4, 0.3, s * 0.15), V3(0.82, 0.62 + s * 0.06, s * 0.3), V3(1.1, 0.34, s * 0.32), V3(1.34, 0.12, s * 0.3)], (t) => 0.17 - 0.1 * t, 8, 16), fur);
    put('skin', new THREE.CylinderGeometry(0.07, 0.1, 0.15, 8), '#2c2018', tf(V3(1.4, 0.1, s * 0.3), 0, 0, 1.2));
    put('skin', new THREE.ConeGeometry(0.06, 0.24, 7), '#f0e0b8', tf(V3(-1.06, 0.82, s * 0.16), s * 0.4, 0, 0.7));
    put('skin', new THREE.ConeGeometry(0.07, 0.26, 7), skin, tf(V3(-0.86, 0.62, s * 0.34), s * 1.45, 0, 0));
    put('skin', tube([V3(-0.4, 0.52, s * 0.24), V3(-0.2, 0.5, s * 0.42), V3(-0.02, 0.62, s * 0.12)], 0.07, 6, 8), skin);
    put('skin', new THREE.TorusGeometry(0.06, 0.012, 5, 10, PI), '#3a241c', tf(V3(-0.82, 0.83, s * 0.11), -PI / 2, 0, PI / 2 + PI));
  }
  put('skin', ball(0.3, 16, 12), skin, tf(V3(-0.82, 0.58, 0)));
  for (let i = 0; i < 16; i++) put('soft', lump(1, 0.2, i), i % 2 ? '#8a4a24' : '#a86030', tf(V3(-0.98 - 0.14 * Math.sin(i), 0.66 + 0.2 * Math.abs(Math.sin(i * 1.7)), 0.26 * Math.cos(i * 2.3)), 0, 0, 0, 0.13));
  for (let i = 0; i < 6; i++) put('soft', new THREE.CylinderGeometry(0.035, 0.035, 0.46 - i * 0.05, 7), '#e4c070', tf(V3(-0.02, 0.68, -0.18 + i * 0.075), 0, 0, PI / 2 + 0.15));
  put('soft', new THREE.BoxGeometry(0.06, 0.05, 0.48), '#8a4a30', tf(V3(-0.02, 0.72, 0)));
});

/* ---------- 空 ---------- */
// 進むにつれて 夜明け前 → 鉛の海 → 入り江 → 林 → 春 → 朝
const KEY = [
  { d: 4, sky: ['#0c1a30', '#48648c', '#f4b8a0'], sun: '#c8c4e0', i: 1.7, hs: '#90a8d8', hg: '#3c4858', h: 1.15, haze: '#1a2c42', far: 32, sea: '#34506a', bloom: 0.3, cam: [0.44, 2.0, 36] },
  { d: 30, sky: ['#0c1c48', '#2c5c8c', '#b8c0c8'], sun: '#dce8ff', i: 2.3, hs: '#a8c8f0', hg: '#1c3c48', h: 1.25, haze: '#2c4c6c', far: 62, sea: '#2c5c6c', bloom: 0.2, cam: [0.62, 1.0, 33] },
  { d: 57, sky: ['#1c5078', '#80b0c4', '#f4e8d0'], sun: '#fff6ee', i: 2.8, hs: '#8cc4e0', hg: '#1c4448', h: 1.15, haze: '#5c90a0', far: 75, sea: '#1c6468', bloom: 0.25, cam: [0.22, 4.4, 43] },
  { d: 80, sky: ['#041418', '#14403c', '#88b890'], sun: '#d0f0c0', i: 2.1, hs: '#2c7080', hg: '#0c140c', h: 0.7, haze: '#0a2c30', far: 40, sea: '#0c3430', bloom: 0.34, cam: [0.46, 2.3, 36] },
  { d: 101, sky: ['#4890d8', '#a8d8f0', '#fff0c8'], sun: '#fffae0', i: 3.6, hs: '#d8ecff', hg: '#a0b850', h: 1.45, haze: '#c0dcd8', far: 80, sea: '#4898ac', bloom: 0.18, cam: [0.78, 0.5, 32] },
  { d: 124, sky: ['#30406c', '#9888a8', '#ffc8a0'], sun: '#ffc0a0', i: 2.4, hs: '#a8a8e0', hg: '#4a3c48', h: 1.15, haze: '#7c7894', far: 80, sea: '#4a5a80', bloom: 0.3, cam: [0.48, 1.8, 36] },
  // 締め。朝日が差して海が金と青になる
  { d: 0, sky: ['#3478c8', '#ffc478', '#fff0c0'], sun: '#ffc860', i: 4.2, hs: '#b0d0ff', hg: '#a87830', h: 1.1, haze: '#e8b470', far: 140, sea: '#4a8cd0', bloom: 0.34, cam: [0.17, 3.6, 46] },
];
const LAST = KEY.length - 1;
// n は KEY の番号（小数は間）
const pick = (n, k) => { const i = clamp(Math.floor(n), 0, LAST - 1), t = clamp(n - i); return [KEY[i][k], KEY[i + 1][k], t]; };
const mixCol = (out, n, k, j) => { const [a, b, t] = pick(n, k); return out.set(j === undefined ? a : a[j]).lerp(C.set(j === undefined ? b : b[j]), t); };
const num = (n, k, j) => { const [a, b, t] = pick(n, k); return j === undefined ? mix(a, b, t) : mix(a[j], b[j], t); };
const paintSky = (g, W, H, n) => {
  const r = rng(91), c = [0, 1, 2].map((j) => mixCol(new THREE.Color(), n, 'sky', j));
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#' + c[0].getHexString()); q.addColorStop(0.22, '#' + c[1].getHexString()); q.addColorStop(0.42, '#' + c[2].getHexString()); q.addColorStop(1, '#' + c[1].getHexString());
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.lineCap = 'round';
  const t = new THREE.Color();
  for (let i = 0; i < 1700; i++) {
    const y = r() ** 1.5 * H * 0.75, x = r() * W, v = y / H;
    t.copy(v < 0.22 ? c[0] : c[1]).lerp(v < 0.22 ? c[1] : c[2], clamp(v < 0.22 ? v / 0.22 : (v - 0.22) / 0.2)).offsetHSL((r() - 0.5) * 0.05, (r() - 0.5) * 0.12, (r() - 0.5) * 0.16);
    g.strokeStyle = `rgba(${t.clone().convertLinearToSRGB().toArray().map((k) => clamp(k) * 255 | 0)},0.6)`; g.lineWidth = 5 + r() * 16;
    const l = 30 + r() * 110, bend = Math.sin(x * 0.006 + y * 0.02) * 18; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + bend * 0.4, x + l, y + (r() - 0.5) * 12); g.stroke();
  }
  // 低い雲の下側に光が当たる
  for (let i = 0; i < 46; i++) {
    const x = r() * W, y = H * (0.1 + r() * 0.24), rad = 50 + r() * 130, k = g.createRadialGradient(x, y, 0, x, y, rad);
    t.copy(c[2]).offsetHSL(0, 0, 0.06).convertLinearToSRGB(); const rgb = t.toArray().map((v) => clamp(v) * 255 | 0);
    k.addColorStop(0, `rgba(${rgb},0.32)`); k.addColorStop(1, `rgba(${rgb},0)`);
    g.save(); g.translate(x, y); g.scale(1, 0.24); g.translate(-x, -y); g.fillStyle = k; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore();
  }
};

/* ---------- 組み立て ---------- */
let S = null, HORSE = null;
function build(kit) {
  const { group, anim, lv, world } = kit;
  bins = new Map();
  const r = rng(2031);
  S = { n: 0, painted: -9, cam: 0, dawn: 0, ride: 0, water: SEA, base: 0, set: -1, play: 0, yaw: 0 };
  const skins = {}; for (const s of lv.sheets) skins[s.skin] = s;

  const night = rockCol('#8894b4', '#46507a', '#181c2e', 0.2), basalt = rockCol('#8ca0a8', '#3c5058', '#0c241c'), ivory = rockCol('#ffeec4', '#e4c088', '#5c5030', 0.08),
    soil = rockCol('#8c6034', '#54381e', '#201a10', 0.2), turf = rockCol('#b4d058', '#6c9c38', '#34542c'), pink = rockCol('#ffd0b4', '#dc9490', '#5c4470', 0.14);
  shelf(skins.cape, night, 1.15, -0.6, 'wet');
  shelf(skins.tide, basalt, 0.8, -2.4, 'wet');
  shelf(skins.steps, ivory, 1.3, -0.6);
  shelf(skins.earth, soil, 1.7, -0.6, 'soil');
  shelf(skins.meadow, turf, 1.8, -0.6, 'soil');
  shelf(skins.garden, pink, 1.5, -0.6, 'dawn');
  // 水盤を支える桃色の岩柱と、低い縁石
  const end = at(-1, 9.7, 128.4);
  put('dawn', new THREE.CylinderGeometry(3.1, 3.9, 9.4, 11, 4), pink, tf(V3(end.x, 4.7, end.z)));
  for (let i = 0; i < 17; i++) { const a = i / 17 * TAU, h = 7 + 2.6 * Math.abs(noise(i, 2, 5)), q = 3.3 + 0.5 * noise(i * 2, 0, 1); put('dawn', new THREE.CylinderGeometry(0.42, 0.95, h, 5), pink, tf(V3(end.x + Math.cos(a) * q, h / 2 - 0.2, end.z + Math.sin(a) * q), -Math.sin(a) * 0.07, a, Math.cos(a) * 0.07)); }
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; put('dawn', lump(1, 0.3, i), pink, tf(V3(end.x + Math.cos(a) * 3.32, 9.9, end.z + Math.sin(a) * 3.32), 0, -a, 0, 0.24, 0.16 + 0.08 * Math.abs(noise(i, 1, 1)), 0.34)); }

  // 1 岬。波にけずられた黒い岩だな
  cliff(-1, -9, 19, 4.6, 3.6, night, 5, 0, 'wet');
  cliff(1, -9, 16, 5, 3, night, 12, 0, 'wet');
  // 2 海に立つ柱の岩
  for (const [l, d, w, h] of [[-13, 22, 1.8, 7], [-10.5, 27, 1.2, 4], [12, 30, 1.7, 6], [15, 40, 2.4, 9], [-16, 45, 2.8, 8], [10, 20, 1.1, 2.6]]) columns(at(l, SEA, d), w, h, basalt, d, 'wet');

  // 3 入り江の岩壁と船着き場
  wall(-1, 47, 75, 7.4, 15, ivory, 3);
  wall(1, 50, 76, 7.6, 12, ivory, 8);
  for (let k = 0; k < 9; k++) put('rock', new THREE.BoxGeometry(2.4 - k * 0.08, 0.34, 1), ivory, tf(at(-6.3 + k * 0.05, SEA + 0.25 + k * 0.62, 58 + k * 0.82), 0, PI / 4));
  for (let k = 0; k < 3; k++) {
    put('rock', new THREE.BoxGeometry(2.6, 0.5, 1.7), ivory, tf(at(4.6, SEA + 0.15, 55.5 + k * 1.8), 0, PI / 4));
    put('soft', new THREE.TorusGeometry(0.22, 0.06, 7, 16), '#b88c48', tf(at(3.7, SEA + 0.55, 55.5 + k * 1.8), PI / 2));
    put('rock', new THREE.CylinderGeometry(0.2, 0.28, 1.1, 8), ivory, tf(at(5.6, SEA + 0.8, 55.5 + k * 1.8)));
  }

  // 4 林。道の両わきに、1 本ずつ形の違う糸杉
  for (let i = 0; i < 70; i++) {
    const d = 71 + r() * 24, side = i & 1 ? -1 : 1, l = side * (4.6 + r() ** 1.5 * 10), y = Math.max(SEA, 5 - (Math.abs(l) - 4) * 0.5);
    if (d > 85 && d < 93 && Math.abs(l) < 6) continue;
    cypress(at(l, y - 0.4, d), 4 + r() * 6, 0.6 + r() * 0.45, i, Math.abs(l) < 6.2 ? 1 : 0);
  }
  // 林の下の地面
  for (let i = 0; i < 70; i++) { const d = 72 + r() * 24, side = i & 1 ? -1 : 1, l = side * (4.5 + r() * 8), y = Math.max(SEA - 0.4, 3.4 - (Math.abs(l) - 4) * 0.55); boulder(at(l, y - 0.3, d), 1.3 + r() * 1.6, soil, i, 0.55, 'soil');
    for (let k = 0; k < 7; k++) put('leaf', new THREE.OctahedronGeometry(0.16), ['#b8742c', '#8c4820', '#c89c38', '#5c6428'][(i + k) % 4], tf(at(l + r() * 2 - 1, y + 0.55, d + r() * 2 - 1), 0, r() * 3, 0, 1, 0.18, 0.7), false); }
  // 道の下へはう根
  for (const name of ['earth']) { const q = skins[name], W = q.nu + 1;
    for (let k = 0; k < 22; k++) { const i = Math.round((k + 0.5) / 22 * q.nu), j = k & 1 ? q.nv : 0, e = q.pts[j * W + i], m = q.pts[(q.nv >> 1) * W + i], out = V3(e[0] - m[0], 0, e[2] - m[2]).normalize(), top = V3(e[0], e[1] - 0.25, e[2]);
      const pts = [top, ...[0.6, 1.3, 1.9, 2.6].map((o, n) => top.clone().addScaledVector(out, o + 0.15).add(V3(0.3 * Math.sin(n * 2 + k), -0.5 - n * (0.8 + 0.2 * Math.sin(k)), 0.3 * Math.cos(n + k))))];
      put('soft', tube(pts, (t) => 0.2 * (1 - 0.8 * t), 5, 14), k % 3 ? '#6c4a2c' : '#8c6840'); } }
  // 谷に架かる大枝の根もとと小枝
  { const s = skins.branch, W = s.nu + 1;
    for (const j of [0, s.nv]) put('soft', tube([...Array(10)].map((_, k) => { const p = s.pts[j * W + Math.round(k / 9 * s.nu)]; return V3(p[0], p[1] - 0.22, p[2]); }), 0.26, 7, 30), '#5c4630');
    for (let k = 0; k < 16; k++) { const i = Math.round((k + 0.5) / 16 * s.nu), p = s.pts[(k & 1 ? s.nv : 0) * W + i], m = s.pts[(s.nv >> 1) * W + i];
      put('leaf', lump(1, 0.45, k), k % 3 ? '#1c4428' : '#38602c', tf(V3(p[0] * 1.6 - m[0] * 0.6, p[1] - 0.6, p[2] * 1.6 - m[2] * 0.6), 0, k, 0.3, 0.75, 0.4, 0.75)); } }

  // 5 春の草地。花は色ごとにまとめる
  const flower = (p, s, color) => {
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; put('skin', new THREE.OctahedronGeometry(s * 1.1), color, tf(V3(p.x + Math.cos(a) * s, p.y, p.z + Math.sin(a) * s), 0, -a, 0, 1, 0.45, 0.7), false); }
    put('skin', new THREE.OctahedronGeometry(s * 0.6), '#ffd040', tf(V3(p.x, p.y + s * 0.3, p.z)), false);
  };
  const HUE = ['#ff6a8c', '#fff4e8', '#ffb428', '#b47cf0', '#ff7040', '#ffe058'];
  const carpet = (name, count, out, sc) => {
    const s = skins[name], W = s.nu + 1;
    for (let i = 0; i < count; i++) {
      const u = r() * s.nu | 0, j = r() < 0.5 ? 0 : s.nv, e = s.pts[j * W + u], m = s.pts[(s.nv >> 1) * W + u], k = 0.9 + r() * out, c = HUE[(r() * HUE.length) | 0];
      const x = m[0] + (e[0] - m[0]) * k, z = m[2] + (e[2] - m[2]) * k, y = e[1] - Math.max(0, k - 1) * 0.75 + 0.05;
      flower(V3(x, y, z), sc * (0.6 + r() * 0.7), c);
      if (i % 3 === 0) put('leaf', lump(0, 0.5, i), r() < 0.5 ? '#6ca838' : '#a4c440', tf(V3(x, y - 0.15, z), 0, i, 0, 0.3, 0.2, 0.3), false);
    }
  };
  carpet('meadow', 420, 1.1, 0.12);
  carpet('garden', 120, 0.7, 0.09);
  for (let i = 0; i < 46; i++) { const d = 94 + r() * 16, side = i & 1 ? -1 : 1, l = side * (4.4 + r() * 5), s = 1.2 + r() * 1.4; put('soft', lump(1, 0.14, i), turf, tf(at(l, 4.6 - (Math.abs(l) - 4) * 0.4, d), 0, i, 0, s, s * 0.8, s)); }
  for (let i = 0; i < 260; i++) { const d = 94 + r() * 15, side = i & 1 ? -1 : 1, l = side * (3.6 + r() * 4.5); flower(at(l, 6 - (Math.abs(l) - 4) * 0.35 + r() * 0.3, d), 0.13 + r() * 0.12, HUE[i % 6]); }
  // 泉と牧神の子
  const spring = at(-4.6, 6.2, 101);
  put('rock', new THREE.CylinderGeometry(1.5, 1.2, 1.4, 16), ivory, tf(V3(spring.x, spring.y - 0.6, spring.z)));
  put('soft', new THREE.TorusGeometry(1.4, 0.2, 8, 30), '#f0e4c0', tf(V3(spring.x, spring.y + 0.14, spring.z), PI / 2));
  put('glow', new THREE.CircleGeometry(1.3, 30), '#7cd8e0', tf(V3(spring.x, spring.y + 0.16, spring.z), -PI / 2), false);
  const bed = at(3.9, 6.25, 99.5);
  put('leaf', lump(2, 0.2, 2), '#7cb034', tf(V3(bed.x, bed.y - 0.55, bed.z), 0, 0, 0, 2.1, 0.75, 2.1));
  const f = faun(); f.position.set(bed.x, bed.y + 0.1, bed.z); f.rotation.y = 0.65; f.scale.setScalar(1.45); group.add(f);
  for (let i = 0; i < 60; i++) { const a = r() * TAU, q = 1.6 + r(); flower(V3(bed.x + Math.cos(a) * q, bed.y - 0.1, bed.z + Math.sin(a) * q), 0.12, HUE[i % 6]); }

  // 6 眠る庭と、島のいただき
  for (let i = 0; i < 46; i++) {
    const a = r() * TAU, q = 5 + r() * 6, x = end.x + Math.cos(a) * q, z = end.z + Math.sin(a) * q, dd = depth(x, z), l = (x - z) * K + 1;
    boulder(V3(x, 6.6 - q * 0.45, z), 1.3 + r() * 1.3, pink, i, 1.3, 'dawn');
    if (Math.abs(l) > 3.6 && dd > 124) cypress(V3(x, 7.6 - q * 0.4, z), 4.5 + r() * 5, 0.7 + r() * 0.4, i + 3);
  }
  // 朝日の前に立つ 2 本
  for (const [l, y, d, h, w, seed] of [[-6.2, 6, 130.5, 23, 1.9, 1], [3.9, 6, 132, 21, 1.7, 2], [-9.6, 5, 127, 15, 1.5, 7], [7.2, 5, 128.5, 17, 1.6, 5], [-4.6, 6, 138, 13, 1.1, 9], [2.4, 6, 141, 10, 0.9, 4]]) grand(at(l, y, d), h, w, seed);
  for (const [l, d] of [[-9, 140], [6, 144], [-2, 150], [13, 134], [-17, 132]]) { for (let k = 0; k < 7; k++) boulder(at(l + r() * 7 - 3.5, SEA + r() * 2, d + r() * 6 - 3), 2.2 + r() * 2.6, pink, k + d, 1.2, 'dawn'); for (let k = 0; k < 5; k++) cypress(at(l + r() * 8 - 4, 3.5 + r() * 2.5, d + r() * 5), 4 + r() * 5, 0.8, k + d); }
  // 島の外まわり
  cliff(-1, 70, 96, 13, 6, soil, 17, 0.7, 'soil'); cliff(1, 72, 96, 13.5, 5, soil, 23, 0.7, 'soil');
  cliff(-1, 92, 118, 13, 5, turf, 19, 0.7, 'soil'); cliff(1, 92, 116, 13.5, 4.6, turf, 27, 0.7, 'soil');
  cliff(-1, 114, 130, 13, 6, pink, 29, 0.5, 'dawn'); cliff(1, 112, 128, 13.5, 5, pink, 31, 0.5, 'dawn');
  flush(group);

  /* 眠るつぼみ。朝が来ると開く */
  const petal = new THREE.InstancedMesh(ball(0.2, 7, 5), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#402020' }), 144), buds = [];
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU + r() * 0.15, q = 3.75 + (i % 2) * 0.55;
    for (let k = 0; k < 6; k++) { petal.setColorAt(buds.length, col(HUE[i % 4])); buds.push(tf(V3(end.x + Math.cos(a) * q, 9.6, end.z + Math.sin(a) * q), 0, k / 6 * TAU)); }
  }
  petal.frustumCulled = false; group.add(petal);
  const lean = new THREE.Matrix4(), leaf = tf(V3(0, 0.26, 0), 0, 0, 0, 0.75, 1.5, 0.3);
  let opened = -1;
  const bloomBuds = (k) => { if (Math.abs(k - opened) < 0.005) return; opened = k; buds.forEach((m, i) => petal.setMatrixAt(i, M4.copy(m).multiply(lean.makeRotationX(0.04 + 1.1 * k)).multiply(leaf))); petal.instanceMatrix.needsUpdate = true; };

  /* 海。波の向きはそろえる */
  const sea = new THREE.PlaneGeometry(240, 330, 60, 170); sea.rotateX(-PI / 2);
  { const p = sea.attributes.position, u = sea.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.11 * Math.sin(z * 1.5 + 0.8 * Math.sin(x * 0.23)) + 0.07 * Math.sin(z * 0.53 + x * 0.11)); u.setXY(i, x / 11, z / 11); }
    sea.computeVertexNormals(); sea.rotateY(PI / 4); sea.translate(-55 * K, 0, -55 * K); }
  const seaMap = tx('sea').clone(); seaMap.wrapS = seaMap.wrapT = THREE.RepeatWrapping; seaMap.needsUpdate = true;
  S.sea = new THREE.MeshStandardMaterial({ color: '#34506a', map: seaMap, bumpMap: seaMap, bumpScale: 4, roughness: 0.24, metalness: 0.35 });
  const water = new THREE.Mesh(sea, S.sea); water.position.y = SEA; water.receiveShadow = true; group.add(water);
  anim.push((t) => { seaMap.offset.y = -t * 0.035; S.water = mix(SEA, (HORSE?.py ?? SEA) - 0.72, S.ride); water.position.y = S.water + 0.05 * Math.sin(t * 0.9); });

  // 海の中に透ける光
  const spot = canvasTex(128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, map: spot, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const plate = new THREE.PlaneGeometry(1, 1), flats = new Map();
  const flat = (p, w, h, m, ry = PI / 4) => { const q = { p, w, h, ry, k: 1 }; (flats.get(m) || flats.set(m, []).get(m)).push(q); return q; };
  const lay = (mesh, list) => { list.forEach((q, i) => mesh.setMatrixAt(i, tf(q.p, -PI / 2, 0, q.ry, q.w * q.k, q.h, 1))); mesh.instanceMatrix.needsUpdate = true; };
  const deep = glowMat('#38d8b8', 0.14), lights = [];
  for (let i = 0; i < 46; i++) { const d = 20 + r() * 34, l = (r() - 0.5) * 24, s = 1.6 + r() * 3.4; lights.push(flat(at(l, SEA + 0.2, d), s * 2.8, s * 0.8, deep)); }
  anim.push((t) => { for (let i = 0; i < lights.length; i++) lights[i].k = 0.8 + 0.3 * Math.sin(t * 0.8 + i * 1.7); });

  // 岩に寄せる白い波
  /* 水鏡。空と、奥の糸杉を逆さに映す。絵の上が奥 */
  const mirrorTex = canvasTex(512, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#ffd8a0'); q.addColorStop(0.35, '#f4a890'); q.addColorStop(0.65, '#8890c8'); q.addColorStop(1, '#2c5890'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
    const glow = g.createRadialGradient(262, 90, 0, 262, 90, 120); glow.addColorStop(0, 'rgba(255,255,224,1)'); glow.addColorStop(0.25, 'rgba(255,232,150,0.9)'); glow.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = glow; g.fillRect(0, 0, 512, 512);
    const k = rng(77);
    for (const [x, len, w] of [[60, 440, 52], [130, 300, 30], [196, 170, 18], [352, 200, 20], [420, 390, 46], [492, 260, 34]]) {
      for (let i = 0; i < 130; i++) { const t = k(), y = t * len, half = w * (1 - t * t) * (0.6 + k() * 0.5); g.fillStyle = k() < 0.5 ? 'rgba(12,44,36,0.85)' : 'rgba(30,64,44,0.8)'; g.fillRect(x - half + (k() - 0.5) * 8 + Math.sin(y * 0.09) * 4, y, half * 2, 5 + k() * 7); }
    }
    for (let i = 0; i < 90; i++) { const y = k() * 512, x = k() * 512; g.fillStyle = `rgba(255,240,210,${0.2 + k() * 0.4})`; g.fillRect(x, y, 14 + k() * 60, 1.5 + k() * 2); }
  });
  { const g = new THREE.RingGeometry(0.001, 3.15, 56, 8), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = -p.getY(i), v = Math.hypot(x, z) / 3.2; p.setXYZ(i, end.x + x, 9.735 + 0.3 * v * v, end.z + z); u.setXY(i, 0.5 + (x - z) * K / 6.4, 0.5 - (x + z) * K / 6.4); }
    g.computeVertexNormals();
    const mirror = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: mirrorTex, side: THREE.DoubleSide, toneMapped: false }));
    mirror.userData.fx = true; group.add(mirror);
    anim.push(() => mirror.material.color.setScalar(0.42 + 0.58 * S.dawn)); }
  // 糸杉の間から水盤へ届く光の帯
  const beamTex = canvasTex(128, (g) => { const q = g.createLinearGradient(0, 0, 128, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const beam = new THREE.MeshBasicMaterial({ color: '#ffd880', map: beamTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  for (const [l, y, d, w, toL] of [[-2.2, 21, 137, 2.4, -1], [0.6, 22, 139, 1.4, -0.4], [-4.2, 20, 136, 1, -1.8]]) {
    const from = at(l, y, d), to = at(toL, 10, 128.2), axis = from.clone().sub(to), across = axis.clone().cross(V3(1, 0.1, 1)).normalize();
    const g = new THREE.PlaneGeometry(1, 1), p = g.attributes.position;
    for (let i = 0; i < 4; i++) { const far = p.getY(i) > 0, q = (far ? from : to).clone().addScaledVector(across, p.getX(i) * w * (far ? 0.5 : 1.3)); p.setXYZ(i, q.x, q.y, q.z); }
    const m = new THREE.Mesh(g, beam); m.userData.fx = true; m.frustumCulled = false; group.add(m);
  }
  anim.push((t) => { beam.opacity = 0.6 * S.dawn * (1 + 0.1 * Math.sin(t * 1.3)); });
  anim.push(() => MATS.rim?.color.setScalar(0.16 + 0.84 * S.dawn));
  // 海の馬の向こうにかかる三日月
  const moon = new THREE.Group(), crescent = new THREE.Shape();
  crescent.absarc(0, 0, 1.5, -PI / 2, PI / 2, false); crescent.bezierCurveTo(1.0, 1.0, 1.0, -1.0, 0, -1.5);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(crescent, 24), new THREE.MeshBasicMaterial({ color: '#fff4c8', toneMapped: false, fog: false })), aura = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), glowMat('#a8c8ff', 0.4));
  aura.material.fog = false; aura.position.set(0.6, 0, -0.1); face.rotation.z = -0.35; moon.add(aura, face);
  face.userData.fx = aura.userData.fx = true; moon.rotation.y = PI / 4; group.add(moon);
  anim.push((t, w) => { const d = depth(w.ball.x, w.ball.z); moon.visible = d < 40; moon.position.copy(at(-1.2 + (d - 28) * 0.02, 13.2, 88)); });

  const foam = glowMat('#c8e4e8', 0.2);
  for (let i = 0; i < 70; i++) { const d = -3 + i % 35 * 0.7, side = i < 35 ? -1 : 1, l = side * (4.1 + noise(d, i, 2) * 0.8); flat(at(l, SEA + 0.22, d), 1 + r(), 1.8 + r(), foam); }

  /* 2 大きな背と、子どものトリトン */
  const backs = [];
  for (const [l, d, sx, sz] of [[2.1, 38.3, 2.1, 3.3], [-0.6, 44.2, 2.3, 3.6]]) {
    const g = bake(() => {
      put('scale', lump(3, 0.05, d), (x, y) => C.set('#2c4a58').lerp(col('#6c8c94'), smooth(-0.2, 0.9, y)), tf(V3(0, 0, 0), 0, 0, 0, sx, 1.25, sz));
      for (const s of [-1, 1]) put('scale', ball(1, 12, 8), '#3a6070', tf(V3(s * sx * 1.05, -0.75, -0.4), 0, s * 0.5, s * -0.3, 1.1, 0.14, 0.5));
      put('scale', tube([V3(0, -0.2, sz * 0.85), V3(0.2, -0.3, sz + 0.9), V3(0.4, 0.6, sz + 1.6)], (t) => 0.55 - 0.42 * t, 9, 12), '#34525e');
      for (const s of [-1, 1]) put('scale', ball(0.6, 10, 8), '#4a7480', tf(V3(0.4 + s * 0.55, 0.85, sz + 1.7), 0, 0, s * 0.45, 1.2, 0.16, 0.6));
    });
    const p = at(l, 1.55, d); g.position.copy(p); g.rotation.y = PI / 4; group.add(g); backs.push(g);
  }
  anim.push((t) => backs.forEach((g, i) => { g.position.y = 1.5 + 0.13 * Math.sin(t * 1.5 - i * 2.4); }));
  const kids = [[-3.4, 26, '#c8742c'], [4.4, 30.5, '#3c2c20'], [-3, 39.5, '#e0a840'], [3.9, 45.5, '#a84c28']].map(([l, d, hair], i) => {
    const k = triton(hair), p = at(l, SEA - 0.05, d); k.position.copy(p); k.scale.setScalar(1.35); k.rotation.y = PI / 4 + (l < 0 ? 0.6 : -0.6); group.add(k);
    anim.push((t) => { k.position.y = S.water - 0.05 + 0.14 * Math.sin(t * 1.4 + i * 1.9); k.rotation.z = 0.08 * Math.sin(t * 1.1 + i); });
    return k;
  });
  S.kids = kids;

  // 4 林の地面に落ちる光の道。枝の影がゆれる
  const gold = glowMat('#ffe080', 0.5), stripes = [];
  { const s = skins.earth, W = s.nu + 1;
    for (let i = 3; i < s.nu; i += 4) { const p = s.pts[(s.nv >> 1) * W + i]; stripes.push(flat(V3(p[0], p[1] + 0.07, p[2]), 3.6, 0.8, gold, PI / 4 + 0.25)); } }
  anim.push((t) => stripes.forEach((m, i) => { m.k = 0.8 + 0.25 * Math.sin(t * 0.9 + i * 1.3); }));
  // 泉の水しぶき
  const drop = new THREE.InstancedMesh(ball(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: '#d8f8ff', toneMapped: false }), 40);
  drop.frustumCulled = false; group.add(drop);
  anim.push((t) => { for (let i = 0; i < 40; i++) { const a = i * 2.4, k = (t * 0.7 + i / 40) % 1; M4.makeTranslation(spring.x + Math.cos(a) * k * 0.9, spring.y + 0.2 + 2.6 * k * (1 - k) * 2, spring.z + Math.sin(a) * k * 0.9); drop.setMatrixAt(i, M4); } drop.instanceMatrix.needsUpdate = true; });

  /* 締めの朝日 */
  const sunMat = new THREE.MeshBasicMaterial({ color: '#fff0c0', toneMapped: false, fog: false }), sunGlow = glowMat('#ffb850', 0.75); sunGlow.fog = false;
  const sun = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), sunMat), halo = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), sunGlow);
  halo.userData.fx = sun.userData.fx = true; group.add(sun, halo);
  const sunAt = at(-2, 0, 172), rays = new THREE.Group(), ray = new THREE.MeshBasicMaterial({ color: '#ffd070', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  for (let i = 0; i < 13; i++) { const a = -1.5 + i * 0.25, g = new THREE.PlaneGeometry(1, 34); const p = g.attributes.position; for (let k = 0; k < 4; k++) if (p.getY(k) > 0) p.setX(k, p.getX(k) * 4); g.translate(0, 17, 0); const m = new THREE.Mesh(g, ray); m.rotation.z = a; m.userData.fx = true; rays.add(m); }
  rays.rotation.y = PI / 4; group.add(rays);
  const trail = glowMat('#ffc040', 0); trail.fog = false;
  for (let i = 0; i < 90; i++) { const d = i < 60 ? 130 + r() * 90 : 8 + r() * 140, l = -2 + (r() - 0.5) * (6 + Math.max(0, d - 130) * 0.2) + (i >= 60 ? (r() < 0.5 ? -1 : 1) * (9 + r() * 14) : 0); flat(at(l, SEA + 0.24, d), 3.5 + r() * 5, 0.8 + r() * 0.8, trail); }
  const sheets = [...flats].map(([m, list]) => { const q = new THREE.InstancedMesh(plate, m, list.length); q.userData.fx = true; q.frustumCulled = false; group.add(q); lay(q, list); return [q, list, m]; });
  anim.push(() => { for (const [q, list, m] of sheets) { q.visible = m.opacity > 0.01; if (m === deep || m === gold) lay(q, list); } });
  anim.push((t) => {
    const k = S.dawn, y = mix(3, 17, k);
    sun.position.set(sunAt.x, y, sunAt.z); halo.position.set(sunAt.x + 0.5, y, sunAt.z + 0.5); rays.position.copy(halo.position);
    for (const m of [sun, halo]) { m.rotation.set(0, PI / 4, 0); m.visible = k > 0.02; }
    ray.opacity = 0.11 * k * (1 + 0.15 * Math.sin(t)); rays.visible = k > 0.02; trail.opacity = k;
    bloomBuds(k);
  });
  // 夜明け前の星と、空を渡る鳥
  const bird = new THREE.MeshBasicMaterial({ color: '#f4f0e4', side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(), wings = [-1, 1].map((s) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.08), bird); w.geometry.translate(s * 0.15, 0, 0); w.rotation.x = -PI / 2; const h = new THREE.Group(); h.add(w); h.userData.s = s; g.add(h); return h; });
    g.rotation.y = PI / 4; group.add(g);
    const home = at(-9 + i * 2.3, 9 + (i % 3) * 1.4, 36 + (i % 4) * 5);
    anim.push((t) => { const k = S.dawn, p = k > 0.3 ? at(-12 + i * 2.6 + Math.sin(t * 0.3 + i), 15 + (i % 3), 143 + (i % 4) * 4) : home; g.position.set(p.x + Math.sin(t * 0.25 + i) * 2, p.y + Math.sin(t + i) * 0.4, p.z); for (const h of wings) h.rotation.z = h.userData.s * 0.5 * Math.sin(t * 5 + i); });
  }
}

function mover(m, kit) {
  if (m.type !== 'tray') return null;
  const g = new THREE.Group(), { anim } = kit, follow = () => g.position.set(m.px, m.py, m.pz);
  follow();
  const prev = bins; bins = new Map();
  if (m.skin === 'horse') {
    const h = seahorse(m.hw); g.add(h);
    HORSE = m;
    // たてがみと胸のしぶき
    const spray = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#e8fcff', toneMapped: false }), 90);
    spray.frustumCulled = false; spray.userData.fx = true; h.add(spray);
    // 並んで顔を出す海の子ども
    const mates = [[-2.9, 1.7, '#e0a840'], [2.5, 2.5, '#c8742c']].map(([side, near, hair]) => { const k = triton(hair); k.position.set((side + near) * K, -1, (-side + near) * K); k.rotation.y = PI / 4 - side * 0.14; g.add(k); return k; });
    anim.push((t) => {
      follow(); h.rotation.x = m.going ? 0.025 * Math.sin(t * 5) : 0; h.position.y = -0.02 + 0.03 * Math.sin(t * 2.2);
      mates.forEach((k, i) => { k.visible = S.ride > 0.05; k.scale.setScalar(1.45 * S.ride); k.position.y = S.water - m.py + 0.05 + 0.12 * Math.sin(t * 1.8 + i * 2); });
      spray.visible = S.ride > 0.05;
      for (let i = 0; i < 90; i++) {
        const a = (t * 0.9 + i * 0.137) % 1, mane = i < 54, f = mane ? 1.0 + 0.62 * ((i % 9) / 8) - a * 0.9 : 1.9 + a * 0.7 * Math.sin(i), y = mane ? 0.4 + 2.0 * ((i % 9) / 8) + a * 0.7 - a * a * 1.3 : S.water - m.py + 4 * a * (1 - a) * (0.3 + 0.4 * Math.abs(Math.sin(i * 7))), c = mane ? 0.25 * Math.sin(i * 3) : (i % 5 - 2) * 0.45;
        spray.setMatrixAt(i, tf(V3((-f + c) * K, y, (f + c) * K), 0, 0, 0, 0.055 * (1 - a * 0.6) * S.ride));
      }
      spray.instanceMatrix.needsUpdate = true;
    });
  } else {
    put('soft', new THREE.CylinderGeometry(m.hw * 1.1, m.hw * 0.7, 0.3, 24), '#ffd858', tf(V3(0, -0.16, 0)));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; put('skin', ball(0.09, 6, 4), '#c87828', tf(V3(Math.cos(a) * 0.55, -0.02, Math.sin(a) * 0.55), 0, 0, 0, 1, 0.35, 1)); }
    flush(g);
    const petals = [];
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9; i++) {
      const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.75, 0.35, 0.6, 1.35, 0, 1.6); s.bezierCurveTo(-0.6, 1.35, -0.75, 0.35, 0, 0);
      const geo = new THREE.ShapeGeometry(s, 8), p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) { const u = p.getX(k), v = p.getY(k); p.setXYZ(k, u * (1 - ring * 0.15), 0.3 * u * u + 0.12 * v * v, v * (1 - ring * 0.22)); }
      geo.computeVertexNormals();
      const mat = MATS['bl' + ring] ||= new THREE.MeshStandardMaterial({ color: ring ? '#fff0e0' : '#ff7c98', emissive: ring ? '#ffd0b0' : '#e04878', emissiveIntensity: 0.18, side: THREE.DoubleSide, roughness: 0.45 });
      const hinge = new THREE.Group(), leaf = new THREE.Mesh(geo, mat); leaf.castShadow = true; hinge.rotation.y = (i + ring * 0.5) / 9 * TAU; leaf.position.set(0, -0.1 + ring * 0.05, m.hw * (0.95 - ring * 0.15)); hinge.add(leaf); g.add(hinge); petals.push([leaf, ring]);
    }
    bins = new Map();
    for (let k = 0; k < 3; k++) put('soft', tube([...Array(8)].map((_, i) => { const a = i * 0.9 + k * TAU / 3, q = 0.16 + i * 0.05; return V3(Math.cos(a) * q, -0.3 - i * 1.05, Math.sin(a) * q); }), 0.17, 6, 24), ['#2e5a28', '#43702c', '#5a8434'][k]);
    for (let k = 0; k < 9; k++) put('leaf', lump(0, 0.3, k), k % 2 ? '#3c6c2c' : '#5c8c38', tf(V3(Math.cos(k * 2.3) * 0.8, -1 - k * 0.75, Math.sin(k * 2.3) * 0.8), 0, -k * 2.3, 0.35, 0.8, 0.12, 0.4));
    flush(g);
    let open = 0;
    anim.push((t, w) => {
      follow();
      const near = w.done || depth(w.ball.x, w.ball.z) > 101 ? 1 : 0; open += (near - open) * 0.04;
      for (const [leaf, ring] of petals) leaf.rotation.x = -mix(1.25, ring ? 0.4 : 0.1, open) + 0.04 * Math.sin(t * 2 + ring);
    });
  }
  bins = prev;
  return g;
}

export default {
  ground: -1, dust: [0.2, 0.045, '#fff0d0'],
  floor: { main: ['#d8d0bc', '#d0c8b4'] },
  rail: null, trim: null, skirt: 0.5, thick: 0.34,
  mat(name) { const [map, o] = SKIN[name] || ['brush']; return std('top' + name, map, o); },
  side(name) { return MATS['side' + name] ||= new THREE.MeshStandardMaterial({ color: col((PAL[name] || PAL.cape)[1]).multiplyScalar(0.8), map: tx('cliff'), roughness: 0.85, side: THREE.DoubleSide }); },
  paint(s, u, v, p) {
    const skin = s.skin || s.mat, pal = PAL[skin] || PAL.cape, a = col(pal[0]), b = col(pal[1]);
    const n = noise(p[0] * 1.1, p[1], p[2] * 1.1), edge = Math.abs(v - 0.5) * 2;
    let k = smooth(0.05, 0.75, n) * 0.6;
    if (skin === 'branch') k = 0.5 + 0.5 * Math.sin(v * 23 + Math.sin(u * 30));
    if (skin === 'whale') k = smooth(0.5, 1, Math.sin(u * 46 + v * 4)) * 0.6 + k * 0.5;
    a.lerp(b, clamp(k));
    if (skin === 'steps') { const t = (u * 27) % 1; a.multiplyScalar(t < 0.14 ? 0.5 : t > 0.84 ? 1.18 : 1); }
    if (skin === 'earth') a.lerp(col('#e8b060'), smooth(0.55, 0.05, edge + 0.25 * noise(p[0] * 2.4, 0, p[2] * 2.4)) * 0.75);
    if (skin === 'meadow') { a.lerp(col('#f8e488'), smooth(0.4, 0.05, edge) * 0.55); if (noise(p[0] * 4.1, 2, p[2] * 3.7) > 0.55) a.lerp(col('#ff98a8'), 0.7); }
    if (skin === 'basin') a.lerp(col('#e8b850'), smooth(0.08, 0, Math.abs(v - 0.55)) + smooth(0.06, 0, Math.abs(v - 0.8)));
    // 縁を明るく落として、道の形を見せる
    if (edge > 0.76 && skin !== 'basin') a.lerp(col(skin === 'earth' || skin === 'branch' ? '#c8a468' : '#fff6e0'), (edge - 0.76) * 3);
    return a;
  },
  sky(g, W, H) { paintSky(g, W, H, 0); },
  build,
  mover,
  goal(G) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffe8a8', toneMapped: false })); ring.rotation.x = PI / 2; ring.position.set(x, G.h + 0.09, z); g.add(ring);
    return g;
  },
  check(c) {
    const g = new THREE.Group(), x = c.at ? c.at[0] : c.x + c.w / 2, z = c.at ? c.at[1] : c.z + c.d / 2;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, m = new THREE.Mesh(ball(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#f8ecd0', toneMapped: false })); m.position.set(x + Math.cos(a) * 0.85, c.h + 0.06, z + Math.sin(a) * 0.85); m.scale.y = 0.6; g.add(m); }
    return g;
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, bloom, scene, camera, dt } = env, b = w.ball; if (!S) return;
    const d = depth(b.x, b.z);
    let want = 0; for (let i = 0; i < LAST - 1; i++) if (d > KEY[i].d) want = i + clamp((d - KEY[i].d) / (KEY[i + 1].d - KEY[i].d));
    if (w.done) want = LAST;
    const first = w.t < 0.5;
    S.n = first ? want : S.n + (want - S.n) * (1 - Math.exp(-(w.done ? 0.7 : 1.4) * dt));
    S.dawn = first ? (w.done ? 1 : 0) : S.dawn + ((w.done ? 1 : 0) - S.dawn) * (1 - Math.exp(-0.55 * dt));
    const n = S.n, sky = scene.background;
    if (sky?.image?.getContext && Math.abs(S.painted - n) > 0.07) { S.painted = n; paintSky(sky.image.getContext('2d'), sky.image.width, sky.image.height, n); sky.needsUpdate = true; }
    mixCol(sun.color, n, 'sun'); sun.intensity = num(n, 'i');
    mixCol(fill.color, n, 'hs'); mixCol(fill.groundColor, n, 'hg'); fill.intensity = num(n, 'h');
    if (rim) mixCol(rim.color, n, 'sky', 2);
    bloom.strength = num(n, 'bloom');
    mixCol(S.sea.color, n, 'sea');
    S.sea.emissive.set('#2c80b4'); S.sea.emissiveIntensity = 0.75 * S.dawn;
    S.ride = first ? 0 : S.ride + ((d > 21.6 && d < 33.6 && !b.dead ? 1 : 0) - S.ride) * (1 - Math.exp(-2.2 * dt));
    // 海の馬の背では水面の近くから横顔を、締めでは水ぎわから糸杉を見上げる
    // カメラの位置は画面が変わるときしか戻されないので、元の距離を覚えておく
    const len = camera.position.length(); if (Math.abs(len - S.set) > 1e-3) S.base = len;
    const tall = Math.max(0, 1 - camera.aspect), // 締めは本体の引きに任せず、決めた距離まで寄る
      dist = S.set = (w.done && S.play ? S.play * mix(1, 0.56 + 0.3 * tall, S.dawn) : S.base) * (1 - (0.61 - 0.36 * tall) * S.ride), look = mix(num(n, 'cam', 1), 1.1, S.ride);
    if (!w.done) { S.play = S.base; S.yaw = w.yaw; }
    // 本体がゴール後に盤を回すので、水鏡と糸杉が正面に残るようにカメラも一緒に回る
    camera.position.set(1, mix(num(n, 'cam', 0), 0.13, S.ride), 1).setLength(dist).applyAxisAngle(camera.up, w.done ? w.yaw - S.yaw + 0.1 * Math.sin((w.yaw - S.yaw) * 4) : 0);
    camera.fov = mix(num(n, 'cam', 2), 38, S.ride) + 12 * tall; camera.near = Math.max(0.5, dist - 45); camera.far = dist + 160; camera.updateProjectionMatrix(); camera.lookAt(0, look * (1 - 0.3 * tall), 0);
    mixCol(haze.color, n, 'haze'); haze.near = dist - 2 + 6 * S.ride; haze.far = dist + num(n, 'far') + 40 * S.ride;
  },
};
