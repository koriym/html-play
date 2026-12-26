import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = (h) => new THREE.Color(h);
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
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
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const BALL = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const CYL = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const CONE = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });
const solid = (list, mat = paint, cast = true) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const O = new THREE.Object3D();
function instanced(geo, mat, list, cast = false) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((s, i) => {
    O.position.set(s.x, s.y, s.z); O.rotation.set(s.rx || 0, s.yaw || 0, s.rz || 0); O.scale.setScalar(s.s || 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix);
    if (s.c) im.setColorAt(i, lin(s.c));
  });
  im.castShadow = cast; im.receiveShadow = true; return im;
}

// ── 子ども(赤帽と白帽) ──────────────
const RED = '#e03a2e', WHITE = '#fbfaf4', SKIN = '#f3c9a0';
const HEAD = (r) => new THREE.SphereGeometry(r, 8, 6);
const DOT = (r) => new THREE.OctahedronGeometry(r, 0);
// kind: 'face'(近く。笑った口と帽子のゴム) / 'lite'(遠く。目と脚を省く)
const flat = (g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
const bodyGeo = (kind) => {
  if (kind === 'lite') return mergeGeometries([
    piece(CYL(0.13, 0.17, 0.34, 4), '#fbfbf6', 0, 0.45, 0), piece(CYL(0.15, 0.13, 0.28, 4), '#2c3f6b', 0, 0.15, 0),
    piece(new THREE.SphereGeometry(0.155, 6, 4), SKIN, 0, 0.77, 0),
  ]);
  const l = [
    piece(CYL(0.13, 0.17, 0.34, 6), '#fbfbf6', 0, 0.45, 0), piece(CYL(0.165, 0.15, 0.12, 6), '#2c3f6b', 0, 0.23, 0),
    piece(CYL(0.05, 0.05, 0.2, 4), SKIN, -0.08, 0.1, 0), piece(CYL(0.05, 0.05, 0.2, 4), SKIN, 0.08, 0.1, 0),
    piece(HEAD(0.155), SKIN, 0, 0.77, 0),
  ];
  const eye = kind === 'face' ? 0.032 : 0.025;
  l.push(piece(DOT(eye), '#2a1c18', -0.055, 0.785, 0.145), piece(DOT(eye), '#2a1c18', 0.055, 0.785, 0.145));
  if (kind === 'face') l.push(
    piece(new THREE.CircleGeometry(0.055, 6, Math.PI, Math.PI), '#b02a24', 0, 0.74, 0.158),
    piece(new THREE.CircleGeometry(0.026, 6), '#f58f86', -0.098, 0.735, 0.128, { r: [0, -0.6, 0] }), piece(new THREE.CircleGeometry(0.026, 6), '#f58f86', 0.098, 0.735, 0.128, { r: [0, 0.6, 0] }),
    piece(new THREE.TorusGeometry(0.168, 0.008, 3, 10, Math.PI).rotateZ(Math.PI).rotateX(-0.72), '#3a3036', 0, 0.8, 0));
  return mergeGeometries(l);
};
const capGeo = (kind) => {
  const dome = new THREE.SphereGeometry(0.168, kind === 'lite' ? 6 : 8, kind === 'lite' ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2), brim = CYL(0.1, 0.1, 0.02, kind === 'lite' ? 3 : 6);
  brim.translate(0, 0, 0.14);
  return mergeGeometries([dome, brim].map(flat)).translate(0, kind === 'face' ? 0.845 : 0.83, 0);
};
const armGeo = (kind) => mergeGeometries([piece(CYL(0.04, 0.035, 0.34, kind === 'lite' ? 3 : 4), SKIN, 0, 0.17, 0), piece(DOT(0.06), SKIN, 0, 0.35, 0)]);
const capMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
// pose: stand(手を下ろす) / up(上げる) / pull(綱を引く) / run(走る) / banzai(そろって万歳)
function kids(group, anim, list, kind) {
  if (!list.length) return;
  const n = list.length;
  const body = new THREE.InstancedMesh(bodyGeo(kind), paint, n), cap = new THREE.InstancedMesh(capGeo(kind), capMat, n), arm = new THREE.InstancedMesh(armGeo(kind), paint, n * 2);
  list.forEach((k, i) => cap.setColorAt(i, lin(k.cap ? RED : WHITE)));
  const base = new THREE.Object3D(), part = new THREE.Object3D(), M = new THREE.Matrix4();
  base.rotation.order = 'YXZ';
  const place = (t) => {
    list.forEach((k, i) => {
      const q = k.move ? k.move(t) : k, ph = k.ph || 0;
      const hop = k.pose === 'run' ? Math.abs(Math.sin(t * 9 + ph)) * 0.09 : Math.max(0, Math.sin(t * (k.pose === 'up' ? 6 : 3.4) + ph)) * 0.05;
      const lean = k.pose === 'pull' ? -0.52 + Math.sin(t * 1.5 + ph * 0.2) * 0.12 : k.pose === 'run' ? 0.2 : 0;
      base.position.set(q.x, q.y + hop, q.z); base.rotation.set(lean, q.yaw || 0, 0); base.scale.setScalar(k.s || 1); base.updateMatrix();
      body.setMatrixAt(i, base.matrix); cap.setMatrixAt(i, base.matrix);
      for (const s of [-1, 1]) {
        let rx = 0, rz = s * 2.75;
        if (k.pose === 'up') rz = s * (0.3 + Math.sin(t * 6 + ph + s) * 0.12);
        else if (k.pose === 'pull') { rx = 1.75; rz = s * -0.15; }
        else if (k.pose === 'run') { rx = Math.PI + Math.sin(t * 9 + ph) * s * 0.9; rz = 0; }
        else if (k.pose === 'banzai') rz = s * (0.34 + Math.sin(t * 5) * 0.12);
        else if (k.pose === 'cheer') rz = s * (0.6 + Math.sin(t * 7 + ph) * 0.5);
        part.position.set(s * 0.15, 0.58, 0); part.rotation.set(rx, 0, -rz); part.updateMatrix();
        M.multiplyMatrices(base.matrix, part.matrix); arm.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), M);
      }
    });
    body.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = arm.instanceMatrix.needsUpdate = true;
  };
  place(0);
  for (const m of [body, cap, arm]) { m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.castShadow = false; m.receiveShadow = true; group.add(m); }
  anim.push((t) => place(t));
}

// ── 地面 ─────────────────────────────
const G = { all: [], h: null };
const TX0 = -40, TZ0 = -40, TW = 160, TD = 135, STEP = 1.45;
const inHands = (x, z) => x > 28 && x < 54 && z > 35.5 && z < 45;
function gather(lv) {
  G.all = [];
  for (const c of lv.cells.values()) G.all.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 3) G.all.push(s.pts[i]);
}
function height(x, z) {
  let a = 0, b = 0, low = 1e9;
  for (const p of G.all) {
    const d = (p[0] - x) ** 2 + (p[2] - z) ** 2, w = 1 / ((d + 7) * (d + 7));
    a += p[1] * w; b += w; if (d < 9 && p[1] < low) low = p[1];
  }
  let y = a / b - 1.3;
  if (low < 1e8) y = Math.min(y, low - (inHands(x, z) ? 1.55 : 1.05));
  return y;
}
const gy = (x, z) => {
  const nx = Math.ceil(TW / STEP), i = Math.max(0, Math.min(nx - 0.01, (x - TX0) / STEP)), j = Math.max(0, (z - TZ0) / STEP), a = Math.floor(i), b = Math.floor(j), f = i - a, e = j - b;
  const h = (p, q) => G.h[q * (nx + 1) + p] ?? 8;
  return f + e <= 1 ? h(a, b) + (h(a + 1, b) - h(a, b)) * f + (h(a, b + 1) - h(a, b)) * e : h(a + 1, b + 1) + (h(a, b + 1) - h(a + 1, b + 1)) * (1 - f) + (h(a + 1, b) - h(a + 1, b + 1)) * (1 - e);
};
const YARD = { x0: -8, x1: 80, z0: -8, z1: 56 };
// 朝の校庭のふちに立つ銀杏
const TREES = [[-6.6, -2.5], [-6.9, 4], [-6.5, 11.5], [-6.8, 19], [13, -6.6], [33, -6.4], [44, -6.6], [3, -7]];
function groundTex() {
  return canvasTex(2048, (g, n) => {
    const r = rng(17), X = (x) => (x - TX0) / TW * n, Z = (z) => (z - TZ0) / TD * n, k = n / TW;
    g.fillStyle = '#8fa563'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) { g.fillStyle = ['#849a58', '#9cb06c', '#a8a866', '#7c9452'][i % 4]; g.beginPath(); g.ellipse(r() * n, r() * n, 4 + r() * 14, 3 + r() * 8, r() * 3, 0, 7); g.fill(); }
    // 校庭の土
    g.fillStyle = '#bd9466'; g.beginPath(); g.roundRect(X(YARD.x0), Z(YARD.z0), (YARD.x1 - YARD.x0) * k, (YARD.z1 - YARD.z0) * n / TD, 90); g.fill();
    for (let i = 0; i < 9000; i++) { const x = X(YARD.x0 + r() * 88), z = Z(YARD.z0 + r() * 64); g.fillStyle = ['#b58c60', '#c49d6e', '#b38a5f', '#c29b6c'][i % 4]; g.fillRect(x, z, 2 + r() * 4, 2 + r() * 3); }
    // ほうきの筋。弧を何本もそろえて、掃いた向きが分かるようにする
    for (let i = 0; i < 420; i++) {
      const x = X(YARD.x0 + r() * 86), z = Z(YARD.z0 + r() * 62), R = (1.4 + r() * 1.8) * k, a = r() < 0.7 ? 0.5 + r() * 0.4 : 3.4 + r() * 0.5;
      g.strokeStyle = i % 3 ? 'rgba(112,76,44,.26)' : 'rgba(236,208,164,.4)'; g.lineWidth = 1.6;
      for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(x, z, R + j * 5, a + r() * 0.1, a + 0.8 + r() * 0.2); g.stroke(); }
    }
    // 掃き残しのむら
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(128,88,56,.1)' : 'rgba(226,194,148,.16)'; g.beginPath(); g.ellipse(X(YARD.x0 + r() * 86), Z(YARD.z0 + r() * 62), (0.5 + r() * 1.6) * k, (0.3 + r()) * k, r() * 3, 0, 7); g.fill(); }
    const oval = (d) => { g.beginPath(); g.roundRect(X(6 + d), Z(14 + d), (50 - d * 2) * k, (22 - d * 2) * n / TD, (10 - d) * k); };
    oval(0); g.fillStyle = '#b9744a'; g.fill();
    for (let i = 0; i < 5000; i++) { g.fillStyle = ['#ac683f', '#c68256', '#a35f3a'][i % 3]; const x = X(6 + r() * 50), z = Z(14 + r() * 22); if (g.isPointInPath(x, z)) g.fillRect(x, z, 4, 3); }
    oval(6.6); g.fillStyle = '#86a84e'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#769a44'; for (let x = 6; x < 56; x += 3.2) g.fillRect(X(x), Z(14), 1.6 * k, 22 * n / TD); g.restore();
    // 場ごとの土の色
    for (const [x, z, rr, c] of [[38, 7, 4.6, '#5f9a78'], [61, 24, 6.6, '#c98f62'], [3, 3, 7, '#c2a06c'], [8, 22, 3.2, '#d8b98a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Z(z), rr * k, rr * n / TD, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#f6f0e0'; g.lineWidth = 4; g.lineCap = 'round';
    for (const d of [0, 2.2, 4.4, 6.6]) { oval(d); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(X(-4 + i * 1.6), Z(-6)); g.lineTo(X(-4 + i * 1.6), Z(9)); g.stroke(); }
    for (const [x, z, rr] of [[38, 7, 5], [61, 24, 7], [26, 40, 6], [8, 22, 3.5]]) { g.beginPath(); g.ellipse(X(x), Z(z), rr * k, rr * n / TD, 0, 0, 7); g.stroke(); }
    // 大玉送りの人がきの影
    g.strokeStyle = 'rgba(96,56,60,.34)'; g.lineWidth = 6.4 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(32), Z(40)); g.lineTo(X(52), Z(40)); g.stroke();
    // 白線の粉のかすれ。線のまわりにこぼれ、踏まれて引きずる
    const chalk = (x, z, n, sx, sz) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,252,240,${0.12 + r() * 0.35})`; g.fillRect(X(x + (r() - 0.5) * sx), Z(z + (r() - 0.5) * sz), 1 + r() * 1.5, 1 + r()); } };
    for (let i = 0; i < 9; i++) chalk(-4 + i * 1.6, 1.5, 200, 0.7, 15);
    for (let i = 0; i < 50; i++) chalk(-6 + r() * 42, -5 + r() * 22, 30, 0.9, 0.4);
    for (let i = 0; i < 40; i++) { const x = X(-4 + r() * 38), z = Z(-5 + r() * 20); g.strokeStyle = 'rgba(255,250,236,.3)'; g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.moveTo(x, z); g.quadraticCurveTo(x + r() * 10, z + r() * 6 - 3, x + 10 + r() * 14, z + r() * 8 - 4); g.stroke(); }
    // 綱を引く足が土をけずった跡
    for (let i = 0; i < 420; i++) { const x = 19.5 + r() * 16, z = 9.5 + (i % 2 ? 1 : -1) * (1.3 + r() * 1.8), d = x < 27 ? -1 : 1; g.strokeStyle = i % 3 ? 'rgba(96,62,38,.34)' : 'rgba(228,198,154,.45)'; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x - d * (0.25 + r() * 0.6)), Z(z + (r() - 0.5) * 0.1)); g.stroke(); }
    // 走り回った足あとと、吹き寄せた銀杏の葉
    for (let i = 0; i < 420; i++) {
      let x = i < 140 ? -7 + r() * 40 : YARD.x0 + r() * 84, z = i < 140 ? -6 + r() * 22 : YARD.z0 + r() * 60; const d = r() * 6.3;
      for (let s = 0; s < 8; s++, x += Math.cos(d) * 0.55, z += Math.sin(d) * 0.55) { g.fillStyle = 'rgba(98,64,38,.36)'; g.beginPath(); g.ellipse(X(x - Math.sin(d) * 0.13 * (s % 2 ? 1 : -1)), Z(z + Math.cos(d) * 0.13 * (s % 2 ? 1 : -1)), 0.19 * k, 0.1 * k, d, 0, 7); g.fill(); }
    }
    // 木もれ日の影(校庭のふちの木の下)
    for (const [tx, tz] of TREES) for (let i = 0; i < 70; i++) { const a = r() * 6.3, q = Math.sqrt(r()) * 2.6; g.fillStyle = 'rgba(62,52,72,.17)'; g.beginPath(); g.ellipse(X(tx - 1.6 + Math.cos(a) * q * 1.5), Z(tz + 0.6 + Math.sin(a) * q), (0.25 + r() * 0.5) * k, (0.18 + r() * 0.35) * k, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 150; i++) {
      const cx = YARD.x0 + r() * 86, cz = YARD.z0 + r() * 62;
      for (let s = 0; s < 14; s++) { g.fillStyle = ['#e9b42c', '#f3cc48', '#d99a2a', '#c8702c'][s % 4]; g.beginPath(); g.ellipse(X(cx + (r() - 0.5) * 2.4), Z(cz + (r() - 0.5) * 1.2), 0.14 * k, 0.09 * k, r() * 3, 0, 7); g.fill(); }
    }
    // 町の通り
    g.strokeStyle = '#8b8a90'; g.lineWidth = 3.2 * k;
    for (const [a, b] of [[[-22, -40], [-22, 95]], [[-40, -22], [120, -22]], [[-40, 70], [120, 70]], [[94, -40], [94, 95]]]) { g.beginPath(); g.moveTo(X(a[0]), Z(a[1])); g.lineTo(X(b[0]), Z(b[1])); g.stroke(); }
  });
}
function terrain(group) {
  const nx = Math.ceil(TW / STEP), nz = Math.ceil(TD / STEP), pos = [], uv = [], idx = [];
  G.h = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = TX0 + i * STEP, z = TZ0 + j * STEP, y = height(x, z);
    G.h[j * (nx + 1) + i] = y; pos.push(x, y, z); uv.push((i * STEP) / TW, 1 - (j * STEP) / TD);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const t = groundTex(); t.anisotropy = 8;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); m.receiveShadow = true; group.add(m);
}

// ── 床の絵 ───────────────────────────
const TEX = {};
function draw(name, fn) { if (!TEX[name]) { const t = canvasTex(512, (g, s) => fn(g, s, rng(name.length * 71 + 3))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TEX[name] = t; } return TEX[name]; }
const grain = (g, s, r, base, dots, n = 2600) => { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 3.4, 0, 7); g.fill(); } };
const FLOORS = {
  soil: (g, s, r) => { grain(g, s, r, '#e3bd85', ['#d3a96f', '#efce98', '#c59a62'], 3200); g.strokeStyle = 'rgba(140,95,50,.18)'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(r() * s, r() * s, 26 + r() * 30, 0.3, 1.5); g.stroke(); } },
  // 走路。長さ方向の白線
  track: (g, s, r) => { grain(g, s, r, '#c4603c', ['#b35230', '#d2714a', '#a84a2a']); g.fillStyle = '#fbf3e6'; for (let i = 0; i < 5; i++) g.fillRect(0, s * (i / 5) + 46, s, 7); },
  // 綱。斜めによった束
  rope: (g, s) => { g.fillStyle = '#7d5a2e'; g.fillRect(0, 0, s, s); for (let i = -8; i < 16; i++) { const x = i * 64; const q = g.createLinearGradient(x, 0, x + 45, 45); q.addColorStop(0, '#96713c'); q.addColorStop(0.5, '#e6c784'); q.addColorStop(1, '#8d6834'); g.strokeStyle = q; g.lineWidth = 40; g.lineCap = 'round'; for (const y of [0, 171, 342]) { g.beginPath(); g.moveTo(x + y % 64, y + 12); g.lineTo(x + y % 64 + 120, y + 158); g.stroke(); } } },
  // 玉入れの敷物
  net: (g, s, r) => { grain(g, s, r, '#4f8f6a', ['#458261', '#5c9d77']); g.strokeStyle = '#f2e9c8'; g.lineWidth = 9; for (const q of [64, 192, 320, 448]) { g.beginPath(); g.arc(256, 256, q * 0.5, 0, 7); g.stroke(); } },
  // 重箱の底に敷いた笹と飯
  lacquer: (g, s, r) => { grain(g, s, r, '#8e1f18', ['#96241b', '#841a14'], 500); g.strokeStyle = '#d8a94a'; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(i * 128 + 64 + (j % 2) * 64, j * 128 + 64); for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 0.4); g.beginPath(); g.ellipse(0, -13, 6, 12, 0, 0, 7); g.stroke(); } g.restore(); } },
  vault: (g, s, r) => { grain(g, s, r, '#e9dcc0', ['#e0d1b2', '#f2e8d0'], 1800); g.strokeStyle = 'rgba(110,85,55,.3)'; g.lineWidth = 2; for (let i = 0; i < s; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); } g.fillStyle = '#c9402e'; g.fillRect(0, 232, s, 48); },
  mat: (g, s, r) => { grain(g, s, r, '#3f7fc4', ['#3a76b8', '#478bd0']); g.fillStyle = '#f4f6fa'; for (const y of [30, 286]) g.fillRect(0, y, s, 20); g.strokeStyle = '#2d5f98'; g.lineWidth = 10; g.strokeRect(0, 0, s, s); },
  palm: (g, s, r) => { grain(g, s, r, '#f0c49c', ['#e9b98f', '#f6cfa9'], 1200); },
};
const FLOOR_OF = { parlor: 'soil', march: 'soil', track: 'track', rope: 'rope', cloth: 'vault', fair: 'net', table: 'lacquer', bed: 'mat', hands: 'palm' };

// ── 道の見た目 ───────────────────────
// 手のひらの波。面の格子に手を並べて、面と一緒に動かす
function handsSheet(s, kit) {
  const o = new THREE.Group(), W = s.nu + 1, spots = [], r = rng(51);
  for (let j = 0, row = 0; j <= s.nv; j += 2, row++) for (let i = row % 2 ? 2 : 0; i <= s.nu; i += 3) spots.push({ team: (Math.floor(i / 3) + row) % 2, n: j * W + i, j, yaw: r() * 0.7 - 0.35 + (j < s.nv / 2 ? 0.5 : -0.5) - Math.PI / 2, s: 1.28 + r() * 0.22, ph: r() * 6 });
  const skin = '#ffc89c';
  // 手の形。開いた手 / 受ける手 / 指を広げた手 / 握りかけ
  const SHAPES = [{ curl: -0.25, fan: 0.1, len: 0.2, arm: 0.34 }, { curl: -0.85, fan: 0.06, len: 0.19, arm: 0.34 }, { curl: -0.1, fan: 0.34, len: 0.24, arm: 0.55 }, { curl: -1.35, fan: 0.04, len: 0.13, arm: 0.22 }];
  const hand = (sleeve, h) => {
    const l = [piece(new THREE.CircleGeometry(0.075, 8), '#f59a84', 0, 0.012, 0, { r: [-Math.PI / 2, 0, 0] }), piece(new THREE.SphereGeometry(0.17, 8, 5), skin, 0, -0.07, 0, { s: [1, 0.45, 1.05] })];
    for (let f = 0; f < 4; f++) {
      const g = CYL(0.032, 0.042, h.len, 3).translate(0, h.len / 2, 0).rotateX(Math.PI / 2 + h.curl);
      l.push(piece(g.rotateY((f - 1.5) * h.fan), skin, -0.12 + f * 0.08, -0.05, 0.13));
    }
    l.push(piece(CYL(0.036, 0.048, 0.17, 3), skin, 0.21, -0.05, 0.04, { r: [Math.PI / 2 + h.curl * 0.6, 0.95, 0] }));
    l.push(piece(CYL(0.05, 0.045, h.arm, 4), skin, 0, -0.09 - h.arm / 2, -0.06), piece(CYL(0.095, 0.075, 0.36, 6), sleeve, 0, -0.26 - h.arm, -0.07));
    return mergeGeometries(l);
  };
  for (const q of spots) Object.assign(q, { shape: Math.floor(r() * 4), tx: r() * 0.7 - 0.35, tz: r() * 0.9 - 0.45, up: r() * 0.34 - 0.2 });
  const ims = [];
  for (const team of [0, 1]) for (let k = 0; k < 4; k++) {
    const list = spots.filter((q) => q.team === team && q.shape === k);
    if (list.length) ims.push({ list, im: new THREE.InstancedMesh(hand(team ? '#fbfaf4' : '#e03a2e', SHAPES[k]), paint, list.length) });
  }
  const place = (t) => {
    for (const { im, list: hs } of ims) {
      hs.forEach((q, i) => {
        const p = s.pts[q.n], d = G.bp ? Math.hypot(p[0] - G.bp.x, p[2] - G.bp.z) : 9;
        // 大玉の下の手は、玉の丸みに沿って持ち上がる
        const hold = d < 1.5 ? (1 - d / 1.5) * 0.25 + d * d * 0.16 : 0;
        O.position.set(p[0], p[1] + 0.03 + q.up + hold * (G.big || 0) + Math.sin(t * 7 + q.ph) * 0.07, p[2]);
        O.rotation.set(q.tx, q.yaw, (q.j / s.nv - 0.5) * -0.6 + q.tz); O.scale.setScalar(q.s); O.updateMatrix(); im.setMatrixAt(i, O.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  };
  place(0); for (const { im } of ims) { im.receiveShadow = true; im.frustumCulled = false; o.add(im); } kit.anim.push((t) => place(t));
  // 手の下の子どもたち。大玉を待つ顔がこちら(+x)を向く
  const list = [];
  for (let i = 1; i < s.nu; i += 4) for (const j of [1, 4, 7]) {
    const p = s.pts[j * W + i + (j === 4 ? 1 : 0)];
    if (p) list.push({ x: p[0] + r() * 0.2 - 0.1, y: p[1] - 1.62, z: p[2] + r() * 0.2 - 0.1, yaw: 1.15 + r() * 0.8 - 0.4, cap: i % 2, pose: 'up', ph: r() * 6, s: 1.15 });
  }
  // 両わきで応援する子
  const wait = [];
  for (let i = 2; i <= s.nu; i += 4) for (const v of [-0.3, 1.3]) { const p = s.at(i / s.nu, v); wait.push({ x: p[0], y: p[1] - (p[2] > 40 ? 2.5 : 1.75), z: p[2], yaw: 1.0 + r() * 0.6 - 0.3, cap: p[0] > 41 ? 1 : 0, pose: 'cheer', ph: r() * 6, s: p[2] > 40 ? 1.2 : 1.35 }); }
  kids(o, kit.anim, list, 'face'); kids(o, kit.anim, wait, 'face');
  return o;
}
// 綱引き: より合わせた束の節と、両側で引く子
function ropeSheet(s, kit) {
  const o = new THREE.Group(), W = s.nu + 1, r = rng(52);
  gather(kit.lv);
  const top = new THREE.MeshStandardMaterial({ map: draw('rope', FLOORS.rope), roughness: 0.95, side: THREE.DoubleSide });
  const knot = new THREE.InstancedMesh(piece(new THREE.SphereGeometry(0.21, 6, 4), '#c9a362', 0, 0, 0, { s: [1.9, 0.8, 0.85] }), paint, W * 2);
  const place = () => {
    for (let i = 0; i < W; i++) for (const e of [0, 1]) { const p = s.pts[(e ? s.nv : 0) * W + i]; O.position.set(p[0], p[1] - 0.08, p[2]); O.rotation.set(0, e ? 0.65 : -0.65, 0); O.scale.setScalar(1); O.updateMatrix(); knot.setMatrixAt(i * 2 + e, O.matrix); }
    knot.instanceMatrix.needsUpdate = true;
  };
  place(); knot.frustumCulled = false; knot.castShadow = true; o.add(knot);
  const grid = [], uv = [], idx = [];
  for (let j = 0; j <= s.nv; j++) for (let i = 0; i <= s.nu; i++) { grid.push(...s.pts[j * W + i]); uv.push(i / s.nu * 4.5, j / s.nv * 0.66); }
  for (let j = 0; j < s.nv; j++) for (let i = 0; i < s.nu; i++) { const a = j * W + i, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(grid, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const skin = new THREE.Mesh(geo, top); skin.receiveShadow = true; skin.frustumCulled = false; o.add(skin);
  kit.anim.push(() => { const a = geo.attributes.position; for (let n = 0; n < s.pts.length; n++) a.setY(n, s.pts[n][1]); a.needsUpdate = true; geo.computeVertexNormals(); place(); });
  // 綱の両わきに、敵へ向かって腰を落として引く列
  const list = [], back = [];
  for (let x = 20.2; x < 34.4; x += 0.92) for (const side of [-1, 1]) for (const row of [0, 1]) {
    const team = x < 27 ? 0 : 1, px = x + row * 0.45, z = 9.5 + side * (1.62 + row * 0.85);
    (row ? back : list).push({ x: px, y: height(px, z) - 0.06, z, yaw: team ? -Math.PI / 2 - side * 0.12 : Math.PI / 2 + side * 0.12, cap: team, pose: 'pull', ph: team * 3 + row, s: row ? 1.35 : 1.6 });
  }
  kids(o, kit.anim, list, 'face'); kids(o, kit.anim, back, 'lite');
  // 引き手の綱
  const cords = [];
  for (const side of [-1, 1]) cords.push(piece(CYL(0.09, 0.09, 15.4, 6), '#c9a362', 27.2, height(27, 9.5 + side * 1.6) + 0.86, 9.5 + side * 1.55, { r: [0, 0, Math.PI / 2] }));
  o.add(solid(cords));
  return o;
}

// 走る子たち。走路の外側と内側を、玉と同じ向きに回る
function runners(s, group, anim) {
  const list = [], r = rng(61);
  for (let i = 0; i < 16; i++) {
    const v = i % 2 ? -0.16 : 1.16, u0 = r(), sp = 0.045 + r() * 0.02;
    list.push({ cap: i % 3 ? 1 : 0, pose: 'run', ph: r() * 6, s: 1.1, move: (t) => {
      const u = (u0 + t * sp) % 1, a = s.at(u, v), b = s.at(Math.min(1, u + 0.01), v), c = s.at(Math.max(0, u - 0.01), v), m = s.at(u, 0.5);
      return { x: a[0], y: m[1] - 0.05, z: a[2], yaw: Math.atan2(b[0] - c[0], b[2] - c[2]) };
    } });
  }
  kids(group, anim, list);
}

// ── 仕掛け ───────────────────────────
function marcher(m, kit) {
  const o = new THREE.Group(), inner = new THREE.Group(); o.add(inner);
  kids(inner, kit.anim, [{ x: 0, y: 0, z: 0, yaw: 0, cap: m.a[0] > 17 ? 0 : 1, pose: 'up', s: 1.25 }]);
  o.add(solid([piece(CYL(0.025, 0.025, 1.2, 5), '#8a6238', 0, 1.1, 0), piece(BOX(0.7, 0.36, 0.05), m.a[0] > 17 ? '#fbfaf4' : '#e03a2e', 0, 1.8, 0), piece(BALL(0.07, 0), '#ffd45a', 0, 2.05, 0)]));
  let last = m.pz;
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); if (Math.abs(m.pz - last) > 1e-4) inner.rotation.y = m.pz > last ? 0 : Math.PI; last = m.pz; });
  return o;
}
function lunch(m, kit) {
  const l = [], e = (x, y, z, rr = 0.035) => l.push(piece(BALL(rr, 0), '#241a18', x, y, z));
  if (m.skin === 'onigiri') {
    l.push(piece(CYL(0.36, 0.36, 0.34, 3), '#fdfbf3', 0, 0.36, 0, { r: [Math.PI / 2, 0, 0], s: [1.05, 1.1, 1] }), piece(BOX(0.34, 0.27, 0.38), '#1f3428', 0, 0.2, 0));
    e(-0.09, 0.44, 0.19); e(0.09, 0.44, 0.19);
  } else if (m.skin === 'tako') {
    l.push(piece(BALL(0.27, 2), '#e8483a', 0, 0.45, 0, { s: [1, 1.15, 1] }));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; l.push(piece(CYL(0.06, 0.085, 0.32, 6), '#d93a30', Math.cos(a) * 0.23, 0.13, Math.sin(a) * 0.23, { r: [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55] })); }
    e(0.09, 0.53, 0.24); e(0.23, 0.53, 0.11);
  } else {
    for (let i = 0; i < 4; i++) l.push(piece(CYL(0.31 - i * 0.075, 0.31 - i * 0.075, 0.55 + i * 0.012, 14), i % 2 ? '#ffe170' : '#f3b62c', 0, 0.3, 0, { r: [Math.PI / 2, 0, 0] }));
  }
  const o = solid(l, gloss);
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); o.rotation.y = Math.PI / 4 + Math.sin(t * 2 + m.px) * 0.12; });
  return o;
}
// 玉入れのかご。長い竿の上にのって上がる
function basket(m, kit) {
  const o = new THREE.Group(), l = [], h = m.hw;
  l.push(piece(CYL(h * 1.3, h * 1.3, 0.14, 20), '#b98a4a', 0, -0.08, 0));
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, x = Math.cos(a) * h * 1.25, z = Math.sin(a) * h * 1.25;
    if (Math.abs(Math.cos(a)) < 0.72) continue;
    l.push(piece(CYL(0.035, 0.035, 0.62, 5), '#d9a85c', x, 0.26, z));
  }
  for (const [a0, len] of [[-0.75, 1.5], [Math.PI - 0.75, 1.5]]) for (const y of [0.22, 0.52]) l.push(piece(new THREE.TorusGeometry(h * 1.25, 0.04, 5, 12, len), '#9c6e34', 0, y, 0, { r: [Math.PI / 2, 0, a0] }));
  o.add(solid(l));
  const pole = new THREE.Mesh(piece(CYL(0.13, 0.16, 1, 8), '#e9e2d0', 0, -0.5, 0), paint); pole.castShadow = true; o.add(pole);
  kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); pole.position.y = -0.14; pole.scale.y = Math.max(0.1, m.py - gy(m.px, m.pz)); });
  return o;
}
function board(m, kit) {
  const o = new THREE.Group(), l = [];
  l.push(piece(BOX(1.5, 0.1, 1.3), '#d8a35c', 0, 0.1, 0, { r: [0, 0, 0.14] }), piece(BOX(0.4, 0.16, 1.3), '#8a5a2e', 0.35, 0.05, 0));
  for (const z of [-0.45, 0, 0.45]) l.push(piece(BOX(1.3, 0.02, 0.14), '#d8352a', 0, 0.16, z, { r: [0, 0, 0.14] }));
  const plate = solid(l); o.add(plate);
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.8, 32), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffd45a'), emissiveIntensity: 1.4 })); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.02; o.add(mark);
  o.position.set(m.x, m.y, m.z);
  kit.anim.push((t, w) => { const a = w.t - m.hit; plate.rotation.z = m.hit && a < 0.9 ? Math.sin(a * 24) * Math.exp(-a * 5) * 0.5 : 0; mark.scale.setScalar(1 + Math.sin(t * 4) * 0.06); });
  return o;
}

// 重箱の仕切りは漆と金、ほかは白い杭と綱
function railsOf(rails) {
  const o = new THREE.Group(), lac = [], post = [];
  const q = new THREE.Quaternion(), M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
  for (const r of rails) {
    const [x, y, z] = r.c, len = r.e[0] * 2, hh = r.e[1];
    q.setFromRotationMatrix(M.makeBasis(v(r.u), v(r.v), v(r.w)));
    const eu = new THREE.Euler().setFromQuaternion(q), rot = [eu.x, eu.y, eu.z];
    if (Math.abs(y - 16.4) < 0.45 && x > 31 && x < 45) {
      lac.push(piece(BOX(len, hh * 2, 0.16), '#22100e', x, y, z, { r: rot }), piece(BOX(len, 0.07, 0.19), '#e2b04e', x + r.v[0] * hh, y + r.v[1] * hh, z + r.v[2] * hh, { r: rot }));
    } else {
      const n = Math.max(1, Math.round(len / 0.9));
      for (let i = 0; i <= n; i++) { const k = i / n - 0.5; post.push(piece(CYL(0.055, 0.065, hh * 2 + 0.1, 6), i % 2 ? '#fbf7ea' : '#d9483a', x + r.u[0] * k * len, y + r.u[1] * k * len, z + r.u[2] * k * len)); }
      for (const t of [0.75, -0.1]) post.push(piece(BOX(len, 0.05, 0.05), '#f1e6c6', x + r.v[0] * hh * t, y + r.v[1] * hh * t, z + r.v[2] * hh * t, { r: rot }));
    }
  }
  if (lac.length) o.add(solid(lac, gloss));
  if (post.length) o.add(solid(post));
  return o;
}

// ── まわりの景色 ─────────────────────
// 万国旗。色と形だけの架空の旗
const FLAG_COLORS = ['#e8463a', '#2f74c9', '#ffd23d', '#2fa56a', '#fbf8ee', '#8a57c2', '#f58a2e', '#25365e'];
function flagGeo(r) {
  const pick = () => FLAG_COLORS[Math.floor(r() * FLAG_COLORS.length)], a = pick(); let b = pick(); while (b === a) b = pick();
  const kind = Math.floor(r() * 4), l = [];
  const q = (w, h, c, x, y, z = 0) => l.push(piece(new THREE.PlaneGeometry(w, h), c, x, y, z));
  q(0.5, 0.34, a, 0.25, -0.17);
  if (kind === 0) q(0.5, 0.11, b, 0.25, -0.17, 0.004);
  else if (kind === 1) l.push(piece(new THREE.CircleGeometry(0.1, 10), b, 0.25, -0.17, 0.004));
  else if (kind === 2) q(0.17, 0.34, b, 0.085, -0.17, 0.004);
  else l.push(piece(new THREE.CircleGeometry(0.15, 3), b, 0.14, -0.17, 0.004));
  return mergeGeometries(l);
}
function flags(group, anim, lines, posts = true, s = 1) {
  const r = rng(71), kinds = Array.from({ length: 10 }, () => []), cord = [];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, emissive: new THREE.Color('#222222') });
  for (const [a, b] of lines) {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(len / (0.68 * s)), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), sag = len * 0.055;
    const at = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u];
    for (let i = 0; i < n; i++) { const p = at((i + 0.15) / n); kinds[Math.floor(r() * 10)].push({ x: p[0], y: p[1], z: p[2], yaw, s }); }
    for (let i = 0; i < 12; i++) cord.push(...at(i / 12), ...at((i + 1) / 12));
    for (const p of posts ? [a, b] : []) { const y0 = gy(p[0], p[2]); group.add(solid([piece(CYL(0.06, 0.09, p[1] - y0, 6), '#e9e2d0', p[0], (p[1] + y0) / 2, p[2]), piece(BALL(0.13, 1), '#ffd45a', p[0], p[1] + 0.1, p[2])], paint, false)); }
  }
  for (const list of kinds) if (list.length) group.add(instanced(flagGeo(r), mat, list));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cord, 3));
  group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#efe6d0' })));
  anim.push((t) => { mat.emissiveIntensity = 0.8 + Math.sin(t * 2) * 0.2; });
}

// 敷物の家族とテント
function crowd(group, anim) {
  const r = rng(81), l = [], fam = [];
  const spots = [];
  for (let x = -4; x < 78; x += 4.4) for (const z of [-5, 50]) spots.push([x + r() * 0.8, z + r(), z < 20]);
  for (let z = 6; z < 48; z += 4.4) for (const x of [-5, 76]) spots.push([x + r(), z + r() * 0.8, false]);
  for (const [x, z, back] of spots) {
    const y = gy(x, z) + 0.04, c = ['#3f7fc4', '#e07a86', '#5fae72', '#e8b33a', '#8a6fc4'][Math.floor(r() * 5)], a = r() * 0.5 - 0.25;
    l.push(piece(BOX(2.3, 0.03, 1.9), c, x, y, z, { r: [0, a, 0] }), piece(BOX(2.3, 0.032, 0.22), '#f4efe0', x, y + 0.004, z, { r: [0, a, 0] }));
    l.push(piece(BOX(0.45, 0.22, 0.32), '#7a1c16', x + 0.2, y + 0.13, z - 0.1), piece(BOX(0.47, 0.04, 0.34), '#1c1010', x + 0.2, y + 0.26, z - 0.1));
    for (let i = 0; i < 1 + r() * 2; i++) fam.push({ x: x - 0.8 + i * 0.55 + r() * 0.1, y: y - 0.16, z: z + 0.35 - r() * 0.9, yaw: back ? 0.4 : Math.PI + 0.4, cap: r() < 0.5 ? 1 : 0, pose: r() < 0.5 ? 'cheer' : 'stand', ph: r() * 6, s: 0.95 + r() * 0.45 });
  }
  // 児童席。いすを並べて応援する
  for (const [x0, z0, nx, nz] of [[14, 46.2, 14, 2], [34, 46.6, 16, 2], [69, 20, 3, 14]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + i * 1.05, z = z0 + j * 1.15, y = gy(x, z);
    l.push(piece(BOX(0.42, 0.06, 0.4), '#c98e4c', x, y + 0.3, z), piece(BOX(0.34, 0.28, 0.04), '#7a5030', x, y + 0.14, z), piece(CYL(0.07, 0.07, 0.26, 6), j % 2 ? '#3f9ad0' : '#f2c230', x + 0.34, y + 0.13, z + 0.1));
    fam.push({ x, y: y + 0.05, z, yaw: z0 > 40 ? Math.PI : -Math.PI / 2, cap: x0 < 30 ? 1 : 0, pose: (i + j) % 3 ? 'cheer' : 'stand', ph: r() * 6 });
  }
  // テント
  for (const [x, z] of [[8, -9], [16, -9], [24, -9], [50, -9], [-9, 24], [-9, 32], [58, -9]]) {
    const y = gy(x, z);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) l.push(piece(CYL(0.06, 0.06, 2.2, 5), '#c9ccd2', x + a * 1.9, y + 1.1, z + b * 1.3));
    l.push(piece(CONE(2.8, 1.1, 4), '#fbf8f0', x, y + 2.75, z, { r: [0, Math.PI / 4, 0], s: [1, 1, 0.72] }), piece(BOX(3.9, 0.3, 2.7), '#e8e2d4', x, y + 2.18, z));
  }
  group.add(solid(l));
  for (let i = 0; i < fam.length; i += 90) kids(group, anim, fam.slice(i, i + 90), 'lite');
}

// 校舎、銀杏並木、町の屋根、山
function faraway(group) {
  const r = rng(95), l = [], glass = [];
  const bx = -14, bz = 30, y = gy(bx, bz);
  // 校舎(左奥)。窓の列と時計
  l.push(piece(BOX(5, 9, 34), '#f2e6cf', bx, y + 4.5, bz), piece(BOX(5.6, 0.5, 34.6), '#b4553c', bx, y + 9.2, bz), piece(BOX(5.2, 3.2, 7), '#f2e6cf', bx, y + 10.6, bz), piece(BOX(5.8, 0.5, 7.6), '#b4553c', bx, y + 12.4, bz));
  l.push(piece(CYL(1.05, 1.05, 0.14, 24), '#fffaf0', bx + 2.66, y + 10.7, bz, { r: [0, 0, Math.PI / 2] }), piece(BOX(0.08, 0.75, 0.1), '#2a2020', bx + 2.76, y + 11, bz), piece(BOX(0.08, 0.1, 0.55), '#2a2020', bx + 2.76, y + 10.7, bz + 0.26));
  for (let f = 0; f < 3; f++) for (let i = 0; i < 16; i++) {
    const z = bz - 15.7 + i * 2.1;
    glass.push(piece(BOX(0.08, 1.5, 1.5), '#6fa4c8', bx + 2.52, y + 1.7 + f * 2.7, z));
    l.push(piece(BOX(0.12, 1.5, 0.07), '#fbf7ea', bx + 2.55, y + 1.7 + f * 2.7, z), piece(BOX(0.25, 0.12, 1.75), '#d8ccb4', bx + 2.55, y + 0.88 + f * 2.7, z));
  }
  // 朝礼台と百葉箱
  l.push(piece(BOX(2.2, 0.9, 1.6), '#c9b489', -5, gy(-5, 20) + 0.45, 20), piece(BOX(0.5, 0.45, 1.2), '#c9b489', -3.6, gy(-3.6, 20) + 0.22, 20));
  group.add(solid(l));
  const win = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.3, emissive: new THREE.Color('#ffb860'), emissiveIntensity: 0 });
  G.win = win; group.add(solid(glass, win, false));
  // 銀杏並木
  const ginkgo = mergeGeometries([piece(CYL(0.16, 0.24, 1.4, 6), '#6f5138', 0, 0.7, 0), piece(BALL(1.05, 1), '#f0c22e', 0, 2.1, 0, { s: [1, 1.15, 1] }), piece(BALL(0.8, 1), '#ffd84a', 0.1, 3.1, 0.1), piece(BALL(0.5, 1), '#ffe470', 0, 3.95, 0)]);
  const trees = [];
  for (let t = -14; t < 92; t += 3.3) for (const [x, z] of [[t, -16.5], [t, 63], [-18, t], [88, t]]) { if (x === -18 && z > 10 && z < 50) continue; trees.push({ x: x + r() - 0.5, y: gy(x, z), z: z + r() - 0.5, s: 0.85 + r() * 0.45, yaw: r() * 6 }); }
  group.add(instanced(ginkgo, paint, trees));
  // 落ち葉
  const leaf = piece(new THREE.CircleGeometry(0.16, 5), '#ffd23d', 0, 0, 0, { r: [-Math.PI / 2, 0, 0] });
  const fallen = [];
  for (const t of trees) for (let i = 0; i < 6; i++) { const x = t.x + r() * 4 - 2, z = t.z + r() * 4 - 2; fallen.push({ x, y: gy(x, z) + 0.05 + r() * 0.01, z, yaw: r() * 6 }); }
  group.add(instanced(leaf, paint, fallen));
  // 町の屋根
  const house = mergeGeometries([piece(BOX(2.4, 1.6, 2), '#efe3cd', 0, 0.8, 0), piece(CONE(2.05, 1.1, 4), '#ffffff', 0, 2.15, 0, { r: [0, Math.PI / 4, 0], s: [1.05, 1, 0.9] })]);
  const roofs = ['#8f9ab0', '#a8766a', '#7c8c8a', '#b0968a', '#6f7890'], town = [[], [], [], [], []];
  for (let x = -40; x < 120; x += 3.6) for (let z = -40; z < 95; z += 3.6) {
    if (x > -26 && x < 96 && z > -26 && z < 74) continue;
    if (r() < 0.3) continue;
    town[Math.floor(r() * 5)].push({ x: x + r(), y: gy(x, z) - 0.2, z: z + r(), yaw: (r() < 0.5 ? 0 : Math.PI / 2) + r() * 0.1, s: 0.8 + r() * 0.4 });
  }
  town.forEach((list, i) => {
    const g = house.clone(), c = g.attributes.color, roof = lin(roofs[i]);
    for (let n = 0; n < c.count; n++) if (g.attributes.position.getY(n) > 1.6) c.setXYZ(n, roof.r, roof.g, roof.b);
    group.add(instanced(g, paint, list));
  });
  // 山は3段
  const hills = [];
  for (const [dist, col, hgt, n] of [[62, '#7f9a80', 11, 18], [78, '#94a8b4', 16, 14], [96, '#b4c0d2', 22, 12]]) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.62 + i / (n - 1) * 1.26), x = 34 + Math.cos(a) * dist, z = 24 + Math.sin(a) * dist, h = hgt * (0.6 + r() * 0.6);
      hills.push(piece(CONE(h * 1.7, h, 9), col, x, 4 + h / 2, z, { r: [0, r() * 3, 0] }));
    }
  }
  group.add(solid(hills, paint, false));
}

// 得点板。赤と白の玉の列で点を見せる
function scoreboard(group, anim) {
  const x = 26, z = 34.7, y = gy(x, z), l = [], top = 9.2;
  for (const dx of [-2.6, 2.6]) l.push(piece(CYL(0.14, 0.14, 13.2 - y, 8), '#e9e2d0', x + dx, (13.2 + y) / 2, z - dx * 0.0));
  l.push(piece(BOX(5.6, 2.6, 0.24), '#1f4a3a', x, top + 4.2, z), piece(BOX(5.9, 0.22, 0.4), '#c89a50', x, top + 5.62, z), piece(BOX(5.9, 0.22, 0.4), '#c89a50', x, top + 2.8, z), piece(BOX(0.1, 2.4, 0.3), '#fbf8ee', x, top + 4.2, z));
  l.push(piece(BOX(2.4, 0.5, 0.3), '#e03a2e', x - 1.35, top + 5.15, z), piece(BOX(2.4, 0.5, 0.3), '#fbf8ee', x + 1.35, top + 5.15, z));
  group.add(solid(l));
  const dots = [];
  for (const side of [0, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) dots.push(piece(BALL(0.19, 1), side ? '#fbf8ee' : '#ff5a44', x + (side ? 0.5 : -2.3) + i * 0.6, top + 3.25 + j * 0.55, z + 0.18));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.1 });
  group.add(solid(dots, m, false)); anim.push((t, w) => { m.emissiveIntensity = w.done ? 0.45 + Math.sin(t * 8) * 0.2 : 0.08; });
}

// お弁当の風呂敷、まわりの大きなおかず、重箱のふた
function bentoAround(group) {
  const l = [], r = rng(33);
  const broccoli = (x, y, z, s) => { l.push(piece(CYL(0.25 * s, 0.35 * s, 0.9 * s, 7), '#a9c46a', x, y + 0.45 * s, z)); for (let i = 0; i < 9; i++) l.push(piece(BALL(0.38 * s, 1), i % 2 ? '#3f7d33' : '#56953f', x + (r() - 0.5) * 0.9 * s, y + 1.05 * s + r() * 0.35 * s, z + (r() - 0.5) * 0.9 * s)); };
  const tomato = (x, y, z, s) => l.push(piece(BALL(0.55 * s, 2), '#e23a2c', x, y + 0.5 * s, z), piece(CONE(0.28 * s, 0.16 * s, 5), '#3f7d33', x, y + 1.05 * s, z));
  // 重箱の外まわり(奥側)に並ぶ段
  for (const [x, z, w, d] of [[29.3, 20.5, 4.6, 8.5], [30, 13.8, 5.4, 3.6]]) {
    const y = gy(x, z) + 0.1;
    l.push(piece(BOX(w, 0.2, d), '#2a1210', x, y + 0.1, z));
    for (const [a, b, sx, sz] of [[0, -1, w, 0.18], [0, 1, w, 0.18], [-1, 0, 0.18, d], [1, 0, 0.18, d]]) l.push(piece(BOX(sx, 0.9, sz), '#3a1512', x + a * w / 2, y + 0.55, z + b * d / 2), piece(BOX(sx + 0.04, 0.09, sz + 0.04), '#e2b04e', x + a * w / 2, y + 1.02, z + b * d / 2));
  }
  for (let i = 0; i < 7; i++) broccoli(28 + r() * 2, gy(29, 21) + 0.3, 17.5 + i * 1.05, 0.85 + r() * 0.3);
  for (let i = 0; i < 4; i++) tomato(30.5 + r() * 0.4, gy(30, 20) + 0.3, 17.3 + i * 2, 0.9);
  for (let i = 0; i < 5; i++) { const x = 28.2 + i * 0.95, y = gy(30, 14) + 0.3; l.push(piece(CYL(0.5, 0.5, 1.2, 14), '#f3b62c', x, y + 0.5, 13.6 + r() * 0.3, { r: [Math.PI / 2, 0, 0] }), piece(CYL(0.3, 0.3, 1.22, 12), '#ffe170', x, y + 0.5, 13.6, { r: [Math.PI / 2, 0, 0] })); }
  const cy = gy(38, 21) + 0.05, turn = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  l.push(piece(BOX(19, 0.06, 15), '#4d3a7e', 37, cy, 20.5, { r: [0, 0.18, 0] }));
  for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { turn.set(i * 1.45 + (j & 1) * 0.7, 0, j * 1.55).applyAxisAngle(up, 0.18); l.push(piece(new THREE.CircleGeometry(0.22, 8), (i + j) % 3 ? '#f4ead8' : '#f2b0b8', 37 + turn.x, cy + 0.045, 20.5 + turn.z, { r: [-Math.PI / 2, 0, 0] })); }
  group.add(solid(l, gloss));
}
// 跳び箱。踏み切り板とマットのあいだに段を積む
function vaultBoxes(group) {
  const l = [];
  const stack = (x, z, top, n) => {
    const y0 = gy(x, z), h = (top - y0) / n;
    for (let i = 0; i < n; i++) { const w = 1.2 + (n - i) * 0.11, y = y0 + h * (i + 0.5); l.push(piece(BOX(w * 0.8, h * 0.9, w * 1.7), i % 2 ? '#c98e4c' : '#dba560', x, y, z), piece(BOX(w * 0.82, h * 0.08, w * 1.72), '#8a5a2e', x, y + h * 0.47, z)); }
    l.push(piece(BOX(1.0, 0.26, 2.1), '#f0e6d0', x, top + 0.02, z), piece(BOX(1.02, 0.08, 2.12), '#c9402e', x, top - 0.1, z));
  };
  stack(53.4, 24, 14.5, 5); stack(54.8, 24, 14.1, 4); stack(52.6, 19.5, 13.2, 3); stack(55, 30, 12.8, 3);
  group.add(solid(l));
}
// 玉入れ: 降る赤白の玉と、投げる子
function tamaire(group, anim) {
  const r = rng(44), list = [], n = 150;
  const balls = new THREE.InstancedMesh(BALL(0.13, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
  const seeds = Array.from({ length: n }, (_, i) => { const a = r() * Math.PI * 2, q = 0.6 + r() * 3.6; balls.setColorAt(i, lin(i === 7 ? '#ffc21f' : i % 2 ? RED : WHITE)); return { a, q, ph: r(), sp: 0.42 + r() * 0.3, h: 4 + r() * 4 }; });
  const fall = (t) => {
    seeds.forEach((s, i) => {
      const u = (t * s.sp + s.ph) % 1, q = s.q * (1.15 - u * 0.85), x = 38 + Math.cos(s.a) * q, z = 12 + Math.sin(s.a) * q;
      O.position.set(x, 10.2 + Math.sin(u * Math.PI) * s.h + u * 1.5, z); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); balls.setMatrixAt(i, O.matrix);
    });
    balls.instanceMatrix.needsUpdate = true;
  };
  fall(0); balls.frustumCulled = false; balls.userData.fx = true; group.add(balls); anim.push((t) => fall(t));
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, q = 3.6 + (i % 2) * 0.8, x = 38 + Math.cos(a) * q, z = 12 + Math.sin(a) * q;
    if ((x < 41.5 && z < 11.5 && x > 34.5) || (z > 12.5 && x > 35 && x < 41)) continue;
    list.push({ x, y: gy(x, z), z, yaw: Math.atan2(38 - x, 12 - z), cap: z > 12 ? 1 : 0, pose: 'up', ph: r() * 6, s: 1.1 });
  }
  kids(group, anim, list);
  const loose = [];
  for (let i = 0; i < 90; i++) { const x = 33 + r() * 10, z = 8 + r() * 8; loose.push({ x, y: gy(x, z) + 0.12, z, c: i % 2 ? RED : WHITE }); }
  group.add(instanced(BALL(0.13, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), loose));
}
// 入場門と行進の列
function gate(group, anim) {
  const l = [], r = rng(21);
  const x = 9, y = gy(9, 2.6);
  for (const z of [0.2, 5.2]) { l.push(piece(BOX(0.6, 5.6, 0.6), '#fbf7ea', x, y + 2.8, z), piece(BALL(0.42, 1), '#ffd45a', x, y + 5.9, z)); for (let i = 0; i < 26; i++) { const a = i * 1.1; l.push(piece(BALL(0.2, 0), ['#e8463a', '#ffd23d', '#fbf8ee', '#2fa56a'][i % 4], x + Math.cos(a) * 0.36, y + 0.4 + i * 0.2, z + Math.sin(a) * 0.36)); } }
  for (let i = 0; i <= 20; i++) { const u = i / 20, z = 0.2 + u * 5, h = 5.3 + Math.sin(u * Math.PI) * 1.1; l.push(piece(BALL(0.34, 1), i % 2 ? '#e8463a' : '#fbf8ee', x, y + h, z)); }
  group.add(solid(l));
  const list = [];
  // 行進の列。道の両脇で足踏み
  for (let i = 0; i < 16; i++) for (const side of [-1, 1]) {
    const x = 6.5 + i * 0.7, z = side < 0 ? Math.max(-3, 0.4 - (x > 12.5 ? 0 : 0)) : 5.6 + Math.max(0, x - 10) * 0.1;
    if (side > 0 && x > 11.3) continue;
    for (const d of [0, 0.7]) list.push({ x, y: gy(x, z + side * d), z: z + side * d, yaw: Math.PI / 2, cap: side < 0 ? 1 : 0, pose: 'run', ph: i * 0.9 + d, s: 1.05 });
  }
  kids(group, anim, list);
  // 整列して待つ子
  const wait = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const x = 1 + i * 0.9, z = 7.5 + j * 1.0; if (x < 11) wait.push({ x, y: gy(x, z), z, yaw: Math.PI, cap: i < 5 ? 1 : 0, pose: 'stand', ph: r() * 6, s: 1.0 }); }
  kids(group, anim, wait, 'lite');
}
// 朝の校庭: 白線を引く人、しずくの芝、迷い犬
function morning(group, anim) {
  const r = rng(11);
  const man = new THREE.Group();
  man.add(solid([piece(CYL(0.18, 0.2, 0.7, 8), '#2f5f8f', 0, 0.75, 0), piece(CYL(0.08, 0.08, 0.45, 6), '#33333a', -0.1, 0.22, 0), piece(CYL(0.08, 0.08, 0.45, 6), '#33333a', 0.1, 0.22, 0), piece(BALL(0.19, 1), SKIN, 0, 1.3, 0), piece(CYL(0.2, 0.24, 0.1, 10), '#e8e0c8', 0, 1.45, 0),
    piece(BOX(0.42, 0.36, 0.34), '#d8352a', 0, 0.28, 0.75), piece(CYL(0.12, 0.12, 0.5, 10), '#33333a', 0, 0.12, 0.75, { r: [0, 0, Math.PI / 2] }), piece(CYL(0.025, 0.025, 0.75, 5), '#cfd3da', 0, 0.62, 0.42, { r: [-1.0, 0, 0] })]));
  group.add(man);
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1), new THREE.MeshStandardMaterial({ color: '#fdfaf0' })); group.add(line);
  anim.push((t, w) => { const z = -3 + ((w.t * 0.55) % 12), x = -2.2; man.position.set(x, gy(x, z), z + 0.0); line.scale.z = Math.max(0.01, z + 3); line.position.set(x, gy(x, z) + 0.04, -3 + (z + 3) / 2 + 0.75); });
  const dew = [], blade = [];
  for (let i = 0; i < 1600; i++) {
    const x = -7 + r() * 17, z = -7 + r() * 9;
    if (x > -1 && x < 7 && z > -1) continue;
    const y = gy(x, z); blade.push({ x, y, z, s: 0.7 + r() * 0.8, yaw: r() * 6 }); if (i % 3 === 0) dew.push({ x, y: y + 0.24, z, s: 0.7 + r() });
  }
  group.add(instanced(piece(CONE(0.05, 0.3, 3), '#7fae4a', 0, 0.15, 0), paint, blade));
  G.dew = new THREE.MeshStandardMaterial({ color: '#dff2ff', emissive: new THREE.Color('#cfeaff'), emissiveIntensity: 1.2, roughness: 0.1 });
  group.add(instanced(new THREE.OctahedronGeometry(0.035, 0), G.dew, dew));
  const dog = solid([piece(BALL(0.22, 1), '#c98e4c', 0, 0.35, 0, { s: [0.9, 0.85, 1.4] }), piece(BALL(0.17, 1), '#d9a05c', 0, 0.55, 0.36), piece(BALL(0.05, 0), '#241a18', 0, 0.54, 0.54), piece(CONE(0.06, 0.16, 4), '#8a5a2e', -0.1, 0.72, 0.34), piece(CONE(0.06, 0.16, 4), '#8a5a2e', 0.1, 0.72, 0.34),
    ...[[-0.12, -0.18], [0.12, -0.18], [-0.12, 0.18], [0.12, 0.18]].map(([a, b]) => piece(CYL(0.04, 0.04, 0.24, 5), '#c98e4c', a, 0.12, b)), piece(CYL(0.035, 0.02, 0.3, 5), '#fbf4e0', 0, 0.55, -0.35, { r: [-0.7, 0, 0] })]);
  group.add(dog);
  anim.push((t) => { const a = t * 0.5, x = 3 + Math.cos(a) * 6.5, z = 8.5 + Math.sin(a) * 2.6; dog.position.set(x, gy(x, z) + Math.abs(Math.sin(t * 9)) * 0.08, z); dog.rotation.y = Math.atan2(-Math.sin(a) * 6.5, Math.cos(a) * 2.6); });
}

// 地面に沿わせた板。朝だけの影と光に使う
function decal(x0, z0, w, d, tex) {
  const g = new THREE.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, gy(p.getX(i), p.getZ(i)) + 0.06);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 1; return m;
}
function dawn(group) {
  const X0 = -8, Z0 = -8, W = 34, D = 26, K = 30;
  const tex = canvasTex(1024, (g, n) => {
    const r = rng(91);
    g.scale(n / (W * K), n / (D * K));
    // 朝日は右奥から低く差し、影は左手前へ長く伸びる
    const shade = (x, z, len, wide, a = 0.56) => {
      g.save(); g.translate((x - X0) * K, (z - Z0) * K); g.rotate(Math.atan2(0.84, -0.54));
      const q = g.createLinearGradient(0, 0, len * K, 0); q.addColorStop(0, `rgba(58,44,92,${a})`); q.addColorStop(0.7, `rgba(58,44,92,${a * 0.8})`); q.addColorStop(1, 'rgba(58,44,92,0)');
      g.fillStyle = q; g.beginPath(); g.moveTo(0, -wide * K); g.lineTo(len * K, -wide * K * 0.7); g.arc(len * K, 0, wide * K * 0.7, -1.57, 1.57); g.lineTo(0, wide * K); g.fill(); g.restore();
    };
    for (let i = 0; i < 16; i++) for (const d of [0, 0.7]) { const x = 6.5 + i * 0.7; shade(x, 0.4 - d, 2.4, 0.2); if (x <= 11.3) shade(x, 5.6 + Math.max(0, x - 10) * 0.1 + d, 2.4, 0.2); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) if (1 + i * 0.9 < 11) shade(1 + i * 0.9, 7.5 + j, 2.4, 0.21);
    for (const z of [0.2, 5.2]) shade(9, z, 12, 0.32, 0.4);
    for (const [x, z] of [[9, -1.5], [2, 7], [2, -3], [14, -5], [20, -5]]) shade(x, z, 13, 0.1, 0.42);
    for (const [x, z] of TREES) { shade(x, z, 7, 0.22, 0.3); for (let i = 0; i < 24; i++) shade(x - 2 - r() * 3.5, z + 1 + (r() - 0.5) * 2.6, 0.9, 0.3, 0.2); }
    // 校舎の窓が返す光。格子の形に土へ落ちる
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
      const x = (-5.6 + j * 2.1 - i * 0.06 - X0) * K, z = (-4 + i * 2.2 - Z0) * K;
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.fillStyle = `rgba(255,236,170,${0.5 - j * 0.16})`; g.beginPath(); const a = x + u * 25, b = z + v * 25; g.moveTo(a, b); g.lineTo(a + 22, b - 6); g.lineTo(a + 22, b + 16); g.lineTo(a, b + 22); g.fill(); }
    }
  });
  const m = decal(X0, Z0, W, D, tex); group.add(m); G.dawn = m.material;
}
// 応援席の敷物と水筒
function mats(group, anim) {
  const r = rng(83), l = [], fam = [];
  const spots = [[-4.6, -1], [-4.8, 4], [-4.4, 9], [-3.8, 13.5], [1.5, 13.6], [6, 13.8], [12, -2.8], [17, 4.4], [21.5, 3.8], [26, 4.6], [30.5, 3.9], [18.5, 15], [23.5, 14.6], [29, 14.9]];
  for (const [i, [x, z]] of spots.entries()) {
    const y = gy(x, z) + 0.05, c = ['#3f7fc4', '#e07a86', '#5fae72', '#e8b33a', '#8a6fc4'][i % 5], a = r() * 0.5 - 0.25;
    l.push(piece(BOX(2.4, 0.04, 1.8), c, x, y, z, { r: [0, a, 0] }));
    for (const u of [-0.7, 0, 0.7]) l.push(piece(BOX(0.16, 0.05, 1.8), '#f4efe0', x + u * Math.cos(a), y + 0.004, z - u * Math.sin(a), { r: [0, a, 0] }));
    // 水筒(胴・ふた・ひも)と運動ぐつ
    for (let j = 0; j < 3; j++) { const bx = x - 0.8 + j * 0.45 + r() * 0.2, bz = z + 0.4 - r() * 0.3, col = ['#d8352a', '#2f74c9', '#2fa56a', '#f58a2e'][(i + j) % 4]; l.push(piece(CYL(0.13, 0.13, 0.46, 7), col, bx, y + 0.25, bz), piece(CYL(0.09, 0.11, 0.14, 7), '#eef0f2', bx, y + 0.55, bz), piece(BOX(0.04, 0.02, 0.5), '#33333a', bx, y + 0.02, bz + 0.3)); }
    l.push(piece(BOX(0.16, 0.12, 0.34), '#fbf8ee', x + 1.45, y + 0.06, z + 0.1), piece(BOX(0.16, 0.12, 0.34), '#fbf8ee', x + 1.68, y + 0.06, z + 0.14));
    fam.push({ x: x + 0.5, y: y - 0.18, z: z - 0.35, yaw: z < 9.5 ? 0.5 : Math.PI - 0.5, cap: i % 2, pose: i % 3 ? 'cheer' : 'stand', ph: r() * 6, s: 1.25 });
  }
  // 校庭のふちの銀杏
  for (const [x, z] of TREES) { const y = gy(x, z); l.push(piece(CYL(0.16, 0.26, 2, 6), '#6f5138', x, y + 1, z), piece(BALL(1.15, 1), '#f0c22e', x, y + 2.7, z, { s: [1, 1.15, 1] }), piece(BALL(0.8, 1), '#ffd84a', x + 0.2, y + 3.9, z + 0.1)); }
  group.add(solid(l));
  kids(group, anim, fam, 'lite');
}

// 大玉ころがしの大玉。紅白の張り分け、継ぎ目の紙テープ、紙のしわ
function paperBall() {
  const face = (bump) => canvasTex(1024, (g, n) => {
    const r = rng(57), H = n;
    for (let i = 0; i < 8; i++) { g.fillStyle = bump ? '#808080' : i % 2 ? '#fbf6ea' : '#e2342a'; g.fillRect(i * n / 8, 0, n / 8 + 1, H); }
    // 張り重ねた紙
    for (let i = 0; i < 90; i++) {
      const x = r() * n, y = r() * H, a = r() * 3, w = 40 + r() * 90, h = 30 + r() * 60, red = Math.floor(x / (n / 8)) % 2 === 0;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = bump ? `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},.16)` : red ? (i % 2 ? 'rgba(255,120,96,.22)' : 'rgba(130,10,20,.18)') : (i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(170,140,100,.16)'); g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    }
    // しわ。明るい筋と暗い筋を対にする
    for (let i = 0; i < 520; i++) {
      let x = r() * n, y = r() * H, a = r() * 6.3; const pts = [[x, y]];
      for (let j = 0; j < 4; j++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 13; y += Math.sin(a) * 13; pts.push([x, y]); }
      for (const [dy, c] of [[0, bump ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.34)'], [3, bump ? 'rgba(0,0,0,.55)' : 'rgba(90,20,30,.2)']]) { g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); pts.forEach(([px, py], j) => g[j ? 'lineTo' : 'moveTo'](px, py + dy)); g.stroke(); }
    }
    // 継ぎ目の紙テープと、赤道の帯
    g.fillStyle = bump ? '#d0d0d0' : '#f3d9a4';
    for (let i = 0; i <= 8; i++) g.fillRect(i * n / 8 - 7, 0, 14, H);
    g.fillRect(0, H / 2 - 9, n, 18);
    if (!bump) { g.strokeStyle = 'rgba(120,80,40,.45)'; g.lineWidth = 1.5; for (let i = 0; i <= 8; i++) for (let y = 10; y < H; y += 26) { g.beginPath(); g.moveTo(i * n / 8 - 9, y); g.lineTo(i * n / 8 + 9, y + 5); g.stroke(); } }
  });
  const geo = new THREE.SphereGeometry(1, 40, 28), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.012 * Math.sin(v.x * 9 + v.y * 4) * Math.sin(v.z * 11 - v.y * 7) - 0.02 * Math.pow(Math.abs(Math.sin(Math.atan2(v.z, v.x) * 4)), 0.25) + 0.02; p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  geo.computeVertexNormals();
  const map = face(false), bump = face(true); bump.colorSpace = THREE.NoColorSpace;
  // 透明の組に入れて、下の小さな玉の透け表示より後に描く
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.5, roughness: 0.62, emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.12, transparent: true }));
  m.renderOrder = 6; m.castShadow = true; m.receiveShadow = true; m.visible = false; return m;
}
// 空の丸天井。横から見上げる場面で、青空か夕焼けを張る
function skyDome(stops, clouds, sunDisk) {
  const flat = sunDisk ? [2.2, 0.55] : [1, 1];
  const tex = canvasTex(1024, (g, n) => {
    const r = rng(63), Y = (deg) => n * (0.5 - deg / 180);
    const q = g.createLinearGradient(0, Y(60), 0, Y(-8)); for (const [deg, c] of stops) q.addColorStop((60 - deg) / 68, c);
    // 手前を切った下には土の色が見える
    q.addColorStop(1, '#c69a68'); g.fillStyle = q; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 170; i++) {
      const x = r() * n, y = Y(2 + r() * 20), w = 20 + r() * 50;
      for (let j = 0; j < 7; j++) { g.fillStyle = clouds[j % clouds.length]; g.beginPath(); g.ellipse(x + (j - 3) * w * 0.22 * flat[0], y + (r() - 0.5) * 6, w * (0.2 + r() * 0.18) * flat[0], (3 + r() * 7) * flat[1], 0, 0, 7); g.fill(); }
    }
    if (sunDisk) {
      // 得点板の向こう(-z)に沈む日
      const x = n * 0.807, y = Y(7), h = g.createRadialGradient(x, y, 0, x, y, 90); h.addColorStop(0, '#fffbe0'); h.addColorStop(0.16, '#fff0a0'); h.addColorStop(0.3, 'rgba(255,200,90,.75)'); h.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = h; g.fillRect(x - 90, y - 90, 180, 180);
    }
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
  m.renderOrder = -10; m.frustumCulled = false; m.visible = false; return m;
}
// 放射状の万国旗。大玉の向こうの空に、玉と一緒に進む
function sunburst(group, anim) {
  const o = new THREE.Group(), lines = [], side = [0.7, -0.714];
  for (let i = 0; i < 11; i++) {
    const a = 0.12 + i / 10 * (Math.PI - 0.24), len = 13 + (i % 3) * 1.5;
    lines.push([[0, 0, 0], [side[0] * Math.cos(a) * len, -Math.sin(a) * len * 0.8 - (i % 2) * 0.6, side[1] * Math.cos(a) * len]]);
  }
  flags(o, anim, lines, false, 1.8);
  o.add(solid([piece(CYL(0.1, 0.16, 12, 8), '#e9e2d0', 0, -6, 0), piece(BALL(0.45, 1), '#ffd45a', 0, 0.2, 0)], paint, false));
  o.visible = false; group.add(o); return o;
}
// ゴール。得点板の前で両組がそろって万歳し、紙吹雪が舞う
function finale(group, anim) {
  const o = new THREE.Group(), list = [], r = rng(97), y = 10.02, shade = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const x = 22.5 + i * 0.86 + (row % 2) * 0.4 - (row % 2 ? 0.2 : 0), z = 36.5 + row * 0.85, red = x < 26;
    list.push({ x: x + (red ? -0.1 : 0.1), y: y + (2 - row) * 0.34, z, yaw: (25 - x) * 0.05, cap: red ? 1 : 0, pose: 'banzai', ph: r() * 0.5, s: 1.3 });
  }
  kids(o, anim, list, 'face');
  // ひな壇と、こちらへ伸びる長い影
  for (let row = 0; row < 2; row++) shade.push(piece(BOX(8.4, (2 - row) * 0.34, 0.8), row ? '#c98e4c' : '#b57a3e', 26.05, y + (2 - row) * 0.17 - 0.02, 36.5 + row * 0.85));
  o.add(solid(shade, paint, false));
  const long = [], dark = new THREE.MeshBasicMaterial({ color: '#3a1830', transparent: true, opacity: 0.52, depthWrite: false });
  const cast = (x, z, len, w) => long.push(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2).rotateY(0.12).translate(x + len * 0.06, y + 0.012, z + len / 2));
  for (let i = 0; i < 9; i++) cast(22.6 + i * 0.86, 38.6, 3.2 + (i % 3) * 0.5, 0.34);
  cast(24.6, 40.6, 3.4, 1.2); for (const x of [23.3, 28.7]) cast(x, 38.9, 5, 0.18);
  const sh = new THREE.Mesh(mergeGeometries(long), dark); sh.renderOrder = 1; o.add(sh);
  // 逆光の紙吹雪
  const N = 420, bits = Array.from({ length: N }, () => ({ x: 21 + r() * 11, z: 34 + r() * 11, h: r() * 9, v: 0.5 + r() * 0.8, a: r() * 6, s: 0.6 + r() * 0.8 }));
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N);
  bits.forEach((q, i) => conf.setColorAt(i, lin(['#ffe27a', '#ffb03a', '#ff6a5a', '#fff6e0', '#ff9ac0', '#9ad8ff'][i % 6])));
  const fall = (t) => {
    bits.forEach((q, i) => { O.position.set(q.x + Math.sin(t * 1.3 + q.a) * 0.3, y + ((q.h - t * q.v) % 9 + 9) % 9, q.z); O.rotation.set(t * 3 + q.a, t * 2 + q.a * 2, q.a); O.scale.setScalar(q.s); O.updateMatrix(); conf.setMatrixAt(i, O.matrix); });
    conf.instanceMatrix.needsUpdate = true;
  };
  fall(0); conf.frustumCulled = false; conf.userData.fx = true; o.add(conf); anim.push((t) => { if (o.visible) fall(t); });
  o.visible = false; group.add(o); return o;
}

// 道順(x,z)。時間の進み具合はこの番号で決める
const ROUTE = [[3, 2.4], [6.4, 2.5], [9, 2.6], [12.5, 3.3], [15, 4.7], [15.4, 7.2], [14.8, 9.5], [23, 9.5], [31, 9.5], [38, 9.6], [38, 12], [38, 14], [42, 18.3], [39, 21], [33.6, 23.8], [42.5, 24.2], [50.4, 24], [60, 23.5], [63.3, 30], [62, 36.5], [53, 40], [43, 40.7], [33, 39.8], [24.5, 40.5]];
const HOURS = [
  { k: 0, sun: '#ffc9a0', p: 1.6, at: [10, 6, -4], near: 7, far: 46, sky: '#dfe6ff', g: '#8a7a70', fill: 0.7, haze: '#e9e4ee', env: 0.55, win: 0.55 },
  { k: 4, sun: '#ffe6c4', p: 1.9, at: [9, 10, -1], near: 14, far: 66, sky: '#d8ecff', g: '#8a7456', fill: 0.52, haze: '#dfe8f2', env: 0.6, win: 0 },
  { k: 8, sun: '#fffaf0', p: 2.3, at: [6, 16, 3], near: 20, far: 80, sky: '#cfe6ff', g: '#8c7450', fill: 0.42, haze: '#cfe2f6', env: 0.65, win: 0 },
  { k: 16, sun: '#fff4dc', p: 2.2, at: [10, 13, 1], near: 20, far: 80, sky: '#cfe6ff', g: '#8c7450', fill: 0.42, haze: '#d6e4f0', env: 0.62, win: 0 },
  { k: 19, sun: '#fff0d0', p: 2.3, at: [14, 11, 6], near: 20, far: 80, sky: '#cfe6ff', g: '#8c7450', fill: 0.5, haze: '#d6e4f0', env: 0.6, win: 0 },
  { k: 22.4, sun: '#fff0d4', p: 2.3, at: [14, 11, 6], near: 20, far: 80, sky: '#cfe6ff', g: '#8c7450', fill: 0.55, haze: '#d6e4f0', env: 0.6, win: 0 },
  { k: 23, sun: '#ff7a30', p: 3, at: [-7, 6, -14], near: 30, far: 120, sky: '#ffb090', g: '#7a3a44', fill: 1.05, haze: '#f08a5a', env: 0.6, win: 1 },
];
const S = {};
const V = new THREE.Vector3(), AXIS = new THREE.Vector3(), SPIN = new THREE.Quaternion();

export default {
  ground: 4, dust: [0.1, 0.03, '#fff0d0'],
  floor: { main: ['#ffffff', '#f4eee6'], parlor: ['#ffffff', '#f6f0e8'], march: ['#ffffff', '#f6f0e8'], table: ['#ffffff', '#f4ecea'], fair: ['#ffffff', '#f2f4f0'], cloth: ['#ffffff', '#f6f2ea'], bed: ['#ffffff', '#eef2f8'], track: ['#ffffff', '#ffffff'], hands: ['#d9a882', '#d9a882'] },
  rail: { color: '#f4ead0', roughness: 0.6 }, trim: null, skirt: 0.45, thick: 0.3,
  mat(name) {
    const k = FLOOR_OF[name] || 'soil';
    return new THREE.MeshStandardMaterial({ vertexColors: true, map: draw(k, FLOORS[k]), roughness: k === 'lacquer' ? 0.3 : 0.9, side: THREE.DoubleSide });
  },
  side(name) {
    const c = { table: '#2a100e', fair: '#3a6a4e', cloth: '#b98a50', bed: '#2d5f98', track: '#8a4a30', rope: '#8a6a3a' }[name] || '#a8764a';
    return new THREE.MeshStandardMaterial({ color: lin(c), roughness: name === 'table' ? 0.25 : 0.9, side: THREE.DoubleSide });
  },
  paint(s, u, v) {
    const edge = Math.abs(v * 2 - 1);
    return new THREE.Color(...(edge > 0.7 ? [0.82, 0.76, 0.72] : [1, 1, 1]));
  },
  sheet(s, kit) { return s.skin === 'hands' ? handsSheet(s, kit) : s.skin === 'rope' ? ropeSheet(s, kit) : null; },
  rails: (rails) => railsOf(rails),
  mover(m, kit) {
    if (m.skin === 'marcher') return marcher(m, kit);
    if (m.skin === 'onigiri' || m.skin === 'tako' || m.skin === 'tamago') return lunch(m, kit);
    if (m.skin === 'basket') return basket(m, kit);
    if (m.skin === 'board') return board(m, kit);
    return null;
  },
  check(c, i, kit) {
    const o = new THREE.Group(), x = c.x + 0.15, z = c.z + 0.15, mat = new THREE.MeshStandardMaterial({ color: '#fff4d0', emissive: lin('#ffb020'), emissiveIntensity: 0, side: THREE.DoubleSide });
    // 順位の旗。通ると光って立つ
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36).translate(0.28, 0, 0), mat);
    o.add(solid([piece(CYL(0.035, 0.035, 1.4, 6), '#e9e2d0', x, c.h + 0.7, z), piece(CYL(0.16, 0.2, 0.12, 10), '#d8352a', x, c.h + 0.06, z)]), flag);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; mat.emissiveIntensity = on ? 1.1 : 0; mat.color.set(on ? '#ffd45a' : '#fbf8ee'); flag.position.set(x, c.h + (on ? 1.2 : 0.75), z); flag.rotation.y = -Math.PI / 4 + Math.sin(t * 4 + i) * 0.25; });
    return o;
  },
  goal(G2, kit) {
    const o = new THREE.Group(), x = G2.x + G2.w / 2, z = G2.z + G2.d / 2, l = [];
    l.push(piece(CYL(1.45, 1.45, 0.03, 40), '#fbf8ee', 0, 0.015, 0), piece(CYL(1.15, 1.15, 0.035, 40), '#e03a2e', 0, 0.018, 0), piece(CYL(0.8, 0.8, 0.04, 40), '#fbf8ee', 0, 0.02, 0));
    // ゴールテープの柱と紙吹雪の輪
    for (const s of [-1, 1]) l.push(piece(CYL(0.07, 0.07, 1.5, 8), '#e9e2d0', s * 1.2, 0.75, -s * 1.2), piece(BALL(0.16, 1), '#ffd45a', s * 1.2, 1.56, -s * 1.2));
    o.add(solid(l, paint, false)); o.position.set(x, G2.h, z);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: '#ff6a4a', emissive: lin('#ff6a4a'), emissiveIntensity: 0.5 })); tape.rotation.y = Math.PI / 4; tape.position.y = 1.25; o.add(tape);
    kit.anim.push((t, w) => { tape.visible = !w.done; tape.position.y = 1.25 + Math.sin(t * 3) * 0.03; });
    return o;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#9cc4f0'); q.addColorStop(0.55, '#dfeaf8'); q.addColorStop(1, '#f8ead4'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  react(e, { burst }) {
    if (e.type === 'ding') burst({ x: 38, y: 17.2, z: 12 }, 120, 4.5, ['#ff5a44', '#ffffff', '#ffd45a'], 1.2, 1.8, 3);
    else if (e.type === 'strike') burst({ x: 51, y: 15.6, z: 24 }, 60, 4, ['#fbf4e0', '#e3bd85'], 1.0, 1.2, 3);
    else if (e.type === 'goal') for (const [x, y, z, c] of [[16, 19, 32, '#ff6a4a'], [27, 21, 28, '#ffd45a'], [14, 18, 44, '#9ad8ff'], [24, 17, 40, '#ffffff']]) burst({ x, y, z }, 80, 4.5, [c, '#ffffff'], 1.8, 2.6, 2.2);
    return false;
  },
  build(kit) {
    const { group, anim, lv } = kit;
    S.i = 0; S.k = 0; S.fov = 30; S.low = 0;
    gather(lv); terrain(group); faraway(group); crowd(group, anim); morning(group, anim); gate(group, anim); tamaire(group, anim); bentoAround(group); vaultBoxes(group); scoreboard(group, anim);
    runners(lv.sheets.find((s) => s.skin === 'track'), group, anim);
    const lines = [[[9, 19.6, -1.5], [22, 16, -3]], [[2, 17.5, 7], [9, 19.6, 6]], [[9, 19.6, -1.5], [2, 17.6, -3]]];
    for (let i = 0; i < 5; i++) lines.push([[14 + i * 12, 17, -5], [20 + i * 12, 16, -5]]);
    G.lines = new THREE.Group(); group.add(G.lines);
    flags(G.lines, anim, lines);
    dawn(group); mats(group, anim);
    G.root = group; G.big = 0; G.hands = 0; G.fin = 0; G.bp = null; G.roll = new THREE.Quaternion(); G.last = null;
    G.ball = paperBall(); group.add(G.ball);
    G.burst = sunburst(group, anim);
    G.blue = skyDome([[60, '#1f5fc8'], [22, '#3c8ae4'], [9, '#72b4f4'], [2, '#bfe2ff'], [-2, '#e6f4ff']], ['rgba(255,255,255,.5)', 'rgba(255,255,255,.28)'], false);
    G.dusk = skyDome([[60, '#2c2468'], [22, '#6a3a90'], [12, '#d0507c'], [6, '#ff7a3c'], [2, '#ffc050'], [-2, '#ffe090']], ['rgba(150,60,110,.5)', 'rgba(255,130,90,.55)', 'rgba(255,200,120,.4)'], true);
    group.add(G.blue, G.dusk);
    G.fin3 = finale(group, anim);
  },
  mood(t, w, env) {
    const { sun, fill, rim, haze, scene, camera, dt } = env, b = w.ball;
    let best = S.i, bd = 1e9;
    for (let i = Math.max(0, S.i - 2); i < Math.min(ROUTE.length - 1, S.i + 3); i++) {
      const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
      const f = clamp(((b.x - ax) * ex + (b.z - az) * ez) / l2), d = Math.hypot(b.x - ax - ex * f, b.z - az - ez * f);
      if (d < bd - 0.01) { bd = d; best = i + f; }
    }
    if (bd > 6) { let m = 1e9; ROUTE.forEach(([x, z], i) => { const d = Math.hypot(b.x - x, b.z - z); if (d < m) { m = d; best = i; } }); }
    S.i = Math.floor(best); S.k += (best - S.k) * (1 - Math.exp(-1.5 * dt));
    const k = w.done ? 23 : S.k;
    let n = 0; while (n < HOURS.length - 2 && k > HOURS[n + 1].k) n++;
    const P = HOURS[n], Q = HOURS[n + 1], f = smooth(P.k, Q.k, k), mix = (key) => C(P[key]).lerp(C(Q[key]), f), num = (key) => P[key] + (Q[key] - P[key]) * f;
    sun.color.copy(mix('sun')); sun.intensity = num('p'); sun.position.set(...P.at.map((v, i) => v + (Q.at[i] - v) * f));
    fill.color.copy(mix('sky')); fill.groundColor.copy(mix('g')); fill.intensity = num('fill'); rim.color.copy(mix('sky'));
    haze.color.copy(mix('haze')); haze.near = num('near'); haze.far = num('far');
    scene.environmentIntensity = num('env');
    scene.backgroundIntensity = 1;
    if (G.win) G.win.emissiveIntensity = num('win');
    if (G.dew) G.dew.emissiveIntensity = 0.3 + Math.max(0, Math.sin(t * 3)) * 1.4;
    // 重箱では低く寄り、跳ぶところは引く
    const bento = smooth(15.2, 16.6, b.z) * smooth(46, 43, b.x) * smooth(27.5, 26, b.z);
    const hands = w.done ? 0 : smooth(55, 49, b.x) * smooth(34, 37, b.z) * smooth(26.5, 31, b.x);
    S.low += (bento - S.low) * (1 - Math.exp(-1.6 * dt));
    G.hands += (hands - G.hands) * (1 - Math.exp(-2.4 * dt));
    G.fin += ((w.done ? 1 : 0) - G.fin) * (1 - Math.exp(-1.7 * dt));
    const tall = camera.aspect < 0.8, h = G.hands, fin = G.fin;
    const want = 30 - S.low * 9 + (b.fly ? 8 : 0);
    S.fov += (want - S.fov) * (1 - Math.exp(-1.8 * dt));
    const dist = camera.far - 110;
    camera.position.set(1, 0.98 - 0.42 * S.low, 1).setLength(dist);
    let fov = S.fov;
    const look = V.set(0, 0, 0);
    G.root.updateWorldMatrix(true, false);
    const at = (x, y, z) => G.root.localToWorld(new THREE.Vector3(x, y, z));
    const blend = (f, pos, to, v) => { camera.position.lerp(pos, f); look.lerp(to, f); fov += (v - fov) * f; };
    // 大玉送り: 手の高さから見上げる。大玉は画面の高さの3分の1
    if (h > 0.001) {
      const d = tall ? 21 : 14.5, dir = new THREE.Vector3(1, -0.02, 0.98).normalize(), to = at(b.x, b.y + 2.55, b.z);
      blend(h, at(b.x, b.y, b.z).addScaledVector(dir, d), to, 31);
    }
    // ゴール: 得点板の前の万歳へ、低い位置から寄る
    if (fin > 0.001) {
      const to = at(25.6, 12.75, 37.6), dir = new THREE.Vector3(0.1, 0.02, 1).normalize();
      blend(fin, at(25.6, 12.75, 37.6).addScaledVector(dir, tall ? 20 : 11.2), to, 35);
    }
    // 見上げるときはカメラの手前の客席を切る
    const low = Math.max(h * (tall ? 14 : 8), fin);
    camera.near = h > 0.001 || fin > 0.001 ? Math.max(1, low) : Math.max(1, dist - 45);
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.lookAt(look);

    // 大玉。進んだぶんだけ転がる
    const big = Math.max(h, fin), R = (1.3 - 0.35 * fin) * smooth(0.02, 0.75, big);
    G.big = R / 1.3; G.bp = b;
    if (G.last) {
      const dx = b.x - G.last[0], dz = b.z - G.last[1], n = Math.hypot(dx, dz);
      if (n > 1e-4 && n < 1) G.roll.premultiply(SPIN.setFromAxisAngle(AXIS.set(dz / n, 0, -dx / n), n / 1.3));
    }
    G.last = [b.x, b.z];
    G.ball.visible = R > 0.1; G.ball.scale.setScalar(Math.max(0.01, R)); G.ball.position.set(b.x + 0.1 * fin, b.y - 0.3 + R + 0.45 * h, b.z); G.ball.quaternion.copy(G.roll);
    G.burst.visible = h > 0.25; G.burst.position.set(b.x - 0.714 * 13, b.y + 9.4, b.z - 0.7 * 13);
    G.lines.visible = h < 0.5;
    G.blue.visible = h > 0.2 && !w.done; G.blue.position.set(b.x, b.y, b.z);
    G.dusk.visible = fin > 0.15; G.dusk.position.set(b.x, b.y, b.z);
    G.fin3.visible = w.done;
    G.dawn.opacity = 1 - smooth(3, 8, k) * 0.9; if (w.done) G.dawn.opacity = 0.5;
    haze.near += h * 14; haze.far += h * 50;
  },
};
