// 机の上の夜の見た目。文房具を玉の大きさから見た景色にする
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, FACE = Math.PI / 4, DESK = 0;
const TIME = { value: 0 };   // 0 夜更け、1 真夜中、2 夜明け前、3 朝
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const mix = (a, b, t) => a + (b - a) * t;
const O = new THREE.Object3D();
const place = (p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const at = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color(c);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const joined = (list, m) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; return o; };
const many = (g, m, list) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = o.receiveShadow = true; return o;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, k = 12) => new THREE.CylinderGeometry(r0, r1, h, k);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const tube = (pts, r, seg = 24, k = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, k, closed);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, w, h, draw, rep) => once('pic-' + k, () => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(k.length * 97 + w + h));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
});
const speckle = (g, w, h, r, n, tones, size) => { for (let i = 0; i < n; i++) { g.fillStyle = tones[Math.floor(r() * tones.length)]; const q = size * (0.4 + r()); g.fillRect(r() * w, r() * h, q, q); } };

// ───── 絵
const P = {
  desk: () => pic('desk', 1024, 1024, (g, s, h, r) => {
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ['#8a5a34', '#7d4f2e', '#93623a', '#85552f'][i]; g.fillRect(0, i * 256, s, 256);
      for (let k = 0; k < 70; k++) { const y = i * 256 + r() * 256; g.strokeStyle = r() < 0.6 ? 'rgba(52,28,12,.28)' : 'rgba(225,172,116,.22)'; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 64) g.lineTo(x, y + Math.sin(x * TAU / s * 2 + k) * 7); g.stroke(); }
      g.fillStyle = 'rgba(30,14,4,.55)'; g.fillRect(0, i * 256, s, 3);
    }
    speckle(g, s, h, r, 5000, ['rgba(40,20,8,.3)', 'rgba(255,210,160,.18)'], 2);
  }, [14, 14]),
  // 本の小口。紙の層と布の帯
  pages: () => pic('pages', 256, 512, (g, w, h, r) => {
    const tones = ['#8a2f2a', '#25506e', '#3f6b45', '#b9822d', '#5c3a68'];
    let y = 0; for (let k = 0; y < h; k++) {
      g.fillStyle = tones[k % 5]; g.fillRect(0, y, w, 22); g.fillStyle = '#e8c56a'; g.fillRect(0, y + 8, w, 3); y += 22;
      const t = 66 + (k % 3) * 20; g.fillStyle = '#efe3c4'; g.fillRect(0, y, w, t); for (let q = 3; q < t; q += 4) { g.fillStyle = `rgba(150,120,80,${0.15 + r() * 0.3})`; g.fillRect(0, y + q, w, 1.4); } y += t;
      g.fillStyle = tones[k % 5]; g.fillRect(0, y, w, 12); y += 12;
    }
  }, [1, 0.5]),
  // 表紙。布目と金の枠
  cover: (i) => pic('cover' + i, 512, 512, (g, s, h, r) => {
    g.fillStyle = ['#8e3530', '#2b5878', '#44734c', '#b8862f', '#653f73'][i]; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 5) { g.fillStyle = `rgba(255,255,255,${r() * 0.07})`; g.fillRect(0, y, s, 2); }
    for (let x = 0; x < s; x += 5) { g.fillStyle = `rgba(0,0,0,${r() * 0.1})`; g.fillRect(x, 0, 2, s); }
    g.strokeStyle = '#e6c56e'; g.lineWidth = 8; g.strokeRect(26, 26, s - 52, s - 52); g.lineWidth = 2; g.strokeRect(44, 44, s - 88, s - 88);
    g.fillStyle = '#e6c56e'; for (const [x, y] of [[44, 44], [s - 44, 44], [44, s - 44], [s - 44, s - 44]]) { g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); }
    g.save(); g.translate(s / 2, s / 2);
    for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(0, -58, 15, 40, 0, 0, TAU); g.lineWidth = 4; g.stroke(); }
    g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); g.restore();
  }),
  // 図鑑の見開き。左は虫と葉の図、右は町の地図
  book: () => pic('book', 1536, 896, (g, w, h, r) => {
    g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 9000, ['rgba(150,120,80,.16)', 'rgba(255,255,255,.4)'], 2.4);
    const mid = w * 0.45;
    const text = (x, y, len, n) => { for (let i = 0; i < n; i++) { let px = x; while (px < x + len - 20) { const l = 8 + r() * 26; g.fillStyle = 'rgba(60,48,36,.62)'; g.fillRect(px, y + i * 20, Math.min(l, x + len - px), 6); px += l + 7; } } };
    g.fillStyle = '#2b5878'; g.fillRect(50, 40, 300, 36); g.fillRect(mid + 70, 40, 260, 36); text(60, 96, mid - 130, 5); text(mid + 80, h - 150, w - mid - 150, 5);
    for (let k = 0; k < 3; k++) { const x = 130 + k * 190, y = 330 + (k & 1) * 60; g.strokeStyle = '#8a6a48'; g.lineWidth = 4; g.strokeRect(x - 80, y - 90, 160, 190);
      g.fillStyle = ['#c8503a', '#e0a02c', '#3f8a70'][k]; g.beginPath(); g.ellipse(x, y, 34, 50, 0, 0, TAU); g.fill(); g.fillStyle = '#3a2a22'; g.beginPath(); g.arc(x, y - 56, 17, 0, TAU); g.fill(); g.fillRect(x - 2, y - 46, 4, 94);
      g.strokeStyle = '#3a2a22'; g.lineWidth = 5; for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(x + s * 26, y - 22 + q * 22); g.lineTo(x + s * 62, y - 36 + q * 34); g.stroke(); } }
    for (let k = 0; k < 5; k++) { const x = 90 + k * 125, y = 640; g.fillStyle = '#5a9450'; g.beginPath(); g.ellipse(x, y, 34, 70, 0.5 - k * 0.2, 0, TAU); g.fill(); g.strokeStyle = '#d6e8b8'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 60); g.lineTo(x, y + 60); g.stroke(); }
    g.fillStyle = '#b9d9c0'; g.fillRect(mid + 60, 100, w - mid - 110, h - 280);
    g.strokeStyle = '#6fa8d0'; g.lineWidth = 34; g.beginPath(); g.moveTo(mid + 60, 560); g.bezierCurveTo(mid + 300, 380, mid + 460, 700, w - 50, 420); g.stroke();
    g.strokeStyle = '#f8efd8'; g.lineWidth = 16; for (const y of [220, 400, 640]) { g.beginPath(); g.moveTo(mid + 60, y); g.lineTo(w - 50, y + 30); g.stroke(); }
    for (let k = 0; k < 90; k++) { const x = mid + 90 + r() * (w - mid - 200), y = 130 + r() * (h - 360); g.fillStyle = ['#d8603a', '#e8a83a', '#3f7a98', '#a04858'][k % 4]; g.fillRect(x, y, 26 + r() * 22, 20 + r() * 14); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 14, 26, 6); }
    const sh = g.createLinearGradient(mid - 110, 0, mid + 110, 0); sh.addColorStop(0, 'rgba(70,40,10,0)'); sh.addColorStop(0.5, 'rgba(70,40,10,.55)'); sh.addColorStop(1, 'rgba(70,40,10,0)'); g.fillStyle = sh; g.fillRect(mid - 110, 0, 220, h);
  }),
  ruler: () => pic('ruler', 1024, 256, (g, w, h, r) => {
    g.fillStyle = '#bfe6e8'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(60,140,160,.35)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#14424e'; g.font = 'bold 30px sans-serif';
    for (let i = 0; i <= 100; i++) { const x = i * w / 100, l = i % 10 ? (i % 5 ? 18 : 30) : 46; g.fillRect(x - 1.5, 0, 3, l); g.fillRect(x - 1.5, h - l * 0.6, 3, l * 0.6); if (!(i % 10)) g.fillText(String(i / 10), x + 5, 76); }
    g.strokeStyle = 'rgba(232,90,90,.7)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }),
  dune: () => pic('dune', 512, 512, (g, s, h, r) => {
    g.fillStyle = '#e6dcd8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { g.save(); g.translate(r() * s, r() * s); g.rotate(r() * TAU); g.fillStyle = ['#f8f2ee', '#d8aab0', '#b4b0c0', '#ffffff', '#c8c4cc'][Math.floor(r() * 5)]; g.beginPath(); g.ellipse(0, 0, 3 + r() * 13, 2 + r() * 4, 0, 0, TAU); g.fill(); g.restore(); }
    g.strokeStyle = 'rgba(80,80,100,.35)'; g.lineWidth = 3; for (let k = 0; k < 40; k++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 14 + r() * 28, x + 44, y + r() * 12); g.stroke(); }
  }, [1, 1]),
  // 削りかす。薄い木の扇に、色鉛筆の塗りの縁
  shavings: () => pic('shavings', 1024, 512, (g, w, h, r) => {
    g.fillStyle = '#b9824a'; g.fillRect(0, 0, w, h);
    for (let row = 9; row >= 0; row--) for (let i = -1; i < 18; i++) {
      const x = (i + (row & 1) * 0.5) * w / 17, y = row * h / 9, q = w / 26; g.fillStyle = ['#f0cf95', '#e3b878', '#f7ddab', '#d9a868'][(i + row * 3 + 40) % 4]; g.beginPath(); g.arc(x, y - 20, q, 0, Math.PI); g.lineTo(x, y - 60); g.fill();
      g.strokeStyle = ['#d8482e', '#2f7ac0', '#3f9a58', '#e8b020', '#8a4a9a'][(i * 7 + row + 50) % 5]; g.lineWidth = 7; g.beginPath(); g.arc(x, y - 20, q, 0, Math.PI); g.stroke();
      g.strokeStyle = 'rgba(120,70,30,.45)'; g.lineWidth = 2; for (let a = 0.3; a < 3; a += 0.45) { g.beginPath(); g.moveTo(x, y - 52); g.lineTo(x + Math.cos(a) * q * 0.9, y - 20 + Math.sin(a) * q * 0.9); g.stroke(); }
    }
  }),
  graph: () => pic('graph', 512, 1024, (g, w, h, r) => {
    g.fillStyle = '#eef4ea'; g.fillRect(0, 0, w, h);
    for (let x = 0; x <= w; x += 32) { g.fillStyle = x % 160 ? '#b9d8c6' : '#7fb89a'; g.fillRect(x, 0, 2, h); }
    for (let y = 0; y <= h; y += 32) { g.fillStyle = y % 160 ? '#b9d8c6' : '#7fb89a'; g.fillRect(0, y, w, 2); }
    // 手書きのすごろく
    g.lineCap = 'round'; const at = (k) => [256 + Math.sin(k * TAU / 16) * 150, k * 64 + 32];
    for (let k = 0; k < 16; k++) { const [x, y] = at(k); g.fillStyle = ['#f8c8a0', '#c8e0f8', '#f8e8a0', '#e0c8f0'][k % 4]; g.strokeStyle = '#4a4a5a'; g.lineWidth = 5; g.beginPath(); g.roundRect(x - 40, y - 27, 80, 54, 12); g.fill(); g.stroke(); g.fillStyle = '#4a4a5a'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText(['1', '2', '★', '4', 'やすみ', '6', '7', '♪'][k % 8], x, y + 11); }
    g.strokeStyle = '#d8482e'; for (let k = 2; k < 16; k += 5) { const x = k % 2 ? 80 : 420, y = k * 64; g.lineWidth = 6; g.beginPath(); for (let a = 0; a <= 10; a++) g.lineTo(x + Math.cos(a * TAU * 0.4) * 34, y + Math.sin(a * TAU * 0.4) * 34); g.stroke(); }
  }),
  note: () => pic('note', 512, 640, (g, w, h, r) => {
    g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#a8c4dc'; for (let y = 60; y < h; y += 34) g.fillRect(0, y, w, 2); g.fillStyle = '#e0908a'; g.fillRect(62, 0, 3, h);
    g.fillStyle = '#4a4654'; g.font = '26px sans-serif'; ['かんじの れんしゅう', '山 山 山 山 山', '川 川 川 川 川', '空 空 空 空', '月 月 月', '', '7 × 6 = 42', '8 × 4 = 32', '9 × 3 = 2'].forEach((t, i) => g.fillText(t, 84, 90 + i * 34));
    g.strokeStyle = '#4a4654'; g.lineWidth = 3; g.beginPath(); g.moveTo(230, 560); g.quadraticCurveTo(300, 380, 370, 560); g.closePath(); g.stroke(); g.beginPath(); g.arc(300, 480, 22, 0, TAU); g.stroke(); for (const x of [270, 300, 330]) { g.beginPath(); g.moveTo(x, 562); g.lineTo(x + (x - 300) * 0.6, 612); g.stroke(); }
  }),
  // クレヨンの絵。夜の家と月
  drawing: () => pic('drawing', 640, 480, (g, w, h, r) => {
    g.fillStyle = '#f8f3e2'; g.fillRect(0, 0, w, h); const scrub = (c, x, y, a, b, n) => { g.strokeStyle = c; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const px = x + r() * a, py = y + r() * b; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 34, py - 18); g.stroke(); } };
    scrub('rgba(60,90,200,.55)', 20, 40, 560, 230, 260); scrub('rgba(70,160,70,.75)', 20, 370, 570, 80, 130); scrub('rgba(230,150,60,.8)', 200, 260, 170, 110, 70); scrub('rgba(210,60,50,.85)', 230, 210, 110, 40, 30);
    g.fillStyle = '#ffd840'; g.beginPath(); g.arc(500, 110, 55, 0, TAU); g.fill(); for (let i = 0; i < 9; i++) { g.font = '40px serif'; g.fillText('★', 30 + r() * 400, 60 + r() * 160); }
  }),
  // 紙切れ。直しの赤と花丸
  test: () => pic('test', 512, 640, (g, w, h, r) => {
    g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#555'; g.font = 'bold 34px sans-serif'; g.fillText('さんすうプリント', 40, 60);
    g.font = '40px sans-serif'; const q = ['7 + 8 = 15', '12 - 5 = 7', '6 + 9 = 14', '13 - 8 = 5', '9 + 9 = 18'];
    q.forEach((t, i) => { const y = 150 + i * 90; g.fillStyle = '#444'; g.fillText(t, 60, y); g.strokeStyle = '#e0402c'; g.lineWidth = 7; g.beginPath(); if (i === 2) { g.moveTo(330, y - 40); g.lineTo(380, y + 5); g.moveTo(380, y - 40); g.lineTo(330, y + 5); } else g.arc(355, y - 16, 28, 0, TAU); g.stroke(); });
    g.strokeStyle = '#e0402c'; g.lineWidth = 8; g.beginPath(); for (let a = 0; a < 16; a += 0.12) g.lineTo(400 + Math.cos(a) * a * 4.4, 560 + Math.sin(a) * a * 4.4); g.stroke(); g.beginPath(); for (let a = 0; a <= TAU + 0.1; a += 0.04) { const k = 74 + Math.abs(Math.sin(a * 4)) * 16; g.lineTo(400 + Math.cos(a) * k, 560 + Math.sin(a) * k); } g.stroke();
  }),
  globe: () => pic('globe', 1024, 512, (g, w, h, r) => {
    g.fillStyle = '#2d6f98'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 14; k++) { const x = r() * w, y = 90 + r() * (h - 180); g.fillStyle = ['#d9b45a', '#78a860', '#c87a4a', '#a8b868'][k % 4]; g.beginPath(); for (let a = 0; a < TAU; a += 0.35) { const q = (30 + r() * 62); g.lineTo(x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q * 0.8); } g.closePath(); g.fill(); g.strokeStyle = '#f4e8c0'; g.lineWidth = 2; g.stroke(); }
    g.strokeStyle = 'rgba(244,232,192,.5)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * w / 16, 0); g.lineTo(i * w / 16, h); g.stroke(); } for (let j = 1; j < 8; j++) { g.beginPath(); g.moveTo(0, j * h / 8); g.lineTo(w, j * h / 8); g.stroke(); }
  }),
  horizon: () => pic('horizon', 1024, 1024, (g, s, h, r) => {
    const c = s / 2; g.fillStyle = '#caa060'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(90,52,20,${0.1 + r() * 0.2})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.arc(c + r() * 30, c, 150 + r() * 360, 0, TAU); g.stroke(); }
    g.strokeStyle = '#4a2c12'; for (const q of [c - 8, c - 70, 210]) { g.lineWidth = 5; g.beginPath(); g.arc(c, c, q, 0, TAU); g.stroke(); }
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 6 ? 24 : 56; g.lineWidth = i % 6 ? 3 : 7; g.beginPath(); g.moveTo(c + Math.cos(a) * (c - 10), c + Math.sin(a) * (c - 10)); g.lineTo(c + Math.cos(a) * (c - 10 - l), c + Math.sin(a) * (c - 10 - l)); g.stroke(); }
    g.fillStyle = '#4a2c12'; g.font = 'bold 52px serif'; g.textAlign = 'center'; ['きた', 'ひがし', 'みなみ', 'にし'].forEach((t, i) => { g.save(); g.translate(c, c); g.rotate(i * TAU / 4); g.fillText(t, 0, -c + 130); g.restore(); });
    g.fillStyle = '#a8323a'; for (let i = 0; i < 8; i++) { g.save(); g.translate(c, c); g.rotate(i * TAU / 8 + TAU / 16); g.beginPath(); g.moveTo(0, -330); g.lineTo(22, -260); g.lineTo(-22, -260); g.fill(); g.restore(); }
  }),
};

const std = (k, o) => once('m-' + k, () => phys(o));
const M = {
  paint: () => std('paint', { vertexColors: true, roughness: 0.55, clearcoat: 0.2 }),
  gloss: () => std('gloss', { vertexColors: true, roughness: 0.22, clearcoat: 0.8 }),
  metal: () => std('metal', { color: '#cfd4dc', metalness: 0.95, roughness: 0.25 }),
  brass: () => std('brass', { color: '#d8a94e', metalness: 0.9, roughness: 0.28 }),
  pages: () => std('pages', { map: P.pages(), roughness: 0.75, side: THREE.DoubleSide }),
  floor: () => std('floor', { map: pic('paper', 512, 512, (g, s, h, r) => { g.fillStyle = '#d9c9a4'; g.fillRect(0, 0, s, s); speckle(g, s, h, r, 5000, ['rgba(120,90,50,.2)', 'rgba(255,250,230,.35)'], 3); }, [1, 1]), vertexColors: true, roughness: 0.8 }),
  nest: () => std('nest', { map: P.shavings(), vertexColors: true, roughness: 0.6 }),
  // 町の窓。紙の色が飛ばないよう控えめに光る
  lit: () => once('lit', () => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffc860'), emissiveIntensity: 1.15 })),
  glow: () => once('glow', () => new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffd58a'), emissiveIntensity: 2.4 })),
};
const halo = (color, r, power) => {
  const t = once('halo', () => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
  const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, opacity: power, depthWrite: false, blending: THREE.AdditiveBlending }))); o.scale.setScalar(r * 2); return o;
};
// 曲面を自分の uv で貼る
const surf = (s, nu, nv, uv, m, lift = 0) => {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), A = g.attributes.position, U = g.attributes.uv;
  for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, n++) { const u = i / nu, v = j / nv, p = s.at(u, v); A.setXYZ(n, p[0], p[1] + lift, p[2]); U.setXY(n, ...uv(u, v, p)); }
  g.computeVertexNormals();
  if (g.attributes.normal.getY((nv >> 1) * (nu + 1) + (nu >> 1)) < 0) { const I = g.index.array; for (let k = 0; k < I.length; k += 3) { const t = I[k]; I[k] = I[k + 1]; I[k + 1] = t; } g.computeVertexNormals(); }
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
};
const rimLine = (s, v, r, c, lift = 0.02, n = 48) => tint(tube(Array.from({ length: n + 1 }, (_, i) => { const p = s.at(i / n, v); return [p[0], p[1] + lift, p[2]]; }), r, n, 6), c);
const lengthOf = (s) => { let l = 0, a = s.at(0, 0.5); for (let i = 1; i <= 20; i++) { const b = s.at(i / 20, 0.5); l += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; } return l; };

// ───── 部品
const COLORS = ['#d8482e', '#2f7ac0', '#3f9a58', '#e8b020', '#8a4a9a', '#e8702c', '#d85a8a'];
// 六角の鉛筆。原点から +y へ長さ len、削った先が上
const pencil = (len, r, c) => [
  tint(at(cyl(r, r, len * 0.82, 6), [0, len * 0.41, 0]), c),
  tint(at(cyl(r * 0.3, r, len * 0.13, 6), [0, len * 0.885, 0]), '#e8c08a'),
  tint(at(cyl(0, r * 0.3, len * 0.05, 6), [0, len * 0.975, 0]), c),
];
const along = (list, p, q) => { const a = new THREE.Vector3(...p), d = new THREE.Vector3(...q).sub(a), m = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)); return list.map((g) => g.applyMatrix4(m)); };
// 机から top まで積んだ本
const stack = (to, r, x, z, top, w, d) => {
  for (let y = DESK; y < top - 0.02;) {
    const h = Math.min(0.55 + r() * 0.7, top - y), a = (r() - 0.5) * 0.3, W = w * (0.92 + r() * 0.16), D = d * (0.92 + r() * 0.16), c = ['#8e3530', '#2b5878', '#44734c', '#b8862f', '#653f73'][Math.floor(r() * 5)];
    for (const s of [0, 1]) to.push(tint(at(box(W, 0.09, D), [x, y + (s ? h - 0.045 : 0.045), z], [0, a, 0]), c));
    to.push(tint(at(box(W - 0.16, Math.max(0.01, h - 0.18), D - 0.16), [x, y + h / 2, z], [0, a, 0]), '#efe3c4'));
    y += h;
  }
};
const cup = (gloss, r, x, z, rad, h, c) => {
  gloss.push(tint(at(new THREE.CylinderGeometry(rad, rad * 0.92, h, 20, 1, true), [x, DESK + h / 2, z]), c), tint(at(new THREE.CylinderGeometry(rad * 0.94, rad * 0.86, h, 20, 1, true).scale(-1, 1, 1), [x, DESK + h / 2, z]), '#5a3a3a'), tint(at(new THREE.TorusGeometry(rad, 0.1, 6, 28), [x, DESK + h, z], [Math.PI / 2, 0, 0]), '#f4ead0'));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = rad * 0.55; gloss.push(...along(pencil(h * (0.55 + r() * 0.4), 0.24, COLORS[i % 7]), [x + Math.cos(a) * q * 0.4, DESK + h * 0.6, z + Math.sin(a) * q * 0.4], [x + Math.cos(a) * q * 2.4, DESK + h * 2, z + Math.sin(a) * q * 2.4])); }
};
// 切り絵の一枚。切り口を白くして紙の厚みを見せる
const paper = (pts, c, d = 0.16) => {
  const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), n = g.attributes.position.count, a = new Float32Array(n * 3), face = new THREE.Color(c), edge = new THREE.Color('#fff8e8');
  for (const q of g.groups) for (let i = q.start; i < q.start + q.count; i++) (q.materialIndex ? edge : face).toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.clearGroups(); return g;
};
// paper() の色は残したまま、ほかの箱や円と合わせられる形にする
const tint2 = (g) => { if (g.attributes.color) return g.index ? g.toNonIndexed() : g; return tint(g, '#ffffff'); };
const BEND = 0.24;
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
// まん中で折った一枚。half は右半分の輪郭。左半分は一段暗くして折り目を見せる
const folded = (list, half, c, z = 0, d) => {
  list.push(paper(half, c, d).translate(0, 0, z).rotateY(-BEND));
  list.push(paper(half.map(([x, y]) => [-x, y]).reverse(), shade(c, 0.8), d).translate(0, 0, z).rotateY(BEND));
};
const onFold = (g, x, y, z) => g.translate(x, y, z).rotateY(-Math.sign(x) * BEND);
const rect = (w, y0, y1) => [[0, y0], [w / 2, y0], [w / 2, y1], [0, y1]];
const panes = (lamp, w, y0, y1, step = 0.62) => { for (let y = y0; y < y1; y += step) for (const x of [-0.24, 0.24]) lamp.push(tint(onFold(box(w * 0.17, 0.28, 0.02), x * w, y, 0.19), '#ffffff')); };
const crease = (list, h, z) => list.push(tint(at(box(0.035, h, 0.02), [0, h / 2, z]), '#8a6a50'));
const PIECE = {
  house: (list, lamp, w, h, c, roof) => {
    folded(list, rect(w, 0, h), c); panes(lamp, w, 0.45, h - 0.25); crease(list, h, 0.17);
    list.push(tint(onFold(box(w * 0.2, 0.55, 0.03), w * 0.02 + 0.1, 0.27, 0.18), '#7a4a30'));
    list.push(paper(rect(0.26, h, h + w * 0.55).map(([x, y]) => [x + w * 0.2, y]), '#a86048', 0.08).translate(0, 0, -0.1));
    folded(list, [[0, h - 0.06], [w / 2 + 0.24, h - 0.06], [0, h + w * 0.6]], roof, 0.14);
    folded(list, [[0, h + w * 0.16], [w * 0.3, h + w * 0.16], [0, h + w * 0.52]], shade(roof, 1.35), 0.3, 0.06);
  },
  clock: (list, lamp) => {
    folded(list, rect(1.7, 0, 1.5), '#e8a878', 0.14); folded(list, rect(1.36, 0, 5.3), '#f4e2b8');
    for (const y of [1.5, 3.55, 5.3]) folded(list, rect(1.66, y - 0.1, y + 0.1), '#b85a40', 0.18);
    panes(lamp, 1.36, 2, 3.3, 0.7); crease(list, 5.3, 0.33);
    const disc = (r, c, z) => list.push(tint(at(cyl(r, r, 0.08, 28), [0, 4.45, z], [Math.PI / 2, 0, 0]), c));
    disc(0.66, '#6a3a30', 0.36); disc(0.56, '#fff8e0', 0.41);
    list.push(tint(at(box(0.06, 0.42, 0.02), [0, 4.62, 0.47]), '#2a2030'), tint(at(box(0.3, 0.07, 0.02), [0.13, 4.45, 0.47]), '#2a2030'));
    folded(list, [[0, 5.38], [1.02, 5.38], [0, 7.25]], '#2f6a8a', 0.14); folded(list, [[0, 5.9], [0.56, 5.9], [0, 6.95]], '#5a9ab8', 0.3, 0.06);
    list.push(tint(at(box(0.05, 0.6, 0.05), [0, 7.5, 0.2]), '#6a3a30'), paper([[0, 7.5], [0.6, 7.65], [0, 7.8]], '#e8483a', 0.05).translate(0, 0, 0.18));
  },
  // 丸屋根の見晴らし塔
  lookout: (list, lamp) => {
    folded(list, [[0, 0], [0.85, 0], [0.55, 3.3], [0, 3.3]], '#a8d0e0'); folded(list, rect(0.9, 3.3, 5.2), '#f4ead0');
    folded(list, rect(1.8, 3.2, 3.5), '#d8603a', 0.18); folded(list, rect(1.56, 5.1, 5.36), '#d8603a', 0.18);
    panes(lamp, 1.1, 0.8, 2.9, 0.75); panes(lamp, 0.9, 3.95, 5, 0.6); crease(list, 5.2, 0.33);
    const dome = [[0, 5.36]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; dome.push([Math.cos(a) * 0.68, 5.36 + Math.sin(a) * 0.95]); }
    folded(list, dome, '#3f8a70', 0.12); list.push(tint(at(box(0.05, 0.5, 0.05), [0, 6.5, 0.2]), '#6a3a30'), tint(at(ball(0.16, 10, 8), [0, 6.82, 0.2]), '#f0c040'));
  },
  round: (list, lamp, h) => {
    const crown = (r, cy) => { const q = [[0, cy - r]]; for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI, k = i & 1 ? 1.1 : 0.94; q.push([Math.cos(a) * r * k, cy + Math.sin(a) * r * k]); } q.push([0, cy + r]); return q; };
    folded(list, rect(0.18, 0, h * 0.5), '#8a5a38'); folded(list, crown(h * 0.32, h * 0.68), '#3f7a4a', 0.1); folded(list, crown(h * 0.19, h * 0.66), '#78b05a', 0.27, 0.06);
  },
  fir: (list, lamp, h) => {
    folded(list, rect(0.18, 0, h * 0.3), '#8a5a38');
    for (let i = 0; i < 3; i++) folded(list, [[0, h * (0.2 + i * 0.22)], [h * (0.3 - i * 0.06), h * (0.2 + i * 0.22)], [0, h * (0.56 + i * 0.22)]], ['#2f6a50', '#3f8258', '#5a9a60'][i], 0.08 + i * 0.1, 0.09);
  },
  // 町の奥に立つ、屋根の連なりの層
  skyline: (list, lamp, w, h, c) => {
    const q = [[-w / 2, 0], [w / 2, 0]]; for (let i = 5; i >= 0; i--) { const x0 = -w / 2 + i * w / 6, y = h * [0.66, 1, 0.74, 0.92, 0.6, 0.8][i]; q.push([x0 + w / 6, y - 0.5], [x0 + w / 12, y], [x0, y - 0.5]); }
    list.push(paper(q, c, 0.12));
    for (let i = 0; i < 6; i++) for (let y = 0.6; y < h * 0.55; y += 0.7) lamp.push(tint(at(box(0.16, 0.22, 0.02), [-w / 2 + (i + 0.5) * w / 6, y, 0.14]), '#ffffff'));
  },
};

const SHEET = {
  book: (s) => {
    const g = new THREE.Group(); g.add(surf(s, 72, 28, (u, v) => [u, 1 - v], std('book', { map: P.book(), roughness: 0.75, side: THREE.DoubleSide })));
    const under = surf(s, 36, 14, (u, v) => [u * 3, v], M.pages(), -0.3); g.add(under);
    g.add(joined([rimLine(s, 0, 0.13, '#efe3c4', -0.14, 72), rimLine(s, 1, 0.13, '#efe3c4', -0.14, 72), rimLine(s, 1, 0.12, '#7b2f2a', -0.34, 72)], M.paint()));
    return g;
  },
  ruler: (s) => {
    const g = new THREE.Group(), L = lengthOf(s);
    g.add(surf(s, 40, 8, (u, v) => [u * L / 8, 1 - v], std('ruler', { map: (() => { const t = P.ruler(); t.wrapS = THREE.RepeatWrapping; return t; })(), roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide })));
    g.add(joined([rimLine(s, 0, 0.08, '#7fc4cc', 0.03), rimLine(s, 1, 0.08, '#7fc4cc', 0.03)], M.gloss()));
    return g;
  },
  dune: (s, kit) => {
    const g = new THREE.Group(), L = lengthOf(s), m = std('dune', { map: P.dune(), roughness: 0.95, side: THREE.DoubleSide });
    g.add(surf(s, 96, 10, (u, v) => [u * L / 3, v], m), surf(s, 48, 6, (u, v) => [u * L / 3, v], m, -0.25));
    const r = rng(5), list = [];
    for (let i = 0; i < 420; i++) { const u = r(), side = r() < 0.5, v = side ? r() * 0.1 : 1 - r() * 0.1, p = s.at(u, v); list.push({ p: [p[0], p[1] + 0.03, p[2]], r: [r() * 0.5, r() * TAU, r() * 0.5], s: [0.6 + r(), 0.7 + r() * 0.7, 0.6 + r()], c: ['#fbf4f0', '#e4a8b4', '#aab0c8', '#ffffff'][i % 4] }); }
    for (const v of [0, 1]) for (let i = 0; i <= 60; i++) { const p = s.at(i / 60, v); list.push({ p: [p[0], p[1] - 0.2, p[2]], r: [r() * 0.2, r() * TAU, r() * 0.2], s: [1.6 + r() * 0.6, 1.3, 1.4 + r() * 0.6], c: ['#ece2de', '#d4c0c8'][i & 1] }); }
    g.add(many(new THREE.CapsuleGeometry(0.055, 0.3, 2, 5).rotateZ(Math.PI / 2), std('crumb', { roughness: 0.9 }), list));
    return g;
  },
  sharpener: (s) => {
    const g = new THREE.Group();
    g.add(surf(s, 72, 16, (u, v) => [u * 2, v], std('shave', { map: (() => { const t = P.shavings(); t.wrapS = THREE.RepeatWrapping; return t; })(), roughness: 0.55, side: THREE.DoubleSide })));
    // 鉛筆削りの刃の口と胴
    g.add(joined([rimLine(s, 1, 0.14, '#c8ccd4', 0.06, 64), rimLine(s, 0, 0.09, '#8a8e98', 0, 40)], std('steelv', { vertexColors: true, metalness: 0.9, roughness: 0.25 })));
    const c = [26, 33.6], body = [];
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8; body.push(tint(at(cyl(0.22, 0.3, 9.9 - DESK, 8), [c[0] + Math.cos(a) * 2.6, (9.9 + DESK) / 2, c[1] + Math.sin(a) * 2.6]), '#b8bcc6')); }
    body.push(tint(at(new THREE.TorusGeometry(2.6, 0.2, 8, 40), [c[0], 8.8, c[1]], [Math.PI / 2, 0, 0]), '#c43a30'));
    g.add(joined(body, M.gloss()));
    const blade = new THREE.Mesh(at(box(1.7, 0.09, 0.42), [c[0] + 1.35, 10.5, c[1] - 1.2], [0, 0.75, 0.3]), M.metal()); g.add(blade);
    return g;
  },
  slope: (s) => {
    const g = new THREE.Group(), L = lengthOf(s);
    g.add(surf(s, 60, 8, (u, v) => [v, u * L / 6], std('graph', { map: (() => { const t = P.graph(); t.wrapT = THREE.RepeatWrapping; return t; })(), roughness: 0.7, side: THREE.DoubleSide })));
    g.add(joined([0, 1].flatMap((v) => [rimLine(s, v, 0.11, v ? '#e8702c' : '#2f7ac0', 0.02)]), M.gloss()));
    return g;
  },
  // クリップの鎖。玉の重みでしなる点をなぞる
  clips: (s, kit) => {
    const clip = once('clip', () => { const q = [[-0.1, 0.1], [-0.1, -0.24], [0, -0.34], [0.1, -0.24], [0.1, 0.22], [0, 0.34], [-0.17, 0.26], [-0.17, -0.3], [0, -0.44], [0.17, -0.3], [0.17, 0.14]].map(([x, z]) => [x * 1.15, 0, z]); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), 40, 0.034, 5); });
    const NU = 12, NV = 6, o = new THREE.InstancedMesh(clip, std('clip', { metalness: 0.85, roughness: 0.22 }), NU * NV), c = new THREE.Color(), W = s.nu + 1;
    for (let i = 0; i < NU * NV; i++) o.setColorAt(i, c.set(['#e0e4ee', '#e86a5a', '#5aa8e0', '#f0c850', '#e0e4ee', '#70c080'][(i + Math.floor(i / NU)) % 6]));
    const cords = [0, 1].map(() => new THREE.InstancedMesh(cyl(0.05, 0.05, 1, 6), M.brass(), s.nu)); const g = new THREE.Group(); g.add(o, ...cords); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; cords.forEach((q) => { q.frustumCulled = false; });
    const pt = (u, v, out) => { const x = u * s.nu, y = v * s.nv, i = Math.min(s.nu - 1, Math.floor(x)), j = Math.min(s.nv - 1, Math.floor(y)), a = x - i, b = y - j, P = s.pts, n = j * W + i; return out.set(...[0, 1, 2].map((k) => mix(mix(P[n][k], P[n + 1][k], a), mix(P[n + W][k], P[n + W + 1][k], a), b))); };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Object3D();
    kit.anim.push(() => {
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
        const u = (i + 0.5) / NU, v = (j + 0.5) / NV; pt(u - 0.03, v, A); pt(u + 0.03, v, B); D.subVectors(B, A).normalize(); pt(u, v, Q.position); Q.position.y += 0.01 + ((i + j) & 1) * 0.015;
        Q.quaternion.setFromUnitVectors(Z, D); Q.rotateY((i + j) & 1 ? Math.PI / 2 * 0.72 : -0.25); Q.updateMatrix(); o.setMatrixAt(j * NU + i, Q.matrix);
      }
      o.instanceMatrix.needsUpdate = true;
      cords.forEach((q, side) => { for (let i = 0; i < s.nu; i++) { pt(i / s.nu, side, A); pt((i + 1) / s.nu, side, B); D.subVectors(B, A); const l = D.length(); Q.position.addVectors(A, B).multiplyScalar(0.5); Q.quaternion.setFromUnitVectors(Y, D.normalize()); Q.scale.set(1, l, 1); Q.updateMatrix(); q.setMatrixAt(i, Q.matrix); Q.scale.set(1, 1, 1); } q.instanceMatrix.needsUpdate = true; });
    });
    return g;
  },
};

const MOVER = {
  popup: (m, kit) => { // 飛び出す塔。台の下の紙が蛇腹に伸びる
    const g = new THREE.Group(), deck = new THREE.Group(), r = rng(9);
    const top = [tint(at(box(m.hw * 2, 0.12, m.hd * 2), [0, -0.06, 0]), '#f4ead0'), tint(at(box(m.hw * 2 - 0.3, 0.02, m.hd * 2 - 0.3), [0, 0.006, 0]), '#e8a84a')];
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) top.push(tint(at(cyl(0.05, 0.05, 0.7, 6), [x * (m.hw - 0.08), 0.35, z * (m.hd - 0.08)]), '#c43a30'), tint(at(new THREE.ConeGeometry(0.16, 0.3, 4), [x * (m.hw - 0.08), 0.84, z * (m.hd - 0.08)]), '#2f7ac0'));
    deck.add(joined(top, M.paint())); g.add(deck);
    const N = 8, folds = [];
    for (let i = 0; i < N; i++) { const q = new THREE.Group(); q.add(joined([tint(box(m.hw * 1.7, 1, 0.06).applyMatrix4(place([0, 0.5, 0])), i & 1 ? '#f4ead0' : '#d9a0a0')], M.paint())); folds.push(q); g.add(q); }
    kit.anim.push(() => {
      const h = m.py - m.a[1], base = m.a[1] - 0.8, each = (h + 0.68) / (N / 2), lean = Math.asin(Math.min(0.96, each / 1.3));
      deck.position.set(m.px, m.py, m.pz);
      folds.forEach((q, i) => { const side = i % 2 ? 1 : -1, k = i >> 1, len = 1.3; q.position.set(m.px, base + k * each, m.pz + side * (m.hd - 0.3)); q.scale.set(1, len, 1); q.rotation.x = -side * (Math.PI / 2 - lean) * 0.55; q.scale.y = Math.hypot(each, 0.3); });
    });
    return g;
  },
  tube: (m, kit) => { // 絵の具のチューブ
    const c = m.x > 36 ? '#e8702c' : '#8a4a9a', o = new THREE.Group();
    o.add(joined([tint(at(cyl(m.r * 0.95, m.r * 0.95, 0.5, 16), [0, 0.25, 0]), '#e6e8ee'), tint(at(cyl(m.r * 0.98, m.r * 0.98, 0.24, 16), [0, 0.28, 0]), c), tint(at(cyl(0.16, m.r * 0.7, 0.14, 12), [0, 0.57, 0]), '#c8ccd4'), tint(at(cyl(0.2, 0.2, 0.18, 10), [0, 0.72, 0]), c)], M.gloss()));
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a >= 0 && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.2 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  },
  striker: (m, kit) => { // 輪ゴムの弓
    const g = new THREE.Group(); g.position.set(m.x, m.y, m.z);
    const posts = [];
    for (const s of [-1, 1]) posts.push(...along(pencil(1.5, 0.15, s > 0 ? '#d8482e' : '#2f7ac0'), [0.35, 0, s * 1.15], [0.35, 1.6, s * 1.25]));
    posts.push(tint(at(cyl(m.r + 0.08, m.r + 0.14, 0.04, 32), [0, 0.02, 0]), '#f4ead0'), tint(at(cyl(m.r - 0.1, m.r - 0.1, 0.045, 32), [0, 0.022, 0]), '#e8a84a'));
    for (let k = 0; k < 3; k++) posts.push(tint(at(new THREE.ConeGeometry(0.22, 0.4, 3), [-0.35 + k * 0.35, 0.05, 0], [0, 0, -Math.PI / 2], [1, 1, 0.15]), '#c43a30'));
    g.add(joined(posts, M.gloss()));
    const rubber = std('rubber', { color: '#d8763a', roughness: 0.5 }), bands = [-1, 1].map((s) => { const q = new THREE.Mesh(cyl(0.05, 0.05, 1, 8), rubber); g.add(q); return q; });
    const A = new THREE.Vector3(), B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    kit.anim.push((t, w) => {
      const a = w.t - m.hit, fired = m.hit > 0 && a >= 0, x = fired && a < 2 ? 0.35 + Math.sin(a * 22) * Math.exp(-a * 5) * 1.6 : -0.75;
      bands.forEach((q, i) => { A.set(0.35, 0.8, (i ? 1 : -1) * 1.2); B.set(x, 0.55, 0).sub(A); q.position.copy(A).addScaledVector(B, 0.5); q.scale.set(1, B.length(), 1); q.quaternion.setFromUnitVectors(Y, B.normalize()); });
    });
    return g;
  },
  globe: (m, kit) => {
    const g = new THREE.Group(), spin = new THREE.Group(); g.position.set(m.x, m.y, m.z); g.add(spin);
    if (m.type === 'disc') {
      const top = new THREE.Mesh(new THREE.RingGeometry(1.1, m.r, 72, 1).rotateX(-Math.PI / 2), std('horizon', { map: P.horizon(), roughness: 0.3, clearcoat: 0.8 })); top.receiveShadow = true; spin.add(top);
      spin.add(joined([tint(at(new THREE.CylinderGeometry(m.r, m.r, 0.4, 72, 1, true), [0, -0.2, 0]), '#8a5424')], M.gloss()), joined([tint(at(new THREE.TorusGeometry(m.r, 0.07, 6, 72), [0, -0.02, 0], [Math.PI / 2, 0, 0]), '#d8a94e'), tint(at(new THREE.TorusGeometry(m.r, 0.07, 6, 72), [0, -0.4, 0], [Math.PI / 2, 0, 0]), '#d8a94e')], std('gilt', { vertexColors: true, metalness: 0.85, roughness: 0.25 })));
      const stand = [];
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; stand.push(tint(tube([[Math.cos(a) * 3.8, -0.4, Math.sin(a) * 3.8], [Math.cos(a) * 3.2, -2.4, Math.sin(a) * 3.2], [Math.cos(a) * 1.3, -3.8, Math.sin(a) * 1.3], [Math.cos(a) * 2.4, DESK - m.y + 0.15, Math.sin(a) * 2.4]], 0.24, 20, 7), '#8a5424')); }
      stand.push(tint(at(cyl(0.5, 0.8, m.y - DESK - 1, 16), [0, -(m.y - DESK) / 2 - 0.6, 0]), '#6e3f1c'), tint(at(cyl(2.6, 2.9, 0.4, 32), [0, DESK - m.y + 0.2, 0]), '#6e3f1c'));
      g.add(joined(stand, M.gloss()));
      kit.anim.push((t, w) => { spin.rotation.y = m.w * w.t; });
    } else {
      const world = new THREE.Mesh(ball(m.r + 0.2, 48, 32), std('globe', { map: P.globe(), roughness: 0.25, clearcoat: 1, emissive: lin('#14304a'), emissiveIntensity: 0.35 })); world.position.y = m.tall / 2 + 0.2; world.castShadow = true; world.rotation.z = 0.4; spin.add(world);
      g.add(joined([tint(at(new THREE.TorusGeometry(m.r + 0.34, 0.07, 6, 48, Math.PI * 1.25), [0, m.tall / 2 + 0.2, 0], [0, -Math.PI / 4, -0.4 - Math.PI * 0.12]), '#d8a94e'), tint(at(cyl(0.3, 0.4, 0.3, 12), [0, 0.1, 0]), '#d8a94e')], M.gloss()));
      kit.anim.push((t, w) => { world.rotation.y = w.t * 0.45; });
    }
    return g;
  },
  pencil: (m, kit) => { // 横倒しで転がる鉛筆
    const g = new THREE.Group(), roll = new THREE.Group(), c = m.x > 51 ? '#e8b020' : '#3f9a58';
    roll.add(joined(pencil(1.7, m.r, c).map((q) => at(at(q, [0, -0.85, 0]), [0, 0, 0], [0, 0, Math.PI / 2])), M.gloss())); g.add(roll);
    kit.anim.push(() => { g.position.set(m.px, m.py + m.r, m.pz); roll.rotation.x = (m.pz - m.a[2]) / m.r; });
    return g;
  },
};

export default {
  ground: DESK, dust: [0.07, 0.35, '#ffe6b8'], thick: 0.2, skirt: 30,
  floor: { main: ['#ffffff', '#f7efdc'], nest: ['#ffffff', '#f4e4d0'] },
  trim: { color: '#d8a94e', metalness: 0.8, roughness: 0.3 }, rail: { color: '#e8b020', roughness: 0.4 },
  mat: (n) => (n === 'nest' ? M.nest() : M.floor()),
  side: () => M.pages(),
  sheet: (s, kit) => SHEET[s.skin](s, kit),
  mover: (m, kit) => MOVER[m.skin || m.type]?.(m, kit) || null,
  rails(list) { // 柵は色鉛筆
    const out = []; list.forEach((q, i) => {
      const L = q.e[0] * 2, h = q.e[1], p = (s, y) => q.c.map((c, k) => c + q.u[k] * s + q.v[k] * y);
      out.push(...along(pencil(L, 0.085, COLORS[i % 7]), p(-L / 2, h - 0.08), p(L / 2, h - 0.08)));
      for (const s of [-0.34, 0.34]) out.push(...along([tint(at(cyl(0.06, 0.06, h * 2, 8), [0, h, 0]), '#f4ead0')], p(s * L, -h), p(s * L, h - 0.08)));
    });
    return out.length ? joined(out, M.gloss()) : null;
  },
  check(c, i, kit) { // 通ると灯る、小さな豆電球
    const g = new THREE.Group(), x = c.x + 0.35, z = c.z + 0.35; g.position.set(x, c.h, z);
    g.add(joined([tint(at(box(0.5, 0.16, 0.32), [0, 0.08, 0]), '#f4ead0'), tint(at(box(0.3, 0.18, 0.34), [-0.1, 0.09, 0]), '#2f7ac0'), tint(at(cyl(0.035, 0.035, 0.9, 8), [0.12, 0.55, 0]), '#c8ccd4')], M.gloss()));
    const lamp = new THREE.MeshStandardMaterial({ color: '#6a5a40', emissive: lin('#ffc867'), emissiveIntensity: 0 }), bulb = new THREE.Mesh(ball(0.17, 14, 10), lamp), glow = halo('#ffb050', 0.9, 0.7); bulb.position.set(0.12, 1.15, 0); bulb.scale.y = 1.25; glow.position.copy(bulb.position); g.add(bulb, glow);
    let k = 0; kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; const off = 1 - ease(2.4, 3, TIME.value); lamp.emissiveIntensity = k * 3 * off; glow.scale.setScalar(k * 1.8 * off + 0.001); }); return g;
  },
  goal(G, kit) { // ふたの開いた筆箱
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, y = G.h;
    const tin = [tint(at(box(3.6, 0.04, 3.2), [0, 0.02, 0]), '#c43a50')];
    for (const s of [-1, 1]) tin.push(tint(at(box(3.6, s < 0 ? 0.5 : 0.16, 0.14), [0, s < 0 ? 0.25 : 0.08, s * 1.62]), '#8a2038'));
    tin.push(tint(at(box(0.14, 0.5, 3.2), [-1.82, 0.25, 0]), '#8a2038'), tint(at(box(3.6, 0.14, 1.7), [0, 1.25, -2.1], [1.15, 0, 0]), '#c43a50'), tint(at(box(3.2, 0.04, 1.35), [0, 1.32, -2.05], [1.15, 0, 0]), '#f4ead0'));
    tin.push(...along(pencil(2.6, 0.14, '#e8b020'), [-1.4, 0.18, -1.2], [1.2, 0.18, -1.3]), tint(at(box(0.7, 0.3, 0.4), [-1.3, 0.17, 0.9], [0, 0.4, 0]), '#f4ead0'), tint(at(box(0.3, 0.32, 0.42), [-1.5, 0.17, 0.82], [0, 0.4, 0]), '#2f7ac0'));
    const o = joined(tin, M.gloss()); o.position.set(x, y, z); g.add(o);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 8, 60).rotateX(Math.PI / 2), M.glow()), glow = halo('#ffd890', 1.8, 0.55); ring.position.set(x, y + 0.2, z); glow.position.set(x, y + 0.5, z); g.add(ring, glow);
    kit.anim.push((t, w) => { ring.scale.setScalar(1 + 0.05 * Math.sin(t * 2.4)); ring.visible = glow.visible = !w.done; });
    return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#2a3270'], [0.4, '#1a1f4c'], [0.7, '#10132e'], [1, '#080a18']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(255,250,225,${0.25 + r() * 0.7})`; const s = 0.6 + r() ** 4 * 3; g.fillRect(r() * W, r() * H * 0.6, s, s); }
    glow(W * 0.2, H * 0.2, W * 0.2, '255,200,120', 0.45, 0.6);
  },
  mood: (() => {
    const col = (...a) => a.map((c) => lin(c));
    // 夜更け、真夜中、夜明け前、朝
    const HAZE = col('#2a2248', '#14285a', '#3c5088', '#aec8ee'), SUN = col('#ffd096', '#b4c8ff', '#ffc8b8', '#d4e4ff'), ROOM = col('#ffffff', '#b8c4f0', '#f0e4ee', '#e2ecff'), BG = col('#ffffff', '#ffffff', '#ffffff', '#ffffff');
    const POW = [2.8, 2.4, 3, 5], ENV = [0.55, 0.5, 0.75, 0.52], GLOW = [0.45, 0.55, 0.45, 0.3], c = new THREE.Color(); let p = 0;
    return (t, w, { sun, rim, haze, bloom, scene, dt }) => {
      const to = w.done ? 3 : [0, 0, 0.4, 1, 1.3, 1.7, 2, 2.3][w.checkIndex + 1] ?? 2.3;
      if (w.t < 0.3) p = to; else p += (to - p) * Math.min(1, (dt || 0.016) * (w.done ? 1.5 : 0.6));
      const i = Math.min(2, Math.floor(p)), f = p - i, mixc = (a) => c.copy(a[i]).lerp(a[i + 1], f);
      haze.color.copy(mixc(HAZE)); sun.color.copy(mixc(SUN)); sun.intensity = mix(POW[i], POW[i + 1], f); if (rim) rim.intensity = 1.4; if (scene) scene.environmentIntensity = mix(ENV[i], ENV[i + 1], f); if (bloom) bloom.strength = mix(GLOW[i], GLOW[i + 1], f);
      M.floor().color.copy(mixc(ROOM)); M.pages().color.copy(c); TIME.value = p;
      // 朝はスタンドと豆電球が消え、窓側からの低い日が長い影を作る。木の赤みも引く
      const am = ease(2.4, 3, p); M.glow().emissiveIntensity = 2.4 * (1 - 0.85 * am); M.lit().emissiveIntensity = 1.15 * (1 - 0.8 * am);
      sun.position.set(mix(-18, 13, am), mix(44, 16, am), mix(10, -29, am)); std('desk').color.setRGB(mix(1, 0.74, am), mix(1, 0.86, am), mix(1, 1.08, am));
    };
  })(),
  build(kit) {
    const { group, anim, lv } = kit, r = rng(21), paint = [], gloss = [];
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), std('desk', { map: P.desk(), roughness: 0.45, clearcoat: 0.4 })); desk.position.set(25, DESK - 0.01, 20); desk.receiveShadow = true; group.add(desk);
    // 床の上に本の表紙を置く。[x, z, w, d, h, 色]
    [[0, 0, 4, 4, 16, 0], [9, 0, 4, 4, 14.8, 1], [9, 9, 4, 3, 13.2, 2], [32, 31, 8, 6, 5.9, 1], [47, 32, 5, 4, 5, 4], [49, 46, 6, 4, 3.6, 2], [44, 46, 5, 4, 3.6, 3], [28, 32, 4, 4, 0, -1]].forEach(([x, z, w, d, h, i]) => {
      if (i < 0) return;
      const q = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, d - 0.04).rotateX(-Math.PI / 2), std('cv' + i, { map: P.cover(i), roughness: 0.65, sheen: 0.4 })); q.position.set(x + w / 2, h + 0.008, z + d / 2); q.receiveShadow = true; group.add(q);
    });
    // 曲面の下を支える本の山
    for (const [x, z, top, w, d] of [[11, 15.5, 11.3, 1.8, 2], [12, 22.5, 10.55, 10.6, 6.2], [19.4, 25.6, 13.6, 2.2, 2], [23.2, 28, 11.9, 2.4, 2.2], [26, 33.6, 6.55, 3, 3], [43.5, 34, 3.2, 2.2, 1.8], [60.7, 42.6, 4.3, 2, 2.2], [57.4, 46.8, 3.4, 2.4, 2]]) stack(paint, r, x, z, top, w, d);
    // 奥の鉛筆立てと缶。道より手前には置かない
    // 始まりの足元が空の紺にならないよう、手前にも本の塔と鉛筆立てを立てる
    for (const [x, z, h, w] of [[2.4, 9.4, 12.2, 3.6], [-2.4, 13.6, 10.6, 3.4], [-4.5, 6.5, 13, 3], [3.6, 17, 7.5, 4], [16.5, -2.5, 12.4, 3.6], [19.5, 3, 9.8, 4], [17, 9.5, 7.6, 3.4]]) stack(paint, r, x, z, h, w, w * 0.8);
    cup(gloss, r, 6.4, 8.2, 1.5, 10.4, '#d8a12c'); cup(gloss, r, 17.5, 0.5, 1.7, 11.2, '#2f8a7a');
    // 使いかけの大きな消しゴム。道のくずの出どころ
    for (const [x, z, y, a] of [[23.8, 22, 12.2, 0.5], [20, 31.4, 10.6, -0.4]]) { stack(paint, r, x, z, y, 3, 2.4); paint.push(tint(at(box(2.6, 0.9, 1.3), [x, y + 0.45, z], [0, a, 0]), '#f6efea'), tint(at(box(1.5, 0.96, 1.36), [x + Math.cos(a) * 0.45, y + 0.46, z - Math.sin(a) * 0.45], [0, a, 0]), '#2f6fc0'), tint(at(box(1.54, 0.22, 1.4), [x + Math.cos(a) * 0.45, y + 0.46, z - Math.sin(a) * 0.45], [0, a, 0]), '#f4ead0')); }
    cup(gloss, r, 19, 8, 2.6, 10, '#2f7ac0'); cup(gloss, r, -5, 16, 2.4, 9, '#c43a30'); cup(gloss, r, 14, 36, 2.1, 6.5, '#3f9a58'); cup(gloss, r, 41, 21, 2.8, 7, '#8a4a9a'); cup(gloss, r, 70, 27, 2.2, 6, '#e8702c');
    for (const [x, z, h, w] of [[21, -2, 12, 4], [-4, 26, 7, 5], [3, 33, 5, 4.4], [34, 18, 9, 4.6], [52, 22, 5, 5], [33, 45, 3, 4], [66, 16, 9, 4], [28, 9, 8, 4.4], [72, 50, 3, 5], [42, 58, 2, 5]]) stack(paint, r, x, z, h, w, w * 0.75);
    // 机に散った文房具
    for (let k = 0; k < 40; k++) { const x = -10 + r() * 80, z = -6 + r() * 62, a = r() * TAU, l = 3 + r() * 4; gloss.push(...along(pencil(l, 0.2, COLORS[k % 7]), [x, DESK + 0.2, z], [x + Math.cos(a) * l, DESK + 0.2, z + Math.sin(a) * l])); }
    for (let k = 0; k < 24; k++) paint.push(tint(at(box(1.6, 0.6, 0.9), [-8 + r() * 76, DESK + 0.3, -4 + r() * 58], [0, r() * TAU, 0]), ['#f4ead0', '#e8a8b0', '#a8d0e8'][k % 3]));
    ['graph', 'note', 'drawing', 'test'].forEach((key, n) => {
      const sheets = []; for (let k = 0; k < 9; k++) sheets.push({ p: [-8 + r() * 76, DESK + 0.02 + (n * 9 + k) * 0.001, -4 + r() * 58], r: [-Math.PI / 2, 0, r() * TAU], s: key === 'drawing' ? [6, 4.5, 1] : [3.4 + r(), 4.4 + r(), 1] });
      group.add(many(new THREE.PlaneGeometry(1, 1), std('loose-' + key, { map: key === 'graph' ? P.graph().clone() : P[key](), roughness: 0.85 }), sheets));
    });
    // 本棚の背。はじめの眺めの奥
    { const shelf = new THREE.Group(); shelf.position.set(-9, 0, -9); shelf.rotation.y = FACE; group.add(shelf);
      const books = [], tones = ['#8e3530', '#2b5878', '#44734c', '#b8862f', '#653f73', '#c8702c', '#35707a'];
      for (let row = 0; row < 4; row++) {
        const y0 = row * 7.2;
        books.push(tint(at(box(44, 0.5, 3.4), [0, y0 + 0.25, 0]), '#7a4a28'));
        for (let x = -21; x < 21;) {
          const bw = 0.6 + r() * 0.9, bh = 4.4 + r() * 2, c = tones[Math.floor(r() * 7)], lean = r() < 0.08 ? 0.22 : 0;
          books.push(tint(at(box(bw * 0.94, bh, 2.4), [x + bw / 2, y0 + 0.5 + bh / 2, 0], [0, 0, lean]), c), tint(at(box(bw * 0.96, 0.22, 2.42), [x + bw / 2, y0 + 0.5 + bh * 0.76, 0], [0, 0, lean]), '#e8c56a'));
          x += bw + (lean ? 1 : 0.02) + (r() < 0.05 ? 1.6 : 0);
        }
      }
      shelf.add(joined(books, M.paint())); }
    // クレヨンの箱
    for (const [x, z, a] of [[39, 45, 0.2], [63, 30, -0.9]]) {
      const X = place([x, DESK, z], [0, a, 0]), list = [tint(at(box(8.6, 0.4, 5.2), [0, 0.2, 0]), '#e8b020'), tint(at(box(8.6, 0.9, 0.2), [0, 0.45, -2.6]), '#d8482e'), tint(at(box(8.6, 0.9, 0.2), [0, 0.45, 2.6]), '#d8482e')];
      for (let i = 0; i < 10; i++) { const u = -3.8 + i * 0.84, c = [...COLORS, '#3a3a48', '#f4ead0', '#7a4a28'][i]; list.push(tint(at(cyl(0.36, 0.36, 3.8, 10), [u, 0.75, 0], [Math.PI / 2, 0, 0]), c), tint(at(cyl(0.38, 0.38, 2.2, 10), [u, 0.75, 0], [Math.PI / 2, 0, 0]), '#f4ead0'), tint(at(new THREE.ConeGeometry(0.34, 0.7, 10), [u, 0.75, -2.2], [-Math.PI / 2, 0, 0]), c)); }
      for (const q of list) gloss.push(q.applyMatrix4(X));
    }
    // 三角定規、セロハンテープ、紙飛行機
    { const clear = std('clear', { color: '#8fe0c8', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
      for (const [x, z, a, l] of [[55, 33, 0.6, 7], [22, 44, -1.2, 6], [66, 45, 2.4, 6]]) {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(l, 0); sh.lineTo(0, l); sh.closePath(); const h = new THREE.Path(); h.moveTo(l * 0.2, l * 0.2); h.lineTo(l * 0.2, l * 0.52); h.lineTo(l * 0.52, l * 0.2); h.closePath(); sh.holes.push(h);
        const q = new THREE.Mesh(at(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }), [x, DESK + 0.2, z], [-Math.PI / 2, 0, a]), clear); q.receiveShadow = true; group.add(q);
      }
      for (const [x, z, rr] of [[61, 51, 2], [13, 27, 1.6], [67, 38, 2]]) {
        gloss.push(tint(at(new THREE.TorusGeometry(rr, 0.55, 10, 32), [x, DESK + 0.55, z], [Math.PI / 2, 0, 0]), '#d8c88a'), tint(at(new THREE.TorusGeometry(rr - 0.6, 0.2, 8, 32), [x, DESK + 0.55, z], [Math.PI / 2, 0, 0], [1, 1, 2.6]), '#2f7ac0'));
      }
      const fold = (pts, c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...pts, pts[0], pts[2], pts[1]].flat(), 3)); q.computeVertexNormals(); return tint(q, c); };
      const X = place([38, 0.2, 55], [0, 2.4, 0], 1.6);
      for (const q of [fold([[0, 0.9, 0], [4, 1.1, 0], [-0.6, 1.3, 2]], '#f4f0e4'), fold([[0, 0.9, 0], [-0.6, 1.3, -2], [4, 1.1, 0]], '#e8e2d0'), fold([[0, 0.9, 0], [-0.3, 0, 0], [4, 1.1, 0]], '#c8c4b8')]) paint.push(q.applyMatrix4(X)); }
    // ココア。湯気は朝まで
    { const x = 57, z = 57; gloss.push(tint(at(new THREE.CylinderGeometry(2.6, 2.4, 4.4, 28, 1, true), [x, 2.2, z]), '#f4ead0'), tint(at(new THREE.CylinderGeometry(2.45, 2.3, 4.4, 28, 1, true).scale(-1, 1, 1), [x, 2.2, z]), '#e0d4b8'), tint(at(new THREE.TorusGeometry(2.52, 0.14, 8, 36), [x, 4.4, z], [Math.PI / 2, 0, 0]), '#f4ead0'), tint(at(cyl(2.4, 2.4, 0.1, 28), [x, 3.6, z]), '#8a5a38'), tint(at(new THREE.TorusGeometry(1.2, 0.34, 8, 24, Math.PI), [x + 2.5, 2.3, z - 0.4], [0, 0, -Math.PI / 2]), '#f4ead0'), tint(at(cyl(2.62, 2.58, 0.9, 28), [x, 1.8, z]), '#2f7ac0'));
      const steam = Array.from({ length: 5 }, () => { const q = halo('#d8c8c0', 1.4, 0.1); group.add(q); return q; });
      anim.push((t) => steam.forEach((q, i) => { const k = (t * 0.18 + i / 5) % 1; q.position.set(x + Math.sin(t + i * 2) * 0.5, 4.5 + k * 4, z); q.material.opacity = Math.sin(k * Math.PI) * 0.16; q.scale.setScalar(1.6 + k * 2); })); }
    // 朝日。窓のほうから白く青い光が斜めに入り、机を横切って筆箱へ届く
    { const sunlit = pic('sunlit', 512, 512, (g) => { g.filter = 'blur(9px)'; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { g.fillStyle = '#ffffff'; g.fillRect(50 + i * 215, 30 + j * 155, 195, 135); } });
      const shaft = pic('shaft', 256, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); for (const [k, a] of [[0, 0], [0.5, 1], [1, 0]]) q.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, w, 0); for (const [k, a] of [[0, 0], [0.3, 1], [0.7, 0.7], [1, 0]]) e.addColorStop(k, `rgba(0,0,0,${a})`); g.fillStyle = e; g.fillRect(0, 0, w, h); });
      const add = (map) => new THREE.MeshBasicMaterial({ map, color: '#b8d4ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const m = add(sunlit), ms = add(shaft), put = (geo, mat, pos) => { const q = fx(new THREE.Mesh(geo, mat)); q.position.set(...pos); group.add(q); return q; };
      put(new THREE.PlaneGeometry(10.8, 3.9).rotateX(-Math.PI / 2), m, [49.5, 3.63, 48]);
      for (const [x, z, a, b] of [[50, 41, 20, 11], [40, 55, 18, 13]]) put(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), m, [x, 0.07, z]).rotation.y = -2.21;
      const dir = new THREE.Vector3(-12, -10, 14).normalize(), up = new THREE.Vector3(), eye = new THREE.Vector3(1, 0.98, 1); eye.addScaledVector(dir, -eye.dot(dir)).normalize(); up.crossVectors(eye, dir);
      for (const [off, wide] of [[-4.2, 1.6], [-0.4, 2.6], [3.6, 1.3]]) put(new THREE.PlaneGeometry(30, wide), ms, [50 + off * 0.72, 9, 43 - off * 0.72]).quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, up, eye));
      let k = 0;
      anim.push((t, w) => { if (w.t < 0.3) k = 0; k += ((w.done ? 1 : 0) - k) * 0.03; m.opacity = k * 0.22; ms.opacity = k * 0.26; });
      // 長い影を落とす、立った鉛筆
      cup(gloss, r, 54.5, 40.5, 1.3, 4.6, '#c43a50');
      for (const [x, z, h, c] of [[52, 41, 7, 0], [48.6, 40.4, 6.5, 3], [45.4, 42.6, 6, 1]]) { paint.push(tint(at(box(1.5, 0.7, 1.1), [x, 0.35, z], [0, 0.6, 0]), '#f4ead0')); gloss.push(...along(pencil(h, 0.3, COLORS[c]), [x, 0.6, z], [x + 0.3, h, z - 0.2])); } }
    // 地球儀のうしろは窓ぎわ。夜空と月と街の灯、揺れるカーテン
    { const night = pic('night', 1536, 800, (g, W, H, r) => {
        const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#060c2a'], [0.6, '#18306a'], [1, '#4a5c98']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,250,230,${0.3 + r() * 0.7})`; const z = 1 + r() ** 3 * 4; g.fillRect(r() * W, r() * H * 0.7, z, z); }
        const mx = W * 0.47, my = H * 0.46, glow = g.createRadialGradient(mx, my, 40, mx, my, 220); glow.addColorStop(0, 'rgba(200,220,255,.55)'); glow.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = glow; g.fillRect(mx - 220, my - 220, 440, 440);
        g.fillStyle = '#fdf6d8'; g.beginPath(); g.arc(mx, my, 68, 0, TAU); g.fill(); g.fillStyle = 'rgba(190,180,150,.4)'; for (const [x, y, z] of [[-20, -16, 17], [22, 8, 12], [-6, 28, 9]]) { g.beginPath(); g.arc(mx + x, my + y, z, 0, TAU); g.fill(); }
        for (const [base, hi, c] of [[0.7, 0.14, '#1a2452'], [0.8, 0.16, '#0c1232']]) for (let x = 0; x < W;) { const bw = 34 + r() * 70, y = H * (base - r() * hi); g.fillStyle = c; g.fillRect(x, y, bw, H - y);
          for (let yy = y + 10; yy < H - 12; yy += 24) for (let xx = x + 8; xx < x + bw - 12; xx += 18) if (r() < 0.34) { g.fillStyle = r() < 0.75 ? '#ffd478' : '#bfe4ff'; g.fillRect(xx, yy, 8, 11); }
          x += bw + 3; }
      });
      const W0 = -8.5, W1 = 15, wide = W1 - W0, cx = (W0 + W1) / 2, side = new THREE.Group(); side.position.set(59, DESK, 28); side.rotation.y = FACE; group.add(side);
      const dark = new THREE.MeshBasicMaterial({ map: night, fog: false }), day = new THREE.MeshBasicMaterial({ color: '#d8ecff', transparent: true, opacity: 0, fog: false, depthWrite: false });
      for (const [mat, z] of [[dark, 0], [day, 0.02]]) { const q = fx(new THREE.Mesh(new THREE.PlaneGeometry(wide, 12), mat)); q.position.set(cx, 6.8, z); side.add(q); }
      const wood = [tint(at(box(wide + 1, 0.8, 1.5), [cx, 0.4, 0.4]), '#e8e0d0'), tint(at(box(wide + 1, 0.5, 0.5), [cx, 12.9, 0.2]), '#e8e0d0'), tint(at(box(wide, 0.16, 0.2), [cx, 5.2, 0.14]), '#d8d0c4')];
      for (const x of [W0, -0.6, 7.2, W1]) wood.push(tint(at(box(0.36, 12.4, 0.4), [x, 6.8, 0.2]), '#e8e0d0'));
      side.add(joined(wood, M.paint()));
      const cloth = std('curtain', { color: '#5a78c0', roughness: 0.85, sheen: 1, emissive: lin('#101c48'), side: THREE.DoubleSide });
      const drapes = [[W0 - 0.2, 2.4, 0], [4.6, 2.6, 2.1]].map(([x0, w0, ph]) => { const geo = new THREE.PlaneGeometry(w0, 12, 24, 16), q = new THREE.Mesh(geo, cloth); q.position.set(x0 + w0 / 2, 6.9, 0.9); q.receiveShadow = true; q.frustumCulled = false; side.add(q); return { geo, base: geo.attributes.position.array.slice(), ph, w0 }; });
      const sway = (t) => { for (const { geo, base, ph, w0 } of drapes) { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], down = (6 - y) / 12, wave = Math.sin(t * 1.3 + ph + down * 2.6);
        a.setX(i, x * (1 - 0.3 * Math.sin(Math.PI * Math.min(1, down * 1.2))) + wave * down * 0.7); a.setZ(i, Math.sin(x / w0 * TAU * 3.5) * 0.28 + down * down * (0.9 + wave * 0.8)); } a.needsUpdate = true; geo.computeVertexNormals(); } };
      sway(0);
      const moonlit = fx(new THREE.Mesh(new THREE.PlaneGeometry(17, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: once('pic-sunlit'), color: '#5a86e8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); moonlit.position.set(63, 0.05, 38); moonlit.rotation.y = -2.21; group.add(moonlit);
      anim.push((t) => { const p = TIME.value; sway(t); dark.color.setScalar(1 + ease(1.6, 2.4, p) * 0.5); day.opacity = ease(2.3, 3, p); moonlit.material.opacity = 0.22 * (1 - ease(1.6, 2.6, p)); });
    }
    // 丸つけの済んだプリントと、紙に重しの消しゴム
    for (const [x, y, z, a] of [[5.4, 12.3, 8.6, 0.5], [33, 5.02, 27.5, -0.3]]) { stack(paint, r, x, z, y - 0.04, 3.2, 3.8); const q = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.5).rotateX(-Math.PI / 2), std('test', { map: P.test(), roughness: 0.85 })); q.position.set(x, y, z); q.rotation.y = a; q.receiveShadow = true; group.add(q); }
    // 顔を描いた消しゴム
    stack(paint, r, 15.5, 5.5, 12.6, 2.6, 2.4);
    gloss.push(tint(at(box(1.5, 1.9, 0.9), [15.5, 13.55, 5.5], [0, FACE, 0]), '#f4ead0'), tint(at(box(1.56, 0.9, 0.96), [15.5, 13.05, 5.5], [0, FACE, 0]), '#2f7ac0'));
    for (const s of [-0.28, 0.28]) gloss.push(tint(at(ball(0.09, 8, 6), [15.5 + 0.33 + s * 0.7, 14.05, 5.5 + 0.33 - s * 0.7]), '#2a2030'));
    gloss.push(tint(at(new THREE.TorusGeometry(0.2, 0.035, 6, 16, Math.PI), [15.83, 13.86, 5.83], [0, FACE, Math.PI]), '#c43a30'));
    // 折り鶴
    stack(paint, r, 4.5, 24, 10.2, 2.4, 2.2);
    { const tri = (a, b, c, col) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); q.computeVertexNormals(); return tint(q, col); };
      const X = place([4.5, 10.2, 24], [0, FACE * 1.5, 0], 1.5);
      for (const q of [tri([-0.3, 0.45, 0], [0.3, 0.45, 0], [0, 0.15, 0.25], '#e8604a'), tri([-0.3, 0.45, 0], [0.3, 0.45, 0], [0, 0.15, -0.25], '#d84a3a'), tri([-0.25, 0.45, 0], [0.25, 0.45, 0], [-0.1, 1.15, 0.85], '#f0785a'), tri([-0.25, 0.45, 0], [0.25, 0.45, 0], [-0.1, 1.15, -0.85], '#f0785a'), tri([0.28, 0.46, 0], [0.12, 0.3, 0.08], [0.95, 1, 0], '#e8604a'), tri([-0.28, 0.46, 0], [-0.12, 0.3, 0.08], [-0.85, 0.95, 0], '#e8604a'), tri([-0.85, 0.95, 0], [-0.7, 0.82, 0], [-1.1, 0.76, 0], '#d84a3a')]) paint.push(q.applyMatrix4(X)); }
    // 目覚まし時計。針は進み具合で朝へ
    stack(paint, r, 3.6, 13.6, 11.4, 3, 2.8);
    const clockG = new THREE.Group(); clockG.position.set(3.6, 13, 13.6); clockG.rotation.y = FACE; group.add(clockG);
    clockG.add(joined([tint(at(cyl(1.5, 1.5, 0.8, 40), [0, 0, 0], [Math.PI / 2, 0, 0]), '#c43a30'), tint(at(cyl(1.28, 1.28, 0.82, 40), [0, 0, 0], [Math.PI / 2, 0, 0]), '#fbf6e8'), tint(at(cyl(0.3, 0.4, 0.5, 10), [-0.8, -1.4, 0], [0, 0, -0.5]), '#d8a94e'), tint(at(cyl(0.3, 0.4, 0.5, 10), [0.8, -1.4, 0], [0, 0, 0.5]), '#d8a94e'), tint(at(ball(0.55, 16, 10), [-0.95, 1.45, 0], [0, 0, 0.5], [1, 0.6, 1]), '#d8a94e'), tint(at(ball(0.55, 16, 10), [0.95, 1.45, 0], [0, 0, -0.5], [1, 0.6, 1]), '#d8a94e'), ...Array.from({ length: 12 }, (_, i) => tint(at(box(0.08, i % 3 ? 0.14 : 0.28, 0.02), [Math.sin(i * TAU / 12) * 1.05, Math.cos(i * TAU / 12) * 1.05, 0.42], [0, 0, -i * TAU / 12]), '#3a2a28'))], M.gloss()));
    const hands = [[0.72, 0.13], [1.05, 0.08]].map(([l, w]) => { const q = new THREE.Group(); q.add(joined([tint(at(box(w, l, 0.04), [0, l / 2 - 0.08, 0]), '#2a2030')], M.paint())); q.position.z = 0.46; clockG.add(q); return q; });
    // 電気スタンド。夜の月
    const lamp = [], LP = [-6, 20.5, 2.5];
    lamp.push(tint(tube([[-14, DESK, 6], [-15, 14, 6], [-12, 23, 3], LP], 0.32, 40, 10), '#2f6a5a'), tint(at(cyl(2.6, 3, 0.8, 32), [-14, DESK + 0.4, 6]), '#2f6a5a'), tint(at(new THREE.ConeGeometry(2.6, 2.6, 36, 1, true), [LP[0] + 0.5, LP[1] - 0.5, LP[2] + 0.5], [-0.5, 0, 0.5]), '#3f8a70'));
    group.add(joined(lamp, std('lampshade', { vertexColors: true, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })));
    const moon = new THREE.Mesh(ball(1.15, 24, 16), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffe2a8'), emissiveIntensity: 2.2 })); moon.position.set(LP[0] + 1, LP[1] - 1.4, LP[2] + 1); group.add(moon);
    const aura = halo('#ffc870', 5, 0.55); aura.position.copy(moon.position); group.add(aura);
    // 朝の窓
    const frame = [];
    const WX = 30, WZ = -12, win = new THREE.Group(); win.position.set(WX, 8, WZ); win.rotation.y = FACE * 0.4; group.add(win);
    const pane = new THREE.MeshBasicMaterial({ color: '#16204a', fog: false }), pm = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), pane); win.add(pm);
    for (let i = -1; i <= 1; i++) frame.push(tint(at(box(0.5, 10.6, 0.5), [i * 7, 0, 0.1]), '#e8dcc0'));
    for (let i = -1; i <= 1; i++) frame.push(tint(at(box(14.6, 0.5, 0.5), [0, i * 5, 0.12]), '#e8dcc0'));
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) frame.push(tint(at(cyl(0.6, 0.75, 11.6, 10), [s * (7.6 + k * 0.6), -0.3, 0.3 + (k & 1) * 0.4]), k & 1 ? '#3a5a8a' : '#2e4a78'));
    win.add(joined(frame, M.paint()));
    const star = fx(new THREE.Mesh(box(2.2, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: '#fff6d0', transparent: true, fog: false }))); star.rotation.z = -0.45; win.add(star);
    const dawn = halo('#ffb060', 9, 0); dawn.position.set(0, -3, 0.6); win.add(dawn);
    const NIGHT = lin('#101a40'), PRE = lin('#7a5a98'), DAY = lin('#ffe6b0');
    anim.push((t, w) => {
      const p = TIME.value; pane.color.copy(NIGHT).lerp(PRE, ease(0.6, 2, p)).lerp(DAY, ease(2, 3, p)); dawn.material.opacity = ease(1.6, 3, p) * 0.8;
      const q = (t % 7) / 1.2; star.visible = q < 1 && p < 2; star.position.set(5 - q * 8, 3.6 - q * 3.6, 0.2); star.material.opacity = Math.sin(Math.min(1, q) * Math.PI);
      const off = ease(2.4, 3, p); moon.material.emissiveIntensity = 2.2 * (1 - off) + 0.05; aura.material.opacity = 0.55 * (1 - off);
      const hour = 11 + p * 2.3; hands[0].rotation.z = -hour / 12 * TAU; hands[1].rotation.z = -(hour % 1) * TAU;
    });
    // 絵の具の水入れ。倒れて水たまりの元になる
    { const jar = new THREE.Group(); jar.position.set(34.5, 7.4, 28.6); jar.rotation.set(1.25, 0, 0.3); group.add(jar);
      stack(paint, r, 34.5, 28.4, 6, 3.4, 3);
      jar.add(joined([tint(new THREE.CylinderGeometry(1.35, 1.2, 2.6, 24, 1, true), '#bfe0ec'), tint(at(new THREE.TorusGeometry(1.35, 0.11, 8, 30), [0, 1.3, 0], [Math.PI / 2, 0, 0]), '#eaf6fa'), tint(at(cyl(1.2, 1.2, 0.1, 24), [0, -1.3, 0]), '#8ab8d0')], std('jar', { vertexColors: true, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.55, side: THREE.DoubleSide })));
      gloss.push(...along([tint(at(cyl(0.11, 0.11, 4, 8), [0, 2, 0]), '#e8702c'), tint(at(cyl(0.16, 0.12, 0.5, 8), [0, 4.2, 0]), '#c8ccd4'), tint(at(new THREE.ConeGeometry(0.2, 0.7, 10), [0, 4.8, 0]), '#2f7ac0')], [36, 6.3, 29.6], [40.5, 6.3, 29])); }
    group.add(joined(paint, M.paint()), joined(gloss, M.gloss()));
    // 図鑑から起きる町。玉が頁に来ると、奥の頁から順に立つ
    for (const [x, w] of [[5.6, 4], [15.2, 4]]) { paint.push(tint(at(box(w, 0.14, 2.6), [x, 10.52, 17.9]), '#e8dcb8')); stack(paint, r, x, 17.9, 10.45, w * 0.7, 1.8); }
    const town = [];
    // [x, z, 立つ順, 部品, ...寸法と色]。玉の通る列 (x=11 と z=22.5) は空ける
    [[5.9, 17.2, 0, 'skyline', 4.6, 4.8, '#5a74a8'], [15.8, 17.2, 0.05, 'skyline', 4.4, 4.4, '#6a80b0'], [6.4, 18.3, 0.2, 'skyline', 3.6, 3.2, '#c08aa0'], [15.9, 18.4, 0.25, 'skyline', 3.4, 2.9, '#c89a90'],
      [15.9, 20.2, 0.35, 'clock'], [8.2, 20.4, 0.55, 'lookout'],
      [6.1, 19.5, 0.7, 'house', 1.6, 3.6, '#f0b890', '#c43a30'], [9.2, 19.3, 0.8, 'house', 1.3, 2.6, '#a8d0e8', '#8a3a50'], [14.1, 19.3, 0.9, 'house', 1.3, 2.7, '#f8d870', '#2f7ac0'], [17.4, 19.8, 1, 'house', 1.2, 3.8, '#e8a8b0', '#3f7a4a'],
      [6.5, 21.4, 1.1, 'house', 1.5, 2.5, '#f4ead0', '#3f7a4a'], [6.3, 23.9, 1.2, 'house', 1.4, 2.1, '#f8d870', '#c43a30'],
      [8.9, 23.2, 1.3, 'round', 2.2], [8.5, 24.2, 1.4, 'fir', 1.9], [12.9, 19.6, 1.35, 'round', 1.7], [4.5, 22, 1.45, 'fir', 2.6], [17.6, 21.2, 1.5, 'fir', 1.9]].forEach(([x, z, lag, kind, ...args]) => {
      const onPage = z >= 19 && x >= 6, hinge = new THREE.Group(), inner = new THREE.Group(), list = [], lamp = [];
      hinge.position.set(x, onPage ? 11.3 : z > 20 ? 11 : 10.58, z); hinge.rotation.y = FACE * 0.6; hinge.add(inner); group.add(hinge);
      PIECE[kind](list, lamp, ...args);
      if (kind === 'clock') inner.position.y = -0.02, hinge.scale.setScalar(0.92);
      inner.add(joined(list.map((g) => tint2(g)), M.paint())); if (lamp.length) inner.add(new THREE.Mesh(mergeGeometries(lamp), M.lit()));
      // 頁に貼ったのりしろと、点線の折り筋
      const w = kind === 'skyline' ? args[0] : kind === 'house' ? args[0] + 0.3 : kind === 'round' || kind === 'fir' ? 0.9 : 1.8, tab = [tint(at(box(w * 0.8, 0.04, 0.42), [0, 0.02, 0.3]), '#dcc898')];
      for (let u = -w / 2 - 0.4; u <= w / 2 + 0.4; u += 0.26) tab.push(tint(at(box(0.15, 0.03, 0.05), [u, 0.05, 0.02]), '#7a5a48'));
      hinge.add(joined(tab, M.paint())); inner.visible = false; town.push({ inner, lag, k: 0 });
    });
    let open = -1;
    anim.push((t, w) => {
      const b = w.ball; if (w.t < 0.3) open = -1; if (open < 0 && b.z > 17.6 && b.x < 20 && b.y < 13) open = w.t;
      for (const q of town) { const k = open < 0 || w.done ? Math.max(0, q.k - 0.012) : ease(0, 1, w.t - open - q.lag); q.k = k; q.inner.visible = k > 0.01; q.inner.scale.y = mix(0.3, 1, k); q.inner.rotation.x = -(Math.PI / 2 - 0.04) * (1 - k) + Math.sin(k * Math.PI) * 0.14; }
    });
    // 絵の具の水を通ったあと、玉が青い線を引く。朝になっても残る
    const trail = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2), std('trail', { color: '#1f7ac8', emissive: lin('#1090ff'), emissiveIntensity: 0.3, roughness: 0.12, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -4 }), 900); trail.count = 0; trail.frustumCulled = false; group.add(trail);
    // 朝の机で跡が光って見えるように、外側ににじみを重ねる
    const soft = pic('soft', 64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const shine = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: '#2aa8ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5 }), 900); shine.count = 0; shine.frustumCulled = false; group.add(fx(shine));
    let n = 0, wet = false, last = [0, 0];
    anim.push((t, w) => {
      const b = w.ball; if (w.t < 0.3) { n = 0; wet = false; trail.count = 0; shine.count = 0; }
      const am = ease(2.4, 3, TIME.value); trail.material.emissiveIntensity = 0.3 + 2 * am; shine.material.opacity = 0.05 + 0.4 * am;
      if (b.wet > 0) wet = true;
      if (wet && b.ground && !b.dead && b.mat !== 'vine' && b.mat !== 'tray' && Math.hypot(b.x - last[0], b.z - last[1]) > 0.16 && n < 900) {
        const q = 1.15 - 0.55 * Math.min(1, n / 700); last = [b.x, b.z]; trail.setMatrixAt(n++, place([b.x, b.y - 0.29, b.z], [0, 0, 0], q)); trail.count = n; trail.instanceMatrix.needsUpdate = true; shine.setMatrixAt(n - 1, O.matrix); shine.count = n; shine.instanceMatrix.needsUpdate = true;
      }
    });
  },
};
