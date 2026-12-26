// 「猫の江戸、骨の夜」の見た目。浮世絵の摺り: ベロ藍・朱・弁柄・黄土と濃い墨、太さの変わる輪郭、和紙の目。
import * as THREE from 'three';
import { rng } from 'tilkoro/scene.js';

const C = { ai: '#1f4e8c', asa: '#79a9bd', shu: '#d4452a', beni: '#8e3222', oudo: '#c99a3e', kiji: '#e9d5a4', sumi: '#1b1517', washi: '#f2e6c8', nezu: '#6d6a72', moegi: '#4f6b3c', kaki: '#c4642c', hone: '#efe3c4', yoru: '#171a33' };
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ───── 筆
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const loop = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function spline(pts, closed) {
  const n = pts.length, out = [], at = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 8; k++) {
    const t = k / 8, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
// 入りと抜きで太さが変わる線
function ink(g, pts, w, color = C.sumi, closed = false) {
  const p = spline(pts, closed), n = p.length; g.fillStyle = color;
  for (let i = 0; i < n - 1; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], d = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(d / Math.max(1, w * 0.25)));
    for (let k = 0; k < steps; k++) {
      const u = (i + k / steps) / (n - 1), r = w / 2 * (closed ? 0.75 + 0.45 * Math.sin(u * TAU * 2 + 1) : 0.3 + 0.85 * Math.sin(Math.PI * (0.08 + u * 0.84)));
      g.beginPath(); g.arc(ax + (bx - ax) * k / steps, ay + (by - ay) * k / steps, Math.max(0.6, r), 0, TAU); g.fill();
    }
  }
}
const path = (g, pts) => { const p = spline(pts, true); g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };
const shape = (g, pts, fill, w = 6, line = C.sumi) => { path(g, pts); g.fillStyle = fill; g.fill(); if (w) ink(g, pts, w, line, true); };
const ell = (x, y, rx, ry, n = 10, a = 0) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU, c = Math.cos(a), s = Math.sin(a), u = Math.cos(t) * rx, v = Math.sin(t) * ry; return [x + u * c - v * s, y + u * s + v * c]; });
const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
// 着物などの柄を、今の形の中だけに敷く
function pattern(g, pts, kind, color, step = 26) {
  g.save(); path(g, pts); g.clip();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - step, x1 = Math.max(...xs) + step, y0 = Math.min(...ys) - step, y1 = Math.max(...ys) + step;
  g.strokeStyle = g.fillStyle = color; g.lineWidth = Math.max(2, step / 11);
  for (let j = 0, y = y0; y < y1; y += step, j++) for (let x = x0 + (j % 2) * step / 2; x < x1; x += step) {
    if (kind === 'seigaiha') for (const r of [0.5, 0.32, 0.14]) { g.beginPath(); g.arc(x, y + step / 2, step * r, Math.PI, TAU); g.stroke(); }
    else if (kind === 'ichimatsu') g.fillRect(x, y, step / 2, step);
    else if (kind === 'asanoha') for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * step * 0.6, y + Math.sin(a) * step * 0.6); g.stroke(); }
    else if (kind === 'koban') { g.beginPath(); g.ellipse(x, y, step * 0.28, step * 0.4, 0, 0, TAU); g.stroke(); }
    else if (kind === 'shima') g.fillRect(x, y, step / 5, step);
    else if (kind === 'kiku') for (let k = 0; k < 8; k++) dot(g, x + Math.cos(k * TAU / 8) * step * 0.22, y + Math.sin(k * TAU / 8) * step * 0.22, step * 0.09, color);
  }
  g.restore();
}

// ───── 猫。256×320。目は白目だけを描き、黒目は玉を追うために別に置く
const FUR = {
  tora: ['#d98f36', (g) => { for (let i = 0; i < 16; i++) ink(g, [[20 + (i % 2) * 180, 40 + i * 17], [70 + (i % 2) * 120, 52 + i * 17], [105 + (i % 2) * 70, 50 + i * 17]], 13, '#5a2d14'); }],
  mike: ['#f6efdd', (g) => { dot(g, 70, 60, 58, '#d9822f'); dot(g, 196, 70, 46, C.sumi); dot(g, 190, 250, 54, '#d9822f'); dot(g, 60, 220, 34, C.sumi); }],
  kuro: ['#2a2430', () => {}],
  shiro: ['#f8f2e2', (g) => { dot(g, 170, 230, 30, '#8a857c'); dot(g, 90, 36, 24, '#8a857c'); }],
  hachi: ['#f6efdd', (g) => { g.fillStyle = C.sumi; g.beginPath(); g.moveTo(0, 0); g.lineTo(122, 0); g.lineTo(96, 118); g.lineTo(0, 150); g.fill(); g.beginPath(); g.moveTo(256, 0); g.lineTo(134, 0); g.lineTo(160, 118); g.lineTo(256, 150); g.fill(); }],
  sabi: ['#7b4a2e', (g) => { const r = rng(9); for (let i = 0; i < 90; i++) dot(g, r() * 256, r() * 320, 4 + r() * 13, r() < 0.5 ? '#2a1c18' : '#c07a38'); }],
  gin: ['#9b9aa0', (g) => { for (let i = 0; i < 9; i++) ink(g, [[30, 60 + i * 28], [128, 40 + i * 28], [226, 60 + i * 28]], 9, '#4a4852'); }],
};
function fur(g, pts, kind, w = 7) { const [base, marks] = FUR[kind]; g.save(); path(g, pts); g.fillStyle = base; g.fill(); g.clip(); marks(g); g.restore(); ink(g, pts, w, C.sumi, true); }
// 返り値は目の中心(canvas の座標)と半径
function catHead(g, x, y, s, kind, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const k of [-1, 1]) { fur(g, [[k * 68, -18], [k * 72, -86], [k * 56, -92], [k * 18, -54]], kind, 7); shape(g, [[k * 60, -36], [k * 62, -74], [k * 34, -52]], '#c9646a', 0); }
  fur(g, [[0, -62], [48, -54], [78, -16], [84, 26], [50, 58], [0, 66], [-50, 58], [-84, 26], [-78, -16], [-48, -54]], kind, 8);
  shape(g, ell(0, 34, 40, 24), kind === 'kuro' ? '#4a4050' : '#f8f2e2', 0);
  const eyes = [];
  for (const k of [-1, 1]) {
    if (o.shut) { ink(g, [[k * 14, -2], [k * 32, -12], [k * 54, -8]], 8, kind === 'kuro' ? C.washi : C.sumi); continue; }
    // つり目。上まぶたを太く引くと、少し悪い顔になる
    const E = [[k * 12, 4], [k * 30, -18], [k * 56, -20], [k * 50, 2], [k * 28, 10]];
    shape(g, E, '#e9c43e', 4);
    ink(g, [[k * 8, -6], [k * 28, -16], [k * 62, -28]], 11, C.sumi);
    eyes.push([x + k * 33 * s, y - 5 * s, 10 * s]);
  }
  shape(g, [[-9, 18], [9, 18], [0, 29]], '#b3423c', 3);
  const lc = kind === 'kuro' ? C.washi : C.sumi;
  ink(g, [[0, 29], [-8, 42], [-24, 40], [-30, 32]], 5, C.sumi); ink(g, [[0, 29], [8, 42], [24, 40], [30, 32]], 5, C.sumi);
  if (o.tongue) shape(g, [[2, 40], [20, 42], [16, 56], [6, 56]], '#d46a6a', 3);
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) ink(g, [[k * 36, 28 + i * 9], [k * 76, 20 + i * 14], [k * 104, 22 + i * 20]], 3.2, lc);
  if (o.tenugui) { const B = [[-70, -38], [-30, -66], [30, -66], [70, -38], [34, -44], [0, -48], [-34, -44]]; shape(g, B, C.washi, 5); pattern(g, B, 'shima', C.ai, 14); shape(g, [[58, -44], [96, -34], [80, -14], [64, -30]], C.ai, 5); }
  if (o.hachimaki) { shape(g, [[-66, -40], [0, -54], [66, -40], [64, -28], [0, -40], [-64, -28]], C.shu, 4); shape(g, ell(-70, -38, 12, 16), C.shu, 4); }
  g.restore();
  return eyes;
}
const KIMONO = [['seigaiha', C.ai, C.washi], ['ichimatsu', C.shu, C.sumi], ['asanoha', C.moegi, C.washi], ['koban', C.beni, C.oudo], ['shima', C.oudo, C.beni], ['kiku', '#2b2c5c', C.washi]];
function drawCat(g, o) {
  const k = o.kind, pose = o.pose || 'sit', [pat, base, mark] = KIMONO[o.kimono ?? 0];
  // しっぽ
  const tail = o.flip ? [[70, 270], [26, 252], [22, 196], [44, 168]] : [[186, 270], [232, 252], [236, 186], [208, 160]];
  ink(g, tail, 30, C.sumi); ink(g, tail, 18, FUR[k][0]);
  if (pose === 'lie') {
    fur(g, ell(140, 262, 108, 48), k); const eyes = catHead(g, 84, 222, 0.82, k, o);
    for (const x of [58, 118]) fur(g, ell(x, 296, 26, 15), k, 6); return eyes;
  }
  const body = [[96, 150], [162, 150], [196, 216], [212, 296], [128, 312], [46, 296], [62, 216]];
  if (o.kimono === undefined) fur(g, body, k);
  else {
    shape(g, body, base, 0); pattern(g, body, pat, mark, 30); ink(g, body, 9, C.sumi, true);
    ink(g, [[98, 152], [140, 222], [150, 244]], 17, C.sumi); ink(g, [[160, 152], [122, 214]], 17, C.sumi);
    shape(g, [[58, 240], [200, 240], [204, 270], [54, 270]], o.kimono === 1 ? C.oudo : C.sumi, 5);
  }
  const arm = (pts, paw) => { ink(g, pts, 44, C.sumi); ink(g, pts, 30, o.kimono === undefined ? FUR[k][0] : base); fur(g, ell(paw[0], paw[1], 19, 17), k, 6); };
  if (pose === 'wave') { arm([[80, 200], [48, 176], [40, 128]], [40, 112]); arm([[176, 206], [170, 252], [142, 262]], [140, 262]); }
  else if (pose === 'eat') {
    arm([[80, 204], [76, 240], [110, 240]], [112, 238]); arm([[176, 204], [192, 196], [168, 170]], [166, 168]);
    shape(g, [[70, 228], [160, 228], [142, 268], [92, 268]], C.ai, 6); shape(g, ell(115, 228, 45, 11), C.washi, 4);
    for (let i = 0; i < 6; i++) ink(g, [[96 + i * 9, 228], [106 + i * 8, 196], [112 + i * 8, 172]], 3.5, '#e8d9a0'); ink(g, [[92, 164], [170, 176]], 6, C.beni);
  } else if (pose === 'fan') {
    arm([[176, 204], [206, 190], [204, 156]], [204, 152]); arm([[82, 206], [88, 254], [120, 260]], [120, 260]);
    const F = [[204, 150], [160, 96], [190, 70], [228, 70], [252, 100]]; shape(g, F, C.shu, 6); for (const [x, y] of [[170, 96], [196, 76], [224, 76], [244, 100]]) ink(g, [[204, 150], [x, y]], 4);
  } else { for (const x of [98, 158]) { arm([[x + (x < 128 ? -16 : 16), 204], [x, 262], [x, 288]], [x, 292]); } }
  return catHead(g, 128, 98, 1, k, o);
}

// ───── 立て札(カメラへ向いた絵)
const LEAN = 0.6;
const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-LEAN, Math.PI / 4, 0, 'YXZ'));
const RIGHT = new THREE.Vector3(1, 0, 0).applyQuaternion(Q), UP = new THREE.Vector3(0, 1, 0).applyQuaternion(Q), OUT = new THREE.Vector3(0, 0, 1).applyQuaternion(Q);
const FWD = new THREE.Vector3(-0.578, -0.567, -0.578), SKY = new THREE.Vector3(-0.4, 0.824, -0.4);
const flat = (map, o) => new THREE.MeshBasicMaterial(Object.assign({ map, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false }, o));
function card(map, w, h, lean = true) {
  const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m = new THREE.Mesh(g, flat(map));
  if (lean) m.quaternion.copy(Q); else m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
  return m;
}
const put = (G, m, x, y, z) => { m.position.set(x, y, z); G.add(m); return m; };
const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color, toneMapped: false }, o));
const lit = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.95 }, o));

// 黒目。玉のいる向きへ寄る
class Eyes {
  constructor(G, max = 90) {
    this.im = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10), basic(C.sumi), max); this.im.frustumCulled = false; this.list = []; G.add(this.im);
    this.o = new THREE.Object3D(); this.d = new THREE.Vector3(); this.o.quaternion.copy(Q);
  }
  // m の絵の上の (px, py, r) を覚える
  add(m, w, h, cw, ch, eyes) { for (const [px, py, r] of eyes) if (this.list.length < this.im.instanceMatrix.count) this.list.push({ m, x: (px / cw - 0.5) * w, y: (1 - py / ch) * h, r: r / cw * w }); }
  update(b) {
    this.list.forEach((e, i) => {
      const p = this.o.position.set(e.x, e.y, 0).multiply(e.m.scale).applyQuaternion(Q).add(e.m.position);
      this.d.set(b.x - p.x, b.y - p.y, b.z - p.z);
      const dx = this.d.dot(RIGHT), dy = this.d.dot(UP), l = Math.hypot(dx, dy) || 1, k = e.r * 0.45 * Math.min(1, l);
      p.addScaledVector(RIGHT, dx / l * k).addScaledVector(UP, dy / l * k).addScaledVector(OUT, 0.02);
      this.o.scale.set(e.r * 0.42 * e.m.scale.x, e.r * 0.85 * e.m.scale.y, 1); this.o.updateMatrix(); this.im.setMatrixAt(i, this.o.matrix);
    });
    this.im.count = this.list.length; this.im.instanceMatrix.needsUpdate = true;
  }
}

// ───── 床と側面の絵。曲面の uv は 4 マスで 1 枚、v は中央が 0
const grain = (g, W, H, n, r, c) => { for (let i = 0; i < n; i++) { g.strokeStyle = c; g.lineWidth = 0.6 + r() * 1.6; const y = r() * H, x = r() * W, l = 20 + r() * 90; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + r() * 6 - 3, x + l, y + r() * 4 - 2); g.stroke(); } };
function floorTex(kind) {
  return loop(canvas(512, 512, (g, W, H) => {
    const r = rng(kind.length * 77 + kind.charCodeAt(0));
    const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
    if (kind === 'udon') {
      fill(C.kiji);
      for (let i = 0; i < 26; i++) { const y = i * 20 + 6, p = [[-20, y], [110, y + 14 * Math.sin(i)], [260, y - 10], [390, y + 12 * Math.cos(i)], [532, y]]; ink(g, p, 17, '#a97f3c'); ink(g, p, 11, '#f8ecc4'); }
      for (let i = 0; i < 40; i++) shape(g, ell(r() * W, r() * H, 9, 6, 6, r() * 3), r() < 0.6 ? C.moegi : C.shu, 3);
    } else if (kind === 'hone') {
      fill(C.hone);
      for (let x = 0; x < W; x += 64) { ink(g, [[x + 10, 0], [x + 30, H * 0.3], [x + 34, H * 0.5], [x + 30, H * 0.7], [x + 10, H]], 13, '#8d7a5c'); ink(g, [[x + 38, 20], [x + 52, H / 2], [x + 38, H - 20]], 5, '#c3b08a'); }
      ink(g, [[0, 6], [W / 2, 10], [W, 6]], 9, '#8d7a5c'); ink(g, [[0, H - 6], [W / 2, H - 10], [W, H - 6]], 9, '#8d7a5c');
    } else if (kind === 'uo') {
      fill(C.ai);
      for (let j = -1; j < 11; j++) for (let i = -1; i < 11; i++) {
        const x = i * 51.2 + (j % 2) * 25.6, y = j * 51.2;
        g.save(); g.translate(x, y); shape(g, [[-4, -27], [22, -22], [34, 0], [22, 22], [-4, 27], [8, 0]], (i + j) % 3 ? '#2f6e9e' : '#4f93ad', 6, '#12233f'); ink(g, [[10, -15], [22, 0], [10, 15]], 4, '#cfe0d8'); g.restore();
      }
    } else if (kind === 'roji') {
      // v の中央が 0 なので、道の中心の飛び石は絵の上下の端に置く
      fill('#a8774a'); grain(g, W, H, 160, r, 'rgba(70,40,20,.4)');
      for (let i = 0; i < 90; i++) dot(g, r() * W, r() * H, 2 + r() * 4, r() < 0.5 ? '#7a5232' : '#c99a66');
      for (let x = 0; x < W; x += 128) for (const y of [0, H]) shape(g, ell(x + 64, y + (x % 256 ? 18 : -18), 50, 62, 9, x * 0.01), '#aaa89c', 7);
      for (const y of [150, 362]) for (let x = 20; x < W; x += 96) for (let k = -2; k <= 2; k++) ink(g, [[x, y], [x + k * 9, y - 22]], 5, C.moegi);
    } else if (kind === 'hanamichi') {
      fill('#3a211c'); for (let x = 0; x < W; x += 64) ink(g, [[x, 0], [x + 2, H]], 6, '#140b08'); grain(g, W, H, 120, r, 'rgba(190,120,80,.35)');
      for (const y of [150, 362]) { ink(g, [[0, y], [W, y]], 30, C.shu); ink(g, [[0, y], [W, y]], 8, C.oudo); }
    } else if (kind === 'main') {
      const base = ['#e8d2a0', '#e0c78f', '#efdcae'];
      for (let y = 0, j = 0; y < H; y += 64, j++) {
        g.fillStyle = base[j % 3]; g.fillRect(0, y, W, 64);
        ink(g, [[-10, y + 2], [W / 2, y + 3 + r() * 3], [W + 10, y + 2]], 7, '#4a2e1c');
        const x = (j * 191) % W; ink(g, [[x, y + 4], [x + 2, y + 62]], 6, '#4a2e1c'); dot(g, x + 12, y + 18, 4, '#4a2e1c'); dot(g, x + 12, y + 48, 4, '#4a2e1c');
      }
      grain(g, W, H, 260, r, 'rgba(110,62,30,.45)');
    } else if (kind === 'wall') {
      fill('#4a3326'); grain(g, W, H, 200, r, 'rgba(20,10,6,.6)');
    }
  }));
}
// 足場の上に重ねる床の絵。[x, z, w, d, h, 場所]
const FLOORS = [
  [40, -3, 7, 6, 12, 'niwa'], [25, -3, 7, 6, 10.98, 'niwa'], [4, -6, 13, 12, 8, 'soba'], [-16, -5, 10, 10, 7.6, 'soba'],
  [-25, -3, 6, 6, 14, 'butai'], [-37, 9, 9, 10, 13, 'butai'], [-48, 10, 7, 8, 13, 'goten'], [-78, 2, 6, 8, 14, 'fune'], [-108, 1, 10, 10, 11.48, 'zashiki'],
];
function floorArt(kind, w, d) {
  const U = 48, W = w * U, H = d * U;
  return canvas(W, H, (g) => {
    const r = rng(w * 53 + d * 7 + kind.charCodeAt(0));
    const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
    const box = (x, y, bw, bh, c, lw = 3, stroke = C.sumi) => shape(g, [[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]], c, lw, stroke);
    if (kind === 'niwa') {
      fill('#a8774a'); grain(g, W, H, 220, r, 'rgba(70,40,20,.4)');
      for (let i = 0; i < W * H / 500; i++) dot(g, r() * W, r() * H, 1.5 + r() * 3.5, r() < 0.5 ? '#76502f' : '#cb9c68');
      for (let x = 30, i = 0; x < W; x += 68, i++) shape(g, ell(x, H / 2 + (i % 2 ? 22 : -22), 27, 33, 9, r() * 3), '#b4b2a4', 5);
      // 井戸端の石
      const ex = W * 0.2, ey = H * 0.14;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) shape(g, ell(ex + i * 33 + (j % 2) * 16, ey + j * 28, 18, 14, 7, r()), ['#8d948f', '#a5a89c', '#727a7a'][(i + j) % 3], 4);
      for (let i = 0; i < 22; i++) { const x = r() * W, y = i % 2 ? r() * H * 0.14 : H - r() * H * 0.12; for (let k = -2; k <= 2; k++) ink(g, [[x, y], [x + k * 7, y - 18]], 4, C.moegi); }
    } else if (kind === 'soba') {
      fill('#7a4a2a'); for (let y = 0; y < H; y += 78) { box(-6, y, W + 12, 78, r() < 0.5 ? '#86522e' : '#6f4226', 4); } grain(g, W, H, 260, r, 'rgba(30,14,6,.5)');
      // のれんの藍の敷き布
      const top = H * 0.3, bh = H * 0.4;
      box(-6, top, W + 12, bh, C.ai, 6); pattern(g, [[0, top + 12], [W, top + 12], [W, top + bh - 12], [0, top + bh - 12]], 'seigaiha', '#dce6e8', 46);
      for (const y of [top + 7, top + bh - 7]) ink(g, [[0, y], [W, y]], 7, C.washi);
      for (let x = 70; x < W; x += 190) for (const y of [H * 0.14, H * 0.86]) { shape(g, ell(x, y, 26, 26), C.washi, 5); shape(g, ell(x, y, 15, 15), C.ai, 3); ink(g, [[x + 30, y - 20], [x + 62, y + 22]], 5, '#e2c38a'); ink(g, [[x + 40, y - 24], [x + 72, y + 18]], 5, '#e2c38a'); }
    } else if (kind === 'butai') {
      fill('#e9c98c'); for (let y = 0; y < H; y += 34) ink(g, [[0, y], [W, y]], 3, '#8a5a30'); grain(g, W, H, 220, r, 'rgba(150,90,40,.45)');
      // 舞台板の松の絵
      const s = Math.min(W, H) / 430;
      g.save(); g.translate(W * 0.5, H * 0.52); g.scale(s, s);
      ink(g, [[30, 190], [0, 100], [24, 20], [-16, -60], [-6, -130]], 46, C.sumi); ink(g, [[30, 190], [0, 100], [24, 20], [-16, -60], [-6, -130]], 32, '#7a4a2a');
      for (const [a, b] of [[[20, 40], [110, -10]], [[-8, -40], [-110, -70]], [[6, 100], [-90, 80]]]) { ink(g, [a, b], 20, C.sumi); ink(g, [a, b], 12, '#7a4a2a'); }
      for (const [x, y, k] of [[-6, -140, 1.15], [110, -30, 1], [-118, -86, 1], [-104, 66, 0.8], [104, 90, 0.7]]) {
        shape(g, [[-80, 22], [-66, -12], [-36, -16], [-18, -42], [22, -40], [38, -18], [72, -12], [80, 22]].map(([a, b]) => [x + a * k, y + b * k]), '#2f6b45', 7);
        for (let i = -2; i <= 2; i++) for (let q = -2; q <= 2; q++) ink(g, [[x + i * 24 * k, y + 8 * k], [x + (i * 24 + q * 7) * k, y + (-14 + Math.abs(q) * 4) * k]], 3, '#a9cf8a');
      }
      g.restore();
      for (const y of [12, H - 12]) ink(g, [[0, y], [W, y]], 14, '#1d1a1c');
    } else if (kind === 'goten') {
      fill('#4b3a48'); for (let x = 0; x < W; x += 58) { box(x, -6, 58, H + 12, r() < 0.5 ? '#54404e' : '#40303e', 4); ink(g, [[x + 20, r() * H], [x + 34, r() * H]], 3, C.sumi); }
      // 破れた畳
      for (const [fx, fy, fw, fh] of [[0.05, 0.08, 0.5, 0.3], [0.45, 0.5, 0.48, 0.3], [0.08, 0.66, 0.3, 0.26], [0.66, 0.12, 0.28, 0.24]]) {
        const x = fx * W, y = fy * H, tw = fw * W, th = fh * H, p = [];
        for (let i = 0; i < 6; i++) p.push([x + tw * i / 6, y + r() * 14]);
        for (let i = 0; i < 5; i++) p.push([x + tw - r() * 40, y + th * i / 5]);
        for (let i = 6; i > 0; i--) p.push([x + tw * i / 6, y + th - r() * 24]);
        for (let i = 5; i > 0; i--) p.push([x + r() * 16, y + th * i / 5]);
        shape(g, p, '#8f9472', 5);
        for (let q = y + 14; q < y + th - 18; q += 8) ink(g, [[x + 12, q], [x + tw - 36, q]], 1.5, 'rgba(40,44,24,.6)');
        for (let i = 0; i < 18; i++) { const q = y + r() * th; ink(g, [[x + tw - 30, q], [x + tw - 4 + r() * 22, q + r() * 20 - 10]], 2.5, '#c9c496'); }
        box(x + 8, y + 8, tw - 52, 14, '#4a2a5a', 3);
      }
    } else if (kind === 'fune') {
      fill('#56707c'); for (let y = 0; y < H; y += 48) box(-6, y, W + 12, 48, r() < 0.5 ? '#607c86' : '#4a6472', 4, '#12233f'); grain(g, W, H, 200, r, 'rgba(220,240,240,.4)');
      for (let x = 24; x < W; x += 96) for (let y = 24; y < H; y += 96) dot(g, x, y, 6, '#12233f');
      for (const y of [30, H - 30]) { ink(g, [[0, y], [W, y]], 18, '#c9a86a'); for (let x = 0; x < W; x += 20) ink(g, [[x, y - 8], [x + 12, y + 8]], 3, '#6a4a24'); }
    } else {
      // 座敷の畳。2x1 の畳に縁
      const tw = U * 4, th = U * 2;
      fill('#cfc47e');
      for (let j = 0, y = 0; y < H; y += th, j++) for (let x = -(j % 2) * tw / 2; x < W; x += tw) {
        box(x, y, tw, th, r() < 0.5 ? '#cbc078' : '#d8ce8c', 2);
        for (let q = y + 16; q < y + th - 12; q += 6) ink(g, [[x + 4, q], [x + tw - 4, q]], 1.2, 'rgba(100,104,40,.55)');
        for (const q of [y + 7, y + th - 7]) { box(x, q - 7, tw, 14, '#2c4a36', 2); for (let i = x + 14; i < x + tw; i += 30) dot(g, i, q, 3.5, C.oudo); }
      }
      for (const [x, y, bw, bh] of [[0, 0, W, 20], [0, H - 20, W, 20], [0, 0, 20, H], [W - 20, 0, 20, H]]) box(x, y, bw, bh, '#2c4a36', 4);
    }
  });
}
function floors(G) {
  for (const [x, z, w, d, h, kind] of FLOORS) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), basic('#fff', { map: floorArt(kind, w, d) }));
    put(G, m, x + w / 2, h + 0.006, z + d / 2);
  }
}
// 手すりの色 [x がこれより大きい所, 上の横木, 下の横木, 柱]
const RAILS = [
  [20, '#8d948f', '#7a5232', '#5a3a24'], [-22, C.ai, '#a9793f', '#6f4226'], [-45, '#1d1a1c', C.shu, '#1d1a1c'], [-57, '#5a3a66', '#40303e', '#2a1e2a'],
  [-72, C.hone, C.hone, '#d8c8a0'], [-98, '#c9a86a', '#2f5a72', '#1c3448'], [-200, '#2c4a36', C.oudo, '#4a3a1c'],
];
// 床の切り口: 板の腰と、下の朱の帯
const sideTex = () => loop(canvas(256, 128, (g, W, H) => {
  g.fillStyle = '#5a3524'; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 43) ink(g, [[x, 0], [x + 2, H]], 8, C.sumi);
  g.fillStyle = C.beni; g.fillRect(0, 0, W, 22); ink(g, [[0, 22], [W / 2, 24], [W, 22]], 6);
}));

// ───── 地面。場所ごとに色と柄を変える。[x0, x1] を 1 枚ずつ描く
const PLOTS = [
  [22, 64, 'earth'], [13, 22, 'river'], [-22, 13, 'town'], [-48, -22, 'dusk'], [-73, -48, 'night'], [-98, -73, 'sea'], [-135, -98, 'tatami'],
];
function plotTex(kind, wx, wz) {
  const W = Math.round(wx * 24), H = Math.round(wz * 24);
  return canvas(W, H, (g) => {
    const r = rng(wx * 31 + kind.length * 7 + kind.charCodeAt(1));
    const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
    const blot = (n, c, a, b) => { g.globalAlpha = 0.35; for (let i = 0; i < n; i++) shape(g, ell(r() * W, r() * H, a + r() * b, (a + r() * b) * 0.5, 9, r()), c, 0); g.globalAlpha = 1; };
    const tuft = (n, c) => { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H; for (let k = -2; k <= 2; k++) ink(g, [[x + k * 3, y], [x + k * 7, y - 14], [x + k * 13, y - 24 + Math.abs(k) * 5]], 3.5, c); } };
    const poly = (p, c, w) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = c; g.fill(); g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = C.sumi; g.stroke(); };
    // 碁盤に並ぶ長屋の屋根と白壁。路地を空けて、向きをそろえる
    const roofs = (cols, skip) => {
      for (let j = 0, y = 30; y < H; y += 175, j++) for (let x = (j % 2) * 90 - 60; x < W;) {
        const w = 120 + r() * 110, h = 74, c = cols[(r() * cols.length) | 0], gap = 26 + r() * 30;
        if (r() > skip) {
          poly([[x + 6, y + h - 4], [x + w - 6, y + h - 4], [x + w - 6, y + h + 34], [x + 6, y + h + 34]], '#e8d6ac', 4);
          for (let k = x + 20; k < x + w - 28; k += 34) { g.fillStyle = kind === 'dusk' ? '#f6b04a' : '#4a2e22'; g.fillRect(k, y + h + 8, 17, 24); ink(g, [[k + 8, y + h + 8], [k + 8, y + h + 32]], 2); }
          poly([[x + 14, y], [x + w - 14, y], [x + w + 4, y + h], [x - 4, y + h]], c, 5);
          for (let k = x + 16; k < x + w - 8; k += 13) ink(g, [[k, y + 8], [k + (k - x - w / 2) * 0.07, y + h - 4]], 3, 'rgba(20,14,16,.65)');
          ink(g, [[x + 12, y + 2], [x + w / 2, y - 1], [x + w - 12, y + 2]], 11);
        }
        x += w + gap;
      }
    };
    // すやり霞。画面の横(テクスチャの斜め)へたなびく
    const kasumi = (n, c, edge) => {
      for (let i = 0; i < n; i++) {
        g.save(); g.globalAlpha = 0.7; g.translate(r() * W, r() * H); g.rotate(-Math.PI / 4);
        const bar = (x, y, l, t) => { g.beginPath(); g.roundRect(x - l / 2, y - t / 2, l, t, t / 2); g.fill(); };
        const l = 260 + r() * 260, t = 30 + r() * 18, o = l * (0.25 + r() * 0.2);
        g.fillStyle = edge; bar(0, 0, l + 8, t + 8); bar(o, t * 0.85, l * 0.7 + 8, t + 8); g.fillStyle = c; bar(0, 0, l, t); bar(o, t * 0.85, l * 0.7, t); g.restore();
      }
    };
    if (kind === 'earth') { fill('#c7a568'); blot(60, '#a5804a', 30, 60); tuft(120, C.moegi); roofs(['#3d4a66', '#566078', '#7a4a34'], 0.3); kasumi(8, '#efe3c2', '#d8a878'); }
    else if (kind === 'town') { fill('#d6b57a'); blot(60, '#b98f52', 30, 60); tuft(40, C.moegi); roofs(['#3d4a66', '#2f4f7c', '#4a5670', '#6a6258'], 0.12); kasumi(8, '#f1e6c6', '#8fb3c4'); }
    else if (kind === 'dusk') {
      // 升席: 暗い藍の座に、木の仕切りと座布団と猫の頭
      fill('#1c2448');
      const n = 62, coats = ['tora', 'shiro', 'mike', 'gin', 'hachi', 'sabi'];
      for (let y = 0; y < H; y += n) for (let x = 0; x < W; x += n) {
        shape(g, ell(x + n / 2, y + n / 2, 22, 22, 8, r()), [C.ai, C.moegi, '#2f7a86', '#d9e2dc', '#3a3458'][r() * 5 | 0], 3);
        if (r() < 0.55) { g.save(); g.translate(x + n / 2, y + n / 2); g.rotate(Math.PI / 4); g.scale(0.22, 0.22); catHead(g, 0, 0, 1, coats[r() * 6 | 0]); g.restore(); }
      }
      for (let y = 0; y < H; y += n) ink(g, [[0, y], [W, y]], 6, '#7a5232');
      for (let x = 0; x < W; x += n) ink(g, [[x, 0], [x, H]], 6, '#7a5232');
    }
    else if (kind === 'river' || kind === 'sea') {
      const sea = kind === 'sea'; fill(sea ? '#173a68' : '#3a7a9c'); blot(60, sea ? '#0b1d3c' : '#1f4e8c', 40, 80);
      for (let y = 0; y < H + 40; y += sea ? 54 : 34) for (let x = (y % 68); x < W + 60; x += sea ? 80 : 56) {
        const s = sea ? 1.3 + r() * 0.5 : 0.7;
        for (let k = 0; k < 3; k++) ink(g, [[x - 30 * s + k * 7, y], [x - 16 * s + k * 4, y - 17 * s + k * 6], [x, y - 22 * s + k * 7], [x + 16 * s - k * 4, y - 17 * s + k * 6], [x + 30 * s - k * 7, y]], 4, k ? '#7fb0c4' : '#e8efe0');
        if (sea && r() < 0.4) for (let k = 0; k < 6; k++) { const a = -2.6 + k * 0.45; ink(g, [[x + Math.cos(a) * 20, y - 26 + Math.sin(a) * 12], [x + Math.cos(a) * 34, y - 26 + Math.sin(a) * 26], [x + Math.cos(a) * 34 + 8, y - 20 + Math.sin(a) * 26]], 7, '#f4f1de'); dot(g, x + r() * 90 - 45, y - 40 - r() * 24, 2 + r() * 4, '#f4f1de'); }
      }
    } else if (kind === 'night') {
      fill('#10122a'); blot(70, '#23264f', 50, 90); blot(40, '#07060f', 40, 80);
      for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, p = [[x - 90, y], [x - 40, y - 22], [x, y - 6], [x + 46, y - 26], [x + 100, y - 2]]; ink(g, p, 15, 'rgba(94,96,150,.6)'); ink(g, p.map(([a, b]) => [a + 16, b + 20]), 7, 'rgba(94,96,150,.4)'); }
      for (let i = 0; i < 160; i++) dot(g, r() * W, r() * H, r() < 0.93 ? 1.6 : 4, '#f2e6c8');
      for (let i = 0; i < 24; i++) { const x = r() * W, y = r() * H; shape(g, [[x, y - 26], [x + 9, y - 6], [x + 6, y + 4], [x - 6, y + 4], [x - 10, y - 8], [x - 3, y - 12]], '#6fc0c8', 3, '#cdeee4'); }
    } else {
      fill('#c9bd7a');
      const tw = 24 * 4, th = 24 * 8;
      for (let j = 0, y = 0; y < H; y += th, j++) for (let x = (j % 2) * -tw / 2; x < W; x += tw) {
        g.fillStyle = r() < 0.5 ? '#c4b872' : '#d0c584'; g.fillRect(x, y, tw, th);
        for (let k = 4; k < tw; k += 5) { g.fillStyle = 'rgba(110,100,40,.22)'; g.fillRect(x + k, y, 1.6, th); }
        g.fillStyle = '#2f4a44'; g.fillRect(x - 6, y, 12, th); ink(g, [[x - 6, y], [x - 6, y + th]], 3); ink(g, [[x, y], [x + tw, y]], 4);
      }
    }
  });
}
const GROUND = 4.4;
function ground(G) {
  for (const [x0, x1, kind] of PLOTS) {
    const z0 = -72, z1 = 40, m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), basic('#fff', { map: plotTex(kind, x1 - x0, z1 - z0) }));
    put(G, m, (x0 + x1) / 2, GROUND + (kind === 'river' ? -0.02 : 0), (z0 + z1) / 2);
  }
}

// ───── 家。正面は +z、横は +x を向く
function facade(w, h, o) {
  return canvas(Math.round(w * 64), Math.round(h * 64), (g, W, H) => {
    const r = rng(o.seed || 3);
    g.fillStyle = o.wall || '#d9c496'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a3524'; g.fillRect(0, H * 0.72, W, H * 0.28); for (let x = 6; x < W; x += 17) ink(g, [[x, H * 0.72], [x + 1, H]], 3);
    for (let x = 14; x < W - 60; x += 100) {
      const y = H * 0.3, ww = 72, hh = H * 0.7;
      g.fillStyle = o.lamp ? '#f6c566' : '#f5ecd2'; g.fillRect(x, y, ww, hh);
      for (let k = 1; k < 5; k++) ink(g, [[x + ww * k / 5, y], [x + ww * k / 5, y + hh]], 3); for (let k = 1; k < 6; k++) ink(g, [[x, y + hh * k / 6], [x + ww, y + hh * k / 6]], 3);
      ink(g, [[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh], [x, y]], 6);
      if (r() < 0.6) { const cx = x + ww * (0.3 + r() * 0.4), cy = y + hh * 0.6; for (const [px, py, rx, ry] of [[cx, cy, 16, 14], [cx, cy + 28, 20, 24]]) shape(g, ell(px, py, rx, ry), 'rgba(40,24,30,.7)', 0); for (const k of [-1, 1]) shape(g, [[cx + k * 15, cy - 6], [cx + k * 13, cy - 26], [cx + k * 2, cy - 13]], 'rgba(40,24,30,.7)', 0); }
    }
    if (o.noren) { const n = o.noren.length, nw = W * 0.6 / n; for (let i = 0; i < n; i++) { const x = W * 0.2 + i * nw; shape(g, [[x + 2, H * 0.12], [x + nw - 2, H * 0.12], [x + nw - 3, H * 0.52], [x + 3, H * 0.52]], o.cloth || C.ai, 4); g.fillStyle = C.washi; g.font = `bold ${Math.min(nw * 0.75, H * 0.3)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.noren[i], x + nw / 2, H * 0.32); } }
    ink(g, [[0, 4], [W / 2, 6], [W, 4]], 12);
  });
}
function roofTex(color) {
  return loop(canvas(128, 128, (g, W, H) => {
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 21) { ink(g, [[x, 0], [x + 1, H]], 7); ink(g, [[x + 9, 0], [x + 10, H]], 3, 'rgba(230,225,200,.5)'); }
    ink(g, [[0, H - 6], [W, H - 6]], 12);
  }));
}
function house(G, x, y, z, w, d, h, o = {}) {
  const g = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic('#fff', { map: facade(w, h, o) })); front.position.set(0, h / 2, d / 2);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(d, h), basic('#b9a27e', { map: facade(d, h, { wall: '#c9b083', seed: 8 }) })); side.rotation.y = Math.PI / 2; side.position.set(w / 2, h / 2, 0);
  const rt = roofTex(o.roof || '#3d4a66'); rt.repeat.set(w / 1.6, 1);
  const rise = 0.9, slope = Math.hypot(d / 2 + 0.35, rise), a = Math.atan2(rise, d / 2 + 0.35);
  for (const k of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.6, slope), basic(k > 0 ? '#fff' : '#9a9aa8', { map: rt, side: THREE.DoubleSide })); p.rotation.x = -Math.PI / 2 + k * a; p.position.set(0, h + rise / 2, k * (d / 4 + 0.17)); g.add(p); }
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([w / 2, h, d / 2, w / 2, h, -d / 2, w / 2, h + rise, 0], 3));
  g.add(front, side, new THREE.Mesh(tri, basic('#4a2e22', { side: THREE.DoubleSide })));
  return put(G, g, x, y, z);
}

// ───── ほかの絵
function bigPaw(g, W, H) {
  const arm = [[70, H], [60, 250], [40, 150], [66, 60], [128, 30], [190, 60], [216, 150], [196, 250], [186, H]];
  g.save(); path(g, arm); g.fillStyle = '#d98f36'; g.fill(); g.clip(); for (let y = 260; y < H; y += 46) ink(g, [[30, y], [128, y + 24], [226, y]], 22, '#5a2d14'); g.restore(); ink(g, arm, 12, C.sumi, true);
  shape(g, ell(128, 160, 50, 42), '#e88a86', 8);
  for (const [x, y] of [[66, 104], [106, 68], [152, 68], [190, 104]]) shape(g, ell(x, y, 19, 23), '#e88a86', 6);
}
function skull(g) {
  const r = rng(61);
  const bone = (pts, w = 12) => shape(g, pts, C.hone, w);
  bone([[256, 24], [372, 46], [450, 126], [470, 234], [438, 318], [396, 334], [390, 402], [346, 456], [256, 478], [166, 456], [122, 402], [116, 334], [74, 318], [42, 234], [62, 126], [140, 46]], 16);
  g.save(); path(g, [[256, 24], [372, 46], [450, 126], [470, 234], [438, 318], [396, 334], [390, 402], [346, 456], [256, 478], [166, 456], [122, 402], [116, 334], [74, 318], [42, 234], [62, 126], [140, 46]]); g.clip();
  for (let i = 0; i < 500; i++) dot(g, r() * 512, r() * 512, 1 + r() * 2.4, 'rgba(120,90,55,.5)');
  const q = g.createRadialGradient(230, 190, 90, 256, 256, 260); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(110,70,50,.65)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); g.restore();
  for (const k of [-1, 1]) {
    const x = 256 + k * 104;
    shape(g, [[x - 78, 232], [x - 46, 176], [x + 30, 166], [x + 80, 214], [x + 62, 292], [x - 8, 314], [x - 66, 288]], C.sumi, 14);
    ink(g, [[x - 96, 196], [x - 20, 140 + k * 6], [x + 94, 180]], 18, '#4a3428');
  }
  shape(g, [[256, 296], [290, 362], [266, 372], [256, 356], [246, 372], [222, 362]], C.sumi, 8);
  for (let i = 0; i < 9; i++) { const x = 150 + i * 26.5; bone([[x, 396], [x + 24, 396], [x + 20, 436], [x + 4, 436]], 6); }
  ink(g, [[138, 394], [256, 404], [374, 394]], 12);
  // 鉢のひび
  ink(g, [[250, 28], [270, 70], [244, 96], [262, 128], [250, 150]], 7); ink(g, [[262, 128], [296, 140], [306, 164]], 4);
}
function ribs(g) {
  const bone = (pts, w) => { ink(g, pts, w + 12, C.sumi); ink(g, pts, w, C.hone); };
  for (let i = 0; i < 9; i++) bone([[256, 20 + i * 52], [256, 58 + i * 52]], 34);
  for (let i = 0; i < 6; i++) for (const k of [-1, 1]) bone([[256 + k * 14, 70 + i * 60], [256 + k * (130 - i * 4), 44 + i * 60], [256 + k * (226 - i * 16), 96 + i * 62], [256 + k * (150 - i * 14), 150 + i * 62]], 23 - i);
  bone([[60, 34], [160, 14], [240, 38]], 24); bone([[452, 34], [352, 14], [272, 38]], 24);
}
// 定式幕の片側。破れた方の縁は flip で向きを変える
function curtain(g, W, H) {
  const r = rng(12), cols = ['#1d1a1c', '#c4642c', '#4f6b3c'];
  g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0);
  for (let y = 30; y <= H; y += 30) g.lineTo(W - r() * 60 - (y % 60 ? 4 : 34), y);
  g.lineTo(0, H); g.closePath(); g.clip();
  for (let x = 0, i = 0; x < W; x += 46, i++) { g.fillStyle = cols[i % 3]; g.fillRect(x, 0, 46, H); ink(g, [[x + 4, 0], [x + 12, H / 2], [x + 6, H]], 7, 'rgba(0,0,0,.45)'); ink(g, [[x + 30, 0], [x + 34, H / 2], [x + 28, H]], 4, 'rgba(255,240,200,.25)'); }
  g.restore();
}
function lantern(g, W, H, text) {
  shape(g, ell(64, 84, 46, 62, 14), '#e05a30', 6); for (let y = 36; y < 140; y += 14) ink(g, [[24, y], [64, y + 6], [104, y]], 2.5, 'rgba(40,16,10,.6)');
  for (const y of [20, 148]) shape(g, [[40, y - 8], [88, y - 8], [88, y + 8], [40, y + 8]], C.sumi, 3);
  g.fillStyle = C.sumi; g.font = 'bold 58px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 86);
}
function steam(g) { for (const [x, y, r] of [[64, 70, 40], [38, 84, 28], [92, 86, 26], [70, 42, 26]]) shape(g, ell(x, y, r, r * 0.85), '#f3efe2', 0); ink(g, [[20, 90], [40, 50], [70, 20], [96, 56], [112, 88]], 6, C.nezu); ink(g, [[46, 76], [64, 62], [80, 74], [70, 88], [60, 80]], 4, C.nezu); }
function waveArt(g, W, H) {
  const P = [[0, H], [30, 170], [110, 90], [210, 44], [310, 66], [350, 124], [330, 160], [300, 130], [250, 118], [262, 170], [330, 214], [430, 196], [512, H]];
  shape(g, P, C.ai, 10);
  g.save(); path(g, P); g.clip(); for (let i = 0; i < 9; i++) ink(g, [[10 + i * 40, H], [70 + i * 32, 170 + i * 4], [160 + i * 18, 96 + i * 9]], 8, i % 2 ? '#7fb0c4' : '#0e2a50'); g.restore();
  for (let i = 0; i < 11; i++) { const x = 130 + i * 21, y = 78 - Math.sin(i / 10 * Math.PI) * 40 + (i > 7 ? (i - 7) * 17 : 0); const c = [[x, y], [x + 22, y - 6], [x + 34, y + 14], [x + 26, y + 26]]; ink(g, c, 17, C.sumi); ink(g, c, 11, '#f4f1de'); }
  for (let i = 0; i < 24; i++) dot(g, 180 + (i * 61) % 240, 14 + (i * 37) % 90, 3 + (i % 4), '#f4f1de');
}
function fishHead(g) {
  shape(g, [[14, 150], [90, 56], [220, 24], [380, 70], [500, 130], [380, 226], [220, 256], [90, 224]], C.ai, 14);
  shape(g, [[14, 150], [90, 190], [220, 210], [380, 190], [500, 130], [380, 226], [220, 256], [90, 224]], '#e8e2cc', 8);
  ink(g, [[18, 156], [80, 170], [150, 158]], 16); for (let i = 0; i < 6; i++) shape(g, [[28 + i * 20, 160], [38 + i * 20, 180], [46 + i * 20, 163]], C.washi, 3);
  shape(g, ell(150, 104, 40, 38), '#e9c43e', 10);
  for (let k = 0; k < 4; k++) ink(g, [[250 + k * 34, 70], [224 + k * 36, 140], [256 + k * 34, 200]], 9, '#9cc0c8');
  ink(g, [[30, 138], [10, 100], [30, 60], [72, 40]], 9);
}
function fishTail(g) {
  const P = [[20, 128], [120, 96], [240, 14], [220, 90], [250, 128], [220, 170], [240, 246], [120, 160]];
  shape(g, P, C.ai, 12); for (let i = 0; i < 9; i++) ink(g, [[60, 128], [150, 60 + i * 17], [222, 30 + i * 25]], 5, '#9cc0c8');
}
function boss(g) {
  // 親分。どてらを着て、きせるを持つ
  const body = [[190, 270], [322, 270], [438, 340], [500, 500], [256, 512], [12, 500], [74, 340]];
  shape(g, body, '#2b2c5c', 0); pattern(g, body, 'koban', C.oudo, 56); ink(g, body, 14, C.sumi, true);
  ink(g, [[196, 274], [256, 400], [274, 440]], 40); ink(g, [[316, 274], [240, 392]], 40);
  shape(g, [[70, 440], [442, 440], [452, 484], [60, 484]], C.beni, 8);
  for (const k of [-1, 1]) { const x = 256 + k * 150; fur(g, ell(x, 432, 46, 36), 'tora', 10); }
  ink(g, [[400, 420], [462, 352], [494, 330]], 12, '#8a6a3a'); shape(g, ell(496, 322, 14, 11), C.oudo, 5);
  return catHead(g, 256, 170, 2, 'tora', {});
}
function sun(g) { shape(g, ell(128, 128, 112, 112, 20), C.shu, 8, C.beni); }

// ───── 玉を追う目つきの猫を置く
function makeCat(kit, o, size = 1.5) {
  let eyes;
  const map = canvas(256, 320, (g) => { eyes = drawCat(g, o); });
  const m = card(map, size, size * 1.25);
  kit.eyes.add(m, size, size * 1.25, 256, 320, eyes);
  return m;
}
const CATS = [
  // x, y(省くと地面), z, 柄, 姿, 着物, 大きさ, ほか
  [46.4, 12, -2.4, 'mike', 'wave', 1, 1.4], [42, null, -4.6, 'kuro', 'sit', 2, 2.4, { tenugui: 1 }], [37.5, null, -3.6, 'shiro', 'fan', 0, 2.6], [35, null, 4.2, 'tora', 'lie', undefined, 2.2, { shut: 1 }],
  [30.5, 10.98, -2.6, 'hachi', 'sit', 4, 1.5, { hachimaki: 1 }], [22, null, -4, 'gin', 'sit', undefined, 2.6], [20, null, 5, 'mike', 'wave', 3, 2.4],
  [15.6, 8, -5.2, 'sabi', 'eat', 0, 1.7, { tongue: 1 }], [10, 8, -5.3, 'kuro', 'eat', 1, 1.6, { tenugui: 1 }], [6, null, -8.5, 'tora', 'fan', 2, 3], [1.5, null, 5.4, 'shiro', 'sit', 3, 2.6, { hachimaki: 1 }],
  [-7.4, 7.6, -4.2, 'gin', 'eat', 5, 1.6, { tenugui: 1 }], [-11, 7.6, -4.3, 'mike', 'sit', 4, 1.4], [-13, null, 7.4, 'hachi', 'wave', 0, 2.8],
  [-20.4, 14, -2.4, 'shiro', 'sit', 2, 1.2, { tenugui: 1 }], [-27, 14 - 1.4, -3, 'sabi', 'fan', 1, 1.8],
  [-28.6, 13, 17.8, 'tora', 'fan', 5, 1.7, { hachimaki: 1 }], [-35.6, 13, 17.9, 'mike', 'wave', 3, 1.8],
  [-43, 13, 17.2, 'kuro', 'sit', 1, 1.4], [-76.8, 14, 2.8, 'hachi', 'sit', 0, 1.5, { hachimaki: 1 }], [-73.4, 14, 9.2, 'gin', 'wave', 1, 1.4],
  [-106.8, 11.48, 9.4, 'shiro', 'wave', 1, 1.6], [-100, 11.48, 2, 'kuro', 'sit', 3, 1.4], [-99.4, 11.48, 9.8, 'mike', 'lie', undefined, 1.6, { shut: 1 }],
];

let S = null; // この面の動く飾り
function build(kit) {
  const { group: G, anim, base } = kit;
  ground(G); floors(G);
  const eyes = new Eyes(G); kit.eyes = eyes;
  S = { eyes, night: 0 };

  // 猫たち。一匹ずつ息をして、時々跳ねる
  const cats = CATS.map(([x, y, z, kind, pose, kimono, size, more], i) => {
    const m = makeCat(kit, Object.assign({ kind, pose, kimono, flip: i % 2 }, more), size);
    put(G, m, x, y ?? GROUND + 0.05, z); return { m, y: m.position.y, ph: i * 1.7 };
  });
  anim.push((t) => { for (const c of cats) { const k = Math.sin(t * 2.2 + c.ph); c.m.scale.set(1 - 0.018 * k, 1 + 0.035 * k, 1); c.m.position.y = c.y + Math.max(0, Math.sin(t * 0.9 + c.ph * 3) - 0.95) * 4; } });
  anim.push((t, w) => eyes.update(w.ball));

  // 鈴の墨の輪郭
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.385, 28), basic(C.sumi)); rim.quaternion.copy(Q); G.add(rim);
  anim.push((t, w) => rim.position.set(w.ball.x, w.ball.y, w.ball.z).addScaledVector(FWD, -0.2));

  // 1 長屋の朝と屋根
  house(G, 43.5, 9.6, -6.6, 7.4, 3, 3.6, { seed: 2 }); house(G, 35, 9, -6.4, 6.6, 3, 3.4, { seed: 5, roof: '#566078' }); house(G, 28, 8.4, -6.8, 5.6, 3, 3.4, { seed: 7, noren: '長屋', cloth: C.beni });
  house(G, 36, GROUND, 9.5, 6, 3, 2.6, { seed: 4, roof: '#7a4a34' });
  // 井戸と洗濯物
  for (const [x, z] of [[39, -4.2], [32, -4.4]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.55, 2.2, 12), basic('#8a6238')); put(G, w, x, 9.9, z); for (const y of [10.2, 10.9]) { const q = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 16), basic(C.sumi)); q.rotation.x = Math.PI / 2; put(G, q, x, y, z); } }

  // 3 そば屋の町
  house(G, 11, 6, -9, 7, 3, 3.6, { noren: 'そば', seed: 11, lamp: 0 }); house(G, 2.6, 5.2, -9, 5, 3, 3.2, { noren: 'めし', cloth: C.moegi, seed: 13 });
  house(G, -7, 5.6, -8.2, 6, 3, 3.4, { noren: 'うどん', cloth: C.beni, seed: 17 }); house(G, -15, 5.4, -8.4, 6.4, 3, 3.2, { seed: 19, roof: '#2f4f7c' });
  // 積んだ丼
  const bowlM = [basic('#f2ead2'), basic(C.ai), basic(C.shu)];
  const bowlG = new THREE.LatheGeometry([[0, 0], [0.22, 0.02], [0.42, 0.22], [0.46, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 14);
  for (const [x, z, n] of [[16, -3.8, 5], [15.3, -2.6, 3], [5, 4.6, 4], [-6.8, -4.4, 6]]) for (let i = 0; i < n; i++) { const m = new THREE.Mesh(bowlG, bowlM[i % 3]); m.material.side = THREE.DoubleSide; put(G, m, x + Math.sin(i * 2) * 0.05, (x > 0 ? 8 : 7.6) + i * 0.17, z); }

  // 寄せ絵: 猫が集まって、大きな猫の顔になる
  {
    const tile = (kind) => canvas(128, 128, (g) => { fur(g, ell(64, 66, 46, 44), kind, 6); const p = [[100, 86], [70, 112], [34, 98], [30, 74]]; ink(g, p, 20); ink(g, p, 12, FUR[kind][0]); g.save(); g.translate(64, 50); g.scale(0.5, 0.5); catHead(g, 0, 0, 1, kind, { shut: 1 }); g.restore(); });
    const face = [];
    const line = (u0, v0, u1, v1, n, k) => { for (let i = 0; i < n; i++) face.push([mix(u0, u1, i / (n - 1)), mix(v0, v1, i / (n - 1)), k]); };
    const arc = (u, v, ru, rv, n, k) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; face.push([u + Math.cos(a) * ru, v + Math.sin(a) * rv, k]); } };
    // 顔の上は画面の上(u の -)。u は画面の右、v は画面の下。k: 0 茶トラ, 1 黒, 2 白
    arc(0, 0.3, 4, 3.3, 40, 0);
    for (const s of [-1, 1]) {
      line(s * 3.6, -1.6, s * 3.6, -5, 6, 0); line(s * 3.6, -5, s * 1.4, -2.9, 6, 0);
      arc(s * 1.6, -0.6, 1, 0.75, 11, 2); line(s * 1.6, -0.95, s * 1.6, -0.25, 3, 1);
      for (const [v0, v1] of [[0.9, 0.3], [1.5, 1.6], [2.1, 2.9]]) line(s * 1.5, v0, s * 5.4, v1, 7, 2);
    }
    face.push([-0.45, 0.6, 1], [0, 0.6, 1], [0.45, 0.6, 1], [0, 1.1, 1]);
    for (const [u, v] of [[0, 1.6], [-0.45, 2.1], [0.45, 2.1], [-0.95, 1.9], [0.95, 1.9]]) face.push([u, v, 2]);
    const cx = -2.2, cz = 9.4, r = rng(8), c45 = Math.SQRT1_2, y = 6.6;
    const deck = new THREE.Mesh(new THREE.CircleGeometry(6.3, 40).rotateX(-Math.PI / 2), basic('#24406e')); put(G, deck, cx, y - 0.06, cz);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.14, 6, 48).rotateX(Math.PI / 2), basic(C.beni)); put(G, rim, cx, y - 0.04, cz);
    // 集まるにつれて浮かぶ、顔の下地
    const under = canvas(512, 512, (g) => {
      const P = (u, v) => [256 + u * 40, 256 + v * 40];
      for (const s of [-1, 1]) shape(g, [P(s * 3.7, -1), P(s * 3.6, -5), P(s * 1.2, -2.7)], '#e2b56a', 6);
      shape(g, ell(256, 268, 160, 132, 28), '#e2b56a', 6);
    });
    const base = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 12.8).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), flat(under, { transparent: true, alphaTest: 0.02, depthWrite: false }));
    put(G, base, cx, y - 0.03, cz);
    const sets = [tile('tora'), tile('kuro'), tile('shiro')].map((map, k) => {
      const list = face.filter((f) => f[2] === k).map(([u, v]) => ({ tx: cx + (u + v) * c45, tz: cz + (v - u) * c45, x: cx + (r() - 0.5) * 16, z: cz + (r() - 0.5) * 16, ph: r() * TAU }));
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), flat(map), list.length); im.frustumCulled = false; G.add(im); return { im, list };
    });
    const o = new THREE.Object3D(); let since = null;
    anim.push((t, w) => {
      if (!w.found?.has('yose')) since = null; else since ??= t;
      const k = since === null ? 0 : smooth(0, 2.6, t - since);
      base.material.opacity = smooth(0.55, 1, k);
      for (const { im, list } of sets) {
        list.forEach((c, i) => {
          const hop = Math.abs(Math.sin(t * 6 + c.ph)) * 0.5 * Math.sin(Math.PI * k);
          o.position.set(mix(c.x, c.tx, k), y + hop + i * 0.0006, mix(c.z, c.tz, k)); o.rotation.y = (1 - k) * c.ph; o.updateMatrix(); im.setMatrixAt(i, o.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    });
  }

  // 4 湯屋の煙突
  house(G, -22, 8.8, -6, 5.6, 2.6, 3.6, { noren: '湯', cloth: C.ai, seed: 23, roof: '#2b3552' });
  {
    const brick = loop(canvas(128, 256, (g, W, H) => { g.fillStyle = '#8a4a34'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) { ink(g, [[0, y], [W, y]], 5); for (let x = (y / 32 % 2) * 32; x < W; x += 64) ink(g, [[x, y], [x, y + 32]], 5); } }));
    brick.repeat.set(2, 3);
    for (const [x, z, ry, w] of [[-17.5, -1.7, 0, 3.2], [-19.15, 0, Math.PI / 2, 3.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 7.2), basic(ry ? '#c9b0a0' : '#fff', { map: brick, side: THREE.DoubleSide })); m.rotation.y = ry; if (ry) { m.scale.y = 0.78; put(G, m, x, 10.4, z); } else put(G, m, x, 11, z); }
    const puff = canvas(128, 128, steam), list = [];
    for (let i = 0; i < 14; i++) { const m = card(puff, 1.3, 1.3); m.userData.fx = true; m.material.transparent = true; m.material.alphaTest = 0.05; m.material.depthWrite = false; G.add(m); list.push(m); }
    anim.push((t) => list.forEach((m, i) => { const k = (t * 0.28 + i / 14) % 1; m.position.set(-17.5 + Math.sin(i * 2.4 + t) * 0.8, 6.8 + k * 10, Math.cos(i * 1.7) * 0.8 - 0.4); m.scale.setScalar(0.5 + k * 0.9); m.material.opacity = 0.85 * Math.sin(Math.PI * k); }));
  }

  // 5 芝居小屋
  {
    const lamp = canvas(128, 168, (g, W, H) => lantern(g, W, H, '猫'));
    for (const [x, y, z] of [[-27, 14.6, 8], [-29.5, 14.2, 8], [-34, 14, 8.3], [-36.5, 14, 8.3], [-28.3, 13.9, 18.6], [-36, 13.9, 18.6]]) { const m = card(lamp, 0.8, 1.05); put(G, m, x, y, z); anim.push((t) => { m.position.y = y + Math.sin(t * 1.6 + x) * 0.07; }); }
    house(G, -30, 10.4, 4.6, 5, 2.4, 3, { noren: '芝居', cloth: C.beni, lamp: 1, seed: 29, roof: '#4a2430' });
    // 客席の猫。こちらに顔を向けて、藍・緑・白の着物で並ぶ
    const seat = [['tora', 0], ['shiro', 2], ['kuro', 5], ['mike', 0], ['gin', 2], ['hachi', 5]].map(([k, n]) => canvas(128, 160, (g) => {
      const [pat, col, mark] = KIMONO[n], body = [[20, 158], [30, 96], [64, 82], [98, 96], [108, 158]];
      shape(g, body, col, 0); pattern(g, body, pat, mark, 30); ink(g, body, 6, C.sumi, true);
      shape(g, [[46, 90], [64, 118], [82, 90]], C.washi, 4);
      catHead(g, 64, 56, 0.66, k);
    }));
    const heads = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const m = card(seat[(i + j * 2) % 6], 1.2, 1.5); put(G, m, -44 + i * 2 + (j % 2), 9.7 - j * 0.5, 19.8 + j * 1.5); heads.push(m); }
    anim.push((t) => heads.forEach((m, i) => { m.position.x = -44 + (i % 9) * 2 + ((i / 9 | 0) % 2) + Math.sin(t * 1.3 + i * 2) * 0.1; }));
    // 提灯の灯の輪
    const glow = canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(255,224,150,.75)'); q.addColorStop(0.5, 'rgba(255,170,80,.3)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
    const halo = (x, y, z, size) => { const m = card(glow, size, size, true); m.geometry.translate(0, -size / 2, 0); Object.assign(m.material, { transparent: true, alphaTest: 0.01, depthWrite: false, blending: THREE.AdditiveBlending }); m.userData.fx = true; put(G, m, x, y, z); };
    for (const [x, y, z] of [[-27, 15.1, 8], [-29.5, 14.7, 8], [-28.3, 14.4, 18.6], [-36, 14.4, 18.6]]) halo(x, y, z, 1.8);
    // 定式幕。奥で破れて左右に割れる
    const map = canvas(512, 384, curtain), halves = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.8).translate(0, 2.4, 0), flat(map)); m.scale.x = s; G.add(m); return m; });
    for (const x of [-52.6, -39.8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6, 8), basic('#4a2e1c')); put(G, p, x, 14.6, 8.6); }
    // 舞台の背: 松の絵の板と、縞の袖幕、提灯
    const pine = canvas(512, 320, (g, W, H) => {
      g.fillStyle = '#e8bc5a'; g.fillRect(0, 0, W, H); for (let x = 64; x < W; x += 64) ink(g, [[x, 0], [x, H]], 2.5, 'rgba(110,70,20,.6)');
      const trunk = [[268, 320], [236, 230], [276, 150], [232, 90], [250, 50]]; ink(g, trunk, 44, C.sumi); ink(g, trunk, 30, '#7a4a2a');
      for (const [x, y, k] of [[252, 56, 1.1], [384, 120, 1], [118, 104, 1], [142, 224, 0.85], [384, 232, 0.8]]) {
        ink(g, [[252, y + 40], [x, y + 12]], 12, '#4a2a18');
        shape(g, [[-94, 26], [-76, -14], [-42, -18], [-22, -48], [26, -46], [44, -20], [84, -14], [94, 26]].map(([a, b]) => [x + a * k, y + b * k]), '#2a6a48', 6);
        for (let i = -2; i <= 2; i++) for (let q = -2; q <= 2; q++) ink(g, [[x + i * 29 * k, y + 12 * k], [x + (i * 29 + q * 8) * k, y + (-13 + Math.abs(q) * 4) * k]], 3, '#b4d890');
      }
      ink(g, [[4, 4], [W - 4, 4], [W - 4, H - 4], [4, H - 4]], 14, C.sumi, true);
    });
    const stripe = canvas(128, 320, (g, W, H) => { [C.ai, C.washi, C.moegi, C.ai, C.washi, C.moegi].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * W / 6, 0, W / 6 + 1, H); }); for (let i = 0; i <= 6; i++) ink(g, [[i * W / 6, 0], [i * W / 6, H]], 4); });
    const wall = (map, w, h, x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic('#fff', { map, side: THREE.DoubleSide })); put(G, m, x, 13 + h / 2, 8.6); };
    wall(pine, 5.6, 3.5, -36.3); wall(stripe, 1.3, 3.5, -32.85); wall(stripe, 1.3, 3.5, -39.75);
    for (let x = -39.4; x <= -33; x += 1.25) { const m = card(lamp, 0.65, 0.85); put(G, m, x, 16.6, 8.8); halo(x, 17, 8.9, 1.9); }
    let since = null;
    anim.push((t, w) => {
      if (!w.found?.has('maku')) since = null; else since ??= t;
      const k = since === null ? 0 : smooth(0.2, 2.2, t - since);
      halves.forEach((m, i) => { const s = i ? -1 : 1; m.position.set(-46.2 - s * (3.1 + k * 5.4), 12.6 - k * 1.6, 8.6); m.rotation.z = -s * k * 0.16; });
    });
  }

  // 6 骸骨
  {
    const N = 18.5, skm = card(canvas(1024, 1024, (g) => { g.scale(2, 2); skull(g); }), N, N), body = card(canvas(512, 512, ribs), 13, 13);
    const kitten = makeCat(kit, { kind: 'mike', pose: 'wave' }, 2.4);
    G.add(body, skm, kitten);
    const glow = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.85, 16), basic('#ffb23c')); m.quaternion.copy(Q); G.add(m); return m; });
    const bone = basic(C.hone), dark = basic(C.sumi);
    const limb = (r) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.75, 1, 10), bone), o = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r, 1, 10), basic(C.sumi, { side: THREE.BackSide })); o.scale.set(1, 1.02, 1); g.add(a, o); G.add(g); return g; };
    const joint = (r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), bone), o = new THREE.Mesh(new THREE.SphereGeometry(r * 1.2, 12, 8), basic(C.sumi, { side: THREE.BackSide })); m.add(o); G.add(m); return m; };
    const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), span = (g, a, b) => { d.subVectors(b, a); const l = d.length(); g.position.addVectors(a, b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(up, d.normalize()); g.scale.set(1, l, 1); };
    const upper = limb(0.8), lower = limb(0.42), ulna = limb(0.36), elbow = joint(1), wrist = joint(0.75);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Vector3(), P = new THREE.Vector3();
    anim.push((t, w) => {
      const b = w.ball, k = smooth(-39, -47, b.x) * (1 - smooth(-72.5, -76, b.x)) * (b.y > 12 ? 1 : 0);
      const tray = w.movers.find((m) => m.skin === 'bonehand');
      const vis = k > 0.001; for (const m of [skm, body, kitten, upper, lower, ulna, elbow, wrist, ...glow]) m.visible = vis;
      if (!tray) return;
      // 顔は玉より奥の、画面の左上。玉が進んだら少しだけ追う
      P.set(clamp(b.x, -66, -52), 15.5, clamp(b.z, 8, 14)).addScaledVector(FWD, 9).addScaledVector(RIGHT, globalThis.innerHeight > globalThis.innerWidth ? -3.4 : -7).addScaledVector(SKY, -4.6);
      P.addScaledVector(SKY, -(1 - k) * 17 + Math.sin(t * 1.1) * 0.3);
      skm.position.copy(P); skm.position.addScaledVector(OUT, 0.4);
      body.position.copy(P).addScaledVector(UP, -10.6).addScaledVector(OUT, -0.4);
      kitten.position.copy(P).addScaledVector(UP, N * 0.905).addScaledVector(RIGHT, 2.4).addScaledVector(OUT, 0.6);
      // 眼窩の火が玉を追う
      glow.forEach((m, i) => {
        m.position.copy(skm.position).addScaledVector(UP, N * (1 - 240 / 512)).addScaledVector(RIGHT, (i ? 1 : -1) * N * 104 / 512);
        d.set(b.x - m.position.x, b.y - m.position.y, b.z - m.position.z); const dx = d.dot(RIGHT), dy = d.dot(UP), l = Math.hypot(dx, dy) || 1;
        m.position.addScaledVector(RIGHT, dx / l * 0.65).addScaledVector(UP, dy / l * 0.55).addScaledVector(OUT, 0.1); m.scale.setScalar(0.85 + 0.2 * Math.sin(t * 7 + i));
      });
      // 肩から手のひらの下へ腕を伸ばす
      A.copy(P).addScaledVector(RIGHT, -6).addScaledVector(UP, -1);
      B.set(tray.px, tray.py - 0.55 - (1 - k) * 8, tray.pz);
      E.addVectors(A, B).multiplyScalar(0.5); E.y -= 2.6; E.addScaledVector(RIGHT, -2.4);
      span(upper, A, E); span(lower, E, B); span(ulna, A.copy(E).addScaledVector(SKY, -0.9), P.copy(B).addScaledVector(SKY, -0.7)); elbow.position.copy(E); wrist.position.copy(B);
    });
  }

  // 7 嵐の海: 波の立て札と大魚
  {
    const map = canvas(512, 256, waveArt), waves = [], r = rng(33);
    for (let i = 0; i < 46; i++) {
      const front = i % 2, x = -74 - r() * 25, z = front ? 12 + r() * 12 : -2 - r() * 14, s = 3 + r() * 3;
      const m = card(map, s, s / 2); if (i % 3 === 0) m.scale.x = -1; put(G, m, x, front ? 5 + r() * 1.5 : 7 + r() * 3, z); waves.push({ m, x, y: m.position.y, ph: r() * TAU });
    }
    anim.push((t) => { for (const q of waves) { q.m.position.y = q.y + Math.sin(t * 1.8 + q.ph) * 0.7; q.m.position.x = q.x + Math.cos(t * 1.8 + q.ph) * 0.8; } });
    const head = card(canvas(512, 280, fishHead), 7.4, 4), tail = card(canvas(256, 256, fishTail), 4.6, 4.6);
    put(G, head, -96, 9.4, 9.2); tail.scale.x = -1; put(G, tail, -79.5, 10.6, 9);
    const fish = kit.lv.sheets.find((q) => q.skin === 'uo');
    if (fish) {
      const cols = fish.nu + 1, edgeZ = (j) => fish.pts[j * cols][2], j = edgeZ(0) > edgeZ(fish.nv) ? 0 : fish.nv, pos = [], uv = [], idx = [];
      for (let i = 0; i < cols; i++) {
        const [x, y, z] = fish.pts[j * cols + i], u = i / fish.nu, deep = 0.7 + 2.6 * Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.06 + u * 0.88))));
        pos.push(x, y - 0.3, z, x, y - 0.3 - deep, z + 0.5); uv.push(u * 4, 1, u * 4, 0);
        if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
      const map = loop(canvas(256, 256, (g, W, H) => {
        g.fillStyle = C.ai; g.fillRect(0, 0, W, H); g.fillStyle = '#ece5cd'; g.fillRect(0, H * 0.52, W, H * 0.48);
        for (let x = 0; x < W; x += 43) { ink(g, [[x, 30], [x + 22, 62], [x, 94]], 6, '#9cc0c8'); ink(g, [[x, H * 0.62], [x + 20, H * 0.8], [x + 24, H]], 4, '#8a8676'); }
        ink(g, [[0, H * 0.52], [W / 2, H * 0.55], [W, H * 0.52]], 10); ink(g, [[0, H - 5], [W / 2, H - 7], [W, H - 5]], 10); ink(g, [[0, 6], [W / 2, 8], [W, 6]], 10);
      }));
      G.add(new THREE.Mesh(geo, basic('#fff', { map, side: THREE.DoubleSide })));
    }
    const eyeMap = canvas(128, 128, (g) => { dot(g, 64, 64, 46, C.sumi); dot(g, 50, 50, 13, '#fff'); });
    const eye = card(eyeMap, 0.8, 0.8); G.add(eye);
    anim.push((t) => {
      head.position.y = 9.4 + Math.sin(t * 1.7) * 0.2; tail.rotation.z = Math.sin(t * 2.3) * 0.2;
      eye.position.copy(head.position).addScaledVector(RIGHT, (150 / 512 - 0.5) * 7.4).addScaledVector(UP, (1 - 104 / 280) * 4 - 0.4).addScaledVector(OUT, 0.05);
      eye.scale.y = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1;
    });
    // 稲妻
    const bolt = card(canvas(128, 384, (g) => { const p = [[80, 0], [44, 110], [78, 128], [30, 250], [62, 256], [26, 384]]; ink(g, p, 26, '#f6d35a'); ink(g, p, 10, '#fffbe8'); }), 3, 9); G.add(bolt);
    anim.push((t) => { const k = (t % 3.7); bolt.visible = k < 0.28 && (k < 0.1 || k > 0.16); bolt.position.set(-95 + 8 * ((t / 3.7 | 0) % 3), 9, -9); });
  }

  // 8 親分と朝日
  {
    let eyesAt; const map = canvas(512, 512, (g) => { eyesAt = boss(g); });
    const m = card(map, 6, 6); eyes.add(m, 6, 6, 512, 512, eyesAt); put(G, m, -107.4, 11.5, 2);
    const s = card(canvas(256, 256, sun), 9, 9); put(G, s, -118, 8.5, -6);
    anim.push((t) => { m.scale.y = 1 + Math.sin(t * 1.4) * 0.015; });
    house(G, -101, 8.4, -4.2, 6, 2.6, 3.4, { seed: 41, roof: '#2f4f7c', noren: '福', cloth: C.shu });
  }

  // 床を支える柱
  {
    const spots = [];
    for (const c of kit.lv.cells.values()) if (c.x % 3 === 0 && c.z % 3 === 0) spots.push([c.x + 0.5, c.h[0], c.z + 0.5]);
    for (const s of kit.lv.sheets) if (s.skin !== 'uo' && s.skin !== 'hone') for (let n = 0; n < s.pts.length; n += 1) { const p = s.pts[n]; if (n % (s.nu + 1) % 12 === 6 && (n / (s.nu + 1) | 0) === s.nv / 2) spots.push([p[0], p[1], p[2]]); }
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 1, 6), basic('#4a2e1c'), spots.length), o = new THREE.Object3D();
    spots.forEach(([x, y, z], i) => { const h = y - 0.4 - GROUND; o.position.set(x, GROUND + h / 2, z); o.scale.set(1, h, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    G.add(im);
  }
}

// ───── 手すり: 木の柵(骨の道は骨)。高い壁は煙突の絵に任せる
function rails(list) {
  const low = list.filter((q) => q.e[1] < 1), G = new THREE.Group(), posts = [];
  const bar = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), basic('#fff'), low.length * 2), col = new THREE.Color();
  const M = new THREE.Matrix4(), v = (a) => new THREE.Vector3(...a);
  low.forEach((q, i) => {
    const [, top, under, leg] = RAILS.find(([x]) => q.c[0] > x), base = v(q.c).addScaledVector(v(q.v), -(q.e[1] - 0.05));
    [q.e[1] * 2 - 0.1, q.e[1] - 0.05].forEach((h, k) => {
      M.makeBasis(v(q.u).multiplyScalar(q.e[0] * 2), v(q.v).multiplyScalar(k ? 0.07 : 0.11), v(q.w).multiplyScalar(0.1)).setPosition(base.clone().addScaledVector(v(q.v), h));
      bar.setMatrixAt(i * 2 + k, M); bar.setColorAt(i * 2 + k, col.set(k ? under : top));
    });
    const n = Math.max(1, Math.round(q.e[0] * 2 / 1.1));
    for (let j = 0; j <= n; j++) posts.push([base.clone().addScaledVector(v(q.u), -q.e[0] + 0.06 + (q.e[0] * 2 - 0.12) * j / n), q.e[1] * 2, leg]);
  });
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 6), basic('#fff'), posts.length), o = new THREE.Object3D();
  posts.forEach(([p, h, leg], i) => { o.position.set(p.x, p.y + h / 2, p.z); o.scale.set(1, h, 1); o.updateMatrix(); post.setMatrixAt(i, o.matrix); post.setColorAt(i, col.set(leg)); });
  G.add(bar, post);
  return G;
}

function mover(m) {
  const G = new THREE.Group();
  if (m.skin === 'paw') {
    // 猫の前足がにゅっと出て、はじく
    const p = card(canvas(256, 512, bigPaw), 2.2, 4.4, false); p.rotation.set(0, Math.PI / 2, 0);
    const arm = new THREE.Group(); arm.add(p); p.position.set(0, -3.6, 0); G.add(arm);
    const pad = canvas(128, 128, (g) => { shape(g, ell(64, 80, 32, 26), C.shu, 6); for (const [x, y] of [[24, 50], [48, 26], [80, 26], [104, 50]]) shape(g, ell(x, y, 12, 14), C.shu, 5); });
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), flat(pad)); mark.position.y = 0.02; G.add(mark);
    arm.position.set(1.25, -0.1, 0);
    G.position.set(m.x, m.y, m.z);
    G.userData.tick = (t, w) => { const a = w.t - m.hit, k = a < 0 || a > 1.1 ? 0 : a < 0.16 ? a / 0.16 : 1 - smooth(0.45, 1.1, a); arm.rotation.z = -0.35 + k * 1.15; arm.position.y = -0.1 + Math.sin(t * 2) * 0.06 + k * 0.5; mark.scale.setScalar(1 + 0.1 * Math.sin(t * 5)); };
  } else if (m.skin === 'bonehand') {
    const bone = basic(C.hone), line = basic(C.sumi, { side: THREE.BackSide });
    const piece = (geo, x, y, z) => { const a = new THREE.Mesh(geo, bone), o = new THREE.Mesh(geo, line); o.scale.setScalar(1.18); a.add(o); a.position.set(x, y, z); G.add(a); return a; };
    const palm = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.85, 0.34, 20), basic('#e4d4ac')); palm.position.y = -0.18; G.add(palm);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 28).rotateX(Math.PI / 2), basic(C.sumi)); edge.position.y = -0.01; G.add(edge);
    for (let i = 0; i < 5; i++) ink3(i);
    function ink3(i) {
      // 指は奥の側で立ち、玉をかこむ
      const a = Math.PI * (0.95 + i * 0.2), dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      let p = dir.clone().multiplyScalar(1.05).setY(-0.15);
      for (let k = 0; k < 3; k++) {
        const q = dir.clone().multiplyScalar(1.05 + [0.85, 1.35, 1.25][k]).setY([0.2, 1.1, 2.1][k] - (i === 0 || i === 4 ? 0.4 : 0));
        const d = q.clone().sub(p), c = piece(new THREE.CylinderGeometry(0.18, 0.23, d.length() * 0.82, 8), 0, 0, 0);
        c.position.copy(p).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); p = q;
      }
      piece(new THREE.SphereGeometry(0.19, 8, 6), p.x, p.y, p.z);
    }
    G.userData.tick = () => G.position.set(m.px, m.py, m.pz);
  } else if (m.skin === 'mawari') {
    const map = canvas(512, 512, (g) => {
      shape(g, ell(256, 256, 250, 250, 24), '#c98a4a', 12);
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16; ink(g, [[256, 256], [256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244]], 7, '#5a3524'); }
      shape(g, ell(256, 256, 150, 150, 20), C.washi, 10); pattern(g, ell(256, 256, 146, 146, 20), 'seigaiha', C.ai, 56);
      shape(g, ell(256, 256, 62, 62), C.shu, 8); g.fillStyle = C.washi; g.font = 'bold 76px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('猫', 256, 262);
    });
    const d = new THREE.Mesh(new THREE.CircleGeometry(m.r, 48).rotateX(-Math.PI / 2), basic('#fff', { map })), side = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 0.5, 48, 1, true), basic(C.beni));
    side.position.y = -0.25; G.add(d, side); G.position.set(m.x, m.y, m.z);
    G.userData.tick = () => { G.rotation.y = m.yaw; };
  } else if (m.skin === 'demae') {
    // 出前の猫。丼を高く積んで走る
    const body = card(canvas(256, 320, (g) => { drawCat(g, { kind: 'tora', pose: 'wave', kimono: 0, hachimaki: 1 }); dot(g, 95, 93, 6, C.sumi); dot(g, 161, 93, 6, C.sumi); }), 1.25, 1.55);
    const stack = card(canvas(128, 256, (g) => { for (let i = 0; i < 5; i++) { const y = 224 - i * 46, x = 64 + Math.sin(i * 1.7) * 9; shape(g, [[x - 46, y - 18], [x + 46, y - 18], [x + 26, y + 24], [x - 26, y + 24]], i % 2 ? C.shu : C.ai, 6); shape(g, ell(x, y - 18, 46, 9), C.washi, 4); } }), 0.7, 1.4);
    G.add(body, stack); stack.position.set(-0.45, 1.05, 0.5);
    G.userData.tick = (t) => { G.position.set(m.px, m.py + Math.abs(Math.sin(t * 9)) * 0.08, m.pz); stack.rotation.z = Math.sin(t * 5) * 0.06; };
  } else if (m.skin === 'donburi') {
    const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.26, 0.02], [m.r, 0.36], [m.r + 0.05, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 22), basic(C.ai, { side: THREE.DoubleSide }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(m.r + 0.05, 0.05, 6, 24).rotateX(Math.PI / 2), basic(C.washi)); rim.position.y = 0.5;
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r - 0.02, 22).rotateX(-Math.PI / 2), basic('#fff', { map: floorTex('udon') })); top.position.y = 0.44;
    G.add(bowl, rim, top);
    G.userData.tick = (t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; G.position.set(m.px, m.py, m.pz); G.scale.set(1 + k, 1 - k, 1 + k); };
  } else return null;
  return G;
}

// 肉球の中間地点。通ると朱になる
function check(c, i, kit) {
  const pad = canvas(128, 128, (g) => { shape(g, ell(64, 80, 30, 24), '#fff', 7); for (const [x, y] of [[26, 52], [48, 30], [80, 30], [102, 52]]) shape(g, ell(x, y, 11, 13), '#fff', 6); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), flat(pad, { color: '#b9a98a' }));
  m.position.set(c.at ? c.at[0] : c.x + c.w / 2, c.h + 0.015, c.at ? c.at[1] : c.z + c.d / 2);
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; m.material.color.set(on ? C.shu : '#b9a98a'); });
  return m;
}
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  const map = canvas(256, 256, (q) => { q.fillStyle = '#5a2f6c'; q.fillRect(0, 0, 256, 256); pattern(q, [[0, 0], [256, 0], [256, 256], [0, 256]], 'kiku', C.oudo, 58); ink(q, [[8, 8], [128, 16], [248, 8], [240, 128], [248, 248], [128, 240], [8, 248], [16, 128]], 12, C.oudo, true); });
  // 親分の膝
  const lap = canvas(512, 512, (q) => {
    const B = [[180, 30], [332, 30], [420, 180], [500, 330], [480, 440], [392, 470], [310, 400], [256, 372], [202, 400], [120, 470], [32, 440], [12, 330], [92, 180]];
    shape(q, B, '#2b2c5c', 0); pattern(q, B, 'koban', C.oudo, 52); ink(q, B, 12, C.sumi, true); ink(q, [[150, 130], [176, 280], [256, 366]], 12); ink(q, [[362, 130], [336, 280], [256, 366]], 12);
    for (const x of [62, 450]) fur(q, ell(x, 428, 40, 30), 'tora', 9);
  });
  const knees = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), flat(lap)); knees.position.set(cx - 0.4, G.h + 0.012, cz - 0.4); g.add(knees);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.6), basic('#fff', { map })); cushion.position.set(cx, G.h - 0.04, cz); g.add(cushion);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), basic(C.shu)); t.position.set(cx + a * 1.38, G.h + 0.04, cz + b * 1.38); g.add(t); }
  return g;
}

// ───── 空気: 朝 → 昼 → 夕 → 骨の夜 → 嵐 → 朝。画面の上の一文字ぼかしと、全体の色かぶり
const U = { uTop: { value: new THREE.Color(C.ai) }, uTint: { value: new THREE.Color('#fff') }, uFlash: { value: 0 } };
const AIR = [
  // x, ぼかし, かぶり, 日の色, 日の強さ
  [50, '#d4452a', '#fff4e4', '#ffe6c8', 2.0], [30, '#3f78ac', '#fffaf0', '#fff1dc', 2.1], [4, '#1f4e8c', '#ffffff', '#ffffff', 2.3], [-20, '#1f4e8c', '#fff6ea', '#ffe8c8', 2.0],
  [-31, '#2c2a5c', '#eee4e0', '#ffdcb8', 1.8], [-44, '#1f1c48', '#d2d0e4', '#e0b8c0', 1.4], [-52, '#0c0a22', '#dfe2ff', '#c0c8ff', 1.5], [-68, '#0c0a22', '#dce4ff', '#c0c8ff', 1.5],
  [-78, '#14294a', '#dceaf2', '#d8eaf6', 1.8], [-92, '#1c3a5c', '#e8f4f4', '#e4f0f8', 2.0], [-101, '#d4452a', '#fff2e0', '#ffe2c0', 2.1],
].map(([x, a, b, c, p]) => [x, new THREE.Color(a), new THREE.Color(b), new THREE.Color(c), p]);
let zoom = 0, lastX = null, seen = null;
function mood(t, w, e) {
  const b = w.ball;
  let i = 0; while (i < AIR.length - 2 && b.x < AIR[i + 1][0]) i++;
  const A = AIR[i], B = AIR[i + 1], k = clamp((A[0] - b.x) / (A[0] - B[0]), 0, 1);
  U.uTop.value.lerpColors(A[1], B[1], k); U.uTint.value.lerpColors(A[2], B[2], k);
  e.sun.color.lerpColors(A[3], B[3], k); e.sun.intensity = mix(A[4], B[4], k);
  if (e.haze) { e.haze.color.copy(U.uTop.value); e.haze.near = 24; e.haze.far = 90; }
  U.uFlash.value = b.x < -74 && b.x > -96 && t % 3.7 < 0.12 ? 0.35 : 0;
  if (e.bloom) e.bloom.strength = 0.1;
  // 手のひらに乗ったら、引いて見上げる
  const want = b.x < -45.5 && b.x > -62 ? 1 : 0, dt = clamp(e.dt || 0.016, 0, 0.1);
  zoom = lastX !== null && Math.abs(b.x - lastX) > 6 ? want : zoom + clamp(want - zoom, -dt / 1.4, dt / 1.4); lastX = b.x;
  const z = smooth(0, 1, zoom), end = smooth(-99, -105, b.x), tall = e.camera.aspect < 1;
  if (!w.found?.has('yose')) seen = null; else seen ??= t;
  const y = seen === null ? 0 : smooth(0, 1.4, t - seen) * (1 - smooth(6, 7.5, t - seen)) * smooth(-12, -7, b.x) * (1 - smooth(11, 15, b.x));
  const f = y * (tall ? 0.69 : 0.88), ox = (-2.2 - b.x) * f, oz = (9.4 - b.z) * f;
  // 芝居の舞台では、背の松の絵まで見上げる
  const stage = smooth(-28, -33, b.x) * (1 - smooth(-41, -46, b.x)) * (b.y > 12 ? 1 : 0), up = z * 2.6 + stage * 1.8;
  e.camera.fov = 30 + z * (tall ? 12 : 9) + stage * 5 + end * 4 + y * (tall ? 33 : 15); e.camera.updateProjectionMatrix();
  e.camera.lookAt(-up - end * 1.2 + ox, z * 1.4 + stage * 0.9 + end * 1.6, -up - end * 1.2 + oz);
}

export default {
  ground: GROUND,
  floor: { main: ['#ffffff', '#f7efde'] },
  skirt: 0.45,
  trim: null,
  dust: [0.04, 0.12, '#8a6a40'],
  mat: (name) => new THREE.MeshBasicMaterial({ map: floorTex(['roji', 'udon', 'hanamichi', 'hone', 'uo', 'wall'].includes(name) ? name : 'main'), vertexColors: true, toneMapped: false }),
  side: (name) => new THREE.MeshBasicMaterial({ map: name === 'uo' ? floorTex('uo') : sideTex(), color: name === 'hone' ? '#e8d8b0' : '#fff', side: THREE.DoubleSide, toneMapped: false }),
  rails, mover: (m, kit) => { const o = mover(m); if (o) { kit.anim.push(o.userData.tick); } return o; },
  goal, check,
  float: () => new THREE.Group(),
  build,
  mood,
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, C.ai); q.addColorStop(0.3, C.asa); q.addColorStop(1, C.washi); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  post: {
    uniforms: U,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform vec3 uTop, uTint; uniform float uFlash; varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float l(vec2 o){return dot(texture2D(tDiffuse,v+o*px).rgb,vec3(.3,.59,.11));}
      void main(){
        vec2 p=v/px; float w=.7+1.3*n(p*.03);
        vec3 c=texture2D(tDiffuse,v).rgb;
        float m=l(vec2(0.)), gx=l(vec2(w,0.))-l(vec2(-w,0.)), gy=l(vec2(0.,w))-l(vec2(0.,-w));
        float e=smoothstep(.16,.42,length(vec2(gx,gy)))*step(m*.0,1.);
        float s=dot(c,vec3(.3,.59,.11)); c=clamp(mix(vec3(s),c,1.16),0.,1.);
        c*=uTint;
        c=mix(c,vec3(.09,.06,.08),e*.62);
        float top=smoothstep(.74,.99,v.y+(n(vec2(p.x*.006,p.y*.02))-.5)*.05);
        c=mix(c,uTop*(.9+.2*n(vec2(p.x*.02,p.y*.3))),top*.9);
        c+=uFlash*vec3(.8,.85,1.);
        c*=.93+.09*n(p*.5)+.05*n(vec2(p.x*.07,p.y*.55));
        c=mix(c,vec3(.95,.9,.76),.05);
        c=pow(c,vec3(.9));
        c*=1.-.16*smoothstep(.55,.95,length(v-.5));
        gl_FragColor=vec4(c,1.);
      }`,
  },
};
