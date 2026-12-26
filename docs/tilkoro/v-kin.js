// 金箔と模様の画面。平らな金箔の地の上で、玉だけが立体に光る
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, FACE = Math.PI / 4, GROUND = -1.2, R = 0.3;
const made = {};
const once = (k, f) => (made[k] ||= f());
const pick = (r, a) => a[Math.floor(r() * a.length)];
const GOLD = ['#d8a532', '#c8922a', '#e8bc48', '#b98424', '#f0cc60', '#cf9c34'];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };

// ───── 箔と模様
// 正方形の箔を少しずつ重ねて貼った地。継ぎ目、ひび、打ち出し
const leaf = (g, r, x0, y0, w, h, cell, tones = GOLD, o = {}) => {
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.fillStyle = tones[0]; g.fillRect(x0, y0, w, h);
  for (let y = y0; y < y0 + h; y += cell) for (let x = x0; x < x0 + w; x += cell) {
    g.fillStyle = pick(r, tones); g.fillRect(x + (r() - 0.5) * 3, y + (r() - 0.5) * 3, cell + 2, cell + 2);
    const sh = g.createLinearGradient(x, y, x + cell, y + cell); sh.addColorStop(0, `rgba(255,240,170,${0.04 + r() * 0.16})`); sh.addColorStop(1, `rgba(90,50,0,${r() * 0.14})`); g.fillStyle = sh; g.fillRect(x, y, cell, cell);
    g.strokeStyle = 'rgba(255,236,160,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + cell); g.lineTo(x, y); g.lineTo(x + cell, y); g.stroke();
    g.strokeStyle = 'rgba(100,62,6,.4)'; g.beginPath(); g.moveTo(x + 2, y + 2 + (r() - 0.5) * 3); g.lineTo(x + cell, y + 2); g.stroke();
  }
  const n = (w * h) / 5200;
  for (let i = 0; i < n * (o.crack ?? 1); i++) {
    let x = x0 + r() * w, y = y0 + r() * h, a = r() * TAU;
    g.strokeStyle = 'rgba(80,46,4,.45)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < w * h / 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,246,190,.5)' : 'rgba(110,70,8,.35)'; g.beginPath(); g.arc(x0 + r() * w, y0 + r() * h, 0.8 + r() * 1.8, 0, TAU); g.fill(); }
  g.restore();
};
// 打ち出しの点を並べた輪
const punch = (g, x, y, rad, col = 'rgba(255,244,188,.85)', size = 3) => {
  const n = Math.max(6, Math.round((rad * TAU) / (size * 3)));
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.fillStyle = 'rgba(80,45,0,.55)'; g.beginPath(); g.arc(x + Math.cos(a) * rad + 1, y + Math.sin(a) * rad + 1.4, size, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x + Math.cos(a) * rad, y + Math.sin(a) * rad, size * 0.8, 0, TAU); g.fill(); }
};
const disc = (g, x, y, rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); };
const rings = (g, x, y, rad, cols) => cols.forEach((c, i) => disc(g, x, y, rad * (1 - i / cols.length), c));
const coil = (g, x, y, rad, turns, col, w, dir = 1, a0 = 0) => {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= 80; i++) { const u = i / 80, a = a0 + dir * u * turns * TAU, q = rad * (1 - u * 0.9); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.stroke();
};
// 目の形
const eye = (g, x, y, w, open = 1) => {
  g.fillStyle = '#f6efdc'; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.8 * open, x + w, y); g.quadraticCurveTo(x, y + w * 0.8 * open, x - w, y); g.fill();
  g.strokeStyle = '#1a1208'; g.lineWidth = w * 0.14; g.stroke();
  if (open > 0.3) { disc(g, x, y, w * 0.36, '#2a6a72'); disc(g, x, y, w * 0.17, '#141008'); disc(g, x - w * 0.1, y - w * 0.1, w * 0.08, '#fff'); }
};
// 継ぎ目が出ないよう、端をまたぐものは反対側にも描く
const wrap = (s, x, y, m, f) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) if (x + ox > -m && x + ox < s + m && y + oy > -m && y + oy < s + m) f(x + ox, y + oy); };
const paint = (name, size, draw) => once('tex-' + name, () => canvasTex(size, (g, s) => draw(g, s, rng(name.length * 131 + name.charCodeAt(0) * 7 + name.charCodeAt(1)))));

const TEX = {
  // 階段: 夜の漆に金の菱と点
  floor: () => paint('floor', 1024, (g, s, r) => {
    g.fillStyle = '#2b2142'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { g.fillStyle = pick(r, ['#392c58', '#1d1632', '#46335a', '#241c3c']); g.fillRect(r() * s, r() * s, 14 + r() * 24, 14 + r() * 24); }
    for (let x = 0; x < s; x += 128) { leaf(g, r, x, 0, 14, s, 32, GOLD, { crack: 0 }); }
    for (let x = 71; x < s; x += 128) for (let y = 40; y < s; y += 92) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); leaf(g, r, -18, -18, 36, 36, 18); g.restore(); disc(g, x, y, 6, '#1a1228'); disc(g, x, y + 46, 4, '#e8c060'); }
  }),
  // 広間: 藍の床に金の輪と打ち出し
  parlor: () => paint('parlor', 1024, (g, s, r) => {
    g.fillStyle = '#1e2350'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 3000; i++) { g.fillStyle = pick(r, ['#283074', '#171a3c', '#33285c', '#1f3a5c']); g.fillRect(r() * s, r() * s, 12 + r() * 20, 12 + r() * 20); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 256 + 128 + (j & 1) * 128, y = j * 256 + 128;
      wrap(s, x, y, 140, (a, b) => { g.lineWidth = 16; g.strokeStyle = '#c8962c'; g.beginPath(); g.arc(a, b, 108, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#f4d474'; g.beginPath(); g.arc(a, b, 116, 0, TAU); g.stroke(); punch(g, a, b, 90); rings(g, a, b, 56, ['#c8962c', '#14182e', '#7a2436', '#e8c060', '#1e2350']); coil(g, a, b, 46, 2.5, '#f0d070', 4, (i + j) & 1 ? 1 : -1); });
    }
    for (let i = 0; i < 380; i++) { const x = r() * s, y = r() * s; wrap(s, x, y, 12, (a, b) => { g.fillStyle = pick(r, GOLD); g.fillRect(a, b, 9, 9); }); }
  }),
  // 四角の衣: 金の地に黒・白・銀の長方形
  cloth: () => paint('cloth', 1024, (g, s, r) => {
    leaf(g, r, 0, 0, s, s, 64);
    const cols = ['#141210', '#141210', '#f2ecd8', '#f2ecd8', '#b9bdc0', '#8c9298', '#d8b048'];
    for (let x = 6; x < s - 40; x += 102) { let y = (x * 7) % 90; while (y < s + 40) { const h = 30 + r() * 95, w = 34 + r() * 44, c = pick(r, cols), xx = x + r() * 26; wrap(s, xx, y, 160, (a, b) => { g.fillStyle = 'rgba(70,40,0,.5)'; g.fillRect(a + 4, b + 5, w, h); g.fillStyle = c; g.fillRect(a, b, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(a, b, w, 4); if (w > 56 && h > 60) { g.fillStyle = c === '#141210' ? '#d8b048' : '#141210'; g.fillRect(a + 14, b + 16, w - 28, h - 32); } }); y += h + 14 + r() * 24; } }
  }),
  // 丸と渦の衣
  robe: () => paint('robe', 1024, (g, s, r) => {
    leaf(g, r, 0, 0, s, s, 48, ['#d09830', '#e2b442', '#b87c20', '#c88a26', '#e8c458']);
    for (let i = 0; i < 70; i++) {
      const x = r() * s, y = r() * s, q = 26 + r() * 60, kind = i % 4, cols = [['#2c5c8a', '#f4ead0', '#c8364c', '#f0c040'], ['#6a2a5c', '#e87890', '#f8e0a0', '#3a8a6a'], ['#14283c', '#4aa0a0', '#f4ead0', '#e06028'], ['#c8364c', '#f4ead0', '#2c5c8a', '#14100c']][Math.floor(r() * 4)];
      wrap(s, x, y, q + 12, (a, b) => { if (kind === 3) { disc(g, a, b, q, '#f0c850'); coil(g, a, b, q * 0.92, 3, '#5a3404', q * 0.14, r() < 0.5 ? 1 : -1, i); } else { disc(g, a + 3, b + 4, q * 0.95, 'rgba(70,40,0,.45)'); rings(g, a, b, q * 0.95, cols); if (kind === 1) punch(g, a, b, q + 6); } });
    }
  }),
  // 花の円の間
  petal: () => paint('petal', 1024, (g, s, r) => {
    leaf(g, r, 0, 0, s, s, 72, ['#4c4420', '#3c3a1e', '#584a1e', '#32361c', '#60521f']);
    for (let i = 0; i < 520; i++) {
      const x = r() * s, y = r() * s, q = 6 + r() * r() * 20, c = pick(r, ['#5c3446', '#7c6a58', '#2c3c6c', '#463064', '#2a5a48', '#76602c']), c2 = pick(r, ['#8a7430', '#8c8470', '#1c140c']);
      wrap(s, x, y, q, (a, b) => { for (let k = 0; k < 8; k++) disc(g, a + Math.cos(k * TAU / 8) * q * 0.62, b + Math.sin(k * TAU / 8) * q * 0.62, q * 0.38, c); disc(g, a, b, q * 0.42, c2); disc(g, a, b, q * 0.14, '#201408'); });
    }
  }),
  // 花の崖と庭: 点で埋めた草むら
  lawn: () => paint('lawn', 1024, (g, s, r) => {
    g.fillStyle = '#3c6a30'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) { const x = r() * s, y = r() * s, c = pick(r, ['#2a5428', '#4a7c34', '#668e38', '#88a440', '#1e4230', '#5a8a58']); wrap(s, x, y, 14, (a, b) => disc(g, a, b, 3 + r() * 9, c)); }
    for (let i = 0; i < 520; i++) {
      const x = r() * s, y = r() * s, q = 4 + r() * r() * 15, c = pick(r, ['#e8364c', '#f0f0e4', '#f8c830', '#8a5ac0', '#f08a30', '#e87cb0', '#4a78d8']);
      wrap(s, x, y, q * 2, (a, b) => { for (let k = 0; k < 6; k++) disc(g, a + Math.cos(k * TAU / 6 + i) * q * 0.8, b + Math.sin(k * TAU / 6 + i) * q * 0.8, q * 0.5, c); disc(g, a, b, q * 0.45, c === '#f8c830' ? '#7a3010' : '#f8d850'); });
    }
  }),
  // 金の地: 渦と目と三角を打ち出す
  table: () => paint('table', 1024, (g, s, r) => {
    leaf(g, r, 0, 0, s, s, 128);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 256 + 64 + (j & 1) * 128 + r() * 50, y = j * 256 + 80 + r() * 60;
      wrap(s, x, y, 100, (a, b) => { if ((i + j) % 3 === 0) { coil(g, a, b, 82, 3.2, '#6a4208', 9); coil(g, a - 2, b - 3, 82, 3.2, '#ffe69a', 4); punch(g, a, b, 98); } else if ((i + j) % 3 === 1) { g.fillStyle = '#7a5010'; g.beginPath(); g.moveTo(a, b - 56); g.lineTo(a + 50, b + 36); g.lineTo(a - 50, b + 36); g.fill(); eye(g, a, b + 8, 26); } else { punch(g, a, b, 40); punch(g, a, b, 62); disc(g, a, b, 20, '#f6dc80'); } });
    }
  }),
  wall: () => paint('wall', 512, (g, s, r) => {
    g.fillStyle = '#1a1410'; g.fillRect(0, 0, s, s);
    for (let y = 8; y < s; y += 64) for (let x = (y % 128 > 60) * 32; x < s; x += 64) { leaf(g, r, x + 6, y, 34, 40, 20, GOLD, { crack: 0.3 }); if (r() < 0.35) { g.fillStyle = pick(r, ['#f2ecd8', '#b9bdc0', '#7a2436']); g.fillRect(x + 14, y + 10, 18, 20); } }
    leaf(g, r, 0, 0, s, 7, 16); leaf(g, r, 0, s - 26, s, 6, 16);
  }),
  wallGold: () => paint('wallGold', 512, (g, s, r) => { leaf(g, r, 0, 0, s, s, 64); for (let i = 0; i < 18; i++) { const x = r() * s, y = r() * s; wrap(s, x, y, 40, (a, b) => { coil(g, a, b, 30, 2.6, '#6a4208', 4); punch(g, a, b, 36, '#ffe9a0', 2.5); }); } }),
};

// ───── 金
// 箔は 1 枚ずつ少し傾き、打ち出しのくぼみと継ぎ目がある。傾きがあるので箔ごとに違う所を映す
const foil = (name, cell, tilt, dents, seam) => once('foil' + name, () => {
  const t = canvasTex(512, (g, s) => {
    const r = rng(name.length * 71 + cell), nx = new Float32Array(s * s), ny = new Float32Array(s * s), n = s / cell;
    const lean = Array.from({ length: n * n }, () => [(r() - 0.5) * tilt, (r() - 0.5) * tilt]);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const i = y * s + x, [a, b] = lean[Math.floor(y / cell) * n + Math.floor(x / cell)], u = x % cell, v = y % cell;
      nx[i] = a + (u < 3 ? -seam : u > cell - 4 ? seam : 0) + (r() - 0.5) * 0.05; ny[i] = b + (v < 3 ? seam : v > cell - 4 ? -seam : 0) + (r() - 0.5) * 0.05;
    }
    for (let k = 0; k < dents; k++) {
      const cx = r() * s, cy = r() * s, q = 3 + r() * 6, amp = (r() < 0.6 ? 1 : -1) * 0.45;
      for (let y = Math.floor(cy - q); y <= cy + q; y++) for (let x = Math.floor(cx - q); x <= cx + q; x++) {
        const dx = (x - cx) / q, dy = (y - cy) / q; if (dx * dx + dy * dy > 1) continue;
        const i = ((y + s) % s) * s + ((x + s) % s); nx[i] += dx * amp; ny[i] -= dy * amp;
      }
    }
    const img = g.createImageData(s, s);
    for (let i = 0; i < s * s; i++) { const l = Math.hypot(nx[i], ny[i], 1); img.data[i * 4] = 128 + 127 * nx[i] / l; img.data[i * 4 + 1] = 128 + 127 * ny[i] / l; img.data[i * 4 + 2] = 128 + 127 / l; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
  });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});
// 金が映す部屋。暗い床と明るい帯の差が、金の光り方になる
const goldEnv = () => once('env', () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), r = rng(5);
  const v = g.createLinearGradient(0, 0, 0, 512); [[0, '#fff0c8'], [0.18, '#a87c40'], [0.34, '#ffe6ac'], [0.46, '#6a4a22'], [0.62, '#b08848'], [1, '#2a1a10']].forEach((q) => v.addColorStop(...q)); g.fillStyle = v; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 46; i++) { const x = r() * 1024, y = r() * 330, q = 14 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, q), bright = r() < 0.6; gr.addColorStop(0, bright ? 'rgba(255,250,225,.95)' : 'rgba(30,14,4,.8)'); gr.addColorStop(1, bright ? 'rgba(255,240,190,0)' : 'rgba(30,14,4,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
});
// 全部の金で分け合う値。玉の位置と、走る光の位置
const LIT = { ball: { value: new THREE.Vector3(0, -99, 0) }, run: { value: 0 } };
const shine = (rim, run) => function (sh) {
  sh.uniforms.kBall = LIT.ball; sh.uniforms.kRun = LIT.run; sh.uniforms.kRim = { value: rim }; sh.uniforms.kBand = { value: run };
  sh.vertexShader = 'varying vec3 vKw;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 kw = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      kw = instanceMatrix * kw;
    #endif
      vKw = (modelMatrix * kw).xyz; }`);
  sh.fragmentShader = 'uniform vec3 kBall; uniform float kRun, kRim, kBand; varying vec3 vKw;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{
    float km = smoothstep(.04, .3, diffuseColor.r - diffuseColor.b);
    vec3 nW = inverseTransformDirection(normal, viewMatrix), eyeW = normalize(vKw - cameraPosition);
    float edge = pow(1. - clamp(abs(dot(nW, eyeW)), 0., 1.), 3.);
    outgoingLight += vec3(1., .8, .36) * edge * kRim * km;
    float band = pow(max(0., sin(dot(vKw, vec3(.62, .3, .41)) - kRun + nW.x * 9. + nW.z * 7.)), 22.);
    outgoingLight += vec3(1., .76, .3) * band * kBand * km;
    vec3 rr = reflect(eyeW, nW), to = kBall - vKw; float along = dot(to, rr), miss = length(to - rr * along);
    float near = exp(-dot(to, to) * .9);
    outgoingLight += vec3(.3, .015, .03) * near * km;
    float seen = step(0., along) * (1. - smoothstep(.24, .42, miss)) * (1. - smoothstep(1., 3., along));
    outgoingLight = mix(outgoingLight, vec3(.5, .02, .05) + vec3(.9, .7, .5) * (1. - smoothstep(0., .14, miss)), seen * .72 * km);
  }
  #include <opaque_fragment>`);
};
const TONE = { bright: { color: '#fff2c4', roughness: 0.24 }, old: { color: '#a8885a', roughness: 0.42 }, red: { color: '#ffab80', roughness: 0.3 } };
const metal = (map, tone = 'bright', o = {}) => phys({ map, normalMap: foil('leaf', 64, 0.5, 900, 0.5), normalScale: new THREE.Vector2(0.55, 0.55), metalness: 0.88, envMap: goldEnv(), envMapIntensity: 1.15, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.05, onBeforeCompile: shine(0.45, 0.42), ...TONE[tone], ...o });

const mats = {};
const gilded = (map, o = {}, tone) => metal(map, tone, o);
const flatPaint = (map, o = {}) => phys({ map, bumpMap: map, bumpScale: 1.2, roughness: 0.55, metalness: 0.08, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.16, ...o });
const floorMat = (name) => (mats[name] ||= (() => {
  const k = TEX[name] ? name : 'table';
  return k === 'table' ? gilded(TEX[k](), { vertexColors: true }) : flatPaint(TEX[k](), { vertexColors: true, onBeforeCompile: shine(0.2, 0.25) });
})());
const solid = (color, o = {}) => once('m' + color + JSON.stringify(o), () => phys({ color, roughness: 0.45, ...o }));
const metalSolid = (name, color, roughness, rim = 0.7) => once('au' + name, () => phys({ color, roughness, metalness: 0.95, normalMap: foil('rod', 32, 0.35, 500, 0.3), normalScale: new THREE.Vector2(0.4, 0.4), envMap: goldEnv(), envMapIntensity: 1.3, onBeforeCompile: shine(rim, 0.55) }));
const goldM = () => metalSolid('bright', '#ffcf62', 0.22);
const darkGoldM = () => metalSolid('old', '#9c6c24', 0.36, 0.5);
const redGoldM = () => metalSolid('red', '#ee8a52', 0.26);
const vc = () => once('vc', () => phys({ vertexColors: true, roughness: 0.3, metalness: 0.72, envMap: goldEnv(), envMapIntensity: 1.2, emissive: '#1a1000', onBeforeCompile: shine(0.5, 0.4) }));
const vcFlat = () => once('vcFlat', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
const glow = (c, k = 1.4) => once('glow' + c + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));

// ───── 形の道具
const col = new THREE.Color(), m4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), eu = new THREE.Euler();
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const place = (p, rot = [0, 0, 0], s = 1) => m4.compose(V3(...p), qu.setFromEuler(eu.set(...rot)), Array.isArray(s) ? V3(...s) : V3(s, s, s));
const part = (g, c, p, rot, s) => { const q = g.index ? g.toNonIndexed() : g; if (q !== g) g.dispose(); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return tint(q, c).applyMatrix4(place(p, rot, s)); };
const joined = (list, mat = vc(), shadow = true) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = shadow; return m; };
const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
const cylg = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tube = (pts, rad, n = pts.length, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, rad, sides);
// 立てた渦巻き。face の向きに正面を向く
const curl = (c, rad, turns, dir, start, w, face = FACE) => {
  const ex = V3(Math.cos(face), 0, -Math.sin(face)), pts = [];
  for (let i = 0; i <= 56; i++) { const u = i / 56, a = start + dir * u * turns * TAU, q = rad * (1 - u * 0.88); pts.push(V3(c[0], c[1], c[2]).addScaledVector(ex, Math.cos(a) * q).add(V3(0, Math.sin(a) * q, 0))); }
  return tube(pts, w, 56, 5);
};
const curveTo = (a, b, bend = 1) => tube([V3(...a), V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + bend, (a[2] + b[2]) / 2), V3(...b)], 0.09, 16, 5);

// ───── 面の道具
const skirtTex = (name, cols, seed) => once('skirt' + name, () => canvasTex(512, (g, s) => {
  const r = rng(seed), c = s / 2;
  disc(g, c, c, c, cols[0]);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.fillStyle = k & 1 ? cols[1] : cols[2]; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.96, a, a + TAU / 12); g.fill(); }
  for (let k = 0; k < 110; k++) { const a = r() * TAU, q = c * (0.3 + r() * 0.62), x = c + Math.cos(a) * q, y = c + Math.sin(a) * q; rings(g, x, y, 8 + r() * 24, [pick(r, ['#f4ead0', '#e8b840', '#1a1208']), pick(r, cols), pick(r, ['#f8d860', '#c8364c'])]); }
  g.lineWidth = 16; g.strokeStyle = '#d8a430'; g.beginPath(); g.arc(c, c, c - 9, 0, TAU); g.stroke(); punch(g, c, c, c - 28, '#fff0b0', 4);
  disc(g, c, c, c * 0.24, '#e8b840'); coil(g, c, c, c * 0.22, 3, '#5a3404', 9);
}));
const slab = () => once('slabTex', () => canvasTex(256, (g, s) => { g.fillStyle = '#100e0c'; g.fillRect(0, 0, s, s); g.fillStyle = '#c8cacc'; g.fillRect(30, 24, 196, 208); g.fillStyle = '#100e0c'; g.fillRect(52, 46, 152, 164); g.fillStyle = '#f2ecd8'; g.fillRect(74, 66, 60, 124); g.fillStyle = '#d8a838'; g.fillRect(146, 66, 38, 124); }));

function mover(m, kit) {
  const o = new THREE.Group();
  if (m.type === 'disc') {
    const a = m.skin === 'skirtA', map = skirtTex(m.skin, a ? ['#7a1e3a', '#c8364c', '#e87890', '#f4ead0'] : ['#1a3c6a', '#2c7a8a', '#4a9a7a', '#f4ead0'], a ? 3 : 9);
    const top = new THREE.Mesh(new THREE.CircleGeometry(m.r, 56).rotateX(-Math.PI / 2), once('discM' + m.skin, () => flatPaint(map))); top.position.y = 0.012; top.receiveShadow = true;
    const hem = new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.055, 6, 56).rotateX(Math.PI / 2), goldM()); hem.position.y = 0.02;
    const frill = []; for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; frill.push(part(ball(0.11, 8, 6), i & 1 ? '#f4ead0' : a ? '#c8364c' : '#4a9a7a', [Math.cos(t) * m.r, -0.02, Math.sin(t) * m.r], [0, 0, 0], [1, 0.25, 1])); }
    o.add(top, hem, joined(frill)); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  }
  if (m.type === 'hammer') {
    // 吊りランプ。鎖の先で灯が揺れる
    const arm = new THREE.Group();
    const chain = []; for (let i = 1; i < 10; i++) chain.push(part(new THREE.TorusGeometry(0.07, 0.022, 5, 10), '#e8b83c', [0, -i * m.len / 10, 0], [0, i & 1 ? 0 : Math.PI / 2, 0]));
    const lamp = [part(ball(m.r * 0.95, 16, 12), '#d89c28', [0, 0, 0], [0, 0, 0], [1, 0.82, 1]), part(cylg(0.16, 0.3, 0.2), '#8a5a10', [0, m.r * 0.8, 0]), part(cylg(0.24, 0.02, 0.34), '#f0c850', [0, -m.r, 0])];
    for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; lamp.push(part(ball(0.075), i & 1 ? '#c8364c' : '#f4ead0', [Math.cos(t) * m.r * 0.92, 0, Math.sin(t) * m.r * 0.92])); }
    const bob = new THREE.Group(); bob.add(joined(lamp)); const flame = new THREE.Mesh(ball(0.14), glow('#ffe090', 2.4)); flame.position.y = -m.r * 0.7; bob.add(flame); bob.position.y = -m.len;
    arm.add(joined(chain), bob); arm.position.set(m.x, m.y, m.z); o.add(arm);
    const post = [part(cylg(0.09, 0.12, m.y - 7.5), '#a87418', [m.x - 1.1, (m.y + 7.5) / 2, m.z - 1.9]), part(curveTo([m.x - 1.1, m.y - 0.2, m.z - 1.9], [m.x, m.y, m.z], 0.7), '#d8a430', [0, 0, 0]), part(curl([m.x - 1.1, m.y + 0.4, m.z - 1.9], 0.5, 2, 1, 0, 0.05), '#f0c850', [0, 0, 0])];
    o.add(joined(post));
    kit.anim.push(() => { arm.rotation.z = m.th; }); return o;
  }
  if (m.skin === 'slab') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.74, 0.62), once('slabM', () => flatPaint(slab()))); b.position.y = 0.37; b.castShadow = true;
    const frame = []; for (const y of [0, 0.74]) frame.push(part(block(0.68, 0.08, 0.68), '#e8b83c', [0, y, 0]));
    o.add(b, joined(frame)); kit.anim.push((t, w) => { o.position.set(m.px, m.py - 0.05, m.pz); }); return o;
  }
  if (m.skin === 'bloom') {
    const list = [part(ball(m.r, 18, 10), '#4a3c9a', [0, 0.12, 0], [0, 0, 0], [1, 0.75, 1]), part(ball(m.r * 0.7, 16, 10), '#f4ead0', [0, 0.34, 0], [0, 0, 0], [1, 0.6, 1]), part(ball(m.r * 0.42, 14, 8), '#e8b83c', [0, 0.52, 0])];
    for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; list.push(part(ball(0.2, 8, 6), ['#4a78c8', '#7a3a8a', '#2a8a7a'][i % 3], [Math.cos(t) * m.r, 0.06, Math.sin(t) * m.r], [0, -t, 0], [1.2, 0.35, 0.8])); }
    o.add(joined(list)); const halo = new THREE.Mesh(new THREE.TorusGeometry(m.r * 1.35, 0.03, 5, 36).rotateX(Math.PI / 2), glow('#ffd860', 1)); halo.position.y = 0.03; o.add(halo);
    kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.6 ? Math.sin(a * 30) * Math.exp(-a * 7) * 0.4 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); halo.visible = k !== 0; o.rotation.y = t * 0.3; }); return o;
  }
  if (m.skin === 'raft') {
    const hw = m.hw, hd = m.hd, list = [part(block(hw * 2, 0.22, hd * 2), '#c89028', [0, -0.12, 0]), part(block(hw * 1.6, 0.05, hd * 1.6), '#f0cc60', [0, -0.0, 0])];
    for (const s of [-1, 1]) list.push(part(block(hw * 2, 0.2, 0.1), '#e8b83c', [0, 0.1, s * (hd + 0.02)]), part(curl([s * hw * 0.8, 0.42, -hd - 0.05], 0.32, 1.8, s, -Math.PI / 2, 0.05, 0), '#ffd860', [0, 0, 0]));
    for (let i = 0; i < 16; i++) list.push(part(block(0.14, 0.14, 0.04), ['#f4ead0', '#1a1410', '#c8364c'][i % 3], [-hw + 0.12 + i * (hw * 2 - 0.24) / 15, -0.12, hd + 0.02]));
    o.add(joined(list)); kit.anim.push((t) => { o.position.set(m.px, m.py + 0.012 * Math.sin(t * 2), m.pz); }); return o;
  }
  return null;
}

// 手すりは細い金の棒と柱。当たりの形は変えない
function rails(list) {
  const top = new THREE.InstancedMesh(cylg(0.042, 0.042, 1, 8), goldM(), list.length), low = new THREE.InstancedMesh(cylg(0.016, 0.016, 1, 5), darkGoldM(), list.length);
  const posts = [], knobs = [], o = new THREE.Object3D(), up = V3(0, 1, 0);
  list.forEach((q, i) => {
    const c = V3(...q.c), u = V3(...q.u), v = V3(...q.v), len = q.e[0] * 2;
    o.position.copy(c).addScaledVector(v, q.e[1]); o.quaternion.setFromUnitVectors(up, u); o.scale.set(1, len, 1); o.updateMatrix(); top.setMatrixAt(i, o.matrix);
    o.position.copy(c).addScaledVector(v, -q.e[1] * 0.1); o.updateMatrix(); low.setMatrixAt(i, o.matrix);
    const n = Math.max(1, Math.round(len / 1));
    for (let k = 0; k <= n; k++) {
      const p = c.clone().addScaledVector(u, -q.e[0] + len * k / n);
      o.position.copy(p); o.quaternion.setFromUnitVectors(up, v); o.scale.set(1, q.e[1] * 2, 1); o.updateMatrix(); posts.push(o.matrix.clone());
      o.position.copy(p).addScaledVector(v, q.e[1] + 0.02); o.scale.setScalar(1); o.updateMatrix(); knobs.push(o.matrix.clone());
    }
  });
  const g = new THREE.Group(), many = (geo, mat, ms) => { const m = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((x, i) => m.setMatrixAt(i, x)); g.add(m); };
  g.add(top, low); many(cylg(0.022, 0.028, 1, 5), darkGoldM(), posts); many(ball(0.062, 7, 5), redGoldM(), knobs);
  g.traverse((m) => { m.castShadow = m.receiveShadow = true; });
  return g;
}

// 通過点は金の目の灯。通ると目が開く
function check(c, i, kit) {
  const g = new THREE.Group(), x = c.x + 0.35, z = c.z + 0.35, at = [x, c.h, z];
  g.add(joined([part(cylg(0.05, 0.08, 1.1), '#a87418', [x, c.h + 0.55, z]), part(curl([x, c.h + 1.55, z], 0.46, 1.6, 1, -Math.PI / 2, 0.055), '#e8b83c', [0, 0, 0])]));
  const tex = (open) => once('eye' + open, () => canvasTex(128, (q, s) => { q.clearRect(0, 0, s, s); eye(q, s / 2, s / 2, s * 0.46, open); }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: tex(0.12), transparent: true, alphaTest: 0.4 })); face.position.set(x + 0.03, c.h + 1.55, z + 0.03); face.rotation.y = FACE; face.userData.fx = true; g.add(face);
  let shown = false;
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; if (on !== shown) { shown = on; face.material.map = tex(on ? 1 : 0.12); face.material.color.setScalar(on ? 1.3 : 0.9); } face.scale.setScalar(on ? 1.15 + 0.05 * Math.sin(t * 4) : 1); });
  return g;
}

// 梢の終点。金の粉になってほどける
function goal(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, y = G.h;
  const list = [part(curl([cx - 2.2, y + 2.6, cz - 2.2], 1.9, 2.6, 1, -Math.PI / 2, 0.11), '#f0c850', [0, 0, 0]), part(curl([cx + 0.2, y + 3.4, cz - 3], 1.2, 2.2, -1, -Math.PI / 2, 0.09), '#ffd860', [0, 0, 0]), part(curl([cx - 3, y + 1.2, cz + 0.2], 1.1, 2.2, -1, 0, 0.08), '#e8b83c', [0, 0, 0])];
  g.add(joined(list));
  const halo = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const rad = 1.5 + k * 0.45, n = 18 + k * 8, m = new THREE.InstancedMesh(block(0.16, 0.16, 0.05), glow('#ffd050', 1.1 - k * 0.15), n);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; m.setMatrixAt(i, place([Math.cos(a) * rad, Math.sin(a) * rad, 0], [0, 0, a], 1 - (i % 3) * 0.2)); }
    halo.add(m);
  }
  halo.position.set(cx - 0.8, y + 1.3, cz - 0.8); halo.rotation.y = FACE; g.add(halo);
  const N = 420, dust = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.11), glow('#ffc840', 1.05), N), r = rng(31), seed = [];
  dust.material.side = THREE.DoubleSide; dust.frustumCulled = false; dust.userData.fx = true;
  for (let i = 0; i < N; i++) seed.push([r() * TAU, 0.2 + r() * 1.9, r() * 4, 0.4 + r(), r()]);
  g.add(dust);
  let since = -1;
  kit.anim.push((t, w) => {
    halo.children.forEach((o, k) => { o.rotation.z = t * (k & 1 ? -0.3 : 0.4) / (k + 1); });
    since = w.done ? (since < 0 ? t : since) : -1;
    const age = since < 0 ? -1 : t - since;
    for (let i = 0; i < N; i++) {
      const [a, q, h, v, s] = seed[i];
      let p, sc;
      if (age < 0) { const u = (t * v * 0.25 + s) % 1; p = [cx + Math.cos(a + t * 0.2) * (q + 0.3), y + u * 2.6, cz + Math.sin(a + t * 0.2) * (q + 0.3)]; sc = i < 120 ? Math.sin(u * Math.PI) * 0.7 : 0; }
      else { const u = Math.min(1, age / 2.4), e = 1 - (1 - u) ** 2, b = a + age * 2.2 * v, rr = 0.15 + q * e * 2.6; p = [cx + Math.cos(b) * rr, y + 0.4 + e * h * 1.1 + Math.sin(age * 2 + h) * 0.15, cz + Math.sin(b) * rr]; sc = 0.6 + s * 1.3; }
      dust.setMatrixAt(i, place(p, [a + t * v, h + t * 2, 0], sc));
    }
    dust.instanceMatrix.needsUpdate = true;
  });
  return g;
}

// 波打つ衣。模様が流れる
const SHEET = {
  robe: (s, kit) => {
    const map = once('robeMap', () => { const t = TEX.robe().clone(); t.needsUpdate = true; return t; });
    const m = once('robeM', () => flatPaint(map, { vertexColors: true }));
    const g = sheetMesh(s, m, sideMat('gold'), kit.anim, 0.22, (u, v) => (Math.abs(v - 0.5) > 0.42 ? '#5a2038' : '#ffffff'));
    kit.anim.push((t) => { map.offset.x = -((t * 0.12) % 1); });
    return g;
  },
  crown: (s, kit) => sheetMesh(s, floorMat('table'), sideMat('gold'), kit.anim, 0.35, (u, v) => (v > 0.82 ? '#ffe8a0' : '#ffffff')),
};
const sideMat = (name) => once('side' + name, () => (name === 'gold' || name === 'table' || name === 'cloth' ? gilded(TEX.wallGold(), { side: THREE.DoubleSide }, 'old') : flatPaint(name === 'lawn' ? TEX.lawn() : TEX.wall(), { side: THREE.DoubleSide, color: name === 'lawn' ? '#b0a080' : '#ffffff' })));

// ───── 飾り
// 地面。場所ごとの模様を、四角い切片でまぜながら敷き詰める
const Z = [
  { at: [3, 27], k: 'night' }, { at: [14, 27], k: 'night' }, { at: [25, 27], k: 'square' }, { at: [31, 19], k: 'spiral' }, { at: [31, 10], k: 'flower' },
  { at: [22, 11], k: 'meadow' }, { at: [13, 3], k: 'garden' }, { at: [21, 1], k: 'garden' }, { at: [4, 6], k: 'gold' }, { at: [-4, -2], k: 'gold' },
  { at: [15, 13], k: 'garden' }, { at: [13, -7], k: 'garden' }, { at: [24, -7], k: 'garden' }, { at: [31, -1], k: 'garden' },
];
const zoneAt = (x, z) => { let k = 0, d = 1e9; Z.forEach((q, i) => { const e = Math.hypot(x - q.at[0], z - q.at[1]); if (e < d) { d = e; k = i; } }); return Z[k].k; };
const X0 = -56, W = 130;
const groundTex = () => once('ground', () => canvasTex(3072, (g, s) => {
  const r = rng(17); g.scale(s / W, s / W); g.translate(-X0, -X0);
  const BASE = { night: ['#141236', '#1b1844', '#100e2a', '#221a48'], square: ['#8a6a24', '#7a5c20', '#9a782c', '#6a5020'], spiral: ['#96601c', '#a87022', '#844e18', '#b27c28'], flower: ['#5c6a2c', '#6c7a30', '#4c5a26', '#7c8434'], meadow: ['#2c5a2c', '#386a30', '#214826', '#447834'], garden: ['#0c3440', '#104248', '#0a2a3a', '#145050'], gold: ['#180e34', '#22144a', '#100a26', '#2c1a52'] };
  const cell = 0.5;
  for (let x = X0; x < X0 + W; x += cell) for (let z = X0; z < X0 + W; z += cell) {
    const k = zoneAt(x + (r() - 0.5) * 3, z + (r() - 0.5) * 3);
    g.fillStyle = pick(r, BASE[k]); g.fillRect(x, z, cell + 0.03, cell + 0.03);
    g.fillStyle = 'rgba(255,230,150,.16)'; g.fillRect(x, z, cell, 0.04);
  }
  for (let i = 0; i < 56000; i++) {
    const x = X0 + r() * W, z = X0 + r() * W, k = zoneAt(x, z), q = r();
    if (k === 'night') { if (q < 0.5) { g.fillStyle = pick(r, ['#d8a838', '#f0d070', '#8a6ac0', '#c8c8d8']); const d = 0.05 + r() * r() * 0.16; g.fillRect(x, z, d, d); } else if (q < 0.515) coil(g, x, z, 0.6 + r() * 1.3, 3, 'rgba(216,168,56,.55)', 0.09, r() < 0.5 ? 1 : -1); }
    else if (k === 'square') { if (q < 0.14) { g.fillStyle = pick(r, ['#15120e', '#e8e0c8', '#8c9094', '#c8a038']); g.fillRect(x, z, 0.25 + r() * 0.5, 0.4 + r() * 1.1); } }
    else if (k === 'spiral') { if (q < 0.06) { disc(g, x, z, 0.55, '#d09830'); coil(g, x, z, 0.5 + r() * 0.5, 3, pick(r, ['#3a2004', '#f4e0a0', '#7a1e3a']), 0.11, r() < 0.5 ? 1 : -1, r() * 7); } else if (q < 0.18) rings(g, x, z, 0.12 + r() * 0.28, [pick(r, ['#2c5c8a', '#c8364c', '#f4ead0']), '#e8b840', pick(r, ['#14283c', '#6a2a5c'])]); }
    else if (k === 'flower' || k === 'meadow') { const d = 0.07 + r() * r() * 0.22, c = pick(r, k === 'flower' ? ['#c8364c', '#e87890', '#f4ead0', '#e8b840', '#7a3a8a'] : ['#e8364c', '#f0f0e4', '#f8c830', '#8a5ac0', '#f08a30', '#4a78d8', '#88a440', '#668e38']); for (let j = 0; j < 5; j++) disc(g, x + Math.cos(j * 1.256) * d, z + Math.sin(j * 1.256) * d, d * 0.7, c); disc(g, x, z, d * 0.6, '#f8d850'); }
    else if (k === 'garden') { if (q < 0.5) { g.save(); g.translate(x, z); g.rotate(FACE); g.fillStyle = pick(r, ['#1c7a70', '#2a9a8a', '#0a2030', '#c89828', '#1c5a78', '#0e3a48']); g.fillRect(-0.05, 0, 0.09 + r() * 0.06, 0.35 + r() * r() * 1.8); g.restore(); } }
    else { if (q < 0.0008) coil(g, x, z, 3 + r() * 3, 3.2, 'rgba(200,144,40,.3)', 0.16, r() < 0.5 ? 1 : -1, r() * 7); else if (q < 0.16) { g.fillStyle = pick(r, ['#e8bc48', '#f4d470', '#a87418', '#c89028']); const d = 0.06 + r() * r() * 0.22; g.fillRect(x, z, d, d); } }
  }
}));

// 踊る人は衣だけで見せる。顔は描かず、後ろ向きの頭と金の光
// 切り絵のように平らな姿。金の外套の中に模様の衣、うつむいた小さな顔
const robeFigure = (kind, h) => {
  const g = new THREE.Group();
  const cut = (pts, map, z, tone) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0] * h, pts[0][1] * h);
    for (let i = 1; i < pts.length; i += 2) s.quadraticCurveTo(pts[i][0] * h, pts[i][1] * h, pts[i + 1][0] * h, pts[i + 1][1] * h);
    const q = new THREE.ShapeGeometry(s, 14), u = q.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / h * 0.9 + 0.5, u.getY(i) / h * 0.9);
    const m = new THREE.Mesh(q, once('fig' + map + tone, () => flatPaint(TEX[map](), { emissiveIntensity: 0.3, color: tone, side: THREE.DoubleSide })));
    m.position.z = z; g.add(m); return m;
  };
  cut([[-0.3, 0], [-0.44, 0.45], [-0.26, 0.8], [-0.14, 1.12], [0.06, 1.14], [0.24, 1.1], [0.24, 0.82], [0.42, 0.42], [0.26, 0], [0, -0.05], [-0.3, 0]], 'table', 0, '#ffffff');
  cut([[-0.18, 0], [-0.26, 0.4], [-0.1, 0.62], [-0.06, 0.86], [0.06, 0.88], [0.2, 0.86], [0.14, 0.62], [0.28, 0.3], [0.2, 0], [0, -0.03], [-0.18, 0]], kind, 0.02, '#ffffff');
  const face = [part(new THREE.CircleGeometry(h * 0.085, 18), kind === 'cloth' ? '#2a1408' : '#a8461a', [-h * 0.012, h * 0.982, 0.035]), part(new THREE.CircleGeometry(h * 0.062, 18), '#f0c8a8', [h * 0.012, h * 0.95, 0.045], [0, 0, -0.5], [0.8, 1.05, 1]), part(block(h * 0.035, h * 0.006, 0.01), '#4a1c10', [-h * 0.005, h * 0.958, 0.055], [0, 0, -0.5]), part(block(h * 0.022, h * 0.01, 0.01), '#c8364c', [h * 0.028, h * 0.916, 0.055], [0, 0, -0.5])];
  const q = rng(Math.round(h * 100));
  for (let i = 0; i < 14; i++) { const a = 0.3 + i / 14 * 3.4; face.push(part(new THREE.CircleGeometry(h * 0.016 + q() * h * 0.008, 8), pick(q, ['#f4ead0', '#c8364c', '#3a6ab8', '#f8d850']), [-h * 0.012 + Math.cos(a) * h * 0.08, h * 0.99 + Math.sin(a) * h * 0.075, 0.05])); }
  g.add(joined(face, vcFlat(), false));
  g.rotation.y = FACE;
  const o = new THREE.Group(); o.add(g); return o;
};
const lantern = (x, z, y) => [part(cylg(0.05, 0.07, y - GROUND), '#8a5c10', [x, (y + GROUND) / 2, z]), part(cylg(0.22, 0.14, 0.1), '#e8b83c', [x, y, z]), part(cylg(0.04, 0.24, 0.22), '#c89028', [x, y + 0.5, z])];

const canopy = (n) => once('canopy' + n, () => canvasTex(1024, (g, s) => {
  const r = rng(61 + n * 13); g.clearRect(0, 0, s, s); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
  const limb = (x0, y0, x1, y1, rad, dir, w) => {
    const a = Math.atan2(y0 - y1, x0 - x1), cx = x1 - Math.cos(a) * rad, cy = y1 - Math.sin(a) * rad;
    g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + Math.sin(a) * dir * 40, (y0 + y1) / 2 - Math.cos(a) * dir * 40, x1, y1); g.stroke();
    // 枝の先は渦になって巻き込む
    let px = x1, py = y1;
    for (let i = 1; i <= 90; i++) { const u = i / 90, t = a + Math.PI - dir * u * TAU * 2.4, q = rad * (1 - u * 0.9), ox = x1 - Math.cos(a + Math.PI) * rad, oy = y1 - Math.sin(a + Math.PI) * rad, x = ox + Math.cos(t) * q, y = oy + Math.sin(t) * q; g.lineWidth = w * (1 - u * 0.65); g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); px = x; py = y; }
    for (let k = 0; k < 5; k++) { const u = 0.2 + k * 0.16, x = x0 + (x1 - x0) * u + (r() - 0.5) * 26, y = y0 + (y1 - y0) * u + (r() - 0.5) * 26; g.beginPath(); g.moveTo(x, y - w); g.lineTo(x + w, y + w * 0.6); g.lineTo(x - w, y + w * 0.6); g.fill(); }
  };
  const mid = s / 2 + (n - 1) * 30;
  g.lineWidth = 34; g.beginPath(); g.moveTo(mid, s); g.quadraticCurveTo(mid - 30, s * 0.6, mid, s * 0.24); g.stroke();
  limb(mid, s * 0.3, mid + 20, s * 0.13, 74, 1, 14);
  for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
    const y = s * (0.86 - i * 0.165) - (d > 0 ? 40 : 0), x = mid + d * (150 + r() * 120 + (i === 2 ? 60 : 0)), yy = y - 60 - r() * 90, rad = 52 + r() * 42;
    limb(mid - 8, y + 70, x, yy, rad, d, 18 - i * 2);
    limb(mid + (x - mid) * 0.55, y + 70 + (yy - y - 70) * 0.55, mid + (x - mid) * (0.8 + r() * 0.5), yy + 90 + r() * 40, rad * 0.55, -d, 9);
  }
}));

function build(kit) {
  const { group, anim, world } = kit, r = rng(12), add = (...o) => group.add(...o);
  const stage = world.stage || window.KatamukiStages.find((s) => s.id === 'kin'), { tree: T, branch, coil: C } = stage;

  const gm = flatPaint(groundTex(), { emissiveIntensity: 0.22, roughness: 0.5, metalness: 0.25, bumpScale: 2 }); gm.map.wrapS = gm.map.wrapT = THREE.ClampToEdgeWrapping;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, W).rotateX(-Math.PI / 2), gm); floor.position.set(X0 + W / 2, GROUND, X0 + W / 2); floor.receiveShadow = true; add(floor);

  const gold = [], flames = [];
  const lamp = (x, z, y) => { gold.push(...lantern(x, z, y)); flames.push(part(ball(0.17, 10, 8), '#fff0b0', [x, y + 0.24, z])); };
  // 1 階段。段の縁と灯。奥に夜の窓
  for (let i = 1; i < 12; i++) { const x = 4 + i * 0.5, y = 9 - i * 0.125; gold.push(part(block(0.07, 0.03, 4), '#f0c850', [x, y + 0.012, 27], [0, 0, -Math.atan(0.25)])); }
  for (const [x, z, y] of [[0.2, 24.6, 10.6], [4, 24.7, 10.3], [7, 24.7, 9.6], [0.2, 29.4, 10.3], [10, 22.7, 9.4], [15, 22.7, 9.4], [20, 22.7, 9.4]]) lamp(x, z, y);
  // 落とし物の靴
  gold.push(part(ball(0.14, 12, 8), '#ffd860', [7.6, 8.14, 25.35], [0, 0.7, -0.24], [1.8, 0.5, 0.8]), part(cylg(0.03, 0.02, 0.18), '#e8b83c', [7.42, 8.1, 25.48]), part(ball(0.06), '#c8364c', [7.8, 8.17, 25.2]));
  const windows = once('window', () => canvasTex(1024, (g, s) => {
    g.fillStyle = '#171030'; g.fillRect(0, 0, s, s); const q = rng(4);
    for (let i = 0; i < 900; i++) { g.fillStyle = pick(q, ['#d8a838', '#f4d878', '#6a5ac0', '#3a2a6a']); const d = 3 + q() * q() * 12; g.fillRect(q() * s, q() * s, d, d); }
    for (let k = 0; k < 4; k++) { const x = 40 + k * 250; leaf(g, q, x, 170, 200, s - 170, 50); g.beginPath(); leaf(g, q, x + 30, 60, 140, 130, 35); g.fillStyle = '#e88a2a'; g.fillRect(x + 22, 200, 156, 780); for (let j = 0; j < 90; j++) rings(g, x + 30 + q() * 140, 210 + q() * 760, 8 + q() * 22, [pick(q, ['#f8d860', '#ffe8a0']), pick(q, ['#c8364c', '#f09030', '#f4ead0'])]); g.fillStyle = '#3a1e08'; g.fillRect(x + 97, 200, 8, 780); g.fillRect(x + 22, 520, 156, 8); }
  }));
  const wallAt = (w, h, p, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), once('winM' + w, () => new THREE.MeshBasicMaterial({ map: windows, color: '#d8d0c8' }))); m.position.set(...p); m.rotation.y = ry; add(m); gold.push(part(block(w + 0.2, 0.22, 0.22), '#e8b83c', [p[0], p[1] + h / 2, p[2]], [0, ry, 0])); };
  wallAt(9.5, 4.6, [15, 9.3, 21.6], 0);
  // 踊る二人組。広間の奥と外で回る
  const couples = [[12.4, 22.2, 7.5, 2.1], [18.4, 22.1, 7.5, 2], [5.4, 31.5, GROUND, 4.8], [13.5, 34, GROUND, 5.6], [-1.5, 21, GROUND, 5.4]].map(([x, z, y, h], i) => {
    const pair = new THREE.Group(), a = robeFigure('cloth', h), b = robeFigure('robe', h * 0.88); a.position.set(-h * 0.13, 0, h * 0.1); b.position.set(h * 0.17, 0, -h * 0.13); pair.add(a, b); pair.position.set(x, y, z); add(pair);
    return [pair, i];
  });
  anim.push((t) => { for (const [p, i] of couples) { p.rotation.y = 0.45 * Math.sin(t * 1.2 + i); p.rotation.z = 0.07 * Math.sin(t * 2.4 + i); } });
  // 椅子の下で眠る黒猫
  const cat = new THREE.Group();
  cat.add(joined([part(ball(0.26, 14, 10), '#181418', [0, 0.14, 0], [0, 0, 0], [1.4, 0.62, 1]), part(ball(0.15, 12, 8), '#181418', [0.33, 0.17, 0.1]), part(new THREE.ConeGeometry(0.06, 0.12, 6), '#181418', [0.3, 0.33, 0.05]), part(new THREE.ConeGeometry(0.06, 0.12, 6), '#181418', [0.42, 0.31, 0.14]), part(new THREE.TorusGeometry(0.3, 0.05, 6, 18, 3.6), '#181418', [-0.02, 0.07, 0.04], [Math.PI / 2, 0, 0.3]), part(block(0.06, 0.012, 0.02), '#f0c850', [0.46, 0.19, 0.16])]));
  cat.position.set(11, 7.5, 23.6); add(cat); anim.push((t) => { cat.scale.y = 1 + 0.06 * Math.sin(t * 2.2); });
  for (const [dx, dz] of [[-0.45, -0.35], [0.55, -0.35], [-0.45, 0.45], [0.55, 0.45]]) gold.push(part(cylg(0.035, 0.035, 0.72), '#e8b83c', [11 + dx, 7.86, 23.55 + dz]));
  gold.push(part(block(1.15, 0.08, 0.95), '#c89028', [11.05, 8.24, 23.6]), part(curl([11.05, 8.8, 23.15], 0.45, 1.6, 1, -Math.PI / 2, 0.05, 0), '#f0c850', [0, 0, 0]));

  // 2 四角の衣。奥に、衣をまとって立つ大きな姿と、瞬く目
  for (const [x, z, h, kind] of [[21.2, 22, 4.6, 'cloth'], [23.8, 21, 6, 'cloth'], [26.3, 21.8, 3.8, 'robe'], [21.8, 32, 3.4, 'robe'], [26.8, 31.2, 2.8, 'cloth']]) {
    const f = robeFigure(kind, h); f.position.set(x, z > 29 ? 2.4 : 4.6, z); add(f);
    const by = f.position.y - GROUND;
    gold.push(part(cylg(h * 0.28, h * 0.3, 0.2, 24), '#f0c450', [x, f.position.y - 0.08, z]), part(cylg(h * 0.26, h * 0.42, by - 0.18, 24), '#8a5c14', [x, GROUND + (by - 0.18) / 2, z]));
    for (let j = 1; j < 5; j++) { const yy = GROUND + by * j / 5; gold.push(part(new THREE.TorusGeometry(h * (0.42 - 0.16 * j / 5) + 0.01, 0.05, 6, 28), j % 2 ? '#f0c450' : '#181018', [x, yy, z], [Math.PI / 2, 0, 0])); }
    anim.push((t2) => { f.rotation.z = 0.02 * Math.sin(t2 * 1.3 + x); });
  }
  const eyeTex = (open) => once('wink' + open, () => canvasTex(256, (g, s) => { g.fillStyle = '#121010'; g.fillRect(0, 0, s, s); g.fillStyle = '#d8a838'; g.fillRect(14, 14, s - 28, s - 28); g.fillStyle = '#121010'; g.fillRect(34, 34, s - 68, s - 68); eye(g, s / 2, s / 2, s * 0.32, open); }));
  const winker = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: eyeTex(1) })); winker.position.set(24.7, 7.9, 22.1); winker.rotation.y = FACE; add(winker);
  let blink = 1;
  anim.push((t) => { const o = t % 3.4 > 3.15 ? 0.1 : 1; if (o !== blink) { blink = o; winker.material.map = eyeTex(o); } });

  // 3-4 花の円。道の脇に立つ大きな花の輪
  const flowers = [];
  const bushM = once('bushM', () => flatPaint(TEX.lawn(), { emissiveIntensity: 0.2 }));
  const bush = (x, z, rad, h, base = GROUND) => {
    const g = new THREE.SphereGeometry(1, 20, 14); const m = new THREE.Mesh(g, bushM); m.scale.set(rad, h, rad); m.position.set(x, base + h * 0.55, z); m.rotation.y = x; m.castShadow = true; add(m);
    for (let k = 0; k < 16; k++) { const a = r() * TAU, v = r() * 1.2 - 0.1, q = rad * Math.cos(v) * 1.01, c = pick(r, ['#c8364c', '#e87890', '#f4ead0', '#7a3a8a', '#f09030', '#f8d040']), p = [x + Math.cos(a) * q, base + h * 0.55 + Math.sin(v) * h, z + Math.sin(a) * q], s = 0.09 + r() * 0.1; flowers.push(part(ball(s, 8, 6), c, p, [0, 0, 0], [1, 0.75, 1]), part(ball(s * 0.4, 6, 4), '#f8d850', [p[0], p[1] + s * 0.7, p[2]])); }
  };
  for (const [x, z, q, h] of [[33.2, 22.5, 1.1, 3.4], [27, 19.2, 0.8, 2.4], [33, 18, 0.9, 3], [33.4, 14.6, 0.9, 2.6], [34.6, 11.6, 1.2, 3.8], [34.4, 8.2, 0.8, 2.6], [32.4, 5.8, 1.1, 3.6], [28.8, 4.8, 0.9, 2.4], [35.4, 25, 1.4, 4], [25.6, 33.6, 1.3, 2]]) bush(x, z, q, h);

  // 5 花の崖。岩の柱に花が群れる
  for (const [x, z, w, d, h] of [[20.5, 7.5, 3, 3, 4.7], [23.5, 10, 4, 3.5, 4.66], [21, 11, 2.5, 1.6, 4.6]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h - GROUND, d), sideMat('lawn')); m.position.set(x + 0.02, (h + GROUND) / 2 - 0.1, z + 0.02); add(m); }
  const petals = new THREE.InstancedMesh(mergeGeometries([0, 1, 2, 3, 4].map((k) => new THREE.CircleGeometry(0.075, 7).rotateX(-Math.PI / 2).translate(Math.cos(k * 1.256) * 0.085, 0, Math.sin(k * 1.256) * 0.085))), once('petalM', () => phys({ side: THREE.DoubleSide, roughness: 0.6, emissive: '#201008' })), 1500);
  const hearts = new THREE.InstancedMesh(ball(0.05, 6, 4), glow('#ffd830', 0.9), 1500);
  let n = 0;
  const bloom = (x, y, z, s) => { if (n >= 1500) return; petals.setMatrixAt(n, place([x, y, z], [(r() - 0.5) * 0.5, r() * 7, (r() - 0.5) * 0.5], s)); petals.setColorAt(n, col.set(pick(r, ['#e8364c', '#f0f0e4', '#f8c830', '#8a5ac0', '#f08a30', '#e87cb0', '#4a78d8']))); hearts.setMatrixAt(n, place([x, y + 0.02, z], [0, 0, 0], s)); n++; };
  // 道の外の地面と、崖の下の段
  for (let i = 0; i < 700; i++) { const x = 17 + r() * 11, z = 5 + r() * 14, y = GROUND + 0.2 + r() * 1.2; if (x > 25.5 && z < 16) continue; bloom(x, y, z, 0.8 + r()); gold.push(part(cylg(0.015, 0.015, y - GROUND, 4), '#3a6a28', [x, (y + GROUND) / 2, z])); }
  // 崖の道の縁
  for (let i = 0; i < 90; i++) { const x = 19 + r() * 7; bloom(x, 4.98 + r() * 0.1, r() < 0.5 ? 12.15 + r() * 0.5 : 5.55 + r() * 0.35, 0.8 + r() * 0.7); }
  // 6 庭。水辺の花
  for (let i = 0; i < 620; i++) { const x = 6 + r() * 19, z = r() < 0.5 ? -4 + r() * 4.4 : 8.6 + r() * 3.5; if (x > 17.5 && z > 5 && z < 13) continue; bloom(x, GROUND + 0.15 + r() * 0.8, z, 0.8 + r()); }
  petals.count = hearts.count = n; add(petals, hearts);
  // 湖の四角い葉と、冠の蛙
  const pads = [];
  for (let i = 0; i < 34; i++) { const x = 10 + r() * 8, z = r() < 0.5 ? 0.2 + r() * 1.4 : 4.6 + r() * 3; pads.push(part(block(0.5 + r() * 0.3, 0.04, 0.5 + r() * 0.3), pick(r, ['#3a8a58', '#5aa860', '#2a6a5a', '#8ab850']), [x, 3.23, z], [0, (r() - 0.5) * 0.2, 0])); if (i % 3 === 0) flowers.push(part(ball(0.13, 8, 6), pick(r, ['#f4ead0', '#e87890']), [x, 3.3, z], [0, 0, 0], [1, 0.7, 1])); }
  add(joined(pads));
  const frog = joined([part(ball(0.24, 12, 8), '#4a9a38', [0, 0.14, 0], [0, 0, 0], [1, 0.72, 1.2]), part(ball(0.16, 10, 8), '#5ab040', [0.05, 0.28, 0.14]), ...[-1, 1].flatMap((s) => [part(ball(0.07), '#f8f4d0', [0.05 + s * 0.09, 0.4, 0.2]), part(ball(0.035), '#141008', [0.07 + s * 0.09, 0.41, 0.26])]), part(cylg(0.09, 0.07, 0.08, 6), '#ffd040', [0.03, 0.47, 0.1]), ...[0, 1, 2].map((i) => part(new THREE.ConeGeometry(0.03, 0.09, 5), '#ffd040', [-0.02 + i * 0.05, 0.54, 0.1]))]);
  frog.position.set(13.4, 3.24, 4.9); add(frog); anim.push((t) => { frog.position.y = 3.24 + Math.max(0, Math.sin(t * 2.6)) ** 8 * 0.35; });
  // 庭の奥の、丸い花の木立
  for (const [x, z, w, h] of [[20.6, -1, 1.9, 2.9], [18, -2.6, 1.6, 2.2], [15, -2.6, 2.2, 2.4], [11, -3.2, 2.1, 2.9], [7.4, -3, 1.6, 2], [23.6, -0.2, 1.5, 2.1], [25.6, 2.4, 1.2, 1.6]]) bush(x, z, w, h);

  // 水面の長い映り。ゆれて、のび縮みする
  const SN = 520, streak = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: once('streak', () => canvasTex(64, (g, s) => { g.clearRect(0, 0, s, s); const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); })), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), SN);
  const glint = [];
  for (let i = 0; i < SN; i++) {
    const on = i < 150, x = on ? 9.8 + r() * 8.2 : 4 + r() * 32, z = on ? -0.8 + r() * 7.6 : -13 + r() * 27;
    if (!on && (zoneAt(x, z) !== 'garden' || (x > 6.5 && x < 24 && z > 0 && z < 6))) continue;
    glint.push([x, on ? 3.23 : GROUND + 0.03, z, 0.08 + r() * 0.12, 0.8 + r() * r() * (on ? 1.8 : 4.2), r() * 9]);
    streak.setColorAt(glint.length - 1, col.set(pick(r, ['#c89420', '#ffc840', '#20a890', '#1c8890', '#60d0b0', '#886010'])));
  }
  streak.count = glint.length; streak.frustumCulled = false; streak.userData.fx = true; add(streak);
  anim.push((t) => { glint.forEach(([x, y, z, wd, ln, ph], i) => { const k = 0.75 + 0.35 * Math.sin(t * 1.7 + ph), o = Math.sin(t * 1.1 + ph * 2) * 0.12; streak.setMatrixAt(i, place([x + o, y, z - o], [0, -FACE, 0], [wd * 1.7, 1, ln * k])); }); streak.instanceMatrix.needsUpdate = true; });

  // 花の円の間。玉のまわりだけ花が開き、淡い光の輪ができる
  const petalsOf = (n, q, at) => Array.from({ length: n }, (_, k) => new THREE.CircleGeometry(q, 6).rotateX(-Math.PI / 2).translate(Math.cos(k / n * TAU) * at, 0, Math.sin(k / n * TAU) * at));
  const bud = mergeGeometries([...petalsOf(7, 0.075, 0.11).map((g) => tint(g, '#ffffff')), tint(new THREE.CircleGeometry(0.07, 8).rotateX(-Math.PI / 2).translate(0, 0.004, 0), '#8a6418')]);
  const buds = [], open = new THREE.InstancedMesh(bud, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 300);
  for (let gz = 0; gz < 16; gz++) for (let gx = 0; gx < 16; gx++) buds.push({ x: 26.25 + gx * 0.49 + (r() - 0.5) * 0.3, z: 7.25 + gz * 0.49 + (r() - 0.5) * 0.3, s: 0.8 + r() * 0.6, turn: r() * 7, hi: new THREE.Color(pick(r, ['#f4ead0', '#88a8f0', '#b088e0', '#60c0b0', '#f0c050', '#ffffff'])), k: 0 });
  open.count = buds.length; open.userData.fx = true; open.frustumCulled = false; add(open);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: once('ring', () => canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); [[0, 0], [0.3, 0.1], [0.46, 0.85], [0.62, 0.25], [1, 0]].forEach(([at, a]) => q.addColorStop(at, `rgba(255,240,196,${a})`)); g.fillStyle = q; g.fillRect(0, 0, s, s); })), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.65 }));
  ring.userData.fx = true; add(ring);
  const dark = new THREE.Color('#4a3a40'), mix = new THREE.Color();
  anim.push((t, w) => {
    const b = w.ball, inside = b.x > 25.6 && b.x < 34.4 && b.z > 6.6 && b.z < 15.4 && Math.abs(b.y - 5.28) < 0.9;
    ring.visible = inside; ring.position.set(b.x, 5.02, b.z); ring.scale.setScalar(1 + 0.05 * Math.sin(t * 4));
    buds.forEach((q, i) => {
      const d = Math.hypot(b.x - q.x, b.z - q.z), want = inside ? ease((1.75 - d) / 0.7) * ease((d - 0.3) / 0.35) : 0;
      q.k += (want - q.k) * (want > q.k ? 0.18 : 0.03);
      open.setMatrixAt(i, place([q.x, 4.995 + q.k * 0.012, q.z], [0, q.turn + q.k * 1.2, 0], q.s * (0.34 + q.k * 0.75)));
      open.setColorAt(i, mix.copy(dark).lerp(q.hi, q.k));
    });
    open.instanceMatrix.needsUpdate = true; open.instanceColor.needsUpdate = true;
  });

  // 渦バネ。崖の端の平らな渦
  const spin = new THREE.Group();
  const flatCoil = []; for (let i = 0; i <= 90; i++) { const u = i / 90, a = u * TAU * 3, q = 0.95 * (1 - u * 0.9); flatCoil.push(V3(Math.cos(a) * q, 0.03 + u * 0.05, Math.sin(a) * q)); }
  const spring = new THREE.Mesh(tube(flatCoil, 0.07, 90, 6), glow('#ffc830', 1)); spin.add(spring); spin.position.set(C.at[0], 4.96, C.at[1]); add(spin);
  anim.push((t, w) => { const on = w.kin?.kind === 'coil'; spin.rotation.y = -t * (on ? 9 : 1.2); spin.scale.set(1, on ? 1 + 5 * Math.exp(-w.kin.t * 4) : 1, 1); });

  // 7 大樹。幹と、玉を巻き上げる枝と、飾りの渦
  const trunkM = once('trunkM', () => gilded((() => { const t = TEX.wallGold().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 5); t.needsUpdate = true; return t; })(), {}, 'old'));
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.25, 12.7 - GROUND, 24, 1), trunkM); trunk.position.set(T.c[0], (12.7 + GROUND) / 2, T.c[1]); trunk.castShadow = true; add(trunk);
  for (let k = 0; k < 7; k++) gold.push(part(new THREE.TorusGeometry(1.2 - k * 0.09, 0.07, 6, 30), k & 1 ? '#fff0b8' : '#ff9a60', [T.c[0], 0.3 + k * 1.75, T.c[1]], [Math.PI / 2, 0, 0]));
  // 枝は玉の通り道そのもの
  const path = []; for (let i = 0; i <= 300; i++) { const p = branch(i / 300); path.push(V3(p[0], p[1] - R - 0.11, p[2])); }
  const way = new THREE.Mesh(tube(path, 0.09, 600, 6), goldM()); way.castShadow = true; add(way);
  const rungs = new THREE.InstancedMesh(block(0.34, 0.05, 0.12), glow('#ffd860', 0.95), 110);
  for (let i = 0; i < 110; i++) { const s = (i + 0.5) / 110, p = branch(s), q = branch(Math.min(1, s + 0.003)); rungs.setMatrixAt(i, place([p[0], p[1] - R - 0.02, p[2]], [0, Math.atan2(q[0] - p[0], q[2] - p[2]), 0], 1)); }
  add(rungs);
  anim.push((t, w) => { const f = w.kin?.kind === 'branch' ? w.kin.t / T.time : w.checkIndex >= 7 || w.done ? 1 : 0; for (let i = 0; i < 110; i++) { const on = i / 110 < f; rungs.setColorAt(i, col.set(on ? '#ffffff' : i % 3 ? '#8a6a30' : '#c8364c')); } rungs.instanceColor.needsUpdate = true; });
  // 幹から枝へ渡る腕と、宙の巻きひげ
  for (let i = 1; i < 9; i++) { const s = i / 9, p = branch(s); gold.push(part(curveTo([T.c[0], p[1] - 1.4, T.c[1]], [p[0], p[1] - R - 0.15, p[2]], 0.7), '#ff9c58', [0, 0, 0])); }
  const cam = [0.707, -0.707];
  const orn = [[-3.6, 3.4, 1.7, 1], [3.3, 5.4, 1.2, -1], [-4.6, 7, 1.3, -1], [2.2, 9.5, 1.5, 1], [-3.2, 10.8, 1.6, 1], [4.6, 2.4, 1, 1], [-5.8, 1.8, 1.4, -1], [-2, 14, 1.1, -1], [5.6, 8, 0.9, 1], [-6.4, 10, 1, 1]];
  const grow = [];
  orn.forEach(([u, y, q, d], i) => {
    const c = [T.c[0] + cam[0] * u - 1.6, y, T.c[1] + cam[1] * u - 1.6], root = [T.c[0], y - 2, T.c[1]];
    const list = [part(curl(c, q, 2.6, d, d > 0 ? Math.PI : 0, 0.075), '#ffffff', [0, 0, 0]), part(curveTo(root, [c[0] - cam[0] * d * q, y, c[2] - cam[1] * d * q], 0.8), '#ffffff', [0, 0, 0])];
    const limb = new THREE.Mesh(mergeGeometries(list).translate(-root[0], -root[1], -root[2]), [goldM, redGoldM, darkGoldM][i % 3]()); limb.position.set(...root); limb.castShadow = true; add(limb);
    for (let k = 0; k < 5; k++) { const a = k * 1.3 + i; list[0] = part(new THREE.ConeGeometry(0.13, 0.26, 3), ['#1a1410', '#f4ead0', '#c8364c', '#2a7a6a'][(k + i) % 4], [c[0] + cam[0] * Math.cos(a) * (q + 0.2) - root[0], y + Math.sin(a) * (q + 0.2) - root[1], c[2] + cam[1] * Math.cos(a) * (q + 0.2) - root[2]], [0, FACE, a - Math.PI / 2]); limb.add(new THREE.Mesh(list[0], vc())); }
    grow.push([limb, Math.max(0, (y - 2) / 13)]);
  });
  const reach = (w) => (w.kin?.kind === 'branch' ? w.kin.t / T.time : w.checkIndex >= 7 || w.done ? 1.2 : 0);
  anim.push((t, w) => { const f = reach(w); for (const [m, at] of grow) { const k = ease((f - at * 0.75) * 5); m.scale.setScalar(0.3 + 0.7 * k + Math.sin(k * Math.PI) * 0.12); } });
  // 玉が近づくと鳥が飛び立つ
  const FL = 22, wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, 0.55, 0.05, -0.1, 0, 0, -0.14], 3)); wing.computeVertexNormals();
  const flock = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), FL * 2); flock.frustumCulled = false; flock.userData.fx = true; add(flock);
  const perch = Array.from({ length: FL }, (_, i) => { const q = 0.08 + 0.86 * i / FL, p = branch(q); return { q, p: [p[0] + (r() - 0.5) * 2.4, p[1] + 0.4 + r() * 1.2, p[2] + (r() - 0.5) * 2.4], v: [(r() - 0.5) * 2.4 + cam[0] * (i & 1 ? 1.6 : -1.6), 1 + r() * 1.3, (r() - 0.5) * 2.4 + cam[1] * (i & 1 ? 1.6 : -1.6)], at: -1 }; });
  for (let i = 0; i < FL * 2; i++) flock.setColorAt(i, col.set((i >> 1) % 3 ? '#fff0b0' : '#181018'));
  anim.push((t, w) => {
    const f = reach(w);
    perch.forEach((b, i) => {
      if (f < b.q - 0.1) b.at = -1; else if (b.at < 0) b.at = t;
      const a = b.at < 0 ? -1 : t - b.at, fly = a >= 0, sz = fly ? (a < 5 ? 0.85 : Math.max(0, 0.85 - (a - 5))) : 0, flap = fly ? Math.sin(t * 13 + i) * 0.9 : 1.3;
      const p = b.p.map((x, j) => x + (fly ? b.v[j] * a + (j === 1 ? 0 : Math.sin(a * 1.7 + i) * 0.5) : 0)), head = Math.atan2(b.v[0], b.v[2]);
      for (let s = 0; s < 2; s++) { const side = s ? -1 : 1; flock.setMatrixAt(i * 2 + s, m4.compose(V3(...p), qu.setFromEuler(eu.set(0, head, side * flap * 0.8, 'YXZ')), V3(side * sz, sz, sz))); }
    });
    flock.instanceMatrix.needsUpdate = true;
  });
  eu.order = 'XYZ';
  // 枝にとまる黒い鳥
  const bird = new THREE.Group();
  bird.add(joined([part(ball(0.28, 12, 10), '#141016', [0, 0, 0], [0, 0, 0.5], [1.35, 0.85, 0.8]), part(ball(0.17, 10, 8), '#141016', [0.27, 0.28, 0]), part(new THREE.ConeGeometry(0.06, 0.22, 6), '#f0b830', [0.49, 0.27, 0], [0, 0, -Math.PI / 2]), part(ball(0.035), '#fff', [0.33, 0.32, 0.14]), part(block(0.5, 0.05, 0.16), '#141016', [-0.44, -0.24, 0], [0, 0, 0.6])]));
  bird.position.set(T.c[0] + cam[0] * 3.6 - 1.4, 7.1, T.c[1] + cam[1] * 3.6 - 1.4); bird.rotation.y = 0.5; add(bird);
  const seat = bird.position.clone(); let off = -1;
  anim.push((t, w) => { if (reach(w) < 0.3) off = -1; else if (off < 0) off = t; const a = off < 0 ? 0 : t - off; bird.position.copy(seat); bird.position.x += cam[0] * a * 2.2; bird.position.y += a * 1.3 + Math.sin(a * 9) * 0.12 * Math.min(1, a); bird.position.z += cam[1] * a * 2.2; bird.rotation.z = a ? Math.sin(a * 11) * 0.3 : Math.sin(t * 0.9) > 0.75 ? 0.25 : 0; });
  // 幹の目
  for (const [y, w] of [[2.2, 0.62], [5.4, 0.55], [8.6, 0.46]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, w * 2), once('tEye', () => new THREE.MeshBasicMaterial({ map: canvasTex(256, (g, s) => eye(g, s / 2, s / 2, s * 0.46, 1)), transparent: true, alphaTest: 0.5 }))); const rad = 1.3 - (y - GROUND) * 0.05; m.position.set(T.c[0] + rad * 0.72, y, T.c[1] + rad * 0.72); m.rotation.y = FACE; m.userData.fx = true; add(m); }

  // 奥に 3 層の渦の枝。遠いほど大きく淡い。梢に着くと下から灯る
  const back = [-0.707, -0.707], side = [0.707, -0.707];
  const layers = [[7, 19, '#b8842c', '#ffd458', 0.62, 0], [15, 32, '#c89c50', '#ffdc80', 0.36, 0.7], [25, 52, '#d8bc80', '#ffe8a8', 0.22, 1.4]].map(([d, size, dim, lit, alpha, late], i) => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { map: { value: canopy(i) }, dim: { value: lin(dim) }, hot: { value: lin(lit) }, a: { value: alpha }, up: { value: 0 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D map;uniform vec3 dim,hot;uniform float a,up;varying vec2 v;void main(){float k=texture2D(map,v).a;if(k<.02)discard;float l=smoothstep(v.y-.02,v.y+.1,up);float e=exp(-pow((up-v.y)*11.,2.))*step(up,1.15);gl_FragColor=vec4(mix(dim,hot*.8,l)+hot*e*.6,k*mix(a,min(.8,a*1.5),l));\n#include <colorspace_fragment>\n}',
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); q.position.set(T.c[0] + back[0] * d + side[0] * (i - 1) * 1.5, GROUND + size / 2 - 0.4, T.c[1] + back[1] * d + side[1] * (i - 1) * 1.5); q.rotation.y = FACE; q.renderOrder = -3 + (2 - i); q.userData.fx = true; add(q);
    const flat = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.5, size * 1.5), m.clone()); flat.material.uniforms = m.uniforms; flat.position.set(T.c[0] + back[0] * size * 0.34 + side[0] * [-5, 6, -2][i], GROUND + 0.12 - i * 0.035, T.c[1] + back[1] * size * 0.34 + side[1] * [-5, 6, -2][i]); flat.rotation.set(-Math.PI / 2, 0, FACE); flat.renderOrder = q.renderOrder; flat.userData.fx = true; add(flat);
    return { m, late };
  });
  const soft = once('soft', () => canvasTex(256, (g, s) => { g.clearRect(0, 0, s, s); const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.5, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
  const wash = (w, h, color, p, flat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft, color, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.position.set(...p); if (flat) m.rotation.x = -Math.PI / 2; else m.rotation.y = FACE; m.userData.fx = true; m.renderOrder = -4; add(m); return m; };
  const night = wash(120, 120, '#c88c10', [T.c[0] + back[0] * 10, GROUND + 0.18, T.c[1] + back[1] * 10], true), ground = wash(30, 30, '#c88820', [T.c[0] - 1, GROUND + 0.22, T.c[1] - 1], true);
  const RN = 1600, rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.46), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd060').multiplyScalar(1.25), side: THREE.DoubleSide }), RN);
  const drop = Array.from({ length: RN }, () => { const lane = Math.floor(r() * 9) - 4; return [lane * 1.9 + (r() - 0.5) * (r() < 0.8 ? 0.5 : 2.4), 2.6 + Math.abs(lane) * 0.5 + r() * 2.5, r(), 0.22 + r() * 0.16, 0.4 + r() * r() * 1.2]; });
  rain.frustumCulled = false; rain.userData.fx = true; rain.visible = false; add(rain);
  let since = -1;
  anim.push((t, w) => {
    const there = w.done || (w.kin?.kind === 'crown' && w.kin.t > 0.3);
    since = there ? (since < 0 ? t : since) : -1;
    const age = since < 0 ? -1 : t - since;
    LIT.gold = age < 0 ? 0 : ease(age / 3.5);
    for (const q of layers) q.m.uniforms.up.value = age < 0 ? -0.1 : Math.max(-0.1, (age - q.late * 0.6) / 2.4);
    night.material.opacity = LIT.gold * 0.4; ground.material.opacity = LIT.gold * 0.12;
    rain.visible = age >= 0;
    if (age < 0) return;
    drop.forEach(([u, d, ph, v, sz], i) => {
      const head = age * v * 1.6 - ph * 0.6, f = head < 0 ? -1 : (age * v + ph) % 1;
      rain.setMatrixAt(i, place([T.c[0] + side[0] * u + back[0] * d, 21 - f * (21 - GROUND), T.c[1] + side[1] * u + back[1] * d], [0, FACE + Math.sin(t * 3 + i) * 0.8, 0], f < 0 ? 0 : sz * ease(age)));
    });
    rain.instanceMatrix.needsUpdate = true;
  });

  const top = stage.top;
  gold.push(part(new THREE.TorusGeometry(2.02, 0.09, 8, 56), '#f8d870', [top[0], top[1] + 0.4, top[2]], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = top[0] + Math.cos(a) * 2.04, z = top[2] + Math.sin(a) * 2.04; gold.push(part(new THREE.ConeGeometry(0.2, 0.55, 3), ['#f0c850', '#c8364c', '#f4ead0', '#2a7a6a'][i % 4], [x, top[1] - 0.05, z], [Math.PI, -a, 0]), part(ball(0.11), '#ffd860', [x, top[1] + 0.52, z])); }

  add(joined(gold), joined(flames, glow('#ffd070', 1.6), false), joined(flowers));

  // 渦のばねの飛び道。金の四角が弧にそって回る
  const AN = 54, arc = new THREE.InstancedMesh(block(0.17, 0.17, 0.05), new THREE.MeshBasicMaterial(), AN);
  for (let i = 0; i < AN; i++) arc.setColorAt(i, col.set(['#ffd860', '#fff4c0', '#ffc030', '#f4ead0'][i % 4]));
  arc.frustumCulled = false; add(arc);
  const am = new THREE.Matrix4(), aq = new THREE.Quaternion(), ae = new THREE.Euler(), av = V3(1, 1, 1);
  anim.push((t2, w) => {
    for (let i = 0; i < AN; i++) {
      const s = (i + 1) / (AN + 1), a = s * 26 - t2 * 3, rr = 0.55 * Math.sin(Math.PI * s);
      const x = C.at[0] + (C.to[0] - C.at[0]) * s + Math.cos(a) * rr, z = C.at[1] + (C.to[1] - C.at[1]) * s;
      const y = 5.35 + (C.to[2] + 0.4 - 5.35) * s + 4 * 3.6 * s * (1 - s) + Math.sin(a) * rr;
      av.setScalar(0.4 + 0.6 * Math.abs(Math.sin(t2 * 2 - s * 9)) + (w.kin?.kind === 'coil' ? 0.9 : 0));
      arc.setMatrixAt(i, am.compose(V3(x, y, z), aq.setFromEuler(ae.set(a, t2 + i, 0.6)), av));
    }
    arc.instanceMatrix.needsUpdate = true;
  });

  const span = (k) => V3(C.at[0] + (C.to[0] - C.at[0]) * k, 5.3 + (C.to[2] + 0.35 - 5.3) * k + 4 * 3.6 * k * (1 - k), C.at[1] + (C.to[1] - C.at[1]) * k);
  const bows = [[0, 0.17, '#ffd860'], [0.6, 0.06, '#fff4c0'], [-0.6, 0.06, '#40d0b0']].map(([off, rad, c]) => {
    const m = new THREE.Mesh(tube(Array.from({ length: 41 }, (_, i) => { const k = i / 40, p = span(k); p.y += off * Math.sin(Math.PI * k) * 1.6; p.x += off * Math.sin(Math.PI * k); return p; }), rad, 80, 5), glow(c, 1.15)); m.frustumCulled = false; m.userData.fx = true; m.visible = false; add(m); return m;
  });
  let flown = -1, was = 0;
  anim.push((t2, w) => {
    const on = w.kin?.kind === 'coil';
    if (on) { flown = t2; was = Math.min(1, w.kin.t / w.kin.T); }
    const show = on || (flown >= 0 && t2 - flown < 4 && t2 >= flown);
    for (const m of bows) { m.visible = show; const n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor((on ? was : 1) * n / 6) * 6); }
  });

  // 玉が通ったあとの模様は金に変わる
  const M = 650, trail = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), once('trailM', () => new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -4 })), M);
  trail.frustumCulled = false; trail.receiveShadow = true; add(trail);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), UP = V3(0, 1, 0), nv = V3(0, 1, 0);
  const born = new Float32Array(M), tiles = []; let at = 0, last = null, clock = 0;
  const clear = () => { for (let i = 0; i < M; i++) trail.setMatrixAt(i, zero); tiles.length = 0; at = 0; last = null; trail.instanceMatrix.needsUpdate = true; };
  clear();
  anim.push((t, w) => {
    if (w.t < clock) clear(); clock = w.t;
    const b = w.ball;
    if (b.ground && !b.dead && !/tray|disc/.test(b.mat) && (!last || Math.hypot(b.x - last[0], b.z - last[1]) > 0.3)) {
      last = [b.x, b.z];
      nv.set(b.nx || 0, b.ny || 1, b.nz || 0);
      for (let k = 0; k < 3; k++) {
        const dx = (r() - 0.5) * 0.62, dz = (r() - 0.5) * 0.62, i = at % M, s = 0.1 + r() * 0.18;
        tiles[i] = { p: V3(b.x + dx, b.y - R * (b.ny || 1) + 0.022 + r() * 0.006 - ((b.nx || 0) * dx + (b.nz || 0) * dz) / (b.ny || 1), b.z + dz), q: new THREE.Quaternion().setFromUnitVectors(UP, nv).multiply(qu.setFromAxisAngle(UP, (r() - 0.5) * 0.3)), s };
        born[i] = w.t; trail.setColorAt(i, col.set(pick(r, ['#ffd860', '#f0c040', '#fff4c0', '#ffe080']))); at++;
      }
      if (trail.instanceColor) trail.instanceColor.needsUpdate = true;
    }
    for (let i = 0; i < tiles.length; i++) { const q = tiles[i], k = Math.min(1, (w.t - born[i]) * 3); trail.setMatrixAt(i, m4.compose(q.p, q.q, nv.setScalar(q.s * (k < 1 ? k * (2 - k) * 1.2 : 1)))); }
    trail.instanceMatrix.needsUpdate = true;
  });
}

// 場所ごとの空気。夜は藍、庭は昼の緑、梢は金
const AIR = { night: ['#2a2060', '#ffd8a0', 2.2, 0.42], square: ['#8a6a30', '#ffe8b8', 2.7, 0.26], spiral: ['#a87830', '#ffe4b0', 2.7, 0.26], flower: ['#90904c', '#fff0c8', 2.9, 0.24], meadow: ['#78a868', '#fff6dc', 3.0, 0.22], garden: ['#80b8a8', '#fffbe8', 3.1, 0.22], gold: ['#1c1040', '#ffe2a0', 2.9, 0.42] };
for (const k in AIR) AIR[k] = [lin(AIR[k][0]), lin(AIR[k][1]), AIR[k][2], AIR[k][3]];
const now = { haze: null, sun: null, power: 2.5, glow: 0.3 };
const view = { high: 0, until: -1 };
function mood(t, w, { sun, haze, bloom, ball: b, camera, dt }) {
  const a = AIR[zoneAt(b.position.x, b.position.z)], k = now.haze ? Math.min(1, (dt || 1 / 60) * 2) : 1;
  now.haze ||= a[0].clone(); now.sun ||= a[1].clone();
  now.haze.lerp(a[0], k); now.sun.lerp(a[1], k); now.power += (a[2] - now.power) * k; now.glow += (a[3] - now.glow) * k;
  haze.color.copy(now.haze); sun.color.copy(now.sun); sun.intensity = now.power; if (bloom) bloom.strength = now.glow;
  if (LIT.gold) { haze.color.lerp(AMBER, LIT.gold); if (bloom) bloom.strength = now.glow * (1 - LIT.gold * 0.45); }
  b.getWorldPosition(LIT.ball.value); LIT.run.value = b.position.x * 1.3 + b.position.z * 1.1 + t * 0.9;
  if (w.kin?.kind === 'coil') view.until = t + 1.6;
  const high = t < view.until && view.until - t < 4 ? 1 : 0;
  view.high += (high - view.high) * Math.min(1, (dt || 1 / 60) * 2.6);
  const h = view.high < 0.002 ? 0 : view.high, far = camera.position.length();
  camera.position.set(1, 0.98 + 0.75 * h, 1).setLength(far); camera.lookAt(-3.2 * h, -1.2 * h, -0.6 * h);
  camera.fov = 30 + 13 * h; camera.updateProjectionMatrix();
}
const AMBER = lin('#8a5410');

export default {
  ground: GROUND, dust: [0.1, 0.06, '#ffe080'],
  floor: { main: ['#ffffff', '#f0e8d8'], table: ['#ffffff', '#e8dcc0'], floor: ['#ffffff', '#d8d0e8'], parlor: ['#ffffff', '#d0d0f0'], cloth: ['#ffffff', '#ece4d0'], petal: ['#ffffff', '#e8e4c8'], lawn: ['#ffffff', '#d8e8c8'] },
  rails,
  get trim() { return { color: '#ffe08a', roughness: 0.2, metalness: 1, envMap: goldEnv(), envMapIntensity: 1.3, emissive: '#2a1800', onBeforeCompile: shine(0.8, 0.6) }; },
  skirt: 0.7, thick: 0.3,
  mat: (name) => floorMat(name === 'main' ? 'table' : name),
  side: (name) => sideMat(name),
  sheet: (s, kit) => SHEET[s.skin]?.(s, kit) || null,
  mover, goal, check,
  sky(g, W2, H, r) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#171034'); q.addColorStop(0.6, '#6a4a22'); q.addColorStop(1, '#d8a838'); g.fillStyle = q; g.fillRect(0, 0, W2, H); for (let i = 0; i < 500; i++) { g.fillStyle = pick(r, GOLD); const d = 1 + r() * r() * 9; g.fillRect(r() * W2, r() * H, d, d); } },
  build, mood,
};
