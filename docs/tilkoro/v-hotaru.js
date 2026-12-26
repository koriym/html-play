// 「星をまねる洞くつ」の見た目。夕方の羊の丘、木生シダの森、青い泉、光る虫の洞くつ、段の温泉、天の川。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const P = window.KatamukiHotaru;
const TAU = Math.PI * 2, mats = {}, texs = {};
const std = (key, o) => (mats[key] ||= phys(o));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const C = (c) => new THREE.Color(c);
// カメラの向き。奥、右、上の 3 本で、画面のどこに何を置くかを決める
const EYE = new THREE.Vector3(1, 0.98, 1).normalize();
const RIGHT = new THREE.Vector3(1, 0, -1).normalize();
const UP = new THREE.Vector3().crossVectors(EYE, RIGHT).normalize();
const behind = (x, y, z, depth, a, b) => new THREE.Vector3(x, y, z).addScaledVector(EYE, -depth).addScaledVector(RIGHT, a).addScaledVector(UP, b);

const wrap = (s, g, fn) => { for (const x of [-s, 0, s]) for (const y of [-s, 0, s]) { g.save(); g.translate(x, y); fn(); g.restore(); } };
const speckle = (g, s, r, base, dots, n, big) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.25 + r() * 0.5; const w = 1 + r() * big; g.fillRect(r() * s, r() * s, w, w * (0.5 + r())); }
  g.globalAlpha = 1;
};
const PAINT = {
  grass: () => canvasTex(512, (g, s) => {
    const r = rng(3); speckle(g, s, r, '#e4ecc8', ['#ffffff', '#b8cc90', '#f4f0c0'], 3000, 5); g.lineCap = 'round';
    for (let i = 0; i < 2200; i++) { const x = r() * s, y = r() * s, l = 5 + r() * 11; g.strokeStyle = r() < 0.5 ? 'rgba(90,130,50,.45)' : 'rgba(255,255,220,.55)'; g.lineWidth = 1.5; wrap(s, g, () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - l * 0.6, x + (r() - 0.5) * 7, y - l); g.stroke(); }); }
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s; g.fillStyle = r() < 0.6 ? '#ffffff' : '#ffe06a'; wrap(s, g, () => { g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); }); }
  }),
  bark: () => canvasTex(512, (g, s) => {
    const r = rng(5); speckle(g, s, r, '#d8c4a0', ['#fff0d0', '#8c7450', '#b09870'], 3600, 4);
    for (let i = 0; i < 170; i++) { const x = r() * s, y = r() * s; wrap(s, g, () => { g.strokeStyle = 'rgba(80,52,30,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x, y + 10); g.lineTo(x + 12, y); g.stroke(); }); }
    for (let i = 0; i < 60; i++) { const x = r() * s, y = r() * s; g.fillStyle = 'rgba(90,150,60,.45)'; wrap(s, g, () => { g.beginPath(); g.ellipse(x, y, 8 + r() * 14, 5 + r() * 8, r() * 3, 0, TAU); g.fill(); }); }
  }),
  rock: () => canvasTex(512, (g, s) => {
    const r = rng(7); speckle(g, s, r, '#cfd6d2', ['#ffffff', '#8c9a9a', '#b4c4bc'], 4200, 6); g.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, q = 20 + r() * 40; g.strokeStyle = 'rgba(60,80,84,.3)'; g.lineWidth = 2 + r() * 3; wrap(s, g, () => { g.beginPath(); g.arc(x, y, q, r() * 3, r() * 3 + 2.2); g.stroke(); }); }
  }),
  // 温泉の沈殿。波のような細い段
  sinter: () => canvasTex(512, (g, s) => {
    const r = rng(9); speckle(g, s, r, '#f4eee0', ['#ffffff', '#d8c8a8'], 2400, 4); g.lineCap = 'round';
    for (let y = 0; y < s; y += 36 + r() * 30) {
      const k = 1 + Math.floor(r() * 3), ph = r() * TAU, amp = 6 + r() * 14;
      for (const [dy, c, w] of [[0, 'rgba(160,120,80,.28)', 5], [6, 'rgba(255,255,255,.85)', 3]]) wrap(s, g, () => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, y + dy + Math.sin(x / s * TAU * k + ph) * amp + Math.sin(x / s * TAU * (k + 3)) * 4); g.stroke(); });
    }
  }),
  soft: () => canvasTex(256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(26px)'; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(128, 128, 92, 92, 0, 0, TAU); g.fill(); }),
  spot: () => canvasTex(128, (g) => { const q = g.createRadialGradient(64, 64, 1, 64, 64, 63); q.addColorStop(0, '#fff'); q.addColorStop(0.25, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }),
  foam: () => canvasTex(256, (g, s) => {
    const r = rng(11); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 130; i++) { const x = r() * s, y = r() * s, l = 16 + r() * 60; g.strokeStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.lineWidth = 2 + r() * 6; wrap(s, g, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); }); }
  }),
};
const T = (name) => (texs[name] ||= PAINT[name]());
const repeat = (name, x, y) => { const t = T(name).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

const put = (g, p, rot, s) => {
  const o = new THREE.Object3D(); o.position.set(...p); if (rot) o.rotation.set(...rot); if (s) o.scale.set(...s); o.updateMatrix(); return g.applyMatrix4(o.matrix);
};
const tint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n;
};
const vmat = () => std('vcol', { vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
const joined = (list, m = vmat()) => shade(new THREE.Mesh(mergeGeometries(list), m));
const pole = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const orb = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
const lump = (rad, detail, amp) => {
  const g = new THREE.IcosahedronGeometry(rad, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / rad, y = p.getY(i) / rad, z = p.getZ(i) / rad, k = 1 + amp * (Math.sin(x * 3.1 + y * 1.7) * Math.sin(z * 2.7 - x) + 0.5 * Math.sin(y * 5.3 + z * 4.1));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  // 面の角を丸める(中心から外への向きを混ぜる)
  const nm = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(nm, i).lerp(b.fromBufferAttribute(p, i).normalize(), 0.7).normalize(); nm.setXYZ(i, a.x, a.y, a.z); }
  return g;
};
const inst = (geo, mat, spots, cast = true) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3] || 0, 0); const k = s[4] || [1, 1, 1]; o.scale.set(...k); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (s[5]) m.setColorAt(i, c.set(s[5]));
  });
  m.castShadow = cast; m.receiveShadow = true; return m;
};
const fx = (o) => { o.userData.fx = true; return o; };
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...o });
const points = (pos, col, size, o = {}) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = fx(new THREE.Points(g, new THREE.PointsMaterial({ size, map: T('spot'), vertexColors: !!col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o })));
  m.frustumCulled = false; return m;
};

const rowAt = (rows, x, z) => {
  let best = rows[0], bd = 1e9;
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = rows[i], b = rows[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1)), q = a.map((v, k) => v + (b[k] - v) * t), d = Math.hypot(x - q[0], z - q[2]);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
};
// 帯に沿って、間隔 step ごとの [x, y, z, 幅の半分, 法線 x, 法線 z]
const along = (rows, step) => {
  const out = [];
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = rows[i], b = rows[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t), -dz / l, dx / l]); }
  }
  return out;
};

const M = {
  lawn: () => std('lawn', { map: T('grass'), bumpMap: T('grass'), bumpScale: 3, roughness: 0.9, sheen: 0.5, sheenColor: lin('#ffe0a0'), vertexColors: true, side: THREE.DoubleSide }),
  leaf: () => std('leaf', { map: T('bark'), roughness: 0.65, vertexColors: true, side: THREE.DoubleSide }),
  root: () => std('root', { map: T('bark'), bumpMap: T('bark'), bumpScale: 4, roughness: 0.8, vertexColors: true, side: THREE.DoubleSide }),
  lime: () => std('lime', { map: T('rock'), bumpMap: T('rock'), bumpScale: 4, roughness: 0.35, clearcoat: 0.6, vertexColors: true, emissive: lin('#0c4a48'), emissiveIntensity: 0.35, side: THREE.DoubleSide }),
  terrace: () => std('terrace', { map: T('sinter'), bumpMap: T('sinter'), bumpScale: 2, roughness: 0.3, clearcoat: 0.8, vertexColors: true, side: THREE.DoubleSide }),
  bed: () => std('bed', { map: T('sinter'), roughness: 0.4, vertexColors: true }),
};

// 床の頂点色。帯の中の位置で塗り分ける
const paintSheet = (s, u, v, p) => {
  const k = s.skin, [x, , z] = p, edge = Math.abs(v - 0.5) * 2, n = Math.sin(x * 2.3 + z * 1.1) * Math.sin(z * 2.9 - x * 0.7);
  let c;
  if (k === 'lawn') c = C('#8fbc48').lerp(C('#c4cc58'), clamp(n * 0.8 + 0.3)).lerp(C('#4f8434'), smooth((edge - 0.72) / 0.28)).lerp(C('#c8a870'), edge < 0.3 ? smooth((0.3 - edge) / 0.3) * 0.55 : 0);
  else if (k === 'root') c = C('#b08a5c').lerp(C('#7a5a3c'), clamp(n + 0.3)).lerp(C('#4c8a3c'), smooth((edge - 0.55) / 0.3));
  else if (k === 'lime') c = C('#6a8a86').lerp(C('#3c5860'), clamp(n + 0.4)).lerp(C('#4fe8c8'), edge > 0.86 ? 0.75 : 0);
  else {
    const q = clamp((x - 42) / 14 + Math.sin(z * 1.4 + x * 0.6) * 0.07);
    c = q < 0.5 ? C('#ffd858').lerp(C('#ff8a36'), smooth(q * 2)) : C('#ff8a36').lerp(C('#38c4d8'), smooth((q - 0.5) * 2.6));
    c.lerp(C('#fffaf0'), edge > 0.8 ? 0.85 : clamp(Math.sin(x * 3.2 + Math.sin(z * 2) * 1.5)) ** 6 * 0.7);
  }
  return c;
};

// ---- 木生シダの葉。弓なりで、小葉が並ぶ ----
const frondGeo = (len, wide, arch, col = '#4a9a3a', tip = '#a8d860', n = 13) => {
  const pos = [], c = [], A = lin(col), B = lin(tip);
  const at = (t) => [t * len, Math.sin(t * Math.PI * 0.85) * arch - t * t * arch * 0.5];
  const tri = (a, b, d, k) => { const q = A.clone().lerp(B, k); for (const v of [a, b, d]) { pos.push(...v); c.push(q.r, q.g, q.b); } };
  for (let i = 0; i < n; i++) {
    const t = i / n, t2 = (i + 0.8) / n, [x, y] = at(t), [x2, y2] = at(t2), w = wide * Math.sin(Math.PI * (0.12 + t * 0.85));
    for (const s of [-1, 1]) { const out = [x + len / n * 1.5, y - w * 0.18, s * w]; tri([x, y, 0], out, [x2, y2, 0], t * 0.7 + (s > 0 ? 0.15 : 0)); }
    tri([x, y + 0.012, -0.03], [x2, y2 + 0.012, 0], [x, y + 0.012, 0.03], 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
};
const treeFern = (h) => {
  const list = [tint(put(pole(0.13, 0.22, h, 9), [0, h / 2, 0]), '#5a3c28')];
  for (let y = 0.3; y < h; y += 0.28) list.push(tint(put(pole(0.2 - y / h * 0.04, 0.14, 0.1, 9), [0, y, 0]), '#8a6238'));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + (i % 3) * 0.12, f = frondGeo(2 + (i % 3) * 0.3, 0.42, 0.75 - (i % 2) * 0.3); f.deleteAttribute('uv'); list.push(put(f, [0, h, 0], [0, a, 0])); }
  for (let i = 0; i < 2; i++) list.push(tint(put(new THREE.TorusGeometry(0.16, 0.05, 5, 14, 5.2), [i * 0.16 - 0.08, h + 0.32, 0], [0, i * 1.6, 0]), '#c89a48'));
  for (const g of list) g.deleteAttribute('uv');
  return mergeGeometries(list);
};

// 羊。ふかふかの雲のような胴、黒い顔と足
const sheepGeo = (sleep) => {
  const list = [];
  const wool = [[0, 0.42, 0, 0.34], [0.2, 0.46, 0.12, 0.22], [-0.2, 0.46, 0.12, 0.22], [0.2, 0.46, -0.14, 0.22], [-0.2, 0.46, -0.14, 0.22], [0, 0.6, 0, 0.24], [0, 0.46, -0.3, 0.2], [0, 0.44, 0.24, 0.2]];
  for (const [x, y, z, r] of wool) list.push(tint(put(orb(r, 10, 8), [x, sleep ? y - 0.14 : y, z]), '#f6f0e2'));
  const hy = sleep ? 0.22 : 0.6, hz = 0.45;
  list.push(tint(put(orb(0.15, 10, 8), [0, hy, hz], [0.3, 0, 0], [0.9, 1, 1.15]), '#3a2e2a'), tint(put(orb(0.1, 8, 6), [0, hy + 0.14, hz - 0.04]), '#f6f0e2'));
  for (const s of [-1, 1]) { list.push(tint(put(orb(0.07, 8, 5), [s * 0.16, hy + 0.04, hz - 0.03], [0, 0, s * 0.4], [1.3, 0.55, 0.7]), '#3a2e2a'), tint(put(orb(0.022, 6, 4), [s * 0.07, hy + 0.03, hz + 0.15]), '#ffffff')); }
  if (!sleep) for (const x of [-0.17, 0.17]) for (const z of [-0.18, 0.18]) list.push(tint(put(pole(0.045, 0.04, 0.3, 6), [x, 0.13, z]), '#3a2e2a'));
  return mergeGeometries(list);
};

// ---- 暗さと時刻。玉の場所から決まる ----
// 低い視点。up はカメラの高さの向き(ふだんは 0.98)
const LOW = { up: 0.4 };
const LIGHT = { low: 0, dark: 0, night: 0, eyes: 0, stay: 0, wave: -9, wx: 0, wz: 0 };
const caveDark = (b) => smooth((b.z - 31) / 9) * (b.y < 3 ? 1 : 0) * (1 - 0.5 * smooth((b.x - 43) / 8) * smooth((b.z - 60) / 4));

// ---- 地面の格子。keep が真の三角形だけを作る ----
const field = (x0, x1, z0, z1, step, h, color, keep) => {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), pos = [], uv = [], col = [], idx = [], ys = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, y = h(x, z);
    pos.push(x, y, z); uv.push(i / nx, 1 - j / nz); ys.push(y);
    if (color) { const c = color(x, z, y); col.push(c.r, c.g, c.b); }
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    for (const t of [[a, c, b], [b, c, d]]) if (!keep || keep(Math.max(ys[t[0]], ys[t[1]], ys[t[2]]), pos[t[0] * 3], pos[t[0] * 3 + 2])) idx.push(...t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
};
const wave = (x, z) => Math.sin(x * 0.36 + z * 0.2 + 1) * Math.sin(z * 0.27 - x * 0.31) * 1.3 + Math.sin(x * 0.52 - z * 0.23) * 0.55 + Math.sin(z * 0.61 + x * 0.17 + 2) * 0.3;

// ---- 丘 ----
function hills(g, anim, r) {
  const road = along(P.hill, 0.8).concat([[...P.hill.at(-1).slice(0, 4), 0, 0]]);
  const near = (x, z) => {
    let sum = 0, y = 0, d = 1e9, hw = 2;
    for (const q of road) { const l = Math.hypot(x - q[0], z - q[2]), w = 1 / (l * l + 0.6) ** 3; sum += w; y += q[1] * w; if (l < d) { d = l; hw = q[3]; } }
    return { y: y / sum, out: d - hw };
  };
  const height = (x, z) => {
    const q = near(x, z), u = (x + z) / Math.SQRT2;
    let h = q.y - 0.34 - 1.4 * smooth((q.out - 0.5) / 10) + wave(x, z) * 1.7 * smooth((q.out - 0.6) / 4.5);
    h += 2.6 * smooth((3 - u) / 14) * (0.6 + 0.4 * Math.sin(x * 0.19 - z * 0.23)) * smooth((q.out - 3) / 5);
    return h - 7.5 * Math.max(smooth((x - 17.5) / 8), smooth((z - 18) / 9) * smooth((x - 6) / 8));
  };
  // 草の筋と、等高線に沿う羊の道は絵で描く
  const X0 = -30, SPAN = 66, N = 176, map = canvasTex(1024, (c, s) => {
    const hs = new Float32Array((N + 1) * (N + 1)), out = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = X0 + i / N * SPAN, z = X0 + j / N * SPAN; hs[j * (N + 1) + i] = height(x, z); out[j * (N + 1) + i] = near(x, z).out; }
    const at = (a, px, py) => { const fx = px / s * N, fz = py / s * N, i = Math.min(N - 1, Math.floor(fx)), j = Math.min(N - 1, Math.floor(fz)), u = fx - i, v = fz - j, k = j * (N + 1) + i; return mix(mix(a[k], a[k + 1], u), mix(a[k + N + 1], a[k + N + 2], u), v); };
    const img = c.createImageData(s, s), d = img.data;
    for (let py = 0; py < s; py++) for (let px = 0; px < s; px++) {
      const x = X0 + px / s * SPAN, z = X0 + py / s * SPAN, h = at(hs, px, py), m = Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.8 - x * 0.3) + 0.5 * Math.sin(x * 2.3 - z * 1.9);
      let R = 112 + m * 16, G = 154 + m * 12, B = 54 - m * 4;
      const q = (((h + 0.1 * Math.sin(x * 1.3 + z * 0.9)) / 1.25) % 1 + 1) % 1, on = at(out, px, py) > 0.55 ? 1 : 0;
      if (on && q < 0.07) { R = mix(R, 206, 0.6); G = mix(G, 186, 0.6); B = mix(B, 118, 0.6); }
      else if (on && q < 0.2) { const k = 0.24 * (1 - (q - 0.07) / 0.13); R *= 1 - k; G *= 1 - k; B *= 1 - k; }
      else if (on && q > 0.88) { R += 14; G += 16; B += 4; }
      // 日の当たる斜面は明るい黄緑、陰は深い緑
      const gx = (at(hs, Math.min(s - 1, px + 6), py) - at(hs, Math.max(0, px - 6), py)) / (12 * SPAN / s), gz = (at(hs, px, Math.min(s - 1, py + 6)) - at(hs, px, Math.max(0, py - 6))) / (12 * SPAN / s), lit = clamp(gx * 0.8 - gz * 0.45, -1, 1);
      if (lit > 0) { R += lit * 80; G += lit * 62; B += lit * 8; } else { R *= 1 + lit * 0.55; G *= 1 + lit * 0.42; B *= 1 + lit * 0.2; }
      d.set([R, G, B, 255], (py * s + px) * 4);
    }
    c.putImageData(img, 0, 0); c.lineCap = 'round'; c.lineWidth = 1.6;
    const q = rng(13);
    for (let i = 0; i < 16000; i++) {
      const px = q() * (s - 8) + 4, py = q() * (s - 8) + 4, gx = at(hs, px + 4, py) - at(hs, px - 4, py), gz = at(hs, px, py + 4) - at(hs, px, py - 4), l = Math.hypot(gx, gz) || 1, len = 3 + q() * 8;
      c.strokeStyle = ['rgba(60,100,30,.5)', 'rgba(220,230,130,.55)', 'rgba(150,190,70,.6)'][i % 3];
      c.beginPath(); c.moveTo(px, py); c.lineTo(px - gz / l * len, py + gx / l * len); c.stroke();
    }
  });
  map.anisotropy = 8;
  g.add(shade(new THREE.Mesh(field(X0, X0 + SPAN, X0, X0 + SPAN, 0.9, height, null, (y) => y > -0.5), std('downs', { map, roughness: 0.95, sheen: 0.4, sheenColor: lin('#ffd890') }))));
  const tuft = [], flower = [], stones = [], post = [], rails = [];
  for (const [x, y, z, hw, nx, nz] of along(P.hill, 0.6)) for (const s of [-1, 1]) {
    const d = hw + 0.2 + r() * 0.7;
    tuft.push([x + nx * s * d, height(x + nx * s * d, z + nz * s * d), z + nz * s * d, r() * 6, [1, 0.6 + r() * 0.7, 1], ['#9cc84e', '#78a83e', '#c8c864'][Math.floor(r() * 3)]]);
  }
  for (let i = 0; i < 520; i++) {
    const x = -12 + r() * 30, z = -10 + r() * 34, q = near(x, z), y = height(x, z);
    if (q.out < 0.6 || y < 2) continue;
    if (i % 3) tuft.push([x, y - 0.06, z, r() * 6, [1, 0.5 + r() * 0.8, 1], ['#a8d058', '#80b040', '#d0cc6c'][i % 3]]);
    else flower.push([x, y + 0.03, z, 0, [1.2, 0.8, 1.2], r() < 0.7 ? '#ffffff' : '#ffd23c']);
    if (i % 23 === 0 && q.out > 2) stones.push([x, y, z, r() * 6, [0.4 + r() * 0.6, 0.3 + r() * 0.4, 0.4 + r() * 0.5]]);
  }
  const blades = mergeGeometries([0, 1, 2, 3, 4].map((i) => put(new THREE.ConeGeometry(0.035, 0.42, 4), [Math.sin(i * 1.3) * 0.11, 0.18, Math.cos(i * 2.1) * 0.11], [Math.cos(i * 1.3) * 0.4, 0, -Math.sin(i * 1.3) * 0.4])));
  g.add(inst(blades, std('blade', { roughness: 0.9 }), tuft, false));
  g.add(inst(orb(0.06, 6, 4), std('flower', { roughness: 0.6, emissive: lin('#806020'), emissiveIntensity: 0.3 }), flower, false));
  g.add(inst(lump(0.7, 1, 0.2), std('downrock', { map: T('rock'), color: '#b8b4a0', roughness: 0.85 }), stones, false));
  // 羊の柵
  const line = [[3.2, 8.6], [5.2, 9.6], [7.2, 11], [9, 12.8], [11, 14.4], [13.4, 16]].map(([x, z]) => [x, height(x, z) + 0.5, z]);
  line.forEach(([x, y, z], i) => {
    post.push(tint(put(pole(0.07, 0.09, 1.1), [x, y - 0.15, z]), '#7a5a3c'));
    const n = line[i + 1]; if (!n) return;
    const d = new THREE.Vector3(n[0] - x, n[1] - y, n[2] - z), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    for (const h of [0.25, -0.08]) rails.push(tint(pole(0.035, 0.035, len, 6).applyQuaternion(q).translate((x + n[0]) / 2, (y + n[1]) / 2 + h, (z + n[2]) / 2), '#a8845c'));
  });
  g.add(joined(post.concat(rails)));
  // 草をはむ遠くの羊
  const flock = [[5, 13], [7.4, 15.5], [12.6, 5.4], [16.8, 8.6], [1.6, 9.6], [2.5, 15], [13.5, 2.5], [-1, 4], [9, 1]];
  g.add(inst(sheepGeo(false), vmat(), flock.map(([x, z]) => [x, height(x, z) - 0.04, z, r() * 6, [0.9, 0.9, 0.9]])));
}

// ---- シダの森 ----
function forest(g, anim, r, world) {
  const spots = [[], [], []], ferns = [], ground = [], logs = [];
  const at = (x, y, z, h, k) => spots[k].push([x, y, z, r() * 6, [h, h, h]]);
  // 手前側は低く、奥は高く
  for (const [x, y, z, h] of [[16, 5.2, 19.6, 1], [19.6, 4.6, 20.4, 1], [23.6, 5, 20, 0.9], [17, 6.4, 11.8, 1.2], [20.6, 6, 11.4, 1.35], [24.6, 6.4, 11, 1.1], [28.4, 6, 11.8, 1.3], [31.4, 5.4, 13.8, 1.1], [33.6, 4.8, 18, 1.15], [33.4, 4.4, 23, 1], [26, 4.4, 21.6, 0.9], [25.4, 3.6, 25.4, 0.85], [15.4, 5, 22.6, 0.9], [22, 5.6, 8.4, 1.4], [30, 5.8, 8.6, 1.5], [34.6, 5, 11.6, 1.2], [35.6, 3.6, 27, 1], [13, 4.8, 19, 0.85]]) at(x, y - 1.4, z, h, Math.floor(r() * 3));
  [2.6, 3.4, 4.2].forEach((h, k) => g.add(inst(treeFern(h), vmat(), spots[k])));
  for (let i = 0; i < 135; i++) {
    const x = 15 + r() * 21, z = 9 + r() * 20;
    const near = Math.abs(z - 16) < 2.4 && x < 29.5, road = Math.hypot(x - rowAt(P.fern, x, z)[0], z - rowAt(P.fern, x, z)[2]) < 2.3;
    const y = near || road ? 4.6 + r() : 4.4 + r() * 1.7;
    ferns.push([x, y, z, r() * 6, [0.6 + r() * 0.6, 0.6 + r() * 0.8, 0.6 + r() * 0.6]]);
  }
  const bush = mergeGeometries([0, 1, 2, 3, 4, 5].map((i) => { const f = frondGeo(1.2, 0.28, 0.6, '#2c6a34', '#72b048', 9); return put(f, [0, 0, 0], [0, i / 6 * TAU, 0.35]); }));
  g.add(inst(bush, vmat(), ferns, false));
  for (let x = 16; x <= 35; x += 3.1) for (let z = 10; z <= 22; z += 3.2) ground.push([x + r(), 2.6 + r() * 0.5, z + r(), r() * 6, [2.8, 1.7 + r() * 0.5, 2.8], ['#24482c', '#2c5432', '#1e3c2a'][Math.floor(r() * 3)]]);
  g.add(inst(lump(1, 3, 0.1), std('moss', { map: repeat('grass', 3, 2), roughness: 1 }), ground, false));
  for (const [x, y, z, a] of [[18.6, 5.8, 19, 0.4], [27.4, 5.4, 19.6, -0.7], [33, 4.8, 26, 1.2]]) logs.push(tint(put(pole(0.3, 0.36, 3, 12), [x, y, z], [0, a, Math.PI / 2]), '#5c4230'), tint(put(orb(0.34, 10, 6), [x, y + 0.14, z], null, [2.2, 0.5, 0.9]), '#5c9a3c'));
  g.add(joined(logs));
  // 下草からのぞくキーウィ。そっと通ると顔を出す
  const kiwi = new THREE.Group();
  kiwi.add(joined([
    tint(put(orb(0.34, 14, 10), [0, 0.26, -0.1], null, [1, 0.95, 1.2]), '#8a6238'), tint(put(orb(0.19, 12, 9), [0, 0.52, 0.22]), '#9a7244'),
    tint(put(pole(0.012, 0.035, 0.5, 6), [0, 0.42, 0.6], [Math.PI / 2 + 0.3, 0, 0]), '#f0dcc0'),
    ...[-1, 1].map((s) => tint(put(orb(0.03, 6, 5), [s * 0.1, 0.57, 0.37]), '#100c0a')),
  ]));
  kiwi.position.set(32.7, 6, 22.2); kiwi.rotation.y = -1.9; g.add(kiwi);
  let out = 0, last = 0;
  anim.push((t, w) => {
    const b = w.ball, near = Math.hypot(b.x - 30, b.z - 22) < 3.6 && Math.hypot(b.vx, b.vz) < 2.4, dt = clamp(t - last, 0, 0.1); last = t;
    out = clamp(out + (near ? dt * 1.4 : -dt * 0.8));
    kiwi.position.set(mix(34, 32, smooth(out)), mix(5.2, 6.2, smooth(out)), 22.2); kiwi.rotation.x = out > 0.95 ? Math.max(0, Math.sin(t * 5)) * 0.18 : 0;
  });
  // 木もれ日
  const shafts = [];
  for (const [x, z] of [[20.4, 13.4], [27, 13], [32.4, 20.4]]) shafts.push(put(new THREE.CylinderGeometry(0.2, 0.9, 6, 12, 1, true), [x, 8, z], [0.25, 0, 0.3]));
  const beam = fx(new THREE.Mesh(mergeGeometries(shafts), glow('#d8ff9a', { opacity: 0.022 }))); g.add(beam);
}

// ---- 泉 ----
function spring(g, anim, r) {
  const S = P.spring, X1 = S.x + S.w, Z1 = S.z + S.d;
  // 岸の線が水の四角の内側へどれだけ入るか
  const bite = (x, z) => clamp(0.38 + 0.6 * Math.sin(z * 0.78 + (x > 30 ? 2.4 : 0)) + 0.22 * Math.sin(z * 2.1 + x * 2.1) + 0.12 * Math.sin(x * 2.4), -0.15, 1.05);
  const height = (x, z) => {
    const din = Math.min(x - S.x, X1 - x, z - S.z), out = bite(x, z) - din, rough = Math.sin(x * 2.1 + z * 1.3) * Math.sin(z * 1.7 - x) * 0.18;
    let y;
    if (out < 0) y = 0.82 - Math.min(1.55, -out * 0.85) + rough * 0.6;
    else {
      y = 0.95 + Math.min(0.3, out * 0.7) + rough;
      const back = Math.max(smooth((S.x - x) / 2.5), smooth((S.z - z) / 2.5));
      y += back * (2.4 * smooth((out - 0.5) / 3) + wave(x * 1.6, z * 1.6) * 0.5) - (1 - back) * 2.2 * smooth((out - 2.5) / 7);
    }
    // 南の端は洞くつへ沈む
    return y - 5 * smooth((z - Z1 + 1.5) / 5) * (Math.abs(x - 30) < 3 ? 1 : smooth((z - Z1 + 1) / 4)) - 6 * smooth((16 - Math.min(x - 8, 52 - x, z - 6)) / 16);
  };
  const tone = (x, z, y) => {
    const n = Math.sin(x * 1.9 + z * 2.3) * Math.sin(z * 1.1 - x * 2.7);
    return y < 1.05 && y > 0.6 ? C('#9aa89c').lerp(C('#6c7c74'), clamp(n + 0.5)) : C('#4f8c3c').lerp(C('#2c5c34'), clamp(n + 0.4)).lerp(C('#8c9488'), smooth((n - 0.35) * 3));
  };
  const under = (x, z, y) => C('#b8f0c8').lerp(C('#2cb8c0'), smooth((0.8 - y) / 0.55)).lerp(C('#0c4c74'), smooth((0.25 - y) / 0.9)).multiplyScalar(0.9 + 0.2 * Math.sin(x * 5 + Math.sin(z * 4)) * Math.sin(z * 5.5));
  g.add(shade(new THREE.Mesh(field(14, 50, 14, 46, 0.55, height, tone, (y, x) => y > 0.86 || x < S.x - 0.6 || x > X1 + 0.6), std('basin', { map: repeat('rock', 7, 7), bumpMap: T('rock'), bumpScale: 3, vertexColors: true, roughness: 0.75 }))));
  g.add(new THREE.Mesh(field(S.x - 0.6, X1 + 0.6, S.z - 0.6, Z1 + 1, 0.3, height, under, (y) => y <= 0.86), std('poolbed', { map: repeat('rock', 3, 8), color: '#000000', emissive: lin('#ffffff'), vertexColors: true, roughness: 1 })));
  const bedmat = mats.poolbed;
  bedmat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * (0.75 + 0.35 * texture2D( map, vMapUv ).rgb);'); };
  const shore = [], big = [], pebble = [], moss = [], banks = [];
  for (let z = S.z - 0.3; z < Z1 - 1; z += 0.5 + r() * 0.35) for (const s of [0, 1]) {
    const edge = s ? X1 - bite(X1, z) : S.x + bite(S.x, z), out = s ? 1 : -1;
    if (r() < 0.75) shore.push([edge + out * (0.12 + r() * 0.35), 0.86 + r() * 0.16, z + r() * 0.3, r() * 6, [0.3 + r() * 0.55, 0.22 + r() * 0.42, 0.3 + r() * 0.5], ['#a8bcb4', '#8aa4a4', '#b4bca0', '#7c9488'][Math.floor(r() * 4)]]);
    if (r() < 0.3) moss.push([edge + out * (0.4 + r() * 0.5), 1.05 + r() * 0.15, z, r() * 6, [0.3 + r() * 0.35, 0.2, 0.3 + r() * 0.3]]);
    if (r() < (s ? 0.75 : 0.34)) { const x = edge + out * (0.9 + r() * (s ? 3.2 : 1.6)); banks.push([x, height(x, z), z, r() * 6, [0.55 + r() * 0.6, 0.55 + r() * 0.7, 0.55 + r() * 0.6]]); }
    if (r() < (s ? 0.12 : 0.4)) { const x = edge + out * (0.6 + r() * 2.2); big.push([x, height(x, z) - 0.1, z, r() * 6, [0.7 + r() * 0.7, 0.6 + r() * (s ? 0.4 : 1.4), 0.6 + r() * 0.6], ['#7c9490', '#94a898', '#6a8488'][Math.floor(r() * 3)]]); }
    for (let k = 0; k < 3; k++) { const x = edge - out * r() * 1.8, pz = z + r() * 0.6; pebble.push([x, height(x, pz) + 0.02, pz, r() * 6, [0.5 + r(), 0.35 + r() * 0.4, 0.5 + r()], ['#d8c8a0', '#78c8b0', '#c8e8d8', '#5c8878', '#e8a870'][Math.floor(r() * 5)]]); }
  }
  for (let x = S.x - 1; x < X1 + 1; x += 0.75) big.push([x, 0.9 + r() * 0.3, S.z - 0.6 - r() * 0.5, r() * 6, [0.7, 0.8 + r(), 0.6], '#7c989c']);
  g.add(inst(lump(0.7, 1, 0.24), std('wetrock', { map: T('rock'), bumpMap: T('rock'), bumpScale: 3, roughness: 0.5, clearcoat: 0.4 }), shore.concat(big)));
  g.add(inst(new THREE.IcosahedronGeometry(0.11, 0), std('pebble', { roughness: 0.5, emissive: lin('#204840'), emissiveIntensity: 0.5 }), pebble, false));
  g.add(inst(lump(0.8, 1, 0.35), std('mossy', { color: '#2c6438', roughness: 1 }), moss, false));
  g.add(inst(mergeGeometries([0, 1, 2, 3, 4].map((i) => put(frondGeo(1.3, 0.3, 0.7, '#2c7440', '#8cc860', 9), [0, 0, 0], [0, i / 5 * TAU, 0.3]))), vmat(), banks, false));
  const veil = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6.4), glow('#8ce8ff', { map: repeat('foam', 2, 2), opacity: 0.4 }))); veil.position.set(S.x + 1.2, 4, S.z - 0.2); g.add(veil);
  anim.push((t) => { veil.material.map.offset.y = t * 0.8; });
}

// ---- 光る虫の洞くつ ----
function cave(g, anim, r, world) {
  const base = [], tall = [], stal = [];
  for (const [x, y, z, hw, nx, nz] of along(P.cave, 1.1)) {
    base.push([x, y - 2.3, z, r() * 6, [hw + 0.2, 1.9, hw + 0.2]]);
    for (const s of [-1, 1]) if (r() < 0.75) { const d = hw + 0.5 + r() * 0.9; stal.push([x + nx * s * d, y - 1 - r() * 0.8 - ((nx + nz) * s > 0 ? 0.9 : 0), z + nz * s * d, r() * 6, [0.7 + r() * 0.5, (nx + nz) * s > 0 ? 0.6 + r() * 0.3 : 0.8 + r() * 1.2, 0.7 + r() * 0.5]]); }
  }
  for (const [x, z, h] of [[24.6, 44, 3.4], [35, 39, 2.6], [27, 46, 3], [34.6, 41.6, 2.4], [38, 41, 3.2], [43.6, 42, 2.8]]) tall.push([x, -1.6, z, r() * 6, [1.1, h, 1.1]]);
  const cone = new THREE.LatheGeometry([[0.62, 0], [0.45, 0.35], [0.3, 0.5], [0.24, 0.9], [0.13, 1.15], [0.09, 1.45], [0.01, 1.7]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const q = cone.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + 0.28 * Math.sin(y * 9 + Math.atan2(z, x) * 2) + 0.18 * Math.sin(Math.atan2(z, x) * 5 + y * 3); q.setXYZ(i, x * k + Math.sin(y * 2.2) * 0.08, y, z * k); }
  cone.computeVertexNormals();
  const knob = [];
  stal.concat(tall).forEach(([x, y, z, , k], i) => { for (let j = 0; j < 2; j++) if ((i + j) % 3) knob.push([x + (r() - 0.5) * 1.3, y + r() * 0.5, z + (r() - 0.5) * 1.3, r() * 6, [0.35 + r() * 0.3, 0.3 + r() * 0.7, 0.35 + r() * 0.3]]); });
  const stone = std('cavestone', { map: T('rock'), bumpMap: T('rock'), bumpScale: 4, color: '#56807c', roughness: 0.35, clearcoat: 0.6, emissive: lin('#08302e'), emissiveIntensity: 0.6 });
  g.add(inst(cone, stone, stal.concat(tall), false), inst(lump(1, 1, 0.2), stone, knob, false));
  g.add(inst(lump(1, 2, 0.14), stone, base, false));
  // 天井の星、垂れる糸、岩の輪郭。作った組を水面で逆さに写して、上下の境を消す
  const WY = 0.22, F = new THREE.Vector3(-1, 0, -1).normalize(), V = RIGHT;
  // u は画面の奥行き(大きいほど手前)、v は左右
  const uv = (u, v, y) => new THREE.Vector3(-F.x * u + V.x * v, y, -F.z * u + V.z * v);
  const roofY = (u, v) => 10.2 + Math.sin(u * 0.31 + v * 0.17) * 1.3 + Math.sin(v * 0.43 - u * 0.11) * 1.1 + Math.sin(u * 0.9 + v * 0.7) * 0.35 - 6 * smooth((30 - u) / 14);
  const sky = new THREE.Group(), image = new THREE.Group(), groups = [], sizes = [0.34, 0.52, 0.24, 0.95], col = ['#2c8cff', '#48c8ff', '#a8e4ff', '#3c6cff', '#50f0e8'].map((c) => lin(c));
  const layers = [0, 1, 2, 3].map(() => ({ pos: [], col: [] }));
  const add = (p, k, b) => { const c = col[Math.floor(r() * col.length)]; layers[k].pos.push(p.x, p.y, p.z); layers[k].col.push(c.r * b, c.g * b, c.b * b); };
  // 集まりと隙間。手前の道より奥の天井だけ
  for (let i = 0; i < 620; i++) {
    const u = 16 + r() * 43, v = -6 + (r() - 0.5) * 64, n = 3 + Math.floor(r() * r() * 22), q = 0.4 + r() * 1.8;
    for (let j = 0; j < n; j++) { const a = u + (r() - 0.5) * q * 2, b = v + (r() - 0.5) * q * 2; add(uv(a, b, roofY(a, b) - 0.15 - r() * 0.5), j % 7 ? j % 3 : 3, 0.45 + r() ** 3 * 2.2); }
  }
  for (let i = 0; i < 420; i++) {
    const u = 55 + r() * 27, v = -6 + (r() - 0.5) * 52;
    for (let j = 0; j < 7; j++) { const a = u + (r() - 0.5) * 2, b = v + (r() - 0.5) * 2; add(uv(a, b, roofY(a, b) - 0.15 - r() * 2.2), j % 3 ? 2 : 0, 0.5 + r() ** 3 * 2); }
  }
  // 垂れる糸と雫
  const strand = [];
  for (let i = 0; i < 260; i++) {
    const u = 24 + r() * 30, v = -6 + (r() - 0.5) * 46, top = roofY(u, v) - 0.2, len = 0.8 + r() ** 2 * 5.5, p = uv(u, v, top), c = col[i % col.length];
    strand.push(p.x, top, p.z, p.x, top - len, p.z);
    for (let k = 0; k <= len; k += 0.34 + r() * 0.2) add(new THREE.Vector3(p.x, top - k, p.z), 2, 0.5 + r() * 0.8);
    add(new THREE.Vector3(p.x, top - len - 0.08, p.z), 1, 2);
  }
  const strands = new THREE.BufferGeometry(); strands.setAttribute('position', new THREE.Float32BufferAttribute(strand, 3));
  const thin = new THREE.LineBasicMaterial({ color: '#3c90c8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  // 岩の天井、垂れる鍾乳石、奥の壁。色は頂点で、下の縁ほど青く照らされる
  const roof = field(8, 58, -40, 30, 1.5, (a, b) => 0, null);
  { const p = roof.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getZ(i), y = roofY(u, v), q = uv(u, v, y), k = clamp(0.5 + 0.6 * Math.sin(u * 0.7 + v * 0.45) * Math.sin(v * 0.62 - u * 0.33)); p.setXYZ(i, q.x, y, q.z); const t = C('#010308').lerp(C('#0c2c4c'), k); c.push(t.r, t.g, t.b); } roof.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); roof.computeBoundingSphere(); }
  const rock = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: true });
  const shadeY = (g2, lo, hi, a, b) => { const p = g2.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const t = C(a).lerp(C(b), smooth((p.getY(i) - lo) / (hi - lo))); c.push(t.r, t.g, t.b); } g2.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g2.deleteAttribute('uv'); return g2.index ? g2.toNonIndexed() : g2; };
  const jag = (g2, amp) => { const p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * Math.sin(y * 2.3 + Math.atan2(z, x) * 3) + amp * 0.6 * Math.sin(y * 5.1 + Math.atan2(z, x) * 7); p.setXYZ(i, x * k, y, z * k); } return g2; };
  const rocks = [];
  for (let i = 0; i < 130; i++) {
    const u = 26 + r() * 26, v = -6 + (r() - 0.5) * 52, len = 0.8 + r() ** 2 * 4.2, top = roofY(u, v) + 0.4, p = uv(u, v, top);
    rocks.push(shadeY(jag(new THREE.ConeGeometry(0.35 + len * 0.17, len, 8, 4), 0.22), -len / 2, len / 2, '#16486c', '#02060e').applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI)).translate(p.x, top - len / 2, p.z));
  }
  // 壁は奥の 2 列。柱の形が重なって、すき間に遠い光が見える
  for (const [u, step, h, a, b] of [[17, 3.6, 11, '#0c3050', '#02070f'], [33, 6.5, 6.5, '#0a2038', '#010409']]) for (let v = -54; v < 40; v += step * (0.6 + r() * 0.8)) {
    const tall = h * (0.35 + r() * 0.75), q = uv(u + (r() - 0.5) * 4, v, 0), rad = 0.9 + r() * 1.8;
    if (u > 20 && Math.abs(v + 6) < 9) continue;
    rocks.push(shadeY(jag(new THREE.CylinderGeometry(rad * 0.16, rad, tall, 8, 5), 0.24), -tall / 2, tall / 2, a, b).translate(q.x, tall / 2 - 0.1, q.z));
  }
  // 地上の道の下側は、垂れ下がる岩で隠す
  for (const [x, z, len] of [[28.4, 17, 4.5], [30.5, 20, 4], [29, 23, 4.6], [31, 25.5, 4.2], [27, 14, 4]]) {
    const u = (x + z) / Math.SQRT2 + 4, v = (x - z) / Math.SQRT2;
    for (const dv of [-1.6, 0.4, 2.2]) { const top = roofY(u, v + dv) + 0.4, p = uv(u, v + dv, top); rocks.push(shadeY(jag(new THREE.ConeGeometry(1.6, len, 8, 4), 0.22), -len / 2, len / 2, '#10385c', '#02060e').applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI)).translate(p.x, top - len / 2, p.z)); }
  }
  const stonework = new THREE.Mesh(mergeGeometries(rocks), rock), ceiling = new THREE.Mesh(roof, rock);
  // 岩の向こうの青いもや
  const clouds = [];
  for (let i = 0; i < 22; i++) {
    const u = 6 + r() * 30, v = -6 + (r() - 0.5) * 52;
    const c = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: T('spot'), color: ['#0c3c8c', '#1668a8', '#14707c'][i % 3], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })));
    c.position.copy(uv(u, v, 1.5 + r() * 6)); c.scale.set(10 + r() * 14, 5 + r() * 7, 1); sky.add(c); clouds.push(c);
  }
  layers.forEach((l, k) => { const m = points(l.pos, l.col, sizes[k], { opacity: 0 }); sky.add(m); groups.push([m, k, 1]); const twin = fx(new THREE.Points(m.geometry, m.material.clone())); twin.frustumCulled = false; image.add(twin); groups.push([twin, k, 0.75]); });
  sky.add(fx(new THREE.LineSegments(strands, thin)), fx(ceiling), fx(stonework));
  image.add(fx(new THREE.LineSegments(strands, thin)), fx(ceiling.clone()), fx(stonework.clone()));
  image.scale.y = -1; image.position.y = WY * 2; g.add(sky, image);
  anim.push((t) => {
    const e = smooth(LIGHT.eyes * 1.3 - 0.15);
    for (const [m, k, dim] of groups) { m.material.opacity = smooth(LIGHT.eyes * 1.6 - k * 0.18) * dim * (0.74 + 0.26 * Math.sin(t * (0.7 + k * 0.23) + k * 2 + (dim < 1 ? 0.3 : 0))) * (1 + LIGHT.stay * 0.4); m.material.size = sizes[k] * (1 + LIGHT.stay * 0.4); m.visible = m.material.opacity > 0.01; }
    rock.opacity = e; thin.opacity = e * 0.4;
    sky.visible = image.visible = LIGHT.eyes > 0.02;
    for (const c of clouds) c.material.opacity = e * 0.3;
  });
  // 水鏡に先に映る南十字
  const cross = points([[0, 1.5], [0.1, -1.6], [-1.1, 0.1], [0.95, 0.35], [0.4, -0.45]].flatMap(([a, b]) => { const p = behind(42, -0.3, 55, 3.5, a + 2.8, b - 1.6); return p.y < 0.2 ? p.toArray() : [p.x, 0.1, p.z]; }), null, 0.75, { color: '#e8fff8', opacity: 0 }); g.add(cross);
  anim.push(() => { cross.material.opacity = smooth(LIGHT.eyes * 2 - 0.8); });
  // 絹の糸と雫。手前の糸は棚より下へ垂らす
  const threads = [];
  for (const [x, y, z, hw, nx, nz] of along(P.cave, 0.42)) {
    const side = nz * 1 + nx * 1 > 0 ? -1 : 1;
    for (let k = 0; k < 2; k++) {
      const d = hw + 0.25 + r() * 1.8, far = r() < 0.78, s = far ? side : -side;
      const top = far ? y + 1.4 + r() * 2.6 : y - 0.2, len = far ? 0.8 + r() * (top - y) : 0.6 + r() * 1.6;
      threads.push({ x: x + nx * s * d + (r() - 0.5) * 0.3, z: z + nz * s * d + (r() - 0.5) * 0.3, top, len });
    }
  }
  const line = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 3, 1, true), glow('#ffffff', { opacity: 0.55 }), threads.length);
  const bead = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.045, 0), glow('#ffffff'), threads.length * 4);
  const o = new THREE.Object3D(), c = new THREE.Color();
  threads.forEach((q, i) => {
    o.position.set(q.x, q.top - q.len / 2, q.z); o.scale.set(1, q.len, 1); o.updateMatrix(); line.setMatrixAt(i, o.matrix);
    for (let k = 0; k < 4; k++) { o.position.set(q.x, q.top - q.len * (1 - k * 0.24), q.z); o.scale.setScalar(k ? 0.6 + r() * 0.6 : 1.4); o.updateMatrix(); bead.setMatrixAt(i * 4 + k, o.matrix); }
    line.setColorAt(i, c.set('#16514c')); for (let k = 0; k < 4; k++) bead.setColorAt(i * 4 + k, c.set('#2aa890'));
  });
  line.frustumCulled = bead.frustumCulled = false; g.add(fx(line), fx(bead));
  anim.push((t, w) => {
    const b = w.ball;
    line.visible = bead.visible = b.z > 28 && b.y < 5;
    if (!line.visible) return;
    // 糸に近づくと、そこから光の輪が広がる
    if (t - LIGHT.wave > 2.4 && b.y < 3 && threads.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < 2.3)) { LIGHT.wave = t; LIGHT.wx = b.x; LIGHT.wz = b.z; }
    const age = t - LIGHT.wave, rad = age * 5;
    threads.forEach((q, i) => {
      const d = Math.hypot(q.x - LIGHT.wx, q.z - LIGHT.wz), k = Math.max(0, 1 - Math.abs(d - rad) / 1.3) * Math.max(0, 1 - age / 2.4) + LIGHT.stay * 0.5;
      line.setColorAt(i, c.setRGB(0.01 + k * 0.2, 0.08 + k * 0.85, 0.07 + k * 0.7));
      for (let n = 0; n < 4; n++) bead.setColorAt(i * 4 + n, c.setRGB(0.03 + k * 0.9, 0.3 + k * 1.3, 0.25 + k * 1.1));
    });
    line.instanceColor.needsUpdate = bead.instanceColor.needsUpdate = true;
  });
  const moon = fx(new THREE.Mesh(mergeGeometries([put(new THREE.CylinderGeometry(0.25, 1.5, 9, 16, 1, true), [34.6, 4.5, 45.4], [-0.2, 0, -0.25])]), glow('#9ce8ff', { opacity: 0 })));
  const pool = fx(new THREE.Mesh(new THREE.PlaneGeometry(4, 4), glow('#8cd8ff', { map: T('spot'), opacity: 0 }))); pool.rotation.x = -Math.PI / 2; pool.position.set(33.6, 0.86, 45.8); g.add(moon, pool);
  anim.push(() => { moon.material.opacity = LIGHT.dark * 0.045; pool.material.opacity = LIGHT.dark * 0.28; moon.visible = pool.visible = LIGHT.dark > 0.02; });
  // 黒い水鏡
  const lake = fx(new THREE.Mesh(new THREE.PlaneGeometry(38, 24), new THREE.MeshBasicMaterial({ color: '#02101c', alphaMap: T('soft'), transparent: true, opacity: 0.3, depthWrite: false, fog: false })));
  lake.rotation.x = -Math.PI / 2; lake.position.set(42, 0.22, 55.3); g.add(lake);
  const rings = [0, 1, 2, 3].map(() => { const m = fx(new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 56), glow('#6cf0e0'))); m.rotation.x = -Math.PI / 2; g.add(m); return m; });
  anim.push((t, w) => {
    const boat = world.movers.find((m) => m.skin === 'boat');
    lake.visible = w.ball.z > 40;
    rings.forEach((m, i) => { const k = (t * 0.45 + i / 4) % 1; m.visible = lake.visible; m.position.set(boat.px, 0.25, boat.pz - (boat.going ? k * 2 * (boat.s ? -1 : 1) : 0)); m.scale.setScalar(1.4 + k * 2.6); m.material.opacity = (1 - k) * 0.35 * LIGHT.dark; });
  });
}

// ---- 温泉。道から左右へ、段になって流れ落ちる ----
function onsen(g, anim, r) {
  const spine = [[38.6, -0.2, 62.6], [40.4, 0, 63.4], ...P.step.slice(1), [59, 0, 66], [61, 0, 66.2]];
  const line = along(spine.map(([x, y, z]) => [x, y, z, 2]), 0.42);
  const RIM = ['#fffaf0', '#48b8ff', '#ff9a3c', '#fffaf0', '#48b8ff'], POOL = ['#bff4ff', '#58d0f0', '#8ce4f4', '#2ca8e0', '#1c7cc0'];
  const water = [], walls = [], rims = [], falls = [], steam = [];
  const ripple = repeat('foam', 1, 1);
  for (let lv = 0; lv < 5; lv++) {
    const y = -0.28 - lv * 0.72, width = 2.7 + lv * 1.2, sides = [[], []];
    for (const s of [0, 1]) {
      let len = 0;
      const out = s ? -1 : 1, n = line.length;
      for (let i = 0; i < n; i++) {
        const [x, , z, , nx, nz] = line[i]; len += 0.42;
        const end = Math.min(1, Math.min(i + 0.6, n - i - 0.4) * 0.42 / width), taper = Math.sqrt(1 - (1 - end) ** 2);
        const lobe = Math.sqrt(Math.abs(Math.sin(len * (0.95 - lv * 0.09) + lv * 1.7 + s * 2))) * (0.75 + lv * 0.12) + 0.25 * Math.sin(len * 0.37 + lv + s);
        const d = (width + lobe - 0.5) * taper;
        sides[s].push([x + nx * out * d, z + nz * out * d, x, z]);
      }
    }
    for (const s of [0, 1]) {
      const e = sides[s], wp = [], wc = [], vp = [], vc = [], vu = [], A = lin(POOL[lv]), B = A.clone().lerp(lin('#ffffff'), 0.55), top = lin(RIM[lv]), low = top.clone().lerp(lin(lv % 2 ? '#d88848' : '#c8d8e8'), 0.55).multiplyScalar(0.75);
      for (let i = 0; i + 1 < e.length; i++) {
        const [x, z, cx, cz] = e[i], [x2, z2, cx2, cz2] = e[i + 1];
        // 水は道の下から縁まで。縁の近くは浅くて明るい
        const mx = mix(cx, x, 0.66), mz = mix(cz, z, 0.66), mx2 = mix(cx2, x2, 0.66), mz2 = mix(cz2, z2, 0.66);
        for (const [a, b, c] of [[[cx, cz, A], [mx, mz, A], [cx2, cz2, A]], [[mx, mz, A], [mx2, mz2, A], [cx2, cz2, A]], [[mx, mz, A], [x, z, B], [mx2, mz2, A]], [[x, z, B], [x2, z2, B], [mx2, mz2, A]]]) for (const q of [a, b, c]) { wp.push(q[0], y, q[1]); wc.push(q[2].r, q[2].g, q[2].b); }
        const flute = (k) => 0.12 * Math.sin(k * 2.6) + 0.06, f = flute(i), f2 = flute(i + 1);
        const quad = [[x, y + 0.02, z, top, i * 0.3, 1], [x + (x - cx) * f * 0.1, y - 0.76, z + (z - cz) * f * 0.1, low, i * 0.3, 0], [x2, y + 0.02, z2, top, (i + 1) * 0.3, 1], [x2 + (x2 - cx2) * f2 * 0.1, y - 0.76, z2 + (z2 - cz2) * f2 * 0.1, low, (i + 1) * 0.3, 0]];
        for (const k of [0, 1, 2, 2, 1, 3]) { const q = quad[k]; vp.push(q[0], q[1], q[2]); vc.push(q[3].r, q[3].g, q[3].b); vu.push(q[4], q[5]); }
        if (i % 13 === 5 + lv && lv < 4) { const fall = new THREE.PlaneGeometry(0.6, 0.8); fall.rotateY(Math.atan2(x - cx, z - cz)); fall.translate(x + (x - cx) / Math.hypot(x - cx, z - cz) * 0.14, y - 0.34, z + (z - cz) / Math.hypot(x - cx, z - cz) * 0.14); falls.push(fall); steam.push([x, y - 0.6, z]); }
      }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
      wg.setAttribute('uv', new THREE.Float32BufferAttribute(wp.filter((_, i) => i % 3 !== 1).map((v) => v * 0.22), 2));
      wg.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: wp.length }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); water.push(wg);
      const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vg.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3)); vg.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); vg.computeVertexNormals(); walls.push(vg);
      const curve = new THREE.CatmullRomCurve3(e.map(([x, z]) => new THREE.Vector3(x, y + 0.03, z)));
      const tube = new THREE.TubeGeometry(curve, e.length * 2, 0.11, 5, false); tube.deleteAttribute('uv'); rims.push(tint(tube, RIM[lv]));
    }
  }
  const pool = new THREE.Mesh(mergeGeometries(water), std('hotwater', { vertexColors: true, side: THREE.DoubleSide, emissive: lin('#ffffff'), emissiveMap: ripple, emissiveIntensity: 0.3, map: ripple, roughness: 0.15, clearcoat: 1 }));
  pool.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * (0.2 + 0.45 * texture2D( emissiveMap, vEmissiveMapUv ).r * texture2D( emissiveMap, vEmissiveMapUv * 1.7 ).r);'); };
  g.add(pool);
  g.add(shade(new THREE.Mesh(mergeGeometries(walls), std('hotwall', { map: T('sinter'), vertexColors: true, roughness: 0.35, clearcoat: 0.7, side: THREE.DoubleSide, emissive: lin('#3c2c30'), emissiveIntensity: 0.6 }))));
  g.add(new THREE.Mesh(mergeGeometries(rims), std('hotrim', { vertexColors: true, roughness: 0.3, emissive: lin('#282828'), emissiveIntensity: 0.4 })));
  const foam = repeat('foam', 1, 1), cascade = fx(new THREE.Mesh(mergeGeometries(falls), glow('#d8f8ff', { map: foam, opacity: 0.75 }))); g.add(cascade);
  anim.push((t) => { ripple.offset.set(t * 0.03, t * 0.05); foam.offset.y = t * 0.9; });
  // 湯けむり
  const puffs = [];
  for (let i = 0; i < 30; i++) { const l = steam[(i * 7) % steam.length], m = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: T('spot'), color: '#e8f0ff', transparent: true, depthWrite: false, opacity: 0.2 }))); g.add(m); puffs.push([m, l[0], l[1], l[2], r()]); }
  anim.push((t, w) => { const show = w.ball.z > 45; for (const [m, x, y, z, k] of puffs) { const q = (t * 0.14 + k) % 1; m.visible = show; m.position.set(x + Math.sin(t * 0.5 + k * 9) * 0.3, y + 0.3 + q * 2.6, z); m.scale.setScalar(0.7 + q * 2); m.material.opacity = 0.2 * Math.sin(q * Math.PI); } });
}

// ---- 間欠泉と天の川 ----
function geyser(g, anim, r) {
  const T0 = P.geyser, cx = T0.x + T0.w / 2, cz = T0.z + T0.d / 2;
  const col = [], H0 = 13;
  for (const [rad, top, op, sp] of [[0.6, 1.25, 0.6, 3], [1.05, 1.08, 0.32, 2.2], [1.6, 0.9, 0.15, 1.4]]) {
    const map = repeat('foam', 3, 4), geo = new THREE.CylinderGeometry(rad * 0.55, rad, H0, 28, 1, true);
    const m = fx(new THREE.Mesh(geo, glow('#bff4ff', { map, opacity: op }))); m.position.set(cx, H0 / 2, cz); g.add(m); col.push([m, map, sp, op, top]);
  }
  const n = 1100, pos = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [r() * TAU, r(), r()]);
  const spray = points(Array.from(pos), null, 0.24, { color: '#d8fbff', opacity: 0.85 }); g.add(spray);
  const crown = Array.from({ length: 12 }, (_, i) => { const m = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: T('spot'), color: '#e0f8ff', transparent: true, depthWrite: false, opacity: 0 }))); g.add(m); return m; });
  anim.push((t, w) => {
    const near = smooth(1 - (Math.hypot(w.ball.x - cx, w.ball.z - cz) - 4) / 9), arr = spray.geometry.attributes.position.array, high = 4 + H0 * near;
    for (const [m, map, sp, op, top] of col) { map.offset.y = -t * sp; m.material.opacity = op * (0.35 + 0.65 * near); m.scale.y = high * top / H0; m.position.y = -0.1 + H0 / 2 * m.scale.y; }
    seed.forEach(([a, k, q], i) => { const u = (t * (0.3 + q * 0.3) + k) % 1, h = u * high * 1.2, d = 0.25 + q * 0.55 + smooth((u - 0.68) / 0.32) * 3 * q; arr[i * 3] = cx + Math.cos(a) * d; arr[i * 3 + 1] = h - smooth((u - 0.78) / 0.22) * 3.4 * q; arr[i * 3 + 2] = cz + Math.sin(a) * d; });
    spray.geometry.attributes.position.needsUpdate = true; spray.visible = w.ball.z > 55;
    crown.forEach((m, i) => { const q = (t * 0.25 + i / 12) % 1, a = i * 2.4; m.visible = spray.visible && near > 0.3; m.position.set(cx + Math.cos(a) * q * 2.4, high * 1.12 - q * q * 3.5, cz + Math.sin(a) * q * 2.4); m.scale.setScalar(1.2 + q * 2.6); m.material.opacity = 0.3 * Math.sin(q * Math.PI) * near; });
  });
  g.add(joined(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * TAU; return tint(put(orb(0.34, 10, 7), [cx + Math.cos(a) * 1.9, 0.05, cz + Math.sin(a) * 1.9], [0, a, 0], [1, 0.6 + (i % 3) * 0.25, 0.8]), i % 2 ? '#f4e4c8' : '#e8c898'); })));
  // 天の川。見上げた画面の左下から右上へ太い帯を渡し、黒い筋を通す
  const H = P.shelf, mid = new THREE.Vector3(H.x + 2, H.y, H.z + 3), eye = new THREE.Vector3(1, LOW.up, 1).normalize(), up = new THREE.Vector3().crossVectors(eye, RIGHT).normalize();
  const place = (a, b, depth) => mid.clone().addScaledVector(eye, -depth).addScaledVector(RIGHT, a).addScaledVector(up, b);
  // a, b は深さ 30 の画面の寸法。奥の星は同じだけ広げる
  const sky = { pos: [[], [], []], col: [[], [], []] };
  const star = (a, b, c, k, size) => { const d = 28 + r() * 8, s = (25 + d) / 55, p = place(a * s, b * s, d), q = lin(c); sky.pos[size].push(p.x, p.y, p.z); sky.col[size].push(q.r * k, q.g * k, q.b * k); };
  const band = (u) => 11 + u * 0.44 + Math.sin(u * 0.11) * 1.5;
  const gauss = () => (r() + r() + r() - 1.5) / 1.5;
  for (let i = 0; i < 17000; i++) {
    const u = (r() - 0.5) * 66, spread = gauss() * (r() < 0.3 ? 17 : 9), rift = Math.abs(spread - Math.sin(u * 0.23) * 1.6 - Math.sin(u * 0.71) * 0.6) < 0.9;
    if (rift && r() < 0.85) continue;
    const core = Math.exp(-spread * spread / 24);
    star(u, band(u) + spread, ['#ffffff', '#c0d0ff', '#ffe4c0', '#d8c0ff', '#a8e8ff'][Math.floor(r() * 5)], 0.3 + core * 0.55 + r() ** 5 * 2.4, r() < 0.04 ? 2 : r() < 0.3 ? 1 : 0);
  }
  for (let i = 0; i < 2600; i++) star((r() - 0.5) * 68, -6 + r() * 36, '#dfe8ff', 0.3 + r() ** 3 * 1.6, r() < 0.06 ? 2 : 0);
  const ways = sky.pos.map((p, i) => { const m = points(p, sky.col[i], [0.22, 0.42, 0.85][i], { opacity: 0 }); g.add(m); return m; });
  const big = points([[0, 1.5], [0.1, -1.6], [-1.1, 0.1], [0.95, 0.35], [0.4, -0.45]].flatMap(([a, b]) => place(a * 1.5 - 13, b * 1.5 + 18, 27).toArray()), null, 1.5, { color: '#f4fffc', opacity: 0 }); g.add(big);
  const haze = Array.from({ length: 84 }, (_, i) => {
    const u = -33 + (i % 42) * 1.6 + r() * 1.5, wide = i < 42, m = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: T('spot'), color: (wide ? ['#4c48c8', '#2c58b0', '#7048a8'] : ['#c8b8ff', '#ffd8b0', '#a8d0ff'])[Math.floor(r() * 3)], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
    m.position.copy(place(u * 1.1, (band(u) + gauss() * (wide ? 7 : 3)) * 1.1, 37)); m.scale.set((wide ? 11 : 5) + r() * 8, (wide ? 9 : 3.5) + r() * 5, 1); g.add(m); return [m, wide ? 0.26 : 0.2];
  });
  anim.push(() => { for (const m of [...ways, big]) { m.material.opacity = LIGHT.night; m.visible = LIGHT.night > 0.01; } for (const [m, k] of haze) { m.material.opacity = LIGHT.night * k; m.visible = big.visible; } });
}

// ---- 星の下の丘。眠る羊 ----
function shelf(g, anim, r) {
  const H = P.shelf, x1 = H.x + H.w, z1 = H.z + H.d;
  const under = [], tuft = [], sleepers = [[62, 64, 0.6], [68.4, 68.6, -2], [63, 68.8, 2.2], [68.8, 63.8, -0.8]];
  for (let x = H.x + 1.2; x < x1; x += 1.9) for (let z = H.z + 1.2; z < z1; z += 1.9) under.push([x, H.y - 2.6 - r() * 0.6, z, r() * 6, [1.7, 2.3 + r() * 0.5, 1.7], ['#6a7868', '#57685c', '#76806a'][Math.floor(r() * 3)]]);
  g.add(inst(lump(1, 3, 0.16), std('shelfrock', { map: T('rock'), bumpMap: T('rock'), bumpScale: 4, roughness: 0.8 }), under, false));
  const lip = [], fern = [], bloom = [], apron = [];
  for (let k = 0; k < 2 * (H.w + H.d); k += 0.55) {
    const [x, z, nx, nz] = k < H.w ? [H.x + k, H.z, 0, -1] : k < H.w + H.d ? [x1, H.z + k - H.w, 1, 0] : k < 2 * H.w + H.d ? [x1 - (k - H.w - H.d), z1, 0, 1] : [H.x, z1 - (k - 2 * H.w - H.d), -1, 0];
    // 間欠泉から降りる側は空けておく
    if (nx < 0 && Math.abs(z - 66) < 2.6) continue;
    const out = 0.1 + r() * 0.6;
    lip.push([x + nx * out, H.y - 0.25 - r() * 0.4, z + nz * out, r() * 6, [0.7 + r() * 0.5, 0.7 + r() * 0.4, 0.7 + r() * 0.5], r() < 0.5 ? '#4c8440' : '#8a9480']);
    const w = 0.75 + 0.55 * Math.abs(Math.sin(k * 1.7)) + r() * 0.3;
    apron.push([x + nx * w * 0.5, H.y - 0.42, z + nz * w * 0.5, r() * 6, [w, 0.34, w], ['#8cac58', '#7c9c50', '#9cb460'][Math.floor(r() * 3)]]);
    if (r() < 0.3) fern.push([x + nx * 0.8, H.y - 0.5, z + nz * 0.8, r() * 6, [0.7 + r() * 0.5, 0.7 + r() * 0.5, 0.7 + r() * 0.5]]);
  }
  for (let i = 0; i < 110; i++) { const x = H.x + r() * H.w, z = H.z + r() * H.d; if (Math.hypot(x - P.goal[0] - 1.5, z - P.goal[1] - 1.5) > 1.9) bloom.push([x, H.y + 0.08, z, 0, [1, 0.6, 1], r() < 0.6 ? '#e8f4ff' : '#ffe48a']); }
  g.add(inst(lump(1, 2, 0.14), std('apron', { map: T('grass'), roughness: 1 }), apron, false));
  g.add(inst(lump(0.62, 1, 0.2), std('lip', { map: T('rock'), roughness: 0.9 }), lip));
  g.add(inst(mergeGeometries([0, 1, 2, 3, 4].map((i) => put(frondGeo(1.2, 0.28, 0.7, '#245c3c', '#6cac68', 9), [0, 0, 0], [0, i / 5 * TAU, 0.35]))), vmat(), fern, false));
  g.add(inst(orb(0.07, 6, 4), std('bloom', { emissive: lin('#607880'), emissiveIntensity: 0.6, roughness: 0.6 }), bloom, false));
  for (let i = 0; i < 230; i++) { const x = H.x + r() * H.w, z = H.z + r() * H.d, edge = Math.min(x - H.x, x1 - x, z - H.z, z1 - z); if (edge > 0.7) continue; tuft.push([x, H.y, z, r() * 6, [1, 0.8 + r(), 1], r() < 0.5 ? '#c8c870' : '#8cac58']); }
  g.add(inst(mergeGeometries([0, 1, 2, 3, 4].map((i) => put(new THREE.ConeGeometry(0.03, 0.4, 4), [Math.sin(i * 1.3) * 0.1, 0.17, Math.cos(i * 2.1) * 0.1], [Math.cos(i * 1.3) * 0.5, 0, -Math.sin(i * 1.3) * 0.5]))), std('shelfblade', { roughness: 0.9 }), tuft, false));
  g.add(inst(sheepGeo(true), vmat(), sleepers.map(([x, z, a]) => [x, H.y, z, a, [0.9, 0.9, 0.9]])));
}

// build で作る場所ごとの組
let AREAS = null;

// 玉のまわりの淡い光。暗い所でだけ
function ballGlow(g, anim) {
  const m = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: T('spot'), color: '#7ce8d8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  m.scale.setScalar(3); m.renderOrder = -1; g.add(m);
  anim.push((t, w) => { const b = w.ball; m.position.set(b.x, b.y - 0.3, b.z); m.material.opacity = Math.max(LIGHT.dark, LIGHT.night * 0.7) * 0.6; });
}

export default {
  ground: -9, dust: [0.12, 0.3, '#fff0c0'], thick: 0.55, trim: null,
  floor: { main: ['#8fbc48', '#86b242'], lawn: ['#8cb854', '#80ac4c'], leaf: ['#8cc04c', '#78ac40'], bed: ['#f4e0b8', '#ecd4a4'] },
  mat: (name) => (M[name] || M.lawn)(),
  side: (name) => {
    const c = { lawn: '#8a6a44', root: '#5a4030', lime: '#34545a', terrace: '#c8946a' }[name] || '#6a5640';
    return std('side-' + name, { color: c, map: T(name === 'terrace' ? 'sinter' : name === 'lime' ? 'rock' : 'bark'), roughness: 0.8, side: THREE.DoubleSide, emissive: lin(name === 'lime' ? '#06282a' : '#000000') });
  },
  paint: paintSheet,
  rails(rails, kit) {
    const g = new THREE.Group(), wood = [], stone = [], o = new THREE.Object3D(), r = rng(31);
    for (const q of rails) {
      // 高い当たりは、泉の岩と湯けむりの柱が見た目を受け持つ
      if (q.e[1] > 0.7) continue;
      const c = new THREE.Vector3(...q.c), u = new THREE.Vector3(...q.u), h = q.e[1], len = q.e[0] * 2, n = Math.max(1, Math.round(len / 0.7));
      const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u.clone().normalize());
      if (c.y > 5 && !(c.x > 56 && c.z > 56)) {
        wood.push(tint(pole(0.07, 0.07, len + 0.1, 8).applyQuaternion(turn).translate(c.x, c.y + h - 0.08, c.z), '#a87c4c'));
        for (let i = 0; i <= n; i++) { const p = c.clone().addScaledVector(u.clone().normalize(), -len / 2 + len * i / n); wood.push(tint(put(pole(0.07, 0.09, h * 2 + 0.15, 7), [p.x, p.y, p.z]), '#8a603c')); }
      } else if (c.y < 5) for (let i = 0; i <= n * 2; i++) { const p = c.clone().addScaledVector(u.clone().normalize(), -len / 2 + len * i / (n * 2)); stone.push([p.x, p.y - h * 0.3, p.z, r() * 6, [0.8 + r() * 0.3, h * 2.4 + r() * 0.3, 0.8]]); }
    }
    if (wood.length) g.add(joined(wood));
    if (stone.length) g.add(inst(orb(0.26, 9, 7), std('edgestone', { map: T('rock'), color: '#8ab4ac', roughness: 0.35, clearcoat: 0.6 }), stone));
    return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), a = kit.anim;
    if (m.skin === 'sheep') {
      const s = shade(new THREE.Mesh(sheepGeo(false), vmat())); s.scale.setScalar(1.15); g.add(s);
      let px = m.px, pz = m.pz, yaw = 0.8;
      a.push((t) => { const dx = m.px - px, dz = m.pz - pz; px = m.px; pz = m.pz; const v = Math.hypot(dx, dz); if (v > 0.003) yaw = Math.atan2(dx, dz); g.position.set(m.px, m.py - 0.05 + (v > 0.003 ? Math.abs(Math.sin(t * 11)) * 0.07 : 0), m.pz); s.rotation.y = yaw; });
    } else if (m.skin === 'curl') {
      // 渦巻きの若葉。ほどけると葉を広げて道の下へ
      const pts = [];
      for (let i = 0; i <= 60; i++) { const k = i / 60; if (k < 0.45) pts.push(new THREE.Vector3(0, k * 2.2, 0)); else { const q = (k - 0.45) / 0.55, th = q * TAU * 1.7, rad = 0.52 * (1 - q * 0.75); pts.push(new THREE.Vector3(0, 0.99 + Math.sin(th) * rad, 0.52 - Math.cos(th) * rad)); } }
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.2, 9);
      const list = [tint(tube, '#86b83c')];
      pts.forEach((p, i) => { if (i % 3 === 0 && i > 8) list.push(tint(put(orb(0.09, 7, 5), [p.x, p.y, p.z]), '#c89a48')); });
      for (const x of [-0.45, 0.45]) list.push(tint(put(pole(0.07, 0.1, 1.2), [x, 0.5, 0], [0, 0, -x * 0.5]), '#6a9a34'));
      for (const l of list) l.deleteAttribute('uv');
      const s = joined(list); g.add(s);
      const leaves = [-1, 1].map((q) => { const l = shade(new THREE.Mesh(frondGeo(1.6, 0.4, 0.5), vmat())); l.rotation.y = q * Math.PI / 2; l.position.y = 0.1; g.add(l); return l; });
      a.push((t, w) => { const o = w.st?.open || 0; g.position.set(m.px, m.py, m.pz); g.rotation.y = Math.PI / 2; s.scale.set(1, 1 - 0.3 * smooth(o), 1); leaves.forEach((l) => l.scale.setScalar(0.4 + 0.6 * smooth(o))); });
    } else if (m.type === 'seesaw') {
      const o = new THREE.Group(), rib = [tint(put(pole(0.09, 0.14, m.len * 2, 9), [0, -0.12, 0], [0, 0, Math.PI / 2]), '#7a5a30')];
      const n = 16;
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const x = -m.len + (i + 0.5) * m.len * 2 / n, leaf = orb(1, 12, 6); put(leaf, [x + 0.05, -0.07 - (i % 2) * 0.012, s * m.hw * 0.5], [0, -s * 0.22, 0], [m.len / n * 0.95, 0.055, m.hw * 0.55]);
        rib.push(tint(leaf, i % 2 ? '#5ca838' : '#86c448'));
      }
      for (const r of rib) r.deleteAttribute('uv');
      o.add(joined(rib)); g.add(o); g.position.set(m.x, m.y, m.z); a.push(() => { o.rotation.z = m.a; });
    } else if (m.skin === 'stalag') {
      const s = shade(new THREE.Mesh(new THREE.LatheGeometry([[0.4, 0], [0.3, 0.2], [0.22, 0.34], [0.2, 0.6], [0.1, 0.78], [0.01, 0.9]].map(([x, y]) => new THREE.Vector2(x, y)), 18), std('bumpstone', { map: T('rock'), color: '#a8e0d4', roughness: 0.2, clearcoat: 1, emissive: lin('#1c8a78'), emissiveIntensity: 0.55 })));
      s.position.set(m.x, m.y - 0.05, m.z); g.add(s);
      a.push((t, w) => { const q = w.t - (m.hit || -9); s.scale.set(1 + Math.max(0, 0.3 - q) * 0.8, 1 - Math.max(0, 0.3 - q) * 0.5, 1 + Math.max(0, 0.3 - q) * 0.8); });
    } else if (m.skin === 'boat') {
      const hull = [];
      for (const s of [-1, 1]) {
        hull.push(tint(put(new THREE.BoxGeometry(0.16, 0.5, m.hd * 2), [s * (m.hw - 0.02), 0.16, 0]), '#a8683c'), tint(put(pole(0.11, 0.11, m.hd * 2 + 0.1, 8), [s * (m.hw + 0.02), 0.44, 0], [Math.PI / 2, 0, 0]), '#e8c890'));
        for (const z of [-m.hd, m.hd]) hull.push(tint(put(pole(0.09, 0.11, 0.8), [s * (m.hw - 0.02), 0.34, z]), '#7a4a2c'), tint(put(orb(0.12, 8, 6), [s * (m.hw - 0.02), 0.78, z]), '#e8c890'));
      }
      for (let i = 0; i < 7; i++) hull.push(tint(put(new THREE.BoxGeometry(0.29, 0.12, m.hd * 2), [-m.hw + 0.15 + i * 0.3, -0.06, 0]), i % 2 ? '#b87844' : '#a06434'));
      hull.push(tint(put(new THREE.SphereGeometry(1, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), [0, -0.1, 0], null, [m.hw + 0.05, 0.5, m.hd + 0.25]), '#6a3c28'));
      g.add(joined(hull, std('boatwood', { map: T('bark'), vertexColors: true, roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide })));
      const lamp = new THREE.MeshBasicMaterial({ color: '#ffd890', fog: false });
      for (const sx of [-1, 1]) {
        const l = fx(new THREE.Mesh(orb(0.13, 10, 8), lamp)); l.position.set(sx * (m.hw - 0.02), 0.9, m.hd); g.add(l);
        const h = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: T('spot'), color: '#ffb050', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); h.position.copy(l.position); h.scale.setScalar(1.1); g.add(h);
        a.push(() => { h.material.opacity = 0.15 + 0.35 * LIGHT.dark; });
      }
      const gates = { n: -1, s: 1 };
      for (const k in gates) { const s = shade(new THREE.Mesh(new THREE.BoxGeometry(m.hw * 2 - 0.2, m.wall, 0.09), std('gate', { color: '#d8a060', roughness: 0.5 }))); g.add(s); let y = 1; a.push(() => { y += ((m.open.includes(k) ? 0 : 1) - y) * 0.15; s.position.set(0, m.wall / 2 - (1 - y) * m.wall * 0.96, gates[k] * (m.hd - 0.05)); }); }
      a.push((t) => { g.position.set(m.px, m.py, m.pz); });
    } else if (m.skin === 'vent') {
      const ring = joined([tint(put(new THREE.TorusGeometry(m.r, 0.12, 8, 30), [0, 0.04, 0], [Math.PI / 2, 0, 0]), '#fff0d0'), tint(put(new THREE.CircleGeometry(m.r, 30), [0, 0.015, 0], [-Math.PI / 2, 0, 0]), '#38d0e0')]); g.add(ring);
      const puff = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: T('spot'), color: '#e8fbff', transparent: true, depthWrite: false }))); g.add(puff); g.position.set(m.x, m.y, m.z);
      a.push((t) => { const q = (t * 0.7) % 1; puff.position.y = 0.2 + q * 1.2; puff.scale.setScalar(0.4 + q * 1.3); puff.material.opacity = 0.5 * (1 - q); });
    } else return null;
    return g;
  },
  float: () => new THREE.Group(),
  check(c, i, kit) {
    const g = new THREE.Group(), at = c.at || [c.x + c.w / 2, c.z + c.d / 2];
    const y = [...kit.lv.cells.values()].find((q) => q.x === Math.floor(at[0]) && q.z === Math.floor(at[1]))?.h[0]
      ?? rowAt([P.hill, P.fern, P.cave, P.step].flat(), at[0], at[1])[1];
    const mat = glow('#8ffce0', { opacity: 0.1, map: T('spot') }), m = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), mat));
    m.rotation.x = -Math.PI / 2; m.position.set(at[0], y + 0.07, at[1]); g.add(m);
    kit.anim.push((t, w) => { mat.opacity = w.checkIndex >= i ? 0.55 : 0.1; });
    return g;
  },
  goal(G, kit) {
    const g = new THREE.Group(), stones = [], lamps = [], x = G.x + G.w / 2, z = G.z + G.d / 2, y = P.shelf.y;
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; stones.push(tint(put(orb(0.2, 9, 7), [x + Math.cos(a) * 1.45, y + 0.04, z + Math.sin(a) * 1.45], [0, a, 0], [1, 0.6, 0.8]), i % 2 ? '#d8d4c8' : '#b8bcc0')); if (i % 2 === 0) lamps.push(put(orb(0.075, 8, 6), [x + Math.cos(a) * 1.45, y + 0.24, z + Math.sin(a) * 1.45])); }
    g.add(joined(stones)); g.add(fx(new THREE.Mesh(mergeGeometries(lamps), new THREE.MeshBasicMaterial({ color: '#8ffce0', fog: false }))));
    const pool = fx(new THREE.Mesh(new THREE.PlaneGeometry(4, 4), glow('#6cf4d8', { map: T('spot'), opacity: 0.35 }))); pool.rotation.x = -Math.PI / 2; pool.position.set(x, y + 0.03, z); g.add(pool);
    kit.anim.push((t, w) => { pool.material.opacity = w.done ? 0.8 : 0.3 + Math.sin(t * 2) * 0.08; });
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#31407a'); q.addColorStop(0.35, '#8a6a9c'); q.addColorStop(0.65, '#e8907a'); q.addColorStop(1, '#ffc87a'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const r = rng(77);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = H * (0.08 + r() * 0.5), w = W * (0.08 + r() * 0.2), c = g.createRadialGradient(0, 0, 0, 0, 0, w); c.addColorStop(0, 'rgba(255,200,160,.35)'); c.addColorStop(1, 'rgba(255,200,160,0)'); g.save(); g.translate(x, y); g.scale(1, 0.14); g.fillStyle = c; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill(); g.restore(); }
  },
  build(kit) {
    const r = rng(41), a = kit.anim;
    Object.assign(LIGHT, { low: 0, dark: 0, night: 0, eyes: 0, stay: 0, wave: -9, at: 0 });
    // 場所ごとに分けておき、画面に入らない場所は描かない
    const area = () => { const g = new THREE.Group(); kit.base.add(g); return g; };
    const g = { hills: area(), forest: area(), spring: area(), cave: area(), onsen: area(), sky: area(), shelf: area() };
    hills(g.hills, a, r); forest(g.forest, a, r, kit.world); spring(g.spring, a, r); cave(g.cave, a, r, kit.world); onsen(g.onsen, a, r); geyser(g.sky, a, r); shelf(g.shelf, a, r); ballGlow(kit.base, a);
    AREAS = g;
  },
  mood(t, w, env) {
    const b = w.ball, dt = clamp(w.t - LIGHT.at, 0, 20), cut = w.t < 0.3 || w.t < LIGHT.at;
    LIGHT.at = w.t;
    const toward = (v, to, rate) => (cut ? to : v + (to - v) * (1 - Math.exp(-rate * dt)));
    // 間欠泉に乗って昇ると、洞くつの光から本物の夜空へ
    const up = smooth((b.y - 1.5) / 5) * (b.x > 55 && b.z > 58 ? 1 : 0);
    LIGHT.dark = toward(LIGHT.dark, caveDark(b) * (1 - up), 1.6);
    LIGHT.night = toward(LIGHT.night, up, 1.8);
    LIGHT.eyes = toward(LIGHT.eyes, b.y < 4 && b.z > 36 && LIGHT.night < 0.3 ? 1 : 0, 0.55);
    const still = b.z > 41 && b.z < 49 && Math.hypot(b.vx, b.vz) < 0.7;
    LIGHT.stay = clamp(LIGHT.stay + (still ? dt / 4 : -dt / 1.5) - (still && LIGHT.stay === 0 ? dt / 8 : 0));
    const d = LIGHT.dark, n = LIGHT.night, sun = Math.max(d, n), out = smooth((b.z - 50) / 10);
    env.scene.backgroundIntensity = (1 - 0.997 * d - 0.992 * n * (1 - d)) * (1 - 0.94 * out);
    env.rim.intensity = mix(1.5, 2.6, sun); env.rim.color.set('#31407a').lerp(C('#70f0e0'), d).lerp(C('#a8b8ff'), n);
    env.scene.environmentIntensity = 0.55 * (1 - 0.72 * sun);
    env.sun.intensity = 2.5 * (1 - 0.9 * d - 0.72 * n * (1 - d)); env.sun.color.set('#ffd2a0').lerp(C('#8aa8ff'), sun);
    env.fill.intensity = 0.35 + 0.15 * sun; env.fill.color.set('#8a90d0').lerp(C('#3ac8c0'), d).lerp(C('#6878d0'), n); env.fill.groundColor.set('#6a5040').lerp(C('#04141a'), sun);
    env.haze.color.set('#e89c82').lerp(C('#02080c'), d).lerp(C('#0c1030'), n);
    // 森では緑、泉では青いもや
    if (d < 0.99 && n < 0.99) env.haze.color.lerp(C('#3c6a50'), smooth((b.x - 17) / 8) * (1 - smooth((b.z - 25) / 6)) * 0.8).lerp(C('#2a7898'), smooth((b.z - 25) / 6) * (1 - d) * 0.9 * (b.z < 45 ? 1 : 0));
    env.haze.color.lerp(C('#0a1228'), out * (1 - n)); env.haze.near = 16; env.haze.far = 52;
    env.bloom.strength = 0.42 + 0.32 * sun;
    // 洞くつと、星空へ昇るときは、視点を下げて見上げる。向きは変えないので操作はそのまま
    LIGHT.low = toward(LIGHT.low, b.z > 37.5 && b.z < 60.5 && b.y < 3 && n < 0.3 ? 1 : 0, 1.3);
    const cam = env.camera, far = cam.position.length(), k = n * smooth((b.y - 2) / 5), low = smooth(LIGHT.low), e = Math.max(low, k);
    cam.position.set(1, mix(0.98, LOW.up, e), 1).setLength(far);
    cam.fov = 30 + 12 * e; cam.updateProjectionMatrix(); cam.lookAt(0, mix(4.2 * low, 6 * k, k), 0);
    if (AREAS) {
      // 入口の絵は遠くから全部を見る
      const all = far > 48, A = AREAS;
      A.hills.visible = all || (b.z < 27 && b.x < 29.5);
      A.forest.visible = all || b.z < 36;
      A.spring.visible = all || (b.z > 11 && b.z < 46 && low < 0.6);
      A.cave.visible = all || (b.z > 27 && LIGHT.night < 0.55);
      if (!A.water) env.scene.traverse((o) => { if (o.material?.uniforms?.shore) A.water = o; });
      if (A.water) A.water.visible = A.spring.visible;
      A.onsen.visible = all || b.z > 57 || (b.z > 43 && low < 0.5);
      A.sky.visible = A.shelf.visible = all || b.z > 52;
    }
  },
};
