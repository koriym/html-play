// 「光の庭」の見た目。輪郭線を持たず、短い筆あとの重なりで形を作る
import * as THREE from 'three';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const P = globalThis.KatamukiSuiren;
const TAU = Math.PI * 2;
const FACE = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 1.15, 1).normalize());
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ───── 筆と絵の具
const strokeTex = canvasTex(128, (g, s) => {
  const r = rng(11);
  g.clearRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = 34 + (i / 25) * 60 + (r() - 0.5) * 6, edge = Math.abs(i - 12.5) / 12.5, x0 = 8 + edge * 26 + r() * 14, x1 = s - 8 - edge * 26 - r() * 18, k = 208 + Math.floor(r() * 47);
    g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 4 + r() * 5;
    g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(s / 2, y + (r() - 0.5) * 14, x1, y + (r() - 0.5) * 9); g.stroke();
  }
});
function paintCanvas(seed, base, hues, n, len, wid, tilt = 0.35) {
  return canvasTex(1024, (g, s) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = r() * s, y = r() * s, a = (r() - 0.5) * 2 * tilt, l = len * (0.6 + r() * 0.8), w = wid * (0.6 + r() * 0.8), dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l / 2;
      g.strokeStyle = hues[Math.floor(r() * hues.length)]; g.globalAlpha = 0.5 + r() * 0.45; g.lineWidth = w;
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
        if (x + ox < -l || x + ox > s + l || y + oy < -l || y + oy > s + l) continue;
        g.beginPath(); g.moveTo(x + ox - dx, y + oy - dy); g.lineTo(x + ox + dx, y + oy + dy); g.stroke();
      }
    }
    g.globalAlpha = 1;
  });
}
const PALE = ['#ffffff', '#ffe4d6', '#d5e0ff', '#ead6f6', '#fff3c8', '#d8f1e4', '#c6c4ee'];
const floorTex = paintCanvas(3, '#e9e4e4', PALE, 3000, 46, 14);
const sideTex = paintCanvas(9, '#dcdcdc', ['#ffffff', '#b4bcc4', '#c8ccd4', '#9ca8b4', '#f4f0ec'], 2200, 56, 16, 0.2);
sideTex.center.set(0.5, 0.5); sideTex.rotation = Math.PI / 2;
const groundTex = paintCanvas(21, '#dcdcdc', ['#ffffff', '#c4c4d8', '#e8e0d0', '#b8c8d8', '#f8f0e8'], 2600, 70, 13, 0.08);

const cache = new Map();
const once = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));
const dabMat = (k = 1) => once('dab' + k, () => { const m = new THREE.MeshBasicMaterial({ map: strokeTex, alphaTest: 0.35, side: THREE.DoubleSide }); m.color.setScalar(k); return m; });

// 筆あと 1 つは { p, w, h, c, a(画面の上の傾き), q(向き。省くと目の方を向く) }
function dabs(list, k = 1) {
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), dabMat(k), list.length), o = new THREE.Object3D(), q = new THREE.Quaternion(), c = new THREE.Color();
  list.forEach((d, i) => {
    o.position.set(...d.p); o.quaternion.copy(d.q || FACE).multiply(q.setFromAxisAngle(Z, d.a || 0)); o.scale.set(d.w, d.h, 1); o.updateMatrix();
    im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(d.c));
  });
  im.computeBoundingSphere(); im.userData.fx = true; return im;
}
function clear(list, k = 1) { const im = dabs(list, k); im.material = once('clear' + k, () => { const m = dabMat(k).clone(); m.fog = false; return m; }); return im; }
const flatQ = (yaw) => new THREE.Quaternion().setFromAxisAngle(Y, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
const SCREEN = flatQ(Math.PI / 4);
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const jitter = (r, hex, h = 0.025, s = 0.08, l = 0.07) => '#' + new THREE.Color(hex).offsetHSL((r() - 0.5) * h * 2, (r() - 0.5) * s * 2, (r() - 0.5) * l * 2).getHexString();
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ───── 場所ごとの色。land は地面があるか
const ZONES = [
  { at: [50, 72], ground: ['#6c8aac', '#8ca4bc', '#b8bcc4'], trim: '#90a4b4', deep: '#34546c', haze: '#bccad8', sun: '#ffc4a0', fill: '#a4bce4', power: 1.7, near: 11, far: 36 },
  { at: [34, 70], ground: ['#34506c', '#56748c', '#8ca0b4'], trim: '#5478a4', deep: '#1c3c60', haze: '#c4d8e4', sun: '#ffecd4', fill: '#b0d0ec', power: 2.0, near: 14, far: 46 },
  { at: [27, 58], ground: ['#e0a860', '#e8c478', '#6c90b8'], trim: '#dcb458', deep: '#44609c', haze: '#f4e0bc', sun: '#ffd4a8', fill: '#b0c4f0', power: 2.2, near: 14, far: 44 },
  { at: [22, 58], ground: ['#c8b848', '#9cb850', '#e8c858'], trim: '#e0c050', deep: '#40689c', haze: '#f2eac8', sun: '#fff4d8', fill: '#b4c8ff', power: 2.6, near: 16, far: 48 },
  { at: [17, 58], ground: ['#c87850', '#e0a040', '#4c6c9c'], trim: '#dc9840', deep: '#384c84', haze: '#f0c090', sun: '#ff9c60', fill: '#7c98d8', power: 2.5, near: 14, far: 44 },
  { at: [11, 58], ground: ['#bcd4ec', '#eef4fc', '#90b4d8'], trim: '#b0d0ec', deep: '#3c6ca8', haze: '#d4e4f4', sun: '#eef2ff', fill: '#a8c4f4', power: 1.9, near: 12, far: 40 },
  { at: [13, 46], ground: ['#5ca450', '#90bc50', '#48906c'], trim: '#a8d8f0', deep: '#22645c', haze: '#c0dcf4', sun: '#fff2d0', fill: '#a8d0ff', power: 2.6, near: 22, far: 62 },
  { at: [13, 27], ground: ['#2e6c74', '#4c8c70', '#3c7c8c'], trim: '#90c098', deep: '#185458', haze: '#b8dcd0', sun: '#ffe4c0', fill: '#a0d0d8', power: 2.3, near: 15, far: 46 },
  { at: [9, 9], ground: ['#5468a8', '#8c80b8', '#c88ca8'], trim: '#6468ac', deep: '#4c4c9c', haze: '#a8a0d0', sun: '#ffb8b0', fill: '#9098e8', power: 1.7, near: 14, far: 46 },
];
const weigh = (x, z) => { let sum = 0; const w = ZONES.map((q) => { const d = (x - q.at[0]) ** 2 + (z - q.at[1]) ** 2, k = 1 / (d * d * d + 900); sum += k; return k; }); return w.map((k) => k / sum); };
const zoneOf = (x, z) => { const w = weigh(x, z); return ZONES[w.indexOf(Math.max(...w))]; };

// 地面の高さ。道の下は道より低く、離れるほど水面へ下る
let roadCells = null;
const WATER = P.water;
function groundY(x, z) {
  if (!roadCells) return WATER;
  let want = WATER, cap = 99;
  for (const c of roadCells) {
    const dx = Math.max(c.x - x, 0, x - c.x - 1), dz = Math.max(c.z - z, 0, z - c.z - 1), d = Math.hypot(dx, dz);
    if (d > 9) continue;
    want = Math.max(want, c.h - 0.5 - 0.55 * Math.max(0, d - 3));
    if (d < 1.8) cap = Math.min(cap, c.h - 0.45);
  }
  const yard = Math.max(0, Math.hypot(Math.max(20 - x, 0, x - 39), Math.max(62 - z, 0, z - 74)) - 1);
  want = Math.max(want, 3.2 - yard * 0.7);
  return Math.max(WATER, Math.min(want, cap));
}

function ground(kit) {
  const x0 = -18, x1 = 76, z0 = -18, z1 = 92, nx = x1 - x0, nz = z1 - z0, r = rng(5);
  const pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), c2 = new THREE.Color();
  const tint = (x, z) => {
    const w = weigh(x, z); c.setRGB(0, 0, 0);
    ZONES.forEach((q, i) => { if (w[i] < 0.002) return; if (i === 8 && Math.hypot(x - 9, z - 9) > 13) q = ZONES[7]; const n = 0.5 + 0.5 * Math.sin(x * 0.55 + Math.sin(z * 0.4) * 2), m = 0.5 + 0.5 * Math.sin(z * 0.7 - x * 0.25); c2.set(q.ground[0]).lerp(new THREE.Color(q.ground[1]), n).lerp(new THREE.Color(q.ground[2]), m * 0.55); c.r += c2.r * w[i]; c.g += c2.g * w[i]; c.b += c2.b * w[i]; });
    return c;
  };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i, z = z0 + j, t = tint(x, z);
    pos.push(x, groundY(x, z), z); uv.push((x - z) / 11, (x + z) / 11); col.push(t.r, t.g, t.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: groundTex, vertexColors: true })); m.userData.fx = true; kit.group.add(m);
  // 水や草の上に散らす筆あと。3 枚に分けてゆっくり揺らす
  for (let layer = 0; layer < 3; layer++) {
    const list = [];
    for (let n = 0; n < 3600; n++) {
      const x = 0 + r() * 62, z = 0 + r() * 80, y = groundY(x, z), near = zoneOf(x + (r() - 0.5) * 3, z + (r() - 0.5) * 3), q = near === ZONES[8] && Math.hypot(x - 9, z - 9) > 13 ? ZONES[7] : near, wet = y < WATER + 0.02;
      const hex = r() < 0.12 ? mix(q.haze, '#ffffff', 0.4) : jitter(r, pick(r, q.ground), 0.04, 0.12, 0.11);
      list.push({ p: [x, y + 0.03 + layer * 0.012, z], w: 0.55 + r() * 0.9, h: 0.16 + r() * 0.16, c: hex, q: wet ? SCREEN : flatQ(r() * TAU) });
    }
    const im = dabs(list); kit.group.add(im);
    kit.anim.push((t) => { const k = Math.sin(t * 0.55 + layer * 2.1) * 0.14; im.position.set(k, 0, -k); });
  }
}

// ───── 道の材質
const floorMat = () => once('floor', () => phys({ vertexColors: true, map: floorTex, roughness: 0.92, emissive: lin('#ffffff'), emissiveMap: floorTex, emissiveIntensity: 0.06 }));
const SIDES = { main: '#7c98ac', cloth: '#5880a8', straw: '#cc9c48', table: '#c88c44', lawn: '#84b468', petal: '#74ac60', snow: '#8cb4d8' };
const sideMat = (k) => once('side' + k, () => phys({ map: sideTex, color: SIDES[k] || '#a9a2dc', roughness: 1, side: THREE.DoubleSide }));
const vnoise = (x, z) => Math.sin(x * 1.3 + Math.sin(z * 0.9) * 1.7) * Math.cos(z * 1.1 - x * 0.4);
function paint(s, u, v, p) {
  const [x, , z] = p, n = vnoise(x * 1.4, z * 1.4), m = vnoise(x * 0.5 + 9, z * 0.6);
  if (s.skin === 'bridge') return Math.abs(v - 0.5) > 0.36 ? '#2f7064' : Math.sin(u * 62) > 0.55 ? '#6fb08c' : '#a6d4a4';
  if (s.skin === 'leaf') { const a = u * TAU * 9, vein = Math.cos(a) > 0.92 && v > 0.12 && v < 0.78; if (v > 0.2 && Math.abs(u - 0.62) < 0.05 * v) return '#2c5c80'; return v > 0.84 ? '#3c7c78' : vein ? '#cce890' : mix(mix('#b4d872', '#78b874', clamp(0.5 + n)), '#c8a8c8', clamp(m - 0.55) * 1.2); }
  // 空と水の区別がない面
  const a = mix('#a8c0f4', '#f4c4d4', clamp(0.5 + m * 0.9));
  return mix(mix(a, '#c4b0e8', clamp(n * 0.8)), '#5c7cb0', clamp(-vnoise(x * 0.8 + 3, z * 2.2) * 0.9));
}

// 道の縁は、影の色の筆あとを置いて読ませる
function edges(kit) {
  const r = rng(31), list = [], light = [], v = new THREE.Vector3();
  const along = (a, b, deep) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, b[1] - a[1], dz), n = Math.max(1, Math.round(len / 0.3));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), v.set(dx, b[1] - a[1], dz).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, p = [a[0] + dx * k, a[1] + (b[1] - a[1]) * k + 0.018, a[2] + dz * k];
      list.push({ p, w: 0.5 + r() * 0.2, h: 0.17, c: jitter(r, deep, 0.04, 0.1, 0.06), q });
      if (r() < 0.6) light.push({ p: [p[0] + (r() - 0.5) * 0.06, p[1] - 0.14 - r() * 0.1, p[2] + (r() - 0.5) * 0.06], w: 0.4, h: 0.12, c: jitter(r, '#fbeadc', 0.06, 0.2, 0.05), a: (r() - 0.5) * 0.3 });
    }
  };
  for (const w of kit.lv.walls) if (w.open) along(w.a, w.b, zoneOf(w.a[0], w.a[2]).deep);
  for (const s of kit.lv.sheets) {
    const W = s.nu + 1;
    if (s.round) { for (let i = 0; i < s.nu; i++) along(s.pts[s.nv * W + i], s.pts[s.nv * W + i + 1], s.skin === 'leaf' ? '#285c70' : '#6c6cb0'); }
    else for (let i = 0; i < s.nu; i++) for (const j of [0, s.nv]) along(s.pts[j * W + i], s.pts[j * W + i + 1], '#24506c');
  }
  // 葉と水面はたわむので、縁の筆あとは静かな面にだけ重ねる
  kit.group.add(dabs(list), dabs(light));
}

// 床は場所ごとの色の筆あとで塗り、マスの境目をぼかす
function floorDabs(kit) {
  const r = rng(41), list = [], o = new THREE.Object3D(), c = new THREE.Color();
  const base = { main: '#c4bcc4', cloth: '#c8dce8', straw: '#fcc4ac', lawn: '#f0dc78', table: '#f0a878', snow: '#f4f6ff', petal: '#b4d478' };
  const around = (x, z, k) => kit.lv.cells.get(Math.floor(x) + ',' + Math.floor(z)) || k;
  for (const k of kit.lv.cells.values()) for (let n = 0; n < 13; n++) {
    const u = 0.12 + r() * 0.76, v = 0.12 + r() * 0.76, h = k.h, y = u > v ? h[0] + (h[1] - h[0]) * u + (h[2] - h[1]) * v : h[0] + (h[3] - h[0]) * v + (h[2] - h[3]) * u;
    const x = k.x + u, z = k.z + v, near = around(x + (r() - 0.5) * 2.4, z + (r() - 0.5) * 2.4, k), q = zoneOf(x, z);
    let hex = base[near.mat === 'floor' ? 'main' : near.mat] || base.main;
    const t = r(); hex = t < 0.16 ? mix(hex, q.ground[2], 0.55) : t < 0.3 ? mix(hex, '#ffffff', 0.45) : t < 0.4 ? mix(hex, pick(r, [q.ground[0], q.ground[1], '#f0d0a0']), 0.5) : hex;
    list.push({ p: [x, y + 0.012 + r() * 0.006, z], w: 0.42 + r() * 0.3, h: 0.14 + r() * 0.08, c: jitter(r, hex, 0.02, 0.06, 0.04), yaw: Math.PI / 4 + (r() - 0.5) * 0.7 });
  }
  for (const k of kit.lv.cells.values()) if (k.x >= 36 && k.z >= 68) for (let z = k.z + 0.25; z < k.z + 1; z += 0.5) for (let x = k.x + 0.2; x < k.x + 1; x += 0.42)
    list.push({ p: [x + (r() - 0.5) * 0.1, k.h[0] + 0.024, z], w: 0.52, h: 0.07, c: jitter(r, '#8c6894', 0.03, 0.08, 0.05), yaw: (r() - 0.5) * 0.08 });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshPhysicalMaterial({ map: strokeTex, alphaTest: 0.35, roughness: 0.92, side: THREE.DoubleSide }), list.length);
  list.forEach((d, i) => { o.position.set(...d.p); o.quaternion.copy(flatQ(d.yaw)); o.scale.set(d.w, d.h, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(d.c)); });
  im.computeBoundingSphere(); im.receiveShadow = true; im.userData.fx = false; kit.group.add(im);
}

// 低い壁は影の色の縁石に色点を置き、高い壁は鉄の枠とガラスの筆あとにする
function rails(list, kit) {
  const g = new THREE.Group(), r = rng(43), solid = [], dab = [], M = new THREE.Matrix4(), c = new THREE.Color();
  const V3 = (a) => new THREE.Vector3(...a);
  for (const q of list) {
    const u = V3(q.u), v = V3(q.v), w = V3(q.w), mid = V3(q.c), tall = q.e[1] > 1, zone = zoneOf(q.c[0], q.c[2]);
    const at = (a, b, d = 0) => mid.clone().addScaledVector(u, a * q.e[0]).addScaledVector(v, b * q.e[1]).addScaledVector(w, d).toArray();
    if (!tall) {
      const pond = Math.hypot(q.c[0] - P.pond.x, q.c[2] - P.pond.z) < P.pond.r + 1;
      solid.push({ q, c: pond ? '#6468ac' : zone.trim });
      if (pond) for (let n = 0; n < 8; n++) dab.push({ p: at(r() * 2 - 1, 1.02 + r() * 0.1, (r() - 0.5) * 0.2), w: 0.4, h: 0.16, c: jitter(r, pick(r, ['#3c8080', '#64a478', '#4c58a0', '#8c6cc0'])), q: SCREEN });
      for (let n = 0; n < q.e[0] * 9; n++) { const s = r() < 0.5 ? 1 : -1; dab.push({ p: at(r() * 1.9 - 0.95, r() * 1.6 - 0.6, s * (q.e[2] + 0.015)), w: 0.32, h: 0.11, c: jitter(r, pick(r, [zone.ground[0], zone.deep, '#fbf0e4', zone.trim]), 0.03, 0.08, 0.06), a: (r() - 0.5) * 0.4 }); }
      continue;
    }
    for (let a = -1; a <= 1.001; a += 0.85 / q.e[0]) for (let b = -1; b <= 1; b += 0.2 / q.e[1]) dab.push({ p: at(a, b), w: 0.3, h: 0.09, c: jitter(r, '#3c6490'), a: Math.PI / 2 });
    for (const b of [-0.2, 1]) for (let a = -1; a <= 1; a += 0.22 / q.e[0]) dab.push({ p: at(a, b), w: 0.34, h: 0.1, c: jitter(r, '#3c6490') });
    for (let n = 0; n < q.e[0] * q.e[1] * 16; n++) dab.push({ p: at(r() * 2 - 1, r() * 2 - 1), w: 0.5, h: 0.1, c: jitter(r, pick(r, ['#d4e4ff', '#f8dce8', '#e4f8f0', '#fff0d0']), 0.02, 0.05, 0.04), a: 0.75 });
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), phys({ map: floorTex, roughness: 0.85 }), solid.length);
  solid.forEach(({ q, c: hex }, i) => { M.makeBasis(V3(q.u).multiplyScalar(q.e[0]), V3(q.v).multiplyScalar(q.e[1]), V3(q.w).multiplyScalar(q.e[2])).setPosition(V3(q.c)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(hex)); });
  im.castShadow = im.receiveShadow = true; im.computeBoundingSphere();
  g.add(im, dabs(dab)); return g;
}

// ───── 飾り
const clump = (list, r, x, y, z, rx, ry, rz, n, hues, w, h, a = 0, spread = 0.5) => {
  for (let i = 0; i < n; i++) {
    let px, py, pz; do { px = r() * 2 - 1; py = r() * 2 - 1; pz = r() * 2 - 1; } while (px * px + py * py + pz * pz > 1);
    const lit = clamp(0.5 + (px * -0.2 + py * 0.8 + pz * 0.3));
    list.push({ p: [x + px * rx, y + py * ry, z + pz * rz], w: w * (0.7 + r() * 0.6), h: h * (0.7 + r() * 0.6), c: jitter(r, hues[Math.min(hues.length - 1, Math.floor(lit * hues.length))], 0.03, 0.1, 0.05), a: a + (r() - 0.5) * spread });
  }
};

const HAY = [
  { body: ['#8c6ca8', '#c87c94', '#f0a88c', '#ffd4b0'], shadow: '#7c64b0' },
  { body: ['#a88c3c', '#d8b040', '#f4d458', '#fff2a8'], shadow: '#6c78c0' },
  { body: ['#5c3c78', '#a84858', '#e87840', '#ffc058'], shadow: '#4c48a0' },
  { body: ['#7c88c8', '#a8b4e8', '#dce4fc', '#ffffff'], shadow: '#7484d0' },
];
function haystacks(kit, list, flat) {
  const r = rng(47);
  P.hay.forEach(([x, z, floor], k) => {
    const q = HAY[k], y = Math.max(groundY(x, z), floor - 0.6), R = 1.55, side = 1.5, top = 1.7;
    const core = new THREE.Group(), m = once('hay' + k, () => new THREE.MeshBasicMaterial({ color: q.body[1] }));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.9, side, 16), m), cap = new THREE.Mesh(new THREE.ConeGeometry(R * 1.04, top * 0.92, 16), m);
    body.position.y = side / 2; cap.position.y = side + top * 0.46; core.add(body, cap); core.position.set(x, y, z); core.scale.setScalar(0.92); body.userData.fx = cap.userData.fx = true; kit.group.add(core);
    for (let n = 0; n < 700; n++) {
      const u = r(), a = r() * TAU, cone = u > 0.45, t = cone ? (u - 0.45) / 0.55 : u / 0.45;
      const rad = (cone ? R * 1.14 * (1 - t) : R * (0.92 + 0.1 * t)) + (r() - 0.5) * 0.12, py = cone ? side + t * top : t * side;
      const lit = clamp(0.45 + 0.45 * Math.cos(a - 1.9) + (cone ? 0.18 : -0.08) + (r() - 0.5) * 0.25);
      list.push({ p: [x + Math.cos(a) * rad, y + py, z + Math.sin(a) * rad], w: 0.46, h: 0.16, c: jitter(r, q.body[Math.min(3, Math.floor(lit * 4))]), a: cone ? Math.PI / 2 + Math.cos(a - 0.78) * 0.7 : Math.PI / 2 + (r() - 0.5) * 0.3 });
    }
    for (let n = 0; n < 90; n++) { const u = r(), a = r() * 0.9 - 0.45; flat.push({ p: [x - 0.4 - u * 3.2 + a * u, y + 0.08 + r() * 0.03, z + 0.6 + a * 2], w: 0.9, h: 0.28, c: jitter(r, q.shadow), q: flatQ(-0.35) }); }
  });
  // 雪の積みわらの上で眠る猫
  const [cx, cz, cf] = P.hay[3], cy = Math.max(groundY(cx, cz), cf - 0.6) + 3.25;
  clump(list, r, cx, cy, cz, 0.42, 0.22, 0.3, 70, ['#8c4c3c', '#d87838', '#f4a448'], 0.22, 0.12);
  clump(list, r, cx + 0.34, cy + 0.16, cz + 0.12, 0.18, 0.16, 0.16, 30, ['#b8582c', '#f0a048'], 0.16, 0.1);
  for (const s of [-0.1, 0.1]) list.push({ p: [cx + 0.36 + s, cy + 0.36, cz + 0.12], w: 0.16, h: 0.08, c: '#b8582c', a: Math.PI / 2 });
}

function tree(list, r, x, z, h, hues, wide = 0.55) {
  const y = groundY(x, z);
  for (let i = 0; i < 12; i++) list.push({ p: [x, y + i * h * 0.04, z], w: 0.45, h: 0.14, c: jitter(r, '#5c4c80'), a: Math.PI / 2 });
  clump(list, r, x, y + h * 0.62, z, wide, h * 0.42, wide, Math.round(h * wide * 90), hues, 0.34, 0.14, Math.PI / 2, 0.7);
}
function willow(list, r, x, z, h) {
  const y = groundY(x, z);
  for (let i = 0; i < 22; i++) list.push({ p: [x + Math.sin(i * 0.3) * 0.2, y + i * h / 24, z], w: 0.5, h: 0.2, c: jitter(r, '#4c4478'), a: Math.PI / 2 });
  for (let s = 0; s < 46; s++) {
    const a = r() * TAU, d = 0.3 + r() * 1.7, top = y + h - d * d * 0.28 + r() * 0.3, len = 1 + r() * h * 0.6, hue = pick(r, ['#3c6c80', '#4c8c68', '#78ac60', '#a8c870']);
    for (let i = 0; i < len * 4; i++) list.push({ p: [x + Math.cos(a) * d + Math.sin(i * 0.5 + s) * 0.05, top - i * 0.25, z + Math.sin(a) * d], w: 0.34, h: 0.1, c: jitter(r, hue), a: Math.PI / 2 + (r() - 0.5) * 0.35 });
  }
}

// 港の画面で、奥へ d・右へ w の位置
const port = (d, w) => [50 - d * 0.707 + w * 0.707, 70.5 - d * 0.707 - w * 0.707];
const dawn = new THREE.Group(); // 港だけの景色。離れると水に沈む
function harbor(kit, list, flat) {
  const r = rng(61);
  dawn.clear(); kit.group.add(dawn);
  // 朝日
  const [sx, sz] = port(13, 3.4), sun = [], halo = [];
  const disc = (out, n, rad, hues, w, h) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * rad; out.push({ p: [sx + Math.cos(a) * d * 0.707, 6.3 + Math.sin(a) * d, sz - Math.cos(a) * d * 0.707], w, h, c: jitter(r, pick(r, hues), 0.01, 0.04, 0.04), a: (r() - 0.5) * 0.3 }); } };
  disc(halo, 170, 3.8, ['#f4b4a0', '#f8c4a0', '#e8b4b8'], 0.9, 0.18);
  disc(sun, 620, 2.2, ['#ff5008', '#ff6c14', '#ff8424'], 0.7, 0.23);
  dawn.add(clear(halo), clear(sun, 1.25));
  // 水に揺れる橙の帯。朝日の下から玉のそばまで
  for (let layer = 0; layer < 3; layer++) {
    const glint = [];
    for (let i = 0; i < 520; i++) { const u = r(), wide = 4.6 - u * 2.4 + Math.sin(u * 40) * 0.9, [x, z] = port(12.5 - u * 16 + (r() - 0.5) * 0.4, 3.4 - u * 0.5 + (r() - 0.5) * wide); glint.push({ p: [x, Math.max(groundY(x, z), WATER) + 0.24 + layer * 0.006, z], w: 0.5 + r() * 1.2, h: 0.14 + r() * 0.09, c: jitter(r, pick(r, ['#ff6414', '#ff8428', '#ff9c3c', '#ffc478']), 0.015, 0.04, 0.04), q: SCREEN }); }
    const g = clear(glint, 1.2); dawn.add(g);
    kit.anim.push((t) => { const k = Math.sin(t * 1.6 + layer * 2.1) * 0.22; g.position.set(k, 0, -k); });
  }
  // 水平線の朝もや。桃色と淡い藤灰の横長の筆あと
  const dusk = [];
  for (let i = 0; i < 700; i++) { const w = (r() * 2 - 1) * 24, v = r() * r(), [x, z] = port(25 + r() * 2, w); dusk.push({ p: [x, WATER + 0.3 + v * 6.5, z], w: 1.3 + r() * 1.6, h: 0.16 + r() * 0.14, c: jitter(r, pick(r, v < 0.2 ? ['#b4bcd0', '#c8c4d4', '#e8c4b8'] : v < 0.55 ? ['#f4c0a4', '#f8d0b0', '#e4c4c8'] : ['#f8e0c4', '#e8d4d8']), 0.01, 0.03, 0.03), a: (r() - 0.5) * 0.1 }); }
  dawn.add(clear(dusk, 1.02));
  // 霧にとける帆柱・煙突・起重機。奥の層ほど淡い
  [[10.5, '#34507c', 1.25], [15, '#54729c', 1.45], [20, '#7890b4', 1.65]].forEach(([d, hue, k], layer) => {
    const out = [];
    const line = (w0, y0, w1, y1, thick) => { const n = Math.ceil(Math.hypot(w1 - w0, y1 - y0) / 0.18), ang = Math.atan2(y1 - y0, w1 - w0); for (let i = 0; i <= n; i++) { const w = w0 + (w1 - w0) * i / n, [x, z] = port(d, w); out.push({ p: [x, WATER + y0 + (y1 - y0) * i / n, z], w: 0.4, h: thick * 1.9, c: jitter(r, hue, 0.02, 0.04, 0.03), a: ang }); } };
    for (let w = -12 + layer * 1.3; w < 15; w += 3.1 + layer * 0.3) {
      if (w > 0.8 && w < 6 && layer < 2) continue;
      const kind = (Math.floor(w + 13) + layer) % 3, h = (1.9 + r() * 1.5) * k;
      if (kind === 0) { // 帆柱と船体
        line(w - 0.9, 0.25, w + 0.9, 0.25, 0.3); line(w, 0.3, w, h + 0.7, 0.09); line(w + 0.55, 0.3, w + 0.55, h, 0.08); line(w - 0.5, h * 0.8, w + 0.5, h * 0.8, 0.07); line(w, h + 0.7, w + 0.9, 0.4, 0.04); line(w, h + 0.7, w - 0.9, 0.4, 0.04);
      } else if (kind === 1) { // 煙突と煙
        for (const q of [0, 0.55]) { line(w + q, 0, w + q, h - q * 0.6, 0.2); }
        const [x, z] = port(d, w + 0.7); clump(out, r, x, WATER + h + 0.5, z, 1.1, 0.4, 0.5, 40, [hue, mix(hue, '#f0c8c0', 0.5)], 0.6, 0.18);
      } else { // 起重機
        line(w - 0.35, 0, w, h, 0.12); line(w + 0.35, 0, w, h, 0.12); line(w, h, w + 1.6, h + 0.7, 0.1); line(w, h + 0.5, w + 1.6, h + 0.7, 0.04); line(w, h, w, h + 0.5, 0.08); line(w + 1.6, h + 0.7, w + 1.6, h - 0.3, 0.035);
      }
      for (let i = 0; i < 24; i++) { const [x, z] = port(d - 0.4 - r() * 1.4, w + (r() - 0.5) * 1.4); flat.push({ p: [x, WATER + 0.05 + layer * 0.002, z], w: 0.7, h: 0.09, c: mix(hue, '#8ca4c4', 0.4), q: SCREEN }); }
    }
    dawn.add(clear(out));
  });
  // 濡れた板。朝日の側に橙と空色の照り返し
  for (let i = 0; i < 620; i++) { const x = 50.05 + r() * 4.9, z = 68.05 + r() * 4.9, lit = Math.exp(-(((x - z - (sx - sz)) / 2.8) ** 2)) ; flat.push({ p: [x, 4.03 + r() * 0.006, z], w: 0.38 + r() * 0.34, h: 0.065, c: jitter(r, r() < lit * 0.55 ? pick(r, ['#ff9438', '#ffb460', '#ffd4a0']) : pick(r, ['#6c7490', '#8c8498', '#a89ca8', '#5c6c88', '#c4ccd8']), 0.02, 0.05, 0.05), q: r() < lit * 0.55 ? SCREEN : flatQ(0) }); }
  // 樽、舫い杭と綱、横付けの小舟
  const wood = once('barrel', () => new THREE.MeshBasicMaterial({ color: '#6c4c48' }));
  for (const [x, z, y, k] of [[55.45, 68.7, 4, 1], [55.5, 69.6, 4, 0.85], [40.6, 67.4, 4, 0.9], [49.6, 67.5, 4, 0.9]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * k, 0.34 * k, 0.8 * k, 12), wood); m.position.set(x, y + 0.4 * k, z); m.userData.fx = true; kit.group.add(m);
    for (let i = 0; i < 110; i++) { const a = -0.9 + r() * 3.4, v = r(), R = (0.36 + 0.07 * Math.sin(v * Math.PI)) * k, hoop = Math.abs(v - 0.2) < 0.06 || Math.abs(v - 0.82) < 0.06; list.push({ p: [x + Math.cos(a) * R, y + v * 0.8 * k, z + Math.sin(a) * R], w: 0.24 * k, h: 0.08, c: jitter(r, hoop ? '#28345c' : pick(r, ['#a87048', '#c89060', '#7c5448']), 0.02, 0.05, 0.05), a: hoop ? 0 : Math.PI / 2 }); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; list.push({ p: [x + Math.cos(a) * 0.24 * k, y + 0.82 * k, z + Math.sin(a) * 0.24 * k], w: 0.14, h: 0.1, c: '#d8a878', q: flatQ(Math.PI / 2 - a) }); }
  }
  const post = (x, z) => { for (let i = 0; i < 16; i++) list.push({ p: [x, 3.4 + i * 0.075, z], w: 0.32, h: 0.1, c: jitter(r, '#3c3c5c'), a: Math.PI / 2 }); list.push({ p: [x, 4.62, z], w: 0.36, h: 0.18, c: '#e8c8a8' }); };
  const rope = (a, b, sag) => { for (let i = 0; i <= 26; i++) { const u = i / 26, p = a.map((v, j) => v + (b[j] - v) * u); p[1] -= Math.sin(u * Math.PI) * sag; list.push({ p, w: 0.2, h: 0.07, c: jitter(r, '#e0b880') }); } };
  for (const [x, z] of [[55.4, 73.4], [52.5, 73.5], [50.1, 73.5], [55.4, 67.6], [52.4, 67.5]]) post(x, z);
  rope([55.4, 4.5, 73.4], [52.5, 4.5, 73.5], 0.35); rope([52.5, 4.5, 73.5], [50.1, 4.5, 73.5], 0.35); rope([55.4, 4.5, 67.6], [52.4, 4.5, 67.5], 0.3); rope([50.1, 4.5, 73.5], [49.2, 3, 75], 0.3);
  for (const [cx, cz] of [[55.5, 71.4], [50.6, 67.45]]) for (let k = 0; k < 4; k++) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, R = 0.42 - k * 0.08; list.push({ p: [cx + Math.cos(a) * R, 4.05 + k * 0.04, cz + Math.sin(a) * R], w: 0.18, h: 0.08, c: jitter(r, k % 2 ? '#c89c68' : '#e8c890'), q: flatQ(Math.PI / 2 - a) }); }
  for (let i = 0; i < 200; i++) { const u = r() * 2 - 1, v = r(); list.push({ p: [49.6 + u * 1.5, WATER + 0.05 + v * 0.45 + Math.abs(u) ** 3 * 0.3, 75.2 - u * 0.5], w: 0.44, h: 0.13, c: jitter(r, v > 0.8 ? '#f0b890' : pick(r, ['#2c4478', '#3c5c84']), 0.02, 0.05, 0.04), a: u * 0.2 }); }
  // 霧の中の小舟と、立って漕ぐ人。手前ほど濃く、奥ほど霧の色
  for (const [x, z, k, hue] of [[58.5, 67, 1.2, '#243064'], [47.6, 64.6, 0.9, '#3c5484']]) {
    for (let i = 0; i < 150; i++) { const u = r() * 2 - 1, v = r(), bow = Math.abs(u) ** 3 * 0.3; list.push({ p: [x + u * 1.3 * k, WATER + 0.08 + (v * 0.42 * (1 - 0.3 * u * u) + bow) * k, z - u * 1.3 * k], w: 0.42 * k, h: 0.13 * k, c: jitter(r, v > 0.82 ? '#d8849c' : hue, 0.02, 0.05, 0.04), a: u * 0.25 }); }
    for (let i = 0; i < 46; i++) { const v = r(); list.push({ p: [x + 0.25 * k + (r() - 0.5) * 0.3 * (1 - v * 0.5), WATER + (0.55 + v * 0.95) * k, z - 0.25 * k], w: 0.24 * k, h: 0.09 * k, c: jitter(r, hue, 0.02, 0.05, 0.03), a: Math.PI / 2 }); }
    clump(list, r, x + 0.25 * k, WATER + 1.66 * k, z - 0.25 * k, 0.13 * k, 0.13 * k, 0.13 * k, 14, [hue], 0.2 * k, 0.1);
    for (let i = 0; i < 16; i++) list.push({ p: [x + (0.25 + i * 0.07) * k, WATER + (1.2 - i * 0.075) * k, z - (0.25 + i * 0.07) * k], w: 0.2, h: 0.06, c: hue, a: -0.75 });
    for (let i = 0; i < 46; i++) flat.push({ p: [x + 0.4 + r() * 1.8, WATER + 0.06, z + 0.4 + r() * 1.8], w: 0.8, h: 0.1, c: jitter(r, hue, 0.02, 0.05, 0.08), q: SCREEN });
  }
  // 朝焼けを映す水
  for (let i = 0; i < 520; i++) { const x = 38 + r() * 24, z = 56 + r() * 22; flat.push({ p: [x, WATER + 0.07, z], w: 0.9, h: 0.1, c: jitter(r, pick(r, ['#f0b8a0', '#d8a8c8', '#8cc0c0', '#a8a0d8']), 0.02, 0.06, 0.05), q: SCREEN }); }
}

// 駅の画面で、奥へ d・右へ w の位置
const hall = (d, w, y) => [34 - d * 0.707 + w * 0.707, y, 70 - d * 0.707 - w * 0.707];
let roofing = [];
function station(kit, list) {
  const r = rng(71);
  // 正面を向いた大屋根。鉄の切妻が手前から奥へ三つ重なる
  const bone = [], pane = [], beam = [];
  const EAVE = 5.2, APEX = 9.3, HALF = 10.4, roof = (w) => APEX - (APEX - EAVE) * Math.abs(w) / HALF;
  const strut = (a, b, thick, hue = '#1c3c64') => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = v.length(), n = Math.ceil(d / 0.2); v.applyQuaternion(FACE.clone().invert()); const ang = Math.atan2(v.y, v.x); for (let i = 0; i <= n; i++) bone.push({ p: [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, a[2] + (b[2] - a[2]) * i / n], w: 0.36, h: thick, c: jitter(r, hue, 0.02, 0.05, 0.04), a: ang }); };
  const column = (d, w, top, thick) => {
    strut(hall(d, w, 2.7), hall(d, w, top), thick);
    strut(hall(d, w - 0.09, 2.7), hall(d, w - 0.09, top), 0.05, '#6c9cc4');
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { const u = i / 8, v = (i + 1) / 8, q = (k) => hall(d, w + side * 1.3 * k, top - 1.3 * (1 - Math.sin(k * Math.PI / 2))); strut(q(u), q(v), 0.07); }
  };
  for (const [d, thick] of [[12, 0.36], [15.5, 0.27], [19, 0.2]]) {
    for (const k of [-1, 1]) { strut(hall(d, k * HALF, EAVE), hall(d, 0, APEX), thick * 1.7); strut(hall(d, k * HALF, EAVE - 0.05), hall(d, k * 1.2, EAVE - 0.05), thick * 0.45); }
    for (let w = -9.6; w <= 9.6; w += 1.6) strut(hall(d, w, EAVE), hall(d, w, roof(w)), thick * 0.4);
    for (const k of [1, -1]) strut(hall(d, k * HALF, EAVE - 0.3), hall(d, 0, APEX - 0.55), thick * 0.45, '#4c84b4');
    for (const v of [0.34, 0.67]) { const y = EAVE + (APEX - EAVE) * v, w = HALF * (1 - v); strut(hall(d, -w, y), hall(d, w, y), thick * 0.25); }
    for (const w of [-HALF, -5.6, 5.6, HALF]) column(d, w, Math.abs(w) < HALF ? EAVE - 0.1 : EAVE, Math.abs(w) < HALF ? thick * 0.8 : thick * 1.2);
  }
  // 手前は両脇の柱だけ
  for (const d of [-1.5, 3.5]) for (const w of [-HALF, HALF]) { column(d, w, EAVE, 0.24); strut(hall(d, w, EAVE), hall(12, w, EAVE), 0.12); strut(hall(d, w, EAVE), hall(d, w * 0.62, roof(w * 0.62)), 0.13); }
  for (const w of [-HALF, -6.9, -3.4, 0, 3.4, 6.9, HALF]) strut(hall(12, w, roof(w)), hall(19, w, roof(w)), w ? 0.08 : 0.14);
  // 屋根のガラスと、奥の明るい妻面
  for (let n = 0; n < 1900; n++) { const w = (r() * 2 - 1) * HALF, d = 12.1 + r() * 6.9, cell = Math.floor(w / 1.6 + 20) + Math.floor((d - 12) / 1.75); if (cell % 3 === 0) continue; pane.push({ p: hall(d, w, roof(w) + 0.03), w: 0.6, h: 0.11, c: jitter(r, pick(r, cell % 2 ? ['#e4f4fc', '#ffffff', '#fff0cc'] : ['#88c0e4', '#b4dcf0']), 0.02, 0.05, 0.04), a: (w < 0 ? 0.5 : -0.5) }); }
  for (let n = 0; n < 2100; n++) { const w = (r() * 2 - 1) * HALF, y = 4.3 + r() * (roof(w) - 4.3); pane.push({ p: hall(19.4, w, y), w: 0.75, h: 0.18, c: jitter(r, pick(r, y > 7.2 ? ['#fff4d8', '#ffffff', '#d4ecfc'] : y > 5.6 ? ['#b4d8f0', '#94c0e4', '#f8e4d0'] : ['#7ca4cc', '#98b8d8', '#c4ccdc']), 0.02, 0.05, 0.04), a: 0.75 + (r() - 0.5) * 0.3 }); }
  // 妻のガラス。軒より上の三角を、枠ごとに色を変えて埋める
  const glass = [];
  for (let n = 0; n < 3400; n++) { const w = (r() * 2 - 1) * HALF, v = r(), y = EAVE + 0.15 + v * (roof(w) - EAVE - 0.15), cell = Math.floor((w + HALF) / 1.2) + (v > 0.5 ? 1 : 0); glass.push({ p: hall(12.15, w, y), w: 0.66, h: 0.2, c: jitter(r, pick(r, cell % 3 === 0 ? ['#fff0bc', '#fffbe4', '#ffdca8'] : cell % 3 === 1 ? ['#f4fbff', '#b4dcfc', '#8cc4f0'] : ['#6cacdc', '#94c8ec']), 0.015, 0.04, 0.04), a: 0.8 + (r() - 0.5) * 0.3 }); }
  // 屋根から斜めに差す光
  for (const [d, w] of [[12.5, -6], [13, 1.5], [12.5, 6]]) for (let i = 0; i < 90; i++) { const u = r(), side = (r() - 0.5) * (0.6 + u * 1.2); beam.push({ p: hall(d - u * 2, w + u * 2.2 + side, roof(w) - u * (roof(w) - 4)), w: 0.6, h: 0.04, c: jitter(r, pick(r, ['#fff4c8', '#fffaec'])), a: -1 }); }
  roofing = [clear(glass, 1.04), clear(pane, 1.08), clear(bone), clear(beam, 1.2)];
  for (const m of roofing) { m.material = m.material.clone(); m.material.transparent = true; m.material.alphaTest = 0.06; m.material.depthWrite = false; kit.group.add(m); }
  // 時計
  { const face = [], at = hall(12, 4.4, 5.9); for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.6; face.push({ p: hall(12, 4.4 + Math.cos(a) * d, 5.9 + Math.sin(a) * d), w: 0.24, h: 0.11, c: d > 0.46 ? '#24386c' : jitter(r, '#fff0c8') }); }
    for (let i = 0; i < 6; i++) { face.push({ p: [at[0] + 0.1, at[1] + i * 0.07, at[2] + 0.1], w: 0.1, h: 0.08, c: '#24305c' }, { p: [at[0] + 0.1 + i * 0.05, at[1], at[2] + 0.1 - i * 0.05], w: 0.1, h: 0.08, c: '#24305c' }); }
    strut(hall(12, 4.4, 6.5), hall(12, 4.4, roof(4.4)), 0.07); kit.group.add(clear(face, 1.1)); }
  const ly = 4.2, loco = new THREE.Group(), body = [];
  { const [x, , z] = hall(6.6, -2.3, ly); loco.position.set(x, ly, z); } loco.scale.setScalar(2); loco.rotation.y = -0.12; kit.group.add(loco);
  const ahead = [Math.cos(0.12), Math.sin(0.12)];
  for (const dz of [-0.72, 0.72]) for (let d = -8; d < 5.6; d += 0.5) { const x = loco.position.x + d * ahead[0] - dz * ahead[1], z = loco.position.z + d * ahead[1] + dz * ahead[0]; list.push({ p: [x, Math.max(groundY(x, z), 3.4) + 0.12, z], w: 0.62, h: 0.13, c: '#1c2c54', q: flatQ(-0.12) }); }
  for (let d = -7; d < 5.6; d += 0.7) for (let k = -1; k <= 1; k += 0.25) { const x = loco.position.x + d * ahead[0] - k * ahead[1], z = loco.position.z + d * ahead[1] + k * ahead[0]; list.push({ p: [x, Math.max(groundY(x, z), 3.4) + 0.08, z], w: 0.3, h: 0.12, c: jitter(r, '#8c6c60'), q: flatQ(1.45) }); }
  // 胴は暗い青の塊に、上から当たる桃色の光の筆あとを重ねる
  const black = once('iron', () => new THREE.MeshBasicMaterial({ color: '#2a2a5c' }));
  const part = (geo, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, black); o.position.set(x, y, z); o.rotation.z = rz; o.userData.fx = true; loco.add(o); };
  part(new THREE.CylinderGeometry(0.55, 0.55, 2.4, 18), 0.4, 0.62, 0, Math.PI / 2); part(new THREE.BoxGeometry(1.1, 1.55, 1.3), -1.3, 0.85, 0); part(new THREE.CylinderGeometry(0.24, 0.15, 0.85, 12), 1.25, 1.45, 0);
  part(new THREE.BoxGeometry(1.3, 0.14, 1.5), -1.3, 1.68, 0); part(new THREE.BoxGeometry(3.5, 0.18, 1.15), -0.1, 0.08, 0);
  for (let i = 0; i < 520; i++) { const x = -0.8 + r() * 2.4, a = r() * Math.PI, up = Math.sin(a); body.push({ p: [x, 0.62 + up * 0.57, Math.cos(a) * 0.57], w: 0.34, h: 0.1, c: jitter(r, pick(r, up > 0.85 ? ['#f4c0c8', '#c8a8e8', '#fff0d8'] : up > 0.5 ? ['#6c64b0', '#8c70b0', '#44589c'] : ['#28285c', '#34407c']), 0.02, 0.06, 0.04), q: flatQ(0) }); }
  for (const x of [-0.7, 0.3, 1.25, 1.58]) for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI; body.push({ p: [x, 0.62 + Math.sin(a) * 0.6, Math.cos(a) * 0.6], w: 0.18, h: 0.09, c: '#f0b060' }); }
  for (const x of [-1.6, -1.05]) for (let i = 0; i < 24; i++) body.push({ p: [x + r() * 0.3, 0.95 + r() * 0.45, 0.68], w: 0.22, h: 0.09, c: jitter(r, pick(r, ['#ffc060', '#ff8848', '#fff0b0'])), q: new THREE.Quaternion() });
  for (let i = 0; i < 140; i++) body.push({ p: [-1.9 + r() * 1.2, 0.2 + r() * 1.4, 0.66], w: 0.3, h: 0.09, c: jitter(r, pick(r, ['#2c3470', '#48508c', '#6c5c98']), 0.02, 0.05, 0.04), a: Math.PI / 2, q: new THREE.Quaternion() });
  for (const [x, R] of [[-1.3, 0.42], [-0.3, 0.4], [0.65, 0.4], [1.5, 0.26]]) for (const dz of [-0.66, 0.66]) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; body.push({ p: [x + Math.cos(a) * R, R - 0.12 + Math.sin(a) * R, dz], w: 0.2, h: 0.09, c: i % 5 ? '#e05848' : '#ffb060', a: a + Math.PI / 2, q: new THREE.Quaternion() }); }
  // 運転室の屋根と面、煙突にも筆あと
  for (let i = 0; i < 90; i++) body.push({ p: [-1.95 + r() * 1.3, 1.765, (r() - 0.5) * 1.45], w: 0.34, h: 0.11, c: jitter(r, pick(r, ['#c8a8e8', '#f4c0c8', '#6c64b0']), 0.02, 0.06, 0.04), q: flatQ(0) });
  for (let i = 0; i < 70; i++) body.push({ p: [-0.73, 0.2 + r() * 1.4, (r() - 0.5) * 1.3], w: 0.3, h: 0.09, c: jitter(r, pick(r, ['#48508c', '#7c64a0', '#a080a8']), 0.02, 0.05, 0.04), a: Math.PI / 2, q: flatQ(0).clone().set(0, Math.SQRT1_2, 0, Math.SQRT1_2) });
  clump(body, r, 1.25, 1.85, 0, 0.26, 0.1, 0.26, 26, ['#f0b060', '#6c64b0'], 0.22, 0.1);
  // 煙室の扉。青の濃淡の輪
  { const q = flatQ(0).clone().set(0, Math.SQRT1_2, 0, Math.SQRT1_2); for (let i = 0; i < 150; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.54; body.push({ p: [1.62, 0.62 + Math.sin(a) * d, Math.cos(a) * d], w: 0.2, h: 0.08, c: jitter(r, d > 0.45 ? '#8ca8d8' : pick(r, ['#34487c', '#4c5c94', '#6c6498']), 0.02, 0.05, 0.04), a: a + Math.PI / 2, q }); } }
  // 前照灯と赤い排障器
  clump(body, r, 1.7, 0.95, 0, 0.14, 0.16, 0.16, 24, ['#fff6c0', '#ffd060'], 0.22, 0.11);
  clump(body, r, 1.95, 0.18, 0, 0.22, 0.2, 0.5, 46, ['#c83c30', '#ff6840'], 0.28, 0.13);
  for (const d of body) if (d.q && d.q.w === 1) d.q = d.q.clone();
  const bm = dabs(body, 1.1); loco.add(bm);
  // 立ちのぼる蒸気
  const puff = (x, y, z, rise, n, spread, size) => {
    for (let k = 0; k < n; k++) {
      const l = []; clump(l, r, 0, 0, 0, 0.6, 0.45, 0.6, 30, ['#7ca8d0', '#b4d4ec', '#e8f4fc', '#ffffff', k % 3 ? '#ffffff' : '#fff0d0'], 0.4, 0.2, 0, 2);
      const m = dabs(l); kit.group.add(m);
      kit.anim.push((t) => { const u = (t * 0.14 + k / n) % 1; m.position.set(x + Math.sin(k * 5 + t * 0.4) * spread * u, y + u * rise, z + Math.cos(k * 3) * spread * u); m.scale.setScalar(size * (0.4 + u * 0.9) * Math.min(1, (1 - u) * 3.5)); });
    }
  };
  const chimney = loco.localToWorld(new THREE.Vector3(1.25, 2.1, 0));
  puff(chimney.x, chimney.y, chimney.z, 3.4, 16, 1.4, 1.8);
  for (const k of [-1, 1]) puff(loco.position.x + 3 * ahead[0] - k * 2 * ahead[1], ly - 0.4, loco.position.z + 3 * ahead[1] + k * 2 * ahead[0], 1.7, 7, 0.9, 1.35);
  const s = P.steam;
  // 玉が乗る蒸気の柱は、縁に沿って立てて玉を隠さない
  for (const [x, z] of [[s.x + 0.2, s.z + 0.3], [s.x + s.w - 0.3, s.z + 0.3], [s.x + 0.2, s.z + 3], [s.x + s.w - 0.3, s.z + 3]]) puff(x, 4, z, 4.4, 6, 0.3, 0.62);
  const ring = []; for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 0.5 + r() * 2.2; ring.push({ p: [s.x + 3 + Math.cos(a) * d, 4.01, s.z + 2 + Math.sin(a) * d * 0.7], w: 0.5, h: 0.14, c: pick(r, ['#ffffff', '#f4e4f0', '#e0e4fc']), q: flatQ(-a) }); }
  kit.group.add(dabs(ring, 1.1));
}

function fields(kit, list, flat) {
  const r = rng(83);
  haystacks(kit, list, flat);
  // 地平のポプラ並木
  for (let i = 0; i < 13; i++) { const x = 6 + i * 2.2 + r() * 0.4, z = 45 + i * 0.5; if (x < 18.5) continue; tree(list, r, x, z, 4 + r(), ['#4c5898', '#4c847c', '#78a870', '#c8cc80'], 0.5); }
  // 刈り跡の筋
  for (let n = 0; n < 500; n++) { const x = 8 + r() * 24, z = 61.5 + r() * 7, y = groundY(x, z); if (y < WATER + 0.05) continue; flat.push({ p: [x, y + 0.08, z], w: 0.7, h: 0.12, c: jitter(r, pick(r, zoneOf(x, z).ground), 0.05, 0.2, 0.2), q: flatQ(0.2) }); }
  // 画架。描きかけの小さな絵には赤い玉がいる
  const ex = 24.5, ez = 54.2, ey = Math.max(groundY(ex, ez), 6);
  for (const d of [-0.3, 0.3]) for (let i = 0; i < 9; i++) list.push({ p: [ex + d * (1 - i / 14), ey + i * 0.18, ez - d * (1 - i / 14)], w: 0.3, h: 0.08, c: '#6c4830', a: Math.PI / 2 - d * 0.5 });
  for (let i = 0; i < 60; i++) { const u = r() - 0.5, v = r(); list.push({ p: [ex + u * 0.6 + 0.05, ey + 0.9 + v * 0.65, ez - u * 0.6 + 0.05], w: 0.24, h: 0.09, c: jitter(r, v > 0.55 ? '#f8c8b8' : '#d8b048') }); }
  list.push({ p: [ex + 0.22, ey + 1.12, ez + 0.16], w: 0.2, h: 0.18, c: '#e8401c' });
}

function poppies(kit, list) {
  const r = rng(97);
  const at = (x, z) => {
    const y = groundY(x, z); if (y < WATER + 0.1) return;
    for (let i = 0; i < 3; i++) list.push({ p: [x + (r() - 0.5) * 0.2, y + 0.1 + r() * 0.14, z], w: 0.3, h: 0.07, c: jitter(r, '#3c7458'), a: Math.PI / 2 + (r() - 0.5) * 0.8 });
    if (r() < 0.65) for (let i = 0; i < 3; i++) list.push({ p: [x + (r() - 0.5) * 0.16, y + 0.34 + r() * 0.08, z + (r() - 0.5) * 0.16], w: 0.2, h: 0.13, c: jitter(r, pick(r, ['#e83c2c', '#ff6038', '#c82c50']), 0.01, 0.05, 0.05), a: (r() - 0.5) });
  };
  for (let n = 0; n < 900; n++) { const x = 1 + r() * 26, z = 38 + r() * 18; if (x > 8.4 && x < 17.6 && z > 44.4) continue; at(x, z); }
  // 丘の上の道の脇にも咲く
  for (let n = 0; n < 90; n++) { const x = 9 + r() * 8, z = 45 + r() * 5; if (Math.abs(x - 13) < 1.8) continue; for (let i = 0; i < 2; i++) list.push({ p: [x + (r() - 0.5) * 0.2, 7.52 + r() * 0.1, z], w: 0.2, h: 0.12, c: jitter(r, '#ec4430'), a: r() - 0.5 }); }
  // 丘に立つ、日傘をさした人 (顔は描かない)。逆光で手前は青い影、ふちが明るい
  { const x = 8, z = 39.6, base = Math.max(groundY(x, z) + 0.3, 7), k = 1.75;
    for (let i = 0; i < 700; i++) { const v = r(), a = r() * TAU, d = Math.sqrt(r()) * (2.6 - v * 2); list.push({ p: [x + Math.cos(a) * d, WATER + v * (base - WATER), z + Math.sin(a) * d], w: 0.65, h: 0.15, c: jitter(r, pick(r, v > 0.8 ? ['#b4d458', '#d8e470'] : ['#3c7c58', '#5ca450', '#2c6464']), 0.03, 0.08, 0.05), a: Math.PI / 2 + (r() - 0.5) * 0.7 }); }
    const body = [], wind = [], at = (u, y, out = 0) => [x + (u * 0.707 + out * 0.707) * k, base + y * k, z + (-u * 0.707 + out * 0.707) * k];
    // u は画面の右、y は上。裾は風で右へ流れる
    for (let i = 0; i < 520; i++) { const v = r(), half = 0.5 - 0.37 * Math.min(1, v * 1.5), q = r() * 2 - 1, u = q * half + (1 - v) * (1 - v) * 0.22, rim = q < -0.62 || v > 0.9; body.push({ p: at(u, v * 1.35, (1 - q * q) * 0.12), w: 0.36, h: 0.11, c: jitter(r, rim ? pick(r, ['#ffffff', '#fff4cc']) : pick(r, q > 0.2 ? ['#54649c', '#6c7cb4'] : ['#8c9ccc', '#b4c4e8']), 0.01, 0.04, 0.03), a: Math.PI / 2 - q * 0.3 }); }
    for (let i = 0; i < 80; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.17; body.push({ p: at(Math.cos(a) * d, 1.55 + Math.sin(a) * d * 1.2, 0.1), w: 0.22, h: 0.11, c: jitter(r, Math.cos(a) < -0.5 ? '#f8d4a8' : pick(r, ['#8c5c6c', '#6c4c64'])), a: r() }); }
    for (let i = 0; i < 60; i++) { const q = r() * 2 - 1; body.push({ p: at(q * 0.34, 1.76 + (1 - q * q) * 0.12 * r(), 0.14), w: 0.34, h: 0.1, c: jitter(r, q < -0.4 ? '#ffe49c' : '#a87840'), a: -q * 0.4 }); }
    for (let i = 0; i <= 22; i++) body.push({ p: at(0.12 - i / 22 * 0.42, 0.95 + i / 22 * 1.5, 0.16), w: 0.22, h: 0.07, c: '#384070', a: Math.PI / 2 + 0.28 });
    for (let i = 0; i < 420; i++) { const q = r() * 2 - 1, v = r(), arc = 1 - q * q; body.push({ p: at(-0.36 + q * 1.02, 2.12 + v * arc * 0.62 - q * 0.12, 0.2), w: 0.4, h: 0.13, c: jitter(r, v > 0.82 ? '#f4ffc8' : Math.floor((q + 1) * 4) % 2 ? '#2c7474' : '#58a878', 0.02, 0.05, 0.04), a: -q * 0.75 }); }
    for (let i = 0; i < 17; i++) body.push({ p: at(-1.36 + i * 0.125, 2.05 - (-1 + i / 8) * 0.12 - (i % 2) * 0.05, 0.22), w: 0.24, h: 0.1, c: '#d8f4c0' });
    const fig = dabs(body, 1.1); fig.material = once('figure', () => { const m = dabMat(1.1).clone(); m.fog = false; return m; }); kit.group.add(fig);
    // 風になびく首の布
    for (let i = 0; i < 90; i++) { const u = i / 90, l = []; l.push({ p: [0, (r() - 0.5) * 0.3 * (1 - u * 0.6), 0], w: 0.5, h: 0.14, c: jitter(r, pick(r, ['#ff6448', '#ff9470', '#ffd4b8']), 0.01, 0.04, 0.04) }); const m = clear(l, 1.15); kit.group.add(m); wind.push([m, u]); }
    kit.anim.push((t) => { for (const [m, u] of wind) m.position.set(...at(0.08 + u * 1.7, 1.38 + Math.sin(u * 9 - t * 4) * 0.2 * u + u * 0.22, 0.3)); });
  }
  // 雲。丘で目線が下がると、遠くの空に浮かぶ
  { const cloud = [];
    for (const [d, w, y, k] of [[21, -8, 9.5, 1.2], [24, 3, 11.5, 1.6], [19, 12, 9, 1], [28, 14, 13, 1.4], [30, -12, 13, 1.5]]) { const x = 13 - d * 0.707 + w * 0.707, z = 46 - d * 0.707 - w * 0.707; for (const [dx, dy, s] of [[0, 0, 1], [-1.8, -0.4, 0.7], [1.9, -0.3, 0.75], [0.5, 0.8, 0.6]]) clump(cloud, r, x + dx * 0.707 * k, y + dy * k, z - dx * 0.707 * k, 1.8 * s * k, 0.9 * s * k, 1.8 * s * k, Math.round(110 * s), ['#a8c0ec', '#e4ecfc', '#ffffff', '#fffaf0'], 0.9, 0.26); }
    kit.group.add(clear(cloud, 1.1)); }
  for (const [x, z] of [[4, 48], [22, 42], [1, 33], [25, 47]]) tree(list, r, x, z, 3 + r() * 1.5, ['#345c78', '#3c8464', '#70a850', '#c8d870'], 1);
}

function garden(kit, list, flat) {
  const r = rng(113);
  for (const [x, z, h] of [[6, 30, 7.5], [6.5, 21, 7], [21, 24, 6], [4, 16, 6.5]]) willow(list, r, x, z, h);
  // 橋の奥の側の藤棚
  const b = P.bridge;
  for (const k of [0, 4]) for (let i = 0; i < 16; i++) list.push({ p: [b[k][0] - 1.7, b[k][1] - 0.4 + i * 0.18, b[k][2]], w: 0.34, h: 0.11, c: jitter(r, '#2c6464'), a: Math.PI / 2 });
  for (let i = 0; i <= 60; i++) { const z = b[0][2] + (b[4][2] - b[0][2]) * i / 60, y = 7 + Math.sin(i / 60 * Math.PI) * 0.8; list.push({ p: [11.3, y, z], w: 0.42, h: 0.14, c: '#2c6464' }); const n = 3 + Math.floor(r() * 9); for (let j = 0; j < n; j++) list.push({ p: [11.25 + (r() - 0.5) * 0.3, y - 0.12 - j * 0.13, z + (r() - 0.5) * 0.2], w: 0.2 * (1 - j / 14), h: 0.11, c: jitter(r, pick(r, ['#8c6cd0', '#b494e8', '#dcc4f8']), 0.03, 0.1, 0.05), a: Math.PI / 2 }); }
  // 太鼓橋の緑の欄干。手前は玉を隠さないよう低くする
  for (const [side, high] of [[-1.62, 1.35], [1.62, 0.62]]) {
    const pt = (i) => { const k = Math.min(3, Math.floor(i)), f = i - k; return [b[k][0] + side, b[k][1] + (b[k + 1][1] - b[k][1]) * f, b[k][2] + (b[k + 1][2] - b[k][2]) * f]; };
    for (let i = 0; i <= 4.001; i += 1 / 18) {
      const [x, y, z] = pt(i), lift = Math.sin(i / 4 * Math.PI) * 0.18;
      for (const [h, w, hue] of [[high + lift, 0.2, '#1c6454'], [(high + lift) * 0.5, 0.1, '#2c8068']]) list.push({ p: [x, y + h, z], w: 0.46, h: w, c: jitter(r, hue), q: flatQ(Math.PI / 2) });
      list.push({ p: [x, y + high + lift + 0.1, z], w: 0.4, h: 0.1, c: jitter(r, '#8cd0a8'), q: flatQ(Math.PI / 2) });
    }
    for (let i = 0; i <= 4; i += 0.5) { const [x, y, z] = pt(i), h = high + Math.sin(i / 4 * Math.PI) * 0.18; for (let k = -0.5; k < h; k += 0.14) list.push({ p: [x, y + k, z], w: 0.3, h: 0.14, c: jitter(r, '#1c6050'), a: Math.PI / 2 }); }
  }
  // 紙の舟
  for (const [dx, dy, a] of [[0, 0, 0], [-0.12, 0.16, 0.9], [0.12, 0.16, -0.9], [0, 0.06, 0]]) list.push({ p: [15.6 + dx, WATER + 0.16 + dy, 25.5 - dx], w: 0.55, h: 0.14, c: '#fffaf0', a });
  // 浮き葉と蕾
  for (let n = 0; n < 260; n++) {
    const x = 1 + r() * 25, z = 2 + r() * 29, y = groundY(x, z); if (y > WATER + 0.1) continue;
    const s = 0.4 + r() * 0.7, hue = pick(r, ['#5ca474', '#80b868', '#3c8484', '#a8c470']);
    for (let i = 0; i < 4; i++) flat.push({ p: [x + (r() - 0.5) * s * 0.5, y + 0.11 + r() * 0.02, z + (r() - 0.5) * s * 0.5], w: s, h: s * 0.34, c: jitter(r, hue), q: SCREEN });
    if (r() < 0.25) clump(list, r, x, y + 0.24, z, 0.16, 0.08, 0.16, 8, ['#e88cb0', '#f8c4d4', '#fff4f0'], 0.2, 0.09, 1.2, 1.6);
  }
  for (let n = 0; n < 420; n++) { const x = r() < 0.5 ? 1 + r() * 7 : 18 + r() * 8, z = 8 + r() * 30, y = groundY(x, z); for (let i = 0; i < 3; i++) list.push({ p: [x + i * 0.08, y + 0.2 + r() * 0.3, z], w: 0.4 + r() * 0.4, h: 0.08, c: jitter(r, pick(r, ['#3c6c84', '#5c9460', '#90b060'])), a: Math.PI / 2 + (r() - 0.5) * 0.5 }); }
  // 帽子をかぶった蛙
  const fx = 15.2, fz = 15.6, fy = 4.62;
  clump(list, r, fx, fy, fz, 0.3, 0.2, 0.26, 50, ['#3c7c3c', '#68ac40', '#b4d860'], 0.2, 0.11);
  for (const s of [-0.12, 0.12]) { list.push({ p: [fx + s + 0.12, fy + 0.24, fz - s + 0.12], w: 0.13, h: 0.12, c: '#fff8d0' }, { p: [fx + s + 0.14, fy + 0.24, fz - s + 0.14], w: 0.06, h: 0.06, c: '#202040' }); }
  for (let i = 0; i < 10; i++) list.push({ p: [fx + (r() - 0.5) * 0.12, fy + 0.42 + (i > 3 ? 0.1 : 0), fz + (r() - 0.5) * 0.12], w: i > 3 ? 0.24 : 0.5, h: 0.1, c: i === 9 ? '#e8482c' : '#38386c' });
  for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.8; flat.push({ p: [fx + Math.cos(a) * d, 4.45, fz + Math.sin(a) * d], w: 0.55, h: 0.2, c: jitter(r, '#7cb464'), q: SCREEN }); }
}

// 最後の丸い部屋。奥の半分を、水面の続きのような大きな壁画が囲む
function room(kit, list, flat) {
  const r = rng(127), q = P.pond, R = 9.6, far = Math.PI * 1.25;
  const wall = [];
  const at = (a, y, out = 0) => [q.x + Math.cos(a) * (R + out), y, q.z + Math.sin(a) * (R + out)];
  const faceIn = (a) => new THREE.Quaternion().setFromAxisAngle(Y, -a - Math.PI / 2);
  for (let n = 0; n < 5200; n++) {
    const a = far + (r() - 0.5) * 3.9, h = r(), y = WATER + h * 6.2;
    const k = vnoise(a * 4.2, y * 0.8), base = h < 0.35 ? mix('#4c64a8', '#5c9498', clamp(0.5 + k)) : h < 0.72 ? mix('#8c94d4', '#c8a4d4', clamp(0.5 + k)) : mix('#f4c0c8', '#fce4c4', clamp(0.5 + k));
    wall.push({ p: at(a, y, r() * 0.25), w: 0.75 + r() * 0.5, h: 0.2 + r() * 0.12, c: jitter(r, base, 0.04, 0.1, 0.08), q: faceIn(a), a: (r() - 0.5) * 0.18 });
  }
  // しだれ柳の縦の筆と、蓮の塊
  for (let s = 0; s < 34; s++) {
    const a = far + (r() - 0.5) * 3.7, top = 6 + r() * 2.8, len = 2 + r() * 3.6, hue = pick(r, ['#34587c', '#3c7c68', '#689c5c', '#4c4c94']);
    for (let i = 0; i < len * 5; i++) wall.push({ p: at(a + Math.sin(i * 0.4 + s) * 0.012, top - i * 0.2, -0.15), w: 0.34, h: 0.1, c: jitter(r, hue), q: faceIn(a), a: Math.PI / 2 + (r() - 0.5) * 0.4 });
  }
  for (let s = 0; s < 40; s++) {
    const a = far + (r() - 0.5) * 3.6, y = WATER + 0.4 + r() * 2.4, wide = 0.05 + r() * 0.08;
    for (let i = 0; i < 16; i++) wall.push({ p: at(a + (r() - 0.5) * wide * 2, y + (r() - 0.5) * 0.18, -0.25), w: 0.6, h: 0.16, c: jitter(r, pick(r, ['#5ca484', '#84b870', '#3c8890'])), q: faceIn(a) });
    for (let i = 0; i < 5; i++) wall.push({ p: at(a + (r() - 0.5) * wide, y + 0.12 + r() * 0.12, -0.3), w: 0.24, h: 0.14, c: jitter(r, pick(r, ['#fff0e8', '#f4a0c0', '#ffe088'])), q: faceIn(a), a: (r() - 0.5) * 2 });
  }
  kit.group.add(dabs(wall));
  // 映る雲と浮き葉。水面の下から上まで切れ目なく続ける
  const gx = P.goal.x + P.goal.w / 2, gz = P.goal.z + P.goal.d / 2;
  for (let n = 0; n < 1100; n++) {
    const a = r() * TAU, d = Math.sqrt(r()) * (q.r + 2.8), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, k = vnoise(x * 0.55 + 2, z * 0.55);
    if (Math.hypot(x - gx, z - gz) < 1.3) continue;
    const inside = d < q.r - 0.2;
    flat.push({ p: [x, (inside ? q.y + 0.012 : q.y - 0.14) + r() * 0.008, z], w: 0.6 + r() * 0.7, h: 0.13 + r() * 0.08, c: jitter(r, k > 0.25 ? '#fbe4ec' : k < -0.35 ? '#5878ac' : mix('#a8b8f0', '#d4b4e4', r())), q: SCREEN });
  }
  for (let n = 0; n < 34; n++) {
    const a = r() * TAU, d = 2.4 + r() * (q.r - 3), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d;
    if (Math.hypot(x - gx, z - gz) < 1.9) continue;
    for (let i = 0; i < 9; i++) flat.push({ p: [x + (r() - 0.5) * 0.45, q.y + 0.024 + r() * 0.01, z + (r() - 0.5) * 0.45], w: 0.72, h: 0.24, c: jitter(r, pick(r, ['#64a880', '#8cbc74', '#48888c'])), q: SCREEN });
    if (r() < 0.55) clump(list, r, x, q.y + 0.13, z, 0.18, 0.08, 0.18, 12, ['#e890b4', '#fcc8d8', '#fff8f4'], 0.22, 0.1, 1.2, 1.8);
  }
}

function build(kit) {
  roadCells = [...kit.lv.cells.values()].filter((c) => !(c.x >= 41 && c.z >= 66)).map((c) => ({ x: c.x, z: c.z, h: Math.min(...c.h) }));
  ground(kit); edges(kit); floorDabs(kit);
  const list = [], flat = [];
  harbor(kit, list, flat); station(kit, list); fields(kit, list, flat); poppies(kit, list); garden(kit, list, flat); room(kit, list, flat);
  // 駅の下と港の桟橋の杭
  const r = rng(131);
  for (const c of kit.lv.cells.values()) if ((c.x + 2 * c.z) % 5 === 0) for (const w of kit.lv.walls) if (w.cell === c && w.open) for (let y = c.h[0] - 0.55, g = groundY(w.a[0], w.a[2]); y > g; y -= 0.28) list.push({ p: [w.a[0], y, w.a[2]], w: 0.45, h: 0.16, c: jitter(r, zoneOf(w.a[0], w.a[2]).deep), a: Math.PI / 2 });
  kit.group.add(dabs(list), dabs(flat));
}

// ───── 動くもの
const paintBox = (w, h, d, color) => shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), once('box' + color, () => phys({ map: floorTex, color, roughness: 0.85 }))));
function mover(m, kit) {
  const o = new THREE.Group(), r = rng(137);
  if (m.type === 'disc') {
    const top = shade(new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r * 0.9, 0.3, 48), once('turn', () => phys({ map: floorTex, color: '#6488b4', roughness: 0.85 })))); top.position.y = -0.15; o.add(top);
    const l = [];
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; l.push({ p: [Math.cos(a) * (m.r - 0.12), 0.015, Math.sin(a) * (m.r - 0.12)], w: 0.34, h: 0.16, c: i % 6 < 3 ? '#ffd890' : '#38386c', q: flatQ(Math.PI / 2 - a) }); }
    for (let i = 0; i < 620; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (m.r - 0.3); l.push({ p: [Math.cos(a) * d, 0.006 + r() * 0.004, Math.sin(a) * d], w: 0.42, h: 0.14, c: jitter(r, pick(r, d < m.r * 0.5 ? ['#c8a8d8', '#f0c4b8', '#e8d8f0'] : ['#7c74bc', '#9c8cc8', '#5c64a8', '#d8a0b0']), 0.02, 0.07, 0.05), q: flatQ(Math.PI / 2 - a) }); }
    for (let x = -m.r + 0.3; x < m.r - 0.2; x += 0.3) for (const z of [-0.5, 0.5]) l.push({ p: [x, 0.02, z], w: 0.42, h: 0.12, c: jitter(r, '#3c3c74'), q: flatQ(0) });
    o.add(dabs(l)); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return o;
  }
  if (m.type === 'tray') {
    const boat = m.skin === 'boat';
    const floor = paintBox(m.hw * 2, m.th, m.hd * 2, boat ? '#c8904c' : '#e8c890'); floor.position.y = -m.th / 2; o.add(floor);
    const walls = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
    const rims = Object.entries(walls).map(([k, [sx, sz]]) => { const g = paintBox(sx ? 0.1 : m.hw * 2, 0.22, sx ? m.hd * 2 : 0.1, boat ? '#3c5c9c' : '#c86048'); g.position.set(sx * (m.hw - 0.05), 0.11, sz * (m.hd - 0.05)); o.add(g); return [k, g]; });
    const l = [];
    if (boat) {
      for (let i = 0; i < 150; i++) { const u = r() * 2 - 1, v = r(), sx = r() < 0.5 ? -1 : 1; l.push({ p: [u * (m.hw + 0.35), -0.1 - v * 0.34, sx * (m.hd + 0.05) * (1 - 0.35 * u * u)], w: 0.45, h: 0.14, c: jitter(r, v < 0.3 ? '#fff0d8' : pick(r, ['#2c3c80', '#384c94'])) }); }
      for (let i = 0; i < 16; i++) l.push({ p: [-0.2, 0.1 + i * 0.17, -m.hd - 0.05], w: 0.3, h: 0.08, c: '#5c4434', a: Math.PI / 2 });
      for (let i = 0; i < 90; i++) { const v = r(), u = r() * (1 - v); l.push({ p: [-0.12 + u * 1.2, 0.8 + v * 2, -m.hd - 0.1], w: 0.38, h: 0.15, c: jitter(r, pick(r, ['#f8d8b8', '#fff0d8', '#f0b8a0'])), a: 0.9 }); }
      o.add(dabs(l));
    } else {
      // 傘は奥へ傾けて、玉を隠さない
      const top = [-1.4, 3.1, -1.4];
      for (let i = 0; i < 24; i++) { const u = i / 23; l.push({ p: [-0.85 + (top[0] + 0.85) * u, u * top[1], -0.85 + (top[2] + 0.85) * u], w: 0.3, h: 0.08, c: '#8c5c48', a: Math.PI / 2 }); }
      for (let i = 0; i < 900; i++) { const a = r() * TAU, d = Math.sqrt(r()), seg = Math.floor(a / TAU * 8) % 2; l.push({ p: [top[0] + Math.cos(a) * d * 2.2, top[1] + 0.85 * (1 - d * d), top[2] + Math.sin(a) * d * 2.2], w: 0.38, h: 0.15, c: jitter(r, seg ? '#fff4ec' : d > 0.85 ? '#c85078' : '#f08c90', 0.02, 0.05, 0.05), a: Math.atan2(-Math.sin(a) - 0.3, Math.cos(a)) }); }
      for (let i = 0; i < 130; i++) { const a = r() * TAU, d = 0.95 + r() * 0.2; l.push({ p: [Math.cos(a) * d, -0.2 - r() * 0.25, Math.sin(a) * d], w: 0.4, h: 0.12, c: jitter(r, pick(r, ['#b08858', '#d8b478', '#8c6c94'])), a: (r() - 0.5) * 0.4 }); }
      // 縁の房と、籠の編み目
      for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; l.push({ p: [top[0] + Math.cos(a) * 2.22, top[1] - 0.14 - (i % 2) * 0.1, top[2] + Math.sin(a) * 2.22], w: 0.22, h: 0.11, c: i % 4 < 2 ? '#fff4ec' : '#c85078', a: Math.PI / 2 }); }
      for (let x = -m.hw + 0.12, i = 0; x < m.hw; x += 0.22, i++) for (let z = -m.hd + 0.12, j = 0; z < m.hd; z += 0.22, j++) l.push({ p: [x, 0.008 + r() * 0.004, z], w: 0.27, h: 0.11, c: jitter(r, (i + j) % 2 ? '#f4d49c' : '#c89468', 0.02, 0.06, 0.05), q: flatQ((i + j) % 2 ? 0 : Math.PI / 2) });
      o.add(dabs(l));
    }
    kit.anim.push((t) => { o.position.set(m.px, m.py + 0.01 * Math.sin(t * 2.2), m.pz); for (const [k, g] of rims) g.visible = !m.open.includes(k); });
    return o;
  }
  if (m.skin === 'hay') {
    const l = [];
    for (let i = 0; i < 190; i++) { const a = r() * TAU, v = r(), d = m.r * (1.02 - 0.7 * Math.max(0, v - 0.45) / 0.55); l.push({ p: [Math.cos(a) * d, v * m.tall, Math.sin(a) * d], w: 0.28, h: 0.1, c: jitter(r, pick(r, v > 0.6 ? ['#ffe48c', '#f4c458'] : ['#c88c40', '#e0a848', '#9c6c60'])), a: Math.PI / 2 + (r() - 0.5) * 0.5 }); }
    o.add(dabs(l)); kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
    return o;
  }
  return null;
}

// 通過点は睡蓮の蕾。通ると開く
function check(c, i, kit) {
  const g = new THREE.Group(), r = rng(139 + i), x = c.x + 0.45, z = c.z + 0.45;
  const bud = [], open = [];
  for (let k = 0; k < 24; k++) { const a = r() * TAU, d = r() * 0.32; bud.push({ p: [Math.cos(a) * d, 0.03 + r() * 0.01, Math.sin(a) * d], w: 0.34, h: 0.14, c: jitter(r, '#4c9474'), q: SCREEN }); }
  for (let k = 0; k < 10; k++) bud.push({ p: [(r() - 0.5) * 0.12, 0.18 + r() * 0.18, (r() - 0.5) * 0.12], w: 0.3, h: 0.11, c: jitter(r, '#c870a0'), a: Math.PI / 2 });
  for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, d = 0.16 + (k % 2) * 0.16; open.push({ p: [Math.cos(a) * d, 0.34 + (k % 2 ? 0 : 0.16), Math.sin(a) * d], w: 0.36, h: 0.14, c: jitter(r, k % 2 ? '#f8a4c4' : '#fff4f4', 0.02, 0.05, 0.04), a: Math.PI / 2 - Math.cos(a - 0.78) }); }
  open.push({ p: [0, 0.5, 0], w: 0.3, h: 0.22, c: '#ffe060' });
  const a = dabs(bud), b = dabs(open, 1.2); g.add(a, b); g.position.set(x, c.h, z);
  kit.anim.push((t, w) => { const on = w.checkIndex >= i; b.visible = on; b.position.y = on ? 0.03 * Math.sin(t * 2.5) : 0; });
  return g;
}

// ゴールは水に映った月
function goal(G, kit) {
  const g = new THREE.Group(), r = rng(149), cx = G.x + G.w / 2, cz = G.z + G.d / 2, disc = [], ring = [];
  const halo = [];
  for (let n = 0; n < 420; n++) { const a = r() * TAU, d = 0.9 + Math.sqrt(r()) * 1.4; halo.push({ p: [cx + Math.cos(a) * d, G.h + 0.03 + r() * 0.004, cz + Math.sin(a) * d], w: 0.7, h: 0.17, c: jitter(r, d < 2 ? '#30408c' : '#5058a4', 0.03, 0.08, 0.05), q: SCREEN }); }
  g.add(dabs(halo));
  for (let n = 0; n < 260; n++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.05; disc.push({ p: [cx + Math.cos(a) * d, G.h + 0.035 + r() * 0.006, cz + Math.sin(a) * d], w: 0.55, h: 0.13, c: jitter(r, pick(r, ['#fff6c8', '#ffe89c', '#fffce8']), 0.01, 0.05, 0.04), q: SCREEN }); }
  for (let n = 0; n < 70; n++) { const a = n / 70 * TAU, d = 1.4 + r() * 0.25; ring.push({ p: [Math.cos(a) * d, 0.045, Math.sin(a) * d], w: 0.45, h: 0.11, c: jitter(r, pick(r, ['#ffd870', '#ffc0a0']), 0.02, 0.05, 0.05), q: flatQ(Math.PI / 2 - a) }); }
  const d = dabs(disc, 1.5), o = dabs(ring, 1.5); o.position.set(cx, G.h, cz); g.add(d, o);
  // 映りの元の月
  const moon = [];
  for (let n = 0; n < 320; n++) { const a = r() * TAU, k = 1.15 + Math.sqrt(r()) * 0.7; moon.push({ p: [Math.cos(a) * k * 0.72 - 0.1, Math.sin(a) * k, -Math.cos(a) * k * 0.72 - 0.1], w: 0.5, h: 0.14, c: jitter(r, k < 1.45 ? '#34448c' : '#5c64ac', 0.02, 0.05, 0.05), a: a + Math.PI / 2 }); }
  for (let n = 0; n < 220; n++) { const a = r() * TAU, k = Math.sqrt(r()) * 1.05; moon.push({ p: [Math.cos(a) * k * 0.72, Math.sin(a) * k, -Math.cos(a) * k * 0.72], w: 0.36, h: 0.13, c: jitter(r, pick(r, ['#fff4c0', '#ffe490', '#fffcf0']), 0.01, 0.05, 0.04), a: (r() - 0.5) * 0.4 }); }
  const mm = dabs(moon, 1.5); mm.position.set(cx - 3.3, G.h + 2.4, cz - 3.3); g.add(mm);
  kit.anim.push((t, w) => { o.rotation.y = t * 0.25; const k = 1 + 0.04 * Math.sin(t * 2); o.scale.set(k, 1, k); d.position.set(Math.sin(t * 2.1) * 0.03, 0, -Math.sin(t * 2.1) * 0.03); });
  return g;
}

function sky(g, W, H, r) {
  const back = g.createLinearGradient(0, 0, 0, H); back.addColorStop(0, '#68a4e4'); back.addColorStop(0.3, '#b4d4f4'); back.addColorStop(0.65, '#f4d4c4'); back.addColorStop(1, '#fbe4c0'); g.fillStyle = back; g.fillRect(0, 0, W, H); g.lineCap = 'round';
  for (let i = 0; i < 1400; i++) { const x = r() * W, y = r() * H; g.strokeStyle = ['#ffffff', '#f8dcd0', '#a8d0f4', '#fff0cc', '#d4ecfc'][Math.floor(r() * 5)]; g.globalAlpha = 0.3 + r() * 0.4; g.lineWidth = W * (0.006 + r() * 0.008); g.beginPath(); g.moveTo(x, y); g.lineTo(x + W * (0.02 + r() * 0.03), y + (r() - 0.5) * H * 0.02); g.stroke(); }
  g.globalAlpha = 1;
}

const mood = (() => {
  const a = new THREE.Color(), b = new THREE.Color();
  const blend = (w, key, out) => { out.setRGB(0, 0, 0); ZONES.forEach((q, i) => { b.set(q[key]); out.r += b.r * w[i]; out.g += b.g * w[i]; out.b += b.b * w[i]; }); };
  return (t, world, env) => {
    const p = env.ball.position, w = weigh(p.x, p.z), sum = (k) => ZONES.reduce((s, q, i) => s + q[k] * w[i], 0);
    blend(w, 'haze', a); env.haze.color.copy(a); env.haze.near = sum('near'); env.haze.far = sum('far');
    blend(w, 'sun', env.sun.color); env.sun.intensity = sum('power');
    // ひなげしの丘では目線を下げて、空を見せる
    const soft = (e0, e1, v) => { const u = clamp((v - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
    const hill = p.x < 22 ? soft(56, 49, p.z) * soft(33, 39, p.z) : 0, port = 0.88 * soft(33, 40, p.x) * soft(60, 66, p.z), station = 0.97 * soft(27, 31, p.x) * soft(44, 37, p.x) * soft(58, 67, p.z);
    const low = Math.max(hill, port, station), far = env.camera.position.length();
    env.camera.position.set(1, 0.98 - 0.54 * low, 1).setLength(far); env.camera.lookAt(0, 2.8 * low, 0);
    roofing.forEach((m, i) => { m.material.opacity = (0.3 + 0.7 * soft(60, 68, p.z)) * (i ? 1 : 0.94); });
    dawn.position.y = -14 * (1 - soft(34, 39, p.x) * soft(62, 68, p.z));
    blend(w, 'fill', env.fill.color); env.fill.groundColor.set(p.z < 18 && p.x < 20 ? '#8c78b8' : '#8c98a4'); env.fill.intensity = 0.9;
  };
})();

export default {
  ground: -1, dust: [0.06, 0.07, '#fff4e0'],
  floor: {
    main: ['#c4bcc4', '#c4bcc4'], cloth: ['#c8dce8', '#c8dce8'], straw: ['#fcc4ac', '#fcc4ac'], lawn: ['#f0dc78', '#f0dc78'], table: ['#f0a878', '#f0a878'],
    snow: ['#f4f6ff', '#f4f6ff'], petal: ['#b4d478', '#b4d478'],
  },
  rail: { color: '#f4dcc8', roughness: 0.8, map: floorTex },
  trim: null, skirt: 0.5, thick: 0.18,
  mat: floorMat, side: sideMat, paint,
  rails, mover, check, goal, sky, build, mood,
  post: {
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 p = v / px, q = vec2(p.x + p.y * 0.35, p.y * 2.4) / 7.0;
        vec2 d = vec2(n(q) - 0.5, n(q + 17.3) - 0.5);
        vec3 c = texture2D(tDiffuse, v + d * px * 4.0).rgb;
        c *= 1.0 + (n(q * 1.7 + 5.0) - 0.5) * 0.09;
        gl_FragColor = vec4(c, 1.0);
      }`,
  },
};
