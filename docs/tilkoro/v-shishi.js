// 「獅子の岩、空の宮殿」の見た目。密林の海に立つ一枚岩を、朝霧から一番星まで登る。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), GROUND = -9, W = 1536, H = 1024, HOR = 400;
const clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const once = (make) => { let v; return () => (v ||= make()); };
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
const fx = (o) => { o.userData.fx = true; return o; };
const at = (g, x, y, z) => g.translate(x, y, z);
const light = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

// ---- 絵の下地 ----
const speck = (g, s, r, n, cols, rx, ry) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * rx, 1 + r() * ry, r() * 3, 0, TAU); g.fill(); }
};
const cracks = (g, s, r, n, col) => {
  g.strokeStyle = col; g.lineWidth = 2.5;
  for (let i = 0; i < n; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo((x += r() * 40 - 12), (y += r() * 30 - 15)); g.stroke(); }
};
const TEX = {
  // 濡れた煉瓦を矢羽根に組む
  station: once(() => canvasTex(512, (g, s) => {
    const r = rng(3); g.fillStyle = '#8a7468'; g.fillRect(0, 0, s, s);
    const u = 64;
    for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) {
      const flip = (i + j) & 1;
      for (let k = 0; k < 2; k++) {
        const l = 186 + Math.floor(r() * 66), h = r();
        g.fillStyle = h < 0.12 ? `rgb(${l - 50},${l - 82},${l - 92})` : h < 0.24 ? `rgb(${l},${l - 6},${l - 34})` : `rgb(${l},${l - 24 - Math.floor(r() * 18)},${l - 44 - Math.floor(r() * 10)})`;
        const [bx, by, bw, bh] = flip ? [i * u + k * u / 2 + 3, j * u + 3, u / 2 - 6, u - 6] : [i * u + 3, j * u + k * u / 2 + 3, u - 6, u / 2 - 6];
        g.fillRect(bx, by, bw, bh);
        g.fillStyle = 'rgba(255,240,222,.5)'; g.fillRect(bx, by, bw, 3); g.fillRect(bx, by, 3, bh);
        g.fillStyle = 'rgba(60,30,30,.4)'; g.fillRect(bx, by + bh - 3, bw, 3); g.fillRect(bx + bw - 3, by, 3, bh);
        if (r() < 0.2) { g.fillStyle = '#8a7468'; g.beginPath(); g.arc(bx + (r() < 0.5 ? 0 : bw), by + (r() < 0.5 ? 0 : bh), 4 + r() * 6, 0, TAU); g.fill(); }
      }
    }
    speck(g, s, r, 900, ['rgba(70,110,60,.25)', 'rgba(255,240,220,.2)', 'rgba(50,30,30,.2)'], 8, 4);
  })),
  // 苔の乗った花崗岩の切石
  parlor: once(() => canvasTex(512, (g, s) => {
    const r = rng(5); g.fillStyle = '#d6d2c6'; g.fillRect(0, 0, s, s); speck(g, s, r, 2600, ['rgba(60,56,60,.3)', 'rgba(255,250,235,.45)', 'rgba(150,120,100,.25)'], 4, 3);
    speck(g, s, r, 70, ['rgba(104,128,56,.35)', 'rgba(140,156,70,.3)'], 34, 20); cracks(g, s, r, 16, 'rgba(70,60,58,.35)');
  })),
  lawn: once(() => canvasTex(512, (g, s) => {
    const r = rng(7); g.fillStyle = '#b6bc86'; g.fillRect(0, 0, s, s); speck(g, s, r, 90, ['rgba(80,110,50,.35)', 'rgba(220,200,110,.3)', 'rgba(150,100,60,.25)'], 40, 30);
    for (let i = 0; i < 3000; i++) { const x = r() * s, y = r() * s; g.strokeStyle = ['#6c8440', '#e8e4a0', '#98a858', '#4c6430'][i % 4]; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - 4 - r() * 10); g.stroke(); }
    // 刈り込んだ縞、三つ葉の群れ、すり減って土の出た所
    g.fillStyle = 'rgba(255,250,190,.13)'; for (let x = 0; x < s; x += 128) g.fillRect(x, 0, 64, s);
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s; for (let j = 0; j < 30; j++) { const u = x + (r() - 0.5) * 60, v = y + (r() - 0.5) * 44; g.fillStyle = ['#4c6c30', '#5c7c34', '#7c9844'][j % 3]; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(u + Math.cos(k * 2.1) * 3.4, v + Math.sin(k * 2.1) * 3.4, 3.2, 0, TAU); g.fill(); } } }
    speck(g, s, r, 26, ['rgba(168,128,80,.45)', 'rgba(196,164,112,.4)'], 22, 14);
    speck(g, s, r, 90, ['#fff4f0', '#ffd070', '#f0a0b0'], 3, 3);
  })),
  garden: once(() => {
    const t = canvasTex(1024, (g, s) => {
      const r = rng(9); g.fillStyle = '#b0c482'; g.fillRect(0, 0, s, s);
      speck(g, s, r, 260, ['rgba(70,120,50,.28)', 'rgba(232,226,130,.3)', 'rgba(52,104,72,.25)'], 60, 46);
      speck(g, s, r, 26, ['rgba(186,150,104,.45)'], 46, 26);
      speck(g, s, r, 9000, ['rgba(236,240,160,.5)', 'rgba(84,128,52,.45)', 'rgba(140,176,80,.5)'], 3, 2);
      g.lineCap = 'round';
      for (let i = 0; i < 1500; i++) {
        const x = r() * s, y = r() * s, q = 7 + r() * 12, dark = r() < 0.5;
        g.fillStyle = 'rgba(46,88,40,.22)'; g.beginPath(); g.ellipse(x + 3, y + 3, q * 0.8, q * 0.45, 0, 0, TAU); g.fill();
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI / 2 + (k - 3) * 0.33 + (r() - 0.5) * 0.3, L = q * (0.55 + r() * 0.6);
          g.strokeStyle = (dark ? ['#739c48', '#8cb450', '#a8c864'] : ['#a0c058', '#c4d878', '#e4eca0'])[k % 3]; g.lineWidth = 2.6;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.8, x + Math.cos(a) * L * 1.2, y + Math.sin(a) * L * 0.6); g.stroke();
        }
      }
      for (let i = 0; i < 230; i++) { const x = r() * s, y = r() * s, a = r() * TAU, q = 5 + r() * 6; g.fillStyle = ['#e8a838', '#c86c38', '#f0d060', '#a87844'][i % 4]; g.beginPath(); g.ellipse(x, y, q, q * 0.46, a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(90,50,20,.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - Math.cos(a) * q, y - Math.sin(a) * q); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); }
      for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s; g.fillStyle = ['#fffaf0', '#ffd868', '#f4a8bc'][i % 3]; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.57) * 3, y + Math.sin(k * 1.57) * 3, 2.4, 0, TAU); g.fill(); } }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 2); t.anisotropy = 8; return t;
  }),
  // 池の水面。浅い縁は明るく底の石が透け、空と雲が映る
  pond: once(() => canvasTex(512, (g, s) => {
    const r = rng(27); const k = g.createLinearGradient(0, 0, s, s); k.addColorStop(0, '#173f48'); k.addColorStop(0.45, '#2c6c80'); k.addColorStop(0.62, '#6ab0cc'); k.addColorStop(1, '#1c5058'); g.fillStyle = k; g.fillRect(0, 0, s, s);
    const soft = (x, y, rx, ry, c) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(${c})`); q.addColorStop(1, `rgba(${c.slice(0, c.lastIndexOf(','))},0)`); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
    for (let i = 0; i < 26; i++) soft(s * (0.45 + r() * 0.45), s * (0.25 + r() * 0.45), 30 + r() * 70, 16 + r() * 30, '236,246,252,.4');
    for (let i = 0; i < 14; i++) soft(r() * s, r() * s, 30 + r() * 60, 20 + r() * 40, '6,30,36,.45');
    for (let i = 0; i < 520; i++) {
      const side = i % 4, d = r() * r() * 58, a = r() * s, x = side < 2 ? a : side === 2 ? d : s - d, y = side >= 2 ? a : side === 0 ? d : s - d;
      g.fillStyle = `rgba(${['156,190,140', '188,196,150', '110,156,132', '90,120,84'][Math.floor(r() * 4)]},${0.75 - d / 90})`; g.beginPath(); g.ellipse(x, y, 4 + r() * 11, 3 + r() * 8, r() * 3, 0, TAU); g.fill();
    }
    for (const [w, c] of [[46, 'rgba(130,220,200,.16)'], [28, 'rgba(160,232,210,.2)'], [12, 'rgba(12,30,26,.6)']]) { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(0, 0, s, s); }
    g.strokeStyle = 'rgba(240,252,255,.5)'; g.lineWidth = 2.5; for (let i = 0; i < 26; i++) { const x = 40 + r() * (s - 80), y = 40 + r() * (s - 80); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 3, x + 22 + r() * 30, y); g.stroke(); }
  })),
  // 磨き上げた漆喰。卵と蜜で磨いた肌の、ゆるい艶むら
  tower: once(() => canvasTex(512, (g, s) => {
    const r = rng(11); g.fillStyle = '#f4e6cc'; g.fillRect(0, 0, s, s);
    speck(g, s, r, 120, ['rgba(255,255,245,.5)', 'rgba(216,170,100,.18)', 'rgba(190,150,110,.14)'], 70, 26);
    g.strokeStyle = 'rgba(150,110,70,.3)'; g.lineWidth = 3; for (let i = 0; i <= s; i += 128) { g.strokeRect(i, -2, 0.1, s + 4); g.strokeRect(-2, i, s + 4, 0.1); }
  })),
  // 雨にぬれた漆喰。空の色が落ちる
  ice: once(() => canvasTex(512, (g, s) => {
    const r = rng(13); g.fillStyle = '#c8d4d8'; g.fillRect(0, 0, s, s); speck(g, s, r, 90, ['rgba(255,255,255,.6)', 'rgba(80,130,170,.35)', 'rgba(230,200,150,.35)'], 66, 12);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 22, 4 + r() * 12, 0, 0, TAU); g.stroke(); }
  })),
  // 蜂の巣の岩の肌
  hive: once(() => canvasTex(512, (g, s) => {
    const r = rng(17); g.fillStyle = '#d8b884'; g.fillRect(0, 0, s, s); speck(g, s, r, 130, ['rgba(160,90,50,.3)', 'rgba(240,210,150,.4)', 'rgba(96,120,48,.4)'], 46, 26); speck(g, s, r, 2200, ['rgba(70,46,30,.35)', 'rgba(255,240,200,.35)'], 4, 3); cracks(g, s, r, 22, 'rgba(90,54,34,.45)');
  })),
  // 鉄色の岩を段に刻む
  paw: once(() => canvasTex(512, (g, s) => {
    const r = rng(19); g.fillStyle = '#a89088'; g.fillRect(0, 0, s, s); speck(g, s, r, 2000, ['rgba(50,30,34,.4)', 'rgba(220,160,120,.35)', 'rgba(255,230,200,.3)'], 6, 3);
    for (let x = 0; x < s; x += 64) { g.fillStyle = 'rgba(46,28,32,.65)'; g.fillRect(x, 0, 9, s); g.fillStyle = 'rgba(255,226,190,.8)'; g.fillRect(x + 9, 0, 6, s); }
  })),
  flume: once(() => canvasTex(512, (g, s) => {
    const r = rng(23); g.fillStyle = '#9cd0cc'; g.fillRect(0, 0, s, s); speck(g, s, r, 260, ['rgba(255,255,255,.55)', 'rgba(30,110,130,.3)'], 46, 5);
  })),
  bed: once(() => canvasTex(512, (g, s) => { const r = rng(29); g.fillStyle = '#dceae4'; g.fillRect(0, 0, s, s); speck(g, s, r, 120, ['rgba(60,140,140,.3)', 'rgba(255,255,255,.5)'], 40, 30); })),
  strata: once(() => canvasTex(512, (g, s) => {
    const r = rng(31); g.fillStyle = '#d8ccc0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.55 ? `rgba(90,50,40,${0.3 * r()})` : `rgba(255,236,205,${0.35 * r()})`; g.fillRect(0, r() * s, s, 3 + r() * 16); }
    speck(g, s, r, 1400, ['rgba(40,30,34,.25)', 'rgba(255,244,220,.25)'], 6, 3); cracks(g, s, r, 24, 'rgba(60,40,36,.4)');
  })),
  jungle: once(() => {
    const t = canvasTex(1024, (g, s) => {
      const r = rng(41); g.fillStyle = '#18342a'; g.fillRect(0, 0, s, s);
      speck(g, s, r, 1400, ['rgba(40,80,50,.5)', 'rgba(8,24,22,.6)'], 16, 12);
      const HUE = [[74, 126, 58], [104, 148, 54], [54, 108, 72], [136, 156, 58], [64, 116, 52], [86, 132, 84], [44, 90, 62]];
      const trees = [];
      // 大木はまばら、若木は密に。明るさも木ごとに変える
      for (let i = 0; i < 900; i++) { const x = r() * s, y = r() * s, k = r(); trees.push([x, y, k < 0.05 ? 50 + r() * 30 : k < 0.6 ? 6 + r() * 12 : 16 + r() * r() * 30, HUE[Math.floor(r() * HUE.length)], r()]); }
      trees.sort((a, b) => a[2] * a[4] - b[2] * b[4]);
      for (const [x, y, q, c, h] of trees) for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        if (x + ox < -q * 2 || x + ox > s + q * 2 || y + oy < -q * 2 || y + oy > s + q * 2) continue;
        g.fillStyle = 'rgba(4,16,16,.5)'; g.beginPath(); g.ellipse(x + ox + q * 0.35, y + oy + q * 0.4, q, q * 0.85, 0.7, 0, TAU); g.fill();
        const q_ = rng(Math.floor(x * 7 + y)), n = Math.round(14 + q * q * 0.12);
        for (let i = 0; i < n; i++) {
          const a = q_() * TAU, d = Math.sqrt(q_()) * q, px = Math.cos(a) * d, py = Math.sin(a) * d;
          const lit = (0.72 + clamp(0.5 - (px + py) / (q * 2.4)) * 0.75 + (q_() - 0.5) * 0.3) * (0.56 + h * h * 0.85);
          g.fillStyle = `rgb(${c[0] * lit | 0},${c[1] * lit | 0},${c[2] * lit | 0})`;
          g.beginPath(); g.ellipse(x + ox + px, y + oy + py, 2.5 + q_() * 4, 1.5 + q_() * 2.2, q_() * TAU, 0, TAU); g.fill();
        }
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.anisotropy = 4; return t;
  }),
  glow: once(() => canvasTex(128, (g, s) => { const k = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.4, 'rgba(255,255,255,.35)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); })),
};

// ---- 空。朝霧・昼・にわか雨・夕焼け・一番星 ----
function paint(g, p, seed) {
  const r = rng(37 + seed);
  const q = g.createLinearGradient(0, 0, 0, H); p.stops.forEach(([y, c]) => q.addColorStop(y, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const soft = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const k = g.createRadialGradient(0, 0, 0, 0, 0, rx); k.addColorStop(0, `rgba(${col},${a})`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  for (let i = 0; i < p.stars; i++) { g.fillStyle = `rgba(255,246,220,${0.3 + r() * 0.7})`; const s = r() < 0.06 ? 3 : 1.6; g.fillRect(r() * W, r() * HOR * 0.8, s, s); }
  if (p.disc) { const [x, y, rad, col, halo] = p.disc; soft(x, y, rad * 8, rad * 6, halo, 0.6); g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    if (rad > 40) moon(x, y, rad, 0.3); }
  if (p.moon) { const [x, y, rad] = p.moon; soft(x, y, rad * 3.2, rad * 3.2, '190,200,255', 0.35); soft(x, y, rad * 1.5, rad * 1.5, '230,230,255', 0.45); g.fillStyle = '#e8e4f0'; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); moon(x, y, rad, 1); }
  function moon(x, y, rad, k) {
    g.save(); g.beginPath(); g.arc(x, y, rad, 0, TAU); g.clip();
    for (const [dx, dy, q, a] of [[-0.3, -0.35, 0.38, 0.75], [0.18, -0.2, 0.3, 0.6], [-0.42, 0.14, 0.32, 0.55], [-0.02, 0.26, 0.44, 0.65], [0.4, 0.34, 0.24, 0.5], [0.34, -0.5, 0.2, 0.45], [-0.1, -0.02, 0.22, 0.6]]) soft(x + dx * rad, y + dy * rad, q * rad * 1.25, q * rad, '112,104,156', a * k);
    for (const [dx, dy, q] of [[0.1, 0.62, 0.09], [-0.55, 0.45, 0.06], [0.55, -0.1, 0.07], [-0.12, -0.66, 0.05]]) { soft(x + dx * rad, y + dy * rad, q * rad * 1.6, q * rad * 1.6, '255,255,255', 0.9 * k); }
    soft(x + rad * 0.55, y + rad * 0.5, rad * 1.1, rad * 1.1, '80,70,130', 0.45 * k);
    g.restore();
  }
  for (let i = 0; i < p.puffs; i++) { const x = r() * W, y = 40 + r() * (HOR - 130), w = 40 + r() * 100; for (let k = 0; k < 9; k++) soft(x + (r() - 0.5) * w * 2.4, y - r() * w * 0.5, w * (0.5 + r() * 0.5), w * 0.45, p.cloud[k % p.cloud.length], 0.28); }
  // 遠くの山と、密林の海の地平
  for (const [y, amp, col, fog] of p.ridges) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H); let h = y;
    for (let x = 0; x <= W + 24; x += 12) { h += (r() - 0.5) * amp * 0.5 + (y - h) * 0.1; g.lineTo(x, h - Math.sin(x * 0.005 + y) * amp * 0.5); }
    g.lineTo(W, H); g.fill();
    for (let i = 0; i < 18; i++) soft(r() * W, y + 20 + r() * 40, 90 + r() * 240, 9 + r() * 20, fog, 0.25 + r() * 0.35);
    for (let x = 0; x < W; x += 9) { g.fillStyle = col; g.beginPath(); g.ellipse(x + r() * 6, y - Math.sin(x * 0.005 + y) * amp * 0.5 + 8, 7 + r() * 6, 5 + r() * 6, 0, 0, TAU); g.fill(); }
  }
}
const SKIES = [
  { stops: [[0, '#8fb0c0'], [0.3, '#d8d8c8'], [0.4, '#ffe8c4'], [0.55, '#a8c0b0'], [1, '#3c5c50']], stars: 0, disc: [1180, 300, 36, '#fff6dc', '255,224,170'], puffs: 4, cloud: ['255,248,236'], ridges: [[HOR, 30, '#9cb4ac', '240,240,228'], [HOR + 110, 40, '#6c9080', '226,234,220'], [HOR + 260, 40, '#40685a', '190,212,196']] },
  { stops: [[0, '#2f7fd0'], [0.3, '#8cc8f0'], [0.4, '#e0f2f4'], [0.6, '#78a890'], [1, '#1c4434']], stars: 0, disc: [1100, 80, 30, '#ffffff', '255,250,220'], puffs: 12, cloud: ['255,255,255', '236,244,252'], ridges: [[HOR, 34, '#6c9cac', '206,232,236'], [HOR + 120, 40, '#3c7c58', '170,212,190'], [HOR + 270, 40, '#245438', '120,170,130']] },
  { stops: [[0, '#3c4c60'], [0.25, '#6c7c8c'], [0.4, '#b0bcc0'], [0.6, '#5c7468'], [1, '#182c28']], stars: 0, puffs: 22, cloud: ['70,80,100', '150,160,176', '96,108,128'], ridges: [[HOR, 30, '#64787c', '180,192,196'], [HOR + 120, 40, '#3c5c50', '150,170,166'], [HOR + 270, 40, '#243c30', '110,138,128']] },
  { stops: [[0, '#4c4488'], [0.18, '#a86890'], [0.31, '#ff9060'], [0.4, '#ffd488'], [0.55, '#b06870'], [1, '#2c2038']], stars: 8, disc: [400, 330, 46, '#fff0b8', '255,170,90'], puffs: 9, cloud: ['255,150,120', '150,80,130', '255,206,130'], ridges: [[HOR, 30, '#a05c78', '255,190,150'], [HOR + 120, 40, '#5c3c5c', '220,140,130'], [HOR + 270, 40, '#342844', '150,90,110']] },
  { stops: [[0, '#0e1440'], [0.22, '#2c2c6c'], [0.35, '#88508c'], [0.4, '#f08c70'], [0.55, '#3c305c'], [1, '#0c1024']], stars: 260, disc: [640, 90, 6, '#fffef0', '200,220,255'], moon: [400, 330, 44], puffs: 3, cloud: ['120,80,130', '240,150,130'], ridges: [[HOR, 30, '#3c3464', '190,120,150'], [HOR + 120, 40, '#242048', '130,90,140'], [HOR + 270, 40, '#14142c', '80,70,120']] },
];
const skyCanvas = SKIES.map((p, i) => once(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), p, i); return c; }));

// ---- 時間。中間点が進むほど日が傾く ----
const PHASE = [0, 0, 0, 0.5, 1, 1.6, 2, 3, 3, 3.4, 3.6];
const LIGHT = [
  { sun: '#ffe2b8', si: 2.2, sky: '#cfe0e0', gnd: '#4c5c44', fi: 1.15, haze: '#c4d2c4', near: 26, far: 80, rim: '#ffe8c0' },
  { sun: '#fff2d8', si: 2.8, sky: '#b8dcff', gnd: '#546038', fi: 1.0, haze: '#a8cce0', near: 34, far: 110, rim: '#d0e8ff' },
  { sun: '#c8d4e4', si: 1.3, sky: '#a8b8cc', gnd: '#3c4844', fi: 1.35, haze: '#8c9ca4', near: 22, far: 70, rim: '#c0d0e8' },
  { sun: '#ffa860', si: 2.8, sky: '#c090c0', gnd: '#60342c', fi: 1.0, haze: '#c87c78', near: 32, far: 100, rim: '#ff9060' },
  { sun: '#ffa078', si: 1.7, sky: '#8080c8', gnd: '#342844', fi: 1.2, haze: '#4c3c6c', near: 30, far: 96, rim: '#a090ff' },
].map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v])));
let phase = 0, painted = -1, paintedOn = null, last = 0, pull = 0, pulled = false, low = 0, lowered = false;

// 山肌の絵。上が稜線。谷は稜線から枝分かれしながら下り、下ほど細かい。左右がつながる
const ridgeSkin = once(() => {
  const c = document.createElement('canvas'), W_ = 2048, H_ = 256, g = c.getContext('2d'), r = rng(41);
  c.width = W_; c.height = H_; g.fillStyle = '#808080'; g.fillRect(0, 0, W_, H_); g.lineCap = 'round';
  const line = (x0, y0, x1, y1, w, tone) => { g.strokeStyle = tone; g.lineWidth = w; for (const o of [-W_, 0, W_]) { g.beginPath(); g.moveTo(x0 + o, y0); g.lineTo(x1 + o, y1); g.stroke(); } };
  const valley = (x, y, dir, w, depth) => {
    for (let k = 0; k < 9 && y < H_ && w > 1.4; k++) {
      const nx = x + dir * (9 + r() * 12) + (r() - 0.5) * 14, ny = y + 11 + r() * 13;
      line(x + w * 0.7, y, nx + w * 0.7, ny, w * 1.5, 'rgba(206,206,206,.24)');
      line(x, y, nx, ny, w, 'rgba(36,36,36,.34)');
      if (depth < 3 && r() < 0.5) valley(nx, ny, -dir * (0.5 + r()), w * 0.58, depth + 1);
      x = nx; y = ny; w *= 0.9;
    }
  };
  for (let x = r() * 40; x < W_ - 20; x += 30 + r() * r() * 210) valley(x, r() * r() * 60 - 6, (r() - 0.5) * 1.9, 6 + r() * r() * 24, 0);
  for (let i = 0; i < 3200; i++) {
    const x = r() * W_, y = H_ * (0.25 + 0.75 * Math.sqrt(r())), q = 2 + r() * r() * 5;
    line(x + 1, y + 2, x + 1.1, y + 2, q * 2, 'rgba(30,30,30,.2)'); line(x - 1, y - 1, x - 0.9, y - 1, q * 1.3, 'rgba(220,220,220,.16)');
  }
  // ぼかしは描き終えた絵に一度だけ掛ける(線ごとに掛けると描画が止まる)
  const soft = document.createElement('canvas'), s = soft.getContext('2d'); soft.width = W_; soft.height = H_; s.filter = 'blur(2px)'; s.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(soft); Object.assign(t, { wrapS: THREE.RepeatWrapping, anisotropy: 4, colorSpace: THREE.NoColorSpace });
  return t;
});
const ridgeMat = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { map: { value: ridgeSkin() }, base: { value: new THREE.Color() }, mist: { value: new THREE.Color() }, fade: { value: 0.85 }, amp: { value: 1 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D map;uniform vec3 base,mist;uniform float fade,amp;
    void main(){ float t=texture2D(map,v).r; float t2=texture2D(map,v*vec2(2.7,1.7)+vec2(.31,.07)).r; vec3 c=base*max(.2,1.+(t-.5)*amp+(t2-.5)*amp*.45*(1.-v.y*.6));
      c+=mist*smoothstep(.9,1.,v.y)*(.08+.09*min(amp,1.6))*smoothstep(.45,.75,t);
      c=mix(c,mist,smoothstep(.72,.04,v.y)*fade);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
});
// もやを掛けきらない。遠くにも模様が残る
function thinFog(m, cap, key) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, renderer) => {
    before.call(m, sh, renderer);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * ${cap.toFixed(2)});
      #endif`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const duskU = { value: 0 }, finU = { value: 0 };
const ridgeM = [], TINT = [new THREE.Color(0.42, 0.38, 0.62), new THREE.Color(0.68, 0.6, 0.82), new THREE.Color(0.16, 0.2, 0.4)], RIDGE = [new THREE.Color(0.3, 0.52, 0.48), new THREE.Color(0.66, 0.62, 0.98), new THREE.Color(0.96, 0.9, 1.08)], riverU = new THREE.Color('#402830');

function mood(t, w, env) {
  const dt = Math.min(0.1, env.dt || 0.016), target = w.done ? 4 : PHASE[Math.max(0, w.checkIndex + 1)] ?? 3;
  if (t < last || Math.abs(target - phase) > 1.6) phase = target;
  last = t;
  phase += Math.sign(target - phase) * Math.min(Math.abs(target - phase), dt * 0.22);
  const i = Math.min(3, Math.floor(phase)), k = smooth(phase - i), a = LIGHT[i], b = LIGHT[i + 1];
  env.sun.color.copy(a.sun).lerp(b.sun, k); env.sun.intensity = a.si + (b.si - a.si) * k;
  env.fill.color.copy(a.sky).lerp(b.sky, k); env.fill.groundColor.copy(a.gnd).lerp(b.gnd, k); env.fill.intensity = a.fi + (b.fi - a.fi) * k;
  env.rim.color.copy(a.rim).lerp(b.rim, k);
  env.haze.color.copy(a.haze).lerp(b.haze, k); env.haze.near = a.near + (b.near - a.near) * k; env.haze.far = a.far + (b.far - a.far) * k;
  ridgeM.forEach((u, k) => { u.base.value.copy(env.haze.color).multiply(RIDGE[k]); u.mist.value.copy(env.haze.color).multiplyScalar(1.12 - k * 0.04); });
  duskU.value = smooth(phase - 2.2);
  riverU.copy(a.rim).lerp(b.rim, k).multiplyScalar(0.3);
  const bg = env.scene.background;
  if (bg?.isCanvasTexture && bg.image.width === W) {
    const q = Math.round(phase * 30) / 30;
    if (q !== painted || bg !== paintedOn) {
      painted = q; paintedOn = bg;
      const g = bg.image.getContext('2d'), j = Math.min(3, Math.floor(q));
      g.globalAlpha = 1; g.drawImage(skyCanvas[j](), 0, 0);
      if (q > j) { g.globalAlpha = q - j; g.drawImage(skyCanvas[j + 1](), 0, 0); g.globalAlpha = 1; }
      bg.needsUpdate = true;
    }
  }
  // 獅子の階段では引いて顔を見上げ、頂では引いて庭を見下ろす
  const b0 = w.ball;
  let goal = 0, up = 0, side = 0;
  if (b0.z < -22 && b0.z > -45 && b0.y < 15) { goal = smooth((-22 - b0.z) / 6); up = 4.4; side = -4.5; }
  else if (b0.z <= -43 && b0.y < 21) { goal = 1; up = 3.5; side = -3.5; }
  else if (b0.z < -47) { goal = 1; up = 3.6; side = 0.3; }
  pull += (goal - pull) * Math.min(1, dt * 1.3);
  finU.value += ((b0.z < -47 ? 1 : 0) - finU.value) * Math.min(1, dt * 1.3);
  if (pull < 0.002) pull = 0;
  const fov = 30 + Math.round(pull * 160) / 10;
  if (env.camera.fov !== fov) { env.camera.fov = fov; env.camera.updateProjectionMatrix(); }
  low += ((b0.z < -47 && b0.y > 21 ? 1 : 0) - low) * Math.min(1, dt * 1.1);
  if (low < 0.002) low = 0;
  if (low || lowered) { const d = env.camera.position.length(); env.camera.position.set(1, 0.98 - 0.56 * low, 1).setLength(d); }
  if (pull || pulled || low || lowered) env.camera.lookAt(side * pull, up * pull, side * pull);
  lowered = low > 0;
  pulled = pull > 0;
}

// ---- 床と側面 ----
const FLOOR = {
  station: ['#d89a7c', '#cc8e72'], parlor: ['#cac6b4', '#bcbaa8'], lawn: ['#96a45c', '#8a9a52'], tower: ['#fff0d4', '#f4e2c4'], ice: ['#c4dce6', '#b4d0dc'],
  bed: ['#8cc4bc', '#80b8b4'], hive: ['#e0b070', '#d4a466'], paw: ['#b47868', '#a86c60'], flume: ['#7cc8c4', '#70bcbc'], main: ['#b0745c', '#a86e56'],
};
const SIDE = { station: '#a8604c', parlor: '#9c8c7c', lawn: '#90705c', tower: '#c89a70', ice: '#c89a70', hive: '#b4805c', paw: '#7c5048', flume: '#8c7468', bed: '#8c7468', floor: '#b4805c', main: '#a8604c' };
const wetU = { value: 0 };
const mat = (name) => wear(name, std({
  vertexColors: true, map: (TEX[name] || TEX.station)(),
  roughness: name === 'ice' ? 0.12 : name === 'flume' ? 0.18 : name === 'tower' ? 0.3 : name === 'station' ? 0.6 : 0.9, metalness: name === 'ice' ? 0.25 : 0,
}));
// 煉瓦の広場: 踏まれた道は白くすれ、湿った所の目地に苔、雨のときは水たまりが空を映す
function wear(name, m) {
  if (name !== 'station' && name !== 'main') return m;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { rk: { value: rockSkin() }, wet: wetU });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFP; uniform sampler2D rk; uniform float wet; float fR = .66;').replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec4 big = texture2D(rk, vFP.xz / 23.), mid = texture2D(rk, vFP.xz / 6.3 + .37), fine = texture2D(rk, vFP.xz / 2.1);
        float joint = 1. - smoothstep(.3, .46, sampledDiffuseColor.g);
        float worn = smoothstep(.54, .72, big.r * .6 + mid.r * .4), damp = smoothstep(.5, .34, big.r * .5 + mid.r * .5);
        vec3 d = diffuseColor.rgb * (.82 + .36 * fine.a);
        d = mix(d, vec3(dot(d, vec3(.3, .55, .15))) * vec3(1.35, 1.2, 1.02), worn * .65);
        d *= mix(vec3(1.), vec3(.66, .56, .58), damp * .8);
        d = mix(d, vec3(.07, .13, .025) * (.6 + fine.a), clamp(joint * (damp * 1.3 + .15) + damp * smoothstep(.58, .75, fine.r) * .75, 0., .92));
        d = mix(d, d * .45, smoothstep(.6, .9, mid.b) * .8);
        float pool = smoothstep(.54, .6, texture2D(rk, vFP.xz / 11. + .71).r) * wet;
        d *= 1. - wet * .2;
        d = mix(d, d * .35 + vec3(.11, .15, .19), pool);
        diffuseColor.rgb = d;
        fR = mix(mix(.72, .42, worn * fine.r), .97, damp);
        fR = mix(fR - wet * .3, .04, pool);
      }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fR;');
  };
  m.customProgramCacheKey = () => 'shishi-floor';
  return m;
}
const side = (name) => std({ color: SIDE[name] || SIDE.main, map: TEX.strata(), side: THREE.DoubleSide, flatShading: true });

// ---- 形の部品 ----
function rock(seed, detail = 1) {
  const r = rng(seed), g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, k = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
    if (!k.has(key)) k.set(key, 0.74 + r() * 0.45);
    const s = k.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
  }
  g.computeVertexNormals(); return g;
}
function many(geo, m, list, cast = true) {
  const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => {
    o.position.set(...q.p); o.rotation.set(...(q.e || [0, 0, 0])); if (Array.isArray(q.s)) o.scale.set(...q.s); else o.scale.setScalar(q.s ?? 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    if (q.c) im.setColorAt(i, c.set(q.c));
  });
  im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; return im;
}
const mesh = (geo, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const joined = (list, m) => mesh(mergeGeometries(list.map((q) => (q.index ? q.toNonIndexed() : q))), m);
const glow = (color, size, opacity) => {
  const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(size, size), Object.assign(light(color, opacity), { map: TEX.glow() })));
  m.rotation.set(-Math.atan2(0.98, Math.SQRT2), Math.PI / 4, 0, 'YXZ'); return m;
};
const tube = (pts, rad, m, seg = 24) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, rad, 5, false), m);

// なめらかな値ノイズ (0..1)
const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = smooth(x - X), v = smooth(y - Y), w = smooth(z - Z), mix = (a, b, k) => a + (b - a) * k;
  const face_ = (k) => mix(mix(hash(X, Y, k), hash(X + 1, Y, k), u), mix(hash(X, Y + 1, k), hash(X + 1, Y + 1, k), u), v);
  return mix(face_(Z), face_(Z + 1), w);
}
const rockTones = once(() => ['#b8967e', '#a47664', '#c6ac90', '#94807a', '#b4826a', '#b4a498'].map(lin));
const MOSS = once(() => ['#4c6c30', '#6c8a3c', '#8a9c4c'].map(lin));
// 岩肌の絵。R=色むら G=上から垂れる雨だれ B=割れ目 A=粒。上下左右がつながる
const rockSkin = once(() => {
  const N = 512, data = new Uint8Array(N * N * 4);
  const hp = (i, j, k) => { const n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };
  const pn = (u, v, px, py, k) => {
    const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at_ = (q, w) => hp(((q % px) + px) % px, ((w % py) + py) % py, k);
    return (at_(i, j) * (1 - a) + at_(i + 1, j) * a) * (1 - b) + (at_(i, j + 1) * (1 - a) + at_(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4;
    const tone = pn(u, v, 5, 5, 1) * 0.5 + pn(u, v, 12, 12, 2) * 0.3 + pn(u, v, 34, 34, 3) * 0.2;
    const wob = pn(u, v, 9, 14, 4) - 0.5;
    const drip = pn(u + wob * 0.012, v, 24, 2, 5) * 0.66 + pn(u + wob * 0.02, v, 60, 6, 6) * 0.34, where = pn(u, v, 7, 3, 7) * 0.7 + pn(u, v, 17, 6, 8) * 0.3;
    const streak = clamp((drip - 0.47) * 6) * clamp((where - 0.4) * 5);
    const ridge = (q) => 1 - Math.abs(q - 0.5) * 2;
    const up = ridge(pn(u + wob * 0.04 + (pn(u, v, 5, 7, 9) - 0.5) * 0.07, v, 9, 3, 10)), flat_ = ridge(pn(u, v + wob * 0.08, 3, 12, 11));
    const crack = Math.max(clamp((up - 0.9) * 14) * clamp((pn(u, v, 4, 5, 12) - 0.34) * 5), clamp((flat_ - 0.91) * 14) * clamp((pn(u, v, 7, 5, 13) - 0.46) * 5));
    const grain = pn(u, v, 128, 128, 14) * 0.6 + pn(u, v, 56, 56, 15) * 0.4;
    data[i] = clamp(tone) * 255; data[i + 1] = streak * 255; data[i + 2] = crack * 255; data[i + 3] = clamp(grain) * 255;
  }
  const t = new THREE.DataTexture(data, N, N);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return t;
});
// 岩の材質。絵は形の座標で貼る(引き伸ばした柱でも模様が伸びない)。uv.y は張り出しの段の中の高さ(0 は段なし)
const rockMat = once(() => {
  const m = std({ vertexColors: true });
  m.defines = { USE_UV: '' };
  const VARY = 'varying vec3 vRP; varying vec3 vRN;';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rk = { value: rockSkin() };
    sh.uniforms.dusk = duskU;
    sh.uniforms.fin = finU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VARY}`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 rp = vec4(transformed, 1.); vec3 rn = objectNormal;
        #ifdef USE_INSTANCING
          mat3 im = mat3(instanceMatrix); rn = im * (rn / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))); rp = instanceMatrix * rp;
        #endif
        vRP = rp.xyz; vRN = rn; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${VARY}\nuniform sampler2D rk; uniform float dusk; uniform float fin; float rH = 0.; float rR = .92;`).replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 n = normalize(vRN); vec2 w = n.xz * n.xz; w /= w.x + w.y + 1e-4;
        vec2 ux = vec2(vRP.z, vRP.y) / 8.5, uz = vec2(vRP.x + 3.7, vRP.y) / 8.5;
        vec4 sd = texture2D(rk, ux) * w.x + texture2D(rk, uz) * w.y;
        vec4 tp = texture2D(rk, vRP.xz / 4.3);
        float flat_ = smoothstep(.45, .85, n.y); sd = mix(sd, texture2D(rk, vRP.xz / 7.5 + .21), flat_);
        vec4 big = texture2D(rk, vec2(vRP.x + vRP.z, vRP.y * 1.3) / 29.);
        float hi = texture2D(rk, ux + vec2(0., .006)).b * w.x + texture2D(rk, uz + vec2(0., .006)).b * w.y;
        float f = vUv.y, lip = smoothstep(.7, .84, f), under = smoothstep(.42, .66, f) * (1. - lip);
        vec3 d = diffuseColor.rgb * (.52 + .95 * sd.r) * (.82 + .36 * sd.a);
        d = mix(d, d * vec3(1.28, .72, .52), smoothstep(.48, .68, big.r));
        d = mix(d, d * vec3(.86, .94, 1.08) * 1.18, smoothstep(.5, .34, big.r));
        float st = sd.g * (.55 + .45 * smoothstep(.2, .7, f + big.r * .5));
        d = mix(d, vec3(.022, .017, .022), st * .9);
        d = mix(d, vec3(.075, .022, .012), sd.b * (.9 - dusk * .6));
        d *= 1. + clamp(hi - sd.b, 0., 1.) * .75;
        d *= 1. - under * .34 - smoothstep(.05, -.4, n.y) * .4;
        d = mix(d, d * 1.3 + .02, lip * (1. - smoothstep(.9, 1., f)) * .5);
        float moss = smoothstep(.34, .62, n.y * .95 + (tp.r - .5) * 1.5 + lip * .42 + (big.g - .1) * .2 - .08);
        moss = max(moss, smoothstep(.55, .66, sd.r * .5 + tp.r * .5 + lip * .12) * smoothstep(.56, .7, f) * .9);
        vec3 green = mix(vec3(.025, .058, .012), vec3(.2, .27, .035), smoothstep(.3, .75, tp.a * .55 + tp.r * .45));
        green = mix(green, vec3(.3, .2, .04), smoothstep(.62, .78, big.r) * .5);
        float bare = smoothstep(.56, .66, texture2D(rk, vRP.xz / 9.7 + .55).r * .7 + tp.r * .3) * flat_;
        moss *= 1. - bare * .92; moss *= 1. - smoothstep(.2, .5, sd.b) * .8;
        vec3 stone = d * (.8 + .5 * tp.a); stone = mix(stone, vec3(.04, .018, .012), smoothstep(.15, .5, texture2D(rk, vRP.xz / 3.1).b));
        green *= .72 + .6 * texture2D(rk, vRP.xz / 1.15).a;
        vec3 base = mix(d, stone, flat_);
        // 夕日は赤を持ち上げるので、岩は青灰へ寄せ、苔の帯を増やす
        float lum = dot(base, vec3(.3, .59, .11)), ash = smoothstep(.62, .42, texture2D(rk, vec2(vRP.x - vRP.z, vRP.y * 2.) / 13. + .4).r);
        base = mix(base, lum * vec3(.7, .98, 1.22), dusk * (.12 + .72 * ash));
        base = mix(base, base * vec3(1.22, .82, .7), dusk * (1. - ash) * .5);
        base = mix(base, base * base * 4.2, dusk * .25);
        base *= mix(vec3(1.), vec3(.7, .9, 1.), dusk);
        // 縁から下がる垂れ筋と苔の帯
        float drip = texture2D(rk, vec2((vRP.x + vRP.z) / 3.3, vRP.y / 26.)).g * .6 + texture2D(rk, vec2((vRP.x - vRP.z) / 5.1 + .37, vRP.y / 19.)).g * .6;
        base *= 1. - dusk * smoothstep(.2, .75, drip) * .5 * (1. - flat_);
        moss = max(moss, dusk * smoothstep(.55, .68, tp.r * .55 + sd.r * .35 + big.g * .2) * (1. - smoothstep(.2, .5, sd.b)) * .9);
        green *= mix(vec3(1.), vec3(.66, 1.04, 1.1), dusk);
        moss = max(moss, dusk * smoothstep(.5, .66, texture2D(rk, vec2((vRP.x + vRP.z) / 4.4 + .6, vRP.y / 15.)).r * .7 + tp.a * .35) * smoothstep(.3, .75, f) * (1. - flat_));
        diffuseColor.rgb = mix(base, green, moss);
        rH = sd.r * .11 * (1. - dusk * .7) - sd.b * .13 * (1. - dusk * .8) + sd.a * .022 - sd.g * .006 + moss * (tp.a * .09 + .03);
        rR = mix(mix(.9, .48, st), .97, moss);
      }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rR;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
        vec3 gr = sign(det) * (dFdx(rH) * r1 + dFdy(rH) * r2); normal = normalize(abs(det) * normal - gr * 1.6); }`).replace('#include <opaque_fragment>', `#include <opaque_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, dot(gl_FragColor.rgb, vec3(.3, .59, .11)) * vec3(.62, .95, .55) + vec3(.004, .014, .008), fin * .92);`);
  };
  m.customProgramCacheKey = () => 'shishi-rock';
  return m;
});
// 岩の地の色。大きな色むらと、下ほど深い影、頂の苔
function paintRock(c, a, y, v, seed, top) {
  const t = rockTones(), h = y * 0.3 + noise(Math.cos(a) * 1.5, y * 0.16, Math.sin(a) * 1.5 + seed) * 3.2, i = Math.floor(h), k = smooth(h - i);
  c.copy(t[((i % 6) + 6) % 6]).lerp(t[(((i + 1) % 6) + 6) % 6], k).multiplyScalar(0.86 + 0.34 * noise(a * 3, y * 0.9, seed));
  c.multiplyScalar(0.55 + 0.55 * smooth(v * 1.7));
  const m = noise(Math.cos(a) * 4 + 7, y * 0.55, Math.sin(a) * 4 + seed) + (top ? 0.75 : 0) + Math.max(0, v - 0.86) * 2;
  if (m > 0.8) c.lerp(MOSS()[Math.floor(noise(a * 5, y, seed) * 3) % 3], smooth((m - 0.8) * 5) * 0.8);
  return c;
}
// 段の中の高さ 0..1。上ほど張り出し、縁で切れて棚になる
const ledgeAt = (a, y, seed, P) => { const h = (y + 2.4 * noise(Math.cos(a) * 1.4 + seed, seed * 0.7, Math.sin(a) * 1.4)) / P, i = Math.floor(h); return { f: h - i, k: 0.35 + hash(i, seed, 1) * 0.9 }; };
function rockShape(rx, rz, y0, y1, seed, NA, NY, dome = 1, P = 3.6, hide = false) {
  const radius = (a, y) => {
    const v = (y - y0) / (y1 - y0), { f, k: deep } = ledgeAt(a, y, seed, P);
    const fis = 1 - Math.abs(noise(Math.cos(a) * 4.5 + seed, y * 0.07, Math.sin(a) * 4.5) - 0.5) * 2;
    const k = 0.74 + 0.34 * noise(Math.cos(a) * 1.8 + seed, y * 0.14, Math.sin(a) * 1.8) + 0.13 * noise(Math.cos(a) * 6, y * 0.5 + seed, Math.sin(a) * 6)
      + 0.05 * noise(Math.cos(a) * 14, y * 1.4, Math.sin(a) * 14 + seed)
      + deep * 0.17 * (f < 0.84 ? (f / 0.84) ** 2.4 - 0.35 : 0.65 - (f - 0.84) / 0.16) - 0.12 * smooth((fis - 0.84) * 6) + 0.14 * (1 - v);
    return k * (1 - 0.14 * smooth((v - 0.9) * 10));
  };
  const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), N = NA + 1, CAP = [0.8, 0.5, 0.2];
  const push = (a, k, y, v, top) => { pos.push(Math.cos(a) * rx * k, y, Math.sin(a) * rz * k); uv.push(0, top ? 0 : 0.02 + 0.98 * ledgeAt(a, y, seed, P).f); paintRock(c, a, y, v, seed, top); col.push(c.r, c.g, c.b); };
  for (let j = 0; j <= NY; j++) { const y = y0 + (y1 - y0) * j / NY; for (let i = 0; i <= NA; i++) { const a = (i % NA) / NA * TAU; push(a, radius(a, y), y, j / NY, false); } }
  CAP.forEach((q) => { for (let i = 0; i <= NA; i++) { const a = (i % NA) / NA * TAU; push(a, radius(a, y1) * q, y1 + ((1 - q * q) * 0.55 + noise(Math.cos(a) * 3 * q, seed, Math.sin(a) * 3 * q) * 0.3 * (1 - q)) * dome, 1, true); } });
  const rows = NY + CAP.length;
  // hide: カメラの反対を向く側は作らない
  for (let j = 0; j < rows; j++) for (let i = 0; i < NA; i++) { const a = j * N + i, th = (i + 0.5) / NA * TAU; if (hide && j < NY && th > 3.05 && th < 4.8) continue; idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  const top = pos.length / 3; push(0, 0, y1 + 0.75 * dome, 1, true);
  for (let i = 0; i < NA; i++) idx.push(rows * N + i, top, rows * N + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // 継ぎ目の法線をそろえる
  const n = g.attributes.normal; for (let j = 0; j <= rows; j++) { const a = j * N, b = a + NA; n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a)); }
  return { g, radius };
}
const massifs = [], stones = [];
function massif(cx, cz, rx, rz, y0, y1, seed) {
  const big = rx > 4;
  const { g, radius } = rockShape(rx, rz, y0, y1, seed, big ? 56 : 32, Math.max(10, Math.round((y1 - y0) * (big ? 1.6 : 1.35))), 1, 3.6, true);
  massifs.push({ cx, cz, rx, rz, y0, y1, radius, seed });
  return g.translate(cx, 0, cz).toNonIndexed();
}
// 丸みのある石。simple な面のつなぎ目が出ないように、位置から形を決める
function boulder(seed, detail = 3) {
  const ico = new THREE.IcosahedronGeometry(1, detail); ico.deleteAttribute('uv'); ico.deleteAttribute('normal');
  const g = mergeVertices(ico), p = g.attributes.position, col = [], uv = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = y * 1.7 + noise(x * 1.5 + seed, z * 1.5, 0) * 1.3, f = h - Math.floor(h);
    const fis = 1 - Math.abs(noise(x * 2.6 + seed, y * 0.6, z * 2.6) - 0.5) * 2;
    const k = 0.7 + 0.4 * noise(x * 1.6 + seed, y * 1.6, z * 1.6) + 0.14 * noise(x * 4, y * 4 + seed, z * 4) + 0.13 * (f < 0.82 ? (f / 0.82) ** 2 - 0.3 : 0.7 - (f - 0.82) / 0.18) - 0.14 * smooth((fis - 0.84) * 6);
    p.setXYZ(i, x * k, y * k, z * k); paintRock(c, Math.atan2(z, x), y * 2.5, (y + 1) / 2, seed, y > 0.75); col.push(c.r, c.g, c.b); uv.push(0, 0.02 + 0.98 * f);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g.toNonIndexed();
}

// ---- 草木 ----
// 葉の絵を一枚にまとめる。左上は葉の房、右上は垂れる小枝、中段はやしの羽、下段は幹の地。色は明暗だけで、種類の色は葉の側で付ける
const leafTex = once(() => {
  const t = canvasTex(512, (g) => {
    const r = rng(53);
    const leaf = (x, y, a, L, w, lit) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = `rgb(${lit * 232 | 0},${lit * 248 | 0},${lit * 214 | 0})`;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.45, -w, L, 0); g.quadraticCurveTo(L * 0.45, w, 0, 0); g.fill();
      g.strokeStyle = 'rgba(40,60,30,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(1, 0); g.lineTo(L * 0.82, 0); g.stroke();
      g.restore();
    };
    for (let i = 0; i < 120; i++) {
      const k = i / 120, a = r() * TAU, d = Math.sqrt(r()) * 86, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
      const lit = clamp(0.42 + k * 0.42 + (128 - x + 128 - y) / 520 + (r() - 0.5) * 0.22);
      leaf(x, y, a + (r() - 0.5) * 1.2, 26 + r() * 18, 9 + r() * 5, lit);
    }
    g.strokeStyle = '#6c5440'; g.lineWidth = 5; g.beginPath(); g.moveTo(384, 4); g.bezierCurveTo(360, 70, 404, 140, 378, 226); g.stroke();
    for (let i = 0; i < 34; i++) {
      const k = i / 34, y = 14 + k * 208, x = 384 + Math.sin(k * 5.2) * -15, side = i & 1 ? 1 : -1;
      leaf(x, y, Math.PI / 2 - side * (0.5 + r() * 0.7), 40 - k * 14 + r() * 14, 12 - k * 3, clamp(0.6 + r() * 0.4));
    }
    leaf(378, 218, Math.PI / 2, 34, 9, 0.95);
    for (let i = 0; i < 26; i++) for (const side of [-1, 1]) {
      const k = i / 26, x = 10 + k * 470, L = 92 * Math.sin(Math.PI * (0.1 + k * 0.86));
      leaf(x, 352, side * (0.95 - k * 0.45), L * 1.05, 9, clamp((side < 0 ? 0.92 : 0.66) + r() * 0.1));
    }
    g.strokeStyle = '#cfd8a0'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 352); g.lineTo(505, 352); g.stroke();
    g.fillStyle = '#c4b4a0'; g.fillRect(0, 456, 512, 56);
  });
  t.anisotropy = 4; return t;
});
const BARK = [0.5, 1 - 484 / 512];
function barkUV(g) { const n = g.attributes.position.count, uv = []; for (let i = 0; i < n; i++) uv.push(...BARK); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
const paint_ = (g, k) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(k), 3)); return g; };
// 葉の房。葉の絵を丸い頭の形に重ねる。上は明るく下は暗い
function clump(n, seed, size = 0.34) {
  const r = rng(seed), pos = [], nor = [], col = [], uv = [], a = V3(), u = V3(), v = V3(), q = V3(), face = V3();
  const m = Math.max(3, Math.round(n * 0.4)), half = Math.min(0.92, size * 1.9);
  for (let i = 0; i < m; i++) {
    const y = 1 - 1.25 * (i + 0.5) / m, h = Math.sqrt(1 - y * y), th = i * 2.4 + r() * 0.8;
    a.set(Math.cos(th) * h, y, Math.sin(th) * h);
    face.copy(a); face.y += 0.9; face.normalize();
    u.set(Math.cos(r() * TAU), 0, Math.sin(r() * TAU)).addScaledVector(face, -u.dot(face)).normalize(); v.crossVectors(face, u);
    const c = a.clone().multiplyScalar(0.62 + r() * 0.2); c.y *= 0.8;
    const L = half * (0.85 + r() * 0.3);
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => q.copy(c).addScaledVector(u, s * L).addScaledVector(v, t * L).toArray());
    const T = [[0, 0.5], [0.5, 0.5], [0.5, 1], [0, 1]];
    const shade = 0.2 + 1.2 * Math.pow(clamp((y + 0.25) / 1.25), 1.4) + (r() - 0.5) * 0.16;
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...P[k]); uv.push(...T[k]); nor.push(a.x, a.y + 0.12, a.z); col.push(shade, shade, shade * (shade < 0.8 ? 1.12 : 0.92)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const leafMat = once(() => std({ vertexColors: true, side: THREE.DoubleSide, map: leafTex(), alphaTest: 0.42 }));
// 垂れる小枝の一枚。上の端が原点
function sprig() {
  const g = new THREE.PlaneGeometry(2.6, 4.4).translate(0, -1.7, 0), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) * 0.5, 0.5 + uv.getY(i) * 0.5);
  return paint_(g.toNonIndexed(), 1);
}
// 草の株。根元は暗く、葉先は明るい
function tuft() {
  const pos = [], nor = [], col = [], r = rng(57);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + r(), c = Math.cos(a), d = Math.sin(a), w = 0.14, lean = 0.45 + r() * 0.5, h = 0.6 + r() * 0.6;
    pos.push(-d * w, 0, c * w, d * w, 0, -c * w, c * lean, h, d * lean);
    for (let k = 0; k < 3; k++) { nor.push(c * 0.25, 1, d * 0.25); const t = k < 2 ? 0.55 : 1.5; col.push(t, t, t * 0.85); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
// 切れ込みのある蓮の葉。縁が少し立ち上がる
function lilyPad() {
  const g = new THREE.CircleGeometry(1, 12, 0.45, TAU - 0.45).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 1; i < p.count; i++) p.setY(i, 0.14 + 0.05 * Math.sin(i * 2.2));
  g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}
function dark(g) { return barkUV(paint_(g, 0.24)); }
function bushy(seed) {
  const core = new THREE.IcosahedronGeometry(0.66, 0).scale(1, 0.7, 1).toNonIndexed(), n = core.attributes.position.count;
  paint_(core, 0.4); barkUV(core);
  return mergeGeometries([core, clump(22, seed)]);
}
// やし。反った幹と垂れる羽の葉
function palmGeo() {
  const trunk = new THREE.CylinderGeometry(0.09, 0.17, 3, 6, 4).toNonIndexed(), p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 1.5) / 3; p.setXYZ(i, p.getX(i) + k * k * 0.6, p.getY(i) + 1.5, p.getZ(i)); }
  trunk.computeVertexNormals(); paint_(trunk, 0.6); barkUV(trunk);
  const pos = [], nor = [], col = [], uv = [];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU, c = Math.cos(a), d = Math.sin(a), lift = 0.5 + (k & 1) * 0.35;
    const P = (t, side) => { const R = t * 2.1, w = 0.6 * side; return [0.6 + c * R - d * w, 3 + Math.sin(t * 2.4) * lift - t * t * 0.9 - Math.abs(side) * 0.16, d * R + c * w]; };
    const quad = (j, s0, s1, v0, v1) => {
      const q = [[j / 4, s0, v0], [(j + 1) / 4, s0, v0], [(j + 1) / 4, s1, v1], [j / 4, s1, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { const [t, side, v] = q[i]; pos.push(...P(t, side)); uv.push(t * 0.98, v); nor.push(c * 0.3, 1, d * 0.3); col.push(0.9 + (k & 1) * 0.25, 1.1, 0.85); }
    };
    for (let j = 0; j < 4; j++) { quad(j, -1, 0, 1 - 448 / 512, 1 - 352 / 512); quad(j, 0, 1, 1 - 352 / 512, 1 - 256 / 512); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return mergeGeometries([trunk, g]);
}
// 岩の肌を伝うつる
function creepers(leaves) {
  const pos = [], nor = [];
  for (const m of massifs) {
    const r = rng(500 + Math.floor(m.seed));
    for (let i = 0; i < Math.round(m.rx * 2.4); i++) {
      let a = -0.9 + r() * 3.4; const len = Math.min(1.5 + r() * 5, (m.y1 - m.y0) * 0.6), n = Math.ceil(len * 2.5);
      let prev = null;
      for (let j = 0; j <= n; j++) {
        a += (r() - 0.5) * 0.09;
        const y = m.y1 - 0.2 - len * j / n, k = m.radius(a, y) + 0.02, x = m.cx + Math.cos(a) * m.rx * k, z = m.cz + Math.sin(a) * m.rz * k, w = 0.045 * (1 - 0.6 * j / n), t = [-Math.sin(a) * w, Math.cos(a) * w];
        const cur = [[x - t[0], y, z - t[1]], [x + t[0], y, z + t[1]]], out = [Math.cos(a), 0.3, Math.sin(a)];
        const tri = (...vs) => { for (const v of vs) { pos.push(...v); nor.push(...out); } };
        if (prev) tri(prev[0], cur[0], prev[1], prev[1], cur[0], cur[1]);
        prev = cur;
        const side = (j & 1 ? 1 : -1) * (0.18 + r() * 0.28), tip = [x - Math.sin(a) * side + Math.cos(a) * 0.06, y - 0.08 - r() * 0.3, z + Math.cos(a) * side + Math.sin(a) * 0.06];
        if (j && j % 2 === 0) tri([x, y + 0.03, z], [x, y - 0.03, z], tip);
        if (j) {
          const q = j % 4 === 0 ? tip : [x, y + 0.1, z], sc = 0.14 + r() * 0.11, sw = sc * 1.3;
          leaves.push({ p: [q[0] + Math.cos(a) * 0.05, q[1], q[2] + Math.sin(a) * 0.05], s: [sw, sc * 0.9, sc], e: [(r() - 0.5) * 0.4, Math.atan2(Math.cos(a), Math.sin(a)) + (r() - 0.5) * 0.9, (r() - 0.5) * 1.1], c: ['#90c04c', '#b8d464', '#70a844'][Math.floor(r() * 3)] });
        }
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return mesh(g, std({ color: '#6c4c34', side: THREE.DoubleSide }), 0, 0, 0, false);
}

// ---- 仕掛け ----
function mover(m, kit) {
  const stone = (c) => std({ color: c, map: TEX.strata(), flatShading: true });
  if (m.type === 'slider') {
    // 岩の戸。苔の冠をのせた丸い石が道を横切る
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(m.r, m.r * 1.08, m.tall, 9), stone('#a89c8c'), 0, m.tall / 2, 0));
    g.add(mesh(rock(201, 1).scale(m.r * 1.05, 0.26, m.r * 1.05), stone('#6c8c3c'), 0, m.tall, 0));
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), std({ color: '#2c2420' }), s * 0.14 + 0.22, m.tall * 0.65, -s * 0.14 + 0.22));
    g.add(tube([[0.3, m.tall * 0.4, 0.38], [0.38, m.tall * 0.34, 0.3]], 0.03, std({ color: '#2c2420' }), 4));
    kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
    return g;
  }
  if (m.type === 'seesaw') {
    // 岩から岩へ渡した苔の石板
    const g = new THREE.Group(), o = new THREE.Group();
    o.add(mesh(new THREE.BoxGeometry(m.len * 2, 0.22, m.hw * 2), std({ color: '#d0c8b0', map: TEX.parlor() }), 0, -0.11, 0));
    for (const z of [-1, 1]) o.add(mesh(new THREE.BoxGeometry(m.len * 2, 0.12, 0.14), stone('#7c9048'), 0, -0.02, z * (m.hw + 0.02)));
    o.add(mesh(rock(203, 1).scale(m.len * 0.9, 0.4, m.hw * 0.8), stone('#8c7c70'), 0, -0.55, 0));
    g.add(o, mesh(rock(205, 1).scale(1, 2.6, 1.5), stone('#94705c'), 0, -3, 0));
    g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; });
    return g;
  }
  if (m.type === 'striker') {
    // 雨どいの水門の櫂。引いて、ドンと打つ
    const g = new THREE.Group(), wood = std({ color: '#a86c3c', map: TEX.strata() }), gold = std({ color: '#e8b450', metalness: 0.8, roughness: 0.3 });
    const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r * 0.72, 0.07, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe8a0', toneMapped: false }))); ring.position.y = 0.04; g.add(ring);
    const arm = new THREE.Group(); arm.position.set(-m.dir[0] * 1.5, 1.7, -m.dir[1] * 1.5); arm.rotation.y = Math.atan2(m.dir[0], m.dir[1]);
    const swing = new THREE.Group(); arm.add(swing);
    swing.add(mesh(new THREE.BoxGeometry(0.18, 1.7, 0.18), wood, 0, -0.75, 0), mesh(new THREE.BoxGeometry(1.3, 0.62, 0.22), wood, 0, -1.45, 0), mesh(new THREE.BoxGeometry(1.4, 0.1, 0.28), gold, 0, -1.12, 0), mesh(new THREE.BoxGeometry(1.4, 0.1, 0.28), gold, 0, -1.78, 0));
    g.add(arm);
    for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.3, 8), stone('#b4a494'), -m.dir[0] * 1.5 + s * m.dir[1] * 1.5, 0.9, -m.dir[1] * 1.5 + s * m.dir[0] * 1.5));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.1, 8).rotateZ(Math.PI / 2), wood, -m.dir[0] * 1.5, 1.75, -m.dir[1] * 1.5));
    g.position.set(m.x, m.y, m.z);
    kit.anim.push((t, w) => {
      const a = w.t - (m.hit ?? -9), k = a < 0 || a > 1.4 ? 0 : a < 0.35 ? a / 0.35 : 1;
      swing.rotation.x = a >= 0 && a < 1.4 ? (a < 0.35 ? 0.95 * Math.sin(k * Math.PI / 2) : a < 0.55 ? 0.95 - 1.9 * (a - 0.35) / 0.2 : -0.95 * (1 - (a - 0.55) / 0.85)) : Math.sin(t * 1.4) * 0.05;
      ring.scale.setScalar(1 + Math.sin(t * 4) * 0.07);
    });
    return g;
  }
  if (m.type === 'tray') {
    // 獅子の舌の上に開く蓮の光。しずくを乗せて頂へ
    const g = new THREE.Group(), gold = std({ color: '#f0c060', metalness: 0.7, roughness: 0.35 });
    g.add(mesh(new THREE.CylinderGeometry(m.hw * 1.15, m.hw * 0.7, 0.2, 24), std({ color: '#ffe8c0', emissive: lin('#a06820'), emissiveIntensity: 0.6 }), 0, -0.1, 0));
    const petals = [];
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, p = new THREE.SphereGeometry(1, 8, 6).scale(0.34, 0.07, 0.17); p.translate(1.12, -0.12, 0); p.rotateY(a); petals.push(p); }
    g.add(joined(petals, gold));
    const beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.9, 3.2, 24, 1, true), light('#ffc870', 0.13))); beam.position.y = 1.4; g.add(beam);
    const sparks = [];
    for (let i = 0; i < 10; i++) { const s = glow('#ffd890', 0.45, 0.8); g.add(s); sparks.push(s); }
    kit.anim.push((t) => { g.position.set(m.px, m.py, m.pz); sparks.forEach((s, i) => { const u = (t * 0.5 + i / 10) % 1; s.position.set(Math.cos(i * 2.4 + t) * 1.1, u * 3 - 0.6, Math.sin(i * 2.4 + t) * 1.1); s.material.opacity = 1 - u; }); });
    return g;
  }
  return null;
}

// 噴水。穴あきの石の円盤から水が吹き上がる
function float(f, kit) {
  const g = new THREE.Group(), cx = f.x + f.w / 2, cz = f.z + f.d / 2;
  g.add(mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 28), std({ color: '#f0e8d4', map: TEX.parlor() }), cx, -0.14, cz));
  const holes = [];
  for (let i = 0; i < 19; i++) { const a = i * 2.4, d = Math.sqrt(i / 19) * 1.2; holes.push(new THREE.CircleGeometry(0.1, 8).rotateX(-Math.PI / 2).translate(cx + Math.cos(a) * d, 0.02, cz + Math.sin(a) * d)); }
  g.add(joined(holes, std({ color: '#205868' })));
  const N = 260, drop = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), fx(std({ color: '#e8fbff', emissive: lin('#4898b0'), emissiveIntensity: 0.8, roughness: 0.1 })), N), o = new THREE.Object3D(), r = rng(211);
  const seeds = Array.from({ length: N }, () => [r(), Math.sqrt(r()) * 1.15, r() * TAU, 0.8 + r() * 0.5]);
  drop.frustumCulled = false; g.add(drop);
  kit.anim.push((t) => {
    seeds.forEach(([ph, d, a, s], i) => {
      const u = (t * 0.75 * s + ph) % 1, h = (1 - (1 - u) * (1 - u)) * f.y0 * (1.08 - d * 0.18);
      o.position.set(cx + Math.cos(a) * d * (0.5 + u * 0.8), h, cz + Math.sin(a) * d * (0.5 + u * 0.8)); o.scale.set(0.8, 1.8 - u, 0.8); o.updateMatrix(); drop.setMatrixAt(i, o.matrix);
    });
    drop.instanceMatrix.needsUpdate = true;
  });
  for (let i = 0; i < 3; i++) { const c = fx(new THREE.Mesh(new THREE.CylinderGeometry(0.5 + i * 0.35, 0.9 + i * 0.4, f.y0 * (1 - i * 0.12), 20, 1, true), light('#a8e0f0', 0.09))); c.position.set(cx, f.y0 * (1 - i * 0.12) / 2, cz); g.add(c); }
  return g;
}

// 中間点は蓮のつぼみの輪。通ると灯る
function check(c, i, kit) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#c8a0a0', toneMapped: false }), list = [];
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; list.push(at(new THREE.ConeGeometry(0.07, 0.14, 6), c.x + c.w / 2 + Math.cos(a) * 0.62, c.h + 0.06, c.z + c.d / 2 + Math.sin(a) * 0.62)); }
  g.add(fx(joined(list, m)));
  kit.anim.push((t, w) => m.color.set(w.checkIndex >= i ? '#ffe090' : '#c89c98'));
  return g;
}

function goal(G) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
  const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.06, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe0a0', toneMapped: false }))); ring.position.set(cx, G.h + 0.04, cz); g.add(ring);
  return g;
}

function rails(list, kit) {
  const g = new THREE.Group(), r = rng(61), brick = [], stone = [], moss = [], gold = [];
  const has = (x, z) => kit.lv.cells.has(Math.floor(x) + ',' + Math.floor(z));
  for (const q of list) {
    const len = Math.hypot(q.u[0], q.u[2]) || 1, ux = q.u[0] / len, uz = q.u[2] / len, yaw = Math.atan2(-uz, ux);
    const n = Math.max(1, Math.round(q.e[0] * 2 / 0.5));
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5) / n * 2 - 1) * q.e[0], x = q.c[0] + q.u[0] * k, z = q.c[2] + q.u[2] * k, y = q.c[1] + q.u[1] * k - q.e[1];
      const garden = y < 5 && z > 14, rocky = !garden && y < 9.4;
      const h = 0.18 + r() * 0.08;
      if (rocky) { stone.push({ p: [x, y + 0.1, z], s: [0.3, 0.17 + r() * 0.16, 0.2], e: [0, yaw + r() - 0.5, 0], c: ['#a89484', '#8c7868', '#b8a890'][i % 3] }); if (r() < 0.5) moss.push({ p: [x, y + 0.24, z], s: [0.22, 0.09, 0.18], e: [0, r() * 6, 0], c: ['#6c8c3c', '#8ca448'][i % 2] }); }
      else {
        const white = y >= 9.4 && y < 10.4;
        brick.push({ p: [x, y + h / 2, z], s: [q.e[0] * 2 / n - 0.04, h, 0.24], e: [0, yaw, 0], c: white ? '#fff0d8' : ['#b86448', '#a85840', '#c87454'][Math.floor(r() * 3)] });
        brick.push({ p: [x, y + h + 0.03, z], s: [q.e[0] * 2 / n, 0.06, 0.3], e: [0, yaw, 0], c: white ? '#e8b868' : '#e8d8bc' });
        if (i % 4 === 0) gold.push({ p: [x, y + h + 0.15, z], s: 0.09 });
        if (!has(x, z) && r() < 0.25) moss.push({ p: [x, y - 0.1, z], s: [0.2, 0.2 + r() * 0.3, 0.2], e: [0, r() * 6, 0], c: '#5c7c34' });
      }
    }
  }
  const put = (geo, m, l) => { if (l.length) g.add(many(geo, m, l)); };
  put(new THREE.BoxGeometry(1, 1, 1), std({}), brick);
  put(rock(63, 1), std({ flatShading: true }), stone);
  put(rock(65, 0), std({ flatShading: true }), moss);
  put(new THREE.SphereGeometry(1, 6, 4), std({ color: '#e8b450', metalness: 0.8, roughness: 0.3 }), gold);
  return g;
}

// ---- 生きもの ----
function toad() {
  const g = new THREE.Group(), skin = std({ color: '#8c9c3c', roughness: 0.55, flatShading: true }), belly = std({ color: '#e8d890' }), dark = std({ color: '#181810', roughness: 0.2 });
  g.add(mesh(new THREE.SphereGeometry(0.7, 14, 10).scale(1, 0.7, 1), skin, 0, 0.45, 0));
  const throat = mesh(new THREE.SphereGeometry(0.34, 12, 8), belly, 0.25, 0.34, 0.45); g.add(throat);
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.19, 10, 8), skin, s * 0.3, 0.92, 0.22), mesh(new THREE.SphereGeometry(0.09, 8, 6), dark, s * 0.3, 0.96, 0.39), mesh(new THREE.SphereGeometry(0.24, 8, 6).scale(1, 0.5, 1.5), skin, s * 0.68, 0.12, 0.2));
  const crown = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; crown.push(at(new THREE.ConeGeometry(0.07, 0.24, 4), Math.cos(a) * 0.18, 1.2, Math.sin(a) * 0.18)); }
  g.add(joined(crown, std({ color: '#f0c040', metalness: 0.8, roughness: 0.3 })));
  return { g, throat };
}
// 一枚の羽の絵。下が付け根
const featherTex = once(() => {
  const t = canvasTex(256, (g) => {
    const r = rng(163), oval = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
    g.lineCap = 'round';
    for (let i = 0; i < 74; i++) for (const s of [-1, 1]) {
      const y = 250 - i * 3.1, k = i / 74, L = (30 + 96 * Math.sin(Math.PI * Math.min(0.92, 0.12 + k * 0.82))) * (0.9 + r() * 0.2);
      g.strokeStyle = ['#127058', '#1c9870', '#30b480', '#0c5c60', '#58c478'][(i + (r() < 0.3 ? 2 : 0)) % 5]; g.lineWidth = 4.2;
      g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * L * 0.6, y - 10, 128 + s * L, y - 34 - r() * 8); g.stroke();
    }
    g.strokeStyle = '#d8e0a0'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 80); g.stroke();
    oval(128, 62, 70, 52, '#c88820'); oval(128, 62, 59, 43, '#ffd050'); oval(128, 64, 46, 34, '#18a89c'); oval(128, 70, 31, 24, '#1c2890'); oval(128, 74, 17, 13, '#101048');
    oval(112, 52, 11, 8, 'rgba(255,255,255,.92)'); oval(142, 82, 4, 3, 'rgba(255,255,255,.7)');
  });
  return t;
});
// 重なる羽の絵。上(首もと)は青、下(腰)へ緑と金に移る
const scaleTex = once(() => canvasTex(256, (g, s) => {
  const r = rng(61), tones = ['#1c3ca8', '#1860c0', '#1088b0', '#189c78', '#7c9c38', '#c09838'];
  g.fillStyle = '#122868'; g.fillRect(0, 0, s, s);
  for (let row = 0; row < 15; row++) for (let i = -1; i < 17; i++) {
    const x = i * 17 + (row % 2) * 8.5 + r() * 3, y = row * 18 - 6, k = Math.min(5, Math.max(0, Math.floor(row / 2.6 + r() * 1.4 - 0.5)));
    g.fillStyle = 'rgba(4,8,30,.55)'; g.beginPath(); g.ellipse(x, y + 9, 10.5, 16, 0, 0, TAU); g.fill();
    g.fillStyle = tones[k]; g.beginPath(); g.ellipse(x, y + 5, 9.5, 15, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,240,230,.55)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y + 11, 7.5, 0.25, Math.PI - 0.25); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 18); g.stroke();
  }
}));
// 翼。茶と生成りの横縞の羽を重ねる
const wingTex = once(() => canvasTex(256, (g, s) => {
  g.fillStyle = '#5c3c28'; g.fillRect(0, 0, s, s);
  for (let row = 0; row < 9; row++) for (let i = -1; i < 9; i++) {
    const x = i * 34 + (row % 2) * 17, y = row * 30 - 10;
    g.fillStyle = 'rgba(20,10,8,.6)'; g.beginPath(); g.ellipse(x, y + 18, 19, 28, 0, 0, TAU); g.fill();
    g.fillStyle = row < 3 ? '#1c6c78' : '#d8b884'; g.beginPath(); g.ellipse(x, y + 12, 17, 26, 0, 0, TAU); g.fill();
    g.strokeStyle = row < 3 ? 'rgba(180,240,200,.6)' : 'rgba(80,48,28,.85)'; g.lineWidth = 4; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x - 14, y + 4 + k * 9); g.quadraticCurveTo(x, y + 9 + k * 9, x + 14, y + 4 + k * 9); g.stroke(); }
  }
}));
function peacock() {
  const g = new THREE.Group(), blue = std({ color: '#1c5cc0', roughness: 0.4, metalness: 0.3 }), tail = new THREE.Group();
  const plume = std({ map: scaleTex(), roughness: 0.38, metalness: 0.25, emissive: lin('#181818'), emissiveMap: scaleTex() });
  const barred = std({ map: wingTex(), roughness: 0.55 });
  const shields = [[], [], [], []];
  for (let row = 0; row < 6; row++) for (let i = 0; i < 11; i++) {
    const lat = 0.62 - row * 0.24, lon = (i + (row % 2) * 0.5) / 11 * TAU;
    const n = V3(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)), p = V3(n.x * 0.34, 0.55 + n.y * 0.289, n.z * 0.425);
    const out = V3(n.x / 0.34, n.y / 0.289, n.z / 0.425).normalize(), down = V3(0, -1, 0).addScaledVector(out, out.y).normalize();
    const leaf = new THREE.CircleGeometry(1, 5, -Math.PI / 2).scale(0.052, 0.085, 1);
    leaf.applyMatrix4(new THREE.Matrix4().makeBasis(V3().crossVectors(down.clone().negate(), out), down.clone().negate(), out).setPosition(p.addScaledVector(out, 0.012).addScaledVector(down, 0.02)));
    shields[Math.min(3, Math.max(0, row - 1 + (i % 3 === 0)))].push(leaf);
  }
  shields.forEach((list, k) => g.add(mesh(mergeGeometries(list), std({ color: ['#2450c8', '#1488b8', '#18a078', '#a89c30'][k], roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide, emissive: lin(['#081440', '#04283c', '#04301c', '#302808'][k]) }))));
  for (const s of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.27, 10, 8).scale(0.32, 0.72, 1.3), barred, s * 0.29, 0.57, -0.08); w.rotation.set(0.28, s * 0.12, 0); g.add(w); }
  for (let i = 0; i < 3; i++) { const q = mesh(new THREE.ConeGeometry(0.014, 0.2, 4), blue, (i - 1) * 0.07, 1.42, 0.31); q.rotation.z = (1 - i) * 0.35; g.add(q, mesh(new THREE.OctahedronGeometry(0.035, 0), std({ color: '#40e0c0', emissive: lin('#106050') }), (i - 1) * 0.105, 1.53, 0.31)); }
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4).scale(0.5, 0.75, 1), std({ color: '#f4f4ec' }), s * 0.11, 1.27, 0.39), mesh(new THREE.SphereGeometry(0.024, 6, 4), std({ color: '#101018', roughness: 0.2 }), s * 0.135, 1.275, 0.41));
  g.add(mesh(new THREE.SphereGeometry(0.34, 14, 12).scale(1, 0.85, 1.25), plume, 0, 0.55, 0), mesh(new THREE.CylinderGeometry(0.07, 0.15, 0.6, 10), plume, 0, 0.95, 0.3), mesh(new THREE.SphereGeometry(0.13, 10, 8), blue, 0, 1.25, 0.34), mesh(new THREE.ConeGeometry(0.045, 0.18, 6).rotateX(Math.PI / 2), std({ color: '#e8c060' }), 0, 1.24, 0.52));
  for (const x of [-0.1, 0.1]) g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5), std({ color: '#806048' }), x, 0.2, 0));
  const feathers = [];
  const vane = std({ map: featherTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.35, emissive: lin('#404040'), emissiveMap: featherTex() });
  for (let i = -6; i <= 6; i++) {
    const a = i / 6 * 1.45, f = new THREE.Group();
    f.add(mesh(new THREE.PlaneGeometry(0.34, 1.3), vane, 0, 0.64, Math.abs(i) * -0.008, false));
    f.userData.a = a; tail.add(f); feathers.push(f);
  }
  tail.position.set(0, 0.6, -0.3); g.add(tail);
  return { g, tail, feathers };
}
function duck() {
  const g = new THREE.Group(), y = std({ color: '#ffd020', roughness: 0.25 });
  g.add(mesh(new THREE.SphereGeometry(0.28, 14, 10).scale(1, 0.7, 1.25), y, 0, 0.16, 0), mesh(new THREE.SphereGeometry(0.18, 14, 10), y, 0, 0.42, 0.18), mesh(new THREE.ConeGeometry(0.08, 0.14, 8).rotateX(Math.PI / 2).scale(1.3, 0.6, 1), std({ color: '#ff7820' }), 0, 0.4, 0.38));
  for (const s of [-0.08, 0.08]) g.add(mesh(new THREE.SphereGeometry(0.028, 6, 4), std({ color: '#101010' }), s, 0.48, 0.32));
  return g;
}

// ---- 獅子。岩から彫り出した前足と、岩山に重なる金の線の顔 ----
function paw(seed) {
  const g = new THREE.Group(), r = rng(seed), c = new THREE.Color(), parts = [];
  // 同じ岩から彫ったように、世界の高さで層と苔を塗る
  const carve = (geo, tint = 1) => {
    if (geo.index) geo = geo.toNonIndexed();
    const p = geo.attributes.position, n = geo.attributes.normal, col = [];
    for (let i = 0; i < p.count; i++) { paintRock(c, Math.atan2(p.getZ(i), p.getX(i)), p.getY(i) * 1.4 + 2, 0.55, seed, n.getY(i) > 0.96 && noise(p.getX(i) * 1.5, seed, p.getZ(i) * 1.5) > 0.52); c.multiplyScalar(tint); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); parts.push(geo);
  };
  const ball = (rx, ry, rz) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz);
  // 台座の岩と、首へ立ち上がる脚
  const slab = rockShape(2.5, 2.9, -1.1, -0.05, seed, 32, 3).g; carve(slab.translate(0, 0, -0.4), 0.82);
  const leg = rockShape(1.45, 1.55, 0, 3.2, seed + 1, 32, 8).g, lp = leg.attributes.position;
  for (let i = 0; i < lp.count; i++) { const y = lp.getY(i); lp.setZ(i, lp.getZ(i) - y * 0.42); }
  leg.computeVertexNormals(); carve(leg.translate(0, 0, -1.4), 1.02);
  carve(at(ball(2.05, 1.2, 2.0), 0, 0.75, -0.8), 1.08);
  const claws = [];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.04, z = 1.05 - Math.abs(i - 1.5) * 0.3;
    // 指は三つの節に彫る
    carve(at(ball(0.5, 0.62, 0.8), x, 0.6, z - 0.2), 1.1); carve(at(ball(0.47, 0.6, 0.55), x, 0.62, z + 0.5), 1.18); carve(at(ball(0.42, 0.45, 0.48), x, 0.46, z + 1.05), 1.12);
    const claw = new THREE.ConeGeometry(0.24, 1.15, 10, 8), q = claw.attributes.position;
    for (let j = 0; j < q.count; j++) { const k = q.getY(j) / 1.15 + 0.5; q.setZ(j, q.getZ(j) - k * k * 0.55); }
    claw.computeVertexNormals(); claws.push(claw.rotateX(Math.PI * 0.5).translate(x, 0.42, z + 1.85));
  }
  g.add(mesh(mergeGeometries(parts.map((q) => { q.deleteAttribute('uv'); return q; })), rockMat()), joined(claws, std({ color: '#f4e4c4', roughness: 0.45 })));
  const tufts = [];
  for (let i = 0; i < 16; i++) tufts.push({ p: [(r() < 0.5 ? -1 : 1) * (2 + r() * 0.3), r() * 0.2, (r() - 0.5) * 4.6 - 0.6], s: [0.42, 0.34, 0.42], e: [0, r() * 6, 0], c: ['#5c7c34', '#86a044'][i % 2] });
  g.add(many(bushy(seed), leafMat(), tufts, false));
  return g;
}
// 失われた顔。細い金の線と光の粒が順に走り、たてがみは夕雲の筋へ流れる
function face() {
  const g = new THREE.Group(), r = rng(307), layers = [];
  const add = (obj, peak, order, delay, seq = 0) => { obj.material.depthTest = false; obj.renderOrder = order; obj.frustumCulled = false; fx(obj); g.add(obj); layers.push({ o: obj, peak, delay, seq }); };
  const lines = [], fine = [], halos = [], dots = [], dcol = [], c = new THREE.Color();
  const dot = (x, y, col, jit = 0.07) => { dots.push(x + (r() - 0.5) * jit, y + (r() - 0.5) * jit, 0.03); c.set(col); dcol.push(c.r, c.g, c.b); };
  const line = (pts, thin = 0.028, col = '#ffd060') => {
    const rad = thin * 1.1;
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V3(x, y, 0))), len = curve.getLength();
    (thin < 0.02 ? fine : lines).push(new THREE.TubeGeometry(curve, pts.length * (thin < 0.02 ? 4 : 7), rad, thin < 0.02 ? 3 : 4, false));
    if (thin >= 0.02) halos.push(new THREE.TubeGeometry(curve, pts.length * 6, rad * 3, 4, false));
    for (let i = 0; i < len * 9; i++) { const q = curve.getPoint(r()); dot(q.x, q.y, col, 0.2); }
  };
  const both = (pts, rad, col) => { line(pts, rad, col); line(pts.map(([x, y]) => [-x, y]), rad, col); };
  // 眉、伏し目がちの目、太い鼻筋、口もと、丸い耳、あご。太い線は顔の要だけ
  both([[0.4, 3.2], [1.2, 3.6], [2.15, 3.52], [2.75, 3.05]], 0.05);
  both([[0.68, 2.62], [1.15, 2.95], [1.8, 2.98], [2.34, 2.7]], 0.055, '#fff4c0');
  both([[0.68, 2.62], [1.2, 2.36], [1.85, 2.38], [2.34, 2.7]], 0.028, '#fff4c0');
  both([[1.48, 2.9], [1.72, 2.66], [1.48, 2.42], [1.24, 2.66], [1.48, 2.9]], 0.032, '#fff4c0');
  both([[0.42, 3.15], [0.4, 2.2], [0.72, 1.62]], 0.032);
  line([[-1.0, 1.55], [0, 1.78], [1.0, 1.55]], 0.052);
  both([[1.0, 1.55], [0.52, 1.05], [0, 0.88]], 0.052);
  both([[0, 0.88], [0.18, 0.55], [0.95, 0.3], [1.9, 0.48], [2.45, 1.15]], 0.038);
  both([[2.2, 3.95], [3.0, 2.6], [2.85, 1.0], [3.0, -1.2], [2.3, -2.8], [1.2, -3.5], [0, -3.65]], 0.03);
  both([[2.2, 3.95], [2.8, 4.55], [2.45, 5.1], [1.75, 4.95], [1.45, 4.45], [0.7, 4.62], [0, 4.55]], 0.034);
  both([[2.5, 4.3], [2.3, 4.75], [1.95, 4.6]], 0.014);
  line([[-0.55, 4.15], [0, 3.6], [0.55, 4.15]], 0.016);
  for (const k of [0, 1, 2]) both([[0.7, 1.25 - k * 0.2], [1.9, 1.3 - k * 0.34], [3.3, 1.0 - k * 0.55]], 0.008);
  both([[0.3, -3.62], [0.55, -4.5], [1.0, -3.9], [1.2, -3.5]], 0.014);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(14, 15), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#1c0828', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  veil.position.set(0, 0.6, -0.1); add(veil, 0.9, 23, 0);
  // 顔を囲むたてがみの房
  for (let i = 0; i <= 16; i++) {
    const a = -0.95 + i / 16 * (Math.PI + 1.9), da = 0.11, p = (aa, R) => [Math.cos(aa) * R * 1.02, 0.55 + Math.sin(aa) * R];
    line([p(a - da, 4.05), p(a - da * 0.3, 4.8), p(a + da * 1.1, 5.5 + (i % 2) * 0.6), p(a + da * 0.7, 4.7), p(a + da, 4.05)], 0.024, '#ffa040');
    line([p(a + da * 0.5, 3.75), p(a + da * 1.6, 4.35), p(a + da * 2.2, 4.75 + (i % 2) * 0.3)], 0.01, '#ffc868');
  }
  const mouth = new THREE.Shape(); mouth.moveTo(-2.6, 0.5); mouth.splineThru([[-1.2, 0.3], [0, 0.85], [1.2, 0.3], [2.6, 0.5], [2.8, -1.2], [2.0, -2.9], [0, -3.55], [-2.0, -2.9], [-2.8, -1.2], [-2.6, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(mouth, 8), light('#30080c', 0)); dark.material.blending = THREE.NormalBlending; dark.material.side = THREE.DoubleSide;
  add(dark, 0.4, 24, 0.3); dark.material.depthTest = true;
  add(new THREE.Mesh(mergeGeometries(halos), light('#ff8c20', 0)), 0.09, 30, 0.1, 1);
  add(new THREE.Mesh(mergeGeometries(lines), light('#ffe490', 0)), 1, 31, 0, 1);
  add(new THREE.Mesh(mergeGeometries(fine), light('#ffb060', 0)), 0.75, 31, 0.2, 1);
  const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3)); pts.setAttribute('color', new THREE.Float32BufferAttribute(dcol, 3));
  const spark = (size) => new THREE.PointsMaterial({ map: TEX.glow(), size, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending });
  add(new THREE.Points(pts, spark(0.28)), 0.8, 32, 0.15, 1);
  // たてがみ。先へ行くほど広がって薄れる帯
  const pos = [], col = [], warm = ['#ff9838', '#ff6c58', '#ffc060', '#d870a0'].map((v) => new THREE.Color(v)), far = [], fcol = [];
  for (let i = 0; i < 46; i++) {
    const a = -0.55 + (i + r() * 0.6) / 46 * (Math.PI + 1.1), ca = Math.cos(a), sa = Math.sin(a), side = ca < 0 ? -1 : 1;
    const R0 = 3.2 + r() * 0.7, L = 2 + r() * 3 + (i % 5 === 0 ? 3 : 0), wide = 0.05 + r() * 0.16, tone = warm[i % 4];
    const P = (t) => [ca * (R0 + L * t) + side * t * t * L * 0.45, 0.7 + sa * (R0 + L * t) * 0.92 - t * t * L * 0.16 + Math.sin(t * 5 + i) * 0.22 * t];
    let prev = null;
    for (let j = 0; j <= 12; j++) {
      const t = j / 12, p = P(t), q = P(t + 0.02), nx = p[1] - q[1], ny = q[0] - p[0], n = Math.hypot(nx, ny) || 1, w = wide * Math.sin(Math.PI * (0.15 + 0.85 * t)), k = (1 - t) * (0.4 + 0.6 * Math.min(1, t * 5));
      const cur = [[p[0] + nx / n * w, p[1] + ny / n * w], [p[0] - nx / n * w, p[1] - ny / n * w]];
      if (prev) for (const [v, f] of [[prev[0], prev[2]], [cur[0], k], [prev[1], prev[2]], [prev[1], prev[2]], [cur[0], k], [cur[1], k]]) { pos.push(v[0], v[1], -0.05); col.push(tone.r * f, tone.g * f, tone.b * f); }
      prev = [cur[0], cur[1], k];
      if (r() < 0.7) { far.push(p[0] + (r() - 0.5) * (0.4 + t * 1.4), p[1] + (r() - 0.5) * (0.4 + t * 1.4), 0); fcol.push(1, 0.62 + 0.3 * (1 - t), 0.4); }
    }
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mm = light('#ffffff', 0); mm.vertexColors = true; add(new THREE.Mesh(mg, mm), 0.5, 26, 0.3, 1);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(far, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 3));
  add(new THREE.Points(fg, spark(0.22)), 0.7, 27, 0.4);
  // 瞳の灯
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), Object.assign(light('#ffd850', 0), { map: TEX.glow() })); e.position.set(s * 1.43, 2.66, 0.02); add(e, 0.8, 33, 0.6); }
  const set = (lit, t) => {
    g.visible = lit > 0.01;
    for (const q of layers) {
      const k = clamp(lit * 1.7 - q.delay);
      if (q.seq) { const n = (q.o.geometry.index || q.o.geometry.attributes.position).count; q.o.geometry.setDrawRange(0, Math.floor(n * k / 3) * 3); }
      q.o.material.opacity = q.peak * (q.seq ? 1 : smooth(k * 1.3)) * (0.86 + 0.14 * Math.sin(t * 2 + q.delay * 9));
    }
  };
  return { g, set };
}

function build(kit) {
  const { group, anim, lv } = kit, r = rng(71), add = (...o) => group.add(...o);
  const floor = [...lv.cells.values()].map((c) => [c.x + 0.5, Math.max(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let n = 0; n < s.pts.length; n += 2) floor.push(s.pts[n]);
  // 道の手前を隠さない高さ
  const maxTop = (x, z, rad) => {
    let top = 99;
    for (const [cx, h, cz] of floor) {
      const d = (x - cx + z - cz) * 0.7071, across = Math.abs(x - cx - (z - cz)) * 0.7071;
      if (across < rad + 0.7 && d > -rad - 0.3) top = Math.min(top, h + Math.max(0, d - rad) * 0.69 - 0.3);
    }
    return top;
  };
  const near = (x, z, rad) => floor.some(([cx, , cz]) => Math.abs(cx - x) < rad + 0.5 && Math.abs(cz - z) < rad + 0.5);
  const brickMat = std({ color: '#b4644c', map: TEX.station() }), stoneMat = std({ color: '#d8ccb8', map: TEX.parlor() });
  const block = (w, h, d, x, y, z, m = brickMat) => add(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));

  // ---- 密林の海 ----
  // 谷を曲がって流れる川。river() は川の中心からのずれ
  const river = (x, z) => x + z + 14 * Math.sin((x - z) * 0.045) + 5 * Math.sin((x - z) * 0.13) + 146;
  const soil = std({ map: TEX.jungle() });
  soil.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { rk: { value: rockSkin() }, water: { value: riverU } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP; uniform sampler2D rk; uniform vec3 water; float wK = 0.;').replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vGP.xz; float big = texture2D(rk, p / 71.).r, mid = texture2D(rk, p / 27. + .3).r;
        diffuseColor.rgb *= .25 + 1.5 * big;
        diffuseColor.rgb *= mix(vec3(1.), vec3(1.7, 1.25, .55), smoothstep(.52, .7, mid));
        float f = p.x + p.y + 14. * sin((p.x - p.y) * .045) + 5. * sin((p.x - p.y) * .13) + 146.;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.004, .01, .012), smoothstep(17., 8., abs(f)));
        wK = smoothstep(7., 5., abs(f + 3. * (mid - .5)));
        diffuseColor.rgb *= 1. - wK * .9;
      }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += water * wK * (.55 + .45 * texture2D(rk, vGP.xz / vec2(9., 3.)).r);');
  };
  const inner = soil.onBeforeCompile;
  soil.onBeforeCompile = (sh) => {
    inner(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
      {
        float ff = smoothstep(fogNear, fogFar, vFogDepth);
        vec2 p = vGP.xz; float a = texture2D(rk, p / 9.).r, b = texture2D(rk, p / 3.7 + .5).a, lake = smoothstep(.56, .6, texture2D(rk, p / 97. + .13).r);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, ff * .7);
        gl_FragColor.rgb *= 1. + ((a - .5) * 1.3 + (b - .5) * .7) * ff * (1. - lake);
        float ripple = smoothstep(.5, .75, texture2D(rk, p / vec2(13., 2.6)).r);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * (.62 + .75 * ripple), lake * ff * .85);
      }
      #endif`);
  };
  soil.customProgramCacheKey = () => 'shishi-soil';
  add(mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), soil, -10, GROUND, -15, false));
  const r2 = rng(333), crowns = [], distant = [], palms = [], trunks = [], boughs = [];
  const greens = ['#4c7c34', '#64983c', '#38683a', '#82ac42', '#487850', '#6c9c38'];
  const canopy = ['#3c6c2c', '#5c8c34', '#27523a', '#8aa63c', '#3c6c4c', '#4c7c28', '#1f4430', '#a0a444'], far_ = new THREE.Color('#587c78'), leafy = new THREE.Color();
  const flatDist = (x, z) => floor.reduce((m, [cx, , cz]) => Math.min(m, Math.abs(cx - x) + Math.abs(cz - z)), 999);
  for (let i = 0; i < 2300; i++) {
    const x = -110 + r() * 170, z = -130 + r() * 195;
    if ((x > 6 && x < 47 && z > 6 && z < 45) || (Math.abs(x + 67) < 23 && Math.abs(z + 100) < 23)) continue;
    if (Math.abs(river(x, z)) < 11) continue;
    const lump = noise(x * 0.13, 3, z * 0.13), s = (0.55 + r() * r() * 2.1) * (0.55 + lump * 0.95), y = GROUND + 0.1 + r() * 0.8 + lump * lump * 2.2, near_ = x > -45 && z > -75 && flatDist(x, z) < 24;
    if (y + s > maxTop(x, z, s)) continue;
    const d = flatDist(x, z);
    leafy.set(i % 89 === 0 ? '#a8803c' : i % 131 === 0 ? '#a8747c' : canopy[Math.floor(noise(x * 0.3, 9, z * 0.3) * 5 + r() * 3) % 8]).lerp(far_, smooth((d - 14) / 40) * 0.75);
    const tree = { p: [x, y, z], s: [s, s * (0.55 + r() * 0.6), s], e: [(r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3], c: '#' + leafy.getHexString() };
    const odd = r2(), big = odd < 0.1 && y + s * 1.7 < maxTop(x, z, s * 1.7), k_ = big ? 1.7 : odd > 0.66 ? 0.55 : 0.85 + r2() * 0.3;
    leafy.multiplyScalar(0.55 + r2() * 0.65);
    tree.s = tree.s.map((v) => v * k_); tree.c = '#' + leafy.getHexString();
    (near_ && i % 3 === 0 ? crowns : distant).push(tree);
    // 大木は幹を立てて、房を重ねる
    if (near_ && i % 19 === 0) {
      const h = 2.4 + r() * 3.6;
      if (y + h + 2 < maxTop(x, z, 2)) {
        trunks.push({ p: [x, y + h / 2 - 0.4, z], s: [0.16, h / 2 + 0.4, 0.16], e: [0, 0, (r() - 0.5) * 0.16], c: '#8c7058' });
        const c = canopy[(i + 3) % 8];
        for (const [dx, dy, dz, k] of [[0, 0.5, 0, 1.25], [1, 0, 0.2, 0.85], [-0.8, 0.1, -0.6, 0.8], [-0.2, -0.25, 0.9, 0.7], [0.2, 0.95, -0.2, 0.7]]) boughs.push({ p: [x + dx, y + h + dy, z + dz], s: [k * 1.15, k * 0.6, k * 1.15], e: [0, r() * 6, 0], c });
      }
    }
    if (near_ && i % 13 === 0) { const h = 0.8 + r() * 0.6; if (y + 3.6 * h < maxTop(x, z, 1.8)) palms.push({ p: [x + 0.6, y - 0.2, z], s: h, e: [0, r() * 6, 0], c: ['#8cb440', '#a8c050', '#6c9c3c'][i % 3] }); }
  }
  // 下ばえと細い幹、冠の落とす影
  const under = [], shade = [], stems = [], far2 = [];
  for (let i = 0; i < 1400; i++) {
    const x = -48 + r() * 108, z = -75 + r() * 140, s = 0.35 + r() * 0.5;
    if ((x > 6 && x < 47 && z > 6 && z < 45) || flatDist(x, z) > 30 || GROUND + 0.8 + s > maxTop(x, z, s)) continue;
    under.push({ p: [x, GROUND + 0.15 + r() * 0.3, z], s: [s, s * 0.5, s], e: [0, r() * 6, 0], c: ['#2c5434', '#3c6430', '#24483c'][i % 3] });
  }
  crowns.concat(distant).forEach((q, i) => {
    const [x, y, z] = q.p, k = q.s[0];
    if (flatDist(x, z) > 34) return;
    shade.push({ p: [x + k * 0.55, GROUND + 0.06 + (i % 7) * 0.004, z + k * 0.2], s: [k * 1.7, 1, k * 1.5], e: [0, 0.6, 0] });
    if (i % 3 === 0 && y > GROUND + 0.7) stems.push({ p: [x, (y + GROUND) / 2, z], s: [0.07 + k * 0.03, (y - GROUND) / 2, 0.07 + k * 0.03], e: [0, i, 0], c: '#a08468' });
  });
  // 川の向こうまで続く遠い樹冠。遠いほど淡く小さく見せる
  const pale = new THREE.Color('#8c7c88');
  for (let i = 0; i < 1100; i++) {
    const x = -190 + r() * 215, z = -200 + r() * 215, d = Math.hypot(x + 20, z + 45);
    if ((x > -110 && z > -130) || d > 185 || x + z > -20 || Math.abs(river(x, z)) < 11 || (Math.abs(x + 67) < 23 && Math.abs(z + 100) < 23)) continue;
    const s = 1.6 + r() * r() * 3;
    leafy.set(canopy[Math.floor(noise(x * 0.1, 9, z * 0.1) * 6 + r() * 2) % 8]).lerp(pale, smooth((d - 60) / 110));
    far2.push({ p: [x, GROUND + 0.3, z], s: [s, s * 0.6, s], e: [0, r() * 6, 0], c: '#' + leafy.getHexString() });
  }
  const farLeaf = thinFog(std({ vertexColors: true, side: THREE.DoubleSide, map: leafTex(), alphaTest: 0.42 }), 0.68, 'shishi-farleaf');
  add(many(clump(8, 85, 0.45), farLeaf, far2, false), many(clump(6, 86, 0.4), leafMat(), under, false),
    many(new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#020c0c', transparent: true, opacity: 0.75, depthWrite: false }), shade.map((q) => q), false),
    many(new THREE.CylinderGeometry(0.7, 1, 2, 3, 1, true), std({}), stems, false));
  // 手前の冠は細かい葉の束を重ねる
  const crown = mergeGeometries([clump(18, 81, 0.25), clump(8, 82, 0.24).scale(0.66, 0.66, 0.66).translate(0.55, 0.4, 0.1), clump(8, 84, 0.22).scale(0.55, 0.55, 0.55).translate(-0.6, 0.22, 0.45), dark(new THREE.IcosahedronGeometry(0.55, 0).scale(1, 0.6, 1).toNonIndexed())]);
  add(many(crown, leafMat(), crowns.concat(boughs), false), many(clump(8, 83, 0.45), leafMat(), distant, false),
    many(new THREE.CylinderGeometry(0.7, 1, 2, 6), std({}), trunks, false), many(palmGeo(), leafMat(), palms, false));
  // 遠い森にかかる霞の帯
  for (let i = 0; i < 70; i++) {
    const x = -120 + r() * 150, z = -140 + r() * 150; if (flatDist(x, z) < 26 || (Math.abs(x + 67) < 24 && Math.abs(z + 100) < 24)) continue;
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(22 + r() * 26, 7 + r() * 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#e8c4c4', transparent: true, opacity: 0.2, depthWrite: false, fog: false })));
    m.position.set(x, GROUND + 2.6 + r(), z); m.rotation.y = Math.PI / 4; add(m);
  }

  // 地平の山なみ。三段に重ね、裾をもやに沈める
  [[76, 0.5, 11, 1], [89, 3, 13.5, 4], [103, 10, 18.5, 2]].forEach(([R, low_, high, seed], k) => {
    const pos = [], uv = [], n = 220, at_ = (i) => { const a = (115 + i / n * 225) * Math.PI / 180; return [-22 + Math.cos(a) * R, -48 + Math.sin(a) * R, GROUND + low_ + (high - low_) * clamp((noise(i * 0.066, seed, 0) - 0.3) * 2.2) ** 1.5 * (0.62 + 0.38 * (1 - Math.abs(noise(i * 0.17, seed, 5) * 2 - 1))) + noise(i * 0.29, seed, 3) * 1.5 + noise(i * 0.9, seed, 7) * 0.7, i / n * R * 3.93 / [130, 160, 180][k] + seed * 0.37]; };
    for (let i = 0; i < n; i++) {
      const [x0, z0, y0, u0] = at_(i), [x1, z1, y1, u1] = at_(i + 1), b = GROUND - 1;
      pos.push(x0, b, z0, x1, b, z1, x1, y1, z1, x0, b, z0, x1, y1, z1, x0, y0, z0);
      uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = ridgeMat(); add(new THREE.Mesh(g, m)); m.uniforms.fade.value = [0.6, 0.78, 0.82][k]; m.uniforms.amp.value = [1.1, 0.75, 0.5][k]; ridgeM[k] = m.uniforms;
  });
  for (let i = 0; i < 26; i++) {
    const a = (125 + r() * 200) * Math.PI / 180, R = 70 + r() * 30;
    const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(40 + r() * 40, 9 + r() * 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#f0b0a0', transparent: true, opacity: 0.15, depthWrite: false, fog: false })));
    m.position.set(-22 + Math.cos(a) * R, GROUND + 3 + r() * 2, -48 + Math.sin(a) * R); m.rotation.y = -a - Math.PI / 2; add(m);
  }

  // ---- 頂から見下ろす遠い水の庭。四つ割りの池と参道 ----
  const flat = (color, o = 1) => new THREE.MeshBasicMaterial({ color, fog: false, transparent: o < 1, opacity: o });
  const slabs = (list, color) => add(mesh(mergeGeometries(list.map(([x, z, w, d, y = 0]) => new THREE.BoxGeometry(w * 1.5, 0.5, d * 1.5).translate(-67 + x * 1.5, GROUND + 2.4 + y, -100 + z * 1.5))), flat(color), 0, 0, 0, false));
  const lawns = [], banks = [], pools = [], trees = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    lawns.push([sx * 7, sz * 7, 11, 11]);
    for (const [x, z, w, d] of [[4.6, 4.6, 5.4, 5.4], [10.2, 4.6, 3.6, 5.4], [4.6, 10.2, 5.4, 3.6], [10.2, 10.2, 3.6, 3.6]]) { banks.push([sx * x, sz * z, w, d, 0.15]); pools.push([sx * x, sz * z, w - 0.9, d - 0.9, 0.22]); }
    for (let i = 0; i < 5; i++) trees.push({ p: [-67 + sx * (13 - i * 2.6) * 1.5, GROUND + 3.2, -100 + sz * 19.8], s: 1.2, c: '#2c5830' });
  }
  slabs(lawns, '#7c8c48'); slabs(banks, '#f0b888'); slabs(pools, '#78d8e0'); slabs([[0, 0, 1.6, 30, 0.2], [0, 0, 30, 1.6, 0.2], [0, 0, 4, 4, 0.5]], '#ffd8a8');
  add(many(rock(82, 0), std({ flatShading: true }), trees, false));

  // ---- 水の庭。道を軸に左右対称の池、煉瓦の縁、噴水 ----
  const earth = std({ color: '#8c9c54', map: TEX.garden() });
  add(mesh(new THREE.BoxGeometry(40, 0.6, 36), earth, 25.5, -1.2, 26, false));
  block(40.6, 1.4, 36.6, 25.5, -2.2, 26);
  const water = std({ map: TEX.pond(), roughness: 0.06, metalness: 0.2, emissive: '#ffffff', emissiveMap: TEX.pond(), emissiveIntensity: 0.12 });
  const jets = [], lilies = [], shades = [], blooms = [], shrubs = [], pots = [], tussock = [];
  const rims = [], copings = [], slab_ = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const pool = (x, z, w, d) => {
    add(mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), water, x, -0.62, z, false));
    for (const [bw, bd, dx, dz] of [[w + 0.7, 0.35, 0, d / 2 + 0.17], [w + 0.7, 0.35, 0, -d / 2 - 0.17], [0.35, d, w / 2 + 0.17, 0], [0.35, d, -w / 2 - 0.17, 0]]) { rims.push(slab_(bw, 0.45, bd, x + dx, -0.7, z + dz)); copings.push(slab_(bw + 0.08, 0.1, bd + 0.08, x + dx, -0.45, z + dz)); }
    for (let i = 0; i < w * d / 5; i++) { const lx = x + (r() - 0.5) * (w - 0.8), lz = z + (r() - 0.5) * (d - 0.8); const q = 0.26 + r() * 0.24, turn = r() * 6, c = ['#4c8c38', '#70a840', '#88b448'][i % 3]; shades.push({ p: [lx - 0.1, -0.615, lz + 0.06], s: [q * 1.08, 1, q * 1.08], e: [0, turn, 0] }); lilies.push({ p: [lx, -0.575, lz], s: [q, q, q], e: [0, turn, 0], c }); if (r() < 0.35) blooms.push({ p: [lx, -0.46, lz], s: 0.13, c: ['#ffb0c8', '#fff0f4', '#f088a8'][i % 3] }); }
  };
  // 縦の道 x=22.5 を軸にした対の池
  for (const dx of [6.6, 13.2]) for (const s of [-1, 1]) { pool(22.5 + s * dx, 18, 4.4, 5); pool(22.5 + s * dx, 25.6, 4.4, 7); }
  for (const s of [-1, 1]) { pool(22.5 + s * 7, 40, 8, 5); jets.push([22.5 + s * 9.9, 21.8], [22.5 + s * 3.9, 25.6]); }
  add(many(lilyPad(), std({ roughness: 0.3, side: THREE.DoubleSide }), lilies, false), many(new THREE.CircleGeometry(1, 10, 0.5, TAU - 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0c241c', transparent: true, opacity: 0.5, depthWrite: false }), shades, false), many(new THREE.ConeGeometry(1, 1.4, 7).rotateX(Math.PI), std({ emissive: lin('#401820') }), blooms, false));
  for (let x = 7; x <= 44; x += 2.6) for (const z of [9.6, 44]) if (!near(x, z, 1) && maxTop(x, z, 0.7) > 0.4) { shrubs.push({ p: [x, -0.5, z], s: [0.6, 0.75, 0.6], e: [0, r() * 6, 0], c: greens[Math.floor(r() * 6)] }); }
  for (let z = 12; z <= 42; z += 2.6) for (const x of [6.6, 44.4]) if (maxTop(x, z, 0.7) > 0.4) shrubs.push({ p: [x, -0.5, z], s: [0.6, 0.75, 0.6], e: [0, r() * 6, 0], c: greens[Math.floor(r() * 6)] });
  for (const [x, z] of [[20, 29.4], [25, 29.4], [20, 36.4], [28, 36.4], [36, 36.4], [28, 29.8], [33.5, 29.8], [41, 29], [19.2, 24], [25.8, 24], [19.4, 7.8], [26.8, 15]]) {
    if (near(x, z, 0.1)) continue;
    pots.push(at(new THREE.CylinderGeometry(0.34, 0.22, 0.5, 10), x, -0.6, z)); shrubs.push({ p: [x, -0.15, z], s: [0.34, 0.34, 0.34], c: '#5c9c38' });
    for (let i = 0; i < 4; i++) blooms2(x + (r() - 0.5) * 0.4, 0.18 + r() * 0.1, z + (r() - 0.5) * 0.4);
  }
  function blooms2(x, y, z) { shrubs.push({ p: [x, y, z], s: 0.09, c: ['#ffd060', '#ff8890', '#fff4e0'][Math.floor(r() * 3)] }); }
  // 芝の草の株。池の縁と植え込みの足もとに寄せる
  for (let i = 0; i < 900 && tussock.length < 190; i++) {
    const x = 7 + r() * 37, z = 9 + r() * 35;
    if (near(x, z, 0.2) || noise(x * 0.5, 1, z * 0.5) < 0.52) continue;
    if (rims.some((q) => { const b = q.boundingBox || (q.computeBoundingBox(), q.boundingBox); return x > b.min.x - 0.2 && x < b.max.x + 0.2 && z > b.min.z - 0.2 && z < b.max.z + 0.2; })) continue;
    if ([-13.2, -6.6, 6.6, 13.2].some((dx) => Math.abs(x - 22.5 - dx) < 2.4 && ((z > 15.3 && z < 20.7) || (z > 21.9 && z < 29.3))) || (Math.abs(Math.abs(x - 22.5) - 7) < 4.2 && z > 37.3 && z < 42.7)) continue;
    const q = 0.22 + r() * 0.24; tussock.push({ p: [x, -0.82, z], s: [q, q * 0.75, q], e: [0, r() * 6, 0], c: ['#8cb448', '#709c40', '#a8c458', '#5c8c48'][Math.floor(r() * 4)] });
  }
  add(many(clump(14, 89, 0.34), leafMat(), tussock, false));
  add(joined(rims, brickMat), joined(copings, stoneMat), joined(pots, std({ color: '#c87850' })), many(bushy(85), leafMat(), shrubs, false));
  const jetGeo = new THREE.OctahedronGeometry(0.06, 0), drops = [];
  const jet = new THREE.InstancedMesh(jetGeo, fx(std({ color: '#f0ffff', emissive: lin('#60a0b0'), emissiveIntensity: 0.8 })), jets.length * 30), o = new THREE.Object3D();
  jets.forEach(([x, z]) => { add(mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.3, 12), stoneMat, x, -0.55, z)); for (let i = 0; i < 30; i++) drops.push([x, z, i / 30, i * 2.4]); });
  jet.frustumCulled = false; add(jet);
  anim.push((t, w) => {
    // 雨のあとは、水圧が増して高く吹く
    const high = w.checkIndex >= 5 ? 2.8 : 1.3;
    drops.forEach(([x, z, ph, a], i) => { const u = (t * 0.8 + ph) % 1; o.position.set(x + Math.cos(a) * u * 0.7, -0.4 + 4 * u * (1 - u) * high, z + Math.sin(a) * u * 0.7); o.updateMatrix(); jet.setMatrixAt(i, o.matrix); });
    jet.instanceMatrix.needsUpdate = true;
  });
  // 朝霧
  const mists = [];
  for (let i = 0; i < 26; i++) { const p = glow('#fff8ec', 5 + r() * 5, 0.16); p.position.set(6 + r() * 40, 0.1 + r() * 0.8, 6 + r() * 38); add(p); mists.push(p); }
  anim.push((t, w) => mists.forEach((p, i) => { p.visible = w.checkIndex < 3; p.material.opacity = 0.13 + 0.05 * Math.sin(t * 0.4 + i); p.position.x += Math.sin(t * 0.2 + i) * 0.003; }));
  // 水の溝のへり
  for (const z of [31.1, 34.9]) { block(9.8, 0.3, 0.3, 29.5, -0.25, z, stoneMat); }

  // ---- 道の下を支える岩と石積み ----
  const supports = [];
  for (const c of lv.cells.values()) {
    const h = Math.min(...c.h); if (h < 3 || (c.x + c.z * 3) % 7 || h > 20) continue;
    const half = (h - 0.9 - GROUND) / 2.2; supports.push({ p: [c.x + 0.5, h - 0.9 - 1.2 * half, c.z + 0.5], s: [1.5, half, 1.5], e: [0, r() * 6, 0], c: ['#ffffff', '#ece0dc', '#f6ecdc'][supports.length % 3] });
  }
  for (const s of lv.sheets) for (let n = 8; n < s.pts.length; n += 40) { const [x, y, z] = s.pts[n]; const half = (y - 1.5 - GROUND) / 2.2; if (y > 4) supports.push({ p: [x, y - 1.5 - 1.2 * half, z], s: [1.2, half, 1.2], e: [0, r() * 6, 0], c: '#f4e8e0' }); }
  const pillar = rockShape(1, 1, -1, 1, 7, 11, 11, 0, 0.7).g;
  add(many(pillar, rockMat(), supports, false));
  // 縁から垂れるつると苔
  const vines = [], tufts = [];
  for (const wl of lv.walls) {
    const { a, b } = wl, x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, y = Math.min(a[1], b[1]); if (y < 3 || r() > 0.6) continue;
    for (let i = 0; i < 5; i++) if (r() < 0.6) vines.push({ p: [x + (r() - 0.5) * 0.8, y - 0.3 - i * 0.22, z + (r() - 0.5) * 0.8], s: [0.1, 0.16, 0.1], e: [r(), r() * 6, r()], c: greens[(i + 3) % 6] });
    if (r() < 0.35) tufts.push({ p: [x, y - 0.55, z], s: [0.3, 0.24, 0.3], e: [0, r() * 6, 0], c: '#6c8c3c' });
  }
  add(many(new THREE.OctahedronGeometry(1, 0), std({ flatShading: true }), vines, false), many(rock(89, 0), std({ flatShading: true }), tufts, false));

  // ---- 大岩。道の奥にそびえる ----
  massifs.length = 0; stones.length = 0;
  stones.push(massif(-24, -4, 7.5, 15, GROUND, 17.5, 1), massif(-23, -22, 6, 9, GROUND, 14.5, 2), massif(-28, -36, 7, 9, GROUND, 19, 3));
  stones.push(massif(-20.8, -54.5, 6.6, 9.6, GROUND, 20.4, 4), massif(-31, -58, 6, 7, GROUND, 17, 5), massif(-16, -13, 3.6, 5, GROUND, 11.5, 6));
  // 顔の線が重なる頬の岩と、頂の両脇のテラスの岩
  stones.push(massif(-27.2, -43.5, 2.8, 2.8, GROUND, 19.2, 11), massif(-13.6, -46.5, 2.4, 2.4, GROUND, 18.6, 12), massif(-28.6, -51.5, 3.4, 5, GROUND, 20.1, 13), massif(-13, -56, 2.8, 5, GROUND, 19.4, 14));
  // 途中の大岩（すき間の道の両脇）
  for (const [x, z, rx, rz, h, s] of [[10, 6.2, 3, 2.6, 8.4, 7], [2, 5.4, 2.6, 2.4, 9.6, 8], [-4.5, 4.6, 2, 1.8, 7.4, 9]]) stones.push(massif(x, z, rx, rz, GROUND, Math.min(h, maxTop(x, z, rx)), s));
  for (const [x, z, sc] of [[13.6, 14.9, 1], [7, 15, 0.9], [1.5, 15.2, 0.8]]) stones.push(boulder(91 + sc * 7).scale(1.6 * sc, 1.6, 1.2 * sc).translate(x, Math.min(3, maxTop(x, z, 1.4) - 1.2), z));
  // 岩の上の木々
  const bush = [], tall = [], vine = [];
  for (const [cx, cz, rx, rz, y] of [[-24, -4, 6, 13, 17.5], [-23, -22, 5, 8, 14.5], [-28, -36, 6, 8, 19], [-31, -58, 5, 6, 17], [-16, -13, 3, 4, 11.5], [10, 6.2, 2.4, 2, 8.4], [2, 5.4, 2, 1.8, 9.6], [-27.2, -43.5, 2, 2, 19.2], [-13.6, -46.5, 1.8, 1.8, 18.6]]) {
    for (let i = 0; i < rx * 7; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz, s = 0.3 + r() * r() * 1.3, yy = Math.min(y, maxTop(x, z, s)); if (yy > y - 2) bush.push({ p: [x, yy + 0.3 + s * 0.3, z], s: [s, s * 0.7, s], e: [0, r() * 6, 0], c: greens[i % 6] }); }
    for (let i = 0; i < rx / 2; i++) { const x = cx + (r() - 0.5) * rx, z = cz + (r() - 0.5) * rz; if (maxTop(x, z, 1.4) > y + 3) tall.push({ p: [x, y + 0.2, z], s: 0.55 + r() * 0.35, e: [0, r() * 6, 0], c: ['#8cb440', '#6c9c3c'][i % 2] }); }
  }
  add(many(bushy(93), leafMat(), bush, false), many(palmGeo(), leafMat(), tall, false));
  const shelf = [], hang = [];
  for (const m of massifs) {
    for (let y = m.y0 + 2; y < m.y1 - 0.6; y += 0.45) for (let a = -0.9; a < 2.7; a += 0.9 / Math.max(m.rx, 2.5)) {
      const q = ledgeAt(a, y, m.seed, 3.6); if (q.f < 0.72 || q.f > 0.9 || q.k < 0.6) continue;
      if (noise(a * 2.2 + m.seed, y * 0.35, 3) < 0.54 || r() < 0.35) continue;
      const k = m.radius(a, y) + 0.01, x = m.cx + Math.cos(a) * m.rx * k, z = m.cz + Math.sin(a) * m.rz * k, sc = 0.22 + r() * r() * 0.62;
      if (y + sc > maxTop(x, z, sc)) continue;
      shelf.push({ p: [x, y + 0.05, z], s: [sc, sc * 0.55, sc], e: [0, r() * 6, 0], c: greens[Math.floor(r() * 6)] });
      if (r() < 0.45) for (let j = 0; j < 2; j++) hang.push({ p: [x + (r() - 0.5) * 0.4 + Math.cos(a) * 0.1, y - j * 0.35, z + (r() - 0.5) * 0.4 + Math.sin(a) * 0.1], s: [0.2 - j * 0.05, 0.22 - j * 0.04, 0.2], e: [(r() - 0.5) * 0.4, Math.atan2(Math.cos(a), Math.sin(a)) + (r() - 0.5), (r() - 0.5) * 0.8], c: greens[(j + 1) % 6] });
    }
  }
  add(many(clump(9, 87, 0.54), leafMat(), shelf, false), many(sprig(), leafMat(), hang, false));
  add(creepers(vine)); add(many(sprig(), leafMat(), vine, false));

  // ---- 蜂の巣の岩かげ ----
  // 六角の巣房。蜜の濃さは穴ごとに違う
  const cells = canvasTex(256, (c2, size) => {
    const q = rng(29), R = 14, H = R * Math.sqrt(3);
    c2.fillStyle = '#f8cc50'; c2.fillRect(0, 0, size, size);
    for (let i = 0; i * R * 1.5 < size + R; i++) for (let j = 0; j * H < size + H; j++) {
      const x = i * R * 1.5, y = j * H + (i & 1 ? H / 2 : 0), hex = (k) => { c2.beginPath(); for (let n = 0; n < 6; n++) c2.lineTo(x + Math.cos(n * TAU / 6) * k, y + Math.sin(n * TAU / 6) * k); c2.fill(); };
      c2.fillStyle = ['#a85808', '#c87810', '#e09820', '#8c4408'][Math.floor(q() * 4)]; hex(R * 0.8);
      c2.fillStyle = 'rgba(255,230,140,.75)'; c2.beginPath(); c2.ellipse(x - 3, y - 3, 3.5, 2, -0.7, 0, TAU); c2.fill();
    }
  });
  const comb = std({ map: cells, roughness: 0.22, emissive: lin('#382000') });
  const combs = [];
  // 下に垂れる、ふくらんだ半円。下の縁は波打つ
  const lens = (s) => {
    const q = new THREE.SphereGeometry(s, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), a = q.attributes.position, uv = q.attributes.uv;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), k = 1 + 0.08 * Math.sin(x / s * 9) * Math.min(1, -y / s * 2); a.setXYZ(i, x * k, y * k, a.getZ(i) * 0.28); uv.setXY(i, x * 0.62, y * 0.62); }
    q.computeVertexNormals(); return q;
  };
  for (const [x, y, z, s] of [[-15.2, 10.6, 10, 1.3], [-15.4, 11.2, 7.4, 1.7], [-15.2, 10.4, 4.8, 1.2], [-15.4, 11.6, 2.4, 1], [-13.6, 11, 12.4, 0.9]]) {
    stones.push(boulder(95 + z).scale(2.4, 0.9, 1.6).translate(x - 0.6, y + 0.7, z));
    const c = mesh(lens(s), comb, x, y, z); c.rotation.y = Math.PI / 4; add(c);
    for (let i = 0; i < 26; i++) { const u = (r() - 0.5) * 1.7 * s, v = r() * 0.85 * Math.sqrt(Math.max(0, s * s - u * u)); combs.push({ p: [x + u * 0.707 + 0.14, y - v, z - u * 0.707 + 0.14], s: [0.11, 0.11, 0.11], c: ['#ffd858', '#c87818', '#ffc040'][i % 3] }); }
  }
  add(many(new THREE.OctahedronGeometry(1, 0), std({ flatShading: true, emissive: lin('#301800') }), combs, false));
  const bees = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6).scale(0.13, 0.09, 0.09), std({ color: '#ffc820', emissive: lin('#604000') }), 48);
  bees.frustumCulled = false; add(bees);
  let shape = 0;
  anim.push((t, w) => {
    const b = w.ball, close = b.x < -9 && b.z > 1 && b.z < 13 ? 1 : 0; shape += (close - shape) * 0.02;
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU;
      const wx = -13.8 + Math.sin(t * 1.3 + i * 2.4) * 1.1, wy = 10.2 + Math.sin(t * 2.1 + i) * 0.9, wz = 6.4 + Math.cos(t * 0.9 + i * 1.7) * 4;
      // 近づくと、蜂はハートの形に並ぶ
      const hx = 16 * Math.sin(a) ** 3 * 0.09, hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.09;
      o.position.set(wx + (-13.4 + hx * 0.707 - wx) * shape, wy + (10.6 + hy - wy) * shape, wz + (6 - hx * 0.707 - wz) * shape); o.rotation.set(0, t * 3 + i, 0); o.scale.setScalar(1); o.updateMatrix(); bees.setMatrixAt(i, o.matrix);
    }
    o.rotation.set(0, 0, 0); bees.instanceMatrix.needsUpdate = true;
  });

  // ---- 鏡の回廊。磨いた壁に、玉と空が映る ----
  const plaster = std({ color: '#f8e0b0', map: TEX.tower(), roughness: 0.15 });
  block(0.5, 0.5, 18.4, -8.45, 9.6, -7, brickMat);
  add(fx(mesh(new THREE.BoxGeometry(0.12, 2.5, 18), std({ color: '#ffe4b4', map: TEX.ice(), roughness: 0.06, metalness: 0.45, transparent: true, opacity: 0.62, depthWrite: false }), -8.14, 11.05, -7, false)));
  block(0.4, 0.22, 18.4, -8.2, 12.4, -7, brickMat); block(0.46, 0.1, 18.6, -8.2, 12.56, -7, plaster);
  for (let z = -16; z <= 2; z += 3) { add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.9, 10), stoneMat, -8.1, 11, z)); add(mesh(new THREE.SphereGeometry(0.2, 10, 8), std({ color: '#e8b450', metalness: 0.8, roughness: 0.3 }), -8.1, 12.75, z)); }
  // 花びらと雲の壁絵
  const petals = [], clouds = [];
  for (let i = 0; i < 80; i++) petals.push({ p: [-8.05, 10.2 + r() * 2, -15.6 + r() * 17], s: [0.02, 0.07, 0.13], e: [r() * 3, 0, 0], c: ['#e86848', '#f8a058', '#fff4e0', '#c84868'][i % 4] });
  for (let i = 0; i < 48; i++) { const z = -14.5 + Math.floor(i / 8) * 3, k = i % 8, q = [[-0.55, 0, 0.2], [-0.25, 0.12, 0.3], [0.1, 0.2, 0.36], [0.45, 0.08, 0.27], [0.72, -0.02, 0.17], [0, -0.04, 0.3], [-0.4, -0.06, 0.18], [0.35, -0.06, 0.2]][k]; clouds.push({ p: [-8.07, 11.45 + q[1] + (Math.floor(i / 8) & 1) * 0.3, z + q[0]], s: [0.02, q[2] * 0.8, q[2]], c: k > 4 ? '#ffd8c0' : '#fffaf0' }); }
  add(many(new THREE.SphereGeometry(1, 6, 4), std({ emissive: lin('#201008') }), petals.concat(clouds), false));
  const twin = fx(mesh(new THREE.SphereGeometry(window.Katamuki.RADIUS, 20, 14), std({ color: '#8fd4ff', roughness: 0.05, metalness: 0.3, emissive: lin('#204860'), transparent: true, opacity: 0.5 }), 0, -50, 0, false)); add(twin);
  anim.push((t, w) => { const b = w.ball, in_ = b.x > -8.2 && b.x < -5 && b.z > -16 && b.z < 2 && b.y > 9; twin.visible = in_; if (in_) twin.position.set(-16.3 - b.x, b.y, b.z); });
  // にわか雨
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.55, 0.02), fx(light('#c8e0ff', 0.5)), 420), seeds = Array.from({ length: 420 }, () => [r() * 22 - 11, r(), r() * 22 - 11]);
  rain.frustumCulled = false; add(rain);
  let wet = 0;
  anim.push((t, w) => {
    wet += ((w.checkIndex === 4 || w.checkIndex === 5 ? 1 : 0) - wet) * 0.05; wetU.value = wet; rain.visible = wet > 0.05; rain.material.opacity = 0.5 * wet;
    if (!rain.visible) return;
    seeds.forEach(([x, ph, z], i) => { const u = (t * 1.3 + ph) % 1; o.position.set(w.ball.x + x, w.ball.y + 9 - u * 13, w.ball.z + z); o.scale.setScalar(1); o.updateMatrix(); rain.setMatrixAt(i, o.matrix); });
    rain.instanceMatrix.needsUpdate = true;
  });

  // ---- 獅子の前足と、よみがえる顔 ----
  for (const [x, z, y, seed] of [[-17.6, -29.8, 10.6, 301], [-8.7, -38.6, 10.6, 303]]) {
    const p = paw(seed); p.position.set(x, y, z); p.rotation.y = Math.PI / 4; p.scale.setScalar(1.45); add(p);
    stones.push(massif(x - 0.7, z - 0.9, 3.8, 3.8, GROUND, y - 1.5, seed));
  }
  // 首の付け根の、彫り残した岩
  for (const [i, h, k] of [[-2, 17, 1.6], [2, 17, 1.6], [-3.4, 15.4, 1.5], [3.4, 15.4, 1.5], [-0.9, 14.6, 1.3], [0.9, 14.6, 1.3]]) stones.push(boulder(120 + i * 3).scale(k, k * 1.5, k * 0.8).translate(-21 + i * 1.3, h - k * 1.4, -46.6));
  const lion = face(); lion.g.position.set(-22.4, 17.3, -45.4); lion.g.rotation.y = Math.PI / 4; lion.g.scale.setScalar(1.15); add(lion.g);
  const halo = glow('#ff9c40', 17, 0); halo.position.set(-23, 19.6, -46); add(halo);
  let lit = 0;
  anim.push((t, w) => {
    const want = w.ball.z < -22.5 && w.ball.z > -45 && w.ball.y > 10 && w.ball.y < 20 ? 1 : 0;
    lit += (want - lit) * (want ? 0.016 : 0.09); if (w.t < 0.2) lit = 0;
    if (w.ball.y > 21) lit = 0;
    lion.set(lit, t); halo.visible = lion.g.visible; halo.material.opacity = lit * 0.14;
  });

  // ---- 頂の宮殿の跡。れんがの段の基壇、空を映す池、石の玉座、柱の跡 ----
  const bricks = [], copes = [], mossy = [], stumps = [], caps = [];
  const box = (list, w2, h, d, x, y, z) => list.push(at(new THREE.BoxGeometry(w2, h, d), x, y, z));
  const cut = rng(151);
  const cope = (w, h, d, x, y, z) => {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, chip = [...Array(8)].map(() => (cut() < 0.3 ? 0.05 + cut() * 0.1 : 0.008));
    for (let i = 0; i < p.count; i++) {
      const sx = Math.sign(p.getX(i)), sy = Math.sign(p.getY(i)), sz = Math.sign(p.getZ(i)), k = chip[(sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)];
      p.setXYZ(i, p.getX(i) - sx * Math.min(k, w * 0.3), p.getY(i) - sy * Math.min(k * 0.6, h * 0.45), p.getZ(i) - sz * Math.min(k, d * 0.3));
    }
    const wet = noise(x * 0.7, 6, z * 0.7) > 0.55, shade = wet ? 0.46 + cut() * 0.1 : 0.72 + cut() * 0.3, uv = g.attributes.uv, u0 = cut(), v0 = cut(), col = [];
    for (let i = 0; i < p.count; i++) { uv.setXY(i, u0 + uv.getX(i) * 0.3, v0 + uv.getY(i) * 0.3); col.push(shade * (wet ? 0.9 : 1), shade * (wet ? 0.94 : 0.97), shade * (wet ? 1.12 : 0.92)); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); copes.push(g.translate(x, y, z));
  };
  const glints = [];
  const rim = (x, y, z, w, d, t, h) => {
    for (const [len, along] of [[w, 1], [d, 0]]) for (const side of [-1, 1]) {
      const m = Math.max(1, Math.round(len / 0.75)), L = len / m;
      for (let i = 0; i < m; i++) {
        const q = -len / 2 + L * (i + 0.5), px = along ? x + q : x + side * (w - t) / 2, pz = along ? z + side * (d - t) / 2 : z + q;
        cope(along ? L - 0.05 : t, h * (0.85 + cut() * 0.4), along ? t : L - 0.05, px, y, pz);
        if (cut() < 0.09) glints.push({ p: [px, y + h * 0.65, pz], s: [0.55, 1, 0.3], e: [0, 0.7, 0] });
      }
    }
  };
  const tiers = (x, z, w2, d, top, n) => {
    for (let i = 0; i < n; i++) {
      const g2 = (n - 1 - i) * 0.55, y = top - (n - i) * 0.36 + 0.18;
      box(bricks, w2 + g2 * 2, 0.36, d + g2 * 2, x, y, z); cope(w2 + g2 * 2 - 0.5, 0.05, d + g2 * 2 - 0.5, x, y + 0.165, z); rim(x, y + 0.17, z, w2 + g2 * 2 + 0.1, d + g2 * 2 + 0.1, 0.34, 0.11);
      for (let k = 0; k < 5; k++) mossy.push({ p: [x + (r() - 0.5) * (w2 + g2 * 2), y + 0.2, z + (r() < 0.5 ? -1 : 1) * (d / 2 + g2 - 0.1)], s: [0.3, 0.2, 0.25], e: [0, r() * 6, 0], c: greens[k] });
    }
  };
  tiers(-28.5, -51.4, 3.4, 6.6, 21.5, 3); tiers(-13.2, -56, 2.6, 6, 21.2, 3); tiers(-20.5, -63.4, 8, 2.2, 22, 3); tiers(-28.4, -59.6, 2.6, 3.4, 21.9, 3);
  // 空を映す池
  const mirror = canvasTex(256, (g2, size) => {
    const q = g2.createLinearGradient(0, 0, size, size); [[0, '#3c3c8c'], [0.35, '#9c68a8'], [0.62, '#ff9c70'], [0.8, '#ffd890'], [1, '#7c5c9c']].forEach(([a, c]) => q.addColorStop(a, c)); g2.fillStyle = q; g2.fillRect(0, 0, size, size);
    const k = rng(131); g2.fillStyle = 'rgba(255,222,200,.4)'; for (let i = 0; i < 26; i++) { g2.beginPath(); g2.ellipse(k() * size, k() * size, 8 + k() * 36, 2 + k() * 5, -0.7, 0, TAU); g2.fill(); }
  });
  const sheen = new THREE.MeshBasicMaterial({ map: mirror, toneMapped: false });
  for (const [x, z, w2, d, y] of [[-28.5, -51.4, 2.5, 5.6, 21.54], [-13.2, -56, 1.8, 4.6, 21.24]]) {
    add(mesh(new THREE.PlaneGeometry(w2, d).rotateX(-Math.PI / 2), sheen, x, y, z, false));
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) cope(0.24, 0.16, (d + 0.4) / 6 - 0.04, x + sx * (w2 / 2 + 0.11), y + 0.04, z + (i - 2.5) * (d + 0.4) / 6);
    for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) cope(w2 / 3 - 0.04, 0.16, 0.24, x + (i - 1) * w2 / 3, y + 0.04, z + sz * (d / 2 + 0.11));
  }
  // 柱の跡。高さは不ぞろい
  for (const [x, z, y] of [[-26.3, -46.4, 20.9], [-26.3, -55.2, 20.9], [-26.3, -57.2, 20.9], [-15.5, -50, 20.9], [-15.5, -47.8, 20.9], [-24, -63, 22], [-22.4, -63, 22], [-18.6, -63, 22], [-17, -63, 22], [-30, -59, 21.9]]) {
    const h = 0.5 + r() * r() * 2.4;
    stumps.push(at(new THREE.CylinderGeometry(0.2, 0.25, h, 10), x, y + h / 2, z)); caps.push(at(new THREE.CylinderGeometry(0.34, 0.38, 0.14, 10), x, y + 0.07, z));
    if (h > 1.6) caps.push(at(new THREE.CylinderGeometry(0.34, 0.22, 0.2, 10), x, y + h + 0.1, z));
  }
  // 崩れた壁は段に残る
  for (const [x, z, dx, dz, n] of [[-30.4, -48.6, 0, -1, 7], [-24.4, -64.6, 1, 0, 10], [-11.6, -54, 0, -1, 7]]) {
    for (let i = 0; i < n; i++) { const h = Math.max(0.3, 2.3 - Math.abs(i - 2) * 0.34 + (r() - 0.5) * 0.4); box(bricks, dx ? 0.82 : 0.6, h, dz ? 0.82 : 0.6, x + dx * i * 0.84, 20.4 + h / 2, z + dz * i * 0.84); cope(dx ? 0.8 : 0.68, 0.13, dz ? 0.8 : 0.68, x + dx * i * 0.84, 20.44 + h, z + dz * i * 0.84); }
  }
  // 王の石の玉座
  const seat = [];
  box(seat, 2.6, 0.45, 1.3, -20.5, 22.22, -63.4); box(seat, 2.6, 1.4, 0.3, -20.5, 22.8, -64.0); box(seat, 0.4, 0.8, 1.3, -21.85, 22.5, -63.4); box(seat, 0.4, 0.8, 1.3, -19.15, 22.5, -63.4);
  seat.push(at(new THREE.CylinderGeometry(0.65, 0.65, 0.3, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), -20.5, 23.5, -64.0));
  const stone2 = std({ color: '#dcb89c', map: TEX.parlor() });
  add(joined(bricks, std({ color: '#c47c60', map: TEX.station() })), joined(copes, std({ color: '#ecd4b4', map: TEX.parlor(), vertexColors: true, roughness: 0.45 })), joined(stumps.concat(caps), stoneMat), joined(seat, stone2));
  {
    const lamp = light('#ffa040', 0.55); lamp.map = TEX.glow();
    add(fx(many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), lamp, glints, false)));
  }
  {
    const pool = new THREE.Group(); pool.position.set(-5.75, 10.53, -21.6); group.add(pool);
    const water = fx(new THREE.Mesh(new THREE.CircleGeometry(1.15, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TEX.glow(), color: '#70b8e8', transparent: true, opacity: 0.55, depthWrite: false, fog: false })));
    pool.add(water);
    const waves = [0, 1, 2].map(() => fx(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c8ecff', transparent: true, opacity: 0, depthWrite: false }))));
    pool.add(...waves);
    anim.push((t) => waves.forEach((o, i) => { const k = (t * 0.45 + i / 3) % 1; o.scale.setScalar(0.3 + k * 1.1); o.position.y = 0.004 * (i + 1); o.material.opacity = Math.sin(k * Math.PI) * 0.6; }));
  }
  const wild = [];
  for (let i = 0; i < 150; i++) { const x = -26 + r() * 10.6, z = -59.5 + r() * 12; if (Math.hypot(x + 21, z + 56) < 2.6) continue; wild.push({ p: [x, 21.54, z], s: [0.09, 0.07, 0.09], e: [0, r() * 6, 0], c: ['#fff4e0', '#ffb8c8', '#ffd860', '#90a850', '#a8bc60'][i % 5] }); }
  add(many(rock(95, 0), std({ flatShading: true }), wild, false), many(rock(97, 1), std({ flatShading: true }), mossy, false));
  // 夕日でよみがえる屋根の輪郭と、軒に並ぶ灯
  const ghost = fx(light('#ffb850', 0)), ghosts = new THREE.Group(), lamps = [];
  const roof = fx(light('#ff9c58', 0)); roof.vertexColors = true; roof.color.set('#ffffff');
  const lamp = new THREE.PointsMaterial({ map: TEX.glow(), color: '#ffc060', size: 0.62, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const hall = (x, z, wx, wz, y) => {
    const g2 = new THREE.Group(), geos = [], dots = [], faces = [], shade = [];
    // 寺の塔に見えないよう、反りも相輪もない一層の寄棟にする
    const h = 2.2, c = [[-wx * 1.2, -wz * 1.2], [wx * 1.2, -wz * 1.2], [wx * 1.2, wz * 1.2], [-wx * 1.2, wz * 1.2]];
    const line = (p, q) => geos.push(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 1, 0.022, 3, false));
    const long = wx >= wz, half = Math.abs(wx - wz) * 0.8, ridge = [-1, 1].map((e) => V3(long ? e * half : 0, h + 0.95, long ? 0 : e * half));
    line(ridge[0], ridge[1]);
    c.forEach(([a, b], i) => {
      const [c2, d2] = c[(i + 1) % 4], from = V3(a, h, b), to = V3(c2, h, d2);
      line(from, to); line(from, ridge[(long ? a : b) < 0 ? 0 : 1]);
      // 屋根の面は軒が明るく棟へ薄れる。瓦の筋を通す
      const r0 = ridge[(long ? a : b) < 0 ? 0 : 1], r1 = ridge[(long ? c2 : d2) < 0 ? 0 : 1];
      for (const [v, k] of [[from, 1], [to, 1], [r1, 0.25], [from, 1], [r1, 0.25], [r0, 0.25]]) { faces.push(v.x, v.y, v.z); shade.push(k, k * 0.55, k * 0.25); }
      for (let j = 1; j < 7; j++) line(from.clone().lerp(to, j / 7), r0.clone().lerp(r1, j / 7));
      line(from.clone().setY(h - 0.16), to.clone().setY(h - 0.16)); line(V3(a / 1.2, 0, b / 1.2), V3(a / 1.2, h, b / 1.2));
      for (let j = 0; j < 6; j++) dots.push(...from.clone().lerp(to, j / 6).toArray());
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let j = 0; j < 5; j++) dots.push(sx * wx, 0.2 + j * 0.42, sz * wz);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
    fg.computeVertexNormals(); g2.add(fx(new THREE.Mesh(fg, roof)), new THREE.Mesh(mergeGeometries(geos), ghost), fx(new THREE.Points(pg, lamp))); g2.position.set(x, y, z); ghosts.add(g2);
  };
  hall(-28.4, -59.6, 1.1, 1.5, 21.9); hall(-20.5, -63.6, 2.6, 0.9, 22); hall(-13.2, -56, 1.1, 2.4, 21.2);
  add(ghosts);
  let palace = 0;
  anim.push((t, w) => { palace += ((w.checkIndex >= 7 ? 1 : 0) - palace) * (w.done ? 0.05 : 0.012); if (w.t < 0.2) palace = 0; ghosts.visible = palace > 0.02; ghost.opacity = palace * 0.42; roof.opacity = palace * 0.45; lamp.opacity = palace * (0.85 + 0.1 * Math.sin(t * 1.6)); ghosts.children.forEach((h, i) => { h.scale.y = Math.max(0.01, smooth(palace * 1.6 - i * 0.25)); }); });
  // 一番星。玉から見た空の高みに置く
  const star = new THREE.Group(), core = glow('#fff8e0', 4.2, 0.95), rays = [glow('#cfe0ff', 1, 0.9), glow('#cfe0ff', 1, 0.9)];
  rays[0].scale.set(9, 0.22, 1); rays[1].scale.set(0.22, 7, 1); star.add(core, glow('#ffffff', 1.5, 1), ...rays); add(star);
  anim.push((t, w) => { star.visible = w.done || w.checkIndex >= 8; star.position.set(w.ball.x - 25, w.ball.y + 12.5, w.ball.z - 36); star.scale.setScalar(1 + 0.08 * Math.sin(t * 5)); });
  // 頂の芝。色むらと敷石を重ね、草の束と落ち葉を散らす
  {
    const r3 = rng(97);
    const map = canvasTex(1024, (g, s) => {
      g.clearRect(0, 0, s, s);
      const blot = (n, color, q, a) => { for (let i = 0; i < n; i++) { const x = 40 + r3() * (s - 80), y = 40 + r3() * (s - 80); g.fillStyle = color; g.globalAlpha = a; for (let j = 0; j < 14; j++) { g.beginPath(); g.arc(x + (r3() - 0.5) * q * 2, y + (r3() - 0.5) * q, q * (0.25 + r3() * 0.4), 0, TAU); g.fill(); } } g.globalAlpha = 1; };
      blot(16, '#1c3c10', 70, 0.11); blot(9, '#c8c858', 46, 0.06); blot(7, '#8c6840', 38, 0.14); blot(9, '#3c8c58', 48, 0.09);
      for (let i = 0; i < 5000; i++) { g.strokeStyle = ['rgba(30,62,16,.5)', 'rgba(186,206,96,.42)', 'rgba(96,136,40,.5)'][i % 3]; g.lineWidth = 2; const x = r3() * s, y = r3() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r3() * 10 - 5, y - 4 - r3() * 9); g.stroke(); }
      // 目地に苔の入った敷石を斜めに
      for (let i = 0; i < 30; i++) {
        const k = Math.floor(i / 2) / 14, lane = (i % 2 ? 34 : -34) + r3() * 16 - 8, x = 90 + k * 800 + Math.sin(k * 7) * 46 + lane + (i % 2) * 18, y = 930 - k * 790 + Math.cos(k * 5) * 30 + lane, q = 24 + r3() * 18, a = r3() * TAU;
        const poly = (grow, color) => { g.fillStyle = color; g.beginPath(); for (let j = 0; j < 7; j++) { const b = a + j / 7 * TAU, d = q * grow * (0.82 + 0.3 * Math.abs(Math.sin(j * 2.7 + i))); g.lineTo(x + Math.cos(b) * d, y + Math.sin(b) * d * 0.82); } g.closePath(); g.fill(); };
        poly(1.2, 'rgba(36,52,16,.55)'); poly(1.02, ['#a89c80', '#b4a88c', '#9c947c'][i % 3]); poly(0.8, ['#bcb090', '#c8bc9c', '#ada488'][i % 3]);
        for (let j = 0; j < 26; j++) { g.fillStyle = j % 2 ? 'rgba(80,110,40,.5)' : 'rgba(96,76,60,.35)'; g.beginPath(); g.arc(x + (r3() - 0.5) * q * 1.5, y + (r3() - 0.5) * q * 1.2, 1 + r3() * 3.5, 0, TAU); g.fill(); }
      }
    });
    const deck = mesh(new THREE.PlaneGeometry(8.7, 8.7).rotateX(-Math.PI / 2), std({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), -20.5, 21.512, -49.5, false);
    deck.receiveShadow = true; add(deck);
    const blades = [], leaves = [];
    for (let i = 0; i < 1400 && blades.length < 170; i++) {
      const x = -24.6 + r3() * 8.2, z = -53.6 + r3() * 8.2, edge = Math.min(x + 24.7, -16.3 - x, z + 53.7, -45.3 - z);
      if (noise(x * 0.9, 4, z * 0.9) < (edge < 1 ? 0.4 : 0.58)) continue;
      const q = 0.09 + r3() * (edge < 0.7 ? 0.17 : 0.08);
      blades.push({ p: [x, 21.5, z], s: [q, q * 0.9, q], e: [0, r3() * 6, 0], c: ['#8cb444', '#5c8c30', '#b4c458', '#487828'][i % 4] });
    }
    for (let i = 0; i < 130; i++) leaves.push({ p: [-24.6 + r3() * 8.2, 21.525 + (i % 5) * 0.002, -53.6 + r3() * 8.2], s: [0.11 + r3() * 0.07, 1, 0.05 + r3() * 0.03], e: [0, r3() * 6, 0], c: ['#e8a030', '#c85c28', '#e8c850', '#8c5c30'][i % 4] });
    add(many(tuft(), std({ vertexColors: true, side: THREE.DoubleSide }), blades, false), many(new THREE.CircleGeometry(1, 5).rotateX(-Math.PI / 2), std({}), leaves, false));
  }
  // 岩の上の面には草の株を生やし、ところどころに石を出す
  const fur = [], knobs = [];
  {
    const a = V3(), b = V3(), c = V3(), n = V3(), e = V3(), q = V3();
    for (const g of stones) {
      const p = g.attributes.position;
      for (let i = 0; i + 2 < p.count; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
        n.subVectors(c, b).cross(e.subVectors(a, b)); const area = n.length() / 2;
        if (!(area > 1e-4) || n.y / (2 * area) < 0.55 || a.y < GROUND + 3) continue;
        for (let k = area * 3.2 - r(); k > 0; k--) {
          let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
          q.copy(a).addScaledVector(e.subVectors(b, a), u).addScaledVector(n.subVectors(c, a), v);
          const s = 0.16 + r() * r() * 0.3;
          if (q.y + s > maxTop(q.x, q.z, s) + 0.1) continue;
          const patch = noise(q.x * 0.55, 2, q.z * 0.55);
          if (patch > 0.47) fur.push({ p: [q.x, q.y - 0.04, q.z], s: [s, s * (0.6 + patch), s], e: [0, r() * 6, 0], c: ['#6c8c34', '#8ca440', '#4c7430', '#a0a848'][Math.floor(noise(q.x * 0.3, 8, q.z * 0.3) * 6 + r() * 2) % 4] });
          else if (patch < 0.36 && r() < 0.06 && knobs.length < 70 && q.y + 0.8 < maxTop(q.x, q.z, 0.8)) knobs.push(boulder(200 + knobs.length, 1).scale(0.3 + r() * 0.6, 0.22 + r() * 0.35, 0.3 + r() * 0.5).rotateY(r() * 6).translate(q.x, q.y, q.z));
        }
      }
    }
  }
  add(many(tuft(), std({ vertexColors: true, side: THREE.DoubleSide }), fur.slice(0, 1000), false));
  add(mesh(mergeGeometries(stones.concat(knobs)), rockMat(), 0, 0, 0, false));
  // 池のあひる
  const d = duck(); d.scale.setScalar(1.1); add(d);
  anim.push((t) => { d.position.set(-19.2 + Math.sin(t * 0.4) * 0.5, 21.42 + Math.sin(t * 2) * 0.03, -58.6 + Math.cos(t * 0.4) * 0.7); d.rotation.y = t * 0.4 + 1.6; });

  // ---- 池のひきがえるの王さま ----
  const king = toad(); king.g.position.set(30.5, -0.55, 28.3); king.g.scale.setScalar(1.15); king.g.rotation.y = 0.3; add(king.g);
  add(mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 20), std({ color: '#508c38' }), 30.5, -0.57, 28.3));
  const bow = new THREE.Group();
  ['#ff7068', '#ffb050', '#fff070', '#70e080', '#60c0ff', '#a880ff'].forEach((c, i) => bow.add(fx(new THREE.Mesh(new THREE.TorusGeometry(3.4 - i * 0.16, 0.08, 5, 48, Math.PI), light(c, 0)))));
  bow.position.set(30, -0.6, 27.4); bow.rotation.y = Math.PI / 4; add(bow);
  const hoppers = Array.from({ length: 6 }, (_, i) => { const f = toad().g; f.scale.setScalar(0.3); add(f); return f; });
  let sing = 0;
  anim.push((t, w) => {
    const close = Math.hypot(w.ball.x - 30.5, w.ball.z - 31) < 4.5 ? 1 : 0; sing += (close - sing) * 0.03;
    king.throat.scale.setScalar(1 + (0.15 + sing * 0.6) * Math.max(0, Math.sin(t * (2 + sing * 5))));
    bow.children.forEach((c) => { c.material.opacity = sing * 0.55; }); bow.visible = sing > 0.02;
    hoppers.forEach((f, i) => { f.visible = sing > 0.05; const a = i / 6 * TAU; f.position.set(30.5 + Math.cos(a) * 1.9, -0.55 + sing * Math.abs(Math.sin(t * 5 + i * 1.3)) * 0.9, 28.3 + Math.sin(a) * 1.1 - 0.3); f.rotation.y = -a; });
  });
  // ---- 大岩の上の孔雀 ----
  const bird = peacock(); bird.g.position.set(12.6, Math.min(5.4, maxTop(12.6, 8.4, 0.8) + 0.3), 8.4); bird.g.rotation.y = Math.PI / 4; bird.g.scale.setScalar(1.35); add(bird.g);
  add(mesh(boulder(99).scale(1.3, 2.6, 1.1), rockMat(), 12.6, bird.g.position.y - 2.4, 8.4));
  let fan = 0;
  anim.push((t, w) => {
    const close = Math.hypot(w.ball.x - 13, w.ball.z - 11) < 8 ? 1 : 0; fan += (close - fan) * 0.04;
    bird.feathers.forEach((f) => { f.rotation.z = -f.userData.a * (0.12 + fan * 0.88); f.rotation.x = -(1 - fan) * 1.35; });
  });
  // ---- 鳥と蝶 ----
  const wing = new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(-0.34, 0.12, -0.08), V3(-0.06, 0, -0.12), V3(0, 0, 0), V3(0.06, 0, -0.12), V3(0.34, 0.12, -0.08)]); wing.computeVertexNormals();
  const birds = Array.from({ length: 9 }, () => { const b = new THREE.Mesh(wing, new THREE.MeshBasicMaterial({ color: '#f8f4e8', side: THREE.DoubleSide })); add(b); return b; });
  anim.push((t, w) => birds.forEach((b, i) => { const a = t * 0.18 + i * 0.14; b.position.set(w.ball.x - 6 + Math.cos(a) * 4 + (i % 3) * 0.6, w.ball.y + 2.4 + (i % 4) * 0.25, w.ball.z - 6 + Math.sin(a) * 4 + i * 0.3); b.rotation.y = -a; b.scale.y = Math.sin(t * 5 + i); }));
}

export default {
  ground: GROUND, dust: [-0.12, 0.2, '#fff4d8'], floor: FLOOR, trim: null, thick: 0.45,
  skirt: (w) => 0.6 + Math.abs(Math.sin(w.a[0] * 1.7 + w.a[2] * 2.3)) * 0.9,
  mat, side, mover, float, rails, check, goal, build, mood,
  sky: (g) => { painted = -1; g.drawImage(skyCanvas[0](), 0, 0); },
};
