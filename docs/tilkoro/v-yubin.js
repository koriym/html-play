// 「一通の手紙の旅」の見た目。夕方の浜 → 郵便受け → 仕分け室 → 夜の駅と列車 → 嵐の翼 → 雪の峠 → 朝の町 → 山の家の机。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, canvasTex } from 'tilkoro/scene.js';
import { kiji } from 'tilkoro/kiji.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h), GY = -3, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const made = {}, once = (k, f) => made[k] || (made[k] = f());
const R = rng(2412), rr = (a, b) => a + R() * (b - a), pick = (l) => l[Math.floor(R() * l.length)];
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const smooth = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const fx = (o) => { o.userData.fx = true; return o; };
// インスタンスの位置と大きさだけを使い、いつもカメラを向く板にする
function billboard(m) {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\nmvPosition.xy += position.xy * length(instanceMatrix[0].xyz);\ngl_Position = projectionMatrix * mvPosition;'); };
  m.customProgramCacheKey = () => 'yubin-billboard';
  return m;
}
// 視線に斜めの面と両端が消える光の柱。tail は uv.y=0 側、head は uv.y=1 側の消える長さ
const shaft = (color, tail, head) => new THREE.ShaderMaterial({ uniforms: { color: { value: C(color) }, o: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 n, v; varying float h; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; h = uv.y; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 color; uniform float o; varying vec3 n, v; varying float h; void main() { float e = pow(abs(dot(normalize(n), normalize(v))), 3.0); gl_FragColor = vec4(color, o * e * smoothstep(0.0, ${tail.toFixed(2)}, h) * (1.0 - smoothstep(${(1 - head).toFixed(2)}, 1.0, h))); }` });
const puff = () => once('puff', () => canvasTex(128, (g, n) => {
  const r = rng(53); g.clearRect(0, 0, n, n);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * n * 0.2, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, R = n * (0.14 + r() * 0.13), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
}));

/* ---- 色を頂点に焼いて1つの形にまとめる ---- */
const D = new THREE.Object3D();
function piece(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy, sz); D.updateMatrix(); g.applyMatrix4(D.matrix);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = C(color);
  for (let i = 0; i < n; i++) k.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
const BOX = () => once('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (n, top = 1) => once('cyl' + n + '_' + top, () => new THREE.CylinderGeometry(top, 1, 1, n));
const BALL = (d) => once('ball' + d, () => new THREE.IcosahedronGeometry(1, d));
// 材質の種類。色は頂点に焼くので、種類ごとに1つの材質で足りる
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const MAT = {
  paint: () => std({ roughness: 0.6 }),
  iron: () => std({ roughness: 0.34, metalness: 0.6 }),
  brass: () => kiji.brass('#ffffff', { vertexColors: true, metalness: 0.9, roughness: 0.28, scale: 0.8, tone: 0.4 }),
  silver: () => std({ roughness: 0.16, metalness: 1, envMapIntensity: 1.6 }),
  gloss: () => kiji.glaze('#ffffff', { vertexColors: true, roughness: 0.14, scale: 0.6, tone: 0.25 }),
  wood: () => kiji.wood('#ffffff', { vertexColors: true, roughness: 0.55, scale: 0.6, tone: 0.8 }),
  stone: () => kiji.stone('#ffffff', { vertexColors: true, roughness: 0.85, scale: 0.55, tone: 0.8 }),
  plaster: () => kiji.plaster('#ffffff', { vertexColors: true, roughness: 0.92, scale: 0.8, tone: 0.55 }),
  tile: () => courses(0.2, 0.26, 0.5, { roughness: 0.55 }),
  brick: () => courses(0.3, 0.72, 0.68, { roughness: 0.88 }),
  cloth: () => kiji.cloth('#ffffff', { vertexColors: true, roughness: 0.95, scale: 1, tone: 0.8 }),
  paper: () => kiji.paper('#ffffff', { vertexColors: true, roughness: 0.9, scale: 0.9, tone: 0.6 }),
};
// 色から材質を決める。指定のない色は塗り
const KIND = {};
for (const [k, l] of [
  ['gloss', '#d8382c #a82420 #c8402c #2a4a7a #20283c #2a3050 #27305a #c8485a'],
  ['brass', '#e8b848 #c8a048 #c8a050 #ffd050 #a87828 #b87828'],
  ['iron', '#343048 #20202c #d8d0e0 #d8d8e0 #c8c8d0'],
  ['wood', '#6a3820 #c88a50 #c87838 #8a5030 #a86438 #b87848 #b89858 #a87838 #c89858 #e0b870 #b88848 #8a5830 #8a4a28 #5a3a30 #4a3428 #8a6040 #6a4830 #6a3c2c #8a5a40 #8a5a34 #7a4a30 #5a3a28 #5a3428'],
  ['tile', '#b8484a #4a5488 #3a7068 #c87040 #c04a40 #3a6890 #4a8068 #8a5080 #d07838 #c85a40 #4a3a60'],
  ['plaster', '#f4c8a0 #e8a088 #f4e4c0 #c8b0d0 #a8c4c8 #e8c478 #d89078 #f4a088 #f4d890 #98c8d8 #c8e0a8 #e0b0d0 #f0c0a0 #e8d0a8 #a86848'],
  ['stone', '#8a6468 #c89890 #b08488 #d8a890 #e0bca8 #9a80a8 #8a7098 #7a6088 #a87a78 #b88a80 #a87868 #7880a8 #8a94bc #666c94 #98a0c8 #6c74a0 #8898c0 #8a6a70'],
]) for (const c of l.split(' ')) KIND[c] = k;
const courses = (h, w, mortar, o) => {
  const m = std(o);
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'varying vec3 wp;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float r = wp.y / ${h.toFixed(3)}, row = floor(r), u = (wp.x + wp.z) / ${w.toFixed(3)} + mod(row, 2.) * .5;
        float n = fract(sin(dot(vec2(floor(u), row), vec2(12.9, 78.2))) * 43758.5), fy = fract(r);
        float joint = max(1. - smoothstep(.04, .2, fy), 1. - smoothstep(.02, .1, fract(u)));
        diffuseColor.rgb *= (.82 + .3 * n) * (.9 + .2 * fy) * mix(1., ${mortar.toFixed(3)}, joint); }`);
  };
  m.customProgramCacheKey = () => 'courses' + h + '_' + w;
  return m;
};
const M = (k) => once('mat_' + k, MAT[k]);
const M0 = () => M('paint');
const GLOW = () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
class Bag {
  constructor(kind = 'paint') { this.parts = {}; this.kind = kind; }
  as(kind) { this.kind = kind; return this; }
  put(g) { (this.parts[this.kind] ||= []).push(g); return this; }
  add(...a) { const was = this.kind; if (was === 'paint') this.kind = KIND[a[1]] || was; this.put(piece(...a)); this.kind = was; return this; }
  box(c, x, y, z, w, h, d, rx, ry, rz) { return this.add(BOX(), c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r, h, n = 10, rx, ry, rz) { return this.add(CYL(n), c, x, y, z, rx, ry, rz, r, h, r); }
  taper(c, x, y, z, r, h, top, n = 10, rx, ry, rz) { return this.add(CYL(n, top), c, x, y, z, rx, ry, rz, r, h, r); }
  ball(c, x, y, z, r, sy = r, sz = r, d = 1) { return this.add(BALL(d), c, x, y, z, 0, 0, 0, r, sy, sz); }
  ring(c, x, y, z, r, t, rx = Math.PI / 2, ry = 0, n = 24) { return this.add(once('tor' + r + '_' + t, () => new THREE.TorusGeometry(r, t, 6, n)), c, x, y, z, rx, ry); }
  stick(c, a, b, r, n = 5, top = 1) {
    const v = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize()));
    return this.add(CYL(n, top), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, r, l, r);
  }
  roof(c, x, y, z, w, d, h, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    const was = this.kind; if (was === 'paint') this.kind = KIND[c] || was;
    this.put(piece(g, c, x, y, z, 0, ry)); g.dispose(); this.kind = was; return this;
  }
  // m を渡すと全部をその材質でまとめる
  mesh(m, shadow = true) {
    const list = Object.entries(this.parts); if (!list.length) return new THREE.Group();
    const one = (l, mat) => { const o = new THREE.Mesh(mergeGeometries(l), mat); o.castShadow = o.receiveShadow = shadow; return o; };
    if (m || list.length < 2) return one(list.flatMap((e) => e[1]), m || M(list[0]?.[0] || 'paint'));
    const g = new THREE.Group(); for (const [k, l] of list) g.add(one(l, M(k))); return g;
  }
}
function wheel(b, x, y, z, r, axis = 'x', w = 0.28) {
  const rx = axis === 'z' ? Math.PI / 2 : 0, rz = axis === 'x' ? Math.PI / 2 : 0;
  b.cyl('#1c1a24', x, y, z, r, w, 16, rx, 0, rz); b.cyl('#e8e4d8', x, y, z, r * 0.5, w + 0.03, 10, rx, 0, rz); b.cyl('#c8302a', x, y, z, r * 0.2, w + 0.06, 6, rx, 0, rz);
}
// 小さな隊員と町の人。腕は 1 本だけ上げると手を振って見える
function person(b, x, y, z, { coat = '#d8402c', hat = '#f4c23a', ry = 0, s = 1, wave = false, stripe = true } = {}) {
  const k = (dx, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s];
  for (const q of [-0.09, 0.09]) { const [px, pz] = k(q, 0); b.cyl('#27304a', px, y + 0.15 * s, pz, 0.07 * s, 0.3 * s, 6); }
  b.taper(coat, x, y + 0.5 * s, z, 0.2 * s, 0.44 * s, 0.72, 10);
  if (stripe) b.cyl('#ffe680', x, y + 0.4 * s, z, 0.19 * s, 0.05 * s, 10);
  for (const q of [-0.21, 0.21]) { const up = wave && q > 0, [px, pz] = k(q, 0.02); b.cyl(coat, px, y + (up ? 0.82 : 0.52) * s, pz, 0.05 * s, 0.32 * s, 6, 0, ry, up ? -0.45 : q > 0 ? 0.3 : -0.3); }
  b.ball(pick(['#f0c098', '#b87c54', '#dca478']), x, y + 0.86 * s, z, 0.16 * s);
  b.ball(hat, x, y + 0.98 * s, z, 0.175 * s, 0.12 * s, 0.175 * s); b.cyl(hat, x, y + 0.95 * s, z, 0.22 * s, 0.03 * s, 12);
}

/* ---- 模様。1枚が4マス ---- */
const speckle = (g, r, n, m, a) => { for (let i = 0; i < m; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '50,25,20' : '255,245,225'},${a * r()})`; g.beginPath(); g.arc(r() * n, r() * n, 1 + r() * 3.5, 0, TAU); g.fill(); } };
const grain = (g, r, n, base, dark) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n); g.strokeStyle = dark;
  for (let i = 0; i < 130; i++) { g.lineWidth = 1 + r() * 2.5; g.globalAlpha = 0.15 + r() * 0.3; const y = r() * n; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= n; x += 64) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 6); g.stroke(); }
  g.globalAlpha = 1;
};
// 切手の縁のぎざぎざと消印の輪と波線
const postmark = (g, x, y, rad, col) => {
  g.strokeStyle = col; g.lineWidth = 4; for (const k of [1, 0.72]) { g.beginPath(); g.arc(x, y, rad * k, 0, TAU); g.stroke(); }
  for (let i = -2; i <= 2; i++) { g.beginPath(); for (let q = 0; q <= 90; q += 6) g[q ? 'lineTo' : 'moveTo'](x + rad * 0.9 + q, y + i * rad * 0.22 + Math.sin(q * 0.14) * 6); g.stroke(); }
};
const PAINT = {
  parlor(g, n, r) { grain(g, r, n, '#d99c62', '#6a3a20'); for (let x = 0; x < n; x += 128) { g.fillStyle = 'rgba(60,30,15,.55)'; g.fillRect(x, 0, 4, n); } postmark(g, 180, 330, 70, 'rgba(120,40,40,.4)'); },
  paper(g, n, r) {
    g.fillStyle = '#fbf0d4'; g.fillRect(0, 0, n, n); speckle(g, r, n, 900, 0.18);
    g.strokeStyle = 'rgba(70,110,170,.35)'; g.lineWidth = 3; for (let y = 24; y < n; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); }
    // 読めない手書きの模様
    g.strokeStyle = 'rgba(60,50,90,.6)'; for (let y = 56; y < n; y += 80) { g.beginPath(); let x = 40; g.moveTo(x, y); while (x < n - 60) { x += 8 + r() * 14; g.quadraticCurveTo(x - 6, y - 16 * r(), x, y + (r() - 0.5) * 8); if (r() < 0.12) { x += 24; g.moveTo(x, y); } } g.stroke(); }
    postmark(g, 120, 110, 54, 'rgba(180,60,50,.55)');
  },
  station(g, n, r) {
    g.fillStyle = '#9a6238'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const x = i * 170 + (j % 2) * 80, y = j * 128; g.fillStyle = `hsl(${24 + r() * 12},${45 + r() * 15}%,${40 + r() * 20}%)`; g.fillRect(x + 3, y + 3, 164, 122); g.fillStyle = '#e8c878'; for (const [a, b] of [[14, 14], [154, 14], [14, 110], [154, 110]]) { g.beginPath(); g.arc(x + a, y + b, 5, 0, TAU); g.fill(); } }
    speckle(g, r, n, 500, 0.25);
  },
  roller(g, n) {
    g.fillStyle = '#3a2c28'; g.fillRect(0, 0, n, n);
    for (let x = 0; x < n; x += 64) { const q = g.createLinearGradient(x + 6, 0, x + 58, 0); q.addColorStop(0, '#8a6a30'); q.addColorStop(0.45, '#ffe08a'); q.addColorStop(1, '#8a6028'); g.fillStyle = q; g.fillRect(x + 6, 0, 52, n); }
    g.fillStyle = '#b8382c'; for (const y of [0, n - 30]) g.fillRect(0, y, n, 30);
  },
  slide(g, n, r) {
    g.fillStyle = '#4a4660'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${250 + r() * 30},${12 + r() * 10}%,${34 + r() * 20}%)`; g.fillRect(i * 64 + 3, 0, 58, n); g.fillStyle = 'rgba(10,10,30,.5)'; g.fillRect(i * 64 + 3, r() * n, 58, 4); }
    g.fillStyle = '#f4d060'; g.fillRect(0, 20, n, 18); g.fillRect(0, 474, n, 18); speckle(g, r, n, 700, 0.2);
  },
  wing(g, n, r) {
    g.fillStyle = '#f0dcae'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 8) for (let x = (y / 8 % 2) * 8; x < n; x += 16) { g.fillStyle = 'rgba(130,95,40,.14)'; g.fillRect(x, y, 8, 8); }
    for (let x = 32; x < n; x += 128) { g.fillStyle = 'rgba(120,80,30,.45)'; g.fillRect(x, 0, 12, n); g.fillStyle = '#fff8e0'; g.fillRect(x + 12, 0, 4, n); g.fillStyle = '#8a4a2a'; for (let y = 8; y < n; y += 24) g.fillRect(x + 3, y, 6, 12); }
    // つぎあて
    for (const [x, y, c] of [[190, 90, '#c8584a'], [360, 330, '#4a78a0']]) { g.fillStyle = c; g.fillRect(x, y, 90, 70); g.strokeStyle = '#fff4d8'; g.setLineDash([10, 8]); g.lineWidth = 4; g.strokeRect(x + 7, y + 7, 76, 56); g.setLineDash([]); }
    speckle(g, r, n, 400, 0.2);
  },
  snow(g, n, r) {
    g.fillStyle = '#e8eefc'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 60; i++) { const x = r() * n, y = r() * n, q = g.createRadialGradient(x, y, 0, x, y, 30 + r() * 60); q.addColorStop(0, r() < 0.5 ? 'rgba(140,165,225,.35)' : 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }
    g.fillStyle = 'rgba(110,130,190,.55)'; for (let x = 20; x < n; x += 56) for (const s of [0, 1]) { g.beginPath(); g.ellipse(x + s * 28, 220 + s * 66, 9, 13, 1.4, 0, TAU); g.fill(); }
  },
  snowroad(g, n, r) {
    g.fillStyle = '#cfdcf6'; g.fillRect(0, 0, n, n); speckle(g, r, n, 1100, 0.2);
    for (const y of [140, 372]) { g.fillStyle = 'rgba(90,115,185,.55)'; g.fillRect(0, y - 13, n, 26); g.fillStyle = '#fff'; g.fillRect(0, y + 13, n, 6); }
    g.fillStyle = 'rgba(100,120,180,.5)'; for (let x = 0; x < n; x += 64) { for (const s of [-16, 16]) { g.beginPath(); g.arc(x + (s > 0 ? 26 : 0), 256 + s, 7, 0, TAU); g.fill(); } }
  },
  sweets(g, n, r) {
    g.fillStyle = '#6a5058'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 9; j++) for (let i = -1; i < 9; i++) { g.fillStyle = `hsl(${16 + r() * 26},${24 + r() * 26}%,${55 + r() * 25}%)`; g.beginPath(); g.ellipse(i * 60 + (j % 2) * 30 + r() * 6, j * 57 + 28, 27, 25, r(), 0, TAU); g.fill(); }
    speckle(g, r, n, 500, 0.2);
  },
  tower(g, n, r) {
    grain(g, r, n, '#b87848', '#4a2814'); for (let y = 0; y < n; y += 64) { g.fillStyle = 'rgba(50,25,10,.5)'; g.fillRect(0, y, n, 3); }
    g.fillStyle = '#c84838'; g.fillRect(96, 0, 320, n); g.fillStyle = '#f4d890'; for (const x of [112, 392]) g.fillRect(x, 0, 8, n); g.fillStyle = 'rgba(255,230,180,.7)'; for (let y = 32; y < n; y += 64) { g.save(); g.translate(256, y); g.rotate(Math.PI / 4); g.fillRect(-16, -16, 32, 32); g.restore(); }
  },
  table(g, n, r) {
    grain(g, r, n, '#d8ac80', '#5a2c14');
  },
  wall(g, n, r) { speckle(g, r, n, 600, 0.3); },
};
const tile = (k) => once('t_' + k, () => canvasTex(512, (g, n) => { const r = rng(k.length * 53 + k.charCodeAt(0)); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); (PAINT[k] || PAINT.wall)(g, n, r); }));
const SIDE = { parlor: '#7a4428', paper: '#e8c890', station: '#6a3a22', roller: '#8a2c24', slide: '#38344c', wing: '#c8a870', snow: '#9ab0e0', snowroad: '#98acde', sweets: '#7a5248', tower: '#7a3a28', table: '#5a2c18', main: '#8a5640' };

/* ---- 郵便の物 ---- */
const RED = '#d8382c', REDD = '#a82420', CREAM = '#fbf0d4', BRASS = '#e8b848', NAVY = '#27345a';
// 封筒。宛名は線の模様だけ
function envelope(b, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) {
  b.box(CREAM, x, y, z, 0.6 * s, 0.04 * s, 0.4 * s, rx, ry, rz); b.box(RED, x, y + 0.03 * s, z, 0.11 * s, 0.03 * s, 0.11 * s, rx, ry, rz);
}
function sackShape(b, x, y, z, s = 1) {
  b.ball('#b89060', x, y + 0.28 * s, z, 0.3 * s, 0.34 * s, 0.3 * s); b.ball('#c8a070', x, y + 0.6 * s, z, 0.13 * s); b.ring('#7a3a28', x, y + 0.55 * s, z, 0.12 * s, 0.03 * s);
}
let LAMPS = [];
function lampPost(b, l, x, y, z, h = 2.4) {
  LAMPS.push([x, y + h + 0.1, z]);
  b.cyl('#343048', x, y + h / 2, z, 0.06, h, 6); b.box('#343048', x, y + h, z, 0.34, 0.05, 0.34); l.ball('#ffd070', x, y + h + 0.2, z, 0.16); b.taper('#343048', x, y + h + 0.45, z, 0.26, 0.2, 0.1, 6);
}
const skirt = () => once('skirt', () => {
  const g = new THREE.ConeGeometry(1, 1, 16, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const k = Math.round(Math.atan2(p.getX(i), p.getZ(i)) / TAU * 16) & 1; p.setXYZ(i, p.getX(i) * (k ? 0.74 : 1.06), p.getY(i) + (k ? 0.09 : -0.05), p.getZ(i) * (k ? 0.74 : 1.06)); }
  g.computeVertexNormals(); return g;
});
function pine(b, x, y, z, s, snow = true) {
  b.cyl('#5a3a30', x, y + 0.25 * s, z, 0.12 * s, 0.5 * s, 5);
  for (let i = 0; i < 3; i++) { const r = (0.78 - i * 0.17) * s, at = y + (0.8 + i * 0.48) * s; b.add(skirt(), ['#245048', '#2c6054', '#347060'][i], x, at, z, 0, i * 1.3, 0, r, 0.8 * s, r); if (snow) b.add(skirt(), '#f0f4ff', x, at + 0.22 * s, z, 0, i * 1.3, 0, r * 0.52, 0.4 * s, r * 0.52); }
}
function house(b, l, x, y, z, w, d, h, wall, roof, ry = 0) {
  b.box(wall, x, y + h / 2, z, w, h, d, 0, ry); b.roof(roof, x, y + h, z, w + 0.3, d + 0.3, Math.min(w, d) * 0.45, ry);
  const c = Math.cos(ry), s = Math.sin(ry), k = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  const v = R() * 4 | 0;
  for (const u of [-w * 0.24, w * 0.24]) { const [px, pz] = k(u, d / 2 + 0.025); pane(px, y + h * 0.53, pz, ry, w * 0.19, h * 0.34, R() < 0.8, v); }
  for (const u of [-d * 0.22, d * 0.22]) { const [px, pz] = k(w / 2 + 0.025, u); pane(px, y + h * 0.53, pz, ry + Math.PI / 2, d * 0.18, h * 0.34, R() < 0.7, v); }
  // 軒と土台と煙突
  b.box('#fff0dc', x, y + h - 0.05, z, w + 0.2, 0.1, d + 0.2, 0, ry); b.box('#8a6a70', x, y + 0.1, z, w + 0.08, 0.2, d + 0.08, 0, ry);
  if (R() < 0.6) { const [px, pz] = k(w * rr(-0.3, 0.3), -d * 0.2), top = y + h + Math.min(w, d) * 0.45; b.box('#a87a78', px, top - 0.15, pz, 0.28, 0.7, 0.28, 0, ry); b.box('#5a3a30', px, top + 0.24, pz, 0.38, 0.09, 0.38, 0, ry); }
}

const winArt = () => once('winart', () => {
  const draw = (glow) => canvasTex(1024, (g, n) => {
    g.clearRect(0, 0, n, n); if (glow) { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); }
    const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (let i = 0; i < 8; i++) {
      const on = i < 4, v = i % 4, X = (i % 4) * 256, Y = Math.floor(i / 4) * 512 + 4, shut = v < 2 ? ['#3a7868', '#b8483c'][v] : null;
      const x = X + 70, y = Y + 62, w = 116, h = 350;
      const glass = () => { g.beginPath(); g.roundRect(x, y, w, h, v === 2 ? [58, 58, 4, 4] : 4); };
      const q = g.createLinearGradient(0, y, 0, y + h); (on ? ['#fff0b8', '#ffc860', '#e8883c'] : ['#8098c0', '#384c74', '#222c48']).forEach((c, j) => q.addColorStop(j / 2, c));
      if (glow) { if (on) { glass(); g.fillStyle = q; g.fill(); for (const s of [0, 1]) { g.fillStyle = 'rgba(90,30,10,.45)'; g.beginPath(); g.moveTo(x + s * w, y); g.quadraticCurveTo(x + w / 2 + (s ? 10 : -10), y + h * 0.2, x + s * w, y + h * 0.75); g.fill(); } box('#000', x + w / 2 - 6, y, 12, h); box('#000', x, y + h * 0.4, w, 16); } continue; }
      // 壁のくぼみの影と外枠
      g.fillStyle = 'rgba(40,16,20,.55)'; g.beginPath(); g.roundRect(x - 22, y - 30, w + 44, h + 56, v === 2 ? [80, 80, 8, 8] : 8); g.fill();
      g.fillStyle = '#fdf0da'; g.beginPath(); g.roundRect(x - 14, y - 18, w + 28, h + 36, v === 2 ? [72, 72, 6, 6] : 6); g.fill();
      glass(); g.fillStyle = q; g.fill();
      if (on) for (const s of [0, 1]) { g.fillStyle = 'rgba(190,70,50,.55)'; g.beginPath(); g.moveTo(x + s * w, y); g.quadraticCurveTo(x + w / 2 + (s ? 10 : -10), y + h * 0.2, x + s * w, y + h * 0.75); g.fill(); }
      else { g.strokeStyle = 'rgba(220,235,255,.45)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 16, y + h * 0.7); g.lineTo(x + w - 16, y + h * 0.25); g.stroke(); }
      box('rgba(30,10,16,.5)', x, y, w, 16); box('rgba(30,10,16,.4)', x, y, 10, h);
      box('#f4e2c4', x + w / 2 - 6, y, 12, h); box('#f4e2c4', x, y + h * 0.4, w, 16);
      if (shut) for (const sx of [X + 8, X + 196]) { box(shut, sx, y - 10, 50, h + 20); for (let k = y + 14; k < y + h - 8; k += 26) { box('rgba(0,0,0,.35)', sx + 6, k, 38, 8); box('rgba(255,255,255,.22)', sx + 6, k + 8, 38, 6); } box('rgba(255,255,255,.3)', sx, y - 10, 6, h + 20); }
      box('#e8ccb0', X + 46, y + h + 18, 164, 24); box('rgba(40,16,20,.45)', X + 46, y + h + 42, 164, 14);
      if (v === 3) { box('#8a5438', X + 52, y + h - 18, 152, 46); for (let k = 0; k < 40; k++) { g.fillStyle = ['#4a8a48', '#68a850', '#f05878', '#ffd040', '#fff0f0'][k * 7 % 5]; g.beginPath(); g.arc(X + 58 + (k * 37) % 142, y + h - 30 + (k * 13) % 22, 11, 0, TAU); g.fill(); } }
    }
  });
  const m = new THREE.MeshStandardMaterial({ map: draw(false), emissiveMap: draw(true), emissive: '#ffffff', emissiveIntensity: 0.9, alphaTest: 0.5, roughness: 0.55 });
  return m;
});
let WIN = [];
// 壁の面に窓を貼る。w,h はガラスと枠のおよその大きさ
function pane(x, y, z, ry, w, h, on = true, v = R() * 4 | 0) {
  const g = new THREE.PlaneGeometry(w * 1.75, h * 1.25), uv = g.attributes.uv, row = on ? 0 : 1;
  for (let i = 0; i < 4; i++) uv.setXY(i, (v + uv.getX(i)) / 4, 1 - (row + 1 - uv.getY(i)) / 2);
  D.position.set(x, y, z); D.rotation.set(0, ry, 0); D.scale.set(1, 1, 1); D.updateMatrix(); g.applyMatrix4(D.matrix); WIN.push(g);
}

/* ---- 玉の道より手前や下に来る地形の高さを抑える ---- */
function roadPoints(kit) {
  const { lv, world } = kit, pts = [];
  for (const c of lv.cells.values()) pts.push([c.x + 0.5, Math.min(...c.h), c.z + 0.5]);
  for (const s of lv.sheets) for (let i = 0; i < s.pts.length; i += 4) pts.push(s.pts[i]);
  for (const m of world.movers) if (m.type === 'tray') for (let k = 0; k <= 1.001; k += 0.08) pts.push([m.a[0] + (m.b[0] - m.a[0]) * k, m.a[1] + (m.b[1] - m.a[1]) * k - 1.6, m.a[2] + (m.b[2] - m.a[2]) * k]);
  return pts;
}
// (x,z) に置ける物の上の端。下の道は 1.4 下、手前の道は視線を空ける
function limitAt(pts, x, z, half) {
  let top = 99;
  for (const [px, py, pz] of pts) {
    const dx = x - px, dz = z - pz;
    if (Math.abs(dx) < half + 1 && Math.abs(dz) < half + 1) { top = Math.min(top, py - 1.4); continue; }
    const along = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071;
    if (side < half + 1.2 && along > 0 && along < 16) top = Math.min(top, py + 0.6 * (along - half) - 0.8);
  }
  return top;
}

const clump = () => once('clump', () => {
  const g = new THREE.SphereGeometry(1, 7, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * Math.sin(x * 7 + y * 3) * Math.sin(z * 6 + y * 5); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
});
// 遠い物は空気の色へ寄せる
const farness = (x, z) => smooth(46, 88, Math.max(-x, -z));
const TREES = [['#2a5c50', '#3a7860', '#549468'], ['#3c6a3c', '#54864a', '#74a454'], ['#1e4844', '#2c6054', '#3e7a62'], ['#6a7a30', '#8a9a3c', '#b0b850'], ['#8a6a2c', '#b48c38', '#d4b04c'], ['#8a4a34', '#aa6038', '#cc8444']];
// R を引く回数は 1 本につき 1 回。増やすと後ろの家や窓の並びが変わる
function tree(b, x, y, z, s = 1) {
  const q = R(), h = ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1, far = farness(x, z) * 0.4;
  const g = TREES[q < 0.3 ? 0 : q < 0.55 ? 1 : q < 0.68 ? 2 : q < 0.82 ? 3 : q < 0.93 ? 4 : 5].map((c) => '#' + C(c).lerp(C('#6f8c98'), far).getHexString());
  const ball = (c, x, y, z, r, sy = r, sz = r) => b.add(clump(), c, x, y, z, 0, x * 3, 0, r, sy, sz);
  s *= 0.62 + h * 0.63;
  b.stick('#4a3428', [x, y, z], [x, y + 0.9 * s, z], 0.1 * s, 5, 0.7);
  const form = h * 7 % 1;
  if (form < 0.24) { ball(g[0], x, y + 1.3 * s, z, 0.36 * s, 0.82 * s); ball(g[1], x + 0.08 * s, y + 1.7 * s, z, 0.22 * s, 0.42 * s); }
  else if (form < 0.52) { ball(g[0], x, y + 1.05 * s, z, 0.78 * s, 0.46 * s, 0.72 * s); ball(g[1], x + 0.2 * s, y + 1.36 * s, z - 0.1 * s, 0.46 * s, 0.34 * s); }
  else { ball(g[0], x, y + 1.15 * s, z, 0.6 * s, 0.5 * s, 0.6 * s); ball(g[1], x + 0.25 * s, y + 1.45 * s, z - 0.1 * s, 0.42 * s); ball(g[2], x - 0.2 * s, y + 1.55 * s, z + 0.15 * s, 0.3 * s); }
}

// 床の下の建物。れんがの壁と軒と窓
function block(b, l, col, cx, cz, w, d, top, { win = true, lit = 0.6, trim = '#f4dcb8' } = {}) {
  const h = top - GY, x1 = cx + w / 2, z1 = cz + d / 2;
  b.as('brick').box(col, cx, GY + h / 2, cz, w, h, d).as('paint');
  b.box(trim, cx, top - 0.28, cz, w + 0.3, 0.18, d + 0.3); b.box('#8a6a70', cx, GY + 0.2, cz, w + 0.3, 0.4, d + 0.3);
  if (!win) return;
  const v = R() * 3 | 0;
  for (let y = top - 1.5, row = 0; y > GY + 1; y -= 2.1, row++) {
    for (let u = -w / 2 + 1.1; u <= w / 2 - 0.8; u += 1.9) pane(cx + u, y, z1 + 0.03, 0, 0.7, 1, R() < lit, row % 2 ? 2 : v);
    for (let u = -d / 2 + 1.1; u <= d / 2 - 0.8; u += 1.9) pane(x1 + 0.03, y, cz + u, Math.PI / 2, 0.7, 1, R() < lit, row % 2 ? 2 : v);
  }
}
// 雪と岩の崖
const rock = () => once('rock', () => {
  const g = new THREE.SphereGeometry(1, 8, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 5 + y * 2) * Math.sin(z * 4 - y * 3); p.setXYZ(i, Math.sign(x) * Math.abs(x) ** 0.7 * k, Math.sign(y) * Math.abs(y) ** 0.7 * k, Math.sign(z) * Math.abs(z) ** 0.7 * k); }
  g.computeVertexNormals(); return g;
});
function cliff(b, cx, cz, w, d, top) {
  b.box('#6c74a0', cx, (GY + top) / 2 - 0.1, cz, w - 0.5, top - GY - 0.2, d - 0.5);
  for (let y = GY + 0.4; y < top - 0.7; y += 0.85) {
    for (let u = -w / 2 + 0.5; u <= w / 2 - 0.3; u += 0.95) b.add(rock(), pick(['#7880a8', '#8a94bc', '#666c94', '#98a0c8']), cx + u, y + rr(-0.2, 0.2), cz + d / 2 - 0.35, rr(0, 3), rr(0, 3), 0, rr(0.5, 0.65), rr(0.45, 0.6), 0.4);
    for (let u = -d / 2 + 0.5; u <= d / 2 - 0.3; u += 0.95) b.add(rock(), pick(['#7880a8', '#8a94bc', '#666c94', '#98a0c8']), cx + w / 2 - 0.35, y + rr(-0.2, 0.2), cz + u, rr(0, 3), rr(0, 3), 0, 0.4, rr(0.45, 0.6), rr(0.5, 0.65));
  }
  for (let u = -w / 2 + 0.2; u <= w / 2; u += 0.55) { b.ball('#eef2ff', cx + u, top - 0.3, cz + d / 2 - 0.15, 0.36, 0.22, 0.3, 0); b.taper('#dce8ff', cx + u + 0.2, top - 0.6 - rr(0, 0.15), cz + d / 2, 0.01, rr(0.25, 0.6), 0.07, 4); }
  for (let u = -d / 2 + 0.2; u <= d / 2; u += 0.55) b.ball('#eef2ff', cx + w / 2 - 0.15, top - 0.3, cz + u, 0.3, 0.22, 0.36, 0);
}
/* ---- 浜と仕分け場の町。通りに沿って軒を寄せて建てる ---- */
const inTown = (x, z) => x > -5 && x < 54 && z > -11 && z < 38 && !(x > 17 && z > 21) && x + z < 56 && Math.hypot(x - 30, z - 30) > 13 && Math.hypot(x - 46, z - 16) > 9 && Math.hypot(x - 24, z - 36) > 12;
// [x0, x1, z0, z1] 仕分け室・駅・郵便受け・線路・灯台
const NO_BUILD = [[4.5, 21.5, 6.5, 21.5], [3, 15, -4.2, 6], [18.5, 26, 8.5, 15], [-6, 19, 4.8, 8.8], [15, 21, 33, 39]];
const WALLS = ['#f4c8a0', '#e8a088', '#f4e4c0', '#c8b0d0', '#a8c4c8', '#e8c478', '#d89078'], ROOFS = ['#b8484a', '#4a5488', '#8a5a40', '#3a7068', '#c87040'];
function townHouse(S, b, l, kind, x, z, w, d, top) {
  const wall = pick(WALLS), roof = pick(ROOFS), y = GY, zf = z + d / 2, xf = x + w / 2;
  const v = R() * 4 | 0;
  const win = (px, py, pz, side, ww = 0.34, hh = 0.46) => pane(px + (side ? 0.008 : 0), py, pz + (side ? 0 : 0.008), side ? Math.PI / 2 : 0, ww, hh, R() < 0.65, v);
  const door = (px) => { b.box('#6a3c2c', px, y + 0.45, zf + 0.02, 0.44, 0.9, 0.05); b.box('#d8b0a0', px, y + 0.04, zf + 0.14, 0.66, 0.1, 0.26); };
  const chimney = (px, py) => { b.box('#8a4a40', px, py, z - d * 0.15, 0.3, 0.95, 0.3); b.box('#4a3038', px, py + 0.52, z - d * 0.15, 0.4, 0.1, 0.4); };
  const want = [3.6, 2, 2.2, 4.3, 3][kind], rise = [1, 0.3, 1.15, 1.5, 0.95][kind], h = Math.max(1.2, Math.min(want * rr(0.9, 1.1), top - rise * 0.7));
  S.box(wall, x, y + h / 2, z, w, h, d); b.box('#8a6a70', x, y + 0.09, z, w + 0.06, 0.18, d + 0.06);
  for (let v = -d / 2 + 0.55; v <= d / 2 - 0.4; v += 0.85) win(xf + 0.012, y + h - 0.55, z + v, true);
  if (kind === 0) { // 切妻を通りに向けた高い家
    S.roof(roof, x, y + h, z, d + 0.25, w + 0.16, rise, Math.PI / 2);
    for (let py = h - 0.55; py > 1.2; py -= 1) for (const u of [-w * 0.23, w * 0.23]) win(x + u, y + py, zf + 0.012, false);
    l.cyl('#ffd880', x, y + h + rise * 0.35, zf + 0.14, 0.16, 0.04, 10, Math.PI / 2); door(x - w * 0.18); chimney(x + w * 0.28, y + h + 0.5);
  } else if (kind === 1) { // 店。しまの日よけと飾り窓と看板
    S.box(roof, x, y + h + 0.1, z, w + 0.14, 0.22, d + 0.14); b.box('#fff0dc', x, y + h - 0.22, zf + 0.04, w * 0.7, 0.3, 0.07);
    for (let i = 0; i < 3; i++) b.ball(pick([RED, '#3a68b8', '#e8a030']), x - 0.3 + i * 0.3, y + h - 0.22, zf + 0.08, 0.09, 0.09, 0.03, 0);
    l.box('#ffd890', x + w * 0.12, y + 0.62, zf + 0.015, w * 0.55, 0.75, 0.02); b.box('#6a3c2c', x + w * 0.12, y + 0.62, zf + 0.04, 0.05, 0.75, 0.02); door(x - w * 0.32);
    const n = Math.round(w / 0.3), aw = pick([RED, '#2a7068', '#3a5890']); for (let i = 0; i < n; i++) b.box(i % 2 ? '#fff4e0' : aw, x - w / 2 + (i + 0.5) * w / n, y + 1.22, zf + 0.34, w / n, 0.07, 0.75, 0.38);
    for (let i = 0; i < 4; i++) b.ball(pick(['#e8a848', '#d8604a', '#88a850']), x - 0.2 + i * 0.27, y + 0.22, zf + 0.34, 0.13, 0.11, 0.13, 0);
  } else if (kind === 2) { // 屋根の大きな低い家。屋根窓
    S.roof(roof, x, y + h, z, w + 0.18, d + 0.4, rise);
    b.box(wall, x, y + h + 0.38, z + d * 0.33, 0.66, 0.5, 0.5); b.roof(roof, x, y + h + 0.63, z + d * 0.33, 0.62, 0.82, 0.32, Math.PI / 2); win(x, y + h + 0.38, z + d * 0.33 + 0.26, false, 0.26, 0.26);
    for (const u of [-w * 0.27, w * 0.27]) win(x + u, y + 0.95, zf + 0.012, false, 0.46, 0.46); door(x); chimney(x - w * 0.3, y + h + 0.6);
    for (const u of [-w * 0.27, w * 0.27]) { b.box('#8a5a40', x + u, y + 0.58, zf + 0.1, 0.6, 0.12, 0.16); for (let i = 0; i < 3; i++) b.ball(pick(['#f46080', '#f4d040', '#fff0f0']), x + u - 0.18 + i * 0.18, y + 0.7, zf + 0.12, 0.08, 0.08, 0.08, 0); }
  } else if (kind === 3) { // とがり屋根の細い塔の家
    S.taper(roof, x, y + h + rise / 2, z, Math.max(w, d) * 0.74, rise, 0.03, 4, 0, Math.PI / 4); b.ball(BRASS, x, y + h + rise + 0.08, z, 0.1, 0.1, 0.1, 0);
    for (let py = h - 0.55; py > 1.2; py -= 0.95) win(x, y + py, zf + 0.012, false, 0.42, 0.5);
    b.box('#fff0dc', x, y + h - 0.04, z, w + 0.18, 0.12, d + 0.18); door(x);
  } else { // 段々の破風の蔵
    S.roof(roof, x, y + h, z, d - 0.1, w, rise, Math.PI / 2);
    for (let i = 0; i < 3; i++) b.box(wall, x, y + h + 0.16 + i * 0.3, zf - 0.08, w * (1 - i * 0.3), 0.32, 0.16), b.box('#fff0dc', x, y + h + 0.33 + i * 0.3, zf - 0.08, w * (1 - i * 0.3) + 0.08, 0.07, 0.24);
    for (let py = h - 0.55; py > 1.3; py -= 1.05) for (const u of [-w * 0.27, 0, w * 0.27]) win(x + u, y + py, zf + 0.012, false, 0.28, 0.44);
    b.box('#5a3428', x, y + 0.55, zf + 0.02, 0.9, 1.1, 0.05); b.box('#8a5a40', x, y + 0.55, zf + 0.05, 0.05, 1.1, 0.02);
  }
}
function streets(kit, pts) {
  const bags = [0, 1, 2, 3].map(() => [new Bag(), new Bag(), new Bag()]);
  const free = (x, z, hw, hd) => inTown(x, z) && !NO_BUILD.some(([x0, x1, z0, z1]) => x + hw > x0 && x - hw < x1 && z + hd > z0 && z - hd < z1);
  let kind = 0;
  for (let j = 0, z = -9.2; z < 37; j++, z += 4.3) {
    for (let x = -5 + (j % 3) * 0.7, n = 0; x < 53; n++) {
      const [S, b, l] = bags[(x > 16 ? 1 : 0) + (z > 12 ? 2 : 0)];
      // 数軒ごとの切れ目は木と塀と街灯
      if (n % 5 === 4) {
        const cx = x + 0.75, top = limitAt(pts, cx, z, 0.8) - GY;
        if (free(cx, z, 0.7, 1) && top > 0.6) {
          b.box('#c89890', cx, GY + 0.28, z + 0.95, 1.5, 0.56, 0.18); b.box('#f4dcc0', cx, GY + 0.6, z + 0.95, 1.58, 0.1, 0.26);
          if (top > 2.2) tree(b, cx - 0.1, GY, z - 0.1, Math.min(1.15, top / 2.2)); if (top > 2.2) b.cyl('#343048', cx + 0.62, GY + 0.8, z + 1.45, 0.06, 1.6, 4), l.ball('#ffd070', cx + 0.62, GY + 1.78, z + 1.45, 0.17, 0.17, 0.17, 0), b.taper('#343048', cx + 0.62, GY + 2, z + 1.45, 0.24, 0.16, 0.1, 5);
        }
        x += 1.6; continue;
      }
      const k = (kind += 1 + (R() < 0.35 ? 1 : 0)) % 5, w = [1.7, 2.6, 2.7, 1.5, 2.8][k] * rr(0.92, 1.08), d = 2.1, cx = x + w / 2, zz = z + rr(-0.12, 0.12);
      const top = limitAt(pts, cx, zz, Math.max(w, d) / 2) - GY;
      if (free(cx, zz, w / 2, d / 2)) {
        if (top > 1.7) townHouse(S, b, l, k, cx, zz, w, d, top);
        else if (top > 0.5) { b.box('#c89890', cx, GY + 0.22, zz + 0.9, w, 0.44, 0.18); for (let i = 0; i < 3; i++) b.ball(pick(['#4a7a50', '#5a8a58', '#6a8a48']), cx - w / 3 + i * w / 3, GY + 0.22, zz, 0.42, 0.3, 0.42, 0); }
      }
      x += w + 0.1;
    }
  }
  for (const [S, b, l] of bags) for (const [g, m, sh] of [[S, null, true], [b, null, false], [l, GLOW(), false]]) if (Object.keys(g.parts).length) kit.group.add(g.mesh(m, sh));
}
/* ---- 草むらと木と花を、道から離れた所に散らす ---- */
function scatter(kit, pts) {
  const b = new Bag(), dot = (c, x, y, z, r, sy = r, sz = r) => b.ball(c, x, y, z, r, sy, sz, 0);
  const zone = (x, z) => (x > 18 && z > 24 ? 'beach' : x < -8 && x > -46 && z < -8 && z > -56 ? 'snow' : x < -46 || z < -46 ? 'hill' : 'field');
  for (let gz = -78; gz < 48; gz += 4.8) for (let gx = -86; gx < 48; gx += 4.8) {
    const x = gx + rr(-1.3, 1.3), z = gz + rr(-1.3, 1.3), k = zone(x, z), top = limitAt(pts, x, z, 1) - GY;
    if (inTown(x, z) || (x < -8 && x > -54 && z > -23 && z < 7) || top < 0.5 || (x + z > 52 && x > 6 && z > 6) || (x > 22 && z > 14) || (x > 14 && z > 30) || Math.hypot(x - 46, z - 46) < 26 || (x > -56 && x < 8 && z > -25 && z < 8)) continue;
    if (k === 'field') { if (top > 2.4) tree(b, x, GY, z, rr(0.8, 1.1)); else dot(pick(['#3a6a54', '#4a7a58', '#2e5a50']), x, GY + 0.15, z, rr(0.4, 0.8), 0.35, rr(0.4, 0.8)); }
    else if (k === 'snow') { if (top > 2.2 && R() < 0.7) pine(b, x, GY, z, Math.min(1.1, top / 2.6)); else dot('#e8f0ff', x, GY, z, rr(0.7, 1.4), 0.4, rr(0.7, 1.4)); }
    else if (k === 'hill') { if (top > 2.4 && R() < 0.5) tree(b, x, GY, z, rr(0.7, 1)); else for (let i = 0; i < 3; i++) dot(pick(['#f4e070', '#f8f4f0', '#f49ab8', '#ff8060']), x + rr(-1, 1), GY + 0.14, z + rr(-1, 1), 0.13); }
    else if (R() < 0.5) { dot(pick(['#d8b078', '#c89868', '#f4dcb0']), x, GY + 0.05, z, rr(0.2, 0.5), 0.14, rr(0.2, 0.4)); for (let i = 0; i < 4; i++) b.stick('#6a9a58', [x + 0.6, GY, z], [x + 0.6 + rr(-0.3, 0.3), GY + rr(0.35, 0.6), z + rr(-0.3, 0.3)], 0.035, 3, 0.2); }
  }
  kit.group.add(b.mesh(null, false));
  const copse = new Bag();
  for (const [x0, z0, x1, z1] of [[-55.5, -34, -55.5, 10], [-86, -35, -52, -35], [-49, -92, -49, -56], [-54, 10, -34, 10]]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    for (let d = 0; d < len; d += 1.9) {
      const x = x0 + (x1 - x0) * d / len + rr(-1.4, 1.4), z = z0 + (z1 - z0) * d / len + rr(-1.4, 1.4), top = limitAt(pts, x, z, 1) - GY;
      if (top > 2.6 && !inTown(x, z) && Math.sin(d * 0.6 + x0) > -0.6) tree(copse, x, GY, z, rr(0.75, 1.25));
    }
  }
  kit.group.add(copse.mesh(null, false));
}

/* ---- 地面。場所ごとに色を変える ---- */
const G0 = { x: -110, z: -110, s: 170 };
function groundTex() {
  return canvasTex(2048, (g, n) => {
    const r = rng(91), k = n / G0.s, X = (x) => (x - G0.x) * k, Z = (z) => (z - G0.z) * k;
    const blob = (x, z, rad, c, a = 1) => { const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad * k); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.7, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(X(x - rad), Z(z - rad), rad * 2 * k, rad * 2 * k); };
    const specks = (x0, x1, z0, z1, m, cols, s) => { for (let i = 0; i < m; i++) { g.fillStyle = pick(cols); g.beginPath(); g.ellipse(X(x0 + r() * (x1 - x0)), Z(z0 + r() * (z1 - z0)), s * k * (0.4 + r()), s * k * (0.3 + r() * 0.6), r() * 3, 0, TAU); g.fill(); } };
    // 草地
    const field = meadow().image, tile = 30 * k;
    for (let i = 0; i * tile < n; i++) for (let j = 0; j * tile < n; j++) { g.save(); g.translate((i + i % 2) * tile, (j + j % 2) * tile); g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); g.drawImage(field, 0, 0, tile + 1, tile + 1); g.restore(); }
    g.fillStyle = 'rgba(40,72,66,.2)'; g.fillRect(0, 0, n, n);
    for (const [ax, ay, bx, by] of [[X(-46), 0, X(-88), 0], [0, Z(-46), 0, Z(-88)]]) { const q = g.createLinearGradient(ax, ay, bx, by); q.addColorStop(0, 'rgba(142,136,176,0)'); q.addColorStop(1, 'rgba(142,136,176,.48)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }
    // 浜と海(手前右)
    for (const [x, z] of [[30, 30], [36, 22], [24, 36], [42, 40], [46, 16]]) blob(x, z, 13, '236,200,140');
    specks(20, 46, 20, 44, 900, ['#dcb878', '#f4dcaa'], 0.09);
    g.strokeStyle = 'rgba(250,240,210,.55)'; g.lineWidth = 0.14 * k; for (let i = 0; i < 40; i++) { const x = 20 + r() * 22, z = 22 + r() * 22; g.beginPath(); g.moveTo(X(x), Z(z)); g.quadraticCurveTo(X(x + 0.9), Z(z - 0.9), X(x + 1.8), Z(z - 1.8)); g.stroke(); }
    for (const [x, z] of [[46, 46], [52, 32], [32, 52], [58, 58], [56, 14], [14, 52], [20, 48], [50, 22]]) blob(x, z, 15, '46,118,150');
    for (let i = 0; i < 260; i++) { const a = r() * TAU, x = 46 + Math.cos(a) * 15 * r() - 2, z = 46 + Math.sin(a) * 15 * r() - 2; g.fillStyle = 'rgba(235,250,255,.6)'; g.fillRect(X(x), Z(z), (0.5 + r()) * k, 0.12 * k); }
    // 波打ち際より手前は海
    const shore = (x) => 54.5 - x + Math.sin(x * 0.8) * 0.8;
    g.beginPath(); g.moveTo(X(60), Z(60)); g.lineTo(X(10), Z(60)); for (let x = 10; x <= 60; x += 0.5) g.lineTo(X(x), Z(Math.min(60, shore(x)))); g.closePath(); g.fillStyle = '#2e86a8'; g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 900; i++) { const x = 8 + r() * 54, z = shore(x) + r() * r() * 24, a = 0.3 + r() * 0.8; g.strokeStyle = r() < 0.55 ? 'rgba(150,222,226,.4)' : 'rgba(14,62,100,.42)'; g.lineWidth = (0.07 + r() * 0.1) * k; g.beginPath(); g.moveTo(X(x - a), Z(z + a)); g.quadraticCurveTo(X(x - 0.25), Z(z - 0.25), X(x + a), Z(z - a)); g.stroke(); }
    g.restore();
    for (const [off, a, wd] of [[0, 0.95, 0.55], [0.9, 0.55, 0.22], [2.2, 0.3, 0.16]]) { g.strokeStyle = `rgba(240,252,255,${a})`; g.lineWidth = wd * k; g.beginPath(); for (let x = 10; x <= 60; x += 0.4) g.lineTo(X(x), Z(shore(x) + off + (off ? Math.sin(x * 2.1) * 0.25 : 0))); g.stroke(); }
    // 町の石畳と道
    for (let z = -11; z < 38; z += 0.72) for (let x = -5 + (Math.round(z / 0.72) % 2) * 0.45; x < 54; x += 0.9) { if (!inTown(x, z)) continue; g.fillStyle = '#8a6a74'; g.fillRect(X(x - 0.5), Z(z - 0.4), 1.05 * k, 0.85 * k); g.fillStyle = `rgb(${172 + r() * 36 | 0},${136 + r() * 28 | 0},${130 + r() * 24 | 0})`; g.beginPath(); g.roundRect(X(x - 0.4), Z(z - 0.3), 0.76 * k, 0.6 * k, 0.2 * k); g.fill(); }
    for (let z = -2; z < 27; z += 0.75) for (let x = -2; x < 25; x += 0.9) { if (Math.abs(x - z - 4 * Math.sin(z * 0.25)) > 3 && Math.abs(x + z - 24) > 2.4) continue; g.fillStyle = `rgba(${220 + r() * 30 | 0},${184 + r() * 25 | 0},${160 + r() * 20 | 0},.9)`; g.beginPath(); g.roundRect(X(x + (Math.round(z / 0.75) % 2) * 0.45), Z(z), 0.8 * k, 0.65 * k, 0.2 * k); g.fill(); }
    // 駅の砂利
    for (let x = 14; x > -30; x -= 7) blob(x, 2, 8, '86,78,96');
    specks(-30, 18, -5, 8, 1200, ['#726884', '#5c5470'], 0.12);
    for (const z of [6.4, 7.4]) { g.fillStyle = '#b0a8c0'; g.fillRect(X(-34), Z(z), 52 * k, 0.14 * k); } g.fillStyle = '#4a3a48'; for (let x = -34; x < 18; x += 0.8) g.fillRect(X(x), Z(6.1), 0.24 * k, 1.8 * k);
    // 嵐の海
    for (const [x, z] of [[-18, -12], [-28, -10], [-10, -18], [-36, -14], [-6, -28], [-4, -40]]) blob(x, z, 13, '24,48,84');
    // 雪
    for (const [x, z] of [[-22, -30], [-32, -28], [-40, -32], [-20, -42], [-32, -46], [-10, -56], [-44, -28], [-46, -42], [-42, -56], [-24, -58]]) blob(x, z, 11, '222,232,252');
    specks(-52, -4, -64, -26, 1100, ['#c4d0ec', '#f6f8ff', '#b0bce0'], 0.16);
    g.beginPath(); g.moveTo(X(-8), Z(-23));
    for (let x = -8; x >= -53; x -= 1) g.lineTo(X(x), Z(-23 + Math.sin(x * 0.7) * 0.7));
    for (let z = -23; z <= 7; z += 1) g.lineTo(X(-53.6 + Math.sin(z * 0.55) * 1.3 + Math.sin(z * 1.7) * 0.5), Z(z));
    for (let x = -53; x <= -8; x += 1) g.lineTo(X(x), Z(7.4 + Math.sin(x * 0.8) * 0.8));
    g.closePath(); g.strokeStyle = '#8a7884'; g.lineWidth = 2.2 * k; g.stroke(); g.fillStyle = '#183054'; g.fill();
    for (let i = 0; i < 700; i++) { const x = -52 + r() * 44, z = -22 + r() * 28, a = 0.5 + r(); g.strokeStyle = r() < 0.6 ? 'rgba(120,170,220,.3)' : 'rgba(6,14,36,.45)'; g.lineWidth = (0.07 + r() * 0.12) * k; g.beginPath(); g.moveTo(X(x - a), Z(z + a)); g.quadraticCurveTo(X(x - 0.3), Z(z - 0.3), X(x + a), Z(z - a)); g.stroke(); }
    // 朝の町と丘
    for (const [x, z] of [[-44, -44], [-52, -36], [-38, -54], [-54, -50]]) blob(x, z, 10, '188,128,104', 0.3);
    specks(-60, -34, -58, -34, 900, ['#c89a80', '#a87868', '#f4e070', '#f09ab0', '#6c9c58'], 0.2);
    for (const [x, z] of [[-68, -62], [-78, -52], [-64, -78], [-84, -74]]) blob(x, z, 15, '112,160,86');
    specks(-90, -54, -90, -46, 1600, ['#f4e070', '#f4f0e8', '#f09ab0', '#88b860'], 0.16);
  });
}
// 雪の山と家の丘。道の下をくぐる高さに抑えた地形
const meadow = () => once('meadow', () => canvasTex(1024, (g, n) => {
  // 区画ごとの作物。[地の色, うねの色, うねの間隔]
  const CROPS = [['#6aa44e', '#4c8444', 22], ['#84b450', '#a4c862', 0], ['#d2b455', '#a88a3c', 18], ['#b08660', '#805c48', 20], ['#4e8c58', '#376c4a', 26], ['#a8bc58', '#788e40', 16]];
  const r = rng(77), sites = Array.from({ length: 44 }, (_, i) => ({ x: r() * n, y: r() * n, c: CROPS[i % CROPS.length], a: r() * Math.PI })), at = (x, y) => { let a = 1e9, b = 1e9, s; for (const q of sites) { const d = Math.hypot(q.x - x, q.y - y); if (d < a) { b = a; a = d; s = q; } else if (d < b) b = d; } return [s, b - a]; };
  for (let y = 0; y < n; y += 3) for (let x = 0; x < n; x += 3) { const q = at(x, y)[0], [base, row, gap] = q.c, u = x * Math.cos(q.a) + y * Math.sin(q.a); g.fillStyle = gap && ((u % gap) + gap) % gap < gap * 0.42 ? row : base; g.fillRect(x, y, 3, 3); }
  for (let i = 0; i < 9000; i++) { const x = r() * n, y = r() * n; g.strokeStyle = r() < 0.5 ? 'rgba(220,232,130,.45)' : 'rgba(34,74,44,.4)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 3 - r() * 4); g.stroke(); }
  const dot = (x, y, rad, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); };
  // 境目の生け垣
  for (let i = 0; i < 26000; i++) { const x = r() * n, y = r() * n, [q, d] = at(x, y); if (d < 9 && q.c[2] !== 22) { const s = 4 + r() * 5; dot(x + 2, y + 3, s, 'rgba(22,40,38,.45)'); dot(x, y, s, ['#2c5c3c', '#3c6c40', '#4a7a44'][r() * 3 | 0]); dot(x - 2, y - 2, s * 0.45, '#689850'); } }
  // 曲がった道
  g.lineCap = 'round';
  for (const [a, b, c, d] of [[0.18, 0.42, 0.1, 0.3], [0.78, 0.6, 0.9, 0.72]]) for (const [w, col] of [[26, '#8c7050'], [18, '#e4cca0']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, a * n); g.bezierCurveTo(n * 0.33, b * n, n * 0.66, c * n, n, d * n); g.stroke(); }
  for (let i = 0; i < 90; i++) { const x = r() * n, y = r() * n, c = ['#fff4d0', '#ffd850', '#f8a0b8'][r() * 3 | 0]; for (let j = 0; j < 9; j++) dot(x + r() * 26 - 13, y + r() * 26 - 13, 2, c); }
}));
const drift_ = () => once('drift', () => canvasTex(512, (g, n) => {
  const r = rng(31); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 240; i++) { const x = r() * n, y = r() * n, w = 8 + r() * 40; g.strokeStyle = r() < 0.55 ? 'rgba(120,135,190,.28)' : 'rgba(255,255,255,.9)'; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.4, x + w, y + 3); g.stroke(); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(70,70,110,.22)'; g.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 2); }
}));
// 雪をかぶった岩
const snowRock = (b, x, y, z, r, turn) => {
  b.add(clump(), '#4e5678', x, y, z, 0, turn, 0, r, r * 0.72, r * 0.85);
  b.add(clump(), '#eef3ff', x, y + r * 0.44, z, 0, turn + 1.3, 0, r * 0.9, r * 0.38, r * 0.76);
};
function hills(kit, pts) {
  const make = (x0, x1, z0, z1, peaks, color, snowy) => {
    const nx = Math.round((x1 - x0) / 1.9), nz = Math.round((z1 - z0) / 1.9), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
    g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const P = g.attributes.position, col = new Float32Array(P.count * 3), c = C(color), w = C('#f4f7ff'), k = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i); let h = GY;
      for (const [px, pz, ph, pr] of peaks) h = Math.max(h, GY + (ph - GY) * clamp01(1 - Math.hypot(x - px, z - pz) / pr) ** 0.95);
      h += (Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.45 + Math.sin(x * 0.37 + z * 0.53) * 0.6) * clamp01((h - GY) / 3);
      h = Math.max(GY - 0.05, Math.min(h, limitAt(pts, x, z, 0.9), 99));
      if (z > -23 && (x < -8 || h < GY + 2.2)) h = GY - 1.2; // 波より低い裾は海の上に丸い板になって出る
      if (snowy && h < GY + 0.3) h = Math.min(h, GY - 0.6);
      P.setY(i, h); k.copy(c).multiplyScalar(0.93 + R() * 0.14); if (snowy) { k.lerp(w, smooth(0, 3.5, h - GY)); k.multiplyScalar(0.9 + 0.1 * Math.sin(h * 4.5 + x * 0.3)); } else k.lerp(C('#9a94bc'), farness(x, z) * 0.55); k.toArray(col, i * 3);
    }
    g.computeVertexNormals();
    if (snowy) { const N = g.attributes.normal, rockC = C('#565a80'); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), steep = smooth(0.12, 0.34, 1 - N.getY(i) + 0.08 * Math.sin(x * 1.7 + z * 2.3)); k.fromArray(col, i * 3).lerp(rockC, steep * 0.8 * (0.75 + 0.25 * Math.sin(P.getY(i) * 6 + x * 0.6))).toArray(col, i * 3); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const map = (snowy ? drift_() : meadow()).clone(); map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping; map.repeat.set((x1 - x0) / (snowy ? 14 : 34), (z1 - z0) / (snowy ? 14 : 34));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: 0.6, roughness: 0.92 })); m.receiveShadow = true; m.name = 'hill'; kit.group.add(m);
    const deco = new Bag();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i) + rr(-0.5, 0.5), y = P.getY(i), z = P.getZ(i) + rr(-0.5, 0.5), room = limitAt(pts, x, z, 0.9) - y;
      if (y - GY < 0.8 || room < 1.6 || R() > (snowy ? 0.24 : 0.12)) continue;
      const t = Math.min(1, room / 2.8) * rr(0.6, 1);
      if (snowy) { if (R() < 0.75) pine(deco, x, y - 0.25, z, t); else snowRock(deco, x, y - 0.22 * t, z, 0.65 * t, x); }
      else if (R() < 0.7) tree(deco, x, y - 0.25, z, t); else for (let j = 0; j < 4; j++) deco.ball(pick(['#f4e070', '#f8f4f0', '#f49ab8']), x + rr(-0.7, 0.7), y + 0.05, z + rr(-0.7, 0.7), 0.12, 0.12, 0.12, 0);
    }
    kit.group.add(deco.mesh(null, false));
  };
  make(-60, -2, -68, -14, [[-30, -26, 6, 14], [-42, -22, 4.5, 11], [-24, -46, 9, 17], [-8, -40, 7, 14], [-44, -62, 8, 15], [-14, -28, 3, 8]], '#8ea0c8', true);
  make(-100, -50, -100, -36, [[-64, -54, 8, 18], [-82, -76, 17, 22], [-58, -88, 12, 20], [-92, -52, 9, 16]], '#f0f4e8', false);
}

/* ---- 1 浜の机と子ども ---- */
const frond = () => once('frond', () => {
  const pos = [], idx = [], N = 12;
  for (let i = 0; i <= N; i++) { const s = i / N, y = 0.5 * s - 0.85 * s * s, w = 0.24 * Math.sin(Math.PI * (0.08 + 0.92 * s)) * (i % 2 ? 1 : 0.45); pos.push(s, y - 0.05, -w, s, y, 0, s, y - 0.05, w); }
  for (let i = 0; i < N; i++) for (const j of [0, 1]) { const a = i * 3 + j, c = a + 3; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(), n = pos.length / 3, back = [];
  for (let i = 0; i < idx.length; i += 3) back.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
  g.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...pos], 3)); g.setIndex([...idx, ...back]); g.computeVertexNormals(); return g;
});
function beach(kit) {
  const { group, anim } = kit, b = new Bag(), l = new Bag();
  // 机の脚と天板のふち
  for (const [x, z] of [[26.3, 26.3], [30.7, 26.3], [26.3, 30.7], [30.7, 30.7]]) b.box('#8a5030', x, (GY + 4) / 2 - 0.1, z, 0.34, 4 - GY - 0.2, 0.34);
  b.box('#a86438', 28.5, 3.74, 28.5, 5.4, 0.16, 5.4);
  // インク瓶と羽ペンと封ろう
  b.cyl('#27305a', 26.5, 4.28, 29.8, 0.34, 0.55, 10); b.cyl('#c8a050', 26.5, 4.62, 29.8, 0.18, 0.14, 8); b.stick('#f4f0e8', [26.5, 4.5, 29.8], [25.9, 5.5, 30.4], 0.05, 5); b.ball('#f4f0e8', 26.05, 5.25, 30.25, 0.08, 0.34, 0.2);
  b.cyl(RED, 30.6, 4.45, 27, 0.13, 0.9, 8); b.cyl('#fff0d0', 30.55, 4.45, 27.7, 0.16, 0.9, 8); l.ball('#ffb040', 30.55, 5.05, 27.7, 0.1);
  // 浜の小屋(道より奥の左)と灯
  house(b, l, 22.2, GY, 31.5, 3.6, 3.4, 3.4, '#e8d0a8', '#c85a40', 0.1);
  // 切手の一枚(ぎざぎざ)とひもで束ねた手紙
  for (const [x, z, c, ry] of [[30.2, 29.9, '#3a88b8', 0.2], [30.6, 28.8, '#d8603c', -0.3], [26.4, 27.3, '#4a9a68', 0.1]]) { b.box('#fff8ec', x, 4.012, z, 0.66, 0.012, 0.78, 0, ry); b.box(c, x, 4.022, z, 0.48, 0.012, 0.6, 0, ry); b.ball('#ffe080', x, 4.03, z, 0.14, 0.012, 0.14); for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { b.ball('#a86438', x + i * 0.1, 4.018, z + s * 0.39, 0.03, 0.012, 0.03); b.ball('#a86438', x + s * 0.33, 4.018, z + i * 0.11, 0.03, 0.012, 0.03); } }
  for (let i = 0; i < 4; i++) envelope(b, 26.6, 4.05 + i * 0.07, 26.6, 1.5, 0, i * 0.12); b.box('#c8485a', 26.6, 4.17, 26.6, 0.08, 0.34, 0.66); b.box('#c8485a', 26.6, 4.17, 26.6, 0.96, 0.34, 0.08);
  // 灯台
  for (let i = 0; i < 5; i++) b.taper(i % 2 ? RED : CREAM, 18, GY + 0.7 + i * 1.4, 36, 1.3 - i * 0.14, 1.4, (1.16 - i * 0.14) / (1.3 - i * 0.14), 12);
  l.cyl('#ffe890', 18, GY + 7.6, 36, 0.55, 0.7, 10); b.taper('#34406a', 18, GY + 8.3, 36, 0.85, 0.7, 0.05, 10);
  person(b, 30.2, GY + 0.1, 22.6, { s: 2.6, coat: '#3a88b8', hat: '#f4c23a', wave: true, ry: -0.5, stripe: false });
  // ヤシと舟と貝
  for (const [x, z, h] of [[32.6, 20.4, 4.6], [19, 33, 3.8], [37, 13, 3.4]]) {
    b.stick('#8a6040', [x, GY, z], [x + 0.5, GY + h, z - 0.3], 0.18, 6, 0.6);
    for (let i = 0; i < 8; i++) b.add(frond(), ['#3a8a58', '#56a060', '#6cb060'][i % 3], x + 0.5, GY + h, z - 0.3, 0, i / 8 * TAU + x, i % 2 ? 0.2 : -0.05, 2.3, 2.3, 2.3);
    for (let i = 0; i < 3; i++) b.ball('#8a5a2c', x + 0.5 + Math.cos(i * 2.1) * 0.2, GY + h - 0.2, z - 0.3 + Math.sin(i * 2.1) * 0.2, 0.19);
    for (let i = 1; i < 6; i++) b.cyl('#6a4428', x + i / 12, GY + h * i / 6, z - 0.3 * i / 6, 0.18 - i * 0.012, 0.09, 8);
  }
  b.ball('#b86838', 36, GY + 0.35, 28, 1.6, 0.55, 0.7); b.stick('#6a4830', [36, GY + 0.6, 28], [36, GY + 3, 28], 0.07); b.box(CREAM, 36.45, GY + 2.2, 28, 0.9, 1.4, 0.06);
  for (let i = 0; i < 26; i++) { const x = rr(22, 34); b.ball(pick(['#f4d0c0', '#fff0e0', '#e8a890']), x, GY + 0.08, rr(18, 52 - x), rr(0.1, 0.22), 0.08, 0.14); }
  group.add(b.mesh(), l.mesh(GLOW(), false));
}
/* ---- 2 郵便受けの口 ---- */
function mailbox(kit) {
  const { group } = kit, b = new Bag(), l = new Bag();
  // 口の門。玉はここから中へ落ちる
  for (const s of [-1.75, 1.75]) b.cyl(RED, 28.5 + s, 3.9, 22.8, 0.24, 2.4, 12);
  b.cyl(RED, 28.5, 5.3, 22.8, 0.42, 3.9, 14, 0, 0, Math.PI / 2); b.box('#201018', 28.5, 4.95, 23.05, 2.6, 0.22, 0.2); b.box(BRASS, 28.5, 4.78, 23.08, 2.8, 0.1, 0.18);
  b.ball(RED, 28.5, 5.65, 22.8, 0.8, 0.42, 0.42, 1); l.ball('#ffd060', 28.5, 6.15, 22.8, 0.16);
  // 中の筒の輪
  for (const [x, y, z, ry] of [[28.35, 3.15, 19.7, 0.1], [27, 2.55, 17.6, 0.75], [24.4, 2.1, 17, Math.PI / 2], [21.8, 1.5, 17, Math.PI / 2]]) {
    b.add(new THREE.TorusGeometry(1.62, 0.11, 6, 24, Math.PI), RED, x, y - 0.05, z, 0, ry); l.ball('#ffc060', x, y + 1.55, z, 0.1);
    for (const s of [-1, 1]) b.cyl(REDD, x + Math.cos(ry) * 1.62 * s, y - 1.2, z - Math.sin(ry) * 1.62 * s, 0.11, 2.3, 8);
  }
  // 奥に立つ大きな赤い郵便受け
  const X = 23, Z = 11.5;
  b.cyl(REDD, X - 1, GY + 0.4, Z, 2.2, 0.8, 18); b.cyl(RED, X - 1, GY + 3.6, Z, 1.9, 6, 20); b.cyl(REDD, X - 1, 3.8, Z, 2.1, 0.4, 20); b.ball(RED, X - 1, 4, Z, 1.95, 1.1, 1.95, 2); b.ball(BRASS, X - 1, 5.2, Z, 0.3);
  b.box('#201018', X - 0.2, 2.7, Z + 1.75, 1.3, 0.24, 0.3, 0, 0.45); b.box(CREAM, X - 0.1, 1.2, Z + 1.78, 1.1, 1.5, 0.12, 0, 0.45);
  for (let i = 0; i < 5; i++) b.box('#5a4a70', X - 0.1, 1.7 - i * 0.26, Z + 1.87, 0.7 - (i % 2) * 0.2, 0.05, 0.02, 0, 0.45);
  group.add(b.mesh(), l.mesh(GLOW(), false));
}
/* ---- 3 仕分け室 ---- */
function sorting(kit) {
  const { group, anim } = kit, b = new Bag(), l = new Bag();
  // 床下の壁と柱
  block(b, l, '#a45440', 8.5, 14.5, 4.9, 12.9, 0.75); block(b, l, '#a45440', 18.5, 17, 2.9, 5.9, 0.75); block(b, l, '#8a4038', 14, 17, 6, 1.6, 0.35, { win: false });
  // 区分け棚
  const shelf = (x, z, w, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry), k = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    b.box('#6a3820', x, 2.4, z, w, 2.9, 0.34, 0, ry);
    for (let y = 1.4; y < 3.8; y += 0.55) { const [px, pz] = k(0, 0.28); b.box('#c88a50', px, y - 0.24, pz, w, 0.07, 0.42, 0, ry); for (let u = -w / 2 + 0.3; u < w / 2 - 0.1; u += 0.5) { const [qx, qz] = k(u, 0.3); b.box('#c88a50', ...[qx - 0.25 * c, y, qz + 0.25 * s], 0.06, 0.55, 0.42, 0, ry); if (R() < 0.75) b.box(pick([CREAM, '#e8d0a0', '#d0e0f0', '#f4c8b8']), qx, y - 0.08, qz, 0.34, rr(0.16, 0.32), 0.14, 0, ry, rr(-0.25, 0.25)); } }
  };
  shelf(14, 13.2, 5.6, 0); shelf(5.4, 16, 7.6, Math.PI / 2); shelf(5.4, 10, 3.6, Math.PI / 2);
  // ころを支える車と歯車
  for (let x = 11.6; x < 17; x += 0.9) { b.cyl('#c8a048', x, 0.55, 18.45, 0.3, 0.14, 10, Math.PI / 2); b.cyl('#c8a048', x, 0.55, 15.55, 0.3, 0.14, 10, Math.PI / 2); }
  // 係の人と机と郵便袋
  person(b, 15, 1.0 - 4, 20.2, { s: 1.4, coat: NAVY, hat: NAVY, wave: true, stripe: false });
  person(b, 6.5, 1, 19.8, { s: 1.15, coat: '#4a6a9a', hat: NAVY, stripe: false, ry: 1.4 }); person(b, 7, 1, 8.7, { s: 1.1, coat: '#5a7a5a', hat: NAVY, stripe: false, ry: 0.8, wave: true });
  for (const [x, z, s] of [[6.6, 17.8, 1.1], [6.4, 16.8, 0.8], [19.4, 14.6, 0.8], [6.6, 12, 0.9]]) sackShape(b, x, 1, z, s);
  b.box('#b87848', 6.8, 1.4, 14.4, 1.1, 0.8, 1.6); for (let i = 0; i < 9; i++) envelope(b, 6.8 + rr(-0.3, 0.3), 1.83 + i * 0.03, 14.4 + rr(-0.5, 0.5), 0.9, 0, rr(-1, 1));
  // 天井の灯と空気の管
  for (const [x, z] of [[12, 14], [6.2, 13], [18, 13.6]]) lampPost(b, l, x, 1, z, 2.6);
  for (const [a, c] of [[[10.6, 1, 8.6], [10.6, 5.6, 8.6]], [[10.6, 5.6, 8.6], [13.5, 5.6, 9]], [[13.5, 5.6, 9], [13.5, 2, 13]], [[6.3, 1, 8.6], [6.3, 4.4, 8.6]], [[6.3, 4.4, 8.6], [5.3, 4.4, 14]]]) { b.stick(BRASS, a, c, 0.2, 8); b.ball(BRASS, c[0], c[1], c[2], 0.28); b.ring('#a87828', c[0], c[1] - 0.3, c[2], 0.24, 0.05); }
  group.add(b.mesh(), l.mesh(GLOW(), false));
  // 宙を舞う手紙と管の中の封筒
  const fly = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.03, 0.34), new THREE.MeshStandardMaterial({ color: CREAM, emissive: '#806a40', emissiveIntensity: 0.4 }), 26), O = new THREE.Object3D();
  const seed = Array.from({ length: 26 }, () => [rr(5.6, 19), rr(2.6, 4.8), rr(9, 14.6), R() * TAU]);
  fly.frustumCulled = false; group.add(fly);
  anim.push((t) => { seed.forEach(([x, y, z, p], i) => { O.position.set(x + Math.sin(t * 0.7 + p) * 0.6, y + Math.sin(t * 1.3 + p * 2) * 0.3, z + Math.cos(t * 0.6 + p) * 0.5); O.rotation.set(Math.sin(t * 2 + p) * 0.5, t * 0.6 + p, Math.cos(t * 1.7 + p) * 0.4); O.updateMatrix(); fly.setMatrixAt(i, O.matrix); }); fly.instanceMatrix.needsUpdate = true; });
}
/* ---- 4 夜の駅と陸橋 ---- */
function stationYard(kit, st) {
  const { group, anim } = kit, b = new Bag(), l = new Bag();
  block(b, l, '#76608c', 9, 1, 9.6, 7.6, 4.2, { lit: 0.75 }); block(b, l, '#76608c', -22, 1.5, 9.6, 6.6, 4.2, { lit: 0.75 });
  // 陸橋のアーチと線路
  for (let x = 1; x >= -15; x -= 3.2) { b.box('#8a7098', x, (GY + 2.2) / 2, 1, 0.8, 2.2 - GY, 2.4); b.add(new THREE.TorusGeometry(1.6, 0.26, 5, 14, Math.PI), '#9a80a8', x - 1.6, 1.15, 2.1); b.add(new THREE.TorusGeometry(1.6, 0.26, 5, 14, Math.PI), '#9a80a8', x - 1.6, 1.15, -0.1); }
  b.box('#7a6088', -6.5, 2.55, 1, 20, 0.34, 2.6);
  for (let x = 3.4; x >= -16.6; x -= 0.6) b.box('#4a3428', x, 2.76, 1, 0.18, 0.1, 2.2);
  for (const z of [0.3, 1.7]) b.box('#d8d0e0', -6.5, 2.84, z, 20, 0.08, 0.09);
  // 駅舎の屋根と時計
  for (const x of [5, 9, 12.6]) b.cyl('#4a3a60', x, 6, -2.7, 0.09, 3, 6);
  b.box('#c8485a', 8.8, 7.55, -3.3, 9, 0.16, 1.9, 0.16); for (let x = 4.5; x < 13.5; x += 0.6) b.taper(CREAM, x, 7.27, -2.42, 0.18, 0.3, 0.05, 4, Math.PI);
  b.cyl('#f8f0e0', 9, 6.75, -2.6, 0.55, 0.12, 20, Math.PI / 2); b.ring('#343048', 9, 6.75, -2.52, 0.56, 0.07, 0); b.box('#343048', 9, 6.92, -2.5, 0.05, 0.36, 0.02); b.box('#343048', 9.14, 6.75, -2.5, 0.28, 0.05, 0.02);
  for (const [x, z] of [[4.4, 4.6], [13.6, -2.6], [-26.6, 4.6], [-26.6, -1.6], [-17.4, -1.6]]) lampPost(b, l, x, 4.5, z, 1.9);
  person(b, 12.6, 4.5, 3.6, { s: 1.1, coat: NAVY, hat: RED, wave: true, stripe: false, ry: -1.6 }); person(b, -25.6, 4.5, 2.6, { s: 1.1, coat: '#8a5a8a', hat: '#f4c23a', ry: 1.4 });
  for (const [x, z] of [[12.8, -1], [12.4, -1.8], [-25.8, 0]]) sackShape(b, x, 4.5, z, 1.1);
  b.box('#b87848', 10.6, 4.85, 4.4, 1.6, 0.7, 0.7); envelope(b, 10.4, 5.23, 4.4, 1.1); envelope(b, 11, 5.23, 4.4, 1, 0, 0.6);
  group.add(b.mesh(), l.mesh(GLOW(), false));
  // 袋を掛ける柱。列車は止まらず、腕でさらう
  const post = new Bag(); post.box('#343048', -6, 3.8, -2.6, 0.22, 4.4, 0.22); post.box('#343048', -6, 5.95, -1.9, 0.14, 0.14, 1.5); post.box(BRASS, -6, 6.1, -2.6, 0.4, 0.3, 0.4); post.box('#8a7098', -6, (GY + 1.6) / 2, -2.6, 1, 1.6 - GY, 1);
  group.add(post.mesh());
  const sb = new Bag(); sackShape(sb, 0, -0.7, 0, 2.5); envelope(sb, 0, 0.05, 0.56, 0.9, 0, 0, -1.2); const sack = sb.mesh(); group.add(sack);
  const lampM = new THREE.MeshBasicMaterial({ color: '#50ff90', fog: false }), sig = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), lampM); sig.position.set(-6, 6.45, -2.6); group.add(sig);
  const ring = fx(new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffe890', transparent: true, depthWrite: false, fog: false }))); group.add(ring);
  const sparks = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.03, 0.22), new THREE.MeshBasicMaterial({ color: '#fff4d0', fog: false }), 14)), O = new THREE.Object3D(); sparks.frustumCulled = false; group.add(sparks);
  anim.push((t, w) => {
    const m = w.movers.find((q) => q.skin === 'train');
    if (m.s < 0.02 || st.caught > w.t) st.caught = undefined;
    else if (st.caught === undefined && m.going > 0 && m.px < -5.2) st.caught = w.t;
    const a = st.caught === undefined ? -1 : w.t - st.caught, k = clamp01(a / 0.45);
    if (a < 0) { sack.position.set(-6, 5.45, -1.35); sack.rotation.z = Math.sin(t * 2) * 0.08; }
    else { sack.position.set(-6 + (m.px + 0.95 + 6) * k, 5.45 + (m.py + 0.75 - 5.45) * k + Math.sin(k * Math.PI) * 1.2, -1.35 + (m.pz - 1.45 + 1.35) * k); sack.rotation.z = Math.sin(a * 9) * Math.exp(-a * 1.5) * 0.9; }
    lampM.color.set(a < 0 ? '#50ff90' : '#ff5040');
    ring.visible = sparks.visible = a >= 0 && a < 1.1;
    if (ring.visible) {
      ring.position.set(-6, 5.5, -1.35); ring.rotation.y = Math.PI / 4; ring.scale.setScalar(0.5 + a * 3.6); ring.material.opacity = 1 - a / 1.1;
      for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; O.position.set(-6 + Math.cos(q) * a * 3, 5.5 + Math.sin(q) * a * 2.2 - a * a, -1.35 + Math.sin(q * 3) * a); O.rotation.set(q + a * 8, a * 6, q); O.scale.setScalar(1.8 - a * 1.4); O.updateMatrix(); sparks.setMatrixAt(i, O.matrix); }
      sparks.instanceMatrix.needsUpdate = true;
    }
  });
}
const ripple = () => once('ripple', () => {
  const t = canvasTex(256, (g, n) => {
    const im = g.createImageData(n, n), waves = [[3, 1, 1], [-2, 4, 0.8], [7, 5, 0.45], [-9, 6, 0.35], [13, -11, 0.22]];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let dx = 0, dy = 0; for (const [a, b, k] of waves) { const c = Math.cos((x * a + y * b) / n * TAU + a * b) * k / Math.hypot(a, b); dx += c * a; dy += c * b; }
      const l = Math.hypot(dx * 0.45, dy * 0.45, 1), i = (y * n + x) * 4; im.data.set([128 - dx * 0.45 / l * 127, 128 + dy * 0.45 / l * 127, 128 + 127 / l, 255], i);
    }
    g.putImageData(im, 0, 0);
  });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 3.5); return t;
});
const spray = () => once('spray', () => canvasTex(128, (g, n) => {
  const r = rng(5); g.clearRect(0, 0, n, n);
  // 細い波頭の線と、その後ろ(-x)に散る小さな泡
  for (let i = 0; i < 420; i++) {
    const v = r() * 2 - 1, bubble = i % 3 === 0, x = n * 0.62 + Math.sin(v * 7) * 7 - (bubble ? r() * r() * 52 : (r() - 0.5) * 9), y = n / 2 + v * 60;
    g.fillStyle = `rgba(255,255,255,${(1 - v * v) * (bubble ? 0.25 + r() * 0.4 : 0.55 + r() * 0.45)})`; g.beginPath(); g.arc(x, y, bubble ? 0.8 + r() * 2 : 2 + r() * 3 * (1 - Math.abs(v)), 0, TAU); g.fill();
  }
}));

/* ---- 5 嵐の海と郵便飛行機 ---- */
function plane(kit, st) {
  const { group, anim } = kit, b = new Bag(), l = new Bag();
  // 胴は翼の下。機首は -x、尾は +x
  const Z = -12, Y = 3.9;
  b.stick('#c8402c', [-27.6, Y, Z], [-21, Y, Z], 1.05, 12, 0.95); b.stick('#c8402c', [-21, Y, Z], [-15.4, Y + 0.3, Z], 1, 12, 0.3); b.ball('#e8b848', -27.7, Y, Z, 0.5, 1.05, 1.05); b.ball('#e8b848', -28.3, Y, Z, 0.42);
  for (const x of [-25.6, -24.9]) b.cyl(CREAM, x, Y, Z, 1.09, 0.3, 14, 0, 0, Math.PI / 2);
  b.box(CREAM, -15.8, Y + 0.45, Z, 1.3, 0.14, 4); b.box('#c8402c', -15.5, Y + 1.3, Z, 1.1, 1.6, 0.14);
  // 操縦席の鳥打帽の郵便屋
  b.ball('#3a2c28', -26.6, Y + 0.95, Z, 0.55, 0.25, 0.55); person(b, -26.6, Y + 0.45, Z, { s: 1.1, coat: '#8a5a34', hat: '#5a3a28', wave: true, ry: -1.2, stripe: false }); b.box('#9ad8f0', -27.25, Y + 1.25, Z, 0.08, 0.4, 0.8, 0, 0, -0.3);
  // 翼の支柱と車輪、翼の端の灯
  for (const z of [-6, -18]) for (const x of [-23.6, -20.6]) b.stick('#7a4a30', [x, 5.0, z], [x, Y, Z + Math.sign(z - Z) * 0.8], 0.08, 5);
  for (const z of [-10.6, -13.4]) { b.stick('#343048', [-23.5, Y - 0.6, Z], [-23.8, Y - 1.8, z], 0.09, 5); wheel(b, -23.8, Y - 1.9, z, 0.5, 'z'); }
  l.ball('#ff5040', -24.55, 5.25, -5, 0.14); l.ball('#50ff90', -24.3, 5.15, -19.6, 0.14);
  group.add(b.mesh(), l.mesh(GLOW(), false));
  const prop = new THREE.Group(), pb = new Bag(); for (const a of [0, TAU / 3, TAU * 2 / 3]) pb.box('#5a3a28', 0, Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.08, 1.7, 0.2, a); prop.add(pb.mesh(null, false)); prop.position.set(-28.75, Y, Z); group.add(prop);
  // 波
  const sg = new THREE.PlaneGeometry(60, 30, 90, 48); sg.rotateX(-Math.PI / 2); sg.translate(-23, 0, -8);
  const swell = (x, z, t) => GY + 0.7 + Math.sin(x * 0.55 - t * 2.6 + z * 0.3) * 0.75 + Math.sin(z * 0.9 + t * 1.7) * 0.3;
  // うねりの稜線の白い泡
  const foam = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spray(), transparent: true, opacity: 0.95, depthWrite: false }), 80)); foam.frustumCulled = false; group.add(foam);
  const fz = Array.from({ length: 80 }, (_, i) => [-20 + (i % 16) * 1.6 + rr(-0.7, 0.7), i % 5, rr(0.6, 1.3)]);
  const fa = V3(), fb = V3(), fd = V3(), ahead = V3(0, 0, 1), fc = new THREE.Color(), deep = C('#2c5890'), pale = C('#dcefff');
  // 雲の切れ間から落ちる光の柱
  const beamM = shaft('#cfe0ff', 0.55, 0.45);
  const beams = [[-36, -13, 3], [-33, -20, 1.8], [-27, -25, 2.2], [-12, -17, 1.6]].map(([x, z, r]) => { const m = fx(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r, 17, 18, 1, true), beamM)); m.position.set(x, GY + 8, z); m.rotation.z = -0.28; group.add(m); return m; });
  // 翼の下を走る稲光
  const boltM = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false });
  const haloM = new THREE.MeshBasicMaterial({ color: '#7890ff', fog: false, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
  const bolts = [[-30, -6.5], [-27.5, -19.5], [-31, -13]].map(([x, z]) => {
    const core = [], halo = [];
    const path = (a, c, width, depth) => {
      let line = [a, c];
      for (let d = 0, amp = 1.3; d < depth; d++, amp *= 0.52) line = line.flatMap((p, i) => i ? [[(p[0] + line[i - 1][0]) / 2 + rr(-amp, amp), (p[1] + line[i - 1][1]) / 2 + rr(-amp, amp) * 0.3, (p[2] + line[i - 1][2]) / 2 + rr(-amp, amp)], p] : [p]);
      for (let i = 1; i < line.length; i++) {
        const u = V3(...line[i - 1]), v = V3(...line[i]), d = v.clone().sub(u), k = 1 - 0.6 * i / line.length;
        for (const [list, r] of [[core, width * k], [halo, width * k * 4.5]]) { const g = new THREE.CylinderGeometry(r * 0.85, r, d.length(), 5, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())); g.translate((u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2); list.push(g); }
        if (depth > 3 && i % 5 === 3) path(line[i], [line[i][0] + rr(-2.5, 2.5), line[i][1] - rr(1.2, 2.6), line[i][2] + rr(-1.5, 1.5)], width * k * 0.45, 3);
      }
    };
    path([x, 8, z], [x + rr(-2, 2), GY + 1, z + rr(-1.5, 1.5)], 0.07, 4);
    const m = fx(new THREE.Group()); m.add(fx(new THREE.Mesh(mergeGeometries(core), boltM)), fx(new THREE.Mesh(mergeGeometries(halo), haloM))); m.visible = false; group.add(m); return m;
  });
  const spark = new THREE.PointLight('#a8c0ff', 0, 24, 1.3); spark.position.set(-27, 4, -10); group.add(spark);
  const P = sg.attributes.position, base = P.array.slice(), col = new Float32Array(P.count * 3), ca = C('#1c4470'), cb = C('#5890b8'), white = C('#d8ecff'), k = new THREE.Color(); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sea = new THREE.Mesh(sg, new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#0e1a3a', shininess: 40, emissive: '#081428', normalMap: ripple(), normalScale: new THREE.Vector2(0.5, 0.5) })); sea.receiveShadow = true; group.add(sea);
  // くじらも郵便袋を背に泳ぐ
  const wh = new Bag(); wh.ball('#4a6890', 0, 0, 0, 2.2, 0.95, 1.1, 2); wh.ball('#e0e8f0', -0.3, -0.3, 0, 1.9, 0.7, 0.9, 2); wh.stick('#4a6890', [1.8, 0, 0], [3.2, 0.5, 0], 0.4, 7, 0.3); for (const s of [-0.5, 0.5]) { wh.ball('#4a6890', 3.4, 0.65, s, 0.5, 0.12, 0.45); wh.ball('#101828', -1.5, 0.15, s * 1.9, 0.14); }
  sackShape(wh, 0, 0.8, 0, 1.3); envelope(wh, 0.7, 0.95, 0.2, 1.4, 0.2, 0.5);
  const whale = wh.mesh(); group.add(whale);
  const jet = fx(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.8 }), 30)), O = new THREE.Object3D(); jet.frustumCulled = false; group.add(jet);
  // 流れる雨と雲
  const rain = fx(new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: '#d0e4ff', transparent: true, opacity: 0.5, depthWrite: false }), 280)); rain.frustumCulled = false; group.add(rain);
  const drops = Array.from({ length: 280 }, () => [R(), R(), R()]);
  const cloudM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#8898ff', emissiveIntensity: 0 });
  const clouds = Array.from({ length: 7 }, (_, i) => { const c = new Bag(); for (let j = 0; j < 5; j++) c.ball(i % 2 ? '#565c80' : '#444a70', j * 1.1 - 2.2, rr(-0.2, 0.3), rr(-0.5, 0.5), rr(0.8, 1.5), rr(0.4, 0.7), rr(0.8, 1.3)); const m = c.mesh(null, false); m.traverse((o) => { if (o.material) o.material = cloudM; }); group.add(m); return [m, i * 6, rr(0.2, 2.4), -4 - i * 3.4]; });
  anim.push((t, w) => {
    prop.rotation.x = t * 24;
    for (let i = 0; i < P.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], y = swell(x, z, t); P.array[i * 3 + 1] = Math.max(y, GY + 0.04); const crest = clamp01((y - GY - 1.35) * 2.2) * (0.5 + 0.5 * Math.sin(x * 4.1 + z * 2.7) * Math.sin(z * 5.3 - x * 1.9 + t * 3)); k.copy(ca).lerp(cb, clamp01(y - GY - 0.9) * 0.8).lerp(white, crest * st.storm * 0.35).toArray(col, i * 3); }
    sea.material.normalMap.offset.set(-t * 0.14, t * 0.05); sg.computeVertexNormals();
    fz.forEach(([z, n, len], i) => {
      // sin が山になる x を列ごとに追い、両端を波の面に沿わせる。奥(-z)ほど細く海の色へ
      const x = -52 + ((((Math.PI / 2 + t * 2.6 - z * 0.3) / 0.55 + n * TAU / 0.55 + 52) % (5 * TAU / 0.55)) + 5 * TAU / 0.55) % (5 * TAU / 0.55);
      const near = clamp01((z + 20) / 18), h = len * (i % 2 ? st.storm : 0.7 + 0.3 * st.storm) * (x > 4 || x < -52 ? 0 : 1);  // なぎは半分だけ
      fa.set(x + h * 0.545, swell(x + h * 0.545, z - h, t), z - h); fb.set(x - h * 0.545, swell(x - h * 0.545, z + h, t), z + h); fd.subVectors(fb, fa);
      O.position.addVectors(fa, fb).multiplyScalar(0.5); O.position.y = swell(x, z, t) + 0.07; O.quaternion.setFromUnitVectors(ahead, fd.normalize());
      O.scale.set(h > 0 ? 0.24 + 0.26 * near : 0, 1, h * 1.15); O.updateMatrix(); foam.setMatrixAt(i, O.matrix); foam.setColorAt(i, fc.copy(deep).lerp(pale, 0.15 + 0.85 * near));
    });
    if (foam.instanceColor) foam.instanceColor.needsUpdate = true;
    foam.instanceMatrix.needsUpdate = true;
    beamM.uniforms.o.value = 0.2 * st.storm * (0.8 + 0.2 * Math.sin(t * 1.3)); beams.forEach((m) => { m.visible = st.storm > 0.05; });
    const q = (t + 1.3) % 5.3, n = q < 0.8 ? 0 : q > 2.4 && q < 3.2 ? 1 : -1;
    bolts.forEach((m, i) => { m.visible = st.storm > 0.3 && n >= 0 && (n === 0 ? i !== 1 : i === 1) && Math.sin(q * 40) > -0.85; });
    P.needsUpdate = true; sg.attributes.color.needsUpdate = true;
    const lit = st.storm > 0.3 && n >= 0 ? Math.max(0, Math.sin((n ? q - 2.4 : q) * 22)) * (1 - (n ? q - 2.4 : q)) : 0;
    spark.intensity = lit * 90; spark.position.z = n ? -18 : -8; cloudM.emissiveIntensity = lit * 0.7;
    for (const [m, x0, y, z] of clouds) { m.visible = st.storm > 0.05; m.scale.setScalar(Math.min(1, st.storm * 1.6)); }
    for (const [m, x0, y, z] of clouds) m.position.set(-44 + (t * 5 + x0) % 42, y + 1.5, z < -18 ? z - 10 : -26 + (z % 3));
    whale.position.set(-13 + Math.sin(t * 0.2) * 3, GY + 0.9 + Math.sin(t * 0.9) * 0.35, -15 + Math.cos(t * 0.2) * 2); whale.rotation.z = Math.sin(t * 0.9 + 1) * 0.08;
    for (let i = 0; i < 30; i++) { const p = (t * 0.6 + i / 30) % 1; O.position.set(whale.position.x - 1.1 + Math.sin(i * 7) * p * 0.8, whale.position.y + 0.9 + Math.sin(p * Math.PI) * 2.2, whale.position.z + Math.cos(i * 5) * p * 0.8); O.rotation.set(0, 0, 0); O.scale.setScalar(1 - p * 0.5); O.updateMatrix(); jet.setMatrixAt(i, O.matrix); }
    jet.instanceMatrix.needsUpdate = true;
    rain.visible = st.storm > 0.05; rain.material.opacity = 0.45 * st.storm;
    const bl = w.ball;
    drops.forEach(([a, c, d], i) => { O.position.set(bl.x - 12 + ((a * 24 + t * 7) % 24), bl.y - 4 + ((c * 12 - t * 16) % 12 + 12) % 12, bl.z - 12 + d * 24); O.rotation.set(0, 0, -1.12); O.scale.set(1, 1, 1); O.updateMatrix(); rain.setMatrixAt(i, O.matrix); });
    rain.instanceMatrix.needsUpdate = true;
  });
}
/* ---- 6 雪の峠と犬ぞり ---- */
function pass(kit, pts) {
  const { group, anim, lv } = kit, b = new Bag(), l = new Bag();
  cliff(b, -21.5, -25, 9.2, 10.2, 5.1);
  for (let i = 0; i < 90; i++) { const x = rr(-52, -10), z = rr(-58, -20), s = rr(0.6, 1.4), top = limitAt(pts, x, z, s * 0.8); const y = Math.max(GY, Math.min(top - s * 2.4, GY + rr(0, 4))); if (top - GY > s * 2.4 && z < -23) pine(b, x, y, z, s); }
  // 峠の道しるべと番小屋
  house(b, l, -14, 3.4, -30, 2.8, 2.6, 1.8, '#a86848', '#f0f4ff', 0.3); b.box('#8898c0', -14, (GY + 3.4) / 2, -30, 3.4, 3.4 - GY, 3.2);
  for (const [x, z] of [[-17.6, -20.4], [-25.6, -29.6], [-17.6, -29.6]]) lampPost(b, l, x, 5.3, z, 1.2);
  for (const [x, z] of [[-17.6, -24], [-17.6, -26], [-19, -29.6], [-21, -29.7]]) pine(b, x, 5.3, z, 0.8);
  group.add(b.mesh(), l.mesh(GLOW(), false));
  // 帯の外側に雪の段を付けて、その上を犬ぞりが並んで走る
  const road = lv.sheets.find((s) => s.skin === 'snowroad'), line = road.line, side = (u) => { const p = line(u), a = line(u - 0.01), c = line(u + 0.01), dx = c[0] - a[0], dz = c[2] - a[2], q = Math.hypot(dx, dz) || 1; let nx = -dz / q, nz = dx / q; if (nx + nz > 0) { nx = -nx; nz = -nz; } return [p[0] + nx * 3, p[1] - 0.35, p[2] + nz * 3, Math.atan2(-dz, dx)]; };
  // ひと続きの吹きだまり。道の下から肩を丸くして、外側は丘の面へなだらかに下ろす
  const hill = group.children.filter((o) => o.name === 'hill'), ray = new THREE.Raycaster(), down = V3(0, -1, 0);
  const ground = (x, z) => { ray.set(V3(x, 40, z), down); const h = ray.intersectObjects(hill, false)[0]; return h ? h.point.y : GY; };
  const N = 56, S = 14, IN = [[-1.55, -1.7], [-1.6, -0.95], [-1.3, -0.45], [-0.6, -0.14]], M = IN.length + S + 2, at = [], uv = [], col = [], tri = [], top = C('#f4f7ff'), under = C('#8894cc'), k = new THREE.Color();
  const sec = [...Array(N + 1)].map((_, i) => {
    const v = i / N, u = v - 0.6 * Math.sin(v * 2 * Math.PI) / (2 * Math.PI), [x, y, z] = side(u)  , p = line(u), nx = (x - p[0]) / 3, nz = (z - p[2]) / 3, end = Math.sqrt(smooth(0, 0.3, u) * smooth(0, 0.3, 1 - u)), e = Math.min(1, u / 0.34, (1 - u) / 0.34), cap = Math.sqrt(e * (2 - e));  // cap: 両端を丸くすぼめる
    const crest = -1.6 + 1.52 * end + 0.07 * Math.sin(u * 19) * end, wob = 1 + 0.14 * Math.sin(u * 14 + 1) + 0.06 * Math.sin(u * 29);
    const fall = (a) => Math.min(5, Math.max(0.3, crest - ground(x + nx * a, z + nz * a) + y + 0.35));
    let width = Math.max(1 + 2.4 * end, Math.min(3.8, fall(3)) * 1.2) * wob * cap;
    while (width > 1.2 && fall(width) > 4.6) width *= 0.9;  // 丘の縁より先へは張り出さない
    return { u, x, y, z, nx, nz, end, cap, crest, width, depth: fall(width) };  // 裾は外縁の真下の地面まで下ろす。u は両端ほど細かい
  });
  for (let t = 0; t < 6; t++) { for (const key of ['width', 'depth']) { const d = sec.map((c, i) => (c[key] * 2 + sec[Math.max(0, i - 1)][key] + sec[Math.min(N, i + 1)][key]) / 4); sec.forEach((c, i) => { c[key] = d[i]; }); } }
  sec.forEach((c) => { c.depth *= c.cap; });
  // 風の筋の起伏。斜面の途中だけに付ける
  const ripple2 = (x, z) => Math.sin(x * 1.5 + z * 0.8 + Math.sin(z * 0.9) * 1.6) * 0.6 + Math.sin(x * 0.6 - z * 1.7) * 0.4;
  const slope = ({ x, y, z, nx, nz, crest, width, depth }, q) => {
    const a = 0.1 + q * width, px = x + nx * a, pz = z + nz * a, wave = ripple2(px, pz), h = crest - depth * q * q * (2 - q) + wave * 0.28 * Math.sin(Math.PI * q);
    return { a, px, pz, wave, py: Math.max(y + h, ground(px, pz) - 0.35) };
  };
  for (const c of sec) {
    const { x, y, z, nx, nz, cap, crest, width } = c;
    const vert = (a, up, shade) => { const px = x + nx * a, py = y + up, pz = z + nz * a; at.push(px, py, pz); uv.push((px + py * 0.4) / 14, (pz - py * 0.6) / 14); k.copy(under).lerp(top, clamp01(shade)).toArray(col, col.length); };
    for (const [a, h] of IN) vert(a, crest + h + 0.08, smooth(-1.8, -0.1, h));
    for (let j = 0; j <= S; j++) { const q = j / S, v = slope(c, q); vert(v.a, v.py - y, 1 - 0.55 * smooth(0.15, 1, q) + 0.4 * v.wave * Math.sin(Math.PI * q)); }
    // すそは外へ広げて雪の斜面の中へ
    const a = width + 1.6 * cap + 0.2;
    vert(a, ground(x + nx * a, z + nz * a) - y - 0.7, 0.55);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b2 = a + M; tri.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
  const drift = new THREE.BufferGeometry(); drift.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); drift.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); drift.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); drift.setIndex(tri); drift.computeVertexNormals();
  // 明暗の境が折れ目に見えないよう、法線を上へ寄せる。陰は頂点の色で付ける
  const nrm = drift.attributes.normal, nv = V3();
  for (let i = 0; i < nrm.count; i++) { nv.fromBufferAttribute(nrm, i).multiplyScalar(0.65).add(V3(0, 0.35, 0)).normalize(); nrm.setXYZ(i, nv.x, nv.y, nv.z); }
  const snowMap = drift_().clone(); snowMap.wrapS = snowMap.wrapT = THREE.MirroredRepeatWrapping;
  const ledge = new THREE.Mesh(drift, new THREE.MeshStandardMaterial({ vertexColors: true, map: snowMap, bumpMap: snowMap, bumpScale: 0.6, roughness: 0.92, side: THREE.DoubleSide })); ledge.receiveShadow = true; group.add(ledge);
  // 帯が重なって面の高さが式から出せないので、上から当てて置く
  const rocks = new Bag(), probe = new THREE.Raycaster(), on = (x, z) => { probe.set(V3(x, 40, z), V3(0, -1, 0)); const hit = probe.intersectObject(ledge)[0]; return hit ? hit.point.y : ground(x, z); };
  for (const [x, z, r] of [[-39.4, -24.9, 0.75], [-38.9, -27, 0.45], [-32.4, -28.9, 0.5]]) snowRock(rocks, x, on(x, z) - r * 0.2, z, r, x);
  for (const [x, z, s] of [[-38.1, -25.7, 0.6], [-38.7, -25.9, 0.42]]) pine(rocks, x, on(x, z) - 0.1, z, s);
  group.add(rocks.mesh(null, false));
  const dog = (col) => { const d = new Bag(); d.ball(col, 0, 0.45, 0, 0.42, 0.24, 0.2); d.ball(col, 0.42, 0.68, 0, 0.19); d.ball('#fff4e8', 0.58, 0.63, 0, 0.1, 0.08, 0.09); d.ball('#20182a', 0.67, 0.65, 0, 0.04); for (const s of [-0.09, 0.09]) { d.taper(col, 0.4, 0.89, s, 0.06, 0.16, 0.05, 4); d.ball('#20182a', 0.57, 0.73, s * 0.8, 0.027); } d.stick(col, [-0.38, 0.52, 0], [-0.62, 0.8, 0], 0.06, 5); d.box(RED, 0.24, 0.55, 0, 0.1, 0.34, 0.42); const g = new THREE.Group(), body = d.mesh(), legs = []; g.add(body); for (const [x, z] of [[0.24, 0.12], [0.24, -0.12], [-0.24, 0.12], [-0.24, -0.12]]) { const q = new Bag(); q.cyl(col, 0, -0.18, 0, 0.055, 0.36, 5); const m = q.mesh(null, false); m.position.set(x, 0.38, z); g.add(m); legs.push(m); } g.userData.legs = legs; return g; };
  const team = new THREE.Group(), dogs = ['#8a6a58', '#d8d0c8', '#4a4458'].map((c, i) => { const d = dog(c); d.position.set(0.6 + i * 0.95, 0, i % 2 ? 0.25 : -0.25); team.add(d); return d; });
  const sb = new Bag(); for (const s of [-0.34, 0.34]) { sb.box('#8a4a28', -1.1, 0.08, s, 1.7, 0.07, 0.08); sb.box('#8a4a28', -0.2, 0.2, s, 0.3, 0.07, 0.08, 0, 0, 0.7); } sb.box(RED, -1.15, 0.33, 0, 1.3, 0.3, 0.78); sackShape(sb, -0.85, 0.45, 0, 1.1); person(sb, -1.8, 0.1, 0, { s: 1.0, coat: '#3a68b8', hat: RED, wave: true, ry: 1.57, stripe: false }); sb.stick('#3a2c28', [-0.2, 0.45, 0], [2.6, 0.55, 0], 0.02, 4);
  team.add(sb.mesh()); group.add(team);
  let u = 0.06;
  anim.push((t, w) => {
    const bl = w.ball; let want = 0.06;
    if (bl.x < -24.5 && bl.z > -37.5 && bl.y > 4.5) { let bd = 1e9; for (let i = 0; i <= 40; i++) { const p = line(i / 40), d = (p[0] - bl.x) ** 2 + (p[2] - bl.z) ** 2; if (d < bd) { bd = d; want = Math.min(0.94, i / 40 + 0.1); } } }
    else if (bl.x < -30 && bl.z <= -37.5) want = 0.94;
    const moving = Math.abs(want - u) > 0.004; u += Math.max(-0.006, Math.min(0.006, want - u));
    const [x, y, z, ry] = side(u); team.position.set(x, y, z); team.rotation.y = ry;
    dogs.forEach((d, i) => { d.userData.legs.forEach((m, j) => { m.rotation.z = moving ? Math.sin(t * 16 + i * 2 + (j % 3 ? Math.PI : 0)) * 0.7 : 0; }); d.position.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.1 : 0; });
  });
  // 雪
  const snow = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 300)), O = new THREE.Object3D(); snow.frustumCulled = false; group.add(snow);
  const fl = Array.from({ length: 300 }, () => [R(), R(), R()]);
  anim.push((t, w) => { const bl = w.ball; snow.visible = bl.z < -18 && bl.x > -44; if (!snow.visible) return; fl.forEach(([a, c, d], i) => { O.position.set(bl.x - 12 + a * 24 + Math.sin(t + i) * 0.4, bl.y - 3 + ((c * 10 - t * 1.4) % 10 + 10) % 10, bl.z - 12 + d * 24); O.updateMatrix(); snow.setMatrixAt(i, O.matrix); }); snow.instanceMatrix.needsUpdate = true; });
}
/* ---- 7 朝の坂の町 ---- */
function town(kit, pts) {
  const { group, anim } = kit, b = new Bag(), l = new Bag();
  block(b, l, '#d88c6c', -38, -41, 9.6, 9.6, 5.5, { lit: 0.25, trim: '#fff0dc' }); block(b, l, '#c87868', -61.5, -41.5, 8.6, 8.6, 8.5, { lit: 0.25, trim: '#fff0dc' });
  // 自転車が上る石の坂と手すり
  for (let i = 0; i < 26; i++) { const k = i / 26, x = -43.2 - k * 14, y = 3.0 + 3 * smooth(0, 1, k); b.box('#8a6468', x, (GY + y) / 2 - 0.1, -41, 0.56, y - GY - 0.2, 3.2); for (let j = 0; j < 5; j++) b.box(pick(['#c89890', '#e0bca8', '#b08488', '#d8a890']), x, y, -42.4 + j * 0.7, 0.5, 0.18, 0.62); if (i % 2 === 0) for (let h = GY + 0.5; h < y - 0.5; h += 0.8) b.box(pick(['#a87a78', '#b88a80']), x + 0.3, h, -39.38, 1.02, 0.66, 0.06); }
  // 色とりどりの家。坂の奥に段々に並べる
  const WALL = ['#f4a088', '#f4d890', '#98c8d8', '#c8e0a8', '#e0b0d0', '#fff0dc', '#f0c0a0'], ROOF = ['#c04a40', '#3a6890', '#4a8068', '#8a5080', '#d07838'];
  for (let i = 0; i < 46; i++) {
    const x = -34 - (i % 9) * 3.6 + rr(-0.7, 0.7), z = -49 - Math.floor(i / 9) * 3.8 + rr(-0.6, 0.6), top = limitAt(pts, x, z, 1.4), base = Math.max(GY, 1.5 + Math.floor(i / 9) * 1.3 + Math.max(0, -x - 46) * 0.2), h = Math.min(rr(2, 3.6), top - base - 1);
    if (h < 1 || (x < -52 && z < -48)) continue;
    b.box('#a87868', x, (GY + base) / 2, z, 3, base - GY, 3); house(b, l, x, base, z, rr(2, 2.8), 2.4, h, pick(WALL), pick(ROOF), pick([0, Math.PI / 2]));
  }
  // パン屋と花と洗濯物
  b.box('#f4e4c8', -35.2, 6.15, -45.2, 2.2, 0.7, 0.9); for (let i = 0; i < 7; i++) b.ball('#e8a848', -36 + i * 0.27, 6.58, -45.2 + (i % 2) * 0.2, 0.17, 0.12, 0.13);
  for (let i = 0; i < 9; i++) b.box(i % 2 ? '#fff0d0' : RED, -36.2 + i * 0.26, 7.6, -45.4, 0.26, 0.08, 1.3, 0.3);
  for (const x of [-36.3, -34.1]) b.cyl('#8a5a34', x, 6.7, -45.6, 0.06, 1.8, 6);
  person(b, -33.8, 5.8, -44, { s: 1.1, coat: '#f4f0e4', hat: '#f4f0e4', wave: true, ry: 0.4, stripe: false }); person(b, -42.2, 5.8, -44.8, { s: 0.85, coat: '#e8604a', hat: '#8a5a34', wave: true });
  for (const [x, z] of [[-42.4, -37], [-42.4, -45.2], [-33.8, -45.4]]) lampPost(b, l, x, 5.8, z, 1.5);
  for (let i = 0; i < 40; i++) { const x = rr(-42.8, -33.4), z = -45.9; b.ball(pick(['#f46080', '#f4d040', '#fff', '#8860d0']), x, 5.95, z, 0.11); }
  for (let i = 0; i < 14; i++) { const x = -43.5 - i * 0.9, y = 10 - Math.sin(i / 13 * Math.PI) * 0.7 + i * 0.12; b.box(pick([CREAM, RED, '#88b8e0', '#f4d060']), x, y, -45, 0.6, 0.75, 0.04, 0, 0, rr(-0.1, 0.1)); b.stick('#5a4a50', [x, y + 0.4, -45], [x - 0.9, y + 0.5, -45], 0.015, 3); }
  group.add(b.mesh(), l.mesh(GLOW(), false));
}
/* ---- おばあさん。顔は +z 向き。腰掛けた高さが y=0 ---- */
const std1 = (color, o) => new THREE.MeshPhysicalMaterial({ color, ...o });
const curve = (pts, r, seg = 16, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, sides);
// 毛糸のメリヤス編み。色にも凹凸にも使う
const knit = () => once('knit', () => {
  const t = canvasTex(256, (g, n) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
    for (let y = -16; y < n + 16; y += 16) for (let x = 0; x < n; x += 16) for (const s of [-1, 1]) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 8 + s * 6, y); g.lineTo(x + 8 + s * 1.5, y + 13); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});
const HEAD = { rx: 0.74, ry: 0.74, rz: 0.7, y: 2.55, z: 0.04 };
const jaw = (v) => 1 - 0.15 * smooth(0, 1, -v);
const bulge = (u, v) => 0.085 * Math.exp(-((Math.abs(u) - 0.52) ** 2 + (v + 0.3) ** 2) / 0.06) + 0.06 * Math.exp(-(u * u + (v + 0.8) ** 2) / 0.03);
// 顔の面の手前の z。目や口やしわはここに沿わせる
const face = (x, y, lift = 0.012) => { const v = (y - HEAD.y) / HEAD.ry, u = x / (HEAD.rx * jaw(v)), w = Math.sqrt(Math.max(0, 1 - u * u - v * v)); return HEAD.z + w * HEAD.rz + bulge(u, v) * w + lift; };
function headGeo() {
  const g = new THREE.SphereGeometry(1, 48, 36), p = g.attributes.position, c = new Float32Array(p.count * 3), skin = C('#f2c6a2'), rose = C('#e8827a'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i), front = Math.max(0, w);
    p.setXYZ(i, u * HEAD.rx * jaw(v), v * HEAD.ry + HEAD.y, w * HEAD.rz + bulge(u, v) * front + HEAD.z);
    const blush = Math.exp(-((Math.abs(u) - 0.56) ** 2 + (v + 0.3) ** 2) / 0.028) * front;
    k.copy(skin).lerp(rose, Math.min(0.75, blush)).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
// 白髪。生え際より下と顔の側は頭の中へ沈めて隠し、まげへ向かう毛の筋を彫る
function hairGeo() {
  const g = new THREE.SphereGeometry(1, 80, 48), p = g.attributes.position, c = new Float32Array(p.count * 3), a = C('#f4f1f6'), b = C('#c4bfd2'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i), line = 0.7 - 0.36 * u * u + 0.035 * Math.sin(u * 9);
    const open = w > -0.05 ? v - line : v + 0.72, inside = smooth(-0.07, 0.04, open);
    const flow = Math.sin(Math.atan2(u, v - 0.35) * 34 + w * 5 + Math.sin(v * 7 + u * 5) * 1.3), r = (0.86 + 0.14 * inside) * (1 + 0.022 * flow * inside);
    p.setXYZ(i, u * 0.805 * r * (v < 0 ? jaw(v) : 1), v * 0.795 * r + HEAD.y + 0.02, w * 0.775 * r - 0.02);
    k.copy(a).lerp(b, clamp01(0.5 - flow * 0.6)).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
// 回して作る布。ひだは周りの波
function drape(profile, fold, waves, depth, from = 0, sweep = TAU) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 96, from, sweep), p = g.attributes.position;
  const y0 = profile[0][1], y1 = profile[profile.length - 1][1];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), low = 1 - clamp01((y - y0) / (y1 - y0));
    const q = 1 + (Math.sin(a * waves) + 0.5 * Math.sin(a * waves * 2.3 + 1)) * fold * low;
    p.setXYZ(i, x * q, y, z * q * depth);
  }
  g.computeVertexNormals(); return g;
}
// 材質ごとに1つの形へまとめる
function weld(G) {
  G.updateMatrixWorld(true);
  const by = new Map();
  G.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && o.material.map) && !(k === 'color' && o.material.vertexColors)) g.deleteAttribute(k); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
  const out = new THREE.Group();
  for (const [m, l] of by) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = o.receiveShadow = !m.transparent; out.add(o); }
  return out;
}
function granny() {
  const G = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, o) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (o || G).add(m); return m; };
  const skin = std1('#ffffff', { vertexColors: true, roughness: 0.62, sheen: 0.35, sheenColor: C('#ffd0b0'), emissive: '#6a2a18', emissiveIntensity: 0.12 });
  const hand = std1('#f2c6a2', { roughness: 0.62, sheen: 0.35, sheenColor: C('#ffd0b0'), emissive: '#6a2a18', emissiveIntensity: 0.12 });
  const hair = std1('#ffffff', { vertexColors: true, roughness: 0.42, sheen: 0.8, sheenColor: C('#ffffff'), sheenRoughness: 0.35 });
  const strand = std1('#f6f3f8', { roughness: 0.4, sheen: 0.8, sheenColor: C('#ffffff') });
  const silver = std1('#e8ecf4', { metalness: 1, roughness: 0.14, envMapIntensity: 1.8 });
  const dark = std1('#3a2430', { roughness: 0.5 }), brow = std1('#b4aec2', { roughness: 0.8 }), crease = std1('#c98a6c', { roughness: 0.8 }), lip = std1('#b4484a', { roughness: 0.4, clearcoat: 0.3 });
  const kt = knit().clone(), kt2 = knit().clone(); kt.repeat.set(16, 6); kt2.repeat.set(3, 10);
  const wool = std1('#cf8f8c', { map: kt, bumpMap: kt, bumpScale: 3, roughness: 1, sheen: 1, sheenColor: C('#ffd8d0'), sheenRoughness: 0.5, side: THREE.DoubleSide });
  const sleeve = std1('#7c4e86', { roughness: 0.95, sheen: 0.7, sheenColor: C('#d8b0e8'), side: THREE.DoubleSide });
  const gown = sleeve, lace = std1('#f8f0e4', { roughness: 0.9, sheen: 0.6, sheenColor: C('#ffffff'), side: THREE.DoubleSide }), wrap = std1('#cf8f8c', { map: kt2, bumpMap: kt2, bumpScale: 3, roughness: 1, sheen: 1, sheenColor: C('#ffd8d0') });

  add(drape([[1.2, 0], [1.14, 0.25], [0.92, 0.75], [0.76, 1.25], [0.68, 1.65], [0.5, 1.92], [0.3, 2.02]], 0.05, 11, 0.68), gown);
  // 毛糸の肩かけ。前は胸で合わせ、すそに房を下げる
  const shawl = [[1.06, 0.98], [1.04, 1.12], [0.9, 1.45], [0.72, 1.74], [0.48, 1.95], [0.34, 2.02]];
  add(drape(shawl, 0.025, 7, 0.76, 0.2, TAU - 0.4), wool);
  for (let i = 0; i <= 54; i++) { const a = 0.2 + (TAU - 0.4) * i / 54, q = 1.06 * (1 + (Math.sin(a * 7) + 0.5 * Math.sin(a * 16.1 + 1)) * 0.025); const x = Math.sin(a) * q, z = Math.cos(a) * q * 0.76; add(curve([[x, 0.99, z], [x * 1.03, 0.88, z * 1.04], [x * 1.04 + Math.sin(i * 7) * 0.02, 0.76, z * 1.05]], 0.018, 4, 4), wrap); }
  // レースの衿と銀のブローチ
  add(drape([[0.53, 1.89], [0.43, 2.0], [0.28, 2.09]], 0, 1, 0.85), lace);
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; add(new THREE.SphereGeometry(0.052, 10, 8), lace, Math.sin(a) * 0.53, 1.885, Math.cos(a) * 0.45).scale.y = 0.45; }
  add(new THREE.TorusGeometry(0.1, 0.026, 8, 28), silver, 0, 1.78, 0.6).rotation.x = -0.45;
  add(new THREE.SphereGeometry(0.082, 24, 16), std1('#38a0a8', { roughness: 0.08, clearcoat: 1, metalness: 0.2 }), 0, 1.782, 0.605).scale.z = 0.6;

  const head = new THREE.Group(); head.position.set(0, 0, 0); G.add(head);
  const put = (geo, mat, x, y, z) => add(geo, mat, x, y, z, head);
  put(headGeo(), skin);
  put(hairGeo(), hair);
  // まげ。巻いた毛の筋とかんざし
  const bun = put(new THREE.SphereGeometry(0.4, 40, 28), strand, 0, 3.42, -0.26); bun.scale.set(1, 0.82, 0.95);
  for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.4 * Math.sin((i + 1) / 8 * Math.PI) , 0.022, 5, 32), strand); t.position.set(0, -0.4 * Math.cos((i + 1) / 8 * Math.PI), 0); t.rotation.x = Math.PI / 2 + Math.sin(i * 2.1) * 0.2; t.rotation.y = Math.cos(i * 1.7) * 0.2; t.castShadow = true; bun.add(t); }
  put(curve([[-0.56, 3.3, -0.2], [0.5, 3.66, -0.28]], 0.025, 4), silver); put(new THREE.SphereGeometry(0.085, 20, 14), std1('#d83848', { roughness: 0.1, clearcoat: 1 }), 0.54, 3.675, -0.28);
  // 生え際とこめかみのほつれ毛
  for (const s of [-1, 1]) {
    put(curve([[s * 0.68, 2.78, 0.2], [s * 0.76, 2.5, 0.28], [s * 0.66, 2.28, 0.34], [s * 0.72, 2.18, 0.34]], 0.017, 18, 4), strand);
    // 耳と耳飾り
    put(new THREE.TorusGeometry(0.11, 0.048, 10, 24), hand, s * 0.69, 2.46, 0.1).rotation.y = s * 1.35;
    put(new THREE.SphereGeometry(0.042, 16, 12), silver, s * 0.73, 2.31, 0.14);
    // 笑って細めた目。弓なりの線とまつ毛
    const ex = s * 0.29, pt = (dx, y) => [ex + dx, y, face(ex + dx, y, 0.018)];
    put(curve([pt(-0.115, 2.565), pt(-0.055, 2.625), pt(0, 2.643), pt(0.055, 2.625), pt(0.115, 2.565)], 0.024, 20), dark);
    for (const d of [-0.115, 0.115]) put(new THREE.SphereGeometry(0.024, 10, 8), dark, ...pt(d, 2.565));
    put(curve([pt(s * 0.105, 2.575), pt(s * 0.165, 2.56)], 0.012, 4, 5), dark);
    put(curve([pt(-s * 0.02 - 0.13, 2.86), pt(-s * 0.02, 2.915), pt(0.13, 2.87)], 0.028, 14), brow);
    // 目じりと口もとと額のしわ
    for (const [y0, y1] of [[2.6, 2.635], [2.55, 2.53]]) put(curve([pt(s * 0.19, y0), pt(s * 0.29, y1)], 0.0085, 6, 4), crease);
    put(curve([pt(-0.09, 2.49), pt(0, 2.475), pt(0.09, 2.495)], 0.008, 8, 4), crease);
    put(curve([[s * 0.13, 2.4, face(s * 0.13, 2.4)], [s * 0.25, 2.29, face(s * 0.25, 2.29)], [s * 0.31, 2.16, face(s * 0.31, 2.16)]], 0.0095, 14, 4), crease);
    // 銀の丸めがね
    put(new THREE.TorusGeometry(0.205, 0.022, 10, 56), silver, ex, 2.59, 0.775).rotation.y = s * 0.12;
    put(new THREE.CircleGeometry(0.205, 40), std1('#d8ecff', { transparent: true, opacity: 0.09, roughness: 0.03, metalness: 0.4, depthWrite: false }), ex, 2.59, 0.775).rotation.y = s * 0.12;
    put(curve([[s * 0.49, 2.62, 0.76], [s * 0.68, 2.65, 0.48], [s * 0.74, 2.6, 0.14], [s * 0.72, 2.46, 0.06]], 0.016, 20), silver);
  }
  put(curve([[-0.1, 2.66, 0.78], [0, 2.69, 0.8], [0.1, 2.66, 0.78]], 0.017, 10), silver);
  for (const y of [2.98, 3.04]) put(curve([-0.17, -0.05, 0.08, 0.18].map((x, i) => [x, y + (i % 3 ? 0.012 : 0), face(x, y, 0.004)]), 0.006, 12, 4), crease);
  const nose = put(new THREE.SphereGeometry(0.095, 24, 18), hand, 0, 2.41, face(0, 2.41, 0.005)); nose.scale.set(1, 0.85, 0.85);
  const mouth = [-3, -2, -1, 0, 1, 2, 3].map((k) => [k * 0.075, 2.14 + k * k * 0.016 + 0.03, face(k * 0.075, 2.17 + k * k * 0.016, 0.012)]);
  put(curve(mouth, 0.026, 36, 8), lip); for (const e of [mouth[0], mouth[6]]) put(new THREE.SphereGeometry(0.028, 12, 10), lip, ...e);
  head.position.set(0, 0, 0);
  // 腕とそで口と手
  for (const s of [-1, 1]) {
    add(curve([[s * 0.62, 1.66, 0.08], [s * 0.9, 1.2, 0.3], [s * 0.72, 0.72, 0.72], [s * 0.48, 0.46, 1.02]], 0.2, 24, 16), sleeve);
    add(new THREE.SphereGeometry(0.22, 24, 16), wool, s * 0.62, 1.66, 0.08);
    const out = V3(-s * 0.24, -0.26, 0.3).normalize(), face = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), out);
    add(new THREE.TorusGeometry(0.17, 0.06, 10, 28), lace, s * 0.48, 0.46, 1.02).quaternion.copy(face);
    add(new THREE.CircleGeometry(0.19, 28), sleeve, s * 0.485, 0.466, 1.013).quaternion.copy(face);
    add(curve([[s * 0.53, 0.54, 0.95], [s * 0.45, 0.36, 1.13], [s * 0.4, 0.23, 1.23]], 0.125, 14, 18), hand);
    add(new THREE.SphereGeometry(0.128, 20, 14), hand, s * 0.4, 0.23, 1.23).scale.y = 0.7;
    const h = new THREE.Group(); h.position.set(s * 0.4, 0.2, 1.24); h.rotation.y = -s * 0.35; G.add(h);
    add(new THREE.SphereGeometry(0.17, 24, 16), hand, 0, 0.06, 0, h).scale.set(1, 0.52, 1.05);
    for (let i = 0; i < 4; i++) add(curve([[(i - 1.5) * 0.075, 0.07, 0.1], [(i - 1.5) * 0.088, 0.075, 0.23], [(i - 1.5) * 0.09, 0.025, 0.33 - Math.abs(i - 1.2) * 0.03]], 0.04, 10, 8), hand, 0, 0, 0, h), add(new THREE.SphereGeometry(0.04, 10, 8), hand, (i - 1.5) * 0.09, 0.025, 0.33 - Math.abs(i - 1.2) * 0.03, h);
    add(curve([[-s * 0.1, 0.06, -0.02], [-s * 0.22, 0.05, 0.08], [-s * 0.23, 0.02, 0.2]], 0.045, 10, 8), hand, 0, 0, 0, h); add(new THREE.SphereGeometry(0.045, 10, 8), hand, -s * 0.23, 0.02, 0.2, h);
  }
  return weld(G);
}

/* ---- 飛び出す絵の紙。厚みの小口は白い紙の色 ---- */
function cut(b, color, shape, x = 0, y = 0, z = 0, depth = 0.09, rz = 0) {
  const s = Array.isArray(shape) ? new THREE.Shape(shape.map((p) => new THREE.Vector2(p[0], p[1]))) : shape;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 }), n = g.attributes.position.count, c = new Float32Array(n * 3);
  const face = C(color), edge = face.clone().lerp(C('#fff6e4'), 0.6);
  for (const gr of g.groups) for (let i = gr.start; i < gr.start + gr.count; i++) (gr.materialIndex ? edge : face).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.clearGroups(); g.rotateZ(rz); g.translate(x, y, z); b.put(g);
}
const disc = (r) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU); return s; };
const star = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const q = i / n * Math.PI, r = i % 2 ? b : a; return [Math.cos(q) * r, Math.sin(q) * r]; });
// 下が平らで、上がもこもこの形
function scallop(w, h, n, lift) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h);
  for (let i = 0; i < n; i++) s.quadraticCurveTo(-w / 2 + (i + 0.5) * w / n, h + lift * (1 + 0.3 * Math.sin(i * 2.7)), -w / 2 + (i + 1) * w / n, h);
  s.lineTo(w / 2, 0); return s;
}
// 枝がぎざぎざのもみの木
function fir(w, h, n) {
  const side = [];
  for (let i = 0; i < n; i++) { const q = i / n, y = h * (0.1 + 0.9 * q), r = w / 2 * (1 - q * 0.85); side.push([r, y], [r * 0.55, y + h * 0.9 / n * 0.75]); }
  return [[0.09 * w, 0], [0.09 * w, h * 0.12], ...side, [0, h * 1.05], ...side.map(([x, y]) => [-x, y]).reverse(), [-0.09 * w, h * 0.12], [-0.09 * w, 0]];
}
const leaf = (l, w) => { const pts = [[0, 0]]; for (let i = 1; i <= 6; i++) { const x = l * i / 7, y = w * Math.sin(i / 7 * Math.PI) - x * x * 0.22 / l; pts.push([x - 0.04, y + w * 0.35], [x + 0.05, y]); } pts.push([l, -l * 0.3]); for (let i = 6; i >= 1; i--) { const x = l * i / 7, y = -w * 0.55 * Math.sin(i / 7 * Math.PI) - x * x * 0.22 / l; pts.push([x + 0.05, y - w * 0.35], [x - 0.04, y]); } return pts; };

// 透かしのあるレースの敷物
const laceTex = () => once('lace', () => canvasTex(512, (g, n) => {
  const c = n / 2, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); };
  g.clearRect(0, 0, n, n); g.fillStyle = g.strokeStyle = '#fbf3e6';
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = c + Math.cos(a) * 214, y = c + Math.sin(a) * 214; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 28, 0, TAU); g.stroke(); dot(x, y, 9); }
  ring(205, 16); ring(160, 9); ring(112, 14); ring(58, 8);
  g.lineWidth = 5; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.beginPath(); g.moveTo(c + Math.cos(a) * 112, c + Math.sin(a) * 112); g.quadraticCurveTo(c + Math.cos(a + 0.13) * 160, c + Math.sin(a + 0.13) * 160, c + Math.cos(a) * 205, c + Math.sin(a) * 205); g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.save(); g.translate(c + Math.cos(a) * 85, c + Math.sin(a) * 85); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 30, 16, 0, 0, TAU); g.lineWidth = 8; g.stroke(); g.restore(); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dot(c + Math.cos(a) * 24, c + Math.sin(a) * 24, 17); } dot(c, c, 14);
}));
// 格子のある窓から差した光の形
const windowTex = () => once('window', () => canvasTex(512, (g, n) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.filter = 'blur(9px)'; g.fillStyle = '#fff';
  for (const x of [70, 270]) for (const y of [40, 195, 350]) { g.beginPath(); g.roundRect(x, y, 172, 128, y === 40 ? 34 : 6); g.fill(); }
}));
const soft = () => once('soft', () => canvasTex(64, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, n, n); g.fillStyle = q; g.fillRect(0, 0, n, n); }));

// 丸くなって寝る茶とらのねこ
function cat() {
  const G = new THREE.Group(), fur = std1('#ffffff', { vertexColors: true, roughness: 0.9, sheen: 1, sheenColor: C('#ffd8a0'), sheenRoughness: 0.4 });
  const tint = (g, stripes) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), a = C('#e89440'), b = C('#b05c1c'), w = C('#fbe8cc'), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); k.copy(a).lerp(b, stripes * smooth(0.45, 0.8, Math.sin(x * 17 + Math.sin(y * 8) * 1.2)) * smooth(-0.1, 0.15, y)).lerp(w, smooth(-0.02, -0.22, y) + (stripes ? 0 : smooth(0.12, 0.26, z) * smooth(0.02, -0.08, y))).toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const add = (g, x, y, z, m = fur) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); G.add(o); return o; };
  const ball = (rx, ry, rz, st) => { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(rx, ry, rz); return tint(g, st); };
  add(ball(0.68, 0.4, 0.5, 1), 0, 0.36, 0); add(ball(0.3, 0.26, 0.28, 0), 0.5, 0.33, 0.3);
  const dark = std1('#4a2810', { roughness: 0.6 }), pink = std1('#e88a80', { roughness: 0.6 });
  for (const s of [-1, 1]) {
    add(tint(new THREE.ConeGeometry(0.1, 0.2, 14), 0), 0.5 + s * 0.17, 0.56, 0.3).rotation.z = -s * 0.3;
    add(curve([[0.5 + s * 0.16 - 0.06, 0.36, 0.55], [0.5 + s * 0.11, 0.33, 0.575], [0.5 + s * 0.16 + 0.04, 0.36, 0.55]], 0.012, 8, 5), 0, 0, 0, dark);
    add(ball(0.12, 0.08, 0.16, 0), 0.4 + s * 0.2, 0.08, 0.46);
  }
  add(new THREE.SphereGeometry(0.03, 10, 8), 0.5, 0.29, 0.58, pink);
  add(tint(curve([[-0.55, 0.3, 0], [-0.75, 0.14, 0.34], [-0.4, 0.1, 0.56], [0.05, 0.1, 0.58]], 0.11, 24, 10), 1), 0, 0, 0); add(ball(0.11, 0.11, 0.11, 0), 0.05, 0.1, 0.58);
  return G;
}

// 机の上の物。敷物、茶、ランプ、手紙、ねこ、窓の光
function desk(kit) {
  const { group } = kit, G = new THREE.Group(), add = (g, m, x, y, z, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; G.add(o); return o; };
  const lace = std1('#ffffff', { map: laceTex(), alphaTest: 0.5, roughness: 0.95 }), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const doilies = [];
  for (let z = -70; z < -56.5; z += 2.5) doilies.push([-57, 8.742, z, 1.3]);
  for (let x = -69; x < -56; x += 2.6) doilies.push([x, 8.748, -70.4, 1.4]);
  doilies.push([-66.6, 8.754, -65.5, 1.9], [-60.5, 8.754, -66, 1.5], [-66.3, 8.815, -54, 1.7], [-58.3, 8.812, -55.4, 1.5], [-58, 8.818, -61, 1.1]);
  const dg = mergeGeometries(doilies.map(([x, y, z, r], i) => flat.clone().rotateY(i).scale(r * 2, 1, r * 2).translate(x, y, z))); add(dg, lace, 0, 0, 0, false);
  // 白磁の茶わんと受け皿
  const china = std1('#fbf6ec', { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), blue = std1('#3a62b0', { roughness: 0.15, clearcoat: 1 }), gold = std1('#e8b848', { metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });
  const lathe = (pts, m, x, y, z, n = 40) => add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n), m, x, y, z);
  const CX = -58.3, CZ = -55.4;
  lathe([[0, 0], [0.55, 0], [0.62, 0.05], [1, 0.14], [1.02, 0.18], [0.96, 0.18], [0.6, 0.1], [0, 0.09]], china, CX, 8.8, CZ);
  lathe([[0, 0], [0.34, 0], [0.36, 0.09], [0.56, 0.3], [0.68, 0.7], [0.74, 1.05], [0.68, 1.05], [0.62, 0.72], [0.5, 0.34], [0, 0.22]], china, CX, 8.89, CZ);
  for (const [r, h, t, m] of [[0.728, 9.9, 0.018, gold], [0.685, 9.62, 0.028, blue], [0.97, 8.975, 0.014, blue]]) add(new THREE.TorusGeometry(r, t, 8, 48), m, CX, h, CZ).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.25, 0.06, 12, 28, Math.PI * 1.3), china, CX + 0.74, 9.46, CZ - 0.22).rotation.set(0, 0.29, -2.0);
  add(new THREE.CircleGeometry(0.655, 36), std1('#a8501c', { roughness: 0.04, clearcoat: 1, emissive: '#501c04', emissiveIntensity: 0.5 }), CX, 9.82, CZ, false).rotation.x = -Math.PI / 2;
  // ランプ。布のかさと真ちゅうの脚
  const LX = -57.8, LZ = -61, brass = kiji.brass('#e8b450', { metalness: 0.95, roughness: 0.22, scale: 0.8 });
  lathe([[0, 0], [0.55, 0], [0.56, 0.08], [0.3, 0.16], [0.12, 0.3], [0.2, 0.5], [0.24, 0.7], [0.1, 0.9], [0.07, 1.6], [0.12, 1.7], [0, 1.75]], brass, LX, 8.75, LZ, 28);
  const shade = drape([[0.92, 0], [0.82, 0.25], [0.6, 0.62], [0.42, 0.86]], 0.035, 16, 1);
  const linen = std1('#e8704a', { roughness: 0.9, sheen: 1, sheenColor: C('#ffd0a0'), emissive: '#ff7028', emissiveIntensity: 0.42, side: THREE.DoubleSide });
  add(shade, linen, LX, 10.3, LZ);
  for (const [r, h] of [[0.93, 10.3], [0.425, 11.16]]) add(new THREE.TorusGeometry(r, 0.035, 8, 48), brass, LX, h, LZ).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.22, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffe8b0', fog: false }), LX, 10.45, LZ, false);
  const pool = fx(add(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft(), color: '#ffb050', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), LX, 8.83, LZ, false));
  pool.castShadow = false;
  // 読みかけの手紙と万年筆
  const ink = canvasTex(256, (g, n) => { g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, n, n); g.strokeStyle = '#3a3a78'; g.lineWidth = 2.2; for (let y = 36; y < n - 40; y += 24) { g.beginPath(); g.moveTo(24, y); for (let x = 24; x < n - 24 - (y > 160 ? 80 : 0); x += 5) g.lineTo(x, y + Math.sin(x * 0.55 + y) * 3.5 * (x % 45 < 36 ? 1 : 0)); g.stroke(); } g.fillStyle = '#d8485a'; g.beginPath(); g.arc(200, 220, 13, 0, TAU); g.fill(); });
  const sheet = new THREE.PlaneGeometry(1.5, 2, 12, 12), sp = sheet.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, 0.09 * Math.abs(Math.sin(sp.getY(i) * 2.4)) + 0.05 * (sp.getX(i) / 0.75) ** 4);
  sheet.computeVertexNormals(); sheet.rotateX(-Math.PI / 2);
  add(sheet, kiji.paper('#ffffff', { map: ink, roughness: 0.9, side: THREE.DoubleSide }), -61.6, 8.83, -53.3).rotation.y = 0.55;
  const pen = add(new THREE.CapsuleGeometry(0.075, 1.3, 6, 14), std1('#1c2a50', { roughness: 0.1, clearcoat: 1 }), -60.4, 8.9, -52.6); pen.rotation.set(0, 0.5, Math.PI / 2, 'YXZ');
  add(new THREE.TorusGeometry(0.078, 0.02, 6, 20), gold, -60.4, 8.9, -52.6).rotation.y = 0.5 + Math.PI / 2;
  const kitty = cat(); kitty.position.set(-67.2, 8.75, -54); kitty.rotation.y = 0.5; kitty.scale.setScalar(1.25); G.add(kitty); kitty.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // 窓の光が斜めに入り、ほこりが舞う
  const beam = (map, color, opacity) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const win = fx(add(new THREE.PlaneGeometry(8.5, 11).rotateX(-Math.PI / 2), beam(windowTex(), '#ffa030', 0.62), -63.2, 8.84, -57.5, false)); win.rotation.y = 0.62;
  const grad = canvasTex(64, (g, n) => { const q = g.createLinearGradient(0, 0, 0, n); q.addColorStop(0, '#000'); q.addColorStop(0.55, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, n, n); const h = g.createLinearGradient(0, 0, n, 0); g.globalCompositeOperation = 'multiply'; h.addColorStop(0, '#000'); h.addColorStop(0.5, '#fff'); h.addColorStop(1, '#000'); g.fillStyle = h; g.fillRect(0, 0, n, n); });
  for (const [dx, w, o] of [[-2.3, 2.2, 0.17], [1, 1.4, 0.12]]) { const s = fx(add(new THREE.PlaneGeometry(w, 13), beam(grad, '#ffd890', o), -62.6 + dx, 13.4, -63.5 - dx * 0.5, false)); s.rotation.set(-0.55, 0.6, -0.42, 'YXZ'); }
  const N = 50, dust = new Float32Array(N * 3), dg2 = new THREE.BufferGeometry(); dg2.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const motes = fx(new THREE.Points(dg2, new THREE.PointsMaterial({ map: soft(), color: '#ffe8b0', size: 0.14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); motes.frustumCulled = false; G.add(motes);
  // 湯気
  const puffs = Array.from({ length: 9 }, () => { const s = fx(new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: '#fff8f0', transparent: true, depthWrite: false }))); G.add(s); return s; });
  kit.anim.push((t) => {
    puffs.forEach((s, i) => { const q = (t * 0.22 + i / 9) % 1; s.position.set(CX + Math.sin(q * 9 + t * 0.6) * 0.45 * q, 9.95 + q * 2.1, CZ + Math.cos(q * 5 + i) * 0.1); s.scale.set(0.2 + q * 0.3, 0.45 + q * 0.7, 1); s.material.opacity = 0.3 * Math.sin(q * Math.PI); });
    for (let i = 0; i < N; i++) { const u = (i * 0.618) % 1, v = (i * 0.383) % 1; dust[i * 3] = -65.5 + u * 6 + Math.sin(t * 0.3 + i) * 0.25; dust[i * 3 + 1] = 9.2 + ((v * 5 + t * 0.09) % 5); dust[i * 3 + 2] = -65 + ((i * 0.271) % 1) * 6 + Math.cos(t * 0.23 + i * 2) * 0.25; }
    dg2.attributes.position.needsUpdate = true;
  });
  group.add(G);
}
/* ---- 8 山の家と机。おばあさんの前で封が開く ---- */
function cottage(kit) {
  const { group } = kit, b = new Bag(), l = new Bag();
  // 玄関の扉の下をくぐる。壁は低く、左右に分ける。封が開くと奥の景色のために畳む
  const d = new Bag(), dl = new Bag(), door = new THREE.Group(), BASE = 8.8;
  for (const x of [-66.2, -59.8]) { d.box('#e8d8c0', x, 9.9, -51.6, 2.2, 2.2, 0.5); d.roof('#a84a3a', x, 11, -51.6, 2.4, 1.1, 0.7); d.box('#7a4a30', x, 10, -51.33, 1, 1, 0.06); dl.box('#ffd070', x, 10, -51.29, 0.8, 0.8, 0.04); }
  for (const x of [-65.1, -60.9]) d.box('#7a4a30', x, 10.2, -51.6, 0.3, 2.8, 0.55); d.box('#7a4a30', -63, 11.75, -51.6, 4.6, 0.3, 0.6); d.box('#3a6890', -63, 11.25, -51.6, 3.9, 0.7, 0.14); d.ball(BRASS, -62, 11.2, -51.48, 0.11);
  d.box('#b86050', -67.6, 12.1, -51.6, 0.8, 2.2, 0.8);
  for (const m of [d.mesh(), dl.mesh(GLOW(), false)]) { m.position.y = -BASE; door.add(m); }
  group.add(door); door.position.y = BASE; kit.anim.push(() => { door.scale.y = Math.max(0.04, 1 - ST.open); });
  // 机の下の石の土台と天板の続き
  block(b, l, '#b09490', -62.5, -60, 11, 16, 8.3, { lit: 0.8 });
  b.box('#8a4a28', -62.5, 8.55, -63.5, 13, 0.34, 15);
  // おばあさん。封が開くと身を乗り出して島をのぞく
  const chair = new Bag('wood'); for (const x of [-0.9, 0.9]) { chair.stick('#8a5030', [x, -0.9, 0], [x, 2.55, -0.15], 0.13, 12); chair.ball('#9a6038', x, 2.65, -0.155, 0.19, 0.19, 0.19, 3); }
  for (const x of [-0.45, 0, 0.45]) chair.stick('#a86c40', [x, 0, -0.05], [x, 2.2, -0.13], 0.07, 10);
  for (const [y, w] of [[2.25, 1.9], [1.55, 1.8]]) chair.box('#8a5030', 0, y, -0.12, w, 0.28, 0.16);
  chair.as('cloth').ball('#b8485a', 0, 0.1, 0.2, 1.05, 0.22, 0.75, 4);
  const seat = chair.mesh(); seat.position.set(-70.2, 9.1, -58.8); seat.rotation.y = Math.PI / 4; seat.scale.setScalar(1.25); group.add(seat);
  const lady = granny(); group.add(lady);
  kit.anim.push((t) => { const k = ST.open; lady.position.set(-69.4 + 3.5 * k, 8.75, -57.4 + 1 * k); lady.rotation.set(0.1 * k, Math.PI / 4, 0, 'YXZ'); lady.scale.setScalar(1.15 + 0.45 * k); lady.position.y += Math.sin(t * 2) * 0.03; });
  desk(kit);
  pine(b, -74, 7, -46, 1.6, false); pine(b, -56, 6, -70, 1.4, false); pine(b, -77, 9, -66, 1.8, false);
  group.add(b.mesh(), l.mesh(GLOW(), false));
}
function secrets(kit) {
  const { group, anim } = kit;
  const animal = (col, ear, tail) => { const a = new Bag(); a.ball(col, 0, 0.28, 0, 0.24, 0.26, 0.3); a.ball(col, 0, 0.6, 0.18, 0.2); for (const s of [-0.11, 0.11]) { a.taper(col, s, 0.8, 0.16, ear, 0.2, 0.05, 5); a.ball('#20182a', s * 0.7, 0.63, 0.36, 0.033); } a.ball('#20182a', 0, 0.56, 0.38, 0.035); a.stick(tail, [0, 0.2, -0.26], [0.2, 0.5, -0.55], 0.09, 5); return a; };
  const list = [['cat', animal('#3a3444', 0.09, '#3a3444'), 19.2, 1, 14.5, 0.4], ['mouse', animal('#b8b0c0', 0.12, '#e8a0a8'), 4.7, 4.5, -2.5, 0.8], ['fox', animal('#e87830', 0.11, '#fff4e8'), -17.8, 5.3, -29, 0.2], ['dove', animal('#e0e4f0', 0.02, '#8890b0'), -34.6, 5.8, -45.4, 0.9]];
  for (const [id, bag, x, y, z, ry] of list) {
    const o = bag.mesh(); o.position.set(x, y, z); o.rotation.y = ry; group.add(o);
    anim.push((t, w) => { const at = w.yubin?.[id], a = at ? w.t - at : 99; o.position.y = y + (a >= 0 && a < 3 ? Math.abs(Math.sin(a * 8)) * 0.6 * (1 - a / 3) : Math.sin(t * 2 + x) * 0.012); o.rotation.y = ry + (a >= 0 && a < 3 ? a * 6 : 0); });
  }
}
/* ---- 空。時刻で色が変わる ---- */
function dome(kit, st) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: C('#3a3466') }, mid: { value: C('#c8607a') }, low: { value: C('#ffbe70') }, star: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,low;uniform float star,flash;varying vec3 p;float h3(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}void main(){float h=p.y;vec3 c=mix(low,mid,smoothstep(-.75,-.45,h));c=mix(c,top,smoothstep(-.45,.1,h));vec3 q=floor(p*140.);c+=star*step(.996,h3(q))*.9;c+=flash*vec3(.6,.65,.9);gl_FragColor=vec4(c,1.);}' });
  const o = fx(new THREE.Mesh(new THREE.SphereGeometry(190, 24, 16), m)); o.renderOrder = -10; o.frustumCulled = false; kit.group.add(o);
  kit.anim.push((t, w) => o.position.set(w.ball.x, w.ball.y, w.ball.z));
  st.dome = m.uniforms;
}

/* ---- 手紙の中の島。封が開くと立ち上がる ---- */
function island(G, kit) {
  const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2, Y = G.h;
  // 封筒。四隅の三角が開く
  const flat = (col, pts) => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], -p[1]))), q = new THREE.ShapeGeometry(s); q.rotateX(-Math.PI / 2); return new THREE.Mesh(q, kiji.paper(col, { roughness: 0.9, side: THREE.DoubleSide, scale: 1.4 })); };
  const env = flat('#f4e4c0', [[-2.6, -1.6], [2.6, -1.6], [2.6, 1.6], [-2.6, 1.6]]); env.position.set(cx, Y + 0.012, cz); env.receiveShadow = true; g.add(env);
  const flaps = [['#ecd4a8', [[-2.6, 0], [2.6, 0], [0, 1.6]], [cx, cz - 1.6], 'x', -1], ['#e8cc9c', [[-2.6, 0], [2.6, 0], [0, -1.4]], [cx, cz + 1.6], 'x', 1], ['#f0dcb4', [[0, -1.6], [0, 1.6], [1.9, 0]], [cx - 2.6, cz], 'z', 1], ['#f0dcb4', [[0, -1.6], [0, 1.6], [-1.9, 0]], [cx + 2.6, cz], 'z', -1]].map(([col, pts, [x, z], ax, dir], i) => { const m = flat(col, pts), o = new THREE.Group(); o.add(m); o.position.set(x, Y + 0.03 + i * 0.004, z); g.add(o); return [o, ax, dir]; });
  const sb = new Bag(); sb.cyl('#c8302c', 0, 0, 0, 0.5, 0.07, 18); sb.ring('#e86050', 0, 0.045, 0, 0.3, 0.05); const seal = sb.mesh(); seal.position.set(cx, Y + 0.09, cz - 0.1); g.add(seal);
  // 飛び出す絵。後ろほど高い
  const layer = (x, z, build) => { const b = new Bag('paper'); build(b); const m = b.mesh(null, true), o = new THREE.Group(); o.add(m); o.position.set(x, Y + 0.02, z); o.scale.setScalar(2.15); o.visible = false; g.add(o); return o; };
  const IX = cx + 0.6, IZ = cz - 3.6, layers = [
    layer(IX - 1.4, IZ - 3, (b) => {
      cut(b, '#c8a060', [[-0.07, 0], [0.07, 0], [0.07, 3], [-0.07, 3]], 0, 0, -0.5);
      cut(b, '#f08838', star(22, 2.15, 1.72), 0, 3.6, -0.44); cut(b, '#ffb850', disc(1.6), 0, 3.6, -0.34); cut(b, '#ffe488', disc(1.12), 0, 3.6, -0.24);
      for (const [x, y, s] of [[-3.3, 3.6, 1], [2.9, 5.2, 0.8]]) { cut(b, '#f0d8e8', scallop(2.1 * s, 0.2 * s, 3, 0.75 * s), x + 0.15, y - 0.1, -0.1); cut(b, '#fffaf2', scallop(1.7 * s, 0.18 * s, 3, 0.55 * s), x, y - 0.18, 0.02); }
    }),
    layer(IX, IZ - 1.4, (b) => {
      cut(b, '#2c7458', fir(2.5, 3.1, 5), -1.8, 0, -0.2); cut(b, '#2c7458', fir(2.1, 2.5, 4), 3, 0, -0.2);
      cut(b, '#4aa468', fir(3, 4, 6), 0.6, 0, -0.05); cut(b, '#fffaf0', [[-0.46, 3.3], [-0.24, 3.45], [-0.08, 3.2], [0.1, 3.45], [0.28, 3.25], [0.46, 3.4], [0, 4.22]], 0.6, 0, 0.06, 0.03);
      cut(b, '#68b868', fir(1.6, 2, 4), -0.7, 0, 0.14); cut(b, '#3c8c64', fir(1.4, 1.7, 4), 2, 0, 0.12);
    }),
    layer(IX, IZ + 0.3, (b) => {
      cut(b, '#f4d490', scallop(8, 0.34, 5, 0.34), 0, 0, -0.14, 0.2); cut(b, '#e8bc70', scallop(7.2, 0.1, 9, 0.22), 0.2, 0, 0.1, 0.05);
      // 家
      cut(b, '#b86048', [[-1.82, 1.2], [-1.56, 1.2], [-1.56, 1.78], [-1.82, 1.78]], 0, 0, -0.04);
      cut(b, '#fff0dc', [[-2.02, 0.42], [-0.58, 0.42], [-0.58, 1.24], [-2.02, 1.24]], 0, 0, 0.03);
      cut(b, '#d8503c', [[-2.22, 1.18], [-0.38, 1.18], [-0.9, 1.78], [-1.7, 1.78]], 0, 0, 0.13);
      for (const [y, w] of [[1.34, 0.84], [1.53, 0.66]]) cut(b, '#a83828', scallop(w * 2, 0.02, Math.round(w * 9), -0.07), -1.3, y, 0.23, 0.012);
      cut(b, '#8a5438', [[-1.46, 0.42], [-1.14, 0.42], [-1.14, 0.78], [-1.3, 0.9], [-1.46, 0.78]], 0, 0, 0.13, 0.04);
      for (const x of [-1.78, -0.82]) { cut(b, '#8a5438', [[-0.16, -0.17], [0.16, -0.17], [0.16, 0.17], [-0.16, 0.17]], x, 0.82, 0.13, 0.025); cut(b, '#ffd458', [[-0.12, -0.13], [0.12, -0.13], [0.12, 0.13], [-0.12, 0.13]], x, 0.82, 0.16, 0.02); for (const [w, h] of [[0.025, 0.26], [0.24, 0.025]]) cut(b, '#fff6e8', [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], x, 0.82, 0.19, 0.01); }
      // ヤシ
      for (const [x, h, k] of [[1.5, 2.4, 1], [2.75, 1.8, 0.82]]) {
        cut(b, '#9a6a3c', [[-0.16, 0.35], [0.14, 0.35], [0.24, h * 0.55], [0.36, h], [0.22, h], [0.04, h * 0.55]], x, 0, -0.02);
        for (let i = 0; i < 4; i++) cut(b, '#6a4428', [[-0.15, 0], [0.16, 0.05], [0.16, 0.09], [-0.15, 0.04]], x + 0.02 + i * i * 0.022, 0.6 + i * h * 0.18, 0.08, 0.012);
        for (const [a, c, z] of [[0.1, '#2e8a50', 0], [0.9, '#48a458', 0.06], [2.2, '#48a458', 0.04], [3.05, '#2e8a50', 0.08], [-0.55, '#66b860', 0.1], [3.7, '#66b860', 0.12]]) { const q = leaf(1.15 * k, 0.17 * k); cut(b, c, Math.cos(a) < 0 ? q.map(([u, v]) => [u, -v]).reverse() : q, x + 0.3, h, z, 0.03, a); }
        for (const [u, v] of [[-0.1, -0.1], [0.1, -0.12]]) cut(b, '#8a5a2c', disc(0.11), x + 0.3 + u, h + v, 0.16, 0.05);
      }
      // 手を振る子
      for (const x of [-0.06, 0.2]) cut(b, '#2c2850', [[-0.08, 0], [0.08, 0], [0.08, 0.34], [-0.08, 0.34]], x, 0.42, 0.24, 0.04);
      cut(b, '#3a88b8', [[-0.22, 0], [0.36, 0], [0.24, 0.56], [-0.1, 0.56]], 0, 0.7, 0.28, 0.05);
      cut(b, '#2c6c9c', [[-0.04, -0.04], [0.42, 0.34], [0.34, 0.44], [-0.1, 0.1]], 0.24, 1.12, 0.24, 0.04); cut(b, '#f4c098', disc(0.07), 0.64, 1.53, 0.26, 0.04);
      cut(b, '#2c6c9c', [[0, 0], [0.1, 0.05], [-0.14, -0.38], [-0.22, -0.32]], -0.06, 1.22, 0.34, 0.04);
      cut(b, '#f4c098', disc(0.22), 0.07, 1.47, 0.34, 0.05); for (const x of [-0.01, 0.15]) cut(b, '#4a2830', disc(0.022), x, 1.49, 0.4, 0.008); cut(b, '#c04848', [[-0.07, 0], [0, -0.035], [0.07, 0], [0, -0.02]], 0.07, 1.41, 0.4, 0.008);
      cut(b, '#f4c23a', [[-0.34, 0], [0.34, 0], [0.34, 0.05], [0.19, 0.08], [0.15, 0.22], [-0.15, 0.22], [-0.19, 0.08], [-0.34, 0.05]], 0.07, 1.6, 0.4, 0.04);
    }),
    layer(IX, IZ + 2, (b) => {
      cut(b, '#2a70b0', scallop(9.2, 0.34, 13, 0.3), 0, 0, -0.08);
      cut(b, '#b86838', [[-0.8, 0.32], [0.85, 0.32], [0.55, 0], [-0.5, 0]], 3, 0.32, 0, 0.1); cut(b, '#6a4830', [[-0.03, 0], [0.03, 0], [0.03, 1.4], [-0.03, 1.4]], 3, 0.62, 0.02, 0.04);
      cut(b, '#fffaf0', [[0.05, 0.1], [0.85, 0.2], [0.05, 1.3]], 3, 0.66, 0.02, 0.03); cut(b, '#e85848', [[-0.05, 0.15], [-0.6, 0.22], [-0.05, 1.05]], 3, 0.66, 0.02, 0.03);
      cut(b, '#e8f4fc', scallop(9, 0.2, 10, 0.34), 0.3, 0, 0.08, 0.03); cut(b, '#48a0d0', scallop(9, 0.15, 10, 0.32), 0.32, 0, 0.14, 0.05);
    }),
  ];
  const at = { t: undefined };
  kit.anim.push((t, w) => {
    const b = w.ball, near = w.checkIndex >= 6 && Math.hypot(b.x - cx, b.z - cz) < 4.6 && b.z < -55.4;
    if (w.checkIndex < 6) at.t = undefined; else if (near) at.t ??= t;
    const a = at.t === undefined ? 0 : t - at.t;
    ST.open = smooth(0, 2.4, a);
    const lift = smooth(0, 0.7, a); seal.position.y = Y + 0.09 + Math.sin(lift * Math.PI) * 1.5; seal.position.x = cx + lift * 2.1; seal.rotation.x = lift * TAU;
    flaps.forEach(([o, ax, dir], i) => { const k = 1 - smooth(0.3 + i * 0.12, 1 + i * 0.12, a); o.rotation[ax] = dir * (ax === 'x' ? -1 : 1) * (1 - k) * 3.08; });
    layers.forEach((o, i) => { const k = clamp01((a - 0.7 - i * 0.28) / 0.8), e = k <= 0 ? 0 : 1 - Math.cos(k * 10) * Math.exp(-k * 5) * (1 - k); o.visible = k > 0; o.rotation.x = -Math.PI / 2 * (1 - e); o.rotation.y = 0.7; });
  });
  return g;
}

/* ---- 動くもの ---- */
function movers(m, kit) {
  const g = new THREE.Group(), { anim } = kit, b = new Bag(), l = new Bag();
  if (m.skin === 'train') {
    // 屋根のない郵便車。床の上が道
    b.box('#c88a50', 0, -0.08, 0, m.hw * 2, 0.16, m.hd * 2); for (let x = -1.1; x <= 1.11; x += 0.37) b.box('#8a5830', x, 0.004, 0, 0.04, 0.008, m.hd * 1.9);
    b.box('#2a4a7a', 0, -0.72, 0, m.hw * 2.1, 1.1, m.hd * 2.04); b.box(BRASS, 0, -0.3, 0, m.hw * 2.14, 0.09, m.hd * 2.08);
    for (const x of [-0.8, 0, 0.8]) l.box('#ffd880', x, -0.75, m.hd * 1.03, 0.4, 0.44, 0.02);
    for (const x of [-0.85, 0.85]) for (const z of [-0.95, 0.95]) wheel(b, x, -1.42, z, 0.36, 'z', 0.2);
    // 袋を受ける腕は奥の側
    b.box(BRASS, 0.95, 0.75, -1.45, 0.12, 1.3, 0.12); b.box(BRASS, 0.95, 1.4, -1.75, 0.1, 0.1, 0.7); b.box(BRASS, 0.6, 1.4, -2.05, 0.75, 0.1, 0.1); b.box('#1c1a24', 0.95, 0.05, -1.4, 0.24, 0.3, 0.2);
    // 機関車
    const X = -m.hw - 2.1;
    b.box('#20283c', X, -0.95, 0, 3.6, 0.35, 2); b.cyl('#2a3050', X - 0.4, -0.25, 0, 0.72, 2.4, 14, 0, 0, Math.PI / 2); for (const x of [-1.2, -0.4, 0.5]) b.cyl(BRASS, X + x, -0.25, 0, 0.75, 0.09, 14, 0, 0, Math.PI / 2);
    b.ball('#20283c', X - 1.6, -0.25, 0, 0.3, 0.7, 0.7); b.cyl('#20283c', X - 1.1, 0.65, 0, 0.22, 0.75, 10); b.taper('#20283c', X - 1.1, 1.12, 0, 0.26, 0.24, 1.45, 10); b.ball(BRASS, X - 0.2, 0.5, 0, 0.26);
    b.box('#2a4a7a', X + 1.3, 0.1, 0, 1.1, 1.6, 1.9); b.box(RED, X + 1.3, 0.97, 0, 1.4, 0.14, 2.1); l.box('#ffc860', X + 1.3, 0.35, 0.96, 0.6, 0.5, 0.02);
    b.taper(RED, X - 2.05, -1.05, 0, 0.85, 0.5, 0.25, 4, 0, 0, Math.PI / 2);
    for (const x of [-1.1, 0, 1.2]) for (const z of [-0.92, 0.92]) wheel(b, X + x, -1.3, z, x > 1 ? 0.55 : 0.44, 'z', 0.18);
    l.ball('#fff4b0', X - 1.95, -0.2, 0, 0.24);
    person(b, X + 1.3, -0.45, 0.75, { s: 0.85, coat: NAVY, hat: NAVY, wave: true, stripe: false });
    g.add(b.mesh(), l.mesh(GLOW(), false));
    const beam = fx(new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.6, 14, 1, true), shaft('#ffe8a0', 0.7, 0.06))); beam.material.uniforms.o.value = 0.2; beam.rotation.z = -Math.PI / 2; beam.position.set(X - 4.3, -0.2, 0); g.add(beam);
    const smoke = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), billboard(new THREE.MeshBasicMaterial({ map: puff(), color: '#a49cc0', transparent: true, opacity: 0.14, depthWrite: false })), 60)), O = new THREE.Object3D(); smoke.frustumCulled = false; g.add(smoke);
    anim.push((t) => { for (let i = 0; i < 60; i++) { const p = (t * 0.8 + i / 60) % 1; O.position.set(X - 1.1 + p * (m.going ? 4.5 : 0.6) * (m.going > 0 ? 1 : -1), 1.3 + p * 1.8, Math.sin(i * 5) * p * 0.3 - p * 0.6); O.position.x += Math.sin(i * 13) * 0.08 * p; O.position.y += Math.sin(i * 7) * 0.1 * p; O.scale.setScalar((0.2 + p * 0.5 * (1 - p * 0.4)) * (0.8 + 0.4 * Math.abs(Math.sin(i * 3))) * (p > 0.6 ? (1 - p) / 0.4 : 1)); O.updateMatrix(); smoke.setMatrixAt(i, O.matrix); } smoke.instanceMatrix.needsUpdate = true; });
    gates(g, m, anim, BRASS);
    const lamp = new THREE.PointLight('#ffb050', 0, 10, 1.4); lamp.position.set(0, -1.1, m.hd + 1.9); g.add(lamp);
    anim.push(() => { lamp.intensity = 3 + 11 * (ST ? clamp01(1 - Math.abs(ST.phase - 2) * 1.2) : 0); });
    g.position.set(m.px, m.py, m.pz); anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
  }
  if (m.skin === 'bike') {
    // 大きな前かごが道。自転車は手前の横で並んで走る
    b.box('#c89858', 0, -0.08, 0, m.hw * 2, 0.16, m.hd * 2); for (let x = -1.1; x <= 1.11; x += 0.3) b.box('#a87838', x, 0.004, 0, 0.07, 0.008, m.hd * 1.9); for (let z = -1.1; z <= 1.11; z += 0.3) b.box('#e0b870', 0, 0.007, z, m.hw * 1.9, 0.006, 0.05);
    for (const y of [-0.22, -0.45, -0.68]) { b.box('#b88848', 0, y, m.hd, m.hw * 2, 0.14, 0.09); b.box('#b88848', 0, y, -m.hd, m.hw * 2, 0.14, 0.09); b.box('#a87838', m.hw, y, 0, 0.09, 0.14, m.hd * 2); b.box('#a87838', -m.hw, y, 0, 0.09, 0.14, m.hd * 2); }
    const X = 0.2, bk = new Bag(), rig = new THREE.Group(); rig.position.set(0, -0.45, m.hd + 0.55); rig.rotation.y = Math.PI;
    const rim = (x) => { bk.ring('#20202c', x, -1.0, 0, 0.82, 0.09, 0, 0, 24); bk.ring('#d8d8e0', x, -1.0, 0, 0.72, 0.03, 0, 0, 24); for (let i = 0; i < 6; i++) bk.box('#c8c8d0', x, -1.0, 0, 1.4, 0.025, 0.025, 0, 0, i / 6 * Math.PI); };
    rim(X - 1.15); rim(X + 0.75);
    for (const [a, c] of [[[X - 1.15, -1, 0], [X - 0.35, -1, 0]], [[X - 0.35, -1, 0], [X + 0.3, -0.05, 0]], [[X - 0.35, -1, 0], [X - 0.6, -0.05, 0]], [[X - 0.6, -0.05, 0], [X + 0.3, -0.05, 0]], [[X - 1.15, -1, 0], [X - 0.6, -0.05, 0]], [[X + 0.3, -0.05, 0], [X + 0.75, -1, 0]], [[X + 0.3, -0.05, 0], [X + 0.15, 0.35, 0]], [[X - 0.2, -0.5, 0], [X - 0.2, -0.3, 0.5]]]) bk.stick(RED, a, c, 0.07, 6);
    bk.box('#3a2c28', X - 0.65, 0.08, 0, 0.42, 0.1, 0.22); bk.box('#3a2c28', X + 0.15, 0.38, 0, 0.08, 0.08, 0.7);
    bk.taper(NAVY, X - 0.45, 0.55, 0, 0.26, 0.75, 0.75, 10, 0, 0, -0.35); bk.ball('#f0c098', X - 0.22, 1.12, 0, 0.23); bk.ball(RED, X - 0.24, 1.3, 0, 0.26, 0.14, 0.26); bk.box(RED, X - 0.02, 1.25, 0, 0.2, 0.04, 0.3); for (const s of [-0.17, 0.17]) { bk.stick(NAVY, [X - 0.35, 0.82, s * 1.3], [X + 0.14, 0.42, s * 1.6], 0.07, 5); bk.ball('#20182a', X - 0.01, 1.14, s * 0.55, 0.03); }
    bk.ball('#b89060', X - 1.2, 0.25, 0, 0.34, 0.3, 0.3); envelope(bk, X - 1.2, 0.56, 0, 0.9, 0.3, 0.4);
    g.add(b.mesh()); rig.add(bk.mesh()); g.add(rig);
    const legs = [-0.2, 0.2].map((z) => { const q = new Bag(); q.stick(NAVY, [0, 0, 0], [0.25, -0.75, 0], 0.09, 6, 0.8); q.ball('#3a2c28', 0.3, -0.78, 0, 0.13, 0.08, 0.09); const o = q.mesh(); o.position.set(X - 0.6, 0.05, z); rig.add(o); return o; });
    anim.push((t) => legs.forEach((o, i) => { o.rotation.z = m.going ? Math.sin(t * 9 + i * Math.PI) * 0.55 : i * 0.25 - 0.1; }));
    gates(g, m, anim, '#e0b870');
    g.position.set(m.px, m.py, m.pz); anim.push(() => g.position.set(m.px, m.py, m.pz)); return g;
  }
  if (m.skin === 'tube' || m.skin === 'flip') {
    const tube = m.skin === 'tube';
    b.cyl(tube ? '#a87828' : '#8a4a28', 0, 0.015, 0, m.r, 0.02, 24); b.ring('#ffd050', 0, 0.03, 0, m.r * 0.92, 0.07, Math.PI / 2, 0, 36); b.ring('#fff0b0', 0, 0.035, 0, m.r * 0.5, 0.035);
    for (let i = 0; i < 3; i++) for (const s of [-0.22, 0.22]) b.box('#fff0b0', s, 0.045, 0.45 - i * 0.34, 0.42, 0.012, 0.09, 0, s > 0 ? 0.7 : -0.7);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z);
    const rings = Array.from({ length: 3 }, () => { const h = fx(new THREE.Mesh(new THREE.TorusGeometry(m.r, 0.04, 8, 36), new THREE.MeshBasicMaterial({ color: tube ? '#c8f0ff' : '#ffe080', transparent: true, depthWrite: false }))); h.rotation.x = Math.PI / 2; g.add(h); return h; });
    anim.push((t, w) => { const a = w.t - (m.hit || -99), boost = m.hit > 0 && a < 1.2; rings.forEach((h, i) => { const p = (t * (boost ? 2.4 : 0.7) + i / 3) % 1; h.position.y = p * (tube ? (boost ? 4 : 2) : 0.9); h.scale.setScalar(1 - p * 0.3); h.material.opacity = (1 - p) * 0.8; }); });
    return g;
  }
  if (m.skin === 'sorter') {
    const o = new THREE.Group(); b.box('#c87838', 0, 0.3, 0, m.len * 2, 0.34, 0.24); for (const s of [-1, 1]) { b.box(RED, s * (m.len - 0.18), 0.3, 0, 0.42, 0.42, 0.34); } o.add(b.mesh());
    const c = new Bag(); c.cyl(BRASS, 0, 0.35, 0, 0.3, 0.7, 12); c.ball(RED, 0, 0.8, 0, 0.2); g.add(o, c.mesh()); g.position.set(m.x, m.y, m.z); anim.push(() => { o.rotation.y = m.yaw; }); return g;
  }
  if (m.skin === 'drift') {
    b.ball('#f4f7ff', 0, 0.18, 0, m.r, 0.45, m.r, 2); b.ball('#f4f7ff', 0, 0.6, 0, m.r * 0.6, 0.3, m.r * 0.6, 2); for (const s of [-0.12, 0.12]) b.ball('#20182a', s + 0.12, 0.7, 0.3 - s, 0.05); b.taper('#e87830', 0.24, 0.6, 0.42, 0.07, 0.25, 0.05, 6, Math.PI / 2, 0, -0.6); b.cyl(RED, 0, 0.95, 0, m.r * 0.42, 0.18, 12);
    g.add(b.mesh()); g.position.set(m.x, m.y, m.z); return g;
  }
  return null;
}
// 郵便車とかごの、閉じている側の戸
function gates(g, m, anim, col) {
  for (const [side, x] of [['w', -m.hw], ['e', m.hw]]) {
    const q = new Bag(); q.box(col, 0, 0.3, 0, 0.09, 0.09, m.hd * 2); for (let i = 0; i <= 4; i++) q.box(col, 0, 0.15, -m.hd + i * m.hd / 2, 0.07, 0.3, 0.07);
    const o = q.mesh(); o.position.x = x; g.add(o); anim.push(() => { o.position.y = m.open && m.open.includes(side) ? -0.32 : 0; });
  }
  for (const z of [-m.hd, m.hd]) { const q = new Bag(); q.box(col, 0, 0.3, 0, m.hw * 2, 0.09, 0.09); for (let i = 0; i <= 4; i++) q.box(col, -m.hw + i * m.hw / 2, 0.15, 0, 0.07, 0.3, 0.07); const o = q.mesh(); o.position.z = z; g.add(o); }
}

/* ---- 時間の流れ: 夕方 → 暮れ → 夜 → 嵐 → 雪の夜明け → 朝 ---- */
const LOOK = [
  { sun: '#ffc080', p: 2.2, haze: '#b06880', up: '#c8a0d8', fill: 1.0, top: '#3a3466', mid: '#c8607a', low: '#ffbe70', star: 0, bloom: 0.45, env: 0.6 },
  { sun: '#ffb090', p: 1.8, haze: '#4a3468', up: '#a888d0', fill: 0.95, top: '#1c1c48', mid: '#54386c', low: '#d0686a', star: 0.4, bloom: 0.55, env: 0.55 },
  { sun: '#a8c0ff', p: 1.8, haze: '#1a2452', up: '#90a0f0', fill: 1.05, top: '#060a22', mid: '#141e4a', low: '#34407a', star: 1, bloom: 0.65, env: 0.5 },
  { sun: '#a0b0d8', p: 1.6, haze: '#2a3854', up: '#8098c0', fill: 1.05, top: '#10162a', mid: '#2c3854', low: '#586480', star: 0, bloom: 0.45, env: 0.55 },
  { sun: '#ffd0d0', p: 1.9, haze: '#8890c0', up: '#c0d0ff', fill: 1.05, top: '#35457c', mid: '#8a88c0', low: '#ffb8b0', star: 0.25, bloom: 0.3, env: 0.7 },
  { sun: '#ffe8b8', p: 2.7, haze: '#d8d0e0', up: '#c8e0ff', fill: 1.15, top: '#4a90d8', mid: '#98c8f0', low: '#ffe8c8', star: 0, bloom: 0.22, env: 0.95 },
];
let ST = null;
const newState = () => ({ phase: 0, last: 0, storm: 0, open: 0, zoom: undefined, low: 0, tmp: new THREE.Color() });

export default {
  ground: GY,
  dust: [-0.2, 0.05, '#ffe0a0'],
  floor: { main: ['#e8b888', '#dcaa7c'], parlor: ['#ffe0c0', '#f0d0b0'], station: ['#f4dcc0', '#e8ccb0'], slide: ['#e8e4ff', '#d8d4f4'], snow: ['#ffffff', '#eef2ff'], sweets: ['#ffe8d8', '#f4dccc'], tower: ['#f4dcc0', '#e8ccb0'], table: ['#f8e0c8', '#ecd2b8'] },
  rail: { color: '#e8b848', metalness: 0.65, roughness: 0.32 },
  trim: { color: '#ffe8b8', roughness: 0.35, metalness: 0.35 },
  skirt: (w) => (w.cell.mat === 'table' ? 0.34 : 0.6),
  thick: 0.2,
  foe: null,
  mat(name) {
    const t = tile(name === 'main' || name === 'floor' || name === 'cloth' ? 'wall' : name);
    const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: name === 'roller' ? 0.3 : name === 'table' ? 0.45 : 0.75, metalness: name === 'roller' ? 0.35 : 0 });
    m.emissive = C('#ffffff'); m.emissiveMap = t; m.emissiveIntensity = 0.07;
    const kind = { parlor: 'wood', table: 'wood', tower: 'wood', station: 'wood', sweets: 'stone', paper: 'paper', wing: 'cloth' }[name];
    if (kind) kiji.on(m, kind, { scale: 0.5, tone: 0.5 });
    if (name === 'roller') { const f = t.clone(); f.wrapS = f.wrapT = THREE.RepeatWrapping; f.needsUpdate = true; m.map = f; this.belt = f; }
    return m;
  },
  side(name) { return new THREE.MeshStandardMaterial({ color: SIDE[name] || SIDE.main, roughness: 0.65, side: THREE.DoubleSide }); },
  paint(s, u, v) {
    // 紙の道の縁は切手の目打ち、翼の縁は赤い縫い代
    if (s.skin === 'paper') return (v < 0.1 || v > 0.9) && Math.floor(u * 46) % 2 ? '#d85848' : '#ffffff';
    if (s.skin === 'wing') return v < 0.09 || v > 0.91 ? '#d85040' : '#ffffff';
    if (s.skin === 'snowroad') return v < 0.1 || v > 0.9 ? '#ffffff' : '#e8eeff';
    return '#ffffff';
  },
  mover: movers,
  goal: island,
  check(c, i, kit) {
    // 小さな赤い郵便受け。通ると旗が上がる
    const g = new THREE.Group(), flags = [];
    for (const [x, z] of [[c.x + 0.18, c.z + 0.18], [c.x + c.w - 0.18, c.z + 0.18]]) {
      const b = new Bag(); b.cyl('#5a3a30', 0, 0.2, 0, 0.05, 0.4, 6); b.box(RED, 0, 0.52, 0, 0.3, 0.28, 0.24); b.cyl(RED, 0, 0.66, 0, 0.15, 0.24, 10, Math.PI / 2); b.box('#201018', 0, 0.56, 0.125, 0.18, 0.04, 0.01);
      const f = new Bag(); f.box(BRASS, 0.02, 0.14, 0, 0.04, 0.3, 0.04); f.box('#ffe060', 0.13, 0.25, 0, 0.22, 0.14, 0.03);
      const o = new THREE.Group(), fm = f.mesh(); fm.position.set(0.17, 0.56, 0); o.add(b.mesh(), fm); o.position.set(x, c.h, z); g.add(o); flags.push(fm);
    }
    kit.anim.push((t, w) => flags.forEach((f) => { f.rotation.z = w.checkIndex >= i ? 0 : -Math.PI / 2; }));
    return g;
  },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#3a3466'); q.addColorStop(0.6, '#c8607a'); q.addColorStop(1, '#ffbe70'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build(kit) {
    const st = (ST = newState()), pts = roadPoints(kit); WIN = []; LAMPS = [];
    // 端が空との直線に見えないよう、絵を折り返した板を下に敷く。締めは空を見せるので消していく
    const gm = groundTex(), gg = new THREE.PlaneGeometry(G0.s * 2, G0.s * 2), uv = gg.attributes.uv; gm.wrapS = gm.wrapT = THREE.MirroredRepeatWrapping;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 - 0.5, uv.getY(i) * 2 - 0.5);
    const outer = st.outer = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: gm, roughness: 0.9, transparent: true })); outer.rotation.x = -Math.PI / 2; outer.position.set(G0.x + G0.s / 2, GY - 0.1, G0.z + G0.s / 2); outer.renderOrder = -5; kit.group.add(outer);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(G0.s, G0.s), new THREE.MeshStandardMaterial({ map: gm, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.set(G0.x + G0.s / 2, GY - 0.06, G0.z + G0.s / 2); floor.receiveShadow = true; kit.group.add(floor);
    dome(kit, st); hills(kit, pts); streets(kit, pts); scatter(kit, pts); beach(kit); mailbox(kit); sorting(kit); stationYard(kit, st); plane(kit, st); pass(kit, pts); town(kit, pts); cottage(kit); secrets(kit);
    const panes = new THREE.Mesh(mergeGeometries(WIN), winArt()); panes.receiveShadow = true; kit.group.add(panes); WIN = [];
    st.lamps = [0, 1].map(() => { const p = new THREE.PointLight('#ffb860', 0, 9, 1.5); kit.group.add(p); return p; }); st.posts = LAMPS;
    const self = this;
    kit.anim.push((t) => { if (self.belt) self.belt.offset.x = (t * 0.65) % 1; });
  },
  mood(t, w, env) {
    const st = ST; if (!st) return;
    const want = [0, 1, 1, 2, 3, 4, 5, 5][Math.max(0, Math.min(7, w.checkIndex + 1))];
    const dt = Math.abs(t - st.last) > 0.5 ? 99 : Math.max(0, t - st.last); st.last = t;
    st.phase += (want - st.phase) * (1 - Math.exp(-0.7 * dt));
    const p = st.phase, i = Math.min(LOOK.length - 2, Math.floor(p)), f = p - i, A = LOOK[i], B = LOOK[i + 1], num = (k) => A[k] + (B[k] - A[k]) * f;
    const col = (k, out) => out.set(A[k]).lerp(st.tmp.set(B[k]), f);
    col('sun', env.sun.color); env.sun.intensity = num('p'); col('haze', env.haze.color); col('up', env.fill.color); env.fill.groundColor.copy(env.haze.color).multiplyScalar(0.75); env.fill.intensity = num('fill');
    env.rim.color.set('#ffb070'); env.rim.intensity = 0.9;
    env.scene.environmentIntensity = num('env'); env.bloom.strength = num('bloom');
    env.haze.near = 20; env.haze.far = 90;
    st.storm = clamp01(1 - Math.abs(p - 3) * 1.3);
    // 稲光
    const q = (t + 1.3) % 5.3, flash = st.storm * (q < 0.5 ? Math.max(0, Math.sin(q * 25)) * (1 - q * 2) : 0);
    env.sun.intensity += flash * 3; env.fill.intensity += flash * 2;
    const u = st.dome; if (u) { col('top', u.top.value); col('mid', u.mid.value); col('low', u.low.value); u.star.value = num('star'); u.flash.value = flash * 0.5; }
    const night = clamp01(num('star') + st.storm);
    const near = st.posts.map((q) => [Math.hypot(q[0] - w.ball.x, q[1] - w.ball.y, q[2] - w.ball.z), q]).sort((a, c) => a[0] - c[0]), far = near[2][0];
    st.lamps.forEach((l, i) => { const [d, q] = near[i]; l.position.set(...q); l.intensity = (4 + 14 * night) * clamp01((far - d) / 3); });
    const cam = env.camera;
    if (!cam) return;
    const b = w.ball, m = w.movers.find((q) => q.skin === 'train');
    // 列車が袋をさらうところ、翼の上、封が開くところは引いて見せる
    const riding = m.s > 0.02 && m.s < 0.98 && Math.abs(b.x - m.px) < 2 ? clamp01(1 - Math.abs(m.px + 7) / 6) : 0;
    const wing = b.z < -4 && b.z > -20 && b.x < -18 && b.x > -26 && b.y > 4 ? 0.7 : 0;
    const open = st.open;
    st.outer.material.opacity = 1 - open; st.outer.visible = open < 1;
    const want2 = riding * 0.8;
    // 翼の上では低く寄る
    st.low = dt > 1 ? wing / 0.7 : st.low + (wing / 0.7 - st.low) * (1 - Math.exp(-1.6 * dt));
    st.zoom = st.zoom === undefined || dt > 1 ? want2 : st.zoom + (want2 - st.zoom) * (1 - Math.exp(-2 * dt));
    const k = st.zoom, tall = cam.aspect < 1, base = 25 * Math.max(1, Math.min(1.45, 0.95 / cam.aspect));
    const low = st.low * (1 - open);
    cam.position.set(1, 0.98 - 0.36 * low - 0.42 * open, 1).setLength(base * (1 + 0.25 * k + 0.14 * low + (tall ? 0.04 : -0.22) * open));
    // 終わりは島の方を向く
    // 縦長はおばあさんも入るよう左へ寄せる
    const lx = open * ((tall ? -65.2 : -64) - b.x), lz = open * ((tall ? -60.2 : -61.8) - b.z);
    cam.lookAt(lx + riding * -0.6 - low * 2.6, open * (tall ? 2.4 : 2.8) + riding * 0.6 - low * 0.6, lz - riding * 1.5 + low * 0.8);
    cam.fov = 30 + 7 * k; cam.far = 460; cam.updateProjectionMatrix();
    env.haze.near += 18 * k; env.haze.far += 45 * k;
  },
  react(e, api) {
    if (e.type !== 'secret') return false;
    const b = api.world.ball; api.burst?.({ x: b.x, y: b.y + 0.8, z: b.z }, 24, 3, ['#ffd84a', '#ff8ab0', '#8ad0ff'], 1, 1.2, 6);
    api.sound?.event?.(e);
    return true;
  },
};
