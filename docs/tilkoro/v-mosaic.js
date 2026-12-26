// かけらの海の見た目。床は石を1つずつ描いた絵、立つ絵は石のインスタンス
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const O = new THREE.Object3D();
const FACING = (() => { const b = V3(1, 0.98, 1).normalize(), x = V3(1, 0, -1).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();
const BALL = V3(0, 0, 0);
// 画面の位置（右、下）
const seen = (x, y, z) => [0.7071 * (x - z), 0.4025 * (x + z) - 0.822 * y];

// ───── 石を描く
const tone = (hex, r, amt = 0.07) => { const c = new THREE.Color(hex); c.offsetHSL((r() - 0.5) * 0.015, (r() - 0.5) * 0.08, (r() - 0.5) * amt * 2); return `#${c.getHexString()}`; };
const stone = (g, r, x, z, w, h, a, hex) => {
  const c = Math.cos(a), s = Math.sin(a), j = () => 0.78 + r() * 0.34;
  g.fillStyle = tone(hex, r); g.beginPath();
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], i) => { const u = p * w / 2 * j(), v = q * h / 2 * j(); g[i ? 'lineTo' : 'moveTo'](x + u * c - v * s, z + u * s + v * c); });
  g.fill();
};
// うねる列で地を敷く。col(x, z) が null の所は敷かない
const field = (g, r, [x0, z0, x1, z1], col, s = 0.14, amp = 0.12, freq = 1.7) => {
  for (let row = z0 - amp; row < z1 + amp; row += s) for (let x = x0 + (r() * s); x < x1; x += s) {
    const z = row + amp * Math.sin(x * freq + row * 0.35), c = col(x, z);
    if (c) stone(g, r, x, z, s * 0.9, s * 0.88, Math.atan(amp * freq * Math.cos(x * freq + row * 0.35)), c);
  }
};
// 線にそって並べる
const line = (g, r, pts, hex, s = 0.14, closed = false, w = 0.9) => {
  const q = closed ? [...pts, pts[0]] : pts; let left = s / 2;
  for (let i = 0; i + 1 < q.length; i++) {
    const [ax, az] = q[i], [bx, bz] = q[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax);
    for (; left < L; left += s) stone(g, r, ax + (bx - ax) * left / L, az + (bz - az) * left / L, s * w, s * 0.86, a, hex);
    left -= L;
  }
};
const ell = (cx, cz, rx, rz = rx, rot = 0, n = 48, a0 = 0, a1 = TAU) => Array.from({ length: n + (a1 - a0 < TAU ? 1 : 0) }, (_, i) => { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, z = Math.sin(a) * rz; return [cx + x * Math.cos(rot) - z * Math.sin(rot), cz + x * Math.sin(rot) + z * Math.cos(rot)]; });
const curve = (pts, n = 60, closed = false) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, 0, z)), closed).getPoints(n).map((p) => [p.x, p.z]);
// 輪郭にそって内側へ詰め、濃い縁を回す。col(k) は外から k 列目の色
const blob = (g, r, pts, col, rim, s = 0.13) => {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length, R = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz)));
  g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x, z)); g.closePath(); g.fillStyle = '#4a3a30'; g.fill();
  g.save(); g.clip();
  for (let k = 0; k * s < R; k++) { const f = 1 - (k + 0.5) * s / R; line(g, r, pts.map(([x, z]) => [cx + (x - cx) * f, cz + (z - cz) * f]), col(k), s, true); }
  g.restore();
  if (rim) line(g, r, pts, rim, s * 0.85, true);
};
const dot = (g, r, x, z, R, hex, rim, s = 0.09) => blob(g, r, ell(x, z, R, R, 0, 18), () => hex, rim, s);
const fish = (g, r, x, z, len, a, body, belly, rim = '#1d2038') => {
  const at = (u, v) => [x + Math.cos(a) * u * len - Math.sin(a) * v * len, z + Math.sin(a) * u * len + Math.cos(a) * v * len];
  blob(g, r, curve([[-0.3, 0], [-0.55, -0.22], [-0.48, 0], [-0.55, 0.22]].map(([u, v]) => at(u, v)), 24, true), () => belly, rim);
  blob(g, r, curve([[0.5, 0], [0.28, -0.19], [-0.08, -0.17], [-0.34, -0.03], [-0.34, 0.03], [-0.08, 0.17], [0.28, 0.19]].map(([u, v]) => at(u, v)), 36, true), (k) => (k % 3 === 2 ? belly : body), rim, len < 1.2 ? 0.09 : 0.12);
  dot(g, r, ...at(0.3, -0.05), len * 0.045, '#fff6da', '#141420', 0.05);
};
const leaf = (g, r, x, z, R, a, hex) => blob(g, r, curve([[1, 0], [0.45, -0.55], [0, -0.35], [-0.5, -0.6], [-0.55, 0], [-0.5, 0.6], [0, 0.35], [0.45, 0.55]].map(([u, v]) => [x + (Math.cos(a) * u - Math.sin(a) * v) * R, z + (Math.sin(a) * u + Math.cos(a) * v) * R]), 32, true), (k) => (k > 1 ? '#8fb04a' : hex), '#274a2a', 0.08);
const grapes = (g, r, x, z) => { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0.5, 1], [-0.5, 1], [0, 2], [0.5, -1], [-0.5, -1]]) dot(g, r, x + i * 0.2, z + j * 0.18, 0.11, j > 0 ? '#5a2a6e' : '#7a3c8c', '#2c1238', 0.06); };
const hound = (g, r, x, z, k, hex) => {
  const P = (u, v) => [x + u * k, z + v * k];
  blob(g, r, curve([[-0.5, -0.1], [-0.1, -0.22], [0.3, -0.18], [0.45, -0.34], [0.68, -0.3], [0.56, -0.18], [0.4, 0], [0.05, 0.02], [-0.3, -0.02]].map(([u, v]) => P(u, v)), 40, true), () => hex, null, 0.08);
  for (const l of [[[-0.45, -0.1], [-0.68, 0.14], [-0.9, 0.16]], [[-0.35, -0.02], [-0.42, 0.2], [-0.6, 0.3]], [[0.3, -0.05], [0.55, 0.1], [0.82, 0.12]], [[0.2, 0], [0.3, 0.22], [0.5, 0.3]], [[-0.5, -0.12], [-0.72, -0.3], [-0.86, -0.22]]]) line(g, r, l.map(([u, v]) => P(u, v)), hex, 0.08);
};
const bird = (g, r, x, z, k, hex, wing) => { const P = (u, v) => [x + u * k, z + v * k]; blob(g, r, curve([[-0.45, 0.05], [-0.1, -0.12], [0.25, -0.1], [0.5, 0], [0.2, 0.12], [-0.1, 0.12]].map(([u, v]) => P(u, v)), 28, true), () => hex, '#2a2030', 0.07); blob(g, r, curve([[-0.1, -0.08], [-0.25, -0.55], [0.0, -0.4], [0.2, -0.08]].map(([u, v]) => P(u, v)), 20, true), () => wing, '#2a2030', 0.07); };

// ───── 絵の置き場
const tile = (draw, [x0, z0, x1, z1], grout, px = 90) => {
  const c = document.createElement('canvas'); c.width = Math.min(2048, Math.ceil((x1 - x0) * px)); c.height = Math.min(2048, Math.ceil((z1 - z0) * px));
  const g = c.getContext('2d', { willReadFrequently: true }), sx = c.width / (x1 - x0), sz = c.height / (z1 - z0);
  g.fillStyle = grout; g.fillRect(0, 0, c.width, c.height); g.setTransform(sx, 0, 0, sz, -x0 * sx, -z0 * sz);
  draw(g, rng(Math.round(x0 * 13 + z0 * 7 + 1000)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData = { g, at: (x, z) => { const d = g.getImageData(Math.max(0, Math.min(c.width - 1, Math.round((x - x0) * sx))), Math.max(0, Math.min(c.height - 1, Math.round((z - z0) * sz))), 1, 1).data; return new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); } };
  return t;
};
const floorMat = (t, o) => phys({ map: t, bumpMap: t, bumpScale: 2.2, roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.35, ...o });

// 面ごとの絵。世界の x・z でそのまま描く
const PICT = {
  sand: ['#a98a62', (g, r, b) => {
    field(g, r, b, () => '#dcc08a', 0.15, 0.1);
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12; blob(g, r, curve([[0.5, 0], [1.3, -0.34], [2.05, 0], [1.3, 0.34]].map(([u, v]) => [3 + Math.cos(a) * u - Math.sin(a) * v, 3 + Math.sin(a) * u + Math.cos(a) * v]), 28, true), () => (k % 2 ? '#c4603a' : '#3f7a8a'), '#3a2a26'); }
    dot(g, r, 3, 3, 0.55, '#f1b43c', '#3a2a26', 0.11);
    for (const [R, c] of [[2.3, '#3a2a26'], [2.45, '#f4ead0'], [2.85, '#c4603a'], [3, '#3a2a26']]) line(g, r, ell(3, 3, R, R, 0, 90), c, 0.14, true);
    for (let k = 0; k < 26; k++) { const a = k * TAU / 26; dot(g, r, 3 + Math.cos(a) * 2.65, 3 + Math.sin(a) * 2.65, 0.1, k % 2 ? '#3f7a8a' : '#f1b43c', null, 0.07); }
    // 隠し。かたつむり
    line(g, r, curve([[0.95, 4.6], [1.1, 4.4], [1.3, 4.6], [1.05, 4.75], [0.85, 4.55], [1.1, 4.25], [1.5, 4.55], [1.55, 4.85], [1.9, 4.9]]), '#7a4a2a', 0.09);
  }],
  stairs: ['#6e4a36', (g, r, b) => {
    field(g, r, b, (x, z) => ['#c4603a', '#e6cf9c', '#a0472c', '#f4ead0'][((Math.floor((x + Math.abs(((z * 1.4) % 2 + 2) % 2 - 1) * 0.7) / 0.42) % 4) + 4) % 4], 0.14, 0);
    for (const z of [1.9, 4.1]) line(g, r, [[5.5, z], [11.5, z]], '#33241e', 0.14);
  }],
  sea: ['#1d4a6a', (g, r, b) => {
    field(g, r, b, (x, z) => (Math.sin(z * 2.6 + Math.sin(x * 0.9) * 2) > 0.86 ? '#8fd0cc' : x + Math.sin(z) > 19 ? '#1f6f8c' : '#2b83a0'), 0.14, 0.2, 2.1);
    for (const [x, z, l, a, c, d] of [[12.6, 3.6, 1.6, -0.2, '#e0803a', '#f6d27a'], [15.2, 4.4, 1.3, 2.9, '#d8d4c0', '#6a8ab0'], [17.2, 0.8, 1.9, 0.25, '#c9483a', '#f0b08a'], [18.2, 3.9, 1.2, 3.4, '#e9c04a', '#8a6a2a'], [20.8, 2.6, 1.7, -0.5, '#7aa860', '#e8e0a0'], [14.3, 1.6, 0.9, 0.5, '#f4ead0', '#e0803a'], [21.6, 4.2, 1, 2.6, '#c9483a', '#f4ead0']]) fish(g, r, x, z, l, a, c, d);
    for (const [x, z] of [[13.4, 1.4], [19, 5], [16.6, 3], [22, 1.6]]) for (let k = 0; k < 3; k++) line(g, r, ell(x + k * 0.22, z - k * 0.16, 0.1 - k * 0.02), '#d8f4ee', 0.07, true);
  }],
  shell: ['#7a3a3a', (g, r) => {
    const col = (x, z) => { const a = Math.atan2(z - 3, x - 26), d = Math.hypot(x - 26, z - 3); return d > 3 ? '#2f8a86' : Math.floor((a + Math.PI) * 24 / TAU) % 2 ? '#e8846a' : '#f4cdb0'; };
    for (let R = 0.12; R < 3.6; R += 0.14) line(g, r, ell(26, 3, R, R, R * 0.7, 64), '#f0b8a0', 0.14, true);
    for (let k = 0; k < 24; k++) { const a0 = k * TAU / 24; for (let R = 0.6; R < 3.55; R += 0.14) line(g, r, ell(26, 3, R, R, 0, 5, a0 + 0.02, a0 + TAU / 24 - 0.02), col(26 + Math.cos(a0 + 0.13) * R, 3 + Math.sin(a0 + 0.13) * R), 0.13); }
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.3, p = []; for (let i = 0; i < 14; i++) { const d = 0.6 + i * 0.16, t = a + Math.sin(i * 0.5) * 0.35 + (i > 8 ? (i - 8) ** 2 * 0.045 : 0); p.push([26 + Math.cos(t) * d, 3 + Math.sin(t) * d]); } line(g, r, p, '#3a1e3a', 0.19); line(g, r, p, '#a0426a', 0.12); line(g, r, p.slice(0, 9), '#f4a0a0', 0.06); }
    dot(g, r, 26, 3, 0.75, '#a0426a', '#3a1e3a', 0.13);
    line(g, r, ell(26, 3, 3.15, 3.15, 0, 90), '#f4ead0', 0.14, true);
  }],
  vine: ['#8a7a5a', (g, r, b) => {
    field(g, r, b, () => '#efe2bc', 0.15, 0.08);
    const stem = curve([[26, 6.6], [26.3, 8], [25.6, 9.8], [24.6, 11.4], [22.8, 11.6], [21, 12.3], [19.6, 10.8], [18, 10.6], [16.4, 11.8], [15.6, 11.4]], 160);
    line(g, r, stem, '#6a4426', 0.14); line(g, r, stem.map(([x, z]) => [x + 0.11, z + 0.1]), '#8a5c30', 0.11);
    stem.forEach(([x, z], i) => {
      if (i % 9 !== 4) return; const s = (i / 9) & 1 ? 1 : -1, [nx, nz] = stem[Math.min(160, i + 3)], a = Math.atan2(nz - z, nx - x) + s * 1.4;
      line(g, r, [[x, z], [x + Math.cos(a) * 0.45, z + Math.sin(a) * 0.45]], '#6a8a3a', 0.08);
      leaf(g, r, x + Math.cos(a) * 0.65, z + Math.sin(a) * 0.65, 0.34, a, s > 0 ? '#3f7a34' : '#5e8e30');
      if (i % 27 === 4) grapes(g, r, x - Math.cos(a) * 0.45, z - Math.sin(a) * 0.45);
      else line(g, r, ell(x - Math.cos(a) * 0.4, z - Math.sin(a) * 0.4, 0.2, 0.2, a, 20, 0, 4.8), '#6a8a3a', 0.07);
    });
  }],
  band: ['#5a2a22', (g, r, b) => {
    field(g, r, b, (x, z) => (Math.sin((x + Math.abs(((z % 1.6) + 1.6) % 1.6 - 0.8)) * 4) > 0.86 ? '#2a1210' : '#b03a26'), 0.14, 0.06);
    for (const [x, z] of [[15, 13.6], [14, 16], [13.6, 18.4], [15.2, 20.2]]) { dot(g, r, x, z, 0.22, '#1c100e', '#e0a040', 0.08); for (let k = 0; k < 4; k++) dot(g, r, x - 0.3 + k * 0.2, z - 0.38 - (k % 3 ? 0.1 : 0), 0.09, '#1c100e', null, 0.06); }
    const spine = curve([[15, 12.3], [15, 14.6], [13.4, 16.9], [13.9, 19], [15.8, 20.4], [16, 22]], 90);
    for (const [e, c] of [[-1.08, '#f4ead0'], [-0.9, '#2a1a16'], [0.9, '#2a1a16'], [1.08, '#f4ead0']]) line(g, r, spine.map(([x, z], i) => { const [ax, az] = spine[Math.max(0, i - 1)], [bx, bz] = spine[Math.min(90, i + 1)], l = Math.hypot(bx - ax, bz - az); return [x - (bz - az) / l * e, z + (bx - ax) / l * e]; }), c, 0.13);
  }],
  bridge: ['#4a443c', (g, r, b) => {
    field(g, r, b, () => '#efe8d4', 0.14, 0.05);
    for (const s of [-1, 1]) {
      const p = []; for (let x = 2.8; x < 11.2; x += 0.08) p.push([x, 29 + s * 0.55 * Math.sin(x * 2.4)]);
      line(g, r, p, '#23202a', 0.15); line(g, r, p.map(([x, z]) => [x, z + 0.14]), s > 0 ? '#b8382c' : '#2f6a8a', 0.14); line(g, r, p.map(([x, z]) => [x, z - 0.14]), '#e9b23c', 0.11);
    }
    for (let x = 4.45; x < 11; x += TAU / 4.8) dot(g, r, x, 29, 0.24, '#b8382c', '#23202a', 0.08);
    // 型を一度だけ崩す。輪の一つが魚の尾になる
    fish(g, r, 4.1, 29, 1.1, Math.PI, '#e9b23c', '#b8382c');
    for (const e of [-1, 1]) line(g, r, curve([[2.8, 29 + e * 1.15], [5, 29.4 + e * 1.15], [7, 28.3 + e * 1.05], [9.2, 29.8 + e * 1.05], [11.2, 29 + e * 1.2]], 90), '#23202a', 0.16);
  }],
  sun: ['#8a5a22', (g, r) => {
    for (let R = 0.12; R < 3.7; R += 0.14) line(g, r, ell(1.5, 40.5, R, R, R, 72), R < 1.1 ? '#f8d060' : R < 1.3 ? '#a8481e' : R > 3 ? '#c4603a' : '#f4e2b4', 0.14, true);
    for (let k = 0; k < 16; k++) { const a = k * TAU / 16, P = (d, t) => [1.5 + Math.cos(a + t) * d, 40.5 + Math.sin(a + t) * d]; blob(g, r, [P(1.35, -0.16), P(k % 2 ? 2.4 : 2.95, 0), P(1.35, 0.16), P(1.3, 0)], () => (k % 2 ? '#e8782a' : '#e9a82c'), '#7a3a18', 0.11); }
  }],
};
const BOX = { sand: [-0.2, -0.2, 6.2, 6.2], stairs: [5.4, 0.8, 11.7, 5.2], sea: [10.6, -1, 23.6, 7.4], shell: [22.4, -0.6, 29.6, 6.6], vine: [14.6, 6.4, 27.6, 13.4], band: [11.8, 11.9, 17.6, 22.4], bridge: [2.6, 26.8, 11.4, 31.4], sun: [-2.1, 36.9, 5.1, 44.1] };
const pics = {};
const pic = (k) => (pics[k] ||= tile((g, r) => PICT[k][1](g, r, BOX[k]), BOX[k], PICT[k][0], k === 'sea' || k === 'vine' ? 110 : 120));

// 床のマス用。4 マスで繰り返す
const CELL = {
  main: ['#6a7a74', (g, r, b) => field(g, r, b, (x, z) => { const u = (x % 1 + 1) % 1 - 0.5, v = (z % 1 + 1) % 1 - 0.5, d = Math.abs(u) + Math.abs(v); return d < 0.16 ? '#e9b23c' : d < 0.34 ? '#2f8aa0' : d < 0.46 ? '#23404c' : '#cfe4da'; }, 0.12, 0)],
  snow: ['#8a98ac', (g, r, b) => { field(g, r, b, () => '#e8eef6', 0.15, 0.14, TAU / 2); for (const [x, z] of [[0.7, 0.8], [2.8, 1.7], [1.5, 3.2], [3.5, 3.6]]) for (let k = 0; k < 6; k++) line(g, r, [[x, z], [x + Math.cos(k * TAU / 6) * 0.42, z + Math.sin(k * TAU / 6) * 0.42]], '#7aa8d0', 0.09); }],
  lawn: ['#5a6a3a', (g, r, b) => { field(g, r, b, () => '#8cb84e', 0.14, 0.14, TAU / 2); for (const [x, z] of [[0.6, 0.7], [2.6, 0.5], [1.7, 2.1], [3.4, 2.6], [0.7, 3.3], [2.5, 3.5]]) { for (let k = 0; k < 5; k++) dot(g, r, x + Math.cos(k * TAU / 5) * 0.17, z + Math.sin(k * TAU / 5) * 0.17, 0.11, '#f6b8c4', null, 0.07); dot(g, r, x, z, 0.08, '#f4d040', null, 0.06); } }],
  straw: ['#6a4228', (g, r, b) => { field(g, r, b, () => '#dca252', 0.14, 0.12, TAU / 2); for (const [x, z, a] of [[0.7, 0.9, 1], [2.7, 0.7, 2.6], [1.8, 2.2, 4], [3.3, 2.9, 0.4], [0.8, 3.2, 5]]) leaf(g, r, x, z, 0.4, a, '#b8442a'); }],
};
const made = {};
const once = (k, f) => (made[k] ||= f());
const cellMat = (n) => once('cell-' + n, () => { const k = CELL[n] ? n : 'main', t = tile((g, r) => CELL[k][1](g, r, [0, 0, 4, 4]), [0, 0, 4, 4], CELL[k][0]); t.flipY = false; return floorMat(t, { vertexColors: true }); });

// ───── 石のインスタンス
const M = {
  stone: () => once('stone', () => phys({ roughness: 0.5, clearcoat: 0.3 })),
  gold: () => once('gold', () => phys({ roughness: 0.24, metalness: 0.85, emissive: lin('#5a3408'), emissiveIntensity: 0.5 })),
  clay: () => once('clay', () => phys({ color: '#a9603c', roughness: 0.7 })),
  marble: () => once('marble', () => phys({ color: '#e9dcc0', roughness: 0.45, clearcoat: 0.3 })),
  wood: () => once('wood', () => phys({ color: '#6a4026', roughness: 0.6 })),
};
const cube = () => once('cube', () => new THREE.BoxGeometry(1, 1, 1));
const stones = (list, mat = M.stone(), shadow = true) => {
  const o = new THREE.InstancedMesh(cube(), mat, list.length), c = new THREE.Color();
  list.forEach((q, i) => { O.position.set(...q.p); if (q.q) O.quaternion.copy(q.q); else O.rotation.set(...(q.r || [0, 0, 0])); O.scale.set(...q.s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); o.setColorAt(i, q.c.isColor ? q.c : c.set(q.c)); });
  o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; return o;
};
const solid = (g, m, p, cast = true) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = cast; o.receiveShadow = true; return o; };

// 平らに描いた絵を石に写し取る。返すのは絵の中の位置（右、上）
const figure = (w, h, s, draw) => {
  const k = 100, c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
  const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); draw(g);
  const d = g.getImageData(0, 0, c.width, c.height).data, r = rng(Math.round(w * 97 + h * 31)), out = [];
  for (let row = -h / 2; row < h / 2; row += s) for (let x = -w / 2 + (r() * s); x < w / 2; x += s) {
    const y = row + 0.14 * Math.sin(x * 2 + row), i = (Math.floor((y + h / 2) * k) * c.width + Math.floor((x + w / 2) * k)) * 4;
    if (d[i + 3] > 128) out.push({ x, y: -y, a: -Math.atan(0.28 * Math.cos(x * 2 + row)), c: new THREE.Color().setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace).offsetHSL(0, 0, (r() - 0.5) * 0.09), tx: (r() - 0.5) * 0.3, ty: (r() - 0.5) * 0.3, s: s * (0.82 + r() * 0.2), r: r() });
  }
  return out;
};
const shape = (g, pts, fill, stroke, lw = 0.1) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
const disc = (g, x, y, R, fill, stroke, lw = 0.08) => shape(g, ell(x, y, R), fill, stroke, lw);
const standing = (list, at, scale = 1, depth = 0.1) => {
  const q = new THREE.Quaternion(), e = new THREE.Quaternion(), z = V3(0, 0, 1);
  return list.map((p) => { q.copy(FACING).multiply(e.setFromAxisAngle(z, p.a)).multiply(e.setFromEuler(new THREE.Euler(p.tx, p.ty, 0))); const v = V3(p.x * scale, p.y * scale, 0).applyQuaternion(FACING); return { p: [at[0] + v.x, at[1] + v.y, at[2] + v.z], q: q.clone(), s: [p.s * scale, p.s * scale, depth], c: p.c, r: p.r, x: p.x }; });
};
// 床に散った石が、順に起き上がって絵になる
// home を渡すと、クリアのあと床に戻って平らな絵になる
const riser = (kit, to, floor, order, when, mat, home) => {
  const r = rng(to.length), from = to.map((t) => ({ p: [floor[0] + (r() - 0.5) * floor[3], floor[1] + r() * 0.06, floor[2] + (r() - 0.5) * floor[4]], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (r() - 0.5) * 0.2, 0, r() * 6)) }));
  const o = stones(from.map((f, i) => ({ p: f.p, q: f.q, s: to[i].s, c: to[i].c })), mat, false), a = V3(0, 0, 0), b = V3(0, 0, 0), q = new THREE.Quaternion();
  let t0 = Infinity, t1 = Infinity, last = -1, was = 0;
  kit.anim.push((t, w) => {
    if (w.t < was - 0.01) { t0 = Infinity; last = -1; }
    was = w.t;
    if (t0 === Infinity && when(w)) t0 = t;
    t1 = home && w.done ? Math.min(t1, t) : Infinity;
    const age = t0 === Infinity ? -1 : t - t0, down = t - t1 - 2.5;
    if (age < 0 && last === age) return; last = age;
    for (let i = 0; i < to.length; i++) {
      const k = age < 0 ? 0 : ease(0, 1, age - order[i]), d = to[i];
      a.set(...from[i].p); b.set(...d.p); if (k >= 1) b.y += 0.05 * Math.sin(t * 2.2 - d.x * 1.3) * d.r;
      O.position.lerpVectors(a, b, k); O.position.y += Math.sin(k * Math.PI) * (0.6 + d.r); O.quaternion.copy(from[i].q).slerp(q.copy(d.q), k); O.scale.set(...d.s);
      const j = down > 0 ? ease(0, 1.8, down - d.r * 0.8) : 0;
      if (j) { O.position.lerp(a.set(...home[i].p), j); O.position.y += Math.sin(j * Math.PI) * (1 + d.r * 2); O.quaternion.slerp(home[i].q, j); O.scale.lerp(a.set(...home[i].s), j); }
      O.updateMatrix(); o.setMatrixAt(i, O.matrix);
    }
    o.instanceMatrix.needsUpdate = true;
  });
  return o;
};

// ───── 床（面）
const RIM = { sand: ['#c4603a', '#f4ead0'], stairs: ['#a0472c', '#e6cf9c'], sea: ['#f4ead0', '#1f5f86', '#8fd0cc'], shell: ['#f4ead0', '#e8846a'], vine: ['#6a8a3a', '#7a3c8c', '#efe2bc'], band: ['#2a1a16', '#f4ead0'], bridge: ['#23202a', '#efe8d4', '#b8382c'], sun: ['#e9b23c', '#c4603a', '#f8e0a0'] };
const sheet = (s, kit) => {
  const k = s.skin, t = pic(k), [x0, z0, x1, z1] = BOX[k], nu = s.nu, nv = s.nv, W = nu + 1, N = W * (nv + 1), g = new THREE.Group();
  const P = new Float32Array(N * 3), uv = new Float32Array(N * 2), up = [];
  s.pts.forEach((p, n) => { P.set(p, n * 3); uv.set([(p[0] - x0) / (x1 - x0), (p[2] - z0) / (z1 - z0)], n * 2); });
  const d = (a, b, c) => P[a * 3 + c] - P[b * 3 + c];
  let flip = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; flip += d(a + 1, a, 2) * d(a + W, a, 0) - d(a + 1, a, 0) * d(a + W, a, 2); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, c = a + W + 1; for (const [x, y] of [[a + 1, c], [c, a + W]]) up.push(a, ...(flip < 0 ? [y, x] : [x, y])); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(up); geo.computeVertexNormals();
  const top = solid(geo, floorMat(t, { side: THREE.DoubleSide }), null, true); g.add(top);
  // へりの厚み
  const edge = []; const loop = (ids) => { for (let i = 0; i + 1 < ids.length; i++) edge.push([ids[i], ids[i + 1]]); };
  if (s.round) loop(Array.from({ length: W }, (_, i) => nv * W + i));
  else { loop(Array.from({ length: W }, (_, i) => i)); loop(Array.from({ length: W }, (_, i) => nv * W + i)); loop(Array.from({ length: nv + 1 }, (_, j) => j * W)); loop(Array.from({ length: nv + 1 }, (_, j) => j * W + nu)); }
  const SP = new Float32Array(edge.length * 12), su = new Float32Array(edge.length * 8), si = [];
  edge.forEach((_, e) => { const o = e * 4; si.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); su.set([0, 0, 0.12, 0, 0, 0.12, 0.12, 0.12], e * 8); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(SP, 3)); sg.setAttribute('uv', new THREE.BufferAttribute(su, 2)); sg.setIndex(si);
  const sides = () => { edge.forEach(([a, b], e) => { const o = e * 12; for (const [n, p, down] of [[0, a, 0], [1, b, 0], [2, a, 0.34], [3, b, 0.34]]) { SP[o + n * 3] = P[p * 3]; SP[o + n * 3 + 1] = P[p * 3 + 1] - down; SP[o + n * 3 + 2] = P[p * 3 + 2]; } }); sg.computeVertexNormals(); sg.attributes.position.needsUpdate = true; };
  sides(); g.add(solid(sg, side(), null, false));
  // へりの立った石と、玉が通ると跳ねる床の石
  const r = rng(N), mid = Math.floor(nv / 2) * W; let len = 0;
  for (let i = 0; i < nu; i++) len += Math.hypot(d(mid + i + 1, mid + i, 0), d(mid + i + 1, mid + i, 2));
  if (s.round) len = 2 * Math.hypot(d(nv * W, 0, 0), d(nv * W, 0, 2));
  const lift = (p, u, v) => (s.move ? p[1] + s.move(kit.world.t, u, v) : p[1]);
  const rim = [], cols = RIM[k], vs = s.round ? [1] : [0, 1];
  for (const v of vs) { const n = Math.floor((s.round ? len * Math.PI : len) / 0.26); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = s.at(u, v), q = s.at(Math.min(1, u + 0.01), v); rim.push({ u, v, base: p, a: Math.atan2(-(q[2] - p[2]), q[0] - p[0]), h: 0.09 + r() * 0.05, c: tone(cols[i % cols.length], r) }); } }
  const rimO = stones(rim.map((q) => ({ p: [q.base[0], q.base[1], q.base[2]], r: [0, q.a, 0], s: [0.2, q.h, 0.15], c: q.c })), M.stone(), false); g.add(rimO);
  const loose = [], across = s.round ? Math.round(len / 2 / 0.6) : 5, alongN = Math.round((s.round ? len * 2.2 : len) / 0.55);
  for (let i = 0; i < alongN; i++) for (let j = 0; j < across; j++) { const u = (i + r()) / alongN, v = 0.08 + 0.84 * (j + r()) / across, p = s.at(u, v); loose.push({ u, v, p, c: t.userData.at(p[0], p[2]).offsetHSL(0, 0.04, 0.03), a: r() * 3, r: r(), k: 0 }); }
  const lo = stones(loose.map((q) => ({ p: [q.p[0], q.p[1] - 0.05, q.p[2]], r: [0, q.a, 0], s: [0.14, 0.05, 0.13], c: q.c })), M.stone(), false); g.add(lo);
  let moved = 0;
  kit.anim.push((tm, w) => {
    if (s.move) {
      let changed = 0; for (let n = 0; n < N; n++) { if (Math.abs(P[n * 3 + 1] - s.pts[n][1]) > 1e-4) { P[n * 3 + 1] = s.pts[n][1]; changed = 1; } }
      if (changed) { geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); sides(); rim.forEach((q, i) => { O.position.set(q.base[0], lift(q.base, q.u, q.v), q.base[2]); O.rotation.set(0, q.a, 0); O.scale.set(0.2, q.h, 0.15); O.updateMatrix(); rimO.setMatrixAt(i, O.matrix); }); rimO.instanceMatrix.needsUpdate = true; moved = 1; }
    }
    let dirty = 0;
    for (let i = 0; i < loose.length; i++) {
      const q = loose[i], dx = q.p[0] - BALL.x, dz = q.p[2] - BALL.z, near = dx * dx + dz * dz, want = near < 3.2 && near > 0.16 && Math.abs(q.p[1] - BALL.y) < 1.4 ? 1 : 0;
      if (!want && q.k < 0.003 && !moved) continue;
      q.k += (want - q.k) * (want ? 0.14 : 0.035); dirty = 1;
      const h = q.k * (0.22 + q.r * 0.42);
      O.position.set(q.p[0], lift(q.p, q.u, q.v) - 0.02 + h, q.p[2]); O.rotation.set(q.k * (q.r - 0.5) * 2.4, q.a + q.k * 2, q.k * (0.5 - q.r)); O.scale.set(0.14, 0.05, 0.13); O.updateMatrix(); lo.setMatrixAt(i, O.matrix);
    }
    if (dirty) lo.instanceMatrix.needsUpdate = true;
  });
  return g;
};
const side = () => once('side', () => { const t = tile((g, r) => { for (let z = 0; z < 4; z += 0.2) for (let x = r() * 0.2 - 0.2; x < 4; x += 0.3) stone(g, r, x, z + 0.1, 0.27, 0.17, 0, ['#c08a58', '#a96a44', '#d8b07a', '#8a5a3e'][Math.floor(r() * 4)]); }, [0, 0, 4, 4], '#5a3a28', 64); return floorMat(t, { side: THREE.DoubleSide }); });

// ───── 動くもの
const fishFig = () => once('fishFig', () => figure(1.5, 1.05, 0.09, (g) => { shape(g, curve([[-0.38, 0], [-0.72, -0.4], [-0.58, 0], [-0.72, 0.4]], 30, true), '#f6d27a', '#3a1e28', 0.07); shape(g, curve([[0.72, 0.02], [0.36, -0.38], [-0.14, -0.32], [-0.42, 0], [-0.14, 0.32], [0.36, 0.38]], 40, true), '#e8652c', '#3a1e28', 0.08); for (const x of [-0.12, 0.1]) { g.strokeStyle = '#f6d27a'; g.lineWidth = 0.09; g.beginPath(); g.arc(x - 0.15, 0, 0.3, -0.9, 0.9); g.stroke(); } disc(g, 0.42, -0.08, 0.11, '#fff8e0', '#141420', 0.06); disc(g, 0.44, -0.08, 0.04, '#141420'); }));
const MOVER = {
  swim(m, kit) {
    const o = new THREE.Group(), foam = []; const r = rng(31);
    for (let i = 0; i < 70; i++) { const a = r() * TAU, q = 0.2 + r() * 0.28, h = r() * r() * 0.6; foam.push({ p: [Math.cos(a) * q, h, Math.sin(a) * q], r: [r() * 3, a, r()], s: [0.13, 0.13, 0.1], c: ['#8fd0cc', '#2b83a0', '#f4ead0'][i % 3] }); }
    const body = stones(standing(fishFig(), [0, 0.68, 0], 1.05, 0.11)); o.add(solid(new THREE.CylinderGeometry(0.34, 0.44, 0.34, 10), M.marble(), [0, 0.17, 0]), stones(foam), body);
    kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); body.position.y = 0.05 * Math.sin(t * 5); }); return o;
  },
  tentacle(m, kit) {
    const o = new THREE.Group(), list = [], r = rng(5);
    for (const e of [-1, 1]) for (let i = 0; i < 30; i++) { const u = i / 30, x = e * (0.45 + u * (m.len - 0.45)), R = 0.2 - 0.07 * u; for (let k = 0; k < 7; k++) { const a = k * TAU / 7 + i * 0.3; list.push({ p: [x, 0.3 + Math.sin(a) * R * 0.9, Math.cos(a) * R * 0.7], r: [a, 0, 0], s: [0.13, 0.1, 0.1], c: tone(Math.sin(a) < -0.3 ? '#f4b0a0' : i % 4 < 2 ? '#a0426a' : '#c25a7c', r) }); } }
    for (let i = 0; i < 260; i++) { const y = 1 - (i / 260) * 1.1, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; O.position.set(Math.cos(a) * q * 0.55, 0.42 + y * 0.66, Math.sin(a) * q * 0.55); O.lookAt(O.position.x * 2, O.position.y * 2 - 0.42, O.position.z * 2); list.push({ p: O.position.toArray(), q: O.quaternion.clone(), s: [0.15, 0.15, 0.08], c: tone(i % 9 < 2 ? '#c25a7c' : '#a0426a', r) }); }
    const head = stones(list); o.add(head);
    const eyes = stones(standing(figure(0.9, 0.34, 0.06, (g) => { for (const x of [-0.24, 0.24]) { disc(g, x, 0, 0.15, '#fff6d0', '#241020', 0.05); disc(g, x, 0.02, 0.06, '#241020'); } }), [0, 0.62, 0], 1, 0.08), M.stone(), false), face = new THREE.Group(); face.add(eyes); eyes.position.set(0.4, 0.14, 0.4); o.add(face);
    kit.anim.push(() => { o.position.set(m.x, m.y, m.z); o.rotation.y = m.yaw; face.rotation.y = -m.yaw; }); return o;
  },
  grape(m, kit) {
    const o = new THREE.Group(), berry = new THREE.SphereGeometry(0.12, 8, 6), a = [], r = rng(Math.round(m.x * 10));
    for (const [n, y, R] of [[7, 0.55, 0.24], [8, 0.37, 0.27], [6, 0.2, 0.18], [1, 0.07, 0], [1, 0.68, 0]]) for (let i = 0; i < n; i++) a.push(berry.clone().translate(Math.cos(i * TAU / n + y * 9) * R, y, Math.sin(i * TAU / n + y * 9) * R));
    o.add(solid(mergeGeometries(a), once('grapeM', () => phys({ color: '#6a2f86', roughness: 0.18, clearcoat: 1 }))));
    o.add(stones([0, 1, 2, 3, 4].map((i) => ({ p: [Math.cos(i * 1.4) * 0.2, 0.76 + r() * 0.05, Math.sin(i * 1.4) * 0.2], r: [0.3, -i * 1.4, 0.2], s: [0.28, 0.04, 0.18], c: tone('#4f8a34', r) }))));
    o.position.set(m.px, m.py, m.pz); return o;
  },
  press(m, kit) {
    const o = basketBase(m, kit, '#8a5a34', ['#6a2f86', '#c4603a']);
    const rope = []; for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9]]) for (let i = 0; i < 16; i++) rope.push({ p: [x, 0.2 + i * 0.2, z], s: [0.07, 0.17, 0.07], c: '#c8a860' }); o.add(stones(rope, M.stone(), false));
    return o;
  },
  birds(m, kit) {
    const o = basketBase(m, kit, '#c4603a', ['#f4ead0', '#3f7a8a']), flock = [];
    const fig = (body, wing) => figure(1.4, 0.9, 0.065, (g) => { shape(g, curve([[-0.66, 0.06], [-0.2, -0.12], [0.22, -0.14], [0.4, -0.26], [0.68, -0.2], [0.44, -0.04], [0.12, 0.16], [-0.3, 0.14]], 40, true), body, '#2a1a30', 0.07); shape(g, [[-0.1, -0.06], [-0.36, -0.42], [0.04, -0.3], [0.2, -0.06]], wing, '#2a1a30', 0.06); disc(g, 0.44, -0.18, 0.04, '#141420'); });
    const F = [fig('#f4ead0', '#3f7a8a'), fig('#2f6a8a', '#e9b23c'), fig('#c9483a', '#f4ead0')];
    [[-1.3, 2.1, 0.2], [0.2, 2.6, -1.1], [1.3, 2.2, 0.4], [-0.4, 3.1, 0.6]].forEach((p, i) => { const b = stones(standing(F[i % 3], [0, 0, 0], 1.4, 0.08), M.stone(), false); b.position.set(...p); o.add(b); flock.push({ b, p }); });
    const thread = []; for (const { p } of flock) for (let i = 1; i < 12; i++) thread.push({ p: [p[0] * i / 12, 0.1 + (p[1] - 0.2) * i / 12, p[2] * i / 12], s: [0.045, 0.045, 0.045], c: '#f8d060' }); o.add(stones(thread, M.gold(), false));
    kit.anim.push((t) => { flock.forEach(({ b, p }, i) => { b.position.y = p[1] + 0.14 * Math.sin(t * 7 + i * 1.7); b.scale.y = 1 + 0.22 * Math.sin(t * 14 + i * 3.4); }); });
    return o;
  },
};
const basketBase = (m, kit, wall, cols) => {
  const o = new THREE.Group(), list = [], r = rng(8);
  o.add(solid(new THREE.BoxGeometry(m.hw * 2, m.th * 2, m.hd * 2), M.wood(), [0, -m.th - 0.001, 0]));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const d = Math.max(Math.abs(i - 5.5), Math.abs(j - 5.5)); list.push({ p: [(i - 5.5) * 0.155, -0.012, (j - 5.5) * 0.155], s: [0.14, 0.03, 0.14], c: tone(d > 5 ? cols[0] : d > 3.5 ? cols[1] : d < 1.6 ? '#e9b23c' : '#e6cf9c', r) }); }
  o.add(stones(list, M.stone(), false));
  const walls = {};
  for (const [k, sx, sz] of [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]]) { const q = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { const u = (i - 4.5) * 0.188; q.push({ p: [sx ? sx * (m.hw - 0.05) : u, 0.09 + j * 0.17, sz ? sz * (m.hd - 0.05) : u], s: [sx ? 0.1 : 0.17, 0.14, sz ? 0.1 : 0.17], c: tone((i + j) % 2 ? wall : '#e6cf9c', r) }); } walls[k] = stones(q); o.add(walls[k]); }
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].scale.y = m.open.includes(k) ? 0.12 : 1; });
  return o;
};

// ───── 四季の顔
const face = (i, shut) => tile((g, r) => {
  const hair = [['#7a8ab0', '#aebcd6'], ['#8a5a30', '#b07a3a'], ['#c88a2a', '#e8b840'], ['#7a3020', '#a8481e']][i];
  dot(g, r, 2, 2, 1.85, ['#3a5a8a', '#4a8a5a', '#2f8aa0', '#8a4a2a'][i], '#f4ead0', 0.12);
  blob(g, r, ell(2, 1.95, 1.18, 1.3), (k) => hair[k % 2], '#2a1a18', 0.11);
  blob(g, r, ell(2, 2.12, 0.82, 1.02), (k) => (k % 4 === 1 ? '#f0c8a0' : '#f6dcba'), '#7a4a34', 0.1);
  for (const s of [-1, 1]) {
    line(g, r, curve([[2 + s * 0.62, 1.62], [2 + s * 0.36, 1.5], [2 + s * 0.12, 1.66]], 12), '#5a3420', 0.07);
    if (shut) line(g, r, curve([[2 + s * 0.54, 1.9], [2 + s * 0.34, 2.0], [2 + s * 0.16, 1.9]], 12), '#2a1a18', 0.07);
    else { dot(g, r, 2 + s * 0.35, 1.9, 0.14, '#fffaf0', '#2a1a18', 0.05); dot(g, r, 2 + s * 0.35, 1.91, 0.065, '#3a2a4a', null, 0.04); }
    dot(g, r, 2 + s * 0.48, 2.34, 0.15, '#e8907a', null, 0.06);
  }
  line(g, r, [[2.02, 1.82], [1.96, 2.34], [2.1, 2.38]], '#b07050', 0.07);
  line(g, r, curve([[1.74, 2.64], [2, shut ? 2.82 : 2.72], [2.26, 2.64]], 14), '#b8382c', 0.09);
  for (let k = 0; k < 11; k++) {
    const a = Math.PI * (1.02 + k * 0.096), x = 2 + Math.cos(a) * 1.16, z = 1.9 + Math.sin(a) * 1.1;
    if (i === 0) { for (let n = 0; n < 6; n++) line(g, r, [[x, z], [x + Math.cos(n) * 0.2, z + Math.sin(n) * 0.2]], '#ffffff', 0.06); } else if (i === 1) { for (let n = 0; n < 5; n++) dot(g, r, x + Math.cos(n * 1.26) * 0.11, z + Math.sin(n * 1.26) * 0.11, 0.075, k % 2 ? '#f6b8c4' : '#ffffff', null, 0.05); dot(g, r, x, z, 0.05, '#f4d040', null, 0.04); }
    else if (i === 2) { line(g, r, [[x, z], [x + Math.cos(a) * 0.55, z + Math.sin(a) * 0.55]], '#f8d040', 0.09); dot(g, r, x + Math.cos(a) * 0.55, z + Math.sin(a) * 0.55, 0.08, '#e8a020', null, 0.05); } else if (k % 2) grapes(g, r, x, z - 0.1); else leaf(g, r, x, z, 0.28, a, '#c4603a');
  }
}, [0, 0, 4, 4], '#6a4a3a', 128);

// ───── 景色。古代の邸宅
const ROUTE = [[3, 3], [8, 3], [13.5, 3.6], [16.5, 2], [19.5, 3.8], [23, 3], [26, 3], [26, 8], [24.4, 11.2], [21.6, 11.9], [19, 10.6], [15, 11.5], [15, 14.6], [13.4, 17], [14, 19], [16, 21.5], [16, 26], [14, 29], [9, 29.8], [5, 29.4], [1, 27], [-4.5, 27], [-4.5, 31], [0.5, 31], [1.5, 35], [1.5, 40.5]];
// ROUTE の何番目までがどの場面か。朝、海、庭、夕、夜
const ZONE = (i) => (i < 2 ? 0 : i < 7 ? 1 : i < 12 ? 2 : i < 17 ? 3 : 4);
const zoneAt = (x, z) => { let best = 1e9, k = 0; ROUTE.forEach(([a, c], i) => { const d = (a - x) ** 2 + (c - z) ** 2; if (d < best) { best = d; k = i; } }); return ZONE(k); };
let ground = null;
const G = 0;
const SUN_AT = [4, 16.5], MID = [11, 21];
const stageFold = [];
// 床。遊ぶ間は場面ごとに3色
const playFloor = () => tile((g, r) => {
  const wave = (x, z) => Math.sin(z * 1.9 + Math.sin(x * 0.7) * 1.8);
  const col = [
    (x, z) => { const d = Math.abs(((x % 6) + 6) % 6 - 3) + Math.abs(((z % 6) + 6) % 6 - 3); return d < 1 ? '#a87038' : d > 3.8 ? '#f6e8c0' : d > 3.2 ? '#a87038' : '#e0c080'; },
    (x, z) => (wave(x, z) > 0.8 ? '#eef2ea' : wave(x, z) > 0.45 ? '#14385c' : '#2a6c94'),
    (x, z) => { const d = Math.hypot(((x % 7) + 7) % 7 - 3.5, ((z % 7) + 7) % 7 - 3.5); return d < 1.1 ? '#6a6c30' : d > 2.5 && d < 3 ? '#8a5a28' : '#d8b468'; },
    (x, z) => { const u = ((x + Math.abs(((z % 3) + 3) % 3 - 1.5)) % 2.4 + 2.4) % 2.4; return u < 0.55 ? '#1c1010' : u < 0.8 ? '#d8862e' : '#8e2a1c'; },
    (x, z) => { const d = Math.hypot(((x % 5) + 5) % 5 - 2.5, ((z % 5) + 5) % 5 - 2.5); return d > 1.7 && d < 2 ? '#2e3664' : d < 0.3 ? '#c89830' : '#141a38'; },
  ];
  field(g, r, [-22, -22, 42, 58], (x, z) => col[zoneAt(x + Math.sin(z) * 0.8, z + Math.sin(x) * 0.8)](x, z), 0.34, 0.14, 1.3);
}, [-22, -22, 42, 58], '#3a2c24', 25);
// 締めの床。太陽と海の丸い絵。通った道はそれを巡る帯
const bigPicture = () => tile((g, r) => {
  const [mx, mz] = MID, [sx, sz] = SUN_AT, B = [-9.6, -12, 31.6, 54], E = (x, z) => Math.hypot((x - mx) / 18, (z - mz) / 30);
  field(g, r, B, (x, z) => {
    const e = E(x, z), v = Math.sin(Math.hypot(x - sx, z - sz) * 1.5 + Math.sin(Math.atan2(z - sz, x - sx) * 14) * 1.1);
    return e > 1.08 ? '#e6d2a4' : e > 1.04 ? '#8e2a1c' : e > 1 ? '#f6ecd0' : v > 0.75 ? '#e8f0ec' : v > 0.35 ? '#164068' : '#2c7098';
  }, 0.36, 0.1, 1.3);
  for (const k of [1, 1.04, 1.08]) line(g, r, ell(mx, mz, 18 * k, 30 * k, 0, 160), '#1c1420', 0.36, true);
  for (const [x, z, a] of [[21, -2, 0.6], [23, 34, 2.4], [20, 41, 2.9], [9, 45, 3.5], [-4, 2, 5.5], [-3, 45, 3.9], [24, 18, 1.6], [9, -4, 0.1], [-5, 36, 4.4]]) fish(g, r, x, z, 5.2, a, '#e8a03a', '#f6e4b0');
  for (const [x, z] of [[-5.5, -7.5], [27.5, -7.5], [-5.5, 49.5], [27.5, 49.5]]) { dot(g, r, x, z, 2.2, '#8e2a1c', '#1c1420', 0.36); for (let k = 0; k < 8; k++) leaf(g, r, x + Math.cos(k * TAU / 8) * 1.2, z + Math.sin(k * TAU / 8) * 1.2, 0.9, k * TAU / 8, '#c8922e'); }
  // 太陽
  const ring = (R, c) => blob(g, r, ell(sx, sz, R, R, 0, 90), () => c, '#3a1c14', 0.36);
  ring(10.2, '#f4e6bc');
  for (let k = 0; k < 16; k++) { const a = k * TAU / 16, P = (d, t) => [sx + Math.cos(a + t) * d, sz + Math.sin(a + t) * d]; blob(g, r, [P(5.6, -0.19), P(k % 2 ? 7.9 : 9.8, 0), P(5.6, 0.19)], () => (k % 2 ? '#d8502a' : '#eea428'), '#3a1c14', 0.36); }
  ring(6, '#b83c24'); ring(5.3, '#f4a82c'); ring(4.2, '#f8cc50');
  // 道の帯
  const spine = curve(ROUTE, 420), off = (e) => spine.map(([x, z], i) => { const [ax, az] = spine[Math.max(0, i - 2)], [bx, bz] = spine[Math.min(420, i + 2)], l = Math.hypot(bx - ax, bz - az) || 1; return [x - (bz - az) / l * e, z + (bx - ax) / l * e]; });
  for (const [e, c] of [[-2.4, '#1c1420'], [-2.05, '#eea428'], [-1.7, '#f6ecd0'], [-1.35, '#f6ecd0'], [-1, '#8e2a1c'], [-0.65, '#f6ecd0'], [-0.3, '#f6ecd0'], [0.05, '#f6ecd0'], [0.4, '#f6ecd0'], [0.75, '#f6ecd0'], [1.1, '#8e2a1c'], [1.45, '#f6ecd0'], [1.8, '#f6ecd0'], [2.15, '#eea428'], [2.5, '#1c1420']]) line(g, r, off(e), c, 0.36);
  // 枠の帯模様
  const [x0, z0, x1, z1] = B, W = 2.4;
  field(g, r, B, (x, z) => {
    const dx = Math.min(x - x0, x1 - x), dz = Math.min(z - z0, z1 - z), d = Math.min(dx, dz); if (d > W) return null;
    if (d < 0.4 || d > W - 0.4) return '#1c1420'; if (d < 0.75 || d > W - 0.75) return '#f6ecd0';
    const along = dx < dz ? z : x, u = Math.abs(((along % 2.4) + 2.4) % 2.4 - 1.2) / 1.2, v = (d - 0.75) / (W - 1.5); return Math.abs(u - v) < 0.3 ? '#eea428' : v > u ? '#8e2a1c' : '#1f4f86';
  }, 0.3, 0, 1);
}, [-9.6, -12, 31.6, 54], '#3a2c24', 30);

// 壁画。腰板の上に、枠で区切った板と丸い絵
const fresco = (kind) => once('fresco-' + kind, () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), [base, field2, line2, dado] = { gold: ['#d8a850', '#f2dca0', '#8a4a24', '#9a3c24'], sea: ['#1f5f8a', '#eef0e6', '#123456', '#14385c'], red: ['#9c2c1c', '#160c0c', '#e0a040', '#140a0a'] }[kind];
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512); g.fillStyle = dado; g.fillRect(0, 380, 1024, 132); g.fillStyle = line2; g.fillRect(0, 368, 1024, 14); g.fillRect(0, 30, 1024, 12); g.fillRect(0, 56, 1024, 5);
  for (let i = 0; i < 3; i++) {
    const x = 52 + i * 340; g.fillStyle = field2; g.fillRect(x, 92, 240, 246); g.strokeStyle = line2; g.lineWidth = 10; g.strokeRect(x, 92, 240, 246); g.lineWidth = 3; g.strokeRect(x + 18, 110, 204, 210);
    g.fillStyle = base; g.beginPath(); g.arc(x + 120, 215, 62, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = line2; for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(x + 120 + Math.cos(k * TAU / 8) * 32, 215 + Math.sin(k * TAU / 8) * 32, 24, 9, k * TAU / 8, 0, TAU); g.fill(); }
    g.fillStyle = line2; g.fillRect(x + 282, 70, 14, 300); for (let y = 100; y < 360; y += 36) { g.beginPath(); g.ellipse(x + 289, y, 24, 7, y % 72 ? 0.6 : -0.6, 0, TAU); g.fill(); }
    g.fillStyle = field2; g.globalAlpha = 0.5; g.fillRect(x, 410, 240, 70); g.globalAlpha = 1; g.strokeRect(x, 410, 240, 70);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  return phys({ map: t, roughness: 0.75, clearcoat: 0.1 });
});
// 長さ方向が x（turn なら z）の壁。上に笠石
const wall = (g, kind, x, z, len, h, turn) => {
  const geo = new THREE.BoxGeometry(len, h, 0.6), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / (h * 2));
  const o = solid(geo, fresco(kind), [x, G + h / 2, z]), cap = solid(new THREE.BoxGeometry(len + 0.3, 0.35, 0.95), M.marble(), [x, G + h + 0.17, z]);
  if (turn) o.rotation.y = cap.rotation.y = Math.PI / 2; g.add(o, cap);
};
const column = (h) => once('col' + h, () => mergeGeometries([
  new THREE.BoxGeometry(1, 0.3, 1).translate(0, 0.15, 0), new THREE.CylinderGeometry(0.3, 0.4, h - 0.9, 12).translate(0, 0.3 + (h - 0.9) / 2, 0),
  new THREE.CylinderGeometry(0.52, 0.3, 0.34, 12).translate(0, h - 0.43, 0), new THREE.BoxGeometry(1.1, 0.26, 1.1).translate(0, h - 0.13, 0),
]));
const colonnade = (g, x, z, dx, dz, n, h, mat, beam) => {
  for (let i = 0; i < n; i++) g.add(solid(column(h), mat, [x + dx * i, G, z + dz * i]));
  const L = Math.hypot(dx, dz) * (n - 1) + 1, o = solid(new THREE.BoxGeometry(L, 0.55, 1.1), beam, [x + dx * (n - 1) / 2, G + h + 0.27, z + dz * (n - 1) / 2]); o.rotation.y = -Math.atan2(dz, dx); g.add(o);
};
// 石積みのアーチ1径間。原点は足もとのまん中、長さは x
const archGeo = (L, h, depth) => {
  const s = new THREE.Shape(), l = L / 2 + 0.02, tier = h > 5.2 ? h * 0.56 : h, a = Math.max(0.15, Math.min(L / 2 - 0.3, tier - 0.55)), sp = Math.max(0, tier - 0.4 - a);
  s.moveTo(-l, 0); s.lineTo(-a, 0); s.lineTo(-a, sp); s.absarc(0, sp, a, Math.PI, 0, true); s.lineTo(a, 0); s.lineTo(l, 0); s.lineTo(l, h); s.lineTo(-l, h);
  if (h > 5.2) { const b = Math.min(L / 2 - 0.45, h - tier - 0.9), q = new THREE.Path(), y = h - 0.45 - b; q.moveTo(-b, tier + 0.25); q.lineTo(b, tier + 0.25); q.lineTo(b, y); q.absarc(0, y, b, 0, Math.PI, false); q.lineTo(-b, tier + 0.25); s.holes.push(q); }
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 7 }), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
  return geo.translate(0, 0, -depth / 2);
};
const masonry = (hex) => once('mas' + hex, () => floorMat(side().map, { color: hex, side: THREE.DoubleSide }));
// pts は [x, 床の高さ, z]。道の下をアーチの列にする
const arcade = (g, hex, depth, pts) => {
  const parts = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, ay, az] = pts[k], [bx, by, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.5)), a = Math.atan2(bz - az, bx - ax);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; parts.push(archGeo(L / n, Math.min(ay + (by - ay) * i / n, ay + (by - ay) * (i + 1) / n) - 0.42 - G, depth).rotateY(-a).translate(mix(ax, bx, u), G, mix(az, bz, u))); }
  }
  g.add(solid(mergeGeometries(parts), masonry(hex)));
};
const rotunda = (g, hex, x, z, R, top) => arcade(g, hex, 0.5, Array.from({ length: 9 }, (_, i) => [x + Math.cos(i * TAU / 8) * R, top + 0.42, z + Math.sin(i * TAU / 8) * R]));
const scenery = (kit) => {
  const { group, anim } = kit, r = rng(23), fold = new THREE.Group(); group.add(fold); stageFold.push(fold);
  const slab = (t, [x0, z0, x1, z1], y, o) => { const m = floorMat(t, o); const q = solid(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), m, [(x0 + x1) / 2, y, (z0 + z1) / 2], false); const uv = q.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); group.add(q); return q; };
  // 外まわりの床
  const t = tile((g, q) => field(g, q, [0, 0, 8, 8], (x, z) => (Math.hypot((x % 4) - 2, (z % 4) - 2) % 1.3 < 0.28 ? '#6a5038' : '#86684a'), 0.27, 0.2, TAU / 4), [0, 0, 8, 8], '#3a2c22', 64);
  t.repeat.set(28, 28);
  ground = floorMat(t, { roughness: 0.85, clearcoat: 0 });
  group.add(solid(new THREE.PlaneGeometry(224, 224).rotateX(-Math.PI / 2), ground, [10, G - 0.05, 20], false));
  const play = slab(playFloor(), [-22, -22, 42, 58], G, { roughness: 0.7, clearcoat: 0.1, bumpScale: 1.2 });
  const last = slab(bigPicture(), [-9.6, -12, 31.6, 54], G + 0.07, { roughness: 0.6, clearcoat: 0.2, transparent: true, opacity: 0 });
  last.visible = false;
  stageFold.push({ play: play.material, last });
  // 道の足もと
  rotunda(group, '#f0d8a0', 3, 3, 2.3, 8.7);
  arcade(group, '#f0d8a0', 1.8, [[5.7, 9, 3], [8, 8.45, 3], [11.2, 7.8, 3]]);
  arcade(group, '#e4eef2', 2, [[11.2, 7.6, 3], [13.2, 7.35, 3.8], [16.4, 7.2, 2], [19.6, 7, 3.8], [22, 6.8, 3], [23.2, 6.5, 3]]);
  rotunda(group, '#e4eef2', 26, 3, 2.5, 6.4);
  arcade(group, '#d8b070', 1.5, [[26, 6.6, 6.4], [26, 6.4, 9], [24.4, 6.2, 11.2], [21.6, 5.95, 11.9], [19, 5.7, 10.6], [17.2, 5.45, 11.5], [16.2, 5.3, 11.5]]);
  arcade(group, '#a84430', 1.7, [[15, 3.8, 12.8], [15, 3.6, 14.6], [13.4, 3.45, 16.9], [13.9, 3.35, 19], [15.8, 3.25, 20.4], [16, 3.2, 21.6]]);
  arcade(group, '#8a88b0', 3, [[13, 7.2, 27.4], [13, 7.2, 30.6]]);
  arcade(group, '#8a88b0', 1.4, [[11, 5.6, 29], [7, 5.6, 29], [3, 5.6, 29]]);
  arcade(group, '#8a88b0', 0.8, [[-6.5, 7.2, 25.5], [2.5, 7.2, 25.5], [2.5, 7.2, 32.5], [-6.5, 7.2, 32.5], [-6.5, 7.2, 25.5]]);
  rotunda(group, '#f0d8a0', 1.5, 40.5, 2.5, 10.4);
  // 朝の広間
  wall(fold, 'gold', -2, -9.5, 20, 10, false); wall(fold, 'gold', -11.5, 0, 19, 10, true);
  colonnade(fold, -9, -7.5, 3.6, 0, 5, 8, M.marble(), M.clay()); colonnade(fold, -9.5, -4, 0, 3.6, 4, 8, M.marble(), M.clay());
  // 海の回廊
  wall(fold, 'sea', 21, -9.5, 26, 10.5, false); colonnade(fold, 10, -6.5, 3, 0, 8, 8.2, M.marble(), masonry('#e4eef2'));
  wall(fold, 'sea', 34.5, 1, 20, 9, true); colonnade(fold, 32.5, -5, 0, 3.2, 6, 7, M.marble(), M.marble());
  // 葡萄棚
  const leaves = [], bunch = [], posts = [];
  for (const [x0, z0, x1, z1, h] of [[5, 8.5, 11.5, 14.5, 4.6], [28.6, 8, 34, 17, 4.4], [19, 15, 25, 20, 2.6]]) {
    for (let x = x0; x <= x1 + 0.1; x += (x1 - x0) / 2) for (const z of [z0, z1]) posts.push(new THREE.CylinderGeometry(0.16, 0.2, h, 8).translate(x, G + h / 2, z));
    for (let x = x0; x <= x1 + 0.1; x += (x1 - x0) / 4) posts.push(new THREE.BoxGeometry(0.16, 0.16, z1 - z0 + 0.8).translate(x, G + h, (z0 + z1) / 2));
    for (let i = 0; i < 260; i++) leaves.push({ p: [x0 + r() * (x1 - x0), G + h + 0.1 + r() * 0.35, z0 + r() * (z1 - z0)], r: [(r() - 0.5), r() * 3, (r() - 0.5)], s: [0.55, 0.06, 0.42], c: tone(r() < 0.3 ? '#8a9a34' : '#4a6a24', r) });
    for (let i = 0; i < 14; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); for (let k = 0; k < 9; k++) bunch.push({ p: [x + (r() - 0.5) * 0.4 * (1 - k / 11), G + h - 0.1 - k * 0.09, z + (r() - 0.5) * 0.3], r: [r(), r(), r()], s: [0.2, 0.2, 0.2], c: tone('#6a2a70', r) }); }
  }
  fold.add(solid(mergeGeometries(posts), M.wood()), stones(leaves), stones(bunch));
  // 中庭の水盤
  const water = once('water', () => phys({ color: '#3a90a8', roughness: 0.08, clearcoat: 1 }));
  for (const [x, z, R] of [[-5, 18, 2.2], [31, 21, 3], [-4, 12, 2]]) fold.add(solid(new THREE.TorusGeometry(R, 0.32, 8, 40).rotateX(Math.PI / 2), M.marble(), [x, G + 0.6, z]), solid(new THREE.CylinderGeometry(R, R * 0.92, 0.55, 40), water, [x, G + 0.3, z]), solid(column(2.2), M.marble(), [x, G, z]));
  // 夕の壁。赤と黒
  wall(fold, 'red', -1.5, 15, 15, 8.5, true); colonnade(fold, 0.2, 9.5, 0, 3.7, 4, 6.5, masonry('#3a2020'), masonry('#c87830'));
  // 崩れかけた浴場のアーチ
  const ruin = [];
  for (const [x, z, turn, h, whole] of [[-12, 23, 1, 10, 1], [-12, 29, 1, 9, 0], [-12, 35, 1, 8, 1], [-12, 41, 1, 5.5, 0], [-6, 19, 0, 8.5, 1], [0, 19, 0, 6.5, 0]]) {
    const q = archGeo(5.6, h, 1.2); if (!whole) { const p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h - 0.1 && p.getX(i) > 0) p.setY(i, h * 0.72); q.computeVertexNormals(); }
    ruin.push(q.rotateY(turn * Math.PI / 2).translate(x, G, z));
  }
  fold.add(solid(mergeGeometries(ruin), masonry('#7a7a9a')));
  // 灯明
  const flame = once('flame', () => new THREE.MeshStandardMaterial({ color: '#ffd070', emissive: lin('#ff9a20'), emissiveIntensity: 2.6 })), tongues = [], stands = [];
  for (const [x, z, y] of [[-10.6, 26, 5], [-10.6, 32, 6], [-10.6, 38, 4.5], [-9, 20.6, 4], [-3, 20.6, 5.5], [3, 20.6, 4.5], [-8, 25, 6.5], [-8, 33, 6], [5, 26.6, 7.4], [9, 31.6, 7.4], [12, 25.4, 6.6], [5, 36, 5], [-3, 37, 4]]) {
    stands.push(new THREE.CylinderGeometry(0.07, 0.14, y, 6).translate(x, G + y / 2, z), new THREE.CylinderGeometry(0.36, 0.16, 0.2, 10).translate(x, G + y, z));
    tongues.push(new THREE.ConeGeometry(0.17, 0.55, 8).translate(x, G + y + 0.36, z));
  }
  fold.add(solid(mergeGeometries(stands), M.wood()), solid(mergeGeometries(tongues), flame, null, false));
  anim.push((tm) => { flame.emissiveIntensity = 2.4 + 0.5 * Math.sin(tm * 11) * Math.sin(tm * 4.3); });
  // 夜の床に灯る金の石。渦を描く
  const stars = [];
  for (const [x, z] of [[9, 24], [-8, 22], [8, 37], [-7, 39], [17, 33]]) for (let i = 0; i < 70; i++) { const a = i * 0.24, d = 0.3 + i * 0.055; stars.push({ p: [x + Math.cos(a) * d, G + 0.06, z + Math.sin(a) * d], r: [0, -a, 0], s: [0.24, 0.07, 0.18], c: tone(i % 7 ? '#e8b040' : '#fff0b0', r) }); }
  fold.add(stones(stars, M.gold(), false));
  // 隠し。食べ残しの床のねずみ
  const scraps = tile((g, q) => { field(g, q, [0, 0, 3, 3], () => '#e8dcc0', 0.11, 0.03); leaf(g, q, 0.7, 0.8, 0.35, 0.6, '#5e8e30'); dot(g, q, 2.2, 0.8, 0.24, '#8a5a30', '#3a2414'); line(g, q, [[0.8, 2.2], [1.6, 2.4]], '#8a8a80', 0.07); for (let k = 0; k < 5; k++) line(g, q, [[0.9 + k * 0.14, 2.1], [0.92 + k * 0.14, 2.45]], '#8a8a80', 0.06); dot(g, q, 2.3, 2.2, 0.16, '#a82c3a', '#4a1420'); grapes(g, q, 1.6, 1.3); }, [0, 0, 3, 3], '#8a7a60', 100);
  fold.add(solid(new THREE.CylinderGeometry(1.5, 1.3, 0.3, 24), [side(), floorMat(scraps), side()], [23.4, 5.2, 14.4]));
  const mouseFig = figure(1.1, 0.7, 0.07, (g) => { g.strokeStyle = '#b08a80'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(-0.2, 0.15); g.quadraticCurveTo(-0.6, 0.2, -0.5, -0.15); g.stroke(); shape(g, curve([[-0.3, 0.16], [-0.16, -0.14], [0.2, -0.1], [0.46, 0.14], [0.1, 0.2]], 30, true), '#8a8690', '#2a2630', 0.05); disc(g, 0.18, -0.14, 0.11, '#e8a8a0', '#2a2630', 0.04); disc(g, 0.33, 0.04, 0.035, '#141420'); });
  const mouse = stones(standing(mouseFig, [0, 0, 0], 1, 0.07), M.stone(), false); fold.add(mouse);
  let run = 0; anim.push(() => { const near = Math.hypot(BALL.x - 23.4, BALL.z - 12) < 3.4; run += near ? 0.05 : 0; mouse.position.set(23.4 + Math.cos(run) * 0.8, 5.66 + (near ? Math.abs(Math.sin(run * 9)) * 0.08 : 0), 14.4 + Math.sin(run) * 0.6); });
  // 隠し。はさみを上げる蟹
  const crabBody = figure(1.2, 0.7, 0.07, (g) => { for (const s of [-1, 1]) for (const k of [0, 1, 2]) { g.strokeStyle = '#a82c20'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(s * 0.2, 0.08); g.quadraticCurveTo(s * (0.4 + k * 0.07), 0.0 + k * 0.06, s * (0.42 + k * 0.06), 0.32); g.stroke(); } shape(g, ell(0, 0.06, 0.32, 0.22), '#d8482c', '#4a140c', 0.06); for (const s of [-1, 1]) disc(g, s * 0.1, -0.2, 0.06, '#fff0d0', '#141420', 0.03); });
  const claw = figure(0.5, 0.5, 0.07, (g) => { shape(g, curve([[0, 0.22], [-0.2, 0], [-0.1, -0.2], [0, -0.04], [0.1, -0.2], [0.2, 0]], 24, true), '#e8682c', '#4a140c', 0.05); });
  const crab = new THREE.Group(); crab.add(stones(standing(crabBody, [0, 0, 0], 1, 0.08), M.stone(), false));
  const claws = [-1, 1].map((s) => { const c = stones(standing(claw, [0, 0, 0], 1, 0.08), M.stone(), false); crab.add(c); return [c, s]; });
  crab.position.set(17, 7.75, -0.15); group.add(crab, solid(new THREE.DodecahedronGeometry(0.6), M.marble(), [17, 7.0, -0.2]));
  let up = 0; anim.push((tm) => { up += ((Math.hypot(BALL.x - 17, BALL.z - 1.5) < 3 ? 1 : 0) - up) * 0.08; for (const [c, s] of claws) { const v = V3(s * 0.45, 0.05 + up * (0.42 + 0.08 * Math.sin(tm * 10 + s)), 0).applyQuaternion(FACING); c.position.copy(v); } });
};

// 主役。海の向こうに石の大魚が起き上がる
const bigFish = (kit) => {
  const fig = figure(8.4, 4.4, 0.165, (g) => {
    const tail = curve([[-2.3, 0], [-3.3, -0.8], [-4.05, -1.6], [-3.5, 0], [-4.05, 1.6], [-3.3, 0.8]], 50, true);
    shape(g, tail, '#f2b84a', '#2a1630', 0.16); for (let k = -4; k <= 4; k++) { g.strokeStyle = '#c9542c'; g.lineWidth = 0.11; g.beginPath(); g.moveTo(-2.5, k * 0.05); g.lineTo(-3.8, k * 0.34); g.stroke(); }
    shape(g, curve([[-1.4, -0.9], [-0.4, -1.95], [0.6, -1.8], [1.4, -1.05], [0, -0.7]], 40, true), '#e8682c', '#2a1630', 0.14);
    shape(g, curve([[-1, 0.9], [-0.7, 1.85], [0.2, 1.2]], 24, true), '#e8682c', '#2a1630', 0.12);
    const body = curve([[3.9, 0.1], [2.8, -0.95], [1.1, -1.4], [-0.9, -1.05], [-2.6, -0.2], [-2.6, 0.2], [-0.9, 1.05], [1.1, 1.4], [2.8, 1.0]], 90, true);
    shape(g, body, '#2f8fb0', '#1a1030', 0.2);
    g.save(); g.clip(); shape(g, ell(0.4, 1.35, 3.4, 0.85), '#f4ead0'); shape(g, ell(0, -1.3, 3.2, 0.55), '#1f4f86');
    for (let i = 0; i < 9; i++) for (let j = -4; j < 5; j++) { const x = -2.4 + i * 0.5, y = j * 0.34 + (i % 2) * 0.17; g.strokeStyle = (i + j) % 3 ? '#7ad0c4' : '#f2c04a'; g.lineWidth = 0.085; g.beginPath(); g.arc(x, y, 0.2, -1.2, 1.2); g.stroke(); }
    disc(g, 3.0, 0, 1.3, 'rgba(232,104,44,.0)', '#f2b84a', 0.16); shape(g, curve([[1.9, -1.4], [2.4, -0.6], [2.4, 0.5], [1.9, 1.4], [4.3, 1.3], [4.3, -1.3]], 40, true), '#e8682c'); g.restore();
    shape(g, curve([[0.6, 0.25], [-0.5, 0.95], [-0.1, 0.2]], 30, true), '#f2b84a', '#2a1630', 0.1);
    disc(g, 2.95, -0.28, 0.44, '#fff6da', '#1a1030', 0.13); disc(g, 3.05, -0.28, 0.2, '#1a1030'); disc(g, 3.12, -0.36, 0.06, '#ffffff');
    g.strokeStyle = '#4a1420'; g.lineWidth = 0.13; g.beginPath(); g.moveTo(3.85, 0.2); g.quadraticCurveTo(3.3, 0.55, 2.9, 0.42); g.stroke();
  });
  const to = standing(fig, [15.4, 8.3, -0.9], 1.08, 0.13);
  const fold = new THREE.Group(); kit.group.add(fold); stageFold.push(fold);
  fold.add(riser(kit, to, [13.4, G + 0.12, -1.4, 10, 5], to.map((d) => (d.x + 4.2) * 0.22 + d.r * 0.25), (w) => w.ball.x > 11.6 && w.ball.z < 9));
};
// 締め。かけらが舞い上がって朝の太陽になる
const bigSun = (kit) => {
  const fig = figure(9, 9, 0.2, (g) => {
    for (let k = 0; k < 16; k++) { const a = k * TAU / 16, P = (d, t) => [Math.cos(a + t) * d, Math.sin(a + t) * d]; shape(g, [P(2.5, -0.17), P(k % 2 ? 3.6 : 4.4, 0), P(2.5, 0.17)], k % 2 ? '#e8682c' : '#f2b02c', '#8a3418', 0.1); }
    disc(g, 0, 0, 2.55, '#c4483a'); disc(g, 0, 0, 2.3, '#f4a82c'); disc(g, 0, 0, 1.85, '#f8cc50'); disc(g, 0, 0, 1.3, '#fde488');
    for (const s of [-1, 1]) { g.strokeStyle = '#8a3418'; g.lineWidth = 0.17; g.beginPath(); g.arc(s * 0.62, -0.1, 0.36, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); disc(g, s * 0.95, 0.42, 0.24, '#f08858'); }
    g.lineWidth = 0.18; g.beginPath(); g.arc(0, 0.28, 0.75, 0.5, Math.PI - 0.5); g.stroke();
  });
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2)), home = fig.map((d) => ({ p: [SUN_AT[0] - 2.05 * d.y, G + 0.2, SUN_AT[1] - 2.05 * d.x], q: flat, s: [d.s * 2.05, d.s * 2.05, 0.14] }));
  const to = standing(fig, [-2, 11.5, 36.8], 0.7, 0.14), o = riser(kit, to, [1.5, G + 0.12, 35, 14, 10], to.map((d) => d.r * 0.9 + Math.abs(d.x) * 0.1), (w) => w.ball.z > 32.6 && w.ball.x < 8 && w.ball.y > 7.9, M.stone(), home);
  kit.group.add(o);
};
// 始めの砂。風が払う
const sand = (kit) => {
  const r = rng(77), list = [];
  for (let i = 0; i < 2100; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 3.05; list.push({ x: 3 + Math.cos(a) * q, z: 3 + Math.sin(a) * q, a: r() * 3, s: 0.13 + r() * 0.16, r: r() }); }
  const o = stones(list.map((q) => ({ p: [q.x, 9.03, q.z], r: [0, q.a, 0], s: [q.s, 0.035, q.s], c: tone(q.r < 0.5 ? '#cfa668' : '#b98a50', r, 0.04) })), M.stone(), false); kit.group.add(o);
  let last = -1;
  kit.anim.push((t, w) => {
    const front = -0.6 + w.t * 1.9; if (front === last || (front > 12 && last > 12)) return; last = front;
    list.forEach((q, i) => {
      const k = ease(0, 1.6, front - q.x - (q.z - 3) * 0.3 - q.r * 0.7), near = Math.hypot(q.x - BALL.x, q.z - BALL.z) < 0.7;
      O.position.set(q.x + k * (2 + q.r * 3), 9.03 + Math.sin(k * 3) * (0.5 + q.r), q.z + k * (q.r - 0.5) * 2); O.rotation.set(k * 6 * q.r, q.a, k * 4); const s = k >= 1 ? 0 : (1 - k * k) * q.s * (near && k < 0.05 ? 0.2 : 1); O.scale.set(s, 0.035, s); O.updateMatrix(); o.setMatrixAt(i, O.matrix);
    });
    o.instanceMatrix.needsUpdate = true;
  });
};
// 帯のそばに、床の石が起き上がって大きな犬になる
const beast = (kit) => {
  const fig = figure(7, 6.6, 0.15, (g) => {
    const cream = '#f6e8cc', dark = '#241412', O2 = (pts, f, n = 50) => shape(g, curve(pts, n, true), f, dark, 0.15);
    O2([[1.2, 2.2], [2.9, 1.6], [3.2, 0.2], [2.7, -0.2], [2.5, 1], [1.4, 1.4]], cream);
    O2([[-1.3, 0], [1.3, 0], [2.2, 2], [2.1, 3.1], [-2.1, 3.1], [-2.2, 2]], cream);
    for (const e of [-1, 1]) { O2([[e * 0.25, 1.1], [e * 1.05, 1.2], [e * 0.95, 2.8], [e * 1.25, 3.2], [e * 0.2, 3.2], [e * 0.3, 2.7]], cream); for (const x of [0.5, 0.82]) shape(g, [[e * x - 0.03, 2.85], [e * x + 0.03, 2.85], [e * x + 0.03, 3.2], [e * x - 0.03, 3.2]], dark); }
    shape(g, ell(1.7, 2.2, 0.55, 0.75), dark);
    shape(g, curve([[-1.5, 0.35], [0, 0.85], [1.5, 0.35], [1.4, 0.75], [0, 1.3], [-1.4, 0.75]], 40, true), '#d83820', dark, 0.1); disc(g, 0, 1.45, 0.28, '#f4b830', dark, 0.09);
    O2([[0, -3.0], [1.35, -2.6], [1.9, -1.2], [1.45, 0.15], [0, 0.65], [-1.45, 0.15], [-1.9, -1.2], [-1.35, -2.6]], cream, 70);
    shape(g, ell(0.85, -1.55, 0.85, 0.95, -0.3), '#b86a30');
    for (const e of [-1, 1]) O2([[e * 1.15, -2.75], [e * 2.4, -2.7], [e * 2.95, -1.2], [e * 2.6, 0], [e * 1.95, -0.7], [e * 1.7, -1.9]], '#8a4420');
    for (const e of [-1, 1]) { disc(g, e * 0.78, -1.5, 0.5, '#fffaf0', dark, 0.13); disc(g, e * 0.72, -1.45, 0.3, '#3a1c0c'); disc(g, e * 0.62, -1.58, 0.11, '#ffffff'); shape(g, curve([[e * 0.3, -2.2], [e * 0.8, -2.42], [e * 1.3, -2.18], [e * 0.8, -2.25]], 24, true), dark); }
    shape(g, ell(0, -0.3, 1.05, 0.75), '#fff8e4', dark, 0.1);
    shape(g, curve([[-0.42, 0.1], [0.42, 0.1], [0.3, 0.75], [0, 0.92], [-0.3, 0.75]], 30, true), '#e8607a', dark, 0.09);
    shape(g, curve([[-0.45, -0.75], [0, -0.88], [0.45, -0.75], [0.25, -0.38], [0, -0.28], [-0.25, -0.38]], 30, true), dark); disc(g, -0.14, -0.68, 0.09, '#ffffff');
    g.strokeStyle = dark; g.lineWidth = 0.13; g.beginPath(); g.moveTo(0, -0.3); g.lineTo(0, 0.05); g.moveTo(-0.72, -0.08); g.quadraticCurveTo(-0.3, 0.3, 0, 0.05); g.quadraticCurveTo(0.3, 0.3, 0.72, -0.08); g.stroke();
  });
  const AT = [10.4, 5.4, 21.9], to = standing(fig, AT, 0.82, 0.1), fold = new THREE.Group(); kit.group.add(fold); stageFold.push(fold);
  const base = solid(new THREE.BoxGeometry(4.2, 2.7, 1.3), masonry('#c87830'), [AT[0] - 0.2, G + 1.35, AT[2] - 0.2]); base.rotation.y = Math.PI / 4; fold.add(base);
  fold.add(riser(kit, to, [AT[0], G + 0.12, AT[2] + 1, 8, 7], to.map((d) => (AT[1] + 4 - d.p[1]) * 0.05 + (7 - d.p[1]) * 0.13 + d.r * 0.3), (w) => w.ball.z > 11.8 && w.ball.y < 5.6, M.stone()));
};
// 風の柱を舞う石
const swirl = (f) => {
  const r = rng(12), list = Array.from({ length: 220 }, (_, i) => ({ a: r() * TAU, q: 0.9 + r() * 1.4, y: r(), s: 0.08 + r() * 0.12, r: r(), c: ['#f8d060', '#e8682c', '#f4ead0', '#2f8fb0'][i % 4] }));
  return { list, o: stones(list.map((q) => ({ p: [0, 0, 0], s: [q.s, q.s * 0.4, q.s], c: q.c })), M.stone(), false) };
};

export default {
  ground: G, dust: [0.18, 0.04, '#ffe9bf'], skirt: 0.55,
  floor: { main: ['#ffffff', '#f4efe6'], snow: ['#ffffff', '#f4f6fa'], lawn: ['#ffffff', '#f2f6ea'], straw: ['#ffffff', '#f8eede'] },
  trim: null,
  mat: (n) => cellMat(n),
  side: () => side(),
  sheet,
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  float(f, kit) {
    const { list, o } = swirl(f), x = f.x + f.w / 2, z = f.z + f.d / 2, lo = Math.min(f.y0, f.y1) + 1, h = Math.abs(f.y0 - f.y1) - 1;
    kit.anim.push((t) => { list.forEach((q, i) => { const k = (q.y + t * (0.14 + q.r * 0.14)) % 1, a = q.a + t * 1.3 + k * 4; O.position.set(x + Math.cos(a) * q.q, lo + k * h, z + Math.sin(a) * q.q); O.rotation.set(t * 2 + q.a, a, t + q.r * 6); const s = q.s * Math.sin(k * Math.PI); O.scale.set(s, s * 0.4, s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); }); o.instanceMatrix.needsUpdate = true; });
    return o;
  },
  goal(G2, kit) {
    const g = new THREE.Group(), x = G2.x + G2.w / 2, z = G2.z + G2.d / 2, list = [];
    for (let k = 0; k < 40; k++) { const a = k * TAU / 40; list.push({ p: [x + Math.cos(a) * 0.95, G2.h + 0.07, z + Math.sin(a) * 0.95], r: [0, -a, 0], s: [0.13, 0.13, 0.11], c: k % 2 ? '#f8d060' : '#c9442c' }); }
    g.add(stones(list, M.gold()));
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(); g.add(solid(new THREE.CylinderGeometry(0.11, 0.16, 0.8, 8), M.marble(), [0, 0.4, 0]), solid(new THREE.BoxGeometry(0.36, 0.1, 0.36), M.clay(), [0, 0.84, 0]));
    const m = new THREE.MeshStandardMaterial({ color: '#4a6a7a', roughness: 0.3, emissive: lin('#ffb030'), emissiveIntensity: 0 }), top = solid(new THREE.BoxGeometry(0.24, 0.24, 0.24), m, [0, 1.2, 0]); g.add(top); g.position.set(c.x + 0.24, c.h, c.z + 0.24);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; m.emissiveIntensity = k * 2.4; top.rotation.set(t * k, t, 0.6 * k); top.position.y = 1.02 + k * 0.28; }); return g;
  },
  rails(list) {
    const out = [], r = rng(4);
    for (const q of list) {
      const M4 = new THREE.Matrix4().makeBasis(V3(...q.u), V3(...q.v), V3(...q.w)), qt = new THREE.Quaternion().setFromRotationMatrix(M4), L = q.e[0] * 2, h = q.e[1] * 2, n = Math.max(1, Math.round(L / 0.3));
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const v = V3((i + 0.5) / n * L - L / 2, -q.e[1] + (j + 0.5) * h / 2, 0).applyMatrix4(M4); out.push({ p: [q.c[0] + v.x, q.c[1] + v.y, q.c[2] + v.z], q: qt, s: [L / n * 0.9, h / 2 * 0.88, 0.14], c: tone((i + j) % 2 ? '#f4ead0' : '#c4603a', r) }); }
    }
    return stones(out);
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#4a5c8e'], [0.35, '#c87a5a'], [0.55, '#f8d8a0'], [0.75, '#b08a62'], [1, '#6a5040']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,240,200,${r() * 0.3})`; g.fillRect(r() * W, r() * H * 0.55, 3 + r() * 4, 3 + r() * 4); }
    glow(W * 0.3, H * 0.4, W * 0.2, '255,220,150', 0.8, 0.5);
  },
  build(kit) {
    stageFold.length = 0; scenery(kit); sand(kit); bigFish(kit); bigSun(kit); beast(kit);
    const { group, anim } = kit;
    // 四季の顔
    [[0.5, 27], [-4.5, 27], [-4.5, 31], [0.5, 31]].forEach(([x, z], i) => {
      const open = face(i, false), shut = face(i, true), geo = new THREE.CircleGeometry(1.7, 56), u = geo.attributes.uv, p = geo.attributes.position;
      for (let n = 0; n < p.count; n++) u.setXY(n, 0.5 + p.getX(n) / 3.7, 0.5 - p.getY(n) / 3.7);
      geo.rotateX(-Math.PI / 2);
      const m = floorMat(open, { polygonOffset: true, polygonOffsetFactor: -2 }), o = solid(geo, m, [x, 7.21, z], false); o.rotation.y = Math.PI / 4; group.add(o);
      anim.push((t) => { const near = Math.hypot(BALL.x - x, BALL.z - z) < 1.9 && (t % 1.6 < 0.5 || Math.hypot(BALL.x - x, BALL.z - z) < 0.8); const want = near ? shut : open; if (m.map !== want) { m.map = m.bumpMap = want; } });
    });
  },
  mood: (() => {
    // 場所ごとの光。昼の砂、青い海、夕の庭、赤い帯、紫の空、月の橋と部屋、夜明け
    const col = (a) => a.map((c) => lin(c)), SUN = col(['#ffdca0', '#d8ecff', '#fff2c0', '#ffd0a0', '#ffc8c0', '#b8c8ff', '#ffe2b8']), HAZE = col(['#d8b470', '#3a7a9a', '#b89458', '#7a2a1c', '#2a2450', '#141a3a', '#5a5a8a']), LAND = col(['#ffffff', '#d8e8f0', '#fff4e0', '#ffd8c8', '#c0b0d0', '#b0b4e0', '#ffe8e0']);
    const POW = [2.9, 3, 3, 2.8, 2.2, 1.5, 3], ENV = [0.55, 0.62, 0.55, 0.45, 0.38, 0.28, 0.6], GLOW = [0.22, 0.3, 0.25, 0.28, 0.4, 0.62, 0.3];
    let p = 0, over = 0, done = 0, look = 0, saved = null;
    return (t, w, { sun, haze, bloom, scene, ball: b, camera, dt }) => {
      BALL.copy(b.position);
      const { x, y, z } = b.position;
      const to = w.done || (z > 33 && x < 8) ? 6 : z > 24 ? 5 : y > 5 && z > 22 ? 4 : z > 12 && x < 18 && y < 5 ? 3 : z > 6 ? 2 : x > 10.5 && x < 23.5 ? 1 : 0;
      p += (to - p) * Math.min(1, (dt || 0.016) * 1.5 + 0.005);
      const i = Math.min(5, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f);
      sun.color.copy(SUN[i]).lerp(SUN[i + 1], f); sun.intensity = at(POW); haze.color.copy(HAZE[i]).lerp(HAZE[i + 1], f); if (scene) scene.environmentIntensity = at(ENV); if (bloom) bloom.strength = at(GLOW);
      ground?.color.copy(LAND[i]).lerp(LAND[i + 1], f);
      // 大魚の所は視線を上げて、頭まで入れる
      const up = !w.done && ((x > 12 && x < 22.5 && z < 8 && y > 6.5) || (x > 11 && x < 18 && z > 12 && z < 22 && y < 5)) ? 1 : 0;
      look += (up - look) * Math.min(1, (dt || 0.016) * 1.8);
      M.gold().emissiveIntensity = 0.5 + 1.6 * ease(4, 5, p) * (1 - ease(5.2, 6, p));
      // 締めは真上へ引いて、通った道を1枚の絵にして見せる
      if (w.done) { done += dt || 0.016; over = ease(3.5, 7.5, done); } else if (done) { done = over = 0; }
      // 壁や柱は畳んで、床の大きな絵を出す
      ground?.color.multiplyScalar(1 - 0.55 * over);
      for (const f of stageFold) {
        if (f.isGroup) { f.scale.y = Math.max(0.001, 1 - over * 1.4); f.visible = over < 0.7; continue; }
        f.play.color.copy(LAND[i]).lerp(LAND[i + 1], p - i).multiplyScalar(1 - 0.55 * over); f.last.visible = over > 0; f.last.material.opacity = ease(0, 0.6, over);
      }
      if (over > 0) {
        saved ||= { p: camera.position.clone(), up: camera.up.clone() };
        const wide = camera.aspect >= 1, c = b.parent.localToWorld(V3(11, 4, 21)), up2 = V3(wide ? -1 : 0, 0, wide ? 0 : -1).applyQuaternion(b.parent.getWorldQuaternion(O.quaternion));
        const h = wide ? Math.max(89, 125 / camera.aspect) : 52 / camera.aspect * 1.5;
        camera.position.copy(saved.p).lerp(V3(c.x, c.y + h, c.z).addScaledVector(up2, -0.02), over); camera.up.set(0, 1 - over, 0).addScaledVector(up2, over).normalize(); camera.lookAt(c.x * over, c.y * over, c.z * over);
        camera.far = Math.max(camera.far, h * 2); camera.updateProjectionMatrix(); haze.near = mix(5, h, over); haze.far = mix(26, h * 3, over);
      } else {
        if (saved) { camera.position.copy(saved.p); camera.up.copy(saved.up); haze.near = 5; haze.far = 26; saved = null; }
        camera.lookAt(0, 1.8 * look, 0);
      }
    };
  })(),
};
