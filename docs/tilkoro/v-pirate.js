// 海賊の島の見た目。嵐の海 → 大砲で夜明けへ → 緑の密林 → 昼の骸骨岩と入り江 → 金色の洞窟。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, { DECK, ROCK, BEACH, HIGH, COVE, CAVE, heave, track, level } = window.KatamukiStages.find((s) => s.id === 'pirate').sea;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const U = { t: { value: 0 }, ball: { value: new THREE.Vector3() }, deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, top: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, storm: { value: 1 }, flash: { value: 0 }, sun: { value: 0 } };

// ---- 絵 ----
const PIC = {};
const pic = (k, draw, srgb = true) => (PIC[k] ||= canvasTex(1024, draw, srgb));
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const x = r() * s, y = r() * s, q = a + r() * r() * b; for (const dx of [0, -s, s]) for (const dy of [0, -s, s]) { g.beginPath(); g.ellipse(x + dx, y + dy, q, q * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); } } };
const base = (g, s, c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
const TEX = {
  // uv 1 周が 4 マス。板は長手が x
  planks: (g, s) => {
    const r = rng(7), h = s / 8;
    for (let i = 0; i < 8; i++) {
      base2(g, 0, i * h, s, h, `hsl(36,${30 + r() * 12}%,${66 + r() * 16}%)`);
      for (let q = 0; q < 40; q++) { g.strokeStyle = r() < 0.6 ? 'rgba(70,36,8,.28)' : 'rgba(255,240,210,.35)'; g.lineWidth = 1 + r() * 2.5; const y = (i + r()) * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 10 - 5, s * 0.7, y + r() * 10 - 5, s, y); g.stroke(); }
      base2(g, 0, i * h, s, 7, 'rgba(30,14,4,.9)'); base2(g, 0, i * h + 7, s, 3, 'rgba(255,236,200,.5)');
      const x = r() * s; base2(g, x, i * h, 6, h, 'rgba(30,14,4,.85)');
      for (const d of [-22, 26]) for (const k of [0.3, 0.72]) { g.fillStyle = 'rgba(40,22,10,.85)'; g.beginPath(); g.arc(x + d, (i + k) * h, 6, 0, 7); g.fill(); }
    }
  },
  timber: (g, s) => {
    const r = rng(11); base(g, s, '#d9b98c');
    for (let q = 0; q < 420; q++) { g.strokeStyle = r() < 0.65 ? 'rgba(76,40,12,.4)' : 'rgba(255,238,205,.45)'; g.lineWidth = 1 + r() * 4; const y = r() * s, x = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + r() * 200, y + r() * 6 - 3); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = i * s / 4 + 60; base2(g, x, 0, 46, s, '#7a4a24'); for (let y = 0; y < s; y += 18) { g.strokeStyle = '#e8c98e'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 46, y + 14); g.stroke(); } }
  },
  rock: (g, s) => {
    const r = rng(19); base(g, s, '#c9c6c4'); speck(g, s, r, 900, ['rgba(70,66,78,.22)', 'rgba(255,255,250,.22)', 'rgba(110,96,86,.18)'], 6, 60);
    g.strokeStyle = 'rgba(40,32,44,.55)'; g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { let x = r() * s, y = r() * s; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += r() * 90 - 45; y += r() * 70 - 20; g.lineTo(x, y); } g.stroke(); }
  },
  strata: (g, s) => {
    const r = rng(29); let y = 0;
    while (y < s) { const h = 30 + r() * 90; base2(g, 0, y, s, h, `hsl(${20 + r() * 20},${8 + r() * 14}%,${52 + r() * 32}%)`); g.strokeStyle = 'rgba(30,20,30,.55)'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= s; x += 64) g.lineTo(x, y + Math.sin(x / s * TAU * 3 + y) * 9); g.stroke(); y += h; }
    speck(g, s, r, 600, ['rgba(40,30,40,.3)', 'rgba(255,250,235,.25)'], 4, 30);
    for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(30,20,28,.45)'; g.lineWidth = 3 + r() * 4; const x = r() * s, q = r() * s; g.beginPath(); g.moveTo(x, q); g.lineTo(x + r() * 20 - 10, q + 40 + r() * 80); g.stroke(); }
  },
  sand: (g, s) => {
    const r = rng(23); base(g, s, '#f6f1e6');
    for (let i = 0; i < 28; i++) for (const [o, c] of [[0, 'rgba(150,112,70,.28)'], [10, 'rgba(255,255,255,.8)']]) { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, i * s / 28 + o + 13 * Math.sin(x / s * TAU * 2 + i * 0.5) + 6 * Math.sin(x / s * TAU * 5 + i)); g.stroke(); }
    speck(g, s, r, 700, ['rgba(120,90,60,.35)', 'rgba(255,255,255,.9)', 'rgba(230,140,120,.4)'], 2, 7);
    for (let i = 0; i < 14; i++) { const x = r() * s, y = r() * s; g.fillStyle = '#e8a795'; g.save(); g.translate(x, y); g.rotate(r() * 6); for (let k = 0; k < 5; k++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, 14, 6, 15, 0, 0, 7); g.fill(); } g.restore(); }
  },
  leaf: (g, s) => {
    const r = rng(31); base(g, s, '#c8a878'); speck(g, s, r, 900, ['rgba(60,36,10,.32)', 'rgba(255,236,190,.3)'], 4, 34); speck(g, s, r, 90, ['#8d7a60', '#e0d0a8'], 8, 18);
    for (let i = 0; i < 120; i++) {
      const x = r() * s, y = r() * s, a = r() * TAU, q = 24 + r() * 34, c = `hsl(${40 + r() * 80},${44 + r() * 30}%,${28 + r() * 34}%)`;
      for (const dx of [0, -s, s]) for (const dy of [0, -s, s]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, -q * 0.62, q, 0); g.quadraticCurveTo(0, q * 0.62, -q, 0); g.fill(); g.strokeStyle = 'rgba(240,255,200,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-q, 0); g.lineTo(q * 0.8, 0); g.stroke(); g.restore(); }
    }
  },
  soil: (g, s) => {
    const r = rng(37); base(g, s, '#c99a68'); speck(g, s, r, 800, ['rgba(90,50,20,.3)', 'rgba(255,230,190,.3)'], 4, 34); speck(g, s, r, 130, ['#8d7260', '#d8c3a0'], 8, 22);
    g.strokeStyle = 'rgba(80,48,24,.6)'; g.lineWidth = 12; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 80, y - 40 + r() * 80, x + 150, y - 40 + r() * 80, x + 230, y + r() * 60 - 30); g.stroke(); }
  },
  slats: (g, s) => {
    const r = rng(41); base(g, s, '#2a1608');
    for (let i = 0; i < 12; i++) { const w = s / 12, x = i * w; base2(g, x + 9, 0, w - 18, s, `hsl(${28 + r() * 10},${42 + r() * 14}%,${56 + r() * 16}%)`); for (let q = 0; q < 14; q++) { g.strokeStyle = 'rgba(70,36,10,.4)'; g.lineWidth = 2; const a = x + 12 + r() * (w - 26); g.beginPath(); g.moveTo(a, r() * s); g.lineTo(a + r() * 6 - 3, r() * s); g.stroke(); } for (let y = 40; y < s; y += 128) { g.fillStyle = '#4a2a12'; g.beginPath(); g.arc(x + w / 2, y, 6, 0, 7); g.fill(); } }
  },
  bone: (g, s) => {
    const r = rng(43); base(g, s, '#f4ead2'); speck(g, s, r, 700, ['rgba(160,130,80,.20)', 'rgba(255,255,255,.4)', 'rgba(120,110,90,.14)'], 5, 40);
    g.strokeStyle = 'rgba(120,96,60,.6)';
    for (let i = 0; i < 22; i++) { let x = r() * s, y = r() * s; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += 22; y += r() * 34 - 17; g.lineTo(x, y); } g.stroke(); }
  },
  tongue: (g, s) => {
    const r = rng(47); base(g, s, '#e0606e'); speck(g, s, r, 1400, ['rgba(120,20,40,.3)', 'rgba(255,190,200,.55)'], 4, 13);
    base2(g, 0, s / 2 - 18, s, 36, 'rgba(150,30,56,.55)');
  },
  cavern: (g, s) => {
    const r = rng(53); base(g, s, '#6a6080');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(${240 + r() * 30},${16 + r() * 14}%,${40 + r() * 22}%)`; const w = s / 8, x = j * w + (i % 2) * w / 2, y = i * w; for (const dx of [0, -s]) { g.beginPath(); g.roundRect(x + dx + 5, y + 5, w - 10, w - 10, 30); g.fill(); } }
    speck(g, s, r, 260, ['#ffd45a', '#fff0a8', '#c88a20'], 4, 9);
  },
};
function base2(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
const tx = (k) => pic(k, TEX[k]);

const MAT = {};
const floorMat = (k, o) => (MAT[k] ||= phys({ map: tx(k), bumpMap: tx(k), bumpScale: 2.2, vertexColors: true, roughness: 0.7, ...o }));
const SKIN = {
  deck: () => floorMat('planks', { roughness: 0.45, clearcoat: 0.5 }), table: () => SKIN.deck(), mast: () => floorMat('timber', { roughness: 0.5 }), vine: () => SKIN.mast(), tower: () => floorMat('rock'), lawn: () => floorMat('sand', { roughness: 0.9 }),
  jungle: () => floorMat('leaf'), leaf: () => SKIN.jungle(), court: () => floorMat('soil'), bridge: () => floorMat('slats'), cloth: () => SKIN.bridge(), fair: () => floorMat('bone', { roughness: 0.45, clearcoat: 0.4 }),
  tongue: () => floorMat('tongue', { roughness: 0.3, clearcoat: 1 }), chute: () => SKIN.tongue(), parlor: () => (MAT.wet ||= phys({ map: tx('sand'), bumpMap: tx('sand'), bumpScale: 2, vertexColors: true, roughness: 0.3, clearcoat: 0.8 })), station: () => floorMat('cavern', { roughness: 0.16, metalness: 0.3, clearcoat: 1 }), main: () => floorMat('rock'),
};
const FLOOR = { table: ['#a8683a', '#9c5f34'], vine: ['#b07442', '#a86d3e'], tower: ['#7d8499', '#747b90'], lawn: ['#f2dcae', '#ecd3a2'], leaf: ['#e4f4b0', '#e4f4b0'], court: ['#d5a371', '#cb9a68'], cloth: ['#d9a868', '#d9a868'], fair: ['#f7ecd0', '#efe2c2'], chute: ['#ffc4c0', '#ffc4c0'], parlor: ['#e8cf98', '#e1c68e'], station: ['#d8b476', '#caa66a'], main: ['#8a8090', '#80768a'] };
const SIDE = { deck: '#6a3c22', table: '#6a3c22', mast: '#8a5a30', vine: '#8a5a30', tower: '#6b6578', lawn: '#d9b06e', jungle: '#557040', leaf: '#557040', court: '#8a6040', bridge: '#6a4424', cloth: '#6a4424', fair: '#cbb894', tongue: '#a02c44', chute: '#a02c44', parlor: '#b89464', station: '#8a6448', main: '#6b6578' };
const SIDE_TEX = { deck: 'planks', table: 'planks', mast: 'timber', vine: 'timber', bridge: 'slats', cloth: 'slats', tongue: 'tongue', chute: 'tongue' };
function side(n) { return (MAT['s' + n] ||= phys({ map: tx(SIDE_TEX[n] || 'strata'), bumpMap: tx(SIDE_TEX[n] || 'strata'), bumpScale: 4, color: SIDE[n] || SIDE.main, roughness: 0.75, side: THREE.DoubleSide })); }

function paint(s, u, v, p) {
  const k = s.skin, e = Math.abs(v - 0.5) * 2, c = new THREE.Color();
  const n = 0.5 + 0.5 * Math.sin(p[0] * 2.1 + 1.7 * Math.sin(p[2] * 0.9)) * Math.sin(p[2] * 1.3);
  if (k === 'deck') return c.set('#b9743f').lerp(lin('#6f4328'), 0.45 * n).lerp(lin('#3f5a52'), 0.5 * sm(0.55, 1, Math.sin(p[0] * 0.9 + p[2] * 0.7))).getStyle();
  if (k === 'mast') return c.set('#c08248').lerp(lin('#6f4428'), 0.6 * e * e + 0.2 * n).getStyle();
  if (k === 'jungle') return c.set('#ffe6bc').lerp(lin('#c8b078'), 0.5 * n).lerp(lin('#86c060'), sm(0.55, 0.9, e)).lerp(lin('#3f7048'), sm(0.85, 1, e)).getStyle();
  if (k === 'bridge') return c.set('#e8b470').lerp(lin('#8a5a30'), sm(0.6, 1, e)).getStyle();
  return c.set('#ffd0c8').lerp(lin('#e86878'), sm(0.3, 1, e)).getStyle();
}

// ---- 形の道具。色ごとではなく質感ごとに 1 枚へまとめる ----
const LOOKS = {
  matte: () => phys({ vertexColors: true, roughness: 0.75 }),
  gloss: () => phys({ vertexColors: true, roughness: 0.25, clearcoat: 1 }),
  gold: () => phys({ vertexColors: true, metalness: 0.9, roughness: 0.25, emissive: '#3a2400' }),
  iron: () => phys({ vertexColors: true, metalness: 0.8, roughness: 0.38 }),
  leafy: () => phys({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, sheen: 0.6 }),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
const mats = {};
const look = (k) => (mats[k] ||= LOOKS[k]());
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
function bag() {
  const B = {};
  const add = (kind, geo, color, p = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, c = color instanceof THREE.Color ? color : lin(color), a = new Float32Array(n * 3);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const glow = kind === 'glow' ? 2.2 : 1;
    for (let i = 0; i < n; i++) a.set([c.r * glow, c.g * glow, c.b * glow], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.applyMatrix4(M4.compose(V3(...p), Q.setFromEuler(E.set(...rot)), Array.isArray(sc) ? V3(...sc) : V3(sc, sc, sc)));
    (B[kind] ||= []).push(g); return g;
  };
  // 2 点を結ぶ棒
  const stick = (kind, a, b, r, color, r1 = r, n = 8) => {
    const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), g = new THREE.CylinderGeometry(r1, r, len, n);
    g.applyQuaternion(Q.setFromUnitVectors(V3(0, 1, 0), d.normalize()));
    return add(kind, g, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
  };
  const done = (into = new THREE.Group()) => {
    for (const [k, list] of Object.entries(B)) { const m = new THREE.Mesh(mergeGeometries(list), look(k)); m.castShadow = k !== 'glow'; m.receiveShadow = k !== 'glow'; into.add(m); }
    return into;
  };
  return { add, stick, done };
}
const ball = (r, n = 10) => new THREE.SphereGeometry(r, n, Math.max(4, n * 0.65 | 0)), boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d), cylG = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), coneG = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n), torG = (r, t, n = 24, arc = TAU) => new THREE.TorusGeometry(r, t, 7, n, arc);
function lumpy(r, seed, k = 0.22, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, q = 1 + k * Math.sin(x * 4.1 + seed) * Math.sin(y * 3.7 + seed * 2) + k * 0.6 * Math.sin(z * 7.3 + x * 5 + seed * 3); p.setXYZ(i, x * r * q, y * r * q, z * r * q); }
  g.computeVertexNormals(); return g;
}
const fx = (o) => { o.traverse((q) => { q.userData.fx = true; q.castShadow = false; }); return o; };
const R = rng(77);

// ---- 人と生き物 ----
// 寝そべる海賊。頭は +x
function sleeper(B, p, yaw, shirt, hat = true) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (x, y, z) => [p[0] + x * c + z * s, p[1] + y, p[2] - x * s + z * c];
  B.add('matte', ball(0.34), shirt, at(0, 0.28, 0), [0, yaw, 0], [1.5, 0.95, 1]);
  for (const z of [-0.15, 0.15]) { B.stick('matte', at(-0.35, 0.22, z), at(-0.95, 0.16, z * 1.6), 0.11, '#2b3a55'); B.add('matte', ball(0.13), '#2a1a12', at(-1.02, 0.2, z * 1.6)); }
  B.stick('matte', at(0.2, 0.42, 0.28), at(-0.1, 0.5, 0.05), 0.085, shirt); B.stick('matte', at(0.2, 0.42, -0.28), at(-0.15, 0.46, -0.05), 0.085, shirt);
  B.add('gloss', ball(0.27), '#f0b58c', at(0.66, 0.36, 0));
  for (const z of [-0.1, 0.1]) B.add('matte', torG(0.05, 0.012, 10, Math.PI), '#3a1c10', at(0.68, 0.6, z), [-Math.PI / 2, yaw, 0]);
  B.add('matte', ball(0.19), '#4a2a18', at(0.53, 0.33, 0), [0, yaw, 0], [0.8, 0.7, 1.35]);
  if (hat) { B.add('matte', ball(0.3), '#1c1c28', at(0.9, 0.4, 0), [0, yaw, -0.9], [1, 0.55, 1]); B.add('matte', torG(0.3, 0.045), '#e8c25a', at(0.86, 0.38, 0), [0, yaw + Math.PI / 2, -0.35]); }
}
function parrot() {
  const o = new THREE.Group(), body = bag(), head = bag(), wing = [bag(), bag()];
  body.add('gloss', ball(0.34), '#e8332c', [0, 0.45, 0], [0, 0, 0], [0.9, 1.25, 0.95]); body.add('gloss', coneG(0.17, 0.95), '#2457d8', [0, -0.1, -0.32], [Math.PI + 0.5, 0, 0]);
  for (const x of [-0.12, 0.12]) body.stick('matte', [x, 0.1, 0], [x, -0.04, 0.06], 0.05, '#e0a030');
  head.add('gloss', ball(0.27), '#e8332c', [0, 0.1, 0]); head.add('gloss', ball(0.16), '#ffffff', [0, 0.11, 0.15], [0, 0, 0], [1.4, 1, 0.8]);
  for (const x of [-0.11, 0.11]) head.add('matte', ball(0.045, 8), '#111111', [x, 0.16, 0.26]);
  head.add('gloss', coneG(0.13, 0.32), '#ffc21a', [0, 0.02, 0.36], [2.2, 0, 0]);
  [-1, 1].forEach((s, i) => { wing[i].add('gloss', ball(0.3), '#1f9e5a', [s * 0.06, -0.25, 0], [0, 0, 0], [0.3, 1.15, 0.75]); wing[i].add('gloss', ball(0.18), '#ffd23a', [s * 0.09, -0.12, 0.02], [0, 0, 0], [0.35, 1, 1]); });
  const H = head.done(), W = wing.map((w) => w.done());
  H.position.set(0, 0.95, 0.04); W.forEach((w, i) => { w.position.set((i ? 1 : -1) * 0.27, 0.72, 0); o.add(w); });
  body.done(o); o.add(H); o.userData = { H, W }; return o;
}
function palm(B, x, y, z, h, lean, seed) {
  const r = rng(seed), top = [x + lean[0], y + h, z + lean[1]];
  let p = [x, y, z];
  for (let i = 1; i <= 7; i++) { const k = i / 7, q = [x + lean[0] * k * k, y + h * k, z + lean[1] * k * k]; B.stick('matte', p, q, 0.2 - 0.08 * k + 0.035, i % 2 ? '#8a6038' : '#a0744a', 0.2 - 0.08 * k); p = q; }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + r(), len = 1.7 + r() * 0.8, g = new THREE.PlaneGeometry(len, 0.62, 12, 2), q = g.attributes.position;
    for (let n = 0; n < q.count; n++) { const u = q.getX(n) / len + 0.5, v = q.getY(n); q.setXYZ(n, u * len, 0.55 * u - 1.35 * u * u - Math.abs(v) * 0.5, v * (1 - u * u * 0.9) * (1 + 0.3 * ((n % 2) - 0.5))); }
    g.computeVertexNormals(); B.add('leafy', g, i % 2 ? '#2f8f3c' : '#4fae44', top, [0, a, 0]);
  }
  for (let i = 0; i < 3; i++) B.add('gloss', ball(0.16, 8), '#7a4a20', [top[0] + Math.cos(i * 2.1) * 0.2, top[1] - 0.18, top[2] + Math.sin(i * 2.1) * 0.2]);
}
function bush(B, x, y, z, s, seed) {
  const r = rng(seed);
  for (let i = 0; i < 9; i++) { const a = r() * TAU, len = s * (0.7 + r() * 0.8), g = ball(1, 6); B.add('leafy', g, ['#2e7a38', '#46993c', '#6db548', '#1f6238'][i % 4], [x + Math.cos(a) * len * 0.45, y + len * 0.35, z + Math.sin(a) * len * 0.45], [0, -a, 0.55], [len * 0.6, len * 0.09, len * 0.22]); }
  if (r() < 0.45) B.add('gloss', ball(0.13, 8), r() < 0.5 ? '#ff5a78' : '#ffd23a', [x, y + s * 0.75, z]);
}
function zzz() {
  const t = pic('zzz', (g, s) => { g.clearRect(0, 0, s, s); g.font = `bold ${s * 0.42}px sans-serif`; g.textAlign = 'center'; g.lineWidth = 34; g.strokeStyle = '#2a2a55'; g.strokeText('Z', s * 0.3, s * 0.82); g.strokeText('z', s * 0.62, s * 0.52); g.strokeText('z', s * 0.82, s * 0.3); g.fillStyle = '#ffffff'; g.fillText('Z', s * 0.3, s * 0.82); g.fillText('z', s * 0.62, s * 0.52); g.fillText('z', s * 0.82, s * 0.3); });
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); m.userData.fx = true; return m;
}
function snore(g, anim, p, phase) {
  const z = zzz(); g.add(z);
  anim.push((t) => { const k = (t * 0.35 + phase) % 1; z.position.set(p[0] + k * 0.45, p[1] + 0.35 + k * 1.1, p[2]); z.scale.setScalar(0.35 + 0.55 * k); z.material.opacity = Math.sin(k * Math.PI); });
}

// ---- 海と空 ----
const NOISE = `float H(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float N(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(H(i), H(i + vec2(1, 0)), f.x), mix(H(i + vec2(0, 1)), H(i + 1.), f.x), f.y); }`;
// 岸の泡を出す場所: 中心 x, z, 半径 x, z
const SHORE = [[40.5, 38.5, 3.2, 6.6], [40.5, 20.5, 3.4, 3.8], [40, 4, 6, 10], [28, 1, 7, 3.4], [19, 1.5, 3, 2.6], [5, 1.5, 5, 5], [-2, 18, 11.5, 4.6], [-14, 11, 7, 9], [5, 10, 1.6, 6]];
function ocean() {
  const g = new THREE.PlaneGeometry(150, 130, 96, 84).rotateX(-Math.PI / 2).translate(13, level, 17);
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: U.t, uBall: U.ball, uDeep: U.deep, uShallow: U.shallow, uSky: U.sky, uHaze: U.haze, uStorm: U.storm, uFlash: U.flash, uSun: U.sun, uShore: { value: SHORE.map((s) => new THREE.Vector4(...s)) } },
    vertexShader: `uniform float uT, uStorm; varying vec3 vP; varying float vW; void main() { vec3 p = position; float a = .1 + .3 * uStorm; float w = sin(p.x * .55 + uT * 1.6) * sin(p.z * .42 - uT * 1.1) + .5 * sin((p.x + p.z) * 1.15 + uT * 2.3); p.y += w * a * .55; vW = w; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uT, uStorm, uFlash, uSun; uniform vec3 uBall, uDeep, uShallow, uSky, uHaze; uniform vec4 uShore[${SHORE.length}]; varying vec3 vP; varying float vW; ${NOISE}
      void main() {
        float shore = 9.; for (int i = 0; i < ${SHORE.length}; i++) { vec2 q = (vP.xz - uShore[i].xy) / uShore[i].zw; q *= q; shore = min(shore, (sqrt(sqrt(q.x * q.x + q.y * q.y)) - 1.) * min(uShore[i].z, uShore[i].w)); }
        vec2 p = vP.xz; float n = N(p * .7 + vec2(uT * .35, -uT * .2)), n2 = N(p * 1.9 - vec2(uT * .5, uT * .3));
        vec3 c = mix(uDeep, uShallow, smoothstep(5.5, -.5, shore + (n - .5) * 2.));
        c = mix(c, uSky, smoothstep(.45, 1.15, vW * .35 + n * .65) * .5);
        float crest = smoothstep(.86, 1.25, vW * .42 + n2 * .72);
        c = mix(c, mix(uSky, vec3(1.), .55), crest * (.35 + .45 * uStorm));
        float foam = smoothstep(.55, .0, abs(shore - .35 - .3 * sin(uT * 1.7 + n * 5.) - n2 * .3)) * smoothstep(.22, .5, n2);
        foam = max(foam, smoothstep(.1, 0., abs(shore - 1.7 - .5 * sin(uT * .9 + n * 3.))) * smoothstep(.4, .7, n2) * .7);
        foam *= max(step(-3., vP.x), step(13., vP.z));
        c = mix(c, mix(vec3(.93, .98, 1.), uSky * 1.6, uStorm * .45), foam);
        float gl = pow(max(0., N(p * 3.1 + vec2(uT * 1.3, 0.)) * N(p * 2.3 - vec2(0., uT * 1.1))), 7.);
        c += vec3(1.4, 1.1, .7) * gl * uSun * 5.;
        vec2 cell = floor(p * 1.4), f = fract(p * 1.4) - .5; float k = fract(uT * 1.4 + H(cell)); c += vec3(.5, .7, 1.) * smoothstep(.06, 0., abs(length(f - (vec2(H(cell + 3.), H(cell + 7.)) - .5) * .5) - k * .35)) * (1. - k) * uStorm * .55;
        c += vec3(.55, .65, .9) * uFlash * (.25 + n);
        c = mix(c, uHaze, smoothstep(17., 40., length(vP.xz - uBall.xz)));
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
function backdrop() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: U.t, uTop: U.top, uHaze: U.haze }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT; uniform vec3 uTop, uHaze; ${NOISE} void main() { float c = N(vU * vec2(2.2, 4.) + vec2(uT * .04, 0.)) * .7 + N(vU * vec2(6., 9.) - vec2(uT * .07, 0.)) * .3; gl_FragColor = vec4(mix(uHaze, uTop, smoothstep(-.3, 1., vU.y)) * (.82 + .4 * c), 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -1000; m.userData.fx = true; return m;
}
function rain() {
  const n = 700, g = new THREE.PlaneGeometry(0.022, 0.85), ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.attributes.position = g.attributes.position; ig.instanceCount = n;
  const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = R();
  ig.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 3));
  const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.t, uBall: U.ball, uStorm: U.storm },
    vertexShader: 'attribute vec3 aS; uniform float uT, uStorm; uniform vec3 uBall; varying float vA; void main() { float k = fract(aS.y + uT * (1.3 + aS.x * .4)); vec3 c = uBall + vec3((aS.x - .5) * 26. - k * 2.5, 9. - k * 14., (aS.z - .5) * 26.); vec3 rt = vec3(.7071, 0., -.7071); c += rt * position.x + vec3(.18, 1., 0.) * position.y; vA = uStorm; gl_Position = projectionMatrix * modelViewMatrix * vec4(c, 1.); }',
    fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(vec3(.42, .55, .8) * vA * .5, 1.); }' }));
  m.frustumCulled = false; return fx(m);
}
function bolts({ anim }) {
  const o = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 6, 9), toneMapped: false }), list = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(), B = [], r = rng(60 + i); let p = V3(0, 9, 0);
    for (let k = 0; k < 9; k++) { const q = V3(p.x + (r() - 0.5) * 2, p.y - 1.1, p.z + (r() - 0.5) * 2), d = q.clone().sub(p), c = new THREE.CylinderGeometry(0.04, 0.09, d.length(), 4); c.applyQuaternion(Q.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())); c.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); B.push(c); p = q; }
    g.add(new THREE.Mesh(mergeGeometries(B), mat)); g.position.set(...[[33, level, 30], [44, level, 17], [31, level, 40]][i]); o.add(g); list.push(g);
  }
  anim.push(() => { const i = Math.floor(U.t.value / 5.3) % 3; list.forEach((g, k) => { g.visible = k === i && U.flash.value > 0.55; }); });
  return fx(o);
}

// ---- 場所 ----
function cliff(B, sheet, depth, out, color, seed) { // 道の下を岩の斜面で海まで埋める
  const { pts, nu, nv } = sheet, W = nu + 1, r = rng(seed);
  for (const j of [0, nv]) {
    const s = j ? 1 : -1;
    for (let i = 0; i < nu; i += 2) {
      const a = pts[j * W + i], n = pts[(j ? 0 : nv) * W + i], dx = a[0] - n[0], dz = a[2] - n[2], l = Math.hypot(dx, dz) || 1, h = a[1] - depth, q = 0.7 + r() * 0.55;
      B.add('matte', lumpy(1, seed + i, 0.3, 1), color, [a[0] - dx / l * 0.45 + dx / l * out * s * s, a[1] - q * 1.25 - 0.28, a[2] - dz / l * 0.45 + dz / l * out], [0, r() * 6, 0], [q, q, q]);
      if (h > 2) B.add('matte', lumpy(1, seed + i + 5, 0.25, 1), color, [a[0], a[1] - 2.6 - q, a[2]], [0, r() * 6, 0], [q * 1.2, 1.9, q * 1.2]);
    }
  }
}
function wreck(anim) {
  const o = new THREE.Group(), tilt = new THREE.Group(), B = bag(), lamp = bag();
  const cx = 40.5, cz = 38.5;
  // 船体。上の縁が甲板の外周、下へ行くほど細くなる
  const ring = []; for (let i = 0; i <= 14; i++) ring.push([38 - 0.12, 44.12 - i * 0.8]);
  const hull = (s) => {
    const pos = [], col = [], c = new THREE.Color(), rows = 7;
    const P = (i, k) => { const z = 44.15 - (i / 16) * 11.3, q = k / rows, bow = sm(0.7, 1, i / 16), w = (2.66 - 1.55 * q * q) * (1 - bow * 0.55 * q) + Math.sin(q * 3.1) * 0.28; return [cx + s * w - cx, DECK - 0.12 - q * 3.9 - DECK, z - cz - s * 0 + (i / 16 - 0.5) * q * -1.4]; };
    for (let i = 0; i < 16; i++) for (let k = 0; k < rows; k++) {
      const a = P(i, k), b = P(i + 1, k), d = P(i, k + 1), e = P(i + 1, k + 1);
      c.set(k === 1 ? '#c8942e' : k % 2 ? '#3f2416' : '#5a341e');
      for (const v of s > 0 ? [a, b, d, b, e, d] : [a, d, b, b, d, e]) { pos.push(...v); col.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return [g, col];
  };
  for (const s of [-1, 1]) { const [g, col] = hull(s); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, phys({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, clearcoat: 0.4 })); tilt.add(shade(m)); }
  const rel = (x, y, z) => [x - cx, y - DECK, z - cz];
  const stern = new THREE.ExtrudeGeometry(new THREE.Shape([[-2.7, 0], [2.7, 0], [2.5, -1.4], [1.9, -2.8], [1.1, -3.9], [-1.1, -3.9], [-1.9, -2.8], [-2.5, -1.4]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.3, bevelEnabled: false });
  B.add('matte', stern, '#4a2a18', rel(cx, DECK - 0.1, 44.05));
  B.add('gold', boxG(5.3, 0.14, 0.12), '#c8942e', rel(cx, DECK - 0.55, 44.4)); B.add('gold', boxG(4.6, 0.12, 0.12), '#c8942e', rel(cx, DECK - 1.75, 44.4));
  for (const x of [-1.6, 0, 1.6]) { B.add('glow', boxG(0.62, 0.72, 0.1), '#ffb33c', rel(cx + x, DECK - 1.1, 44.38)); B.add('matte', boxG(0.08, 0.8, 0.14), '#2a160a', rel(cx + x, DECK - 1.1, 44.4)); B.add('matte', boxG(0.72, 0.08, 0.14), '#2a160a', rel(cx + x, DECK - 1.1, 44.4)); }
  // 舷の手すりの柱と灯り
  for (const x of [37.86, 43.14]) for (let z = 33.3; z <= 44; z += 1.33) { B.add('matte', cylG(0.075, 0.09, 0.42, 8), '#8a5a30', rel(x, DECK + 0.9, z)); B.add('gold', ball(0.11, 8), '#e8b84a', rel(x, DECK + 1.16, z)); }
  for (const x of [37.86, 43.14]) B.stick('matte', rel(x, DECK + 1.06, 33.3), rel(x, DECK + 1.06, 44), 0.06, '#a87444');
  const lanterns = [[37.8, DECK + 1.7, 43.9], [43.2, DECK + 1.7, 43.9], [37.8, DECK + 1.7, 33.4], [43.2, DECK + 1.7, 33.4]];
  for (const [x, y, z] of lanterns) { B.stick('iron', rel(x, DECK + 0.8, z), rel(x, y - 0.2, z), 0.04, '#333340'); lamp.add('glow', ball(0.17, 10), '#ffb445', rel(x, y, z), [0, 0, 0], [1, 1.3, 1]); B.add('iron', coneG(0.24, 0.2, 8), '#2a2a36', rel(x, y + 0.3, z)); }
  // 折れて海へ倒れかけた帆柱と破れた帆。甲板の道の左右に寄せる
  B.stick('matte', rel(37.5, DECK - 0.5, 41), rel(34.6, DECK + 4.6, 37.4), 0.22, '#7a4c28', 0.15);
  B.stick('matte', rel(33.8, DECK + 2.8, 39.2), rel(37.3, DECK + 4.9, 35.2), 0.1, '#7a4c28');
  const sail = new THREE.PlaneGeometry(4.2, 3, 14, 10), p = sail.attributes.position, keep = [];
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i); p.setZ(i, 0.55 * Math.cos(u * 0.7) + 0.12 * Math.sin(u * 4 + v * 3)); if (v < -1.1) p.setY(i, v + Math.abs(Math.sin(u * 5.3)) * 0.9); }
  sail.computeVertexNormals(); B.add('leafy', sail, '#cfc4ac', rel(35.3, DECK + 2.3, 37.4), [0.15, 0.95, 0.5]);
  // 道になっている帆柱: 床の下の太い丸太、鉄の帯、帆げたと裂けた帆
  const trunk = [[40.5, 7.3, 34], [40.2, 7.55, 30.5], [40.9, 8.05, 27], [40.5, 8.5, 23]];
  trunk.slice(1).forEach((b, i) => { const a = trunk[i]; B.stick('matte', rel(...a), rel(...b), 0.78, '#8a5a30', 0.7, 14); B.add('iron', torG(0.8, 0.09, 24), '#3a3a46', rel(...b), [0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0]); });
  B.stick('matte', rel(36.6, 7.6, 27.4), rel(44.8, 8.3, 26.6), 0.2, '#7a4c28', 0.13);
  for (const s of [-1, 1]) {
    const cloth = new THREE.PlaneGeometry(2.4, 2.6, 10, 8), q = cloth.attributes.position;
    for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getY(i); q.setZ(i, 0.4 * Math.cos(u * 1.2) + 0.12 * Math.sin(u * 5 + v * 4)); if (v < -0.9) q.setY(i, v + Math.abs(Math.sin(u * 6.1 + s)) * 0.9); }
    cloth.computeVertexNormals(); B.add('leafy', cloth, '#d8ccb0', rel(40.6 + s * 2.8, 6.6 + s * 0.3, 27 - s * 0.4), [0, -0.1, 0]);
    B.stick('matte', rel(40.6 + s * 4, 8 + s * 0.35, 27 - s * 0.4), rel(40.5 + s * 1.4, 8.6, 23.4), 0.03, '#c8a870');
  }
  // 舵輪
  B.add('matte', torG(0.62, 0.075), '#9a6a38', rel(43.6, DECK + 1.3, 42.2), [0, Math.PI / 2, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.stick('matte', rel(43.6, DECK + 1.3, 42.2), rel(43.6, DECK + 1.3 + Math.sin(a) * 0.85, 42.2 + Math.cos(a) * 0.85), 0.045, '#b07c44'); }
  B.stick('matte', rel(43.5, DECK + 0.6, 42.2), rel(43.6, DECK + 1.3, 42.2), 0.14, '#6a4424');
  // 船首像
  B.stick('matte', rel(40.5, DECK - 1, 33.1), rel(42.9, DECK + 0.2, 31.4), 0.14, '#7a4c28'); B.add('gold', ball(0.3), '#e8b84a', rel(43, DECK + 0.35, 31.3));
  B.done(tilt); const L = lamp.done(); tilt.add(L);
  tilt.position.set(cx, DECK, cz); o.add(tilt);
  anim.push((t, w) => {
    tilt.rotation.set(-0.035 * Math.sin(w.t * 0.6 + 1), 0, 0.06 * Math.sin(w.t * 0.9));
    L.children.forEach((m) => { m.scale.setScalar(1 + 0.015 * Math.sin(t * 13) * Math.sin(t * 7)); });
  });
  return o;
}
function flotsam(anim) { // 漂う樽と木箱、手紙の瓶
  const o = new THREE.Group(), items = [];
  const spots = [[35, 32, 'barrel'], [45.5, 36, 'crate'], [36, 26, 'plank'], [44.6, 28, 'barrel'], [35.5, 44, 'crate'], [45, 45, 'plank'], [34, 20, 'barrel'], [45.6, 14, 'bottle']];
  spots.forEach(([x, z, kind], i) => {
    const B = bag();
    if (kind === 'barrel') { B.add('matte', cylG(0.42, 0.42, 0.95), '#8a5428', [0, 0, 0], [0, 0, Math.PI / 2]); for (const k of [-0.3, 0.3]) B.add('iron', torG(0.44, 0.04), '#444450', [k, 0, 0], [0, Math.PI / 2, 0]); }
    else if (kind === 'crate') { B.add('matte', boxG(0.8, 0.8, 0.8), '#a06c34'); for (const s of [-0.41, 0.41]) B.add('matte', boxG(0.06, 1.05, 0.12), '#6a4420', [s, 0, 0], [0.78, 0, 0]); }
    else if (kind === 'plank') for (let k = 0; k < 3; k++) B.add('matte', boxG(1.7 - k * 0.3, 0.1, 0.28), '#7a4c2a', [k * 0.1, 0, k * 0.36 - 0.36], [0, k * 0.12, 0]);
    else { B.add('gloss', cylG(0.22, 0.22, 0.6), '#4ac8a0', [0, 0, 0], [0, 0, 1.2]); B.add('gloss', cylG(0.08, 0.1, 0.3), '#4ac8a0', [-0.4, 0.16, 0], [0, 0, 1.2]); B.add('matte', cylG(0.09, 0.09, 0.12), '#a0703c', [-0.55, 0.22, 0], [0, 0, 1.2]); B.add('matte', cylG(0.1, 0.1, 0.42), '#fff0c8', [0.02, 0, 0.02], [0, 0, 1.2]); }
    const g = B.done(); g.position.set(x, level + 0.1, z); o.add(g); items.push([g, i, x, z]);
  });
  anim.push((t) => { for (const [g, i] of items) { g.position.y = level + 0.12 + 0.18 * Math.sin(t * 1.3 + i * 2) * (0.4 + U.storm.value); g.rotation.set(0.2 * Math.sin(t + i), i * 1.3 + t * 0.05, 0.25 * Math.sin(t * 1.4 + i * 3) * (0.4 + U.storm.value)); } });
  return o;
}
function reef(B) { // 大砲の岩と嵐の岩礁
  const r = rng(91);
  for (const [x, z, s, h] of [[38.2, 18.6, 1.2, 3], [42.8, 18.8, 1.3, 3.2], [38.4, 22.6, 1.1, 2.7], [42.9, 22.3, 1.2, 2.8], [40.5, 17.6, 1.1, 2.6], [34.6, 24, 1, 1.5], [46, 25, 1.4, 2.2], [46.5, 19, 0.9, 1.4], [34, 30, 0.8, 1.2], [46.8, 33, 1.1, 1.8], [33.5, 17, 1.3, 2.4], [46, 41, 0.8, 1.3]]) {
    B.add('matte', lumpy(1, x + z, 0.3), r() < 0.5 ? '#565a70' : '#646880', [x, level + h * 0.32, z], [0, r() * 6, 0], [s, h * 0.62, s]);
    B.add('matte', lumpy(1, x, 0.3, 1), '#3d5a50', [x + 0.2, level + 0.05, z + 0.2], [0, 0, 0], [s * 1.35, 0.3, s * 1.35]);
  }
  // 大砲の台座の脇に立てた旗
  B.stick('matte', [43.4, ROCK - 0.6, 18.6], [43.4, ROCK + 2.4, 18.6], 0.07, '#8a5a30');
}
function flag(color) {
  const g = new THREE.PlaneGeometry(1.3, 0.85, 14, 6), p = g.attributes.position; g.translate(0.68, 0, 0);
  const t = pic('jolly' + color, (c, s) => {
    base(c, s, color); c.fillStyle = '#f6f0dc'; c.strokeStyle = '#f6f0dc'; c.lineWidth = s * 0.06; c.lineCap = 'round';
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.24, s * (0.5 - d * 0.3)); c.lineTo(s * 0.76, s * (0.5 + d * 0.3)); c.stroke(); }
    c.beginPath(); c.arc(s / 2, s * 0.42, s * 0.2, 0, 7); c.fill(); c.fillRect(s * 0.4, s * 0.52, s * 0.2, s * 0.16);
    c.fillStyle = color; for (const d of [-1, 1]) { c.beginPath(); c.arc(s / 2 + d * s * 0.08, s * 0.42, s * 0.05, 0, 7); c.fill(); }
  });
  const m = new THREE.Mesh(g, phys({ map: t, side: THREE.DoubleSide, roughness: 0.8, emissive: '#222222', emissiveMap: t }));
  m.castShadow = true;
  const rest = Float32Array.from(p.array);
  m.userData.wave = (time, k) => { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(rest[i * 3] * 4.5 - time * 6) * 0.14 * rest[i * 3] * k); p.needsUpdate = true; g.computeVertexNormals(); };
  return m;
}
function cannon(m, { anim }) { // 玉を砲口に入れて撃つ、岩に埋まった大砲
  const o = new THREE.Group(), ring = new THREE.Group(), B = bag(), G = bag();
  B.add('iron', new THREE.CylinderGeometry(0.52, 0.52, 0.04, 32), '#0c0a10', [0, -0.005, 0]);
  B.add('gold', torG(0.62, 0.11, 40), '#d8a23c', [0, 0.03, 0], [Math.PI / 2, 0, 0]); B.add('iron', torG(0.84, 0.13, 40), '#3a3a48', [0, -0.02, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; B.add('gold', ball(0.07, 8), '#f0c050', [Math.cos(a) * 0.84, 0.1, Math.sin(a) * 0.84]); }
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) G.add('glow', boxG(0.5, 0.03, 0.13), '#ffb22e', [s * 0.19, 0.025, -1.2 - k * 0.55], [0, s * 0.62, 0]);
  B.done(ring); const chev = G.done(); ring.add(chev); ring.position.set(m.x, m.y, m.z); o.add(ring);
  // 脇にそびえる大砲。撃つと後ろへ下がる
  const C = bag(), gun = new THREE.Group();
  C.add('iron', cylG(0.44, 0.66, 3.1, 22), '#34343f', [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (const [z, r] of [[-1.55, 0.52], [-0.6, 0.56], [0.7, 0.64], [1.5, 0.7]]) C.add('gold', torG(r, 0.085, 26), '#c8942e', [0, 0, z]);
  C.add('iron', ball(0.66), '#34343f', [0, 0, 1.55]); C.add('gold', ball(0.19), '#c8942e', [0, 0, 2.25]); C.add('iron', cylG(0.3, 0.3, 0.06, 20), '#000000', [0, 0, -1.58], [Math.PI / 2, 0, 0]);
  C.done(gun);
  const carriage = bag();
  for (const s of [-1, 1]) { carriage.add('matte', boxG(0.24, 0.75, 1.9), '#8a3a2a', [s * 0.66, -0.55, 0.3]); for (const z of [-0.45, 0.95]) { carriage.add('matte', cylG(0.45, 0.45, 0.24, 18), '#6a4020', [s * 0.92, -0.85, z], [0, 0, Math.PI / 2]); carriage.add('gold', cylG(0.13, 0.13, 0.3, 10), '#c8942e', [s * 0.94, -0.85, z], [0, 0, Math.PI / 2]); } }
  const big = new THREE.Group(); gun.position.y = 0.05; gun.rotation.x = 0.42; big.add(gun); carriage.done(big); big.position.set(m.x - 3.15, m.y + 0.4, m.z + 0.3); o.add(big);
  const rock = bag(); rock.add('matte', lumpy(1.35, 4, 0.22), '#5a5e74', [m.x - 3.15, m.y - 2.2, m.z + 0.3], [0, 0.4, 0], [1.15, 1.6, 1.3]); rock.done(o);
  const flash = fx(new THREE.Mesh(ball(1, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4, 1.4), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))); o.add(flash);
  const smoke = new THREE.InstancedMesh(ball(1, 10), phys({ color: '#d8d4e0', roughness: 1, emissive: '#55505e', transparent: true, opacity: 0.45 }), 26); smoke.frustumCulled = false; o.add(fx(smoke));
  const D = new THREE.Object3D(), mouth = [m.x - 3.15, m.y + 1.2, m.z - 1.25], rr = rng(5), S = Array.from({ length: 26 }, (_, i) => ({ at: i < 13 ? mouth : [m.x, m.y + 0.3, m.z], v: [(rr() - 0.5) * 2.4, rr() * 1.8, (rr() - (i < 13 ? 0.95 : 0.3)) * 2.6], s: 0.2 + rr() * 0.36 }));
  // 飛んでいく玉が引く火の粉の尾
  const trail = new THREE.InstancedMesh(ball(1, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.5, 0.08), toneMapped: false, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }), 64);
  // 朝日を受けた玉の縁
  const rim = fx(new THREE.Mesh(ball(0.4, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying float vF; varying vec3 vN; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vF = abs(dot(vN, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vF; varying vec3 vN; void main() { float a = pow(1. - vF, 2.) * smoothstep(0., .2, vF); gl_FragColor = vec4(vec3(1.4, .85, .35) * a * (1. + .6 * vN.y), 1.); }' }))); o.add(rim);
  trail.frustumCulled = false; o.add(fx(trail));
  anim.push((t, w) => {
    const flying = m.hit && w.t - m.hit >= 0 && w.t - m.hit < 1.6, b = w.ball;
        rim.visible = !!flying; if (b) rim.position.set(b.x, b.y, b.z);
    FLY.on = !!flying;
    const G = w.g, age = flying ? w.t - m.hit : 0, v = b ? Math.hypot(b.vx, b.vy, b.vz) : 1;
    trail.visible = !!(flying && b);
    for (let i = 0; i < 64; i++) {
      const t = (0.6 + i * 0.12) / Math.max(v, 6), on = trail.visible && t < age;
      if (on) D.position.set(b.x - b.vx * t, b.y - b.vy * t - 0.5 * G * t * t, b.z - b.vz * t);
      D.scale.setScalar(on ? (0.25 + (i % 3) * 0.04) * Math.pow(1 - i / 64, 0.8) : 0); D.updateMatrix(); trail.setMatrixAt(i, D.matrix);
    }
    trail.instanceMatrix.needsUpdate = true;
    const a = m.hit ? w.t - m.hit : 9, k = a < 0 ? 9 : a;
    chev.visible = k > 2 && Math.sin(t * 5) > -0.5;
    gun.position.z = k < 2 ? 0.55 * Math.exp(-k * 2.4) * (1 - Math.exp(-k * 40)) : 0;
    flash.visible = k < 0.22; flash.position.set(...mouth); flash.scale.setScalar(0.3 + k * 6);
    smoke.visible = k < 2.4;
    S.forEach((q, i) => { const e = (1 - Math.exp(-k * 3)) / 1.6; D.position.set(q.at[0] + q.v[0] * e, q.at[1] + q.v[1] * e + k * 0.25, q.at[2] + q.v[2] * e); D.scale.setScalar(k < 2.4 ? q.s * Math.min(1, k * 7) * (1 - k / 2.4) : 0); D.updateMatrix(); smoke.setMatrixAt(i, D.matrix); });
    smoke.instanceMatrix.needsUpdate = true;
  });
  return o;
}
function beach(B, g, anim) { // 白浜: ヤシ、ハンモックで昼寝する海賊、舟、貝
  for (const [x, z, h, l, s] of [[35.2, -3, 4.2, [-0.9, -0.4], 3], [46, -2, 4.6, [1, -0.6], 4], [46.2, 7.5, 3.6, [1.2, 0.5], 5], [35, 8.5, 3.8, [-1.2, 0.2], 6], [42.5, -5.2, 4.8, [0.4, -0.9], 7], [47, 12, 2.8, [0.8, 0.8], 8]]) {
    B.add('matte', lumpy(1.2, s, 0.15), '#d8b272', [x, BEACH - 2.2, z], [0, s, 0], [1.1, 1.7, 1.1]);
    palm(B, x, BEACH - 0.25, z, h, l, s);
  }
  // ハンモック
  for (const [x, z, col, ph] of [[45.6, 2, '#d8433c', 0], [34.7, 4.5, '#2f7fc8', 0.5]]) {
    const H = bag(), hm = new THREE.Group();
    const cloth = new THREE.PlaneGeometry(2.4, 1, 16, 4), p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 1.2, v = p.getY(i) / 0.5; p.setXYZ(i, u * 1.2, u * u * 0.55 + v * v * 0.2 - 0.75, v * 0.5 * (1 - u * u * 0.6)); }
    cloth.computeVertexNormals(); H.add('leafy', cloth, col);
    for (const s of [-1, 1]) H.stick('matte', [s * 1.2, -0.2, 0], [s * 1.5, 0.15, 0], 0.035, '#e8d8a8');
    sleeper(H, [-0.05, -0.85, 0], 0, '#f4f0e0');
    H.done(hm); hm.position.set(x, BEACH + 1.15, z); hm.rotation.y = Math.PI / 2; g.add(hm);
    for (const s of [-1, 1]) B.stick('matte', [x, BEACH - 1.6, z + s * 1.6], [x, BEACH + 1.45, z + s * 1.5], 0.12, '#7a5030', 0.09);
    B.add('matte', lumpy(1, x, 0.14), '#d8b272', [x, BEACH - 2, z], [0, 0, 0], [0.9, 1.4, 1.9]);
    snore(g, anim, [x, BEACH + 0.7, z - 0.7], ph);
    anim.push((t) => { hm.rotation.x = 0.11 * Math.sin(t * 1.1 + ph * 6); });
  }
  // 浜に上げた小舟
  B.add('matte', new THREE.SphereGeometry(1, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2), '#2f6fb0', [47.3, BEACH - 0.1, -6], [0, 0.7, 0.15], [1.8, 0.8, 0.8]);
  B.add('matte', torG(1, 0.08, 30), '#e8c060', [47.3, BEACH - 0.1, -6], [Math.PI / 2, 0.15, 0.7], [1.8, 0.8, 1]);
  const r = rng(8);
  for (let i = 0; i < 34; i++) { const x = r() < 0.5 ? 35.9 - r() * 0.4 : 45.1 + r() * 0.5, z = -4.5 + r() * 16; B.add('gloss', ball(0.12, 8), ['#ff9a8a', '#ffd0a0', '#ffffff', '#ff6a50'][i % 4], [x, BEACH - 0.06, z], [0, r() * 6, 0], [1.2, 0.45, 1]); }
}
function jungle(B, kit, g, anim) {
  const s = kit.lv.sheets.find((q) => q.skin === 'jungle');
  cliff(B, s, level, 0.25, '#5a7a48', 3);
  const r = rng(13);
  for (let i = 0; i <= s.nu; i += 2) for (const j of [0, s.nv]) {
    const a = s.pts[j * (s.nu + 1) + i], n = s.pts[(j ? 0 : s.nv) * (s.nu + 1) + i], dx = a[0] - n[0], dz = a[2] - n[2], l = Math.hypot(dx, dz) || 1, d = 0.75 + r() * 0.5;
    if (a[0] > 35) continue;
    // 手前(大きい z)の茂みは低くして玉を隠さない
    const front = dx + dz > 0, x = a[0] + dx / l * d, z = a[2] + dz / l * d;
    bush(B, x, a[1] - (front ? 1.35 : 0.55), z, front ? 0.75 : 1.15, i * 7 + j);
    B.add('matte', lumpy(1, i + j, 0.2, 1), '#4a5a40', [x, a[1] - 2.6, z], [0, r() * 6, 0], [0.9, 1.5, 0.9]);
  }
  for (const [x, z, h, l, k] of [[33.5, -4.5, 4.4, [-0.6, -0.8], 21], [29.5, -3.8, 5.2, [0.8, -0.7], 22], [23.5, -1.6, 4.4, [-0.8, -0.8], 23], [21, -3.6, 3.6, [0.6, -0.4], 24], [26, -5, 3.8, [0.2, -1], 25], [14, -4.5, 4.2, [-0.5, -0.6], 26], [34, 7, 2.6, [-0.7, 0.9], 27]]) {
    B.add('matte', lumpy(1.4, k, 0.2), '#3f6440', [x, level + 0.5, z], [0, k, 0], [1.2, 1.3, 1.2]);
    palm(B, x, level + 1, z, h, l, k);
  }
  // つり橋の柱と綱
  for (const x of [17.25, 7.75]) for (const z of [0.02, 2.98]) { B.stick('matte', [x, level - 0.3, z], [x, HIGH + 1.25, z], 0.17, '#6a4424', 0.13); B.add('matte', coneG(0.2, 0.22), '#c8942e', [x, HIGH + 1.36, z]); }
  const br = kit.lv.sheets.find((q) => q.skin === 'bridge'), W = br.nu + 1, R2 = [];
  for (const j of [0, br.nv]) {
    const z = j ? 2.98 : 0.02;
    for (let i = 0; i < br.nu; i += 2) {
      const q = bag(), grp = q; grp.stick('matte', [0, 0, 0], [0, 0.85, 0], 0.035, '#c8a86a');
      const m = grp.done(); g.add(m); R2.push([m, j * W + i, z]);
    }
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(17.25, HIGH + 1.15, z), V3(12.5, HIGH + 0.75, z), V3(7.75, HIGH + 1.15, z)]), 30, 0.06, 6), phys({ color: '#c8a86a', roughness: 0.9 })); g.add(rope);
    R2.push([rope, -1, z]);
  }
  anim.push(() => {
    for (const [m, n, z] of R2) if (n >= 0) { const p = br.pts[n]; m.position.set(p[0], p[1], z); const u = (17.25 - p[0]) / 9.5; m.scale.y = (1.15 - 0.4 * 4 * u * (1 - u) + (HIGH - p[1])) / 0.85; }
  });
}
function shark(anim) { // 眼帯のサメ
  const o = new THREE.Group(), body = new THREE.Group(), B = bag();
  B.add('gloss', ball(0.8, 20), '#5a7894', [0, 0, 0], [0, 0, 0], [0.85, 0.8, 1.9]);
  B.add('gloss', ball(0.72, 20), '#e8eef4', [0, -0.14, 0.15], [0, 0, 0], [0.82, 0.7, 1.82]);
  B.add('gloss', coneG(0.42, 0.95, 4), '#4a6884', [0, 0.85, -0.2], [-0.35, 0, 0], [0.3, 1, 1]);
  B.add('gloss', coneG(0.5, 1, 4), '#4a6884', [0, 0.2, -1.7], [-1, 0, 0], [0.22, 1, 1]);
  for (const x of [-1, 1]) B.add('gloss', coneG(0.3, 0.9, 4), '#4a6884', [x * 0.75, -0.2, 0.2], [0, 0, -x * 1.9], [1, 1, 0.3]);
  B.add('gloss', ball(0.16, 10), '#ffffff', [-0.45, 0.36, 1.05]); B.add('matte', ball(0.08, 8), '#111111', [-0.52, 0.39, 1.17]);
  B.add('matte', cylG(0.21, 0.21, 0.07, 16), '#15121a', [0.47, 0.38, 1.08], [Math.PI / 2 - 0.25, 0, -0.45]); B.add('matte', torG(0.57, 0.035, 30), '#15121a', [0, 0.28, 0.98], [0.1, 0, -0.35]);
  for (let i = -3; i <= 3; i++) B.add('gloss', coneG(0.06, 0.15, 5), '#ffffff', [i * 0.11, -0.16, 1.45 - Math.abs(i) * 0.06], [Math.PI, 0, 0]);
  B.done(body); o.add(body);
  let up = 0;
  anim.push((t, w) => {
    const b = w.ball, near = b.x > 5 && b.x < 19 && b.z < 6 && b.y > 7;
    up = mix(up, near ? 1 : 0, 0.035);
    o.position.set(12.4 + Math.sin(t * 0.5) * 2.6 * (1 - up), level - 0.75 + up * 1.5 + Math.sin(t * 2) * 0.08, 5.2 - up * 0.8);
    o.rotation.set(-0.5 * up, mix(Math.cos(t * 0.5) > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI * 0.9, up), 0);
  });
  return o;
}
function skull(anim) { // 道の奥に座る大きな骸骨の岩
  const o = new THREE.Group(), B = bag(), eyes = bag(), c = '#e8dcc0', d = '#c8b898';
  B.add('matte', lumpy(3, 2, 0.05, 4), c, [0, 1.1, 0], [0, 0, 0], [1.05, 0.95, 0.95]);
  B.add('matte', lumpy(1.6, 5, 0.06, 3), d, [0, -1, 1.2], [0, 0, 0], [1.35, 0.8, 1]);
  for (const s of [-1, 1]) {
    B.add('matte', ball(0.95, 20), '#181018', [s * 1.15, 0.85, 2.45], [0, s * 0.3, s * 0.15], [1, 0.95, 0.6]);
    B.add('matte', torG(0.98, 0.2, 30), d, [s * 1.15, 0.85, 2.7], [0, s * 0.3, 0], [1, 0.95, 1]);
    B.add('matte', lumpy(0.75, s + 3, 0.1), d, [s * 2.2, -0.3, 1.7]);
    eyes.add('glow', ball(0.24, 12), '#ff7a22', [s * 1.05, 0.8, 2.95]);
  }
  B.add('matte', coneG(0.42, 0.75, 3), '#181018', [0, -0.22, 2.95], [Math.PI + 0.25, 0, 0]);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.42, z = 2.75 - i * i * 0.045, gold = i === 2;
    B.add(gold ? 'gold' : 'matte', boxG(0.34, 0.6, 0.3), gold ? '#ffc828' : '#f4ecd4', [x, -1.15, z], [0, i * 0.12, i === -1 ? 0.14 : 0]);
  }
  // 頭に生えた草とヤシ
  for (const [x, y, z, s] of [[-1.4, 3.6, 0.2, 0.9], [-0.4, 3.95, -0.2, 1.1], [1.9, 3.2, -0.6, 0.8]]) bush(B, x, y, z, s, 40 + x * 3 | 0);
  palm(B, 0.8, 3.6, -0.6, 2.4, [0.9, -0.3], 44);
  B.add('matte', lumpy(3.2, 9, 0.2, 3), '#8a7c78', [0, -4.4, 0], [0, 0, 0], [1.25, 1.15, 1.1]);
  B.done(o); const E2 = eyes.done(); o.add(E2);
  const glint = fx(new THREE.Mesh(boxG(0.5, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.4, 2), toneMapped: false }))), g2 = glint.clone(); g2.rotation.z = Math.PI / 2; const star = new THREE.Group(); star.add(glint, g2); star.position.set(0.92, -0.98, 3.0); o.add(star);
  o.position.set(0.2, HIGH + 1.1, -3.7); o.rotation.y = 0.55;
  let near = 0;
  anim.push((t, w) => {
    const b = w.ball; near = mix(near, b.x < 11 && b.z < 9 && b.y > 7 ? 1 : 0, 0.05);
    E2.children.forEach((m) => { m.visible = near > 0.05; m.scale.setScalar(1); });
    E2.scale.setScalar(1); E2.visible = near > 0.05;
    const k = Math.max(0, Math.sin(t * 2.2)) ** 8; star.scale.setScalar(k * 1.3); star.rotation.z = t;
  });
  return o;
}
function falls(x, y, z, w, h, yaw) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 8, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.t },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; vec3 p = position; p.z += (1. - uv.y) * (1. - uv.y) * 1.2; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT; ${NOISE} void main() { float n = N(vec2(vU.x * 14., vU.y * 4. + uT * 3.)) * .7 + N(vec2(vU.x * 31., vU.y * 9. + uT * 5.)) * .3; float e = smoothstep(0., .18, vU.x) * smoothstep(1., .82, vU.x); gl_FragColor = vec4(mix(vec3(.25, .7, .8), vec3(1.1, 1.2, 1.25), smoothstep(.45, .75, n) + smoothstep(.2, 0., vU.y)), e * (.75 + .25 * n)); }` }));
  m.position.set(x, y, z); m.rotation.y = yaw; return fx(m);
}
function coveScene(B, g, anim) { // 潮の引く入り江
  const r = rng(17);
  for (const [x, z, s, h] of [[11.4, 13.4, 1.6, 6.2], [13, 16.5, 1.2, 4], [8.6, 11, 1.3, 5], [-4, 12, 1, 2.4], [2, 23.6, 0.9, 1.6], [-6, 23.8, 1.2, 2.6], [8, 23.4, 0.8, 1.4], [-9.5, 13.2, 1, 2.6], [13.4, 22, 1, 2]]) {
    const c = r() < 0.5 ? '#7a5c50' : '#685048';
    for (const [dx, dz, q, y] of [[0, 0, 0.85, 0.32], [0.9, 0.3, 0.6, 0.12], [-0.6, 0.7, 0.5, 0.06], [0.2, -0.8, 0.55, 0.1]]) B.add('matte', lumpy(1, x * 3 + z + dx * 9, 0.3, 2), c, [x + dx * s, level + h * y, z + dz * s], [0, r() * 6, 0], [s * q, h * (y + 0.18), s * q]);
    if (h > 3) bush(B, x, level + h * 0.78, z, s * 0.75, x * 5 + 90 | 0);
  }
  g.add(falls(11.3, level + 3, 15.4, 1.5, 6, -0.25));
  const foam = bag(); for (let i = 0; i < 14; i++) foam.add('gloss', ball(0.2 + r() * 0.2, 8), '#f4ffff', [10.6 + r() * 1.6, level + 0.1, 16.4 + r() * 0.8], [0, 0, 0], [1, 0.5, 1]); g.add(fx(foam.done()));
  // 珊瑚と海星
  for (let i = 0; i < 46; i++) {
    const x = -10 + r() * 17, s = r() < 0.5 ? -1 : 1, z = track(x) + s * (2.9 + r() * 0.9), col = ['#ff6a78', '#ffa040', '#c86ad8', '#4ac8a8'][i % 4];
    if (i % 3 === 0) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; B.add('gloss', ball(0.14, 8), col, [x + Math.cos(a) * 0.18, level + 0.45, z + Math.sin(a) * 0.18], [0, -a, 0], [1.7, 0.45, 0.6]); } B.add('matte', lumpy(0.4, i, 0.2, 1), '#8a7c78', [x, level + 0.1, z]); }
    else for (let k = 0; k < 4; k++) B.stick('gloss', [x, level - 0.1, z], [x + (r() - 0.5) * 0.7, level + 0.45 + r() * 0.55, z + (r() - 0.5) * 0.7], 0.09, col, 0.045);
  }
  for (let i = 0; i < 16; i++) {
    const x = -10.6 + r() * 17.5, side = i % 2 ? 1 : -1, z = cl(track(x) + side * (2 + r() * 1.3), 14.7, 21.3), q = 0.45 + r() * 0.55;
    for (const [k, col, y] of [[1.22, '#b8a070', 0.006], [1, '#58a8a0', 0.01], [0.55, '#2a8a98', 0.014]]) { const c = new THREE.CircleGeometry(q * k, 24), p = c.attributes.position; for (let j = 1; j < p.count; j++) { const a = Math.atan2(p.getY(j), p.getX(j)), w = 1 + 0.25 * Math.sin(a * 3 + i) + 0.15 * Math.sin(a * 5 + i * 2); p.setXY(j, p.getX(j) * w, p.getY(j) * w); } B.add('gloss', c, col, [x, COVE + y, z], [-Math.PI / 2, 0, i], [1.3, 0.8, 1]); }
    for (let k = 0; k < 4; k++) B.add('leafy', coneG(0.06, 0.55, 3), k % 2 ? '#2f8a58' : '#58a848', [x + (r() - 0.5) * q, COVE + 0.2, z + (r() - 0.5) * q * 0.7], [(r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9]);
  }
  // 満ち潮。玉が舌を滑り始めると引いて、砂の道が現れる
  const tide = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 9.4, 80, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.t, uShallow: U.shallow, uEbb: { value: 0 } },
    vertexShader: 'uniform float uT; varying vec3 vP; void main() { vec3 p = position; p.y += .04 * sin(p.x * 2. + uT * 2.) * sin(p.z * 1.7 - uT * 1.5); vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `uniform float uT, uEbb; uniform vec3 uShallow; varying vec3 vP; ${NOISE} void main() { float n = N(vP.xz * 1.6 + vec2(uT * .5, 0.)), w = smoothstep(.55, .9, N(vP.xz * 3. - vec2(0., uT * .7)) * .5 + n * .5); float e = smoothstep(9.7, 8.6, abs(vP.x)) * smoothstep(4.7, 3.9, abs(vP.z)); gl_FragColor = vec4(uShallow * 1.1 + w * .55, (.62 + w * .3) * e * (1. - uEbb * .85)); }` }));
  tide.position.set(-2, COVE + 0.4, 18); g.add(fx(tide));
  let ebb = 0, last = 0;
  anim.push((t, w) => {
    const b = w.ball, go = (b.x < 9 && b.z > 5) || (b.x < -9 && b.z < 22);
    if (w.t < last) ebb = 0; last = w.t;
    ebb = mix(ebb, go ? 1 : 0, 0.025); tide.position.y = COVE + 0.4 - 0.85 * sm(0, 1, ebb); tide.material.uniforms.uEbb.value = ebb;
  });
}
function cave(B, g, anim) { // 宝の洞窟。壁は奥の 2 面だけ
  const r = rng(27), rock = ['#3a3264', '#4a4078', '#2c2850'];
  for (let z = 3.5; z <= 19; z += 1.55) for (let k = 0; k < 3; k++) B.add('matte', lumpy(1.25, z * 3 + k, 0.24), rock[(k + z | 0) % 3], [-19.6 - r() * 0.7 + k * 0.25, CAVE - 0.6 + k * 1.7, z + r() * 0.5], [r(), r() * 6, 0], k === 2 ? [1, 0.85, 1] : 1);
  for (let x = -18.6; x <= -8; x += 1.55) for (let k = 0; k < 3; k++) B.add('matte', lumpy(1.25, x * 5 + k, 0.24), rock[(k + Math.abs(x) | 0) % 3], [x + r() * 0.5, CAVE - 0.6 + k * 1.7, 2.8 - r() * 0.7 + k * 0.2], [r(), r() * 6, 0], k === 2 ? [1, 0.85, 1] : 1);
  for (let k = 3; k < 5; k++) for (let j = 0; j < 9 - k; j++) { // 奥の角の高い壁
    B.add('matte', lumpy(1.2, j * 9 + k, 0.26), rock[(j + k) % 3], [-19.5 + k * 0.2, CAVE - 0.6 + k * 1.6, 2.8 + j * 1.5], [r(), r() * 6, 0]);
    if (j) B.add('matte', lumpy(1.2, j * 7 + k, 0.26), rock[(j + k + 1) % 3], [-19.5 + j * 1.5, CAVE - 0.6 + k * 1.6, 2.8 + k * 0.2], [r(), r() * 6, 0]);
  }
  for (let i = 0; i <= 14; i++) { // 宝箱の上の岩のアーチと、そこから下がるつらら
    const a = Math.PI * i / 14, x = -13 - Math.cos(a) * 3.6, y = CAVE + 0.3 + Math.sin(a) * 4.7;
    B.add('matte', lumpy(0.8 + r() * 0.25, i * 3 + 1, 0.3), rock[i % 3], [x, y, 3.6], [r(), r() * 6, 0]);
    if (i > 2 && i < 12) { const h = 0.5 + r() * 0.9; B.add('matte', coneG(0.2, h, 7), '#b08a78', [x, y - 0.7 - h / 2, 3.7], [Math.PI, 0, 0]); }
    if (i % 3 === 1) B.add('glow', new THREE.OctahedronGeometry(0.2), ['#48d8ff', '#c070ff', '#40ffb0'][i % 3], [x, y - 0.1, 4.5], [0, i, 0], [1, 1.6, 1]);
  }
  for (const [x, z, col, q] of [[-17.9, 4.2, '#48d8ff', 1.3], [-8.6, 3.9, '#c070ff', 1.1], [-18.1, 17.6, '#40ffb0', 1], [-18.2, 11, '#48d8ff', 0.8]]) for (let i = 0; i < 6; i++) { const h = q * (0.5 + r() * 0.9); B.add('glow', coneG(0.16 * q, h, 5), col, [x + (r() - 0.5) * 0.8, CAVE + h * 0.42, z + (r() - 0.5) * 0.8], [(r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9]); B.add('gloss', coneG(0.2 * q, h * 0.6, 5), '#6a5ab0', [x + (r() - 0.5) * 1.1, CAVE + h * 0.25, z + (r() - 0.5) * 1.1], [(r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2]); }
  // 床の地図の絵: 点線の先に赤いバツ印と、こぼれた金貨
  for (const [x, z] of [[-13, 17.6], [-13.6, 16.6], [-14.1, 15.5], [-13.9, 14.3], [-13.2, 13.3], [-12.5, 12.4], [-12.4, 11.3]]) B.add('matte', boxG(0.14, 0.012, 0.42), '#4a2408', [x, CAVE + 0.008, z], [0, (x + 13.2) * 0.5, 0]);
  for (const a of [0.78, -0.78]) B.add('matte', boxG(0.24, 0.012, 1.3), '#d02838', [-12.6, CAVE + 0.012, 10.4], [0, a, 0]);
  for (let i = 0; i < 90; i++) B.add('gold', new THREE.CylinderGeometry(0.13, 0.13, 0.035, 6), '#ffc830', [-17.6 + r() * 8.2, CAVE + 0.018, 5.2 + r() * 10], [(r() - 0.5) * 0.2, r() * 3, 0]);
  // 金貨の山
  const coin = new THREE.CylinderGeometry(0.19, 0.19, 0.05, 8), piles = [[-17.3, 6.2, 1.5, 1.1], [-16.9, 10, 1.1, 0.7], [-17.2, 14.6, 1.3, 0.8], [-9.6, 5.4, 1.5, 1], [-9.4, 9.8, 0.8, 0.5], [-13.4, 4.9, 1.8, 0.8], [-8.9, 14.4, 0.7, 0.4]];
  const inst = new THREE.InstancedMesh(coin, phys({ color: '#ffc52e', metalness: 0.95, roughness: 0.24, emissive: '#6a3c00' }), 900), D = new THREE.Object3D();
  let n = 0;
  for (const [x, z, rad, h] of piles) {
    B.add('gold', new THREE.SphereGeometry(rad * 0.85, 22, 10, 0, TAU, 0, Math.PI / 2), '#c8901a', [x, CAVE - 0.02, z], [0, 0, 0], [1, h / rad, 1]);
    for (let i = 0; i < 128 && n < 900; i++, n++) { const a = r() * TAU, q = Math.sqrt(r()) * rad; D.position.set(x + Math.cos(a) * q, CAVE + h * Math.sqrt(Math.max(0, 1 - (q / rad) ** 2)) * 0.9 + r() * 0.08, z + Math.sin(a) * q); D.rotation.set((r() - 0.5) * 1.6, r() * 3, (r() - 0.5) * 1.6); D.updateMatrix(); inst.setMatrixAt(n, D.matrix); }
    for (let i = 0; i < 6; i++) B.add('gloss', new THREE.OctahedronGeometry(0.17), ['#ff3a68', '#38d8ff', '#48e870', '#b060ff'][i % 4], [x + (r() - 0.5) * rad, CAVE + h * 0.85, z + (r() - 0.5) * rad], [r(), r(), r()]);
  }
  inst.count = n; inst.castShadow = false; inst.receiveShadow = true; g.add(inst);
  // 王冠と杯
  B.add('gold', cylG(0.34, 0.3, 0.3, 16), '#ffd040', [-13.4, CAVE + 1.05, 4.9]); for (let i = 0; i < 6; i++) B.add('gold', coneG(0.09, 0.28, 6), '#ffd040', [-13.4 + Math.cos(i * TAU / 6) * 0.3, CAVE + 1.33, 4.9 + Math.sin(i * TAU / 6) * 0.3]);
  // 金貨の山で眠る海賊
  sleeper(B, [-17, CAVE + 0.95, 6.3], -0.5, '#c83c38'); snore(g, anim, [-16.3, CAVE + 1.6, 6.1], 0.2);
  sleeper(B, [-9.5, CAVE + 0.85, 5.5], Math.PI + 0.4, '#2f8a68'); snore(g, anim, [-10, CAVE + 1.5, 5.3], 0.7);
  sleeper(B, [-17, CAVE + 0.62, 14.6], 0.3, '#3a5ac8', false); snore(g, anim, [-16.3, CAVE + 1.2, 14.4], 0.45);
  // 松明
  const flames = [];
  for (const [x, z] of [[-18.1, 8.6], [-18.1, 12.8], [-15.2, 3.8], [-11, 3.8]]) {
    B.stick('matte', [x, CAVE, z], [x, CAVE + 1.7, z], 0.07, '#5a3820'); B.add('iron', cylG(0.17, 0.1, 0.2, 10), '#333340', [x, CAVE + 1.75, z]);
    const f = bag(); f.add('glow', coneG(0.14, 0.55, 8), '#d84808', [0, 0.27, 0]); f.add('glow', coneG(0.07, 0.3, 6), '#ff9a20', [0, 0.2, 0.06]); const m = f.done(); m.position.set(x, CAVE + 1.82, z); g.add(m); flames.push(m);
  }
  anim.push((t) => flames.forEach((m, i) => { m.scale.set(1 + 0.12 * Math.sin(t * 17 + i), 1 + 0.25 * Math.sin(t * 11 + i * 2) * Math.sin(t * 7), 1); }));
}
function chest(G, { anim }) { // 終点。開いた宝箱の中身は昼寝用の枕
  const o = new THREE.Group(), B = bag(), lid = bag(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, y = G.h;
  // 床そのものが大きな宝箱の内側。前の板は倒れていて、玉はそこから転がり込む
  const hz = G.z - 0.08, hw = G.w / 2 + 0.12;
  const wall = (w, h, d, x, z) => { B.add('matte', boxG(w, h, d), '#8a3c20', [x, y + h / 2, z]); B.add('gold', boxG(w + 0.04, 0.1, d + 0.04), '#e8b030', [x, y + h, z]); };
  wall(hw * 2 + 0.22, 1.05, 0.22, cx, hz);
  for (const s of [-1, 1]) { wall(0.22, 0.6, G.d + 0.1, cx + s * hw, cz); for (const z of [G.z, G.z + G.d]) { B.add('gold', boxG(0.34, 0.68, 0.24), '#f0c048', [cx + s * hw, y + 0.34, z]); B.add('gold', ball(0.14, 8), '#ffd050', [cx + s * hw, y + 0.72, z]); } }
  for (const x of [-1.2, 0, 1.2]) B.add('gold', boxG(0.16, 1.1, 0.3), '#e8b030', [cx + x, y + 0.55, hz]);
  // 内張りの赤いびろうどと金の鋲
  B.add('matte', boxG(G.w, 0.02, G.d), '#a01e44', [cx, y + 0.008, cz]);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) B.add('gold', ball(0.045, 6), '#ffd050', [G.x + 0.35 + i * 0.55, y + 0.02, G.z + 0.3 + j * 0.47]);
  // 倒れた前の板
  B.add('matte', boxG(G.w + 0.2, 0.02, 0.9), '#9a4424', [cx, y + 0.01, G.z + G.d + 0.45]);
  for (const x of [-1.7, -0.6, 0.6, 1.7]) B.add('gold', boxG(0.16, 0.03, 0.92), '#e8b030', [cx + x, y + 0.016, G.z + G.d + 0.45]);
  B.add('gold', boxG(0.5, 0.05, 0.4), '#ffd050', [cx, y + 0.03, G.z + G.d + 0.75]);
  // 左右の隅のふかふかの枕と、外にこぼれる金貨
  const soft = ball(1, 24), q = soft.attributes.position;
  for (let i = 0; i < q.count; i++) { const f = (v) => Math.sign(v) * Math.abs(v) ** 0.45, x = f(q.getX(i)), z = f(q.getZ(i)); q.setXYZ(i, x, q.getY(i) * (1 - 0.55 * Math.abs(x * z) ** 2), z); }
  soft.computeVertexNormals();
  for (const s of [-1, 1]) { B.add('gloss', soft.clone(), '#fff0f0', [cx + s * (G.w / 2 - 0.42), y + 0.17, cz - 0.15], [0, s * 0.25, s * -0.12], [0.38, 0.17, 0.7]); for (const z of [-0.3, 0.1]) B.add('gloss', boxG(0.6, 0.02, 0.09), '#ff7a98', [cx + s * (G.w / 2 - 0.42), y + 0.345, cz - 0.15 + z], [0, s * 0.25, s * -0.12]); }
  const rr = rng(61); for (let i = 0; i < 110; i++) { const s = i % 2 ? 1 : -1, a = rr(); B.add('gold', new THREE.CylinderGeometry(0.14, 0.14, 0.04, 7), '#ffc830', [cx + s * (hw + 0.25 + a * a * 0.7), y + 0.05 + (1 - a) * (1 - a) * 0.6 * rr(), cz + (rr() - 0.5) * 2], [rr() - 0.5, rr() * 3, rr() - 0.5]); }
  const top = new THREE.CylinderGeometry(0.75, 0.75, hw * 2 + 0.22, 24, 1, false, 0, Math.PI);
  lid.add('leafy', top, '#9a4424', [0, 0, 0.75], [0, 0, Math.PI / 2]);
  for (const x of [-hw, -0.75, 0.75, hw]) lid.add('gold', torG(0.77, 0.085, 20, Math.PI), '#e8b030', [x, 0, 0.75], [0, -Math.PI / 2, 0]);
  const L2 = lid.done(); L2.position.set(cx, y + 1.1, hz - 0.75); o.add(L2);
  // 宝箱の脇の止まり木と番のオウム
  const bird = parrot(); bird.position.set(cx + 2.95, y + 1.55, G.z - 0.3); bird.rotation.y = 0.2; o.add(bird);
  B.stick('matte', [cx + 2.95, y, G.z - 0.3], [cx + 2.95, y + 1.5, G.z - 0.3], 0.08, '#7a5030'); B.stick('matte', [cx + 2.55, y + 1.52, G.z - 0.3], [cx + 3.35, y + 1.52, G.z - 0.3], 0.07, '#7a5030');
  B.done(o);
  const shine = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.5, 4.5, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.t },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uT; void main() { float k = (.6 + .4 * sin(vU.x * 75. + uT * 1.5)) * pow(1. - vU.y, 2.); gl_FragColor = vec4(vec3(1., .74, .25) * k * .3, 1.); }' })));
  shine.position.set(cx, y + 2.25, cz - 0.5); o.add(shine);
  let open = 0, last = 0;
  anim.push((t, w) => {
    const b = w.ball, d = Math.hypot(b.x - cx, b.z - cz);
    if (w.t < last) open = 0; last = w.t;
    open = mix(open, d < 6 && b.y > 10 ? 1 : 0, 0.05); L2.rotation.x = -1.9 * open;
    const { H, W } = bird.userData, flap = d < 3.5 ? 1 : 0;
    W.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * (flap ? 1.2 + 0.9 * Math.sin(t * 16) : 0.05); });
    H.rotation.y = d < 8 ? Math.atan2(b.x - bird.position.x, b.z - bird.position.z) - bird.rotation.y : Math.sin(t * 0.8) * 0.7; H.rotation.z = 0.2 * Math.sin(t * 2.3);
  });
  return o;
}

// 四角い足場の縁の下を岩で囲み、島の形にする
function crags(B, x, z, w, d, y, color, seed, green = true) {
  const r = rng(seed), edge = [];
  for (let i = 0.4; i < w; i += 1.05) edge.push([x + i, z, 0, -1], [x + i, z + d, 0, 1]);
  for (let i = 0.4; i < d; i += 1.05) edge.push([x, z + i, -1, 0], [x + w, z + i, 1, 0]);
  edge.forEach(([px, pz, nx, nz], i) => {
    const q = 0.55 + r() * 0.5;
    B.add('matte', lumpy(1, seed + i, 0.34), color, [px + nx * q * 0.2, y - 0.85 - q * 0.8 - r() * 0.6, pz + nz * q * 0.2], [r(), r() * 6, 0], [q, q * 1.15, q]);
    if (i % 2 && y !== BEACH && y !== COVE) B.add('matte', lumpy(1, seed + i + 7, 0.3), color, [px + nx * 0.25, level + 0.4, pz + nz * 0.25], [0, r() * 6, 0], [0.8 + q * 0.5, (y - level) * 0.3, 0.8 + q * 0.5]);
    if (green && i % 3 === 0 && nx + nz < 0) bush(B, px + nx * 0.55, y - 0.75, pz + nz * 0.55, 0.75, seed + i);
  });
}
function scatter(B, x, z, w, d, y, seed, kinds) {
  const r = rng(seed);
  for (let i = 0; i < w * d * 0.55; i++) {
    const px = x + 0.4 + r() * (w - 0.8), pz = z + 0.4 + r() * (d - 0.8), k = kinds[i % kinds.length], a = r() * TAU;
    if (k === 'star') for (let j = 0; j < 5; j++) { const q = a + j / 5 * TAU; B.add('gloss', coneG(0.055, 0.22, 4), '#ff7a50', [px + Math.cos(q) * 0.1, y + 0.012, pz + Math.sin(q) * 0.1], [Math.PI / 2, 0, q - Math.PI / 2], [1, 1, 0.3]); }
    else if (k === 'step') for (let j = 0; j < 4; j++) B.add('matte', ball(0.085, 8), '#c49a64', [px + Math.cos(a) * j * 0.34 + (j % 2 ? 0.1 : -0.1), y - 0.004, pz + Math.sin(a) * j * 0.34], [0, -a, 0], [1.5, 0.12, 1]);
    else if (k === 'tuft') for (let j = 0; j < 4; j++) B.add('leafy', coneG(0.045, 0.3, 3), '#5a9a40', [px + (r() - 0.5) * 0.2, y + 0.1, pz + (r() - 0.5) * 0.2], [(r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8]);
    else if (k === 'bone') { const c = '#f4ecd8', dx = Math.cos(a) * 0.2, dz = Math.sin(a) * 0.2; B.stick('matte', [px - dx, y + 0.025, pz - dz], [px + dx, y + 0.025, pz + dz], 0.028, c); for (const s of [-1, 1]) B.add('matte', ball(0.05, 7), c, [px + s * dx, y + 0.025, pz + s * dz]); }
    else B.add('matte', lumpy(0.09, i, 0.3, 0), '#a89880', [px, y + 0.02, pz], [0, a, 0], [1, 0.45, 1]);
  }
}

// ---- 浜と入り江のふち ----
const SANDY = { lawn: 1, parlor: 1 };
const natural = (x, y, z) => (x > 35.5 && x < 45.5 && z > -4.5 && z < 12.5 && y < BEACH + 2) || (x > -12.5 && x < 8.5 && z > 13.5 && z < 22.5 && y < COVE + 1.5);
function shores(g, kit) { // 床の外へこぼれる砂と、浅瀬の色と泡
  const lv = kit.lv, r = rng(61);
  for (const [mat, W, box] of [['lawn', 2.6, [32, -8, 49, 16]], ['parlor', 2.1, [-16, 10, 12, 26]]]) {
    const edges = lv.walls.filter((w) => w.open && w.cell.mat === mat), inside = new Set([...lv.cells.values()].filter((c) => c.mat === mat).map((c) => c.x + ',' + c.z));
    const [x0, z0, x1, z1] = box, st = 0.4, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), pos = [], uv = [], col = [], sh = [], ds = [], far = [];
    const dry = lin(FLOOR[mat][0]), wet = lin('#d0a860'), under = lin('#30c8a0');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * st, z = z0 + j * st; let d = 99, ey = level;
      for (const { a, b } of edges) { const ux = b[0] - a[0], uz = b[2] - a[2], t = cl(((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz || 1)), q = Math.hypot(x - a[0] - ux * t, z - a[2] - uz * t); if (q < d) { d = q; ey = mix(a[1], b[1], t); } }
      const isIn = inside.has(Math.floor(x) + ',' + Math.floor(z)), wide = W * (0.8 + 0.3 * Math.sin(x * 1.7 + z * 0.6) * Math.sin(z * 2.1 - x * 0.5) + 0.12 * Math.sin((x + z) * 4.3));
      const y = isIn ? ey - 0.14 : ey - 0.03 - (ey - level + 0.45) * Math.pow(d / wide, 0.85) + 0.07 * Math.sin(x * 5.1) * Math.sin(z * 4.7) * cl(d * 2);
      pos.push(x, Math.max(level - 0.7, y), z); uv.push(x / 4, z / 4); far.push(!isIn && d > wide * 1.15);
      const c = dry.clone().lerp(wet, sm(level + 0.75, level + 0.2, y)).lerp(under, sm(level + 0.12, level - 0.35, y)); col.push(c.r, c.g, c.b);
      sh.push(isIn ? -3 : d - wide * Math.pow(cl((ey - level - 0.2) / (ey - level + 0.45)), 1.18)); ds.push(isIn ? 0 : d);
    }
    const ix = [], ix2 = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1, q = [a, b, c, e];
      if (q.some((k) => ds[k] > 0) && !q.every((k) => far[k])) ix.push(a, c, b, b, c, e);
      if (q.some((k) => sh[k] > -0.5) && q.some((k) => sh[k] < 3.2)) ix2.push(a, c, b, b, c, e);
    }
    // こぼれた砂の上の石と貝を、箱の線からはずして散らす
    const B = bag();
    for (let k = 0; k < (mat === 'lawn' ? 130 : 90); k++) {
      const i = r() * pos.length / 3 | 0; if (!(ds[i] > 0.35 && !far[i] && sh[i] < 0.9)) continue;
      const q = [pos[i * 3], Math.max(level, pos[i * 3 + 1]), pos[i * 3 + 2]], t = r(), z = 0.12 + r() * r() * 0.5;
      if (t < 0.75) B.add('matte', lumpy(z, k, 0.3), ['#a89488', '#857670', '#c0aa90', '#d8c4a0'][r() * 4 | 0], q, [r(), r() * 6, 0], [1.2, 0.75, 1]);
      else if (t < 0.87) B.stick('matte', q, [q[0] + r() - 0.5, q[1] + 0.12, q[2] + r() - 0.5], 0.09, '#c8b498', 0.04);
      else B.add('gloss', ball(0.13, 8), '#ff9a90', q, [0, r() * 6, 0], [1.2, 0.45, 1]);
    }
    B.done(g).children.forEach((m) => { m.castShadow = false; });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sg.setIndex(ix); sg.computeVertexNormals();
    const sand = new THREE.Mesh(sg, kit.matOf(mat)); sand.receiveShadow = true; g.add(sand);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, k) => (k % 3 === 1 ? level + 0.17 : v)), 3)); wg.setAttribute('s', new THREE.Float32BufferAttribute(sh, 1)); wg.setIndex(ix2);
    const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.t, uShallow: U.shallow },
      vertexShader: 'attribute float s; varying float vS; varying vec3 vP; void main() { vS = s; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT; uniform vec3 uShallow; varying float vS; varying vec3 vP; ${NOISE} void main() { float n = N(vP.xz * 2.3 + vec2(uT * .4, -uT * .3)), q = vS + (n - .5) * .7;
        float sea = smoothstep(3., 0., q) * smoothstep(-.25, .1, q); vec3 c = mix(uShallow, vec3(.25, .85, .5), smoothstep(1.7, .1, q) * .75);
        float wave = fract(uT * .28 + n * .25); float foam = max(smoothstep(.2, 0., abs(q - .08 - .14 * sin(uT * 1.8 + n * 6.))), smoothstep(.16, 0., abs(q - 1.6 * (1. - wave))) * wave) * smoothstep(.28, .6, N(vP.xz * 4.5 + uT * .2));
        gl_FragColor = vec4(mix(c, vec3(1.), foam), max(sea * .6, foam * .95)); }` }));
    g.add(fx(water));
  }
}
function edging(B, q, inward, r) { // 柵の代わりの流木・岩・珊瑚・貝。当たりの形の位置に並べる
  const [cx, cy, cz] = q.c, L = q.e[0], H = q.e[1] * 2, y = cy - q.e[1], u = q.u;
  const at = (t, out, h) => [cx + u[0] * t - inward[0] * out, y + h + u[1] * t, cz + u[2] * t - inward[2] * out], yaw = Math.atan2(-u[2], u[0]);
  for (let t = -L + 0.2; t < L; t += 0.36 + r() * 0.3) {
    const k = r(), s = 0.2 + r() * 0.14;
    if (H > 0.9) B.add('matte', lumpy(0.42, t * 7 + cx | 0, 0.3), ['#b09884', '#8c7a74', '#c4a890'][r() * 3 | 0], at(t, 0.22, H * 0.3), [0, r() * 6, 0], [1, H * 1.05, 0.9]);
    if (k < 0.5) B.add('matte', lumpy(s, t * 13 + cz | 0, 0.3), ['#a89488', '#857670', '#c0aa90', '#d8c4a0'][r() * 4 | 0], at(t, 0.08 + r() * 0.16, H > 0.9 ? H * 0.8 : s * 0.55), [r(), r() * 6, 0], [1.2, Math.max(0.6, H * 1.3), 1]);
    else if (k < 0.7) { const a = at(t - 0.55, r() * 0.25, H * 0.25 + r() * 0.2), b = at(t + 0.55, r() * 0.25, H * 0.45 + r() * 0.2); B.stick('matte', a, b, 0.11, '#c8b498', 0.06); B.stick('matte', at(t, 0.1, H * 0.35), at(t + 0.2, 0.35, H * 0.35 + 0.4), 0.05, '#b8a488', 0.025); t += 0.35; }
    else if (k < 0.87) { const c = ['#ff6a78', '#ffa448', '#d870d8', '#ff8aa0'][r() * 4 | 0], p = at(t, 0.14, 0); for (let i = 0; i < 4; i++) { const tip = [p[0] + (r() - 0.5) * 0.45, p[1] + Math.max(0.35, H) * (0.7 + r() * 0.6), p[2] + (r() - 0.5) * 0.45]; B.stick('gloss', p, tip, 0.075, c, 0.045, 6); B.add('gloss', ball(0.065, 6), c, tip); } }
    if (r() < 0.22) { const s2 = 0.3 + r() * 0.3; B.add('matte', lumpy(s2, t * 5 + cz * 3 | 0, 0.34, 2), ['#8c7468', '#a48c7c', '#76625c'][r() * 3 | 0], at(t, 0.45 + r() * 0.7, -0.15 - r() * 0.2), [r(), r() * 6, 0], [1.3, 0.8, 1]); }
    if (k >= 0.87) { const p = at(t, 0.1, 0.16); for (let i = -3; i <= 3; i++) B.add('gloss', ball(0.1, 8), i % 2 ? '#ffd0c0' : '#ff9a90', [p[0] + u[0] * i * 0.07, p[1] + 0.2 - i * i * 0.014, p[2] + u[2] * i * 0.07], [0, yaw, -i * 0.28], [0.6, 2.1, 0.5]); B.add('matte', lumpy(0.18, t * 3 | 0, 0.2), '#a89488', at(t, 0.12, 0.08)); }
  }
}
function rails(list, { lv }) {
  const g = new THREE.Group(), B = bag(), r = rng(67), rest = [];
  const floors = new Set([...lv.cells.values()].filter((c) => SANDY[c.mat]).map((c) => c.x + ',' + c.z));
  for (const q of list) {
    if (!natural(...q.c)) { rest.push(q); continue; }
    const s = floors.has(Math.floor(q.c[0] + q.w[0] * 0.5) + ',' + Math.floor(q.c[2] + q.w[2] * 0.5)) ? 1 : -1;
    edging(B, q, q.w.map((v) => v * s), r);
  }
  B.done(g).children.forEach((m) => { m.castShadow = false; });
  const m = phys({ color: '#8a5a32', roughness: 0.6, clearcoat: 0.3 }), im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), m, rest.length), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 14), m, rest.length);
  const M = new THREE.Matrix4(), o = new THREE.Object3D(), up = V3(0, 1, 0), v = (a) => V3(...a);
  rest.forEach((q, i) => {
    im.setMatrixAt(i, M.makeBasis(v(q.u).multiplyScalar(q.e[0]), v(q.v).multiplyScalar(q.e[1]), v(q.w).multiplyScalar(q.e[2])).setPosition(v(q.c)));
    o.position.set(...q.c).addScaledVector(v(q.v), q.e[1]); o.quaternion.setFromUnitVectors(up, v(q.u)); o.scale.set(1, q.e[0] * 2, 1); o.updateMatrix(); cap.setMatrixAt(i, o.matrix);
  });
  for (const x of [im, cap]) { x.castShadow = x.receiveShadow = true; g.add(x); }
  return g;
}
function trims(g, lv) { // 砂の床を除く床のふちの金
  const list = lv.walls.filter((w) => !SANDY[w.cell.mat]);
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 8), phys({ color: '#e0b050', metalness: 0.8, roughness: 0.35 }), list.length), o = new THREE.Object3D(), up = V3(0, 1, 0);
  list.forEach(({ a, b }, i) => { const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length(); o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.012, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(up, d.normalize()); o.scale.set(1, n, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  g.add(im);
}

// ---- 洞窟の岩屋 ----
const PILES = [[-17.3, 6.2], [-16.9, 10], [-17.2, 14.6], [-9.6, 5.4], [-13.4, 4.9], [-13, 8]];
function grotto(g, anim) {
  const W = bag(), B = bag(), r = rng(73), rock = ['#4a3c70', '#5a4a84', '#352c5c', '#4c3860'];
  for (let k = 0; k < 8; k++) {
    const y = level + k * 2.1, q = () => [1.5 + r() * 0.6, 1.4 + r() * 0.5, 1.5 + r() * 0.6];
    for (let z = -1; z < 33; z += 2.1) W.add('matte', lumpy(1, z * 5 + k | 0, 0.3), rock[r() * 4 | 0], [-21.4 - r() + k * 0.12, y, z + r()], [r(), r() * 6, 0], q());
    for (let x = -21; x < -6; x += 2.1) W.add('matte', lumpy(1, x * 7 + k | 0, 0.3), rock[r() * 4 | 0], [x + r(), y, 0.6 - r() + k * 0.12], [r(), r() * 6, 0], q());
  }
  // 手前を切り開いた天井と、つらら
  const roof = [];
  for (let z = 0; z < 24; z += 2.2) roof.push([-19.8, z], [-17.9, z + 1.1]);
  for (let x = -17.5; x < -7; x += 2.2) roof.push([x, 1.6], [x + 1.1, 3.2]);
  roof.forEach(([x, z], i) => {
    const y = CAVE + 4.9 + r() * 0.8 - (i % 2) * 0.4;
    W.add('matte', lumpy(1, i * 11, 0.34), rock[i % 4], [x, y, z], [r(), r() * 6, 0], [1.9, 1.2, 1.9]);
    for (let j = 0; j < 2; j++) { const h = 1 + r() * (i % 3 ? 1 : 2.2); W.add('matte', coneG(0.22 + h * 0.11, h, 7), j ? '#b8a0c8' : '#8a74a8', [x + (r() - 0.5) * 2, y - 0.7 - h / 2, z + (r() - 0.5) * 2], [Math.PI, 0, 0]); }
  });
  const hang = [];
  for (let z = 5.2; z < 17.5; z += 1.5) hang.push([-18.45, z]);
  for (let x = -17.6; x < -9; x += 1.5) hang.push([x, 4.45]);
  hang.forEach(([x, z], i) => {
    const y = CAVE + 3 + (i % 3) * 0.2;
    W.add('matte', lumpy(1, i * 17, 0.34), rock[i % 4], [x - (x < -18.4 ? 0.6 : 0), y + 0.35, z - (x < -18.4 ? 0 : 0.6)], [r(), r() * 6, 0], [0.9, 0.65, 0.9]);
    for (let j = 0; j < 3; j++) { const h = j ? 0.5 + r() * 0.7 : 1.3 + (i % 2) * 0.7 + r() * 0.3; W.add('matte', coneG(0.12 + h * 0.16, h, 7), j ? '#e8c8e0' : '#ffe0c8', [x + (j ? r() - 0.5 : 0) * 1.2, y - h / 2, z + (j ? r() - 0.5 : 0) * 1.2], [Math.PI, 0, 0]); }
  });
  // 地底の水から立つ石
  for (const [x, z, h] of [[-22, 22, 7], [-19, 25.5, 4], [-15.5, 27, 2.4], [-23, 29, 9], [-5.5, 3, 6], [-4.5, 7.5, 3.4], [-6.5, 11, 2], [-18.5, 20.5, 4.6], [-9, 26, 1.6], [-4, 0.5, 8]]) {
    W.add('matte', coneG(h * 0.22 + 0.3, h, 7), '#4a3c70', [x, level + h / 2 - 0.2, z], [0, r() * 6, 0]);
    W.add('matte', lumpy(1, x * 3 | 0, 0.3), '#352c5c', [x, level, z], [0, r() * 6, 0], [h * 0.25 + 0.6, 0.8, h * 0.25 + 0.6]);
  }
  const walls = W.done(); g.add(walls);
  const lights = [];
  for (const m of walls.children) {
    m.castShadow = false;
    const p = m.geometry.attributes.position, gold = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) for (const [x, z] of PILES) gold[i] += Math.exp(-((p.getX(i) - x) ** 2 + (p.getZ(i) - z) ** 2 + (p.getY(i) - CAVE - 0.5) ** 2) / 20);
    const geo = m.geometry.clone(); geo.setAttribute('gold', new THREE.BufferAttribute(gold, 1));
    lights.push(new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.t },
      vertexShader: 'attribute float gold; varying float vG; varying vec3 vP; void main() { vG = gold; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT; varying float vG; varying vec3 vP; ${NOISE} void main() { vec2 p = vec2(vP.x + vP.z, vP.y * 1.7) * 1.1; float c = pow(1. - abs(N(p + vec2(uT * .5, uT * .2)) - N(p * 1.3 - vec2(uT * .35, 0.))), 7.);
        vec3 col = vec3(.55, .3, .04) * min(vG, 1.2) * (.85 + .15 * sin(uT * 3. + vP.z)) + vec3(.05, .42, .5) * c * smoothstep(${(level + 8).toFixed(1)}, ${level.toFixed(1)}, vP.y); gl_FragColor = vec4(col, 1.); }` })));
  }
  for (const m of lights) g.add(fx(m));
  // 割れ目から差す光の柱
  const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.t },
    vertexShader: 'varying vec2 vU; varying float vF; void main() { vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT; varying vec2 vU; varying float vF; ${NOISE} void main() { float a = vF * vF * (.25 + .75 * vU.y) * smoothstep(0., .08, vU.y) * (.65 + .35 * N(vec2(vU.x * 18., uT * .4))); gl_FragColor = vec4(vec3(1., .88, .6) * a * .34, 1.); }` });
  for (const [x, z, w, y] of [[-17, 9, 1.5, CAVE], [-15.6, 3.6, 1.1, CAVE], [-20, 19.5, 1.8, level], [-7, 6, 1.4, level]]) {
    const len = CAVE + 8 - y, m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, w, len, 24, 1, true), beam);
    m.position.set(x - 0.8, y + len / 2, z - 0.8); m.rotation.set(0.1, 0, -0.1); g.add(fx(m));
  }
  // 濡れた床の水たまり、足跡、こぼれた金貨
  const wet = phys({ color: '#8a90c0', metalness: 0.85, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false });
  for (const [x, z, s, a] of [[-15.6, 15.2, 0.9, 0.4], [-10.6, 13, 0.7, 2], [-16.2, 8, 0.8, 1], [-10.4, 7.6, 0.55, 3], [-14.8, 11.6, 0.45, 0], [-11.4, 15.6, 0.6, 1.6], [-16.6, 12.4, 0.5, 5]]) {
    const c = new THREE.CircleGeometry(s, 28), p = c.attributes.position;
    for (let j = 1; j < p.count; j++) { const q = Math.atan2(p.getY(j), p.getX(j)), k = 1 + 0.28 * Math.sin(q * 3 + a) + 0.14 * Math.sin(q * 5 + a * 2); p.setXY(j, p.getX(j) * k, p.getY(j) * k); }
    const m = new THREE.Mesh(c, wet); m.rotation.set(-Math.PI / 2, 0, a); m.position.set(x, CAVE + 0.022, z); m.receiveShadow = true; g.add(m);
  }
  for (let i = 0; i < 15; i++) { const z = 16.2 - i * 0.46, x = -11.6 - 1.6 * sm(16, 11, z) + 0.4 * Math.sin(z) + (i % 2 ? 0.17 : -0.17); B.add('matte', ball(0.1, 8), '#c8a070', [x, CAVE + 0.004, z], [0, 0.1, 0], [0.9, 0.14, 1.6]); B.add('matte', ball(0.075, 8), '#c8a070', [x, CAVE + 0.004, z + 0.22], [0, 0, 0], [1, 0.14, 1]); }
  for (let i = 0; i < 130; i++) { const [px, pz] = PILES[i % 5], a = r() * TAU, d = 1 + r() * r() * 3.4; B.add('gold', new THREE.CylinderGeometry(0.11, 0.11, 0.03, 6), '#ffc830', [cl(px + Math.cos(a) * d, -17.8, -9.2), CAVE + 0.02, cl(pz + Math.sin(a) * d, 5.2, 16.6)], [(r() - 0.5) * 0.3, r() * 3, 0]); }
  B.done(g).children.forEach((m) => { m.castShadow = false; });
}

// ---- 動くもの ----
function mover(m, kit) {
  const { anim } = kit;
  if (m.type === 'striker') return cannon(m, kit);
  if (m.type === 'tray') { // 吊り籠
    const o = new THREE.Group(), g = new THREE.Group(), B = bag();
    B.add('matte', boxG(m.hw * 2, 0.24, m.hd * 2), '#8a5a30', [0, -0.13, 0]);
    for (let i = 0; i < 5; i++) B.add('matte', boxG(m.hw * 1.9, 0.02, 0.28), i % 2 ? '#c89458' : '#b48048', [0, -0.008, -0.66 + i * 0.33]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { B.stick('matte', [x * m.hw, -0.1, z * m.hd], [x * m.hw, m.wall + 0.15, z * m.hd], 0.07, '#6a4020'); B.stick('matte', [x * m.hw, m.wall + 0.1, z * m.hd], [0, 3, 0], 0.028, '#e0c080'); B.add('gold', ball(0.1, 8), '#e8b84a', [x * m.hw, m.wall + 0.2, z * m.hd]); }
    B.add('gold', torG(0.2, 0.06), '#e8b84a', [0, 3.1, 0]); B.done(g);
    for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
      const F = bag(), w = m.hw * 2 - 0.1;
      for (const y of [0.18, m.wall]) F.add('matte', boxG(x ? 0.07 : w, 0.08, x ? w : 0.07), '#b07840', [0, y, 0]);
      for (let i = 1; i < 5; i++) { const u = (i / 5 - 0.5) * w; F.add('matte', boxG(0.06, m.wall, 0.06), '#b07840', [x ? 0 : u, m.wall / 2, x ? u : 0]); }
      const leaf = F.done(); leaf.position.set(x * (m.hw - 0.05), 0, z * (m.hd - 0.05)); g.add(leaf);
      let k = 1; anim.push(() => { k += ((m.open.includes(s) ? 0.02 : 1) - k) * 0.25; leaf.scale.y = k; });
    }
    const rope = new THREE.Mesh(cylG(0.05, 0.05, 1, 8), phys({ color: '#e0c080', roughness: 0.9 })); o.add(g, rope);
    // 滑車の腕
    const T = bag(), top = CAVE + 5.4;
    T.stick('matte', [m.x - 1.6, level - 0.5, m.z + 1.5], [m.x - 1.6, top, m.z + 1.5], 0.2, '#6a4424', 0.15);
    T.stick('matte', [m.x - 1.6, top - 0.2, m.z + 1.5], [m.x + 0.2, top - 0.1, m.z - 0.2], 0.13, '#7a5030');
    T.stick('matte', [m.x - 1.6, top - 1.6, m.z + 1.5], [m.x - 0.6, top - 0.2, m.z + 0.55], 0.09, '#7a5030');
    T.done(o);
    const wheel = bag(), W = new THREE.Group(); wheel.add('matte', torG(0.34, 0.08), '#a87440'); for (let i = 0; i < 3; i++) wheel.add('matte', boxG(0.62, 0.07, 0.07), '#a87440', [0, 0, 0], [0, 0, i * Math.PI / 3]); wheel.done(W); W.position.set(m.x, top - 0.2, m.z); W.rotation.y = Math.PI / 4; o.add(W);
    anim.push(() => { g.position.set(m.px, m.py, m.pz); const a = m.py + 3.1, len = Math.max(0.1, top - 0.45 - a); rope.position.set(m.px, a + len / 2, m.pz); rope.scale.y = len; W.rotation.z = m.py * 2.4; });
    return o;
  }
  const B = bag(), o = new THREE.Group(), g = new THREE.Group(); o.add(g);
  const legs = [];
  if (m.skin === 'barrel') { // 樽。船長の脚がはみ出している
    B.add('matte', cylG(0.33, 0.33, 0.56, 18), '#a0642e', [0, 0.3, 0]); B.add('matte', cylG(0.37, 0.37, 0.2, 18), '#b87838', [0, 0.3, 0]);
    for (const y of [0.1, 0.5]) B.add('iron', torG(0.35, 0.032), '#3a3a46', [0, y, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) { const L = bag(), l = new THREE.Group(); L.stick('matte', [0, 0, 0], [s * 0.1, 0.42, 0], 0.085, '#c8303c'); L.add('matte', boxG(0.19, 0.18, 0.34), '#1c1410', [s * 0.11, 0.5, 0.07]); L.add('gold', boxG(0.11, 0.09, 0.02), '#ffc840', [s * 0.11, 0.52, 0.25]); L.done(l); l.position.set(s * 0.12, 0.5, 0); g.add(l); legs.push(l); }
  } else if (m.skin === 'crab') { // 三角帽のカニ
    B.add('gloss', ball(0.3, 18), '#f0502c', [0, 0.24, 0], [0, 0, 0], [1.15, 0.7, 0.95]);
    for (const s of [-1, 1]) {
      B.add('gloss', ball(0.15, 12), '#ff6a3c', [s * 0.38, 0.34, 0.2], [0, 0, 0], [1, 0.9, 1.1]); B.add('gloss', coneG(0.06, 0.2, 6), '#ff6a3c', [s * 0.38, 0.5, 0.22]);
      B.stick('matte', [s * 0.1, 0.38, 0.18], [s * 0.12, 0.54, 0.22], 0.03, '#f0502c'); B.add('gloss', ball(0.075, 8), '#ffffff', [s * 0.12, 0.57, 0.23]); B.add('matte', ball(0.04, 6), '#111111', [s * 0.12, 0.58, 0.29]);
      for (let k = 0; k < 3; k++) B.stick('gloss', [s * 0.26, 0.2, -0.16 + k * 0.14], [s * 0.5, 0.01, -0.24 + k * 0.2], 0.035, '#d84020');
    }
    B.add('matte', coneG(0.2, 0.2, 3), '#1c1c28', [0, 0.52, -0.08], [-0.2, Math.PI, 0]); B.add('matte', ball(0.045, 6), '#ffffff', [0, 0.52, 0.03]);
  } else if (m.skin === 'shell') { // 大きな貝。真珠がのぞく
    for (const [y, s] of [[0.12, 1], [0.42, -1]]) for (let i = -4; i <= 4; i++) B.add('gloss', ball(0.2, 10), i % 2 ? '#ff9ac0' : '#ffd0e0', [Math.sin(i * 0.3) * 0.28, y + (s < 0 ? 0.08 : 0), Math.cos(i * 0.3) * 0.22 - 0.06], [s < 0 ? -0.35 : 0, i * 0.3, 0], [0.75, 0.4, 1.7]);
    B.add('gloss', ball(0.15, 14), '#ffffff', [0, 0.3, 0.14]);
  } else { // 金貨の山
    B.add('gold', coneG(0.56, 0.45, 20), '#d8981a', [0, 0.22, 0]);
    const r = rng(m.x * 7 | 0); for (let i = 0; i < 60; i++) { const a = r() * TAU, q = r() * 0.5; B.add('gold', cylG(0.12, 0.12, 0.04, 9), '#ffc830', [Math.cos(a) * q, 0.46 * (1 - q / 0.55) + 0.03, Math.sin(a) * q], [r() - 0.5, 0, r() - 0.5]); }
    B.add('gloss', new THREE.OctahedronGeometry(0.16), '#ff3a68', [0, 0.6, 0]);
  }
  B.done(g);
  anim.push((t, w) => {
    const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0;
    o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 9 + i * Math.PI) * 0.55; });
    if (m.skin === 'crab') { g.position.y = Math.abs(Math.sin(t * 11)) * 0.05; g.rotation.z = Math.sin(t * 11) * 0.07; }
  });
  return o;
}
function checkFlag(c, i, { anim }) { // 中間点の旗。通ると赤い海賊旗が上がる
  const o = new THREE.Group(), B = bag(), x = c.x + 0.12, z = c.z + 0.12;
  B.stick('matte', [x, c.h - 0.1, z], [x, c.h + 2.1, z], 0.055, '#8a5a30'); B.add('gold', ball(0.11, 10), '#ffc840', [x, c.h + 2.15, z]); B.done(o);
  const off = flag('#44485c'), on = flag('#c8202c'); for (const f of [off, on]) { f.position.set(x, c.h + 1.1, z); f.rotation.y = -Math.PI / 4; o.add(f); }
  let up = 0;
  anim.push((t, w) => { const k = w.checkIndex >= i; up = k ? Math.min(1, up + 0.04) : 0; off.visible = !k; on.visible = k; (k ? on : off).userData.wave(t + i, 1); on.position.y = c.h + 0.6 + 1.05 * up; off.position.y = c.h + 1.15; });
  return o;
}

// ---- 空気 ----
// haze r g b, near, far, sun, r g b, fill, r g b, ground r g b, rim, r g b, bloom, deep, shallow, sky(反射), top, きらめき
const P = (haze, near, far, sun, sc, fill, fc, gc, rim, rc, bloom, deep, shallow, sky, top, glint) => [...lin(haze).toArray(), near, far, sun, ...lin(sc).toArray(), fill, ...lin(fc).toArray(), ...lin(gc).toArray(), rim, ...lin(rc).toArray(), bloom, ...lin(deep).toArray(), ...lin(shallow).toArray(), ...lin(sky).toArray(), ...lin(top).toArray(), glint];
const AIR = {
  storm: P('#1c3050', 14, 46, 1.7, '#a8c4ff', 0.75, '#6a8ae0', '#2a1c38', 1.6, '#7ad0ff', 0.55, '#08182e', '#15506a', '#4a70a0', '#0a1020', 0),
  dawn: P('#f2a6a0', 14, 48, 2.3, '#ffb888', 0.7, '#c8a8ff', '#8a5a48', 1.2, '#ff88a8', 0.4, '#3a4a9a', '#3ab8c0', '#ffc0a8', '#6a78c8', 0.9),
  jungle: P('#bfe8c8', 14, 46, 2.5, '#fff0c0', 0.6, '#a8e8c0', '#3a6030', 0.8, '#e0ff90', 0.28, '#0c5a70', '#28c0a8', '#b8f0e0', '#68b8d8', 0.5),
  noon: P('#bfe6ff', 17, 52, 2.6, '#fff6e0', 0.6, '#a8d8ff', '#b08a60', 0.7, '#ffffff', 0.24, '#0a6ab8', '#22d0d0', '#c8f4ff', '#3a98e8', 1),
  cove: P('#c8f0f0', 16, 50, 2.4, '#fff2d0', 0.65, '#b8f0ff', '#a08860', 0.7, '#80ffe8', 0.3, '#0a78a8', '#30e0c8', '#d8fff0', '#48b0e0', 1),
  cave: P('#1c1a44', 15, 42, 2.3, '#ffdca8', 0.9, '#98a8ff', '#584878', 1.6, '#60a0ff', 0.55, '#0c1434', '#146070', '#605880', '#100c28', 0.04),
};
let now = null, last = 0, zoom = 1;
const FLY = { on: false };
function mood(t, w, env) {
  const b = w.ball, menu = env.camera.position.length() > 45;
  const storm = sm(18.6, 19.6, b.z) * sm(30, 33, b.x), cavern = (1 - sm(-11.5, -8, b.x)) * sm(8, 10.5, b.y) * (1 - sm(19, 22, b.z)), cv = (1 - sm(5, 9, b.x)) * sm(5, 10, b.z) * (1 - cavern);
  const rest = (1 - storm) * (1 - cavern) * (1 - cv), dawn = rest * sm(31, 37, b.x), jg = rest * (1 - sm(31, 37, b.x)) * sm(10, 17, b.x), noon = rest - dawn - jg;
  const W = [['storm', storm], ['dawn', dawn], ['jungle', jg], ['noon', noon], ['cove', cv], ['cave', cavern]], N = AIR.storm.map((_, i) => W.reduce((s, [k, q]) => s + AIR[k][i] * q, 0));
  const k = !now || w.t < last ? 1 : 1 - Math.exp(-Math.max(env.dt || 0, w.t - last) * 2.4); last = w.t; const S = now = now ? now.map((q, i) => mix(q, N[i], k)) : N;
  // 大砲で飛ぶ間は寄る
  zoom = menu ? 1 : mix(zoom, FLY.on ? 1.5 : 1, 1 - Math.exp(-(env.dt || 0.016) * 5));
  if (Math.abs(env.camera.zoom - zoom) > 0.001) { env.camera.zoom = zoom; env.camera.updateProjectionMatrix(); }
  // 稲妻
  const f = t % 5.3, fl = storm * (f < 0.07 ? 1 : f > 0.15 && f < 0.6 ? 1 - (f - 0.15) / 0.45 : 0);
  env.haze.color.setRGB(S[0], S[1], S[2]); env.haze.near = S[3]; env.haze.far = S[4];
  env.sun.intensity = S[5] + fl * 2.4; env.sun.color.setRGB(S[6], S[7], S[8]); env.fill.intensity = S[9] + fl * 0.6; env.fill.color.setRGB(S[10], S[11], S[12]); env.fill.groundColor.setRGB(S[13], S[14], S[15]); env.rim.intensity = S[16]; env.rim.color.setRGB(S[17], S[18], S[19]); env.bloom.strength = S[20];
  U.t.value = t; U.ball.value.set(b.x, b.y, b.z); U.haze.value.copy(env.haze.color); U.deep.value.setRGB(S[21], S[22], S[23]); U.shallow.value.setRGB(S[24], S[25], S[26]); U.sky.value.setRGB(S[27], S[28], S[29]); U.top.value.setRGB(S[30], S[31], S[32]); U.sun.value = S[33]; U.storm.value = menu ? 0 : storm; U.flash.value = fl;
}
function build(kit) {
  const { group, fixed, anim } = kit, B = bag(), g = new THREE.Group();
  fixed.add(backdrop()); group.add(g);
  const sea = ocean(); g.add(sea, rain(), bolts(kit), wreck(anim), flotsam(anim), shark(anim), skull(anim));
  reef(B); beach(B, g, anim);
  crags(B, 36, -4, 9, 16, BEACH, '#b8946c', 101); crags(B, 38, 18, 5, 5, ROCK, '#585c74', 131, false); crags(B, 17, 0, 4, 3, HIGH, '#7a6450', 151); crags(B, 2, -1, 6, 5, HIGH, '#a09080', 171); crags(B, -12, 14, 20, 8, COVE, '#8e7c74', 191, false); crags(B, -18, 5, 9, 12, CAVE, '#6a4a48', 231, false);
  scatter(B, 36, -4, 9, 16, BEACH, 3, ['star', 'step', 'tuft', 'pebble']); scatter(B, 17, 0, 4, 3, HIGH, 4, ['tuft', 'pebble']); scatter(B, 2, -1, 6, 5, HIGH, 5, ['bone', 'pebble', 'tuft']); scatter(B, -12, 14, 20, 8, COVE, 6, ['star', 'pebble', 'step']); jungle(B, kit, g, anim); coveScene(B, g, anim); cave(B, g, anim); shores(g, kit); trims(g, kit.lv); grotto(g, anim);
  const s = kit.lv.sheets.find((q) => q.skin === 'tongue');
  for (let i = 0; i <= s.nu; i += 3) for (const j of [0, s.nv]) { const a = s.pts[j * (s.nu + 1) + i], out = j === 0 ? -1 : 1; B.add('matte', lumpy(1, i + j, 0.25, 1), '#9a8a80', [a[0] + (a[0] > 5 ? 0.85 : -0.85), a[1] - 1.5, a[2]], [0, out + i, 0], [0.8, 1.2, 0.8]); }
  B.done(g).children.forEach((m) => { m.castShadow = false; });
  const flags = [[[40.5, DECK - 0.5, 45], '#181820'], [[43.4, ROCK + 1.5, 18.6], '#181820']];
  for (const [p, c] of flags) { const fl = flag(c); fl.position.set(...p); fl.position.y += p[2] > 40 ? 3.3 : 0.4; fl.rotation.y = -Math.PI / 4; g.add(fl); anim.push((t) => fl.userData.wave(t * 1.3, 1.4)); }
  const P2 = bag(); P2.stick('matte', [40.5, DECK - 2, 45], [40.5, DECK + 3.8, 45], 0.11, '#7a4c28'); P2.done(g);
}

export default {
  ground: 3.6, dust: [0.12, 0.3, '#fff0c8'], floor: FLOOR, rails, trim: null,
  skirt: () => 99,
  mat: (n) => (SKIN[n] || SKIN.main)(), side, paint, mover, goal: chest, check: checkFlag, build, mood,
  sky(g, W, H, r, glow) { const q = g.createLinearGradient(0, 0, 0, H); for (const [a, c] of [[0, '#7aa8e8'], [0.3, '#f4d8c0'], [0.5, '#c88a70'], [0.62, '#2a5a78'], [1, '#08182a']]) q.addColorStop(a, c); g.fillStyle = q; g.fillRect(0, 0, W, H); glow(W * 0.3, H * 0.2, 260, '255,240,200', 0.9); glow(W * 0.78, H * 0.3, 200, '160,200,255', 0.7); },
  react(e, { burst, world }) {
    const b = world.ball, at = { x: b.x, y: b.y, z: b.z };
    if (e.type === 'strike') { burst(at, 80, 7, ['#ffd070', '#ff8030', '#ffffff'], 1.2); burst(at, 40, 3, ['#d8d4e0', '#a8a4b8'], 1.8); }
    if (e.type === 'goal') { burst(at, 110, 6, ['#ffd040', '#fff0a0', '#ff6a88', '#48d8ff'], 1.9); }
  },
};
