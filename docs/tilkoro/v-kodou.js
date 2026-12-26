// 体の中の旅を、ガラス細工と珊瑚と和紙の灯りで描く
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng, phys } from 'tilkoro/scene.js';

const K = globalThis.kodou, TAU = Math.PI * 2, GROUND = -7;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
const beatOf = (t, T) => { const c = (t / T) % 1; return Math.exp(-c * 9); };

// 場所ごとの色。床の2色、ふち、地の色
const PAL = {
  finger: ['#ffe9f0', '#f7c9da', '#8fd8d4', '#9a7fc4'],
  current: ['#ffc9a8', '#ff9f8c', '#ffd66e', '#b0506e'],
  heart: ['#fff0d8', '#ffd0b0', '#ffb45e', '#8c4f7a'],
  lung: ['#dcfff4', '#a5ecdd', '#7ac8ff', '#2f7f93'],
  nerve: ['#5a64c8', '#444a9e', '#66f0ff', '#141846'],
  brain: ['#e6d4ff', '#c3a8f2', '#ffcf6a', '#41307a'],
  sleep: ['#8fa0e8', '#7486d0', '#cfd8ff', '#1b2458'],
  dream: ['#c9f2a8', '#a2de98', '#ffb7d2', '#7fa8d8'],
};

// ───── 形の小道具
const O = new THREE.Object3D(), C = new THREE.Color();
const place = (p, r = [0, 0, 0], s = 1) => { O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const tint = (g, color) => { const c = lin(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const ball = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
const rod = (a, b, r0, r1 = r0, seg = 6) => {
  const va = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(va), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, true);
  g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return g;
};
const fx = (o) => { o.userData.fx = true; o.castShadow = false; o.receiveShadow = false; return o; };
const flatGeo = (g) => (g.index ? g.toNonIndexed() : g);
const joined = (list, m, shadow = false) => { const o = new THREE.Mesh(mergeGeometries(list.map((g) => { const q = flatGeo(g); if (!q.attributes.color) tint(q, '#ffffff'); return q; })), m); o.castShadow = shadow; o.receiveShadow = true; return o; };
const many = (geo, m, list) => {
  const o = new THREE.InstancedMesh(geo, m, list.length);
  list.forEach((q, i) => { o.setMatrixAt(i, place(q.p, q.r, q.s)); if (q.c) o.setColorAt(i, C.set(q.c)); }); o.castShadow = false; o.computeBoundingSphere(); return o;
};

// ───── 材料。頂点の色で光らせるガラス
const lit = (o, k) => {
  const m = phys(Object.assign({ vertexColors: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.15 }, o));
  const own = { value: k }; m.userData.glow = own;
  m.onBeforeCompile = (sh) => { sh.uniforms.glow = own; sh.fragmentShader = 'uniform float glow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * glow;'); };
  return m;
};
let cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
const dapple = () => once('dapple', () => canvasTex(512, (g, s) => {
  g.fillStyle = '#e9e4ee'; g.fillRect(0, 0, s, s); const r = rng(5);
  for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s, q = 6 + r() * 30; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const G = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); G.addColorStop(0, 'rgba(255,255,255,.75)'); G.addColorStop(0.75, 'rgba(255,255,255,.18)'); G.addColorStop(0.9, 'rgba(120,100,150,.16)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.arc(x + dx, y + dy, q, 0, TAU); g.fill(); } }
}));
const FLOOR = () => once('floor', () => lit({ map: dapple(), roughness: 0.45, clearcoat: 0.4 }, 0.02));
const SIDE = () => once('side', () => lit({ side: THREE.DoubleSide, roughness: 0.3 }, 0.03));
const CLOUD = () => once('cloud', () => lit({ roughness: 0.95, clearcoat: 0 }, 0.2));
const GLASS = () => once('glass', () => lit({ transparent: true, opacity: 0.62, depthWrite: false, roughness: 0.05 }, 0.22));
const SOLID = () => once('solid', () => lit({ roughness: 0.35 }, 0.06));
const LAMP = () => once('lamp', () => lit({ roughness: 0.6, clearcoat: 0 }, 0.45));
const GLOW = () => once('glowm', () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));

// 光の玉(ぼかし)の板
const halo = (color, size, strength = 0.8) => {
  const t = once('halo', () => canvasTex(128, (g, s) => { const G = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.35, 'rgba(255,255,255,.35)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, s, s); }));
  const o = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, opacity: strength, depthWrite: false, blending: THREE.AdditiveBlending }))); o.scale.setScalar(size); return o;
};

// ───── 道の色
const zonePal = (p) => PAL[K.zoneOf(p[0], p[1], p[2])];
const SKIN = {
  stream: ['finger', 0], river: ['current', 0], gate0: ['heart', 1], gate1: ['heart', 1], heart: ['heart', 0],
  bubble: ['lung', 0], lungway: ['lung', 0], nerve: ['nerve', 0],
};
const paintSheet = (s, u, v, p) => {
  const key = s.skin, pal = PAL[SKIN[key]?.[0] || 'heart'], edge = Math.abs(v - 0.5) * 2, c = new THREE.Color(pal[0]);
  if (key === 'heart') { const ring = Math.pow(Math.max(0, Math.sin(v * Math.PI * 9)), 6); c.set(pal[1]).lerp(C.set(pal[0]), 0.5 + 0.5 * Math.sin(u * Math.PI * 24)).lerp(C.set(pal[2]), ring); if (v > 0.93) c.set('#ff7f6e'); return c; }
  if (key === 'bubble') { c.set(pal[1]).lerp(C.set(pal[0]), 0.5 + 0.5 * Math.sin(u * Math.PI * 16) * Math.sin(v * Math.PI * 6)); if (v > 0.9) c.set(pal[2]); return c; }
  if (key.startsWith('gate')) { const k = Math.abs(v - 0.5) < 0.12 ? 1 : 0; c.set(key === 'gate0' ? '#ff9aa8' : '#ffc070').lerp(C.set('#fff3d0'), k); if (Math.sin(u * Math.PI * 8) > 0.9) c.lerp(C.set('#fff'), 0.6); return c; }
  c.set(pal[0]).lerp(C.set(pal[1]), ease(0.15, 0.85, edge) + 0.2 * Math.sin(u * 40 + v * 9));
  if (edge > 0.8) c.set(pal[2]);
  if (key === 'nerve' && edge < 0.14) c.set('#9ff6ff');
  if ((key === 'river' || key === 'stream') && Math.sin(u * 70 + Math.sin(v * 6) * 2) > 0.95) c.lerp(C.set('#ffffff'), 0.7);
  return c;
};

// ───── 地面。場所で色が移る、ゆるい波の薄明かり
const STOPS = [[0, 'finger'], [17, 'current'], [27, 'heart'], [42, 'lung'], [58, 'nerve'], [73, 'brain'], [83, 'sleep'], [93, 'dream']];
const groundColor = (x, z) => {
  const k = x + Math.max(0, 14 - Math.abs(x - 24)) * 0 + (x < 32 && z > 15 ? (z - 15) * 0.6 : 0);
  let i = 0; while (i < STOPS.length - 1 && k > STOPS[i + 1][0]) i++;
  const a = STOPS[i], b = STOPS[Math.min(i + 1, STOPS.length - 1)], f = a === b ? 0 : ease(0.25, 1, (k - a[0]) / (b[0] - a[0]));
  return new THREE.Color(PAL[a[1]][3]).lerp(C.set(PAL[b[1]][3]), f);
};

function ground(kit, add) {
  const g = new THREE.PlaneGeometry(240, 200, 96, 80).rotateX(-Math.PI / 2); g.translate(48, GROUND, 24);
  const P = g.attributes.position, col = new Float32Array(P.count * 3), uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), h = Math.sin(x * 0.23 + z * 0.11) * Math.sin(z * 0.19 - x * 0.07);
    P.setY(i, GROUND + h * 1.3); const c = groundColor(x, z).multiplyScalar(0.8 + h * 0.35); col.set([c.r, c.g, c.b], i * 3); uv.setXY(i, x / 9, z / 9);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, lit({ map: dapple(), roughness: 0.55, clearcoat: 0.1 }, 0.05)); o.receiveShadow = true; add(o);
  // 遠くまで続く脈の光
  const top = g.clone(), U = top.attributes.uv, Q = top.attributes.position;
  for (let i = 0; i < Q.count; i++) U.setXY(i, (Q.getX(i) + 40) / 176, 1 - (Q.getZ(i) + 56) / 140);
  const veins = fx(new THREE.Mesh(top, new THREE.MeshBasicMaterial({ map: veinTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); veins.position.y = 0.06; add(veins);
  kit.anim.push((t, w) => { veins.material.opacity = 0.75 + 0.25 * beatOf(w.t, K.PERIOD[K.zoneOf(w.ball.x, w.ball.y, w.ball.z)]); });
}

function veinTex() {
  const t = canvasTex(2048, (g, n) => {
    const r = rng(41), k = n / 176, at = (x, z) => [(x + 40) * k, (z + 56) / 140 * n];
    const colors = [[14, '#ff9fc4'], [30, '#ffb070'], [46, '#ff8a9a'], [60, '#6fe8ff'], [72, '#8a9cff'], [84, '#ffd27a'], [999, '#b8c8ff']], col = (x) => colors.find((c) => x < c[0])[1];
    const pool = (x, z, q, c) => { const [u, v] = at(x, z), G = g.createRadialGradient(u, v, 0, u, v, q * k); G.addColorStop(0, c + '4a'); G.addColorStop(1, c + '00'); g.fillStyle = G; g.fillRect(u - q * k, v - q * k, q * k * 2, q * k * 2); };
    for (let i = 0; i < 90; i++) { const x = -30 + r() * 150, z = -40 + r() * 110; pool(x, z, 3 + r() * 8, col(x)); }
    g.lineCap = 'round';
    const branch = (x, z, a, len, w, d) => {
      const nx = x + Math.cos(a) * len, nz = z + Math.sin(a) * len, c = col(x), p = at(x, z), q = at(nx, nz), m = at((x + nx) / 2 + (r() - 0.5) * len * 0.7, (z + nz) / 2 + (r() - 0.5) * len * 0.7);
      for (const [wide, alpha] of [[w * 5, '38'], [w * 1.2, 'e0']]) { g.strokeStyle = c + alpha; g.lineWidth = wide * k; g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(...m, ...q); g.stroke(); }
      if (!d) { g.fillStyle = '#fff4e0aa'; g.beginPath(); g.arc(...q, 0.18 * k, 0, TAU); g.fill(); return; }
      for (const s of [-1, 1]) branch(nx, nz, a + s * (0.35 + r() * 0.55), len * (0.66 + r() * 0.14), w * 0.66, d - 1);
    };
    for (let i = 0; i < 34; i++) { const x = -20 + (i % 9) * 15 + r() * 8, z = -28 + Math.floor(i / 9) * 26 + r() * 14; branch(x, z, r() * TAU, 5 + r() * 4, 0.42, 4); }
  });
  return t;
}

// 広い床に敷く絵。升目の高さのまま、少しだけ上に重ねる
function rug(add, x0, z0, w, d, height, tex, box = [x0, z0, w, d]) {
  const g = new THREE.PlaneGeometry(w, d, w, d).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, height(x, z) + 0.05); uv.setXY(i, (x - box[0]) / box[2], 1 - (z - box[1]) / box[3]); }
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: lin('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.12 })); o.receiveShadow = true; add(o);
}

function floors(kit, add) {
  const r = rng(12);
  const paint = (w, d, draw) => canvasTex(1024, (g, s) => { g.save(); g.scale(s / w, s / d); draw(g); g.restore(); });
  const disc = (g, x, y, q, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); };
  // 記憶の森: 紺の敷物に、枝分かれする金の道と、灯りを囲む輪
  rug(add, 68, 38, 12, 12, () => 3.6, paint(12, 12, (g) => {
    g.fillStyle = '#4a2f86'; g.fillRect(0, 0, 12, 12);
    for (let i = 0; i < 90; i++) disc(g, r() * 12, r() * 12, 0.15 + r() * 0.7, ['rgba(255,150,200,.14)', 'rgba(120,200,255,.14)', 'rgba(20,10,60,.2)'][i % 3]);
    g.lineCap = 'round';
    const branch = (x, y, a, len, w, n) => { const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len; g.strokeStyle = '#ffd98a'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + nx) / 2 + (r() - 0.5) * len * 0.6, (y + ny) / 2 + (r() - 0.5) * len * 0.6, nx, ny); g.stroke(); if (!n) { disc(g, nx, ny, 0.09, '#fff2c8'); return; } for (const k of [-1, 1]) branch(nx, ny, a + k * (0.4 + r() * 0.5), len * 0.72, w * 0.65, n - 1); };
    branch(0, 6, 0, 2.2, 0.16, 4); branch(6, 12, -1.6, 1.8, 0.11, 3); branch(7, 0, 1.7, 1.8, 0.11, 3);
    for (const [x, y, c] of [[4.5, 2.5, '#ffd27a'], [7.5, 9.3, '#ff9fc0'], [9.5, 2.8, '#8ff0d8']]) for (const q of [0.75, 1.05, 1.35]) { g.strokeStyle = c; g.lineWidth = 0.07; g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); }
    g.strokeStyle = '#c9a8ff'; g.lineWidth = 0.28; g.strokeRect(0.3, 0.3, 11.4, 11.4);
  }));
  // 夢の草原: まだらの草に、昼のかけっこの白い線と花の輪
  const meadow = paint(24, 20, (g) => {
    const dawn = g.createLinearGradient(2, 2, 22, 18); for (const [k, q] of [[0, '#27707e'], [0.35, '#3f9c88'], [0.65, '#80c474'], [1, '#d4e27c']]) dawn.addColorStop(k, q); g.fillStyle = dawn; g.fillRect(0, 0, 24, 20);
    for (let i = 0; i < 420; i++) disc(g, r() * 24, r() * 20, 0.2 + r() * 1.1, ['rgba(190,235,150,.16)', 'rgba(30,90,120,.18)', 'rgba(255,230,150,.12)', 'rgba(120,150,230,.14)'][i % 4]);
    g.lineCap = 'round';
    const track = () => { g.beginPath(); g.moveTo(5, 8); g.bezierCurveTo(8, 9, 9, 16, 13, 16); g.lineTo(21, 16); };
    g.strokeStyle = '#f3d6a8'; g.lineWidth = 2.6; track(); g.stroke();
    g.strokeStyle = '#fff8e8'; g.lineWidth = 0.14; g.setLineDash([0.6, 0.55]); track(); g.stroke(); g.setLineDash([]);
    for (let k = 0; k < 26; k++) { const x = 1 + r() * 22, y = 1 + r() * 18, c = ['#ffd0e2', '#fff3b0', '#d8e4ff', '#ffb59a'][k % 4]; for (let i = 0; i < 6; i++) disc(g, x + Math.cos(i * TAU / 6) * 0.26, y + Math.sin(i * TAU / 6) * 0.26, 0.17, c); disc(g, x, y, 0.14, '#ffc94a'); }
  });
  const box = [80, 36, 24, 20], hill = (x, z) => -1 + 0.22 * Math.max(0, Math.sin(x * 0.8) * Math.sin(z * 0.8)) * (z < 49 ? 1 : 0);
  rug(add, 80, 36, 14, 20, hill, meadow, box); rug(add, 94, 36, 10, 13, hill, meadow, box);
  rug(add, 94, 49, 5, 6, (x) => -1 + (x - 94) / 5 * 0.45, meadow, box); rug(add, 94, 55, 10, 1, () => -1, meadow, box);
  // 神経の入口: 星図の敷石
  rug(add, 50, 42, 4, 4, () => 4.8, paint(4, 4, (g) => {
    g.fillStyle = '#2f6f9a'; g.fillRect(0, 0, 4, 4);
    g.strokeStyle = '#9ff6ff'; g.lineWidth = 0.05; for (const q of [0.6, 1.2, 1.8]) { g.beginPath(); g.arc(2, 2, q, 0, TAU); g.stroke(); }
    for (let i = 0; i < 26; i++) disc(g, r() * 4, r() * 4, 0.03 + r() * 0.07, i % 3 ? '#e8fdff' : '#ffe98a');
  }));
}

// 床の側面は、灯りの窓が並ぶ色紙の帯
const WALL = { main: ['#b4527e', '#ffcf8a'], petal: ['#9a4f92', '#ffc0d8'], cloth: ['#2e7f8e', '#c8fff0'], lawn: ['#3b3478', '#ffe9a0'] };
function wall(base, dot) {
  const map = canvasTex(256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + (j % 2) / 2) * s / 4, y = (j + 0.5) * s / 4; for (const dx of [0, s]) { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.beginPath(); g.arc(x + dx, y + 12, 24, Math.PI, 0); g.stroke(); g.fillStyle = dot; g.beginPath(); g.arc(x + dx, y + 8, 5, 0, TAU); g.fill(); } }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.5, emissive: lin('#ffffff'), emissiveMap: map, emissiveIntensity: 0.18 });
}

// 夢の草原を囲むもの。虹、雲の海、丸い丘、大きな花、眠る羊
function dreamland(kit, add) {
  const r = rng(23), solid = [], lamp = [];
  const cloud = (x, y, z, q, c) => { for (const [dx, dy, dz, k] of [[0, 0, 0, 1], [1, -0.15, -0.3, 0.75], [-1, -0.2, 0.3, 0.7], [0.3, 0.45, 0.1, 0.65], [-0.2, -0.1, 1, 0.6]]) solid.push(tint(put(ball(q * k, 10, 8), [x + dx * q, y + dy * q, z + dz * q], [0, 0, 0], [1, 0.62, 1]), c)); };
  for (let i = 0; i < 16; i++) { const u = i / 15; cloud(82 + u * 25 + r(), -4 - r(), 58.5 + r() * 3, 1 + r() * 0.8, ['#e4dcff', '#ffe2ee', '#d4e8ff'][i % 3]); }
  for (let i = 0; i < 9; i++) cloud(107 + r() * 3, -4 - r(), 36 + i * 2.6, 1 + r() * 0.8, ['#ffe2ee', '#e4dcff', '#d4e8ff'][i % 3]);
  for (const [x, z, q, c] of [[82, 32, 3.4, '#7a86c8'], [89, 30, 4.2, '#9a8ccc'], [103, 31, 3.6, '#6c90c0'], [109, 38, 3, '#a896d0']]) solid.push(tint(put(ball(q, 24, 16), [x, -4.2, z], [0, 0, 0], [1, 0.8, 1]), c));
  // 大きな花は柵のきわに
  for (const [x, z, h, c] of [[81, 54.8, 1.7, '#ff9fc0'], [84.5, 55.2, 1.1, '#fff0a0'], [88, 55, 1.4, '#b8c8ff'], [103.2, 37, 1.9, '#ffb59a'], [103, 41.5, 1.2, '#ff9fc0'], [96, 36.8, 1.5, '#fff0a0'], [87, 36.8, 1.3, '#c8b0ff']]) {
    solid.push(tint(rod([x, -1, z], [x, h - 1, z], 0.06), '#4f9e62'));
    for (let i = 0; i < 6; i++) solid.push(tint(put(ball(0.3, 9, 7), [x + Math.cos(i * TAU / 6) * 0.33, h - 1, z + Math.sin(i * TAU / 6) * 0.33], [0, -i * TAU / 6, 0], [1.2, 0.3, 0.7]), c));
    lamp.push(tint(put(ball(0.2, 10, 8), [x, h - 0.95, z]), '#ffd34a'));
  }
  for (const [x, z] of [[84, 39], [100.5, 38.5], [83.5, 51.5]]) {
    for (const [dx, dy, dz, k] of [[0, 0, 0, 0.5], [0.35, 0.1, -0.2, 0.38], [-0.35, 0, 0.2, 0.36], [0, 0.25, 0.2, 0.34]]) solid.push(tint(put(ball(k, 12, 9), [x + dx, -0.55 + dy, z + dz]), '#fffaf4'));
    solid.push(tint(put(ball(0.25, 12, 9), [x + 0.5, -0.45, z + 0.35]), '#8a6a8a'));
    for (const d of [-1, 1]) solid.push(tint(put(ball(0.09, 8, 6), [x + 0.45 + d * 0.2, -0.3, z + 0.35 - d * 0.15], [0, 0, 0], [1, 0.6, 1.6]), '#8a6a8a'));
  }
  // ふちを雲と花でくずして、空に浮かぶ島にする
  const puffs = [], puff = (x, y, z, q, c) => puffs.push(tint(put(ball(q, 9, 7), [x, y, z], [0, r() * 3, 0], [1.1, 0.56, 1.1]), c)), TINTS = ['#e8e4ff', '#ffe4ef', '#d4e6ff', '#fff2e8'];
  for (const [x0, z0, x1, z1, nx, nz] of [[80, 56, 104, 56, 0, 1], [104, 36, 104, 56, 1, 0], [80, 36, 104, 36, 0, -1], [80, 50, 80, 56, -1, 0]]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    for (let i = 0; i < len * 1.5; i++) {
      const u = (i + r()) / (len * 1.5), out = r() * 1.5, q = 0.6 + r() * 1.1, x = mix(x0, x1, u) + nx * out, z = mix(z0, z1, u) + nz * out;
      puff(x, -1.35 - q * 0.45 - r() * 0.5, z, q, TINTS[i % 4]);
      if (i % 3 === 0) { const h = -1 - r() * 0.4; lamp.push(tint(put(ball(0.16, 7, 5), [x, h, z]), ['#ffd0e2', '#fff3b0', '#d8e4ff'][i % 3])); for (let k = 0; k < 5; k++) lamp.push(tint(put(ball(0.17, 6, 4), [x + Math.cos(k * TAU / 5) * 0.24, h - 0.04, z + Math.sin(k * TAU / 5) * 0.24], [0, 0, 0], [1, 0.45, 1]), ['#ff9fc0', '#ffb59a', '#c8b0ff'][(i / 3) % 3])); }
    }
  }
  for (const [x, z] of [[104, 56], [104, 36], [80, 56], [97, 56.4], [104.4, 46]]) for (const [dx, dz, q] of [[0, 0, 1.5], [0.9, -0.5, 1], [-0.7, 0.8, 1.1]]) puff(x + dx, -1.6 - q * 0.15, z + dz, q, TINTS[Math.floor(r() * 4)]);
  // 島の底
  for (const [x, z, q] of [[86, 46, 5], [96, 46, 7], [97, 39, 4], [92, 52, 4.5]]) solid.push(tint(put(ball(q, 16, 10), [x, -2.6 - q * 0.3, z], [0, 0, 0], [1.2, 0.42, 1]), '#9c8cc8'));
  // 奥に、眠る人の横顔のような丘。まくらと髪とかけ布で、寝顔と分かるようにする
  const face = new THREE.Shape(), pts = [[1.1, 1.3], [2.1, 2.2], [3.2, 2.35], [4.0, 2.05], [4.6, 2.55], [5.1, 2.95], [5.4, 2.3], [5.75, 2.35], [5.95, 2.05], [6.25, 2.15], [6.45, 1.75], [6.95, 1.8], [7.4, 1.15], [8, 0]];
  face.moveTo(1.2, 0); face.lineTo(...pts[0]); face.splineThru(pts.slice(1).map((p) => new THREE.Vector2(...p))); face.lineTo(1.2, 0);
  const skin = tint(new THREE.ExtrudeGeometry(face, { depth: 0.6, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.3, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -0.3), '#ffe8e4');
  const at = (u, v, z = 0) => [u - 5.5, v, z], body = [], line = [], soft = [skin.translate(-5.5, 0, 0)];
  for (const [u, v, q] of [[1.5, 1.7, 0.85], [2.2, 2.1, 0.6], [1.0, 1.0, 0.95], [0.3, 0.6, 0.8], [1.9, 0.9, 0.7]]) body.push(tint(put(ball(q, 16, 12), at(u, v, -0.1), [0, 0, 0], [1.15, 0.9, 0.8]), '#4a3c92'));
  for (const [u, q] of [[-0.1, 1.1], [1.3, 1.2], [2.9, 1.1], [4.3, 0.9]]) soft.push(tint(put(ball(q, 14, 10), at(u, -0.05, 0.25), [0, 0, 0], [1.2, 0.5, 1]), '#fbf6ff'));
  for (const [u, v, q] of [[8.6, 0.3, 1.9], [10.4, 0.1, 1.5], [7.6, -0.1, 1.2]]) body.push(tint(put(ball(q, 24, 14), at(u, v), [0, 0, 0], [1.15, 0.8, 0.75]), q > 1.6 ? '#6fb8c8' : '#8a9ae0'));
  for (let i = 0; i < 14; i++) { const u = 7.6 + r() * 3.4, v = 0.3 + r() * 1.2; line.push(tint(put(ball(0.13, 7, 5), at(u, v, 1.35 - Math.abs(u - 8.8) * 0.2 - v * 0.15)), ['#ffd0e2', '#fff3b0', '#ffffff'][i % 3])); }
  const eye = Array.from({ length: 9 }, (_, i) => at(3.35 + i * 0.11, 1.45 - 0.22 * Math.sin((i / 8) * Math.PI), 0.66));
  for (let i = 0; i < 8; i++) line.push(tint(rod(eye[i], eye[i + 1], 0.07), '#3a2c66'));
  for (const i of [1, 4, 7]) line.push(tint(rod(eye[i], [eye[i][0] + (i - 4) * 0.06, eye[i][1] - 0.24, 0.66], 0.035), '#3a2c66'));
  line.push(tint(put(ball(0.34, 14, 10), at(4.15, 0.85, 0.55), [0, 0, 0], [1.2, 0.75, 0.25]), '#ff9ab0'), tint(rod(at(5.05, 2.15, 0.66), at(5.62, 2.12, 0.66), 0.075), '#e86a8a'));
  const sleeper = new THREE.Group();
  sleeper.add(joined(body, SOLID()), joined(soft, LAMP()), joined(line, SOLID())); sleeper.position.set(96.4, -1.05, 41.6); sleeper.rotation.y = Math.PI / 4; sleeper.scale.setScalar(0.95); add(sleeper);
  kit.anim.push((t, w) => { sleeper.scale.y = 0.95 + 0.03 * Math.sin(w.t * 1.6); });
  // 旅で出会った心臓と泡と光の粒が、空に小さく浮かぶ
  const memo = [];
  for (const [i, [x, y, z]] of [[84, 1.6, 37], [101, 3.4, 40], [106, 1.8, 50], [92, 2.8, 36], [80.5, 1.8, 55]].entries()) {
    const g = new THREE.Group();
    if (i % 2 === 0) { const h = new THREE.Mesh(heartGeo(), heartMat()); h.scale.setScalar(0.42); h.rotation.y = Math.PI / 4; g.add(h, halo('#ff6a80', 2.4, 0.35)); }
    else for (const [dx, dy, q] of [[0, 0, 0.6], [0.75, 0.4, 0.38], [-0.5, 0.65, 0.28]]) g.add(fx(new THREE.Mesh(tint(put(ball(q, 14, 10), [dx, dy, 0]), '#a8e6ff'), GLASS())));
    g.position.set(x, y, z); add(g); memo.push({ g, y, i });
  }
  const sparks = Array.from({ length: 30 }, () => { const s = halo(['#fff0a0', '#8ff2ff', '#ffb0c8'][Math.floor(r() * 3)], 0.4 + r() * 0.5, 0.8); s.position.set(81 + r() * 25, 0.6 + r() * 3.5, 35 + r() * 12); add(s); return { s, y: s.position.y, a: r() * TAU }; });
  kit.anim.push((t) => { memo.forEach((q) => { q.g.position.y = q.y + 0.25 * Math.sin(t * 0.8 + q.i * 2); }); sparks.forEach((q) => { q.s.position.y = q.y + 0.3 * Math.sin(t + q.a); }); });
  add(joined(solid, SOLID()), joined(lamp, LAMP()), joined(puffs, CLOUD()));
  // 夢の灯籠。ゴールすると一斉に空へ
  const sky = Array.from({ length: 26 }, (_, i) => ({ x: i < 13 ? 84 + i * 1.8 : 106 + r() * 2, z: i < 13 ? 58 + r() * 2 : 36 + (i - 13) * 1.8, a: r(), c: ['#ffd27a', '#ffa8b8', '#fff0c0'][i % 3] }));
  const o = fx(many(tint(ball(0.34, 10, 8).scale(1, 1.3, 1), '#ffffff'), LAMP(), sky.map((q) => ({ p: [q.x, 0, q.z], c: q.c })))); o.frustumCulled = false; add(o);
  let lift = 0, last = 0;
  kit.anim.push((t, w) => { const dt = clamp(w.t - last, 0, 0.1); last = w.t; lift = w.kd?.arrived ? lift + dt : 0; sky.forEach((q, i) => { const c = (q.a + t * 0.05 + lift * 0.25) % 1; o.setMatrixAt(i, place([q.x + Math.sin(t * 0.7 + i) * 0.4, -2.5 + c * 7, q.z], [0, 0, Math.sin(t + i) * 0.12], Math.sin(c * Math.PI) * 1.2)); }); o.instanceMatrix.needsUpdate = true; });
}

// 枝分かれする珊瑚。根元から枝を伸ばし、先に玉を置く
function coral(list, tips, r, at, h, color, tipColor, depth = 3) {
  const grow = (p, dir, len, w, d) => {
    const q = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
    list.push(tint(rod(p, q, w, w * 0.62, 5), color));
    if (!d) { tips.push({ p: q, s: w * 2.6 + 0.08, c: tipColor }); return; }
    for (let i = 0; i < 2 + (d > 2 ? 1 : 0); i++) {
      const a = r() * TAU, v = [dir[0] + Math.cos(a) * 0.75, dir[1] + 0.35, dir[2] + Math.sin(a) * 0.75], n = Math.hypot(...v);
      grow(q, v.map((k) => k / n), len * (0.68 + r() * 0.16), w * 0.62, d - 1);
    }
  };
  grow(at, [0, 1, 0], h * 0.42, h * 0.055, depth);
}

// 指先の大きな渦の模様と、並んで流れる赤い粒、遠くの心臓へ枝分かれする川
function headwater(kit, add) {
  const whorl = canvasTex(1024, (g, n) => {
    const G = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [k, q] of [[0, '#ffd9e4'], [0.55, '#e59ac0'], [1, '#7a5aa8']]) G.addColorStop(k, q); g.fillStyle = G; g.fillRect(0, 0, n, n);
    g.lineCap = 'round'; const r = rng(8);
    for (let i = 1; i <= 15; i++) {
      const q = i * n / 34, gap = r() * TAU; g.strokeStyle = i % 3 ? 'rgba(255,248,240,.95)' : 'rgba(160,255,240,.95)'; g.lineWidth = n / 95; g.beginPath();
      for (let k = 0; k <= 90; k++) { const a = gap + (k / 90) * TAU * 0.93, w = 1 + 0.07 * Math.sin(a * 3 + i * 0.7), x = n / 2 + Math.cos(a) * q * w * 0.86 + i * 3, y = n / 2 + Math.sin(a) * q * w * 1.08 - (Math.sin(a) < 0 ? i * 4 : 0); k ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  });
  const dome = new THREE.SphereGeometry(1, 56, 14, 0, TAU, 0, Math.PI / 2).scale(9, 4.6, 9), P = dome.attributes.position, uv = dome.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, 0.5 + P.getX(i) / 18, 0.5 - P.getZ(i) / 18);
  const o = new THREE.Mesh(dome, new THREE.MeshStandardMaterial({ map: whorl, roughness: 0.3, emissive: lin('#ffffff'), emissiveMap: whorl, emissiveIntensity: 0.22 })); o.position.set(0.5, 3.3, -1); add(o);
  // 赤い粒の列。玉と同じ向きに進む
  const curve = new THREE.CatmullRomCurve3([[1.8, 8.7, 0], [5, 8.4, 0.6], [8, 8, 3], [11, 7.6, 4.2], [14.6, 7.2, 4], [19, 6.8, 4.2]].map((p) => new THREE.Vector3(...p)));
  const list = Array.from({ length: 52 }, (_, i) => ({ u: Math.floor(i / 2) / 26, off: (i % 2 ? 1 : -1) * 1.85 }));
  const grains = many(tint(ball(1, 10, 8).scale(1, 0.55, 1), '#ffffff'), LAMP(), list.map(() => ({ p: [0, 0, 0], s: 0.2, c: '#e62a48' }))); grains.frustumCulled = false; add(grains);
  // 枝分かれの川。奥の心臓の灯りで一つになる
  const beacon = [-3, 7, -11], tubes = [], flows = [];
  for (const [pts, q] of [
    [[[4, 5, -5], [3, 4, -8], [0, 4.5, -10], beacon], 0.55],
    [[[9, 4, -1], [9, 2, -8], [3, 2.5, -13], beacon], 0.4],
    [[[-7, 4.5, -3], [-11, 3, -7], [-10, 4, -12], beacon], 0.4],
    [[[9, 2, -8], [13, 1, -12], [15, 1, -17]], 0.22], [[[-11, 3, -7], [-15, 2, -9], [-18, 2, -14]], 0.22], [[[2, 3.5, -9], [4, 2, -15], [1, 2, -20]], 0.2],
  ]) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); tubes.push(tint(new THREE.TubeGeometry(c, 36, q, 7), '#ff7a96')); if (q > 0.3) flows.push(c); }
  add(joined(tubes, SOLID()));
  const dots = flows.flatMap((c) => Array.from({ length: 9 }, (_, i) => { const s = halo('#fff0c0', 0.9, 0.9); add(s); return { s, c, u: i / 9 }; }));
  const heart = new THREE.Mesh(heartGeo(), heartMat()), glow = halo('#ff5a6a', 7, 0.4); heart.position.set(...beacon); heart.rotation.y = Math.PI / 4; glow.position.set(...beacon); add(heart, glow);
  const at = new THREE.Vector3(), tan = new THREE.Vector3();
  kit.anim.push((t, w) => {
    const run = w.t * 0.07;
    list.forEach((q, i) => { const u = (q.u + run) % 1; curve.getPointAt(u, at); curve.getTangentAt(u, tan); grains.setMatrixAt(i, place([at.x - tan.z * q.off, at.y - 0.25, at.z + tan.x * q.off], [0, 0, 0], 0.2 * ease(0, 0.06, u) * (1 - ease(0.93, 1, u)))); });
    grains.instanceMatrix.needsUpdate = true;
    dots.forEach((q) => q.c.getPointAt((q.u + w.t * 0.12) % 1, q.s.position));
    heart.scale.setScalar(1.15 * squeeze((w.t / K.PERIOD.finger) % 1));
  });
}

// ───── 場所ごとの飾り
function scenery(kit, add) {
  const r = rng(77), glass = [], solid = [], lamp = [], tips = [];
  const around = (cx, cz, rx, rz) => [cx + (r() - 0.5) * rx, cz + (r() - 0.5) * rz];
  // 指先: 指紋の等高線と、朝露、淡い毛細の枝
  for (let i = 0; i < 46; i++) { const [x, z] = around(5, -4, 18, 7), y = GROUND + 2 + r() * 4; lamp.push(tint(put(ball(0.09 + r() * 0.16, 10, 8), [x, y, z]), r() < 0.5 ? '#dff8ff' : '#ffe0ec')); }
  for (const [x, z, h] of [[-4, -4, 9], [3, -4.5, 7], [9, -3, 8], [-6, 4, 7], [13, 0, 6], [2, 6, 3.5], [8, 9, 4]]) coral(solid, tips, r, [x, GROUND, z], h + 6, '#f7a9c0', '#c4f6ee');
  // 大きな流れ: 灯りの珊瑚林
  for (let i = 0; i < 12; i++) { const x = 13 + r() * 9, z = -5 + r() * 5 + Math.max(0, x - 19) * 0.6; coral(solid, tips, r, [x, GROUND, z], 8 + r() * 6, i % 3 ? '#ff8f7a' : '#ffb25c', '#ffe59a'); }
  for (let i = 0; i < 9; i++) { const x = 15 + r() * 5, z = 8 + r() * 6; coral(solid, tips, r, [x, GROUND, z], 6 + r() * 4, '#e86f92', '#ffd2a0'); }
  // 心臓の広間: 象牙色の肋の門と、和紙の灯り
  for (const z of [14.2, 18, 22.5, 25.6]) glass.push(tint(put(new THREE.TorusGeometry(2.7, 0.11, 8, 40, Math.PI), [25, 5.5, z]), '#fff0cf'));
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.62 + i * 0.13), x = 25 + Math.cos(a) * 8, z = 31 + Math.sin(a) * 8;
    if (Math.abs(a - Math.PI * 1.25) < 1) continue;
    lamp.push(tint(put(ball(0.45, 14, 10), [x, 8.6 + (i % 3) * 0.5, z], [0, 0, 0], [1, 1.25, 1]), ['#ffd28a', '#ffa98a', '#fff0c0'][i % 3]));
    solid.push(tint(rod([x, GROUND, z], [x, 8, z], 0.22, 0.1), '#b86f8e'));
  }
  for (const [x, z] of [[20.5, 15], [20, 20], [20.5, 25], [31, 36], [21, 37], [28, 38.5]]) coral(solid, tips, r, [x, GROUND, z], 9 + r() * 3, '#d9738f', '#ffdf9e');
  // 肺: 泡の森。透きとおる枝に泡が実る
  for (const [x, z, h] of [[34, 24, 12], [44, 22, 14], [48, 26, 13], [34, 38, 10], [45, 39, 9], [56, 33, 12], [57, 39, 10], [46, 47, 8], [53, 27, 14], [32, 22, 9], [42, 17, 11]]) coral(glass, tips, r, [x, GROUND, z], h + 1, '#c9fff0', '#a8e6ff');
  // 神経: 星のような細胞と、のびる糸
  const nodes = [];
  for (let i = 0; i < 16; i++) { const x = 52 + r() * 18, z = i % 2 ? 32 + r() * 8 : 49 + r() * 8, y = 0 + r() * (i % 2 ? 6 : 3); nodes.push([x, y, z]); lamp.push(tint(put(ball(0.34, 10, 8), [x, y, z]), '#8ff2ff')); for (let k = 0; k < 6; k++) { const a = r() * TAU, e = r() * 2 - 1; solid.push(tint(rod([x, y, z], [x + Math.cos(a) * 1.5, y + e, z + Math.sin(a) * 1.5], 0.09, 0.015, 4), '#7b83e8')); } }
  for (let i = 0; i + 2 < nodes.length; i++) glass.push(tint(rod(nodes[i], nodes[i + 2], 0.035, 0.035, 4), '#66d8ff'));
  // 脳: 記憶の森。枝の木と、本棚、和紙の灯り
  for (const [x, z, h] of [[66, 36, 9], [70, 34.5, 11], [75, 35, 9], [80, 36, 12], [84, 33, 9], [65, 39, 7], [73, 31, 13]]) coral(solid, tips, r, [x, GROUND, z], h + 6, '#9a7ae0', '#ffd97a');
  for (let i = 0; i < 4; i++) {
    const x = 69.3 + i * 2.9, z = 37.3;
    solid.push(tint(put(new THREE.BoxGeometry(2.1, 2.5, 0.35), [x, 4.85, z - 0.2]), '#6d4f9e'));
    for (let row = 0; row < 3; row++) for (let k = 0, at = -0.9; k < 9; k++) { const w = 0.11 + r() * 0.1, h = 0.45 + r() * 0.22; if (at + w > 0.95) break; solid.push(tint(put(new THREE.BoxGeometry(w - 0.02, h, 0.26), [x + at + w / 2, 3.75 + row * 0.8 + h / 2, z + 0.05]), ['#ffcf6a', '#ff9fb0', '#8fe0d0', '#b9a2ff', '#fff0d0'][Math.floor(r() * 5)])); at += w; }
  }
  for (let i = 0; i < 40; i++) { const [x, z] = around(72, 45, 18, 22); if (z > 37.5 && z < 50.5 && x > 68 && x < 80) continue; lamp.push(tint(put(ball(0.18, 8, 6), [x, -1 + r() * 7, z], [0, 0, 0], [1, 1.4, 1]), '#ffd98a')); }
  for (const [x, z, n] of [[69, 50.6, 5], [73.5, 50.7, 3], [78, 50.6, 6], [80.8, 39, 4], [80.8, 49, 3]]) for (let i = 0; i < n; i++) solid.push(tint(put(new THREE.BoxGeometry(0.9, 0.2, 0.65), [x + (r() - 0.5) * 0.15, 3.0 + i * 0.21, z], [0, (r() - 0.5) * 0.6, 0]), ['#ffcf6a', '#ff9fb0', '#8fe0d0', '#b9a2ff', '#fff0d0'][i % 5]));
  for (const [x, z, y, c] of [[84, 34, 2.6, '#ff9fb8'], [87.5, 34.5, 1.6, '#ffe08a'], [95, 34, 2.8, '#9fd8ff'], [99, 34.5, 1.9, '#c8b0ff'], [106, 43, 2.4, '#ffb59a'], [106.5, 52, 1.6, '#a8f0c8']]) { lamp.push(tint(put(ball(0.6, 16, 12), [x, y, z], [0, 0, 0], [1, 1.2, 1]), c)); solid.push(tint(rod([x, -1, z], [x, y - 0.6, z], 0.02), '#fff6e0')); }
  // 眠り: 紙の月と星
  lamp.push(tint(put(new THREE.TorusGeometry(1.7, 0.55, 10, 40, Math.PI * 1.15), [80, 6.5, 33], [0, Math.PI / 4, 0.9]), '#fff2b8'));
  for (let i = 0; i < 90; i++) { const [x, z] = around(86, 36, 30, 26); if (x < 79 || z - 5 < 32) lamp.push(tint(put(new THREE.OctahedronGeometry(0.08 + r() * 0.1), [x, -2 + r() * 9, z - 5]), r() < 0.7 ? '#eef2ff' : '#ffe9a8')); }
  // 夢の草原: 草と花、雲の羊
  const blades = [], flowers = [];
  for (let i = 0; i < 700; i++) {
    const x = 80.3 + r() * 23.4, z = 36.3 + r() * 19.4;
    if ((z > 49 && x > 94) || Math.abs((x - 80) * 0.5 - (z - 41)) < 2 && x < 93) continue;
    blades.push({ p: [x, -0.9, z], r: [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3], s: [1, 0.6 + r() * 0.9, 1], c: '#' + new THREE.Color(r() < 0.5 ? '#3c9c94' : '#62b8a8').lerp(new THREE.Color(r() < 0.5 ? '#b8e070' : '#f0e48c'), ease(122, 154, x + z)).getHexString() });
    if (i % 7 === 0) flowers.push({ p: [x + 0.2, -0.72, z], s: 0.7 + r() * 0.6, c: ['#ffd0e2', '#fff3b0', '#cfe0ff', '#ffb59a'][Math.floor(r() * 4)] });
  }
  add(many(tint(new THREE.ConeGeometry(0.05, 0.34, 4).translate(0, 0.17, 0), '#ffffff'), SOLID(), blades), many(tint(ball(0.09, 7, 5), '#ffffff'), LAMP(), flowers));
  for (const [x, z, y] of [[92, 28, 3], [78, 56, 0]]) for (const [dx, dy, s] of [[0, 0, 1.2], [1.1, -0.2, 0.85], [-1.1, -0.25, 0.8], [0.3, 0.6, 0.8]]) solid.push(tint(put(ball(s, 12, 9), [x + dx, y + dy, z]), '#fff6fb'));
  for (const [x, z, h] of [[81, 30, 8], [97, 33, 7], [106, 36, 8]]) coral(solid, tips, r, [x, GROUND, z], h + 5, '#f59fc4', '#fff0b8');
  add(joined(solid, SOLID()), joined(lamp, LAMP()));
  const g = joined(glass, GLASS()); g.userData.fx = true; add(g);
  // 枝先の泡は息に合わせてふくらむ
  const lungTips = tips.filter((t) => t.c === '#a8e6ff'), rest = tips.filter((t) => t.c !== '#a8e6ff');
  const lathe = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 8);
  const shapes = {
    bud: mergeGeometries([lathe([[0, -0.7], [0.75, -0.3], [0.85, 0.2], [0.45, 0.95], [0, 1.6]]), ...[0, 1, 2].map((i) => put(new THREE.ConeGeometry(0.3, 1.2, 4), [Math.cos(i * TAU / 3) * 0.75, -0.25, Math.sin(i * TAU / 3) * 0.75], [Math.sin(i * TAU / 3) * 0.6, 0, -Math.cos(i * TAU / 3) * 0.6]))].map(flatGeo)),
    lamp: mergeGeometries([lathe([[0, -1.3], [0.35, -1.2], [0.4, -0.95], [0.85, -0.6], [0.95, 0.2], [0.8, 0.8], [0.4, 0.95], [0.35, 1.2], [0, 1.25]])].map(flatGeo)),
    grain: mergeGeometries([[0, 0.2, 0, 0.75], [0.95, 0.5, 0.3, 0.38], [-0.7, 0.9, -0.3, 0.32], [0.1, 1.3, 0.7, 0.26], [-0.5, -0.5, 0.8, 0.3]].map(([x, y, z, q]) => flatGeo(put(new THREE.OctahedronGeometry(q * 1.25), [x, y, z], [0.4, x * 3, 0])))),
  };
  const kind = (c) => (c === '#c4f6ee' ? 'bud' : c === '#ffd97a' || c === '#fff0b8' ? 'grain' : 'lamp');
  for (const [k, g] of Object.entries(shapes)) { const l = rest.filter((t) => kind(t.c) === k); if (l.length) add(many(tint(g, '#ffffff'), LAMP(), l.map((t, i) => ({ p: t.p, r: [0, i * 2.4, (i % 3 - 1) * 0.2], s: t.s * (k === 'bud' ? 1.1 : 1), c: k === 'bud' && i % 3 === 0 ? '#ffc4dc' : t.c })))); }
  const bub = fx(many(tint(new THREE.IcosahedronGeometry(1, 2), '#ffffff'), GLASS(), lungTips.map((t) => ({ p: t.p, s: t.s * 1.75, c: t.c })))); add(bub);
  kit.anim.push((t, w) => { const k = 1 + 0.22 * K.breath(w.t); lungTips.forEach((q, i) => bub.setMatrixAt(i, place(q.p, [0, 0, 0], q.s * 1.75 * k))); bub.instanceMatrix.needsUpdate = true; });
}

// 流れに浮かぶ、灯りのつぶ
function drifts(kit, add) {
  const r = rng(31), path = [[2, 9.3, 0], [8, 8.6, 3], [14, 7.8, 4], [20, 7.4, 4.3], [23.5, 7, 6], [25, 6.5, 10], [25, 6, 14]];
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p))), list = [];
  for (let i = 0; i < 70; i++) list.push({ u: r(), off: (r() < 0.5 ? -1 : 1) * (1.9 + r() * 1.8), dy: -1.6 + r() * 1.2, s: 0.16 + r() * 0.22, c: ['#ffb08a', '#ff8f9c', '#ffd27a'][i % 3], a: r() * 3 });
  // 真ん中がくぼんだ丸い灯り
  const bead = tint(new THREE.TorusGeometry(0.62, 0.42, 8, 18).rotateX(Math.PI / 2).scale(1, 0.7, 1), '#ffffff');
  const o = many(bead, LAMP(), list.map((q) => ({ p: [0, 0, 0], s: q.s, c: q.c }))); o.frustumCulled = false; add(o);
  const at = new THREE.Vector3(), tan = new THREE.Vector3(); let run = 0, last = 0;
  kit.anim.push((t, w) => {
    const dt = clamp(w.t - last, 0, 0.1); last = w.t; run += dt * (0.025 + 0.09 * K.surge(w.t, K.PERIOD.current));
    list.forEach((q, i) => { const u = (q.u + run) % 1; curve.getPointAt(u, at); curve.getTangentAt(u, tan); o.setMatrixAt(i, place([at.x - tan.z * q.off, at.y + q.dy, at.z + tan.x * q.off], [q.a + t * 0.4, q.a, 0.6], q.s * ease(0, 0.08, u) * (1 - ease(0.92, 1, u)))); });
    o.instanceMatrix.needsUpdate = true;
  });
}

// 拍の合図の灯り。3つが順に点いて、次で開く
function cues(kit, add) {
  const lampAt = (p, color) => { const m = new THREE.MeshStandardMaterial({ color: '#4a3550', emissive: lin(color), emissiveIntensity: 0.1 }), o = new THREE.Mesh(ball(0.17, 12, 10), m), h = halo(color, 1.3, 0); o.position.set(...p); h.position.set(...p); add(o, h); return { m, h }; };
  const set = (l, on, big) => { l.m.emissiveIntensity = on ? (big ? 3 : 2) : 0.08; l.h.material.opacity = on ? (big ? 0.8 : 0.4) : 0; };
  K.GATE.z.forEach((z, i) => {
    const rows = [-1, 1].map((s) => [0, 1, 2].map((n) => lampAt([25 + s * 1.82, 6.55 + n * 0.02, z - 2.05 + n * 0.45], '#ffe27a')));
    const go = [-1, 1].map((s) => lampAt([25 + s * 1.82, 6.7, z - 0.55], '#7affc0'));
    kit.anim.push((t, w) => { const c = K.phase(w.t, i), open = c < 0.55; rows.forEach((row) => row.forEach((l, n) => set(l, !open && c >= 0.66 + n * 0.11))); go.forEach((l) => set(l, c < 0.35 || (c < 0.55 && Math.sin(c * 110) > 0), true)); });
  });
  const ring = [0, 1, 2, 3].map((n) => { const a = Math.PI / 4 + n * Math.PI / 2; return lampAt([K.PUMP.x + Math.cos(a) * 2.1, 5.7, K.PUMP.z + Math.sin(a) * 2.1], '#fff0a0'); });
  kit.anim.push((t, w) => { const c = (w.t / K.PERIOD.heart) % 1; ring.forEach((l, n) => set(l, c < 0.12 || c > 0.2 + n * 0.25 && n < 3, c < 0.12)); });
}

// 心臓の形の大きな提灯。広間の奥で、拍ごとにきゅっと縮んで膨らむ
function heartGeo() {
  const s = new THREE.Shape(); s.moveTo(0, -1.5); s.bezierCurveTo(-0.6, -0.9, -2, -0.1, -1.75, 0.8); s.bezierCurveTo(-1.5, 1.7, -0.3, 1.65, 0, 0.8); s.bezierCurveTo(0.3, 1.65, 1.5, 1.7, 1.75, 0.8); s.bezierCurveTo(2, -0.1, 0.6, -0.9, 0, -1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.45, bevelThickness: 0.55, bevelSegments: 5, curveSegments: 18 }); g.translate(0, 0, -0.25);
  const uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < P.count; i++) uv.setXY(i, 0.5 + P.getX(i) / 4.6, 0.5 + P.getY(i) / 4.2);
  return g;
}
const heartMat = () => {
  // 中の灯りが透ける和紙。横の骨を入れて提灯にする
  const paper = once('paper', () => canvasTex(512, (c, n) => {
    const G = c.createRadialGradient(n / 2, n * 0.5, 0, n / 2, n * 0.5, n * 0.56); for (const [k, q] of [[0, '#ffe6a0'], [0.28, '#ff8a50'], [0.62, '#e0244c'], [1, '#820c40']]) G.addColorStop(k, q); c.fillStyle = G; c.fillRect(0, 0, n, n);
    c.strokeStyle = 'rgba(110,0,40,.45)'; c.lineWidth = 7; for (let y = 34; y < n; y += 46) { c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(n / 2, y + 26, n, y); c.stroke(); }
    c.strokeStyle = 'rgba(255,215,150,.5)'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(n / 2, n * 0.16); c.quadraticCurveTo(n / 2 + (i - 4) * 66, n * 0.45, n / 2 + (i - 4) * 12, n * 0.96); c.stroke(); }
  }));
  return new THREE.MeshStandardMaterial({ map: paper, color: '#806070', emissive: lin('#ffffff'), emissiveMap: paper, emissiveIntensity: 0.6, roughness: 0.75 });
};
const squeeze = (c) => (c < 0.22 ? 1 - 0.2 * Math.sin((c / 0.22) * Math.PI) : 1 + 0.07 * Math.sin(((c - 0.22) / 0.78) * Math.PI));
function lantern(kit, add) {
  const m = heartMat(), o = new THREE.Mesh(heartGeo(), m), h = halo('#ff4a60', 14, 0.2), at = [19.6, 9, 25.6];
  o.position.set(...at); o.rotation.set(-0.5, Math.PI / 4, 0, 'YXZ');
  const edge = new THREE.Shape(); edge.moveTo(0, -1.95); edge.bezierCurveTo(-0.85, -1.2, -2.5, -0.2, -2.18, 0.98); edge.bezierCurveTo(-1.85, 2.2, -0.4, 2.15, 0, 1.3); edge.bezierCurveTo(0.4, 2.15, 1.85, 2.2, 2.18, 0.98); edge.bezierCurveTo(2.5, -0.2, 0.85, -1.2, 0, -1.95);
  o.add(new THREE.Mesh(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge.getSpacedPoints(64).slice(0, 64).map((p) => new THREE.Vector3(p.x, p.y, 0.3)), true), 96, 0.07, 6, true), '#ffd27a'), LAMP())); h.position.set(at[0] - 1, at[1], at[2] - 1); add(o, h);
  add(joined([tint(rod([at[0], GROUND, at[2]], [at[0], at[1] - 3.6, at[2]], 0.3, 0.15), '#b86f8e')], SOLID()));
  kit.anim.push((t, w) => { const c = (w.t / K.PERIOD.heart) % 1, q = squeeze(c); o.scale.set(1.95 * q, 1.95 * (2 - q) * (0.35 + 0.65 * q), 1.95 * q); m.emissiveIntensity = 0.6 + 0.45 * Math.exp(-c * 7); h.material.opacity = 0.12 + 0.18 * Math.exp(-c * 7); });
  // 拍ごとに、広間から周りの枝へ光が走る
  const r = rng(9), lines = [], curves = [];
  for (let i = 0; i < 9; i++) {
    const a = 0.25 + i * TAU / 9, far = 10.5 + r() * 4, p = (d, da, y) => new THREE.Vector3(K.PUMP.x + Math.cos(a + da) * d, y, K.PUMP.z + Math.sin(a + da) * d);
    const main = new THREE.CatmullRomCurve3([p(5.2, 0, 3.9), p(7.8, 0.16, 3 + r()), p(far, -0.05, 2 + r() * 3)]), from = main.getPointAt(0.55);
    const side = new THREE.CatmullRomCurve3([from, p(far * 0.9, 0.34, from.y + 0.6), p(far * 1.08, 0.42, from.y + 2)]);
    for (const [c, q] of [[main, 0.11], [side, 0.07]]) { lines.push(tint(new THREE.TubeGeometry(c, 18, q, 5), '#c85a86')); curves.push(c); lines.push(tint(put(ball(q * 2.2, 8, 6), c.getPointAt(1).toArray()), '#ffd27a')); }
  }
  add(joined(lines, SOLID()));
  const run = curves.flatMap((c) => [0, 1, 2].map((n) => { const s = halo(n ? '#ffb45e' : '#ffe9a0', 1.1 - n * 0.25, 0); add(s); return { s, c, n }; }));
  kit.anim.push((t, w) => { const c = (w.t / K.PERIOD.heart) % 1; run.forEach((q) => { const u = c * 1.5 - q.n * 0.06; q.s.visible = u > 0 && u < 1; if (!q.s.visible) return; q.c.getPointAt(u, q.s.position); q.s.material.opacity = 0.9 * (1 - u * 0.5); }); });
}

// 拍ごとに広がる光の輪
function ripples(kit, add) {
  const ring = (x, y, z, r0, r1, color, T, off = 0) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), o = fx(new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 72).rotateX(-Math.PI / 2), m)); o.position.set(x, y, z); add(o); kit.anim.push((t, w) => { const c = (w.t / T + off) % 1; o.scale.setScalar(mix(r0, r1, c)); m.opacity = 0.6 * (1 - c) ** 2; }); };
  ring(K.PUMP.x, 5.12, K.PUMP.z, 0.3, 1.6, '#fff0b0', K.PERIOD.heart);
  ring(0, 9.02, 0, 0.3, 2, '#bfffff', K.PERIOD.finger);
}

// 脈の光の粒。神経の糸を走る
function pulses(kit, add) {
  const beads = []; for (let i = 0; i < 24; i++) { const h = halo(i % 3 ? '#7ff6ff' : '#fff6a0', 0.8, 0.9); add(h); beads.push(h); }
  kit.anim.push((t, w) => { beads.forEach((h, i) => { const x = 54 + ((i * 1.23 + w.t * 14 / K.PERIOD.nerve) % 14.5), y = x < 58.4 ? mix(4.8, 4.45, (x - 54) / 4.4) : x < 62.8 ? 4.4 : mix(4.4, 3.65, (x - 62.8) / 5.5), side = i % 2 ? 1 : -1; h.position.set(x, y + 0.45, 44 + side * 1.7); h.material.opacity = 0.35 + 0.6 * K.surge(w.t - x * 0.05, K.PERIOD.nerve); }); });
}

// 打ち上げ。細い光の輪と、長い金の尾。玉は赤いまま輪郭を縁取る
function launch(kit, add) {
  // 尾は縁のぼけた粒。古いほど小さく薄く、少し散る
  const N = 260, pos = new Float32Array(N * 3), size = new Float32Array(N), alpha = new Float32Array(N), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 700 } },
    vertexShader: 'attribute float aSize; attribute float aAlpha; uniform float uH; varying float vA; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = aSize * uH * projectionMatrix[1][1] * 0.5 / -p.z; vA = aAlpha; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = vA * (1.0 - smoothstep(0.25, 1.0, d)); if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.34), vec3(1.0, 0.8, 0.26), vA), a); }' });
  // 点は fx にしない(AO 後に非表示のまま戻らない)
  const tail = new THREE.Points(geo, mat), px = new THREE.Vector2(); tail.frustumCulled = false; add(tail);
  tail.onBeforeRender = (r) => { const rt = r.getRenderTarget(); mat.uniforms.uH.value = rt ? rt.height : r.getDrawingBufferSize(px).y; };
  const born = Array.from({ length: N }, () => ({ t: -9, p: new THREE.Vector3() }));
  const rim = fx(new THREE.Mesh(ball(0.37, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffe27a', side: THREE.BackSide }))); rim.visible = false; add(rim);
  const rings = [0, 1, 2, 3].map(() => { const o = fx(new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }))); add(o); return o; });
  let at = -9, n = 0; const last = new THREE.Vector3(), here = new THREE.Vector3();
  kit.anim.push((t, w) => {
    const f = w.kd?.flight, b = w.ball; rim.visible = !!f; rim.position.set(b.x, b.y, b.z); here.set(b.x, b.y, b.z);
    if (f) {
      if (at !== f.at) { at = f.at; last.set(f.x, f.y, f.z); }
      // 進んだ長さで粒を置く。コマ落ちしても尾が途切れない
      const d = last.distanceTo(here), k = Math.min(40, Math.floor(d / 0.09));
      for (let i = 1; i <= k; i++) { const q = born[n++ % N]; q.p.lerpVectors(last, here, i / k); q.t = w.t; }
      if (k) last.copy(here);
    }
    born.forEach((q, i) => { const a = clamp(1 - (w.t - q.t) / 1.6), near = f && q.p.distanceTo(here) < 0.45, j = (1 - a) * 0.45; pos.set([q.p.x + Math.sin(i * 2.4) * j, q.p.y + Math.sin(i * 1.7) * j * 0.6, q.p.z + Math.cos(i * 2.4) * j], i * 3); size[i] = near || !a ? 0 : (0.07 + 0.36 * a * a) * (i % 5 ? 1 : 1.5); alpha[i] = near ? 0 : 0.85 * a * a * (i % 2 ? 1 : 0.6); });
    geo.attributes.position.needsUpdate = geo.attributes.aSize.needsUpdate = geo.attributes.aAlpha.needsUpdate = true;
    const age = w.t - at;
    rings.forEach((o, i) => { const c = (age - i * 0.16) / 1.3; o.position.set(K.PUMP.x, 5.6 + Math.max(0, c) * 5, K.PUMP.z); o.scale.setScalar(1 + Math.max(0, c) * 3.5); o.material.opacity = c > 0 && c < 1 ? 0.85 * (1 - c) : 0; });
  });
}

// ゴールのあと。虹がかかり、大きな花が開く
function finale(kit, add) {
  const x = 101.6, z = 52, bow = new THREE.Group();
  ['#ff8fae', '#ffc27a', '#fff09a', '#9ff0a8', '#8fd0ff', '#c0a8ff'].forEach((c, i) => bow.add(new THREE.Mesh(new THREE.TorusGeometry(4.6 - i * 0.26, 0.14, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c }))));
  bow.position.set(x, -0.6, z); bow.rotation.y = Math.PI / 4; add(bow);
  const blooms = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, g = new THREE.Group(), c = ['#ff9fc0', '#fff0a0', '#b8c8ff', '#ffb59a'][i % 4];
    g.add(joined([...Array.from({ length: 6 }, (_, k) => tint(put(ball(0.42, 9, 7), [Math.cos(k * TAU / 6) * 0.46, 0, Math.sin(k * TAU / 6) * 0.46], [0, -k * TAU / 6, 0], [1.2, 0.3, 0.7]), c)), tint(put(ball(0.26, 9, 7), [0, 0.1, 0]), '#ffd34a')], LAMP()));
    g.position.set(x + Math.cos(a) * 4.3, 0.2 + (i % 3) * 0.35, z + Math.sin(a) * 4.3); add(g); return g; });
  let t0 = 0, last = 0;
  kit.anim.push((t, w) => { const dt = clamp(w.t - last, 0, 0.1); last = w.t; t0 = w.kd?.arrived ? t0 + dt : 0; bow.scale.setScalar(0.5 + 0.85 * ease(0, 0.9, t0)); blooms.forEach((g, i) => { const k = ease(i * 0.05, 0.5 + i * 0.05, t0); g.scale.setScalar(0.45 + 0.95 * k); g.rotation.y = t * 0.3 + i; }); });
}

// 眠っている猫
function cat(kit, add) {
  const g = new THREE.Group(), fur = '#ffcf9a', parts = [
    tint(put(ball(0.62, 18, 12), [0, 0.38, 0], [0, 0, 0], [1.25, 0.66, 1]), fur),
    tint(put(ball(0.36, 16, 12), [0.62, 0.42, 0.34]), '#ffdcb0'),
    ...[-1, 1].map((s) => tint(put(new THREE.ConeGeometry(0.13, 0.26, 8), [0.62 + s * 0.2, 0.76, 0.34 - s * 0.08], [0, 0, -s * 0.3]), '#f0a878')),
    tint(put(new THREE.TorusGeometry(0.62, 0.13, 8, 24, Math.PI * 1.2), [-0.05, 0.2, 0.12], [-Math.PI / 2, 0, -2.6]), '#f0a878'),
    ...[-1, 1].map((s) => tint(put(new THREE.TorusGeometry(0.07, 0.018, 5, 10, Math.PI), [0.74 + s * 0.1, 0.45, 0.66 - s * 0.09], [0, 0.75, Math.PI]), '#7a4a50')),
  ];
  g.add(joined(parts, SOLID(), true)); g.position.set(89, -1, 39); add(g);
  const zs = [0, 1, 2].map(() => { const h = halo('#e8f0ff', 0.5, 0); add(h); return h; });
  kit.anim.push((t, w) => { const s = w.kd?.purred, k = s ? clamp(1 - (w.t - s - 3)) : 0; g.scale.y = 1 + 0.06 * Math.sin(t * (s ? 7 : 1.7)); zs.forEach((h, i) => { const c = (t * 0.35 + i / 3) % 1; h.position.set(89.7 + c * 0.6, 0.1 + c * 1.8, 39.3); h.scale.setScalar(0.25 + c * 0.5 + k * 0.6); h.material.opacity = Math.sin(c * Math.PI) * (s ? 0.9 : 0.55); }); });
}

// 昼のかけっこを夢でもう一度。旗の列と、ゴールテープ
function race(kit, add) {
  const list = [], colors = ['#ff8fae', '#ffd66e', '#7fd8c8', '#9fb4ff'];
  const line = (a, b, n) => { const mid = a.map((v, i) => (v + b[i]) / 2 - (i === 1 ? 0.5 : 0)), c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...mid), new THREE.Vector3(...b)); list.push(tint(new THREE.TubeGeometry(c, 20, 0.02, 4), '#fff6e0')); for (let i = 1; i < n; i++) { const p = c.getPoint(i / n), q = c.getTangent(i / n); list.push(tint(put(new THREE.ConeGeometry(0.2, 0.42, 3), [p.x, p.y - 0.2, p.z], [Math.PI, Math.atan2(q.x, q.z), 0], [0.3, 1, 1]), colors[i % 4])); } };
  for (const [x, z, y] of [[94, 49, -1], [99, 49, -0.55], [104, 49, -0.55], [94, 55, -1], [99, 55, -0.55], [104, 55, -0.55]]) list.push(tint(rod([x, y, z], [x, y + 2.4, z], 0.07), '#fff0d8'), tint(put(ball(0.14), [x, y + 2.45, z]), '#ffd66e'));
  line([94, 1.4, 49], [99, 1.85, 49], 10); line([99, 1.85, 49], [104, 1.85, 49], 10); line([94, 1.4, 55], [99, 1.85, 55], 10); line([99, 1.85, 55], [104, 1.85, 55], 10);
  add(joined(list, SOLID()));
}

const MOVER = {
  synapse(m, kit) {
    const g = new THREE.Group(), list = [tint(put(new THREE.CylinderGeometry(m.r, m.r * 0.9, 0.26, 48), [0, -0.135, 0]), '#3c46a8')];
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; list.push(tint(put(new THREE.BoxGeometry(m.r * 0.95, 0.02, 0.16), [Math.cos(a) * m.r * 0.5, 0.004, Math.sin(a) * m.r * 0.5], [0, -a, 0]), i % 2 ? '#8ff4ff' : '#ffe98a'), tint(put(ball(0.2, 10, 8), [Math.cos(a) * m.r, -0.12, Math.sin(a) * m.r]), '#bff8ff')); }
    for (const q of [0.3, 0.97]) list.push(tint(put(new THREE.TorusGeometry(m.r * q, 0.035, 6, 56), [0, 0.004, 0], [Math.PI / 2, 0, 0]), '#8ff4ff'));
    const stem = tint(put(new THREE.CylinderGeometry(0.5, 0.15, 7, 10, 1, true), [0, -3.7, 0]), '#5a62c8');
    g.add(joined(list, SOLID(), true)); g.position.set(m.x, m.y, m.z); kit.base.add(joined([stem.translate(m.x, m.y, m.z)], SOLID()));
    kit.anim.push(() => { g.rotation.y = m.yaw; }); return g;
  },
  ...Object.fromEntries([0, 1, 2].map((i) => ['memory' + i, (m, kit) => {
    const color = ['#ffd27a', '#ff9fc0', '#8ff0d8'][i], g = new THREE.Group(), body = lit({ roughness: 0.7, clearcoat: 0 }, 0.25), h = halo(color, 3, 0.15);
    g.add(new THREE.Mesh(tint(put(ball(m.r, 16, 12), [0, m.tall / 2, 0], [0, 0, 0], [1, m.tall / 2 / m.r, 1]), color), body));
    g.add(joined([0.06, m.tall].map((y) => tint(put(new THREE.CylinderGeometry(m.r * 0.6, m.r * 0.6, 0.1, 16), [0, y, 0]), '#5a3a78')), SOLID()));
    h.position.y = m.tall / 2; g.add(h);
    kit.anim.push((t, w) => { const on = w.kd?.chime[i]; body.userData.glow.value = on ? 1.1 : 0.2 + 0.08 * Math.sin(t * 3 + i * 2); h.material.opacity = on ? 0.75 : 0.15; });
    return g;
  }])),
};

export default {
  ground: GROUND, dust: [0.09, 0.35, '#fff2d8'], skirt: 0.55, thick: 0.26,
  floor: { main: ['#ffd2c0', '#ffd2c0'], petal: ['#ffd6e6', '#ffd6e6'], cloth: ['#cdf6ea', '#cdf6ea'], lawn: ['#ffffff', '#ffffff'] },
  trim: { color: '#fff4e0', roughness: 0.2, metalness: 0.2, emissive: lin('#8a6a50'), emissiveIntensity: 0.5 },
  rail: { color: '#fff0dc', roughness: 0.15, clearcoat: 1 },
  mat: (k) => (SKIN[k] ? once('s' + k, () => lit({ map: dapple() }, k === 'nerve' ? 0.3 : 0.14)) : FLOOR()),
  side: (k) => once('wall' + k, () => wall(...(WALL[k] || WALL.main))),
  paint: paintSheet,
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  rails(list) {
    // 珠を連ねた欄干
    const beads = [], bars = [];
    const clouds = [];
    for (const q of list) {
      if (q.c[0] >= 79.9 && q.c[1] < 0.9) {
        const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, n = Math.max(1, Math.round(L / 0.44));
        for (let i = 0; i <= n; i++) { const k = (i * 7) % 5; clouds.push(tint(ball(0.22 + k * 0.055, 8, 6).scale(1.15, 0.68, 1).translate(-L / 2 + i * L / n, 0.1 + (k % 2) * 0.09, ((i * 3) % 4 - 1.5) * 0.07), ['#f4f0ff', '#ffe4ef', '#e4f0ff'][i % 3]).applyMatrix4(X)); if (i % 5 === 2) beads.push(tint(ball(0.13, 7, 5).translate(-L / 2 + i * L / n, 0.48, 0), ['#ff9fc0', '#ffd34a', '#c8b0ff'][(i / 5 | 0) % 3]).applyMatrix4(X)); }
        continue;
      }
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 0.7)), pal = zonePal(q.c);
      bars.push(tint(new THREE.CylinderGeometry(0.05, 0.05, L, 5).rotateZ(Math.PI / 2).translate(0, h - 0.04, 0), pal[2]).applyMatrix4(X));
      for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; bars.push(tint(new THREE.CylinderGeometry(0.035, 0.035, h * 2, 4, 1, true).translate(x, 0, 0), pal[1]).applyMatrix4(X)); beads.push(tint(ball(0.09, 7, 5).translate(x, h + 0.02, 0), pal[2]).applyMatrix4(X)); }
    }
    const g = new THREE.Group(); g.add(joined(bars, SOLID(), true), joined(beads, LAMP())); if (clouds.length) g.add(joined(clouds, CLOUD())); return g;
  },
  float(f, kit) {
    const g = new THREE.Group(), sleep = f.skin === 'sleep', n = sleep ? 110 : 34, r = rng(sleep ? 3 : 4), h = f.y0 - f.y1;
    const list = Array.from({ length: n }, () => ({ x: f.x + r() * f.w, z: f.z + r() * f.d, a: r(), s: 0.06 + r() * 0.1, c: sleep ? ['#e8eeff', '#ffd8ee', '#fff2b8'][Math.floor(r() * 3)] : '#d8fff4' }));
    const o = fx(many(tint(sleep ? ball(0.7, 6, 4) : ball(1, 8, 6), '#ffffff'), GLOW(), list.map((q) => ({ p: [q.x, f.y1, q.z], s: q.s, c: q.c })))); o.frustumCulled = false; g.add(o);
    kit.anim.push((t, w) => { const up = f.v < 0; list.forEach((q, i) => { const c = (q.a + t * (sleep ? 0.06 : 0.25)) % 1, y = sleep ? f.y0 - c * h : f.y1 + c * h; o.setMatrixAt(i, place([q.x + Math.sin(t + q.a * 9) * 0.2, y, q.z], [t, q.a * 6, 0], q.s * (sleep ? 1 : up ? 1.3 : 0.6))); }); o.instanceMatrix.needsUpdate = true; });
    return g;
  },
  goal(G) {
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const stripes = canvasTex(256, (c, s) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#ff9cb8' : '#fff6e8'; c.fillRect(i * s / 8, j * s / 8, s / 8, s / 8); } });
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(G.w - 0.2, G.d - 0.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: stripes, emissive: lin('#ffffff'), emissiveMap: stripes, emissiveIntensity: 0.25 })); pad.position.set(x, G.h + 0.02, z);
    const h = halo('#fff0b0', 6, 0.45); h.position.set(x, G.h + 1.4, z);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, G.d + 0.6), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: lin('#ff7aa0'), emissiveIntensity: 0.9 })); tape.position.set(G.x + 0.3, G.h + 0.95, z);
    g.add(pad, h, tape, joined([-1, 1].flatMap((s) => [tint(rod([G.x + 0.3, G.h, z + s * (G.d / 2 + 0.3)], [G.x + 0.3, G.h + 1.5, z + s * (G.d / 2 + 0.3)], 0.08), '#fff0d8'), tint(put(ball(0.18), [G.x + 0.3, G.h + 1.55, z + s * (G.d / 2 + 0.3)]), '#ff8fae')]), SOLID(), true));
    return g;
  },
  check(c, i, kit) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#f4e6d0', emissive: lin('#ffc86a'), emissiveIntensity: 0.1, roughness: 0.7 }), h = halo('#ffd68a', 1.8, 0);
    const lamp = new THREE.Mesh(ball(0.2, 14, 10).scale(1, 1.3, 1), m); lamp.position.y = 1.15; h.position.y = 1.15;
    g.add(joined([tint(rod([0, 0, 0], [0, 0.9, 0], 0.05), '#8a5a7a'), tint(put(new THREE.CylinderGeometry(0.14, 0.18, 0.1, 12), [0, 0.05, 0]), '#8a5a7a')], SOLID(), true), lamp, h);
    g.position.set(c.x + 0.25, c.h, c.z + 0.25); let k = 0;
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; m.emissiveIntensity = 0.1 + k * 2; h.material.opacity = k * 0.7; }); return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#ffdcc8'], [0.22, '#d88fb8'], [0.5, '#6b4a92'], [0.75, '#33276a'], [1, '#161238']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 14; k++) glow(r() * W, H * (0.05 + r() * 0.5), W * (0.03 + r() * 0.07), '255,230,220', 0.5, 0.5);
  },
  build(kit) {
    const add = (...o) => kit.group.add(...o);
    ground(kit, add); headwater(kit, add); scenery(kit, add); drifts(kit, add); cues(kit, add); lantern(kit, add); ripples(kit, add); pulses(kit, add); cat(kit, add); race(kit, add); floors(kit, add); dreamland(kit, add); launch(kit, add); finale(kit, add);
  },
  // 場所で光と霞と玉の色を移す
  mood: (() => {
    const SUN = { finger: ['#fff1e0', 1.15, '#9c84c4', 0.22], current: ['#ffe6c8', 1.2, '#b05a74', 0.22], heart: ['#ffe0c0', 1.05, '#7c3f66', 0.3], lung: ['#eafff8', 1.15, '#37808f', 0.22], nerve: ['#aab8ff', 0.9, '#141848', 0.6], brain: ['#ffe0b8', 1.0, '#3e2e74', 0.4], sleep: ['#b8c4ff', 0.85, '#1c245c', 0.55], dream: ['#fff4e4', 1.35, '#8eacdc', 0.25] };
    const BLUE = new THREE.Color(0.35, 0.55, 2.4), WHITE = new THREE.Color(1, 1, 1), sun0 = new THREE.Color(), haze0 = new THREE.Color();
    let first = true, pow = 1.15, glow = 0.22, blue = 0;
    return (t, w, { sun, haze, bloom, ball: b, dt }) => {
      const zone = K.zoneOf(w.ball.x, w.ball.y, w.ball.z), m = SUN[zone], k = first ? 1 : Math.min(1, (dt || 0.016) * 1.8); first = false;
      sun0.set(m[0]); haze0.set(m[2]); sun.color.lerp(sun0, k); haze.color.lerp(haze0, k); pow = mix(pow, m[1], k); glow = mix(glow, m[3], k); sun.intensity = pow; if (bloom) bloom.strength = glow;
      const x = w.ball.x, z = w.ball.z, to = x > 35 && zone !== 'heart' ? 0 : zone === 'current' ? 0.45 * ease(14, 25, x) : zone === 'heart' ? 0.45 + 0.55 * ease(14, 30, z) : 0;
      blue = w.kd?.flight ? 0 : mix(blue, to, k); b.material.color.copy(WHITE).lerp(BLUE, blue);
    };
  })(),
  react(e, { sound, burst, world }) {
    const at = { x: world.ball.x, y: world.ball.y, z: world.ball.z };
    if (e.type === 'beat') {
      sound.play('tick', e.v, e.skin);
      // 曲の小節の頭を、面の拍へ少しずつ寄せる
      const s = sound.suite, now = sound.ac?.currentTime;
      if (s?.piece && s.now === e.skin && now) {
        const L = e.v, diff = (((now - s.t) % L) + L * 1.5) % L - L / 2, step = Math.abs(diff) > 0.3 ? diff : clamp(diff, -0.03, 0.03);
        if (s.t + step > now) s.t += step;
      }
      return true;
    }
    if (e.type === 'strike') { sound.play('strike', 10, 'pump'); burst(at, 24, 4, ['#ffd27a', '#ff6a70', '#ffb45e']); return true; }
    if (e.type === 'arm') { sound.play('ding', 0, 'arm'); burst(at, 8, 1.2, ['#fff0b0']); return true; }
    if (e.type === 'memory') { sound.play('ding', e.v, 'memory'); burst(at, 14, 2, ['#ffd27a', '#ff9fc0', '#8ff0d8']); if (e.v === 3) sound.play('ding', 0, 'recall'); return true; }
    if (e.type === 'goal' && view.world.kd) view.world.kd.arrived = true;
    if (e.type === 'purr') { sound.play('jelly', 0, 'purr'); burst({ x: 89, y: 0, z: 39 }, 16, 1.5, ['#ffd0e2', '#ffffff']); return true; }
  },
};
