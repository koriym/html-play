// 「気球の谷」の見た目。青い夜明け前の奇岩の谷から、桃色の空をのぼって金色の朝へ。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -15;
const P = window.KatamukiKikyu;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const S = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mats = {};
const std = (key, o) => (mats[key] ||= phys(o));
const POST = {
  uniforms: { night: { value: 1 }, gold: { value: 0 } },
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float night,gold;
    void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.3,.59,.11));
    float warm=smoothstep(.12,.45,c.r-c.b);c=mix(c,mix(vec3(l),c,.8)*vec3(.74,.93,1.26),night*.8*(1.-warm));
    c=mix(c,c*vec3(1.03,1.06,.93)+vec3(.04,.032,.004)*v.y,gold);
    c*=1.-.18*smoothstep(.45,.95,distance(v,vec2(.5,.52)));gl_FragColor=vec4(c,1.);}`,
};

// 夜明けの進み。0 が夜、0.5 が桃色、1 が朝
const day = { p: 0, t: 0, wt: 0 };
const dawnTarget = (w) => {
  if (w.done) return 1;
  const c = w.checkIndex, m = w.movers.find((q) => q.sides);
  if (c >= 8) return 0.9;
  if (c >= 7) return 0.82;
  if (c >= 6) return 0.72;
  if (m && m.s > 0.02) return 0.34 + m.s * 0.32;
  return [0, 0.02, 0.05, 0.1, 0.18, 0.28, 0.34][c + 1] || 0;
};
const tone = (a, b, c, p) => (p < 0.5 ? lin(a).lerp(lin(b), S(0.05, 0.5, p)) : lin(b).lerp(lin(c), S(0.5, 1, p)));

const put = (g, p, rot, s) => {
  const o = new THREE.Object3D(); o.position.set(...p); if (rot) o.rotation.set(...rot); if (s) o.scale.set(...s); o.updateMatrix(); return g.applyMatrix4(o.matrix);
};
const paint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n;
};
const vmat = () => std('vcol', { vertexColors: true, roughness: 0.75 });
const joined = (list, m = vmat()) => shade(new THREE.Mesh(mergeGeometries(list), m));
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const orb = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const inst = (geo, mat, spots, cast = false) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3] || 0, 0); const k = s[4] || [1, 1, 1]; o.scale.set(...k); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (s[5]) m.setColorAt(i, c.set(s[5]));
  });
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; return m;
};
const fx = (o) => { o.userData.fx = true; return o; };
const glowMat = (key, color, k) => (mats[key] ||= new THREE.MeshBasicMaterial({ color: lin(color).multiplyScalar(k) }));
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ── 床の材料。1 枚が 4×4 マス ──
const dots = (g, s, r, base, cols, n, max = 4) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.2 + r() * 0.4; const w = 1 + r() * max; g.fillRect(r() * s, r() * s, w, w); }
  g.globalAlpha = 1;
};
const DRAW = {
  cobble: (g, s) => {
    const r = rng(5); dots(g, s, r, '#7c5a48', ['#5d4032', '#a07c66'], 3000);
    const n = 8, c = s / n, pts = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pts.push([i * c + (i % n ? (r() - 0.5) * c * 0.55 : 0) + (j % 2 && i % n ? c * 0.3 : 0), j * c + (j % n ? (r() - 0.5) * c * 0.45 : 0)]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = [pts[j * (n + 1) + i], pts[j * (n + 1) + i + 1], pts[(j + 1) * (n + 1) + i + 1], pts[(j + 1) * (n + 1) + i]];
      const cx = q.reduce((a, v) => a + v[0], 0) / 4, cy = q.reduce((a, v) => a + v[1], 0) / 4;
      g.fillStyle = ['#e8c8a8', '#d6ac8c', '#f0d6b8', '#c4987c', '#e0bca0'][Math.floor(r() * 5)];
      g.beginPath(); q.forEach(([x, y], k) => { const X = x + (cx - x) * 0.09, Y = y + (cy - y) * 0.09; k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,240,220,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(q[3][0] + 10, q[3][1] - 12); g.lineTo(q[0][0] + 10, q[0][1] + 10); g.lineTo(q[1][0] - 12, q[1][1] + 10); g.stroke();
      for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(100,66,50,.3)'; g.fillRect(cx + (r() - 0.5) * c * 0.6, cy + (r() - 0.5) * c * 0.6, 4, 4); }
    }
  },
  earth: (g, s) => {
    const r = rng(9); dots(g, s, r, '#d9a878', ['#f0c896', '#a9764f', '#c48f62'], 9000, 6);
    g.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s; g.strokeStyle = i % 2 ? 'rgba(110,66,36,.35)' : 'rgba(255,226,186,.45)'; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y - 12, x + 44 + r() * 20, y + 2); g.stroke(); }
    for (let k = 0; k < 3; k++) { const x = 200 + r() * 600, y = 200 + r() * 600; for (let i = 3; i > 0; i--) { g.strokeStyle = 'rgba(120,75,40,.35)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, i * 22, 0, TAU); g.stroke(); } }
  },
  // 歩く面は、地層の線を入れず、踏み固めた砂とくぼみと小石
  tuffTop: (g, s) => {
    const r = rng(23); dots(g, s, r, '#d9ae90', ['#f0d4b4', '#a87860', '#c8907a'], 9000, 6);
    for (let i = 0; i < 34; i++) { const x = r() * s, y = r() * s, w = 40 + r() * 110; const k = g.createRadialGradient(x, y, 0, x, y, w), col = ['158,96,74', '248,224,196', '196,132,104'][i % 3]; k.addColorStop(0, `rgba(${col},.6)`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(x - w, y - w, w * 2, w * 2); }
    for (let i = 0; i < 9; i++) { let x = r() * s, y = r() * s, a = r() * TAU; g.strokeStyle = 'rgba(112,68,56,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { a += (r() - 0.5) * 1.8; x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 170; i++) { const x = r() * s, y = r() * s, w = 3 + r() * 9; g.fillStyle = 'rgba(110,70,58,.45)'; g.beginPath(); g.ellipse(x + 3, y + 4, w, w * 0.7, 0, 0, TAU); g.fill(); g.fillStyle = i % 4 ? '#e6c4a6' : '#b98c74'; g.beginPath(); g.ellipse(x, y, w, w * 0.7, 0, 0, TAU); g.fill(); }
  },
  tuff: (g, s) => {
    const r = rng(17); dots(g, s, r, '#dbb294', ['#f2d6b8', '#a87860', '#c8907a'], 9000, 6);
    for (let i = 0; i < 26; i++) {
      const y0 = r() * s, a = r() * 40; g.strokeStyle = i % 3 ? 'rgba(160,92,76,.5)' : 'rgba(255,236,212,.65)'; g.lineWidth = 3 + r() * 14; g.beginPath();
      for (let x = 0; x <= s; x += 32) { const y = y0 + Math.sin(x / s * TAU * 2 + i) * a; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 16; i++) { let x = r() * s, y = r() * s; g.strokeStyle = 'rgba(112,68,56,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += 14 + r() * 36; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 110; i++) { const x = r() * s, y = r() * s, w = 3 + r() * 8; g.fillStyle = 'rgba(128,82,66,.5)'; g.beginPath(); g.ellipse(x, y, w, w * 0.7, r() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,222,.6)'; g.fillRect(x - w, y + w * 0.5, w * 2, 3); }
  },
  plank: (g, s) => {
    const r = rng(29); dots(g, s, r, '#b98556', ['#8c5c36', '#d8a874'], 2500);
    const n = 10, c = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,220,170' : '90,50,25'},${0.08 + r() * 0.16})`; g.fillRect(0, i * c, s, c);
      g.fillStyle = '#4a2c1a'; g.fillRect(0, i * c, s, 8); g.fillStyle = 'rgba(255,230,190,.55)'; g.fillRect(0, i * c + 8, s, 5);
      for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(90,52,28,.4)'; g.lineWidth = 2; g.beginPath(); const y = i * c + 20 + r() * (c - 30), x = r() * s; g.moveTo(x, y); g.bezierCurveTo(x + 80, y + 8, x + 160, y - 8, x + 260, y); g.stroke(); }
      for (const x of [40, s - 40]) { g.fillStyle = '#3a2416'; g.beginPath(); g.arc(x, i * c + c / 2, 7, 0, TAU); g.fill(); }
    }
  },
  // 気球の布。はぎ合わせと縫い目
  quilt: (g, s) => {
    const r = rng(41), cols = ['#e2584a', '#f7e2bd', '#2f8f96', '#f2a53c', '#f7e2bd', '#b4487c'];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 256, y = j * 256;
      g.fillStyle = cols[(i + j * 2) % 6]; g.fillRect(x, y, 256, 256);
      g.fillStyle = cols[(i + j * 2 + 3) % 6]; g.beginPath();
      if ((i + j) % 2) { g.moveTo(x, y); g.lineTo(x + 256, y); g.lineTo(x, y + 256); } else { g.moveTo(x + 256, y); g.lineTo(x + 256, y + 256); g.lineTo(x, y); }
      g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
      g.setLineDash([14, 12]); g.strokeStyle = 'rgba(255,255,240,.85)'; g.lineWidth = 4; g.strokeRect(x + 14, y + 14, 228, 228); g.setLineDash([]);
      g.strokeStyle = 'rgba(80,30,30,.45)'; g.lineWidth = 6; g.strokeRect(x, y, 256, 256);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.13)' : 'rgba(70,20,30,.11)'; g.fillRect(r() * s, r() * s, 2, 6); }
  },
  fabric: (g, s) => {
    const r = rng(43); g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 14000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,70,80,.10)' : 'rgba(255,255,255,.5)'; g.fillRect(r() * s, r() * s, i % 2 ? 7 : 2, i % 2 ? 2 : 7); }
    g.strokeStyle = 'rgba(100,45,45,.35)'; g.lineWidth = 3; g.setLineDash([10, 9]);
    for (let y = 64; y < s; y += 170) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
    g.setLineDash([]);
  },
};
// 織物。菱と鉤の段を重ねる
const kilim = (seed, pal) => (g, s) => {
  const r = rng(seed), u = 32; g.fillStyle = pal[0]; g.fillRect(0, 0, s, s);
  const diamond = (cx, cy, n, c) => { g.fillStyle = c; for (let k = -n; k <= n; k++) { const w = (n - Math.abs(k)) * 2 + 1; g.fillRect(cx - w * u / 4, cy + k * u / 2, w * u / 2, u / 2); } };
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const cx = i * 512 + 256, cy = j * 512 + 256;
    [12, 10, 8, 6, 4, 2].forEach((n, k) => diamond(cx, cy, n, pal[1 + (k + i + j) % (pal.length - 1)]));
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { diamond(cx + a * 224, cy + b * 224, 3, pal[2]); diamond(cx + a * 224, cy + b * 224, 1, pal[1]); }
  }
  for (const y of [0, 512]) { g.fillStyle = pal[1]; g.fillRect(0, y - 24, s, 48); g.fillStyle = pal[3]; for (let x = 0; x < s; x += 48) { g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + 24, y - 20); g.lineTo(x + 48, y + 20); g.fill(); } }
  for (let i = 0; i < 16000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.12)' : 'rgba(40,10,20,.14)'; g.fillRect(r() * s, r() * s, 2, 8); }
};
const HOME = kilim(3, ['#8e2f2a', '#e8d2a8', '#c2572f', '#26406a', '#d89a3c']);
const BAZAAR = kilim(8, ['#a3243b', '#f3dfae', '#1f6f7a', '#e6822e', '#5b2a68', '#2e4a8c']);
const map = (key, draw) => (mats['t' + key] ||= canvasTex(1024, draw));
const FLOOR = {
  parlor: ['home', HOME, 0.95], station: ['cobble', DRAW.cobble, 0.82], slide: ['cobble', DRAW.cobble, 0.82], court: ['earth', DRAW.earth, 0.9],
  fair: ['tuffTop', DRAW.tuffTop, 0.85], tower: ['tuffTop', DRAW.tuffTop, 0.85], table: ['plank', DRAW.plank, 0.7], leaf: ['plank', DRAW.plank, 0.7],
  sweets: ['quilt', DRAW.quilt, 0.6], cloth: ['bazaar', BAZAAR, 0.92], envelope: ['fabric', DRAW.fabric, 0.55], main: ['tuffTop', DRAW.tuffTop, 0.85],
};
const floorMat = (name) => {
  const [key, draw, rough] = FLOOR[name] || FLOOR.main;
  const warm = name === 'court' ? { emissive: lin('#8a3606'), emissiveIntensity: 0.42, emissiveMap: map(key, draw) } : {};
  return std('f' + name, { ...warm, map: map(key, draw), bumpMap: map(key, draw), bumpScale: 1.6, vertexColors: true, roughness: rough, side: THREE.DoubleSide });
};

// ── 岩 ──
const grain = () => map('grain', (g, s) => { const r = rng(61); dots(g, s, r, '#888888', ['#ffffff', '#222222'], 26000, 9); });
const rockMat = () => std('rock', { vertexColors: true, roughness: 0.96, bumpMap: grain(), bumpScale: 3 });
const BANDS = ['#eccfae', '#d79c86', '#f2ddc0', '#c98a68', '#e6bc98', '#d9a98e', '#f0d5b6'];
const bandColor = (y, a) => {
  const v = (y + 40 + Math.sin(a * 3) * 0.16 + Math.sin(a * 7 + y) * 0.07) * 1.15, i = Math.floor(v);
  return lin(BANDS[i % BANDS.length]).lerp(lin(BANDS[(i + 1) % BANDS.length]), S(0.78, 1, v - i));
};
// 輪を重ねて岩にする。rings は [高さ, 半径の倍率, 角の丸さ, でこぼこ]
function rock(cx, cz, hw, hd, rings, seed, n = 40, tint, step = 0.55) {
  const pos = [], col = [], uv = [], idx = [], dense = [];
  for (let k = 0; k < rings.length - 1; k++) {
    const a = rings[k], b = rings[k + 1], m = Math.max(1, Math.ceil((a[0] - b[0]) / step));
    for (let j = 0; j < m; j++) dense.push(a.map((v, i) => v + (b[i] - v) * j / m));
  }
  dense.push(rings[rings.length - 1]);
  dense.forEach(([y, sc, round, rough], k) => {
    for (let i = 0; i <= n; i++) {
      const a = (i % n) / n * TAU, c = Math.cos(a), s = Math.sin(a);
      const rr = 1 / Math.max(Math.abs(c) / hw, Math.abs(s) / hd), re = 1.12 / Math.hypot(c / hw, s / hd);
      const bump = Math.sin(a * 5 + seed + y * 0.9) * 0.5 + Math.sin(a * 11 + seed * 2 - y * 1.7) * 0.3 + hash((i % n) + seed * 7, k) - 0.5;
      const r = (rr + (re - rr) * round) * sc * (1 + rough * bump);
      pos.push(cx + c * r, y + (k && k < dense.length - 1 ? (hash(k, (i % n) + seed) - 0.5) * rough * 0.7 : 0), cz + s * r);
      const q = tint ? lin(tint) : bandColor(y, a + seed); q.multiplyScalar(0.9 + hash(seed + (i % n), k * 3) * 0.18); col.push(q.r, q.g, q.b); uv.push(i / n * 6, y / 4);
    }
  });
  for (let k = 0; k < dense.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * (n + 1) + i, b = a + n + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// 道を載せる岩柱。上は道の形、下は丸くくびれて谷底で広がる
const pillarUnder = (x0, z0, x1, z1, y, seed, neck = 0.62, rough = 0.09) => {
  const t = y - 0.12;
  return rock((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, [
    [t, 1.0, 0, 0], [t - 0.25, 1.07, 0.05, 0.03], [t - 1.0, 1.03, 0.15, rough], [t - 1.9, 0.86, 0.45, rough], [t - 3.2, neck + 0.08, 0.8, rough], [t - 7, neck, 1, rough * 1.3], [GROUND + 3, neck + 0.14, 1, rough * 1.5], [GROUND - 0.5, neck + 0.55, 1, rough * 2],
  ], seed);
};
// 妖精の煙突。高さ 1、太さ 1
function chimneyGeo(seed, capColor, n = 14, step = 0.55) {
  const body = rock(0, 0, 1, 1, [[1, 0.16, 1, 0.1], [0.86, 0.36, 1, 0.08], [0.82, 0.3, 1, 0.04], [0.6, 0.5, 1, 0.07], [0.3, 0.72, 1, 0.1], [0.08, 0.95, 1, 0.14], [0, 1.25, 1, 0.16]].map(([y, a, b, c]) => [y * 6, a, b, c]), seed, n, undefined, step);
  body.scale(1, 1 / 6, 1);
  const cap = rock(0, 0, 1, 1, [[6.95, 0.03, 1, 0], [6.6, 0.3, 1, 0.1], [6.1, 0.52, 1, 0.1], [5.85, 0.46, 1, 0.08], [5.82, 0.2, 1, 0]], seed + 3, n, capColor, step);
  cap.scale(1, 1 / 6, 1);
  return mergeGeometries([body, cap]);
}
// アーチ形の板(窓・戸口・鳩の穴)
const arch = (w, h) => {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0);
  return new THREE.ShapeGeometry(s, 8);
};

// ── 気球 ──
const SILK = [['#e2484a', '#f9e4bb'], ['#2e8f9c', '#f4b340'], ['#8a4aa8', '#f59a7a'], ['#f08a2c', '#3a5aa0'], ['#d8466e', '#f7d35a']];
const PROFILE = [[0.2, -1.32], [0.5, -1.02], [0.82, -0.56], [1.0, 0.04], [0.97, 0.48], [0.76, 0.84], [0.42, 1.06], [0.001, 1.14]].map(([x, y]) => new THREE.Vector2(x, y));
function envelope([a, b], style, seg = 16, keepUv = false) {
  const g = new THREE.LatheGeometry(PROFILE, seg).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const gore = Math.floor((Math.atan2(x, z) / TAU + 1) * seg + 1e-3), band = Math.floor((y + 1.32) * 3.2);
    let k = [gore % 2, (band === 3 || band === 4) ? 1 : 0, (gore + band) % 2, Math.floor(gore / 2) % 2, y > 0.3 ? gore % 2 : 0][style % 5];
    const c = lin(k ? b : a); if (y < -0.95) c.multiplyScalar(0.55);
    for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!keepUv) g.deleteAttribute('uv');
  return g;
}
const nouv = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
// かごと綱まで付けた、遠くの気球
function balloonGeo(style) {
  const l = [envelope(SILK[style], style)];
  l.push(nouv(paint(put(block(0.34, 0.26, 0.34), [0, -1.86, 0]), '#8a5a2e')), nouv(paint(put(block(0.38, 0.05, 0.38), [0, -1.72, 0]), '#d8a05c')));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) l.push(nouv(paint(put(pole(0.012, 0.012, 0.44, 3), [x * 0.15, -1.52, z * 0.15], [z * 0.08, 0, -x * 0.08]), '#4a3020')));
  return mergeGeometries(l);
}
const silkMat = () => std('silk', { vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: lin('#ff8a3a'), emissiveIntensity: 0 });

const haloTex = () => map('halo', (c, s) => { c.clearRect(0, 0, s, s); const k = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,214,140,.95)'); k.addColorStop(0.35, 'rgba(255,160,70,.4)'); k.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = k; c.fillRect(0, 0, s, s); });
// 大きく見せる気球の布。縫い目と縫い糸を描き、下から炎で透ける
const stitched = (key) => {
  const seams = (c, s, line, thread) => {
    for (let i = 0; i <= 24; i++) { const x = i / 24 * s; c.strokeStyle = line; c.lineWidth = 5; c.setLineDash([]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, s); c.stroke(); c.strokeStyle = thread; c.lineWidth = 2; c.setLineDash([7, 6]); for (const d of [-6, 6]) { c.beginPath(); c.moveTo(x + d, 0); c.lineTo(x + d, s); c.stroke(); } }
    for (const y of [0.16, 0.32, 0.49, 0.66, 0.82]) { c.strokeStyle = line; c.lineWidth = 4; c.setLineDash([]); c.beginPath(); c.moveTo(0, y * s); c.lineTo(s, y * s); c.stroke(); c.strokeStyle = thread; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(0, y * s + 6); c.lineTo(s, y * s + 6); c.stroke(); }
  };
  const skin = canvasTex(1024, (c, s) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 24; i++) { const k = c.createLinearGradient(i / 24 * s, 0, (i + 1) / 24 * s, 0); k.addColorStop(0, 'rgba(70,30,40,.3)'); k.addColorStop(0.5, 'rgba(255,255,255,0)'); k.addColorStop(1, 'rgba(70,30,40,.3)'); c.fillStyle = k; c.fillRect(i / 24 * s, 0, s / 24 + 1, s); }
    seams(c, s, 'rgba(60,24,30,.75)', 'rgba(255,245,215,.95)');
  });
  const glow = canvasTex(1024, (c, s) => {
    const k = c.createLinearGradient(0, s, 0, 0); k.addColorStop(0, '#fff0b0'); k.addColorStop(0.3, '#ff9a38'); k.addColorStop(0.65, '#8a3410'); k.addColorStop(1, '#200804'); c.fillStyle = k; c.fillRect(0, 0, s, s);
    seams(c, s, 'rgba(0,0,0,.75)', 'rgba(255,230,170,.7)');
  });
  return std(key, { vertexColors: true, map: skin, roughness: 0.55, side: THREE.DoubleSide, emissive: lin('#ffffff'), emissiveMap: glow, emissiveIntensity: 0 });
};

// 夜明け前の崖下で、火を入れてふくらむ気球
function firstBalloon(g, anim) {
  const stage = new THREE.Group(); g.add(stage);
  const X = 19.4, Z = 33.4, K = 2.9, Y = -2.5, deck = Y - 1.95 * K;
  stage.add(joined([rock(X, Z, 3.3, 3.3, [[deck, 0.95, 1, 0.04], [deck - 0.6, 1.08, 1, 0.1], [deck - 3, 0.82, 1, 0.12], [GROUND, 1.3, 1, 0.14]], 57, 24)], rockMat()));
  const balloon = new THREE.Group(), mat = stitched('firstsilk');
  const env = shade(new THREE.Mesh(envelope(['#e8582f', '#ffe2a8'], 0, 24, true), mat)); env.scale.setScalar(K); balloon.add(env);
  const parts = [paint(put(block(1.5, 0.95, 1.5), [0, -1.86 * K, 0]), '#8a5a2e'), paint(put(block(1.66, 0.14, 1.66), [0, -1.86 * K + 0.5, 0]), '#d8a05c')];
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(paint(put(pole(0.03, 0.03, 0.75, 4), [a * 0.62, -1.54 * K, b * 0.62], [b * 0.14, 0, -a * 0.14]), '#3a2418'));
  balloon.add(joined(parts)); balloon.position.set(X, Y, Z); stage.add(balloon);
  const flame = new THREE.Mesh(cone(0.36, 1.5, 10), glowMat('flame', '#ffa53a', 3.4)); stage.add(flame);
  const halo = () => new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const aura = fx(new THREE.Mesh(new THREE.PlaneGeometry(14, 14), halo())); aura.position.set(X - 2.4, Y - 2.35, Z - 2.4); aura.lookAt(X + 10, Y + 7.5, Z + 10); stage.add(aura);
  const disc = new THREE.PlaneGeometry(9, 9); disc.rotateX(-Math.PI / 2);
  const pool = fx(new THREE.Mesh(disc, halo())); pool.position.set(X, deck + 0.06, Z); stage.add(pool);
  anim.push((t, w) => {
    // 縦長の画面は左右が狭いので、道の下の中ほどへ寄せる
    stage.position.set(cine.tall ? 9 : 0, 0, cine.tall ? 0.7 : 0);
    const fill = 0.42 + 0.58 * S(0, 5, w.t), up = S(0.3, 0.75, day.p), night = 1 - S(0.15, 0.55, day.p);
    const burn = 0.75 + 0.25 * Math.max(0, Math.sin(t * 2.6)) + 0.08 * Math.sin(t * 23);
    env.scale.set(K * (0.55 + 0.45 * fill), K * fill, K * (0.55 + 0.45 * fill)); env.position.y = -1.32 * K * (1 - fill); env.rotation.z = (1 - fill) * 0.5;
    balloon.position.y = Y + up * 16;
    mat.emissiveIntensity = (0.12 + 0.95 * night) * burn;
    flame.position.set(X, balloon.position.y - 1.5 * K, Z); flame.scale.set(burn, burn * burn, burn);
    aura.visible = pool.visible = night > 0.02 && up < 0.3; aura.material.opacity = 0.55 * night * burn * fill; pool.material.opacity = night * burn * (1 - up * 3);
  });
}

// 引きの絵で谷の奥まで浮かぶ気球と、大きな気球の向こうの朝日
const cine = { up: 0, wide: 0, t: 0, dist: 25, set: null, tall: false };
function horizon(g, anim, r) {
  const kinds = [0, 1, 2, 3, 4].map((k) => mergeGeometries([envelope(SILK[k], k, 10), nouv(paint(put(block(0.34, 0.26, 0.34), [0, -1.62, 0]), '#6a4028'))]));
  const list = [];
  // [見る向きの奥行き, 左右, 高さ, 大きさ]。かごが昇る所を中心に、奥へ広がる
  for (let i = 0; i < 84; i++) {
    const deep = 6 + (i % 12) * 4.6 + r() * 4, wide = (Math.floor(i / 12) - 3) * 8.5 + (r() - 0.5) * 7;
    const x = -17.5 - (deep - wide) * 0.707, z = -14 - (deep + wide) * 0.707;
    if (nearest(x, z).d < 9) continue;
    list.push({ x, z, y: -7 + r() * 13 + deep * 0.08, s: 0.8 + r() * 1.1, k: i % 5, ph: r() * TAU });
  }
  const mat = silkMat(), meshes = kinds.map((geo, k) => { const m = inst(geo, mat, list.filter((b) => b.k === k).map(() => [0, -99, 0])); m.visible = false; g.add(m); return m; });
  const o = new THREE.Object3D();
  anim.push((t) => {
    const k = Math.max(cine.wide, day.p > 0.98 ? 1 : 0), n = [0, 0, 0, 0, 0];
    for (const m of meshes) m.visible = k > 0.02;
    if (k <= 0.02) return;
    for (const b of list) { o.position.set(b.x, b.y - (1 - k) * 9 + Math.sin(t * 0.4 + b.ph) * 0.35, b.z); o.rotation.set(0, b.ph, 0); o.scale.setScalar(b.s * Math.min(1, k * 1.6)); o.updateMatrix(); meshes[b.k].setMatrixAt(n[b.k]++, o.matrix); }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  });
}

// かごが昇る間の 2 つの見せ場: 大きな布を見上げて、次に谷を見渡す。向きは変えず、高さと寄り引きだけ動かす
function direct(w, env) {
  const cam = env.camera, m = w.movers.find((q) => q.sides), b = w.ball;
  cine.tall = cam.aspect < 0.8;
  const jumped = w.t < 0.6 || Math.abs(w.t - cine.t) > 0.5; cine.t = w.t;
  const aboard = m && !w.done && Math.abs(b.x - m.px) < 1.6 && Math.abs(b.z - m.pz) < 1.6 && b.y > m.py - 1;
  const want = { up: aboard ? S(0.02, 0.12, m.s) * (1 - S(0.42, 0.52, m.s)) : 0, wide: aboard ? S(0.46, 0.6, m.s) * (1 - S(0.9, 0.99, m.s)) : w.done ? 0.55 : 0 };
  const a = jumped ? 1 : Math.min(1, (env.dt ?? 0.016) * 3);
  cine.up += (want.up - cine.up) * a; cine.wide += (want.wide - cine.wide) * a;
  if (!cine.set || cam.position.distanceTo(cine.set) > 1e-3) cine.dist = cam.position.length();
  const u = cine.up, v = cine.wide, any = u + v > 0.002;
  if (!any && !cine.set) return;
  // ゴール後は本体が引いていくので、距離は足さず高さだけ下げる
  const far = w.done ? cine.dist : cine.dist * (1 - 0.53 * u + 0.45 * v), fov = 30 + 12 * u + (w.done ? 6 : 12) * v;
  cam.position.set(1, 0.98 - 0.85 * u - (w.done ? 0.5 : 0.62) * v, 1).setLength(far); cam.lookAt(0, 3.5 * u + 0.6 * v, 0);
  cam.near = Math.max(1, far - 45); cam.far = far + 110 + 80 * v; cam.fov = fov; cam.updateProjectionMatrix();
  cine.set = any ? cam.position.clone() : null;
  env.haze.near += 16 * v + 2 * u; env.haze.far += 85 * v + 8 * u;
}

// 道に沿った点。物を道にかぶせないために使う
const ROUTE = [[28, 28.5, 0], [21, 28, 0], [12, 28, 0], [11, 19, -1], [11, 11, -1], [2, 11, -0.5], [-6, 11, 0], [-6.5, 2, 0.5], [-6.5, -2, 1], [-17.5, -2, 1], [-17.5, -10, 5], [-17.5, -15, 9], [-18, -19, 9], [-25, -19, 9], [-34, -20, 9], [-35, -28, 9.6], [-36.5, -37, 10.2]];
const nearest = (x, z) => ROUTE.reduce((best, q) => { const d = Math.hypot(q[0] - x, q[1] - z); return d < best.d ? { d, q } : best; }, { d: 1e9, q: ROUTE[0] });
// その場所に立ててよい高さ。手前側は道より低くする
const ceiling = (x, z) => {
  const { d, q } = nearest(x, z);
  if (d < 6) return -1e9;
  return x + z > q[0] + q[1] - 3 ? q[2] - 5.5 : q[2] + (d < 11 ? 1 : 6);
};

// ── 谷 ──
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = S(0, 1, x - i), v = S(0, 1, z - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
// 谷底の起伏(GROUND からの高さ)。道の近くは平らにして、岩柱の根元を埋めない
const terrainH = (x, z) => {
  const n = noise(x / 17 + 3.1, z / 17 + 7.7) * 0.72 + noise(x / 7, z / 7) * 0.28;
  const ridge = Math.max(0, 1 - Math.abs(n - 0.5) * 6.5), t = ridge * ridge * 4.6 * (0.5 + noise(x / 31, z / 31)) / 0.9;
  const h = (Math.floor(t) + S(0.55, 1, t - Math.floor(t))) * 0.9 + noise(x / 3.3, z / 3.3) * 0.25;
  return Math.min(h, Math.max(0, (nearest(x, z).d - 4) * 0.7));
};
const farmAt = (x, z) => noise(x / 21 + 11, z / 21 + 2) > 0.47;
const forestAt = (x, z) => Math.sin(x * 0.23 + 1) * Math.sin(z * 0.19) > -0.2 && !farmAt(x, z);
const STRATA = [[206, 154, 122], [232, 208, 176], [180, 108, 88], [224, 184, 144], [238, 224, 204], [170, 116, 118]];
const FIELDS = [[142, 142, 92], [200, 166, 102], [166, 116, 88], [122, 134, 94], [216, 188, 138], [176, 152, 100]];
function terrainTex() {
  return canvasTex(1024, (c, s) => {
    const img = c.createImageData(s, s), px = img.data, H = new Float32Array(s * s);
    const wx = (i) => -106 + (i + 0.5) / s * 200, wz = wx;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) H[j * s + i] = terrainH(wx(i), wz(j));
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const x = wx(i), z = wz(j), at = j * s + i, h = H[at], jit = noise(x * 1.7, z * 1.7);
      let col;
      if (h > 0.55) col = STRATA[Math.floor((h + noise(x / 5, z / 5) * 0.5) / 0.55) % STRATA.length];
      else if (farmAt(x, z)) {
        // 畑の区画。畝の向きは区画ごとに違う
        const u = (x * 0.83 + z * 0.55) / 6.5 + noise(x / 9, z / 9) * 0.6, v = (z * 0.83 - x * 0.55) / 4.6, a = Math.floor(u), b = Math.floor(v), k = hash(a, b);
        const edge = Math.min(u - a, 1 - u + a) * 6.5 < 0.28 || Math.min(v - b, 1 - v + b) * 4.6 < 0.28;
        const row = Math.sin((k > 0.5 ? u * 6.5 : v * 4.6) * 6.3) > 0.2 ? 0.86 : 1.05;
        col = edge ? [214, 186, 148] : FIELDS[Math.floor(k * FIELDS.length)].map((q) => q * row);
      } else col = forestAt(x, z) ? [218, 180, 150] : (noise(x / 4.5, z / 4.5) > 0.56 ? [190, 122, 92] : [208, 158, 116]);
      // 斜面の陰影を焼き込む
      const sh = clamp(1 + (H[Math.min(s * s - 1, at + 2 * s + 2)] - h) * 0.45, 0.55, 1.3) * (0.9 + jit * 0.2);
      px[4 * at] = col[0] * sh; px[4 * at + 1] = col[1] * sh; px[4 * at + 2] = col[2] * sh; px[4 * at + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    // 干上がった川と、谷を縫う道
    const q = rng(71); c.lineCap = 'round';
    for (let k = 0; k < 6; k++) { let x = q() * s, y = 0; c.beginPath(); c.moveTo(x, y); while (y < s) { const nx = x + (q() - 0.5) * 170, ny = y + 110; c.quadraticCurveTo(x + (q() - 0.5) * 120, y + 55, nx, ny); x = nx; y = ny; } c.strokeStyle = k < 2 ? 'rgba(92,120,84,.8)' : 'rgba(248,230,200,.55)'; c.lineWidth = k < 2 ? 9 : 3; c.stroke(); }
  });
}

function valley(g, anim, r) {
  const fg = new THREE.PlaneGeometry(200, 200, 110, 110); fg.rotateX(-Math.PI / 2);
  const p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, terrainH(p.getX(i) - 6, p.getZ(i) - 6) - 0.1);
  fg.computeVertexNormals();
  const ground = new THREE.Mesh(fg, std('vfloor', { map: terrainTex(), roughness: 1 })); ground.position.set(-6, GROUND, -6); ground.receiveShadow = true; g.add(ground);
  // 煙突岩の林
  const caps3 = ['#8a6258', '#a87864', '#776068'];
  const kinds = [...caps3.map((c, i) => chimneyGeo(1 + 4 * i, c)), ...caps3.map((c, i) => chimneyGeo(1 + 4 * i, c, 8, 1.6))], spots = [[], [], [], [], [], []], holes = [], lamps = [];
  for (let i = 0; i < 1400 && spots.flat().length < 232; i++) {
    const x = -66 + r() * 116, z = -72 + r() * 120;
    if (!forestAt(x, z)) continue;
    const base = GROUND + terrainH(x, z) - 0.3;
    let h = 2.5 + r() * r() * 11; const top = Math.min(base + h, ceiling(x, z)); h = top - base;
    if (h < 2) continue;
    const w = 0.45 + h * 0.11 + r() * 0.5, k = i % 3 + (nearest(x, z).d > 19 ? 3 : 0);
    spots[k].push([x, base, z, r() * TAU, [w, h, w]]);
    // 窓。手前を向く面に彫る
    if (h > 3 && r() < 0.8) for (let n = 0; n < 2 + r() * 3; n++) {
      const a = Math.PI / 4 + (r() - 0.5) * 1.3, hh = 0.28 + r() * 0.4, rad = w * (0.99 - hh * 0.62);
      const at = [x + Math.sin(a) * rad, base + h * hh, z + Math.cos(a) * rad, a, [1, 1, 1]];
      (r() < 0.66 ? lamps : holes).push(at);
    }
  }
  spots.forEach((list, k) => g.add(inst(kinds[k], rockMat(), list)));
  g.add(inst(arch(0.34, 0.52), std('hole', { color: '#4a2a28', roughness: 1, side: THREE.DoubleSide }), holes));
  const lampMat = new THREE.MeshBasicMaterial({ color: lin('#ffb04a').multiplyScalar(2.4), side: THREE.DoubleSide });
  g.add(inst(arch(0.34, 0.52), std('hole', {}), lamps));
  const lit = inst(arch(0.24, 0.4), lampMat, lamps.map((s) => [s[0] + Math.sin(s[3]) * 0.03, s[1] + 0.04, s[2] + Math.cos(s[3]) * 0.03, s[3]])); g.add(lit);
  // 窓明かりのにじみ
  const haloMat = new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const halos = fx(inst(new THREE.PlaneGeometry(1.3, 1.3), haloMat, lamps.map((s) => [s[0] + Math.sin(s[3]) * 0.12, s[1] + 0.22, s[2] + Math.cos(s[3]) * 0.12, Math.PI / 4]))); g.add(halos);
  anim.push(() => { const night = 1 - S(0.12, 0.5, day.p); lit.visible = day.p < 0.62; halos.visible = night > 0.01; haloMat.opacity = 0.6 * night; lampMat.color.copy(lin('#ffb04a')).multiplyScalar(2.6 * (1 - S(0.3, 0.62, day.p)) + 0.3); });
  // 谷の木(ポプラと果樹)
  const poplar = [], bush = [];
  for (let i = 0; i < 470; i++) {
    const x = -60 + r() * 104, z = -66 + r() * 108, k = 0.6 + r() * 0.8;
    if (ceiling(x, z) < GROUND + 3) continue;
    const y0 = GROUND + terrainH(x, z);
    if (i % 4 === 0) poplar.push([x, y0 + 1.2 * k, z, 0, [k, k, k], ['#54703c', '#6d8244', '#b39a3e'][i % 3]]); else bush.push([x, y0 + 0.25 * k, z, r() * TAU, [k, k * 0.75, k], ['#667a40', '#7f8a48', '#8a6a3c'][i % 3]]);
  }
  const leaf = std('leaf', { color: '#fff', roughness: 0.9, flatShading: true });
  g.add(inst(put(orb(0.42, 7, 8), [0, 0, 0], null, [1, 3.2, 1]), leaf, poplar), inst(new THREE.IcosahedronGeometry(0.55, 1), leaf, bush));
}

// 低い雲。気球がのぼると下に見える
function clouds(g, anim, r) {
  const tex = canvasTex(256, (c, s) => {
    const q = rng(77);
    for (let i = 0; i < 26; i++) { const x = s / 2 + (q() - 0.5) * 150, y = s / 2 + (q() - 0.5) * 50, w = 20 + q() * 40; const k = c.createRadialGradient(x, y, 0, x, y, w); k.addColorStop(0, 'rgba(255,255,255,.55)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(x - w, y - w, w * 2, w * 2); }
  });
  const at = Array.from({ length: 60 }, () => ({ x: -60 + r() * 74, y: -5 + r() * 5, z: -64 + r() * 72, w: 7 + r() * 9, ph: r() * TAU }));
  // 画面に正対する板
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, fog: false });
  const sea = fx(inst(new THREE.PlaneGeometry(1, 0.55), mat, at.map((q) => [q.x, q.y, q.z]))); g.add(sea);
  const o = new THREE.Object3D();
  anim.push((t) => {
    const k = S(0.36, 0.62, day.p); sea.visible = k > 0.01;
    mat.opacity = k * 0.52; mat.color.copy(tone('#6a70a8', '#ffc2bc', '#fff0d2', day.p));
    at.forEach((q, i) => { o.position.set(q.x + Math.sin(t * 0.05 + q.ph) * 3, q.y, q.z); o.lookAt(o.position.x + 1, q.y + 0.98, q.z + 1); o.scale.setScalar(q.w); o.updateMatrix(); sea.setMatrixAt(i, o.matrix); });
    sea.instanceMatrix.needsUpdate = true;
  });
}

// 空へ上がる気球の群れ
function flock(g, anim, r) {
  const kinds = [0, 1, 2, 3, 4].map(balloonGeo), list = [];
  // 見せたい場所には手で置く。[x, 上がりきった高さ, z, 大きさ, 上がり始め]
  const hand = [[12, 3, -2, 2.1, 0.02], [3, 6, -6, 1.6, 0.1], [20, 2, 8, 1.3, 0.16], [-20, 6, 16, 1.5, 0.2], [-28, 10, 2, 2.4, 0.28], [-4, 9, -14, 2.0, 0.3], [-30, 15, -8, 1.7, 0.36], [-9, 14, -26, 2.6, 0.4], [-44, 12, -12, 2.8, 0.44], [-20, 16, -36, 2.2, 0.5], [-48, 15, -28, 2.0, 0.56], [-33, 18, -50, 3.0, 0.6], [-52, 19, -46, 2.6, 0.66], [2, 4, -20, 1.4, 0.34], [30, 2, 14, 1.8, 0.05], [15, 5, 16, 1.0, 0.12], [-55, 10, -2, 2.0, 0.5], [-10, 12, -48, 1.8, 0.58]];
  for (const [x, y, z, s, at] of hand) list.push({ x, y, z, s, at });
  for (let i = 0; i < 600 && list.length < 74; i++) {
    const x = -70 + r() * 110, z = -76 + r() * 112, s = 0.6 + r() * 1.1, top = Math.min(ceiling(x, z) - 1.5 * s, -1 + r() * 18);
    if (top < GROUND + 5 || nearest(x, z).d < 9) continue;
    list.push({ x, y: top, z, s, at: r() * 0.62 });
  }
  list.forEach((b, i) => { b.kind = i % 5; b.ph = r() * TAU; b.i = list.filter((q) => q.kind === b.kind && q !== b && q.i !== undefined).length; });
  const meshes = kinds.map((geo, k) => { const m = inst(geo, silkMat(), list.filter((b) => b.kind === k).map(() => [0, -99, 0])); g.add(m); return m; });
  const flames = inst(cone(0.09, 0.3, 6), glowMat('flame', '#ffa53a', 3.4), list.map(() => [0, -99, 0])); g.add(flames);
  const disc = new THREE.CircleGeometry(1, 16); disc.rotateX(-Math.PI / 2);
  const shadows = fx(inst(disc, new THREE.MeshBasicMaterial({ color: '#3a2038', transparent: true, opacity: 0.3, depthWrite: false }), list.map(() => [0, -99, 0]))); g.add(shadows);
  const o = new THREE.Object3D();
  const set = (mesh, i, x, y, z, sx, sy, sz, ry = 0) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); };
  anim.push((t) => {
    list.forEach((b, i) => {
      const fill = S(b.at - 0.14, b.at + 0.04, day.p), up = S(b.at, b.at + 0.4, day.p), gy = GROUND + terrainH(b.x, b.z), low = gy + 1.9 * b.s + 0.6;
      const y = low + Math.max(0, b.y - low) * up + Math.sin(t * 0.4 + b.ph) * 0.3 * up, x = b.x + Math.sin(t * 0.13 + b.ph) * 0.8 * up + up * 2;
      // ふくらむ前は地面に横たわっている
      const lie = (1 - fill) * 1.5, sx = b.s * (0.28 + 0.72 * fill), sz = b.s * (0.7 + 0.3 * fill), py = fill < 1 ? gy + 1.6 + (low - gy - 1.6) * fill : y;
      o.position.set(x, py, b.z); o.rotation.set(0, b.ph, lie, 'YXZ'); o.scale.set(sx, b.s, sz); o.updateMatrix(); meshes[b.kind].setMatrixAt(b.i, o.matrix); o.rotation.order = 'XYZ';
      const burn = fill > 0.9 && Math.sin(t * 2.3 + b.ph * 3) > (day.p < 0.5 ? -0.2 : 0.5);
      set(flames, i, x, py - 1.45 * b.s, b.z, burn ? b.s : 0, burn ? b.s * (1 + 0.3 * Math.sin(t * 17 + i)) : 0, burn ? b.s : 0);
      const sk = (0.6 + 0.4 * fill) * b.s;
      set(shadows, i, x + up * 3, GROUND + terrainH(x + up * 3, b.z + up * 1.5) + 0.2, b.z + up * 1.5, sk, 1, sk * 0.8);
    });
    for (const m of [...meshes, flames, shadows]) m.instanceMatrix.needsUpdate = true;
  });
}

// 道の足場の岩と、彫られた窓
function bedrock(g, anim, r) {
  const list = [
    pillarUnder(24, 26, 30, 31, 0, 2, 0.8), pillarUnder(13, 27, 24, 30, 0, 4, 0.55), pillarUnder(9, 26, 13, 30, 0, 6, 0.75),
    pillarUnder(7, 8, 15, 19, -1.2, 8, 0.82), pillarUnder(-9, 8, -3, 14, 0, 12, 0.34), pillarUnder(-10, -5, -3, 1, 1, 14, 0.34), pillarUnder(-20, -5, -15, 1, 1, 16, 0.4),
    // 坂の下の支え
    pillarUnder(9, 19, 13, 26, -1.2, 18, 0.5), pillarUnder(-3, 9, 7, 13, -1.2, 20, 0.35), pillarUnder(-8, 1, -5, 8, 0, 22, 0.55),
  ];
  g.add(joined(list, rockMat()));
  // 鳩の穴。岩の手前の面に並ぶ
  const holes = [], ledges = [], frames = [], lamps = [];
  const face = (x, y, z, ry, cols, rows, dx = 0.55) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const s = (i - (cols - 1) / 2 + (j % 2) * 0.5) * dx, X = x + Math.cos(ry) * s, Z = z - Math.sin(ry) * s;
      holes.push([X, y - j * 0.5, Z, ry]); ledges.push([X + Math.sin(ry) * 0.05, y - j * 0.5 - 0.03, Z + Math.cos(ry) * 0.05, ry]);
    }
  };
  face(20, -0.85, 30.18, 0, 7, 2); face(15.5, -0.75, 30.18, 0, 3, 2); face(13.18, -2.2, 22.5, Math.PI / 2, 5, 3); face(27, -0.9, 31.15, 0, 5, 1);
  const door = (x, y, z, ry, w, h, lit) => {
    frames.push([x, y - 0.06, z, ry, [w + 0.22, h + 0.18, 1]]);
    (lit ? lamps : holes).push([x + Math.sin(ry) * 0.03, y, z + Math.cos(ry) * 0.03, ry, [w / 0.3, h / 0.34, 1]]);
  };
  door(11.5, -2.9, 30.2, 0, 0.6, 0.9, true); door(27.5, -3.1, 31.17, 0, 0.7, 1.1, true); door(25.6, -3, 31.17, 0, 0.4, 0.6, false); door(15.2, -4.4, 19.25, 0, 0.55, 0.8, true); door(9, -4.2, 19.25, 0, 0.45, 0.65, false); door(15.25, -3.9, 12, Math.PI / 2, 0.5, 0.8, true); door(30.2, -2.4, 28, Math.PI / 2, 0.6, 0.9, false);
  const unit = arch(1, 1);
  g.add(inst(arch(0.3, 0.34), std('hole', {}), holes), inst(block(0.4, 0.06, 0.14), std('ledge', { color: '#f4dfc4', roughness: 0.9 }), ledges), inst(unit, std('frame', { color: '#f6e2c6', roughness: 0.9, side: THREE.DoubleSide }), frames));
  g.add(inst(arch(0.3, 0.34), glowMat('window', '#ffac48', 1.8), lamps));
  // 穴にいる鳩
  const bird = mergeGeometries([paint(put(orb(0.085, 8, 6), [0, 0.09, 0.06], null, [0.9, 0.9, 1.35]), '#c9cbe0'), paint(put(orb(0.05, 8, 6), [0, 0.19, 0.15]), '#aeb4d0'), paint(put(cone(0.018, 0.06, 5), [0, 0.185, 0.21], [Math.PI / 2, 0, 0]), '#e8a040')]);
  g.add(inst(bird, vmat(), holes.filter((_, i) => i % 6 === 2 && i < 60).map((h) => [h[0], h[1], h[2], h[3]])));
  // かくれた猫。鳩の穴のひとつから耳と目を出して、鳩を見ている
  const cat = joined([paint(put(orb(0.17), [0, 0.15, 0], null, [1.1, 0.9, 0.7]), '#e8903a'), paint(put(cone(0.06, 0.13, 4), [-0.11, 0.31, 0.02]), '#e8903a'), paint(put(cone(0.06, 0.13, 4), [0.11, 0.31, 0.02]), '#e8903a'), paint(put(pole(0.025, 0.035, 0.45), [0.2, -0.14, 0.05], [0, 0, 0.35]), '#c86a28')]);
  const eyes = joined([put(orb(0.032, 8, 6), [-0.06, 0.18, 0.12]), put(orb(0.032, 8, 6), [0.06, 0.18, 0.12])].map((q) => paint(q, '#baff5a')), new THREE.MeshBasicMaterial({ vertexColors: true }));
  cat.add(eyes); cat.position.set(17.55, -1.38, 30.22); g.add(cat);
  anim.push((t) => { eyes.scale.y = Math.sin(t * 0.9) > 0.96 ? 0.1 : 1; });
}

// 玉が出てくる岩の家と、道ばたの暮らし
function village(g, anim, r) {
  const house = [
    rock(27, 24, 2.6, 1.9, [[3.8, 0.3, 1, 0.08], [2.8, 0.62, 1, 0.08], [1.4, 0.86, 0.7, 0.07], [0.2, 1.0, 0.3, 0.05], [-3, 0.95, 0.8, 0.08], [GROUND, 1.25, 1, 0.14]], 31),
    rock(23, 24.6, 1.1, 1.1, [[2.6, 0.18, 1, 0.1], [1.6, 0.62, 1, 0.08], [-1, 0.95, 1, 0.1], [GROUND, 1.5, 1, 0.14]], 33, 24),
    rock(31.4, 25.4, 1.2, 1.2, [[2.1, 0.18, 1, 0.1], [1.2, 0.6, 1, 0.08], [-2, 0.9, 1, 0.1], [GROUND, 1.5, 1, 0.14]], 35, 24),
    rock(27, 24, 1.3, 1, [[5.1, 0.05, 1, 0], [4.4, 0.75, 1, 0.1], [3.8, 0.85, 1, 0.08], [3.6, 0.35, 1, 0]], 37, 24, '#8f665a'),
    rock(23, 24.6, 0.55, 0.55, [[3.7, 0.05, 1, 0], [3.1, 1, 1, 0.1], [2.55, 0.9, 1, 0.08], [2.5, 0.3, 1, 0]], 39, 16, '#8f665a'),
  ];
  g.add(joined(house, rockMat()));
  const dark = [], frame = [], warm = [];
  const win = (x, y, z, w, h, list) => { frame.push([x, y - 0.07, z, 0, [w + 0.24, h + 0.2, 1]]); list.push([x, y, z + 0.03, 0, [w, h, 1]]); };
  win(28, 0, 25.98, 0.85, 1.25, warm); win(25.6, 1.0, 25.86, 0.42, 0.55, warm); win(27.2, 2.2, 25.55, 0.36, 0.5, dark); win(23, 0.3, 25.72, 0.4, 0.6, warm);
  g.add(inst(arch(1, 1), std('frame', {}), frame), inst(arch(1, 1), std('hole', {}), dark), inst(arch(1, 1), glowMat('door', '#ffb255', 1.5), warm));
  const l = [], wood = '#8a5832';
  // 戸口の敷物、水がめ、干し台
  l.push(paint(put(block(1.2, 0.03, 0.7), [28, 0.02, 26.4]), '#b5402f'), paint(put(block(0.9, 0.035, 0.45), [28, 0.025, 26.4]), '#e9c27a'));
  const pot = () => new THREE.LatheGeometry([[0, 0], [0.18, 0.01], [0.3, 0.16], [0.3, 0.32], [0.18, 0.46], [0.1, 0.52], [0.16, 0.62], [0.11, 0.63]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  for (const [x, y, z, k, c] of [[24.5, 0, 26.5, 1, '#c4623a'], [25, 0, 26.35, 0.7, '#a84a2c'], [29.5, 0, 26.45, 0.9, '#d07a44'], [23.6, 0, 26.9, 0.6, '#b05634'], [12.5, 0, 26.35, 0.85, '#c4623a'], [9.5, 0, 26.4, 0.65, '#a84a2c']]) l.push(paint(put(pot(), [x, y, z], null, [k, k, k]), c));
  for (const x of [20.6, 23.4]) l.push(paint(put(pole(0.035, 0.035, 1.5, 6), [x, 0.75, 26.85]), wood));
  l.push(paint(put(pole(0.012, 0.012, 2.8, 4), [22, 1.42, 26.85], [0, 0, Math.PI / 2]), '#4a3428'));
  g.add(joined(l));
  // 洗濯物と唐辛子の束
  const wash = ['#e05a4a', '#f3dfae', '#2f8a94', '#e8a23c'].map((c, i) => { const q = new THREE.PlaneGeometry(0.45, 0.6, 1, 4); q.translate(0, -0.3, 0); const m = shade(new THREE.Mesh(q, std('wash' + i, { color: c, roughness: 0.85, side: THREE.DoubleSide }))); m.position.set(21.1 + i * 0.6, 1.4, 26.85); g.add(m); return m; });
  anim.push((t) => wash.forEach((m, i) => { m.rotation.x = 0.16 * Math.sin(t * 1.6 + i) + 0.1; }));
  const chili = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) chili.push([29.1 + k * 0.22 + (i % 2) * 0.07, 1.6 - i * 0.09, 25.97, 0, [1, 1, 1], i % 3 ? '#c8261c' : '#e8501c']);
  g.add(inst(put(cone(0.05, 0.17, 5), [0, 0, 0], [Math.PI, 0, 0]), std('chili', { color: '#fff', roughness: 0.5 }), chili));
  // 道ばたの灯籠
  const posts = [], glass = [], pools = [];
  for (const [x, y, z] of [[29.6, 0, 30.6], [23.6, 0, 30.5], [17.4, 0, 26.6], [13.4, 0, 30.5], [9.4, 0, 30.2], [13.3, -0.9, 19.6], [8.7, -0.9, 19.6], [2, -0.45, 13.3], [-3.3, 0, 14.3], [-9.3, 0, 8.3], [-4.6, 0.7, 3.5], [-10.3, 1, -5.3], [-20.3, 1, 1.3]]) {
    posts.push(paint(put(pole(0.04, 0.06, 1.1, 6), [x, y + 0.45, z]), '#4a2c1c'), paint(put(cone(0.19, 0.16, 6), [x, y + 1.28, z]), '#4a2c1c'));
    glass.push([x, y + 1.08, z]); pools.push([x, y + 0.03, z]);
  }
  g.add(joined(posts));
  g.add(inst(orb(0.13, 8, 6), glowMat('lantern', '#ffb656', 2.6), glass));
  const halo = canvasTex(128, (c, s) => { const k = c.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,190,90,1)'); k.addColorStop(1, 'rgba(255,130,40,0)'); c.fillStyle = k; c.fillRect(0, 0, s, s); });
  const poolMat = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const disc = new THREE.PlaneGeometry(3.2, 3.2); disc.rotateX(-Math.PI / 2);
  g.add(fx(inst(disc, poolMat, pools)));
  anim.push((t) => { poolMat.opacity = 0.55 * (1 - 0.85 * S(0.25, 0.65, day.p)) * (0.94 + 0.06 * Math.sin(t * 9)); });

  // 鳩の道の両わき: 低い石垣
  const stones = [];
  for (let x = 9.2; x < 30; x += 0.52) {
    if (x > 9 && x < 13) continue;
    stones.push([x, 0.06, x < 24 ? 26.8 : 25.9, r() * TAU, [1, 0.7 + r() * 0.5, 0.8], ['#e3c4a4', '#cfa488', '#efd8ba'][Math.floor(r() * 3)]]);
    stones.push([x, -0.02, x < 24 ? 30.2 : 31.15, r() * TAU, [0.9, 0.45 + r() * 0.3, 0.7], ['#e3c4a4', '#cfa488', '#efd8ba'][Math.floor(r() * 3)]]);
  }
  g.add(inst(new THREE.DodecahedronGeometry(0.28, 0), std('stone', { color: '#fff', roughness: 0.95, flatShading: true }), stones, true));
}

// 地面の下の町。奥の二面だけ高い岩壁で、手前は低く切り開く
function under(g, anim, r) {
  const walls = [];
  const wall = (x0, z0, x1, z1, h, seed) => walls.push(rock((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, [[-1.2 + h, 0.55, 0.3, 0.1], [-1.2 + h - 0.3, 0.98, 0.1, 0.08], [-1.2 + h * 0.4, 1.05, 0.1, 0.06], [-1.35, 1.0, 0, 0.02]], seed, 24));
  wall(5.6, 6.2, 16.3, 7.95, 4.6, 41); wall(5.7, 7.9, 6.9, 8.9, 4.0, 43); wall(5.7, 13.1, 6.9, 15.2, 2.9, 45); wall(15.05, 7.9, 15.9, 11, 1.1, 47);
  wall(7, 14.72, 9.75, 15.28, 1.3, 49); wall(12.25, 14.72, 15.2, 15.28, 1.3, 51);
  // 奥の壁から張り出す、切り残しの天井
  walls.push(rock(11, 7.35, 5.5, 1.35, [[4.3, 0.5, 0.3, 0.1], [3.8, 1.02, 0.15, 0.1], [3.0, 1.05, 0.15, 0.08], [2.75, 0.7, 0.2, 0.05]], 44, 28), rock(6.1, 8.0, 1.1, 1.6, [[3.6, 0.4, 0.4, 0.1], [3.1, 1.05, 0.2, 0.1], [2.55, 0.95, 0.3, 0.08], [2.35, 0.5, 0.3, 0]], 46, 20));
  for (const [x, z, h] of [[7.6, 8.5, 0.5], [9.2, 8.55, 0.3], [12.3, 8.5, 0.55], [14.5, 8.45, 0.35], [6.8, 8.9, 0.4]]) walls.push(rock(x, z, 0.2, 0.2, [[2.95, 1, 1, 0], [2.8, 0.7, 1, 0.1], [2.8 - h, 0.08, 1, 0]], 48, 9));
  g.add(joined(walls, std('clay', { vertexColors: true, color: '#ffc08a', roughness: 0.96, bumpMap: grain(), bumpScale: 3, emissive: lin('#5a1c02'), emissiveIntensity: 0.5 })));
  // 壁に掘った二階の部屋。はしごで上がる
  const rooms = [], inside = [], rung = [];
  for (const x of [8.3, 10.7, 13.1]) { rooms.push([x, 1.15, 8.0, 0, [1.25, 1.25, 1]]); inside.push([x, 1.2, 8.03, 0, [0.98, 1.1, 1]]); }
  for (const x of [11.65, 12.1]) rung.push(put(block(0.07, 2.5, 0.07), [x, 0.05, 8.2]));
  for (let i = 0; i < 8; i++) rung.push(put(block(0.45, 0.06, 0.06), [11.87, -0.95 + i * 0.3, 8.2]));
  g.add(inst(arch(1, 1), std('frame', {}), rooms), inst(arch(1, 1), glowMat('room', '#e86a14', 1.1), inside), joined(rung.map((q) => paint(q, '#8a5630'))));
  const folk = [];
  for (const [x, c] of [[8.1, '#4a2410'], [8.5, '#4a2410'], [13.1, '#3a1c0c']]) folk.push(paint(put(orb(0.17), [x, 1.42, 8.08], null, [1, 1.5, 0.4]), c), paint(put(orb(0.12), [x, 1.78, 8.08], null, [1, 1, 0.4]), c));
  g.add(joined(folk));
  const l = [];
  // 西の出口と丸い扉の上のアーチ
  l.push(paint(put(new THREE.TorusGeometry(2.05, 0.36, 8, 20, Math.PI), [6.5, -1.0, 11], [0, Math.PI / 2, 0], [1, 1, 1]), '#d9a98a'), paint(put(new THREE.TorusGeometry(1.25, 0.24, 8, 18, Math.PI), [11, -0.35, 15]), '#e8c2a0'));
  for (const x of [9.75, 12.25]) l.push(paint(put(pole(0.25, 0.3, 0.9, 8), [x, -0.75, 15]), '#d9a98a'));
  // 棚の壺と麻袋、石のひきうす
  for (const [x, z, c] of [[8.2, 8.25, '#b8562e'], [8.65, 8.3, '#d88a4a'], [13.9, 8.3, '#b8562e'], [14.45, 8.35, '#8a4a30'], [7.3, 14.2, '#d88a4a'], [14.6, 14.25, '#b8562e']]) l.push(paint(put(orb(0.24), [x, -0.95, z], null, [1, 1.25, 1]), c), paint(put(pole(0.09, 0.12, 0.14), [x, -0.6, z]), c));
  for (const [x, z] of [[13.3, 8.25], [7.4, 13.6]]) l.push(paint(put(orb(0.3), [x, -0.92, z], null, [1, 0.95, 0.9]), '#d9c090'), paint(put(cone(0.13, 0.2, 8), [x, -0.56, z]), '#c2a670'));
  g.add(joined(l));
  // ろうそくと壁のくぼみ
  const niche = [], candle = [], flame = [];
  for (const x of [7.8, 9.6, 11.4, 13.2, 14.6]) { niche.push([x, -0.2, 7.98, 0, [0.55, 0.75, 1]]); candle.push([x, -0.05, 8.02]); flame.push([x, 0.18, 8.02]); }
  for (const z of [13.6, 14.6]) { niche.push([6.95, -0.3, z, Math.PI / 2, [0.5, 0.7, 1]]); candle.push([7.0, -0.16, z]); flame.push([7.0, 0.07, z]); }
  for (const [x, z] of [[7.35, 8.4], [14.65, 8.4], [7.35, 14.4], [14.65, 14.4], [9.55, 15.4], [12.45, 15.4], [15.45, 10.6]]) { candle.push([x, -1.05, z]); flame.push([x, -0.81, z]); }
  g.add(inst(arch(1, 1), std('niche', { color: '#6a3420', roughness: 1, side: THREE.DoubleSide, emissive: lin('#c85a18'), emissiveIntensity: 0.55 }), niche));
  g.add(inst(pole(0.07, 0.08, 0.3, 8), std('wax', { color: '#f7e8c8', roughness: 0.6, emissive: lin('#804010') }), candle));
  const fire = inst(cone(0.07, 0.2, 8), glowMat('flame', '#ffa53a', 3.4), flame); g.add(fire);
  const glow = [];
  for (const f of flame) glow.push([f[0], -1.175 + glow.length * 0.0005, f[2] + 0.1]);
  const halo = canvasTex(128, (c, s) => { const k = c.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,170,60,.9)'); k.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = k; c.fillRect(0, 0, s, s); });
  const pl = new THREE.PlaneGeometry(2.2, 2.2); pl.rotateX(-Math.PI / 2);
  g.add(fx(inst(pl, new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }), glow)));
  const o = new THREE.Object3D();
  anim.push((t) => { flame.forEach((f, i) => { o.position.set(f[0], f[1], f[2]); o.rotation.set(0, 0, Math.sin(t * 7 + i * 3) * 0.08); o.scale.set(1, 1 + 0.25 * Math.sin(t * 12 + i * 5), 1); o.updateMatrix(); fire.setMatrixAt(i, o.matrix); }); fire.instanceMatrix.needsUpdate = true; });
  // 帽子をかぶって眠るろば
  const fur = '#b09080', d = [];
  d.push(paint(put(orb(0.42), [0, 0.3, 0], null, [1.35, 0.75, 0.9]), fur), paint(put(orb(0.24), [0.58, 0.3, 0.18], null, [1.1, 0.95, 0.95]), fur), paint(put(orb(0.14), [0.8, 0.2, 0.24], null, [1.1, 0.85, 1]), '#e6dccb'));
  for (const s of [-1, 1]) d.push(paint(put(orb(0.07), [0.52 - s * 0.06, 0.6, 0.18 + s * 0.14], [s * 0.35, 0, 0.2], [0.7, 2.7, 0.6]), fur), paint(put(block(0.1, 0.018, 0.015), [0.74, 0.37, 0.18 + s * 0.14]), '#2a1c14'));
  d.push(paint(put(pole(0.19, 0.2, 0.05, 14), [0.56, 0.55, 0.18], [0, 0, -0.18]), '#e8c060'), paint(put(pole(0.1, 0.13, 0.17, 12), [0.57, 0.65, 0.18], [0, 0, -0.18]), '#e8c060'), paint(put(pole(0.132, 0.134, 0.05, 12), [0.565, 0.59, 0.18], [0, 0, -0.18]), '#c8402c'));
  d.push(paint(put(pole(0.03, 0.05, 0.5), [-0.62, 0.22, 0.14], [0.5, 0, 1.2]), '#5a4a50'));
  const donkey = joined(d); donkey.position.set(16.35, -1.35, 12.7); donkey.rotation.y = -0.2; g.add(donkey);
  g.add(joined([rock(16.4, 12.7, 1.0, 0.75, [[-1.35, 1, 0.6, 0.04], [-2, 0.8, 0.9, 0.1], [-3.4, 0.2, 1, 0.1]], 53, 20)], rockMat()));
  const straw = [];
  for (let i = 0; i < 90; i++) straw.push([15.8 + r() * 1.2, -1.33, 12.3 + r() * 0.9, r() * TAU, [1, 1, 1], i % 2 ? '#e8c060' : '#c89a40']);
  g.add(inst(block(0.34, 0.015, 0.025), std('straw', { color: '#fff', roughness: 0.9 }), straw));
  const zzz = canvasTex(64, (c) => { c.font = 'bold 46px serif'; c.fillStyle = '#fff6d8'; c.textAlign = 'center'; c.fillText('z', 32, 46); });
  const zs = [0, 1, 2].map(() => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: zzz, transparent: true, depthWrite: false })); q.lookAt(1, 0.98, 1); g.add(fx(q)); return q; });
  anim.push((t) => { donkey.scale.y = 1 + 0.05 * Math.sin(t * 1.5); zs.forEach((q, i) => { const k = (t * 0.3 + i / 3) % 1; q.position.set(17.0 + k * 0.4, -0.6 + k * 1.1, 12.9); q.scale.setScalar(0.24 + k * 0.28); q.material.opacity = Math.sin(k * Math.PI); }); });
}

// きのこ岩の頭: 草の房と、風船を付けた亀
function caps(g, anim, r) {
  const tuft = [], pebble = [];
  for (const [x0, z0, x1, z1, y] of [[-9, 8, -3, 14, 0], [-10, -5, -3, 1, 1], [-20, -5, -15, 1, 1], [7, 17, 9.4, 19, -1.2]]) {
    for (let i = 0; i < 46; i++) {
      const side = Math.floor(r() * 4), u = r(), x = side < 2 ? x0 + u * (x1 - x0) : side === 2 ? x0 - 0.12 : x1 + 0.12, z = side < 2 ? (side ? z1 + 0.12 : z0 - 0.12) : z0 + u * (z1 - z0);
      if (i % 3) tuft.push([x, y - 0.02, z, r() * TAU, [1, 0.6 + r(), 1], ['#8a9a4a', '#b0a24c', '#77884a'][i % 3]]); else pebble.push([x, y - 0.05, z, r() * TAU, [1, 0.8, 1], ['#e3c4a4', '#c99c84'][i % 2]]);
    }
  }
  const blade = mergeGeometries([-0.5, -0.15, 0.2, 0.55].map((a, i) => put(cone(0.04, 0.34, 3), [a * 0.18, 0.15, (i % 2 - 0.5) * 0.12], [(i % 2 - 0.5) * 0.5, 0, -a * 0.8])));
  g.add(inst(blade, std('grass', { color: '#fff', roughness: 1 }), tuft), inst(new THREE.DodecahedronGeometry(0.2, 0), std('stone', {}), pebble, true));
  // 風船を付けた亀。岩の頭の先をゆっくり歩く
  const shell = [paint(put(orb(0.3), [0, 0.16, 0], null, [1.15, 0.75, 1]), '#5c7a3a'), paint(put(orb(0.13), [0.42, 0.17, 0]), '#a8b860'), paint(put(orb(0.025), [0.52, 0.22, 0.07]), '#1a1208'), paint(put(orb(0.025), [0.52, 0.22, -0.07]), '#1a1208')];
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) shell.push(paint(put(pole(0.06, 0.07, 0.14), [x, 0.05, z]), '#a8b860'));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; shell.push(paint(put(orb(0.09), [Math.cos(a) * 0.16, 0.34, Math.sin(a) * 0.14], null, [1, 0.45, 1]), '#8a9a48')); }
  const turtle = joined(shell);
  const mini = joined([envelope(['#e2484a', '#f9e4bb'], 0).applyMatrix4(new THREE.Matrix4().makeScale(0.3, 0.3, 0.3)), nouv(paint(put(pole(0.006, 0.006, 0.7, 3), [0, -0.72, 0]), '#3a2418'))], silkMat()); mini.position.set(-0.1, 1.45, 0); turtle.add(mini);
  g.add(turtle);
  anim.push((t) => { const k = Math.sin(t * 0.14); turtle.position.set(-9.55, 1.0, -2 + k * 2.4); turtle.rotation.y = Math.cos(t * 0.14) > 0 ? -Math.PI / 2 : Math.PI / 2; mini.position.x = -0.1 + Math.sin(t * 1.3) * 0.08; });
}

// 綱と柱。谷の上の道のへり
function ropes(g) {
  const list = [];
  const line = (a, b, sag, n, c) => {
    for (let i = 0; i < n; i++) {
      const at = (k) => new THREE.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k);
      const p = at(i / n), q = at((i + 1) / n), d = q.clone().sub(p), m = pole(0.025, 0.025, d.length(), 4);
      m.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); m.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
      list.push(paint(m, c));
    }
  };
  // 縄の橋
  for (const x of [-37.05, -32.95]) {
    line([x, 9.85, -24], [x, 11.05, -32], 0.45, 14, '#8a6038');
    for (let i = 0; i <= 8; i++) { const k = i / 8, y = 9 + 1.2 * k, top = 9.85 + 1.2 * k - Math.sin(k * Math.PI) * 0.45; list.push(paint(put(pole(0.018, 0.018, top - y + 0.4, 4), [x, (top + y - 0.4) / 2, -24 - k * 8]), '#6a4828')); }
  }
  g.add(joined(list));
}

// 上の道は、大きな気球の背。下にふくらみ、かごを下げる
function giants(g, anim) {
  const goreGeo = (cx, cz, a, b, top, cols, depth, rimR) => {
    const n = 48, rings = [[0, rimR, 0], [0.12, 1.12, 0.3], [0.3, 1.16, 1], [0.55, 0.98, 1], [0.78, 0.62, 1], [0.93, 0.3, 1], [1, 0.16, 1]], pos = [], col = [], idx = [];
    rings.forEach(([d, s, round]) => {
      for (let i = 0; i <= n; i++) {
        const an = (i % n) / n * TAU, c = Math.cos(an), sn = Math.sin(an), rr = 1 / Math.max(Math.abs(c) / a, Math.abs(sn) / b), re = 1 / Math.hypot(c / a, sn / b);
        const R = (rr + (re - rr) * round) * s;
        pos.push(cx + c * R, top - d * depth, cz + sn * R);
      }
    });
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const p = k * (n + 1) + i, q = p + n + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const ind = new THREE.BufferGeometry(); ind.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ind.setIndex(idx); ind.computeVertexNormals();
    const geo = ind.toNonIndexed(), P2 = geo.attributes.position, C = new Float32Array(P2.count * 3);
    for (let i = 0; i < P2.count; i += 3) {
      const x = (P2.getX(i) + P2.getX(i + 1) + P2.getX(i + 2)) / 3 - cx, z = (P2.getZ(i) + P2.getZ(i + 1) + P2.getZ(i + 2)) / 3 - cz, y = (P2.getY(i) + P2.getY(i + 1) + P2.getY(i + 2)) / 3;
      const k = Math.floor((Math.atan2(x, z) / TAU + 1) * 16) % 2, band = y < top - depth * 0.42 && y > top - depth * 0.62;
      const q = lin(band ? '#f9e4bb' : cols[k]);
      for (let j = 0; j < 3; j++) C.set([q.r, q.g, q.b], (i + j) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); return geo;
  };
  const list = [goreGeo(-17.5, -19.5, 3.55, 3.55, 8.82, ['#2e8f9c', '#f4b340'], 7.5, 1.0), goreGeo(-25.3, -19.5, 4.6, 4.6, 9.05, ['#e2484a', '#f9e4bb'], 8.4, 1.0), goreGeo(-34, -19.5, 4.05, 4.55, 8.82, ['#8a4aa8', '#f59a7a'], 8, 1.0)];
  g.add(joined(list, silkMat()));
  const l = [], fire = [];
  for (const [x, z, y] of [[-17.5, -19.5, 8.82 - 7.5], [-25.3, -19.5, 9.05 - 8.4], [-34, -19.5, 8.82 - 8]]) {
    l.push(paint(put(block(1.5, 0.9, 1.5), [x, y - 1.7, z]), '#9a6434'), paint(put(block(1.66, 0.16, 1.66), [x, y - 1.2, z]), '#d8a05c'));
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) l.push(paint(put(pole(0.035, 0.035, 1.35, 4), [x + a * 0.7, y - 0.55, z + b * 0.7]), '#4a3020'));
    fire.push([x, y - 0.55, z]);
  }
  g.add(joined(l));
  const f = inst(cone(0.34, 1.1, 8), glowMat('flame', '#ffa53a', 3.4), fire); g.add(f);
  const o = new THREE.Object3D();
  anim.push((t) => { fire.forEach((q, i) => { o.position.set(...q); o.scale.set(1, 0.6 + Math.max(0, Math.sin(t * 2 + i * 2.1)) * 0.8 + 0.1 * Math.sin(t * 23), 1); o.updateMatrix(); f.setMatrixAt(i, o.matrix); }); f.instanceMatrix.needsUpdate = true; });
  // おんどりが操る気球。背の上の道を追いかけてくる
  const hen = [paint(put(orb(0.2), [0, 0.2, 0], null, [1.2, 1, 0.9]), '#fff4e0'), paint(put(orb(0.11), [0.18, 0.45, 0]), '#fff4e0'), paint(put(cone(0.045, 0.13, 6), [0.33, 0.44, 0], [0, 0, -Math.PI / 2]), '#f0a020'), paint(put(orb(0.055), [0.17, 0.59, 0], null, [1.4, 1, 0.5]), '#d8261c'), paint(put(orb(0.04), [0.27, 0.36, 0]), '#d8261c'), paint(put(orb(0.022), [0.26, 0.49, 0.07]), '#181008'), paint(put(orb(0.022), [0.26, 0.49, -0.07]), '#181008')];
  for (let i = 0; i < 4; i++) hen.push(paint(put(orb(0.09), [-0.24 - i * 0.02, 0.3 + i * 0.07, (i % 2 - 0.5) * 0.08], null, [1.3, 0.4, 0.4]), ['#2a6a5a', '#c8581c'][i % 2]));
  const rooster = new THREE.Group(), basket = [paint(put(pole(0.55, 0.45, 0.62, 12), [0, 0, 0]), '#a86c38'), paint(put(new THREE.TorusGeometry(0.55, 0.07, 6, 18), [0, 0.32, 0], [Math.PI / 2, 0, 0]), '#e0ac66')];
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) basket.push(paint(put(pole(0.02, 0.02, 1.5, 4), [a * 0.42, 1.0, b * 0.42], [b * 0.14, 0, -a * 0.14]), '#4a3020'));
  rooster.add(joined(basket));
  const bird = joined(hen); bird.position.y = 0.34; bird.scale.setScalar(1.5); rooster.add(bird);
  const top = joined([envelope(SILK[3], 2).applyMatrix4(new THREE.Matrix4().makeScale(1.5, 1.5, 1.5))], silkMat()); top.position.y = 3.6; rooster.add(top);
  g.add(rooster);
  anim.push((t, w) => { rooster.position.set(-28 + Math.sin(t * 0.2) * 1.5, 8.2 + Math.sin(t * 0.7) * 0.3, -26.5); rooster.visible = day.p > 0.4; bird.rotation.y = -0.7 + Math.sin(t * 2) * 0.2; bird.position.y = 0.34 + (Math.sin(t * 6) > 0.9 ? 0.08 : 0); });
}

// 空の市場。じゅうたんを気球が吊る
function bazaar(g, anim, r) {
  const y = 10.2, l = [], fringe = [];
  for (let k = 0; k < 9 * 7; k++) {
    const u = (k + 0.5) / 7;
    for (const [x, z, ry] of [[-41 + u, -41.12, 0], [-41.12, -41 + u, Math.PI / 2], [-31.88, -41 + u, Math.PI / 2], ...(u < 4 || u > 8 ? [[-41 + u, -31.88, 0]] : [])]) fringe.push([x, y - 0.24, z, ry, [1, 0.8 + r() * 0.4, 1], k % 2 ? '#f3dfae' : '#e6822e']);
  }
  g.add(inst(block(0.05, 0.36, 0.02), std('fringe', { color: '#fff', roughness: 0.9 }), fringe));
  // たれ下がる色とりどりの織物
  const drape = [[-41.16, -38.5, true], [-41.16, -34.5, true], [-38.5, -41.16, false], [-34.5, -41.16, false], [-31.84, -38, true], [-31.84, -34, true], [-39.2, -31.84, false]];
  drape.forEach(([x, z, side], i) => {
    const q = new THREE.PlaneGeometry(2.2, 2.4, 6, 8), p = q.attributes.position, uv = q.attributes.uv;
    q.translate(0, -1.2, 0);
    for (let n = 0; n < p.count; n++) { p.setZ(n, Math.sin(p.getX(n) * 4 + i) * 0.08); uv.setXY(n, uv.getX(n) * 0.55, uv.getY(n) * 0.6); }
    q.computeVertexNormals();
    const m = shade(new THREE.Mesh(q, std('drape' + (i % 2), { map: map(i % 2 ? 'home' : 'bazaar', i % 2 ? HOME : BAZAAR), roughness: 0.95, side: THREE.DoubleSide })));
    m.position.set(x, y - 0.22, z); if (side) m.rotation.y = Math.PI / 2; g.add(m);
    anim.push((t) => { m.rotation.x = side ? 0 : Math.sin(t * 1.3 + i) * 0.06; });
  });
  // 品物: 巻いたじゅうたん、茶の盆、ランプ、果物。奥の縁に並べる
  const dye = ['#b8283c', '#1f7480', '#e6822e', '#6a2f78', '#2e4a8c', '#d8a53a'];
  for (let i = 0; i < 9; i++) { const x = -41.55, z = -40.2 + i * 0.34; l.push(paint(put(pole(0.15, 0.15, 1.1, 10), [x, y + 0.14 + (i % 3 === 1 ? 0.26 : 0), z], [0, 0, Math.PI / 2]), dye[i % 6])); }
  for (let i = 0; i < 5; i++) l.push(paint(put(pole(0.17, 0.17, 1.5, 10), [-40 + i * 0.4, y + 0.72, -41.45], [0.16, 0, (i - 2) * 0.03]), dye[(i + 2) % 6]));
  for (const [x, z] of [[-33, -41.45], [-35.6, -41.5], [-41.45, -34]]) {
    l.push(paint(put(pole(0.5, 0.5, 0.06, 20), [x, y + 0.34, z]), '#d8a040'), paint(put(pole(0.08, 0.16, 0.32, 8), [x, y + 0.16, z]), '#7a4a24'));
    l.push(paint(put(orb(0.17), [x - 0.14, y + 0.54, z], null, [1, 0.9, 1]), '#c85a2c'), paint(put(cone(0.05, 0.2, 6), [x + 0.05, y + 0.6, z], [0, 0, -1]), '#c85a2c'));
    for (const a of [0.6, 2.2, 3.8]) l.push(paint(put(pole(0.055, 0.04, 0.13, 8), [x + Math.cos(a) * 0.3, y + 0.44, z + Math.sin(a) * 0.3]), '#e8601c'));
  }
  for (let i = 0; i < 24; i++) { const x = -41.6 + (i % 6) * 0.19, z = -36.4 + Math.floor(i / 6) * 0.19; l.push(paint(put(orb(0.11, 8, 6), [x, y + 0.11 + (i % 5 === 0 ? 0.12 : 0), z]), i % 4 ? '#d8362c' : '#f0b429')); }
  g.add(joined(l));
  const posts = [], lamp = [], wire = [];
  for (const [x, z] of [[-41.2, -41.2], [-36.5, -41.3], [-31.8, -41.2], [-41.3, -36.5], [-41.2, -31.8]]) { posts.push(paint(put(pole(0.06, 0.08, 2.6, 8), [x, y + 1.3, z]), '#7a4a24'), paint(put(orb(0.11), [x, y + 2.65, z]), '#e0a93a')); }
  for (let i = 0; i <= 26; i++) { const k = i / 26; for (const [a, b] of [[[-41.2, -41.2], [-31.8, -41.2]], [[-41.2, -41.2], [-41.2, -31.8]]]) { const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, yy = y + 2.5 - Math.abs(Math.sin(k * TAU)) * 0.5; lamp.push([x, yy - 0.18, z, 0, [1, 1.3, 1], dye[i % 6]]); wire.push([x, yy, z]); } }
  g.add(joined(posts), inst(cone(0.13, 0.24, 3), std('pennant', { color: '#fff', roughness: 0.7 }), lamp), inst(orb(0.035, 6, 4), std('wire', { color: '#4a3020' }), wire));
  // 吊っている大きな気球と綱
  const big = [], cords = [];
  [[-46, 14.6, -46, 3.4, 0], [-46.5, 13.4, -35, 2.4, 1], [-35, 13.4, -46.5, 2.4, 3]].forEach(([x, by, z, s, k]) => {
    const m = joined([envelope(SILK[k], k, 24).applyMatrix4(new THREE.Matrix4().makeScale(s, s, s))], silkMat()); m.position.set(x, by, z); g.add(m); big.push([m, by]);
    const to = [clamp(x, -41, -32), y, clamp(z, -41, -32)], from = new THREE.Vector3(x, by - 1.32 * s, z), d = new THREE.Vector3(...to).sub(from);
    const c = pole(0.04, 0.04, d.length(), 4); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); c.translate(from.x + d.x / 2, from.y + d.y / 2, from.z + d.z / 2); cords.push(paint(c, '#5a3a20'));
  });
  g.add(joined(cords));
  anim.push((t) => big.forEach(([m, by], i) => { m.position.y = by + Math.sin(t * 0.5 + i) * 0.12; m.rotation.y = t * 0.05 + i; }));
  // じゅうたんの向こうからのぼる朝日
  const corona = canvasTex(256, (c) => {
    const k = c.createRadialGradient(128, 128, 0, 128, 128, 128); k.addColorStop(0, 'rgba(255,250,220,1)'); k.addColorStop(0.2, 'rgba(255,226,140,.95)'); k.addColorStop(0.3, 'rgba(255,190,90,.45)'); k.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = k; c.fillRect(0, 0, 256, 256);
    const q = rng(11); c.translate(128, 128);
    for (let i = 0; i < 24; i++) { c.save(); c.rotate(i / 24 * TAU + q() * 0.1); c.fillStyle = `rgba(255,220,140,${0.12 + q() * 0.2})`; c.beginPath(); c.moveTo(28, -2); c.lineTo(84 + q() * 42, -5); c.lineTo(84 + q() * 42, 5); c.lineTo(28, 2); c.fill(); c.restore(); }
  });
  const sunMat = new THREE.MeshBasicMaterial({ map: corona, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 });
  const dawn = fx(new THREE.Mesh(new THREE.PlaneGeometry(10, 10), sunMat)); dawn.lookAt(1, 0.98, 1); g.add(dawn);
  anim.push((t, w) => {
    const k = S(0.78, 1, day.p); dawn.visible = k > 0.01; sunMat.opacity = k * (w.done ? 1 : 0.7);
    dawn.position.set(-43.2, 9.6 + 2.4 * k, -43.2); dawn.rotation.z += 0.0008;
  });

  // 着いたら、小さな気球がいっせいに舞い上がる
  const small = [0, 1, 2, 3, 4].map((k) => envelope(SILK[k], k, 10));
  const party = small.map((geo, k) => { const m = inst(geo, silkMat(), Array.from({ length: 14 }, () => [0, -99, 0])); g.add(m); return m; });
  const seeds = Array.from({ length: 70 }, () => [r() * TAU, 4.4 + r() * 4, r(), 0.4 + r() * 0.45]);
  const o = new THREE.Object3D(); let since = -1;
  anim.push((t, w) => {
    if (!w.done) since = -1; else if (since < 0) since = t;
    party.forEach((m) => { m.visible = since >= 0; });
    if (since < 0) return;
    seeds.forEach(([a, d, q, s], i) => {
      const k = Math.max(0, t - since - q * 1.2), x = -36.5 + Math.cos(a) * d, z = -37.5 + Math.sin(a) * d, grow = S(0, 0.6, k);
      o.position.set(x + Math.sin(t + a) * 0.3, y - 1.6 + k * (1.1 + q * 1.6), z); o.scale.setScalar(s * grow); o.updateMatrix(); party[i % 5].setMatrixAt(Math.floor(i / 5), o.matrix);
    });
    party.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  });
}

// ── 空の絵。夜明けに合わせて描きなおす ──
function drawSky(c, p) {
  const W = c.width, H = c.height, g = c.getContext('2d'), r = rng(97);
  const css = (col, a = 1) => `rgba(${col.getStyle().slice(4, -1)},${a})`;
  const top = tone('#0f1440', '#4a5aa8', '#6fa8dc', p), mid = tone('#1c3874', '#c07aa8', '#ffdc9a', p), low = tone('#506ea8', '#ffae88', '#ffeab4', p);
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, css(top)); q.addColorStop(0.3, css(mid)); q.addColorStop(0.58, css(low)); q.addColorStop(1, css(tone('#3a2f58', '#c98a90', '#f2c494', p)));
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  const glow = (x, y, w, col, a, sy = 1) => { const k = g.createRadialGradient(0, 0, 0, 0, 0, w); for (let i = 0; i <= 8; i++) k.addColorStop(i / 8, `rgba(${col},${a * (1 - i / 8) ** 2})`); g.save(); g.translate(x, y); g.scale(1, sy); g.fillStyle = k; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); };
  const night = 1 - S(0.1, 0.5, p);
  for (let i = 0; i < 470; i++) { const x = r() * W, y = r() * r() * H * 0.55, s = 0.6 + r() ** 5 * 3; if (night > 0.02) { g.fillStyle = `rgba(255,248,230,${night * (0.35 + r() * 0.65)})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } }
  // 有明の月
  if (night > 0.02) { g.fillStyle = `rgba(255,246,214,${night})`; g.beginPath(); g.arc(W * 0.3, H * 0.13, 34, 0, 7); g.fill(); g.fillStyle = css(top, night); g.beginPath(); g.arc(W * 0.3 + 17, H * 0.13 - 9, 31, 0, 7); g.fill(); }
  // 朝日。尾根の向こうから出る
  const sx = W * 0.64, sy = H * (0.4 - 0.24 * S(0.5, 1, p));
  if (p > 0.34) { const k = S(0.34, 0.8, p); glow(sx, sy, 620, '255,196,130', 0.75 * k); glow(sx, sy, 250, '255,232,180', 0.9 * k); g.fillStyle = `rgba(255,248,220,${S(0.5, 0.66, p)})`; g.beginPath(); g.arc(sx, sy, 62, 0, 7); g.fill(); }
  // たなびく雲
  for (let i = 0; i < 40; i++) glow(r() * W, H * (0.06 + r() * 0.4), 80 + r() * 220, p < 0.5 ? '255,170,180' : '255,238,210', 0.05 + 0.2 * S(0.15, 0.6, p), 0.12 + r() * 0.08);
  // 遠い台地と岩の塔。奥ほど霞む
  for (let n = 0; n < 4; n++) {
    const base = H * (0.34 + n * 0.14), k = n / 3, col = low.clone().lerp(tone('#1c1a40', '#7a4a6c', '#b8745c', p), 0.24 + k * 0.5);
    g.fillStyle = css(col); g.beginPath(); g.moveTo(0, H);
    let x = 0; g.lineTo(0, base);
    while (x < W) {
      if (r() < 0.45) { const w = (16 + r() * 30) * (0.6 + k), h = (30 + r() * 90) * (0.5 + k); g.lineTo(x, base); g.quadraticCurveTo(x + w * 0.35, base - h * 0.45, x + w * 0.36, base - h * 0.82); g.quadraticCurveTo(x + w * 0.5, base - h * 1.2, x + w * 0.64, base - h * 0.82); g.quadraticCurveTo(x + w * 0.65, base - h * 0.45, x + w, base); x += w; }
      else { const w = 60 + r() * 130, h = r() * 46; g.lineTo(x + 14, base - h); g.lineTo(x + w - 14, base - h - r() * 8); g.lineTo(x + w, base); x += w; }
    }
    g.lineTo(W, H); g.fill();
    const f = g.createLinearGradient(0, base - 30, 0, base + 110); f.addColorStop(0, css(low, 0)); f.addColorStop(1, css(low, 0.55 * (1 - k) + 0.12)); g.fillStyle = f; g.fillRect(0, base - 30, W, 140);
  }
  // 遠くの気球の影絵
  for (let i = 0; i < 34; i++) {
    const at = r() * 0.7, x = r() * W, up = S(at, at + 0.4, p), y = H * (0.66 - up * (0.2 + r() * 0.36)), s = 6 + r() * 16;
    if (p < at) continue;
    g.fillStyle = css(lin(SILK[i % 5][0]).lerp(mid, 0.5)); g.beginPath(); g.moveTo(x, y + s * 1.35); g.bezierCurveTo(x - s * 1.5, y, x - s, y - s * 1.2, x, y - s * 1.2); g.bezierCurveTo(x + s, y - s * 1.2, x + s * 1.5, y, x, y + s * 1.35); g.fill();
    g.fillRect(x - s * 0.14, y + s * 1.5, s * 0.28, s * 0.22);
  }
}

export default {
  ground: GROUND, dust: [0.12, 0.05, '#ffe9c0'],
  floor: Object.fromEntries(['main', 'parlor', 'station', 'slide', 'court', 'fair', 'tower', 'table', 'leaf', 'sweets', 'cloth'].map((k) => [k, ['#ffffff', k === 'sweets' || k === 'cloth' || k === 'parlor' ? '#ffffff' : '#f6eee6']]).concat([['envelope', ['#ffffff', '#ffffff']]])),
  rail: { color: '#a8703e', roughness: 0.8 }, trim: { color: '#f4dfc0', roughness: 0.75 }, thick: 0.3,
  skirt: () => 0.22,
  post: POST,
  mat(name) { return floorMat(name); },
  side(name) {
    if (name === 'envelope') return std('under', { map: map('fabric', DRAW.fabric), color: '#d85a4c', roughness: 0.6, side: THREE.DoubleSide });
    if (name === 'sweets' || name === 'cloth') return std('hem', { color: '#8a2f34', roughness: 0.9, side: THREE.DoubleSide });
    if (name === 'table' || name === 'leaf') return std('beam', { color: '#6a4026', roughness: 0.85, side: THREE.DoubleSide });
    return std('edge', { color: '#d9ab8c', map: map('tuff', DRAW.tuff), roughness: 0.95, side: THREE.DoubleSide });
  },
  paint(s, u, v) {
    if (s.skin !== 'envelope') return '#ffffff';
    const k = Math.floor(u * 16 + 0.001) % 2;
    const seam = Math.abs(u * 16 - Math.round(u * 16)) < 0.07 || Math.abs(v - 0.55) < 0.025;
    const c = lin(seam ? '#8a2c3c' : v < 0.14 ? '#f4b340' : v > 0.9 ? '#2e6a8c' : v > 0.55 && v < 0.72 ? (k ? '#f4a23c' : '#2e8f9c') : k ? '#f9e4bb' : '#e2484a');
    return '#' + c.multiplyScalar(0.55 + 0.45 * S(0.05, 0.8, v)).getHexString();
  },
  jelly({ w, d }) { // 天の弁。気球のてっぺんの丸い布。踏むと大きくはねる
    const g = new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, Math.PI / 2).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i) + p.getX(i + 1) + p.getX(i + 2), z = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      const c = lin(y > 0.9 ? '#2e6a8c' : Math.floor((Math.atan2(x, z) / TAU + 1) * 8) % 2 ? '#f9e4bb' : '#f4772c');
      for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.scale(w * 0.62, 0.34, d * 0.62); g.translate(0, 0.11, 0); g.computeVertexNormals();
    return shade(new THREE.Mesh(g, std('flap', { vertexColors: true, roughness: 0.45 })));
  },
  rails(list) {
    const g = new THREE.Group(), stone = [], wood = [], post = [], flag = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], base = q.c[1] - h;
      const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(X);
      if (h > 0.9) { // 高い囲いは、旗を渡した綱にする
        const n = Math.max(1, Math.round(L / 0.55));
        for (let i = 0; i <= n; i++) { const a = at(-L / 2 + i * L / n, -h + 0.62, 0); flag.push([a.x, a.y - 0.1, a.z, Math.atan2(q.u[0], q.u[2]), [1, 1, 1], ['#e2484a', '#f4b340', '#2e8f9c', '#f9e4bb', '#8a4aa8'][i % 5]]); if (i % 4 === 0) post.push(paint(put(pole(0.035, 0.05, 0.75, 6), [a.x, base + 0.36, a.z]), '#7a4a24')); }
        wood.push(put(block(L, 0.035, 0.035), [0, -h + 0.66, 0]).applyMatrix4(X));
        continue;
      }
      const rocky = base < 3;
      if (rocky) {
        const n = Math.max(1, Math.round(L / 0.42));
        for (let i = 0; i < n; i++) { const a = at(-L / 2 + (i + 0.5) * L / n, -h, 0), k = hash(a.x, a.z); post.push(paint(put(new THREE.DodecahedronGeometry(0.19, 0), [a.x, a.y + h * 0.55, a.z], [k * 3, k * 7, 0], [1.1, h * 4.2 * (0.85 + k * 0.3), 0.95]), ['#e6c6a6', '#cf9f84', '#f0d8b8'][Math.floor(k * 3)])); }
      } else {
        wood.push(put(block(L, 0.09, 0.11), [0, h, 0]).applyMatrix4(X));
        const n = Math.max(1, Math.round(L / 1.0));
        for (let i = 0; i <= n; i++) { const a = at(-L / 2 + i * L / n, -h, 0); post.push(paint(put(pole(0.06, 0.08, h * 2 + 0.16, 6), [a.x, a.y + h + 0.04, a.z]), '#8a5630'), paint(put(orb(0.085, 6, 5), [a.x, a.y + h * 2 + 0.16, a.z]), '#e8b04a')); }
      }
    }
    if (post.length) g.add(joined(post.map((q) => (q.index ? q.toNonIndexed() : q))));
    if (wood.length) g.add(joined(wood.map((q) => paint(q, '#9a6436'))));
    if (flag.length) g.add(inst(put(cone(0.12, 0.24, 3), [0, 0, 0], [Math.PI, 0, 0], [1, 1, 0.25]), std('pennant', { color: '#fff', roughness: 0.7 }), flag));
    return g;
  },
  mover(m, kit) {
    if (m.skin === 'pot') {
      const geo = new THREE.LatheGeometry([[0, 0], [0.24, 0.01], [0.36, 0.2], [0.36, 0.42], [0.2, 0.62], [0.13, 0.7], [0.21, 0.8], [0.15, 0.82]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
      const o = joined([paint(geo, '#c4623a'), paint(put(new THREE.TorusGeometry(0.36, 0.03, 6, 20), [0, 0.32, 0], [Math.PI / 2, 0, 0]), '#2e7a86'), paint(put(new THREE.TorusGeometry(0.3, 0.025, 6, 20), [0, 0.5, 0], [Math.PI / 2, 0, 0]), '#f4dfc0')]);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); });
      return o;
    }
    if (m.skin === 'millstone') { // 転がって開く丸い石の扉
      const o = new THREE.Group(), R = 0.95, l = [paint(put(pole(R, R, 0.42, 36), [0, 0, 0], [Math.PI / 2, 0, 0]), '#d8b496')];
      for (const s of [-1, 1]) {
        l.push(paint(put(new THREE.TorusGeometry(R * 0.82, 0.055, 6, 36), [0, 0, s * 0.22]), '#f4dcc0'), paint(put(new THREE.TorusGeometry(R * 0.5, 0.045, 6, 28), [0, 0, s * 0.22]), '#a8745a'), paint(put(pole(0.15, 0.2, 0.1, 12), [0, 0, s * 0.23], [s * Math.PI / 2, 0, 0]), '#6a4030'));
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; l.push(paint(put(block(0.09, 0.26, 0.05), [Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, s * 0.22], [0, 0, a - Math.PI / 2]), '#a8745a')); }
      }
      const disc = joined(l, rockMatPlain()); o.add(disc);
      kit.anim.push(() => { o.position.set(m.px, m.py + R, m.pz); disc.rotation.z = -(m.px - m.a[0]) / R; });
      return o;
    }
    if (m.type === 'seesaw') {
      const o = new THREE.Group(), l = [paint(put(block(m.len * 2, 0.16, m.hw * 2), [0, -0.08, 0]), '#b07a48')];
      for (let i = 0; i <= 12; i++) l.push(paint(put(block(0.05, 0.02, m.hw * 2), [-m.len + i * m.len / 6, 0.002, 0]), '#5a3820'));
      for (const s of [-1, 1]) { l.push(paint(put(block(m.len * 2, 0.12, 0.1), [0, 0.02, s * m.hw]), '#8a5630')); for (const e of [-1, 0, 1]) l.push(paint(put(new THREE.TorusGeometry(0.12, 0.035, 6, 12), [e * (m.len - 0.15), -0.06, s * m.hw], [0, Math.PI / 2, 0]), '#e8c48a')); }
      o.add(joined(l)); o.position.set(m.x, m.y, m.z);
      const g = new THREE.Group(); g.add(o, joined([rock(m.x, m.z, 0.45, m.hw, [[m.y - 0.18, 0.8, 0.5, 0], [m.y - 1.2, 1, 0.8, 0.1], [m.y - 3.4, 0.5, 1, 0.1], [m.y - 4.2, 0.1, 1, 0]], 57, 16)], rockMat()));
      kit.anim.push(() => { o.rotation.z = m.a; });
      return g;
    }
    if (m.type === 'tray') return ride(m, kit);
    return null;
  },
  check(c, i, kit) { // 小さな気球が、通ると上がって灯る
    const g = new THREE.Group(), list = [];
    const at = [[0.15, 0.15], [c.w - 0.15, 0.15]];
    if (i === 0) { at[0] = [0.2, 0.15]; at[1] = [0.2, c.d - 0.15]; }
    for (const [a, b] of at) {
      const x = c.x + a, z = c.z + b, o = new THREE.Group();
      g.add(joined([paint(put(pole(0.07, 0.1, 0.18, 8), [x, c.h + 0.09, z]), '#7a4a24')]));
      const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, emissive: lin('#ff9a3a'), emissiveIntensity: 0 });
      const body = new THREE.Mesh(envelope(SILK[(i + list.length) % 5], i % 5, 12), m); body.scale.setScalar(0.26); o.add(body);
      const cord = new THREE.Mesh(pole(0.008, 0.008, 1, 3), std('wire', {})); g.add(cord);
      const f = new THREE.Mesh(cone(0.06, 0.18, 6), glowMat('flame', '#ffa53a', 3.4)); f.position.y = -0.4; o.add(f); g.add(o);
      list.push({ o, m, cord, f, x, z });
    }
    kit.anim.push((t, w) => {
      const on = w.checkIndex >= i;
      for (const q of list) {
        const want = on ? 1.35 : 0.5; q.y = q.y === undefined ? want : q.y + (want - q.y) * 0.05;
        q.o.position.set(q.x + Math.sin(t * 0.9 + q.x) * 0.05, c.h + q.y, q.z); q.m.emissiveIntensity = on ? 0.55 : 0; q.f.visible = on;
        q.cord.position.set(q.x, c.h + q.y / 2, q.z); q.cord.scale.y = Math.max(0.01, q.y - 0.35);
      }
    });
    return g;
  },
  goal(G, kit) { // じゅうたんの丸い紋と、朝日の光
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const art = canvasTex(512, (c, s) => {
      c.translate(s / 2, s / 2);
      const ring = (R, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); };
      ring(252, '#f3dfae'); ring(236, '#8e2438'); ring(196, '#f3dfae'); ring(184, '#1f5f78');
      for (let i = 0; i < 24; i++) { c.save(); c.rotate(i / 24 * TAU); c.fillStyle = '#e6a03a'; c.beginPath(); c.moveTo(196, -20); c.lineTo(236, 0); c.lineTo(196, 20); c.fill(); c.restore(); }
      for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * TAU); c.fillStyle = i % 2 ? '#ffc94a' : '#f2701c'; c.beginPath(); c.moveTo(70, -30); c.lineTo(178, 0); c.lineTo(70, 30); c.fill(); c.restore(); }
      ring(92, '#f3dfae'); ring(78, '#d8402c'); ring(48, '#ffd45a');
    });
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.55, 48), phys({ map: art, roughness: 0.8 })); pad.rotation.x = -Math.PI / 2; pad.position.set(x, G.h + 0.015, z); pad.receiveShadow = true; g.add(pad);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.05, 8, 60), glowMat('hoop', '#ffcc55', 2)); hoop.rotation.x = Math.PI / 2; hoop.position.set(x, G.h + 0.05, z); g.add(hoop);
    const ray = canvasTex(256, (c, s) => { c.clearRect(0, 0, s, s); const q = rng(3); for (let i = 0; i < 22; i++) { const w = 4 + q() * 16, X = q() * s; const k = c.createLinearGradient(0, 0, 0, s); k.addColorStop(0, 'rgba(255,224,150,0)'); k.addColorStop(1, `rgba(255,224,150,${0.3 + q() * 0.4})`); c.fillStyle = k; c.fillRect(X, 0, w, s); } });
    const beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.62, 3.4, 32, 1, true), new THREE.MeshBasicMaterial({ map: ray, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 }))); beam.position.set(x, G.h + 1.7, z); g.add(beam);
    kit.anim.push((t, w) => { const k = w.done ? 0.8 : 0.28; beam.material.opacity += (k - beam.material.opacity) * 0.04; beam.rotation.y = t * 0.25; });
    return g;
  },
  sky(g, W) { drawSky(g.canvas, 0); },
  build(kit) {
    const g = new THREE.Group(), r = rng(1234), anim = kit.anim;
    anim.push((t, w) => {
      const dt = clamp(t - day.t, 0, 0.1), want = dawnTarget(w), jumped = Math.abs(w.t - day.wt) > 0.5; day.t = t; day.wt = w.t;
      // 時間が飛んだとき(やり直し・早送り)は、空をすぐに合わせる
      day.p = w.t < 0.6 || jumped ? want : day.p + (want - day.p) * (1 - Math.exp(-0.9 * dt));
    });
    valley(g, anim, r); bedrock(g, anim, r); village(g, anim, r); under(g, anim, r); caps(g, anim, r); ropes(g); giants(g, anim); bazaar(g, anim, r); firstBalloon(g, anim); horizon(g, anim, rng(131)); flock(g, anim, r); clouds(g, anim, r);
    kit.base.add(g);
  },
  mood(t, w, env) {
    const p = day.p, { sun, fill, rim, haze, bloom, scene, dust } = env;
    sun.color.copy(tone('#74a4f0', '#ffa888', '#ffe2a4', p)); sun.intensity = 1.5 + 2.1 * S(0.15, 0.9, p);
    // 朝日は低く横から。影が長く伸びる
    const k = S(0.3, 0.75, p); sun.position.set(-18 - 20 * k, 40 - 21 * k, 10 + 12 * k);
    fill.color.copy(tone('#3c70d8', '#c8a0d8', '#a4ceff', p)); fill.groundColor.copy(tone('#1c2c58', '#98686a', '#c8b078', p)); fill.intensity = 0.85 - 0.3 * S(0.2, 0.9, p);
    rim.color.copy(tone('#3a6ae0', '#ff88a8', '#ffe0a0', p));
    haze.color.copy(tone('#1c3668', '#b0809c', '#e4d0b4', p)); haze.near = 8 + 8 * S(0.35, 0.7, p); haze.far = 36 + 23 * S(0.35, 0.7, p);
    if (bloom) bloom.strength = 0.5 - 0.2 * S(0.3, 1, p);
    dust.material.opacity = 0.7;
    direct(w, env);
    POST.uniforms.night.value = 1 - S(0.08, 0.5, p); POST.uniforms.gold.value = S(0.6, 1, p);
    const sky = scene.background?.image;
    if (sky?.getContext) { const q = Math.round(p * 40); if (sky.dawn !== q) { sky.dawn = q; drawSky(sky, q / 40); scene.background.needsUpdate = true; } }
  },
};

const rockMatPlain = () => std('doorstone', { vertexColors: true, roughness: 0.95, bumpMap: grain(), bumpScale: 3 });

// 乗る気球。かごの上に大きな布と炎
function ride(m, kit) {
  const o = new THREE.Group(), hw = m.hw, hd = m.hd, H = m.wall;
  const weave = canvasTex(256, (c, s) => {
    c.fillStyle = '#a86c34'; c.fillRect(0, 0, s, s);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { c.fillStyle = (i + j) % 2 ? '#d69a52' : '#8a5526'; c.fillRect(i * 16 + 1, j * 16 + 2, 14, 12); c.fillStyle = 'rgba(255,225,170,.45)'; c.fillRect(i * 16 + 2, j * 16 + 3, 12, 3); }
  });
  const wicker = std('wicker', { map: weave, bumpMap: weave, bumpScale: 3, roughness: 0.8 });
  const floor = shade(new THREE.Mesh(block(hw * 2, 0.14, hd * 2), wicker)); floor.position.y = -0.07; o.add(floor);
  const side = (w, d, h) => {
    const s = new THREE.Group(), body = shade(new THREE.Mesh(block(w, h, d), wicker)); body.position.y = h / 2; s.add(body);
    const rim = shade(new THREE.Mesh(block(w + 0.08, 0.1, d + 0.08), std('brim', { color: '#e0ac66', roughness: 0.6 }))); rim.position.y = h; s.add(rim);
    return s;
  };
  // 手前の壁は低くして、玉が見えるようにする
  for (const s of [-1, 1]) { const e = side(0.1, hd * 2, s > 0 ? 0.22 : H * 0.7); e.position.x = s * (hw + 0.05); o.add(e); }
  const gates = { s: side(hw * 2, 0.1, 0.24), n: side(hw * 2, 0.1, 0.42) };
  gates.s.position.z = hd + 0.05; gates.n.position.z = -hd - 0.05; o.add(gates.s, gates.n);
  const outer = []; // かごの下側と砂袋
  outer.push(paint(put(block(hw * 2 + 0.1, 0.4, hd * 2 + 0.1), [0, -0.34, 0]), '#7a4a22'));
  for (const [a, b] of [[-1, 1], [1, 1], [1, -1]]) outer.push(paint(put(orb(0.17), [a * (hw + 0.16), -0.34, b * (hd * 0.6)], null, [1, 1.3, 1]), '#d9c48e'), paint(put(pole(0.012, 0.012, 0.4, 4), [a * (hw + 0.14), -0.02, b * (hd * 0.6)]), '#4a3020'));
  o.add(joined(outer));
  const top = new THREE.Group(), env = shade(new THREE.Mesh(envelope(['#e2484a', '#f9e4bb'], 4, 24, true), stitched('ridesilk'))); env.scale.setScalar(1.65); top.add(env);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 6, 24), std('brim', {})); collar.rotation.x = Math.PI / 2; collar.position.y = -2.18; top.add(collar);
  o.add(top);
  const glare = fx(new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }))); glare.rotation.set(0, Math.PI / 4, 0); o.add(glare);
  const cords = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const c = new THREE.Mesh(pole(0.028, 0.028, 1, 4), std('wire', {})); o.add(c); return { c, a: new THREE.Vector3(a * hw, H * 0.6, b * hd), b: new THREE.Vector3(a * 0.33, 0, b * 0.33) }; });
  const burner = shade(new THREE.Mesh(pole(0.22, 0.18, 0.16, 10), kit.steel)); o.add(burner);
  const flame = new THREE.Mesh(cone(0.24, 1, 10), glowMat('burn', '#ff9a2a', 4)); const core = new THREE.Mesh(cone(0.1, 0.7, 8), glowMat('burncore', '#fff0b0', 4)); o.add(flame, core);
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), end = new THREE.Vector3();
  kit.anim.push((t, w) => {
    o.position.set(m.px, m.py, m.pz);
    gates.s.visible = m.open !== 's'; gates.n.visible = m.open !== 'n';
    const rise = 3.9 + 1.1 * m.s;
    const mouth = rise - 2.18, swell = 1 + 0.24 * cine.up; // 見上げる間は布を大きくふくらませる
    env.scale.setScalar(1.65 * swell); collar.position.y = -2.18 * swell; top.position.set(0, mouth + 2.18 * swell, 0); top.rotation.y = 0.3;
    for (const q of cords) { end.copy(q.b); end.y = mouth; d.copy(end).sub(q.a); q.c.position.copy(q.a).addScaledVector(d, 0.5); q.c.scale.y = d.length(); q.c.quaternion.setFromUnitVectors(up, d.normalize()); }
    burner.position.set(0, mouth - 0.6, 0);
    const burning = m.going > 0 ? 1 : 0.28, puff = burning * (0.8 + 0.2 * Math.sin(t * 31) + 0.35 * Math.max(0, Math.sin(t * 5)));
    flame.scale.set(puff, puff * 1.1, puff); flame.position.set(0, mouth - 0.52 + 0.5 * puff, 0); core.scale.copy(flame.scale); core.position.set(0, mouth - 0.52 + 0.35 * puff, 0.02);
    env.material.emissiveIntensity = 0.02 + burning * 0.06 * (1 - S(0.5, 1, day.p)) + cine.up * (0.28 + 0.12 * Math.max(0, Math.sin(t * 5)));
    // 布のふちから朝日がもれる
    glare.visible = cine.up > 0.02; glare.material.opacity = cine.up * 0.9;
    glare.position.set(-2.6, rise + 0.5, -4.4);
  });
  return o;
}
