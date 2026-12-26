// 「夢の中」の見た目。寝室、花の街灯の夜、果物の寝顔、終わらない石の階段、目玉の気球、朝の部屋
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -1.5, FACE = Math.PI / 4;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
const V3 = (p) => new THREE.Vector3(...p);

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, N = q.attributes.normal, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i), N.getY(i), i)).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.count * 2), 2));
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const joined = (list, m, shadow = true) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const many = (g, m, list, shadow = false) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = shadow; o.receiveShadow = true; return o;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 10) => new THREE.CylinderGeometry(r0, r1, h, k);
const tube = (pts, r, seg = 16, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), seg, r, k);
const lathe = (pts, k = 16) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), k);
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// ───── 絵と材質
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size)), srgb));
const dot = (g, x, y, a, b = a, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, TAU); g.fill(); };
const speckle = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; dot(g, r() * s, r() * s, a + r() * b); } };
const star = (g, x, y, R, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i & 1 ? R * 0.3 : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
const flower = (g, x, y, R, petal, heart, n = 6, t = 0) => { g.fillStyle = petal; for (let i = 0; i < n; i++) { const a = t + i * TAU / n; dot(g, x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.52, R * 0.34, a); } g.fillStyle = heart; dot(g, x, y, R * 0.32); };

const P = {
  // 寄せ布の敷物
  quilt: () => pic('quilt', 512, (g, s, r) => {
    const n = 4, q = s / n, cols = ['#f6dcc4', '#d9b6d8', '#b9c7ee', '#f4c3b8', '#e9e2b8', '#c6dccb'];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = cols[(i * 3 + j * 5 + (i & j)) % cols.length]; g.fillRect(i * q, j * q, q, q);
      const cx = i * q + q / 2, cy = j * q + q / 2, k = (i + j * 2) % 3;
      if (k === 0) flower(g, cx, cy, q * 0.26, '#fff6ee', '#e8a04a', 7); else if (k === 1) star(g, cx, cy, q * 0.26, '#fff4c8'); else for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { g.fillStyle = '#ffffffaa'; dot(g, cx + a * q * 0.26, cy + b * q * 0.26, q * 0.05); }
      g.strokeStyle = '#8a6a8a'; g.lineWidth = 3; g.setLineDash([9, 7]); g.strokeRect(i * q + 7, j * q + 7, q - 14, q - 14); g.setLineDash([]);
    }
    speckle(g, s, r, 900, ['rgba(90,60,90,.12)', 'rgba(255,255,255,.2)'], 1, 2);
  }),
  // 夜の石畳。街灯の色が石に移る
  cobble: () => pic('cobble', 512, (g, s, r) => {
    g.fillStyle = '#141a3a'; g.fillRect(0, 0, s, s);
    const n = 10, q = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i <= n; i++) {
      const x = i * q + (j & 1 ? q / 2 : 0), y = j * q + q / 2, l = 30 + r() * 24;
      g.fillStyle = `hsl(${222 + r() * 34},${34 + r() * 20}%,${l}%)`; g.beginPath(); g.roundRect(x - q / 2 + 3, y - q / 2 + 3, q - 6, q - 6, q * 0.3); g.fill();
      g.fillStyle = 'rgba(190,210,255,.28)'; dot(g, x - q * 0.1, y - q * 0.16, q * 0.22, q * 0.1);
    }
    speckle(g, s, r, 120, ['#ffd98a55', '#9fd0ff55'], 1, 3);
  }),
  wood: () => pic('wood', 512, (g, s, r) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(${24 + r() * 10},${48 + r() * 10}%,${50 + r() * 12}%)`; g.fillRect(0, i * s / 8, s, s / 8);
      g.strokeStyle = 'rgba(70,30,20,.35)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { const y = (i + r()) * s / 8; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 9 - 4, s * 0.7, y + r() * 9 - 4, s, y); g.stroke(); }
      g.fillStyle = 'rgba(50,20,15,.6)'; g.fillRect(0, i * s / 8, s, 3); g.fillRect(r() * s, i * s / 8, 3, s / 8);
    }
  }),
  // 版画のような石。斜めの線で陰をつける
  stone: () => pic('stone', 512, (g, s, r) => {
    g.fillStyle = '#d8c8a6'; g.fillRect(0, 0, s, s);
    const n = 4, q = s / n;
    for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
      const x = i * q + (j & 1 ? q / 2 : 0), y = j * q, l = 52 + r() * 24;
      g.fillStyle = `hsl(${30 + r() * 16},${8 + r() * 9}%,${l}%)`; g.fillRect(x + 3, y + 3, q - 6, q - 6);
      g.save(); g.beginPath(); g.rect(x + 3, y + 3, q - 6, q - 6); g.clip(); g.strokeStyle = 'rgba(56,32,18,.34)'; g.lineWidth = 1.6;
      const d = 7 + r() * 8, from = r() < 0.5 ? 0 : q * 0.5; for (let k = -q; k < q; k += d) { g.beginPath(); g.moveTo(x + k + from, y); g.lineTo(x + k + from + q * 0.6, y + q * 0.6); g.stroke(); }
      g.restore(); g.strokeStyle = '#4a2e1c'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, q - 4, q - 4); g.fillStyle = '#fff0cc66'; g.fillRect(x + 6, y + 6, q - 12, 4);
    }
    speckle(g, s, r, 1400, ['rgba(60,34,18,.25)', 'rgba(255,244,214,.2)'], 1, 2);
  }),
  stair: () => pic('stair', 512, (g, s, r) => {
    const n = 8, q = s / n;
    for (let j = 0; j < n; j++) {
      const c = g.createLinearGradient(0, j * q, 0, (j + 1) * q); c.addColorStop(0, '#fbeecb'); c.addColorStop(0.45, '#c9ae84'); c.addColorStop(0.8, '#7d5c42'); c.addColorStop(1, '#3a2418');
      g.fillStyle = c; g.fillRect(0, j * q, s, q);
    }
    speckle(g, s, r, 1200, ['rgba(60,34,18,.3)', 'rgba(255,244,214,.25)'], 1, 2);
  }),
  sunny: () => pic('sunny', 512, (g, s, r) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${34 + r() * 10},${62 + r() * 14}%,${70 + r() * 10}%)`; g.fillRect(i * s / 8, 0, s / 8, s); g.fillStyle = 'rgba(150,90,40,.35)'; g.fillRect(i * s / 8, 0, 3, s); g.fillRect(i * s / 8, r() * s, s / 8, 3); }
    g.fillStyle = 'rgba(255,255,235,.4)'; for (const x of [0.06, 0.55]) { g.beginPath(); g.moveTo(x * s, 0); g.lineTo((x + 0.2) * s, 0); g.lineTo((x + 0.45) * s, s); g.lineTo((x + 0.25) * s, s); g.fill(); }
  }),
  // 家の壁。灯った窓
  house: () => pic('house', 512, (g, s, r) => {
    g.fillStyle = '#2b2a63'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) { g.fillStyle = 'rgba(12,10,44,.45)'; g.fillRect(0, y, s, 3); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const x = i * s / 4 + 34, y = j * s / 3 + 40, on = (i * 5 + j * 3) % 4 !== 1;
      g.fillStyle = '#141240'; g.fillRect(x - 8, y - 8, 76, 96); g.fillStyle = on ? ['#ffd879', '#ffb46a', '#ffeeb0'][(i + j) % 3] : '#3b4a8c'; g.beginPath(); g.roundRect(x, y, 60, 80, [30, 30, 4, 4]); g.fill();
      g.fillStyle = '#141240'; g.fillRect(x + 28, y, 4, 80); g.fillRect(x, y + 42, 60, 4);
    }
  }),
  houseGlow: () => pic('houseGlow', 512, (g, s) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i * 5 + j * 3) % 4 !== 1) { const x = i * s / 4 + 34, y = j * s / 3 + 40; g.fillStyle = ['#ffc860', '#ff9c50', '#ffe498'][(i + j) % 3]; g.beginPath(); g.roundRect(x, y, 60, 80, [30, 30, 4, 4]); g.fill(); g.fillStyle = '#000'; g.fillRect(x + 28, y, 4, 80); g.fillRect(x, y + 42, 60, 4); }
  }),
  // 引き出し
  drawer: () => pic('drawer', 512, (g, s) => {
    g.fillStyle = '#a8603c'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const x = i * s / 2 + 14, y = j * s / 4 + 14; g.fillStyle = '#7a3f28'; g.fillRect(x - 4, y - 4, s / 2 - 20, s / 4 - 20); g.fillStyle = '#c67a4c'; g.fillRect(x, y, s / 2 - 28, s / 4 - 28); g.fillStyle = '#ffe2a0'; dot(g, x + s / 4 - 14, y + s / 8 - 14, 12); }
  }),
  hem: () => pic('hem', 512, (g, s) => {
    g.fillStyle = '#8f6aa8'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 128) { g.fillStyle = '#e9c3d4'; g.fillRect(0, y, s, 24); g.fillStyle = '#5d447e'; for (let x = 0; x < s; x += 64) dot(g, x + 32, y + 76, 20); g.fillStyle = '#ffe9a8'; for (let x = 0; x < s; x += 64) star(g, x + 32, y + 76, 13, '#ffe9a8'); }
  }),
  // 牢獄の壁。奥へ抜けるアーチと、その中の階段
  arcade: () => pic('arcade', 512, (g, s, r) => {
    g.fillStyle = '#8a90a8'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) for (let x = (y / 32) % 2 * 32; x < s + 32; x += 64) { g.fillStyle = `hsl(225,14%,${42 + r() * 22}%)`; g.fillRect(x - 30, y + 2, 60, 28); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = i * s / 2 + s / 4, y = j * s / 2 + 40, w = 78;
      const hole = () => { g.beginPath(); g.moveTo(x - w, y + s / 2 - 40); g.lineTo(x - w, y + w); g.arc(x, y + w, w, Math.PI, 0); g.lineTo(x + w, y + s / 2 - 40); g.closePath(); };
      g.fillStyle = '#141830'; hole(); g.fill(); g.save(); hole(); g.clip();
      g.fillStyle = '#4a5478'; for (let k = 0; k < 9; k++) g.fillRect((i + j) % 2 ? x - w + k * 18 : x + w - 18 - k * 18, y + s / 2 - 56 - k * 16, 20, 9);
      g.strokeStyle = '#38406a'; g.lineWidth = 10; g.beginPath(); g.arc(x, y + w + 60, w * 0.55, Math.PI, 0); g.stroke(); g.restore();
      g.strokeStyle = '#d0c0b0'; g.lineWidth = 13; hole(); g.stroke();
    }
  }),
  // 奥にどこまでも重なる、階段と橋とアーチの影
  depths: () => pic('depths', 1024, (g, s, r) => {
    g.fillStyle = '#10142e'; g.fillRect(0, 0, s, s);
    const layer = (n, cell, body, edge, shift) => {
      for (let j = -1; j < n; j++) for (let i = -1; i < n; i++) {
        const x = i * cell + shift + (j & 1) * cell / 2, y = j * cell + shift, w = cell * 0.12;
        if (r() < 0.2) continue;
        g.fillStyle = body; g.fillRect(x, y, w, cell); g.fillRect(x, y, cell, w * 0.7);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + cell, y); g.lineTo(x + cell, y + cell * 0.55); g.arc(x + cell / 2 + w / 2, y + cell * 0.55, cell / 2 - w / 2, 0, Math.PI, true); g.closePath(); g.fill();
        g.fillStyle = edge; g.fillRect(x, y - 3, cell, 3);
        const k = Math.floor(r() * 3), m = 8;
        if (k < 2) for (let q = 0; q < m; q++) { const sx = x + w + q * (cell - w) / m, sy = y + (k ? cell * 0.95 - q * cell * 0.95 / m : q * cell * 0.95 / m); g.fillStyle = body; g.fillRect(sx, sy, (cell - w) / m + 1, cell * 0.09); g.fillStyle = edge; g.fillRect(sx, sy, (cell - w) / m, 3); }
        else { g.fillStyle = edge; g.fillRect(x, y + cell * 0.66, cell, 3); for (let q = 0; q < 7; q++) g.fillRect(x + q * cell / 7, y + cell * 0.55, 2, cell * 0.11); }
      }
    };
    layer(12, s / 11, '#1c2442', '#3a4670', 17);
    layer(5, s / 4.4, '#2a3260', '#7c8ac0', 60);
    // 段の見える長い階段。上り下りと、その先の踊り場
    for (let i = 0; i < 46; i++) {
      const x = r() * s, y = r() * s, dx = (i & 1 ? 1 : -1) * 15, dy = 11, n = 8 + Math.floor(r() * 9), side = i % 5 === 0;
      const at = (q) => (side ? [x - q * dy, y + q * dx] : [x + q * dx, y - q * dy]);
      g.save(); g.lineJoin = 'round';
      g.fillStyle = '#4a5488'; g.beginPath(); g.moveTo(...at(0)); g.lineTo(...at(n)); const [ex, ey] = at(n), [sx, sy] = at(0); g.lineTo(ex, ey + 30); g.lineTo(sx, sy + 30); g.fill();
      for (let q = 0; q < n; q++) { const [px, py] = at(q); g.fillStyle = '#aab6ec'; g.fillRect(px - 9, py - 12, 18, 5); g.fillStyle = '#6a76ac'; g.fillRect(px - 9, py - 7, 18, 8); }
      g.fillStyle = '#7c8ac0'; g.fillRect(ex - 34, ey - 6, 68, 9); g.fillRect(sx - 34, sy - 6, 68, 9);
      g.restore();
    }
    for (let i = 0; i < 16; i++) { g.fillStyle = '#ffc878'; const x = r() * s, y = r() * s; g.fillRect(x, y, 6, 10); }
  }),
  // 朝の空と、遠くの町
  morning: () => pic('morningsky', 1024, (g, s, r) => {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0.2, '#4890e0'); q.addColorStop(0.5, '#a8d8ff'); q.addColorStop(0.68, '#ffe8c0'); q.addColorStop(1, '#ffc0a0');
    g.fillStyle = q; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 26; i++) { const x = r() * s, y = s * 0.2 + r() * s * 0.4, w = 30 + r() * 50; for (let k = -1; k < 2; k++) dot(g, x + k * w * 0.7, y + Math.abs(k) * w * 0.12, w * (k ? 0.6 : 1), w * (k ? 0.26 : 0.44), 0); }
    for (const [y0, wall, roof, n] of [[0.66, '#e8c8d8', '#b890c0', 34], [0.73, '#fff0d8', '#d87860', 24]]) for (let i = 0; i < n; i++) { const x = i * s / n + r() * 20, w = s / n * (0.7 + r() * 0.5), y = s * (y0 + r() * 0.06); g.fillStyle = wall; g.fillRect(x, y, w, s - y); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + w / 2, y - w * 0.7); g.lineTo(x + w + 5, y); g.fill(); g.fillStyle = '#7898c0'; g.fillRect(x + w * 0.35, y + 12, w * 0.3, w * 0.4); }
  }),
  // 寝顔。画面の向き(上が額)で描き、面へ投影して貼る
  face: () => pic('face', 1024, (g, s, r) => {
    const k = s / (FSPAN * 2), X = (x) => (x + FSPAN) * k, Y = (y) => (FSPAN - y) * k;
    const glow = (x, y, rx, ry, c) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${c})`); q.addColorStop(1, `rgba(${c.replace(/[^,]+$/, '0')})`); g.save(); g.translate(X(x), Y(y)); g.scale(rx * k, ry * k); g.fillStyle = q; dot(g, 0, 0, 1); g.restore(); };
    const curve = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(pts[0]), Y(pts[1])); g.bezierCurveTo(X(pts[2]), Y(pts[3]), X(pts[4]), Y(pts[5]), X(pts[6]), Y(pts[7])); g.stroke(); };
    g.fillStyle = '#17142e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) { g.fillStyle = ['#23204a', '#1c2a40', '#2c1c48'][i % 3]; dot(g, r() * s, r() * s, 26 + r() * 20, 12 + r() * 10, r() * 3); }
    const egg = () => { g.beginPath(); for (let i = 0; i <= 120; i++) { const y = FH * Math.cos(i / 120 * TAU), w = eggHalf(y) * (i <= 60 ? 1 : -1); g.lineTo(X(w), Y(y)); } g.closePath(); };
    g.fillStyle = '#ffd0b4'; egg(); g.fill();
    g.save(); egg(); g.clip();
    for (let w = 1.5; w > 0.1; w -= 0.2) { g.strokeStyle = 'rgba(190,80,90,.09)'; g.lineWidth = w * k; egg(); g.stroke(); }
    glow(0, 2.6, 2.4, 1.6, '255,240,222,.9'); glow(0, -3.5, 1, 0.6, '255,238,220,.8');
    for (const q of [-1, 1]) { glow(q * 1.85, -0.75, 1.25, 1, '255,90,110,.8'); glow(q * 1.45, 0.75, 1.15, 0.7, '186,104,150,.55'); }
    // 眉と、閉じたまぶた、長いまつげ
    for (const q of [-1, 1]) {
      curve([q * 0.55, 1.5, q * 1.1, 2.02, q * 1.8, 2.0, q * 2.5, 1.45], '#6a3440', 0.2);
      curve([q * 0.55, 0.85, q * 0.9, 1.45, q * 2, 1.45, q * 2.4, 0.8], 'rgba(150,70,90,.6)', 0.07);
      curve([q * 0.5, 0.72, q * 0.95, 0.12, q * 1.9, 0.12, q * 2.45, 0.72], '#2a1018', 0.24);
      for (let i = 0; i < 7; i++) { const t = 0.06 + i * 0.148, u = 1 - t, bx = u * u * u * 0.5 + 3 * u * u * t * 0.95 + 3 * u * t * t * 1.9 + t * t * t * 2.45, by = u * u * u * 0.72 + 3 * u * t * 0.12 + t * t * t * 0.72; curve([q * bx, by, q * (bx + 0.02), by - 0.2, q * (bx + (t - 0.4) * 0.3), by - 0.36, q * (bx + (t - 0.4) * 0.55), by - 0.45], '#2a1018', 0.085); }
    }
    // 鼻
    glow(0, -0.2, 0.22, 1.1, '255,244,228,1'); glow(0, -1.45, 0.75, 0.3, '170,70,70,.75');
    for (const q of [-1, 1]) { curve([q * 0.3, 0.9, q * 0.25, 0.2, q * 0.3, -0.4, q * 0.45, -0.85], 'rgba(176,84,80,.55)', 0.12); curve([q * 0.45, -0.75, q * 0.8, -0.9, q * 0.7, -1.35, q * 0.2, -1.22], '#a04a50', 0.11); g.fillStyle = '#7a2a34'; dot(g, X(q * 0.24), Y(-1.24), 0.13 * k, 0.07 * k, q * 0.4); }
    // 唇
    g.fillStyle = '#c81238'; g.beginPath(); g.moveTo(X(-1.2), Y(-2.3)); g.bezierCurveTo(X(-0.7), Y(-2.1), X(-0.45), Y(-1.8), X(0), Y(-2.05)); g.bezierCurveTo(X(0.45), Y(-1.8), X(0.7), Y(-2.1), X(1.2), Y(-2.3)); g.bezierCurveTo(X(0.6), Y(-3.15), X(-0.6), Y(-3.15), X(-1.2), Y(-2.3)); g.fill();
    curve([-1.2, -2.3, -0.5, -2.45, 0.5, -2.45, 1.2, -2.3], '#700820', 0.1); glow(0.1, -2.68, 0.5, 0.17, '255,190,190,.9');
    // 生えぎわ
    g.fillStyle = '#4a2468'; g.beginPath(); g.moveTo(X(-4), Y(1.3)); g.bezierCurveTo(X(-2.6), Y(3.4), X(-1), Y(2.7), X(0.3), Y(3.45)); g.bezierCurveTo(X(1.6), Y(2.7), X(2.8), Y(3.2), X(4), Y(1.2)); g.lineTo(X(4), Y(5)); g.lineTo(X(-4), Y(5)); g.fill();
    g.restore();
    g.strokeStyle = '#8a3a50'; g.lineWidth = 0.09 * k; egg(); g.stroke();
  }),
  blob: () => pic('blob', 128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.55, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }),
  // 下の世界にたなびく霞の模様
  swirl: () => pic('swirl', 512, (g, s, r) => {
    g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, R = 20 + r() * 70, a = r() * TAU; g.strokeStyle = r() < 0.55 ? 'rgba(255,255,255,.5)' : 'rgba(80,80,80,.28)'; g.lineWidth = 6 + r() * 20; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.arc(x + dx, y + dy, R, a, a + 1.6 + r()); g.stroke(); } }
    speckle(g, s, r, 260, ['#ffffff', '#f0f0f0'], 0.6, 1.8);
  }),
  moon: () => pic('moon', 256, (g, s) => { const c = s / 2; g.clearRect(0, 0, s, s); g.fillStyle = '#fff3c0'; dot(g, c, c, c - 3); g.fillStyle = 'rgba(224,180,100,.55)'; for (const [x, y, a] of [[0.33, 0.35, 0.13], [0.62, 0.3, 0.08], [0.66, 0.64, 0.15], [0.35, 0.68, 0.07]]) dot(g, x * s, y * s, a * s); }),
  // 目玉。まん中の経度に虹彩
  eye: () => pic('eye', 1024, (g, s, r) => {
    g.fillStyle = '#f7f0e6'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(190,80,90,.3)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { let x = r() < 0.5 ? r() * s * 0.12 : s * (0.38 + r() * 0.62), y = s * (0.25 + r() * 0.5); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += r() * 40 - 20, y += r() * 36 - 18); g.stroke(); }
    const cx = s * 0.25, cy = s * 0.5; g.save(); g.translate(cx, cy); g.scale(0.5, 1);
    for (const [R, c] of [[190, '#2a3f5a'], [176, '#4f8a9a'], [120, '#7fbfae'], [86, '#d0a85a'], [66, '#14101c']]) { g.fillStyle = c; dot(g, 0, 0, R); }
    g.strokeStyle = 'rgba(230,250,230,.5)'; g.lineWidth = 3; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 72, Math.sin(a) * 72); g.lineTo(Math.cos(a + 0.05) * 168, Math.sin(a + 0.05) * 168); g.stroke(); }
    g.fillStyle = '#ffffff'; dot(g, -46, -56, 30); dot(g, 40, 40, 12); g.restore();
  }),
  dream: () => pic('dream', 256, (g, s, r) => {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#0c1060'); q.addColorStop(0.4, '#2430b0'); q.addColorStop(0.62, '#b040b0'); q.addColorStop(0.8, '#ff7080'); q.addColorStop(1, '#ffc040'); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) star(g, r() * s, r() * s * 0.6, 3 + r() * 7, '#fff6d0'); g.fillStyle = 'rgba(255,240,250,.7)'; for (let i = 0; i < 9; i++) dot(g, r() * s, s * (0.55 + r() * 0.3), 18 + r() * 26, 8 + r() * 8);
  }),
  // 淡い色の空と、花にかこまれた横顔
  profile: () => pic('profile', 1024, (g, s, r) => {
    g.clearRect(0, 0, s, s);
    const wash = (x, y, R, c) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
    for (let i = 0; i < 34; i++) { const a = r() * TAU, d = r() * s * 0.3; wash(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, s * (0.1 + r() * 0.12), ['#f6a0b8cc', '#f8d080cc', '#90c8e8cc', '#c8a0e8cc', '#a0d8b0cc'][i % 5]); }
    for (let i = 0; i < 190; i++) { const a = r() * TAU, d = s * (0.2 + r() * 0.24); flower(g, s / 2 + Math.cos(a) * d * 1.02, s * 0.5 + Math.sin(a) * d * 1.02, 16 + r() * 34, `hsla(${[340, 16, 44, 210, 275, 0][i % 6]},${70 + r() * 25}%,${58 + r() * 26}%,.9)`, '#6a3a50', 5 + (i % 4), r() * 3); }
    // 横顔(右向き)
    g.fillStyle = '#2f3a72'; g.beginPath(); g.moveTo(410, 850); g.bezierCurveTo(420, 720, 430, 690, 390, 620); g.bezierCurveTo(300, 500, 330, 300, 500, 270); g.bezierCurveTo(620, 260, 680, 340, 670, 420);
    g.bezierCurveTo(668, 460, 690, 480, 718, 528); g.bezierCurveTo(724, 544, 700, 548, 680, 552); g.bezierCurveTo(684, 570, 700, 578, 678, 592); g.bezierCurveTo(692, 610, 680, 616, 668, 622); g.bezierCurveTo(684, 690, 640, 700, 590, 688); g.bezierCurveTo(570, 730, 590, 790, 620, 850); g.fill();
    g.save(); g.clip(); for (let i = 0; i < 60; i++) wash(320 + r() * 400, 280 + r() * 560, 40 + r() * 70, ['#8a6ac0aa', '#4a90b0aa', '#c06a90aa'][i % 3]); g.restore();
    g.strokeStyle = '#ffe6d0'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(596, 452); g.quadraticCurveTo(626, 470, 656, 456); g.stroke(); g.beginPath(); g.moveTo(590, 420); g.quadraticCurveTo(624, 402, 658, 418); g.stroke();
    for (let i = 0; i < 26; i++) flower(g, 340 + r() * 240, 260 + r() * 130 - (i % 3) * 20, 20 + r() * 26, ['#ffb0c0', '#ffe090', '#ffffff', '#f08a70'][i % 4], '#8a4a30', 6, r() * 3);
  }),
};
// 寝顔は画面の上下左右で形を決め、面の上の場所へ戻して置く。FC は画面の上での顔の中心
const FW = 3.3, FH = 4.3, FSPAN = 6, FC = [-6.7, -3.15], SQ = Math.SQRT1_2, UP_XZ = 0.408, UP_Y = 0.816;
// 卵形。高さ y ごとの半幅(上が額、下が細いあご)
const eggHalf = (y) => { const t = clamp(y / FH, -1, 1); return FW * Math.pow(1 - t * t, t < 0 ? 0.62 : 0.45) * (t < 0 ? 1 + 0.12 * t : 1); };
const onScreen = (x, y, z) => [(x - z) * SQ - FC[0], y * UP_Y - (x + z) * UP_XZ - FC[1]];
const offScreen = (X, Y, h) => { let y = 9.4, x = 8, z = 18; for (let i = 0; i < 10; i++) { const sum = (y * UP_Y - Y - FC[1]) / UP_XZ, diff = (X + FC[0]) / SQ; x = (sum + diff) / 2; z = (sum - diff) / 2; y = h(x, z); } return [x, y, z]; };
const faceUV = (x, y, z) => { const [X, Y] = onScreen(x, y, z); return [(X + FSPAN) / (FSPAN * 2), (Y + FSPAN) / (FSPAN * 2)]; };
const breathY = (t) => 0.075 * Math.sin(t * 1.5);
function speckle2(g, r, x0, x1, y0, y1, c) { g.fillStyle = c; for (let i = 0; i < 90; i++) dot(g, mix(x0, x1, r()), mix(y0, y1, r()), 1.5 + r() * 2.5); }

const mat = (k, f) => () => once('mat-' + k, f);
const floorMat = (k, o) => mat('floor-' + k, () => phys({ map: P[k](), bumpMap: P[k](), bumpScale: 1.2, vertexColors: true, ...o }));
const M = {
  quilt: floorMat('quilt', { roughness: 0.85, sheen: 0.6 }), cobble: floorMat('cobble', { roughness: 0.38, clearcoat: 0.5, emissive: lin('#27306a'), emissiveIntensity: 0.18 }),
  wood: floorMat('wood', { roughness: 0.45, clearcoat: 0.4 }), stone: floorMat('stone', { roughness: 0.8 }), stair: floorMat('stair', { roughness: 0.8 }), sunny: floorMat('sunny', { roughness: 0.4, clearcoat: 0.5 }),
  face: mat('face', () => new THREE.MeshStandardMaterial({ map: P.face(), emissive: new THREE.Color('#ffffff'), emissiveMap: P.face(), emissiveIntensity: 0.18, roughness: 0.6, side: THREE.DoubleSide })),
  paint: mat('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })),
  gloss: mat('gloss', () => phys({ vertexColors: true, roughness: 0.24, clearcoat: 1 })),
  metal: mat('metal', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.75 })),
  stonework: mat('stonework', () => new THREE.MeshStandardMaterial({ map: P.stone(), vertexColors: true, roughness: 0.85 })),
  glow: mat('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5) })),
  wicker: mat('wicker', () => new THREE.MeshStandardMaterial({ map: P.wood(), color: '#e0b070', roughness: 0.7 })),
};
const halo = (color, o, r, flat = false) => { const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: P.blob(), color, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); if (flat) q.rotation.x = -Math.PI / 2; else q.quaternion.copy(FACING); return q; };
const haloField = (color, o, list) => { const q = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: P.blob(), color, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), list.length)); list.forEach((e, i) => { O.position.set(...e.p); if (e.flat) O.rotation.set(-Math.PI / 2, 0, 0); else O.quaternion.copy(FACING); O.scale.setScalar(e.s); O.updateMatrix(); q.setMatrixAt(i, O.matrix); }); return q; };

// ───── よく使う形
const BLOOM = ['#ff8fb0', '#ffc860', '#fff0d0', '#c49aff', '#ff7a5a', '#8ad0ff'];
const leafGeo = () => once('leaf', () => { const g = new THREE.BufferGeometry(), v = [0, 0, 0, 0.26, 0.08, 0.34, 0, 0.02, 0.8, -0.26, 0.08, 0.34, 0, 0.14, 0.36]; const f = [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0, 0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]; g.setAttribute('position', new THREE.Float32BufferAttribute(f.flatMap((i) => v.slice(i * 3, i * 3 + 3)), 3)); g.computeVertexNormals(); return tint(g, '#ffffff'); });
const bloomGeo = () => once('bloom', () => { const list = [tint(put(ball(0.3, 5, 3), [0, 0.06, 0]), '#ffd85a')]; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; list.push(tint(put(ball(0.34, 5, 3), [Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46], [0, -a, 0.25], [1.25, 0.35, 0.8]), '#ffffff')); } return mergeGeometries(list); });
const puffGeo = () => once('puff', () => tint(ball(1, 8, 6), '#ffffff'));
const grapes = () => once('grapes', () => { const r = rng(5), out = []; for (let k = 0; k < 15; k++) { const y = -k * 0.06, q = 0.32 * (1 - k / 18); out.push(tint(put(ball(0.19, 5, 3), [(r() - 0.5) * q * 2, y, (r() - 0.5) * q * 2]), ['#7a3f9a', '#9a5ab4', '#5b2f7a'][k % 3])); } out.push(tint(put(pole(0.03, 0.05, 0.3, 5), [0, 0.22, 0]), '#5a3a20')); return mergeGeometries(out); });
const fruitGeo = (kind) => once('fruit-' + kind, () => {
  const stem = tint(put(pole(0.025, 0.04, 0.28, 5), [0.03, 1.02, 0], [0, 0, -0.3]), '#5a3a20'), leaf = tint(put(leafGeo().clone(), [0.05, 0.98, 0], [0, 0.8, 0.3], 0.55), '#5a9a40');
  if (kind === 'apple') return mergeGeometries([paintBy(lathe([[0.02, 0.1], [0.34, 0], [0.62, 0.22], [0.72, 0.55], [0.6, 0.86], [0.3, 0.98], [0.02, 0.86]], 12), (x, y) => (y > 0.7 || x < -0.3 ? '#e8403a' : x > 0.35 ? '#f6b040' : '#d42a34')), stem, leaf]);
  if (kind === 'pear') return mergeGeometries([paintBy(lathe([[0.02, 0], [0.44, 0.04], [0.62, 0.36], [0.48, 0.66], [0.26, 0.92], [0.2, 1.06], [0.02, 1.1]], 12), (x) => (x < -0.2 ? '#c8d050' : '#f0d050')), put(stem.clone(), [0, 0.12, 0]), put(leaf.clone(), [0, 0.12, 0])]);
  if (kind === 'melon') return paintBy(put(ball(0.62, 16, 10), [0, 0.55, 0], [0, 0, 0], [1.1, 0.92, 1.1]), (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + 1) * 16) & 1 ? '#7ab850' : '#d8e890'));
  if (kind === 'pumpkin') { const g = ball(0.6, 20, 9), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const k = 1 + 0.12 * Math.abs(Math.sin(Math.atan2(A.getZ(i), A.getX(i)) * 4.5)); A.setXYZ(i, A.getX(i) * k * 1.15, A.getY(i) * 0.75 + 0.42, A.getZ(i) * k * 1.15); } g.computeVertexNormals(); return mergeGeometries([tint(g, '#ee8a2a'), put(stem.clone(), [0, -0.1, 0], [0, 0, 0], 1.0)]); }
  if (kind === 'radish') return mergeGeometries([paintBy(lathe([[0.02, -0.2], [0.14, 0.05], [0.42, 0.36], [0.36, 0.66], [0.02, 0.76]], 10), (x, y) => (y < 0.2 ? '#ffffff' : '#e83c6a')), ...[0, 1, 2].map((i) => tint(put(leafGeo().clone(), [0, 0.7, 0], [-1.1, i * 2.1, 0], 0.8), '#4a9a44'))]);
  return mergeGeometries(Array.from({ length: 20 }, (_, i) => { const a = i * 2.4, e = Math.acos(1 - (i + 0.5) / 20 * 1.1); return tint(put(ball(0.26, 6, 4), [Math.sin(e) * Math.cos(a) * 0.55, Math.cos(e) * 0.55 + 0.2, Math.sin(e) * Math.sin(a) * 0.55]), i % 5 ? '#6aa84a' : '#88c060'); })); // ブロッコリー
});
const FRUITS = ['apple', 'pear', 'melon', 'pumpkin', 'radish', 'green'];

// ───── 敷く場所の色(下の世界と霞)
const ZONES = [[3, 2, '#7a58a8'], [10, -1, '#3040a0'], [18, 8, '#232a80'], [20, 18, '#8a4a90'], [9, 18, '#4f8a58'], [-1, 19, '#a87a48'], [-2, 6, '#7a5238'], [-10, 6, '#5a5a90'], [-19, 1, '#e890b0'], [-19, -9, '#90cc80'], [34, 4, '#1a1a60'], [-28, 20, '#5a3a30'], [4, -14, '#30307a'], [-30, -18, '#88c0f0'], [16, 34, '#3a2a70']];
const zoneColor = (x, z, c) => { let sum = 0; const out = [0, 0, 0]; for (const [zx, zz, col] of ZONES) { const w = 1 / (((x - zx) ** 2 + (z - zz) ** 2) ** 2 + 30); c.set(col); out[0] += c.r * w; out[1] += c.g * w; out[2] += c.b * w; sum += w; } return c.setRGB(out[0] / sum, out[1] / sum, out[2] / sum); };

// ───── 部屋の家具。見た目は寝室と同じものを二度使う
const room = {
  wall(to, x0, z0, len, along, y, hue) { // 腰までの壁。along は 'x' か 'z'
    const n = Math.round(len / 0.5);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) * len / n, p = along === 'x' ? [x0 + t, y + 0.5, z0] : [x0, y + 0.5, z0 + t]; to.paint.push(tint(put(block(along === 'x' ? len / n : 0.12, 2.6, along === 'x' ? 0.12 : len / n), p), i & 1 ? hue[0] : hue[1])); if (i % 2 === 0) to.glow.push(tint(put(new THREE.OctahedronGeometry(0.09), [p[0] + (along === 'z' ? 0.08 : 0), y + 1 + 0.5 * ((i >> 1) % 2), p[2] + (along === 'x' ? 0.08 : 0)]), '#fff0b0')); }
    to.paint.push(tint(put(block(along === 'x' ? len : 0.2, 0.16, along === 'x' ? 0.2 : len), along === 'x' ? [x0 + len / 2, y + 1.86, z0] : [x0, y + 1.86, z0 + len / 2]), '#f6e0c8'));
  },
  window(to, p, ry, sky) { // 窓。sky は外の色
    const g = [], add = (l, geo, c) => l.push(tint(geo.applyMatrix4(place(p, [0, ry, 0])), c));
    add(to.glow, put(new THREE.PlaneGeometry(1.5, 1.6), [0, 0, 0.03]), sky);
    for (const x of [-0.8, 0, 0.8]) add(to.paint, put(block(x ? 0.14 : 0.07, 1.75, 0.14), [x, 0, 0.05]), '#fff2dc');
    for (const y of [-0.82, 0, 0.82]) add(to.paint, put(block(1.75, y ? 0.14 : 0.07, 0.14), [0, y, 0.05]), '#fff2dc');
    for (const x of [-1.08, 1.08]) for (let k = 0; k < 3; k++) add(to.paint, put(pole(0.1, 0.17, 1.9, 7), [x + (x < 0 ? k : -k) * 0.14, -0.05, 0.1]), k & 1 ? '#e8809a' : '#f4a0b0');
    add(to.paint, put(pole(0.05, 0.05, 2.7, 6), [0, 0.98, 0.14], [0, 0, Math.PI / 2]), '#d8a850');
    return g;
  },
  bed(to, x, y, z, ry) {
    const add = (geo, c) => to.paint.push(tint(geo.applyMatrix4(place([x, y, z], [0, ry, 0])), c));
    add(put(block(1.9, 0.45, 2.9), [0, 0.22, 0]), '#8a4a34'); add(put(block(1.8, 0.34, 2.8), [0, 0.6, 0]), '#fff6ea');
    add(put(block(1.86, 0.3, 1.9), [0, 0.74, 0.46]), '#6a78c8'); add(put(block(1.9, 0.1, 0.34), [0, 0.92, -0.42]), '#f0c8d8');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) add(put(new THREE.OctahedronGeometry(0.1), [-0.55 + i * 0.55, 0.92, -0.05 + j * 0.42], [0, 0.4, 0], [1, 0.3, 1]), '#ffe8a0');
    add(put(ball(0.5, 12, 8), [0, 0.86, -0.95], [0, 0, 0], [1.3, 0.45, 0.75]), '#ffffff');
    add(put(block(2, 1.3, 0.16), [0, 0.65, -1.5]), '#9a5a3c'); add(put(pole(0.99, 0.99, 0.16, 20), [0, 1.3, -1.5], [Math.PI / 2, 0, 0], [1, 1, 0.45]), '#9a5a3c');
    for (const s of [-1, 1]) add(put(ball(0.14, 8, 6), [s * 0.98, 1.4, -1.5]), '#e8b860');
  },
  shelf(to, x, y, z, ry) {
    const add = (geo, c) => to.paint.push(tint(geo.applyMatrix4(place([x, y, z], [0, ry, 0])), c)), r = rng(Math.round(x * 7 + z));
    for (const s of [-1, 1]) add(put(block(0.12, 1.9, 0.55), [s * 0.9, 0.95, 0]), '#8a4a34');
    for (let k = 0; k < 3; k++) { add(put(block(1.9, 0.1, 0.55), [0, 0.05 + k * 0.66, 0]), '#a05c3e'); for (let i = -0.78; i < 0.78;) { const w = 0.1 + r() * 0.12, h = 0.34 + r() * 0.2; add(put(block(w, h, 0.36), [i + w / 2, 0.1 + k * 0.66 + h / 2, 0.02]), BLOOM[Math.floor(r() * 6)]); i += w + 0.015; } }
  },
  lamp(to, x, y, z) {
    to.paint.push(tint(put(pole(0.05, 0.07, 1.3, 8), [x, y + 0.65, z]), '#d8a850'), tint(put(pole(0.28, 0.32, 0.08, 14), [x, y + 0.04, z]), '#d8a850'));
    to.glow.push(tint(put(pole(0.22, 0.46, 0.46, 14), [x, y + 1.5, z]), '#ffcf80'));
  },
};

const DREAM = { found: {} };

export default {
  ground: GROUND, dust: [0.05, 0.55, '#ffe6f4'],
  floor: { parlor: ['#ffffff', '#efe2ee'], station: ['#ffffff', '#d8d8f4'], fair: ['#f2d8f4', '#d8c0ec'], tower: ['#ffffff', '#f0dcd0'], court: ['#ffffff', '#e4d4bc'], slide: ['#ffffff', '#f4ead8'], sweets: ['#ffffff', '#f8ecd8'], bed: ['#ffffff', '#f6e8dc'], cloth: ['#cfc0a0', '#b8a888'] },
  trim: { color: '#f0c88a', metalness: 0.6, roughness: 0.3 },
  skirt: (w) => ({ court: 7, station: 3, tower: 3, parlor: 1.3, fair: 1.3, sweets: 1.6, slide: 6 })[w.cell.mat] ?? 0.7,
  mat: (n) => ({ parlor: M.quilt, fair: M.quilt, station: M.cobble, tower: M.wood, court: M.stone, slide: M.stair, sweets: M.quilt, face: M.face, bed: M.face, cloth: M.wood }[n] || M.quilt)(),
  side: (n) => once('side-' + n, () => {
    if (n === 'station') return new THREE.MeshStandardMaterial({ map: P.house(), emissiveMap: P.houseGlow(), emissive: lin('#ffffff'), emissiveIntensity: 1.1, roughness: 0.7, side: THREE.DoubleSide });
    const k = { court: 'arcade', slide: 'stone', tower: 'drawer', parlor: 'hem', fair: 'hem', sweets: 'hem' }[n] || 'hem';
    return new THREE.MeshStandardMaterial({ map: P[k](), color: n === 'slide' ? '#b89878' : n === 'sweets' ? '#ffd8c8' : '#ffffff', roughness: 0.75, side: THREE.DoubleSide });
  }),
  sheet(s, kit) {
    if (s.skin === 'face') {
      const g = sheetMesh(s, M.face(), M.face(), kit.anim, 0.02);
      g.traverse((o) => { if (o.material !== M.face()) return; const uv = o.geometry.attributes.uv; for (let n = 0; n < uv.count; n++) { const x = o.geometry.attributes.position.getX(n), z = o.geometry.attributes.position.getZ(n); uv.setXY(n, ...faceUV(x, o.geometry.attributes.position.getY(n), z)); } uv.needsUpdate = true; });
      kit.anim.push((t) => { g.position.y = breathY(t); });
      return g;
    }
    // 鎖の吊り橋。板と鎖が面のたわみについていく
    const g = new THREE.Group(), n = 26, planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.27, 0.12, 2.06), M.wicker(), n), links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.13, 0.035, 5, 10), M.metal(), 112);
    tint(links.geometry, '#8a8494'); const L = tint(new THREE.TorusGeometry(0.13, 0.035, 5, 10), '#a89ca8'); links.geometry = L;
    planks.castShadow = planks.receiveShadow = true; planks.frustumCulled = links.frustumCulled = false; g.add(planks, links);
    const at = (u, v) => { if (!s.V) return s.at(u, v); const i = Math.min(s.nu - 1, Math.floor(u * s.nu)), f = u * s.nu - i, j = Math.round(v * s.nv), a = s.pts[j * (s.nu + 1) + i], b = s.pts[j * (s.nu + 1) + i + 1]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; };
    kit.anim.push(() => {
      for (let k = 0; k < n; k++) { const p = at((k + 0.5) / n, 0.5), q = at(Math.min(1, (k + 1) / n), 0.5), o = at(k / n, 0.5); O.position.set(p[0], p[1] - 0.065, p[2]); O.rotation.set(0, 0, Math.atan2(o[1] - q[1], o[0] - q[0])); O.scale.setScalar(1); O.updateMatrix(); planks.setMatrixAt(k, O.matrix); }
      for (let k = 0; k < 112; k++) { const side = k % 2, u = (k >> 1) / 55, p = at(u, side); O.position.set(p[0], p[1] + 0.02 + 0.66 * (1 - Math.sin(Math.PI * u) * 0.45), p[2] + (side ? 0.07 : -0.07)); O.rotation.set((k >> 1) & 1 ? Math.PI / 2 : 0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); links.setMatrixAt(k, O.matrix); }
      planks.instanceMatrix.needsUpdate = links.instanceMatrix.needsUpdate = true;
    });
    return g;
  },
  rails(list) {
    const g = new THREE.Group(), to = {}, add = (k, m, geo, c) => (to[k + ':' + m] ||= []).push(tint(geo, c));
    let n = 0;
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], [x, y, z] = q.c, M4 = (geo) => geo.applyMatrix4(X);
      const zone = x > 2.9 && x < 14.1 && z > 13.9 && z < 22.1 ? 'face' : x < 3.1 && y > 9 && y < 16 ? 'prison' : y > 17 ? 'morning' : y < 9.5 && z < 12 ? 'street' : 'room';
      const posts = Math.max(1, Math.round(L / 1.1)), PX = Array.from({ length: posts + 1 }, (_, i) => -L / 2 + i * L / posts);
      if (zone === 'face') continue;
      if (zone === 'face') { // つると葉とぶどう。鎖の橋は別に描く
        add('face', 'paint', M4(put(pole(0.07, 0.07, L, 6), [0, h - 0.1, 0], [0, 0, Math.PI / 2])), '#4f7a34');
        for (let a = -L / 2; a <= L / 2; a += 0.27, n++) add('face', 'paint', M4(put(leafGeo().clone(), [a, -h * 0.2 + (n % 3) * 0.14, ((n * 7) % 5 - 2) * 0.03], [(n % 4) * 0.4 - 0.6, n * 2.4, 0.2], 0.38 + (n % 3) * 0.08)), ['#6aa844', '#3f8a44', '#96c04a'][n % 3]);
        add('face', 'gloss', M4(put(ball(0.15, 8, 6), [-L / 4, h - 0.02, 0])), n % 2 ? '#e8364e' : '#8a4aa8');
      } else if (zone === 'prison') {
        if (x < -4.1 && x > -11.9) continue;
        for (const a of PX) add('prison', 'metal', M4(put(block(0.1, h * 2, 0.1), [a, 0, 0])), '#6a5a50');
        for (const e of [h - 0.05, -0.05]) add('prison', 'metal', M4(put(pole(0.035, 0.035, L, 6), [0, e, 0], [0, 0, Math.PI / 2])), '#8a7460');
        for (const a of PX) add('prison', 'metal', M4(put(new THREE.OctahedronGeometry(0.11), [a, h + 0.08, 0])), '#c8a060');
      } else if (zone === 'street') {
        add('street', 'metal', M4(put(pole(0.04, 0.04, L, 6), [0, h - 0.04, 0], [0, 0, Math.PI / 2])), '#7a86d8');
        for (let a = -L / 2; a <= L / 2 + 0.01; a += 0.36) { add('street', 'metal', M4(put(pole(0.025, 0.025, h * 2, 5), [a, 0, 0])), '#4a54a0'); add('street', 'gloss', M4(put(ball(0.05, 6, 5), [a, h + 0.02, 0])), '#ffd880'); }
      } else {
        const c = zone === 'morning' ? ['#fff6e8', '#f0b060'] : ['#b86a48', '#f0c880'];
        add(zone, 'gloss', M4(put(pole(0.06, 0.06, L, 8), [0, h - 0.04, 0], [0, 0, Math.PI / 2])), c[0]);
        for (const a of PX) { add(zone, 'gloss', M4(put(pole(0.045, 0.07, h * 2, 7), [a, 0, 0])), c[0]); add(zone, 'gloss', M4(put(ball(0.09, 8, 6), [a, h + 0.07, 0])), c[1]); }
        for (let a = -L / 2 + 0.25; a < L / 2 - 0.1; a += 0.28) add(zone, 'gloss', M4(put(pole(0.025, 0.025, h * 2 - 0.1, 5), [a, -0.05, 0])), c[0]);
      }
    }
    for (const [k, l] of Object.entries(to)) g.add(joined(l, M[k.split(':')[1]]()));
    return g;
  },
  mover(m, kit) {
    const g = new THREE.Group(), follow = () => kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    if (m.skin === 'lamp') { // 花の街灯
      const l = [tint(tube([[0, 0, 0], [0, 0.7, 0], [-0.05, 1.25, -0.05], [-0.22, 1.55, -0.22]], 0.09, 14, 7), '#3f8a6a'), tint(put(pole(0.28, 0.32, 0.14, 12), [0, 0.07, 0]), '#2f6a58'), tint(put(leafGeo().clone(), [0, 0.45, 0], [-0.5, 2.6, 0], 0.55), '#4fa070'), tint(put(leafGeo().clone(), [0, 0.75, 0], [-0.5, -0.9, 0], 0.45), '#6ab880')];
      g.add(joined(l, M.paint()));
      const petals = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; petals.push(tint(put(ball(0.2, 8, 6), [-0.22 + Math.cos(a) * 0.17, 1.5, -0.22 + Math.sin(a) * 0.17], [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45], [0.75, 1.55, 0.75]), '#ff9a70')); }
      petals.push(tint(put(ball(0.19, 10, 8), [-0.22, 1.66, -0.22]), '#fff2b0'));
      const bud = joined(petals, M.glow(), false), aura = halo('#ffb060', 0.45, 1); aura.position.set(-0.22, 1.6, -0.22); const pool = halo('#ffb870', 0.4, 1.5, true); pool.position.y = 0.03; g.add(bud, aura, pool); g.position.set(m.x, m.y, m.z); return g;
    }
    if (m.skin === 'apple') { g.add(many(fruitGeo('apple'), M.gloss(), [{ p: [0, 0, 0], s: 0.45 }], true)); follow(); kit.anim.push((t) => { g.rotation.y = Math.sin(t * 1.4) * 0.5; }); return g; }
    if (m.skin === 'ironball') { // 鎖の下がった鉄の玉
      const l = [tint(put(ball(0.34, 14, 10), [0, 0.34, 0]), '#5a5462')]; for (let k = 0; k < 7; k++) l.push(tint(put(new THREE.TorusGeometry(0.09, 0.026, 5, 10), [0, 0.76 + k * 0.15, 0], [0, k & 1 ? Math.PI / 2 : 0, 0]), '#8a7a70'));
      g.add(joined(l, M.metal())); follow(); return g;
    }
    if (m.skin === 'block') { // 毛糸玉
      const l = [tint(put(ball(0.38, 14, 10), [0, 0.38, 0]), '#3ac0b0')]; for (let k = 0; k < 6; k++) l.push(tint(put(new THREE.TorusGeometry(0.39, 0.02, 4, 24), [0, 0.38, 0], [k * 0.7, k * 1.3, k * 0.4]), k & 1 ? '#a0f0e0' : '#1a7a78'));
      l.push(tint(tube([[0.3, 0.1, 0.2], [0.6, 0.03, 0.5], [0.3, 0.03, 0.9], [0.7, 0.03, 1.2]], 0.025, 20, 4), '#3ac0b0')); g.add(joined(l, M.paint())); follow(); return g;
    }
    if (m.skin === 'record') { // 回る音盤
      const l = [tint(put(pole(m.r, m.r, 0.08, 40), [0, -0.045, 0]), '#2a2238'), tint(put(pole(m.r * 0.36, m.r * 0.36, 0.01, 24), [0, 0.001, 0]), '#f0a860'), tint(put(pole(0.07, 0.07, 0.1, 8), [0, 0.0, 0]), '#e8d8b0')];
      for (const q of [0.5, 0.66, 0.82, 0.96]) l.push(tint(put(new THREE.TorusGeometry(m.r * q, 0.008, 3, 48), [0, -0.004, 0], [Math.PI / 2, 0, 0]), '#8a7ab0'));
      for (let k = 0; k < 2; k++) l.push(tint(put(new THREE.OctahedronGeometry(0.1), [Math.cos(k * 2.6) * m.r * 0.22, 0.005, Math.sin(k * 2.6) * m.r * 0.22], [0, 0, 0], [1, 0.1, 1]), '#fff0c0'));
      g.add(joined(l, M.gloss(), false)); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; }); return g;
    }
    if (m.skin === 'eyeballoon') {
      const l = [tint(put(block(m.hw * 2, 0.14, m.hd * 2), [0, -0.07, 0]), '#c89060')];
      for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) l.push(tint(put(pole(0.035, 0.035, 0.34, 5), s < 0 ? [s * m.hw, 0.17, k * 0.29] : [k * 0.29, 0.17, -m.hd]), '#a87040'));
      l.push(tint(put(block(0.09, 0.09, m.hd * 2), [-m.hw, 0.36, 0]), '#e0a860'), tint(put(block(m.hw * 2, 0.09, 0.09), [0, 0.36, -m.hd]), '#e0a860'), tint(put(pole(0.3, 0.1, 0.7, 10), [0, -0.5, 0]), '#d8a850'));
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1]]) l.push(tint(tube([[x * m.hw, 0.3, z * m.hd], [x * 0.7 - 0.35, 2.1, z * 0.7 - 0.35], [x * 0.35 - 0.7, 3, z * 0.35 - 0.7]], 0.02, 10, 4), '#f0e0c0'));
      g.add(joined(l, M.paint()));
      // 目玉と、閉じていくまぶた
      const head = new THREE.Group(), R = 1.55, eye = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshPhysicalMaterial({ map: P.eye(), roughness: 0.14, clearcoat: 1, emissive: lin('#403848'), emissiveIntensity: 0.4 }));
      const skin = phys({ color: '#b889b8', roughness: 0.55, sheen: 1, sheenColor: lin('#ffd8e8'), side: THREE.DoubleSide });
      const lid = (up) => { const o = new THREE.Group(), cap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 32, 12, 0, TAU, up ? 0 : Math.PI / 2, Math.PI / 2), skin), rim = new THREE.Mesh(new THREE.TorusGeometry(R * 1.05, 0.06, 6, 48).rotateX(Math.PI / 2), M.metal()); tint(rim.geometry, '#5a3a5a'); rim.geometry = tint(new THREE.TorusGeometry(R * 1.05, 0.06, 6, 48).rotateX(Math.PI / 2), '#5a3a5a'); cap.castShadow = false; o.add(cap, rim);
        if (up) { const lash = []; for (let k = -6; k <= 6; k++) { const a = k * 0.13, q = R * 1.09; lash.push(tint(tube([[Math.sin(a) * q, 0.02, Math.cos(a) * q], [Math.sin(a) * q * 1.08, -0.22, Math.cos(a) * q * 1.08], [Math.sin(a * 1.2) * q * 1.17, -0.34, Math.cos(a * 1.2) * q * 1.17]], 0.035, 6, 4), '#3a1a3a')); } o.add(joined(lash, M.paint(), false)); }
        return o; };
      const top = lid(true), low = lid(false), face = new THREE.Group(); face.add(eye, top, low); eye.rotation.y = 0; head.add(face); head.position.set(-0.75, 4.4, -0.75); face.rotation.y = FACE;
      const tail = joined([0, 1, 2, 3, 4].map((k) => tint(tube([[0, 1.3, 0], [Math.cos(k * 1.26) * 0.9, 1.9, Math.sin(k * 1.26) * 0.9], [Math.cos(k * 1.26) * 0.2, 2.45, Math.sin(k * 1.26) * 0.2]], 0.035, 12, 4), '#8a5a8a')), M.paint(), false); tail.position.y = 0.3; head.add(tail);
      g.add(head);
      let gone = 0;
      kit.anim.push((t, w) => {
        g.position.set(m.px, m.py, m.pz); gone += ((w.ball.y > 19 && w.ball.z < -6.3 ? 1 : 0) - gone) * 0.012; head.position.x = -0.75 - gone * 9; const shut = ease(0.35, 0.93, m.s), blink = Math.max(0, Math.sin(t * 0.9)) ** 60, k = Math.min(1, Math.max(shut, blink));
        top.rotation.x = mix(-1.15, 0.08, k); low.rotation.x = mix(1.05, -0.02, k); head.position.y = 4.4 + gone * 18 + 0.12 * Math.sin(t * 1.2);
        eye.rotation.y = -0.02 + 0.16 * Math.sin(t * 0.5); eye.rotation.z = 0.1 * Math.sin(t * 0.37);
      });
      return g;
    }
    return null;
  },
  float(f, kit) { // 沈む布団の渦、天井の穴、寝息
    const g = new THREE.Group(), x = f.x + f.w / 2, z = f.z + f.d / 2, down = f.v > 0, H = f.y0 - f.y1;
    const kind = f.v === undefined ? '' : f.y0 > 16 ? 'ceiling' : down ? 'sink' : 'breath';
    const r = rng(f.x * 13 + 7), n = kind === 'breath' ? 46 : 38;
    const bits = fx(new THREE.InstancedMesh(kind === 'breath' ? bloomGeo() : new THREE.OctahedronGeometry(0.5), kind === 'breath' ? M.paint() : M.glow(), n)), c = new THREE.Color(); bits.frustumCulled = false;
    const seed = Array.from({ length: n }, (_, i) => ({ a: r() * TAU, d: 0.35 + r() * 0.65, p: r(), s: 0.1 + r() * 0.12 }));
    seed.forEach((q, i) => bits.setColorAt(i, c.set(kind === 'breath' ? BLOOM[i % 6] : ['#ffe9a0', '#ffc0e0', '#b0d0ff'][i % 3]))); g.add(bits);
    const rings = []; const R = Math.min(f.w, f.d) / 2;
    for (let k = 0; k < 4; k++) { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 5, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: kind === 'breath' ? '#fff0f6' : '#d8c0ff', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }))); rings.push(o); g.add(o); }
    const rise = kind === 'breath';
    kit.anim.push((t) => {
      rings.forEach((o, k) => { const q = (t * (rise ? 0.55 : 0.3) + k / 4) % 1, y = rise ? mix(f.y1 + 1.2, f.y0, q) : mix(f.y0 - 0.6, f.y1 + 0.3, q); o.position.set(x, y, z); o.scale.setScalar(rise ? 0.45 + q * 0.7 : 1 - q * 0.45); o.material.opacity = Math.sin(q * Math.PI) * (rise ? 0.7 : 0.42); });
      seed.forEach((e, i) => { const q = (t * (rise ? 0.42 : 0.16) + e.p) % 1, y = rise ? mix(f.y1 + 1.4, f.y0 + 0.6, q) : mix(f.y0, f.y1 + 0.2, q), a = e.a + t * (rise ? 1.6 : 0.7) + q * 4, d = R * e.d * (rise ? 0.4 + q * 0.9 : 1.15 - q * 0.6); O.position.set(x + Math.cos(a) * d, y, z + Math.sin(a) * d); O.rotation.set(a, a * 0.7, 0.3); O.scale.setScalar(e.s * Math.sin(q * Math.PI) * (rise ? 1.6 : 1)); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); });
      bits.instanceMatrix.needsUpdate = true;
    });
    if (kind === 'ceiling') { // 天井にあいた窓。同じ夜の光がもれる
      const to = { paint: [], glow: [] }, y = 17.9, cx = x, cz = z;
      for (const [w, d, dx, dz] of [[3.4, 0.3, 0, -2], [3.4, 0.3, 0, 2], [0.3, 4.3, -1.7, 0], [0.3, 4.3, 1.7, 0]]) to.paint.push(tint(put(block(w, 0.22, d), [cx + dx, y, cz + dz]), '#f6e0c8'));
      for (const [dx, dz] of [[-1.7, -2], [1.7, -2], [-1.7, 2], [1.7, 2]]) to.glow.push(tint(put(new THREE.OctahedronGeometry(0.2), [cx + dx, y + 0.3, cz + dz]), '#ffe9a0'));
      g.add(joined(to.paint, M.paint(), false), joined(to.glow, M.glow(), false)); const a = halo('#b8a0ff', 0.55, 3); a.position.set(cx - 0.8, 17.4, cz - 0.8); g.add(a);
    }
    return g;
  },
  goal(G, kit) { // まくらと、朝の光の輪
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const pillow = joined([tint(put(ball(1, 20, 10), [x, G.h - 0.03, z], [0, 0, 0], [1.3, 0.1, 0.85]), '#fff8f0'), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => tint(put(ball(0.12, 8, 6), [x + a * 1.02, G.h + 0.04, z + b * 0.64]), '#f0b860'))], M.paint(), false);
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.045, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.4, 0.9) }))), glow = halo('#ffd890', 0.55, 2.3, true); glow.position.set(x, G.h + 0.14, z); ring.position.set(x, G.h + 0.2, z);
    g.add(pillow, ring, glow); kit.anim.push((t) => { ring.scale.setScalar(1 + 0.06 * Math.sin(t * 2.4)); }); return g;
  },
  check(c, i, kit) { // 通ると咲く夜の花
    const g = new THREE.Group(), x = c.x + 0.3, z = c.z + 0.3, stem = joined([tint(put(pole(0.035, 0.05, 0.9, 6), [0, 0.45, 0]), '#5a9a6a'), tint(put(leafGeo().clone(), [0, 0.3, 0], [-0.4, 0.9, 0], 0.45), '#6ab87a')], M.paint());
    const m = new THREE.MeshStandardMaterial({ color: '#8a80b0', emissive: lin('#ffb0d0'), emissiveIntensity: 0, roughness: 0.4 }), head = new THREE.Mesh(bloomGeo().clone(), m); head.geometry.deleteAttribute('color'); head.position.y = 0.95;
    const glow = halo('#ffc0e0', 0.45, 0.7); glow.position.y = 1.05; let k = 0;
    g.add(stem, head, glow); g.position.set(x, c.h, z);
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; head.scale.setScalar(0.22 + k * 0.28); head.rotation.y = t * 0.4; m.emissiveIntensity = k * 1.3; glow.scale.setScalar(k + 0.001); });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#181450'], [0.3, '#3a3480'], [0.5, '#8a68b0'], [0.62, '#d890b0'], [0.72, '#6a5098'], [1, '#181440']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 260; k++) star(g, r() * W, r() * H * 0.55, 1 + r() * r() * 7, '#fff4d8');
    for (let k = 0; k < 14; k++) glow(r() * W, H * (0.3 + r() * 0.35), W * (0.04 + r() * 0.08), ['255,190,220', '170,200,255', '255,225,170'][k % 3], 0.7, 0.45);
  },
  mood: (() => {
    // 0 寝室 1 夜の通り 2 もういちどの寝室 3 寝顔 4 牢獄 5 吊り橋と空 6 朝
    const HAZE = ['#3a2860', '#101848', '#4a2458', '#2a5a48', '#18222e', '#8a6a90', '#a8d4f8'];
    const SUN = ['#ffd8c0', '#9ab0ff', '#ffc8e8', '#fff0c8', '#c8dcff', '#ffd0e0', '#fff0d0'];
    const SKY = ['#ffffff', '#8090d8', '#e8b0e8', '#d8f0c8', '#8a9cb0', '#ffe0f0', '#e0f4ff'];
    const POW = [2.5, 1.7, 2.3, 2.9, 2.8, 2.6, 2.7], ENV = [0.6, 0.45, 0.6, 0.66, 0.5, 0.75, 0.8], BLOOMS = [0.4, 0.45, 0.4, 0.28, 0.32, 0.36, 0.2], HEMI = [0.9, 0.9, 0.9, 0.9, 0.8, 1.1, 1.2];
    const lerp3 = (a, b, k, c) => c.set(a).lerp(new THREE.Color(b), k);
    const zone = (p) => p.y > 17 && p.z < -4 ? 6 : p.x < -12 ? (p.y > 10.6 || p.z < 3 ? 5 + ease(12, 19, p.y) * 0.9 : 4.7) : p.x < -4.5 ? 5 : p.x < 3.2 && p.z > 3 && p.y < 15.6 && p.y > 9 ? 4 : p.x >= 3 && p.x < 14 && p.z > 13 ? 3 : p.z > 12.5 && p.x >= 14 ? 2 : p.y < 10.5 && p.x > 5.5 && p.z < 12.5 ? 1 : 0;
    let p = 0; const c = new THREE.Color();
    return (t, w, { sun, rim, haze, bloom, scene, ball: b, camera, dt }) => {
      const to = zone(b.position), k = Math.min(1, (dt || 0.016) * 1.7); p = Math.abs(to - p) > 4 ? to : p + (to - p) * k;
      const i = Math.min(5, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f);
      haze.color.copy(lerp3(HAZE[i], HAZE[i + 1], f, c)); sun.color.copy(lerp3(SUN[i], SUN[i + 1], f, c)); sun.intensity = at(POW); if (rim) rim.intensity = at(HEMI) * 1.4;
      if (camera) { const fov = b.position.y > 19 ? mix(30, 22, ease(3, 7.5, -b.position.z)) : 30; if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); } }
      if (scene) scene.environmentIntensity = at(ENV); if (bloom) bloom.strength = at(BLOOMS);
      if (made['mat-under-world']) made['mat-under-world'].color.copy(lerp3(SKY[i], SKY[i + 1], f, c));
    };
  })(),
  react(e, { burst, sound, world }) {
    const b = world.ball, at = { x: b.x, y: b.y, z: b.z };
    if (e.type === 'warp') { sound.play('ding', 1, 'warp'); burst(at, 50, 3, ['#ffe9a0', '#ffc0e0', '#b0d0ff', '#ffffff'], 1); return true; }
    if (e.type === 'secret') { sound.play('tip', 1, 'secret'); burst(at, 40, 2.6, BLOOM, 1.2); return true; }
  },
  build(kit) {
    const { group, anim, world } = kit, r = rng(31), face = world.stage.faceH;
    const zones = {}, bin = (z) => (zones[z] ||= { paint: [], gloss: [], glow: [], metal: [], stonework: [] });
    const still = (o) => { o.traverse((q) => { q.castShadow = false; }); group.add(o); return o; };
    const found = (w, id) => (w.yume && w.yume.found[id] !== undefined ? w.t - w.yume.found[id] : -1);

    // ───── 下の世界。場所ごとに色が移る、もやの海
    const sea = new THREE.PlaneGeometry(280, 280, 100, 100).rotateX(-Math.PI / 2).translate(0, GROUND, 8), A = sea.attributes.position, col = new Float32Array(A.count * 3), c = new THREE.Color();
    for (let i = 0; i < A.count; i++) { zoneColor(A.getX(i), A.getZ(i), c).toArray(col, i * 3); sea.attributes.uv.setXY(i, A.getX(i) / 17, A.getZ(i) / 17); A.setY(i, GROUND + Math.sin(A.getX(i) * 0.5) * Math.cos(A.getZ(i) * 0.4) * 0.5); }
    sea.setAttribute('color', new THREE.BufferAttribute(col, 3)); sea.computeVertexNormals();
    const under = once('mat-under-world', () => new THREE.MeshStandardMaterial({ map: P.swirl(), vertexColors: true, roughness: 0.95 }));
    const seaMesh = new THREE.Mesh(sea, under); seaMesh.receiveShadow = true; seaMesh.renderOrder = -20; group.add(seaMesh);
    // もくもくと浮く雲
    const cells = [...kit.lv.cells.values()], near = (x, z, d) => cells.some((q) => Math.abs(q.x + 0.5 - x) < d && Math.abs(q.z + 0.5 - z) < d) || (x > 1 && x < 16 && z > 12 && z < 24) || (x > -13 && x < -3 && z > 2 && z < 10);
    const puffs = {};
    for (let k = 0; k < 150; k++) {
      const x = -34 + r() * 66, z = -26 + r() * 62, y = GROUND + 0.3 + r() * r() * 5, s = 0.8 + r() * 1.9; if (near(x, z, 2.2) && y > 3) continue;
      zoneColor(x, z, c).lerp(new THREE.Color('#ffffff'), 0.22 + r() * 0.3); const hex = '#' + c.getHexString();
      const key = `${x > -5 ? 1 : 0}${z > 8 ? 1 : 0}`; (puffs[key] ||= []).push({ p: [x, y, z], s: [s, s * 0.55, s], c: hex }, { p: [x + s * 0.7, y - s * 0.1, z - s * 0.4], s: [s * 0.7, s * 0.45, s * 0.7], c: hex }, { p: [x - s * 0.6, y - s * 0.15, z + s * 0.5], s: [s * 0.6, s * 0.4, s * 0.6], c: hex });
    }
    const clouds = Object.values(puffs).map((l) => still(many(puffGeo(), M.paint(), l)));
    // 場面の背景の絵。海より手前、ほかのすべてより奥に描く
    {
      const V = V3([1, 0.98, 1]).normalize();
      const backdrop = (map, inside, follow) => {
        const veil = fx(new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map, transparent: false, depthTest: false, depthWrite: false, fog: false }))); veil.renderOrder = -10; veil.frustumCulled = false; veil.quaternion.copy(FACING); veil.visible = false; group.add(veil);
        let k = 0;
        anim.push((t, w) => {
          const b = w.ball;
          k = inside(b) ? Math.min(1, k + 0.04) : 0; veil.visible = k > 0; veil.material.color.setScalar(0.35 + 0.65 * k);
          if (follow(b)) for (const c of clouds) c.visible = k < 0.5;
          veil.position.set(...[b.x, b.y, b.z].map((v, i) => map.userData.at[i] + (v - map.userData.at[i]) * 0.85)).addScaledVector(V, -22);
        });
      };
      const depths = P.depths(), morning = P.morning(); depths.userData.at = [-3, 11, 11]; morning.userData.at = [-19, 20, -8];
      backdrop(depths, (b) => b.x < 3.3 && b.x > -16 && b.z > 3.2 && b.y < 15.4 && b.y > 8.4, (b) => b.y < 16);
      backdrop(morning, (b) => b.y > 19 && b.z < -5.5, (b) => b.y > 16);
    }
    // 星と、浮かぶ花
    const motes = [], drift = [];
    for (let k = 0; k < 220; k++) { const x = -32 + r() * 62, z = -24 + r() * 58, y = 1 + r() * 9; if (near(x, z, 1.5) && y > 5) continue; motes.push({ p: [x, y, z], r: [r() * 3, r() * 3, 0], s: [0.07 + r() * 0.1, 0.07 + r() * 0.1, 0.07], c: ['#fff0b0', '#ffc8e8', '#b8d8ff'][k % 3] }); }
    const stars = many(tint(new THREE.OctahedronGeometry(1), '#ffffff'), M.glow(), motes); still(stars);
    for (let k = 0; k < 100; k++) { const x = -30 + r() * 58, z = -20 + r() * 52, y = 0.5 + r() * 6; if (near(x, z, 2)) continue; drift.push({ p: [x, y, z], r: [r() - 0.5, r() * 6, r() - 0.5], s: 0.35 + r() * 0.6, c: BLOOM[k % 6] }); }
    still(many(bloomGeo(), M.paint(), drift));

    // ───── 寝室
    let to = bin('bed');
    room.wall(to, 0, -0.12, 6, 'x', 14, ['#5a64b0', '#6a74c0']); room.wall(to, -0.12, 0, 5, 'z', 14, ['#4a549c', '#5a64ac']);
    room.window(to, [3.4, 15.3, -0.03], 0, '#2a3a8a'); to.glow.push(tint(put(new THREE.CircleGeometry(0.28, 24), [3.75, 15.65, 0.04]), '#fff0b8'));
    for (const [x, y, z] of [[2.9, 15.7, 0.04], [3.0, 14.9, 0.04], [3.9, 15.0, 0.04]]) to.glow.push(tint(put(new THREE.OctahedronGeometry(0.07), [x, y, z]), '#ffffff'));
    for (const s of [[-1.55, 2.2, 14 - 0.95, Math.PI / 2]]) { to.paint.push(tint(put(block(2.6, 0.3, 3.6), [s[0], 12.9, s[1]]), '#4a2a44')); room.bed(to, s[0], 13.05, s[1], 0); }
    room.shelf(to, 1, 13.2, -1.1, 0); to.paint.push(tint(put(block(2.4, 0.2, 1.2), [1, 13.1, -1.1]), '#4a2a44'));
    room.lamp(to, 0.45, 14, 0.45);
    { const a = halo('#ffc890', 0.6, 1.6); a.position.set(0.6, 15.5, 0.6); group.add(a); const pool = halo('#ffc890', 0.35, 1.8, true); pool.position.set(0.9, 14.03, 0.9); group.add(pool); }

    // ───── 夜の通り
    to = bin('street');
    const house = (x, z, w, d, h, hue, roofC) => {
      to.paint.push(tint(put(block(w, h, d), [x, GROUND + h / 2, z]), hue), tint(put(new THREE.ConeGeometry(Math.hypot(w, d) * 0.56, 1.4, 4), [x, GROUND + h + 0.7, z], [0, FACE, 0]), roofC), tint(put(block(0.3, 0.8, 0.3), [x + w * 0.25, GROUND + h + 1.1, z]), roofC));
      for (let k = 0; k < Math.floor(h / 1.6); k++) for (const s of [-0.25, 0.25]) { const on = r() < 0.65; (on ? to.glow : to.paint).push(tint(put(new THREE.PlaneGeometry(0.34, 0.5), [x + s * w, GROUND + 1.2 + k * 1.5, z + d / 2 + 0.02]), on ? ['#ffd070', '#ffac60', '#fff0b0'][k % 3] : '#4050a0'), tint(put(new THREE.PlaneGeometry(0.34, 0.5), [x + w / 2 + 0.02, GROUND + 1.2 + k * 1.5, z + s * d], [0, Math.PI / 2, 0]), on ? '#e89850' : '#38488c')); (on ? to.glow : to.paint).at(-1); }
    };
    for (let i = 0; i < 11; i++) house(5.5 + i * 1.75 + r() * 0.3, -2 - r() * 1.6 - (i & 1) * 1.8, 1.3 + r() * 0.5, 1.4, 6 + r() * 3.4, ['#353a82', '#44357a', '#2c4a80'][i % 3], ['#c85a7a', '#5a6ac8', '#d88a4a'][(i * 2) % 3]);
    for (let i = 0; i < 6; i++) house(15 - (i & 1) * 1.9 - r(), 4.6 + i * 1.5, 1.4, 1.2 + r() * 0.4, 5.4 + r() * 3, ['#2c4a80', '#353a82', '#44357a'][i % 3], ['#d88a4a', '#c85a7a', '#5a6ac8'][i % 3]);
    for (let i = 0; i < 5; i++) house(22.5 + r() * 2.5, 1 + i * 2.6, 1.3, 1.4, 4 + r() * 2, ['#2a3070', '#3a2c6c'][i & 1], ['#5a6ac8', '#c85a7a'][i & 1]);
    {
      // 夜明けの町。気球に乗ると、下からせり上がる
      const at = bin('dawn');
      for (let i = 0; i < 46; i++) {
        const x = -34 + (i % 8) * 3.3 + r() * 1.4, z = -25 + Math.floor(i / 8) * 4.4 + r() * 1.6, h = 5 + r() * r() * 11, w = 1.1 + r() * 1.1, kind = (i * 7) % 5;
        if (x > -23.5 && x < -13 && z > -13 && z < -4) continue;
        const wall = ['#fff0d8', '#ffd8c0', '#e8ecff', '#fff6c8', '#f8d0e0', '#d8f0e0'][i % 6], roof = ['#e8785a', '#5aa0c8', '#e8a048', '#78b070', '#b080c8'][(i * 3) % 5], top = GROUND + h;
        const body = kind === 1 || kind === 3 ? new THREE.CylinderGeometry(w * 0.55, w * 0.62, h, 12) : block(w, h, w);
        at.paint.push(tint(put(body, [x, GROUND + h / 2, z]), wall));
        if (kind === 1) at.paint.push(tint(put(ball(w * 0.62, 12, 8), [x, top, z], [0, 0, 0], [1, 1.25, 1]), roof), tint(put(ball(0.18, 6, 5), [x, top + w * 0.85, z]), '#ffd860'));
        else if (kind === 3) at.paint.push(tint(put(new THREE.ConeGeometry(w * 0.78, 2.2 + r() * 1.4, 12), [x, top + 1.2, z]), roof));
        else if (kind === 2) at.paint.push(tint(put(block(w + 0.3, 0.25, w + 0.3), [x, top + 0.12, z]), roof), tint(put(block(w * 0.5, 0.9, w * 0.5), [x, top + 0.65, z]), wall), tint(put(new THREE.ConeGeometry(w * 0.45, 0.8, 4), [x, top + 1.5, z], [0, FACE, 0]), roof));
        else at.paint.push(tint(put(new THREE.ConeGeometry(w * 0.8, 0.8 + r() * 1.2, 4), [x, top + 0.6, z], [0, FACE, 0]), roof));
        for (let k = 1; k < 4; k++) if ((i + k) % 3) for (const q of [-0.22, 0.22]) at.paint.push(tint(put(new THREE.PlaneGeometry(0.3, 0.55), [x + q * w, top - k * 1.3, z + w * 0.63]), '#7ab8e0'));
      }
    }
    { // 朝の部屋をとりまく屋根と、白い雲
      const at = bin('dawn'), white = [];
      for (let i = 0, n = 0; i < 200 && n < 46; i++) {
        const a = r() * TAU, d = 6.5 + r() * 11, x = -19 + Math.cos(a) * d, z = -8 + Math.sin(a) * d, top = 10 + r() * 6.5, w = 1 + r() * 0.9;
        if ((x > -23.5 && x < -14 && z > -13.5 && z < 8) || x > -10) continue;
        n++;
        const wall = ['#fff4e0', '#ffe0c8', '#f0f4ff', '#fff8d0'][n % 4], roof = ['#e06848', '#3c8cc0', '#e8982c', '#4f9a54'][n % 4];
        at.paint.push(tint(put(block(w, top - GROUND, w), [x, (top + GROUND) / 2, z]), wall), tint(put(new THREE.ConeGeometry(w * 0.82, 1.3, 4), [x, top + 0.65, z], [0, FACE, 0]), roof));
        for (const q of [-0.22, 0.22]) at.paint.push(tint(put(new THREE.PlaneGeometry(0.28, 0.5), [x + q * w, top - 0.8, z + w / 2 + 0.01]), '#4a88c0'), tint(put(new THREE.PlaneGeometry(0.28, 0.5), [x + w / 2 + 0.01, top - 0.8, z + q * w], [0, Math.PI / 2, 0]), '#4a88c0'));
      }
      for (let i = 0; i < 22; i++) { const a = r() * TAU, d = 9 + r() * 8, x = -20 + Math.cos(a) * d, z = -10 + Math.sin(a) * d, y = 12 + r() * 5, k = 0.7 + r(); if (x > -16 && z > -6) continue; for (const [dx, dy, q] of [[0, 0, 1], [0.8, -0.1, 0.65], [-0.75, -0.15, 0.6]]) white.push({ p: [x + dx * k, y + dy, z - dx * k], s: [k * q, k * q * 0.5, k * q] }); }
      const sky = many(puffGeo(), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: lin('#c0dcff'), emissiveIntensity: 0.35 }), white); kit.morningClouds = sky;
    }
    // 道ばたの花の街灯(飾り)
    const posts = [[7.5, 0.55], [13, 0.55], [18.4, 0.55], [16.55, 6], [16.55, 9.4], [20.45, 4.6], [20.45, 9]];
    const halos = [];
    for (const [x, z] of posts) {
      const front = x > 20, H = front ? 0.8 : 2.1;
      to.paint.push(tint(tube([[x, 6.6, z], [x, 8 + H * 0.6, z], [x + 0.18, 8 + H, z + 0.18]], 0.06, 12, 6), '#3f8a6a'), tint(put(leafGeo().clone(), [x, 8 + H * 0.4, z], [-0.5, x, 0], 0.55), '#4fa070'));
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; to.glow.push(tint(put(ball(0.14, 7, 5), [x + 0.18 + Math.cos(a) * 0.13, 8 + H + 0.05, z + 0.18 + Math.sin(a) * 0.13], [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45], [0.75, 1.55, 0.75]), ['#ff9a70', '#ffd060', '#ff80b0'][Math.floor(x) % 3])); }
      halos.push({ p: [x + 0.18, 8 + H + 0.1, z + 0.18], s: 1.3 }, { p: [x + 0.18, 8.03, z + (z < 1 ? 0.9 : 0.18)], s: 1.8, flat: true });
    }
    group.add(haloField('#ffb060', 0.22, halos));
    // 近づくと小さくなる扉
    {
      const door = new THREE.Group(), parts = [];
      for (const s of [-1, 1]) { parts.push(tint(put(block(0.2, 1.2, 0.3), [s * 0.64, 0.6, 0]), '#3ac0b0')); parts.push(tint(put(block(0.08, 1.14, 0.56), [s * 0.68, 0.57, 0.34], [0, s * 0.28, 0]), '#c8507a'), tint(put(ball(0.05, 7, 5), [s * 0.64, 0.58, 0.55]), '#ffd860')); }
      parts.push(tint(put(new THREE.TorusGeometry(0.64, 0.1, 7, 24, Math.PI), [0, 1.2, 0], [0, 0, 0], [1, 0.8, 1.5]), '#3ac0b0'), tint(put(new THREE.OctahedronGeometry(0.18), [0, 1.86, 0]), '#ffe080'));
      for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI; parts.push(tint(put(bloomGeo().clone(), [Math.cos(a) * 0.78, 1.2 + Math.sin(a) * 0.62, 0.08], [Math.PI / 2, 0, 0], 0.11), BLOOM[k % 6])); }
      const frame = fx(joined(parts, M.gloss(), false)), light = halo('#ffc070', 0.7, 1.3); light.position.set(0, 0.8, -0.4); door.add(frame, light); door.position.set(18.5, 8, 11); group.add(door);
      let k = 4; anim.push((t, w) => { const b = w.ball, d = b.z < 11.2 && Math.abs(b.y - 8) < 2 ? Math.hypot(b.x - 18.5, b.z - 11) : b.z >= 11.2 ? 0 : 9; k += (1 + clamp(d - 1.1, 0, 6) * 0.34 - k) * 0.12; door.scale.setScalar(k); });
    }
    // 玉より先を行く影
    {
      const sh = fx(new THREE.Mesh(new THREE.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: P.blob(), color: '#05031c', transparent: true, opacity: 0.85, depthWrite: false }))), rim = fx(new THREE.Mesh(new THREE.RingGeometry(0.3, 0.335, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8a70ff', transparent: true, opacity: 0.45, depthWrite: false })));
      group.add(sh, rim); const s = { x: 8, z: 2.5 };
      anim.push((t, w) => {
        const b = w.ball, on = b.ground && Math.abs(b.y - 8.3) < 0.8 && b.x > 6 && b.x < 20.5 && b.z < 6 && b.z > 0;
        const tx = on ? Math.min(19.6, b.x + 2.4) : 8.4, tz = on ? (b.x + 2.4 > 19.6 ? Math.max(1.6, b.z - (b.x - 16.4) * 0.5) : clamp(b.z + Math.sin(t * 2) * 0.3, 1.4, 3.6)) : 2.5;
        s.x += (tx - s.x) * 0.06; s.z += (tz - s.z) * 0.06; const vis = on && b.x < 19 ? 1 : 0; sh.material.opacity += (vis * 0.85 - sh.material.opacity) * 0.08; rim.material.opacity = sh.material.opacity * 0.6;
        sh.position.set(s.x, 8.025, s.z); sh.scale.set(1.25, 1, 1 + 0.12 * Math.sin(t * 7)); rim.position.copy(sh.position); rim.position.y = 8.022; rim.scale.copy(sh.scale);
      });
    }
    // 水たまりの月
    {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#10206a', roughness: 0.02, clearcoat: 1, metalness: 0.4 })); pool.position.set(9.2, 8.008, 3.4); pool.receiveShadow = true; group.add(pool);
      const flat = fx(new THREE.Mesh(new THREE.CircleGeometry(0.26, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: P.moon(), transparent: true, opacity: 0.9, depthWrite: false }))); flat.position.set(9.05, 8.015, 3.25); group.add(flat);
      const up = fx(new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ map: P.moon(), transparent: true, fog: false, depthWrite: false }))), aura = halo('#ffe8a0', 0.7, 1.8); up.quaternion.copy(FACING); group.add(up, aura);
      anim.push((t, w) => { const a = found(w, 'moon'), k = a < 0 ? 0 : ease(0, 3, a); up.visible = aura.visible = a >= 0; flat.visible = a < 0; up.position.set(9.2 - k * 1.4, 8.1 + k * 3.2, 3.4 - k * 1.4); up.scale.setScalar(0.35 + k * 0.65); aura.position.copy(up.position); aura.position.addScaledVector(V3([1, 1, 1]), -0.08); });
    }

    // ───── もういちどの寝室
    to = bin('again');
    room.wall(to, 14, 12.88, 3, 'x', 8, ['#8a4a98', '#9a5aa8']); room.wall(to, 20, 12.88, 3, 'x', 8, ['#8a4a98', '#9a5aa8']); room.wall(to, 23.12, 13, 8, 'z', 7.1, ['#7a3a84', '#8a4a94']);
    room.window(to, [21.5, 9.25, 12.96], 0, '#2a3a8a'); to.glow.push(tint(put(new THREE.CircleGeometry(0.28, 24), [21.85, 9.6, 13.04]), '#fff0b8'));
    to.paint.push(tint(put(block(3, 0.3, 2), [15.4, 6.9, 11.8]), '#4a2a44'), tint(put(block(3, 0.3, 2), [21.6, 6.9, 11.8]), '#4a2a44'));
    room.shelf(to, 15.4, 7.05, 11.9, 0); room.bed(to, 22, 7.05, 10.6, 0); room.lamp(to, 16.6, 8, 13.4);
    // たんすの足と引き出しの取っ手
    for (let k = 0; k < 3; k++) { to.gloss.push(tint(put(ball(0.11, 8, 6), [16.06, 8.5 + k * 0.95, 16]), '#ffd880'), tint(put(block(0.06, 0.06, 3.7), [16.03, 8.95 + k * 0.95, 16]), '#6a3420')); }
    // 落ちてよい窓。外へ光がこぼれ、カーテンが揺れる
    {
      for (const x of [14.3, 17.6]) to.gloss.push(tint(put(block(0.2, 2.5, 0.2), [x, 9.2, 21.05]), '#fff2dc'), tint(put(new THREE.OctahedronGeometry(0.2), [x, 10.7, 21.05]), '#ffd860'));
      to.gloss.push(tint(put(block(3.5, 0.14, 0.2), [15.95, 10.42, 21.05]), '#fff2dc'));
      const cloth = new THREE.MeshStandardMaterial({ color: '#ffd0e0', emissive: lin('#ff90b8'), emissiveIntensity: 0.35, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.6, depthWrite: false });
      const drapes = [[14.45, 1], [17.45, -1]].map(([x, s]) => { const geo = new THREE.PlaneGeometry(0.95, 2.3, 8, 10), o = fx(new THREE.Mesh(geo, cloth)), base = geo.attributes.position.array.slice(); o.position.set(x + s * 0.42, 9.2, 21.12); group.add(o); return { o, geo, base, s }; });
      const beam = fx(new THREE.Mesh(new THREE.PlaneGeometry(3, 6.5), new THREE.MeshBasicMaterial({ map: P.blob(), color: '#ffe0a0', transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); beam.position.set(15.95, 6, 21.7); beam.rotation.x = -0.25; group.add(beam);
      const sill = halo('#ffe8b0', 0.8, 1.7, true); sill.scale.set(1.05, 0.5, 1); sill.position.set(15.95, 8.03, 20.6); group.add(sill);
      const way = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.5, 0.9) }), 14)); way.frustumCulled = false; group.add(way);
      anim.push((t, w) => {
        for (const d of drapes) { const P0 = d.geo.attributes.position; for (let i = 0; i < P0.count; i++) { const y = d.base[i * 3 + 1], k = (1.15 - y) / 2.3; P0.setXYZ(i, d.base[i * 3] + d.s * k * 0.14 * Math.sin(t * 1.7 + y * 2), y, d.base[i * 3 + 2] + k * (0.45 + 0.3 * Math.sin(t * 2.2 + y * 2.4 + d.base[i * 3] * 5))); } P0.needsUpdate = true; d.geo.computeVertexNormals(); }
        for (let i = 0; i < 14; i++) { const q = (t * 0.35 + i / 14) % 1; O.position.set(15.95 + Math.sin(i * 2.4 + t) * 0.9, 9.6 - q * 4.4, 20.2 + q * 1.9 + Math.cos(i * 1.7) * 0.3); O.rotation.set(t + i, i, 0); O.scale.setScalar(Math.sin(q * Math.PI)); O.updateMatrix(); way.setMatrixAt(i, O.matrix); } way.instanceMatrix.needsUpdate = true;
        sill.material.opacity = 0.55 + 0.3 * Math.sin(t * 3);
      });
    }
    // オルゴール
    {
      to.gloss.push(tint(put(block(0.8, 0.4, 0.55), [21.9, 8.2, 13.75]), '#a85a70'), tint(put(block(0.86, 0.06, 0.6), [21.9, 8.4, 13.75]), '#ffd880'));
      const lid = new THREE.Group(), l = joined([tint(put(block(0.8, 0.12, 0.55), [0, 0.06, 0.27]), '#a85a70'), tint(put(block(0.4, 0.02, 0.26), [0, 0.13, 0.27]), '#ffd880')], M.gloss()); lid.add(l); lid.position.set(21.9, 8.44, 13.48); group.add(lid);
      const notes = fx(new THREE.InstancedMesh(mergeGeometries([tint(put(ball(0.11, 8, 6), [0, 0, 0], [0, 0, 0.4], [1.3, 0.9, 0.6]), '#ffffff'), tint(put(block(0.03, 0.34, 0.03), [0.12, 0.17, 0]), '#ffffff'), tint(put(block(0.15, 0.08, 0.03), [0.18, 0.32, 0], [0, 0, -0.4]), '#ffffff')]), M.glow(), 8)); notes.frustumCulled = false; const nc = new THREE.Color(); for (let i = 0; i < 8; i++) notes.setColorAt(i, nc.set(BLOOM[i % 6])); group.add(notes);
      anim.push((t, w) => { const a = found(w, 'box'); lid.rotation.x = a < 0 ? 0 : -1.9 * ease(0, 0.6, a); for (let i = 0; i < 8; i++) { const q = (t * 0.4 + i / 8) % 1; O.position.set(21.9 + Math.sin(q * 7 + i) * 0.5, 8.6 + q * 2.2, 13.75 + Math.cos(q * 5 + i) * 0.3); O.quaternion.copy(FACING); O.scale.setScalar(a < 0 ? 0 : Math.sin(q * Math.PI) * ease(0, 0.6, a)); O.updateMatrix(); notes.setMatrixAt(i, O.matrix); } notes.instanceMatrix.needsUpdate = true; });
    }

    // ───── 寝顔。顔は画面の向きに合わせ、果物と葉は髪と耳飾りにする
    const sleeper = new THREE.Group(); group.add(sleeper);
    anim.push((t) => { sleeper.position.y = breathY(t); });
    {
      const floor = (x, z) => { const cx = clamp(x, 3, 14), cz = clamp(z, 14, 22); return face(cx, cz) - Math.min(1.6, Math.hypot(x - cx, z - cz) * 0.22); };
      // シートがあるところは下に隠し、はみ出るところを受け持つ
      const under = (x, z) => floor(x, z) - clamp(Math.min(x - 3, 14 - x, z - 14, 22 - z) * 4, 0, 0.16);
      // 画面の上の (X, Y) の格子を面へ置き、肌の絵を貼る
      const patch = (nu, nv, at, h, lift, m = M.face(), tone) => {
        const pos = [], uv = [], idx = [];
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
          const u = i / nu * 2 - 1, v = j / nv, [X, Y] = at(u, v);
          pos.push(...offScreen(X, Y, (x, z) => h(x, z) + lift(u, v))); uv.push((X + FSPAN) / (FSPAN * 2), (Y + FSPAN) / (FSPAN * 2));
        }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        if (tone) g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: (nv + 1) * (nu + 1) }, (_, n) => new THREE.Color(tone(n % (nu + 1), Math.floor(n / (nu + 1)))).toArray()).flat(), 3));
        const o = new THREE.Mesh(g, m); sleeper.add(o);
      };
      patch(70, 100, (u, v) => { const Y = FH * Math.cos(v * Math.PI); return [u * eggHalf(Y), Y]; }, under, () => 0);
      const dome = (cx, cy, rx, ry, up) => patch(20, 7, (u, v) => [cx + Math.cos(u * Math.PI) * rx * v, cy + Math.sin(u * Math.PI) * ry * v], floor, (u, v) => 0.02 + up * (1 - v * v));
      for (const q of [-1, 1]) { dome(q * 1.85, -0.8, 1.05, 0.85, 0.34); dome(q * 1.47, 0.6, 0.95, 0.55, 0.14); }
      dome(0, -2.4, 1.25, 0.65, 0.26); dome(0, -3.5, 0.9, 0.55, 0.24); dome(0, 2.3, 2.2, 1.0, 0.2);
      // 高い鼻すじ。下ほど高く、広く
      const low = (v) => ease(0, 0.75, v) * (1 - ease(0.84, 1, v));
      patch(12, 20, (u, v) => { const Y = 0.85 - v * 2.25; return [u * (0.2 + 0.5 * ease(0.35, 0.85, v)), Y]; }, floor, (u, v) => 0.03 + Math.cos(u * Math.PI / 2) * (0.06 + 0.7 * low(v)));

      // まつげと眉
      const dot3 = (X, Y, up) => offScreen(X, Y, (x, z) => floor(x, z) + up), lines = [];
      const bez = (a, b, c, d, t) => a * (1 - t) ** 3 + 3 * b * (1 - t) ** 2 * t + 3 * c * (1 - t) * t * t + d * t ** 3;
      for (const q of [-1, 1]) {
        const eye = Array.from({ length: 9 }, (_, i) => dot3(q * bez(0.5, 0.95, 1.9, 2.45, i / 8), bez(0.72, 0.12, 0.12, 0.72, i / 8), 0.2));
        lines.push(tint(tube(eye, 0.085, 24, 5), '#2a1018'));
        for (let i = 0; i < 7; i++) { const t = 0.06 + i * 0.148, X = bez(0.5, 0.95, 1.9, 2.45, t), Y = bez(0.72, 0.12, 0.12, 0.72, t); lines.push(tint(tube([dot3(q * X, Y, 0.22), dot3(q * (X + (t - 0.4) * 0.25), Y - 0.3, 0.3), dot3(q * (X + (t - 0.4) * 0.55), Y - 0.46, 0.3)], 0.032, 6, 4), '#2a1018')); }
        lines.push(tint(tube(Array.from({ length: 7 }, (_, i) => dot3(q * bez(0.55, 1.1, 1.8, 2.5, i / 6), bez(1.5, 2.02, 2.0, 1.45, i / 6), 0.14)), 0.06, 18, 5), '#6a3440'));
      }
      sleeper.add(joined(lines, M.paint(), false));

      // 髪。顔の外側を囲むぶどうと葉、頭の上の果物と花
      const grape = [], leaves = [], blooms = [], crown = Object.fromEntries(FRUITS.map((k) => [k, []]));
      const hairAt = (X, Y, up = 0) => offScreen(X, Y, (x, z) => floor(x, z) + up);
      for (let Y = -2.7; Y < FH + 1.5; Y += 0.3) for (let X = -5.4; X <= 5.4; X += 0.3) {
        const x = X + (r() - 0.5) * 0.2, y = Y + (r() - 0.5) * 0.2, out = Math.abs(y) < FH ? Math.abs(x) - eggHalf(y) : Math.hypot(x, Math.abs(y) - FH);
        const wave = 1.35 + 0.35 * Math.sin(y * 2.6 + (x < 0 ? 0 : 2));
        if (out < 0.08 || out > wave || (y < -1 && out > wave * (1 + (y + 1) * 0.35))) continue;
        if (r() < 0.75) grape.push({ p: hairAt(x, y, 0.12 + r() * 0.16), s: 0.17 + r() * 0.08, c: ['#7a3f9a', '#9a5ab4', '#5b2f7a', '#8a4aa8'][Math.floor(r() * 4)] });
        if (r() < 0.3) leaves.push({ p: hairAt(x, y, 0.08), r: [(r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6], s: 0.45, c: ['#4f8a46', '#77a845', '#2f6a40'][Math.floor(r() * 3)] });
      }
      for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25, X = Math.sin(a) * 3.3, Y = Math.cos(a) * 1.5 + 3.35; crown[['apple', 'pear', 'melon', 'apple', 'pumpkin'][i % 5]].push({ p: hairAt(X, Y, 0.05), r: [0, -0.8, (r() - 0.5) * 0.5], s: 0.55 + r() * 0.2 }); }
      for (let i = 0; i < 16; i++) { const a = -1.5 + i * 0.2; blooms.push({ p: hairAt(Math.sin(a) * 3.05, Math.cos(a) * 1.55 + 2.75, 0.3), r: [0.5, r() * 6, 0.5], s: 0.26 + r() * 0.12, c: ['#ffd8e8', '#fff0a0', '#c8a0ff', '#ff9a70'][i % 4] }); }
      // 耳飾りのさくらんぼ
      const rings = [], cherries = [];
      for (const q of [-1, 1]) {
        const [x, y, z] = hairAt(q * 3.45, -0.75, 0.3);
        rings.push(tint(put(new THREE.TorusGeometry(0.42, 0.09, 8, 24), [x, y, z], [-0.6, FACE, 0]), '#ffc830'));
        for (const d of [-0.32, 0.32]) { const c = hairAt(q * 3.45 + d, -1.75 - (d > 0 ? 0.2 : 0), 0.35); cherries.push({ p: c, s: 0.36, c: '#e81838' }); rings.push(tint(tube([hairAt(q * 3.45, -1.15, 0.35), [(x + c[0]) / 2, (y + c[1]) / 2 + 0.2, (z + c[2]) / 2], c], 0.04, 8, 4), '#5a8a34')); }
      }
      // あごの下の掛けぶとん。白い折り返しと、しま
      patch(40, 8, (u, v) => { const X = -u * 4.3; return [X, -4.6 + 0.07 * X * X - v * (1.5 + 0.07 * X * X)]; }, floor, (u, v) => 0.1 + 0.15 * Math.sin(Math.min(1, v * 1.6) * Math.PI), M.paint(), (i, j) => (j < 2 ? '#fff6ec' : (i >> 2) & 1 ? '#5a80d0' : '#90b4f0'));
      sleeper.add(many(tint(ball(1, 7, 5), '#ffffff'), M.gloss(), [...grape, ...cherries]), many(leafGeo(), M.paint(), leaves), many(bloomGeo(), M.paint(), blooms), joined(rings, M.gloss(), false));
      for (const k of FRUITS) if (crown[k].length) sleeper.add(many(fruitGeo(k), M.gloss(), crown[k]));
    }
    // 寝息に合わせてふくらむ花の輪と、頬に咲く花
    {
      const spots = []; for (let i = 0; i < 34; i++) { const a = r() * TAU, d = r() ** 0.6 * 1.25, side = i & 1 ? 20.3 : 15.7, x = 7.4 + Math.cos(a) * d, z = side + Math.sin(a) * d * 0.8; spots.push({ x, z, s: 0.16 + r() * 0.2, a: r() * 6, k: r() }); }
      const bloom = new THREE.InstancedMesh(bloomGeo(), M.paint(), spots.length), bc = new THREE.Color(); spots.forEach((q, i) => bloom.setColorAt(i, bc.set(BLOOM[i % 6]))); bloom.frustumCulled = false; bloom.receiveShadow = true; group.add(bloom);
      anim.push((t, w) => { const a = found(w, 'cheek'); bloom.visible = a >= 0; if (a < 0) return; spots.forEach((q, i) => { const k = ease(q.k * 1.2, q.k * 1.2 + 0.5, a); O.position.set(q.x, face(q.x, q.z) + 0.04, q.z); O.rotation.set(0, q.a + t * 0.2, 0); O.scale.setScalar(q.s * k * (1 + 0.1 * Math.sin(t * 3 + i))); O.updateMatrix(); bloom.setMatrixAt(i, O.matrix); }); bloom.instanceMatrix.needsUpdate = true; });
    }

    // ───── 終わらない階段の牢獄
    const arch = (w, h, leg) => { const s = new THREE.Shape(); s.moveTo(-w / 2 - leg, 0); s.lineTo(-w / 2 - leg, h + w / 2 + 0.6); s.lineTo(w / 2 + leg, h + w / 2 + 0.6); s.lineTo(w / 2 + leg, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.absarc(0, h, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false, curveSegments: 8 }); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); return g; };
    const stairs = (list, x, y, z, ry, n, wide) => { const X = place([x, y, z], [0, ry, 0]).clone(); for (let k = 0; k < n; k++) list.push(tint(block(0.42, 0.24, wide).applyMatrix4(place([k * 0.42, k * 0.26, 0])).applyMatrix4(X), k & 1 ? '#d8b890' : '#b89470')); list.push(tint(block(n * 0.5, 0.2, 0.14).applyMatrix4(place([n * 0.21, n * 0.13 + 0.9, -wide / 2], [0, 0, Math.atan2(0.26, 0.42)])).applyMatrix4(X), '#6a4430')); };
    const deep = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    deep.forEach((g, layer) => {
      const list = [], wood = [], off = layer * 5.2, hue = ['#e8ccA0', '#b08868', '#7a5a60'][layer];
      for (let i = -1; i < 5; i++) {
        list.push(tint(put(arch(3, 5.5 + (i & 1) * 1.6, 0.45), [-8.4 - off, -2 - layer, 8 + i * 4.2], [0, Math.PI / 2, 0]), hue));
        if (i < 3) list.push(tint(put(arch(3, 4.2 + (i & 1) * 2, 0.45), [-7 + i * 3.9, -2 - layer, 11.4 - off - (layer ? 0 : 0.2)]), hue));
      }
      for (let i = 0; i < 4; i++) stairs(wood, -8 - off + (i & 1) * 2, 1 + i * 2.1 - layer, 12 + i * 3.4 - off * 0.3, (i & 1 ? 1 : -1) * Math.PI / 2 + (i > 1 ? Math.PI / 4 : 0), 13, 1.1);
      g.add(joined(list, M.stonework(), false), joined(wood, M.paint(), false)); still(g);
    });
    to = bin('prison');
    for (const [x, z] of [[-4.4, 14.6], [3.4, 14.6], [-4.4, 21.4], [-4.4, 3.6], [1.4, 3.6]]) {
      to.stonework.push(tint(put(block(0.8, 14, 0.8), [x, (z > 20 ? 5.6 : 6.6), z]), '#c8a880'));
      const top = z > 20 ? 12.6 : 13.6;
      to.stonework.push(tint(put(block(1.1, 0.3, 1.1), [x, top + 0.15, z]), '#f0d8b0')); to.gloss.push(tint(put(ball(0.34, 10, 8), [x, top + 0.6, z]), '#c89868'));
    }
    for (const [x, y, z] of [[-4.4, 14.9, 14.6], [3.4, 14.9, 14.6], [-4.4, 14.9, 3.6]]) { to.glow.push(tint(put(new THREE.OctahedronGeometry(0.17), [x, y, z], [0, 0, 0], [1, 1.4, 1]), '#ffc060')); const a = halo('#ffa850', 0.3, 0.65); a.position.set(x, y, z); group.add(a); }
    for (const [x, z, n] of [[-6, 9, 20], [-7.5, 15, 26], [2.6, 7, 16], [-10, 12, 30], [4.8, 10, 22]]) for (let k = 0; k < n; k++) to.metal.push(tint(put(new THREE.TorusGeometry(0.16, 0.045, 5, 10), [x, 16.5 - k * 0.27, z], [0, k & 1 ? Math.PI / 2 : 0, 0]), '#a08878'));
    // 高窓から差す一筋の月明かり
    { const beam = new THREE.MeshBasicMaterial({ map: P.blob(), color: '#b8d0ff', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }); for (const [dx, w] of [[0, 2.6], [1.5, 1.2]]) { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, 17), beam)); o.quaternion.copy(FACING); o.rotateZ(-0.55); o.position.set(-3.2 + dx, 17, 16 - dx); group.add(o); } }
    // 階段の段
    for (let k = 1; k < 14; k++) { const z = 8 + k * 0.5, y = 10 + (z - 8) / 7 * 3; to.gloss.push(tint(put(block(1.96, 0.035, 0.07), [-1, y + 0.012, z]), '#4a2c1c')); }
    // 渡れない階段。横にも上下にも伸びる
    stairs(to.paint, -4.6, 12.7, 16, Math.PI, 16, 1.2); stairs(to.paint, 3.6, 8.4, 9.5, -0.2, 17, 1.1); stairs(to.paint, -5.2, 6.2, 8.2, Math.PI * 0.8, 15, 1); stairs(to.paint, 1.6, 6, 2.6, Math.PI * 0.55, 14, 1);
    // 隅の蝶
    {
      const wing = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.1, 0.34, 0.46, 0.36, 0.4, 0.12); s.bezierCurveTo(0.36, 0, 0.18, 0, 0.14, -0.02); s.bezierCurveTo(0.34, -0.08, 0.26, -0.3, 0.1, -0.2); s.closePath(); return new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2); };
      const list = Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: BLOOM[i % 6], emissive: lin(BLOOM[i % 6]), emissiveIntensity: 0.55, side: THREE.DoubleSide }); const a = fx(new THREE.Mesh(wing(), m)), b = fx(new THREE.Mesh(wing(), m)); b.scale.x = -1; g.add(a, b); g.scale.setScalar(0.75); group.add(g); return { g, a, b, i }; });
      anim.push((t, w) => { const age = found(w, 'moth'); for (const { g, a, b, i } of list) { const k = age < 0 ? 0 : ease(i * 0.1, i * 0.1 + 2.5, age), q = t * 0.9 + i * 1.9, rest = [-3.6 + (i % 4) * 0.22, 13.05, 20.5 - Math.floor(i / 4) * 0.22]; g.position.set(mix(rest[0], -3 + Math.cos(q * 0.7) * 2.2, k), mix(rest[1], 14.4 + Math.sin(q) * 0.9 + (i % 3) * 0.4, k), mix(rest[2], 18 + Math.sin(q * 0.6) * 2.4, k)); g.rotation.y = k ? -q * 0.7 : i; const f = k ? Math.sin(t * 16 + i) * 0.9 : 0.15 + 0.1 * Math.sin(t * 2 + i); a.rotation.z = f; b.rotation.z = -f; } });
    }
    // 吊り橋の柱と、谷に垂れる大鎖
    for (const x of [-3.9, -12.1]) for (const z of [4.6, 7.4]) { to.stonework.push(tint(put(block(0.45, 8, 0.45), [x, 6.9, z]), '#c0a078')); to.gloss.push(tint(put(new THREE.ConeGeometry(0.38, 0.6, 4), [x, 11.2, z], [0, FACE, 0]), '#d8a860')); }
    for (let j = 0; j < 4; j++) for (let k = 0; k <= 34; k++) { const u = k / 34; to.metal.push(tint(put(new THREE.TorusGeometry(0.17, 0.05, 5, 10), [-3.9 - u * 8.2, 11 - Math.sin(u * Math.PI) * (2 + j * 1.3) - j * 0.8, j & 1 ? 7.5 + j * 0.5 : 4.4 - j * 0.6], [k & 1 ? Math.PI / 2 : 0, 0, u < 0.5 ? -0.3 : 0.3]), '#8a7a80')); }

    // ───── 淡い空。花にかこまれた横顔と、浮かぶ花
    {
      const veil = new THREE.MeshBasicMaterial({ map: P.profile(), transparent: true, depthWrite: false, fog: false });
      const big = fx(new THREE.Mesh(new THREE.PlaneGeometry(13, 13), veil)); big.quaternion.copy(FACING); big.position.set(-28.5, 12.5, -3.5); group.add(big);
      anim.push((t, w) => { big.position.y = 12.5 + Math.sin(t * 0.4) * 0.35; veil.opacity = w.ball.y > 19 ? 1 - ease(5.6, 7.6, -w.ball.z) : 1; });
      const air = [], tiny = [];
      for (let k = 0; k < 60; k++) { const a = r() * TAU, d = 2.4 + r() * 4, q = r(); const x = -19 + Math.cos(a) * d - 1.4, z = mix(8, -8, q) + Math.sin(a) * d - 1.4, y = mix(8, 19, q) + (r() - 0.6) * 4; if (x + z > -13 + (-4 - z) * 0 && Math.abs(y - mix(10, 20, q)) < 2.5 && d < 3) continue; (k % 3 ? air : tiny).push({ p: [x - 2.5, y - 2, z - 2], r: [r() - 0.3, r() * 6, r() - 0.3], s: 0.25 + r() * 0.5, c: BLOOM[k % 6] }); }
      still(many(bloomGeo(), M.paint(), air)); still(many(leafGeo(), M.paint(), tiny.map((q) => ({ ...q, s: q.s * 1.4 }))));
      const soft = []; for (let k = 0; k < 40; k++) soft.push({ p: [-34 + r() * 20, 4 + r() * 14, -20 + r() * 18], s: 3 + r() * 5 });
      for (const [i, hue] of [[0, '#f090b0'], [1, '#80b0f0'], [2, '#ffd080']]) group.add(haloField(hue, 0.3, soft.filter((_, k) => k % 3 === i)));
    }

    // ───── 朝の部屋
    to = bin('morning');
    room.wall(to, -22, -11.12, 6, 'x', 20, ['#ffe0c0', '#ffd4b4']); room.wall(to, -22.12, -11, 6, 'z', 20, ['#f8cca8', '#f4c09c']);
    room.window(to, [-19.2, 21.35, -11.03], 0, '#bfe6ff');
    room.shelf(to, -21, 19.2, -12.2, 0); room.bed(to, -23.6, 19.05, -8, 0); to.paint.push(tint(put(block(2.6, 0.3, 3.6), [-23.6, 18.9, -8]), '#d8a080'), tint(put(block(2.4, 0.2, 1.2), [-21, 19.1, -12.2]), '#d8a080'));
    room.lamp(to, -21.6, 20, -10.6);
    for (const [x, z, s] of [[-16.6, -10.6, 1], [-21.6, -5.6, 0.7]]) { to.paint.push(tint(put(pole(0.26 * s, 0.18 * s, 0.4 * s, 12), [x, 20 + 0.2 * s, z]), '#d8784a')); for (let k = 0; k < 7; k++) { const a = k * 0.9; to.paint.push(tint(put(leafGeo().clone(), [x, 20 + 0.4 * s, z], [-0.7 - (k % 3) * 0.25, a, 0], 0.7 * s), k & 1 ? '#5aa850' : '#3f8a48')); if (k % 3 === 0) to.paint.push(tint(put(bloomGeo().clone(), [x + Math.sin(a) * 0.3 * s, 20 + 0.9 * s, z + Math.cos(a) * 0.3 * s], [0.6, a, -0.4], 0.2 * s), BLOOM[k % 6])); } }
    {
      to.gloss.push(tint(put(ball(0.4, 16, 12), [-15.2, 20.4, -6.2]), '#3ac0b0'), tint(put(new THREE.TorusGeometry(0.41, 0.022, 4, 24), [-15.2, 20.4, -6.2], [0.7, 0.4, 0]), '#a0f0e0'));
      to.paint.push(tint(put(pole(0.95, 0.95, 0.06, 36), [-15, 20.0, -9.4]), '#241c30'), tint(put(pole(0.32, 0.32, 0.08, 24), [-15, 20.01, -9.4]), '#e8a060'), ...Array.from({ length: 12 }, (_, i) => tint(put(block(2.4, 0.3, 0.5), [-15, 19.8, -10.75 + i * 0.5]), ['#f0a0a8', '#fff0d0', '#90c8d8', '#fff0d0'][i % 4])));
    }
    // 朝日の筋。窓の形の日だまりと、そこへ降りる光
    {
      const add = (map, c, o) => new THREE.MeshBasicMaterial({ map, color: c, opacity: o, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const quad = (pts, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); group.add(fx(new THREE.Mesh(g, m))); };
      const pane = once('pane', () => canvasTex(128, (g, s) => { g.filter = 'blur(3px)'; g.fillStyle = '#fff'; for (const x of [6, 68]) for (const y of [6, 68]) g.fillRect(x, y, 54, 54); }));
      const fall = once('fall', () => canvasTex(128, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,.15)'); g.fillStyle = q; for (const [x, w] of [[4, 34], [50, 22], [84, 38]]) { g.filter = 'blur(5px)'; g.fillRect(x, 0, w, s); } }));
      const floor = [[-20.2, 20.02, -9.9], [-18.1, 20.02, -9.9], [-16.2, 20.02, -6], [-18.9, 20.02, -6]];
      quad(floor, add(pane, '#ffc040', 0.75));
      quad([[-19.9, 22.1, -10.95], [-18.5, 22.1, -10.95], floor[2], floor[3]], add(fall, '#ffe090', 0.24));
    }
    // 窓の外の目玉が、一度だけまばたきする
    {
      const peek = new THREE.Group(), eye = fx(new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 18), new THREE.MeshBasicMaterial({ map: P.eye() }))), lid = new THREE.Mesh(new THREE.SphereGeometry(0.66, 24, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c89ac8', side: THREE.DoubleSide }));
      eye.rotation.y = -Math.PI / 2 + 0.55; peek.add(eye, lid); lid.rotation.y = 0.55; peek.scale.set(1, 1, 0.14); peek.position.set(-19.2, 21.35, -10.93); group.add(peek); let seen = -1;
      anim.push((t, w) => { const b = w.ball, in_ = b.y > 19 && b.z < -5.5; if (!in_) seen = -1; else if (seen < 0) seen = t; const a = seen < 0 ? -1 : t - seen, k = a > 1.1 && a < 1.9 ? Math.sin((a - 1.1) / 0.8 * Math.PI) : 0; lid.rotation.x = mix(-1.25, Math.PI / 2, k); });
    }
    // 枕元の玉の中に残る、夢の空。通ってきたものが小さく浮かぶ
    {
      const basic = (o) => new THREE.MeshBasicMaterial({ map: P.dream(), ...o });
      // 空の天地が画面の上下に見えるように、手前へ起こす
      const UP = new THREE.Vector3(0, 1, 0), AXIS = new THREE.Vector3(1, 0, -1).normalize(), tip = new THREE.Quaternion().setFromAxisAngle(AXIS, -0.62), spin = new THREE.Quaternion();
      const level = (o, a) => o.quaternion.copy(tip).multiply(spin.setFromAxisAngle(UP, a));
      const R = 1.75, shell = fx(new THREE.Mesh(new THREE.SphereGeometry(0.308, 24, 16), basic({ transparent: true, depthWrite: false })));
      // 奥の面だけを塗り、中のものが手前に見えるようにする
      const sky = fx(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), basic({ side: THREE.BackSide, transparent: true, opacity: 0.97, depthWrite: false, fog: false, color: '#d8d8e8' })));
      const rim = fx(new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 6, 72), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.5, 1.8), fog: false }))); rim.quaternion.copy(FACING);
      const inside = new THREE.Group(), shine = halo('#ffd8f0', 0, 0.45); group.add(shell, sky, rim, inside, shine);
      const lit = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
      const things = [];
      const thing = (...meshes) => { const g = new THREE.Group(); g.add(...meshes.map(fx)); inside.add(g); things.push(g); return g; };
      // 目玉の気球
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), new THREE.MeshBasicMaterial({ map: P.eye(), fog: false })); eye.rotation.y = -Math.PI / 2 + 0.7;
      thing(eye, new THREE.Mesh(mergeGeometries([tint(put(block(0.3, 0.14, 0.3), [0, -0.72, 0]), '#d89050'), tint(put(block(0.02, 0.36, 0.02), [-0.12, -0.5, 0]), '#fff0d0'), tint(put(block(0.02, 0.36, 0.02), [0.12, -0.5, 0]), '#fff0d0')]), lit));
      // 花の横顔
      const head = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), new THREE.MeshBasicMaterial({ map: P.profile(), alphaTest: 0.35, fog: false })); head.quaternion.copy(FACING); thing(head);
      // 果物
      const fruit = (kind, x, y, k) => { const m = new THREE.Mesh(fruitGeo(kind), lit); m.position.set(x, y, -x); m.scale.setScalar(k); return m; };
      thing(fruit('apple', -0.22, -0.2, 0.36), fruit('pear', 0.14, -0.14, 0.38), new THREE.Mesh(grapes().clone().applyMatrix4(place([0.02, 0.34, 0.1], null, 0.75)), lit));
      // 縮んでいく扉
      const door = (x, k) => mergeGeometries([...[-1, 1].map((q) => tint(put(block(0.11, 0.6, 0.11), [q * 0.27, 0.3, 0]), '#40e0c8')), tint(put(new THREE.TorusGeometry(0.27, 0.055, 6, 12, Math.PI), [0, 0.6, 0]), '#40e0c8'), tint(put(new THREE.PlaneGeometry(0.42, 0.6), [0, 0.3, -0.02]), '#ffd060')]).applyMatrix4(place([x, -0.4, 0], [0, FACE, 0], k));
      thing(new THREE.Mesh(mergeGeometries([door(-0.22, 1), door(0.22, 0.66), door(0.52, 0.42)]), lit));
      // 画面の右・上の向きで並べる
      const RIGHT = V3([1, 0, -1]).normalize(), HIGH = V3([-0.49, 1.02, -0.49]).normalize(), SPOT = [[-0.55, 0.95], [0.85, 0.3], [-0.95, -0.3], [0.3, -0.85]];
      const stars = Array.from({ length: 12 }, () => { const q = fx(new THREE.Mesh(tint(new THREE.OctahedronGeometry(0.5), '#fff0b0'), M.glow())); group.add(q); return q; });
      anim.push((t, w) => {
        const b = w.ball, k = b.y > 19 ? ease(5.8, 8, -b.z) : 0, on = k > 0.02;
        shell.visible = sky.visible = rim.visible = inside.visible = shine.visible = on;
        shell.material.opacity = k * 0.85; sky.material.opacity = k * 0.97; shine.material.opacity = k * 0.25;
        shell.position.set(b.x, b.y, b.z); level(shell, t * 0.5); shine.position.set(b.x - 0.9, b.y + 3.5, b.z - 0.4);
        const c = [b.x, b.y + 2.25, b.z]; sky.position.set(...c); level(sky, t * 0.16); sky.scale.setScalar(k); rim.position.set(...c); rim.scale.setScalar(k); inside.position.set(...c); inside.scale.setScalar(k);
        things.forEach((g, i) => { const pop = ease(6.2 + i * 0.4, 7 + i * 0.4, -b.z), bob = Math.sin(t * 1.3 + i * 2) * 0.07; g.position.set(0, 0, 0).addScaledVector(RIGHT, SPOT[i][0]).addScaledVector(HIGH, SPOT[i][1] + bob); g.scale.setScalar(Math.max(0.001, pop)); });
        stars.forEach((q, i) => { const u = (t * 0.11 + i / 12) % 1, a = i * 2.4 + t * 0.5; q.visible = on; q.position.set(b.x + Math.cos(a) * (1.8 + u), b.y + 0.3 + u * 3.6, b.z + Math.sin(a) * (1.8 + u)); q.rotation.set(a, a, 0.3); q.scale.setScalar((0.16 + (i % 4) * 0.04) * Math.sin(u * Math.PI) * k); });
      });
    }

    const dawn = new THREE.Group(); group.add(dawn); dawn.visible = false; dawn.add(kit.morningClouds);
    for (const [name, z] of Object.entries(zones)) for (const [k, l] of Object.entries(z)) if (l.length) (name === 'dawn' ? dawn : group).add(joined(l, M[k](), k !== 'glow'));
    let rise = 0; anim.push((t, w) => { const b = w.ball; rise = b.y > 19 && b.z < -5 ? 1 : b.x < -11.5 && b.z < 9.5 ? Math.max(rise, ease(12, 19, b.y)) : 0; dawn.visible = rise > 0; dawn.position.y = (rise - 1) * 16; });
    // 深い石組みは、下りるほど遠くへ沈んでいく
    let sink = 0; anim.push((t, w) => { const b = w.ball, k = b.x < 3.5 && b.z > 3 && b.y < 15 && b.y > 8 ? clamp((13.3 - b.y) / 3, 0, 1) : sink > 0.5 ? 1 : 0; sink += (k - sink) * 0.02; deep.forEach((g, i) => { g.position.y = -sink * (1.5 + i * 1.6); g.visible = b.x < 16; }); });
  },
};
