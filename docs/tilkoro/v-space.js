// 天球儀の見た目。古い天文台の真ちゅうの器械と、ガラスの星。
import * as THREE from 'three';
import { phys, lin, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -7.5;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const O = new THREE.Object3D();

// ───── 床の割り付け。1 枚の絵に面ぜんぶを描く
const MAP = { x0: 0, z0: 0, w: 36, d: 48, k: 40 };
const ZONES = [
  ['dome', 0, 0, 4, 4], ['mars', 4, 0, 11, 4], ['ring', 10, 4, 7, 10], ['water', 12, 14, 3, 12],
  ['nebula', 15, 19, 9, 9], ['dial', 24, 21, 10, 5], ['moon', 28, 26, 7, 21],
];

const made = {};
const once = (k, f) => (made[k] ||= f());
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const texture = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const ring = (g, x, y, r, w, stroke, a0 = 0, a1 = TAU) => { g.strokeStyle = stroke; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
const line = (g, pts, w, stroke) => { g.strokeStyle = stroke; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const star = (g, x, y, r, fill, n = 4, thin = 0.3) => { g.fillStyle = fill; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i & 1 ? r * thin : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); };
const ZODIAC = '子丑寅卯辰巳午未申酉戌亥';
const word = (g, s, x, y, size, fill, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = fill; g.font = `${size}px "Hiragino Mincho ProN", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };

// 床の色・凹凸・金属の具合（G が粗さ、B が金属）・光る所 の 4 枚を同じ割り付けで描く
function atlas() {
  return once('atlas', () => {
    const k = MAP.k, W = MAP.w * k, H = MAP.d * k, r = rng(91);
    const sheets = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
    const [C, B, M, E] = sheets.map((c) => c.getContext('2d'));
    C.fillStyle = '#33406b'; C.fillRect(0, 0, W, H); B.fillStyle = '#808080'; B.fillRect(0, 0, W, H);
    M.fillStyle = 'rgb(0,190,0)'; M.fillRect(0, 0, W, H); E.fillStyle = '#000'; E.fillRect(0, 0, W, H);
    const BRASS = 'rgb(0,80,235)', all = [C, B, M, E];
    const inZone = (x, z, w, d, f) => { for (const g of all) { g.save(); g.beginPath(); g.rect(x * k, z * k, w * k, d * k); g.clip(); } f(); for (const g of all) g.restore(); };
    const fill = (g, style, x, z, w, d) => { g.fillStyle = style; g.fillRect(x * k, z * k, w * k, d * k); };
    // 真ちゅうの象眼。色と金属と溝をまとめて描く
    const brassRing = (x, z, rad, w, col = '#e8b752') => { ring(C, x * k, z * k, rad * k, w, col); ring(M, x * k, z * k, rad * k, w, BRASS); ring(B, x * k, z * k, rad * k, w, '#a8a8a8'); };
    const brassLine = (pts, w, col = '#e8b752') => { const p = pts.map(([x, z]) => [x * k, z * k]); line(C, p, w, col); line(M, p, w, BRASS); line(B, p, w, '#a8a8a8'); };
    const glow = (x, z, rad, col, n = 4) => { star(C, x * k, z * k, rad * k, '#fff6d8', n); star(E, x * k, z * k, rad * k, col, n); };

    const painters = {
      // 天文台の床。紺の漆に金の星図
      dome(x, z, w, d) {
        fill(C, '#1d2a57', x, z, w, d);
        for (let i = 0; i < 260; i++) disc(C, (x + r() * w) * k, (z + r() * d) * k, 0.6 + r() * 1.6, `rgba(255,236,190,${0.2 + r() * 0.6})`);
        const cx = x + 2, cz = z + 2;
        for (const [rad, lw] of [[1.95, 8], [1.55, 3], [0.55, 5]]) brassRing(cx, cz, rad, lw);
        for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, q = i % 6 ? 1.82 : 1.68; brassLine([[cx + Math.cos(a) * q, cz + Math.sin(a) * q], [cx + Math.cos(a) * 1.94, cz + Math.sin(a) * 1.94]], i % 6 ? 2 : 4); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; word(C, ZODIAC[i], (cx + Math.cos(a) * 1.32) * k, (cz + Math.sin(a) * 1.32) * k, 17, '#f4d27a', a + Math.PI / 2); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; brassLine([[cx + Math.cos(a) * 0.55, cz + Math.sin(a) * 0.55], [cx + Math.cos(a) * 1.05, cz + Math.sin(a) * 1.05]], 2); }
        star(C, cx * k, cz * k, 0.55 * k, '#f2c558', 8, 0.35); star(M, cx * k, cz * k, 0.55 * k, BRASS, 8, 0.35);
        for (const [sx, sz] of [[0.5, 0.5], [3.4, 0.7], [0.7, 3.5], [3.5, 3.4]]) glow(x + sx, z + sz, 0.2, '#ffd97a');
      },
      // 赤い砂の星。風紋とクレーター
      mars(x, z, w, d) {
        fill(C, '#b9502a', x, z, w, d);
        for (let i = 0; i < 2600; i++) disc(C, (x + r() * w) * k, (z + r() * d) * k, 0.7 + r() * 2.4, ['#8e3418', '#e07a3c', '#a6421f', '#f09a55'][i & 3]);
        for (let j = 0; j < d * 3; j++) {
          const pts = []; for (let i = 0; i <= w * 6; i++) pts.push([x + i / 6, z + j / 3 + Math.sin(i * 0.55 + j) * 0.09 + Math.sin(i * 0.19 + j * 2) * 0.08]);
          const p = pts.map(([a, b]) => [a * k, b * k]); line(C, p, 4, 'rgba(255,184,120,.45)'); line(B, p, 7, '#b8b8b8');
          const q = p.map(([a, b]) => [a, b + 6]); line(C, q, 3, 'rgba(90,26,10,.4)'); line(B, q, 6, '#585858');
        }
        for (let i = 0; i < w * d * 0.5; i++) {
          const cx = (x + 0.4 + r() * (w - 0.8)) * k, cz = (z + 0.4 + r() * (d - 0.8)) * k, q = (0.14 + r() ** 2 * 0.45) * k;
          disc(C, cx, cz, q, '#7d2b14'); disc(C, cx + q * 0.14, cz + q * 0.14, q * 0.72, '#9c3b1d'); ring(C, cx, cz, q, 4, '#f4a466', Math.PI * 0.1, Math.PI * 1.1); ring(C, cx, cz, q, 4, '#5e1d0c', Math.PI * 1.1, Math.PI * 2.1);
          disc(B, cx, cz, q, '#303030'); ring(B, cx, cz, q, 6, '#e0e0e0');
        }
      },
      // 環の星。穴を中心にした氷と金の縞と、氷のかけら
      ring(x, z, w, d) {
        fill(C, '#8cc4e2', x, z, w, d);
        const cx = 13.5 * k, cz = 7.5 * k;
        const bands = ['#cfeaf8', '#5c9cc8', '#e8cf94', '#b98a34', '#eee4c6', '#3f7fb4', '#d9b060', '#a6d4ee'];
        for (let i = 0; i < 44; i++) { const q = (0.9 + i * 0.16) * k, c = bands[(i * 3 + (i >> 2)) % 8]; ring(C, cx, cz, q, 0.16 * k + 1, c); if (c === '#b98a34' || c === '#d9b060') ring(M, cx, cz, q, 0.16 * k, 'rgb(0,90,190)'); else ring(M, cx, cz, q, 0.16 * k, 'rgb(0,55,30)'); if (!(i % 3)) ring(B, cx, cz, q + 0.08 * k, 3, '#404040'); }
        for (let i = 0; i < 230; i++) {
          const px = (x + r() * w) * k, pz = (z + r() * d) * k, q = 4 + r() * 15, a = r() * TAU;
          const tri = [0, 1, 2].map((n) => [px + Math.cos(a + n * 2.1) * q * (n ? 1 : 1.7), pz + Math.sin(a + n * 2.1) * q * (n ? 1 : 1.7)]);
          for (const [g, c] of [[C, `rgba(${r() < 0.5 ? '255,255,255' : '130,196,236'},.62)`], [B, '#c4c4c4']]) { g.fillStyle = c; g.beginPath(); tri.forEach(([u, v]) => g.lineTo(u, v)); g.fill(); }
          line(C, [tri[0], tri[1]], 1.5, '#ffffff');
          if (i % 9 === 0) { star(C, px, pz, 9, '#ffffff'); star(E, px, pz, 9, '#4a7890'); }
        }
      },
      // 水の星。深い青に光の網と波の輪
      water(x, z, w, d) {
        const q = C.createLinearGradient(0, z * k, 0, (z + d) * k); q.addColorStop(0, '#1796b4'); q.addColorStop(1, '#0a4f8e'); fill(C, q, x, z, w, d);
        M.fillStyle = 'rgb(0,40,30)'; fill(M, M.fillStyle, x, z, w, d);
        for (let n = 0; n < 2; n++) for (let j = 0; j < d * 2.4; j++) {
          const pts = []; for (let i = 0; i <= 36; i++) { const u = x + i / 36 * w, v = z + j / 2.4 + Math.sin(u * 4.4 + j * 1.7 + n * 3) * 0.17 + Math.sin(u * 9 + j) * 0.05; pts.push([u * k, v * k]); }
          line(C, pts, n ? 1.6 : 3.4, n ? 'rgba(220,255,250,.55)' : 'rgba(96,222,222,.5)'); line(E, pts, 1.4, '#0c3c46'); line(B, pts, 5, '#c0c0c0');
        }
        for (let i = 0; i < 24; i++) { const px = (x + r() * w) * k, pz = (z + r() * d) * k, a = 7 + r() * 18; ring(C, px, pz, a, 2.4, 'rgba(230,255,255,.7)'); ring(C, px, pz, a * 0.55, 1.6, 'rgba(230,255,255,.5)'); ring(B, px, pz, a, 4, '#d0d0d0'); }
      },
      // 紫の星雲。渦を巻くもやと、光る星屑
      nebula(x, z, w, d) {
        fill(C, '#35175e', x, z, w, d);
        const cx = 19.5, cz = 23.5;
        for (let i = 0; i < 520; i++) {
          const a = i * 0.11 + (i % 3) * TAU / 3, q = 0.8 + i / 520 * 5.2, px = (cx + Math.cos(a) * q + (r() - 0.5) * 1.6) * k, pz = (cz + Math.sin(a) * q + (r() - 0.5) * 1.6) * k, s = 14 + r() * 40;
          const col = ['224,74,190', '130,80,240', '60,190,220', '255,140,150'][(i % 3 + (r() < 0.1 ? 1 : 0)) % 4];
          for (const [g, al] of [[C, 0.2], [E, 0.035]]) { const h = g.createRadialGradient(px, pz, 0, px, pz, s); h.addColorStop(0, `rgba(${col},${al})`); h.addColorStop(1, `rgba(${col},0)`); g.fillStyle = h; g.fillRect(px - s, pz - s, s * 2, s * 2); }
        }
        for (let i = 0; i < 420; i++) disc(C, (x + r() * w) * k, (z + r() * d) * k, 0.5 + r() ** 3 * 2.4, '#ffeaff');
        for (let i = 0; i < 46; i++) glow(x + r() * w, z + r() * d, 0.07 + r() * 0.12, i % 2 ? '#ff9ae8' : '#8ae8ff');
        for (const rad of [1.9, 3.4]) brassRing(cx, cz, rad, 3, '#c79ce8');
      },
      // 真ちゅうの目盛り盤
      dial(x, z, w, d) {
        fill(C, '#6d4a1e', x, z, w, d); fill(M, BRASS, x, z, w, d);
        for (let i = 0; i < 900; i++) { const u = (x + r() * w) * k, v = (z + r() * d) * k; line(C, [[u, v], [u + 10 + r() * 30, v]], 1, `rgba(${r() < 0.5 ? '255,220,150' : '40,20,4'},.3)`); }
        const cx = 31.5, cz = 23.5;
        disc(C, cx * k, cz * k, 2.35 * k, '#1f2f5c'); disc(M, cx * k, cz * k, 2.35 * k, 'rgb(0,110,60)');
        for (const [rad, lw] of [[2.42, 9], [2.05, 3], [1.2, 4], [0.4, 4]]) brassRing(cx, cz, rad, lw);
        for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, q = i % 10 ? (i % 5 ? 2.25 : 2.17) : 2.05; brassLine([[cx + Math.cos(a) * q, cz + Math.sin(a) * q], [cx + Math.cos(a) * 2.4, cz + Math.sin(a) * 2.4]], i % 10 ? 1.5 : 3); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; word(C, ZODIAC[i], (cx + Math.cos(a) * 1.65) * k, (cz + Math.sin(a) * 1.65) * k, 21, '#f8da88', a + Math.PI / 2); }
        star(C, cx * k, cz * k, 1.15 * k, '#f4c664', 16, 0.42); star(M, cx * k, cz * k, 1.15 * k, BRASS, 16, 0.42);
        for (let u = x; u <= x + w; u += 0.25) for (const [v0, dir] of [[z, 1], [z + d, -1]]) brassLine([[u, v0], [u, v0 + dir * (u % 1 ? 0.14 : 0.32)]], 2.5, '#ffd985');
        for (const v of [z + 0.42, z + d - 0.42]) brassLine([[x, v], [x + w, v]], 3);
      },
      // 月の白い都。大理石の敷石と金の月の満ち欠け
      moon(x, z, w, d) {
        fill(C, '#3e4886', x, z, w, d); M.fillStyle = 'rgb(0,165,0)'; fill(M, M.fillStyle, x, z, w, d);
        // 月の海。青い影の大きな斑
        for (let n = 0; n < 60; n++) disc(C, (x + r() * w) * k, (z + r() * d) * k, (0.25 + r() * 0.9) * k, `rgba(${r() < 0.6 ? '44,52,110' : '190,190,226'},${0.1 + r() * 0.14})`);
        // 浅いくぼみ。影と明るい縁
        for (let n = 0; n < 130; n++) { const px = (x + r() * w) * k, pz = (z + r() * d) * k, q = (0.05 + r() ** 3 * 0.34) * k; disc(C, px, pz, q, 'rgba(104,112,166,.5)'); disc(C, px + q * 0.16, pz + q * 0.16, q * 0.72, 'rgba(110,120,176,.75)'); ring(C, px, pz, q, 2 + q * 0.07, 'rgba(255,250,236,.85)'); disc(B, px, pz, q, 'rgba(40,40,40,.45)'); ring(B, px, pz, q, 2 + q * 0.07, '#c8c8c8'); }
        // 二マスの敷石を銀の目地で区切る
        for (let u = x; u <= x + w; u += 2) { line(C, [[u * k, z * k], [u * k, (z + d) * k]], 3, '#8a90b8'); line(B, [[u * k, z * k], [u * k, (z + d) * k]], 4, '#404040'); }
        for (let v = z; v <= z + d; v += 2) { line(C, [[x * k, v * k], [(x + w) * k, v * k]], 3, '#8a90b8'); line(B, [[x * k, v * k], [(x + w) * k, v * k]], 4, '#404040'); }
        for (const u of [29.4, 33.6]) brassLine([[u, z], [u, z + d]], 5, '#d9b060');
        for (let v = z; v < z + d; v += 0.25) for (const [u0, dir] of [[29.4, 1], [33.6, -1]]) brassLine([[u0, v], [u0 + dir * (v % 1 ? 0.14 : 0.34), v]], 2.5, '#ffd985');
        for (let i = 0; i < 16; i++) { let u = x + 0.4 + r() * (w - 1), v = z + 0.4 + r() * (d - 1); const pts = [[u * k, v * k]]; for (let j = 0; j < 3; j++) { u += r() * 0.9 - 0.3; v += r() * 1.2 - 0.6; pts.push([u * k, v * k]); } line(C, pts, 2, '#e4e8ff'); line(E, pts, 1.5, '#303a70'); for (const [px, pz] of pts) { star(C, px, pz, 11, '#ffffff'); star(E, px, pz, 8, '#6a78c0'); } }
        // 道の中央に満ち欠けを並べる。下るほど満ちていく
        for (let i = 0; i < 9; i++) {
          const v = 27.5 + i * 1.75, px = 31.5 * k, pz = v * k, q = 0.46 * k, p = i / 8;
          disc(C, px, pz, q, '#27336a'); disc(C, px, pz, q * 0.82, '#f6d27a');
          C.save(); C.beginPath(); C.arc(px, pz, q * 0.82, 0, TAU); C.clip(); if (p < 0.98) disc(C, px - p * q * 1.9, pz - p * q * 0.3, q * 0.86, '#27336a'); C.restore();
          disc(M, px, pz, q, 'rgb(0,90,180)'); ring(E, px, pz, q * 0.92, 2, '#5a4410'); brassRing(31.5, v, 0.5, 4);
        }
        const gx = 31.5 * k, gz = 45 * k;
        disc(C, gx, gz, 1.45 * k, '#1f2b60'); for (const rad of [1.45, 1.12]) brassRing(31.5, 45, rad, 6);
        star(C, gx, gz, 1.1 * k, '#f8d880', 12, 0.45); star(E, gx, gz, 1.1 * k, '#8a6a1c', 12, 0.45); disc(C, gx, gz, 0.5 * k, '#fff4cc'); disc(E, gx, gz, 0.5 * k, '#c9a850'); disc(C, gx - 8, gz - 5, 0.42 * k, '#1f2b60'); disc(E, gx - 8, gz - 5, 0.42 * k, '#000');
      },
    };
    for (const [name, x, z, w, d] of ZONES) inZone(x, z, w, d, () => painters[name](x, z, w, d));
    return sheets.map((c, i) => { const t = texture(c, i === 0 || i === 3); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(4 / MAP.w, 4 / MAP.d); t.offset.set(-MAP.x0 / MAP.w, -MAP.z0 / MAP.d); return t; });
  });
}

// ───── 真ちゅうの目盛りの帯
const gradTex = (label) => once('grad-' + label, () => texture(canvas(1024, 256, (g, w, h) => {
  g.fillStyle = '#d3a04a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(${(y / 3) % 2 ? '255,230,160' : '90,56,14'},.18)`; g.fillRect(0, y, w, 1.5); }
  for (let q = 0; q < 4; q++) {
    const y = q * h / 4; g.fillStyle = '#6a4512'; g.fillRect(0, y, w, 5); g.fillRect(0, y + h / 4 - 5, w, 5);
    for (let i = 0; i < 64; i++) { g.fillStyle = '#3b2606'; g.fillRect(i * 16, y + 5, i % 8 ? 2 : 4, i % 8 ? (i % 4 ? 10 : 17) : 26); }
    for (let i = 0; i < 4; i++) word(g, label[(q * 4 + i) % label.length], 64 + i * 256, y + 40, 30, '#2e1c02');
  }
})));
const brassMat = (label = ZODIAC) => once('brassMat-' + label, () => { const t = gradTex(label); t.repeat.set(4, 1); return phys({ map: t, metalness: 0.9, roughness: 0.3, emissive: lin('#ffb84a'), emissiveMap: t, emissiveIntensity: 0.16, side: THREE.DoubleSide }); });
const M = {
  brass: () => once('m-brass', () => phys({ color: '#e0ac50', metalness: 1, roughness: 0.24, emissive: lin('#4a2e08'), emissiveIntensity: 0.5 })),
  dark: () => once('m-dark', () => phys({ color: '#8a5c22', metalness: 0.9, roughness: 0.42 })),
  wood: () => once('m-wood', () => phys({ color: '#6a321c', roughness: 0.4, clearcoat: 0.6 })),
  navy: () => once('m-navy', () => phys({ color: '#24336c', roughness: 0.55, side: THREE.DoubleSide })),
  lamp: () => once('m-lamp', () => new THREE.MeshStandardMaterial({ color: '#2a1c04', emissive: lin('#ffd27a'), emissiveIntensity: 2.6 })),
  window: () => once('m-window', () => new THREE.MeshStandardMaterial({ color: '#111', emissive: lin('#ffd98a'), emissiveIntensity: 1.5 })),
};

const solid = (g, m, p, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (p) o.position.set(...p); parent?.add(o); return o; };
const many = (g, m, list, parent) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { O.position.set(...q.p); O.rotation.set(...(q.r || [0, 0, 0])); if (Array.isArray(q.s)) O.scale.set(...q.s); else O.scale.setScalar(q.s ?? 1); O.updateMatrix(); o.setMatrixAt(i, O.matrix); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o;
};
// 断面が四角い帯の輪。軸は y
const band = (R, w, t, label, seg = 128) => new THREE.Mesh(new THREE.LatheGeometry([[R - w, -t], [R, -t], [R, t], [R - w, t], [R - w, -t]].map(([a, b]) => new THREE.Vector2(a, b)), seg), brassMat(label));
const torus = (R, r, m = M.brass(), seg = 96) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, seg), m); o.rotation.x = Math.PI / 2; return o; };
const rod = (a, b, r, m, parent) => { const d = V3(...b).sub(V3(...a)), o = solid(new THREE.CylinderGeometry(r, r, d.length(), 10), m, null, parent); o.position.set(...a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; };

// 輪の組。傾きを持つ台の中で、それぞれ自分の軸を回る。上の端は中心 + R を超えない
function armillary(parent, anim, c, R, list) {
  const root = new THREE.Group(); root.position.set(...c); parent.add(root);
  for (const [k, w, tx, tz, speed, label] of list) {
    const tilt = new THREE.Group(), spin = new THREE.Group(), o = band(R * k, w, w * 0.22, label);
    tilt.rotation.set(tx, 0, tz); o.castShadow = o.receiveShadow = true; spin.add(o);
    for (const s of [-1, 1]) solid(new THREE.SphereGeometry(w * (R > 5 ? 0.62 : 0.42), 14, 10), R > 5 ? M.lamp() : M.brass(), [s * (R * k - w / 2), 0, 0], spin);
    tilt.add(spin); root.add(tilt);
    anim.push((t) => { spin.rotation.y = t * speed; tilt.rotation.y = t * speed * 0.6; });
  }
  return root;
}

// ───── ガラスの星
const planetTex = (kind) => once('planet-' + kind, () => texture(canvas(1024, 512, (g, w, h) => {
  const r = rng(kind.length * 77 + 5);
  const blot = (n, cols, s0, s1, al = 1) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = s0 + r() * (s1 - s0); g.globalAlpha = al; for (const o of [-w, 0, w]) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(x + o, y, s * 1.6, s, 0, 0, TAU); g.fill(); } } g.globalAlpha = 1; };
  if (kind === 'mars') { g.fillStyle = '#c4502a'; g.fillRect(0, 0, w, h); blot(200, ['#8c2f14', '#e8793a', '#a83c1c'], 8, 40, 0.6); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 4 + r() ** 3 * 34; disc(g, x, y, s, '#7a2610'); ring(g, x, y, s, 3, '#f6ac6e'); } g.fillStyle = '#ffeede'; g.fillRect(0, 0, w, 34); }
  else if (kind === 'water') { g.fillStyle = '#1565c0'; g.fillRect(0, 0, w, h); blot(120, ['#1e86d8', '#0b4796', '#27b4c8'], 14, 60, 0.55); blot(34, ['#4fae7a', '#d8c478'], 8, 34, 0.9); blot(150, ['#ffffff'], 3, 16, 0.55); }
  else if (kind === 'moon') { g.fillStyle = '#efe8d4'; g.fillRect(0, 0, w, h); blot(60, ['#c9c0ac', '#d8d0bc'], 14, 55, 0.7); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, s = 3 + r() ** 3 * 30; disc(g, x, y, s, '#cbc2ac'); ring(g, x, y, s, 2.5, '#fffdf2'); } }
  else {
    const cols = kind === 'saturn' ? ['#f7dfa6', '#d99a4a', '#fff1cf', '#b8743a', '#e9c27a'] : ['#9a4fd8', '#e85ab4', '#4a2a9a', '#63d8e0', '#c87cf0'];
    for (let y = 0; y < h;) { const d = 8 + r() * 36; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * TAU * 3 + y) * 6); g.lineTo(w, h); g.lineTo(0, h); g.fill(); y += d; }
  }
})));
// ガラス球。表にうわぐすりの照り、中からうっすら光る
const globe = (kind, R, glow) => solid(new THREE.SphereGeometry(R, 48, 32), phys({ map: planetTex(kind), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: lin('#ffffff'), emissiveMap: planetTex(kind), emissiveIntensity: glow }));
// 真ちゅうの柱と子午環に載った星
function orrery(parent, anim, c, R, kind, glow, rings) {
  const o = new THREE.Group(); o.position.set(...c); parent.add(o);
  const p = globe(kind, R, glow); p.rotation.z = 0.3; o.add(p); anim.push((t) => { p.rotation.y = t * 0.16; });
  const mer = torus(R * 1.14, R * 0.035); mer.rotation.set(0, Math.PI / 4, 0.3); o.add(mer);
  rod([0, -R * 1.15, 0], [0, GROUND - c[1], 0], R * 0.07, M.dark(), o);
  solid(new THREE.CylinderGeometry(R * 0.16, R * 0.34, R * 0.3, 20), M.brass(), [0, -R * 1.25, 0], o);
  for (const [k, w, tx, tz, speed] of rings) {
    const tilt = new THREE.Group(), q = band(R * k, w, 0.045, ZODIAC, 96); tilt.rotation.set(tx, 0, tz); tilt.add(q); o.add(tilt);
    const bead = solid(new THREE.SphereGeometry(R * 0.12, 16, 12), M.brass(), null, tilt);
    anim.push((t) => { q.rotation.y = t * speed; bead.position.set(Math.cos(t * speed * 2) * R * (k + 0.14), 0, Math.sin(t * speed * 2) * R * (k + 0.14)); });
  }
  return o;
}

// ───── 各所の眺め
function observatory(g, anim) {
  // 開いた円屋根の部屋。壁は画面の奥側だけ立てる
  const cx = 2, cz = 2, R = 6.4, a0 = Math.PI * 0.9, a1 = Math.PI * 1.62, at = (a, q, y) => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q];
  // 壁は低めに縮めて、始めの画面に天辺まで入れる
  const wall = new THREE.Group(); wall.scale.y = 0.58; wall.position.y = 12 * 0.42; g.add(wall);
  const n = 9, posts = [], wins = [], frames = [], shelves = [], books = [], knobs = [], r = rng(31);
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; posts.push({ p: at(a, R, 13.9), s: [1, 1, 1] }); knobs.push({ p: at(a, R, 16.75) }); }
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i + 0.5) / n, len = R * (a1 - a0) / n, face = [0, -a - Math.PI / 2, 0];
    solid(new THREE.BoxGeometry(len * 1.02, 4.4, 0.16), M.navy(), at(a, R + 0.08, 14.2), wall).rotation.set(...face);
    if (i % 2) {
      wins.push({ p: at(a, R - 0.04, 15.35), r: face });
      frames.push({ p: at(a, R - 0.08, 15.35), r: face });
    } else for (let j = 0; j < 3; j++) {
      shelves.push({ p: at(a, R - 0.2, 14.3 + j * 0.72), r: face, s: [len * 0.82, 0.08, 0.34] });
      for (let b = -0.36; b < 0.36; b += 0.085) { const h = 0.34 + r() * 0.24, pos = at(a, R - 0.18, 14.34 + j * 0.72 + h / 2); books.push({ p: [pos[0] - Math.sin(a) * b * len, pos[1], pos[2] + Math.cos(a) * b * len], r: face, s: [0.15, h, 0.22], c: ['#a8392c', '#2e6a5a', '#c8993e', '#4a3a8a', '#7a4a2a'][Math.floor(r() * 5)] }); }
    }
  }
  many(new THREE.CylinderGeometry(0.13, 0.17, 5.4, 10), M.brass(), posts, wall);
  many(new THREE.SphereGeometry(0.2, 14, 10), M.lamp(), knobs, wall);
  const arch = new THREE.Shape(); arch.moveTo(-0.45, -0.75); arch.lineTo(0.45, -0.75); arch.lineTo(0.45, 0.35); arch.absarc(0, 0.35, 0.45, 0, Math.PI); arch.closePath();
  const sky = once('m-pane', () => { const t = texture(canvas(128, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1a2a78'); q.addColorStop(1, '#5a7ad8'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) star(c, r() * w, r() * h * 0.8, 1.5 + r() * 4, '#fff6d0'); disc(c, w * 0.62, h * 0.3, 17, '#fff0b8'); disc(c, w * 0.53, h * 0.27, 15, '#203488'); })); t.repeat.set(1 / 0.9, 1 / 1.6); t.offset.set(0.5, 0.47); return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); });
  many(new THREE.ShapeGeometry(arch, 16), sky, wins, wall);
  const hollow = new THREE.Shape(); hollow.moveTo(-0.55, -0.85); hollow.lineTo(0.55, -0.85); hollow.lineTo(0.55, 0.35); hollow.absarc(0, 0.35, 0.55, 0, Math.PI); hollow.closePath(); hollow.holes.push(arch);
  many(new THREE.ExtrudeGeometry(hollow, { depth: 0.1, bevelEnabled: false }), M.brass(), frames, wall);
  many(new THREE.BoxGeometry(1, 1, 1), M.wood(), shelves, wall);
  many(new THREE.BoxGeometry(1, 1, 1), once('m-book', () => phys({ roughness: 0.6 })), books, wall);
  for (const [y, rr] of [[16.55, 0.11], [12, 0.16]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(R, rr, 8, 60, a1 - a0), M.brass()); q.rotation.set(Math.PI / 2, 0, a0); q.position.set(cx, y, cz); wall.add(q); }

  // 回廊の床。始めの床より一段低い木の輪
  const deck = new THREE.Mesh(new THREE.RingGeometry(3.2, R, 40, 1, -a1, a1 - a0), once('m-deck', () => phys({ map: texture(canvas(256, 256, (c, w) => { c.fillStyle = '#8a4a26'; c.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#a05c30' : '#733a1c'; c.fillRect(i * 32, 0, 29, w); } })), roughness: 0.45, clearcoat: 0.5 }))); deck.rotation.x = -Math.PI / 2; deck.position.set(cx, 12.05, cz); deck.receiveShadow = true; g.add(deck);

  celestial(g, anim, [-6.6, 13, 7.4], 1.25);
  celestial(g, anim, [6.8, 14.4, -7.6], 0.95);

  // 部屋の主の天球儀
  const c = [-2.2, 14.2, 3.4];
  solid(new THREE.CylinderGeometry(0.35, 0.8, 1.2, 24), M.wood(), [c[0], 12.6, c[2]], g);
  const horizon = band(1.95, 0.34, 0.07); horizon.position.set(c[0], c[1] - 0.1, c[2]); g.add(horizon);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; rod([c[0], 12.9, c[2]], [c[0] + Math.cos(a) * 1.7, c[1] - 0.1, c[2] + Math.sin(a) * 1.7], 0.07, M.brass(), g); }
  armillary(g, anim, c, 1.75, [[1, 0.16, 1.57, 0, 0.12], [0.86, 0.15, 0.4, 0.3, -0.22], [0.72, 0.13, -0.8, 0.5, 0.34]]);
  const earth = globe('water', 0.55, 0.45); earth.position.set(...c); g.add(earth); anim.push((t) => { earth.rotation.y = t * 0.3; });
  rod([c[0] - 0.7, c[1] - 1.8, c[2]], [c[0] + 0.7, c[1] + 1.8, c[2]], 0.04, M.brass(), g);

  // 望遠鏡
  const tel = new THREE.Group(); tel.position.set(1.4, 14.7, -2.6); g.add(tel);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; rod([1.4, 14.5, -2.6], [1.4 + Math.cos(a) * 1.1, 12.05, -2.6 + Math.sin(a) * 1.1], 0.09, M.wood(), g); }
  const tube = new THREE.Group(); tel.add(tube);
  const part = (r0, r1, len, y, m) => solid(new THREE.CylinderGeometry(r0, r1, len, 24), m, [0, y, 0], tube);
  part(0.33, 0.27, 2.2, 0.5, M.brass()); part(0.4, 0.4, 0.3, 1.7, M.dark()); part(0.19, 0.19, 0.9, -1, M.wood()); part(0.12, 0.12, 0.4, -1.6, M.dark());
  for (const y of [-0.5, 0.5, 1.45]) { const q = torus(0.35, 0.05); q.position.y = y; tube.add(q); }
  solid(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: '#9fd8ff', side: THREE.DoubleSide }), [0, 1.87, 0], tube).rotation.x = -Math.PI / 2;
  anim.push((t) => { tube.rotation.set(-0.75 + Math.sin(t * 0.21) * 0.08, 0, -0.55 + Math.sin(t * 0.13) * 0.14); });
}

function marsView(g, anim, r) {
  orrery(g, anim, [8.6, 11.8, -5.4], 2.4, 'mars', 0.32, [[1.55, 0.22, 0.35, 0.25, 0.2]]);
  // 浮かぶガラスの天球。星座を金で描き、子午環と地平環に載せる
  for (const [x, y, z, R] of [[12.6, 12.2, -3.4, 0.9], [18, 11.4, -1.5, 1.25], [4.6, 9.5, 5.6, 0.85], [19.5, 9, 4.6, 0.8], [15.8, 13, -5, 0.6]]) celestial(g, anim, [x, y, z], R);
}

const starGlass = () => once('starGlass', () => {
  const map = texture(canvas(1024, 512, (c, w, h) => {
    const q = rng(61), q0 = c.createLinearGradient(0, 0, 0, h); q0.addColorStop(0, '#0d1c58'); q0.addColorStop(0.5, '#1c3f9a'); q0.addColorStop(1, '#0d1c58'); c.fillStyle = q0; c.fillRect(0, 0, w, h);
    for (let i = 0; i <= 12; i++) line(c, [[i * w / 12, 0], [i * w / 12, h]], 2, 'rgba(232,183,82,.55)');
    for (const v of [0.25, 0.5, 0.75]) line(c, [[0, v * h], [w, v * h]], v === 0.5 ? 9 : 2.5, '#e8b752');
    for (let n = 0; n < 16; n++) { let x = 40 + q() * (w - 80), y = 60 + q() * (h - 120); const pts = [[x, y]]; for (let i = 0; i < 4; i++) { x += (q() - 0.3) * 70; y += (q() - 0.5) * 70; pts.push([x, y]); } line(c, pts, 2.5, '#ffd985'); for (const [u, v] of pts) star(c, u, v, 7 + q() * 9, '#fff4cc'); }
    for (let i = 0; i < 260; i++) disc(c, q() * w, q() * h, 0.8 + q() * 2, '#cfe0ff');
  }));
  return phys({ map, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.55 });
});
function celestial(g, anim, c, R) {
  const o = new THREE.Group(); o.position.set(...c); g.add(o);
  const ball = solid(new THREE.SphereGeometry(R, 32, 24), starGlass(), null, o);
  const mer = torus(R * 1.14, R * 0.06, M.brass(), 48); mer.rotation.set(0, Math.PI / 4, 0.25); o.add(mer);
  o.add(torus(R * 1.24, R * 0.07, M.brass(), 48));
  solid(new THREE.CylinderGeometry(R * 0.08, R * 0.08, R * 0.7, 10), M.brass(), [0, -R * 1.45, 0], o);
  solid(new THREE.CylinderGeometry(R * 0.3, R * 0.55, R * 0.3, 20), M.brass(), [0, -R * 1.85, 0], o);
  solid(new THREE.SphereGeometry(R * 0.14, 12, 8), M.lamp(), [0, R * 1.3, 0], o);
  anim.push((t) => { ball.rotation.y = t * 0.2 + c[0]; o.position.y = c[1] + Math.sin(t * 0.7 + c[0]) * 0.2; });
}

function saturnView(g, anim, r) {
  const o = orrery(g, anim, [3.4, 9.6, 9.8], 2.1, 'saturn', 0.3, []);
  const rings = new THREE.Group(); rings.rotation.set(0.28, 0, 0.3); o.add(rings);
  const tex = once('ringTex', () => texture(canvas(1024, 8, (c, w, h) => { const q = rng(4); for (let x = 0; x < w; x += 6) { c.fillStyle = `rgba(${['255,236,190', '224,170,90', '180,226,248', '255,252,240'][Math.floor(q() * 4)]},${x % 90 < 8 ? 0 : 0.45 + q() * 0.55})`; c.fillRect(x, 0, 6, h); } })));
  const flat = new THREE.RingGeometry(2.6, 4.3, 128, 1), uv = flat.attributes.uv, pos = flat.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - 2.6) / 1.7, 0.5);
  const sheet = new THREE.Mesh(flat, phys({ map: tex, transparent: true, side: THREE.DoubleSide, roughness: 0.3, depthWrite: false, emissive: lin('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.25 })); sheet.rotation.x = -Math.PI / 2; sheet.userData.fx = true; rings.add(sheet);
  rings.add(torus(4.36, 0.05), torus(2.55, 0.04));
  const bits = []; for (let i = 0; i < 90; i++) { const a = r() * TAU, q = 2.7 + r() * 1.6; bits.push({ p: [Math.cos(a) * q, (r() - 0.5) * 0.14, Math.sin(a) * q], r: [r() * 3, r() * 3, 0], s: 0.04 + r() * 0.09 }); }
  const ice = many(new THREE.OctahedronGeometry(1), once('m-ice', () => phys({ color: '#e8fbff', roughness: 0.05, metalness: 0.2, emissive: lin('#6ab8e0'), emissiveIntensity: 0.5 })), bits, rings);
  anim.push((t) => { ice.rotation.y = t * 0.09; });
  // 床のまわりに浮かぶ氷の結晶
  for (const [x, y, z] of [[18.4, 12.2, 6], [19.2, 11, 11.5], [8.2, 12.6, 6.4], [8.6, 11.4, 13]]) {
    const q = new THREE.Group(), list = [];
    for (let i = 0; i < 7; i++) list.push({ p: [(r() - 0.5) * 1.1, (r() - 0.5) * 0.8, (r() - 0.5) * 1.1], r: [(r() - 0.5) * 1, r() * 3, (r() - 0.5) * 1], s: [0.14 + r() * 0.12, 0.45 + r() * 0.55, 0.14 + r() * 0.12] });
    many(new THREE.OctahedronGeometry(1), ice.material, list, q); q.position.set(x, y, z); g.add(q); anim.push((t) => { q.position.y = y + Math.sin(t * 0.8 + x) * 0.25; q.rotation.y = t * 0.14 + z; });
  }
}

function waterView(g, anim, r) {
  orrery(g, anim, [5.6, 5.2, 19.6], 3, 'water', 0.36, [[1.45, 0.24, 0.3, 0.35, 0.16], [1.75, 0.12, -0.5, 0.1, -0.24]]);
  // 泡のようなガラス玉が昇る
  const bubbles = []; for (let i = 0; i < 46; i++) bubbles.push([7 + r() * 5, -4 + r() * 10, 14 + r() * 13, 0.08 + r() * 0.22, r() * 10]);
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), phys({ color: '#b8f4ff', roughness: 0.02, transparent: true, opacity: 0.45, clearcoat: 1, depthWrite: false, emissive: lin('#2a8ab0'), emissiveIntensity: 0.6 }), bubbles.length);
  im.frustumCulled = false; im.userData.fx = true; g.add(im);
  anim.push((t) => { for (let i = 0; i < bubbles.length; i++) { const [x, y, z, s, p] = bubbles[i]; O.position.set(x + Math.sin(t * 0.7 + p) * 0.2, -4 + ((y + 4 + t * (0.3 + s)) % 11), z); O.rotation.set(0, 0, 0); O.scale.setScalar(s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); } im.instanceMatrix.needsUpdate = true; });
}

function nebulaView(g, anim, r) {
  const puff = once('puffTex', () => texture(canvas(256, 256, (c, w) => { for (let i = 0; i < 40; i++) { const x = 70 + r() * 116, y = 70 + r() * 116, s = 24 + r() * 46, q = c.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); } })));
  const cam = V3(1, 0.98, 1).normalize();
  for (const [x, y, z, s, col] of [[14, 3, 27, 9, '#c040b0'], [20, 4, 19, 8, '#5a50e0'], [24, 2, 30, 10, '#30a0c8'], [11, 0, 31, 9, '#8040d0'], [22, -1, 16, 8, '#d05090'], [17, 1, 33, 8, '#6a48d8']]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: puff, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }));
    m.position.set(x, y, z); m.lookAt(V3(x, y, z).add(cam)); m.userData.fx = true; g.add(m);
    const spin = m.quaternion.clone(), turn = new THREE.Quaternion(), axis = V3(0, 0, 1);
    anim.push((t) => { m.quaternion.copy(spin).multiply(turn.setFromAxisAngle(axis, t * 0.03 * (x % 2 ? 1 : -1))); });
  }
  // 紫水晶の群れ
  const crystal = once('m-amethyst', () => phys({ color: '#b070ff', roughness: 0.06, metalness: 0.25, clearcoat: 1, emissive: lin('#6a20c0'), emissiveIntensity: 0.8, flatShading: true }));
  const list = [];
  for (const [x, y, z] of [[13.4, 6.8, 29.6], [23.4, 7.6, 30.4], [16.4, 6, 31.6], [10, 6.4, 26.4], [25.8, 7, 17.4]]) for (let i = 0; i < 9; i++) { const s = 0.2 + r() * 0.24; list.push({ c: ['#e8c0ff', '#a868f0', '#6a30c8', '#c890ff', '#5a58d8'][i % 5], p: [x + (r() - 0.5) * 1.5, y + r() * 0.5, z + (r() - 0.5) * 1.5], r: [(r() - 0.5) * 1.1, r() * 3, (r() - 0.5) * 1.1], s: [s, s * (2.6 + r() * 2), s] }); }
  many(new THREE.OctahedronGeometry(1), crystal, list, g);
  for (const [x, y, z] of [[13.4, 6.8, 29.6], [23.4, 7.6, 30.4], [16.4, 6, 31.6], [10, 6.4, 26.4], [25.8, 7, 17.4]]) { const q = torus(0.95, 0.09, M.brass(), 40); q.position.set(x, y + 0.1, z); g.add(q); const b = torus(0.5, 0.07, M.brass(), 32); b.position.set(x, y - 0.6, z); g.add(b); rod([x, y - 0.6, z], [x, GROUND, z], 0.07, M.dark(), g); }
  orrery(g, anim, [13.2, 4.6, 31.6], 1.5, 'nebula', 0.5, [[1.6, 0.16, 0.5, -0.3, 0.3]]);
  // 彗星。星雲の下を回り続ける
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#cfefff'), emissiveIntensity: 3.5 })); g.add(head);
  const tail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#7ac8ff', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), 24); tail.frustumCulled = false; tail.userData.fx = true; g.add(tail);
  const path = (t, v) => v.set(19.5 + Math.cos(t * 0.55) * 7.5, 6.4 + Math.sin(t * 1.1) * 1.2, 23.5 + Math.sin(t * 0.55) * 7.5);
  anim.push((t) => { path(t, head.position); for (let i = 0; i < 24; i++) { path(t - (i + 1) * 0.07, O.position); O.rotation.set(0, 0, 0); O.scale.setScalar(0.22 * (1 - i / 24)); O.updateMatrix(); tail.setMatrixAt(i, O.matrix); } tail.instanceMatrix.needsUpdate = true; });
}

// ───── 引力の穴。床の渦の筋と星くずが中心ほど速く流れこむ。当たりと引く力は level のまま
const HOLE_FLOOR = 10.2;
function vortex(m, anim) {
  const o = new THREE.Group(), lift = HOLE_FLOOR - m.y, r = rng(91);
  o.position.set(m.x, m.y, m.z);
  o.add(new THREE.Mesh(new THREE.SphereGeometry(m.r, 48, 32), new THREE.MeshBasicMaterial({ color: '#000', fog: false })));
  const u = { t: { value: 0 } };
  const flow = (frag, blending) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending,
    vertexShader: 'varying vec2 p;void main(){vec4 q=modelMatrix*vec4(position,1.);vec4 c=modelMatrix*vec4(0.,0.,0.,1.);p=(q-c).xz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: 'varying vec2 p;uniform float t;void main(){float r=length(p),a=atan(p.y,p.x);float ph=pow(r,1.5)*2.3+t*6.;' + frag + '}' });
  // 床の上の渦。穴の四角は抜く
  const top = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), flow('if(max(abs(p.x),abs(p.y))<1.5)discard;float w=.5+.5*sin(a*3.+ph);float w2=.5+.5*sin(a*7.+ph*1.7+2.);float k=pow(w,3.)*.85+pow(w2,8.)*.5;float near=smoothstep(5.6,1.5,r);vec3 lane=vec3(.015,0.,.05);vec3 hot=mix(vec3(.55,.16,1.1),vec3(2.6,.75,1.5),near*near);hot=mix(hot,vec3(3.,2.2,1.6),smoothstep(2.4,1.5,r));float edge=smoothstep(4.5,3.9,max(abs(p.x),abs(p.y)));gl_FragColor=vec4(mix(lane,hot,k),(.35+.5*near)*edge);', THREE.NormalBlending));
  top.rotation.x = -Math.PI / 2; top.position.y = lift + 0.014; top.userData.fx = true; o.add(top);
  // 穴の中の降着の渦
  const pit = new THREE.Mesh(new THREE.RingGeometry(m.r * 1.02, 2.1, 96, 6), flow('float k=smoothstep(2.1,1.1,r)*smoothstep(.71,.86,r);float w=.55+.45*sin(a*3.+ph*1.6)+.2*sin(a*8.+ph*2.6);vec3 c=mix(vec3(1.3,.2,1.5),vec3(3.4,2.3,1.6),smoothstep(1.5,.85,r));gl_FragColor=vec4(c*k*max(w,0.),1.);', THREE.AdditiveBlending));
  pit.rotation.x = -Math.PI / 2; pit.position.y = 0.04; pit.userData.fx = true; o.add(pit);
  anim.push((t) => { u.t.value = t; });
  // 吸いこまれる星くずと光の尾
  const N = 170, seed = [...Array(N)].map(() => [r() * TAU, r(), 3 + r() * 2.6, 0.12 + r() * 0.12, 0.05 + r() * 0.75]);
  const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), N), col = new THREE.Color();
  for (let i = 0; i < N; i++) im.setColorAt(i, col.set(['#ffd9ff', '#8fe8ff', '#ffc080', '#c890ff'][i % 4]).multiplyScalar(1.8));
  im.frustumCulled = false; im.userData.fx = true; o.add(im);
  const at = (q, k, v) => { const rr = 0.55 + (q[2] - 0.55) * Math.sqrt(1 - k), a = q[0] - 5.5 * k * k; return v.set(Math.cos(a) * rr, lift + 0.06 + q[4] * (1 - k) - Math.max(0, 1.7 - rr) * 0.75, Math.sin(a) * rr); };
  const next = V3(0, 0, 0), dir = V3(0, 0, 0), Z = V3(0, 0, 1);
  anim.push((t) => {
    for (let i = 0; i < N; i++) {
      const q = seed[i], k = (q[1] + t * q[3] * 1.6) % 1;
      at(q, k, O.position); dir.copy(at(q, Math.min(1, k + 0.012), next)).sub(O.position);
      const len = dir.length(), s = Math.min(1, k * 6) * (1 - k * k * k * k);
      O.quaternion.setFromUnitVectors(Z, dir.normalize()); O.scale.set(0.035 * s, 0.035 * s, (0.05 + len * 2.6) * s); O.updateMatrix(); im.setMatrixAt(i, O.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  // 引力の届く範囲。内へ縮む輪
  const reach = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), new THREE.MeshBasicMaterial({ color: '#ff9ae0', transparent: true, side: THREE.DoubleSide, depthWrite: false })); reach.rotation.x = -Math.PI / 2; reach.position.y = lift + 0.03; reach.userData.fx = true; o.add(reach);
  anim.push((t) => { const k = 1 - (t * 0.5 % 1); reach.scale.setScalar(m.r + (m.range - m.r) * k * k); reach.material.opacity = Math.sin(k * Math.PI) * 0.5; });
  return o;
}

// ───── 場所ごとの空。足もとの雲と遠くの物、霞の色
const SKY_AT = [[2, 2, '#161c48'], [9, 1, '#54180a'], [13.5, 8, '#1a1248'], [13.5, 18, '#06427c'], [19.5, 24, '#2c0a4c'], [27, 23, '#342208'], [31.5, 40, '#121c54']].map(([x, z, c]) => [x, z, lin(c)]);
const CAM_OFF = [14.45, 14.2, 14.45];
// 玉が (bx,by,bz) にいるとき、画面の右へ right・上へ up の床の点に重なる、高さ y の点
const under = (bx, by, bz, right, up, y) => {
  const c = [bx + CAM_OFF[0], by + CAM_OFF[1], bz + CAM_OFF[2]], f = [bx + (right - up) * 0.707, by, bz - (right + up) * 0.707], s = (c[1] - y) / (c[1] - f[1]);
  return c.map((v, i) => v + (f[i] - v) * s);
};
// 月の坂の右手。満ち欠けする八つの月が、大きな月のまわりを巡る
function phaseWheel(g, anim) {
  const c = under(31.4, 10.5, 26.6, 6.4, 0.2, 3), cam = V3(1, 0.98, 1).normalize(), R = 3.3;
  orrery(g, anim, c, 1.55, 'moon', 0.3, []).children[0].material.color.set('#ffe6b0');
  const face = new THREE.Group(); face.position.set(...c); face.lookAt(V3(...c).add(cam)); g.add(face);
  for (const q of [R, R - 0.32]) solid(new THREE.TorusGeometry(q, 0.06, 8, 96), M.brass(), null, face);
  const wheel = new THREE.Group(); face.add(wheel);
  const moons = Array.from({ length: 8 }, (_, i) => {
    const map = texture(canvas(128, 128, (x) => { const p = i / 8, lit = '#ffe29a', dark = '#2c3a78', k = Math.cos(p * TAU); disc(x, 64, 64, 60, dark); x.fillStyle = lit; x.beginPath(); x.arc(64, 64, 56, -Math.PI / 2, Math.PI / 2, p > 0.5); x.ellipse(64, 64, 56 * Math.abs(k), 56, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (p <= 0.5)); x.fill(); ring(x, 64, 64, 60, 6, '#d9ae58'); }));
    const m = solid(new THREE.CircleGeometry(0.56, 40), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.25, 1.25, 1.25), transparent: true, fog: false }), null, wheel), a = i / 8 * TAU;
    m.userData.fx = true; m.position.set(Math.sin(a) * (R - 0.16), Math.cos(a) * (R - 0.16), 0.12); return m;
  });
  anim.push((t) => { wheel.rotation.z = -t * 0.12; for (let i = 0; i < 8; i++) moons[i].rotation.z = t * 0.12; });
}
function skies(g, anim, r) {
  const soft = once('softTex', () => texture(canvas(256, 256, (c, w) => { const q = rng(8); for (let i = 0; i < 70; i++) { const x = 60 + q() * 136, y = 60 + q() * 136, s = 14 + q() * 44, h = c.createRadialGradient(x, y, 0, x, y, s); h.addColorStop(0, 'rgba(255,255,255,.22)'); h.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = h; c.fillRect(0, 0, w, w); } })));
  const cam = V3(1, 0.98, 1).normalize();
  const card = (map, p, w, h, color, opacity, roll = 0, blending = THREE.AdditiveBlending) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, fog: false, blending }));
    m.position.set(...p); m.lookAt(V3(...p).add(cam)); m.rotateZ(roll); m.userData.fx = true; g.add(m); return m;
  };
  // 赤い星: 砂ぼこりの嵐
  const storm = once('stormTex', () => texture(canvas(512, 256, (c, w, h) => {
    const q = rng(33);
    for (let i = 0; i < 220; i++) { const u = (q() + q()) / 2, x = u * w, y = h / 2 + (q() + q() - 1) * 70 + Math.sin(u * 9) * 14, sx = 24 + q() * 56; c.save(); c.translate(x, y); c.scale(1, 0.18 + q() * 0.2); const gr = c.createRadialGradient(0, 0, 0, 0, 0, sx); gr.addColorStop(0, `rgba(255,255,255,${0.26 * Math.sin(u * Math.PI)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(-sx, -sx, sx * 2, sx * 2); c.restore(); }
  })));
  for (const [ri, up, y, s, col, al] of [[-7, 3, 1, 13, '#b8421a', 0.8], [4, 6, -1, 15, '#8c2a10', 0.85], [8, -2, 2, 11, '#d86a28', 0.6], [-4, -5, 0, 12, '#a03414', 0.7]]) card(storm, under(8.5, 15, 2, ri, up, y), s * 2.1, s, col, al, 0.3 + ri * 0.025, THREE.NormalBlending);
  const grit = [], gc = [];
  for (let i = 0; i < 700; i++) { const p = under(8.5, 15, 2, (r() - 0.5) * 24, (r() - 0.5) * 18, 1 + r() * 9); grit.push(...p); const k = 0.6 + r(); gc.push(1.6 * k, 0.55 * k, 0.2 * k); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(grit, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
  const dustPts = new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, fog: false, transparent: true, opacity: 0.8, depthWrite: false })); dustPts.userData.fx = true; g.add(dustPts);
  anim.push((t) => { dustPts.position.set(Math.sin(t * 0.25) * 0.8, Math.sin(t * 0.4) * 0.2, -Math.sin(t * 0.25) * 0.8); });
  // 環の星: 天の川と尾を引く彗星
  const milky = texture(canvas(1024, 256, (c, w, h) => {
    const q = rng(12);
    for (let i = 0; i < 260; i++) { const x = q() * w, y = h / 2 + (q() + q() - 1) * 60 + Math.sin(x / 130) * 18, s = 14 + q() * 46, gr = c.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${['190,200,255', '255,214,190', '150,120,240'][i % 3]},${0.2 * Math.sin(x / w * Math.PI)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - s, y - s, s * 2, s * 2); }
    for (let i = 0; i < 2200; i++) { const x = q() * w, y = h / 2 + (q() + q() + q() - 1.5) * 90 + Math.sin(x / 130) * 18; c.globalAlpha = Math.sin(x / w * Math.PI); disc(c, x, y, 0.5 + q() ** 5 * 2.6, i % 4 ? '#eef2ff' : '#ffe0a8'); }
    c.globalAlpha = 1; for (let i = 0; i < 16; i++) star(c, w * (0.15 + q() * 0.7), h / 2 + (q() - 0.5) * 110, 5 + q() * 9, '#fff6d8', 4, 0.16);
  }));
  card(milky, under(12.5, 15, 8, -6.5, -0.5, 0), 36, 11, new THREE.Color(1.8, 1.8, 2), 1, 0.95);
  card(soft, under(12.5, 15, 8, -9, -3, -1), 16, 12, '#4a38b0', 0.55);
  const tailTex = texture(canvas(512, 64, (c, w, h) => { for (let i = 0; i < 90; i++) { const q = rng(i + 3), y = h / 2 + (q() - 0.5) * 22, gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.12)'); c.strokeStyle = gr; c.lineWidth = 1 + q() * 3; c.beginPath(); c.moveTo(q() * w * 0.5, h / 2 + (y - h / 2) * 2.2); c.lineTo(w - 20, y * 0.25 + h * 0.375); c.stroke(); } const gr = c.createRadialGradient(w - 22, h / 2, 0, w - 22, h / 2, 20); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(w - 44, 0, 44, h); }));
  for (const [ri, up, y, len, roll, col, speed, phase] of [[-6.8, 1.5, 6, 8.5, -0.5, '#bfe8ff', 0.09, 0.45], [-4.5, -4, 4, 5.5, -0.42, '#ffd8a0', 0.13, 0.1], [7.6, 4.8, 3, 6, -0.6, '#d8c8ff', 0.07, 0.7]]) {
    const home = under(12.5, 15, 8, ri, up, y), m = card(tailTex, home, len, len / 7, col, 1, roll), go = V3(1, 0, 0).applyQuaternion(m.quaternion);
    anim.push((t) => { const k = (t * speed + phase) % 1; m.position.set(...home).addScaledVector(go, (k - 0.5) * 6); m.material.opacity = Math.min(1, Math.sin(k * Math.PI) * 1.8); });
  }
  // 水の星: 青い光の網と立ちのぼる光
  const caustic = texture(canvas(512, 512, (c, w) => {
    const q = rng(21), pts = [...Array(70)].map(() => [q() * w, q() * w]);
    c.strokeStyle = 'rgba(190,240,255,.5)';
    for (const [x, y] of pts) { const fade = Math.max(0, 1 - Math.hypot(x - w / 2, y - w / 2) / (w * 0.46)); c.globalAlpha = fade; c.lineWidth = 2 + q() * 4; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, s = 30 + Math.sin(a * 3 + x) * 9; c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } c.stroke(); }
  }));
  const net = [card(caustic, under(13.5, 11, 19, -6, 0, -2), 24, 24, '#2aa8e8', 0.65), card(caustic, under(13.5, 11, 19, 6, -2, -3), 22, 22, '#38d8d0', 0.45, 1.3)];
  anim.push((t) => { for (let i = 0; i < net.length; i++) { net[i].rotateZ((i ? -0.0006 : 0.0008)); net[i].scale.setScalar(1 + Math.sin(t * 0.6 + i * 2) * 0.06); } });
  for (const [ri, up, y, s, col] of [[-7, -1, -4, 16, '#0868c0'], [7, 2, -3, 14, '#08a0b8']]) card(soft, under(13.5, 11, 19, ri, up, y), s, s, col, 0.7);
  const beam = texture(canvas(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.4, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h); }));
  for (let i = 0; i < 5; i++) { const m = card(beam, under(13.5, 11, 19, -9 + i * 1.5 + (i > 2 ? 9 : 0), 1, -1), 1 + r(), 16, '#48c8ff', 0.3, -0.35); anim.push((t) => { m.material.opacity = 0.2 + Math.sin(t * 0.9 + i * 2.1) * 0.13; }); }
}

// 見せ場の大きな天球儀
function greatSphere(g, anim) {
  const c = [15.6, 2.4, 10], R = 7.6;
  armillary(g, anim, c, R, [
    [1, 0.62, 0.12, 0.08, 0.05], [0.9, 0.55, 1.45, 0.2, -0.08, '春夏秋冬'], [0.79, 0.5, 0.42, -0.3, 0.11], [0.68, 0.34, -1.0, 0.5, -0.15, '東南西北'], [0.56, 0.3, 1.0, 1.0, 0.19],
  ]);
  const sun = globe('saturn', 1.7, 0.95); sun.position.set(...c); g.add(sun); anim.push((t) => { sun.rotation.y = t * 0.2; });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(R * 1.04, 48, 32), new THREE.MeshBasicMaterial({ map: texture(canvas(1024, 512, (x, w, h) => {
    const q = rng(71);
    for (let i = 0; i <= 12; i++) line(x, [[i * w / 12, h * 0.08], [i * w / 12, h * 0.92]], 1.5, 'rgba(150,190,255,.4)');
    for (const v of [0.2, 0.35, 0.5, 0.65, 0.8]) line(x, [[0, v * h], [w, v * h]], v === 0.5 ? 4 : 1.5, 'rgba(150,190,255,.45)');
    for (let n = 0; n < 34; n++) { let px = 40 + q() * (w - 80), py = 50 + q() * (h - 100); const pts = [[px, py]]; for (let i = 0; i < 4; i++) { px += (q() - 0.3) * 56; py += (q() - 0.5) * 56; pts.push([px, py]); } line(x, pts, 1.5, 'rgba(255,217,133,.8)'); for (const [u, v] of pts) star(x, u, v, 5 + q() * 8, '#fff4cc'); }
  })), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  shell.position.set(...c); shell.rotation.z = 0.4; shell.userData.fx = true; g.add(shell); anim.push((t) => { shell.rotation.y = -t * 0.04; });
  rod([c[0] - R * 0.36, c[1] - R * 0.92, c[2]], [c[0] + R * 0.36, c[1] + R * 0.92, c[2]], 0.14, M.brass(), g);
  rod([c[0], c[1] - 1.7, c[2]], [c[0], GROUND, c[2]], 0.4, M.dark(), g);
  solid(new THREE.CylinderGeometry(1, 2.4, 1.6, 32), M.brass(), [c[0], GROUND + 0.8, c[2]], g);
}

function dialView(g, anim) {
  // 目盛り盤の下で噛み合う歯車
  const gear = (R, teeth) => {
    const s = new THREE.Shape(); for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * TAU, q = (i & 3) < 2 ? R : R * 0.88; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, h = new THREE.Path(); h.absarc(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * 0.2, 0, TAU); s.holes.push(h); }
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }); e.rotateX(-Math.PI / 2); return e;
  };
  for (const [x, y, z, R, v] of [[26.5, 8.4, 23.5, 2.5, 0.18], [30.4, 7.6, 20.4, 2, -0.22], [23.2, 6.6, 33.4, 2.2, 0.2], [26.4, 6.2, 31, 1.6, -0.3], [24.2, 5, 18.2, 2.8, -0.14]]) {
    const o = solid(gear(R, Math.round(R * 11)), M.brass(), [x, y, z], g); anim.push((t) => { o.rotation.y = t * v; });
    rod([x, y, z], [x, GROUND, z], 0.18, M.dark(), g);
  }
}

function moonCity(g, anim, r) {
  const wall = once('m-pillar', () => phys({ roughness: 0.32, clearcoat: 0.6, map: texture(canvas(256, 512, (c, w, h) => {
    const q = rng(17), v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#e6e2f4'); v.addColorStop(0.45, '#aab0da'); v.addColorStop(1, '#4a549a'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { let x = q() * w, y = q() * h; const pts = [[x, y]]; for (let j = 0; j < 5; j++) { x += (q() - 0.5) * 40; y += q() * 30; pts.push([x, y]); } line(c, pts, 1 + q() * 2, `rgba(${q() < 0.5 ? '255,255,255' : '62,70,130'},.45)`); }
    for (let i = 0; i < 8; i++) line(c, [[i * 32, 0], [i * 32, h]], 2, 'rgba(70,76,136,.55)');
    for (let y = 30; y < h; y += 78) { c.fillStyle = '#1f2b66'; c.fillRect(0, y, w, 17); c.fillStyle = '#e0b256'; c.fillRect(0, y - 4, w, 4); c.fillRect(0, y + 17, w, 4); for (let x = 16; x < w; x += 32) star(c, x, y + 8.5, 8, '#ffe4a0'); }
  })) }));
  const roof = once('m-roof', () => phys({ color: '#8fa4e8', roughness: 0.18, metalness: 0.55, clearcoat: 1, emissive: lin('#28347a'), emissiveIntensity: 0.4 }));
  const bodies = [], domes = [], tips = [], rims = [], wins = [], spires = [];
  const HUB = [24.5, 3.6, 42.5], glass = M.window().clone(), lit = glass.emissiveIntensity, goal = { t0: -1, k: 0 };
  anim.push((t, w) => {
    goal.t0 = w.done ? (goal.t0 < 0 ? t : goal.t0) : -1;
    const k = goal.t0 < 0 ? 0 : Math.min(1, (t - goal.t0) / 1.1);
    goal.k = k * k * (3 - 2 * k);
    glass.emissiveIntensity = lit * (w.done ? 1 + goal.k * 2.6 : 0.6);
  });
  const tower = (x, z, top, s) => {
    if (Math.hypot(x - HUB[0], z - HUB[2]) < 4.4) return;
    const h = top - GROUND;
    bodies.push({ p: [x, GROUND + h / 2, z], s: [s, h, s] });
    const pointed = r() < 0.4;
    if (pointed) spires.push({ p: [x, top + s * 1.3, z], s: [s * 1.25, s * 2.6, s * 1.25] }); else domes.push({ p: [x, top, z], s: [s * 1.12, s * 1.25, s * 1.12] });
    tips.push({ p: [x, top + s * (pointed ? 2.9 : 1.5), z], s: [s * 0.13, s * 0.42, s * 0.13] }); rims.push({ p: [x, top - 0.04, z], r: [Math.PI / 2, 0, 0], s: s * 1.1 });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) if (r() < 0.62) { const a = i / 8 * TAU + 0.4; wins.push({ p: [x + Math.cos(a) * s * 1.01, top - 0.6 - j * 0.85, z + Math.sin(a) * s * 1.01], r: [0, Math.PI / 2 - a, 0], s: [s * 0.24, 0.4, 0.05] }); }
  };
  // 道より奥（x の小さい側）にだけ、そのあたりの床より低く建てる
  const floorAt = (z) => (z < 26 ? 10.2 : z < 36 ? 10.2 - (z - 26) * 0.42 : z < 42 ? 6 : 2.6);
  for (let i = 0; i < 22; i++) {
    const z = 29 + r() * 20, x = 26.5 - r() * 7 - (i % 3) * 0.6, s = 0.28 + r() ** 2 * 0.75;
    tower(x, z, floorAt(z) - 0.8 - r() * 2.2 - (27 - x) * 0.1, s);
  }
  for (const [x, z] of [[36.8, 33], [37.6, 39], [36.4, 46], [30, 50], [34, 50.5], [26.5, 49]]) tower(x, z, floorAt(z) - 2.2 - r(), 0.55 + r() * 0.3);
  many(new THREE.CylinderGeometry(1, 1.05, 1, 16), wall, bodies, g);
  many(new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI / 2), starGlass(), domes, g);
  many(new THREE.OctahedronGeometry(1), M.lamp(), tips, g);
  many(new THREE.ConeGeometry(1, 1, 16), roof, spires, g);
  // 月見の大堂
  for (const [x, z, R, top] of [[22.6, 36.5, 2.1, 2.2], [23.2, 49, 1.6, 0]]) {
    solid(new THREE.CylinderGeometry(R, R * 1.08, top - GROUND, 32), wall, [x, (top + GROUND) / 2, z], g);
    solid(new THREE.SphereGeometry(R * 1.04, 32, 16, 0, TAU, 0, Math.PI / 2), starGlass(), [x, top, z], g);
    for (const a of [0, Math.PI / 3, -Math.PI / 3]) { const m = new THREE.Mesh(new THREE.TorusGeometry(R * 1.05, 0.05, 6, 32, Math.PI), M.brass()); m.position.set(x, top, z); m.rotation.y = a; g.add(m); }
    solid(new THREE.SphereGeometry(R * 0.16, 16, 12), M.brass(), [x, top + R * 1.14, z], g);
    for (const [y, q] of [[top, 1.1], [top - 1.5, 1.1], [top - 3, 1.12]]) { const o = torus(R * q, 0.09); o.position.set(x, y, z); g.add(o); }
    const panes = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; panes.push({ p: [x + Math.cos(a) * R * 1.02, top - 0.75, z + Math.sin(a) * R * 1.02], r: [0, Math.PI / 2 - a, 0], s: [R * 0.16, 0.85, 0.06] }); }
    many(new THREE.BoxGeometry(1, 1, 1), glass, panes, g);
  }
  many(new THREE.TorusGeometry(1, 0.08, 6, 24), M.brass(), rims, g);
  many(new THREE.BoxGeometry(1, 1, 1), glass, wins, g);
  // ゴールの奥の大きな三日月と輪
  const crater = texture(canvas(256, 256, (c, w) => { c.fillStyle = '#fff2c4'; c.fillRect(0, 0, w, w); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * w, q = 3 + r() ** 3 * 30; disc(c, x, y, q, 'rgba(206,160,84,.55)'); ring(c, x, y, q, 2, '#fffbe6'); } })); crater.repeat.set(0.22, 0.22);
  const c = HUB;
  const s = new THREE.Shape(); s.absarc(0, 0, 2.5, Math.PI * 0.32, Math.PI * 1.68, false); s.absarc(0.95, 0, 2.02, Math.PI * 1.55, Math.PI * 0.45, true); s.closePath();
  const moon = solid(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 2, curveSegments: 40 }), new THREE.MeshStandardMaterial({ map: crater, color: '#f8e8b0', emissive: lin('#ffd870'), emissiveMap: crater, emissiveIntensity: 1.25, roughness: 0.3 }), c, g);
  moon.scale.setScalar(0.62);
  anim.push((t) => { moon.rotation.set(0, Math.PI / 4 + Math.sin(t * 0.3) * 0.12, 0.2 + Math.sin(t * 0.45) * 0.06); moon.position.set(c[0] + goal.k, c[1] + goal.k * 1.6, c[2] + goal.k); });
  // 重なる輪。着くと回るのをやめ、こちらを向いて同心の円にそろう
  const face = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(1, 0.98, 1).normalize()), lean = new THREE.Euler();
  for (const [R, w, tx, tz, speed, label] of [[3.4, 0.3, 0.3, 0.2, 0.14, ZODIAC], [2.86, 0.25, -0.75, 0.25, -0.2], [2.34, 0.21, 1.2, -0.35, 0.27, '春夏秋冬'], [1.88, 0.17, 0.5, 1.15, -0.34]]) {
    const tilt = new THREE.Group(), spin = new THREE.Group(), o = band(R, w, 0.06, label);
    tilt.position.set(...c); o.castShadow = o.receiveShadow = true; spin.add(o); tilt.add(spin); g.add(tilt);
    for (const side of [-1, 1]) solid(new THREE.SphereGeometry(w * 0.62, 14, 10), M.lamp(), [side * (R - w / 2), 0, 0], spin);
    let held = 0;
    anim.push((t) => {
      if (goal.t0 < 0) held = t;
      tilt.position.set(c[0] + goal.k, c[1] + goal.k * 1.6, c[2] + goal.k);
      tilt.quaternion.setFromEuler(lean.set(tx, held * speed * 0.6, tz)).slerp(face, goal.k);
      spin.rotation.y = Math.atan2(Math.sin(held * speed), Math.cos(held * speed)) * (1 - goal.k) + goal.k * Math.PI / 4;
    });
  }
  const burst = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), new THREE.MeshBasicMaterial({ map: texture(canvas(512, 512, (x, w) => { const h = w / 2, q = x.createRadialGradient(h, h, 0, h, h, h); q.addColorStop(0, 'rgba(255,240,190,1)'); q.addColorStop(0.35, 'rgba(255,200,90,.55)'); q.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = q; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, s = i % 2 ? 0.055 : 0.03, l = i % 2 ? h : h * 0.72; x.beginPath(); x.moveTo(h, h); x.lineTo(h + Math.cos(a - s) * l, h + Math.sin(a - s) * l); x.lineTo(h + Math.cos(a + s) * l, h + Math.sin(a + s) * l); x.fill(); } })), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  burst.userData.fx = true; burst.visible = false; g.add(burst);
  const view = V3(1, 0.98, 1).normalize(), back = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), view), roll = new THREE.Quaternion(), zed = V3(0, 0, 1);
  anim.push((t) => {
    burst.visible = goal.k > 0.01; burst.material.opacity = goal.k;
    burst.position.set(c[0] + goal.k - view.x * 2, c[1] + goal.k * 1.6 - view.y * 2, c[2] + goal.k - view.z * 2);
    burst.quaternion.copy(back).multiply(roll.setFromAxisAngle(zed, t * 0.12)); burst.scale.setScalar(0.3 + goal.k * 0.7);
  });
  rod([c[0], c[1] - 3.4, c[2]], [c[0], GROUND, c[2]], 0.22, M.dark(), g);
  solid(new THREE.CylinderGeometry(0.3, 1.1, 0.7, 24), M.brass(), [c[0], c[1] - 3.6, c[2]], g);
  // 輪のまわりを巡る惑星。着くと玉の上に一列に並ぶ
  const planets = [['mars', 0.42], ['saturn', 0.72], ['water', 0.58], ['nebula', 0.5], ['moon', 0.36]].map(([kind, R]) => { const p = globe(kind, R, 0.55); g.add(p); return p; });
  const halo = torus(1.05, 0.05); halo.rotation.set(1.9, 0.35, 0); planets[1].add(halo);
  const sun = new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffd870'), emissiveIntensity: 2.6 });
  const axis = rod([26.2, 5, 46.5], [31.8, 5, 40.9], 0.028, sun, g); axis.castShadow = false;
  const row = V3(0, 0, 0);
  anim.push((t) => {
    for (let i = 0; i < 5; i++) {
      const p = planets[i], a = (goal.t0 < 0 ? t : goal.t0) * 0.22 + i * TAU / 5, d = (i - 2) * 1.3 - 0.9;
      p.position.set(c[0] + Math.cos(a) * 3.9, c[1] + Math.sin(a * 2) * 0.9 + 0.4, c[2] + Math.sin(a) * 3.9).lerp(row.set(29.6 + d, 5, 43.1 - d), goal.k);
      p.rotation.y = t * 0.3;
    }
    axis.visible = goal.k > 0.02; axis.scale.y = goal.k;
  });
}

// 下に広がる大きな星図の盤。装置ぜんたいを載せて、ゆっくり回る
function starFloor(g, anim) {
  const t = texture(canvas(2048, 2048, (c, w) => {
    const r = rng(17), m = w / 2;
    const q = c.createRadialGradient(m, m, 0, m, m, m); q.addColorStop(0, '#26356e'); q.addColorStop(1, '#0d1438'); disc(c, m, m, m, q);
    for (const [k, lw] of [[0.99, 14], [0.93, 4], [0.8, 3], [0.62, 6], [0.4, 3], [0.18, 3]]) ring(c, m, m, m * k, lw, '#b98c3c');
    for (let i = 0; i < 360; i++) { const a = i / 360 * TAU, q0 = i % 10 ? 0.955 : 0.93; line(c, [[m + Math.cos(a) * m * q0, m + Math.sin(a) * m * q0], [m + Math.cos(a) * m * 0.985, m + Math.sin(a) * m * 0.985]], i % 10 ? 2 : 5, '#d8ac54'); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, [[m + Math.cos(a) * m * 0.18, m + Math.sin(a) * m * 0.18], [m + Math.cos(a) * m * 0.93, m + Math.sin(a) * m * 0.93]], 2, 'rgba(190,150,80,.6)'); word(c, ZODIAC[i], m + Math.cos(a + TAU / 24) * m * 0.865, m + Math.sin(a + TAU / 24) * m * 0.865, 80, '#e0b75e', a + TAU / 24 + Math.PI / 2); }
    ring(c, m + m * 0.12, m - m * 0.08, m * 0.68, 4, '#d86a4a');
    for (let n = 0; n < 40; n++) { let x = m + (r() - 0.5) * w * 0.78, y = m + (r() - 0.5) * w * 0.78; const pts = [[x, y]]; for (let i = 0; i < 2 + r() * 5; i++) { x += (r() - 0.5) * 160; y += (r() - 0.5) * 160; pts.push([x, y]); } line(c, pts, 3, 'rgba(150,190,255,.7)'); for (const [a, b] of pts) star(c, a, b, 10 + r() * 16, '#fff0c0', 4, 0.25); }
    for (let i = 0; i < 2600; i++) disc(c, m + (r() - 0.5) * w * 0.96, m + (r() - 0.5) * w * 0.96, 0.8 + r() ** 4 * 4, 'rgba(230,236,255,.7)');
  }));
  const o = new THREE.Mesh(new THREE.CircleGeometry(30, 96), new THREE.MeshStandardMaterial({ map: t, emissive: lin('#ffffff'), emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.5, metalness: 0.3 }));
  o.rotation.x = -Math.PI / 2; o.position.set(17, GROUND, 23); g.add(o); anim.push((time) => { o.rotation.z = time * 0.012; });
  const hoop = band(30.8, 1.1, 0.25, ZODIAC, 192); hoop.position.set(17, GROUND + 0.1, 23); g.add(hoop); anim.push((time) => { hoop.rotation.y = -time * 0.02; });
}

function stardust(g, anim, r) {
  for (const [n, size, k] of [[1100, 0.1, 1.1], [130, 0.3, 2.4]]) {
    const p = [], c = [];
    for (let i = 0; i < n; i++) { p.push(-20 + r() * 76, GROUND + 0.5 + r() * 9, -20 + r() * 88); const q = r(); c.push(k, k * (q < 0.5 ? 0.86 : 0.95), k * (q < 0.5 ? 0.6 : 1.1)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, vertexColors: true, fog: false, transparent: true })); pts.userData.fx = true; g.add(pts);
    anim.push((t) => { pts.material.opacity = 0.75 + Math.sin(t * 1.3 + n) * 0.25; });
  }
}

// ───── 床の下の支え。区間ごとに素材と形を変える
const zoneOf = (x, z) => (ZONES.find(([, a, b, w, d]) => x >= a && x < a + w && z >= b && z < b + d) || ZONES[0])[0];
const SKIRT = {
  dome: { d: 1.5, col: ['#6a321c', '#2a140c'], trim: '#e8b752' }, mars: { d: 0.9, col: ['#c8602e', '#4a160a'], trim: '#e88a48' },
  ring: { d: 0.8, col: ['#d8f2ff', '#3a6aa8'], trim: '#ffe2a0' }, water: { d: 1.1, col: ['#2ab8c8', '#082a68'], trim: '#bff4f0' },
  nebula: { d: 0.9, col: ['#8a48c8', '#1c0840'], trim: '#e0a0ff' }, dial: { d: 0.8, col: ['#d8a448', '#4a2c0a'], trim: '#ffd880' }, moon: { d: 1.4, col: ['#f2eee4', '#6a70a0'], trim: '#e8c060' },
};
const sideTex = (zone) => once('side-' + zone, () => texture(canvas(256, 256, (g, w, h) => {
  const r = rng(zone.length * 13 + 2), [a, b] = SKIRT[zone].col, q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h);
  if (zone === 'moon') for (let x = 0; x < w; x += 64) { g.fillStyle = '#20285a'; g.beginPath(); g.arc(x + 32, 96, 20, Math.PI, 0); g.rect(x + 12, 96, 40, 90); g.fill(); g.fillStyle = '#ffdc90'; g.fillRect(x + 22, 108, 20, 46); g.fillStyle = '#d9b060'; g.fillRect(x + 4, 0, 8, h); }
  else if (zone === 'dome') for (let x = 0; x < w; x += 64) { g.strokeStyle = '#d9a84a'; g.lineWidth = 6; g.strokeRect(x + 8, 24, 48, 150); disc(g, x + 32, 92, 11, '#e8bc60'); }
  else if (zone === 'dial') for (let x = 0; x < w; x += 16) { g.fillStyle = '#4a2c06'; g.fillRect(x, 0, 3, x % 64 ? 30 : 70); disc(g, x + 8, 130, 4, '#ffe0a0'); }
  else if (zone === 'mars') for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${i % 2 ? '255,170,100' : '80,20,6'},.4)`; g.fillRect(0, r() * h, w, 3 + r() * 12); }
  else for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 8 + r() * 36; g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '20,20,80'},.22)`; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.3, y); g.lineTo(x, y + s * 1.6); g.lineTo(x - s * 0.3, y); g.fill(); }
})));
function understructure(g, lv) {
  const parts = {}, trims = {}, hang = {}, r = rng(53);
  for (const w of lv.walls) {
    if (!w.open) continue;
    const zone = zoneOf(w.cell.x, w.cell.z), s = SKIRT[zone], q = parts[zone] ||= { p: [], u: [], n: 0 };
    const { a, b } = w, k = a[0] === b[0] ? 2 : 0, la = a[1] - s.d, lb = b[1] - s.d;
    q.p.push(...b, ...a, a[0], la, a[2], b[0], lb, b[2]); q.u.push(b[k], 1, a[k], 1, a[k], 0, b[k], 0); q.n++;
    (trims[zone] ||= []).push([a, b, 0], [a, b, s.d]);
    if ((w.cell.x * 3 + w.cell.z * 5) % 4 === 0) (hang[zone] ||= []).push({ x: (a[0] + b[0]) / 2, y: Math.min(a[1], b[1]) - s.d, z: (a[2] + b[2]) / 2, cx: w.cell.x + 0.5, cz: w.cell.z + 0.5 });
  }
  for (const [zone, q] of Object.entries(parts)) {
    const geo = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < q.n; i++) idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const t = sideTex(zone);
    solid(geo, phys({ map: t, roughness: zone === 'dial' ? 0.3 : 0.4, metalness: zone === 'dial' || zone === 'dome' ? 0.5 : 0.1, clearcoat: 0.6, emissive: lin('#ffffff'), emissiveMap: t, emissiveIntensity: 0.14, side: THREE.DoubleSide }), null, g);
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), once('m-trim-' + zone, () => phys({ color: SKIRT[zone].trim, metalness: 0.8, roughness: 0.22, emissive: lin(SKIRT[zone].trim), emissiveIntensity: 0.55 })), trims[zone].length), up = V3(0, 1, 0), d = V3(0, 0, 0);
    trims[zone].forEach(([a, b, drop], i) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const n = d.length(), rr = drop ? 0.05 : 0.035; O.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - drop - 0.014, (a[2] + b[2]) / 2); O.quaternion.setFromUnitVectors(up, d.normalize()); O.scale.set(rr, n + 0.03, rr); O.updateMatrix(); im.setMatrixAt(i, O.matrix); });
    im.castShadow = true; g.add(im);
  }
  // 吊り下がる飾り
  const drop = (zone, geo, m, f) => hang[zone] && many(geo, m, hang[zone].map((h, i) => f(h.x * 0.82 + h.cx * 0.18, h.y, h.z * 0.82 + h.cz * 0.18, i)), g);
  const cone = new THREE.ConeGeometry(1, 1, 7), gem = new THREE.OctahedronGeometry(1);
  drop('mars', cone, once('m-rock', () => phys({ roughness: 0.85, flatShading: true })), (x, y, z) => { const l = 0.6 + r() * 1.4; return { p: [x, y - l / 2 + 0.05, z], r: [Math.PI, r() * 6, 0], s: [0.34, l, 0.34], c: r() < 0.5 ? '#8e3418' : '#b04a22' }; });
  drop('ring', gem, once('m-shard', () => phys({ color: '#d8f4ff', roughness: 0.05, metalness: 0.2, emissive: lin('#5aa8d8'), emissiveIntensity: 0.6 })), (x, y, z) => ({ p: [x, y - 0.3, z], s: [0.18, 0.4 + r() * 0.8, 0.18] }));
  drop('water', gem, once('m-drop', () => phys({ color: '#5ae0f0', roughness: 0.02, metalness: 0.3, emissive: lin('#1080a0'), emissiveIntensity: 0.8 })), (x, y, z) => ({ p: [x, y - 0.5 - r(), z], s: [0.14, 0.3 + r() * 0.3, 0.14] }));
  drop('nebula', gem, once('m-shard2', () => phys({ color: '#c890ff', roughness: 0.05, metalness: 0.3, emissive: lin('#6a20b0'), emissiveIntensity: 0.8 })), (x, y, z) => ({ p: [x, y - 0.4, z], r: [(r() - 0.5) * 0.6, r() * 3, 0], s: [0.2, 0.6 + r() * 0.9, 0.2] }));
  drop('dome', new THREE.SphereGeometry(1, 12, 10), M.lamp(), (x, y, z) => ({ p: [x, y - 0.2, z], s: 0.13 }));
  drop('dial', new THREE.SphereGeometry(1, 16, 12), M.brass(), (x, y, z) => ({ p: [x, y - 0.3, z], s: 0.2 }));
  const piers = (hang.moon || []).filter((_, i) => i % 3 === 0), marble = once('m-pier', () => phys({ color: '#4c56a0', roughness: 0.22, metalness: 0.45, clearcoat: 1, emissive: lin('#20286a'), emissiveIntensity: 0.35 })), px = (h) => h.x * 0.72 + h.cx * 0.28, pz = (h) => h.z * 0.72 + h.cz * 0.28;
  if (piers.length) {
    many(new THREE.CylinderGeometry(1, 1.15, 1, 14), marble, piers.map((h) => ({ p: [px(h), (h.y + GROUND) / 2, pz(h)], s: [0.36, h.y - GROUND, 0.36] })), g);
    many(new THREE.CylinderGeometry(1.5, 1, 1, 14), marble, piers.map((h) => ({ p: [px(h), h.y - 0.18, pz(h)], s: [0.38, 0.36, 0.38] })), g);
    many(new THREE.TorusGeometry(1, 0.14, 6, 20), M.brass(), piers.flatMap((h) => [0.45, 2.2].map((d) => ({ p: [px(h), h.y - d, pz(h)], r: [Math.PI / 2, 0, 0], s: 0.39 }))), g);
  }
}

export default {
  retro: true,
  ground: GROUND,
  dust: [0.03, 0.55, '#ffe2a0'],
  floor: { main: ['#ffffff', '#efeff3'] },
  trim: { color: '#ffd070', metalness: 0.9, roughness: 0.22, emissive: '#c07a10', emissiveIntensity: 0.7 },
  rail: { color: '#f0bc55', metalness: 1, roughness: 0.16 },
  skirt: 0,
  mat() {
    return once('m-floor', () => { const [map, bump, mr, em] = atlas(); return phys({ map, bumpMap: bump, bumpScale: 2.2, roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: 1, emissive: lin('#ffffff'), emissiveMap: em, emissiveIntensity: 1.1, envMapIntensity: 0.9, vertexColors: true }); });
  },
  side() { return once('m-step', () => phys({ color: '#b8883c', metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide })); },
  mover(m, { anim }) {
    if (m.type === 'well' && m.kill) return vortex(m, anim);
    if (m.type === 'well') {
      const o = new THREE.Group(), mars = m.skin === 'mars';
      const p = globe(mars ? 'mars' : 'saturn', m.r, 0.4); p.rotation.z = 0.35; o.add(p); anim.push((t) => { p.rotation.y = t * 0.3; });
      const a = torus(m.r * 1.34, 0.045); const b = torus(m.r * 1.18, 0.025); o.add(a, b);
      anim.push((t) => { a.rotation.set(Math.PI / 2 + Math.sin(t * 0.7) * 0.4, t * 0.4, 0); b.rotation.set(Math.PI / 2 + 0.3, -t * 0.6, 0.2); });
      rod([0, -m.r, 0], [0, -m.r - 6, 0], 0.09, M.dark(), o);
      // 引力の届く範囲
      const reach = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 96), new THREE.MeshBasicMaterial({ color: mars ? '#ffb080' : '#ffe0a0', transparent: true, side: THREE.DoubleSide, depthWrite: false })); reach.rotation.x = -Math.PI / 2; reach.position.y = 0.03; reach.userData.fx = true; o.add(reach);
      anim.push((t) => { const k = 1 - (t * 0.35 % 1); reach.scale.setScalar(m.r + (m.range - m.r) * k); reach.material.opacity = Math.sin(k * Math.PI) * 0.55; });
      o.position.set(m.x, m.y, m.z); return o;
    }
    if (m.type === 'disc') {
      const o = new THREE.Group();
      const face = texture(canvas(512, 512, (g, w) => {
        const c = w / 2; disc(g, c, c, c, '#8a5c1e'); disc(g, c, c, c * 0.86, '#1f2f5c'); ring(g, c, c, c * 0.93, 4, '#ffe0a0'); ring(g, c, c, c * 0.5, 10, '#d8a448'); ring(g, c, c, c * 0.14, 14, '#d8a448');
        for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; line(g, [[c + Math.cos(a) * c * 0.87, c + Math.sin(a) * c * 0.87], [c + Math.cos(a) * c * (i % 6 ? 0.93 : 0.99), c + Math.sin(a) * c * (i % 6 ? 0.93 : 0.99)]], i % 6 ? 3 : 7, '#ffe0a0'); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; word(g, ZODIAC[i], c + Math.cos(a) * c * 0.68, c + Math.sin(a) * c * 0.68, 46, '#f8da88', a + Math.PI / 2); }
        star(g, c, c, c * 0.46, '#f4c664', 4, 0.18); g.save(); g.translate(c, c); g.rotate(Math.PI / 4); star(g, 0, 0, c * 0.3, '#c89038', 4, 0.22); g.restore();
      }));
      const d = solid(new THREE.CylinderGeometry(m.r, m.r, 0.3, 72), M.brass(), [0, -0.152, 0], o); d.receiveShadow = true;
      const top = solid(new THREE.CircleGeometry(m.r, 72), phys({ map: face, roughness: 0.3, metalness: 0.55, emissive: lin('#ffffff'), emissiveMap: face, emissiveIntensity: 0.12 }), [0, 0.004, 0], o); top.rotation.x = -Math.PI / 2;
      o.add(torus(m.r, 0.04));
      o.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; }); return o;
    }
    return undefined;
  },
  check(c, i, { anim }) {
    const o = new THREE.Group(), cx = c.x + c.w / 2, cz = c.z + c.d / 2;
    const m = new THREE.MeshStandardMaterial({ color: '#8a6420', metalness: 0.9, roughness: 0.3, emissive: lin('#ffd060'), emissiveIntensity: 0.2 });
    // 四隅の小さな星灯り
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = c.x + 0.18 + a * (c.w - 0.36), z = c.z + 0.18 + b * (c.d - 0.36);
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), m); s.scale.set(1, 0.3, 1); s.position.set(x, c.h + 0.03, z); o.add(s);
    }
    const q = torus(Math.min(c.w, c.d) * 0.4, 0.022, m); q.position.set(cx, c.h + 0.015, cz); o.add(q);
    anim.push((t, w) => { m.emissiveIntensity = w.checkIndex >= i ? 2.6 : 0.3 + 0.25 * Math.sin(t * 3); });
    return o;
  },
  goal(G, { anim }) {
    const o = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const glow = new THREE.MeshStandardMaterial({ color: '#000', emissive: lin('#ffd870'), emissiveIntensity: 3.2 });
    const q = torus(1.45, 0.05, glow); q.position.set(cx, G.h + 0.03, cz); o.add(q);
    // 奥の角に立つ星の灯台
    for (const [x, z] of [[G.x + 0.1, G.z + 0.1], [G.x + 0.1, G.z + G.d - 0.1]]) {
      solid(new THREE.CylinderGeometry(0.07, 0.12, 1.7, 12), M.brass(), [x, G.h + 0.85, z], o);
      const s = solid(new THREE.OctahedronGeometry(0.3), M.lamp(), [x, G.h + 2, z], o); anim.push((t) => { s.rotation.y = t * 1.4; });
    }
    const motes = [...Array(14)].map((_, i) => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), glow); s.userData.fx = true; o.add(s); return s; });
    anim.push((t) => { for (let i = 0; i < motes.length; i++) { const k = (t * 0.25 + i / motes.length) % 1, a = i * 2.4 + t * 0.6, s = motes[i]; s.position.set(cx + Math.cos(a) * 1.45, G.h + k * 2.4, cz + Math.sin(a) * 1.45); s.scale.setScalar(Math.sin(k * Math.PI)); } });
    return o;
  },
  sky(g, W, H, r, glow, dot) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#1c2458'); q.addColorStop(0.55, '#0c1234'); q.addColorStop(1, '#04050f'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) glow(r() * W, r() * H, 160 + r() * 300, ['120,80,200', '40,100,190', '190,90,150', '200,150,70'][i % 4], 0.1, 0.7);
    for (const [x, y, R] of [[W * 0.24, H * 0.36, 330], [W * 0.8, H * 0.72, 420]]) {
      for (const k of [1, 0.94, 0.66, 0.34]) ring(g, x, y, R * k, k === 1 ? 3 : 1.5, 'rgba(214,170,90,.4)');
      for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; line(g, [[x + Math.cos(a) * R * 0.94, y + Math.sin(a) * R * 0.94], [x + Math.cos(a) * R * (i % 6 ? 0.97 : 1), y + Math.sin(a) * R * (i % 6 ? 0.97 : 1)]], 1.5, 'rgba(214,170,90,.45)'); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, [[x, y], [x + Math.cos(a) * R * 0.94, y + Math.sin(a) * R * 0.94]], 1, 'rgba(214,170,90,.18)'); word(g, ZODIAC[i], x + Math.cos(a + 0.26) * R * 0.8, y + Math.sin(a + 0.26) * R * 0.8, 24, 'rgba(232,196,120,.5)', a + 0.26 + Math.PI / 2); }
    }
    for (let i = 0; i < 1100; i++) dot(r() * W, r() * H, 0.4 + r() ** 6 * 2.4, `rgba(${i % 3 ? '220,228,255' : '255,224,180'},${0.25 + r() * 0.6})`);
    for (const [name, x, y, pts] of [
      ['北斗', 0.6, 0.16, [[0, 0], [46, -10], [88, 8], [130, 34], [134, 80], [196, 92], [210, 44], [130, 34]]],
      ['昴', 0.08, 0.72, [[0, 0], [18, -16], [38, -4], [24, 14], [52, 20], [0, 0]]],
      ['織女', 0.47, 0.55, [[0, 0], [30, 36], [8, 60], [-22, 26], [0, 0]]],
      ['牽牛', 0.9, 0.34, [[-40, 34], [0, 0], [36, -30]]],
    ]) {
      const p = pts.map(([a, b]) => [x * W + a, y * H + b]); line(g, p, 1.5, 'rgba(160,190,255,.45)'); for (const [a, b] of p) star(g, a, b, 8, '#fff2c8', 4, 0.22);
      word(g, name, p[0][0], p[0][1] + 30, 24, 'rgba(232,196,120,.7)');
    }
  },
  mood(clock, world, { haze, ball }) {
    haze.near = 9; haze.far = 40;
    let sum = 0, r = 0, g = 0, b = 0;
    for (const [x, z, c] of SKY_AT) { const d = (ball.position.x - x) ** 2 + (ball.position.z - z) ** 2 + 6, k = 1 / (d * d * d); sum += k; r += c.r * k; g += c.g * k; b += c.b * k; }
    haze.color.setRGB(r / sum, g / sum, b / sum);
  },
  build({ lv, group, base, anim, low }) {
    const r = rng(77);
    understructure(base, lv);
    observatory(group, anim);
    marsView(group, anim, r);
    saturnView(group, anim, r);
    waterView(group, anim, r);
    nebulaView(group, anim, r);
    greatSphere(group, anim);
    dialView(group, anim);
    moonCity(group, anim, r);
    skies(group, anim, r);
    phaseWheel(group, anim);
    starFloor(group, anim);
    stardust(group, anim, r);
  },
};
