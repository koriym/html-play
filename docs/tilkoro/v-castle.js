import * as THREE from 'three';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const GROUND = 1, TAU = Math.PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ───── 絵(床・壁のもと)
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 97 + size))));
const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
// ずらし積みの石。cols × rows の区画
const blocks = (g, s, r, cols, rows, gap, mortar, tone, bevel = 0.18) => {
  g.fillStyle = mortar; g.fillRect(0, 0, s, s); const w = s / cols, h = s / rows;
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
    const x = i * w + (j & 1 ? w / 2 : 0), y = j * h, c = tone(r);
    for (const o of [0, s]) {
      g.fillStyle = c; g.beginPath(); g.roundRect(x + o + gap, y + gap, w - gap * 2, h - gap * 2, gap * 2); g.fill();
      g.fillStyle = `rgba(255,255,255,${bevel})`; g.fillRect(x + o + gap * 2, y + gap, w - gap * 4, gap);
      g.fillStyle = `rgba(20,10,0,${bevel})`; g.fillRect(x + o + gap * 2, y + h - gap * 2, w - gap * 4, gap);
    }
  }
  for (let k = 0; k < 1500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.09)'; g.fillRect(r() * s, r() * s, 2 + r() * 4, 2 + r() * 3); }
};
const P = {
  stone: () => pic('stone', 512, (g, s, r) => blocks(g, s, r, 6, 10, 4, '#6e665c', (q) => hsl(28 + q() * 20, 8 + q() * 10, 58 + q() * 20))),
  slab: () => pic('slabs', 512, (g, s, r) => blocks(g, s, r, 4, 4, 5, '#77695a', (q) => hsl(32 + q() * 14, 18 + q() * 12, 64 + q() * 14))),
  cobble: () => pic('cobble', 512, (g, s, r) => {
    g.fillStyle = '#6d5f4e'; g.fillRect(0, 0, s, s); const n = 12, q = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5 + (j & 1) * 0.5 + (r() - 0.5) * 0.2) * q, y = (j + 0.5 + (r() - 0.5) * 0.2) * q, c = hsl(30 + r() * 18, 14 + r() * 18, 58 + r() * 22);
      for (const ox of [-s, 0, s]) { g.fillStyle = c; g.beginPath(); g.ellipse(x + ox, y, q * 0.45, q * 0.42, r(), 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(x + ox - q * 0.1, y - q * 0.12, q * 0.2, q * 0.12, -0.5, 0, TAU); g.fill(); }
    }
    for (let k = 0; k < 160; k++) { g.strokeStyle = `rgba(230,190,80,${0.3 + r() * 0.5})`; g.lineWidth = 2; const x = r() * s, y = r() * s, a = r() * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); g.stroke(); }
  }),
  path: () => pic('dirt', 512, (g, s, r) => {
    g.fillStyle = '#a98a5e'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 900; k++) { g.fillStyle = hsl(30 + r() * 12, 25 + r() * 25, 38 + r() * 34); g.beginPath(); g.ellipse(r() * s, r() * s, 2 + r() * 9, 2 + r() * 6, r() * 3, 0, TAU); g.fill(); }
    for (let k = 0; k < 500; k++) { g.strokeStyle = hsl(80 + r() * 30, 40, 30 + r() * 25); g.lineWidth = 2.5; const x = r() * s, y = r() < 0.5 ? r() * s * 0.16 + s * 0.02 : s * 0.82 + r() * s * 0.16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y - 8 - r() * 8); g.stroke(); }
    for (let k = 0; k < 90; k++) { g.fillStyle = ['#fff3c0', '#ffd0dc', '#ffffff', '#b9c8ff'][k % 4]; g.beginPath(); g.arc(r() * s, r() < 0.5 ? r() * 70 : s - r() * 70, 4, 0, TAU); g.fill(); }
  }),
  wood: () => pic('wood', 512, (g, s, r) => {
    const n = 8, h = s / n;
    for (let j = 0; j < n; j++) {
      g.fillStyle = hsl(26 + r() * 10, 45 + r() * 14, 42 + r() * 16); g.fillRect(0, j * h, s, h);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(60,28,6,${0.12 + r() * 0.25})`; g.lineWidth = 1 + r() * 2; const y = j * h + r() * h, x = r() * s; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y + 4, x + 80, y - 4, x + 60 + r() * 160, y); g.stroke(); }
      g.fillStyle = 'rgba(30,12,0,.6)'; g.fillRect(0, j * h, s, 4); const x = r() * s; g.fillRect(x, j * h, 4, h);
      g.fillStyle = '#3a2a22'; for (const d of [-14, 18]) { g.beginPath(); g.arc(x + d, j * h + h / 2, 4, 0, TAU); g.fill(); }
    }
  }),
  tiles: () => pic('tiles', 512, (g, s, r) => {
    const n = 4, q = s / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dark = (i + j) & 1; g.fillStyle = dark ? hsl(8, 45, 30 + r() * 7) : hsl(38, 40, 72 + r() * 8); g.fillRect(i * q, j * q, q, q);
      g.strokeStyle = dark ? '#e6b85c' : '#8a3c28'; g.lineWidth = 5; g.beginPath(); g.moveTo(i * q + q / 2, j * q + 16); g.lineTo(i * q + q - 16, j * q + q / 2); g.lineTo(i * q + q / 2, j * q + q - 16); g.lineTo(i * q + 16, j * q + q / 2); g.closePath(); g.stroke();
      g.strokeStyle = 'rgba(30,12,0,.5)'; g.lineWidth = 3; g.strokeRect(i * q, j * q, q, q);
    }
  }),
  carpet: () => pic('carpet', 512, (g, s, r) => {
    g.fillStyle = '#9c1c2e'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 2600; k++) { g.fillStyle = r() < 0.5 ? 'rgba(60,0,10,.18)' : 'rgba(255,120,130,.12)'; g.fillRect(r() * s, r() * s, 3, 3); }
    g.strokeStyle = '#e9b94e'; g.fillStyle = '#e9b94e'; g.lineWidth = 6;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * s / 4, y = (j + 0.5) * s / 4; g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x + 34, y); g.lineTo(x, y + 46); g.lineTo(x - 34, y); g.closePath(); g.stroke();
      for (const d of [-1, 0, 1]) { g.beginPath(); g.ellipse(x + d * 13, y - 4 + Math.abs(d) * 8, 6, 14, d * 0.5, 0, TAU); g.fill(); } g.fillRect(x - 18, y + 10, 36, 6);
    }
  }),
};

// ───── 材質
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const MAT = (k) => once('mat-' + k, () => ({
  main: () => std({ map: P.cobble(), bumpMap: P.cobble(), bumpScale: 2, roughness: 0.82 }),
  lawn: () => std({ map: P.path(), bumpMap: P.path(), bumpScale: 2, roughness: 0.95 }),
  cloth: () => std({ map: P.cobble(), bumpMap: P.cobble(), bumpScale: 2.5, roughness: 0.75, color: '#ffe9c4' }),
  bed: () => std({ map: P.slab(), bumpMap: P.slab(), bumpScale: 2, roughness: 0.7 }),
  wall: () => std({ map: P.slab(), bumpMap: P.slab(), bumpScale: 2.5, roughness: 0.75, color: '#f0dcc8' }),
  chute: () => std({ map: P.slab(), bumpMap: P.slab(), bumpScale: 2, roughness: 0.65, color: '#e8e2f0', side: THREE.DoubleSide }),
  table: () => std({ map: P.wood(), bumpMap: P.wood(), bumpScale: 1.5, roughness: 0.6, color: '#f2d9b4' }),
  court: () => std({ map: P.tiles(), roughness: 0.4, metalness: 0.05, color: '#d8d4ff' }),
  leaf: () => std({ map: P.carpet(), roughness: 0.9 }),
  petal: () => std({ map: P.carpet(), roughness: 0.85, emissive: lin('#3a0810'), emissiveIntensity: 0.5 }),
  side: () => std({ map: P.stone(), bumpMap: P.stone(), bumpScale: 3, roughness: 0.85, side: THREE.DoubleSide, color: '#d8ccbc' }),
  // 飾り用。色は頂点色
  stone: () => std({ map: P.stone(), bumpMap: P.stone(), bumpScale: 2, roughness: 0.85 }),
  wood: () => std({ map: P.wood(), roughness: 0.65 }),
  roof: () => alpen(std({ map: P.wood(), roughness: 0.65 })),
  snow: () => alpen(std({ roughness: 0.6 })),
  cloths: () => std({ roughness: 0.8, side: THREE.DoubleSide }),
  plain: () => std({ roughness: 0.7 }),
  gold: () => std({ metalness: 0.9, roughness: 0.28, emissive: lin('#5a3a08'), emissiveIntensity: 0.6 }),
  iron: () => std({ metalness: 0.75, roughness: 0.42 }),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
  path: () => { const m = MAT('lawn').clone(); m.side = THREE.DoubleSide; return m; },
}[k] || (() => MAT('main')))());

// ───── 形を材質ごとにまとめる
const dummy = new THREE.Object3D();
// 夕焼けの濃さ(0..1)と、順にともす窓
const DUSK = { value: 0 }, WIN = [];
// 夕日の側の面だけを赤く染める
const alpen = (m) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uDusk = DUSK;
    s.vertexShader = 'varying vec3 vWN;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvWN=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = 'varying vec3 vWN;uniform float uDusk;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat ag=uDusk*smoothstep(.2,.65,dot(normalize(vWN),vec3(.95,.3,-.1)));diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.22,.2,.5),uDusk),vec3(.8,.05,.02),ag);totalEmissiveRadiance+=vec3(.26,.01,.01)*ag;');
  };
  return m;
};
const pane = (b, size, p, ry) => { b.add('plain', box(...size), '#3a2a22', p, [0, ry, 0]); WIN.push({ size, p, ry }); };
const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { dummy.position.set(...p); dummy.rotation.set(...r); dummy.scale.set(...s); dummy.updateMatrix(); g.applyMatrix4(dummy.matrix); return g; };
const tmpC = new THREE.Color();
const tint = (g, c, k = 1) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3);
  tmpC.set(c).multiplyScalar(k); for (let i = 0; i < n; i++) tmpC.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const name of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) q.deleteAttribute(name);
  return q;
};
// 模様の大きさが形によらず同じになるよう、世界の座標で貼る
const wuv = (g, k = 0.28) => {
  const A = g.attributes.position, N = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < A.count; i++) { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)); u.setXY(i, (ny > 0.7 || nz >= nx ? A.getX(i) : A.getZ(i)) * k, (ny > 0.7 ? A.getZ(i) : A.getY(i)) * k); }
  return g;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cy = (r0, r1, h, k = 10, open = false) => new THREE.CylinderGeometry(r0, r1, h, k, 1, open);
const sph = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const cone = (r, h, k = 10) => new THREE.ConeGeometry(r, h, k);
const tor = (r, t, a = 8, b = 24, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
class Bag {
  constructor() { this.m = {}; }
  add(mat, g, color, p, r, s, k) { const q = tint(xf(g, p, r, s), color, k); if (mat === 'stone' || mat === 'wood' || mat === 'roof') wuv(q); (this.m[mat] ||= []).push(q); return this; }
  build(to = new THREE.Group(), cast = true) {
    for (const [k, list] of Object.entries(this.m)) { const o = new THREE.Mesh(mergeGeometries(list), MAT(k)); o.castShadow = cast && k !== 'glow'; o.receiveShadow = k !== 'glow'; to.add(o); }
    this.m = {}; return to;
  }
  // 動かないものは 1 つに集め、描画回数を減らす
  into(all) { for (const [k, list] of Object.entries(this.m)) (all.m[k] ||= []).push(...list); this.m = {}; }
}
let still;
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };

// 小さな人形。足もとが原点
const person = (b, x, y, z, o = {}) => {
  const { coat = '#c0392b', hat = '#2d5a9e', s = 1, turn = 0.7, skin = '#f2c9a0', kind = 'cap' } = o, at = (dx, dy, dz) => [x + (dx * Math.cos(turn) + dz * Math.sin(turn)) * s, y + dy * s, z + (-dx * Math.sin(turn) + dz * Math.cos(turn)) * s], S = [s, s, s], R = [0, turn, 0];
  b.add('cloths', cone(0.26, 0.6, 10), coat, at(0, 0.32, 0), R, S); b.add('plain', sph(0.14), skin, at(0, 0.72, 0), R, S);
  for (const e of [-1, 1]) b.add('cloths', cy(0.05, 0.06, 0.32, 6), coat, at(e * 0.2, 0.42, 0.04), [0, turn, e * 0.5], S);
  b.add('plain', sph(0.022, 6, 4), '#2a1a10', at(-0.05, 0.75, 0.13), R, S); b.add('plain', sph(0.022, 6, 4), '#2a1a10', at(0.05, 0.75, 0.13), R, S);
  if (kind === 'helm') { b.add('iron', sph(0.165, 10, 6), '#aeb8c4', at(0, 0.77, 0), R, [s, s * 0.85, s]); b.add('cloths', cone(0.05, 0.22, 6), hat, at(0, 0.98, -0.03), [-0.4, turn, 0], S); }
  else if (kind === 'crown') { b.add('gold', cy(0.12, 0.11, 0.09, 8, true), '#ffd25a', at(0, 0.87, 0), R, S); for (let i = 0; i < 5; i++) b.add('gold', cone(0.028, 0.09, 4), '#ffd25a', at(Math.cos(i * TAU / 5) * 0.11, 0.95, Math.sin(i * TAU / 5) * 0.11), R, S); }
  else if (kind === 'hennin') { b.add('cloths', cone(0.11, 0.4, 8), hat, at(0, 1.0, -0.05), [-0.35, turn, 0], S); b.add('cloths', box(0.02, 0.3, 0.2), '#ffffff', at(0, 0.98, -0.18), R, S); }
  else b.add('cloths', cone(0.16, 0.2, 8), hat, at(0, 0.9, 0), R, S);
};
const horse = (b, x, y, z, turn, coat, cloth) => {
  const at = (dx, dy, dz) => [x + dx * Math.cos(turn) + dz * Math.sin(turn), y + dy, z - dx * Math.sin(turn) + dz * Math.cos(turn)], R = [0, turn, 0];
  b.add('plain', sph(0.3, 10, 8), coat, at(0, 0.62, 0), R, [1.5, 0.9, 0.85]); b.add('cloths', box(0.55, 0.3, 0.54), cloth, at(0, 0.56, 0), R);
  b.add('plain', cy(0.1, 0.14, 0.42, 8), coat, at(0.4, 0.88, 0), [0, turn, -0.7]); b.add('plain', sph(0.13), coat, at(0.55, 1.05, 0), R, [1.4, 0.85, 0.85]);
  for (const e of [-1, 1]) { b.add('plain', cone(0.04, 0.12, 4), coat, at(0.48, 1.2, e * 0.06), R); for (const f of [-0.28, 0.28]) b.add('plain', cy(0.055, 0.045, 0.5, 6), coat, at(f, 0.25, e * 0.14), R); }
  b.add('plain', cone(0.09, 0.4, 6), '#3a2414', at(-0.5, 0.55, 0), [0, turn, -2.6]);
};
const tree = (b, r, x, y, z, s, kind) => {
  b.add('wood', cy(0.09 * s, 0.14 * s, 0.9 * s, 6), '#8a5a36', [x, y + 0.45 * s, z]);
  if (kind) for (let i = 0; i < 3; i++) b.add('plain', cone((0.72 - i * 0.16) * s, (0.95 - i * 0.1) * s, 8), ['#2f6b47', '#3c7d4e', '#4d9158'][i], [x, y + (1.15 + i * 0.5) * s, z]);
  else for (let i = 0; i < 4; i++) b.add('plain', new THREE.IcosahedronGeometry((0.42 + r() * 0.2) * s, 0), ['#5c9a42', '#77ad45', '#8fbb50', '#4d8a3e'][i], [x + (r() - 0.5) * 0.7 * s, y + (1.25 + r() * 0.5) * s, z + (r() - 0.5) * 0.7 * s], [r() * 3, r() * 3, 0]);
};
const house = (b, r, x, y, z, turn, s) => {
  const at = (dx, dy, dz) => [x + (dx * Math.cos(turn) + dz * Math.sin(turn)) * s, y + dy * s, z + (-dx * Math.sin(turn) + dz * Math.cos(turn)) * s], R = [0, turn, 0], S = [s, s, s];
  b.add('plain', box(1.5, 0.9, 1.1), '#efe2c4', at(0, 0.45, 0), R, S);
  for (const dx of [-0.73, -0.25, 0.25, 0.73]) for (const e of [-0.56, 0.56]) b.add('wood', box(0.07, 0.9, 0.04), '#6b4327', at(dx, 0.45, e), R, S);
  for (const e of [-0.56, 0.56]) { b.add('wood', box(1.5, 0.07, 0.04), '#6b4327', at(0, 0.86, e), R, S); pane(b, [0.22 * s, 0.26 * s, 0.03], at(-0.48, 0.5, e * 1.02), turn); }
  const roof = ['#b4462f', '#8c5a2e', '#a43a3a', '#c99a46'][Math.floor(r() * 4)];
  for (const e of [-1, 1]) b.add('wood', box(1.7, 0.08, 0.82), roof, at(0, 1.22, e * 0.32), [e * 0.7, turn, 0], S);
  b.add('stone', box(0.22, 0.6, 0.22), '#b9a996', at(0.45, 1.45, -0.15), R, S);
};
// 胸壁つきの丸塔
const tower = (b, x, z, y0, y1, rad, roof = '#3f5f9e', banner) => {
  const h = y1 - y0; b.add('stone', cy(rad, rad * 1.1, h, 16), '#d9cdbc', [x, y0 + h / 2, z]); b.add('stone', cy(rad * 1.18, rad * 1.02, 0.4, 16), '#cbbda9', [x, y1 + 0.15, z]);
  if (roof) { b.add('roof', cone(rad * 1.35, rad * 2.1, 16), roof, [x, y1 + 0.35 + rad * 1.05, z]); b.add('gold', sph(0.1), '#ffd25a', [x, y1 + 0.4 + rad * 2.1, z]); }
  else for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.add('stone', box(0.3, 0.4, 0.3), '#d9cdbc', [x + Math.cos(a) * rad * 1.05, y1 + 0.55, z + Math.sin(a) * rad * 1.05], [0, -a, 0]); }
  for (let i = 0; i < 3; i++) for (const a of [0.25, 1.35]) pane(b, [0.08, 0.42, 0.2], [x + Math.cos(a) * rad * 1.06, y1 - 0.8 - i * 1.4, z + Math.sin(a) * rad * 1.06], -a);
  if (banner) b.add('cloths', box(0.05, 1.6, 0.7), banner, [x + Math.cos(0.75) * rad * 1.14, y1 - 1.1, z + Math.sin(0.75) * rad * 1.14], [0, -0.75, 0]);
};
const curtainWall = (b, x0, z0, x1, z1, y0, y1) => {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = -Math.atan2(dz, dx);
  b.add('stone', box(L, y1 - y0, 0.8), '#cdc0ae', [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [0, a, 0]);
  const n = Math.floor(L / 0.9); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; b.add('stone', box(0.48, 0.45, 0.9), '#d9cdbc', [x0 + dx * k, y1 + 0.2, z0 + dz * k], [0, a, 0]); }
};

// ───── 動く小道具
// 風にはためく旗。まとめて 1 枚の網にする
function flags(list, clock) {
  const gs = list.map(([x, y, z, w, h, color]) => {
    const g = new THREE.PlaneGeometry(w, h, 8, 2); g.translate(w / 2, -h / 2, 0); const A = g.attributes.position, free = new Float32Array(A.count);
    for (let i = 0; i < A.count; i++) { const u = A.getX(i) / w; free[i] = u; A.setY(i, -h / 2 + (A.getY(i) + h / 2) * (1 - u * 0.55)); }
    g.translate(x, y, z); const q = tint(g.toNonIndexed(), color), f = new Float32Array(q.attributes.position.count);
    const idx = g.index; for (let i = 0; i < f.length; i++) f[i] = free[idx.getX(i)];
    q.setAttribute('free', new THREE.BufferAttribute(f, 1)); return q;
  });
  const m = std({ roughness: 0.75, side: THREE.DoubleSide, emissive: lin('#221008') });
  m.onBeforeCompile = (s) => { s.uniforms.uT = clock; s.vertexShader = 'attribute float free;uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wv=sin(uT*5.0-free*6.0+position.x*1.7+position.z)*0.18*free;transformed.z+=wv;transformed.x+=wv*0.3;transformed.y+=sin(uT*3.0-free*4.0+position.x)*0.05*free;'); };
  const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = true; o.frustumCulled = false; return o;
}
// 炎。位置ごとに 2 枚重ね
function flames(list, anim) {
  const g = new THREE.ConeGeometry(0.1, 0.34, 7); g.translate(0, 0.17, 0);
  const out = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.25, 0.25), transparent: true, opacity: 0.85 }), list.length), inn = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3, 1) }), list.length);
  const set = (t) => list.forEach(([x, y, z, s = 1], i) => {
    const f = 1 + 0.25 * Math.sin(t * 13 + i * 2.1) + 0.15 * Math.sin(t * 23 + i);
    dummy.rotation.set(Math.sin(t * 7 + i) * 0.14, i, Math.cos(t * 9 + i) * 0.14); dummy.position.set(x, y, z); dummy.scale.set(s, s * f, s); dummy.updateMatrix(); out.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(s * 0.5, s * 0.55 * f, s * 0.5); dummy.position.set(x, y + 0.03, z); dummy.updateMatrix(); inn.setMatrixAt(i, dummy.matrix);
  });
  set(0); anim.push((t) => { set(t); out.instanceMatrix.needsUpdate = inn.instanceMatrix.needsUpdate = true; });
  out.frustumCulled = inn.frustumCulled = false; return [fx(out), fx(inn)];
}
const halo = (color) => once('halo-' + color, () => {
  const t = canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 2})`); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  return new THREE.SpriteMaterial({ map: t, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 });
});
const glowAt = (group, p, s, color = '#ff9a3c') => { const o = fx(new THREE.Sprite(halo(color))); o.position.set(...p); o.scale.setScalar(s); group.add(o); return o; };

// 地面。森・堀・城下の道と畑を 1 枚に描く
const G0 = -26, G1 = 62;
let landMat = null;
function land(group) {
  const t = canvasTex(2048, (g, s) => {
    const r = rng(77), k = s / (G1 - G0), X = (x) => (x - G0) * k, Z = (z) => (z - G0) * k;
    g.fillStyle = '#6f9a48'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) { g.fillStyle = hsl(72 + r() * 40, 32 + r() * 25, 30 + r() * 30); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(r() * s, r() * s, 6 + r() * 26, 4 + r() * 16, r() * 3, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // 畑
    for (let n = 0; n < 46; n++) {
      const x = G0 + r() * (G1 - G0), z = r() < 0.5 ? 37 + r() * 22 : G0 + r() * (G1 - G0); if (z < 36 && x > -4 && x < 46) continue;
      const w = 3 + r() * 5, d = 2.5 + r() * 4, c = [['#d8b24a', '#a8842c'], ['#9a6a42', '#6e4a2c'], ['#8cb050', '#5c8434'], ['#c9c060', '#968c3a']][n % 4];
      g.save(); g.translate(X(x), Z(z)); g.rotate((r() - 0.5) * 0.7); g.fillStyle = c[0]; g.fillRect(0, 0, w * k, d * k); g.fillStyle = c[1]; for (let i = 0; i < d * 2.4; i++) g.fillRect(0, i * k * 0.42, w * k, k * 0.14); g.restore();
    }
    // 城の足もとの土
    g.fillStyle = '#b99c6c'; g.beginPath(); g.roundRect(X(16.5), Z(2), 29 * k, 34 * k, 4 * k); g.fill();
    for (let i = 0; i < 2600; i++) { g.fillStyle = hsl(30 + r() * 14, 25 + r() * 20, 45 + r() * 30); g.beginPath(); g.arc(X(17 + r() * 28), Z(2.5 + r() * 33), 2 + r() * 6, 0, TAU); g.fill(); }
    // 堀
    const moat = [[14.8, -26], [14.4, 4], [14.8, 18], [15.2, 28], [15.4, 40], [19, 46], [30, 45], [44, 41], [62, 40]];
    for (const [w, c] of [[5.4, '#c9b98a'], [4.4, '#2f7488'], [3, '#2a6478'], [1.4, '#245668']]) { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); moat.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); }
    for (let i = 0; i < 260; i++) { const n = Math.floor(r() * (moat.length - 1)), u = r(), x = moat[n][0] + (moat[n + 1][0] - moat[n][0]) * u + (r() - 0.5) * 3, z = moat[n][1] + (moat[n + 1][1] - moat[n][1]) * u + (r() - 0.5) * 3; g.fillStyle = 'rgba(220,250,255,.45)'; g.fillRect(X(x), Z(z), 4 + r() * 18, 2.5); if (i % 7 === 0) { g.fillStyle = '#4f8a44'; g.beginPath(); g.ellipse(X(x), Z(z), 9, 6, 0, 0.4, TAU); g.lineTo(X(x), Z(z)); g.fill(); } }
    // 道
    g.strokeStyle = '#caa874'; g.lineCap = 'round';
    for (const [w, pts] of [[1.3, [[-26, 40], [-6, 36], [1, 30], [3, 28]]], [1, [[-6, 36], [4, 46], [20, 52], [40, 47], [62, 52]]], [0.9, [[-6, 36], [-8, 18], [-2, 4], [-10, -26]]]]) { g.lineWidth = w * k; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const g = new THREE.PlaneGeometry(G1 - G0, G1 - G0).rotateX(-Math.PI / 2); g.translate((G0 + G1) / 2, GROUND, (G0 + G1) / 2);
  landMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); const o = new THREE.Mesh(g, landMat); o.receiveShadow = true; group.add(o);
}

// ───── 場所ごとの飾り
// 出発の左と手前の空き地。木を生やさない
const CLEARINGS = [[-3.5, 30.5, 3.4], [3, 34.5, 2.8]];
function forest(group, anim, lv, clock) {
  const b = new Bag(), r = rng(311), cells = [...lv.cells.values()].map((c) => [c.x + 0.5, c.z + 0.5]);
  for (const s of lv.sheets) for (let n = 0; n < s.pts.length; n += 2) cells.push([s.pts[n][0], s.pts[n][2]]);
  const free = (x, z, m) => cells.every(([cx, cz]) => (cx - x) ** 2 + (cz - z) ** 2 > m * m);
  for (let i = 0, n = 0; i < 2600 && n < 170; i++) {
    const x = -14 + r() * 27, z = 14 + r() * 32; if (!free(x, z, 2) || (x > 11.5 && z > 8) || CLEARINGS.some(([cx, cz, m]) => (cx - x) ** 2 + (cz - z) ** 2 < m * m)) continue;
    // 道より手前の木は低く
    const near = cells.some(([cx, cz]) => cx < x && cz < z && x - cx < 4 && z - cz < 4);
    tree(b, r, x, GROUND, z, near ? 0.6 + r() * 0.25 : 0.95 + r() * 0.75, r() < 0.55 ? 1 : 0); n++;
  }
  for (let i = 0; i < 80; i++) { const x = -2 + r() * 14, z = 20 + r() * 18; if (!free(x, z, 1.4)) continue; b.add('plain', sph(0.09 + r() * 0.06, 6, 4), ['#e2483a', '#f4e3b0', '#c98a3a'][i % 3], [x, GROUND + 0.22, z], [0, 0, 0], [1, 0.55, 1]); b.add('plain', cy(0.03, 0.045, 0.2, 5), '#f4ead8', [x, GROUND + 0.1, z]); }
  // 出発の石の道しるべと、荷車
  b.add('stone', box(0.35, 1.1, 0.25), '#c9c2b4', [0.4, 4.5, 26.4]); b.add('gold', tor(0.1, 0.03, 6, 12), '#ffd25a', [0.4, 4.85, 26.55]);
  person(b, 6.6, GROUND, 22.5, { coat: '#6a8a4a', hat: '#8a4a2a', turn: 0.4, s: 1.3 }); horse(b, 8, GROUND, 22, 0.2, '#a5744a', '#6a3a7a');
  // 王の捜索隊の野営
  const tent = (x, z, rad, a, c) => { for (let i = 0; i < 10; i++) b.add('cloths', new THREE.CylinderGeometry(0.02, rad, rad * 1.25, 2, 1, true, i * TAU / 10, TAU / 10), i % 2 ? a : c, [x, GROUND + rad * 0.62, z]); b.add('gold', sph(0.12), '#ffd25a', [x, GROUND + rad * 1.3, z]); };
  tent(-5, 29.5, 1.5, '#c0392b', '#f4ead8'); tent(-2.6, 33, 1.1, '#2d5a9e', '#f4ead8');
  for (let i = 0; i < 9; i++) b.add('stone', sph(0.13, 6, 4), '#a89c8c', [-2.3 + Math.cos(i * TAU / 9) * 0.45, GROUND + 0.08, 29.6 + Math.sin(i * TAU / 9) * 0.45]);
  for (let i = 0; i < 3; i++) b.add('wood', cy(0.07, 0.07, 0.7, 6), '#6b4327', [-2.3, GROUND + 0.12, 29.6], [Math.PI / 2, i * 1.05, 0]);
  person(b, -1.4, GROUND, 30.3, { kind: 'helm', coat: '#1f4f8e', hat: '#f4c430', turn: -2.2, s: 1.25 }); person(b, -3.1, GROUND, 30.6, { coat: '#7a3a6a', hat: '#4a8a3a', turn: 2.2, s: 1.15 });
  horse(b, 2.4, GROUND, 34.6, 0.3, '#f0e8da', '#c0392b'); person(b, 2.4, GROUND + 0.7, 34.6, { coat: '#d89a1a', hat: '#c0392b', turn: 1.9 });
  person(b, 3.9, GROUND, 33.8, { kind: 'helm', coat: '#c0392b', hat: '#f4ead8', turn: -2.4, s: 1.25 });
  for (let i = 0; i < 90; i++) { const x = -1 + r() * 8, z = 31 + r() * 6; if (free(x, z, 1)) b.add('plain', sph(0.07, 6, 4), ['#f4e3f0', '#ffd860', '#e87890', '#a8b8ff'][i % 4], [x, GROUND + 0.12, z]); }
  const banners = [[0.15, 6.9, 26.15, 1.1, 0.7, '#c0282a'], [0.15, 6.9, 29.85, 1.1, 0.7, '#2d5a9e']];
  for (const [x, y, z] of banners) { b.add('wood', cy(0.05, 0.07, 2, 6), '#7a5030', [x, y - 1, z]); b.add('gold', sph(0.11), '#ffd25a', [x, y + 0.08, z]); }
  b.into(still); group.add(flags(banners, clock), ...flames([[-2.3, GROUND + 0.55, 29.6, 0.8]], anim)); glowAt(group, [-2.3, GROUND + 0.8, 29.6], 3);
  // 朝霧と小鳥
  const mist = [], m = halo('#cfe4ea').clone(); m.blending = THREE.NormalBlending; m.opacity = 0.34;
  for (let i = 0; i < 26; i++) { const o = fx(new THREE.Sprite(m)); o.position.set(-6 + r() * 19, GROUND + 0.9 + r() * 1.1, 18 + r() * 22); o.scale.set(4 + r() * 4, 1.1 + r(), 1); o.userData.x = o.position.x; group.add(o); mist.push(o); }
  const bird = new Bag(); bird.add('plain', sph(0.09), '#4a6aa8', [0, 0, 0], [0, 0, 0], [1.4, 1, 1]); bird.add('plain', cone(0.03, 0.1, 4), '#f0a020', [0.16, 0, 0], [0, 0, -1.57]); bird.add('plain', box(0.12, 0.02, 0.5), '#6a8ac8', [0, 0.04, 0]);
  const birds = [0, 1, 2].map(() => { const o = new Bag(); o.m = { plain: bird.m.plain.map((q) => q.clone()) }; const g = o.build(); group.add(g); return g; });
  anim.push((t) => {
    for (let i = 0; i < mist.length; i++) mist[i].position.x = mist[i].userData.x + Math.sin(t * 0.12 + i) * 1.5;
    for (let i = 0; i < 3; i++) { const a = t * 0.5 + i * 2.1; birds[i].position.set(6 + Math.cos(a) * (3 + i), 7 + i * 0.3 + Math.sin(t * 2 + i) * 0.2, 26 + Math.sin(a) * 3); birds[i].rotation.y = -a - Math.PI / 2; birds[i].scale.z = 1 + 0.4 * Math.sin(t * 14 + i); }
  });
}

function gate(group, anim) {
  const b = new Bag(), lit = [];
  // 門の塔は奥だけ高く、手前は低く
  tower(b, 17.2, 25.1, GROUND, 7.2, 0.8, '#a4382f', '#1f4f8e'); tower(b, 17.4, 31.2, GROUND, 4.2, 0.55, null);
  tower(b, 12.8, 25.3, GROUND, 5.2, 0.45, '#a4382f');
  for (const z of [26.9, 29.1]) { b.add('iron', cy(0.03, 0.03, 3.4, 6), '#4a4440', [16, 5.9, z], [0, 0, 0.9]); }
  for (const [x, z] of [[12.2, 26.6], [17.9, 26.4]]) { b.add('wood', cy(0.06, 0.08, 1.2, 6), '#7a5030', [x, 4.6, z]); b.add('iron', cy(0.13, 0.07, 0.18, 8), '#333333', [x, 5.25, z]); lit.push([x, 5.3, z]); glowAt(group, [x, 5.55, z], 1.3); }
  // 堀の鴨
  person(b, 18.3, 4, 33.4, { kind: 'helm', coat: '#2d5a9e', hat: '#e8c040', turn: -1.4 });
  b.into(still); group.add(...flames(lit, anim));
  const duck = () => { const d = new Bag(); d.add('plain', sph(0.2), '#fff4d8', [0, 0, 0], [0, 0, 0], [1.4, 0.75, 1]); d.add('plain', sph(0.11), '#2f7a4a', [0.24, 0.17, 0]); d.add('plain', cone(0.05, 0.14, 5), '#f0a020', [0.39, 0.15, 0], [0, 0, -1.57]); const g = d.build(); group.add(g); return g; };
  const ducks = [duck(), duck(), duck()];
  anim.push((t) => { for (let i = 0; i < 3; i++) { const a = t * 0.3 + i * 0.9; ducks[i].position.set(15.1 + Math.cos(a) * 1.1, GROUND + 0.12 + Math.sin(t * 2 + i) * 0.03, 34 + i * 0.6 + Math.sin(a) * 1.6); ducks[i].rotation.y = -a - Math.PI / 2; } });
}

function market(group, anim, clock) {
  const b = new Bag(), r = rng(508), lit = [], fl = [];
  // 奥の露店(床の外の台の上)
  for (let i = 0; i < 4; i++) {
    const x = 23.6 + i * 2.1, z = 35.3 + (i % 2) * 0.5, y = 2.1, stripe = ['#d8402a', '#1f6ab0', '#2f8a4a', '#d89a1a'][i];
    b.add('wood', box(1.8, y - GROUND, 1.4), '#a97848', [x, (y + GROUND) / 2, z]);
    for (const [dx, dz] of [[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.45], [0.75, 0.45]]) b.add('wood', cy(0.04, 0.04, 1.5, 6), '#8a5a36', [x + dx, y + 0.75, z + dz]);
    for (let k = 0; k < 6; k++) b.add('cloths', box(0.29, 0.05, 1.25), k & 1 ? '#f6ecd8' : stripe, [x - 0.72 + k * 0.29, y + 1.55, z], [0.32, 0, 0]);
    b.add('wood', box(1.6, 0.5, 0.5), '#b8854e', [x, y + 0.28, z + 0.3]);
    for (let k = 0; k < 16; k++) b.add('plain', sph(0.09, 7, 5), [['#e0362a', '#e8a020'], ['#e8c06a', '#c9853a'], ['#7ab83a', '#c0d850'], ['#8a3a9a', '#e86a20']][i][k & 1], [x - 0.65 + (k % 8) * 0.19, y + 0.6 + (k > 7 ? 0.08 : 0), z + 0.22 + (k > 7 ? 0 : 0.16)]);
    person(b, x + 0.2, y, z - 0.25, { coat: ['#8a5a2a', '#3a6a8a', '#7a3a6a', '#4a7a3a'][i], hat: stripe, turn: 0.5 });
  }
  // 楽師の舞台
  b.add('stone', box(3.6, 1.9, 1.8), '#d0c2ae', [20, 1.95, 35]); b.add('wood', box(3.6, 0.12, 1.8), '#b8854e', [20, 2.96, 35]);
  b.add('cloths', box(3.6, 0.5, 0.05), '#7a1f3a', [20, 2.7, 35.93]);
  b.into(still);
  const players = [[18.9, '#d8402a', 'lute'], [20, '#2a7a5a', 'pipe'], [21.1, '#5a4ab0', 'drum']].map(([x, coat, k]) => {
    const p = new Bag(); person(p, 0, 0, 0, { coat, hat: '#f0c040', turn: 0.6, s: 1.15 });
    if (k === 'lute') { p.add('wood', sph(0.15), '#c9853a', [0.14, 0.42, 0.22], [0, 0, 0], [1, 1.25, 0.6]); p.add('wood', box(0.05, 0.4, 0.04), '#5a3418', [-0.03, 0.66, 0.24], [0, 0, 0.8]); }
    else if (k === 'pipe') p.add('wood', cy(0.025, 0.045, 0.45, 6), '#e8c890', [0.08, 0.55, 0.26], [1.1, 0.5, 0]);
    else { p.add('cloths', cy(0.17, 0.17, 0.22, 12), '#c03a2a', [0.14, 0.34, 0.24], [0.3, 0, 0]); p.add('plain', cy(0.175, 0.175, 0.03, 12), '#f4ead0', [0.14, 0.45, 0.27], [0.3, 0, 0]); }
    const g = p.build(); g.position.set(x, 3.02, 35); group.add(g); return g;
  });
  // パン焼きがま、樽、干し草
  const o = new Bag();
  o.add('stone', box(1.9, 2.2, 1.6), '#cbbda9', [32.2, 2.1, 23.6]); o.add('stone', sph(0.9, 14, 10), '#c96a44', [32.2, 3.25, 23.6], [0, 0, 0], [1, 1, 0.9]); o.add('glow', box(0.5, 0.42, 0.1), '#ff8a20', [32.35, 3.45, 24.42], [0, 0.25, 0], undefined, 2.2); o.add('stone', cy(0.18, 0.22, 0.9, 8), '#8a7a6c', [32.2, 4.3, 23.2]);
  person(o, 32.6, GROUND + 2.2, 25, { coat: '#f4ece0', hat: '#f4ece0', turn: 0 }); o.add('stone', box(1.3, 2.2, 1.2), '#cbbda9', [32.6, 2.1, 25]);
  for (const [x, z] of [[17.3, 22.6], [17.4, 23.5], [31.6, 27], [31.7, 28], [31.6, 27.5]]) { const y = z === 27.5 ? 4 : 3.2; o.add('wood', cy(0.36, 0.36, 0.8, 10), '#b0763e', [x, y, z], [0, 0, 0], [1, 1, 1]); for (const d of [-0.25, 0.25]) o.add('iron', tor(0.37, 0.025, 6, 16), '#55504a', [x, y + d, z], [Math.PI / 2, 0, 0]); o.add('stone', box(0.8, y - 1.4, 0.8), '#bfb19d', [x, (y - 0.4 + 1) / 2, z]); }
  // 手前の地面の天幕と馬上槍の騎士
  for (const [x, z, c] of [[18.5, 39, '#d8402a'], [30.8, 39.5, '#1f5ab0'], [33.5, 35.5, '#2f8a4a'], [29, 37.5, '#d89a1a']]) {
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12; o.add('cloths', new THREE.CylinderGeometry(0.02, 1.35, 1, 1, 1, true, a, TAU / 12), k & 1 ? '#f6ecd8' : c, [x, GROUND + 1.65, z]); o.add('cloths', new THREE.CylinderGeometry(1.12, 1.12, 1.15, 1, 1, true, a, TAU / 12), k & 1 ? '#f6ecd8' : c, [x, GROUND + 0.57, z]); }
    o.add('gold', sph(0.11), '#ffd25a', [x, GROUND + 2.25, z]); fl.push([x, GROUND + 2.9, z, 0.7, 0.35, c]); o.add('wood', cy(0.025, 0.025, 0.7, 5), '#7a5030', [x, GROUND + 2.55, z]);
  }
  for (const [x, z, t, coat, cl] of [[27, 39, Math.PI, '#e8e0d4', '#c0282a'], [22.5, 39, 0, '#6a4428', '#1f4f9e']]) {
    horse(o, x, GROUND, z, t, coat, cl); person(o, x, GROUND + 0.7, z, { kind: 'helm', coat: '#b8c0cc', hat: cl, turn: t + Math.PI / 2, s: 0.9 });
    const d = Math.cos(t); o.add('wood', cy(0.02, 0.05, 1.9, 6), cl, [x + d * 0.75, GROUND + 1.35, z + 0.3], [0, 0, -d * 1.42]);
  }
  for (let i = 0; i < 26; i++) person(o, 19 + r() * 13, GROUND, 41.5 + r() * 2.5, { coat: ['#c0392b', '#2d5a9e', '#4a8a3a', '#d89a1a', '#7a3a6a'][i % 5], hat: ['#f4ead8', '#5a3418', '#1f6ab0'][i % 3], turn: 3 + r() * 0.6, kind: i % 4 ? 'cap' : 'hennin' });
  o.into(still);
  // 旗ざおと三角旗のひも
  const p = new Bag();
  for (const [x, z, c] of [[18.3, 21.9, '#d8402a'], [22.6, 21.9, '#1f6ab0'], [31.4, 21.9, '#2f8a4a'], [31.4, 33.2, '#d89a1a'], [17.4, 28.8 - 6, '#d8402a']]) { p.add('wood', cy(0.045, 0.06, 4.2, 6), '#7a5030', [x, 5.9, z]); p.add('gold', sph(0.1), '#ffd25a', [x, 8.1, z]); fl.push([x, 7.95, z, 1.25, 0.75, c]); }
  for (const [x0, z0, x1, z1] of [[18.3, 21.9, 22.6, 21.9], [22.6, 21.9, 31.4, 21.9]]) for (let i = 1; i < 16; i++) { const k = i / 16, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, y = 7.2 - Math.sin(k * Math.PI) * 0.7; p.add('cloths', cone(0.14, 0.3, 3), ['#d8402a', '#f4c430', '#1f6ab0', '#f6ecd8'][i % 4], [x, y - 0.16, z], [Math.PI, 0, 0], [1, 1, 0.2]); p.add('iron', box((x1 - x0) / 16 + 0.05, 0.015, 0.015), '#4a3a2a', [x, y, z], [0, 0, Math.cos(k * Math.PI) * -0.3]); }
  p.into(still); group.add(flags(fl, clock), ...flames([[32.35, 3.3, 24.5, 0.6]], anim));
  glowAt(group, [32.35, 3.45, 24.7], 1.4);
  anim.push((t) => { for (let i = 0; i < 3; i++) { players[i].position.y = 3.02 + Math.abs(Math.sin(t * 5.6 + i * 1.3)) * 0.1; players[i].rotation.z = Math.sin(t * 2.8 + i) * 0.09; } });
}

// 中庭の石畳の上: 紋章の円、わら、紙吹雪
function decals(group) {
  const flat = (t, w, d, x, z, y = 4.014, turn = 0) => { const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.8 }); const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m)); o.receiveShadow = true; o.position.set(x, y, z); o.rotation.y = turn; group.add(o); };
  const crest = pic('crest', 512, (g, s) => {
    const c = s / 2; g.clearRect(0, 0, s, s); g.save(); g.beginPath(); g.arc(c, c, 236, 0, TAU); g.clip();
    for (let k = 0; k < 8; k++) { g.fillStyle = k & 1 ? '#1f5296' : '#a8262f'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, 236, k * TAU / 8, (k + 1) * TAU / 8); g.fill(); } g.restore();
    for (const [rad, w, col] of [[236, 20, '#e8c060'], [206, 6, '#f6ecd8'], [120, 14, '#e8c060']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(c, c, rad, 0, TAU); g.stroke(); }
    g.fillStyle = '#f6ecd8'; g.beginPath(); g.arc(c, c, 112, 0, TAU); g.fill(); g.fillStyle = '#d89a1a'; g.beginPath(); g.moveTo(c - 80, c + 45); for (const [x, y] of [[-88, -50], [-42, -8], [0, -70], [42, -8], [88, -50], [80, 45]]) g.lineTo(c + x, c + y); g.fill(); g.fillRect(c - 80, c + 56, 160, 18);
  });
  flat(crest, 3.6, 3.6, 22.4, 29.2); flat(crest, 2.2, 2.2, 28.4, 31.6);
  const straw = pic('straw', 256, (g, s, r) => { g.clearRect(0, 0, s, s); g.lineWidth = 3; for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s * 0.42, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, b = r() * TAU; g.strokeStyle = `rgba(${230 + r() * 25},${180 + r() * 50},${60 + r() * 60},.9)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * 20, y + Math.sin(b) * 20); g.stroke(); } });
  for (const [x, z, w, t] of [[19, 23, 2.6, 0.4], [30, 23, 2.4, 2], [19.4, 32, 2.2, 1], [30.2, 32.2, 2, 3], [25.6, 27.6, 1.8, 4]]) flat(straw, w, w, x, z, 4.02, t);
  const conf = pic('confetti', 512, (g, s, r) => { g.clearRect(0, 0, s, s); for (let i = 0; i < 130; i++) { g.save(); g.translate(r() * s, r() * s); g.rotate(r() * 3); g.fillStyle = ['#e2342c', '#2a7ad0', '#f4c430', '#3aa05a', '#ffffff'][i % 5]; g.fillRect(-3, -1.5, 7, 4); g.restore(); } });
  flat(conf, 12, 10, 24.5, 27.5, 4.025);
  const royal = pic('royal', 512, (g, s) => {
    const c = s / 2; g.clearRect(0, 0, s, s); g.strokeStyle = '#f0c050';
    for (const [rad, w] of [[246, 12], [222, 4], [170, 5]]) { g.lineWidth = w; g.beginPath(); g.arc(c, c, rad, 0, TAU); g.stroke(); }
    g.fillStyle = '#f0c050'; for (let k = 0; k < 24; k++) { g.save(); g.translate(c, c); g.rotate(k * TAU / 24); g.beginPath(); g.moveTo(-9, -172); g.lineTo(0, k & 1 ? -200 : -220); g.lineTo(9, -172); g.fill(); g.restore(); }
  });
  const goal = [39.5, 5.5]; flat(royal, 4.6, 4.6, goal[0], goal[1], 7.012);
  const run = pic('runner', 256, (g, s) => { g.fillStyle = '#1c2a6a'; g.fillRect(0, 0, s, s); g.fillStyle = '#f0c050'; for (const x of [6, s - 26]) g.fillRect(x, 0, 20, s); for (let k = 0; k < 4; k++) { const y = k * s / 4 + s / 8; g.beginPath(); g.moveTo(s / 2, y - 24); g.lineTo(s / 2 + 34, y); g.lineTo(s / 2, y + 24); g.lineTo(s / 2 - 34, y); g.fill(); } });
  flat(run, 1.3, 2.2, 38.5, 8.9, 7.015);
  flat(crest, 3.4, 3.4, 14, 10, 12.012, 0.4);
  const long = run.clone(); long.wrapT = THREE.RepeatWrapping; long.repeat.set(1, 3); long.needsUpdate = true;
  flat(long, 1.5, 8.4, 19, 15, 10.012, Math.PI / 2);
}

// 投石機。腕は「的」の向きへ振り上がる
function catapult(group, anim, world, cat) {
  const dx = cat.tx - cat.x, dz = cat.tz - cat.z, d = Math.hypot(dx, dz), L = 2.4, A0 = -0.6;
  const root = new THREE.Group(); root.position.set(cat.x + dx / d * Math.cos(A0) * L, cat.h + 0.1 - Math.sin(A0) * L, cat.z + dz / d * Math.cos(A0) * L); root.rotation.y = Math.atan2(dz, -dx); group.add(root);
  // root の +x は的と反対の向き
  const py = root.position.y - cat.h, b = new Bag();
  for (const e of [-1.05, 1.05]) {
    for (const s of [-1, 1]) b.add('wood', box(0.2, py * 1.2, 0.2), '#a8703c', [s * 0.45, -py / 2, e], [0, 0, s * 0.55]);
    b.add('wood', box(2.6, 0.22, 0.3), '#8a5a30', [0, -py + 0.12, e]);
    for (const x of [-1.1, 1.1]) { b.add('wood', cy(0.34, 0.34, 0.16, 14), '#6e4626', [x, -py + 0.3, e * 1.2], [Math.PI / 2, 0, 0]); b.add('iron', tor(0.34, 0.04, 6, 18), '#4a4640', [x, -py + 0.3, e * 1.2]); }
    b.add('gold', sph(0.14), '#ffd25a', [0, 0, e * 1.12]);
  }
  b.add('iron', cy(0.09, 0.09, 2.4, 10), '#5a5650', [0, 0, 0], [Math.PI / 2, 0, 0]);
  root.add(b.build(new THREE.Group()));
  const arm = new THREE.Group(), a = new Bag();
  a.add('wood', box(L + 0.3, 0.2, 0.26), '#c08448', [L / 2 - 0.1, -0.05, 0]); a.add('wood', box(1.2, 0.26, 0.3), '#9a6434', [-0.55, 0, 0]);
  a.add('stone', box(0.85, 0.85, 0.85), '#9a9088', [-1.25, -0.3, 0]); a.add('iron', box(0.9, 0.1, 0.9), '#3a3630', [-1.25, 0.14, 0]);
  a.add('wood', cy(0.55, 0.4, 0.18, 16), '#8a5a30', [L, -0.2, 0]); a.add('gold', tor(0.55, 0.05, 6, 28), '#ffd25a', [L, -0.11, 0], [Math.PI / 2, 0, 0]);
  for (const x of [0.6, 1.4]) a.add('cloths', box(0.14, 0.24, 0.3), '#c0282a', [x, -0.05, 0]);
  arm.add(...a.build(new THREE.Group()).children.slice()); root.add(arm);
  // 乗る場所の目印
  const ring = fx(new THREE.Mesh(tor(0.95, 0.06, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, 0.4) }))); ring.position.set(cat.x, cat.h + 0.05, cat.z); group.add(ring);
  const crew = new Bag(); person(crew, cat.x - 2.3, cat.h, cat.z - 1.6, { kind: 'helm', coat: '#7a1f3a', hat: '#f4c430', turn: 1.2 }); person(crew, cat.x + 0.6, cat.h, cat.z - 2, { coat: '#3a6a4a', turn: -0.4 }); group.add(crew.build(new THREE.Group()));
  let th = A0;
  anim.push((t, w) => {
    const c = w.cat || { st: 'idle', t: 0, done: -9 };
    const to = c.st === 'load' ? A0 - 0.1 : c.st === 'fly' ? 1.95 : w.t - c.done < 1.2 ? 1.95 : A0;
    th += (to - th) * (to > th ? 0.22 : 0.05); arm.rotation.z = th;
    ring.visible = c.st === 'idle'; ring.scale.setScalar(1 + 0.08 * Math.sin(t * 4));
  });
}

function keep(group, anim, clock, lv) {
  const b = new Bag(), lit = [], fl = [];
  // 塔の胴
  tower(b, 11.6, 7.4, GROUND, 13, 0.8, '#3f5f9e', '#c0282a'); tower(b, 16.8, 7.2, GROUND, 13.6, 0.75, '#3f5f9e');
  b.add('stone', cy(1.35, 1.6, 8.4, 18), '#d9cdbc', [12.3, 5.2, 12.3]); b.add('roof', cone(1.6, 1.3, 18), '#3f5f9e', [12.3, 10.05, 12.3]); b.add('gold', sph(0.13), '#ffd25a', [12.3, 10.75, 12.3]);
  for (let i = 0; i < 9; i++) { const a = 0.2 + i * 0.7; pane(b, [0.09, 0.4, 0.18], [12.3 + Math.cos(a) * 1.53, 3 + i * 0.75, 12.3 + Math.sin(a) * 1.53], -a); }
  // 城壁の上のたいまつと、垂れ幕
  for (const [x, y, z] of [[11.3, 12, 7.3], [16.7, 12, 7.3], [11.3, 12, 12.6], [14.4, 10, 13.2], [19, 10, 13.2], [23.6, 10, 13.2]]) { b.add('iron', cy(0.04, 0.04, 0.9, 6), '#333333', [x, y + 0.45, z]); b.add('iron', cy(0.12, 0.06, 0.14, 8), '#333333', [x, y + 0.95, z]); lit.push([x, y + 1, z]); glowAt(group, [x, y + 1.2, z], 1.2); }
  for (const x of [15.2, 18.2, 21.2]) { b.add('cloths', box(1, 2.6, 0.05), '#a4232f', [x, 8, 17.06]); b.add('gold', tor(0.27, 0.06, 6, 20), '#ffd25a', [x, 8.3, 17.1]); b.add('cloths', cone(0.5, 0.45, 3), '#a4232f', [x, 6.48, 17.06], [Math.PI, 0, 0], [1, 1, 0.12]); }
  for (const [x, z] of [[14.2, 13.2], [23.8, 13.2]]) { b.add('wood', cy(0.04, 0.05, 2.6, 6), '#7a5030', [x, 11.3, z]); fl.push([x, 12.5, z, 1.3, 0.7, '#f4c430']); }
  person(b, 22.8, 10, 13.5, { kind: 'helm', coat: '#1f4f8e', hat: '#c0282a', turn: 0.4 });
  // 外の城壁と隅の塔
  curtainWall(b, 1, 1, 33, 0.4, GROUND, 6); curtainWall(b, 1, 1, 0.4, 17, GROUND, 4.4); curtainWall(b, 44.5, 0.4, 56, 0.4, GROUND, 6);
  tower(b, 1, 1, GROUND, 8.5, 1.5, '#a4382f', '#1f4f8e'); tower(b, 13, 0.7, GROUND, 7.6, 1.1, '#a4382f'); tower(b, 24, 0.5, GROUND, 9.4, 1.4, '#3f5f9e', '#a4232f'); tower(b, 0.4, 17, GROUND, 5.6, 1, '#3f5f9e'); tower(b, 56, 0.6, GROUND, 8, 1.4, '#a4382f'); tower(b, 56, 20, GROUND, 5, 1.2, '#3f5f9e'); tower(b, 47, 40, GROUND, 2.4, 1.2, null);
  // 城下の家
  const r = rng(91);
  for (let i = 0; i < 30; i++) { const x = 17 + r() * 8 - (i % 2) * 14, z = 3 + r() * 6; if (x > 8 && x < 19 && z > 4) continue; if (x > 33) continue; house(b, r, x, GROUND, z, (r() - 0.5) * 1.2, 1); }
  for (let i = 0; i < 26; i++) { const x = 45 + r() * 14, z = 4 + r() * 40, t = 1.57 + (r() - 0.5); if (!inMoat(x, z)) house(b, r, x, GROUND, z, t, 1.1); }
  for (let i = 0; i < 12; i++) house(b, r, -20 + r() * 18, GROUND, -6 + r() * 20, (r() - 0.5) * 2, 1.2);
  for (let i = 0; i < 90; i++) { const x = i < 45 ? 45 + r() * 16 : -24 + r() * 80, z = i < 45 ? r() * 50 : i < 70 ? -3 - r() * 22 : 46 + r() * 14; if (inMoat(x, z)) continue; tree(b, r, x, GROUND, z, 1 + r() * 0.7, i & 1); }
  // 塔の先の長い旗
  for (const [x, y, z, c] of [[11.6, 15, 7.4, '#e8362a'], [16.8, 15.4, 7.2, '#f4c430'], [24, 12.7, 0.5, '#e8362a'], [1, 12.2, 1, '#f4c430'], [12.3, 10.7, 12.3, '#f6ecd8'], [7.8, 13.6, 15.6, '#f6ecd8'], [24.6, 13.2, 23.4, '#1f5ab0']]) { b.add('wood', cy(0.04, 0.05, 1.3, 6), '#7a5030', [x, y + 0.6, z]); b.add('gold', sph(0.1), '#ffd25a', [x, y + 1.28, z]); fl.push([x, y + 1.2, z, 3.4, 0.8, c]); }
  b.add('wood', cy(0.07, 0.09, 12, 6), '#7a5030', [7.8, 7, 15.6]); b.add('wood', cy(0.07, 0.09, 8, 6), '#7a5030', [24.6, 8, 23.4]);
  b.into(still); group.add(flags(fl, clock), ...flames(lit, anim)); pigeons(group, anim);
  // 外の城壁を往復する見張り
  const walk = [[3.5, 0.93, 10.5, 0.74, 6], [15.5, 0.7, 22.5, 0.56, 6], [0.93, 3.5, 0.49, 15, 4.4]].map(([x0, z0, x1, z1, y], i) => {
    const q = new Bag(); person(q, 0, 0, 0, { kind: 'helm', coat: ['#c0282a', '#1f5ab0', '#c0282a'][i], hat: '#f4c430', turn: 0, s: 1.7 });
    q.add('wood', cy(0.03, 0.03, 2.2, 5), '#8a5a30', [0.45, 1.2, 0]); q.add('iron', cone(0.11, 0.36, 6), '#e8f0f8', [0.45, 2.45, 0]);
    const o = q.build(); group.add(o); return { o, x0, z0, x1, z1, y, i };
  });
  anim.push((t) => {
    for (const g of walk) {
      const k = (t * 0.11 + g.i * 0.37) % 2, u = k < 1 ? k : 2 - k, d = k < 1 ? 1 : -1;
      g.o.position.set(g.x0 + (g.x1 - g.x0) * u, g.y + 0.1 + Math.abs(Math.sin(t * 6 + g.i)) * 0.09, g.z0 + (g.z1 - g.z0) * u); g.o.rotation.y = Math.atan2((g.x1 - g.x0) * d, (g.z1 - g.z0) * d);
    }
  });
}

// 玉が近づくと飛び立つ鳩
function pigeons(group, anim) {
  const FLOCK = [[12.6, 12.02, 11.6], [15.2, 10.06, 16.4]], M = 9, r = rng(31), o = new THREE.Object3D(), wing = new THREE.Object3D();
  o.add(wing);
  const birds = FLOCK.flatMap((at) => Array.from({ length: M }, () => ({ at, x: (r() - 0.5) * 1.6, z: (r() - 0.5) * 1.6, a: r() * TAU, v: 0.8 + r() * 0.6, ph: r() * TAU })));
  const mat = new THREE.MeshStandardMaterial({ color: '#eef0f8', emissive: '#404458', roughness: 0.8 });
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 7, 5).scale(0.8, 0.8, 1.5), mat, birds.length);
  const wings = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 0.46, 3).rotateZ(-Math.PI / 2).translate(0.23, 0, 0).scale(1, 0.15, 1), mat, birds.length * 2);
  body.frustumCulled = wings.frustumCulled = false; group.add(body, wings);
  const gone = [-1, -1];
  anim.push((t, w) => {
    FLOCK.forEach((at, n) => {
      const d = Math.hypot(w.ball.x - at[0], w.ball.z - at[2]) + Math.abs(w.ball.y - at[1]);
      if (gone[n] < 0 && d < 5) gone[n] = t; else if (d > 13 || t < gone[n]) gone[n] = -1;
    });
    birds.forEach((q, i) => {
      const n = i < M ? 0 : 1, e = gone[n] < 0 ? 0 : t - gone[n], rise = e * q.v;
      o.position.set(q.at[0] + q.x + Math.cos(q.a) * rise, q.at[1] + 0.12 + rise * 1.1, q.at[2] + q.z + Math.sin(q.a) * rise);
      o.rotation.set(e ? -0.4 : Math.max(0, Math.sin(t * 3 + q.ph)) * 0.6, e ? Math.PI / 2 - q.a : q.a, 0); o.scale.setScalar(e < 4 ? 1.25 : 0); o.updateMatrix(); body.setMatrixAt(i, o.matrix);
      for (let s = 0; s < 2; s++) {
        wing.rotation.set(0, s ? Math.PI : 0, e ? Math.sin(t * 17 + q.ph) * 0.9 : -0.1); wing.scale.setScalar(e ? 1.3 : 0.45); wing.updateMatrix();
        wings.setMatrixAt(i * 2 + s, wing.matrix.premultiply(o.matrix));
      }
    });
    body.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  });
}

// 姫の塔。窓から手を振る
function princess(group, anim, clock) {
  const b = new Bag(), x = 9.6, z = 19.2, a = 0.78, ex = Math.cos(a), ez = Math.sin(a), R = [0, -a, 0], at = (out, y, side = 0) => [x + ex * out - ez * side, y, z + ez * out + ex * side];
  tower(b, x, z, GROUND, 8.2, 1.25, '#c0508a');
  b.add('glow', box(0.1, 1.2, 0.85), '#ffdc90', at(1.3, 6.7), R, undefined, 1.25); b.add('stone', tor(0.45, 0.1, 6, 16, Math.PI), '#f0e4d0', at(1.36, 7.3), [0, -a + Math.PI / 2, 0]); b.add('stone', box(0.45, 0.14, 1.25), '#f0e4d0', at(1.45, 6.08), R);
  for (let i = 0; i < 5; i++) b.add('plain', sph(0.1, 6, 4), ['#e83a6a', '#ff9ac0'][i & 1], at(1.62, 6.2, -0.45 + i * 0.22));
  person(b, ...at(1.42, 6.0, -0.08), { coat: '#e86a9a', hat: '#8a4ad0', kind: 'hennin', turn: Math.PI / 2 - a, s: 0.95 });
  b.into(still);
  const h = new Bag(); h.add('cloths', cy(0.035, 0.05, 0.42, 6), '#e86a9a', [0, 0.2, 0]); h.add('plain', sph(0.07), '#f2c9a0', [0, 0.45, 0]); h.add('cloths', box(0.18, 0.2, 0.02), '#ffffff', [0.08, 0.5, 0]);
  const hand = h.build(); hand.position.set(...at(1.62, 6.42, 0.18)); hand.rotation.order = 'YXZ'; hand.rotation.y = Math.PI / 2 - a; group.add(hand);
  glowAt(group, at(1.6, 6.7), 1.6, '#ffc870');
  anim.push((t, w) => { const near = Math.hypot(w.ball.x - 15, w.ball.z - 26) < 12; hand.rotation.z = -0.5 + Math.sin(t * (near ? 9 : 2.5)) * (near ? 0.55 : 0.15); });
}

// 眠る竜の山。寝息が白い輪になる
function dragon(group, anim) {
  const b = new Bag(), x = -8, z = -7, r = rng(44);
  for (const [dx, dz, rad, h] of [[0, 0, 8, 9], [-9, 5, 7, 6.5], [9, -5, 7, 7], [-15, 12, 6, 4.5], [17, -9, 8, 5]]) {
    const g = new THREE.ConeGeometry(rad, h, 11, 4); const A = g.attributes.position; for (let i = 0; i < A.count; i++) { const y = A.getY(i); if (y < h / 2 - 0.1) A.setXYZ(i, A.getX(i) + Math.sin(i * 7.1) * 0.5, y + Math.sin(i * 3.3) * 0.25, A.getZ(i) + Math.cos(i * 5.7) * 0.5); }
    g.computeVertexNormals(); b.add('plain', g, '#6c7488', [x + dx, GROUND + h / 2, z + dz]); b.add('snow', new THREE.ConeGeometry(rad * 0.34, h * 0.34, 11), '#e8ecf4', [x + dx, GROUND + h * 0.845, z + dz]);
  }
  for (let i = 0; i < 60; i++) { const a = r() * TAU, d = 6 + r() * 5; tree(b, r, x + Math.cos(a) * d, GROUND, z + Math.sin(a) * d, 0.9 + r() * 0.5, 1); }
  // 中腹に丸くなった竜
  const c = [x + 2.8, GROUND + 4.6, z + 8.4];
  b.add('stone', cy(2.4, 3, 0.9, 12), '#8a8494', [c[0], c[1] - 1, c[2]]);
  for (let i = 0; i < 22; i++) { const a = 0.9 + i * 0.25, d = 1.55, rad = 0.62 - Math.abs(i - 8) * 0.028; b.add('plain', sph(rad, 10, 8), i & 1 ? '#3f9a5a' : '#4aaa66', [c[0] + Math.cos(a) * d, c[1] - 0.2 + rad * 0.25, c[2] + Math.sin(a) * d]); if (i % 2 === 0) b.add('plain', cone(0.14, 0.4, 5), '#f0b040', [c[0] + Math.cos(a) * d, c[1] + rad * 1.15, c[2] + Math.sin(a) * d]); }
  const hx = c[0] + 1.35, hz = c[2] + 1.25;
  b.add('plain', sph(0.62), '#4aaa66', [hx, c[1], hz], [0, -0.78, 0], [1.35, 0.85, 1]); b.add('plain', sph(0.4), '#58b874', [hx + 0.55, c[1] - 0.14, hz + 0.55], [0, -0.78, 0], [1.3, 0.75, 1]);
  for (const s of [-1, 1]) { b.add('plain', cone(0.13, 0.6, 6), '#f4e0b0', [hx - 0.35 + s * 0.28, c[1] + 0.55, hz - 0.35 - s * 0.28], [0.4, 0, 0.4]); b.add('plain', box(0.32, 0.05, 0.06), '#173a24', [hx + 0.42 + s * 0.26, c[1] + 0.3, hz + 0.42 - s * 0.26], [0, 0.78, 0]); b.add('glow', sph(0.06), '#ff8a30', [hx + 0.9 + s * 0.12, c[1] - 0.04, hz + 0.9 - s * 0.12], [0, 0, 0], undefined, 2); }
  b.add('cloths', cone(1.1, 1.3, 3), '#c8563a', [c[0] - 0.5, c[1] + 1, c[2] - 0.2], [0.2, 0.8, -0.5], [1, 1, 0.12]);
  b.into(still);
  const m = new THREE.MeshBasicMaterial({ color: '#f4f8ff', transparent: true, opacity: 0.8, depthWrite: false });
  const zs = [0, 1, 2].map(() => { const g = new THREE.Group(); for (const [w, y, rz] of [[0.6, 0.3, 0], [0.75, 0, 0.78], [0.6, -0.3, 0]]) { const e = fx(new THREE.Mesh(box(w, 0.11, 0.08), m)); e.position.y = y; e.rotation.z = rz; g.add(e); } g.rotation.y = 0.78; group.add(g); return g; });
  anim.push((t) => { for (let i = 0; i < 3; i++) { const k = (t * 0.22 + i / 3) % 1; zs[i].position.set(hx + 0.6 + k * 1.5, c[1] + 1 + k * 3.4, hz + 0.6 - k * 0.6); zs[i].scale.setScalar(0.4 + k * 1.1); zs[i].visible = k < 0.9; } });
}

// 井戸の荷揚げ(滑車と綱)
function hoistFrame(group, anim, world) {
  const b = new Bag();
  for (const x of [23.75, 26.25]) { b.add('wood', box(0.2, 7.2, 0.2), '#8a5a30', [x, 8.9, 13.85]); }
  b.add('wood', box(2.9, 0.24, 0.24), '#a8703c', [25, 12.5, 13.85]); b.add('wood', box(0.2, 0.2, 1.4), '#a8703c', [25, 12.5, 14.5]);
  b.add('stone', box(2.6, 5, 2.2), '#cbbda9', [25, 2.2, 13.8]);
  b.into(still);
  const w = new Bag(); w.add('iron', tor(0.42, 0.07, 8, 22), '#8a8078', [0, 0, 0]); for (let i = 0; i < 3; i++) w.add('wood', box(0.8, 0.07, 0.07), '#7a5030', [0, 0, 0], [0, 0, i * Math.PI / 3]);
  const wheel = w.build(); wheel.position.set(25, 12.15, 15); wheel.rotation.y = Math.PI / 2; group.add(wheel);
  const tray = world.movers.find((m) => m.skin === 'hoist');
  anim.push(() => { wheel.rotation.x = 0; wheel.rotation.z = (tray?.s || 0) * 12; });
}

function kitchen(group, anim, clock) {
  const b = new Bag(), lit = [], r = rng(63);
  // かまど(西の外側)
  b.add('stone', box(1.6, 5.4, 3.6), '#c08c6a', [21.8, 3.7, 19.6]); b.add('stone', box(1.1, 0.5, 3.8), '#9a6a4c', [22.3, 7.9, 19.6]); b.add('stone', box(0.9, 2.2, 1.4), '#b07c5c', [21.6, 9.2, 19.6]);
  b.add('stone', box(0.6, 1.5, 0.5), '#a87454', [22.5, 6.7, 18.1]); b.add('stone', box(0.6, 1.5, 0.5), '#a87454', [22.5, 6.7, 21.1]); b.add('glow', box(0.05, 1.3, 2.4), '#5a1806', [22.62, 6.6, 19.6], undefined, undefined, 1);
  for (const [dz, s] of [[-0.55, 1.6], [0, 2.3], [0.55, 1.5], [0.25, 1.2]]) lit.push([22.75, 6.02, 19.6 + dz, s]);
  b.add('iron', sph(0.45, 12, 10), '#33302c', [22.85, 6.75, 19.6], [0, 0, 0], [1, 0.85, 1]); glowAt(group, [23, 6.6, 19.6], 3.2);
  // 吊るしたソーセージ、玉ねぎ、鍋
  for (let i = 0; i < 9; i++) { const z = 17.9 + i * 0.4; b.add('plain', new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), '#a8402c', [22.75, 7.45, z], [0.2 * (r() - 0.5), 0, 0]); }
  for (let i = 0; i < 6; i++) b.add('iron', cy(0.22, 0.17, 0.16, 12), '#c87840', [23.0, 8.3, 18 + i * 0.66], [0, 0, 1.4]);
  // 奥の棚とパン
  b.add('wood', box(3.4, 0.12, 0.6), '#a8703c', [27.4, 6.9, 15.55]); b.add('wood', box(3.4, 0.12, 0.6), '#a8703c', [27.4, 7.7, 15.45]);
  b.add('stone', box(3.6, 6.4, 0.5), '#e0c8a8', [27.4, 4.6, 15.05]);
  for (let i = 0; i < 8; i++) { b.add('plain', sph(0.2, 10, 7), '#d89a48', [25.9 + i * 0.43, 7.08, 15.55], [0, 0.4, 0], [1, 0.65, 0.8]); b.add(i & 1 ? 'gold' : 'plain', cy(0.12, 0.15, 0.3, 10), i & 1 ? '#e8c060' : '#c05a3a', [25.95 + i * 0.42, 7.92, 15.45]); }
  person(b, 28.4, 6, 16.45, { coat: '#f4ece0', hat: '#ffffff', turn: -0.2, s: 1.05 });
  for (const [x, z] of [[22.6, 22.6], [23.6, 22.75]]) { b.add('cloths', sph(0.42), '#e8dcbc', [x, 4.45, z], [0, 0, 0], [1, 1.15, 1]); b.add('cloths', cy(0.1, 0.18, 0.2, 8), '#e8dcbc', [x, 4.95, z]); }
  b.into(still); group.add(...flames(lit, anim));
  // 湯気
  const m = halo('#fff6ea').clone(); m.blending = THREE.NormalBlending; m.opacity = 0.3;
  const puffs = Array.from({ length: 7 }, () => { const o = fx(new THREE.Sprite(m)); group.add(o); return o; });
  anim.push((t) => { for (let i = 0; i < 7; i++) { const k = (t * 0.3 + i / 7) % 1; puffs[i].position.set(22.9 + Math.sin(t + i) * 0.2, 7.1 + k * 2.2, 19.6 + Math.sin(i * 2.3) * 0.4); puffs[i].scale.setScalar(0.4 + k * 1.3); } });
}

// 樽から顔を出すねずみ
function mouse(group, anim) {
  const b = new Bag(), x = 23.2, z = 19;
  b.add('wood', cy(0.55, 0.55, 1.2, 14), '#b0763e', [x, 6.1, z]); for (const d of [-0.38, 0.38]) b.add('iron', tor(0.57, 0.035, 6, 20), '#55504a', [x, 6.1 + d, z], [Math.PI / 2, 0, 0]);
  b.add('stone', box(1.4, 4.6, 1.2), '#c8baa6', [x, 3.2, z]); b.add('plain', sph(0.16), '#ffd23d', [x + 0.75, 5.66, z + 0.25], [0, 0, 0], [1.4, 0.7, 1]);
  b.into(still);
  const m = new Bag(); m.add('plain', sph(0.24), '#c8c0c4', [0, 0, 0], [0, 0, 0], [1, 1.1, 1]); for (const s of [-1, 1]) { m.add('plain', cy(0.14, 0.14, 0.04, 12), '#f0a8b0', [s * 0.19, 0.25, -0.02], [1.57, 0, 0]); m.add('plain', sph(0.035), '#1a1010', [s * 0.09, 0.07, 0.22]); m.add('plain', box(0.3, 0.01, 0.01), '#f4f0e8', [s * 0.18, -0.05, 0.22], [0, 0, s * 0.2]); } m.add('plain', sph(0.05), '#e86a7a', [0, -0.02, 0.26]);
  const o = m.build(); o.position.set(x, 6.2, z); o.rotation.y = 0.78; group.add(o);
  let up = 0;
  anim.push((t, w) => { const near = Math.hypot(w.ball.x - x, w.ball.z - z - 3) < 6, peek = near || (t % 7) < 2.2; up += ((peek ? 1 : 0) - up) * 0.1; o.position.y = 6.25 + up * 0.72; o.rotation.y = 0.78 + Math.sin(t * 3.1) * 0.35 * up; });
}

function hall(group, anim, clock) {
  const b = new Bag(), lit = [], fl = [];
  // 奥の壁と尖塔窓、暖かい垂れ幕
  b.add('stone', box(6.4, 8.6, 0.6), '#b8a898', [32.6, 5.3, 15.5]);
  for (let i = 0; i < 3; i++) {
    const x = 30.9 + i * 1.9; b.add('cloths', box(0.9, 2.3, 0.05), ['#a4232f', '#1f4f8e', '#2f7a4a'][i], [x, 7.9, 15.83]); b.add('gold', box(1.1, 0.09, 0.09), '#ffd25a', [x, 9.1, 15.86]); b.add('gold', new THREE.OctahedronGeometry(0.28), '#ffd25a', [x, 8.1, 15.87], [0, 0, 0], [1, 1.3, 0.2]);
    b.add('cloths', cone(0.45, 0.45, 3), ['#a4232f', '#1f4f8e', '#2f7a4a'][i], [x, 6.55, 15.83], [Math.PI, 0, 0], [1, 1, 0.12]);
  }
  for (const x of [29.95, 33.75]) { b.add('iron', box(0.1, 0.1, 0.4), '#333333', [x, 7.3, 15.95]); b.add('iron', cy(0.13, 0.05, 0.22, 8), '#333333', [x, 7.4, 16.15]); lit.push([x, 7.52, 16.15, 1.2]); glowAt(group, [x, 7.7, 16.2], 1.9); }
  // 大広間の柱(奥の列)と手前の低い燭台
  for (const [x, z] of [[41.5, 16.3], [29.4, 15.9], [35.8, 15.7]]) { b.add('stone', cy(0.32, 0.4, 8, 10), '#d8c8b4', [x, 5, z]); b.add('stone', box(0.9, 0.3, 0.9), '#e8dcc8', [x, 9.1, z]); }
  for (let x = 30; x <= 41; x += 5.5) { b.add('iron', cy(0.05, 0.12, 1.1, 8), '#4a3a20', [x, 5.5, 22.6]); b.add('stone', box(0.6, 3.9, 0.6), '#b8a898', [x, 3, 22.6]); lit.push([x, 6.1, 22.6, 0.9]); glowAt(group, [x, 6.25, 22.6], 1.2); }
  // 東の長卓と宴の人
  b.add('stone', box(2, 4.6, 6), '#c8baa6', [43, 3.2, 19]); b.add('cloths', box(1.1, 0.12, 5.4), '#f4ecd8', [42.7, 6.1, 19]); b.add('cloths', box(0.05, 0.6, 5.4), '#a4232f', [42.13, 5.8, 19]);
  for (let i = 0; i < 6; i++) { const z = 16.6 + i * 0.95; person(b, 43.55, 5.5, z, { coat: ['#c0392b', '#2d5a9e', '#4a8a3a', '#d89a1a', '#7a3a6a', '#2a7a7a'][i], hat: '#f4ead8', turn: -1.57, kind: i % 3 === 1 ? 'hennin' : 'cap' }); b.add('gold', cy(0.09, 0.05, 0.18, 8), '#ffd25a', [42.5, 6.26, z + 0.3]); b.add('plain', sph(0.17, 10, 7), ['#c9702a', '#e0362a', '#e8b040'][i % 3], [42.8, 6.27, z - 0.1], [0, 0, 0], [1.2, 0.7, 1]); }
  b.into(still); group.add(...flames(lit, anim));
}

function throne(group, anim, clock, G, world) {
  const b = new Bag(), lit = [], fl = [], cx = G.x + G.w / 2;
  // 奥の壁と色ガラスの窓
  b.add('stone', box(10, 10.4, 0.7), '#c0b0b8', [39, 6.2, 1.3]);
  const glassC = ['#ff3a50', '#3a78ff', '#ffc030', '#30d890', '#b050ff'];
  for (const [wx, h] of [[36.6, 2.4], [39.5, 3.2], [42.4, 2.4]]) {
    for (let j = 0; j < h * 3; j++) for (let i = 0; i < 3; i++) b.add('glow', box(0.3, 0.3, 0.04), glassC[(i * 2 + j * 3 + Math.round(wx)) % 5], [wx - 0.33 + i * 0.33, 8.6 + j * 0.33, 1.68], undefined, undefined, 1.15);
    b.add('stone', tor(0.62, 0.13, 6, 20, Math.PI), '#e8dcd0', [wx, 8.5 + h, 1.72]); b.add('glow', new THREE.CircleGeometry(0.5, 20, 0, Math.PI), '#ffe080', [wx, 8.45 + h, 1.69], undefined, undefined, 1.3);
    for (const s of [-1, 1]) b.add('stone', box(0.16, h + 0.2, 0.18), '#e8dcd0', [wx + s * 0.6, 8.45 + h / 2, 1.72]);
  }
  // 玉座
  b.add('stone', box(2.6, 0.5, 1.3), '#d8ccc0', [39.5, 7.0, 2.3]); b.add('gold', box(1.3, 0.7, 0.8), '#e8b040', [39.5, 7.5, 2.25]); b.add('cloths', box(1.05, 0.16, 0.7), '#b01830', [39.5, 7.93, 2.3]); b.add('gold', box(1.3, 1.8, 0.18), '#e8b040', [39.5, 8.5, 1.9]); b.add('cloths', box(0.95, 1.3, 0.05), '#b01830', [39.5, 8.6, 2.02]);
  for (const s of [-1, 1]) { b.add('gold', sph(0.15), '#ffd25a', [39.5 + s * 0.65, 9.5, 1.9]); b.add('gold', box(0.18, 0.3, 0.8), '#e8b040', [39.5 + s * 0.62, 8.0, 2.3]); }
  // 王様と王妃は空いた王冠を待つ
  person(b, 38.0, 7, 2.7, { coat: '#7a1f7a', hat: '#ffd25a', kind: 'cap', turn: 0.3, s: 1.35 }); person(b, 41.0, 7, 2.7, { coat: '#1f6a8a', hat: '#e86a9a', kind: 'hennin', turn: -0.3, s: 1.3 });
  for (const [x, z] of [[35.3, 2.4], [43.4, 2.4]]) { b.add('gold', cy(0.06, 0.2, 1.3, 8), '#e8b040', [x, 7.65, z]); b.add('gold', cy(0.22, 0.1, 0.16, 10), '#ffd25a', [x, 8.36, z]); lit.push([x, 8.45, z, 1.3]); glowAt(group, [x, 8.65, z], 1.3); }
  for (const [x, z] of [[34.7, 1.6], [43.9, 1.6]]) { tower(b, x, z, GROUND, 12, 0.85, '#7a1f3a'); }
  for (const x of [35.4, 37.9, 41.1, 43.6]) fl.push([x - 0.4, 11.6, 1.75, 0.8, 1.6, x < 39.5 ? '#c0282a' : '#1f4f9e']);
  b.into(still); group.add(flags(fl, clock), ...flames(lit, anim));
  // 王冠の台座。前は低く開けて、玉が見える
  const c = new Bag(), cz = G.z + G.d / 2;
  c.add('gold', cy(1.12, 1.12, 0.1, 40, true), '#ffd25a', [0, 0.06, 0]); c.add('glow', tor(1.3, 0.016, 6, 64), '#ffd060', [0, 0.03, 0], [Math.PI / 2, 0, 0], undefined, 1.2); // 赤い玉が絨毯に沈まないように、台座は紺のビロード
  c.add('plain', cy(0.66, 0.66, 0.02, 32), '#10164a', [0, 0.012, 0]);
  c.add('gold', tor(1.12, 0.055, 8, 48), '#ffd25a', [0, 0.11, 0], [Math.PI / 2, 0, 0]); c.add('gold', tor(0.62, 0.035, 8, 40), '#e8b040', [0, 0.04, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.2, back = 0.5 - 0.5 * Math.cos(a - 3.93), h = 0.2 + 1.15 * (1 - back) * (1 - back); const at = [Math.cos(a) * 1.12, h / 2, Math.sin(a) * 1.12]; c.add('gold', cone(0.23, h, 4), '#ffd25a', at, [0, -a + 0.78, 0]); c.add('glow', sph(0.1), glassC[i % 5], [at[0], h + 0.02, at[2]], undefined, undefined, 1.05); }
  const crown = c.build(); crown.position.set(cx, G.h, cz); group.add(crown);
  // 鐘
  const bells = [[35.0, 1.9], [44, 1.9]].map(([x, z]) => { const p = new Bag(); p.add('gold', new THREE.LatheGeometry([[0, 0], [0.18, -0.02], [0.3, -0.18], [0.36, -0.55], [0.52, -0.72]].map(([a, y]) => new THREE.Vector2(a, y)), 20), '#e8b040'); p.add('iron', sph(0.11), '#333333', [0, -0.68, 0]); const g = p.build(); g.position.set(x + (x < 39 ? 0.5 : -0.5), 11.2, z + 0.9); group.add(g); return g; });
  // ステンドグラスを通った色の光
  const glass = canvasTex(256, (g, s) => {
    g.clearRect(0, 0, s, s); g.filter = 'blur(3px)';
    for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) { g.fillStyle = glassC[(i * 2 + j * 3) % 5]; g.globalAlpha = 1 - j * 0.09; g.fillRect(s * 0.14 + i * s * 0.25, s * 0.05 + j * s * 0.13, s * 0.21, s * 0.11); }
  });
  const lightMat = new THREE.MeshBasicMaterial({ map: glass, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
  for (const [x, z, turn, w, d] of [[36.7, 4.6, -0.3, 2, 4], [42, 4.6, 0.3, 2, 4], [39.5, 3.7, 0, 1.5, 1.5]]) { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), lightMat)); o.position.set(x, G.h + 0.03, z); o.rotation.y = turn; group.add(o); }
  fireworks(group, anim, world, bells);
}

// 夜になると城下にあかりがともり、玉座の上に灯籠が舞う
function nightLights(group, anim) {
  const r = rng(5150), N = 210, M = 22, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshBasicMaterial(), N), col = new THREE.Color(), C = ['#ffb040', '#ff8030', '#ffe0a0', '#ff6050'];
  for (let i = 0; i < N; i++) {
    const east = i < 130, x = east ? 45.5 + r() * 16 : -22 + r() * 70, z = east ? r() * 48 - 6 : i < 170 ? -4 - r() * 18 : 44 + r() * 16;
    dummy.position.set(x, GROUND + 0.15 + r() * 0.3, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.6 + r()); dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix); dots.setColorAt(i, col.set(C[i % 4]).multiplyScalar(2.2));
  }
  const lan = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.09, 0.26, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.35, 0.45) }), M), P0 = Array.from({ length: M }, () => [31 + r() * 22, -8 + r() * 20, r()]);
  dots.frustumCulled = lan.frustumCulled = false; group.add(fx(dots), fx(lan));
  anim.push((t, w) => {
    const night = w.checkIndex >= 6 || w.ball.x > 29 && w.ball.y > 5; dots.visible = lan.visible = night; if (!night) return;
    for (let i = 0; i < M; i++) { const q = P0[i], k = (t * 0.025 + q[2]) % 1; dummy.position.set(q[0] + Math.sin(t * 0.4 + i) * 0.4, 5 + k * 12, q[1]); dummy.rotation.set(0, 0, Math.sin(t + i) * 0.1); dummy.scale.setScalar(Math.min(1, k * 6, (1 - k) * 6)); dummy.updateMatrix(); lan.setMatrixAt(i, dummy.matrix); }
    lan.instanceMatrix.needsUpdate = true;
  });
}

// 締めの舞台。カメラは城の中の座標で決めるので、城が回っても構図が変わらない
// 城の南と東を囲む水堀。石垣は地面の堀まで落ちる
const inMoat = (x, z) => x > 32.8 && x < 57 && z < 39.5;
function upperMoat(group, anim) {
  const r = rng(61), b = new Bag(), stone = (w, h, d, x, z, top, c) => b.add('stone', box(w, h, d), c, [x, top - h / 2, z]);
  stone(22.6, 5.15, 3, 44.7, 37, 6.15, '#8c7c74'); stone(22.6, 5.1, 1.45, 44.7, 22.87, 6.1, '#c2b4a0');
  stone(0.5, 5.05, 11.9, 33.65, 29.55, 6.05, '#b4a492'); stone(0.5, 5.2, 32, 56.2, 17, 6.2, '#b4a492');
  for (let x = 33.9; x < 56; x += 1.15) stone(1.05, 0.14, 0.34, x, 35.6, 6.24, '#d8ccba');
  // 手前の通路の敷石と花鉢
  for (let i = 0; i < 90; i++) stone(0.35 + r() * 0.4, 0.04, 0.25 + r() * 0.3, 34.2 + r() * 12, 35.9 + r() * 2.5, 6.18 + r() * 0.01, ['#a89484', '#6e605c', '#948070', '#b8a290'][i % 4]);
  for (let i = 0; i < 9; i++) { const x = 34.6 + i * 1.3 + r() * 0.3; b.add('wood', box(0.55, 0.18, 0.24), '#8a5a30', [x, 6.24, 35.9]); for (let k = 0; k < 7; k++) b.add('plain', sph(0.07, 5, 4), ['#e2483a', '#f4e3b0', '#e87890', '#4f8a3c'][(i + k) % 4], [x - 0.22 + k * 0.074, 6.37 + r() * 0.06, 35.9 + (r() - 0.5) * 0.1]); }
  const water = canvasTex(512, (g, s) => {
    const q = g.createLinearGradient(0, 0, 0, s); q.addColorStop(0, '#3a8294'); q.addColorStop(0.5, '#256074'); q.addColorStop(1, '#3a8294'); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 520; i++) { g.fillStyle = r() < 0.55 ? '#8cc4cc' : '#163c54'; g.globalAlpha = 0.25 + r() * 0.45; g.fillRect(r() * s, r() * s, 8 + r() * 44, 1.5 + r() * 2.5); }
  });
  water.wrapS = water.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: water, roughness: 0.28, metalness: 0.15 });
  for (const [w, d, x, z] of [[22.4, 11.9, 44.8, 29.55], [14.3, 12.6, 48.85, 17.3], [12.4, 10, 49.8, 6]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat); o.position.set(x, 5.95, z); o.receiveShadow = true; group.add(o); }
  // 睡蓮と白鳥
  for (let i = 0; i < 46; i++) { const east = i > 26, x = east ? 44.6 + r() * 10.5 : 34.4 + r() * 20, z = east ? 2 + r() * 20 : 24.2 + r() * 10.5; b.add('plain', cy(0.2 + r() * 0.14, 0.2, 0.02, 7), i % 3 ? '#4f8a3c' : '#6aa04a', [x, 5.965, z]); if (i % 4 === 0) b.add('plain', cone(0.1, 0.12, 6), '#f4b8cc', [x, 6.04, z]); }
  b.into(still);
  const swans = [[35.6, 31], [44.6, 27], [48, 12]].map(([x, z], i) => {
    const q = new Bag();
    q.add('plain', sph(0.3, 9, 7), '#f6f0e4', [0, 0.12, 0], [0, 0, 0], [1.4, 0.7, 0.9]); q.add('plain', cy(0.05, 0.07, 0.42, 6), '#f6f0e4', [0.33, 0.38, 0], [0, 0, -0.3]); q.add('plain', sph(0.09, 7, 5), '#f6f0e4', [0.4, 0.6, 0]); q.add('plain', cone(0.04, 0.14, 5), '#f08a20', [0.52, 0.57, 0], [0, 0, -1.8]);
    const o = q.build(); o.position.set(x, 5.95, z); group.add(o); return { o, x, z, i };
  });
  anim.push((t) => { water.offset.set(t * 0.012, Math.sin(t * 0.3) * 0.02); for (const q of swans) { const a = t * 0.22 + q.i * 2.2; q.o.position.set(q.x + Math.cos(a), 5.95, q.z + Math.sin(a) * 0.7); q.o.rotation.y = -a - Math.PI / 2; } });
}

// 見物人 1 組分。kind: 0 手を振る娘 / 1 指さす男 / 2 肩車の親子 / 3 抱き合う二人 / 4 とんがり帽の母と子
function folk(b, lamps, kind, x, y, z, turn, s, n) {
  const COAT = ['#c0392b', '#2d5a9e', '#4a8a3a', '#d89a1a', '#7a3a6a', '#2a7a7a', '#b8603a'], HAIR = ['#4a2a16', '#1c1410', '#c8903a', '#8a3a1c', '#b8b0a8'];
  const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), V3(s, s, s));
  const put = (mat, g, c, px, py, pz, rx = 0, rz = 0, sc = [1, 1, 1]) => b.add(mat, xf(g, [px, py, pz], [rx, 0, rz], sc).applyMatrix4(m), c, [0, 0, 0]);
  const arm = (a, c, color) => { const u = V3(...a), v = V3(...c), d = v.clone().sub(u), g = cy(0.035, 0.045, d.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); u.add(v).multiplyScalar(0.5); put('cloths', g, color, u.x, u.y, u.z); put('plain', sph(0.048, 6, 4), '#f0c098', ...c); };
  const head = (px, py, hair, pz = 0, r = 0.135) => { put('plain', sph(r, 10, 8), '#f0c098', px, py, pz); put('cloths', sph(r * 1.08, 10, 8), hair, px, py + r * 0.22, pz - r * 0.2, 0, 0, [1, 0.95, 1]); for (const dx of [-0.045, 0.045]) put('plain', sph(0.016, 4, 3), '#2a1a12', px + dx * r / 0.135, py, pz + r * 0.97); };
  const gown = (px, h, rad, c) => { put('cloths', cy(rad * 0.42, rad, h, 9), c, px, h / 2, 0); put('cloths', cy(rad * 0.46, rad * 0.46, 0.06, 9), '#f4ead8', px, h - 0.03, 0); };
  const legs = (px, h, c) => { for (const dx of [-0.075, 0.075]) put('cloths', cy(0.055, 0.05, h, 6), c, px + dx, h / 2, 0); };
  const lamp = (px, py, pz) => { put('wood', cy(0.008, 0.008, 0.16, 4), '#4a3020', px, py - 0.06, pz); put('glow', box(0.085, 0.11, 0.085), '#ffb03a', px, py - 0.19, pz); put('wood', cone(0.075, 0.05, 4), '#4a3020', px, py - 0.11, pz); lamps.push(V3(px, py - 0.19, pz).applyMatrix4(m)); };
  const c = COAT[n % 7], c2 = COAT[(n + 3) % 7], h = HAIR[n % 5];
  if (kind === 0) {
    gown(0, 0.62, 0.27, c); head(0, 0.77, h); put('cloths', box(0.23, 0.34, 0.1), h, 0, 0.62, -0.11);
    arm([0.1, 0.57, 0], [0.34, 0.95, 0.03], c); arm([-0.1, 0.57, 0], [-0.27, 0.5, 0.12], c); lamp(-0.27, 0.5, 0.12);
  } else if (kind === 1) {
    legs(0, 0.28, '#4a3628'); put('cloths', cy(0.19, 0.25, 0.42, 9), c, 0, 0.49, 0); put('cloths', cy(0.255, 0.255, 0.06, 9), '#3a2416', 0, 0.37, 0);
    head(0, 0.84, h, 0, 0.15); put('cloths', sph(0.1, 8, 6), h, 0, 0.76, 0.09, 0, 0, [1.1, 0.8, 0.7]); put('cloths', cy(0.14, 0.18, 0.08, 9), c2, 0, 0.99, -0.01);
    arm([0.19, 0.63, 0], [0.34, 0.99, 0.3], c); arm([-0.19, 0.63, 0], [-0.3, 0.44, 0.1], c); lamp(-0.3, 0.44, 0.1);
  } else if (kind === 2) {
    legs(0, 0.36, '#2e3c5a'); put('cloths', cy(0.15, 0.19, 0.48, 9), c, 0, 0.6, 0); head(0, 0.98, h);
    gown(0, 0.01, 0.01, c2); put('cloths', cy(0.08, 0.13, 0.28, 8), c2, 0, 1.2, -0.08); head(0, 1.42, '#c8903a', -0.06, 0.11);
    for (const d of [-1, 1]) { arm([d * 0.08, 1.12, -0.04], [d * 0.14, 0.92, 0.12], '#5a4030'); arm([d * 0.14, 0.78, 0], [d * 0.14, 0.93, 0.13], c); arm([d * 0.07, 1.28, -0.06], [d * 0.27, 1.58, 0], c2); }
    lamp(0.27, 1.58, 0);
  } else if (kind === 3) {
    legs(-0.14, 0.34, '#3a3230'); put('cloths', cy(0.13, 0.18, 0.44, 9), c, -0.13, 0.55, 0, 0, -0.14); head(-0.08, 0.92, h);
    gown(0.17, 0.58, 0.23, c2); head(0.11, 0.72, HAIR[(n + 2) % 5]); put('cloths', box(0.2, 0.3, 0.09), HAIR[(n + 2) % 5], 0.12, 0.58, -0.11);
    arm([-0.18, 0.68, -0.05], [0.29, 0.55, -0.13], c); arm([0.17, 0.53, -0.04], [-0.2, 0.47, -0.15], c2); lamp(-0.34, 0.66, 0.1); arm([-0.2, 0.68, 0.03], [-0.34, 0.66, 0.1], c);
  } else {
    gown(-0.1, 0.74, 0.25, c); head(-0.1, 0.89, h); put('cloths', cone(0.12, 0.4, 8), c2, -0.1, 1.17, -0.06, -0.35); put('cloths', box(0.05, 0.34, 0.02), '#f4ead8', -0.1, 1.08, -0.22, 0.35);
    gown(0.25, 0.34, 0.15, c2); head(0.25, 0.45, '#c8903a', 0, 0.1); arm([0, 0.66, 0], [0.22, 0.44, 0.02], c); arm([0.28, 0.3, 0], [0.45, 0.55, 0.05], c2); lamp(0.45, 0.55, 0.05); arm([-0.2, 0.68, 0], [-0.3, 0.45, 0.08], c);
  }
}

// 夕方から組ごとに東から歩いて集まる
function audience(group, anim) {
  // [kind, x, y, z, 向き, 大きさ]。待つ城の番号ごとに 1 組
  const WAVES = [
    [3, [[0, 34.6, 6.1, 22.9, -0.5, 1.45], [1, 35.5, 6.1, 22.8, 0.6, 1.5], [3, 46.6, 6.1, 23, 0.2, 1.4]]],
    [4, [[2, 43, 6.1, 22.9, -1.25, 1.4], [0, 43.9, 6.1, 22.8, -1.9, 1.15], [4, 49.5, 6.1, 22.9, -2.4, 1.4], [1, 50.4, 6.1, 23, -2, 1.35]]],
    [4, [[1, 37.3, 6.15, 36.8, Math.PI + 0.3, 1.7], [3, 41.9, 6.15, 36.6, Math.PI - 0.2, 1.6], [0, 43.4, 6.15, 35.9, Math.PI - 0.5, 1.4], [2, 35.7, 6.15, 35.9, Math.PI + 0.5, 1.25]]],
    [5, [[3, 36.3, 6.1, 22.9, 0, 1.4], [4, 41.6, 6.1, 22.8, -0.7, 1.4], [1, 42.3, 6.1, 23, -1.5, 1.25]]],
  ];
  const skins = [], rims = new THREE.MeshBasicMaterial({ color: '#000000', fog: false }), lampMat = new THREE.PointsMaterial({ map: halo('#ffb050').map, size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
  let n = 0;
  const waves = WAVES.map(([need, list]) => {
    const b = new Bag(), rim = new Bag(), lamps = [];
    for (const [kind, x, y, z, turn, s] of list) {
      folk(b, lamps, kind, x, y, z, turn, s, n += 2);
      // 後ろ姿は髪と肩の縁が花火の色を受ける
      if (z > 33) {
        const top = [[[0, 0.77]], [[0, 0.86]], [[0, 0.98], [0, 1.42]], [[-0.08, 0.92], [0.11, 0.72]]][kind];
        for (const [hx, hy] of top) for (const [r, py] of [[0.165, hy + 0.02], [0.25, hy - 0.38]]) rim.add('plain', xf(new THREE.TorusGeometry(r, 0.016, 4, 14, Math.PI * 0.86), [hx, py, -0.03], [0, 0, Math.PI * 0.07], [1, 0.9, 1]).applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), V3(s, s, s))), '#ffffff', [0, 0, 0]);
      }
    }
    const g = b.build(new THREE.Group(), false), edge = rim.m.plain && new THREE.Mesh(mergeGeometries(rim.m.plain), rims);
    g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); if (!edge && o.material.emissive && o.material.emissive.getHex() === 0) skins.push(o.material); } });
    if (edge) g.add(edge);
    // 後ろ姿は締めで影に沈み、縁の光が立つ
    const backs = edge ? g.children.filter((o) => o.isMesh && o !== edge && o.material.emissive).map((o) => o.material) : [];
    const pts = fx(new THREE.Points(new THREE.BufferGeometry().setFromPoints(lamps), lampMat)); g.add(pts);
    g.visible = false; group.add(g); return { g, need, backs, at: -1 };
  });
  anim.push((t, w) => {
    for (const q of waves) {
      if (w.checkIndex < q.need) { q.at = -1; q.g.visible = false; continue; }
      if (q.at < 0 || t < q.at) q.at = t;
      const k = Math.min(1, (t - q.at) / 5);
      for (const m of q.backs) if (!m.userData.lamp) m.color.setScalar(1 - 0.74 * FIN.k);
      q.g.visible = true; q.g.position.set((1 - k) * 5, k < 1 ? Math.abs(Math.sin(t * 7)) * 0.07 : 0, 0);
    }
    for (const m of skins) m.emissive.copy(FIN.flash).multiplyScalar(0.2 * FIN.k);
    rims.color.copy(FIN.flash).multiplyScalar(0.85 * FIN.k); rims.visible = FIN.k > 0.02;
  });
}

// 夕方、村から灯りを手に城へ向かう人の列。下りの塔や城壁の上から見下ろせる
function procession(group, anim) {
  const b = new Bag(), lamps = [];
  // 2〜4 人の固まりを、間をあけて道なりに
  let i = 0;
  [3, 4, 2, 3, 2].forEach((size, c) => {
    const x = -15 + c * 3.1, z = 5.4 + c * 1.55 + (c % 2) * 0.5;
    for (let j = 0; j < size; j++, i++) folk(b, lamps, (i * 2 + c) % 5, x + (j % 2) * 0.75 + j * 0.15, GROUND + 0.9, z + (j >> 1) * 0.6 - (j % 2) * 0.35, 1.15 + (j % 2 - 0.5) * 0.7, 1.45 - (j === 2 ? 0.25 : 0), i);
  });
  const g = b.build(new THREE.Group(), false);
  g.add(fx(new THREE.Points(new THREE.BufferGeometry().setFromPoints(lamps), new THREE.PointsMaterial({ map: halo('#ffb050').map, size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }))));
  g.visible = false; group.add(g);
  let at = -1;
  anim.push((t, w) => {
    if (w.checkIndex < 2) { at = -1; g.visible = false; return; }
    if (at < 0 || t < at) at = t;
    const d = Math.min(13, t - at) * 0.12;
    g.visible = true; g.position.set(d * 0.9, Math.abs(Math.sin(t * 5)) * 0.05, d * 0.45);
  });
}

// 地面の板の外側。丘と森と川が遠くまで続く
let farMat = null;
function outland(group) {
  const A = -150, B = 190, SIZE = B - A, r = rng(203);
  const RIVERS = [[[14.8, -26], [16, -48], [6, -70], [12, -100], [-4, -150]], [[62, 40], [80, 44], [104, 34], [130, 40], [190, 30]], [[-26, 2], [-44, -6], [-70, 8], [-100, -4], [-150, 6]]];
  const dist = (x, z) => { let d = 1e9; for (const line of RIVERS) for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], u = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u)); } return d; };
  const out = (x, z) => Math.hypot(Math.max(G0 - x, 0, x - G1), Math.max(G0 - z, 0, z - G1));
  const height = (x, z) => { const d = out(x, z); if (d <= 0) return x > G0 && x < G1 && z > G0 && z < G1 ? GROUND - 0.3 : GROUND - 0.03; const k = Math.min(1, d / 26) * Math.min(1, Math.max(0, dist(x, z) - 3) / 14); return GROUND - 0.03 + k * Math.max(0, 3.4 + 3.6 * Math.sin(x * 0.085 + 1) * Math.sin(z * 0.07 + 2) + 2 * Math.sin((x + z) * 0.16)); };
  const t = canvasTex(1024, (g, s) => {
    const k = s / SIZE, X = (x) => (x - A) * k;
    g.fillStyle = '#6f9a48'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 6500; i++) { g.fillStyle = hsl(72 + r() * 40, 32 + r() * 25, 28 + r() * 30); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(r() * s, r() * s, 3 + r() * 12, 2 + r() * 8, r() * 3, 0, TAU); g.fill(); }
    g.globalAlpha = 0.85;
    for (let i = 0; i < 190; i++) { const x = A + r() * SIZE, z = A + r() * SIZE; g.save(); g.translate(X(x), X(z)); g.rotate((r() - 0.5) * 0.8); g.fillStyle = ['#d8b24a', '#9a6a42', '#8cb050', '#c9c060'][i % 4]; g.fillRect(0, 0, (4 + r() * 7) * k, (3 + r() * 5) * k); g.restore(); }
    g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round';
    for (const [w, c] of [[5.4, '#c9b98a'], [4.4, '#2f7488'], [1.6, '#5a9aa8']]) { g.strokeStyle = c; g.lineWidth = w * k; for (const line of RIVERS) { g.beginPath(); line.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z)))); g.stroke(); } }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, 85, 85).rotateX(-Math.PI / 2); geo.translate(A + SIZE / 2, 0, A + SIZE / 2);
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  farMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); group.add(new THREE.Mesh(geo, farMat));
  // 森は固まりで生やす
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.6, 5).translate(0, 1.2, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), 1500), c = new THREE.Color(), o = new THREE.Object3D();
  let n = 0;
  for (let i = 0; i < 900 && n < 1500; i++) {
    const near = i < 600, cx = near ? -75 + r() * 190 : A + r() * SIZE, cz = near ? -75 + r() * 190 : A + r() * SIZE;
    if (out(cx, cz) <= 0) continue;
    for (let j = 0; j < 7 && n < 1500; j++) {
      const x = cx + (r() - 0.5) * 7, z = cz + (r() - 0.5) * 7; if (out(x, z) < 0.6 || dist(x, z) < 3.6) continue;
      o.position.set(x, height(x, z) - 0.2, z); o.scale.setScalar(0.7 + r() * 0.8); o.updateMatrix(); trees.setMatrixAt(n, o.matrix); trees.setColorAt(n++, c.set(['#2f6a3a', '#46803a', '#5a9440', '#3a7a52'][i % 4]));
    }
  }
  trees.count = n; trees.frustumCulled = false; group.add(trees);
}

const FIN = { on: false, k: 0, tall: false, art: null, from: new THREE.Vector3(), flash: new THREE.Color() };

function fireworks(group, anim, world, bells) {
  // 横長と縦長で打ち上げる位置を変え、どれも丸ごと空に収める
  const WIDE = [[29, 19.5, -2], [39.5, 23, -3], [50, 19.5, -2], [32, 17.5, -6], [47.5, 17, -6]];
  const TALL = [[34, 19, -2], [45, 23.5, -3], [35, 29, -4], [46, 32, -5], [42, 16, -6]];
  const C = ['#ff4060', '#ffc830', '#30e0c0', '#a060ff', '#60ff60'], N = C.length, M = 130, r = rng(12), col = new THREE.Color(), dirs = [], STEP = 0.45;
  const mesh = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 6, 4), new THREE.MeshBasicMaterial({ fog: false }), N * M));
  for (let i = 0; i < M; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), v = 0.85 + r() * 0.15; dirs.push([Math.cos(a) * s * v, u * v, Math.sin(a) * s * v]); }
  for (let n = 0; n < N; n++) for (let i = 0; i < M; i++) mesh.setColorAt(n * M + i, col.set(C[n]).multiplyScalar(i % 3 ? 1.6 : 2.6));
  mesh.visible = false; mesh.frustumCulled = false; group.add(mesh);
  const soft = halo('#ffffff').map;
  const bloomAt = C.map((c) => { const o = fx(new THREE.Sprite(halo(c))); o.material.fog = false; o.scale.setScalar(9); group.add(o); return o; });
  const glowMat = (color, map = soft) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const set = new THREE.Group(); set.visible = false; group.add(set);
  const ripple = canvasTex(256, (g, s) => {
    g.clearRect(0, 0, s, s); g.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) { const y = r() * s, w = s * (0.15 + r() * 0.6) * (1 - Math.abs(y / s - 0.45)); g.globalAlpha = 0.35 + r() * 0.65; g.fillRect((s - w) / 2 + (r() - 0.5) * 40, y, w, 2 + r() * 4); }
  });
  const wet = C.map((c) => { const m = glowMat(c, ripple), o = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9).rotateX(-Math.PI / 2), m)); set.add(o); return o; });
  // 城壁と塔に落ちる花火の色
  const wall = C.map((c, n) => { const m = glowMat(c), o = fx(new THREE.Mesh(new THREE.PlaneGeometry(9, 9), m)); o.position.set(39.5 + [-3.5, 0, 3.5, -5, 5][n], 8.8, 2.75 + n * 0.004); set.add(o); return m; });
  let t0 = -1;
  group.userData.party = () => { if (t0 < 0) t0 = performance.now() / 1000; };
  anim.push((t, w) => {
    if (t0 >= 0 && w.t < 1) t0 = -1;
    const on = t0 >= 0; FIN.on = on; mesh.visible = on; set.visible = FIN.k > 0.02; const e = on ? performance.now() / 1000 - t0 : 0, AT = FIN.tall ? TALL : WIDE;
    for (let i = 0; i < 2; i++) bells[i].rotation.z = on ? Math.sin(t * 7 + i * 1.6) * 0.7 : Math.sin(t * 0.8 + i) * 0.03;
    FIN.flash.setRGB(0, 0, 0);
    for (let n = 0; n < N; n++) {
      const k = on && e > n * STEP ? ((e - n * STEP) % (N * STEP)) / 2.1 : 1, live = k < 1, rad = (n < 3 ? 4.4 : 3.8) * (1 - (1 - k) ** 4), s = live ? 1 - k ** 4 : 0, glow = live ? (1 - k) ** 1.5 : 0;
      wall[n].opacity = 0.5 * glow; FIN.flash.add(col.set(C[n]).multiplyScalar(glow));
      wet[n].position.set(39.5 + (AT[n][0] - 39.5) * 0.55, 5.97 + n * 0.004, 30); wet[n].material.opacity = live ? 0.85 * (1 - k * k) : 0; wet[n].scale.x = 1 + 0.12 * Math.sin(t * 5 + n * 2);
      bloomAt[n].position.set(...AT[n]); bloomAt[n].material.opacity = 0.3 * glow; bloomAt[n].visible = live;
      for (let i = 0; i < M; i++) { const d = dirs[i], q = i % 3 === 0 ? 0.62 : 1; dummy.position.set(AT[n][0] + d[0] * rad * q, AT[n][1] + d[1] * rad * q - k * k * 1.3, AT[n][2] + d[2] * rad * q); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); mesh.setMatrixAt(n * M + i, dummy.matrix); }
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
}

// 締め。低く引いて見上げ、空を画面の 6 割にする
function finale(camera, sun, haze, scene, dt) {
  const was = FIN.k;
  FIN.k += ((FIN.on ? 1 : 0) - FIN.k) * Math.min(1, dt * 2.2);
  if (!FIN.on && FIN.k < 0.02) FIN.k = 0;
  if (!camera || !FIN.art || !FIN.k) {
    if (was && camera) { camera.position.copy(FIN.from); camera.lookAt(0, 0, 0); camera.fov = 30; camera.updateProjectionMatrix(); haze.near = 5; }
    return;
  }
  if (!was) FIN.from.copy(camera.position);
  const e = FIN.k * FIN.k * (3 - 2 * FIN.k), tall = camera.aspect < 1, fov = tall ? 47 : 35, high = 7.4, far = 44, wallTop = 11.6;
  FIN.tall = tall;
  // 奥の壁の上端を画面の下から 4 割の高さに置く
  const tilt = Math.atan2(wallTop - high, far - 1.3) + Math.atan(0.2 * Math.tan(fov * Math.PI / 360));
  FIN.art.updateWorldMatrix(true, false);
  const at = FIN.art.localToWorld(new THREE.Vector3(39.5, high, far)), to = FIN.art.localToWorld(new THREE.Vector3(39.5, high + Math.tan(tilt) * (far - 1.3), 1.3));
  camera.position.copy(FIN.from).lerp(at, e); camera.lookAt(to.multiplyScalar(e)); camera.fov = 30 + (fov - 30) * e; camera.near = 1; camera.far = 400; camera.clearViewOffset(); camera.updateProjectionMatrix();
  haze.near = 5 + 40 * e; haze.far += (140 - haze.far) * e;
  // 花火の色が城と人に落ちる
  sun.position.lerp(new THREE.Vector3(-4, 22, 30), e); sun.color.lerp(new THREE.Color('#8890d0').lerp(FIN.flash, 0.5), e); sun.intensity += (2.4 - sun.intensity) * e;
  nightSky(scene?.background, e);
}

function nightSky(tex, e) {
  const cv = tex?.image; if (!cv?.getContext || e < 0.3 || cv.dusk === 'night') return;
  if (!cv.day) { cv.day = document.createElement('canvas'); cv.day.width = cv.width; cv.day.height = cv.height; cv.day.getContext('2d').drawImage(cv, 0, 0); }
  cv.dusk = 'night'; const g = cv.getContext('2d'), W = cv.width, H = cv.height, r = rng(88), q = g.createLinearGradient(0, 0, 0, H);
  for (const [k, c] of [[0, '#070a26'], [0.35, '#17195a'], [0.6, '#46307a'], [0.75, '#7a4a80'], [1, '#141430']]) q.addColorStop(k, c);
  g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) { g.fillStyle = i % 7 ? '#dfe6ff' : '#ffe6b0'; g.globalAlpha = 0.3 + r() * 0.7; const d = r() < 0.06 ? 3.5 : 1.6; g.fillRect(r() * W, r() * H * 0.6, d, d); }
  g.globalAlpha = 1; tex.needsUpdate = true;
}

// 窓の灯。level が上がると 1 つずつともる
function windows(group, anim, level) {
  const r = rng(202), mesh = new THREE.InstancedMesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.28, 0.42) }), WIN.length), order = WIN.map(() => 0.05 + r() * 0.85);
  let last = -1;
  anim.push(() => {
    const l = level(); if (l === last) return; last = l;
    WIN.forEach((q, i) => { // 玉座のまわりは半分だけ
      const on = l > order[i] && !(i % 2 && Math.hypot(q.p[0] - 39, q.p[2] - 3) < 8) ? 1 : 0; dummy.position.set(...q.p); dummy.rotation.set(0, q.ry, 0); dummy.scale.set(q.size[0] * 1.25 * on, q.size[1] * 1.15 * on, q.size[2] * 1.2 * on); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    mesh.instanceMatrix.needsUpdate = true;
  });
  mesh.frustumCulled = false; group.add(mesh);
}

// 夕日の長い影。城壁と塔から西の村へ伸びる
function longShadows(group, anim) {
  const DX = -1.3, DZ = 1.05, L = Math.hypot(DX, DZ), nx = -DZ / L, nz = DX / L;
  const t = canvasTex(1024, (g, s) => {
    const k = s / (G1 - G0), P = (x, z) => [(x - G0) * k, (z - G0) * k];
    const poly = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z)))); g.fill(); };
    g.clearRect(0, 0, s, s); g.filter = 'blur(2px)'; g.fillStyle = '#2c0c34';
    for (const [x0, z0, x1, z1, h] of [[1, 1, 33, 0.4, 5], [1, 1, 0.4, 17, 3.4], [44.5, 0.4, 56, 0.4, 5]]) {
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2);
      poly([[x0, z0], [x1, z1], [x1 + DX * h, z1 + DZ * h], [x0 + DX * h, z0 + DZ * h]]);
      for (let i = 0; i < n; i += 2) { const at = (u) => [x0 + (x1 - x0) * u / n + DX * h, z0 + (z1 - z0) * u / n + DZ * h]; const [ax, az] = at(i), [bx, bz] = at(i + 1); poly([[ax, az], [bx, bz], [bx + DX, bz + DZ], [ax + DX, az + DZ]]); }
    }
    for (const [x, z, r, h] of [[1, 1, 1.5, 7.5], [13, 0.7, 1.1, 6.6], [24, 0.5, 1.4, 8.4], [0.4, 17, 1, 4.6], [56, 0.6, 1.4, 7], [11.6, 7.4, 0.8, 12], [16.8, 7.2, 0.75, 12.6]]) {
      const at = (h, w) => [[x + DX * h + nx * w, z + DZ * h + nz * w], [x + DX * h - nx * w, z + DZ * h - nz * w]];
      const H = h * 1.5, [a, b] = at(0, r), [c, d] = at(H, r), [e, f] = at(H, r * 1.7), tip = [x + DX * (H + r * 4), z + DZ * (H + r * 4)];
      poly([a, c, d, b]); poly([e, tip, f]);
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(G1 - G0, G1 - G0).rotateX(-Math.PI / 2), mat)); o.position.set((G0 + G1) / 2, GROUND + 0.05, (G0 + G1) / 2); group.add(o);
  anim.push(() => { mat.opacity = 0.74 * DUSK.value; o.visible = DUSK.value > 0.01; });
}

// 背景の空を、昼の絵から金、茜へ塗り替える
function duskSky(tex, k) {
  const cv = tex?.image; if (!cv?.getContext) return;
  const q = Math.round(k * 20) / 20; if (q === (cv.dusk || 0)) return;
  if (!cv.day) { cv.day = document.createElement('canvas'); cv.day.width = cv.width; cv.day.height = cv.height; cv.day.getContext('2d').drawImage(cv, 0, 0); }
  cv.dusk = q; const g = cv.getContext('2d'), W = cv.width, H = cv.height, red = Math.min(1, Math.max(0, (q - 0.3) * 2));
  g.globalAlpha = 1; g.drawImage(cv.day, 0, 0);
  if (q) {
    const mix = (a, b) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), red).getHexString();
    const v = g.createLinearGradient(0, 0, 0, H);
    for (const [at, a, b] of [[0, '#8a78a0', '#4a1c58'], [0.08, '#f0a850', '#b81c40'], [0.18, '#ffc850', '#f03818'], [0.3, '#ffe08a', '#ff8a30'], [1, '#c08858', '#4a2448']]) v.addColorStop(at, mix(a, b));
    g.globalAlpha = Math.min(1, q * 2); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { g.fillStyle = mix('#fff0b8', '#ff5a40'); g.globalAlpha = q * 0.55; g.beginPath(); g.ellipse((i * 0.618 % 1) * W, H * (0.07 + (i * 0.37 % 1) * 0.16), 90 + (i % 3) * 60, 7 + (i % 2) * 6, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  tex.needsUpdate = true;
}

// ───── 動くもの
const wrap = (bag) => bag.build(new THREE.Group());
const MOVER = {
  bridge(m, kit) {
    const b = new Bag(), n = 9, w = m.len * 2 / n;
    for (let i = 0; i < n; i++) { const x = -m.len + w * (i + 0.5); b.add('wood', box(w - 0.04, 0.2, m.hw * 2), i & 1 ? '#c08850' : '#a87440', [x, -0.1, 0]); }
    for (const e of [-1, 1]) { b.add('wood', box(m.len * 2, 0.14, 0.14), '#7a5030', [0, 0.04, e * m.hw]); for (let i = 0; i <= 4; i++) b.add('iron', sph(0.07), '#55504a', [-m.len + i * m.len / 2, 0.12, e * m.hw]); }
    const o = wrap(b); o.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.z = m.a; }); return o;
  },
  hoist(m, kit) {
    const b = new Bag(), hw = m.hw, hd = m.hd;
    b.add('wood', box(hw * 2, 0.16, hd * 2), '#b8844a', [0, -0.08, 0]); b.add('iron', box(hw * 2 + 0.06, 0.06, hd * 2 + 0.06), '#55504a', [0, -0.16, 0]);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.add('wood', box(0.12, 0.62, 0.12), '#8a5a30', [sx * (hw - 0.05), 0.3, sz * (hd - 0.05)]); b.add('iron', cy(0.018, 0.018, 2.3, 5), '#d8b878', [sx * hw * 0.5, 1.4, sz * hd * 0.5], [-sz * 0.4, 0, sx * 0.4]); }
    const o = wrap(b), rope = new THREE.Mesh(cy(0.035, 0.035, 1, 6), new THREE.MeshStandardMaterial({ color: '#d8b878' })); o.add(rope);
    const gates = Object.entries({ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }).map(([k, [sx, sz]]) => {
      const g = new Bag(), len = (sx ? hd : hw) * 2 - 0.1;
      for (const y of [0.22, 0.46]) g.add('wood', box(sx ? 0.08 : len, 0.09, sx ? len : 0.08), '#c89858', [0, y, 0]);
      for (let i = 0; i < 4; i++) { const u = -len / 2 + (i + 0.5) * len / 4; g.add('wood', box(0.07, 0.46, 0.07), '#a87440', [sx ? 0 : u, 0.23, sx ? u : 0]); }
      const q = wrap(g); q.position.set(sx * (hw - 0.05), 0, sz * (hd - 0.05)); o.add(q); return [k, q];
    });
    let lv = null;
    kit.anim.push(() => { o.position.set(m.px, m.py, m.pz); for (const [k, q] of gates) q.position.y += (((m.open || '').includes(k) ? -0.55 : 0) - q.position.y) * 0.25; const len = Math.max(0.1, 12.15 - m.py - 2.3); rope.scale.y = len; rope.position.y = 2.4 + len / 2; });
    return o;
  },
  guard(m, kit) {
    const b = new Bag(); person(b, 0, 0, 0, { kind: 'helm', coat: '#1f4f9e', hat: '#e83a3a', turn: 1.57, s: 1.12 });
    b.add('cloths', cy(0.24, 0.24, 0.06, 6), '#f4c430', [0.3, 0.42, 0], [0, 0, 1.57]); b.add('cloths', box(0.04, 0.28, 0.08), '#c0282a', [0.34, 0.42, 0]);
    b.add('wood', cy(0.02, 0.02, 1.35, 5), '#8a5a30', [0, 0.7, 0.3]); b.add('iron', cone(0.07, 0.24, 6), '#d8e0e8', [0, 1.48, 0.3]);
    const o = wrap(b); kit.anim.push((t) => { o.position.set(m.px, m.py + Math.abs(Math.sin(t * 6)) * 0.05, m.pz); o.rotation.z = Math.sin(t * 6) * 0.05; }); return o;
  },
  trolley(m, kit) {
    const b = new Bag();
    b.add('wood', cy(m.r, m.r, 0.14, 16), '#b8844a', [0, 0.55, 0]); b.add('cloths', cy(m.r * 0.95, m.r * 1.02, 0.34, 16, true), '#f4ecd8', [0, 0.34, 0]);
    for (const s of [-1, 1]) b.add('iron', tor(0.16, 0.04, 6, 14), '#44403a', [s * m.r * 0.8, 0.17, 0], [0, 1.57, 0]);
    b.add('plain', sph(m.r * 0.62, 14, 10), '#b8682a', [0, 0.74, 0], [0, 0, 0], [1.1, 0.62, 0.85]); b.add('plain', sph(0.09), '#e0362a', [0.1, 1.0, 0]);
    for (const s of [-1, 1]) b.add('plain', cy(0.035, 0.035, 0.3, 6), '#f4ecd8', [s * 0.3, 0.82, 0], [0, 0, -s * 0.9]);
    const o = wrap(b); kit.anim.push(() => o.position.set(m.px, m.py, m.pz)); return o;
  },
  barrel(m, kit) {
    const b = new Bag(); b.add('wood', cy(m.r * 0.86, m.r * 0.86, m.tall, 14), '#b8783e', [0, m.tall / 2, 0]); b.add('wood', cy(m.r, m.r, m.tall * 0.5, 14), '#c08848', [0, m.tall / 2, 0]);
    for (const k of [0.14, 0.86]) b.add('iron', tor(m.r * 0.9, 0.03, 6, 18), '#4a4640', [0, m.tall * k, 0], [Math.PI / 2, 0, 0]);
    return bumper(m, kit, wrap(b));
  },
  pot(m, kit) {
    const b = new Bag(); b.add('iron', sph(m.r, 14, 10), '#3a3430', [0, m.r * 0.85, 0], [0, 0, 0], [1, 0.9, 1]); b.add('iron', tor(m.r * 0.72, 0.06, 6, 20), '#c87840', [0, m.r * 1.5, 0], [Math.PI / 2, 0, 0]);
    b.add('plain', cy(m.r * 0.68, m.r * 0.68, 0.04, 16), '#e8a040', [0, m.r * 1.48, 0]); for (let i = 0; i < 3; i++) b.add('plain', sph(0.09), ['#e86a20', '#5a9a3a', '#f4ecd8'][i], [Math.cos(i * 2.1) * 0.18, m.r * 1.52, Math.sin(i * 2.1) * 0.18]);
    return bumper(m, kit, wrap(b));
  },
  candle(m, kit) {
    const b = new Bag(); b.add('gold', cy(m.r * 0.5, m.r, 0.14, 14), '#e8b040', [0, 0.07, 0]); b.add('gold', cy(0.06, 0.09, m.tall * 0.55, 8), '#e8b040', [0, m.tall * 0.35, 0]); b.add('gold', cy(m.r * 0.75, m.r * 0.35, 0.1, 14), '#ffd25a', [0, m.tall * 0.62, 0]);
    b.add('plain', cy(m.r * 0.4, m.r * 0.4, m.tall * 0.4, 10), '#fff4dc', [0, m.tall * 0.82, 0]); b.add('glow', cone(0.09, 0.26, 8), '#ffb030', [0, m.tall * 1.16, 0], undefined, undefined, 3);
    const o = wrap(b); glowAt(o, [0, m.tall * 1.15, 0], 1.1); return bumper(m, kit, o);
  },
  pudding(m, kit) {
    const b = new Bag(); b.add('gold', cy(m.r * 1.15, m.r, 0.07, 22), '#e8c060', [0, 0.035, 0]); b.add('plain', cy(m.r * 0.6, m.r * 0.95, m.tall * 0.85, 20), '#f8d86a', [0, m.tall * 0.47, 0]); b.add('plain', cy(m.r * 0.62, m.r * 0.64, 0.14, 20), '#9a4a18', [0, m.tall * 0.95, 0]); b.add('plain', sph(0.13), '#e0243a', [0, m.tall * 1.15, 0]);
    return bumper(m, kit, wrap(b));
  },
  spit(m, kit) {
    const b = new Bag(), o = new THREE.Group();
    b.add('iron', cy(0.07, 0.07, m.len * 2, 8), '#8a8480', [0, 0, 0], [0, 0, 1.57]);
    for (const s of [-1, 1]) { b.add('plain', sph(0.27, 12, 10), '#b8642a', [s * m.len * 0.55, 0, 0], [0, 0, 0], [1.5, 0.9, 1]); b.add('plain', cy(0.05, 0.05, 0.24, 6), '#f4ecd8', [s * m.len, 0, 0], [0, 0, 1.57]); b.add('iron', sph(0.12), '#c87840', [s * m.len * 0.98, 0, 0]); }
    const top = wrap(b), h = new Bag(); h.add('iron', cy(0.16, 0.24, 0.6, 10), '#44403a', [0, -0.05, 0]); h.add('gold', sph(0.16), '#e8b040', [0, 0.3, 0]);
    o.add(top, wrap(h)); o.position.set(m.x, m.y + 0.3, m.z); kit.anim.push(() => { top.rotation.y = m.yaw; }); return o;
  },
  roundtable(m, kit) {
    const b = new Bag();
    b.add('wood', cy(m.r, m.r, 0.14, 48), '#c89058', [0, -0.08, 0]); b.add('gold', tor(m.r - 0.02, 0.035, 6, 64), '#e8b040', [0, -0.005, 0], [Math.PI / 2, 0, 0]); b.add('cloths', cy(m.r * 0.3, m.r * 0.3, 0.012, 30), '#a4232f', [0, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8, c = Math.cos(a), s = Math.sin(a); b.add('gold', cy(0.17, 0.17, 0.012, 16), i & 1 ? '#d8d0c0' : '#e8c060', [c * m.r * 0.74, 0.002, s * m.r * 0.74]); b.add('wood', box(m.r * 0.58, 0.012, 0.05), '#8a5a30', [c * m.r * 0.5, 0, s * m.r * 0.5], [0, -a, 0]); }
    const o = wrap(b), leg = new Bag(); leg.add('wood', cy(0.35, 0.55, 0.95, 14), '#8a5a30', [0, -0.62, 0]);
    const g = new THREE.Group(); g.add(o, wrap(leg)); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { o.rotation.y = m.yaw; }); return g;
  },
};
function bumper(m, kit, o) {
  const g = new THREE.Group(); g.add(o);
  kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; g.position.set(m.px, m.py, m.pz); g.scale.set(1 + k, 1 - k, 1 + k); });
  return g;
}

// ───── 時刻: 朝霧 → 昼の市 → 夕焼け → たいまつの夜 → 星空の宴
const col = (...a) => a.map((c) => lin(c));
const LAND = col('#ffffff', '#ffffff', '#ffffff', '#d8ccc0', '#b0b0d4', '#9092c8', '#7272b4', '#6478b0');
const RIM = col('#ffffff', '#ffffff', '#ffffff', '#8c9cff', '#7488ff', '#8478ff', '#5a70ff', '#6a80ff'), RIMP = [1.5, 1.5, 1.5, 1.5, 1.5, 1.6, 2.2, 2.4];
const HAZE = col('#b4cfd0', '#c4d8dc', '#cfe0ec', '#e8c8c4', '#b498c8', '#8474b4', '#544878', '#2c3870');
const SUN = col('#ffe6c4', '#fff0d8', '#fff8ec', '#ffd4a0', '#ffbca0', '#ffd4ac', '#b8a8ff', '#a8b8ff');
const POW = [2.1, 2.6, 3.1, 3.1, 2.8, 2.5, 1.8, 1.6], ENV = [0.62, 0.66, 0.68, 0.66, 0.68, 0.68, 0.58, 0.54], BLOOM = [0.22, 0.22, 0.2, 0.32, 0.42, 0.46, 0.62, 0.68], FAR = [28, 32, 36, 52, 46, 34, 32, 36];
// [x, y, z, 時刻]
const [DUSK_SUN, DUSK_HAZE, DUSK_RIM, DUSK_LAND] = col('#ff5a22', '#a8486a', '#6a5ab8', '#e8a888');
let lit = 0;
const ROUTE = [[4, 5, 28, 0], [9, 4, 27, 0], [15, 4, 28, 1], [20, 4, 28, 2], [27, 4, 30, 2], [28, 4, 24, 2], [14, 12, 10, 3], [10, 11, 13, 3.3], [15, 10, 15, 3.6], [21, 10, 15, 4], [25, 8, 15, 4.5], [25, 6, 19, 5], [28, 6, 21, 5.3], [31, 6, 18, 6], [38, 6, 19, 6], [38, 7, 13, 6.5], [39, 7, 6, 7]];

export default {
  ground: GROUND, dust: [0.06, 0.3, '#fff0c0'],
  floor: { main: ['#ffffff', '#ece4d8'], lawn: ['#ffffff', '#f4efe4'], cloth: ['#ffffff', '#ece2d0'], bed: ['#ffffff', '#e8e0d4'], wall: ['#ffffff', '#e4d8cc'], table: ['#ffffff', '#f0e4d4'], court: ['#ffffff', '#f2ece4'], leaf: ['#ffffff', '#f4e8e8'], petal: ['#ffffff', '#f4e8e8'], chute: ['#ffffff', '#e8e4f0'] },
  trim: null, skirt: 24,
  mat: (n) => MAT(n),
  side: () => MAT('side'),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  check(c, i, kit) { // 通ると旗が揚がり、かがり火がともる
    const b = new Bag(), g = new THREE.Group(), x = c.x + 0.3, z = c.z + 0.3;
    b.add('wood', cy(0.045, 0.06, 2, 6), '#7a5030', [x, c.h + 1, z]); b.add('gold', sph(0.1), '#ffd25a', [x, c.h + 2.05, z]); b.add('iron', cy(0.2, 0.1, 0.22, 10), '#333333', [x + 0.55, c.h + 0.55, z]); b.add('iron', cy(0.04, 0.09, 0.5, 6), '#333333', [x + 0.55, c.h + 0.25, z]);
    g.add(wrap(b));
    const f = flags([[x, c.h + 1.95, z, 0.95, 0.6, '#e8b020']], kit.clock || (kit.clock = { value: 0 })), fire = new THREE.Mesh(cone(0.14, 0.42, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 1.6, 0.3) })); fire.position.set(x + 0.55, c.h + 0.86, z); g.add(f, fx(fire));
    let k = 0;
    kit.anim.push((t, w) => { kit.clock.value = t; k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; f.position.y = -1.05 * (1 - k); fire.scale.set(k, k * (1 + 0.2 * Math.sin(t * 17 + i)), k); fire.visible = k > 0.02; });
    return g;
  },
  goal(G, kit) { return new THREE.Group(); },
  rails(list) { // 木の柵。高い所は胸壁、広間は金の手すり
    const b = new Bag();
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(...q.u), V3(...q.v), V3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], y = q.c[1], n = Math.max(1, Math.round(L / (y > 9 ? 0.7 : 1.1)));
      const add = (mat, g, color, p) => { const t = tint(xf(g, p), color); t.applyMatrix4(X); if (mat === 'stone' || mat === 'wood') wuv(t); (b.m[mat] ||= []).push(t); };
      if (y > 9) { add('stone', box(L, h * 0.9, 0.16), '#d8ccba', [0, -h * 0.55, 0]); for (let i = 0; i < n; i++) add('stone', box(L / n * 0.55, h * 1.5, 0.2), '#e4d8c4', [-L / 2 + (i + 0.5) * L / n, h * 0.2, 0]); }
      else if (q.c[0] > 29 && y > 5.5) { add('gold', box(L, 0.07, 0.08), '#e8b040', [0, h - 0.04, 0]); for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; add('gold', box(0.09, h * 2, 0.09), '#c89030', [x, 0, 0]); add('gold', sph(0.09), '#ffd25a', [x, h + 0.05, 0]); } }
      else { add('wood', box(L, 0.1, 0.09), '#c08850', [0, h - 0.07, 0]); add('wood', box(L, 0.07, 0.06), '#a87440', [0, -h * 0.05, 0]); for (let i = 0; i <= n; i++) add('wood', box(0.12, h * 2, 0.12), '#8a5a30', [-L / 2 + i * L / n, 0, 0]); }
    }
    return wrap(b);
  },
  sky(g, W, H, r, glow, disc) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#5a7cae'], [0.3, '#a8c0d0'], [0.55, '#ecd8c0'], [1, '#8a94a8']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    disc(W * 0.2, H * 0.2, 60, 'rgba(255,240,200,.8)'); glow(W * 0.2, H * 0.2, 380, '255,230,180', 0.7);
    for (let k = 0; k < 40; k++) glow(r() * W, H * (0.08 + r() * 0.5), 60 + r() * 150, '255,250,240', 0.5, 0.35);
  },
  mood: (() => {
    const c = new THREE.Color(); let p = 0, last = -9;
    return (t, w, { sun, rim, haze, bloom, scene, camera, dt }) => {
      const b = w.ball; let best = 1e9, to = 0;
      for (let n = 0; n < ROUTE.length; n++) { const q = ROUTE[n], d = (q[0] - b.x) ** 2 + (q[2] - b.z) ** 2 + 3 * (q[1] - b.y) ** 2; if (d < best) { best = d; to = q[3]; } }
      const flying = b.fly && w.cat?.st === 'fly'; if (flying) to = 3; if (Math.abs(w.t - last) > 0.5) p = to; last = w.t;
      p += (to - p) * Math.min(1, (dt || 0.016) * 1.4);
      const i = Math.min(6, Math.floor(p)), f = p - i, at = (a) => a[i] + (a[i + 1] - a[i]) * f;
      if (landMat) farMat.color.copy(landMat.color.copy(LAND[i]).lerp(LAND[i + 1], f));
      if (rim) { rim.color.copy(c.copy(RIM[i]).lerp(RIM[i + 1], f)); rim.intensity = at(RIMP); }
      haze.color.copy(c.copy(HAZE[i]).lerp(HAZE[i + 1], f)); haze.far = at(FAR) + (flying ? 16 : 0);
      sun.color.copy(c.copy(SUN[i]).lerp(SUN[i + 1], f)); sun.intensity = at(POW);
      // 飛んでいる間に日が傾き、着いたあとは夜へ移る
      const ramp = (v) => Math.min(1, Math.max(0, v)), ss = (v) => v * v * (3 - 2 * v);
      const k = flying ? ss(ramp(w.cat.t / w.stage.cat.fly * 1.5)) : ramp((p - 2.6) / 0.4) * ramp(1 - (p - 4) / 2);
      DUSK.value = k; lit = flying ? ramp(w.cat.t / w.stage.cat.fly * 1.1) : p > 2.8 ? 1 : 0;
      sun.position.set(-18 + 46 * k, 44 - 31 * k, 10 - 17 * k);
      sun.color.lerp(DUSK_SUN, k); sun.intensity += (4.6 - sun.intensity) * k;
      haze.color.lerp(DUSK_HAZE, k); haze.far += 26 * k;
      if (rim) { rim.color.lerp(DUSK_RIM, k); }
      if (landMat) farMat.color.copy(landMat.color.lerp(DUSK_LAND, k * 0.8));
      if (FIN.k < 0.3) duskSky(scene?.background, k);
      if (scene) scene.environmentIntensity = at(ENV) - 0.24 * k; if (bloom) bloom.strength = at(BLOOM) + 0.1 * k;
      // 飛んでいる間は城を広く見せる
      const fov = flying ? 30 + 17 * Math.sin(Math.min(1, w.cat.t / w.stage.cat.fly) * Math.PI) ** 0.5 : 30;
      if (camera && !FIN.k && Math.abs(camera.fov - fov) > 0.02) { camera.fov += (fov - camera.fov) * 0.08; camera.updateProjectionMatrix(); }
      finale(camera, sun, haze, scene, dt || 0.016);
    };
  })(),
  react(e) {
    if (e.type === 'goal') this.party?.();
    return false;
  },
  build(kit) {
    const { group, anim, world, lv } = kit, clock = { value: 0 }, cat = world.stage?.cat || { x: 21.5, z: 24.2, h: 4, tx: 15.5, tz: 10.5 };
    anim.push((t) => { clock.value = t; });
    still = new Bag(); WIN.length = 0; FIN.art = group; FIN.k = 0;
    land(group); outland(group); upperMoat(group, anim); audience(group, anim); procession(group, anim); forest(group, anim, lv, clock); gate(group, anim); market(group, anim, clock); decals(group); catapult(group, anim, world, cat);
    keep(group, anim, clock, lv); princess(group, anim, clock); dragon(group, anim); hoistFrame(group, anim, world);
    kitchen(group, anim, clock); mouse(group, anim); nightLights(group, anim); hall(group, anim, clock); throne(group, anim, clock, lv.goal, world);
    still.build(group); windows(group, anim, () => lit); longShadows(group, anim);
    this.party = group.userData.party;
  },
};
