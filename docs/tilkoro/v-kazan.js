// 「火の山の観測隊」の見た目。霧の浜から、しまの谷、青緑の湯だな、溶岩の管、火口の索道、火の噴水の夜へ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, SEA = -1.6;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const O = new THREE.Object3D(), C = new THREE.Color();
const stage = () => globalThis.KatamukiStages.find((s) => s.id === 'kazan');
const wob = (x, z) => Math.sin(x * 0.71 + z * 0.33) * 0.5 + Math.sin(x * 0.29 - z * 0.83 + 2) * 0.35 + Math.sin(x * 1.9 + z * 1.6) * 0.15;

// ───── 形の小道具
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, a = new Float32Array(A.count * 3);
  for (let i = 0; i < A.count; i++) { C.set(f(A.getX(i), A.getY(i), A.getZ(i))); C.toArray(a, i * 3); }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.count * 2), 2));
  return q;
};
const at = (g, c, p, r, s) => paintBy(g, () => c).applyMatrix4(place(p, r, s));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 7) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 6) => new THREE.ConeGeometry(r, h, k);
const torus = (r, t, a = 20, arc = TAU, k = 6) => new THREE.TorusGeometry(r, t, k, a, arc);
const stick = (a, b, r, c, k = 5) => {
  const d = V3(...b).sub(V3(...a)), g = pole(r, r, d.length(), k);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
  return paintBy(g, () => c).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};
const made = {};
const once = (k, f) => (made[k] ||= f());
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const paint = () => once('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
const metal = () => once('metal', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.7, side: THREE.DoubleSide }));
const glow = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
const solid = (parts, mat) => { const o = new THREE.Mesh(mergeGeometries(parts), mat || paint()); o.castShadow = o.receiveShadow = true; return o; };

// ───── 絵
const around = (s, f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) f(ox, oy); };
const dabs = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, q = a + r() * r() * b, t = r() * 3; g.fillStyle = cols[(r() * cols.length) | 0]; around(s, (ox, oy) => { g.beginPath(); g.ellipse(x + ox, y + oy, q, q * 0.6, t, 0, TAU); g.fill(); }); } };
const draw = {
  sand(g, s, r) {
    g.fillStyle = '#d8d4d0'; g.fillRect(0, 0, s, s); dabs(g, s, r, 1400, ['#b8b0b0', '#f4ece0', '#908890'], 1, 4);
  },
  plank(g, s, r) {
    g.fillStyle = '#c8a878'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#d8b888', '#c0a070', '#cca878'][(r() * 3) | 0]; g.fillRect(i * s / 8 + 3, 0, s / 8 - 6, s); g.fillStyle = '#5c4430'; g.fillRect(i * s / 8, 0, 4, s); g.fillRect(i * s / 8 + 20, (r() * s) | 0, s / 8 - 40, 4); }
    dabs(g, s, r, 160, ['rgba(70,40,20,.3)', 'rgba(255,240,210,.3)'], 1, 4);
  },
  strata(g, s, r) {
    let y = 0; const cols = ['#e8b060', '#c86848', '#f0d090', '#a8988c', '#d88850', '#f4e0b8', '#8c6458'];
    for (let i = 0; y < s; i++) { const h = s / 24 + r() * s / 14; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(0, y - 8); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + i * 2) * 7); g.lineTo(s, s); g.lineTo(0, s); g.fill(); y += h; }
    dabs(g, s, r, 500, ['rgba(80,40,30,.25)', 'rgba(255,240,200,.3)'], 1, 5);
  },
  sinter(g, s, r) {
    g.fillStyle = '#ece4d4'; g.fillRect(0, 0, s, s); dabs(g, s, r, 120, ['#f8f4e8', '#d8cab0', '#e0c898'], 12, 26);
    g.strokeStyle = 'rgba(160,130,90,.45)'; g.lineWidth = 4;
    for (let i = 0; i < 46; i++) { const x = r() * s, y = r() * s, q = 18 + r() * 34, a = r() * TAU; around(s, (ox, oy) => { g.beginPath(); g.arc(x + ox, y + oy, q, a, a + 2.2); g.stroke(); }); }
  },
  // 縄もようの黒い溶岩
  rope(g, s, r) {
    g.fillStyle = '#4a4650'; g.fillRect(0, 0, s, s);
    for (let j = -1; j < 9; j++) for (let i = -1; i < 3; i++) {
      const x = i * s / 3 + (j % 2) * s / 6 + s / 6, y = j * s / 8;
      for (const [w, c, o] of [[18, '#17141c', 6], [9, '#6c6878', 0], [3, '#b0a8c0', -3]]) { g.strokeStyle = c; g.lineWidth = w; around(s, (ox, oy) => { g.beginPath(); g.moveTo(x - s / 6 + ox, y + oy + o); g.quadraticCurveTo(x + ox, y + oy + s / 11 + o, x + s / 6 + ox, y + oy + o); g.stroke(); }); }
    }
    dabs(g, s, r, 120, ['rgba(0,0,0,.35)', 'rgba(220,200,255,.14)'], 1, 6);
  },
  rim(g, s, r) {
    g.fillStyle = '#b8786c'; g.fillRect(0, 0, s, s); dabs(g, s, r, 90, ['#a0605c', '#cc9078', '#8c5860', '#d8a088'], 14, 30); dabs(g, s, r, 700, ['#5c3438', '#e8c0a0'], 1, 4);
    g.strokeStyle = 'rgba(60,25,30,.6)'; g.lineWidth = 4;
    for (let i = 0; i < 18; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 70, y += (r() - 0.5) * 70); g.stroke(); }
  },
  deck(g, s, r) {
    g.fillStyle = '#6c5860'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { g.fillStyle = ['#c8a888', '#b89878', '#d8b890'][(r() * 3) | 0]; g.beginPath(); g.roundRect(i * s / 3 + (j % 2) * s / 6 + 4, j * s / 4 + 4, s / 3 - 8, s / 4 - 8, 14); g.fill(); }
    dabs(g, s, r, 300, ['rgba(60,40,40,.35)', 'rgba(255,240,220,.3)'], 1, 5);
  },
  // 溶岩。黒い皮と、割れ目の白〜黄〜赤
  lava(g, s, r) {
    // 黒い皮の板と割れ目。端がつながるように格子の点を回り込ませる
    const n = 6, c = s / n, P = Array.from({ length: n * n }, (_, i) => [(i % n + 0.15 + r() * 0.7) * c, (((i / n) | 0) + 0.15 + r() * 0.7) * c, r()]);
    const img = g.createImageData(s, s), D = img.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const wx = x + Math.sin(y * TAU * 5 / s) * 7, wy = y + Math.sin(x * TAU * 4 / s) * 7, ci = Math.floor(wx / c), cj = Math.floor(wy / c);
      let d1 = 1e9, d2 = 1e9, hot = 0;
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
        const p = P[((j + n) % n) * n + (i + n) % n], d = Math.hypot(wx - p[0] - Math.floor(i / n) * s, wy - p[1] - Math.floor(j / n) * s);
        if (d < d1) { d2 = d1; d1 = d; hot = p[2]; } else if (d < d2) d2 = d;
      }
      const e = d2 - d1, heat = 0.6 + 0.4 * Math.sin(x * TAU * 3 / s + Math.sin(y * TAU * 2 / s) * 2);
      const rgb = e < 2 + 4 * heat ? [255, 232, 150] : e < 6 + 8 * heat ? [255, 140, 24] : e < 12 + 12 * heat ? [204, 40, 8] : hot > 0.85 ? [96, 18, 10] : [30 + hot * 14, 12, 14];
      D.set([...rgb, 255], (y * s + x) * 4);
    }
    g.putImageData(img, 0, 0);
  },
  basalt(g, s, r) {
    // 六角の柱の頭。目地は暗く、頭は 1 つずつ濃さを変える
    g.fillStyle = '#383038'; g.fillRect(0, 0, s, s);
    const n = 6, w = s / n, h = s / 6;
    for (let j = -1; j <= 6; j++) for (let i = -1; i <= n; i++) {
      const x = (i + (j & 1) * 0.5) * w, y = j * h, v = 150 + Math.floor(rng(((i + n) % n) * 7 + ((j + 6) % 6) * 41 + 3)() * 90);
      for (const [k, c] of [[0.58, v], [0.42, v + 16]]) { g.fillStyle = `rgb(${c},${c - 6},${c + 8})`; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(x + Math.sin(a / 6 * TAU) * w * k, y + Math.cos(a / 6 * TAU) * h * k * 1.12); g.fill(); }
    }
  },
  water(g, s, r) {
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); g.lineWidth = 5;
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, q = 14 + r() * 34; g.strokeStyle = r() < 0.5 ? '#969696' : '#6c6c6c'; around(s, (ox, oy) => { g.beginPath(); g.arc(x + ox, y + oy, q, 0.5, 2.3); g.stroke(); }); }
  },
  puff(g, s) { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); },
};
const tex = (name, size = 512) => once('tex-' + name, () => { const t = canvasTex(size, (g, s) => draw[name](g, s, rng(name.length * 31 + 7))); return t; });

const LOOKS = {
  station: ['sand', 0.9], court: ['strata', 0.85], valley: ['strata', 0.85], slide: ['sinter', 0.55], pool: ['sinter', 0.4], tower: ['basalt', 0.6],
  parlor: ['rim', 0.8], rim: ['rim', 0.8], floor: ['deck', 0.6], main: ['deck', 0.6],
};
const floorMat = (name) => once('floor-' + name, () => {
  const [n, rough] = LOOKS[name] || LOOKS.main, t = tex(n);
  return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: rough, metalness: n === 'rope' ? 0.25 : 0, bumpMap: t, bumpScale: n === 'rope' ? 3 : 1.4, side: THREE.DoubleSide });
});
const SIDE = { station: '#3c3438', court: '#d0a080', valley: '#d0a080', slide: '#b8a890', pool: '#c0b098', tower: '#38323c', parlor: '#7c5250', rim: '#7c5250', floor: '#685460' };
const sideMat = (name) => once('side-' + name, () => new THREE.MeshStandardMaterial({ map: tex((LOOKS[name] || LOOKS.main)[0]), color: SIDE[name] || SIDE.floor, roughness: 0.9, side: THREE.DoubleSide }));

// ───── 地面。道の床を支える一続きの岩山を、高さの表から作る
const X0 = -112, X1 = 52, Z0 = -132, Z1 = 56, STEP = 0.9;
const GAPS = [[-27, -16, -9, -1.6, 9.5], [-27, -16, -24.4, -15.6, 9.5], [-24.6, -19, 10, 14.8, 1.8]];
const CRATER = { x: -44, z: -57, r: 9.5, rim: 15, y: 5 };
const BEACH = [[22, 27, 31, 34], [14, 28, 22, 32]];
const beachDist = (x, z) => Math.min(...BEACH.map(([a, c, b, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d))));
function heightFn(lv, P) {
  const S = [];
  for (const c of lv.cells.values()) S.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) s.pts.forEach((p, n) => { if (n % 3 === 0) S.push(p); });
  const B = new Map();
  for (const p of S) { const k = Math.floor(p[0] / 6) + ',' + Math.floor(p[2] / 6); (B.get(k) || B.set(k, []).get(k)).push(p); }
  return (x, z) => {
    let top = -99, cap = 99;
    const bx = Math.floor(x / 6), bz = Math.floor(z / 6), n = wob(x, z);
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const p of B.get((bx + i) + ',' + (bz + j)) || []) {
      const d = Math.hypot(p[0] - x, p[2] - z);
      top = Math.max(top, p[1] - 0.6 - Math.max(0, d - 1.6 - n) * (p[1] > 6 ? 1.45 : 0.55));
      if (d < 3.4) cap = Math.min(cap, p[1] - 0.55 + Math.max(0, d - 1.3) * 1.3);
    }
    // 島の土台と、遠くの本峰
    const isle = 2.2 - Math.max(0, Math.hypot((x + 34) * 0.9, (z + 42) * 0.8) - 46) * 0.3 + n * 0.8;
    const dp = Math.hypot(x - P.x, z - P.z), peak = P.y - Math.max(0, dp - 3.2) * 0.98 + n * 1.2 * Math.min(1, dp / 8) - (dp < 3.2 ? (3.2 - dp) * 1.6 : 0);
    let h = Math.max(top, isle, peak);
    h += n * 0.7 * clamp((h - top) * 0.6 + (cap > 90 ? 1 : 0));
    const dc = Math.hypot(x - CRATER.x, z - CRATER.z);
    if (dc < 28) {
      // 火口のふちは手前を低く、奥を高く
      const near = (Math.cos(Math.atan2(z - CRATER.z, x - CRATER.x) - Math.PI / 4) + 1) / 2, crest = mix(15, 10, near) + n * 0.6;
      const bowl = dc < CRATER.r ? CRATER.y - 1 : dc < CRATER.rim ? CRATER.y - 0.5 + (dc - CRATER.r) / (CRATER.rim - CRATER.r) * (crest - CRATER.y + 0.5) : crest - (dc - CRATER.rim) * 1.1;
      h = dc < CRATER.rim ? bowl : Math.max(h, bowl);
    }
    if (x > -16 && x < -8 && z > -25 && z < 9) h = Math.max(h, 12.6 - (x + 16) * 0.8);
    for (const [a, b, c, d, y] of GAPS) if (x > a && x < b && z > c && z < d) h = Math.min(h, y);
    h = Math.min(h, cap);
    // 浜は道と同じ高さで、そのまま海へ下る
    const db = beachDist(x, z);
    if (db >= 7) return h;
    const sand = -0.06 - Math.max(0, db - 2.4) * 0.45;
    // テントを張る浜の奥は平らに
    return x > 16 && x < 31 && z > 20 && z < 27.5 ? -0.06 : Math.max(h, sand);
  };
}
function terrain(H) {
  const nx = Math.ceil((X1 - X0) / STEP), nz = Math.ceil((Z1 - Z0) / STEP), Y = new Float32Array((nx + 1) * (nz + 1)), P = [], I = [], U = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + i * STEP + wob(i * 1.7, j) * 0.3, z = Z0 + j * STEP + wob(j, i * 1.3) * 0.3, y = H(x, z);
    Y[j * (nx + 1) + i] = y; P.push(x, y, z); U.push(x / 7, (y * 1.6 + z) / 7);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    if (Math.max(Y[a], Y[b], Y[c], Y[d]) < SEA - 0.8) continue;
    I.push(a, c, b, b, c, d);
  }
  let g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g = g.toNonIndexed(); g.computeVertexNormals();
  const A = g.attributes.position, N = g.attributes.normal, col = new Float32Array(A.count * 3), c2 = new THREE.Color();
  for (let i = 0; i < A.count; i++) {
    const t = i - i % 3, x = (A.getX(t) + A.getX(t + 1) + A.getX(t + 2)) / 3, z = (A.getZ(t) + A.getZ(t + 1) + A.getZ(t + 2)) / 3;
    const y = A.getY(i), steep = 1 - N.getY(i), n = wob(x * 0.45, z * 0.45), dc = Math.hypot(x - CRATER.x, z - CRATER.z);
    let c;
    if (y < SEA + 0.5) c = z > 19 && x > 7 ? '#a8a0a0' : '#8c8078';
    else if (dc < CRATER.rim + 0.6 && y < 17) c = y < CRATER.y + 0.9 ? '#f08028' : y < CRATER.y + 3.6 ? '#c04430' : y < CRATER.y + 4.3 ? '#e09060' : y < CRATER.y + 6.8 ? '#8c3868' : y < CRATER.y + 7.5 ? '#c07090' : '#50348c';
    else if (z > 19 && x > 7) c = y < 1 ? '#544e58' : '#605860';
    else if (x > -6 && z > 4) c = ['#c8844c', '#a85440', '#d8b078', '#8c7870', '#e8c898'][(Math.floor(y * 1.1 + 50)) % 5];
    else if (z > 7.5 && x > -40) c = steep > 0.3 ? ['#c8bca8', '#b09c84', '#d8d0bc'][(Math.floor(y * 1.2 + 50)) % 3] : (n > 0.1 ? '#8c9c68' : '#c4b89c');
    else if (z > -25 && x > -34) c = steep > 0.3 ? ['#302a34', '#1e1a24', '#3c3440'][(Math.floor(y * 0.6 + 50)) % 3] : '#27222c';
    else if (y > 25) c = n > 0.3 ? '#2a2028' : '#403038';
    else c = ['#6c4862', '#503858', '#80586c', '#403054'][(Math.floor(y * 0.45 + n * 0.3 + 50)) % 4];
    c2.set(c).multiplyScalar(0.95 + 0.1 * wob(x * 0.7, z * 0.6));
    c2.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex('sand'), roughness: 0.95, flatShading: true, side: THREE.DoubleSide }));
  m.receiveShadow = true; return m;
}

// ───── 観測隊の人形。丸い頭とつば帽子、背中の荷。正面は +z
const INK = '#241818';
const explorer = (kind) => once('explorer' + kind, () => {
  const p = [], coat = ['#e86820', '#1c8c8c', '#e8b828', '#c83c50'][kind % 4], hat = ['#f4e8c8', '#e86820', '#f4f0e8', '#3c6c9c'][kind % 4];
  for (const e of [-1, 1]) p.push(stick([e * 0.14, 0, 0], [e * 0.14, 0.34, 0], 0.11, '#4c3c34'), at(ball(0.13), '#2c2020', [e * 0.14, 0.05, 0.08], null, [1, 0.6, 1.4]));
  p.push(at(pole(0.22, 0.34, 0.6, 10), coat, [0, 0.62, 0]), at(torus(0.3, 0.035, 14), '#4c3020', [0, 0.45, 0], [Math.PI / 2, 0, 0]), at(box(0.36, 0.42, 0.22), '#8c6c44', [0, 0.66, -0.32]), at(pole(0.09, 0.09, 0.46), '#c8b080', [0, 0.92, -0.32], [0, 0, Math.PI / 2]));
  p.push(at(ball(0.3, 14, 11), '#f0bc94', [0, 1.18, 0]));
  for (const e of [-1, 1]) p.push(at(ball(0.038, 6, 5), INK, [e * 0.11, 1.2, 0.28]), at(ball(0.04, 6, 5), '#e07860', [e * 0.18, 1.1, 0.23], null, [1, 0.6, 0.4]), stick([e * 0.2, 0.84, 0], [e * 0.46, kind === 3 ? 1.25 : 0.55, 0.14], 0.08, coat), at(ball(0.085, 8, 6), '#f0bc94', [e * 0.46, kind === 3 ? 1.25 : 0.55, 0.14]));
  p.push(at(new THREE.SphereGeometry(0.33, 14, 7, 0, TAU, 0, Math.PI * 0.45), hat, [0, 1.22, -0.02], [-0.2, 0, 0]), at(pole(0.44, 0.46, 0.05, 16), hat, [0, 1.33, -0.02], [-0.16, 0, 0]));
  return mergeGeometries(p);
});
const doll = (kind, x, y, z, ry = 0.8, s = 1) => { const o = new THREE.Mesh(explorer(kind), paint()); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; return o; };
// 息をする・手を振るように揺らす
const alive = (o, anim, k = 0) => { const y = o.position.y, r = o.rotation.y; anim.push((t) => { o.position.y = y + Math.abs(Math.sin(t * 2.2 + k)) * 0.06; o.rotation.y = r + Math.sin(t * 0.9 + k) * 0.25; }); return o; };

// 湯気やしぶき。1 つの Points を上へ流し直す
function cloudPoints(n, color, size, opacity = 0.5, add = false) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.PointsMaterial({ color, size, map: tex('puff', 64), transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return fx(p);
}
const rise = (p, t, base, spread, high, speed, lean = 0.3) => {
  const A = p.geometry.attributes.position, n = A.count;
  for (let i = 0; i < n; i++) { const k = (t * speed + i / n + (i % 7) * 0.013) % 1, a = i * 2.4, q = spread * (0.3 + 0.7 * ((i * 37) % 17) / 17) * (0.4 + k); A.setXYZ(i, base[0] + Math.cos(a) * q - k * high * lean * 0.4, base[1] + k * high, base[2] + Math.sin(a) * q); }
  A.needsUpdate = true;
};
const lavaMat = (rx, ry) => { const t = tex('lava').clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.5, 1.25, 1.1) }); m.toneMapped = false; return m; };
const lavaPlane = (w, d, x, y, z, anim, rx = w / 7, ry = d / 7) => {
  const m = lavaMat(rx, ry), o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z);
  anim.push((t) => { m.map.offset.set(t * 0.018, Math.sin(t * 0.4) * 0.03); }); return o;
};
// 割れた玄武岩の六角の柱の頭を敷き詰めた足場。上の面は y=0
const columns = (hw, hd, p = []) => {
  const R = 0.46, w = R * 1.732;
  for (let j = 0, z = -hd + R * 0.8; z <= hd - R * 0.6; j++, z += R * 1.5) for (let x = -hw + w / 2 + (j % 2) * w / 2; x <= hw - w * 0.4; x += w) {
    const n = Math.abs(Math.sin(x * 5.1 + j * 2.3)), len = 0.45 + n * 1.3;
    p.push(at(pole(R * 0.96, R * 0.8, len, 6), ['#40384a', '#4c4458', '#362e40'][(j + Math.floor(n * 7)) % 3], [x, -len / 2 - 0.03, z]));
    p.push(at(pole(R * 0.86, R * 0.95, 0.05, 6), ['#8c809c', '#a89cb8', '#74688a'][Math.floor(n * 9) % 3], [x, -0.025, z]));
  }
  return p;
};
// 大きさ 3 段の岩の固まり
function rockClusters(spots, col, r) {
  const g = new THREE.IcosahedronGeometry(1, 1), A = g.attributes.position;
  for (let i = 0; i < A.count; i++) { const v = V3(A.getX(i), A.getY(i), A.getZ(i)), k = 1 + 0.28 * Math.sin(v.x * 4.1 + v.y * 2.7) * Math.cos(v.z * 3.3 - v.y); v.multiplyScalar(k); A.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.92, flatShading: true }), spots.length * 3);
  let n = 0;
  for (const [x, y, z, s] of spots) for (const [k, dx, dz] of [[1, 0, 0], [0.6, 1.1, 0.3], [0.34, 0.4, 1.15]]) {
    const q = s * k; im.setMatrixAt(n++, place([x + dx * s, y + q * 0.35, z + dz * s], [r() * 0.6, r() * TAU, r() * 0.6], [q, q * (0.6 + r() * 0.5), q]));
  }
  im.castShadow = im.receiveShadow = true; return im;
}

function paintSky(g, W, H, k) {
  const sets = [['#6c94ac', '#b4ccd4', '#e4e8e0'], ['#5c90c4', '#c0d4d8', '#f4dca8'], ['#3c8ca8', '#a0dcd4', '#f0ecd8'], ['#1c0c14', '#4c141c', '#b43c20'], ['#241844', '#6c3c74', '#f08858'], ['#050c24', '#14285c', '#6c5484']];
  const i = Math.min(4, k | 0), f = clamp(k - i), col = (n) => '#' + new THREE.Color(sets[i][n]).lerp(C.set(sets[i + 1][n]), f).getHexString();
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, col(0)); q.addColorStop(0.55, col(1)); q.addColorStop(1, col(2)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(11);
  if (k > 4.4) for (let n = 0; n < 260; n++) { g.fillStyle = `rgba(255,244,220,${0.25 + r() * 0.6})`; const x = r() * W, y = r() * H * 0.7, s = r() < 0.06 ? 3 : 1.5; g.fillRect(x, y, s, s); }
  // 横に長い雲。火山の雲は夕方から下が赤い
  for (let n = 0; n < 40; n++) {
    const x = r() * W, y = H * (0.15 + r() * 0.75), w = W * (0.05 + r() * 0.14), h = w * 0.2;
    g.globalAlpha = 0.18 + r() * 0.16; g.fillStyle = k > 4.4 ? '#3c3468' : k > 2.5 ? '#f08060' : '#ffffff';
    for (let m = 0; m < 5; m++) { g.beginPath(); g.ellipse(x + (m - 2) * w * 0.35, y + Math.sin(m * 2 + n) * h * 0.4, w * 0.42, h * (1 - Math.abs(m - 2) * 0.2), 0, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}

export default {
  ground: -4, trim: null, thick: 0.45,
  skirt: () => 1.3,
  dust: [0.3, 0.1, '#ffd8b0'],
  floor: {
    main: ['#d8c4b0', '#ccb8a4'], floor: ['#e8d4bc', '#dcc4ac'], station: ['#544e58', '#544e58'], court: ['#e8c8a4', '#dcbc98'], valley: ['#f0d4b0', '#e8c8a4'],
    slide: ['#f4ecdc', '#e8e0d0'], pool: ['#c8ece4', '#c8ece4'], tower: ['#b4acc0', '#aca4b8'], parlor: ['#dca898', '#d09c8c'], rim: ['#dca898', '#d49c90'],
  },
  mat: (name) => floorMat(name),
  side: (name) => sideMat(name),
  rails: (list) => {
    const drift = [], stubs = [], M = new THREE.Matrix4(),
      edge = (q, out) => {
        const c = V3(...q.c), u = V3(...q.u), len = q.e[0] * 2, foot = q.c[1] - q.e[1], p = (s, y) => { const a = c.clone().addScaledVector(u, s); return [a.x, foot + y, a.z]; };
        if (out === stubs) {
          for (let i = 0, n = Math.ceil(len / 0.42); i <= n; i++) { const s = i / n * len - len / 2, h = 0.34 + 0.3 * Math.abs(Math.sin(i * 2.7 + c.x + c.z)), [x, , z] = p(s, 0);
            out.push(at(pole(0.24, 0.24, h + 0.6, 6), '#4c4258', [x, foot + h / 2 - 0.3, z]), at(pole(0.19, 0.24, 0.07, 6), i % 3 ? '#b0a4c0' : '#8c809c', [x, foot + h + 0.03, z])); }
          return;
        }
        // 流木を 2 本つぎ、綱を渡し、根もとに石を散らす
        const n = Math.max(2, Math.ceil(len / 1.7));
        for (let i = 0; i < n; i++) {
          const s0 = i / n * len - len / 2, s1 = (i + 1) / n * len - len / 2, j = Math.sin(i * 3.7 + c.x + c.z);
          out.push(stick(p(s0 - 0.08, 0.2 + j * 0.05), p(s1 + 0.08, 0.2 - j * 0.05), 0.17 + j * 0.03, i % 2 ? '#c8b094' : '#ab8c70', 7));
          out.push(stick(p(s0, 0), p(s0 + j * 0.1, 0.66), 0.08, '#8c6c54'), stick(p(s0 + j * 0.1, 0.56), p((s0 + s1) / 2, 0.42), 0.035, '#f0d8a0'), stick(p((s0 + s1) / 2, 0.42), p(s1, 0.56), 0.035, '#f0d8a0'));
          for (let k = 0; k < 3; k++) { const [x, , z] = p(s0 + (k + 0.5) / 3 * (s1 - s0), 0); out.push(at(new THREE.DodecahedronGeometry(0.16 - k * 0.03), ['#f4e4d4', '#e8b8a8', '#e8d8b0'][(i + k) % 3], [x, foot + 0.08, z], [i, k, 0], [1.2, 0.8, 1.2])); }
        }
        const [x, , z] = p(len / 2, 0); out.push(stick([x, foot, z], [x, foot + 0.66, z], 0.08, '#8c6c54'));
      },
      low = [], tall = [], v = (a) => new THREE.Vector3(...a), up = new THREE.Vector3(0, 1, 0), o = new THREE.Object3D();
    for (const q of list) {
      // 背の高いものは噴き上げを囲む湯の花の壁。高い北の崖は水の白が映える濡れた色
      if (q.e[1] > 1) {
        const H0 = q.e[1] * 2, NU = Math.ceil(q.e[0] * 4), NV = Math.ceil(H0 * 2.5), cliff = H0 > 5, P = [], I = [], lip = [];
        const pt = (i, j) => {
          const a = (i / NU * 2 - 1) * q.e[0], t = j / NV, bulge = 0.2 * Math.sin(i * 1.3 + j * 0.35) + 0.12 * Math.sin(i * 3.1 - j * 1.1) + (j % 3 === 0 ? 0.16 : 0);
          return v(q.c).addScaledVector(v(q.u), a).addScaledVector(v(q.v), -q.e[1] + t * (H0 + 0.22 * Math.sin(i * 0.9 + q.c[0]))).addScaledVector(v(q.w), bulge * (cliff ? 1.3 : 0.7));
        };
        for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) pt(i, j).toArray(P, P.length);
        for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const k = i * (NV + 1) + j; I.push(k, k + NV + 1, k + 1, k + 1, k + NV + 1, k + NV + 2); }
        let g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
        g = g.toNonIndexed(); g.computeVertexNormals();
        const A = g.attributes.position, col = [], base = q.c[1] - q.e[1], C2 = new THREE.Color();
        const bands = cliff ? ['#84a0a0', '#a8a890', '#6c848c', '#b8a888'] : ['#f0e4c8', '#d0ac78', '#e4cca0', '#b08c68'];
        for (let t = 0; t < A.count; t++) {
          const s0 = t - t % 3, y = (A.getY(s0) + A.getY(s0 + 1) + A.getY(s0 + 2)) / 3 - base + 0.18 * Math.sin((A.getX(s0) + A.getZ(s0)) * 2.3);
          C2.set(bands[Math.floor(y * (cliff ? 0.9 : 1.7) + 40) % 4]).toArray(col, t * 3);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tall.push(g);
        tall.push(paintBy(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: NU + 1 }, (_, i) => pt(i, NV))), NU, 0.2, 7), () => (cliff ? '#d8d0b8' : '#f8f0dc')));
        continue;
      }
      const [cx, cy, cz] = q.c, beach = cy < 1.5 && cx > 13 && cz > 25, tube = cy > 14.5 && cy < 17 && cz > -24 && cz < 11 && cx > -25 && cx < -18;
      if (beach || tube) { edge(q, beach ? drift : stubs); continue; }
      M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(q.e[1]), v(q.w).multiplyScalar(q.e[2])).setPosition(v(q.c));
      low.push(new THREE.BoxGeometry(2, 2, 2).applyMatrix4(M));
      o.position.set(...q.c).addScaledVector(v(q.v), q.e[1]); o.quaternion.setFromUnitVectors(up, v(q.u)); o.scale.set(1, q.e[0] * 2, 1); o.updateMatrix();
      low.push(new THREE.CylinderGeometry(0.1, 0.1, 1, 10).applyMatrix4(o.matrix));
    }
    const group = new THREE.Group();
    for (const [geo, mat] of [[drift, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true })], [stubs, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true })], [low, new THREE.MeshStandardMaterial({ color: '#c89048', roughness: 0.45, metalness: 0.2 })], [tall, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, flatShading: true, side: THREE.DoubleSide })]]) {
      if (!geo.length) continue;
      const m = new THREE.Mesh(mergeGeometries(geo), mat); m.castShadow = m.receiveShadow = true; group.add(m);
    }
    return group;
  },
  sky(g, W, H) { paintSky(g, W, H, 0); },
  mover(m, { anim }) {
    const follow = (g) => { g.position.set(m.px, m.py, m.pz); anim.push(() => g.position.set(m.px, m.py, m.pz)); };
    if (m.skin === 'seismo') {
      // 針が大きくふれると傾く床
      const g = new THREE.Group(), p = [at(box(m.len * 2, 0.22, m.hw * 2), '#d8c8a8', [0, -0.12, 0])];
      for (let x = -m.len + 0.35; x < m.len; x += 0.7) p.push(at(box(0.07, 0.015, m.hw * 2 - 0.2), '#8c6c48', [x, 0.003, 0]));
      for (const e of [-1, 1]) p.push(at(box(m.len * 2, 0.1, 0.14), '#c83c2c', [0, 0.02, e * m.hw]));
      g.add(solid(p)); g.position.set(m.x, m.y, m.z);
      const q = [at(box(1.9, 1.0, 1.1), '#3c5c64', [0, 0.5, 0]), at(pole(0.55, 0.55, 1.6, 20), '#f4ecd8', [0, 1.45, 0], [0, 0, Math.PI / 2])];
      for (const e of [-1, 1]) q.push(at(pole(0.62, 0.62, 0.12, 20), '#c89040', [e * 0.86, 1.45, 0], [0, 0, Math.PI / 2]));
      for (let k = 0; k < 18; k++) q.push(stick([-0.72 + k * 0.08, 1.45 + Math.sin(k * 2.7) * 0.22 * Math.sin(k / 17 * Math.PI), 0.565], [-0.64 + k * 0.08, 1.45 + Math.sin((k + 1) * 2.7) * 0.22 * Math.sin((k + 1) / 17 * Math.PI), 0.565], 0.018, '#c82818', 4));
      const stand = solid(q); stand.position.set(m.x, m.y - 0.5, m.z - m.hw - 1.3);
      const needle = solid([stick([0, 0, 0], [0, 1.0, 0], 0.035, '#201818'), at(ball(0.1), '#c82818', [0, 1.0, 0])]); needle.position.set(m.x, m.y + 1.5, m.z - m.hw - 1.3);
      const all = new THREE.Group(); all.add(g, stand, needle, alive(doll(2, m.x + 1.9, m.y - 0.45, m.z - m.hw - 1.0, 0.2), anim, 1));
      anim.push((t) => { g.rotation.z = m.a; needle.rotation.z = m.a * 6 + Math.sin(t * 23) * 0.07; });
      return all;
    }
    if (m.skin === 'crust') {
      // 冷えて割れた柱の足場。目地の下に溶岩の赤みがのぞく
      const g = new THREE.Group(); g.add(solid(columns(m.hw, m.hd)));
      const under = []; for (let k = 0; k < 5; k++) under.push(at(box(m.hw * 1.5, 0.03, 0.09), '#ff7018', [Math.sin(k * 2.1) * 0.2, -0.16, (k / 4 - 0.5) * m.hd * 1.5], [0, Math.sin(k * 3.7) * 0.4, 0]));
      g.add(new THREE.Mesh(mergeGeometries(under), glow()));
      follow(g); return g;
    }
    if (m.skin === 'arm') {
      // 蒸気の観測ロボットが台を差し出す
      const g = new THREE.Group(), p = [];
      p.push(at(box(0.5, 0.2, 0.5), '#c89848', [-m.hw - 0.05, -0.3, 0]));
      for (const e of [-1, 1]) p.push(stick([-m.hw, -0.34, 0], [m.hw * 0.7, -0.5, e * m.hd * 0.6], 0.09, '#c89848', 7));
      g.add(solid(columns(m.hw, m.hd, p))); follow(g);
      const body = new THREE.Group(), q = [];
      q.push(at(pole(1.15, 1.35, 2.6, 16), '#4c8c8c', [0, 0, 0]), at(ball(1.15, 16, 10), '#5ca0a0', [0, 1.3, 0], null, [1, 0.7, 1]), at(pole(0.28, 0.4, 1.1, 10), '#c8803c', [-0.5, 2.3, -0.4]), at(torus(1.3, 0.1, 24), '#d8a040', [0, -0.6, 0], [Math.PI / 2, 0, 0]));
      for (const e of [-1, 1]) q.push(at(ball(0.2), '#2c2028', [1.0, 1.35, e * 0.38]), stick([0, -1.3, e * 0.7], [0, -5.5, e * 1.0], 0.32, '#3c5c64', 8));
      body.add(solid(q, metal()));
      const eye = new THREE.Mesh(mergeGeometries([-1, 1].map((e) => at(ball(0.11), '#ffe890', [1.17, 1.37, e * 0.38]))), glow()); body.add(eye);
      const bx = -26.2, bz = m.a[2] - 2.6; body.position.set(bx, m.a[1] - 0.4, bz);
      const rod = [0, 1].map(() => { const o = solid([at(pole(0.2, 0.2, 1, 8), '#c8a058', [0, 0.5, 0])], metal()); return o; });
      const elbow = solid([at(ball(0.36), '#d8a040', [0, 0, 0])], metal());
      const puff = cloudPoints(36, '#e8e4ec', 1.3, 0.4);
      const aim = (o, a, b) => { o.position.copy(a); const d = b.clone().sub(a); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); };
      anim.push((t) => {
        const hand = V3(m.px - m.hw - 0.1, m.py - 0.3, m.pz), sh = V3(bx + 0.8, m.a[1] + 0.4, bz + 0.3), mid = sh.clone().lerp(hand, 0.5); mid.x -= 1.2; mid.y += 1.3;
        aim(rod[0], sh, mid); aim(rod[1], mid, hand); elbow.position.copy(mid);
        rise(puff, t, [bx - 0.5, m.a[1] + 2.4, bz - 0.4], 0.3, 3.4, 0.35);
      });
      const all = new THREE.Group(); all.add(g, body, ...rod, elbow, puff); return all;
    }
    if (m.skin === 'gondola') {
      const g = new THREE.Group(), p = [at(pole(1.3, 1.05, 0.3, 14), '#b8803c', [0, -0.16, 0])];
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = Math.sin(a); if (Math.abs(s) > 0.8) continue; const x = Math.cos(a) * 1.18, z = s * 1.18; p.push(stick([x, 0, z], [x, 0.55, z], 0.05, '#8c5424')); }
      for (const e of [-1, 1]) {
        p.push(at(torus(1.18, 0.06, 12, Math.PI * 0.55), '#d8a850', [0, 0.55, 0], [Math.PI / 2, 0, (e > 0 ? -0.275 : 0.725) * Math.PI]));
        p.push(stick([e * 1.15, 0.1, 0], [e * 0.9, 2.5, 0], 0.045, '#d8c8a0'), stick([e * 0.9, 2.5, 0], [0, 3.0, 0], 0.06, '#5c4030'));
      }
      p.push(at(torus(0.24, 0.07, 14), '#c84028', [0, 3.15, 0], [0, Math.PI / 2, 0]));
      g.add(solid(p)); follow(g); return g;
    }
    return null;
  },
  float(f, { anim }) {
    // 間欠泉。下から白い柱が噴き上がる
    const g = new THREE.Group(), cx = f.x + f.w / 2, cz = f.z + f.d / 2, h = f.y0 - f.y1;
    const col = cloudPoints(520, '#f4fcff', 1.5, 0.7), mist = cloudPoints(90, '#d8f4f0', 2.6, 0.26);
    const ring = solid([at(torus(1.7, 0.42, 22), '#f0e8d8', [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.6]), at(new THREE.CircleGeometry(1.7, 22), '#50c0b4', [0, 0.02, 0], [-Math.PI / 2, 0, 0])]); ring.position.set(cx, f.y1 + 0.02, cz);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 1, 18, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#a8f0ec', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    jet.position.set(cx, f.y1, cz);
    g.add(col, mist, ring, jet);
    anim.push((t, w) => {
      const on = w.floating === f ? 1 : 0.62 + 0.18 * Math.sin(t * 1.7);
      jet.scale.set(1 + 0.1 * Math.sin(t * 9), h * on * 0.94, 1 + 0.1 * Math.cos(t * 7)); rise(col, t, [cx, f.y1, cz], 1.0, h * on, 1.15, 0); rise(mist, t, [cx, f.y1 + h * on * 0.7, cz], 1.4, 3, 0.4);
    });
    return g;
  },
  check(c, i, { anim }) {
    // 通ると旗があがって灯がともる
    const x = i === 2 ? c.x + 0.3 : c.x + 0.25, z = c.z + 0.25, g = new THREE.Group();
    const post = solid([stick([x, c.h - 0.2, z], [x, c.h + 1.8, z], 0.06, '#d8d0c0'), at(ball(0.09), '#c89040', [x, c.h + 1.85, z])]);
    const flag = solid([at(box(0.8, 0.45, 0.04), '#f07820', [0.42, 0, 0]), at(box(0.8, 0.1, 0.05), '#f8f0e0', [0.42, 0, 0])]); flag.position.set(x, c.h + 0.7, z);
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false }), lamp = new THREE.Mesh(ball(0.14), mat); lamp.position.set(x, c.h + 2.02, z); g.add(post, flag, lamp);
    anim.push((t, w) => { const on = w.checkIndex >= i; if (on) mat.color.setRGB(3, 1.8, 0.5); else mat.color.setRGB(0.3, 0.22, 0.2); flag.position.y = mix(flag.position.y, c.h + (on ? 1.55 : 0.6), 0.06); flag.rotation.y = -0.5 + Math.sin(t * 3 + i) * 0.2; });
    return g;
  },
  goal(G, { anim }) {
    // 観測台の受け皿
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    g.add(solid([at(torus(1.35, 0.16, 40), '#d8a040', [cx, G.h, cz], [Math.PI / 2, 0, 0]), at(torus(1.65, 0.08, 40), '#8c5828', [cx, G.h, cz], [Math.PI / 2, 0, 0]), at(new THREE.CircleGeometry(1.25, 32), '#27343c', [cx, G.h + 0.012, cz], [-Math.PI / 2, 0, 0])], metal()));
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false }), rings = new THREE.Mesh(mergeGeometries([torus(0.95, 0.045, 40), torus(0.5, 0.04, 30)]), mat);
    rings.rotation.x = -Math.PI / 2; rings.position.set(cx, G.h + 0.04, cz); g.add(rings);
    anim.push((t, w) => { const k = w.done ? 2.4 : 0.8 + 0.3 * Math.sin(t * 3); mat.color.setRGB(k, k * 0.6, k * 0.15); });
    return g;
  },
  build({ group, fixed, anim, lv }) {
    const st = stage(), P = st.PEAK, H = heightFn(lv, P), r = rng(41);
    fixed.add(terrain(H));

    const add = (o) => { group.add(o); return o; };
    const put = (parts, x, y, z, mat) => { const o = solid(parts, mat); o.position.set(x, y, z); return add(o); };
    const man = (kind, x, z, ry, y) => add(alive(doll(kind, x, y ?? H(x, z), z, ry), anim, x));

    // ── 海と、となりの島
    const seaT = tex('water', 256).clone(); seaT.needsUpdate = true; seaT.wrapS = seaT.wrapT = THREE.RepeatWrapping; seaT.repeat.set(70, 70);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: seaT, color: '#4c8ca8', roughness: 0.3, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(-40, SEA, -40); sea.receiveShadow = true; fixed.add(sea);
    this.sea = sea.material; anim.push((t) => { seaT.offset.set(t * 0.006, t * 0.004); });
    const isles = [];
    for (const [x, z, s, h] of [[-84, 14, 13, 8], [-108, -34, 18, 14], [-36, -124, 16, 10], [18, -96, 22, 13], [-140, -90, 30, 20], [44, -52, 12, 7], [-66, 38, 9, 5]]) {
      const g = new THREE.ConeGeometry(1, 1, 18, 5), A = g.attributes.position;
      for (let i = 0; i < A.count; i++) { const a = Math.atan2(A.getZ(i), A.getX(i)), k = 1 + 0.28 * Math.sin(a * 3 + x) + 0.16 * Math.sin(a * 7 + z); A.setXYZ(i, A.getX(i) * k, A.getY(i) + 0.08 * Math.sin(a * 5) * (0.5 - A.getY(i)), A.getZ(i) * k); }
      isles.push(paintBy(g, (px, py) => (py > 0.2 ? '#4c5c60' : py > -0.2 ? '#5c7468' : '#b8b0a0')).applyMatrix4(place([x, SEA + h / 2 - 0.2, z], null, [s, h, s])));
    }
    fixed.add(solid(isles));
    // 雲の海を濃さ 2 段で
    const sheet = (n, y, op, size, seed) => {
      const q = rng(seed), a = [];
      for (let i = 0; i < n; i++) { const an = q() * TAU, d = 66 + q() * 56; a.push(-42 + Math.cos(an) * d, y + q() * 2, -46 + Math.sin(an) * d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
      const m = new THREE.PointsMaterial({ color: '#f0f4f4', size, map: tex('puff', 64), transparent: true, opacity: op, depthWrite: false });
      const pts = fx(new THREE.Points(g, m)); add(pts); return m;
    };
    this.clouds = [sheet(150, 1, 0.55, 15, 3), sheet(90, 6, 0.26, 24, 9)];

    // ── 1 朝の基地
    const tent = (x, z, s, col) => put([at(new THREE.SphereGeometry(1, 18, 9, 0, TAU, 0, Math.PI / 2), col, [0, 0, 0], null, [1.7 * s, 1.35 * s, 1.7 * s]), at(new THREE.CircleGeometry(0.62 * s, 12, 0, Math.PI), '#3c2c28', [0, 0, 1.69 * s]), at(torus(1.7 * s, 0.06, 28), '#f8f0e0', [0, 0.05, 0], [Math.PI / 2, 0, 0]), at(torus(1.69 * s, 0.035, 20, Math.PI), '#f8f0e0', [0, 0, 0], [0, 0.8, 0], [1, 0.8, 1]), stick([0, 1.3 * s, 0], [0, 2.1 * s, 0], 0.04, '#8c6c44'), at(box(0.55, 0.32, 0.03), '#f07820', [0.28, 2.0 * s, 0])], x, H(x, z) - 0.05, z);
    tent(27.8, 23.4, 1.35, '#f07820'); tent(22.6, 23.6, 1.15, '#e85c24'); tent(17.4, 25, 1.0, '#f49430');
    { // 無線の塔
      const x = 11.5, z = 22, y = H(x, z), p = [];
      const leg = (a, k) => [Math.cos(a) * (1.1 - k * 0.85), k * 8, Math.sin(a) * (1.1 - k * 0.85)];
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; p.push(stick(leg(a, 0), leg(a, 1), 0.07, '#d8d8d0')); for (let k = 0; k < 6; k++) p.push(stick(leg(a, k / 6), leg(a + TAU / 3, (k + 1) / 6), 0.03, k % 2 ? '#e86030' : '#d8d8d0')); }
      p.push(stick([0, 8, 0], [0, 9.4, 0], 0.04, '#d8d8d0'), at(torus(0.42, 0.04, 16), '#e86030', [0, 8.6, 0], [0.5, 0, 0]));
      put(p, x, y, z, metal());
      const lamp = new THREE.Mesh(ball(0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.8, 0.3), toneMapped: false })); lamp.position.set(x, y + 9.45, z); add(lamp);
    }
    for (const [x, z, a] of [[20.6, 26.2, 0.3], [21.6, 25.9, -0.4], [21.1, 26, 0.9]]) put([at(box(0.8, 0.6, 0.65), '#b88048', [0, 0.3, 0]), at(box(0.84, 0.09, 0.69), '#6c4424', [0, 0.45, 0])], x, H(x, z) + (a > 0.5 ? 0.6 : 0), z).rotation.y = a;
    man(0, 20.8, 27, 0.8).scale.setScalar(1.45); man(1, 32.6, 29.6, 0.3).scale.setScalar(1.45);
    { // 測る機械の三脚。筒は本峰を向く
      const p = [];
      for (let i = 0; i < 3; i++) p.push(stick([Math.cos(i * 2.1) * 0.75, 0, Math.sin(i * 2.1) * 0.75], [0, 1.45, 0], 0.06, '#c89040'));
      p.push(at(box(0.8, 0.55, 0.6), '#f4ecd8', [0, 1.7, 0]), at(box(0.84, 0.12, 0.64), '#e8602c', [0, 1.62, 0]), at(pole(0.2, 0.24, 0.8, 12), '#3c5c64', [0, 1.75, -0.55], [Math.PI / 2, 0, 0]), at(ball(0.17), '#90e0f0', [0, 1.75, -0.95], null, [1, 1, 0.4]), stick([0.25, 1.95, 0.1], [0.45, 2.7, 0.1], 0.025, '#d8d8d0'), at(ball(0.09), '#e82818', [0.45, 2.72, 0.1]));
      const o = put(p, 25.6, H(25.6, 25), 25); o.rotation.y = 0.75; o.scale.setScalar(1.25);
    }
    { // はしけの小舟。舳先の板を浜へおろす
      const p = [at(box(2.2, 0.35, 4.4), '#8c4c30', [0, 0, 0]), at(box(2.0, 0.05, 4.1), '#c89868', [0, 0.19, 0])];
      for (const e of [-1, 1]) p.push(at(box(0.22, 0.55, 4.4), '#e8602c', [e * 1.1, 0.4, 0]), at(box(0.26, 0.12, 4.5), '#f8f0e0', [e * 1.1, 0.72, 0]));
      p.push(at(box(2.2, 0.55, 0.22), '#e8602c', [0, 0.4, 2.15]), at(box(1.8, 0.1, 1.5), '#c89868', [0, 0.28, -2.8], [-0.2, 0, 0]), at(box(0.8, 0.6, 0.7), '#b88048', [0.35, 0.52, 0.8]), at(pole(0.3, 0.3, 0.7, 10), '#3c6c9c', [-0.45, 0.57, 0.9]), stick([-0.7, 0.6, -1], [0.9, 0.9, 1.4], 0.06, '#d8c8a0'));
      const o = put(p, 35.6, SEA + 0.4, 29.5); o.rotation.y = -0.25;
      anim.push((t) => { o.position.y = SEA + 0.45 + Math.sin(t * 1.3) * 0.07; o.rotation.z = Math.sin(t * 0.9) * 0.025; });
    }
    { // 黒い小石を大中小のかたまりで。波打ちぎわに泡の筋
      const spots = [], q = rng(17), foam = [];
      while (spots.length < 30) { const x = 11 + q() * 25, z = 22 + q() * 18, d = beachDist(x, z); if (d > 0.9 && d < 4.6 && !(z < 27.5 && x > 16 && x < 31)) spots.push([x, H(x, z) - 0.06, z, 0.06 + q() * 0.14]); }
      add(rockClusters(spots, '#2a252e', q));
      for (let i = 0; i < 150; i++) { const x = 6 + q() * 34, z = 18 + q() * 26, d = beachDist(x, z); if (d > 5.3 && d < 6.1) foam.push(at(ball(0.3, 6, 4), '#e8f0f0', [x, SEA + 0.02, z], [0, q() * 3, 0], [0.6 + q(), 0.12, 0.35])); }
      if (foam.length) add(solid(foam));
    }
    { // 海に朝の光の道を 1 本
      const q = rng(23), p = [];
      for (let i = 0; i < 130; i++) { const s = i * 0.85 - 8, side = (q() - 0.5) * (2 + s * 0.03); p.push(at(box(0.7 + q() * 1.9, 0.02, 0.14 + q() * 0.1), '#ffe8b8', [38 - s * 0.707 + side * 0.707, SEA + 0.06, 22 - s * 0.707 - side * 0.707], [0, Math.PI / 4, 0])); }
      const m = new THREE.MeshBasicMaterial({ color: '#fff0cc', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }), o = fx(new THREE.Mesh(mergeGeometries(p), m)); add(o);
      anim.push((t) => { m.opacity = 0.6 + Math.sin(t * 1.9) * 0.12; });
    }
    { // 朝もやの奥の火の山。尾根は濃さ 2 段で、すそは空へ溶ける
      const g = new THREE.Group(), mist = new THREE.Color('#d4e0e0'), c = new THREE.Color();
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, side: THREE.DoubleSide, toneMapped: false });
      const hill = (x, z, base, high, top, dark, light, seed) => {
        const NA = 72, NH = 10, P2 = [], col = [], I = [];
        for (let j = 0; j <= NH; j++) for (let i = 0; i <= NA; i++) {
          const u = j / NH, a = i / NA * TAU, ridge = Math.sin(a * 11 + seed + Math.sin(u * 4) * 0.8), R = top + (base - top) * (1 - u) ** 1.7 * (1 + 0.14 * ridge + 0.1 * Math.sin(a * 4 + seed));
          P2.push(x + Math.cos(a) * R, SEA + u * high + (j === NH ? Math.sin(a * 5 + seed) * 1.5 : 0), z + Math.sin(a) * R);
          c.set(ridge > 0 ? light : dark).lerp(mist, clamp(1 - u * 1.9)).toArray(col, col.length);
          if (i < NA && j < NH) { const k = j * (NA + 1) + i; I.push(k, k + NA + 1, k + 1, k + 1, k + NA + 1, k + NA + 2); }
        }
        const geo = new THREE.BufferGeometry(); geo.setIndex(I); geo.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const o = fx(new THREE.Mesh(geo, mat)); o.frustumCulled = false; g.add(o);
      };
      hill(-40, -105, 62, 47, 6, '#4c5a74', '#7c8aa4', 1);
      hill(-4, -100, 34, 20, 2, '#68848c', '#90acb0', 4);
      const smoke = cloudPoints(46, '#f0e8e4', 9, 0.5); smoke.material.fog = false; g.add(smoke);
      anim.push((t) => rise(smoke, t, [-40, 44, -105], 2.6, 16, 0.035, 0.7));
      add(g); this.far = { g, mat, smoke };
    }
    // 見つけもの: 浜のかにが温度計を運ぶ
    { const g = new THREE.Group(), p = [at(ball(0.34), '#d8502c', [0, 0.2, 0], null, [1.3, 0.6, 1])];
      for (const e of [-1, 1]) { for (let k = 0; k < 3; k++) p.push(stick([e * 0.3, 0.2, k * 0.2 - 0.2], [e * 0.68, 0.02, k * 0.3 - 0.3], 0.035, '#c84020')); p.push(at(ball(0.15), '#e86040', [e * 0.45, 0.36, 0.34]), at(ball(0.07), '#201010', [e * 0.13, 0.46, 0.24])); }
      p.push(stick([-0.5, 0.46, 0.35], [0.6, 0.62, 0.35], 0.05, '#e8f0f4'), at(ball(0.09), '#e82010', [-0.55, 0.45, 0.35]));
      g.add(solid(p)); add(g); anim.push((t) => { const x = 29.5 + Math.sin(t * 0.35) * 2.2, z = 35.4; g.position.set(x, H(x, z), z); g.rotation.z = Math.sin(t * 11) * 0.06; });
    }
    // 朝の霧
    const fog = cloudPoints(70, '#e8f0f0', 6, 0.16); add(fog); this.fog = fog;
    anim.push((t) => { const A = fog.geometry.attributes.position; for (let i = 0; i < A.count; i++) A.setXYZ(i, 4 + ((i * 53) % 40) + Math.sin(t * 0.2 + i) * 1.5, 0.3 + (i % 5) * 0.35, 14 + ((i * 29) % 30)); A.needsUpdate = true; });

    // ── 2 しまの谷。道の奥に、ケーキのように色の層を重ねた台地を連ねる
    const wall = (pts, high, depth) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), P2 = [], col = [], n = Math.ceil(curve.getLength() / 1.3);
      const STRIPE = ['#a84c3c', '#e8c080', '#8c7468', '#d07c48', '#f0dcb0'];
      for (let i = 0; i <= n; i++) {
        const u = i / n, q = curve.getPoint(u), R = depth * (0.62 + 0.18 * Math.sin(i * 2.3));
        const cx = q.x - depth * 0.95, cz = q.z - depth * 0.95, top = high * (0.62 + 0.38 * Math.abs(Math.sin(i * 1.7))) * Math.sin(clamp(u * 0.8 + 0.1) * Math.PI) ** 0.4;
        const hs = top / STRIPE.length, ring = (y, r) => Array.from({ length: 9 }, (_, k) => { const a = k * 0.698 + i, w = r * (1 + 0.14 * Math.sin(k * 2.7 + i * 3.1)); return [cx + Math.cos(a) * w, y, cz + Math.sin(a) * w]; });
        for (let j = 0; j < STRIPE.length; j++) {
          const r = R * (1.12 - j * 0.11), y = q.y - 1.2 + j * hs, A = ring(y, r), B = ring(y + hs, r * 0.94), c = C.set(STRIPE[(j + (i % 4 === 0 ? 1 : 0)) % STRIPE.length]).toArray();
          const tri = (...v) => { for (const p of v) { P2.push(...p); col.push(...c); } };
          for (let k = 0; k < 9; k++) { const m = (k + 1) % 9; tri(A[k], B[k], A[m]); tri(A[m], B[k], B[m]); tri(B[k], [cx, y + hs, cz], B[m]); }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, once('wallM', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }))); m.castShadow = m.receiveShadow = true; fixed.add(m);
    };
    wall([[9, 0.6, 25], [2, 1.6, 24.5], [-0.8, 2.6, 21], [-0.6, 3.4, 17]], 4.6, 2.2);
    wall([[1, 3.6, 9.5], [-4, 3.6, 8.6], [-9, 3.6, 9.2]], 3.8, 2);
    man(3, 8.6, 33, 2.6); man(0, 7.3, 26.4, 0.7);
    // 見つけもの: しまの崖の渦巻きの化石
    { const p = []; for (let k = 0; k < 34; k++) { const a = k * 0.42, q = 0.08 + k * 0.024; p.push(at(ball(0.05 + k * 0.004, 7, 5), '#fff4d8', [Math.cos(a) * q, Math.sin(a) * q, 0])); } put(p, 2.0, 4.2, 23.6).rotation.y = Math.PI / 2; }

    // ── 3 湯だな
    for (const [x, z, rad, h] of st.POOLS) {
      const wm = new THREE.MeshStandardMaterial({ color: '#52d0c0', transparent: true, opacity: 0.5, roughness: 0.12, emissive: '#0c4c48', emissiveIntensity: 0.5, depthWrite: false });
      const water = fx(new THREE.Mesh(new THREE.CircleGeometry(rad - 0.14, 32), wm)); water.rotation.x = -Math.PI / 2; water.position.set(x, h + 0.075, z); add(water);
      put([at(torus(rad, 0.13, 40), '#fff8e8', [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.7])], x, h + 0.09, z);
    }
    // 下の段々の湯
    for (const [x, z, rad, y] of [[-9, 20, 2.6, 2.2], [-14, 19.4, 3.2, 1.5], [-19.6, 19, 2.6, 0.9], [-12, 25, 3, 0.5], [-19, 25.4, 3.4, -0.2], [-25.5, 21, 2.8, 0.2], [-9.5, 6, 2, 3.1]]) {
      put([at(pole(rad, rad * 0.7, 3.4, 22), '#e4dccc', [0, -1.7, 0]), at(torus(rad, 0.2, 30), '#fbf6ea', [0, 0, 0], [Math.PI / 2, 0, 0]), at(new THREE.CircleGeometry(rad - 0.1, 30), '#48c4b8', [0, 0.04, 0], [-Math.PI / 2, 0, 0])], x, clamp(Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => H(x + Math.cos(k / 8 * TAU) * rad, z + Math.sin(k / 8 * TAU) * rad))) + 0.15, y, y + 1.8), z);
    }
    const steam = [[-12, 6.5, 2.6], [-17, 19, 1], [-13, 25, 0.6], [-26.5, 17, 1.4]].map(([x, z, y]) => { const s = cloudPoints(30, '#ffffff', 2.2, 0.26); add(s); return [s, [x, y, z]]; });
    anim.push((t) => steam.forEach(([s, b], i) => rise(s, t + i, b, 0.9, 4.5, 0.12)));
    man(1, -9.2, 9.4, 0.4, 3.6); man(2, -15.6, 16.2, 2.8, 2.6);
    // 見つけもの: 湯でゆでる卵のかご
    { const p = [at(torus(0.6, 0.09, 18), '#a87838', [0, 0.3, 0], [Math.PI / 2, 0, 0]), at(pole(0.6, 0.45, 0.36, 14), '#c89850', [0, 0.14, 0]), at(torus(0.62, 0.05, 16, Math.PI), '#a87838', [0, 0.3, 0])];
      for (const [x, z] of [[-0.24, 0], [0.22, 0.14], [0.05, -0.24]]) p.push(at(ball(0.2), '#fff6e8', [x, 0.42, z], null, [1, 1.3, 1]));
      put(p, -16, 2.75, 15.6); }

    // ── 4 溶岩の管。奥の壁から天井が半分かぶる
    {
      const pool = (rx, rz, x, z) => {
        const g = new THREE.CircleGeometry(1, 48), A = g.attributes.position;
        for (let i = 1; i < A.count; i++) { const a = (i % 48) / 48 * TAU, k = 1 + 0.16 * Math.sin(a * 5 + z) + 0.09 * Math.sin(a * 11 + x); A.setXY(i, A.getX(i) * k, A.getY(i) * k); }
        const m = lavaMat(rx / 3.5, rz / 3.5), o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.set(x, 10.6, z); o.scale.set(rx, rz, 1); add(o);
        anim.push((t) => m.map.offset.set(t * 0.018, Math.sin(t * 0.4) * 0.03));
      };
      pool(5.4, 4.2, -21.5, -5.2); pool(5.4, 5, -21.5, -20);
      const q = rng(53), stubs = [];
      for (let i = 0; i < 46; i++) {
        const x = i % 2 ? -18.2 + q() * 4.5 : -25.5 + q() * 10, z = i % 2 ? -24 + q() * 31 : [-1, -9.5, -15.5, -25][(i / 2) % 4] + q() * 2;
        for (let k = 0; k < 3; k++) { const px = x + [0, 0.8, 0.4][k], pz = z + [0, 0, 0.69][k], top = 10.9 + q() * (x > -18 ? 2.3 : 0.9); stubs.push(at(pole(0.46, 0.46, 3, 6), '#342c40', [px, top - 1.5, pz]), at(pole(0.4, 0.45, 0.07, 6), k ? '#5c5070' : '#746488', [px, top + 0.03, pz])); }
      }
      add(solid(stubs));
    }

    // 溶岩の管の奥側の壁。反り返った断面を道に沿ってつなぎ、縄もようの段をつける
    {
      const NZ = 90, NA = 18, P = [], I = [], seams = [], A0 = -0.75, A1 = 1.72;
      const floorY = (z) => mix(15, 17, ease(-18, -22, z));
      // 床の左端から頭の上まで丸く巻く。口の端は道の中ほどより手前で止め、玉を隠さない
      const wall = (z, a, inset = 0, j = 0) => {
        const bump = Math.sin(z * 1.3 + j * 0.9) * 0.22 + Math.sin(z * 3.7 - j * 2.1) * 0.1 + (j % 2) * 0.18 - inset;
        return V3(-21.6 - Math.cos(a) * (4.2 + bump), floorY(z) + 0.5 + Math.sin(a) * (a > 0 ? 3.9 + bump : 4.2), z);
      };
      for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NA; j++) wall(9.5 - i / NZ * 34, A0 + j / NA * (A1 - A0), 0, j).toArray(P, P.length);
      for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) { const k = i * (NA + 1) + j; I.push(k, k + 1, k + NA + 1, k + 1, k + NA + 2, k + NA + 1); }
      let g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
      g = g.toNonIndexed(); g.computeVertexNormals();
      const A = g.attributes.position, col = [];
      for (let t = 0; t < A.count; t++) {
        const s0 = t - t % 6, h = A.getY(s0) - floorY(A.getZ(s0));
        C.set(h < -0.2 ? '#a83818' : h < 0.7 ? '#70302c' : h < 2 ? '#4c3454' : h < 3.6 ? '#72608c' : '#4c3c5c').toArray(col, t * 3);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      fixed.add(new THREE.Mesh(g, once('tubeM', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, flatShading: true, side: THREE.DoubleSide }))));
      const line = (a, inset, r, c) => paintBy(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 35 }, (_, i) => wall(9.5 - i, a, inset))), 130, r, 5), () => c);
      seams.push(line(0, 0.34, 0.07, '#ff7018'), line(0.42, 0.34, 0.035, '#ffa030'));
      fixed.add(new THREE.Mesh(mergeGeometries(seams), glow()));
      // 口のふちの岩と、天井のつらら
      const teeth = [line(A1, 0.05, 0.26, '#8c789c')];
      for (let i = 0; i < 60; i++) {
        const z = 9 - i * 0.56, a = 1.18 + ((i * 7) % 11) / 11 * 0.54, p = wall(z, a, 0.15), len = Math.min(0.35 + ((i * 13) % 9) * 0.13, p.y - floorY(z) - 2.6);
        if (len > 0.2) teeth.push(at(cone(0.1 + len * 0.12, len, 6), ['#a890b0', '#887098', '#c0a8b8'][i % 3], [p.x, p.y - len / 2, p.z], [Math.PI, 0, 0]));
      }
      for (const z of [3, -9.6, -19]) teeth.push(paintBy(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => wall(z, i / 11 * 1.95, 0.25))), 24, 0.24, 6), () => '#806c94'));
      // 奥の出口。岩の輪のむこうから青い光
      const arc = (r, t) => torus(r, t, 28, Math.PI, 7);
      teeth.push(at(arc(4.15, 0.55), '#4c3c5c', [-21.6, 17, -24.6], null, [1, 1.05, 1]));
      for (let k = 1; k < 12; k++) teeth.push(at(new THREE.DodecahedronGeometry(0.6), k % 2 ? '#584868' : '#403450', [-21.6 + Math.cos(k / 12 * Math.PI) * 4.3, 17 + Math.sin(k / 12 * Math.PI) * 4.5, -24.7], [k, k, 0]));
      fixed.add(solid(teeth));
      add(new THREE.Mesh(mergeGeometries([at(arc(3.6, 0.13), '#80d8ff', [-21.6, 17, -24.4]), at(arc(3.25, 0.05), '#d0f4ff', [-21.6, 17, -24.5])]), glow()));
      const veil = new THREE.Mesh(new THREE.CircleGeometry(3.6, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#3090ff', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); veil.position.set(-21.6, 17, -24.8); add(fx(veil));
      const mistB = cloudPoints(30, '#90d8ff', 2.4, 0.3, true); add(mistB); anim.push((t) => rise(mistB, t, [-21.6, 16.6, -24.6], 2.2, 3.2, 0.1, 0));
    }
    // 床の割れ目の赤い光
    { const p = [], q = rng(5);
      for (let n = 0; n < 16; n++) { const z = n < 8 ? -1.6 + q() * 9 : -15.6 + q() * 7; let x = -23.6 + q() * 3.6, zz = z; for (let k = 0; k < 3; k++) { const x2 = clamp(x + q() * 0.9, -23.8, -19.2), z2 = zz + (q() - 0.5) * 0.9; p.push(stick([x, 15.008, zz], [x2, 15.008, z2], 0.02, '#ff5410', 4)); x = x2; zz = z2; } }
      add(new THREE.Mesh(mergeGeometries(p), glow())); }
    man(0, -18.3, 0.6, -0.8, H(-18.3, 0.6) + 0.1);

    // ── 5 火口。はるか下の赤い湖と、索道の柱
    { // すり鉢の内がわの地層。下から赤・赤紫・紫の 3 段
      const P = [], col = [], NA = 96, y0 = CRATER.y - 0.2;
      const at2 = (i, f) => {
        const a = i / NA * TAU, x = Math.cos(a), z = Math.sin(a), crest = mix(15, 10, (Math.cos(a - Math.PI / 4) + 1) / 2);
        const y = y0 + (crest - y0) * f + (f > 0 && f < 1 ? Math.sin(a * 7 + f * 9) * 0.25 : 0), r = CRATER.r + (y - CRATER.y + 0.5) / (crest - CRATER.y + 0.5) * (CRATER.rim - CRATER.r) - 0.3 - 0.25 * Math.abs(Math.sin(a * 24 + f * 5));
        return [CRATER.x + x * r, y, CRATER.z + z * r];
      };
      for (const [f0, f1, c0, c1] of [[0, 0.3, '#d84824', '#a82c20'], [0.3, 0.36, '#f8b878', '#f8b878'], [0.36, 0.62, '#a83468', '#802858'], [0.62, 0.68, '#e088a8', '#e088a8'], [0.68, 1, '#6840b0', '#48308c']])
        for (let i = 0; i < NA; i++) {
          const shade = 0.86 + 0.14 * ((i * 7) % 5) / 4;
          for (const [di, f, c] of [[0, f0, c0], [0, f1, c1], [1, f0, c0], [1, f0, c0], [0, f1, c1], [1, f1, c1]]) { P.push(...at2(i + di, f)); C.set(c).multiplyScalar(shade); col.push(C.r, C.g, C.b); }
        }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
    }
    { // 丸い溶岩の湖。真ん中が明るく縁が暗く、黒い皮がゆっくり回り、泡がふくらむ
      const R = CRATER.r + 0.8, g = new THREE.RingGeometry(0.01, R, 56, 14), A = g.attributes.position, col = [], c = new THREE.Color();
      const stops = [[0, '#ffe070'], [0.3, '#ffac20'], [0.6, '#f04c08'], [0.82, '#a01c08'], [1, '#380c10']];
      for (let i = 0; i < A.count; i++) {
        const x = A.getX(i), y = A.getY(i), u = clamp(Math.hypot(x, y) / R + wob(x * 0.9, y * 0.9) * 0.07), k = stops.findIndex((s) => s[0] >= u) || 1;
        c.set(stops[k - 1][1]).lerp(C.set(stops[k][1]), (u - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0])).toArray(col, col.length);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const lake = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); lake.rotation.x = -Math.PI / 2; lake.position.set(CRATER.x, CRATER.y, CRATER.z); add(lake);
      const q = rng(31), crusts = [0, 1, 2].map(() => { const o = new THREE.Group(); o.position.set(CRATER.x, CRATER.y + 0.06, CRATER.z); add(o); return { o, p: [] }; });
      for (let i = 0; i < 34; i++) {
        const u = 0.28 + 0.66 * Math.sqrt((i + 0.5) / 34), a = i * 2.4, size = 0.35 + u * u * 1.35 * (0.6 + q() * 0.5), disc = new THREE.CircleGeometry(1, 7), D = disc.attributes.position;
        for (let k = 1; k < D.count; k++) { const s = 0.7 + 0.5 * Math.abs(Math.sin(i * 3.1 + (k % 7) * 2.3)); D.setXY(k, D.getX(k) * s, D.getY(k) * s); }
        crusts[i % 3].p.push(at(disc, ['#240c10', '#341014', '#1c0a10'][i % 3], [Math.cos(a) * u * R * 0.95, q() * 0.03, Math.sin(a) * u * R * 0.95], [-Math.PI / 2, 0, q() * TAU], [size * 1.3, size * 0.8, 1]));
      }
      crusts.forEach(({ o, p }, i) => { o.add(solid(p)); anim.push((t) => { o.rotation.y = t * [0.035, -0.022, 0.015][i]; }); });
      const hot = new THREE.MeshBasicMaterial({ color: '#ffc848', toneMapped: false }), bubbles = [];
      for (let i = 0; i < 11; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), hot), a = i * 2.4, d = 1 + ((i * 37) % 11) * 0.55; o.position.set(CRATER.x + Math.cos(a) * d, CRATER.y + 0.02, CRATER.z + Math.sin(a) * d); add(o); bubbles.push(o); }
      anim.push((t) => bubbles.forEach((o, i) => { const k = (t * (0.22 + (i % 3) * 0.06) + i * 0.37) % 1, s = (0.35 + (i % 4) * 0.16) * Math.sin(Math.min(1, k * 1.15) * Math.PI) + 0.01; o.scale.set(s, s * 0.6, s); }));
      const fume = [[-48, -60], [-41, -61], [-45, -52]].map(([x, z]) => { const s = cloudPoints(22, '#f8c8b8', 2.4, 0.2); add(s); return [s, [x, CRATER.y + 0.3, z]]; });
      anim.push((t) => fume.forEach(([s, b], i) => rise(s, t + i * 2, b, 1.2, 6, 0.09)));
    }
    const smoke = [[-37, 3.5, -50], [-29, 3.5, -56], [-34, 3.5, -46]].map((b) => { const s = cloudPoints(26, '#d88078', 3.4, 0.2); add(s); return [s, b]; });
    anim.push((t) => smoke.forEach(([s, b], i) => rise(s, t + i * 3, b, 1.6, 13, 0.07, 0.6)));
    this.emb = cloudPoints(90, '#ffb040', 0.22, 0.9, true); add(this.emb);
    anim.push((t) => rise(this.emb, t, [CRATER.x, CRATER.y, CRATER.z], 7.5, 16, 0.09));
    const C0 = st.CABLE;
    for (const [z, e] of [[C0.z0 + 1.5, 1], [C0.z1 - 1.5, -1]]) {
      const p = [];
      for (const s of [-1, 1]) p.push(stick([s * 2.3, -2.5, 0], [s * 1.5, 4.2, 0], 0.16, '#8c5c34', 7), stick([s * 1.5, 4.2, 0], [s * 1.7, 0.2, e * 1.6], 0.07, '#8c5c34'));
      p.push(stick([-1.75, 3.9, 0], [1.75, 3.9, 0], 0.13, '#a87040', 7), at(torus(0.34, 0.09, 16), '#d8a040', [0, 3.6, 0], [0, Math.PI / 2, 0]));
      put(p, C0.x, 18, z);
    }
    fixed.add(solid([stick([C0.x, 21.62, C0.z0 + 1.5], [C0.x, 21.62, C0.z1 - 1.5], 0.045, '#e8d8c0')]));
    // 手回しの巻き車と回す隊員
    { const wheel = put([at(torus(0.85, 0.08, 20), '#c84028', [0, 0, 0], [0, Math.PI / 2, 0]), ...[0, 1, 2, 3].map((i) => at(box(0.07, 1.7, 0.09), '#d8a040', [0, 0, 0], [i * Math.PI / 4, 0, 0]))], -30.6, 19.1, -40.5);
      put([stick([0, 0, 0], [0, 1.1, 0], 0.12, '#5c3c28')], -30.6, 18, -40.5);
      anim.push((t, w) => { const m = w.movers.find((q) => q.skin === 'gondola'); wheel.rotation.x = m.s * 26; });
      man(2, -30.7, -38.8, -1.9, 18); }
    man(3, -27.6, -28.6, 0.9);
    // 火山の雲と稲光
    this.bolt = [];
    for (const [x, y, z] of [[-70, 34, -78], [-88, 38, -100], [-60, 30, -108]]) {
      const m = new THREE.MeshBasicMaterial({ color: '#c8b0ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), p = [];
      let a = [0, 0, 0]; for (let k = 0; k < 7; k++) { const b = [a[0] + Math.sin(k * 2.7 + x) * 1.6, a[1] - 1.5, a[2] + Math.cos(k * 1.9) * 0.8]; p.push(stick(a, b, 0.13 - k * 0.012, '#ffffff', 4)); a = b; }
      const o = fx(new THREE.Mesh(mergeGeometries(p), m)); o.position.set(x, y, z); add(o); this.bolt.push(m);
    }
    this.plume = cloudPoints(80, '#5c4454', 9, 0.5); add(this.plume); anim.push((t) => rise(this.plume, t, [P.x, P.y - 1, P.z], 2.4, 24, 0.035, 0.9));
    // 火口の奥の岩の歯
    const rocks = [];
    for (let i = 0; i < 17; i++) { const a = Math.PI * 0.62 + i / 16 * Math.PI * 1.25, x = CRATER.x + Math.cos(a) * (CRATER.rim + 1 + r() * 2), z = CRATER.z + Math.sin(a) * (CRATER.rim + 1 + r() * 2); if (z > -41 || Math.abs(x + 33) < 4 || (Math.abs(x - C0.x) < 6 && z < -60)) continue; rocks.push([x, H(x, z) - 0.4, z, 1.6 + r() * 1.6]); }
    add(rockClusters(rocks, '#4c3858', r));
    { // 湖の上を流れる薄い煙。下までの遠さを出す
      const m = new THREE.PointsMaterial({ color: '#b890d8', size: 4.5, map: tex('puff', 64), transparent: true, opacity: 0.2, depthWrite: false }), a = [];
      for (let i = 0; i < 26; i++) { const an = r() * TAU, d = 3 + r() * 8; a.push(CRATER.x + Math.cos(an) * d, CRATER.y + 2.5 + r() * 3, CRATER.z + Math.sin(an) * d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
      const haze = fx(new THREE.Points(g, m)); add(haze); anim.push((t) => { haze.position.x = Math.sin(t * 0.13) * 1.6; haze.position.z = Math.cos(t * 0.1) * 1.6; });
    }

    // ── 道のそばの岩は大きさ 3 段の固まりで
    const clump = (list, col) => add(rockClusters(list.map(([x, z, s]) => [x, H(x, z) - s * 0.2, z, s]), col, r));
    clump([[31.5, 34, 0.9], [13, 34.5, 0.7], [20.5, 36, 0.55], [32, 24, 1.2]], '#34303a');
    clump([[11.5, 33.6, 0.8], [8.8, 34.2, 0.6], [-1.5, 19.5, 1.1], [7, 20, 0.8]], '#a8684c');
    clump([[-6, 17.8, 0.7], [-25.8, 14, 0.9], [-18.5, 7.5, 0.7]], '#d0c4ac');
    clump([[-17.5, 4, 0.9], [-26.6, -8, 1.1], [-17.6, -13, 0.8], [-17.8, -27, 1.0]], '#2c2632');
    clump([[-30, -22.8, 0.9], [-37.5, -30, 1.0], [-39, -40, 1.3], [-27, -36, 0.8], [-40, -59, 1.2], [-27, -67, 1.0]], '#5c3c58');

    // ── 6 見晴らし台。望遠鏡と灯りと隊員
    
    { const p = [stick([0, 0, 0], [-0.4, 1.0, 0.1], 0.07, '#8c6c44'), stick([0, 0, 0], [0.4, 1.0, 0.1], 0.07, '#8c6c44'), stick([0, 0, -0.5], [0, 1.0, 0], 0.07, '#8c6c44'), at(pole(0.2, 0.28, 1.6, 12), '#d8a040', [-0.2, 1.25, -0.2], [1.25, 0.62, 0])];
      put(p, -46, 19.6, -69, metal()); }

    for (const [k, x, z] of [[0, -48.4, -69.2], [1, -50.4, -69.3], [2, -52.3, -68.4], [3, -52.4, -65], [0, -52.2, -62.8], [1, -44.8, -68.6]]) add(alive(doll(k, x, x > -45 ? 19.4 : 19.6, z, Math.atan2(-24, -28) , 1.05), anim, x));
    const lamps = [];
    for (let i = 0; i < 6; i++) { const x = -53 + i * 1.75, z = -70; lamps.push(stick([x, 19.6, z], [x, 20.7, z], 0.05, '#8c6c44')); }
    add(solid(lamps));
    add(new THREE.Mesh(mergeGeometries([0, 1, 2, 3, 4, 5].map((i) => at(ball(0.17), i % 2 ? '#ffb040' : '#ffe080', [-53 + i * 1.75, 20.85, -70]))), glow()));
    // 見つけもの: ハンモックで寝る隊員
    { const x = 30.6, z = 28.5, y = H(31.5, 28.5) + 0.2; put([stick([-0.2, 0, -1.6], [-0.2, 1.6, -1.6], 0.08, '#8c6c44'), stick([-0.2, 0, 1.6], [-0.2, 1.6, 1.6], 0.08, '#8c6c44'), at(torus(1.6, 0.07, 18, Math.PI), '#e8d0a0', [-0.2, 1.5, 0], [0, Math.PI / 2, 0], [1, 0.55, 1])], x, y, z);
      const d = doll(1, x - 0.2, y + 0.82, z - 0.7, 0, 0.9); d.rotation.set(Math.PI / 2, 0, 0); add(d); }

    // ── 締め: 本峰の火の噴水、海へ下る新しい溶岩、湯気と新しい陸
    const fin = new THREE.Group(); fin.visible = false; add(fin);
    const N = 900, sparks = cloudPoints(N, '#ff9a24', 1.7, 0.95, true), core = cloudPoints(520, '#ffdc90', 3.8, 0.85, true), halo = cloudPoints(60, '#c83410', 10, 0.22, true);
    fin.add(sparks, core, halo);
    const jet = (pts, t, a, up, wide) => {
      const A = pts.geometry.attributes.position, grow = ease(0, 2.5, a);
      for (let i = 0; i < A.count; i++) {
        const seed = (i * 0.618034) % 1, seed2 = (i * 0.754877) % 1, life = 4.2 + seed2 * 2.2, tt = (t + seed * life) % life, an = i * 2.4, side = wide * (0.15 + seed2) * grow, v = up * (0.7 + 0.3 * ((i * 0.3371) % 1)) * grow;
        A.setXYZ(i, P.x + Math.cos(an) * side * tt, P.y - 2 + v * tt - 4.2 * tt * tt, P.z + Math.sin(an) * side * tt);
      }
      A.needsUpdate = true;
    };
    const flows = [];
    for (const [dx, dz, ph] of [[-0.85, 0.52, 0], [0.45, 0.9, 1], [-0.95, -0.3, 2], [0.95, -0.32, 3]]) {
      const pts = [];
      for (let k = 0; k <= 26; k++) { const d = 2.5 + k * 1.55, x = P.x + dx * d - dz * Math.sin(k * 0.55 + ph) * 1.6, z = P.z + dz * d + dx * Math.sin(k * 0.55 + ph) * 1.6, y = Math.max(SEA + 0.15, H(x, z) + 0.45); pts.push(V3(x, y, z)); if (y <= SEA + 0.2) break; }
      const m = lavaMat(12, 1), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.75, 6); const o = new THREE.Mesh(g, m); o.scale.y = 1; fin.add(o);
      const end = pts[pts.length - 1], st2 = cloudPoints(60, '#f8d8d0', 7.5, 0.42); fin.add(st2);
      const land = []; for (let k = 0; k < 7; k++) land.push(at(new THREE.DodecahedronGeometry(1), '#2c2028', [end.x + Math.cos(k * 2.3) * (1 + k * 0.4), SEA, end.z + Math.sin(k * 2.3) * (1 + k * 0.4)], [k, k * 2, 0], [1.8 - k * 0.14, 0.5, 1.8 - k * 0.14]));
      const isle = solid(land); fin.add(isle);
      flows.push({ g, m, st2, end, isle, total: g.index.count });
    }
    this.fin = { g: fin, update(t, a) {
      jet(sparks, t, a, 26, 6); jet(core, t * 1.1, a, 24, 2.3); rise(halo, t, [P.x, P.y - 1, P.z], 3, 26 * ease(0, 3, a), 0.3, 0);
      for (const f of flows) { const k = ease(0.5, 7, a); f.g.setDrawRange(0, Math.floor(f.total * k / 36) * 36); f.m.map.offset.x = -t * 0.05; f.st2.visible = f.isle.visible = k > 0.85; rise(f.st2, t, [f.end.x, SEA, f.end.z], 2.6, 17, 0.12); f.isle.position.y = (ease(6, 10, a) - 1) * 0.8; }
    } };
    this.t0 = 0; this.fa = 0; this.dist = 0; this.k = null; this.kg = 0; this.set = 0; this.d0 = 0;
  },
  mood(t, w, { sun, fill, haze, bloom, scene, camera, dt }) {
    const b = w.ball, sky = scene.background, st = stage(), P = st.PEAK;
    const repaint = (k) => { if (sky?.image?.getContext && Math.abs((sky.userData.k ?? 0) - k) > 0.06) { sky.userData.k = k; paintSky(sky.image.getContext('2d'), sky.image.width, sky.image.height, k); sky.needsUpdate = true; } };
    const c = w.checkIndex;
    // 場所ごとの空と光。0 霧の朝 1 しまの谷 2 湯 3 溶岩の管 4 紫の夕方 5 夜
    const want = w.done || c >= 5 && b.z < -58 ? 5 : b.z < -24.5 ? 4 : b.z < 8 && b.y > 8 ? 3 : b.x < -5 && b.z < 22 ? 2 : b.x < 11 ? 1 : 0;
    this.k = this.k === null || w.t < 0.3 ? want : this.k + (want - this.k) * (1 - Math.exp(-1.2 * dt));
    const k = this.k; repaint(k);
    const i = Math.min(4, k | 0), f = clamp(k - i);
    const col = (a, out) => out.set(a[i]).lerp(C.set(a[i + 1]), f), num = (a) => mix(a[i], a[i + 1], f);
    col(['#e4f0f4', '#ffe4b0', '#f8fcf0', '#ff5030', '#e8a0d0', '#8ca4e8'], sun.color); sun.intensity = num([3.0, 3.0, 2.5, 0.55, 2.0, 1.1]);
    col(['#c0dce8', '#c8d0e0', '#b0e8e0', '#38202c', '#a080f0', '#4860a8'], fill.color); col(['#a8a4a8', '#a86840', '#78907c', '#e83c10', '#803458', '#38282c'], fill.groundColor); fill.intensity = num([1.9, 0.85, 1.0, 1.7, 1.1, 1.0]);
    bloom.strength = num([0.18, 0.22, 0.26, 0.62, 0.5, 0.6]);
    // 浜では低く構えて奥の本峰を入れ、索道では横から低くかごへ寄る。入口の見回し(遠い視点)では動かさない
    const g = w.movers.find((q) => q.skin === 'gondola');
    const riding = Math.hypot(b.x - g.px, b.z - g.pz) < 1.7 && Math.abs(b.y - g.py) < 2 && (g.going || g.s > 0.02 && g.s < 0.97);
    this.kg = w.t < 0.3 ? 0 : this.kg + ((riding ? 1 : 0) - this.kg) * (1 - Math.exp(-1.6 * dt));
    const len = camera.position.length(); if (!this.set || Math.abs(len - this.set) > 1e-3) this.d0 = len;
    const near = this.d0 < 50, beach = near && b.z > 24 ? ease(13, 25, b.x) : 0, ride = near ? this.kg : 0;
    const tube0 = near && b.y > 14 && b.y < 18 && b.x > -26 && b.x < -17 ? ease(9, 3, b.z) * ease(-27, -22, b.z) : 0;
    if (beach > 0.001 || ride > 0.001 || tube0 > 0.001) {
      const tube = tube0;
      const el = mix(mix(mix(0.606, 0.28, beach), 0.47, tube), 0.46, ride), az = mix(mix(Math.PI / 4, 1.0, tube), 0.34, ride), D = this.d0 * mix(mix(1, 1.12, tube), 0.4, ride);
      camera.position.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(D);
      camera.lookAt(-1.1 * tube, 5.4 * beach + 1.3 * tube - 0.6 * ride, -1.1 * tube); camera.fov = mix(30, 42, beach); camera.far = D + mix(110, 420, beach); camera.updateProjectionMatrix(); this.set = D;
    } else if (this.set) {
      camera.position.set(1, 0.98, 1).setLength(this.d0); camera.lookAt(0, 0, 0); camera.fov = 30; camera.far = this.d0 + 110; camera.updateProjectionMatrix(); this.set = 0;
    }
    this.far.g.visible = beach > 0.02; this.far.mat.opacity = beach; this.far.smoke.material.opacity = 0.5 * beach;
    const d = camera.position.length();
    col(['#c4d4d8', '#dcc8a0', '#c8e4dc', '#2c0c10', '#7c4868', '#141c40'], haze.color); haze.near = d + mix(num([0, 16, 12, 8, 22, 40]), 14, beach); haze.far = d + mix(num([44, 100, 80, 60, 130, 220]), 160, beach);
    col(['#88a4ac', '#3c84b0', '#2c94a4', '#401818', '#4c3c6c', '#142c50'], this.sea.color);
    this.clouds.forEach((m, n) => { col(['#e4ecec', '#fff0d8', '#f0fcfc', '#48202c', '#d890a0', '#384478'], m.color); });
    this.fog.visible = k < 1.2; this.fog.material.opacity = 0.1 * clamp(1.2 - k) * (1 - 0.8 * beach);
    this.plume.material.opacity = k < 2.5 ? 0.25 : 0.5;
    // 稲光は 1 回ずつ、間をあけて、やわらかく
    const n = Math.floor(t / 4.6), ph = t - n * 4.6;
    this.bolt.forEach((m, j) => { m.opacity = k > 3.3 && k < 4.7 && n % 3 === j && ph < 0.7 ? Math.sin(ph / 0.7 * Math.PI) * 0.8 : 0; });
    // 締め: 低い所から本峰の火の噴水を見上げる
    this.fa = w.done ? this.fa + dt : 0;
    const show = this.fa > 0.8;
    this.fin.g.visible = show;
    if (!show) { if (this.dist) { camera.position.setLength(this.dist); this.dist = 0; camera.fov = 30; camera.updateProjectionMatrix(); } return; }
    const a = this.fa - 0.8; this.fin.update(t, a);
    this.dist ||= d;
    const off = V3(-b.x, -b.y, -b.z), abs = (x, y, z) => V3(x, y, z).add(off);
    const fov = 2 * Math.atan(Math.tan(Math.PI / 7.4) * Math.max(1, 1.1 / camera.aspect)) * 180 / Math.PI, q = ease(0, 6, a);
    camera.clearViewOffset(); camera.fov = fov; camera.far = Math.max(camera.far, 600); camera.updateProjectionMatrix();
    camera.position.copy(abs(mix(-35, -33.5, q), mix(24, 23, q), mix(-46, -44, q))); camera.lookAt(abs(P.x + 4, P.y + 4, P.z + 4));
    haze.near = 110; haze.far = 420; haze.color.set('#1c2050'); bloom.strength = 0.55; sun.color.set('#ffb070'); sun.intensity = 1.7;
  },
};
