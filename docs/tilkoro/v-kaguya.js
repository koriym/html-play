// 竹取物語の見た目。金屏風と絵巻を、金箔と岩絵具で組む
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const TAU = Math.PI * 2, GROUND = -4.5, FACE = Math.PI / 4;
const GOFUN = '#fbf6e8', SHU = '#d8402a', GUNJO = '#1f4fa8', KON = '#122c6e', BYAKUGUN = '#8fc4e0', ROKUSHO = '#3f9b78', SUMI = '#1c1a20', KIN = '#f2c558';
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const clock = { value: 0 }, night = { value: 0 };

// 道の点と、その場所の明るさの段（0 金の昼、1 火の夕、2 青い海、3 宵、4 月夜）
const ROUTE = [[2, 14, 2, 0], [4.5, 13.8, 2, 0], [7.4, 13.1, 2, 0], [10.5, 12.3, 3.5, 0], [11.6, 11.7, 6.4, 0], [11.2, 11.3, 9.4, 0], [11.2, 10.4, 12.4, 0.1], [13, 11, 13, 0.1], [10.5, 7, 12.5, 0.2], [7.2, 6.5, 13.2, 0.3], [5.2, 6.05, 14.8, 0.5], [3.4, 5.6, 17, 0.8], [1.9, 5.3, 19.6, 1], [1.9, 4.9, 23, 1], [1.9, 4.74, 27.4, 1.5], [5, 4.4, 27.5, 1.9], [9, 4, 27.5, 2], [13, 3.4, 27.5, 2], [15.2, 3.2, 27.5, 2.1], [17.8, 3.1, 27.3, 2.2], [20.2, 2.8, 26, 2.4], [21.8, 2.5, 23.8, 2.6], [22.3, 2.1, 19.5, 2.8], [25.5, 2.2, 19, 2.8], [25.5, 5.6, 18.5, 3], [25.4, 5.8, 16, 3.2], [25.5, 6.1, 14, 3.4], [25.6, 6.3, 11, 3.7], [25.6, 9, 8.4, 3.9], [25.6, 11, 5.9, 4]];
// 画面の位置（右、下）と、座標の行き来
const seen = (x, y, z) => [0.7071 * (x - z), 0.4025 * (x + z) - 0.822 * y];
const at = (sx, sy, y) => { const p = (sy + 0.822 * y) / 0.4025, q = sx / 0.7071; return [(p + q) / 2, y, (p - q) / 2]; };

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p, r, s) => { O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s ?? 1); O.updateMatrix(); return O.matrix; };
// 向き a に回してから、先を t だけ下げる
const turn = (p, a, t, s = 1) => { O.position.set(...p); O.rotation.set(0, a, 0); O.rotateX(t); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const put = (g, p, r, s) => g.applyMatrix4(place(p, r, s));
const paintBy = (g, f) => {
  const q = g.index ? g.toNonIndexed() : g, A = q.attributes.position, N = q.attributes.normal, a = new Float32Array(A.count * 3), c = new THREE.Color();
  for (let i = 0; i < A.count; i++) c.set(f(A.getX(i), A.getY(i), A.getZ(i), N.getY(i))).toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups();
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
  return q;
};
const tint = (g, c) => paintBy(g, () => c);
const joined = (list, m) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; return o; };
const many = (g, m, list, live = false) => {
  const o = new THREE.InstancedMesh(g, m, list.length), c = new THREE.Color();
  list.forEach((q, i) => { o.setMatrixAt(i, q.t === undefined ? place(q.p, q.r, q.s) : turn(q.p, q.a, q.t, q.s)); if (q.c) o.setColorAt(i, c.set(q.c)); });
  o.frustumCulled = !live; o.castShadow = o.receiveShadow = true; return o;
};
// 画面の区画ごとに分けた many。見えない区画を描かない
const spread = (g, m, list) => { const cell = {}; for (const q of list) (cell[[Math.floor(0.7071 * (q.p[0] - q.p[2]) / 14), Math.floor(0.4025 * (q.p[0] + q.p[2]) / 12)].join()] ??= []).push(q); return Object.values(cell).map((l) => many(g, m, l)); };
const V3 = (p) => new THREE.Vector3(...p);
const tube = (pts, r, seg = 24, k = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3), closed), seg, r, k, closed);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, k = 12) => new THREE.CylinderGeometry(r0, r1, h, k);
const grid = (nu, nv, f) => { const g = new THREE.PlaneGeometry(1, 1, nu, nv), A = g.attributes.position; for (let i = 0; i < A.count; i++) A.setXYZ(i, ...f(A.getX(i) + 0.5, A.getY(i) + 0.5)); g.computeVertexNormals(); return g; };
const across = (s, u, lift, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const p = s.at(u, i / n); return [p[0], p[1] + lift, p[2]]; });
const along = (s, v, lift, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const p = s.at(i / n, v); return [p[0], p[1] + lift, p[2]]; });
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const FACING = (() => { const b = V3([1, 0.98, 1]).normalize(), x = V3([1, 0, -1]).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b.clone().cross(x), b)); })();

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const pic = (k, size, draw, srgb = true) => once('pic-' + k, () => canvasTex(size, (g, s) => draw(g, s, rng(k.length * 131 + size)), srgb));
// 重なる輪。青海波と龍の鱗に使う
const scales = (g, s, cols, rings) => {
  const R = s / cols / 2;
  for (let j = -2; j < cols * 4 + 2; j++) for (let i = -1; i <= cols; i++) for (const [k, c] of rings) { g.fillStyle = c; g.beginPath(); g.arc((i * 2 + (j & 1 ? 1 : 0)) * R, j * R / 2, R * k, 0, TAU); g.fill(); }
};
// 四角い箔を 8×8 枚、少し重ねて貼る
const leaves = (g, s, r, tone, seam, crack) => {
  const n = 8, q = s / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = tone(r); g.fillRect(i * q, j * q, q + 1, q + 1); g.strokeStyle = seam; g.lineWidth = 1.4;
    for (let k = 0; k < 6; k++) { const x = (i + r()) * q, y = (j + r()) * q; g.globalAlpha = 0.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * q * 0.8, y + (r() - 0.5) * q * 0.8); g.stroke(); g.globalAlpha = 1; }
  }
  for (let i = 0; i <= n; i++) { g.fillStyle = seam; g.fillRect(i * q - 5, 0, 5, s); g.fillRect(0, i * q - 5, s, 5); g.fillStyle = crack; g.fillRect(i * q, 0, 3, s); g.fillRect(0, i * q, s, 3); }
};
const P = {
  gold: () => pic('gold', 1024, (g, s, r) => leaves(g, s, r, () => `hsl(${39 + r() * 6},${80 + r() * 12}%,${59 + r() * 13}%)`, '#fff0bd', '#a4641c')),
  silver: () => pic('silver', 512, (g, s, r) => leaves(g, s, r, () => `hsl(${210 + r() * 20},${12 + r() * 10}%,${74 + r() * 14}%)`, '#ffffff', '#6f7c92')),
  sheen: () => pic('sheen', 512, (g, s, r) => leaves(g, s, r, () => { const l = Math.round(70 + r() * 80); return `rgb(${l},${l},${l})`; }, '#444', '#ddd'), false),
  wave: () => pic('wave', 512, (g, s) => scales(g, s, 2, [[1, '#79aede'], [0.93, '#1d4c9e'], [0.72, '#6ea3d6'], [0.66, '#2258ae'], [0.44, '#8dbbe0'], [0.37, '#2b66ba'], [0.15, '#e9c565']])),
  tatami: () => pic('tatami', 1024, (g, s, r) => {
    g.fillStyle = '#c9d08e'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 5) { g.fillStyle = `rgba(${r() < 0.5 ? '92,104,44' : '246,246,196'},${0.12 + r() * 0.2})`; g.fillRect(0, y, s, 2.4); }
    for (let x = 0; x < s; x += 32) { g.fillStyle = 'rgba(84,92,40,.22)'; g.fillRect(x, 0, 3, s); }
    const bands = ['#7a1f1c', '#d8402a', '#f0a050', GOFUN, '#7cc09a', '#1f6a54', '#17306e'], w = 9;
    for (const x of [0, s / 2 - 63, s / 2, s - 63]) {
      bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(x + (x === 0 || x === s / 2 ? i : 6 - i) * w, 0, w + 1, s); });
      for (let y = 32; y < s; y += 64) { g.fillStyle = '#f7e3a0'; g.beginPath(); g.moveTo(x + 31, y - 22); g.lineTo(x + 46, y); g.lineTo(x + 31, y + 22); g.lineTo(x + 16, y); g.fill(); g.fillStyle = '#a02a1e'; g.beginPath(); g.arc(x + 31, y, 7, 0, TAU); g.fill(); }
    }
  }),
  split: () => pic('split', 512, (g, s, r) => {
    g.fillStyle = '#e9dfa2'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 520; k++) { g.fillStyle = `rgba(${r() < 0.55 ? '255,250,214' : '150,150,70'},${0.1 + r() * 0.26})`; g.fillRect(r() * s, r() * s, 60 + r() * 260, 1 + r() * 2.4); }
    for (const x of [0, s / 2]) { g.fillStyle = 'rgba(116,112,44,.75)'; g.fillRect(x + 6, 0, 7, s); g.fillStyle = 'rgba(255,253,226,.9)'; g.fillRect(x + 14, 0, 9, s); g.fillStyle = 'rgba(120,130,60,.25)'; g.fillRect(x + 23, 0, 26, s); }
  }),
  culm: () => pic('culm', 512, (g, s, r) => {
    g.fillStyle = '#8fc46c'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '206,232,150' : '44,106,58'},${0.07 + r() * 0.16})`; g.fillRect(r() * s, r() * s, 1 + r() * 4, 90 + r() * 300); }
  }),
  moon: () => pic('moon', 1024, (g, s) => {
    const c = s / 2, q = g.createRadialGradient(c * 0.86, c * 0.82, 0, c, c, c); q.addColorStop(0, '#fffbe6'); q.addColorStop(0.7, '#ffefb8'); q.addColorStop(1, '#f2cf78');
    g.clearRect(0, 0, s, s); g.fillStyle = q; g.beginPath(); g.arc(c, c, c - 3, 0, TAU); g.fill();
    g.save(); g.clip(); g.globalAlpha = 0.5; g.fillStyle = '#e3b85e';
    for (const [x, y, a, b, t] of [[0.3, 0.3, 0.13, 0.08, 0.4], [0.22, 0.52, 0.08, 0.14, 0], [0.74, 0.27, 0.12, 0.06, -0.3], [0.8, 0.52, 0.06, 0.1, 0.2], [0.52, 0.16, 0.1, 0.04, 0]]) { g.beginPath(); g.ellipse(x * s, y * s, a * s, b * s, t, 0, TAU); g.fill(); }
    g.globalAlpha = 0.9; g.fillStyle = '#bd8430'; const e = (x, y, a, b, t = 0) => { g.beginPath(); g.ellipse(x * s, y * s, a * s, b * s, t, 0, TAU); g.fill(); };
    e(0.4, 0.62, 0.075, 0.105, -0.2); e(0.45, 0.49, 0.055, 0.045, -0.2); e(0.41, 0.41, 0.017, 0.06, -0.25); e(0.455, 0.405, 0.017, 0.06, 0.05); e(0.335, 0.69, 0.025, 0.025); e(0.5, 0.585, 0.06, 0.018, -0.3);
    g.fillRect(0.545 * s, 0.4 * s, 0.022 * s, 0.24 * s); g.fillRect(0.515 * s, 0.37 * s, 0.085 * s, 0.06 * s); g.beginPath(); g.moveTo(0.5 * s, 0.63 * s); g.lineTo(0.62 * s, 0.63 * s); g.lineTo(0.59 * s, 0.76 * s); g.lineTo(0.53 * s, 0.76 * s); g.fill(); g.restore();
  }),
};

// ───── 材質
const mat = (k, f) => () => once('mat-' + k, f);
const M = {
  gold: mat('gold', () => phys({ map: P.gold(), roughnessMap: P.sheen(), roughness: 1, metalness: 0.72, vertexColors: true, envMapIntensity: 1.15 })),
  silver: mat('silver', () => phys({ map: P.silver(), roughnessMap: P.sheen(), roughness: 0.9, metalness: 0.7, vertexColors: true })),
  plain: mat('plain', () => phys({ color: KIN, metalness: 0.85, roughness: 0.26 })),
  gilt: mat('gilt', () => phys({ metalness: 0.8, roughness: 0.3, vertexColors: true })),
  paint: mat('paint', () => phys({ roughness: 0.78, vertexColors: true, side: THREE.DoubleSide })),
  lacquer: mat('lacquer', () => phys({ color: SHU, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2 })),
  tatami: mat('tatami', () => phys({ map: P.tatami(), bumpMap: P.tatami(), bumpScale: 0.8, roughness: 0.8, vertexColors: true })),
  split: mat('split', () => phys({ map: P.split(), roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3, vertexColors: true })),
  culm: mat('culm', () => phys({ map: P.culm(), roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25, vertexColors: true })),
  water: mat('water', () => phys({ map: P.wave(), roughness: 0.4, metalness: 0.1, vertexColors: true })),
  side: mat('side', () => phys({ color: '#8a2a1a', roughness: 0.42, clearcoat: 0.4 })),
  light: mat('light', () => new THREE.MeshStandardMaterial({ color: '#4a3410', emissive: lin('#ffe08a'), emissiveIntensity: 2.4 })),
};
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\n';
const glsl = (k, vert, frag, set = {}) => once('glsl-' + k, () => new THREE.ShaderMaterial({ uniforms: { t: clock, k: night }, vertexShader: 'uniform float t;varying vec2 q;varying float id;varying vec3 wp;\n' + NOISE + vert, fragmentShader: 'uniform float t,k;varying vec2 q;varying float id;varying vec3 wp;\n' + NOISE + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...set }));
const haloMat = (k, c, a) => glsl('halo-' + k, 'void main(){q=uv;id=0.;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `void main(){float d=length(q-.5)*2.;float a=pow(max(0.,1.-d),2.2)*${a.toFixed(2)};gl_FragColor=vec4(vec3(${lin(c).toArray().map((x) => x.toFixed(3)).join(',')})*a,a);}`, { blending: THREE.AdditiveBlending });
const halo = (k, c, a, r) => { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), haloMat(k, c, a))); o.quaternion.copy(FACING); return o; };

// ───── 部品
const edge = (s, r, c, m, lift = 0.02) => joined([0, 1].map((v) => tint(tube(along(s, v, lift), r, 64, 5), c)), m);
const puffs = (pts, r, m) => many(once('puff', () => tint(ball(1, 10, 7), '#ffffff')), m, pts.map((p, i) => ({ p: [p[0], p[1] - r * 0.62, p[2]], r: [0, i * 1.3, 0], s: [r * (1 + 0.25 * Math.sin(i * 2.1)), r * 0.72, r * (1 + 0.25 * Math.cos(i * 1.7))] })));
const leafGeo = () => once('leaf', () => { const g = new THREE.BufferGeometry(), v = [0, 0, 0, 0.09, 0.03, 0.2, 0, 0.05, 0.5, -0.09, 0.03, 0.2]; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].flatMap((i) => v.slice(i * 3, i * 3 + 3)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2)); g.computeVertexNormals(); return tint(g, '#ffffff'); });
// 節のある竹。長さ 9、下の端が y=0
const culmGeo = () => once('culmGeo', () => { const pts = []; for (let k = 0; k < 12; k++) pts.push(new THREE.Vector2(0.14, k * 0.75 + 0.02), new THREE.Vector2(0.178, k * 0.75 + 0.72)); return paintBy(new THREE.LatheGeometry(pts, 6), (x, y) => ((y / 0.75) % 1 > 0.5 ? '#f6fadc' : '#6f9a54')); });
// 垂れた笹の葉
const sprayGeo = () => once('spray', () => mergeGeometries([-0.75, -0.28, 0.2, 0.68].map((a, i) => leafGeo().clone().applyMatrix4(turn([0, 0, 0], a, 0.3 + 0.2 * (i & 1), [0.5, 1, 1.55 - 0.3 * Math.abs(a)])))));
const pill = (L, R) => { const s = new THREE.Shape(); s.absarc(L / 2, 0, R, -Math.PI / 2, Math.PI / 2); s.absarc(-L / 2, 0, R, Math.PI / 2, Math.PI * 1.5); s.closePath(); return s; };
// 端の丸い帯を重ねた金の雲。長さは画面の横にそろう
const cloudGeo = (p, L, R, r) => {
  const n = 2 + Math.floor(r() * 3), out = [];
  for (let i = 0; i < n; i++) {
    const l = L * (i === (n >> 1) ? 1 : 0.4 + r() * 0.35), a = R * (0.8 + r() * 0.25), g = new THREE.ExtrudeGeometry(pill(l, a), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 1, curveSegments: 3, steps: 1 });
    out.push(put(put(g, [(r() - 0.5) * (L - l) * 0.9, i * 0.09, (i - (n - 1) / 2) * R * 1.35], [-Math.PI / 2, 0, 0]), p, [0, FACE, 0]));
  }
  const g = paintBy(mergeGeometries(out), (x, y, z, ny) => (ny > 0.9 ? '#ffffff' : ny > 0.15 ? '#e2a83a' : '#b98d4c')), Q = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < Q.count; i++) { const u = (Q.getX(i) - Q.getZ(i)) * 0.7071, v = (Q.getX(i) + Q.getZ(i)) * 0.7071; g.attributes.uv.setXY(i, u / 6.4, (N.getY(i) > 0.3 ? v : Q.getY(i)) / 6.4); }
  return g;
};
// 飾りの雲と州浜を置かない所（画面の右・下・横の半分・縦の半分）。月、舟、龍、月の道
const FREE = [[13.9, 2.2, 4.6, 5.2], [-9.5, 19, 3.4, 2.6], [0.4, 20, 4.4, 2.4], [13.9, 14.5, 1.8, 5]];
const taken = (sx, sy, hw, hh) => FREE.some(([a, b, w, h]) => Math.abs(sx - a) < hw + w && Math.abs(sy - b) < hh + h);
const clouds = () => {
  const r = rng(11), list = [], out = [];
  const hides = (sx, sy, d, hw, hh) => ROUTE.some(([x, y, z]) => { const [px, py] = seen(x, y, z); return Math.abs(px - sx) < hw + 3.2 && Math.abs(py - sy) < hh + 2.6 && x + 0.98 * y + z < d + 3; });
  for (let k = 0; k < 2400 && list.length < 36; k++) {
    const sx = -24 + r() * 49, sy = -17 + r() * 39, y = -3.6 + r() * r() * 10, L = 3 + r() * 6.5, R = 0.55 + r() * 0.5, hw = L / 2 + R, hh = R * 1.5, p = at(sx, sy, y);
    if (taken(sx, sy, hw, hh) || hides(sx, sy, p[0] + 0.98 * y + p[2], hw, hh) || list.some((q) => Math.abs(q[0] - sx) < (q[2] + hw) * 0.72 && Math.abs(q[1] - sy) < (q[3] + hh) * 0.95)) continue;
    list.push([sx, sy, hw, hh]); (out[Math.floor((sx + 24) / 16.4) * 3 + Math.floor((sy + 17) / 13)] ||= []).push(cloudGeo(p, L, R, r));
  }
  return out.filter(Boolean);
};
const doll = (robes) => {
  const g = []; robes.forEach((c, i) => g.push(tint(put(new THREE.LatheGeometry([[0.74 - i * 0.075, 0.035 * i], [0.6 - i * 0.07, 0.2 + i * 0.03], [0.32 - i * 0.02, 0.62], [0.2, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 16), [0, 0, -0.06 * (robes.length - i)], [0, 0, 0], [1, 1, 1.18]), c)));
  g.push(tint(put(ball(0.22, 10, 6), [0, 0.86, 0], [0, 0, 0], [1.1, 0.8, 0.85]), robes[robes.length - 1]));
  for (const x of [-1, 1]) robes.slice(-3).forEach((c, i) => g.push(tint(put(new THREE.ConeGeometry(0.21 - i * 0.03, 0.62, 8), [x * 0.27, 0.62 + i * 0.012, 0.16 + i * 0.02], [-0.5, 0, x * 0.42]), c)));
  g.push(tint(put(ball(0.165, 10, 8), [0, 1.16, 0.03]), '#fff1e2'), tint(put(ball(0.185, 10, 8), [0, 1.2, -0.035]), SUMI), tint(tube([[0, 1.2, -0.17], [0, 0.8, -0.36], [0, 0.34, -0.62], [0, 0.06, -0.86]], 0.12, 6, 5), SUMI), tint(put(block(0.05, 0.02, 0.02), [0, 1.11, 0.19]), '#c8302a'));
  g.push(tint(put(new THREE.TorusGeometry(0.15, 0.022, 3, 12), [0, 1.34, 0], [Math.PI / 2, 0, 0]), KIN)); for (let k = -2; k <= 2; k++) g.push(tint(put(new THREE.ConeGeometry(0.03, 0.2 - Math.abs(k) * 0.035, 5), [Math.sin(k * 0.6) * 0.15, 1.44, Math.cos(k * 0.6) * 0.15]), '#ffdf80'));
  return mergeGeometries(g);
};
// 反りのある寄棟の屋根。a・b は軒の半分、R は棟の半分
const roof = (a, b, H, R, c0, c1) => {
  const out = [];
  for (const side of [0, 1, 2, 3]) {
    const g = new THREE.PlaneGeometry(2, 1, 16, 6), A = g.attributes.position, long = !(side & 1), w = long ? a : b, d = long ? b : a, w1 = long ? R : 0.02, d1 = long ? 0.02 : R;
    for (let i = 0; i < A.count; i++) { const s = A.getX(i), t = A.getY(i) + 0.5; A.setXYZ(i, s * mix(w, w1, t), H * t ** 1.5 + 0.2 * s ** 4 * (1 - t) ** 2, mix(d, d1, t)); }
    const q = g.toNonIndexed(); q.computeVertexNormals(); const n = q.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) c.set(Math.floor(i / 6) % 16 & 1 ? c0 : c1).toArray(col, i * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.push(put(q, [0, 0, 0], [0, side * Math.PI / 2, 0]));
  }
  return mergeGeometries(out);
};
// 月の都の楼閣。paint・gilt・glow に部品を足す
const tower = (to, p, scale, w, d, floors) => {
  const X = place(p, [0, FACE, 0], scale).clone(), add = (l, g, c) => l.push(tint(g, c).applyMatrix4(X)); let y = 0, a = w, b = d;
  add(to.paint, put(block(a * 2 + 0.7, 0.4, b * 2 + 0.7), [0, 0.2, 0]), GOFUN); add(to.gilt, put(block(a * 2 + 0.8, 0.09, b * 2 + 0.8), [0, 0.42, 0]), '#ffd070'); y = 0.45;
  for (let f = 0; f < floors; f++) {
    const h = f ? 0.8 : 1.15, n = Math.round(a * 2);
    add(to.paint, put(block(a * 1.7, h, b * 1.5), [0, y + h / 2, 0]), GOFUN); for (let i = 0; i < n; i++) add(to.glow, put(block(a * 1.7 / n - 0.22, h * 0.62, 0.04), [(i + 0.5) / n * a * 1.7 - a * 0.85, y + h * 0.48, b * 0.75 + 0.02]), '#ffffff');
    for (let i = 0; i <= n; i++) add(to.paint, put(pole(0.055, 0.06, h, 8), [(i / n - 0.5) * a * 1.9, y + h / 2, b * 0.92]), SHU); add(to.paint, put(block(a * 1.95, 0.1, 0.12), [0, y + h - 0.04, b * 0.92]), SHU); for (const e of [0.18, 0.32]) add(to.paint, put(block(a * 1.95, 0.04, 0.05), [0, y + e, b * 0.96]), SHU);
    y += h; const H = f === floors - 1 ? 0.95 : 0.42, R = f === floors - 1 ? a * 0.5 : a * 0.75; to.paint.push(put(roof(a * 1.32, b * 1.45, H, R, '#2a8a8c', '#165a78'), [0, y - 0.05, 0]).applyMatrix4(X));
    add(to.gilt, tube(Array.from({ length: 13 }, (_, i) => { const s = i / 6 - 1; return [s * a * 1.32, y - 0.05 + 0.2 * s ** 4, b * 1.45]; }), 0.045, 24, 5), '#ffd070');
    if (f === floors - 1) { add(to.gilt, put(block(R * 2 + 0.1, 0.13, 0.14), [0, y + H, 0]), '#ffd070'); for (const s of [-1, 1]) add(to.gilt, tube([[s * R, y + H, 0], [s * (R + 0.16), y + H + 0.2, 0], [s * (R - 0.02), y + H + 0.42, 0]], 0.06, 8, 5), '#ffd070'); }
    y += H * 0.55; a *= 0.74; b *= 0.74;
  }
};

const SHEET = {}, MOVER = {}, SCENES = [];
// 動かない面は 1 マスを 2 分割で描く(sheetMesh は 3 分割する)。玉の当たりは s.at のままで変わらない
const coarse = (s) => Object.create(s, { nu: { value: Math.ceil(s.nu * 2 / 3) }, nv: { value: Math.ceil(s.nv * 2 / 3) } });

// ───── 飾りの雲と松
Object.assign(P, {
  // 白茶の紙に金の砂子と切り箔
  kumo: () => pic('kumo', 512, (g, s, r) => {
    g.fillStyle = '#f6efdc'; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 420; k++) { const x = r() * s, y = r() * s, a = r() * TAU, l = 10 + r() * 34; g.strokeStyle = r() < 0.5 ? 'rgba(255,252,240,.3)' : 'rgba(190,158,104,.2)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let k = 0; k < 260; k++) { const q = 0.7 + r() ** 3 * 2.4; g.fillStyle = `hsla(${38 + r() * 8},${62 + r() * 20}%,${46 + r() * 16}%,${0.35 + r() * 0.5})`; g.fillRect(r() * s, r() * s, q, q); }
    for (let k = 0; k < 7; k++) { const q = 6 + r() * 12; g.save(); g.translate(r() * s, r() * s); g.rotate(r() * TAU); g.fillStyle = r() < 0.7 ? '#dcae48' : '#f8dc88'; g.fillRect(-q / 2, -q / 2, q, q * (0.7 + r() * 0.5)); g.restore(); }
  }),
  // 松の葉の扇。下の段が上の段の根もとを隠す
  matsu: () => pic('matsu', 512, (g, s) => {
    g.fillStyle = '#1c6450'; g.fillRect(0, 0, s, s); const q = s / 4;
    for (let j = -1; j <= 9; j++) for (let i = -1; i <= 5; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * q, y = (j + 1) * q / 2; g.fillStyle = '#2f8f6a'; g.beginPath(); g.arc(x, y, q * 0.56, Math.PI, TAU); g.fill();
      for (let k = 0; k <= 14; k++) { const a = Math.PI * (1 + k / 14); g.strokeStyle = k & 1 ? '#c8ecc8' : '#124a3a'; g.lineWidth = k & 1 ? 3.5 : 5; g.beginPath(); g.moveTo(x + Math.cos(a) * q * 0.06, y + Math.sin(a) * q * 0.06); g.lineTo(x + Math.cos(a) * q * 0.54, y + Math.sin(a) * q * 0.54); g.stroke(); }
    }
  }),
});
Object.assign(P, {
  silk: () => pic('silk', 1024, (g, s, r) => {
    g.fillStyle = '#eeeeea'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 6) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '170,170,160'},${0.1 + r() * 0.14})`; g.fillRect(0, y, s, 2); }
    for (let x = 0; x < s; x += 6) { g.fillStyle = `rgba(150,150,140,${r() * 0.08})`; g.fillRect(x, 0, 2, s); }
    g.lineCap = 'round';
    for (let k = 0; k < 7; k++) { const x = r() * s, y = (k + 0.5) * s / 5, l = 160 + r() * 200; for (let j = 0; j < 3; j++) { g.strokeStyle = j === 1 ? 'rgba(110,130,120,.4)' : 'rgba(255,255,255,.95)'; g.lineWidth = 9 - j * 2; g.beginPath(); for (let t = 0; t <= 1.001; t += 0.05) g.lineTo(x + t * l + j * 26, y + j * 15 + Math.sin(t * TAU) * 13); g.stroke(); } }
  }),
  swell: () => pic('swell', 512, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (const [k, v] of [[0, 255], [0.45, 210], [0.75, 80], [1, 0]]) q.addColorStop(k, `rgb(${v},${v},${v})`); g.fillStyle = q; g.fillRect(0, 0, s, s); }, false),
});
Object.assign(M, {
  land: mat('land', () => phys({ map: P.silk(), roughness: 0.92, vertexColors: true })),
  kumo: mat('kumo', () => phys({ map: P.kumo(), emissiveMap: P.kumo(), emissive: '#ffffff', emissiveIntensity: 0.16, roughness: 0.8, metalness: 0.04, vertexColors: true })),
  matsu: mat('matsu', () => phys({ map: P.matsu(), roughness: 0.8, vertexColors: true })),
});
const pineWood = () => once('pineWood', () => mergeGeometries([[[[0, 0, 0], [0.2, 0.5, 0.05], [-0.12, 1.05, 0], [0.16, 1.9, 0]], 0.1], [[[0, 0.85, 0], [0.5, 1.2, 0.1], [0.95, 1.3, 0.1]], 0.06], [[[0, 0.6, 0], [-0.5, 0.95, 0.15], [-0.85, 1, 0.2]], 0.06]].map(([p, q]) => tint(tube(p, q, 4, 4), '#6b4226'))));
const pineTop = () => once('pineTop', () => mergeGeometries([[0.15, 1.95, 0, 0.95], [-0.5, 1.6, 0.1, 0.7], [0.75, 1.5, 0.1, 0.75], [1, 1.15, 0.25, 0.55], [-0.9, 1.1, 0.25, 0.62]].map(([x, y, z, w]) => {
  const g = new THREE.SphereGeometry(1, 10, 3, 0, TAU, 0, Math.PI * 0.62), A = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < A.count; i++) { const X = A.getX(i), Y = A.getY(i), Z = A.getZ(i), k = w * (1 - 0.13 * Math.abs(Math.sin(Math.atan2(Z, X) * 3.5))); A.setXYZ(i, x + X * k, y + Y * w * 0.42, z + Z * k * 0.8); U.setXY(i, X * w * 0.32 + x, Y * w * 0.2 - Z * w * 0.3 + y); }
  g.computeVertexNormals(); return paintBy(g, (_, Y) => (Y > y + w * 0.08 ? '#ffffff' : '#7fa898'));
})));

// ───── 竹林と、割り竹の樋
SHEET.vine = (s, kit) => {
  const g = sheetMesh(s, M.split(), M.culm(), kit.anim, 0.16, (u, v) => (Math.abs(v - 0.5) > 0.4 ? '#cfe0a0' : '#ffffff'));
  g.add(edge(s, 0.095, '#2f5a30', M.paint()));
  const knots = [], legs = [], ties = [];
  for (let k = 0; k < 9; k++) knots.push(tint(tube(across(s, 0.04 + k * 0.115, -0.13), 0.085, 14, 6), '#5f9a4a'));
  for (const u of [0.2, 0.42, 0.64, 0.86]) for (const v of [0, 1]) { const p = s.at(u, v), q = s.at(u, 0.5), x = p[0] + (p[0] - q[0]) * 0.14, z = p[2] + (p[2] - q[2]) * 0.14; legs.push({ p: [x, GROUND, z], r: [0, u * 9, 0], s: [0.8, (p[1] + 0.25 - GROUND) / 9, 0.8], c: '#a8d080' }); ties.push({ p: [x, p[1] - 0.14, z], r: [Math.PI / 2, 0, 0], s: 1 }); }
  g.add(joined(knots, M.culm()), many(culmGeo(), M.culm(), legs), many(new THREE.TorusGeometry(0.15, 0.045, 5, 12), M.lacquer(), ties));
  return g;
};
SCENES.push(({ add, anim }) => {
  const r = rng(4), G = ['#c4e49a', '#94c878', '#74b066', '#dcecae', '#58985e'], L = ['#7cc48a', '#3f9b68', '#a8d8a0', '#2a7a58', '#d8e08a'], stand = [[], []], leaf = [[], []];
  const grow = (i, x, z, h) => { const w = 0.85 + r() * 0.6, a = r() * 0.07, b = r() * 6; stand[i].push({ p: [x, GROUND - 0.2, z], r: [a * Math.cos(b), b, a * Math.sin(b)], s: [w, h / 9, w], c: G[Math.floor(r() * 5)] }); for (let k = 0; k < 10; k++) { const c = r() * TAU, q = 0.3 + r() * 0.9; leaf[i].push({ p: [x + Math.cos(c) * q, GROUND + h * (0.5 + r() * 0.5), z + Math.sin(c) * q], a: Math.PI / 2 - c, t: 0.35 + r() * 0.6, s: 1.35 + r() * 1.1, c: L[Math.floor(r() * 5)] }); } };
  for (let k = 0; k < 66; k++) { const q = (-11.5 + r() * 23) / 0.7071, p = -13 + r() * 10.5; grow(0, (p + q) / 2, (p - q) / 2, 19 + r() * 7); }
  for (let k = 0; k < 13; k++) { const q = (-5.4 - r() * 5) / 0.7071, p = -1 + r() * 7; grow(1, (p + q) / 2, (p - q) / 2, 17 + r() * 5); }
  const grove = new THREE.Group();
  for (const i of [0, 1]) for (const k of [0, 1, 2]) { // 横に3つの束に分け、見えない束を描かない
    const part = (list) => list.filter(({ p }) => Math.min(2, Math.max(0, Math.floor((p[0] - p[2]) / 11 + 1.5))) === k), s = part(stand[i]), l = part(leaf[i]);
    if (s.length) { const o = many(culmGeo(), M.culm(), s); grove.add(o); }
    if (l.length) { const o = many(sprayGeo(), M.paint(), l); o.castShadow = false; grove.add(o); }
  }
  // 月を宿した節。ところどころの竹が淡く光る
  const nodes = [], gr = rng(21);
  for (const i of [0, 1]) for (const q of stand[i]) if (gr() < 0.36) { const h = q.s[1] * 9, y = GROUND - 0.2 + h * (0.5 + gr() * 0.34); nodes.push([q.p[0] - (y - q.p[1]) * q.r[2], y, q.p[2] + (y - q.p[1]) * q.r[0], q.s[0]]); }
  grove.add(many(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 8, 1, true), M.light(), nodes.map(([x, y, z, w]) => ({ p: [x, y, z], s: [w, 1, w] }))));
  for (const [x, y, z] of nodes) { const o = halo('node', '#e8ff9a', 0.5, 0.95); o.position.set(x + 0.25, y + 0.25, z + 0.25); grove.add(o); }
  // 葉の間から差す月の光と、立ちのぼる光の粒
  const shaft = glsl('shaft', 'void main(){q=uv;id=0.;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'void main(){float a=pow(max(0.,1.-abs(q.x-.5)*2.),1.6)*smoothstep(0.,.45,q.y)*smoothstep(1.,.75,q.y)*(.42+.1*sin(t*.7+wp.x*2.));gl_FragColor=vec4(vec3(.72,.95,1.)*a,a);}', { blending: THREE.AdditiveBlending });
  for (const [sx, sy, w, l] of [[-6.5, -11.5, 1.7, 13], [-3.4, -12.5, 0.8, 11], [3.6, -12, 2.1, 14], [6.8, -10.5, 1, 12], [8.6, -9, 1.5, 11]]) { const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(w, l), shaft)); o.position.set(...at(sx, sy, 19)); o.quaternion.copy(FACING).multiply(new THREE.Quaternion().setFromAxisAngle(V3([0, 0, 1]), -0.42)); grove.add(o); }
  const motes = fx(new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 6), glsl('mote', 'void main(){q=uv;id=float(gl_InstanceID);vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float f=fract(h(vec2(id,1.))+t*(.05+.05*h(vec2(id,2.))));vec3 c=o+vec3(sin(t*.8+id)*.25,f*3.2,cos(t*.6+id*1.7)*.25);wp=vec3(sin(f*3.14159)*(.6+.4*sin(t*3.+id*2.)));vec4 m=viewMatrix*vec4(c,1.);gl_Position=projectionMatrix*(m+vec4(position.xy*(.6+h(vec2(id,3.))),0.,0.));}', 'void main(){float a=clamp(wp.x,0.,1.);gl_FragColor=vec4(vec3(1.25,1.15,.55)*a,a);}', { blending: THREE.AdditiveBlending }), 110));
  for (let i = 0; i < 110; i++) motes.setMatrixAt(i, place(i < 45 ? [0.72 + (gr() - 0.5) * 2.2, 14.2 + gr() * 1.4, 0.72 + (gr() - 0.5) * 2.2] : at((gr() - 0.5) * 17, -13 + gr() * 9, 11 + gr() * 7))); motes.frustumCulled = false; grove.add(motes);
  // 竹の間に残る有明の月
  const ariake = fx(new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ map: P.moon(), color: '#eef6ff', transparent: true, opacity: 0.85, fog: false, depthWrite: false }))), ring = halo('ariake', '#cfe8ff', 0.5, 3.4);
  ariake.quaternion.copy(FACING); ariake.position.set(...at(5.7, -12.9, 21)); ring.position.set(...at(5.7, -12.9, 20.7)); grove.add(ring, ariake);
  // 竹林は霞で見えない先の場所では描かない
  add(grove); anim.push(() => { grove.visible = night.value < 2.4; });
  // 根もと光る竹
  const shine = []; for (let k = 0; k < 1; k++) shine.push(tint(put(pole(0.27, 0.28, 0.95, 18), [0.72, 14 + k + 0.5, 0.72]), k ? '#a8dc88' : '#ffffff'), tint(put(pole(0.32, 0.32, 0.06, 18), [0.72, 14 + k + 0.99, 0.72]), '#f6f8d8'));
  const lit = shine.shift(), glow = halo('shine', '#ffe08a', 0.95, 1.9); glow.position.set(0.95, 14.6, 0.95); const hime = joined([put(doll(['#8a2a1a', '#f0a050', '#f0a0c0']), [0.72, 14.98, 0.72], [0, FACE, 0], 0.5)], M.paint());
  const lip = joined([tint(put(new THREE.TorusGeometry(0.29, 0.05, 6, 24), [0.72, 15, 0.72], [Math.PI / 2, 0, 0]), '#eaf6b0')], M.culm());
  glow.position.set(0.55, 15.3, 0.55); const wide = halo('shine2', '#f4ffa8', 0.42, 4.2); wide.position.set(0.5, 15, 0.5); add(new THREE.Mesh(lit, M.light()), lip, hime, glow, wide); anim.push(() => { wide.visible = night.value < 2.4; }); anim.push((t) => glow.scale.setScalar(1 + 0.09 * Math.sin(t * 2.2)));
});

// ───── 仏の御石の鉢
Object.assign(P, { bowl: () => pic('bowl', 256, (g, s) => {
  g.fillStyle = '#1b1e29'; g.fillRect(0, 0, s, s); g.fillStyle = '#e9b84c'; g.fillRect(0, 0, 9, s); g.fillRect(0, 0, s, 9); g.strokeStyle = 'rgba(233,190,98,.8)'; g.lineWidth = 4;
  for (let k = 0; k < 8; k++) { g.save(); g.translate(s / 2 + 4, s / 2 + 4); g.rotate(k * TAU / 8); g.beginPath(); g.ellipse(0, -34, 11, 24, 0, 0, TAU); g.stroke(); g.restore(); }
}) });
Object.assign(M, {
  bowl: mat('bowl', () => phys({ map: P.bowl(), roughness: 0.2, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true, envMapIntensity: 1.2 })),
  stone: mat('stone', () => phys({ color: '#20232f', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide })),
  shell: mat('shell', () => phys({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true })),
});
SHEET.bowl = (s, kit) => {
  const g = sheetMesh(s, M.bowl(), M.stone(), kit.anim, 0.12, (u, v) => (v < 0.12 ? '#8fb0ff' : '#ffffff')), G = g.children[0].geometry, W = s.nu * 3 + 1, H = s.nv * 3, c = [11.2, 12.4];
  for (let n = 0; n < G.attributes.uv.count; n++) G.attributes.uv.setXY(n, (n % W) / (W - 1) * 16, Math.floor(n / W) / H * 5);
  const ring = (v, n, lift) => Array.from({ length: n }, (_, i) => { const p = s.at(i / n, v); return [p[0], p[1] + lift, p[2]]; });
  g.add(joined([tint(tube(ring(1, 72, 0.02), 0.11, 110, 8, true), KIN), tint(tube(ring(0, 32, 0.01), 0.08, 50, 7, true), '#ffe9a0')], M.gilt()));
  const shell = new THREE.Mesh(new THREE.LatheGeometry([[1, 9.62], [1.9, 9.66], [2.7, 10.02], [3.18, 10.5], [3.4, 10.95]].map(([x, y]) => new THREE.Vector2(x, y)), 48), M.stone()); shell.position.set(c[0], 0, c[1]); shell.castShadow = true; g.add(shell); // これより下へ張り出すと銀の板の玉が隠れる
  const list = []; for (let row = 0; row < 2; row++) for (let i = 0; i < 22; i++) { const a = (i + row / 2) / 22 * TAU, q = row ? 2.72 : 3.16; O.position.set(c[0] + Math.cos(a) * q, row ? 9.86 : 10.34, c[1] + Math.sin(a) * q); O.rotation.set(0, Math.PI / 2 - a, 0); O.rotateX(row ? 0.95 : 0.62); O.scale.setScalar(row ? 0.86 : 1); O.updateMatrix(); list.push([O.matrix.clone(), row ? '#e58fa0' : '#f6c9c4']); }
  const lotus = new THREE.InstancedMesh(tint(put(ball(1, 10, 6), [0, 0, 0], [0, 0, 0], [0.36, 0.52, 0.12]), '#ffffff'), M.shell(), list.length); list.forEach(([m, k], i) => { lotus.setMatrixAt(i, m); lotus.setColorAt(i, new THREE.Color(k)); }); lotus.castShadow = true; g.add(lotus);
  return g;
};
SCENES.push(({ add, anim }) => { // 蛍
  const n = 22, bugs = many(ball(0.05, 6, 5), M.light(), Array.from({ length: n }, () => ({ p: [0, 0, 0] })), true); bugs.castShadow = false; add(bugs);
  anim.push((t) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + t * (0.18 + (i % 5) * 0.05), q = 3.2 + (i % 7) * 0.42; bugs.setMatrixAt(i, place([11.2 + Math.cos(a) * q, 11.6 + Math.sin(t * 0.7 + i * 1.9) * 0.9, 12.4 + Math.sin(a) * q], null, Math.max(0.1, 0.6 + 0.6 * Math.sin(t * 2 + i * 2.3)))); } bugs.instanceMatrix.needsUpdate = true; });
});

// ───── 蓬莱の玉の枝
Object.assign(M, { pearl: mat('pearl', () => phys({ color: '#fffaf2', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.9, iridescenceIOR: 1.5, sheen: 0.4, emissive: '#fff2e0', emissiveIntensity: 0.14 })) });
SHEET.branch = (s, kit) => {
  const silver = lin('#dfe6f2'), gold = lin('#ffffff'), c = new THREE.Color(), r = rng(5), twigs = [], pearls = [], leafs = [];
  const g = sheetMesh(s, M.silver(), M.plain(), kit.anim, 0.26, (u, v) => c.copy(silver).multiplyScalar((Math.floor(u * 28) & 1 ? 0.84 : 1.04) * (Math.abs(v - 0.5) > 0.42 ? 0.66 : 1)));
  const grow = (p, d, len, up, gauge) => {
    const e = [p[0] + d[0] * len, p[1] + up, p[2] + d[1] * len]; twigs.push(tint(tube([p, [p[0] + d[0] * len * 0.55, p[1] + up * 0.25, p[2] + d[1] * len * 0.55], e], gauge, 7, 5), '#e8b440')); pearls.push({ p: [e[0], e[1] + 0.1, e[2]], s: 0.2 + r() * 0.14 });
    for (let k = 0; k < 4; k++) { const q = 0.35 + k * 0.17, a = r() * TAU; leafs.push({ p: [mix(p[0], e[0], q) + Math.cos(a) * 0.13, mix(p[1], e[1], q * q) + 0.06, mix(p[2], e[2], q) + Math.sin(a) * 0.13], r: [-0.5 - r() * 0.6, a, r() * 0.5], s: 0.9 + r() * 0.7, c: r() < 0.6 ? '#ffd35e' : '#6fd0a0' }); }
    return e;
  };
  for (let k = 0; k < 22; k++) {
    const u = 0.07 + k * 0.042, p = s.at(u, k & 1), q = s.at(u, 0.5), l = Math.hypot(p[0] - q[0], p[2] - q[2]), dx = (p[0] - q[0]) / l, dz = (p[2] - q[2]) / l, front = dx + dz > 0, t = (r() - 0.5) * 0.9, d = [dx * Math.cos(t) - dz * Math.sin(t), dx * Math.sin(t) + dz * Math.cos(t)], f = k & 2 ? 1 : -1;
    const e = grow(p, d, 0.9 + r() * 1, front ? -0.5 - r() * 0.5 : 0.5 + r() * 1.1, 0.06); if (!front || r() < 0.6) grow(e, [d[1] * f, -d[0] * f], 0.6 + r() * 0.5, front ? -0.3 : 0.45, 0.045);
  }
  const o = many(leafGeo(), M.gilt(), leafs); o.castShadow = false;
  const hue = ['#ffffff', '#ffc4d8', '#bff0e8', '#ffffff', '#cfd4ff']; g.add(edge(s, 0.1, '#2447a0', M.paint()), joined(twigs, M.gilt()), many(ball(1, 9, 6), M.pearl(), pearls.map((q, i) => ({ ...q, c: hue[i % 5] }))), o); return g;
};
const squash = (m, w) => { const a = w.t - m.hit; return a >= 0 && a < 1 ? Math.sin(30 * a) * Math.exp(-8 * a) * 0.25 : 0; };
MOVER.pearl = (m, kit) => {
  const g = new THREE.Group(), o = new THREE.Mesh(ball(1, 24, 16), M.pearl()), cup = joined([...Array(6)].map((_, i) => { const a = i / 6 * TAU; return tint(put(ball(1, 8, 6), [Math.cos(a) * m.r * 0.72, 0.1, Math.sin(a) * m.r * 0.72], [0, -a, 0.7], [0.24, 0.05, 0.14]), '#ffd35e'); }), M.gilt());
  o.castShadow = o.receiveShadow = true; cup.castShadow = false; o.position.y = m.r * 0.95; g.add(o, cup); g.position.set(m.px, m.py, m.pz);
  kit.anim.push((t, w) => { const k = squash(m, w); o.scale.set(m.r * (1.05 + k), m.r * 1.05 * (1 - k), m.r * (1.05 + k)); }); return g;
};

// ───── 火鼠の皮衣。緋の地に金の菱、紺青の毛の先が金に光る
Object.assign(P, {
  fur: () => pic('fur', 512, (g, s) => {
    g.fillStyle = '#5e0619'; g.fillRect(0, 0, s, s); const q = s / 4;
    const dia = (x, y, a, c, w) => { g.beginPath(); g.moveTo(x, y - a); g.lineTo(x + a, y); g.lineTo(x, y + a); g.lineTo(x - a, y); g.closePath(); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) for (const h of [0, 0.5]) {
      const x = (i + h) * q, y = (j + h) * q; dia(x, y, q * 0.36, h ? '#8a0a1c' : '#380518'); dia(x, y, q * 0.36, '#a8702a', 3); dia(x, y, q * 0.5, '#cf9630', 6);
      if (!h) { for (const [k, c] of [[1, '#f0b43c'], [0.74, '#e0331c'], [0.4, '#ffd98a']]) { const a = q * 0.17 * k, Y = y + q * 0.05; g.fillStyle = c; g.beginPath(); g.moveTo(x + a * 0.25, Y - a * 1.75); g.quadraticCurveTo(x + a * 0.35, Y - a * 0.9, x + a, Y); g.arc(x, Y, a, 0, Math.PI); g.quadraticCurveTo(x - a * 0.9, Y - a * 0.9, x + a * 0.25, Y - a * 1.75); g.fill(); } continue; }
      g.fillStyle = '#d8a040'; for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { g.beginPath(); g.ellipse(x + a * q * 0.14, y + b * q * 0.14, a ? q * 0.11 : q * 0.06, a ? q * 0.06 : q * 0.11, 0, 0, TAU); g.fill(); } dia(x, y, q * 0.05, '#f0c860');
    }
  }),
  hair: () => pic('hair', 256, (g, s, r) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); for (let k = 0; k < 5200; k++) { const l = Math.round(r() ** 0.6 * 255); g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(r() * s, r() * s, 2.6, 2.6); } }, false),
});
Object.assign(M, {
  fur: mat('fur', () => phys({ map: P.fur(), roughness: 0.42, metalness: 0.2, sheen: 0.3, sheenColor: '#ff3a3a', vertexColors: true })),
  scarlet: mat('scarlet', () => phys({ color: '#b8281c', roughness: 0.6, side: THREE.DoubleSide })),
  pile: mat('pile', () => { // ふちだけに生える毛。面を重ねて描く
    const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    m.onBeforeCompile = (h) => {
      h.uniforms.uHair = { value: P.hair() }; h.uniforms.uT = clock;
      h.vertexShader = 'uniform float uT;attribute float aRim;varying float vH;varying float vR;varying vec2 vF;\n' + h.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vH=(float(gl_InstanceID)+1.)/10.;vF=uv;vR=aRim;
        transformed+=normalize(normal)*vH*.34+vec3(sin(uT*1.9+position.x*1.6+position.z*.8),-.4,cos(uT*1.4+position.z*1.9))*.1*vH*vH;`);
      h.fragmentShader = 'uniform sampler2D uHair;varying float vH;varying float vR;varying vec2 vF;\n' + h.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        if(vR>.62-.3*vH||texture2D(uHair,vF*1.8).r<vH*.86+.08)discard;
        diffuseColor.rgb=mix(vec3(.02,.045,.22),vec3(1.,.62,.16),smoothstep(.35,1.,vH));`);
    };
    return m;
  }),
});
const flameMat = () => glsl('flame', 'void main(){q=uv;id=float(gl_InstanceID);wp=position;vec3 p=position;p.x+=sin(t*3.+id*1.7+uv.y*3.)*.12*uv.y;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}',
  `void main(){float w=1.-abs(q.x*2.-1.),n=vn(vec2(q.x*3.+id*7.3,q.y*2.4-t*1.9))+.5*vn(vec2(q.x*8.+id*3.1,q.y*4.6-t*3.2));float f=w*1.7+n*.85-q.y*1.95-.3;if(f<0.)discard;
   vec3 c=f<.09?vec3(.34,.01,.02):f<.4?vec3(.95,.07,.015):f<.72?vec3(1.,.26,.02):f<1.02?vec3(1.15,.6,.08):vec3(1.5,1.25,.62);gl_FragColor=vec4(c,smoothstep(0.,.05,f)*.94);}`, {});
SHEET.fur = (s, kit) => {
  const g = sheetMesh(s, M.fur(), M.scarlet(), kit.anim, 0.14, (u, v) => (Math.abs(v - 0.5) > 0.42 ? '#ff9a78' : '#ffffff')), G = g.children[0].geometry, W = s.nu + 1, n = G.attributes.position.count, rim = new Float32Array(n);
  for (let k = 0; k < n; k++) { const u = (k % W) / s.nu, v = Math.floor(k / W) / s.nv; rim[k] = Math.min(u * 7, (1 - u) * 7, v * 6.4, (1 - v) * 6.4); } G.setAttribute('aRim', new THREE.BufferAttribute(rim, 1));
  const pile = new THREE.InstancedMesh(G, M.pile(), 10); for (let i = 0; i < 10; i++) pile.setMatrixAt(i, place([0, 0, 0])); g.add(pile);
  const list = [], r = rng(9), lick = (x, y, z, w, h) => { O.position.set(x, y + h / 2, z); O.rotation.set(0, FACE, 0); O.rotateX(-0.3); O.scale.set(w, h, 1); O.updateMatrix(); list.push(O.matrix.clone()); };
  for (let k = 0; k < 16; k++) { const u = k / 15; lick(-1.5, 5.5 - 0.5 * u, 19.3 + 7.1 * u, 0.8 + r() * 0.5, 0.9 + r() * 0.9); lick(5.35, 4.45 - 0.5 * u, 19.4 + 7.1 * u, 0.9 + r() * 0.4, 0.9 + r() * 0.35); }
  for (const x of [-1, -0.3, 0.3, 4.9]) lick(x, 5.5, 19.15, 0.9, 1 + r() * 0.6); for (const x of [-1.3, -0.7]) lick(x, 3.95, 26.65, 0.9, 1);
  const fire = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 1, 6), flameMat(), list.length)); list.forEach((m, i) => fire.setMatrixAt(i, m)); g.add(fire); return g;
};

// ───── 龍の頸の玉。荒海と、金の龍
Object.assign(P, {
  sand: () => pic('sand', 512, (g, s) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, s, s); for (let k = 0; k < 20; k++) for (const [d, c] of [[0, 'rgba(150,126,86,.62)'], [6, 'rgba(255,255,246,.95)']]) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, (k + 0.5) * s / 20 + d + Math.sin(x / s * TAU * 2) * 12); g.stroke(); } }),
  sea: () => pic('sea', 1024, (g, s) => {
    const q = g.createLinearGradient(0, 0, s, 0); for (const [k, c] of [[0, '#3d86cc'], [0.14, '#8fc4e0'], [0.25, '#cfe8f0'], [0.31, '#3f86cc'], [0.45, '#2560b6'], [0.72, '#123488'], [0.88, '#2057ac'], [1, '#3d86cc']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 20; k++) { if (k > 3 && k < 7) continue; g.strokeStyle = k & 1 ? 'rgba(14,34,104,.62)' : 'rgba(206,232,242,.6)'; g.lineWidth = k & 1 ? 9 : 5; g.beginPath(); for (let y = 0; y <= s; y += 16) g.lineTo((k + 0.5) / 20 * s + Math.sin(y / s * TAU * 3 + k * 0.7) * 12, y); g.stroke(); }
    const n = 9, h = s / n, arc = (x, y, a) => { g.beginPath(); g.arc(x, y, a, -Math.PI / 2, Math.PI / 2); g.fill(); };
    for (let i = -1; i <= n; i++) { const y = (i + 0.5) * h, x = s * 0.265; g.fillStyle = KON; arc(x + 6, y, h * 0.6); g.fillStyle = '#fffdf6'; arc(x, y, h * 0.55); for (const [dx, dy, a] of [[0.62, -0.26, 0.13], [0.7, 0.05, 0.15], [0.6, 0.32, 0.12], [0.95, -0.12, 0.07], [0.98, 0.26, 0.06]]) { g.beginPath(); g.arc(x + dx * h, y + dy * h, a * h, 0, TAU); g.fill(); } }
    g.fillStyle = '#fffdf6'; g.fillRect(s * 0.2, 0, s * 0.07, s); g.strokeStyle = 'rgba(70,130,190,.75)'; g.lineWidth = 5; for (const x of [0.215, 0.24]) { g.beginPath(); for (let y = 0; y <= s; y += 8) g.lineTo(x * s + Math.sin(y / s * TAU * n) * 7, y); g.stroke(); }
  }),
  surf: () => pic('surf', 512, (g, s) => {
    const q = g.createLinearGradient(0, s, 0, 0); for (const [k, c] of [[0, KON], [0.35, GUNJO], [0.62, '#4f94d2'], [0.78, BYAKUGUN], [0.84, '#fffdf6'], [1, '#fffdf6']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, s, s);
    for (let k = 0; k < 9; k++) { g.strokeStyle = k & 1 ? 'rgba(232,242,246,.75)' : 'rgba(14,34,104,.6)'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, s * (0.98 - k * 0.075) - Math.sin(x / s * TAU - 0.6) * s * 0.05 * (1 + k * 0.25)); g.stroke(); }
  }),
  scale: () => pic('scale', 512, (g, s) => scales(g, s, 4, [[1, '#fff2b8'], [0.9, '#7a3f10'], [0.76, '#d08a26'], [0.54, '#f0bc46'], [0.26, '#fff0b4']])),
});
Object.assign(M, {
  sand: mat('sand', () => phys({ map: P.sand(), bumpMap: P.sand(), bumpScale: 1.6, roughness: 0.9, vertexColors: true })),
  sea: mat('sea', () => phys({ map: P.sea(), roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.12, vertexColors: true })),
  deep: mat('deep', () => phys({ color: '#17409a', roughness: 0.3, side: THREE.DoubleSide })),
  surf: mat('surf', () => phys({ map: P.surf(), roughness: 0.55, side: THREE.DoubleSide, vertexColors: true })),
  scale: mat('scale', () => phys({ map: P.scale(), bumpMap: P.scale(), bumpScale: 1.4, emissiveMap: P.scale(), emissive: '#ffffff', emissiveIntensity: 0.16, roughness: 0.3, metalness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.2, vertexColors: true })),
  belly: mat('belly', () => phys({ color: '#c8402a', roughness: 0.5, side: THREE.DoubleSide })),
});
SHEET.sea = (s, kit) => {
  const g = sheetMesh(s, M.sea(), M.deep(), kit.anim, 0.5, (u, v) => (Math.abs(v - 0.5) > 0.44 ? '#ff4a30' : '#ffffff')), G = g.children[0].geometry, W = s.nu + 1;
  for (let n = 0; n < G.attributes.uv.count; n++) G.attributes.uv.setXY(n, (n % W) / s.nu * 11.6 / 4, (Math.floor(n / W) / s.nv - 0.5) * 5.2 / 4);
  kit.anim.push((t, w) => { M.sea().map.offset.x = -((2.2 * w.t) / TAU % 1); }); return g;
};
const JADE = '#2f9a78', wrap = (g, a, b) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * a, U.getY(i) * b); return g; };
SHEET.dragon = (s, kit) => {
  const n = 34, g = sheetMesh(s, M.scale(), M.belly(), kit.anim, 0.5, (u, v) => (Math.abs(v - 0.5) > 0.4 ? '#fff0c0' : Math.abs(v - 0.5) < 0.09 ? '#ffffff' : '#ffe2a0')), fins = new THREE.InstancedMesh(tint(new THREE.ConeGeometry(0.2, 0.62, 4), '#ffffff'), M.paint(), n * 2), c = new THREE.Color(), spots = [];
  fins.frustumCulled = false; fins.castShadow = true;
  for (let k = 0; k < n; k++) for (const v of [0, 1]) { const u = (k + 0.5) / n, p = s.at(u, v), q = s.at(u, 0.5); fins.setColorAt(spots.length, c.set(k & 1 ? '#ff7a3c' : JADE)); spots.push([u, v, p, Math.atan2(p[0] - q[0], p[2] - q[2])]); }
  kit.anim.push((t, w) => { spots.forEach(([u, v, p, a], i) => { O.position.set(p[0] + Math.sin(a) * 0.1, p[1] + s.move(w.t, u, v) + 0.02, p[2] + Math.cos(a) * 0.1); O.rotation.set(0, a, 0); O.rotateX(1.05); O.scale.set(0.7, 1, 1); O.updateMatrix(); fins.setMatrixAt(i, O.matrix); }); fins.instanceMatrix.needsUpdate = true; });
  g.add(fins); return g;
};
const surfShape = (n, w, h, base) => { // 巻いた波がしらを横に n 個
  const s = new THREE.Shape(); s.moveTo(0, -base); s.lineTo(0, 0);
  for (let i = 0; i < n; i++) { const b = (...q) => s.bezierCurveTo(...q.map((v, k) => (k & 1 ? v * h : (i + v) * w))); b(0.3, 0.05, 0.42, 0.95, 0.78, 1); b(1.02, 1.02, 1.12, 0.74, 1.0, 0.56); b(0.99, 0.72, 0.84, 0.78, 0.76, 0.58); b(0.7, 0.32, 0.86, 0.06, 1, 0); }
  s.lineTo(n * w, -base); s.closePath(); return s;
};
// 波がしらの板。ry は向き、rz は傾き
const board = ({ add, anim }, n, w, h, base, [x, y, z], k, ry = 0, rz = -0.128, rows = [[0, 0, 0]]) => {
  const one = tint(new THREE.ExtrudeGeometry(surfShape(n, w, h, base), { depth: 0.12, bevelEnabled: false, curveSegments: 7 }), '#ffffff'), A = one.attributes.position; for (let i = 0; i < A.count; i++) one.attributes.uv.setXY(i, A.getX(i) / w, A.getY(i) < 0 ? 0.25 * (1 + A.getY(i) / base) : 0.25 + 0.75 * A.getY(i) / h);
  const g = mergeGeometries(rows.map((d) => one.clone().translate(...d))), o = new THREE.Mesh(g, M.surf()); o.castShadow = o.receiveShadow = true; o.rotation.set(0, ry, rz); add(o);
  anim.push((t) => { const d = Math.sin(t * 0.9 + k) * 0.45; o.position.set(x + d * Math.cos(ry), y + Math.cos(t * 1.3 + k) * 0.12, z - d * Math.sin(ry)); });
};
SCENES.push((kit) => {
  const down = (n, dy, dz) => Array.from({ length: n }, (_, i) => [i & 1 ? -0.6 : 0, -dy * i, dz * i]);
  
  board(kit, 5, 2.1, 0.8, 2.6, [3.2, 1.6, 31.6], 1, 0, -0.128, down(1, 2.6, 1.7));
  
});
SCENES.push(({ add, anim }) => { // 巣の後ろへ首をもたげる龍と、海を縫う胴
  const head = new THREE.Group(), D = [], ivory = '#fff0c4', dg = (o, p, q, s, k) => D.push(tint(put(o, p, q, s), k));
  const hide = joined([tint(wrap(put(ball(1, 22, 16), [0, 0, 0], null, [0.74, 0.62, 0.82]), 2, 1), '#ffffff'), tint(wrap(put(ball(1, 20, 14), [0, -0.1, 0.84], null, [0.52, 0.36, 0.72]), 2, 1), '#fff2c8'), tint(wrap(tube([[0, -0.1, -0.35], [-0.5, -1, -1], [-1.1, -2.2, -0.9], [-0.7, -3.8, -0.5], [0.5, -5.2, -0.4], [0.4, -7.5, 0]], 0.6, 44, 16), 5, 2), '#ffffff')], M.scale());
  dg(ball(1, 18, 12), [0, -0.52, 0.66], [0.28, 0, 0], [0.44, 0.17, 0.7], '#f2dca0'); dg(ball(1, 16, 10), [0, -0.38, 0.72], [0.14, 0, 0], [0.38, 0.12, 0.62], '#c8281c');
  for (const x of [-1, 1]) {
    dg(ball(0.19, 14, 10), [x * 0.4, 0.34, 0.52], null, 1, '#fffbe8'); dg(ball(0.1, 10, 8), [x * 0.46, 0.38, 0.66], null, 1, SUMI); dg(ball(1, 12, 8), [x * 0.42, 0.56, 0.5], [0.2, 0, x * -0.35], [0.28, 0.08, 0.2], JADE); dg(ball(0.13, 12, 8), [x * 0.24, 0.1, 1.42], null, 1, '#ffcf58');
    dg(tube([[x * 0.32, 0.45, -0.1], [x * 0.62, 1.0, -0.4], [x * 0.55, 1.5, -0.95], [x * 0.85, 1.95, -1.15]], 0.085, 14, 7), [0, 0, 0], null, 1, ivory); dg(tube([[x * 0.6, 1.0, -0.42], [x * 1.0, 1.3, -0.4]], 0.06, 5, 6), [0, 0, 0], null, 1, ivory); dg(tube([[x * 0.4, -0.08, 1.35], [x * 1.1, 0.35, 1.6], [x * 1.75, -0.25, 1.25], [x * 2.3, 0.4, 0.9]], 0.05, 20, 5), [0, 0, 0], null, 1, ivory);
    for (let k = 0; k < 5; k++) dg(new THREE.ConeGeometry(0.045, 0.2, 5), [x * (0.38 - k * 0.045), -0.33, 0.55 + k * 0.2], [Math.PI, 0, 0], 1, '#fffaf0');
    for (let k = 0; k < 7; k++) dg(new THREE.ConeGeometry(0.17, 0.95, 6), [x * (0.62 - k * 0.03), 0.42 - k * 0.2, -0.5], [-1.9 - k * 0.1, 0, x * (-0.5 - k * 0.08)], 1, k & 1 ? '#ff7a3c' : JADE);
  }
  const orb = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, clearcoat: 1, iridescence: 1, emissive: '#ff80c0', emissiveIntensity: 1.1 }), jewel = new THREE.Mesh(ball(0.5, 26, 18), orb), aura = halo('orb', '#c8e8ff', 1, 2.5); jewel.position.set(0, -1.05, 0.7); aura.position.copy(jewel.position); aura.rotation.set(-0.7, -0.5, 0, 'YXZ');
  head.add(joined(D, M.paint()), hide, jewel, aura); head.scale.setScalar(1.5); add(head);
  anim.push((t) => { head.position.set(17.4, 5.1 + 0.18 * Math.sin(t * 1.1), 18.8); head.rotation.set(0.12 + 0.05 * Math.sin(t * 0.9), FACE + 0.5 + 0.12 * Math.sin(t * 0.6), 0.05 * Math.sin(t * 0.8)); orb.emissive.setHSL((t * 0.13) % 1, 0.75, 0.55); });
  const foam = [], ring = (x, z, q, n) => { for (let k = 0; k < n; k++) { const a = k / n * TAU; foam.push({ p: [x + Math.cos(a) * q, GROUND + 0.05, z + Math.sin(a) * q], s: [0.36, 0.22, 0.36] }); } }; ring(17.3, 18.1, 1.35, 11);
  [[-3.4, 19.4, 1.7, 0.6], [0.2, 20, 1.45, 0.52], [3.3, 20.6, 1.15, 0.42]].forEach(([sx, sy, R, q], i) => {
    const p = at(sx, sy, GROUND), o = new THREE.Mesh(tint(wrap(new THREE.TorusGeometry(R, q, 12, 28, Math.PI), R * 2.4, 3), '#ffffff'), M.scale()); o.castShadow = o.receiveShadow = true; o.rotation.y = FACE;
    o.add(joined(Array.from({ length: 9 }, (_, k) => { const a = (k + 1) / 10 * Math.PI; return tint(put(new THREE.ConeGeometry(0.17, 0.6, 4), [Math.cos(a) * (R + q * 1.2), Math.sin(a) * (R + q * 1.2), 0], [0, 0, a - Math.PI / 2]), k & 1 ? '#ff7a3c' : JADE); }), M.paint())); add(o);
    anim.push((t) => o.position.set(p[0], GROUND - 0.3 + 0.28 * Math.sin(t * 1.2 - i * 0.9), p[2])); for (const e of [-1, 1]) ring(p[0] + e * R * 0.7071, p[2] - e * R * 0.7071, q * 1.3, 8);
  });
  add(many(tint(ball(1, 8, 5), '#ffffff'), M.paint(), foam));
});
SCENES.push(({ add, anim }) => { // 波にもまれる舟
  const B = [], side = new THREE.Shape(); side.moveTo(-2.5, 1.15); side.quadraticCurveTo(-1.9, -0.3, -0.6, -0.4); side.lineTo(0.9, -0.4); side.quadraticCurveTo(2.2, -0.3, 3, 1.5); side.quadraticCurveTo(1.7, 0.5, 0, 0.45); side.quadraticCurveTo(-1.6, 0.5, -2.5, 1.15);
  const hull = new THREE.Mesh(tint(put(new THREE.ExtrudeGeometry(side, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.1, bevelSegments: 1, curveSegments: 8 }), [0, 0, -0.75]), '#b8834a'), M.paint()); hull.castShadow = true;
  for (const z of [-0.93, 0.93]) B.push(tint(tube([[-2.55, 1.2, z], [-1.4, 0.64, z * 1.02], [0.2, 0.52, z * 1.02], [1.8, 0.74, z], [3.05, 1.56, z * 0.9]], 0.07, 20, 6), SHU));
  B.push(tint(put(pole(0.07, 0.09, 4.2, 8), [0.2, 2.4, 0]), '#6a4424')); for (const y of [1.5, 4.2]) B.push(tint(put(pole(0.05, 0.05, 2.8, 6), [0.2, y, 0], [Math.PI / 2, 0, 0]), '#6a4424'));
  const sail = new THREE.PlaneGeometry(2.6, 2.7, 10, 8), A = sail.attributes.position; for (let i = 0; i < A.count; i++) { const z = A.getX(i), y = A.getY(i); A.setXYZ(i, 0.2 + 0.55 * Math.cos(z * 1.08) * Math.cos(y * 0.9), y + 2.85, -z); } sail.computeVertexNormals();
  B.push(paintBy(sail, (x, y, z) => (Math.round((z + 1.3) / 0.26) % 4 < 2 ? '#fff6dc' : '#e8c98a')), put(doll(['#17306e', BYAKUGUN, GOFUN]), [-1.2, 0.5, 0.2], [0, 1.3, 0], 0.85), put(doll(['#8a2a1a', '#f0a050', GOFUN]), [1.5, 0.55, -0.1], [0, 1.1, 0], 0.7));
  const boat = joined(B, M.paint()), p = at(-9.5, 19.4, GROUND); boat.add(hull); add(boat); anim.push((t) => { boat.position.set(p[0], GROUND + 0.35 + 0.25 * Math.sin(t * 1.3), p[2]); boat.rotation.set(0.12 * Math.sin(t * 1.1 + 1), 0.05, 0.15 * Math.sin(t * 1.3 + 0.6)); });
});

// ───── 燕の子安貝。巣と、つるべの籠
Object.assign(P, {
  straw: () => pic('straw', 512, (g, s, r) => { g.fillStyle = '#9a6a30'; g.fillRect(0, 0, s, s); g.lineCap = 'round'; for (let k = 0; k < 1500; k++) { const x = r() * s, y = r() * s, a = r() * TAU, l = 24 + r() * 60; g.strokeStyle = `hsl(${36 + r() * 12},${48 + r() * 26}%,${36 + r() * 38}%)`; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }),
  wicker: () => pic('wicker', 256, (g, s) => { g.fillStyle = '#6e4218'; g.fillRect(0, 0, s, s); const q = s / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) & 1 ? '#e6b866' : '#c98f42'; if ((i + j) & 1) g.fillRect(i * q + 1, j * q + 5, q - 2, q - 10); else g.fillRect(i * q + 5, j * q + 1, q - 10, q - 2); } }),
});
Object.assign(M, {
  straw: mat('straw', () => phys({ map: P.straw(), bumpMap: P.straw(), bumpScale: 1.5, roughness: 0.95, vertexColors: true })),
  wicker: mat('wicker', () => phys({ map: P.wicker(), bumpMap: P.wicker(), bumpScale: 1.2, roughness: 0.7 })),
});
const apart = (a, c) => Math.abs(((a - c + TAU * 1.5) % TAU) - Math.PI);
SHEET.nest = (s, kit) => {
  const g = sheetMesh(s, M.straw(), M.straw(), kit.anim, 0.3, (u, v) => (v > 0.86 ? '#ffe6b0' : v < 0.3 ? '#fff6dc' : '#e8d0a0')), r = rng(21), list = [];
  for (let k = 0; k < 620; k++) { const a = r() * TAU, low = apart(a, Math.PI / 2) < 0.62 || apart(a, 0) < 0.6, q = 0.94 + r() * 0.2, p = s.at(a / TAU, Math.min(1, q)), out = Math.max(0, q - 1) * 2.3; list.push({ p: [p[0] + Math.cos(a) * out, p[1] - (low ? 0.24 : 0.02) - r() * 0.3, p[2] + Math.sin(a) * out], r: [(r() - 0.5) * 0.6, -a + (r() - 0.5) * 0.9, (r() - 0.5) * 0.5], s: [1, 1, 0.6 + r() * 0.9], c: ['#f0cf86', '#d2a552', '#b07e38', '#fae6b0', '#8a5c28'][Math.floor(r() * 5)] }); }
  const straw = many(tint(block(0.05, 0.05, 1), '#ffffff'), M.paint(), list); straw.castShadow = false; g.add(straw); return g;
};
MOVER.shell = (m, kit) => {
  const geo = once('cowrie', () => paintBy(put(ball(1, 26, 18), [0, 0, 0], [0, 0, 0], [0.8, 0.72, 1.12]), (x, y, z) => (Math.abs(x) < 0.07 && y > 0.3 ? '#b8604a' : Math.sin(x * 9) * Math.sin(z * 8 + x * 4) > 0.45 ? '#c98a52' : y > 0.1 ? '#fff3df' : '#f3c9ae'))), o = new THREE.Mesh(geo, M.shell());
  o.castShadow = o.receiveShadow = true; o.position.set(m.px, m.py + 0.24, m.pz); o.rotation.y = m.px * 3; kit.anim.push((t, w) => { const k = squash(m, w); o.scale.set(m.r * (1.15 + k), m.r * 1.15 * (1 - k), m.r * (1.15 + k)); }); return o;
};
MOVER.basket = (m, kit) => {
  const g = new THREE.Group(), base = new THREE.Mesh(block(1.94, 0.14, 1.94), M.wicker()), k = {}, rope = []; base.position.y = -0.07; base.receiveShadow = base.castShadow = true; g.add(base);
  for (const [n, [x, z]] of Object.entries({ n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] })) {
    const wall = new THREE.Group(), a = new THREE.Mesh(block(x ? 0.08 : 1.94, 0.5, x ? 1.94 : 0.08), M.wicker()), b = new THREE.Mesh(put(pole(0.055, 0.055, 1.98, 8), [0, 0, 0], x ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]), M.lacquer()); a.position.y = 0.25; b.position.y = 0.5; a.castShadow = b.castShadow = true;
    wall.add(a, b); wall.position.set(x * 0.95, 0, z * 0.95); g.add(wall); k[n] = 1; kit.anim.push(() => { k[n] += ((m.open.includes(n) ? 0.02 : 1) - k[n]) * 0.25; wall.scale.y = k[n]; });
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) rope.push(tint(tube([[x * 0.92, 0.5, z * 0.92], [x * 0.5, 1.5, z * 0.5], [0, 2.5, 0]], 0.028, 6, 5), '#e8c98a')); rope.push(tint(put(ball(0.13, 12, 8), [0, 2.5, 0]), SHU)); g.add(joined(rope, M.paint()));
  const line = new THREE.Mesh(pole(0.035, 0.035, 1, 6), M.wicker()); g.add(line); kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); const h = 9.3 - m.py - 2.5; line.scale.y = h; line.position.y = 2.5 + h / 2; }); return g;
};
SCENES.push(({ add, anim, paint, gilt }) => {
  const bx = (w, h, d, p, k) => paint.push(tint(put(block(w, h, d), p), k)); // 大炊寮の軒
  for (const [x, z] of [[19.4, 15.3], [19.4, 12], [22.9, 12], [22.9, 15.3]]) paint.push(tint(put(pole(0.17, 0.19, 11, 14), [x, 1, z]), '#c83a26'));
  bx(4.2, 0.26, 0.3, [21.2, 6.3, 15.3], '#c83a26'); bx(0.3, 0.26, 3.9, [22.9, 6.3, 13.6], '#c83a26'); bx(4.2, 0.18, 4, [21.2, 0.4, 13.6], '#d8b070'); paint.push(put(roof(2.6, 2.4, 1.6, 2, '#8a5f3a', '#5a3a26'), [21.2, 6.4, 13.6])); gilt.push(tint(put(block(3.8, 0.3, 0.36), [21.2, 8, 13.6]), '#ffcf58'));
  paint.push(tint(put(pole(0.16, 0.2, 14, 12), [23.5, 2.5, 16.5]), '#a86a34'), tint(tube([[23.5, 9.3, 16.5], [24.4, 9.8, 17.7], [25.5, 9.6, 19]], 0.13, 10, 8), '#a86a34')); gilt.push(tint(put(new THREE.TorusGeometry(0.34, 0.09, 8, 24), [25.5, 9.4, 19], [0, FACE, 0]), '#ffd070'));
  const bird = [tint(put(ball(1, 8, 6), [0, 0, 0], null, [0.1, 0.1, 0.3]), '#1c2a5c'), tint(put(ball(1, 8, 5), [0, -0.05, 0.05], null, [0.08, 0.08, 0.22]), GOFUN), tint(put(ball(0.09, 10, 8), [0, 0.04, 0.28]), '#1c2a5c'), tint(put(ball(0.05, 8, 6), [0, -0.02, 0.33]), SHU)].map((g) => g.toNonIndexed());
  const tri = (...v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(v.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); return tint(g, '#26366e'); };
  for (const x of [-1, 1]) bird.push(tri(x * 0.05, 0.03, 0.16, x * 0.78, 0.2, -0.22, x * 0.05, 0.03, -0.1), tri(0, 0, -0.2, x * 0.06, 0, -0.24, x * 0.2, 0.02, -0.72));
  const flock = many(mergeGeometries(bird), M.paint(), Array.from({ length: 7 }, () => ({ p: [0, 0, 0] })), true); add(flock);
  anim.push((t) => { for (let i = 0; i < 7; i++) { const a = t * (0.75 + i * 0.05) + i * 0.9, q = 2.2 + (i % 3) * 0.8; O.position.set(22.8 + Math.cos(a) * q, 5.8 + (i % 4) * 0.8 + Math.sin(t * 1.4 + i) * 0.5, 17.6 + Math.sin(a) * q); O.rotation.set(0, -a, 0); O.rotateZ(-0.45); O.scale.set(1.1, 1 + 0.9 * Math.sin(t * 13 + i), 1.1); O.updateMatrix(); flock.setMatrixAt(i, O.matrix); } flock.instanceMatrix.needsUpdate = true; });
});

// ───── 満月と月の都
SHEET.cloud = (s, kit) => {
  const g = sheetMesh(s, M.gold(), M.plain(), kit.anim, 0.22, (u, v) => ((s.round ? v > 0.86 : Math.abs(v - 0.5) > 0.42) ? '#fff2c8' : '#ffffff'));
  if (s.round) { const pts = Array.from({ length: 26 }, (_, i) => s.at(i / 26, 1)); g.add(puffs(pts, 0.46, M.gold()), joined([tint(tube(pts.map((p) => [p[0], p[1] + 0.03, p[2]]), 0.07, 90, 6, true), GOFUN)], M.gilt())); } else g.add(puffs([0, 1].flatMap((v) => along(s, v, 0, 13)), 0.46, M.gold()), edge(s, 0.07, GOFUN, M.gilt()));
  return g;
};
Object.assign(M, { veil: mat('veil', () => phys({ color: '#ffd9ee', transparent: true, opacity: 0.62, side: THREE.DoubleSide, roughness: 0.25, iridescence: 1, iridescenceIOR: 1.7, emissive: '#b06ad0', emissiveIntensity: 0.28, depthWrite: false })) });
SCENES.push(({ add, anim, fixed, group }) => {
  const disc = fx(new THREE.Mesh(new THREE.CircleGeometry(7, 96), new THREE.MeshBasicMaterial({ map: P.moon(), transparent: true, fog: false, depthWrite: false }))), corona = halo('moon', '#ffdf9a', 0.8, 13);
  disc.quaternion.copy(FACING); disc.position.set(...at(21.4, 4.4, 1.6)); corona.position.set(...at(21.4, 4.4, 1.1)); disc.scale.setScalar(0.82); disc.renderOrder = -1; corona.renderOrder = -2; fixed.add(corona, disc);
  // 水に落ちた月の道
  const path = fx(new THREE.Mesh(put(new THREE.PlaneGeometry(9, 26).rotateX(-Math.PI / 2), at(21.4, 15, GROUND + 0.06), [0, FACE, 0]), glsl('path', 'void main(){q=uv;id=0.;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    'void main(){float y=q.y*46.,r=floor(y),w=.16+.2*vn(vec2(r*.37,t*.5))+.1*q.y,x=abs(q.x-.5+(h(vec2(r,3.))-.5)*.16+.02*sin(t*1.3+r));float a=smoothstep(w,w*.55,x)*smoothstep(.5,.28,abs(fract(y)-.5))*smoothstep(0.,.25,q.y)*smoothstep(1.,.8,q.y)*smoothstep(2.2,3.2,k);a*=smoothstep(.42,.72,vn(vec2(r*1.7+q.x*21.,t*.9)))*.9;gl_FragColor=vec4(vec3(1.,.86,.52)*a*1.15,a);}', { blending: THREE.AdditiveBlending })));
  group.add(path);
  const city = new THREE.Group(), to = { paint: [], gilt: [], glow: [] }, base = [], r = rng(8);
  for (const [sx, sy, y, k, w, d, f, L] of [[8.6, 0.9, 10.2, 1.15, 1.9, 1.1, 3, 5.5], [5.4, -1.4, 11.5, 0.8, 1.6, 1, 2, 4], [19.4, 0.3, 10.2, 1, 1.7, 1, 2, 5], [21.8, -2.2, 11, 0.8, 1.5, 0.9, 3, 4]]) { const p = at(sx, sy, y); tower(to, p, k, w, d, f); base.push(cloudGeo([p[0] + 0.5, y - 0.3, p[2] + 0.5], L, 0.8, r), cloudGeo([p[0] + 1.6, y - 0.75, p[2] + 1.6], L * 0.8, 0.7, r)); }
  // 雲の車と、かぐや姫と天人
  const stand = (robes, x, y, z, s) => to.paint.push(put(doll(robes), [x, y, z], [0, FACE, 0], s));
  stand(['#5a2f86', '#8a4aa0', '#c86a9a', '#f0a0a0', '#f8d0a0', '#d8402a'], 23.7, 11.25, 4.0, 1.35); stand(['#1f6a54', '#7cc09a', GOFUN], 25.6, 11.1, 2.7, 1.05); stand(['#17306e', BYAKUGUN, GOFUN], 22.3, 11.1, 6.0, 1.05);
  to.gilt.push(tint(put(pole(0.03, 0.03, 3, 6), [23.3, 12.5, 3.6]), '#ffd070'), tint(put(new THREE.ConeGeometry(1.05, 0.42, 24, 1, true), [23.3, 14.1, 3.6]), '#ff7a5a'), tint(put(new THREE.TorusGeometry(1.04, 0.05, 6, 36), [23.3, 13.9, 3.6], [Math.PI / 2, 0, 0]), '#ffdf80'));
  const cart = (g, p, q, s, k, l = to.paint) => l.push(put(tint(put(g, p, q, s), k), [22.2, 11.2, 1.5], [0, FACE, 0], 1.15));
  cart(block(1.6, 1.15, 1.5), [0, 1.15, 0], null, 1, '#e9d29a'); cart(block(1.3, 0.85, 0.06), [0, 1.2, 0.77], null, 1, '#7cc09a'); for (let k = 0; k < 6; k++) cart(block(1.3, 0.03, 0.08), [0, 0.86 + k * 0.14, 0.78], null, 1, '#3f7a4a'); cart(block(1.75, 0.12, 1.65), [0, 0.56, 0], null, 1, SHU);
  cart(new THREE.CylinderGeometry(1.05, 1.05, 1.9, 24, 1, false, -1.05, 2.1), [0, 1.08, 0], [Math.PI / 2, Math.PI, 0], [1, 1, 0.92], '#8a2a1a');
  for (const x of [-1, 1]) { cart(new THREE.TorusGeometry(0.62, 0.08, 8, 30), [x * 0.95, 0.62, 0], [0, Math.PI / 2, 0], 1, '#ffd070', to.gilt); for (let k = 0; k < 4; k++) cart(pole(0.03, 0.03, 1.2, 5), [x * 0.95, 0.62, 0], [k * Math.PI / 4, 0, 0], 1, '#ffd070', to.gilt); cart(block(0.09, 0.09, 2.2), [x * 0.6, 0.6, 1.4], null, 1, SUMI); }
  base.push(cloudGeo([22.6, 10.75, 2.4], 6.5, 0.95, rng(3)), cloudGeo([25.9, 10.55, 2.3], 3.4, 0.7, rng(8)), cloudGeo([21.6, 10.55, 6.4], 3.2, 0.7, rng(6)));
  city.add(joined(to.paint, M.paint()), joined(to.gilt, M.gilt()), joined(to.glow, M.light()), joined(base, M.kumo())); group.add(city);
  anim.push(() => { const k = ease(1.9, 2.9, night.value); disc.material.opacity = k; disc.material.color.setScalar(1 + 0.08 * ease(2.6, 4, night.value)); disc.visible = corona.visible = k > 0; city.visible = night.value > 2.5; path.visible = night.value > 2.2; });
});
// 水面のきらめき。月夜は銀、火の場面は炎の照り返し
SCENES.push(({ add, anim }) => {
  const r = rng(63), n = 700, m = glsl('glint', 'void main(){q=uv;id=float(gl_InstanceID);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    'void main(){float e=max(0.,1.-abs(q.x-.5)*2.)*max(0.,1.-abs(q.y-.5)*2.),f=pow(.5+.5*sin(t*(.8+h(vec2(id,4.)))+id*2.4),3.),fire=1.-smoothstep(9.,17.,distance(wp.xz,vec2(2.,23.))),moon=smoothstep(1.5,2.3,k);float a=min(1.,e*1.8)*(.25+.75*f)*max(moon,fire*smoothstep(.15,.8,k)*(1.-moon));gl_FragColor=vec4(mix(vec3(1.,.42,.12),vec3(.62,.8,1.),moon)*a,a);}', { blending: THREE.AdditiveBlending });
  const list = Array.from({ length: n }, (_, i) => ({ p: at(-27 + r() * 55, -3 + r() * 29, GROUND + 0.1), r: [0, FACE, 0], s: [0.5 + r() * 1.5, 1, 0.12 + r() * 0.12] }));
  for (const o of spread(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, list)) { fx(o); add(o); anim.push(() => { o.visible = night.value > 0.15; }); }
  // 火鼠のまわりに舞う火の粉
  const ember = fx(new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 6), glsl('ember', 'void main(){q=uv;id=float(gl_InstanceID);vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float f=fract(h(vec2(id,1.))+t*(.08+.1*h(vec2(id,2.))));vec3 c=o+vec3(sin(t*1.1+id)*.5+f*1.5,f*5.,cos(t*.9+id*1.7)*.5);wp=vec3(sin(f*3.14159)*(.6+.4*sin(t*5.+id*2.)));vec4 m=viewMatrix*vec4(c,1.);gl_Position=projectionMatrix*(m+vec4(position.xy*(.5+h(vec2(id,3.))),0.,0.));}', 'void main(){float a=clamp(wp.x,0.,1.)*(1.-smoothstep(2.,3.,k))*smoothstep(.15,.8,k);gl_FragColor=vec4(vec3(1.3,.55,.12)*a,a);}', { blending: THREE.AdditiveBlending }), 260));
  for (let i = 0; i < 260; i++) { const a = r() * TAU, q = 3 + r() * 14; ember.setMatrixAt(i, place([2 + Math.cos(a) * q, GROUND + r() * 5, 23 + Math.sin(a) * q * 0.8])); }
  ember.frustumCulled = false; add(ember); anim.push(() => { ember.visible = night.value > 0.15 && night.value < 2.8; });
});
// 天の羽衣
SCENES.push(({ add, anim }) => { for (const k of [0, 1]) { const n = 90, W = 0.42, g = new THREE.PlaneGeometry(1, 1, n, 1), A = g.attributes.position, o = fx(new THREE.Mesh(g, M.veil())); o.frustumCulled = false; add(o); anim.push((t) => { o.visible = night.value > 2.5; if (!o.visible) return; for (let i = 0; i <= n; i++) { const u = i / n, a = u * 7.5 + k * Math.PI + t * 0.35, q = 1.75 + 0.25 * Math.sin(u * 9 + t), y = 6 + u * 7.6 + 0.25 * Math.sin(u * 14 - t * 2 + k), x = 25.8 + Math.cos(a) * q, z = 9 - u * 2.6 + Math.sin(a) * q; A.setXYZ(i, x, y + W * (0.6 + 0.4 * Math.sin(u * 11 + t)), z); A.setXYZ(i + n + 1, x + 0.12 * Math.sin(u * 8 + t), y - W * 0.5, z); } A.needsUpdate = true; g.computeVertexNormals(); }); } });
const beamMat = () => glsl('beam', 'void main(){q=uv;id=0.;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'void main(){float s=vn(vec2(q.x*26.,q.y*1.4-t*.9))*.6+vn(vec2(q.x*60.,q.y*3.-t*1.7))*.4;float a=smoothstep(0.,.18,q.y)*smoothstep(1.,.6,q.y)*(.1+.5*smoothstep(.45,.85,s));gl_FragColor=vec4(vec3(1.,.86,.52)*a*.9,a);}', { blending: THREE.AdditiveBlending });
const flakeMat = () => glsl('flake', `void main(){q=uv;id=float(gl_InstanceID);vec3 a=vec3(h(vec2(id,1.)),h(vec2(id,2.)),h(vec2(id,3.)));float y=fract(a.y+t*(.12+.1*a.x)),g=t*(2.+3.*a.z)+id;vec3 p=position*(.5+a.x);p=vec3(p.x*cos(g),p.y,p.x*sin(g));float r=(.4+1.5*a.z)*(1.-.25*y),o=id*2.4+t*.5+y*4.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(cos(o)*r,y*8.4,sin(o)*r),1.);wp=vec3(abs(cos(g)));}`, 'void main(){gl_FragColor=vec4(mix(vec3(.85,.5,.12),vec3(1.25,1.05,.62),wp.x),1.);}', { transparent: false, depthWrite: true });

// ───── 場所の名を書いた色紙形
const BALL = new THREE.Vector3(1.6, 14.3, 2);
const card = (text, bg, ink) => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'), r = rng(text.length * 7 + bg.length);
  g.fillStyle = bg; g.fillRect(0, 0, 128, 512);
  for (let k = 0; k < 90; k++) { g.fillStyle = k & 1 ? 'rgba(255,255,255,.35)' : 'rgba(214,170,70,.5)'; const q = 2 + r() * 5; g.fillRect(r() * 128, r() * 512, q, q); }
  g.strokeStyle = '#c99a34'; g.lineWidth = 9; g.strokeRect(6, 6, 116, 500);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; const h = Math.min(74, 460 / text.length); g.font = `bold ${Math.round(h * 0.92)}px "Hiragino Mincho ProN", "Yu Mincho", serif`;
  [...text].forEach((ch, i) => g.fillText(ch, 64, 256 + (i - (text.length - 1) / 2) * h));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map, color: '#e8e4da', fog: false });
};
// 札は玉がその場所にいる間だけ出し、全体が画面の内側に入る位置へ寄せる
SCENES.push(({ add, anim }) => {
  const v = new THREE.Vector3(), e = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), clamp = THREE.MathUtils.clamp;
  for (const [text, bg, ink, sx, sy, y, here] of [
    ['竹の中の姫', '#dcebb8', '#1c3a1c', -5.6, -11.3, 15, ({ x, z }) => z < 9.6 && x < 13.6],
    ['仏の御石の鉢', '#2a2c3c', '#f6e2a8', -7.4, 0.3, 12, ({ x, y, z }) => x > 9 && x < 14 && z >= 9.6 && z < 14.6 && y > 5],
    ['蓬莱の玉の枝', '#f4f4fa', '#22306a', -11.2, 1.8, 8.6, ({ x, y, z }) => z > 11.6 && z <= 19.6 && x < 10 && y < 9.6],
    ['火鼠の皮衣', '#b8281c', '#fff0d0', -20, 3.6, 7.4, ({ x, z }) => z > 19.6 && z <= 26 && x < 5],
    ['龍の首の珠', '#17409a', '#f4f8ff', -16.6, 12, 8, ({ x, z }) => z > 26 && x < 18],
    ['燕の子安貝', '#f6d8a8', '#5a2c10', -3.8, 11.2, 5.4, ({ x, y, z }) => x >= 18 && z > 14 && y < 8.5],
    ['月の都の迎え', '#3a2460', '#ffe9b0', 17.6, 7, 11, ({ x, y, z }) => x > 23 && z <= 17.6 && y >= 8.5]]) {
    const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(0.95, 3.8), card(text, bg, ink))), home = new THREE.Vector3(...at(sx, sy, y)); o.quaternion.copy(FACING); o.position.copy(home); o.frustumCulled = false; o.renderOrder = 5; o.material.depthTest = false; o.material.transparent = true; add(o);
    anim.push(() => { o.visible = here(BALL); });
    o.onBeforeRender = (renderer, scene, camera) => {
      o.parent.localToWorld(v.copy(home)); up.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(1.9).add(v).project(camera); side.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(0.48).add(v).project(camera); v.project(camera);
      const hx = Math.abs(side.x - v.x) + 0.04, hy = Math.abs(up.y - v.y) + 0.05; o.parent.localToWorld(e.copy(BALL)).project(camera);
      v.x = clamp(v.x, -1 + hx, 1 - hx); v.y = clamp(v.y, -1 + hy, 0.86 - hy);
      if (Math.abs(v.x - e.x) < 0.45) v.x = e.x + (v.x < e.x ? -0.45 : 0.45);
      o.parent.worldToLocal(o.position.copy(v.unproject(camera))); o.updateMatrixWorld();
    };
  }
});

// ───── 出だしと鉢の手前。丈の高い暗い竹と岩、長い影、金の霞の段で明暗をつける
SCENES.push(({ add }) => {
  const r = rng(57), flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false });
  const lay = (g, list, m) => { const o = fx(many(g, m, list)); o.castShadow = false; o.renderOrder = 3; add(o); };
  const shade = [], mist = [], cap = [], foil = [], stem = [], knot = [], leaf = [], rock = [];
  // 画面の位置と高さ。出だしは玉の右下 (8, -5)、鉢は (8, 6) のあたり
  for (const [ox, oy, top] of [[8.2, -5.2, 9], [8.4, 6.2, 5]]) {
    for (let k = 0; k < 7; k++) shade.push({ p: at(ox - 3 + k * 1.3 + r(), oy - 1 + r() * 2.4, GROUND + 0.05 + k * 0.004), r: [0, FACE - 0.75, 0], s: [0.25 + r() * 0.3, 1, 10 + r() * 5] });
    for (let k = 0; k < 3; k++) { const sx = ox - 2.6 + k * 2.3, sy = oy - 1.8 + k * 1.5, y = top - 7 + k; for (const [dx, dy, w] of [[0, 0, 6.4], [2, 0.42, 4], [-1.6, -0.42, 3.2]]) {
      mist.push({ p: at(sx + dx, sy + dy, y), r: [0, FACE, 0], s: [w - 0.9, 1, 0.9] });
      for (const e of [-1, 1]) cap.push({ p: at(sx + dx + e * (w - 0.9) / 2, sy + dy, y), s: [0.9, 1, 0.9] });
      for (let i = 0; i < w * 5; i++) { const q = 0.08 + r() * 0.14; foil.push({ p: at(sx + dx + (r() - 0.5) * (w - 1), sy + dy + (r() - 0.5) * 0.34, y + 0.03), r: [0, FACE + (r() - 0.5) * 0.5, 0], s: [q, 1, q], c: i % 3 ? '#e8c46a' : '#a8842c' }); } } }
    for (const [dx, dy, n] of [[1.6, 2.4, 4], [3.2, -0.4, 4], [-0.8, 3.6, 3]]) {
      const [x, , z] = at(ox + dx, oy + dy, top - 5);
      for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 1.4, pz = z + (r() - 0.5) * 1.4, h = top - 3 - GROUND + r() * 3, c = ['#12382a', '#1c4a30', '#0e2c24'][i % 3];
        stem.push({ p: [px, GROUND + h / 2, pz], s: [1, h, 1], c });
        for (let y = 2; y < h; y += 2.1) knot.push({ p: [px, GROUND + y, pz], s: [1, 1, 1], c: '#8aa860' });
        for (let j = 0; j < 8; j++) { const a = r() * TAU, q = 0.6 + r() * 0.5; leaf.push({ p: [px + Math.cos(a) * q, GROUND + h - j * 0.18 - r() * 0.3, pz + Math.sin(a) * q], r: [(r() - 0.5) * 0.6, -a, -0.35 - r() * 0.45], s: [0.85, 0.035, 0.12], c: j % 3 ? '#173f2a' : '#2f6438' }); } }
    }
    for (let i = 0; i < 4; i++) { const q = 1.5 + r() * 0.9, p = at(ox - 1.5 + i * 1.9, oy + 1.8 - i * 0.6, GROUND + q * 0.6); rock.push({ p, r: [r() * 0.4, r() * TAU, r() * 0.4], s: [q, q * 0.9, q], c: ['#1e3c36', '#2a5044', '#16302e', '#24463a'][i] }); }
  }
  lay(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shade, flat('#0f3430', 0.42));
  lay(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), mist, flat('#c89c3c', 1));
  lay(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), cap, flat('#c89c3c', 1));
  const leafGold = flat('#ffffff', 1); lay(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), foil, leafGold);
  add(many(tint(new THREE.CylinderGeometry(0.13, 0.17, 1, 8), '#ffffff'), M.paint(), stem), many(tint(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 8), '#ffffff'), M.paint(), knot), many(tint(ball(1, 6, 4), '#ffffff'), M.paint(), leaf), many(tint(new THREE.IcosahedronGeometry(1, 0), '#ffffff'), M.paint(), rock));
});

// ───── 蓬莱の山の玉の木。銀の根、金の茎、白玉の実
SCENES.push(({ add, anim, paint }) => {
  const r = rng(31), gold = [], root = [], fruit = [], O0 = [2.6, GROUND, 11.2];
  paint.push(paintBy(put(ball(1, 24, 12), [O0[0], GROUND, O0[2]], null, [2.4, 2.6, 2.4]), (x, y) => (y > GROUND + 1.8 ? '#3f9b78' : y > GROUND + 0.9 ? '#2f7aa8' : '#1f4fa8')));
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; root.push(tint(tube([[O0[0], GROUND + 3.4, O0[2]], [O0[0] + Math.cos(a) * 0.9, GROUND + 2.4, O0[2] + Math.sin(a) * 0.9], [O0[0] + Math.cos(a) * 2.3, GROUND + 1.2, O0[2] + Math.sin(a) * 2.3]], 0.17, 8, 6), '#dfe8f8')); }
  gold.push(tint(tube([[O0[0], GROUND + 2.4, O0[2]], [O0[0] + 0.4, 1.4, O0[2] - 0.2], [O0[0] - 0.3, 4.4, O0[2] + 0.2], [O0[0] + 0.1, 7.4, O0[2]]], 0.3, 24, 8), '#e8b440'));
  for (let k = 0; k < 13; k++) {
    const a = k * 2.4, y = 2.6 + k * 0.4, q = 2.5 - k * 0.11, e = [O0[0] + Math.cos(a) * q, y + 1.1, O0[2] + Math.sin(a) * q];
    gold.push(tint(tube([[O0[0], y, O0[2]], [O0[0] + Math.cos(a) * q * 0.6, y + 0.3, O0[2] + Math.sin(a) * q * 0.6], e], 0.08, 8, 5), '#e8b440'));
    fruit.push({ p: [e[0], e[1] + 0.2, e[2]], s: 0.32 + r() * 0.14, c: ['#ffffff', '#ffc4d8', '#bff0e8', '#cfd4ff'][k % 4] });
  }
  const balls = many(ball(1, 10, 8), M.pearl(), fruit); add(joined(gold, M.gilt()), joined(root, M.silver()), balls);
  const stars = fruit.map((f, i) => { const o = halo('jewel', '#e8f0ff', 0.8, 0.8); o.position.set(f.p[0] + 0.3, f.p[1] + 0.3, f.p[2] + 0.3); add(o); anim.push((t) => o.scale.setScalar(0.25 + Math.max(0, Math.sin(t * 1.7 + i * 2.1)) ** 4)); return o; });
});

// ───── 大炊寮の軒下にまつる子安貝
SCENES.push(({ add, anim, paint, gilt }) => {
  const P0 = [21.4, 4.6, 14.4];
  paint.push(tint(put(pole(0.5, 0.75, 3.4, 16), [P0[0], 2, P0[2]]), '#c8402a'), tint(put(pole(1.35, 1.2, 0.3, 24), [P0[0], 3.8, P0[2]]), '#f6efdc'));
  gilt.push(tint(put(new THREE.TorusGeometry(1.35, 0.08, 8, 40), [P0[0], 3.96, P0[2]], [Math.PI / 2, 0, 0]), '#ffd070'));
  const shell = new THREE.Mesh(paintBy(put(ball(1, 30, 20), [0, 0, 0], null, [0.95, 0.82, 1.3]), (x, y, z) => (Math.abs(x) < 0.09 && y > 0.3 ? '#a8402c' : Math.sin(x * 8) * Math.sin(z * 7 + x * 4) > 0.4 ? '#d8804a' : y > 0.15 ? '#fff6e6' : '#ffc4a8')), M.shell());
  shell.position.set(P0[0], P0[1] + 0.1, P0[2]); shell.rotation.y = FACE + 1.3; const glow = halo('koyasu', '#ffd0b0', 0.75, 2.4); glow.position.set(P0[0] + 0.7, P0[1] + 0.7, P0[2] + 0.7); add(shell, glow);
  anim.push((t) => glow.scale.setScalar(1 + 0.1 * Math.sin(t * 1.8)));
});

// ───── 竹取の翁
SCENES.push(({ add, anim }) => {
  const g = [], p = at(-3.3, -10.6, 13.6);
  g.push(tint(put(pole(0.22, 0.55, 1, 14), [0, 0.5, 0]), '#3a5a7a'), tint(put(pole(0.25, 0.3, 0.3, 14), [0, 0.7, 0]), '#c8b070'), tint(put(ball(0.25, 14, 10), [0, 1.22, 0]), '#f4d0a8'), tint(put(ball(0.27, 14, 10), [-0.05, 1.3, -0.08]), '#f4f4f0'),
    tint(put(new THREE.ConeGeometry(0.15, 0.4, 10), [0.02, 0.92, 0.22], [Math.PI, 0, 0]), '#f4f4f0'), tint(put(new THREE.ConeGeometry(0.18, 0.45, 10), [0, 1.68, -0.02], [-0.25, 0, 0]), SUMI), tint(tube([[0.3, 0.9, 0.1], [0.65, 0.75, 0.35]], 0.09, 4, 6), '#3a5a7a'), tint(put(pole(0.035, 0.035, 0.9, 6), [0.68, 0.95, 0.38], [0, 0, -0.4]), '#8a5c28'), tint(put(block(0.34, 0.22, 0.05), [0.82, 1.35, 0.38], [0, 0, -0.4]), '#b8c0d0'));
  const man = joined(g, M.paint()); man.position.set(...p); man.rotation.y = FACE + 0.6; man.scale.setScalar(1.15);
  const seat = joined([cloudGeo([p[0], p[1] - 0.28, p[2]], 2.4, 0.6, rng(17))], M.kumo()); add(seat, man);
  anim.push((t) => { man.rotation.z = 0.05 * Math.sin(t * 1.5); });
});

// ───── 月の使いの行列。雲に乗って、月の都から下りてくる
SCENES.push(({ add, anim }) => {
  const way = new THREE.CatmullRomCurve3([[21, -2.6, 13], [14.5, -2.2, 12.4], [9, 0.2, 11.2], [6.8, 3.8, 10], [4, 6.6, 9], [1.8, 9.8, 7.6], [1, 13, 6]].map(([sx, sy, y]) => V3(at(sx, sy, y))));
  const N = 11, r = rng(23), groups = [];
  const robes = [['#1f6a54', '#7cc09a', GOFUN], ['#17306e', BYAKUGUN, GOFUN], ['#8a2a5a', '#f0a0c0', GOFUN], ['#8a2a1a', '#f0a050', GOFUN]];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(), body = [], shine = [], lead = i % 5 === 2;
    for (const [k, x] of [[0, -0.55], [1, 0.55]]) body.push(put(doll(robes[(i + k * 2) % 4]), [x, 0.12, k ? -0.15 : 0.15], [0, FACE, 0], 0.92));
    if (lead) { // 大きな天蓋
      shine.push(tint(put(pole(0.035, 0.035, 2.7, 6), [0, 1.4, -0.2]), '#ffd070'), tint(put(new THREE.ConeGeometry(1.05, 0.45, 24, 1, true), [0, 2.85, -0.2]), '#ffcf58'), tint(put(ball(0.14, 10, 8), [0, 3.15, -0.2]), '#ffe9a0'));
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; shine.push(tint(put(block(0.06, 0.45, 0.06), [Math.cos(a), 2.4, Math.sin(a) - 0.2]), k & 1 ? '#ff7a5a' : '#ffe9a0')); }
    } else if (i % 3 === 0) { // 五色の幡
      shine.push(tint(put(pole(0.03, 0.03, 2.8, 6), [0, 1.45, -0.25]), '#ffd070'), tint(put(ball(0.12, 8, 6), [0, 2.9, -0.25]), '#ffe9a0'));
      ['#d8402a', '#f0c040', '#3f9b78', '#3f70c8', '#fbf6e8'].forEach((c, k) => body.push(tint(put(block(0.4, 0.26, 0.03), [0.24 + 0.05 * Math.sin(k), 2.62 - k * 0.27, -0.25]), c)));
    } else if (i % 3 === 1) { // 太鼓
      shine.push(tint(put(new THREE.TorusGeometry(0.42, 0.07, 8, 28), [0, 1.3, 0.25], [0, FACE, 0]), '#ffd070')); body.push(tint(put(pole(0.38, 0.38, 0.28, 20), [0, 1.3, 0.25], [Math.PI / 2, FACE, 0]), '#d8402a'));
    } else shine.push(tint(tube([[-0.75, 1.02, 0.35], [-0.2, 1.08, 0.45]], 0.04, 2, 6), '#ffe9a0'), tint(tube([[0.35, 0.9, 0.1], [0.4, 1.55, 0.25]], 0.09, 2, 6), '#ffe9a0'));
    const cloud = joined([cloudGeo([0, -0.12, 0], 2.7, 0.62, r)], M.kumo()), who = joined(body, M.paint()), gold = joined(shine, M.gilt()), aura = halo('raigo', '#ffe0a0', 0.55, lead ? 2.3 : 1.6);
    for (const o of [cloud, who, gold]) o.castShadow = false; aura.position.set(-0.4, 0.8, -0.4); g.add(cloud, who, gold, aura); add(g); groups.push(g);
  }
  const flecks = many(tint(new THREE.PlaneGeometry(1, 1), '#ffffff'), M.gilt(), Array.from({ length: 130 }, () => ({ p: [0, 0, 0] })), true); flecks.castShadow = false; add(flecks);
  const q = V3([0, 0, 0]);
  anim.push((t) => {
    const k = ease(1.6, 2.6, night.value); flecks.visible = k > 0; groups.forEach((g) => { g.visible = k > 0; }); if (!k) return;
    groups.forEach((g, i) => { const u = (i / N + t * 0.016) % 1, s = k * ease(0, 0.07, u) * ease(1, 0.9, u) * 1.22; way.getPointAt(u, q); g.position.set(q.x, q.y + 0.18 * Math.sin(t * 1.6 + i * 1.3), q.z); g.scale.setScalar(Math.max(0.001, s)); });
    for (let i = 0; i < 130; i++) { const u = (i / 130 + t * 0.028) % 1; way.getPointAt(u, q); O.position.set(q.x + Math.sin(i * 7.1) * 1.3, q.y - 0.4 + Math.sin(i * 3.3 + t) * 0.7, q.z + Math.cos(i * 4.7) * 1.3); O.rotation.set(i, t * 1.4 + i * 2, 0); O.scale.setScalar(k * (0.05 + 0.08 * Math.abs(Math.sin(i * 1.9)))); O.updateMatrix(); flecks.setMatrixAt(i, O.matrix); }
    flecks.instanceMatrix.needsUpdate = true;
  });
});

// ───── 地の秋草とたけのこ。余白に点々と置く
SCENES.push(({ add, anim }) => {
  const r = rng(57), blades = [], tufts = [], shoots = [], blooms = [];
  for (let k = 0; k < 9; k++) { const a = k * 2.4, q = 0.25 + r() * 0.5, h = 0.8 + r() * 0.9; blades.push(tint(tube([[0, 0, 0], [Math.cos(a) * q * 0.4, h * 0.75, Math.sin(a) * q * 0.4], [Math.cos(a) * q, h, Math.sin(a) * q]], 0.035, 3, 3), k % 3 ? '#4f8a4a' : '#c9a85a')); }
  for (let k = 0; k < 900 && tufts.length < 70; k++) {
    const sx = -15 + r() * 30, sy = -13 + r() * 21, p = at(sx, sy, GROUND);
    if (ROUTE.some(([x, , z]) => Math.hypot(x - p[0], z - p[2]) < 1.6)) continue;
    tufts.push({ p, r: [0, r() * TAU, 0], s: 0.8 + r() * 0.7 });
    for (let j = 0; j < 3; j++) blooms.push({ p: [p[0] + r() - 0.5, GROUND + 0.45 + r() * 0.5, p[2] + r() - 0.5], s: 0.09 + r() * 0.07, c: ['#8a6ad8', '#ff8aa8', '#ffffff'][tufts.length % 3] });
    if (tufts.length % 4 === 0) shoots.push({ p: [p[0] + 0.9, GROUND + 0.5, p[2] + 0.4], s: 0.6 + r() * 0.6 });
  }
  const take = paintBy(new THREE.ConeGeometry(0.42, 1.15, 8, 3), (x, y) => (Math.floor(y * 7 + x * 3) & 1 ? '#8a5a32' : '#c29a5c'));
  add(...spread(joined(blades, M.paint()).geometry, M.paint(), tufts), ...spread(tint(new THREE.IcosahedronGeometry(1, 0), '#ffffff'), M.paint(), blooms), ...spread(take, M.paint(), shoots));
});

// ───── 荒磯の岩と波しぶき。難所の前後の余白を海にする
SCENES.push(({ add, anim, paint }) => {
  const r = rng(91), foam = [], rocks = [];
  for (let k = 0; k < 500 && rocks.length < 16; k++) {
    const p = at(-24 + r() * 13, 6 + r() * 15, GROUND), q = 0.6 + r() * 1.1;
    if (ROUTE.some(([x, , z]) => Math.hypot(x - p[0], z - p[2]) < 2.6) || rocks.some((o) => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < 2.6)) continue;
    rocks.push({ p: [p[0], GROUND + q * 0.3, p[2]], r: [r(), r() * TAU, r()], s: [q, q * (0.7 + r() * 0.8), q], c: ['#2f6a78', '#3a7a62', '#4a5a8a'][rocks.length % 3] });
    for (let j = 0; j < 11; j++) { const a = j / 11 * TAU, e = q * (1.15 + 0.2 * r()); foam.push({ p: [p[0] + Math.cos(a) * e, GROUND + 0.1, p[2] + Math.sin(a) * e], s: [0.24, 0.16, 0.24] }); }
  }
  // 地に寝かせた波がしら
  const crest = [];
  for (let k = 0; k < 900 && crest.length < 150; k++) {
    const p = at(-27 + r() * 17, 3 + r() * 20, GROUND + 0.08);
    if (ROUTE.some(([x, , z]) => Math.hypot(x - p[0], z - p[2]) < 1.8)) continue;
    const q = 0.45 + r() * 0.7;
    for (let j = 0; j < 3; j++) crest.push({ p: [p[0] + j * q * 0.35, p[1] + j * 0.01, p[2] - j * q * 0.35], r: [-Math.PI / 2, 0, -FACE - 0.4], s: q * (1 - j * 0.25), c: ['#f6f8ff', '#8fc0e8', '#2f5fa8'][j] });
  }
  add(...spread(tint(new THREE.TorusGeometry(1, 0.11, 3, 10, Math.PI), '#ffffff'), M.paint(), crest));
  add(many(tint(new THREE.IcosahedronGeometry(1, 0), '#ffffff'), M.paint(), rocks), many(tint(new THREE.IcosahedronGeometry(1, 0), '#3f8a5a'), M.paint(), rocks.map((o) => ({ p: [o.p[0], o.p[1] + o.s[1] * 0.72, o.p[2]], r: o.r, s: [o.s[0] * 0.55, 0.22, o.s[2] * 0.55] }))));
  const surf = new THREE.Group(); surf.add(...spread(tint(new THREE.IcosahedronGeometry(1, 0), '#f6f8ff'), M.paint(), foam)); add(surf);
  anim.push((t) => { surf.position.y = 0.07 * Math.sin(t * 1.9); });
});

// ───── すやり霞。上のふちはくっきり、下は溶ける
const mist = { value: new THREE.Color() };
const mistMat = () => glsl('mist', 'void main(){q=uv;id=float(gl_InstanceID);wp=position;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', `uniform vec3 c;
  float pill(vec2 p,float l,float r){p.x=max(abs(p.x)-l,0.);return length(p)-r;}
  void main(){vec2 p=(q-.5)*vec2(10.,2.);float a=h(vec2(id,1.)),b=h(vec2(id,2.)),e=h(vec2(id,3.));
    float d=min(pill(p-vec2((a-.5)*2.4,.42),2.2+b*1.4,.3),min(pill(p-vec2((b-.5)*1.6,-.02),3.2+a*1.2,.3),pill(p-vec2((e-.5)*3.,-.46),1.6+e*1.2,.3)));
    float f=smoothstep(.03,-.03,d);if(f<.01)discard;float g=smoothstep(-.9,.75,p.y);gl_FragColor=vec4(c*(.92+.16*g),f*(.12+.6*g));}`, { uniforms: { t: clock, k: night, c: mist } });

export default {
  ground: GROUND, dust: [0.08, 0.6, '#ffe9b0'],
  floor: { main: ['#ffffff', '#f3efdc'], petal: ['#ffffff', '#d4dcea'], bed: ['#ffffff', '#f1e7d0'] },
  trim: { color: '#3a1d14', metalness: 0.2, roughness: 0.3 }, rail: { color: SHU, roughness: 0.4 },
  mat: (n) => ({ main: M.tatami, petal: M.silver, bed: M.sand }[n] || M.gold)(),
  side: () => M.side(),
  sheet: (s, kit) => (SHEET[s.skin] || SHEET[s.mat] || SHEET.cloud)(s.V ? s : coarse(s), kit),
  mover: (m, kit) => MOVER[m.skin]?.(m, kit) || null,
  check(c, i, kit) { // 通ると灯る高灯台
    const g = new THREE.Group(); g.add(joined([put(pole(0.2, 0.26, 0.1, 16), [0, 0.05, 0]), put(pole(0.035, 0.045, 1.3, 8), [0, 0.7, 0]), put(pole(0.26, 0.12, 0.1, 16), [0, 1.38, 0])].map((q) => tint(q, '#ffd070')), M.gilt()));
    const lamp = new THREE.MeshStandardMaterial({ color: '#5a4630', emissive: lin('#ffb347'), emissiveIntensity: 0 }), flame = new THREE.Mesh(put(ball(0.13, 12, 10), [0, 0, 0], [0, 0, 0], [0.8, 1.7, 0.8]), lamp), ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 48).rotateX(Math.PI / 2), lamp), glow = halo('lamp', '#ffb050', 0.8, 1); let k = 0;
    flame.position.y = glow.position.y = 1.6; ring.position.set(c.w / 2 - 0.28, 0.07, c.d / 2 - 0.28); g.add(flame, ring, glow); g.position.set(c.x + 0.28, c.h, c.z + 0.28);
    kit.anim.push((t, w) => { k += ((w.checkIndex >= i ? 1 : 0) - k) * 0.08; lamp.emissiveIntensity = k * 2.6; flame.scale.y = 1 + 0.12 * Math.sin(t * 9 + i); glow.scale.setScalar(k + 0.001); }); return g;
  },
  float(f) { const g = new THREE.Group(), x = f.x + f.w / 2, z = f.z + f.d / 2, h = f.y0 - f.y1, beam = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.45, h, 40, 1, true), beamMat())), flakes = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.13), flakeMat(), 260)); beam.position.set(x, f.y1 + h / 2, z); for (let i = 0; i < 260; i++) flakes.setMatrixAt(i, place([0, 0, 0])); flakes.frustumCulled = false; flakes.position.set(x, f.y1, z); g.add(beam, flakes); return g; },
  goal(G, kit) { const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 8, 60).rotateX(Math.PI / 2), M.light()), glow = fx(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), haloMat('goal', '#ffe0a0', 0.75))); ring.position.set(x, G.h + 0.2, z); glow.position.set(x, G.h + 0.22, z); g.add(ring, glow); kit.anim.push((t) => { ring.scale.setScalar(1 + 0.05 * Math.sin(t * 2.4)); }); return g; },
  rails(list) { // 朱塗りの高欄と金の擬宝珠
    const red = [], cap = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(V3(q.u), V3(q.v), V3(q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.35)), add = (to, g) => to.push(g.applyMatrix4(X));
      add(red, put(pole(0.055, 0.055, L, 8), [0, h - 0.05, 0], [0, 0, Math.PI / 2])); add(red, block(L, 0.07, 0.06));
      for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; add(red, put(block(0.09, h * 2, 0.09), [x, 0, 0])); add(cap, put(ball(0.085, 8, 6), [x, h + 0.09, 0])); add(cap, put(new THREE.ConeGeometry(0.04, 0.12, 5), [x, h + 0.2, 0])); add(cap, put(pole(0.075, 0.075, 0.06, 7), [x, h, 0])); }
    }
    const g = new THREE.Group(); g.add(joined(red, M.lacquer()), joined(cap, M.plain())); return g;
  },
  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H); for (const [k, c] of [[0, '#fff0c4'], [0.25, '#f0cc78'], [0.5, '#c98f3a'], [0.62, '#7a5a3c'], [0.8, '#2a3a72'], [1, '#141f4e']]) q.addColorStop(k, c); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 9; k++) glow(r() * W, H * (0.08 + r() * 0.3), W * (0.05 + r() * 0.08), '255,248,224', 0.85, 0.5);
  },
  mood: (() => {
    const col = (...a) => a.map((c) => lin(c)), HAZE = col('#5f9290', '#56508c', '#3d76b4', '#1d3480', '#0b1340'), SUN = col('#fff5e4', '#ffc28c', '#e6f0ff', '#bccaff', '#c6d2ff'), SEA = col('#ffffff', '#bcc4f0', '#ffffff', '#8c9fe0', '#4a5ab0'), LAND = col('#285a58', '#5c66a0', '#4a7fc0', '#2a418c', '#182a6c'), white = lin('#ffffff');
    const POW = [3.2, 2.7, 3, 1.9, 1.1], ENV = [0.7, 0.62, 0.66, 0.48, 0.3], RIM = [1.3, 1.6, 1.8, 2.2, 2.4], GLOW = [0.28, 0.4, 0.35, 0.42, 0.55], c = new THREE.Color(), WASHI = lin('#fff6e2'), SILVER = new THREE.Color(0.6, 0.86, 1.95), DUSK = lin('#5f86e6'), EVE = lin('#3c3a74'), DEEP = lin('#1e1c4a'), GLOOM = lin('#24205a'); let p = 0;
    return (t, w, { sun, rim, haze, bloom, scene, ball: b, dt }) => {
      clock.value = t; BALL.copy(b.position); let best = 1e9, to = 0; for (const [x, y, z, k] of ROUTE) { const d = (x - b.position.x) ** 2 + (z - b.position.z) ** 2 + 0.6 * (y - b.position.y) ** 2; if (d < best) { best = d; to = k; } }
      p += (to - p) * Math.min(1, Math.max(0.02, (dt || 0.016) * 1.6)); night.value = p; const i = Math.min(3, Math.floor(p)), f = p - i, at = (a) => mix(a[i], a[i + 1], f);
      haze.color.copy(c.copy(HAZE[i]).lerp(HAZE[i + 1], f)); sun.color.copy(c.copy(SUN[i]).lerp(SUN[i + 1], f)); sun.intensity = at(POW); if (rim) rim.intensity = at(RIM); if (scene) scene.environmentIntensity = at(ENV); if (bloom) bloom.strength = at(GLOW);
      M.water().color.copy(c.copy(SEA[i]).lerp(SEA[i + 1], f)); M.land().color.copy(c.copy(LAND[i]).lerp(LAND[i + 1], f)); const dusk = ease(1.3, 2.3, p); M.kumo().color.copy(WASHI).lerp(SILVER, dusk); M.kumo().emissive.copy(WASHI).lerp(DUSK, dusk); M.kumo().emissiveIntensity = mix(0.18, 0.3, dusk); // 火鼠のまわりは地と雲と霞を沈め、炎の赤を立てる
      const deep = ease(0, 1, (10.5 - Math.hypot(b.position.x - 2, b.position.z - 23)) / 5); M.land().color.lerp(DEEP, deep); haze.color.lerp(GLOOM, deep * 0.9); M.kumo().color.lerp(EVE, deep * 0.85); M.kumo().emissive.lerp(EVE, deep * 0.9); mist.value.copy(haze.color).lerp(white, mix(0.42, 0.16, ease(2, 4, p)) * mix(0.35, 1, ease(0, 1, p)));
    };
  })(),
  build(kit) {
    const { group } = kit, r = rng(14), add = (...o) => { for (const q of o) q.traverse((m) => { m.castShadow = false; }); group.add(...o); }, paint = [], gilt = [];
    // 水面。画面の外まで広げ、遠くはもやと霞に溶かす
    const sea = put(new THREE.PlaneGeometry(320, 320, 40, 40).rotateX(-Math.PI / 2), [13, GROUND, 14], [0, FACE, 0]), day = lin('#ffffff'), dark = lin('#6a86d8'), c = new THREE.Color();
    const water = paintBy(sea, (x, y, z) => c.copy(day).lerp(dark, ease(24, 42, x + z))), Q = water.attributes.position; for (let i = 0; i < Q.count; i++) water.attributes.uv.setXY(i, (Q.getX(i) - Q.getZ(i)) * 0.7071 / 5.2, -(Q.getX(i) + Q.getZ(i)) * 0.7071 / 5.2);
    const pond = new THREE.Mesh(water, M.land()); pond.receiveShadow = true; add(pond);
    // 荒海の青海波。ふちは地に溶ける
    const waves = M.water(); P.wave().repeat.set(27 / 6.4, 30 / 6.4); waves.opacity = 0.62; waves.transparent = true; waves.depthWrite = false; waves.alphaMap = P.swell(); waves.vertexColors = false;
    const patch = fx(new THREE.Mesh(put(new THREE.PlaneGeometry(27, 30).rotateX(-Math.PI / 2), at(-8, 18.5, GROUND + 0.02), [0, FACE, 0]), waves)); patch.receiveShadow = true; add(patch); for (const g of clouds()) add(joined(g, M.kumo()));
    const bands = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mistMat(), 30)); bands.frustumCulled = false; bands.renderOrder = 1;
    for (let k = 0; k < 30; k++) { const far = k < 16, L = far ? 26 + r() * 30 : 13 + r() * 12; bands.setMatrixAt(k, place(at((r() - 0.5) * (far ? 110 : 44), far ? -46 + r() * 38 : -9 + r() * 32, GROUND + 0.5 + r() * 0.8), [0, FACE, 0], [L, 1, L / 5])); } add(bands);
    // 大和絵の山と木、州浜と松
    const trees = [];
    for (const [sx, sy, w, h] of [[-15, -8, 7, 7], [-7, -13, 9, 9], [4, -14, 8, 7.5], [13, -11, 9, 10], [20, -5, 7, 6], [-21, -1, 6, 5], [22, 4, 5, 4.5], [-23, 9, 5, 5]]) {
      const p = at(sx, sy, GROUND), U = 0.7071; paint.push(paintBy(put(ball(1, 22, 12), [p[0], GROUND, p[2]], [0, FACE, 0], [w, h, w * 0.7]), (a, y) => { const k = (y - GROUND) / h; return k > 0.72 ? '#1f7a5c' : k > 0.45 ? ROKUSHO : k > 0.2 ? '#8fcaa6' : '#f0dca0'; }));
      for (let i = 0; i < 26; i++) { const a = (r() - 0.5) * 2.6, e = 0.35 + r() * 1.1, X = Math.sin(a) * Math.cos(e) * w, Z = Math.cos(a) * Math.cos(e) * w * 0.7; trees.push({ p: [p[0] + X * U + Z * U, GROUND + Math.sin(e) * h, p[2] - X * U + Z * U], r: [0, FACE, 0], s: [0.62 + r() * 0.3, 0.42, 0.5], c: ['#ffffff', '#cfe8d8', '#e6ffd6', '#ffd690'][Math.floor(r() * 4)] }); }
    }
    const woods = {}; for (const q of trees) (woods[[q.p[0], q.p[2]].map((n) => Math.round(n / 18)).join()] ??= []).push(q);
    for (const l of Object.values(woods)) { const wood = many(tint(ball(1, 7, 4), '#ffffff'), M.matsu(), l); wood.castShadow = false; add(wood); }
    const pines = [[], [], []], shore = [[], [], []], islands = [];
    for (let k = 0; k < 500 && islands.length < 10; k++) {
      const sx = -21 + r() * 43, sy = -6 + r() * 27; if (taken(sx, sy, 2.6, 1.4) || islands.some(([a, b]) => Math.hypot(a - sx, (b - sy) * 1.6) < 9)) continue; islands.push([sx, sy]);
      const [x, , z] = at(sx, sy, GROUND), n = 3 + Math.floor(r() * 3), b = Math.min(2, Math.floor((sx + 21) / 14.4));
      for (let i = 0; i < n; i++) { const a = r() * TAU, q = r() * 1.9, w = 1 + r() * 1.3, px = x + Math.cos(a) * q * 1.5, pz = z + Math.sin(a) * q; shore[b].push(tint(put(pole(1, 1, 0.1, 16), [px, GROUND + 0.08, pz], [0, 0, 0], [w + 0.35, 1, w + 0.3]), GOFUN), tint(put(pole(1, 1.05, 0.16, 16), [px, GROUND + 0.14, pz], [0, 0, 0], [w, 1, w]), '#e9cf96'), paintBy(put(ball(1, 14, 7), [px, GROUND + 0.1, pz], [0, 0, 0], [w * 0.8, w * 0.42, w * 0.8]), (_, y) => (y > GROUND + 0.1 + w * 0.26 ? ROKUSHO : '#9ad2ae'))); if (i < 3) pines[b].push({ p: [px, GROUND + w * 0.38, pz], r: [0, FACE + (r() - 0.5), 0], s: 0.9 + r() * 0.6 }); }
    }
    for (const b of [0, 1, 2]) { if (pines[b].length) for (const o of [many(pineWood(), M.paint(), pines[b]), many(pineTop(), M.matsu(), pines[b])]) { o.castShadow = false; add(o); } if (shore[b].length) { const o = joined(shore[b], M.paint()); o.castShadow = false; add(o); } }
    // 切箔と砂子
    const foil = []; for (let k = 0; k < 90; k++) { const sx = -2 + r() * 24, sy = -6 + r() * 16, e = r(); foil.push({ p: at(sx, sy, -3.8 + r() * 5), r: [-Math.PI / 2 + (r() - 0.5) * 0.9, 0, r() * 3], s: e < 0.7 ? 0.05 + r() * 0.06 : e < 0.9 ? 0.14 + r() * 0.1 : [0.03, 0.4 + r() * 0.3, 1], c: ['#ffe39a', '#ffcf5e', '#fff4d0', '#e6ecf6'][Math.floor(r() * 4)] }); }
    const specks = many(tint(new THREE.PlaneGeometry(1, 1), '#ffffff'), M.gilt(), foil); specks.castShadow = false; add(specks);
    const split = (list, m) => { // 画面の区画ごとにまとめ、見えない区画を描かない
      const cell = {}; for (const g of list) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = [Math.floor(0.7071 * (c.x - c.z) / 14), Math.floor(0.4025 * (c.x + c.z) / 12)].join(); (cell[k] ??= []).push(g); }
      return Object.values(cell).map((l) => joined(l, m));
    };
    for (const f of SCENES) f({ ...kit, add, paint, gilt });
    add(...split(paint, M.paint())); if (gilt.length) add(...split(gilt, M.gilt()));
  },
};
