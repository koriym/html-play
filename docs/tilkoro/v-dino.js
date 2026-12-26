// 恐竜の谷の見た目。恐竜は先細りの管と丸みで組む
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = 2.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const V3 = (p) => new THREE.Vector3(...p);

// ───── 絵
const made = {};
const pic = (k, size, draw, srgb = true) => (made[k] ||= canvasTex(size, (g, s) => draw(g, s, rng(k.length * 977 + size)), srgb));
const speckle = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.25 + r() * 0.55; g.beginPath(); g.ellipse(r() * s, r() * s, a + r() * b, (a + r() * b) * 0.6, r() * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; };
const P = {
  earth: () => pic('earth', 512, (g, s, r) => { g.fillStyle = '#e8d6b0'; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, ['#c9a878', '#fff0cc', '#a98a5c', '#d8bd8c'], 2, 9); speckle(g, s, r, 90, ['#8d7a58', '#f4ead0'], 6, 8); }),
  scales: () => pic('scales', 512, (g, s, r) => {
    g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, s, s);
    const n = 20, q = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + (j & 1) * 0.5) * q + r() * 4, y = j * q + r() * 4, c = 205 + r() * 50; for (const dx of [0, -s]) { g.fillStyle = `rgb(${c},${c},${c})`; g.beginPath(); g.arc(x + dx, y, q * (0.45 + r() * 0.14), 0, TAU); g.fill(); g.strokeStyle = 'rgba(110,110,110,.45)'; g.lineWidth = 1.5; g.stroke(); } }
  }),
  rock: () => pic('rock', 512, (g, s, r) => {
    g.fillStyle = '#bfae92'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 130; i++) { g.fillStyle = ['#8d7a62', '#d8c8a8', '#a89880', '#6f6050'][Math.floor(r() * 4)]; g.globalAlpha = 0.5; const x = r() * s, y = r() * s, q = 14 + r() * 34; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * 1.05) * q * (0.6 + r() * 0.6), y + Math.sin(k * 1.05) * q * (0.6 + r() * 0.6)); g.fill(); }
    for (let y = 40; y < s; y += 110 + r() * 60) { g.fillStyle = ['#8d7a62', '#d8c8a8', '#a8825c', '#6f604e'][Math.floor(r() * 4)]; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + y) * 7); g.lineTo(s, y + 14); g.lineTo(0, y + 16); g.fill(); } g.globalAlpha = 1;
    speckle(g, s, r, 700, ['#6a5a48', '#e8dcc0'], 1, 6);
  }),
  twig: () => pic('twig', 512, (g, s, r) => {
    g.fillStyle = '#7a5830'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 700; i++) { const x = r() * s, y = r() * s, a = r() * 3.14, l = 20 + r() * 60; g.strokeStyle = ['#c89a58', '#e8c484', '#8a6234', '#5a3c20', '#a8c060'][Math.floor(r() * (r() < 0.93 ? 4 : 5))]; g.lineWidth = 2 + r() * 5; for (const dx of [0, -s, s]) for (const dy of [0, -s, s]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
  }),
  lava: () => pic('lava', 256, (g, s, r) => {
    // ひび割れた黒い皮と、割れ目の火
    const pts = Array.from({ length: 34 }, () => [r() * s, r() * s]), img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      let a = 1e9, b = 1e9;
      const wx = x + Math.sin(y * 0.098) * 5, wy = y + Math.sin(x * 0.123) * 5;
      for (const [px, py] of pts) { let dx = Math.abs(px - wx) % s, dy = Math.abs(py - wy) % s; if (dx > s / 2) dx = s - dx; if (dy > s / 2) dy = s - dy; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      const e = b - a, hot = Math.max(0, 1 - e / 9), warm = Math.max(0, 1 - e / 22), i = (y * s + x) * 4;
      img.data.set([52 + 190 * warm + 13 * hot, 14 + 80 * warm * warm + 150 * hot * hot, 10 + 70 * hot * hot * hot, 255], i);
    }
    g.putImageData(img, 0, 0);
  }),
  basalt: () => pic('basalt', 512, (g, s, r) => {
    g.fillStyle = '#5a5258'; g.fillRect(0, 0, s, s); speckle(g, s, r, 500, ['#3a343c', '#7a6e74', '#8a7a70'], 3, 12);
    g.strokeStyle = '#ff9a40'; g.lineWidth = 4;
    for (let i = 0; i < 11; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += r() * 90 - 45; y += r() * 90 - 45; g.lineTo(x, y); } g.stroke(); }
  }),
};

// ───── 形
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, N = q.attributes.normal, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i), N.getY(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const shade = (o) => { o.castShadow = o.receiveShadow = true; return o; };
// 索引つきと索引なしを混ぜてまとめられるようにそろえる
const merge = (list) => mergeGeometries(list.some((g) => !g.index) ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list);
const joined = (list, m) => shade(new THREE.Mesh(merge(list), m));
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  return shade(o);
};
// 画面の区画ごとに分けて、見えない区画を描かない
const spread = (g, m, list) => { const cell = {}; for (const q of list) (cell[[Math.floor(0.7071 * (q.p[0] - q.p[2]) / 16), Math.floor(0.4025 * (q.p[0] + q.p[2]) / 14)].join()] ??= []).push(q); return Object.values(cell).map((l) => many(g, m, l)); };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 10) => new THREE.CylinderGeometry(r0, r1, h, k);

// 先細りの管。首・胴・尾・脚はこれ1つで作る。set で曲げ直せる
function snake(n, k, color) {
  n = Math.max(8, Math.round(n * 0.75)); k = Math.max(6, Math.round(k * 0.75));
  const W = k + 1, pos = new Float32Array((n + 1) * W * 3), uv = new Float32Array((n + 1) * W * 2), col = new Float32Array((n + 1) * W * 3), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * W + j, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const c = new THREE.Color();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const v = i * W + j; uv.set([i / n * 4, j / k * 2], v * 2); c.set(color(i / n, -Math.cos(j / k * TAU))).toArray(col, v * 3); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  g.set = (curve, radius) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = curve.getPoint(t), r = radius(t); curve.getTangent(t, T);
      S.crossVectors(T, up); if (S.lengthSq() < 1e-4) S.set(0, 0, 1); S.normalize(); U.crossVectors(S, T);
      // j=0 が腹の下
      for (let j = 0; j <= k; j++) { const a = j / k * TAU, x = Math.sin(a) * r, y = -Math.cos(a) * r; pos.set([p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y, p.z + S.z * x + U.z * y], (i * W + j) * 3); }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  };
  return g;
}
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(V3));
const along = (list) => (t) => { const q = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(q)); return list[i] + (list[i + 1] - list[i]) * (q - i); };
// 背は濃く、腹は淡く、縞を入れる
const skin = (back, belly, stripe, n = 9) => (t, up) => { const c = new THREE.Color(belly).lerp(new THREE.Color(back), ease(-0.6, 0.15, up)); if (stripe && up > 0.2 && Math.sin(t * n * TAU) > 0.55) c.lerp(new THREE.Color(stripe), 0.75); return c; };
const limb = (pts, radii, color, n = 24, k = 14) => snake(n, k, color).set(curve(pts), along(radii));

let hideMat, gloss;
const hide = () => (hideMat ||= phys({ vertexColors: true, map: P.scales(), bumpMap: P.scales(), bumpScale: 2, roughness: 0.66, sheen: 0.5, sheenColor: lin('#ffe8c0'), side: THREE.DoubleSide }));
const plain = () => (gloss ||= phys({ vertexColors: true, roughness: 0.45, clearcoat: 0.3 }));

// 頭。前は +x。目は大きく、口は一本の線
function head(c, o = {}) {
  const g = new THREE.Group(), L = o.len || 1.2, H = o.h || 0.55, W = o.w || 0.5;
  const skull = tint(put(ball(1, 16, 12), [0, 0, 0], null, [L * 0.55, H, W]), c.back);
  const snout = paintBy(put(ball(1, 14, 10), [L * 0.5, -H * 0.18, 0], null, [L * 0.5, H * 0.62, W * 0.72]), (x, y, z, ny) => (ny < -0.2 ? c.belly : c.back));
  const jaw = tint(put(ball(1, 14, 8), [L * 0.36, -H * 0.62, 0], [0, 0, o.open || 0], [L * 0.55, H * 0.3, W * 0.62]), c.belly);
  g.add(joined([skull, snout, jaw], hide()));
  const bits = [], E = H * (o.eye || 1);
  for (const s of [-1, 1]) {
    bits.push(tint(put(ball(E * 0.34), [L * 0.12, H * 0.34, s * W * 0.82]), '#fff8e8'), tint(put(ball(E * 0.21), [L * 0.17, H * 0.36, s * W * 1.02]), '#1a1410'), tint(put(ball(E * 0.07, 8, 6), [L * 0.22, H * 0.45, s * W * 1.18]), '#ffffff'),
      tint(put(ball(H * 0.09, 8, 6), [L * 0.94, -H * 0.02, s * W * 0.3]), '#3a2418'), tint(put(ball(1, 10, 6), [L * 0.1, H * 0.66, s * W * 0.72], [0, 0, o.brow ?? -0.15], [E * (o.brow ? 0.62 : 0.5), E * (o.brow ? 0.2 : 0.16), E * 0.3]), c.stripe || c.back));
    if (o.teeth) for (let i = 0; i < 6; i++) bits.push(tint(put(new THREE.ConeGeometry(0.055, 0.17, 6), [L * (0.3 + i * 0.12), -H * 0.56, s * W * (0.6 - i * 0.035)], [Math.PI, 0, 0]), '#fff6e0'));
  }
  g.add(joined(bits, plain()));
  // まぶた。squint(0..1) で目を細める
  if (o.lids) {
    const lids = [];
    for (const s of [-1, 1]) for (const [from, gap] of [[0, 0.04], [Math.PI / 2, -0.13]]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(E * 0.39, 14, 7, 0, TAU, from, Math.PI / 2), new THREE.MeshStandardMaterial({ color: c.back, roughness: 0.6 }));
      l.position.set(L * 0.15, H * 0.36, s * W * 0.9); g.add(l); lids.push([l, gap]);
    }
    const smiles = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.TorusGeometry(E * 0.27, E * 0.06, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: '#1a1410' })); m.position.set(L * 0.15, H * 0.3, s * (W * 0.9 + E * 0.39)); g.add(m); return m; });
    g.squint = (k) => { for (const m of smiles) m.visible = k > 0.6; for (const [l, gap] of lids) { l.visible = k > 0.03; l.position.y = H * 0.36 + E * (gap + Math.sign(gap) * 0.36 * (1 - k)); } };
    g.squint(0);
  }
  return g;
}

// ───── 時間。0 霧の朝、1 昼、2 噴煙の夕、3 流れ星の夜
const ROUTE = [[1.2, 10.5, 0], [6, 10.6, 0.2], [9.4, 14.5, 0.45], [9.6, 18, 0.6], [14, 18, 0.85], [18, 14, 1], [20, 9, 1], [29, 9, 1.2], [29.2, 15, 1.12], [29.3, 21, 1.45], [22, 23, 2], [15, 24.5, 2.1], [9, 24.5, 2.3], [6, 24.5, 2.7], [1, 24.5, 3]];
const SKY = {
  haze: ['#d4e8e0', '#b4dce4', '#9a6a80', '#1a2450'], sun: ['#ffe6c0', '#fff6e4', '#ff9a58', '#9fb8ff'], power: [2.6, 3.6, 3.0, 2.7],
  env: [0.8, 0.75, 0.5, 0.68], ground: ['#c8e4d8', '#ffffff', '#d0b0b0', '#a8c0f0'], near: [0.5, 6, 6, 4], far: [15, 34, 32, 40], bloom: [0.3, 0.24, 0.55, 0.36],
};
let phase = 0;
const night = { value: 0 }, clock = { value: 0 }, erupt = { value: 0 }, blastAge = { value: -1 }, valley = { value: 0 };
let sky = null;
// 画面全体の色。上端は遠くの空気に溶かす
const GRADE = { gain: ['#eef8f2', '#fffaf0', '#ffe8d4', '#d0dcff'], lift: ['#1a2c28', '#06121c', '#1c1030', '#10183c'], air: ['#e4f2ea', '#a8dcf0', '#c87890', '#22387a'], amt: [0.85, 0.8, 0.55, 0.85], bright: [1.04, 1.2, 1.1, 1.22] };
const grade = { gain: { value: new THREE.Color('#fff') }, lift: { value: new THREE.Color('#000') }, air: { value: new THREE.Color('#fff') }, amt: { value: 0.8 }, bright: { value: 1 } };
const POST = {
  uniforms: grade,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 gain, lift, air; uniform float amt, bright; varying vec2 v;
void main() {
  vec3 c = texture2D(tDiffuse, v).rgb;
  c = min(c * gain * bright, 1.0);
  c += lift * (1.0 - c);
  float far = smoothstep(0.62, 1.02, v.y + 0.05 * sin(v.x * 7.0) + 0.02 * sin(v.x * 23.0));
  c = mix(c, air, far * amt);
  gl_FragColor = vec4(c, 1.0);
}`,
};
const at4 = (list, p) => { const i = Math.min(2, Math.floor(p)); return [list[i], list[i + 1], p - i]; };
const colA = new THREE.Color(), colB = new THREE.Color();
const mixCol = (list, p) => { const [a, b, t] = at4(list, p); return colA.set(a).lerp(colB.set(b), t); };
const mixNum = (list, p) => { const [a, b, t] = at4(list, p); return a + (b - a) * t; };
const tinted = [];

// ───── 地形
const LAVA = [[22.5, 15.5], [25, 19], [25, 22.5], [20, 23.8], [15, 24.6], [11, 28], [8, 34]];
const PEAK = [22.3, 14.2];
const POND = [15, 16.5, 6.5];
const segDist = (x, z, list) => { let d = 1e9; for (let i = 0; i + 1 < list.length; i++) { const [ax, az] = list[i], [bx, bz] = list[i + 1], vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; };
const lavaD = (x, z) => segDist(x, z, LAVA);
const noise = (x, z) => Math.sin(x * 0.31 + z * 0.17) * 0.6 + Math.sin(x * 0.11 - z * 0.29 + 2) * 0.7 + Math.sin(x * 0.83 + z * 0.71) * 0.18;
const height = (x, z) => {
  let h = GROUND + noise(x, z) * 0.7;
  const pond = Math.hypot(x - POND[0], (z - POND[2 - 1]) * 1.2);
  h -= 1.3 * (1 - ease(3.5, POND[2], pond));
  h -= 1.4 * (1 - ease(1.8, 3.4, lavaD(x, z)));
  return h;
};
const zone = (x, z) => ({ lava: 1 - ease(3, 9, lavaD(x, z)), rock: 1 - ease(5, 10, Math.hypot(x - 26, z - 10)), forest: 1 - ease(8, 14, Math.hypot(x - 6, z - 13)) });

const FLOOR = { main: ['#d8b478', '#cfa86a'] };
export default {
  ground: GROUND - 2,
  dust: [0.25, 0.05, '#fff2c0'],
  floor: { main: FLOOR.main, nest: ['#e0b878', '#d0a460'], trail: ['#d2a868', '#bc9050'] },
  rail: { color: '#8a5c34', roughness: 0.75, clearcoat: 0.2 },
  trim: null,
  thick: 0.24,
  mat(name) {
    const m = name === 'hide' ? phys({ vertexColors: true, map: P.scales(), bumpMap: P.scales(), bumpScale: 2.4, roughness: 0.62, sheen: 0.4, sheenColor: lin('#ffe8c0') })
      : name === 'nest' ? phys({ vertexColors: true, map: P.twig(), bumpMap: P.twig(), bumpScale: 3, roughness: 0.8 })
        : name === 'stone' ? phys({ vertexColors: true, map: P.basalt(), bumpMap: P.basalt(), bumpScale: 3, roughness: 0.6, emissive: lin('#ff6010'), emissiveIntensity: 0.06 })
          : name === 'root' ? phys({ vertexColors: true, map: P.rock(), bumpMap: P.rock(), bumpScale: 3, roughness: 0.75 })
            : phys({ vertexColors: true, map: P.earth(), bumpMap: P.earth(), bumpScale: 2.5, roughness: 0.85 });
    m.side = THREE.DoubleSide;
    return m;
  },
  side(name) {
    const color = { hide: '#5f7a4a', nest: '#8a6438', stone: '#2e2830', root: '#8a6a4a', trail: '#8a6a40' }[name] || '#c0a080';
    return phys({ color, map: name === 'hide' ? P.scales() : name === 'nest' ? P.twig() : P.rock(), roughness: 0.9, side: THREE.DoubleSide });
  },
  paint(s, u, v) {
    const k = s.skin, rim = Math.abs(v - 0.5) * 2, c = new THREE.Color();
    if (k === 'hide') { c.set('#8fae62'); if (Math.sin(u * 34 + Math.sin(v * 9) * 1.2) > 0.5) c.lerp(new THREE.Color('#4f7048'), 0.7); c.lerp(new THREE.Color('#e8d8a0'), ease(0.65, 1, rim)); if (rim < 0.12) c.lerp(new THREE.Color('#c8d890'), 0.6); }
    else if (k === 'trail') { c.set('#d8b070').lerp(new THREE.Color('#6f9a48'), ease(0.45, 0.8, rim + Math.sin(u * 60) * 0.08)); }
    else if (k === 'nest') c.set(Math.sin(u * 50 + v * 23) > 0.3 ? '#e8c890' : '#caa066').lerp(new THREE.Color('#a87840'), 1 - ease(0.1, 0.5, v));
    else if (k === 'stone') c.set('#d8ccd0').lerp(new THREE.Color('#ffb080'), ease(0.6, 1, Math.max(rim, Math.abs(u - 0.5) * 2)));
    else c.set('#c89a6a').lerp(new THREE.Color('#7a9a50'), ease(0.6, 1, rim));
    return '#' + c.getHexString();
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#7fb0b8'); q.addColorStop(1, '#f0ead0'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  goal(G) { return new THREE.Group(); },
  check(c, i) {
    // 中継点は足あと。通ると光る
    const m = phys({ color: '#8a6438', emissive: lin('#ffd36a'), emissiveIntensity: 0, roughness: 0.8 }), parts = [];
    for (const [x, z] of [[-0.3, -0.25], [0.3, 0.25]]) {
      parts.push(put(ball(0.13, 10, 6), [x, 0, z], null, [1, 0.12, 1]));
      for (const a of [-0.7, 0, 0.7]) parts.push(put(ball(0.07, 8, 5), [x - Math.cos(a) * 0.2, 0, z + Math.sin(a) * 0.2], [0, a, 0], [1.6, 0.16, 0.8]));
    }
    const o = new THREE.Mesh(mergeGeometries(parts), m); o.position.set(c.x + c.w / 2, c.h + 0.03, c.z + c.d / 2); o.receiveShadow = true;
    o.onBeforeRender = () => {};
    this.checks[i] = m; return o;
  },
  checks: [],
  mover(m, kit) { anim = kit.anim; return mover[m.skin]?.(m) || null; },
  build(kit) { build(kit, this); },
  mood(t, w, e) {
    // 玉に近い道の点から、時間の進み具合を決める
    this.ballMesh = e.ball;
    const b = e.ball.position; let best = 1e9, p = phase;
    for (let i = 0; i + 1 < ROUTE.length; i++) {
      const [ax, az, a] = ROUTE[i], [bx, bz, c] = ROUTE[i + 1], vx = bx - ax, vz = bz - az, q = clamp(((b.x - ax) * vx + (b.z - az) * vz) / (vx * vx + vz * vz), 0, 1), d = Math.hypot(b.x - ax - vx * q, b.z - az - vz * q);
      if (d < best) { best = d; p = a + (c - a) * q; }
    }
    phase += (p - phase) * Math.min(1, (e.dt || 0.016) * 2.5);
    if (Math.abs(p - phase) > 1.2) phase = p;
    night.value = ease(2.35, 3, phase); clock.value = t;
    // 首長竜が持ち上げるあいだは画角を広げ、霧を遠ざけて一望する
    const neck = w.movers.find((m) => m.skin === 'neck');
    const wide = neck && Math.hypot(w.ball.x - neck.px, w.ball.z - neck.pz) < 1.6 && Math.abs(w.ball.y - neck.py) < 1.2 ? ease(0.1, 0.75, neck.s) : 0;
    this.wide = (this.wide || 0) + (wide - (this.wide || 0)) * Math.min(1, (e.dt || 0.016) * 2);
    // かえったら目線を下げて、巣の向こうに夜空を出す
    const cam = e.camera, dt = e.dt ?? 0.016, b0 = w.ball;
    // 見せ場: 首長竜の背、翼竜のかご、火山が吹く瞬間。向きは変えず、高さと寄り引きだけ動かす
    const ptera = w.movers.find((m) => m.skin === 'ptera');
    const onBack = b0.x > 11.6 && b0.x < 16.6 && Math.abs(b0.z - 18) < 1.5 && b0.y > 6;
    const flying = ptera && ptera.s > 0.04 && ptera.s < 0.93 && Math.abs(b0.x - ptera.px) < 1.6 && Math.abs(b0.z - ptera.pz) < 1.6;
    if (w.t < (this.lastT || 0)) { this.blast = 0; this.k = null; }
    this.lastT = w.t;
    if (!this.blast && !w.done && b0.z > 20.8 && b0.x < 25.4 && b0.x > 15 && b0.y < 8.6) this.blast = w.t;
    const age = this.blast ? w.t - this.blast : -1;
    const moment = age >= 0 && !w.done ? ease(0, 0.7, age) * (1 - ease(5, 7, age)) : 0;
    const k = this.k || (this.k = { ride: 0, fly: 0, erupt: 0 });
    const step = (name, want, sp) => { k[name] += (want - k[name]) * Math.min(1, dt * sp); };
    step('ride', onBack && !w.done ? 1 : 0, 1.8); step('fly', flying ? 1 : 0, 1.6); step('erupt', moment, 4);
    erupt.value = k.erupt; blastAge.value = age < 0 || w.done ? -1 : age;
    valley.value = k.fly;
    // 画面の向きや大きさが変わると本体がカメラを置き直すので、そのときの位置を基準にする
    if (!this.cine && (!this.set || cam.position.distanceTo(this.set) > 1e-3)) { this.dist = cam.position.length(); this.near = cam.near; this.farZ = cam.far; }
    const any = k.ride + k.fly + k.erupt;
    if (!w.done) {
      if (this.cine || any > 0.002 || this.set) {
        const elev = 0.98 - 0.36 * k.ride + 0.24 * k.fly - 0.47 * k.erupt, far = this.dist * (1 - 0.3 * k.ride - 0.36 * k.fly - 0.04 * k.erupt);
        const lift = 0.5 * k.ride + 0.6 * k.fly + 3.9 * k.erupt;
        cam.position.set(1, elev, 1).setLength(far); cam.lookAt(0, lift, 0);
        cam.near = Math.max(1, this.near - (this.dist - far) - 6 * k.erupt); cam.far = this.farZ + 45 * k.erupt;
        this.set = any > 0.002 ? cam.position.clone() : null;
      }
      this.cine = 0;
    } else {
      // ゴール後は盤が引きの絵になるので、距離はゴールの瞬間のものを使う
      this.set = null;
      this.cine = Math.min(1, (this.cine || 0) + (e.dt || 0.016) / 1.8);
    }
    const down = ease(0, 1, this.cine);
    if (down) {
      const at = e.ball.getWorldPosition(new THREE.Vector3()).multiplyScalar(down), far = this.dist * (1 - 0.24 * down);
      const low = new THREE.Vector3(1, 0.36, 1).setLength(far).add(at);
      cam.position.set(1, 0.98, 1).setLength(far).lerp(low, down); cam.lookAt(at.x, at.y + 1.9 * down, at.z);
      cam.near = Math.max(1, far - 45); cam.far = far + 130;
    }
    const fov = 30 + 15 * this.wide + 8 * down + 3 * k.fly + 12 * k.erupt;
    if (sky) {
      sky.visible = down > 0.05;
      if (sky.visible) {
        cam.updateMatrixWorld(); sky.parent.updateWorldMatrix(true, false);
        const D = this.dist * 1.2 + 50, H = D * Math.tan(fov * Math.PI / 360);
        sky.position.set(0, 0, -D).applyMatrix4(cam.matrixWorld); sky.parent.worldToLocal(sky.position);
        sky.parent.getWorldQuaternion(sky.quaternion).invert().multiply(cam.quaternion);
        sky.scale.set(H * cam.aspect, H, 1);
      }
    }
    if (down || Math.abs(e.camera.fov - fov) > 0.01) { e.camera.fov = fov; e.camera.updateProjectionMatrix(); }
    if (e.haze) { e.haze.color?.copy(mixCol(SKY.haze, phase)); e.haze.near = mixNum(SKY.near, phase); e.haze.far = e.haze.near + mixNum(SKY.far, phase) + 30 * this.wide + 22 * k.fly + 16 * k.erupt; }
    if (e.scene.background?.isColor) e.scene.background.copy(mixCol(SKY.haze, phase));
    // 噴火の瞬間は空が赤く染まる
    const red = colB.set('#ff6a20');
    e.haze?.color?.lerp(red, k.erupt); if (e.scene.background?.isColor) e.scene.background.lerp(red, k.erupt);
    // 夜空を見せるあいだは空と遠景を深い色にする
    e.haze?.color?.multiplyScalar(1 - 0.72 * down); if (e.scene.background?.isColor) e.scene.background.multiplyScalar(1 - 0.72 * down);
    e.sun.color.copy(mixCol(SKY.sun, phase)); e.sun.intensity = mixNum(SKY.power, phase);
    e.scene.environmentIntensity = mixNum(SKY.env, phase);
    if (e.bloom) e.bloom.strength = mixNum(SKY.bloom, phase);
    for (const m of tinted) m.color.copy(mixCol(SKY.ground, phase));
    grade.gain.value.set(mixCol(GRADE.gain, phase)); grade.lift.value.set(mixCol(GRADE.lift, phase)); grade.air.value.set(mixCol(GRADE.air, phase));
    grade.air.value.lerp(colB.set('#c02c10'), k.erupt);
    grade.amt.value = mixNum(GRADE.amt, phase) * (1 - 0.75 * down) * (1 - 0.55 * k.fly) * (1 - 0.6 * k.erupt); grade.bright.value = mixNum(GRADE.bright, phase);
  },
  post: POST,
};

// ───── 動く物
const EGG = '#f5ecd6';
const mover = {
  compy(m) {
    const g = new THREE.Group(), body = new THREE.Group(), c = { back: '#e88a38', belly: '#ffe0a0', stripe: '#8a4a20' };
    body.add(joined([limb([[-0.6, 0.45, 0], [-0.25, 0.33, 0], [0.05, 0.36, 0], [0.2, 0.55, 0]], [0.02, 0.14, 0.2, 0.09], skin(c.back, c.belly, c.stripe, 6), 14, 10)], hide()));
    const h = head(c, { len: 0.34, h: 0.15, w: 0.13 }); h.position.set(0.24, 0.62, 0); body.add(h);
    const legs = [-1, 1].map((s) => { const l = joined([tint(put(pole(0.045, 0.028, 0.32, 8), [0, -0.14, 0]), c.back), tint(put(ball(1, 8, 6), [0.06, -0.3, 0], null, [0.11, 0.035, 0.06]), c.stripe)], hide()); l.position.set(-0.05, 0.3, s * 0.11); body.add(l); return l; });
    g.add(body);
    let last = [0, 0], yaw = 0;
    anim.push((t, w) => {
      g.position.set(m.px, m.py, m.pz);
      const dx = m.px - last[0], dz = m.pz - last[1], v = Math.hypot(dx, dz); last = [m.px, m.pz];
      if (v > 0.004) yaw = Math.atan2(-dz, dx);
      body.rotation.y = yaw; body.position.y = v > 0.004 ? Math.abs(Math.sin(t * 16)) * 0.08 : 0; body.rotation.z = v > 0.004 ? 0 : Math.sin(t * 2.2) * 0.12;
      legs.forEach((l, i) => { l.rotation.z = v > 0.004 ? Math.sin(t * 16 + i * Math.PI) * 0.8 : 0; });
    });
    return g;
  },
  // 首長竜の首。口にくわえた大きな葉の皿に玉を載せて、崖の上まで運ぶ
  neck(m) {
    const g = new THREE.Group(), c = { back: '#6f9458', belly: '#e8d8a8', stripe: '#46683e' };
    const leafMat = phys({ color: '#3f8c34', map: P.scales(), bumpMap: P.scales(), bumpScale: 2, roughness: 0.5, clearcoat: 0.5, side: THREE.DoubleSide, emissive: lin('#14300a'), emissiveIntensity: 0.3 });
    const tray = new THREE.Group();
    const leaf = new THREE.CircleGeometry(1.3, 40); leaf.rotateX(-Math.PI / 2);
    const A = leaf.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); A.setXYZ(i, x * (1 + 0.1 * Math.cos(a * 9)), 0.32 * ease(0.85, 1.3, r) - 0.06, z * (1 + 0.1 * Math.cos(a * 9))); } leaf.computeVertexNormals();
    tray.add(shade(new THREE.Mesh(leaf, leafMat)));
    const blades = [];
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; if (Math.abs(a - 2.26) < 0.6) continue; blades.push(tint(put(ball(1, 10, 6), [Math.cos(a) * 1.34, 0.12 + (i % 2) * 0.07, -Math.sin(a) * 1.34], [0, a, 0.35], [0.5, 0.05, 0.2]), i % 2 ? '#2f7a30' : '#8ab848')); }
    tray.add(joined(blades, plain()));
    tray.add(shade(new THREE.Mesh(new THREE.TubeGeometry(curve([[-0.95, 0.25, -1.15], [-0.7, -0.2, -0.85], [0, -0.1, 0]]), 12, 0.11, 8), phys({ color: '#5a8a30', roughness: 0.6 }))));
    const veins = [put(block(2.3, 0.012, 0.07), [0, -0.045, 0])];
    for (let i = -4; i <= 3; i++) for (const s of [-1, 1]) veins.push(put(block(0.05, 0.01, 0.8), [i * 0.28 + 0.2, -0.048, s * 0.36], [0, -s * 0.7, 0]));
    tray.add(shade(new THREE.Mesh(mergeGeometries(veins), phys({ color: '#b8e070', roughness: 0.6 }))));
    g.add(tray);
    const geo = snake(48, 18, skin(c.back, c.belly, c.stripe, 13)), neck = shade(new THREE.Mesh(geo, hide())); neck.frustumCulled = false; g.add(neck);
    const h = head({ back: '#94bc68', belly: c.belly, stripe: c.stripe }, { len: 1.8, h: 0.82, w: 0.72, eye: 1.15, lids: true }); g.add(h);
    let k = 0;
    anim.push((t, w) => {
      tray.position.set(m.px, m.py, m.pz);
      // 玉が葉に乗ると、こちらへふり返って目を細める
      const b = w.ball, on = Math.hypot(b.x - m.px, b.z - m.pz) < 1.35 && Math.abs(b.y - m.py) < 1;
      k += ((on ? 1 : 0) - k) * 0.05;
      const sway = Math.sin(t * 1.3) * 0.06, yaw = 1.0 - 1.05 * k, dx = Math.cos(yaw), dz = -Math.sin(yaw);
      // 口もと(葉の縁)は動かさず、そこを軸に頭を回す
      const hx = m.px - 0.95 - dx * 1.5, hy = m.py + 0.62 + sway * 0.2, hz = m.pz - 1.15 - dz * 1.5;
      h.position.set(hx, hy, hz); h.rotation.set(-0.3 * k, yaw, 0.04 + sway, 'YXZ'); h.squint(ease(0.4, 0.95, k));
      // 長い首。近くにいるほど高く弓なりにする
      const B = [16.3, 5.9, 17.3], E = [hx - dx * 0.6, hy + 0.12, hz - dz * 0.6], far = Math.hypot(E[0] - B[0], E[1] - B[1], E[2] - B[2]), arch = clamp((13 - far) * 0.15, 0.2, 1.3);
      const mid = [(B[0] + E[0]) / 2 - arch * 0.5, (B[1] + E[1]) / 2 + arch * 0.85 + 0.4, (B[2] + E[2]) / 2];
      geo.set(curve([B, [B[0] - 0.4 - arch * 0.3, B[1] + 1.2 + arch * 0.4, B[2] - 0.6], mid, [E[0] - dx * 1.3, E[1] + 0.6 + arch * 0.15, E[2] - dz * 1.3], E]), along([1.05, 0.62, 0.45, 0.38]));
    });
    return g;
  },
  anky(m) {
    const g = new THREE.Group(), c = { back: '#b08048', belly: '#f0d8a0', stripe: '#6a4828' };
    const body = new THREE.Group(); body.position.set(m.x - 1.5, m.y, m.z - 2.7); g.add(body);
    body.add(joined([tint(put(ball(1, 20, 14), [0, 0.75, 0], null, [1.55, 0.75, 1.05]), c.back), tint(put(ball(1, 16, 9), [0, 0.55, 0], null, [1.4, 0.55, 0.92]), c.belly),
      ...[-1, 1].flatMap((s) => [-0.85, 0.85].map((x) => tint(put(pole(0.24, 0.3, 0.75, 12), [x, 0.3, s * 0.7]), c.back)))], hide()));
    const spikes = [];
    for (let i = -3; i <= 3; i++) for (const [s, y] of [[-1.5, 0.45], [-0.7, 0.75], [0, 0.8], [0.7, 0.75], [1.5, 0.45]]) { const x = i * 0.36, k = Math.sqrt(Math.max(0.1, 1 - (x / 1.55) ** 2)), a = s * 0.62; spikes.push(tint(put(new THREE.ConeGeometry(0.13 + (Math.abs(s) > 1 ? 0.03 : 0), Math.abs(s) > 1 ? 0.42 : 0.24, 7), [x, 0.75 + Math.cos(a) * 0.75 * k, Math.sin(a) * 1.05 * k], [a, 0, Math.abs(s) > 1 ? -0.1 : 0]), '#f4e4b8')); }
    body.add(joined(spikes, plain()));
    const h = head(c, { len: 0.8, h: 0.4, w: 0.42 }); h.position.set(1.8, 0.65, 0); body.add(h);
    const geo = snake(30, 12, skin(c.back, c.belly, c.stripe, 8)), tail = shade(new THREE.Mesh(geo, hide())); tail.frustumCulled = false; g.add(tail);
    const club = joined([tint(put(ball(0.42, 16, 12), [0, 0, 0], null, [1.1, 0.8, 1.1]), '#8a5c30'), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * TAU; return tint(put(new THREE.ConeGeometry(0.1, 0.3, 7), [Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46], [Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2]), '#f4e4b8'); })], plain()); g.add(club);
    anim.push((t, w) => {
      const a = m.hit ? w.t - m.hit : 99;
      // 振りかぶって(左)、玉の後ろを払い、ゆっくり戻る
      let ang = -0.55 + Math.sin(t * 2) * 0.06;
      if (a < 0.45) ang = -0.55 - ease(0, 0.3, a) * 0.8 + ease(0.3, 0.45, a) * 1.75; else if (a < 2) ang = 0.4 - ease(0.8, 2, a) * 0.95;
      const rx = m.x - 2.1, rz = m.z - 1.9, R = 2.35, th = Math.PI / 2 - 0.62 + ang;
      const cx = rx + Math.sin(th) * R, cz = rz + Math.cos(th) * R * 0.95;
      geo.set(curve([[m.x - 2.6, m.y + 0.75, m.z - 2.7], [rx - 0.5, m.y + 0.55, rz + 0.1], [(rx + cx) / 2 - 0.25, m.y + 0.35, (rz + cz) / 2 + 0.25], [cx, m.y + 0.32, cz]]), along([0.55, 0.38, 0.24, 0.16]));
      club.position.set(cx, m.y + 0.34, cz);
    });
    return g;
  },
  // 翼竜が足でつかんで運ぶ、枝のかご
  ptera(m) {
    const g = new THREE.Group(), c = { back: '#c0503a', belly: '#f0c890' };
    const basket = new THREE.Group(), twig = phys({ map: P.twig(), bumpMap: P.twig(), bumpScale: 3, roughness: 0.8, side: THREE.DoubleSide });
    const floor = new THREE.CircleGeometry(1.25, 28); floor.rotateX(-Math.PI / 2); floor.translate(0, -0.04, 0); basket.add(shade(new THREE.Mesh(floor, twig)));
    const under = new THREE.SphereGeometry(1.28, 28, 8, 0, TAU, Math.PI / 2, Math.PI / 2); under.scale(1, 0.45, 1); under.translate(0, -0.05, 0); basket.add(shade(new THREE.Mesh(under, twig)));
    g.add(basket);
    const bird = new THREE.Group(); bird.scale.setScalar(1.3); g.add(bird);
    bird.add(joined([limb([[-1.1, -0.1, 0], [-0.5, 0, 0], [0.2, 0.05, 0], [0.75, 0.35, 0]], [0.03, 0.34, 0.38, 0.15], skin(c.back, c.belly), 20, 12)], hide()));
    const h = head({ back: c.back, belly: c.belly, stripe: '#7a2418' }, { len: 0.8, h: 0.24, w: 0.2 }); h.position.set(0.9, 0.45, 0); bird.add(h);
    bird.add(joined([tint(put(new THREE.ConeGeometry(0.1, 0.95, 8), [1.65, 0.38, 0], [0, 0, -Math.PI / 2]), '#f0c040'), tint(put(new THREE.ConeGeometry(0.16, 0.85, 8), [0.55, 0.72, 0], [0, 0, 1.15]), '#f0a030')], plain()));
    const wingMat = phys({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, sheen: 0.6, sheenColor: lin('#ffc0a0') });
    const wings = [-1, 1].map((s) => {
      const sh = new THREE.Shape([[0.45, 0], [0.3, 1.2], [0.55, 2.0], [-0.1, 3.3], [-0.45, 2.2], [-0.75, 1.3], [-0.6, 0.5], [-0.8, 0]].map(([x, z]) => new THREE.Vector2(x, z)));
      const w = new THREE.ShapeGeometry(sh); w.rotateX(s * Math.PI / 2);
      const piv = new THREE.Group(); piv.add(shade(new THREE.Mesh(paintBy(w, (x, y, z) => (Math.abs(z) > 2 ? '#8a2c20' : Math.abs(z) > 1.1 ? '#e07848' : '#c0503a')), wingMat)));
      piv.add(joined([limb([[0.4, 0, 0], [0.35, 0.03, s * 1.2], [0.55, 0.02, s * 2], [-0.1, 0, s * 3.3]], [0.11, 0.08, 0.06, 0.015], () => '#7a2418', 16, 6)], plain()));
      bird.add(piv); return { piv, s };
    });
    const ropeMat = phys({ color: '#7a5a30', roughness: 0.9 });
    const ropes = [[-0.95, -0.6], [-0.95, 0.6], [0.6, -0.95]].map(() => { const r = shade(new THREE.Mesh(pole(0.035, 0.035, 1, 6), ropeMat)); g.add(r); return r; });
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    anim.push((t) => {
      basket.position.set(m.px, m.py, m.pz);
      const flap = Math.sin(t * (m.going ? 7 : 2.6)), bx = m.px - 2.1, by = m.py + 2.5 - flap * 0.12, bz = m.pz - 1.3;
      bird.position.set(bx, by, bz); bird.rotation.y = -Math.PI / 2;
      for (const w of wings) w.piv.rotation.x = -w.s * (flap * (m.going ? 0.55 : 0.22) + 0.12);
      [[-1.0, -0.5], [-0.8, 0.8], [0.5, -1.05]].forEach(([x, z], i) => {
        d.set(m.px + x - bx, m.py - by, m.pz + z - bz); const l = d.length(); ropes[i].position.set(bx + d.x / 2, by + d.y / 2, bz + d.z / 2); ropes[i].scale.set(1, l, 1); ropes[i].quaternion.setFromUnitVectors(up, d.normalize());
      });
    });
    return g;
  },
  // 倒れた大きな骨のシーソー
  bone(m) {
    const g = new THREE.Group(), o = new THREE.Group(), bone = phys({ color: '#f0e4c4', map: P.earth(), roughness: 0.55, clearcoat: 0.3 });
    const parts = [put(block(m.len * 2, 0.16, m.hw * 1.7), [0, -0.09, 0])];
    for (const s of [-1, 1]) for (const z of [-1, 1]) parts.push(put(ball(0.34, 16, 12), [s * (m.len - 0.2), -0.26, z * (m.hw - 0.2)]));
    for (const z of [-1, 1]) parts.push(put(pole(0.2, 0.2, m.len * 1.8, 12), [0, -0.2, z * (m.hw - 0.15)], [0, 0, Math.PI / 2]));
    o.add(joined(parts, bone)); o.position.set(m.x, m.y, m.z); g.add(o);
    const rock = shade(new THREE.Mesh(new THREE.ConeGeometry(0.8, m.y - GROUND, 7), phys({ color: '#8a7460', map: P.rock(), flatShading: true, roughness: 0.9 }))); rock.position.set(m.x, (m.y + GROUND) / 2 - 0.45, m.z); g.add(rock);
    anim.push(() => { o.rotation.z = m.a; });
    return g;
  },
};
let anim = null;

// ───── 景色
function build({ group, anim: list, world, r, lv }, view) {
  tinted.length = 0;
  const L = world.stage.nodes;
  // 道からの距離。道に重なる物は置かない
  const way = world.stage.path.map((p) => [p[0], typeof p[1] === 'function' ? 0 : p[1]]);
  const free = (x, z, d) => segDist(x, z, way) > d;

  // 地面
  {
    const W = 130, D = 126, g = new THREE.PlaneGeometry(W, D, 112, 108); g.rotateX(-Math.PI / 2); g.translate(14, 0, 15);
    const A = g.attributes.position, col = new Float32Array(A.count * 3), c = new THREE.Color(), t = new THREE.Color();
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i), z = A.getZ(i), h = height(x, z), k = zone(x, z); A.setY(i, h);
      c.set('#86a854').lerp(t.set('#3f7a3c'), ease(-0.4, 0.9, noise(x * 2.3, z * 2.1)));
      c.lerp(t.set('#2f6a40'), k.forest * 0.6).lerp(t.set('#b09a78'), k.rock * 0.85).lerp(t.set('#4a3c3c'), k.lava);
      if (Math.hypot(x - POND[0], (z - POND[1]) * 1.2) < 6.6 && h < GROUND - 0.1) c.set('#8a8458');
      c.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = phys({ vertexColors: true, map: P.earth().clone(), roughness: 0.95 }); m.map.repeat.set(26, 25); m.map.needsUpdate = true;
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; group.add(o); tinted.push(m);
  }
  // 池
  {
    const m = phys({ color: '#3a9aa0', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.82 }), p = new THREE.CircleGeometry(6.2, 48); p.rotateX(-Math.PI / 2);
    const o = new THREE.Mesh(p, m); o.position.set(POND[0], GROUND - 0.55, POND[1]); o.receiveShadow = true; o.userData.fx = true; group.add(o);
    const ring = fx(new THREE.InstancedMesh(new THREE.RingGeometry(0.92, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d8fff4', transparent: true, opacity: 0.35, depthWrite: false }), 10)); group.add(ring);
    const at = Array.from({ length: 10 }, () => [POND[0] + r() * 8 - 4, POND[1] + r() * 6 - 3, r()]);
    list.push((t) => { at.forEach(([x, z, q], i) => { const k = (t * 0.35 + q) % 1; ring.setMatrixAt(i, place([x, GROUND - 0.52, z], null, [0.3 + k * 1.2, 1, 0.3 + k * 1.2])); }); ring.instanceMatrix.needsUpdate = true; });
  }
  // 溶岩の川
  {
    const c = curve(LAVA.map(([x, z]) => [x, GROUND - 0.55, z])), n = 120, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n), w = 2.4 + Math.sin(i * 0.3) * 0.5, sx = -t.z, sz = t.x; for (const s of [-1, 1]) { pos.push(p.x + sx * w * s, p.y, p.z + sz * w * s); uv.push(i / n * 9, s * 0.6); } if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const map = P.lava().clone(); map.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.75, roughness: 0.6, side: THREE.DoubleSide });
    group.add(new THREE.Mesh(g, m)); list.push((t) => { map.offset.set(-t * 0.06, Math.sin(t * 0.4) * 0.04); });
    const bub = fx(new THREE.InstancedMesh(ball(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd060' }), 26)); group.add(bub);
    const at = Array.from({ length: 26 }, () => { const u = r(), p = c.getPoint(u); return [p.x + r() * 3 - 1.5, p.z + r() * 3 - 1.5, r()]; });
    list.push((t) => { at.forEach(([x, z, q], i) => { const k = (t * 0.5 + q) % 1; bub.setMatrixAt(i, place([x, GROUND - 0.55, z], null, Math.sin(k * Math.PI) * 0.22 * (k < 0.9 ? 1 : 0) + 0.001)); }); bub.instanceMatrix.needsUpdate = true; });
  }
  // 火を噴く山と噴煙
  {
    const at = PEAK, h = 4.6, g = new THREE.CylinderGeometry(1, 1, h, 30, 10, true), A = g.attributes.position;
    // 裾へ行くほど、なだらかに広がる
    for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = (0.9 + 4.4 * (0.5 - y / h) ** 2.2) * (1 + 0.07 * Math.sin(Math.atan2(z, x) * 7 + y * 2) + 0.04 * Math.sin(y * 5 + x * 3)); A.setXYZ(i, x * k, y, z * k); }
    g.computeVertexNormals();
    const o = shade(new THREE.Mesh(paintBy(g, (x, y, z) => (y > h * 0.36 ? '#ff7020' : Math.sin(Math.atan2(z, x) * 5 + y) > 0.85 ? '#e04810' : y > 0 ? '#5a4648' : '#6a5a4c')), phys({ vertexColors: true, map: P.rock(), flatShading: true, roughness: 0.9, side: THREE.DoubleSide })));
    o.position.set(at[0], GROUND + h / 2 - 0.5, at[1]); group.add(o);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb030' })); pool.position.set(at[0], GROUND + h - 0.75, at[1]); group.add(pool);
    // 霧の向こうの遠い火山
    const far = o.clone(); far.position.set(0, GROUND + h * 0.8 - 0.8, -10); far.scale.setScalar(1.6); group.add(far);
    const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), phys({ color: '#b0a0a4', roughness: 1, transparent: true, opacity: 0.38, depthWrite: false }), 16); smoke.userData.fx = true; smoke.frustumCulled = false; group.add(smoke);
    list.push((t) => { for (let i = 0; i < 16; i++) { const k = (t * 0.07 + i / 16) % 1; smoke.setMatrixAt(i, place([at[0] - k * 1.6 + Math.sin(i * 7 + t) * 0.35 * k, GROUND + h - 0.6 + k * 4.5, at[1] - k * 1.6 + Math.cos(i * 5 + t) * 0.35 * k], [k * 3, i, 0], (0.25 + k * 1.1) * (phase > 1.2 ? 1 : 0.55) * Math.min(1, (1 - k) * 3))); } smoke.instanceMatrix.needsUpdate = true; });
  }

  // 火山が吹く瞬間。火の粉と火の玉、黒い噴煙、赤い尾根を逃げる群れの影絵
  {
    const at = PEAK, top = GROUND + 3.8, g = new THREE.Group(); g.visible = false; group.add(g);
    const fire = (geo, color, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color, fog: false }), n); m.userData.fx = true; m.frustumCulled = false; g.add(m); return m; };
    const sparks = fire(new THREE.TetrahedronGeometry(1), new THREE.Color(3.2, 1.5, 0.25), 420), bombs = fire(new THREE.IcosahedronGeometry(1, 0), new THREE.Color(2.6, 0.7, 0.08), 46);
    const seeds = Array.from({ length: 466 }, () => [r() * TAU, r(), r(), r()]);
    const ash = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, fog: false }), 30); ash.userData.fx = true; ash.frustumCulled = false; g.add(ash);
    const O = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0), aim = new THREE.Vector3(), tone = new THREE.Color(), soot = new THREE.Color('#2a0c0a');
    const glow = new THREE.PointLight('#ff6a20', 0, 30, 1.2); glow.position.set(at[0], top + 1.5, at[1]); group.add(glow);
    // 影絵。画面の横向きに並ぶ尾根を置き、群れが右へ走る
    const dark = new THREE.MeshBasicMaterial({ color: '#200604', fog: false, side: THREE.DoubleSide });
    const flat = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    const ridge = new THREE.Group(); ridge.position.set(at[0] - 13, 0, at[1] - 13); ridge.rotation.y = Math.PI / 4; g.add(ridge);
    const hill = (x) => 8 + Math.sin(x * 0.21 + 1) * 0.9 + Math.sin(x * 0.57) * 0.35;
    // 奥の尾根は少し高く、薄い色。どちらも画面の外まで続ける
    const farHill = (x) => 9.3 + Math.sin(x * 0.13 + 3) * 1.1 + Math.sin(x * 0.37 + 1) * 0.4;
    const dim = new THREE.MeshBasicMaterial({ color: '#7a1e0c', fog: false, side: THREE.DoubleSide });
    for (const [line, m, z] of [[hill, dark, 0], [farHill, dim, -0.5]]) {
      const q = new THREE.Mesh(flat([[-110, -3], ...Array.from({ length: 221 }, (_, i) => [i - 110, line(i - 110)]), [110, -3]]), m); q.position.z = z; ridge.add(q);
    }
    // 赤い空。尾根の後ろに立てる
    {
      const q = new THREE.PlaneGeometry(260, 40, 1, 4).translate(0, 25, -1.5), A = q.attributes.position, col = [], tone = new THREE.Color();
      for (let i = 0; i < A.count; i++) tone.set(['#ffa030', '#ff6418', '#c82c10', '#7a140c', '#400808'][Math.round((A.getY(i) - 5) / 10)]).toArray(col, i * 3);
      q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      ridge.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
    }
    const body = {
      sauro: flat([[-3.4, 0.9], [-1.8, 1.6], [-0.6, 2.3], [0.6, 2.2], [1.2, 2.6], [2.0, 4.3], [2.5, 4.7], [3.3, 4.5], [3.25, 4.15], [2.6, 4.1], [2.1, 3.0], [1.7, 1.7], [1.0, 1.05], [-0.9, 1.0], [-1.9, 1.05]]),
      rex: flat([[-3, 1.9], [-1.4, 2.1], [-0.2, 2.5], [0.7, 3.1], [1.2, 3.5], [2.2, 3.45], [2.3, 3.05], [1.5, 2.9], [2.1, 2.55], [1.5, 2.45], [1.25, 2.2], [1.6, 1.8], [1.1, 1.9], [0.8, 1.2], [-0.2, 1.1], [-1.2, 1.55]]),
      horn: flat([[-2.2, 0.9], [-1.0, 1.9], [0.4, 2.0], [0.9, 2.7], [1.3, 2.2], [2.1, 3.0], [1.8, 2.0], [2.7, 2.0], [2.0, 1.55], [2.2, 1.1], [1.2, 0.8], [-1.0, 0.75]]),
    };
    const leg = [[-0.28, 0], [0.24, 0], [0.1, -0.75], [0.34, -1.3], [-0.12, -1.3], [-0.2, -0.7]];
    // 脚の開きが違う2枚を入れ替えて走らせる
    const white = new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide });
    const frames = Object.fromEntries(Object.entries(body).map(([kind, b]) => [kind, [0.55, -0.55].map((swing) => {
      const m = new THREE.InstancedMesh(mergeGeometries([b, ...[-0.9, -0.4, 0.5, 1.0].map((x, j) => flat(leg).rotateZ(j % 2 ? -swing : swing).translate(x, 1.2, 0))]), white, 5);
      m.userData.fx = true; m.frustumCulled = false; ridge.add(m); return m;
    })]));
    const used = {};
    const runners = [['sauro', 1.15], ['horn', 0.85], ['rex', 0.75], ['sauro', 0.7], ['horn', 0.65], ['rex', 1], ['sauro', 0.95], ['horn', 0.8], ['sauro', 0.6], ['rex', 0.6], ['horn', 0.9]].map(([kind, sc], i) => ({ kind, sc: sc * 1.2, i: (used[kind] = (used[kind] ?? -1) + 1), x: -18 + i * 3.4 + r(), speed: 2.6 + r() * 0.6, k: r() * 6 }));
    // 1頭おきに奥の尾根へ。色は手前と奥の2段
    runners.forEach((q, i) => {
      q.far = i % 2 === 1; if (q.far) q.sc *= 0.75;
      for (const m of frames[q.kind]) m.setColorAt(q.i, (q.far ? dim : dark).color);
    });
    const bird = flat([[-1.1, 0.35], [-0.35, 0.05], [0, 0.28], [0.75, 0.1], [0.35, -0.08], [1.1, -0.45], [0.05, -0.18], [-0.3, -0.25]]);
    const flyers = new THREE.InstancedMesh(bird, dark, 9); flyers.userData.fx = true; flyers.frustumCulled = false; ridge.add(flyers);
    const birds = Array.from({ length: 9 }, () => ({ x: r() * 30 - 15, y: 11 + r() * 3.4, k: r() * 6, sc: 0.55 + r() * 0.6 }));
    list.push((t, w) => {
      const a = blastAge.value, on = a >= 0 && (erupt.value > 0.01 || a < 16);
      g.visible = on; glow.intensity = on ? 40 * ease(0, 0.4, a) * (1 - ease(6, 14, a)) : 0;
      if (!on) return;
      const power = ease(0, 0.5, a) * (1 - 0.6 * ease(7, 12, a)) * (1 - ease(13, 16, a));
      seeds.forEach(([dir, p, q, d], i) => {
        const big = i >= 420, life = big ? 2.6 : 2.2, u = ((a / life + d) % 1) * life, v = (big ? 6 : 5) + q * (big ? 4.5 : 8), side = (big ? 1.2 : 0.4) + p * (big ? 3 : 3.4);
        const y = top + v * u - 3.4 * u * u, x = at[0] + Math.cos(dir) * side * u, z = at[1] + Math.sin(dir) * side * u;
        const sc = Math.max(0.001, power * (big ? 0.16 + p * 0.22 : 0.05 + q * 0.07) * (y > GROUND ? 1 : 0));
        // 飛ぶ向きに細長くして、尾を引く火の粉にする
        O.position.set(x, y, z); O.scale.set(sc, sc * (1 + Math.abs(v - 6.8 * u) * (big ? 0.12 : 0.55)), sc); aim.set(Math.cos(dir) * side, v - 6.8 * u, Math.sin(dir) * side).normalize(); O.quaternion.setFromUnitVectors(UP, aim); O.updateMatrix();
        (big ? bombs : sparks).setMatrixAt(big ? i - 420 : i, O.matrix);
      });
      for (let i = 0; i < 30; i++) { const q = (a * 0.16 + i / 30) % 1; ash.setMatrixAt(i, place([at[0] - q * 4 + Math.sin(i * 7) * q * 2.2, top + q * 8.5, at[1] - q * 4 + Math.cos(i * 5) * q * 2.2], [i, q * 3, 0], Math.max(0.001, power * (0.35 + q * 2) * Math.min(1, (1 - q) * 4)))); ash.setColorAt(i, tone.set('#ff7a28').lerp(soot, ease(0, 0.4, q))); }
      sparks.instanceMatrix.needsUpdate = bombs.instanceMatrix.needsUpdate = ash.instanceMatrix.needsUpdate = ash.instanceColor.needsUpdate = true;
      ridge.visible = erupt.value > 0.05; ridge.position.y = (erupt.value - 1) * 5;
      for (const q of runners) {
        const x = ((q.x + a * q.speed + 20) % 40 + 40) % 40 - 20, gait = a * 9 + q.k, pose = Math.sin(gait) > 0 ? 0 : 1;
        for (let f = 0; f < 2; f++) frames[q.kind][f].setMatrixAt(q.i, place([x, (q.far ? farHill : hill)(x) + 0.05 + Math.abs(Math.sin(gait)) * 0.22, q.far ? -0.45 : 0.05], [0, 0, Math.sin(gait) * 0.05], f === pose ? q.sc : 0.001));
      }
      for (const f of Object.values(frames).flat()) f.instanceMatrix.needsUpdate = true;
      birds.forEach((q, i) => flyers.setMatrixAt(i, place([((q.x + a * 1.7 + 20) % 40) - 20, q.y + Math.sin(a * 2 + q.k) * 0.3, 0.1], null, [q.sc, q.sc * (0.4 + Math.sin(a * 7 + q.k) * 0.9), 1])));
      flyers.instanceMatrix.needsUpdate = true;
    });
  }
  // 谷を見下ろす景色。塔の下を流れる川と水鳥のような白い群れ、低く飛ぶ翼竜
  {
    const c = curve([[38, 2], [33, 8], [31, 14], [25.5, 17], [21, 20], [17.5, 19.5], [15, 17]].map(([x, z]) => [x, 0, z])), n = 70, pos = [], col = [], idx = [];
    const across = [[-1.7, '#c8b078'], [-1.15, '#98d8c0'], [-0.9, '#60d0c8'], [0, '#1a6c98'], [0.9, '#60d0c8'], [1.15, '#98d8c0'], [1.7, '#c8b078']], tone = new THREE.Color(), m = across.length;
    for (let i = 0; i <= n; i++) {
      const p = c.getPoint(i / n), t = c.getTangent(i / n), wd = 0.85 + Math.sin(i * 0.4) * 0.22;
      for (const [s, hex] of across) { const x = p.x - t.z * wd * s, z = p.z + t.x * wd * s; pos.push(x, height(p.x, p.z) + (Math.abs(s) > 1.5 ? 0.02 : 0.22), z); tone.set(hex).toArray(col, col.length); }
      if (i < n) for (let j = 0; j + 1 < m; j++) { const a = i * m + j; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    group.add(new THREE.Mesh(g, phys({ vertexColors: true, roughness: 0.2, metalness: 0.1, side: THREE.DoubleSide })));
    const wing = tint(new THREE.ShapeGeometry(new THREE.Shape([[0.6, 0], [0.15, 0.2], [0.05, 1.1], [-0.55, 1.5], [-0.2, 0.45], [-0.7, 0.12], [-0.55, 0], [-0.7, -0.12], [-0.2, -0.45], [-0.55, -1.5], [0.05, -1.1], [0.15, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2), '#ffffff');
    const flock = new THREE.InstancedMesh(wing, phys({ color: '#fff2e0', roughness: 0.7, side: THREE.DoubleSide, emissive: lin('#806050'), emissiveIntensity: 0.5 }), 16); flock.userData.fx = true; flock.frustumCulled = false; group.add(flock);
    list.push((t) => { for (let i = 0; i < 16; i++) { const u = (t * 0.028 + i * 0.011) % 1, p = c.getPoint(u); flock.setMatrixAt(i, place([p.x + Math.sin(i * 7) * 1.4, 3.4 + Math.sin(t * 1.3 + i) * 0.4 + (i % 4) * 0.35, p.z + Math.cos(i * 5) * 1.4], [Math.sin(t * 2 + i) * 0.2, Math.PI * 0.8, 0], [0.42, 1, 0.4 * (0.75 + 0.25 * Math.sin(t * 8 + i))])); } flock.instanceMatrix.needsUpdate = true; });
  }

  // 草木。シダ・ソテツ・木生シダ・岩・花
  const spots = (n, clear, ok = () => true) => { const out = []; for (let k = 0; k < n * 14 && out.length < n; k++) { const x = -14 + r() * 56, z = -6 + r() * 46; if (!free(x, z, clear) || lavaD(x, z) < 2.8 || Math.hypot(x - POND[0], (z - POND[1]) * 1.2) < 5.6 || Math.hypot(x - PEAK[0], z - PEAK[1]) < 4.8 || Math.hypot(x, z + 10) < 8 || !ok(x, z)) continue; out.push([x, height(x, z), z]); } return out; };
  const green = () => ['#4fa83c', '#2f8a44', '#7cc04a', '#3c9c5c', '#a0c850'][Math.floor(r() * 5)];
  const leafMat = phys({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  const stemMat = phys({ vertexColors: true, map: P.scales(), bumpMap: P.scales(), bumpScale: 3, roughness: 0.9 });
  // 羽状の葉1枚。+x へ弓なりに伸びる
  const frond = (len, wide, lift, droop, n = 6) => {
    const pos = [], col = [], c = new THREE.Color(), at = (u) => [u * len, Math.sin(u * Math.PI * 0.8) * lift - u * u * droop, 0];
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const a = at(i / n), b = at((i + 0.8) / n), w = wide * Math.sin((i + 0.8) / (n + 0.6) * Math.PI), tip = [a[0] + len / n * 1.5, a[1] - w * 0.25, s * w];
      pos.push(...a, ...(s > 0 ? [...tip, ...b] : [...b, ...tip]));
      for (let k = 0; k < 3; k++) { c.setScalar(0.72 + 0.28 * (i / n)); col.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
  };
  const crown = (count, len, wide, lift, droop) => mergeGeometries(Array.from({ length: count }, (_, i) => put(frond(len * (0.8 + (i % 3) * 0.12), wide, lift * (i % 2 ? 1 : 0.6), droop), [0, 0, 0], [0, i / count * TAU, 0])));
  const fern = crown(7, 1.15, 0.3, 0.6, 0.55);
  const soft = (o) => { o.castShadow = false; group.add(o); };
  for (const o of spread(fern, leafMat, spots(310, 1.9).map((p) => ({ p, r: [0, r() * 6, 0], s: 0.5 + r() * 0.8, c: green() })))) soft(o);
  // 道ばたの小さなシダ
  const near = [];
  for (const s of lv.sheets) if (s.skin === 'trail') for (let i = 2; i < s.pts.length; i += 11) { const p = s.pts[i]; if (r() < 0.5) near.push({ p: [p[0] + r() - 0.5, p[1] - 0.45, p[2] + r() - 0.5], r: [0, r() * 6, 0], s: 0.35 + r() * 0.2, c: green() }); }
  if (near.length) group.add(many(fern, leafMat, near));
  const trunks = (list, h0, h1, rad, color) => list.map((p) => ({ p: [p[0], p[1], p[2]], s: [rad, h0 + r() * (h1 - h0), rad], c: color }));
  const trunkGeo = tint(put(pole(0.7, 1, 1, 9), [0, 0.5, 0]), '#ffffff');
  const addTrees = (pts, h0, h1, rad, crownGeo, size, cap) => {
    const tr = trunks(pts, h0, h1, rad, '#a07c50').map((q) => ({ ...q, s: [q.s[0], Math.max(0.6, Math.min(q.s[1], cap - q.p[1])), q.s[2]] }));
    for (const o of spread(trunkGeo, stemMat, tr)) group.add(o);
    for (const o of spread(crownGeo, leafMat, tr.map((q) => ({ p: [q.p[0], q.p[1] + q.s[1], q.p[2]], r: [0, r() * 6, 0], s: size * (0.8 + r() * 0.4), c: green() })))) group.add(o);
  };
  addTrees(spots(70, 3.2, (x, z) => x < 17 && z < 30), 1.8, 3.6, 0.22, crown(11, 1.8, 0.34, 0.7, 1.1), 1, 5.8);
  {
    const tr = trunks(spots(80, 2.8), 0.5, 1.2, 0.38, '#c89058');
    for (const o of spread(trunkGeo, stemMat, tr)) group.add(o);
    const top = tr.map((q) => [q.p[0], q.p[1] + q.s[1], q.p[2]]);
    for (const o of spread(crown(12, 1.15, 0.13, 0.75, 0.3), leafMat, top.map((p) => ({ p, r: [0, r() * 6, 0], s: 0.75 + r() * 0.35, c: ['#c0c83c', '#9ab430', '#d0c048'][Math.floor(r() * 3)] })))) group.add(o);
    const cone = tint(put(new THREE.ConeGeometry(0.17, 0.55, 7), [0, 0.27, 0]), '#ffffff'), cm = phys({ vertexColors: true, map: P.scales(), bumpMap: P.scales(), bumpScale: 3, roughness: 0.6 });
    group.add(many(cone, cm, top.map((p) => ({ p, s: 0.8 + r() * 0.4, c: '#f08830' }))));
  }
  // 傘の形の高い木(ナンヨウスギのような平たい冠)と、遠くの木生シダ。針葉樹は盤の奥にだけ少し
  // 葉の輪を3段に重ね、下の段と内側ほど暗くする
  const tier = (count, len, wide, lift, droop, y, shadeK, turn, n) => mergeGeometries(Array.from({ length: count }, (_, i) => {
    const g = frond(len * (0.85 + (i % 3) * 0.1), wide, lift, droop, n), c = g.attributes.color;
    for (let j = 0; j < c.count; j++) { const q = shadeK * (0.8 + 0.3 * (i % 2)); c.setXYZ(j, c.getX(j) * q, c.getY(j) * q, c.getZ(j) * q); }
    return put(g, [0, y + (i % 2) * 0.08, 0], [0, i / count * TAU + turn, 0]);
  }));
  const umbrella = mergeGeometries([tier(12, 1.6, 0.34, 0.3, 0.55, -0.12, 0.5, 0, 4), tier(10, 1.2, 0.3, 0.32, 0.42, 0.24, 0.82, 0.3, 4), tier(8, 0.75, 0.26, 0.34, 0.28, 0.58, 1.25, 0.1, 3)]);
  const farUmbrella = mergeGeometries([tier(9, 1.55, 0.5, 0.25, 0.45, 0, 0.6, 0, 3), tier(7, 1.0, 0.45, 0.3, 0.3, 0.4, 1.15, 0.4, 3)]);
  // 縦の溝と横の節がある幹
  const bark = (() => {
    const g = new THREE.CylinderGeometry(0.62, 1, 1, 12, 5, true), A = g.attributes.position, col = [];
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i), y = A.getY(i), z = A.getZ(i), ridge = Math.round(Math.atan2(z, x) / TAU * 12) & 1, node = Math.round((y + 0.5) * 5) & 1, q = (ridge ? 1.2 : 0.82) * (node ? 1.08 : 0.96);
      A.setXYZ(i, x * q, y + 0.5, z * q); const c = (ridge ? 1 : 0.42) * (node ? 1 : 0.72); col.push(c, c, c);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  })();
  const pines = trunks(spots(22, 4.2, (x, z) => noise(x * 1.7, z * 1.3) > -0.2), 2.4, 3.8, 0.22, '#b88a58').map((q) => ({ ...q, s: [q.s[0], Math.max(0.6, Math.min(q.s[1], 6.4 - q.p[1])), q.s[2]] }));
  group.add(many(bark, stemMat, pines));
  { const o = many(umbrella, leafMat, pines.map((q) => ({ p: [q.p[0], q.p[1] + q.s[1], q.p[2]], r: [0, r() * 6, 0], s: 0.8 + r() * 0.35, c: ['#6ab848', '#4a9a50', '#8ab83c'][Math.floor(r() * 3)] }))); o.receiveShadow = false; group.add(o); }
  // 木生シダ: 細い幹の先に大きく垂れる葉
  addTrees(spots(46, 3.2, (x, z) => noise(x * 1.7, z * 1.3) > -0.6), 1.4, 3, 0.15, crown(8, 1.55, 0.34, 0.6, 1.1), 0.9, 5.6);
  // 盤の奥。木立の群れと沼で地平までつなぐ
  const wilds = [];
  for (let k = 0; k < 1500 && wilds.length < 78; k++) { const x = -20 + r() * 90, z = -40 + r() * 62; if ((x > 40 || z < -5) && noise(x * 1.9, z * 2.3) > -0.1) wilds.push([x, height(x, z) + 0.3, z]); }
  const tiers = tint(mergeGeometries([0, 1, 2].map((i) => put(new THREE.ConeGeometry(1.3 - i * 0.32, 1, 7, 1, true), [0, i * 0.65, 0]))), '#ffffff');
  const firs = wilds.filter((p) => p[2] < -20), flats = wilds.filter((p) => p[2] >= -20);
  for (const o of spread(tiers, leafMat, firs.map((p) => ({ p, s: 0.5 + r() * 0.8, c: ['#3c7a58', '#357048'][Math.floor(r() * 2)] })))) soft(o);
  for (const o of spread(farUmbrella, leafMat, flats.map((p) => ({ p: [p[0], p[1] + 1.6, p[2]], s: 0.6 + r() * 0.7, c: ['#3c7a58', '#4a8a48', '#5a8a44'][Math.floor(r() * 3)] })))) soft(o);
  for (const o of spread(trunkGeo, stemMat, flats.map((p) => ({ p: [p[0], p[1] - 0.3, p[2]], s: [0.16, 2, 0.16], c: '#7a5c3c' })))) soft(o);
  const mere = phys({ color: '#3aa8a0', roughness: 0.25, metalness: 0.2 });
  [[44, -8, 4.5], [30, -16, 6], [52, 8, 3.5], [8, -18, 5]].forEach(([x, z, q]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(q, 20).rotateX(-Math.PI / 2), mere); m.position.set(x, height(x, z) + 0.12, z); m.scale.z = 0.62; group.add(m); });
  const deep = spots(400, 3, (x, z) => (x > 29 || z < 2) && Math.hypot(x - 33, z - 10) > 4 && noise(x * 2.1, z * 1.9) > -0.3).slice(0, 34);
  for (const o of spread(crown(7, 1.2, 0.34, 0.8, 0.6), leafMat, deep.map((p) => ({ p: [p[0], p[1] + 0.5, p[2]], r: [0, r() * 6, 0], s: 0.6 + r() * 0.6, c: ['#4a8a50', '#3f7a40', '#6a9a48'][Math.floor(r() * 3)] })))) soft(o);
  // 岩
  const rockGeo = new THREE.IcosahedronGeometry(1, 0), rockMat = phys({ color: '#ffffff', map: P.rock(), flatShading: true, roughness: 0.9 });
  for (const o of spread(rockGeo, rockMat, spots(240, 1.6).map((p) => { const k = zone(p[0], p[2]); return { p, r: [r() * 3, r() * 6, 0], s: [0.2 + r() * 0.6, 0.15 + r() * 0.45, 0.2 + r() * 0.6], c: k.lava > 0.4 ? '#5a4a50' : '#c8b494' }; }))) group.add(o);
  // 花と小石
  const bloom = mergeGeometries([0, 1, 2, 3, 4].map((i) => put(new THREE.OctahedronGeometry(1), [Math.cos(i * 1.257) * 0.09, 0, Math.sin(i * 1.257) * 0.09], [0, -i * 1.257, 0], [0.09, 0.03, 0.05])));
  const flowerMat = phys({ roughness: 0.6, emissive: lin('#402010'), emissiveIntensity: 0.3 });
  for (const o of spread(bloom, flowerMat, spots(170, 1.3, (x, z) => noise(x * 3, z * 2.5) > 0.35).map((p) => ({ p: [p[0], p[1] + 0.12, p[2]], s: 0.7 + r() * 0.8, c: ['#fff4d0', '#ff8aa0', '#ffc840', '#c8a0ff'][Math.floor(r() * 4)] })))) soft(o);

  // 足場の下の岩柱
  const rockSide = phys({ color: '#aea494', map: P.rock(), bumpMap: P.rock(), bumpScale: 4, flatShading: true, roughness: 0.92 });
  const pillar = (x, y, z, r0, r1) => { const g = new THREE.CylinderGeometry(r0, r1, y - GROUND + 0.8, 9, 4), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const k = 1 + 0.12 * Math.sin(i * 7.7) ; A.setX(i, A.getX(i) * k); A.setZ(i, A.getZ(i) * k); } const o = shade(new THREE.Mesh(g, rockSide)); o.position.set(x, (y + GROUND - 0.8) / 2, z); group.add(o); };
  pillar(29.2, 10.2, 9, 1.9, 1.2); pillar(19.9, 11.6, 6.2, 1.5, 2.2); pillar(1, 8.3, 24.5, 2.6, 3.4);
  for (const [x, y, z] of L.STONES) pillar(x, y - 0.35, z, 0.55, 0.3);

  {
    const list = [];
    for (const [x, y, z] of L.STONES) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r() * 0.3, q = 1 / Math.max(Math.abs(Math.cos(a)) / 1.13, Math.abs(Math.sin(a)) / 1.35); list.push({ p: [x + Math.cos(a) * q, y - 0.3, z + Math.sin(a) * q], r: [r() * 3, r() * 6, 0], s: [0.22 + r() * 0.16, 0.2 + r() * 0.12, 0.22 + r() * 0.16], c: '#6a545c' }); }
    group.add(many(rockGeo, rockMat, list));
  }
  // 足場ごとの模様
  const pad = (x, z, w, d, h, tex, color, rep = 1) => {
    const map = tex.clone(); map.needsUpdate = true; map.repeat.set(w / 3 * rep, d / 3 * rep);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.16, d - 0.16).rotateX(-Math.PI / 2), phys({ color, map, bumpMap: map, bumpScale: 3, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
    o.position.set(x + w / 2, h + 0.006, z + d / 2); o.receiveShadow = true; group.add(o);
  };
  pad(0, 9, 3, 3, 10, P.twig(), '#ffe0a8'); pad(19, 7, 4, 4, 12.48, P.rock(), '#f0d8b0'); pad(28, 20, 3, 3, 7.28, P.basalt(), '#e8d0d0');
  // 旅立ちの巣の縁と、割れずに残った仲間の卵
  const twigMat = phys({ map: P.twig(), bumpMap: P.twig(), bumpScale: 4, roughness: 0.85 });
  const nestRim = (x, y, z, rad, th, a0, a1) => { const o = shade(new THREE.Mesh(new THREE.TorusGeometry(rad, th, 10, 40, a1 - a0).rotateX(Math.PI / 2).rotateY(-a0), twigMat)); o.position.set(x, y, z); group.add(o); };
  nestRim(1.5, 9.75, 10.5, 2.05, 0.3, 0.8, TAU - 0.8);
  const eggMat = phys({ color: EGG, roughness: 0.34, clearcoat: 0.5 });
  const egg = (x, y, z, s = 1, tilt = 0) => { const o = joined([put(ball(0.3, 20, 16), [0, 0, 0], null, [1, 1.28, 1])], eggMat); o.position.set(x, y + 0.36 * s, z); o.scale.setScalar(s); o.rotation.z = tilt; group.add(o); return o; };
  egg(0.4, 10, 9.4, 0.9, 0.2); egg(0.4, 10, 11.5, 0.8, -0.3);

  // 首長竜の胴・脚・尾
  {
    const c = { back: '#6f9458', belly: '#e8d8a8', stripe: '#46683e' }, col = skin(c.back, c.belly, c.stripe, 9);
    const parts = [
      limb([[13.2, 6.0, 18.05], [14.4, 5.75, 18], [15.8, 5.6, 17.9], [17.1, 5.85, 17.8]], [0.7, 1.3, 1.4, 0.95], col, 30, 24),
      limb([[13.6, 6.0, 18.05], [12.2, 5.7, 18.3], [11, 4.9, 19.2], [10.6, 3.9, 20.6], [10.9, 3.2, 21.8], [11.8, 2.8, 22.6]], [0.85, 0.66, 0.5, 0.34, 0.18, 0.03], skin(c.back, c.belly, c.stripe, 14), 40, 14),
      limb([[16.9, 6.0, 17.8], [17.5, 6.0, 17.3], [17.6, 5.6, 16.4]], [0.8, 0.6, 0.4], col, 12, 14),
    ];
    for (const [x, z] of [[14.1, 16.9], [14.1, 19.1], [16.7, 16.8], [16.7, 19]]) parts.push(limb([[x, 5.7, z], [x + 0.15, 3.7, z + (z - 18) * 0.15], [x, 1.2, z + (z - 18) * 0.2]], [0.62, 0.4, 0.5], () => c.back, 16, 14));
    group.add(shade(new THREE.Mesh(mergeGeometries(parts), hide())));
    // 背に乗った白い小鳥
    for (const [x, z] of [[13.2, 16.9], [15.6, 19.45]]) { const b = joined([tint(put(ball(0.14), [0, 0.1, 0], null, [1.4, 1, 1]), '#fdf6ea'), tint(put(ball(0.09), [0.17, 0.23, 0]), '#fdf6ea'), tint(put(new THREE.ConeGeometry(0.035, 0.13, 6), [0.29, 0.22, 0], [0, 0, -1.6]), '#ffa030')], plain()); b.position.set(x, 6.62, z); group.add(b); list.push((t) => { b.rotation.y = Math.sin(t * 0.7 + x) * 1.2; b.position.y = 6.62 + Math.max(0, Math.sin(t * 5 + z)) * 0.08; }); }
  }

  // 背中のとげと、太い足先
  {
    const bits = [];
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bits.push(tint(put(new THREE.ConeGeometry(0.16, 0.45 - Math.abs(i - 4) * 0.035, 7), [13.4 + i * 0.45, 5.9, 18 + s * (1.3 - Math.abs(i - 4) * 0.08)], [s * 0.9, 0, 0]), '#e8d890'));
    for (const [x, z] of [[14.1, 16.9], [14.1, 19.1], [16.7, 16.8], [16.7, 19]]) { const zz = z + (z - 18) * 0.15; bits.push(tint(put(ball(1, 12, 8), [x, height(x, z) + 0.2, zz], null, [0.65, 0.42, 0.65]), '#5f7a48')); for (const a of [-0.5, 0, 0.5]) bits.push(tint(put(ball(0.13, 8, 6), [x + Math.cos(a) * 0.62, height(x, z) + 0.12, zz + Math.sin(a) * 0.62]), '#f4e8c0')); }
    group.add(joined(bits, plain()));
  }
  // 遠くの群れ
  {
    const col = skin('#8a9a70', '#d8d0a0', '#5a6a4a', 7), herd = new THREE.Group();
    const parts = [limb([[-6, 0.6, 0], [-3.6, 1.6, 0], [-1.6, 2.8, 0], [0, 2.9, 0], [1.4, 2.7, 0]], [0.05, 0.35, 1.1, 1.25, 0.7], col, 24, 14), limb([[1, 2.9, 0], [2.6, 4.2, 0], [3.2, 5.8, 0], [4, 6.2, 0]], [0.6, 0.35, 0.25, 0.3], col, 20, 12)];
    for (const x of [-1.2, 0.8]) for (const z of [-0.8, 0.8]) parts.push(limb([[x, 2.6, z], [x + 0.1, 1.3, z], [x, 0, z]], [0.46, 0.3, 0.38], () => '#7a8a60', 8, 8));
    const one = new THREE.Mesh(mergeGeometries(parts), hide()); one.receiveShadow = true; herd.add(one);
    [[33, 10, 0.8, 2.4], [36.5, 17, 0.55, 3.6], [30, -1, 0.7, 0.4], [-4.5, 6.5, 1.15, -0.5], [3.5, 3.5, 0.95, 3.3], [10, -3, 1.2, 0.3], [-3, -2, 0.9, 2.8]].forEach(([x, z, q, a]) => { const o = herd.clone(); o.position.set(x, height(x, z), z); o.scale.setScalar(q); o.rotation.y = a; group.add(o); list.push((t) => { o.rotation.y = a + Math.sin(t * 0.25 + x) * 0.18; }); });
  }
  // 大きな肉食竜。こわい顔で、鼻先でそっと押してくれる
  {
    const c = { back: '#4c4654', belly: '#e8c49a', stripe: '#c84a28' }, col = skin(c.back, c.belly, c.stripe, 8);
    const base = [7.4, 5.3, 20.6], g = new THREE.Group(); group.add(g);
    const body = [limb([[4.2, 3.6, 19.2], [5.6, 4.7, 19.7], [7, 5.3, 20.4], [8.1, 6, 21]], [0.3, 0.95, 1.2, 0.8], col, 30, 20),
      limb([[4.8, 4.2, 19.4], [3, 3.6, 19], [1.4, 3, 19.8], [0.8, 2.6, 21]], [0.65, 0.4, 0.2, 0.03], col, 24, 12)];
    for (const s of [-1, 1]) {
      body.push(limb([[6.6, 5.1, 20.4 + s * 0.85], [7.4, 4, 20.5 + s * 1.05], [6.8, 3, 20.5 + s], [7.3, 2.3, 20.6 + s]], [0.62, 0.4, 0.22, 0.28], () => c.back, 20, 12));
      body.push(limb([[8, 5.6, 21 + s * 0.6], [8.6, 5.1, 21.2 + s * 0.7], [9, 5.35, 21.4 + s * 0.6]], [0.22, 0.13, 0.07], () => c.back, 10, 8));
    }
    const trunk = new THREE.Group(); trunk.scale.setScalar(1.22); trunk.position.set(7, 2.3, 20.6).multiplyScalar(-0.22); g.add(trunk);
    trunk.add(shade(new THREE.Mesh(mergeGeometries(body), hide())));
    const spikes = [[5.3, 5.6, 19.6], [6, 6.15, 19.95], [6.8, 6.45, 20.3], [7.5, 6.6, 20.65]].map((p) => tint(put(new THREE.ConeGeometry(0.2, 0.7, 6), p, [0, 0, 0.35]), '#e85a28'));
    trunk.add(joined(spikes, plain()));
    const geo = snake(24, 16, col), neck = shade(new THREE.Mesh(geo, hide())); neck.frustumCulled = false; g.add(neck);
    const h = head(c, { len: 2.8, h: 1.15, w: 0.95, teeth: true, brow: -0.5, eye: 0.66 }); g.add(h);
    const cur = new THREE.Vector3(9.6, 8.2, 22), want = new THREE.Vector3();
    let yaw = -0.9, pitch = 0;
    list.push((t, w) => {
      const b = w.ball, push = w.push && !w.push.done, lean = push || (!w.push && (w.lean || 0) > 0.05);
      // 押すあいだは鼻先が玉のすぐ後ろ、待つあいだは高い所で息をする
      if (lean) want.set(b.x + 3, b.y + 0.3, b.z - 1.55);
      else want.set(10.4 + Math.sin(t * 0.8) * 0.3, 9 + Math.sin(t * 1.6) * 0.15, 21.6);
      cur.lerp(want, push ? 0.3 : 0.05);
      const to = lean ? Math.atan2(b.z - cur.z, -(cur.x - b.x)) : -0.6;
      let d = (lean ? Math.atan2(-(b.z - cur.z), b.x - cur.x) : -0.7) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * 0.1;
      pitch += ((lean ? -0.05 : Math.sin(t * 0.6) * 0.12) - pitch) * 0.1;
      h.position.copy(cur); h.rotation.set(0, yaw, pitch);
      const bx = cur.x - Math.cos(yaw) * 0.9, bz = cur.z + Math.sin(yaw) * 0.9;
      geo.set(curve([[7.95, 6.4, 20.95], [(7.95 + bx) / 2 + 0.3, Math.max(7, cur.y - 0.2), (20.95 + bz) / 2 - 0.5], [bx, cur.y - 0.1, bz]]), along([1.15, 0.85, 0.7]));
    });
  }

  // 巣のあたたかい明かり
  {
    const lamp = new THREE.PointLight('#ffb860', 0, 9, 1.4); lamp.position.set(1.6, 10.8, 25); group.add(lamp);
    list.push(() => { lamp.intensity = night.value * 4; });
  }
  // 母さん恐竜。巣のそばで首を伸ばして迎える
  {
    const c = { back: '#4f8a98', belly: '#f4e4b8', stripe: '#2f5a70' }, col = skin(c.back, c.belly, c.stripe, 8), g = new THREE.Group(); group.add(g);
    const body = [limb([[-4.2, 8.2, 24.8], [-3, 9.1, 23.4], [-1.8, 9.4, 22], [-0.6, 9.3, 21.4]], [0.35, 1.25, 1.35, 0.8], col, 30, 22),
      limb([[-3.6, 8.7, 24], [-4.6, 7.8, 25.8], [-3.6, 7.2, 27.6], [-1.6, 7.4, 28.2]], [0.75, 0.5, 0.25, 0.03], col, 30, 12)];
    for (const [x, z] of [[-3.2, 22.4], [-1.4, 21.2], [-2.4, 24.2], [-0.6, 22.8]]) body.push(limb([[x, 8.8, z], [x + 0.3, 5.5, z], [x + 0.2, 1.6, z]], [0.6, 0.36, 0.46], () => c.back, 14, 12));
    g.add(shade(new THREE.Mesh(mergeGeometries(body), hide())));
    const geo = snake(28, 16, col), neck = shade(new THREE.Mesh(geo, hide())); neck.frustumCulled = false; g.add(neck);
    const h = head(c, { len: 1.5, h: 0.62, w: 0.56 }); g.add(h);
    const crest = joined([tint(put(new THREE.ConeGeometry(0.2, 1.1, 10), [-0.55, 0.6, 0], [0, 0, 1.0]), '#ff8a50')], plain()); h.add(crest);
    let near = 0;
    list.push((t, w) => {
      near += ((w.done ? 1 : ease(10, 3, Math.hypot(w.ball.x - 1, w.ball.z - 24.5))) - near) * 0.03;
      const hx = 0.2 - 0.9 * near, hy = 11.8 - 1.7 * near + Math.sin(t * 1.2) * 0.1, hz = 21.3 + 1.2 * near;
      h.position.set(hx, hy, hz); h.rotation.set(0, -0.8, -0.35 * near);
      geo.set(curve([[-1.2, 9.5, 21.7], [-0.6 - 0.8 * near, 11.6 - near * 0.4, 20.6 + near * 0.3], [hx - 0.55, hy + 0.05, hz - 0.45]]), along([0.85, 0.52, 0.4]));
    });
    nestRim(1, 9.2, 24.5, 3.1, 0.34, 0.6, TAU - 0.6);
    egg(-0.6, 8.75, 22.9, 0.95, 0.25); const wig = egg(0.6, 8.75, 26.4, 0.9, -0.2);
    // かえる場面。玉の殻が2つに割れて、子どもが顔を出す
    const hatch = new THREE.Group(); hatch.visible = false; group.add(hatch);
    const shellMat = phys({ color: EGG, roughness: 0.34, clearcoat: 0.5, side: THREE.DoubleSide });
    const jag = (top) => { const s = new THREE.SphereGeometry(0.34, 28, 10, 0, TAU, top ? 0 : Math.PI / 2, Math.PI / 2), A = s.attributes.position; for (let i = 0; i < A.count; i++) if (Math.abs(A.getY(i)) < 0.02) A.setY(i, Math.round(Math.atan2(A.getZ(i), A.getX(i)) * 7 / TAU * 2) % 2 ? 0.09 : -0.05); s.computeVertexNormals(); return shade(new THREE.Mesh(s, shellMat)); };
    const cup = jag(false), cap = jag(true); hatch.add(cup, cap);
    const baby = new THREE.Group(); hatch.add(baby);
    const bh = head({ back: '#e8782c', belly: '#ffd890', stripe: '#a8401c' }, { len: 0.5, h: 0.27, w: 0.25 }); bh.position.set(0, 0.3, 0); baby.add(bh);
    baby.add(joined([limb([[0, -0.15, 0], [-0.04, 0.05, 0], [0, 0.26, 0]], [0.2, 0.14, 0.14], () => '#e8782c', 8, 12)], hide()));
    let done = 0;
    hatch.scale.setScalar(2.3);
    // 本体の「隠れた玉の影」より後に描き、子どもの顔に丸が重ならないようにする
    hatch.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.renderOrder = 6; } });
    list.push((t, w) => {
      if (!w.done) { done = 0; hatch.visible = false; if (view.ballMesh) view.ballMesh.visible = true; wig.rotation.z = -0.2; return; }
      if (!done) done = t;
      const a = t - done + (+3), b = w.ball;
      hatch.position.set(b.x, b.y + 0.15, b.z);
      if (a < 0.4) return;
      hatch.visible = true; if (view.ballMesh) view.ballMesh.visible = false;
      const k = ease(0.4, 1.1, a);
      cap.position.set(-k * 0.55, k * (0.75 - k * 0.9), k * 0.35); cap.rotation.set(k * 1.6, 0, k * 1.2);
      baby.scale.setScalar(0.4 + ease(0.6, 1.4, a) * 0.9); baby.position.y = -0.1 + ease(0.6, 1.4, a) * 0.2; baby.rotation.y = -0.8 + Math.sin(a * 2.4) * 0.5;
      wig.rotation.z = -0.2 + (a > 2 ? Math.sin(a * 26) * 0.16 * Math.max(0, Math.sin(a * 2.2)) : 0);
    });
  }

  // 旅で会った竜たち。かえったら巣のまわりに集まって、子をのぞきこむ
  {
    const g = new THREE.Group(); g.visible = false; group.add(g);
    const face = (dx, dz) => Math.atan2(-dz, dx);
    // 首長竜。巣の奥から長い首を伸ばす
    const sc = { back: '#6f9458', belly: '#e8d8a8', stripe: '#46683e' }, col = skin(sc.back, sc.belly, sc.stripe, 9);
    const sauro = new THREE.Group(); g.add(sauro);
    sauro.add(shade(new THREE.Mesh(mergeGeometries([limb([[3.6, 2.6, 15.5], [5, 4.2, 17], [6, 4.4, 19]], [0.5, 1.5, 0.9], col, 20, 16),
      limb([[5.8, 4.6, 18.8], [6.2, 8.6, 19.6], [5.2, 12.6, 20.6], [3.2, 12.42, 22.1]], [0.95, 0.55, 0.42, 0.36], col, 30, 16),
      ...[[4.2, 16.4], [6.2, 17.8]].map(([x, z]) => limb([[x, 4, z], [x, 1.2, z]], [0.6, 0.45], () => sc.back, 8, 10))]), hide())));
    const sh = head(sc, { len: 1.6, h: 0.72, w: 0.66, eye: 1.1, lids: true }); sh.squint(0.85); sh.position.set(3.0, 12.25, 22.3); sh.rotation.set(0.1, face(-0.7, 0.72), -0.42, 'YXZ'); sauro.add(sh);
    // よろい竜。手前の岩の上から
    const ac = { back: '#b08048', belly: '#f0d8a0', stripe: '#6a4828' };
    const anky = new THREE.Group(); anky.position.set(1.4, 8.05, 29.3); anky.rotation.y = face(-0.1, -1); anky.scale.setScalar(0.9); g.add(anky);
    const bits = [];
    for (let i = -2; i <= 2; i++) for (const s of [-1, 0, 1]) bits.push(tint(put(new THREE.ConeGeometry(0.15, 0.34, 6), [i * 0.45, 1.45 - Math.abs(s) * 0.25, s * 0.62], [s * 0.6, 0, 0]), '#f4e4b8'));
    anky.add(joined([tint(put(ball(1, 16, 11), [0, 0.75, 0], null, [1.45, 0.75, 1.05]), ac.back), ...[-1, 1].flatMap((s) => [-0.85, 0.85].map((x) => tint(put(pole(0.24, 0.3, 0.75, 8), [x, 0.3, s * 0.7]), ac.back)))], hide()), joined(bits, plain()));
    const ah = head(ac, { len: 1, h: 0.5, w: 0.52, eye: 1.1, lids: true }); ah.squint(0); ah.position.set(1.75, 1.05, 0); ah.rotation.z = 0.22; anky.add(ah);
    anky.add(shade(new THREE.Mesh(limb([[-1.3, 0.6, 0], [-2.2, 0.6, 0.3], [-2.7, 1.2, 0.8]], [0.4, 0.2, 0.14], () => ac.back, 12, 8), hide())), joined([tint(put(ball(0.36, 10, 8), [-2.75, 1.3, 0.86]), '#8a5c30')], plain()));
    const post = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.0, 8.05 - GROUND + 0.8, 9, 2), rockSide); post.position.set(1.4, (8.05 + GROUND - 0.8) / 2, 29.3); g.add(shade(post));
    // 翼竜。巣の縁にとまる
    const pc = { back: '#c0503a', belly: '#f0c890', stripe: '#7a2418' };
    const ptera = new THREE.Group(); ptera.position.set(3.95, 9.7, 22.5); ptera.rotation.y = face(-0.85, 0.5); ptera.scale.setScalar(0.95); g.add(ptera);
    ptera.add(joined([limb([[-1.1, -0.1, 0], [-0.5, 0, 0], [0.2, 0.15, 0], [0.7, 0.55, 0]], [0.03, 0.34, 0.38, 0.17], skin(pc.back, pc.belly), 14, 10)], hide()));
    const ph = head(pc, { len: 0.8, h: 0.3, w: 0.26, eye: 1.2, lids: true }); ph.squint(0); ph.position.set(0.92, 0.74, 0); ph.rotation.z = -0.3; ptera.add(ph);
    ptera.add(joined([tint(put(new THREE.ConeGeometry(0.11, 0.9, 7), [1.62, 0.52, 0], [0, 0, -Math.PI / 2 - 0.3]), '#f0c040'), tint(put(new THREE.ConeGeometry(0.16, 0.8, 7), [0.6, 1.08, 0], [0, 0, 1.0]), '#f0a030')], plain()));
    const wm = phys({ color: '#c0503a', roughness: 0.6, side: THREE.DoubleSide });
    for (const z of [-1, 1]) {
      const sh2 = new THREE.ShapeGeometry(new THREE.Shape([[0.5, 0], [0.2, 1.1], [-0.3, 1.9], [-0.8, 1.0], [-1.2, 0.2], [-0.6, 0]].map(([x, y]) => new THREE.Vector2(x, y))));
      const w = new THREE.Mesh(sh2, wm); w.position.set(0, 0.2, z * 0.3); w.rotation.x = z * 1.05; ptera.add(shade(w));
    }
    list.push((t, w) => {
      const k = w.done ? ease(1.9, 2.25, phase) : 0;
      g.visible = !!w.done;
      sh.position.y = 12.25 + Math.sin(t * 1.3) * 0.12; ph.rotation.z = -0.3 + Math.sin(t * 2.1) * 0.08; ah.rotation.z = 0.22 + Math.sin(t * 1.7) * 0.07;
      g.position.y = -(1 - k) * 2;
    });
  }
  // 夜空。画面の上に天の川と流れ星。カメラに合わせて置く(mood が動かす)
  {
    const g = new THREE.Group(); g.visible = false; group.add(g); sky = g;
    const add = (o) => { o.frustumCulled = false; o.renderOrder = 2; g.add(o); return o; };
    const glowMat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, ...o });
    const band = (x) => 0.7 + 0.17 * x;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d');
    for (let i = 0; i < 150; i++) {
      const x = r() * 512, y = 64 + (r() + r() - 1) * 24, R = 10 + r() * 24, gr = q.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, ['rgba(190,205,255,0.24)', 'rgba(255,225,245,0.2)', 'rgba(170,230,255,0.22)'][i % 3]); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x - R, y - R, R * 2, R * 2);
    }
    const way = add(new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.46), glowMat({ map: new THREE.CanvasTexture(c) })));
    way.position.set(0, band(0), 0); way.rotation.z = Math.atan(0.17 * 1.45);
    const dots = (n, size, color, at) => { const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set(at(), i * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); add(new THREE.Points(geo, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); };
    const inBand = () => { const x = r() * 2.2 - 1.1; return [x, band(x) + (r() + r() + r() - 1.5) * 0.14, 0]; };
    dots(900, 2, '#c8d4ff', inBand); dots(90, 3.4, '#ffffff', inBand); dots(130, 2.6, '#e8eeff', () => [r() * 2.2 - 1.1, 0.35 + r() * 0.65, 0]);
    const streak = new THREE.PlaneGeometry(1, 1).translate(-0.5, 0, 0);
    const A = streak.attributes.position, col = []; for (let i = 0; i < A.count; i++) { const v = A.getX(i) > -0.5 ? 1 : 0; col.push(v, v, v); }
    streak.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const shots = Array.from({ length: 7 }, (_, i) => ({ m: add(new THREE.Mesh(streak, glowMat({ vertexColors: true, color: '#eef4ff' }))), x: -0.75 + i * 0.27 + r() * 0.1, y: 0.82 + r() * 0.18, k: r() }));
    list.push((t) => { for (const o of shots) { const u = (t * (0.22 + o.k * 0.18) + o.k) % 1, on = u < 0.6 ? Math.sin(u / 0.6 * Math.PI) : 0; o.m.position.set(o.x - u * 0.42, o.y - u * 0.34, 0); o.m.rotation.z = 0.66; o.m.scale.set(0.34 * on + 0.001, 0.012 * on + 0.001, 1); } });
  }

  // 隠れた物。眠る子どもの剣竜、化石のうずまき、卵、大とんぼ、足あと
  {
    const c = { back: '#c8a040', belly: '#f8e8a8', stripe: '#8a6820' }, x = 5.2, z = 15.8, y = height(x, z) + 0.35;
    const g = new THREE.Group(); g.position.set(x, y, z); group.add(g);
    g.add(joined([limb([[-1.1, 0, 0.5], [-0.4, 0.2, 0], [0.4, 0.25, 0], [1, 0, 0.1]], [0.04, 0.45, 0.5, 0.2], skin(c.back, c.belly, c.stripe, 5), 24, 14), ...[-0.55, -0.15, 0.25, 0.65].map((px, i) => tint(put(new THREE.ConeGeometry(0.2, 0.42, 4), [px, 0.72 - Math.abs(px) * 0.12, 0], null, [1, 1, 0.25]), '#e86830'))], hide()));
    const h = head(c, { len: 0.55, h: 0.24, w: 0.24 }); h.position.set(1.05, 0.05, 0.4); h.rotation.set(0, -0.8, -0.2); g.add(h);
    list.push((t) => { g.scale.y = 1 + Math.sin(t * 1.4) * 0.04; });
    const amm = [];
    for (let i = 0; i < 70; i++) { const a = i * 0.27, q = 0.05 + i * 0.009; amm.push(put(ball(0.03 + i * 0.0022, 6, 5), [Math.cos(a) * q, Math.sin(a) * q, 0])); }
    const am = joined(amm, phys({ color: '#d8c8a0', map: P.rock(), roughness: 0.7 })); am.position.set(21, 10.6, 11.0); am.scale.set(0.85, 0.85, 0.45); group.add(am);
    egg(12.3, height(12.3, 13.2), 13.2, 0.7, 0.5);
    const fly = new THREE.Group(); group.add(fly);
    fly.add(joined([tint(put(pole(0.05, 0.02, 0.7, 8), [-0.2, 0, 0], [0, 0, Math.PI / 2]), '#30b0c0'), tint(put(ball(0.09), [0.2, 0, 0]), '#208090')], plain()));
    const wm = new THREE.MeshBasicMaterial({ color: '#e8ffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
    const wg = [-1, 1].map((s) => { const p = new THREE.Group(); for (const dx of [0.1, -0.1]) p.add(fx(new THREE.Mesh(put(new THREE.CircleGeometry(1, 16), [dx, 0, s * 0.32], [-Math.PI / 2, 0, 0], [0.09, 0.32, 1]), wm))); fly.add(p); return [p, s]; });
    list.push((t) => { const a = t * 0.5; fly.position.set(6.5 + Math.cos(a) * 2.6, 9.6 + Math.sin(a * 2.3) * 0.5, 12 + Math.sin(a) * 2.6); fly.rotation.y = -a - Math.PI / 2; for (const [p, s] of wg) p.rotation.x = s * Math.sin(t * 45) * 0.45; });
  }

  // 朝もやの粒、火の粉、蛍
  {
    const n = 220, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [r(), r(), r()]);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const o = fx(new THREE.Points(g, m)); o.frustumCulled = false; group.add(o);
    list.push((t, w) => {
      const b = w.ball, ember = ease(1.4, 2, phase) * (1 - night.value);
      m.color.set(night.value > 0.5 ? '#c8ff70' : ember > 0.5 ? '#ff8030' : '#fff0c0'); m.opacity = 0.32 + 0.68 * Math.max(ember, night.value);
      seed.forEach(([a, c, d], i) => { const rise = (c + t * (0.02 + ember * 0.12)) % 1; pos.set([b.x + a * 22 - 11 + Math.sin(t * 0.7 + i) * 0.5, b.y - 3 + rise * 9, b.z + d * 22 - 11 + Math.cos(t * 0.6 + i) * 0.5], i * 3); });
      g.attributes.position.needsUpdate = true;
    });
  }
  // 流れ星。夜の空から巣のまわりへ
  {
    const geo = new THREE.ConeGeometry(0.07, 2.6, 8, 1, true), mat = new THREE.MeshBasicMaterial({ color: '#d8e8ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const n = 9, stars = fx(new THREE.InstancedMesh(geo, mat, n)); stars.frustumCulled = false; group.add(stars);
    const dir = new THREE.Vector3(-1, 0.9, 0.35).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), M = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3();
    const at = Array.from({ length: n }, () => [r() * 10 - 9, r() * 3, r() * 10 - 9, r()]);
    list.push((t, w) => {
      at.forEach(([x, y, z, k], i) => { const u = (t * (0.28 + k * 0.2) + k) % 1, on = night.value * (u < 0.5 ? Math.sin(u * TAU) : 0); p.set(w.ball.x + x, w.ball.y + 1 + y, w.ball.z + z).addScaledVector(dir, 3 - u * 12); s.setScalar(Math.max(0.001, on)); stars.setMatrixAt(i, M.compose(p, q, s)); });
      stars.instanceMatrix.needsUpdate = true;
    });
  }
  // 中継点の足あとを光らせる
  list.push((t, w) => view.checks.forEach((m, i) => { m.emissiveIntensity = w.checkIndex >= i ? 1.6 : 0.1 + 0.1 * Math.sin(t * 3); }));
}
