// 「町の小さな映画館、最後の一本」の見た目。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, box, cyl, shade } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

const once = (f) => { const c = new Map(); return (k) => c.get(k) ?? c.set(k, f(k)).get(k); };
const flat = once((c) => phys({ color: c, roughness: 0.82, side: THREE.DoubleSide }));
const gloss = once((c) => phys({ color: c, roughness: 0.3, clearcoat: 0.8, metalness: 0.2 }));
const brass = phys({ color: '#d9a94a', metalness: 1, roughness: 0.28 });
const glow = once((k) => { const [c, i] = k.split('|'); return new THREE.MeshStandardMaterial({ color: '#000', emissive: lin(c), emissiveIntensity: +i }); });
const fxMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

// 幾何を置き場所ごと複製して、素材ごとに 1 つにまとめる
function batch() {
  const by = new Map(), o = new THREE.Object3D();
  return {
    add(g, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
      const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(o.matrix);
      for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n);
      (by.get(m) || by.set(m, []).get(m)).push(q);
    },
    flush(parent, cast = true) {
      for (const [m, list] of by) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = cast; mesh.receiveShadow = true; if (m.blending === THREE.AdditiveBlending) mesh.userData.fx = true; parent.add(mesh); }
      by.clear();
    },
  };
}
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), BALL = new THREE.SphereGeometry(1, 12, 8), CONE = new THREE.ConeGeometry(1, 1, 8);
// 小さいものは面を減らす
const PIN = new THREE.CylinderGeometry(1, 1, 1, 5), DOT = new THREE.IcosahedronGeometry(1, 0);
const block = (b, w, h, d, m, x, y, z, ry = 0, rz = 0) => b.add(BOX, m, x, y, z, 0, ry, rz, w, h, d);
const rod = (b, r, h, m, x, y, z, rx = 0, rz = 0) => b.add(r < 0.14 ? PIN : CYL, m, x, y, z, rx, 0, rz, r, h, r);
const orb = (b, r, m, x, y, z, sy = 1) => b.add(r < 0.18 ? DOT : BALL, m, x, y, z, 0, 0, 0, r, r * sy, r);
const poly = (pts, depth = 0.1) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false, curveSegments: 8 });

const card = (text, w, h, o = {}) => canvasTex(512, (g, s) => {
  g.fillStyle = o.bg || '#14110f'; g.fillRect(0, 0, s, s);
  g.strokeStyle = o.fg || '#efe6d0'; g.lineWidth = 10; g.strokeRect(22, 22, s - 44, s - 44); g.lineWidth = 3; g.strokeRect(40, 40, s - 80, s - 80);
  g.fillStyle = o.fg || '#efe6d0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = text.split('/'), fs = Math.min(92, (s - 100) / Math.max(...lines.map((l) => l.length)) * (h / w < 0.7 ? 1.0 : 1.1));
  g.save(); g.translate(s / 2, s / 2); g.scale(1, w / h); g.font = `bold ${fs}px serif`;
  lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * fs * 1.25)); g.restore();
});
const signMesh = (text, w, h, o) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: card(text, w, h, o), roughness: 0.8, emissive: '#fff', emissiveMap: card(text, w, h, o), emissiveIntensity: o?.lit ?? 0.15 }));

// 床の絵。色は頂点色ではなく絵の中で決める
// 継ぎ目なく並ぶように、はみ出した分を反対側にも描く
const wrap = (g, s, x, y, k, draw) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) if (x + dx > -k && x + dx < s + k && y + dy > -k && y + dy < s + k) draw(x + dx, y + dy); };
const blot = (g, s, r, n, k0, k1, colors) => { for (let i = 0; i < n; i++) { const x = r() * s, y = r() * s, k = k0 + r() * (k1 - k0), c = colors[i % colors.length]; wrap(g, s, x, y, k, (X, Y) => { const q = g.createRadialGradient(X, Y, 0, X, Y, k); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(X - k, Y - k, k * 2, k * 2); }); } };
const speck = (g, s, r, n, a = 0.16) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${a * r()})`; g.fillRect(r() * s, r() * s, 1 + r() * 4, 1 + r() * 3); } };
const cracks = (g, s, r, n, c = 'rgba(0,0,0,.4)') => { g.strokeStyle = c; g.lineWidth = 2; for (let i = 0; i < n; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += r() * 36 - 14; y += r() * 30 - 12; g.lineTo(x, y); } g.stroke(); } };
// 大きさのそろわない丸石。左上が光り、右下に影
const stones = (g, s, r, rows, wide, gap, colorOf) => {
  const hs = Array.from({ length: rows }, () => 0.6 + r() * 0.8), sum = hs.reduce((a, b) => a + b, 0); let y = 0;
  for (const hh of hs) {
    const h = hh / sum * s; let x = r() * 80; const x0 = x;
    while (x < x0 + s - 20) {
      let w = wide * (0.55 + r() * 1.0); if (x0 + s - x - w < wide * 0.5) w = x0 + s - x;
      const cx = x + w / 2, cy = y + h / 2 + r() * 8 - 4, a = w / 2 - gap, b = h / 2 - gap, pts = Array.from({ length: 10 }, (_, i) => { const t = i / 10 * 6.283, k = 0.86 + r() * 0.2, c = Math.cos(t), d = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** 0.65 * a * k, Math.sign(d) * Math.abs(d) ** 0.65 * b * k]; });
      const col = colorOf(r);
      wrap(g, s, cx, cy, w, (X, Y) => {
        const path = (dx, dy, k) => { g.beginPath(); for (let i = 0; i <= 10; i++) { const [px, py] = pts[i % 10], [qx, qy] = pts[(i + 1) % 10]; const mx = X + dx + (px + qx) / 2 * k, my = Y + dy + (py + qy) / 2 * k; i ? g.quadraticCurveTo(X + dx + px * k, Y + dy + py * k, mx, my) : g.moveTo(mx, my); } };
        path(5, 7, 1); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill();
        path(0, 0, 1); g.fillStyle = col; g.fill();
        const q = g.createLinearGradient(X - a, Y - b, X + a, Y + b); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(0.45, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = q; g.fill();
      });
      x += w;
    }
    y += h;
  }
};
const grey_ = (v, t = 0) => `rgb(${v | 0},${v | 0},${v + t | 0})`;

const FLOORS = {
  parlor: (g, s, r) => { // 欠けた大理石の市松、真鍮の目地
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * s / 4, y = j * s / 4, k = s / 4, dark = (i + j) % 2; g.save(); g.beginPath(); g.rect(x, y, k, k); g.clip();
      g.fillStyle = dark ? '#5a241c' : '#e4d0a8'; g.fillRect(x, y, k, k); for (let n = 0; n < 26; n++) disc(g, x + r() * k, y + r() * k, 8 + r() * 30, dark ? 'rgba(140,60,40,.14)' : 'rgba(160,120,80,.1)');
      g.strokeStyle = dark ? 'rgba(236,200,170,.42)' : 'rgba(120,90,70,.4)'; for (let n = 0; n < 5; n++) { g.lineWidth = 0.8 + r() * 2.5; let px = x + r() * k, py = y; g.beginPath(); g.moveTo(px, py); while (py < y + k) { px += r() * 40 - 14; py += 8 + r() * 26; g.lineTo(px, py); } g.stroke(); }
      const q = g.createLinearGradient(x, y, x + k, y + k); q.addColorStop(0.2, 'rgba(255,255,255,0)'); q.addColorStop(0.42, 'rgba(255,250,235,.22)'); q.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, y, k, k);
      if (r() < 0.45) { const cx = x + (r() < 0.5 ? 0 : k), cy = y + (r() < 0.5 ? 0 : k); g.fillStyle = '#2a1810'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx > x ? -1 : 1) * (14 + r() * 30), cy); g.lineTo(cx, cy + (cy > y ? -1 : 1) * (10 + r() * 26)); g.fill(); }
      g.restore(); g.strokeStyle = '#a87a30'; g.lineWidth = 7; g.strokeRect(x, y, k, k); g.strokeStyle = '#f0d088'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, k - 6, k - 6); }
    speck(g, s, r, 3000);
  },
  cloth: (g, s, r) => { // 毛足のある赤いじゅうたん。真ん中は踏まれてすり切れている
    g.fillStyle = '#7c1422'; g.fillRect(0, 0, s, s);
    blot(g, s, r, 60, 50, 170, ['rgba(40,0,10,.35)', 'rgba(170,40,50,.3)']);
    g.lineWidth = 4; g.strokeStyle = 'rgba(214,160,74,.62)';
    for (const [cx, cy, k] of [[s / 2, s / 2, 1], [0, 0, 0.55]]) wrap(g, s, cx, cy, 300, (X, Y) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X + Math.cos(a - 0.5) * 210 * k, Y + Math.sin(a - 0.5) * 210 * k, X + Math.cos(a + 0.1) * 250 * k, Y + Math.sin(a + 0.1) * 250 * k, X + Math.cos(a) * 130 * k, Y + Math.sin(a) * 130 * k); g.stroke(); disc(g, X + Math.cos(a + 0.39) * 225 * k, Y + Math.sin(a + 0.39) * 225 * k, 9 * k, '#b8843a'); } disc(g, X, Y, 26 * k, '#c8954a'); disc(g, X, Y, 13 * k, '#5a0a14'); });
    for (let i = 0; i < 26000; i++) { const x = r() * s, y = r() * s; g.fillStyle = ['rgba(30,0,6,.5)', 'rgba(220,80,80,.3)', 'rgba(255,170,130,.18)', 'rgba(60,0,14,.45)'][i % 4]; g.fillRect(x, y, 2, 4 + r() * 5); }
    for (let i = 0; i < 70; i++) { const x = r() * s, y = s * 0.75 + (r() - 0.5) * 210; wrap(g, s, x, y, 90, (X, Y) => { g.fillStyle = 'rgba(205,140,120,.09)'; g.beginPath(); g.ellipse(X, Y, 40 + r() * 50, 16 + r() * 26, 0, 0, 7); g.fill(); }); }
  },
  station: (g, s, r) => { // 灰色の舞台板
    for (let i = 0; i < 8; i++) { const v = 118 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(0, i * s / 8, s, s / 8 - 3); g.fillStyle = '#333'; g.fillRect(0, i * s / 8 + s / 8 - 3, s, 3); const x = r() * s; g.fillRect(x, i * s / 8, 3, s / 8); for (const dx of [-9, 9]) { g.beginPath(); g.arc(x + dx, i * s / 8 + 14, 3, 0, 7); g.fill(); } }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},.15)`; g.fillRect(r() * s, r() * s, 1 + r() * 30, 1.5); }
  },
  fair: (g, s, r) => { // ぬれた丸石だたみ（白黒）
    g.fillStyle = '#1e1e22'; g.fillRect(0, 0, s, s); speck(g, s, r, 5000, 0.4);
    stones(g, s, r, 8, 140, 5, (q) => grey_(62 + q() ** 1.6 * 118, 3));
    blot(g, s, r, 40, 30, 130, ['rgba(0,0,0,.34)', 'rgba(255,255,255,.1)']);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.45})`; g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * 6, 1 + r() * 1.6, -0.4, 0, 7); g.fill(); }
    speck(g, s, r, 4000, 0.3); cracks(g, s, r, 14);
  },
  tower: (g, s, r) => { // 青一色の波の板
    g.fillStyle = '#1b4470'; g.fillRect(0, 0, s, s); g.lineWidth = 6;
    for (let j = 0; j < 9; j++) { g.strokeStyle = j % 2 ? '#8cc6e8' : '#3f86b8'; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, (j + 0.5) * s / 9 + Math.sin(x / s * Math.PI * 8 + j * 1.3) * 16); g.stroke(); }
  },
  court: (g, s, r) => { // 欠けと汚れのある切り石（白黒）
    g.fillStyle = '#34343a'; g.fillRect(0, 0, s, s);
    stones(g, s, r, 7, 150, 3, (q) => grey_(108 + q() * 42, 4));
    blot(g, s, r, 70, 30, 150, ['rgba(20,20,24,.3)', 'rgba(255,255,255,.1)', 'rgba(40,36,30,.24)']);
    speck(g, s, r, 9000, 0.34); cracks(g, s, r, 26);
    for (let i = 0; i < 160; i++) disc(g, r() * s, r() * s, 1 + r() * 4, r() < 0.6 ? 'rgba(20,20,22,.5)' : 'rgba(255,255,255,.3)');
  },
  lawn: (g, s, r) => { // 古いカラー映画の、深くにじむ草地
    g.fillStyle = '#3c6e30'; g.fillRect(0, 0, s, s);
    blot(g, s, r, 110, 60, 200, ['rgba(20,64,44,.55)', 'rgba(128,140,40,.42)', 'rgba(52,110,44,.5)', 'rgba(150,104,40,.24)']);
    g.lineCap = 'round';
    for (let i = 0; i < 2400; i++) { const x = r() * s, y = r() * s, c = ['#6c9a3a', '#24502c', '#90ac48', '#3f7a38', '#1c4430'][i % 5]; g.strokeStyle = c; for (let k = 0; k < 4; k++) { g.lineWidth = 1.5 + r() * 3; const dx = k * 5 - 8 + r() * 4; g.beginPath(); g.moveTo(x + dx * 0.4, y); g.quadraticCurveTo(x + dx, y - 9, x + dx * 1.7 + r() * 6 - 3, y - 14 - r() * 16); g.stroke(); } }
    for (let n = 0; n < 26; n++) { const x = r() * s, y = r() * s, c = ['#c43c54', '#dca034', '#d07898', '#efe4c4', '#5878a8'][n % 5]; for (let i = 0; i < 14; i++) { const px = x + (r() - 0.5) * 110, py = y + (r() - 0.5) * 80, k = 4 + r() * 5; wrap(g, s, px, py, 20, (X, Y) => { disc(g, X + 3, Y + 4, k * 1.2, 'rgba(10,30,14,.4)'); for (let q = 0; q < 5; q++) disc(g, X + Math.cos(q * 1.257) * k * 0.8, Y + Math.sin(q * 1.257) * k * 0.8, k * 0.7, c); disc(g, X, Y, k * 0.45, '#6a3410'); }); } }
    speck(g, s, r, 5000, 0.22);
  },
  floor: (g, s, r) => { // 踏み固めた土の道と小石
    g.fillStyle = '#845a3e'; g.fillRect(0, 0, s, s);
    blot(g, s, r, 110, 40, 180, ['rgba(110,56,30,.45)', 'rgba(230,180,120,.45)', 'rgba(150,90,50,.4)', 'rgba(90,100,40,.16)']);
    for (let i = 0; i < 240; i++) { const x = r() * s, y = r() * s, k = 3 + r() ** 3 * 24, v = r(); wrap(g, s, x, y, 40, (X, Y) => { g.fillStyle = 'rgba(70,30,12,.5)'; g.beginPath(); g.ellipse(X + k * 0.35, Y + k * 0.45, k, k * 0.7, 0, 0, 7); g.fill(); g.fillStyle = v < 0.5 ? '#c89868' : v < 0.8 ? '#9a6c4c' : '#e4c498'; g.beginPath(); g.ellipse(X, Y, k, k * 0.72, v * 3, 0, 7); g.fill(); disc(g, X - k * 0.3, Y - k * 0.25, k * 0.3, 'rgba(255,240,210,.45)'); }); }
    speck(g, s, r, 12000, 0.3); cracks(g, s, r, 20, 'rgba(90,44,20,.45)');
  },
  sweets: (g, s, r) => { // 谷の展望台（目地に苔のある敷石）
    g.fillStyle = '#4a2a1c'; g.fillRect(0, 0, s, s); speck(g, s, r, 4000, 0.4); blot(g, s, r, 30, 20, 60, ['rgba(96,120,48,.8)']);
    stones(g, s, r, 6, 200, 6, (q) => ['#b86a48', '#a85a40', '#c88458', '#96503c', '#bc7a5c'][q() * 5 | 0]);
    blot(g, s, r, 60, 30, 130, ['rgba(70,26,16,.28)', 'rgba(255,200,150,.2)']); speck(g, s, r, 9000, 0.25); cracks(g, s, r, 18);
  },
  table: (g, s, r) => { // 桟敷の寄せ木
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const h = (i + j) % 2; g.fillStyle = h ? '#8a5230' : '#6b3c22'; g.fillRect(i * s / 8, j * s / 8, s / 8, s / 8); g.strokeStyle = 'rgba(40,18,6,.55)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); if (h) { g.moveTo(i * s / 8, j * s / 8 + k * s / 32); g.lineTo((i + 1) * s / 8, j * s / 8 + k * s / 32); } else { g.moveTo(i * s / 8 + k * s / 32, j * s / 8); g.lineTo(i * s / 8 + k * s / 32, (j + 1) * s / 8); } g.stroke(); } }
    g.strokeStyle = '#d9a94a'; g.lineWidth = 5; g.strokeRect(6, 6, s - 12, s - 12);
  },
};
// 土の断面。草の根が垂れる黒土、小石の混じる赤土、明るい砂、岩の層
function soilCut(g, w, h, r) {
  const edge = (y, amp, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); let v = y; for (let x = 0; x <= w + 32; x += 32) { v += (y - v) * 0.5 + (r() - 0.5) * amp; g.lineTo(x, v); } g.lineTo(w, h); g.fill(); };
  const stone = (x, y, k, c) => { const n = 7, P = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, d = k * (0.75 + r() * 0.4); return [Math.cos(a) * d * 1.35, Math.sin(a) * d * 0.85]; });
    for (const [dx, dy, f] of [[3, 7, '#140a05'], [0, 0, c]]) { g.fillStyle = f; g.beginPath(); P.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](x + px + dx, y + py + dy)); g.fill(); }
    g.strokeStyle = 'rgba(255,240,214,.8)'; g.lineWidth = 3; g.beginPath(); P.slice(4).forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](x + px * 0.8, y + py * 0.8)); g.stroke(); };
  const grain = (y0, y1, n, c) => { for (let i = 0; i < n; i++) disc(g, r() * w, y0 + r() * (y1 - y0), 1 + r() * 2.2, c); };
  g.fillStyle = '#3a2014'; g.fillRect(0, 0, w, h); grain(20, 130, 900, 'rgba(176,120,80,.55)');
  edge(130, 20, '#8a4a28'); grain(140, 240, 900, 'rgba(50,20,8,.5)');
  for (let x = 30; x < w; x += 60 + r() * 120) stone(x, 165 + r() * 55, 10 + r() ** 2 * 22, r() < 0.5 ? '#c8b090' : '#9a8068');
  edge(248, 16, '#d8aa6a'); grain(256, 310, 1100, 'rgba(120,70,30,.6)');
  edge(302, 18, '#5a4a40'); for (let x = 0; x < w; x += 70 + r() * 60) stone(x, 345 + r() * 24, 30 + r() * 16, r() < 0.5 ? '#8a7a6c' : '#6e6054');
  g.lineCap = 'round';
  const root = (x, y, a, len, t) => { if (t < 1.2) return; const nx = x + Math.sin(a) * len, ny = y + Math.cos(a) * len; g.strokeStyle = '#e8cfa0'; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + nx) / 2 + (r() - 0.5) * 18, (y + ny) / 2, nx, ny); g.stroke(); root(nx, ny, a + (r() - 0.5) * 0.9, len * 0.8, t * 0.65); if (r() < 0.6) root(nx, ny, a + (r() < 0.5 ? -1 : 1), len * 0.6, t * 0.45); };
  for (let x = 20; x < w; x += 40 + r() * 70) root(x, 30, (r() - 0.5) * 0.5, 30 + r() * 34, 3.5 + r() * 4);
  g.fillStyle = '#44702e'; g.fillRect(0, 0, w, 26);
  for (let x = 0; x < w; x += 7) { const len = 34 + r() ** 2 * 46; g.fillStyle = ['#2c5428', '#44702e', '#86a83c'][r() * 3 | 0]; g.beginPath(); g.moveTo(x - 7, 18); g.lineTo(x + 7, 18); g.lineTo(x + r() * 16 - 8, len); g.fill(); }
}
const SIDES = {
  parlor: (g, s) => { g.fillStyle = '#3e1d18'; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { g.strokeStyle = '#8a5a30'; g.lineWidth = 8; g.strokeRect(i * s / 8 + 10, 40, s / 8 - 20, s - 80); } g.fillStyle = '#d9a94a'; g.fillRect(0, 0, s, 26); },
  cloth: (g, s) => { for (let x = 0; x < s; x += 4) { g.fillStyle = `hsl(352,70%,${18 + Math.sin(x / s * Math.PI * 24) * 9}%)`; g.fillRect(x, 0, 4, s); } g.fillStyle = '#d9a94a'; g.fillRect(0, 0, s, 30); },
  station: (g, s, r) => { for (let i = 0; i < 10; i++) { const v = 70 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * s / 10, 0, s / 10 - 6, s - r() * 60); } g.fillStyle = '#bbb'; g.fillRect(0, 0, s, 24); },
  fair: (g, s) => { g.fillStyle = '#222'; g.fillRect(0, 0, s, s); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { g.fillStyle = (i + j) % 3 ? '#777' : '#999'; g.fillRect((i + (j % 2) * 0.5) * s / 5, j * s / 8, s / 5 - 7, s / 8 - 7); } },
  tower: (g, s) => { g.fillStyle = '#0f2a48'; g.fillRect(0, 0, s, s); for (let j = 0; j < 5; j++) { g.fillStyle = ['#2d6f9e', '#3f8cc0', '#1d5580'][j % 3]; g.beginPath(); g.moveTo(0, s); for (let x = 0; x <= s; x += 8) g.lineTo(x, j * s / 5 + 40 - Math.abs(Math.sin(x / s * Math.PI * 6 + j)) * 36); g.lineTo(s, s); g.fill(); } },
  court: (g, s, r) => { g.fillStyle = '#444'; g.fillRect(0, 0, s, s); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const v = 100 + r() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i + (j % 2) * 0.5) * s / 4, j * s / 5, s / 4 - 8, s / 5 - 8); } },
  lawn: (g, s, r) => { g.fillStyle = '#6a4028'; g.fillRect(0, 0, s, s); blot(g, s, r, 40, 30, 90, ['rgba(40,20,10,.6)', 'rgba(170,110,66,.55)']); for (let i = 0; i < 170; i++) { const x = r() * s, y = 60 + r() * s, k = 3 + r() ** 3 * 20; disc(g, x + 3, y + 4, k, 'rgba(20,10,4,.5)'); disc(g, x, y, k, ['#a87850', '#88603c', '#c49a70'][i % 3]); } g.lineCap = 'round'; for (let i = 0; i < 420; i++) { const x = r() * s, len = 14 + r() ** 2 * 80; g.strokeStyle = ['#2f5c2c', '#4c7c34', '#728c38'][i % 3]; g.lineWidth = 4 + r() * 6; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + r() * 14 - 7, len * 0.6, x + r() * 22 - 11, len); g.stroke(); } speck(g, s, r, 2500, 0.3); },
  floor: (g, s, r) => { for (let j = 0; j < 8; j++) { g.fillStyle = ['#a8462f', '#c4623a', '#8a3428', '#d5804a'][j % 4]; g.fillRect(0, j * s / 8, s, s / 8 + 2); } },
  sweets: (g, s, r) => { // ケーキの切り口。上の縁（row 256）から、クリーム・生地・ジャム・生地・焼き色
    const PX = s / 4, row = (d) => (s / 2 + d * PX) % s;
    const layer = (d0, d1, c, wav) => { for (const dy of [-s, 0, s]) { g.fillStyle = c; g.beginPath(); const y0 = s / 2 + d0 * PX + dy, y1 = s / 2 + d1 * PX + dy; for (let x = 0; x <= s; x += 16) g.lineTo(x, y0 + Math.sin(x / s * Math.PI * 6 + d0 * 7) * wav); for (let x = s; x >= 0; x -= 16) g.lineTo(x, y1 + Math.sin(x / s * Math.PI * 6 + d1 * 7) * wav); g.fill(); } };
    g.fillStyle = '#e8b45c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1900; i++) { const x = r() * s, y = r() * s, k = 1.2 + r() ** 4 * 8; wrap(g, s, x, y, 12, (X, Y) => { g.fillStyle = 'rgba(130,70,20,.55)'; g.beginPath(); g.ellipse(X, Y, k, k * 0.65, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,236,180,.9)'; g.lineWidth = 1 + k * 0.2; g.beginPath(); g.ellipse(X, Y + 1.5, k, k * 0.65, 0, 0.3, 2.84); g.stroke(); }); }
    layer(0.95, 1.2, '#fff2da', 6); layer(1.2, 1.34, '#b8243e', 5); layer(2.3, 2.52, '#7a3a20', 6); layer(2.52, 2.72, '#fff2da', 5); layer(3.3, 4.02, '#a8622a', 4);
    for (let i = 0; i < 26; i++) { const x = r() * s, len = 0.1 + r() ** 2 * 0.45; wrap(g, s, x, row(0.2), 160, (X, Y) => { g.strokeStyle = '#ffe9ee'; g.lineCap = 'round'; g.lineWidth = 18; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y + len * PX); g.stroke(); disc(g, X, Y + len * PX, 12, '#ffe9ee'); disc(g, X - 4, Y + len * PX - 3, 3.5, '#fff'); }); }
    layer(-0.06, 0.26, '#ffe9ee', 4);
  },
  table: (g, s) => { g.fillStyle = '#3a1e10'; g.fillRect(0, 0, s, s); for (let i = 0; i < 16; i++) { g.fillStyle = '#6b3c22'; g.fillRect(i * s / 16 + 8, 30, s / 16 - 16, s); } g.fillStyle = '#d9a94a'; g.fillRect(0, 0, s, 30); },
};
const floorTex = once((k) => canvasTex(1024, (g, s) => (FLOORS[k] || FLOORS.floor)(g, s, rng(k.length * 91 + 3))));
const sideTex = once((k) => canvasTex(512, (g, s) => (SIDES[k] || SIDES.floor)(g, s, rng(k.length * 37 + 11))));
const DEPTH = { parlor: 1.1, cloth: 0.9, station: 0.9, fair: 1.6, tower: 1.1, court: 1.4, lawn: 2.2, sweets: 3.4, table: 1.2, floor: 2 };

// 白黒の町にいる間は、奥の海の台も白黒。近づくと色がつく
const MONO = { value: 0 };
const mono = (sh) => { sh.uniforms.uMono = MONO; sh.fragmentShader = 'uniform float uMono;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),uMono);'); };

// ---- 書き割りの絵 ----
function paint(w, h, draw, seed = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(seed));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const grad = (g, h, stops) => { const q = g.createLinearGradient(0, 0, 0, h); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q; };
const hill = (g, w, h, y, amp, f, ph, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, y + Math.sin(x / w * f + ph) * amp + Math.sin(x / w * f * 2.3 + ph * 2) * amp * 0.35); g.lineTo(w, h); g.closePath(); g.fill(); };
const BLOOMS = ['#c23652', '#d8a232', '#cc6e94', '#efe4c6', '#7c5aa0', '#c4622c', '#4a7aa8'];
// 丘に沿って流れる花の帯
const band = (g, w, y, amp, f, ph, th, c, r, n, size) => { for (let i = 0; i < n; i++) { const x = r() * w, yy = y + Math.sin(x / w * f + ph) * amp + Math.sin(x / w * f * 2.3 + ph * 2) * amp * 0.35 + r() * th; disc(g, x, yy, size * (0.5 + r()), c); } };

const nightSky = (g, w, h, r, mx, my) => {
  rect(g, 0, 0, w, h, grad(g, h, ['#2a2a30', '#55555e', '#9a9aa2']));
  for (let i = 0; i < 260; i++) disc(g, r() * w, r() * h * 0.7, 0.6 + r() ** 3 * 2.6, '#f4f4f0');
  disc(g, mx, my, h * 0.17, 'rgba(255,255,255,.14)'); disc(g, mx, my, h * 0.12, '#f4f2e8'); disc(g, mx + h * 0.06, my - h * 0.03, h * 0.1, '#77777f');
  for (let i = 0; i < 7; i++) { const x = r() * w, y = h * (0.1 + r() * 0.35); for (const [dx, dy, k] of [[0, 0, 1], [1, 0.2, 0.75], [-1, 0.25, 0.7]]) disc(g, x + dx * h * 0.07, y + dy * h * 0.07, h * 0.055 * k, '#c4c4cc'); }
  for (let x = -20; x < w; x += 40 + r() * 70) { const bw = 40 + r() * 80, bh = h * (0.12 + r() * 0.2); rect(g, x, h - bh, bw, bh, '#3a3a42'); g.fillStyle = '#3a3a42'; g.beginPath(); g.moveTo(x - 6, h - bh); g.lineTo(x + bw / 2, h - bh - 30 - r() * 30); g.lineTo(x + bw + 6, h - bh); g.fill(); rect(g, x + bw * 0.7, h - bh - 46, 12, 34, '#2c2c34'); for (let i = 0; i < 3; i++) disc(g, x + bw * 0.7 + 8 + i * 12, h - bh - 58 - i * 16, 8 + i * 4, 'rgba(230,230,235,.3)'); }
};
// 石造りの家並み。上は抜く
const houses = (g, w, h, r, low) => {
  for (let x = 0; x < w;) {
    const bw = 90 + r() * 90, bh = h * (low ? 0.45 + r() * 0.2 : 0.4 + r() * 0.3), top = h - bh, v = 100 + r() * 120 | 0, c = `rgb(${v},${v},${v - 4})`;
    rect(g, x, top, bw, bh, c); g.fillStyle = '#2b2b31'; g.beginPath(); g.moveTo(x - 8, top); g.lineTo(x + bw / 2, top - h * (0.12 + r() * 0.14)); g.lineTo(x + bw + 8, top); g.fill();
    rect(g, x + bw * 0.72, top - h * 0.14, 18, h * 0.12, '#44444a');
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (let y = top + 26; y < h; y += 26) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + bw, y); g.stroke(); }
    for (let y = top + 24; y < h - 90; y += 72) for (let k = 0; k < Math.floor(bw / 48); k++) { const wx = x + 16 + k * 46, on = r() < 0.55; rect(g, wx - 4, y - 4, 34, 48, '#e8e8e2'); rect(g, wx, y, 26, 40, on ? '#fff3c4' : '#1c1c22'); rect(g, wx + 11, y, 4, 40, '#666'); rect(g, wx, y + 18, 26, 4, '#666'); }
    rect(g, x + bw * 0.4, h - 62, 36, 62, '#1c1c22'); disc(g, x + bw * 0.4 + 18, h - 62, 18, '#1c1c22');
    x += bw + 6;
  }
  // はけの跡、布のしわ、板の継ぎ目
  g.save(); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h; g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.12)'; g.lineWidth = 3 + r() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y + 14 + r() * 40); g.stroke(); }
  for (let x = r() * 90; x < w; x += 110 + r() * 90) { const q = g.createLinearGradient(x - 26, 0, x + 26, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.45, 'rgba(0,0,0,.28)'); q.addColorStop(0.55, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - 26, 0, 52, h); rect(g, x + 60, 0, 2.5, h, 'rgba(0,0,0,.45)'); }
  const q = g.createLinearGradient(0, h * 0.4, 0, h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.restore();
};
const cobble = (g, w, h, r) => { rect(g, 0, 0, w, h, '#1a1a1e'); stones(g, w, r, 9, 66, 3, (q) => grey_(48 + q() ** 1.7 * 100, 4)); blot(g, w, r, 24, 30, 110, ['rgba(0,0,0,.5)', 'rgba(255,255,255,.08)']); speck(g, w, r, 3000, 0.3); };
const masonry = (g, w, h, r) => { rect(g, 0, 0, w, h, '#2e2e34'); for (let j = 0; j * 40 < h; j++) for (let x = -(j % 2) * 40; x < w;) { const bw = 60 + r() * 50, v = 105 + r() * 70 | 0; rect(g, x + 3, j * 40 + 3, bw - 6, 34, `rgb(${v},${v},${v + 6})`); rect(g, x + 3, j * 40 + 3, bw - 6, 5, 'rgba(255,255,255,.25)'); x += bw; } };
const lobbyWall = (g, w, h, r) => { // 下が腰板、中が額と壁紙、上が蛇腹と格天井
  const Y = (y) => h - (y + 1.2) / 15 * h, X = (x) => (x + 2) / 40 * w;
  rect(g, 0, 0, w, h, '#6a1c2a');
  for (let y = Y(5); y < Y(0); y += 44) for (let x = (y / 44 % 2) * 22; x < w; x += 44) { disc(g, x, y, 9, '#82293a'); disc(g, x, y - 13, 4, '#9a3a44'); disc(g, x, y + 13, 4, '#9a3a44'); }
  rect(g, 0, 0, w, Y(5), '#3a2030');
  for (let x = 0; x < w; x += 104) for (let y = 8; y < Y(6); y += 74) { rect(g, x + 8, y, 88, 62, '#c99a48'); rect(g, x + 13, y + 5, 78, 52, '#4a2a3c'); disc(g, x + 52, y + 31, 11, '#e8c070'); }
  rect(g, 0, Y(5.5), w, Y(4.9) - Y(5.5), '#d9a94a'); for (let x = 0; x < w; x += 22) disc(g, x, Y(4.9), 9, '#b8843a');
  rect(g, 0, Y(0.1), w, h - Y(0.1), '#4a2a18'); for (let x = 0; x < w; x += 70) { g.strokeStyle = '#8a5a30'; g.lineWidth = 7; g.strokeRect(x + 10, Y(-0.1), 50, 40); } rect(g, 0, Y(0.15), w, 9, '#d9a94a');
  // 架空の映画の看板
  [['月の庭', 4, '#1c2a5a', 0], ['海の手紙', 9.6, '#14506a', 1], ['虹の丘', 15.2, '#2f7a3a', 2], ['汽笛の朝', 27.5, '#8a3a20', 0], ['星の井戸', 33, '#3a2460', 1]].forEach(([name, x, c, k]) => {
    const l = X(x - 1.6), pw = X(x + 1.6) - X(x - 1.6), t = Y(4.3), ph = Y(0.6) - Y(4.3);
    rect(g, l - 12, t - 12, pw + 24, ph + 24, '#d9a94a'); rect(g, l - 4, t - 4, pw + 8, ph + 8, '#3a2010'); rect(g, l, t, pw, ph, c);
    disc(g, l + pw * 0.62, t + ph * 0.3, ph * 0.16, '#ffe9a8');
    if (k === 1) for (let i = 0; i < 3; i++) hill(g, 0, 0, 0, 0, 0, 0, c);
    g.fillStyle = k === 1 ? '#7ac8e0' : '#e89a50'; g.beginPath(); g.moveTo(l, t + ph * 0.75); for (let i = 0; i <= 8; i++) g.lineTo(l + pw * i / 8, t + ph * (0.66 + (i % 2) * 0.08 - k * 0.03)); g.lineTo(l + pw, t + ph * 0.75); g.lineTo(l, t + ph * 0.75); g.fill();
    rect(g, l, t + ph * 0.75, pw, ph * 0.25, '#f2e2b8'); g.fillStyle = '#4a1a14'; g.font = `bold ${ph * 0.15}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, l + pw / 2, t + ph * 0.875);
  });
  for (const x of [1, 6.8, 12.4, 18, 24, 30.2]) { disc(g, X(x), Y(3.2), 34, 'rgba(255,210,130,.18)'); disc(g, X(x), Y(3.2), 11, '#ffe6a8'); rect(g, X(x) - 3, Y(3.2), 6, 34, '#d9a94a'); }
};
const screenWall = (g, w, h, r) => { // 奥の銀幕と赤いどん帳
  rect(g, 0, 0, w, h, '#3a1220');
  const Z = (z) => w - (z - 2) / 36 * w, Y = (y) => h - (y + 1.2) / 18 * h;
  const l = Z(27.5), sw = Z(14.5) - l, t = Y(9.2), sh = Y(0) - t;
  rect(g, l - 16, t - 16, sw + 32, sh + 32, '#d9a94a'); g.save(); g.beginPath(); g.rect(l, t, sw, sh); g.clip(); g.translate(l, t); nightSky(g, sw, sh, r, sw * 0.7, sh * 0.3); g.restore();
  for (const [a, b] of [[Z(38), Z(27.8)], [Z(14.2), Z(2)]]) for (let x = a; x < b; x += 26) { const q = g.createLinearGradient(x, 0, x + 26, 0); q.addColorStop(0, '#5a0c1c'); q.addColorStop(0.5, '#b8283a'); q.addColorStop(1, '#5a0c1c'); rect(g, x, Y(10), 26, Y(-1.2) - Y(10), q); }
  rect(g, 0, Y(11.2), w, Y(10) - Y(11.2), '#8a1626'); for (let x = 0; x < w; x += 46) { disc(g, x + 23, Y(10), 23, '#8a1626'); disc(g, x + 23, Y(10) + 18, 5, '#d9a94a'); }
  rect(g, 0, Y(11.5), w, 14, '#d9a94a');
};
const carpet = (g, w, h, r) => { // 大きな唐草の紋、毛足、踏まれた跡
  rect(g, 0, 0, w, h, '#66101e'); blot(g, w, r, 50, 40, 150, ['rgba(24,0,8,.5)', 'rgba(150,26,40,.4)']); g.lineCap = 'round';
  for (const [cx, cy, k, c] of [[w / 2, h / 2, 1, 'rgba(196,142,66,.62)'], [0, 0, 0.7, 'rgba(46,72,62,.85)']]) wrap(g, w, cx, cy, 200, (X, Y) => {
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, at_ = (u, d) => [X + Math.cos(t + d) * u * k, Y + Math.sin(t + d) * u * k]; g.fillStyle = c; g.beginPath(); g.moveTo(...at_(30, 0)); g.quadraticCurveTo(...at_(110, -0.55), ...at_(150, 0)); g.quadraticCurveTo(...at_(110, 0.55), ...at_(30, 0)); g.fill(); g.strokeStyle = c; g.lineWidth = 6 * k; g.beginPath(); g.moveTo(...at_(150, 0.1)); g.bezierCurveTo(...at_(196, 0.5), ...at_(150, 0.75), ...at_(134, 0.4)); g.stroke(); }
    disc(g, X, Y, 34 * k, '#8c5a26'); disc(g, X, Y, 22 * k, '#4a0814'); disc(g, X, Y, 9 * k, '#c99a50');
  });
  for (let i = 0; i < 20000; i++) { const x = r() * w, y = r() * h; g.fillStyle = ['rgba(20,0,4,.5)', 'rgba(230,90,90,.26)', 'rgba(255,180,140,.14)', 'rgba(50,0,12,.45)'][i % 4]; g.fillRect(x, y, 2, 4 + r() * 5); }
};
const blueSky = (g, w, h, r) => { // 青一色の夜空と橙の月
  rect(g, 0, 0, w, h, grad(g, h, ['#0c1c44', '#1d4a86', '#4a90c0']));
  for (let i = 0; i < 240; i++) disc(g, r() * w, r() * h * 0.6, 0.6 + r() ** 3 * 2.4, '#dff0ff');
  disc(g, w * 0.36, h * 0.3, h * 0.19, 'rgba(255,170,80,.22)'); disc(g, w * 0.36, h * 0.3, h * 0.12, '#ffb45a');
  g.strokeStyle = 'rgba(190,230,255,.35)'; g.lineWidth = 9; for (let j = 0; j < 6; j++) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.45 + j * 0.09) + Math.abs(Math.sin(x / 90 + j)) * -26); g.stroke(); }
};
const water = (g, w, h, r) => { rect(g, 0, 0, w, h, '#123a66'); g.lineWidth = 5; for (let j = 0; j * 40 < h; j++) { g.strokeStyle = ['#3f86b8', '#8cc6e8', '#2a6090'][j % 3]; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, j * 40 - Math.abs(Math.sin(x / 60 + j * 1.7)) * 20); g.stroke(); } };
const rainbowSky = (g, w, h, r, bow = true) => {
  rect(g, 0, 0, w, h, grad(g, h, ['#1c4a8c', '#4c8cc0', '#a8d0cc', '#f0dca8']));
  const cx = w * 0.56, cy = h * 0.98; g.globalAlpha = 0.42; (bow ? ['#c23652', '#d8702c', '#e0b040', '#5c9c48', '#3c8cb8', '#50509c', '#7c5aa0'] : []).forEach((c, i) => { g.strokeStyle = c; g.lineWidth = h * 0.05; g.beginPath(); g.arc(cx, cy, h * (0.84 - i * 0.042), Math.PI, 0); g.stroke(); }); g.globalAlpha = 1;
  disc(g, w * 0.2, h * 0.2, h * 0.11, 'rgba(255,240,170,.5)'); disc(g, w * 0.2, h * 0.2, h * 0.07, '#fff6c0');
  for (let i = 0; i < 12; i++) { const x = r() * w, y = h * (0.08 + r() * 0.6); for (let n = 0; n < 16; n++) { const px = x + (r() - 0.5) * h * 0.22, py = y + (r() - 0.5) * h * 0.05 - Math.max(0, 1 - Math.abs(px - x) / (h * 0.11)) * h * 0.035, k = h * (0.02 + r() * 0.032), q = g.createRadialGradient(px - k * 0.3, py - k * 0.4, 0, px, py, k); q.addColorStop(0, 'rgba(255,248,228,.95)'); q.addColorStop(0.7, 'rgba(240,224,208,.7)'); q.addColorStop(1, 'rgba(190,180,200,0)'); g.fillStyle = q; g.fillRect(px - k, py - k, k * 2, k * 2); } }
  g.strokeStyle = '#3a4a70'; g.lineWidth = 4; for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.2 + r() * 0.4); g.beginPath(); g.arc(x - 9, y, 10, 3.5, 5.6); g.arc(x + 9, y, 10, 3.8, 5.9); g.stroke(); }
  hill(g, w, h, h * 0.8, h * 0.05, 14, 1, '#6c8ca8'); hill(g, w, h, h * 0.86, h * 0.04, 19, 3, '#4c7c6c'); hill(g, w, h, h * 0.92, h * 0.025, 27, 5, '#4a7040');
  g.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h; g.strokeStyle = i % 2 ? 'rgba(255,244,214,.07)' : 'rgba(20,40,80,.07)'; g.lineWidth = 4 + r() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 24 + r() * 40, y + r() * 10 - 5); g.stroke(); }
};
// 丘の 1 枚。はけで塗った畑の区切り、生け垣の木、小道
const hillFlat = (base, k) => (g, w, h, r) => {
  const y = h * 0.34, top = (x) => y + Math.sin(x / w * (9 + k * 2) + k * 2.1) * h * 0.18 + Math.sin(x / w * (21 + k * 3) + k) * h * 0.06;
  g.fillStyle = base; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, top(x)); g.lineTo(w, h); g.fill();
  g.save(); g.globalCompositeOperation = 'source-atop';
  for (let x = -60; x < w;) { const bw = 90 + r() * 190; g.fillStyle = ['rgba(176,150,52,.55)', 'rgba(30,82,56,.5)', 'rgba(126,148,52,.5)', 'rgba(150,90,40,.34)', 'rgba(40,104,52,.4)'][r() * 5 | 0]; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 50 + r() * 60, 0); g.lineTo(x + bw + 40 + r() * 60, 0); g.lineTo(x + bw, h); g.fill(); x += bw; }
  g.lineCap = 'round';
  for (let i = 0; i < w * 1.3; i++) { const x = r() * w, yy = top(x) + r() * (h - top(x)); g.strokeStyle = ['rgba(220,210,120,.28)', 'rgba(14,44,30,.3)', 'rgba(120,160,60,.32)'][i % 3]; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 8 + r() * 18, yy - 3 + r() * 6); g.stroke(); }
  const q = g.createLinearGradient(0, h * 0.2, 0, h); q.addColorStop(0, 'rgba(255,232,170,.3)'); q.addColorStop(0.35, 'rgba(255,232,170,0)'); q.addColorStop(1, 'rgba(10,30,26,.45)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.restore();
  for (let i = 0; i < w / 26; i++) { const x = r() * w, yy = top(x) + h * (i % 3 ? 0.03 : 0.16 + r() * 0.4), k2 = h * (0.025 + r() * 0.035); disc(g, x + k2 * 0.5, yy + k2 * 0.6, k2, 'rgba(8,28,20,.5)'); for (let n = 0; n < 5; n++) disc(g, x + (r() - 0.5) * k2 * 1.6, yy - r() * k2, k2 * 0.6, ['#1f5238', '#2e6a3a', '#54803a', '#8a7a2c'][n % 4]); disc(g, x - k2 * 0.3, yy - k2 * 0.8, k2 * 0.35, '#a8b458'); }
  for (let i = 0; i < w * 0.5; i++) { const x = r() * w; disc(g, x, top(x) + h * 0.1 + r() * h * 0.6, 1.5 + r() * 3, BLOOMS[(i % 3 + k) % 7]); }
  speck(g, Math.max(w, h), r, 5000, 0.2);
};
const flowerField = (g, w, h, r) => {
  rect(g, 0, 0, w, h, '#356034');
  blot(g, w, r, 90, 40, 180, ['rgba(16,52,44,.6)', 'rgba(140,140,44,.45)', 'rgba(60,112,48,.5)']);
  for (let i = 0; i < 6000; i++) rect(g, r() * w, r() * h, 3, 7, ['#628c38', '#24502e', '#8ca446'][i % 3]);
  for (let n = 0; n < 60; n++) { const x = r() * w, y = r() * h, c = BLOOMS[n % 7]; for (let i = 0; i < 26; i++) disc(g, x + (r() - 0.5) * 100, y + (r() - 0.5) * 50, 2 + r() * 4, c); }
};
const sunsetSky = (g, w, h, r) => {
  rect(g, 0, 0, w, h, grad(g, h, ['#2a2a70', '#b8487a', '#ff9a4a', '#ffd878']));
  disc(g, w * 0.55, h * 0.66, h * 0.2, 'rgba(255,220,140,.35)'); disc(g, w * 0.55, h * 0.66, h * 0.14, '#fff0b8');
  for (let i = 0; i < 14; i++) { const y = h * (0.15 + r() * 0.5), x = r() * w, k = 60 + r() * 200; g.fillStyle = i % 2 ? 'rgba(130,60,120,.65)' : 'rgba(255,190,120,.6)'; g.beginPath(); g.ellipse(x, y, k, 9 + r() * 10, 0, 0, 7); g.fill(); }
  [['#8a3a6a', 0.7], ['#5a2450', 0.8], ['#3a1838', 0.89]].forEach(([c, y], n) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x < w;) { const t = h * (y - r() * 0.12), k = 50 + r() * 120; g.lineTo(x, t + 40); g.lineTo(x + 14, t); g.lineTo(x + k, t); g.lineTo(x + k + 16, t + 45); x += k + 30 + r() * 60; } g.lineTo(w, h); g.fill(); });
};
const sand = (g, w, h, r) => { // ココアの大地に、クリームの渦
  rect(g, 0, 0, w, h, '#7c3a34'); blot(g, w, r, 60, 30, 110, ['rgba(60,16,30,.6)', 'rgba(200,110,80,.5)', 'rgba(150,50,70,.5)']); g.lineCap = 'round'; for (let n = 0; n < 16; n++) { const x = r() * w, y = r() * h; g.strokeStyle = ['rgba(240,200,170,.55)', 'rgba(220,120,130,.55)', 'rgba(60,20,24,.5)'][n % 3]; g.lineWidth = 3 + r() * 6; wrap(g, w, x, y, 70, (X, Y) => { g.beginPath(); for (let t = 0; t < 9; t += 0.2) g.lineTo(X + Math.cos(t) * t * 6, Y + Math.sin(t) * t * 4); g.stroke(); }); } speck(g, w, r, 4000, 0.3); };
const hallWall = (g, w, h, r) => {
  rect(g, 0, 0, w, h, '#5a2030');
  for (let x = 0; x < w; x += 128) { rect(g, x, 0, 26, h, '#c99a48'); rect(g, x + 7, 0, 5, h, '#f2d488'); rect(g, x + 44, h * 0.22, 66, h * 0.4, '#77303e'); disc(g, x + 77, h * 0.22, 33, '#77303e'); disc(g, x + 13, h * 0.42, 34, 'rgba(255,214,140,.3)'); disc(g, x + 13, h * 0.42, 12, '#ffe8b0'); }
  rect(g, 0, h * 0.06, w, 18, '#d9a94a'); rect(g, 0, h * 0.78, w, h * 0.22, '#3a1c10'); rect(g, 0, h * 0.78, w, 10, '#d9a94a');
  // 古びた壁: しみ、はげた漆喰、ひび
  for (let i = 0; i < 1600; i++) disc(g, r() * w, r() * h, 2 + r() ** 3 * 34, r() < 0.6 ? 'rgba(20,6,6,.09)' : 'rgba(230,190,140,.06)');
  for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.1 + r() * 0.65); g.fillStyle = 'rgba(190,160,120,.55)'; g.beginPath(); for (let a = 0; a < 6.28; a += 0.5) g.lineTo(x + Math.cos(a) * (8 + r() * 20), y + Math.sin(a) * (6 + r() * 14)); g.fill(); }
  g.strokeStyle = 'rgba(20,4,4,.55)'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { let x = r() * w, y = r() * h * 0.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += r() * 26 - 13; y += 8 + r() * 18; g.lineTo(x, y); } g.stroke(); }
};
// スクリーンに流れる、通ってきた場面
const reel = (k) => paint(1280, 720, (g, w, h, r) => {
  if (k === 0) { nightSky(g, w, h, r, w * 0.76, h * 0.26); houses(g, w, h * 0.86, r, false); rect(g, 0, h * 0.86, w, h * 0.14, '#55555c'); disc(g, w * 0.3, h * 0.88, 46, '#fff3c4'); }
  if (k === 1) { blueSky(g, w, h, r); ['#3b86bc', '#2a6a9e', '#1a4a78', '#10305a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.6 + i * 0.1) - Math.abs(Math.sin(x / 110 + i * 1.6)) * 60); g.lineTo(w, h); g.fill(); }); g.fillStyle = '#eef4ff'; g.beginPath(); g.moveTo(w * 0.6, h * 0.66); g.lineTo(w * 0.78, h * 0.66); g.lineTo(w * 0.74, h * 0.74); g.lineTo(w * 0.64, h * 0.74); g.fill(); g.beginPath(); g.moveTo(w * 0.65, h * 0.66); g.lineTo(w * 0.69, h * 0.5); g.lineTo(w * 0.73, h * 0.66); g.fill(); disc(g, w * 0.3, h * 0.6, 34, '#ffcf6a'); }
  if (k === 2) { rainbowSky(g, w, h, r); [['#8ad84a', 0.66], ['#4cbc3a', 0.78], ['#2f9a3a', 0.9]].forEach(([c, y], i) => { hill(g, w, h, h * y, h * 0.05, 9 + i * 3, i * 2, c); band(g, w, h * (y + 0.04), h * 0.05, 9 + i * 3, i * 2, h * 0.03, BLOOMS[i * 2], r, 500, 7); }); disc(g, w * 0.42, h * 0.76, 34, '#ffcf6a'); }
  if (k === 3) { rect(g, 0, 0, w, h, '#f4ead2'); g.strokeStyle = '#2a1c14'; g.lineWidth = 16; g.strokeRect(40, 40, w - 80, h - 80); g.lineWidth = 5; g.strokeRect(68, 68, w - 136, h - 136); g.fillStyle = '#2a1c14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 200px serif'; g.fillText('おしまい', w / 2, h / 2); disc(g, w / 2, h * 0.76, 22, '#d9a02a'); }
}, 20 + k);

// 客の輪郭に、スクリーンの明かり
const screenRim = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float f=1.-abs(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=vec3(.55,.7,1.)*f*f*smoothstep(-.35,.6,normal.y)*.85; }`); };
// ---- 客（椅子に座った上半身。前は -z） ----
// 客は人数ぶん描くので、丸みを粗くする
const MID = new THREE.SphereGeometry(1, 10, 7), SMALL = new THREE.SphereGeometry(1, 7, 5);
function person(kind) {
  const parts = { coat: [], skin: [], top: [], face: [] };
  const add = (to, g, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { let q = (g !== BALL ? g : Math.max(sx, sy, sz) < 0.21 ? SMALL : MID).clone(); q.scale(sx, sy, sz); q.rotateX(rx); q.rotateZ(rz); q.translate(x, y, z); if (q.index) q = q.toNonIndexed(); q.deleteAttribute('uv'); parts[to].push(q); };
  const child = kind === 2, W = [0.56, 0.45, 0.36, 0.5][kind], H = [0.6, 0.54, 0.4, 0.5][kind], hy = [1.34, 1.24, 0.98, 1.18][kind];
  add('coat', BALL, 0, H, 0, W, H * 0.62, 0.3); add('coat', CYL, 0, H * 0.45, 0, W * 0.86, H, 0.28);
  for (const s of [-1, 1]) add('coat', BALL, s * W * 0.82, H * 0.82, 0, 0.17, 0.3, 0.2);
  add('skin', CYL, 0, hy - 0.3, 0, 0.11, 0.2, 0.11); add('skin', BALL, 0, hy, 0, 0.3, 0.32, 0.29);
  for (const s of [-1, 1]) add('skin', BALL, s * 0.3, hy, 0, 0.05, 0.08, 0.05);
  // 後ろ頭の髪と、えりあし、肩の丸み
  add('face', BALL, 0, hy + 0.045, 0.055, 0.318, 0.312, 0.285);
  for (const [x, y] of [[-0.19, -0.17], [-0.065, -0.21], [0.065, -0.21], [0.19, -0.17]]) add('face', CONE, x, hy + y, 0.17, 0.085, 0.16, 0.07, Math.PI);
  add('coat', BALL, 0, H * 0.93, 0.02, W * 1.06, H * 0.24, 0.31);
  if (kind === 0) { add('top', BALL, 0, hy + 0.2, 0.01, 0.37, 0.17, 0.37); add('top', CYL, 0, hy + 0.17, -0.2, 0.24, 0.05, 0.24); add('top', BALL, 0, hy + 0.36, 0, 0.06, 0.05, 0.06); for (const s of [-1, 1]) add('coat', CONE, s * 0.2, 1, 0, 0.12, 0.22, 0.1, 0, s * 2.6); } // ハンチングと襟
  if (kind === 1) { add('face', BALL, 0, hy - 0.02, 0.09, 0.36, 0.38, 0.27); for (const [x, y] of [[-0.26, -0.2], [-0.09, -0.28], [0.09, -0.28], [0.26, -0.2]]) add('face', BALL, x, hy + y, 0.24, 0.11, 0.12, 0.1); add('top', CYL, 0, hy + 0.21, 0.02, 0.56, 0.05, 0.52, -0.12); add('top', BALL, 0, hy + 0.27, 0.03, 0.31, 0.2, 0.31); add('face', CYL, 0, hy + 0.26, 0.03, 0.315, 0.07, 0.315); } // 広いつばの帽子
  if (child) { add('top', BALL, 0, hy + 0.12, 0.02, 0.33, 0.28, 0.32); add('top', BALL, 0, hy + 0.45, 0.03, 0.13, 0.13, 0.13); add('top', CYL, 0, H + 0.2, 0, 0.27, 0.14, 0.25); }                 // 毛糸の帽子と襟巻き
  if (kind === 3) { add('top', BALL, 0, hy + 0.03, 0.07, 0.34, 0.35, 0.29); add('top', BALL, 0, hy + 0.34, 0.14, 0.18, 0.17, 0.18); add('top', BALL, 0, H + 0.13, 0.04, 0.52, 0.22, 0.34); }  // まとめ髪と肩かけ
  for (const s of [-1, 1]) { add('face', new THREE.TorusGeometry(0.05, 0.014, 4, 8, Math.PI), s * 0.11, hy - 0.01, -0.29, 1, 1, 1); add('top', BALL, s * 0.18, hy - 0.08, -0.232, 0.05, 0.03, 0.02); }
  add('face', new THREE.TorusGeometry(0.09, 0.018, 4, 10, Math.PI), 0, hy - 0.1, -0.287, 1, 1, 1, 0, Math.PI);
  return Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, mergeGeometries(v)]));
}

// 映写の光。見る向きに正面の所が濃く、ふちと両端はやわらかく消える
const beamMat = (color, op) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { c: { value: lin(color) }, op: { value: op }, t: { value: 0 } },
  vertexShader: `varying vec3 vN,vV;varying vec2 vU;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;vU=uv;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform vec3 c;uniform float op,t;varying vec3 vN,vV;varying vec2 vU;void main(){float f=pow(abs(dot(normalize(vN),normalize(vV))),2.4);float e=smoothstep(0.,.3,vU.y)*smoothstep(1.,.65,vU.y);float a=vU.x*6.2832;
    float s=.7+.3*sin(a*9.+sin(a*4.)*3.+t*.7)*sin(a*5.-t*.4);gl_FragColor=vec4(c*f*e*s*op*2.6,1.);}` });
const glowTex = once((c) => canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, c + 'ff'); q.addColorStop(0.35, c + '66'); q.addColorStop(1, c + '00'); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const halo = (c, size, op = 0.6) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(c), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); o.scale.setScalar(size); o.userData.fx = true; return o; };

// お菓子の山。波打つ地層の生地、上に絞ったクリーム、丸い滴
function candyGeo(q, rad, h, bands, frost) {
  const N = 48, K = 26, s = q() * 6, pos = [], col = [], uv = [], idx = [], cream = lin(frost), cols = bands.map(lin), c = new THREE.Color(), cap = rad * 0.95, off = rad * 0.045;
  const radius = (u, a) => { const d = (1 - u) * h; return rad * ((d < cap ? 0.78 * Math.sqrt(Math.max(0, 1 - (1 - d / cap) ** 2)) : 0.78 + Math.min(0.5, (d - cap) / h * 0.7)) * (1 + 0.07 * Math.sin(3 * a + s) + 0.045 * Math.sin(7 * a + s * 2)) + (d > cap * 0.5 ? 0.035 * Math.sin(u * h * 4.4 + Math.sin(a * 2 + s) * 2) : 0)); };
  for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) {
    const u = 1 - (1 - k / K) ** 1.5, a = i / N * Math.PI * 2, r = radius(u, a);
    pos.push(Math.cos(a) * r, u * h, Math.sin(a) * r); uv.push(i / N * 8, u * h * 0.45);
    const n = Math.floor((u * h + Math.sin(a * 2 + s) * 0.45 + Math.sin(a * 5 + s) * 0.18) / 0.95);
    c.copy(cols[((n % cols.length) + cols.length) % cols.length]).multiplyScalar(0.94 + q() * 0.1);
    col.push(c.r, c.g, c.b);
  }
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  const make = (p, cl, ix, tx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tx || new Array(p.length / 3 * 2).fill(0), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const g = make(pos, col, idx, uv);
  // クリームの帽子。絞り口の筋と、丸く折り返すふち
  const M = 72, R = 10, fp = [], fc = [], fi = [], edge = (a) => 1 - (rad * 0.3 + 0.2 * Math.sin(a * 5 + s) + 0.11 * Math.sin(a * 11 + s * 3)) / h;
  const white = (v) => { c.copy(cream).multiplyScalar(v); fc.push(c.r, c.g, c.b); };
  for (let j = 0; j <= R + 3; j++) for (let i = 0; i <= M; i++) {
    const a = i / M * Math.PI * 2, ue = edge(a), th = Math.max(0, j - R) / 3 * Math.PI / 2;
    const u = j <= R ? 1 - (1 - ue) * (j / R) ** 1.25 : ue - off * Math.sin(th) / h, d = (1 - u) * h;
    const ridge = 0.15 * Math.abs(Math.sin(a * 7 + d * 2.1)) * Math.min(1, d) * (j <= R ? 1 : 0);
    const r = j ? radius(Math.min(1, u), a) + (j <= R ? off + ridge : off * Math.cos(th) - 0.015) : 0;
    fp.push(Math.cos(a) * r, u * h + off * (j <= R ? 0.8 : 0.8 * Math.cos(th)), Math.sin(a) * r); white(0.84 + ridge * 1.2);
  }
  for (let j = 0; j < R + 3; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i; fi.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); }
  const parts = [make(fp, fc, fi)];
  const tint = (geo) => { const n = geo.attributes.position.count, cl = []; for (let i = 0; i < n; i++) cl.push(cream.r, cream.g, cream.b); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2)); return geo; };
  for (let i = 0; i < 11; i++) {
    const a = (i + q() * 0.5) / 11 * Math.PI * 2 + s, L = 0.18 + q() ** 2 * 0.95, w = 0.17 + q() * 0.08, top = edge(a) + 0.2 / h;
    const shape = [[0, 2.1], [0.22, 1.4], [0.45, 0.95], [0.65, 0.9], [0.82, 1.15], [0.94, 1.34], [1.05, 1.18], [1.14, 0.75], [1.2, 0]], n = 10, p = [], ix = [];
    for (const [k, wk] of shape) {
      const u = top - (L + 0.2) * k / h, r = radius(u, a) + off * (k < 0.2 ? 0.75 : 0.15), tx = -Math.sin(a), tz = Math.cos(a), ox = Math.cos(a), oz = Math.sin(a);
      for (let m = 0; m <= n; m++) { const th = m / n * Math.PI * 2, side = Math.cos(th) * w * wk, out = Math.sin(th) * w * wk * 0.55; p.push(ox * (r + out) + tx * side, u * h, oz * (r + out) + tz * side); }
    }
    for (let k = 0; k < shape.length - 1; k++) for (let m = 0; m < n; m++) { const c0 = k * (n + 1) + m; ix.push(c0, c0 + n + 1, c0 + 1, c0 + 1, c0 + n + 1, c0 + n + 2); }
    const drop = new THREE.BufferGeometry(); drop.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); drop.setIndex(ix); drop.computeVertexNormals(); parts.push(tint(drop));
  }
  return { g, cream: mergeGeometries(parts), radius };
}
// 生地の気泡
const crumb = once(() => { const t = canvasTex(512, (g, s) => { const q = rng(19); g.fillStyle = '#eee8e0'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 850; i++) { const x = q() * s, y = q() * s, k = 2 + q() ** 4 * 12; wrap(g, s, x, y, 20, (X, Y) => { g.fillStyle = 'rgba(110,55,30,.3)'; g.beginPath(); g.ellipse(X, Y, k, k * 0.7, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1 + k * 0.16; g.beginPath(); g.ellipse(X, Y + k * 0.18, k, k * 0.7, 0, 0.3, 2.84); g.stroke(); }); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
// 飴の玉。縁が透けて光り、窓の映りが入る
const candyShine = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 V0=normalize(vViewPosition); float f=1.-abs(dot(normal,V0)); vec3 R0=reflect(-V0,normal);
    totalEmissiveRadiance+=diffuseColor.rgb*(.08+1.5*f*f)+vec3(.8)*smoothstep(.935,.965,dot(R0,normalize(vec3(-.45,.75,.5))))+vec3(.3)*smoothstep(.9,.99,dot(R0,normalize(vec3(.8,.15,.55))));
    diffuseColor.rgb*=.55+.35*f; }`); };
// ぐるぐるの棒つきあめ
const swirl = once((k) => canvasTex(256, (g, s) => { const [a, b] = k.split('|'); g.fillStyle = a; g.fillRect(0, 0, s, s); g.strokeStyle = b; g.lineWidth = s * 0.085; g.lineCap = 'round'; g.beginPath(); for (let t = 0; t < 22; t += 0.1) { const r = t * s * 0.023; g.lineTo(s / 2 + Math.cos(t) * r, s / 2 + Math.sin(t) * r); } g.stroke(); }));

// ひだのある幕。tie は寄せる向き(±1)、0 は寄せない
function drapeGeo(w, h, folds, amp, tie = 0) {
  const g = new THREE.PlaneGeometry(w, h, folds * 10, 24), v = g.attributes.position, col = [];
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i); const y = v.getY(i), u = x / w + 0.5, t = y / h + 0.5;
    const pinch = tie ? 1 - 0.5 * Math.exp(-(((t - 0.3) / 0.17) ** 2)) - 0.18 * Math.max(0, 0.3 - t) : 1;
    if (tie) x = tie * w / 2 + (x - tie * w / 2) * pinch;
    const wave = Math.sin(u * folds * Math.PI * 2 + Math.sin(u * 9) * 0.8);
    v.setXYZ(i, x, y, wave * amp * (0.6 + 0.6 * (1 - t)));
    const k = 0.35 + 0.65 * (wave * 0.5 + 0.5); col.push(k, k, k);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
const velvet = once((c) => kiji.velvet(c, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, sheen: 0.7, sheenColor: '#ff7a70', scale: 0.5 }));
const chairBack = (() => { const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(-0.34, 0.6); s.quadraticCurveTo(-0.34, 0.92, 0, 0.94); s.quadraticCurveTo(0.34, 0.92, 0.34, 0.6); s.lineTo(0.3, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -0.04); return g; })();

// ウエハースの坂。厚み、焼き色の縁、欠けた切り口
const waferTex = once(() => { const t = canvasTex(512, (g, s) => { const q = rng(61); g.fillStyle = '#b97a2e'; g.fillRect(0, 0, s, s);
  const N = 5, c = s / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = i * c + 12, y = j * c + 12, w = c - 24; rect(g, x - 5, y - 5, w + 10, w + 10, '#8a5418'); const k = g.createLinearGradient(x, y, x + w, y + w); k.addColorStop(0, '#fbdc92'); k.addColorStop(0.6, '#eec070'); k.addColorStop(1, '#d99c48'); g.fillStyle = k; g.beginPath(); g.roundRect(x, y, w, w, 10); g.fill(); }
  blot(g, s, q, 40, 30, 90, ['rgba(150,80,20,.28)', 'rgba(255,226,150,.25)']);
  for (let i = 0; i < 1800; i++) disc(g, q() * s, q() * s, 0.8 + q() * 2, q() < 0.5 ? 'rgba(130,70,20,.4)' : 'rgba(255,244,200,.45)'); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const waferCut = once(() => { const t = canvasTex(256, (g, s) => { const q = rng(67); for (const [y0, y1, c] of [[0, 0.3, '#c98a38'], [0.3, 0.42, '#fff0cc'], [0.42, 0.62, '#d89a48'], [0.62, 0.74, '#7a3a20'], [0.74, 1, '#b8742c']]) rect(g, 0, y0 * s, s, (y1 - y0) * s + 1, c);
  for (let i = 0; i < 700; i++) disc(g, q() * s, q() * s, 1 + q() ** 3 * 5, q() < 0.6 ? 'rgba(90,44,10,.45)' : 'rgba(255,230,170,.6)'); });
  t.wrapS = THREE.RepeatWrapping; return t; });
function wafer(sh) {
  if (sh.skin !== 'road') return null;
  const q = rng(83), nu = sh.nu * 2, nv = sh.nv, group = new THREE.Group();
  const top = { p: [], u: [], c: [], i: [] }, side = { p: [], u: [], i: [] }, W = nv + 3;
  const lips = [[], []]; let along = 0, prev = null;
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, row = Array.from({ length: nv + 1 }, (_, j) => new THREE.Vector3(...sh.at(u, j / nv)));
    if (prev) along += prev.distanceTo(row[nv >> 1]); prev = row[nv >> 1].clone();
    const out = [0, nv].map((j, k) => { const dir = row[j].clone().sub(row[nv - j]).setY(0).normalize(); const w = 0.14 + q() * 0.12 - (q() < 0.14 ? 0.16 : 0); return { p: row[j].clone().addScaledVector(dir, w), dir }; });
    const all = [out[0].p, ...row, out[1].p];
    all.forEach((v, j) => { const e = Math.min(j, W - 1 - j), k = e === 0 ? [0.5, 0.3, 0.16] : e === 1 ? [0.74, 0.55, 0.36] : [1, 1, 1]; top.p.push(v.x, v.y + 0.004, v.z); top.u.push(along / 2, (j - W / 2 + 0.5 < 0 ? -1 : 1) * v.distanceTo(row[nv >> 1]) / 2); top.c.push(...k); });
    out.forEach((o, k) => lips[k].push([o.p, o.dir, along]));
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j; top.i.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  for (const lip of lips) {
    const n = side.p.length / 3;
    lip.forEach(([p, d, l]) => { [[0, 0, 1], [0.08, -0.08, 0.82], [0.02 + q() * 0.06, -0.46 - q() * 0.08, 0]].forEach(([out, dy, v]) => { side.p.push(p.x + d.x * out, p.y + dy, p.z + d.z * out); side.u.push(l / 1.6, v); }); });
    for (let i = 0; i < nu; i++) for (let j = 0; j < 2; j++) { const a = n + i * 3 + j; side.i.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  }
  const make = (d, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); if (d.c) g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); g.setIndex(d.i); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = true; group.add(o); };
  make(top, phys({ map: waferTex(), bumpMap: waferTex(), bumpScale: 3, vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
  make(side, phys({ map: waferCut(), roughness: 0.75, side: THREE.DoubleSide }));
  return group;
}

const GOAL = [-39, 16, -41];
const D = new THREE.Vector3(-1, 0, -1).normalize(), SIDE = new THREE.Vector3(1, 0, -1).normalize();
const at = (s, t, y) => new THREE.Vector3(GOAL[0], 0, GOAL[2]).addScaledVector(D, s).addScaledVector(SIDE, t).setY(y);

let finale = 0, doneAt = 0, houseLit = 0, sky = 0, lastMood = null;

function build(kit) {
  const { group, fixed, anim, low } = kit, b = batch(), r = rng(77);
  const wood = flat('#6b4326'), dark = flat('#1c1210'), red = gloss('#a5202e'), cream = flat('#efe0c0'), black = flat('#141414'), white = flat('#e8e8e4'), grey = flat('#8a8a86'), grey2 = flat('#55555a');
  const GY = -9;
  saved = null; sky = 0; lastMood = null;
  const earth = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), phys({ color: '#141020', roughness: 1 })); earth.rotation.x = -Math.PI / 2; earth.position.set(-10, GY, -10); earth.receiveShadow = true; fixed.add(earth);

  // 場面ごとの舞台装置。玉のいる場面のものだけが下からせり上がる
  const sets = [];
  const setOf = (want, rate = 4) => { const g = new THREE.Group(); group.add(g); sets.push({ g, want, rate, k: -1 }); return g; };
  const mat = (tex, glowing, o = {}) => new THREE.MeshStandardMaterial({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: glowing, roughness: 1, fog: false, ...o });
  // 立てた 1 枚。裏からは見えないので、向きを回しても玉を隠さない
  const stand = (g, tex, w, h, x, y0, z, ry = 0, glowing = 0.35) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(tex, glowing, { alphaTest: 0.5 })); m.position.set(x, y0 + h / 2, z); m.rotation.y = ry; g.add(m); return m; };
  const lay = (g, tex, x0, x1, z0, z1, y, glowing = 0.12) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat(tex, glowing)); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); return m; };
  const tiled = (tex, u, v) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(u, v); return tex; };
  const slab = (g, tex, x0, x1, y0, y1, z0, z1, glowing = 0.12) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat(tex, glowing)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); return m; };
  const E = Math.PI / 2;

  const inLobby = (p) => p.x > 1 && p.y < 7 && p.z > 10;
  const inTown = (p) => !inLobby(p) && p.z > 13.5 && p.y < 8 && p.x < 2;
  const inSea = (p) => p.z <= 15 && p.z > -10 && p.x > -28 && p.y < 15.5;
  const inMeadow = (p) => p.z <= 3 && p.x > -30 && p.y > 8 && p.y < 15.5;
  const inValley = (p) => p.x <= -30 && p.y < 12.5;
  const inHall = (p) => p.y >= 12.5 && p.x < -34;

  // 厚みのある書き割り。同じ形の板を奥へ重ねて、切り口を見せる
  const thick = (m, n = 5, step = 0.05) => { const back = new THREE.MeshStandardMaterial({ map: m.material.map, color: '#4a382c', alphaTest: 0.5, roughness: 1, fog: false }); for (let i = 1; i <= n; i++) { const c = new THREE.Mesh(m.geometry, back); c.position.z = -i * step; m.add(c); } return m; };

  // 古い映画館のロビーと客席
  { const g = setOf(inLobby);
    lay(g, tiled(paint(512, 512, carpet, 3), 4, 3), -2, 40, 15, 40, -1.16);
    stand(g, paint(2048, 768, lobbyWall, 4), 40, 15, 18, -1.2, 15, 0, 0.3);
    stand(g, paint(1536, 768, screenWall, 5), 36, 18, -2.05, -1.2, 20, E, 0.3);
    const c = batch();
    for (const x of [6.8, 17.5, 29]) { rod(c, 0.04, 5, brass, x, 7.4, 16.8); for (const [y, rr, n] of [[4.9, 1.1, 10], [5.5, 0.65, 7]]) { c.add(new THREE.TorusGeometry(rr, 0.06, 5, 20), brass, x, y, 16.8, E); for (let i = 0; i < n; i++) { const a = i / n * 6.28, px = x + Math.cos(a) * rr, pz = 16.8 + Math.sin(a) * rr; orb(c, 0.13, glow('#ffe2a0|2.4'), px, y + 0.25, pz); orb(c, 0.07, glow('#cfe8ff|1.2'), px, y - 0.25, pz); } } orb(c, 0.28, brass, x, 4.5, 16.8); }
    // ロビーの台へ上がる赤いじゅうたんの階段
    for (let i = 0; i < 3; i++) { const y = -0.3 - i * 0.3, z = 24.3 + i * 0.55; block(c, 8.6 + i * 0.5, 0.24, 0.6, flat('#98202e'), 23.5, y, z); block(c, 8.6 + i * 0.5, 0.06, 0.06, brass, 23.5, y + 0.13, z + 0.29); }
    for (const x of [18.9, 28.1]) { rod(c, 0.12, 1.6, brass, x, -0.3, 25.9); orb(c, 0.2, brass, x, 0.55, 25.9); }
    // 切符売り場の屋根
    for (let i = 0; i < 9; i++) { const x = 20.8 + i * 0.3, m = i % 2 ? cream : red; block(c, 0.3, 0.1, 1.5, m, x, 2.95 - 0.0, 18.55); orb(c, 0.16, m, x, 2.9, 19.3, 1); }
    block(c, 2.9, 0.16, 1.2, brass, 22, 3.12, 18.45); c.add(CONE, red, 22, 3.6, 18.45, 0, Math.PI / 4, 0, 1.9, 0.8, 0.8); orb(c, 0.16, brass, 22, 4.08, 18.45);
    c.flush(g, false);
  }

  // 無声の町。石畳の通りと、書き割りの家並みと、月の幕
  { const g = setOf(inTown);
    lay(g, tiled(paint(512, 512, cobble, 6), 6, 4), -34, 12, 9, 36, 2.38);
    stand(g, paint(2048, 768, (c2, w, h, r) => nightSky(c2, w, h, r, w * 0.4, h * 0.5), 7), 44, 17, -14, 2.3, 9.6, 0, 0.45);
    stand(g, paint(1536, 768, (c2, w, h, r) => nightSky(c2, w, h, r, w * 0.3, h * 0.3), 8), 30, 17, -26.5, 2.3, 24, E, 0.45);
    const row = paint(1536, 512, (c2, w, h, r) => houses(c2, w, h, r, false), 9);
    thick(stand(g, row, 18, 4.6, -30, 2.38, 12.6)); thick(stand(g, row, 17, 4.6, -5, 2.38, 12.6));
    thick(stand(g, paint(1280, 512, (c2, w, h, r) => houses(c2, w, h, r, false), 12), 16, 6, -24.5, 2.38, 22, E));
    // 手前の家は低くして、通りをはさむ
    const low = paint(1536, 256, (c2, w, h, r) => houses(c2, w, h, r, true), 10);
    thick(stand(g, low, 26, 2.6, -10, 2.38, 27.5, 0, 0.25));
    const c = batch();
    slab(g, paint(512, 256, masonry, 11), -7.9, -2.1, 2.38, 3.1, 18.1, 23.9);
    // 書き割りの裏の木組み。端からのぞく
    for (const x of [-20.6, -13.6]) { rod(c, 0.09, 6.8, wood, x, 5.7, 12.3); block(c, 0.1, 4.6, 0.1, wood, x, 4.4, 11.9, 0, 0); c.add(BOX, wood, x, 4.3, 11.6, 0.6, 0, 0, 0.1, 4.4, 0.1); }
    // 家の裏の支えと、煙突の煙
    for (const [x, z] of [[-27, 12.6], [-21.6, 12.6], [-12.6, 12.6], [-4, 12.6]]) { rod(c, 0.07, 5, wood, x, 4.8, z - 0.45); c.add(BOX, wood, x, 4.1, z - 1.3, 0.55, 0, 0, 0.11, 4, 0.11); block(c, 0.12, 0.12, 2, wood, x, 2.45, z - 1.3); }
    c.flush(g, false);
    const puffs = []; for (const [x, y, z] of [[-24.6, 8.1, 21], [-24.6, 7.6, 25.5], [-9, 6.8, 12.5], [-19, 6.6, 12.5]]) for (let i = 0; i < 5; i++) { const o = halo('#8c8c94', 1, 0.2); o.material.blending = THREE.NormalBlending; g.add(o); puffs.push([o, x + (r() - 0.5) * 0.35, y + r() * 0.3, z, i / 5]); }
    anim.push((t) => { for (const [o, x, y, z, u] of puffs) { const k = (u + t * 0.11) % 1; o.position.set(x + k * 1.4 + Math.sin(k * 7 + x) * 0.15, y + k * 2.6, z); const q = 0.7 + Math.abs(Math.sin(u * 17)) * 0.7; o.scale.set((0.8 + k * 3.2) * q, (0.8 + k * 1.6) / q, 1); o.material.rotation = u * 9 + k; o.material.opacity = 0.26 * Math.sin(k * Math.PI); } });
    // 水たまりと、街灯の映り込み
    const wet = new THREE.MeshStandardMaterial({ color: '#0c0d12', roughness: 0.04, metalness: 0.85, transparent: true, opacity: 0.78, depthWrite: false });
    const glint = new THREE.MeshBasicMaterial({ map: glowTex('#ffffff'), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
    const pools = [], glints = [];
    for (const [x, y, z, rx, rz] of [[-19.3, 4.012, 16.4, 1.2, 0.7], [-14.7, 4.012, 21.6, 1.0, 1.3], [-18, 4.012, 22.6, 0.8, 0.5], [-14.6, 4.012, 15.2, 0.7, 0.45], [-23, 2.4, 19, 1.6, 2.2], [-9, 2.4, 25.4, 2.4, 0.9], [-16, 2.4, 26, 1.8, 0.8]]) {
      const geo = new THREE.CircleGeometry(1, 40), v = geo.attributes.position; for (let i = 1; i < v.count; i++) { const a = Math.atan2(v.getY(i), v.getX(i)), k = 1 + 0.2 * Math.sin(a * 3 + x) + 0.12 * Math.sin(a * 5 + z); v.setXY(i, v.getX(i) * k, v.getY(i) * k); }
      geo.scale(rx, rz, 1).rotateX(-Math.PI / 2).translate(x, y, z); pools.push(geo);
      glints.push(new THREE.PlaneGeometry(0.55, Math.min(rx, rz) * 2.6).rotateZ(Math.PI / 4).rotateX(-Math.PI / 2).translate(x - rx * 0.2, y + 0.006, z - rz * 0.1));
    }
    for (const [list, m] of [[pools, wet], [glints, glint]]) { const o = new THREE.Mesh(mergeGeometries(list), m); o.userData.fx = true; g.add(o); }
    // 雨
    const drop = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.018, 0.7), fxMat('#e8ecf4', 0.3), 320), o = new THREE.Object3D(), q = rng(47), seeds = Array.from({ length: 320 }, () => [-26 + q() * 24, 11 + q() * 17, q()]);
    drop.userData.fx = true; drop.frustumCulled = false; g.add(drop);
    anim.push((t) => { if (!g.visible) return; seeds.forEach(([x, z, u], i) => { const k = (u + t * 1.3) % 1; o.position.set(x - k * 0.8, 11 - k * 8.6, z); o.rotation.set(0, Math.PI / 4, -0.09); o.updateMatrix(); drop.setMatrixAt(i, o.matrix); }); drop.instanceMatrix.needsUpdate = true; });
  }

  // 青と橙の海。大きな波の書き割りが何段も左右に動く
  const waves = [];
  const waveGeo = (len, amp) => { const s = new THREE.Shape(); s.moveTo(0, -5); s.lineTo(0, 0); for (let i = 0; i < len; i += 2.4) s.bezierCurveTo(i + 0.9, amp * 0.3, i + 1.6, amp * 1.5, i + 2.4, 0); s.lineTo(len, -5); return new THREE.ShapeGeometry(s, 8); };
  const sea = (g, c, len, amp, x, y, z, ry, i) => { const w = new THREE.Group(), m = new THREE.Mesh(waveGeo(len, amp), flat(c)), foam = new THREE.Mesh(m.geometry, flat('#d4ecfa')); m.material.side = THREE.FrontSide; foam.position.set(-0.16, 0.14, -0.06); w.add(foam, m); w.rotation.y = ry; const along = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); w.position.set(x, y, z).addScaledVector(along, -len / 2); g.add(w); waves.push([w, w.position.clone(), along, i]); };
  { const g = setOf(inSea);
    lay(g, tiled(paint(512, 512, water, 13), 5, 4), -34, 4, -9.5, 15.5, 2.2, 0.3);
    stand(g, paint(1536, 768, blueSky, 14), 40, 20, -30, 1, 2, E, 0.5);
    [['#2a6a9e', -28.6, 5.6], ['#1c5084', -26.4, 4.4], ['#3b86bc', -24.2, 3.2]].forEach(([c, x, y], i) => sea(g, c, 36, 1.3, x, y, 2, E, i));
    sea(g, '#2f78ae', 26, 1.1, -10.2, 3.1, 4, E, 3); sea(g, '#1a4a7c', 26, 1, -7.6, 2.7, 5, E, 4);
    // 台の下は石垣
    const stones = paint(1024, 1024, masonry, 15);
    slab(g, stones, -20.1, -13.9, 2.2, 10.62, -9.1, -1.05); slab(g, stones, -20.1, -13.9, 2.2, 4.9, 0.9, 6.1);
    // 野原の下は舞台裏。幕の前に木の骨組みと支柱
    const cloth = new THREE.Mesh(drapeGeo(28, 16.8, 15, 0.3), velvet('#7a2c38')); cloth.position.set(0.1, -0.65, -9.85); cloth.receiveShadow = true; g.add(cloth);
    const c = batch(), timber = flat('#b07c4a'), timber2 = flat('#8a5c36');
    for (let x = -13.2; x <= 12.4; x += 3.2) { block(c, 0.26, 16.8, 0.26, timber, x, -0.65, -9.36); for (const y of [7.4, 3.5, -0.4]) orb(c, 0.11, brass, x, y, -9.18); }
    for (const y of [7.4, 3.5, -0.4]) block(c, 26.4, 0.24, 0.16, timber2, -0.4, y, -9.3);
    for (let i = 0; i < 8; i++) { const x = -11.6 + i * 3.2, k = i % 2 ? 1 : -1; for (const y of [5.45, 1.55]) block(c, 4.9, 0.14, 0.1, timber, x, y, -9.44, 0, k * (y > 3 ? 1 : -1) * 0.883); }
    block(c, 28, 0.18, 0.3, brass, 0.1, 7.72, -9.62);
    c.flush(g, false);
  }
  { const g = setOf((p) => inSea(p) && p.y < 8.5);
    stand(g, paint(1536, 768, blueSky, 16), 36, 18, -16, 1, -12, 0, 0.5);
    sea(g, '#2a6a9e', 34, 1.4, -18, 5.4, -9.4, 0, 5); sea(g, '#3b86bc', 34, 1.2, -18, 3.9, -7.6, 0, 6);
  }
  anim.push((t) => { for (const [o, p, along, i] of waves) { o.position.copy(p).addScaledVector(along, Math.sin(t * 0.9 + i * 2.1) * 1.3); o.position.y += Math.sin(t * 1.5 + i * 1.4) * 0.28; } });

  // 総天然色の野原。丘を重ねて、花の帯を地平線まで流す
  { const g = setOf(inMeadow, 5);
    lay(g, tiled(paint(1024, 1024, flowerField, 17), 2, 2), -36, 10, -41, -9.6, 7.8, 0.3);
    // 草地の端の土手。土の断面
    { const geo = new THREE.PlaneGeometry(17, 1, 58, 8), P = geo.attributes.position, q = rng(77);
      for (let i = 0; i < P.count; i++) { const d = 0.5 - P.getY(i), edge = d < 0.01 || d > 0.99; P.setXYZ(i, P.getX(i), 9.97 - d * 2.25, -11.33 + d * 1.76 + (edge ? 0 : (q() - 0.5) * 0.22)); }
      geo.computeVertexNormals();
      const bank = new THREE.Mesh(geo, mat(paint(2048, 384, soilCut, 78), 0.14)); bank.position.x = -15.6; bank.receiveShadow = true; g.add(bank); }
    stand(g, paint(2048, 1024, rainbowSky, 18), 64, 30, -20, 6, -41, 0, 0.62);
    stand(g, paint(1024, 1024, (c2, w, h, r) => rainbowSky(c2, w, h, r, false), 28), 40, 30, -45, 6, -22, E, 0.55);
    // ゴールの台は、遠くの山の上
    stand(g, paint(1024, 1024, (c2, w, h, r) => {
      // ゴールの岩山。日の当たる左と影の右、草の段、登り道
      const edge = []; for (let i = 0; i <= 24; i++) { const u = i / 24; edge.push([w * (0.26 - 0.25 * u ** 1.6) + (r() - 0.5) * 34, h * u]); }
      const right = []; for (let i = 24; i >= 0; i--) { const u = i / 24; right.push([w * (0.74 + 0.25 * u ** 1.6) + (r() - 0.5) * 34, h * u]); }
      c2.beginPath(); c2.moveTo(w * 0.26, 0); for (const [x, y] of edge) c2.lineTo(x, y); for (const [x, y] of right) c2.lineTo(x, y); c2.closePath(); c2.fillStyle = grad(c2, h, ['#a88c78', '#7c6a66', '#48585a']); c2.fill(); c2.save(); c2.clip();
      c2.fillStyle = 'rgba(34,24,52,.34)'; c2.beginPath(); c2.moveTo(w * 0.52, 0); for (let y = 0; y <= h; y += h / 12) c2.lineTo(w * (0.52 + y / h * 0.12) + (r() - 0.5) * 70, y); c2.lineTo(w, h); c2.lineTo(w, 0); c2.fill();
      c2.lineCap = 'round';
      for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, len = 16 + r() * 60; c2.strokeStyle = r() < 0.5 ? 'rgba(46,26,24,.42)' : 'rgba(255,226,190,.3)'; c2.lineWidth = 3 + r() * 9; c2.beginPath(); c2.moveTo(x, y); c2.lineTo(x + (x - w / 2) * 0.05 + (r() - 0.5) * 12, y + len); c2.stroke(); }
      for (const v of [0.2, 0.42, 0.66, 0.88]) for (let x = 0; x < w; x += 9) { const y = h * v + Math.sin(x * 0.014 + v * 20) * 26 + r() * 10; disc(c2, x, y + 12, 13 + r() * 12, 'rgba(24,20,16,.3)'); disc(c2, x, y, 10 + r() * 14, ['#3c6c34', '#5a8a38', '#86a444'][r() * 3 | 0]); if (r() < 0.14) disc(c2, x, y - 8, 4 + r() * 5, BLOOMS[r() * 7 | 0]); }
      c2.strokeStyle = '#e4c890'; c2.lineWidth = 15; c2.beginPath(); c2.moveTo(w * 0.3, h); c2.bezierCurveTo(w * 0.95, h * 0.78, w * 0.1, h * 0.55, w * 0.62, h * 0.36); c2.bezierCurveTo(w * 0.78, h * 0.24, w * 0.4, h * 0.14, w * 0.5, 0); c2.stroke();
      for (let i = 0; i < 90; i++) { const x = r() * w, y = h * (0.3 + r() * 0.7), k = 10 + r() * 16; disc(c2, x + 6, y + 6, k, 'rgba(16,20,24,.35)'); disc(c2, x, y, k, '#2c5434'); disc(c2, x - k * 0.3, y - k * 0.3, k * 0.55, '#6c9444'); }
      c2.restore();
    }, 34), 17, 8.9, -39, 7, -38.2, 0, 0.45);
    [['#2c5c48', -38, 5.6], ['#447438', -34, 4.4], ['#6c8c34', -30, 3.3]].forEach(([c, z, h], i) => { const gg = setOf(inMeadow, 4 - i); stand(gg, paint(2048, 384, hillFlat(c, i), 19 + i), 48, h, -14, 7.8, z, 0, 0.42); });
    { const gg = setOf(inMeadow, 2.4); // 丘の書き割りは、野原の地面の端（z=-9.6）で切る
      for (const [c, k, seed, w, h, x, z] of [['#3c6c38', 3, 24, 20, 4.6, -31, -9], ['#688830', 4, 25, 22, 3.4, -28, -11]]) {
        const w1 = -9.6 - (z - w / 2), m = stand(gg, paint(1024, 384, hillFlat(c, k), seed), w1, h, x, 7.8, -9.6 - w1 / 2, E, 0.42), uv = m.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - (1 - uv.getX(i)) * w1 / w);
      } }
    const sides = paint(1024, 128, (c2, w, h, r) => { rect(c2, 0, 0, w, h, grad(c2, h, ['#6e4a30', '#4a2c1c'])); for (let i = 0; i < 260; i++) { const x = r() * w, y = 30 + r() * h, k = 2 + r() ** 3 * 12; disc(c2, x + 2, y + 3, k, 'rgba(20,10,4,.5)'); disc(c2, x, y, k, ['#98704c', '#7c5638', '#b08c66'][i % 3]); } c2.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = r() * w, len = 12 + r() ** 2 * 62; c2.strokeStyle = ['#2c5428', '#44702e', '#688234'][i % 3]; c2.lineWidth = 3 + r() * 6; c2.beginPath(); c2.moveTo(x, 0); c2.quadraticCurveTo(x + r() * 14 - 7, len * 0.6, x + r() * 22 - 11, len); c2.stroke(); } for (let i = 0; i < 70; i++) disc(c2, r() * w, 4 + r() * 34, 2 + r() * 3, BLOOMS[i % 7]); }, 26);
    slab(g, sides, -24.15, -9.85, 7.8, 9.72, -27.15, -11.85, 0.3);
  }
  // 抜けた瞬間に、扉から花びらがあふれる
  { const n = 240, petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 8).scale(1, 0.62, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), o = new THREE.Object3D(), q = rng(31);
    const vel = Array.from({ length: n }, (_, i) => { petals.setColorAt(i, lin(['#ffc4d4', '#fff0cc', '#ff9cb8', '#ffdc8c', '#e8c8ff', '#ffffff', '#ffb490'][i % 7])); return [(q() - 0.5) * 9, 3 + q() * 6, -2 - q() * 9, q() * 6, q() * 0.5]; });
    petals.frustumCulled = false; petals.visible = false; group.add(petals); let from = -1;
    anim.push((t, w) => {
      const p = w.ball, over = p.z < -7.5 && p.z > -27 && p.y > 9 && p.y < 15 && p.x > -25;
      if (from < 0 && over) from = w.t; if (p.z > -5 && p.y > 8) from = -1;
      const a = from < 0 ? -1 : w.t - from; petals.visible = a >= 0 && a < 6;
      if (petals.visible) { vel.forEach(([vx, vy, vz, ph, d], i) => { const u = Math.max(0, a - d * 0.6), k = (1 - Math.exp(-1.6 * u)) / 1.6; o.position.set(-17 + vx * k, Math.max(10.05, 13 + vy * k - u * u * 0.55), -5 + vz * k + Math.sin(u * 2 + ph) * 0.3); o.rotation.set(u * 3 + ph, ph, u * 2); o.scale.setScalar(u ? 1 : 0); o.updateMatrix(); petals.setMatrixAt(i, o.matrix); }); petals.instanceMatrix.needsUpdate = true; }
    });
  }
  // 横に広い画面の谷。夕焼けの幕
  { const g = setOf(inValley);
    lay(g, tiled(paint(512, 512, sand, 27), 5, 5), -56, -24, -52, 0, 6.55, 0.2);
    stand(g, paint(2048, 768, sunsetSky, 29), 60, 24, -56, 4, -24, E, 0.6);
    stand(g, paint(2048, 768, sunsetSky, 30), 44, 24, -36, 4, -50, 0, 0.6);
  }
  let last = null;
  anim.push((t, w) => {
    const dt = last === null ? 1 : Math.min(1, Math.max(0, t - last)); last = t;
    for (const s of sets) { const to = s.want(w.ball) && !w.done ? 1 : (w.done && s.want === inHall ? 1 : 0); s.k = s.k < 0 ? to : s.k + (to - s.k) * Math.min(1, s.rate * dt); const off = 1 - s.k; s.g.position.y = -off * off * 26; s.g.visible = s.k > 0.04; }
  });

  anim.push(() => kiji.follow(group));

  // ---- 1 ロビーと客席 ----
  // もぎりの台
  block(b, 2, 1.3, 0.9, red, 22, 0.65, 18.55); block(b, 2.3, 0.14, 1.1, brass, 22, 1.36, 18.55); for (const x of [21.1, 22.9]) rod(b, 0.07, 1.2, brass, x, 2, 18.55); block(b, 2.4, 0.3, 1.2, red, 22, 2.7, 18.55);
  { const s = signMesh('入場券', 1.6, 0.45, { bg: '#f2e2b8', fg: '#7a1c20', lit: 0.5 }); s.position.set(22, 2.25, 19.2); group.add(s); }
  // 切符の半券と、ねずみ
  for (let i = 0; i < 9; i++) block(b, 0.3, 0.02, 0.16, cream, 21 + r() * 2.2, 0.02, 19.3 + r() * 0.6, r() * 3);
  // ポップコーンの機械
  { const x = 26.6, z = 18.7; block(b, 1.3, 0.9, 1, red, x, 0.45, z); for (const [dx, dz] of [[-0.6, -0.45], [0.6, -0.45], [-0.6, 0.45], [0.6, 0.45]]) rod(b, 0.05, 1.4, brass, x + dx, 1.6, z + dz); block(b, 1.5, 0.25, 1.2, red, x, 2.4, z); b.add(CONE, brass, x, 2.75, z, 0, Math.PI / 4, 0, 1, 0.5, 0.8);
    for (let i = 0; i < 70; i++) orb(b, 0.11 + r() * 0.05, cream, x - 0.45 + r() * 0.9, 1.0 + r() * 0.45, z - 0.3 + r() * 0.6);
  }
  // 看板の電球。上の枠を点滅させる
  const bulbs = [];
  { const s = signMesh('今夜かぎり', 3.6, 0.8, { bg: '#2a1018', fg: '#ffd98a', lit: 1 }); s.position.set(24.4, 2.9, 17.75); group.add(s);
    const g = new THREE.SphereGeometry(0.09, 8, 6), ims = ['#ffd27a|3', '#ff9a6a|3'].map((k) => { const im = new THREE.InstancedMesh(g, glow(k), 13); group.add(im); return im; });
    for (let i = 0; i < 26; i++) { const t = i / 26, P = t < 0.4 ? [22.4 + t / 0.4 * 4, 3.45] : t < 0.5 ? [26.4, 3.45 - (t - 0.4) / 0.1] : t < 0.9 ? [26.4 - (t - 0.5) / 0.4 * 4, 2.35] : [22.4, 2.35 + (t - 0.9) / 0.1]; bulbs.push([ims[i % 2], i >> 1, P]); }
  }
  { const o = new THREE.Object3D(); anim.push((t) => bulbs.forEach(([im, n, P], i) => { o.position.set(P[0], P[1], 17.82); o.scale.setScalar((Math.floor(t * 5) + i) % 3 ? 1.1 : 0.55); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.instanceMatrix.needsUpdate = true; })); }
  // 客席の赤いびろうどの椅子
  const seat = kiji.velvet('#8c1426', { sheen: 0.8, sheenColor: '#ff8a78', roughness: 0.75 }), knob = kiji.brass('#d8a648');
  const chair = (x, y, z, ry, m = seat) => { block(b, 0.7, 0.18, 0.6, m, x, y + 0.45, z, ry); b.add(chairBack, m, x + Math.sin(ry) * 0.3, y + 0.5, z + Math.cos(ry) * 0.3, 0, ry); for (const s of [-0.34, 0.34]) orb(b, 0.08, knob, x + Math.sin(ry) * 0.3 + Math.cos(ry) * s, y + 1.22, z + Math.cos(ry) * 0.3 - Math.sin(ry) * s); for (const s of [-0.36, 0.36]) block(b, 0.08, 0.14, 0.62, brass, x + Math.cos(ry) * s, y + 0.62, z - Math.sin(ry) * s, ry); rod(b, 0.06, 0.45, dark, x, y + 0.2, z); };
  for (let i = 0; i < 8; i++) { const x = 7.3 + i * 0.92; chair(x, -0.3, 18.2, -Math.PI / 2); chair(x, -0.75, 17.1, -Math.PI / 2); chair(x, -0.3, 23.8, -Math.PI / 2); }
  const woodgrain = mat(paint(1024, 128, (c2, w, h, q) => { rect(c2, 0, 0, w, h, '#7a4422'); for (let i = 0; i < 190; i++) { const y = q() * h, ph = q() * 9; c2.strokeStyle = q() < 0.6 ? 'rgba(40,14,4,.5)' : 'rgba(226,150,84,.45)'; c2.lineWidth = 0.8 + q() * 2.6; c2.beginPath(); for (let x = 0; x <= w; x += 24) c2.lineTo(x, y + Math.sin(x / 130 + ph) * 3.5); c2.stroke(); } for (let i = 0; i < 6; i++) { const x = q() * w, y = q() * h; for (let k = 14; k > 2; k -= 3) { c2.strokeStyle = 'rgba(40,14,4,.55)'; c2.lineWidth = 1.5; c2.beginPath(); c2.ellipse(x, y, k * 2.2, k * 0.55, 0, 0, 7); c2.stroke(); } } for (let x = 0; x <= w; x += w / 5) rect(c2, x - 2, 0, 4, h, 'rgba(20,6,0,.7)'); }, 71), 0.12, { roughness: 0.45 });
    for (const [y, h, z, d] of [[-0.95, 0.2, 17.6, 2.6], [-0.75, 0.8, 24, 1.1]]) {
      b.add(BOX, woodgrain, 10.6, y, z, 0, 0, 0, 8, h, d);
      for (const dy of [-1, 1]) { block(b, 8.06, 0.05, 0.05, brass, 10.6, y + dy * h / 2, z + d / 2); block(b, 0.05, 0.05, d, brass, 14.6, y + dy * h / 2, z); }
      for (let i = 0; i <= 5; i++) { const x = 6.62 + i * 1.592; block(b, 0.16, h + 0.04, 0.06, brass, x, y, z + d / 2); for (const dy of [-0.3, 0.3]) orb(b, 0.05, dark, x, y + dy * h, z + d / 2 + 0.04, 1); }
      for (const zz of [z - d / 2 + 0.06, z + d / 2 - 0.06]) block(b, 0.06, h + 0.04, 0.16, brass, 14.62, y, zz);
    }
  orb(b, 0.14, grey, 9.4, -0.05, 18.9, 0.8); orb(b, 0.09, grey, 9.55, 0.05, 19.0); for (const s of [-1, 1]) orb(b, 0.035, flat('#d99'), 9.55 + s * 0.06, 0.15, 19.0); // ねずみ
  block(b, 0.28, 0.06, 0.34, red, 11.7, 0.2, 18.4, 0.5); // 忘れた手ぶくろ
  // 映写室の小窓とねこ
  { const x = 27.5, y = 3.4, z = 20; block(b, 0.3, 1.5, 1.8, wood, x, y, z); block(b, 0.1, 1, 1.3, glow('#ffe6a8|2.2'), x - 0.18, y, z); orb(b, 0.24, black, x - 0.3, y - 0.3, z + 0.25, 0.8); orb(b, 0.17, black, x - 0.3, y, z + 0.45); for (const s of [-0.1, 0.1]) b.add(CONE, black, x - 0.3, y + 0.18, z + 0.45 + s, 0, 0, 0, 0.07, 0.16, 0.07); rod(b, 0.18, 4, brass, x, 0.7, z); }
  // 映写の光の帯（台が渡る道）とほこり
  const cone = (from, to, r0, r1, op, color = '#ffe8b0') => { const v = to.clone().sub(from), len = v.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 40, 8, true), beamMat(color, op)); anim.push((t) => { m.material.uniforms.t.value = t; }); m.position.copy(from).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); m.userData.fx = true; group.add(m); return m; };
  const beamA = cone(new THREE.Vector3(9, 0.8, 21), new THREE.Vector3(-1.5, 6.4, 21), 0.5, 2.4, 0.13);
  const motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 5, 4), glow('#fff0c8|1.4'), 120), mo = new THREE.Object3D(), seeds = Array.from({ length: 120 }, () => [r(), r() * 6.28, r()]);
  motes.frustumCulled = false; group.add(motes);
  anim.push((t) => { seeds.forEach(([u, a, q], i) => { const k = (u + t * 0.02 * (0.5 + q)) % 1, rr = 0.5 + 1.5 * k; mo.position.set(9 - 10.5 * k + Math.cos(a + t * 0.4) * rr * q * 0.4, 0.8 + 5.6 * k + Math.sin(a + t * 0.6) * rr * q, 21 + Math.cos(a * 2 + t * 0.3) * rr * q); mo.updateMatrix(); motes.setMatrixAt(i, mo.matrix); }); motes.instanceMatrix.needsUpdate = true; beamA.material.uniforms.op.value = 0.12 + 0.012 * Math.sin(t * 24); });
  // スクリーンの枠。ここをくぐって映画の中へ
  { const x = -1.7; for (const z of [18.3, 23.7]) { block(b, 0.35, 7.5, 0.4, wood, x, 3.25, z); rod(b, 0.2, 0.7, brass, x, 7.2, z); } block(b, 0.35, 0.45, 5.8, wood, x, 6.9, 21); block(b, 0.36, 0.14, 5.8, brass, x, 6.6, 21);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) block(b, 0.18, 6.4 - i * 0.5, 0.3, red, x + 0.3, 3.4 + i * 0.25, 21 + s * (2.55 - i * 0.14)); }

  // ---- 2 白黒の無声映画（紙と木の書き割り） ----
  const cut = (shape, m, x, y, z, ry = 0, stick = true, s = 1) => { b.add(shape, m, x, y, z, 0, ry, 0, s, s, 1); if (stick) { rod(b, 0.07, y - GY, wood, x, (y + GY) / 2, z - 0.1); block(b, 0.08, 2.6, 0.08, wood, x - 0.7, y - 1.3, z - 0.35, 0, -0.55); } };
  const crescent = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absarc(0, 0, 1.4, 0.55, Math.PI * 2 - 0.55, false); s.absarc(0.75, 0, 1.0, Math.PI * 2 - 0.9, 0.9, true); return s; })(), { depth: 0.12, bevelEnabled: false, curveSegments: 24 });
  cut(crescent, white, -6.4, 9.4, 16.6, 0, false); rod(b, 0.02, 8, grey2, -6.4, 14.4, 16.66);
  const cloud = (() => { const s = new THREE.Shape(); s.moveTo(-1.6, 0); s.absarc(-0.9, 0, 0.7, Math.PI, 0.6, true); s.absarc(0, 0.35, 0.85, 2.6, 0.5, true); s.absarc(1, 0, 0.6, 2.2, 0, true); s.lineTo(-1.6, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); })();
  cut(cloud, grey, -3.2, 8.2, 17, 0, false); rod(b, 0.02, 8, grey2, -3.2, 13, 17); cut(cloud, white, -9.5, 7.4, 17.4, 0, false, 0.8); rod(b, 0.02, 8, grey2, -9.5, 12, 17.4); cut(cloud, grey, -2.6, 6.6, 24.6, 0, false, 0.55); rod(b, 0.02, 4, grey2, -2.6, 8.8, 24.6);
  // 手回しの撮影機（がたつく）
  const crank = new THREE.Group(); { block(b, 0.7, 0.7, 0.9, black, -7, 5.3, 23.4); for (const s of [-1, 1]) rod(b, 0.05, 1.7, wood, -7 + s * 0.35, 4.5, 23.4, 0, s * 0.3); for (const z of [23.2, 23.7]) rod(b, 0.34, 0.2, black, -7, 5.95, z, 0, Math.PI / 2); rod(b, 0.18, 0.4, black, -7.5, 5.35, 23.4, 0, Math.PI / 2);
    const h = new THREE.Group(); const arm = box(0.06, 0.45, 0.06, brass); arm.position.y = 0.2; const k = box(0.18, 0.06, 0.06, brass); k.position.set(0.08, 0.42, 0); h.add(arm, k); h.position.set(-6.62, 5.3, 23.4); h.rotation.y = Math.PI / 2; group.add(h); anim.push((t) => { h.rotation.x = Math.floor(t * 9) * 0.7; }); }
  // 字幕の札
  const title = (text, x, y, z, w, ry = 0) => { const s = signMesh(text, w, w * 0.6, { lit: 0.45 }); s.position.set(x, y, z); s.rotation.y = ry; group.add(s); block(b, w + 0.2, w * 0.6 + 0.2, 0.1, wood, x - Math.sin(ry) * 0.08, y, z - Math.cos(ry) * 0.08, ry); rod(b, 0.06, y - GY, wood, x - Math.sin(ry) * 0.15, (y + GY) / 2, z - Math.cos(ry) * 0.15); };
  title('夜の町に/風がふく', -4.2, 5.8, 18.1, 2.2); title('つづきは/橋の向こう', -11, 6.3, 18.6, 2.3);
  // 白黒の世界の小物（街灯）
  for (const [x, z] of [[-2.8, 23.5], [-7.6, 18.4], [-21.7, 17.6], [-12.5, 24.6]]) { rod(b, 0.07, 2.4, black, x, 5.2, z); rod(b, 0.16, 0.3, black, x, 4.15, z); orb(b, 0.24, glow('#fff|2.2'), x, 6.55, z); b.add(CONE, black, x, 6.9, z, 0, 0, 0, 0.35, 0.25, 0.35); const o = halo('#f4f4ff', 2.6, 0.55); o.position.set(x, 6.55, z); group.add(o); }
  // フィルムの傷
  const scratches = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.035, 1), fxMat('#ffffff', 0.55), 16); scratches.userData.fx = true; scratches.frustumCulled = false; group.add(scratches);
  { const tall = Array.from({ length: 16 }, () => 1.5 + r() * 2), o = new THREE.Object3D(); anim.push((t) => { const n = Math.floor(t * 9); tall.forEach((h, i) => { const q = rng(n * 31 + i * 7), on = q() < 0.4; o.position.set(-20 + q() * 18, 4 + q() * 5, 12 + q() * 12); o.rotation.set(0, Math.PI / 4, 0); o.scale.set(on ? 1 : 0, h, 1); o.updateMatrix(); scratches.setMatrixAt(i, o.matrix); }); scratches.instanceMatrix.needsUpdate = true; }); }

  // ---- 3 どたばたの世界 ----
  for (const [x, z, n] of [[-20.3, 22.8, 3], [-19, 23.2, 2], [-14, 23.3, 1]]) for (let i = 0; i < n; i++) { const y = 4.4 + i * 0.75; for (const dy of [-0.29, 0.29]) block(b, 0.8, 0.1, 0.8, grey2, x, y + dy, z, i * 0.0); b.add(BOX, grey2, x, y, z + 0.39, 0, 0, 0.72, 0.95, 0.08, 0.04); block(b, 0.75, 0.7, 0.75, i % 2 ? grey : white, x, y, z, i * 0.2); for (const s of [-1, 1]) block(b, 0.78, 0.08, 0.78, grey2, x, y + s * 0.28, z, i * 0.2); }
  title('どたばた/大そうどう', -16.2, 8, 13.1, 2.6);
  // 倒れるはしご。玉が来るとぱたん、また起き上がる
  const ladder = new THREE.Group(); for (const s of [-0.35, 0.35]) { const p = box(0.1, 3.4, 0.1, wood); p.position.set(s, 1.7, 0); ladder.add(p); } for (let i = 1; i < 8; i++) { const p = box(0.7, 0.07, 0.07, wood); p.position.y = i * 0.42; ladder.add(p); }
  ladder.position.set(-13.7, 4, 15); group.add(ladder); let hit = -9;
  anim.push((t, w) => { if (hit < 0 && Math.hypot(w.ball.x + 15.5, w.ball.z - 17) < 2.2 && w.ball.y < 6) hit = w.t; const a = hit < 0 ? 0 : w.t - hit; ladder.rotation.z = hit < 0 ? Math.sin(t * 2) * 0.04 : -Math.min(1.45, a * a * 2.2) + (a > 0.85 && a < 1.5 ? Math.abs(Math.sin(a * 14)) * 0.12 * (1.5 - a) : 0); if (a > 7) hit = -9; });
  // 黄色い紙の花（白黒の中にひとつだけ色）
  rod(b, 0.03, 0.55, flat('#5aa040'), -20.5, 4.3, 14.6); for (let i = 0; i < 6; i++) orb(b, 0.11, glow('#ffcc22|0.7'), -20.5 + Math.cos(i) * 0.13, 4.65, 14.6 + Math.sin(i) * 0.13, 0.5); orb(b, 0.08, flat('#a04a10'), -20.5, 4.7, 14.6);

  // ---- 4 青と橙の海 ----
  // 灯台と橙の火、青い月
  { const x = -23.5, z = 0; const st = tiled(paint(512, 256, masonry, 61), 2, 0.8), lm = ['#4a86c0', '#ffffff'].map((c2) => new THREE.MeshStandardMaterial({ map: st, bumpMap: st, bumpScale: 3, color: c2, roughness: 0.85 }));
    for (let i = 0; i < 5; i++) { rod(b, 0.9 - i * 0.11, 1.6, lm[i % 2], x, 3 + i * 1.6, z); rod(b, 0.98 - i * 0.11, 0.13, grey2, x, 3.8 + i * 1.6, z); if (i % 2 === 0) block(b, 0.3, 0.5, 0.1, black, x + 0.62 - i * 0.078, 3.1 + i * 1.6, z + 0.62 - i * 0.078, Math.PI / 4); } rod(b, 0.55, 0.14, black, x, 10.3, z); const fire = new THREE.Group();
    for (const [c, s] of [['#ff7a18|2.4', 1], ['#ffb63a|3', 0.65], ['#fff0a0|3', 0.35]]) { const m = new THREE.Mesh(CONE, glow(c)); m.scale.set(0.45 * s, 1.3 * s, 0.45 * s); m.position.y = 0.65 * s; fire.add(m); }
    fire.position.set(x, 10.4, z); group.add(fire); anim.push((t) => { fire.scale.set(1 + Math.sin(t * 13) * 0.1, 1 + Math.sin(t * 17) * 0.18, 1); }); rod(b, 1.2, 1.4, grey2, x, 2.4, z); }
  // 紙の舟
  const boat = new THREE.Group(); boat.add(new THREE.Mesh(poly([[-0.9, 0.3], [0.9, 0.3], [0.55, -0.2], [-0.55, -0.2]], 0.3), flat('#eef4ff')), new THREE.Mesh(poly([[-0.4, 0.3], [0, 1.1], [0.4, 0.3]], 0.05), flat('#dbe8f8'))); const lamp = new THREE.Mesh(BALL, glow('#ffa232|3')); lamp.scale.setScalar(0.13); lamp.position.set(0.7, 0.55, 0.15); boat.add(lamp); boat.rotation.y = -Math.PI / 2; boat.position.set(-13.2, 4.8, 9); group.add(boat);
  anim.push((t) => { boat.position.y = 4.8 + Math.sin(t * 1.5) * 0.3; boat.rotation.x = Math.sin(t * 1.1) * 0.12; });
  // 滑車と綱
  for (const s of [-1, 1]) { block(b, 0.22, 9.6, 0.22, wood, -17 + s * 1.35, 10.8, -0.95); const iron = kiji.brass('#7c766c', { roughness: 0.5 }); const g = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 10, 28), iron); for (let i = 0; i < 6; i++) { const sp = box(0.82, 0.06, 0.06, iron); sp.rotation.z = i * Math.PI / 6; g.add(sp); } g.add(cyl(0.11, 0.11, 0.3, iron, 12).rotateX(Math.PI / 2)); g.position.set(-17 + s * 1.05, 15.8, -0.95); group.add(g); anim.push((t, w) => { g.rotation.z = (w.movers.find((m) => m.skin === 'pulley')?.py || 0) * 1.7 * s; }); const hemp = new THREE.MeshStandardMaterial({ color: '#c8b088', roughness: 1 }); for (const ph of [0, Math.PI]) group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 81 }, (_, i) => new THREE.Vector3(-17 + s * 0.62 + Math.cos(i * 0.9 + ph) * 0.03, 11.8 + i * 0.05, -0.95 + Math.sin(i * 0.9 + ph) * 0.03))), 160, 0.035, 5), hemp)); }
  block(b, 3, 0.25, 0.3, wood, -17, 16.3, -0.95);

  // ---- 5 色のとびら ----
  { const z = -3.4; for (const x of [-19.4, -14.6]) { block(b, 0.55, 4.6, 0.55, grey, x, 14.3, z); orb(b, 0.4, white, x, 17, z); block(b, 0.8, 0.3, 0.8, grey2, x, 12.15, z); }
    block(b, 5.4, 0.55, 0.6, grey2, -17, 16.6, z); b.add(CONE, grey, -17, 17.45, z, 0, Math.PI / 4, 0, 3, 1.3, 0.3);
    // ひらいた扉。裏側が色にそまっている
    const leaf = new THREE.Group(), p = box(2.2, 4, 0.16, gloss('#2f9ad0')); p.position.set(1.1, 2, 0); leaf.add(p); for (const y of [0.8, 2.1, 3.3]) { const q = box(1.6, 0.8, 0.06, gloss('#f2c43a')); q.position.set(1.1, y, 0.12); leaf.add(q); } const k = new THREE.Mesh(BALL, brass); k.scale.setScalar(0.13); k.position.set(1.9, 1.9, 0.2); leaf.add(k);
    leaf.position.set(-19.1, 12, z - 0.1); leaf.rotation.y = 1.9; group.add(leaf);
    const light = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), fxMat('#ffdf9a', 0.16)); light.position.set(-17, 14.2, z - 0.05); light.userData.fx = true; group.add(light); }

  // ---- 6 色の野原 ----
  const hues = ['#c0203c', '#e09c20', '#d0608c', '#4878b0', '#efe6cc', '#7a48a0', '#cc5a20'];
  { const petals = new THREE.Shape(); for (let i = 0; i <= 20; i++) { const t = i / 20 * Math.PI * 2, k = 0.42 + 0.58 * Math.abs(Math.cos(t * 2.5)) ** 0.6; petals[i ? 'lineTo' : 'moveTo'](Math.cos(t) * k, Math.sin(t) * k); }
    const flat_ = new THREE.ShapeGeometry(petals).rotateX(-Math.PI / 2), head = new THREE.InstancedMesh(flat_, new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), 560), eye = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 0.8, 5, 1, true), new THREE.MeshStandardMaterial({ color: '#8c5410', roughness: 0.7 }), 560), o = new THREE.Object3D(); let n = 0;
    for (let i = 0; i < 70; i++) { let x = -23.5 + r() * 13, z = -26.5 + r() * 14; if (Math.hypot(x + 17, z + 19) < 2.4 || Math.abs(z + 23) < 1.4 && x < -20) continue;
      for (let k = 0; k < 8; k++, n++) { const size = 0.13 + r() * 0.1; o.position.set(x + r() * 1.2 - 0.6, 10.07 + r() * 0.1, z + r() * 0.9 - 0.45); o.rotation.set(r() * 0.3 - 0.05, r() * 6, r() * 0.3 - 0.15); o.scale.setScalar(size); o.updateMatrix(); head.setMatrixAt(n, o.matrix); head.setColorAt(n, lin(hues[i % 7])); o.scale.setScalar(size * 0.34); o.updateMatrix(); eye.setMatrixAt(n, o.matrix); } }
    head.count = eye.count = n; setOf(inMeadow, 5).add(head, eye); }
  // 葉を重ねた木
  { const leaf = new THREE.Shape(); leaf.moveTo(0, -1); leaf.quadraticCurveTo(0.8, -0.2, 0, 1); leaf.quadraticCurveTo(-0.8, -0.2, 0, -1);
    const spots = [[-23.3, -26.5, 1, 0], [-19, -27.8, 1.3, 1], [-13, -26, 0.9, 2], [-11, -20, 1.1, 3], [-11, -13.5, 0.8, 0], [-23.5, -13, 1.2, 1], [-25, -18, 0.8, 2]], PALS = [['#1e4c30', '#356a34', '#5c8a38', '#8ca442'], ['#8c3450', '#b85474', '#d8849c', '#ecb8b8'], ['#14503c', '#2a6e48', '#489050', '#7ca858'], ['#8c4a18', '#b87020', '#d8982c', '#e8c054']];
    const n = 260, im = new THREE.InstancedMesh(new THREE.ShapeGeometry(leaf, 5), new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), n * spots.length), o = new THREE.Object3D(), g = setOf(inMeadow, 5);
    let k = 0;
    spots.forEach(([x, z, sc_, pi]) => { rod(b, 0.2 * sc_, 1.6 * sc_, wood, x, 9.8 + 0.8 * sc_, z); for (const s of [-1, 1]) rod(b, 0.09 * sc_, 1 * sc_, wood, x + s * 0.3 * sc_, 9.8 + 1.7 * sc_, z, 0, -s * 0.7);
      const balls = [[0, 2.15, 0, 1.0], [-0.7, 1.75, 0.2, 0.7], [0.7, 1.8, -0.2, 0.75], [0.1, 2.8, 0, 0.62]];
      for (const [dx, dy, dz, rr] of balls) orb(b, rr * sc_ * 0.34, flat(PALS[pi][1]), x + dx * sc_, 9.8 + dy * sc_, z + dz * sc_);
      for (let i = 0; i < n; i++, k++) { const [dx, dy, dz, rr] = balls[i % 4], u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), R = rr * sc_ * (0.78 + r() * 0.34);
        o.position.set(x + dx * sc_ + Math.cos(a) * q * R, 9.8 + dy * sc_ + u * R, z + dz * sc_ + Math.sin(a) * q * R); o.lookAt(o.position.x + Math.cos(a) * q, o.position.y + u + 0.9, o.position.z + Math.sin(a) * q); o.rotateZ(r() * 6); o.scale.setScalar((0.13 + r() * 0.1) * sc_); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
        im.setColorAt(k, lin(PALS[pi][Math.max(0, Math.min(3, Math.floor((u + 1) * 1.5 + r() * 1.6)))])); } });
    g.add(im);
    // 草の房
    const blade = new THREE.ConeGeometry(0.035, 1, 3); blade.translate(0, 0.5, 0);
    const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: 0.9 }), 2400); let gi = 0;
    for (let t = 0; t < 480; t++) { let x = -23.8 + r() * 13.6, z = -26.8 + r() * 14.6; if (Math.hypot(x + 17, z + 19) < 2.6) continue; const edge = Math.min(x + 24, -10 - x, z + 27, -12 - z); if (edge > 2.5 && r() < 0.6) continue;
      for (let i = 0; i < 5; i++) { o.position.set(x + r() * 0.24 - 0.12, 9.98, z + r() * 0.24 - 0.12); o.rotation.set(r() * 0.8 - 0.4, r() * 6, r() * 0.8 - 0.4); o.scale.set(1, (edge < 1.2 ? 0.3 : 0.18) * (0.6 + r() * 0.8), 1); o.updateMatrix(); grass.setMatrixAt(gi, o.matrix); grass.setColorAt(gi++, lin(['#5c8c30', '#8ca83c', '#2c5c2c', '#b0b048'][(t + i) % 4])); } }
    grass.count = gi; g.add(grass); }
  const flies = Array.from({ length: 10 }, () => [-22 + r() * 10, 11 + r() * 2, -26 + r() * 12]);
  { const wings = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 10).scale(1, 0.75, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 20), o = new THREE.Object3D(); wings.frustumCulled = false; group.add(wings);
    for (let i = 0; i < 20; i++) wings.setColorAt(i, lin(['#ffd84a', '#fff4d8', '#ff9ab8', '#8ed0ff', '#ffb45a'][(i >> 1) % 5]));
    anim.push((t) => { flies.forEach(([x, y, z], i) => [-1, 1].forEach((s, k) => { o.position.set(x + Math.sin(t * 0.7 + i) * 1.3 + s * 0.16, y + Math.sin(t * 2 + i * 2) * 0.3, z + Math.cos(t * 0.5 + i) * 1.3); o.rotation.set(0, -s * Math.sin(t * 14 + i) * 1.1, 0); o.updateMatrix(); wings.setMatrixAt(i * 2 + k, o.matrix); })); wings.instanceMatrix.needsUpdate = true; }); }
  // ---- 7 広い画面の谷 ----
  const moon = canvasTex(512, (g, s) => { g.fillStyle = '#fff0c8'; g.fillRect(0, 0, s, s); const q = rng(5); g.fillStyle = 'rgba(200,160,110,.5)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(q() * s, q() * s, 6 + q() * 30, 5 + q() * 22, 0, 0, 7); g.fill(); } });
  const mo2 = new THREE.Mesh(new THREE.SphereGeometry(3.6, 32, 20), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: moon, emissiveIntensity: 1.1 })); mo2.position.set(-52, 17, -18); mo2.userData.fx = true; group.add(mo2);
  // お菓子の山と棒つきあめ、わたあめの雲
  { const g = setOf(inValley), geos = [], tops2 = [], top = [], cherry = phys({ color: '#c8102e', roughness: 0.15, clearcoat: 1, onBeforeCompile: candyShine }), stem = flat('#3a5a20');
    const PAL = [[['#c2476a', '#e8849a', '#f3c4b4', '#a8345a'], '#fff0e0'], [['#3d8f86', '#7cc4ae', '#e8d8a8', '#2f7078'], '#fbf4dc'], [['#c9702c', '#e8a84a', '#f6d884', '#a85028'], '#ffd9d0'], [['#7a4a92', '#a878b8', '#e8b8c8', '#5c3878'], '#e4f4e4'], [['#b83c3c', '#e06c58', '#f0b080', '#8c2c44'], '#fff0e0'], [['#b07a30', '#8a4a28', '#d8a050', '#6a3420'], '#f8c8d8']];
    [[-48, -30, 6.4, 12], [-52, -12, 7.4, 13.4], [-40, -39, 4.6, 9], [-30, -36, 5.4, 10.6], [-47, -18, 4.2, 9.2], [-25, -33, 3.3, 8]].forEach(([x, z, rd, t], i) => {
      const [bands, frost] = PAL[i], m = candyGeo(r, rd, t - 5, bands, frost); m.g.translate(x, 5, z); m.cream.translate(x, 5, z); geos.push(m.g); tops2.push(m.cream); top.push([x, z, t, m, rd]);
    });
    const mound = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, map: crumb(), bumpMap: crumb(), bumpScale: 1.4, roughness: 0.85 })); mound.receiveShadow = true; g.add(mound);
    const icing = new THREE.Mesh(mergeGeometries(tops2), phys({ vertexColors: true, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.15 })); icing.receiveShadow = true; g.add(icing);
    const sp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 5), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 600), o = new THREE.Object3D();
    for (let i = 0; i < 600; i++) { const [x, z, t, m, rd] = top[i % 6], a = r() * 6.283, u = 1 - r() * rd * 0.34 / (t - 5), rr = m.radius(u, a) + rd * 0.045 + 0.04; o.position.set(x + Math.cos(a) * rr, 5 + u * (t - 5) + 0.05, z + Math.sin(a) * rr); o.rotation.set(1.2 + r(), a, r() * 3); o.updateMatrix(); sp.setMatrixAt(i, o.matrix); sp.setColorAt(i, lin(BLOOMS[(i * 3 + i % 6) % 7])); }
    g.add(sp);
    const c = batch();
    for (const i of [0, 2, 3, 5]) { const [x, z, t, , rd] = top[i], k = rd * 0.13; c.add(new THREE.SphereGeometry(k, 20, 14), cherry, x, t + k * 0.7, z); rod(c, 0.05, k * 2, stem, x + k * 0.4, t + k * 2.2, z, 0, -0.45); }
    c.flush(g, false);
    // 棒つきあめの林
    const kinds = ['#f6ead8|#c02848', '#f8f0d0|#d8782a', '#eaf4e8|#2f8a80', '#f4e6f4|#8a48a0'];
    const disc3 = new THREE.CylinderGeometry(1, 1, 0.34, 28); disc3.rotateX(Math.PI / 2);
    const lolly = kinds.map((k) => { const face = new THREE.MeshStandardMaterial({ map: swirl(k), roughness: 0.3, emissive: '#fff', emissiveMap: swirl(k), emissiveIntensity: 0.14 }); const m = new THREE.InstancedMesh(disc3, [gloss(k.split('|')[1]), face, face], 8); m.count = 0; g.add(m); return m; });
    const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), flat('#f4ecd8'), 32); g.add(sticks); sticks.count = 0;
    for (let i = 0; i < 26; i++) { const x = -37 + r() * 12, z = -30 + r() * 15; if (Math.abs(z + 23.4) < 3.4) continue; const y = 4.6 + r() * 2.8, k = i % 4, size = 0.55 + r() * 0.5, m = lolly[k];
      o.position.set(x, y + size, z); o.rotation.set(0, Math.PI / 4 + r() * 0.5 - 0.25, r() * 6); o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix);
      o.position.set(x, (y + 5) / 2, z); o.rotation.set(0, 0, 0); o.scale.set(1, y - 5, 1); o.updateMatrix(); sticks.setMatrixAt(sticks.count++, o.matrix); }
    // 地面のグミと砂糖菓子
    const drop = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), phys({ roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, onBeforeCompile: candyShine }), 170); let n = 0;
    for (let i = 0; i < 260 && n < 170; i++) { const x = -54 + r() * 29, z = -50 + r() * 46; if (Math.hypot(x + 39, z + 23.5) < 6 || top.some(([px, pz, , , rd]) => Math.hypot(x - px, z - pz) < rd * 1.2)) continue; const size = 0.25 + r() ** 2 * 0.65; o.position.set(x, 6.55, z); o.rotation.set(0, r() * 6, 0); o.scale.set(size, size * (0.8 + r() * 0.5), size); o.updateMatrix(); drop.setMatrixAt(n, o.matrix); drop.setColorAt(n++, lin(['#c2476a', '#3d8f86', '#d8902c', '#7a4a92', '#efd8b0', '#b83c3c'][i % 6])); }
    drop.count = n; g.add(drop);
    anim.push((t) => { sp.visible = g.visible; });
  }
  // 赤い馬車の道しるべ
  rod(b, 0.08, 1.4, wood, -40.8, 10.7, -27.2); block(b, 1.3, 0.3, 0.08, cream, -40.8, 11.35, -27.2, 0.6); block(b, 1.1, 0.3, 0.08, cream, -40.8, 10.95, -27.2, -0.5);
  cone(new THREE.Vector3(-39, 9, -25), new THREE.Vector3(-39, 22, -43), 1.2, 3, 0.11);

  // ---- 8 客席と大スクリーン ----
  const yaw = Math.PI / 4, W = 13, H = 7.3, pics = [0, 1, 2, 3].map(reel);
  const sm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: pics[0], emissiveIntensity: 0.95, fog: false });
  const sc = at(19, 0, 18.4); const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), sm); screen.position.copy(sc); screen.rotation.y = yaw; group.add(screen);
  const frame = (dx, dy, w, h, m) => { const p = sc.clone().addScaledVector(SIDE, dx).addScaledVector(D, 0.15); block(b, w, h, 0.4, m, p.x, p.y + dy, p.z, yaw); };
  frame(0, H / 2 + 0.25, W + 1, 0.5, brass); frame(0, -H / 2 - 0.25, W + 1, 0.5, brass); frame(-W / 2 - 0.25, 0, 0.5, H + 1, brass); frame(W / 2 + 0.25, 0, 0.5, H + 1, brass);
  { const g = setOf(inHall), c = batch(), gold = kiji.brass('#d8a648', { roughness: 0.3 });
    const hang = (geo, m, s, t, y, ry = yaw) => { const p = at(s, t, y), o = new THREE.Mesh(geo, m); o.position.copy(p); o.rotation.y = ry; o.receiveShadow = true; g.add(o); return o; };
    // 両脇の寄せた幕と、上の飾り幕と房
    for (const k of [-1, 1]) hang(drapeGeo(2.9, 10.6, 6, 0.26, -k), velvet('#8e1224'), 18.55, k * (W / 2 + 0.35), 18.6);
    const vw = W + 4.4, n = 6, edge = (u) => -0.45 - Math.abs(Math.sin(u * n * Math.PI)) * 0.85;
    const val = drapeGeo(vw, 1, 30, 0.16), v = val.attributes.position; for (let i = 0; i < v.count; i++) { const u = v.getX(i) / vw + 0.5, t = v.getY(i) + 0.5; v.setY(i, t * 0.7 + (1 - t) * edge(u)); } val.computeVertexNormals();
    hang(val, velvet('#a8162c'), 18.2, 0, 22.7);
    const fringe = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 97 }, (_, i) => new THREE.Vector3((i / 96 - 0.5) * vw, edge(i / 96), 0.14))), 192, 0.07, 6); hang(fringe, gold, 18.2, 0, 22.7);
    for (let i = 0; i <= n; i++) { const p = at(18.05, (i / n - 0.5) * vw, 22.15); orb(c, 0.22, gold, p.x, p.y, p.z); c.add(new THREE.ConeGeometry(0.2, 0.7, 10), gold, p.x, p.y - 0.45, p.z); }
    // 金の柱
    const flute = new THREE.CylinderGeometry(0.42, 0.48, 11.4, 48, 1), fv = flute.attributes.position; for (let i = 0; i < fv.count; i++) { const a = Math.atan2(fv.getZ(i), fv.getX(i)), k = 1 - 0.09 * Math.abs(Math.sin(a * 8)); fv.setX(i, fv.getX(i) * k); fv.setZ(i, fv.getZ(i) * k); } flute.computeVertexNormals();
    for (const k of [-1, 1]) { const p = at(18.3, k * (W / 2 + 2.15), 0); c.add(flute, gold, p.x, 17.6, p.z); for (const [y, rr] of [[11.9, 0.75], [23.4, 0.7]]) { block(c, rr * 1.7, 0.45, rr * 1.7, gold, p.x, y, p.z, yaw); c.add(new THREE.TorusGeometry(rr * 0.72, 0.14, 8, 24), gold, p.x, y + (y < 20 ? 0.36 : -0.36), p.z, Math.PI / 2); } }
    // 上の横木と、日の出の飾り
    { const p = at(18.45, 0, 23.6); block(c, W + 5.6, 0.5, 0.5, gold, p.x, p.y, p.z, yaw); block(c, W + 6, 0.16, 0.7, gold, p.x, p.y + 0.36, p.z, yaw);
      for (let i = 0; i < 11; i++) { const a = (i - 5) / 5 * 1.4, len = i % 2 ? 1.2 : 1.7, q = at(18.45, Math.sin(a) * len * 0.75, 0); c.add(new THREE.ConeGeometry(0.17, len, 8), gold, q.x, 24 + Math.cos(a) * len * 0.75, q.z, 0, yaw, -a); }
      const h = at(18.3, 0, 24.1); c.add(new THREE.SphereGeometry(0.55, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), gold, h.x, 23.85, h.z); }
    // 銀幕の縁の玉飾り
    for (let i = 0; i <= 28; i++) for (const y of [-H / 2 - 0.06, H / 2 + 0.06]) { const p = sc.clone().addScaledVector(SIDE, (i / 28 - 0.5) * W).addScaledVector(D, -0.12); orb(c, 0.13, gold, p.x, p.y + y, p.z); }
    for (const k of [-1, 1]) for (const y of [-1, 1]) { const p = sc.clone().addScaledVector(SIDE, k * (W / 2 + 0.25)).addScaledVector(D, -0.2); c.add(new THREE.TorusGeometry(0.34, 0.11, 8, 20), gold, p.x, p.y + y * (H / 2 + 0.25), p.z, 0, yaw); orb(c, 0.2, gold, p.x, p.y + y * (H / 2 + 0.25), p.z); }
    c.flush(g, false);
  }
  // 客席の壁。映画館の建物の中にする
  const walls = [];
  { const g = setOf(inHall), tex = paint(1024, 640, hallWall, 33);
    const put = (s, t, y0, w, h, ry) => { const p = at(s, t, 0); walls.push(stand(g, tex, w, h, p.x, y0, p.z, ry, 0.16)); };
    put(19.9, 0, 9, 24, 17, yaw); put(12.4, -10.4, 9, 15.2, 17, yaw + Math.PI / 2); put(12.4, 10.4, 9, 15.2, 17, yaw - Math.PI / 2);
    const c = batch(), gold = kiji.brass('#b8883c', { roughness: 0.4 }), plaster = kiji.plaster('#c8ac84', { tone: 1.4 });
    for (const k of [-1, 1]) for (const s of [7, 11, 15, 19]) { const p = at(s, k * 10.2, 0), ry = yaw + Math.PI / 2; block(c, 0.7, 16, 0.3, plaster, p.x, 17, p.z, ry); block(c, 1, 0.5, 0.6, gold, p.x, 22.8, p.z, ry); block(c, 0.9, 0.9, 0.5, gold, p.x, 9.8, p.z, ry);
      const q = at(s + 2, k * 10, 0); orb(c, 0.3, glow('#ffdca0|2.2'), q.x, 18.2, q.z); c.add(new THREE.ConeGeometry(0.4, 0.5, 12), gold, q.x, 17.7, q.z, Math.PI); }
    c.flush(g, false);
  }
  { const g = setOf(inHall), c = batch(), low = 7.6;
    const rug = paint(512, 512, (g2, w, h, r) => { rect(g2, 0, 0, w, h, '#5c1420'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + (j % 2) / 2 + 0.25) * w / 4, y = (j + 0.5) * h / 4; for (let k = 0; k < 8; k++) disc(g2, x + Math.cos(k * 0.785) * 26, y + Math.sin(k * 0.785) * 26, 11, '#9a5428'); disc(g2, x, y, 13, '#c89040'); } for (let i = 0; i < 2600; i++) disc(g2, r() * w, r() * h, 1 + r() * 2.5, r() < 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(255,190,150,.16)'); }, 41);
    rug.wrapS = rug.wrapT = THREE.RepeatWrapping; rug.repeat.set(4, 3.5);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 17), mat(rug, 0.1)); const m0 = at(6, 0, low); fl.position.copy(m0); fl.rotation.set(-Math.PI / 2, 0, yaw); fl.receiveShadow = true; g.add(fl);
    for (const s of [-0.5, 1.6, 3.7, 5.8, 7.9]) for (let i = 0; i < 12; i++) { const t = (i - 5.5) * 1.3 + (i < 6 ? -0.7 : 0.7), p = at(s, t, low), bk = at(s - 0.3, t, low);
      block(c, 0.8, 0.18, 0.6, seat, p.x, low + 0.5, p.z, yaw); c.add(chairBack, seat, bk.x, low + 0.5, bk.z, 0, yaw); block(c, 0.1, 0.5, 0.6, dark, p.x, low + 0.25, p.z, yaw); }
    for (const k of [-1, 1]) for (const s of [0, 4, 8]) { const p = at(s, k * 8.9, low); rod(c, 0.07, 1.6, brass, p.x, low + 0.8, p.z); orb(c, 0.22, glow('#ffd9a0|2'), p.x, low + 1.75, p.z); }
    c.flush(g, false);
  }

  // 客の段。後ろ（玉の側）ほど高い
  const rows = [[9.2, 14.5, 7], [10.9, 13.85, 8], [12.6, 13.2, 9], [14.3, 12.55, 10], [16, 11.9, 11]];
  const kinds = [person(0), person(1), person(2), person(3)];
  const coats = ['#2a3f78', '#8a2c34', '#1f6a4c', '#7a5a28', '#4c3a80', '#9a7a20', '#33405a'], tops = ['#5a4630', '#c84a5a', '#e8a02a', '#b8b4ac'], skins = ['#f2c098', '#e8ac80', '#f8d0a8', '#d8986c'];
  const seats = [];
  rows.forEach(([s, y, n], ri) => {
    const p = at(s, 0, y - 0.35); block(b, n * 1.15 + 1.4, 0.5, 1.6, flat('#38101a'), p.x, p.y, p.z, yaw); const q = at(s + 0.75, 0, y - 3); block(b, n * 1.15 + 1.4, 5, 0.2, flat('#4a1c18'), q.x, q.y, q.z, yaw);
    { const f = at(s + 0.62, 0, y); for (const dy of [-0.75, -2.4]) block(b, n * 1.15 + 1.4, 0.09, 0.08, brass, f.x, y + dy, f.z, yaw); for (let i = 0; i <= n; i++) { const e = at(s + 0.62, (i - n / 2) * 1.2, 0); block(b, 0.07, 1.55, 0.07, brass, e.x, y - 1.58, e.z, yaw); } }
    for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * 1.18; seats.push({ p: at(s, t, y + 0.12), ri, i, mid: Math.abs(t) < 4.6, k: (i * 3 + ri * 2 + (i > 4 ? 1 : 0)) % 4, coat: coats[(i * 5 + ri * 3) % 7], top: tops[(i + ri * 3) % 4], skin: skins[(i * 7 + ri) % 4], ph: r() * 6, sc: 1.02 + r() * 0.12 });
      const c = at(s - 0.42, t, y - 0.1); chair(c.x, c.y - 0.66, c.z, yaw + Math.PI); }
  });
  const hallBall = new THREE.Sphere(at(12.6, 0, 13), 12);
  const crowd = kinds.map((geo, k) => {
    const list = seats.filter((q) => q.k === k), meshes = ['coat', 'skin', 'top', 'face'].map((part) => {
      const m = new THREE.InstancedMesh(geo[part], phys({ color: part === 'face' ? '#4a2416' : '#ffffff', roughness: part === 'face' ? 0.45 : 0.75, onBeforeCompile: screenRim }), list.length);
      if (part !== 'face') list.forEach((q, i) => m.setColorAt(i, lin(q[part]))); m.boundingSphere = hallBall; m.castShadow = false; group.add(m); return m; });
    return { meshes, list };
  });
  const hands = new THREE.InstancedMesh(BALL, flat('#c8906c'), seats.length * 2); hands.boundingSphere = hallBall; group.add(hands);
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  let look = 0;
  // 取り壊しの札
  const sign = new THREE.Group(); { const s = signMesh('取り壊し予定', 3, 1, { bg: '#e8d8a0', fg: '#8a1a1a', lit: 0.5 }); s.position.y = 0.6; s.position.z = 0.1; const back = box(3.2, 1.2, 0.12, wood); back.position.y = 0.6; const legs = [-1.1, 1.1].map((x) => { const l = box(0.14, 2.2, 0.14, wood); l.position.set(x, -0.9, 0); return l; }); sign.add(back, s, ...legs); }
  const sp = at(17, 5.4, 14.9); sign.position.copy(sp); sign.rotation.y = yaw; group.add(sign);
  // 夜明けの町の見える窓
  const town = canvasTex(512, (g, s) => { const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#8fc4ff'); q.addColorStop(0.55, '#ffd9a8'); q.addColorStop(1, '#ff9a6a'); g.fillStyle = q; g.fillRect(0, 0, s, s); const a = rng(8); g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(s * 0.5, s * 0.6, s * 0.12, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { const x = i * s / 12, h = 80 + a() * 140; g.fillStyle = '#5a3a4a'; g.fillRect(x, s - h, s / 12 - 4, h); g.beginPath(); g.moveTo(x - 6, s - h); g.lineTo(x + s / 24, s - h - 45); g.lineTo(x + s / 12, s - h); g.fill(); g.fillStyle = '#ffe9a0'; g.fillRect(x + 10, s - h + 20, 10, 14); } });
  const winMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: town, emissiveIntensity: 0, transparent: true, opacity: 0, fog: false });
  for (const t of [-8.9, 8.9]) { const p = at(19.5, t, 18), w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.4), winMat); w.position.copy(p); w.rotation.y = yaw; w.userData.fx = true; group.add(w); }
  // 後ろの映写窓からの光。客の頭の上を通り、ほこりが光る
  const from = at(5.5, -3.2, 20), to = at(18.8, 0, 18.4), beamB = cone(from, to, 0.18, 4.2, 0.09);
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.028, 0), glow('#fff2c8|1.8'), 260), grain = Array.from({ length: 260 }, () => [r(), r() * 6.28, Math.sqrt(r())]); dust.boundingSphere = new THREE.Sphere(from.clone().lerp(to, 0.5), 11); group.add(dust);
  const axis = to.clone().sub(from), side = new THREE.Vector3().crossVectors(axis, UPV).normalize(), upv = new THREE.Vector3().crossVectors(side, axis).normalize();
  const lamps = [];
  for (const t of [-6.4, -3.2, 3.2, 6.4]) { const p = at(18.4, t, 23.1); const m = new THREE.Mesh(BALL, new THREE.MeshStandardMaterial({ color: '#221', emissive: lin('#ffd890'), emissiveIntensity: 0.3 })); m.scale.setScalar(0.4); m.position.copy(p); group.add(m); lamps.push(m); }
  anim.push((t, w) => {
    if (w.done && !doneAt) doneAt = t; if (!w.done) doneAt = 0;
    const a = doneAt ? t - doneAt : 0; finale = a;
    const pic = pics[!doneAt ? 0 : Math.min(3, Math.max(0, Math.floor((a - 1.2) / 1.2)))];
    if (sm.emissiveMap !== pic) { sm.emissiveMap = pic; sm.needsUpdate = true; }
    const lit = smooth01((a - 5.6) / 1.2); houseLit = lit;
    lamps.forEach((l) => { l.material.emissiveIntensity = 0.3 + lit * 3.5; });
    walls.forEach((m) => { m.material.emissiveIntensity = 0.16 + lit * 0.42; });
    const arriving = !doneAt && w.ball.x < -34 && w.ball.y > 11.5;
    look += ((arriving ? 1 : 0) - look) * 0.04;
    const turn = smooth01((a - 6) / 0.9), lean = smooth01((a - 6.5) / 0.8), clap = a > 6.4;
    let hi = 0;
    for (const { meshes, list } of crowd) {
      list.forEach((q, i) => {
        const back = q.mid && (q.ri < 3) && (q.i + q.ri * 2) % 3 === 1, pair = q.i % 2 ? 1 : -1;
        const peek = (q.i + q.ri) % 3 !== 1, ry = yaw + (back ? turn * Math.PI * 0.94 : 0) + (peek ? smooth01(look * 1.4 - (q.ri * 0.07)) * Math.PI * (q.i % 2 ? 0.94 : 1.06) : 0), rz = back ? 0 : lean * pair * (q.ri < 2 ? 0.2 : 0.14);
        const bob = clap && !back ? Math.abs(Math.sin(a * 7 + q.ph)) * 0.07 : Math.sin(t * 0.8 + q.ph) * 0.012;
        o.position.set(q.p.x, q.p.y + bob, q.p.z); if (!back) o.position.addScaledVector(SIDE, pair * lean * 0.06);
        o.rotation.set(0, ry, rz); o.scale.setScalar(q.sc); o.updateMatrix(); meshes.forEach((m) => m.setMatrixAt(i, o.matrix));
        const on = clap && !back && q.ri > 1 && (q.i + q.ri) % 3 === 0, d = on ? 0.07 + Math.abs(Math.sin(a * 13 + q.ph)) * 0.16 : 0;
        for (const s of [-1, 1]) { o.position.copy(q.p).addScaledVector(D, 0.4).addScaledVector(SIDE, s * d); o.position.y += 1.25; o.scale.setScalar(on ? 0.1 : 0); o.updateMatrix(); hands.setMatrixAt(hi++, o.matrix); }
      });
      meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    }
    hands.instanceMatrix.needsUpdate = true;
    const here = !!doneAt || (w.ball.x < -34 && w.ball.y > 10.5);
    for (const { meshes } of crowd) meshes.forEach((m) => { m.visible = here; });
    hands.visible = here && clap; dust.visible = here;
    const off = Math.min(1, Math.max(0, a - 7.4) / 1.2);
    sign.rotation.z = -off * off * 1.8; sign.position.set(sp.x, sp.y - off * off * 3.5, sp.z); sign.visible = off < 1;
    winMat.opacity = Math.min(1, Math.max(0, a - 5.8) / 2); winMat.emissiveIntensity = winMat.opacity;
    beamB.material.uniforms.op.value = 0.09 - 0.06 * lit + 0.008 * Math.sin(t * 24);
    grain.forEach(([u, an, q], i) => { const k = (u + t * 0.012 * (1 + q)) % 1, rr = (0.18 + 3.2 * k) * q; o.position.copy(from).addScaledVector(axis, k).addScaledVector(side, Math.cos(an + t * 0.3) * rr).addScaledVector(upv, Math.sin(an + t * 0.4) * rr); o.rotation.set(0, 0, 0); o.scale.setScalar(k > 0.1 && k < 0.85 ? (1 - lit * 0.7) * (0.6 + 0.5 * Math.sin(t * 5 + an * 7)) : 0); o.updateMatrix(); dust.setMatrixAt(i, o.matrix); });
    dust.instanceMatrix.needsUpdate = true;
  });
  b.flush(group);
}

// 缶の地肌。円い磨き目、斜めの映り、へこみ
const tin = once(() => canvasTex(512, (g, s) => { const q = rng(29), c = s / 2; const k = g.createConicGradient(0.6, c, c); ['#8a8e98', '#f4f6fa', '#a4a8b2', '#70747e', '#c8ccd4', '#ffffff', '#989ca6', '#8a8e98'].forEach((v, i, a) => k.addColorStop(i / (a.length - 1), v)); g.fillStyle = k; g.fillRect(0, 0, s, s);
  for (let rr = 4; rr < c * 1.42; rr += 2 + q() * 3) { g.strokeStyle = q() < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(30,32,44,.16)'; g.lineWidth = 1 + q(); g.beginPath(); g.arc(c, c, rr, 0, 7); g.stroke(); }
  for (const [x, y, rr] of [[0.3, 0.2, 34], [0.74, 0.34, 22], [0.2, 0.68, 26], [0.6, 0.82, 38], [0.84, 0.62, 16], [0.48, 0.12, 14]]) { const d = g.createLinearGradient(x * s - rr, y * s - rr, x * s + rr, y * s + rr); d.addColorStop(0, 'rgba(20,22,34,.6)'); d.addColorStop(0.55, 'rgba(120,120,135,0)'); d.addColorStop(1, 'rgba(255,255,255,.85)'); g.fillStyle = d; g.beginPath(); g.ellipse(x * s, y * s, rr, rr * 0.7, 0.5, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { const x = q() * s, y = q() * s; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + q() * 30 - 15, y + q() * 14 - 7); g.stroke(); } }));

// ---- 動くもの ----
function mover(m, kit) {
  const g = new THREE.Group(), anim = kit.anim, b = batch();
  if (m.type === 'disc') { // 回るフィルムの巻き
    const rim = flat('#2a2a30'), groove = flat('#7c7e88'), face = phys({ map: tin(), bumpMap: tin(), bumpScale: 4, metalness: 0.6, roughness: 0.24, clearcoat: 0.6 });
    // ふたと底は丸く、側面に浅いへこみ
    const lid = (rr, h, y, mm, dent) => { const g2 = new THREE.CylinderGeometry(rr, rr, h, 72, dent ? 3 : 1), v = g2.attributes.position; if (dent) for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i), a = Math.atan2(z, x); if (Math.hypot(x, z) < rr * 0.99) continue; let k = 0; for (const [a0, w, d] of [[0.7, 0.16, 0.1], [2.6, 0.1, 0.07], [4.3, 0.22, 0.09]]) k += d * Math.exp(-((((a - a0 + 9.42) % 6.283 - 3.1416) / w) ** 2)) * (1 - Math.abs(v.getY(i)) / h); v.setXYZ(i, x * (1 - k / rr), v.getY(i), z * (1 - k / rr)); } if (dent) g2.computeVertexNormals(); b.add(g2, mm, 0, y, 0); };
    lid(m.r, 0.16, -0.085, face, true); lid(m.r * 0.97, 0.5, -0.45, flat('#5a3416')); lid(m.r, 0.14, -0.75, face, true);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; const hx = Math.cos(a) * m.r * 0.55, hz = Math.sin(a) * m.r * 0.55; const dot = (rr, h, mm, y) => b.add(new THREE.CylinderGeometry(rr, rr, h, 36), mm, hx, y, hz); dot(m.r * 0.24, 0.012, brass, 0.002); dot(m.r * 0.21, 0.02, flat('#3a1c0c'), 0.004); for (const [rr, c2] of [[0.15, '#7a4418'], [0.09, '#3a1c0c'], [0.045, '#c99a50']]) dot(m.r * rr, 0.022 + (0.16 - rr) * 0.04, flat(c2), 0.005); }
    for (const rr of [0.98, 0.8, 0.24]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(m.r * rr, 0.022, 4, 72), groove); ring.rotation.x = Math.PI / 2; ring.position.y = -0.008; g.add(ring); }
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; block(b, 0.16, 0.02, 0.1, black(), Math.cos(a) * m.r * 0.9, 0.003, Math.sin(a) * m.r * 0.9, -a); }
    rod(b, 0.28, 0.03, brass, 0, 0.005, 0); rod(b, 0.2, 7, rim, 0, -4.4, 0); b.flush(g);
    g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  }
  if (m.type === 'arm') { // 回る扉
    const wd = flat('#c8c8c4'), fr = flat('#3a3a3c');
    for (const s of [-1, 1]) { block(b, m.len, 2.0, 0.12, wd, s * m.len / 2, 0.75, 0); for (let i = 0; i < 3; i++) block(b, 0.5, 0.45, 0.14, fr, s * m.len * 0.55, 0.3 + i * 0.6, 0); block(b, m.len, 0.14, 0.2, fr, s * m.len / 2, 1.8, 0); }
    rod(b, 0.18, 2.4, brass, 0, 0.9, 0); orb(b, 0.24, brass, 0, 2.2, 0); b.flush(g);
    g.position.set(m.x, m.y + 0.3, m.z); anim.push(() => { g.rotation.y = m.yaw; }); return g;
  }
  if (m.type === 'slider') { // 転がる荷車
    const w = flat('#9a9a94'), dk = flat('#2e2e30');
    block(b, 0.9, 0.34, 0.75, w, 0, 0.45, 0); block(b, 0.5, 0.45, 0.5, flat('#c8c8c2'), -0.1, 0.84, 0, 0.3); for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(0.22, 0.07, 6, 14), dk, 0.28, 0.24, s * 0.42); b.add(new THREE.TorusGeometry(0.22, 0.07, 6, 14), dk, -0.28, 0.24, s * 0.42); } b.flush(g);
    anim.push((t) => { g.position.set(m.px, m.py, m.pz); g.rotation.y = Math.sin(t * 2) * 0.04; }); return g;
  }
  if (m.type === 'seesaw') { // 字幕の札の板
    const top = phys({ map: card('そのとき!', m.len * 2, m.hw * 2), roughness: 0.7 }), edge = flat('#2a2420');
    const p = new THREE.Mesh(new THREE.BoxGeometry(m.len * 2, 0.18, m.hw * 2), [edge, edge, top, edge, edge, edge]); p.position.y = -0.092; shade(p); g.add(p);
    const ax = cyl(0.16, 0.16, m.hw * 2 + 0.6, brass, 14); ax.rotation.x = Math.PI / 2; ax.position.set(m.x, m.y - 0.22, m.z); const base = new THREE.Group(); for (const s of [-1, 1]) { const l = box(0.3, m.y + 9, 0.3, flat('#6b4326')); l.position.set(m.x, (m.y - 9) / 2 - 0.2, m.z + s * (m.hw + 0.25)); base.add(l); } base.add(ax);
    g.position.set(m.x, m.y, m.z); anim.push(() => { g.rotation.z = m.a; }); const all = new THREE.Group(); all.add(g, base); return all;
  }
  if (m.type === 'striker') { // 色のはずみ台
    const cols = ['#ff4f6d', '#ffd23a', '#3fbf5a', '#3a9ae0'];
    rod(b, m.r * 1.1, 0.14, brass, 0, 0.02, 0); b.flush(g); const pad = new THREE.Group(); cols.forEach((c, i) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, 0.14, 24, 1, false, i * Math.PI / 2, Math.PI / 2), gloss(c)); pad.add(s); }); pad.position.y = 0.09; g.add(pad);
    const arrow = new THREE.Mesh(poly([[-0.4, -0.2], [0, 0.3], [0.4, -0.2], [0, 0.02]], 0.03), glow('#fff4c8|1.6')); arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.17, 0); g.add(arrow);
    g.position.set(m.x, m.y, m.z); anim.push((t, w) => { const a = w.t - m.hit; pad.position.y = 0.09 + (a < 0.4 ? Math.sin(a * 8) * 0.55 : 0); pad.rotation.y = a < 1 ? a * 8 : 0; }); return g;
  }
  if (m.type === 'tray') {
    const beam = m.skin === 'beam' || m.skin === 'beam2', hw = m.hw;
    const top = beam ? phys({ color: '#ffe8b0', emissive: lin('#ffc85a'), emissiveIntensity: 0.55, roughness: 0.3 }) : phys({ map: floorTex('station'), color: '#d8d8d4' });
    const p = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.14, hw * 2), top); p.position.y = -0.072; shade(p); g.add(p);
    const post = beam ? brass : flat('#6b4326');
    for (const x of [-1, 1]) for (const z of [-1, 1]) rod(b, 0.07, 0.75, post, x * (hw - 0.05), 0.33, z * (hw - 0.05));
    // フィルムの穴
    if (beam) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) block(b, 0.2, 0.02, 0.14, flat('#6a4418'), -hw + 0.3 + i * 0.36, 0.005, s * (hw - 0.16));
    b.flush(g);
    const gates = {}; for (const [n, x, z, w, d] of [['n', 0, -1, 1, 0], ['s', 0, 1, 1, 0], ['w', -1, 0, 0, 1], ['e', 1, 0, 0, 1]]) { const bar = box(w ? hw * 2 : 0.07, 0.12, d ? hw * 2 : 0.07, post); bar.position.set(x * hw, 0.55, z * hw); g.add(bar); gates[n] = bar; }
    if (beam) { // 船べりに垂れたフィルムと、下にひろがるやわらかな光
      const film = once.film ||= canvasTex(256, (c2, s2) => { c2.clearRect(0, 0, s2, s2); c2.fillStyle = '#241408'; c2.fillRect(0, 0, s2, s2); for (let i = 0; i < 4; i++) { c2.fillStyle = '#ffcf78'; c2.fillRect(i * 64 + 6, 50, 52, 156); c2.fillStyle = 'rgba(120,50,10,.55)'; c2.beginPath(); c2.arc(i * 64 + 32, 150 - i * 12, 17, 0, 7); c2.fill(); for (let k = 0; k < 4; k++) { c2.fillStyle = '#ffe9b8'; c2.fillRect(i * 64 + k * 16 + 4, 12, 8, 20); c2.fillRect(i * 64 + k * 16 + 4, 224, 8, 20); } } });
      const fm = new THREE.MeshStandardMaterial({ map: film, emissive: '#fff', emissiveMap: film, emissiveIntensity: 0.55, roughness: 0.3, side: THREE.DoubleSide });
      const loop = new THREE.Mesh(new THREE.CylinderGeometry(hw * 1.3, hw * 1.05, 0.55, 48, 1, true), fm); loop.position.y = -0.44; loop.userData.fx = true; g.add(loop); anim.push((t) => { loop.rotation.y = t * 0.5; });
      for (const [y, size, op] of [[-0.65, hw * 4.2, 0.6], [-1.25, hw * 2.6, 0.3], [-1.8, hw * 1.4, 0.2]]) { const o = halo('#ffd27a', size, op); o.position.y = y; o.scale.y *= 0.62; g.add(o); } }
    anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const k in gates) gates[k].visible = !(m.open || '').includes(k); });
    return g;
  }
  return null;
}
const black = () => flat('#141414');

function rails(list, kit) {
  const b = batch(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const k of list) {
    const [x, y, z] = k.c, len = k.e[0] * 2 - 0.12, h = k.e[1] * 2 - 0.1, base = y - h / 2 + 0.05, u = new THREE.Vector3(...k.u);
    const color = z < -10 && y < 14, bw = x < -1 && !color && y < 14 && z > -10, th = x > -1 && z > 10 || y >= 15.5;
    const post = color ? flat('#fff4e0') : bw ? flat('#d8d8d2') : brass, cap = color ? gloss('#ff7a9a') : bw ? flat('#8a8a86') : gloss('#a5202e');
    const n = Math.max(1, Math.round(len / (th ? 1.3 : 0.55)));
    for (let i = 0; i <= n; i++) { const p = new THREE.Vector3(x, base, z).addScaledVector(u, -len / 2 + len * i / n); const hh = th ? h + 0.45 : h + 0.15; rod(b, th ? 0.055 : 0.05, hh, post, p.x, p.y + hh / 2, p.z); orb(b, th ? 0.1 : 0.075, th ? brass : cap, p.x, p.y + hh + 0.02, p.z); }
    q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), u); e.setFromQuaternion(q);
    b.add(BOX, th ? gloss('#a5202e') : post, x, base + h * 0.85 + (th ? 0.15 : 0), z, e.x, e.y, e.z, len, th ? 0.1 : 0.07, th ? 0.1 : 0.06);
    if (!th) b.add(BOX, post, x, base + h * 0.4, z, e.x, e.y, e.z, len, 0.07, 0.05);
  }
  const g = new THREE.Group(); b.flush(g); return g;
}

const P = new THREE.Vector3(), Q = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
let saved = null;

// 色のとびら（z = -9）の手前だけを白黒にする。画面の点を床の高さへ落として、どちら側かを見る
const SPLIT = { k: { value: 0 }, ivp: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, n: { value: new THREE.Vector3() }, floorY: { value: 0 }, edge: { value: 0 }, ox: { value: 0 } };
const smooth01 = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
function split(w, env) {
  const b = w.ball, cam = env.camera;
  const near = w.done || b.y < 9 || b.y > 15.5 || b.x < -30 || b.x > -8 ? 0 : smooth01((b.z + 26) / 7) * smooth01((3 - b.z) / 4);
  SPLIT.k.value = near;
  cam.updateMatrixWorld();
  SPLIT.ivp.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); SPLIT.eye.value.copy(cam.position);
  SPLIT.n.value.set(0, 0, 1).applyAxisAngle(UPV, w.yaw); SPLIT.floorY.value = 11 - b.y; SPLIT.edge.value = -9 - b.z; SPLIT.ox.value = b.x;
}
// 境目は水彩のようにゆがみ、とびらの近くの灰色は虹色に染まる
const SPLIT_FRAG = `varying vec2 v;uniform sampler2D tDiffuse;uniform float k,floorY,edge,ox;uniform mat4 ivp;uniform vec3 eye,n;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 c=texture2D(tDiffuse,v).rgb;
    if(k>0.001){vec4 q=ivp*vec4(v*2.-1.,.5,1.);vec3 d=q.xyz/q.w-eye;float t=(floorY-eye.y)/min(d.y,-.001);vec3 P=eye+d*t;float z=dot(P,n)-edge;
      float x=dot(P,vec3(n.z,0.,-n.x))+ox;vec2 p=vec2(x,z);
      float wob=(no(p*.9)-.5)*1.6+(no(p*2.7)-.5)*.6;float zz=z+wob;
      float g=dot(c,vec3(.3,.59,.11));vec3 mono=vec3(clamp(g*1.12+.035,0.,1.));
      float door=1.-smoothstep(2.,6.5,abs(x+17.));
      float run=no(vec2(x*2.6,z*.3))*2.8+no(vec2(x*.9,z*.9))*2.4+(no(p*3.3)-.5)*1.1;
      float f=(run+.6-max(zz,0.))*.8;
      float stain=smoothstep(-.06,.1,f)*door;
      float rim=stain*(1.-smoothstep(.05,.55,f));
      // 古い着色フィルムの絵の具の色
      vec3 dye=mix(mix(vec3(.74,.13,.2),vec3(.93,.6,.14),smoothstep(.4,.6,no(p*.55))),mix(vec3(.08,.5,.5),vec3(.42,.22,.6),smoothstep(.4,.6,no(p*.6+3.))),smoothstep(.42,.58,no(p*.42+7.)));
      vec3 dyed=(mono*dye*1.9+dye*.07)*(.82+.36*no(p*5.))*(1.-rim*.35);
      float grey=1.-smoothstep(.12,.3,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)));
      vec3 near=mix(mono,dyed,stain*grey*.92);
      float s=smoothstep(-.25,.25,zz);
      c=mix(c,near,k*s);c=mix(c,mix(c,c*c*.3+c*1.15,1.),k*(1.-s)*.5);
      c+=mix(vec3(1.,.95,.75),dye+.35,door*.7)*k*exp(-zz*zz*8.)*.36;}
    gl_FragColor=vec4(c,1.);}`;
export default {
  ground: -9,
  post: { uniforms: SPLIT, fragmentShader: SPLIT_FRAG },
  dust: [0.12, 0.05, '#fff0c0'],
  floor: Object.fromEntries(['main', 'parlor', 'cloth', 'station', 'fair', 'tower', 'court', 'lawn', 'sweets', 'table', 'floor'].map((k) => [k, ['#ffffff', '#ffffff']])),
  skirt: (w) => DEPTH[w.cell.mat] ?? 1,
  trim: { color: '#c9a86a', metalness: 0.5, roughness: 0.4 },
  mat: once((k) => phys({ map: floorTex(k === 'main' || k === 'road' ? 'floor' : k), vertexColors: k !== 'road', roughness: k === 'table' || k === 'parlor' ? 0.35 : 0.8, ...(k === 'lawn' && { emissive: lin('#102608'), emissiveIntensity: 0.25 }), bumpMap: floorTex(k === 'main' || k === 'road' ? 'floor' : k), bumpScale: k === 'table' || k === 'parlor' ? 0.4 : 2.2, ...(k === 'fair' && { roughness: 0.34, metalness: 0.15 }), ...(k === 'tower' && { onBeforeCompile: mono }) })),
  side: once((k) => phys({ map: sideTex(k === 'road' ? 'floor' : k), roughness: 0.8, side: THREE.DoubleSide, ...(k === 'tower' && { onBeforeCompile: mono }) })),
  rails,
  mover,
  sheet: wafer,
  goal(G, kit) {
    const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 48), glow('#ffd27a|3')); ring.rotation.x = Math.PI / 2; ring.position.set(G.x + G.w / 2, G.h + 0.05, G.z + G.d / 2); g.add(ring);
    kit.anim.push((t) => { ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); });
    return g;
  },
  sky(g, W, H, r, glowAt, disc) {
    for (let i = 0; i < 260; i++) disc(r() * W, r() * H * 0.8, 0.5 + r() ** 4 * 2, 'rgba(255,240,215,.55)');
    for (let i = 0; i < 14; i++) glowAt(r() * W, H * (0.2 + r() * 0.7), 150 + r() * 250, i % 2 ? '90,70,160' : '150,60,90', 0.16, 0.5);
  },
  build,
  mood(t, w, env) {
    const b = w.ball, color = b.z < -9 && b.y < 14.5, theater = b.y > 15.5;
    const bw = !color && !theater && b.x < 0.8;
    env.haze.near = 20; env.haze.far = 75;
    env.haze.color.set(color ? '#3a3050' : bw ? '#1d1d22' : '#1a1020');
    env.sun.color.set(color ? '#fff0d0' : bw ? '#f4f4ff' : '#ffdcb0'); env.sun.intensity = color ? 3.5 : 3;
    env.fill.color.set(color ? '#a8d0ff' : bw ? '#b8b8c0' : '#806090'); env.fill.groundColor.set(color ? '#5a8a40' : '#201828'); env.fill.intensity = color ? 0.9 : 0.5;
    split(w, env);
    const cam = env.camera;
    // 町と野原ではカメラを下げて、奥の幕の空を画面の上に入れる
    const step = lastMood === null ? 1 : Math.min(1, Math.max(0, t - lastMood)); lastMood = t;
    const meadow = b.y > 8.5 && b.y < 13.5 && b.z < -5.5 && b.z > -28 && b.x > -25, town = b.y < 8 && b.z > 13.5 && b.x < -7;
    const flight = b.x < -34 && b.y > 11 && b.y < 15.8;
    const open = w.done ? 0 : meadow ? 1 : town ? 0.65 : flight ? 0.85 : 0;
    MONO.value += ((b.z > 8 && b.y < 6 && b.x < -1.5 ? 1 : 0) - MONO.value) * Math.min(1, 3 * step);
    sky += (open - sky) * Math.min(1, 2.6 * step); if (sky < 0.002) sky = 0;
    // 画面の大きさが変わると game.js がカメラを置き直すので、そこから取り直す
    if (saved && saved.aspect !== cam.aspect) saved = { p: cam.position.clone(), fov: saved.fov, near: cam.near, far: cam.far, aspect: cam.aspect };
    if (!w.done) {
      if (sky) {
        saved ||= { p: cam.position.clone(), fov: cam.fov, near: cam.near, far: cam.far, aspect: cam.aspect };
        const m = sky * sky * (3 - 2 * sky), d = saved.p.length();
        Q.set(1, 0.4, 1).setLength(d); cam.position.copy(saved.p).lerp(Q, m); cam.lookAt(0, 3.6 * m, 0); cam.far = Math.max(saved.far, 160); cam.updateProjectionMatrix();
        env.haze.near = 20 + 30 * m; env.haze.far = 75 + 60 * m;
      } else if (saved) { cam.position.copy(saved.p); cam.lookAt(0, 0, 0); cam.fov = saved.fov; cam.near = saved.near; cam.far = saved.far; cam.updateProjectionMatrix(); saved = null; }
      return;
    }
    // 終わりは客席の後ろから、スクリーンと光の帯を見る
    saved ||= { p: cam.position.clone(), fov: cam.fov, near: cam.near, far: cam.far, aspect: cam.aspect };
    const k = Math.min(1, finale / 2), e = k * k * (3 - 2 * k), c = at(5.4, 0.5, 16.25), l = at(19, 0, 16.3);
    P.set(l.x - b.x, l.y - b.y, l.z - b.z).applyAxisAngle(UPV, w.yaw).multiplyScalar(e);
    Q.set(c.x - b.x, c.y - b.y, c.z - b.z).applyAxisAngle(UPV, w.yaw);
    cam.position.copy(saved.p).lerp(Q, e); cam.lookAt(P);
    // 縦長の画面でも札が切れないように画角を広げる
    const wide = Math.min(84, Math.max(54, 2 * Math.atan(0.68 / cam.aspect) * 180 / Math.PI));
    cam.fov = saved.fov + (wide - saved.fov) * e; cam.near = 0.5; cam.far = 160; cam.updateProjectionMatrix();
    env.haze.near = 24; env.haze.far = 90;
    env.sun.intensity = 2.2 + houseLit * 1.2; env.fill.intensity = 0.4 + houseLit * 0.9; env.fill.color.set('#ffd8b0');
  },
};
