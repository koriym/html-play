// 音の国の見た目。楽器を建物の大きさにした国。開演前の暗がりから、幕が開き、満場の明かりへ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -1.5, R = 0.3;
const GOLD = '#f2c25a', BRASS = '#e0a646', RED = '#b4222c', IVORY = '#f6eeda', INK = '#241c28', WOOD = '#8a4a22';
const ZONES = ['first', 'staff', 'piano', 'strings', 'brass', 'drum', 'hall', 'wood', 'podium'];
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
// 灯りの強さ。zone ごとの目覚め(0-1)と、満場(0-1)
const lit = Object.fromEntries(ZONES.map((z) => [z, 0]));
const show = { add: 0, glass: 1, coil: 1, level: 0, finale: 0, curtain: 0, t: 0, ring: -9 };

// 置く位置と向き
const O = new THREE.Object3D();
const mtx = (p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix.clone(); };
const at = (g, p, r, s) => g.applyMatrix4(mtx(p, r, s));
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cy = (r0, r1, h, n = 11) => new THREE.CylinderGeometry(r0, r1, h, n);
const sp = (r, a = 8, b = 5) => new THREE.SphereGeometry(r, a, b);
const tor = (r, t, a = 4, b = 18, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const tube = (pts, r, seg = 14, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, k, false);
// 色を頂点に塗って、同じ材質でまとめられるようにする
const paint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, col = new THREE.Color(c), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const piece = (g, c, p, r, s) => paint(at(g, p, r, s), c);

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, s, draw) => once('p' + k, () => canvasTex(s, (g, n) => draw(g, n, rng(k.length * 97 + 11))));
const grain = (g, s, r, base, dark, light, n = 260) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    g.strokeStyle = r() < 0.6 ? dark : light; g.globalAlpha = 0.15 + r() * 0.35; g.lineWidth = 1 + r() * 3;
    const y = r() * s; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= s; x += s / 8) g.lineTo(x, y + Math.sin(x / s * TAU * (1 + (i % 3)) + i) * 5); g.stroke();
  }
  g.globalAlpha = 1;
};
const noteShape = (g, x, y, k, c = INK) => {
  g.fillStyle = c; g.strokeStyle = c; g.lineWidth = k * 0.16;
  g.beginPath(); g.ellipse(x, y, k * 0.55, k * 0.4, -0.35, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(x + k * 0.5, y - k * 0.1); g.lineTo(x + k * 0.5, y - k * 2); g.quadraticCurveTo(x + k * 1.3, y - k * 1.5, x + k * 0.9, y - k * 0.9); g.stroke();
};
const clef = (g, x, y, k, c) => {
  g.strokeStyle = c; g.lineWidth = k * 0.14; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU * 1.9, q = k * (0.12 + i / 90 * 0.62); const px = x + Math.cos(a) * q, py = y + Math.sin(a) * q * 1.15; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.bezierCurveTo(x + k, y - k, x - k * 0.1, y - k * 2.6, x + k * 0.2, y - k * 1.9); g.lineTo(x, y + k * 1.5); g.quadraticCurveTo(x - k * 0.2, y + k * 2, x - k * 0.55, y + k * 1.6); g.stroke();
};
const P = {
  // 寄せ木の舞台。五線と音符の象嵌
  court: () => pic('court', 1024, (g, s, r) => {
    const n = 8, q = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.save(); g.translate(i * q, j * q); if ((i + j) & 1) { g.translate(q, 0); g.rotate(Math.PI / 2); }
      for (let k = 0; k < 4; k++) { g.fillStyle = `hsl(${30 + r() * 8},${48 + r() * 14}%,${38 + r() * 18}%)`; g.fillRect(0, k * q / 4, q, q / 4 - 1.5); g.strokeStyle = 'rgba(60,24,6,.45)'; for (let m = 0; m < 3; m++) { g.beginPath(); g.moveTo(0, k * q / 4 + r() * q / 4); g.lineTo(q, k * q / 4 + r() * q / 4); g.stroke(); } }
      g.restore();
    }
    for (const c of [s * 0.25, s * 0.75]) {
      g.strokeStyle = 'rgba(255,224,150,.85)'; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(0, c + k * 26); g.lineTo(s, c + k * 26); g.stroke(); }
      clef(g, 90, c + 6, 40, '#ffdf96'); for (let k = 0; k < 6; k++) noteShape(g, 220 + k * 130, c + (Math.floor(r() * 7) - 3) * 13, 24, '#ffe9b4');
    }
  }),
  // 五線譜の紙
  staff: () => pic('staff', 1024, (g, s, r) => {
    g.fillStyle = '#e6edfb'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(70,100,170,${r() * 0.12})`; g.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3); }
    const u = s / 4; // 1 マス
    const line = (off) => ((1 - off / 4) % 1) * s;
    g.fillStyle = 'rgba(176,60,40,.55)'; for (const off of [1.12, -1.12]) g.fillRect(0, line(off) - 4, s, 8);
    g.strokeStyle = '#16235c'; g.lineWidth = 8;
    for (const k of [-0.62, -0.31, 0, 0.31, 0.62]) { const y = line(k); for (const yy of [y, y - s, y + s]) { g.beginPath(); g.moveTo(0, yy); g.lineTo(s, yy); g.stroke(); } }
    g.lineWidth = 6; for (let x = 0; x <= s; x += u * 2) { g.beginPath(); g.moveTo(x, line(0.62) - s); g.lineTo(x, line(-0.62) - s); g.moveTo(x, line(0.62)); g.lineTo(x, line(-0.62) + s); g.stroke(); }
    for (let k = 0; k < 14; k++) { const x = 40 + k * 71, off = (Math.floor(r() * 9) - 4) * 0.155; let y = line(off); if (y > s - 80) y -= s; noteShape(g, x, y < 100 ? y + s : y, 34, '#101a4a'); }
    // こぼしたコーヒーの輪じみ
    g.strokeStyle = 'rgba(120,66,24,.55)'; g.lineWidth = 9; g.beginPath(); g.arc(s * 0.62, s * 0.86, 70, 0.3, TAU); g.stroke(); g.fillStyle = 'rgba(120,66,24,.16)'; g.fill();
  }),
  // 鍵盤。1 マスが白鍵 1 本、画面の奥側に黒鍵
  keys: () => pic('keys', 1024, (g, s, r) => {
    const u = s / 4;
    g.fillStyle = '#fbf5e6'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 4; k++) {
      const q = g.createLinearGradient(0, k * u, 0, (k + 1) * u); q.addColorStop(0, '#fffdf4'); q.addColorStop(0.85, '#efe6cf'); q.addColorStop(1, '#8d8070'); g.fillStyle = q; g.fillRect(0, k * u, s, u);
      g.fillStyle = '#26202a'; g.fillRect(0, k * u - 3, s, 7);
    }
    for (let k = 0; k <= 4; k++) {
      if (k === 2) continue;
      for (const y of [k * u]) { g.fillStyle = '#141118'; g.fillRect(0, y - u * 0.29, s * 0.3, u * 0.58); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(8, y - u * 0.22, s * 0.3 - 24, u * 0.12); }
    }
  }),
  walnut: () => pic('walnut', 512, (g, s, r) => { grain(g, s, r, '#8b5630', '#3c1c0c', '#c98a50'); for (let i = 0; i <= 4; i++) { g.fillStyle = '#e8bd62'; g.fillRect(0, i * s / 4 - 2, s, 4); g.fillRect(i * s / 4 - 1, 0, 2, s); } }),
  harp: () => pic('harp', 1024, (g, s, r) => {
    grain(g, s, r, '#5a2a18', '#24100a', '#a0603a', 400);
    for (let i = 0; i < 16; i++) { const y = (i + 0.5) * s / 16; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + 4, s, 6); g.fillStyle = i % 7 === 0 ? '#ff6a5a' : i % 7 === 3 ? '#7fc8ff' : '#ffe39a'; g.fillRect(0, y - 3, s, 6); }
    for (let x = 0; x < s; x += s / 4) { g.fillStyle = '#caa050'; g.fillRect(x, 0, 14, s); for (let i = 0; i < 16; i++) { g.fillStyle = '#3a2208'; g.beginPath(); g.arc(x + 7, (i + 0.5) * s / 16, 5, 0, TAU); g.fill(); } }
  }),
  brass: () => pic('brass', 512, (g, s, r) => {
    g.fillStyle = '#e8b650'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,180,.3)' : 'rgba(130,80,20,.25)'; g.fillRect(r() * s, r() * s, 30 + r() * 160, 1 + r() * 2); }
    for (let x = 0; x < s; x += s / 4) { g.fillStyle = '#9a6420'; g.fillRect(x, 0, 16, s); g.fillStyle = '#ffe9a8'; g.fillRect(x + 16, 0, 6, s); for (let y = 16; y < s; y += 48) { g.fillStyle = '#fff0bc'; g.beginPath(); g.arc(x + 8, y, 6, 0, TAU); g.fill(); } }
    g.fillStyle = 'rgba(110,60,10,.5)'; for (const v of [0.14, 0.86]) g.fillRect(0, v * s, s, 10);
  }),
  xylo: () => pic('xylo', 1024, (g, s, r) => {
    g.fillStyle = '#2a1410'; g.fillRect(0, 0, s, s);
    const c = ['#d9483b', '#e8863a', '#eabf3c', '#86b447', '#38a893', '#3f7ec0', '#7a62b8', '#c4589a'];
    for (let i = 0; i < 8; i++) {
      const x = i * s / 8; g.fillStyle = c[i]; g.fillRect(x + 10, 0, s / 8 - 20, s);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.18})`; g.fillRect(x + 10 + r() * (s / 8 - 24), 0, 2, s); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 16, 0, 12, s);
      for (const y of [s * 0.04, s * 0.96, s * 0.5]) { g.fillStyle = '#f4e2b0'; g.beginPath(); g.arc(x + s / 16, y, 11, 0, TAU); g.fill(); }
    }
  }),
  carpet: () => pic('carpet', 512, (g, s, r) => {
    g.fillStyle = '#6e1420'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '190,50,60' : '30,0,8'},${r() * 0.35})`; g.fillRect(r() * s, r() * s, 2 + r() * 3, 2 + r() * 3); }
    g.strokeStyle = 'rgba(232,180,82,.75)'; g.lineWidth = 6;
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { g.beginPath(); g.moveTo(i * s / 2, j * s / 2 - s / 8); g.lineTo(i * s / 2 + s / 8, j * s / 2); g.lineTo(i * s / 2, j * s / 2 + s / 8); g.lineTo(i * s / 2 - s / 8, j * s / 2); g.closePath(); g.stroke(); }
  }),
  drum: () => pic('drum', 1024, (g, s, r) => {
    g.fillStyle = '#e9d9b4'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,250,230' : '150,115,70'},${r() * 0.25})`; g.fillRect(r() * s, r() * s, 2 + r() * 6, 2 + r() * 6); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = (i + 0.5) * s / 2, y = (j + 0.5) * s / 2;
      for (const [q, c, w] of [[250, '#8a1c22', 26], [228, GOLD, 8], [150, 'rgba(138,28,34,.7)', 10], [60, GOLD, 12]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); }
      g.fillStyle = GOLD; for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(x + Math.cos(k / 16 * TAU) * 250, y + Math.sin(k / 16 * TAU) * 250, 9, 0, TAU); g.fill(); }
    }
  }),
  lacquer: () => pic('lacquer', 1024, (g, s, r) => {
    g.fillStyle = '#251c34'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#d9ac52'; g.lineWidth = 5;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + 0.5) * s / 4, y = (j + 0.5) * s / 4; if ((i + j) & 1) clef(g, x, y + 8, 46, '#c99a44'); else { g.lineWidth = 3; for (const q of [30, 56, 90]) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); } } }
  }),
  // 音叉の間。藍の石に銀の波紋
  hall: () => pic('hall', 1024, (g, s, r) => {
    g.fillStyle = '#5a78a8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '160,200,255' : '10,20,50'},${r() * 0.2})`; g.fillRect(r() * s, r() * s, 2 + r() * 14, 2 + r() * 5); }
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.75, 0.25], [0.25, 0.75]]) for (let k = 1; k <= 4; k++) { g.strokeStyle = `rgba(236,246,255,${1 - k * 0.16})`; g.lineWidth = 16 - k * 2.5; g.beginPath(); g.arc(x * s, y * s, k * 28, 0, TAU); g.stroke(); }
    g.strokeStyle = '#d8b060'; g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.strokeRect(i * s / 4 - 3, -10, 6, s + 20); g.strokeRect(-10, i * s / 4 - 3, s + 20, 6); }
  }),
  // 指揮台。白い石と赤の市松に金の星
  podium: () => pic('podium', 1024, (g, s, r) => {
    const u = s / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) & 1 ? '#9c1830' : '#f2e8d2'; g.fillRect(i * u, j * u, u, u);
      for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${(i + j) & 1 ? '40,0,10' : '150,130,110'},.25)`; g.beginPath(); const x = i * u + r() * u, y = j * u + r() * u; g.moveTo(x, y); g.lineTo(x + r() * 40 - 20, y + r() * 30 - 15); g.stroke(); }
      g.fillStyle = '#d8a83c'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8, q = k & 1 ? 14 : 46; g.lineTo((i + 0.5) * u + Math.cos(a) * q, (j + 0.5) * u + Math.sin(a) * q); } g.fill();
      g.strokeStyle = '#e8c060'; g.lineWidth = 5; g.strokeRect(i * u + 2, j * u + 2, u - 4, u - 4);
    }
  }),
  plank: () => pic('plank', 1024, (g, s, r) => {
    const n = 8, h = s / n;
    for (let i = 0; i < n; i++) {
      let x = -r() * s / 2;
      while (x < s) { const l = s * (0.3 + r() * 0.4); g.fillStyle = `hsl(${18 + r() * 12},${45 + r() * 15}%,${16 + r() * 10}%)`; g.fillRect(x, i * h, l, h); x += l; g.fillStyle = '#140804'; g.fillRect(x - 3, i * h, 4, h); }
      for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '230,160,90'},.22)`; g.beginPath(); const y = i * h + r() * h; g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + 8, s * 0.6, y - 8, s, y); g.stroke(); }
      g.fillStyle = '#140804'; g.fillRect(0, i * h, s, 3);
    }
  }),
};

// 舞台の床。楽器の場所ごとに色を変える。座標は床の面に合わせる
const FLOOR = { x0: -41, z0: -47, size: 130 };
const floorTex = () => once('floorTex', () => canvasTex(2048, (g, n) => {
  const r = rng(23), px = n / FLOOR.size, wood = P.plank().image;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) g.drawImage(wood, i * n / 14, j * n / 14, n / 14 + 1, n / 14 + 1);
  g.fillStyle = 'rgba(14,12,34,.55)'; g.fillRect(0, 0, n, n);
  const patch = document.createElement('canvas'); patch.width = patch.height = 512; const q = patch.getContext('2d');
  const zone = (x, z, rad, draw) => {
    q.globalCompositeOperation = 'source-over'; draw();
    const m = q.createRadialGradient(256, 256, 150, 256, 256, 256); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    q.globalCompositeOperation = 'destination-in'; q.fillStyle = m; q.fillRect(0, 0, 512, 512);
    g.save(); g.translate((x - FLOOR.x0) * px, (z - FLOOR.z0) * px); g.rotate(-Math.PI / 4); g.drawImage(patch, -rad * px, -rad * px, rad * 2 * px, rad * 2 * px); g.restore();
  };
  const fill = (c) => { q.fillStyle = c; q.fillRect(0, 0, 512, 512); };
  const ring = (x, y, rr, c, w) => { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.arc(x, y, rr, 0, TAU); q.stroke(); };
  // 出だし: 舞台袖の藍と月の窓
  zone(-10, -10, 24, () => { fill('#141c48'); q.fillStyle = 'rgba(190,210,255,.34)'; for (let i = 0; i < 4; i++) { q.beginPath(); const x = 70 + i * 110; q.moveTo(x, 120); q.lineTo(x + 70, 120); q.lineTo(x + 20, 400); q.lineTo(x - 50, 400); q.fill(); } });
  // 五線譜: 月明かりの紺に白い五線
  zone(-1, -6, 13, () => { fill('#0e1c58'); q.strokeStyle = '#eef4ff'; q.lineWidth = 5; for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) { q.beginPath(); q.moveTo(0, 60 + k * 120 + i * 15); q.lineTo(512, 60 + k * 120 + i * 15); q.stroke(); } for (let k = 0; k < 16; k++) noteShape(q, 40 + r() * 430, 90 + r() * 340, 18, '#f4f8ff'); });
  // 鍵盤: 黒と象牙に青い光
  zone(7, 1, 11, () => { fill('#f0e8d4'); q.fillStyle = '#0a0a14'; for (let i = 0; i < 16; i++) { q.fillRect(i * 32 - 2, 0, 4, 512); if (![2, 6].includes(i % 7)) for (const y of [0, 256]) q.fillRect(i * 32 + 20, y, 22, 150); } q.fillStyle = 'rgba(40,90,255,.36)'; q.fillRect(0, 0, 512, 512); });
  // 弦: 琥珀色の胴の中
  zone(12, 7, 10, () => { grain(q, 512, r, '#c07820', '#5a2c04', '#ffd878', 500); q.strokeStyle = '#240f02'; q.lineWidth = 16; for (const x of [150, 362]) { q.beginPath(); q.moveTo(x + 24, 130); q.bezierCurveTo(x - 50, 160, x + 60, 340, x - 24, 380); q.stroke(); q.fillStyle = '#240f02'; q.beginPath(); q.arc(x + 24, 130, 16, 0, TAU); q.arc(x - 24, 380, 22, 0, TAU); q.fill(); } q.strokeStyle = '#ffeab0'; q.lineWidth = 3; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(232 + i * 16, 0); q.lineTo(232 + i * 16, 512); q.stroke(); } });
  // 金管: 燃える金
  zone(22, 13, 11, () => { const m = q.createRadialGradient(256, 256, 0, 256, 256, 256); m.addColorStop(0, '#ffe27a'); m.addColorStop(0.5, '#e8981c'); m.addColorStop(1, '#8a3a04'); fill(m); for (let i = 20; i < 256; i += 9) ring(256, 256, i, `rgba(${r() < 0.5 ? '255,246,190' : '110,50,0'},${0.25 + r() * 0.3})`, 2 + r() * 3); });
  // 太鼓: 赤と生成り
  zone(31, 17, 11, () => { fill('#b01822'); for (const [x, y, rr] of [[150, 160, 90], [370, 130, 66], [300, 330, 110], [110, 380, 72], [440, 340, 56]]) { q.fillStyle = '#f2e4c4'; q.beginPath(); q.arc(x, y, rr, 0, TAU); q.fill(); ring(x, y, rr, '#d8a83c', 14); ring(x, y, rr * 0.55, '#b01822', 6); } });
  // 音叉の間: 青と銀の波紋
  zone(25, 25, 9, () => { fill('#123a78'); for (let i = 20; i < 260; i += 30) ring(256, 256, i, '#cfe6ff', 6); });
  // 木琴: 虹
  zone(33, 33, 12, () => { ['#e8382c', '#f08820', '#f4cc28', '#68b830', '#18a890', '#2878d8', '#6c4cc0', '#d03c98'].forEach((c, i) => { q.fillStyle = c; q.fillRect(i * 64, 0, 60, 512); }); });
  zone(40, 24, 13, () => { fill('#c08a2c'); for (let i = 30; i < 260; i += 44) ring(256, 256, i, '#ffeaa8', 8); });
}));
const stageTex = () => once('stageTex', () => canvasTex(1024, (g, s) => {
  const r = rng(31), c = s / 2, ring = (rr, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(c, c, rr, 0, TAU); g.stroke(); };
  g.fillStyle = '#7a0e1c'; g.fillRect(0, 0, s, s);
  for (let rr = 318; rr < 505; rr += 36) for (let i = 0, n = Math.round(rr * TAU / 30); i < n; i++) { const a = i / n * TAU, x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr; g.fillStyle = '#c8303c'; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fill(); g.fillStyle = ['#ffe2a0', '#e8d8c8', '#c0a890'][Math.floor(r() * 3)]; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill(); }
  const q = g.createRadialGradient(c, c, 0, c, c, 300); q.addColorStop(0, '#fff0b8'); q.addColorStop(0.6, '#f0b848'); q.addColorStop(1, '#b87818'); g.fillStyle = q; g.beginPath(); g.arc(c, c, 300, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(120,60,6,.55)'; g.lineWidth = 3; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.beginPath(); g.moveTo(c + Math.cos(a) * 110, c + Math.sin(a) * 110); g.lineTo(c + Math.cos(a) * 300, c + Math.sin(a) * 300); g.stroke(); }
  for (const rr of [110, 118, 210, 292, 300]) ring(rr, '#fff2c0', 4);
}));
// 桟敷席。4 段の仕切りと灯り
const boxTex = () => once('boxTex', () => canvasTex(1024, (g, s) => {
  const r = rng(47), tiers = 5, h = s / tiers, cols = 16, w = s / cols;
  g.fillStyle = '#d89a30'; g.fillRect(0, 0, s, s);
  for (let j = 0; j < tiers; j++) for (let i = 0; i < cols; i++) {
    const x = i * w, y = j * h;
    const q = g.createRadialGradient(x + w / 2, y + h * 0.3, 4, x + w / 2, y + h * 0.4, h * 0.7); q.addColorStop(0, '#ffd27a'); q.addColorStop(0.55, '#b8381c'); q.addColorStop(1, '#4a0812');
    g.fillStyle = q; g.beginPath(); g.moveTo(x + 7, y + h * 0.82); g.lineTo(x + 7, y + h * 0.34); g.arc(x + w / 2, y + h * 0.34, w / 2 - 7, Math.PI, 0); g.lineTo(x + w - 7, y + h * 0.82); g.fill();
    g.strokeStyle = '#ffe6a0'; g.lineWidth = 4; g.stroke();
    for (let k = 0; k < 3; k++) { const hx = x + 15 + k * (w - 30) / 2 + r() * 5, hy = y + h * (0.66 + r() * 0.05); g.fillStyle = '#2a0c10'; g.beginPath(); g.arc(hx, hy, 6.5, 0, TAU); g.arc(hx - 5, hy - 7, 3, 0, TAU); g.arc(hx + 5, hy - 7, 3, 0, TAU); g.fill(); g.fillRect(hx - 7, hy + 4, 14, h * 0.14); }
    g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(x, y + h * 0.42, 6, 0, TAU); g.fill();
    g.fillStyle = '#f2c050'; g.fillRect(x, y + h * 0.8, w, h * 0.2); g.fillStyle = '#9c1424'; g.beginPath(); g.moveTo(x + 6, y + h * 0.82); g.quadraticCurveTo(x + w / 2, y + h * 1.08, x + w - 6, y + h * 0.82); g.fill(); g.fillStyle = '#fff0b0'; g.fillRect(x, y + h * 0.8, w, 5);
  }
}));
const pleatTex = () => once('pleatTex', () => canvasTex(512, (g, s) => {
  for (let x = 0; x < s; x++) { const k = 0.5 + 0.5 * Math.sin(x / s * TAU * 24); g.fillStyle = `rgb(${70 + k * 140},${4 + k * 22},${16 + k * 26})`; g.fillRect(x, 0, 1, s); }
  g.fillStyle = '#f2c25a'; g.fillRect(0, s - 26, s, 26); for (let x = 0; x < s; x += 12) g.fillRect(x, s - 40, 4, 14);
}));
const dotTex = () => once('dotTex', () => canvasTex(64, (g, s) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const noteTex = () => once('noteTex', () => canvasTex(128, (g) => { g.lineCap = 'round'; noteShape(g, 46, 94, 40, '#fff'); }));
// 光の点の集まり。三角形を使わない
const points = (list, size, o = {}) => {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), c = new THREE.Color();
  list.forEach((q, i) => { pos.set(q.p || [0, -99, 0], i * 3); c.set(q.c || '#ffffff').toArray(col, i * 3); });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ map: dotTex(), size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
  const p = fx(new THREE.Points(geo, m)); p.frustumCulled = false; return p;
};
const TINT = { first: '#9cacff', staff: '#c0d2ff', piano: '#8cb4ff', strings: '#ffae50', brass: '#ffc030', drum: '#ff8870', hall: '#9cc4ff', wood: '#fff2e4', podium: '#ffe2ae' };
const tint = new THREE.Color(TINT.first), aim = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3();
// 合奏の劇場。指揮台を中心に、画面の奥が角度 0
const HALL = { x: 50, z: 34, y: 3.9, r: 19 };
const seatAt = (a, r) => [-0.707 * r * Math.cos(a) + 0.707 * r * Math.sin(a), -0.707 * r * Math.cos(a) - 0.707 * r * Math.sin(a)];

function theatre(hall, anim, stars) {
  const R0 = HALL.r, arc = 4.1, from = Math.PI * 1.25 - arc / 2, H = 19;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R0 + 0.5, 72), new THREE.MeshStandardMaterial({ map: stageTex(), emissiveMap: stageTex(), emissive: '#ffffff', emissiveIntensity: 0.28, roughness: 0.4 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = HALL.y - 0.02; disc.receiveShadow = true; hall.add(disc);
  const wrap = (map, k) => { const t = map.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(k, 1); return t; };
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, H, 64, 1, true, from, arc), new THREE.MeshBasicMaterial({ map: wrap(boxTex(), 3), side: THREE.BackSide }));
  wall.position.y = HALL.y + H / 2; hall.add(wall);
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd070', metalness: 0.8, roughness: 0.25, emissive: lin('#b07818'), emissiveIntensity: 0.7 });
  const rails = [0, 1, 2, 3, 4].map((j) => { const g = new THREE.TorusGeometry(R0 - 0.35, 0.2, 3, 56, arc); g.rotateZ(from); g.rotateX(Math.PI / 2); g.translate(0, HALL.y + 0.3 + j * H / 5, 0); return g; });
  for (let i = 0; i <= 8; i++) { const [x, z] = seatAt(-arc / 2 + i * arc / 8, R0 - 0.5); rails.push(at(cy(0.28, 0.34, H, 8), [x, HALL.y + H / 2, z])); }
  hall.add(new THREE.Mesh(mergeGeometries(rails), gold));
  // 灯り: 桟敷の手すりと、客席に一面
  const lamps = [], r = rng(61);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 52; i++) { const [x, z] = seatAt(-arc / 2 + (i + 0.5) / 52 * arc, R0 - 0.7); lamps.push({ p: [x, HALL.y + 0.75 + j * H / 5, z], c: '#ffcf78' }); }
  for (let rr = 13; rr < R0 - 0.6; rr += 1.15) for (let i = 0, n = Math.round(rr * 4.4); i < n; i++) { const [x, z] = seatAt(i / n * TAU + r() * 0.04, rr); lamps.push({ p: [x, HALL.y + 0.35 + r() * 0.25, z], c: r() < 0.8 ? '#ffc060' : '#fff0d0' }); }
  const glows = points(lamps, 0.85); hall.add(glows);
  // 赤い幕。着いた瞬間に上がる
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 1, R0 - 1, H, 64, 1, true, from, arc), new THREE.MeshBasicMaterial({ map: wrap(pleatTex(), 3), side: THREE.BackSide }));
  hall.add(cloth);
  const flash = points([{ p: [0, HALL.y + 3.4, 0], c: '#ffd890' }], 40, { depthTest: false, opacity: 0 }); hall.add(flash);
  anim.push((t) => {
    const f = show.finale, up = clamp01((f - 0.15) / 1.3), k = 1 - 0.9 * up * up * (3 - 2 * up);
    cloth.scale.y = k; cloth.position.y = HALL.y + H - H * k / 2;
    flash.material.opacity = f > 0 && f < 1.2 ? 0.3 * (1 - f / 1.2) : 0; flash.visible = flash.material.opacity > 0.01;
    glows.material.opacity = clamp01(0.3 + f) * (0.9 + 0.1 * Math.sin(t * 5));
  });
  // 集めた音が色のついた帯になって玉をめぐり、客席へ流れる
  const COL = ['#ff5a6a', '#ffb030', '#ffee50', '#50e890', '#48b8ff', '#c880ff'], L = 46, N = 7;
  const band = points(COL.flatMap((c) => Array.from({ length: L }, () => ({ c }))), 0.75);
  const notes = points(COL.flatMap((c) => Array.from({ length: N }, () => ({ c }))), 1.5, { map: noteTex(), blending: THREE.NormalBlending, alphaTest: 0.2 });
  hall.add(band, notes); band.renderOrder = 2; notes.renderOrder = 3;
  const way = (i, v, out) => {
    const o = stars.ball, a = i * TAU / 6 + Math.min(v, 0.5) * 19 + stars.t * 0.8, rr = 1.3 + Math.min(v, 0.5) * 5;
    const x = o.x + Math.cos(a) * rr, y = o.y + 0.3 + Math.min(v, 0.5) * 4 + Math.sin(a * 2) * 0.35, z = o.z + Math.sin(a) * rr;
    if (v <= 0.5) return out.set(x, y, z);
    const k = (v - 0.5) * 2, [tx, tz] = seatAt(-1.65 + i * 0.66, R0 - 2);
    return out.set(mix(x, tx, k * k), mix(y, HALL.y + 4 + (i % 3) * 3.6, k) + Math.sin(k * Math.PI) * 2.5 + Math.sin(k * 14 + i) * 0.4, mix(z, tz, k * k));
  };
  anim.push(() => {
    band.visible = notes.visible = show.finale > 0.2;
    if (!band.visible) return;
    const head = show.finale * 0.3;
    for (let i = 0; i < 6; i++) {
      const put = (geo, n, gap, lead) => { const A = geo.attributes.position; for (let j = 0; j < n; j++) { const u = head - j * gap - lead - i * 0.035; if (u < 0) A.setXYZ(i * n + j, 0, -99, 0); else { way(i, u % 1, V); A.setXYZ(i * n + j, V.x, V.y, V.z); } } A.needsUpdate = true; };
      put(band.geometry, L, 0.008, 0); put(notes.geometry, N, 0.14, 0.01);
    }
  });
}

// 舞台袖の影。眠っている楽器と譜面台
function wings(group) {
  const dark = mk('shade', () => new THREE.MeshStandardMaterial({ color: '#0a0b1c', roughness: 0.9 })), rim = mk('rim', () => new THREE.MeshBasicMaterial({ color: '#5c74c8' })), paper = mk('paper', () => new THREE.MeshBasicMaterial({ color: '#8ea4dc' }));
  const d = [], e = [], w = [];
  const bass = (x, z, h) => {
    const k = h / 8, s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(2.6, 0, 2.6, 2.4, 1.3, 2.9); s.bezierCurveTo(1, 3.4, 1.1, 3.6, 1.6, 4); s.bezierCurveTo(1.9, 5.6, 0.6, 5.6, 0.25, 5.6); s.lineTo(0.2, 8); s.lineTo(-0.2, 8); s.lineTo(-0.25, 5.6); s.bezierCurveTo(-0.6, 5.6, -1.9, 5.6, -1.6, 4); s.bezierCurveTo(-1.1, 3.6, -1, 3.4, -1.3, 2.9); s.bezierCurveTo(-2.6, 2.4, -2.6, 0, 0, 0);
    const pts = s.getPoints(6), m = mtx([x, GROUND, z], [0, Math.PI / 4, 0.12], k);
    d.push(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 6 }).applyMatrix4(m));
    e.push(tube(pts.map((p) => [p.x, p.y, 0.62]), 0.07, 40, 3).applyMatrix4(m).toNonIndexed());
  };
  const stand = (x, z, h) => {
    d.push(at(cy(0.08, 0.08, h, 5), [x, GROUND + h / 2, z]).toNonIndexed(), at(bx(2, 1.3, 0.1), [x, GROUND + h + 0.5, z], [-0.35, Math.PI / 4, 0]).toNonIndexed());
    w.push(at(bx(1.7, 1.05, 0.02), [x + 0.07, GROUND + h + 0.53, z + 0.07], [-0.35, Math.PI / 4, 0]));
  };
  bass(-9, 5, 9); bass(-13, 9, 7); bass(6, -11, 8); bass(10, -7, 6); bass(-14, -6, 11);
  for (const [x, z, h] of [[-6, 8, 4], [-8, 12, 3], [-3, 12, 4.6], [8, -3, 4], [12, -10, 3.4], [3, -8, 5], [-11, 0, 5.4], [0, -12, 4.4]]) stand(x, z, h);
  for (const [m, list] of [[dark, d], [rim, e], [paper, w]]) group.add(new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m));
}

// 金管の渦。上の段を開いた管に見せ、溝を光らせ、通ったあとを金色に残す
function coil(group, anim) {
  const at6 = (k) => [27.5 + 3.2 * Math.cos(Math.PI - k * Math.PI / 4), 5.75 - 0.32 * k, 18 + 3.2 * Math.sin(Math.PI - k * Math.PI / 4)];
  const way = [[24.3, 6.18, 14.8], [24.3, 6.02, 16.4], ...Array.from({ length: 11 }, (_, k) => at6(k)), [29.8, 2.45, 21.2], [31.3, 2.4, 21.2]];
  const curve = new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  // 通ったあと。先に確保した帯を 1 区切りずつ伸ばす
  const SEG = 320, tg = new THREE.BufferGeometry(), tp = new THREE.BufferAttribute(new Float32Array(SEG * 18), 3);
  tg.setAttribute('position', tp); tg.setDrawRange(0, 0);
  const trail = fx(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: '#ffb420', transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))); trail.frustumCulled = false; group.add(trail); trail.renderOrder = 4;
  let built = false, n = 0, last = null;
  // 管に隠れても玉の居場所が分かる輪
  const halo = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: once('haloTex', () => canvasTex(64, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,40,30,.8)'; g.beginPath(); g.arc(32, 32, 14, 0, TAU); g.fill(); })), transparent: true, depthTest: false, depthWrite: false })));
  halo.scale.setScalar(1.3);
  group.add(halo); halo.renderOrder = 5;
  anim.push((t, w) => {
    if (!built) {
      built = true;
      const N = 96, mid = [], left = [], right = [], ribs = [], rimL = [], rimR = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, p = curve.getPoint(u), d = curve.getTangent(u), l = Math.hypot(d.x, d.z) || 1, sx = -d.z / l, sz = d.x / l;
        for (const [list, o] of [[mid, 0], [left, -0.46], [right, 0.46]]) { const x = p.x + sx * o, z = p.z + sz * o, h = w.below(x, p.y + 0.7, z); list.push([x, (Number.isFinite(h) && Math.abs(h - p.y) < 0.8 ? h : p.y) + 0.05, z]); }
        if (u < 0.6) { rimL.push([p.x - sx * 1.05, p.y + 0.45, p.z - sz * 1.05]); rimR.push([p.x + sx * 1.05, p.y + 0.45, p.z + sz * 1.05]); if (i % 5 === 0) { const g = tor(1.05, 0.08, 4, 12, Math.PI); g.rotateZ(Math.PI); g.rotateY(Math.atan2(-sz, sx)); g.translate(p.x, p.y + 0.45, p.z); ribs.push(g); } }
      }
      const thin = (list, r, k) => tube(list, r, k, 3);
      group.add(new THREE.Mesh(mergeGeometries([thin(mid, 0.06, 140), thin(left, 0.045, 120), thin(right, 0.045, 120)]), glow('groove', '#ffd060', 1.3)));
      group.add(new THREE.Mesh(mergeGeometries([...ribs, thin(rimL, 0.14, 60), thin(rimR, 0.14, 60)]), mk('rib', () => phys({ color: '#ffcc60', metalness: 0.9, roughness: 0.2, emissive: lin('#7a4c08'), emissiveIntensity: 0.6 }))));
    }
    const b = w.ball;
    halo.visible = !w.done && b.x > 22.5 && b.x < 32 && b.z > 14.5 && b.z < 23 && b.y > 2 && b.y < 5.3;
    halo.position.set(b.x, b.y, b.z);
    if (w.t < 2 && n) { n = 0; last = null; tg.setDrawRange(0, 0); }
    if (!(b.x > 22.5 && b.x < 32 && b.z > 14.5 && b.z < 23 && b.y > 2 && b.y < 6.8)) { last = null; return; }
    const y = b.y - R + 0.06;
    if (last) {
      const dx = b.x - last[0], dz = b.z - last[2], l = Math.hypot(dx, dz);
      if (l < 0.15) return;
      if (l < 2 && n < SEG) {
        const sx = -dz / l * 0.2, sz = dx / l * 0.2, [x0, y0, z0] = last;
        const q = [[x0 - sx, y0, z0 - sz], [x0 + sx, y0, z0 + sz], [b.x + sx, y, b.z + sz], [x0 - sx, y0, z0 - sz], [b.x + sx, y, b.z + sz], [b.x - sx, y, b.z - sz]];
        q.forEach((v, i) => tp.setXYZ(n * 6 + i, ...v)); tg.setDrawRange(0, ++n * 6); tp.needsUpdate = true;
      }
    }
    last = [b.x, y, b.z];
  });
}

// ───── 材質
const M = {};
const mk = (k, f) => (M[k] ||= f());
const std = () => mk('std', () => phys({ vertexColors: true, roughness: 0.5 }));
const gilt = () => mk('gilt', () => phys({ vertexColors: true, roughness: 0.24, metalness: 0.92, envMapIntensity: 1.4 }));
const lacquer = () => mk('lac', () => phys({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 }));
const organ = () => mk('organ', () => phys({ vertexColors: true, roughness: 0.3, metalness: 0.7, envMapIntensity: 1.6, emissive: lin('#3a2a14'), emissiveIntensity: 0.6 }));
const glow = (k, c, i) => mk('glow' + k, () => new THREE.MeshStandardMaterial({ color: '#111', emissive: lin(c), emissiveIntensity: i }));
const surf = (k, pc, o) => () => mk('s' + k, () => phys({ map: pc(), vertexColors: true, roughness: 0.55, ...o }));
const MATS = {
  main: surf('main', P.court, {}),
  court: surf('court', P.court, { bumpMap: null, roughness: 0.42, clearcoat: 0.5 }),
  staff: surf('staff', P.staff, { roughness: 0.75, emissive: lin('#202c58'), emissiveIntensity: 0.3 }),
  table: surf('table', P.keys, { roughness: 0.2, clearcoat: 0.9 }),
  floor: surf('floor', P.walnut, { roughness: 0.3, clearcoat: 0.8 }),
  harp: surf('harp', P.harp, { roughness: 0.3, clearcoat: 0.8, emissive: lin('#ffffff'), emissiveIntensity: 0.06 }),
  brass: surf('brass', P.brass, { roughness: 0.3, metalness: 0.75, envMapIntensity: 1.3 }),
  xylo: surf('xylo', P.xylo, { roughness: 0.25, clearcoat: 0.9, emissive: lin('#ffffff'), emissiveIntensity: 0.05 }),
  station: surf('station', P.carpet, { roughness: 0.92 }),
  parlor: surf('hall', P.hall, { roughness: 0.18, clearcoat: 1, emissive: lin('#203050'), emissiveIntensity: 0.25 }),
  fair: surf('podium', P.podium, { roughness: 0.28, clearcoat: 0.8 }),
  tower: surf('metro', P.lacquer, { roughness: 0.16, clearcoat: 1 }),
};

// ───── 共有の小物
const bins = () => {
  const map = new Map();
  return {
    add(m, ...gs) { if (!map.has(m)) map.set(m, []); map.get(m).push(...gs); },
    flush(group, shadow = true) { for (const [m, list] of map) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = shadow; group.add(o); } map.clear(); },
  };
};
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, mtx(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); return o;
};
// 立体の音符
const noteGeo = () => once('note3d', () => mergeGeometries([
  piece(sp(0.22, 8, 5), '#ffffff', [0, 0, 0], [0, 0, 0.35], [1.25, 0.85, 0.8]),
  piece(bx(0.06, 0.85, 0.06), '#ffffff', [0.24, 0.42, 0]),
  piece(tube([[0.24, 0.84, 0], [0.42, 0.68, 0], [0.5, 0.45, 0], [0.4, 0.28, 0]], 0.045, 6, 3), '#ffffff', [0, 0, 0]),
]));

// ───── 仕掛けの見た目
function bumpNote(m) {
  const o = new THREE.Group(), b = bins();
  b.add(lacquer(), piece(sp(0.34, 20, 14), INK, [0, 0.22, 0], [0, 0, 0.3], [1.15, 0.78, 1]), piece(bx(0.09, 1.0, 0.09), INK, [0.32, 0.7, 0]),
    piece(tube([[0.32, 1.18, 0], [0.58, 0.98, 0], [0.66, 0.68, 0], [0.54, 0.46, 0]], 0.035, 12, 6), INK, [0, 0, 0]));
  b.add(gilt(), piece(tor(0.3, 0.035), GOLD, [0, 0.04, 0], [Math.PI / 2, 0, 0]), piece(sp(0.07), GOLD, [0.32, 1.22, 0]));
  b.flush(o); return o;
}
function metronome(m) {
  const o = new THREE.Group(), b = bins(), h = m.tall || 1.1;
  b.add(lacquer(), piece(cy(0.2, m.r, h, 4), '#7a3418', [0, h / 2, 0], [0, Math.PI / 4, 0]));
  b.add(gilt(), piece(sp(0.14), GOLD, [0, h + 0.08, 0]), piece(bx(m.r * 1.5, 0.08, m.r * 1.5), GOLD, [0, 0.04, 0]));
  b.flush(o);
  const arm = new THREE.Group(), a = bins(); a.add(gilt(), piece(bx(0.05, 0.9, 0.03), '#e8eef2', [0, 0.45, 0]), piece(bx(0.2, 0.14, 0.08), GOLD, [0, 0.62, 0])); a.flush(arm);
  arm.position.set(0, 0.25, m.r * 0.72); o.add(arm);
  return { o, arm };
}
function baton(m) {
  const o = new THREE.Group(), b = bins();
  b.add(lacquer(), piece(cy(0.08, 0.16, m.len * 2, 12), IVORY, [0, 0, 0], [0, 0, -Math.PI / 2]));
  b.add(gilt(), piece(sp(0.2), GOLD, [-m.len, 0, 0]), piece(sp(0.11), GOLD, [m.len, 0, 0]));
  b.add(std(), piece(cy(0.18, 0.18, 0.5, 12), '#8a5a30', [-m.len * 0.66, 0, 0], [0, 0, Math.PI / 2]));
  b.flush(o);
  const hub = bins(), g = new THREE.Group(); hub.add(gilt(), piece(cy(0.3, 0.42, 0.55, 20), BRASS, [0, -0.05, 0]), piece(tor(0.4, 0.04), GOLD, [0, -0.28, 0], [Math.PI / 2, 0, 0])); hub.flush(g);
  return { o, hub: g };
}
function bassDrum(m, anim) {
  const g = new THREE.Group(), b = bins();
  b.add(lacquer(), piece(cy(m.r + 0.3, m.r + 0.3, 0.34, 40), '#1c3a9a', [0, -0.19, 0]));
  b.add(glow('bdr', '#ffd27a', 1.8), at(tor(m.r + 0.42, 0.045, 3, 40), [0, 0.03, 0], [Math.PI / 2, 0, 0]));
  b.add(gilt(), piece(tor(m.r + 0.3, 0.09, 4, 32), GOLD, [0, -0.02, 0], [Math.PI / 2, 0, 0]), piece(tor(m.r + 0.3, 0.05, 3, 32), GOLD, [0, -0.34, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(gilt(), piece(bx(0.06, 0.34, 0.06), GOLD, [Math.cos(a) * (m.r + 0.32), -0.18, Math.sin(a) * (m.r + 0.32)])); }
  b.flush(g);
  const skin = new THREE.Mesh(new THREE.CircleGeometry(m.r + 0.24, 40), phys({ map: P.drum(), roughness: 0.6, emissive: lin('#ffb050'), emissiveIntensity: 0.15 }));
  skin.rotation.x = -Math.PI / 2; skin.position.y = 0.012; g.add(skin);
  // 打ち手。後ろから振り下ろして前へ打ち出す
  const arm = new THREE.Group(), a = bins(), back = [-m.dir[0] * (m.r + 0.55), 0, -m.dir[1] * (m.r + 0.55)];
  a.add(std(), piece(cy(0.07, 0.07, 1.5, 10), '#a8703c', [0, 0.75, 0])); a.add(std(), piece(sp(0.3, 18, 14), '#f4e6c8', [0, 1.55, 0])); a.add(gilt(), piece(cy(0.16, 0.2, 0.2), GOLD, [0, 0.08, 0]));
  a.flush(arm); arm.position.set(...back); g.add(arm);
  g.position.set(m.x, m.y, m.z);
  anim.push((t, w) => {
    const q = w.t - m.hit, k = q >= 0 && q < 1.4 ? (q < 0.45 ? -0.7 * Math.sin(q / 0.45 * Math.PI / 2) : mix(-0.7, 1.45, clamp01((q - 0.45) / 0.12)) * (q < 0.7 ? 1 : 1 - clamp01((q - 0.7) / 0.7))) : 0;
    arm.rotation.set(m.dir[1] * k, 0, -m.dir[0] * k);
    skin.scale.setScalar(1 + (q > 0.55 && q < 1.2 ? Math.sin((q - 0.55) * 40) * 0.05 * (1.2 - q) : 0));
    skin.material.emissiveIntensity = 0.15 + (w.near === m ? 0.5 + 0.4 * Math.sin(t * 9) : 0) + (q >= 0 && q < 1 ? 1 - q : 0);
  });
  return g;
}
function seri(m, anim) {
  const g = new THREE.Group(), b = bins(), hw = m.hw, hd = m.hd;
  b.add(surf('keysolid', P.walnut, {})(), piece(bx(hw * 2, m.th * 2, hd * 2), '#ffffff', [0, -m.th, 0]));
  b.add(gilt(), piece(tor(hw * 0.7, 0.03, 6, 40), GOLD, [0, 0.006, 0], [Math.PI / 2, 0, 0]));
  b.flush(g);
  const sides = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }, walls = {};
  for (const [k, [sx, sz]] of Object.entries(sides)) {
    const o = new THREE.Group(), q = bins(), len = sx ? hd * 2 : hw * 2;
    q.add(gilt(), piece(bx(len, 0.07, 0.07), GOLD, [0, m.wall, 0]));
    for (let i = 0; i <= 6; i++) q.add(gilt(), piece(cy(0.03, 0.03, m.wall, 6), BRASS, [-len / 2 + i * len / 6, m.wall / 2, 0]));
    q.flush(o); o.position.set(sx * (hw - 0.05), 0, sz * (hd - 0.05)); o.rotation.y = sx ? Math.PI / 2 : 0; g.add(o); walls[k] = o;
  }
  const col = new THREE.Mesh(cy(0.34, 0.34, 6, 20), phys({ color: BRASS, metalness: 1, roughness: 0.25 })); col.position.y = -3.4; col.castShadow = true; g.add(col);
  anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const k in walls) walls[k].scale.y = m.open.includes(k) ? 0.08 : 1; });
  return g;
}

// ───── 景色
function grandPiano(b, x, z, s, yaw) {
  const shape = new THREE.Shape();
  shape.moveTo(-3, -2.6); shape.lineTo(3, -2.6); shape.lineTo(3, 0.2); shape.bezierCurveTo(3, 2.2, 0.8, 1.4, 0.2, 3.2); shape.bezierCurveTo(-0.4, 5.2, -3, 4.6, -3, 2.8); shape.closePath();
  const body = () => new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 14 });
  const set = (g) => g.applyMatrix4(mtx([x, GROUND, z], [0, yaw, 0], s));
  const lay = (g, y) => at(g, [0, y, 0], [Math.PI / 2, 0, 0]);
  b.add(lacquer(), set(paint(lay(body(), 4.2), '#18121c')));
  // 中の響板と金の弦
  b.add(gilt(), set(piece(new THREE.ShapeGeometry(shape, 14), '#c08a38', [0, 4.3, 0], [Math.PI / 2, 0, 0], [0.9, 0.9, 1])));
  const inner = new THREE.ShapeGeometry(shape, 14); at(inner, [0, 4.31, 0], [Math.PI / 2, 0, 0], [0.9, 0.9, 1]);
  inner.setIndex(Array.from(inner.index.array).reverse()); b.add(gilt(), set(paint(inner, '#c99440')));
  for (let i = 0; i < 26; i++) { const u = -2.6 + i * 0.2, l = 5.6 - i * 0.12; b.add(glow('str', '#ffd988', 0.9), set(at(bx(0.035, 0.035, l), [u, 4.38, -2 + l / 2]))); }
  b.add(gilt(), set(piece(bx(5.6, 0.18, 0.3), GOLD, [0, 4.42, -1.9])), set(piece(tube([[-2.8, 4.45, 3], [-1.4, 4.45, 2], [0.4, 4.45, 1.6], [2.8, 4.45, -0.6]], 0.1, 24, 6), GOLD, [0, 0, 0])));
  // 上蓋と支え
  const lid = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false, curveSegments: 14 });
  lay(lid, 0.07); lid.translate(3, 0, 0); lid.rotateZ(0.72); lid.translate(-3, 4.45, 0);
  b.add(lacquer(), set(paint(lid, '#1c1522')));
  b.add(gilt(), set(piece(cy(0.07, 0.07, 3.3, 8), GOLD, [1.2, 5.9, 0.4], [0, 0, -0.35])));
  // 鍵盤
  b.add(lacquer(), set(piece(bx(6.2, 0.4, 1.2), '#18121c', [0, 3.3, -3.1])));
  for (let i = 0; i < 28; i++) { b.add(std(), set(piece(bx(0.19, 0.14, 0.9), IVORY, [-2.75 + i * 0.204, 3.57, -3.2]))); if (![2, 6].includes(i % 7)) b.add(lacquer(), set(piece(bx(0.11, 0.14, 0.55), '#0c0a10', [-2.65 + i * 0.204, 3.7, -3.02]))); }
  for (const [u, v] of [[-2.6, -2.2], [2.6, -2.2], [-1.6, 3.8]]) b.add(lacquer(), set(piece(cy(0.3, 0.18, 2.7, 10), '#18121c', [u, 1.35, v]))), b.add(gilt(), set(piece(sp(0.2), GOLD, [u, 0.15, v])));
}
function bigHarp(b, x, z, h, yaw) {
  const set = (g) => g.applyMatrix4(mtx([x, GROUND, z], [0, yaw, 0]));
  const top = [[-2.6, h - 1.4, 0], [-1.4, h + 0.1, 0], [0.2, h - 1.1, 0], [1.6, h - 0.9, 0], [2.8, h, 0]];
  b.add(gilt(), set(piece(cy(0.26, 0.34, h, 16), GOLD, [2.9, h / 2, 0])), set(piece(tube(top, 0.3, 40, 10), GOLD, [0, 0, 0])), set(piece(tube([[2.9, 0.4, 0], [1, 1.6, 0], [-1.4, h * 0.52, 0], [-2.6, h - 1.4, 0]], 0.42, 40, 10), '#d89a40', [0, 0, 0])),
    set(piece(sp(0.55, 18, 12), GOLD, [2.9, h + 0.35, 0])), set(piece(cy(0.9, 1.1, 0.5, 24), BRASS, [2.6, 0.25, 0])));
  const curve = new THREE.CatmullRomCurve3(top.map((p) => new THREE.Vector3(...p)));
  for (let i = 1; i < 22; i++) {
    const p = curve.getPoint(i / 22), u = p.x, y0 = u < -1.4 ? mix(h - 1.4, h * 0.52, (u + 2.6) / 1.2) : u < 1 ? mix(h * 0.52, 1.6, (u + 1.4) / 2.4) : mix(1.6, 0.4, (u - 1) / 1.9);
    b.add(glow('str', '#ffd988', 0.9), set(at(cy(0.022, 0.022, Math.max(0.1, p.y - y0), 5), [u, (p.y + y0) / 2, 0])));
  }
  for (let i = 0; i < 9; i++) b.add(gilt(), set(piece(tor(0.3, 0.07, 6, 16), BRASS, [2.9, 1.5 + i * h / 10, 0], [Math.PI / 2, 0, 0])));
}
// 金管。朝顔の開いた大きなラッパ
const bellGeo = (r0, r1, h) => { const pts = []; for (let i = 0; i <= 14; i++) { const q = i / 14; pts.push(new THREE.Vector2(r0 + (r1 - r0) * q ** 3.4, q * h)); } return new THREE.LatheGeometry(pts, 28); };
function horn(b, x, z, h, rBell, lean, yaw) {
  const set = (g) => g.applyMatrix4(mtx([x, GROUND, z], [0, yaw, 0]));
  const tip = [Math.sin(lean) * 2.6, h - 2.4 + Math.cos(lean) * 0, 0];
  b.add(gilt(), set(piece(tube([[0, 0, 0], [0, h * 0.4, 0.2], [0.1, h * 0.7, 0], [tip[0] * 0.3, h - 2.4, 0]], 0.38, 30, 10), BRASS, [0, 0, 0])));
  const bell = bellGeo(0.38, rBell, 2.6); at(bell, [tip[0] * 0.3, h - 2.4, 0], [0, 0, -lean]);
  b.add(mk('bell', () => phys({ vertexColors: true, metalness: 0.95, roughness: 0.22, side: THREE.DoubleSide })), set(paint(bell, '#eab44c')));
  const rim = tor(rBell, 0.1, 8, 40); rim.rotateX(Math.PI / 2); at(rim, [0, 2.6, 0]); at(rim, [tip[0] * 0.3, h - 2.4, 0], [0, 0, -lean]);
  b.add(gilt(), set(paint(rim, '#ffdc8a')));
  for (let i = 0; i < 3; i++) b.add(gilt(), set(piece(cy(0.2, 0.2, 1.6, 12), GOLD, [0.55 + i * 0.45, h * 0.38, 0.2])), set(piece(cy(0.26, 0.26, 0.2, 12), '#f6eeda', [0.55 + i * 0.45, h * 0.38 + 0.95, 0.2])));
  b.add(gilt(), set(piece(tor(1.5, 0.17, 8, 40), BRASS, [0.7, h * 0.33, 0])));
}
function kettle(b, x, z, h, r) {
  b.add(gilt(), piece(new THREE.SphereGeometry(r, 28, 14, 0, TAU, Math.PI / 2, Math.PI / 2), '#c8742e', [x, GROUND + h, z], [0, 0, 0], [1, 0.95, 1]),
    piece(tor(r, 0.11, 8, 48), GOLD, [x, GROUND + h, z], [Math.PI / 2, 0, 0]));
  b.add(mk('head', () => phys({ map: P.drum(), roughness: 0.6, emissive: lin('#806040'), emissiveIntensity: 0.25 })), at(new THREE.CircleGeometry(r - 0.02, 40), [x, GROUND + h + 0.02, z], [-Math.PI / 2, 0, 0]));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(gilt(), piece(cy(0.05, 0.05, 0.5, 6), GOLD, [x + Math.cos(a) * r, GROUND + h - 0.18, z + Math.sin(a) * r]), piece(sp(0.1), GOLD, [x + Math.cos(a) * r, GROUND + h + 0.1, z + Math.sin(a) * r])); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; b.add(gilt(), piece(cy(0.08, 0.14, h - r * 0.6, 8), BRASS, [x + Math.cos(a) * r * 0.55, GROUND + (h - r * 0.6) / 2, z + Math.sin(a) * r * 0.55])); }
}
function sideDrum(b, x, y, z, r, h, c) {
  b.add(lacquer(), piece(cy(r, r, h, 32), c, [x, y + h / 2, z]));
  b.add(std(), piece(cy(r * 0.97, r * 0.97, 0.05, 32), '#f2e6c8', [x, y + h + 0.01, z]));
  for (const yy of [y + 0.06, y + h - 0.04]) b.add(gilt(), piece(tor(r, 0.07, 6, 40), GOLD, [x, yy, z], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, d = (i & 1 ? 1 : -1) * 0.22; b.add(gilt(), piece(bx(0.045, h * 1.05, 0.045), '#ffe0a0', [x + Math.cos(a) * (r + 0.02), y + h / 2, z + Math.sin(a) * (r + 0.02)], [Math.cos(a) * 0 + d * Math.sin(a), 0, -d * Math.cos(a)])); }
}
function cymbal(b, x, z, h) {
  b.add(gilt(), piece(cy(0.06, 0.06, h, 8), '#cfd6dc', [x, GROUND + h / 2, z]), piece(new THREE.ConeGeometry(1.25, 0.28, 36, 1, true), '#f2c55e', [x, GROUND + h, z], [0.18, 0, 0.12]), piece(sp(0.16), GOLD, [x, GROUND + h + 0.2, z]));
}
// 眠る猫。ハープの上
function cat(b, x, y, z) {
  const c = '#3a3440';
  b.add(std(), piece(sp(0.42, 16, 12), c, [x, y + 0.26, z], [0, 0.8, 0], [1.4, 0.75, 1]), piece(sp(0.26, 14, 10), c, [x + 0.42, y + 0.34, z - 0.28]),
    piece(new THREE.ConeGeometry(0.09, 0.2, 8), c, [x + 0.33, y + 0.62, z - 0.25], [0, 0, 0.3]), piece(new THREE.ConeGeometry(0.09, 0.2, 8), c, [x + 0.55, y + 0.6, z - 0.34], [0, 0, -0.3]),
    piece(tube([[-0.4, 0.2, 0.2], [-0.5, 0.15, 0.55], [-0.1, 0.1, 0.7], [0.3, 0.12, 0.45]], 0.09, 14, 6), c, [x, y, z]), piece(sp(0.1), '#f4ead8', [x + 0.55, y + 0.28, z - 0.08]));
}
// 小さなねずみ。指揮者と三角打ち
function mouse(b, x, y, z, coat, s = 1) {
  const g = (gg, c, p, r, sc) => piece(gg, c, [x + p[0] * s, y + p[1] * s, z + p[2] * s], r, sc ? sc.map((v) => v * s) : s);
  b.add(std(), g(new THREE.ConeGeometry(0.28, 0.6, 14), coat, [0, 0.3, 0]), g(sp(0.2, 14, 10), '#bfb3a8', [0, 0.74, 0]), g(sp(0.11), '#e7a9a0', [-0.17, 0.92, 0], [0, 0, 0], [1, 1, 0.4]), g(sp(0.11), '#e7a9a0', [0.17, 0.92, 0], [0, 0, 0], [1, 1, 0.4]),
    g(sp(0.035), '#20161a', [0.06, 0.78, 0.18]), g(sp(0.035), '#20161a', [0.18, 0.76, 0.07]), g(sp(0.05), '#e08890', [0.14, 0.7, 0.19]), g(tube([[0, 0.08, -0.2], [-0.35, 0.03, -0.35], [-0.5, 0.2, -0.1]], 0.025, 10, 4), '#e7a9a0', [0, 0, 0]));
}

export default {
  ground: GROUND,
  dust: [0.12, 0.05, '#ffdf9a'],
  floor: { parlor: ['#ffffff', '#e4ecff'], fair: ['#ffffff', '#f6ece0'], tower: ['#ffffff', '#e8e0f4'], main: ['#ffffff', '#efe6da'], court: ['#ffffff', '#f2e8dc'], staff: ['#ffffff', '#ffffff'], table: ['#ffffff', '#ffffff'], floor: ['#ffffff', '#efe2d6'], harp: ['#ffffff', '#ffffff'], brass: ['#ffffff', '#ffffff'], xylo: ['#ffffff', '#ffffff'], station: ['#ffffff', '#f4ead8'] },
  rail: { color: '#e8b452', roughness: 0.18, metalness: 1 },
  trim: { color: '#ffcf70', roughness: 0.2, metalness: 1, emissive: new THREE.Color('#5a3c08') },
  skirt: (w) => (w.cell.mat === 'table' ? 0.6 : 1.0),
  thick: 0.3,
  mat(name) { return (MATS[name] || MATS.main)(); },
  side(name) {
    const c = { parlor: '#1c2c54', fair: '#7a1024', tower: '#14101c', table: '#1a141e', floor: '#4a2210', court: '#6a2c14', station: '#8a1c24', harp: '#2e140c', brass: '#9a6420', xylo: '#4a2412', staff: '#1c2c68' }[name] || '#3a2014';
    return mk('side' + name, () => phys({ color: c, roughness: 0.2, clearcoat: 1, metalness: name === 'brass' ? 0.8 : 0.1, side: THREE.DoubleSide }));
  },
  jelly({ w, h, d }) {
    const g = new THREE.Group(), b = bins();
    b.add(lacquer(), piece(bx(w, h, d), '#3a1420', [0, 0, 0]));
    for (let i = 0; i < 9; i++) b.add(glow('jel', '#ffe08a', 1.6), at(bx(w * 0.96, 0.04, 0.05), [0, h / 2 + 0.03, -d / 2 + d * (i + 0.5) / 9]));
    for (const s of [-1, 1]) b.add(gilt(), piece(bx(0.1, 0.12, d), GOLD, [s * (w / 2 - 0.05), h / 2 + 0.03, 0]));
    b.flush(g); return g;
  },
  mover(m, { anim }) {
    if (m.skin === 'note') { const o = bumpNote(m); anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.3 : 0; o.position.set(m.px, m.py + Math.abs(Math.sin(t * 3 + m.x)) * 0.04, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); }); return o; }
    if (m.skin === 'metronome') { const { o, arm } = metronome(m); anim.push((t) => { o.position.set(m.px, m.py, m.pz); arm.rotation.z = Math.sin(t * TAU * 1.5) * 0.45; }); return o; }
    if (m.skin === 'baton') { const { o, hub } = baton(m), g = new THREE.Group(); o.position.set(m.x, m.y + 0.3, m.z); hub.position.set(m.x, m.y + 0.3, m.z); g.add(o, hub); anim.push(() => { o.rotation.y = m.yaw; }); return g; }
    if (m.skin === 'bassdrum') return bassDrum(m, anim);
    if (m.skin === 'seri') return seri(m, anim);
    return null;
  },
  check(c, i, { anim }) {
    const g = new THREE.Group(), b = bins(), lamp = new THREE.MeshStandardMaterial({ color: '#3a2a10', emissive: lin('#ffd27a'), emissiveIntensity: 0.3 });
    const corners = [[0.14, 0.14], [c.w - 0.14, c.d - 0.14], [c.w - 0.14, 0.14], [0.14, c.d - 0.14]];
    for (const [a, d] of corners) {
      b.add(gilt(), piece(cy(0.04, 0.06, 0.2, 8), BRASS, [c.x + a, c.h + 0.1, c.z + d]));
      b.add(lamp, at(sp(0.09, 10, 8), [c.x + a, c.h + 0.24, c.z + d]));
    }
    b.flush(g);
    anim.push((t, w) => { lamp.emissiveIntensity = w.checkIndex >= i ? 3 : 0.35 + 0.25 * Math.sin(t * 3 + i); });
    return g;
  },
  goal(G, { anim }) {
    const g = new THREE.Group(), b = bins(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    b.add(mk('velvet', () => phys({ color: '#8a1220', roughness: 0.85, sheen: 1, sheenColor: lin('#ff7a80') })), at(new THREE.CircleGeometry(0.98, 48), [cx, G.h + 0.012, cz], [-Math.PI / 2, 0, 0]));
    b.add(gilt(), piece(tor(0.98, 0.05, 3, 40), GOLD, [cx, G.h + 0.02, cz], [Math.PI / 2, 0, 0]), piece(tor(0.62, 0.025, 3, 40), GOLD, [cx, G.h + 0.02, cz], [Math.PI / 2, 0, 0]));
    // 譜面台と、ようじの指揮棒を持つねずみ
    b.add(gilt(), piece(cy(0.035, 0.035, 0.7, 8), GOLD, [cx - 1.25, G.h + 0.35, cz + 0.2]), piece(bx(0.06, 0.45, 0.7), BRASS, [cx - 1.25, G.h + 0.85, cz + 0.2], [0, 0.6, 0.3]));
    b.add(std(), piece(bx(0.02, 0.34, 0.54), IVORY, [cx - 1.19, G.h + 0.88, cz + 0.24], [0, 0.6, 0.3]));
    b.add(surf('pod', P.walnut, {})(), piece(cy(0.42, 0.5, 0.25, 24), '#ffffff', [cx - 0.95, G.h + 0.125, cz - 0.85]));
    mouse(b, cx - 0.95, G.h + 0.25, cz - 0.85, '#1c1620', 0.95);
    b.flush(g);
    const hand = new THREE.Mesh(cy(0.012, 0.022, 0.55, 6), glow('tooth', '#ffe8b0', 1.4)); hand.position.set(cx - 0.68, G.h + 0.85, cz - 0.7); g.add(hand);
    anim.push((t, w) => { hand.rotation.z = -0.7 + Math.sin(t * (w.done ? 9 : 2)) * (w.done ? 0.8 : 0.15); });
    return g;
  },
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#080a22'); q.addColorStop(0.45, '#1b1740'); q.addColorStop(0.75, '#3a2150'); q.addColorStop(1, '#5a2a44'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H * 0.8; g.globalAlpha = 0.25 + r() * 0.5; if (i % 14 === 0) noteShape(g, x, y, H / 120, '#ffe6b0'); else { g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(x, y, r() * H / 420, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
    // 天井桟敷の灯り
    for (let k = 0; k < 3; k++) for (let i = 0; i < 40; i++) { const x = (i + 0.5 * k) / 40 * W, y = H * (0.66 + k * 0.1) + Math.sin(i * 0.45) * H * 0.015; const s = g.createRadialGradient(x, y, 0, x, y, H / 45); s.addColorStop(0, 'rgba(255,200,120,.55)'); s.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = s; g.fillRect(x - H / 45, y - H / 45, H / 22, H / 22); }
  },
  build({ group, anim, lv, x0, x1, z0, z1 }) {
    show.add = 0; show.finale = 0;
    const b = bins(), r = rng(7);
    // 舞台の床。板張りに、大きな五線がうねる
    const ground = floorTex();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR.size, FLOOR.size), phys({ map: ground, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.35, emissiveMap: ground, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.2 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(FLOOR.x0 + FLOOR.size / 2, GROUND, FLOOR.z0 + FLOOR.size / 2); floor.receiveShadow = true; group.add(floor);
    wings(group); coil(group, anim);
    const ways = [[[-14, 16], [0, 22], [12, 24], [20, 33], [34, 44], [52, 50]], [[6, -12], [20, -2], [32, 4], [42, 14], [56, 18], [66, 30]]];
    for (const way of ways) {
      const c = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, GROUND + 0.02, z)));
      for (let k = -2; k <= 2; k++) {
        const pts = c.getPoints(80).map((p, i) => { const d = c.getTangent(i / 80); return [p.x - d.z * k * 0.55, p.y, p.z + d.x * k * 0.55]; });
        b.add(glow('lines', '#c79a4a', 0.5), tube(pts, 0.05, 120, 4).toNonIndexed());
      }
    }
    // 床に寝ている巨大な音符
    const notes = [];
    for (let i = 0; i < 110; i++) {
      const way = ways[i & 1], c = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z))), p = c.getPoint((i >> 1) / 55);
      notes.push({ p: [p.x + (r() - 0.5) * 3, GROUND + 0.16, p.z + (r() - 0.5) * 3], r: [-Math.PI / 2, 0, r() * TAU], s: 1 + r() * 0.7, c: [GOLD, '#e0685a', '#6aa8d8', '#e8ddc0'][i % 4] });
    }
    const floorNotes = many(noteGeo(), mk('floornote', () => phys({ roughness: 0.25, metalness: 0.5, clearcoat: 1 })), notes.filter((_, i) => i % 3 === 0)); floorNotes.castShadow = false; group.add(floorNotes);
    // 道を支える台。黒塗りの太い柱に真鍮の帯、角にはオルガンの管を束ねる
    const pipes = [], rings = [];
    const stand = (x, z, top, rr) => { pipes.push({ p: [x, (top + GROUND) / 2, z], s: [rr, top - GROUND, rr] }); rings.push({ p: [x, top - 0.08, z], r: [Math.PI / 2, 0, 0], s: rr * 1.15 }, { p: [x, GROUND + 0.15, z], r: [Math.PI / 2, 0, 0], s: rr * 1.35 }); };
    const column = (x, z, top, rr) => {
      const h = top - GROUND;
      b.add(lacquer(), piece(cy(rr, rr * 1.08, h, 20), '#3a1a22', [x, GROUND + h / 2, z]));
      for (const [y, k] of [[top - 0.14, 1.12], [top - 0.5, 1.05], [GROUND + 0.2, 1.3], [GROUND + h * 0.52, 1.07]]) b.add(gilt(), piece(tor(rr * k, 0.09, 4, 20), GOLD, [x, y, z], [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(gilt(), piece(bx(0.07, h * 0.36, 0.07), '#c99a48', [x + Math.cos(a) * rr * 1.02, GROUND + h * 0.26, z + Math.sin(a) * rr * 1.02])); }
    };
    for (const [x, z, w, d, h] of [[0, 0, 4, 4, 12], [12, 0, 4, 4, 9.96], [11, 12, 4, 3, 6.7], [22, 11, 4, 4, 6.2], [31, 19, 6, 5, 2.38], [31, 24, 6, 7, 5.6], [43, 35, 6, 6, 4.18], [47, 31, 6, 6, 7.18]]) {
      column(x + w / 2, z + d / 2, h - 0.95, Math.min(w, d) * 0.28);
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const cx = x + 0.35 + u * (w - 0.7), cz = z + 0.35 + v * (d - 0.7), ix = u ? -0.42 : 0.42, iz = v ? -0.42 : 0.42;
        stand(cx, cz, h - 0.95, 0.24); stand(cx + ix, cz, h - 1.35, 0.17); stand(cx, cz + iz, h - 1.7, 0.17);
      }
    }
    for (let i = 1; i < 8; i += 2) for (const x of [12.5, 14.5]) stand(x, 4.5 + i, 9.56 - 0.4 * i - 0.55, 0.26);
    for (const [x, y, z] of [[6, 11.3, 2], [9, 10.3, 2], [16, 6.3, 13.2], [20.5, 6, 13.2], [24.3, 5.7, 15.6], [30, 2.1, 21.2], [34, 5.0, 33], [36, 4.5, 36.4], [40, 4.05, 38]]) stand(x, z, y - 0.4, 0.3);
    group.add(many(cy(1, 1, 1, 10), mk('pipe', () => phys({ color: '#d8a44c', metalness: 0.95, roughness: 0.24, envMapIntensity: 1.2 })), pipes));
    const ringMesh = many(tor(1, 0.14, 3, 10), mk('cap', () => phys({ color: '#ffdf96', metalness: 1, roughness: 0.2 })), rings); ringMesh.castShadow = false; group.add(ringMesh);
    // 楽団の譜面台。紙の灯りが点々と続く
    const sheet = new THREE.MeshStandardMaterial({ color: '#f4e8c8', emissive: lin('#ffd890'), emissiveIntensity: 0.45 });
    const stands = [];
    for (const [cx, cz, n, dx, dz] of [[1, 8.5, 6, 1.15, -0.55], [-1.5, 11.5, 6, 1.3, -0.5], [13.5, -3.5, 6, 1.5, 0.3], [20, 18.5, 5, -0.4, 1.5], [24, 31, 5, 1.2, 0.9], [44, 12, 5, 0.6, 1.4]]) for (let i = 0; i < n; i++) stands.push([cx + dx * i + (r() - 0.5) * 0.3, cz + dz * i + (r() - 0.5) * 0.3]);
    for (const [x, z] of stands) b.add(gilt(), piece(cy(0.04, 0.04, 1.5, 6), '#c0c8d4', [x, GROUND + 0.75, z]), piece(cy(0.28, 0.34, 0.08, 8), '#c0c8d4', [x, GROUND + 0.04, z]), piece(bx(0.95, 0.62, 0.05), BRASS, [x, GROUND + 1.72, z], [-0.45, Math.PI / 4, 0]));
    group.add(many(bx(0.82, 0.5, 0.02), sheet, stands.map(([x, z]) => ({ p: [x + 0.04, GROUND + 1.74, z + 0.04], r: [-0.45, Math.PI / 4, 0], s: 1 }))));
    // 床に落ちる照明の輪
    const pool = once('pool', () => canvasTex(256, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(0.7, '#888'); q.addColorStop(0.78, '#bbb'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
    for (const [zone, x, z, q, c] of [['first', 2, 2, 10, '#ffdfa0'], ['staff', 2, 11, 9, '#ffb060'], ['staff', 14, -3, 10, '#80a0ff'], ['piano', 6, 14, 14, '#90b0ff'], ['strings', 19, 8, 11, '#ff9060'], ['brass', 27, 18, 15, '#ffc050'], ['drum', 40, 20, 12, '#ff6060'], ['hall', 30, 30, 11, '#70a0ff'], ['wood', 33, 39, 12, '#80ffb0'], ['podium', 46, 40, 14, '#ffd080'], ['podium', 54, 30, 16, '#ffe8b0']]) {
      const m = new THREE.MeshBasicMaterial({ color: c, map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.1 });
      const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(q, q), m)); o.rotation.x = -Math.PI / 2; o.position.set(x, GROUND + 0.05, z); group.add(o);
      anim.push(() => { m.opacity = 0.07 + lit[zone] * 0.4 + Math.min(1, show.finale) * 0.12; });
    }

    // グランドピアノは鍵盤の階段の左、ハープは弦の橋の奥、金管は渦の奥。合奏では指揮台の舞台へ集まる
    const band = [];
    const inst = (px, pz, a, r, size, make) => {
      const q = bins(), g = new THREE.Group(); make(q); q.flush(g);
      for (const o of g.children) o.geometry.translate(-px, -GROUND, -pz);
      g.position.set(px, GROUND, pz); group.add(g); band.push({ g, home: [px, pz], seat: seatAt(a, r), size });
    };
    inst(4.2, 12.6, -0.95, 11, 0.62, (q) => grandPiano(q, 4.2, 12.6, 1.25, 0.55));
    inst(18.2, 6.4, 0.9, 10.5, 0.58, (q) => { bigHarp(q, 18.2, 6.4, 11.4, -Math.PI / 4); cat(q, 18.6 + 1.9 * 0.7, GROUND + 11.4 + 0.75, 6.4 + 1.9 * 0.7); });
    for (const [x, z, h, rb, lean, yaw, a, r] of [[22.5, 25.5, 4.6, 1.5, 0.15, -0.8, -1.75, 10], [29.5, 9.5, 7.5, 2.1, 0.5, -0.7, -0.32, 12.5], [37, 10, 6.5, 1.7, 0.4, -0.9, 0.32, 12.5], [20, 23, 4.2, 1.5, -0.45, -0.6, 1.75, 10]]) inst(x, z, a, r, 0.62, (q) => horn(q, x, z, h, rb, lean, yaw));
    // 太鼓の間のまわり
    for (const [x, z, h, rr, a, r] of [[39.6, 17.4, 4.2, 2.1, -0.05, 9.5], [41.6, 22.4, 3, 1.6, -0.6, 8.5], [26.5, 26.5, 3.4, 1.7, 0.55, 8.5]]) inst(x, z, a, r, 0.8, (q) => kettle(q, x, z, h, rr));
    inst(36.5, 15, -1.45, 9.5, 0.75, (q) => { sideDrum(q, 36.5, GROUND, 15, 1.7, 2.6, '#1f4a8a'); sideDrum(q, 36.5, GROUND + 2.6, 15, 1.1, 1.2, RED); });
    for (const [x, z, h, a, r] of [[33.5, 17.2, 6.4, 1.3, 8], [40.5, 26, 5.6, -1.2, 7.5], [24.5, 24.5, 3.6, 0.15, 13.5]]) inst(x, z, a, r, 0.6, (q) => cymbal(q, x, z, h));
    // 木琴の坂の脇の太鼓
    for (const [x, z, rr, hh, c, a, r] of [[30, 34, 1.4, 2.4, RED, 1.45, 9], [28.5, 37.5, 1, 1.6, '#2a7a5a', -2, 8], [42, 31.5, 1.2, 3.4, '#1f4a8a', 2.05, 8], [40, 30, 0.85, 2.2, '#7a3a8a', 0.28, 8]]) inst(x, z, a, r, 0.85, (q) => sideDrum(q, x, GROUND, z, rr, hh, c));
    const hall = new THREE.Group(); hall.position.set(HALL.x, 0, HALL.z); hall.visible = false; group.add(hall);
    const stars = { ball: new THREE.Vector3(), t: 0 };
    let gathered = false;
    anim.push((t, w) => {
      const on = show.finale > 0;
      if (on !== gathered) {
        gathered = on; hall.visible = on;
        for (const m of band) { (on ? hall : group).add(m.g); m.g.position.set(on ? m.seat[0] : m.home[0], on ? HALL.y : GROUND, on ? m.seat[1] : m.home[1]); m.g.scale.setScalar(on ? m.size : 1); m.g.rotation.set(0, 0, 0); }
      }
      if (!on) return;
      hall.rotation.y = -w.yaw; stars.t = t; stars.ball.set(w.ball.x - HALL.x, w.ball.y, w.ball.z - HALL.z).applyAxisAngle(UP, w.yaw);
      band.forEach((m, i) => { const q = Math.sin(t * 7.5 + i * 1.7), k = Math.abs(q) * 0.14; m.g.scale.set(m.size * (1 - k * 0.5), m.size * (1 + k), m.size * (1 - k * 0.5)); m.g.rotation.z = Math.sin(t * 3.75 + i) * 0.09; m.g.position.y = HALL.y + Math.max(0, q) * 0.5; });
    });
    theatre(hall, anim, stars);
    // 舞台裏の大きなメトロノーム
    b.add(surf('metroB', P.walnut, {})(), piece(cy(0.35, 2.1, 8.4, 4), '#ffffff', [26, GROUND + 4.2, 34], [0, Math.PI / 4, 0]));
    b.add(gilt(), piece(sp(0.45), GOLD, [26, GROUND + 8.7, 34]), piece(bx(3.2, 0.3, 3.2), BRASS, [26, GROUND + 0.15, 34]));
    const big = new THREE.Group(), ba = bins(); ba.add(gilt(), piece(bx(0.14, 6.4, 0.08), '#e8eef2', [0, 3.2, 0]), piece(bx(0.7, 0.55, 0.25), GOLD, [0, 4.6, 0])); ba.flush(big);
    big.position.set(26.7, GROUND + 1.4, 34.7); big.rotation.y = Math.PI / 4; group.add(big); anim.push((t) => { big.rotation.z = Math.sin(t * Math.PI * 1.5) * 0.42 * (0.3 + lit.wood * 0.7); });
    // 音叉の列
    for (const [x, z, h] of [[29.8, 25, 8.4], [29.6, 27, 9.2], [29.4, 29, 10], [38.2, 23.6, 5.4], [38.6, 29.6, 4.8]]) {
      const u = 0.36;
      b.add(gilt(), piece(cy(0.12, 0.12, h - 2.4, 10), '#ffffff', [x, GROUND + (h - 2.4) / 2, z]), piece(tor(u, 0.12, 8, 20, Math.PI), '#ffffff', [x, GROUND + h - 2.4 + u, z], [0, -Math.PI / 4, Math.PI]));
      for (const s of [-1, 1]) b.add(gilt(), piece(cy(0.12, 0.12, 2.4, 10), '#ffffff', [x + s * u * 0.707, GROUND + h - 1.2 + u, z - s * u * 0.707]));
      b.add(surf('pod', P.walnut, {})(), piece(bx(1.2, 0.5, 1.2), '#ffffff', [x, GROUND + 0.25, z], [0, 0.4, 0]));
    }
    // 指揮台の奥のパイプオルガン
    for (let i = -10; i <= 10; i++) {
      const x = 54 + i * 0.5, z = 21 - i * 0.5, h = 7.5 + 3.5 * Math.abs(Math.cos(i * 0.42)) - Math.abs(i) * 0.12;
      b.add(organ(), piece(cy(0.27, 0.27, h, 12), i % 2 ? '#ffca60' : '#f4f6ff', [x, GROUND + h / 2 + 1, z]), piece(new THREE.ConeGeometry(0.29, 0.6, 12), i % 2 ? '#ffca60' : '#f4f6ff', [x, GROUND + 1 - 0.3, z], [Math.PI, 0, 0]), piece(tor(0.29, 0.05, 5, 16), '#ffe4a0', [x, GROUND + h + 1, z], [Math.PI / 2, 0, 0]));
      b.add(lacquer(), piece(bx(0.12, 0.45, 0.3), '#14101a', [x + 0.2, GROUND + 3.4, z + 0.2], [0, Math.PI / 4, 0]));
    }
    b.add(lacquer(), piece(bx(15.6, 2, 1.4), '#4a1c10', [54.2, GROUND + 0.5, 21.2], [0, Math.PI / 4, 0]));
    // 客席。段々の赤い椅子と、合奏を聴くねずみたち
    const seats = [], backs = [], heads = [], ears = [], lamps = [];
    const house = (cx, cz, dx, dz, rows, cols) => {
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const u = (i - (cols - 1) / 2) * 0.95, x = cx + dz * u + dx * j * 1.3, z = cz - dx * u + dz * j * 1.3, y = GROUND + 0.5 + j * 0.55, yaw = Math.atan2(-dx, -dz);
        seats.push({ p: [x, y, z], r: [0, yaw, 0], s: 1 }); backs.push({ p: [x + dx * 0.34, y + 0.45, z + dz * 0.34], r: [0, yaw, 0], s: 1 });
        if (r() < 0.82) { const c = ['#c9bcae', '#8d7c74', '#e8ddd0', '#6a5a58'][Math.floor(r() * 4)]; heads.push({ p: [x, y + 0.56, z], s: 1, c }); for (const s of [-1, 1]) ears.push({ p: [x + dz * 0.17 * s, y + 0.77, z - dx * 0.17 * s], s: 1, c }); }
        if (i % 4 === 0) lamps.push({ p: [x + dx * 0.55, y + 0.9, z + dz * 0.55], s: 1 });
      }
    };
    house(56.5, 33, 1, 0, 5, 11); house(50, 45.5, 0, 1, 3, 9); house(39.5, 19.5 + 26, 0, 1, 3, 8);
    group.add(many(bx(0.8, 1.0, 0.7), mk('seat', () => phys({ color: '#8a1622', roughness: 0.8, sheen: 1, sheenColor: lin('#ff8a8a') })), seats.map((q) => ({ ...q, p: [q.p[0], q.p[1] - 0.5, q.p[2]] }))));
    group.add(many(bx(0.82, 0.8, 0.16), M.seat, backs));
    const fur = mk('fur', () => phys({ roughness: 0.9 }));
    for (const o of [many(sp(0.24, 8, 6), fur, heads), many(sp(0.1, 6, 4), fur, ears)]) { o.castShadow = false; group.add(o); }
    const house_lamp = new THREE.MeshStandardMaterial({ color: '#3a2a14', emissive: lin('#ffcf80'), emissiveIntensity: 0.1 });
    group.add(many(sp(0.15, 8, 6), house_lamp, lamps));
    // 三角打ちは眠りこけていて、合奏のあとで一度だけ鳴らす
    mouse(b, 52.3, 7.18, 35.8, '#2a4a7a', 0.95);
    b.add(gilt(), piece(tube([[0, 0, 0], [0.34, 0.55, 0], [0.68, 0, 0], [0.12, 0, 0]], 0.028, 30, 6), '#e8eef4', [51.55, 7.55, 36.1]));
    const zs = []; for (let i = 0; i < 3; i++) { const z = new THREE.Mesh(noteGeo(), mk('zz', () => new THREE.MeshBasicMaterial({ color: '#bcd0ff' }))); z.scale.setScalar(0.28); group.add(z); zs.push(z); }
    anim.push((t) => zs.forEach((z, i) => { const q = (t * 0.35 + i / 3) % 1; z.visible = show.finale < 0.5; z.position.set(52.4 + q * 0.7, 8.4 + q * 1.1, 35.8); }));
    // 幕。最初の一音が転がり出すと左右に開く
    const cloth = mk('curtain', () => phys({ color: '#8c1224', roughness: 0.75, sheen: 1, sheenColor: lin('#ff6a70'), side: THREE.DoubleSide }));
    const halves = [-1, 1].map((s) => {
      const g = new THREE.PlaneGeometry(13, 24, 90, 2), A = g.attributes.position;
      for (let i = 0; i < A.count; i++) A.setZ(i, Math.sin(A.getX(i) * 4.4) * 0.34 + Math.sin(A.getX(i) * 11) * 0.06);
      g.computeVertexNormals();
      const o = new THREE.Mesh(g, cloth); o.rotation.y = Math.PI / 4; o.userData.s = s; group.add(o); return o;
    });
    anim.push(() => { for (const o of halves) { const s = o.userData.s, open = 6.5 + show.curtain * 6.8; o.position.set(-5 + 0.707 * s * open, 9, -5 - 0.707 * s * open); o.scale.x = 1 - show.curtain * 0.45; } });
    b.add(gilt(), piece(cy(0.22, 0.22, 34, 10), GOLD, [-5.2, 20.6, -5.2], [Math.PI / 2, 0, Math.PI / 4]));

    b.flush(group);

    // 照明。楽器が目を覚ますたびに、上から光の柱が降りる
    const beamGeo = new THREE.CylinderGeometry(0.35, 2.6, 12, 24, 1, true);
    const beam = (zone, x, y, z, c) => {
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: lin(c) }, k: { value: 0 } },
        vertexShader: 'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
        fragmentShader: 'varying vec2 q;varying vec3 n,e;uniform vec3 c;uniform float k;void main(){float a=pow(abs(dot(normalize(n),normalize(e))),2.)*k*(.08+.2*q.y)*smoothstep(0.,.25,q.y);gl_FragColor=vec4(c*a,a);}' });
      const o = fx(new THREE.Mesh(beamGeo, m)); o.position.set(x, y + 6, z); o.rotation.z = 0.12; o.rotation.x = -0.12; group.add(o);
      anim.push((t) => { m.uniforms.k.value = lit[zone] * (0.85 + 0.15 * Math.sin(t * 2.3 + x)); o.visible = m.uniforms.k.value > 0.02; });
    };
    beam('staff', 8, 8, 4.5, '#fff0c0'); beam('piano', 5, 3, 13, '#cfe0ff'); beam('strings', 18.5, 4, 8, '#ffd0a0'); beam('brass', 29.5, 5, 10, '#ffcc66'); beam('brass', 27.6, 1, 18, '#ffe090');
    beam('drum', 39.6, 2, 17.4, '#ff9a80'); beam('hall', 30, 4, 27, '#b0d0ff'); beam('wood', 26, 4, 34, '#c0ffb0'); beam('podium', 46, 6, 26, '#ffe8b0'); beam('podium', 50, 6, 33, '#fff4d8'); beam('first', 2, 12, 2, '#fff4d8');
    // 目覚めた楽器から、音符が舞い上がる
    const homes = { staff: [8, 10, 3], piano: [4.5, 5, 12], strings: [18.5, 9, 7], brass: [28.5, 6, 14], drum: [39.6, 3, 18], hall: [31, 8, 27], wood: [27, 8, 34], podium: [48, 8, 27] };
    const keys = Object.keys(homes), per = 7;
    const rise = many(noteGeo(), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ffffff', emissiveIntensity: 1.1 }), keys.flatMap((k, i) => Array.from({ length: per }, (_, j) => ({ p: [0, -9, 0], s: 0, c: ['#ffd36a', '#ff8a70', '#8ac8ff', '#b8f090'][(i + j) % 4] }))));
    rise.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor;'); };
    rise.material.vertexColors = true; rise.frustumCulled = false; rise.castShadow = false; group.add(rise);
    anim.push((t) => {
      keys.forEach((k, i) => { const h = homes[k]; for (let j = 0; j < per; j++) { const q = (t * 0.16 + j / per + i * 0.13) % 1, a = j * 2.4 + t * 0.4, s = lit[k] * Math.sin(q * Math.PI) * 1.25; rise.setMatrixAt(i * per + j, mtx([h[0] + Math.cos(a) * (1 + q * 2), h[1] + q * 6, h[2] + Math.sin(a) * (1 + q * 2)], [0, Math.PI / 4, Math.sin(t * 2 + j) * 0.3], Math.max(0.001, s))); } });
      rise.instanceMatrix.needsUpdate = true;
    });
    // 鳴った鍵が光る
    const keyLamp = Array.from({ length: 8 }, (_, i) => {
      const m = new THREE.MeshBasicMaterial({ color: ['#ff9a7a', '#ffb870', '#ffe070', '#c8f080', '#80e8c0', '#80c8ff', '#b0a0ff', '#f0a0e0'][i], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(2.96, 0.92), m)); o.rotation.x = -Math.PI / 2; o.position.set(13.5, 9.58 - 0.4 * i, 4.5 + i); group.add(o); return m;
    });
    anim.push((t, w) => keyLamp.forEach((m, i) => { const a = w.t - (w.oto ? w.oto.lit[i] : -9); m.opacity = a >= 0 && a < 1.4 ? 0.85 * Math.exp(-a * 2.6) : 0; }));
    // 客席の上のシャンデリア。合奏で一斉にともる
    const chand = new THREE.MeshStandardMaterial({ color: '#4a3818', emissive: lin('#ffe2a0'), emissiveIntensity: 0.15 });
    const drops = [], hoops = bins();
    for (const [x, y, z, q] of [[47, 11, 24.5, 1.9], [57, 10.5, 27, 1.9], [39, 10.5, 37, 1.7]]) {
      for (const [dy, k] of [[0, 1], [0.7, 0.62], [1.3, 0.3]]) { hoops.add(gilt(), piece(tor(q * k, 0.07, 3, 18), GOLD, [x, y + dy, z], [Math.PI / 2, 0, 0])); for (let i = 0; i < Math.round(14 * k); i++) { const a = i / Math.round(14 * k) * TAU; drops.push({ p: [x + Math.cos(a) * q * k, y + dy + 0.2, z + Math.sin(a) * q * k], s: 1 }, { p: [x + Math.cos(a) * q * k, y + dy - 0.28, z + Math.sin(a) * q * k], s: 0.6 }); } }
      hoops.add(gilt(), piece(cy(0.05, 0.05, 9, 5), GOLD, [x, y + 5.5, z]));
    }
    hoops.flush(group, false); const dm = many(new THREE.OctahedronGeometry(0.17), chand, drops); dm.castShadow = false; group.add(dm);
    // 大太鼓の一打: 光の輪が広がり、音符がはじけ、飛ぶ玉は光の尾を引く
    const addMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
    const waves = [0, 1, 2, 3].map(() => { const o = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 3, 32), addMat('#ffdc90', 0))); o.rotation.x = Math.PI / 2; o.position.set(34, 2.5, 21.8); group.add(o); return o; });
    const burst = many(noteGeo(), new THREE.MeshBasicMaterial(), Array.from({ length: 16 }, (_, i) => ({ p: [0, -9, 0], s: 1, c: ['#ffd36a', '#ff8a70', '#8ac8ff', '#b8f090'][i % 4] })));
    fx(burst); burst.frustumCulled = false; group.add(burst);
    const trail = Array.from({ length: 10 }, (_, i) => { const o = fx(new THREE.Mesh(sp(0.26 * (1 - i / 18), 8, 6), addMat('#ffb860', 0.55 * (1 - i / 14)))); o.visible = false; group.add(o); return o; });
    const past = [];
    anim.push((t, w) => {
      const drum = w.movers.find((m) => m.skin === 'bassdrum'), q = drum ? w.t - drum.hit : 9, on = q >= 0.5 && q < 2;
      waves.forEach((o, i) => { const u = q - 0.5 - i * 0.14; o.visible = u > 0 && u < 0.9; if (o.visible) { o.scale.setScalar(1 + u * 6); o.position.y = 2.5 + u * (i + 1) * 0.5; o.material.opacity = 0.9 * (1 - u / 0.9); } });
      burst.visible = on;
      if (on) { const u = q - 0.5; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = 2.2 + (i % 3); burst.setMatrixAt(i, mtx([34 + Math.cos(a) * v * u, 2.8 + (5 + i % 4) * u - 3.2 * u * u, 21.8 + Math.sin(a) * v * u], [0, Math.PI / 4, Math.sin(a * 3 + t * 5) * 0.5], 1.5 * (1 - u / 1.5))); } burst.instanceMatrix.needsUpdate = true; }
      past.unshift([w.ball.x, w.ball.y, w.ball.z]); if (past.length > 30) past.pop();
      const fly = q >= 0.45 && q < 2.1;
      trail.forEach((o, i) => { const p = past[(i + 1) * 2]; o.visible = fly && !!p; if (o.visible) o.position.set(...p); });
    });
    // 合奏: 舞台の上から太い光が指揮台へ集まる
    const spot = new THREE.CylinderGeometry(0.2, 2.2, 22, 20, 1, true);
    for (const [x, z, c] of [[42, 30, '#ffd070'], [52, 26, '#ff9a80'], [58, 36, '#ffe6b0'], [48, 40, '#ffc890']]) {
      const o = fx(new THREE.Mesh(spot, addMat(c, 0))), from = new THREE.Vector3(x + (x - 50) * 1.2, 24, z + (z - 33) * 1.2), to = new THREE.Vector3(50, 7.2, 33);
      o.position.lerpVectors(from, to, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize()); o.material.side = THREE.DoubleSide; group.add(o);
      anim.push((t) => { o.visible = show.finale > 0.05; o.material.opacity = clamp01(show.finale / 1.2) * (0.035 + 0.015 * Math.sin(t * 3 + x)); });
    }
    anim.push(() => { floor.material.emissiveIntensity = 0.2 + show.level * 0.08; if (M.organ) M.organ.emissiveIntensity = 0.3 + clamp01((show.finale - 0.2) / 1.6) * 1.3; });
    // 合奏の紙吹雪
    const bits = many(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), Array.from({ length: 260 }, (_, i) => ({ p: [0, -9, 0], s: 1, c: [GOLD, '#ff6a6a', '#fff4d8', '#7ac0ff', '#ff9ad0'][i % 5] })));
    fx(bits); bits.frustumCulled = false; group.add(bits);
    const seeds = Array.from({ length: 260 }, () => [r(), r(), r(), r()]);
    anim.push((t) => {
      bits.visible = show.finale > 0.01;
      if (!bits.visible) return;
      seeds.forEach(([a, c, d, e], i) => { const q = (show.finale * 0.14 + e) % 1, on = show.finale > e * 2; bits.setMatrixAt(i, mtx([44 + a * 14 + Math.sin(t * 2 + i) * 0.3, 16 - q * 10, 27 + c * 14], [t * 3 + i, t * 2 + d * 6, i], on ? 1 : 0.001)); });
      bits.instanceMatrix.needsUpdate = true;
      house_lamp.emissiveIntensity = 0.1 + clamp01(show.finale / 1.5) * 3.2;
      chand.emissiveIntensity = 0.15 + clamp01(show.finale / 1.2) * 3.5;
    });
    anim.push(() => { if (show.finale <= 0.01) house_lamp.emissiveIntensity = 0.1 + lit.podium * 0.5; M.glowlines.emissiveIntensity = 0.25 + show.level * 0.9 + show.finale * 0.3; M.glowstr.emissiveIntensity = 0.35 + lit.strings * 1.1; });
  },
  // 転がり・目覚め・鍵盤は、曲の側の効果音に渡す
  react(e, { sound }) {
    const skin = { 'oto-roll': ['tick', e.skin], 'oto-wake': ['float', e.skin], 'oto-key': ['ding', 'key'] }[e.type];
    if (skin && !sound.retro) sound.play(skin[0], e.v, skin[1]);
    return !!skin;
  },
  mood(t, w, env) {
    const o = w.oto, dt = env.dt || 1 / 60, k = 1 - Math.exp(-dt * 2.2);
    for (const z of ZONES) lit[z] += ((o && (o.woke.has(z) || w.done) && (z !== 'first' || w.t < 6 || w.done) ? 1 : 0) - lit[z]) * k;
    const n = o ? o.woke.size : 1;
    show.level += (((n - 1) / 8) - show.level) * k;
    show.finale = w.done ? show.finale + dt : 0;
    show.curtain += ((w.t > 0.8 && w.ball.x > 2.6 || (n > 1) ? 1 : 0) - show.curtain) * (1 - Math.exp(-dt * 1.6));
    const day = show.level, fin = clamp01(show.finale / 1.5);
    // 着いた直後は指揮台に寄り、合奏のあいだに引いて劇場全体を見せる。game 側の引きは打ち消す
    if (env.camera && (show.finale > 0 || show.add)) {
      const cam = env.camera, pull = cam.position.length() / (25 * Math.max(1, Math.min(1.45, 0.95 / cam.aspect))), q = clamp01((show.finale - 1.6) / 3.6);
      const zoom = mix(pull, mix(1.15, 2.25, q * q * (3 - 2 * q)), clamp01(show.finale / 0.5));
      const fov = show.finale > 0 ? 2 * Math.atan(Math.tan(Math.PI / 12) * zoom / pull) * 180 / Math.PI : 30;
      if (Math.abs(fov - cam.fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
      show.add = show.finale > 0 ? 1 : 0;
    }
    // 太鼓の部屋は舞台の床の陰になるので、玉が下にいる間は床を透かす
    const b = w.ball, hitAge = w.t - (w.movers.find((m) => m.skin === 'bassdrum')?.hit ?? -9),
      under = b.x > 28 && b.x < 39 && b.z > 17 && b.z < 25 && (b.y < 4.6 || hitAge < 1.7);
    show.glass += ((under ? 0.2 : 1) - show.glass) * (1 - Math.exp(-dt * 6));
    for (const m of [M.shall, M.sideparlor]) if (m) { const see = show.glass < 0.99; if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.forceSinglePass = true; m.needsUpdate = true; } m.opacity = show.glass; }
    // 渦の下の段は上の段の陰になるので、同じく透かす
    show.coil += ((b.x > 22 && b.x < 33 && b.z > 14 && b.z < 23 && b.y < 5.25 ? 0.38 : 1) - show.coil) * (1 - Math.exp(-dt * 6));
    for (const m of [M.sbrass, M.sidebrass]) if (m) { const see = show.coil < 0.99; if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.forceSinglePass = true; m.needsUpdate = true; } m.opacity = show.coil; }
    if (env.sun) env.sun.intensity = 1.3 + day * 1.3 + fin * 0.5;
    if (env.fill) env.fill.intensity = day * 0.45 + fin * 0.6;
    // 玉のいる場所の色を照明にする
    const near = w.done ? 'podium' : (o && TINT[o.zone] ? o.zone : 'first');
    tint.lerp(aim.set(TINT[near]), 1 - Math.exp(-dt * 2.5));
    if (env.sun) env.sun.color.copy(tint);
    if (env.fill) { env.fill.color.copy(tint); env.fill.intensity += 0.25; }
  },
};
