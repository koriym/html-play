// 緑だったサハラ、岩の絵の旅。岩の絵は赤土・白・黄土・黒の 4 色で描き、岩から起き上がって玉の横を走る
import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const C = (h) => new THREE.Color(h);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RED = '#a8321f', WHITE = '#f4e9d2', OCHRE = '#e0a034', BLACK = '#241612';
const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
const S = {};

function piece(geo, color, x = 0, y = 0, z = 0, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (o.s) g.scale(...o.s);
  if (o.r) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.r)));
  g.translate(x, y, z);
  const c = lin(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const solid = (list, cast = true, mat = paintMat) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const BOX = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const CYL = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const BALL = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const CONE = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const fx = (m) => { m.userData.fx = true; m.frustumCulled = false; return m; };
const noise = (x, y, z = 0) => Math.sin(x * 1.3 + y * 2.1 + z) * 0.5 + Math.sin(x * 2.9 - y * 1.7 + z * 2.3) * 0.3 + Math.sin(x * 6.1 + y * 5.3 - z * 3.1) * 0.2;

// ---- 岩の絵の形。足もとが原点、右向き、背の高さがおよそ 1 ----
const ell = (cx, cy, rx, ry, c) => ({ c, pts: Array.from({ length: 14 }, (_, i) => [cx + Math.cos((i / 14) * TAU) * rx, cy + Math.sin((i / 14) * TAU) * ry]) });
const limb = (x0, y0, x1, y1, w0, w1, c) => { const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d / 2, ny = (x1 - x0) / d / 2; return { c, pts: [[x0 + nx * w0, y0 + ny * w0], [x0 - nx * w0, y0 - ny * w0], [x1 - nx * w1, y1 - ny * w1], [x1 + nx * w1, y1 + ny * w1]] }; };
const chain = (p, w0, w1, c) => p.slice(1).map((q, i) => { const n = p.length - 1; return limb(p[i][0], p[i][1], q[0], q[1], w0 + (w1 - w0) * (i / n), w0 + (w1 - w0) * ((i + 1) / n), c); });
const ART = {
  cow(main, spot) {
    return [ell(0, 0.55, 0.52, 0.25, main), ell(0.3, 0.64, 0.22, 0.2, main), limb(0.36, 0.66, 0.66, 0.82, 0.26, 0.13, main), ell(0.72, 0.82, 0.15, 0.1, main),
      ...chain([[0.66, 0.9], [0.62, 1.08], [0.72, 1.22], [0.86, 1.24]], 0.055, 0.012, spot), ...chain([[0.74, 0.9], [0.86, 1.02], [0.98, 1.04]], 0.05, 0.012, spot),
      ...chain([[-0.5, 0.66], [-0.66, 0.45], [-0.64, 0.2]], 0.045, 0.02, main), ell(-0.64, 0.18, 0.04, 0.08, BLACK),
      ell(-0.14, 0.58, 0.15, 0.11, spot), ell(0.16, 0.48, 0.1, 0.08, spot), ell(-0.38, 0.52, 0.07, 0.09, spot), ell(0.77, 0.83, 0.02, 0.02, BLACK)];
  },
  legs(main, x0, x1) { return [limb(x0, 0.5, x0 + 0.03, 0.24, 0.12, 0.07, main), limb(x0 + 0.03, 0.26, x0 - 0.02, 0, 0.07, 0.05, main), limb(x1, 0.5, x1 - 0.05, 0.24, 0.11, 0.06, main), limb(x1 - 0.05, 0.26, x1 - 0.02, 0, 0.065, 0.045, main)]; },
  herd(main, spot) { return [...ART.cow(main, spot), ...ART.legs(main, 0.34, -0.36)]; },
  person(main = RED) {
    return [ell(0, 0.9, 0.09, 0.1, main), limb(0, 0.8, -0.04, 0.45, 0.2, 0.06, main), ...chain([[-0.04, 0.47], [0.16, 0.26], [0.2, 0]], 0.09, 0.04, main), ...chain([[-0.04, 0.47], [-0.16, 0.24], [-0.34, 0.06]], 0.09, 0.04, main),
      ...chain([[0, 0.76], [0.18, 0.64], [0.34, 0.74]], 0.06, 0.03, main), ...chain([[0, 0.76], [-0.2, 0.68], [-0.26, 0.86]], 0.06, 0.03, main), limb(-0.45, 0.82, 0.6, 1.0, 0.022, 0.018, BLACK), limb(0.02, 0.62, 0.0, 0.58, 0.2, 0.2, WHITE)];
  },
  giraffe(main = OCHRE, spot = RED) {
    return [ell(0, 0.56, 0.3, 0.17, main), limb(0.18, 0.64, 0.46, 1.32, 0.17, 0.08, main), ell(0.53, 1.35, 0.12, 0.06, main), limb(0.47, 1.38, 0.46, 1.48, 0.025, 0.02, BLACK), limb(0.51, 1.38, 0.53, 1.48, 0.025, 0.02, BLACK),
      limb(0.2, 0.5, 0.26, 0, 0.09, 0.035, main), limb(0.1, 0.5, 0.06, 0, 0.09, 0.035, main), limb(-0.16, 0.5, -0.12, 0, 0.09, 0.035, main), limb(-0.24, 0.52, -0.34, 0, 0.09, 0.035, main), limb(-0.28, 0.6, -0.4, 0.34, 0.03, 0.02, main),
      ...[[-0.14, 0.58], [0.02, 0.52], [0.14, 0.62], [-0.02, 0.66], [0.26, 0.76], [0.33, 0.95], [0.39, 1.12]].map(([x, y]) => ell(x, y, 0.045, 0.04, spot))];
  },
  gazelle(main = WHITE) {
    return [ell(0, 0.5, 0.27, 0.12, main), limb(0.18, 0.54, 0.34, 0.76, 0.11, 0.07, main), ell(0.4, 0.78, 0.1, 0.055, main), ...chain([[0.38, 0.82], [0.3, 0.96], [0.33, 1.08]], 0.03, 0.01, BLACK), ...chain([[0.42, 0.82], [0.38, 0.97], [0.43, 1.07]], 0.03, 0.01, BLACK),
      ...chain([[0.18, 0.46], [0.36, 0.3], [0.58, 0.24]], 0.06, 0.025, main), ...chain([[-0.2, 0.46], [-0.36, 0.3], [-0.56, 0.28]], 0.07, 0.025, main), limb(-0.24, 0.56, -0.36, 0.62, 0.05, 0.02, OCHRE), limb(-0.14, 0.48, 0.14, 0.48, 0.05, 0.05, OCHRE)];
  },
  ostrich(main = BLACK) {
    return [ell(0, 0.6, 0.28, 0.2, main), ell(-0.22, 0.66, 0.14, 0.12, WHITE), ...chain([[0.18, 0.66], [0.34, 0.82], [0.3, 1.06], [0.36, 1.2]], 0.09, 0.05, OCHRE), ell(0.4, 1.22, 0.09, 0.055, OCHRE), limb(0.46, 1.22, 0.56, 1.19, 0.04, 0.01, RED), ell(0.4, 1.23, 0.016, 0.016, BLACK),
      ...chain([[0.02, 0.44], [0.18, 0.24], [0.14, 0], [0.24, 0]], 0.06, 0.03, OCHRE), ...chain([[-0.06, 0.44], [-0.2, 0.22], [-0.3, 0.02], [-0.2, 0]], 0.06, 0.03, OCHRE)];
  },
  hippo(main = BLACK, spot = RED) {
    return [ell(0, 0.38, 0.5, 0.27, main), ell(0.48, 0.5, 0.2, 0.18, main), ell(0.68, 0.4, 0.18, 0.12, spot), ell(0.42, 0.68, 0.05, 0.06, spot), ell(0.54, 0.56, 0.028, 0.028, WHITE),
      ...[-0.34, -0.1, 0.16, 0.36].map((x) => limb(x, 0.3, x, 0, 0.14, 0.12, main))];
  },
  swimmer(main = WHITE) {
    return [ell(0.3, 0.2, 0.08, 0.08, main), limb(0.22, 0.18, -0.2, 0.1, 0.12, 0.08, main), ...chain([[0.18, 0.18], [0.4, 0.34], [0.62, 0.32]], 0.05, 0.025, main), ...chain([[0.16, 0.16], [0.26, 0], [0.48, -0.02]], 0.05, 0.025, main),
      ...chain([[-0.2, 0.1], [-0.42, 0.22], [-0.6, 0.14]], 0.065, 0.025, main), ...chain([[-0.2, 0.1], [-0.4, 0], [-0.62, 0.02]], 0.065, 0.025, main), limb(0.04, 0.15, -0.04, 0.13, 0.13, 0.12, RED)];
  },
  horse(main = OCHRE) {
    return [ell(0, 0.6, 0.34, 0.15, main), limb(0.22, 0.66, 0.46, 0.94, 0.19, 0.09, main), limb(0.44, 0.96, 0.66, 0.82, 0.1, 0.06, main), limb(0.44, 1, 0.42, 1.1, 0.05, 0.01, main), ...chain([[0.24, 0.76], [0.36, 0.98], [0.46, 1.04]], 0.06, 0.03, BLACK),
      ...chain([[-0.32, 0.66], [-0.56, 0.66], [-0.74, 0.48]], 0.09, 0.03, BLACK), ...chain([[0.24, 0.56], [0.52, 0.4], [0.74, 0.18]], 0.09, 0.035, main), ...chain([[0.16, 0.54], [0.36, 0.32], [0.3, 0.12]], 0.08, 0.035, main),
      ...chain([[-0.24, 0.56], [-0.5, 0.36], [-0.72, 0.14]], 0.1, 0.035, main), ...chain([[-0.16, 0.54], [-0.3, 0.3], [-0.52, 0.2]], 0.09, 0.035, main)];
  },
  camel(main = OCHRE) {
    return [ell(0, 0.66, 0.34, 0.17, main), ell(-0.02, 0.86, 0.17, 0.16, main), ...chain([[0.26, 0.64], [0.48, 0.6], [0.58, 0.86], [0.6, 1.02]], 0.13, 0.075, main), ell(0.68, 1.04, 0.13, 0.065, main), ell(0.66, 1.07, 0.017, 0.017, BLACK),
      ...chain([[0.22, 0.56], [0.24, 0.3], [0.28, 0]], 0.1, 0.035, main), ...chain([[0.12, 0.56], [0.08, 0.3], [0.06, 0]], 0.09, 0.035, main), ...chain([[-0.2, 0.56], [-0.14, 0.3], [-0.2, 0]], 0.1, 0.035, main), ...chain([[-0.28, 0.58], [-0.34, 0.3], [-0.38, 0]], 0.09, 0.035, main),
      limb(-0.16, 0.86, 0.14, 0.86, 0.09, 0.09, RED), limb(-0.34, 0.68, -0.42, 0.42, 0.03, 0.02, BLACK)];
  },
  hand(main = WHITE) { return [ell(0, 0.3, 0.2, 0.2, main), ...[[-0.3, 0.42], [-0.15, 0.72], [0.02, 0.78], [0.18, 0.72], [0.3, 0.56]].map(([x, y]) => limb(x * 0.45, 0.36, x, y, 0.11, 0.08, main))]; },
};
function artGeo(parts, depth = 0.14, edge = false) {
  const list = parts.map((p, i) => {
    const sh = new THREE.Shape(p.pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const d = depth + i * 0.0015;
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
    return piece(g, p.c, 0, 0, -d / 2);
  });
  return mergeGeometries(list);
}
function artDraw(g, parts, x, y, k, flip = 1) {
  for (const p of parts) {
    g.fillStyle = p.c; g.beginPath();
    p.pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * k * flip, y - b * k));
    g.closePath(); g.fill();
  }
}
const relief = (parts, s = 1, depth = 0.14) => { const m = new THREE.Mesh(artGeo(parts, depth), paintMat); m.scale.setScalar(s); m.castShadow = true; return m; };

// ---- 地面。道から下がった谷を、場所ごとの色で塗る ----
const ZONE = (x, z) => {
  if (x > 102 || (x > 99 && z > 39)) return '#d79a54';
  if (x > 89) return '#a9805c';
  if (x > 72) return x - z < 48 ? '#5f9038' : '#eab25c';
  if (x > 47) return x - z < 48 ? '#7e963c' : '#eab25c';
  if (x > 17 || z > 7) return '#7d8f42';
  return '#c28a58';
};
function gather(lv) {
  const pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, c.h[0], c.z + 0.5]);
  for (const s of lv.sheets) s.pts.forEach((p, i) => { if (i % 3 === 0) pts.push(p); });
  S.pts = pts;
}
// 近い道の高さに合わせて下げる。湖は窪ませる
function lakeness(x, z) { return ease(1.25, 0.8, Math.hypot((x - 33) / 15, (z - 12) / 9.5)) * ease(4.6, 6, z); }
function ground(x, z) {
  let a = 0, b = 0, near = 1e9;
  for (const [px, py, pz] of S.pts) { const d = (px - x) ** 2 + (pz - z) ** 2; const w = 1 / (d * d + 20); a += w * py; b += w; if (d < near) near = d; }
  const far = ease(14, 40, Math.sqrt(near));
  let y = a / b - 3.3 + noise(x * 0.22, z * 0.22) * 0.5 + far * noise(x * 0.09, z * 0.09, 2) * 1.6;
  if (x > 100) y += ease(100, 106, x) * ease(3, 9, Math.sqrt(near)) * (Math.abs(Math.sin((x + z * 0.6) * 0.28)) * 1.5 - 0.4);
  if (x > 62 && x - z > 49) y += ease(49, 54, x - z) * (Math.pow(Math.abs(Math.sin((x * 0.5 + z) * 0.3 + noise(x * 0.1, z * 0.1))), 3) * 1.6 - 0.5) * ease(3.5, 8, Math.sqrt(near));
  const E = ease(1.25, 0.75, Math.hypot((x - 68) / 14, (z - 45) / 12)); y = y * (1 - E) + Math.min(y, 0.9) * E;
  const P = ease(1.5, 1, Math.hypot((x - 3) / 5, (z - 10) / 3.4)); y = y * (1 - P) + 7.6 * P;
  const L = lakeness(x, z);
  return y * (1 - L) + 5.6 * L;
}
function terrain(group) {
  const X0 = -24, X1 = 146, Z0 = -34, Z1 = 78, st = 1.25, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st);
  const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), r = rng(5);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, ground(x, z));
    const c = lin(ZONE(x + noise(x * 0.5, z * 0.5) * 2.2, z + noise(z * 0.4, x * 0.4) * 2.2));
    if (x < 19) {
      // 岩陰の中は青い日陰と光の当たる帯、外は明るい草原
      const inside = ease(7, 4.5, z + noise(x * 0.6, z * 0.6)), lit = ease(2.4, 1, Math.abs(x - z * 1.3 - 7));
      c.lerp(lin('#a4d448'), (1 - inside) * ease(19, 15, x)); c.lerp(lin('#8e7090').lerp(lin('#ffd890'), lit), inside * ease(19, 15, x));
    }
    if (lakeness(x, z) > 0.15) c.lerp(lin('#3d5a44'), lakeness(x, z));
    c.multiplyScalar(0.86 + r() * 0.22 + noise(x * 0.8, z * 0.8) * 0.1);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const tx = canvasTex(256, (c, s) => {
    c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, s, s); const q = rng(9);
    for (let i = 0; i < 2600; i++) { c.fillStyle = q() < 0.5 ? 'rgba(90,60,40,0.22)' : 'rgba(255,255,255,0.28)'; c.fillRect(q() * s, q() * s, 1 + q() * 4, 1 + q() * 2); }
    c.strokeStyle = 'rgba(80,50,30,0.3)'; c.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) { let x = q() * s, y = q() * s; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += q() * 26 - 6, y += q() * 16 - 8); c.stroke(); }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set((X1 - X0) / 6, (Z1 - Z0) / 6);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: tx, bumpMap: tx, bumpScale: 2, roughness: 0.96 }));
  m.receiveShadow = true; group.add(m);
}

// ---- 岩の柱と崖 ----
const ROCK = ['#a9552f', '#c06c3c', '#8c4228', '#cf8450', '#a04c2c'];
// 風で削れた岩。くびれと地層の色を頂点ごとに付けて、ひとつながりにする
function rockify(g, seed, tone, shift = 0) {
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), d = new THREE.Color();
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k), band = y * 1.25 + noise(x * 0.5, z * 0.5, seed) * 0.6 + shift;
    const i = Math.floor(band), f = ease(0.7, 1, band - i), at = (n) => tone[(((n + seed) % tone.length) + tone.length) % tone.length];
    c.copy(lin(at(i))).lerp(d.copy(lin(at(i + 1))), f);
    if (Math.abs(noise(x * 2.3 + z * 1.7, y * 0.35, seed)) < 0.07) c.multiplyScalar(0.62);
    c.multiplyScalar(0.93 + noise(x * 3, y * 4, z * 3) * 0.12);
    col.set([c.r, c.g, c.b], k * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const out = g.toNonIndexed(); out.deleteAttribute('uv');
  return out;
}
const SEAM = '#5a2e40';
// 砂岩の卓状の岩。厚い層と薄くくぼんだ層を積み、角の切れ込みを縦の割れ目にする
function pillar(list, x, z, top, r, seed, tone = ROCK) {
  const base = ground(x, z) - 0.6; if (top - base < 0.3) return;
  const q = rng(seed * 7 + 3), n = 7, shape = Array.from({ length: n }, (_, i) => (i === seed % n ? 0.62 : 0.86 + q() * 0.36)), turn = q() * TAU;
  for (let y = top, k = 0; y > base + 0.05; k++) {
    const thin = k % 2 === 1, h = Math.min(y - base, thin ? 0.14 + q() * 0.14 : 0.55 + q() * 0.9), f = (y - base) / (top - base);
    const w = r * (thin ? 0.72 : k === 0 ? 1.3 : 0.92 + q() * 0.34 + (1 - f) * 0.3), g = new THREE.CylinderGeometry(w, w * (thin ? 1 : 1.08), h, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), m = shape[((Math.round((a / TAU) * n) % n) + n) % n], rad = Math.hypot(p.getX(i), p.getZ(i)) * m;
      p.setXYZ(i, x + Math.cos(a + turn) * rad + noise(k, seed) * 0.12, y - h / 2 + p.getY(i), z + Math.sin(a + turn) * rad);
    }
    list.push(stratum(g, thin ? SEAM : k === 0 ? '#d89058' : tone[(k + seed) % tone.length], seed + k));
    y -= h;
  }
  rubble(list, x, z, r, seed);
}
function stratum(g, color, seed) {
  const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); o.computeVertexNormals();
  const p = o.attributes.position, col = new Float32Array(p.count * 3), c = lin(color), m = 0.9 + noise(seed * 2.3, seed) * 0.16;
  for (let i = 0; i < p.count; i += 3) {
    const up = o.attributes.normal.getY(i), k = up > 0.7 ? m * 1.18 : up < -0.7 ? 0.5 : m + noise(p.getX(i) * 2, p.getY(i) * 3, p.getZ(i) * 2) * 0.16;
    for (let j = 0; j < 3; j++) col.set([c.r * k, c.g * k, c.b * k], (i + j) * 3);
  }
  o.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return o;
}
// 根もとの崩れた石と草
function rubble(list, x, z, r, seed) {
  const q = rng(seed + 41);
  for (let i = 0; i < 5; i++) {
    const a = q() * TAU, d = r * (1.15 + q() * 0.9), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, k = 0.16 + q() * q() * 0.6;
    list.push(stratum(new THREE.TetrahedronGeometry(k).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(q() * 3, q() * 3, q() * 3))).translate(px, ground(px, pz) + k * 0.25, pz), ROCK[i % 5], i));
  }
  if (x > 89 || (x < 17 && z < 6)) return;
  for (let i = 0; i < 7; i++) {
    const a = q() * TAU, d = r * (1.05 + q() * 0.5), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    list.push(stratum(new THREE.ConeGeometry(0.09, 0.5 + q() * 0.5, 3).translate(px, ground(px, pz) + 0.25, pz), ['#c4cc60', '#8eae3e', '#dccc70'][i % 3], i));
  }
}
// 道の下の岩棚。道に沿って切れ切れに張り出し、切れ目が影のくぼみになる
function ledge(list, sheet, seed) {
  const W = sheet.nu + 1, q = rng(seed + 7), col = (i, j) => sheet.pts[j * W + i];
  for (let i0 = 0, n = 0; i0 < sheet.nu; n++) {
    const A = col(i0, 0); let i1 = i0 + 1; const want = 2.2 + q() * 2.8;
    while (i1 < sheet.nu && Math.hypot(col(i1, 0)[0] - A[0], col(i1, 0)[2] - A[2]) < want) i1++;
    const cols = [i0, (i0 + i1) >> 1, i1], L = cols.map((i) => col(i, 0)), R = cols.map((i) => col(i, sheet.nv));
    const mid = L.map((p, k) => [(p[0] + R[k][0]) / 2, (p[1] + R[k][1]) / 2, (p[2] + R[k][2]) / 2]);
    const base = ground(mid[1][0], mid[1][2]) - 0.6, top = mid.map((p, k) => Math.min(p[1], L[k][1], R[k][1]) - 0.55);
    i0 = i1;
    if (n % 3 === 2) { pillar(list, mid[1][0], mid[1][2], top[1], 0.75, seed + n); continue; }
    let drop = 0;
    for (let k = 0; Math.max(...top) - drop > base + 0.05; k++) {
      const thin = k % 2 === 1, h = thin ? 0.16 + q() * 0.12 : 0.6 + q() * 0.9, w = thin ? 0.55 : k === 0 ? 1.02 : 0.68 + q() * 0.42;
      const ring = [...mid.map((c, j) => [c, L[j], top[j]]), ...mid.map((c, j) => [c, R[j], top[j]]).reverse()].map(([c, e, t], j) => { const m = w * (0.9 + noise(j * 2.1 + k, seed + n) * 0.22), end = j % 3 === 1 ? 1 : 0.94; return [c[0] + (e[0] - c[0]) * m * end, Math.max(base, t - drop), c[2] + (e[2] - c[2]) * m * end]; });
      const v = [], low = ring.map(([x, y, z]) => [x, Math.max(base, y - h), z]);
      ring.forEach((a, j) => { const b = ring[(j + 1) % 6], c = low[(j + 1) % 6], d = low[j]; v.push(...a, ...b, ...c, ...a, ...c, ...d); });
      for (let j = 1; j < 5; j++) v.push(...ring[0], ...ring[j + 1], ...ring[j]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      list.push(stratum(g, thin ? SEAM : k === 0 ? '#d89058' : ROCK[(k + n) % 5], seed + n + k));
      drop += h;
    }
    rubble(list, mid[1][0], mid[1][2], 1.1, seed + n * 3);
  }
}
function supports(group, lv) {
  const l = [];
  const flats = [[3, 2, 12, 1.8], [17.5, 2, 10.8, 1.3], [33, 2, 9.6, 1.5], [33, 18.5, 8.4, 2], [45.5, 23, 8.18, 1.3], [53, 23, 7.5, 2.8], [74.5, 34, 4.9, 1.3], [90, 34, 4, 1.6], [93.5, 34, 4, 0.7], [96.5, 34, 4, 1.2], [99.5, 34, 4, 0.7], [103.5, 34, 4, 2.2], [113.5, 47.5, 3, 2], [113.5, 40.5, 6.4, 2.9]];
  flats.forEach(([x, z, y, r], i) => pillar(l, x, z, y - 0.45, r, 11 + i));
  [[-4, 1, 13, 1.3], [-9, 4, 10.5, 1.3], [-6, 14, 8.6, 1.9], [-10, -1, 15, 2], [1, 16, 8.2, 1.1]].forEach(([x, z, y, r], i) => pillar(l, x, z, y, r, 61 + i));
  lv.sheets.forEach((s, i) => ledge(l, s, 101 + i * 13));
  group.add(solid(l));
}
// 絵を描く岩壁。pts を左から右へ結び、面は右手の手前を向く
function pale(c, aw, ah, seed) {
  const q = rng(seed);
  for (let i = 0; i < 170; i++) { const x = aw * (0.08 + q() * 0.84), y = ah * (0.14 + q() * 0.72); c.fillStyle = ['rgba(236,190,132,0.34)', 'rgba(222,160,104,0.34)', 'rgba(244,208,158,0.26)'][i % 3]; c.beginPath(); c.ellipse(x, y, ah * (0.05 + q() * 0.13), ah * (0.04 + q() * 0.08), q() * 3, 0, 7); c.fill(); }
}
function cliff(group, pts, top, seed, art, aw, ah, y0, y1, tint) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const len = curve.getLength(), surf = (u, y, off = 0) => {
    const c = curve.getPointAt(clamp(u, 0, 1)), t = curve.getTangentAt(clamp(u, 0, 1)), n = new THREE.Vector3(-t.z, 0, t.x);
    const s = u * len, bulge = noise(s * 0.45, y * 0.55, seed) * 0.34 + noise(s * 0.16, y * 0.1, seed) * 0.6 + 0.12 * Math.sign(Math.sin(y * 2.6 + noise(s * 0.3, y) * 2));
    return c.addScaledVector(n, bulge + off).setY(y);
  };
  const nu = Math.round(len * 1.7), nv = 34, pos = [], col = [], idx = [], edge = [];
  const base = Math.min(...pts.map(([x, z]) => ground(x, z))) - 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, s = u * len, crown = top + noise(s * 0.33, seed) * 1.8 - (ease(0.14, 0, u) + ease(0.86, 1, u)) * (top - base) * 0.6, y = base + (j / nv) * (crown - base);
    const p = surf(u, y, j === nv ? -1.6 : -(ease(0.05, 0, u) + ease(0.95, 1, u)) * 1.2);
    pos.push(p.x, p.y, p.z);
    const band = Math.sin(y * 1.9 + noise(s * 0.2, y * 0.3) * 1.6), c = lin(ROCK[(band > 0.45 ? 3 : band < -0.5 ? 2 : 1)]);
    const crack = Math.abs(Math.sin(s * 1.1 + Math.sin(y * 0.9) * 1.4 + noise(s, y) * 0.5));
    if (crack < 0.09) c.multiplyScalar(0.55);
    c.multiplyScalar(0.92 + noise(s * 2.2, y * 2.6) * 0.14);
    tint?.(c, u, y, s);
    col.push(c.r, c.g, c.b);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, flatShading: true })); m.receiveShadow = true; group.add(m);
  // 肩に積もった砂と落ちた岩で、足もとの線を隠す
  const l = [], r = rng(seed + 3);
  for (let i = 0; i < len / 0.9; i++) { const p = surf(r(), 0, 0.3 + r() * 1.3), k = 0.3 + r() * r() * 1.1; l.push(piece(BALL(k, 0), ROCK[i % 5], p.x, ground(p.x, p.z) + k * 0.3, p.z, { s: [1, 0.7, 1], r: [r(), r() * 3, r()] })); }
  group.add(solid(l));
  if (art) {
    const tx = canvasTex(1024, (c, w) => {
      c.clearRect(0, 0, w, w); c.save(); c.scale(w / aw, w / ah); art(c); c.restore();
      // 風で欠けた跡
      c.globalCompositeOperation = 'destination-out'; const q = rng(seed + 8);
      for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(0,0,0,${0.25 + q() * 0.6})`; c.beginPath(); c.arc(q() * w, q() * w, 0.8 + q() * q() * 4, 0, 7); c.fill(); }
      c.globalCompositeOperation = 'source-over';
    });
    const du = 90, dv = 24, dp = [], uv = [], di = [], u0 = (len - aw) / 2 / len, u1 = 1 - u0;
    for (let j = 0; j <= dv; j++) for (let i = 0; i <= du; i++) {
      const p = surf(u0 + (u1 - u0) * (i / du), y0 + (y1 - y0) * (j / dv), 0.09); dp.push(p.x, p.y, p.z); uv.push(i / du, j / dv);
      if (i < du && j < dv) { const a = j * (du + 1) + i; di.push(a, a + 1, a + du + 1, a + 1, a + du + 2, a + du + 1); }
    }
    const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); d.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); d.setIndex(di); d.computeVertexNormals();
    const dm = new THREE.Mesh(d, new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.05, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
    dm.userData.fx = true; group.add(dm);
  }
  return { surf, len };
}

// ---- 火 ----
function fire(group, anim, x, y, z, s = 1) {
  const o = new THREE.Group(); o.position.set(x, y, z); o.scale.setScalar(s); group.add(o);
  const l = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; l.push(piece(BALL(0.14, 0), '#6a4a3a', Math.cos(a) * 0.42, 0.08, Math.sin(a) * 0.42)); }
  for (let i = 0; i < 4; i++) l.push(piece(CYL(0.06, 0.07, 0.7, 6), '#3a2014', 0, 0.12, 0, { r: [Math.PI / 2 - 0.15, i * 0.8, 0] }));
  o.add(solid(l));
  const flames = [['#ff5a1a', 0.3, 0.8], ['#ffa420', 0.2, 0.62], ['#ffe890', 0.11, 0.4]].map(([c, r, h], i) => { const m = fx(new THREE.Mesh(CONE(r, h, 7), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false }))); m.position.y = h / 2 + 0.08; o.add(m); return m; });
  const glow = fx(new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ map: canvasTex(128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, '#c86a20'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; o.add(glow);
  anim.push((t) => { flames.forEach((m, i) => { m.scale.y = 1 + Math.sin(t * (9 + i * 3) + i) * 0.18 + Math.sin(t * 17 + i * 2) * 0.1; m.rotation.y = t * 2; }); glow.material.opacity = 0.75 + Math.sin(t * 8) * 0.12; });
}

// 1 夕方の岩陰。火の明かりで絵が起き上がる
function shelter(group, anim) {
  const art = (c) => {
    pale(c, 24, 7.4, 5);
    // 明るい石の面と、日陰の黒い面
    const panel = (x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, m = 1 + noise(i * 1.7, x) * 0.22; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * m, y + Math.sin(a) * ry * m); } c.fill(); };
    panel(5, 4, 4.6, 2.9, '#f2dcb4'); panel(12.2, 4.4, 3.4, 2.6, '#6a4458'); panel(18.8, 3.9, 4.2, 2.8, '#f2dcb4');
    const P = (k, x, y, s, f = 1, a, b) => artDraw(c, ART[k](a, b), x, y, s, f);
    P('giraffe', 3, 6.2, 3.1, 1, OCHRE, BLACK); P('giraffe', 5.6, 6.6, 2.2, 1, BLACK, OCHRE);
    P('herd', 10, 6.4, 2.3, 1, WHITE, OCHRE); P('herd', 13.4, 5.2, 2, -1, OCHRE, WHITE); P('herd', 7.6, 4, 1.6, 1, BLACK, WHITE);
    for (let i = 0; i < 5; i++) P('person', 15.6 + i * 1.2, 6.5 - (i % 2) * 0.5, 2, 1, i % 2 ? OCHRE : BLACK);
    P('ostrich', 20.4, 3, 1.8); P('ostrich', 22.2, 3.4, 1.4); P('gazelle', 2, 2.4, 2); P('gazelle', 4.6, 2.9, 1.7, 1, OCHRE);
    for (let i = 0; i < 9; i++) P('hand', 8 + i * 1.25 + (i % 3) * 0.2, 2.2 + (i % 2) * 0.7, 0.8, i % 2 ? 1 : -1, [RED, OCHRE, WHITE][i % 3]);
    P('hippo', 18, 6, 2); P('swimmer', 21.6, 5.4, 1.7);
  };
  cliff(group, [[-6, 0.5], [-1, -2.6], [8, -3.2], [15, -2.6], [23, -5]], 19, 3, art, 24, 7.4, 11.3, 18.4, (c, u, y, s) => {
    const f = (((y + noise(s * 0.25, 2) * 0.5) / 1.35) % 1 + 1) % 1;
    if (f < 0.2) c.copy(lin('#e8b884')); else if (f < 0.36) c.copy(lin('#5a3050'));
    c.lerp(lin('#3c3c7c'), clamp(ease(13, 9, y) * 0.75 + ease(0.3, 0, u) * 0.7, 0, 0.8));
  });
  daylight(group, anim);
  fire(group, anim, 0.8, 12, 0.7, 0.9);
  // 絵から抜け出す仲間
  const who = [['gazelle', WHITE, 1.1, 4.5], ['person', RED, 1.3, 8], ['person', BLACK, 1.2, 9.5], ['giraffe', OCHRE, 1.5, 12.5]].map(([k, c, s, x], i) => { const m = relief(ART[k](c), s); group.add(m); return { m, x, i, s }; });
  anim.push((t, w) => {
    const wake = ease(1.2, 4, w.t || 0);
    for (const q of who) {
      const run = wake * clamp((w.ball.x - q.x + 4) * 0.75, 0, 12);
      q.m.position.set(q.x + run, 12.1 - ease(8, 17, q.x + run) * 1.4 + Math.abs(Math.sin(t * 6 + q.i)) * 0.14 * wake, -1.55 - (1 - wake) * 0.9);
      q.m.scale.set(q.s, q.s, q.s * (0.15 + 0.85 * wake)); q.m.visible = q.m.position.x < 19;
    }
  });
}
// 岩陰の入り口から差す光と、外の水場
function daylight(group, anim) {
  const tx = canvasTex(128, (g, w) => {
    const h = g.createLinearGradient(0, 0, w, 0); [[0, 0], [0.3, 0.9], [0.5, 0.35], [0.72, 1], [1, 0]].forEach(([p, a]) => h.addColorStop(p, `rgba(255,236,180,${a})`)); g.fillStyle = h; g.fillRect(0, 0, w, w);
    g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, w); v.addColorStop(0, 'rgba(0,0,0,0.2)'); v.addColorStop(0.45, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0.15)'); g.fillStyle = v; g.fillRect(0, 0, w, w);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const beams = [[11, 2.6, 2.5], [15, 1.3, 3.4], [6.6, 1, 2.8]].map(([x, w, z]) => {
    const g = new THREE.BufferGeometry(), t = [x, 21, z], b = [x - 7, 10, -1.4];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...t, t[0] + w, t[1], t[2], b[0] + w * 1.6, b[1], b[2], ...b], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = fx(new THREE.Mesh(g, mat)); group.add(m); return m;
  });
  const wy = 7.75, l = [], q = rng(57);
  const blob = (rx, rz, color, y) => { const g = new THREE.CircleGeometry(1, 36), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), m = 1 + noise(Math.cos(a) * 2.4, Math.sin(a) * 2.4) * 0.3; p.setXY(i, p.getX(i) * m, p.getY(i) * m); } return piece(g, color, 3, y, 10, { s: [rx, rz, 1], r: [-Math.PI / 2, 0, 0] }); };
  l.push(blob(5.5, 3.8, '#e8d890', wy - 0.02), blob(5, 3.4, '#1c7c9c', wy), blob(3.6, 2.3, '#2496b0', wy + 0.005));
  for (let i = 0; i < 8; i++) l.push(piece(BOX(0.3 + q() * 0.7, 0.01, 0.05), '#d8f8ff', 3 + (q() - 0.5) * 6.4, wy + 0.02, 10 + (q() - 0.5) * 4, { r: [0, Math.PI / 4, 0] }));
  for (let i = 0; i < 90; i++) { const a = q() * TAU, m = 1.02 + q() * 0.3, x = 3 + Math.cos(a) * 5 * m, z = 10 + Math.sin(a) * 3.4 * m, h = 0.4 + q() * 0.9; l.push(piece(CONE(0.1, h, 3), ['#d8e060', '#7cc040', '#f0e080'][i % 3], x, wy + h / 2 - 0.1, z, { r: [(q() - 0.5) * 0.4, 0, (q() - 0.5) * 0.4] })); }
  for (let i = 0; i < 5; i++) l.push(piece(new THREE.CircleGeometry(0.2 + q() * 0.18, 7, 0.4, 5.6), '#8cc850', 1 + q() * 1.6, wy + 0.03, 10.6 + q() * 1.4, { r: [-Math.PI / 2, 0, q() * 6] }));
  group.add(solid(l, false));
  anim.push(() => { const k = clamp(1 - (S.stage || 0) * 1.4, 0, 1); mat.opacity = 0.34 * k; beams.forEach((m) => { m.visible = k > 0.02; }); });
}
// 2 狩りの朝。草の谷を、ガゼルと人が追いかけっこする
function hunt(group, anim) {
  const list = [['gazelle', WHITE, 1.5, 0], ['gazelle', OCHRE, 1.3, 1.6], ['gazelle', WHITE, 1.2, 3.1], ['person', RED, 1.4, 6], ['person', BLACK, 1.3, 7.3], ['person', RED, 1.35, 8.5]].map(([k, c, s, d]) => { const m = relief(ART[k](c), s); group.add(m); return { m, d, s }; });
  anim.push((t) => {
    for (const q of list) {
      const f = ((t * 2.3 - q.d) % 30 + 30) % 30, x = 14 + f, z = -1.4 - Math.sin(f * 0.25) * 1.2;
      q.m.position.set(x, ground(x, z) + Math.abs(Math.sin(t * 7 + q.d)) * 0.5, z); q.m.scale.setScalar(q.s * ease(0, 2, f) * ease(30, 28, f));
    }
  });
  // 首を伸ばして玉を見送るきりん
  const gf = new THREE.Group(), body = relief(ART.giraffe(), 3.4, 0.2); gf.add(body); gf.position.set(27, ground(27, -5), -5); group.add(gf);
  anim.push((t, w) => { gf.rotation.y = clamp((w.ball.x - 27) * -0.06, -0.6, 0.6); gf.rotation.z = Math.sin(t * 0.8) * 0.03; });
  // アカシア
  const l = [], r = rng(21);
  for (const [x, z, s] of [[20, -6, 1.3], [35, -5, 1.1], [15, 9, 0.9], [44, 1, 1.4], [52, 8, 1.2], [58, 33, 0.8], [49, 30, 1], [24, -12, 1.6], [42, -8, 1], [71, 42, 0.9]]) {
    const y = ground(x, z);
    l.push(piece(CYL(0.1 * s, 0.22 * s, 2.4 * s, 6), '#5a3620', x, y + 1.2 * s, z, { r: [0, 0, 0.12] }), piece(CYL(0.07 * s, 0.1 * s, 1.3 * s, 6), '#5a3620', x + 0.5 * s, y + 2.4 * s, z, { r: [0, 0, -0.8] }));
    for (let i = 0; i < 9; i++) l.push(piece(BALL(0.75 * s, 0), ['#4f7a30', '#688c34', '#3f6a2c'][i % 3], x + (r() - 0.5) * 2.8 * s, y + (2.9 + r() * 0.45) * s, z + (r() - 0.5) * 2.2 * s, { s: [1.2, 0.34, 1.2] }));
  }
  group.add(solid(l));
}
// 草むらと葦
function grasses(group, anim) {
  const blade = mergeGeometries([0, 1, 2, 3, 4].map((i) => piece(CONE(0.045, 0.6, 3), ['#b9c45a', '#8ea83e', '#d8c466'][i % 3], Math.cos(i * 2.4) * 0.12, 0.28, Math.sin(i * 2.4) * 0.12, { r: [Math.sin(i * 2.4) * 0.35, 0, -Math.cos(i * 2.4) * 0.35] })));
  const n = 800, im = new THREE.InstancedMesh(blade, paintMat, n), o = new THREE.Object3D(), r = rng(31);
  let k = 0;
  for (let i = 0; i < 9000 && k < n; i++) {
    const x = 12 + r() * 90, z = -14 + r() * 60, green = x < 72 ? x - z < 48 || x < 47 : x < 89 && x - z < 48;
    if (!green || (x < 17 && z < 7)) continue;
    const L = lakeness(x, z); if (L > 0.6) continue;
    if (noise(x * 0.35, z * 0.35, 4) < -0.05) continue;
    o.position.set(x, ground(x, z) - 0.05, z); o.rotation.y = r() * 6; const s = 0.6 + r() * 0.8 + (L > 0.02 ? 0.7 : 0); o.scale.set(s, s * (L > 0.02 ? 1.5 : 1), s); o.updateMatrix(); im.setMatrixAt(k++, o.matrix);
  }
  im.count = k; im.receiveShadow = true; group.add(im);
}
// 3・4 雨の湖
function lake(group, anim) {
  const tx = canvasTex(256, (g, w) => { g.fillStyle = '#3f9aa0'; g.fillRect(0, 0, w, w); const q = rng(41); for (let i = 0; i < 150; i++) { g.strokeStyle = q() < 0.6 ? 'rgba(220,255,240,0.55)' : 'rgba(20,80,100,0.45)'; g.lineWidth = 1 + q() * 2; g.beginPath(); const x = q() * w, y = q() * w; g.ellipse(x, y, 6 + q() * 16, 2 + q() * 4, 0, 0.2, 2.9); g.stroke(); } });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(7, 5);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.88 }));
  water.rotation.x = -Math.PI / 2; water.scale.set(18, 11, 1); water.position.set(33, 6.75, 14.8); water.userData.fx = true; water.receiveShadow = true; group.add(water);
  anim.push((t) => { tx.offset.set(t * 0.012, t * 0.02); });
  const swim = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Group(), q = relief(ART.swimmer(i % 2 ? OCHRE : WHITE), 2, 0.1); q.rotation.x = -Math.PI / 2; q.position.z = 0.3; m.add(q); group.add(m); return m; });
  const pods = [[26, 9, 1.05], [40, 11, 1.25], [24, 16, 0.8]].map(([x, z, k]) => { const m = solid(hippoBody()); m.scale.setScalar(k); group.add(m); return { m, x, z, k }; });
  const fish = solid([piece(BALL(0.26, 1), '#f4e9d2', 0, 0, 0, { s: [1.5, 0.75, 0.45] }), piece(CONE(0.18, 0.3, 4), '#e0a034', -0.48, 0, 0, { r: [0, 0, -Math.PI / 2] })]); group.add(fish);
  const l = [], r = rng(43);
  for (let i = 0; i < 46; i++) { const a = r() * TAU, k = 0.35 + r() * 0.55, x = 33 + Math.cos(a) * 17 * k, z = 14.8 + Math.sin(a) * 10 * k; if (Math.abs(x - 33) < 2.5) continue; l.push(piece(new THREE.CircleGeometry(0.25 + r() * 0.3, 9, 0.4, 5.6), '#5c9a40', x, 6.79, z, { r: [-Math.PI / 2, 0, 0] })); if (i % 4 === 0) l.push(piece(BALL(0.12, 0), '#f8d0d8', x, 6.9, z)); }
  group.add(solid(l, false));
  anim.push((t) => {
    swim.forEach((m, i) => { const a = t * 0.22 + i * 1.26, x = 33 + Math.cos(a) * (8 + i % 2 * 3), z = 13 + Math.sin(a) * (5 + i % 2); m.position.set(x, 6.85 + Math.sin(t * 4 + i) * 0.05, z); m.rotation.y = Math.atan2(-Math.cos(a) * 5, -Math.sin(a) * 8); m.scale.z = 1 + Math.sin(t * 5 + i) * 0.18; });
    pods.forEach((q, i) => { q.m.position.set(q.x + Math.sin(t * 0.3 + i) * 0.8, 6.75 + 0.45 * q.k + Math.sin(t * 0.7 + i * 2) * 0.18, q.z); q.m.rotation.y = i * 0.9 - 0.2; });
    const f = (t % 3.4) / 3.4, u = Math.min(1, f * 3);
    fish.visible = f < 0.33; fish.position.set(37 + u * 2.2, 6.7 + Math.sin(u * Math.PI) * 1.7, 8 + u * 0.6); fish.rotation.z = Math.cos(u * Math.PI) * 1.1;
  });
}
// 5 牛の大移動。壁の絵から抜け出して、玉の横を走る
const HERD_WALL = [[47, 15.5], [55, 14], [62, 16.5], [67.5, 23], [72, 27], [80, 28]];
function herd(group, anim) {
  const art = (c) => {
    const q = rng(51);
    for (let i = 0; i < 46; i++) { const [a, b] = [[RED, WHITE], [WHITE, RED], [OCHRE, BLACK], [RED, OCHRE], [BLACK, WHITE]][i % 5]; artDraw(c, ART.herd(a, b), 1.5 + (i % 12) * 2.6 + q() * 1.2, 2.4 + Math.floor(i / 12) * 1.75 + q() * 0.7, 1.35 + q() * 0.8, 1); }
    for (let i = 0; i < 6; i++) artDraw(c, ART.person(i % 2 ? RED : WHITE), 3 + i * 5.4 + q(), 8.2, 1.2);
  };
  cliff(group, HERD_WALL, 14.5, 7, (c) => { pale(c, 32, 8.4, 6); c.globalAlpha = 0.72; art(c); }, 32, 8.4, 4.4, 12.8);
  // 走る道は、玉の道の奥に沿わせる
  const run = new THREE.CatmullRomCurve3([[51, 18.6], [56, 19.4], [61, 20.5], [64.4, 25.6], [65.7, 29.8], [69, 31.4], [74, 31], [80, 30.8]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const lane = [[0, 0.6], [2, -0.3], [4, 1], [6, -0.3], [8, 0.8], [10, -0.2], [12, 1], [14, 0], [1.4, 2.1], [5, 2.3], [8.8, 2.1], [12.6, 2.3]];
  const cols = [[RED, WHITE], [WHITE, RED], [OCHRE, BLACK]];
  const sets = cols.map(([a, b]) => ({
    body: artGeo(ART.cow(a, b), 0.3), f: artGeo(ART.legs(a, 0.34, 0.3).map((p) => ({ c: p.c, pts: p.pts.map(([x, y]) => [x - 0.32, y - 0.5]) })), 0.2), h: artGeo(ART.legs(a, -0.32, -0.36).map((p) => ({ c: p.c, pts: p.pts.map(([x, y]) => [x + 0.34, y - 0.5]) })), 0.2),
  }));
  const cows = lane.map(([back, side], i) => {
    const s = sets[i % 3], o = new THREE.Group(), body = new THREE.Mesh(s.body, paintMat), f = new THREE.Mesh(s.f, paintMat), h = new THREE.Mesh(s.h, paintMat);
    f.position.set(0.32, 0.5, 0); h.position.set(-0.34, 0.5, 0); body.castShadow = true; o.add(body, f, h); group.add(o);
    return { o, f, h, back, side, i, s: 1.75 + (i % 3) * 0.2 };
  });
  // 群れの立つ岩棚
  const pos = [], col = [], idx = [], under = [], n = 60;
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = run.getPointAt(u), t = run.getTangentAt(u), y = lerpY(p.x) - 0.55, wob = noise(i * 0.6, 3) * 0.4, taper = Math.min(1, Math.min(u, 1 - u) * 9 + 0.3);
    [[-2.4, -0.9], [-2 - wob, 0], [-0.6, 0.02], [1.1, 0], [1.9 + wob, -0.02], [1.5, -1.1]].forEach(([o, dy], k) => {
      pos.push(p.x + t.z * o * taper, y + dy, p.z - t.x * o * taper);
      const c = lin(k === 0 || k === 5 ? '#8c4228' : k === 2 ? '#c89c58' : noise(i * 0.9, k * 2) > 0.2 ? '#a89c48' : '#bcac54'); col.push(c.r, c.g, c.b);
      if (i < n && k < 5) { const a = i * 6 + k; idx.push(a, a + 1, a + 6, a + 1, a + 7, a + 6); }
    });
    if (i % 6 === 3) pillar(under, p.x, p.z, y - 0.7, 0.9, 60 + i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const sm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, flatShading: true })); sm.receiveShadow = true; group.add(sm, solid(under));
  function lerpY(x) { return x < 57 ? 7.5 : x > 73 ? 4.9 : 7.5 - (x - 57) / 16 * 2.6; }
  S.herdAt = -1; const len = run.getLength(), at = new THREE.Vector3(), tan = new THREE.Vector3();
  const samples = run.getSpacedPoints(120);
  const dust = fx(new THREE.InstancedMesh(BALL(0.28, 0), new THREE.MeshBasicMaterial({ color: '#f0d8a8', transparent: true, opacity: 0.4, depthWrite: false }), 60)); group.add(dust);
  const d = new THREE.Object3D();
  S.lead = 0; let last = 0;
  anim.push((t, w) => {
    const b = w.ball, step = clamp(t - last, 0, 0.1); last = t;
    if (b.x < 40 || b.z < 14) S.herdAt = -1;
    else if (S.herdAt < 0 && b.x > 50 && b.z > 20) S.herdAt = t;
    const k = S.herdAt < 0 ? 0 : t - S.herdAt;
    // 玉の居場所を走る道の長さに直す
    let near = 0, best = 1e9;
    samples.forEach((p, i) => { const q = (p.x - b.x) ** 2 + (p.z - b.z) ** 2; if (q < best) { best = q; near = i; } });
    S.lead = b.x < 51 ? 0 : S.lead + ((near / 120) * len - S.lead) * (1 - Math.exp(-3 * step));
    for (const c of cows) {
      const out = ease(c.i * 0.12, c.i * 0.12 + 1.6, k), dist = S.lead + 8.5 - c.back + Math.sin(t * 0.9 + c.i) * 0.5, u = clamp(dist / len, 0, 1);
      run.getPointAt(u, at); run.getTangentAt(u, tan);
      const wx = at.x + tan.z * c.side, wz = at.z - tan.x * c.side, gal = t * 9 + c.i * 1.7;
      // 出る前は岩壁の中で平ら
      const hx = at.x - 0.5, hz = at.z - 3.4 + c.side * 0.2;
      c.o.position.set(hx + (wx - hx) * out, lerpY(at.x) - 0.55 + Math.abs(Math.sin(gal)) * 0.24 * out + (1 - out) * (1 + (c.i % 3)), hz + (wz - hz) * out);
      c.o.rotation.set(0, Math.atan2(-tan.z, tan.x) * out, Math.sin(gal) * 0.09 * out);
      c.o.scale.set(c.s, c.s, c.s * (0.1 + 0.9 * out)); c.o.visible = S.herdAt >= 0 && dist > 0 && dist < len;
      c.f.rotation.z = Math.sin(gal) * 0.65 * out; c.h.rotation.z = -Math.sin(gal + 0.7) * 0.65 * out;
    }
    for (let i = 0; i < 60; i++) { const c = cows[i % cows.length], a = (t * 1.6 + i * 0.37) % 1; d.position.set(c.o.position.x - 0.7 - a, c.o.position.y + a * 0.7, c.o.position.z + Math.sin(i * 7) * 0.5); d.scale.setScalar(c.o.visible && k > 1.5 ? (1 - a) * (0.5 + a) : 0); d.updateMatrix(); dust.setMatrixAt(i, d.matrix); }
    dust.instanceMatrix.needsUpdate = true;
  });
}
// 6 緑の湖と砂の海の境目
function divide(group, anim) {
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 56), new THREE.MeshStandardMaterial({ color: '#2fa0b0', roughness: 0.15, metalness: 0.15 }));
  water.rotation.x = -Math.PI / 2; water.scale.set(15, 13, 1); water.position.set(68, 1.7, 45); water.userData.fx = true; group.add(water);
  const l = [], r = rng(61);
  // 左は葦と青い木、右は枯れ木
  for (let i = 0; i < 220; i++) {
    const x = 66 + r() * 30, z = 8 + r() * 44, y = ground(x, z);
    if (x - z < 46) { if (y < 1.7) { if (i % 3 === 0) l.push(piece(new THREE.CircleGeometry(0.45, 9, 0.4, 5.6), '#7ab848', x, 1.75, z, { r: [-Math.PI / 2, 0, 0] })); } else if (i % 2) l.push(piece(BALL(0.4 + r() * 0.7, 0), ['#3f7a34', '#5c9a40', '#88b048'][i % 3], x, y + 0.3, z, { s: [1, 0.7, 1] })); else for (let k = 0; k < 4; k++) l.push(piece(CONE(0.07, 1.3, 3), '#b8d058', x + r() * 0.5, y + 0.6, z + r() * 0.5)); }
    else if (x - z > 50 && i % 7 === 0) l.push(piece(CYL(0.05, 0.14, 1.6, 5), '#7a5840', x, y + 0.7, z, { r: [0, 0, 0.2] }), piece(CYL(0.02, 0.07, 1, 5), '#7a5840', x + 0.3, y + 1.3, z, { r: [0, 0, -0.8] }));
  }
  group.add(solid(l));
}
// 7 ひび割れた泥、8 らくだ道
function dry(group, anim) {
  const l = [], r = rng(71);
  for (let i = 0; i < 420; i++) { const x = 86 + r() * 22, z = 18 + r() * 28; if (Math.abs(z - 34) < 2.6 && x < 104) continue; const k = 0.4 + r() * 0.55; l.push(piece(CYL(k, k * 1.06, 0.16, 5 + (i % 3)), ['#c0946a', '#b0845c', '#caa074'][i % 3], x, ground(x, z) + 0.06, z, { r: [0, r() * 6, 0] })); }
  group.add(solid(l, false));
  // 岩の絵のらくだが、砂丘の尾根を列で歩く
  const cam = [0, 1, 2, 3, 4, 5].map((i) => { const m = relief(ART.camel(i % 3 === 1 ? WHITE : i % 3 ? RED : OCHRE), 2.1 - (i % 2) * 0.35, 0.24); group.add(m); return m; });
  anim.push((t) => { cam.forEach((m, i) => { const f = (t * 0.7 + i * 3.1) % 20, x = 93 + f * 0.62, z = 46 - f * 1.05; m.position.set(x - 2, ground(x - 2, z) + 0.45 + Math.abs(Math.sin(t * 2.4 + i)) * 0.06, z); m.rotation.y = 1.04; m.scale.setScalar((2.1 - (i % 2) * 0.35) * ease(0, 1.5, f) * ease(20, 18.5, f)); }); });
  // 砂から耳だけ出すフェネック
  const fox = solid([piece(CONE(0.14, 0.5, 4), '#e8c088', -0.17, 0.22, 0, { r: [0, 0, 0.25] }), piece(CONE(0.14, 0.5, 4), '#e8c088', 0.17, 0.22, 0, { r: [0, 0, -0.25] }), piece(BALL(0.2, 1), '#e8c088', 0, -0.08, 0), piece(BALL(0.035, 0), BLACK, -0.07, -0.03, 0.18), piece(BALL(0.035, 0), BLACK, 0.07, -0.03, 0.18)]);
  fox.rotation.y = 0.7; group.add(fox);
  anim.push((t, w) => { const near = Math.hypot(w.ball.x - 106.8, w.ball.z - 42) < 3.4; fox.position.set(107, ground(107, 40.5) + (near ? -0.3 : 0.25 + Math.sin(t * 2) * 0.05), 40.5); });
}
// 9 いまの星空。石のアーチと柱の森
function nightfield(group, anim) {
  const l = [];
  pillar(l, 107.5, 35, 9.5, 0.9, 81); pillar(l, 119.5, 35, 10.2, 1.1, 82); pillar(l, 128, 44, 7, 1.2, 83); pillar(l, 98, 52, 6, 1, 84); pillar(l, 106, 27, 8, 1.4, 85); pillar(l, 126, 40, 9, 1.6, 86);
  const arc = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return new THREE.Vector3(113.5 - Math.cos(a) * 6, 9 + Math.sin(a) * 3.2, 35); }));
  const span = new THREE.TubeGeometry(arc, 36, 1, 10, false), sp = span.attributes.position, mid = new THREE.Vector3();
  for (let k = 0; k < sp.count; k++) {
    const i = Math.floor(k / 11), u = i / 36; arc.getPointAt(u, mid);
    const th = 0.62 + 0.5 * Math.abs(u - 0.5) + noise(u * 17, (k % 11) % 10) * 0.14;
    sp.setXYZ(k, mid.x + (sp.getX(k) - mid.x) * th, mid.y + (sp.getY(k) - mid.y) * th, mid.z + (sp.getZ(k) - mid.z) * th * 1.2);
  }
  span.computeVertexNormals(); l.push(rockify(span, 3, ROCK));
  group.add(solid(l));
  const shade = canvasTex(256, (g, w) => {
    const v = g.createLinearGradient(0, 0, 0, w); v.addColorStop(0, '#161650'); v.addColorStop(0.55, '#24184c'); v.addColorStop(1, '#4c1c40'); g.fillStyle = v; g.fillRect(0, 0, w, w);
    const f = g.createRadialGradient(w * 0.3, w * 1.05, 0, w * 0.3, w * 1.05, w * 0.55); f.addColorStop(0, 'rgba(255,120,30,0.85)'); f.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = f; g.fillRect(0, 0, w, w);
    for (let j = 1; j < 7; j++) { g.strokeStyle = j % 2 ? 'rgba(8,6,30,0.6)' : 'rgba(150,110,200,0.3)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 16; i++) g[i ? 'lineTo' : 'moveTo']((i / 16) * w, (j / 7) * w + noise(i * 1.3, j * 3.1) * 7); g.stroke(); }
  });
  shade.wrapS = shade.wrapT = THREE.ClampToEdgeWrapping;
  const face = fx(new THREE.Mesh(new THREE.PlaneGeometry(7, 3.3), new THREE.MeshBasicMaterial({ map: shade }))); face.position.set(113.5, 4.7, 45.008); group.add(face);
  // 最後の絵。火のそばの岩に、玉の絵が描き足されている
  cliff(group, [[105, 34.6], [109, 31.5], [115, 31], [121, 33]], 8.8, 9, (c) => {
    c.fillStyle = WHITE; c.beginPath(); c.arc(7, 2.4, 1, 0, 7); c.fill(); c.strokeStyle = RED; c.lineWidth = 0.36; c.beginPath(); c.arc(7, 2.4, 0.78, 0.6, 2.6); c.stroke();
    pale(c, 16, 4.2, 7); artDraw(c, ART.person(RED), 3.6, 3.8, 2.2); artDraw(c, ART.person(OCHRE), 10.4, 3.8, 2.2, -1); artDraw(c, ART.herd(WHITE, RED), 13.6, 3.6, 1.8, -1); artDraw(c, ART.camel(OCHRE), 1.3, 3.6, 1.7);
  }, 16, 2.9, 6.3, 9.2);
  fire(group, anim, 110.8, 6.4, 37.2, 0.85);
  [['hand', WHITE, 0.8, 110.5, 3.9], ['hand', OCHRE, 0.7, 111.6, 5], ['gazelle', WHITE, 1.3, 116.1, 4.2], ['hand', WHITE, 0.65, 116.4, 3.2], ['person', OCHRE, 1.3, 110.7, 4.7], ['cow', WHITE, 1.4, 113.4, 4.1]].forEach(([k, c, sc, x, y]) => {
    const m = relief(k === 'cow' ? ART.herd(c, RED) : ART[k](c), sc, 0.04); m.position.set(x, y, 45.03); group.add(m);
  });
}
// 壁の絵の輪郭を、星と細い光の線にする
function constellation(parts) {
  const tx = canvasTex(512, (g) => {
    const X = (x) => 256 + x * 270, Y = (y) => 440 - y * 270, path = (p) => { g.beginPath(); p.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.closePath(); };
    g.lineJoin = 'round';
    for (const [w, c] of [[22, 'rgba(110,150,255,0.35)'], [9, '#e8f0ff']]) { g.strokeStyle = c; g.lineWidth = w; for (const p of parts) { path(p); g.stroke(); } }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.93)'; for (const p of parts) { path(p); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    const star = (x, y, r) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#ffffff'); q.addColorStop(0.3, '#ffe8b0'); q.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
    let last = [];
    for (const p of parts) for (const [x, y] of p.pts) if (last.every(([a, b]) => Math.hypot(a - x, b - y) > 0.2)) { last.push([x, y]); star(X(x), Y(y), last.length % 3 ? 14 : 24); }
  });
  return fx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
}
function finale(group, anim) {
  const walk = [[constellation(ART.herd(WHITE, RED)), 106.6, 13.9, 3.6], [constellation(ART.giraffe()), 111.6, 15.3, 2.9], [constellation(ART.person()), 116.2, 15.1, 2.8], [constellation(ART.herd(WHITE, RED)), 120.6, 13.8, 3.3]];
  walk.forEach(([m, , , k]) => { m.scale.set(k, k, 1); group.add(m); });
  const disc = canvasTex(128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, '#fff6d8'); q.addColorStop(0.35, '#e09030'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const beam = canvasTex(128, (g, w) => { const h = g.createLinearGradient(0, 0, 0, w); h.addColorStop(0, '#000000'); h.addColorStop(1, '#a06820'); g.fillStyle = h; g.fillRect(0, 0, w, w); });
  const add = (geo, map) => { const m = fx(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))); m.position.set(113.5, 6.47, 38.5); group.add(m); return m; };
  const halo = add(new THREE.CircleGeometry(4.6, 48).rotateX(-Math.PI / 2), disc), shaft = (beam.wrapT = THREE.ClampToEdgeWrapping, add)(new THREE.CylinderGeometry(0.9, 2.1, 4.2, 28, 1, true).translate(0, 2.1, 0), beam);
  const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: '#ffe9a0' }), 40), d = new THREE.Object3D(); fx(sparks); group.add(sparks);
  anim.push((t, w) => {
    const night = ease(3.5, 4.6, S.stage || 0), done = S.fin || 0;
    walk.forEach(([m, x, y], i) => { m.position.set(x + Math.sin(t * 0.25) * 0.8 + done * 0.8, y + Math.abs(Math.sin(t * 1.6 + i * 1.3)) * 0.3, 36); m.rotation.z = Math.sin(t * 1.6 + i * 1.3) * 0.05; m.material.opacity = night * (0.25 + 0.75 * done); m.visible = night > 0.05; });
    halo.material.opacity = 0.5 + 0.35 * done + Math.sin(t * 3) * 0.08; shaft.material.opacity = 0.35 + 0.4 * done; halo.visible = shaft.visible = night > 0.05; sparks.visible = done > 0.05;
    for (let i = 0; i < 40; i++) { const k = (i / 40 + t * 0.16) % 1, a = i * 2.4; d.position.set(113.5 + Math.cos(a + t * 0.5) * (1.4 - k * 0.5), 6.5 + k * 4, 38.5 + Math.sin(a + t * 0.5) * (1.4 - k * 0.5)); d.scale.setScalar((1 - k) * done); d.updateMatrix(); sparks.setMatrixAt(i, d.matrix); }
    sparks.instanceMatrix.needsUpdate = true;
  });
}
// 遠くの岩の塔の森。霞 3 段で、玉に遅れてついて来る
function heavens(group) {
  const o = new THREE.Group(); group.add(o); S.around = o;
  const u = { top: { value: C('#3a2a5c') }, low: { value: C('#f6b070') } };
  const dome = fx(new THREE.Mesh(new THREE.SphereGeometry(92, 32, 18), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 low; varying vec3 d; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(-0.1, 0.3, d.y)), 1.0);\n#include <colorspace_fragment>\n }' })));
  dome.renderOrder = -3; o.add(dome); S.sky = u;
  S.towers = [[46, 0], [58, 1], [70, 2]].map(([R, k]) => {
    const l = [], r = rng(91 + k);
    for (let i = 0; i < 120; i++) {
      const a = Math.PI * (0.55 + (i + r() * 0.8) / 120 * 1.4), h = 2.5 + r() * r() * (8 + k * 3) + k * 1.6, w = 0.8 + r() * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
      l.push(piece(CYL(w * 0.45, w, h, 6), '#ffffff', x, h / 2 - 7, z), piece(CYL(w * 0.62, w * 0.4, h * 0.14, 6), '#ffffff', x, h - 7 + h * 0.07, z), piece(CYL(w * 1.5, w * 2.6, 5, 7), '#ffffff', x, -8.5, z));
    }
    for (const g of l) g.deleteAttribute('color');
    const m = fx(new THREE.Mesh(mergeGeometries(l), new THREE.MeshBasicMaterial({ color: '#8a5a6a', fog: false }))); m.renderOrder = -1 - k * 0.5; o.add(m); return m;
  });
  const r = rng(95), st = [];
  for (let i = 0; i < 800; i++) {
    const band = i < 430, a = Math.PI * (0.8 + r() * 0.9), y = band ? 5 + (a - Math.PI * 1.25) * 11 + (r() - 0.5) * (r() - 0.5) * 20 : -4 + r() * 30, R = 76;
    st.push(piece(new THREE.OctahedronGeometry(band && r() < 0.85 ? 0.1 : 0.13 + r() * r() * 0.26, 0), ['#ffffff', '#ffe9b0', '#cfe0ff'][i % 3], Math.cos(a) * R, y, Math.sin(a) * R));
  }
  S.stars = fx(new THREE.Mesh(mergeGeometries(st), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false }))); o.add(S.stars);
  const milk = canvasTex(512, (g, w) => {
    const q = rng(97), dot = (x, y, rad, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    for (let i = 0; i < 360; i++) { const x = q() * w, y = w * (0.95 - x / w * 0.75) + (q() - q()) * 80; dot(x, y, 14 + q() * 34, ['rgba(160,180,255,0.3)', 'rgba(225,195,255,0.28)', 'rgba(255,228,200,0.26)'][i % 3]); }
    for (let i = 0; i < 1500; i++) { const x = q() * w, y = w * (0.95 - x / w * 0.75) + (q() - q()) * 90; g.fillStyle = '#eef0ff'; g.fillRect(x, y, 1.6, 1.6); }
  });
  S.milk = fx(new THREE.Mesh(new THREE.CylinderGeometry(79, 79, 40, 48, 1, true, Math.PI * 0.92, Math.PI * 0.66), new THREE.MeshBasicMaterial({ map: milk, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })));
  S.milk.position.y = 8; o.add(S.milk);
  const n = 420, rm = new THREE.InstancedMesh(BOX(0.018, 0.75, 0.018), new THREE.MeshBasicMaterial({ color: '#d8ecff', transparent: true, opacity: 0.5, depthWrite: false }), n);
  fx(rm); rm.visible = false; o.add(rm);
  S.rain = rm; S.drops = Array.from({ length: n }, () => [(r() - 0.5) * 26, r() * 14, (r() - 0.5) * 26]);
}

// ---- 動く仕掛け ----
// 丸いかば。顔は +z 向き
function hippoBody(neck = true) {
  const M = '#8a5662', D = '#6a3c48', PINK = '#e07868';
  const l = [piece(BALL(1.3, 2), M, 0, -0.9, -0.1, { s: [1, 0.64, 1.15] })];
  if (neck) l.push(piece(BALL(0.75, 2), M, 0, -0.5, 1.45, { s: [1, 0.95, 1] }), piece(BALL(0.66, 2), PINK, 0, -0.66, 2.2, { s: [1.2, 0.72, 1] }));
  for (const s of [-1, 1]) l.push(piece(CONE(0.17, 0.36, 6), D, s * 0.52, 0.3, 1.2, { r: [0, 0, -s * 0.4] }), piece(BALL(0.19, 1), WHITE, s * 0.45, 0.08, 1.92), piece(BALL(0.1, 0), BLACK, s * 0.47, 0.12, 2.08), piece(BALL(0.1, 0), BLACK, s * 0.34, -0.22, 2.75));
  return l;
}
function hippoTray(m, kit) {
  const o = new THREE.Group();
  o.add(solid([...hippoBody(), piece(CYL(1.34, 1.2, 0.14, 8), '#e0a034', 0, -0.09, 0, { r: [0, Math.PI / 8, 0] }), piece(CYL(1.15, 1.15, 0.15, 8), '#a8321f', 0, -0.088, 0, { r: [0, Math.PI / 8, 0] })]));
  const legs = [[-0.75, -0.8], [0.75, -0.8], [-0.75, 0.8], [0.75, 0.8]].map(([x, z]) => { const q = solid([piece(CYL(0.3, 0.36, 1, 8), '#6a3c48', 0, -0.5, 0)]); q.position.set(x, -1.2, z); o.add(q); return q; });
  kit.anim.push((t) => { legs.forEach((q, i) => { q.scale.y = Math.max(0.2, m.py - 1.2 - 6.6 + Math.sin(t * 6 + i * 2) * (m.going ? 0.12 : 0)); }); });
  const wake = fx(new THREE.Mesh(new THREE.RingGeometry(1.7, 2, 40), new THREE.MeshBasicMaterial({ color: '#e8fff8', transparent: true, opacity: 0.4, depthWrite: false }))); wake.rotation.x = -Math.PI / 2; o.add(wake);
  kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); const k = (t * 0.8) % 1; wake.scale.setScalar(0.8 + k * 0.7); wake.material.opacity = 0.5 * (1 - k); wake.position.y = 6.82 - m.py; });
  return o;
}
function chariotTray(m, kit) {
  const o = new THREE.Group();
  o.add(solid([piece(BOX(1.95, 0.1, 1.95), '#a8321f', 0, -0.06, 0), piece(BOX(1.6, 0.11, 1.6), '#e0a034', 0, -0.055, 0), piece(BOX(2.6, 0.1, 0.12), '#5a3018', 1.9, -0.1, 0), piece(CYL(0.08, 0.08, 2.5, 8), '#5a3018', -0.1, -0.45, 0, { r: [Math.PI / 2, 0, 0] })]));
  const wheels = [-1.25, 1.25].map((z) => { const l = [piece(new THREE.TorusGeometry(0.62, 0.08, 6, 24), '#f4e9d2')]; for (let i = 0; i < 4; i++) l.push(piece(BOX(1.2, 0.07, 0.07), '#f4e9d2', 0, 0, 0, { r: [0, 0, i * Math.PI / 4] })); const w = solid(l); w.position.set(-0.1, -0.45, z); o.add(w); return w; });
  const horses = [[-0.75, WHITE], [0.75, OCHRE]].map(([z, c]) => { const h = relief(ART.horse(c), 1.55, 0.22); h.position.set(2.7, -0.85, z); o.add(h); return h; });
  const rider = relief(ART.person(BLACK), 1.2, 0.16); rider.position.set(0.95, -0.05, -0.75); o.add(rider);
  kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); wheels.forEach((w) => { w.rotation.z = -(m.px - m.a[0]) / 0.62; }); horses.forEach((h, i) => { const g = t * (m.going ? 10 : 2.5) + i * 1.4; h.position.y = -0.85 + Math.abs(Math.sin(g)) * (m.going ? 0.22 : 0.04); h.rotation.z = Math.sin(g) * (m.going ? 0.1 : 0.02); }); });
  return o;
}
// かばのあくび。丸印の上で押すと、下あごが跳ね上がる
function yawn(m, kit) {
  const o = new THREE.Group(); o.position.set(m.x, m.y, m.z);
  const jaw = new THREE.Group(); jaw.position.x = -1.1; o.add(jaw);
  const j = [piece(CYL(1.15, 0.8, 0.3, 24), '#a8321f', 1.1, -0.14, 0), piece(new THREE.TorusGeometry(0.66, 0.07, 5, 32), WHITE, 1.1, 0.02, 0, { r: [Math.PI / 2, 0, 0] }), piece(new THREE.TorusGeometry(0.3, 0.05, 5, 24), OCHRE, 1.1, 0.02, 0, { r: [Math.PI / 2, 0, 0] })];
  for (const s of [-1, 1]) j.push(piece(CONE(0.12, 0.5, 6), WHITE, 2.05, 0.2, s * 0.65));
  jaw.add(solid(j));
  const h = solid(hippoBody(false).concat(piece(BALL(0.8, 2), '#8a5662', 0, -0.35, 1.3)));
  h.position.set(-0.2, -0.45, -2.5); o.add(h);
  let t0 = -9, was = m.hit;
  kit.anim.push((t) => { if (m.hit !== was) { was = m.hit; t0 = t; } const k = t - t0; jaw.rotation.z = k < 1.2 ? Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.75 : Math.max(0, Math.sin(t * 1.3)) * 0.02; });
  return o;
}
function ostrichMan(m, kit) {
  const o = new THREE.Group(), body = relief(ART.ostrich(), 1.15, 0.36); body.position.y = -0.36; o.add(body);
  let last = 0, face = 0;
  kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); const d = m.pz - last; last = m.pz; if (Math.abs(d) > 0.001) face = d > 0 ? -Math.PI / 2 : Math.PI / 2; o.rotation.y = face; body.rotation.z = Math.sin(t * 12) * 0.08; });
  return o;
}
function devil(m, kit) {
  const o = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#f0c078', transparent: true, opacity: 0.55, depthWrite: false });
  const rings = [0, 1, 2, 3, 4, 5].map((i) => { const q = fx(new THREE.Mesh(new THREE.TorusGeometry(0.16 + i * 0.08, 0.055, 5, 18, 5), mat)); q.rotation.x = Math.PI / 2; q.position.y = -0.2 + i * 0.22; o.add(q); return q; });
  kit.anim.push((t) => { o.position.set(m.px, m.py, m.pz); rings.forEach((q, i) => { q.rotation.z = t * (9 - i) + i; q.position.x = Math.sin(t * 5 + i * 0.8) * 0.06 * i; }); });
  return o;
}

// ---- 床の手ざわり ----
function floorTex(kind) {
  const t = canvasTex(256, (g, s) => {
    const r = rng(kind.length * 7 + 3);
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1300; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,40,30,0.16)' : 'rgba(255,255,255,0.4)'; g.fillRect(r() * s, r() * s, 1 + r() * 4, 1 + r() * 3); }
    if (kind === 'stone') {
      g.strokeStyle = 'rgba(70,35,20,0.34)'; g.lineWidth = 2.5;
      for (let i = 0; i < 9; i++) { let y = (i + 0.5) * s / 9; g.beginPath(); g.moveTo(0, y); for (let x = 32; x <= s; x += 32) g.lineTo(x, y + (x === s ? 0 : r() * 12 - 6)); g.stroke(); }
    } else if (kind === 'grass') {
      for (let i = 0; i < 1100; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(70,90,20,0.45)' : 'rgba(255,250,200,0.55)'; g.lineWidth = 1.6; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 7, y + r() * 4 - 2); g.stroke(); }
    } else {
      g.strokeStyle = 'rgba(80,45,25,0.6)'; g.lineWidth = 3;
      for (let i = 0; i < 40; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) g.lineTo(x += r() * 50 - 25, y += r() * 50 - 25); g.stroke(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const white = ['#ffffff', '#f0ece6'];

export default {
  ground: -5,
  dust: [0.2, 0.04, '#ffe0b0'],
  floor: { main: ['#d09064', '#c28056'], floor: ['#d09064', '#c28056'], lawn: ['#b4ac54', '#a6a04c'] },
  trim: null, thick: 0.36, skirt: 0.45,
  mat(name) {
    const map = floorTex(name === 'lawn' ? 'grass' : name === 'crumble' ? 'mud' : 'stone');
    return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, vertexColors: true, roughness: 0.9 });
  },
  side(name) { return new THREE.MeshStandardMaterial({ color: lin(name === 'lawn' ? '#8a5a30' : '#8a4228'), roughness: 0.95, side: THREE.DoubleSide, flatShading: true }); },
  paint(s, u, v) {
    const e = Math.abs(v * 2 - 1), wave = Math.sin(u * 31 + Math.sin(v * 6) * 1.6);
    if (s.skin === 'ledge') return C(e > 0.78 ? '#8a3c24' : wave > 0.6 ? '#e8a870' : wave < -0.6 ? '#b06440' : '#d09064');
    if (s.skin === 'grass') return C(e > 0.8 ? '#7a6030' : wave > 0.4 ? '#d8cc6a' : wave < -0.5 ? '#88983c' : '#b4ac54');
    if (s.skin === 'shallow') return C(e > 0.7 ? '#6a8858' : wave > 0.55 ? '#d8f0d8' : '#7fb8a4');
    if (s.skin === 'trample') return C(e > 0.82 ? '#8a5a2c' : Math.abs(v - 0.3) < 0.07 || Math.abs(v - 0.7) < 0.07 ? '#c89458' : wave > 0.5 ? '#c8bc5c' : '#a8a048');
    if (s.skin === 'sand') { const rip = Math.sin(u * 70 + v * 5); return C(e > 0.8 ? '#b86c38' : rip > 0.5 ? '#f8cc80' : rip < -0.5 ? '#c88444' : '#e4a860'); }
    return C('#ffffff');
  },
  // 縁は低い石の列
  rails(rails) {
    const l = [], r = rng(13);
    for (const q of rails) {
      const [cx, cy, cz] = q.c, [ux, uy, uz] = q.u, e = q.e[0], h = q.e[1], base = cy - h, n = Math.max(2, Math.round(e * 2 / 0.42));
      for (let i = 0; i < n; i++) { const f = ((i + 0.5) / n) * 2 - 1, k = h * (0.8 + r() * 0.45); l.push(piece(BALL(0.21, 0), ROCK[Math.floor(r() * 5)], cx + ux * e * f, base + uy * e * f + k * 0.7, cz + uz * e * f, { s: [1, k / 0.22, 1], r: [0, r() * 3, 0] })); }
    }
    return solid(l);
  },
  mover(m, kit) {
    if (m.skin === 'hippo') return hippoTray(m, kit);
    if (m.skin === 'chariot') return chariotTray(m, kit);
    if (m.skin === 'yawn') return yawn(m, kit);
    if (m.skin === 'ostrich') return ostrichMan(m, kit);
    if (m.skin === 'devil') return devil(m, kit);
    return null;
  },
  // 火の粉の上昇気流
  float(f, kit) {
    const n = 90, im = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: '#ff9a30', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n)), d = new THREE.Object3D(), r = rng(19);
    const P = Array.from({ length: n }, () => [f.x + r() * f.w, r(), f.z + r() * f.d]);
    fire(kit.base, kit.anim, f.x + f.w / 2 - 0.3, 2.98, f.z + f.d / 2 + 1.2, 0.7);
    kit.anim.push((t) => { P.forEach(([x, p, z], i) => { const k = (p + t * 0.45) % 1; d.position.set(x + Math.sin(t * 3 + i) * 0.15, 3 + k * 6, z); d.scale.set((1 - k) * 0.45 + 0.12, ((1 - k) * 0.45 + 0.12) * 4, (1 - k) * 0.45 + 0.12); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; });
    return im;
  },
  crumble() {
    return solid([piece(BOX(0.93, 0.3, 0.93), '#b88a60', 0, 0, 0), piece(BOX(0.4, 0.04, 0.42), '#d2a878', -0.23, 0.14, -0.22), piece(BOX(0.42, 0.04, 0.38), '#c89c6e', 0.23, 0.14, -0.2), piece(BOX(0.38, 0.04, 0.42), '#c89c6e', -0.2, 0.14, 0.23), piece(BOX(0.42, 0.04, 0.42), '#d8b080', 0.23, 0.14, 0.22)]);
  },
  // 中間点は積み石。通ると上の石が灯る
  check(c, i, kit) {
    const o = new THREE.Group(), x = c.x + 0.3, z = c.z + 0.3;
    o.add(solid([piece(BALL(0.24, 0), '#8c4228', 0, 0.14, 0, { s: [1, 0.65, 1] }), piece(BALL(0.17, 0), '#cf8450', 0.02, 0.39, 0, { s: [1, 0.7, 1] })]));
    const mat = new THREE.MeshStandardMaterial({ color: '#f4e9d2', emissive: lin('#ffb040'), emissiveIntensity: 0, roughness: 0.6 }), top = new THREE.Mesh(BALL(0.12, 0), mat); top.position.y = 0.6; o.add(top); o.position.set(x, c.h, z);
    kit.anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 1.8 + Math.sin(t * 5) * 0.3 : 0.05; });
    return o;
  },
  goal(G, kit) {
    const o = new THREE.Group(); o.position.set(G.x + G.w / 2, G.h, G.z + G.d / 2);
    const l = [piece(CYL(1.3, 1.3, 0.03, 40), '#a8321f', 0, 0.02, 0), piece(CYL(1.0, 1.0, 0.035, 40), '#f4e9d2', 0, 0.023, 0), piece(CYL(0.66, 0.66, 0.04, 40), '#e0a034', 0, 0.026, 0), piece(CYL(0.3, 0.3, 0.045, 30), '#241612', 0, 0.029, 0)];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; l.push(piece(BALL(0.18, 0), ROCK[i % 5], Math.cos(a) * 1.55, 0.12, Math.sin(a) * 1.55)); }
    o.add(solid(l, false));
    return o;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#3a2a5c'); q.addColorStop(1, '#f6b070'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  react(e, { burst }) {
    if (e.type === 'strike') burst({ x: 45.8, y: 8.6, z: 23 }, 50, 4.5, ['#ffffff', '#a8e8e0'], 0.9, 1.6, 2);
    else if (e.type === 'goal') for (const [x, y, z] of [[108, 10, 36], [114, 12, 34], [119, 11, 37]]) burst({ x, y, z }, 40, 3, ['#ffd070', '#fff4d0', '#ff7040'], 1.2, 2, 1.6);
    return false;
  },
  build(kit) {
    const { group, anim, lv } = kit;
    S.stage = 0; S.y = 0.98; S.lift = 0; S.fov = 30; S.ox = 0; S.oz = 0;
    gather(lv); terrain(group); supports(group, lv); shelter(group, anim); hunt(group, anim); grasses(group, anim); lake(group, anim); herd(group, anim); divide(group, anim); dry(group, anim); nightfield(group, anim); heavens(group); finale(group, anim);
    S.rise = 0; S.fin = 0;
    // 上昇の場面の、たき火の橙の照り返し
    S.warm = new THREE.PointLight('#ff6a14', 0, 12, 1.4); S.warm.position.set(111.4, 3.9, 50); group.add(S.warm);
    fire(group, anim, 112.3, 3, 48.8, 1.8);
    S.lit = new Set();
    group.traverse((o) => { const m = o.material; if (m && m.isMeshStandardMaterial && m.emissive.getHex() === 0) S.lit.add(m); });
    S.lit.add(paintMat);
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, camera, dt } = env, b = w.ball, x = b.x, z = b.z;
    // 0:夕方の岩陰 1:絵の中の朝 2:雨の昼 3:群れの午後 4:乾いた夕焼け 5:星空
    const want = z > 36 || x > 104 ? 5 : x > 77 ? 4 : x > 45 && z > 18 ? 3 : z > 4 ? 2 : x > 15 ? 1 : 0;
    S.stage += (want - S.stage) * (1 - Math.exp(-1.3 * dt));
    const k = w.done ? 5 : S.stage + 0, n = Math.min(4, Math.floor(k)), f = ease(0, 1, k - n), P = HOURS[n], Q = HOURS[n + 1];
    const mix = (key) => C(P[key]).lerp(C(Q[key]), f), num = (key) => P[key] + (Q[key] - P[key]) * f;
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(...P.at.map((v, i) => v + (Q.at[i] - v) * f));
    fill.color.copy(mix('fill')); fill.groundColor.copy(mix('g')); fill.intensity = num('fi'); rim.color.copy(mix('fill'));
    haze.color.copy(mix('low')); haze.near = num('near'); haze.far = 90;
    scene.environmentIntensity = num('env');
    S.sky.top.value.copy(mix('top')); S.sky.low.value.copy(mix('low'));
    S.towers.forEach((m, i) => m.material.color.copy(mix('rock')).lerp(mix('low'), 0.24 + i * 0.28));
    S.around.position.set(b.x, b.y - 3, b.z);
    const night = ease(4.3, 5, k), rain = ease(1.55, 2, k) * ease(2.7, 2.3, k);
    const glow = lin('#0a1648').multiplyScalar(night);
    S.lit.forEach((m) => m.emissive.copy(glow));
    S.stars.visible = S.milk.visible = night > 0.02; S.stars.material.opacity = S.milk.material.opacity = night;
    S.rain.visible = rain > 0.03;
    if (S.rain.visible) {
      const o = S.tmp || (S.tmp = new THREE.Object3D());
      o.rotation.set(0.1, 0, -0.14);
      S.drops.forEach(([dx, dy, dz], i) => { o.position.set(dx, ((dy - t * 14) % 14 + 14) % 14 - 2, dz); o.scale.set(1, rain, 1); o.updateMatrix(); S.rain.setMatrixAt(i, o.matrix); });
      S.rain.instanceMatrix.needsUpdate = true;
    }
    // 見せ場では目線を下げて引く
    const tall = camera.aspect < 0.8;
    const open = ease(16, 8, x) * ease(8, 4, z);
    const stam = ease(52, 57, x) * ease(76, 70, x) * ease(17, 21, z);
    const split = ease(76, 80, x) * ease(92, 87, x) * ease(39, 36, z);
    const end = w.done ? 1 : ease(108, 111, x) * ease(5.2, 6.4, b.y);
    const eve = ease(101, 106, x) * (1 - end);
    const water = ease(5, 9, z) * ease(17, 13, z) * ease(30, 32, x) * ease(36, 34, x);
    const wy = 0.98 - 0.4 * stam - 0.5 * split - 0.78 * end - 0.34 * eve - 0.2 * water - 0.3 * open;
    const wl = 0.7 * stam + 3.2 * split + 3.4 * end + 1.6 * eve + 0.6 * water + 1.6 * open;
    const wf = 30 + stam * (tall ? 11 : 2) + split * (tall ? 13 : 9) + end * (tall ? 12 : 9) + eve * 3 + water * 6 + open * 3;
    const wz = -2.2 * stam - 1.5 * end, wx = 0.6 * stam;
    // 上昇気流では下から見上げる
    const rise = w.done ? 0 : ease(107.5, 110, x) * ease(42.8, 45, z) * ease(3.1, 3.8, b.y) * ease(9, 8, b.y);
    S.rise += (rise - S.rise) * (1 - Math.exp(-6 * dt));
    S.warm.intensity = ease(104, 110, x) * (w.done ? 5 : 5 + S.rise * 6);
    fill.intensity *= 1 - 0.35 * S.rise;
    const e = 1 - Math.exp(-2.2 * dt);
    S.y += (wy - S.y) * e; S.lift += (wl - S.lift) * e; S.fov += (wf - S.fov) * e; S.ox += (wx - S.ox) * e; S.oz += (wz - S.oz) * e;
    const dist = camera.position.length();
    const up = S.rise, look = new THREE.Vector3(S.ox - S.lift * 0.2, S.lift, S.oz - S.lift * 0.2).lerp(new THREE.Vector3(0, -0.45, 0), up);
    camera.position.set(1, S.y + (-0.17 - S.y) * up, 1).setLength(dist); let fov = S.fov + (10 * (tall ? 1.7 : 1) - S.fov) * up;
    // クリアしたら岩のアーチの正面へ回り、空を広く見上げる。面の回転は打ち消す
    S.fin = w.done ? Math.min(1, S.fin + dt / 1.3) : 0;
    if (S.fin > 0) {
      const f = ease(0, 1, S.fin), yaw = new THREE.Vector3(0, 1, 0), D = dist + (8 - dist) * f;
      camera.position.normalize().lerp(new THREE.Vector3(0.1, 0.12, 1).normalize().applyAxisAngle(yaw, w.yaw || 0), f).setLength(D);
      look.lerp(new THREE.Vector3(0, 3.5, -2).applyAxisAngle(yaw, w.yaw || 0), f);
      fov += ((tall ? 90 : 68) - fov) * f; camera.near = 1;
    }
    camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  },
};
// 時刻ごとの光と空
const HOURS = [
  { sun: '#ffe2b8', p: 2.6, at: [9, 8, 6], fill: '#7c9cff', g: '#44486c', fi: 1.35, top: '#3a3470', low: '#f4b080', rock: '#5a2c40', near: 36, env: 0.5 },
  { sun: '#fff0d0', p: 2.7, at: [8, 13, 1], fill: '#d8ecff', g: '#80603c', fi: 0.65, top: '#5a9ce0', low: '#f8e0b8', rock: '#8a5448', near: 30, env: 0.8 },
  { sun: '#d8e4f0', p: 1.7, at: [6, 14, 4], fill: '#b8d4e8', g: '#4a5c44', fi: 1.05, top: '#4a6484', low: '#a8c4c8', rock: '#4a5464', near: 22, env: 0.6 },
  { sun: '#ffe0a0', p: 3, at: [12, 10, 2], fill: '#d0e0ff', g: '#8a6c34', fi: 0.6, top: '#4a80d0', low: '#f8d898', rock: '#8a4a38', near: 32, env: 0.8 },
  { sun: '#ffd4b0', p: 2.4, at: [13, 6, 5], fill: '#90a0ff', g: '#585078', fi: 1.2, top: '#40348c', low: '#ff8c84', rock: '#6a2a40', near: 30, env: 0.6 },
  { sun: '#a8c4ff', p: 1.7, at: [-4, 14, 8], fill: '#6c88ff', g: '#283060', fi: 1.5, top: '#050a2c', low: '#35489c', rock: '#10163c', near: 28, env: 0.35 },
];
