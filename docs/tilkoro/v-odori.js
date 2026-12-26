// 貼り紙の夜のおどりの絵。石版刷りの平らな色と墨の線で描き、仕上げに画面全体を刷り直す。
import * as THREE from 'three';
import { canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, FACE = Math.PI / 4;
// 刷りの色。仕上げのシェーダーはこの色に寄せる
const C = { paper: '#f0e2bc', shade: '#d3bd8a', mustard: '#dc9b20', red: '#cb4026', wine: '#7c2630', teal: '#2c7d75', mint: '#8ab39c', blue: '#273759', sumi: '#17151d', grey: '#687488', white: '#fbf5e2' };

// ───── 筆
const blob = (g, x, y, r, col, rnd, n = 11) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = r * (0.75 + rnd() * 0.5); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
const spray = (g, x, y, r, col, n, size, rnd) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r * Math.sqrt(rnd()) * (0.4 + rnd() * 0.8); g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, size * (0.3 + rnd() ** 3 * 2), 0, TAU); g.fill(); } };
// 太さがうねる筆の線
const brush = (g, pts, w, col, rnd) => {
  g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 1; i < pts.length; i++) { g.lineWidth = w * (0.35 + Math.sin(i / pts.length * Math.PI) * 0.9 + rnd() * 0.15); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); }
};
const wave = (g, x0, y0, x1, y1, amp, cyc, w, col, rnd, ph = 0) => {
  const pts = [], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
  for (let i = 0; i <= 40; i++) { const t = i / 40, o = Math.sin(t * cyc * TAU + ph) * amp; pts.push([x0 + dx * t - dy / l * o, y0 + dy * t + dx / l * o]); }
  brush(g, pts, w, col, rnd);
};
const poly = (g, col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fill(); };
const oval = (g, col, x, y, rx, ry, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
// 読めない文字。縦棒と丸と払いを並べる
const glyphs = (g, x, y, h, n, col, rnd) => {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = x + i * h * 0.78; g.lineWidth = h * 0.2; g.beginPath();
    const k = rnd() * 4 | 0;
    if (k === 0) { g.arc(u + h * 0.3, y - h * 0.4, h * 0.3, rnd() * 3, rnd() * 3 + 4.4); } else if (k === 1) { g.moveTo(u, y); g.quadraticCurveTo(u + h * 0.1, y - h * 1.1, u + h * 0.55, y - h * 0.2); } else if (k === 2) { g.moveTo(u + h * 0.25, y - h); g.lineTo(u + h * 0.2, y); g.lineTo(u + h * 0.6, y - h * 0.15); } else { g.moveTo(u, y - h * 0.7); g.bezierCurveTo(u + h * 0.8, y - h * 1.2, u - h * 0.1, y, u + h * 0.55, y); }
    g.stroke();
  }
};
const TEX = {};
const tex = (name, size, draw) => TEX[name] || (TEX[name] = canvasTex(size, (g, s) => draw(g, s, rng(name.length * 131 + name.charCodeAt(0)))));
const MATS = {};
const basic = (key, o) => MATS[key] || (MATS[key] = new THREE.MeshBasicMaterial(o));
const flat = (col, o = {}) => basic(col + JSON.stringify(Object.keys(o)), { color: col, ...o });

// ───── 床。場所ごとに素材を変える
const FLOOR = {
  // 雨の石畳。丸い石を墨で囲み、灯りの照り返しを引く
  main(g, s, r) {
    g.fillStyle = C.sumi; g.fillRect(0, 0, s, s);
    const n = 6, c = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i <= n; i++) { const x = (i + (j % 2) * 0.5) * c, y = (j + 0.5) * c; for (const dx of [0, -s]) blob(g, x + dx, y, c * 0.45, r() < 0.2 ? C.grey : C.blue, rng(i % n * 31 + j + 3), 9); }
    for (let i = 0; i < 16; i++) { const x = r() * s, y = r() * s; wave(g, x, y, x + 20 + r() * 50, y - 6, 3, 1, 5, i % 3 ? C.grey : C.mustard, r); }
  },
  // 印刷所の板。刷りそこねのしぶき
  station(g, s, r) {
    g.fillStyle = C.shade; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) { const y = (i + 0.5) * s / 4; g.fillStyle = i % 2 ? C.shade : C.paper; g.fillRect(0, y - s / 8, s, s / 4); wave(g, -10, y - s / 8, s + 10, y - s / 8, 3, 2, 7, C.sumi, r); for (let k = 0; k < 2; k++) wave(g, r() * s, y + (r() - 0.5) * 60, r() * s, y + (r() - 0.5) * 60, 5, 2, 3, C.grey, r); }
    for (const col of [C.mustard, C.red]) blob(g, r() * s, r() * s, 16 + r() * 14, col, r);
  },
  // 石版の石。鑞で描いた絵が裏返しに乗っている
  table(g, s, r) {
    g.fillStyle = C.paper; g.fillRect(0, 0, s, s); spray(g, s / 2, s / 2, s, C.shade, 700, 2.5, r);
    for (let i = 0; i < 5; i++) wave(g, r() * s, r() * s, r() * s, r() * s, 30, 1.5, 9, C.sumi, r);
    glyphs(g, s * 0.1, s * 0.93, 40, 13, C.sumi, r);
  },
  // 裾の布。波と縁取り
  petal(g, s, r) {
    g.fillStyle = C.red; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) { const x = i * s / 4; wave(g, x, -20, x, s + 20, 34, 2, 30, C.wine, r, i); wave(g, x + 40, -20, x + 40, s + 20, 30, 2, 9, C.mustard, r, i + 0.6); wave(g, x + 56, -20, x + 56, s + 20, 30, 2, 5, C.paper, r, i + 0.6); }
  },
  // からしの舞台板。踊りの足あとの渦
  court(g, s, r) {
    g.fillStyle = C.mustard; g.fillRect(0, 0, s, s);
    for (let i = 0; i <= 5; i++) wave(g, i * s / 5, -10, i * s / 5, s + 10, 2, 1, 6, C.sumi, r);
    for (let i = 0; i < 3; i++) { const x = r() * s, y = r() * s, pts = []; for (let k = 0; k < 40; k++) { const a = k * 0.3; pts.push([x + Math.cos(a) * (8 + k * 2.2), y + Math.sin(a) * (8 + k * 1.4)]); } brush(g, pts, 10, i ? C.paper : C.red, r); }
  },
  // コントラバスの首。黒檀に4本の弦
  chute(g, s, r) {
    g.fillStyle = C.wine; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) wave(g, -10, r() * s, s + 10, r() * s, 5, 1, 4, C.sumi, r);
    for (const v of [-0.18, -0.06, 0.06, 0.18]) { const y = (1 - ((v % 1) + 1) % 1) * s; for (const dy of [0, s, -s]) { g.fillStyle = C.sumi; g.fillRect(0, y + dy - 2, s, 14); g.fillStyle = C.paper; g.fillRect(0, y + dy - 6, s, 8); } }
    for (let i = 0; i < 2; i++) { g.fillStyle = C.mustard; g.fillRect(s * (0.2 + i * 0.5), 0, 8, s); }
  },
  // 譜面。読めない音符
  cloth(g, s, r) {
    g.fillStyle = C.white; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 4; k++) {
      const y = k * s / 4 + 24; g.fillStyle = C.sumi; for (let i = 0; i < 5; i++) g.fillRect(0, y + i * 14, s, 3);
      for (let i = 0; i < 9; i++) { const x = 30 + i * s / 9 + r() * 20, ny = y + (r() * 9 | 0) * 7; oval(g, C.sumi, x, ny, 11, 8, -0.4); g.fillRect(x + 8, ny - 46, 4, 46); if (r() < 0.4) wave(g, x + 10, ny - 46, x + 30, ny - 24, 4, 0.5, 6, C.sumi, r); }
    }
  },
  // 朝の広場。生成りの敷石と青緑の目地
  fair(g, s, r) {
    g.fillStyle = C.teal; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const x = (i + (j % 2) * 0.5) * s / 4, y = j * s / 4; poly(g, (i + j + 8) % 3 ? C.paper : C.shade, [[x + 8 + r() * 6, y + 8], [x + s / 4 - 6, y + 6 + r() * 8], [x + s / 4 - 9, y + s / 4 - 8], [x + 6, y + s / 4 - 6]]); }
  },
};
const SIDE = {
  main(g, s, r) { g.fillStyle = C.sumi; g.fillRect(0, 0, s, s); for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const x = (i + (j % 2) * 0.5) * s / 5; for (const dx of [0, -s]) { g.fillStyle = r() < 0.15 ? C.wine : C.blue; g.fillRect(x + dx + 4, j * s / 8 + 4, s / 5 - 8, s / 8 - 8); } } },
  station(g, s, r) { g.fillStyle = C.wine; g.fillRect(0, 0, s, s); for (let i = 0; i < 9; i++) wave(g, i * s / 9, -10, i * s / 9, s + 10, 6, 1, 12, C.sumi, r, i); },
  table(g, s, r) { g.fillStyle = C.grey; g.fillRect(0, 0, s, s); spray(g, s / 2, s / 2, s, C.sumi, 700, 2.5, r); for (let i = 0; i < 8; i++) wave(g, -10, i * s / 8, s + 10, i * s / 8, 5, 2, 7, C.sumi, r, i); },
  court(g, s, r) { g.fillStyle = C.red; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { const x = (i + 0.5) * s / 8; wave(g, x, -10, x, s + 10, 9, 2, 20, i % 2 ? C.wine : C.sumi, r, i % 2); } },
  petal(g, s, r) { g.fillStyle = C.wine; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) wave(g, -10, i * s / 8, s + 10, i * s / 8, 12, 3, 12, i % 2 ? C.red : C.sumi, r, i); },
  chute(g, s, r) { g.fillStyle = C.sumi; g.fillRect(0, 0, s, s); for (let i = 0; i < 6; i++) wave(g, -10, i * s / 6, s + 10, i * s / 6, 8, 1, 8, C.wine, r, i); },
  cloth(g, s, r) { g.fillStyle = C.shade; g.fillRect(0, 0, s, s); for (let i = 0; i < 10; i++) wave(g, -10, i * s / 10, s + 10, i * s / 10, 3, 4, 5, C.sumi, r, i); },
};

// ───── 切り絵の立て看板。足元を原点にして、いつもカメラを向く
const card = (name, draw, w, h, p, size = 512) => {
  const map = tex('card-' + name, size, draw);
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
  const m = new THREE.Mesh(geo, basic('card-' + name, { map, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.position.set(...p); m.rotation.y = FACE; return m;
};
const ART = {
  // 山高帽と杖の紳士。影の面ひとつ
  gent(g, s, r) {
    g.save(); g.scale(s / 100, s / 100);
    poly(g, C.sumi, [[36, 100], [40, 62], [28, 66], [34, 36], [46, 29], [60, 32], [70, 46], [66, 70], [60, 68], [64, 100], [55, 100], [50, 74], [46, 100]]);
    oval(g, C.sumi, 52, 22, 9, 10); poly(g, C.sumi, [[42, 15], [44, 1], [61, 2], [61, 15], [68, 17], [36, 16]]); poly(g, C.red, [[43, 11], [61, 11], [61, 15], [42, 15]]);
    brush(g, [[31, 62], [24, 72], [16, 86], [9, 99]], 3, C.sumi, r); poly(g, C.sumi, [[60, 22], [70, 25], [60, 27]]); g.restore();
  },
  // つばの広い帽子の客
  lady(g, s, r) {
    g.save(); g.scale(s / 100, s / 100);
    poly(g, C.sumi, [[18, 100], [34, 62], [40, 44], [36, 36], [46, 30], [60, 32], [66, 44], [60, 56], [78, 100]]);
    oval(g, C.sumi, 50, 24, 9, 11); oval(g, C.sumi, 52, 16, 31, 8, -0.15); oval(g, C.sumi, 54, 10, 14, 8, -0.1);
    brush(g, [[60, 12], [74, 0], [84, 4], [82, 14]], 5, C.teal, r); wave(g, 26, 92, 72, 90, 3, 3, 3, C.mustard, r); g.restore();
  },
  lamp(g, s) { g.save(); g.scale(s / 100, s / 100); g.fillStyle = C.sumi; g.fillRect(47, 26, 6, 74); g.fillRect(40, 93, 20, 7); g.fillRect(38, 40, 24, 3); poly(g, C.mustard, [[36, 8], [64, 8], [57, 27], [43, 27]]); poly(g, C.paper, [[44, 11], [56, 11], [53, 24], [47, 24]]); poly(g, C.sumi, [[30, 9], [50, 0], [70, 9]]); g.strokeStyle = C.sumi; g.lineWidth = 2.5; g.beginPath(); g.moveTo(36, 8); g.lineTo(43, 27); g.lineTo(57, 27); g.lineTo(64, 8); g.moveTo(50, 8); g.lineTo(50, 27); g.stroke(); g.restore(); },
  house(g, s, r) {
    g.save(); g.scale(s / 100, s / 100);
    poly(g, C.sumi, [[4, 100], [6, 30], [14, 18], [40, 14], [44, 4], [50, 4], [50, 13], [80, 12], [94, 28], [96, 100]]);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = r(); g.fillStyle = v < 0.3 ? C.mustard : v < 0.4 ? C.paper : C.blue; g.fillRect(14 + i * 20 + r() * 3, 34 + j * 16 + r() * 2, 9, 11); g.fillStyle = C.sumi; g.fillRect(14 + i * 20 + 5, 34 + j * 16, 1.5, 12); }
    g.restore();
  },
  bass(g, s, r) {
    g.save(); g.scale(s / 100, s / 100);
    oval(g, C.sumi, 50, 76, 27, 23); oval(g, C.sumi, 50, 50, 19, 15); g.fillStyle = C.sumi; g.fillRect(36, 50, 28, 20);
    oval(g, C.red, 50, 75, 23, 20); oval(g, C.red, 50, 51, 15, 12); g.fillStyle = C.red; g.fillRect(40, 51, 20, 20); oval(g, C.sumi, 26, 63, 7, 8); oval(g, C.sumi, 74, 63, 7, 8);
    g.fillStyle = C.sumi; g.fillRect(45.5, 8, 9, 62); oval(g, C.sumi, 50, 8, 7, 8); for (const y of [9, 16]) g.fillRect(36, y, 28, 2.5);
    g.fillStyle = C.paper; for (const x of [46.5, 49, 51.5, 53.5]) g.fillRect(x, 16, 0.9, 72);
    for (const d of [-1, 1]) wave(g, 50 + d * 12, 62, 50 + d * 13, 82, 2.5 * d, 1, 2.5, C.sumi, r); g.restore();
  },
  // 弓をひく影の楽士
  player(g, s, r) {
    g.save(); g.scale(s / 100, s / 100);
    poly(g, C.sumi, [[20, 100], [30, 52], [22, 40], [34, 28], [52, 30], [62, 48], [46, 46], [50, 100]]);
    oval(g, C.sumi, 45, 19, 10, 11); poly(g, C.sumi, [[52, 14], [64, 22], [52, 24]]); oval(g, C.sumi, 40, 10, 13, 6, -0.3);
    brush(g, [[36, 36], [56, 50], [70, 54]], 8, C.sumi, r); brush(g, [[44, 58], [66, 53], [96, 48]], 1.6, C.sumi, r); g.restore();
  },
  drumset(g, s, r) { g.save(); g.scale(s / 100, s / 100); oval(g, C.sumi, 50, 60, 40, 38); oval(g, C.paper, 50, 60, 32, 30); g.strokeStyle = C.red; g.lineWidth = 5; g.beginPath(); g.ellipse(50, 60, 36, 34, 0, 0, TAU); g.stroke(); wave(g, 30, 60, 70, 60, 8, 1.5, 4, C.teal, r); g.restore(); },
  cat(g, s) { g.save(); g.scale(s / 100, s / 100); poly(g, C.sumi, [[26, 100], [22, 72], [34, 54], [30, 40], [28, 14], [42, 26], [56, 26], [70, 14], [68, 40], [64, 54], [76, 72], [72, 100]]); oval(g, C.sumi, 49, 40, 21, 17); g.strokeStyle = C.sumi; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(72, 92); g.bezierCurveTo(98, 92, 96, 60, 84, 56); g.stroke(); g.restore(); },
  // シルクハットのねずみ
  mouse(g, s, r) { g.save(); g.scale(s / 100, s / 100); oval(g, C.sumi, 48, 78, 24, 18); oval(g, C.sumi, 66, 62, 16, 13); poly(g, C.sumi, [[72, 54], [96, 68], [72, 74]]); oval(g, C.sumi, 54, 50, 11, 11); oval(g, C.red, 54, 50, 6, 6); oval(g, C.white, 71, 60, 3.5, 3.5); g.fillStyle = C.sumi; g.fillRect(62, 28, 17, 22); g.fillRect(56, 47, 29, 5); g.fillStyle = C.mustard; g.fillRect(62, 42, 17, 5); wave(g, 26, 82, 4, 96, 6, 1, 4, C.sumi, r); g.restore(); },
  horse(g, s, r) {
    g.save(); g.scale(s / 100, s / 100);
    const body = () => { oval(g, C.white, 46, 52, 27, 15); poly(g, C.white, [[60, 44], [72, 16], [86, 12], [97, 30], [91, 34], [80, 27], [74, 54]]); poly(g, C.white, [[76, 16], [77, 6], [83, 13]]); };
    g.save(); g.shadowColor = C.sumi; g.shadowOffsetX = s * 0.025; g.shadowOffsetY = s * 0.02; body(); g.restore(); body();
    for (const [pts] of [[[[64, 60], [80, 70], [76, 88]]], [[[58, 62], [62, 82], [52, 94]]], [[[30, 60], [20, 76], [28, 92]]], [[[26, 55], [6, 66], [4, 84]]]]) { brush(g, pts, 8.5, C.sumi, r); brush(g, pts, 5, C.white, r); oval(g, C.sumi, pts[2][0], pts[2][1] + 2, 4, 3); }
    for (let i = 0; i < 5; i++) brush(g, [[76 - i * 2, 14 + i * 6], [64 - i * 4, 14 + i * 8], [52 - i * 5, 22 + i * 8]], 4, i % 2 ? C.sumi : C.teal, r);
    for (let i = 0; i < 4; i++) brush(g, [[22, 46 + i * 2], [8, 40 + i * 7], [2, 56 + i * 8]], 4, i % 2 ? C.sumi : C.teal, r);
    oval(g, C.sumi, 85, 20, 2, 2.6); poly(g, C.red, [[38, 40], [60, 39], [57, 58], [42, 59]]); g.restore();
  },
  // 輪を走る大きな白い馬。腹の下を広く空けて、足の間に足場を通す
  big(g, s, r) {
    g.save(); g.scale(s / 110, s / 90);
    // 腿は太く、膝から先は細く。墨を全部先に塗り、白を重ねて胴とつなげる
    const legs = [[[24, 40], [9, 60], [14, 84]], [[74, 42], [93, 58], [88, 79]], [[30, 42], [27, 66], [10, 83]], [[75, 43], [83, 70], [101, 84]]];
    const leg = ([a, b, c], col, e) => { for (const [p, q, w] of [[a, b, 10], [b, c, 5]]) brush(g, [p, q], w + e, col, () => 0.5); oval(g, col, b[0], b[1], 3.2 + e / 2, 3.2 + e / 2); };
    const body = (dx, dy, col) => {
      g.save(); g.translate(dx, dy); oval(g, col, 50, 34, 29, 14.5); oval(g, col, 29, 34, 16, 16); oval(g, col, 72, 35, 14, 15);
      poly(g, col, [[62, 26], [76, 10], [88, 3], [96, 5], [107, 22], [101, 27], [91, 19], [87, 28], [84, 42]]); poly(g, col, [[87, 6], [88, -1], [94, 5]]); g.restore();
    };
    for (const l of legs) leg(l, C.sumi, 3.4);
    body(1.8, 1.8, C.sumi); for (const l of legs) leg(l, C.white, 0); body(0, 0, C.white);
    for (const [, , c] of legs) oval(g, C.sumi, c[0], c[1] + 1.5, 4.6, 3.4);
    for (let i = 0; i < 5; i++) brush(g, [[87 - i * 3, 6 + i * 4], [72 - i * 4, 6 + i * 7], [57 - i * 4, 15 + i * 7]], 4.6, i % 2 ? C.sumi : C.teal, r);
    for (let i = 0; i < 4; i++) brush(g, [[17, 26 + i * 3], [5, 24 + i * 9], [4, 40 + i * 10]], 5, i % 2 ? C.sumi : C.teal, r);
    oval(g, C.sumi, 96, 13, 2, 2.6); oval(g, C.sumi, 104, 21, 1.4, 1.8);
    poly(g, C.red, [[40, 21], [62, 20], [59, 40], [44, 41]]); brush(g, [[44, 39], [52, 41], [59, 38]], 2.4, C.mustard, r); g.restore();
  },
  crane(g, s) { g.save(); g.scale(s / 100, s / 100); poly(g, C.white, [[8, 56], [40, 60], [50, 14], [62, 58], [96, 40], [76, 70], [50, 82], [30, 70]]); poly(g, C.mint, [[40, 60], [50, 14], [52, 66]]); poly(g, C.red, [[8, 56], [22, 46], [20, 60]]); g.strokeStyle = C.sumi; g.lineWidth = 2; g.beginPath(); for (const p of [[8, 56], [40, 60], [50, 14], [62, 58], [96, 40], [76, 70], [50, 82], [30, 70], [8, 56]]) g.lineTo(...p); g.stroke(); g.restore(); },
  umbrella(g, s, r) { g.save(); g.scale(s / 100, s / 100); g.fillStyle = C.teal; g.beginPath(); g.moveTo(6, 46); g.quadraticCurveTo(50, 108, 94, 46); for (let i = 3; i >= 0; i--) g.quadraticCurveTo(6 + i * 22 + 11, 60, 6 + i * 22, 46); g.fill(); g.fillStyle = C.sumi; g.fillRect(48, 8, 4, 76); g.strokeStyle = C.sumi; g.lineWidth = 4; g.beginPath(); g.arc(56, 10, 6, Math.PI, TAU); g.stroke(); wave(g, 20, 62, 80, 62, 3, 2, 3, C.paper, r); g.restore(); },
};

// 貼り紙。大きな色面の上に、踊る人の影と読めない文字
const poster = (g, W, H, r, back = C.mustard) => {
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.fillStyle = back; g.fillRect(W * 0.04, H * 0.06, W * 0.92, H * 0.88);
  const cx = W * 0.56;
  g.fillStyle = C.red; g.beginPath(); g.moveTo(cx, H * 0.42); for (let i = 0; i <= 14; i++) { const a = 0.15 + i / 14 * 2.84, q = H * (0.34 + (i % 2) * 0.09); g.lineTo(cx + Math.cos(a) * q * 1.25, H * 0.44 + Math.sin(a) * q * 0.9); } g.fill();
  for (let i = 0; i < 6; i++) wave(g, cx, H * 0.45, cx + (i - 2.5) * H * 0.17, H * 0.77, 10, 1, H * 0.025, i % 2 ? C.paper : C.wine, r, i);
  poly(g, C.sumi, [[cx - H * 0.07, H * 0.47], [cx - H * 0.04, H * 0.27], [cx - H * 0.17, H * 0.16], [cx - H * 0.02, H * 0.22], [cx + H * 0.07, H * 0.25], [cx + H * 0.2, H * 0.13], [cx + H * 0.1, H * 0.3], [cx + H * 0.05, H * 0.47]]);
  oval(g, C.sumi, cx + H * 0.01, H * 0.19, H * 0.055, H * 0.065); oval(g, C.sumi, cx + H * 0.03, H * 0.13, H * 0.11, H * 0.03, -0.2);
  g.save(); g.translate(W * 0.13, H * 0.9); g.scale(H * 0.0062, H * 0.0062); poly(g, C.sumi, [[0, 0], [2, -40], [-4, -62], [10, -72], [4, -86], [12, -98], [24, -96], [30, -88], [24, -72], [32, -56], [30, 0]]); g.restore();
  glyphs(g, W * 0.09, H * 0.19, H * 0.11, 5, C.sumi, r); glyphs(g, W * 0.3, H * 0.92, H * 0.08, 10, C.paper, r);
};
// 朝の壁に貼る大きな1枚。裾、帽子の人の影、白い馬、馬車の4つだけを大きな色面で刷る
const finale = (g, W, H, r) => {
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.fillStyle = C.teal; g.fillRect(40, 40, W - 80, H - 80);
  glyphs(g, 80, 138, 78, 12, C.paper, r); wave(g, 80, 166, W - 80, 166, 4, 3, 12, C.sumi, r);
  // 帽子の人の影
  poly(g, C.sumi, [[40, 640], [72, 500], [150, 420], [150, 360], [262, 360], [268, 420], [360, 480], [388, 610], [300, 590], [316, 640]]);
  oval(g, C.sumi, 206, 334, 66, 74); poly(g, C.sumi, [[252, 318], [300, 356], [256, 366]]); oval(g, C.sumi, 212, 286, 172, 40, -0.14); poly(g, C.sumi, [[128, 284], [140, 186], [276, 176], [290, 262]]); poly(g, C.mustard, [[134, 250], [286, 232], [290, 262], [130, 282]]);
  // ひるがえる裾
  const hem = []; for (let i = 0; i <= 48; i++) { const t = i / 48, a = 2.95 - t * 2.75, q = 290 + Math.sin(t * Math.PI * 6) * 34; hem.push([612 + Math.cos(a) * q * 1.04, 270 + Math.sin(a) * q * 0.95]); }
  poly(g, C.red, [[586, 262], ...hem, [642, 262]]); brush(g, hem.map(([x, y]) => [612 + (x - 612) * 0.86, 270 + (y - 270) * 0.86]), 20, C.paper, r);
  for (let i = 0; i < 4; i++) wave(g, 612, 280, 420 + i * 128, 470 + (i % 3 ? 40 : 0), 14, 1, 16, C.wine, r, i);
  poly(g, C.sumi, [[588, 268], [594, 214], [548, 186], [556, 172], [606, 196], [634, 196], [690, 176], [696, 192], [640, 220], [642, 268]]); oval(g, C.sumi, 616, 180, 24, 28); oval(g, C.sumi, 620, 162, 48, 13, -0.2);
  // 白い馬
  const c = document.createElement('canvas'); c.width = c.height = 1024; ART.big(c.getContext('2d'), 1024, rng(8)); g.drawImage(c, 34, 548, 508, 392);
  // 馬車
  poly(g, C.wine, [[566, 650], [800, 650], [830, 700], [822, 826], [556, 826], [546, 704]]); poly(g, C.sumi, [[540, 652], [580, 612], [790, 612], [834, 652]]); poly(g, C.paper, [[592, 684], [660, 684], [660, 752], [592, 752]]); poly(g, C.paper, [[706, 684], [774, 684], [774, 752], [706, 752]]);
  for (const x of [600, 778]) { oval(g, C.sumi, x, 840, 72, 72); oval(g, C.mustard, x, 840, 56, 56); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; brush(g, [[x - Math.cos(a) * 56, 840 - Math.sin(a) * 56], [x, 840], [x + Math.cos(a) * 56, 840 + Math.sin(a) * 56]], 7, C.sumi, r); } oval(g, C.sumi, x, 840, 14, 14); }
  glyphs(g, 420, 934, 30, 17, C.paper, r);
};
// 横長の絵は正方の版に描いて引き伸ばす
const wide = (name, W, H, paint) => tex(name, 1024, (g, s, r) => { g.scale(s / W, s / H); paint(g, W, H, r); });

// ───── 地面。場所ごとに大きな色面と影を置く
const ZONE = { x0: -16, z0: -16, w: 92, d: 112 };
const paintGround = (lv) => (g, s, r) => {
  g.scale(s / ZONE.w, s / ZONE.d); g.translate(-ZONE.x0, -ZONE.z0);
  g.fillStyle = C.blue; g.fillRect(ZONE.x0, ZONE.z0, ZONE.w, ZONE.d);
  const area = (col, pts) => poly(g, col, pts);
  area(C.sumi, [[-16, 9], [4, 6], [12, 13], [6, 24], [-16, 27]]);
  area(C.wine, [[10, -16], [34, -16], [30, 2], [34, 10], [20, 24], [10, 20]]);
  area(C.teal, [[16, 22], [30, 8], [48, 12], [50, 30], [34, 40], [18, 34]]);
  area(C.sumi, [[24, 34], [46, 28], [56, 40], [46, 58], [28, 54]]);
  area(C.wine, [[44, 30], [76, 30], [76, 62], [56, 66], [46, 50]]);
  area(C.teal, [[36, 60], [60, 62], [76, 70], [76, 76], [44, 80]]);
  area(C.mustard, [[30, 78], [52, 72], [76, 80], [76, 96], [34, 96]]);
  area(C.shade, [[36, 84], [50, 79], [70, 96], [44, 96]]);
  // 曲馬の輪。砂の跡、鞭の弧、客席の帽子の影
  const ring = (col, q) => oval(g, col, 60, 49, q, q);
  ring(C.mustard, 10); ring(C.red, 7.6); ring(C.shade, 6.6);
  for (const [q, a0, a1] of [[5.6, 0.3, 2.5], [4.5, 1.9, 4.6], [3.3, 4.2, 6.6]]) brush(g, Array.from({ length: 24 }, (_, i) => { const a = a0 + (a1 - a0) * i / 23; return [60 + Math.cos(a) * q, 49 + Math.sin(a) * q]; }), 0.34, C.mustard, r);
  brush(g, [[55.5, 52], [57, 46], [61, 44], [65, 47], [63, 50]], 0.3, C.sumi, r); brush(g, [[58, 55], [63, 54], [65.5, 50.5]], 0.22, C.sumi, r);
  for (let i = 0; i < 11; i++) { const a = 1.7 + i * 0.36, x = 60 + Math.cos(a) * 8.8, z = 49 + Math.sin(a) * 8.8; oval(g, C.sumi, x, z, 0.95, 0.34, -0.79); oval(g, C.sumi, x - 0.24, z - 0.24, 0.5, 0.48); }
  // 雨の街と墨の面には、道から離れた所にだけ、うねる帯を大きく引く
  const cells = [...lv.cells.values()], far = (x, z, q) => cells.every((c) => Math.hypot(c.x - x, c.z - z) > q);
  for (let n = 0, i = 0; n < 16 && i < 400; i++) {
    const x = ZONE.x0 + r() * ZONE.w, z = ZONE.z0 + r() * ZONE.d, l = 6 + r() * 8, a = -0.8 + r() * 0.3;
    if (!far(x, z, 9) || !far(x + Math.cos(a) * l, z + Math.sin(a) * l, 9)) continue;
    wave(g, x, z, x + Math.cos(a) * l, z + Math.sin(a) * l, 0.8, 1, 0.8, n % 3 ? C.sumi : C.blue, r); n++;
  }
  // 道の影はひとつの面。下へ少しずらして落とす
  g.fillStyle = 'rgba(12,10,20,.72)';
  for (const c of lv.cells.values()) { const d = 0.6 + Math.max(0, c.h[0] - 2) * 0.16; g.fillRect(c.x - d, c.z + d * 0.25, 1.04, 1.04); }
  // ガス灯の足元の明かり
  for (const [x, z] of [[-3, 7], [7, -4], [21, 8], [36, 16], [28, 33], [52, 36], [50, 70]]) { oval(g, C.mustard, x, z, 2.6, 2.6); oval(g, C.paper, x, z, 1.3, 1.3); }
};

// ───── 裾の波。見せ場の大きな布。玉の手前は抜いて、見失わないようにする
const hole = { value: new THREE.Vector3(1e4, 0, 0) };
const skirtMat = (col, frill, line) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, fog: false,
  uniforms: { hole, t: { value: 0 }, c: { value: new THREE.Color(col) }, f: { value: new THREE.Color(frill) }, k: { value: new THREE.Color(line) } },
  vertexShader: `varying vec3 w; varying vec2 q; uniform float t;
    void main(){ q = uv; vec3 p = position; float a = uv.x*6.2832, d = uv.y;
      float fold = sin(a*9. + t*2.1 + d*2.) * 0.9 * d*d + sin(a*4. - t*1.4) * 0.8 * d;
      p.y += fold; p.x += cos(a*9.+t*2.1)*.35*d; p.z += sin(a*7.+t*1.7)*.35*d;
      vec4 o = modelMatrix*vec4(p,1.); w = o.xyz; gl_Position = projectionMatrix*viewMatrix*o; }`,
  fragmentShader: `varying vec3 w; varying vec2 q; uniform float t; uniform vec3 hole, c, f, k;
    void main(){ vec3 n = normalize(vec3(1.,.98,1.)), v = w - hole; float along = dot(v,n); if (along > -1. && length(v - n*along) < 2.9 + .3*sin(q.x*160.)) discard;
      float a = q.x*6.2832; vec3 col = c;
      float fold = sin(a*9. + t*2.1 + q.y*2. + 1.3); if (fold > .45) col = mix(c, k, .55); if (fold < -.93) col = f;
      float hem = q.y + sin(a*46.)*.025; if (hem > .84) col = f; if (abs(hem - .84) < .014 || hem > .975) col = k; if (abs(q.y - .7 - sin(a*22.+t)*.02) < .012) col = f;
      gl_FragColor = vec4(col, 1.); }`,
});
// 腰から裾へ開く輪。a0..a1 は広げる向き
const skirtGeo = (r0, r1, y0, y1, a0, a1) => {
  const nu = 150, nv = 8, p = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, a = a0 + (a1 - a0) * u, q = r0 + (r1 - r0) * Math.pow(v, 0.8); p.push(Math.cos(a) * q, y0 + (y1 - y0) * v * v, Math.sin(a) * q); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
};

const slab = (w, h, d, col, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(col)); m.position.set(x, y, z); return m; };
const disk = (r, col, y, n = 40) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, n), flat(col)); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
const hoop = (r, t, col, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - t, r, 56), flat(col, { side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };

function mover(m, kit) {
  const g = new THREE.Group();
  if (m.skin === 'press') { // 印刷機の腕と、墨をつけた胴
    const arm = new THREE.Group(); arm.position.set(m.x, m.y, m.z);
    arm.add(slab(0.16, m.len, 0.16, C.sumi, 0, -m.len / 2));
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 1.1, 24), flat(C.red)); roller.rotation.x = Math.PI / 2; roller.position.y = -m.len; arm.add(roller);
    for (const e of [-0.6, 0.6]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(m.r * 1.08, m.r * 1.08, 0.12, 24), flat(C.sumi)); cap.rotation.x = Math.PI / 2; cap.position.set(0, -m.len, e); arm.add(cap); }
    g.add(arm, slab(0.5, 0.5, 2.2, C.sumi, m.x, m.y, m.z), slab(0.25, 4.6, 0.25, C.sumi, m.x, m.y - 2, m.z - 1.6), slab(0.25, 0.25, 1.8, C.mustard, m.x, m.y + 0.2, m.z - 0.9));
    kit.anim.push(() => { arm.rotation.z = m.th; });
    return g;
  }
  if (m.skin === 'hat') { // 客の帽子のつば。影の面に、からしの帯
    const spin = new THREE.Group(), col = m.w > 0 ? C.red : C.teal;
    spin.add(disk(m.r, C.sumi, 0), hoop(m.r - 0.12, 0.09, C.paper, 0.006), disk(m.r * 0.46, col, 0.01), hoop(m.r * 0.46, 0.14, C.mustard, 0.014));
    const feather = new THREE.Shape(); feather.moveTo(0.3, 0); feather.quadraticCurveTo(1.2, 0.8, 2.05, 0.1); feather.quadraticCurveTo(1.2, 0.3, 0.3, 0);
    const f = new THREE.Mesh(new THREE.ShapeGeometry(feather), flat(C.paper, { side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.position.y = 0.018; spin.add(f);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.9, 0.22, 48, 1, true), flat(C.blue)); side.position.y = -0.12;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(m.r * 0.5, m.r * 0.4, 1.3, 32), flat(C.sumi)); crown.position.y = -0.8;
    g.add(spin, side, crown); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { spin.rotation.y = m.yaw; });
    return g;
  }
  if (m.skin === 'wheel') { // 馬車の車輪を寝かせた床
    const spin = new THREE.Group();
    spin.add(disk(m.r, C.wine, 0), hoop(m.r, 0.26, C.sumi, 0.006), hoop(m.r - 0.26, 0.09, C.mustard, 0.01), disk(0.42, C.sumi, 0.016), disk(0.22, C.mustard, 0.02));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = slab(m.r - 0.6, 0.012, 0.17, C.mustard, Math.cos(a) * (m.r * 0.5 + 0.1), 0.006, -Math.sin(a) * (m.r * 0.5 + 0.1)); s.rotation.y = a; spin.add(s); }
    const side = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 0.4, 48, 1, true), flat(C.sumi)); side.position.y = -0.21;
    g.add(spin, side); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { spin.rotation.y = m.yaw; g.visible = state.end < 0.25; });
    return g;
  }
  if (m.skin === 'horse') { // 大きな白い馬。腹の下の赤い板が足場
    const deck = new THREE.Group(); deck.add(slab(m.hw * 2, 0.14, m.hd * 2, C.red, 0, -0.08), slab(m.hw * 2 + 0.06, 0.05, m.hd * 2 + 0.06, C.mustard, 0, -0.16), hoop(0.62, 0.1, C.mustard, 0.004));
    const geo = new THREE.PlaneGeometry(11, 9); geo.translate(0, 4.5, 0);
    const body = new THREE.Mesh(geo, horseMat()), pivot = new THREE.Group(); body.frustumCulled = false; pivot.add(body);
    g.add(deck, pivot);
    kit.anim.push((t, w) => {
      g.position.set(m.px, m.py, m.pz);
      const a = m.ang ?? -Math.PI / 2, dir = m.going < 0 ? -1 : 1, vx = -Math.sin(a) * dir, vz = Math.cos(a) * dir;
      pivot.rotation.y = FACE; pivot.scale.x = vx - vz >= 0 ? 1 : -1; pivot.position.set(-0.9, -3.5 + (m.going ? Math.abs(Math.sin(t * 7)) * 0.22 : 0), -0.9);
      g.visible = state.end < 0.25;
    });
    return g;
  }
  if (m.skin === 'coach') { // 夜明け前の馬車。屋根の上に乗る
    g.add(slab(m.hw * 2, 0.16, m.hd * 2, C.blue, 0, -0.09), slab(m.hw * 2 + 0.1, 0.06, m.hd * 2 + 0.1, C.mustard, 0, -0.2), slab(m.hw * 2 - 0.3, 1.2, m.hd * 2 - 0.2, C.wine, 0, -0.82));
    for (const sx of [-1, 1]) {
      g.add(slab(0.04, 0.55, 0.6, C.mustard, sx * (m.hw - 0.13), -0.7, -0.35), slab(0.04, 0.55, 0.6, C.mustard, sx * (m.hw - 0.13), -0.7, 0.45));
      for (const sz of [-0.62, 0.62]) { const wheel = new THREE.Group(), rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 6, 24), flat(C.sumi)); rim.rotation.y = Math.PI / 2; wheel.add(rim); for (let i = 0; i < 4; i++) { const sp = slab(0.05, 1.05, 0.07, C.mustard); sp.rotation.x = i * Math.PI / 4; wheel.add(sp); } wheel.position.set(sx * (m.hw + 0.02), -1.45, sz); g.add(wheel); kit.anim.push(() => { wheel.rotation.x = m.pz / 0.55; }); }
    }
    const horse = card('horse', ART.horse, 2.6, 2.4, [0, -2, m.hd + 1.5]); g.add(horse, slab(0.08, 0.08, 1.4, C.sumi, 0, -1, m.hd + 0.6));
    const lamp = card('lamp', ART.lamp, 0.6, 1.1, [-m.hw - 0.05, -0.5, -m.hd]); g.add(lamp);
    const walls = {}; for (const [k, sx, sz] of [['n', 0, -1], ['s', 0, 1], ['e', 1, 0], ['w', -1, 0]]) { const wall = new THREE.Group(); wall.add(slab(sz ? m.hw * 2 : 0.08, 0.09, sx ? m.hd * 2 : 0.08, C.mustard, sx * (m.hw - 0.04), 0.3, sz * (m.hd - 0.04))); walls[k] = wall; g.add(wall); }
    kit.anim.push(() => { g.visible = state.end < 0.25; g.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].visible = !m.open.includes(k); });
    return g;
  }
  if (m.type === 'striker') { // 大太鼓。皮の上が足場
    const drum = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 1.2, 32, 1, true), flat(C.red)); body.position.y = -0.62;
    drum.add(body, disk(m.r, C.paper, 0.01), hoop(m.r, 0.16, C.sumi, 0.016), hoop(m.r * 0.55, 0.07, C.teal, 0.02));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = slab(0.06, 1.25, 0.06, C.mustard, Math.cos(a) * m.r * 1.01, -0.62, Math.sin(a) * m.r * 1.01); s.rotation.z = (i % 2 ? 1 : -1) * 0.38; s.rotation.y = -a; drum.add(s); }
    for (const y of [-0.04, -1.2]) { const t = new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.08, 6, 40), flat(C.sumi)); t.rotation.x = Math.PI / 2; t.position.y = y; drum.add(t); }
    g.add(drum); g.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 26) * Math.exp(-a * 7) * 0.25 : 0; drum.scale.set(1 + k, 1 - k, 1 + k); });
    return g;
  }
  return null;
}

// 低い縁は、筆の一画の形にする。高い壁は貼り紙。手前に立つ壁は低く描く
function rails(list, kit) {
  const g = new THREE.Group(), r = rng(12), ink = [], trim = [];
  const ribbon = (into, c, u, half, y0, height, thick) => {
    const n = Math.max(3, Math.ceil(half * 4)), side = [-u[2], 0, u[0]], p = [], ix = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, at = (t * 2 - 1) * half, h = height(t), q = thick * (0.6 + Math.sin(t * Math.PI) * 0.7);
      for (const [s, y] of [[-1, 0], [-1, h], [1, h], [1, 0]]) p.push(c[0] + u[0] * at + side[0] * s * q, c[1] + u[1] * at + y0 + y, c[2] + u[2] * at + side[2] * s * q);
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 4; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix); into.push(geo);
  };
  for (const o of list) {
    const half = o.e[0], h = o.e[1] * 2, base = [o.c[0], o.c[1] - o.e[1], o.c[2]], tall = h > 1.5 && !(o.c[0] < 55 && o.c[2] > 75), alongZ = Math.abs(o.u[2]) > 0.7;
    if (tall && !(alongZ && o.c[0] < 20 && o.c[0] > 16)) {
      const map = alongZ ? wide('poster-b', 700, 945, (q, W, H, rr) => poster(q, W, H, rr, C.teal)) : wide('poster-a', 700, 945, poster);
      const h2 = 5.4, plane = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, h2), basic(map.uuid, { map, side: THREE.DoubleSide }));
      plane.position.set(o.c[0], base[1] + h2 / 2, o.c[2]); plane.rotation.y = alongZ ? Math.PI / 2 : 0; g.add(plane);
      ribbon(ink, base, o.u, half + 0.15, h2, () => 0.22, 0.2);
      continue;
    }
    const low = Math.min(h, 0.7), ph = r() * 6;
    ribbon(ink, base, o.u, half, 0, (t) => low * (0.55 + 0.45 * Math.abs(Math.sin(t * half * 2.2 + ph))), 0.09);
    ribbon(trim, base, o.u, half, 0.001, (t) => low * 0.2, 0.135);
  }
  for (const [parts, col] of [[ink, C.sumi], [trim, C.mustard]]) if (parts.length) g.add(new THREE.Mesh(mergeGeometries(parts), flat(col, { side: THREE.DoubleSide })));
  return g;
}

// 締めの引き (end) と、貼り紙の刷り上がり (print)
const state = { low: 0, end: 0, moved: false };
const print = { value: 0 }, eye = { value: new THREE.Vector3(1, 0.98, 1) };
// 馬が玉を隠すときだけ、玉の周りを抜く
const horseMat = () => MATS.horse || (MATS.horse = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, fog: false, uniforms: { hole, eye, map: { value: tex('big', 1024, ART.big) } },
  vertexShader: `varying vec3 w; varying vec2 q; void main(){ q = uv; vec4 o = modelMatrix*vec4(position,1.); w = o.xyz; gl_Position = projectionMatrix*viewMatrix*o; }`,
  fragmentShader: `varying vec3 w; varying vec2 q; uniform vec3 hole, eye; uniform sampler2D map;
    void main(){ vec3 n = normalize(eye - hole), v = w - hole; float along = dot(v,n); if (along > .2 && length(v - n*along) < .9) discard;
      vec4 c = texture2D(map, q); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb, 1.); }`,
}));
// 刷りは左下から右上へ進む。まだの所は薄い下絵
const finaleMat = () => new THREE.ShaderMaterial({
  fog: false, uniforms: { print, map: { value: wide('finale', 880, 980, finale) }, paper: { value: new THREE.Color(C.paper) }, white: { value: new THREE.Color(C.white) } },
  vertexShader: `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 q; uniform float print; uniform sampler2D map; uniform vec3 paper, white;
    void main(){ vec3 c = texture2D(map, q).rgb; float s = (q.x + q.y)*.5 + sin(q.x*31. - q.y*27.)*.012, edge = print*1.08 - .03;
      vec3 col = s < edge ? c : s < edge + .016 ? white : mix(paper, c, .14);
      if (abs(q.x - .5) > .4545 || abs(q.y - .5) > .459) col = paper;
      gl_FragColor = vec4(col, 1.); }`,
});

function build(kit) {
  const { lv, anim, group } = kit, r = rng(99), decor = [], add = (o) => { group.add(o); decor.push(o); return o; };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ZONE.w, ZONE.d), new THREE.MeshBasicMaterial({ map: canvasTex(2048, (g, s) => paintGround(lv)(g, s, rng(7))) }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(ZONE.x0 + ZONE.w / 2, -1, ZONE.z0 + ZONE.d / 2); add(ground);

  // 街角の家並みとガス灯
  for (const [x, z, w, h, y] of [[-6, -3, 7, 14, 4], [-7, 7, 6, 11, 4], [1, -8, 8, 16, 2], [9, -7, 6, 12, 3], [-10, 16, 8, 13, 0]]) add(card('house', ART.house, w, h, [x, y, z]));
  for (const [x, z, y, h] of [[3, -2.2, 12, 5], [11.5, -2, 11, 4.6], [20, 2, 6, 5.5], [23, 11, 7, 5], [35, 18.5, 6.5, 5.5], [28.5, 30, 5.5, 5], [52.5, 37, 2.5, 5], [52, 69, 1.5, 4.5], [50, 89.5, 2.96, 5]]) add(card('lamp', ART.lamp, h * 0.72, h, [x, y, z]));
  // 印刷所。紙を干す綱と、版の缶
  for (let i = 0; i < 11; i++) {
    const map = wide('poster-a', 700, 945, poster), sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), basic(map.uuid + 'h', { map, side: THREE.DoubleSide }));
    const x = i < 6 ? 11.6 : 14.5 + (i - 6) * 2.2, z = i < 6 ? 6 + i * 2 : 19.6 - (i - 6) * 0.1; sheet.position.set(x, i < 6 ? 11 : 6.6, z); sheet.rotation.y = i < 6 ? Math.PI / 2 : 0; add(sheet);
    anim.push((t) => { sheet.rotation.x = Math.sin(t * 1.3 + i) * 0.08; });
  }
  add(slab(0.05, 0.05, 12, C.sumi, 11.6, 12.05, 11));
  for (const [x, z, y, col] of [[13.1, 5, 9, C.mustard], [13.2, 15, 9, C.red], [21.4, 12.8, 9, C.teal]]) { const can = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 1.1, 20), flat(C.sumi)); can.position.set(x, y - 0.6, z); add(can); const top = disk(0.5, col, y - 0.02, 20); top.position.x = x; top.position.z = z; add(top); }
  // 版の石。踏む前から、次の色がたまっている
  [[14, 4, C.mustard], [14, 14, C.red], [22, 14, C.teal]].forEach(([x, z, col], i) => {
    const map = tex('pool' + i, 256, (g, s, rr) => { g.clearRect(0, 0, s, s); blob(g, s / 2, s / 2, s * 0.34, col, rr, 17); spray(g, s / 2, s / 2, s * 0.48, col, 160, 2.6, rr); glyphs(g, s * 0.33, s * 0.55, 26, 4, C.paper, rr); });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), basic('pool' + i, { map, alphaTest: 0.5 })); pool.rotation.x = -Math.PI / 2; pool.position.set(x + 1.5, 8.995, z + 1.5); add(pool);
  });
  // 逆さの傘。くるくる回る
  const umbrella = add(card('umbrella', ART.umbrella, 2.4, 2.4, [19.5, 5.4, 12])); anim.push((t) => { umbrella.rotation.z = Math.sin(t * 1.4) * 0.25; umbrella.position.y = 5.4 + Math.sin(t * 0.8) * 0.3; });
  // 版の台の下のねずみ紳士
  const mouse = add(card('mouse', ART.mouse, 1.3, 1.3, [13.1, 8.3, 11.5])); anim.push((t) => { mouse.position.y = 8.3 + Math.max(0, Math.sin(t * 2.2)) * 0.25; });

  // 客の影。帽子と杖が道の向こうに並ぶ
  for (const [n, x, z, y, h] of [['gent', 30, 9, 4, 8], ['lady', 34, 12, 4, 7], ['gent', 22, 21, 1, 6], ['lady', 24, 26, 0.5, 7], ['gent', 29, 32, 0, 7], ['lady', 33, 36, 2, 6], ['gent', 45, 22, 0.5, 7], ['lady', 45, 30, 0.5, 6.4], ['gent', 48, 36, 1, 6]]) {
    const c = add(card(n, ART[n], h * 0.85, h, [x, y, z])); anim.push((t) => { c.rotation.z = Math.sin(t * 1.6 + x) * 0.025; });
  }
  // 見せ場の裾。三枚重ねて、腰の上に踊り手の影
  const layers = [[1.0, 8.4, 18.6, 12.4, C.red, C.paper, C.wine], [0.9, 6.6, 18.2, 13.4, C.paper, C.mustard, C.shade], [0.8, 5.0, 17.9, 14.6, C.mustard, C.paper, C.red]].map(([r0, r1, y0, y1, c, f, k], i) => {
    const m = new THREE.Mesh(skirtGeo(r0, r1, y0, y1, -3.9 + i * 0.12, 0.9 - i * 0.12), skirtMat(c, f, k)); m.position.set(26.6, 0, 21.2); m.frustumCulled = false; add(m); return m;
  });
  const dancer = add(card('dancer', (g, s, rr) => {
    g.save(); g.scale(s / 100, s / 100);
    poly(g, C.sumi, [[40, 100], [44, 66], [34, 48], [14, 36], [2, 8], [10, 6], [22, 30], [40, 38], [58, 38], [76, 28], [88, 4], [96, 8], [82, 38], [64, 50], [58, 66], [62, 100]]);
    oval(g, C.sumi, 49, 24, 10, 12); oval(g, C.sumi, 51, 14, 24, 7, -0.2); brush(g, [[58, 10], [68, 0], [80, 3], [84, 14]], 5, C.red, rr); wave(g, 40, 62, 62, 62, 2, 1, 5, C.mustard, rr); g.restore();
  }, 8, 8, [26.6, 18, 21.2]));
  anim.push((t, w) => {
    // 三色目が刷れた瞬間に、裾がひるがえって立ち上がる
    const k = w.ink?.[2] ? Math.min(1, (w.t - w.inkAt[2]) / 1.4) : w.ball.z > 24 || w.ball.x > 27 ? 1 : 0;
    dancer.visible = k > 0; dancer.scale.setScalar(k * (2 - k));
    layers.forEach((m, i) => { m.visible = k > 0; m.scale.setScalar(0.15 + 0.85 * k * (2 - k)); m.position.y = (1 - k) * 8; m.material.uniforms.t.value = t * (1 + i * 0.13) + i * 1.7; });
    dancer.rotation.z = Math.sin(t * 1.9) * 0.07;
  });

  // 楽団。コントラバスと楽士の影
  for (const [n, x, z, y, w, h] of [['bass', 33, 41, 4, 4.4, 7], ['bass', 33, 46.5, 3.5, 3.8, 6], ['player', 34, 36.5, 5, 5, 5], ['player', 36, 51, 3, 5, 5], ['player', 42, 53, 2, 4.5, 4.5], ['drumset', 43, 37, 3, 4, 4], ['bass', 47, 50, 1, 3.6, 6]]) {
    const c = add(card(n, ART[n], w, h, [x, y, z])); anim.push((t) => { c.scale.y = 1 + Math.max(0, Math.sin(t * Math.PI * 2 + x)) * 0.025; });
  }
  // 弦の糸巻き
  for (let i = 0; i < 4; i++) { const peg = slab(0.3, 0.22, 0.5, C.sumi, 42.6 + i * 1.7, 6.2 - i * 0.55, 42.6); add(peg); add(slab(0.5, 0.4, 0.14, C.mustard, 42.6 + i * 1.7, 6.2 - i * 0.55, 42.25)); }

  // 曲馬の天幕の垂れ幕と旗
  const drape = tex('drape', 512, (g, s, rr) => { g.clearRect(0, 0, s, s); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? C.paper : C.red; g.beginPath(); g.moveTo(i * s / 8, 0); g.lineTo((i + 1) * s / 8, 0); g.lineTo((i + 1) * s / 8, s * 0.72); g.quadraticCurveTo((i + 0.5) * s / 8, s * 1.02, i * s / 8, s * 0.72); g.fill(); wave(g, i * s / 8, 0, i * s / 8, s * 0.74, 4, 1, 7, C.sumi, rr); } wave(g, 0, s * 0.12, s, s * 0.12, 6, 8, 10, C.mustard, rr); });
  for (let i = 0; i < 7; i++) { const a = Math.PI * 0.62 + i / 6 * Math.PI * 1.0, m = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), basic('drape', { map: drape, alphaTest: 0.5, side: THREE.DoubleSide })); m.position.set(60 + Math.cos(a) * 11, 1.4, 49 + Math.sin(a) * 11); m.lookAt(60, 1.4, 49); add(m); add(slab(0.18, 4, 0.18, C.sumi, m.position.x, 1, m.position.z)); }
  for (let i = 0; i < 3; i++) { const c = add(card('gent', ART.gent, 3, 3.6, [51 + i * 1.3, 0, 40.5 - i * 3])); c.rotation.z = 0; }
  // 夜明けの道の屋根と、朝の街
  for (const [x, z, w, h, y] of [[46, 62, 6, 9, -1], [47, 71, 5, 8, -1], [44, 80, 7, 10, -1], [46, 92, 8, 9, -1], [55, 94, 6, 7, -1], [65, 92, 7, 8, -1]]) add(card('house', ART.house, w, h, [x, y, z]));
  // 黒猫。ときどき片目をつぶる
  const cat = new THREE.Group(); cat.add(card('cat', ART.cat, 1.7, 1.7, [0, 0, 0])); const eyes = [-1, 1].map((e) => { const q = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), flat(C.mustard)); q.position.set(e * 0.13 - 0.015, 1.02, 0.02); cat.children[0].add(q); return q; });
  cat.position.set(6.5, 13.4, -1.2); add(cat); anim.push((t) => { eyes[1].scale.y = t % 4 > 3.6 ? 0.12 : 1; eyes[0].scale.y = t % 9 > 8.85 ? 0.12 : 1; });
  // 折り鶴。版の石のあとから現れて、朝の貼り紙にとまる
  const crane = add(card('crane', ART.crane, 1.6, 1.6, [0, 0, 0]));
  anim.push((t, w) => {
    const b = w.ball, done = w.done || b.z > 82;
    const to = done ? [53.3, 9.3, 82] : [b.x - 4 + Math.sin(t * 0.7) * 2, b.y + 2.6 + Math.sin(t * 2) * 0.3, b.z - 1 + Math.cos(t * 0.7) * 2];
    crane.visible = !!w.ink?.[0];
    if (!crane.userData.on) { crane.position.set(...to); crane.userData.on = true; }
    crane.position.lerp(new THREE.Vector3(...to), 0.025); crane.scale.y = done && crane.position.distanceTo(new THREE.Vector3(...to)) < 0.3 ? 1 : 0.7 + Math.abs(Math.sin(t * 7)) * 0.3;
  });
  // 朝の貼り紙と、それを貼った壁
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 9.8), finaleMat()); sheet.rotation.x = -Math.PI / 2; sheet.position.set(57, 2.968, 83.5); group.add(sheet);
  const bricks = tex('wall', 1024, (g, s, rr) => {
    g.fillStyle = C.blue; g.fillRect(0, 0, s, s);
    for (let j = 1; j < 24; j++) wave(g, -10, j * s / 24, s + 10, j * s / 24, 2, 2, 4, C.sumi, rr, j);
    g.fillStyle = C.sumi; for (let j = 0; j < 24; j++) for (let i = 0; i < 11; i++) g.fillRect((i + (j % 2) * 0.5 + rr() * 0.12) * s / 11, j * s / 24, 4, s / 24);
    const u = s / 60; g.fillStyle = C.sumi; g.fillRect(s / 2 - 3.9 * u, s / 2 - 4.4 * u, 8.8 * u, 9.8 * u);
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), basic('wall', { map: bricks, fog: false })); wall.rotation.x = -Math.PI / 2; wall.position.set(57, 2.93, 83.5); group.add(wall);
  let hidden = false;
  anim.push(() => {
    const on = state.end >= 0.25; wall.visible = on;
    if (on) decor.forEach((o) => { if (o !== ground) o.visible = false; }); else if (hidden) decor.forEach((o) => { o.visible = true; });
    hidden = on;
  });
}

// 墨のしずくがふわりと受け止める落とし穴
function float(f, kit) {
  const g = new THREE.Group(), r = rng(5), drops = [];
  for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.08 + r() * 0.17, 9), flat([C.sumi, C.mustard, C.red, C.teal][i % 4], { side: THREE.DoubleSide })); d.rotation.y = FACE; drops.push([d, f.x + r() * f.w, r(), f.z + r() * f.d]); g.add(d); }
  kit.anim.push((t) => { for (const [d, x, k, z] of drops) { const q = (k + t * 0.16) % 1; d.position.set(x, f.y1 + q * (f.y0 - f.y1), z); d.scale.setScalar(Math.sin(q * Math.PI)); } });
  return g;
}

function goal(G, kit) {
  const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
  g.add(disk(1.0, C.red, 0), hoop(1.0, 0.13, C.sumi, 0.004), hoop(0.66, 0.11, C.paper, 0.008), disk(0.24, C.mustard, 0.012));
  g.position.set(x, G.h + 0.3 + 0.012, z); kit.anim.push(() => { g.visible = state.end < 0.25; }); return g;
}

// ───── 仕上げ。刷りの色に寄せ、砂目と墨の線を重ねる。版の石を踏むまで、その色は紙のまま
const hex = (h) => { const n = parseInt(h.slice(1), 16); return `vec3(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(3)).join(',')})`; };
const PAL = [C.paper, C.shade, C.white, C.mustard, C.red, C.wine, C.teal, C.mint, C.blue, C.sumi, C.grey];
const uniforms = { ink: { value: new THREE.Vector3() }, c0: { value: new THREE.Vector2(0.5, 0.5) }, c1: { value: new THREE.Vector2(0.5, 0.5) }, c2: { value: new THREE.Vector2(0.5, 0.5) }, ball: { value: new THREE.Vector2(0.5, 0.5) }, rain: { value: 1 }, dawn: { value: 0 }, time: { value: 0 } };
const post = {
  uniforms,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px, c0, c1, c2, ball; uniform vec3 ink; uniform float rain, dawn, time; varying vec2 v;
  float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
  float lum(vec3 c){ return dot(c, vec3(.3,.55,.15)); }
  void main(){
    vec2 res = 1./px, p = v*res; float k = res.y/720.;
    vec2 u = v + (vec2(n(p/(5.*k)), n(p/(5.*k)+9.)) - .5) * px * 2.2*k;
    vec3 src = texture2D(tDiffuse, u).rgb;
    float best = 9., next = 9.; vec3 col = vec3(0.), alt = vec3(0.); int id = 0, id2 = 0;
    ${PAL.map((c, i) => `{ vec3 d = src - ${hex(c)}; float q = dot(d*d, vec3(2.,4.,3.)); if (q < best) { next = best; alt = col; id2 = id; best = q; col = ${hex(c)}; id = ${i}; } else if (q < next) { next = q; alt = ${hex(c)}; id2 = ${i}; } }`).join('\n    ')}
    // 砂目。二つの色の境は粒で混ぜる
    float grain = n(p/(1.6*k)) * .7 + h(floor(p/k)) * .3, ratio = sqrt(best) / (sqrt(best) + sqrt(next) + 1e-4);
    if (grain < (ratio - .34) * 3.2) { col = alt; id = id2; }
    // 版がまだの色は紙と薄墨
    float group = id == 3 ? 0. : (id == 4 || id == 5) ? 1. : (id == 6 || id == 7) ? 2. : -1.;
    if (group >= 0.) {
      float a = group < .5 ? ink.x : group < 1.5 ? ink.y : ink.z; vec2 c = group < .5 ? c0 : group < 1.5 ? c1 : c2;
      float reach = length((v - c) * res) / res.y + (n(p/(28.*k)) - .5) * .12;
      bool own = length((v - ball) * res) < 17.*k;
      if (reach > a * 1.5 && !own) col = mix(${hex(C.paper)}, ${hex(C.blue)}, id == 3 ? .1 : id == 4 ? .6 : id == 5 ? .82 : id == 6 ? .5 : .22);
      else if (a > .02 && a < 1.3 && reach > a * 1.5 - .035) col = ${hex(C.white)};
    }
    if (id == 8) col = mix(col, vec3(.64,.40,.42), dawn * .75);
    if (id == 9) col = mix(col, vec3(.20,.17,.30), dawn * .7);
    // 墨の輪郭。太さは場所でうねる
    float w = (.7 + 1.9 * n(p/(46.*k))) * k; vec2 d = px * w;
    vec3 a1 = texture2D(tDiffuse, u + d).rgb, a2 = texture2D(tDiffuse, u - d).rgb, a3 = texture2D(tDiffuse, u + vec2(d.x, -d.y)).rgb, a4 = texture2D(tDiffuse, u - vec2(d.x, -d.y)).rgb;
    float edge = length(a1 - a2) + length(a3 - a4);
    col = mix(col, ${hex(C.sumi)}, smoothstep(.22, .5, edge) * .92);
    // 版ずれ。片側にだけ朱がはみ出る
    vec3 off = texture2D(tDiffuse, u + vec2(2.6, -1.6) * px * k).rgb;
    if (ink.y > .9 && off.r - off.b > .35 && off.g < .4 && lum(col) > .65) col = mix(col, ${hex(C.red)}, .75);
    // 玉のまわりに生成りの輪。暗い街でも見失わない
    float bd = length((v - ball) * res) / k;
    if (bd > 15. && bd < 21.) col = ${hex(C.white)}; else if ((bd >= 21. && bd < 25.) || (bd > 12.5 && bd <= 15.)) col = ${hex(C.sumi)};
    // 紙の目、かすれ、しぶき
    col *= 1. - .09 * (n(p/(2.6*k)) - .35) - .06 * (n(vec2(p.x/(90.*k), p.y/(3.*k))) - .5);
    float rim = step(min(min(p.x, res.x - p.x), min(p.y, res.y - p.y)) / k, 70.);
    if (rim > .5 && h(floor(p/(1.6*k)) + 7.) > .972) col = mix(col, ${hex(C.paper)}, .45);
    vec2 cell = floor(p/(23.*k)); if (rim > .5 && h(cell) > .8) { float q = length(p/(23.*k) - cell - .2 - .6*vec2(h(cell+3.), h(cell+5.))); if (q < .03 + .09*h(cell+8.)) col = mix(col, ${hex(C.sumi)}, .7); }
    // 雨は斜めの刷り線
    if (rain > .01) { vec2 q = vec2((p.x + p.y*.34)/k, p.y/k); float lane = floor(q.x/13.), s = h(vec2(lane, 3.)); float seg = fract(q.y/190. + s*7. + time*(1.4 + s*.6));
      if (s > .55 && seg < .3 && abs(fract(q.x/13.) - .5) < .07 * (1. - seg/.3) + .02) col = mix(col, ${hex(C.paper)}, .62 * rain); }
    col = mix(col, vec3(.97,.82,.62), dawn * .1);
    // 貼り紙の余白
    float m = min(min(p.x, res.x - p.x), min(p.y, res.y - p.y)) / k + (n(p/(7.*k)) - .5) * 4.;
    if (m < 9.) col = ${hex(C.paper)} * (1. - .08*n(p/(2.*k))); else if (m < 12.) col = ${hex(C.sumi)};
    gl_FragColor = vec4(col, 1.);
  }`,
};

const v3 = new THREE.Vector3();
const v3c = new THREE.Color();
const ISO = new THREE.Vector3(1, 0.98, 1), LOW = new THREE.Vector3(1, 0.42, 1);
const eyeAt = new THREE.Vector3(), aimAt = new THREE.Vector3(), upAt = new THREE.Vector3(), mid = new THREE.Vector3(), south = new THREE.Vector3(), topAt = new THREE.Vector3();
const smooth = (q) => q * q * (3 - 2 * q);
// 馬に乗る間は低くから見上げ、ゴールのあとは貼り紙を真上近くから引いて見る
function direct(w, camera, board, dt) {
  const b = w.ball, m = w.movers.find((o) => o.skin === 'horse');
  const riding = !w.done && Math.hypot(b.x - m.px, b.z - m.pz) < 2.4 && Math.abs(b.y - 4.8) < 0.9;
  state.low = Math.min(1, Math.max(0, state.low + (riding ? 1 : -1) * dt / 1.1));
  state.end = w.done ? Math.min(1, state.end + dt / 1.8) : 0;
  const busy = state.low > 0 || state.end > 0;
  if (!busy && !state.moved) return;
  state.moved = busy;
  const d = 25 * Math.max(1, Math.min(1.45, 0.95 / camera.aspect)), l = smooth(state.low), e = smooth(state.end);
  eyeAt.copy(ISO).lerp(LOW, l).setLength(d); aimAt.set(0, 2.6 * l, 0); upAt.set(0, 1, 0);
  if (e > 0) {
    board.localToWorld(mid.set(57, 2.97, 83.5)); board.localToWorld(south.set(57, 2.97, 84.5)).sub(mid); board.localToWorld(topAt.set(57, 3.97, 83.5)).sub(mid);
    const far = Math.max(16, 10.4 / camera.aspect) * 1.866;
    topAt.multiplyScalar(far * 0.99).addScaledVector(south, far * 0.12).add(mid);
    eyeAt.lerp(topAt, e); aimAt.lerp(mid, e); upAt.lerp(south.negate(), e).normalize();
  }
  camera.position.copy(eyeAt); camera.up.copy(upAt); camera.lookAt(aimAt); camera.up.set(0, 1, 0); camera.updateMatrixWorld();
}

function mood(t, w, env) {
  const { bloom, haze, camera, ball, dust, dt } = env, b = w.ball;
  direct(w, camera, ball.parent, dt);
  eye.value.copy(camera.position);
  dust.material.opacity = 0;
  print.value = w.done ? 1 : b.z < 70 ? 0 : Math.max(print.value, Math.min(1, (b.z - 76) / 7.5));
  bloom.strength = 0;
  const night = Math.min(1, Math.max(0, (b.z - 58) / 24)), inked = w.ink || [0, 0, 0];
  uniforms.time.value = t; uniforms.dawn.value = night;
  uniforms.rain.value = b.x < 30 && b.z < 8 ? Math.min(1, Math.max(0, (13.5 - b.x) / 2)) : 0;
  haze.color.set('#243a4a').lerp(v3c.set('#c99a86'), night); haze.near = 10 + 300 * state.end; haze.far = 46 + 400 * state.end;
  // 盤は傾き、玉の位置へ寄せて描かれるので、面の座標は親の行列を通して画面に写す
  const board = ball.parent;
  ball.getWorldPosition(hole.value); v3.copy(hole.value).project(camera); uniforms.ball.value.set(v3.x / 2 + 0.5, v3.y / 2 + 0.5);
  const stones = [[15.5, 9, 5.5], [15.5, 9, 15.5], [23.5, 9, 15.5]];
  ['x', 'y', 'z'].forEach((k, i) => {
    board.localToWorld(v3.set(...stones[i])).project(camera); uniforms['c' + i].value.set(v3.x / 2 + 0.5, v3.y / 2 + 0.5);
    // 石より先へ進んだあとは、刷り上がったままにする
    const past = b.x > 27 || b.z > 28;
    uniforms.ink.value[k] = inked[i] ? Math.min(1.4, (w.t - w.inkAt[i]) / 1.7) : past ? 40 : 0;
    if (uniforms.ink.value[k] >= 1.4) uniforms.ink.value[k] = 40;
  });
}
// 版が乗った瞬間に、その色の紙片を舞わせる
const BITS = { ink0: C.mustard, ink1: C.red, ink2: C.teal };
function react(e, { burst, world }) {
  if (BITS[e.cue]) burst(world.ball, 46, 6, [BITS[e.cue], C.paper], 1.3, 1.6, 2);
}

export default {
  ground: -1, dust: '#f0e2bc', thick: 0.3, trim: null, skirt: 0.9,
  floor: Object.fromEntries(['main', 'station', 'table', 'petal', 'court', 'chute', 'cloth', 'fair'].map((k) => [k, ['#ffffff', '#ffffff']])),
  mat(name) {
    const k = FLOOR[name] ? name : name === 'score' ? 'cloth' : name === 'skirt' ? 'petal' : name === 'bass' ? 'chute' : 'main';
    return basic('floor-' + k, { map: tex('floor-' + k, 512, FLOOR[k]), vertexColors: true });
  },
  side(name) {
    const k = SIDE[name] ? name : name === 'score' ? 'cloth' : name === 'skirt' ? 'petal' : name === 'bass' ? 'chute' : name === 'fair' ? 'table' : 'main';
    return basic('side-' + k, { map: tex('side-' + k, 512, SIDE[k]), side: THREE.DoubleSide });
  },
  sky(g, W, H, r) {
    g.fillStyle = C.blue; g.fillRect(0, 0, W, H);
    oval(g, C.mustard, W * 0.76, H * 0.2, 130, 130); oval(g, C.paper, W * 0.775, H * 0.18, 92, 92);
    for (let i = 0; i < 26; i++) wave(g, -100 + r() * W, r() * H, r() * W + 300, r() * H, 40, 1.5, 26 + r() * 40, [C.teal, C.sumi, C.sumi, C.wine][i % 4], r, r() * 6);
    spray(g, W * 0.3, H * 0.4, 500, C.paper, 500, 2.5, r); spray(g, W * 0.7, H * 0.7, 600, C.sumi, 900, 3, r);
  },
  mover, rails, build, float, goal, mood, react, post,
};
